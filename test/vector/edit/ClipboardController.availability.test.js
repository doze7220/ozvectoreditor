/**
 * 責務: ClipboardControllerの照会（canCopy・canCut）が、キーの経路（copy・duplicate・cut）の受理と一致すること、
 * 照会が図形・選択・クリップボードを変えないこと、canDeleteSelectionを省いたときの既定を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { SnapshotAdapter } from '../../../js/vector/edit/SnapshotAdapter.js';
import { ShapeInserter } from '../../../js/vector/edit/ShapeInserter.js';
import { ClipboardController } from '../../../js/vector/edit/ClipboardController.js';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { Line } from '../../../js/common/shapes/Line.js';

/**
 * 図形のアイテムを作る（水平な直線）。
 * @param {string} id 図形のid
 * @param {Object} [extra] 追加の属性（visible・locked）
 * @returns {Object} 図形のアイテム
 */
function s(id, extra = {}) {
    const line = new Line(0, 0, 10, 0, '#112233', 2);
    line.id = id;
    return { kind: 'shape', shape: line, name: id, ...extra };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id フォルダのid
 * @param {Array<Object>} children 中身
 * @param {Object} [extra] 追加の属性（visible・locked）
 * @returns {Object} フォルダのアイテム
 */
function g(id, children, extra = {}) {
    return { kind: 'group', id, name: id, children, ...extra };
}

/**
 * 実物のモデル・記録先・追加処理と、注入の偽物を組み合わせたClipboardControllerを作り、選択を設定する。
 * @param {Object} scenario 状態（items・shapeIds・groupIds）
 * @param {Object} [options] オプション
 * @param {boolean} [options.accepts] 削除の偽物の受理（省けばcanDeleteSelectionを渡さない）
 * @returns {{ model: VectorModel, clipboard: ClipboardController, history: HistoryManager, deleteCalls: () => number }} 組み合わせ
 */
function setup({ items, shapeIds, groupIds }, { accepts } = {}) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => true });
    const history = new HistoryManager({
        capture: () => adapter.capture(),
        restore: (snapshot) => adapter.restore(snapshot)
    });
    const inserter = new ShapeInserter({ model, editRecorder: history, insertsAtTarget: true });
    let deletes = 0;
    const deps = { model, inserter, deleteSelection: () => { deletes += 1; return accepts !== false; } };
    if (accepts !== undefined) {
        deps.canDeleteSelection = () => accepts;
    }
    const clipboard = new ClipboardController(deps);
    model.setSelection(shapeIds, { groupIds, keepsCollapsed: true });
    return { model, clipboard, history, deleteCalls: () => deletes };
}

/** 照会と実行を比べる状態の一覧。 */
const SCENARIOS = {
    '選択なし': { items: [s('A'), s('B')], shapeIds: [], groupIds: [] },
    '図形': { items: [s('A'), s('B')], shapeIds: ['A'], groupIds: [] },
    'フォルダ': { items: [g('G', [s('A'), s('B')])], shapeIds: ['A', 'B'], groupIds: ['G'] },
    '空のフォルダ': { items: [g('G', []), s('A')], shapeIds: [], groupIds: ['G'] },
    'ロックした図形だけ': { items: [s('A', { locked: true }), s('B')], shapeIds: ['A'], groupIds: [] },
    '隠した図形だけ': { items: [s('A', { visible: false }), s('B')], shapeIds: ['A'], groupIds: [] },
    '隠した図形と変えられる図形': { items: [s('A', { visible: false }), s('B'), s('C', { locked: true })], shapeIds: ['A', 'B', 'C'], groupIds: [] }
};

/**
 * 状態を文字列にして比べやすくする（図形一式・選択・クリップボードの有無）。
 * @param {Object} env setupの戻り値
 * @returns {string} 状態の文字列
 */
function stateOf({ model, clipboard }) {
    return JSON.stringify([
        DocumentSerializer.serialize(model.getItems()),
        model.getSelectedIds(),
        model.getSelectedGroupIds(),
        clipboard.isEmpty()
    ]);
}

describe('ClipboardController 照会: canCopy', () => {
    for (const [name, scenario] of Object.entries(SCENARIOS)) {
        it(`${name}: canCopy()はcopy()の結果と一致する`, () => {
            const expected = setup(scenario).clipboard.copy();
            assert.equal(setup(scenario).clipboard.canCopy(), expected);
        });
        it(`${name}: canCopy()はduplicate()の結果と一致する`, () => {
            const expected = setup(scenario).clipboard.duplicate();
            assert.equal(setup(scenario).clipboard.canCopy(), expected);
        });
    }

    it('選択なしは偽、図形を選べば真', () => {
        assert.equal(setup(SCENARIOS['選択なし']).clipboard.canCopy(), false);
        assert.equal(setup(SCENARIOS['図形']).clipboard.canCopy(), true);
    });
});

describe('ClipboardController 照会: canCut', () => {
    for (const accepts of [true, false]) {
        for (const [name, scenario] of Object.entries(SCENARIOS)) {
            it(`${name}（削除が${accepts ? '受理' : '不受理'}）: canCut()はcut()の結果と一致する`, () => {
                const expected = setup(scenario, { accepts }).clipboard.cut();
                assert.equal(setup(scenario, { accepts }).clipboard.canCut(), expected);
            });
        }
    }

    it('ロックした図形だけは写すものが無いので、削除が受理でも偽', () => {
        assert.equal(setup(SCENARIOS['ロックした図形だけ'], { accepts: true }).clipboard.canCut(), false);
    });

    it('canDeleteSelectionを省くと既定は真（写すものがあれば真）', () => {
        assert.equal(setup(SCENARIOS['図形']).clipboard.canCut(), true);
        assert.equal(setup(SCENARIOS['選択なし']).clipboard.canCut(), false);
    });

    it('canCut()はdeleteSelectionを呼ばない', () => {
        const env = setup(SCENARIOS['図形'], { accepts: true });
        env.clipboard.canCut();
        assert.equal(env.deleteCalls(), 0);
    });
});

describe('ClipboardController 照会: 状態を変えない', () => {
    for (const [name, scenario] of Object.entries(SCENARIOS)) {
        it(`${name}: canCopy()・canCut()は図形・選択・クリップボード・履歴を変えない`, () => {
            const env = setup(scenario, { accepts: true });
            const before = stateOf(env);
            env.clipboard.canCopy();
            env.clipboard.canCut();
            assert.equal(stateOf(env), before);
            assert.equal(env.history.canUndo(), false);
            assert.equal(env.deleteCalls(), 0);
        });
    }
});
