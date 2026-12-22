/**
 * 責務：CharacterAnchorEditor の手順（置く・引く間の並び・値・付け直し・名前・複製・消す・矢印キーが1件の取り消しで、値と選択が戻る。受け付けないときは書かない）を、実物の CharacterLibrary・CharacterPartEditor・HistoryManager と偽の保存先で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterAnchorEditor } from '../../../js/character/edit/CharacterAnchorEditor.js';
import { CharacterPartEditor } from '../../../js/character/edit/CharacterPartEditor.js';
import { CharacterLibrary } from '../../../js/character/edit/CharacterLibrary.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { CharacterPartSelection } from '../../../js/character/core/CharacterPartSelection.js';
import { releaseCharacterAnchors } from '../../../js/character/core/CharacterAnchorRules.js';
import { resolveNextCharacterAnchorName, resolveCharacterAnchorRename, resolveCharacterAnchorDuplicateName } from '../../../js/character/core/CharacterAnchorNameRules.js';
import { resolveCharacterAnchorOffset } from '../../../js/character/core/CharacterAnchorTransformRules.js';
import { buildPartRows } from '../../../js/character/core/CharacterPartListRules.js';
import { normalizeItemName } from '../../../js/common/core/ItemAttributeRules.js';
import { PASTE_OFFSET_STEP } from '../../../js/vector/edit/ClipboardController.js';
import * as serializer from '../../../js/character/io/CharacterSerializer.js';
import { toCanvasNameKey } from '../../../js/common/io/DocumentFileIO.js';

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
    const editor = new CharacterAnchorEditor({
        characterLibrary: library, partEditor, createCharacterAnchor: serializer.createCharacterAnchor, selection, duplicateOffset: PASTE_OFFSET_STEP,
        resolveNextCharacterAnchorName, resolveCharacterAnchorRename, resolveCharacterAnchorDuplicateName, resolveCharacterAnchorOffset
    });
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

    it('置くと置いたアンカーが選ばれ（パーツの選択は外れる）、1件で取り消し・やり直しでき、選択も戻る', async () => {
        const { editor, selection, history } = await setup();
        selection.setSelectedIds(['b']);
        editor.placeCharacterAnchor({ parentId: 'a', x: 0, y: 0, angle: 0 });
        const placedId = editor.getCharacterAnchors()[0].id;
        assert.equal(selection.getSelectedCharacterAnchorId(), placedId);
        assert.deepEqual(selection.getSelectedIds(), []);
        history.undo();
        assert.equal(editor.getCharacterAnchors().length, 0);
        assert.deepEqual(selection.getSelectedIds(), ['b']);
        assert.equal(selection.getSelectedCharacterAnchorId(), null);
        assert.equal(history.canUndo(), false);
        history.redo();
        assert.equal(editor.getCharacterAnchors().length, 1);
        assert.equal(selection.getSelectedCharacterAnchorId(), placedId);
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
        const closed = new CharacterAnchorEditor({
            characterLibrary: { getOpenDocument: () => null }, partEditor: { commitCharacterAnchors: () => false }, createCharacterAnchor: serializer.createCharacterAnchor,
            selection: new CharacterPartSelection(), duplicateOffset: PASTE_OFFSET_STEP,
            resolveNextCharacterAnchorName, resolveCharacterAnchorRename, resolveCharacterAnchorDuplicateName, resolveCharacterAnchorOffset
        });
        assert.deepEqual(closed.getCharacterAnchors(), []);
        assert.equal(closed.placeCharacterAnchor({ parentId: null, x: 0, y: 0, angle: 0 }), false);
    });
});

/**
 * 親が原点のアンカーを2つ置き、2つ目を選んだ状態にする。
 * @param {object} env - setup の結果
 * @returns {{first: object, second: object}}
 */
function placeTwo(env) {
    env.editor.placeCharacterAnchor({ parentId: null, x: 1, y: 2, angle: 10 });
    env.editor.placeCharacterAnchor({ parentId: 'a', x: 3, y: 4, angle: 20 });
    const [first, second] = env.editor.getCharacterAnchors();
    return { first, second };
}

describe('CharacterAnchorEditor 引く間の並び', () => {
    it('引いている間は中身を書かず、離すと1件で書き、取り消しで戻る', async () => {
        const env = await setup();
        const { first } = placeTwo(env);
        const { editor, history, library } = env;
        const before = library.getOpenDocument().anchors;
        let notified = 0;
        editor.onChange(() => { notified += 1; });
        assert.equal(editor.beginCharacterAnchorDrag(first.id), true);
        assert.equal(editor.beginCharacterAnchorDrag(first.id), false);
        editor.previewCharacterAnchorDrag({ x: 50, y: 60, angle: 10 });
        assert.equal(editor.getCharacterAnchors().find((anchor) => anchor.id === first.id).x, 50);
        assert.equal(library.getOpenDocument().anchors, before);
        assert.ok(notified >= 1);
        assert.equal(editor.endCharacterAnchorDrag(), true);
        assert.equal(library.getOpenDocument().anchors.find((anchor) => anchor.id === first.id).x, 50);
        history.undo();
        assert.equal(editor.getCharacterAnchors().find((anchor) => anchor.id === first.id).x, 1);
        history.undo();
        assert.equal(editor.getCharacterAnchors().length, 1);
    });

    it('中断は書かず記録しない。動かさずに離しても記録しない', async () => {
        const env = await setup();
        const { first } = placeTwo(env);
        const { editor, history } = env;
        editor.beginCharacterAnchorDrag(first.id);
        editor.previewCharacterAnchorDrag({ x: 50, y: 60, angle: 10 });
        editor.cancelCharacterAnchorDrag();
        assert.equal(editor.getCharacterAnchors().find((anchor) => anchor.id === first.id).x, 1);
        editor.beginCharacterAnchorDrag(first.id);
        assert.equal(editor.endCharacterAnchorDrag(), false);
        history.undo();
        assert.equal(editor.getCharacterAnchors().length, 1);
    });

    it('無いアンカーは引き始められない', async () => {
        const { editor } = await setup();
        assert.equal(editor.beginCharacterAnchorDrag('zz'), false);
    });

    it('開いているキャラクターが替わったら書かない', async () => {
        const env = await setup();
        const { first } = placeTwo(env);
        const { editor, library } = env;
        editor.beginCharacterAnchorDrag(first.id);
        editor.previewCharacterAnchorDrag({ x: 50, y: 60, angle: 10 });
        await library.openCharacter('c-b');
        assert.equal(editor.endCharacterAnchorDrag(), false);
        assert.deepEqual(editor.getCharacterAnchors(), []);
    });
});

describe('CharacterAnchorEditor 値・付け直し・名前', () => {
    it('欄で値を替えると1件で、取り消しで戻る。変わらないと記録しない', async () => {
        const env = await setup();
        const { first } = placeTwo(env);
        const { editor, history } = env;
        assert.equal(editor.updateCharacterAnchor(first.id, { x: 1, y: 2, angle: 10 }), false);
        assert.equal(editor.updateCharacterAnchor(first.id, { x: 7, y: 8, angle: 9 }), true);
        const anchor = editor.getCharacterAnchors()[0];
        assert.deepEqual({ x: anchor.x, y: anchor.y, angle: anchor.angle, parentId: anchor.parentId }, { x: 7, y: 8, angle: 9, parentId: null });
        history.undo();
        assert.equal(editor.getCharacterAnchors()[0].x, 1);
    });

    it('付け直すと新しい親の一覧の一番下になり、取り消しで戻る', async () => {
        const env = await setup();
        const { first, second } = placeTwo(env);
        const { editor, history, partEditor } = env;
        assert.equal(editor.relinkCharacterAnchor(first.id, { parentId: 'a', x: 0, y: 0, angle: 0 }), true);
        const rows = buildPartRows({ parts: partEditor.getParts(), anchors: editor.getCharacterAnchors() });
        const ids = rows.map((row) => row.id);
        assert.ok(ids.indexOf(first.id) === ids.indexOf(second.id) + 1);
        assert.equal(editor.relinkCharacterAnchor(first.id, { parentId: 'a', x: 0, y: 0, angle: 0 }), false);
        assert.equal(editor.relinkCharacterAnchor(first.id, { parentId: 'zz', x: 0, y: 0, angle: 0 }), false);
        history.undo();
        assert.equal(editor.getCharacterAnchors()[0].id, first.id);
        assert.equal(editor.getCharacterAnchors()[0].parentId, null);
    });

    it('名前を受け付けると1件で替わり、使えない・同じ名前は書かず知らせを出す', async () => {
        const env = await setup();
        const { first, second } = placeTwo(env);
        const { editor, history } = env;
        assert.equal(editor.renameCharacterAnchor(first.id, '  vulcan_l '), true);
        assert.equal(editor.getCharacterAnchors()[0].name, 'vulcan_l');
        assert.equal(editor.getCharacterAnchorNotice(), null);
        assert.equal(editor.renameCharacterAnchor(second.id, '1x'), false);
        const invalid = editor.getCharacterAnchorNotice();
        assert.equal(invalid.kind, 'characterAnchorNameInvalid');
        assert.equal(invalid.name, '1x');
        assert.equal(invalid.maxLength, 64);
        assert.equal(editor.renameCharacterAnchor(second.id, 'vulcan_l'), false);
        assert.equal(editor.getCharacterAnchorNotice().kind, 'characterAnchorNameTaken');
        assert.equal(editor.getCharacterAnchors()[1].name, 'anchor2');
        editor.updateCharacterAnchor(second.id, { x: 9, y: 9, angle: 9 });
        assert.equal(editor.getCharacterAnchorNotice(), null);
        history.undo();
        history.undo();
        assert.equal(editor.getCharacterAnchors()[0].name, 'anchor1');
    });

    it('知らせは開いているキャラクターが替わると出さない', async () => {
        const env = await setup();
        const { first } = placeTwo(env);
        const { editor, library } = env;
        editor.renameCharacterAnchor(first.id, '1x');
        assert.notEqual(editor.getCharacterAnchorNotice(), null);
        await library.openCharacter('c-b');
        assert.equal(editor.getCharacterAnchorNotice(), null);
    });
});

describe('CharacterAnchorEditor 複製・消す・矢印キー', () => {
    it('複製は名前・位置をずらした写しを最後へ足して選び、1件で取り消せる', async () => {
        const env = await setup();
        const { second } = placeTwo(env);
        const { editor, selection, history } = env;
        assert.equal(editor.duplicateSelectedCharacterAnchor(), true);
        const anchors = editor.getCharacterAnchors();
        assert.equal(anchors.length, 3);
        const copy = anchors[2];
        assert.equal(copy.name, 'anchor3');
        assert.equal(copy.parentId, second.parentId);
        assert.equal(copy.angle, second.angle);
        assert.notEqual(copy.id, second.id);
        assert.equal(selection.getSelectedCharacterAnchorId(), copy.id);
        assert.ok(copy.x > second.x && copy.y > second.y);
        history.undo();
        assert.equal(editor.getCharacterAnchors().length, 2);
        assert.equal(selection.getSelectedCharacterAnchorId(), second.id);
        history.redo();
        assert.equal(selection.getSelectedCharacterAnchorId(), copy.id);
    });

    it('消すと選択が外れ、1件で取り消しでき選択も戻る', async () => {
        const env = await setup();
        const { second } = placeTwo(env);
        const { editor, selection, history } = env;
        assert.equal(editor.deleteSelectedCharacterAnchor(), true);
        assert.equal(editor.getCharacterAnchors().length, 1);
        assert.equal(selection.getSelectedCharacterAnchorId(), null);
        history.undo();
        assert.equal(editor.getCharacterAnchors().length, 2);
        assert.equal(selection.getSelectedCharacterAnchorId(), second.id);
    });

    it('選んでいないときは複製・消す・矢印キーが false（パーツの手順へ進める）', async () => {
        const { editor, selection } = await setup();
        selection.setSelectedIds(['a']);
        assert.equal(editor.duplicateSelectedCharacterAnchor(), false);
        assert.equal(editor.deleteSelectedCharacterAnchor(), false);
        assert.equal(editor.nudgeSelectedCharacterAnchor({ dx: 1, dy: 0 }), false);
        assert.deepEqual(editor.describeCharacterAnchorEditState(), { hasSelection: false });
    });

    it('矢印キーは画面の上で動かし、続けて同じアンカーなら1件にまとまる', async () => {
        const env = await setup();
        const { first } = placeTwo(env);
        const { editor, selection, history } = env;
        selection.setSelectedCharacterAnchorId(first.id);
        assert.deepEqual(editor.describeCharacterAnchorEditState(), { hasSelection: true });
        assert.equal(editor.nudgeSelectedCharacterAnchor({ dx: 1, dy: 0 }), true);
        assert.equal(editor.nudgeSelectedCharacterAnchor({ dx: 1, dy: 0 }), true);
        assert.equal(editor.getCharacterAnchors()[0].x, 3);
        history.undo();
        assert.equal(editor.getCharacterAnchors()[0].x, 1);
        assert.equal(editor.getCharacterAnchors().length, 2);
        assert.equal(selection.getSelectedCharacterAnchorId(), first.id);
    });

    it('引いている途中は矢印キー・消す・複製を受け付けない', async () => {
        const env = await setup();
        const { first } = placeTwo(env);
        const { editor, selection, partEditor } = env;
        selection.setSelectedCharacterAnchorId(first.id);
        selection.setSelectedIds(['a']);
        partEditor.beginPartMove();
        selection.setSelectedCharacterAnchorId(first.id);
        assert.equal(editor.nudgeSelectedCharacterAnchor({ dx: 1, dy: 0 }), false);
        assert.equal(editor.deleteSelectedCharacterAnchor(), false);
        assert.equal(editor.duplicateSelectedCharacterAnchor(), false);
        assert.equal(editor.getCharacterAnchors().length, 2);
    });
});

describe('CharacterAnchorEditor 読み込むアンカーの識別子の発行', () => {
    it('何度呼んでも重ならず、渡したパーツの識別子とも重ならない', async () => {
        const { editor } = await setup();
        const parts = [part('a'), part('b')];
        const issue = editor.createCharacterAnchorIdIssuer(parts);
        const ids = Array.from({ length: 200 }, () => issue());
        assert.equal(new Set(ids).size, ids.length);
        const partIds = new Set(parts.map((item) => item.id));
        assert.ok(ids.every((id) => !partIds.has(id)));
    });

    it('置く手順が出す識別子と同じ形（接頭辞）で始まる', async () => {
        const { editor } = await setup();
        editor.placeCharacterAnchor({ parentId: null, x: 0, y: 0, angle: 0 });
        const placedId = editor.getCharacterAnchors()[0].id;
        const prefix = placedId.slice(0, placedId.indexOf('-') + 1);
        const issue = editor.createCharacterAnchorIdIssuer([]);
        assert.ok(issue().startsWith(prefix));
    });

    it('別々に作った関数でもそれぞれ動く', async () => {
        const { editor } = await setup();
        const first = editor.createCharacterAnchorIdIssuer([part('a')]);
        const second = editor.createCharacterAnchorIdIssuer([part('a')]);
        assert.equal(typeof first(), 'string');
        assert.equal(typeof second(), 'string');
        assert.notEqual(first(), first());
        assert.notEqual(second(), second());
    });
});
