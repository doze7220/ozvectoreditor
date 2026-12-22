/**
 * 責務: CanvasArtRules.buildCanvasArt（見えている図形・empty・描く単位・不透明度・切り抜き・複合パス・外枠の注入）を、実物の図形で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildCanvasArt, CANVAS_ART_STATUS } from '../../../js/character/core/CanvasArtRules.js';
import { listVisibleShapes } from '../../../js/common/core/ItemStateRules.js';
import { buildDrawUnits, listCompoundPaths } from '../../../js/common/core/CompoundPathRules.js';
import { listGroupOpacityLayers, collectShapeOpacities } from '../../../js/common/core/ShapeOpacityRules.js';
import { listClipLayers } from '../../../js/common/core/ClipGroupRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';

/**
 * 図形のアイテムを作る。
 * @param {string} id 図形のid
 * @param {Object} shape 図形
 * @param {Object} [extra] アイテムに足す項目（`visible` など）
 * @returns {Object} アイテム
 */
function s(id, shape, extra = {}) {
    shape.id = id;
    return { kind: 'shape', shape, ...extra };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id フォルダのid
 * @param {Array<Object>} children 中身
 * @param {Object} [extra] `compound`・`clip`・`opacity` など
 * @returns {Object} アイテム
 */
function g(id, children, extra = {}) {
    return { kind: 'group', id, children, ...extra };
}

/**
 * 塗った四角のアイテムを作る。
 * @param {string} id 図形のid
 * @param {number} x2 右下X
 * @param {Object} [extra] アイテムに足す項目
 * @returns {Object} アイテム
 */
function rect(id, x2, extra = {}) {
    return s(id, new Rect(0, 0, x2, x2, '#000000', 2, '#00ff00'), extra);
}

/**
 * 塗った円のアイテムを作る。
 * @param {string} id 図形のid
 * @param {number} r 半径
 * @returns {Object} アイテム
 */
function circle(id, r) {
    return s(id, new Ellipse(50, 50, 50 + r, 50 + r, 'circle', '#000000', 2, '#ff0000'));
}

describe('buildCanvasArt', () => {
    it('見えている図形だけを持つ（隠した図形は除く）', () => {
        const items = [rect('a', 10), rect('b', 20, { visible: false }), rect('c', 30)];
        const art = buildCanvasArt(items, () => ({ minX: 1, minY: 2, maxX: 3, maxY: 4 }), () => null);
        assert.equal(art.status, CANVAS_ART_STATUS.READY);
        assert.deepEqual(art.shapes.map((shape) => shape.id), ['a', 'c']);
    });

    it('隠した図形だけなら empty（ほかは空・外枠は求めない）', () => {
        let called = false;
        const art = buildCanvasArt([rect('a', 10, { visible: false })], () => {
            called = true;
            return null;
        }, () => {
            called = true;
            return null;
        });
        assert.equal(art.status, CANVAS_ART_STATUS.EMPTY);
        assert.deepEqual(art.shapes, []);
        assert.deepEqual(art.units, []);
        assert.equal(art.shapeOpacities.size, 0);
        assert.equal(art.bounds, null);
        assert.equal(art.geometryBounds, null);
        assert.equal(called, false);
    });

    it('図形が無くても empty', () => {
        assert.equal(buildCanvasArt([], () => null, () => null).status, CANVAS_ART_STATUS.EMPTY);
    });

    it('外枠は注入された関数に、見えている図形を渡した結果', () => {
        const items = [rect('a', 10), rect('b', 20, { visible: false })];
        let received = null;
        const bounds = { minX: 5, minY: 6, maxX: 7, maxY: 8 };
        const art = buildCanvasArt(items, (shapes) => {
            received = shapes;
            return bounds;
        }, () => null);
        assert.deepEqual(received.map((shape) => shape.id), ['a']);
        assert.equal(art.bounds, bounds);
    });

    it('線を含まない外枠は注入された関数に、見えている図形を渡した結果', () => {
        const items = [rect('a', 10), rect('b', 20, { visible: false })];
        let received = null;
        const geometryBounds = { minX: 2, minY: 3, maxX: 4, maxY: 5 };
        const art = buildCanvasArt(items, () => null, (shapes) => {
            received = shapes;
            return geometryBounds;
        });
        assert.deepEqual(received.map((shape) => shape.id), ['a']);
        assert.equal(art.geometryBounds, geometryBounds);
    });

    it('描く単位・不透明度・複合パス・切り抜きの材料が buildDrawUnits などと同じ', () => {
        const items = [
            g('donut', [circle('big', 50), circle('small', 10)], { compound: true }),
            g('clipped', [rect('mask', 40), rect('body', 80)], { clip: true }),
            g('faded', [rect('f', 20)], { opacity: 50 }),
        ];
        const art = buildCanvasArt(items, () => null, () => null);
        const shapes = listVisibleShapes(items);
        const compoundPaths = listCompoundPaths(items);
        const clipLayers = listClipLayers(items);
        const units = buildDrawUnits(shapes, compoundPaths, listGroupOpacityLayers(items), clipLayers);
        assert.deepEqual(art.shapes, shapes);
        assert.deepEqual(art.units, units);
        assert.deepEqual(art.compoundPaths, compoundPaths);
        assert.deepEqual(art.clipLayers, clipLayers);
        assert.deepEqual([...art.shapeOpacities], [...collectShapeOpacities(items)]);
        assert.ok(art.compoundPaths.length > 0);
        assert.ok(art.clipLayers.length > 0);
    });

    it('引数を書き換えない', () => {
        const items = [rect('a', 10), g('f', [rect('b', 20)])];
        const before = JSON.stringify(items);
        buildCanvasArt(items, () => null, () => null);
        assert.equal(JSON.stringify(items), before);
    });
});
