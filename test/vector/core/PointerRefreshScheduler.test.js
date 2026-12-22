/**
 * 責務：PointerRefreshScheduler（判定し直しの要求を次の描画フレームの1回にまとめる）の公開APIを検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PointerRefreshScheduler } from '../../../js/vector/core/PointerRefreshScheduler.js';

/** 偽の requestFrame。flush で予約を1つずつ実行する。 */
function createFrames() {
    const queue = [];
    return {
        requestFrame: (callback) => { queue.push(callback); },
        size: () => queue.length,
        flush() {
            const callbacks = queue.splice(0);
            for (const callback of callbacks) callback();
        }
    };
}

test('何度要求しても、次のフレームで refresh は1回', () => {
    const frames = createFrames();
    let count = 0;
    const scheduler = new PointerRefreshScheduler(() => { count += 1; }, { requestFrame: frames.requestFrame });
    scheduler.request();
    scheduler.request();
    scheduler.request();
    assert.equal(frames.size(), 1);
    assert.equal(count, 0);
    frames.flush();
    assert.equal(count, 1);
});

test('実行後はまた予約できる', () => {
    const frames = createFrames();
    let count = 0;
    const scheduler = new PointerRefreshScheduler(() => { count += 1; }, { requestFrame: frames.requestFrame });
    scheduler.request();
    frames.flush();
    scheduler.request();
    frames.flush();
    assert.equal(count, 2);
});

test('実行中の要求は無視する（終わらない繰り返しにならない）', () => {
    const frames = createFrames();
    let count = 0;
    let scheduler;
    scheduler = new PointerRefreshScheduler(() => {
        count += 1;
        scheduler.request();
    }, { requestFrame: frames.requestFrame });
    scheduler.request();
    frames.flush();
    assert.equal(count, 1);
    assert.equal(frames.size(), 0);
});

test('refresh が例外を投げても、次の要求が効く', () => {
    const frames = createFrames();
    let count = 0;
    const scheduler = new PointerRefreshScheduler(() => {
        count += 1;
        if (count === 1) throw new Error('失敗');
    }, { requestFrame: frames.requestFrame });
    scheduler.request();
    assert.throws(() => frames.flush(), /失敗/);
    scheduler.request();
    assert.equal(frames.size(), 1);
    frames.flush();
    assert.equal(count, 2);
});

test('引数が関数でないと例外', () => {
    assert.throws(() => new PointerRefreshScheduler(null), /refresh/);
    assert.throws(() => new PointerRefreshScheduler(() => {}, { requestFrame: 1 }), /requestFrame/);
});
