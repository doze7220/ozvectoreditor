/**
 * 責務：CharacterLibrary の中身の自動保存（予約・500ミリ秒・確定・失敗の後の書き直し・古い書き込みの結果の扱い・切り替え前の確定の失敗での中止）を、公開APIだけを通して検証する。
 * 偽のタイマーとメモリ上の偽の保存先を使う。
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
 * 空でない中身を作る。
 * @param {number} n - 目印の数
 * @returns {object}
 */
function docWith(n) {
    return { format: 'oz-vector-editor-character', version: 1, parts: [{ n }] };
}

describe('CharacterLibrary 自動保存', () => {
    it('中身を替えても500ミリ秒の間は書かず、500ミリ秒後に1回書く（updatedAt は今になる）', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library, storage } = await startLibrary();
        library.updateOpenDocument(docWith(1));
        assert.equal(library.hasUnsavedChanges(), false);
        t.mock.timers.tick(499);
        assert.equal(storage.state.putCalls.length, 0);
        t.mock.timers.tick(1);
        assert.equal(storage.state.putCalls.length, 1);
        await flushMicrotasks();
        const written = storage.state.putCalls[0];
        assert.equal(written.id, 'c-a');
        assert.deepEqual(written.document.parts, [{ n: 1 }]);
        assert.ok(written.updatedAt > 0);
        assert.deepEqual(library.getOpenDocument(), docWith(1));
    });

    it('続けて替えると、タイマーを張り直して最後の1回だけ書く', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library, storage } = await startLibrary();
        library.updateOpenDocument(docWith(1));
        t.mock.timers.tick(400);
        library.updateOpenDocument(docWith(2));
        t.mock.timers.tick(400);
        assert.equal(storage.state.putCalls.length, 0);
        t.mock.timers.tick(100);
        assert.equal(storage.state.putCalls.length, 1);
        assert.deepEqual(storage.state.putCalls[0].document.parts, [{ n: 2 }]);
    });

    it('開いているキャラクターが無いときの updateOpenDocument は何もしない', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library, storage } = await startLibrary({ records: [] });
        library.updateOpenDocument(docWith(1));
        t.mock.timers.tick(1000);
        assert.equal(storage.state.putCalls.length, 0);
        assert.equal(library.getOpenDocument(), null);
    });

    it('確定するとすぐ書き、タイマーを解く。書き終わるまで待って真を返す', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library, storage } = await startLibrary();
        storage.state.holdPut = true;
        library.updateOpenDocument(docWith(1));
        let done = false;
        const flushing = library.flushPendingSave().then((ok) => { done = ok; });
        assert.equal(storage.state.putCalls.length, 1);
        await flushMicrotasks();
        assert.equal(done, false);
        storage.state.held[0].resolve();
        await flushing;
        assert.equal(done, true);
        t.mock.timers.tick(1000);
        assert.equal(storage.state.putCalls.length, 1);
    });

    it('書くものが無い確定は何も書かず真を返す', async () => {
        const { library, storage } = await startLibrary();
        assert.equal(await library.flushPendingSave(), true);
        assert.equal(storage.state.putCalls.length, 0);
    });

    it('確定に失敗すると偽を返し、未保存・writeFailed。次の確定で書き直して解く', async (t) => {
        silenceWarn(t);
        const { library, storage } = await startLibrary();
        library.updateOpenDocument(docWith(1));
        storage.state.failPut = true;
        assert.equal(await library.flushPendingSave(), false);
        assert.equal(library.hasUnsavedChanges(), true);
        assert.equal(library.getState().issue, 'writeFailed');
        storage.state.failPut = false;
        assert.equal(await library.flushPendingSave(), true);
        assert.equal(library.hasUnsavedChanges(), false);
        assert.equal(library.getState().issue, null);
        assert.deepEqual(storage.state.records.get('c-a').document.parts, [{ n: 1 }]);
    });

    it('自動保存の失敗の後、次の変化の自動保存が成功すると解ける', async (t) => {
        silenceWarn(t);
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library, storage } = await startLibrary();
        storage.state.failPut = true;
        library.updateOpenDocument(docWith(1));
        t.mock.timers.tick(500);
        await flushMicrotasks();
        assert.equal(library.hasUnsavedChanges(), true);
        storage.state.failPut = false;
        library.updateOpenDocument(docWith(2));
        t.mock.timers.tick(500);
        await flushMicrotasks();
        assert.equal(library.hasUnsavedChanges(), false);
        assert.equal(library.getState().issue, null);
        assert.deepEqual(storage.state.records.get('c-a').document.parts, [{ n: 2 }]);
    });

    it('古い書き込みの失敗は状態に反映しない（識別子ごとに最新の書き込みだけ見る）', async (t) => {
        silenceWarn(t);
        const { library, storage } = await startLibrary();
        storage.state.holdPut = true;
        library.updateOpenDocument(docWith(1));
        const first = library.flushPendingSave();
        library.updateOpenDocument(docWith(2));
        const second = library.flushPendingSave();
        assert.equal(storage.state.held.length, 2);
        storage.state.held[0].reject();
        await flushMicrotasks();
        assert.equal(library.hasUnsavedChanges(), false);
        assert.equal(library.getState().issue, null);
        storage.state.held[1].resolve();
        assert.equal(await first, true);
        assert.equal(await second, true);
        assert.deepEqual(storage.state.records.get('c-a').document.parts, [{ n: 2 }]);
    });

    it('書き込み中に変えた中身は、書き込みの成功で未保存の印が消えず、次の確定で書く', async () => {
        const { library, storage } = await startLibrary();
        storage.state.holdPut = true;
        library.updateOpenDocument(docWith(1));
        const first = library.flushPendingSave();
        library.updateOpenDocument(docWith(2));
        storage.state.held[0].resolve();
        await first;
        storage.state.holdPut = false;
        assert.equal(await library.flushPendingSave(), true);
        assert.deepEqual(storage.state.records.get('c-a').document.parts, [{ n: 2 }]);
    });

    it('開く前の確定に失敗したら中止し、今のキャラクターのまま（中身はメモリに残る）', async (t) => {
        silenceWarn(t);
        const { library, storage } = await startLibrary();
        library.updateOpenDocument(docWith(1));
        storage.state.failPut = true;
        assert.equal(await library.openCharacter('c-b'), false);
        assert.equal(library.getState().openCharacterId, 'c-a');
        assert.deepEqual(library.getOpenDocument(), docWith(1));
        assert.equal(library.getState().issue, 'writeFailed');
        assert.equal(library.getState().busy, false);
        assert.equal(await library.createCharacter(), false);
        assert.equal(library.getState().characters.length, 2);
    });

    it('開く前に、変更を書いてから入る', async () => {
        const { library, storage } = await startLibrary();
        library.updateOpenDocument(docWith(1));
        assert.equal(await library.openCharacter('c-b'), true);
        assert.deepEqual(storage.state.records.get('c-a').document.parts, [{ n: 1 }]);
    });

    it('プロジェクトに追いつくときは、書き込みを作ってからすぐ次へ入る（待たない）', async () => {
        const { library, storage } = await startLibrary();
        storage.state.holdPut = true;
        library.updateOpenDocument(docWith(1));
        library.handleCanvasLibraryChange(cs('p2'));
        assert.equal(storage.state.putCalls.length, 1);
        assert.equal(library.getState().openCharacterId, 'c-g');
        storage.state.held[0].resolve();
        await flushMicrotasks();
        assert.equal(library.hasUnsavedChanges(), false);
    });

    it('消している途中のキャラクターの変更は書かない', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library, storage } = await startLibrary();
        library.updateOpenDocument(docWith(1));
        storage.state.holdDelete = true;
        const deleting = library.deleteCharacter('c-a');
        t.mock.timers.tick(1000);
        assert.equal(await library.flushPendingSave(), true);
        assert.equal(storage.state.putCalls.length, 0);
        storage.state.held[0].resolve();
        await deleting;
        assert.equal(storage.state.putCalls.length, 0);
    });
});

describe('CharacterLibrary writeFailed の解除・名前の変更の updatedAt・削除失敗後の予約', () => {
    it('作成に失敗して writeFailed の後、次の作成が成功すると解ける', async (t) => {
        silenceWarn(t);
        const { library, storage } = await startLibrary();
        storage.state.failPut = true;
        assert.equal(await library.createCharacter(), false);
        assert.equal(library.getState().issue, 'writeFailed');
        storage.state.failPut = false;
        assert.equal(await library.createCharacter(), true);
        assert.equal(library.getState().issue, null);
    });

    it('削除に失敗して writeFailed の後、次の削除が成功すると解ける', async (t) => {
        silenceWarn(t);
        const { library, storage } = await startLibrary();
        storage.state.failDelete = true;
        assert.equal(await library.deleteCharacter('c-b'), false);
        assert.equal(library.getState().issue, 'writeFailed');
        storage.state.failDelete = false;
        assert.equal(await library.deleteCharacter('c-b'), true);
        assert.equal(library.getState().issue, null);
    });

    it('書けていない物が #failedIds に残る間は、削除に成功しても解けない', async (t) => {
        silenceWarn(t);
        const { library, storage } = await startLibrary();
        library.updateOpenDocument(docWith(1));
        storage.state.failPut = true;
        assert.equal(await library.flushPendingSave(), false);
        assert.equal(library.getState().issue, 'writeFailed');
        assert.equal(await library.deleteCharacter('c-b'), true);
        assert.equal(library.getState().issue, 'writeFailed');
        assert.equal(library.hasUnsavedChanges(), true);
    });

    it('中身に未保存の変更があるときの名前の変更は updatedAt を今にし、名前だけの変更では変えない', async () => {
        const { library, storage } = await startLibrary();
        assert.equal(await library.renameCharacter('c-b', 'Beta2'), true);
        assert.equal(storage.state.putCalls[0].updatedAt, 0);
        library.updateOpenDocument(docWith(1));
        assert.equal(await library.renameCharacter('c-a', 'Alpha2'), true);
        const written = storage.state.putCalls[1];
        assert.equal(written.name, 'Alpha2');
        assert.deepEqual(written.document.parts, [{ n: 1 }]);
        assert.ok(written.updatedAt > 0);
    });

    it('削除を待つ間の確定で飛ばされた中身は、削除に失敗した500ミリ秒後に書かれる', async (t) => {
        silenceWarn(t);
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library, storage } = await startLibrary();
        library.updateOpenDocument(docWith(1));
        storage.state.holdDelete = true;
        const deleting = library.deleteCharacter('c-a');
        await library.flushPendingSave();
        assert.equal(storage.state.putCalls.length, 0);
        storage.state.held[0].reject();
        assert.equal(await deleting, false);
        t.mock.timers.tick(499);
        assert.equal(storage.state.putCalls.length, 0);
        t.mock.timers.tick(1);
        assert.equal(storage.state.putCalls.length, 1);
        await flushMicrotasks();
        assert.deepEqual(storage.state.records.get('c-a').document.parts, [{ n: 1 }]);
    });

    it('削除を待つ間に替えた中身は、削除に失敗した500ミリ秒後に書かれる', async (t) => {
        silenceWarn(t);
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library, storage } = await startLibrary();
        storage.state.holdDelete = true;
        const deleting = library.deleteCharacter('c-a');
        library.updateOpenDocument(docWith(7));
        storage.state.held[0].reject();
        assert.equal(await deleting, false);
        t.mock.timers.tick(499);
        assert.equal(storage.state.putCalls.length, 0);
        t.mock.timers.tick(1);
        assert.equal(storage.state.putCalls.length, 1);
        await flushMicrotasks();
        assert.deepEqual(storage.state.records.get('c-a').document.parts, [{ n: 7 }]);
    });

    it('削除を待つ間に替えた中身は、削除に成功したら何も書かれない', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library, storage } = await startLibrary();
        storage.state.holdDelete = true;
        const deleting = library.deleteCharacter('c-a');
        library.updateOpenDocument(docWith(7));
        storage.state.held[0].resolve();
        assert.equal(await deleting, true);
        t.mock.timers.tick(1000);
        await flushMicrotasks();
        assert.equal(storage.state.putCalls.length, 0);
        assert.equal(library.hasUnsavedChanges(), false);
    });

    it('プロジェクトの削除に失敗して戻したときも、中身の書き直しを予約する', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library, storage } = await startLibrary();
        library.updateOpenDocument(docWith(1));
        let release;
        const deleting = library.deleteNodeWithCharacters('p1', () => new Promise((resolve) => { release = resolve; }));
        await library.flushPendingSave();
        assert.equal(storage.state.putCalls.length, 0);
        release(false);
        assert.equal(await deleting, false);
        t.mock.timers.tick(500);
        assert.equal(storage.state.putCalls.length, 1);
    });
});
