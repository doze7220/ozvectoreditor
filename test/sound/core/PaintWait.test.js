/**
 * 責務：createPaintWaiter が、フレームの後とタイマーだけの2つの経路で解決することを検証する。
 * フレームの予約とタイマーは偽物を注入する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createPaintWaiter } from '../../../js/sound/core/PaintWait.js';

/**
 * 積まれた非同期の処理を進める。
 * @returns {Promise<void>}
 */
function flush() {
    return new Promise((resolve) => setImmediate(resolve));
}

/**
 * 予約を手で実行できる偽の依存で待ち始める。
 * @returns {{frames: Function[], timers: Array<{callback: Function, delayMs: number}>, done: {value: boolean}}}
 */
function setup() {
    const frames = [];
    const timers = [];
    const done = { value: false };
    const waitForPaint = createPaintWaiter({
        requestFrame: (callback) => frames.push(callback),
        setTimer: (callback, delayMs) => timers.push({ callback, delayMs })
    });
    waitForPaint().then(() => { done.value = true; });
    return { frames, timers, done };
}

describe('createPaintWaiter', () => {
    it('フレームが来ただけでは解決せず、その後のタイマー0で解決する', async () => {
        const { frames, timers, done } = setup();
        frames[0]();
        await flush();
        assert.equal(done.value, false);
        timers.find((timer) => timer.delayMs === 0).callback();
        await flush();
        assert.equal(done.value, true);
    });

    it('フレームが来なくても、100ミリ秒のタイマーで解決する', async () => {
        const { timers, done } = setup();
        await flush();
        assert.equal(done.value, false);
        assert.deepEqual(timers.map((timer) => timer.delayMs), [100]);
        timers[0].callback();
        await flush();
        assert.equal(done.value, true);
    });
});
