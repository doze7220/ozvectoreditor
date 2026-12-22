/**
 * 責務: ShapeStyleEditorのキャンバスの上でグラデーションを引く間の記録（ハンドルの照会・引き直し・ハンドルを引く・確定・中断）を検証する。
 * 実物のVectorModel・SnapshotAdapter・HistoryManagerと組み合わせ、外枠は`SpriteSerializer.computeShapesGeometryBounds`で求める。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ShapeStyleEditor } from '../../../js/vector/edit/ShapeStyleEditor.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { SnapshotAdapter } from '../../../js/vector/edit/SnapshotAdapter.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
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
 * グラデーションを持つ矩形を作る（`setFillType`で線形・円形にする）。
 * @param {VectorModel} model モデル
 * @param {ShapeStyleEditor} editor 編集操作
 * @param {string} id 図形のid
 * @param {'linear'|'radial'} type 種類
 */
function makeGradient(model, editor, id, type) {
    const before = [...model.getSelectedIds()];
    model.setSelection([id]);
    editor.setFillType(type);
    model.setSelection(before);
}

describe('ShapeStyleEditor.getGradientHandleView', () => {
    it('グラデーションの四角1つ：start・endがorigin・unitX', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        editor.setFillType('linear');
        const gradient = shapeOf(model, 'a').fillGradient;
        const view = editor.getGradientHandleView();
        assert.deepEqual(view.start, gradient.origin);
        assert.deepEqual(view.end, gradient.unitX);
        assert.equal(view.line, true);
    });

    it('単色1つ・選択なし・2つ選択・開いた線とのまとまりは`null`', () => {
        const solid = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        assert.equal(solid.editor.getGradientHandleView(), null);

        const none = setup([{ kind: 'shape', shape: makeRect('a') }], []);
        none.editor.setFillType('linear');
        assert.equal(none.editor.getGradientHandleView(), null);

        const two = setup([{ kind: 'shape', shape: makeRect('a') }, { kind: 'shape', shape: makeRect('b') }], ['a', 'b']);
        two.editor.setFillType('linear');
        assert.equal(two.editor.getGradientHandleView(), null);

        const line = new Line(0, 0, 10, 10, '#445566', 4, '#abcdef');
        line.id = 'l';
        const mixed = setup([{ kind: 'shape', shape: makeRect('a') }, { kind: 'shape', shape: line }], ['a']);
        mixed.editor.setFillType('linear');
        mixed.model.setSelection(['a', 'l']);
        assert.equal(mixed.editor.getGradientHandleView(), null);
    });

    it('複合パスの中の図形を選ぶと一番下の図形の値', () => {
        const { model, editor } = setup([
            { kind: 'group', id: 'g1', compound: true, children: [
                { kind: 'shape', shape: makeRect('a', '#ff0000', 0) },
                { kind: 'shape', shape: makeRect('b', '#00ff00', 200) }
            ] }
        ], ['b']);
        editor.setFillType('linear');
        const gradient = shapeOf(model, 'a').fillGradient;
        const view = editor.getGradientHandleView();
        assert.deepEqual(view.start, gradient.origin);
        assert.deepEqual(view.end, gradient.unitX);
    });
});

describe('ShapeStyleEditor.beginGradientDrag', () => {
    it('選択なしは`false`で、続く映しも`false`。開いた線だけの選択は引ける', () => {
        const none = setup([{ kind: 'shape', shape: makeRect('a') }], []);
        assert.equal(none.editor.beginGradientDrag(), false);
        assert.equal(none.editor.previewGradientRedraw({ x: 0, y: 0 }, { x: 10, y: 0 }), false);

        const line = new Line(0, 0, 10, 10, '#445566', 4, '#abcdef');
        line.id = 'l';
        const only = setup([{ kind: 'shape', shape: line }], ['l']);
        assert.equal(only.editor.beginGradientDrag(), true);
        assert.equal(only.editor.previewGradientRedraw({ x: 0, y: 0 }, { x: 10, y: 0 }), true);
        assert.equal(only.editor.endGradientDrag(false), true);
    });
});

describe('ShapeStyleEditor.previewGradientRedraw', () => {
    /**
     * 線形・円形・単色・塗りOFFの単色の4つの四角を選んだ状態を作る（今の塗りは単色にする）。
     * @returns {{ model: VectorModel, history: HistoryManager, editor: ShapeStyleEditor }} 組み合わせた実物
     */
    function setupFour() {
        const ctx = setup([
            { kind: 'shape', shape: makeRect('a') },
            { kind: 'shape', shape: makeRect('b') },
            { kind: 'shape', shape: makeRect('c') },
            { kind: 'shape', shape: makeRect('d', null) }
        ], []);
        makeGradient(ctx.model, ctx.editor, 'a', 'linear');
        makeGradient(ctx.model, ctx.editor, 'b', 'radial');
        ctx.model.updateNewShapeStyle({ fillGradientTemplate: null });
        ctx.model.setSelection(['a', 'b', 'c', 'd']);
        return ctx;
    }

    it('4つの図形へ同じ位置の1本を当てる（種類・2色は図形ごと・単色は線形・塗りOFFはON）', () => {
        const { model, editor } = setupFour();
        const aStops = structuredClone(shapeOf(model, 'a').fillGradient.stops);
        const bStops = structuredClone(shapeOf(model, 'b').fillGradient.stops);
        assert.equal(editor.beginGradientDrag(), true);
        assert.equal(editor.previewGradientRedraw({ x: 10, y: 10 }, { x: 40, y: 10 }), true);
        const a = shapeOf(model, 'a');
        const b = shapeOf(model, 'b');
        const c = shapeOf(model, 'c');
        const d = shapeOf(model, 'd');
        assert.deepEqual([a.fillGradient.type, b.fillGradient.type, c.fillGradient.type, d.fillGradient.type], ['linear', 'radial', 'linear', 'linear']);
        assert.deepEqual(a.fillGradient.stops, aStops);
        assert.deepEqual(b.fillGradient.stops, bStops);
        assert.deepEqual(c.fillGradient.stops, [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#ff000000' }]);
        assert.equal(typeof d.fillColor, 'string');
        for (const shape of [b, c, d]) {
            assert.deepEqual(shape.fillGradient.origin, a.fillGradient.origin);
            assert.deepEqual(shape.fillGradient.unitX, a.fillGradient.unitX);
            assert.deepEqual(shape.fillGradient.unitY, a.fillGradient.unitY);
        }
        assert.deepEqual(a.fillGradient.origin, { x: 10, y: 10 });
        assert.deepEqual(a.fillGradient.unitX, { x: 40, y: 10 });
        assert.deepEqual(a.fillGradient.unitY, { x: 10, y: 40 });
    });

    it('続けて長さ0を映すと全部が元の値へ戻る（塗りOFFの`null`も）', () => {
        const { model, editor } = setupFour();
        const before = model.getShapes().map((shape) => shape.toJSON());
        editor.beginGradientDrag();
        editor.previewGradientRedraw({ x: 10, y: 10 }, { x: 40, y: 10 });
        assert.equal(editor.previewGradientRedraw({ x: 5, y: 5 }, { x: 5, y: 5 }), true);
        assert.deepEqual(model.getShapes().map((shape) => shape.toJSON()), before);
        assert.equal(shapeOf(model, 'd').fillColor, null);
    });
});

describe('ShapeStyleEditor.previewGradientHandle', () => {
    it('終点を引くとunitXがpointになりoriginは変わらない', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        editor.setFillType('linear');
        const origin = structuredClone(shapeOf(model, 'a').fillGradient.origin);
        assert.equal(editor.beginGradientDrag(), true);
        assert.equal(editor.previewGradientHandle('end', { x: 70, y: 50 }), true);
        const gradient = shapeOf(model, 'a').fillGradient;
        assert.deepEqual(gradient.unitX, { x: 70, y: 50 });
        assert.deepEqual(gradient.origin, origin);
    });

    it('2つ選んでいると`false`', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }, { kind: 'shape', shape: makeRect('b') }], ['a', 'b']);
        editor.setFillType('linear');
        assert.equal(editor.beginGradientDrag(), true);
        assert.equal(editor.previewGradientHandle('end', { x: 70, y: 50 }), false);
        assert.equal(shapeOf(model, 'a').fillGradient.unitX.x, 100);
    });
});

describe('ShapeStyleEditor グラデーションを引く間の記録', () => {
    it('確定で取り消しが1件（beginEdit→映す2回→endGradientDrag(false)→commitEdit）', () => {
        const { model, history, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        const before = model.getShapes().map((shape) => shape.toJSON());
        editor.beginGradientDrag();
        history.beginEdit();
        editor.previewGradientRedraw({ x: 0, y: 0 }, { x: 20, y: 0 });
        editor.previewGradientRedraw({ x: 0, y: 0 }, { x: 30, y: 0 });
        assert.equal(editor.endGradientDrag(false), true);
        history.commitEdit();
        assert.equal(shapeOf(model, 'a').fillGradient.unitX.x, 30);
        assert.equal(history.canUndo(), true);
        history.undo();
        assert.deepEqual(model.getShapes().map((shape) => shape.toJSON()), before);
        assert.equal(history.canUndo(), false);
    });

    it('中断（endGradientDrag(true)）は元の値へ戻り記録しない', () => {
        const { model, history, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        const before = model.getShapes().map((shape) => shape.toJSON());
        editor.beginGradientDrag();
        history.beginEdit();
        editor.previewGradientRedraw({ x: 0, y: 0 }, { x: 20, y: 0 });
        assert.equal(editor.endGradientDrag(true), true);
        history.commitEdit();
        assert.deepEqual(model.getShapes().map((shape) => shape.toJSON()), before);
        assert.equal(history.canUndo(), false);
    });

    it('直前に使った値は引き直しの前後で変わらない', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        const before = structuredClone(model.getNewShapeStyle());
        editor.beginGradientDrag();
        editor.previewGradientRedraw({ x: 0, y: 0 }, { x: 20, y: 0 });
        editor.endGradientDrag(false);
        assert.deepEqual(model.getNewShapeStyle(), before);
    });

    it('確定でも通知は1回で値は変わらない。記録が無いときの終了・ハンドルは`false`', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        editor.beginGradientDrag();
        editor.previewGradientRedraw({ x: 0, y: 0 }, { x: 20, y: 0 });
        const after = model.getShapes().map((shape) => shape.toJSON());
        let count = 0;
        model.onChange(() => { count += 1; });
        assert.equal(editor.endGradientDrag(false), true);
        assert.equal(count, 1);
        assert.deepEqual(model.getShapes().map((shape) => shape.toJSON()), after);
        assert.equal(editor.endGradientDrag(false), false);
        assert.equal(editor.previewGradientHandle('end', { x: 1, y: 1 }), false);
    });
});

describe('ShapeStyleEditor 引き直しで今の塗りのグラデーションを付ける', () => {
    const template = { type: 'radial', startColor: '#00ff00', endColor: '#0000ff' };

    /**
     * 単色・塗りなし・塗りOFFでグラデーションを残す図形・グラデーションの図形を選び、今の塗りをグラデーションにした状態を作る。
     * @param {boolean} [fillEnabled=true] 今の塗りの有無
     * @returns {{ model: VectorModel, history: HistoryManager, editor: ShapeStyleEditor }} 組み合わせた実物
     */
    function setupTemplate(fillEnabled = true) {
        const ctx = setup([
            { kind: 'shape', shape: makeRect('a') },
            { kind: 'shape', shape: makeRect('b', null) },
            { kind: 'shape', shape: makeRect('c') }
        ], []);
        makeGradient(ctx.model, ctx.editor, 'c', 'linear');
        ctx.model.updateNewShapeStyle({ fillGradientTemplate: template, fillColor: '#00ff00', fillEnabled });
        ctx.model.setSelection(['a', 'b', 'c']);
        return ctx;
    }

    it('単色・塗りなしは今の塗りの種類と2色になり、fillColorは始まりの色。グラデーションの図形は残す', () => {
        const { model, editor } = setupTemplate();
        const cStops = structuredClone(shapeOf(model, 'c').fillGradient.stops);
        assert.equal(editor.beginGradientDrag(), true);
        assert.equal(editor.previewGradientRedraw({ x: 10, y: 10 }, { x: 40, y: 10 }), true);
        for (const id of ['a', 'b']) {
            const shape = shapeOf(model, id);
            assert.equal(shape.fillGradient.type, 'radial');
            assert.deepEqual(shape.fillGradient.stops, [{ offset: 0, color: '#00ff00' }, { offset: 1, color: '#0000ff' }]);
            assert.deepEqual(shape.fillGradient.origin, { x: 10, y: 10 });
            assert.deepEqual(shape.fillGradient.unitX, { x: 40, y: 10 });
            assert.equal(shape.fillColor, '#00ff00');
        }
        assert.equal(shapeOf(model, 'c').fillGradient.type, 'linear');
        assert.deepEqual(shapeOf(model, 'c').fillGradient.stops, cStops);
    });

    it('今の塗りの有無が「なし」でもグラデーションの値を使い、今の塗りは変わらない', () => {
        const { model, editor } = setupTemplate(false);
        const before = structuredClone(model.getNewShapeStyle());
        editor.beginGradientDrag();
        editor.previewGradientRedraw({ x: 0, y: 0 }, { x: 20, y: 0 });
        editor.endGradientDrag(false);
        assert.equal(shapeOf(model, 'a').fillGradient.type, 'radial');
        assert.equal(shapeOf(model, 'b').fillColor, '#00ff00');
        assert.deepEqual(model.getNewShapeStyle(), before);
    });

    it('中断（endGradientDrag(true)）で元に戻る', () => {
        const { model, history, editor } = setupTemplate();
        const before = model.getShapes().map((shape) => shape.toJSON());
        editor.beginGradientDrag();
        history.beginEdit();
        editor.previewGradientRedraw({ x: 0, y: 0 }, { x: 20, y: 0 });
        editor.endGradientDrag(true);
        history.commitEdit();
        assert.deepEqual(model.getShapes().map((shape) => shape.toJSON()), before);
    });
});

describe('ShapeStyleEditor.canPlaceGradient', () => {
    it('変えられる図形は真、無いid・ロック・隠れた図形は偽', () => {
        const { editor } = setup([
            { kind: 'shape', shape: makeRect('a') },
            { kind: 'shape', shape: makeRect('b', null) },
            { kind: 'shape', shape: makeRect('c'), locked: true },
            { kind: 'shape', shape: makeRect('d'), visible: false }
        ]);
        assert.equal(editor.canPlaceGradient('a'), true);
        assert.equal(editor.canPlaceGradient('b'), true);
        assert.equal(editor.canPlaceGradient('c'), false);
        assert.equal(editor.canPlaceGradient('d'), false);
        assert.equal(editor.canPlaceGradient('zzz'), false);
    });

    it('複合パスの中の図形は真、一番下がロックされた複合パスの中は偽', () => {
        const { editor } = setup([
            { kind: 'group', id: 'g1', compound: true, children: [
                { kind: 'shape', shape: makeRect('a', '#ff0000', 0) },
                { kind: 'shape', shape: makeRect('b', '#00ff00', 200) }
            ] },
            { kind: 'group', id: 'g2', compound: true, children: [
                { kind: 'shape', shape: makeRect('c', '#ff0000', 0), locked: true },
                { kind: 'shape', shape: makeRect('d', '#00ff00', 200) }
            ] }
        ]);
        assert.equal(editor.canPlaceGradient('b'), true);
        assert.equal(editor.canPlaceGradient('d'), false);
    });

    it('呼んでも図形・選択・今の塗り・履歴が変わらない', () => {
        const { model, history, editor } = setup([{ kind: 'shape', shape: makeRect('a') }, { kind: 'shape', shape: makeRect('b') }], ['b']);
        const shapes = model.getShapes().map((shape) => shape.toJSON());
        const style = structuredClone(model.getNewShapeStyle());
        let count = 0;
        model.onChange(() => { count += 1; });
        editor.canPlaceGradient('a');
        assert.deepEqual(model.getShapes().map((shape) => shape.toJSON()), shapes);
        assert.deepEqual(model.getSelectedIds(), ['b']);
        assert.deepEqual(model.getNewShapeStyle(), style);
        assert.equal(history.canUndo(), false);
        assert.equal(count, 0);
    });
});
