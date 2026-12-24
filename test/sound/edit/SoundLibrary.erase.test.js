/**
 * 責務：SoundLibrary のプロジェクトの削除（deleteNodeWithSounds・数）と、保存データの消去の開始・失敗の戻しを、公開APIだけを通して検証する。
 * メモリ上の偽の保存先を使う。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SoundLibrary } from '../../../js/sound/edit/SoundLibrary.js';

const PROJECTS = [{ id: 'p1', name: 'Game A' }, { id: 'p2', name: 'Game B' }];

/**
 * console.warn を、そのテストの終了時に自動で元へ戻るモックへ置き換えて抑止する。
 * @param {import('node:test').TestContext} t - テストコンテキスト
 * @returns {object} console.warn のモック
 */
function silenceWarn(t) {
    return t.mock.method(console, 'warn', () => {});
}

/**
 * `canvasFileOperations.getState()` の形の状態を作る。
 * @param {string} [projectId='p1'] - 開いているプロジェクト
 * @param {object} [override] - 上書きする値
 * @returns {object}
 */
function fs(projectId = 'p1', override = {}) {
    const project = PROJECTS.find((candidate) => candidate.id === projectId);
    return { loading: false, busy: false, canManage: true, projects: PROJECTS, project, ...override };
}

/**
 * p1 に1件、p2 に2件の音がある、起動済みの一覧を作る。
 * @returns {Promise<{library: SoundLibrary, state: object}>} `state` は保存先と知らせの口の失敗の指定と、削除・知らせの口の呼び出し
 */
async function setup() {
    const state = { failDelete: false, failReport: false, deleteCalls: [], reportCount: 0 };
    const summaries = [['a', 'p1'], ['b', 'p2'], ['c', 'p2']]
        .map(([id, projectId]) => ({ id, projectId, name: `${id}.wav`, kind: 'wav', revision: 1 }));
    const library = new SoundLibrary({
        storage: {
            open: async () => {},
            getAllSummaries: async () => summaries,
            putSound: async () => {},
            getSoundWithContent: async () => null,
            deleteSounds: async (ids) => {
                state.deleteCalls.push([...ids]);
                if (state.failDelete) throw new Error('delete');
            }
        },
        runExclusiveTask: async (task) => ({ accepted: true, value: await task() }),
        switchProject: async () => true,
        reportProjectSoundsDeleteFailed: () => {
            state.reportCount += 1;
            if (state.failReport) throw new Error('report');
        }
    });
    library.handleFileStateChange(fs());
    await library.start();
    return { library, state };
}

describe('SoundLibrary プロジェクトの削除', () => {
    it('削除が成功したら中の音の記録を消す。待つ間は数が null で一覧から隠れる', async () => {
        const { library, state } = await setup();
        assert.equal(library.countProjectSounds('p2'), 2);
        const deleted = await library.deleteNodeWithSounds('p2', async () => {
            assert.equal(library.countProjectSounds('p2'), null);
            library.handleFileStateChange(fs('p1'));
            assert.equal(library.getState().sounds.length, 1);
            return true;
        });
        assert.equal(deleted, true);
        assert.deepEqual(state.deleteCalls, [['b', 'c']]);
        assert.equal(state.reportCount, 0);
        assert.equal(library.countProjectSounds('p2'), 0);
        assert.equal(library.countProjectSounds('p1'), 1);
    });

    it('deleteNode が偽・例外なら何も消さない', async (t) => {
        silenceWarn(t);
        const { library, state } = await setup();
        assert.equal(await library.deleteNodeWithSounds('p2', async () => false), false);
        assert.equal(await library.deleteNodeWithSounds('p2', async () => { throw new Error('x'); }), false);
        assert.deepEqual(state.deleteCalls, []);
        assert.equal(state.reportCount, 0);
        assert.equal(library.countProjectSounds('p2'), 2);
    });

    it('記録を消せなければ一覧に戻して知らせる', async (t) => {
        silenceWarn(t);
        const { library, state } = await setup();
        state.failDelete = true;
        assert.equal(await library.deleteNodeWithSounds('p2', async () => true), true);
        assert.equal(library.countProjectSounds('p2'), 2);
        assert.deepEqual(library.getState().notice, { kind: 'projectSoundsDeleteFailed' });
        assert.equal(state.reportCount, 1);
    });

    it('知らせの口が例外を投げても true を返し、処理中が解ける', async (t) => {
        silenceWarn(t);
        const { library, state } = await setup();
        state.failDelete = true;
        state.failReport = true;
        assert.equal(await library.deleteNodeWithSounds('p2', async () => true), true);
        assert.equal(state.reportCount, 1);
        assert.equal(library.getState().busy, false);
        assert.deepEqual(library.getState().notice, { kind: 'projectSoundsDeleteFailed' });
    });

    it('フォルダは deleteNode をそのまま呼ぶ', async () => {
        const { library, state } = await setup();
        assert.equal(await library.deleteNodeWithSounds('folder', async (id) => id === 'folder'), true);
        assert.deepEqual(state.deleteCalls, []);
        assert.equal(state.reportCount, 0);
    });

    it('読み込み中・処理中は数が null で、deleteNode を呼ばない', async () => {
        const { library } = await setup();
        for (const override of [{ busy: true }, { loading: true }]) {
            library.handleFileStateChange(fs('p1', override));
            assert.equal(library.countProjectSounds('p2'), null);
            assert.equal(await library.deleteNodeWithSounds('p2', async () => assert.fail('呼ばない')), false);
        }
    });
});

describe('SoundLibrary 保存データの消去', () => {
    it('beginErase は処理中にし、選択と知らせを外す', async () => {
        const { library } = await setup();
        library.finishImport({ importedIds: ['a'], replacedCount: 0 });
        assert.equal(library.getState().selectedId, 'a');
        library.beginErase();
        const erasing = library.getState();
        assert.equal(erasing.busy, true);
        assert.equal(erasing.selectedId, null);
        assert.equal(erasing.notice, null);
        assert.equal(library.canImport(), false);
    });

    it('failErase は処理中を解いて unavailable にし、知らせは次の操作で消える', async () => {
        const { library } = await setup();
        library.beginErase();
        library.failErase();
        const failed = library.getState();
        assert.equal(failed.busy, false);
        assert.equal(failed.issue, 'unavailable');
        assert.deepEqual(failed.notice, { kind: 'savedDataEraseFailed' });
        assert.equal(library.canImport(), true);
        await library.switchProject('p2');
        assert.equal(library.getState().notice, null);
    });

    it('erasing は beginErase で真になり、failErase で戻る。一覧は残る', async () => {
        const { library } = await setup();
        assert.equal(library.getState().erasing, false);
        library.beginErase();
        assert.equal(library.getState().erasing, true);
        assert.equal(library.getState().sounds.length, 1);
        library.failErase();
        assert.equal(library.getState().erasing, false);
    });

    it('消去中でなければ failErase は何もしない', async () => {
        const { library } = await setup();
        library.failErase();
        assert.equal(library.getState().issue, null);
        assert.equal(library.getState().notice, null);
    });
});
