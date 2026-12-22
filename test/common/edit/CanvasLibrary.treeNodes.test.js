/**
 * 責務: CanvasLibrary のプロジェクト・フォルダの操作と移動（作る・名前の変更・中身ごとの削除・移す・落とし先の照会）を、
 * 公開APIだけを通して検証する。実物のVectorModel・HistoryManager・SnapshotAdapterとメモリ上の偽の保存先を組み合わせる。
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

describe('CanvasLibrary のプロジェクト・フォルダを作る', () => {
    it('プロジェクト新規作成で「プロジェクト 1」「プロジェクト 2」が増え、作ったプロジェクトへ切り替わり「無題 1」が開く（プロジェクトの書き込みと新しいキャンバスの書き込み）', async () => {
        const { storage, library } = await startLibrary();
        const before = storage.state.commitCount;
        assert.equal(await library.createProject(), true);
        assert.equal(storage.state.commitCount, before + 2);
        assert.equal(storage.state.tree.projects.length, 3);
        assert.equal(storage.state.tree.projects[2].name, 'プロジェクト 1');
        const firstId = storage.state.tree.projects[2].id;
        assert.equal(library.getState().project.id, firstId);
        assert.equal(library.getState().openCanvasName, '無題 1');
        assert.equal(storage.state.tree.canvasParents[library.getState().openCanvasId], firstId);
        assert.equal(storage.state.records.has(library.getState().openCanvasId), true);
        assert.equal(await library.createProject(), true);
        assert.equal(storage.state.tree.projects[3].name, 'プロジェクト 2');
        assert.equal(library.getState().project.id, storage.state.tree.projects[3].id);
        assert.equal(library.getState().openCanvasName, '無題 1');
        assert.equal(library.getState().projects.length, 4);
    });

    it('プロジェクトの書き込みに失敗すると作らず、今のキャンバスのまま', async (t) => {
        silenceWarn(t);
        const { storage, library } = await startLibrary();
        storage.state.failCommit = true;
        assert.equal(await library.createProject(), false);
        assert.equal(library.getState().issue, 'writeFailed');
        assert.equal(library.getState().projects.length, 2);
        assert.equal(library.getState().openCanvasId, 'c1');
        assert.equal(storage.state.tree.projects.length, 2);
    });

    it('新しいキャンバスを書けず確認で「いいえ」なら、空のプロジェクトは残り今のキャンバスのまま切り替えない', async (t) => {
        silenceWarn(t);
        const storage = createFolderStorage();
        const library = createLibrary(storage, () => false);
        await library.start();
        const original = storage.commitTreeChange;
        let calls = 0;
        storage.commitTreeChange = (args) => {
            calls += 1;
            return calls === 1 ? original(args) : Promise.reject(new Error('commit failed'));
        };
        assert.equal(await library.createProject(), false);
        assert.equal(library.getState().openCanvasId, 'c1');
        assert.equal(library.getState().projects.length, 3);
        assert.equal(storage.state.tree.projects.length, 3);
        assert.equal(library.getState().project.id, 'p1');
        assert.equal(library.getState().canvases.length, 3);
        assert.equal(Object.keys(storage.state.tree.canvasParents).length, 3);
    });

    it('＋フォルダは開いているキャンバスの場所に「フォルダ 1」「フォルダ 2」と足され、閉じた親が開く', async () => {
        const { storage, library } = await startLibrary({ collapsed: ['p1', 'f1', 'f2'] });
        assert.equal(await library.createFolder(), true);
        const first = storage.state.tree.folders.find((folder) => folder.name === 'フォルダ 1');
        assert.equal(first.parentId, 'f2');
        assert.equal(await library.createFolder(), true);
        const second = storage.state.tree.folders.find((folder) => folder.name === 'フォルダ 2');
        assert.equal(second.parentId, 'f2');
        assert.deepEqual(storage.state.collapsed, []);
        assert.notEqual(library.getState().rows.find((row) => row.id === first.id), undefined);
    });

    it('書き込みに失敗すると writeFailed でメモリの構成は元のまま', async (t) => {
        silenceWarn(t);
        const { storage, library } = await startLibrary();
        storage.state.failCommit = true;
        assert.equal(await library.createProject(), false);
        assert.equal(await library.createFolder(), false);
        assert.equal(library.getState().issue, 'writeFailed');
        assert.equal(library.getState().projects.length, 2);
        assert.equal(library.getState().rows.filter((row) => row.kind === 'folder').length, storage.state.tree.folders.length);
        assert.equal(storage.state.tree.folders.length, 2);
    });
});

describe('CanvasLibrary のプロジェクト・フォルダの名前の変更', () => {
    it('名前を変えて1回で書く。前後の空白は除く', async () => {
        const { storage, library } = await startLibrary();
        const before = storage.state.commitCount;
        assert.equal(await library.renameNode('f1', '  Gear  '), true);
        assert.equal(storage.state.commitCount, before + 1);
        assert.equal(storage.state.tree.folders.find((folder) => folder.id === 'f1').name, 'Gear');
        assert.equal(await library.renameNode('p2', 'Game C'), true);
        assert.equal(storage.state.tree.projects.find((project) => project.id === 'p2').name, 'Game C');
    });

    it('同じプロジェクト名（大文字小文字・前後の空白を除く）は受け付けず知らせ', async () => {
        const { storage, library } = await startLibrary();
        const before = storage.state.commitCount;
        assert.equal(await library.renameNode('p2', ' game a '), false);
        assert.deepEqual(library.getState().treeNotice, { kind: 'projectNameTaken', name: 'game a' });
        assert.equal(storage.state.commitCount, before);
        assert.equal(storage.state.tree.projects.find((project) => project.id === 'p2').name, 'Game B');
    });

    it('同じ親のフォルダ名とぶつかると知らせ。別の親なら通る。自分の名前の大文字小文字違いは通る', async () => {
        const { storage, library } = await startLibrary();
        assert.equal(await library.createFolder(), true);
        assert.equal(await library.createFolder(), true);
        const [first, second] = storage.state.tree.folders.filter((folder) => folder.parentId === 'f2');
        assert.equal(await library.renameNode(first.id, 'Gear'), true);
        assert.equal(await library.renameNode(second.id, ' GEAR '), false);
        assert.deepEqual(library.getState().treeNotice, { kind: 'folderNameTaken', name: 'GEAR' });
        assert.equal(await library.renameNode(first.id, 'gear'), true);
        assert.equal(library.getState().treeNotice, null);
        // f1 は f2 の中のフォルダとは別の親なので、同じ名前でも通る
        assert.equal(await library.renameNode('f1', 'GEAR'), true);
    });

    it('空・文字列でない・今と同じ名前・キャンバスの識別子は false で書かない', async () => {
        const { storage, library } = await startLibrary();
        const before = storage.state.commitCount;
        assert.equal(await library.renameNode('f1', '   '), false);
        assert.equal(await library.renameNode('f1', null), false);
        assert.equal(await library.renameNode('f1', 'Items'), false);
        assert.equal(await library.renameNode('c1', 'x'), false);
        assert.equal(storage.state.commitCount, before);
    });

    it('書き込みの失敗で writeFailed・メモリは元のまま', async (t) => {
        silenceWarn(t);
        const { storage, library } = await startLibrary();
        storage.state.failCommit = true;
        assert.equal(await library.renameNode('f1', 'Gear'), false);
        assert.equal(library.getState().issue, 'writeFailed');
        assert.equal(library.getState().rows.find((row) => row.id === 'f1').name, 'Items');
    });
});

describe('CanvasLibrary のプロジェクト・フォルダの中身ごとの削除', () => {
    it('最後のプロジェクトは消せない', async () => {
        const { storage, library } = await startLibrary();
        assert.equal(await library.deleteNode('p2'), true);
        const before = storage.state.commitCount;
        assert.equal(await library.deleteNode('p1'), false);
        assert.equal(storage.state.commitCount, before);
        assert.equal(storage.state.tree.projects.length, 1);
    });

    it('開いていないフォルダを中身ごと消すと、記録と構成が1回で書かれ、閉じた識別子からも消える', async () => {
        const { storage, library } = await startLibrary({ collapsed: ['f1', 'f2', 'p2'] });
        assert.equal(await library.openCanvas('c2'), true);
        const before = storage.state.commitCount;
        assert.equal(await library.deleteNode('f1'), true);
        assert.equal(storage.state.commitCount, before + 1);
        assert.equal(storage.state.records.has('c1'), false);
        assert.equal(storage.state.records.has('c2'), true);
        assert.deepEqual(storage.state.tree.folders, []);
        assert.equal('c1' in storage.state.tree.canvasParents, false);
        assert.deepEqual(storage.state.collapsed, ['p2']);
        assert.deepEqual(library.getState().canvases.map((canvas) => canvas.id).sort(), ['c2', 'c3']);
        assert.equal(library.getState().openCanvasId, 'c2');
    });

    it('空のフォルダも構成を書いて消える', async () => {
        const { storage, library } = await startLibrary();
        assert.equal(await library.createFolder(), true);
        const created = storage.state.tree.folders.find((folder) => folder.name === 'フォルダ 1');
        const before = storage.state.commitCount;
        assert.equal(await library.deleteNode(created.id), true);
        assert.equal(storage.state.commitCount, before + 1);
        assert.equal(storage.state.tree.folders.some((folder) => folder.id === created.id), false);
    });

    it('開いているキャンバスを含むフォルダを消すと、同じプロジェクトの残りのうち新しいものへ切り替わる', async () => {
        const { storage, library } = await startLibrary();
        assert.equal(library.getState().openCanvasId, 'c1');
        assert.equal(await library.deleteNode('f1'), true);
        assert.equal(library.getState().openCanvasId, 'c2');
        assert.equal(storage.state.records.has('c1'), false);
        assert.equal(library.getState().issue, null);
    });

    it('開いているキャンバスを含むフォルダを消しても、別のプロジェクトの新しいキャンバスへは飛ばない', async () => {
        const storage = createFolderStorage();
        storage.state.records.set('c3', makeRecord('c3', '無題 1', 9));
        storage.state.records.delete('c2');
        delete storage.state.tree.canvasParents.c2;
        const library = createLibrary(storage);
        await library.start();
        assert.equal(library.getState().openCanvasId, 'c3');
        assert.equal(await library.openCanvas('c1'), true);
        assert.equal(await library.deleteNode('f1'), true);
        const openId = library.getState().openCanvasId;
        assert.notEqual(openId, 'c3');
        assert.equal(storage.state.tree.canvasParents[openId], 'p1');
        assert.equal(library.getState().project.id, 'p1');
    });

    it('開いているキャンバスを含むプロジェクトを消すと、名前順の先頭のプロジェクトの最後に開いていたキャンバスへ切り替わる', async () => {
        const { storage, library } = await startLibrary();
        assert.equal(await library.openCanvas('c3'), true);
        assert.equal(await library.deleteNode('p2'), true);
        assert.equal(library.getState().openCanvasId, 'c1');
        assert.equal(library.getState().project.id, 'p1');
        assert.equal(storage.state.records.has('c3'), false);
        assert.deepEqual(storage.state.tree.projects, [{ id: 'p1', name: 'Game A' }]);
    });

    it('プロジェクトを消した先では、そのプロジェクトの最後に開いていたキャンバスが先頭になる', async () => {
        const { library } = await startLibrary();
        assert.equal(await library.openCanvas('c2'), true);
        assert.equal(await library.openCanvas('c3'), true);
        assert.equal(await library.deleteNode('p2'), true);
        assert.equal(library.getState().openCanvasId, 'c2');
    });

    it('何も残らなければ、プロジェクトを消したときは一番目のプロジェクトに新しい空のキャンバスを作る', async () => {
        const storage = createFakeStorage({
            records: [makeRecord('c1', 'hero', 3)],
            tree: {
                projects: [{ id: 'p1', name: 'Game A' }, { id: 'p2', name: 'Game B' }],
                folders: [],
                canvasParents: { c1: 'p1' }
            }
        });
        const library = createLibrary(storage);
        await library.start();
        assert.equal(await library.deleteNode('p1'), true);
        const openId = library.getState().openCanvasId;
        assert.notEqual(openId, 'c1');
        assert.equal(storage.state.tree.canvasParents[openId], 'p2');
        assert.equal(library.getState().openCanvasName, '無題 1');
        assert.equal(storage.state.records.has('c1'), false);
    });

    it('何も残らなければ、フォルダを消したときはそのフォルダの親に新しい空のキャンバスを作る', async () => {
        const storage = createFakeStorage({
            records: [makeRecord('c1', 'hero', 3)],
            tree: {
                projects: [{ id: 'p1', name: 'Game A' }],
                folders: [{ id: 'f1', name: 'Items', parentId: 'p1' }],
                canvasParents: { c1: 'f1' }
            }
        });
        const library = createLibrary(storage);
        await library.start();
        assert.equal(await library.deleteNode('f1'), true);
        const openId = library.getState().openCanvasId;
        assert.notEqual(openId, 'c1');
        assert.equal(storage.state.tree.canvasParents[openId], 'p1');
        assert.equal(storage.state.records.has('c1'), false);
    });

    it('書き込みの失敗で writeFailed・メモリは元のまま', async (t) => {
        silenceWarn(t);
        const { storage, library } = await startLibrary();
        assert.equal(await library.openCanvas('c2'), true);
        storage.state.failCommit = true;
        assert.equal(await library.deleteNode('f1'), false);
        assert.equal(library.getState().issue, 'writeFailed');
        assert.equal(library.getState().canvases.length, 3);
        assert.equal(library.getState().rows.some((row) => row.id === 'f1'), true);
        assert.equal(storage.state.records.has('c1'), true);
    });

    it('開いているキャンバスを含む削除の失敗で開いたまま・自動保存が予約し直される', async (t) => {
        silenceWarn(t);
        const { storage, library } = await startLibrary();
        storage.state.failCommit = true;
        assert.equal(await library.deleteNode('f1'), false);
        assert.equal(library.getState().openCanvasId, 'c1');
        assert.equal(library.getState().issue, 'writeFailed');
        storage.state.failCommit = false;
        const putsBefore = storage.state.putCount;
        assert.equal(await library.flushPendingSave(), true);
        assert.equal(storage.state.putCount, putsBefore + 1);
        assert.equal(storage.state.records.get('c1').name, 'hero');
    });
});

describe('CanvasLibrary の移動', () => {
    it('フォルダの中へ・プロジェクトの直下へ移せる。1回で書き、最終更新日時は変わらない', async () => {
        const { storage, library } = await startLibrary();
        const before = storage.state.commitCount;
        assert.equal(await library.moveNode('c2', 'f1'), true);
        assert.equal(storage.state.tree.canvasParents.c2, 'f1');
        assert.equal(await library.moveNode('c1', 'p1'), true);
        assert.equal(storage.state.tree.canvasParents.c1, 'p1');
        assert.equal(storage.state.commitCount, before + 2);
        const updated = Object.fromEntries(library.getState().canvases.map((canvas) => [canvas.id, canvas.updatedAt]));
        assert.deepEqual(updated, { c1: 3, c2: 2, c3: 1 });
    });

    it('閉じたフォルダへ移すと、そのフォルダと上の入れ物が開く', async () => {
        const { storage, library } = await startLibrary({ collapsed: ['p1', 'f1', 'f2'] });
        assert.equal(await library.moveNode('c2', 'f2'), true);
        const collapsedIds = library.getState().rows.filter((row) => row.collapsed).map((row) => row.id);
        assert.deepEqual(collapsedIds, []);
        assert.deepEqual(storage.state.collapsed, []);
    });

    it('別のプロジェクトへは移せない（フォルダもキャンバスも false・書かず・知らせも立たない）', async () => {
        const { storage, library } = await startLibrary();
        assert.equal(await library.renameCanvas('c3', 'HERO'), true);
        const before = storage.state.commitCount;
        assert.equal(library.resolveDropParent('f1', 'p2'), null);
        assert.equal(await library.moveNode('f1', 'p2'), false);
        assert.equal(await library.moveNode('c1', 'p2'), false);
        assert.equal(storage.state.commitCount, before);
        assert.equal(storage.state.tree.folders.find((folder) => folder.id === 'f1').parentId, 'p1');
        assert.equal(storage.state.tree.canvasParents.c1, 'f2');
        assert.equal(library.getState().treeNotice, null);
    });

    it('移し先に同じ名前のフォルダがあると移らず知らせ', async () => {
        const { storage, library } = await startLibrary();
        assert.equal(await library.renameNode('f2', 'Items'), true);
        const before = storage.state.commitCount;
        assert.equal(await library.moveNode('f2', 'p1'), false);
        assert.deepEqual(library.getState().treeNotice, { kind: 'moveFolderNameTaken', name: 'Items' });
        assert.equal(storage.state.commitCount, before);
    });

    it('自分の中・自分自身・今の親・キャンバスの識別子・プロジェクトは false で書かない', async () => {
        const { storage, library } = await startLibrary();
        const before = storage.state.commitCount;
        assert.equal(await library.moveNode('f1', 'f2'), false);
        assert.equal(await library.moveNode('f1', 'f1'), false);
        assert.equal(await library.moveNode('f1', 'p1'), false);
        assert.equal(await library.moveNode('c2', 'c1'), false);
        assert.equal(await library.moveNode('p2', 'p1'), false);
        assert.equal(storage.state.commitCount, before);
        assert.equal(library.getState().treeNotice, null);
    });

    it('開いているキャンバスを移しても開いたまま', async () => {
        const { storage, library } = await startLibrary();
        assert.equal(await library.moveNode('c1', 'f1'), true);
        assert.equal(library.getState().openCanvasId, 'c1');
        assert.equal(storage.state.tree.canvasParents.c1, 'f1');
    });

    it('書き込みの失敗で writeFailed・メモリは元のまま', async (t) => {
        silenceWarn(t);
        const { storage, library } = await startLibrary();
        storage.state.failCommit = true;
        assert.equal(await library.moveNode('c2', 'f1'), false);
        assert.equal(library.getState().issue, 'writeFailed');
        assert.equal(library.getState().rows.find((row) => row.id === 'c2').ancestorIds[0], 'p1');
    });

    it('落とし先の照会は状態を変えない', async () => {
        const { storage, library } = await startLibrary();
        const before = storage.state.commitCount;
        assert.equal(library.resolveDropParent('c2', 'f1'), 'f1');
        assert.equal(library.resolveDropParent('c2', 'c1'), 'f2');
        assert.equal(library.resolveDropParent('c2', 'p1'), null);
        assert.equal(library.resolveDropParent('f1', 'f2'), null);
        assert.equal(storage.state.commitCount, before);
    });
});

describe('CanvasLibrary のプロジェクト・フォルダの操作の受理条件', () => {
    it('読み込み中は受け付けない', async () => {
        const library = createLibrary(createFolderStorage());
        assert.equal(await library.createProject(), false);
        assert.equal(await library.createFolder(), false);
        assert.equal(await library.renameNode('f1', 'x'), false);
        assert.equal(await library.deleteNode('f1'), false);
        assert.equal(await library.moveNode('c2', 'f1'), false);
    });

    it('保存先が使えない（unavailable）と受け付けない', async (t) => {
        silenceWarn(t);
        const storage = createFolderStorage();
        storage.getAllRecords = () => Promise.reject(new Error('unavailable'));
        const library = createLibrary(storage);
        await library.start();
        assert.equal(library.getState().issue, 'unavailable');
        const projectId = library.getState().rows[0].id;
        assert.equal(await library.createProject(), false);
        assert.equal(await library.createFolder(), false);
        assert.equal(await library.renameNode(projectId, 'x'), false);
        assert.equal(await library.deleteNode(projectId), false);
        assert.equal(storage.state.commitCount, 0);
    });

    it('処理中は受け付けない', async () => {
        const { storage, library } = await startLibrary();
        let release;
        const original = storage.commitTreeChange;
        storage.commitTreeChange = (args) => new Promise((resolve) => {
            release = () => resolve(original(args));
        });
        const creating = library.createProject();
        assert.equal(library.getState().busy, true);
        assert.equal(await library.createFolder(), false);
        assert.equal(await library.renameNode('f1', 'x'), false);
        assert.equal(await library.deleteNode('f1'), false);
        assert.equal(await library.moveNode('c2', 'f1'), false);
        assert.equal(await library.createProject(), false);
        while (release === undefined) {
            await Promise.resolve();
        }
        storage.commitTreeChange = original;
        release();
        assert.equal(await creating, true);
        assert.equal(library.getState().busy, false);
    });
});
