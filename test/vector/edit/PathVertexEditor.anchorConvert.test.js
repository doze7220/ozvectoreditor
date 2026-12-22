/**
 * 責務: PathVertexEditorの点の切り替え（角⇔なめらか・ヒゲをしまう・引き出す）の手順と照会（履歴の単位）の振る舞いを検証する。
 * 実物のVectorModel・図形クラスと、呼び出しを記録する偽の記録先を扱う。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PathVertexEditor } from '../../../js/vector/edit/PathVertexEditor.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { OperationMode } from '../../../js/common/core/InputModes.js';
import { Path } from '../../../js/common/shapes/Path.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { isSmoothAnchor } from '../../../js/common/shapes/BezierHandle.js';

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

describe('PathVertexEditor.toggleAnchorAt', () => {
    it('ヒゲのある点はしまい、1件で記録され、その図形だけ・その点だけが選ばれる', () => {
        const { editor, model, calls } = setup([shapeItem(makeCurvePath('p')), shapeItem(makePath('q'))], ['q'], []);
        const handle = handleOf(model, 'p', 1);
        assert.equal(editor.toggleAnchorAt('p', handle), true);
        assert.deepEqual(calls, ['beginEdit', 'commitEdit']);
        assert.deepEqual(model.getSelectedIds(), ['p']);
        assert.deepEqual(model.getSelectedVertices(), [{ shapeId: 'p', handle }]);
        const data = model.getShapes()[0].toJSON();
        assert.equal(data.segments[0].kind, 'line');
        assert.equal(data.segments[1].kind, 'line');
    });

    it('ヒゲの無い角の点はなめらかになり（isSmoothAnchor が真）、1件で記録される', () => {
        const { editor, model, calls } = setup([shapeItem(makePath('p'))], [], []);
        const handle = handleOf(model, 'p', 1);
        assert.equal(editor.toggleAnchorAt('p', handle), true);
        assert.deepEqual(calls, ['beginEdit', 'commitEdit']);
        const data = model.getShapes()[0].toJSON();
        assert.equal(isSmoothAnchor(data, 1), true);
        assert.deepEqual(model.getSelectedIds(), ['p']);
        assert.deepEqual(model.getSelectedVertices(), [{ shapeId: 'p', handle }]);
        assert.equal(model.getShapes()[0].id, 'p');
    });

    it('開いた線の端のヒゲの無い点・四角の点・無いidは false で、記録先・モデルに触れない', () => {
        const rect = new Rect(0, 0, 100, 100, '#112233', 2, null);
        rect.id = 'r';
        const { editor, model, calls, notifications } = setup([shapeItem(makePath('p')), shapeItem(rect)]);
        const before = dump(model);
        assert.equal(editor.toggleAnchorAt('p', handleOf(model, 'p', 0)), false);
        assert.equal(editor.toggleAnchorAt('r', rect.getVertexHandleNames()[0]), false);
        assert.equal(editor.toggleAnchorAt('none', 'v0'), false);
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
