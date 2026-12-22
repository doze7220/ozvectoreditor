/**
 * 責務: ShapeOpacityEditor（不透明度の欄のスライダーの途中の見た目・確定、数字の欄の確定、履歴の積み方）の振る舞いを検証する。
 * 実物のVectorModel・SnapshotAdapter・HistoryManagerと組み合わせて確かめる。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ShapeOpacityEditor } from '../../../js/vector/edit/ShapeOpacityEditor.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { SnapshotAdapter } from '../../../js/vector/edit/SnapshotAdapter.js';
import { Line } from '../../../js/common/shapes/Line.js';

/**
 * 図形のアイテムを作る。
 * @param {string} id 図形のid
 * @param {Object} [extra] 足すキー
 * @returns {Object} 図形のアイテム
 */
function s(id, extra = {}) {
    const line = new Line(0, 0, 10, 0, '#000000', 1);
    line.id = id;
    return { kind: 'shape', shape: line, ...extra };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id フォルダのid
 * @param {Object[]} children 中身
 * @param {Object} [extra] 足すキー
 * @returns {Object} フォルダのアイテム
 */
const g = (id, children, extra = {}) => ({ kind: 'group', id, children, ...extra });

/**
 * 実物を組み合わせる。
 * @param {Object[]} items 入れるアイテム
 * @param {string[]} selectedIds 選択する図形id
 * @returns {{ model: VectorModel, history: HistoryManager, editor: ShapeOpacityEditor }} 組み合わせた実物
 */
function setup(items, selectedIds) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => true });
    const history = new HistoryManager({
        capture: () => adapter.capture(),
        restore: (snapshot) => adapter.restore(snapshot)
    });
    const editor = new ShapeOpacityEditor({ model, editRecorder: history });
    model.setSelection(selectedIds);
    return { model, history, editor };
}

/**
 * 図形idごとの効く値（100はキーなしなので100）を返す。
 * @param {VectorModel} model モデル
 * @param {string[]} ids 図形id
 * @returns {number[]} 不透明度
 */
function values(model, ids) {
    const map = model.getShapeOpacities();
    return ids.map((id) => map.get(model.getShapes().find((shape) => shape.id === id)) ?? 100);
}

/**
 * フォルダの行の不透明度（100はキーなしなので100）を返す。
 * @param {VectorModel} model モデル
 * @param {string} id フォルダのid
 * @returns {number} 不透明度
 */
function folderOpacity(model, id) {
    const find = (list) => {
        for (const item of list) {
            if (item.kind === 'group') {
                if (item.id === id) return item;
                const hit = find(item.children);
                if (hit) return hit;
            }
        }
        return null;
    };
    return find(model.getItems())?.opacity ?? 100;
}

/**
 * 取り消せる回数を数える（取り消しを繰り返し、戻した回数を返す）。
 * @param {HistoryManager} history 履歴
 * @returns {number} 取り消せた回数
 */
function countUndo(history) {
    let n = 0;
    while (history.canUndo()) {
        history.undo();
        n++;
    }
    return n;
}

describe('ShapeOpacityEditor', () => {
    it('スライダーの途中の値は何度映しても履歴0件', () => {
        const { model, history, editor } = setup([s('a'), s('b')], ['a', 'b']);
        assert.equal(editor.previewOpacity('80'), true);
        assert.equal(editor.previewOpacity('50'), true);
        assert.equal(editor.previewOpacity('30'), true);
        assert.deepEqual(values(model, ['a', 'b']), [30, 30]);
        assert.equal(history.canUndo(), false);
    });

    it('離すと1件で確定し、取り消しで引く前の値に戻る', () => {
        const { model, history, editor } = setup([s('a', { opacity: 70 }), s('b')], ['a', 'b']);
        editor.previewOpacity('60');
        editor.previewOpacity('20');
        assert.equal(editor.commitPreview(), true);
        assert.deepEqual(values(model, ['a', 'b']), [20, 20]);
        assert.equal(countUndo(history), 1);
        assert.deepEqual(values(model, ['a', 'b']), [70, 100]);
    });

    it('元と同じ値で確定すると0件', () => {
        const { model, history, editor } = setup([s('a', { opacity: 70 })], ['a']);
        editor.previewOpacity('10');
        editor.previewOpacity('70');
        assert.equal(editor.commitPreview(), false);
        assert.deepEqual(values(model, ['a']), [70]);
        assert.equal(history.canUndo(), false);
    });

    it('途中のセッションが無い確定は何もしない', () => {
        const { history, editor } = setup([s('a')], ['a']);
        assert.equal(editor.commitPreview(), false);
        assert.equal(history.canUndo(), false);
    });

    it('2回呼んでも2回目は記録しない', () => {
        const { history, editor } = setup([s('a')], ['a']);
        editor.previewOpacity('40');
        assert.equal(editor.commitPreview(), true);
        assert.equal(editor.commitPreview(), false);
        assert.equal(countUndo(history), 1);
    });

    it('数字の欄の確定で1件、同じ値は0件', () => {
        const { model, history, editor } = setup([s('a', { opacity: 50 })], ['a']);
        assert.equal(editor.setOpacity('50'), true);
        assert.equal(history.canUndo(), false);
        assert.equal(editor.setOpacity('25'), true);
        assert.deepEqual(values(model, ['a']), [25]);
        assert.equal(countUndo(history), 1);
        assert.deepEqual(values(model, ['a']), [50]);
    });

    it('数字の欄は四捨五入・範囲に収める', () => {
        const { model, editor } = setup([s('a')], ['a']);
        editor.setOpacity('33.6');
        assert.deepEqual(values(model, ['a']), [34]);
        editor.setOpacity('-5');
        assert.deepEqual(values(model, ['a']), [0]);
        editor.setOpacity('500');
        assert.deepEqual(values(model, ['a']), [100]);
    });

    it('読めない入力はfalseで値が変わらない', () => {
        const { model, history, editor } = setup([s('a', { opacity: 50 })], ['a']);
        assert.equal(editor.setOpacity('abc'), false);
        assert.equal(editor.setOpacity(''), false);
        assert.equal(editor.previewOpacity('abc'), false);
        assert.deepEqual(values(model, ['a']), [50]);
        assert.equal(history.canUndo(), false);
    });

    it('未確定のスライダーがあるとき数字の欄の確定は先にそれを確定する', () => {
        const { model, history, editor } = setup([s('a')], ['a']);
        editor.previewOpacity('60');
        assert.equal(editor.setOpacity('30'), true);
        assert.deepEqual(values(model, ['a']), [30]);
        assert.equal(countUndo(history), 2);
        assert.deepEqual(values(model, ['a']), [100]);
    });

    it('複合パスの中の図形だけを選ぶと押せない', () => {
        const { model, history, editor } = setup([g('c', [s('inC')], { compound: true })], ['inC']);
        assert.equal(editor.getView().enabled, false);
        assert.equal(editor.previewOpacity('10'), false);
        assert.equal(editor.setOpacity('10'), false);
        assert.deepEqual(values(model, ['inC']), [100]);
        assert.equal(history.canUndo(), false);
    });

    it('フォルダを選ぶとフォルダの値を変え、中の図形の値は変えない（1件。取り消しで戻る）', () => {
        const { model, history, editor } = setup([g('n', [s('x', { opacity: 60 })], { opacity: 90 })], []);
        model.setSelection(['x'], { groupIds: ['n'] });
        assert.equal(editor.getView().enabled, true);
        assert.equal(editor.setOpacity('10'), true);
        assert.equal(folderOpacity(model, 'n'), 10);
        assert.deepEqual(values(model, ['x']), [60]);
        assert.equal(countUndo(history), 1);
        assert.equal(folderOpacity(model, 'n'), 90);
    });

    it('フォルダと外の図形を一緒に選んで確定すると両方がその値になり1件、取り消しで両方戻る', () => {
        const { model, history, editor } = setup([g('n', [s('x')], { opacity: 90 }), s('a', { opacity: 20 })], ['a']);
        model.setSelection(['x', 'a'], { groupIds: ['n'] });
        assert.deepEqual(editor.getView(), { enabled: true, value: null, mixed: true, sliderValue: 100 });
        editor.setOpacity('55');
        assert.equal(folderOpacity(model, 'n'), 55);
        assert.deepEqual(values(model, ['a']), [55]);
        assert.equal(countUndo(history), 1);
        assert.equal(folderOpacity(model, 'n'), 90);
        assert.deepEqual(values(model, ['a']), [20]);
    });

    it('スライダーの途中の値はフォルダにも映り、離すと1件', () => {
        const { model, history, editor } = setup([g('n', [s('x')], { opacity: 80 })], []);
        model.setSelection(['x'], { groupIds: ['n'] });
        editor.previewOpacity('50');
        editor.previewOpacity('30');
        assert.equal(folderOpacity(model, 'n'), 30);
        assert.equal(history.canUndo(), false);
        assert.equal(editor.commitPreview(), true);
        assert.equal(countUndo(history), 1);
        assert.equal(folderOpacity(model, 'n'), 80);
    });

    it('ロックしたフォルダだけを選ぶと押せない', () => {
        const { model, editor } = setup([g('n', [s('x')], { locked: true })], []);
        model.setSelection(['x'], { groupIds: ['n'] });
        assert.equal(editor.getView().enabled, false);
        assert.equal(editor.setOpacity('10'), false);
        assert.equal(folderOpacity(model, 'n'), 100);
    });

    it('途中で選択が変わったら確定しても記録しない', () => {
        const { model, history, editor } = setup([g('n', [s('x')]), s('a')], ['a']);
        editor.previewOpacity('20');
        model.setSelection(['x'], { groupIds: ['n'] });
        assert.equal(editor.commitPreview(), false);
        assert.equal(history.canUndo(), false);
    });

    it('ロック・隠した図形は対象外', () => {
        const { model, editor } = setup([s('a'), s('hid', { visible: false }), s('lock', { locked: true })], ['a', 'hid', 'lock']);
        editor.setOpacity('40');
        assert.deepEqual(values(model, ['a', 'hid', 'lock']), [40, 100, 100]);
    });

    it('値がそろわないと混在で、変えると対象すべてがその値になる', () => {
        const { model, editor } = setup([s('a', { opacity: 10 }), s('b'), s('c', { opacity: 90 })], ['a', 'b', 'c']);
        assert.deepEqual(editor.getView(), { enabled: true, value: null, mixed: true, sliderValue: 100 });
        editor.setOpacity('55');
        assert.deepEqual(values(model, ['a', 'b', 'c']), [55, 55, 55]);
        assert.deepEqual(editor.getView(), { enabled: true, value: 55, mixed: false, sliderValue: 55 });
    });

    it('確定の前に図形が消えたら記録しない', () => {
        const { model, history, editor } = setup([s('a'), s('b')], ['a', 'b']);
        editor.previewOpacity('20');
        model.deleteShapes(['a']);
        assert.equal(editor.commitPreview(), false);
        assert.equal(history.canUndo(), false);
        assert.equal(editor.commitPreview(), false);
    });
});
