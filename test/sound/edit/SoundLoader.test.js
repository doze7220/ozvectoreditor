/**
 * 責務：SoundLoader のロードの要否・順・相乗り・`blob:` の URL の解放を、公開APIだけを通して検証する。
 * エンジン・中身の読み取り・描画の待ち・URL は偽物を注入する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SoundLoader, SOUND_NAME } from '../../../js/sound/edit/SoundLoader.js';

/**
 * 積まれた非同期の処理を進める。
 * @returns {Promise<void>}
 */
function flush() {
    return new Promise((resolve) => setImmediate(resolve));
}

/**
 * 外から解決・失敗させられる Promise を作る。
 * @returns {{promise: Promise<*>, resolve: Function, reject: Function}}
 */
function deferred() {
    let resolve;
    let reject;
    const promise = new Promise((onResolve, onReject) => {
        resolve = onResolve;
        reject = onReject;
    });
    return { promise, resolve, reject };
}

/** `.chip.json` の中身の見本 */
const CHIP = { revision: 1, kind: 'chip', content: '{"n":1}' };

/** mp3 の中身の見本 */
const MP3 = { revision: 1, kind: 'mp3', content: 'blob-data' };

/**
 * 偽の依存を持つ loader を作る。読み取り・描画の待ち・ロードは、呼び出し側が解決するまで終わらない。
 * @returns {object} `loader` と、呼び出しの記録 `log`、保留の `reads`・`paints`・`loads`
 */
function setup() {
    const log = [];
    const reads = [];
    const paints = [];
    const loads = [];
    const loader = new SoundLoader({
        engine: {
            load: (name, source) => {
                log.push(['load', name, source]);
                const load = deferred();
                loads.push(load);
                return load.promise;
            }
        },
        readContent: (id) => {
            log.push(['read', id]);
            const read = deferred();
            reads.push(read);
            return read.promise;
        },
        waitForPaint: () => {
            log.push(['paint']);
            const paint = deferred();
            paints.push(paint);
            return paint.promise;
        },
        createObjectUrl: (blob) => {
            log.push(['create', blob]);
            return `blob:${blob}`;
        },
        revokeObjectUrl: (url) => log.push(['revoke', url])
    });
    return { loader, log, reads, paints, loads };
}

/**
 * `load` を呼び、エンジンのロードが始まる所まで進める。
 * @param {object} env - `setup` の戻り値
 * @param {{id: string, revision: number}} sound - 音
 * @param {object} found - 読める中身
 * @param {() => boolean} [isStillNeeded] - 要求がまだ要るか
 * @returns {Promise<{result: Promise<string>}>} 終わっていない `load` の結果を包んだ物
 */
async function start(env, sound, found, isStillNeeded = () => true) {
    const result = env.loader.load(sound, isStillNeeded);
    env.reads.at(-1).resolve(found);
    await flush();
    env.paints.at(-1).resolve();
    await flush();
    return { result };
}

/**
 * ロードを終わりまで進める。
 * @param {object} env - `setup` の戻り値
 * @param {{id: string, revision: number}} sound - 音
 * @param {object} found - 読める中身
 * @returns {Promise<string>} `load` の結果
 */
async function loadAll(env, sound, found) {
    const { result } = await start(env, sound, found);
    env.loads.at(-1).resolve();
    return result;
}

const A = { id: 'a', revision: 1 };
const B = { id: 'b', revision: 1 };

describe('SoundLoader', () => {
    it('読む→描かれるまで待つ→ロード→URLの解放の順に進み、解決の前は解放しない', async () => {
        const env = setup();
        const { result } = await start(env, A, MP3);
        assert.deepEqual(env.log, [
            ['read', 'a'], ['paint'], ['create', 'blob-data'], ['load', SOUND_NAME, 'blob:blob-data']
        ]);
        assert.equal(env.loader.isLoaded(A), false);
        env.loads[0].resolve();
        assert.equal(await result, 'ready');
        assert.deepEqual(env.log.at(-1), ['revoke', 'blob:blob-data']);
        assert.equal(env.loader.isLoaded(A), true);
    });

    it('.chip.json は JSON.parse した値を渡し、URL を作らない', async () => {
        const env = setup();
        assert.equal(await loadAll(env, A, CHIP), 'ready');
        assert.deepEqual(env.log, [['read', 'a'], ['paint'], ['load', SOUND_NAME, { n: 1 }]]);
    });

    it('同じ組は読まず・ロードせずに ready', async () => {
        const env = setup();
        await loadAll(env, A, CHIP);
        const count = env.log.length;
        assert.equal(await env.loader.load({ ...A }, () => true), 'ready');
        assert.equal(env.log.length, count);
    });

    it('revision か id が違えばロードし直し、始めた時点で前の控えは消える', async () => {
        const env = setup();
        await loadAll(env, A, CHIP);
        await loadAll(env, { id: 'a', revision: 2 }, { ...CHIP, revision: 2 });
        const { result } = await start(env, B, CHIP);
        assert.equal(env.loader.isLoaded({ id: 'a', revision: 2 }), false);
        env.loads.at(-1).resolve();
        await result;
        assert.equal(env.loads.length, 3);
        assert.equal(env.loader.isLoaded(B), true);
    });

    it('読んでいる間に要らなくなったら dropped（中身が null でも）', async () => {
        const env = setup();
        const result = env.loader.load(A, () => false);
        env.reads[0].resolve(null);
        assert.equal(await result, 'dropped');
        assert.deepEqual(env.log, [['read', 'a']]);
    });

    it('待っている間に要らなくなったら load を呼ばない', async () => {
        const env = setup();
        let needed = true;
        const result = env.loader.load(A, () => needed);
        env.reads[0].resolve(MP3);
        await flush();
        needed = false;
        env.paints[0].resolve();
        assert.equal(await result, 'dropped');
        assert.deepEqual(env.log, [['read', 'a'], ['paint']]);
    });

    it('中身が null なら unreadable、revision が違えば dropped', async () => {
        const env = setup();
        const unreadable = env.loader.load(A, () => true);
        env.reads[0].resolve(null);
        assert.equal(await unreadable, 'unreadable');
        const outdated = env.loader.load(A, () => true);
        env.reads[1].resolve({ ...CHIP, revision: 2 });
        assert.equal(await outdated, 'dropped');
        assert.equal(env.loads.length, 0);
    });

    it('A の読み取りより B のロードが先に始まったら、A の load を後から呼ばない', async () => {
        const env = setup();
        let current = 'a';
        const first = env.loader.load(A, () => current === 'a');
        current = 'b';
        await start(env, B, CHIP, () => current === 'b');
        env.reads[0].resolve(MP3);
        assert.equal(await first, 'dropped');
        assert.equal(env.loads.length, 1);
    });

    it('始まったロードには同じ音が相乗りする', async () => {
        const env = setup();
        const { result: first } = await start(env, A, CHIP);
        const second = env.loader.load(A, () => true);
        env.loads[0].resolve();
        assert.deepEqual(await Promise.all([first, second]), ['ready', 'ready']);
        assert.equal(env.reads.length, 1);
        assert.equal(env.loads.length, 1);
    });

    it('要求を捨てた後も、終わったロードは入っている音として覚える', async () => {
        const env = setup();
        let needed = true;
        const { result } = await start(env, A, CHIP, () => needed);
        needed = false;
        env.loads[0].resolve();
        await result;
        assert.equal(env.loader.isLoaded(A), true);
    });

    it('後に始めたロードがあれば、先のロードは後で終わっても控えず dropped', async () => {
        const env = setup();
        const { result: first } = await start(env, A, CHIP);
        const { result: second } = await start(env, B, CHIP);
        env.loads[1].resolve();
        assert.equal(await second, 'ready');
        env.loads[0].resolve();
        assert.equal(await first, 'dropped');
        assert.equal(env.loader.isLoaded(B), true);
        assert.equal(env.loader.isLoaded(A), false);
    });

    it('先に始めた同じ音のロードが最後でなければ、相乗りせずロードし直す', async () => {
        const env = setup();
        await start(env, A, CHIP);
        await start(env, B, CHIP);
        await start(env, A, CHIP);
        assert.equal(env.loads.length, 3);
    });

    it('load が reject しても URL を解放し、控えは空のまま例外を渡す', async () => {
        const env = setup();
        await loadAll(env, B, CHIP);
        const { result } = await start(env, A, MP3);
        env.loads.at(-1).reject(new Error('失敗'));
        await assert.rejects(result, /失敗/);
        assert.deepEqual(env.log.at(-1), ['revoke', 'blob:blob-data']);
        assert.equal(env.loader.isLoaded(A), false);
        assert.equal(env.loader.isLoaded(B), false);
        assert.equal(await loadAll(env, A, MP3), 'ready');
    });
});
