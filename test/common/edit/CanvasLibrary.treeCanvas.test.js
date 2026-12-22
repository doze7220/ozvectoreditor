/**
 * 責務: CanvasLibrary のキャンバスの置き場所と削除（新規作成の置き場所・置き場所がまだ書かれていないキャンバスの保存・削除の書き込み）を、
 * 公開APIだけを通して検証する。実物のVectorModel・HistoryManager・SnapshotAdapterとメモリ上の偽の保存先を組み合わせる。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasLibrary } from '../../../js/common/edit/CanvasLibrary.js';
import { SnapshotAdapter } from '../../../js/vector/edit/SnapshotAdapter.js';
import { placeCanvasIfMissing } from '../../../js/common/edit/CanvasTreeRules.js';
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
        unexported: null,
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
 * 一覧の行のうち指定の識別子の行を返す（閉じた入れ物の中の行は出ない）。
 * @param {CanvasLibrary} library - ライブラリ
 * @param {string} id - 識別子
 * @returns {object|undefined} 行
 */
function findRow(library, id) {
    return library.getState().rows.find((row) => row.id === id);
}

describe('CanvasLibrary のキャンバスの置き場所', () => {
    it('新規作成は開いているキャンバスのフォルダへ入り、閉じていたそのフォルダとプロジェクトが開く', async () => {
        const storage = createFolderStorage({ collapsed: ['p1', 'f1', 'f2'] });
        const library = createLibrary(storage);
        await library.start();
        assert.equal(library.getState().openCanvasName, 'hero');
        assert.equal(await library.createCanvas(), true);
        const openId = library.getState().openCanvasId;
        assert.equal(storage.state.tree.canvasParents[openId], 'f2');
        const row = findRow(library, openId);
        assert.notEqual(row, undefined);
        assert.deepEqual(row.ancestorIds, ['f2', 'f1', 'p1']);
        assert.deepEqual(storage.state.collapsed, []);
        assert.equal(storage.state.records.has(openId), true);
    });

    it('開く（ファイル）の作成も開いているキャンバスの置き場所へ入る', async () => {
        const storage = createFolderStorage();
        const library = createLibrary(storage);
        await library.start();
        assert.equal(await library.openCanvas('c2'), true);
        assert.equal(await library.createCanvasFromShapes('shield', []), true);
        const openId = library.getState().openCanvasId;
        assert.equal(storage.state.tree.canvasParents[openId], 'p1');
    });

    it('「無題 n」は置き場所のプロジェクトで数え、作ったキャンバスがそのプロジェクトの中に出る', async () => {
        const storage = createFolderStorage();
        const library = createLibrary(storage);
        await library.start();
        assert.equal(await library.createCanvas(), true);
        // Game A に「無題 1」は無い（Game B にだけある）
        assert.equal(library.getState().openCanvasName, '無題 1');
        assert.equal(await library.openCanvas('c3'), true);
        assert.equal(await library.createCanvas(), true);
        // Game B には「無題 1」があるので「無題 2」
        assert.equal(library.getState().openCanvasName, '無題 2');
        const openId = library.getState().openCanvasId;
        assert.equal(storage.state.tree.canvasParents[openId], 'p2');
        assert.deepEqual(findRow(library, openId).ancestorIds, ['p2']);
    });

    it('記録と構成は commitTreeChange の1回で書かれる', async () => {
        const storage = createFolderStorage();
        const library = createLibrary(storage);
        await library.start();
        const before = storage.state.commitCount;
        await library.createCanvas();
        assert.equal(storage.state.commitCount, before + 1);
        assert.equal(storage.state.putCount, 0);
    });
});

describe('CanvasLibrary のキャンバスの削除の書き込み', () => {
    it('削除は記録と構成を1回で書く', async () => {
        const storage = createFolderStorage();
        const library = createLibrary(storage);
        await library.start();
        const before = storage.state.commitCount;
        assert.equal(await library.deleteCanvas('c2'), true);
        assert.equal(storage.state.commitCount, before + 1);
        assert.equal(storage.state.records.has('c2'), false);
        assert.equal(Object.hasOwn(storage.state.tree.canvasParents, 'c2'), false);
        assert.equal(library.getState().canvases.some((canvas) => canvas.id === 'c2'), false);
    });

    it('削除の書き込みが失敗するとメモリは元のまま', async (t) => {
        silenceWarn(t);
        const storage = createFolderStorage();
        const library = createLibrary(storage);
        await library.start();
        storage.state.failCommit = true;
        assert.equal(await library.deleteCanvas('c2'), false);
        assert.equal(library.getState().issue, 'writeFailed');
        assert.equal(library.getState().canvases.some((canvas) => canvas.id === 'c2'), true);
        assert.notEqual(findRow(library, 'c2'), undefined);
        assert.equal(storage.state.records.has('c2'), true);
    });

    it('開いているキャンバスの削除で残りへ切り替わる', async () => {
        const storage = createFolderStorage();
        const library = createLibrary(storage);
        await library.start();
        assert.equal(library.getState().openCanvasId, 'c1');
        assert.equal(await library.deleteCanvas('c1'), true);
        assert.equal(library.getState().openCanvasId, 'c2');
        assert.equal(storage.state.records.has('c1'), false);
    });

    it('開いているキャンバスの削除は同じプロジェクトの中から選び、別のプロジェクトの新しいキャンバスへは飛ばない', async () => {
        const storage = createFakeStorage({
            records: [makeRecord('c1', 'hero', 1), makeRecord('c2', 'sword', 2), makeRecord('c3', 'newest', 9)],
            tree: {
                projects: [{ id: 'p1', name: 'A' }, { id: 'p2', name: 'B' }],
                folders: [],
                canvasParents: { c1: 'p1', c2: 'p1', c3: 'p2' }
            }
        });
        const library = createLibrary(storage);
        await library.start();
        assert.equal(library.getState().openCanvasId, 'c3');
        assert.equal(await library.openCanvas('c1'), true);
        assert.equal(await library.deleteCanvas('c1'), true);
        assert.equal(library.getState().openCanvasId, 'c2');
    });

    it('開いているキャンバスの削除が失敗すると開いたまま', async (t) => {
        silenceWarn(t);
        const storage = createFolderStorage();
        const library = createLibrary(storage);
        await library.start();
        storage.state.failCommit = true;
        assert.equal(await library.deleteCanvas('c1'), false);
        assert.equal(library.getState().openCanvasId, 'c1');
        assert.equal(library.getState().issue, 'writeFailed');
    });

    it('何も残らなければ、消したキャンバスの親に新しい空のキャンバスができる', async () => {
        const storage = createFakeStorage({
            records: [makeRecord('c1', 'hero', 1)],
            tree: {
                projects: [{ id: 'p1', name: 'P' }],
                folders: [{ id: 'f1', name: 'F', parentId: 'p1' }],
                canvasParents: { c1: 'f1' }
            }
        });
        const library = createLibrary(storage);
        await library.start();
        assert.equal(await library.deleteCanvas('c1'), true);
        const openId = library.getState().openCanvasId;
        assert.notEqual(openId, 'c1');
        assert.equal(library.getState().openCanvasName, '無題 1');
        assert.equal(storage.state.tree.canvasParents[openId], 'f1');
        assert.equal(Object.hasOwn(storage.state.tree.canvasParents, 'c1'), false);
    });

    it('同じプロジェクトに残らなければ、別のプロジェクトにキャンバスがあっても消したキャンバスの親に新しい空のキャンバスができる', async () => {
        const storage = createFakeStorage({
            records: [makeRecord('c1', 'hero', 1), makeRecord('c2', 'sword', 9)],
            tree: {
                projects: [{ id: 'p1', name: 'A' }, { id: 'p2', name: 'B' }],
                folders: [{ id: 'f1', name: 'F', parentId: 'p1' }],
                canvasParents: { c1: 'f1', c2: 'p2' }
            }
        });
        const library = createLibrary(storage);
        await library.start();
        assert.equal(await library.openCanvas('c1'), true);
        assert.equal(await library.deleteCanvas('c1'), true);
        const openId = library.getState().openCanvasId;
        assert.notEqual(openId, 'c2');
        assert.equal(library.getState().openCanvasName, '無題 1');
        assert.equal(storage.state.tree.canvasParents[openId], 'f1');
        assert.equal(storage.state.records.has('c2'), true);
    });
});

describe('CanvasLibrary の置き場所がまだ書かれていないキャンバス', () => {
    /**
     * 開いているキャンバスがフォルダ f2 にある状態で、新規作成の書き込みを失敗させ「はい」で開く。
     * @param {import('node:test').TestContext} t - テストコンテキスト
     * @returns {Promise<{storage: object, library: CanvasLibrary, openId: string}>} 状態
     */
    async function createUnplaced(t) {
        silenceWarn(t);
        const storage = createFolderStorage();
        const library = createLibrary(storage);
        await library.start();
        storage.state.failCommit = true;
        assert.equal(await library.createCanvas(), true);
        storage.state.failCommit = false;
        const openId = library.getState().openCanvasId;
        assert.equal(storage.state.records.has(openId), false);
        assert.equal(library.getState().issue, 'writeFailed');
        assert.equal(library.hasUnsavedChanges(), true);
        return { storage, library, openId };
    }

    it('自動保存が成功すると、構成にそのキャンバスがフォルダの中の置き場所で入り、起動し直してもそこに出る', async (t) => {
        const { storage, library, openId } = await createUnplaced(t);
        assert.equal(await library.flushPendingSave(), true);
        assert.equal(storage.state.putWithTreeCount, 1);
        assert.equal(storage.state.putCount, 0);
        assert.equal(storage.state.records.has(openId), true);
        assert.equal(storage.state.tree.canvasParents[openId], 'f2');
        assert.equal(library.getState().issue, null);
        assert.equal(library.hasUnsavedChanges(), false);
        // 次の保存は控えが除かれているので putRecord
        library.requestSave();
        assert.equal(await library.flushPendingSave(), true);
        assert.equal(storage.state.putCount, 1);

        const restarted = createLibrary(storage);
        storage.state.lastOpenedId = openId;
        await restarted.start();
        assert.deepEqual(findRow(restarted, openId).ancestorIds, ['f2', 'f1', 'p1']);
    });

    it('その自動保存より前に構成を変える操作が成功して構成が書かれていれば、その構成を上書きしない', async (t) => {
        const { storage, library, openId } = await createUnplaced(t);
        // 別のキャンバスの削除（構成全体を書く）。メモリの構成は新しいキャンバスの置き場所を持つので保存先の構成にも入る
        assert.equal(await library.deleteCanvas('c3'), true);
        assert.equal(storage.state.tree.canvasParents[openId], 'f2');
        assert.equal(Object.hasOwn(storage.state.tree.canvasParents, 'c3'), false);
        const treeBefore = clone(storage.state.tree);
        assert.equal(await library.flushPendingSave(), true);
        assert.deepEqual(storage.state.tree, treeBefore);
        assert.equal(storage.state.records.has(openId), true);
    });

    it('placeCanvasIfMissing は、すでに置き場所があれば保存されている構成を書かない', () => {
        const raw = {
            projects: [{ id: 'p1', name: 'P' }],
            folders: [],
            canvasParents: { cX: 'p1' }
        };
        assert.equal(placeCanvasIfMissing(raw, 'cX', 'p1'), null);
    });

    it('自動保存が失敗すると保留・未保存・writeFailedで、構成も記録も書かれず、次の保存の成功で両方が書かれる', async (t) => {
        const { storage, library, openId } = await createUnplaced(t);
        storage.state.failPutWithTree = true;
        const treeBefore = clone(storage.state.tree);
        assert.equal(await library.flushPendingSave(), false);
        assert.equal(library.getState().issue, 'writeFailed');
        assert.equal(library.hasUnsavedChanges(), true);
        assert.equal(storage.state.records.has(openId), false);
        assert.deepEqual(storage.state.tree, treeBefore);
        storage.state.failPutWithTree = false;
        assert.equal(await library.flushPendingSave(), true);
        assert.equal(storage.state.records.has(openId), true);
        assert.equal(storage.state.tree.canvasParents[openId], 'f2');
        assert.equal(library.getState().issue, null);
    });

    it('保存されている構成が無いとき（移行の書き込みの失敗）は記録だけが書かれる', async (t) => {
        silenceWarn(t);
        const storage = createFakeStorage({ records: [makeRecord('c1', 'hero', 1)], tree: null });
        storage.state.failCommit = true;
        const library = createLibrary(storage);
        await library.start();
        assert.equal(storage.state.tree, null);
        assert.equal(await library.createCanvas(), true);
        const openId = library.getState().openCanvasId;
        storage.state.failCommit = false;
        assert.equal(await library.flushPendingSave(), true);
        assert.equal(storage.state.records.has(openId), true);
        assert.equal(storage.state.tree, null);
    });

    it('「いいえ」で中止したとき、要約と構成の置き場所の両方が除かれる', async (t) => {
        silenceWarn(t);
        const storage = createFolderStorage();
        const library = createLibrary(storage, () => false);
        await library.start();
        storage.state.failCommit = true;
        assert.equal(await library.createCanvas(), false);
        assert.equal(library.getState().canvases.length, 3);
        const ids = library.getState().rows.map((row) => row.id);
        assert.deepEqual(ids.filter((id) => id.startsWith('canvas-')), []);
        assert.equal(library.getState().openCanvasId, 'c1');
        // 控えも除かれている：次の保存は putRecord
        storage.state.failCommit = false;
        library.requestSave();
        assert.equal(await library.flushPendingSave(), true);
        assert.equal(storage.state.putWithTreeCount, 0);
        assert.equal(storage.state.putCount, 1);
    });

    it('置き場所がまだ書かれていないキャンバスを削除すると、控えも除かれる', async (t) => {
        const { storage, library, openId } = await createUnplaced(t);
        assert.equal(await library.deleteCanvas(openId), true);
        assert.equal(Object.hasOwn(storage.state.tree.canvasParents, openId), false);
        assert.equal(library.getState().canvases.some((canvas) => canvas.id === openId), false);
    });
});
