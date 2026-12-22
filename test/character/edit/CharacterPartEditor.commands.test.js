/**
 * 責務：CharacterPartEditor の複製・削除・重なり順・並びの適用・表示・名前の手順（履歴の1件・選択の写しと戻し・自動保存・受け付けない場合）を、実物の CharacterLibrary・HistoryManager・CharacterPartSelection と偽の保存先で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterPartEditor } from '../../../js/character/edit/CharacterPartEditor.js';
import { CharacterLibrary } from '../../../js/character/edit/CharacterLibrary.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { CharacterPartSelection } from '../../../js/character/core/CharacterPartSelection.js';
import { normalizeItemName } from '../../../js/common/core/ItemAttributeRules.js';
import { PASTE_OFFSET_STEP } from '../../../js/vector/edit/ClipboardController.js';
import * as serializer from '../../../js/character/io/CharacterSerializer.js';
import { releaseCharacterAnchors } from '../../../js/character/core/CharacterAnchorRules.js';
import { toCanvasNameKey } from '../../../js/common/io/DocumentFileIO.js';

const AUTOSAVE_MS = 500;

/**
 * 保存先から読んだままの形のキャラクターの記録を作る。
 * @param {string} id - 識別子
 * @param {object[]} parts - パーツ
 * @returns {object}
 */
function rec(id, parts) {
    return { id, name: id, projectId: 'p1', updatedAt: 0, document: { format: 'oz-vector-editor-character', version: 1, parts } };
}

/**
 * パーツを作る。
 * @param {string} id - 識別子
 * @param {object} [extra] - 上書きする項目
 * @returns {object}
 */
function part(id, extra = {}) {
    return { ...serializer.createPart({ id, canvasId: `cv-${id}`, canvasName: `名前${id}`, x: 10, y: 20 }), ...extra };
}

/**
 * 偽の保存先を作る。
 * @param {object[]} records - 初期の記録
 * @returns {object}
 */
function createFakeStorage(records) {
    const state = { putCalls: [] };
    return {
        state,
        open: () => Promise.resolve(),
        getAllRecords: () => Promise.resolve(records.map((record) => structuredClone(record))),
        getLastOpenedIds: () => Promise.resolve({}),
        putRecord: (record) => { state.putCalls.push(structuredClone(record)); return Promise.resolve(); },
        deleteRecords: () => Promise.resolve(),
        setLastOpenedIds: () => Promise.resolve()
    };
}

/**
 * 実物を組み立てる。
 * @param {object[]} [records] - 初期の記録
 * @param {{loading?: boolean}} [options] - 読み込み中にするか
 * @returns {Promise<object>}
 */
async function setup(records = [rec('c-a', [part('a'), part('b'), part('c')]), rec('c-b', [])], options = {}) {
    const storage = createFakeStorage(records);
    const library = new CharacterLibrary({ storage, serializer, toNameKey: toCanvasNameKey, switchProject: () => Promise.resolve(true) });
    const canvasState = { loading: false, canvases: [] };
    const holder = {};
    const history = new HistoryManager({ capture: () => holder.editor.capture(), restore: (snapshot) => holder.editor.restore(snapshot) });
    const selection = new CharacterPartSelection();
    const editor = new CharacterPartEditor({
        characterLibrary: library, historyManager: history, createPart: serializer.createPart,
        readCanvasState: () => canvasState, selection, normalizeName: normalizeItemName, duplicateOffset: PASTE_OFFSET_STEP,
        releaseCharacterAnchors
    });
    holder.editor = editor;
    library.onChange(() => editor.handleLibraryChange());
    library.handleCanvasLibraryChange({
        loading: options.loading === true, busy: false, canManage: true, openCanvasName: 'x',
        projects: [{ id: 'p1', name: 'G', isOpen: true, deletable: true }], project: { id: 'p1', name: 'G', deletable: true }
    });
    await library.start();
    return { storage, library, history, editor, selection };
}

/**
 * 書き込みの完了を待つ。
 * @returns {Promise<void>}
 */
function flush() {
    return new Promise((resolve) => setImmediate(resolve));
}

/**
 * エディタのパーツの識別子（並びの順）を返す。
 * @param {object} editor - CharacterPartEditor
 * @returns {string[]}
 */
function ids(editor) {
    return editor.getParts().map((p) => p.id);
}

describe('CharacterPartEditor 複製', () => {
    it('選んだパーツの写しが元のすぐ手前（直後）に入り、20ずれて、写しが選ばれる。隠したパーツも', async () => {
        const records = [rec('c-a', [part('a'), part('b', { visible: false }), part('c')])];
        const { editor, selection } = await setup(records);
        selection.setSelectedIds(['b']);
        assert.equal(editor.duplicateSelected(), true);
        const parts = editor.getParts();
        assert.equal(parts.length, 4);
        assert.deepEqual([parts[0].id, parts[1].id, parts[3].id], ['a', 'b', 'c']);
        assert.equal(parts[2].canvasId, 'cv-b');
        assert.equal(parts[2].x, 10 + PASTE_OFFSET_STEP);
        assert.equal(parts[2].y, 20 + PASTE_OFFSET_STEP);
        assert.equal(parts[2].visible, false);
        assert.deepEqual(selection.getSelectedIds(), [parts[2].id]);
    });

    it('1件で取り消し・やり直しでき、中身と選択が戻る', async () => {
        const { editor, selection, history } = await setup();
        selection.setSelectedIds(['a', 'c']);
        editor.duplicateSelected();
        assert.equal(editor.getParts().length, 5);
        editor.undo();
        assert.deepEqual(ids(editor), ['a', 'b', 'c']);
        assert.deepEqual(selection.getSelectedIds(), ['a', 'c']);
        assert.equal(history.canUndo(), false);
        editor.redo();
        assert.equal(editor.getParts().length, 5);
        assert.equal(selection.getSelectedIds().length, 2);
    });

    it('選んでいないときは何もしない', async () => {
        const { editor, history } = await setup();
        assert.equal(editor.duplicateSelected(), false);
        assert.equal(history.canUndo(), false);
    });
});

describe('CharacterPartEditor 削除', () => {
    it('選んだパーツ（隠した物も）を消して選択を空にし、元のキャンバスには触れない', async () => {
        const records = [rec('c-a', [part('a'), part('b', { visible: false }), part('c')])];
        const { editor, selection } = await setup(records);
        selection.setSelectedIds(['b', 'c']);
        assert.equal(editor.deleteSelected(), true);
        assert.deepEqual(ids(editor), ['a']);
        assert.deepEqual(selection.getSelectedIds(), []);
        editor.undo();
        assert.deepEqual(ids(editor), ['a', 'b', 'c']);
        assert.deepEqual(selection.getSelectedIds(), ['b', 'c']);
    });

    it('選んでいないときは記録しない', async () => {
        const { editor, history } = await setup();
        assert.equal(editor.deleteSelected(), false);
        assert.equal(history.canUndo(), false);
    });
});

describe('CharacterPartEditor 重なり順・並びの適用', () => {
    it('一番手前へ：1件で取り消せる。選択は変わらない', async () => {
        const { editor, selection } = await setup();
        selection.setSelectedIds(['a']);
        assert.equal(editor.reorderSelected('bringToFront'), true);
        assert.deepEqual(ids(editor), ['b', 'c', 'a']);
        assert.deepEqual(selection.getSelectedIds(), ['a']);
        editor.undo();
        assert.deepEqual(ids(editor), ['a', 'b', 'c']);
    });

    it('変わらない操作は記録しない・canReorderSelected と describeEditState', async () => {
        const { editor, selection, history } = await setup();
        selection.setSelectedIds(['c']);
        assert.equal(editor.canReorderSelected('bringToFront'), false);
        assert.equal(editor.reorderSelected('bringToFront'), false);
        assert.equal(history.canUndo(), false);
        assert.deepEqual(editor.describeEditState(), {
            hasSelection: true,
            canFlip: true,
            canReorder: { bringToFront: false, bringForward: false, sendBackward: true, sendToBack: true }
        });
    });

    it('setPartOrder は同じ組の並べ替えだけ受け、1件で取り消せる', async () => {
        const { editor, history } = await setup();
        assert.equal(editor.setPartOrder(['a', 'b', 'c']), false);
        assert.equal(editor.setPartOrder(['a', 'b']), false);
        assert.equal(editor.setPartOrder(['c', 'a', 'b']), true);
        assert.deepEqual(ids(editor), ['c', 'a', 'b']);
        editor.undo();
        assert.deepEqual(ids(editor), ['a', 'b', 'c']);
        assert.equal(history.canUndo(), false);
    });
});

describe('CharacterPartEditor 表示・名前', () => {
    it('表示の切り替えは1件で取り消せる', async () => {
        const { editor } = await setup();
        assert.equal(editor.togglePartVisible('b'), true);
        assert.equal(editor.getParts()[1].visible, false);
        assert.equal(editor.togglePartVisible('zzz'), false);
        editor.undo();
        assert.notEqual(editor.getParts()[1].visible, false);
    });

    it('名前は整えてから変え、空は元のキャンバスの名前へ戻す。同じ・そのままの確定は記録しない', async () => {
        const { editor, history } = await setup();
        assert.equal(editor.renamePart('a', '  腕  '), true);
        assert.equal(editor.getParts()[0].name, '腕');
        assert.equal(editor.renamePart('a', '腕'), false);
        assert.equal(editor.renamePart('a', ''), true);
        assert.equal(editor.getParts()[0].name, null);
        assert.equal(editor.renamePart('a', '名前a'), false);
        editor.undo();
        assert.equal(editor.getParts()[0].name, '腕');
        assert.equal(history.canUndo(), true);
    });
});

describe('CharacterPartEditor 選択・保存・受け付けない場合', () => {
    it('選択だけを変えても記録も保存も起きない', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { editor, selection, history, storage } = await setup();
        selection.setSelectedIds(['a']);
        selection.setSelectedIds(['b', 'c']);
        t.mock.timers.tick(AUTOSAVE_MS);
        await flush();
        assert.equal(history.canUndo(), false);
        assert.equal(storage.state.putCalls.length, 0);
        assert.deepEqual(ids(editor), ['a', 'b', 'c']);
    });

    it('変更で自動保存の予約が入り、変わらないときは入らない', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { editor, selection, storage } = await setup();
        selection.setSelectedIds(['a']);
        editor.reorderSelected('sendToBack');
        t.mock.timers.tick(AUTOSAVE_MS);
        await flush();
        assert.equal(storage.state.putCalls.length, 0);
        editor.togglePartVisible('a');
        t.mock.timers.tick(AUTOSAVE_MS);
        await flush();
        assert.equal(storage.state.putCalls.length, 1);
        assert.equal(storage.state.putCalls[0].document.parts[0].visible, false);
    });

    it('取り消しで、今ないパーツは選ばない', async () => {
        const { editor, selection } = await setup();
        selection.setSelectedIds(['a', 'b']);
        editor.togglePartVisible('a');
        selection.setSelectedIds(['a', 'b']);
        editor.deleteSelected();
        editor.undo();
        editor.undo();
        assert.deepEqual(selection.getSelectedIds(), ['a', 'b']);
    });

    it('キャラクターを替えると選択が空になる', async () => {
        const { selection, library } = await setup();
        selection.setSelectedIds(['a']);
        await library.openCharacter('c-b');
        assert.deepEqual(selection.getSelectedIds(), []);
    });

    it('キャラクターが無いときは何もせず false・describeEditState は全部偽', async () => {
        const { editor, selection } = await setup([]);
        selection.setSelectedIds(['a']);
        assert.equal(editor.duplicateSelected(), false);
        assert.equal(editor.deleteSelected(), false);
        assert.equal(editor.reorderSelected('bringToFront'), false);
        assert.equal(editor.setPartOrder(['a']), false);
        assert.equal(editor.togglePartVisible('a'), false);
        assert.equal(editor.renamePart('a', 'x'), false);
        assert.deepEqual(editor.describeEditState(), {
            hasSelection: false,
            canFlip: false,
            canReorder: { bringToFront: false, bringForward: false, sendBackward: false, sendToBack: false }
        });
    });

    it('読み込み中は何もしない', async () => {
        const { editor, selection, history } = await setup(undefined, { loading: true });
        selection.setSelectedIds(['a']);
        assert.equal(editor.canPlace(), null);
        assert.equal(editor.deleteSelected(), false);
        assert.equal(history.canUndo(), false);
    });
});
