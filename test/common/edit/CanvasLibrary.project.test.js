/**
 * 責務: CanvasLibrary がプロジェクトごとの最後に開いていたキャンバスを覚える働き（起動時の読み出し・入ったときの書き込み）、
 * 起動時に開くキャンバスの決め方、プロジェクトの切り替え（switchProject）を、公開APIだけを通して検証する。実物のVectorModel・HistoryManager・SnapshotAdapterとメモリ上の偽の保存先を組み合わせる。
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
    return createLibraryParts(storage, confirmOpenUnsaved).library;
}

/**
 * 実物を組み合わせた`CanvasLibrary`と、その作業データ・履歴を作る（編集を起こすテスト用）。
 * @param {object} storage - 偽の保存先
 * @param {Function} [confirmOpenUnsaved] - 保存しないまま開くかの確認
 * @returns {{library: CanvasLibrary, model: VectorModel, history: HistoryManager}}
 */
function createLibraryParts(storage, confirmOpenUnsaved = () => true) {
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
        confirmOpenUnsaved
    });
    return { library, model, history };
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

/**
 * 矩形のアイテムを作る（編集を起こすため）。
 * @param {string} id - 図形のid
 * @returns {object} 図形のアイテム
 */
function makeRectItem(id) {
    const rect = new Rect(0, 0, 10, 10, '#112233', 2, null);
    rect.id = id;
    return { kind: 'shape', shape: rect, name: id, visible: true, locked: false };
}

/**
 * 複数のプロジェクトに複数のキャンバスがある構成の保存先を作る。
 * P1（Game A）：c1（hero・更新3）・c2（sword・更新2）。P2（Game B）：c3（無題 1・更新1）・c4（axe・更新5）・c5（bow・更新4）。P3（Empty）は空。
 * 最後に開いていたキャンバスは指定が無ければ c1。
 * @param {object} [options] - 追加の指定（`lastOpenedId`）
 * @returns {object} 偽の保存先
 */
function createSwitchStorage({ lastOpenedId = 'c1' } = {}) {
    const storage = createFakeStorage({
        records: [
            makeRecord('c1', 'hero', 3),
            makeRecord('c2', 'sword', 2),
            makeRecord('c3', '無題 1', 1),
            makeRecord('c4', 'axe', 5),
            makeRecord('c5', 'bow', 4)
        ],
        tree: {
            projects: [{ id: 'p1', name: 'Game A' }, { id: 'p2', name: 'Game B' }, { id: 'p3', name: 'Empty' }],
            folders: [],
            canvasParents: { c1: 'p1', c2: 'p1', c3: 'p2', c4: 'p2', c5: 'p2' }
        }
    });
    storage.state.lastOpenedId = lastOpenedId;
    return storage;
}

describe('CanvasLibrary の起動時に開くキャンバスの決め方', () => {
    it('最後に開いていたキャンバスが最終更新日時の新しい順の先頭でなくても、それを先に開く', async () => {
        const library = createLibrary(createSwitchStorage({ lastOpenedId: 'c2' }));
        await library.start();
        assert.equal(library.getState().openCanvasId, 'c2');
    });

    it('最後に開いていたキャンバスが別のプロジェクト（一番目でない）のものでも開く', async () => {
        const library = createLibrary(createSwitchStorage({ lastOpenedId: 'c3' }));
        await library.start();
        const state = library.getState();
        assert.equal(state.openCanvasId, 'c3');
        assert.equal(state.project.id, 'p2');
    });

    it('最後に開いていたキャンバスが読めないときは、新しい順に読めたものを開き loadFailed が残る', async (t) => {
        silenceWarn(t);
        const storage = createSwitchStorage({ lastOpenedId: 'c1' });
        storage.state.records.set('c1', { id: 'c1', name: 'hero', updatedAt: 3, document: { broken: true } });
        const library = createLibrary(storage);
        await library.start();
        const state = library.getState();
        assert.equal(state.openCanvasId, 'c4');
        assert.equal(state.issue, 'loadFailed');
    });

    it('最後に開いていたキャンバスが一覧に無い・無いときは、最終更新日時の一番新しいものを開く', async () => {
        for (const lastOpenedId of ['c9', null]) {
            const library = createLibrary(createSwitchStorage({ lastOpenedId }));
            await library.start();
            assert.equal(library.getState().openCanvasId, 'c4');
            assert.equal(library.getState().issue, null);
        }
    });
});

describe('CanvasLibrary.switchProject', () => {
    it('そのプロジェクトで最後に開いていたキャンバスへ切り替わる（A の c2 → B → A で c2）', async () => {
        const storage = createSwitchStorage();
        const library = createLibrary(storage);
        await library.start();
        assert.equal(await library.openCanvas('c2'), true);
        assert.equal(await library.switchProject('p2'), true);
        assert.equal(library.getState().openCanvasId, 'c4');
        assert.equal(library.getState().project.id, 'p2');
        assert.equal(await library.openCanvas('c5'), true);
        assert.equal(await library.switchProject('p1'), true);
        const state = library.getState();
        assert.equal(state.openCanvasId, 'c2');
        assert.equal(state.project.id, 'p1');
        assert.equal(state.busy, false);
        assert.equal(await library.switchProject('p2'), true);
        assert.equal(library.getState().openCanvasId, 'c5');
    });

    it('切り替えた先のプロジェクトの値が覚えられる', async () => {
        const storage = createSwitchStorage();
        const library = createLibrary(storage);
        await library.start();
        assert.equal(await library.switchProject('p2'), true);
        assert.deepEqual(storage.projectLastOpenedIds, { p1: 'c1', p2: 'c4' });
    });

    it('覚えが無い・そのキャンバスが一覧に無いときは、そのプロジェクトの最終更新日時の新しいものを開く', async () => {
        for (const remembered of [undefined, { p2: 'c9' }, { p2: 'c1' }]) {
            const storage = createSwitchStorage();
            storage.projectLastOpenedIds = remembered;
            const library = createLibrary(storage);
            await library.start();
            assert.equal(await library.switchProject('p2'), true);
            assert.equal(library.getState().openCanvasId, 'c4');
            assert.equal(library.getState().issue, null);
        }
    });

    it('覚えているキャンバスが読めないときは、新しい順に読めたものを開き loadFailed が残る', async (t) => {
        silenceWarn(t);
        const storage = createSwitchStorage();
        storage.projectLastOpenedIds = { p2: 'c3' };
        const library = createLibrary(storage);
        await library.start();
        storage.state.records.delete('c3');
        assert.equal(await library.switchProject('p2'), true);
        const state = library.getState();
        assert.equal(state.openCanvasId, 'c4');
        assert.equal(state.issue, 'loadFailed');
    });

    it('新しい順の先頭が読めないときは次の候補を開き loadFailed が残る', async (t) => {
        silenceWarn(t);
        const storage = createSwitchStorage();
        const library = createLibrary(storage);
        await library.start();
        storage.state.records.delete('c4');
        assert.equal(await library.switchProject('p2'), true);
        const state = library.getState();
        assert.equal(state.openCanvasId, 'c5');
        assert.equal(state.issue, 'loadFailed');
    });

    it('そのプロジェクトのキャンバスがすべて読めないときは、直下に「無題 n」を作って開き loadFailed が残る', async (t) => {
        silenceWarn(t);
        const storage = createSwitchStorage();
        const library = createLibrary(storage);
        await library.start();
        for (const id of ['c3', 'c4', 'c5']) {
            storage.state.records.delete(id);
        }
        assert.equal(await library.switchProject('p2'), true);
        const state = library.getState();
        assert.equal(state.project.id, 'p2');
        assert.equal(state.openCanvasName, '無題 2');
        assert.equal(state.issue, 'loadFailed');
    });

    it('キャンバスが無いプロジェクトでは、直下に「無題 1」ができて開く', async () => {
        const storage = createSwitchStorage();
        const library = createLibrary(storage);
        await library.start();
        assert.equal(await library.switchProject('p3'), true);
        const state = library.getState();
        assert.equal(state.project.id, 'p3');
        assert.equal(state.openCanvasName, '無題 1');
        assert.equal(storage.state.tree.canvasParents[state.openCanvasId], 'p3');
        assert.equal(storage.state.records.get(state.openCanvasId).name, '無題 1');
        assert.equal(state.issue, null);
    });

    it('新しい記録を書けないときは確認し、「いいえ」なら切り替えず空のキャンバスも残さない', async (t) => {
        silenceWarn(t);
        const storage = createSwitchStorage();
        let asked = 0;
        const library = createLibrary(storage, () => {
            asked += 1;
            return false;
        });
        await library.start();
        const before = library.getState().canvases.length;
        storage.state.failCommit = true;
        assert.equal(await library.switchProject('p3'), false);
        assert.equal(asked, 1);
        const state = library.getState();
        assert.equal(state.openCanvasId, 'c1');
        assert.equal(state.project.id, 'p1');
        assert.equal(state.canvases.length, before);
        assert.equal(state.busy, false);
    });

    it('新しい記録を書けなくても「はい」なら記録の無いまま切り替わる', async (t) => {
        silenceWarn(t);
        const storage = createSwitchStorage();
        const library = createLibrary(storage, () => true);
        await library.start();
        storage.state.failCommit = true;
        assert.equal(await library.switchProject('p3'), true);
        assert.equal(library.getState().project.id, 'p3');
        assert.equal(library.hasUnsavedChanges(), true);
    });

    it('保存に失敗している間（writeFailed の保留）は切り替えない', async (t) => {
        silenceWarn(t);
        const storage = createSwitchStorage();
        const { library, model, history } = createLibraryParts(storage);
        await library.start();
        history.beginEdit();
        model.addShape(makeRectItem('shape-9').shape);
        assert.equal(history.commitEdit(), true);
        storage.state.failPut = true;
        assert.equal(await library.switchProject('p2'), false);
        const state = library.getState();
        assert.equal(state.openCanvasId, 'c1');
        assert.equal(state.project.id, 'p1');
        assert.equal(state.issue, 'writeFailed');
        assert.equal(state.busy, false);
        storage.state.failPut = false;
        assert.equal(await library.switchProject('p2'), true);
        assert.equal(library.getState().project.id, 'p2');
    });

    it('切り替え前の編集は元のキャンバスへ保存される', async () => {
        const storage = createSwitchStorage();
        const { library, model, history } = createLibraryParts(storage);
        await library.start();
        history.beginEdit();
        model.addShape(makeRectItem('shape-9').shape);
        assert.equal(history.commitEdit(), true);
        assert.equal(await library.switchProject('p2'), true);
        assert.notDeepEqual(storage.state.records.get('c1').document, DocumentSerializer.serialize([]));
    });

    it('開いているプロジェクト・プロジェクトでない識別子・無い識別子は何もせず false', async () => {
        const storage = createSwitchStorage();
        const library = createLibrary(storage);
        await library.start();
        for (const id of ['p1', 'c1', 'c2', 'zzz', null, undefined]) {
            assert.equal(await library.switchProject(id), false);
        }
        assert.equal(library.getState().openCanvasId, 'c1');
    });

    it('読み込み中は false', async () => {
        const library = createLibrary(createSwitchStorage());
        assert.equal(await library.switchProject('p2'), false);
    });

    it('処理中は false（直列化）で、先の切り替えは完了する', async () => {
        const library = createLibrary(createSwitchStorage());
        await library.start();
        const first = library.switchProject('p2');
        assert.equal(library.getState().busy, true);
        assert.equal(await library.switchProject('p3'), false);
        assert.equal(await first, true);
        assert.equal(library.getState().project.id, 'p2');
    });

    it('保存先を使えない（unavailable）ときは false', async (t) => {
        silenceWarn(t);
        const storage = createSwitchStorage();
        storage.open = () => Promise.reject(new Error('open failed'));
        const library = createLibrary(storage);
        await library.start();
        assert.equal(library.getState().issue, 'unavailable');
        assert.equal(await library.switchProject('p2'), false);
    });

    it('受理したら一覧の管理の知らせが消える（受理しないときは消さない）', async () => {
        const library = createLibrary(createSwitchStorage());
        await library.start();
        assert.equal(await library.renameNode('p2', 'Game A'), false);
        assert.equal(library.getState().treeNotice.kind, 'projectNameTaken');
        assert.equal(await library.switchProject('p1'), false);
        assert.equal(library.getState().treeNotice.kind, 'projectNameTaken');
        assert.equal(await library.switchProject('p2'), true);
        assert.equal(library.getState().treeNotice, null);
    });

    it('切り替えの通知は変更通知される', async () => {
        const library = createLibrary(createSwitchStorage());
        await library.start();
        let count = 0;
        library.onChange(() => {
            count += 1;
        });
        await library.switchProject('p2');
        assert.ok(count >= 2);
    });
});

describe('CanvasLibrary.createProject の切り替え前の保存', () => {
    it('保存に失敗している間（writeFailed の保留）はプロジェクトを作らず、今のキャンバスのまま', async (t) => {
        silenceWarn(t);
        const storage = createSwitchStorage();
        const { library, model, history } = createLibraryParts(storage);
        await library.start();
        history.beginEdit();
        model.addShape(makeRectItem('shape-9').shape);
        assert.equal(history.commitEdit(), true);
        storage.state.failPut = true;
        assert.equal(await library.createProject(), false);
        const state = library.getState();
        assert.equal(state.openCanvasId, 'c1');
        assert.equal(state.projects.length, 3);
        assert.equal(storage.state.tree.projects.length, 3);
        assert.equal(state.issue, 'writeFailed');
        assert.equal(state.busy, false);
    });

    it('作ったプロジェクトの値が最後に開いていたキャンバスとして覚えられ、元のプロジェクトの値は残る', async () => {
        const storage = createSwitchStorage();
        const library = createLibrary(storage);
        await library.start();
        assert.equal(await library.createProject(), true);
        const state = library.getState();
        assert.equal(state.project.name, 'プロジェクト 1');
        assert.equal(state.openCanvasName, '無題 1');
        assert.equal(await library.switchProject('p1'), true);
        assert.equal(library.getState().openCanvasId, 'c1');
    });
});

describe('CanvasLibrary の削除の後に開くキャンバス（プロジェクト単位）', () => {
    it('開いているプロジェクトを消すと、名前順の先頭のプロジェクトの最後に開いていたキャンバスを先頭に切り替わる', async () => {
        const storage = createSwitchStorage();
        const library = createLibrary(storage);
        await library.start();
        // Empty（名前順の先頭）→ Game A / Game B の順。Game B で c5 を最後に開いておく
        assert.equal(await library.switchProject('p2'), true);
        assert.equal(await library.openCanvas('c5'), true);
        assert.equal(await library.switchProject('p1'), true);
        assert.equal(await library.openCanvas('c2'), true);
        assert.equal(await library.renameNode('p2', 'A first'), true);
        // 名前順の先頭は「A first」（p2）。p1 を消すと p2 の最後に開いていた c5 が開く
        assert.equal(await library.deleteNode('p1'), true);
        assert.equal(library.getState().openCanvasId, 'c5');
        assert.equal(library.getState().project.id, 'p2');
    });

    it('開いているフォルダの中のキャンバスを消すと、別のプロジェクトの新しいキャンバスへ飛ばず同じプロジェクトに残りがなければ親に「無題 n」ができる', async () => {
        const storage = createSwitchStorage();
        const library = createLibrary(storage);
        await library.start();
        assert.equal(await library.createFolder(), true);
        const folderId = storage.state.tree.folders[0].id;
        assert.equal(await library.moveNode('c1', folderId), true);
        assert.equal(await library.moveNode('c2', folderId), true);
        assert.equal(await library.deleteNode(folderId), true);
        const state = library.getState();
        assert.equal(state.project.id, 'p1');
        assert.equal(storage.state.tree.canvasParents[state.openCanvasId], 'p1');
        assert.equal(state.openCanvasName, '無題 1');
    });
});
