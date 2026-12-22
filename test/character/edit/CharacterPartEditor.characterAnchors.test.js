/**
 * 責務：CharacterPartEditor のアンカーの並びの書き込み口（commitCharacterAnchors）と、パーツを消したときの付け替え（同じ1件・取り消すと元の親）、複製でアンカーが増えないことを、実物の CharacterLibrary・HistoryManager・CharacterPartSelection と偽の保存先で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterPartEditor } from '../../../js/character/edit/CharacterPartEditor.js';
import { CharacterLibrary } from '../../../js/character/edit/CharacterLibrary.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { CharacterPartSelection } from '../../../js/character/core/CharacterPartSelection.js';
import { releaseCharacterAnchors, resolveCharacterAnchorPose } from '../../../js/character/core/CharacterAnchorRules.js';
import { normalizeItemName } from '../../../js/common/core/ItemAttributeRules.js';
import { PASTE_OFFSET_STEP } from '../../../js/vector/edit/ClipboardController.js';
import * as serializer from '../../../js/character/io/CharacterSerializer.js';
import { toCanvasNameKey } from '../../../js/common/io/DocumentFileIO.js';

/**
 * 保存先から読んだままのキャラクターの記録を作る。
 * @param {string} id - 識別子
 * @param {object[]} parts - パーツ
 * @param {object[]} anchors - アンカー
 * @returns {object}
 */
function rec(id, parts, anchors) {
    return { id, name: id, projectId: 'p1', updatedAt: 0, document: { format: 'oz-vector-editor-character', version: 1, parts, anchors } };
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
 * アンカーを作る。
 * @param {string} id - 識別子
 * @param {string|null} parentId - 親
 * @param {object} [extra] - 上書きする項目
 * @returns {object}
 */
function anchor(id, parentId, extra = {}) {
    return serializer.createCharacterAnchor({ id, name: id, parentId, x: 5, y: 0, angle: 0, ...extra });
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
 * @param {object[]} records - 初期の記録
 * @returns {Promise<object>}
 */
async function setup(records) {
    const library = new CharacterLibrary({ storage: createFakeStorage(records), serializer, toNameKey: toCanvasNameKey, switchProject: () => Promise.resolve(true) });
    const holder = {};
    const history = new HistoryManager({ capture: () => holder.editor.capture(), restore: (snapshot) => holder.editor.restore(snapshot) });
    const selection = new CharacterPartSelection();
    const editor = new CharacterPartEditor({
        characterLibrary: library, historyManager: history, createPart: serializer.createPart,
        readCanvasState: () => ({ loading: false, canvases: [] }), selection, normalizeName: normalizeItemName,
        duplicateOffset: PASTE_OFFSET_STEP, releaseCharacterAnchors
    });
    holder.editor = editor;
    library.onChange(() => editor.handleLibraryChange());
    library.handleCanvasLibraryChange({
        loading: false, busy: false, canManage: true, openCanvasName: 'x',
        projects: [{ id: 'p1', name: 'G', isOpen: true, deletable: true }], project: { id: 'p1', name: 'G', deletable: true }
    });
    await library.start();
    return { library, history, editor, selection };
}

describe('CharacterPartEditor.commitCharacterAnchors', () => {
    it('求めた並びを中身へ書き、1件で取り消し・やり直しできる。選択は変えない', async () => {
        const { library, editor, selection, history } = await setup([rec('c-a', [part('a')], [])]);
        selection.setSelectedIds(['a']);
        assert.equal(editor.commitCharacterAnchors((document) => [...document.anchors, anchor('n1', 'a')]), true);
        assert.deepEqual(library.getOpenDocument().anchors.map((a) => a.id), ['n1']);
        assert.deepEqual(selection.getSelectedIds(), ['a']);
        editor.undo();
        assert.deepEqual(library.getOpenDocument().anchors, []);
        assert.equal(history.canUndo(), false);
        editor.redo();
        assert.deepEqual(library.getOpenDocument().anchors.map((a) => a.id), ['n1']);
    });

    it('compute が null なら書かず記録しない', async () => {
        const { editor, history } = await setup([rec('c-a', [part('a')], [])]);
        assert.equal(editor.commitCharacterAnchors(() => null), false);
        assert.equal(history.canUndo(), false);
    });

    it('受け付けないとき（引いている途中）は compute を呼ばず false', async () => {
        const { editor, selection } = await setup([rec('c-a', [part('a')], [])]);
        selection.setSelectedIds(['a']);
        editor.beginPartMove();
        let called = false;
        assert.equal(editor.commitCharacterAnchors(() => { called = true; return []; }), false);
        assert.equal(called, false);
    });

    it('通知する', async () => {
        const { editor } = await setup([rec('c-a', [part('a')], [])]);
        let count = 0;
        editor.onChange(() => { count += 1; });
        editor.commitCharacterAnchors(() => [anchor('n1', null)]);
        assert.equal(count, 1);
    });
});

describe('CharacterPartEditor アンカーの選択の履歴', () => {
    it('select で選び、取り消すと前（パーツ）、やり直すと後（アンカー）の選択に戻る', async () => {
        const { editor, selection } = await setup([rec('c-a', [part('a')], [])]);
        selection.setSelectedIds(['a']);
        assert.equal(
            editor.commitCharacterAnchors((document) => [...document.anchors, anchor('n1', 'a')], { select: () => selection.setSelectedCharacterAnchorId('n1') }),
            true
        );
        assert.equal(selection.getSelectedCharacterAnchorId(), 'n1');
        editor.undo();
        assert.equal(selection.getSelectedCharacterAnchorId(), null);
        assert.deepEqual(selection.getSelectedIds(), ['a']);
        editor.redo();
        assert.equal(selection.getSelectedCharacterAnchorId(), 'n1');
        assert.deepEqual(selection.getSelectedIds(), []);
    });

    it('capture はアンカーの選択を写し、restore は戻した中身にそのアンカーが無ければパーツだけを選ぶ', async () => {
        const { editor, selection } = await setup([rec('c-a', [part('a')], [anchor('x', 'a')])]);
        selection.setSelectedCharacterAnchorId('x');
        const snapshot = editor.capture();
        assert.equal(snapshot.selectedCharacterAnchorId, 'x');
        assert.deepEqual(snapshot.selectedIds, []);
        assert.equal(editor.restore(snapshot), true);
        assert.equal(selection.getSelectedCharacterAnchorId(), 'x');
        const gone = { ...snapshot, document: { ...snapshot.document, anchors: [] }, selectedIds: ['a'] };
        assert.equal(editor.restore(gone), true);
        assert.equal(selection.getSelectedCharacterAnchorId(), null);
        assert.deepEqual(selection.getSelectedIds(), ['a']);
    });

    it('groupKey が同じ続きの変更は1件にまとまる', async () => {
        const { editor, history } = await setup([rec('c-a', [part('a')], [anchor('x', 'a')])]);
        editor.commitCharacterAnchors((d) => d.anchors.map((a) => ({ ...a, x: 6 })), { groupKey: 'k' });
        editor.commitCharacterAnchors((d) => d.anchors.map((a) => ({ ...a, x: 7 })), { groupKey: 'k' });
        editor.undo();
        assert.equal(history.canUndo(), false);
    });
});

describe('CharacterPartEditor 削除とアンカーの付け替え', () => {
    /**
     * パーツ a（回転・位置あり）の子と、b の子と、原点の子を持つ記録。
     * @returns {object}
     */
    function build() {
        return rec('c-a', [part('a', { rotation: 90 }), part('b')], [anchor('x', 'a'), anchor('y', 'b'), anchor('z', null)]);
    }

    it('消したパーツの子が、画面の上の位置と向きを保って原点の子になり、同じ1件で取り消せる（元の親に戻る）', async () => {
        const { library, editor, selection, history } = await setup([build()]);
        const before = library.getOpenDocument();
        const worldBefore = resolveCharacterAnchorPose(before.anchors[0], before.parts);
        selection.setSelectedIds(['a']);
        assert.equal(editor.deleteSelected(), true);
        const after = library.getOpenDocument();
        assert.deepEqual(after.parts.map((p) => p.id), ['b']);
        assert.deepEqual(after.anchors.map((a) => a.id), ['y', 'z', 'x']);
        const moved = after.anchors[2];
        assert.equal(moved.parentId, null);
        const worldAfter = resolveCharacterAnchorPose(moved, after.parts);
        assert.ok(Math.abs(worldAfter.x - worldBefore.x) < 1e-9);
        assert.ok(Math.abs(worldAfter.y - worldBefore.y) < 1e-9);
        assert.ok(Math.abs(worldAfter.angle - worldBefore.angle) < 1e-9);
        assert.equal(moved.name, 'x');
        editor.undo();
        const restored = library.getOpenDocument();
        assert.deepEqual(restored.parts.map((p) => p.id), ['a', 'b']);
        assert.deepEqual(restored.anchors.map((a) => [a.id, a.parentId]), [['x', 'a'], ['y', 'b'], ['z', null]]);
        assert.equal(history.canUndo(), false);
    });

    it('親に持たないパーツを消してもアンカーは変わらない', async () => {
        const { library, editor, selection } = await setup([rec('c-a', [part('a'), part('b')], [anchor('y', 'b')])]);
        const anchorsBefore = library.getOpenDocument().anchors;
        selection.setSelectedIds(['a']);
        assert.equal(editor.deleteSelected(), true);
        assert.equal(library.getOpenDocument().anchors, anchorsBefore);
    });
});

describe('CharacterPartEditor 複製とアンカー', () => {
    it('パーツを複製してもアンカーは増えず、元のパーツに残る', async () => {
        const { library, editor, selection } = await setup([rec('c-a', [part('a')], [anchor('x', 'a')])]);
        selection.setSelectedIds(['a']);
        assert.equal(editor.duplicateSelected(), true);
        const document = library.getOpenDocument();
        assert.equal(document.parts.length, 2);
        assert.deepEqual(document.anchors.map((a) => [a.id, a.parentId]), [['x', 'a']]);
    });
});
