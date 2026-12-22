/**
 * 責務：CharacterPartEditor の変形の手順（引く間は書かない・離したときの1件の確定・中断・変形中の取り消し）と1回で当てる変更・反転の可否を、実物の CharacterLibrary・HistoryManager・CharacterPartSelection と偽の保存先で検証する。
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
        readCanvasState: () => canvasState, selection, normalizeName: normalizeItemName, duplicateOffset: PASTE_OFFSET_STEP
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


/**
 * 識別子のパーツの変形の値を返す。
 * @param {object} editor - CharacterPartEditor
 * @param {string} id - 識別子
 * @returns {{rotation: number, scaleX: number}}
 */
function tf(editor, id) {
    const found = editor.getParts().find((p) => p.id === id);
    return { rotation: found.rotation, scaleX: found.scaleX };
}

/**
 * 変形の値の変更を作る。
 * @param {object} editor - CharacterPartEditor
 * @param {string} id - 識別子
 * @param {object} extra - 上書きする値
 * @returns {{id: string, values: object}}
 */
function change(editor, id, extra) {
    const found = editor.getParts().find((p) => p.id === id);
    const { x, y, rotation, scaleX, scaleY, flipX, flipY } = found;
    return { id, values: { x, y, rotation, scaleX, scaleY, flipX, flipY, ...extra } };
}

describe('CharacterPartEditor 変形', () => {
    it('引く間は中身を書かず保存の予約も無い。getParts は変形した値を返し、canPlace は null', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { editor, storage, counter, history } = await setup();
        const before = counter.updates;
        assert.equal(editor.beginPartTransform(['a']), true);
        assert.equal(editor.canPlace(), null);
        editor.previewPartTransform([change(editor, 'a', { rotation: 30 })]);
        assert.deepEqual(tf(editor, 'a'), { rotation: 30, scaleX: 1 });
        editor.previewPartTransform([change(editor, 'a', { rotation: 0, scaleX: 2 })]);
        assert.deepEqual(tf(editor, 'a'), { rotation: 0, scaleX: 2 });
        t.mock.timers.tick(AUTOSAVE_MS);
        await flush();
        assert.equal(counter.updates, before);
        assert.equal(storage.state.putCalls.length, 0);
        assert.equal(history.canUndo(), false);
    });

    it('離すと1件で記録し、取り消すと元の値に戻る', async () => {
        const { editor, selection, history } = await setup();
        selection.setSelectedIds(['a', 'b']);
        editor.beginPartTransform(['a', 'b']);
        editor.previewPartTransform([change(editor, 'a', { rotation: 10 }), change(editor, 'b', { rotation: 10 })]);
        editor.previewPartTransform([change(editor, 'a', { rotation: 20 }), change(editor, 'b', { rotation: 20 })]);
        assert.equal(editor.endPartTransform(), true);
        assert.equal(editor.canPlace(), 'c-a');
        assert.deepEqual(tf(editor, 'a'), { rotation: 20, scaleX: 1 });
        assert.deepEqual(tf(editor, 'b'), { rotation: 20, scaleX: 1 });
        editor.undo();
        assert.deepEqual(tf(editor, 'a'), { rotation: 0, scaleX: 1 });
        assert.deepEqual(tf(editor, 'b'), { rotation: 0, scaleX: 1 });
        assert.equal(history.canUndo(), false);
        editor.redo();
        assert.deepEqual(tf(editor, 'a'), { rotation: 20, scaleX: 1 });
    });

    it('変わらないまま離したら記録しない', async () => {
        const { editor, history } = await setup();
        editor.beginPartTransform(['a']);
        editor.previewPartTransform([change(editor, 'a', { rotation: 10 })]);
        editor.previewPartTransform([change(editor, 'a', { rotation: 0 })]);
        assert.equal(editor.endPartTransform(), false);
        assert.equal(history.canUndo(), false);
        editor.beginPartTransform(['a']);
        assert.equal(editor.endPartTransform(), false);
        assert.equal(history.canUndo(), false);
        assert.equal(editor.canPlace(), 'c-a');
    });

    it('中断は中身を書かず引き始めに戻し、記録しない', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { editor, history, counter, storage } = await setup();
        const before = counter.updates;
        editor.beginPartTransform(['a']);
        editor.previewPartTransform([change(editor, 'a', { rotation: 90 })]);
        assert.equal(editor.cancelPartTransform(), true);
        assert.deepEqual(tf(editor, 'a'), { rotation: 0, scaleX: 1 });
        assert.equal(editor.canPlace(), 'c-a');
        assert.equal(history.canUndo(), false);
        assert.equal(counter.updates, before);
        assert.equal(editor.cancelPartTransform(), false);
        t.mock.timers.tick(AUTOSAVE_MS);
        await flush();
        assert.equal(storage.state.putCalls.length, 0);
    });

    it('変形中は undo・redo・ほかの変更・動かし始めを受け付けず、終えたら受け付ける', async () => {
        const { editor, selection, history } = await setup();
        selection.setSelectedIds(['a']);
        editor.renamePart('b', 'B2');
        editor.beginPartTransform(['a']);
        editor.previewPartTransform([change(editor, 'a', { rotation: 10 })]);
        assert.equal(editor.undo(), true);
        assert.equal(editor.redo(), true);
        assert.equal(history.canUndo(), true);
        assert.equal(editor.renamePart('c', 'C2'), false);
        assert.equal(editor.applyTransformValues([change(editor, 'b', { rotation: 5 })]), false);
        assert.equal(editor.beginPartMove(), false);
        assert.equal(editor.beginPartTransform(['a']), false);
        assert.deepEqual(tf(editor, 'a'), { rotation: 10, scaleX: 1 });
        editor.endPartTransform();
        assert.equal(editor.renamePart('c', 'C2'), true);
    });

    it('動かしている間・対象が並びに無いときは始められない', async () => {
        const { editor, selection } = await setup();
        selection.setSelectedIds(['a']);
        assert.equal(editor.beginPartTransform(['zzz']), false);
        assert.equal(editor.beginPartTransform([]), false);
        assert.equal(editor.canPlace(), 'c-a');
        editor.beginPartMove();
        assert.equal(editor.beginPartTransform(['a']), false);
        assert.equal(editor.previewPartTransform([]), false);
        assert.equal(editor.endPartTransform(), false);
        assert.equal(editor.cancelPartTransform(), false);
    });

    it('開いているキャラクターが替わったら控えを捨てて書かない', async () => {
        const { editor, library, counter } = await setup();
        editor.beginPartTransform(['a']);
        editor.previewPartTransform([change(editor, 'a', { rotation: 10 })]);
        const before = counter.updates;
        await library.openCharacter('c-b');
        assert.equal(editor.canPlace(), 'c-b');
        assert.deepEqual(ids(editor), []);
        assert.equal(editor.endPartTransform(), false);
        assert.equal(counter.updates, before);
    });
});

describe('CharacterPartEditor 1回で当てる変更と反転の可否', () => {
    it('applyTransformValues は1件で記録し、変わらないときは false', async () => {
        const { editor, history } = await setup();
        assert.equal(editor.applyTransformValues([change(editor, 'a', {})]), false);
        assert.equal(history.canUndo(), false);
        assert.equal(editor.applyTransformValues([change(editor, 'a', { rotation: 45, flipX: true }), change(editor, 'b', { scaleX: 3 })]), true);
        assert.deepEqual(tf(editor, 'a'), { rotation: 45, scaleX: 1 });
        assert.equal(editor.getParts()[0].flipX, true);
        assert.deepEqual(tf(editor, 'b'), { rotation: 0, scaleX: 3 });
        editor.undo();
        assert.deepEqual(tf(editor, 'a'), { rotation: 0, scaleX: 1 });
        assert.deepEqual(tf(editor, 'b'), { rotation: 0, scaleX: 1 });
        assert.equal(history.canUndo(), false);
    });

    it('canFlip は、選んでいて表示しているパーツがあるときだけ真', async () => {
        const { editor, selection } = await setup([rec('c-a', [part('a'), part('b', { visible: false })]), rec('c-b', [])]);
        assert.equal(editor.describeEditState().canFlip, false);
        selection.setSelectedIds(['b']);
        assert.equal(editor.describeEditState().canFlip, false);
        selection.setSelectedIds(['a', 'b']);
        assert.equal(editor.describeEditState().canFlip, true);
        editor.beginPartTransform(['a']);
        assert.equal(editor.describeEditState().canFlip, false);
    });
});
