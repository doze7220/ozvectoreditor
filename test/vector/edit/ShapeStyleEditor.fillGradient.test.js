/**
 * 責務: ShapeStyleEditorの塗りの種類の切り替え（`setFillType`）と、塗りのON/OFFでグラデーションが保たれることを検証する。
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

describe('ShapeStyleEditor.setFillType', () => {
    it('単色の四角→線形：初めの向き・範囲・2色で置き、塗りの色は変えない', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        assert.equal(editor.setFillType('linear'), true);
        const rect = shapeOf(model, 'a');
        assert.equal(rect.fillColor, '#ff0000');
        assert.equal(rect.fillGradient.type, 'linear');
        assert.deepEqual(rect.fillGradient.origin, { x: 0, y: 20 });
        assert.deepEqual(rect.fillGradient.unitX, { x: 100, y: 20 });
        assert.deepEqual(rect.fillGradient.unitY, { x: 0, y: 120 });
        assert.deepEqual(rect.fillGradient.stops, [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#ff000000' }]);
    });

    it('単色→円形：外枠の中心と対角線の半分で置く', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        assert.equal(editor.setFillType('radial'), true);
        const gradient = shapeOf(model, 'a').fillGradient;
        assert.equal(gradient.type, 'radial');
        assert.deepEqual(gradient.origin, { x: 50, y: 20 });
        assert.equal(gradient.unitX.x - gradient.origin.x, Math.sqrt(100 * 100 + 40 * 40) / 2);
    });

    it('線形↔円形：2色を保って置き直す', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        editor.setFillType('linear');
        const stops = shapeOf(model, 'a').fillGradient.stops;
        editor.setFillType('radial');
        assert.equal(shapeOf(model, 'a').fillGradient.type, 'radial');
        assert.deepEqual(shapeOf(model, 'a').fillGradient.stops, stops);
        editor.setFillType('linear');
        assert.equal(shapeOf(model, 'a').fillGradient.type, 'linear');
        assert.deepEqual(shapeOf(model, 'a').fillGradient.stops, stops);
        assert.deepEqual(shapeOf(model, 'a').fillGradient.origin, { x: 0, y: 20 });
    });

    it('グラデーション→単色：始まりの色の単色になる', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        editor.setFillType('linear');
        assert.equal(editor.setFillType('solid'), true);
        assert.equal(shapeOf(model, 'a').fillGradient, null);
        assert.equal(shapeOf(model, 'a').fillColor, '#ff0000');
    });

    it('同じ種類は変えず記録しない（`true`を返す）', () => {
        const { history, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        assert.equal(editor.setFillType('solid'), true);
        assert.equal(history.canUndo(), false);
    });

    it('塗りOFFの図形で種類を変えると塗りがONになる', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a', null) }], ['a']);
        assert.equal(editor.setFillType('linear'), true);
        const rect = shapeOf(model, 'a');
        assert.equal(typeof rect.fillColor, 'string');
        assert.equal(rect.fillGradient.type, 'linear');
        assert.equal(rect.fillGradient.stops[0].color, rect.fillColor);
    });

    it('ロック・非表示の図形は除く', () => {
        const { model, editor } = setup([
            { kind: 'shape', shape: makeRect('a') },
            { kind: 'shape', shape: makeRect('b'), locked: true },
            { kind: 'shape', shape: makeRect('c'), visible: false }
        ], ['a', 'b', 'c']);
        assert.equal(editor.setFillType('linear'), true);
        assert.equal(shapeOf(model, 'a').fillGradient.type, 'linear');
        assert.equal(shapeOf(model, 'b').fillGradient, null);
        assert.equal(shapeOf(model, 'c').fillGradient, null);
    });

    it('開いた線だけを選んでいても線形にでき、取り消しで戻る', () => {
        const line = new Line(0, 0, 10, 10, '#445566', 4, '#abcdef');
        line.id = 'l';
        const { model, history, editor } = setup([{ kind: 'shape', shape: line }], ['l']);
        assert.equal(editor.setFillType('linear'), true);
        assert.equal(shapeOf(model, 'l').fillGradient.type, 'linear');
        history.undo();
        assert.equal(shapeOf(model, 'l').fillGradient, null);
    });

    it('選んでいないときは今の塗りだけが変わり、図形・履歴は変わらない（単色→線形→円形→単色）', () => {
        const { model, history, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], []);
        const fill = model.getNewShapeStyle().fillColor;
        assert.equal(editor.setFillType('linear'), true);
        assert.deepEqual(model.getNewShapeStyle().fillGradientTemplate, { type: 'linear', startColor: fill, endColor: `${fill}00` });
        assert.equal(model.getNewShapeStyle().fillColor, fill);
        assert.equal(editor.setFillType('radial'), true);
        assert.deepEqual(model.getNewShapeStyle().fillGradientTemplate, { type: 'radial', startColor: fill, endColor: `${fill}00` });
        assert.equal(editor.setFillType('solid'), true);
        assert.equal(model.getNewShapeStyle().fillGradientTemplate, null);
        assert.equal(model.getNewShapeStyle().fillColor, fill);
        assert.equal(shapeOf(model, 'a').fillGradient, null);
        assert.equal(history.canUndo(), false);
    });

    it('選んでいないとき、塗りOFFからでも種類を選ぶと塗りがONになる', () => {
        const { model, editor } = setup([], []);
        model.updateNewShapeStyle({ fillEnabled: false });
        assert.equal(editor.setFillType('linear'), true);
        assert.equal(model.getNewShapeStyle().fillEnabled, true);
        assert.equal(model.getNewShapeStyle().fillGradientTemplate.type, 'linear');
    });

    it('選んでいるとき、種類を変えた後に今の塗りが図形の種類と2色になる（単色にすると null）', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        editor.setFillType('linear');
        const template = model.getNewShapeStyle().fillGradientTemplate;
        assert.deepEqual(template, { type: 'linear', startColor: '#ff0000', endColor: '#ff000000' });
        assert.equal(model.getNewShapeStyle().fillColor, '#ff0000');
        editor.setFillType('solid');
        assert.equal(model.getNewShapeStyle().fillGradientTemplate, null);
    });

    it('選んでいるとき、混在なら一番手前のグラデーションの図形の値を覚える', () => {
        const { model, editor } = setup([
            { kind: 'shape', shape: makeGradientRect('a', 0, 100) },
            { kind: 'shape', shape: makeRect('b', '#00ff00', 200) }
        ], ['a', 'b']);
        editor.setFillType('radial');
        assert.equal(model.getNewShapeStyle().fillGradientTemplate.type, 'radial');
    });

    it('種類でない値は`false`', () => {
        const { editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        assert.equal(editor.setFillType('conic'), false);
    });

    it('複合パスの中の図形を選ぶと、一番下の図形へ複合パス全体の外枠で置く', () => {
        const { model, editor } = setup([
            { kind: 'group', id: 'g1', compound: true, children: [
                { kind: 'shape', shape: makeRect('a', '#ff0000', 0) },
                { kind: 'shape', shape: makeRect('b', '#00ff00', 200) }
            ] }
        ], ['b']);
        assert.equal(editor.setFillType('linear'), true);
        const base = shapeOf(model, 'a');
        assert.equal(base.fillGradient.type, 'linear');
        assert.deepEqual(base.fillGradient.origin, { x: 0, y: 20 });
        assert.deepEqual(base.fillGradient.unitX, { x: 300, y: 20 });
        assert.equal(shapeOf(model, 'b').fillGradient, null);
    });

    it('1回の取り消しで戻る', () => {
        const { model, history, editor } = setup([
            { kind: 'shape', shape: makeRect('a') },
            { kind: 'shape', shape: makeRect('b') }
        ], ['a', 'b']);
        const before = model.getShapes().map((s) => s.toJSON());
        editor.setFillType('radial');
        assert.equal(shapeOf(model, 'a').fillGradient.type, 'radial');
        assert.equal(shapeOf(model, 'b').fillGradient.type, 'radial');
        history.undo();
        assert.deepEqual(model.getShapes().map((s) => s.toJSON()), before);
    });
});

describe('ShapeStyleEditor 塗りのON/OFFとグラデーション', () => {
    it('グラデーションの図形をOFF→ONしてもグラデーションのまま', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        editor.setFillType('linear');
        const gradient = structuredClone(shapeOf(model, 'a').fillGradient);
        editor.setFillEnabled(false);
        assert.equal(shapeOf(model, 'a').fillColor, null);
        editor.setFillEnabled(true);
        assert.equal(typeof shapeOf(model, 'a').fillColor, 'string');
        assert.deepEqual(shapeOf(model, 'a').fillGradient, gradient);
    });
});

/**
 * 線形グラデーションを持つ矩形（x, 0）から（x+w, 40）を作る。
 * @param {string} id 代入するid
 * @param {number} x 左上のx
 * @param {number} w 幅
 * @param {string|null} [fill='#ff0000'] 塗りの色
 * @returns {Rect} 矩形
 */
function makeGradientRect(id, x, w, fill = '#ff0000') {
    const gradient = {
        type: 'linear',
        origin: { x, y: 20 },
        unitX: { x: x + w, y: 20 },
        unitY: { x, y: 120 },
        stops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#0000ff' }]
    };
    const rect = new Rect(x, 0, x + w, 40, '#112233', 3, fill, undefined, {}, gradient);
    rect.id = id;
    return rect;
}

describe('ShapeStyleEditor.resetColors・applyStyle のグラデーション', () => {
    it('resetColors：グラデーションの図形が単色の白になる', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeGradientRect('a', 0, 100) }], ['a']);
        assert.equal(editor.resetColors(), true);
        const rect = shapeOf(model, 'a');
        assert.equal(rect.fillGradient, null);
        assert.equal(rect.fillColor, '#ffffff');
        assert.equal(model.getNewShapeStyle().fillColor, '#ffffff');
    });

    it('applyStyle：グラデーションの手本を大きさの違う2つの図形へ当てると、2色が同じでそれぞれの外枠で置かれる', () => {
        const { model, history, editor } = setup([
            { kind: 'shape', shape: makeRect('a', '#00ff00', 0) },
            { kind: 'shape', shape: new Rect(0, 0, 40, 20, '#112233', 3, '#00ff00') }
        ], []);
        model.setSelection([model.getShapes()[0].id, model.getShapes()[1].id]);
        const sample = { fillColor: '#ff0000', fillGradient: makeGradientRect('s', 500, 10).fillGradient };
        assert.equal(editor.applyStyle(sample), true);
        const [wide, narrow] = model.getShapes();
        assert.equal(wide.fillGradient.type, 'linear');
        assert.deepEqual(wide.fillGradient.stops, sample.fillGradient.stops);
        assert.deepEqual(narrow.fillGradient.stops, sample.fillGradient.stops);
        assert.deepEqual(wide.fillGradient.origin, { x: 0, y: 20 });
        assert.deepEqual(wide.fillGradient.unitX, { x: 100, y: 20 });
        assert.deepEqual(narrow.fillGradient.origin, { x: 0, y: 10 });
        assert.deepEqual(narrow.fillGradient.unitX, { x: 40, y: 10 });
        assert.equal(wide.fillColor, '#ff0000');
        assert.equal(narrow.fillColor, '#ff0000');
        assert.equal(model.getNewShapeStyle().fillColor, '#ff0000');
        assert.equal(model.getNewShapeStyle().fillEnabled, true);
        history.undo();
        assert.equal(model.getShapes()[0].fillGradient, null);
        assert.equal(model.getShapes()[1].fillGradient, null);
    });

    it('applyStyle：単色の手本（fillGradient が null）で単色になる', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeGradientRect('a', 0, 100) }], ['a']);
        assert.equal(editor.applyStyle({ fillColor: '#00ff00', fillGradient: null }), true);
        assert.equal(shapeOf(model, 'a').fillGradient, null);
        assert.equal(shapeOf(model, 'a').fillColor, '#00ff00');
    });

    it('applyStyle：塗りOFFのグラデーションの手本では塗りOFF（グラデーションの値だけ置く）', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        const before = model.getNewShapeStyle();
        assert.equal(editor.applyStyle({ fillColor: null, fillGradient: makeGradientRect('s', 500, 10).fillGradient }), true);
        const rect = shapeOf(model, 'a');
        assert.equal(rect.fillColor, null);
        assert.equal(rect.fillGradient.type, 'linear');
        assert.equal(model.getNewShapeStyle().fillEnabled, false);
        assert.equal(model.getNewShapeStyle().fillColor, before.fillColor);
    });
});

describe('ShapeStyleEditor.applyStyle 今の塗りのグラデーション', () => {
    const sampleGradient = () => makeGradientRect('s', 500, 10).fillGradient;

    it('選んでいないとき：グラデーションの手本で今の塗りが種類と2色・fillColor が始まりの色になる', () => {
        const { model, history, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], []);
        assert.equal(editor.applyStyle({ fillColor: '#ff0000', fillGradient: sampleGradient() }), true);
        const style = model.getNewShapeStyle();
        assert.deepEqual(style.fillGradientTemplate, { type: 'linear', startColor: '#ff0000', endColor: '#0000ff' });
        assert.equal(style.fillColor, '#ff0000');
        assert.equal(style.fillEnabled, true);
        assert.equal(shapeOf(model, 'a').fillGradient, null);
        assert.equal(history.canUndo(), false);
    });

    it('選んでいるとき：図形と今の塗りの両方にグラデーションが付く', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
        assert.equal(editor.applyStyle({ fillColor: '#ff0000', fillGradient: sampleGradient() }), true);
        assert.equal(shapeOf(model, 'a').fillGradient.type, 'linear');
        assert.deepEqual(model.getNewShapeStyle().fillGradientTemplate, { type: 'linear', startColor: '#ff0000', endColor: '#0000ff' });
    });

    it('単色の手本では今の塗りのグラデーションが null になる', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], []);
        editor.applyStyle({ fillColor: '#ff0000', fillGradient: sampleGradient() });
        assert.equal(editor.applyStyle({ fillColor: '#00ff00', fillGradient: null }), true);
        assert.equal(model.getNewShapeStyle().fillGradientTemplate, null);
        assert.equal(model.getNewShapeStyle().fillColor, '#00ff00');
    });

    it('手本の塗りOFFでもグラデーションは覚え、fillEnabled は false', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeRect('a') }], []);
        const before = model.getNewShapeStyle();
        assert.equal(editor.applyStyle({ fillColor: null, fillGradient: sampleGradient() }), true);
        const style = model.getNewShapeStyle();
        assert.deepEqual(style.fillGradientTemplate, { type: 'linear', startColor: '#ff0000', endColor: '#0000ff' });
        assert.equal(style.fillEnabled, false);
        assert.equal(style.fillColor, before.fillColor);
    });

    it('fillGradient のキーを持たなければ今の塗りのグラデーションは変えない', () => {
        const { model, editor } = setup([], []);
        editor.applyStyle({ fillColor: '#ff0000', fillGradient: sampleGradient() });
        editor.applyStyle({ strokeWidth: 5 });
        assert.equal(model.getNewShapeStyle().fillGradientTemplate.type, 'linear');
    });

    it('resetColors で今の塗りのグラデーションが null に戻る', () => {
        const { model, editor } = setup([], []);
        editor.applyStyle({ fillColor: '#ff0000', fillGradient: sampleGradient() });
        assert.equal(editor.resetColors(), true);
        assert.equal(model.getNewShapeStyle().fillGradientTemplate, null);
        assert.equal(model.getNewShapeStyle().fillColor, '#ffffff');
    });
});

describe('ShapeStyleEditor グラデーションの色の開いた記録', () => {
    for (const [target, index, other, openedColor] of [['gradientStart', 0, 1, '#ff0000'], ['gradientEnd', 1, 0, '#0000ff']]) {
        const next = '#00ff00';
        const stopOf = (model, which) => shapeOf(model, 'a').fillGradient.stops[which].color;
        describe(target, () => {
            it('開くと色を返し、映すと対象の色だけが変わり、［OK］で1件・取り消しで戻り、今の塗りは図形の種類と2色を覚える', () => {
                const { model, history, editor } = setup([{ kind: 'shape', shape: makeGradientRect('a', 0, 100) }], ['a']);
                const newStyleBefore = structuredClone(model.getNewShapeStyle());
                const originalGradient = structuredClone(shapeOf(model, 'a').fillGradient);
                assert.equal(editor.beginColorEdit(target), openedColor);
                assert.equal(editor.previewColorEdit(next), true);
                const gradient = shapeOf(model, 'a').fillGradient;
                assert.equal(gradient.stops[index].color, next);
                assert.equal(gradient.stops[other].color, originalGradient.stops[other].color);
                assert.deepEqual(gradient.origin, originalGradient.origin);
                assert.deepEqual(gradient.unitX, originalGradient.unitX);
                assert.deepEqual(gradient.unitY, originalGradient.unitY);
                assert.equal(editor.previewColorEdit('#112233'), true);
                assert.equal(editor.commitColorEdit(next), true);
                assert.equal(stopOf(model, index), next);
                assert.equal(stopOf(model, other), originalGradient.stops[other].color);
                const template = model.getNewShapeStyle().fillGradientTemplate;
                assert.equal(template.type, originalGradient.type);
                assert.equal(index === 0 ? template.startColor : template.endColor, next);
                assert.equal(model.getNewShapeStyle().fillColor, stopOf(model, 0));
                assert.equal(history.undo(), true);
                assert.deepEqual(shapeOf(model, 'a').fillGradient, originalGradient);
                assert.equal(history.undo(), false);
            });

            it('［キャンセル］で元に戻り記録しない', () => {
                const { model, history, editor } = setup([{ kind: 'shape', shape: makeGradientRect('a', 0, 100) }], ['a']);
                const originalGradient = structuredClone(shapeOf(model, 'a').fillGradient);
                const newStyleBefore = structuredClone(model.getNewShapeStyle());
                editor.beginColorEdit(target);
                editor.previewColorEdit(next);
                assert.equal(editor.cancelColorEdit(), true);
                assert.deepEqual(shapeOf(model, 'a').fillGradient, originalGradient);
                assert.deepEqual(model.getNewShapeStyle(), newStyleBefore);
                assert.equal(history.undo(), false);
            });

            it('グラデーションの図形が無い・選んでいないとき（今の塗りが単色）は null で開けない', () => {
                const solid = setup([{ kind: 'shape', shape: makeRect('a') }], ['a']);
                assert.equal(solid.editor.beginColorEdit(target), null);
                const none = setup([{ kind: 'shape', shape: makeGradientRect('a', 0, 100) }], []);
                assert.equal(none.editor.beginColorEdit(target), null);
            });

            it('選んでいないとき：今の塗りが単色なら開けず、グラデーションなら開けて映すと今の塗りが変わり、［キャンセル］で戻り、［OK］で残る', () => {
                const { model, history, editor } = setup([], []);
                assert.equal(editor.beginColorEdit(target), null);
                editor.setFillType('linear');
                const before = structuredClone(model.getNewShapeStyle());
                const opened = editor.beginColorEdit(target);
                assert.equal(typeof opened, 'string');
                assert.equal(editor.previewColorEdit(next), true);
                const during = model.getNewShapeStyle();
                assert.equal(index === 0 ? during.fillGradientTemplate.startColor : during.fillGradientTemplate.endColor, next);
                assert.equal(during.fillColor, index === 0 ? next : before.fillColor);
                assert.equal(editor.cancelColorEdit(), true);
                assert.deepEqual(model.getNewShapeStyle(), before);
                editor.beginColorEdit(target);
                editor.previewColorEdit(next);
                assert.equal(editor.commitColorEdit(next), true);
                const after = model.getNewShapeStyle().fillGradientTemplate;
                assert.equal(index === 0 ? after.startColor : after.endColor, next);
                assert.equal(history.canUndo(), false);
            });

            it('選んでいるとき：映すと図形と今の塗りが変わり、［キャンセル］で両方戻る', () => {
                const { model, editor } = setup([{ kind: 'shape', shape: makeGradientRect('a', 0, 100) }], ['a']);
                const newStyleBefore = structuredClone(model.getNewShapeStyle());
                const originalGradient = structuredClone(shapeOf(model, 'a').fillGradient);
                editor.beginColorEdit(target);
                editor.previewColorEdit(next);
                const during = model.getNewShapeStyle().fillGradientTemplate;
                assert.equal(index === 0 ? during.startColor : during.endColor, next);
                editor.cancelColorEdit();
                assert.deepEqual(shapeOf(model, 'a').fillGradient, originalGradient);
                assert.deepEqual(model.getNewShapeStyle(), newStyleBefore);
            });

            it('色がそろわないときの［OK］（動かさない）で表示中の色にそろう', () => {
                const { model, history, editor } = setup([
                    { kind: 'shape', shape: makeGradientRect('a', 0, 100) },
                    { kind: 'shape', shape: makeGradientRect('b', 200, 100) }
                ], ['a', 'b']);
                const second = shapeOf(model, 'b');
                const changed = structuredClone(second.fillGradient);
                changed.stops[index].color = '#123456';
                model.updateShapeStyles([{ id: 'a', style: { fillGradient: shapeOf(model, 'a').fillGradient } }, { id: 'b', style: { fillGradient: changed } }]);
                const newStyleBefore = structuredClone(model.getNewShapeStyle());
                const opened = editor.beginColorEdit(target);
                assert.equal(opened, '#123456');
                assert.equal(editor.commitColorEdit(opened), true);
                assert.deepEqual(model.getNewShapeStyle(), newStyleBefore);
                assert.equal(shapeOf(model, 'a').fillGradient.stops[index].color, '#123456');
                assert.equal(shapeOf(model, 'b').fillGradient.stops[index].color, '#123456');
                assert.equal(history.undo(), true);
                assert.equal(shapeOf(model, 'a').fillGradient.stops[index].color, openedColor);
            });
        });
    }
});

describe('ShapeStyleEditor グラデーションのハンドル操作は今の塗りを変えない', () => {
    it('beginGradientDrag〜endGradientDrag', () => {
        const { model, editor } = setup([{ kind: 'shape', shape: makeGradientRect('a', 0, 100) }], ['a']);
        const before = structuredClone(model.getNewShapeStyle());
        assert.equal(editor.beginGradientDrag(), true);
        editor.previewGradientHandle('end', { x: 50, y: 50 });
        editor.endGradientDrag(false);
        assert.deepEqual(model.getNewShapeStyle(), before);
    });
});
