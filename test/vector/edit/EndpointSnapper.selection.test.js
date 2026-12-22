/**
 * 責務: EndpointSnapperが線を終えた後に結果の図形だけを選ぶこと（記録の確定の後・描き込む先は結果の行の上）と、
 * 照会 `getDrawnLineAnchorSource`・`isDrawnLineTool` を、実物のVectorModelで検証する。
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
 * 実物のVectorModelと、beginEdit・commitEditが呼ばれた時点の選択を控える偽の記録先でEndpointSnapperを作る（換算は等倍）。
 * @param {Array<Object>} items モデルへ入れるアイテム
 * @returns {{ model: VectorModel, snapper: EndpointSnapper, edits: {begin: Array<Array<string>>, commit: Array<Array<string>>} }} 実物と記録した選択
 */
function setup(items) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    const edits = { begin: [], commit: [] };
    const editRecorder = {
        beginEdit: () => { edits.begin.push(model.getSelectedIds()); },
        commitEdit: () => { edits.commit.push(model.getSelectedIds()); return true; }
    };
    const snapper = new EndpointSnapper({ model, editRecorder, screenLengthToWorld: (length) => length });
    return { model, snapper, edits };
}

/**
 * 離れた2本の直線 a・b を入れた実物を作る。
 * @returns {{ model: VectorModel, snapper: EndpointSnapper, edits: Object }} 実物
 */
function setupTwo() {
    return setup([
        shapeItem(makeLine('a', 0, 0, 100, 0)),
        shapeItem(makeLine('b', 0, 500, 10, 500))
    ]);
}

/**
 * ペンで始点を打ち、2点目を置いた作成途中の線にする（点は始点＋付いてくる先の2つ）。
 * @param {VectorModel} model モデル
 * @param {number} x 始点x
 * @param {number} y 始点y
 */
function startPen(model, x, y) {
    model.startDraft(x, y, 'pen');
    model.updateDraft(x + 50, y);
}

test('吸い付きなしで開いたまま終える: 確定した図形だけが選ばれ、確定の時点の選択は空・描き込む先はその行の上', () => {
    const { model, snapper, edits } = setupTwo();
    startPen(model, 100, 100);
    assert.equal(snapper.clickDrawnLine(null, null, 'pen'), true);
    model.updateDraft(250, 100);
    snapper.finishDrawnLine(null, 'pen');
    const ids = model.getShapes().map((s) => s.id);
    assert.equal(ids.length, 3);
    const created = ids[2];
    assert.deepEqual(model.getSelectedIds(), [created]);
    assert.deepEqual(edits.commit, [[]]);
    assert.equal(model.getInsertTargetId(), created);
});

test('始点で閉じる: 閉じたパスだけが選ばれる', () => {
    const { model, snapper } = setupTwo();
    startPen(model, 100, 100);
    assert.equal(snapper.clickDrawnLine(null, null, 'pen'), true);
    model.updateDraft(150, 200);
    assert.equal(snapper.clickDrawnLine(null, null, 'pen'), true);
    model.updateDraft(100, 100);
    assert.equal(snapper.clickDrawnLine(null, { kind: 'drawnStart', x: 100, y: 100 }, 'pen'), false);
    const shapes = model.getShapes();
    assert.equal(shapes.length, 3);
    assert.deepEqual(model.getSelectedIds(), [shapes[2].id]);
    assert.equal(model.getInsertTargetId(), shapes[2].id);
});

test('ほかの線の端点でつながる: 結果の1本だけが選ばれ、描き込む先はその行の上', () => {
    const { model, snapper, edits } = setupTwo();
    startPen(model, 100, 100);
    model.updateDraft(100, 0);
    const result = snapper.clickDrawnLine(null, { shapeId: 'a', end: 'end', x: 100, y: 0 }, 'pen');
    assert.equal(result, false);
    const shapes = model.getShapes();
    assert.equal(shapes.length, 2);
    const selected = model.getSelectedIds();
    assert.equal(selected.length, 1);
    assert.ok(shapes.some((s) => s.id === selected[0]));
    assert.notEqual(selected[0], 'b');
    assert.deepEqual(edits.commit, [[]]);
    assert.equal(model.getInsertTargetId(), selected[0]);
});

test('端点から描き足して開いたまま終える: 結果の1本（元の線のid）だけが選ばれる', () => {
    const { model, snapper, edits } = setupTwo();
    startPen(model, 100, 0);
    const start = { shapeId: 'a', end: 'end', x: 100, y: 0 };
    assert.equal(snapper.clickDrawnLine(start, null, 'pen'), true);
    model.updateDraft(250, 0);
    snapper.finishDrawnLine(start, 'pen');
    assert.equal(model.getShapes().length, 2);
    assert.deepEqual(model.getSelectedIds(), ['a']);
    assert.deepEqual(edits.commit, [[]]);
    assert.equal(model.getInsertTargetId(), 'a');
});

test('打った点が始点だけで終える・removeDrawnLinePointでやめる: 何も選ばれない', () => {
    const { model, snapper, edits } = setupTwo();
    model.startDraft(100, 100, 'pen');
    snapper.finishDrawnLine(null, 'pen');
    assert.equal(model.getDraftShape(), null);
    assert.deepEqual(model.getSelectedIds(), []);

    model.startDraft(100, 100, 'pen');
    assert.equal(snapper.removeDrawnLinePoint('pen'), false);
    assert.equal(model.getDraftShape(), null);
    assert.deepEqual(model.getSelectedIds(), []);
    assert.deepEqual(edits.commit, []);
});

test('閉じたフォルダの中が描き込む先: 終えてもフォルダは閉じたまま', () => {
    const inner = shapeItem(makeLine('in', 0, 0, 10, 0));
    const folder = { kind: 'group', id: 'g', name: 'g', visible: true, locked: false, collapsed: true, children: [inner] };
    const { model, snapper } = setup([folder, shapeItem(makeLine('b', 0, 500, 10, 500))]);
    model.setInsertTarget('in');
    startPen(model, 100, 100);
    assert.equal(snapper.clickDrawnLine(null, null, 'pen'), true);
    model.updateDraft(250, 100);
    snapper.finishDrawnLine(null, 'pen');
    const items = model.getItems();
    const group = items.find((item) => item.kind === 'group');
    assert.equal(group.collapsed, true);
    assert.equal(group.children.length, 2);
    assert.equal(model.getSelectedIds().length, 1);
});

test('getDrawnLineAnchorSource: 描き始めが端点ならその図形のid、吸い付くだけ・始点への吸い付き・nullはnull。打った点の名前は作成途中の線から', () => {
    const { model, snapper } = setupTwo();
    assert.deepEqual(snapper.getDrawnLineAnchorSource(null), { sourceShapeId: null, placedHandleNames: [] });

    startPen(model, 100, 0);
    assert.equal(snapper.clickDrawnLine({ shapeId: 'a', end: 'end', x: 100, y: 0 }, null, 'pen'), true);
    const draft = model.getDraftShape();
    const names = draft.getVertexHandleNames();
    const expected = names.slice(0, -1);

    const fromEndpoint = snapper.getDrawnLineAnchorSource({ shapeId: 'a', end: 'end', x: 100, y: 0 });
    assert.equal(fromEndpoint.sourceShapeId, 'a');
    assert.deepEqual(fromEndpoint.placedHandleNames, expected);
    assert.ok(expected.length >= 1);

    assert.equal(snapper.getDrawnLineAnchorSource(null).sourceShapeId, null);
    assert.equal(snapper.getDrawnLineAnchorSource({ kind: 'drawnStart', x: 100, y: 0 }).sourceShapeId, null);
    assert.equal(snapper.getDrawnLineAnchorSource({ kind: 'vertex', shapeId: 'a', x: 100, y: 0 }).sourceShapeId, null);
    assert.equal(snapper.getDrawnLineAnchorSource({ shapeId: 'a', end: 'end', x: 100, y: 0 }).sourceShapeId, 'a');
});

test('照会はモデルを変えず通知しない', () => {
    const { model, snapper } = setupTwo();
    startPen(model, 100, 0);
    let notified = 0;
    model.onChange(() => { notified += 1; });
    const before = model.getDraftShape();
    snapper.getDrawnLineAnchorSource({ shapeId: 'a', end: 'end', x: 100, y: 0 });
    snapper.isDrawnLineTool('pen');
    assert.equal(notified, 0);
    assert.equal(model.getDraftShape(), before);
    assert.deepEqual(model.getSelectedIds(), []);
});

test('isDrawnLineTool: penとcurveは真、rectなどは偽', () => {
    const { snapper } = setupTwo();
    assert.equal(snapper.isDrawnLineTool('pen'), true);
    assert.equal(snapper.isDrawnLineTool('curve'), true);
    assert.equal(snapper.isDrawnLineTool('rect'), false);
    assert.equal(snapper.isDrawnLineTool('ellipse'), false);
    assert.equal(snapper.isDrawnLineTool('arc'), false);
});
