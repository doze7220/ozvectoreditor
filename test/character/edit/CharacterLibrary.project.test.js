/**
 * 責務：CharacterLibrary のプロジェクトの切り替えの受理・処理の途中でプロジェクトが替わるとき・プロジェクトの削除と中のキャラクターの数を、公開APIだけを通して検証する。
 * 実物の CharacterSerializer・toCanvasNameKey と、メモリ上の偽の保存先を組み合わせる。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterLibrary } from '../../../js/character/edit/CharacterLibrary.js';
import * as serializer from '../../../js/character/io/CharacterSerializer.js';
import { toCanvasNameKey } from '../../../js/common/io/DocumentFileIO.js';

const PROJECTS = [{ id: 'p1', name: 'Game A' }, { id: 'p2', name: 'Game B' }];

/**
 * console.warn を、そのテストの終了時に自動で元へ戻るモックへ置き換えて抑止する。
 * @param {import('node:test').TestContext} t - テストコンテキスト
 * @returns {object} console.warn のモック
 */
function silenceWarn(t) {
    return t.mock.method(console, 'warn', () => {});
}

/**
 * 保存先から読んだままの形のキャラクターの記録を作る。
 * @param {string} id - 識別子
 * @param {string} name - 名前
 * @param {string} projectId - プロジェクトの識別子
 * @param {number} [updatedAt=0] - 最後に中身を書いた時刻
 * @returns {object} 記録
 */
function rec(id, name, projectId, updatedAt = 0) {
    return { id, name, projectId, updatedAt, document: { format: 'oz-vector-editor-character', version: 1, parts: [] } };
}

/**
 * 保持した書き込み・削除を後から解決する Promise か、即時に解決・失敗する Promise を返す。
 * @param {object} state - 偽の保存先の状態
 * @param {string} holdKey - 保持するかのフラグ名
 * @param {string} failKey - 失敗させるかのフラグ名
 * @param {Function} apply - 成功したときに状態へ反映する関数
 * @returns {Promise<void>}
 */
function settle(state, holdKey, failKey, apply) {
    if (state[holdKey]) {
        return new Promise((resolve, reject) => {
            state.held.push({ resolve: () => { apply(); resolve(); }, reject: () => reject(new Error('held')) });
        });
    }
    if (state[failKey]) {
        return Promise.reject(new Error('fail'));
    }
    apply();
    return Promise.resolve();
}

/**
 * メモリ上の偽の保存先を作る（`CharacterStorage` と同じ公開操作）。
 * @param {object} [options] - 初期状態
 * @param {object[]} [options.records] - 初期の記録
 * @param {object} [options.lastOpened] - 最後に開いていたキャラクター
 * @returns {object} 偽の保存先（状態は state に持つ）
 */
function createFakeStorage({ records = [], lastOpened = {} } = {}) {
    const state = {
        records: new Map(records.map((record) => [record.id, structuredClone(record)])),
        lastOpened: { ...lastOpened },
        failOpen: false, failPut: false, failDelete: false, holdPut: false, holdDelete: false,
        putCalls: [], deleteCalls: [], metaWrites: [], held: []
    };
    return {
        state,
        open: () => (state.failOpen ? Promise.reject(new Error('open')) : Promise.resolve()),
        getAllRecords: () => Promise.resolve([...state.records.values()].map((record) => structuredClone(record))),
        getLastOpenedIds: () => Promise.resolve({ ...state.lastOpened }),
        putRecord: (record) => {
            const copy = structuredClone(record);
            state.putCalls.push(copy);
            return settle(state, 'holdPut', 'failPut', () => state.records.set(copy.id, copy));
        },
        deleteRecords: (ids) => {
            state.deleteCalls.push([...ids]);
            return settle(state, 'holdDelete', 'failDelete', () => ids.forEach((id) => state.records.delete(id)));
        },
        setLastOpenedIds: (ids) => {
            state.metaWrites.push({ ...ids });
            state.lastOpened = { ...ids };
            return Promise.resolve();
        }
    };
}

/**
 * `CanvasLibrary.getState()` の形の状態を作る。
 * @param {string} [projectId='p1'] - 開いているプロジェクト
 * @param {object} [override] - 上書きする値
 * @returns {object}
 */
function cs(projectId = 'p1', override = {}) {
    const project = PROJECTS.find((candidate) => candidate.id === projectId);
    return {
        loading: false, busy: false, canManage: true, openCanvasName: '無題 1',
        projects: PROJECTS.map((candidate) => ({ ...candidate, isOpen: candidate.id === projectId, deletable: true })),
        project: { ...project, deletable: true },
        ...override
    };
}

/**
 * 保存先とキャラクターの一覧を作る。
 * @param {object} [options] - 保存先の初期状態と、注入の `switchProject`
 * @returns {{storage: object, library: CharacterLibrary, switched: string[]}}
 */
function createLibrary(options = {}) {
    const storage = createFakeStorage(options);
    const switched = [];
    const library = new CharacterLibrary({
        storage,
        serializer,
        toNameKey: toCanvasNameKey,
        switchProject: options.switchProject ?? ((projectId) => { switched.push(projectId); return Promise.resolve(true); })
    });
    return { storage, library, switched };
}

/**
 * 保留中の Promise の続きを一通り進める。
 * @returns {Promise<void>}
 */
function flushMicrotasks() {
    return new Promise((resolve) => setImmediate(resolve));
}


const RECORDS = [
    rec('c-a', 'Alpha', 'p1'),
    rec('c-b', 'Beta', 'p1'),
    rec('c-g', 'Gamma', 'p2')
];

/**
 * 開いているキャラクターを持つ状態で、キャラクターの一覧を始める。
 * @param {object} [options] - 保存先の初期状態
 * @returns {Promise<{storage: object, library: CharacterLibrary, switched: string[]}>}
 */
async function startLibrary(options = { records: RECORDS }) {
    const fixture = createLibrary(options);
    fixture.library.handleCanvasLibraryChange(cs('p1'));
    await fixture.library.start();
    return fixture;
}

/**
 * プロジェクト p1 を取り除いた CanvasLibrary の状態（p2 だけ残る）。
 * @returns {object}
 */
function csWithoutP1() {
    return { ...cs('p2'), projects: [{ id: 'p2', name: 'Game B', isOpen: true, deletable: false }] };
}

describe('CharacterLibrary プロジェクトの切り替えの受理', () => {
    it('キャラクターの保存先だけが開けないときも通る。CanvasLibrary の通知の後に project が替わる', async (t) => {
        silenceWarn(t);
        const { library, storage, switched } = createLibrary({ records: RECORDS });
        storage.state.failOpen = true;
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        const state = library.getState();
        assert.equal(state.canSwitchProject, true);
        assert.equal(state.canManage, false);
        assert.equal(await library.switchProject('p2'), true);
        assert.deepEqual(switched, ['p2']);
        assert.equal(library.getState().project.id, 'p1');
        library.handleCanvasLibraryChange(cs('p2'));
        assert.equal(library.getState().project.id, 'p2');
    });

    it('自分が読み込み中のときは受理せず、注入の switchProject を呼ばない', async () => {
        const { library, switched } = createLibrary({ records: RECORDS });
        library.handleCanvasLibraryChange(cs('p1'));
        assert.equal(library.getState().canSwitchProject, false);
        assert.equal(await library.switchProject('p2'), false);
        assert.deepEqual(switched, []);
    });

    it('CanvasLibrary が読み込み中・処理中のときは受理しない', async () => {
        const { library, switched } = await startLibrary();
        library.handleCanvasLibraryChange(cs('p1', { busy: true }));
        assert.equal(library.getState().canSwitchProject, false);
        assert.equal(await library.switchProject('p2'), false);
        library.handleCanvasLibraryChange(cs('p1', { loading: true }));
        assert.equal(library.getState().canSwitchProject, false);
        assert.equal(await library.switchProject('p2'), false);
        assert.deepEqual(switched, []);
    });

    it('自分が処理中のときは受理しない', async () => {
        const { library, storage, switched } = await startLibrary();
        storage.state.holdDelete = true;
        const deleting = library.deleteCharacter('c-b');
        assert.equal(library.getState().canSwitchProject, false);
        assert.equal(await library.switchProject('p2'), false);
        storage.state.held[0].resolve();
        await deleting;
        assert.deepEqual(switched, []);
    });

    it('CanvasLibrary の canManage が偽のときは受理しない', async () => {
        const { library, switched } = await startLibrary();
        library.handleCanvasLibraryChange(cs('p1', { canManage: false }));
        assert.equal(library.getState().canSwitchProject, false);
        assert.equal(await library.switchProject('p2'), false);
        assert.deepEqual(switched, []);
    });

    it('今のプロジェクト・知らないプロジェクトへは呼ばずに偽を返す', async () => {
        const { library, switched } = await startLibrary();
        assert.equal(await library.switchProject('p1'), false);
        assert.equal(await library.switchProject('nothing'), false);
        assert.deepEqual(switched, []);
    });

    it('注入の switchProject が偽・例外のときは知らせ projectSwitchFailed を出す。次の切り替えで消える', async (t) => {
        silenceWarn(t);
        let mode = 'false';
        const { library } = await startLibrary({
            records: RECORDS,
            switchProject: () => (mode === 'throw' ? Promise.reject(new Error('x')) : Promise.resolve(mode === 'true'))
        });
        assert.equal(await library.switchProject('p2'), false);
        assert.deepEqual(library.getState().notice, { kind: 'projectSwitchFailed' });
        mode = 'throw';
        assert.equal(await library.switchProject('p2'), false);
        assert.deepEqual(library.getState().notice, { kind: 'projectSwitchFailed' });
        mode = 'true';
        assert.equal(await library.switchProject('p2'), true);
        assert.equal(library.getState().notice, null);
    });
});

describe('CharacterLibrary 処理の途中でプロジェクトが替わる', () => {
    it('作る書き込みを待つ間にプロジェクトが替わっても、記録は押したときのプロジェクトに入り、終わりに今のプロジェクトの物が開く', async () => {
        const { library, storage } = await startLibrary();
        storage.state.holdPut = true;
        const creating = library.createCharacter();
        await flushMicrotasks();
        assert.equal(library.getState().busy, true);
        library.handleCanvasLibraryChange(cs('p2'));
        assert.equal(library.getState().busy, true);
        assert.equal(library.getState().project.id, 'p1');
        storage.state.held[0].resolve();
        assert.equal(await creating, true);
        assert.equal(storage.state.putCalls[0].projectId, 'p1');
        const state = library.getState();
        assert.equal(state.busy, false);
        assert.equal(state.project.id, 'p2');
        assert.equal(state.openCharacterId, 'c-g');
        library.handleCanvasLibraryChange(cs('p1'));
        assert.equal(library.getState().characters.some((c) => c.name === 'キャラクター 1'), true);
    });

    it('削除を待つ間にプロジェクトが替わっても、終わりに今のプロジェクトの物が開く', async () => {
        const { library, storage } = await startLibrary();
        storage.state.holdDelete = true;
        const deleting = library.deleteCharacter('c-a');
        library.handleCanvasLibraryChange(cs('p2'));
        assert.equal(library.getState().openCharacterId, 'c-a');
        storage.state.held[0].resolve();
        assert.equal(await deleting, true);
        assert.equal(library.getState().project.id, 'p2');
        assert.equal(library.getState().openCharacterId, 'c-g');
        assert.equal(library.getState().busy, false);
    });
});

describe('CharacterLibrary プロジェクトの削除と数', () => {
    const lost = rec('c-l', 'Lost', 'gone');

    it('成功すると、プロジェクトの中のキャラクター（みなしを含む）の記録を1回で消し、途中で別のプロジェクトの物として出さない', async () => {
        const { library, storage } = await startLibrary({ records: [...RECORDS, lost] });
        assert.equal(library.countProjectCharacters('p1'), 3);
        let midList = null;
        const deleted = await library.deleteNodeWithCharacters('p1', async (id) => {
            assert.equal(id, 'p1');
            assert.equal(library.getState().busy, true);
            library.handleCanvasLibraryChange(csWithoutP1());
            midList = library.getState().characters.map((c) => c.id);
            return true;
        });
        assert.equal(deleted, true);
        assert.deepEqual(midList, []);
        assert.deepEqual(storage.state.deleteCalls, [['c-a', 'c-b', 'c-l']]);
        const state = library.getState();
        assert.equal(state.busy, false);
        assert.equal(state.project.id, 'p2');
        assert.deepEqual(state.characters.map((c) => c.id), ['c-g']);
        assert.equal(state.openCharacterId, 'c-g');
    });

    it('プロジェクトの削除が偽・例外のときは、1件も消さず、一覧に戻る', async (t) => {
        silenceWarn(t);
        const { library, storage } = await startLibrary();
        assert.equal(await library.deleteNodeWithCharacters('p1', () => Promise.resolve(false)), false);
        assert.equal(await library.deleteNodeWithCharacters('p1', () => Promise.reject(new Error('x'))), false);
        assert.equal(storage.state.deleteCalls.length, 0);
        assert.deepEqual(library.getState().characters.map((c) => c.id), ['c-a', 'c-b']);
        assert.equal(library.getState().busy, false);
    });

    it('記録の削除に失敗したら戻して writeFailed。キャラクターは一番目のプロジェクトの物として残る', async (t) => {
        silenceWarn(t);
        const { library, storage } = await startLibrary();
        storage.state.failDelete = true;
        const deleted = await library.deleteNodeWithCharacters('p1', async () => {
            library.handleCanvasLibraryChange(csWithoutP1());
            return true;
        });
        assert.equal(deleted, true);
        assert.equal(library.getState().issue, 'writeFailed');
        assert.deepEqual(library.getState().characters.map((c) => c.id), ['c-a', 'c-b', 'c-g']);
        assert.equal(storage.state.records.has('c-a'), true);
    });

    it('キャラクターが0件のプロジェクトでは、記録の削除を呼ばない', async () => {
        const { library, storage } = await startLibrary({ records: [rec('c-a', 'Alpha', 'p1')] });
        const deleted = await library.deleteNodeWithCharacters('p2', async () => true);
        assert.equal(deleted, true);
        assert.equal(storage.state.deleteCalls.length, 0);
    });

    it('読み込みの途中は、数は null・削除は deleteNode を呼ばずに偽。フォルダはそのまま deleteNode へ渡る', async () => {
        const { library } = createLibrary({ records: RECORDS });
        library.handleCanvasLibraryChange(cs('p1'));
        assert.equal(library.countProjectCharacters('p1'), null);
        let called = 0;
        assert.equal(await library.deleteNodeWithCharacters('p1', async () => { called += 1; return true; }), false);
        assert.equal(called, 0);
        assert.equal(await library.deleteNodeWithCharacters('folder-1', async (id) => { called += 1; return id === 'folder-1'; }), true);
        assert.equal(called, 1);
    });

    it('自分の処理中は、数は null・削除は deleteNode を呼ばずに偽', async () => {
        const { library, storage } = await startLibrary();
        storage.state.holdPut = true;
        const creating = library.createCharacter();
        await flushMicrotasks();
        assert.equal(library.countProjectCharacters('p1'), null);
        let called = 0;
        assert.equal(await library.deleteNodeWithCharacters('p1', async () => { called += 1; return true; }), false);
        assert.equal(called, 0);
        storage.state.held[0].resolve();
        await creating;
        assert.equal(library.countProjectCharacters('p1'), 3);
    });

    it('保存先が開けないときは、0件で deleteNode だけが呼ばれる', async (t) => {
        silenceWarn(t);
        const { library, storage } = createLibrary({ records: RECORDS });
        storage.state.failOpen = true;
        library.handleCanvasLibraryChange(cs('p1'));
        await library.start();
        assert.equal(library.countProjectCharacters('p1'), 0);
        let called = 0;
        assert.equal(await library.deleteNodeWithCharacters('p1', async () => { called += 1; return true; }), true);
        assert.equal(called, 1);
        assert.equal(storage.state.deleteCalls.length, 0);
    });
});
