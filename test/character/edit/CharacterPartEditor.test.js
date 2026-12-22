/**
 * 責務：CharacterPartEditor の置く・取り消し・やり直し・履歴の空・自動保存の予約・名前の控えの合わせを、実物の CharacterLibrary・HistoryManager・CharacterSerializer と偽の保存先で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterPartEditor } from '../../../js/character/edit/CharacterPartEditor.js';
import { CharacterLibrary } from '../../../js/character/edit/CharacterLibrary.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import * as serializer from '../../../js/character/io/CharacterSerializer.js';
import { toCanvasNameKey } from '../../../js/common/io/DocumentFileIO.js';
import { CharacterPartSelection } from '../../../js/character/core/CharacterPartSelection.js';
import { normalizeItemName } from '../../../js/common/core/ItemAttributeRules.js';
import { PASTE_OFFSET_STEP } from '../../../js/vector/edit/ClipboardController.js';

const PROJECTS = [{ id: 'p1', name: 'Game A' }];
const AUTOSAVE_MS = 500;

/**
 * 保存先から読んだままの形のキャラクターの記録を作る。
 * @param {string} id - 識別子
 * @param {string} name - 名前
 * @param {object[]} [parts] - パーツ
 * @returns {object}
 */
function rec(id, name, parts = []) {
    return { id, name, projectId: 'p1', updatedAt: 0, document: { format: 'oz-vector-editor-character', version: 1, parts } };
}

/**
 * メモリ上の偽の保存先を作る。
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
        putRecord: (record) => {
            state.putCalls.push(structuredClone(record));
            return Promise.resolve();
        },
        deleteRecords: () => Promise.resolve(),
        setLastOpenedIds: () => Promise.resolve()
    };
}

/**
 * `CanvasLibrary.getState()` の形の状態を作る。
 * @returns {object}
 */
function cs() {
    return {
        loading: false, busy: false, canManage: true, openCanvasName: '無題 1',
        projects: PROJECTS.map((candidate) => ({ ...candidate, isOpen: true, deletable: true })),
        project: { ...PROJECTS[0], deletable: true }
    };
}

/**
 * 実物を組み立てる。
 * @param {object[]} [records] - 初期の記録
 * @returns {Promise<object>}
 */
async function setup(records = [rec('c-a', 'Alpha'), rec('c-b', 'Beta')]) {
    const storage = createFakeStorage(records);
    const library = new CharacterLibrary({ storage, serializer, toNameKey: toCanvasNameKey, switchProject: () => Promise.resolve(true) });
    const canvasState = { loading: false, canvases: [{ id: 'cv1', name: '腕' }, { id: 'cv2', name: '脚' }] };
    const holder = {};
    const history = new HistoryManager({
        capture: () => holder.editor.capture(),
        restore: (snapshot) => holder.editor.restore(snapshot)
    });
    const selection = new CharacterPartSelection();
    const editor = new CharacterPartEditor({
        characterLibrary: library,
        historyManager: history,
        createPart: serializer.createPart,
        readCanvasState: () => canvasState,
        selection,
        normalizeName: normalizeItemName,
        duplicateOffset: PASTE_OFFSET_STEP
    });
    holder.editor = editor;
    library.onChange(() => editor.handleLibraryChange());
    library.handleCanvasLibraryChange(cs());
    await library.start();
    let changes = 0;
    editor.onChange(() => { changes += 1; });
    return { storage, library, history, editor, selection, canvasState, getChanges: () => changes };
}

const ARM = { id: 'cv1', name: '腕' };
const LEG = { id: 'cv2', name: '脚' };

/**
 * 書き込みの完了を待つ。
 * @returns {Promise<void>}
 */
function flushMicrotasks() {
    return new Promise((resolve) => setImmediate(resolve));
}

describe('CharacterPartEditor 置く', () => {
    it('開いているキャラクターがあれば canPlace はその識別子', async () => {
        const { editor } = await setup();
        assert.equal(editor.canPlace(), 'c-a');
    });

    it('キャラクターが無いとき canPlace は null で置けない', async () => {
        const { editor } = await setup([]);
        assert.equal(editor.canPlace(), null);
        assert.equal(editor.placeParts('c-a', [{ id: 'x' }]), false);
    });

    it('一番手前（末尾）に入り、取り消し1件になる', async () => {
        const { editor, history } = await setup();
        const parts = editor.createPlacementParts([ARM], { x: 3, y: 4 });
        assert.equal(editor.placeParts('c-a', parts), true);
        const placed = editor.getParts();
        assert.equal(placed.length, 1);
        assert.equal(placed[0].canvasId, 'cv1');
        assert.equal(placed[0].canvasName, '腕');
        assert.equal(placed[0].x, 3);
        assert.equal(placed[0].y, 4);
        const second = editor.createPlacementParts([LEG], { x: 0, y: 0 });
        editor.placeParts('c-a', second);
        assert.deepEqual(editor.getParts().map((part) => part.canvasId), ['cv1', 'cv2']);
        assert.equal(history.canUndo(), true);
    });

    it('フォルダの分（複数）も1件の取り消し', async () => {
        const { editor, history } = await setup();
        editor.placeParts('c-a', editor.createPlacementParts([ARM, LEG], { x: 1, y: 1 }));
        assert.equal(editor.getParts().length, 2);
        editor.undo();
        assert.equal(editor.getParts().length, 0);
        assert.equal(history.canUndo(), false);
        assert.equal(history.canRedo(), true);
    });

    it('同じキャンバスを何回でも置ける', async () => {
        const { editor } = await setup();
        editor.placeParts('c-a', editor.createPlacementParts([ARM], { x: 0, y: 0 }));
        editor.placeParts('c-a', editor.createPlacementParts([ARM], { x: 5, y: 5 }));
        const parts = editor.getParts();
        assert.equal(parts.length, 2);
        assert.notEqual(parts[0].id, parts[1].id);
    });

    it('押したときと違うキャラクターには置かない・空は置かない', async () => {
        const { editor, history } = await setup();
        const parts = editor.createPlacementParts([ARM], { x: 0, y: 0 });
        assert.equal(editor.placeParts('c-b', parts), false);
        assert.equal(editor.placeParts('c-a', []), false);
        assert.equal(editor.getParts().length, 0);
        assert.equal(history.canUndo(), false);
    });

    it('今のパーツと識別子が重なると置かない', async () => {
        const { editor } = await setup();
        const parts = editor.createPlacementParts([ARM], { x: 0, y: 0 });
        assert.equal(editor.placeParts('c-a', parts), true);
        assert.equal(editor.placeParts('c-a', parts), false);
        assert.equal(editor.getParts().length, 1);
    });

    it('createPlacementParts の識別子は今のパーツ・並びの中で重ならない', async () => {
        const { editor } = await setup();
        editor.placeParts('c-a', editor.createPlacementParts([ARM], { x: 0, y: 0 }));
        const parts = editor.createPlacementParts([ARM, LEG, ARM, LEG, ARM], { x: 0, y: 0 });
        const ids = new Set([...parts.map((part) => part.id), ...editor.getParts().map((part) => part.id)]);
        assert.equal(ids.size, 6);
        for (const id of ids) {
            assert.match(id, /^part-[0-9a-z]+-[0-9a-z]{8}$/);
        }
    });

    it('置いたパーツが選ばれる。取り消すと置く前の選択・やり直すと置いたパーツが選ばれる', async () => {
        const { editor, selection } = await setup();
        editor.placeParts('c-a', editor.createPlacementParts([ARM], { x: 0, y: 0 }));
        const first = editor.getParts()[0].id;
        assert.deepEqual(selection.getSelectedIds(), [first]);
        editor.placeParts('c-a', editor.createPlacementParts([LEG], { x: 0, y: 0 }));
        const second = editor.getParts()[1].id;
        assert.deepEqual(selection.getSelectedIds(), [second]);
        editor.undo();
        assert.deepEqual(selection.getSelectedIds(), [first]);
        editor.undo();
        assert.deepEqual(selection.getSelectedIds(), []);
        editor.redo();
        editor.redo();
        assert.deepEqual(selection.getSelectedIds(), [second]);
    });

    it('置くと通知する', async () => {
        const { editor, getChanges } = await setup();
        const before = getChanges();
        editor.placeParts('c-a', editor.createPlacementParts([ARM], { x: 0, y: 0 }));
        assert.equal(getChanges() > before, true);
    });
});

describe('CharacterPartEditor 取り消し・やり直し', () => {
    it('取り消しで戻り、やり直しで進み、常に true', async () => {
        const { editor } = await setup();
        editor.placeParts('c-a', editor.createPlacementParts([ARM], { x: 2, y: 2 }));
        assert.equal(editor.undo(), true);
        assert.equal(editor.getParts().length, 0);
        assert.equal(editor.redo(), true);
        assert.equal(editor.getParts().length, 1);
        assert.equal(editor.getParts()[0].x, 2);
    });

    it('履歴が無くても true', async () => {
        const { editor } = await setup();
        assert.equal(editor.undo(), true);
        assert.equal(editor.redo(), true);
    });

    it('capture は複製を返す（メモリの中身そのものではない）', async () => {
        const { editor, library } = await setup();
        const snapshot = editor.capture();
        assert.notEqual(snapshot.document, library.getOpenDocument());
        assert.deepEqual(snapshot.document, library.getOpenDocument());
        assert.deepEqual(snapshot.selectedIds, []);
    });

    it('キャラクターが無いとき capture の document は null・restore は false', async () => {
        const { editor } = await setup([]);
        assert.equal(editor.capture().document, null);
        assert.equal(editor.restore({ document: null, selectedIds: [] }), false);
        assert.equal(editor.restore({ document: { parts: [] }, selectedIds: [] }), false);
    });
});

describe('CharacterPartEditor 自動保存', () => {
    it('置く・取り消すたびに500ミリ秒後に書き込みが予約される', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { editor, storage } = await setup();
        editor.placeParts('c-a', editor.createPlacementParts([ARM], { x: 0, y: 0 }));
        t.mock.timers.tick(AUTOSAVE_MS);
        await flushMicrotasks();
        assert.equal(storage.state.putCalls.length, 1);
        assert.equal(storage.state.putCalls[0].document.parts.length, 1);
        editor.undo();
        t.mock.timers.tick(AUTOSAVE_MS);
        await flushMicrotasks();
        assert.equal(storage.state.putCalls.length, 2);
        assert.equal(storage.state.putCalls[1].document.parts.length, 0);
    });
});

describe('CharacterPartEditor 履歴の空', () => {
    it('開いているキャラクターを替えると履歴が空になる', async () => {
        const { editor, history, library } = await setup();
        editor.placeParts('c-a', editor.createPlacementParts([ARM], { x: 0, y: 0 }));
        assert.equal(history.canUndo(), true);
        await library.openCharacter('c-b');
        assert.equal(library.getState().openCharacterId, 'c-b');
        assert.equal(history.canUndo(), false);
        assert.equal(history.canRedo(), false);
    });

    it('同じキャラクターのままの通知では空にしない', async () => {
        const { editor, history } = await setup();
        editor.placeParts('c-a', editor.createPlacementParts([ARM], { x: 0, y: 0 }));
        editor.handleLibraryChange();
        editor.handleLibraryChange();
        assert.equal(history.canUndo(), true);
    });
});

describe('CharacterPartEditor 名前の控え', () => {
    it('一覧の名前に合わせて書き直し、履歴には積まない', async () => {
        const { editor, history, canvasState } = await setup();
        editor.placeParts('c-a', editor.createPlacementParts([ARM], { x: 0, y: 0 }));
        history.clear();
        canvasState.canvases = [{ id: 'cv1', name: '右腕' }, LEG];
        editor.syncCanvasNames();
        assert.equal(editor.getParts()[0].canvasName, '右腕');
        assert.equal(history.canUndo(), false);
    });

    it('変わったら通知し、変わらなければ通知しない', async () => {
        const { editor, canvasState, getChanges } = await setup();
        editor.placeParts('c-a', editor.createPlacementParts([ARM], { x: 0, y: 0 }));
        const before = getChanges();
        editor.syncCanvasNames();
        assert.equal(getChanges(), before);
        canvasState.canvases = [{ id: 'cv1', name: '右腕' }];
        editor.syncCanvasNames();
        assert.equal(getChanges(), before + 1);
    });

    it('別のキャラクター（開いていない）の控えも書き直す', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const records = [rec('c-a', 'Alpha'), rec('c-b', 'Beta', [serializer.createPart({ id: 'p-1', canvasId: 'cv1', canvasName: '腕', x: 0, y: 0 })])];
        const { editor, storage, canvasState } = await setup(records);
        canvasState.canvases = [{ id: 'cv1', name: '右腕' }];
        editor.syncCanvasNames();
        t.mock.timers.tick(AUTOSAVE_MS);
        await flushMicrotasks();
        assert.deepEqual(storage.state.putCalls.map((record) => record.id), ['c-b']);
        assert.equal(storage.state.putCalls[0].document.parts[0].canvasName, '右腕');
    });

    it('一覧が読み込み中なら何もしない・一覧に無い物は控えのまま', async () => {
        const { editor, canvasState } = await setup();
        editor.placeParts('c-a', editor.createPlacementParts([ARM], { x: 0, y: 0 }));
        canvasState.loading = true;
        canvasState.canvases = [];
        editor.syncCanvasNames();
        assert.equal(editor.getParts()[0].canvasName, '腕');
        canvasState.loading = false;
        editor.syncCanvasNames();
        assert.equal(editor.getParts()[0].canvasName, '腕');
    });

    it('取り消しで戻した中身も今の名前に合わせる', async () => {
        const { editor, canvasState } = await setup();
        editor.placeParts('c-a', editor.createPlacementParts([ARM], { x: 0, y: 0 }));
        editor.placeParts('c-a', editor.createPlacementParts([LEG], { x: 0, y: 0 }));
        editor.undo();
        editor.undo();
        canvasState.canvases = [{ id: 'cv1', name: '右腕' }, LEG];
        editor.redo();
        assert.equal(editor.getParts()[0].canvasName, '右腕');
    });
});
