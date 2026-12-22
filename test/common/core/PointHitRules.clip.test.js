/**
 * 責務: PointHitRules.classifyPointHitの切り抜き対応（見えている所だけで当たる・形が無い切り抜きの上は当たらない）を、実物のVectorModelと図形で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { classifyPointHit } from '../../../js/common/core/PointHitRules.js';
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
 * 切り抜きのフォルダを作る。
 * @param {string} id フォルダのid
 * @param {Array<Object>} children 中身（先頭が一番下）
 * @returns {Object} フォルダのアイテム
 */
function clipGroup(id, children) {
    return g(id, children, { clip: true });
}

/**
 * 塗った四角のアイテムを作る。
 * @param {string} id 図形のid
 * @param {number} x1 左
 * @param {number} y1 上
 * @param {number} x2 右
 * @param {number} y2 下
 * @param {Object} [states] 表示・ロック
 * @returns {Object} 図形のアイテム
 */
function rect(id, x1, y1, x2, y2, states = {}) {
    return s(id, new Rect(x1, y1, x2, y2, '#000000', 2, '#00ff00'), states);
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
 * 実物のモデルで当たり分類を行う。
 * @param {Array<Object>} items アイテムの入れ子
 * @param {number} x X座標
 * @param {number} y Y座標
 * @param {Object} [opts] `selected`（選択idの配列）・`includeFill`・`withClip`（偽なら第9引数を渡さない）
 * @returns {string|null} 本体の図形のid
 */
function bodyAt(items, x, y, opts = {}) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    const selected = new Set(opts.selected ?? []);
    const args = [model.getEditableShapes(), (id) => selected.has(id), x, y, TOL, opts.includeFill ?? true, false, model.getCompoundPaths()];
    if (opts.withClip !== false) {
        args.push(model.getClipLayers());
    }
    return classifyPointHit(...args).bodyId;
}

/**
 * 一番下が(0,0)-(100,100)の四角で、上に(50,50)-(200,200)の四角がある切り抜きの絵を作る。奥に全面の四角`back`を置く。
 * @param {Object} [baseStates] 一番下の表示・ロック
 * @returns {Array<Object>} アイテムの並び
 */
function sample(baseStates = {}) {
    return [
        rect('back', -100, -100, 400, 400),
        clipGroup('c', [rect('base', 0, 0, 100, 100, baseStates), rect('top', 50, 50, 200, 200)]),
    ];
}

describe('classifyPointHit 切り抜き', () => {
    it('形の内側なら上の図形が選ばれる', () => {
        assert.equal(bodyAt(sample(), 75, 75), 'top');
    });

    it('形の外では上の図形は選ばれず、奥の図形へ進む', () => {
        assert.equal(bodyAt(sample(), 150, 150), 'back');
        assert.equal(bodyAt([clipGroup('c', [rect('base', 0, 0, 100, 100), rect('top', 50, 50, 200, 200)])], 150, 150), null);
    });

    it('その点で見えている一番下の図形が選ばれる（上の図形の外の一番下の内側）', () => {
        assert.equal(bodyAt(sample(), 25, 25), 'base');
    });

    it('選択中の上の図形の輪郭でも形の外なら当たらない', () => {
        const items = [clipGroup('c', [rect('base', 0, 0, 100, 100), rect('top', 50, 50, 200, 200)])];
        assert.equal(bodyAt(items, 200, 150, { selected: ['top'] }), null);
        assert.equal(bodyAt(items, 50, 75, { selected: ['top'] }), 'top');
        assert.equal(bodyAt(items, 200, 150, { selected: ['top'], withClip: false }), 'top');
    });

    it('一番下を隠すと上の図形は当たらない', () => {
        assert.equal(bodyAt(sample({ visible: false }), 75, 75), 'back');
        assert.equal(bodyAt([clipGroup('c', [rect('base', 0, 0, 100, 100, { visible: false }), rect('top', 50, 50, 200, 200)])], 75, 75), null);
    });

    it('入れ子の切り抜きは外の形の外で当たらない', () => {
        const items = [
            clipGroup('outer', [
                rect('base', 0, 0, 100, 100),
                clipGroup('inner', [rect('mid', 0, 0, 80, 80), rect('top', 50, 50, 300, 300)]),
            ]),
        ];
        assert.equal(bodyAt(items, 70, 70), 'top');
        assert.equal(bodyAt(items, 90, 90), 'base');
        assert.equal(bodyAt(items, 150, 150), null);
        assert.equal(bodyAt(items, 150, 150, { withClip: false }), 'top');
    });

    it('一番下が複合パスなら穴の中は上の図形が当たらない', () => {
        const donut = g('d', [s('big', circle(50, 50, 50)), s('small', circle(50, 50, 10))], { compound: true });
        const items = [rect('back', -100, -100, 400, 400), clipGroup('c', [donut, rect('top', 0, 0, 100, 100)])];
        assert.equal(bodyAt(items, 25, 50), 'top');
        assert.equal(bodyAt(items, 50, 50), 'back');
        assert.equal(bodyAt(items, 50, 50, { withClip: false }), 'top');
    });

    it('効かない切り抜き（一番下が直線）は今と同じ当たり', () => {
        const line = s('base', new Line(0, 0, 10, 10, '#000000', 2));
        const items = [clipGroup('c', [line, rect('top', 50, 50, 200, 200)])];
        for (const [x, y] of [[150, 150], [75, 75], [5, 5], [500, 500]]) {
            assert.equal(bodyAt(items, x, y), bodyAt(items, x, y, { withClip: false }));
        }
        assert.equal(bodyAt(items, 150, 150), 'top');
    });

    it('第9引数なしは今と同じ結果（切り抜きを無視する）', () => {
        assert.equal(bodyAt(sample(), 150, 150, { withClip: false }), 'top');
    });

    it('includeFillが偽でも形の外の輪郭は当たらない', () => {
        const items = [clipGroup('c', [rect('base', 0, 0, 100, 100), rect('top', 50, 50, 200, 200)])];
        assert.equal(bodyAt(items, 200, 150, { includeFill: false }), null);
        assert.equal(bodyAt(items, 50, 75, { includeFill: false }), 'top');
    });
});
