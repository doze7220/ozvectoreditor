/**
 * 責務: ShapeStyleEditorの塗りつぶしツールの入口（`paintFill`・`paintStroke`・`pickFill`・`pickStroke`）と、描き終えた図形へ今の塗りのグラデーションを置く`applyNewShapeFillGradient`を検証する。
 * 実物のVectorModel・SnapshotAdapter・HistoryManagerと組み合わせ、外枠は`SpriteSerializer.computeShapesGeometryBounds`で求める。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ShapeStyleEditor } from '../../../js/vector/edit/ShapeStyleEditor.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { SnapshotAdapter } from '../../../js/vector/edit/SnapshotAdapter.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { createFillGradientTemplate } from '../../../js/vector/edit/FillGradientRules.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

/**
 * idを直接代入した矩形（x, 0）から（x+100, 40）を作る。
 * @param {string} id 代入するid
 * @param {string|null} [fill='#ff0000'] 塗りの色
 * @param {number} [x=0] 左上のx
 * @returns {Rect} 矩形
 */
function makeRect(id, fill = '#ff0000', x = 0) {
    const rect = new Rect(x, 0, x + 100, 40, '#112233', 3, fill);
    rect.id = id;
    return rect;
}

/**
 * 実物のVectorModel・SnapshotAdapter・HistoryManager・ShapeStyleEditorを組み合わせる。
 * @param {Array<Object>} items 入れるアイテム（描画順）
 * @param {Array<string>} [selectedIds=[]] 選択するid
 * @returns {{ model: VectorModel, history: HistoryManager, editor: ShapeStyleEditor }} 組み合わせた実物
 */
function setup(items, selectedIds = []) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => true });
    const history = new HistoryManager({
        capture: () => adapter.capture(),
        restore: (snapshot) => adapter.restore(snapshot)
    });
    const editor = new ShapeStyleEditor({
        model,
        editRecorder: history,
        measureGeometryBounds: (shapes) => SpriteSerializer.computeShapesGeometryBounds(shapes)
    });
    model.onChange(() => editor.getPanelView());
    model.setSelection(selectedIds);
    return { model, history, editor };
}

/**
 * idで図形を引く。
 * @param {VectorModel} model モデル
 * @param {string} id 図形のid
 * @returns {Object} 図形
 */
function shapeOf(model, id) {
    return model.getShapes().find((shape) => shape.id === id);
}

/**
 * 取り消しを1回行い、取り消せたかを返す。
 * @param {HistoryManager} history 履歴
 * @returns {boolean} 取り消せたか
 */
function undoOnce(history) {
    return history.undo();
}

const LINEAR = createFillGradientTemplate('linear', '#00ff00', '#0000ff');

describe('ShapeStyleEditor.paintFill', () => {
    it('単色：fillColorを今の塗りの色にしてグラデーションを外す。選択・今の塗りは変えず、取り消し1件', () => {
        const { model, history, editor } = setup([{ kind: 'shape', shape: makeRect('a') }, { kind: 'shape', shape: makeRect('b', '#ff0000', 200) }], ['b']);
        model.updateNewShapeStyle({ fillEnabled: true, fillColor: '#123456', fillGradientTemplate: null });
        const before = model.getNewShapeStyle();
        assert.equal(editor.paintFill('a'), true);
        const rect = shapeOf(model, 'a');
        assert.equal(rect.fillColor, '#123456');
        assert.equal(rect.fillGradient, null);
        assert.deepEqual(model.getSelectedIds(), ['b']);
        assert.deepEqual(model.getNewShapeStyle(), before);
        assert.equal(undoOnce(history), true);
        assert.equal(shapeOf(model, 'a').fillColor, '#ff0000');
        assert.equal(undoOnce(history), false);
    });

    it('グラデーション：図形の初めの向き・範囲で置き、fillColorは始まりの色。今の塗りは変えない', () => {
        const { model, history, editor } = setup([{ kind: 'shape', shape: makeRect('a', '#ff0000', 50) }]);
        model.updateNewShapeStyle({ fillEnabled: true, fillColor: '#00ff00', fillGradientTemplate: LINEAR });
        assert.equal(editor.paintFill('a'), true);
        const rect = shapeOf(model, 'a');
        assert.equal(rect.fillColor, '#00ff00');
        assert.equal(rect.fillGradient.type, 'linear');
        assert.deepEqual(rect.fillGradient.origin, { x: 50, y: 20 });
        assert.deepEqual(rect.fillGradient.unitX, { x: 150, y: 20 });
        assert.deepEqual(rect.fillGradient.stops, [{ offset: 0, color: '#00ff00' }, { offset: 1, color: '#0000ff' }]);
        assert.equal(model.getNewShapeStyle().fillGradientTemplate, LINEAR);
        assert.equal(undoOnce(history), true);
        assert.equal(shapeOf(model, 'a').fillGradient, null);
    });

    it('塗りなし：fillColorだけnullにし、図形のグラデーションは残す', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        editor.setFillType('radial');
        const gradient = shapeOf(model, 'a').fillGradient;
        model.updateNewShapeStyle({ fillEnabled: false });
        assert.equal(editor.paintFill('a'), true);
        assert.equal(shapeOf(model, 'a').fillColor, null);
        assert.deepEqual(shapeOf(model, 'a').fillGradient, gradient);
    });

    it('塗りのない開いた線にも当たり、閉じた図形にも当たる', () => {
        const line = new Line(0, 0, 10, 10, '#445566', 4, null);
        line.id = 'l';
        const { model, editor } = setup([{ kind: 'shape', shape: line }, { kind: 'shape', shape: makeRect('r', null, 200) }]);
        model.updateNewShapeStyle({ fillEnabled: true, fillColor: '#abcdef', fillGradientTemplate: null });
        assert.equal(editor.paintFill('l'), true);
        assert.equal(editor.paintFill('r'), true);
        assert.equal(shapeOf(model, 'l').fillColor, '#abcdef');
        assert.equal(shapeOf(model, 'r').fillColor, '#abcdef');
    });

    it('複合パスの中の図形のidを渡すと一番下の図形が変わり、グラデーションの範囲は複合パス全体', () => {
        const { model, editor } = setup([
            { kind: 'group', id: 'g1', compound: true, children: [
                { kind: 'shape', shape: makeRect('a', '#ff0000', 0) },
                { kind: 'shape', shape: makeRect('b', '#00ff00', 200) }
            ] }
        ]);
        model.updateNewShapeStyle({ fillEnabled: true, fillColor: '#00ff00', fillGradientTemplate: LINEAR });
        assert.equal(editor.paintFill('b'), true);
        assert.equal(shapeOf(model, 'b').fillColor, '#00ff00');
        assert.equal(shapeOf(model, 'b').fillGradient, null);
        const base = shapeOf(model, 'a');
        assert.equal(base.fillGradient.type, 'linear');
        assert.deepEqual(base.fillGradient.origin, { x: 0, y: 20 });
        assert.deepEqual(base.fillGradient.unitX, { x: 300, y: 20 });
    });

    it('ロックされた図形・無いidでは何もせず、履歴も積まない', () => {
        const { model, history, editor } = setup([{ kind: 'shape', shape: makeRect('a'), locked: true }]);
        model.updateNewShapeStyle({ fillEnabled: true, fillColor: '#123456' });
        assert.equal(editor.paintFill('a'), false);
        assert.equal(editor.paintFill('zzz'), false);
        assert.equal(shapeOf(model, 'a').fillColor, '#ff0000');
        assert.equal(undoOnce(history), false);
    });
});

describe('ShapeStyleEditor.paintStroke', () => {
    it('線の有無と色だけを変える（太さ・位置・端・角は変えない）。今の線がなしならnull', () => {
        const rect = makeRect('a');
        rect.strokeCap = 'round';
        rect.strokeJoin = 'bevel';
        const { model, history, editor } = setup([{ kind: 'shape', shape: rect }]);
        const before = { width: rect.strokeWidth, position: rect.strokePosition, cap: rect.strokeCap, join: rect.strokeJoin, fill: rect.fillColor };
        model.updateNewShapeStyle({ strokeEnabled: true, strokeColor: '#abcdef' });
        assert.equal(editor.paintStroke('a'), true);
        assert.equal(shapeOf(model, 'a').strokeColor, '#abcdef');
        model.updateNewShapeStyle({ strokeEnabled: false });
        assert.equal(editor.paintStroke('a'), true);
        const after = shapeOf(model, 'a');
        assert.equal(after.strokeColor, null);
        assert.deepEqual({ width: after.strokeWidth, position: after.strokePosition, cap: after.strokeCap, join: after.strokeJoin, fill: after.fillColor }, before);
        assert.equal(undoOnce(history), true);
        assert.equal(shapeOf(model, 'a').strokeColor, '#abcdef');
    });

    it('複合パスの中は一番下の図形、ロック・無いidは何もしない', () => {
        const { model, editor } = setup([
            { kind: 'group', id: 'g1', compound: true, children: [
                { kind: 'shape', shape: makeRect('a', '#ff0000', 0) },
                { kind: 'shape', shape: makeRect('b', '#00ff00', 200) }
            ] },
            { kind: 'shape', shape: makeRect('c', '#ff0000', 500), locked: true }
        ]);
        model.updateNewShapeStyle({ strokeEnabled: true, strokeColor: '#fedcba' });
        assert.equal(editor.paintStroke('b'), true);
        assert.equal(shapeOf(model, 'a').strokeColor, '#fedcba');
        assert.equal(shapeOf(model, 'b').strokeColor, '#112233');
        assert.equal(editor.paintStroke('c'), false);
        assert.equal(editor.paintStroke('zzz'), false);
    });
});

describe('ShapeStyleEditor.pickFill', () => {
    it('単色の塗りを今の塗りにし、図形・選択・履歴を変えない', () => {
        const { model, history, editor } = setup([{ kind: 'shape', shape: makeRect('a', '#336699') }, { kind: 'shape', shape: makeRect('b', '#ff0000', 200) }], ['b']);
        model.updateNewShapeStyle({ fillEnabled: false, fillGradientTemplate: LINEAR });
        const strokeBefore = model.getNewShapeStyle().strokeColor;
        assert.equal(editor.pickFill('a'), true);
        const style = model.getNewShapeStyle();
        assert.equal(style.fillEnabled, true);
        assert.equal(style.fillColor, '#336699');
        assert.equal(style.fillGradientTemplate, null);
        assert.equal(style.strokeColor, strokeBefore);
        assert.equal(shapeOf(model, 'a').fillColor, '#336699');
        assert.deepEqual(model.getSelectedIds(), ['b']);
        assert.equal(undoOnce(history), false);
    });

    it('グラデーションの図形からは有無・種類・2色を拾う', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        editor.setFillType('radial');
        model.setSelection([]);
        model.updateNewShapeStyle({ fillEnabled: false, fillGradientTemplate: null });
        assert.equal(editor.pickFill('a'), true);
        const style = model.getNewShapeStyle();
        assert.equal(style.fillEnabled, true);
        assert.equal(style.fillColor, '#ff0000');
        assert.deepEqual(style.fillGradientTemplate, { type: 'radial', startColor: '#ff0000', endColor: '#ff000000' });
    });

    it('塗りなしの図形からは有無をfalseにする。複合パスは一番下の図形から。ロック・無いidはfalse', () => {
        const { model, editor } = setup([
            { kind: 'shape', shape: makeRect('n', null) },
            { kind: 'group', id: 'g1', compound: true, children: [
                { kind: 'shape', shape: makeRect('a', '#102030', 300) },
                { kind: 'shape', shape: makeRect('b', '#405060', 500) }
            ] },
            { kind: 'shape', shape: makeRect('c', '#ff0000', 900), locked: true }
        ]);
        assert.equal(editor.pickFill('n'), true);
        assert.equal(model.getNewShapeStyle().fillEnabled, false);
        assert.equal(editor.pickFill('b'), true);
        assert.equal(model.getNewShapeStyle().fillColor, '#102030');
        assert.equal(model.getNewShapeStyle().fillEnabled, true);
        const snapshot = model.getNewShapeStyle();
        assert.equal(editor.pickFill('c'), false);
        assert.equal(editor.pickFill('zzz'), false);
        assert.deepEqual(model.getNewShapeStyle(), snapshot);
    });
});

describe('ShapeStyleEditor.pickStroke', () => {
    it('線の有無と色だけを今の線にする（太さなどは拾わない）。図形・履歴は変えない', () => {
        const rect = makeRect('a');
        rect.strokeWidth = 9;
        const none = makeRect('n');
        none.strokeColor = null;
        const { model, history, editor } = setup([{ kind: 'shape', shape: rect }, { kind: 'shape', shape: none }]);
        const widthBefore = model.getNewShapeStyle().strokeWidth;
        const fillBefore = model.getNewShapeStyle().fillColor;
        assert.equal(editor.pickStroke('a'), true);
        let style = model.getNewShapeStyle();
        assert.equal(style.strokeEnabled, true);
        assert.equal(style.strokeColor, '#112233');
        assert.equal(style.strokeWidth, widthBefore);
        assert.equal(style.fillColor, fillBefore);
        assert.equal(editor.pickStroke('n'), true);
        style = model.getNewShapeStyle();
        assert.equal(style.strokeEnabled, false);
        assert.equal(shapeOf(model, 'a').strokeWidth, 9);
        assert.equal(undoOnce(history), false);
    });

    it('複合パスの中は一番下の図形から。ロック・無いidはfalse', () => {
        const { model, editor } = setup([
            { kind: 'group', id: 'g1', compound: true, children: [
                { kind: 'shape', shape: makeRect('a', '#ff0000', 0) },
                { kind: 'shape', shape: makeRect('b', '#00ff00', 200) }
            ] },
            { kind: 'shape', shape: makeRect('c', '#ff0000', 500), locked: true }
        ]);
        shapeOf(model, 'a').strokeColor = '#778899';
        assert.equal(editor.pickStroke('b'), true);
        assert.equal(model.getNewShapeStyle().strokeColor, '#778899');
        assert.equal(editor.pickStroke('c'), false);
        assert.equal(editor.pickStroke('zzz'), false);
    });
});

describe('ShapeStyleEditor.applyNewShapeFillGradient', () => {
    it('今の塗りがグラデーションなら、塗りの付く図形へ初めの向き・範囲で置き、編集操作を開閉しない', () => {
        const { model, history } = setup([{ kind: 'shape', shape: makeRect('a', '#ff0000', 50) }]);
        model.updateNewShapeStyle({ fillEnabled: true, fillColor: '#00ff00', fillGradientTemplate: LINEAR });
        let begun = 0;
        let committed = 0;
        const recorder = new ShapeStyleEditor({
            model,
            editRecorder: { beginEdit: () => { begun += 1; }, commitEdit: () => { committed += 1; return true; } },
            measureGeometryBounds: (shapes) => SpriteSerializer.computeShapesGeometryBounds(shapes)
        });
        recorder.applyNewShapeFillGradient('a');
        assert.equal(begun, 0);
        assert.equal(committed, 0);
        const rect = shapeOf(model, 'a');
        assert.equal(rect.fillColor, '#00ff00');
        assert.equal(rect.fillGradient.type, 'linear');
        assert.deepEqual(rect.fillGradient.origin, { x: 50, y: 20 });
        assert.deepEqual(rect.fillGradient.stops, [{ offset: 0, color: '#00ff00' }, { offset: 1, color: '#0000ff' }]);
        assert.equal(undoOnce(history), false);
    });

    it('今の塗りが単色・図形のfillColorがnull・図形が無いときは何もしない', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }, { kind: 'shape', shape: makeRect('n', null, 200) }]);
        editor.applyNewShapeFillGradient('a');
        assert.equal(shapeOf(model, 'a').fillGradient, null);
        model.updateNewShapeStyle({ fillEnabled: true, fillColor: '#00ff00', fillGradientTemplate: LINEAR });
        editor.applyNewShapeFillGradient('n');
        editor.applyNewShapeFillGradient('zzz');
        assert.equal(shapeOf(model, 'n').fillGradient, null);
        assert.equal(shapeOf(model, 'n').fillColor, null);
    });

    it('複合パスの中の図形へ置いても一番下の図形は変えない', () => {
        const { model, editor } = setup([
            { kind: 'group', id: 'g1', compound: true, children: [
                { kind: 'shape', shape: makeRect('a', '#ff0000', 0) },
                { kind: 'shape', shape: makeRect('b', '#00ff00', 200) }
            ] }
        ]);
        model.updateNewShapeStyle({ fillEnabled: true, fillColor: '#00ff00', fillGradientTemplate: LINEAR });
        editor.applyNewShapeFillGradient('b');
        assert.equal(shapeOf(model, 'a').fillGradient, null);
        assert.equal(shapeOf(model, 'b').fillGradient.type, 'linear');
    });
});
