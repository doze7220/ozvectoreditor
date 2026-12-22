/**
 * 責務：一覧の行・行の見た目の`clip`（切り抜きのフォルダの絵）と`clipBase`（形を貸す一番下の行の下線）の材料を確かめる。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildItemRows, resolveRowViews } from '../../../js/common/core/ItemRowRules.js';
import { ITEM_KIND } from '../../../js/common/core/ItemTreeRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Line } from '../../../js/common/shapes/Line.js';

/**
 * 図形のアイテムを作る。
 * @param {string} id - 図形のid
 * @param {Object} [attrs] - visibleなど
 * @param {Object} [shape] - 図形（省略時は塗りありの四角）
 * @returns {Object} 図形のアイテム
 */
function s(id, attrs = {}, shape = new Rect(0, 0, 10, 10, '#000000', 1, '#ff0000')) {
    shape.id = id;
    return { kind: ITEM_KIND.SHAPE, shape, ...attrs };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id - フォルダのid
 * @param {Object[]} children - 中身
 * @param {Object} [attrs] - clip・compound・visibleなど
 * @returns {Object} フォルダのアイテム
 */
function g(id, children, attrs = {}) {
    return { kind: ITEM_KIND.GROUP, id, children, ...attrs };
}

/**
 * 行をidで引く表を作る。
 * @param {Object[]} items - アイテムの入れ子
 * @returns {Map<string, Object>} id→行
 */
function rowsById(items) {
    return new Map(buildItemRows(items).map((row) => [row.id, row]));
}

/**
 * どの項目も選択していない判定。
 * @returns {boolean} 常に false
 */
const noSel = () => false;

describe('行のclip', () => {
    it('切り抜きのフォルダだけ真。ふつう・複合パス・図形は偽', () => {
        const items = [s('a'), g('plain', [s('b')]), g('cp', [s('c')], { compound: true }), g('cl', [s('d'), s('e')], { clip: true })];
        const byId = rowsById(items);
        assert.equal(byId.get('cl').clip, true);
        assert.equal(byId.get('plain').clip, false);
        assert.equal(byId.get('cp').clip, false);
        assert.equal(byId.get('a').clip, false);
        assert.equal(byId.get('d').clip, false);
    });

    it('複合パスの中・空・閉じた切り抜きのフォルダも真（効かなくても役割を持てば真）', () => {
        const items = [
            g('cp', [g('inner', [s('a'), s('b')], { clip: true })], { compound: true }),
            g('empty', [], { clip: true }),
            g('closed', [s('c'), s('d')], { clip: true, collapsed: true })
        ];
        const byId = rowsById(items);
        assert.equal(byId.get('inner').clip, true);
        assert.equal(byId.get('empty').clip, true);
        assert.equal(byId.get('closed').clip, true);
    });
});

describe('行のclipBase', () => {
    it('効いている切り抜きの一番下の行（図形）だけ真', () => {
        const items = [g('cl', [s('base'), s('top1'), s('top2')], { clip: true }), s('other')];
        const byId = rowsById(items);
        assert.equal(byId.get('base').clipBase, true);
        for (const id of ['top1', 'top2', 'other', 'cl']) {
            assert.equal(byId.get(id).clipBase, false, id);
        }
    });

    it('一番下が複合パスのフォルダなら、そのフォルダの行が真（中の図形は偽）', () => {
        const items = [g('cl', [g('cp', [s('a'), s('b')], { compound: true }), s('top')], { clip: true })];
        const byId = rowsById(items);
        assert.equal(byId.get('cp').clipBase, true);
        assert.equal(byId.get('a').clipBase, false);
        assert.equal(byId.get('b').clipBase, false);
    });

    it('一番下を隠すと偽、表示に戻すと真', () => {
        const hidden = [g('cl', [s('base', { visible: false }), s('top')], { clip: true })];
        assert.equal(rowsById(hidden).get('base').clipBase, false);
        const shown = [g('cl', [s('base', { visible: true }), s('top')], { clip: true })];
        assert.equal(rowsById(shown).get('base').clipBase, true);
    });

    it('一番下の複合パスの中をすべて隠すと偽', () => {
        const items = [g('cl', [g('cp', [s('a', { visible: false }), s('b', { visible: false })], { compound: true }), s('top')], { clip: true })];
        assert.equal(rowsById(items).get('cp').clipBase, false);
    });

    it('切り抜きのフォルダを隠すと偽', () => {
        const items = [g('cl', [s('base'), s('top')], { clip: true, visible: false })];
        assert.equal(rowsById(items).get('base').clipBase, false);
    });

    it('上のアイテムをすべて隠しても真', () => {
        const items = [g('cl', [s('base'), s('top', { visible: false })], { clip: true })];
        assert.equal(rowsById(items).get('base').clipBase, true);
    });

    it('効かない（一番下が直線・中が1つ・外の複合パスの中）なら偽', () => {
        const line = new Line(0, 0, 10, 10, '#000000', 1);
        const items = [
            g('lineBase', [s('ln', {}, line), s('t1')], { clip: true }),
            g('single', [s('only')], { clip: true }),
            g('cp', [g('inner', [s('i1'), s('i2')], { clip: true })], { compound: true })
        ];
        const byId = rowsById(items);
        assert.equal(byId.get('ln').clipBase, false);
        assert.equal(byId.get('only').clipBase, false);
        assert.equal(byId.get('i1').clipBase, false);
    });

    it('並べ替えで一番下が変わると移る', () => {
        const before = rowsById([g('cl', [s('a'), s('b'), s('c')], { clip: true })]);
        assert.equal(before.get('a').clipBase, true);
        assert.equal(before.get('b').clipBase, false);
        const after = rowsById([g('cl', [s('b'), s('a'), s('c')], { clip: true })]);
        assert.equal(after.get('a').clipBase, false);
        assert.equal(after.get('b').clipBase, true);
    });
});

describe('行の見た目のclip・clipBase', () => {
    it('行の値のまま渡し、ほかの項目は今までどおり', () => {
        const items = [g('cl', [s('base'), s('top')], { clip: true }), g('plain', [s('x')])];
        const rows = buildItemRows(items);
        const views = resolveRowViews({ rows, isSelected: noSel, selectedGroupIds: [], insertMark: null });
        assert.deepEqual(views.map((v) => v.clip), rows.map((r) => r.clip));
        assert.deepEqual(views.map((v) => v.clipBase), rows.map((r) => r.clipBase));
        const cl = views.find((v) => v.id === 'cl');
        assert.equal(cl.clip, true);
        assert.equal(cl.compound, false);
        assert.equal(cl.canToggle, true);
        assert.equal(views.find((v) => v.id === 'base').clipBase, true);
        assert.equal(views.find((v) => v.id === 'top').clipBase, false);
        assert.equal(views.find((v) => v.id === 'plain').clip, false);
    });
});
