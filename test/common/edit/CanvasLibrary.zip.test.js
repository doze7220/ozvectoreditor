/**
 * 責務: CanvasLibrary の読むだけの照会（describeContainer・readCanvasDocument）を、公開APIだけを通して検証する。
 * 実物のVectorModel・HistoryManager・SnapshotAdapterとメモリ上の偽の保存先を組み合わせる。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasLibrary } from '../../../js/common/edit/CanvasLibrary.js';
import { SnapshotAdapter } from '../../../js/vector/edit/SnapshotAdapter.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';

/**
 * console.warn を、そのテストの終了時に自動で元へ戻るモックへ置き換えて抑止する。
 * @param {import('node:test').TestContext} t - テストコンテキスト
 * @returns {object} console.warn のモック
 */
function silenceWarn(t) {
    return t.mock.method(console, 'warn', () => {});
}

/**
 * 空の作業データを持つ記録を作る。
 * @param {string} id - 識別子
 * @param {string} name - 名前
 * @param {number} updatedAt - 最終更新日時
 * @returns {object} 記録
 */
function makeRecord(id, name, updatedAt) {
    return { id, name, updatedAt, document: DocumentSerializer.serialize([]) };
}

/**
 * JSON経由の複製を返す。
 * @param {*} value - 複製する値
 * @returns {*} 複製
 */
function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

/**
 * メモリ上の偽の保存先を作る（`CanvasStorage`と同じ公開操作）。呼び出し回数と失敗はフラグで指定する。
 * @param {object} [options] - 初期状態
 * @param {object[]} [options.records] - 初期の記録
 * @param {*} [options.tree] - 保存されている構成
 * @param {string[]} [options.collapsed] - 保存されている閉じている識別子
 * @returns {object} 偽の保存先（状態は state に持つ）
 */
function createFakeStorage({ records = [], tree = null, collapsed = null } = {}) {
    const state = {
        records: new Map(records.map((record) => [record.id, record])),
        tree,
        collapsed,
        unexported: null,
        lastOpenedId: null,
        failOpen: false,
        failGetRecord: false,
        getRecordCount: 0,
        commitCount: 0,
        putCount: 0,
        putWithTreeCount: 0
    };
    return {
        state,
        open: () => (state.failOpen ? Promise.reject(new Error('open failed')) : Promise.resolve()),
        getAllRecords: () => Promise.resolve([...state.records.values()]),
        getLastOpenedId: () => Promise.resolve(state.lastOpenedId),
        getCanvasTree: () => Promise.resolve(state.tree),
        getCollapsedNodeIds: () => Promise.resolve(state.collapsed),
        /**
         * @returns {Promise<null>} 書き出していない変更の印は保存されていない
         */
        getUnexportedCanvasIds: () => Promise.resolve(state.unexported),
        /**
         * @param {string[]} ids 書き込まれる印のあるキャンバスの識別子
         * @returns {Promise<void>} 書き込みの完了
         */
        setUnexportedCanvasIds: (ids) => {
            state.unexported = ids;
            return Promise.resolve();
        },
        getProjectLastOpenedIds: () => Promise.resolve(null),
        setProjectLastOpenedIds: () => Promise.resolve(),
        setCollapsedNodeIds: (ids) => {
            state.collapsed = ids;
            return Promise.resolve();
        },
        getRecord: (id) => {
            state.getRecordCount += 1;
            if (state.failGetRecord) {
                return Promise.reject(new Error('get failed'));
            }
            return Promise.resolve(state.records.get(id));
        },
        putRecord: (record) => {
            state.putCount += 1;
            state.records.set(record.id, clone(record));
            return Promise.resolve();
        },
        renameRecord: () => Promise.resolve(true),
        setLastOpenedId: (id) => {
            state.lastOpenedId = id;
            return Promise.resolve();
        },
        commitTreeChange: () => {
            state.commitCount += 1;
            return Promise.resolve();
        },
        putRecordWithTreeUpdate: (record) => {
            state.putWithTreeCount += 1;
            state.records.set(record.id, clone(record));
            return Promise.resolve();
        }
    };
}

/**
 * 実物を組み合わせた`CanvasLibrary`を作る。
 * @param {object} storage - 偽の保存先
 * @returns {CanvasLibrary} ライブラリ
 */
function createLibrary(storage) {
    const model = new VectorModel();
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => true });
    const history = new HistoryManager({
        capture: () => adapter.capture(),
        restore: (snapshot) => adapter.restore(snapshot)
    });
    return new CanvasLibrary({
        storage,
        model,
        historyManager: history,
        prepareSwitch: () => {},
        resetView: () => {},
        confirmOpenUnsaved: () => true
    });
}

/**
 * フォルダを持つ構成の保存先を作る。P1（Game A）の直下に f1（Items、さらに f2（Deep））。hero は f2 の中、sword は P1 の直下。P2（Game B）に「無題 1」。
 * 起動すると最終更新日時が一番新しい hero（f2 の中）が開く。
 * @param {object} [options] - 追加の指定（`collapsed` など）
 * @returns {object} 偽の保存先
 */
function createFolderStorage(options = {}) {
    return createFakeStorage({
        records: [
            makeRecord('c1', 'hero', 3),
            makeRecord('c2', 'sword', 2),
            makeRecord('c3', '無題 1', 1)
        ],
        tree: {
            projects: [{ id: 'p1', name: 'Game A' }, { id: 'p2', name: 'Game B' }],
            folders: [{ id: 'f1', name: 'Items', parentId: 'p1' }, { id: 'f2', name: 'Deep', parentId: 'f1' }],
            canvasParents: { c1: 'f2', c2: 'p1', c3: 'p2' }
        },
        ...options
    });
}

/**
 * 起動済みのライブラリと保存先を返す。
 * @param {object} [options] - 保存先への追加の指定
 * @returns {Promise<{storage: object, library: CanvasLibrary}>}
 */
async function startLibrary(options = {}) {
    const storage = createFolderStorage(options);
    const library = createLibrary(storage);
    await library.start();
    return { storage, library };
}

/**
 * 行の識別子の並びを返す。
 * @param {Array<{id: string}>} rows - 行
 * @returns {string[]} 識別子
 */
function ids(rows) {
    return rows.map((row) => row.id);
}

describe('CanvasLibrary.describeContainer', () => {
    it('読み込み中は null', () => {
        const library = createLibrary(createFolderStorage());
        assert.equal(library.describeContainer('p1'), null);
    });

    it('プロジェクトの種類・名前・全部を開いた行を返す（閉じている印があっても）', async () => {
        const { library } = await startLibrary({ collapsed: ['f1'] });
        assert.equal(ids(library.getState().rows).includes('c1'), false);
        const outline = library.describeContainer('p1');
        assert.equal(outline.kind, 'project');
        assert.equal(outline.id, 'p1');
        assert.equal(outline.name, 'Game A');
        assert.deepEqual(ids(outline.rows), ['f1', 'f2', 'c1', 'c2']);
    });

    it('フォルダは kind が folder で、行は属するプロジェクトのもの。別のプロジェクトでも答える', async () => {
        const { library } = await startLibrary();
        const folder = library.describeContainer('f2');
        assert.equal(folder.kind, 'folder');
        assert.equal(folder.name, 'Deep');
        assert.deepEqual(ids(folder.rows), ['f1', 'f2', 'c1', 'c2']);
        const other = library.describeContainer('p2');
        assert.equal(other.name, 'Game B');
        assert.deepEqual(ids(other.rows), ['c3']);
    });

    it('キャンバスや無い識別子は null', async () => {
        const { library } = await startLibrary();
        assert.equal(library.describeContainer('c1'), null);
        assert.equal(library.describeContainer('nothing'), null);
    });

    it('返した値を書き換えても次の照会に影響しない', async () => {
        const { library } = await startLibrary();
        const first = library.describeContainer('p1');
        first.rows.length = 0;
        first.name = 'changed';
        const second = library.describeContainer('p1');
        assert.equal(second.name, 'Game A');
        assert.deepEqual(ids(second.rows), ['f1', 'f2', 'c1', 'c2']);
    });

    it('unavailable でもメモリ上の構成で答え、状態を変えない', async (t) => {
        silenceWarn(t);
        const storage = createFolderStorage();
        storage.state.failOpen = true;
        const library = createLibrary(storage);
        await library.start();
        const state = library.getState();
        assert.equal(state.issue, 'unavailable');
        const outline = library.describeContainer(state.project.id);
        assert.equal(outline.kind, 'project');
        assert.deepEqual(ids(outline.rows), [state.openCanvasId]);
        assert.equal(library.getState().busy, false);
    });
});

describe('CanvasLibrary.readCanvasDocument', () => {
    it('記録があれば deserialize の結果（items・shapes）を返す', async () => {
        const { library } = await startLibrary();
        const result = await library.readCanvasDocument('c2');
        assert.equal(result.ok, true);
        assert.deepEqual(result.items, []);
        assert.deepEqual(result.shapes, []);
    });

    it('記録が無いときは null で reject しない', async (t) => {
        silenceWarn(t);
        const { library } = await startLibrary();
        assert.equal(await library.readCanvasDocument('nothing'), null);
    });

    it('getRecord が reject しても null で reject しない', async (t) => {
        silenceWarn(t);
        const { storage, library } = await startLibrary();
        storage.state.failGetRecord = true;
        assert.equal(await library.readCanvasDocument('c2'), null);
    });

    it('ok: false の記録はそのまま返し、issue を変えない', async () => {
        const { storage, library } = await startLibrary();
        storage.state.records.set('c2', { id: 'c2', name: 'sword', updatedAt: 2, document: { broken: true } });
        const issueBefore = library.getState().issue;
        const result = await library.readCanvasDocument('c2');
        assert.equal(result.ok, false);
        assert.equal(library.getState().issue, issueBefore);
    });

    it('unavailable では保存先を呼ばずに null', async (t) => {
        silenceWarn(t);
        const storage = createFolderStorage();
        storage.state.failOpen = true;
        const library = createLibrary(storage);
        await library.start();
        const before = storage.state.getRecordCount;
        assert.equal(await library.readCanvasDocument('c2'), null);
        assert.equal(storage.state.getRecordCount, before);
    });

    it('書き込みの回数と busy を変えない', async () => {
        const { storage, library } = await startLibrary();
        const before = {
            commit: storage.state.commitCount,
            put: storage.state.putCount,
            putWithTree: storage.state.putWithTreeCount,
            busy: library.getState().busy
        };
        await library.readCanvasDocument('c2');
        library.describeContainer('p1');
        assert.equal(storage.state.commitCount, before.commit);
        assert.equal(storage.state.putCount, before.put);
        assert.equal(storage.state.putWithTreeCount, before.putWithTree);
        assert.equal(library.getState().busy, before.busy);
    });
});
