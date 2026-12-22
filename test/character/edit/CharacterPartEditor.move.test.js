/**
 * 責務：CharacterPartEditor の動かす手順（引く間は書かない・離したときの1件の確定・複製して動かす・途中で捨てる）と矢印キーの手順を、実物の CharacterLibrary・HistoryManager・CharacterPartSelection と偽の保存先で検証する。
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
 * パーツを作る（位置は 10,20）。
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
 * 実物を組み立てる。`updateOpenDocument` の呼び出し回数を数える。
 * @param {object[]} [records] - 初期の記録
 * @returns {Promise<object>}
 */
async function setup(records = [rec('c-a', [part('a'), part('b'), part('c')]), rec('c-b', [])]) {
    const storage = createFakeStorage(records);
    const library = new CharacterLibrary({ storage, serializer, toNameKey: toCanvasNameKey, switchProject: () => Promise.resolve(true) });
    const counter = { updates: 0 };
    const originalUpdate = library.updateOpenDocument.bind(library);
    library.updateOpenDocument = (document) => { counter.updates += 1; return originalUpdate(document); };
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
        loading: false, busy: false, canManage: true, openCanvasName: 'x',
        projects: [{ id: 'p1', name: 'G', isOpen: true, deletable: true }], project: { id: 'p1', name: 'G', deletable: true }
    });
    await library.start();
    return { storage, library, history, editor, selection, counter };
}

/**
 * 書き込みの完了を待つ。
 * @returns {Promise<void>}
 */
function flush() {
    return new Promise((resolve) => setImmediate(resolve));
}

/**
 * 並びの識別子を返す。
 * @param {object} editor - CharacterPartEditor
 * @returns {string[]}
 */
function ids(editor) {
    return editor.getParts().map((p) => p.id);
}

/**
 * 識別子のパーツの位置を返す。
 * @param {object} editor - CharacterPartEditor
 * @param {string} id - 識別子
 * @returns {{x: number, y: number}}
 */
function pos(editor, id) {
    const found = editor.getParts().find((p) => p.id === id);
    return { x: found.x, y: found.y };
}

describe('CharacterPartEditor 動かす', () => {
    it('引く間は中身を書かず保存の予約も無い。getParts は動いた位置を返す', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { editor, selection, storage, counter, history } = await setup();
        selection.setSelectedIds(['a']);
        const before = counter.updates;
        assert.equal(editor.beginPartMove({ duplicate: false }), true);
        assert.equal(editor.isMoving(), true);
        editor.previewPartMove({ dx: 5, dy: 7 });
        assert.deepEqual(pos(editor, 'a'), { x: 15, y: 27 });
        assert.deepEqual(pos(editor, 'b'), { x: 10, y: 20 });
        editor.previewPartMove({ dx: 8, dy: 0 });
        assert.deepEqual(pos(editor, 'a'), { x: 18, y: 20 });
        t.mock.timers.tick(AUTOSAVE_MS);
        await flush();
        assert.equal(counter.updates, before);
        assert.equal(storage.state.putCalls.length, 0);
        assert.equal(history.canUndo(), false);
    });

    it('離すと1件で記録し、取り消すと元の位置と選択に戻る', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { editor, selection, storage, history } = await setup();
        selection.setSelectedIds(['a', 'b']);
        editor.beginPartMove({ duplicate: false });
        editor.previewPartMove({ dx: 3, dy: 4 });
        editor.previewPartMove({ dx: 6, dy: 8 });
        assert.equal(editor.endPartMove(), true);
        assert.equal(editor.isMoving(), false);
        assert.deepEqual(pos(editor, 'a'), { x: 16, y: 28 });
        assert.deepEqual(pos(editor, 'b'), { x: 16, y: 28 });
        assert.deepEqual(pos(editor, 'c'), { x: 10, y: 20 });
        t.mock.timers.tick(AUTOSAVE_MS);
        await flush();
        assert.equal(storage.state.putCalls.length, 1);
        selection.setSelectedIds(['c']);
        editor.undo();
        assert.deepEqual(pos(editor, 'a'), { x: 10, y: 20 });
        assert.deepEqual(pos(editor, 'b'), { x: 10, y: 20 });
        assert.deepEqual(selection.getSelectedIds(), ['a', 'b']);
        assert.equal(history.canUndo(), false);
        editor.redo();
        assert.deepEqual(pos(editor, 'a'), { x: 16, y: 28 });
    });

    it('動かなければ書かず記録しない', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { editor, selection, storage, history, counter } = await setup();
        selection.setSelectedIds(['a']);
        const before = counter.updates;
        editor.beginPartMove({ duplicate: false });
        editor.previewPartMove({ dx: 4, dy: 4 });
        editor.previewPartMove({ dx: 0, dy: 0 });
        assert.equal(editor.endPartMove(), false);
        assert.equal(editor.isMoving(), false);
        t.mock.timers.tick(AUTOSAVE_MS);
        await flush();
        assert.equal(counter.updates, before);
        assert.equal(storage.state.putCalls.length, 0);
        assert.equal(history.canUndo(), false);
        assert.deepEqual(pos(editor, 'a'), { x: 10, y: 20 });
    });

    it('隠したパーツ・選んでいないパーツは動かず、対象が無ければ始めない', async () => {
        const { editor, selection } = await setup([rec('c-a', [part('a'), part('b', { visible: false }), part('c')])]);
        selection.setSelectedIds(['b']);
        assert.equal(editor.beginPartMove({ duplicate: false }), false);
        assert.equal(editor.isMoving(), false);
        selection.setSelectedIds(['a', 'b']);
        editor.beginPartMove({ duplicate: false });
        editor.previewPartMove({ dx: 5, dy: 5 });
        editor.endPartMove();
        assert.deepEqual(pos(editor, 'a'), { x: 15, y: 25 });
        assert.deepEqual(pos(editor, 'b'), { x: 10, y: 20 });
        assert.deepEqual(pos(editor, 'c'), { x: 10, y: 20 });
        selection.setSelectedIds([]);
        assert.equal(editor.beginPartMove({ duplicate: false }), false);
    });

    it('動かしている間はほかの変更・取り消しを受け付けない', async () => {
        const { editor, selection } = await setup();
        selection.setSelectedIds(['a']);
        editor.beginPartMove({ duplicate: false });
        assert.equal(editor.canPlace(), null);
        assert.equal(editor.duplicateSelected(), false);
        assert.equal(editor.deleteSelected(), false);
        assert.equal(editor.togglePartVisible('b'), false);
        assert.equal(editor.beginPartMove({ duplicate: false }), false);
        assert.equal(editor.nudgeSelected({ dx: 1, dy: 0 }), false);
        assert.equal(editor.undo(), true);
        editor.endPartMove();
        assert.equal(editor.endPartMove(), false);
        assert.deepEqual(ids(editor), ['a', 'b', 'c']);
    });
});

describe('CharacterPartEditor 複製して動かす（Alt）', () => {
    it('写しだけが動き、写しが選ばれ、元のすぐ手前に入り、1件で取り消すと写しが消えて元の選択に戻る', async () => {
        const { editor, selection, history } = await setup();
        selection.setSelectedIds(['b']);
        assert.equal(editor.beginPartMove({ duplicate: true }), true);
        const duringIds = ids(editor);
        assert.equal(duringIds.length, 4);
        assert.deepEqual([duringIds[0], duringIds[1], duringIds[3]], ['a', 'b', 'c']);
        const copyId = duringIds[2];
        assert.deepEqual(selection.getSelectedIds(), [copyId]);
        editor.previewPartMove({ dx: 9, dy: 1 });
        assert.deepEqual(pos(editor, copyId), { x: 19, y: 21 });
        assert.deepEqual(pos(editor, 'b'), { x: 10, y: 20 });
        assert.equal(editor.endPartMove(), true);
        assert.deepEqual(ids(editor), duringIds);
        assert.deepEqual(selection.getSelectedIds(), [copyId]);
        editor.undo();
        assert.deepEqual(ids(editor), ['a', 'b', 'c']);
        assert.deepEqual(selection.getSelectedIds(), ['b']);
        assert.equal(history.canUndo(), false);
    });

    it('動かさずに離しても、複製は1件として残る', async () => {
        const { editor, selection, history } = await setup();
        selection.setSelectedIds(['a']);
        editor.beginPartMove({ duplicate: true });
        assert.equal(editor.endPartMove(), true);
        assert.equal(editor.getParts().length, 4);
        assert.equal(history.canUndo(), true);
    });
});

describe('CharacterPartEditor 動かす途中でキャラクターを替える', () => {
    it('引いている途中を捨て、書かず、履歴は空になる', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { editor, selection, library, history, storage } = await setup();
        selection.setSelectedIds(['a']);
        editor.beginPartMove({ duplicate: false });
        editor.previewPartMove({ dx: 5, dy: 5 });
        await library.openCharacter('c-b');
        assert.equal(editor.isMoving(), false);
        assert.equal(editor.endPartMove(), false);
        assert.deepEqual(ids(editor), []);
        assert.equal(history.canUndo(), false);
        assert.deepEqual(selection.getSelectedIds(), []);
        t.mock.timers.tick(AUTOSAVE_MS);
        await flush();
        assert.equal(storage.state.putCalls.length, 0);
        await library.openCharacter('c-a');
        assert.deepEqual(pos(editor, 'a'), { x: 10, y: 20 });
    });
});

describe('CharacterPartEditor 矢印キー', () => {
    it('続けて同じ対象なら1件にまとまり、取り消すと始めに戻る。選択は変わらない', async () => {
        const { editor, selection, history } = await setup();
        selection.setSelectedIds(['a', 'c']);
        assert.equal(editor.nudgeSelected({ dx: 1, dy: 0 }), true);
        assert.equal(editor.nudgeSelected({ dx: 1, dy: 0 }), true);
        assert.equal(editor.nudgeSelected({ dx: 0, dy: 10 }), true);
        assert.deepEqual(pos(editor, 'a'), { x: 12, y: 30 });
        assert.deepEqual(pos(editor, 'c'), { x: 12, y: 30 });
        assert.deepEqual(selection.getSelectedIds(), ['a', 'c']);
        editor.undo();
        assert.deepEqual(pos(editor, 'a'), { x: 10, y: 20 });
        assert.equal(history.canUndo(), false);
    });

    it('対象を替えると別の1件になる', async () => {
        const { editor, selection } = await setup();
        selection.setSelectedIds(['a']);
        editor.nudgeSelected({ dx: 1, dy: 0 });
        selection.setSelectedIds(['b']);
        editor.nudgeSelected({ dx: 1, dy: 0 });
        editor.undo();
        assert.deepEqual(pos(editor, 'a'), { x: 11, y: 20 });
        assert.deepEqual(pos(editor, 'b'), { x: 10, y: 20 });
        editor.undo();
        assert.deepEqual(pos(editor, 'a'), { x: 10, y: 20 });
    });

    it('隠したパーツだけ・選択なしなら false で何も記録しない', async () => {
        const { editor, selection, history } = await setup([rec('c-a', [part('a'), part('b', { visible: false })])]);
        selection.setSelectedIds(['b']);
        assert.equal(editor.nudgeSelected({ dx: 1, dy: 0 }), false);
        selection.setSelectedIds([]);
        assert.equal(editor.nudgeSelected({ dx: 1, dy: 0 }), false);
        assert.equal(history.canUndo(), false);
        assert.deepEqual(pos(editor, 'b'), { x: 10, y: 20 });
    });
});
