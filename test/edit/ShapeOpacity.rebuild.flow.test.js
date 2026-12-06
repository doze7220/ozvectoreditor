/**
 * 責務: 不透明度（アイテムの属性）が、図形の作り直し・変形・頂点の編集の各操作の後も行に残ること、新しく描く図形は100%であることを、実物の編集操作を通して検証する。
 * 実物はVectorModel・SnapshotAdapter・HistoryManager・PathJoiner・PathSplitEditor・PathVertexEditor・PathCornerEditor・NudgeEditor・ShapeOpacityRules。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { VectorModel } from '../../js/core/VectorModel.js';
import { HistoryManager } from '../../js/core/HistoryManager.js';
import { OperationMode } from '../../js/core/InputModes.js';
import { SnapshotAdapter } from '../../js/edit/SnapshotAdapter.js';
import { PathJoiner } from '../../js/edit/PathJoiner.js';
import { PathSplitEditor } from '../../js/edit/PathSplitEditor.js';
import { PathVertexEditor } from '../../js/edit/PathVertexEditor.js';
import { PathCornerEditor } from '../../js/edit/PathCornerEditor.js';
import { NudgeEditor } from '../../js/edit/NudgeEditor.js';
import { Path, SEGMENT_KIND_SMOOTH } from '../../js/shapes/Path.js';
import { Rect } from '../../js/shapes/Rect.js';
import { Line } from '../../js/shapes/Line.js';

/** 検証に使う不透明度（%）。 */
const OPACITY = 40;

/**
 * 頂点5つの開いたパスを作る。
 * @param {string} id 代入するid
 * @returns {Path} パス
 */
function makePath(id) {
    const path = new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }, { x: -50, y: 50 }], false, '#123456', 3, '#abcdef', 'line');
    path.id = id;
    return path;
}

/**
 * 図形のアイテムを作る（opacityがnullならキーを持たない）。
 * @param {Object} shape 図形
 * @param {number|null} opacity 不透明度
 * @returns {Object} 図形のアイテム
 */
function shapeItem(shape, opacity) {
    const item = { kind: 'shape', shape, name: `名-${shape.id}`, visible: true, locked: false };
    if (opacity !== null) item.opacity = opacity;
    return item;
}

/**
 * 実物を組み合わせる。
 * @param {Array<Object>} items モデルへ入れるアイテム
 * @param {string[]} selectedIds 選択する図形のid
 * @returns {Object} 実物の組
 */
function setup(items, selectedIds) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    model.setSelection(selectedIds);
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => true });
    const history = new HistoryManager({ capture: () => adapter.capture(), restore: (snapshot) => adapter.restore(snapshot) });
    const getMode = () => OperationMode.VERTEX;
    return {
        model,
        history,
        joiner: new PathJoiner({ model, editRecorder: history, screenLengthToWorld: (length) => length }),
        splitter: new PathSplitEditor({ model, editRecorder: history, getMode }),
        vertexEditor: new PathVertexEditor({ model, editRecorder: history, getMode }),
        cornerEditor: new PathCornerEditor({ model, editRecorder: history, getMode }),
        nudger: new NudgeEditor({ model, editRecorder: history, getMode: () => OperationMode.SELECT })
    };
}

/**
 * 図形のidと点の番号から頂点の選択を作ってモデルへ入れる。
 * @param {VectorModel} model モデル
 * @param {string} shapeId 図形のid
 * @param {number[]} indexes 点の番号
 */
function selectVertices(model, shapeId, indexes) {
    const shape = model.getShapes().find((s) => s.id === shapeId);
    const names = shape.getVertexHandleNames();
    model.setSelectedVertices(indexes.map((index) => ({ shapeId, handle: names.find((name) => shape.getVertexIndexForHandle(name) === index) })));
}

/**
 * 今ある図形すべての効く不透明度を、図形のidの並びとして返す（100は100）。
 * @param {VectorModel} model モデル
 * @returns {number[]} 図形の並びの順の不透明度
 */
function opacities(model) {
    const map = model.getShapeOpacities();
    return model.getShapes().map((shape) => (map.has(shape) ? map.get(shape) : 100));
}

test('結合: 土台（奥の図形）の行の値が残る（もう一方が別の値でも）', () => {
    for (const [baseOpacity, otherOpacity] of [[OPACITY, 70], [70, OPACITY]]) {
        const a = new Line(0, 0, 100, 0);
        a.id = 'a';
        const b = new Line(100, 0, 100, 100);
        b.id = 'b';
        const { model, joiner } = setup([shapeItem(a, baseOpacity), shapeItem(b, otherOpacity)], ['a', 'b']);
        assert.equal(joiner.join(), true);
        assert.equal(model.getShapes().length, 1);
        assert.deepEqual(opacities(model), [baseOpacity]);
    }
});

test('閉じる: 値が残る', () => {
    const path = new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 2, y: 2 }], false, '#000000', 2, null, 'line');
    path.id = 'p';
    const { model, joiner } = setup([shapeItem(path, OPACITY)], ['p']);
    assert.equal(joiner.join(), true);
    assert.equal(model.getShapes()[0].closed, true);
    assert.deepEqual(opacities(model), [OPACITY]);
});

test('分割: 元の行と新しい行の両方が元の値を持つ。取り消しで戻る', () => {
    const { model, history, splitter } = setup([shapeItem(makePath('p'), OPACITY)], ['p']);
    selectVertices(model, 'p', [2]);
    assert.equal(splitter.splitAtSelectedVertices(), true);
    assert.equal(model.getShapes().length, 2);
    assert.deepEqual(opacities(model), [OPACITY, OPACITY]);
    assert.equal(history.undo(), true);
    assert.deepEqual(opacities(model), [OPACITY]);
    assert.equal(history.redo(), true);
    assert.deepEqual(opacities(model), [OPACITY, OPACITY]);
});

test('分割: 元の行が100%（キーなし）なら新しい行もキーなしの100%', () => {
    const { model, splitter } = setup([shapeItem(makePath('p'), null)], ['p']);
    selectVertices(model, 'p', [2]);
    assert.equal(splitter.splitAtSelectedVertices(), true);
    assert.equal(model.getShapes().length, 2);
    assert.equal(model.getShapeOpacities().size, 0);
    for (const item of model.getItems()) assert.equal('opacity' in item, false);
});

test('区間の削除: 残る線がすべて元の値を持つ', () => {
    const { model, splitter } = setup([shapeItem(makePath('p'), OPACITY)], ['p']);
    selectVertices(model, 'p', [1, 2]);
    assert.equal(splitter.deleteSelectedSegments(), true);
    assert.equal(model.getShapes().length, 2);
    assert.deepEqual(opacities(model), [OPACITY, OPACITY]);
});

test('頂点の追加と削除: 値が残る', () => {
    const { model, vertexEditor } = setup([shapeItem(makePath('p'), OPACITY)], ['p']);
    assert.equal(vertexEditor.insertAt('p', { x: 50, y: 0 }, 5), true);
    assert.equal(model.getShapes()[0].getVertexHandleNames().length, 6);
    assert.deepEqual(opacities(model), [OPACITY]);
    selectVertices(model, 'p', [0]);
    assert.equal(vertexEditor.removeSelectedVertices(), true);
    assert.equal(model.getShapes()[0].getVertexHandleNames().length, 5);
    assert.deepEqual(opacities(model), [OPACITY]);
});

test('角の切り替え・区間の種類の切り替え: 値が残る', () => {
    const smooth = new Path([{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 60, y: 30 }, { x: 90, y: 30 }], false, '#123456', 3, '#abcdef', SEGMENT_KIND_SMOOTH);
    smooth.id = 'p';
    const { model, cornerEditor } = setup([shapeItem(smooth, OPACITY)], ['p']);
    selectVertices(model, 'p', [2]);
    assert.equal(cornerEditor.toggle(), true);
    assert.deepEqual(opacities(model), [OPACITY]);
    selectVertices(model, 'p', [1, 2]);
    assert.equal(cornerEditor.switchSegmentsToLine(), true);
    assert.deepEqual(opacities(model), [OPACITY]);
    selectVertices(model, 'p', [1, 2]);
    assert.equal(cornerEditor.switchSegmentsToCurve(), true);
    assert.deepEqual(opacities(model), [OPACITY]);
});

test('四角からパスへの作り直し・描き足し（replaceShape・keepId）: 値が残る', () => {
    const rect = new Rect(0, 0, 10, 10);
    rect.id = 'r';
    const { model } = setup([shapeItem(rect, OPACITY)], ['r']);
    const rebuilt = makePath('ignored');
    assert.equal(model.replaceShape('r', rebuilt, { keepId: true, select: false }), 'r');
    assert.deepEqual(opacities(model), [OPACITY]);
    assert.equal(model.replaceShape('r', makePath('x'), { keepId: true }), 'r');
    assert.deepEqual(opacities(model), [OPACITY]);
});

test('変形・移動・頂点の移動: 値が残る', () => {
    const { model, nudger } = setup([shapeItem(makePath('p'), OPACITY), shapeItem(makePath('q'), 70)], ['p']);
    assert.equal(nudger.nudge(5, 5), true);
    assert.deepEqual(opacities(model), [OPACITY, 70]);
    model.moveShapes(['p'], 3, 3);
    model.updateVertex('p', 0, 1, 1);
    assert.deepEqual(opacities(model), [OPACITY, 70]);
    const moved = makePath('p');
    assert.equal(model.replaceShapesKeepingIds([{ id: 'p', shape: moved }]), 1);
    assert.deepEqual(opacities(model), [OPACITY, 70]);
});

test('新しく描いた図形・作成途中の置き換えは100%', () => {
    const { model } = setup([shapeItem(makePath('p'), OPACITY)], []);
    model.startDraft(0, 0, 'rect');
    model.updateDraft(20, 20);
    model.replaceDraft(new Rect(0, 0, 30, 30));
    assert.equal(model.getShapeOpacities().size, 1, '作成途中は行を持たず値の表に入らない');
    model.commitDraft();
    assert.equal(model.getShapes().length, 2);
    assert.deepEqual(opacities(model), [OPACITY, 100]);
    assert.equal('opacity' in model.getItems()[1], false);
});
