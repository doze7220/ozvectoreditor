/**
 * 責務: CanvasLibrary の保存データの消去の開始（beginErase）と失敗の戻し（failErase）を、公開APIだけを通して検証する。
 * 実物のVectorModel・HistoryManager・SnapshotAdapterとメモリ上の偽の保存先を組み合わせる。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasLibrary } from '../../../js/common/edit/CanvasLibrary.js';
import { SnapshotAdapter } from '../../../js/vector/edit/SnapshotAdapter.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { HistoryManager } from '../../../js/common/core/HistoryManager.js';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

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
 * @returns {object} 偽の保存先（状態は state に持つ）
 */
function createFakeStorage({ records = [], tree = null } = {}) {
    const state = {
        records: new Map(records.map((record) => [record.id, record])),
        tree,
        collapsed: null,
        unexported: null,
        lastOpenedId: null,
        failPut: false,
        putCount: 0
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
        commitTreeChange: () => Promise.resolve(),
        putRecordWithTreeUpdate: (record) => {
            state.putCount += 1;
            state.records.set(record.id, clone(record));
            return Promise.resolve();
        }
    };
}

/**
 * 実物を組み合わせた`CanvasLibrary`と、その作業データ・履歴を作る。
 * @param {object} storage - 偽の保存先
 * @returns {{library: CanvasLibrary, model: VectorModel, history: HistoryManager}}
 */
function createLibraryParts(storage) {
    const model = new VectorModel();
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => true });
    const history = new HistoryManager({
        capture: () => adapter.capture(),
        restore: (snapshot) => adapter.restore(snapshot)
    });
    const library = new CanvasLibrary({
        storage,
        model,
        historyManager: history,
        prepareSwitch: () => {},
        resetView: () => {},
        confirmOpenUnsaved: () => true
    });
    return { library, model, history };
}

/**
 * 矩形の項目を作る。
 * @param {string} id - 図形の識別子
 * @returns {object} 項目
 */
function makeRectItem(id) {
    const rect = new Rect(0, 0, 10, 10, '#112233', 2, null);
    rect.id = id;
    return { kind: 'shape', shape: rect, name: id, visible: true, locked: false };
}

/**
 * 偽の保存先と、起動済みのライブラリを返す。
 * @returns {Promise<{storage: object, library: CanvasLibrary, model: VectorModel, history: HistoryManager}>}
 */
async function startLibrary() {
    const storage = createFakeStorage({
        records: [makeRecord('c1', 'hero', 3), makeRecord('c2', 'sword', 2)],
        tree: {
            projects: [{ id: 'p1', name: 'Game A' }],
            folders: [],
            canvasParents: { c1: 'p1', c2: 'p1' }
        }
    });
    const parts = createLibraryParts(storage);
    await parts.library.start();
    return { storage, ...parts };
}

/**
 * 1回の編集を履歴へ記録する（自動保存の予約が起きる）。
 * @param {HistoryManager} history - 履歴
 * @param {VectorModel} model - 作業データ
 * @param {string} id - 図形の識別子
 * @returns {void}
 */
function edit(history, model, id) {
    history.beginEdit();
    model.addShape(makeRectItem(id).shape);
    assert.equal(history.commitEdit(), true);
}

describe('CanvasLibrary.beginErase', () => {
    it('読み込み中は false で、何も変えない', () => {
        const { library } = createLibraryParts(createFakeStorage());
        assert.equal(library.beginErase(), false);
        assert.equal(library.getState().busy, false);
    });

    it('処理中は false', async () => {
        const { library } = await startLibrary();
        const switching = library.openCanvas('c2');
        assert.equal(library.getState().busy, true);
        assert.equal(library.beginErase(), false);
        await switching;
        assert.equal(library.getState().busy, false);
    });

    it('`unavailable` でも受ける', async () => {
        const storage = createFakeStorage();
        storage.open = () => Promise.reject(new Error('cannot open'));
        const { library } = createLibraryParts(storage);
        const warn = console.warn;
        console.warn = () => {};
        try {
            await library.start();
        } finally {
            console.warn = warn;
        }
        assert.equal(library.getState().issue, 'unavailable');
        assert.equal(library.beginErase(), true);
        assert.equal(library.getState().busy, true);
    });

    it('受けたら busy が真になり、開く・新規作成・消去を受け付けず、通知される', async () => {
        const { library } = await startLibrary();
        let notified = 0;
        library.onChange(() => {
            notified += 1;
        });
        assert.equal(library.beginErase(), true);
        assert.equal(notified, 1);
        assert.equal(library.getState().busy, true);
        assert.equal(await library.openCanvas('c2'), false);
        assert.equal(await library.createCanvas(), false);
        assert.equal(library.beginErase(), false);
        assert.equal(library.getState().openCanvasId, 'c1');
    });

    it('編集の直後（タイマー待ち）に受けると、その保存は書かれない', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { storage, library, model, history } = await startLibrary();
        edit(history, model, 'shape-1');
        assert.equal(library.beginErase(), true);
        t.mock.timers.tick(5000);
        await Promise.resolve();
        assert.equal(storage.state.putCount, 0);
    });

    it('受けた後の編集も保存しない（予約も未保存の印も立てない）', async (t) => {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const { storage, library, model, history } = await startLibrary();
        assert.equal(library.beginErase(), true);
        edit(history, model, 'shape-1');
        t.mock.timers.tick(5000);
        await Promise.resolve();
        assert.equal(storage.state.putCount, 0);
        assert.equal(library.hasUnsavedChanges(), false);
    });

    it('保存に失敗していた変更があっても hasUnsavedChanges() は偽になる', async (t) => {
        silenceWarn(t);
        const { storage, library, model, history } = await startLibrary();
        storage.state.failPut = true;
        edit(history, model, 'shape-1');
        assert.equal(await library.flushPendingSave(), false);
        assert.equal(library.hasUnsavedChanges(), true);
        assert.equal(library.beginErase(), true);
        assert.equal(library.hasUnsavedChanges(), false);
    });

    it('書き込み中だった保存が失敗しても writeFailed・未保存にならない', async (t) => {
        silenceWarn(t);
        const { storage, library, model, history } = await startLibrary();
        let rejectPut;
        storage.putRecord = () => new Promise((_, reject) => {
            rejectPut = reject;
        });
        edit(history, model, 'shape-1');
        const flushing = library.flushPendingSave();
        assert.equal(library.beginErase(), true);
        rejectPut(new Error('put failed'));
        assert.equal(await flushing, false);
        assert.equal(library.getState().issue, null);
        assert.equal(library.hasUnsavedChanges(), false);
    });

    it('flushPendingSave() は書かない', async () => {
        const { storage, library, model, history } = await startLibrary();
        edit(history, model, 'shape-1');
        assert.equal(library.beginErase(), true);
        assert.equal(await library.flushPendingSave(), true);
        assert.equal(storage.state.putCount, 0);
    });
});

describe('CanvasLibrary.failErase', () => {
    it('busy が偽・issue が unavailable・canManage が偽・未保存が真になり、通知される', async () => {
        const { library } = await startLibrary();
        assert.equal(library.beginErase(), true);
        let notified = 0;
        library.onChange(() => {
            notified += 1;
        });
        library.failErase();
        assert.equal(notified, 1);
        const state = library.getState();
        assert.equal(state.busy, false);
        assert.equal(state.issue, 'unavailable');
        assert.equal(state.canManage, false);
        assert.equal(library.hasUnsavedChanges(), true);
    });

    it('失敗の後は消去を受け付ける（もう一度の消去）', async () => {
        const { library } = await startLibrary();
        library.beginErase();
        library.failErase();
        assert.equal(library.beginErase(), true);
    });

    it('消去中でないときに呼んでも何もしない', async () => {
        const { library } = await startLibrary();
        let notified = 0;
        library.onChange(() => {
            notified += 1;
        });
        library.failErase();
        assert.equal(notified, 0);
        const state = library.getState();
        assert.equal(state.busy, false);
        assert.equal(state.issue, null);
        assert.equal(library.hasUnsavedChanges(), false);
    });
});
