/**
 * 責務：CharacterImporter の読み込みと後からのつなぎで、書き出していない変更の印の有無が決まりどおりになることを、
 * 実物の CharacterLibrary・CharacterPartEditor・HistoryManager・CharacterExportMarks・CharacterCanvasLink と偽の保存先・キャンバスの一覧で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterImporter } from '../../../js/character/edit/CharacterImporter.js';
import { CharacterLibrary } from '../../../js/character/edit/CharacterLibrary.js';
import { CharacterPartEditor } from '../../../js/character/edit/CharacterPartEditor.js';
import { CharacterExportMarks } from '../../../js/character/edit/CharacterExportMarks.js';
import { CharacterCanvasLink } from '../../../js/character/edit/CharacterCanvasLink.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { CharacterPartSelection } from '../../../js/character/core/CharacterPartSelection.js';
import { normalizeItemName } from '../../../js/common/core/ItemAttributeRules.js';
import { PASTE_OFFSET_STEP } from '../../../js/vector/edit/ClipboardController.js';
import { CharacterModuleExporter } from '../../../js/character/io/CharacterModuleExporter.js';
import { FileContentReader } from '../../../js/common/io/FileContentReader.js';
import * as serializer from '../../../js/character/io/CharacterSerializer.js';
import { DocumentFileIO, toCanvasNameKey } from '../../../js/common/io/DocumentFileIO.js';

/** キャラクターファイルの読み取り1件（`main.js`が渡すものと同じ形）。 */
const FILE_KINDS = [{ kind: 'character', label: 'キャラクターファイル', readText: (text) => CharacterModuleExporter.readModuleText(text) }];

const PROJECTS = [{ id: 'p1', name: 'Game A' }];

/**
 * `CanvasLibrary.getState()` の形の状態を作る（キャラクターの一覧が読む項目だけ）。
 * @returns {object}
 */
function canvasLibraryState() {
    return {
        loading: false, busy: false, canManage: true, openCanvasName: '無題 1',
        projects: PROJECTS.map((candidate) => ({ ...candidate, isOpen: true, deletable: true })),
        project: { ...PROJECTS[0], deletable: true }
    };
}

/**
 * キャラクターファイルのテキストを組み立てる（絵は付けない）。
 * @param {string[]} canvasNames - パーツの `canvasName` の並び
 * @returns {string}
 */
function fileText(canvasNames) {
    const parts = canvasNames.map((canvasName, index) => ({
        part: serializer.createPart({ id: `f${index}`, canvasId: 'x', canvasName, x: index, y: 0 }),
        canvasName, spriteFileName: null, spriteBounds: null
    }));
    return CharacterModuleExporter.toModuleText({ parts });
}

/**
 * 実物を組み立てる。
 * @param {object} [options] - `records`（前からあるキャラクターの記録）・`canvases`（開いているプロジェクトのキャンバス）
 * @returns {Promise<object>}
 */
async function setup(options = {}) {
    const records = options.records ?? [];
    const storage = {
        open: () => Promise.resolve(),
        getAllRecords: () => Promise.resolve(records.map((record) => structuredClone(record))),
        getLastOpenedIds: () => Promise.resolve({}),
        putRecord: () => Promise.resolve(),
        deleteRecords: () => Promise.resolve(),
        setLastOpenedIds: () => Promise.resolve()
    };
    const library = new CharacterLibrary({ storage, serializer, toNameKey: toCanvasNameKey, switchProject: () => Promise.resolve(true) });
    const canvasState = { loading: false, canvases: [...(options.canvases ?? [])] };
    const holder = {};
    const history = new HistoryManager({ capture: () => holder.editor.capture(), restore: (snapshot) => holder.editor.restore(snapshot) });
    const selection = new CharacterPartSelection();
    const editor = new CharacterPartEditor({
        characterLibrary: library, historyManager: history, createPart: serializer.createPart,
        readCanvasState: () => canvasState, selection, normalizeName: normalizeItemName, duplicateOffset: PASTE_OFFSET_STEP
    });
    holder.editor = editor;
    library.onChange(() => editor.handleLibraryChange());
    library.handleCanvasLibraryChange(canvasLibraryState());
    await library.start();
    const marks = new CharacterExportMarks({
        storage: { open: () => Promise.resolve(), getExportedCharacterMarks: () => Promise.resolve({}), setExportedCharacterMarks: () => Promise.resolve() },
        characterLibrary: library
    });
    await marks.start();
    const shown = { value: true };
    const canvasLibrary = {
        getState: () => ({ loading: false, rows: [], project: { id: 'p1' }, openCanvasId: null }),
        describeContainer: (id) => (id === 'p1'
            ? { rows: canvasState.canvases.map((canvas) => ({ id: canvas.id, kind: 'canvas', name: canvas.name, ancestorIds: ['p1'] })) }
            : null),
        openCanvas: () => Promise.resolve(true)
    };
    const link = new CharacterCanvasLink({
        canvasLibrary, characterLibrary: library, switchToVector: () => true,
        partEditor: editor, marks, toNameKey: toCanvasNameKey, isShown: () => shown.value
    });
    const importer = new CharacterImporter({
        characterLibrary: library, canvasLink: link, partEditor: editor, marks,
        characterAnchorEditor: { createCharacterAnchorIdIssuer: () => () => 'anchor-fake' },
        fileIO: new DocumentFileIO(), toNameKey: toCanvasNameKey,
        readFilePart: serializer.readFilePart, readFileCharacterAnchor: serializer.readFileCharacterAnchor, createEmptyDocument: serializer.createEmptyDocument,
        switchToCharacter: () => {}
    });
    /**
     * ファイルを読み込んで開く。
     * @param {string} fileName - ファイル名
     * @param {string[]} canvasNames - パーツの `canvasName` の並び
     * @param {Function} [resolveConflict] - 名前のぶつかりの答え
     * @returns {Promise<object>} 読み込みの結果
     */
    async function importFile(fileName, canvasNames, resolveConflict = async () => ({ action: 'cancel' })) {
        const { kind, result } = FileContentReader.readFileText(fileText(canvasNames), FILE_KINDS);
        assert.equal(kind, 'character');
        const outcome = await importer.importCharacter({ fileName, read: result, resolveConflict });
        if (outcome.status === 'imported') {
            assert.equal(await importer.openImported(outcome.id), true);
        }
        return outcome;
    }
    return { library, editor, history, marks, link, canvasState, importFile };
}

const OLD_RECORD = {
    id: 'c-old', name: 'hero', projectId: 'p1', updatedAt: 0,
    document: { format: 'oz-vector-editor-character', version: 1, parts: [serializer.createPart({ id: 'o1', canvasId: 'cv-1', canvasName: '腕', x: 0, y: 0 })] }
};

describe('CharacterImporter 印', () => {
    it('開いた直後は印が無い（ファイルの canvasName が一覧の名前と大文字小文字だけ違っても）', async () => {
        const { marks, importFile, library } = await setup({ canvases: [{ id: 'cv-1', name: 'LEG' }] });
        const outcome = await importFile('+hero.js', ['leg']);
        assert.equal(outcome.status, 'imported');
        assert.equal(library.getState().openCharacterId, outcome.id);
        assert.equal(library.getOpenDocument().parts[0].canvasName, 'LEG');
        assert.equal(marks.listUnexportedIds().has(outcome.id), false);
    });

    it('リネームして開くと印が付く', async () => {
        const { marks, importFile } = await setup({ records: [OLD_RECORD], canvases: [{ id: 'cv-1', name: '腕' }] });
        const outcome = await importFile('+hero.js', ['腕'], async () => ({ action: 'rename', name: 'hero 2' }));
        assert.equal(outcome.name, 'hero 2');
        assert.equal(marks.listUnexportedIds().has(outcome.id), true);
    });

    it('上書きで開くと印が無く、開いていたキャラクターの取り消しの履歴が空になる', async () => {
        const { marks, importFile, library, editor, history } = await setup({ records: [OLD_RECORD], canvases: [{ id: 'cv-1', name: '腕' }] });
        await library.openCharacter('c-old');
        assert.equal(library.getState().openCharacterId, 'c-old');
        editor.togglePartVisible('o1');
        assert.equal(history.canUndo(), true);
        assert.equal(marks.listUnexportedIds().has('c-old'), true);
        const outcome = await importFile('+hero.js', ['腕', '腕'], async () => ({ action: 'overwrite' }));
        assert.equal(outcome.id, 'c-old');
        assert.equal(outcome.overwritten, true);
        assert.equal(history.canUndo(), false);
        assert.equal(library.getOpenDocument().parts.length, 2);
        assert.equal(marks.listUnexportedIds().has('c-old'), false);
    });
});

describe('CharacterImporter 後からつなぐ', () => {
    it('つなぐ前に印が無ければ、つないでも印は無い', async () => {
        const { marks, importFile, link, canvasState, library, history } = await setup();
        const outcome = await importFile('+hero.js', ['腕']);
        assert.equal(marks.listUnexportedIds().has(outcome.id), false);
        canvasState.canvases.push({ id: 'cv-9', name: '腕' });
        assert.equal(link.linkMissingParts(), true);
        assert.equal(library.getOpenDocument().parts[0].canvasId, 'cv-9');
        assert.equal(marks.listUnexportedIds().has(outcome.id), false);
        assert.equal(history.canUndo(), false);
    });

    it('つなぐ前に印があれば、つないでも印はある', async () => {
        const { marks, importFile, link, canvasState, library } = await setup({ records: [OLD_RECORD], canvases: [{ id: 'cv-1', name: '腕' }] });
        const outcome = await importFile('+hero.js', ['Tail'], async () => ({ action: 'rename', name: 'hero 2' }));
        assert.equal(marks.listUnexportedIds().has(outcome.id), true);
        canvasState.canvases.push({ id: 'cv-9', name: 'Tail' });
        assert.equal(link.linkMissingParts(), true);
        assert.equal(library.getOpenDocument().parts[0].canvasId, 'cv-9');
        assert.equal(marks.listUnexportedIds().has(outcome.id), true);
    });

    it('つないだ後に中身を変えると印が付く', async () => {
        const { marks, importFile, link, canvasState, editor } = await setup();
        const outcome = await importFile('+hero.js', ['腕']);
        canvasState.canvases.push({ id: 'cv-9', name: '腕' });
        link.linkMissingParts();
        const partId = editor.getParts()[0].id;
        editor.togglePartVisible(partId);
        assert.equal(marks.listUnexportedIds().has(outcome.id), true);
    });

    it('つないだ後に取り消して書き出した時点へ戻ると印が外れる', async () => {
        const { marks, importFile, link, canvasState, editor, history } = await setup();
        const outcome = await importFile('+hero.js', ['腕']);
        canvasState.canvases.push({ id: 'cv-9', name: '腕' });
        link.linkMissingParts();
        editor.togglePartVisible(editor.getParts()[0].id);
        assert.equal(marks.listUnexportedIds().has(outcome.id), true);
        assert.equal(history.canUndo(), true);
        editor.undo();
        assert.equal(marks.listUnexportedIds().has(outcome.id), false);
        assert.equal(history.canUndo(), false);
    });
});
