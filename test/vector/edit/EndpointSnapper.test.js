/**
 * 責務: EndpointSnapper（端点への吸い付きの照会と、描き足し・結合・閉じる操作のモデルへの反映の手順）の振る舞いを検証する。
 * 偽のmodel・editRecorderでの呼び出し順の検証と、実物のVectorModel・SnapshotAdapter・HistoryManagerを組み合わせたUndo/Redoの往復を含む。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EndpointSnapper } from '../../../js/vector/edit/EndpointSnapper.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { SnapshotAdapter } from '../../../js/vector/edit/SnapshotAdapter.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Path } from '../../../js/common/shapes/Path.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { createDrawnCurve, addDrawnPoint, moveDrawnTip } from '../../../js/common/shapes/PathJoinRules.js';
import { isSmoothAnchor } from '../../../js/common/shapes/BezierHandle.js';

/**
 * 2点を結ぶ開いたパス（頂点2つ・`'bezier'`の区間1つ）を作る。引っ張る点は始点→終点を3等分する点（曲線の図形の例だった形と同じ）。
 * @param {number} x1 - 始点X
 * @param {number} y1 - 始点Y
 * @param {number} x2 - 終点X
 * @param {number} y2 - 終点Y
 * @param {string|null} [strokeColor='#000000'] - 線の色
 * @param {number} [strokeWidth=2] - 線の太さ
 * @param {string|null} [fillColor=null] - 塗りの色
 * @returns {Path} 開いたパス
 */
function makeBezierLine(x1, y1, x2, y2, strokeColor = '#000000', strokeWidth = 2, fillColor = null) {
    const segment = {
        kind: 'bezier',
        control1: { x: x1 + (x2 - x1) / 3, y: y1 + (y2 - y1) / 3 },
        control2: { x: x1 + (x2 - x1) * 2 / 3, y: y1 + (y2 - y1) * 2 / 3 },
    };
    return new Path([{ x: x1, y: y1 }, { x: x2, y: y2 }], false, strokeColor, strokeWidth, fillColor, [segment]);
}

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
 * idを直接代入したパスを作る。
 * @param {string} id 代入するid
 * @param {Array<{x:number,y:number}>} points 頂点
 * @param {boolean} [closed=false] 閉じているか
 * @returns {Path} パス
 */
function makePath(id, points, closed = false) {
    const path = new Path(points, closed, '#445566', 3);
    path.id = id;
    return path;
}

/**
 * idを直接代入した曲線（頂点2つ・`'bezier'`の区間1つの開いたパス）を作る。
 * @param {string} id 代入するid
 * @returns {Path} 曲線のパス
 */
function makeCurve(id) {
    const curve = makeBezierLine(0, 0, 10, 10, '#000000', 1);
    curve.id = id;
    return curve;
}

/**
 * 偽のmodel・editRecorder・screenLengthToWorldとEndpointSnapperを作る。
 * @param {Array<Object>} shapes getShapesが返す図形（重なり順）
 * @param {Object|null} draft getDraftShapeが返す作成途中の図形
 * @param {number} [tolerance=0] screenLengthToWorldが返す値
 * @returns {{ snapper: EndpointSnapper, calls: Array<Array<*>>, lengths: Array<number> }} 手順と呼び出し記録
 */
function setupFake(shapes, draft, tolerance = 0) {
    const calls = [];
    const lengths = [];
    const model = {
        getShapes: () => shapes,
        getEditableShapes: () => shapes,
        getDraftShape: () => draft,
        cancelDraft: () => { calls.push(['cancelDraft']); },
        replaceShape: (...args) => {
            calls.push(['replaceShape', ...args]);
            return 'placed';
        },
        // 終えた結果を選ぶ呼び出しは呼び出しの順の記録に含めない（選択の検証は EndpointSnapper.selection.test.js）
        setSelection: () => {}
    };
    const editRecorder = {
        beginEdit: () => { calls.push(['beginEdit']); },
        commitEdit: () => { calls.push(['commitEdit']); return true; }
    };
    const screenLengthToWorld = (length) => {
        lengths.push(length);
        return tolerance;
    };
    const snapper = new EndpointSnapper({ model, editRecorder, screenLengthToWorld });
    return { snapper, calls, lengths };
}

/**
 * 実物のVectorModel・SnapshotAdapter・HistoryManager・EndpointSnapperを組み合わせる（換算は等倍）。
 * @param {Array<Object>} shapes 入れる図形（重なり順。idは代入済み）
 * @returns {{ model: VectorModel, history: HistoryManager, snapper: EndpointSnapper }} 組み合わせた実物
 */
function setupReal(shapes) {
    const model = new VectorModel();
    model.replaceAllShapes(shapes);
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => true });
    const history = new HistoryManager({
        capture: () => adapter.capture(),
        restore: (snapshot) => adapter.restore(snapshot)
    });
    const snapper = new EndpointSnapper({ model, editRecorder: history, screenLengthToWorld: (length) => length });
    return { model, history, snapper };
}

/**
 * モデルの図形一式を図形データ（toJSON）の配列で返す。
 * @param {VectorModel} model モデル
 * @returns {Array<Object>} 図形データの配列（重なり順）
 */
function dump(model) {
    return model.getShapes().map((s) => s.toJSON());
}

/**
 * 実物のモデルで直線を描いた状態（作成途中の図形がある）にする。
 * @param {VectorModel} model モデル
 * @param {number} x1 描き始めx
 * @param {number} y1 描き始めy
 * @param {number} x2 描き終えx
 * @param {number} y2 描き終えy
 */
function drawLine(model, x1, y1, x2, y2) {
    model.startDraft(x1, y1, 'pen');
    model.updateDraft(x2, y2);
}

test('findDrawSnap: 直線・曲線以外の種別ではnull。screenLengthToWorldもgetShapesも呼ばない', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const { snapper, calls, lengths } = setupFake([a], null, 1000);
    for (const type of ['rect', 'circle', 'arc', 'path', 'unknown']) {
        assert.equal(snapper.findDrawSnap(type, { x: 0, y: 0 }), null);
    }
    assert.deepEqual(lengths, []);
    assert.deepEqual(calls, []);
});

test('findDrawSnap: 直線では許容距離がscreenLengthToWorld(8)の戻り値になり、SnapTargetを返す', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const near = setupFake([a], null, 20);
    assert.deepEqual(near.snapper.findDrawSnap('pen', { x: 115, y: 0 }), { shapeId: 'a', end: 'end', x: 100, y: 0 });
    assert.deepEqual(near.lengths, [8]);
    const far = setupFake([a], null, 10);
    assert.equal(far.snapper.findDrawSnap('pen', { x: 115, y: 0 }), null);
    assert.deepEqual(far.lengths, [8]);
});

test('findDrawSnap: 呼び出しのたびに換算する', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const { snapper, lengths } = setupFake([a], null, 8);
    snapper.findDrawSnap('pen', { x: 0, y: 0 });
    snapper.findDrawSnap('pen', { x: 0, y: 0 });
    assert.deepEqual(lengths, [8, 8]);
});

test('resolveDragEndpoint: 端点のハンドルは start/end、途中の頂点・moveは null、無いid・2点の曲線のパスの制御点は null（始点・終点は端点）', () => {
    const line = makeLine('l', 0, 0, 10, 0);
    const path = makePath('p', [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }]);
    const curve = makeCurve('k');
    const { snapper, calls, lengths } = setupFake([line, path, curve], null);
    assert.equal(snapper.resolveDragEndpoint('l', 'start'), 'start');
    assert.equal(snapper.resolveDragEndpoint('l', 'end'), 'end');
    assert.equal(snapper.resolveDragEndpoint('l', 'move'), null);
    assert.equal(snapper.resolveDragEndpoint('p', 'vertex-0'), 'start');
    assert.equal(snapper.resolveDragEndpoint('p', 'vertex-1'), null);
    assert.equal(snapper.resolveDragEndpoint('p', 'vertex-2'), 'end');
    assert.equal(snapper.resolveDragEndpoint('k', 'vertex-0'), 'start');
    assert.equal(snapper.resolveDragEndpoint('k', 'vertex-1'), 'end');
    assert.equal(snapper.resolveDragEndpoint('k', 'control'), null);
    assert.equal(snapper.resolveDragEndpoint('none', 'start'), null);
    assert.deepEqual(calls, []);
    assert.deepEqual(lengths, []);
});

test('findDragSnap: ドラッグしている端点は対象外。直線のもう一方の端点も対象外。別の線の端点には吸い付く', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const b = makeLine('b', 200, 0, 300, 0);
    const { snapper, lengths } = setupFake([a, b], null, 10);
    assert.equal(snapper.findDragSnap({ shapeId: 'a', end: 'end' }, { x: 100, y: 0 }), null);
    assert.equal(snapper.findDragSnap({ shapeId: 'a', end: 'end' }, { x: 0, y: 0 }), null);
    assert.deepEqual(
        snapper.findDragSnap({ shapeId: 'a', end: 'end' }, { x: 205, y: 0 }),
        { shapeId: 'b', end: 'start', x: 200, y: 0 }
    );
    assert.deepEqual(lengths, [8, 8, 8]);
});

test('findDragSnap: 頂点4つ以上の開いたパスではもう一方の端点に吸い付く', () => {
    const p = makePath('p', [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }]);
    const { snapper } = setupFake([p], null, 10);
    assert.deepEqual(
        snapper.findDragSnap({ shapeId: 'p', end: 'start' }, { x: 3, y: 100 }),
        { shapeId: 'p', end: 'end', x: 0, y: 100 }
    );
});

test('commitDrawnLine（両方null）: falseで、モデル・記録先・換算のいずれも呼ばない', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const draft = makeLine(null, 200, 0, 300, 0);
    const { snapper, calls, lengths } = setupFake([a], draft, 5);
    assert.equal(snapper.commitDrawnLine(null, null, 'pen'), false);
    assert.deepEqual(calls, []);
    assert.deepEqual(lengths, []);
});

test('commitDrawnLine（描き足し）: cancelDraft→beginEdit→replaceShape→commitEditの順。keepId:true・select:false・換算は5', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const draft = makeLine(null, 100, 0, 200, 0);
    const { snapper, calls, lengths } = setupFake([a], draft, 5);
    assert.equal(snapper.commitDrawnLine({ shapeId: 'a', end: 'end' }, null, 'pen'), true);
    assert.deepEqual(calls.map((c) => c[0]), ['cancelDraft', 'beginEdit', 'replaceShape', 'commitEdit']);
    const [, targetId, path, options] = calls[2];
    assert.equal(targetId, 'a');
    assert.deepEqual(path.toJSON().points, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 0 }]);
    assert.deepEqual(options, { keepId: true, removeIds: [], select: false });
    assert.deepEqual(lengths, [5]);
});

test('commitDrawnLine（結合）: removeIdsにもう一方、keepId:false', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const b = makeLine('b', 200, 0, 300, 0);
    const draft = makeLine(null, 100, 0, 200, 0);
    const { snapper, calls } = setupFake([a, b], draft, 5);
    assert.equal(snapper.commitDrawnLine({ shapeId: 'a', end: 'end' }, { shapeId: 'b', end: 'start' }, 'pen'), true);
    const [, targetId, , options] = calls[2];
    assert.equal(targetId, 'a');
    assert.deepEqual(options, { keepId: false, removeIds: ['b'], select: false });
});

test('commitDrawnLine（何も起きない）: cancelDraftだけを呼びtrue。beginEdit・replaceShape・commitEditを呼ばない', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const draft = makeLine(null, 100, 0, 100, 0);
    const { snapper, calls, lengths } = setupFake([a], draft, 5);
    assert.equal(snapper.commitDrawnLine({ shapeId: 'a', end: 'end' }, { shapeId: 'a', end: 'end' }, 'pen'), true);
    assert.deepEqual(calls, [['cancelDraft']]);
    assert.deepEqual(lengths, [5]);
});

test('commitDrawnLine（閉じられない線）: 直線の両端では cancelDraftだけでtrue', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const draft = makeLine(null, 100, 0, 0, 0);
    const { snapper, calls } = setupFake([a], draft, 5);
    assert.equal(snapper.commitDrawnLine({ shapeId: 'a', end: 'end' }, { shapeId: 'a', end: 'start' }, 'pen'), true);
    assert.deepEqual(calls, [['cancelDraft']]);
});

test('commitDrawnLine（作成途中の図形が無い）: 計画なしとして扱い、cancelDraftだけでtrue', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const { snapper, calls } = setupFake([a], null, 5);
    assert.equal(snapper.commitDrawnLine({ shapeId: 'a', end: 'end' }, null, 'pen'), true);
    assert.deepEqual(calls, [['cancelDraft']]);
});

test('joinDraggedEndpoint（結合）: beginEdit/commitEditを呼ばず、replaceShape（select:true）だけを呼びtrue', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const b = makeLine('b', 200, 0, 300, 0);
    a.setVertex(1, 200, 0);
    const { snapper, calls, lengths } = setupFake([a, b], null, 5);
    assert.equal(
        snapper.joinDraggedEndpoint({ shapeId: 'a', end: 'end' }, { shapeId: 'b', end: 'start', x: 200, y: 0 }),
        true
    );
    assert.deepEqual(calls.map((c) => c[0]), ['replaceShape']);
    const [, targetId, , options] = calls[0];
    assert.equal(targetId, 'a');
    assert.deepEqual(options, { keepId: false, removeIds: ['b'], select: true });
    assert.deepEqual(lengths, [5]);
});

test('joinDraggedEndpoint（計画null）: 何も呼ばずfalse（snapなし・同じ端点）', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const { snapper, calls } = setupFake([a], null, 5);
    assert.equal(snapper.joinDraggedEndpoint({ shapeId: 'a', end: 'end' }, null), false);
    assert.equal(
        snapper.joinDraggedEndpoint({ shapeId: 'a', end: 'end' }, { shapeId: 'a', end: 'end', x: 100, y: 0 }),
        false
    );
    assert.deepEqual(calls, []);
});

test('実物の組み合わせ: 直線からの描き足し → 同じidの開いたパス・結果の線が選ばれる・履歴1件。undoで元の直線・redoで描き足し後', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const m = makeLine('m', 0, 50, 10, 50);
    const { model, history, snapper } = setupReal([a, m]);
    const original = dump(model);

    drawLine(model, 100, 0, 200, 0);
    assert.equal(snapper.commitDrawnLine({ shapeId: 'a', end: 'end' }, null, 'pen'), true);
    const extended = dump(model);
    assert.equal(model.getDraftShape(), null);
    assert.deepEqual(model.getSelectedIds(), ['a']);
    assert.equal(extended.length, 2);
    assert.equal(extended[0].id, 'a');
    assert.equal(extended[0].type, 'path');
    assert.equal(extended[0].closed, false);
    assert.deepEqual(extended[0].points, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 0 }]);
    assert.equal(extended[1].id, 'm');
    assert.equal(history.canUndo(), true);

    assert.equal(history.undo(), true);
    assert.deepEqual(dump(model), original);
    assert.equal(history.canUndo(), false, '履歴は1件だけ');
    assert.equal(history.redo(), true);
    assert.deepEqual(dump(model), extended);
});

test('実物の組み合わせ: 結合（間に別の図形）→ 新しいidが奥の位置に入りもう一方が除かれる。undo/redoで往復', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const m = makeLine('m', 0, 50, 10, 50);
    const b = makeLine('b', 200, 0, 300, 0);
    const { model, history, snapper } = setupReal([a, m, b]);
    const original = dump(model);

    drawLine(model, 100, 0, 200, 0);
    assert.equal(snapper.commitDrawnLine({ shapeId: 'a', end: 'end' }, { shapeId: 'b', end: 'start' }, 'pen'), true);
    const joined = dump(model);
    assert.equal(joined.length, 2);
    assert.equal(joined[0].type, 'path');
    assert.notEqual(joined[0].id, 'a');
    assert.deepEqual(joined[0].points, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 0 }, { x: 300, y: 0 }]);
    assert.equal(joined[1].id, 'm');
    assert.deepEqual(model.getSelectedIds(), [joined[0].id]);

    assert.equal(history.undo(), true);
    assert.deepEqual(dump(model), original);
    assert.equal(history.canUndo(), false);
    assert.equal(history.redo(), true);
    assert.deepEqual(dump(model), joined);
});

test('実物の組み合わせ: 開いたパスの両端で描いて閉じる → 元のidの閉じたパス', () => {
    const p = makePath('p', [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }]);
    const { model, history, snapper } = setupReal([p]);

    drawLine(model, 100, 100, 0, 0);
    assert.equal(snapper.commitDrawnLine({ shapeId: 'p', end: 'end' }, { shapeId: 'p', end: 'start' }, 'pen'), true);
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].id, 'p');
    assert.equal(shapes[0].closed, true);
    assert.equal(history.canUndo(), true);
    history.undo();
    assert.equal(dump(model)[0].closed, false);
});

test('実物の組み合わせ: 何も起きない場合（同じ端点・頂点2つの線を閉じる）は図形一式が変わらず履歴が増えない', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const { model, history, snapper } = setupReal([a]);
    const original = dump(model);

    drawLine(model, 100, 0, 100, 0);
    assert.equal(snapper.commitDrawnLine({ shapeId: 'a', end: 'end' }, { shapeId: 'a', end: 'end' }, 'pen'), true);
    assert.deepEqual(dump(model), original);
    assert.equal(model.getDraftShape(), null);
    assert.equal(history.canUndo(), false);

    drawLine(model, 100, 0, 0, 0);
    assert.equal(snapper.commitDrawnLine({ shapeId: 'a', end: 'end' }, { shapeId: 'a', end: 'start' }, 'pen'), true);
    assert.deepEqual(dump(model), original);
    assert.equal(history.canUndo(), false);
});

test('実物の組み合わせ: ハンドルのドラッグで結合 → 履歴1件・結果だけが選択・undoでドラッグ前の位置と図形一式に戻る', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const b = makeLine('b', 200, 0, 300, 0);
    const { model, history, snapper } = setupReal([a, b]);
    const original = dump(model);
    model.setSelection(['a']);

    const dragged = { shapeId: 'a', end: 'end' };
    history.beginEdit();
    const snap = snapper.findDragSnap(dragged, { x: 197, y: 0 });
    assert.deepEqual(snap, { shapeId: 'b', end: 'start', x: 200, y: 0 });
    model.updateVertex('a', 1, snap.x, snap.y);
    assert.equal(snapper.joinDraggedEndpoint(dragged, snap), true);
    history.commitEdit();

    const joined = dump(model);
    assert.equal(joined.length, 1);
    assert.equal(joined[0].type, 'path');
    assert.deepEqual(joined[0].points, [{ x: 0, y: 0 }, { x: 200, y: 0 }, { x: 300, y: 0 }]);
    assert.deepEqual(model.getSelectedIds(), [joined[0].id]);
    assert.equal(history.canUndo(), true);

    assert.equal(history.undo(), true);
    assert.deepEqual(dump(model), original);
    assert.equal(history.canUndo(), false, '履歴は1件だけ');
    assert.equal(history.redo(), true);
    assert.deepEqual(dump(model), joined);
});

test('実物の組み合わせ: ハンドルのドラッグで自身のもう一方の端点に重ねて閉じる（頂点が1つ減る・元のid）', () => {
    const p = makePath('p', [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }]);
    const { model, history, snapper } = setupReal([p]);
    model.setSelection(['p']);

    const dragged = { shapeId: 'p', end: 'end' };
    history.beginEdit();
    const snap = snapper.findDragSnap(dragged, { x: 3, y: 0 });
    assert.deepEqual(snap, { shapeId: 'p', end: 'start', x: 0, y: 0 });
    model.updateVertex('p', 3, snap.x, snap.y);
    assert.equal(snapper.joinDraggedEndpoint(dragged, snap), true);
    history.commitEdit();

    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].id, 'p');
    assert.equal(shapes[0].closed, true);
    assert.equal(shapes[0].points.length, 3);
    assert.deepEqual(model.getSelectedIds(), ['p']);
    assert.equal(history.undo(), true);
    assert.equal(dump(model)[0].points.length, 4);
    assert.equal(dump(model)[0].closed, false);
});

/**
 * 線を引く手順の検証用に、replaceDraft・commitDraftも記録する偽のmodel・editRecorder・screenLengthToWorldとEndpointSnapperを作る。
 * @param {Array<Object>} shapes getShapesが返す図形（重なり順）
 * @param {Object|null} draft getDraftShapeが返す作成途中の図形
 * @param {number} [tolerance=0] screenLengthToWorldが返す値
 * @returns {{ snapper: EndpointSnapper, calls: Array<Array<*>>, lengths: Array<number> }} 手順と呼び出し記録
 */
function setupFakeDrawing(shapes, draft, tolerance = 0) {
    const calls = [];
    const lengths = [];
    const model = {
        getShapes: () => shapes,
        getEditableShapes: () => shapes,
        getDraftShape: () => draft,
        cancelDraft: () => { calls.push(['cancelDraft']); },
        replaceDraft: (shape) => { calls.push(['replaceDraft', shape]); return true; },
        commitDraft: () => { calls.push(['commitDraft']); },
        replaceShape: (...args) => {
            calls.push(['replaceShape', ...args]);
            return 'placed';
        },
        // 終えた結果を選ぶ呼び出しは呼び出しの順の記録に含めない（選択の検証は EndpointSnapper.selection.test.js）
        setSelection: () => {}
    };
    const editRecorder = {
        beginEdit: () => { calls.push(['beginEdit']); },
        commitEdit: () => { calls.push(['commitEdit']); return true; }
    };
    const screenLengthToWorld = (length) => {
        lengths.push(length);
        return tolerance;
    };
    const snapper = new EndpointSnapper({ model, editRecorder, screenLengthToWorld });
    return { snapper, calls, lengths };
}

/**
 * 呼び出し記録から名前の並びだけを取り出す。
 * @param {Array<Array<*>>} calls 呼び出し記録
 * @returns {Array<string>} 呼び出し名の並び
 */
function names(calls) {
    return calls.map((c) => c[0]);
}

test('isDrawingLine: 作成途中が無い・弧・閉じたパスではfalse、直線・開いたパスではtrue（記録先に触れない）', () => {
    const none = setupFakeDrawing([], null);
    assert.equal(none.snapper.isDrawingLine(), false);
    assert.equal(setupFakeDrawing([], undefined).snapper.isDrawingLine(), false);
    assert.equal(setupFakeDrawing([], makeArc(null)).snapper.isDrawingLine(), false);
    assert.equal(setupFakeDrawing([], makeLine(null, 0, 0, 10, 0)).snapper.isDrawingLine(), true);
    const open = setupFakeDrawing([], makePath(null, [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }]));
    assert.equal(open.snapper.isDrawingLine(), true);
    const closed = makePath(null, [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], true);
    assert.equal(setupFakeDrawing([], closed).snapper.isDrawingLine(), false);
    assert.deepEqual(open.calls, []);
    assert.deepEqual(open.lengths, []);
});

test('findDrawnLineSnap: 作成途中が無ければnullで換算を呼ばない。あれば許容距離はscreenLengthToWorld(8)', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const none = setupFakeDrawing([a], null, 10);
    assert.equal(none.snapper.findDrawnLineSnap(null, { x: 100, y: 0 }), null);
    assert.deepEqual(none.lengths, []);

    const draft = makeLine(null, 200, 0, 300, 0);
    const { snapper, lengths } = setupFakeDrawing([a], draft, 10);
    assert.deepEqual(snapper.findDrawnLineSnap(null, { x: 105, y: 0 }), { shapeId: 'a', end: 'end', x: 100, y: 0 });
    assert.deepEqual(lengths, [8]);
    assert.equal(snapper.findDrawnLineSnap({ shapeId: 'a', end: 'end' }, { x: 105, y: 0 }), null);
});

test('getDrawnLineLastPoint: 作成途中が無ければnull。あれば最後の点（付いてくる線の先の1つ前）', () => {
    assert.equal(setupFakeDrawing([], null).snapper.getDrawnLineLastPoint(), null);
    const draft = makePath(null, [{ x: 0, y: 0 }, { x: 10, y: 5 }, { x: 30, y: 30 }]);
    assert.deepEqual(setupFakeDrawing([], draft).snapper.getDrawnLineLastPoint(), { x: 10, y: 5 });
});

test('clickDrawnLine: 作成途中が無ければfalseで何も呼ばない', () => {
    const { snapper, calls, lengths } = setupFakeDrawing([], null, 5);
    assert.equal(snapper.clickDrawnLine(null, null, 'pen'), false);
    assert.deepEqual(calls, []);
    assert.deepEqual(lengths, []);
});

test('clickDrawnLine（点を打つ）: replaceDraftだけで記録先に触れない。trueで換算は5', () => {
    const draft = makeLine(null, 0, 0, 100, 0);
    const { snapper, calls, lengths } = setupFakeDrawing([], draft, 5);
    assert.equal(snapper.clickDrawnLine(null, null, 'pen'), true);
    assert.deepEqual(names(calls), ['replaceDraft']);
    assert.deepEqual(calls[0][1].toJSON().points, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 0 }]);
    assert.deepEqual(lengths, [5]);
});

test('clickDrawnLine（閉じる）: 始点への吸い付き＋打った点3つ → replaceDraft→beginEdit→commitDraft→commitEdit。閉じたパス', () => {
    const draft = makePath(null, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 5 }]);
    const { snapper, calls, lengths } = setupFakeDrawing([], draft, 5);
    assert.equal(snapper.clickDrawnLine(null, { kind: 'drawnStart', x: 0, y: 0 }, 'pen'), false);
    assert.deepEqual(names(calls), ['replaceDraft', 'beginEdit', 'commitDraft', 'commitEdit']);
    const closed = calls[0][1].toJSON();
    assert.equal(closed.closed, true);
    assert.deepEqual(closed.points, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }]);
    assert.deepEqual(lengths, [5]);
});

test('clickDrawnLine（始点への吸い付きでも閉じられない）: 点を打つ', () => {
    const draft = makePath(null, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 0, y: 5 }]);
    const { snapper, calls } = setupFakeDrawing([], draft, 5);
    assert.equal(snapper.clickDrawnLine(null, { kind: 'drawnStart', x: 0, y: 0 }, 'pen'), true);
    assert.deepEqual(names(calls), ['replaceDraft']);
    assert.equal(calls[0][1].toJSON().points.length, 4);
});

test('clickDrawnLine（開いたまま終える）: 付いてくる線の先が最後の点と重なる → replaceDraft→beginEdit→commitDraft→commitEdit。換算は5', () => {
    const draft = makePath(null, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 103, y: 100 }]);
    const { snapper, calls, lengths } = setupFakeDrawing([], draft, 5);
    assert.equal(snapper.clickDrawnLine(null, null, 'pen'), false);
    assert.deepEqual(names(calls), ['replaceDraft', 'beginEdit', 'commitDraft', 'commitEdit']);
    assert.deepEqual(calls[0][1].toJSON().points, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }]);
    assert.deepEqual(lengths, [5]);
});

test('clickDrawnLine（始点と重なる）: 打った点が始点だけならcancelDraftだけで何も残さない', () => {
    const draft = makeLine(null, 0, 0, 2, 0);
    const { snapper, calls } = setupFakeDrawing([], draft, 5);
    assert.equal(snapper.clickDrawnLine(null, null, 'pen'), false);
    assert.deepEqual(names(calls), ['cancelDraft']);
});

test('clickDrawnLine（つながる）: 端点への吸い付き → cancelDraft→beginEdit→replaceShape→commitEdit', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const draft = makePath(null, [{ x: 200, y: 0 }, { x: 150, y: 50 }, { x: 100, y: 0 }]);
    const { snapper, calls, lengths } = setupFakeDrawing([a], draft, 5);
    const endSnap = { shapeId: 'a', end: 'end', x: 100, y: 0 };
    assert.equal(snapper.clickDrawnLine(null, endSnap, 'pen'), false);
    assert.deepEqual(names(calls), ['cancelDraft', 'beginEdit', 'replaceShape', 'commitEdit']);
    assert.equal(calls[2][1], 'a');
    assert.equal(calls[2][3].select, false);
    assert.deepEqual(lengths, [5, 5]);
});

test('finishDrawnLine: 作成途中が無ければ何もしない。始点だけならcancelDraftだけ（記録しない）', () => {
    const none = setupFakeDrawing([], null, 5);
    none.snapper.finishDrawnLine(null, 'pen');
    assert.deepEqual(none.calls, []);

    const one = setupFakeDrawing([], makeLine(null, 0, 0, 50, 0), 5);
    one.snapper.finishDrawnLine(null, 'pen');
    assert.deepEqual(names(one.calls), ['cancelDraft']);
});

test('finishDrawnLine: 描き始めが端点でなければreplaceDraft→beginEdit→commitDraft→commitEdit', () => {
    const draft = makePath(null, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }]);
    const { snapper, calls } = setupFakeDrawing([], draft, 5);
    snapper.finishDrawnLine(null, 'pen');
    assert.deepEqual(names(calls), ['replaceDraft', 'beginEdit', 'commitDraft', 'commitEdit']);
    assert.deepEqual(calls[0][1].toJSON().points, [{ x: 0, y: 0 }, { x: 100, y: 0 }]);
    assert.equal(calls[0][1].toJSON().type, 'path');
});

test('finishDrawnLine: 描き始めが端点ならcancelDraft→beginEdit→replaceShape(描き足し)→commitEdit', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const draft = makePath(null, [{ x: 100, y: 0 }, { x: 150, y: 50 }, { x: 200, y: 50 }]);
    const { snapper, calls } = setupFakeDrawing([a], draft, 5);
    snapper.finishDrawnLine({ shapeId: 'a', end: 'end' }, 'pen');
    assert.deepEqual(names(calls), ['cancelDraft', 'beginEdit', 'replaceShape', 'commitEdit']);
    assert.equal(calls[2][1], 'a');
    assert.deepEqual(calls[2][2].toJSON().points, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 150, y: 50 }]);
    assert.deepEqual(calls[2][3], { keepId: true, removeIds: [], select: false });
});

test('removeDrawnLinePoint: 作成途中が無ければfalse。点が複数ならreplaceDraftでtrue。始点だけならcancelDraftでfalse。記録先に触れない', () => {
    assert.equal(setupFakeDrawing([], null).snapper.removeDrawnLinePoint('pen'), false);

    const multi = setupFakeDrawing([], makePath(null, [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 5 }]));
    assert.equal(multi.snapper.removeDrawnLinePoint('pen'), true);
    assert.deepEqual(names(multi.calls), ['replaceDraft']);
    assert.deepEqual(multi.calls[0][1].toJSON().points, [{ x: 0, y: 0 }, { x: 20, y: 5 }]);

    const one = setupFakeDrawing([], makeLine(null, 0, 0, 10, 0));
    assert.equal(one.snapper.removeDrawnLinePoint('pen'), false);
    assert.deepEqual(names(one.calls), ['cancelDraft']);
});

test('実物の組み合わせ: 点を5つ打って開いたまま終える → 開いたパス1つ・選択は空・履歴1件・undo/redo', () => {
    const { model, history, snapper } = setupReal([]);
    model.startDraft(0, 0, 'pen');
    const pts = [{ x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }, { x: 0, y: 200 }];
    for (const p of pts) {
        model.updateDraft(p.x, p.y);
        assert.equal(snapper.clickDrawnLine(null, null, 'pen'), true);
        assert.equal(history.canUndo(), false);
        assert.deepEqual(dump(model), []);
    }
    model.updateDraft(0, 200);
    assert.equal(snapper.clickDrawnLine(null, null, 'pen'), false);
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].type, 'path');
    assert.equal(shapes[0].closed, false);
    assert.deepEqual(shapes[0].points, [{ x: 0, y: 0 }, ...pts]);
    assert.deepEqual(model.getSelectedIds(), [shapes[0].id]);
    assert.equal(history.canUndo(), true);
    assert.equal(history.undo(), true);
    assert.deepEqual(dump(model), []);
    assert.equal(history.canUndo(), false);
    assert.equal(history.redo(), true);
    assert.deepEqual(dump(model), shapes);
});

test('実物の組み合わせ: 点2つで終えてもパス（ペン。履歴1件）', () => {
    const { model, history, snapper } = setupReal([]);
    model.startDraft(0, 0, 'pen');
    model.updateDraft(100, 0);
    assert.equal(snapper.clickDrawnLine(null, null, 'pen'), true);
    snapper.finishDrawnLine(null, 'pen');
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].type, 'path');
    assert.equal(history.canUndo(), true);
});

test('実物の組み合わせ: 始点に吸い付いて閉じる → 閉じたパス・履歴1件', () => {
    const { model, history, snapper } = setupReal([]);
    model.startDraft(0, 0, 'pen');
    for (const p of [{ x: 100, y: 0 }, { x: 100, y: 100 }]) {
        model.updateDraft(p.x, p.y);
        snapper.clickDrawnLine(null, null, 'pen');
    }
    model.updateDraft(0, 2);
    const snap = snapper.findDrawnLineSnap(null, { x: 0, y: 2 });
    assert.deepEqual(snap, { kind: 'drawnStart', x: 0, y: 0 });
    assert.equal(snapper.clickDrawnLine(null, snap, 'pen'), false);
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].type, 'path');
    assert.equal(shapes[0].closed, true);
    assert.deepEqual(shapes[0].points, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }]);
    assert.equal(history.canUndo(), true);
    assert.equal(history.undo(), true);
    assert.equal(history.canUndo(), false);
});

test('実物の組み合わせ: 既存の線の端点から引き始めて終える → 元のidの開いたパス・履歴1件・undoで元の直線', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const { model, history, snapper } = setupReal([a]);
    const original = dump(model);
    const startSnap = { shapeId: 'a', end: 'end' };
    model.startDraft(100, 0, 'pen');
    model.updateDraft(150, 50);
    assert.equal(snapper.clickDrawnLine(startSnap, null, 'pen'), true);
    model.updateDraft(200, 50);
    snapper.finishDrawnLine(startSnap, 'pen');
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].id, 'a');
    assert.equal(shapes[0].type, 'path');
    assert.deepEqual(shapes[0].points, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 150, y: 50 }]);
    assert.equal(shapes[0].strokeColor, '#112233');
    assert.equal(history.undo(), true);
    assert.deepEqual(dump(model), original);
    assert.equal(history.canUndo(), false);
});

test('実物の組み合わせ: 別の線の端点に吸い付いて終える → 1本・履歴1件', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const b = makeLine('b', 300, 0, 400, 0);
    const { model, history, snapper } = setupReal([a, b]);
    const startSnap = { shapeId: 'a', end: 'end' };
    model.startDraft(100, 0, 'pen');
    model.updateDraft(200, 50);
    snapper.clickDrawnLine(startSnap, null, 'pen');
    model.updateDraft(300, 0);
    const endSnap = snapper.findDrawnLineSnap(startSnap, { x: 303, y: 0 });
    assert.deepEqual(endSnap, { shapeId: 'b', end: 'start', x: 300, y: 0 });
    assert.equal(snapper.clickDrawnLine(startSnap, endSnap, 'pen'), false);
    assert.equal(dump(model).length, 1);
    assert.equal(history.canUndo(), true);
    assert.equal(history.undo(), true);
    assert.equal(dump(model).length, 2);
    assert.equal(history.canUndo(), false);
});

test('実物の組み合わせ: 両端とも別の線 → 3本が1本・もう一方が除かれる', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const b = makeLine('b', 300, 0, 400, 0);
    const { model, snapper } = setupReal([a, b]);
    const startSnap = { shapeId: 'a', end: 'end' };
    model.startDraft(100, 0, 'pen');
    model.updateDraft(200, 50);
    snapper.clickDrawnLine(startSnap, null, 'pen');
    model.updateDraft(300, 0);
    snapper.clickDrawnLine(startSnap, { shapeId: 'b', end: 'start', x: 300, y: 0 }, 'pen');
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.deepEqual(
        shapes[0].points,
        [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 50 }, { x: 300, y: 0 }, { x: 400, y: 0 }]
    );
    assert.equal(model.getShapes().some((s) => s.id === 'b'), false);
});

test('実物の組み合わせ: 両端とも別の線（前後に別の図形がある） → 新しいidの線が奥（基準の線）の位置に入る', () => {
    const back = makeLine('back', 0, 200, 50, 200);
    const a = makeLine('a', 0, 0, 100, 0);
    const mid = makeLine('mid', 0, 300, 50, 300);
    const b = makeLine('b', 300, 0, 400, 0);
    const front = makeLine('front', 0, 400, 50, 400);
    const { model, snapper } = setupReal([back, a, mid, b, front]);
    const startSnap = { shapeId: 'a', end: 'end' };
    model.startDraft(100, 0, 'pen');
    model.updateDraft(200, 50);
    snapper.clickDrawnLine(startSnap, null, 'pen');
    model.updateDraft(300, 0);
    snapper.clickDrawnLine(startSnap, { shapeId: 'b', end: 'start', x: 300, y: 0 }, 'pen');
    const ids = model.getShapes().map((s) => s.id);
    assert.equal(ids.length, 4);
    assert.equal(ids[0], 'back');
    assert.notEqual(ids[1], 'a');
    assert.notEqual(ids[1], 'b');
    assert.equal(model.getShapes()[1].toJSON().type, 'path');
    assert.deepEqual(ids.slice(2), ['mid', 'front']);
});

test('実物の組み合わせ: 描き始めが端点でなく、描き終えだけ別の線の端点 → 1本の開いたパス・元のid・履歴1件・undoで元に戻る', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const b = makeLine('b', 300, 0, 400, 0);
    const { model, history, snapper } = setupReal([a, b]);
    const original = dump(model);
    model.startDraft(200, 50, 'pen');
    model.updateDraft(250, 80);
    assert.equal(snapper.clickDrawnLine(null, null, 'pen'), true);
    model.updateDraft(300, 0);
    const endSnap = snapper.findDrawnLineSnap(null, { x: 303, y: 0 });
    assert.deepEqual(endSnap, { shapeId: 'b', end: 'start', x: 300, y: 0 });
    assert.equal(snapper.clickDrawnLine(null, endSnap, 'pen'), false);
    const shapes = dump(model);
    assert.equal(shapes.length, 2);
    assert.equal(shapes[1].id, 'b');
    assert.equal(shapes[1].type, 'path');
    assert.deepEqual(
        shapes[1].points,
        [{ x: 200, y: 50 }, { x: 250, y: 80 }, { x: 300, y: 0 }, { x: 400, y: 0 }]
    );
    assert.equal(history.canUndo(), true);
    assert.equal(history.undo(), true);
    assert.deepEqual(dump(model), original);
    assert.equal(history.canUndo(), false);
});

test('実物の組み合わせ: 既存の線の端点から引き始め、そのもう一方の端点で閉じる → 元のidの閉じたパス', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const { model, history, snapper } = setupReal([a]);
    const startSnap = { shapeId: 'a', end: 'end' };
    model.startDraft(100, 0, 'pen');
    model.updateDraft(50, 100);
    snapper.clickDrawnLine(startSnap, null, 'pen');
    model.updateDraft(0, 0);
    assert.equal(snapper.clickDrawnLine(startSnap, { shapeId: 'a', end: 'start', x: 0, y: 0 }, 'pen'), false);
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].id, 'a');
    assert.equal(shapes[0].closed, true);
    assert.equal(history.canUndo(), true);
});

test('実物の組み合わせ: 点を打つ・最後の点を消すの間は履歴・図形一式が変わらない', () => {
    const { model, history, snapper } = setupReal([]);
    model.startDraft(0, 0, 'pen');
    model.updateDraft(100, 0);
    snapper.clickDrawnLine(null, null, 'pen');
    model.updateDraft(100, 100);
    snapper.clickDrawnLine(null, null, 'pen');
    assert.equal(model.getDraftShape().toJSON().points.length, 4);
    assert.equal(snapper.removeDrawnLinePoint('pen'), true);
    assert.equal(model.getDraftShape().toJSON().points.length, 3);
    assert.equal(snapper.removeDrawnLinePoint('pen'), true);
    assert.equal(model.getDraftShape().toJSON().type, 'path');
    assert.equal(snapper.removeDrawnLinePoint('pen'), false);
    assert.equal(model.getDraftShape(), null);
    assert.equal(history.canUndo(), false);
    assert.deepEqual(dump(model), []);
});

test('実物の組み合わせ: 新しく引いた線のスタイルは直前に使った値（updateNewShapeStyleで変えた値）', () => {
    const { model, snapper } = setupReal([]);
    model.startDraft(0, 0, 'pen');
    model.updateDraft(100, 0);
    snapper.clickDrawnLine(null, null, 'pen');
    model.updateDraft(100, 100);
    model.updateNewShapeStyle({ strokeColor: '#abcdef', strokeWidth: 7 });
    snapper.finishDrawnLine(null, 'pen');
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].strokeColor, '#abcdef');
    assert.equal(shapes[0].strokeWidth, 7);
});

/**
 * 頂点を通る曲線（一様なCatmull-Romを3次ベジェに直した形）になる、全区間`'bezier'`の区間の並びを作る。
 * @param {Array<{x:number,y:number}>} points 頂点
 * @param {boolean} closed 閉じたパスか
 * @returns {Array<{kind: string, control1: {x: number, y: number}, control2: {x: number, y: number}}>} 区間の並び（開いたパスn−1・閉じたパスn個）
 */
function curveSegmentsThrough(points, closed) {
    const n = points.length;
    const m = closed ? n : n - 1;
    return Array.from({ length: m }, (_, i) => {
        const a = points[i];
        const b = points[(i + 1) % n];
        const prev = closed ? (i - 1 + m) % m : i - 1;
        const next = closed ? (i + 1) % m : i + 1;
        const q0 = prev >= 0 && prev !== i ? points[prev] : { x: 2 * a.x - b.x, y: 2 * a.y - b.y };
        const q3 = next < m && next !== i ? points[(next + 1) % n] : { x: 2 * b.x - a.x, y: 2 * b.y - a.y };
        return bez(
            a.x + (b.x - q0.x) / 6, a.y + (b.y - q0.y) / 6,
            b.x - (q3.x - a.x) / 6, b.y - (q3.y - a.y) / 6,
        );
    });
}

/**
 * 区間がすべて曲線（`'bezier'`）のパスを作る。idは代入しない。
 * @param {Array<{x:number,y:number}>} points 頂点
 * @returns {Path} 曲線の区間の開いたパス
 */
function makeSmoothDraft(points) {
    return new Path(points, false, undefined, undefined, undefined, curveSegmentsThrough(points, false));
}

/**
 * 曲線のツールの作成途中の線（`'bezier'`の区間だけの開いたパス）を、描き始めの口と点を打つ・先を動かす口で組み立てる。
 * @param {Array<{x:number,y:number}>} points 作成途中の線の頂点（付いてくる線の先を含む。2つ以上）
 * @returns {Path} 曲線のツールの作成途中の線
 */
function makeCurveDraft(points) {
    let draft = createDrawnCurve(points[0].x, points[0].y, points[1].x, points[1].y);
    for (let k = 2; k < points.length; k++) {
        draft = moveDrawnTip(addDrawnPoint(draft, 'pen'), points[k], 'pen');
    }
    return draft;
}

/**
 * 区間の値（`'bezier'`）を作る。
 * @param {number} x1 control1のx
 * @param {number} y1 control1のy
 * @param {number} x2 control2のx
 * @param {number} y2 control2のy
 * @returns {{kind: string, control1: {x: number, y: number}, control2: {x: number, y: number}}} 区間の値
 */
function bez(x1, y1, x2, y2) {
    return { kind: 'bezier', control1: { x: x1, y: y1 }, control2: { x: x2, y: y2 } };
}

/**
 * 実物のモデルで曲線のツールの作成途中の線（頂点2つの`'bezier'`のパス）がある状態にする。
 * @param {VectorModel} model モデル
 * @param {Array<{x:number,y:number}>} points 作成途中の線の頂点
 */
function startSmoothDraft(model, points) {
    model.startDraft(points[0].x, points[0].y, 'pen');
    model.replaceDraft(makeCurveDraft(points));
}

test('moveDrawnLineTip: 作成途中が無い・続けて引く線の形でないときは何も呼ばず、あればreplaceDraftを1回（記録先に触れない）', () => {
    const none = setupFakeDrawing([], null);
    none.snapper.moveDrawnLineTip({ x: 5, y: 5 }, 'curve');
    assert.deepEqual(none.calls, []);
    const rect = setupFakeDrawing([], makeArc(null));
    rect.snapper.moveDrawnLineTip({ x: 5, y: 5 }, 'curve');
    assert.deepEqual(rect.calls, []);
    const { snapper, calls, lengths } = setupFakeDrawing([], makeCurveDraft([{ x: 0, y: 0 }, { x: 60, y: 0 }]));
    snapper.moveDrawnLineTip({ x: 60, y: 60 }, 'curve');
    assert.deepEqual(names(calls), ['replaceDraft']);
    assert.deepEqual(lengths, []);
    const data = calls[0][1].toJSON();
    assert.deepEqual(data.points, [{ x: 0, y: 0 }, { x: 60, y: 60 }]);
    assert.deepEqual(data.segments, [bez(20, 20, 40, 40)]);
});

test('moveDrawnLineTip（ペン）: 末尾の頂点だけを動かしたパスになる', () => {
    const { snapper, calls } = setupFakeDrawing([], makeLine(null, 0, 0, 10, 0));
    snapper.moveDrawnLineTip({ x: 30, y: 40 }, 'pen');
    assert.deepEqual(names(calls), ['replaceDraft']);
    assert.equal(calls[0][1].type, 'path');
    assert.deepEqual(calls[0][1].toJSON().points, [{ x: 0, y: 0 }, { x: 30, y: 40 }]);
});

test('実物の組み合わせ（曲線のツール）: 先を動かすと最後の2区間の引っ張る点が変わり、履歴・図形一式は変わらない', () => {
    const { model, history, snapper } = setupReal([]);
    startSmoothDraft(model, [{ x: 0, y: 0 }, { x: 120, y: 0 }]);
    assert.equal(snapper.clickDrawnLine(null, null, 'curve'), true);
    snapper.moveDrawnLineTip({ x: 120, y: 120 }, 'curve');
    const first = model.getDraftShape().toJSON().segments;
    snapper.moveDrawnLineTip({ x: 120, y: 240 }, 'curve');
    const second = model.getDraftShape().toJSON().segments;
    assert.deepEqual(first, [bez(40, 0, 100, -20), bez(140, 20, 120, 80)]);
    assert.deepEqual(second, [bez(40, 0, 100, -40), bez(140, 40, 120, 160)]);
    assert.equal(history.canUndo(), false);
    assert.deepEqual(dump(model), []);
});

test('isDrawingLine（曲線のツール）: 曲線の区間の開いたパスでtrue、弧・閉じた曲線のパスでfalse。記録先に触れない', () => {
    const open = setupFakeDrawing([], makeCurveDraft([{ x: 0, y: 0 }, { x: 10, y: 0 }]));
    assert.equal(open.snapper.isDrawingLine(), true);
    assert.deepEqual(open.calls, []);
    assert.deepEqual(open.lengths, []);
    assert.equal(setupFakeDrawing([], makeArc(null)).snapper.isDrawingLine(), false);
    const closedPoints = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
    const closed = new Path(closedPoints, true, undefined, undefined, undefined, curveSegmentsThrough(closedPoints, true));
    assert.equal(setupFakeDrawing([], closed).snapper.isDrawingLine(), false);
});

test("clickDrawnLine（曲線のツール・点を打つ）: 全区間'bezier'のままreplaceDraftだけ。記録先に触れない", () => {
    const draft = makeCurveDraft([{ x: 0, y: 0 }, { x: 120, y: 0 }]);
    const { snapper, calls } = setupFakeDrawing([], draft, 5);
    assert.equal(snapper.clickDrawnLine(null, null, 'curve'), true);
    assert.deepEqual(names(calls), ['replaceDraft']);
    const data = calls[0][1].toJSON();
    assert.equal(data.type, 'path');
    assert.equal(data.points.length, 3);
    assert.deepEqual(data.segments, [bez(40, 0, 100, 0), bez(140, 0, 120, 0)]);
});

test("実物の組み合わせ（曲線のツール）: 点2つで終える → 'bezier'の区間1つのパス1件（Lineでない）・履歴1件", () => {
    const { model, history, snapper } = setupReal([]);
    startSmoothDraft(model, [{ x: 0, y: 0 }, { x: 100, y: 0 }]);
    assert.equal(snapper.clickDrawnLine(null, null, 'curve'), true);
    assert.equal(history.canUndo(), false);
    snapper.finishDrawnLine(null, 'curve');
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].type, 'path');
    assert.equal(shapes[0].segments.length, 1);
    assert.equal(shapes[0].segments[0].kind, 'bezier');
    assert.equal(history.canUndo(), true);
    assert.equal(history.undo(), true);
    assert.deepEqual(dump(model), []);
});

test("実物の組み合わせ（曲線のツール）: 点3つで終える → 打った点だけから求めた'bezier'の開いたパス・履歴1件", () => {
    const { model, history, snapper } = setupReal([]);
    startSmoothDraft(model, [{ x: 0, y: 0 }, { x: 120, y: 0 }]);
    assert.equal(snapper.clickDrawnLine(null, null, 'curve'), true);
    snapper.moveDrawnLineTip({ x: 120, y: 120 }, 'curve');
    assert.equal(snapper.clickDrawnLine(null, null, 'curve'), true);
    assert.equal(history.canUndo(), false);
    snapper.moveDrawnLineTip({ x: 120, y: 120 }, 'curve');
    assert.equal(snapper.clickDrawnLine(null, null, 'curve'), false);
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].type, 'path');
    assert.equal(shapes[0].closed, false);
    assert.deepEqual(shapes[0].points, [{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 120 }]);
    assert.deepEqual(shapes[0].segments, [bez(40, 0, 100, -20), bez(140, 20, 120, 80)]);
    assert.equal(history.canUndo(), true);
    assert.equal(history.undo(), true);
    assert.equal(history.canUndo(), false);
});

test("実物の組み合わせ（曲線のツール）: 始点へ吸い付いて閉じる → 全区間'bezier'の閉じたパス（全部の点がなめらか）・履歴1件", () => {
    const { model, history, snapper } = setupReal([]);
    startSmoothDraft(model, [{ x: 0, y: 0 }, { x: 100, y: 0 }]);
    for (const p of [{ x: 100, y: 0 }, { x: 100, y: 100 }]) {
        snapper.moveDrawnLineTip(p, 'pen');
        snapper.clickDrawnLine(null, null, 'curve');
    }
    snapper.moveDrawnLineTip({ x: 0, y: 2 }, 'curve');
    const snap = snapper.findDrawnLineSnap(null, { x: 0, y: 2 });
    assert.deepEqual(snap, { kind: 'drawnStart', x: 0, y: 0 });
    assert.equal(snapper.clickDrawnLine(null, snap, 'curve'), false);
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].type, 'path');
    assert.equal(shapes[0].closed, true);
    assert.deepEqual(shapes[0].segments.map((s) => s.kind), ['bezier', 'bezier', 'bezier']);
    assert.deepEqual(shapes[0].points.map((_, k) => isSmoothAnchor(shapes[0], k)), [true, true, true]);
    assert.equal(history.canUndo(), true);
    assert.equal(history.undo(), true);
    assert.equal(history.canUndo(), false);
});

test("removeDrawnLinePoint（曲線のツール）: 曲線のパス（'bezier'の区間）のまま点が減って引っ張る点も求め直され、始点だけならやめる。記録先に触れない", () => {
    const multi = setupFakeDrawing([], makeCurveDraft([{ x: 0, y: 0 }, { x: 12, y: 0 }, { x: 30, y: 6 }]));
    assert.equal(multi.snapper.removeDrawnLinePoint('curve'), true);
    assert.deepEqual(names(multi.calls), ['replaceDraft']);
    const data = multi.calls[0][1].toJSON();
    assert.deepEqual(data.points, [{ x: 0, y: 0 }, { x: 30, y: 6 }]);
    assert.deepEqual(data.segments, [bez(10, 2, 20, 4)]);

    const one = setupFakeDrawing([], makeCurveDraft([{ x: 0, y: 0 }, { x: 10, y: 0 }]));
    assert.equal(one.snapper.removeDrawnLinePoint('curve'), false);
    assert.deepEqual(names(one.calls), ['cancelDraft']);
});

test('findDrawnLineSnap（曲線のツール）: 既存の線の端点の近くなら既存の線の端点を返す', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const draft = makeCurveDraft([{ x: 200, y: 0 }, { x: 105, y: 0 }]);
    const { snapper } = setupFakeDrawing([a], draft, 10);
    assert.deepEqual(snapper.findDrawnLineSnap(null, { x: 105, y: 0 }), { shapeId: 'a', end: 'end', x: 100, y: 0 });
});

/**
 * idを直接代入した、区間がすべて曲線のパスを作る。
 * @param {string} id 代入するid
 * @param {Array<{x:number,y:number}>} points 頂点
 * @returns {Path} 曲線の区間の開いたパス
 */
function makeSmoothPath(id, points) {
    const path = makeSmoothDraft(points);
    path.id = id;
    return path;
}

test('findDrawSnap（曲線のツール）: curveでSnapTargetを返し、screenLengthToWorldを8で呼ぶ', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const { snapper, lengths } = setupFake([a], null, 8);
    assert.deepEqual(snapper.findDrawSnap('curve', { x: 3, y: 0 }), { shapeId: 'a', end: 'start', x: 0, y: 0 });
    assert.deepEqual(lengths, [8]);
});

test("finishDrawnLine（曲線のツール・偽物の依存）: 描き始めが端点のとき、呼び出しの順は変わらず足した区間が打った点だけから求めた'bezier'", () => {
    const a = makeLine('a', 0, 0, 120, 0);
    const draft = makeCurveDraft([{ x: 120, y: 0 }, { x: 180, y: 60 }, { x: 190, y: 70 }]);
    const { snapper, calls } = setupFakeDrawing([a], draft, 5);
    snapper.finishDrawnLine({ shapeId: 'a', end: 'end' }, 'pen');
    assert.deepEqual(names(calls), ['cancelDraft', 'beginEdit', 'replaceShape', 'commitEdit']);
    const [, targetId, path] = calls[2];
    assert.equal(targetId, 'a');
    assert.deepEqual(path.toJSON().segments, [{ kind: 'line' }, bez(140, 20, 160, 40)]);
});

test("実物の組み合わせ（曲線のツール）: 直線のパスの終点から描き始めて点2つで終える → 元のid・区間[line, line, 'bezier']・履歴1件・undo/redo", () => {
    const p = makePath('p', [{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 120 }]);
    const { model, history, snapper } = setupReal([p]);
    const original = dump(model);
    const startSnap = { shapeId: 'p', end: 'end' };
    startSmoothDraft(model, [{ x: 120, y: 120 }, { x: 180, y: 180 }]);
    assert.equal(snapper.clickDrawnLine(startSnap, null, 'pen'), true);
    snapper.moveDrawnLineTip({ x: 240, y: 180 }, 'pen');
    snapper.finishDrawnLine(startSnap, 'pen');
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].id, 'p');
    assert.deepEqual(shapes[0].points, [{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 120 }, { x: 180, y: 180 }]);
    assert.deepEqual(shapes[0].segments, [{ kind: 'line' }, { kind: 'line' }, bez(140, 140, 160, 160)]);
    const extended = dump(model);
    assert.equal(history.undo(), true);
    assert.deepEqual(dump(model), original);
    assert.equal(history.canUndo(), false);
    assert.equal(history.redo(), true);
    assert.deepEqual(dump(model), extended);
});

test("実物の組み合わせ（曲線のツール）: 曲線のパスの終点から点3つで終える → 足した区間は打った点だけから求めた'bezier'（元の区間は変わらない）", () => {
    const p = makeSmoothPath('p', [{ x: 0, y: 0 }, { x: 120, y: 0 }]);
    const { model, snapper } = setupReal([p]);
    const startSnap = { shapeId: 'p', end: 'end' };
    startSmoothDraft(model, [{ x: 120, y: 0 }, { x: 120, y: 60 }]);
    assert.equal(snapper.clickDrawnLine(startSnap, null, 'curve'), true);
    snapper.moveDrawnLineTip({ x: 180, y: 120 }, 'curve');
    assert.equal(snapper.clickDrawnLine(startSnap, null, 'curve'), true);
    snapper.moveDrawnLineTip({ x: 180, y: 120 }, 'curve');
    assert.equal(snapper.clickDrawnLine(startSnap, null, 'curve'), false);
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].id, 'p');
    assert.deepEqual(shapes[0].points, [{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 120, y: 60 }, { x: 180, y: 120 }]);
    assert.deepEqual(shapes[0].segments, [bez(40, 0, 80, 0), bez(120, 20, 110, 40), bez(130, 80, 160, 100)]);
});

test("実物の組み合わせ（曲線のツール）: 引いている途中に別の線の端点へ吸い付いてクリック → 1本の開いたパス・基準の線の位置・もう一方を除く・描いた区間は'bezier'", () => {
    const back = makeLine('back', 0, 240, 60, 240);
    const a = makeLine('a', 0, 0, 120, 0);
    const b = makeLine('b', 360, 0, 480, 0);
    const { model, history, snapper } = setupReal([back, a, b]);
    const original = dump(model);
    const startSnap = { shapeId: 'a', end: 'end' };
    startSmoothDraft(model, [{ x: 120, y: 0 }, { x: 240, y: 60 }]);
    snapper.clickDrawnLine(startSnap, null, 'curve');
    snapper.moveDrawnLineTip({ x: 360, y: 0 }, 'curve');
    const endSnap = snapper.findDrawnLineSnap(startSnap, { x: 363, y: 0 });
    assert.deepEqual(endSnap, { shapeId: 'b', end: 'start', x: 360, y: 0 });
    assert.equal(snapper.clickDrawnLine(startSnap, endSnap, 'curve'), false);
    const shapes = dump(model);
    assert.equal(shapes.length, 2);
    assert.equal(shapes[0].id, 'back');
    assert.equal(model.getShapes().some((s) => s.id === 'b'), false);
    assert.equal(shapes[1].type, 'path');
    assert.notEqual(shapes[1].id, 'a');
    assert.notEqual(shapes[1].id, 'b');
    assert.deepEqual(
        shapes[1].points,
        [{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 240, y: 60 }, { x: 360, y: 0 }, { x: 480, y: 0 }]
    );
    assert.deepEqual(shapes[1].segments, [{ kind: 'line' }, bez(160, 20, 200, 60), bez(280, 60, 320, 20), { kind: 'line' }]);
    assert.equal(history.undo(), true);
    assert.deepEqual(dump(model), original);
});

test("実物の組み合わせ（曲線のツール）: 同じ線の両端の間を描く → 元のidの閉じたパス・閉じる区間は描いた点から求めた'bezier'", () => {
    const a = makeLine('a', 0, 0, 120, 0);
    const { model, snapper } = setupReal([a]);
    const startSnap = { shapeId: 'a', end: 'end' };
    startSmoothDraft(model, [{ x: 120, y: 0 }, { x: 60, y: 120 }]);
    snapper.clickDrawnLine(startSnap, null, 'curve');
    snapper.moveDrawnLineTip({ x: 0, y: 0 }, 'curve');
    assert.equal(snapper.clickDrawnLine(startSnap, { shapeId: 'a', end: 'start', x: 0, y: 0 }, 'curve'), false);
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].id, 'a');
    assert.equal(shapes[0].closed, true);
    assert.deepEqual(shapes[0].points, [{ x: 0, y: 0 }, { x: 120, y: 0 }, { x: 60, y: 120 }]);
    assert.deepEqual(shapes[0].segments, [{ kind: 'line' }, bez(100, 40, 80, 120), bez(40, 120, 20, 40)]);
});

test("実物の組み合わせ（ペン）: 曲線のパスの終点から描き足す → 区間[...元の'bezier', line]", () => {
    const p = makeSmoothPath('p', [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }]);
    const { model, snapper } = setupReal([p]);
    drawLine(model, 100, 100, 200, 100);
    assert.equal(snapper.commitDrawnLine({ shapeId: 'p', end: 'end' }, null, 'pen'), true);
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].id, 'p');
    assert.deepEqual(shapes[0].points, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 200, y: 100 }]);
    assert.deepEqual(shapes[0].segments, [...p.toJSON().segments, { kind: 'line' }]);
});

test("実物の組み合わせ（曲線のパスの端点のドラッグ）: 曲線のパスどうしの結合 → 結果だけが選択・全区間'bezier'", () => {
    const s1 = makeSmoothPath('s1', [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 100, y: 0 }]);
    const s2 = makeSmoothPath('s2', [{ x: 200, y: 0 }, { x: 250, y: 0 }, { x: 300, y: 0 }]);
    const { model, history, snapper } = setupReal([s1, s2]);
    const dragged = { shapeId: 's1', end: 'end' };
    history.beginEdit();
    const snap = snapper.findDragSnap(dragged, { x: 197, y: 0 });
    assert.deepEqual(snap, { shapeId: 's2', end: 'start', x: 200, y: 0 });
    model.updateVertex('s1', 2, snap.x, snap.y);
    assert.equal(snapper.joinDraggedEndpoint(dragged, snap), true);
    history.commitEdit();
    const joined = dump(model);
    assert.equal(joined.length, 1);
    assert.equal(joined[0].points.length, 5);
    assert.deepEqual(joined[0].segments.map((segment) => segment.kind), ['bezier', 'bezier', 'bezier', 'bezier']);
    assert.deepEqual(model.getSelectedIds(), [joined[0].id]);
});

test("実物の組み合わせ（曲線のパスの端点のドラッグ）: 頂点4つの曲線のパスを閉じる → 閉じたパス・全区間'bezier'", () => {
    const p = makeSmoothPath('p', [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }]);
    const { model, history, snapper } = setupReal([p]);
    const dragged = { shapeId: 'p', end: 'end' };
    history.beginEdit();
    const snap = snapper.findDragSnap(dragged, { x: 3, y: 0 });
    assert.deepEqual(snap, { shapeId: 'p', end: 'start', x: 0, y: 0 });
    model.updateVertex('p', 3, snap.x, snap.y);
    assert.equal(snapper.joinDraggedEndpoint(dragged, snap), true);
    history.commitEdit();
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].id, 'p');
    assert.equal(shapes[0].closed, true);
    assert.equal(shapes[0].points.length, 3);
    assert.deepEqual(shapes[0].segments.map((segment) => segment.kind), shapes[0].points.map(() => 'bezier'));
});

test('joinDraggedEndpoint（2点の曲線のパスの端点のドラッグ。Phase 09-03a）: 曲がり方を持つ区間を含むパスでreplaceShape（select:true）を呼ぶ', () => {
    const k = makeCurve('k');
    const b = makeLine('b', 20, 0, 30, 0);
    k.setVertex(1, 20, 0);
    const { snapper, calls } = setupFake([k, b], null, 5);
    assert.equal(snapper.resolveDragEndpoint('k', 'vertex-1'), 'end');
    assert.equal(
        snapper.joinDraggedEndpoint({ shapeId: 'k', end: 'end' }, { shapeId: 'b', end: 'start', x: 20, y: 0 }),
        true
    );
    assert.deepEqual(calls.map((c) => c[0]), ['replaceShape']);
    const [, targetId, path, options] = calls[0];
    assert.equal(targetId, 'k');
    assert.deepEqual(options, { keepId: false, removeIds: ['b'], select: true });
    assert.equal(path.toJSON().segments.some((s) => s.kind === 'bezier'), true);
});

test('commitDrawnLine（描き始めが2点の曲線のパスの端点。Phase 09-03a）: そのパスのidを保つ（keepId:true）', () => {
    const k = makeCurve('k');
    const draft = makeLine(null, 10, 10, 50, 10);
    const { snapper, calls } = setupFake([k], draft, 5);
    assert.equal(snapper.commitDrawnLine({ shapeId: 'k', end: 'end' }, null, 'pen'), true);
    assert.deepEqual(calls.map((c) => c[0]), ['cancelDraft', 'beginEdit', 'replaceShape', 'commitEdit']);
    const [, targetId, path, options] = calls[2];
    assert.equal(targetId, 'k');
    assert.deepEqual(options, { keepId: true, removeIds: [], select: false });
    assert.deepEqual(path.toJSON().segments.map((s) => s.kind), ['bezier', 'line']);
});

/**
 * idを直接代入した弧（中心(100,200)・横の半径60・縦の半径30。左端(40,200)・右端(160,200)）を作る。
 * @param {string} id 代入するid
 * @returns {Ellipse} 弧
 */
function makeArc(id) {
    const arc = new Ellipse(100, 200, 160, 230, 'arc', '#abcdef', 4);
    arc.id = id;
    return arc;
}

test('resolveDragEndpoint（弧のハンドル。Phase 09-03b）: left・right・up・down・moveのどれも端点として解決せずnull', () => {
    const { snapper, calls, lengths } = setupFake([makeArc('r')], null);
    for (const name of ['left', 'right', 'up', 'down', 'move']) {
        assert.equal(snapper.resolveDragEndpoint('r', name), null);
    }
    assert.deepEqual(calls, []);
    assert.deepEqual(lengths, []);
});

test('findDrawSnap（弧の端点。Phase 09-03b）: 直線・曲線のツールで弧の左端の近くは弧の始点のSnapTarget', () => {
    const { snapper, lengths } = setupFake([makeArc('r')], null, 10);
    const expected = { shapeId: 'r', end: 'start', x: 40, y: 200 };
    assert.deepEqual(snapper.findDrawSnap('pen', { x: 44, y: 203 }), expected);
    assert.deepEqual(snapper.findDrawSnap('curve', { x: 44, y: 203 }), expected);
    assert.deepEqual(lengths, [8, 8]);
});

test('findDragSnap（弧の端点。Phase 09-03b）: ほかの線の端点のドラッグが弧の右端に吸い付く', () => {
    const a = makeLine('a', 300, 200, 400, 200);
    const { snapper } = setupFake([makeArc('r'), a], null, 10);
    assert.deepEqual(
        snapper.findDragSnap({ shapeId: 'a', end: 'start' }, { x: 163, y: 198 }),
        { shapeId: 'r', end: 'end', x: 160, y: 200 }
    );
});

test('joinDraggedEndpoint（弧の端点へのドラッグ。Phase 09-03b）: 直線の端点を弧の端点へ。replaceShape（select:true）でbezier2つを含むパスを渡す', () => {
    const arc = makeArc('r');
    const line = makeLine('a', 300, 200, 400, 200);
    line.setVertex(0, 160, 200);
    const { snapper, calls } = setupFake([arc, line], null, 5);
    assert.equal(
        snapper.joinDraggedEndpoint({ shapeId: 'a', end: 'start' }, { shapeId: 'r', end: 'end', x: 160, y: 200 }),
        true
    );
    assert.deepEqual(calls.map((c) => c[0]), ['replaceShape']);
    const [, targetId, path, options] = calls[0];
    assert.equal(targetId, 'r');
    assert.deepEqual(options, { keepId: false, removeIds: ['a'], select: true });
    const kinds = path.toJSON().segments.map((s) => s.kind);
    assert.equal(kinds.filter((k) => k === 'bezier').length, 2);
});

test('commitDrawnLine（描き始めが弧の端点。Phase 09-03b）: 弧のidを保つ（keepId:true）・区間はbezier・bezier・line', () => {
    const arc = makeArc('r');
    const draft = makeLine(null, 160, 200, 200, 230);
    const { snapper, calls } = setupFake([arc], draft, 5);
    assert.equal(snapper.commitDrawnLine({ shapeId: 'r', end: 'end' }, null, 'pen'), true);
    assert.deepEqual(calls.map((c) => c[0]), ['cancelDraft', 'beginEdit', 'replaceShape', 'commitEdit']);
    const [, targetId, path, options] = calls[2];
    assert.equal(targetId, 'r');
    assert.deepEqual(options, { keepId: true, removeIds: [], select: false });
    assert.deepEqual(path.toJSON().segments.map((s) => s.kind), ['bezier', 'bezier', 'line']);
});

test('実物の組み合わせ（弧の端点から描き足す。Phase 09-03b）: 直線のツールで弧の右端から引き始めて終える → 弧のidで弧の色・太さの開いたパス・履歴1件・取り消しで弧に戻る', () => {
    const arc = makeArc('r');
    const { model, history, snapper } = setupReal([arc]);
    const original = dump(model);
    const startSnap = snapper.findDrawSnap('pen', { x: 162, y: 201 });
    assert.deepEqual(startSnap, { shapeId: 'r', end: 'end', x: 160, y: 200 });
    model.startDraft(160, 200, 'pen');
    model.updateDraft(220, 240);
    assert.equal(snapper.clickDrawnLine(startSnap, null, 'pen'), true);
    model.updateDraft(260, 240);
    snapper.finishDrawnLine(startSnap, 'pen');
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].id, 'r');
    assert.equal(shapes[0].type, 'path');
    assert.equal(shapes[0].closed, false);
    assert.equal(shapes[0].strokeColor, '#abcdef');
    assert.equal(shapes[0].strokeWidth, 4);
    assert.deepEqual(shapes[0].segments.map((s) => s.kind), ['bezier', 'bezier', 'line']);
    assert.deepEqual(shapes[0].points[3], { x: 220, y: 240 });
    assert.equal(history.canUndo(), true);
    assert.equal(history.undo(), true);
    assert.deepEqual(dump(model), original);
    assert.equal(model.getShapes()[0].toJSON().type, 'arc');
    assert.equal(history.canUndo(), false);
});

test("実物の組み合わせ（ペン）: 点2つで終える → 開いたパス（Lineにならない）・履歴1件", () => {
    const { model, history, snapper } = setupReal([]);
    model.startDraft(0, 0, 'pen');
    snapper.moveDrawnLineTip({ x: 100, y: 0 }, 'pen');
    assert.equal(snapper.clickDrawnLine(null, null, 'pen'), true);
    snapper.moveDrawnLineTip({ x: 100, y: 0 }, 'pen');
    assert.equal(history.canUndo(), false);
    assert.equal(snapper.clickDrawnLine(null, null, 'pen'), false);
    const shapes = dump(model);
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].type, 'path');
    assert.equal(shapes[0].closed, false);
    assert.deepEqual(shapes[0].points, [{ x: 0, y: 0 }, { x: 100, y: 0 }]);
    assert.deepEqual(shapes[0].segments, [{ kind: 'line' }]);
    assert.equal(history.canUndo(), true);
    assert.equal(history.undo(), true);
    assert.deepEqual(dump(model), []);
});

test("ツールの種類がペンでも曲線のツールでもない値なら、続けて引く線の操作は何も起こさない", () => {
    const { snapper, calls } = setupFakeDrawing([], makeLine(null, 0, 0, 10, 0));
    snapper.moveDrawnLineTip({ x: 5, y: 5 }, 'rect');
    assert.deepEqual(calls, []);
});
