/**
 * 責務: ShapeOrderEditorの照会（canApply）が、キーの経路（apply）の結果と一致すること、未知の操作でErrorになること、
 * 照会が記録先・モデルの変更を呼ばないことを、4操作と選択の組み合わせで検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ShapeOrderEditor } from '../../../js/vector/edit/ShapeOrderEditor.js';
import { ShapeOrderOperation } from '../../../js/common/edit/ShapeOrderRules.js';
import { ITEM_KIND } from '../../../js/common/core/ItemTreeRules.js';

const OPS = Object.values(ShapeOrderOperation);

/**
 * 図形のアイテムを作る。
 * @param {string} id 図形のid
 * @returns {Object} 図形のアイテム
 */
const s = (id) => ({ kind: ITEM_KIND.SHAPE, shape: { id } });

/**
 * フォルダのアイテムを作る。
 * @param {string} id フォルダのid
 * @param {Array<Object>} children 中身
 * @returns {Object} フォルダのアイテム
 */
const g = (id, children) => ({ kind: ITEM_KIND.GROUP, id, children });

/** 選択の一覧（items・shapeIds・groupIds）。先頭が最背面。 */
const SELECTIONS = {
    '選択なし': { items: [s('a'), s('b'), s('c')], shapeIds: [], groupIds: [] },
    '最前面の図形': { items: [s('a'), s('b'), s('c')], shapeIds: ['c'], groupIds: [] },
    '最背面の図形': { items: [s('a'), s('b'), s('c')], shapeIds: ['a'], groupIds: [] },
    '途中の図形': { items: [s('a'), s('b'), s('c')], shapeIds: ['b'], groupIds: [] },
    '全部': { items: [s('a'), s('b'), s('c')], shapeIds: ['a', 'b', 'c'], groupIds: [] },
    'フォルダの中の図形': { items: [g('g1', [s('a'), s('b')]), s('c')], shapeIds: ['b'], groupIds: [] },
    'フォルダ': { items: [s('a'), g('g1', [s('b'), s('c')])], shapeIds: ['b', 'c'], groupIds: ['g1'] }
};

/**
 * 偽のモデルと呼び出しの記録つきの偽の記録先でShapeOrderEditorを作る。
 * @param {Object} selection 選択（items・shapeIds・groupIds）
 * @returns {{ editor: ShapeOrderEditor, calls: Array<string> }} 手順と呼び出しの記録
 */
function setup({ items, shapeIds, groupIds }) {
    const calls = [];
    const model = {
        getItems: () => items,
        getSelectedGroupIds: () => groupIds,
        isSelected: (id) => shapeIds.includes(id),
        rearrangeItems: () => { calls.push('rearrangeItems'); return true; }
    };
    const editRecorder = { beginEdit: () => calls.push('beginEdit'), commitEdit: () => calls.push('commitEdit') };
    return { editor: new ShapeOrderEditor({ model, editRecorder }), calls };
}

describe('ShapeOrderEditor 照会: canApply', () => {
    for (const op of OPS) {
        for (const [name, selection] of Object.entries(SELECTIONS)) {
            it(`${op}・${name}: canApply()はapply()の結果と一致する`, () => {
                const expected = setup(selection).editor.apply(op);
                assert.equal(setup(selection).editor.canApply(op), expected);
            });
        }
    }

    it('最前面の図形は最前面へ・前へが偽、後ろへ・最背面へが真', () => {
        const { editor } = setup(SELECTIONS['最前面の図形']);
        assert.equal(editor.canApply(ShapeOrderOperation.BRING_TO_FRONT), false);
        assert.equal(editor.canApply(ShapeOrderOperation.BRING_FORWARD), false);
        assert.equal(editor.canApply(ShapeOrderOperation.SEND_BACKWARD), true);
        assert.equal(editor.canApply(ShapeOrderOperation.SEND_TO_BACK), true);
    });

    it('選択なし・全部はどの操作も偽', () => {
        for (const name of ['選択なし', '全部']) {
            const { editor } = setup(SELECTIONS[name]);
            OPS.forEach((op) => assert.equal(editor.canApply(op), false));
        }
    });

    it('未知の操作はErrorをthrowし、記録先を呼ばない', () => {
        const { editor, calls } = setup(SELECTIONS['途中の図形']);
        assert.throws(() => editor.canApply('unknown'), Error);
        assert.throws(() => editor.apply('unknown'), Error);
        assert.deepEqual(calls, []);
    });
});

describe('ShapeOrderEditor 照会: 何も呼ばない', () => {
    for (const [name, selection] of Object.entries(SELECTIONS)) {
        it(`${name}: canApply()は記録先・rearrangeItemsを呼ばない`, () => {
            const { editor, calls } = setup(selection);
            OPS.forEach((op) => editor.canApply(op));
            assert.deepEqual(calls, []);
        });
    }
});
