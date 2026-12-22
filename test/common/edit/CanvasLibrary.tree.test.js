/**
 * 責務: CanvasLibrary の構成の状態（起動時の読み込みと移行・みなし・開閉・getState の行）を、公開APIだけを通して検証する。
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
 * メモリ上の偽の保存先を作る（`CanvasStorage`と同じ公開操作）。
 * @param {object} [options] - 初期状態と失敗の指定
 * @param {object[]} [options.records] - 初期の記録
 * @param {*} [options.tree] - 保存されている構成
 * @param {*} [options.collapsed] - 保存されている開閉
 * @param {boolean} [options.failOpen] - open を失敗させるか
 * @param {boolean} [options.failCommit] - commitTreeChange を失敗させるか
 * @returns {object} 偽の保存先（状態は state に持つ）
 */
function createFakeStorage({ records = [], tree = null, collapsed = null, failOpen = false, failCommit = false } = {}) {
    const state = {
        records: new Map(records.map((record) => [record.id, record])),
        tree,
        collapsed,
        unexported: null,
        lastOpenedId: null,
        putCount: 0,
        commitCount: 0,
        collapsedWrites: 0
    };
    return {
        state,
        open: () => (failOpen ? Promise.reject(new Error('open failed')) : Promise.resolve()),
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
            state.collapsedWrites += 1;
            return Promise.resolve();
        },
        getRecord: (id) => Promise.resolve(state.records.get(id)),
        putRecord: (record) => {
            state.putCount += 1;
            state.records.set(record.id, JSON.parse(JSON.stringify(record)));
            return Promise.resolve();
        },
        renameRecord: () => Promise.resolve(true),
        setLastOpenedId: (id) => {
            state.lastOpenedId = id;
            return Promise.resolve();
        },
        commitTreeChange: ({ tree: nextTree, putRecords = [], deleteRecordIds = [] }) => {
            state.commitCount += 1;
            if (failCommit) {
                return Promise.reject(new Error('commit failed'));
            }
            for (const id of deleteRecordIds) {
                state.records.delete(id);
            }
            for (const record of putRecords) {
                state.records.set(record.id, JSON.parse(JSON.stringify(record)));
            }
            state.tree = JSON.parse(JSON.stringify(nextTree));
            return Promise.resolve();
        },
        putRecordWithTreeUpdate: (record, updateTree) => {
            state.records.set(record.id, JSON.parse(JSON.stringify(record)));
            const next = updateTree(state.tree);
            if (next !== null) {
                state.tree = JSON.parse(JSON.stringify(next));
            }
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
 * 行の概要（種類:名前:深さ）の配列にする。
 * @param {CanvasLibrary} library - ライブラリ
 * @returns {string[]} 概要
 */
function summarizeRows(library) {
    return library.getState().rows.map((row) => `${row.kind}:${row.name}:${row.depth}`);
}

describe('CanvasLibrary の構成の状態', () => {
    it('構成が無い起動では「プロジェクト 1」に全キャンバスが名前順で並び、構成が1回書かれ、記録は書き換えられない', async (t) => {
        silenceWarn(t);
        const storage = createFakeStorage({
            records: [makeRecord('canvas-b', 'b', 2), makeRecord('canvas-a', 'a', 1)]
        });
        const library = createLibrary(storage);
        await library.start();
        assert.deepEqual(summarizeRows(library), ['canvas:a:0', 'canvas:b:0']);
        assert.equal(library.getState().project.name, 'プロジェクト 1');
        assert.equal(storage.state.commitCount, 1);
        assert.equal(storage.state.putCount, 0);
        assert.equal(storage.state.tree.projects.length, 1);
        assert.deepEqual(Object.keys(storage.state.tree.canvasParents).sort(), ['canvas-a', 'canvas-b']);
        assert.equal(storage.state.records.get('canvas-a').updatedAt, 1);
    });

    it('構成がある起動では、フォルダが上・名前順・深さの行になる', async () => {
        const storage = createFakeStorage({
            records: [makeRecord('c1', 'zeta', 1), makeRecord('c2', 'alpha', 2), makeRecord('c3', 'inner', 3)],
            tree: {
                projects: [{ id: 'project-1', name: 'ゲーム' }],
                folders: [{ id: 'folder-1', name: '敵', parentId: 'project-1' }],
                canvasParents: { c1: 'project-1', c2: 'project-1', c3: 'folder-1' }
            }
        });
        const library = createLibrary(storage);
        await library.start();
        assert.deepEqual(summarizeRows(library), [
            'folder:敵:0', 'canvas:inner:1', 'canvas:alpha:0', 'canvas:zeta:0'
        ]);
        assert.equal(library.getState().project.name, 'ゲーム');
        assert.equal(storage.state.commitCount, 0);
    });

    it('置き場所の無いキャンバス・親の無いフォルダは一番目のプロジェクトの直下に出る', async () => {
        const storage = createFakeStorage({
            records: [makeRecord('c1', 'lost', 1)],
            tree: {
                projects: [{ id: 'project-b', name: 'B' }, { id: 'project-a', name: 'A' }],
                folders: [{ id: 'folder-1', name: '孤児', parentId: 'nowhere' }],
                canvasParents: {}
            }
        });
        const library = createLibrary(storage);
        await library.start();
        assert.deepEqual(summarizeRows(library), [
            'folder:孤児:0', 'canvas:lost:0'
        ]);
        assert.equal(library.getState().project.name, 'A');
    });

    it('開閉で行が隠れ、保存先へ書かれ、再起動で戻る', async () => {
        const storage = createFakeStorage({
            records: [makeRecord('c1', 'one', 1)],
            tree: {
                projects: [{ id: 'project-1', name: 'P' }],
                folders: [{ id: 'folder-1', name: 'F', parentId: 'project-1' }],
                canvasParents: { c1: 'folder-1' }
            }
        });
        const library = createLibrary(storage);
        await library.start();
        assert.equal(summarizeRows(library).length, 2);
        assert.equal(library.toggleNodeCollapsed('folder-1'), true);
        assert.deepEqual(summarizeRows(library), ['folder:F:0']);
        assert.equal(library.getState().rows[0].collapsed, true);
        assert.deepEqual(storage.state.collapsed, ['folder-1']);
        assert.equal(library.toggleNodeCollapsed('c1'), false);
        assert.equal(library.toggleNodeCollapsed('unknown'), false);

        library.toggleNodeCollapsed('folder-1');
        assert.deepEqual(storage.state.collapsed, []);
        library.toggleNodeCollapsed('folder-1');
        const restarted = createLibrary(storage);
        await restarted.start();
        assert.deepEqual(summarizeRows(restarted), ['folder:F:0']);
    });

    it('開閉は処理中でも受け付ける', async () => {
        const storage = createFakeStorage({ records: [makeRecord('c1', 'one', 1)] });
        const library = createLibrary(storage);
        await library.start();
        const projectId = library.getState().project.id;
        const pending = library.createCanvas();
        assert.equal(library.getState().busy, true);
        assert.equal(library.toggleNodeCollapsed(projectId), true);
        await pending;
    });

    it('open の失敗（unavailable）では「プロジェクト 1」の中に「無題 1」が出て、開閉はできるが保存先へ書かない', async (t) => {
        silenceWarn(t);
        const storage = createFakeStorage({ failOpen: true });
        const library = createLibrary(storage);
        await library.start();
        assert.equal(library.getState().issue, 'unavailable');
        assert.deepEqual(summarizeRows(library), ['canvas:無題 1:0']);
        const projectId = library.getState().project.id;
        assert.equal(library.toggleNodeCollapsed(projectId), true);
        assert.deepEqual(summarizeRows(library), ['canvas:無題 1:0']);
        assert.equal(storage.state.collapsedWrites, 0);
        assert.equal(storage.state.commitCount, 0);
    });

    it('読み込み中は rows が空', async () => {
        const storage = createFakeStorage({ records: [makeRecord('c1', 'one', 1)] });
        const library = createLibrary(storage);
        assert.deepEqual(library.getState().rows, []);
        assert.equal(library.getState().project, null);
        assert.deepEqual(library.getState().projects, []);
        const starting = library.start();
        assert.deepEqual(library.getState().rows, []);
        assert.equal(library.getState().project, null);
        assert.deepEqual(library.getState().projects, []);
        await starting;
        assert.equal(library.getState().rows.length > 0, true);
        assert.equal(library.getState().treeNotice, null);
    });

    it('project・projects は名前順で、開いているキャンバスの属するプロジェクトが isOpen・deletable は2つ以上で真', async () => {
        const storage = createFakeStorage({
            records: [makeRecord('c1', 'one', 1), makeRecord('c2', 'two', 2)],
            tree: {
                projects: [{ id: 'project-b', name: 'B' }, { id: 'project-a', name: 'A' }],
                folders: [],
                canvasParents: { c1: 'project-a', c2: 'project-b' }
            }
        });
        const library = createLibrary(storage);
        await library.start();
        const state = library.getState();
        assert.equal(state.openCanvasId, 'c2');
        assert.deepEqual(state.projects, [
            { id: 'project-a', name: 'A', isOpen: false, deletable: true },
            { id: 'project-b', name: 'B', isOpen: true, deletable: true }
        ]);
        assert.deepEqual(state.project, { id: 'project-b', name: 'B', deletable: true });
        assert.deepEqual(summarizeRows(library), ['canvas:two:0']);
        assert.equal(await library.openCanvas('c1'), true);
        assert.deepEqual(library.getState().project, { id: 'project-a', name: 'A', deletable: true });
        assert.deepEqual(summarizeRows(library), ['canvas:one:0']);
        assert.equal(library.getState().projects.find((p) => p.isOpen).id, 'project-a');
    });

    it('プロジェクトが1つなら project.deletable は偽', async () => {
        const storage = createFakeStorage({ records: [makeRecord('c1', 'one', 1)] });
        const library = createLibrary(storage);
        await library.start();
        assert.equal(library.getState().project.deletable, false);
        assert.equal(library.getState().projects[0].deletable, false);
    });

    it('構成の書き込みの失敗でも起動は続く', async (t) => {
        const warn = silenceWarn(t);
        const storage = createFakeStorage({ records: [makeRecord('c1', 'one', 1)], failCommit: true });
        const library = createLibrary(storage);
        await library.start();
        assert.equal(library.getState().issue, null);
        assert.equal(library.getState().openCanvasId, 'c1');
        assert.deepEqual(summarizeRows(library), ['canvas:one:0']);
        assert.equal(warn.mock.calls.length > 0, true);
    });
});
