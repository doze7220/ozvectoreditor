/**
 * 責務: EndpointSnapperのフリーハンドの確定（`commitFreehandLine`）と見分け（`isFreehandTool`）を、
 * 実物のVectorModelと偽の記録先で検証する。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EndpointSnapper } from '../../../js/vector/edit/EndpointSnapper.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { Line } from '../../../js/common/shapes/Line.js';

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
 * @returns {Object} 図形のアイテム
 */
function shapeItem(shape) {
    return { kind: 'shape', shape, name: shape.id, visible: true, locked: false };
}

/**
 * 実物のVectorModelと、beginEdit・commitEditの回数を数える偽の記録先でEndpointSnapperを作る。
 * @param {Array<Object>} items モデルへ入れるアイテム
 * @param {(length: number) => number} [screenLengthToWorld] 画面上の長さ→ワールド座標の長さの換算（既定は等倍）
 * @param {number} [tolerance] 精度（画面上のpx。既定は2）
 * @param {(shapeId: string) => void} [applyNewShapeFillGradient] 描き終えた図形へ今の塗りのグラデーションを置く注入関数（既定は省く）
 * @returns {{ model: VectorModel, snapper: EndpointSnapper, counts: {begin: number, commit: number} }} 実物と回数
 */
function setup(items, screenLengthToWorld = (length) => length, tolerance = 2, applyNewShapeFillGradient = undefined) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    const counts = { begin: 0, commit: 0 };
    const editRecorder = {
        beginEdit: () => { counts.begin += 1; },
        commitEdit: () => { counts.commit += 1; return true; }
    };
    const snapper = new EndpointSnapper({ model, editRecorder, screenLengthToWorld, getFreehandTolerance: () => tolerance, applyNewShapeFillGradient });
    return { model, snapper, counts };
}

/**
 * 「L」の字の跡（下へ100・右へ100。2px刻み）を作る。
 * @returns {Array<{x: number, y: number}>} 跡
 */
function makeLTrace() {
    const trace = [];
    for (let y = 0; y <= 100; y += 2) {
        trace.push({ x: 0, y });
    }
    for (let x = 2; x <= 100; x += 2) {
        trace.push({ x, y: 100 });
    }
    return trace;
}

/**
 * ゆるやかな波の跡（点が多い）を作る。
 * @returns {Array<{x: number, y: number}>} 跡
 */
function makeWaveTrace() {
    const trace = [];
    for (let x = 0; x <= 400; x += 2) {
        trace.push({ x, y: 10 * Math.sin(x / 30) + 0.8 * Math.sin(x * 1.7) });
    }
    return trace;
}

test('「L」の跡: trueで開いたパス1つ・区間はすべてbezier・点3つ・記録1件・選択はその図形・作成途中なし', () => {
    const { model, snapper, counts } = setup([]);
    assert.equal(snapper.commitFreehandLine(makeLTrace(), 'freehand'), true);
    const shapes = model.getShapes();
    assert.equal(shapes.length, 1);
    const path = shapes[0];
    assert.equal(path.type, 'path');
    assert.equal(path.closed, false);
    assert.equal(path.points.length, 3);
    assert.ok(path.segments.every((segment) => segment.kind === 'bezier'));
    assert.equal(counts.begin, 1);
    assert.equal(counts.commit, 1);
    assert.deepEqual(model.getSelectedIds(), [path.id]);
    assert.equal(model.getDraftShape() ?? null, null);
});

test('直前に使った値（線の色・太さ）が当たり、開いたまま終えた線は塗りなし', () => {
    const { model, snapper } = setup([]);
    model.updateNewShapeStyle({ strokeColor: '#ff0000', strokeWidth: 7, fillEnabled: true, fillColor: '#00ff00' });
    assert.equal(snapper.commitFreehandLine(makeLTrace(), 'freehand'), true);
    const path = model.getShapes()[0];
    assert.equal(path.strokeColor, '#ff0000');
    assert.equal(path.strokeWidth, 7);
    assert.equal(path.fillColor, null);
    assert.equal(model.getNewShapeStyle().fillColor, '#00ff00');
});

test('描き込む先がある（行の上に置いた）とき、その位置へ入る', () => {
    const { model, snapper } = setup([
        shapeItem(makeLine('a', 0, 500, 10, 500)),
        shapeItem(makeLine('b', 0, 600, 10, 600)),
        shapeItem(makeLine('c', 0, 700, 10, 700))
    ]);
    model.setInsertTarget('b');
    assert.equal(snapper.commitFreehandLine(makeLTrace(), 'freehand'), true);
    const list = model.getShapes().map((shape) => shape.id);
    assert.equal(list.length, 4);
    assert.deepEqual([list[0], list[1], list[3]], ['a', 'b', 'c']);
});

test('全部同じ位置の跡: falseで図形0・記録0・選択は変わらない', () => {
    const { model, snapper, counts } = setup([shapeItem(makeLine('a', 0, 500, 10, 500))]);
    model.setSelection(['a']);
    const same = [{ x: 5, y: 5 }, { x: 5, y: 5 }, { x: 5, y: 5 }];
    assert.equal(snapper.commitFreehandLine(same, 'freehand'), false);
    assert.equal(model.getShapes().length, 1);
    assert.equal(counts.begin, 0);
    assert.equal(counts.commit, 0);
    assert.deepEqual(model.getSelectedIds(), ['a']);
    assert.equal(model.getDraftShape() ?? null, null);
});

test('screenLengthToWorldを大きくすると許容誤差が大きくなり点が減る', () => {
    const fine = setup([]);
    const coarse = setup([], (length) => length * 10);
    fine.snapper.commitFreehandLine(makeWaveTrace(), 'freehand');
    coarse.snapper.commitFreehandLine(makeWaveTrace(), 'freehand');
    const fineCount = fine.model.getShapes()[0].points.length;
    const coarseCount = coarse.model.getShapes()[0].points.length;
    assert.ok(coarseCount < fineCount, `${coarseCount} < ${fineCount}`);
});

test('精度（getFreehandTolerance）を大きくすると同じ跡から点が減る', () => {
    const fine = setup([], (length) => length, 0.5);
    const coarse = setup([], (length) => length, 10);
    fine.snapper.commitFreehandLine(makeWaveTrace(), 'freehand');
    coarse.snapper.commitFreehandLine(makeWaveTrace(), 'freehand');
    const fineCount = fine.model.getShapes()[0].points.length;
    const coarseCount = coarse.model.getShapes()[0].points.length;
    assert.ok(coarseCount < fineCount, `${coarseCount} < ${fineCount}`);
});

test('isFreehandTool: freehandだけ真', () => {
    const { snapper } = setup([]);
    assert.equal(snapper.isFreehandTool('freehand'), true);
    assert.equal(snapper.isFreehandTool('pen'), false);
    assert.equal(snapper.isFreehandTool('curve'), false);
    assert.equal(snapper.isFreehandTool('rect'), false);
});

test('isDrawnLineTool: freehandは偽（ペン・曲線のツールの見分けに入れていない）', () => {
    const { snapper } = setup([]);
    assert.equal(snapper.isDrawnLineTool('freehand'), false);
    assert.equal(snapper.isDrawnLineTool('pen'), true);
});

test('跡を書き換えない', () => {
    const { snapper } = setup([]);
    const trace = makeLTrace();
    const copy = trace.map((point) => ({ x: point.x, y: point.y }));
    snapper.commitFreehandLine(trace, 'freehand');
    assert.deepEqual(trace, copy);
});

/**
 * 注入関数の呼び出しを、beginEdit・commitEditとの前後関係つきで記録する組み立て。
 * @param {Array<Object>} items モデルへ入れるアイテム
 * @returns {{ model: VectorModel, snapper: EndpointSnapper, log: Array<string> }} 実物と呼び出しの記録
 */
function setupWithApplyLog(items) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    const log = [];
    const editRecorder = {
        beginEdit: () => { log.push('begin'); },
        commitEdit: () => { log.push('commit'); return true; }
    };
    const snapper = new EndpointSnapper({
        model,
        editRecorder,
        screenLengthToWorld: (length) => length,
        getFreehandTolerance: () => 2,
        applyNewShapeFillGradient: (id) => { log.push(`apply:${id}:${model.getShapes().some((s) => s.id === id)}`); }
    });
    return { model, snapper, log };
}

test('今の塗りのグラデーションの注入: フリーハンドの確定でbeginEditとcommitEditの間に確定した図形のidで1回呼ばれる', () => {
    const { model, snapper, log } = setupWithApplyLog([]);
    assert.equal(snapper.commitFreehandLine(makeLTrace(), 'freehand'), true);
    const id = model.getShapes()[0].id;
    assert.deepEqual(log, ['begin', `apply:${id}:true`, 'commit']);
});

test('今の塗りのグラデーションの注入: ペンの吸い付きなしで終えた線・始点で閉じた線の確定で1回ずつ呼ばれる', () => {
    const open = setupWithApplyLog([]);
    open.model.startDraft(100, 100, 'pen');
    open.model.updateDraft(150, 100);
    assert.equal(open.snapper.clickDrawnLine(null, null, 'pen'), true);
    open.model.updateDraft(250, 100);
    open.snapper.finishDrawnLine(null, 'pen');
    const openId = open.model.getShapes()[0].id;
    assert.deepEqual(open.log, ['begin', `apply:${openId}:true`, 'commit']);

    const closed = setupWithApplyLog([]);
    closed.model.startDraft(100, 100, 'pen');
    closed.model.updateDraft(150, 100);
    assert.equal(closed.snapper.clickDrawnLine(null, null, 'pen'), true);
    closed.model.updateDraft(150, 200);
    assert.equal(closed.snapper.clickDrawnLine(null, null, 'pen'), true);
    closed.model.updateDraft(100, 100);
    assert.equal(closed.snapper.clickDrawnLine(null, { kind: 'drawnStart', x: 100, y: 100 }, 'pen'), false);
    const closedId = closed.model.getShapes()[0].id;
    assert.deepEqual(closed.log, ['begin', `apply:${closedId}:true`, 'commit']);
});

test('今の塗りのグラデーションの注入: 端点への描き足し・結合では呼ばれない', () => {
    const { model, snapper, log } = setupWithApplyLog([shapeItem(makeLine('a', 0, 0, 100, 0))]);
    model.startDraft(100, 0, 'pen');
    model.updateDraft(150, 0);
    const start = { shapeId: 'a', end: 'end', x: 100, y: 0 };
    assert.equal(snapper.clickDrawnLine(start, null, 'pen'), true);
    model.updateDraft(250, 0);
    snapper.finishDrawnLine(start, 'pen');
    assert.deepEqual(log, ['begin', 'commit']);
});

test('今の塗りのグラデーションの注入を省いても、今どおり確定する', () => {
    const { model, snapper, counts } = setup([], (length) => length, 2, undefined);
    assert.equal(snapper.commitFreehandLine(makeLTrace(), 'freehand'), true);
    assert.equal(model.getShapes().length, 1);
    assert.deepEqual(counts, { begin: 1, commit: 1 });
});
