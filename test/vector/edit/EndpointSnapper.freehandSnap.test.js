/**
 * 責務: EndpointSnapperのフリーハンドの吸い付きの照会（`findDrawStartSnap('freehand', …)`・`findFreehandSnap`）を、
 * 実物のVectorModelで検証する（結合する吸い付きだけが返り、吸い付くだけは効かないこと）。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EndpointSnapper } from '../../../js/vector/edit/EndpointSnapper.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

/**
 * idを直接代入した直線のアイテムを作る。
 * @param {string} id 図形id
 * @param {number} x1 始点x
 * @param {number} y1 始点y
 * @param {number} x2 終点x
 * @param {number} y2 終点y
 * @param {boolean} [locked] ロックするか
 * @returns {Object} 図形のアイテム
 */
function lineItem(id, x1, y1, x2, y2, locked = false) {
    const shape = new Line(x1, y1, x2, y2, '#112233', 2);
    shape.id = id;
    return { kind: 'shape', shape, name: id, visible: true, locked };
}

/**
 * idを直接代入した矩形のアイテムを作る。
 * @param {string} id 図形id
 * @param {number} x1 左上x
 * @param {number} y1 左上y
 * @param {number} x2 右下x
 * @param {number} y2 右下y
 * @returns {Object} 図形のアイテム
 */
function rectItem(id, x1, y1, x2, y2) {
    const shape = new Rect(x1, y1, x2, y2, '#000000', 2);
    shape.id = id;
    return { kind: 'shape', shape, name: id, visible: true, locked: false };
}

/**
 * 実物のVectorModelでEndpointSnapperを作る（換算は等倍）。
 * @param {Array<Object>} items モデルへ入れるアイテム
 * @returns {{ model: VectorModel, snapper: EndpointSnapper }} 実物
 */
function setup(items) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    const editRecorder = { beginEdit: () => {}, commitEdit: () => true };
    const snapper = new EndpointSnapper({ model, editRecorder, screenLengthToWorld: (length) => length });
    return { model, snapper };
}

test('findDrawStartSnap(freehand): 直線の端点の近くでSnapTargetを返す', () => {
    const { snapper } = setup([lineItem('a', 0, 0, 100, 0)]);
    assert.deepEqual(snapper.findDrawStartSnap('freehand', { x: 103, y: 2 }), { shapeId: 'a', end: 'end', x: 100, y: 0 });
    assert.equal(snapper.findDrawStartSnap('freehand', { x: 50, y: 30 }), null);
});

test('findDrawStartSnap(freehand): 矩形の角だけが近いときはnull（吸い付くだけは効かない）', () => {
    const { snapper } = setup([rectItem('r', 500, 0, 600, 100)]);
    assert.equal(snapper.findDrawStartSnap('freehand', { x: 503, y: 2 }), null);
});

test('findDrawStartSnap(freehand): ロックした線の端点はnull', () => {
    const { snapper } = setup([lineItem('a', 0, 0, 100, 0, true)]);
    assert.equal(snapper.findDrawStartSnap('freehand', { x: 101, y: 0 }), null);
});

test('findFreehandSnap: 矩形の角の近くはnull（吸い付くだけを混ぜない）', () => {
    const { snapper } = setup([rectItem('r', 500, 0, 600, 100)]);
    const trace = [{ x: 400, y: 0 }, { x: 503, y: 2 }];
    assert.equal(snapper.findFreehandSnap(null, trace, { x: 503, y: 2 }), null);
});

test('findFreehandSnap: 端点にSnapTargetを返し、描き始めの端点は除く', () => {
    const { snapper } = setup([lineItem('a', 0, 0, 100, 0)]);
    const trace = [{ x: 0, y: 0 }, { x: 50, y: 50 }];
    const start = { shapeId: 'a', end: 'start', x: 0, y: 0 };
    assert.deepEqual(snapper.findFreehandSnap(null, trace, { x: 102, y: 1 }), { shapeId: 'a', end: 'end', x: 100, y: 0 });
    assert.equal(snapper.findFreehandSnap(start, trace, { x: 2, y: 1 }), null);
    assert.deepEqual(snapper.findFreehandSnap(start, trace, { x: 102, y: 1 }), { shapeId: 'a', end: 'end', x: 100, y: 0 });
});

test('findFreehandSnap: 始点は一度離れたときだけDrawnStartSnap', () => {
    const { snapper } = setup([]);
    const near = [{ x: 0, y: 0 }, { x: 3, y: 3 }];
    assert.equal(snapper.findFreehandSnap(null, near, { x: 2, y: 2 }), null);
    const away = [{ x: 0, y: 0 }, { x: 50, y: 50 }, { x: 2, y: 2 }];
    assert.deepEqual(snapper.findFreehandSnap(null, away, { x: 2, y: 2 }), { kind: 'drawnStart', x: 0, y: 0 });
});

test('findFreehandSnap: 描き始めに吸い付いているときは始点を候補にしない。照会は跡・モデルを変えない', () => {
    const { model, snapper } = setup([lineItem('a', 0, 0, 100, 0)]);
    const away = [{ x: 0, y: 0 }, { x: 50, y: 50 }, { x: 2, y: 2 }];
    const copy = JSON.parse(JSON.stringify(away));
    const start = { shapeId: 'a', end: 'start', x: 0, y: 0 };
    assert.equal(snapper.findFreehandSnap(start, away, { x: 2, y: 2 }), null);
    assert.deepEqual(away, copy);
    assert.equal(model.getDraftShape() ?? null, null);
});
