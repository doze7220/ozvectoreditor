/**
 * 責務: ShapeStyleEditor（オプションバーでの変更とスタイルをまとめて当てる入口`applyStyle`・`resetColors`の反映・履歴の単位・カラーピッカーの開いた記録・直前に使った値の更新）と線の位置の変更（`setStrokePosition`・`applyStyle`の線の位置・`D`で変わらないこと）の振る舞いを検証する。
 * 実物のVectorModel・SnapshotAdapter・HistoryManagerと組み合わせ、表示の同期をmodel.onChangeでmain.jsと同じ呼び方にして確かめる。
 * ケース名の「パネル」は識別子のPanel（StylePanelRules）と同じ意味でオプションバーを指す。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { ShapeStyleEditor } from '../../js/edit/ShapeStyleEditor.js';
import { VectorModel } from '../../js/core/VectorModel.js';
import { HistoryManager } from '../../js/core/HistoryManager.js';
import { SnapshotAdapter } from '../../js/edit/SnapshotAdapter.js';
import { Line } from '../../js/shapes/Line.js';
import { Rect } from '../../js/shapes/Rect.js';
import { Ellipse } from '../../js/shapes/Ellipse.js';

/**
 * idを直接代入した矩形を作る。
 * @param {string} id 代入するid
 * @param {string|null} [stroke='#112233'] 線の色
 * @param {number} [width=3] 線の太さ
 * @param {string|null} [fill=null] 塗りの色
 * @returns {Rect} 矩形
 */
function makeRect(id, stroke = '#112233', width = 3, fill = null) {
    const rect = new Rect(0, 0, 10, 10, stroke, width, fill);
    rect.id = id;
    return rect;
}

/**
 * idを直接代入した直線を作る（塗れない形）。
 * @param {string} id 代入するid
 * @param {string|null} [stroke='#445566'] 線の色
 * @param {number} [width=4] 線の太さ
 * @param {string|null} [fill='#abcdef'] 保持している塗りの色
 * @returns {Line} 直線
 */
function makeLine(id, stroke = '#445566', width = 4, fill = '#abcdef') {
    const line = new Line(0, 0, 10, 10, stroke, width, fill);
    line.id = id;
    return line;
}

/**
 * 実物のVectorModel・SnapshotAdapter・HistoryManager・ShapeStyleEditorを組み合わせる。
 * @param {Array<Object>} shapes 入れる図形（描画順。idは代入済み）
 * @param {Array<string>} [selectedIds=[]] 選択するid
 * @returns {{ model: VectorModel, history: HistoryManager, editor: ShapeStyleEditor }} 組み合わせた実物
 */
function setup(shapes, selectedIds = []) {
    const model = new VectorModel();
    model.replaceAllShapes(shapes);
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => true });
    const history = new HistoryManager({
        capture: () => adapter.capture(),
        restore: (snapshot) => adapter.restore(snapshot)
    });
    const editor = new ShapeStyleEditor({ model, editRecorder: history });
    model.onChange(() => editor.getPanelView());
    model.setSelection(selectedIds);
    return { model, history, editor };
}

/**
 * モデルの図形一式を図形データ（toJSON）の配列で返す。
 * @param {VectorModel} model モデル
 * @returns {Array<Object>} 図形データの配列（描画順）
 */
function dump(model) {
    return model.getShapes().map((s) => s.toJSON());
}

/**
 * カラーピッカーを開いてすぐ確定する（開いたときの色と同じ色なら「動かしていない」扱いになる）。
 * @param {ShapeStyleEditor} editor 対象のエディタ
 * @param {string} target 色の項目（`'stroke'`・`'fill'`）
 * @param {string} color 確定する色
 * @returns {boolean} `commitColorEdit`の結果（開けなければfalse）
 */
function commitColor(editor, target, color) {
    editor.beginColorEdit(target);
    return editor.commitColorEdit(color);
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

test('setStrokeEnabled(false): 選択中の全図形の線がnullになり、1件のUndo/Redoで往復する。直前に使った値は有無だけ変わる', () => {
    const { model, history, editor } = setup([makeRect('a'), makeLine('b'), makeRect('c')], ['a', 'b']);
    const before = dump(model);
    assert.equal(editor.setStrokeEnabled(false), true);
    const after = dump(model);
    assert.equal(after[0].strokeColor, null);
    assert.equal(after[1].strokeColor, null);
    assert.equal(after[2].strokeColor, '#112233');
    assert.deepEqual(model.getNewShapeStyle(), { strokeEnabled: false, strokeColor: '#000000', strokeWidth: 2, strokePosition: 'inside', strokeCap: 'butt', strokeJoin: 'miter', fillEnabled: false, fillColor: '#ffffff' });
    history.undo();
    assert.deepEqual(dump(model), before);
    history.redo();
    assert.deepEqual(dump(model), after);
    assert.equal(countUndo(history), 1);
});

test('setStrokeEnabled(true): 表示中の線の色が入り、直前に使った値の色は変わらない。赤に戻る', () => {
    const { model, editor } = setup([makeRect('a', '#ff0000')], ['a']);
    editor.getPanelView();
    editor.setStrokeEnabled(false);
    assert.equal(model.getShapes()[0].strokeColor, null);
    editor.setStrokeEnabled(true);
    assert.equal(model.getShapes()[0].strokeColor, '#ff0000');
    assert.equal(model.getNewShapeStyle().strokeColor, '#000000');
    assert.equal(model.getNewShapeStyle().strokeEnabled, true);
});

test('setFillEnabled: 塗れる形だけに反映し、塗れない形のfillColorは保持する。直前に使った値は有無だけ', () => {
    const { model, editor } = setup([makeRect('a'), makeLine('b')], ['a', 'b']);
    assert.equal(editor.setFillEnabled(true), true);
    const shapes = dump(model);
    assert.equal(shapes[0].fillColor, '#ffffff');
    assert.equal(shapes[1].fillColor, '#abcdef');
    assert.equal(model.getNewShapeStyle().fillEnabled, true);
    assert.equal(model.getNewShapeStyle().fillColor, '#ffffff');
    assert.equal(editor.setFillEnabled(false), true);
    assert.equal(model.getShapes()[0].fillColor, null);
    assert.equal(model.getShapes()[1].fillColor, '#abcdef');
    assert.equal(model.getNewShapeStyle().fillEnabled, false);
});

test('setFillEnabled: 塗れない形だけの選択ではfalse。図形・履歴・直前に使った値を変えない', () => {
    const { model, history, editor } = setup([makeLine('b')], ['b']);
    const before = dump(model);
    const style = model.getNewShapeStyle();
    assert.equal(editor.setFillEnabled(true), false);
    assert.deepEqual(dump(model), before);
    assert.deepEqual(model.getNewShapeStyle(), style);
    assert.equal(history.canUndo(), false);
});

test('setStrokeWidth: 線なしの図形を含む全図形へ反映し、直前に使った値はstrokeWidthだけ変わる。1件で戻る', () => {
    const { model, history, editor } = setup([makeRect('a', null, 3), makeRect('b', '#000000', 7)], ['a', 'b']);
    assert.equal(editor.setStrokeWidth('5'), true);
    assert.deepEqual(model.getShapes().map((s) => s.strokeWidth), [5, 5]);
    assert.equal(model.getShapes()[0].strokeColor, null);
    assert.deepEqual(model.getNewShapeStyle(), { strokeEnabled: true, strokeColor: '#000000', strokeWidth: 5, strokePosition: 'inside', strokeCap: 'butt', strokeJoin: 'miter', fillEnabled: false, fillColor: '#ffffff' });
    history.undo();
    assert.deepEqual(model.getShapes().map((s) => s.strokeWidth), [3, 7]);
    assert.equal(history.canUndo(), false);
});

test('setStrokeWidth: 不正な入力はfalse。図形・履歴・直前に使った値を変えない', () => {
    const { model, history, editor } = setup([makeRect('a')], ['a']);
    const before = dump(model);
    for (const text of ['', '0', '-1', '2.5', '101', 'abc', null]) {
        assert.equal(editor.setStrokeWidth(text), false, String(text));
    }
    assert.deepEqual(dump(model), before);
    assert.equal(model.getNewShapeStyle().strokeWidth, 2);
    assert.equal(history.canUndo(), false);
});

test('前後が同じ（同じ太さ・同じ色の選び直し）なら履歴に記録されない', () => {
    const { history, editor } = setup([makeRect('a', '#112233', 3)], ['a']);
    editor.setStrokeWidth('3');
    commitColor(editor, 'stroke', '#112233');
    assert.equal(history.canUndo(), false);
});

test('commitColor(stroke): 線なしの図形にも線が付き、色と有無が直前に使った値に入る。1件', () => {
    const { model, history, editor } = setup([makeRect('a', null)], ['a']);
    assert.equal(commitColor(editor, 'stroke', '#00ff00'), true);
    assert.equal(model.getShapes()[0].strokeColor, '#00ff00');
    assert.deepEqual(model.getNewShapeStyle(), { strokeEnabled: true, strokeColor: '#00ff00', strokeWidth: 2, strokePosition: 'inside', strokeCap: 'butt', strokeJoin: 'miter', fillEnabled: false, fillColor: '#ffffff' });
    assert.equal(countUndo(history), 1);
    assert.equal(model.getShapes()[0].strokeColor, null);
});

test('commitColor(fill): 塗れる形だけに塗りが付く。塗れる形が無ければfalse', () => {
    const both = setup([makeRect('a'), makeLine('b')], ['a', 'b']);
    assert.equal(commitColor(both.editor, 'fill', '#ff0000'), true);
    assert.equal(both.model.getShapes()[0].fillColor, '#ff0000');
    assert.equal(both.model.getShapes()[1].fillColor, '#abcdef');
    assert.deepEqual(both.model.getNewShapeStyle(), { strokeEnabled: true, strokeColor: '#000000', strokeWidth: 2, strokePosition: 'inside', strokeCap: 'butt', strokeJoin: 'miter', fillEnabled: true, fillColor: '#ff0000' });
    const lineOnly = setup([makeLine('b')], ['b']);
    assert.equal(commitColor(lineOnly.editor, 'fill', '#ff0000'), false);
    assert.equal(lineOnly.history.canUndo(), false);
    assert.equal(lineOnly.model.getNewShapeStyle().fillColor, '#ffffff');
});

test('開いている間に別の項目を開くと、先の項目が確定される（色を動かしていれば1件ずつで2件）', (t) => {
    const warn = t.mock.method(console, 'warn', () => {});
    const { model, history, editor } = setup([makeRect('a')], ['a']);
    editor.beginColorEdit('stroke');
    editor.previewColorEdit('#aa0000');
    editor.beginColorEdit('fill');
    editor.previewColorEdit('#00bb00');
    editor.commitColorEdit('#00bb00');
    assert.equal(model.getShapes()[0].strokeColor, '#aa0000');
    assert.equal(model.getShapes()[0].fillColor, '#00bb00');
    assert.equal(countUndo(history), 2);
    assert.equal(warn.mock.calls.length, 0);
});

test('開いている間に選択が変わっても、先の図形の分は確定され、後の図形の分は別の1件になる', (t) => {
    const warn = t.mock.method(console, 'warn', () => {});
    const { model, history, editor } = setup([makeRect('a', '#112233'), makeRect('b', '#112233')], ['a']);
    editor.beginColorEdit('stroke');
    editor.previewColorEdit('#aa0000');
    model.setSelection(['b']);
    editor.beginColorEdit('stroke');
    editor.previewColorEdit('#bb0000');
    editor.commitColorEdit('#bb0000');
    assert.equal(model.getShapes()[0].strokeColor, '#aa0000');
    assert.equal(model.getShapes()[1].strokeColor, '#bb0000');
    assert.equal(countUndo(history), 2);
    assert.equal(warn.mock.calls.length, 0);
});

test('開いている間に外部のbeginEdit/commitEdit（図形インスタンスはそのまま）が挟まっても、後の確定は1件として記録される。console.warnは出ない', (t) => {
    const warn = t.mock.method(console, 'warn', () => {});
    const { model, history, editor } = setup([makeRect('a', '#112233', 3)], ['a']);
    editor.beginColorEdit('stroke');
    editor.previewColorEdit('#aa0000');
    history.beginEdit();
    model.getShapes()[0].strokeWidth = 8;
    history.commitEdit();
    editor.commitColorEdit('#aa0000');
    assert.equal(model.getShapes()[0].strokeColor, '#aa0000');
    assert.equal(model.getShapes()[0].strokeWidth, 8);
    assert.equal(countUndo(history), 2);
    assert.equal(warn.mock.calls.length, 0);
});

test('開いている間にundoが起きても対が崩れない。console.warnは出ない', (t) => {
    const warn = t.mock.method(console, 'warn', () => {});
    const { model, history, editor } = setup([makeRect('a', '#112233', 3)], ['a']);
    editor.setStrokeWidth('8');
    editor.beginColorEdit('stroke');
    editor.previewColorEdit('#aa0000');
    history.undo();
    editor.commitColorEdit('#aa0000');
    assert.equal(model.getShapes()[0].strokeWidth, 3);
    assert.equal(model.getShapes()[0].strokeColor, '#112233');
    assert.equal(warn.mock.calls.length, 0);
});

test('選択なし：直前に使った値だけが変わり、図形・履歴は変わらない（setFillEnabledも受理）', () => {
    const { model, history, editor } = setup([makeRect('a'), makeLine('b')], []);
    const before = dump(model);
    assert.equal(editor.setStrokeEnabled(false), true);
    assert.equal(editor.setFillEnabled(true), true);
    assert.equal(editor.setStrokeWidth('6'), true);
    assert.equal(commitColor(editor, 'fill', '#123456'), true);
    editor.beginColorEdit('stroke');
    assert.equal(editor.previewColorEdit('#654321'), true);
    assert.deepEqual(dump(model), before);
    assert.equal(history.canUndo(), false);
    assert.deepEqual(model.getNewShapeStyle(), { strokeEnabled: true, strokeColor: '#654321', strokeWidth: 6, strokePosition: 'inside', strokeCap: 'butt', strokeJoin: 'miter', fillEnabled: true, fillColor: '#123456' });
});

test('直前に使った値：選択中にパネルで変えたとき、変えた項目だけが入る', () => {
    const { model, editor } = setup([makeRect('a', '#ff0000', 3, '#00ff00')], ['a']);
    const initial = model.getNewShapeStyle();
    editor.setStrokeEnabled(true);
    assert.deepEqual(model.getNewShapeStyle(), { ...initial, strokeEnabled: true });
    editor.setStrokeEnabled(false);
    assert.deepEqual(model.getNewShapeStyle(), { ...initial, strokeEnabled: false });
    editor.setFillEnabled(true);
    assert.deepEqual(model.getNewShapeStyle(), { ...initial, strokeEnabled: false, fillEnabled: true });
    editor.setStrokeWidth('9');
    assert.deepEqual(model.getNewShapeStyle(), { ...initial, strokeEnabled: false, fillEnabled: true, strokeWidth: 9 });
    commitColor(editor, 'stroke', '#0000ff');
    assert.deepEqual(model.getNewShapeStyle(), { strokeEnabled: true, strokeColor: '#0000ff', strokeWidth: 9, strokePosition: 'inside', strokeCap: 'butt', strokeJoin: 'miter', fillEnabled: true, fillColor: '#ffffff' });
    commitColor(editor, 'fill', '#ff00ff');
    assert.deepEqual(model.getNewShapeStyle(), { strokeEnabled: true, strokeColor: '#0000ff', strokeWidth: 9, strokePosition: 'inside', strokeCap: 'butt', strokeJoin: 'miter', fillEnabled: true, fillColor: '#ff00ff' });
});

test('直前に使った値：選ぶだけ・getPanelView()だけでは変わらない', () => {
    const shapes = [makeRect('a', '#ff0000', 9, '#00ff00'), makeEllipse('c')];
    const { model, editor } = setup(shapes, []);
    const initial = model.getNewShapeStyle();
    model.setSelection(['a']);
    editor.getPanelView();
    model.setSelection(['a', 'c']);
    editor.getPanelView();
    editor.getPanelView();
    assert.deepEqual(model.getNewShapeStyle(), initial);
    assert.equal(initial.strokeColor, '#000000');
    assert.equal(initial.strokeWidth, 2);
});

/**
 * idを直接代入した円を作る。
 * @param {string} id 代入するid
 * @returns {Ellipse} 円
 */
function makeEllipse(id) {
    const ellipse = new Ellipse(0, 0, 10, 10, 'circle', '#778899', 5, null);
    ellipse.id = id;
    return ellipse;
}

test('getPanelView: パネルが覚えている色を更新する。線なしにしても色の欄は直前の色のまま', () => {
    const { editor } = setup([makeRect('a', '#ff0000')], ['a']);
    assert.equal(editor.getPanelView().stroke.color, '#ff0000');
    editor.setStrokeEnabled(false);
    const view = editor.getPanelView();
    assert.equal(view.stroke.enabled, false);
    assert.equal(view.stroke.color, '#ff0000');
});

test('選択中の図形は描画順で扱われ、選択以外の図形は変わらない', () => {
    const { model, editor } = setup([makeRect('a', '#111111'), makeRect('b', '#222222'), makeRect('c', '#333333')], ['c', 'a']);
    commitColor(editor, 'stroke', '#abcdef');
    assert.deepEqual(model.getShapes().map((s) => s.strokeColor), ['#abcdef', '#222222', '#abcdef']);
});

test('toggleStrokeEnabled・toggleFillEnabled（選択なし）：直前に使った値の有無だけが切り替わり、図形・履歴は変わらない', () => {
    const { model, history, editor } = setup([makeRect('a'), makeLine('b')], []);
    const before = dump(model);
    assert.equal(model.getNewShapeStyle().strokeEnabled, true);
    assert.equal(editor.toggleStrokeEnabled(), true);
    assert.equal(model.getNewShapeStyle().strokeEnabled, false);
    assert.equal(editor.toggleStrokeEnabled(), true);
    assert.equal(model.getNewShapeStyle().strokeEnabled, true);
    assert.equal(model.getNewShapeStyle().fillEnabled, false);
    assert.equal(editor.toggleFillEnabled(), true);
    assert.equal(model.getNewShapeStyle().fillEnabled, true);
    assert.deepEqual(dump(model), before);
    assert.equal(history.canUndo(), false);
});

test('toggleStrokeEnabled（単一選択）：線がnullになり1件で戻る。もう一度で表示中の色が入る', () => {
    const { model, history, editor } = setup([makeRect('a', '#ff0000')], ['a']);
    assert.equal(editor.toggleStrokeEnabled(), true);
    assert.equal(model.getShapes()[0].strokeColor, null);
    assert.equal(editor.toggleStrokeEnabled(), true);
    assert.equal(model.getShapes()[0].strokeColor, '#ff0000');
    assert.equal(countUndo(history), 2);
    const second = setup([makeRect('a', '#ff0000')], ['a']);
    second.editor.toggleStrokeEnabled();
    assert.equal(second.history.canUndo(), true);
    second.history.undo();
    assert.equal(second.model.getShapes()[0].strokeColor, '#ff0000');
    assert.equal(second.history.canUndo(), false);
    second.history.redo();
    assert.equal(second.model.getShapes()[0].strokeColor, null);
});

test('toggleStrokeEnabled（複数選択・そろっている）：両方nullになり1件', () => {
    const { model, history, editor } = setup([makeRect('a', '#111111'), makeRect('b', '#222222')], ['a', 'b']);
    assert.equal(editor.toggleStrokeEnabled(), true);
    assert.deepEqual(model.getShapes().map((s) => s.strokeColor), [null, null]);
    assert.equal(countUndo(history), 1);
});

test('toggleStrokeEnabled（複数選択・そろっていない）：両方線ありになり、色は表示中の色。1件', () => {
    const { model, history, editor } = setup([makeRect('a', null), makeRect('b', '#0000ff')], ['a', 'b']);
    assert.equal(editor.getPanelView().stroke.enabled, null);
    assert.equal(editor.toggleStrokeEnabled(), true);
    assert.deepEqual(model.getShapes().map((s) => s.strokeColor), ['#0000ff', '#0000ff']);
    assert.equal(model.getNewShapeStyle().strokeEnabled, true);
    assert.equal(countUndo(history), 1);
});

test('toggleFillEnabled（塗れる形が無い選択）：false。図形・履歴・直前に使った値を変えない', () => {
    const { model, history, editor } = setup([makeLine('b')], ['b']);
    const before = dump(model);
    const style = model.getNewShapeStyle();
    assert.equal(editor.toggleFillEnabled(), false);
    assert.deepEqual(dump(model), before);
    assert.deepEqual(model.getNewShapeStyle(), style);
    assert.equal(history.canUndo(), false);
});

test('toggleFillEnabled（塗れる形と塗れない形が混ざった選択）(a)：塗りは塗れる形だけで決まり、OFFならONへ。塗れない形のfillColorは保持', () => {
    const { model, history, editor } = setup([makeRect('a', '#112233', 3, null), makeLine('b', '#445566', 4, '#abcdef')], ['a', 'b']);
    const shown = editor.getPanelView().fill;
    assert.equal(shown.enabled, false);
    assert.equal(editor.toggleFillEnabled(), true);
    const shapes = dump(model);
    assert.equal(shapes[0].fillColor, shown.color);
    assert.equal(shapes[1].fillColor, '#abcdef');
    assert.equal(countUndo(history), 1);
});

test('toggleFillEnabled（塗れる形と塗れない形が混ざった選択）(b)：ONと判定され、塗れる形がnullになる。塗れない形はnullのまま', () => {
    const { model, history, editor } = setup([makeRect('a', '#112233', 3, '#00ff00'), makeLine('b', '#445566', 4, null)], ['a', 'b']);
    assert.equal(editor.getPanelView().fill.enabled, true);
    assert.equal(editor.toggleFillEnabled(), true);
    const shapes = dump(model);
    assert.equal(shapes[0].fillColor, null);
    assert.equal(shapes[1].fillColor, null);
    assert.equal(countUndo(history), 1);
});

test('toggleStrokeEnabled：カラーピッカーを開いて色を動かしている間は先にその分が確定され、履歴は2件になる', (t) => {
    const warn = t.mock.method(console, 'warn', () => {});
    const { model, history, editor } = setup([makeRect('a', '#112233')], ['a']);
    editor.beginColorEdit('stroke');
    editor.previewColorEdit('#123456');
    assert.equal(editor.toggleStrokeEnabled(), true);
    assert.equal(model.getShapes()[0].strokeColor, null);
    history.undo();
    assert.equal(model.getShapes()[0].strokeColor, '#123456');
    history.undo();
    assert.equal(model.getShapes()[0].strokeColor, '#112233');
    assert.equal(history.canUndo(), false);
    assert.equal(warn.mock.calls.length, 0);
});

test('applyStyle: 線・塗り・太さの3項目を選択中の図形へ1件で当てる。塗れない形の塗りは変わらず、直前に使った値へも写る。undo/redoで往復する', () => {
    const { model, history, editor } = setup([makeRect('a'), makeLine('b'), makeRect('c')], ['a', 'b']);
    const before = dump(model);
    assert.equal(editor.applyStyle({ strokeColor: '#ff0000', fillColor: '#00ff00', strokeWidth: 9 }), true);
    const after = dump(model);
    assert.deepEqual([after[0].strokeColor, after[0].fillColor, after[0].strokeWidth], ['#ff0000', '#00ff00', 9]);
    assert.deepEqual([after[1].strokeColor, after[1].fillColor, after[1].strokeWidth], ['#ff0000', '#abcdef', 9]);
    assert.deepEqual(after[2], before[2]);
    assert.deepEqual(model.getNewShapeStyle(), { strokeEnabled: true, strokeColor: '#ff0000', strokeWidth: 9, strokePosition: 'inside', strokeCap: 'butt', strokeJoin: 'miter', fillEnabled: true, fillColor: '#00ff00' });
    history.undo();
    assert.deepEqual(dump(model), before);
    history.redo();
    assert.deepEqual(dump(model), after);
    assert.equal(countUndo(history), 1);
});

test('applyStyle: 1項目だけ当てると、ほかの項目は図形も直前に使った値も変わらない', () => {
    const { model, editor } = setup([makeRect('a', '#112233', 3, '#445566')], ['a']);
    assert.equal(editor.applyStyle({ strokeWidth: 6 }), true);
    assert.deepEqual([model.getShapes()[0].strokeColor, model.getShapes()[0].fillColor, model.getShapes()[0].strokeWidth], ['#112233', '#445566', 6]);
    assert.deepEqual(model.getNewShapeStyle(), { strokeEnabled: true, strokeColor: '#000000', strokeWidth: 6, strokePosition: 'inside', strokeCap: 'butt', strokeJoin: 'miter', fillEnabled: false, fillColor: '#ffffff' });
    assert.equal(editor.applyStyle({ fillColor: '#abcdef' }), true);
    assert.equal(model.getShapes()[0].fillColor, '#abcdef');
    assert.equal(model.getShapes()[0].strokeColor, '#112233');
    assert.equal(model.getNewShapeStyle().strokeWidth, 6);
    assert.equal(model.getNewShapeStyle().strokeColor, '#000000');
});

test('applyStyle: nullは線なし・塗りなし。直前に使った値は有無がfalseで色は保たれる', () => {
    const { model, editor } = setup([makeRect('a', '#112233', 3, '#445566')], ['a']);
    assert.equal(editor.applyStyle({ strokeColor: null, fillColor: null }), true);
    assert.equal(model.getShapes()[0].strokeColor, null);
    assert.equal(model.getShapes()[0].fillColor, null);
    assert.deepEqual(model.getNewShapeStyle(), { strokeEnabled: false, strokeColor: '#000000', strokeWidth: 2, strokePosition: 'inside', strokeCap: 'butt', strokeJoin: 'miter', fillEnabled: false, fillColor: '#ffffff' });
});

test('applyStyle: 塗れない形だけの選択に塗りを当てても図形・履歴は変わらず、直前に使った値の塗りは更新される', () => {
    const { model, history, editor } = setup([makeLine('b')], ['b']);
    const before = dump(model);
    assert.equal(editor.applyStyle({ fillColor: '#123456' }), true);
    assert.deepEqual(dump(model), before);
    assert.equal(history.canUndo(), false);
    assert.equal(model.getNewShapeStyle().fillEnabled, true);
    assert.equal(model.getNewShapeStyle().fillColor, '#123456');
});

test('applyStyle: 選択なしでは直前に使った値だけが変わり、図形・履歴は変わらない', () => {
    const { model, history, editor } = setup([makeRect('a')], []);
    const before = dump(model);
    assert.equal(editor.applyStyle({ strokeColor: '#ff0000', strokeWidth: 4 }), true);
    assert.deepEqual(dump(model), before);
    assert.equal(history.canUndo(), false);
    assert.deepEqual(model.getNewShapeStyle(), { strokeEnabled: true, strokeColor: '#ff0000', strokeWidth: 4, strokePosition: 'inside', strokeCap: 'butt', strokeJoin: 'miter', fillEnabled: false, fillColor: '#ffffff' });
});

test('applyStyle: 前後が同じ値なら履歴に記録されない', () => {
    const { history, editor } = setup([makeRect('a', '#112233', 3, '#445566')], ['a']);
    assert.equal(editor.applyStyle({ strokeColor: '#112233', fillColor: '#445566', strokeWidth: 3 }), true);
    assert.equal(history.canUndo(), false);
});

test('applyStyle: 3項目のどれも持たない引数はfalseで、図形・履歴・直前に使った値を変えない', () => {
    const { model, history, editor } = setup([makeRect('a')], ['a']);
    const before = dump(model);
    const style = model.getNewShapeStyle();
    assert.equal(editor.applyStyle({}), false);
    assert.equal(editor.applyStyle({ other: 1 }), false);
    assert.deepEqual(dump(model), before);
    assert.deepEqual(model.getNewShapeStyle(), style);
    assert.equal(history.canUndo(), false);
});

test('applyStyle: カラーピッカーの開いた記録が先に確定され、履歴は2件になる。console.warnは出ない', (t) => {
    const warn = t.mock.method(console, 'warn', () => {});
    const { model, history, editor } = setup([makeRect('a', '#112233')], ['a']);
    editor.beginColorEdit('stroke');
    editor.previewColorEdit('#123456');
    assert.equal(editor.applyStyle({ strokeColor: '#abcdef' }), true);
    assert.equal(model.getShapes()[0].strokeColor, '#abcdef');
    history.undo();
    assert.equal(model.getShapes()[0].strokeColor, '#123456');
    history.undo();
    assert.equal(model.getShapes()[0].strokeColor, '#112233');
    assert.equal(history.canUndo(), false);
    assert.equal(warn.mock.calls.length, 0);
});

test('resetColors: 選択中の線が黒・塗れる形の塗りが白になり、太さは不変。直前に使った値は線あり黒・塗りあり白で1件のundoで戻る', () => {
    const { model, history, editor } = setup([makeRect('a', '#ff0000', 7, '#00ff00'), makeLine('b', '#445566', 5, '#abcdef')], ['a', 'b']);
    const before = dump(model);
    assert.equal(editor.resetColors(), true);
    const after = dump(model);
    assert.deepEqual([after[0].strokeColor, after[0].fillColor, after[0].strokeWidth], ['#000000', '#ffffff', 7]);
    assert.deepEqual([after[1].strokeColor, after[1].fillColor, after[1].strokeWidth], ['#000000', '#abcdef', 5]);
    assert.deepEqual(model.getNewShapeStyle(), { strokeEnabled: true, strokeColor: '#000000', strokeWidth: 2, strokePosition: 'inside', strokeCap: 'butt', strokeJoin: 'miter', fillEnabled: true, fillColor: '#ffffff' });
    history.undo();
    assert.deepEqual(dump(model), before);
    assert.equal(history.canUndo(), false);
});

test('resetColors: 塗れる形が無い選択でも、直前に使った値の塗りは塗りあり白になる', () => {
    const { model, editor } = setup([makeLine('b', '#445566', 5, '#abcdef')], ['b']);
    assert.equal(editor.resetColors(), true);
    assert.equal(model.getShapes()[0].strokeColor, '#000000');
    assert.equal(model.getShapes()[0].fillColor, '#abcdef');
    assert.equal(model.getNewShapeStyle().fillEnabled, true);
    assert.equal(model.getNewShapeStyle().fillColor, '#ffffff');
});

test('resetColors: 選択なしでは直前に使った値だけが変わり、図形・履歴は変わらない', () => {
    const { model, history, editor } = setup([makeRect('a', '#ff0000', 7, '#00ff00')], []);
    editor.setStrokeWidth('6');
    const before = dump(model);
    assert.equal(editor.resetColors(), true);
    assert.deepEqual(dump(model), before);
    assert.equal(history.canUndo(), false);
    assert.deepEqual(model.getNewShapeStyle(), { strokeEnabled: true, strokeColor: '#000000', strokeWidth: 6, strokePosition: 'inside', strokeCap: 'butt', strokeJoin: 'miter', fillEnabled: true, fillColor: '#ffffff' });
});

// ---- カラーピッカーの開いた記録（beginColorEdit / previewColorEdit / commitColorEdit / cancelColorEdit） ----

test('beginColorEdit: 表に無い項目はnull。色の欄に出ている色（半透明も）を返す', () => {
    const { editor } = setup([makeRect('a', '#11223380')], ['a']);
    assert.equal(editor.beginColorEdit('width'), null);
    assert.equal(editor.beginColorEdit('stroke'), '#11223380');
});

test('beginColorEdit: 塗れる形が無い選択の塗りはnullで何も変えない', () => {
    const { model, history, editor } = setup([makeLine('l')], ['l']);
    const before = dump(model);
    assert.equal(editor.beginColorEdit('fill'), null);
    assert.equal(editor.previewColorEdit('#ff0000'), false);
    assert.deepEqual(dump(model), before);
    assert.equal(history.canUndo(), false);
});

test('開いた記録: 何度映しても履歴は開かず、確定で1件。取り消し1回で開く前、やり直しで確定の色', (t) => {
    const warn = t.mock.method(console, 'warn', () => {});
    const { model, history, editor } = setup([makeRect('a', '#112233')], ['a']);
    editor.beginColorEdit('stroke');
    assert.equal(editor.previewColorEdit('#ff0000'), true);
    assert.equal(model.getShapes()[0].strokeColor, '#ff0000');
    assert.equal(editor.previewColorEdit('#00ff00'), true);
    assert.equal(model.getShapes()[0].strokeColor, '#00ff00');
    assert.equal(history.canUndo(), false);
    assert.equal(editor.commitColorEdit('#0000ff'), true);
    assert.equal(model.getShapes()[0].strokeColor, '#0000ff');
    history.undo();
    assert.equal(model.getShapes()[0].strokeColor, '#112233');
    assert.equal(history.canUndo(), false);
    history.redo();
    assert.equal(model.getShapes()[0].strokeColor, '#0000ff');
    assert.equal(warn.mock.calls.length, 0);
});

test('cancelColorEdit: 色・あり/なし・直前に使った値・覚えている色が開く前に戻り、履歴に記録されない', () => {
    const { model, history, editor } = setup([makeRect('a', null)], ['a']);
    const beforeNew = model.getNewShapeStyle();
    const beforeView = editor.getPanelView().stroke;
    editor.beginColorEdit('stroke');
    editor.previewColorEdit('#ff0000');
    assert.equal(model.getShapes()[0].strokeColor, '#ff0000');
    assert.equal(editor.cancelColorEdit(), true);
    assert.equal(model.getShapes()[0].strokeColor, null);
    const afterNew = model.getNewShapeStyle();
    assert.equal(afterNew.strokeColor, beforeNew.strokeColor);
    assert.equal(afterNew.strokeEnabled, beforeNew.strokeEnabled);
    assert.deepEqual(editor.getPanelView().stroke, beforeView);
    assert.equal(history.canUndo(), false);
    assert.equal(editor.cancelColorEdit(), false);
});

test('開いた色のまま確定すると記録されない。何も映さずに確定しても#rrggbbの図形は変わらない', () => {
    const { model, history, editor } = setup([makeRect('a', '#112233')], ['a']);
    const opened = editor.beginColorEdit('stroke');
    assert.equal(editor.commitColorEdit(opened), true);
    assert.equal(model.getShapes()[0].strokeColor, '#112233');
    assert.equal(history.canUndo(), false);
    editor.beginColorEdit('stroke');
    assert.equal(editor.commitColorEdit('zzz'), false);
    assert.equal(model.getShapes()[0].strokeColor, '#112233');
    assert.equal(history.canUndo(), false);
});

test('色を動かさずに確定（混在でない）: 線なし・文字列・表示できない色は元のまま、記録されず直前に使った値も変わらない', () => {
    for (const original of [null, '#FF0000', '#f00', 'red']) {
        const { model, history, editor } = setup([makeRect('a', original)], ['a']);
        const beforeNew = model.getNewShapeStyle();
        const beforeView = editor.getPanelView().stroke;
        const opened = editor.beginColorEdit('stroke');
        assert.equal(editor.commitColorEdit(opened), true);
        assert.equal(model.getShapes()[0].strokeColor, original);
        assert.equal(history.canUndo(), false);
        const afterNew = model.getNewShapeStyle();
        assert.equal(afterNew.strokeColor, beforeNew.strokeColor);
        assert.equal(afterNew.strokeEnabled, beforeNew.strokeEnabled);
        assert.deepEqual(editor.getPanelView().stroke, beforeView);
    }
});

test('途中で映してから開いたときの色へ戻して確定しても動かしていない扱い。開く前に戻り記録されない', () => {
    const { model, history, editor } = setup([makeRect('a', '#FF0000')], ['a']);
    const beforeNew = model.getNewShapeStyle();
    const opened = editor.beginColorEdit('stroke');
    editor.previewColorEdit('#00ff00');
    editor.previewColorEdit(opened);
    assert.equal(editor.commitColorEdit(opened), true);
    assert.equal(model.getShapes()[0].strokeColor, '#FF0000');
    assert.equal(model.getNewShapeStyle().strokeColor, beforeNew.strokeColor);
    assert.equal(history.canUndo(), false);
});

test('混在で色を動かさずに確定: 色を持つ図形が表示中の色になり、線なしは線なしのまま。1件で記録、直前に使った値は開く前のまま', () => {
    const { model, history, editor } = setup([makeRect('a', '#ff0000'), makeRect('b', '#00ff00'), makeRect('c', null)], ['a', 'b', 'c']);
    const beforeNew = model.getNewShapeStyle();
    const opened = editor.beginColorEdit('stroke');
    assert.equal(opened, '#00ff00');
    assert.equal(editor.commitColorEdit(opened), true);
    const shapes = dump(model);
    assert.equal(shapes[0].strokeColor, '#00ff00');
    assert.equal(shapes[1].strokeColor, '#00ff00');
    assert.equal(shapes[2].strokeColor, null);
    const afterNew = model.getNewShapeStyle();
    assert.equal(afterNew.strokeColor, beforeNew.strokeColor);
    assert.equal(afterNew.strokeEnabled, beforeNew.strokeEnabled);
    history.undo();
    const undone = dump(model);
    assert.equal(undone[0].strokeColor, '#ff0000');
    assert.equal(undone[1].strokeColor, '#00ff00');
    assert.equal(undone[2].strokeColor, null);
    assert.equal(history.canUndo(), false);
});

test('色を動かして確定: 線なしの図形を含む反映先すべてがその色になり線ありになる（1件）', () => {
    const { model, history, editor } = setup([makeRect('a', '#ff0000'), makeRect('b', null)], ['a', 'b']);
    editor.beginColorEdit('stroke');
    assert.equal(editor.commitColorEdit('#123456'), true);
    const shapes = dump(model);
    assert.equal(shapes[0].strokeColor, '#123456');
    assert.equal(shapes[1].strokeColor, '#123456');
    assert.equal(countUndo(history), 1);
});

test('半透明の色: 図形と直前に使った値にそのまま入り、アルファffは6桁になる。変換できない色・記録なしはfalse', () => {
    const { model, editor } = setup([makeRect('a', '#112233')], ['a']);
    assert.equal(editor.previewColorEdit('#ff0000'), false);
    assert.equal(editor.commitColorEdit('#ff0000'), false);
    editor.beginColorEdit('stroke');
    assert.equal(editor.previewColorEdit('#11223380'), true);
    assert.equal(model.getShapes()[0].strokeColor, '#11223380');
    assert.equal(model.getNewShapeStyle().strokeColor, '#11223380');
    assert.equal(editor.previewColorEdit('#112233ff'), true);
    assert.equal(model.getShapes()[0].strokeColor, '#112233');
    assert.equal(editor.previewColorEdit('red'), false);
    editor.cancelColorEdit();
});

test('混在: 開くと最も手前の色が返り、確定で2つともその時の色、取り消しで各自の元の色', () => {
    const { model, history, editor } = setup([makeRect('a', '#ff0000'), makeRect('b', '#00ff00')], ['a', 'b']);
    assert.equal(editor.beginColorEdit('stroke'), '#00ff00');
    editor.previewColorEdit('#0000ff');
    editor.commitColorEdit('#0000ff');
    assert.deepEqual(dump(model).map((s) => s.strokeColor), ['#0000ff', '#0000ff']);
    history.undo();
    assert.deepEqual(dump(model).map((s) => s.strokeColor), ['#ff0000', '#00ff00']);
    editor.beginColorEdit('stroke');
    editor.previewColorEdit('#0000ff');
    editor.cancelColorEdit();
    assert.deepEqual(dump(model).map((s) => s.strokeColor), ['#ff0000', '#00ff00']);
});

test('表示できない色: 開くと覚えている色が返り、映してから取り消すと元の文字列に戻る', () => {
    const { model, editor } = setup([makeRect('a', 'red')], ['a']);
    const remembered = editor.getPanelView().stroke.color;
    assert.equal(editor.beginColorEdit('stroke'), remembered);
    editor.previewColorEdit('#ff0000');
    assert.equal(model.getShapes()[0].strokeColor, '#ff0000');
    editor.cancelColorEdit();
    assert.equal(model.getShapes()[0].strokeColor, 'red');
});

test('選択なし: 直前に使った値だけが変わり、取り消しで戻る。図形・履歴は変わらない', () => {
    const { model, history, editor } = setup([makeRect('a', '#112233')], []);
    const before = model.getNewShapeStyle();
    editor.beginColorEdit('stroke');
    editor.previewColorEdit('#ff0000');
    assert.equal(model.getNewShapeStyle().strokeColor, '#ff0000');
    assert.equal(model.getNewShapeStyle().strokeEnabled, true);
    editor.cancelColorEdit();
    assert.equal(model.getNewShapeStyle().strokeColor, before.strokeColor);
    assert.equal(model.getNewShapeStyle().strokeEnabled, before.strokeEnabled);
    assert.equal(dump(model)[0].strokeColor, '#112233');
    assert.equal(history.canUndo(), false);
});

test('開いている間に図形が入れ替わると、previewColorEdit・commitColorEditはfalseで記録されない', () => {
    const { model, history, editor } = setup([makeRect('a', '#112233')], ['a']);
    editor.beginColorEdit('stroke');
    editor.previewColorEdit('#ff0000');
    model.replaceAllShapes([makeRect('a', '#112233')]);
    assert.equal(editor.previewColorEdit('#00ff00'), false);
    assert.equal(editor.commitColorEdit('#00ff00'), false);
    assert.equal(history.canUndo(), false);
});

test('暗黙の確定: 別の色を映してから別の変更メソッドを呼ぶと2件になる', (t) => {
    const warn = t.mock.method(console, 'warn', () => {});
    const { model, history, editor } = setup([makeRect('a', '#112233')], ['a']);
    editor.beginColorEdit('stroke');
    editor.previewColorEdit('#123456');
    assert.equal(editor.setStrokeWidth('9'), true);
    assert.equal(model.getShapes()[0].strokeWidth, 9);
    assert.equal(countUndo(history), 2);
    assert.equal(warn.mock.calls.length, 0);
});

test('暗黙の確定: 色を映さずに呼ぶと開く前へ戻るだけで記録されず、混在でも揃わない', () => {
    const { model, history, editor } = setup([makeRect('a', '#ff0000'), makeRect('b', '#00ff00')], ['a', 'b']);
    editor.beginColorEdit('stroke');
    editor.setStrokeWidth('9');
    assert.deepEqual(dump(model).map((s) => s.strokeColor), ['#ff0000', '#00ff00']);
    assert.equal(countUndo(history), 1);
});

test('暗黙の確定: 別の項目のbeginColorEditでも、色を動かしていなければ前の記録は記録されない', () => {
    const { model, history, editor } = setup([makeRect('a', '#ff0000', 3, '#00ff00'), makeRect('b', '#00ff00', 3, '#00ff00')], ['a', 'b']);
    editor.beginColorEdit('stroke');
    assert.equal(editor.beginColorEdit('fill'), '#00ff00');
    assert.deepEqual(dump(model).map((s) => s.strokeColor), ['#ff0000', '#00ff00']);
    assert.equal(history.canUndo(), false);
});

// ---- 線の位置（setStrokePosition・applyStyleの線の位置） ----

/**
 * idと線の位置を指定した矩形を作る。
 * @param {string} id 代入するid
 * @param {string} position 線の位置
 * @returns {Rect} 矩形
 */
function makePositionedRect(id, position) {
    const rect = new Rect(0, 0, 10, 10, '#112233', 3, null, position);
    rect.id = id;
    return rect;
}

test('setStrokePosition: 閉じた図形を選ぶと1件で変わり、直前に使った値も変わり、undoで戻る', () => {
    const { model, history, editor } = setup([makePositionedRect('a', 'inside'), makePositionedRect('b', 'inside')], ['a', 'b']);
    assert.equal(editor.setStrokePosition('outside'), true);
    assert.deepEqual(model.getShapes().map((s) => s.strokePosition), ['outside', 'outside']);
    assert.equal(model.getNewShapeStyle().strokePosition, 'outside');
    history.undo();
    assert.deepEqual(model.getShapes().map((s) => s.strokePosition), ['inside', 'inside']);
    assert.equal(history.canUndo(), false);
});

test('setStrokePosition: 開いた線との混在は閉じた図形だけ変わる（開いた線はnullのまま）', () => {
    const { model, history, editor } = setup([makePositionedRect('a', 'inside'), makeLine('b')], ['a', 'b']);
    assert.equal(editor.setStrokePosition('center'), true);
    assert.deepEqual(model.getShapes().map((s) => s.strokePosition), ['center', null]);
    assert.equal(model.getNewShapeStyle().strokePosition, 'center');
    history.undo();
    assert.deepEqual(model.getShapes().map((s) => s.strokePosition), ['inside', null]);
});

test('setStrokePosition: 開いた線だけの選択はfalseで、図形・履歴・直前に使った値を変えない', () => {
    const { model, history, editor } = setup([makeLine('b')], ['b']);
    assert.equal(editor.setStrokePosition('outside'), false);
    assert.equal(model.getShapes()[0].strokePosition, null);
    assert.equal(model.getNewShapeStyle().strokePosition, 'inside');
    assert.equal(history.canUndo(), false);
});

test('setStrokePosition: 選んでいないと直前に使った値だけが変わり、履歴に記録しない', () => {
    const { model, history, editor } = setup([makePositionedRect('a', 'inside')], []);
    assert.equal(editor.setStrokePosition('center'), true);
    assert.equal(model.getNewShapeStyle().strokePosition, 'center');
    assert.equal(model.getShapes()[0].strokePosition, 'inside');
    assert.equal(history.canUndo(), false);
});

test('setStrokePosition: 不正な値はfalseで何も変えない', () => {
    const { model, history, editor } = setup([makePositionedRect('a', 'inside')], ['a']);
    for (const value of [null, undefined, 'middle', '', 1]) {
        assert.equal(editor.setStrokePosition(value), false);
    }
    assert.equal(model.getShapes()[0].strokePosition, 'inside');
    assert.equal(model.getNewShapeStyle().strokePosition, 'inside');
    assert.equal(history.canUndo(), false);
});

test('getPanelView: strokeOptions.positionが選択に追従する', () => {
    const { editor } = setup([makePositionedRect('a', 'outside'), makeLine('b')], ['a']);
    assert.deepEqual(editor.getPanelView().strokeOptions, {
        position: { value: 'outside', disabled: false },
        cap: { value: null, disabled: true },
        join: { value: 'miter', disabled: false },
    });
});

test('applyStyle: 線の位置は選べる図形と直前に使った値へ当たる。nullとキーなしは当てない', () => {
    const { model, history, editor } = setup([makePositionedRect('a', 'inside'), makeLine('b')], ['a', 'b']);
    assert.equal(editor.applyStyle({ strokePosition: 'outside' }), true);
    assert.deepEqual(model.getShapes().map((s) => s.strokePosition), ['outside', null]);
    assert.equal(model.getNewShapeStyle().strokePosition, 'outside');
    assert.equal(editor.applyStyle({ strokePosition: null }), false);
    assert.equal(editor.applyStyle({ strokeWidth: 5 }), true);
    assert.deepEqual(model.getShapes().map((s) => s.strokePosition), ['outside', null]);
    assert.equal(model.getNewShapeStyle().strokePosition, 'outside');
    history.undo();
    history.undo();
    assert.equal(model.getShapes()[0].strokePosition, 'inside');
});

test('applyStyle: 線の位置と色・太さは1件で当たる', () => {
    const { model, history, editor } = setup([makePositionedRect('a', 'inside')], ['a']);
    assert.equal(editor.applyStyle({ strokeColor: '#ff0000', strokeWidth: 9, strokePosition: 'center' }), true);
    const shape = model.getShapes()[0];
    assert.deepEqual([shape.strokeColor, shape.strokeWidth, shape.strokePosition], ['#ff0000', 9, 'center']);
    history.undo();
    assert.deepEqual([model.getShapes()[0].strokeColor, model.getShapes()[0].strokePosition], ['#112233', 'inside']);
    assert.equal(history.canUndo(), false);
});

test('resetColors（D）: 線の位置は図形も直前に使った値も変わらない', () => {
    const { model, editor } = setup([makePositionedRect('a', 'outside')], ['a']);
    editor.setStrokePosition('outside');
    assert.equal(editor.resetColors(), true);
    assert.equal(model.getShapes()[0].strokePosition, 'outside');
    assert.equal(model.getNewShapeStyle().strokePosition, 'outside');
});

/**
 * idと線の端・角を指定した矩形（角が効く・端は効かない）を作る。
 * @param {string} id 代入するid
 * @param {string} [cap='butt'] 線の端
 * @param {string} [join='miter'] 線の角
 * @returns {Rect} 矩形
 */
function makeCapJoinRect(id, cap = 'butt', join = 'miter') {
    const rect = new Rect(0, 0, 10, 10, '#112233', 3, null, undefined, { strokeCap: cap, strokeJoin: join });
    rect.id = id;
    return rect;
}

/**
 * idと線の端・角を指定した直線（端が効く・角は効かない）を作る。
 * @param {string} id 代入するid
 * @param {string} [cap='butt'] 線の端
 * @param {string} [join='miter'] 線の角
 * @returns {Line} 直線
 */
function makeCapJoinLine(id, cap = 'butt', join = 'miter') {
    const line = new Line(0, 0, 10, 10, '#445566', 4, null, { strokeCap: cap, strokeJoin: join });
    line.id = id;
    return line;
}

test('setStrokeCap: 直線を選ぶと1件で変わり、直前に使った値も変わり、undoで戻る', () => {
    const { model, history, editor } = setup([makeCapJoinLine('a')], ['a']);
    assert.equal(editor.setStrokeCap('round'), true);
    assert.equal(model.getShapes()[0].strokeCap, 'round');
    assert.equal(model.getNewShapeStyle().strokeCap, 'round');
    history.undo();
    assert.equal(model.getShapes()[0].strokeCap, 'butt');
    assert.equal(history.canUndo(), false);
});

test('setStrokeCap: 四角と直線の混在は両方に入る（四角も値を保つ）', () => {
    const { model, history, editor } = setup([makeCapJoinRect('a'), makeCapJoinLine('b')], ['a', 'b']);
    assert.equal(editor.setStrokeCap('square'), true);
    assert.deepEqual(model.getShapes().map((s) => s.strokeCap), ['square', 'square']);
    history.undo();
    assert.deepEqual(model.getShapes().map((s) => s.strokeCap), ['butt', 'butt']);
});

test('setStrokeCap: 四角だけはfalseで図形・履歴・直前に使った値を変えない', () => {
    const { model, history, editor } = setup([makeCapJoinRect('a')], ['a']);
    assert.equal(editor.setStrokeCap('round'), false);
    assert.equal(model.getShapes()[0].strokeCap, 'butt');
    assert.equal(model.getNewShapeStyle().strokeCap, 'butt');
    assert.equal(history.canUndo(), false);
});

test('setStrokeCap: 選んでいないと直前に使った値だけが変わり、履歴に記録しない', () => {
    const { model, history, editor } = setup([makeCapJoinLine('a')], []);
    assert.equal(editor.setStrokeCap('round'), true);
    assert.equal(model.getNewShapeStyle().strokeCap, 'round');
    assert.equal(model.getShapes()[0].strokeCap, 'butt');
    assert.equal(history.canUndo(), false);
});

test('setStrokeCap: 不正な値はfalseで何も変えない', () => {
    const { model, history, editor } = setup([makeCapJoinLine('a')], ['a']);
    for (const value of [null, undefined, 'Round', '', 1, 'miter']) {
        assert.equal(editor.setStrokeCap(value), false);
    }
    assert.equal(model.getShapes()[0].strokeCap, 'butt');
    assert.equal(model.getNewShapeStyle().strokeCap, 'butt');
    assert.equal(history.canUndo(), false);
});

test('setStrokeJoin: 四角を選ぶと1件で変わり、直前に使った値も変わり、undoで戻る', () => {
    const { model, history, editor } = setup([makeCapJoinRect('a')], ['a']);
    assert.equal(editor.setStrokeJoin('bevel'), true);
    assert.equal(model.getShapes()[0].strokeJoin, 'bevel');
    assert.equal(model.getNewShapeStyle().strokeJoin, 'bevel');
    history.undo();
    assert.equal(model.getShapes()[0].strokeJoin, 'miter');
    assert.equal(history.canUndo(), false);
});

test('setStrokeJoin: 四角と直線の混在は両方に入る（直線も値を保つ）', () => {
    const { model, history, editor } = setup([makeCapJoinRect('a'), makeCapJoinLine('b')], ['a', 'b']);
    assert.equal(editor.setStrokeJoin('round'), true);
    assert.deepEqual(model.getShapes().map((s) => s.strokeJoin), ['round', 'round']);
    history.undo();
    assert.deepEqual(model.getShapes().map((s) => s.strokeJoin), ['miter', 'miter']);
});

test('setStrokeJoin: 直線だけ・円だけはfalseで何も変えない', () => {
    const lineSetup = setup([makeCapJoinLine('a')], ['a']);
    assert.equal(lineSetup.editor.setStrokeJoin('round'), false);
    assert.equal(lineSetup.model.getShapes()[0].strokeJoin, 'miter');
    assert.equal(lineSetup.history.canUndo(), false);
    const ellipseSetup = setup([makeEllipse('e')], ['e']);
    assert.equal(ellipseSetup.editor.setStrokeJoin('round'), false);
    assert.equal(ellipseSetup.model.getNewShapeStyle().strokeJoin, 'miter');
    assert.equal(ellipseSetup.history.canUndo(), false);
});

test('setStrokeJoin: 選んでいないと直前に使った値だけが変わる。不正な値はfalse', () => {
    const { model, history, editor } = setup([makeCapJoinRect('a')], []);
    assert.equal(editor.setStrokeJoin('bevel'), true);
    assert.equal(model.getNewShapeStyle().strokeJoin, 'bevel');
    assert.equal(model.getShapes()[0].strokeJoin, 'miter');
    assert.equal(history.canUndo(), false);
    for (const value of [null, undefined, 'Bevel', '', 'butt']) {
        assert.equal(editor.setStrokeJoin(value), false);
    }
    assert.equal(model.getNewShapeStyle().strokeJoin, 'bevel');
});

test('applyStyle: 線の端・角は閉じた図形にも開いた線にも直前に使った値にも当たる。キーなし・不正な値は変えない', () => {
    const { model, history, editor } = setup([makeCapJoinRect('a'), makeCapJoinLine('b')], ['a', 'b']);
    assert.equal(editor.applyStyle({ strokeCap: 'round', strokeJoin: 'bevel' }), true);
    assert.deepEqual(model.getShapes().map((s) => [s.strokeCap, s.strokeJoin]), [['round', 'bevel'], ['round', 'bevel']]);
    assert.equal(model.getNewShapeStyle().strokeCap, 'round');
    assert.equal(model.getNewShapeStyle().strokeJoin, 'bevel');
    assert.equal(editor.applyStyle({ strokeWidth: 5 }), true);
    assert.deepEqual(model.getShapes().map((s) => [s.strokeCap, s.strokeJoin]), [['round', 'bevel'], ['round', 'bevel']]);
    assert.equal(editor.applyStyle({ strokeCap: 'Square', strokeJoin: null }), false);
    assert.equal(editor.applyStyle({ strokeCap: 'square' }), true);
    assert.deepEqual(model.getShapes().map((s) => [s.strokeCap, s.strokeJoin]), [['square', 'bevel'], ['square', 'bevel']]);
    history.undo();
    history.undo();
    assert.deepEqual(model.getShapes().map((s) => [s.strokeCap, s.strokeJoin]), [['round', 'bevel'], ['round', 'bevel']]);
    history.undo();
    assert.deepEqual(model.getShapes().map((s) => [s.strokeCap, s.strokeJoin]), [['butt', 'miter'], ['butt', 'miter']]);
});

test('applyStyle: 線の端・角と色・太さは1件で当たる', () => {
    const { model, history, editor } = setup([makeCapJoinRect('a')], ['a']);
    assert.equal(editor.applyStyle({ strokeColor: '#ff0000', strokeCap: 'round' }), true);
    history.undo();
    assert.deepEqual([model.getShapes()[0].strokeColor, model.getShapes()[0].strokeCap], ['#112233', 'butt']);
    assert.equal(history.canUndo(), false);
});

test('resetColors（D）: 線の端・角は図形も直前に使った値も変わらない', () => {
    const { model, editor } = setup([makeCapJoinRect('a')], ['a']);
    editor.setStrokeJoin('bevel');
    assert.equal(editor.resetColors(), true);
    assert.deepEqual([model.getShapes()[0].strokeCap, model.getShapes()[0].strokeJoin], ['butt', 'bevel']);
    assert.deepEqual([model.getNewShapeStyle().strokeCap, model.getNewShapeStyle().strokeJoin], ['butt', 'bevel']);
});
