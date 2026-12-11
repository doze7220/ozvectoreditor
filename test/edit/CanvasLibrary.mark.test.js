/**
 * 責務: CanvasLibrary の書き出していない変更の印（保存されていた印の読み出し・一覧の行・照会・消したときの書き込み・履歴と名前の変更による付け外し）を検証する。
 * 実物のVectorModel・HistoryManager・SnapshotAdapterとメモリ上の偽の保存先を組み合わせ、公開APIだけを通す。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CanvasLibrary } from '../../js/edit/CanvasLibrary.js';
import { SnapshotAdapter } from '../../js/edit/SnapshotAdapter.js';
import { VectorModel } from '../../js/core/VectorModel.js';
import { HistoryManager, HISTORY_LIMIT } from '../../js/core/HistoryManager.js';
import { Rect } from '../../js/shapes/Rect.js';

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
 * 実物を組み合わせた`CanvasLibrary`と、その図形一式・履歴を作る。
 * @param {object} state - 偽の保存先の状態
 * @param {object} [storageOverrides] - 偽の保存先の口を差し替えるオブジェクト
 * @returns {{library: CanvasLibrary, model: VectorModel, history: HistoryManager}} ライブラリ・図形一式・履歴
 */
function createEnv(state, storageOverrides = {}) {
    const model = new VectorModel();
    const adapter = new SnapshotAdapter({ model, shouldRestoreSelection: () => true });
    const history = new HistoryManager({
        capture: () => adapter.capture(),
        restore: (snapshot) => adapter.restore(snapshot)
    });
    const library = new CanvasLibrary({
        storage: { ...createFakeStorage(state), ...storageOverrides },
        model,
        historyManager: history,
        prepareSwitch: () => {},
        resetView: () => {},
        confirmOpenUnsaved: () => true
    });
    return { library, model, history };
}

/**
 * 実物を組み合わせた`CanvasLibrary`を作る。
 * @param {object} state - 偽の保存先の状態
 * @returns {object} ライブラリ
 */
function createLibrary(state) {
    return createEnv(state).library;
}

/**
 * 実物の履歴で図形を1つ足す編集を1回記録する。
 * @param {{model: VectorModel, history: HistoryManager}} env - 図形一式・履歴
 * @param {string} [groupKey] - まとめの鍵
 * @returns {void}
 */
function addRect(env, groupKey) {
    env.history.beginEdit();
    env.model.addShape(new Rect(0, 0, 10, 10, '#112233', 2, null));
    env.history.commitEdit(groupKey);
}

/**
 * 開いているキャンバスに印があるか。
 * @param {CanvasLibrary} library - ライブラリ
 * @returns {boolean} 印があるか
 */
function isOpenMarked(library) {
    const state = library.getState();
    return state.rows.find((row) => row.kind === 'canvas' && row.id === state.openCanvasId).unexported;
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

describe('CanvasLibrary: 履歴・名前の変更による印の付け外し', () => {
    /**
     * 印の無いキャンバスAを開いた直後の環境を作る。
     * @param {import('node:test').TestContext} t - テストコンテキスト
     * @returns {Promise<{state: object, ids: object, env: object}>} 環境
     */
    async function openUnmarked(t) {
        silenceWarn(t);
        const { state, ids } = await seedThreeCanvases();
        state.lastOpenedId = ids.a;
        const env = createEnv(state);
        await env.library.start();
        assert.equal(env.library.getState().openCanvasId, ids.a);
        assert.equal(isOpenMarked(env.library), false);
        return { state, ids, env };
    }

    it('編集で印が付き、取り消しで外れ、やり直しで付く', async (t) => {
        const { env } = await openUnmarked(t);
        addRect(env);
        assert.equal(isOpenMarked(env.library), true);
        env.history.undo();
        assert.equal(isOpenMarked(env.library), false);
        env.history.redo();
        assert.equal(isOpenMarked(env.library), true);
        await env.library.flushPendingSave();
    });

    it('(1) 基準まで取り消してから別の編集をすると付き、取り消しで基準に戻れば外れる', async (t) => {
        const { env } = await openUnmarked(t);
        addRect(env, 'x');
        env.history.undo();
        assert.equal(isOpenMarked(env.library), false);
        addRect(env, 'y');
        assert.equal(isOpenMarked(env.library), true);
        env.history.undo();
        assert.equal(isOpenMarked(env.library), false);
        await env.library.flushPendingSave();
    });

    it('(2) 基準の直後の編集が畳まれたら、取り消し・やり直しで外れない', async (t) => {
        const { env } = await openUnmarked(t);
        addRect(env, 'same');
        addRect(env, 'same');
        assert.equal(isOpenMarked(env.library), true);
        env.history.undo();
        assert.equal(isOpenMarked(env.library), false);
        env.history.redo();
        assert.equal(isOpenMarked(env.library), true);
        await env.library.flushPendingSave();
    });

    it('(3) 上限を超える編集の後は、全部取り消しても外れない', async (t) => {
        const { env } = await openUnmarked(t);
        for (let i = 0; i < HISTORY_LIMIT + 5; i++) {
            addRect(env);
        }
        assert.equal(isOpenMarked(env.library), true);
        while (env.history.undo()) {
            // 取り消せなくなるまで戻す
        }
        assert.equal(isOpenMarked(env.library), true);
        await env.library.flushPendingSave();
    });

    it('requestSave()だけでは印が付かない（フォルダの開閉）', async (t) => {
        const { env } = await openUnmarked(t);
        env.library.requestSave();
        assert.equal(isOpenMarked(env.library), false);
        await env.library.flushPendingSave();
    });

    it('名前の変更で印が付き（開いていないキャンバスも）、取り消しでは外れない', async (t) => {
        const { env, ids } = await openUnmarked(t);
        assert.equal(await env.library.renameCanvas(ids.b, 'B2'), true);
        const rowB = env.library.getState().rows.find((row) => row.id === ids.b);
        assert.equal(rowB.unexported, true);
        assert.equal(rowB.name, 'B2');
        assert.equal(await env.library.renameCanvas(ids.a, 'A2'), true);
        assert.equal(isOpenMarked(env.library), true);
        addRect(env);
        env.history.undo();
        assert.equal(isOpenMarked(env.library), true);
        await env.library.flushPendingSave();
    });

    it('同じ名前への変更では印が付かない', async (t) => {
        const { env } = await openUnmarked(t);
        assert.equal(await env.library.renameCanvas(env.library.getState().openCanvasId, 'A'), false);
        assert.equal(isOpenMarked(env.library), false);
    });

    it('印のあるキャンバスを開き直すと取り消しで外れず、印の無いキャンバスは編集後の取り消しで外れる', async (t) => {
        const { state, ids } = await seedThreeCanvases();
        silenceWarn(t);
        state.unexported = [ids.a];
        state.lastOpenedId = ids.a;
        const env = createEnv(state);
        await env.library.start();
        assert.equal(isOpenMarked(env.library), true);
        addRect(env);
        env.history.undo();
        assert.equal(isOpenMarked(env.library), true);
        assert.equal(await env.library.openCanvas(ids.b), true);
        assert.equal(isOpenMarked(env.library), false);
        addRect(env);
        assert.equal(isOpenMarked(env.library), true);
        env.history.undo();
        assert.equal(isOpenMarked(env.library), false);
        assert.equal(await env.library.openCanvas(ids.a), true);
        assert.equal(isOpenMarked(env.library), true);
        await env.library.flushPendingSave();
    });

    it('印が変わるとonChangeが呼ばれる', async (t) => {
        const { env } = await openUnmarked(t);
        let count = 0;
        env.library.onChange(() => {
            count += 1;
        });
        addRect(env);
        const afterEdit = count;
        assert.equal(afterEdit >= 1, true);
        env.history.undo();
        assert.equal(count > afterEdit, true);
        await env.library.flushPendingSave();
    });

    it('書いた値（setUnexportedCanvasIds）が最新のメモリと同じ', async (t) => {
        const { state, ids, env } = await openUnmarked(t);
        addRect(env);
        assert.deepEqual(state.writes[state.writes.length - 1], [ids.a]);
        await env.library.renameCanvas(ids.b, 'B2');
        assert.deepEqual([...state.writes[state.writes.length - 1]].sort(), [ids.a, ids.b].sort());
        env.history.undo();
        assert.deepEqual(state.writes[state.writes.length - 1], [ids.b]);
        await env.library.flushPendingSave();
    });

    it('印の書き込みが失敗（reject・同期の例外）しても、issueとhasUnsavedChangesは変わらない', async (t) => {
        silenceWarn(t);
        const failures = {
            reject: () => Promise.reject(new Error('書けない')),
            throws: () => {
                throw new Error('同期の例外');
            }
        };
        for (const [label, setUnexportedCanvasIds] of Object.entries(failures)) {
            const { state, ids } = await seedThreeCanvases();
            state.lastOpenedId = ids.a;
            const control = createEnv(createCloneState(state));
            await control.library.start();
            const env = createEnv(state, { setUnexportedCanvasIds, renameRecord: () => Promise.resolve(true) });
            await env.library.start();
            const before = { issue: env.library.getState().issue, unsaved: env.library.hasUnsavedChanges() };
            addRect(env);
            addRect(control);
            await Promise.resolve();
            assert.equal(isOpenMarked(env.library), true, label);
            assert.equal(env.library.getState().issue, control.library.getState().issue, label);
            assert.equal(env.library.hasUnsavedChanges(), control.library.hasUnsavedChanges(), label);
            assert.equal(env.library.getState().issue, before.issue, label);
            env.history.undo();
            assert.equal(isOpenMarked(env.library), false, label);
            assert.equal(await env.library.renameCanvas(ids.b, 'B2'), true, label);
            await Promise.resolve();
            assert.equal(env.library.getState().issue, before.issue, label);
            await env.library.flushPendingSave();
            await control.library.flushPendingSave();
            assert.equal(env.library.hasUnsavedChanges(), control.library.hasUnsavedChanges(), label);
        }
    });
});

describe('CanvasLibrary: 書き出しの口（captureExportPoint・markExported）', () => {
    /**
     * 印の無いキャンバスAを開いた状態を作る。
     * @param {object} t - テストの文脈
     * @returns {Promise<{state: object, ids: object, env: object}>} 保存先の状態・識別子・環境
     */
    async function openUnmarked(t) {
        silenceWarn(t);
        const { state, ids } = await seedThreeCanvases();
        state.lastOpenedId = ids.a;
        const env = createEnv(state);
        await env.library.start();
        return { state, ids, env };
    }

    it('書き出しで印が外れ、続けて編集すると付き、取り消しで外れる', async (t) => {
        const { env } = await openUnmarked(t);
        addRect(env);
        assert.equal(isOpenMarked(env.library), true);
        const point = env.library.captureExportPoint();
        env.library.markExported([point.canvasId], point);
        assert.equal(isOpenMarked(env.library), false);
        addRect(env);
        assert.equal(isOpenMarked(env.library), true);
        env.history.undo();
        assert.equal(isOpenMarked(env.library), false);
        await env.library.flushPendingSave();
    });

    it('captureExportPointの後markExportedの前に編集していれば印は残り、pointの時点まで取り消すと外れる', async (t) => {
        const { env } = await openUnmarked(t);
        addRect(env);
        const point = env.library.captureExportPoint();
        addRect(env);
        env.library.markExported([point.canvasId], point);
        assert.equal(isOpenMarked(env.library), true);
        env.history.undo();
        assert.equal(isOpenMarked(env.library), false);
        await env.library.flushPendingSave();
    });

    it('開いていないキャンバスはmarkExportedで外れる', async (t) => {
        const { env, ids } = await openUnmarked(t);
        await env.library.renameCanvas(ids.b, 'B2');
        const point = env.library.captureExportPoint();
        env.library.markExported([ids.b], point);
        const rowB = env.library.getState().rows.find((row) => row.id === ids.b);
        assert.equal(rowB.unexported, false);
        await env.library.flushPendingSave();
    });

    it('markExported([null], point)・一覧に無い識別子では何も変えない', async (t) => {
        const { state, env } = await openUnmarked(t);
        addRect(env);
        const writesBefore = state.writes.length;
        let count = 0;
        env.library.onChange(() => {
            count += 1;
        });
        const point = env.library.captureExportPoint();
        env.library.markExported([null, 'canvas-none'], point);
        assert.equal(isOpenMarked(env.library), true);
        assert.equal(count, 0);
        assert.equal(state.writes.length, writesBefore);
        await env.library.flushPendingSave();
    });

    it('captureExportPointは状態を変えない', async (t) => {
        const { state, ids, env } = await openUnmarked(t);
        addRect(env);
        const writesBefore = state.writes.length;
        let count = 0;
        env.library.onChange(() => {
            count += 1;
        });
        const point = env.library.captureExportPoint();
        assert.equal(point.canvasId, ids.a);
        assert.equal(point.historyToken, env.history.getStateToken());
        assert.equal(isOpenMarked(env.library), true);
        assert.equal(count, 0);
        assert.equal(state.writes.length, writesBefore);
        await env.library.flushPendingSave();
    });

    it('印が変わるとonChangeが1回呼ばれ、変わらなければ呼ばれない', async (t) => {
        const { env } = await openUnmarked(t);
        addRect(env);
        let count = 0;
        env.library.onChange(() => {
            count += 1;
        });
        const point = env.library.captureExportPoint();
        env.library.markExported([point.canvasId], point);
        assert.equal(count, 1);
        env.library.markExported([point.canvasId], point);
        assert.equal(count, 1);
        await env.library.flushPendingSave();
    });

    it('書いた値（setUnexportedCanvasIds）が最新のメモリと同じ', async (t) => {
        const { state, ids, env } = await openUnmarked(t);
        addRect(env);
        await env.library.renameCanvas(ids.b, 'B2');
        assert.deepEqual([...state.writes[state.writes.length - 1]].sort(), [ids.a, ids.b].sort());
        const point = env.library.captureExportPoint();
        env.library.markExported([ids.a, ids.b], point);
        assert.deepEqual(state.writes[state.writes.length - 1], []);
        await env.library.flushPendingSave();
    });
});

/**
 * 偽の保存先の状態を複製する（比較用の別のライブラリに渡す）。
 * @param {object} state - 元の状態
 * @returns {object} 複製した状態
 */
function createCloneState(state) {
    return {
        records: new Map([...state.records].map(([id, record]) => [id, JSON.parse(JSON.stringify(record))])),
        tree: JSON.parse(JSON.stringify(state.tree)),
        lastOpenedId: state.lastOpenedId,
        unexported: null,
        writes: []
    };
}
