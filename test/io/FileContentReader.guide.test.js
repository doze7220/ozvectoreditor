/**
 * 責務: 書き方の資料 `guide/OZVE_GUIDE.md` の中の作業データの例（`ozve-document`・`ozve-shape`）が、
 * エディタの「開く」の入口 FileContentReader で読め、書いた値が黙って捨てられないことを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FileContentReader } from '../../js/io/FileContentReader.js';
import { DocumentSerializer } from '../../js/io/DocumentSerializer.js';

/** 資料のファイルの内容。 */
const GUIDE_TEXT = readFileSync(new URL('../../guide/OZVE_GUIDE.md', import.meta.url), 'utf8');

/** 資料のコードのフェンスに使ってよい情報文字列。 */
const ALLOWED_INFOS = ['ozve-document', 'ozve-shape', 'js', 'text'];

/** 現行の作業データの形式の識別子と版（`DocumentSerializer.serialize` の出力から読む）。 */
const CURRENT = DocumentSerializer.serialize([]);

/**
 * 資料のコードのフェンスの1つ。
 * @typedef {Object} Fence
 * @property {string} info 開きの行の情報文字列
 * @property {number} line 開きの行の行番号（1始まり）
 * @property {string} body フェンスの中身
 */

/**
 * 資料のテキストから、コードのフェンスを上から順に取り出す。
 * @param {string} text - 資料のテキスト
 * @returns {Array<Fence>} フェンスの並び
 */
function extractFences(text) {
    const fences = [];
    const lines = text.split(/\r?\n/);
    let current = null;
    lines.forEach((line, index) => {
        if (current === null) {
            const open = /^```(.*?)\s*$/.exec(line);
            if (open !== null) {
                current = { info: open[1], line: index + 1, body: [] };
            }
        } else if (/^```\s*$/.test(line)) {
            fences.push({ ...current, body: current.body.join('\n') });
            current = null;
        } else {
            current.body.push(line);
        }
    });
    assert.equal(current, null, `閉じていないフェンスがあります（開きの行 ${current && current.line}）`);
    return fences;
}

/**
 * 例の断片を、作業データ全体に包む（配列はそのまま、オブジェクトは1要素の配列にして `shapes` に入れる）。
 * @param {*} fragment - `ozve-shape` の JSON を解析した値
 * @returns {Object} 作業データ（`format`・`version`・`shapes`）
 */
function wrapFragment(fragment) {
    return {
        format: CURRENT.format,
        version: CURRENT.version,
        shapes: Array.isArray(fragment) ? fragment : [fragment],
    };
}

/**
 * 例に書いたキーと値が、書き直した側に同じまま残っているかを比べ、食い違いの道筋を集める。
 * オブジェクトは例のキーだけを再帰で比べ（書き直した側にだけあるキーは見ない）、配列は同じ長さで要素ごとに比べ、ほかは `===`。
 * @param {*} expected - 例に書いた値
 * @param {*} actual - 書き直した作業データの同じ位置の値
 * @param {string} path - 今の位置の道筋
 * @param {Array<string>} diffs - 食い違いの道筋の追加先
 * @returns {void}
 */
function collectDiffs(expected, actual, path, diffs) {
    if (Array.isArray(expected)) {
        if (!Array.isArray(actual) || actual.length !== expected.length) {
            diffs.push(`${path}（配列の長さが違う）`);
            return;
        }
        expected.forEach((value, index) => collectDiffs(value, actual[index], `${path}[${index}]`, diffs));
        return;
    }
    if (typeof expected === 'object' && expected !== null) {
        if (typeof actual !== 'object' || actual === null || Array.isArray(actual)) {
            diffs.push(`${path}（オブジェクトでない）`);
            return;
        }
        Object.keys(expected).forEach((key) => collectDiffs(expected[key], actual[key], `${path}.${key}`, diffs));
        return;
    }
    if (expected !== actual) {
        diffs.push(`${path}（例: ${JSON.stringify(expected)}、書き直し後: ${JSON.stringify(actual)}）`);
    }
}

/**
 * 作業データ1つを FileContentReader で読み、読み飛ばしが無く図形が1個以上あり、書いた値が残ることを確かめる。
 * @param {Object} data - 作業データ（`format`・`version`・`shapes`）
 * @param {number} line - 例の開きの行の行番号（失敗の文言に入れる）
 * @returns {void}
 */
function assertReadable(data, line) {
    const result = FileContentReader.deserializeFromText(JSON.stringify(data));
    assert.equal(result.ok, true, `${line}行目の例を読めません: ${result.error}`);
    const skipped = result.skipped.map((s) => `${JSON.stringify(s.path)} ${s.reason}`).join(' / ');
    assert.equal(result.skipped.length, 0, `${line}行目の例に読み飛ばしがあります: ${skipped}`);
    assert.ok(result.shapes.length >= 1, `${line}行目の例に図形がありません`);
    const rewritten = DocumentSerializer.serialize(result.items);
    const diffs = [];
    collectDiffs(data.shapes, rewritten.shapes, 'shapes', diffs);
    assert.deepEqual(diffs, [], `${line}行目の例の書いた値が残りません（既定値のキーを書いていないか確認）: ${diffs.join(' / ')}`);
}

describe('資料 guide/OZVE_GUIDE.md の例', () => {
    const fences = extractFences(GUIDE_TEXT);

    it('コードのフェンスの情報文字列は4つのどれかだけで、作業データ全体の例が1つ以上ある', () => {
        const unknown = fences.filter((f) => !ALLOWED_INFOS.includes(f.info));
        assert.deepEqual(
            unknown.map((f) => `${f.line}行目（"${f.info}"）`),
            [],
            `使えない情報文字列のフェンスがあります（使えるのは ${ALLOWED_INFOS.join('・')}）`
        );
        assert.ok(fences.some((f) => f.info === 'ozve-document'), 'ozve-document のフェンスがありません');
    });

    for (const fence of fences.filter((f) => f.info === 'ozve-document')) {
        it(`作業データ全体の例（${fence.line}行目）をエディタで開け、書いた値が残る`, () => {
            const data = JSON.parse(fence.body);
            assert.equal(data.format, CURRENT.format, `${fence.line}行目の例の format が現行と違います`);
            assert.equal(data.version, CURRENT.version, `${fence.line}行目の例の version が現行版（${CURRENT.version}）と違います。資料を直してください`);
            assertReadable(data, fence.line);
        });
    }

    for (const fence of fences.filter((f) => f.info === 'ozve-shape')) {
        it(`図形・フォルダの断片の例（${fence.line}行目）をエディタで開け、書いた値が残る`, () => {
            const fragment = JSON.parse(fence.body);
            const isElement = !Array.isArray(fragment) && typeof fragment === 'object' && fragment !== null;
            assert.ok(Array.isArray(fragment) || (isElement && !Object.hasOwn(fragment, 'format')),
                `${fence.line}行目の断片は、要素のオブジェクトか要素の配列にしてください`);
            assertReadable(wrapFragment(fragment), fence.line);
        });
    }
});
