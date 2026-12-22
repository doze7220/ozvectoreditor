/**
 * 責務: EndpointSnapperの「押したら・離したらどうなるか」の照会（resolveDrawnLineClickAction・isExtendingSnap・resolveFreehandEndAction・canJoinDraggedEndpoint）が、
 * 実際の確定（clickDrawnLine・commitFreehandLine・joinDraggedEndpoint）の結果と一致することと、照会でモデル・記録先が変わらないことを、実物のVectorModelと偽の記録先で検証する。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EndpointSnapper } from '../../../js/vector/edit/EndpointSnapper.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { Line } from '../../../js/common/shapes/Line.js';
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
 * 図形のアイテムを作る。
 * @param {Object} shape 図形
 * @param {boolean} [locked] ロックするか
 * @returns {Object} 図形のアイテム
 */
function shapeItem(shape, locked = false) {
    return { kind: 'shape', shape, name: shape.id, visible: true, locked };
}

/**
 * 実物のVectorModelと、記録先の呼び出しとモデルの通知を数える偽の記録先でEndpointSnapperを作る。
 * @param {Array<Object>} items モデルへ入れるアイテム
 * @returns {{ model: VectorModel, snapper: EndpointSnapper, counts: {begin: number, commit: number, change: number} }} 実物と回数
 */
function setup(items) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    const counts = { begin: 0, commit: 0, change: 0 };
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
    model.onChange(() => { counts.change += 1; });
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
 * 始点への吸い付きの結果を作る。
 * @param {number} x 始点x
 * @param {number} y 始点y
 * @returns {{kind: string, x: number, y: number}} 吸い付き
 */
function startSnapAt(x, y) {
    return { kind: 'drawnStart', x, y };
}

/**
 * ペンで線を引き始め、点を打ち進める（最後に付いてくる線の先を最後の点から離しておく）。
 * @param {VectorModel} model モデル
 * @param {EndpointSnapper} snapper 手順
 * @param {Array<{x: number, y: number}>} points 始点を先頭にした打つ点（始点以外はclickDrawnLineで打つ）
 * @param {{x: number, y: number}} tip 最後に置く付いてくる線の先
 */
function drawPen(model, snapper, points, tip) {
    model.startDraft(points[0].x, points[0].y, 'pen');
    for (const p of points.slice(1)) {
        snapper.moveDrawnLineTip(p, 'pen');
        assert.equal(snapper.clickDrawnLine(null, null, 'pen'), true);
    }
    snapper.moveDrawnLineTip(tip, 'pen');
}

/**
 * モデルの形（図形の並びとid・作成途中の図形の有無・選択）を文字列にする。
 * @param {VectorModel} model モデル
 * @returns {string} 形の文字列
 */
function snapshot(model) {
    const draft = model.getDraftShape();
    return JSON.stringify({
        shapes: model.getShapes().map((s) => s.toJSON()),
        draft: draft === null || draft === undefined ? null : draft.toJSON(),
        selected: model.getSelectedIds()
    });
}

// ---- resolveDrawnLineClickAction ----

test('resolveDrawnLineClickAction: 作成途中の線が無ければnull', () => {
    const { snapper } = setup([]);
    assert.equal(snapper.resolveDrawnLineClickAction(null), null);
});

test('resolveDrawnLineClickAction: 点を打つとき(ADD_POINT)は実際のclickDrawnLineが点を打つ(true)', () => {
    const { model, snapper } = setup([]);
    drawPen(model, snapper, [{ x: 0, y: 0 }], { x: 50, y: 0 });
    const result = snapper.resolveDrawnLineClickAction(null);
    assert.equal(result.action, DRAWN_LINE_PRESS_ACTION.ADD_POINT);
    assert.equal(snapper.clickDrawnLine(null, null, 'pen'), true);
});

test('resolveDrawnLineClickAction: 最後の点の上(FINISH)は実際のclickDrawnLineが開いたまま終える(false・図形が1つ増える)', () => {
    const { model, snapper } = setup([]);
    drawPen(model, snapper, [{ x: 0, y: 0 }, { x: 50, y: 0 }], { x: 50, y: 0 });
    assert.equal(snapper.resolveDrawnLineClickAction(null).action, DRAWN_LINE_PRESS_ACTION.FINISH);
    assert.equal(snapper.clickDrawnLine(null, null, 'pen'), false);
    assert.equal(model.getShapes().length, 1);
    assert.equal(model.getDraftShape(), null);
});

test('resolveDrawnLineClickAction: 始点への吸い付き(CLOSE)は実際のclickDrawnLineが閉じて終える(false・図形が1つ増える)', () => {
    const { model, snapper } = setup([]);
    drawPen(model, snapper, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }], { x: 3, y: 3 });
    const endSnap = startSnapAt(0, 0);
    assert.equal(snapper.resolveDrawnLineClickAction(endSnap).action, DRAWN_LINE_PRESS_ACTION.CLOSE);
    assert.equal(snapper.clickDrawnLine(null, endSnap, 'pen'), false);
    assert.equal(model.getShapes().length, 1);
    assert.equal(model.getShapes()[0].toJSON().closed, true);
});

test('resolveDrawnLineClickAction: 端点への吸い付き(JOIN)は実際のclickDrawnLineがつないで終える(false・図形の数は変わらない)', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const { model, snapper } = setup([shapeItem(a)]);
    drawPen(model, snapper, [{ x: 200, y: 50 }, { x: 150, y: 50 }], { x: 101, y: 1 });
    const endSnap = snapAt('a', 'end', 100, 0);
    assert.equal(snapper.resolveDrawnLineClickAction(endSnap).action, DRAWN_LINE_PRESS_ACTION.JOIN);
    assert.equal(snapper.clickDrawnLine(null, endSnap, 'pen'), false);
    assert.equal(model.getShapes().length, 1);
});

test('resolveDrawnLineClickAction: 吸い付くだけ・ロックされた図形の端点はつながる相手にならない(ADD_POINT)', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const { model, snapper } = setup([shapeItem(a, true)]);
    drawPen(model, snapper, [{ x: 200, y: 50 }, { x: 150, y: 50 }], { x: 101, y: 1 });
    assert.equal(snapper.resolveDrawnLineClickAction(snapAt('a', 'end', 100, 0)).action, DRAWN_LINE_PRESS_ACTION.ADD_POINT);
    assert.equal(snapper.resolveDrawnLineClickAction({ kind: 'vertex', x: 100, y: 0 }).action, DRAWN_LINE_PRESS_ACTION.ADD_POINT);
});

test('resolveDrawnLineClickAction: 照会でモデル・記録先・通知は変わらない', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const { model, snapper, counts } = setup([shapeItem(a)]);
    drawPen(model, snapper, [{ x: 200, y: 50 }, { x: 150, y: 50 }], { x: 101, y: 1 });
    const before = snapshot(model);
    const changes = counts.change;
    snapper.resolveDrawnLineClickAction(snapAt('a', 'end', 100, 0));
    snapper.resolveDrawnLineClickAction(null);
    assert.equal(snapshot(model), before);
    assert.equal(counts.change, changes);
    assert.deepEqual([counts.begin, counts.commit], [0, 0]);
});

// ---- isExtendingSnap ----

test('isExtendingSnap: 端点への吸い付きだけ真。null・undefined・始点への吸い付き・吸い付くだけは偽', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const { snapper } = setup([shapeItem(a)]);
    assert.equal(snapper.isExtendingSnap(snapAt('a', 'end', 100, 0)), true);
    assert.equal(snapper.isExtendingSnap(null), false);
    assert.equal(snapper.isExtendingSnap(undefined), false);
    assert.equal(snapper.isExtendingSnap(startSnapAt(0, 0)), false);
    assert.equal(snapper.isExtendingSnap({ kind: 'vertex', x: 1, y: 2 }), false);
});

test('isExtendingSnap: ロックされた図形の端点は偽、消えた図形の端点は真（#toUsableSnapと同じ）', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const locked = setup([shapeItem(a, true)]);
    assert.equal(locked.snapper.isExtendingSnap(snapAt('a', 'end', 100, 0)), false);
    const gone = setup([]);
    assert.equal(gone.snapper.isExtendingSnap(snapAt('gone', 'end', 100, 0)), true);
});

test('isExtendingSnap: 描き足しの照会(findDrawnLinePointSnap・getDrawnLineAnchorSource)と同じ条件', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const { model, snapper } = setup([shapeItem(a)]);
    drawPen(model, snapper, [{ x: 100, y: 0 }, { x: 150, y: 50 }], { x: 160, y: 60 });
    for (const startSnap of [snapAt('a', 'end', 100, 0), null, startSnapAt(0, 0), { kind: 'vertex', x: 1, y: 2 }]) {
        assert.equal(
            snapper.getDrawnLineAnchorSource(startSnap).sourceShapeId !== null,
            snapper.isExtendingSnap(startSnap)
        );
    }
});

// ---- resolveFreehandEndAction ----

/**
 * 半径50の円を一周する跡（始点は(50,0)）を作る。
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

/**
 * 2点の間を2px刻みで結ぶ跡を作る。
 * @param {number} x1 始点x
 * @param {number} y1 始点y
 * @param {number} x2 終点x
 * @param {number} y2 終点y
 * @returns {Array<{x: number, y: number}>} 跡
 */
function straightTrace(x1, y1, x2, y2) {
    const count = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 2));
    const trace = [];
    for (let i = 0; i <= count; i++) {
        trace.push({ x: x1 + (x2 - x1) * i / count, y: y1 + (y2 - y1) * i / count });
    }
    return trace;
}

test('resolveFreehandEndAction: 描き始めに吸い付かず始点へ吸い付くと close（実際は閉じた1つの図形になる）', () => {
    const { model, snapper } = setup([]);
    const endSnap = startSnapAt(50, 0);
    assert.equal(snapper.resolveFreehandEndAction(null, endSnap), 'close');
    assert.equal(snapper.commitFreehandLine(circleTrace(), 'freehand', null, endSnap), true);
    assert.equal(model.getShapes().length, 1);
    assert.equal(model.getShapes()[0].toJSON().closed, true);
});

test('resolveFreehandEndAction: join は描き終えに端点があるときだけ（描き始めだけなら null。実際は既存の線へつながり図形の数は変わらない）', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const { model, snapper } = setup([shapeItem(a)]);
    const startSnap = snapAt('a', 'end', 100, 0);
    assert.equal(snapper.resolveFreehandEndAction(startSnap, null), null);
    assert.equal(snapper.resolveFreehandEndAction(null, startSnap), 'join');
    assert.equal(snapper.resolveFreehandEndAction(startSnap, snapAt('a', 'start', 0, 0)), 'join');
    assert.equal(snapper.commitFreehandLine(straightTrace(100, 0, 200, 80), 'freehand', startSnap, null), true);
    assert.equal(model.getShapes().length, 1);
});

test('resolveFreehandEndAction: 吸い付きなし・吸い付くだけ・ロックされた図形・描き始めありの始点への吸い付きは null（開いた新しい線）', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const locked = setup([shapeItem(a, true)]);
    assert.equal(locked.snapper.resolveFreehandEndAction(null, null), null);
    assert.equal(locked.snapper.resolveFreehandEndAction(snapAt('a', 'end', 100, 0), null), null);
    assert.equal(locked.snapper.resolveFreehandEndAction(null, { kind: 'vertex', x: 1, y: 2 }), null);
    const open = setup([shapeItem(a)]);
    assert.equal(open.snapper.resolveFreehandEndAction(snapAt('a', 'end', 100, 0), startSnapAt(0, 0)), null);
    assert.equal(open.snapper.resolveFreehandEndAction(snapAt('gone', 'end', 1, 1), startSnapAt(0, 0)), null);
});

test('resolveFreehandEndAction: 消えた図形の端点は null（実際は開いた新しい線）', () => {
    const { model, snapper } = setup([]);
    const gone = snapAt('gone', 'end', 100, 0);
    assert.equal(snapper.resolveFreehandEndAction(gone, null), null);
    assert.equal(snapper.commitFreehandLine(straightTrace(0, 0, 100, 80), 'freehand', gone, null), true);
    assert.equal(model.getShapes().length, 1);
});

test('resolveFreehandEndAction: 照会でモデル・記録先・通知は変わらない', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const { model, snapper, counts } = setup([shapeItem(a)]);
    const before = snapshot(model);
    const changes = counts.change;
    snapper.resolveFreehandEndAction(snapAt('a', 'end', 100, 0), null);
    snapper.resolveFreehandEndAction(null, startSnapAt(0, 0));
    assert.equal(snapshot(model), before);
    assert.equal(counts.change, changes);
    assert.deepEqual([counts.begin, counts.commit], [0, 0]);
});

// ---- canJoinDraggedEndpoint ----

test('canJoinDraggedEndpoint: つながる相手なら真で、実際のjoinDraggedEndpointも反映する', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const b = makeLine('b', 200, 0, 300, 0);
    const { model, snapper } = setup([shapeItem(a), shapeItem(b)]);
    const dragged = { shapeId: 'b', end: 'start' };
    const snap = snapAt('a', 'end', 100, 0);
    assert.equal(snapper.canJoinDraggedEndpoint(dragged, snap), true);
    assert.equal(snapper.joinDraggedEndpoint(dragged, snap), true);
    assert.equal(model.getShapes().length, 1);
});

test('canJoinDraggedEndpoint: dragged・snapがnullなら偽。吸い付くだけ・ロックされた図形・消えた図形は偽で、実際も反映しない', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const b = makeLine('b', 200, 0, 300, 0);
    const { snapper } = setup([shapeItem(a, true), shapeItem(b)]);
    const dragged = { shapeId: 'b', end: 'start' };
    assert.equal(snapper.canJoinDraggedEndpoint(null, snapAt('a', 'end', 100, 0)), false);
    assert.equal(snapper.canJoinDraggedEndpoint(dragged, null), false);
    for (const snap of [snapAt('a', 'end', 100, 0), { kind: 'vertex', x: 1, y: 2 }, snapAt('gone', 'end', 100, 0)]) {
        assert.equal(snapper.canJoinDraggedEndpoint(dragged, snap), false);
        assert.equal(snapper.joinDraggedEndpoint(dragged, snap), false);
    }
});

test('canJoinDraggedEndpoint: 照会でモデル・記録先・通知は変わらない', () => {
    const a = makeLine('a', 0, 0, 100, 0);
    const b = makeLine('b', 200, 0, 300, 0);
    const { model, snapper, counts } = setup([shapeItem(a), shapeItem(b)]);
    const before = snapshot(model);
    const changes = counts.change;
    snapper.canJoinDraggedEndpoint({ shapeId: 'b', end: 'start' }, snapAt('a', 'end', 100, 0));
    assert.equal(snapshot(model), before);
    assert.equal(counts.change, changes);
    assert.deepEqual([counts.begin, counts.commit], [0, 0]);
});
