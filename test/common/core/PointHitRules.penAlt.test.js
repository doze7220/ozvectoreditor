/**
 * 責務: PointHitRules.classifyPenAltPointHit（ペンの`Alt`の入口の当たり）を、実物のVectorModelと図形で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { classifyPenAltPointHit } from '../../../js/common/core/PointHitRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Line } from '../../../js/common/shapes/Line.js';

const TOL = 3;

/**
 * idを付けた図形のアイテムを作る。
 * @param {string} id 図形のid
 * @param {Object} shape 図形
 * @param {Object} [states] `visible`・`locked`など
 * @returns {Object} 図形のアイテム
 */
function s(id, shape, states = {}) {
    shape.id = id;
    return { kind: 'shape', shape, ...states };
}

/**
 * 実物のモデルでペンの`Alt`の入口の当たり分類を行う。
 * @param {Array<Object>} items アイテムの入れ子
 * @param {number} x X座標
 * @param {number} y Y座標
 * @param {Array<string>} [selected=[]] 選んでいる図形のid
 * @returns {import('../../../js/common/core/PointHitRules.js').PointHit} 当たり分類の結果
 */
function hit(items, x, y, selected = []) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    const set = new Set(selected);
    return classifyPenAltPointHit(model.getEditableShapes(), (id) => set.has(id), x, y, TOL, model.getClipLayers());
}

/**
 * 塗った四角のアイテムを作る。
 * @param {string} id 図形のid
 * @param {number} x1 左
 * @param {number} y1 上
 * @param {number} x2 右
 * @param {number} y2 下
 * @returns {Object} 図形のアイテム
 */
function rect(id, x1, y1, x2, y2) {
    return s(id, new Rect(x1, y1, x2, y2, '#000000', 2, '#00ff00'));
}

/**
 * 直線のアイテムを作る。
 * @param {string} id 図形のid
 * @param {number} x1 始点X
 * @param {number} y1 始点Y
 * @param {number} x2 終点X
 * @param {number} y2 終点Y
 * @returns {Object} 図形のアイテム
 */
function line(id, x1, y1, x2, y2) {
    return s(id, new Line(x1, y1, x2, y2));
}

describe('classifyPenAltPointHit', () => {
    it('選んでいない図形の点にも当たる', () => {
        const r = hit([line('a', 0, 0, 100, 0)], 0, 0);
        assert.ok(r.handle);
        assert.equal(r.handle.shapeId, 'a');
    });

    it('選んでいる図形の点が、手前の選んでいない図形の点より先', () => {
        const items = [line('sel', 0, 0, 100, 0), line('front', 0, 0, 0, 100)];
        assert.equal(hit(items, 0, 0, ['sel']).handle.shapeId, 'sel');
        assert.equal(hit(items, 0, 0).handle.shapeId, 'front');
    });

    it('選んでいない図形どうしでは手前が先', () => {
        const items = [line('back', 0, 0, 100, 0), line('front', 0, 0, 0, 100)];
        assert.equal(hit(items, 0, 0).handle.shapeId, 'front');
    });

    it('輪郭だけに当たり、塗った内側は当たらない', () => {
        const items = [rect('r', 0, 0, 100, 100)];
        assert.equal(hit(items, 50, 50).bodyId, null);
        assert.equal(hit(items, 50, 0).bodyId, 'r');
    });

    it('選んでいる図形の輪郭が先', () => {
        const items = [line('sel', 0, 50, 100, 50), line('front', 0, 50, 100, 50)];
        assert.equal(hit(items, 50, 50, ['sel']).bodyId, 'sel');
        assert.equal(hit(items, 50, 50).bodyId, 'front');
    });

    it('空白はhandleもbodyIdもnull', () => {
        assert.deepEqual(hit([line('a', 0, 0, 100, 0)], 50, 80), { handle: null, bodyId: null });
    });

    it('隠れた図形は当たらない', () => {
        const items = [{ ...line('a', 0, 0, 100, 0), visible: false }];
        assert.deepEqual(hit(items, 0, 0), { handle: null, bodyId: null });
    });

    it('切り抜きで見えない所の輪郭は素通りする', () => {
        const items = [{
            kind: 'group', id: 'c', clip: true,
            children: [rect('base', 0, 0, 100, 100), line('top', 150, 0, 150, 100)],
        }];
        assert.equal(hit(items, 150, 50).bodyId, null);
    });
});
