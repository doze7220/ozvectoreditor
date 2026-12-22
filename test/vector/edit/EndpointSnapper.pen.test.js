/**
 * 責務: EndpointSnapperのペンの押したまま引く押下の手順（始める・見せる・確定する・取りやめる）と、始点の外側のヒゲの受け渡し、曲線のツールが変わらないことを検証する。
 * 偽のmodelでの呼び出し順の検証と、実物のVectorModel・HistoryManagerを組み合わせた確定の検証を含む。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EndpointSnapper } from '../../../js/vector/edit/EndpointSnapper.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { SnapshotAdapter } from '../../../js/vector/edit/SnapshotAdapter.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Path } from '../../../js/common/shapes/Path.js';
import { DRAWN_LINE_PRESS_ACTION } from '../../../js/common/shapes/DrawnLinePressRules.js';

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
 * idを直接代入した開いたパス（`'line'`の区間だけ）を作る。
 * @param {string} id 代入するid
 * @param {Array<{x: number, y: number}>} points 頂点
 * @returns {Path} パス
 */
function makeOpenPath(id, points) {
    const path = new Path(points, false, '#445566', 3);
    path.id = id;
    return path;
}

/**
 * 実物のモデル・履歴と、`beginEdit`・`commitEdit`の回数を数える記録先でEndpointSnapperを作る（換算は等倍）。
 * @param {Array<Object>} shapes 入れる図形（重なり順。idは代入済み）
 * @returns {{ model: VectorModel, snapper: EndpointSnapper, counts: {begin: number, commit: number} }} 組み合わせた実物と回数
 */
function setupReal(shapes) {
    const model = new VectorModel();
    model.replaceAllShapes(shapes);
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => true });
    const history = new HistoryManager({
        capture: () => adapter.capture(),
        restore: (snapshot) => adapter.restore(snapshot)
    });
    const counts = { begin: 0, commit: 0 };
    const editRecorder = {
        beginEdit: () => { counts.begin += 1; history.beginEdit(); },
        commitEdit: () => { counts.commit += 1; return history.commitEdit(); }
    };
    const snapper = new EndpointSnapper({ model, editRecorder, screenLengthToWorld: (length) => length });
    return { model, snapper, counts };
}

/**
 * ペンで描き始め、続けて点を打った作成途中の線を作る（点`[P0, P1, T]`。`T`は`tip`）。
 * @param {VectorModel} model モデル
 * @param {EndpointSnapper} snapper 手順
 * @param {{x: number, y: number}} p0 描き始め
 * @param {{x: number, y: number}} p1 打った2つ目の点
 * @param {{x: number, y: number}} tip 付いてくる線の先
 * @param {string} [tool='pen'] ツールの種類
 */
function drawThreePoints(model, snapper, p0, p1, tip, tool = 'pen') {
    model.startDraft(p0.x, p0.y, tool);
    model.updateDraft(p1.x, p1.y);
    snapper.clickDrawnLine(null, null, tool);
    snapper.moveDrawnLineTip(tip, tool);
}

/**
 * 図形データの区間から引っ張る点（`control1`・`control2`）をすべて集める。
 * @param {Object} data 図形の`toJSON()`の値
 * @returns {Array<{x: number, y: number}>} 引っ張る点の並び
 */
function controlPointsOf(data) {
    const out = [];
    for (const segment of data.segments ?? []) {
        if (typeof segment !== 'string' && segment.kind === 'bezier') {
            out.push(segment.control1, segment.control2);
        }
    }
    return out;
}

/**
 * 点の並びに指定の座標があるか。
 * @param {Array<{x: number, y: number}>} points 点の並び
 * @param {{x: number, y: number}} target 探す座標
 * @returns {boolean} あれば真
 */
function hasPoint(points, target) {
    return points.some((p) => p.x === target.x && p.y === target.y);
}

test('acceptsDrawnLinePress: ペンだけ真。曲線のツール・不明な値は偽', () => {
    const { snapper } = setupReal([]);
    assert.equal(snapper.acceptsDrawnLinePress('pen'), true);
    assert.equal(snapper.acceptsDrawnLinePress('curve'), false);
    assert.equal(snapper.acceptsDrawnLinePress('rect'), false);
});

test('beginDrawnLinePress: 曲線のツール・作成途中が無いときはnull', () => {
    const { model, snapper } = setupReal([]);
    assert.equal(snapper.beginDrawnLinePress('pen', null, null, true), null);
    drawThreePoints(model, snapper, { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, 'curve');
    assert.equal(snapper.beginDrawnLinePress('curve', null, null, false), null);
});

test('beginDrawnLinePress: anchorは付いてくる線の先T。action・withHandlesは判定の表のとおり（FINISHだけwithHandlesが偽）', () => {
    const target = { shapeId: 'x', end: 'start', x: 100, y: 100 };
    const { model, snapper } = setupReal([makeLine('x', 100, 100, 200, 100)]);
    drawThreePoints(model, snapper, { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 });

    const add = snapper.beginDrawnLinePress('pen', null, null, false);
    assert.equal(add.action, DRAWN_LINE_PRESS_ACTION.ADD_POINT);
    assert.equal(add.withHandles, true);
    assert.deepEqual(add.anchor, { x: 100, y: 100 });
    assert.equal(add.joinTarget, null);
    assert.equal(add.tool, 'pen');

    const join = snapper.beginDrawnLinePress('pen', null, target, false);
    assert.equal(join.action, DRAWN_LINE_PRESS_ACTION.JOIN);
    assert.equal(join.withHandles, true);
    assert.deepEqual(join.joinTarget, target);

    const start = snapper.beginDrawnLinePress('pen', null, null, true);
    assert.equal(start.action, DRAWN_LINE_PRESS_ACTION.START);
    assert.equal(start.withHandles, true);

    snapper.moveDrawnLineTip({ x: 100, y: 1 }, 'pen');
    const finish = snapper.beginDrawnLinePress('pen', null, null, false);
    assert.equal(finish.action, DRAWN_LINE_PRESS_ACTION.FINISH);
    assert.equal(finish.withHandles, false);
    assert.deepEqual(finish.anchor, { x: 100, y: 1 });
});

test('beginDrawnLinePress: 始点への吸い付き＋打った点3つ以上はCLOSE', () => {
    const { model, snapper } = setupReal([]);
    drawThreePoints(model, snapper, { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 });
    snapper.clickDrawnLine(null, null, 'pen');
    snapper.moveDrawnLineTip({ x: 3, y: 2 }, 'pen');
    const press = snapper.beginDrawnLinePress('pen', null, { kind: 'drawnStart', x: 0, y: 0 }, false);
    assert.equal(press.action, DRAWN_LINE_PRESS_ACTION.CLOSE);
    assert.equal(press.withHandles, true);
});

test('previewDrawnLinePress・cancelDrawnLinePress（偽のmodel）: replaceDraftだけで、押した時点の線から組み立て直す。記録先に触れない', () => {
    const calls = [];
    let draft = new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }], false, '#000000', 1, null, ['line', 'line']);
    const model = {
        getShapes: () => [],
        getEditableShapes: () => [],
        getDraftShape: () => draft,
        replaceDraft: (shape) => { calls.push(['replaceDraft', shape]); draft = shape; },
        cancelDraft: () => { calls.push(['cancelDraft']); },
        commitDraft: () => { calls.push(['commitDraft']); },
        replaceShape: () => { calls.push(['replaceShape']); },
        setSelection: () => {}
    };
    const editRecorder = {
        beginEdit: () => { calls.push(['beginEdit']); },
        commitEdit: () => { calls.push(['commitEdit']); return true; }
    };
    const snapper = new EndpointSnapper({ model, editRecorder, screenLengthToWorld: (length) => length });
    const pressedDraft = draft;
    const press = snapper.beginDrawnLinePress('pen', null, null, false);
    assert.equal(press.draft, pressedDraft);

    snapper.previewDrawnLinePress(press, { out: { x: 130, y: 100 }, in: { x: 70, y: 100 } });
    snapper.previewDrawnLinePress(press, { out: { x: 140, y: 100 }, in: { x: 60, y: 100 } });
    assert.deepEqual(calls.map((c) => c[0]), ['replaceDraft', 'replaceDraft']);
    assert.equal(draft.toJSON().points.length, 4);
    assert.deepEqual(draft.toJSON().points[3], { x: 140, y: 100 });

    snapper.cancelDrawnLinePress(press);
    assert.deepEqual(calls.map((c) => c[0]), ['replaceDraft', 'replaceDraft', 'replaceDraft']);
    assert.equal(draft, pressedDraft);
});

test('previewDrawnLinePress: FINISH（withHandlesが偽）は線を変えない', () => {
    const { model, snapper } = setupReal([]);
    drawThreePoints(model, snapper, { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 1 });
    const press = snapper.beginDrawnLinePress('pen', null, null, false);
    assert.equal(press.action, DRAWN_LINE_PRESS_ACTION.FINISH);
    snapper.previewDrawnLinePress(press, { out: { x: 500, y: 500 }, in: { x: -500, y: -500 } });
    assert.deepEqual(model.getDraftShape().toJSON().points, press.draft.toJSON().points);
});

test('finishDrawnLinePress start: 当てて線を引き続ける。入る側のヒゲをstartHandleとして返す。記録しない', () => {
    const { model, snapper, counts } = setupReal([]);
    model.startDraft(0, 0, 'pen');
    model.updateDraft(0, 0);
    const press = snapper.beginDrawnLinePress('pen', null, null, true);
    assert.equal(press.action, DRAWN_LINE_PRESS_ACTION.START);
    const result = snapper.finishDrawnLinePress(press, { out: { x: 30, y: 0 }, in: { x: -30, y: 0 } }, null, null);
    assert.deepEqual(result, { drawing: true, startHandle: { x: -30, y: 0 } });
    const segment = model.getDraftShape().toJSON().segments[0];
    assert.deepEqual(segment.control1, { x: 30, y: 0 });
    assert.deepEqual(counts, { begin: 0, commit: 0 });
});

test('finishDrawnLinePress addPoint: 点を打って引き続ける。startHandleは渡された値のまま。記録しない', () => {
    const { model, snapper, counts } = setupReal([]);
    drawThreePoints(model, snapper, { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 });
    const press = snapper.beginDrawnLinePress('pen', null, null, false);
    const kept = { x: -5, y: -5 };
    const result = snapper.finishDrawnLinePress(press, { out: { x: 130, y: 100 }, in: { x: 70, y: 100 } }, null, kept);
    assert.deepEqual(result, { drawing: true, startHandle: kept });
    const data = model.getDraftShape().toJSON();
    assert.equal(data.points.length, 4);
    assert.deepEqual(data.points[2], { x: 100, y: 100 });
    assert.deepEqual(data.segments[1].control2, { x: 70, y: 100 });
    assert.deepEqual(counts, { begin: 0, commit: 0 });
});

test('finishDrawnLinePress close: 閉じて確定（履歴1件）。始点のヒゲを引いた分で閉じる区間とs1に当たる', () => {
    const { model, snapper, counts } = setupReal([]);
    drawThreePoints(model, snapper, { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 });
    snapper.clickDrawnLine(null, null, 'pen');
    snapper.moveDrawnLineTip({ x: 3, y: 2 }, 'pen');
    const press = snapper.beginDrawnLinePress('pen', null, { kind: 'drawnStart', x: 0, y: 0 }, false);
    const result = snapper.finishDrawnLinePress(press, { out: { x: 20, y: 20 }, in: { x: -20, y: -20 } }, null, null);
    assert.equal(result.drawing, false);
    assert.equal(model.getDraftShape(), null);
    const shapes = model.getShapes();
    assert.equal(shapes.length, 1);
    const data = shapes[0].toJSON();
    assert.equal(data.closed, true);
    assert.deepEqual(data.segments[0].control1, { x: 20, y: 20 });
    assert.deepEqual(data.segments[data.segments.length - 1].control2, { x: -20, y: -20 });
    assert.deepEqual(counts, { begin: 1, commit: 1 });
});

test('finishDrawnLinePress finish: 最後の点の上で押して引いても、開いたまま終える（履歴1件・ヒゲは付かない）', () => {
    const { model, snapper, counts } = setupReal([]);
    drawThreePoints(model, snapper, { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 1 });
    const press = snapper.beginDrawnLinePress('pen', null, null, false);
    const kept = { x: 7, y: 7 };
    const result = snapper.finishDrawnLinePress(press, { out: { x: 500, y: 500 }, in: { x: -500, y: -500 } }, null, kept);
    assert.deepEqual(result, { drawing: false, startHandle: kept });
    const shapes = model.getShapes();
    assert.equal(shapes.length, 1);
    assert.equal(shapes[0].type, 'path');
    assert.deepEqual(shapes[0].toJSON().points, [{ x: 0, y: 0 }, { x: 100, y: 0 }]);
    assert.deepEqual(controlPointsOf(shapes[0].toJSON()), []);
    assert.deepEqual(counts, { begin: 1, commit: 1 });
});

test('finishDrawnLinePress join: ほかの線の端点へつながる。押した端点の出る側のヒゲと今引いてきた区間の入る側のヒゲが結果に当たる（履歴1件）', () => {
    const { model, snapper, counts } = setupReal([makeLine('b', 200, 200, 300, 200)]);
    drawThreePoints(model, snapper, { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 200 });
    const target = { shapeId: 'b', end: 'start', x: 200, y: 200 };
    const press = snapper.beginDrawnLinePress('pen', null, target, false);
    assert.equal(press.action, DRAWN_LINE_PRESS_ACTION.JOIN);
    const result = snapper.finishDrawnLinePress(press, { out: { x: 220, y: 180 }, in: { x: 180, y: 220 } }, null, null);
    assert.equal(result.drawing, false);
    assert.equal(model.getDraftShape(), null);
    const shapes = model.getShapes();
    assert.equal(shapes.length, 1);
    const controls = controlPointsOf(shapes[0].toJSON());
    assert.equal(hasPoint(controls, { x: 220, y: 180 }), true);
    assert.equal(hasPoint(controls, { x: 180, y: 220 }), true);
    assert.deepEqual(counts, { begin: 1, commit: 1 });
});

test('finishDrawnLinePress join: 描き始めが端点なら、始点の外側のヒゲが描き始めの相手の線の端点の区間へ当たる', () => {
    const { model, snapper } = setupReal([makeLine('a', 0, 0, 100, 0), makeLine('b', 300, 100, 400, 100)]);
    const startSnap = { shapeId: 'a', end: 'end', x: 100, y: 0 };
    drawThreePoints(model, snapper, { x: 100, y: 0 }, { x: 150, y: 100 }, { x: 300, y: 100 });
    const press = snapper.beginDrawnLinePress('pen', startSnap, { shapeId: 'b', end: 'start', x: 300, y: 100 }, false);
    snapper.finishDrawnLinePress(press, { out: { x: 320, y: 120 }, in: { x: 280, y: 80 } }, startSnap, { x: 120, y: -20 });
    const shapes = model.getShapes();
    assert.equal(shapes.length, 1);
    const controls = controlPointsOf(shapes[0].toJSON());
    assert.equal(hasPoint(controls, { x: 120, y: -20 }), true);
    assert.equal(hasPoint(controls, { x: 320, y: 120 }), true);
});

for (const [label, partnerOf] of [
    ['Line', () => makeLine('a', 0, 0, 100, 0)],
    ['開いたパス', () => makeOpenPath('a', [{ x: 0, y: 0 }, { x: 100, y: 0 }])]
]) {
    test(`finishDrawnLinePress join（10の行）: 描き始めの線のもう一方の端点で押したまま引いて閉じる（相手が${label}）。始点の外側のヒゲと押した端点の出る側のヒゲが両方残る`, () => {
        const { model, snapper } = setupReal([partnerOf()]);
        const startSnap = { shapeId: 'a', end: 'end', x: 100, y: 0 };
        const endSnap = { shapeId: 'a', end: 'start', x: 0, y: 0 };
        drawThreePoints(model, snapper, { x: 100, y: 0 }, { x: 150, y: 100 }, { x: 0, y: 0 });
        const press = snapper.beginDrawnLinePress('pen', startSnap, endSnap, false);
        assert.equal(press.action, DRAWN_LINE_PRESS_ACTION.JOIN);
        snapper.finishDrawnLinePress(press, { out: { x: -10, y: 30 }, in: { x: 10, y: -30 } }, startSnap, { x: 130, y: -25 });
        const shapes = model.getShapes();
        assert.equal(shapes.length, 1);
        const data = shapes[0].toJSON();
        assert.equal(data.closed, true);
        const controls = controlPointsOf(data);
        assert.equal(hasPoint(controls, { x: 130, y: -25 }), true, '始点の外側のヒゲ');
        assert.equal(hasPoint(controls, { x: -10, y: 30 }), true, '押した端点の出る側のヒゲ');
    });
}

test('clickDrawnLine（つながって閉じる＝9の行）・finishDrawnLine: startHandleが描き始めの相手の線の端点の区間へ当たる', () => {
    const startSnap = { shapeId: 'a', end: 'end', x: 100, y: 0 };
    const handle = { x: 130, y: -25 };

    const closing = setupReal([makeLine('a', 0, 0, 100, 0)]);
    drawThreePoints(closing.model, closing.snapper, { x: 100, y: 0 }, { x: 150, y: 100 }, { x: 0, y: 0 });
    assert.equal(closing.snapper.clickDrawnLine(startSnap, { shapeId: 'a', end: 'start', x: 0, y: 0 }, 'pen', handle), false);
    assert.equal(closing.model.getShapes().length, 1);
    assert.equal(hasPoint(controlPointsOf(closing.model.getShapes()[0].toJSON()), handle), true);

    const opening = setupReal([makeLine('a', 0, 0, 100, 0)]);
    drawThreePoints(opening.model, opening.snapper, { x: 100, y: 0 }, { x: 150, y: 100 }, { x: 150, y: 100 });
    opening.snapper.finishDrawnLine(startSnap, 'pen', handle);
    assert.equal(opening.model.getShapes().length, 1);
    assert.equal(hasPoint(controlPointsOf(opening.model.getShapes()[0].toJSON()), handle), true);

    const joining = setupReal([makeLine('a', 0, 0, 100, 0), makeLine('b', 300, 100, 400, 100)]);
    drawThreePoints(joining.model, joining.snapper, { x: 100, y: 0 }, { x: 150, y: 100 }, { x: 300, y: 100 });
    assert.equal(joining.snapper.clickDrawnLine(startSnap, { shapeId: 'b', end: 'start', x: 300, y: 100 }, 'pen', handle), false);
    assert.equal(joining.model.getShapes().length, 1);
    assert.equal(hasPoint(controlPointsOf(joining.model.getShapes()[0].toJSON()), handle), true);
});

test('clickDrawnLine（閉じる）: startHandleが閉じる区間の始点の側の引っ張る点になる', () => {
    const { model, snapper } = setupReal([]);
    drawThreePoints(model, snapper, { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 });
    snapper.clickDrawnLine(null, null, 'pen');
    snapper.moveDrawnLineTip({ x: 3, y: 2 }, 'pen');
    assert.equal(snapper.clickDrawnLine(null, { kind: 'drawnStart', x: 0, y: 0 }, 'pen', { x: -20, y: -20 }), false);
    const data = model.getShapes()[0].toJSON();
    assert.equal(data.closed, true);
    assert.deepEqual(data.segments[data.segments.length - 1].control2, { x: -20, y: -20 });
});

test('曲線のツール: startHandleを渡されても形は渡さないときと同じ（相手の線へヒゲを当てない）', () => {
    const startSnap = { shapeId: 'a', end: 'end', x: 100, y: 0 };
    const run = (startHandle, close) => {
        const { model, snapper } = setupReal([makeLine('a', 0, 0, 100, 0)]);
        drawThreePoints(model, snapper, { x: 100, y: 0 }, { x: 150, y: 100 }, { x: 150, y: 100 }, 'curve');
        if (close) {
            snapper.clickDrawnLine(startSnap, { shapeId: 'a', end: 'start', x: 0, y: 0 }, 'curve', startHandle);
        } else {
            snapper.finishDrawnLine(startSnap, 'curve', startHandle);
        }
        return model.getShapes().map((s) => s.toJSON());
    };
    assert.deepEqual(run({ x: 999, y: 999 }, false), run(null, false));
    assert.deepEqual(run({ x: 999, y: 999 }, true), run(null, true));
});
