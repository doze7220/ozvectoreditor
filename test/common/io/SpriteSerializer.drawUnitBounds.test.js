/**
 * 責務: SpriteSerializer.computeDrawUnitBounds（描く単位1つの外枠）が、図形1つ・複合パス・フォルダ・切り抜きの入れ子の単位で書き出しの外枠と同じ値を返すことを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { buildDrawUnits, listCompoundPaths, DRAW_UNIT_KIND } from '../../../js/common/core/CompoundPathRules.js';
import { listGroupOpacityLayers } from '../../../js/common/core/ShapeOpacityRules.js';
import { listClipLayers } from '../../../js/common/core/ClipGroupRules.js';
import { listVisibleShapes } from '../../../js/common/core/ItemStateRules.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

/**
 * 図形のアイテムを作る。
 * @param {string} id 図形のid
 * @param {Object} shape 図形
 * @returns {Object} 図形のアイテム
 */
function s(id, shape) {
    shape.id = id;
    return { kind: 'shape', shape };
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
 * アイテムの入れ子から描く単位を作る。
 * @param {Object[]} items アイテムの入れ子
 * @returns {Object[]} 描く単位
 */
function build(items) {
    return buildDrawUnits(listVisibleShapes(items), listCompoundPaths(items), listGroupOpacityLayers(items));
}

describe('SpriteSerializer.computeDrawUnitBounds', () => {
    it('図形1つの単位は computeShapesBounds([shape]) と同じ', () => {
        const shape = new Line(100, 100, 120, 130, '#000000', 2);
        const units = build([s('a', shape)]);
        assert.equal(units[0].kind, DRAW_UNIT_KIND.SHAPE);
        assert.deepEqual(SpriteSerializer.computeDrawUnitBounds(units[0]), SpriteSerializer.computeShapesBounds([shape]));
    });

    it('複合パスの単位は複合パスだけの絵の serialize(items).bounds と同じ', () => {
        const items = [g('cp', [
            s('a', new Rect(0, 0, 10, 10, '#000000', 4, null)),
            s('b', new Rect(20, 20, 40, 40, '#00ff00', 10, null)),
        ], { compound: true })];
        const units = build(items);
        assert.equal(units[0].kind, DRAW_UNIT_KIND.COMPOUND);
        assert.deepEqual(SpriteSerializer.computeDrawUnitBounds(units[0]), SpriteSerializer.serialize(items).bounds);
    });

    it('group の単位は中の葉（入れ子の group・複合パスを含む）の外枠の和で、serialize の bounds と同じ', () => {
        const items = [g('g1', [
            s('a', new Rect(0, 0, 10, 10, '#000000', 2, null)),
            g('g2', [s('b', new Line(100, 100, 120, 130, '#000000', 2))], { opacity: 30 }),
            g('cp', [
                s('c', new Rect(-50, -40, -20, -10, '#000000', 6, null)),
                s('d', new Rect(200, 200, 210, 210, '#000000', 6, null)),
            ], { compound: true }),
        ], { opacity: 50 })];
        const units = build(items);
        assert.equal(units.length, 1);
        assert.equal(units[0].kind, DRAW_UNIT_KIND.GROUP);
        const bounds = SpriteSerializer.computeDrawUnitBounds(units[0]);
        assert.deepEqual(bounds, SpriteSerializer.serialize(items).bounds);
        const inner = SpriteSerializer.computeDrawUnitBounds(units[0].units[1]);
        assert.deepEqual(inner, SpriteSerializer.computeShapesBounds([units[0].units[1].shapes[0]]));
    });

    it('葉が無い単位はnull（group の units が空）', () => {
        assert.equal(SpriteSerializer.computeDrawUnitBounds({ kind: DRAW_UNIT_KIND.GROUP, shapes: [], units: [] }), null);
    });
});

describe('SpriteSerializer.computeDrawUnitBounds（clip の単位）', () => {
    /**
     * 切り抜きの材料も渡して描く単位を作る。
     * @param {Object[]} items アイテムの入れ子
     * @returns {Object[]} 描く単位
     */
    const buildClip = (items) => buildDrawUnits(listVisibleShapes(items), listCompoundPaths(items), listGroupOpacityLayers(items), listClipLayers(items));

    it('clip の単位の外枠は一番下と切り抜かれる図形の葉の外枠の和（切り抜かれて見えない部分を含む）', () => {
        const base = new Rect(0, 0, 10, 10, '#000000', 2, '#ff0000');
        const top = new Rect(5, 5, 50, 60, '#000000', 2, '#ff0000');
        const items = [g('c', [s('a', base), s('b', top)], { clip: true })];
        const units = buildClip(items);
        assert.equal(units[0].kind, DRAW_UNIT_KIND.CLIP);
        assert.deepEqual(SpriteSerializer.computeDrawUnitBounds(units[0]), SpriteSerializer.computeShapesBounds([base, top]));
    });

    it('clip を含む group の単位の外枠は clip の葉を含む', () => {
        const base = new Rect(0, 0, 10, 10, '#000000', 2, '#ff0000');
        const top = new Rect(5, 5, 50, 60, '#000000', 2, '#ff0000');
        const out = new Rect(-30, -20, -10, -10, '#000000', 2, '#ff0000');
        const items = [g('f', [s('o', out), g('c', [s('a', base), s('b', top)], { clip: true })], { opacity: 50 })];
        const units = buildClip(items);
        assert.equal(units[0].kind, DRAW_UNIT_KIND.GROUP);
        assert.deepEqual(SpriteSerializer.computeDrawUnitBounds(units[0]), SpriteSerializer.computeShapesBounds([out, base, top]));
    });
});
