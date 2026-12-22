/**
 * 責務：CharacterLibrary の全部の中身を読む口 `listDocuments`・プロジェクトの中身を読む口 `listProjectDocuments` と直す口 `reviseDocuments`（変わった記録だけの書き直しの予約・通知しない・消去中・保存先が使えないとき）を、公開APIだけを通して検証する。
 * 偽のタイマーとメモリ上の偽の保存先を使う。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterLibrary } from '../../../js/character/edit/CharacterLibrary.js';
import * as serializer from '../../../js/character/io/CharacterSerializer.js';
import { toCanvasNameKey } from '../../../js/common/io/DocumentFileIO.js';

const PROJECTS = [{ id: 'p1', name: 'Game A' }, { id: 'p2', name: 'Game B' }];
const AUTOSAVE_MS = 500;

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
 * @returns {object} 偽の保存先（書き込みは state.putCalls に残る）
 */
function createFakeStorage(records) {
    const state = { records: new Map(records.map((record) => [record.id, structuredClone(record)])), putCalls: [], failOpen: false };
    return {
        state,
        open: () => (state.failOpen ? Promise.reject(new Error('open')) : Promise.resolve()),
        getAllRecords: () => Promise.resolve([...state.records.values()].map((record) => structuredClone(record))),
        getLastOpenedIds: () => Promise.resolve({}),
        putRecord: (record) => {
            state.putCalls.push(structuredClone(record));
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
 * 中身の `parts` に目印を足した新しい中身を返す。
 * @param {object} document - 元の中身
 * @returns {object}
 */
function withMark(document) {
    return { ...document, parts: [...document.parts, { id: 'mark' }] };
}

describe('CharacterLibrary.listDocuments', () => {
    it('読み込み中は空', () => {
        const { library } = createLibrary();
        assert.deepEqual(library.listDocuments(), []);
    });

    it('全プロジェクトの記録の識別子・名前・中身を返す', async () => {
        const { library } = await startLibrary();
        const documents = library.listDocuments();
        assert.deepEqual(documents.map((entry) => entry.id).sort(), ['c-a', 'c-b', 'c-g']);
        assert.equal(documents.find((entry) => entry.id === 'c-g').name, 'Gamma');
        assert.equal(documents[0].document.parts.length, 0);
    });

    it('消している途中の記録は除く', async (t) => {
        const { library, storage } = await startLibrary();
        let release;
        storage.deleteRecords = () => new Promise((resolve) => { release = resolve; });
        const deleting = library.deleteCharacter('c-b');
        assert.deepEqual(library.listDocuments().map((entry) => entry.id).sort(), ['c-a', 'c-g']);
        release();
        await deleting;
        assert.deepEqual(library.listDocuments().map((entry) => entry.id).sort(), ['c-a', 'c-g']);
        t.mock.timers.reset();
    });
});

describe('CharacterLibrary.listProjectDocuments', () => {
    it('読み込み中は空', () => {
        const { library } = createLibrary();
        assert.deepEqual(library.listProjectDocuments('p1'), []);
    });

    it('そのプロジェクトの記録を名前順で、識別子・名前・中身で返す', async () => {
        const { library } = await startLibrary([rec('c-z', 'Zed', 'p1'), rec('c-a', 'Alpha', 'p1'), rec('c-g', 'Gamma', 'p2')]);
        const documents = library.listProjectDocuments('p1');
        assert.deepEqual(documents.map((entry) => entry.name), ['Alpha', 'Zed']);
        assert.deepEqual(Object.keys(documents[0]).sort(), ['document', 'id', 'name']);
        assert.equal(documents[0].id, 'c-a');
        assert.deepEqual(library.listProjectDocuments('p2').map((entry) => entry.id), ['c-g']);
    });

    it('プロジェクトが無い記録は先頭のプロジェクトのものとして出す（みなし）', async () => {
        const { library } = await startLibrary([rec('c-a', 'Alpha', 'p1'), rec('c-lost', 'Lost', 'gone')]);
        assert.deepEqual(library.listProjectDocuments('p1').map((entry) => entry.id), ['c-a', 'c-lost']);
        assert.deepEqual(library.listProjectDocuments('p2'), []);
    });

    it('消している途中の記録は除く', async () => {
        const { library, storage } = await startLibrary();
        let release;
        storage.deleteRecords = () => new Promise((resolve) => { release = resolve; });
        const deleting = library.deleteCharacter('c-b');
        assert.deepEqual(library.listProjectDocuments('p1').map((entry) => entry.id), ['c-a']);
        release();
        await deleting;
    });

    it('知らないプロジェクトは空', async () => {
        const { library } = await startLibrary();
        assert.deepEqual(library.listProjectDocuments('nope'), []);
    });
});

describe('CharacterLibrary.reviseDocuments', () => {
    it('変わった記録だけ500ミリ秒後に書かれ、戻り値は開いている中身を替えたか', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library, storage } = await startLibrary();
        const changed = library.reviseDocuments((document) => (document.parts.length === 0 && library.listDocuments().find((e) => e.document === document).id === 'c-g' ? withMark(document) : document));
        assert.equal(changed, false);
        assert.equal(storage.state.putCalls.length, 0);
        t.mock.timers.tick(AUTOSAVE_MS);
        await new Promise((resolve) => setImmediate(resolve));
        assert.deepEqual(storage.state.putCalls.map((record) => record.id), ['c-g']);
        assert.equal(storage.state.putCalls[0].document.parts[0].id, 'mark');
    });

    it('開いている記録を替えたら真。メモリの中身も替わる', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library, storage } = await startLibrary();
        assert.equal(library.reviseDocuments(withMark), true);
        assert.equal(library.getOpenDocument().parts.length, 1);
        t.mock.timers.tick(AUTOSAVE_MS);
        await new Promise((resolve) => setImmediate(resolve));
        assert.deepEqual(storage.state.putCalls.map((record) => record.id).sort(), ['c-a', 'c-b', 'c-g']);
    });

    it('同じ物を返すと書かず、予約も張らない', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library, storage } = await startLibrary();
        assert.equal(library.reviseDocuments((document) => document), false);
        t.mock.timers.tick(AUTOSAVE_MS * 2);
        await new Promise((resolve) => setImmediate(resolve));
        assert.equal(storage.state.putCalls.length, 0);
    });

    it('通知しない', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library } = await startLibrary();
        let notified = 0;
        library.onChange(() => { notified += 1; });
        library.reviseDocuments(withMark);
        assert.equal(notified, 0);
    });

    it('読み込み中は何もせず false', () => {
        const { library } = createLibrary();
        let called = 0;
        assert.equal(library.reviseDocuments((document) => { called += 1; return document; }), false);
        assert.equal(called, 0);
    });

    it('消去中は何もせず false（書かない）', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library, storage } = await startLibrary();
        library.beginErase();
        let called = 0;
        assert.equal(library.reviseDocuments((document) => { called += 1; return withMark(document); }), false);
        assert.equal(called, 0);
        t.mock.timers.tick(AUTOSAVE_MS);
        await new Promise((resolve) => setImmediate(resolve));
        assert.equal(storage.state.putCalls.length, 0);
    });

    it('保存先が使えないときはメモリだけ替え、書かない', async (t) => {
        t.mock.method(console, 'warn', () => {});
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const fixture = createLibrary();
        fixture.storage.state.failOpen = true;
        fixture.library.handleCanvasLibraryChange(cs());
        await fixture.library.start();
        assert.equal(fixture.library.listDocuments().length, 0);
        assert.equal(fixture.library.reviseDocuments(withMark), false);
        t.mock.timers.tick(AUTOSAVE_MS);
        await new Promise((resolve) => setImmediate(resolve));
        assert.equal(fixture.storage.state.putCalls.length, 0);
    });

    it('消している途中の記録は飛ばす', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library, storage } = await startLibrary();
        let release;
        storage.deleteRecords = () => new Promise((resolve) => { release = resolve; });
        const deleting = library.deleteCharacter('c-b');
        let calls = 0;
        library.reviseDocuments((document) => { calls += 1; return document; });
        assert.equal(calls, 2);
        release();
        await deleting;
    });

    it('revise の例外はその記録だけ捕まえ、ほかの記録は続ける', async (t) => {
        const warn = t.mock.method(console, 'warn', () => {});
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { library, storage } = await startLibrary();
        let count = 0;
        const changed = library.reviseDocuments((document) => {
            count += 1;
            if (count === 1) {
                throw new Error('boom');
            }
            return withMark(document);
        });
        assert.equal(count, 3);
        assert.ok(warn.mock.callCount() >= 1);
        assert.equal(typeof changed, 'boolean');
        t.mock.timers.tick(AUTOSAVE_MS);
        await new Promise((resolve) => setImmediate(resolve));
        assert.equal(storage.state.putCalls.length, 2);
    });
});
