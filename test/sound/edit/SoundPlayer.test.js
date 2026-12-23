/**
 * 責務：SoundPlayer の操作ごと・状態ごとのエンジンの呼び出しの並びを、公開APIだけを通して検証する。
 * エンジン・中身の読み取り・描画の待ち・URL・一覧の状態・調べた結果は偽物を注入し、ロードは本物の SoundLoader を使う。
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

/** [1回]・[頭]・[3秒] の呼び出し */
const ONCE = 'playOnce:sound';
const HEAD = 'playLoop:sound:{}';
const SEAM = 'playLoop:sound:{"beforeLoopEndMs":3000}';

/**
 * [読] の呼び出し。
 * @param {string} id - 音の識別子（値に現れる）
 * @returns {string[]}
 */
function read(id) {
    return [`read:${id}`, `load:${id}`];
}

/**
 * 偽の依存を持つ player を作る。`a`・`b` は mp3、`s` は曲、`e` は効果音、`x` は誤りのある音、`u` はまだ調べていない音。
 * @returns {object} `player`・`calls`・一覧の状態 `state`・調べた結果 `inspections`・依頼の記録 `requested`
 */
function setup() {
    const calls = [];
    const requested = [];
    const sound = (id, kind) => ({ id, name: id, kind, revision: 1 });
    const sounds = [sound('a', 'mp3'), sound('b', 'mp3'), sound('s', 'chip'),
        sound('e', 'chip'), sound('x', 'chip'), sound('u', 'chip')];
    const state = { loading: false, busy: false, erasing: false, sounds, selectedSound: sounds[0] };
    const inspections = {
        s: { status: 'ok', chipKind: 'song' },
        e: { status: 'ok', chipKind: 'se' },
        x: { status: 'error', reason: '誤り' }
    };
    const engine = {
        load: async (name, source) => {
            calls.push(`load:${typeof source === 'string' ? source.slice('blob:'.length) : source.id}`);
        },
        playOnce: (name) => calls.push(`playOnce:${name}`),
        stopOnce: () => calls.push('stopOnce'),
        playLoop: (name, options) => calls.push(`playLoop:${name}:${JSON.stringify(options)}`),
        stopLoop: () => calls.push('stopLoop')
    };
    const loader = new SoundLoader({
        engine,
        readContent: async (id) => {
            calls.push(`read:${id}`);
            const found = state.sounds.find((item) => item.id === id);
            const content = found.kind === 'chip' ? JSON.stringify({ id }) : id;
            return { revision: found.revision, kind: found.kind, content };
        },
        waitForPaint: async () => {},
        createObjectUrl: (content) => `blob:${content}`,
        revokeObjectUrl: () => {}
    });
    const player = new SoundPlayer({
        engine,
        loader,
        getState: () => state,
        getInspection: (item) => inspections[item.id] ?? null,
        requestInspection: (id) => requested.push(id)
    });
    return { player, calls, state, inspections, requested };
}

/**
 * 音を選ぶ。
 * @param {object} state - 一覧の状態
 * @param {string} id - 音の識別子
 * @returns {void}
 */
function select(state, id) {
    state.selectedSound = state.sounds.find((sound) => sound.id === id);
}

/** 操作の前の状態を作る手順。どれも、この後に `s`（曲）を選んだ状態にする */
const BEFORE = {
    none: async () => {},
    afterOnce: async ({ player }) => player.playOnce(),
    sameLoop: async ({ player }) => player.toggleLoop(),
    otherLoop: async (env) => {
        select(env.state, 'a');
        env.player.toggleLoop();
        await flush();
        select(env.state, 's');
    },
    inspecting: async ({ player }) => player.activate('u')
};

/**
 * 状態を作ってから操作し、その操作で起きた呼び出しを返す。
 * @param {string} before - `BEFORE` の名前
 * @param {(player: SoundPlayer) => void} operate - 操作
 * @returns {Promise<{calls: string[], env: object}>}
 */
async function run(before, operate) {
    const env = setup();
    select(env.state, 's');
    await BEFORE[before](env);
    await flush();
    env.calls.length = 0;
    operate(env.player);
    await flush();
    return { calls: env.calls, env };
}

describe('SoundPlayer の操作と状態の表', () => {
    const table = [
        ['1回鳴らす', (player) => player.playOnce(), {
            none: [...STOP, ...read('s'), ONCE],
            afterOnce: [...STOP, ONCE],
            sameLoop: [...STOP, ONCE],
            otherLoop: [...STOP, ...read('s'), ONCE],
            inspecting: [...STOP, ...read('s'), ONCE]
        }],
        ['ループで流す', (player) => player.toggleLoop(), {
            none: [...STOP, ...read('s'), HEAD],
            afterOnce: [...STOP, HEAD],
            sameLoop: [...STOP],
            otherLoop: [...STOP, ...read('s'), HEAD],
            inspecting: [...STOP, ...read('s'), HEAD]
        }],
        ['つなぎ目を聞く', (player) => player.playSeam(), {
            none: [...STOP, ...read('s'), SEAM],
            afterOnce: [...STOP, SEAM],
            sameLoop: [...STOP, SEAM],
            otherLoop: [...STOP, ...read('s'), SEAM],
            inspecting: [...STOP, ...read('s'), SEAM]
        }],
        ['止める', (player) => player.stopAll(), {
            none: [...STOP],
            afterOnce: [...STOP],
            sameLoop: [...STOP],
            otherLoop: [...STOP],
            inspecting: [...STOP]
        }],
        ['Space（曲）', (player) => player.activate('s'), {
            none: [...STOP, ...read('s'), HEAD],
            afterOnce: [...STOP, HEAD],
            sameLoop: [...STOP],
            otherLoop: [...STOP, ...read('s'), HEAD],
            inspecting: [...STOP, ...read('s'), HEAD]
        }],
        ['Space（効果音）', (player) => player.activate('e'), {
            none: [...STOP, ...read('e'), ONCE],
            afterOnce: [...STOP, ...read('e'), ONCE],
            otherLoop: [...STOP, ...read('e'), ONCE],
            inspecting: [...STOP, ...read('e'), ONCE]
        }],
        ['Space（誤り）', (player) => player.activate('x'), {
            none: [],
            afterOnce: [],
            sameLoop: [],
            otherLoop: [],
            inspecting: []
        }],
        ['Space（調べていない）', (player) => player.activate('u'), {
            none: [],
            afterOnce: [],
            otherLoop: [],
            inspecting: []
        }]
    ];

    for (const [name, operate, expected] of table) {
        it(name, async () => {
            for (const [before, calls] of Object.entries(expected)) {
                const result = await run(before, operate);
                assert.deepEqual(result.calls, calls, before);
            }
        });
    }

    it('調べた結果を待つ要求は、ボタン・止める・`Space` で捨てられ、誤りでは残る', async () => {
        const cases = [
            [(player) => player.playOnce(), false],
            [(player) => player.stopAll(), false],
            [(player) => player.activate('s'), false],
            [(player) => player.activate('x'), true]
        ];
        for (const [operate, isWaiting] of cases) {
            const { env } = await run('inspecting', operate);
            assert.equal(env.player.getState().isLoading, isWaiting);
        }
    });
});

describe('SoundPlayer のロードと状態', () => {
    it('ロードしてある音は同じ呼び出しの中で鳴らし、差し替えと別のプロジェクトの同じ名前はロードし直す', async () => {
        const { player, calls, state } = setup();
        player.playOnce();
        await flush();
        calls.length = 0;
        player.playOnce();
        assert.deepEqual(calls, [...STOP, ONCE]);

        const replaced = { ...state.sounds[0], revision: 2 };
        state.sounds = [replaced];
        state.selectedSound = replaced;
        calls.length = 0;
        player.playOnce();
        await flush();
        assert.deepEqual(calls, [...STOP, ...read('a'), ONCE]);

        const otherProject = { id: 'b', name: 'a', kind: 'mp3', revision: 2 };
        state.sounds = [otherProject];
        state.selectedSound = otherProject;
        calls.length = 0;
        player.playOnce();
        await flush();
        assert.deepEqual(calls, [...STOP, ...read('b'), ONCE]);
    });

    it('流れている音の組は getState に出て、1回鳴らした音は出ない', async () => {
        const { player } = setup();
        const seen = [];
        player.onChange(() => seen.push(player.getState()));
        player.toggleLoop();
        await flush();
        assert.deepEqual(seen.map((value) => value.isLoading), [true, false]);
        assert.deepEqual(player.getState().loopingSound, { id: 'a', revision: 1 });
        assert.notEqual(player.getState(), player.getState());
        player.playOnce();
        assert.equal(player.getState().loopingSound, null);
    });

    it('処理中・読み込み中は鳴らす操作を受けず、止めると流れている音の `Space` は効く', async () => {
        for (const lock of ['busy', 'loading']) {
            const { player, calls, state } = setup();
            player.toggleLoop();
            await flush();
            state[lock] = true;
            calls.length = 0;
            player.playOnce();
            player.toggleLoop();
            player.playSeam();
            player.activate('b');
            player.activate('u');
            assert.deepEqual(calls, []);
            player.activate('a');
            assert.deepEqual(calls, STOP);
            calls.length = 0;
            player.stopAll();
            assert.deepEqual(calls, STOP);
        }
    });

    it('効果音はループ・つなぎ目を受けず、誤りと調べていない音はボタンで鳴らさない', () => {
        const { player, calls, state } = setup();
        select(state, 'e');
        player.toggleLoop();
        player.playSeam();
        for (const id of ['x', 'u']) {
            select(state, id);
            player.playOnce();
            player.toggleLoop();
            player.playSeam();
        }
        assert.deepEqual(calls, []);
    });

    it('調べている途中の `Space` は前の音を止めずに待ち、調べ終わってから止めて鳴らす', async () => {
        const { player, calls, inspections, requested } = setup();
        player.toggleLoop();
        await flush();
        calls.length = 0;
        player.activate('u');
        assert.deepEqual(requested, ['u']);
        player.handleInspectionChange();
        assert.deepEqual(calls, []);
        assert.equal(player.getState().isLoading, true);
        inspections.u = { status: 'ok', chipKind: 'song' };
        player.handleInspectionChange();
        await flush();
        assert.deepEqual(calls, [...STOP, ...read('u'), HEAD]);
        assert.equal(player.getState().isLoading, false);
    });

    it('調べた結果が誤り・取り出せないなら、前の音をそのままにして要求を終える', async () => {
        for (const result of [{ status: 'error', reason: '誤り' }, { status: 'unreadable' }]) {
            const { player, calls, inspections } = setup();
            player.toggleLoop();
            await flush();
            calls.length = 0;
            player.activate('u');
            inspections.u = result;
            player.handleInspectionChange();
            assert.deepEqual(calls, []);
            assert.equal(player.getState().isLoading, false);
            assert.deepEqual(player.getState().loopingSound, { id: 'a', revision: 1 });
        }
    });

    it('エンジンの例外は外へ出さず、読み込み中のまま残さない', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const fail = () => {
            throw new Error('engine');
        };
        const player = new SoundPlayer({
            engine: { playOnce: fail, stopOnce: fail, playLoop: fail, stopLoop: fail },
            loader: { isLoaded: () => false, load: () => Promise.reject(new Error('load')) },
            getState: () => ({
                loading: false, busy: false, erasing: false, sounds: [],
                selectedSound: { id: 'a', kind: 'mp3', revision: 1 }
            }),
            getInspection: () => null,
            requestInspection: () => {}
        });
        player.playOnce();
        await flush();
        player.stopAll();
        assert.equal(player.getState().isLoading, false);
    });
});
