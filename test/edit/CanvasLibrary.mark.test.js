/**
 * 責務: CanvasLibrary の書き出していない変更の印（保存されていた印の読み出し・一覧の行・照会・消したときの書き込み）を検証する。
 * 実物のVectorModel・HistoryManager・SnapshotAdapterとメモリ上の偽の保存先を組み合わせ、公開APIだけを通す。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasLibrary } from '../../js/edit/CanvasLibrary.js';
import { SnapshotAdapter } from '../../js/edit/SnapshotAdapter.js';
import { VectorModel } from '../../js/core/VectorModel.js';
import { HistoryManager } from '../../js/core/HistoryManager.js';

/**
 * console.warn を、そのテストの終了時に自動で元へ戻るモックへ置き換えて抑止する。
 * @param {import('node:test').TestContext} t - テストコンテキスト
 * @returns {object} console.warn のモック
 */
function silenceWarn(t) {
    return t.mock.method(console, 'warn', () => {});
}

/**
 * メモリ上の偽の保存先を作る（`CanvasStorage`と同じ公開操作）。印は`state.unexported`に持ち、書き込みを`state.writes`に控える。
 * @param {object} state - 保存先の状態（`records`・`tree`・`unexported`・`writes`）
 * @returns {object} 偽の保存先
 */
function createFakeStorage(state) {
    return {
        /** @returns {Promise<void>} 即時に解決 */
        open: () => Promise.resolve(),
        /** @returns {Promise<object[]>} 記録の配列 */
        getAllRecords: () => Promise.resolve([...state.records.values()]),
        /** @returns {Promise<string|null>} 最後に開いたキャンバスの識別子 */
        getLastOpenedId: () => Promise.resolve(state.lastOpenedId),
        /**
         * @param {string} id - 識別子
         * @returns {Promise<object|undefined>} 記録
         */
        getRecord: (id) => Promise.resolve(state.records.get(id)),
        /**
         * @param {object} record - 記録
         * @returns {Promise<void>} 即時に解決
         */
        putRecord: (record) => {
            state.records.set(record.id, JSON.parse(JSON.stringify(record)));
            return Promise.resolve();
        },
        /** @returns {Promise<void>} 即時に解決 */
        renameRecord: () => Promise.resolve(),
        /**
         * @param {string} id - 識別子
         * @returns {Promise<void>} 即時に解決
         */
        setLastOpenedId: (id) => {
            state.lastOpenedId = id;
            return Promise.resolve();
        },
        /** @returns {Promise<object|null>} 保存されている構成 */
        getCanvasTree: () => Promise.resolve(state.tree),
        /** @returns {Promise<null>} 開閉は保存されていない */
        getCollapsedNodeIds: () => Promise.resolve(null),
        /** @returns {Promise<void>} 即時に解決 */
        setCollapsedNodeIds: () => Promise.resolve(),
        /** @returns {Promise<null>} プロジェクトごとの最後に開いていたキャンバスは保存されていない */
        getProjectLastOpenedIds: () => Promise.resolve(null),
        /** @returns {Promise<void>} 即時に解決 */
        setProjectLastOpenedIds: () => Promise.resolve(),
        /** @returns {Promise<*>} 保存されている印 */
        getUnexportedCanvasIds: () => Promise.resolve(state.unexported),
        /**
         * @param {string[]} ids - 書き込まれる印のあるキャンバスの識別子
         * @returns {Promise<void>} 書き込みの完了
         */
        setUnexportedCanvasIds: (ids) => {
            state.unexported = ids;
            state.writes.push(ids);
            return Promise.resolve();
        },
        /**
         * @param {object} change - 変更（tree・putRecords・deleteRecordIds）
         * @returns {Promise<void>} 即時に解決
         */
        commitTreeChange: ({ tree, putRecords = [], deleteRecordIds = [] }) => {
            for (const id of deleteRecordIds) {
                state.records.delete(id);
            }
            for (const record of putRecords) {
                state.records.set(record.id, JSON.parse(JSON.stringify(record)));
            }
            state.tree = JSON.parse(JSON.stringify(tree));
            return Promise.resolve();
        },
        /**
         * @param {object} record - 記録
         * @param {Function} updateTree - 保存されている構成から書く構成（書かないなら null）を返す関数
         * @returns {Promise<void>} 即時に解決
         */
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
 * @param {object} state - 偽の保存先の状態
 * @returns {object} ライブラリ
 */
function createLibrary(state) {
    const model = new VectorModel();
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => true });
    const history = new HistoryManager({
        capture: () => adapter.capture(),
        restore: (snapshot) => adapter.restore(snapshot)
    });
    return new CanvasLibrary({
        storage: createFakeStorage(state),
        model,
        historyManager: history,
        prepareSwitch: () => {},
        resetView: () => {},
        confirmOpenUnsaved: () => true
    });
}

/**
 * 保存先の状態を作る。
 * @returns {object} 空の保存先の状態
 */
function createState() {
    return { records: new Map(), tree: null, lastOpenedId: null, unexported: null, writes: [] };
}

/**
 * キャンバスA・B（プロジェクト 1）を作って保存先へ書き、別のプロジェクトのキャンバスCも作る。
 * 最後に、新しいライブラリで読み込むための保存先の状態と各識別子を返す。
 * @returns {Promise<{state: object, ids: {a: string, b: string, c: string}}>} 保存先の状態と識別子
 */
async function seedThreeCanvases() {
    const state = createState();
    const seed = createLibrary(state);
    await seed.start();
    await seed.createCanvasFromShapes('A', []);
    const a = seed.getState().openCanvasId;
    await seed.createCanvasFromShapes('B', []);
    const b = seed.getState().openCanvasId;
    await seed.createProject();
    await seed.createCanvasFromShapes('C', []);
    const c = seed.getState().openCanvasId;
    assert.equal(await seed.flushPendingSave(), true);
    state.writes.length = 0;
    state.unexported = null;
    return { state, ids: { a, b, c } };
}

describe('CanvasLibrary: 書き出していない変更の印の読み出し・一覧の行・照会', () => {
    it('保存されていた印が、行のunexportedと照会に出る（開いていないプロジェクトのものも）', async (t) => {
        silenceWarn(t);
        const { state, ids } = await seedThreeCanvases();
        state.unexported = [ids.a, ids.c];
        state.lastOpenedId = ids.a;
        const library = createLibrary(state);
        await library.start();
        const rows = library.getState().rows.filter((row) => row.kind === 'canvas');
        const marked = rows.filter((row) => row.unexported).map((row) => row.id);
        assert.deepEqual(marked, [ids.a]);
        assert.equal(rows.find((row) => row.id === ids.a).name, 'A');
        const names = library.listUnexportedCanvases().map((item) => item.canvasName).sort();
        assert.deepEqual(names, ['A', 'C']);
    });

    it('印の記録が無ければ印なし', async (t) => {
        silenceWarn(t);
        const { state } = await seedThreeCanvases();
        const library = createLibrary(state);
        await library.start();
        assert.equal(library.getState().rows.some((row) => row.unexported), false);
        assert.deepEqual(library.listUnexportedCanvases(), []);
    });

    it('配列でない記録・記録に無い識別子は無視する', async (t) => {
        silenceWarn(t);
        const { state, ids } = await seedThreeCanvases();
        state.unexported = { a: 1 };
        const broken = createLibrary(state);
        await broken.start();
        assert.deepEqual(broken.listUnexportedCanvases(), []);

        state.unexported = ['canvas-none', 5, ids.b];
        const library = createLibrary(state);
        await library.start();
        assert.deepEqual(library.listUnexportedCanvases().map((item) => item.canvasName), ['B']);
    });

    it('読み込み中は照会が空', () => {
        const library = createLibrary(createState());
        assert.deepEqual(library.listUnexportedCanvases(), []);
    });

    it('照会の並びはプロジェクトの順→各プロジェクトのキャンバスの行の順で、プロジェクト名・キャンバス名を返す', async (t) => {
        silenceWarn(t);
        const { state, ids } = await seedThreeCanvases();
        state.unexported = [ids.c, ids.b, ids.a];
        const library = createLibrary(state);
        await library.start();
        const items = library.listUnexportedCanvases();
        assert.equal(items.length, 3);
        assert.deepEqual(items.map((item) => item.canvasName), ['A', 'B', 'C']);
        assert.equal(items[0].projectName, items[1].projectName);
        assert.notEqual(items[0].projectName, items[2].projectName);
        for (const item of items) {
            assert.equal(typeof item.projectName, 'string');
        }
    });

    it('キャンバスを消すと印が消えて書かれる（書かれた値に消した識別子が無い）', async (t) => {
        silenceWarn(t);
        const { state, ids } = await seedThreeCanvases();
        state.unexported = [ids.a, ids.b];
        state.lastOpenedId = ids.a;
        const library = createLibrary(state);
        await library.start();
        assert.equal(await library.deleteCanvas(ids.b), true);
        assert.equal(state.writes.length >= 1, true);
        const last = state.writes[state.writes.length - 1];
        assert.deepEqual(last, [ids.a]);
        assert.deepEqual(library.listUnexportedCanvases().map((item) => item.canvasName), ['A']);
    });

    it('印の無いキャンバスを消しても書かない', async (t) => {
        silenceWarn(t);
        const { state, ids } = await seedThreeCanvases();
        state.unexported = [ids.a];
        state.lastOpenedId = ids.a;
        const library = createLibrary(state);
        await library.start();
        assert.equal(await library.deleteCanvas(ids.b), true);
        assert.equal(state.writes.length, 0);
    });
});
