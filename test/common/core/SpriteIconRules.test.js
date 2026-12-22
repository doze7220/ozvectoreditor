/**
 * 責務: SpriteIconRules（アイコンのファイル名の形・描ける形の判定・<canvas>の大きさと倍率・解像度の問い合わせ）の規則を確かめる。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    SPRITE_ICON_SIZE,
    isSpriteIconFileName,
    pickDrawableSprite,
    computeSpriteIconCanvasLayout,
    computeSpriteCanvasLayout,
    toResolutionMediaQuery,
} from '../../../js/common/core/SpriteIconRules.js';

test('computeSpriteCanvasLayout: 一辺32の画素数と倍率', () => {
    assert.deepEqual(computeSpriteCanvasLayout(32, 1), { cssSize: 32, pixelSize: 32, scale: 1 });
    assert.deepEqual(computeSpriteCanvasLayout(32, 1.1), { cssSize: 32, pixelSize: 35, scale: 35 / 32 });
    assert.deepEqual(computeSpriteCanvasLayout(32, 1.25), { cssSize: 32, pixelSize: 40, scale: 1.25 });
    assert.deepEqual(computeSpriteCanvasLayout(32, 2), { cssSize: 32, pixelSize: 64, scale: 2 });
});

test('computeSpriteCanvasLayout: 不正な dpr は 1 とみなす', () => {
    for (const bad of [0, -1, NaN, Infinity, '2', null, undefined]) {
        assert.deepEqual(computeSpriteCanvasLayout(32, bad), { cssSize: 32, pixelSize: 32, scale: 1 });
    }
});

test('computeSpriteIconCanvasLayout は一辺 SPRITE_ICON_SIZE の computeSpriteCanvasLayout と同じ', () => {
    for (const dpr of [1, 1.1, 1.25, 2, 0, NaN]) {
        assert.deepEqual(computeSpriteIconCanvasLayout(dpr), computeSpriteCanvasLayout(SPRITE_ICON_SIZE, dpr));
    }
});

test('SPRITE_ICON_SIZE は 20', () => {
    assert.equal(SPRITE_ICON_SIZE, 20);
});

test('isSpriteIconFileName: 受理する名前', () => {
    for (const name of ['tool-pen', 'option-align-horizontal-center', 'stroke-cap-round', 'a', '1']) {
        assert.equal(isSpriteIconFileName(name), true, name);
    }
});

test('isSpriteIconFileName: 受理しない値', () => {
    const bad = ['', 'Tool', 'tool_pen', 'tool pen', 'tool.js', 'a/b', '../x', '-a', 'a-', 'a--b', null, undefined, 1, {}, []];
    for (const name of bad) {
        assert.equal(isSpriteIconFileName(name), false, String(name));
    }
});

test('pickDrawableSprite: draw を持つ既定の export を返す', () => {
    const sprite = { draw() {} };
    assert.equal(pickDrawableSprite({ default: sprite }), sprite);
    const withBounds = { bounds: { x: 0 }, draw() {} };
    assert.equal(pickDrawableSprite({ default: withBounds }), withBounds);
});

test('pickDrawableSprite: 描けない形は null', () => {
    for (const ns of [null, undefined, {}, { default: null }, { default: { draw: 1 } }, { default: {} }]) {
        assert.equal(pickDrawableSprite(ns), null);
    }
});

test('computeSpriteIconCanvasLayout: 倍率と画素数', () => {
    assert.deepEqual(computeSpriteIconCanvasLayout(1), { cssSize: 20, pixelSize: 20, scale: 1 });
    assert.deepEqual(computeSpriteIconCanvasLayout(2), { cssSize: 20, pixelSize: 40, scale: 2 });
    assert.deepEqual(computeSpriteIconCanvasLayout(1.5), { cssSize: 20, pixelSize: 30, scale: 1.5 });
    const l = computeSpriteIconCanvasLayout(1.33);
    assert.equal(l.pixelSize, 27);
    assert.equal(l.scale, 27 / 20);
    assert.ok(Math.abs(l.scale - 1.35) < 1e-12);
});

test('computeSpriteIconCanvasLayout: 不正な値は 1 とみなす', () => {
    for (const v of [0, -1, NaN, undefined, Infinity, null, '2']) {
        assert.deepEqual(computeSpriteIconCanvasLayout(v), { cssSize: 20, pixelSize: 20, scale: 1 }, String(v));
    }
});

test('toResolutionMediaQuery', () => {
    assert.equal(toResolutionMediaQuery(2), '(resolution: 2dppx)');
    assert.equal(toResolutionMediaQuery(1.5), '(resolution: 1.5dppx)');
    for (const v of [0, -1, NaN, undefined, Infinity]) {
        assert.equal(toResolutionMediaQuery(v), '(resolution: 1dppx)', String(v));
    }
});
