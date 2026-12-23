/**
 * 責務：SoundImporter の手順（受理・処理中の貸し借り・1件ずつの読み書き・報告と数）を、公開APIだけを通して検証する。
 * 偽の一覧の持ち主・処理中の貸し出し・読み取りを使う。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SoundImporter } from '../../../js/sound/edit/SoundImporter.js';
import { SoundLibrary } from '../../../js/sound/edit/SoundLibrary.js';

/**
 * console.warn を、そのテストの終了時に自動で元へ戻るモックへ置き換えて抑止する。
 * @param {import('node:test').TestContext} t - テストコンテキスト
 * @returns {object} console.warn のモック
 */
function silenceWarn(t) {
    /**
     * 何もしない。
     * @returns {void}
     */
    const noop = () => {};
    return t.mock.method(console, 'warn', noop);
}

/**
 * 偽のファイルを作る。
 * @param {string} name - ファイル名
 * @param {string} [status='ok'] - 読み取りの結果（`ok`・`empty`・`failed`・`throw`）
 * @returns {{ name: string, status: string }}
 */
function file(name, status = 'ok') {
    return { name, status };
}

/**
 * 偽の依存一式と `SoundImporter` を作る。呼び出しは `log` に順に残す。
 * @param {Object} [options] - 振る舞いの指定
 * @param {boolean} [options.canImport=true] - `canImport()` の答え
 * @param {boolean} [options.accept=true] - 処理中を貸すか
 * @param {Object<string, string>} [options.results] - 名前 → `putSound` の結果（`added`・`replaced`・`failed`・`throw`）
 * @param {Object} [options.library] - 偽の代わりに使う一覧の持ち主
 * @returns {{ importer: SoundImporter, log: string[], reports: object[], finished: object[], state: { busy: boolean, exclusiveCalls: number } }}
 */
function setup({ canImport = true, accept = true, results = {}, library = null } = {}) {
    const log = [];
    const reports = [];
    const finished = [];
    const state = { busy: false, exclusiveCalls: 0 };
    const fakeLibrary = {
        /**
         * 受理の答え。
         * @returns {boolean}
         */
        canImport: () => canImport,
        /**
         * 指定の結果を返す偽の書き込み。
         * @param {{ name: string }} sound - 音
         * @returns {Promise<{result: string, id: (string|null)}>}
         */
        putSound: async ({ name }) => {
            log.push(`put-start ${name}`);
            await new Promise(setImmediate);
            log.push(`put-end ${name}`);
            const result = results[name] ?? 'added';
            if (result === 'throw') throw new Error('put');
            return { result, id: result === 'failed' ? null : `id-${name}` };
        },
        /**
         * 呼ばれた内容と、そのときの処理中を残す。
         * @param {Object} result - 読み込みの結果
         * @returns {void}
         */
        finishImport: (result) => { finished.push({ ...result, busy: state.busy }); }
    };
    const importer = new SoundImporter({
        soundLibrary: library ?? fakeLibrary,
        /**
         * 偽の処理中の貸し出し。
         * @param {() => Promise<*>} task - 手順
         * @returns {Promise<{accepted: boolean, value: *}>}
         */
        runExclusiveTask: async (task) => {
            state.exclusiveCalls += 1;
            if (!accept) return { accepted: false, value: undefined };
            state.busy = true;
            try {
                return { accepted: true, value: await task() };
            } finally {
                state.busy = false;
            }
        },
        /**
         * 落とした偽のフォルダをそのまま読んだ結果にする。`broken` なら例外。
         * @param {object} folder - 落としたフォルダ
         * @returns {Promise<object>}
         */
        readDroppedFolder: async (folder) => {
            log.push(`folder ${folder.name}`);
            if (folder.broken) throw new Error('folder');
            return { name: folder.name, folders: [], files: folder.files.map((f) => ({ name: f.name, file: f })), incomplete: false };
        },
        /**
         * 偽のファイルの指定どおりの読み取り。
         * @param {{ name: string, status: string }} target - 偽のファイル
         * @returns {Promise<object>}
         */
        readSoundContent: async (target) => {
            log.push(`read ${target.name}`);
            if (target.status === 'throw') throw new Error('read');
            return target.status === 'ok' ? { status: 'ok', content: `content-${target.name}` } : { status: target.status };
        },
        /**
         * 偽のファイルの名前。
         * @param {{ name: string }} target - 偽のファイル
         * @returns {string}
         */
        getFileName: (target) => target.name,
        /**
         * 出した小窓の中身と、そのときの処理中を残す。
         * @param {object} report - 報告
         * @returns {Promise<void>}
         */
        showReport: async (report) => { reports.push({ report, busy: state.busy }); }
    });
    return { importer, log, reports, finished, state };
}

describe('SoundImporter', () => {
    it('1件ずつ、次を読む前に書き終える', async () => {
        const { importer, log, reports } = setup();
        await importer.importFiles([file('b.wav'), file('a.wav')]);
        assert.deepEqual(log, [
            'read a.wav', 'put-start a.wav', 'put-end a.wav',
            'read b.wav', 'put-start b.wav', 'put-end b.wav'
        ]);
        assert.equal(reports.length, 0);
    });

    it('書けた識別子と差し替えの数を、処理中の間に渡す', async () => {
        const { importer, finished } = setup({ results: { 'b.wav': 'replaced', 'c.wav': 'replaced' } });
        await importer.importFiles([file('a.wav'), file('b.wav'), file('c.wav')]);
        assert.deepEqual(finished, [{ importedIds: ['id-a.wav', 'id-b.wav', 'id-c.wav'], replacedCount: 2, busy: true }]);
    });

    it('空・読み取りの失敗・保存の失敗が混ざっても残りを読み、処理中を返した後に小窓を出す', async (t) => {
        silenceWarn(t);
        const { importer, reports, finished } = setup({ results: { 'd.wav': 'failed', 'e.wav': 'throw' } });
        await importer.importFiles([
            file('a.wav', 'empty'), file('b.wav', 'failed'), file('c.wav', 'throw'),
            file('d.wav'), file('e.wav'), file('f.wav'), file('g.txt')
        ]);
        assert.deepEqual(finished[0].importedIds, ['id-f.wav']);
        assert.equal(reports.length, 1);
        assert.equal(reports[0].busy, false);
        assert.deepEqual(reports[0].report.soundUnreadable, ['a.wav', 'b.wav', 'c.wav']);
        assert.deepEqual(reports[0].report.soundSaveFailed, ['d.wav', 'e.wav']);
        assert.deepEqual(reports[0].report.soundNotAudio, ['g.txt']);
    });

    it('落とした物はフォルダを読んでから読み込み、読めないフォルダは報告する', async (t) => {
        silenceWarn(t);
        const { importer, reports, finished } = setup();
        await importer.importDrop({
            files: [],
            folders: [{ name: 'se', files: [file('a.wav')] }, { name: 'bad', broken: true }]
        });
        assert.deepEqual(finished[0].importedIds, ['id-a.wav']);
        assert.deepEqual(reports[0].report.soundUnreadable, ['bad/']);
    });

    it('canImport が偽なら、処理中を借りず何も読まない', async () => {
        const { importer, log, state, finished } = setup({ canImport: false });
        await importer.importDrop({ files: [file('a.wav')], folders: [{ name: 'se', files: [] }] });
        assert.equal(state.exclusiveCalls, 0);
        assert.deepEqual(log, []);
        assert.equal(finished.length, 0);
    });

    it('処理中を貸してもらえないときは何も読まない', async () => {
        const { importer, log, reports, finished } = setup({ accept: false });
        await importer.importDrop({ files: [file('a.wav')], folders: [{ name: 'se', files: [] }] });
        assert.deepEqual(log, []);
        assert.equal(finished.length, 0);
        assert.equal(reports.length, 0);
    });

    it('保存先が使えないときは、全部が soundSaveFailed になる', async (t) => {
        silenceWarn(t);
        /**
         * 失敗する保存先の口。
         * @returns {Promise<void>}
         */
        const fail = async () => { throw new Error('unavailable'); };
        const library = new SoundLibrary({
            storage: { open: fail, getAllSummaries: fail, putSound: fail, getSoundWithContent: fail, deleteSounds: fail },
            runExclusiveTask: fail,
            switchProject: fail
        });
        await library.start();
        library.handleFileStateChange({
            loading: false, busy: false, canManage: true,
            projects: [{ id: 'p1', name: 'Game' }], project: { id: 'p1', name: 'Game' }
        });
        const { importer, reports } = setup({ library });
        await importer.importFiles([file('a.wav'), file('b.wav')]);
        assert.deepEqual(reports[0].report.soundSaveFailed, ['a.wav', 'b.wav']);
        assert.deepEqual(library.getState().sounds, []);
    });

    it('途中で例外が起きても reject せず、処理中が返る', async (t) => {
        silenceWarn(t);
        const { importer, state, finished } = setup();
        await importer.importDrop({ files: [null], folders: [] });
        assert.equal(state.exclusiveCalls, 1);
        assert.equal(state.busy, false);
        assert.deepEqual(finished, [{ importedIds: [], replacedCount: 0, busy: true }]);
    });
});
