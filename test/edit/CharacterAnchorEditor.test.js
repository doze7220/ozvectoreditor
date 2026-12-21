/**
 * 責務：CharacterAnchorEditor の置く手順（名前・識別子・1件の取り消しとやり直し・選択を変えない・受け付けないときは置かない）を、実物の CharacterLibrary・CharacterPartEditor・HistoryManager と偽の保存先で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterAnchorEditor } from '../../js/edit/CharacterAnchorEditor.js';
import { CharacterPartEditor } from '../../js/edit/CharacterPartEditor.js';
import { CharacterLibrary } from '../../js/edit/CharacterLibrary.js';
import { HistoryManager } from '../../js/core/HistoryManager.js';
import { CharacterPartSelection } from '../../js/core/CharacterPartSelection.js';
import { releaseCharacterAnchors } from '../../js/core/CharacterAnchorRules.js';
import { resolveNextCharacterAnchorName } from '../../js/core/CharacterAnchorNameRules.js';
import { normalizeItemName } from '../../js/core/ItemAttributeRules.js';
import { PASTE_OFFSET_STEP } from '../../js/edit/ClipboardController.js';
import * as serializer from '../../js/io/CharacterSerializer.js';
import { toCanvasNameKey } from '../../js/io/DocumentFileIO.js';

/**
 * 保存先から読んだままのキャラクターの記録を作る。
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
 * @returns {object}
 */
function part(id) {
    return serializer.createPart({ id, canvasId: `cv-${id}`, canvasName: `名前${id}`, x: 10, y: 20 });
}

/**
 * 偽の保存先を作る。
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
 * 実物を組み立てる。
 * @returns {Promise<object>}
 */
async function setup() {
    const records = [rec('c-a', [part('a'), part('b')]), rec('c-b', [])];
    const library = new CharacterLibrary({ storage: createFakeStorage(records), serializer, toNameKey: toCanvasNameKey, switchProject: () => Promise.resolve(true) });
    const holder = {};
    const history = new HistoryManager({ capture: () => holder.partEditor.capture(), restore: (snapshot) => holder.partEditor.restore(snapshot) });
    const selection = new CharacterPartSelection();
    const partEditor = new CharacterPartEditor({
        characterLibrary: library, historyManager: history, createPart: serializer.createPart,
        readCanvasState: () => ({ loading: false, canvases: [] }), selection, normalizeName: normalizeItemName,
        duplicateOffset: PASTE_OFFSET_STEP, releaseCharacterAnchors
    });
    holder.partEditor = partEditor;
    const editor = new CharacterAnchorEditor({ characterLibrary: library, partEditor, createCharacterAnchor: serializer.createCharacterAnchor, resolveNextCharacterAnchorName });
    library.onChange(() => partEditor.handleLibraryChange());
    library.handleCanvasLibraryChange({
        loading: false, busy: false, canManage: true, openCanvasName: 'x',
        projects: [{ id: 'p1', name: 'G', isOpen: true, deletable: true }], project: { id: 'p1', name: 'G', deletable: true }
    });
    await library.start();
    return { library, history, partEditor, editor, selection };
}

describe('CharacterAnchorEditor 置く', () => {
    it('開いたばかりのキャラクターはアンカーが空', async () => {
        const { editor } = await setup();
        assert.deepEqual(editor.getCharacterAnchors(), []);
    });

    it('置いた値・名前（anchor1, anchor2）・識別子（パーツと重ならない）が入る', async () => {
        const { editor, partEditor } = await setup();
        assert.equal(editor.placeCharacterAnchor({ parentId: 'a', x: 5, y: 6, angle: 30 }), true);
        assert.equal(editor.placeCharacterAnchor({ parentId: null, x: 1, y: 2, angle: 0 }), true);
        const anchors = editor.getCharacterAnchors();
        assert.equal(anchors.length, 2);
        assert.deepEqual(anchors.map((anchor) => anchor.name), ['anchor1', 'anchor2']);
        assert.deepEqual({ parentId: anchors[0].parentId, x: anchors[0].x, y: anchors[0].y, angle: anchors[0].angle }, { parentId: 'a', x: 5, y: 6, angle: 30 });
        const partIds = partEditor.getParts().map((p) => p.id);
        const allIds = [...partIds, ...anchors.map((anchor) => anchor.id)];
        assert.equal(new Set(allIds).size, allIds.length);
        assert.ok(anchors.every((anchor) => anchor.id.startsWith('anchor-')));
    });

    it('1件で取り消し・やり直しでき、選択は変わらない', async () => {
        const { editor, selection, history } = await setup();
        selection.setSelectedIds(['b']);
        editor.placeCharacterAnchor({ parentId: 'a', x: 0, y: 0, angle: 0 });
        assert.deepEqual(selection.getSelectedIds(), ['b']);
        assert.equal(editor.getCharacterAnchors().length, 1);
        history.undo();
        assert.equal(editor.getCharacterAnchors().length, 0);
        assert.equal(history.canUndo(), false);
        history.redo();
        assert.equal(editor.getCharacterAnchors().length, 1);
        assert.deepEqual(selection.getSelectedIds(), ['b']);
    });

    it('親が今のパーツに無いときは置かず、履歴にも積まない', async () => {
        const { editor, history } = await setup();
        assert.equal(editor.placeCharacterAnchor({ parentId: 'zzz', x: 0, y: 0, angle: 0 }), false);
        assert.equal(history.canUndo(), false);
        assert.deepEqual(editor.getCharacterAnchors(), []);
    });

    it('受け付けないとき（引いている途中）は置かない', async () => {
        const { editor, partEditor, selection } = await setup();
        selection.setSelectedIds(['a']);
        assert.equal(partEditor.beginPartMove(), true);
        assert.equal(editor.placeCharacterAnchor({ parentId: null, x: 0, y: 0, angle: 0 }), false);
        assert.deepEqual(editor.getCharacterAnchors(), []);
    });

    it('開いているキャラクターが無いときは空の配列で、置かない', async () => {
        const closed = new CharacterAnchorEditor({ characterLibrary: { getOpenDocument: () => null }, partEditor: { commitCharacterAnchors: () => false }, createCharacterAnchor: serializer.createCharacterAnchor, resolveNextCharacterAnchorName });
        assert.deepEqual(closed.getCharacterAnchors(), []);
        assert.equal(closed.placeCharacterAnchor({ parentId: null, x: 0, y: 0, angle: 0 }), false);
    });
});
