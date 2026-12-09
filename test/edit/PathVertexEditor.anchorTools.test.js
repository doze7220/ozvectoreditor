/**
 * 責務: PathVertexEditorの点のツールの編集操作（追加・削除・切り替え・照会・履歴の単位）の振る舞いを検証する。
 * 実物のVectorModel・図形クラスと、呼び出しを記録する偽の記録先を扱う。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PathVertexEditor } from '../../js/edit/PathVertexEditor.js';
import { VectorModel } from '../../js/core/VectorModel.js';
import { OperationMode } from '../../js/core/InputModes.js';
import { Path } from '../../js/shapes/Path.js';
import { Rect } from '../../js/shapes/Rect.js';
import { Ellipse } from '../../js/shapes/Ellipse.js';
import { Line } from '../../js/shapes/Line.js';

/**
 * 直線の区間の開いたパス（4点）を作る。
 * @param {string} id 図形のid
 * @returns {Path} パス
 */
function makePath(id) {
    const points = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];
    const path = new Path(points, false, '#123456', 3, '#abcdef', 'line');
    path.id = id;
    return path;
}

/**
 * 点1になめらかなヒゲのある開いたパス（3点・曲線の区間2つ）を作る。
 * @param {string} id 図形のid
 * @returns {Path} パス
 */
function makeCurvePath(id) {
    const points = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 0 }];
    const segments = [
        { kind: 'bezier', control1: { x: 0, y: 0 }, control2: { x: 80, y: 0 } },
        { kind: 'bezier', control1: { x: 120, y: 0 }, control2: { x: 200, y: 0 } }
    ];
    const path = new Path(points, false, '#123456', 3, null, segments);
    path.id = id;
    return path;
}

/**
 * 図形のアイテムを作る。
 * @param {Object} shape 図形
 * @param {boolean} [visible=true] 表示
 * @param {boolean} [locked=false] ロック
 * @returns {Object} 図形のアイテム
 */
function shapeItem(shape, visible = true, locked = false) {
    return { kind: 'shape', shape, name: `名-${shape.id}`, visible, locked };
}

/**
 * 偽の記録先付きの手順とモデルを作る。
 * @param {Object[]} items アイテム
 * @param {string[]} selectedIds 選択する図形のid
 * @param {Array<{shapeId: string, handle: string}>} vertices 頂点の選択
 * @returns {{ editor: PathVertexEditor, model: VectorModel, calls: string[], notifications: () => number }} 一式
 */
function setup(items, selectedIds = [], vertices = []) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    model.setSelection(selectedIds);
    model.setSelectedVertices(vertices);
    const calls = [];
    let notified = 0;
    model.onChange(() => { notified += 1; });
    const editRecorder = { beginEdit: () => calls.push('beginEdit'), commitEdit: () => calls.push('commitEdit') };
    const editor = new PathVertexEditor({ model, editRecorder, getMode: () => OperationMode.VERTEX });
    return { editor, model, calls, notifications: () => notified };
}

/**
 * 図形のtoJSON()の値の配列を返す。
 * @param {VectorModel} model モデル
 * @returns {Object[]} 作業データ
 */
function dump(model) {
    return model.getShapes().map((s) => s.toJSON());
}

/**
 * 図形のi番目の点のハンドル名を返す。
 * @param {VectorModel} model モデル
 * @param {string} id 図形のid
 * @param {number} index 点の番号
 * @returns {string} ハンドル名
 */
function handleOf(model, id, index) {
    const shape = model.getShapes().find((s) => s.id === id);
    return shape.getVertexHandleNames().find((n) => shape.getVertexIndexForHandle(n) === index);
}

describe('PathVertexEditor.insertAnchorAt', () => {
    it('同じ位置のinsertAtと同じ結果になり、1件で足した点だけが選ばれる', () => {
        const a = setup([shapeItem(makePath('p'))]);
        const b = setup([shapeItem(makePath('p'))]);
        assert.equal(a.editor.insertAnchorAt('p', { x: 50, y: 0 }, 5), true);
        assert.equal(b.editor.insertAt('p', { x: 50, y: 0 }, 5), true);
        assert.deepEqual(dump(a.model), dump(b.model));
        assert.deepEqual(a.model.getSelectedIds(), ['p']);
        assert.deepEqual(a.model.getSelectedVertices(), b.model.getSelectedVertices());
        assert.equal(a.model.getSelectedVertices().length, 1);
        assert.deepEqual(a.calls, ['beginEdit', 'commitEdit']);
    });

    it('直線の図形はパスになる', () => {
        const line = new Line(0, 0, 100, 0, '#000000', 2, null);
        line.id = 'l';
        const { editor, model } = setup([shapeItem(line)]);
        assert.equal(editor.insertAnchorAt('l', { x: 50, y: 0 }, 5), true);
        assert.equal(model.getShapes()[0].type, 'path');
    });

    it('四角・円は何もせず、記録先・モデルに触れない', () => {
        const rect = new Rect(0, 0, 100, 100, '#112233', 2, null);
        rect.id = 'r';
        const ellipse = new Ellipse(0, 0, 100, 100, 'circle', '#000000', 2, null);
        ellipse.id = 'e';
        const { editor, model, calls, notifications } = setup([shapeItem(rect), shapeItem(ellipse)]);
        const before = dump(model);
        assert.equal(editor.insertAnchorAt('r', { x: 50, y: 0 }, 5), false);
        assert.equal(editor.insertAnchorAt('e', { x: 50, y: 0 }, 5), false);
        assert.deepEqual(calls, []);
        assert.equal(notifications(), 0);
        assert.deepEqual(dump(model), before);
    });
});

describe('PathVertexEditor.removeAnchorAt', () => {
    it('その点だけを選んでremoveSelectedVerticesしたときと同じ形になり、図形が選ばれ頂点の選択は空', () => {
        const a = setup([shapeItem(makePath('p'))]);
        const b = setup([shapeItem(makePath('p'))]);
        const handle = handleOf(b.model, 'p', 1);
        b.model.setSelection(['p']);
        b.model.setSelectedVertices([{ shapeId: 'p', handle }]);
        assert.equal(a.editor.removeAnchorAt('p', handleOf(a.model, 'p', 1)), true);
        assert.equal(b.editor.removeSelectedVertices(), true);
        assert.deepEqual(dump(a.model), dump(b.model));
        assert.deepEqual(a.model.getSelectedIds(), ['p']);
        assert.deepEqual(a.model.getSelectedVertices(), []);
        assert.deepEqual(a.calls, ['beginEdit', 'commitEdit']);
    });

    it('残りが1点以下なら図形ごと消える', () => {
        const path = new Path([{ x: 0, y: 0 }, { x: 10, y: 0 }], false, '#123456', 3, null, 'line');
        path.id = 'p';
        const { editor, model, calls } = setup([shapeItem(path)]);
        assert.equal(editor.removeAnchorAt('p', handleOf(model, 'p', 0)), true);
        assert.equal(model.getShapes().length, 0);
        assert.deepEqual(calls, ['beginEdit', 'commitEdit']);
    });

    it('四角の点は何もせず、記録先・モデルに触れない', () => {
        const rect = new Rect(0, 0, 100, 100, '#112233', 2, null);
        rect.id = 'r';
        const { editor, model, calls, notifications } = setup([shapeItem(rect)], ['r'], []);
        const handle = rect.getVertexHandleNames()[0];
        const before = dump(model);
        assert.equal(editor.removeAnchorAt('r', handle), false);
        assert.deepEqual(calls, []);
        assert.equal(notifications(), 0);
        assert.deepEqual(dump(model), before);
        assert.deepEqual(model.getSelectedIds(), ['r']);
        assert.deepEqual(model.getSelectedVertices(), []);
    });

    it('図形が無いidは何もしない', () => {
        const { editor, calls } = setup([shapeItem(makePath('p'))]);
        assert.equal(editor.removeAnchorAt('x', 'v0'), false);
        assert.deepEqual(calls, []);
    });
});

describe('PathVertexEditor.canConvertAnchorAt', () => {
    it('パスの点だけ真で、触れない', () => {
        const rect = new Rect(0, 0, 100, 100, '#112233', 2, null);
        rect.id = 'r';
        const ellipse = new Ellipse(0, 0, 100, 100, 'circle', '#000000', 2, null);
        ellipse.id = 'e';
        const line = new Line(0, 0, 100, 0, '#000000', 2, null);
        line.id = 'l';
        const { editor, model, calls, notifications } = setup([shapeItem(makePath('p')), shapeItem(rect), shapeItem(ellipse), shapeItem(line)]);
        const before = dump(model);
        assert.equal(editor.canConvertAnchorAt('p', handleOf(model, 'p', 2)), true);
        assert.equal(editor.canConvertAnchorAt('r', rect.getVertexHandleNames()[0]), false);
        assert.equal(editor.canConvertAnchorAt('e', ellipse.getVertexHandleNames()[0] ?? 'x'), false);
        assert.equal(editor.canConvertAnchorAt('l', line.getVertexHandleNames()[0]), false);
        assert.equal(editor.canConvertAnchorAt('none', 'v0'), false);
        assert.deepEqual(calls, []);
        assert.equal(notifications(), 0);
        assert.deepEqual(dump(model), before);
    });
});

describe('PathVertexEditor.retractAnchorAt', () => {
    it('selectsが真なら、その図形だけ・その点だけが選ばれ、1件で記録される', () => {
        const other = makePath('q');
        const { editor, model, calls } = setup([shapeItem(makeCurvePath('p')), shapeItem(other)], ['q'], []);
        const handle = handleOf(model, 'p', 1);
        assert.equal(editor.retractAnchorAt('p', handle, true), true);
        assert.deepEqual(calls, ['beginEdit', 'commitEdit']);
        assert.deepEqual(model.getSelectedIds(), ['p']);
        assert.deepEqual(model.getSelectedVertices(), [{ shapeId: 'p', handle }]);
        const data = model.getShapes()[0].toJSON();
        assert.equal(data.segments[0].kind, 'line');
        assert.equal(data.segments[1].kind, 'line');
    });

    it('selectsが偽なら、選択・頂点の選択が変わらない', () => {
        const { editor, model, calls } = setup([shapeItem(makeCurvePath('p')), shapeItem(makePath('q'))], ['q'], []);
        assert.equal(editor.retractAnchorAt('p', handleOf(model, 'p', 1), false), true);
        assert.deepEqual(calls, ['beginEdit', 'commitEdit']);
        assert.deepEqual(model.getSelectedIds(), ['q']);
        assert.deepEqual(model.getSelectedVertices(), []);
        assert.equal(model.getShapes()[0].id, 'p');
    });

    it('しまうものが無い・パスでないときは、記録先・モデルに触れない', () => {
        const rect = new Rect(0, 0, 100, 100, '#112233', 2, null);
        rect.id = 'r';
        const { editor, model, calls, notifications } = setup([shapeItem(makePath('p')), shapeItem(rect)]);
        const before = dump(model);
        assert.equal(editor.retractAnchorAt('p', handleOf(model, 'p', 1), true), false);
        assert.equal(editor.retractAnchorAt('r', rect.getVertexHandleNames()[0], true), false);
        assert.equal(editor.retractAnchorAt('none', 'v0', true), false);
        assert.deepEqual(calls, []);
        assert.equal(notifications(), 0);
        assert.deepEqual(dump(model), before);
    });
});

describe('PathVertexEditor.beginAnchorPull / previewAnchorPull / endAnchorPull', () => {
    it('パスでない図形・図形が無いときは偽になり、控えない', () => {
        const rect = new Rect(0, 0, 100, 100, '#112233', 2, null);
        rect.id = 'r';
        const { editor, model, notifications } = setup([shapeItem(rect)]);
        assert.equal(editor.beginAnchorPull('r', rect.getVertexHandleNames()[0], true), false);
        assert.equal(editor.beginAnchorPull('none', 'v0', true), false);
        editor.previewAnchorPull({ x: 10, y: 10 });
        assert.equal(notifications(), 0);
        assert.equal(model.getShapes()[0].type, rect.type);
    });

    it('引き出すたびに元の図形から計算し直し、記録先を呼ばず、selectsで選択が決まる', () => {
        const { editor, model, calls } = setup([shapeItem(makePath('p')), shapeItem(makePath('q'))], ['q'], []);
        const handle = handleOf(model, 'p', 1);
        assert.equal(editor.beginAnchorPull('p', handle, true), true);
        editor.previewAnchorPull({ x: 150, y: 0 });
        editor.previewAnchorPull({ x: 100, y: 40 });
        assert.deepEqual(calls, []);
        const data = model.getShapes()[0].toJSON();
        assert.deepEqual(data.segments[1].control1, { x: 100, y: 40 });
        assert.deepEqual(data.segments[0].control2, { x: 100, y: -40 });
        assert.deepEqual(model.getSelectedIds(), ['p']);
        assert.deepEqual(model.getSelectedVertices(), [{ shapeId: 'p', handle }]);
        editor.endAnchorPull();
        const after = dump(model);
        editor.previewAnchorPull({ x: 0, y: 0 });
        assert.deepEqual(dump(model), after);
    });

    it('selectsが偽なら選択に触れない', () => {
        const { editor, model } = setup([shapeItem(makePath('p')), shapeItem(makePath('q'))], ['q'], []);
        assert.equal(editor.beginAnchorPull('p', handleOf(model, 'p', 1), false), true);
        editor.previewAnchorPull({ x: 150, y: 0 });
        assert.deepEqual(model.getSelectedIds(), ['q']);
        assert.deepEqual(model.getSelectedVertices(), []);
        assert.equal(model.getShapes()[0].toJSON().segments[1].kind, 'bezier');
    });
});
