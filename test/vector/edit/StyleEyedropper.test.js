/**
 * 責務: StyleEyedropper（スポイトの待ち受けの状態・通知・取り込みの手順。線の位置の取り込みを含む）の振る舞いを検証する。
 * 偽物のmodel・applyStyleでの単体の確認と、実物のVectorModel・ShapeStyleEditor・SnapshotAdapter・HistoryManagerとの組み合わせを確かめる。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { StyleEyedropper } from '../../../js/vector/edit/StyleEyedropper.js';
import { ShapeStyleEditor } from '../../../js/vector/edit/ShapeStyleEditor.js';
import { sampleStyleFromShape } from '../../../js/vector/edit/StylePanelRules.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { SnapshotAdapter } from '../../../js/vector/edit/SnapshotAdapter.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

/**
 * idを直接代入した矩形を作る。
 * @param {string} id 代入するid
 * @param {string|null} stroke 線の色
 * @param {number} width 線の太さ
 * @param {string|null} fill 塗りの色
 * @returns {Rect} 矩形
 */
function makeRect(id, stroke, width, fill) {
    const rect = new Rect(0, 0, 10, 10, stroke, width, fill);
    rect.id = id;
    return rect;
}

/**
 * idを直接代入した直線（塗れない形）を作る。
 * @param {string} id 代入するid
 * @param {string|null} stroke 線の色
 * @param {number} width 線の太さ
 * @param {string|null} fill 保持している塗りの色
 * @returns {Line} 直線
 */
function makeLine(id, stroke, width, fill) {
    const line = new Line(0, 0, 10, 10, stroke, width, fill);
    line.id = id;
    return line;
}

/**
 * 偽物のmodel・applyStyleでStyleEyedropperを作る。
 * @param {Array<Object>} shapes 偽物のmodelが返す図形一式
 * @returns {{ eyedropper: StyleEyedropper, applied: Array<Object>, notified: { count: number } }} 組み合わせ
 */
function setupFake(shapes) {
    const applied = [];
    const notified = { count: 0 };
    const eyedropper = new StyleEyedropper({
        model: { getShapes: () => shapes, getEditableShapes: () => shapes },
        applyStyle: (style) => { applied.push(style); return true; }
    });
    eyedropper.onChange(() => { notified.count += 1; });
    return { eyedropper, applied, notified };
}

/**
 * 実物のVectorModel・ShapeStyleEditor・SnapshotAdapter・HistoryManager・StyleEyedropperを組み合わせる。
 * @param {Array<Object>} shapes 入れる図形（描画順。idは代入済み）
 * @param {Array<string>} selectedIds 選択するid
 * @returns {{ model: VectorModel, history: HistoryManager, eyedropper: StyleEyedropper }} 組み合わせた実物
 */
function setupReal(shapes, selectedIds) {
    const model = new VectorModel();
    model.replaceAllShapes(shapes);
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => true });
    const history = new HistoryManager({
        capture: () => adapter.capture(),
        restore: (snapshot) => adapter.restore(snapshot)
    });
    const editor = new ShapeStyleEditor({
        model,
        editRecorder: history,
        measureGeometryBounds: (items) => SpriteSerializer.computeShapesGeometryBounds(items)
    });
    const eyedropper = new StyleEyedropper({
        model,
        applyStyle: (style) => editor.applyStyle(style),
        getCompoundPaths: () => model.getCompoundPaths()
    });
    model.setSelection(selectedIds);
    return { model, history, eyedropper };
}

/**
 * undoできる回数を、undo()を繰り返して数える（履歴は破壊される）。
 * @param {HistoryManager} history 履歴
 * @returns {number} 件数
 */
function countUndo(history) {
    let count = 0;
    while (history.canUndo()) {
        history.undo();
        count += 1;
    }
    return count;
}

test('コンストラクタ: applyStyleが関数でなければErrorをthrowする', () => {
    assert.throws(() => new StyleEyedropper({ model: { getShapes: () => [], getEditableShapes: () => [] } }), Error);
    assert.throws(() => new StyleEyedropper({ model: { getShapes: () => [], getEditableShapes: () => [] }, applyStyle: 1 }), Error);
});

test('初期状態は待ち受けでない', () => {
    const { eyedropper, notified } = setupFake([]);
    assert.equal(eyedropper.isPicking(), false);
    assert.equal(notified.count, 0);
});

test('start: 待ち受けになり通知1回でtrue。待ち受け中のstartは通知なしでfalse', () => {
    const { eyedropper, notified } = setupFake([]);
    assert.equal(eyedropper.start(), true);
    assert.equal(eyedropper.isPicking(), true);
    assert.equal(notified.count, 1);
    assert.equal(eyedropper.start(), false);
    assert.equal(eyedropper.isPicking(), true);
    assert.equal(notified.count, 1);
});

test('stop: 待ち受けをやめ通知1回でtrue。待ち受けでないstopは通知なしでfalse', () => {
    const { eyedropper, notified } = setupFake([]);
    assert.equal(eyedropper.stop(), false);
    assert.equal(notified.count, 0);
    eyedropper.start();
    assert.equal(eyedropper.stop(), true);
    assert.equal(eyedropper.isPicking(), false);
    assert.equal(notified.count, 2);
});

test('pickFrom: 待ち受けでなければapplyStyleを呼ばずfalse', () => {
    const { eyedropper, applied, notified } = setupFake([makeRect('a', '#111111', 2, '#222222')]);
    assert.equal(eyedropper.pickFrom('a'), false);
    assert.equal(applied.length, 0);
    assert.equal(notified.count, 0);
});

test('pickFrom: 存在しないidは例外にならずfalse。待ち受けは続き通知もしない', () => {
    const { eyedropper, applied, notified } = setupFake([makeRect('a', '#111111', 2, '#222222')]);
    eyedropper.start();
    assert.equal(eyedropper.pickFrom('zzz'), false);
    assert.equal(eyedropper.isPicking(), true);
    assert.equal(applied.length, 0);
    assert.equal(notified.count, 1);
});

test('pickFrom: 存在するidはsampleStyleFromShapeの結果でapplyStyleを1回呼び、待ち受けが解け、通知1回でtrue', () => {
    const rect = makeRect('a', '#111111', 2.5, '#222222');
    const { eyedropper, applied, notified } = setupFake([rect]);
    eyedropper.start();
    assert.equal(eyedropper.pickFrom('a'), true);
    assert.equal(applied.length, 1);
    assert.deepEqual(applied[0], sampleStyleFromShape(rect));
    assert.equal(eyedropper.isPicking(), false);
    assert.equal(notified.count, 2);
});

test('cancelPicking: 待ち受け中はtrueでfallbackを呼ばず待ち受けをやめる', () => {
    const { eyedropper } = setupFake([]);
    eyedropper.start();
    let called = 0;
    assert.equal(eyedropper.cancelPicking(() => { called += 1; return false; }), true);
    assert.equal(called, 0);
    assert.equal(eyedropper.isPicking(), false);
});

test('cancelPicking: 待ち受けでなければfallbackを呼びその戻り値を返す', () => {
    const { eyedropper } = setupFake([]);
    let called = 0;
    assert.equal(eyedropper.cancelPicking(() => { called += 1; return true; }), true);
    assert.equal(eyedropper.cancelPicking(() => { called += 1; return false; }), false);
    assert.equal(called, 2);
});

test('onChange: 関数以外を渡しても例外にならず、通知にも影響しない', () => {
    const { eyedropper, notified } = setupFake([]);
    assert.doesNotThrow(() => eyedropper.onChange(null));
    assert.doesNotThrow(() => eyedropper.onChange('x'));
    eyedropper.start();
    assert.equal(notified.count, 1);
});

test('実物: 選択ありで取り込むと選択中の図形と直前に使った値が変わり、待ち受けが解け、履歴1件でundoで戻る', () => {
    const { model, history, eyedropper } = setupReal([
        makeRect('a', '#111111', 2, null),
        makeRect('b', '#aa0000', 7, '#00bb00'),
        makeRect('c', '#333333', 1, null)
    ], ['a', 'c']);
    eyedropper.start();
    assert.equal(eyedropper.pickFrom('b'), true);
    assert.equal(eyedropper.isPicking(), false);
    for (const id of ['a', 'c']) {
        const shape = model.getShapes().find((s) => s.id === id);
        assert.equal(shape.strokeColor, '#aa0000');
        assert.equal(shape.strokeWidth, 7);
        assert.equal(shape.fillColor, '#00bb00');
    }
    const style = model.getNewShapeStyle();
    assert.equal(style.strokeColor, '#aa0000');
    assert.equal(style.strokeWidth, 7);
    assert.equal(style.fillEnabled, true);
    assert.equal(style.fillColor, '#00bb00');
    assert.equal(countUndo(history), 1);
    assert.equal(model.getShapes().find((s) => s.id === 'a').strokeColor, '#111111');
});

test('実物: 選択なしで取り込むと直前に使った値だけが変わり、図形・履歴は変わらない', () => {
    const { model, history, eyedropper } = setupReal([
        makeRect('a', '#111111', 2, null),
        makeRect('b', '#aa0000', 7, '#00bb00')
    ], []);
    eyedropper.start();
    assert.equal(eyedropper.pickFrom('b'), true);
    assert.equal(model.getShapes().find((s) => s.id === 'a').strokeColor, '#111111');
    assert.equal(model.getNewShapeStyle().strokeColor, '#aa0000');
    assert.equal(model.getNewShapeStyle().strokeWidth, 7);
    assert.equal(history.canUndo(), false);
});

test('実物: 開いた線を手本にすると塗りも写る', () => {
    const { model, eyedropper } = setupReal([
        makeRect('a', '#111111', 2, '#222222'),
        makeLine('l', '#00aa00', 9, '#abcdef')
    ], ['a']);
    eyedropper.start();
    assert.equal(eyedropper.pickFrom('l'), true);
    const rect = model.getShapes().find((s) => s.id === 'a');
    assert.equal(rect.strokeColor, '#00aa00');
    assert.equal(rect.strokeWidth, 9);
    assert.equal(rect.fillColor, '#abcdef');
    const after = model.getNewShapeStyle();
    assert.equal(after.fillEnabled, true);
    assert.equal(after.fillColor, '#abcdef');
});

test('実物: 半透明（#rrggbbaa）の線・塗りの手本を取り込むと、選択中の図形と直前に使った値にアルファを含めてそのまま入る', () => {
    const { model, eyedropper } = setupReal([
        makeRect('a', '#111111', 2, '#222222'),
        makeRect('b', '#aa000080', 5, '#00bb0040')
    ], ['a']);
    eyedropper.start();
    assert.equal(eyedropper.pickFrom('b'), true);
    const rect = model.getShapes().find((s) => s.id === 'a');
    assert.equal(rect.strokeColor, '#aa000080');
    assert.equal(rect.fillColor, '#00bb0040');
    const style = model.getNewShapeStyle();
    assert.equal(style.strokeColor, '#aa000080');
    assert.equal(style.fillColor, '#00bb0040');
});

test('実物: 閉じた図形の手本の線の位置は、選んでいる閉じた図形と直前に使った値へ当たり、開いた線は変わらない', () => {
    const src = new Rect(0, 0, 10, 10, '#aa0000', 7, null, 'outside');
    src.id = 'src';
    const { model, history, eyedropper } = setupReal([makeRect('a', '#111111', 2, null), makeLine('l', '#222222', 3, null), src], ['a', 'l']);
    eyedropper.start();
    assert.equal(eyedropper.pickFrom('src'), true);
    assert.equal(model.getShapes().find((s) => s.id === 'a').strokePosition, 'outside');
    assert.equal(model.getShapes().find((s) => s.id === 'l').strokePosition, null);
    assert.equal(model.getNewShapeStyle().strokePosition, 'outside');
    assert.equal(countUndo(history), 1);
    assert.equal(model.getShapes().find((s) => s.id === 'a').strokePosition, 'center');
});

test('実物: 開いた線の手本では線の位置が変わらない', () => {
    const target = new Rect(0, 0, 10, 10, '#111111', 2, null, 'outside');
    target.id = 'a';
    const { model, eyedropper } = setupReal([target, makeLine('l', '#00aa00', 9, null)], ['a']);
    eyedropper.start();
    assert.equal(eyedropper.pickFrom('l'), true);
    assert.equal(model.getShapes().find((s) => s.id === 'a').strokePosition, 'outside');
    assert.equal(model.getNewShapeStyle().strokePosition, 'inside');
});

test('実物: 四角の手本の端・角は、選んでいる直線と直前に使った値の両方へ当たる（効かない手本の値も取り込む）', () => {
    const src = new Rect(0, 0, 10, 10, '#aa0000', 7, null, undefined, { strokeCap: 'round', strokeJoin: 'bevel' });
    src.id = 'src';
    const { model, history, eyedropper } = setupReal([makeLine('l', '#222222', 3, null), src], ['l']);
    eyedropper.start();
    assert.equal(eyedropper.pickFrom('src'), true);
    const line = model.getShapes().find((s) => s.id === 'l');
    assert.deepEqual([line.strokeCap, line.strokeJoin], ['round', 'bevel']);
    assert.equal(model.getNewShapeStyle().strokeCap, 'round');
    assert.equal(model.getNewShapeStyle().strokeJoin, 'bevel');
    assert.equal(countUndo(history), 1);
    const restored = model.getShapes().find((s) => s.id === 'l');
    assert.deepEqual([restored.strokeCap, restored.strokeJoin], ['butt', 'miter']);
});

test('実物: 直線の手本の端・角は、選んでいる四角に当たる', () => {
    const src = new Line(0, 0, 10, 10, '#00aa00', 9, null, { strokeCap: 'square', strokeJoin: 'round' });
    src.id = 'src';
    const { model, eyedropper } = setupReal([makeRect('a', '#111111', 2, null), src], ['a']);
    eyedropper.start();
    assert.equal(eyedropper.pickFrom('src'), true);
    const rect = model.getShapes().find((s) => s.id === 'a');
    assert.deepEqual([rect.strokeCap, rect.strokeJoin], ['square', 'round']);
    assert.equal(model.getNewShapeStyle().strokeCap, 'square');
});

/**
 * 線形グラデーションを持つ矩形（x, 0）から（x+w, 20）を作る（始まり`#ff0000`・終わり`#0000ff`）。
 * @param {string} id 代入するid
 * @param {number} x 左上のx
 * @param {number} w 幅
 * @returns {Rect} 矩形
 */
function makeGradientRect(id, x, w) {
    const gradient = {
        type: 'linear',
        origin: { x, y: 10 },
        unitX: { x: x + w, y: 10 },
        unitY: { x, y: 110 },
        stops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#0000ff' }]
    };
    const rect = new Rect(x, 0, x + w, 20, '#112233', 2, '#ff0000', undefined, {}, gradient);
    rect.id = id;
    return rect;
}

test('実物: グラデーションの図形を手本にすると、選んでいる図形へ種類と2色が当たりそれぞれの外枠で置き直される', () => {
    const { model, history, eyedropper } = setupReal([
        makeGradientRect('src', 500, 50),
        makeRect('a', '#111111', 2, '#222222')
    ], ['a']);
    eyedropper.start();
    assert.equal(eyedropper.pickFrom('src'), true);
    const rect = model.getShapes().find((s) => s.id === 'a');
    assert.equal(rect.fillGradient.type, 'linear');
    assert.deepEqual(rect.fillGradient.stops, [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#0000ff' }]);
    assert.deepEqual(rect.fillGradient.origin, { x: 0, y: 5 });
    assert.deepEqual(rect.fillGradient.unitX, { x: 10, y: 5 });
    assert.equal(rect.fillColor, '#ff0000');
    assert.equal(model.getNewShapeStyle().fillColor, '#ff0000');
    assert.equal(model.getNewShapeStyle().fillEnabled, true);
    assert.equal(countUndo(history), 1);
    assert.equal(model.getShapes().find((s) => s.id === 'a').fillGradient, null);
});

test('実物: 単色の手本を取り込むと、選んでいるグラデーションの図形が単色になる', () => {
    const { model, eyedropper } = setupReal([
        makeGradientRect('g', 0, 50),
        makeRect('src', '#aa0000', 7, '#00bb00')
    ], ['g']);
    eyedropper.start();
    assert.equal(eyedropper.pickFrom('src'), true);
    const rect = model.getShapes().find((s) => s.id === 'g');
    assert.equal(rect.fillGradient, null);
    assert.equal(rect.fillColor, '#00bb00');
});

test('実物: グラデーションの一番下の図形を持つ複合パスの中の図形を手本にすると、グラデーションの種類と2色が当たる', () => {
    const bottom = makeGradientRect('c1', 500, 50);
    const top = makeRect('c2', '#112233', 2, '#ff0000');
    const target = makeRect('a', '#111111', 2, '#222222');
    const { model, eyedropper } = setupReal([
        { kind: 'group', id: 'g1', compound: true, children: [{ kind: 'shape', shape: bottom }, { kind: 'shape', shape: top }] },
        { kind: 'shape', shape: target }
    ], ['a']);
    eyedropper.start();
    assert.equal(eyedropper.pickFrom('c2'), true);
    const rect = model.getShapes().find((s) => s.id === 'a');
    assert.equal(rect.fillGradient.type, 'linear');
    assert.deepEqual(rect.fillGradient.stops, [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#0000ff' }]);
    assert.deepEqual(rect.fillGradient.origin, { x: 0, y: 5 });
});

test('実物: グラデーションの図形を手本に取り込むと、選んでいないときも今の塗りがその種類と2色になる', () => {
    const { model, history, eyedropper } = setupReal([
        makeGradientRect('src', 500, 50),
        makeRect('a', '#111111', 2, '#222222')
    ], []);
    eyedropper.start();
    assert.equal(eyedropper.pickFrom('src'), true);
    const style = model.getNewShapeStyle();
    assert.deepEqual(style.fillGradientTemplate, { type: 'linear', startColor: '#ff0000', endColor: '#0000ff' });
    assert.equal(style.fillColor, '#ff0000');
    assert.equal(model.getShapes().find((s) => s.id === 'a').fillGradient, null);
    assert.equal(history.canUndo(), false);
});

test('実物: 一番下がグラデーションの複合パスの中の図形を手本にすると、今の塗りがグラデーションになる。単色の手本で null に戻る', () => {
    const bottom = makeGradientRect('c1', 500, 50);
    const top = makeRect('c2', '#112233', 2, '#ff0000');
    const { model, eyedropper } = setupReal([
        { kind: 'group', id: 'g1', compound: true, children: [{ kind: 'shape', shape: bottom }, { kind: 'shape', shape: top }] },
        { kind: 'shape', shape: makeRect('plain', '#111111', 2, '#00bb00') }
    ], []);
    eyedropper.start();
    assert.equal(eyedropper.pickFrom('c2'), true);
    assert.equal(model.getNewShapeStyle().fillGradientTemplate.type, 'linear');
    eyedropper.start();
    assert.equal(eyedropper.pickFrom('plain'), true);
    assert.equal(model.getNewShapeStyle().fillGradientTemplate, null);
});
