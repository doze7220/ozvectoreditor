/**
 * 責務: CompoundPathRules.buildDrawUnits の第3引数（不透明度が100%未満のフォルダの並び）による描く単位の入れ子を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildDrawUnits, listCompoundPaths, DRAW_UNIT_KIND } from '../../../js/common/core/CompoundPathRules.js';
import { listGroupOpacityLayers } from '../../../js/common/core/ShapeOpacityRules.js';
import { listVisibleShapes } from '../../../js/common/core/ItemStateRules.js';
import { Line } from '../../../js/common/shapes/Line.js';

/**
 * 図形のアイテムを作る。
 * @param {string} id 図形のid
 * @param {Object} [extra] 足すキー
 * @returns {Object} 図形のアイテム
 */
function s(id, extra = {}) {
    const line = new Line(0, 0, 10, 0, '#000000', 1);
    line.id = id;
    return { kind: 'shape', shape: line, ...extra };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id フォルダのid
 * @param {Object[]} children 中身
 * @param {Object} [extra] 足すキー
 * @returns {Object} フォルダのアイテム
 */
const g = (id, children, extra = {}) => ({ kind: 'group', id, children, ...extra });

/**
 * アイテムの入れ子から実物の材料で描く単位を作る。
 * @param {Object[]} items アイテムの入れ子
 * @returns {Object[]} 描く単位
 */
function build(items) {
    return buildDrawUnits(listVisibleShapes(items), listCompoundPaths(items), listGroupOpacityLayers(items));
}

/**
 * 描く単位を形の読みやすい入れ子の配列にする。
 * @param {Object[]} units 描く単位
 * @returns {Array} shape は図形のid、compound は 'C:groupId'、group は ['G:groupId', ...中]
 */
function outline(units) {
    return units.map((unit) => {
        if (unit.kind === DRAW_UNIT_KIND.SHAPE) return unit.shapes[0].id;
        if (unit.kind === DRAW_UNIT_KIND.COMPOUND) return `C:${unit.groupId}`;
        return [`G:${unit.groupId}`, ...outline(unit.units)];
    });
}

describe('buildDrawUnits の第3引数（フォルダの不透明度の入れ子）', () => {
    it('第3引数なし・空は今と同じ平らな単位（deepEqual）', () => {
        const items = [s('a'), g('cp', [s('b'), s('c')], { compound: true }), g('g1', [s('d')], { opacity: 50 })];
        const shapes = listVisibleShapes(items);
        const compounds = listCompoundPaths(items);
        const flat = buildDrawUnits(shapes, compounds);
        assert.deepEqual(buildDrawUnits(shapes, compounds, []), flat);
        assert.deepEqual(outline(flat), ['a', 'C:cp', 'd']);
        assert.equal(flat.some((unit) => unit.kind === DRAW_UNIT_KIND.GROUP), false);
    });

    it('100%のフォルダだけなら平らな単位のまま', () => {
        const items = [s('a'), g('g1', [s('b'), s('c')])];
        assert.deepEqual(outline(build(items)), ['a', 'b', 'c']);
    });

    it('50%のフォルダが group の単位1つに中の図形の単位を持ち、前後の図形は外に並ぶ', () => {
        const items = [s('a'), g('g1', [s('b'), s('c')], { opacity: 50 }), s('d')];
        const units = build(items);
        assert.deepEqual(outline(units), ['a', ['G:g1', 'b', 'c'], 'd']);
        assert.equal(units[1].kind, DRAW_UNIT_KIND.GROUP);
        assert.equal(units[1].groupId, 'g1');
        assert.equal(units[1].opacity, 50);
    });

    it('フォルダの最後の図形の後で group が閉じる（フォルダが最後・先頭でも）', () => {
        assert.deepEqual(outline(build([g('g1', [s('a')], { opacity: 30 }), s('b')])), [['G:g1', 'a'], 'b']);
        assert.deepEqual(outline(build([s('a'), g('g1', [s('b')], { opacity: 30 })])), ['a', ['G:g1', 'b']]);
    });

    it('入れ子のフォルダは group の中に group を持つ', () => {
        const items = [g('outer', [s('a'), g('inner', [s('b'), s('c')], { opacity: 20 }), s('d')], { opacity: 50 })];
        assert.deepEqual(outline(build(items)), [['G:outer', 'a', ['G:inner', 'b', 'c'], 'd']]);
    });

    it('外が100%で内が50%なら内側だけが group になる', () => {
        const items = [g('outer', [s('a'), g('inner', [s('b')], { opacity: 50 })])];
        assert.deepEqual(outline(build(items)), ['a', ['G:inner', 'b']]);
    });

    it('兄弟の2つのフォルダはそれぞれ別の group になる', () => {
        const items = [g('g1', [s('a')], { opacity: 50 }), g('g2', [s('b')], { opacity: 50 })];
        assert.deepEqual(outline(build(items)), [['G:g1', 'a'], ['G:g2', 'b']]);
    });

    it('group の中に複合パスの単位が入る', () => {
        const items = [g('g1', [s('a'), g('cp', [s('b'), s('c')], { compound: true }), s('d')], { opacity: 50 })];
        assert.deepEqual(outline(build(items)), [['G:g1', 'a', 'C:cp', 'd']]);
    });

    it('複合パスのフォルダ自身が50%なら group の中に複合パスの単位が1つ入る', () => {
        const items = [s('a'), g('cp', [s('b'), s('c')], { compound: true, opacity: 50 }), s('d')];
        const units = build(items);
        assert.deepEqual(outline(units), ['a', ['G:cp', 'C:cp'], 'd']);
        assert.equal(units[1].units[0].shapes.length, 2);
    });

    it('複合パスの中のフォルダの不透明度は効かず、複合パスの単位のまま', () => {
        const items = [g('cp', [s('a'), g('inCp', [s('b')], { opacity: 10 })], { compound: true })];
        assert.deepEqual(outline(build(items)), ['C:cp']);
    });

    it('group の単位の shapes は中の葉の図形すべて（内側のフォルダ・複合パスの中を含む）', () => {
        const a = s('a');
        const b = s('b');
        const c = s('c');
        const d = s('d');
        const items = [g('outer', [a, g('inner', [b], { opacity: 20 }), g('cp', [c, d], { compound: true })], { opacity: 50 })];
        const [outer] = build(items);
        assert.deepEqual(outer.shapes, [a.shape, b.shape, c.shape, d.shape]);
        assert.deepEqual(outer.units[1].shapes, [b.shape]);
    });

    it('隠れた図形は単位に入らず、空・中がすべて隠れたフォルダは group にならない', () => {
        const items = [
            g('empty', [], { opacity: 50 }),
            g('allHidden', [s('x', { visible: false })], { opacity: 50 }),
            g('g1', [s('a'), s('h', { visible: false }), s('b')], { opacity: 50 })
        ];
        assert.deepEqual(outline(build(items)), [['G:g1', 'a', 'b']]);
    });
});
