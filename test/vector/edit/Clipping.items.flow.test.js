/**
 * 責務: 切り抜きのフォルダの役割が、フォルダの操作（切り替え・解除・まとめる・コピー・並べ替え・出し入れ・削除・取り消し）でどう受け継がれ・ふつうになり・捨てられるかを、実物を組み合わせて通しで検証する。
 * 実物はVectorModel・SnapshotAdapter・HistoryManager・GroupEditor・CompoundPathEditor・ShapeOrderEditor・ShapeInserter・ClipboardController。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { OperationMode } from '../../../js/common/core/InputModes.js';
import { collectClipBaseIds } from '../../../js/common/core/ClipGroupRules.js';
import { PLACE_KIND } from '../../../js/common/core/ItemPlaceRules.js';
import { SnapshotAdapter } from '../../../js/vector/edit/SnapshotAdapter.js';
import { GroupEditor } from '../../../js/vector/edit/GroupEditor.js';
import { CompoundPathEditor } from '../../../js/vector/edit/CompoundPathEditor.js';
import { ShapeOrderEditor } from '../../../js/vector/edit/ShapeOrderEditor.js';
import { ShapeInserter } from '../../../js/vector/edit/ShapeInserter.js';
import { ClipboardController } from '../../../js/vector/edit/ClipboardController.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Line } from '../../../js/common/shapes/Line.js';

/**
 * 実物をすべて組み合わせ、一番下の四角（0,0〜100,100）と上の四角（50,50〜150,150）を描き、2つをフォルダにまとめる。
 * @returns {Object} 実物の組と、図形・フォルダのid
 */
function setup() {
    const model = new VectorModel();
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => true });
    const history = new HistoryManager({
        capture: () => adapter.capture(),
        restore: (snapshot) => adapter.restore(snapshot)
    });
    const groupEditor = new GroupEditor({ model, editRecorder: history, getMode: () => OperationMode.SELECT });
    const roleEditor = new CompoundPathEditor({ model, editRecorder: history });
    const orderEditor = new ShapeOrderEditor({ model, editRecorder: history });
    const inserter = new ShapeInserter({ model, editRecorder: history });
    const clipboard = new ClipboardController({ model, inserter, deleteSelection: () => groupEditor.removeSelection() });

    const base = new Rect(0, 0, 100, 100, '#112233', 2, '#ff0000');
    const top = new Rect(50, 50, 150, 150, '#445566', 2, '#00ff00');
    const [baseId, topId] = model.addShapesWithNewIds([base, top]);
    model.setSelection([baseId, topId]);
    assert.equal(groupEditor.groupSelection(), true);
    const groupId = model.getItems()[0].id;
    return { model, history, groupEditor, roleEditor, orderEditor, inserter, clipboard, baseId, topId, groupId };
}

/**
 * フォルダだけを選んだ状態にする。
 * @param {VectorModel} model モデル
 * @param {Array<string>} shapeIds フォルダの中の図形のid
 * @param {string} groupId フォルダのid
 */
function selectGroup(model, shapeIds, groupId) {
    model.setSelection(shapeIds, { groupIds: [groupId] });
}

/**
 * 切り抜きの形のある層の数を返す。
 * @param {VectorModel} model モデル
 * @returns {number} 層の数
 */
function layerCount(model) {
    return model.getClipLayers().length;
}

describe('切り抜きの通し：切り替え・入れ替え・取り消し', () => {
    it('切り抜きの切り替えは1件で、取り消し・やり直しで戻る', () => {
        const { model, history, roleEditor, baseId, topId, groupId } = setup();
        assert.equal(layerCount(model), 0);

        assert.equal(roleEditor.toggleClip(groupId), true);
        assert.equal(model.getItems()[0].clip, true);
        assert.equal(layerCount(model), 1);
        assert.deepEqual(model.getClipLayers()[0].baseShapes.map((shape) => shape.id), [baseId]);
        assert.deepEqual(model.getClipLayers()[0].shapes.map((shape) => shape.id), [topId]);
        assert.deepEqual([...collectClipBaseIds(model.getItems())], [baseId]);

        assert.equal(history.undo(), true);
        assert.equal('clip' in model.getItems()[0], false);
        assert.equal(layerCount(model), 0);

        assert.equal(history.redo(), true);
        assert.equal(model.getItems()[0].clip, true);
        assert.equal(layerCount(model), 1);
    });

    it('複合パス⇔切り抜きの入れ替えは1件で、片方のキーが消える。取り消しで元の役割に戻る', () => {
        const { model, history, roleEditor, groupId } = setup();
        roleEditor.toggle(groupId);
        assert.equal(model.getItems()[0].compound, true);

        assert.equal(roleEditor.toggleClip(groupId), true);
        assert.equal(model.getItems()[0].clip, true);
        assert.equal('compound' in model.getItems()[0], false);
        assert.equal(model.getCompoundPaths().length, 0);
        assert.equal(layerCount(model), 1);

        assert.equal(roleEditor.toggle(groupId), true);
        assert.equal(model.getItems()[0].compound, true);
        assert.equal('clip' in model.getItems()[0], false);
        assert.equal(layerCount(model), 0);
        assert.equal(model.getCompoundPaths().length, 1);

        assert.equal(history.undo(), true);
        assert.equal(model.getItems()[0].clip, true);
        assert.equal('compound' in model.getItems()[0], false);
        assert.equal(layerCount(model), 1);
    });

    it('切り抜きを同じボタンでもう一度押すとふつうに戻る', () => {
        const { model, roleEditor, groupId } = setup();
        roleEditor.toggleClip(groupId);

        assert.equal(roleEditor.toggleClip(groupId), true);

        assert.equal('clip' in model.getItems()[0], false);
        assert.equal(layerCount(model), 0);
    });
});

describe('切り抜きの通し：まとめる・解除・削除', () => {
    it('まとめる・空のフォルダを足すと新しいフォルダはふつう。中に入るフォルダは切り抜きを保つ', () => {
        const { model, groupEditor, roleEditor, baseId, topId, groupId } = setup();
        roleEditor.toggleClip(groupId);

        selectGroup(model, [baseId, topId], groupId);
        assert.equal(groupEditor.groupSelection(), true);
        const outer = model.getItems()[0];
        assert.equal(outer.kind, 'group');
        assert.equal('clip' in outer, false);
        assert.equal('compound' in outer, false);
        assert.equal(outer.children[0].clip, true);
        assert.equal(layerCount(model), 1);

        assert.equal(groupEditor.addEmptyGroup({ selects: true }), true);
        const findEmpty = (list) => {
            for (const item of list) {
                if (item.kind !== 'group') {
                    continue;
                }
                if (item.children.length === 0) {
                    return item;
                }
                const found = findEmpty(item.children);
                if (found) {
                    return found;
                }
            }
            return null;
        };
        const empty = findEmpty(model.getItems());
        assert.notEqual(empty, null);
        assert.equal('clip' in empty, false);
        assert.equal('compound' in empty, false);
    });

    it('解除すると役割が消え、getClipLayers()が空になる。取り消しで戻る', () => {
        const { model, history, groupEditor, roleEditor, baseId, topId, groupId } = setup();
        roleEditor.toggleClip(groupId);
        selectGroup(model, [baseId, topId], groupId);

        assert.equal(groupEditor.ungroupSelection(), true);

        assert.deepEqual(model.getItems().map((item) => item.kind), ['shape', 'shape']);
        assert.equal(layerCount(model), 0);
        assert.equal(collectClipBaseIds(model.getItems()).size, 0);

        assert.equal(history.undo(), true);
        assert.equal(model.getItems()[0].clip, true);
        assert.equal(layerCount(model), 1);
    });

    it('フォルダを削除して取り消すと切り抜きごと戻る', () => {
        const { model, history, groupEditor, roleEditor, baseId, topId, groupId } = setup();
        roleEditor.toggleClip(groupId);
        selectGroup(model, [baseId, topId], groupId);

        assert.equal(groupEditor.removeSelection(), true);
        assert.equal(model.getItems().length, 0);
        assert.equal(layerCount(model), 0);

        assert.equal(history.undo(), true);
        assert.equal(model.getItems()[0].clip, true);
        assert.equal(layerCount(model), 1);
    });

    it('変えられない中身が残ってフォルダが残るときは、その切り抜きを受け継ぐ', () => {
        const { model, groupEditor, roleEditor, baseId, topId, groupId } = setup();
        roleEditor.toggleClip(groupId);
        model.setItemStates([{ id: topId, locked: true }]);
        selectGroup(model, [baseId, topId], groupId);

        assert.equal(groupEditor.removeSelection(), true);

        const rest = model.getItems()[0];
        assert.equal(rest.kind, 'group');
        assert.equal(rest.clip, true);
        assert.deepEqual(rest.children.map((child) => child.shape.id), [topId]);
    });
});

describe('切り抜きの通し：コピー・貼り付け・複製', () => {
    it('フォルダごとのコピー・貼り付けで切り抜きのまま新しいidで入り、新しいフォルダも効く。1回の取り消しで消える', () => {
        const { model, history, roleEditor, clipboard, baseId, topId, groupId } = setup();
        roleEditor.toggleClip(groupId);
        selectGroup(model, [baseId, topId], groupId);

        assert.equal(clipboard.copy(), true);
        assert.equal(clipboard.paste(), true);

        const groups = model.getItems().filter((item) => item.kind === 'group');
        assert.equal(groups.length, 2);
        assert.equal(groups[1].clip, true);
        assert.notEqual(groups[1].id, groupId);
        assert.equal(layerCount(model), 2);
        assert.equal(collectClipBaseIds(model.getItems()).size, 2);

        assert.equal(history.undo(), true);
        assert.equal(layerCount(model), 1);
    });

    it('複製でも切り抜きのまま入る', () => {
        const { model, roleEditor, clipboard, baseId, topId, groupId } = setup();
        roleEditor.toggleClip(groupId);
        selectGroup(model, [baseId, topId], groupId);

        assert.equal(clipboard.duplicate(), true);

        const groups = model.getItems().filter((item) => item.kind === 'group');
        assert.equal(groups.length, 2);
        assert.equal(groups[1].clip, true);
        assert.equal(layerCount(model), 2);
    });
});

describe('切り抜きの通し：並べ替え・出し入れ', () => {
    it('一番下が入れ替わると新しい一番下が形を貸す（下線も移る）', () => {
        const { model, history, roleEditor, orderEditor, baseId, topId, groupId } = setup();
        roleEditor.toggleClip(groupId);

        assert.equal(orderEditor.moveTo([topId], { kind: PLACE_KIND.BELOW, id: baseId }), true);

        assert.deepEqual([...collectClipBaseIds(model.getItems())], [topId]);
        assert.deepEqual(model.getClipLayers()[0].baseShapes.map((shape) => shape.id), [topId]);
        assert.deepEqual(model.getClipLayers()[0].shapes.map((shape) => shape.id), [baseId]);
        assert.equal(model.getItems()[0].clip, true);

        assert.equal(history.undo(), true);
        assert.deepEqual([...collectClipBaseIds(model.getItems())], [baseId]);
    });

    it('直線が一番下になると効かなくなり、戻すと効く', () => {
        const { model, history, roleEditor, orderEditor, baseId, groupId } = setup();
        roleEditor.toggleClip(groupId);
        const [lineId] = model.addShapesWithNewIds([new Line(0, 0, 100, 0, '#000000', 2)]);

        assert.equal(orderEditor.moveTo([lineId], { kind: PLACE_KIND.BELOW, id: baseId }), true);

        assert.equal(model.getItems()[0].clip, true, '役割のキーは保つ');
        assert.equal(layerCount(model), 0);
        assert.equal(collectClipBaseIds(model.getItems()).size, 0);

        assert.equal(history.undo(), true);
        assert.equal(layerCount(model), 1);
    });

    it('フォルダへ入れる・出すで役割を保ち、入れた図形も切り抜かれる', () => {
        const { model, roleEditor, orderEditor, groupId } = setup();
        roleEditor.toggleClip(groupId);
        const [otherId] = model.addShapesWithNewIds([new Rect(10, 10, 60, 60, '#000000', 2, '#0000ff')]);

        assert.equal(orderEditor.moveTo([otherId], { kind: PLACE_KIND.INSIDE, id: groupId }), true);
        assert.equal(model.getItems()[0].clip, true);
        assert.equal(model.getClipLayers()[0].shapes.length, 2);

        assert.equal(orderEditor.moveTo([otherId], { kind: PLACE_KIND.ABOVE, id: groupId }), true);
        assert.equal(model.getItems()[0].clip, true);
        assert.equal(model.getClipLayers()[0].shapes.length, 1);
    });
});

describe('切り抜きの通し：表示の切り替え', () => {
    it('一番下を隠すと形が無くなり下線も消える（上のアイテムは切り抜きの層に残る）。表示に戻すと元に戻る', () => {
        const { model, roleEditor, baseId, groupId } = setup();
        roleEditor.toggleClip(groupId);

        model.setItemStates([{ id: baseId, visible: false }]);
        assert.equal(collectClipBaseIds(model.getItems()).size, 0);
        assert.deepEqual(model.getClipLayers().map((layer) => layer.baseShapes.length), [0]);

        model.setItemStates([{ id: baseId, visible: true }]);
        assert.deepEqual([...collectClipBaseIds(model.getItems())], [baseId]);
        assert.equal(model.getClipLayers()[0].baseShapes.length, 1);
    });
});
