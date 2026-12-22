/**
 * 責務: PointHitRules.findFillToolHit（塗りつぶしツールの当たり）を、実物のVectorModelと図形で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { findFillToolHit } from '../../../js/common/core/PointHitRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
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
 * フォルダのアイテムを作る。
 * @param {string} id フォルダのid
 * @param {Array<Object>} children 中身
 * @param {Object} [extra] `compound`・`clip`など
 * @returns {Object} フォルダのアイテム
 */
function g(id, children, extra = {}) {
    return { kind: 'group', id, children, ...extra };
}

/**
 * 塗った四角のアイテムを作る。
 * @param {string} id 図形のid
 * @param {number} x1 左
 * @param {number} y1 上
 * @param {number} x2 右
 * @param {number} y2 下
 * @param {Object} [states] 表示・ロック
 * @param {string|null} [fill] 塗りの色
 * @returns {Object} 図形のアイテム
 */
function rect(id, x1, y1, x2, y2, states = {}, fill = '#00ff00') {
    return s(id, new Rect(x1, y1, x2, y2, '#000000', 2, fill), states);
}

/**
 * 円を作る（中心(cx,cy)・半径r）。
 * @param {number} cx 中心X
 * @param {number} cy 中心Y
 * @param {number} r 半径
 * @param {string|null} [fill] 塗りの色
 * @returns {Ellipse} 円
 */
function circle(cx, cy, r, fill = '#ff0000') {
    return new Ellipse(cx, cy, cx + r, cy + r, 'circle', '#000000', 2, fill);
}

/**
 * 実物のモデルで塗りつぶしツールの当たりを求める。
 * @param {Array<Object>} items アイテムの入れ子
 * @param {number} x X座標
 * @param {number} y Y座標
 * @param {boolean} [includeFill=true] 塗った内側を含めるか
 * @returns {{bodyId: string, targetId: string}|null} 当たり
 */
function hitAt(items, x, y, includeFill = true) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    return findFillToolHit(model.getVisibleShapes(), model.getEditableShapes(), x, y, TOL, includeFill, model.getCompoundPaths(), model.getClipLayers());
}

/**
 * ドーナツ（大きな円＋小さな円）の複合パスのフォルダを作る。
 * @param {Array<Object>} [children] 中身（省略時は大小の円）
 * @returns {Object} フォルダのアイテム
 */
function donut(children = [s('big', circle(50, 50, 50)), s('small', circle(50, 50, 10, '#0000ff'))]) {
    return g('d', children, { compound: true });
}

describe('findFillToolHit', () => {
    it('手前から最初に当たる図形（選択を優先しない）', () => {
        const items = [rect('back', 0, 0, 100, 100), rect('front', 20, 20, 80, 80)];
        assert.deepEqual(hitAt(items, 50, 50), { bodyId: 'front', targetId: 'front' });
        // 奥の図形の輪郭の上
        assert.deepEqual(hitAt(items, 0, 50), { bodyId: 'back', targetId: 'back' });
        // 手前の内側と奥の輪郭が重なっても手前
        assert.deepEqual(hitAt([rect('back', 0, 0, 100, 100), rect('front', -50, -50, 150, 150)], 0, 50), { bodyId: 'front', targetId: 'front' });
    });

    it('塗りのない閉じた図形は内側で当たらず奥へ進み、線には当たる', () => {
        const items = [rect('back', 0, 0, 100, 100), rect('front', 20, 20, 80, 80, {}, null)];
        assert.deepEqual(hitAt(items, 50, 50), { bodyId: 'back', targetId: 'back' });
        assert.deepEqual(hitAt(items, 20, 50), { bodyId: 'front', targetId: 'front' });
    });

    it('開いた線は囲む範囲が当たらず奥へ進み、線には当たる', () => {
        const line = s('line', new Line(0, 0, 100, 0));
        const items = [rect('back', -10, -50, 110, 50), line];
        assert.deepEqual(hitAt(items, 50, 30), { bodyId: 'back', targetId: 'back' });
        assert.deepEqual(hitAt(items, 50, 0), { bodyId: 'line', targetId: 'line' });
    });

    it('includeFillが偽なら輪郭だけ', () => {
        const items = [rect('back', 0, 0, 100, 100)];
        assert.equal(hitAt(items, 50, 50, false), null);
        assert.deepEqual(hitAt(items, 0, 50, false), { bodyId: 'back', targetId: 'back' });
    });

    it('手前がロックされた図形なら奥に当たる図形があってもnull', () => {
        const items = [rect('back', 0, 0, 100, 100), rect('front', 20, 20, 80, 80, { locked: true })];
        assert.equal(hitAt(items, 50, 50), null);
        assert.deepEqual(hitAt(items, 10, 10), { bodyId: 'back', targetId: 'back' });
    });

    it('隠れた図形は素通りする', () => {
        const items = [rect('back', 0, 0, 100, 100), rect('front', 20, 20, 80, 80, { visible: false })];
        assert.deepEqual(hitAt(items, 50, 50), { bodyId: 'back', targetId: 'back' });
    });

    it('何も無い所はnull', () => {
        assert.equal(hitAt([rect('a', 0, 0, 100, 100)], 500, 500), null);
        assert.equal(hitAt([], 0, 0), null);
    });

    it('複合パスの中の図形は一番下の図形が反映先、bodyIdは当たった図形', () => {
        assert.deepEqual(hitAt([donut()], 25, 50), { bodyId: 'big', targetId: 'big' });
        assert.deepEqual(hitAt([donut()], 60, 50), { bodyId: 'small', targetId: 'big' });
    });

    it('複合パスの中のロックされた図形に当たっても一番下が変えられれば一番下', () => {
        const items = [donut([s('big', circle(50, 50, 50)), s('small', circle(50, 50, 10, '#0000ff'), { locked: true })])];
        assert.deepEqual(hitAt(items, 60, 50), { bodyId: 'small', targetId: 'big' });
    });

    it('一番下が変えられない複合パスはnull', () => {
        const items = [donut([s('big', circle(50, 50, 50), { locked: true }), s('small', circle(50, 50, 10, '#0000ff'))])];
        assert.equal(hitAt(items, 25, 50), null);
        assert.equal(hitAt(items, 60, 50), null);
    });

    it('複合パスの穴は奥へ素通りする', () => {
        const items = [rect('back', 0, 0, 100, 100), donut()];
        assert.deepEqual(hitAt(items, 50, 50), { bodyId: 'back', targetId: 'back' });
        assert.equal(hitAt([donut()], 50, 50), null);
    });

    it('切り抜かれる図形は見えている所だけ当たる', () => {
        const items = [
            rect('back', -100, -100, 400, 400),
            g('c', [rect('base', 0, 0, 100, 100), rect('top', 50, 50, 200, 200)], { clip: true }),
        ];
        assert.deepEqual(hitAt(items, 75, 75), { bodyId: 'top', targetId: 'top' });
        assert.deepEqual(hitAt(items, 150, 150), { bodyId: 'back', targetId: 'back' });
    });

    it('引数を書き換えない', () => {
        const model = new VectorModel();
        model.replaceAllShapes([rect('a', 0, 0, 100, 100)]);
        const visible = model.getVisibleShapes();
        const editable = model.getEditableShapes();
        const visibleCopy = [...visible];
        const editableCopy = [...editable];
        findFillToolHit(visible, editable, 50, 50, TOL);
        assert.deepEqual(visible, visibleCopy);
        assert.deepEqual(editable, editableCopy);
    });
});
