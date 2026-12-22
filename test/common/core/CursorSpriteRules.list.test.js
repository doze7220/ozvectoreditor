/**
 * 責務: `asset/sprite/CURSORS.md` の表のファイル名の集まりと、`CursorSpriteRules.listCursorSpriteNames()` の集まりが食い違わないこと、
 * どちらにも重複が無く、どの名前も `isSpriteIconFileName` を満たすことを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { listCursorSpriteNames } from '../../../js/common/core/CursorSpriteRules.js';
import { isSpriteIconFileName } from '../../../js/common/core/SpriteIconRules.js';

/** `asset/sprite/CURSORS.md` の内容。 */
const CURSORS_TEXT = readFileSync(new URL('../../../asset/sprite/CURSORS.md', import.meta.url), 'utf8');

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

const CODE_NAMES = listCursorSpriteNames();
const TABLE_NAMES = collectTableNames(CURSORS_TEXT);

describe('CursorSpriteRules の一覧と CURSORS.md の表', () => {
    it('どちらの集まりも空でない', () => {
        assert.ok(CODE_NAMES.length > 0);
        assert.ok(TABLE_NAMES.length > 0);
    });

    it('どちらにも重複が無い', () => {
        assert.deepEqual(findDuplicates(CODE_NAMES), []);
        assert.deepEqual(findDuplicates(TABLE_NAMES), []);
    });

    it('コードと CURSORS.md のファイル名の集まりが同じ', () => {
        assert.deepEqual([...CODE_NAMES].sort(), [...TABLE_NAMES].sort());
    });

    it('どの名前も isSpriteIconFileName を満たす', () => {
        for (const name of CODE_NAMES) {
            assert.ok(isSpriteIconFileName(name), name);
        }
    });

    it('42個ある', () => {
        assert.equal(CODE_NAMES.length, 42);
        assert.equal(TABLE_NAMES.length, 42);
    });
});
