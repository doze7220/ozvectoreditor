/**
 * 責務: GroupEditorの照会（canGroupSelection・canUngroupSelection）が、キーの経路（groupSelection・ungroupSelection）の結果と一致すること、
 * 照会が記録先・入れ子・選択を変えないことを、操作モードと選択の組み合わせで検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GroupEditor } from '../../../js/vector/edit/GroupEditor.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { OperationMode } from '../../../js/common/core/InputModes.js';
import { Line } from '../../../js/common/shapes/Line.js';

/**
 * 図形のアイテムを作る。
 * @param {string} id 図形のid
 * @returns {Object} 図形のアイテム
 */
function s(id) {
    const line = new Line(0, 0, 10, 0, '#000000', 1);
    line.id = id;
    return { kind: 'shape', shape: line };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id フォルダのid
 * @param {Array<Object>} children 中身
 * @returns {Object} フォルダのアイテム
 */
function g(id, children) {
    return { kind: 'group', id, children };
}

/** 選択の一覧（items・shapeIds・groupIds）。 */
const SELECTIONS = {
    '選択なし': { items: [s('a'), s('b')], shapeIds: [], groupIds: [] },
    '図形': { items: [s('a'), s('b')], shapeIds: ['a'], groupIds: [] },
    'フォルダ': { items: [g('g1', [s('a'), s('b')]), s('c')], shapeIds: ['a', 'b'], groupIds: ['g1'] },
    'フォルダと図形': { items: [g('g1', [s('a')]), s('b')], shapeIds: ['a', 'b'], groupIds: ['g1'] },
    '入れ子のフォルダ': { items: [g('g1', [g('g2', [s('a')]), s('b')])], shapeIds: ['a', 'b'], groupIds: ['g1', 'g2'] },
    'フォルダの中の図形だけ': { items: [g('g1', [s('a'), s('b')])], shapeIds: ['a'], groupIds: [] }
};

const MODES = [OperationMode.SELECT, OperationMode.VERTEX, OperationMode.CREATE];

/**
 * 実物のモデルと偽の記録先でGroupEditorを作り、選択を設定する。
 * @param {Object} selection 選択（items・shapeIds・groupIds）
 * @param {string} mode 操作モード
 * @returns {{ model: VectorModel, editor: GroupEditor, calls: Array<string> }} 組み合わせと記録先の呼び出しの記録
 */
function setup({ items, shapeIds, groupIds }, mode) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    model.setSelection(shapeIds, { groupIds, keepsCollapsed: true });
    const calls = [];
    const editRecorder = { beginEdit: () => calls.push('beginEdit'), commitEdit: () => calls.push('commitEdit') };
    return { model, editor: new GroupEditor({ model, editRecorder, getMode: () => mode }), calls };
}

/**
 * 入れ子と選択を文字列にする。
 * @param {VectorModel} model モデル
 * @returns {string} 状態の文字列
 */
function stateOf(model) {
    return JSON.stringify([DocumentSerializer.serialize(model.getItems()), model.getSelectedIds(), model.getSelectedGroupIds()]);
}

describe('GroupEditor 照会: キーの経路と一致する', () => {
    for (const mode of MODES) {
        for (const [name, selection] of Object.entries(SELECTIONS)) {
            it(`${mode}・${name}: canGroupSelection()はgroupSelection()の結果と一致する`, () => {
                const expected = setup(selection, mode).editor.groupSelection();
                assert.equal(setup(selection, mode).editor.canGroupSelection(), expected);
            });
            it(`${mode}・${name}: canUngroupSelection()はungroupSelection()の結果と一致する`, () => {
                const expected = setup(selection, mode).editor.ungroupSelection();
                assert.equal(setup(selection, mode).editor.canUngroupSelection(), expected);
            });
        }
    }

    it('選択モードで図形を選べばまとめられるが、解除はできない', () => {
        const { editor } = setup(SELECTIONS['図形'], OperationMode.SELECT);
        assert.equal(editor.canGroupSelection(), true);
        assert.equal(editor.canUngroupSelection(), false);
    });

    it('選択モードでフォルダを選べば解除できる。頂点の選択・図形作成のモードでは両方とも偽', () => {
        assert.equal(setup(SELECTIONS['フォルダ'], OperationMode.SELECT).editor.canUngroupSelection(), true);
        for (const mode of [OperationMode.VERTEX, OperationMode.CREATE]) {
            const { editor } = setup(SELECTIONS['フォルダ'], mode);
            assert.equal(editor.canGroupSelection(), false);
            assert.equal(editor.canUngroupSelection(), false);
        }
    });
});

describe('GroupEditor 照会: 何も変えない', () => {
    for (const mode of MODES) {
        for (const [name, selection] of Object.entries(SELECTIONS)) {
            it(`${mode}・${name}: 記録先を呼ばず、入れ子・選択を変えない`, () => {
                const { model, editor, calls } = setup(selection, mode);
                const before = stateOf(model);
                editor.canGroupSelection();
                editor.canUngroupSelection();
                assert.deepEqual(calls, []);
                assert.equal(stateOf(model), before);
            });
        }
    }
});
