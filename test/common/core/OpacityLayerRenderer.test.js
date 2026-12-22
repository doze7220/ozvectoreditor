/**
 * 責務: OpacityLayerRendererのdrawWithOpacity（まとめて薄く描く描き方の正本）の命令の並びを、偽のctxで検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawWithOpacity, OPACITY_LAYER_MARGIN_PX } from '../../../js/common/core/OpacityLayerRenderer.js';

const IDENTITY = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const BOUNDS = { minX: 10.2, minY: 20.7, maxX: 50.1, maxY: 60.4 };

/**
 * 命令と globalAlpha への代入を記録する偽の ctx を作る。
 * @param {Object} [options] - width/height（描き先）・transform・alpha・getTransformなし・canvasなし・createElementの挙動。
 * @returns {{ctx: Object, log: Array, layers: Array}} 偽の ctx・記録・作られた画面外のキャンバス。
 */
function createFake(options = {}) {
    const log = [];
    const layers = [];
    const {
        width = 200, height = 200, transform = IDENTITY, alpha = 1,
        noGetTransform = false, noCanvas = false, throwCreate = false, nullContext = false
    } = options;
    const ctx = {
        save() { log.push(['save']); },
        restore() { log.push(['restore']); },
        setTransform(...args) { log.push(['setTransform', ...args]); },
        drawImage(canvas, x, y) { log.push(['drawImage', canvas.tag, x, y]); },
        set globalAlpha(v) { alpha_ = v; log.push(['globalAlpha', v]); },
        get globalAlpha() { return alpha_; }
    };
    let alpha_ = alpha;
    if (!noGetTransform) {
        ctx.getTransform = () => transform;
    }
    if (!noCanvas) {
        ctx.canvas = {
            width, height,
            ownerDocument: {
                createElement(tag) {
                    if (throwCreate) { throw new Error('fail'); }
                    const layerCanvas = {
                        tag: 'layer', kind: tag, width: 0, height: 0,
                        getContext() {
                            if (nullContext) { return null; }
                            return {
                                setTransform(...args) { log.push(['layer.setTransform', ...args]); }
                            };
                        }
                    };
                    layers.push(layerCanvas);
                    return layerCanvas;
                }
            }
        };
    }
    return { ctx, log, layers };
}

test('100・undefined・受理しない値は直接描き、save・globalAlpha・getTransformに触れない', () => {
    for (const opacity of [100, undefined, NaN, '50', null, 120]) {
        const { ctx, log } = createFake();
        let called = 0;
        let target = null;
        drawWithOpacity(ctx, opacity, () => { throw new Error('getBounds'); }, (t) => { called += 1; target = t; });
        assert.equal(called, 1, String(opacity));
        assert.equal(target, ctx);
        assert.deepEqual(log, []);
    }
});

test('0は何も描かず命令もない', () => {
    for (const opacity of [0, -5]) {
        const { ctx, log } = createFake();
        let called = 0;
        drawWithOpacity(ctx, opacity, () => BOUNDS, () => { called += 1; });
        assert.equal(called, 0);
        assert.deepEqual(log, []);
    }
});

test('50・恒等変換：外枠のfloor/ceilと余白で画面外のキャンバスを作りdrawImageする', () => {
    const { ctx, log, layers } = createFake();
    const margin = OPACITY_LAYER_MARGIN_PX;
    assert.equal(margin, 4);
    let drawn = null;
    drawWithOpacity(ctx, 50, () => BOUNDS, (t) => { drawn = t; log.push(['content']); });
    const x0 = 10 - margin;
    const y0 = 20 - margin;
    const x1 = 51 + margin;
    const y1 = 61 + margin;
    assert.equal(layers.length, 1);
    assert.equal(layers[0].kind, 'canvas');
    assert.equal(layers[0].width, x1 - x0);
    assert.equal(layers[0].height, y1 - y0);
    assert.notEqual(drawn, ctx);
    assert.deepEqual(log, [
        ['layer.setTransform', 1, 0, 0, 1, -x0, -y0],
        ['content'],
        ['save'],
        ['setTransform', 1, 0, 0, 1, 0, 0],
        ['globalAlpha', 0.5],
        ['drawImage', 'layer', x0, y0],
        ['restore']
    ]);
});

test('呼ばれた時点のglobalAlphaに掛け、描いた後に戻る', () => {
    const { ctx, log } = createFake({ alpha: 0.8 });
    drawWithOpacity(ctx, 50, () => BOUNDS, () => {});
    const entry = log.find((e) => e[0] === 'globalAlpha');
    assert.ok(Math.abs(entry[1] - 0.4) < 1e-12);
    assert.equal(log[log.length - 1][0], 'restore');
    assert.equal(log.filter((e) => e[0] === 'save').length, log.filter((e) => e[0] === 'restore').length);
});

test('倍率2の変換：写した4隅から範囲を求める', () => {
    const { ctx, log, layers } = createFake({ transform: { a: 2, b: 0, c: 0, d: 2, e: 5, f: 7 } });
    drawWithOpacity(ctx, 50, () => BOUNDS, () => {});
    const x0 = Math.floor(2 * 10.2 + 5) - 4;
    const y0 = Math.floor(2 * 20.7 + 7) - 4;
    const x1 = Math.ceil(2 * 50.1 + 5) + 4;
    const y1 = Math.ceil(2 * 60.4 + 7) + 4;
    assert.equal(layers[0].width, x1 - x0);
    assert.equal(layers[0].height, y1 - y0);
    assert.deepEqual(log[0], ['layer.setTransform', 2, 0, 0, 2, 5 - x0, 7 - y0]);
    assert.deepEqual(log.find((e) => e[0] === 'drawImage'), ['drawImage', 'layer', x0, y0]);
});

test('縦横の倍率が違う変換', () => {
    const t = { a: 2, b: 0, c: 0, d: 2.0001, e: 0, f: 0 };
    const { ctx, log, layers } = createFake({ transform: t });
    drawWithOpacity(ctx, 30, () => BOUNDS, () => {});
    const x0 = Math.floor(2 * 10.2) - 4;
    const y0 = Math.floor(2.0001 * 20.7) - 4;
    const x1 = Math.ceil(2 * 50.1) + 4;
    const y1 = Math.ceil(2.0001 * 60.4) + 4;
    assert.equal(layers[0].width, x1 - x0);
    assert.equal(layers[0].height, y1 - y0);
    assert.deepEqual(log[0], ['layer.setTransform', 2, 0, 0, 2.0001, -x0, -y0]);
});

test('回転(30度)の変換：4隅の最小・最大から範囲を求める', () => {
    const rad = Math.PI / 6;
    const t = { a: Math.cos(rad), b: Math.sin(rad), c: -Math.sin(rad), d: Math.cos(rad), e: 100, f: 20 };
    const { ctx, log, layers } = createFake({ transform: t });
    drawWithOpacity(ctx, 50, () => BOUNDS, () => {});
    const pts = [[10.2, 20.7], [50.1, 20.7], [10.2, 60.4], [50.1, 60.4]].map(([x, y]) => [
        t.a * x + t.c * y + t.e, t.b * x + t.d * y + t.f
    ]);
    const x0 = Math.floor(Math.min(...pts.map((p) => p[0]))) - 4;
    const y0 = Math.floor(Math.min(...pts.map((p) => p[1]))) - 4;
    const x1 = Math.ceil(Math.max(...pts.map((p) => p[0]))) + 4;
    const y1 = Math.ceil(Math.max(...pts.map((p) => p[1]))) + 4;
    assert.equal(layers[0].width, x1 - x0);
    assert.equal(layers[0].height, y1 - y0);
    assert.deepEqual(log[0], ['layer.setTransform', t.a, t.b, t.c, t.d, t.e - x0, t.f - y0]);
});

test('外枠が描き先より大きいとき、画面外のキャンバスは描き先に収まる', () => {
    const { ctx, log, layers } = createFake({ width: 100, height: 80 });
    drawWithOpacity(ctx, 50, () => ({ minX: -1000, minY: -1000, maxX: 5000, maxY: 5000 }), () => {});
    assert.equal(layers[0].width, 100);
    assert.equal(layers[0].height, 80);
    assert.deepEqual(log[0], ['layer.setTransform', 1, 0, 0, 1, 0, 0]);
    assert.deepEqual(log.find((e) => e[0] === 'drawImage'), ['drawImage', 'layer', 0, 0]);
});

test('描き先の外なら何も描かない', () => {
    const { ctx, log, layers } = createFake({ width: 100, height: 100 });
    let called = 0;
    drawWithOpacity(ctx, 50, () => ({ minX: 500, minY: 500, maxX: 600, maxY: 600 }), () => { called += 1; });
    assert.equal(called, 0);
    assert.equal(layers.length, 0);
    assert.deepEqual(log, []);
});

test('描き先の幅か高さが0以下なら何も描かない', () => {
    const { ctx, log } = createFake({ width: 0, height: 100 });
    let called = 0;
    drawWithOpacity(ctx, 50, () => BOUNDS, () => { called += 1; });
    assert.equal(called, 0);
    assert.deepEqual(log, []);
});

/**
 * 落とし方の命令の並びを確かめる。
 * @param {Object} fake - createFake の戻り値。
 * @param {() => *} getBounds - 外枠を返す関数。
 * @returns {void}
 */
function assertFallback(fake, getBounds) {
    const { ctx, log } = fake;
    let target = null;
    drawWithOpacity(ctx, 50, getBounds, (t) => { target = t; log.push(['content']); });
    assert.equal(target, ctx);
    assert.deepEqual(log, [['save'], ['globalAlpha', 0.5], ['content'], ['restore']]);
}

test('落とし方：getTransformが無い', () => {
    assertFallback(createFake({ noGetTransform: true }), () => BOUNDS);
});

test('落とし方：ctx.canvasが無くOffscreenCanvasも無い(Node)', () => {
    assert.equal(typeof OffscreenCanvas, 'undefined');
    assertFallback(createFake({ noCanvas: true }), () => BOUNDS);
});

test('落とし方：createElementが投げる', () => {
    assertFallback(createFake({ throwCreate: true }), () => BOUNDS);
});

test('落とし方：getContextがnull', () => {
    assertFallback(createFake({ nullContext: true }), () => BOUNDS);
});

test('落とし方：外枠がnull・有限でない・min>max', () => {
    assertFallback(createFake(), () => null);
    assertFallback(createFake(), () => ({ minX: 0, minY: 0, maxX: Infinity, maxY: 1 }));
    assertFallback(createFake(), () => ({ minX: 0, minY: 0, maxX: NaN, maxY: 1 }));
    assertFallback(createFake(), () => ({ minX: 5, minY: 0, maxX: 1, maxY: 1 }));
});

test('落とし方：変換が有限でない', () => {
    assertFallback(createFake({ transform: { a: NaN, b: 0, c: 0, d: 1, e: 0, f: 0 } }), () => BOUNDS);
});
