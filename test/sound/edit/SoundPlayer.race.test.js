/**
 * 責務：SoundPlayer の待ちの間の追い越し・取りやめ・一覧の変化を、公開APIだけを通して検証する。
 * エンジン・中身の読み取り・一覧の状態は偽物を注入し、読み取りは解決の順を操作する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SoundPlayer } from '../../../js/sound/edit/SoundPlayer.js';
import { SoundLoader } from '../../../js/sound/edit/SoundLoader.js';

/**
 * 積まれた非同期の処理を進める。
 * @returns {Promise<void>}
 */
function flush() {
    return new Promise((resolve) => setImmediate(resolve));
}

/** [止] の呼び出し */
const STOP = ['stopOnce', 'stopLoop'];

/**
 * 偽の依存を持つ player を作る。読み取りは、呼び出し側が `reads` を解決するまで終わらない。
 * @param {object} [options]
 * @param {boolean} [options.holdLoad] - エンジンの `load` も、呼び出し側が `loads` を解決するまで終わらせない
 * @returns {object} `player`・`calls`・一覧の状態 `state`・調べた結果 `inspections`・保留の読み取り `reads`・保留のロード `loads`
 */
function setup({ holdLoad = false } = {}) {
    const calls = [];
    const reads = [];
    const loads = [];
    const sounds = ['a', 'b'].map((id) => ({ id, name: id, kind: 'mp3', revision: 1 }));
    sounds.push({ id: 'u', name: 'u', kind: 'chip', revision: 1 });
    const state = { loading: false, busy: false, erasing: false, sounds, selectedSound: sounds[0] };
    const inspections = {};
    const engine = {
        load: async (name, source) => {
            calls.push(`load:${source}`);
            if (holdLoad) {
                await new Promise((resolve) => loads.push(resolve));
            }
        },
        playOnce: () => calls.push('playOnce'),
        stopOnce: () => calls.push('stopOnce'),
        playLoop: (name, options) => calls.push(`playLoop:${JSON.stringify(options)}`),
        stopLoop: () => calls.push('stopLoop')
    };
    const loader = new SoundLoader({
        engine,
        readContent: () => new Promise((resolve) => reads.push(resolve)),
        waitForPaint: async () => {},
        createObjectUrl: (content) => content,
        revokeObjectUrl: () => {}
    });
    const player = new SoundPlayer({
        engine,
        loader,
        getState: () => state,
        getInspection: (item) => inspections[item.id] ?? null,
        requestInspection: () => {}
    });
    return { player, calls, state, inspections, reads, loads };
}

/**
 * 読み取りの結果。
 * @param {string} content - 中身
 * @param {number} [revision] - 中身の `revision`
 * @returns {{revision: number, kind: string, content: string}}
 */
function found(content, revision = 1) {
    return { revision, kind: 'mp3', content };
}

describe('SoundPlayer の追い越しと取りやめ', () => {
    it('後に押した音だけが鳴る', async () => {
        const { player, calls, reads } = setup();
        player.activate('a');
        player.activate('b');
        reads[1](found('b'));
        await flush();
        reads[0](found('a'));
        await flush();
        assert.deepEqual(calls, [...STOP, ...STOP, 'load:b', 'playOnce']);
        assert.equal(player.getState().isLoading, false);
    });

    it('止める・組が消える・消去中で要求を捨てると、読み終わっても鳴らさない', async () => {
        const cancels = [
            ({ player }) => player.stopAll(),
            ({ player, state }) => {
                state.sounds = state.sounds.slice(1);
                player.handleLibraryChange();
            },
            ({ player, state }) => {
                state.erasing = true;
                player.handleLibraryChange();
            }
        ];
        for (const cancel of cancels) {
            const env = setup();
            env.player.playOnce();
            cancel(env);
            assert.equal(env.player.getState().isLoading, false);
            env.calls.length = 0;
            env.reads[0](found('a'));
            await flush();
            assert.deepEqual(env.calls, []);
        }
    });

    it('中身が無ければ読み出せなかった音を控え、次の操作と一覧から消えたときに消す', async () => {
        const clears = [
            ({ player }) => player.stopAll(),
            ({ player }) => player.activate('b'),
            ({ player }) => player.activate('u'),
            ({ player, state }) => {
                state.sounds = state.sounds.slice(1);
                player.handleLibraryChange();
            }
        ];
        for (const clear of clears) {
            const env = setup();
            env.player.playOnce();
            env.reads[0](null);
            await flush();
            assert.deepEqual(env.player.getState().unreadableSound, { id: 'a', revision: 1 });
            assert.equal(env.player.getState().isLoading, false);
            clear(env);
            assert.equal(env.player.getState().unreadableSound, null);
        }
    });

    it('取りやめた後に中身が無いと分かっても控えない', async () => {
        const { player, reads } = setup();
        player.playOnce();
        player.stopAll();
        reads[0](null);
        await flush();
        assert.equal(player.getState().unreadableSound, null);
    });

    it('今の要求に dropped が返ったら、鳴らさずに要求を終える', async () => {
        const { player, calls, reads } = setup();
        let notified = 0;
        player.onChange(() => notified++);
        player.playOnce();
        reads[0](found('a', 2));
        await flush();
        assert.deepEqual(calls, STOP);
        assert.equal(notified, 2);
        assert.equal(player.getState().isLoading, false);
        assert.equal(player.getState().unreadableSound, null);
    });

    it('追い越された要求の dropped では、今の要求が残る', async () => {
        const { player, reads } = setup();
        player.activate('a');
        player.activate('b');
        reads[0](found('a', 2));
        await flush();
        assert.equal(player.getState().isLoading, true);
    });

    it('待っている音の結果が outdated なら要求を終え、鳴っている音はそのまま', async () => {
        const { player, calls, reads, inspections } = setup();
        player.toggleLoop();
        reads[0](found('a'));
        await flush();
        calls.length = 0;
        player.activate('u');
        inspections.u = { status: 'outdated' };
        player.handleInspectionChange();
        assert.deepEqual(calls, []);
        assert.equal(player.getState().isLoading, false);
        assert.deepEqual(player.getState().loopingSound, { id: 'a', revision: 1 });
    });
});

describe('SoundPlayer の読込中の操作', () => {
    /** 読込中に押すボタン。`first` は待っている要求の鳴らし方、`played` は後の鳴らし方の呼び出し */
    const BUTTONS = [
        ['1回鳴らす', (player) => player.toggleLoop(), (player) => player.playOnce(), 'playOnce'],
        ['ループで流す', (player) => player.playOnce(), (player) => player.toggleLoop(), 'playLoop:{}'],
        ['つなぎ目を聞く', (player) => player.playOnce(), (player) => player.playSeam(),
            'playLoop:{"beforeLoopEndMs":3000}']
    ];

    for (const [name, first, operate, played] of BUTTONS) {
        it(`${name}：前の要求を捨てて止め、後の鳴らし方だけが鳴る`, async () => {
            for (const id of ['a', 'b']) {
                const { player, calls, state, reads } = setup();
                first(player);
                state.selectedSound = state.sounds.find((sound) => sound.id === id);
                operate(player);
                assert.deepEqual(calls, [...STOP, ...STOP], id);
                reads[0](found('a'));
                await flush();
                reads[1](found(id));
                await flush();
                assert.deepEqual(calls, [...STOP, ...STOP, `load:${id}`, played], id);
                assert.equal(player.getState().isLoading, false, id);
            }
        });

        it(`${name}：同じ音のロードがエンジンで始まっていれば、その終わりを待って鳴らす`, async () => {
            const { player, calls, reads, loads } = setup({ holdLoad: true });
            first(player);
            reads[0](found('a'));
            await flush();
            operate(player);
            await flush();
            assert.deepEqual(calls, [...STOP, 'load:a', ...STOP]);
            loads[0]();
            await flush();
            assert.deepEqual(calls, [...STOP, 'load:a', ...STOP, played]);
            assert.equal(reads.length, 1);
        });
    }

    it('調べていない音の `Space` は前の要求を捨てて調べ中になり、前のロードが終わっても鳴らさない', async () => {
        const { player, calls, inspections, reads } = setup();
        player.playOnce();
        calls.length = 0;
        player.activate('u');
        reads[0](found('a'));
        await flush();
        assert.deepEqual(calls, []);
        assert.equal(player.getState().isLoading, true);
        inspections.u = { status: 'ok', chipKind: 'song' };
        player.handleInspectionChange();
        assert.deepEqual(calls, STOP);
    });

    it('誤りのある音の `Space` は何も呼ばず、待っている要求が残る', async () => {
        const { player, calls, inspections, reads } = setup();
        inspections.u = { status: 'error', reason: '誤り' };
        player.playOnce();
        calls.length = 0;
        player.activate('u');
        assert.deepEqual(calls, []);
        assert.equal(player.getState().isLoading, true);
        reads[0](found('a'));
        await flush();
        assert.deepEqual(calls, ['load:a', 'playOnce']);
    });
});

describe('SoundPlayer の一覧の変化', () => {
    it('鳴らした音の組が消えたら止め、残っていれば何もしない', async () => {
        for (const operate of [(player) => player.playOnce(), (player) => player.toggleLoop()]) {
            const { player, calls, state, reads } = setup();
            operate(player);
            reads[0](found('a'));
            await flush();
            calls.length = 0;
            state.selectedSound = state.sounds[1];
            player.handleLibraryChange();
            assert.deepEqual(calls, []);
            state.sounds = [{ ...state.sounds[0], revision: 2 }];
            player.handleLibraryChange();
            assert.deepEqual(calls, STOP);
            assert.equal(player.getState().loopingSound, null);
        }
    });

    it('調べを待つ音が消えたら要求だけを捨て、鳴っている音は残す', async () => {
        const { player, calls, state, reads } = setup();
        player.toggleLoop();
        reads[0](found('a'));
        await flush();
        calls.length = 0;
        player.activate('u');
        state.sounds = state.sounds.slice(0, 2);
        player.handleLibraryChange();
        assert.deepEqual(calls, []);
        assert.equal(player.getState().isLoading, false);
        assert.notEqual(player.getState().loopingSound, null);
    });

    it('全消去中は何も鳴らしていなくても止め、状態が変わらなければ通知しない', () => {
        const { player, calls, state } = setup();
        let notified = 0;
        player.onChange(() => notified++);
        player.handleLibraryChange();
        assert.deepEqual(calls, []);
        state.erasing = true;
        player.handleLibraryChange();
        assert.deepEqual(calls, STOP);
        assert.equal(notified, 0);
    });

    it('処理中になる前に受けた要求は続ける', async () => {
        const { player, calls, state, reads } = setup();
        player.playOnce();
        state.busy = true;
        player.handleLibraryChange();
        reads[0](found('a'));
        await flush();
        assert.deepEqual(calls, [...STOP, 'load:a', 'playOnce']);
    });
});
