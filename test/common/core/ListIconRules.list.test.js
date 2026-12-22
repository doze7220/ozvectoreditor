/**
 * 責務: 一覧のアイコンの名前の一覧（`LIST_ICON_NAMES`）・`index.html` のCSSの塊・`asset/sprite/ICONS.md` の表・一辺の値が、
 * 食い違わないことを検証する（`node:fs` も使うため、補助関数はこのファイルの中に持つ）。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
    LIST_ICON_NAMES,
    LIST_ICON_SIZE,
    toListIconClassName,
    toListIconPropertyName,
} from '../../../js/common/core/ListIconRules.js';

/** `index.html` の内容。 */
const HTML_TEXT = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8');

/** `asset/sprite/ICONS.md` の内容。 */
const ICONS_TEXT = readFileSync(new URL('../../../asset/sprite/ICONS.md', import.meta.url), 'utf8');

/**
 * `<style>` の中身（CSSのコメントを除く）を返す。
 * @param {string} html - HTML のテキスト
 * @returns {string} CSS の本文
 */
function readStyleText(html) {
    const match = /<style[^>]*>([\s\S]*?)<\/style>/.exec(html);
    if (match === null) throw new Error('index.html に <style> が無い');
    return match[1].replace(/\/\*[\s\S]*?\*\//g, '');
}

/**
 * Markdown から、見出しの行（完全一致）の次の行から、次の見出し（`#` で始まる行）の前までを取り出す。
 * @param {string} markdown - Markdown のテキスト
 * @param {string} heading - 見出しの行そのもの
 * @returns {string} 章の本文。見出しが無ければ例外を投げる
 */
function extractSection(markdown, heading) {
    const lines = markdown.split(/\r?\n/);
    const start = lines.findIndex((line) => line.trimEnd() === heading);
    if (start < 0) throw new Error(`ICONS.md に見出し「${heading}」が無い`);
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i++) {
        if (lines[i].startsWith('#')) { end = i; break; }
    }
    return lines.slice(start + 1, end).join('\n');
}

/**
 * Markdown の表の行の1列目の `` `…` `` を集める。
 * @param {string} markdown - Markdown のテキスト
 * @returns {Array<string>} 出てきた順のファイル名
 */
function collectTableNames(markdown) {
    const names = [];
    for (const line of markdown.split(/\r?\n/)) {
        const match = /^\|\s*`([^`]+)`\s*\|/.exec(line);
        if (match !== null) names.push(match[1]);
    }
    return names;
}

/**
 * 重複している値を返す。
 * @param {Array<string>} values - 値の並び
 * @returns {Array<string>} 2回以上出てきた値
 */
function findDuplicates(values) {
    return values.filter((value, index) => values.indexOf(value) !== index);
}

/**
 * 並びを重複なしの昇順にして返す。
 * @param {Iterable<string>} values - 値
 * @returns {Array<string>} 重複なし・昇順
 */
function toSortedUnique(values) {
    return [...new Set(values)].sort();
}

const CSS_TEXT = readStyleText(HTML_TEXT);
const TABLE_NAMES = collectTableNames(extractSection(ICONS_TEXT, '## 一覧のアイコンの一覧'));
const EXPECTED_NAMES = toSortedUnique(LIST_ICON_NAMES);

describe('一覧のアイコンの名前・CSS・ICONS.md の突き合わせ', () => {
    it('LIST_ICON_NAMES と ICONS.md の一覧の表が同じで、重複が無く、空でない', () => {
        assert.ok(LIST_ICON_NAMES.length > 0);
        assert.ok(TABLE_NAMES.length > 0);
        assert.deepEqual(findDuplicates([...LIST_ICON_NAMES]), []);
        assert.deepEqual(findDuplicates(TABLE_NAMES), []);
        assert.deepEqual(toSortedUnique(TABLE_NAMES), EXPECTED_NAMES);
    });

    it('CSS の .has-list-… の名前の集まりが LIST_ICON_NAMES と同じ', () => {
        const classNames = toSortedUnique(
            [...CSS_TEXT.matchAll(/\.(has-list-[a-z-]+)/g)].map((match) => match[1]),
        );
        assert.deepEqual(classNames, toSortedUnique(LIST_ICON_NAMES.map(toListIconClassName)));
    });

    it('CSS の var(--sprite-list-…) の名前の集まりが LIST_ICON_NAMES と同じ', () => {
        const propertyNames = toSortedUnique(
            [...CSS_TEXT.matchAll(/var\((--sprite-list-[a-z-]+)\)/g)].map((match) => match[1]),
        );
        assert.deepEqual(propertyNames, toSortedUnique(LIST_ICON_NAMES.map(toListIconPropertyName)));
    });

    it('var(--sprite-X) を使うルールのセレクタの .has-… は、すべて X のもの', () => {
        let checked = 0;
        for (const rule of CSS_TEXT.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
            const used = [...rule[2].matchAll(/var\((--sprite-list-[a-z-]+)\)/g)].map((match) => match[1]);
            if (used.length === 0) continue;
            const marks = [...rule[1].matchAll(/\.(has-list-[a-z-]+)/g)].map((match) => match[1]);
            for (const propertyName of used) {
                const name = LIST_ICON_NAMES.find((n) => toListIconPropertyName(n) === propertyName);
                assert.ok(name !== undefined, propertyName);
                assert.ok(marks.length > 0, `${propertyName} のルールに .has-… が無い`);
                for (const mark of marks) {
                    assert.equal(mark, toListIconClassName(name), `${propertyName} のルールのセレクタ ${mark}`);
                }
            }
            checked += 1;
        }
        assert.ok(checked > 0);
    });

    it('--list-icon-size の値が LIST_ICON_SIZE と同じ', () => {
        const match = /--list-icon-size:\s*(\d+)px/.exec(CSS_TEXT);
        assert.notEqual(match, null);
        assert.equal(Number(match[1]), LIST_ICON_SIZE);
    });

    it('index.html の data-sprite-icon に一覧のアイコンの名前が無い', () => {
        const body = HTML_TEXT.replace(/<!--[\s\S]*?-->/g, '');
        const used = [...body.matchAll(/data-sprite-icon="([^"]*)"/g)].map((match) => match[1]);
        for (const name of LIST_ICON_NAMES) {
            assert.ok(!used.includes(name), name);
        }
    });
});
