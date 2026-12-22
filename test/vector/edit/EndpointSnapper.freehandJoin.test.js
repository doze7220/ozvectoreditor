/**
 * 責務: EndpointSnapper.commitFreehandLineの吸い付きを使った確定（閉じる・描き足し・つなぐ・開いた新しい線）を、
 * 実物のVectorModelと偽の記録先で検証する。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EndpointSnapper } from '../../../js/vector/edit/EndpointSnapper.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Path } from '../../../js/common/shapes/Path.js';
import { isSmoothAnchor } from '../../../js/common/shapes/BezierHandle.js';

/**
 * idを直接代入した直線を作る。
 * @param {string} id 代入するid
 * @param {number} x1 始点x
 * @param {number} y1 始点y
 * @param {number} x2 終点x
 * @param {number} y2 終点y
 * @returns {Line} 直線
 */
function makeLine(id, x1, y1, x2, y2) {
    const line = new Line(x1, y1, x2, y2, '#112233', 2);
    line.id = id;
    return line;
}

/**
 * 終点側にヒゲ（`control2`）を持つ曲線の区間1つの開いたパスを作る（終点のヒゲは+x向き）。
 * @param {string} id 代入するid
 * @returns {Path} 開いたパス（(0,0)→(100,0)）
 */
function makeCurvedPath(id) {
    const path = new Path(
        [{ x: 0, y: 0 }, { x: 100, y: 0 }],
        false,
        '#112233',
        2,
        undefined,
        [{ kind: 'bezier', control1: { x: 30, y: 0 }, control2: { x: 70, y: 0 } }]
    );
    path.id = id;
    return path;
}

/**
 * 図形のアイテムを作る。
 * @param {Object} shape 図形
 * @param {boolean} [locked] ロックするか
 * @returns {Object} 図形のアイテム
 */
function shapeItem(shape, locked = false) {
    return { kind: 'shape', shape, name: shape.id, visible: true, locked };
}

/**
 * 実物のVectorModelと、beginEdit・commitEditの回数を数える偽の記録先でEndpointSnapperを作る。
 * @param {Array<Object>} items モデルへ入れるアイテム
 * @returns {{ model: VectorModel, snapper: EndpointSnapper, counts: {begin: number, commit: number} }} 実物と回数
 */
function setup(items) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    const counts = { begin: 0, commit: 0 };
    const editRecorder = {
        beginEdit: () => { counts.begin += 1; },
        commitEdit: () => { counts.commit += 1; return true; }
    };
    const snapper = new EndpointSnapper({
        model,
        editRecorder,
        screenLengthToWorld: (length) => length,
        getFreehandTolerance: () => 2
    });
    return { model, snapper, counts };
}

/**
 * 端点への吸い付きの結果を作る。
 * @param {string} shapeId 相手のid
 * @param {'start'|'end'} end 端
 * @param {number} x 端点のx
 * @param {number} y 端点のy
 * @returns {{shapeId: string, end: string, x: number, y: number}} 吸い付き
 */
function snapAt(shapeId, end, x, y) {
    return { shapeId, end, x, y };
}

/**
 * 2点の間を2px刻みで結ぶ跡を作る。
 * @param {number} x1 始点x
 * @param {number} y1 始点y
 * @param {number} x2 終点x
 * @param {number} y2 終点y
 * @returns {Array<{x: number, y: number}>} 跡
 */
function straightTrace(x1, y1, x2, y2) {
    const length = Math.hypot(x2 - x1, y2 - y1);
    const count = Math.max(1, Math.round(length / 2));
    const trace = [];
    for (let i = 0; i <= count; i++) {
        trace.push({ x: x1 + (x2 - x1) * i / count, y: y1 + (y2 - y1) * i / count });
    }
    return trace;
}

/**
 * 半径50の円を一周する跡（始点は(50,0)。最後は始点の手前）を作る。
 * @returns {Array<{x: number, y: number}>} 跡
 */
function circleTrace() {
    const trace = [];
    for (let i = 0; i <= 60; i++) {
        const angle = (i / 60) * Math.PI * 2;
        trace.push({ x: 50 * Math.cos(angle), y: 50 * Math.sin(angle) });
    }
    return trace;
}

test('表10: 描き終えが始点への吸い付き: 閉じたパス1つ（点3つ以上）・記録1件・選択はその図形', () => {
    const { model, snapper, counts } = setup([]);
    const trace = circleTrace();
    const endSnap = { kind: 'drawnStart', x: 50, y: 0 };
    assert.equal(snapper.commitFreehandLine(trace, 'freehand', null, endSnap), true);
    const shapes = model.getShapes();
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].closed, true);
    assert.ok(shapes[0].points.length >= 3);
    assert.equal(counts.begin, 1);
    assert.equal(counts.commit, 1);
    assert.deepEqual(model.getSelectedIds(), [shapes[0].id]);
    assert.equal(model.getDraftShape() ?? null, null);
});

test('表10: 閉じた形が作れず開いた線も作れないとき: falseで何も作らない', () => {
    const { model, snapper, counts } = setup([]);
    const same = [{ x: 5, y: 5 }, { x: 5, y: 5 }, { x: 5, y: 5 }];
    assert.equal(snapper.commitFreehandLine(same, 'freehand', null, { kind: 'drawnStart', x: 5, y: 5 }), false);
    assert.equal(model.getShapes().length, 0);
    assert.equal(counts.begin, 0);
});

test('表11: 描き始めが線Aの終点: Aへの描き足し（idを保つ・図形1つ・記録1件・Aの点は変わらない）・描き始めの点は端点', () => {
    const { model, snapper, counts } = setup([shapeItem(makeLine('a', 0, 0, 100, 0))]);
    const trace = straightTrace(101, 1, 200, 0);
    assert.equal(snapper.commitFreehandLine(trace, 'freehand', snapAt('a', 'end', 100, 0), null), true);
    const shapes = model.getShapes();
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].id, 'a');
    assert.equal(counts.begin, 1);
    assert.equal(counts.commit, 1);
    assert.deepEqual(model.getSelectedIds(), ['a']);
    assert.deepEqual(shapes[0].points[0], { x: 0, y: 0 });
    assert.deepEqual(shapes[0].points[1], { x: 100, y: 0 });
    assert.ok(shapes[0].points.length >= 3);
    const last = shapes[0].points[shapes[0].points.length - 1];
    assert.ok(Math.abs(last.x - 200) < 3 && Math.abs(last.y) < 1);
});

test('表12: 描き終えが線Aの終点: 逆向きの描き足し（idを保つ）・描き終えの点は端点', () => {
    const { model, snapper, counts } = setup([shapeItem(makeLine('a', 0, 0, 100, 0))]);
    const trace = straightTrace(200, 0, 101, 1);
    assert.equal(snapper.commitFreehandLine(trace, 'freehand', null, snapAt('a', 'end', 100, 0)), true);
    const shapes = model.getShapes();
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].id, 'a');
    assert.equal(counts.begin, 1);
    assert.equal(counts.commit, 1);
    const points = shapes[0].points;
    assert.deepEqual(points[0], { x: 0, y: 0 });
    assert.deepEqual(points[1], { x: 100, y: 0 });
    assert.deepEqual(points[points.length - 1], { x: 200, y: 0 });
});

test('表13: 描き始め・描き終えが同じ線Aの両端: Aが閉じる（idを保つ・図形1つ）', () => {
    const { model, snapper, counts } = setup([shapeItem(makeLine('a', 0, 0, 100, 0))]);
    const trace = [
        ...straightTrace(100, 0, 100, 100),
        ...straightTrace(100, 100, 0, 100).slice(1),
        ...straightTrace(0, 100, 0, 0).slice(1)
    ];
    assert.equal(snapper.commitFreehandLine(trace, 'freehand', snapAt('a', 'end', 100, 0), snapAt('a', 'start', 0, 0)), true);
    const shapes = model.getShapes();
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].id, 'a');
    assert.equal(shapes[0].closed, true);
    assert.equal(counts.begin, 1);
    assert.equal(counts.commit, 1);
    assert.deepEqual(model.getSelectedIds(), ['a']);
});

test('表14: 描き始めが線A・描き終えが線B: 2本と跡が1本になる（記録1件・選択は結果）', () => {
    const { model, snapper, counts } = setup([
        shapeItem(makeLine('a', 0, 0, 100, 0)),
        shapeItem(makeLine('b', 300, 0, 200, 0))
    ]);
    const trace = straightTrace(100, 0, 200, 0);
    assert.equal(snapper.commitFreehandLine(trace, 'freehand', snapAt('a', 'end', 100, 0), snapAt('b', 'end', 200, 0)), true);
    const shapes = model.getShapes();
    assert.equal(shapes.length, 1);
    assert.equal(counts.begin, 1);
    assert.equal(counts.commit, 1);
    assert.deepEqual(model.getSelectedIds(), [shapes[0].id]);
    const points = shapes[0].points;
    assert.deepEqual(points[0], { x: 0, y: 0 });
    assert.deepEqual(points[points.length - 1], { x: 300, y: 0 });
});

test('表15・16: 吸い付きがどちらもnull: 開いた新しい線（相手の線は変わらない）', () => {
    const { model, snapper, counts } = setup([shapeItem(makeLine('a', 0, 0, 100, 0))]);
    const trace = straightTrace(100, 0, 200, 0);
    assert.equal(snapper.commitFreehandLine(trace, 'freehand', null, null), true);
    const shapes = model.getShapes();
    assert.equal(shapes.length, 2);
    assert.equal(shapes[0].id, 'a');
    assert.equal(shapes[1].closed, false);
    assert.equal(counts.begin, 1);
    assert.equal(counts.commit, 1);
});

test('吸い付くだけ（ほかの図形の頂点）を渡しても開いた新しい線', () => {
    const { model, snapper } = setup([shapeItem(makeLine('a', 0, 0, 100, 0))]);
    const trace = straightTrace(100, 0, 200, 0);
    const vertexSnap = { kind: 'vertex', shapeId: 'a', x: 100, y: 0 };
    assert.equal(snapper.commitFreehandLine(trace, 'freehand', vertexSnap, vertexSnap), true);
    assert.equal(model.getShapes().length, 2);
});

test('ロックした線の端点への吸い付きは開いた新しい線', () => {
    const { model, snapper } = setup([shapeItem(makeLine('a', 0, 0, 100, 0), true)]);
    const trace = straightTrace(100, 0, 200, 0);
    assert.equal(snapper.commitFreehandLine(trace, 'freehand', snapAt('a', 'end', 100, 0), null), true);
    assert.equal(model.getShapes().length, 2);
    assert.equal(model.getShapes()[0].id, 'a');
});

test('相手の線がもう無い吸い付き: 跡を捨てず開いた新しい線', () => {
    const { model, snapper } = setup([]);
    const trace = straightTrace(100, 0, 200, 0);
    assert.equal(snapper.commitFreehandLine(trace, 'freehand', snapAt('gone', 'end', 100, 0), null), true);
    const shapes = model.getShapes();
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].closed, false);
});

test('描き足せる点が無い（計画がnull）: falseで何も作らない・記録しない', () => {
    const { model, snapper, counts } = setup([shapeItem(makeLine('a', 0, 0, 100, 0))]);
    const trace = [{ x: 100, y: 0 }, { x: 101, y: 0 }, { x: 102, y: 0 }];
    assert.equal(snapper.commitFreehandLine(trace, 'freehand', snapAt('a', 'end', 100, 0), null), false);
    assert.equal(model.getShapes().length, 1);
    assert.equal(counts.begin, 0);
    assert.equal(counts.commit, 0);
});

test('相手の点と区間の値が変わらない（曲線の区間の線へ描き足す）', () => {
    const { model, snapper } = setup([shapeItem(makeCurvedPath('a'))]);
    const before = model.getShapes()[0].toJSON();
    const trace = straightTrace(100, 0, 200, 0);
    snapper.commitFreehandLine(trace, 'freehand', snapAt('a', 'end', 100, 0), null);
    const after = model.getShapes()[0].toJSON();
    assert.deepEqual(after.points.slice(0, 2), before.points);
    assert.deepEqual(after.segments[0], before.segments[0]);
});

test('点の種類: 相手の端が曲線の区間で跡がまっすぐ続く → つなぎ目はなめらか', () => {
    const { model, snapper } = setup([shapeItem(makeCurvedPath('a'))]);
    const trace = straightTrace(100, 0, 200, 0);
    snapper.commitFreehandLine(trace, 'freehand', snapAt('a', 'end', 100, 0), null);
    assert.equal(isSmoothAnchor(model.getShapes()[0].toJSON(), 1), true);
});

test('点の種類: 相手の端が直線の区間 → つなぎ目は角', () => {
    const { model, snapper } = setup([shapeItem(makeLine('a', 0, 0, 100, 0))]);
    const trace = straightTrace(100, 0, 200, 0);
    snapper.commitFreehandLine(trace, 'freehand', snapAt('a', 'end', 100, 0), null);
    assert.equal(isSmoothAnchor(model.getShapes()[0].toJSON(), 1), false);
});

test('点の種類: 相手にヒゲがあり跡が直角に曲がって始まる → つなぎ目は角', () => {
    const { model, snapper } = setup([shapeItem(makeCurvedPath('a'))]);
    const trace = straightTrace(100, 0, 100, 100);
    snapper.commitFreehandLine(trace, 'freehand', snapAt('a', 'end', 100, 0), null);
    assert.equal(isSmoothAnchor(model.getShapes()[0].toJSON(), 1), false);
});

test('跡を書き換えない', () => {
    const { snapper } = setup([shapeItem(makeLine('a', 0, 0, 100, 0))]);
    const trace = straightTrace(101, 1, 200, 0);
    const copy = trace.map((point) => ({ x: point.x, y: point.y }));
    snapper.commitFreehandLine(trace, 'freehand', snapAt('a', 'end', 100, 0), null);
    assert.deepEqual(trace, copy);
});
