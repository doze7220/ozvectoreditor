/**
 * 責務: フォルダの不透明度（アイテムの属性）が、まとめる・解除・複製・貼り付け・取り消しとやり直し・複合パス・並べ替え・名前・表示とロック・削除・作業データの往復で、
 * 受け継がれる・100%になる・捨てられるのどれになるかを、実物を通して検証する。
 * 実物はVectorModel・SnapshotAdapter・HistoryManager・GroupEditor・ShapeOrderEditor・CompoundPathEditor・ShapeInserter・ClipboardController・ItemRenameEditor・ItemStateEditor・DocumentSerializer。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { OperationMode } from '../../../js/common/core/InputModes.js';
import { SnapshotAdapter } from '../../../js/vector/edit/SnapshotAdapter.js';
import { GroupEditor } from '../../../js/vector/edit/GroupEditor.js';
import { ShapeOrderEditor } from '../../../js/vector/edit/ShapeOrderEditor.js';
import { CompoundPathEditor } from '../../../js/vector/edit/CompoundPathEditor.js';
import { ShapeInserter } from '../../../js/vector/edit/ShapeInserter.js';
import { ClipboardController } from '../../../js/vector/edit/ClipboardController.js';
import { ItemRenameEditor } from '../../../js/vector/edit/ItemRenameEditor.js';
import { ItemStateEditor } from '../../../js/vector/edit/ItemStateEditor.js';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';

/** 検証に使うフォルダの不透明度（%）。 */
const FOLDER_OPACITY = 40;
/** 検証に使う図形の不透明度（%）。 */
const SHAPE_OPACITY = 70;

/**
 * 実物を組み合わせ、円3つ（円1は70%）を入れる。
 * @returns {Object} 実物の組と図形のid
 */
function setup() {
    const model = new VectorModel();
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => true });
    const history = new HistoryManager({ capture: () => adapter.capture(), restore: (snapshot) => adapter.restore(snapshot) });
    const groupEditor = new GroupEditor({ model, editRecorder: history, getMode: () => OperationMode.SELECT });
    const orderEditor = new ShapeOrderEditor({ model, editRecorder: history });
    const compoundEditor = new CompoundPathEditor({ model, editRecorder: history });
    const inserter = new ShapeInserter({ model, editRecorder: history });
    const clipboard = new ClipboardController({ model, inserter, deleteSelection: () => groupEditor.removeSelection() });
    const renameEditor = new ItemRenameEditor({ model, editRecorder: history });
    const stateEditor = new ItemStateEditor({ model, editRecorder: history });
    const shapes = [
        new Ellipse(100, 100, 200, 200, 'circle', '#112233', 2, '#ff0000'),
        new Ellipse(100, 100, 130, 130, 'circle', '#445566', 4, '#00ff00'),
        new Ellipse(100, 100, 160, 160, 'circle', '#778899', 3, '#0000ff')
    ];
    const [id1, id2, id3] = model.addShapesWithNewIds(shapes);
    assert.equal(model.setItemOpacities([{ id: id1, opacity: SHAPE_OPACITY }]), true);
    return { model, history, groupEditor, orderEditor, compoundEditor, clipboard, renameEditor, stateEditor, id1, id2, id3 };
}

/**
 * 入れ子から、図形のidまたはフォルダのidの行を探す。
 * @param {Array<Object>} items アイテムの入れ子
 * @param {string} id 図形のidまたはフォルダのid
 * @returns {Object|null} 行
 */
function findRow(items, id) {
    for (const item of items) {
        if (item.kind === 'group') {
            if (item.id === id) return item;
            const found = findRow(item.children, id);
            if (found) return found;
        } else if (item.shape.id === id) {
            return item;
        }
    }
    return null;
}

/**
 * 入れ子の中のフォルダの行を前順で集める。
 * @param {Array<Object>} items アイテムの入れ子
 * @returns {Array<Object>} フォルダの行
 */
function listGroups(items) {
    const groups = [];
    for (const item of items) {
        if (item.kind === 'group') {
            groups.push(item, ...listGroups(item.children));
        }
    }
    return groups;
}

/**
 * フォルダの行を、一覧でフォルダの行を選んだ状態（中の図形もすべて選ばれる）にする。
 * @param {VectorModel} model モデル
 * @param {string} groupId フォルダのid
 */
function selectGroup(model, groupId) {
    const ids = [];
    const collect = (items) => {
        for (const item of items) {
            if (item.kind === 'group') collect(item.children);
            else ids.push(item.shape.id);
        }
    };
    collect(findRow(model.getItems(), groupId).children);
    model.setSelection(ids, { groupIds: [groupId] });
}

/**
 * フォルダの行の不透明度を取り消し1件の単位で置く。
 * @param {Object} env setupの結果
 * @param {string} groupId フォルダのid
 * @param {number} opacity 不透明度（0〜100）
 */
function setFolderOpacity(env, groupId, opacity) {
    env.history.beginEdit();
    assert.equal(env.model.setItemOpacities([{ id: groupId, opacity }]), true);
    env.history.commitEdit();
}

/**
 * 図形を選んでまとめ、できたフォルダのidを返す。
 * @param {Object} env setupの結果
 * @param {string[]} ids まとめる図形のid
 * @returns {string} できたフォルダのid
 */
function groupShapes(env, ids) {
    env.model.setSelection(ids);
    assert.equal(env.groupEditor.groupSelection(), true);
    return env.model.getSelectedGroupIds()[0];
}

test('まとめる: 新しいフォルダは属性なし（100%）で、中の図形は自分の値を保つ', () => {
    const env = setup();
    const groupId = groupShapes(env, [env.id1, env.id2]);
    const group = findRow(env.model.getItems(), groupId);
    assert.equal(group.kind, 'group');
    assert.equal('opacity' in group, false);
    assert.equal(findRow(env.model.getItems(), env.id1).opacity, SHAPE_OPACITY);
    assert.equal('opacity' in findRow(env.model.getItems(), env.id2), false);
});

test('まとめる: 値を持つフォルダをまとめても中のフォルダは値を保ち、外側の新しいフォルダは100%', () => {
    const env = setup();
    const inner = groupShapes(env, [env.id1, env.id2]);
    setFolderOpacity(env, inner, FOLDER_OPACITY);
    env.model.setSelection([env.id1, env.id2, env.id3], { groupIds: [inner] });
    assert.equal(env.groupEditor.groupSelection(), true);
    const outerId = env.model.getSelectedGroupIds()[0];
    assert.notEqual(outerId, inner);
    assert.equal('opacity' in findRow(env.model.getItems(), outerId), false);
    assert.equal(findRow(env.model.getItems(), inner).opacity, FOLDER_OPACITY);
    assert.equal(findRow(env.model.getItems(), env.id1).opacity, SHAPE_OPACITY);
});

test('空のフォルダを足す: 新しいフォルダは属性なし（100%）', () => {
    const env = setup();
    const before = listGroups(env.model.getItems()).length;
    assert.equal(env.groupEditor.addEmptyGroup({ selects: true }), true);
    const groups = listGroups(env.model.getItems());
    assert.equal(groups.length, before + 1);
    assert.equal('opacity' in groups[groups.length - 1], false);
    assert.equal(findRow(env.model.getItems(), env.id1).opacity, SHAPE_OPACITY);
});

test('解除: 解除したフォルダの値は残らず、中の図形・中のフォルダの値はそのまま。取り消しで戻りやり直しでまた消える', () => {
    const env = setup();
    const inner = groupShapes(env, [env.id1, env.id2]);
    setFolderOpacity(env, inner, 20);
    env.model.setSelection([env.id1, env.id2, env.id3], { groupIds: [inner] });
    assert.equal(env.groupEditor.groupSelection(), true);
    const outerId = env.model.getSelectedGroupIds()[0];
    setFolderOpacity(env, outerId, FOLDER_OPACITY);

    selectGroup(env.model, outerId);
    assert.equal(env.groupEditor.ungroupSelection(), true);
    assert.equal(findRow(env.model.getItems(), outerId), null, '解除したフォルダの行は消える');
    assert.equal(findRow(env.model.getItems(), inner).opacity, 20, '中のフォルダの値はそのまま');
    assert.equal(findRow(env.model.getItems(), env.id1).opacity, SHAPE_OPACITY);
    assert.equal('opacity' in findRow(env.model.getItems(), env.id3), false, '外のフォルダの値は中身へ写らない');

    assert.equal(env.history.undo(), true);
    assert.equal(findRow(env.model.getItems(), outerId).opacity, FOLDER_OPACITY, '取り消しで解除したフォルダの値が戻る');
    assert.equal(findRow(env.model.getItems(), inner).opacity, 20);
    assert.equal(env.history.redo(), true);
    assert.equal(findRow(env.model.getItems(), outerId), null);
    assert.equal(findRow(env.model.getItems(), inner).opacity, 20);
});

test('複製・コピーと貼り付け: 新しいフォルダが同じ値を持つ（入れ子の中のフォルダも）。元も変わらない', () => {
    const env = setup();
    const inner = groupShapes(env, [env.id1, env.id2]);
    setFolderOpacity(env, inner, 25);
    env.model.setSelection([env.id1, env.id2, env.id3], { groupIds: [inner] });
    assert.equal(env.groupEditor.groupSelection(), true);
    const outerId = env.model.getSelectedGroupIds()[0];
    setFolderOpacity(env, outerId, FOLDER_OPACITY);

    selectGroup(env.model, outerId);
    assert.equal(env.clipboard.duplicate(), true);
    let values = listGroups(env.model.getItems()).map((group) => group.opacity);
    assert.deepEqual(values.slice().sort(), [25, 25, FOLDER_OPACITY, FOLDER_OPACITY]);
    assert.equal(findRow(env.model.getItems(), outerId).opacity, FOLDER_OPACITY);
    assert.equal(findRow(env.model.getItems(), inner).opacity, 25);

    selectGroup(env.model, outerId);
    assert.equal(env.clipboard.copy(), true);
    assert.equal(env.clipboard.paste(), true);
    values = listGroups(env.model.getItems()).map((group) => group.opacity);
    assert.deepEqual(values.slice().sort(), [25, 25, 25, FOLDER_OPACITY, FOLDER_OPACITY, FOLDER_OPACITY]);
});

test('取り消しとやり直し: beginEdit・commitEdit で挟んだフォルダの値の変更が1件で、戻る', () => {
    const env = setup();
    const groupId = groupShapes(env, [env.id1, env.id2]);
    setFolderOpacity(env, groupId, FOLDER_OPACITY);
    assert.equal(findRow(env.model.getItems(), groupId).opacity, FOLDER_OPACITY);
    assert.equal(env.history.undo(), true);
    assert.equal('opacity' in findRow(env.model.getItems(), groupId), false, '1回の取り消しで変更前（100%）に戻る');
    assert.equal(env.history.redo(), true);
    assert.equal(findRow(env.model.getItems(), groupId).opacity, FOLDER_OPACITY);
});

test('複合パスへの切り替え・戻し: フォルダの値を保つ（取り消しでも保つ）', () => {
    const env = setup();
    const groupId = groupShapes(env, [env.id1, env.id2]);
    setFolderOpacity(env, groupId, FOLDER_OPACITY);
    assert.equal(env.compoundEditor.toggle(groupId), true);
    assert.equal(findRow(env.model.getItems(), groupId).opacity, FOLDER_OPACITY);
    assert.equal(findRow(env.model.getItems(), env.id1).opacity, SHAPE_OPACITY, '中の図形の値も保つ');
    assert.equal(env.compoundEditor.toggle(groupId), true);
    assert.equal(findRow(env.model.getItems(), groupId).opacity, FOLDER_OPACITY);
    assert.equal(env.history.undo(), true);
    assert.equal(findRow(env.model.getItems(), groupId).opacity, FOLDER_OPACITY);
});

test('並べ替え・出し入れ: フォルダの値を保ち、出し入れした図形の値は変わらない', () => {
    const env = setup();
    const groupId = groupShapes(env, [env.id2, env.id3]);
    setFolderOpacity(env, groupId, FOLDER_OPACITY);

    selectGroup(env.model, groupId);
    assert.equal(env.orderEditor.apply('sendToBack'), true);
    assert.equal(findRow(env.model.getItems(), groupId).opacity, FOLDER_OPACITY, '並べ替えでも値を保つ');

    assert.equal(env.orderEditor.moveTo([env.id1], { kind: 'inside', id: groupId }), true);
    const group = findRow(env.model.getItems(), groupId);
    assert.equal(group.children.some((child) => child.kind !== 'group' && child.shape.id === env.id1), true);
    assert.equal(group.opacity, FOLDER_OPACITY);
    assert.equal(findRow(env.model.getItems(), env.id1).opacity, SHAPE_OPACITY, 'フォルダに入れても図形の値は変わらない');

    assert.equal(env.orderEditor.moveTo([env.id1], { kind: 'bottom', id: null }), true);
    assert.equal(findRow(env.model.getItems(), env.id1).opacity, SHAPE_OPACITY, '出しても図形の値は変わらない');
    assert.equal(findRow(env.model.getItems(), groupId).opacity, FOLDER_OPACITY);
});

test('名前の変更・表示とロックの切り替え: フォルダの値を保つ', () => {
    const env = setup();
    const groupId = groupShapes(env, [env.id1, env.id2]);
    setFolderOpacity(env, groupId, FOLDER_OPACITY);
    assert.equal(env.renameEditor.rename(groupId, '新しい名前'), true);
    assert.equal(findRow(env.model.getItems(), groupId).opacity, FOLDER_OPACITY);
    assert.equal(env.stateEditor.toggleVisible(groupId), true);
    assert.equal(findRow(env.model.getItems(), groupId).opacity, FOLDER_OPACITY);
    assert.equal(env.stateEditor.toggleVisible(groupId), true);
    assert.equal(env.stateEditor.toggleLocked(groupId), true);
    assert.equal(findRow(env.model.getItems(), groupId).opacity, FOLDER_OPACITY);
    assert.equal(env.stateEditor.toggleLocked(groupId), true);
    assert.equal(findRow(env.model.getItems(), groupId).opacity, FOLDER_OPACITY);
});

test('削除と取り消し: フォルダごと消えると値も消え、取り消しで戻る', () => {
    const env = setup();
    const groupId = groupShapes(env, [env.id1, env.id2]);
    setFolderOpacity(env, groupId, FOLDER_OPACITY);
    selectGroup(env.model, groupId);
    assert.equal(env.groupEditor.removeSelection(), true);
    assert.equal(findRow(env.model.getItems(), groupId), null);
    assert.equal(env.history.undo(), true);
    assert.equal(findRow(env.model.getItems(), groupId).opacity, FOLDER_OPACITY);
});

test('作業データの往復: フォルダの値が戻り、100%はキーを書かない', () => {
    const env = setup();
    const inner = groupShapes(env, [env.id1, env.id2]);
    setFolderOpacity(env, inner, 15);
    env.model.setSelection([env.id1, env.id2, env.id3], { groupIds: [inner] });
    assert.equal(env.groupEditor.groupSelection(), true);
    const outerId = env.model.getSelectedGroupIds()[0];
    const data = DocumentSerializer.serialize(env.model.getItems());
    const outerElement = data.shapes.find((element) => element.type === 'group');
    assert.equal('opacity' in outerElement, false, '100%のフォルダはキーを書かない');
    const innerElement = outerElement.children.find((element) => element.type === 'group');
    assert.equal(innerElement.opacity, 15);

    const result = DocumentSerializer.deserialize(JSON.parse(JSON.stringify(data)));
    assert.equal(result.ok, true);
    assert.deepEqual(result.skipped, []);
    const groups = listGroups(result.items);
    assert.equal(groups.length, 2);
    assert.equal('opacity' in groups[0], false);
    assert.equal(groups[1].opacity, 15);
    assert.notEqual(outerId, undefined);
});
