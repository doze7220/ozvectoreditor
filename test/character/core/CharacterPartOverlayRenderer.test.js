/**
 * 責務: CharacterPartOverlayRendererの選択の枠・ホバー・中心の印の描き方を、偽のctxで検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { drawPartSelectionFrames, drawPartHover, drawPartTransformPivot } from '../../../js/character/core/CharacterPartOverlayRenderer.js';
import { CANVAS_ART_STATUS } from '../../../js/character/core/CanvasArtRules.js';
import { PART_MARK_SIZE_PX } from '../../../js/character/core/CharacterPartRules.js';

const COLORS = { selectionFrame: '#frame', markHover: '#hover' };

/**
 * 呼ばれた操作を記録する偽のctxを作る。
 * @returns {Object} 偽のctx（`calls`に操作の記録）
 */
function createFakeCtx() {
    const calls = [];
    const ctx = { calls, strokeStyle: null, lineWidth: null };
    for (const name of ['save', 'restore', 'beginPath', 'moveTo', 'lineTo', 'closePath', 'stroke', 'transform', 'setLineDash', 'strokeRect']) {
        ctx[name] = (...args) => calls.push({ name, args, strokeStyle: ctx.strokeStyle, lineWidth: ctx.lineWidth });
    }
    return ctx;
}

/**
 * ある操作名の記録だけを取り出す。
 * @param {Object} ctx 偽のctx
 * @param {string} name 操作名
 * @returns {Array<Object>} 記録
 */
function callsOf(ctx, name) {
    return ctx.calls.filter((c) => c.name === name);
}

/**
 * パーツを作る。
 * @param {string} canvasId キャンバスの識別子
 * @param {number} x X
 * @param {number} y Y
 * @param {boolean} [visible=true] 表示
 * @returns {Object} パーツ
 */
function part(canvasId, x, y, visible = true) {
    return { id: `p-${canvasId}`, canvasId, canvasName: canvasId, visible, x, y, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false };
}

/**
 * `ready`の絵の控えを作る。
 * @param {Array<Object>} shapes 図形
 * @returns {Object} 絵の控え
 */
function readyArt(shapes = []) {
    return { status: CANVAS_ART_STATUS.READY, shapes, geometryBounds: { minX: 0, minY: 0, maxX: 10, maxY: 20 } };
}

/**
 * 絵の控えの引き方を作る。
 * @param {Object} arts キャンバスの識別子 → 絵の控え
 * @returns {function(string): Object} resolveArt
 */
function resolverOf(arts) {
    return (id) => arts[id];
}

describe('drawPartSelectionFrames', () => {
    it('ready は4点の閉じた線を画面上1pxの太さ・枠の色で描く（位置ずれを反映）', () => {
        const ctx = createFakeCtx();
        drawPartSelectionFrames(ctx, [part('a', 100, 50)], { resolveArt: resolverOf({ a: readyArt() }), viewScale: 2, colors: COLORS });
        assert.deepEqual(callsOf(ctx, 'moveTo').map((c) => c.args), [[100, 50]]);
        assert.deepEqual(callsOf(ctx, 'lineTo').map((c) => c.args), [[110, 50], [110, 70], [100, 70]]);
        assert.equal(callsOf(ctx, 'closePath').length, 1);
        const stroke = callsOf(ctx, 'stroke');
        assert.equal(stroke.length, 1);
        assert.equal(stroke[0].lineWidth, 0.5);
        assert.equal(stroke[0].strokeStyle, '#frame');
    });

    it('傾けたパーツの選択の枠は変換した4つの角を結ぶ', () => {
        const ctx = createFakeCtx();
        const p = { ...part('a', 100, 50), rotation: 90 };
        drawPartSelectionFrames(ctx, [p], { resolveArt: resolverOf({ a: readyArt() }), viewScale: 1, colors: COLORS });
        // (x, y) → (-y, x) + (100, 50)
        assert.deepEqual(callsOf(ctx, 'moveTo').map((c) => c.args), [[100, 50]]);
        assert.deepEqual(callsOf(ctx, 'lineTo').map((c) => c.args), [[100, 60], [80, 60], [80, 50]]);
    });

    it('隠したパーツ・loading は描かない', () => {
        const ctx = createFakeCtx();
        drawPartSelectionFrames(
            ctx,
            [part('a', 0, 0, false), part('b', 0, 0)],
            { resolveArt: resolverOf({ a: readyArt(), b: { status: CANVAS_ART_STATUS.LOADING, shapes: [] } }), viewScale: 1, colors: COLORS }
        );
        assert.equal(callsOf(ctx, 'stroke').length, 0);
    });

    it('印のパーツは印の四角の枠を描く', () => {
        const ctx = createFakeCtx();
        drawPartSelectionFrames(ctx, [part('a', 0, 0)], { resolveArt: resolverOf({ a: { status: CANVAS_ART_STATUS.EMPTY, shapes: [] } }), viewScale: 1, colors: COLORS });
        const half = PART_MARK_SIZE_PX / 2;
        assert.deepEqual(callsOf(ctx, 'moveTo').map((c) => c.args), [[-half, -half]]);
        assert.equal(callsOf(ctx, 'stroke').length, 1);
    });

    it('save と restore が対', () => {
        const ctx = createFakeCtx();
        drawPartSelectionFrames(ctx, [part('a', 0, 0)], { resolveArt: resolverOf({ a: readyArt() }), viewScale: 1, colors: COLORS });
        assert.equal(callsOf(ctx, 'save').length, callsOf(ctx, 'restore').length);
    });
});

describe('drawPartTransformPivot', () => {
    it('中心に画面上一定の大きさの十字と丸を、枠の色・画面上1pxで描く', () => {
        const ctx = createFakeCtx();
        ctx.arc = (...args) => ctx.calls.push({ name: 'arc', args, strokeStyle: ctx.strokeStyle, lineWidth: ctx.lineWidth });
        drawPartTransformPivot(ctx, { x: 10, y: 20 }, { resolveArt: resolverOf({}), viewScale: 2, colors: COLORS });
        assert.deepEqual(callsOf(ctx, 'moveTo').map((c) => c.args), [[7, 20], [10, 17]]);
        assert.deepEqual(callsOf(ctx, 'lineTo').map((c) => c.args), [[13, 20], [10, 23]]);
        const arcs = callsOf(ctx, 'arc');
        assert.equal(arcs.length, 1);
        assert.deepEqual(arcs[0].args, [10, 20, 1.5, 0, Math.PI * 2]);
        for (const stroke of callsOf(ctx, 'stroke')) {
            assert.equal(stroke.strokeStyle, '#frame');
            assert.equal(stroke.lineWidth, 0.5);
        }
        assert.equal(callsOf(ctx, 'save').length, callsOf(ctx, 'restore').length);
    });
});

describe('drawPartHover', () => {
    it('ready は変換を当てて図形の drawHover を倍率つきで呼ぶ', () => {
        const ctx = createFakeCtx();
        const hoverCalls = [];
        const shape = { drawHover: (c, scale) => hoverCalls.push({ c, scale }) };
        drawPartHover(ctx, part('a', 30, 40), { resolveArt: resolverOf({ a: readyArt([shape]) }), viewScale: 4, colors: COLORS });
        assert.deepEqual(callsOf(ctx, 'transform').map((c) => c.args), [[1, 0, 0, 1, 30, 40]]);
        assert.equal(hoverCalls.length, 1);
        assert.equal(hoverCalls[0].c, ctx);
        assert.equal(hoverCalls[0].scale, 4);
        assert.equal(callsOf(ctx, 'save').length, callsOf(ctx, 'restore').length);
    });

    it('変換の倍率が入っても、drawHover の倍率に √(scaleX·scaleY) を掛けて画面上の太さを保つ', () => {
        const ctx = createFakeCtx();
        const hoverCalls = [];
        const shape = { drawHover: (c, scale) => hoverCalls.push(scale) };
        const p = { ...part('a', 0, 0), scaleX: 4, scaleY: 1, rotation: 90 };
        drawPartHover(ctx, p, { resolveArt: resolverOf({ a: readyArt([shape]) }), viewScale: 3, colors: COLORS });
        assert.deepEqual(callsOf(ctx, 'transform').map((c) => c.args), [[0, 4, -1, 0, 0, 0]]);
        assert.deepEqual(hoverCalls, [6]);
    });

    it('empty・missing は印の四角をホバーの色・画面上一定の太さで縁取る', () => {
        for (const status of [CANVAS_ART_STATUS.EMPTY, CANVAS_ART_STATUS.MISSING]) {
            const ctx = createFakeCtx();
            drawPartHover(ctx, part('a', 0, 0), { resolveArt: resolverOf({ a: { status, shapes: [] } }), viewScale: 2, colors: COLORS });
            const rects = callsOf(ctx, 'strokeRect');
            assert.equal(rects.length, 1);
            assert.equal(rects[0].strokeStyle, '#hover');
            assert.equal(rects[0].lineWidth, 0.5);
            assert.equal(rects[0].args[2], PART_MARK_SIZE_PX / 2);
            assert.equal(callsOf(ctx, 'save').length, callsOf(ctx, 'restore').length);
        }
    });

    it('loading・隠したパーツは何も描かない', () => {
        const ctx = createFakeCtx();
        drawPartHover(ctx, part('a', 0, 0), { resolveArt: resolverOf({ a: { status: CANVAS_ART_STATUS.LOADING, shapes: [] } }), viewScale: 1, colors: COLORS });
        drawPartHover(ctx, part('b', 0, 0, false), { resolveArt: resolverOf({ b: readyArt([{ drawHover() { throw new Error('呼ばれない'); } }]) }), viewScale: 1, colors: COLORS });
        assert.equal(ctx.calls.length, 0);
    });
});
