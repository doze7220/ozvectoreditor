/**
 * 責務：CharacterLibrary の保存データの消去の開始（beginErase）と失敗の戻し（failErase）を、公開APIだけを通して検証する。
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

describe('CharacterLibrary 保存データの消去', () => {
    it('beginErase の後は、タイマーが動いても・確定しても・中身を替えても書かず、処理中・書き直し待ちがあっても未保存にならない', async (t) => {
        silenceWarn(t);
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library, storage } = await startLibrary();
        storage.state.failPut = true;
        library.updateOpenDocument(docWith(1));
        assert.equal(await library.flushPendingSave(), false);
        assert.equal(library.hasUnsavedChanges(), true);
        storage.state.failPut = false;
        library.updateOpenDocument(docWith(2));
        const writesBefore = storage.state.putCalls.length;
        library.beginErase();
        assert.equal(library.hasUnsavedChanges(), false);
        assert.equal(library.getState().busy, true);
        t.mock.timers.tick(1000);
        assert.equal(await library.flushPendingSave(), true);
        library.updateOpenDocument(docWith(3));
        t.mock.timers.tick(1000);
        assert.equal(storage.state.putCalls.length, writesBefore);
        assert.deepEqual(library.getOpenDocument(), docWith(3));
        assert.equal(library.hasUnsavedChanges(), false);
    });

    it('進行中だった書き込みが後から成功・失敗しても、issue・hasUnsavedChanges は変わらない', async (t) => {
        silenceWarn(t);
        const { library, storage } = await startLibrary();
        storage.state.holdPut = true;
        library.updateOpenDocument(docWith(1));
        const flushing = library.flushPendingSave();
        library.updateOpenDocument(docWith(2));
        void library.flushPendingSave();
        library.beginErase();
        storage.state.held[0].reject();
        storage.state.held[1].resolve();
        assert.equal(await flushing, true);
        await flushMicrotasks();
        assert.equal(library.getState().issue, null);
        assert.equal(library.hasUnsavedChanges(), false);
    });

    it('CanvasLibrary の処理中の通知が先に来ていても消去中に入り、プロジェクトに追いつかず、meta も書かない', async () => {
        const { library, storage } = await startLibrary();
        library.handleCanvasLibraryChange(cs('p1', { busy: true }));
        const writesAtStart = storage.state.metaWrites.length;
        library.beginErase();
        assert.equal(library.getState().busy, true);
        library.handleCanvasLibraryChange(cs('p2', { busy: true }));
        assert.equal(library.getState().project.id, 'p1');
        assert.equal(library.getState().openCharacterId, 'c-a');
        assert.equal(storage.state.metaWrites.length, writesAtStart);
    });

    it('beginErase は通知する', async () => {
        const { library } = await startLibrary();
        let calls = 0;
        library.onChange(() => { calls += 1; });
        library.beginErase();
        assert.ok(calls >= 1);
    });

    it('failErase の後は unavailable・未保存・知らせ savedDataEraseFailed で、処理中を解く', async () => {
        const { library } = await startLibrary();
        library.beginErase();
        library.failErase();
        const state = library.getState();
        assert.equal(state.issue, 'unavailable');
        assert.equal(state.canManage, false);
        assert.equal(state.busy, false);
        assert.deepEqual(state.notice, { kind: 'savedDataEraseFailed' });
        assert.equal(library.hasUnsavedChanges(), true);
    });

    it('消去中でないときの failErase は何もしない', async () => {
        const { library } = await startLibrary();
        let calls = 0;
        library.onChange(() => { calls += 1; });
        library.failErase();
        assert.equal(calls, 0);
        assert.equal(library.getState().issue, null);
        assert.equal(library.getState().notice, null);
        assert.equal(library.hasUnsavedChanges(), false);
    });
});
