/**
 * 責務：CharacterLibrary のファイルから読んだ中身の口（名前の確かめ `checkNewCharacterName`・開かずに作る `createCharacterFromFile`・上書きする `overwriteCharacterFromFile`）を、公開APIだけを通して検証する。
 * メモリ上の偽の保存先（素のオブジェクト）を使う。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterLibrary } from '../../../js/character/edit/CharacterLibrary.js';
import * as serializer from '../../../js/character/io/CharacterSerializer.js';
import { toCanvasNameKey } from '../../../js/common/io/DocumentFileIO.js';

const PROJECTS = [{ id: 'p1', name: 'Game A' }, { id: 'p2', name: 'Game B' }];

/**
 * 保存先から読んだままの形のキャラクターの記録を作る。
 * @param {string} id - 識別子
 * @param {string} name - 名前
 * @param {string} projectId - プロジェクトの識別子
 * @returns {object} 記録
 */
function rec(id, name, projectId) {
    return { id, name, projectId, updatedAt: 0, document: { format: 'oz-vector-editor-character', version: 1, parts: [] } };
}

/**
 * メモリ上の偽の保存先を作る。
 * @param {object[]} records - 初期の記録
 * @returns {object} 偽の保存先（書き込みは state.putCalls に残る。state.failPut が真なら書き込みを失敗させる）
 */
function createFakeStorage(records) {
    const state = { records: new Map(records.map((record) => [record.id, structuredClone(record)])), putCalls: [], failPut: false };
    return {
        state,
        open: () => Promise.resolve(),
        getAllRecords: () => Promise.resolve([...state.records.values()].map((record) => structuredClone(record))),
        getLastOpenedIds: () => Promise.resolve({}),
        putRecord: (record) => {
            if (state.failPut) {
                return Promise.reject(new Error('put'));
            }
            state.putCalls.push(structuredClone(record));
            state.records.set(record.id, structuredClone(record));
            return Promise.resolve();
        },
        deleteRecords: () => Promise.resolve(),
        setLastOpenedIds: () => Promise.resolve()
    };
}

/**
 * `CanvasLibrary.getState()` の形の状態を作る。
 * @param {object} [override] - 上書きする値
 * @returns {object}
 */
function cs(override = {}) {
    return {
        loading: false, busy: false, canManage: true, openCanvasName: '無題 1',
        projects: PROJECTS.map((candidate) => ({ ...candidate, isOpen: candidate.id === 'p1', deletable: true })),
        project: { ...PROJECTS[0], deletable: true },
        ...override
    };
}

const RECORDS = [rec('c-a', 'Alpha', 'p1'), rec('c-b', 'Beta', 'p1'), rec('c-g', 'Gamma', 'p2')];

/**
 * 保存先と一覧を作る（まだ start しない）。
 * @param {object[]} [records] - 初期の記録
 * @returns {{storage: object, library: CharacterLibrary}}
 */
function createLibrary(records = RECORDS) {
    const storage = createFakeStorage(records);
    const library = new CharacterLibrary({
        storage,
        serializer,
        toNameKey: toCanvasNameKey,
        switchProject: () => Promise.resolve(true)
    });
    return { storage, library };
}

/**
 * 開いているキャラクター（Alpha）を持つ状態で始める。
 * @param {object[]} [records] - 初期の記録
 * @returns {Promise<{storage: object, library: CharacterLibrary}>}
 */
async function startLibrary(records = RECORDS) {
    const fixture = createLibrary(records);
    fixture.library.handleCanvasLibraryChange(cs());
    await fixture.library.start();
    return fixture;
}

/**
 * 目印の入った中身を作る。
 * @param {string} mark - 目印
 * @returns {object}
 */
function docOf(mark) {
    return { format: 'oz-vector-editor-character', version: 1, parts: [{ id: mark }] };
}

describe('CharacterLibrary.checkNewCharacterName', () => {
    it('名前を正規化する（前後の空白を除く）', async () => {
        const { library } = await startLibrary();
        const check = library.checkNewCharacterName('  hero  ');
        assert.equal(check.name, 'hero');
        assert.equal(check.conflict, null);
        assert.equal(check.suggestion, null);
        assert.equal(check.projectName, 'Game A');
    });

    it('空の名前は「キャラクター n」', async () => {
        const { library } = await startLibrary();
        assert.equal(library.checkNewCharacterName('').name, 'キャラクター 1');
        assert.equal(library.checkNewCharacterName(null).name, 'キャラクター 1');
    });

    it('同じ名前（比べ方の元が同じ）はぶつかりとして返し、番号を足した候補を出す', async () => {
        const { library } = await startLibrary();
        const check = library.checkNewCharacterName('alpha');
        assert.deepEqual(check.conflict, { id: 'c-a', name: 'Alpha' });
        assert.equal(check.suggestion, 'alpha 2');
    });

    it('候補もぶつかるときは次の番号', async () => {
        const { library } = await startLibrary([rec('c-a', 'Alpha', 'p1'), rec('c-a2', 'Alpha 2', 'p1')]);
        assert.equal(library.checkNewCharacterName('Alpha').suggestion, 'Alpha 3');
    });

    it('別のプロジェクトの名前は見ない', async () => {
        const { library } = await startLibrary();
        const check = library.checkNewCharacterName('Gamma');
        assert.equal(check.conflict, null);
        assert.equal(check.suggestion, null);
    });

    it('状態を変えず、通知も知らせも出さない', async () => {
        const { library } = await startLibrary();
        let notified = 0;
        library.onChange(() => { notified += 1; });
        const before = JSON.stringify(library.getState());
        library.checkNewCharacterName('Alpha');
        assert.equal(notified, 0);
        assert.equal(JSON.stringify(library.getState()), before);
    });
});

describe('CharacterLibrary.createCharacterFromFile', () => {
    it('開かずに作り、識別子を返す。開いているキャラクターは替えない', async () => {
        const { library, storage } = await startLibrary();
        const document = docOf('new');
        const id = await library.createCharacterFromFile('hero', document);
        assert.equal(typeof id, 'string');
        const state = library.getState();
        assert.equal(state.openCharacterId, 'c-a');
        assert.ok(state.characters.some((character) => character.id === id && character.name === 'hero'));
        const written = storage.state.putCalls.find((record) => record.id === id);
        assert.equal(written.projectId, 'p1');
        assert.deepEqual(written.document, document);
        assert.deepEqual(library.listDocuments().find((entry) => entry.id === id).document, document);
    });

    it('空の名前は「キャラクター n」で作る', async () => {
        const { library } = await startLibrary();
        const id = await library.createCharacterFromFile('', docOf('x'));
        assert.equal(library.getState().characters.find((character) => character.id === id).name, 'キャラクター 1');
    });

    it('ぶつかる名前は作らず null（書き込みも通知もしない）', async () => {
        const { library, storage } = await startLibrary();
        const id = await library.createCharacterFromFile('alpha', docOf('x'));
        assert.equal(id, null);
        assert.equal(storage.state.putCalls.length, 0);
        assert.equal(library.getState().characters.length, 2);
    });

    it('受理しない（読み込み中・処理中・保存先が使えない）ときは null', async () => {
        const loading = createLibrary();
        assert.equal(await loading.library.createCharacterFromFile('hero', docOf('x')), null);

        const { library } = await startLibrary();
        library.handleCanvasLibraryChange(cs({ busy: true }));
        assert.equal(await library.createCharacterFromFile('hero', docOf('x')), null);
        library.handleCanvasLibraryChange(cs({ canManage: false }));
        assert.equal(await library.createCharacterFromFile('hero', docOf('x')), null);
    });

    it('書き込みに失敗したら作らず null（一覧に残らず、writeFailed）', async () => {
        const { library, storage } = await startLibrary();
        storage.state.failPut = true;
        const id = await library.createCharacterFromFile('hero', docOf('x'));
        assert.equal(id, null);
        assert.equal(library.getState().characters.some((character) => character.name === 'hero'), false);
        assert.equal(library.getState().issue, 'writeFailed');
        assert.equal(library.getState().busy, false);
    });

    it('作った後は処理中でなくなり、続けて作れる', async () => {
        const { library } = await startLibrary();
        const first = await library.createCharacterFromFile('hero', docOf('1'));
        const second = await library.createCharacterFromFile('hero', docOf('2'));
        assert.equal(typeof first, 'string');
        assert.equal(second, null);
        assert.equal(library.getState().busy, false);
    });
});

describe('CharacterLibrary.overwriteCharacterFromFile', () => {
    it('識別子・名前・プロジェクトを保って中身を入れ替え、書き込む', async () => {
        const { library, storage } = await startLibrary();
        const document = docOf('over');
        assert.equal(await library.overwriteCharacterFromFile('c-b', document), true);
        const entry = library.listDocuments().find((candidate) => candidate.id === 'c-b');
        assert.equal(entry.name, 'Beta');
        assert.deepEqual(entry.document, document);
        const written = storage.state.putCalls.find((record) => record.id === 'c-b');
        assert.equal(written.projectId, 'p1');
        assert.equal(written.name, 'Beta');
        assert.deepEqual(written.document, document);
        assert.equal(library.getState().openCharacterId, 'c-a');
    });

    it('開いているキャラクターも上書きでき、開いたまま中身が替わる', async () => {
        const { library } = await startLibrary();
        const document = docOf('open');
        assert.equal(await library.overwriteCharacterFromFile('c-a', document), true);
        assert.deepEqual(library.getOpenDocument(), document);
        assert.equal(library.getState().openCharacterId, 'c-a');
    });

    it('書き込みに失敗してもメモリは新しいまま true（writeFailed・未保存）', async () => {
        const { library, storage } = await startLibrary();
        storage.state.failPut = true;
        const document = docOf('over');
        assert.equal(await library.overwriteCharacterFromFile('c-b', document), true);
        assert.deepEqual(library.listDocuments().find((entry) => entry.id === 'c-b').document, document);
        assert.equal(library.getState().issue, 'writeFailed');
        assert.equal(library.hasUnsavedChanges(), true);
    });

    it('一覧に無い識別子・受理しないときは false で何も変えない', async () => {
        const { library, storage } = await startLibrary();
        assert.equal(await library.overwriteCharacterFromFile('nothing', docOf('x')), false);
        library.handleCanvasLibraryChange(cs({ busy: true }));
        assert.equal(await library.overwriteCharacterFromFile('c-b', docOf('x')), false);
        assert.equal(library.listDocuments().find((entry) => entry.id === 'c-b').document.parts.length, 0);
        assert.equal(storage.state.putCalls.length, 0);
    });

    it('上書きの後は処理中でなくなる', async () => {
        const { library } = await startLibrary();
        await library.overwriteCharacterFromFile('c-b', docOf('x'));
        assert.equal(library.getState().busy, false);
    });
});
