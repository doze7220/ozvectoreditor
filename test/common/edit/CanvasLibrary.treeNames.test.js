/**
 * 責務: CanvasLibrary のキャンバスの名前の決まり（「無題 n」・新規作成と名前の変更のぶつかりの判定・知らせ）を、公開APIだけを通して検証する。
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
 * @param {boolean} [options.failOpen] - open を失敗させるか
 * @returns {object} 偽の保存先（状態は state に持つ）
 */
function createFakeStorage({ records = [], tree = null, failOpen = false } = {}) {
    const state = {
        records: new Map(records.map((record) => [record.id, record])),
        tree,
        lastOpenedId: null,
        putCount: 0,
        renames: []
    };
    return {
        state,
        open: () => (failOpen ? Promise.reject(new Error('open failed')) : Promise.resolve()),
        getAllRecords: () => Promise.resolve([...state.records.values()]),
        getLastOpenedId: () => Promise.resolve(state.lastOpenedId),
        getCanvasTree: () => Promise.resolve(state.tree),
        getCollapsedNodeIds: () => Promise.resolve(null),
        /**
         * @returns {Promise<null>} 書き出していない変更の印は保存されていない
         */
        getUnexportedCanvasIds: () => Promise.resolve(null),
        /**
         * @param {string[]} ids 書き込まれる印のあるキャンバスの識別子
         * @returns {Promise<void>} 書き込みの完了
         */
        setUnexportedCanvasIds: (ids) => {
            void ids;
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
        setCollapsedNodeIds: () => Promise.resolve(),
        getRecord: (id) => Promise.resolve(state.records.get(id)),
        putRecord: (record) => {
            state.putCount += 1;
            state.records.set(record.id, JSON.parse(JSON.stringify(record)));
            return Promise.resolve();
        },
        renameRecord: (id, name) => {
            state.renames.push({ id, name });
            return Promise.resolve(true);
        },
        setLastOpenedId: (id) => {
            state.lastOpenedId = id;
            return Promise.resolve();
        },
        commitTreeChange: ({ tree: nextTree }) => {
            state.tree = JSON.parse(JSON.stringify(nextTree));
            return Promise.resolve();
        },
        putRecordWithTreeUpdate: (record) => {
            state.records.set(record.id, JSON.parse(JSON.stringify(record)));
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
 * 2つのプロジェクトを持つ構成の保存先を作る。P1（Game A）に hero と sword、P2（Game B）に「無題 1」。
 * @returns {object} 偽の保存先
 */
function createTwoProjectStorage() {
    return createFakeStorage({
        records: [
            makeRecord('c1', 'hero', 3),
            makeRecord('c2', 'sword', 2),
            makeRecord('c3', '無題 1', 1)
        ],
        tree: {
            projects: [{ id: 'p1', name: 'Game A' }, { id: 'p2', name: 'Game B' }],
            folders: [],
            canvasParents: { c1: 'p1', c2: 'p1', c3: 'p2' }
        }
    });
}

describe('CanvasLibrary のキャンバスの名前の決まり', () => {
    it('「無題 n」は置き場所のプロジェクトのキャンバスだけで数える（別のプロジェクトの「無題 1」は数えない）', async () => {
        const storage = createTwoProjectStorage();
        const library = createLibrary(storage);
        await library.start();
        assert.equal(library.getState().openCanvasName, 'hero');
        assert.equal(await library.createCanvas(), true);
        // 開いていたキャンバス(hero)はGame A。Game Aに「無題 1」は無いので「無題 1」になる
        assert.equal(library.getState().openCanvasName, '無題 1');
        assert.equal(await library.createCanvas(), true);
        assert.equal(library.getState().openCanvasName, '無題 2');
    });

    it('開く（ファイル）の名前がぶつかると作らず知らせ、切り替え前の保存も起きない', async (t) => {
        silenceWarn(t);
        const storage = createTwoProjectStorage();
        const library = createLibrary(storage);
        await library.start();
        const putCountBefore = storage.state.putCount;
        assert.equal(await library.createCanvasFromShapes('Hero', []), false);
        assert.deepEqual(library.getState().treeNotice, { kind: 'canvasNameTaken', name: 'Hero' });
        assert.equal(storage.state.putCount, putCountBefore);
        assert.equal(library.getState().canvases.length, 3);
        assert.equal(library.getState().openCanvasName, 'hero');
    });

    it('書き出すファイル名が同じになる名前（「a/b」と「a_b」）もぶつかる', async () => {
        const storage = createFakeStorage({
            records: [makeRecord('c1', 'a/b', 1)],
            tree: { projects: [{ id: 'p1', name: 'P' }], folders: [], canvasParents: { c1: 'p1' } }
        });
        const library = createLibrary(storage);
        await library.start();
        assert.equal(await library.createCanvasFromShapes('a_b', []), false);
        assert.deepEqual(library.getState().treeNotice, { kind: 'canvasNameTaken', name: 'a_b' });
    });

    it('別のプロジェクトのキャンバスと同じ名前は、置き場所のプロジェクトでなければ作れる', async () => {
        const storage = createTwoProjectStorage();
        const library = createLibrary(storage);
        await library.start();
        // 開いているhero（Game A）の置き場所はGame A。「無題 1」はGame Bにしか無いので作れる
        assert.equal(await library.createCanvasFromShapes('無題 1', []), true);
        assert.equal(library.getState().openCanvasName, '無題 1');
        assert.equal(library.getState().treeNotice, null);
    });

    it('名前の変更がぶつかると断られて知らせが立ち、書かれない', async () => {
        const storage = createTwoProjectStorage();
        const library = createLibrary(storage);
        await library.start();
        assert.equal(await library.renameCanvas('c2', 'HERO'), false);
        assert.deepEqual(library.getState().treeNotice, { kind: 'canvasNameTaken', name: 'HERO' });
        assert.deepEqual(storage.state.renames, []);
        assert.equal(library.getState().canvases.find((canvas) => canvas.id === 'c2').name, 'sword');
    });

    it('別のプロジェクトにある名前への変更は通る', async () => {
        const storage = createTwoProjectStorage();
        const library = createLibrary(storage);
        await library.start();
        assert.equal(await library.renameCanvas('c2', '無題 1'), true);
        assert.deepEqual(storage.state.renames, [{ id: 'c2', name: '無題 1' }]);
    });

    it('自分の大文字小文字だけの変更は通る', async () => {
        const storage = createTwoProjectStorage();
        const library = createLibrary(storage);
        await library.start();
        assert.equal(await library.renameCanvas('c1', 'Hero'), true);
        assert.equal(library.getState().treeNotice, null);
    });

    it('今ある重複の片方を、ぶつからない名前へ変えるのは通る', async () => {
        const storage = createFakeStorage({
            records: [makeRecord('c1', 'dup', 2), makeRecord('c2', 'DUP', 1)],
            tree: { projects: [{ id: 'p1', name: 'P' }], folders: [], canvasParents: { c1: 'p1', c2: 'p1' } }
        });
        const library = createLibrary(storage);
        await library.start();
        assert.equal(await library.renameCanvas('c2', 'other'), true);
        assert.equal(library.getState().canvases.find((canvas) => canvas.id === 'c2').name, 'other');
    });

    it('知らせは、次に受け付けた名前の変更で消える', async () => {
        const storage = createTwoProjectStorage();
        const library = createLibrary(storage);
        await library.start();
        await library.renameCanvas('c2', 'hero');
        assert.notEqual(library.getState().treeNotice, null);
        assert.equal(await library.renameCanvas('c2', 'blade'), true);
        assert.equal(library.getState().treeNotice, null);
    });

    it('知らせは、切り替えの成功（開く）で消える', async () => {
        const storage = createTwoProjectStorage();
        const library = createLibrary(storage);
        await library.start();
        await library.renameCanvas('c2', 'hero');
        assert.notEqual(library.getState().treeNotice, null);
        assert.equal(await library.openCanvas('c2'), true);
        assert.equal(library.getState().treeNotice, null);
    });

    it('保存先を使えないときのメモリ上のキャンバスは「無題 1」', async (t) => {
        silenceWarn(t);
        const library = createLibrary(createFakeStorage({ failOpen: true }));
        await library.start();
        assert.equal(library.getState().issue, 'unavailable');
        assert.equal(library.getState().openCanvasName, '無題 1');
    });
});
