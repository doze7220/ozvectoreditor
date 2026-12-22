/**
 * 責務: CanvasLibrary の名前の確かめ（checkNewCanvasName）と上書き（overwriteCanvasFromShapes）を、公開APIだけを通して検証する。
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
 * idを直接代入した矩形のアイテムを作る。
 * @param {string} id - 図形のid
 * @param {number} x - 左上のx
 * @returns {object} 図形のアイテム
 */
function makeRectItem(id, x) {
    const rect = new Rect(x, 0, x + 10, 10, '#112233', 2, null);
    rect.id = id;
    return { kind: 'shape', shape: rect, name: id, visible: true, locked: false };
}

/**
 * アイテムの入れ子を、作業データのJSON文字列にする（比較用）。
 * @param {object[]} items - アイテムの入れ子
 * @returns {string} JSON文字列
 */
function documentJson(items) {
    return JSON.stringify(DocumentSerializer.serialize(items));
}

/**
 * メモリ上の偽の保存先を作る（`CanvasStorage`と同じ公開操作）。失敗はフラグで指定する。
 * @param {object} [options] - 初期状態
 * @param {object[]} [options.records] - 初期の記録
 * @param {*} [options.tree] - 保存されている構成
 * @param {boolean} [options.failOpen] - 保存先を開けないか
 * @returns {object} 偽の保存先（状態は state に持つ）
 */
function createFakeStorage({ records = [], tree = null, failOpen = false } = {}) {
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
        commitTreeChange: ({ tree: nextTree, putRecords = [], deleteRecordIds = [] }) => {
            for (const id of deleteRecordIds) {
                state.records.delete(id);
            }
            for (const record of putRecords) {
                state.records.set(record.id, clone(record));
            }
            if (nextTree !== undefined) {
                state.tree = clone(nextTree);
            }
            return Promise.resolve();
        },
        putRecordWithTreeUpdate: (record, updateTree) => {
            if (state.failPut) {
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
 * @returns {object} ライブラリ・モデル・履歴
 */
function createLibrary(storage) {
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
 * フォルダを持つ構成の保存先を作る。P1（Game A）の直下に f1（さらに f2）。hero は f2、hero 2 と sword は P1 の直下。P2（Game B）に「無題 1」。
 * 最終更新日時は hero が最も新しい（起動時に開くのは hero）。
 * @returns {object} 偽の保存先
 */
function createFolderStorage() {
    return createFakeStorage({
        records: [
            makeRecord('c1', 'hero', 5),
            makeRecord('c2', 'sword', 2),
            makeRecord('c3', '無題 1', 1),
            makeRecord('c4', 'hero 2', 3)
        ],
        tree: {
            projects: [{ id: 'p1', name: 'Game A' }, { id: 'p2', name: 'Game B' }],
            folders: [{ id: 'f1', name: 'Items', parentId: 'p1' }, { id: 'f2', name: 'Deep', parentId: 'f1' }],
            canvasParents: { c1: 'f2', c2: 'p1', c3: 'p2', c4: 'p1' }
        }
    });
}

describe('CanvasLibrary.checkNewCanvasName', () => {
    it('ぶつからない名前は conflict と suggestion が null で、正規化した名前を返す', async () => {
        const library = createLibrary(createFolderStorage()).library;
        await library.start();
        const result = library.checkNewCanvasName('  shield  ');
        assert.deepEqual(result, { name: 'shield', conflict: null, projectName: 'Game A', suggestion: null });
    });

    it('大文字小文字違いでもぶつかり、番号を足した名前を提案する（「hero 2」も使われていれば「hero 3」）', async () => {
        const library = createLibrary(createFolderStorage()).library;
        await library.start();
        const result = library.checkNewCanvasName('HERO');
        assert.deepEqual(result.conflict, { id: 'c1', name: 'hero' });
        assert.equal(result.name, 'HERO');
        assert.equal(result.projectName, 'Game A');
        assert.equal(result.suggestion, 'HERO 3');
    });

    it('「hero 2」が使われていなければ「hero 2」を提案する', async () => {
        const storage = createFolderStorage();
        storage.state.records.delete('c4');
        delete storage.state.tree.canvasParents.c4;
        const library = createLibrary(storage).library;
        await library.start();
        assert.equal(library.checkNewCanvasName('hero').suggestion, 'hero 2');
    });

    it('名前が空なら置き場所のプロジェクトの「無題 n」を返す', async () => {
        const library = createLibrary(createFolderStorage()).library;
        await library.start();
        const result = library.checkNewCanvasName('');
        assert.equal(result.name, '無題 1');
        assert.equal(result.conflict, null);
        assert.equal(result.suggestion, null);
    });

    it('置き場所のプロジェクトで判定する（別のプロジェクトの同名はぶつからない）', async () => {
        const library = createLibrary(createFolderStorage()).library;
        await library.start();
        assert.equal(await library.openCanvas('c3'), true);
        const result = library.checkNewCanvasName('hero');
        assert.equal(result.projectName, 'Game B');
        assert.equal(result.conflict, null);
        assert.equal(library.checkNewCanvasName('').name, '無題 2');
        assert.equal(library.checkNewCanvasName('無題 1').conflict.id, 'c3');
    });

    it('状態を変えない（知らせも立てず、変更通知も出さない）', async () => {
        const library = createLibrary(createFolderStorage()).library;
        await library.start();
        let notified = 0;
        library.onChange(() => {
            notified += 1;
        });
        library.checkNewCanvasName('hero');
        assert.equal(notified, 0);
        assert.equal(library.getState().treeNotice, null);
    });
});

describe('CanvasLibrary.overwriteCanvasFromShapes', () => {
    it('開いていないキャンバスを上書きすると、識別子・名前・置き場所はそのままで中身が置き換わり、最終更新日時が進み、履歴が空になる', async () => {
        const storage = createFolderStorage();
        const { library, model, history } = createLibrary(storage);
        await library.start();
        const fileItems = [makeRectItem('shape-1', 0), makeRectItem('shape-2', 20)];
        const before = storage.state.records.get('c2').updatedAt;
        assert.equal(await library.overwriteCanvasFromShapes('c2', fileItems), true);
        const state = library.getState();
        assert.equal(state.openCanvasId, 'c2');
        assert.equal(state.openCanvasName, 'sword');
        assert.equal(documentJson(model.getItems()), documentJson(fileItems));
        assert.equal(history.canUndo(), false);
        const record = storage.state.records.get('c2');
        assert.equal(record.name, 'sword');
        assert.equal(JSON.stringify(record.document), documentJson(fileItems));
        assert.ok(record.updatedAt > before);
        assert.equal(storage.state.tree.canvasParents.c2, 'p1');
        assert.equal(state.canvases.length, 4);
        assert.equal(state.issue, null);
        assert.equal(library.hasUnsavedChanges(), false);
    });

    it('上書き先が開いているキャンバス自身でも、保留中の古い編集が後から上書きを消さない', async () => {
        const storage = createFolderStorage();
        const { library, model, history } = createLibrary(storage);
        await library.start();
        assert.equal(library.getState().openCanvasId, 'c1');
        history.beginEdit();
        model.addShape(makeRectItem('shape-9', 100).shape);
        assert.equal(history.commitEdit(), true);
        const fileItems = [makeRectItem('shape-1', 0)];
        assert.equal(await library.overwriteCanvasFromShapes('c1', fileItems), true);
        assert.equal(await library.flushPendingSave(), true);
        assert.equal(JSON.stringify(storage.state.records.get('c1').document), documentJson(fileItems));
        assert.equal(documentJson(model.getItems()), documentJson(fileItems));
        assert.equal(history.canUndo(), false);
        assert.equal(storage.state.tree.canvasParents.c1, 'f2');
    });

    it('切り替え前の保存の失敗で false になり、図形は入れ替わらない', async (t) => {
        silenceWarn(t);
        const storage = createFolderStorage();
        const { library, model, history } = createLibrary(storage);
        await library.start();
        history.beginEdit();
        model.addShape(makeRectItem('shape-9', 100).shape);
        assert.equal(history.commitEdit(), true);
        const edited = documentJson(model.getItems());
        storage.state.failPut = true;
        assert.equal(await library.overwriteCanvasFromShapes('c2', [makeRectItem('shape-1', 0)]), false);
        assert.equal(documentJson(model.getItems()), edited);
        const state = library.getState();
        assert.equal(state.openCanvasId, 'c1');
        assert.equal(state.issue, 'writeFailed');
        assert.equal(state.busy, false);
        assert.equal(library.hasUnsavedChanges(), true);
    });

    it('入れ替えた後の記録の書き込みの失敗は true で、writeFailed・未保存・保留になり、次の保存の成功で書かれる', async (t) => {
        silenceWarn(t);
        const storage = createFolderStorage();
        const { library, model } = createLibrary(storage);
        await library.start();
        const fileItems = [makeRectItem('shape-1', 0)];
        storage.state.failPut = true;
        assert.equal(await library.overwriteCanvasFromShapes('c2', fileItems), true);
        assert.equal(documentJson(model.getItems()), documentJson(fileItems));
        assert.equal(library.getState().issue, 'writeFailed');
        assert.equal(library.hasUnsavedChanges(), true);
        assert.equal(JSON.stringify(storage.state.records.get('c2').document), documentJson([]));
        storage.state.failPut = false;
        assert.equal(await library.flushPendingSave(), true);
        assert.equal(JSON.stringify(storage.state.records.get('c2').document), documentJson(fileItems));
        assert.equal(library.getState().issue, null);
        assert.equal(library.hasUnsavedChanges(), false);
    });

    it('上書きを受け付けると知らせを消す', async () => {
        const storage = createFolderStorage();
        const { library } = createLibrary(storage);
        await library.start();
        assert.equal(await library.renameCanvas('c2', 'HERO'), false);
        assert.equal(library.getState().treeNotice.kind, 'canvasNameTaken');
        assert.equal(await library.overwriteCanvasFromShapes('c2', []), true);
        assert.equal(library.getState().treeNotice, null);
    });

    it('読み込み中は受け付けない', async () => {
        const storage = createFolderStorage();
        const { library } = createLibrary(storage);
        assert.equal(await library.overwriteCanvasFromShapes('c2', []), false);
        assert.equal(storage.state.putCount, 0);
    });

    it('処理中は受け付けない', async () => {
        const storage = createFolderStorage();
        const { library, model } = createLibrary(storage);
        await library.start();
        const pending = library.createCanvas();
        assert.equal(library.getState().busy, true);
        assert.equal(await library.overwriteCanvasFromShapes('c2', [makeRectItem('shape-1', 0)]), false);
        assert.equal(await pending, true);
        assert.deepEqual(model.getItems(), []);
        assert.equal(JSON.stringify(storage.state.records.get('c2').document), documentJson([]));
    });

    it("'unavailable' では受け付けない", async (t) => {
        silenceWarn(t);
        const storage = createFakeStorage({ failOpen: true });
        const { library, model } = createLibrary(storage);
        await library.start();
        assert.equal(library.getState().issue, 'unavailable');
        assert.equal(await library.overwriteCanvasFromShapes(library.getState().openCanvasId, [makeRectItem('shape-1', 0)]), false);
        assert.deepEqual(model.getItems(), []);
    });

    it('一覧に無い id は受け付けない', async () => {
        const storage = createFolderStorage();
        const { library, model } = createLibrary(storage);
        await library.start();
        assert.equal(await library.overwriteCanvasFromShapes('nothing', [makeRectItem('shape-1', 0)]), false);
        assert.deepEqual(model.getItems(), []);
        assert.equal(library.getState().openCanvasId, 'c1');
    });
});
