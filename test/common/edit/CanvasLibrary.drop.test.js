/**
 * 責務: CanvasLibrary のドロップの読み込みの口（getCreationParentId・ensureFolder・createCanvasWithoutOpening・overwriteCanvasInPlace）を、公開APIだけを通して検証する。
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
 * @returns {object} 偽の保存先（状態は state に持つ）
 */
function createFakeStorage({ records = [], tree = null } = {}) {
    const state = {
        records: new Map(records.map((record) => [record.id, record])),
        tree,
        collapsed: null,
        unexported: null,
        lastOpenedId: null,
        failCommit: false,
        failPut: false,
        commitCount: 0,
        putCount: 0,
        commitCalls: [],
        putCalls: []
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
            state.putCalls.push(clone(record));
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
            state.commitCalls.push(clone({ tree, putRecords, deleteRecordIds }));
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
 * フォルダを持つ構成の保存先を作る。P1（Game A）の直下に f1（Items、さらに f2（Deep））。hero は f2 の中、sword は P1 の直下。P2（Game B）に「無題 1」。
 * 起動すると最終更新日時が一番新しい hero（f2 の中）が開く。
 * @returns {object} 偽の保存先
 */
function createFolderStorage() {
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
        }
    });
}

/**
 * 起動済みのライブラリ・保存先・モデル・履歴を返す。
 * @returns {Promise<{storage: object, library: CanvasLibrary, model: VectorModel, history: HistoryManager}>}
 */
async function startLibrary() {
    const storage = createFolderStorage();
    const { library, model, history } = createLibrary(storage);
    await library.start();
    return { storage, library, model, history };
}

describe('CanvasLibrary.getCreationParentId', () => {
    it('開いているキャンバスの実際の親（フォルダの中ならそのフォルダ）を返し、状態を変えない', async () => {
        const { storage, library } = await startLibrary();
        const before = storage.state.commitCount;
        assert.equal(library.getState().openCanvasId, 'c1');
        assert.equal(library.getCreationParentId(), 'f2');
        assert.equal(storage.state.commitCount, before);
        await library.openCanvas('c2');
        assert.equal(library.getCreationParentId(), 'p1');
    });
});

describe('CanvasLibrary.ensureFolder', () => {
    it('同じ名前（大文字小文字・前後の空白違い）のフォルダがあればその識別子を返し、書かない', async () => {
        const { storage, library } = await startLibrary();
        const before = storage.state.commitCount;
        assert.equal(await library.ensureFolder('p1', '  ITEMS '), 'f1');
        assert.equal(await library.ensureFolder('f1', 'deep'), 'f2');
        assert.equal(storage.state.commitCount, before);
        assert.equal(storage.state.tree.folders.length, 2);
    });

    it('別の親の同じ名前には合わせず、新しく作る', async () => {
        const { storage, library } = await startLibrary();
        const id = await library.ensureFolder('p2', 'Items');
        assert.notEqual(id, null);
        assert.notEqual(id, 'f1');
        const created = storage.state.tree.folders.find((folder) => folder.id === id);
        assert.deepEqual({ name: created.name, parentId: created.parentId }, { name: 'Items', parentId: 'p2' });
    });

    it('無ければ1回書いて識別子を返し、行に出る。親が閉じていれば開く', async () => {
        const { storage, library } = await startLibrary();
        library.toggleNodeCollapsed('f1');
        assert.equal(library.getState().rows.some((row) => row.id === 'f2'), false);
        const before = storage.state.commitCount;
        const id = await library.ensureFolder('f1', 'Weapons');
        assert.equal(storage.state.commitCount, before + 1);
        assert.equal(storage.state.tree.folders.some((folder) => folder.id === id && folder.name === 'Weapons'), true);
        const rowIds = library.getState().rows.map((row) => row.id);
        assert.equal(rowIds.includes(id), true);
        assert.equal(rowIds.includes('f2'), true);
    });

    it('書き込みの失敗は null で writeFailed、構成は元のまま', async (t) => {
        silenceWarn(t);
        const { storage, library } = await startLibrary();
        const beforeTree = clone(storage.state.tree);
        storage.state.failCommit = true;
        assert.equal(await library.ensureFolder('p1', 'Weapons'), null);
        assert.equal(library.getState().issue, 'writeFailed');
        assert.deepEqual(storage.state.tree, beforeTree);
        assert.equal(library.getState().rows.some((row) => row.name === 'Weapons'), false);
        assert.equal(library.getState().busy, false);
    });

    it('空白だけの名前は「フォルダ n」になる', async () => {
        const { storage, library } = await startLibrary();
        const id = await library.ensureFolder('p1', '   ');
        assert.equal(storage.state.tree.folders.find((folder) => folder.id === id).name, 'フォルダ 1');
        const second = await library.ensureFolder('p1', null);
        assert.equal(storage.state.tree.folders.find((folder) => folder.id === second).name, 'フォルダ 2');
    });

    it('入れ物でない親・処理中は null で書かない', async () => {
        const { storage, library } = await startLibrary();
        const before = storage.state.commitCount;
        assert.equal(await library.ensureFolder('c2', 'X'), null);
        assert.equal(await library.ensureFolder('nothing', 'X'), null);
        const first = library.ensureFolder('p1', 'A');
        assert.equal(library.getState().busy, true);
        assert.equal(await library.ensureFolder('p1', 'B'), null);
        assert.notEqual(await first, null);
        assert.equal(storage.state.commitCount, before + 1);
    });

    it("'unavailable' では null で書かない", async (t) => {
        silenceWarn(t);
        const { storage, library } = await startLibrary();
        library.beginErase();
        library.failErase();
        assert.equal(library.getState().issue, 'unavailable');
        const before = storage.state.commitCount;
        assert.equal(await library.ensureFolder('p1', 'X'), null);
        assert.equal(storage.state.commitCount, before);
    });
});

describe('CanvasLibrary.createCanvasWithoutOpening', () => {
    it('commitTreeChange を1回だけ呼び、記録と置き場所を同時に書き、一覧に出る。開いているキャンバスは変わらない', async (t) => {
        const { storage, library, model, history } = await startLibrary();
        const replaceSpy = t.mock.method(model, 'replaceAllShapes');
        const clearSpy = t.mock.method(history, 'clear');
        const before = storage.state.commitCount;
        const items = [makeRectItem('shape-1', 0)];
        const id = await library.createCanvasWithoutOpening('f1', '  sword2 ', items);
        assert.equal(typeof id, 'string');
        assert.equal(storage.state.commitCount, before + 1);
        const call = storage.state.commitCalls[storage.state.commitCalls.length - 1];
        assert.equal(call.putRecords.length, 1);
        assert.equal(call.putRecords[0].id, id);
        assert.equal(call.putRecords[0].name, 'sword2');
        assert.equal(JSON.stringify(call.putRecords[0].document), documentJson(items));
        assert.equal(call.tree.canvasParents[id], 'f1');
        assert.equal(storage.state.tree.canvasParents[id], 'f1');
        const state = library.getState();
        assert.equal(state.canvases.some((canvas) => canvas.id === id && canvas.name === 'sword2'), true);
        assert.equal(state.openCanvasId, 'c1');
        assert.equal(replaceSpy.mock.callCount(), 0);
        assert.equal(clearSpy.mock.callCount(), 0);
        assert.equal(library.checkNewCanvasName('SWORD2').conflict.id, id);
    });

    it('書き込みの失敗は null で、一覧にも構成にも残らず writeFailed', async (t) => {
        silenceWarn(t);
        const { storage, library } = await startLibrary();
        const beforeTree = clone(storage.state.tree);
        storage.state.failCommit = true;
        assert.equal(await library.createCanvasWithoutOpening('p1', 'shield', []), null);
        const state = library.getState();
        assert.equal(state.issue, 'writeFailed');
        assert.equal(state.canvases.length, 3);
        assert.equal(state.canvases.some((canvas) => canvas.name === 'shield'), false);
        assert.equal(library.checkNewCanvasName('shield').conflict, null);
        assert.deepEqual(storage.state.tree, beforeTree);
        assert.equal(state.openCanvasId, 'c1');
        assert.equal(state.busy, false);
    });

    it('同じプロジェクトにぶつかる名前は書かずに null、別のプロジェクトなら作れる', async () => {
        const { storage, library } = await startLibrary();
        const before = storage.state.commitCount;
        assert.equal(await library.createCanvasWithoutOpening('f1', 'SWORD', []), null);
        assert.equal(storage.state.commitCount, before);
        assert.notEqual(await library.createCanvasWithoutOpening('p2', 'sword', []), null);
    });

    it('空の名前は「無題 n」になる', async () => {
        const { library } = await startLibrary();
        const id = await library.createCanvasWithoutOpening('p2', '', []);
        assert.equal(library.getState().canvases.find((canvas) => canvas.id === id).name, '無題 2');
    });

    it('呼んでいる間は busy が真で、処理中・入れ物でない親は null', async () => {
        const { library } = await startLibrary();
        const first = library.createCanvasWithoutOpening('p1', 'a', []);
        assert.equal(library.getState().busy, true);
        assert.equal(await library.createCanvasWithoutOpening('p1', 'b', []), null);
        assert.notEqual(await first, null);
        assert.equal(library.getState().busy, false);
        assert.equal(await library.createCanvasWithoutOpening('c2', 'c', []), null);
    });
});

describe('CanvasLibrary.overwriteCanvasInPlace', () => {
    it('開いていないキャンバスは putRecord で同じ識別子・名前・新しい document になり、最終更新日時が進む。開いているキャンバスは変わらない', async () => {
        const { storage, library, model } = await startLibrary();
        const openBefore = documentJson(model.getItems());
        const before = library.getState().canvases.find((canvas) => canvas.id === 'c2').updatedAt;
        const items = [makeRectItem('shape-1', 0)];
        const putsBefore = storage.state.putCount;
        assert.equal(await library.overwriteCanvasInPlace('c2', items), true);
        assert.equal(storage.state.putCount, putsBefore + 1);
        const call = storage.state.putCalls[storage.state.putCalls.length - 1];
        assert.equal(call.id, 'c2');
        assert.equal(call.name, 'sword');
        assert.equal(JSON.stringify(call.document), documentJson(items));
        assert.ok(library.getState().canvases.find((canvas) => canvas.id === 'c2').updatedAt > before);
        assert.equal(storage.state.tree.canvasParents.c2, 'p1');
        assert.equal(library.getState().openCanvasId, 'c1');
        assert.equal(documentJson(model.getItems()), openBefore);
    });

    it('書き込みの失敗は false で writeFailed', async (t) => {
        silenceWarn(t);
        const { storage, library } = await startLibrary();
        storage.state.failPut = true;
        const before = library.getState().canvases.find((canvas) => canvas.id === 'c2').updatedAt;
        assert.equal(await library.overwriteCanvasInPlace('c2', [makeRectItem('shape-1', 0)]), false);
        assert.equal(library.getState().issue, 'writeFailed');
        assert.equal(library.getState().canvases.find((canvas) => canvas.id === 'c2').updatedAt, before);
        assert.equal(library.getState().busy, false);
    });

    it('開いているキャンバスは overwriteCanvasFromShapes の経路（図形が入り、その後に記録が書かれる）', async (t) => {
        const { storage, library, model, history } = await startLibrary();
        const replaceSpy = t.mock.method(model, 'replaceAllShapes');
        const items = [makeRectItem('shape-1', 0)];
        assert.equal(await library.overwriteCanvasInPlace('c1', items), true);
        assert.equal(replaceSpy.mock.callCount(), 1);
        assert.equal(documentJson(model.getItems()), documentJson(items));
        assert.equal(history.canUndo(), false);
        assert.equal(JSON.stringify(storage.state.records.get('c1').document), documentJson(items));
    });

    it('一覧に無い識別子は false', async () => {
        const { storage, library } = await startLibrary();
        const before = storage.state.putCount;
        assert.equal(await library.overwriteCanvasInPlace('nothing', []), false);
        assert.equal(storage.state.putCount, before);
    });
});

describe('ドロップの読み込みの口は開いているキャンバスの自動保存に触れない', () => {
    it('保留中の編集は、どの口を呼んだ後も開いているキャンバスの図形で書かれる', async () => {
        const { storage, library, model, history } = await startLibrary();
        history.beginEdit();
        model.addShape(makeRectItem('shape-9', 100).shape);
        assert.equal(history.commitEdit(), true);
        const edited = documentJson(model.getItems());
        assert.notEqual(await library.ensureFolder('p1', 'Weapons'), null);
        assert.notEqual(await library.createCanvasWithoutOpening('p1', 'shield', [makeRectItem('shape-1', 0)]), null);
        assert.equal(await library.overwriteCanvasInPlace('c2', [makeRectItem('shape-2', 5)]), true);
        assert.equal(await library.flushPendingSave(), true);
        assert.equal(JSON.stringify(storage.state.records.get('c1').document), edited);
        assert.equal(documentJson(model.getItems()), edited);
        assert.equal(storage.state.tree.canvasParents.c1, 'f2');
        assert.equal(library.getState().openCanvasId, 'c1');
    });
});
