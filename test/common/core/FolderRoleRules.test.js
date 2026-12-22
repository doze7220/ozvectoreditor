/**
 * 責務: FolderRoleRules（フォルダの役割の読み取り・キーの補い・書き換え・切り替えの求め方）を、公開APIのみで検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FOLDER_ROLE, readFolderRole, normalizeFolderRoleKeys, setFolderRole, resolveFolderRoleToggle } from '../../../js/common/core/FolderRoleRules.js';
import { ITEM_KIND } from '../../../js/common/core/ItemTreeRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

/**
 * 図形のアイテムを作る。
 * @param {string} id - 図形のid
 * @returns {Object} 図形のアイテム
 */
function s(id) {
    const shape = new Rect(0, 0, 10, 10, '#000000', 1, '#ff0000');
    shape.id = id;
    return { kind: ITEM_KIND.SHAPE, shape };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id - フォルダのid
 * @param {Object[]} children - 中身
 * @param {Object} [attrs] - compound・clipなど
 * @returns {Object} フォルダのアイテム
 */
function g(id, children, attrs = {}) {
    return { kind: ITEM_KIND.GROUP, id, children, ...attrs };
}

describe('readFolderRole', () => {
    it('ふつう・複合パス・切り抜き', () => {
        assert.equal(readFolderRole(g('a', [])), FOLDER_ROLE.NORMAL);
        assert.equal(readFolderRole(g('a', [], { compound: true })), FOLDER_ROLE.COMPOUND);
        assert.equal(readFolderRole(g('a', [], { clip: true })), FOLDER_ROLE.CLIP);
    });

    it('両方true・trueでない値・図形はふつう', () => {
        assert.equal(readFolderRole(g('a', [], { compound: true, clip: true })), FOLDER_ROLE.NORMAL);
        assert.equal(readFolderRole(g('a', [], { compound: 'true' })), FOLDER_ROLE.NORMAL);
        assert.equal(readFolderRole(g('a', [], { clip: 1 })), FOLDER_ROLE.NORMAL);
        assert.equal(readFolderRole(g('a', [], { compound: true, clip: 'x' })), FOLDER_ROLE.COMPOUND);
        assert.equal(readFolderRole(s('x')), FOLDER_ROLE.NORMAL);
    });
});

describe('normalizeFolderRoleKeys', () => {
    it('各場合でキーが残る・消える', () => {
        const compound = g('a', [], { compound: true, clip: false });
        normalizeFolderRoleKeys(compound);
        assert.equal(compound.compound, true);
        assert.equal('clip' in compound, false);
        const clip = g('a', [], { clip: true, compound: 0 });
        normalizeFolderRoleKeys(clip);
        assert.equal(clip.clip, true);
        assert.equal('compound' in clip, false);
        const both = g('a', [], { clip: true, compound: true });
        normalizeFolderRoleKeys(both);
        assert.equal('clip' in both, false);
        assert.equal('compound' in both, false);
        const bad = g('a', [], { clip: 'x', compound: 'y' });
        normalizeFolderRoleKeys(bad);
        assert.equal('clip' in bad, false);
        assert.equal('compound' in bad, false);
    });
});

describe('setFolderRole', () => {
    it('ふつう→複合パス・ふつう→切り抜き・複合パス→切り抜き・切り抜き→ふつう', () => {
        const items = [g('a', [s('x')]), g('b', [], { compound: true }), g('c', [], { clip: true })];
        const compound = setFolderRole(items, 'a', FOLDER_ROLE.COMPOUND);
        assert.equal(compound[0].compound, true);
        assert.equal('clip' in compound[0], false);
        const clip = setFolderRole(items, 'a', FOLDER_ROLE.CLIP);
        assert.equal(clip[0].clip, true);
        assert.equal('compound' in clip[0], false);
        const swapped = setFolderRole(items, 'b', FOLDER_ROLE.CLIP);
        assert.equal(swapped[1].clip, true);
        assert.equal('compound' in swapped[1], false);
        const normal = setFolderRole(items, 'c', FOLDER_ROLE.NORMAL);
        assert.equal('clip' in normal[2], false);
        assert.equal('compound' in normal[2], false);
    });

    it('同じ役割・無いid・図形のid・受理しない役割は同じ参照', () => {
        const items = [g('a', [s('x')]), g('b', [], { clip: true })];
        assert.equal(setFolderRole(items, 'a', FOLDER_ROLE.NORMAL), items);
        assert.equal(setFolderRole(items, 'b', FOLDER_ROLE.CLIP), items);
        assert.equal(setFolderRole(items, 'zz', FOLDER_ROLE.CLIP), items);
        assert.equal(setFolderRole(items, 'x', FOLDER_ROLE.CLIP), items);
        assert.equal(setFolderRole(items, 'a', 'other'), items);
    });

    it('入れ子の中・図形インスタンスの共有・引数を書き換えない', () => {
        const items = [g('a', [g('b', [s('x')])]), s('y')];
        const next = setFolderRole(items, 'b', FOLDER_ROLE.CLIP);
        assert.equal(next[0].children[0].clip, true);
        assert.equal(items[0].children[0].clip, undefined);
        assert.equal(next[0].children[0].children[0], items[0].children[0].children[0]);
        assert.equal(next[1], items[1]);
        assert.notEqual(next[0], items[0]);
    });
});

describe('resolveFolderRoleToggle', () => {
    it('押した役割へ・同じ役割ならふつうへ・入れ替え', () => {
        const items = [g('a', [g('n', [])]), g('b', [], { compound: true }), g('c', [], { clip: true })];
        assert.deepEqual(resolveFolderRoleToggle(items, 'n', FOLDER_ROLE.CLIP), { id: 'n', role: FOLDER_ROLE.CLIP });
        assert.deepEqual(resolveFolderRoleToggle(items, 'n', FOLDER_ROLE.COMPOUND), { id: 'n', role: FOLDER_ROLE.COMPOUND });
        assert.deepEqual(resolveFolderRoleToggle(items, 'b', FOLDER_ROLE.COMPOUND), { id: 'b', role: FOLDER_ROLE.NORMAL });
        assert.deepEqual(resolveFolderRoleToggle(items, 'c', FOLDER_ROLE.CLIP), { id: 'c', role: FOLDER_ROLE.NORMAL });
        assert.deepEqual(resolveFolderRoleToggle(items, 'b', FOLDER_ROLE.CLIP), { id: 'b', role: FOLDER_ROLE.CLIP });
        assert.deepEqual(resolveFolderRoleToggle(items, 'c', FOLDER_ROLE.COMPOUND), { id: 'c', role: FOLDER_ROLE.COMPOUND });
    });

    it('無い・図形は null', () => {
        const items = [g('a', [s('x')])];
        assert.equal(resolveFolderRoleToggle(items, 'zz', FOLDER_ROLE.CLIP), null);
        assert.equal(resolveFolderRoleToggle(items, 'x', FOLDER_ROLE.CLIP), null);
    });
});
