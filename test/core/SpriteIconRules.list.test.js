/**
 * 責務: `index.html` のボタンの `data-sprite-icon` と `asset/sprite/ICONS.md` の表のファイル名が食い違わないこと、
 * 値が `isSpriteIconFileName` を満たし `id`・`data-value`・`data-fill-type` と対応していることを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isSpriteIconFileName } from '../../js/core/SpriteIconRules.js';

/** `index.html` の内容。 */
const HTML_TEXT = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

/** `asset/sprite/ICONS.md` の内容。 */
const ICONS_TEXT = readFileSync(new URL('../../asset/sprite/ICONS.md', import.meta.url), 'utf8');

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

const BUTTONS = collectIconButtons(HTML_TEXT);
const HTML_NAMES = BUTTONS.map((button) => button.icon);
const TABLE_NAMES = collectTableNames(ICONS_TEXT);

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
});
