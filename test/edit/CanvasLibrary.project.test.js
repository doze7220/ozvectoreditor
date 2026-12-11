/**
 * 責務: CanvasLibrary がプロジェクトごとの最後に開いていたキャンバスを覚える働き（起動時の読み出し・入ったときの書き込み）を、
 * 公開APIだけを通して検証する。実物のVectorModel・HistoryManager・SnapshotAdapterとメモリ上の偽の保存先を組み合わせる。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasLibrary } from '../../js/edit/CanvasLibrary.js';
import { SnapshotAdapter } from '../../js/edit/SnapshotAdapter.js';
import { VectorModel } from '../../js/core/VectorModel.js';
import { HistoryManager } from '../../js/core/HistoryManager.js';
import { DocumentSerializer } from '../../js/io/DocumentSerializer.js';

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
 * メモリ上の偽の保存先を作る（`CanvasStorage`と同じ公開操作）。失敗はフラグで指定する。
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
        lastOpenedId: null,
        failCommit: false,
        failPutWithTree: false,
        failPut: false,
        commitCount: 0,
        putCount: 0,
        putWithTreeCount: 0
    };
    return {
        state,
        open: () => Promise.resolve(),
        getAllRecords: () => Promise.resolve([...state.records.values()]),
        getLastOpenedId: () => Promise.resolve(state.lastOpenedId),
        getCanvasTree: () => Promise.resolve(state.tree),
        getCollapsedNodeIds: () => Promise.resolve(state.collapsed),
        /**
         * @returns {Promise<object|null>} プロジェクトごとの最後に開いていたキャンバス（初めは保存されていない）
         */
        getProjectLastOpenedIds() {
            return Promise.resolve(this.projectLastOpenedIds === undefined ? null : this.projectLastOpenedIds);
        },
        /**
         * @param {object} ids - プロジェクトの識別子→キャンバスの識別子
         * @returns {Promise<void>} 即時に解決
         */
        setProjectLastOpenedIds(ids) {
            this.projectLastOpenedIds = ids;
            return Promise.resolve();
        },
        setCollapsedNodeIds: (ids) => {
            state.collapsed = ids;
            return Promise.resolve();
        },
        getRecord: (id) => Promise.resolve(state.records.get(id)),
        putRecord: (record) => {
            state.putCount += 1;
            if (state.failPut) {
                return Promise.reject(new Error('put failed'));
            }
            state.records.set(record.id, clone(record));
            return Promise.resolve();
        },
        renameRecord: () => Promise.resolve(true),
        setLastOpenedId: (id) => {
            state.lastOpenedId = id;
            return Promise.resolve();
        },
        commitTreeChange: ({ tree, putRecords = [], deleteRecordIds = [] }) => {
            state.commitCount += 1;
            if (state.failCommit) {
                return Promise.reject(new Error('commit failed'));
            }
            for (const id of deleteRecordIds) {
                state.records.delete(id);
            }
            for (const record of putRecords) {
                state.records.set(record.id, clone(record));
            }
            if (tree !== undefined) {
                state.tree = clone(tree);
            }
            return Promise.resolve();
        },
        putRecordWithTreeUpdate: (record, updateTree) => {
            state.putWithTreeCount += 1;
            if (state.failPutWithTree) {
                return Promise.reject(new Error('put with tree failed'));
            }
            const next = updateTree(clone(state.tree));
            state.records.set(record.id, clone(record));
            if (next !== null) {
                state.tree = clone(next);
            }
            return Promise.resolve();
        }
    };
}

/**
 * 実物を組み合わせた`CanvasLibrary`を作る。
 * @param {object} storage - 偽の保存先
 * @param {Function} [confirmOpenUnsaved] - 保存しないまま開くかの確認
 * @returns {CanvasLibrary} ライブラリ
 */
function createLibrary(storage, confirmOpenUnsaved = () => true) {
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
        confirmOpenUnsaved
    });
}

/**
 * フォルダを持つ構成の保存先を作る。P1（Game A）の直下に f1（Items、さらに f2（Deep））。hero は f2 の中、sword は P1 の直下。P2（Game B）に「無題 1」。
 * 起動すると最終更新日時が一番新しい hero（f2 の中）が開く。
 * @param {object} [options] - 追加の指定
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
 * 偽の保存先の書き込みの呼び出しを控える（`setProjectLastOpenedIds`の引数の複製を順に入れる）。
 * @param {object} storage - 偽の保存先
 * @returns {object[]} 控え
 */
function recordProjectWrites(storage) {
    const writes = [];
    const original = storage.setProjectLastOpenedIds;
    storage.setProjectLastOpenedIds = function setIds(ids) {
        writes.push(clone(ids));
        return original.call(this, ids);
    };
    return writes;
}

describe('CanvasLibrary のプロジェクトごとの最後に開いていたキャンバス', () => {
    it('起動で開いたキャンバスの属するプロジェクトの値が書かれる', async () => {
        const storage = createFolderStorage();
        const writes = recordProjectWrites(storage);
        const library = createLibrary(storage);
        await library.start();
        assert.equal(library.getState().openCanvasId, 'c1');
        assert.deepEqual(writes, [{ p1: 'c1' }]);
        assert.deepEqual(storage.projectLastOpenedIds, { p1: 'c1' });
    });

    it('開く（openCanvas）で別のプロジェクトのキャンバスへ移ると、そのプロジェクトの値が書かれ元のプロジェクトの値も残る', async () => {
        const storage = createFolderStorage();
        const library = createLibrary(storage);
        await library.start();
        assert.equal(await library.openCanvas('c3'), true);
        assert.deepEqual(storage.projectLastOpenedIds, { p1: 'c1', p2: 'c3' });
        assert.equal(await library.openCanvas('c2'), true);
        assert.deepEqual(storage.projectLastOpenedIds, { p1: 'c2', p2: 'c3' });
    });

    it('書くのは構成にあるプロジェクトの値だけ（消したプロジェクトの値は落ちる）', async () => {
        const storage = createFolderStorage();
        storage.projectLastOpenedIds = { p9: 'c9', p2: 'c3' };
        const library = createLibrary(storage);
        await library.start();
        assert.deepEqual(storage.projectLastOpenedIds, { p2: 'c3', p1: 'c1' });
    });

    it('書き込みの失敗は console.warn だけで issue を立てない', async (t) => {
        const warn = silenceWarn(t);
        const storage = createFolderStorage();
        storage.setProjectLastOpenedIds = () => Promise.reject(new Error('write failed'));
        const library = createLibrary(storage);
        await library.start();
        await new Promise((resolve) => setImmediate(resolve));
        assert.equal(library.getState().issue, null);
        assert.ok(warn.mock.callCount() >= 1);
    });

    it('書き込みの呼び出しが例外を投げても issue を立てない', async (t) => {
        silenceWarn(t);
        const storage = createFolderStorage();
        storage.setProjectLastOpenedIds = () => {
            throw new Error('sync failure');
        };
        const library = createLibrary(storage);
        await library.start();
        assert.equal(library.getState().issue, null);
    });

    it('起動時の読み出しの失敗は unavailable になり、何も書かない', async (t) => {
        silenceWarn(t);
        const storage = createFolderStorage();
        const writes = recordProjectWrites(storage);
        storage.getProjectLastOpenedIds = () => Promise.reject(new Error('read failed'));
        const library = createLibrary(storage);
        await library.start();
        assert.equal(library.getState().issue, 'unavailable');
        assert.deepEqual(writes, []);
    });

    it('保存先を開けないとき（unavailable）は書かない', async (t) => {
        silenceWarn(t);
        const storage = createFolderStorage();
        const writes = recordProjectWrites(storage);
        storage.open = () => Promise.reject(new Error('open failed'));
        const library = createLibrary(storage);
        await library.start();
        assert.equal(library.getState().issue, 'unavailable');
        assert.deepEqual(writes, []);
    });

    it('壊れた値（配列・数・文字列でない項目）は使わない', async () => {
        for (const broken of [['c1'], 5, 'c1', true]) {
            const storage = createFolderStorage();
            storage.projectLastOpenedIds = broken;
            const library = createLibrary(storage);
            await library.start();
            assert.equal(library.getState().issue, null);
            assert.deepEqual(storage.projectLastOpenedIds, { p1: 'c1' });
        }
        const storage = createFolderStorage();
        storage.projectLastOpenedIds = { p2: 5, p9: null, p3: 'c3' };
        const library = createLibrary(storage);
        await library.start();
        assert.deepEqual(storage.projectLastOpenedIds, { p1: 'c1' });
    });

    it('正しい項目は読み込まれて次の書き込みへ引き継がれる', async () => {
        const storage = createFolderStorage();
        storage.projectLastOpenedIds = { p2: 'c3' };
        const library = createLibrary(storage);
        await library.start();
        assert.deepEqual(storage.projectLastOpenedIds, { p2: 'c3', p1: 'c1' });
    });
});
