/**
 * 責務: 不透明度（アイテムの属性）が、複製・貼り付け・取り消しとやり直し・複合パス・フォルダの出し入れで受け継がれ、スポイト・`D`・スタイルの反映・直前に使った値では変わらないことを、実物を通して検証する。
 * 実物はVectorModel・SnapshotAdapter・HistoryManager・GroupEditor・CompoundPathEditor・ShapeStyleEditor・StyleEyedropper・ShapeInserter・ClipboardController。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { OperationMode } from '../../../js/common/core/InputModes.js';
import { SnapshotAdapter } from '../../../js/vector/edit/SnapshotAdapter.js';
import { GroupEditor } from '../../../js/vector/edit/GroupEditor.js';
import { CompoundPathEditor } from '../../../js/vector/edit/CompoundPathEditor.js';
import { ShapeStyleEditor } from '../../../js/vector/edit/ShapeStyleEditor.js';
import { StyleEyedropper } from '../../../js/vector/edit/StyleEyedropper.js';
import { ShapeInserter } from '../../../js/vector/edit/ShapeInserter.js';
import { ClipboardController } from '../../../js/vector/edit/ClipboardController.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';

/** 検証に使う不透明度（%）。 */
const OPACITY = 40;

/**
 * 実物を組み合わせ、不透明度40の円1と、100%の円2を入れる。
 * @returns {Object} 実物の組と図形のid
 */
function setup() {
    const model = new VectorModel();
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => true });
    const history = new HistoryManager({ capture: () => adapter.capture(), restore: (snapshot) => adapter.restore(snapshot) });
    const groupEditor = new GroupEditor({ model, editRecorder: history, getMode: () => OperationMode.SELECT });
    const compoundEditor = new CompoundPathEditor({ model, editRecorder: history });
    const styleEditor = new ShapeStyleEditor({ model, editRecorder: history });
    const eyedropper = new StyleEyedropper({ model, applyStyle: (style) => styleEditor.applyStyle(style), getCompoundPaths: () => model.getCompoundPaths() });
    const inserter = new ShapeInserter({ model, editRecorder: history });
    const clipboard = new ClipboardController({ model, inserter, deleteSelection: () => groupEditor.removeSelection() });
    const first = new Ellipse(100, 100, 200, 200, 'circle', '#112233', 2, '#ff0000');
    const second = new Ellipse(100, 100, 130, 130, 'circle', '#445566', 4, '#00ff00');
    const [firstId, secondId] = model.addShapesWithNewIds([first, second]);
    assert.equal(model.setItemOpacities([{ id: firstId, opacity: OPACITY }]), true);
    return { model, history, groupEditor, compoundEditor, styleEditor, eyedropper, clipboard, firstId, secondId };
}

/**
 * 今ある図形の効く不透明度を、並びの順に返す（100は100）。
 * @param {VectorModel} model モデル
 * @returns {number[]} 不透明度の並び
 */
function opacities(model) {
    const map = model.getShapeOpacities();
    return model.getShapes().map((shape) => (map.has(shape) ? map.get(shape) : 100));
}

/**
 * idの図形の行を入れ子から探す。
 * @param {Array<Object>} items アイテムの入れ子
 * @param {string} id 図形のid
 * @returns {Object|null} 図形の行
 */
function findRow(items, id) {
    for (const item of items) {
        if (item.kind === 'group') {
            const found = findRow(item.children, id);
            if (found) return found;
        } else if (item.shape.id === id) {
            return item;
        }
    }
    return null;
}

test('コピーと貼り付け・複製: 新しい図形が元の値を持ち、元も変わらない', () => {
    const { model, clipboard, firstId } = setup();
    model.setSelection([firstId]);
    assert.equal(clipboard.copy(), true);
    assert.equal(clipboard.paste(), true);
    assert.equal(model.getShapes().length, 3);
    assert.deepEqual(opacities(model), [OPACITY, 100, OPACITY]);
    assert.equal(clipboard.duplicate(), true);
    assert.equal(model.getShapes().length, 4);
    assert.equal(opacities(model).filter((value) => value === OPACITY).length, 3);
});

test('取り消しとやり直し: beginEdit・commitEdit で挟んだ値の変更が戻る', () => {
    const { model, history, firstId, secondId } = setup();
    history.beginEdit();
    assert.equal(model.setItemOpacities([{ id: secondId, opacity: 10 }, { id: firstId, opacity: 100 }]), true);
    history.commitEdit();
    assert.deepEqual(opacities(model), [100, 10]);
    assert.equal(history.undo(), true);
    assert.deepEqual(opacities(model), [OPACITY, 100]);
    assert.equal(history.redo(), true);
    assert.deepEqual(opacities(model), [100, 10]);
});

test('複合パス: 入れると効く値の表から消え（行の値は保つ）、出すとまた効く。取り消しでも保つ', () => {
    const { model, history, groupEditor, compoundEditor, firstId, secondId } = setup();
    model.setSelection([firstId, secondId]);
    assert.equal(groupEditor.groupSelection(), true);
    const groupId = model.getItems()[0].id;
    assert.deepEqual(opacities(model), [OPACITY, 100], '普通のフォルダの中は効く');

    assert.equal(compoundEditor.toggle(groupId), true);
    assert.equal(model.getShapeOpacities().size, 0, '複合パスの中は効かない');
    assert.equal(findRow(model.getItems(), firstId).opacity, OPACITY, '行の値は保つ');

    assert.equal(compoundEditor.toggle(groupId), true);
    assert.deepEqual(opacities(model), [OPACITY, 100]);

    assert.equal(compoundEditor.toggle(groupId), true);
    assert.equal(history.undo(), true);
    assert.deepEqual(opacities(model), [OPACITY, 100]);
    assert.equal(history.redo(), true);
    assert.equal(model.getShapeOpacities().size, 0);
    assert.equal(findRow(model.getItems(), firstId).opacity, OPACITY);
});

test('フォルダに入れる・出す・並べ替え: 値を保つ', () => {
    const { model, groupEditor, history, firstId, secondId } = setup();
    model.setSelection([firstId, secondId]);
    assert.equal(groupEditor.groupSelection(), true);
    assert.equal(findRow(model.getItems(), firstId).opacity, OPACITY);
    assert.equal(groupEditor.ungroupSelection(), true);
    assert.deepEqual(opacities(model), [OPACITY, 100]);
    assert.equal(model.rearrangeItems([...model.getItems()].reverse()), true);
    assert.deepEqual(opacities(model), [100, OPACITY], '並べ替えても値は図形について回る');
    assert.equal(history.undo(), true);
    assert.equal(findRow(model.getItems(), firstId).opacity, OPACITY);
});

test('スポイト・D・スタイルの反映・直前に使った値: 不透明度は変わらず、取り込まれない', () => {
    const { model, styleEditor, eyedropper, firstId, secondId } = setup();
    model.setSelection([secondId]);
    eyedropper.start();
    assert.equal(eyedropper.pickFrom(firstId), true);
    assert.deepEqual(opacities(model), [OPACITY, 100], '40%の図形から取っても反映先は100%のまま');

    model.setSelection([firstId]);
    assert.equal(styleEditor.applyStyle({ strokeColor: '#abcdef', strokeWidth: 5, fillColor: '#123456' }), true);
    assert.deepEqual(opacities(model), [OPACITY, 100]);
    assert.equal(styleEditor.resetColors(), true);
    assert.deepEqual(opacities(model), [OPACITY, 100]);

    assert.equal('opacity' in model.getNewShapeStyle(), false, '直前に使った値に不透明度が入らない');
    model.startDraft(0, 0, 'rect');
    model.updateDraft(10, 10);
    model.commitDraft();
    assert.deepEqual(opacities(model), [OPACITY, 100, 100]);
});
