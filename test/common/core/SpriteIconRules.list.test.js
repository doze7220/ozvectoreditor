/**
 * 責務: `index.html` のボタンの `data-sprite-icon` と `asset/sprite/ICONS.md` の表のファイル名が食い違わないこと、
 * 値が `isSpriteIconFileName` を満たし `id`・`data-value`・`data-fill-type` と対応していることを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isSpriteIconFileName } from '../../../js/common/core/SpriteIconRules.js';

/** `index.html` の内容。 */
const HTML_TEXT = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8');

/** `asset/sprite/ICONS.md` の内容。 */
const ICONS_TEXT = readFileSync(new URL('../../../asset/sprite/ICONS.md', import.meta.url), 'utf8');

/**
 * `data-sprite-icon` を持つボタンの開きタグから読んだ値。
 * @typedef {Object} IconButton
 * @property {string} icon `data-sprite-icon` の値
 * @property {string|null} id `id` の値（無ければ null）
 * @property {string|null} suffix `data-value` または `data-fill-type` の値（無ければ null）
 */

/**
 * 開きタグの文字列から属性の値を読む。
 * @param {string} tag - `<button …>` の開きタグ
 * @param {string} name - 属性名
 * @returns {string|null} 値。属性が無ければ null
 */
function readAttribute(tag, name) {
    const match = new RegExp(`\\s${name}="([^"]*)"`).exec(tag);
    return match === null ? null : match[1];
}

/**
 * HTML の本文（`<!-- … -->` を除く）から、`data-sprite-icon` を持つ `<button …>` の開きタグを集める。
 * @param {string} html - HTML のテキスト
 * @returns {Array<IconButton>} 出てきた順のボタンの情報
 */
function collectIconButtons(html) {
    const body = html.replace(/<!--[\s\S]*?-->/g, '');
    const buttons = [];
    for (const match of body.matchAll(/<button\b[^>]*>/g)) {
        const icon = readAttribute(match[0], 'data-sprite-icon');
        if (icon === null) continue;
        const value = readAttribute(match[0], 'data-value');
        const fillType = readAttribute(match[0], 'data-fill-type');
        buttons.push({
            icon,
            id: readAttribute(match[0], 'id'),
            suffix: value !== null ? value : fillType,
        });
    }
    return buttons;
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
 * Markdown から、見出しの行（完全一致）の次の行から、次の見出し（`#` で始まる行）の前までを取り出す。
 * @param {string} markdown - Markdown のテキスト
 * @param {string} heading - 見出しの行そのもの（例: `## ボタンの一覧`）
 * @returns {string} 章の本文。見出しが見つからないときは例外を投げる（空の集まりで通さない）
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

const BUTTONS = collectIconButtons(HTML_TEXT);
const HTML_NAMES = BUTTONS.map((button) => button.icon);
const TABLE_NAMES = collectTableNames(extractSection(ICONS_TEXT, '## ボタンの一覧'));
const LIST_TABLE_NAMES = collectTableNames(extractSection(ICONS_TEXT, '## 一覧のアイコンの一覧'));

describe('index.html の data-sprite-icon と ICONS.md の一覧', () => {
    it('どちらの集まりも空でない', () => {
        assert.ok(HTML_NAMES.length > 0);
        assert.ok(TABLE_NAMES.length > 0);
    });

    it('どちらにも重複が無い', () => {
        assert.deepEqual(findDuplicates(HTML_NAMES), []);
        assert.deepEqual(findDuplicates(TABLE_NAMES), []);
    });

    it('index.html と ICONS.md の値の集まりが同じ', () => {
        assert.deepEqual([...HTML_NAMES].sort(), [...TABLE_NAMES].sort());
    });

    it('どの値も isSpriteIconFileName を満たす', () => {
        for (const name of HTML_NAMES) {
            assert.ok(isSpriteIconFileName(name), name);
        }
    });

    it('id のあるボタンは値が id と同じ。id の無いボタンは -<data-value または data-fill-type> で終わる', () => {
        for (const button of BUTTONS) {
            if (button.id !== null) {
                assert.equal(button.icon, button.id);
            } else {
                assert.notEqual(button.suffix, null, button.icon);
                assert.ok(button.icon.endsWith(`-${button.suffix}`), button.icon);
            }
        }
    });

    it('data-sprite-icon-from の値はすべて data-sprite-icon の値の中にある（重複は許す）', () => {
        const body = HTML_TEXT.replace(/<!--[\s\S]*?-->/g, '');
        const fromValues = [];
        for (const match of body.matchAll(/<button\b[^>]*>/g)) {
            const from = readAttribute(match[0], 'data-sprite-icon-from');
            if (from !== null) fromValues.push(from);
        }
        assert.ok(fromValues.length > 0);
        for (const from of fromValues) {
            assert.ok(HTML_NAMES.includes(from), from);
        }
    });

    it('ICONS.md 全体の表の名前の集まりが、ボタンの一覧と一覧のアイコンの一覧を合わせたものと同じ', () => {
        assert.deepEqual(
            collectTableNames(ICONS_TEXT).sort(),
            [...TABLE_NAMES, ...LIST_TABLE_NAMES].sort(),
        );
    });

    it('見出しが見つからないときは落ちる', () => {
        assert.throws(() => extractSection(ICONS_TEXT, '## 存在しない見出し'));
    });
});
