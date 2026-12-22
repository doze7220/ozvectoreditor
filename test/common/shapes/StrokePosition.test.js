/**
 * 責務: 線の位置の値の判定・図形ごとの値の決め方・データのキーの出し方・線を描く命令の並びを、公開APIのみを通して検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    STROKE_POSITION,
    isStrokePosition,
    resolveStrokePosition,
    strokePositionEntry,
    strokeCurrentPath
} from '../../../js/common/shapes/StrokePosition.js';

/** 命令を記録する偽のctx。 */
function createRecordingCtx() {
    const log = [];
    const ctx = {
        log,
        save: () => log.push(['save']),
        restore: () => log.push(['restore']),
        clip: (...args) => log.push(['clip', ...args]),
        rect: (...args) => log.push(['rect', ...args]),
        beginPath: () => log.push(['beginPath']),
        moveTo: (...args) => log.push(['moveTo', ...args]),
        lineTo: (...args) => log.push(['lineTo', ...args]),
        closePath: () => log.push(['closePath']),
        stroke: () => log.push(['stroke'])
    };
    Object.defineProperty(ctx, 'lineCap', { set: (v) => log.push(['lineCap', v]) });
    Object.defineProperty(ctx, 'lineJoin', { set: (v) => log.push(['lineJoin', v]) });
    Object.defineProperty(ctx, 'strokeStyle', { set: (v) => log.push(['strokeStyle', v]) });
    Object.defineProperty(ctx, 'lineWidth', { set: (v) => log.push(['lineWidth', v]) });
    return ctx;
}

test('isStrokePosition: 3つの値は真、それ以外は偽', () => {
    assert.equal(isStrokePosition('inside'), true);
    assert.equal(isStrokePosition('center'), true);
    assert.equal(isStrokePosition('outside'), true);
    for (const v of ['Inside', '', null, undefined, 1]) {
        assert.equal(isStrokePosition(v), false);
    }
});

test('resolveStrokePosition: 塗れる形は値をそのまま、不正値は center', () => {
    assert.equal(resolveStrokePosition(true, 'inside'), 'inside');
    assert.equal(resolveStrokePosition(true, 'center'), 'center');
    assert.equal(resolveStrokePosition(true, 'outside'), 'outside');
    assert.equal(resolveStrokePosition(true, 'middle'), 'center');
    assert.equal(resolveStrokePosition(true, undefined), 'center');
    assert.equal(resolveStrokePosition(true, null), 'center');
});

test('resolveStrokePosition: 塗れない形はどれも null', () => {
    for (const v of ['inside', 'center', 'outside', 'x', undefined, null]) {
        assert.equal(resolveStrokePosition(false, v), null);
    }
});

test('strokePositionEntry: 内側・外側だけキーを持つ', () => {
    assert.deepEqual(strokePositionEntry('inside'), { strokePosition: 'inside' });
    assert.deepEqual(strokePositionEntry('outside'), { strokePosition: 'outside' });
    assert.deepEqual(strokePositionEntry('center'), {});
    assert.deepEqual(strokePositionEntry(null), {});
    assert.deepEqual(strokePositionEntry('bad'), {});
    assert.notEqual(strokePositionEntry('center'), strokePositionEntry('center'));
});

test('strokeCurrentPath: 中央の命令', () => {
    const ctx = createRecordingCtx();
    let called = 0;
    strokeCurrentPath(ctx, '#f00', 4, STROKE_POSITION.CENTER, 'butt', 'miter', () => { called++; });
    assert.deepEqual(ctx.log, [
        ['lineCap', 'butt'], ['lineJoin', 'miter'], ['strokeStyle', '#f00'], ['lineWidth', 4], ['stroke'],
        ['lineCap', 'butt'], ['lineJoin', 'miter']
    ]);
    assert.equal(called, 0);
});

test('strokeCurrentPath: 内側の命令', () => {
    const ctx = createRecordingCtx();
    let called = 0;
    strokeCurrentPath(ctx, '#f00', 4, STROKE_POSITION.INSIDE, 'butt', 'miter', () => { called++; });
    assert.deepEqual(ctx.log, [
        ['save'], ['clip'], ['lineCap', 'butt'], ['lineJoin', 'miter'], ['strokeStyle', '#f00'], ['lineWidth', 8], ['stroke'], ['restore']
    ]);
    assert.equal(called, 0);
});

test('strokeCurrentPath: 外側の命令と retrace は1回だけ呼ばれる', () => {
    const ctx = createRecordingCtx();
    let called = 0;
    strokeCurrentPath(ctx, '#f00', 4, STROKE_POSITION.OUTSIDE, 'butt', 'miter', () => {
        called++;
        ctx.moveTo(0, 0);
        ctx.lineTo(1, 1);
    });
    assert.deepEqual(ctx.log, [
        ['save'],
        ['rect', -1e6, -1e6, 2e6, 2e6],
        ['clip', 'evenodd'],
        ['beginPath'],
        ['moveTo', 0, 0],
        ['lineTo', 1, 1],
        ['lineCap', 'butt'],
        ['lineJoin', 'miter'],
        ['strokeStyle', '#f00'],
        ['lineWidth', 8],
        ['stroke'],
        ['restore']
    ]);
    assert.equal(called, 1);
});

test('strokeCurrentPath: null・不正な値は中央', () => {
    for (const v of [null, 'bad', undefined]) {
        const ctx = createRecordingCtx();
        strokeCurrentPath(ctx, '#0f0', 2, v, 'butt', 'miter', () => { throw new Error('呼ばれない'); });
        assert.deepEqual(ctx.log, [
            ['lineCap', 'butt'], ['lineJoin', 'miter'], ['strokeStyle', '#0f0'], ['lineWidth', 2], ['stroke'],
            ['lineCap', 'butt'], ['lineJoin', 'miter']
        ]);
    }
});

test('strokeCurrentPath: 端・角は strokeStyle の前に設定し、中央は stroke の後に既定値へ戻す', () => {
    const center = createRecordingCtx();
    strokeCurrentPath(center, '#f00', 4, STROKE_POSITION.CENTER, 'round', 'bevel', () => {});
    assert.deepEqual(center.log, [
        ['lineCap', 'round'], ['lineJoin', 'bevel'], ['strokeStyle', '#f00'], ['lineWidth', 4], ['stroke'],
        ['lineCap', 'butt'], ['lineJoin', 'miter']
    ]);

    const inside = createRecordingCtx();
    strokeCurrentPath(inside, '#f00', 4, STROKE_POSITION.INSIDE, 'square', 'round', () => {});
    assert.deepEqual(inside.log, [
        ['save'], ['clip'], ['lineCap', 'square'], ['lineJoin', 'round'],
        ['strokeStyle', '#f00'], ['lineWidth', 8], ['stroke'], ['restore']
    ]);

    const outside = createRecordingCtx();
    strokeCurrentPath(outside, '#f00', 4, STROKE_POSITION.OUTSIDE, 'round', 'bevel', () => { outside.moveTo(0, 0); });
    assert.deepEqual(outside.log, [
        ['save'], ['rect', -1e6, -1e6, 2e6, 2e6], ['clip', 'evenodd'], ['beginPath'], ['moveTo', 0, 0],
        ['lineCap', 'round'], ['lineJoin', 'bevel'], ['strokeStyle', '#f00'], ['lineWidth', 8], ['stroke'], ['restore']
    ]);
});
