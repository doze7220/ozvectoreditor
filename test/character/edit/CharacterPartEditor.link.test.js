/**
 * 責務：CharacterPartEditor の識別子の発行・上書きの後始末・絵が無いパーツのつなぎを、実物の CharacterLibrary・HistoryManager と偽の保存先で検証する。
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

/**
 * パーツを作る。
 * @param {string} id - パーツの識別子
 * @param {string} canvasId - 元のキャンバスの識別子
 * @param {string} canvasName - 元のキャンバスの名前の控え
 * @returns {object}
 */
function part(id, canvasId, canvasName) {
    return serializer.createPart({ id, canvasId, canvasName, x: 0, y: 0 });
}

/**
 * 保存先から読んだままの形のキャラクターの記録を作る。
 * @param {string} id - 識別子
 * @param {string} name - 名前
 * @param {object[]} parts - パーツ
 * @returns {object}
 */
function rec(id, name, parts) {
    return { id, name, projectId: 'p1', updatedAt: 0, document: { format: 'oz-vector-editor-character', version: 1, parts } };
}

/**
 * メモリ上の偽の保存先を作る。
 * @param {object[]} records - 初期の記録
 * @returns {object}
 */
function createFakeStorage(records) {
    return {
        open: () => Promise.resolve(),
        getAllRecords: () => Promise.resolve(records.map((record) => structuredClone(record))),
        getLastOpenedIds: () => Promise.resolve({}),
        putRecord: () => Promise.resolve(),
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
 * @param {object[]} parts - 開いているキャラクターのパーツ
 * @param {Array<{id: string, name: string}>} canvases - 一覧のキャンバス
 * @returns {Promise<object>}
 */
async function setup(parts, canvases) {
    const library = new CharacterLibrary({ storage: createFakeStorage([rec('c-a', 'Alpha', parts)]), serializer, toNameKey: toCanvasNameKey, switchProject: () => Promise.resolve(true) });
    const canvasState = { loading: false, canvases };
    const holder = {};
    const history = new HistoryManager({ capture: () => holder.editor.capture(), restore: (snapshot) => holder.editor.restore(snapshot) });
    const selection = new CharacterPartSelection();
    const editor = new CharacterPartEditor({
        characterLibrary: library, historyManager: history, createPart: serializer.createPart,
        readCanvasState: () => canvasState, selection, normalizeName: normalizeItemName, duplicateOffset: PASTE_OFFSET_STEP
    });
    holder.editor = editor;
    library.onChange(() => editor.handleLibraryChange());
    library.handleCanvasLibraryChange(cs());
    await library.start();
    let changes = 0;
    editor.onChange(() => { changes += 1; });
    return { library, history, editor, selection, canvasState, getChanges: () => changes };
}

describe('CharacterPartEditor createPartIdIssuer', () => {
    it('呼ぶたびに重ならない識別子を返す', async () => {
        const { editor } = await setup([], []);
        const issue = editor.createPartIdIssuer();
        const ids = new Set();
        for (let i = 0; i < 200; i += 1) {
            const id = issue();
            assert.equal(typeof id, 'string');
            assert.ok(id.length > 0);
            ids.add(id);
        }
        assert.equal(ids.size, 200);
    });
});

describe('CharacterPartEditor handleDocumentReplaced', () => {
    it('履歴・選択が空になり、通知する', async () => {
        const { editor, history, selection, getChanges } = await setup([part('p1', 'cv1', '腕')], [{ id: 'cv1', name: '腕' }]);
        selection.setSelectedIds(['p1']);
        editor.togglePartVisible('p1');
        assert.equal(history.canUndo(), true);
        const before = getChanges();
        editor.handleDocumentReplaced();
        assert.equal(history.canUndo(), false);
        assert.equal(history.canRedo(), false);
        assert.deepEqual(selection.getSelectedIds(), []);
        assert.equal(getChanges(), before + 1);
    });

    it('動かしている途中も捨てる', async () => {
        const { editor, selection } = await setup([part('p1', 'cv1', '腕')], [{ id: 'cv1', name: '腕' }]);
        selection.setSelectedIds(['p1']);
        assert.equal(editor.beginPartMove(), true);
        editor.handleDocumentReplaced();
        assert.equal(editor.isMoving(), false);
    });
});

describe('CharacterPartEditor linkMissingParts', () => {
    const projectCanvases = () => [{ id: 'cv9', name: '腕' }];

    it('元のキャンバスが無いパーツだけをつなぎ、履歴に積まず、前後の中身を返す', async () => {
        const parts = [part('p1', 'gone', '腕'), part('p2', 'cv1', '脚')];
        const { editor, history, getChanges } = await setup(parts, [{ id: 'cv1', name: '脚' }, { id: 'cv9', name: '腕' }]);
        const result = editor.linkMissingParts({ projectCanvases, toNameKey: toCanvasNameKey });
        assert.equal(result.characterId, 'c-a');
        assert.equal(result.before.parts[0].canvasId, 'gone');
        assert.equal(result.after.parts[0].canvasId, 'cv9');
        assert.equal(result.after.parts[1].canvasId, 'cv1');
        assert.equal(editor.getParts()[0].canvasId, 'cv9');
        assert.equal(history.canUndo(), false);
        assert.equal(getChanges(), 1);
    });

    it('取り消しの数が増えない（前からある履歴のまま）', async () => {
        const { editor, history } = await setup([part('p1', 'gone', '腕')], [{ id: 'cv9', name: '腕' }]);
        editor.togglePartVisible('p1');
        editor.linkMissingParts({ projectCanvases, toNameKey: toCanvasNameKey });
        assert.equal(history.canUndo(), true);
        editor.undo();
        assert.equal(history.canUndo(), false);
    });

    it('つなぐパーツが無いときは projectCanvases を呼ばず null', async () => {
        const { editor, getChanges } = await setup([part('p1', 'cv1', '腕')], [{ id: 'cv1', name: '腕' }]);
        let called = 0;
        const result = editor.linkMissingParts({ projectCanvases: () => { called += 1; return []; }, toNameKey: toCanvasNameKey });
        assert.equal(result, null);
        assert.equal(called, 0);
        assert.equal(getChanges(), 0);
    });

    it('同じ名前のキャンバスが無ければ変えず null', async () => {
        const { editor, getChanges } = await setup([part('p1', 'gone', '腕')], []);
        assert.equal(editor.linkMissingParts({ projectCanvases: () => [], toNameKey: toCanvasNameKey }), null);
        assert.equal(getChanges(), 0);
    });

    it('動かしている途中は何もしない', async () => {
        const { editor, selection } = await setup([part('p1', 'gone', '腕')], [{ id: 'cv9', name: '腕' }]);
        selection.setSelectedIds(['p1']);
        editor.beginPartMove();
        assert.equal(editor.linkMissingParts({ projectCanvases, toNameKey: toCanvasNameKey }), null);
    });

    it('一覧が読み込み中なら何もしない', async () => {
        const { editor, canvasState } = await setup([part('p1', 'gone', '腕')], [{ id: 'cv9', name: '腕' }]);
        canvasState.loading = true;
        assert.equal(editor.linkMissingParts({ projectCanvases, toNameKey: toCanvasNameKey }), null);
    });
});
