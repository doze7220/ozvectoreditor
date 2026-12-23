/**
 * 責務：SoundChipInspector の調べる順・止まる条件・`revision` の扱い・結果の形を、公開APIだけを通して検証する。
 * 一覧の状態・中身の読み取り・調べる口は偽物を注入する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SoundChipInspector } from '../../../js/sound/edit/SoundChipInspector.js';

/**
 * 一覧の音を作る。
 * @param {string} id - 識別子
 * @param {number} [revision=1] - 版
 * @param {string} [kind='chip'] - 種類
 * @returns {{id: string, name: string, kind: string, revision: number}}
 */
function sound(id, revision = 1, kind = 'chip') {
    return { id, name: `${id}.${kind}`, kind, revision };
}

/**
 * 積まれた非同期の処理を進める。
 * @returns {Promise<void>}
 */
function flush() {
    return new Promise((resolve) => setImmediate(resolve));
}

/**
 * 偽の依存を持つ調べ役を作る。中身の読み取りは、`release` を呼ぶまで解決しない。
 * @param {Array<object>} sounds - 一覧の音
 * @returns {object} `inspector` と、状態 `env`、読んだ順 `reads`、`release` など
 */
function setup(sounds) {
    const env = {
        active: true,
        state: { loading: false, erasing: false, sounds, selectedSound: null },
        inspected: [],
        answer: { kind: 'se', error: null }
    };
    const reads = [];
    const pending = [];
    const notified = { count: 0 };
    const inspector = new SoundChipInspector({
        getState: () => env.state,
        isActive: () => env.active,
        readContent: (id) => {
            reads.push(id);
            return new Promise((resolve) => pending.push(resolve));
        },
        inspectChip: async (data) => {
            env.inspected.push(data);
            return env.answer;
        }
    });
    inspector.onChange(() => { notified.count += 1; });

    /**
     * 一番古い読み取りを解決する。
     * @param {number|null} [revision=1] - 中身の版。`null` は読めなかった
     * @param {string} [content='{"n":1}'] - 中身
     * @returns {Promise<void>}
     */
    async function release(revision = 1, content = '{"n":1}') {
        await flush();
        assert.ok(pending.length > 0, '待っている読み取りが無い');
        pending.shift()(revision === null ? null : { revision, content });
        await flush();
    }

    return { inspector, env, reads, pending, notified, release };
}

describe('SoundChipInspector 順と条件', () => {
    it('1件ずつ、request した音・選んでいる音・一覧の順に調べる', async () => {
        const sounds = [sound('a'), sound('b'), sound('c'), sound('d')];
        const { inspector, env, reads, pending, release } = setup(sounds);
        env.state.selectedSound = sounds[2];
        inspector.request('d');
        await flush();
        assert.deepEqual(reads, ['d']);
        assert.equal(pending.length, 1);
        inspector.update();
        await flush();
        assert.equal(pending.length, 1);
        await release();
        await release();
        await release();
        await release();
        assert.deepEqual(reads, ['d', 'c', 'a', 'b']);
        await inspector.update();
        assert.equal(reads.length, 4);
    });

    it('モードの外・読み込み中・全消去中は読まない', async () => {
        const { inspector, env, reads } = setup([sound('a')]);
        env.active = false;
        await inspector.update();
        env.active = true;
        env.state.loading = true;
        await inspector.update();
        env.state.loading = false;
        env.state.erasing = true;
        await inspector.update();
        assert.deepEqual(reads, []);
    });

    it('途中で離れたら、今の1件を終えて次へ進まない', async () => {
        const sounds = [sound('a'), sound('b')];
        const { inspector, env, reads, release } = setup(sounds);
        inspector.update();
        await flush();
        env.active = false;
        await release();
        assert.deepEqual(reads, ['a']);
        assert.deepEqual(inspector.getInspection(sounds[0]), { status: 'ok', chipKind: 'se' });
    });

    it('mp3・wav と、一覧に無い別のプロジェクトの音は調べない', async () => {
        const { inspector, reads } = setup([sound('m', 1, 'mp3'), sound('w', 1, 'wav')]);
        inspector.request('other');
        await inspector.update();
        assert.deepEqual(reads, []);
        assert.equal(inspector.getInspection(sound('m', 1, 'mp3')), null);
    });
});

describe('SoundChipInspector 結果', () => {
    it('kind と error をそのまま使う', async () => {
        const sounds = [sound('a'), sound('b')];
        const { inspector, env, notified, release } = setup(sounds);
        inspector.update();
        env.answer = { kind: 'song', error: null };
        await release(1, '{"kind":"se"}');
        env.answer = { kind: null, error: 'parts[0].duty: x' };
        await release();
        assert.deepEqual(env.inspected[0], { kind: 'se' });
        assert.deepEqual(inspector.getInspection(sounds[0]), { status: 'ok', chipKind: 'song' });
        assert.deepEqual(inspector.getInspection(sounds[1]), { status: 'error', reason: 'parts[0].duty: x' });
        assert.equal(notified.count, 2);
    });

    it('JSON として読めなければ誤りで、調べる口を呼ばない', async () => {
        const sounds = [sound('a')];
        const { inspector, env, release } = setup(sounds);
        inspector.update();
        await release(1, '{');
        const result = inspector.getInspection(sounds[0]);
        assert.equal(result.status, 'error');
        assert.match(result.reason, /^JSON として読めません: .+/);
        assert.deepEqual(env.inspected, []);
    });

    it('調べる口の例外は unreadable にして繰り返さない。リスナーの例外で止まらない', async (t) => {
        t.mock.method(console, 'warn', () => {});
        const sounds = [sound('a')];
        const reads = [];
        const inspector = new SoundChipInspector({
            getState: () => ({ loading: false, erasing: false, sounds, selectedSound: null }),
            isActive: () => true,
            readContent: async (id) => {
                reads.push(id);
                return { revision: 1, content: '{}' };
            },
            inspectChip: async () => { throw new Error('x'); }
        });
        let called = 0;
        inspector.onChange(() => { throw new Error('listener'); });
        inspector.onChange(() => { called += 1; });
        await inspector.update();
        await inspector.update();
        assert.deepEqual(inspector.getInspection(sounds[0]), { status: 'unreadable' });
        assert.deepEqual(reads, ['a']);
        assert.equal(called, 1);
    });

    it('中身が null なら unreadable。自動では読み直さず、request で調べ直す', async () => {
        const sounds = [sound('a')];
        const { inspector, reads, notified, release } = setup(sounds);
        inspector.update();
        await release(null);
        await inspector.update();
        assert.deepEqual(inspector.getInspection(sounds[0]), { status: 'unreadable' });
        assert.deepEqual(reads, ['a']);
        inspector.request('a');
        assert.equal(inspector.getInspection(sounds[0]), null);
        assert.equal(notified.count, 2);
        await release();
        assert.deepEqual(inspector.getInspection(sounds[0]), { status: 'ok', chipKind: 'se' });
    });

    it('中身が null でも、一覧に無い・消去中・モードを離れたなら結果にしない', async () => {
        for (const leave of [
            (env) => { env.state.sounds = []; },
            (env) => { env.state.erasing = true; },
            (env) => { env.active = false; }
        ]) {
            const target = sound('a');
            const { inspector, env, notified, release } = setup([target]);
            inspector.update();
            await flush();
            leave(env);
            await release(null);
            assert.equal(inspector.getInspection(target), null);
            assert.equal(notified.count, 0);
        }
    });
});

describe('SoundChipInspector revision', () => {
    it('差し替わったら古い結果を使わず調べ直す', async () => {
        const { inspector, env, reads, release } = setup([sound('a')]);
        inspector.update();
        await release();
        env.state.sounds = [sound('a', 2)];
        assert.equal(inspector.getInspection(sound('a', 2)), null);
        inspector.update();
        await release(2);
        assert.deepEqual(inspector.getInspection(sound('a', 2)), { status: 'ok', chipKind: 'se' });
        assert.deepEqual(reads, ['a', 'a']);
    });

    it('読んでいる間に差し替わったら、その中身は覚えずに読み直す', async () => {
        const { inspector, env, reads, notified, release } = setup([sound('a')]);
        inspector.update();
        await flush();
        env.state.sounds = [sound('a', 2)];
        await release(1);
        assert.equal(notified.count, 0);
        await release(2);
        assert.deepEqual(reads, ['a', 'a']);
        assert.equal(notified.count, 1);
    });

    it('中身が一覧より新しければ outdated。一覧が追いつくまで読み直さない', async () => {
        const { inspector, env, reads, notified, release } = setup([sound('a')]);
        inspector.update();
        await release(2);
        await inspector.update();
        assert.deepEqual(inspector.getInspection(sound('a')), { status: 'outdated' });
        assert.deepEqual(env.inspected, []);
        assert.equal(notified.count, 1);
        assert.deepEqual(reads, ['a']);

        env.state.sounds = [sound('a', 2)];
        assert.equal(inspector.getInspection(sound('a', 2)), null);
        inspector.update();
        await release(2);
        assert.deepEqual(inspector.getInspection(sound('a', 2)), { status: 'ok', chipKind: 'se' });
    });

    it('outdated は request でも調べ直す', async () => {
        const { inspector, reads, release } = setup([sound('a')]);
        inspector.update();
        await release(2);
        inspector.request('a');
        await release(2);
        assert.deepEqual(reads, ['a', 'a']);
    });

    it('中身が一覧より古ければ unreadable にして繰り返さない', async () => {
        const { inspector, reads, release } = setup([sound('a', 3)]);
        inspector.update();
        await release(2);
        await inspector.update();
        assert.deepEqual(inspector.getInspection(sound('a', 3)), { status: 'unreadable' });
        assert.deepEqual(reads, ['a']);
    });
});
