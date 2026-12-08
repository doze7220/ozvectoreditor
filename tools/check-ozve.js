/**
 * 責務: 作業データ（`.ozve.json`）・書き出したスプライトJSのファイルを、エディタの「開く」と同じ規則で読み、読めなかった要素の位置と理由を出力する開発用の検査スクリプト。
 * node: の組み込みモジュールと `js/io/FileContentReader.js` だけを import し、ファイルは読むだけで書き換えない。
 */

/**
 * check-ozve.js の概要。
 *
 * 使い方: `node tools/check-ozve.js <ファイル>`
 *   ファイルのパスは今のフォルダから読む（リポジトリの外のフォルダからも `node <このファイルのパス> 絵.ozve.json` で動く）。
 *
 * 読み方: `fs.readFileSync(ファイル, 'utf8')` で読み、先頭の BOM（`﻿`）を1つ除く
 *   （エディタの読み取りは `Blob.text()` で BOM を除くため、同じ文字列にする）。
 *   判定は `FileContentReader.deserializeFromText` に任せる（JSON か JS かの判別・形式・版・図形の検証の規則はここで複製しない）。
 *
 * 出力（標準出力。1行ずつ）:
 *   合格:   `合格: 図形 N 個を読めました（読めなかった要素 0 件）`
 *   不合格: `不合格: ファイル全体を読めません: <理由>`
 *           `不合格: 図形 N 個を読めました。読めなかった要素 M 件:` の後に、1件ずつ `  <位置>（<type。null なら 種類不明>）: <理由>`
 *           `不合格: 図形が1個もありません`（エディタでは空のキャンバスとして開くが、書いたファイルとしては誤りとみなす）
 *   引数が1つでない・ファイルを読めないときは、標準エラーへ出す。
 *
 * 位置の書き方: `SkippedShape.path`（例 `[1, 2]`）を `shapes[1].children[2]` の形にする（1つ目は `shapes[i]`、2つ目以降は `.children[j]`）。
 *   書き出したJSでは `source`（作業データ）の中の位置。`source` の無いスプライトのJS（本アプリ以外が作ったJS）では
 *   `elements` の中の番号になる（判別をここで複製しないため、同じ書き方で出す）。
 *
 * 終了コード: 0 = 合格、1 = 不合格、2 = 動けない（引数が1つでない・ファイルを読めない）。`process.exitCode` で決め、`process.exit` は呼ばない。
 *
 * console.warn: 読み込みの途中で `DocumentSerializer`・`FileContentReader` が出す `console.warn`（標準エラー）は抑止しない
 *   （`console` を書き換えない）。標準出力の一覧と同じ内容が標準エラーにも出ることがある。
 */

import * as fs from 'node:fs';
// check-rules-ignore import: 向きの表に tools/ -> js/io/ の行が入るまでの例外（表に行を足すときにこの行を消す）
import { FileContentReader } from '../js/io/FileContentReader.js';

/**
 * 読み飛ばした要素の位置の並びを `shapes[1].children[2]` の形の文字列にする。
 * @param {Array<number>} path - `SkippedShape.path`（最上位からの位置の並び）
 * @returns {string} 位置の文字列
 */
function formatPath(path) {
    return path.map((n, i) => (i === 0 ? `shapes[${n}]` : `.children[${n}]`)).join('');
}

/**
 * ファイルのテキストを検査し、出力する行と終了コードを求める。
 * @param {string} text - ファイルのテキスト（BOM を除いたもの）
 * @returns {{lines: Array<string>, code: number}} 標準出力に出す行の並びと終了コード
 */
function inspect(text) {
    const result = FileContentReader.deserializeFromText(text);
    if (!result.ok) {
        return { lines: [`不合格: ファイル全体を読めません: ${result.error}`], code: 1 };
    }
    const count = result.shapes.length;
    if (result.skipped.length > 0) {
        const lines = [`不合格: 図形 ${count} 個を読めました。読めなかった要素 ${result.skipped.length} 件:`];
        for (const s of result.skipped) {
            lines.push(`  ${formatPath(s.path)}（${s.type === null ? '種類不明' : s.type}）: ${s.reason}`);
        }
        return { lines, code: 1 };
    }
    if (count === 0) {
        return { lines: ['不合格: 図形が1個もありません'], code: 1 };
    }
    return { lines: [`合格: 図形 ${count} 個を読めました（読めなかった要素 0 件）`], code: 0 };
}

/**
 * コマンドの入口。引数を読み、ファイルを検査して結果を出力し、終了コードを設定する。
 * @param {Array<string>} args - コマンドの引数（`process.argv.slice(2)`）
 * @returns {void}
 */
function main(args) {
    if (args.length !== 1) {
        console.error('使い方: node tools/check-ozve.js <ファイル>');
        process.exitCode = 2;
        return;
    }
    let text;
    try {
        text = fs.readFileSync(args[0], 'utf8');
    } catch (e) {
        console.error(`ファイルを読めません: ${args[0]}（${e.message}）`);
        process.exitCode = 2;
        return;
    }
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    const { lines, code } = inspect(text);
    for (const line of lines) console.log(line);
    process.exitCode = code;
}

main(process.argv.slice(2));
