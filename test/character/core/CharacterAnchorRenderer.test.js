/**
 * 責務: CharacterAnchorRendererの印・矢印・親のリンクの描き方を、偽のctxで検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { drawCharacterAnchors } from '../../../js/character/core/CharacterAnchorRenderer.js';

const COLORS = { mark: '#mark', outline: '#outline', link: '#link' };

/**
 * 呼ばれた操作を記録する偽のctxを作る。
 * @returns {Object} 偽のctx（`calls`に操作の記録）
 */
function createFakeCtx() {
    const calls = [];
    const ctx = { calls, strokeStyle: null, lineWidth: null, lineCap: null, lineJoin: null };
    for (const name of ['save', 'restore', 'beginPath', 'moveTo', 'lineTo', 'arc', 'stroke', 'setLineDash']) {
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
 * 印を作る。
 * @param {Object} [overrides] 上書きする値
 * @returns {Object} 印
 */
function mark(overrides = {}) {
    return { id: 'a1', x: 100, y: 50, angle: 0, linkX: 10, linkY: 20, ...overrides };
}

describe('drawCharacterAnchors 印と矢印', () => {
    it('縁取り（太い）→ 印（細い）の順に、同じ形を描く', () => {
        const ctx = createFakeCtx();
        drawCharacterAnchors(ctx, [mark()], { viewScale: 1, colors: COLORS, showLinks: false });
        const strokes = callsOf(ctx, 'stroke');
        assert.equal(strokes.length, 2);
        assert.equal(strokes[0].strokeStyle, '#outline');
        assert.equal(strokes[1].strokeStyle, '#mark');
        assert.ok(strokes[0].lineWidth > strokes[1].lineWidth);
    });

    it('0度は右向き：矢印の先は中心から画面上28px右', () => {
        const ctx = createFakeCtx();
        drawCharacterAnchors(ctx, [mark({ angle: 0 })], { viewScale: 1, colors: COLORS, showLinks: false });
        const lineTos = callsOf(ctx, 'lineTo');
        // 先頭の描き（縁取り）の1本目：中心 → 先
        assert.ok(Math.abs(lineTos[0].args[0] - 128) < 1e-9);
        assert.ok(Math.abs(lineTos[0].args[1] - 50) < 1e-9);
    });

    it('90度は下向き（時計回りが正）', () => {
        const ctx = createFakeCtx();
        drawCharacterAnchors(ctx, [mark({ angle: 90 })], { viewScale: 1, colors: COLORS, showLinks: false });
        const lineTos = callsOf(ctx, 'lineTo');
        assert.ok(Math.abs(lineTos[0].args[0] - 100) < 1e-9);
        assert.ok(Math.abs(lineTos[0].args[1] - 78) < 1e-9);
    });

    it('長さ・円の半径・線の太さは画面上一定（÷ viewScale）', () => {
        const ctx = createFakeCtx();
        drawCharacterAnchors(ctx, [mark({ angle: 0 })], { viewScale: 2, colors: COLORS, showLinks: false });
        const lineTos = callsOf(ctx, 'lineTo');
        assert.ok(Math.abs(lineTos[0].args[0] - 114) < 1e-9);
        const arcs = callsOf(ctx, 'arc');
        assert.equal(arcs[0].args[2], 2);
        const strokes = callsOf(ctx, 'stroke');
        assert.equal(strokes[1].lineWidth, 0.75);
    });

    it('印が無ければ何も描かない', () => {
        const ctx = createFakeCtx();
        drawCharacterAnchors(ctx, [], { viewScale: 1, colors: COLORS, showLinks: true });
        assert.equal(callsOf(ctx, 'stroke').length, 0);
    });
});

describe('drawCharacterAnchors 親のリンク', () => {
    it('showLinksなら印から親のリンクの先への点線を先に描く（刻みは画面上一定）', () => {
        const ctx = createFakeCtx();
        drawCharacterAnchors(ctx, [mark()], { viewScale: 2, colors: COLORS, showLinks: true });
        const strokes = callsOf(ctx, 'stroke');
        assert.equal(strokes.length, 3);
        assert.equal(strokes[0].strokeStyle, '#link');
        assert.equal(strokes[0].lineWidth, 0.5);
        const moveTos = callsOf(ctx, 'moveTo');
        assert.deepEqual(moveTos[0].args, [100, 50]);
        assert.deepEqual(callsOf(ctx, 'lineTo')[0].args, [10, 20]);
        assert.deepEqual(callsOf(ctx, 'setLineDash')[0].args[0], [2, 2]);
    });

    it('showLinksが偽なら点線を描かない', () => {
        const ctx = createFakeCtx();
        drawCharacterAnchors(ctx, [mark()], { viewScale: 1, colors: COLORS, showLinks: false });
        assert.equal(callsOf(ctx, 'stroke').filter((c) => c.strokeStyle === '#link').length, 0);
    });
});

describe('drawCharacterAnchors ctxの後始末', () => {
    it('saveとrestoreが対になる', () => {
        const ctx = createFakeCtx();
        drawCharacterAnchors(ctx, [mark(), mark({ id: 'a2' })], { viewScale: 1, colors: COLORS, showLinks: true });
        assert.equal(callsOf(ctx, 'save').length, 1);
        assert.equal(callsOf(ctx, 'restore').length, 1);
        assert.equal(ctx.calls[0].name, 'save');
        assert.equal(ctx.calls[ctx.calls.length - 1].name, 'restore');
    });
});

describe('drawCharacterAnchors 選んでいる・ホバーの強調', () => {
    const HIGHLIGHT_COLORS = { ...COLORS, selected: '#selected', hover: '#hover' };

    it('ホバーのアンカーは先に太い線（画面上7px）で同じ形を描く', () => {
        const ctx = createFakeCtx();
        drawCharacterAnchors(ctx, [mark({ id: 'a1' }), mark({ id: 'a2' })], { viewScale: 2, colors: HIGHLIGHT_COLORS, showLinks: false, hoveredCharacterAnchorId: 'a2' });
        const strokes = callsOf(ctx, 'stroke');
        assert.equal(strokes.length, 5);
        assert.equal(strokes[0].strokeStyle, '#hover');
        assert.equal(strokes[0].lineWidth, 3.5);
        assert.equal(strokes[1].strokeStyle, '#outline');
    });

    it('選んでいるアンカーの印・矢印は選択の色の少し太い線（画面上2.5px）、ほかは今のまま', () => {
        const ctx = createFakeCtx();
        drawCharacterAnchors(ctx, [mark({ id: 'a1' }), mark({ id: 'a2' })], { viewScale: 1, colors: HIGHLIGHT_COLORS, showLinks: false, selectedCharacterAnchorId: 'a2' });
        const strokes = callsOf(ctx, 'stroke');
        assert.equal(strokes.length, 4);
        assert.equal(strokes[2].strokeStyle, '#mark');
        assert.equal(strokes[2].lineWidth, 1.5);
        assert.equal(strokes[3].strokeStyle, '#selected');
        assert.equal(strokes[3].lineWidth, 2.5);
        assert.ok(strokes[1].lineWidth > strokes[3].lineWidth);
    });

    it('識別子を省く・nullなら強調しない（今の見た目）', () => {
        const ctx = createFakeCtx();
        drawCharacterAnchors(ctx, [mark()], { viewScale: 1, colors: HIGHLIGHT_COLORS, showLinks: false, selectedCharacterAnchorId: null, hoveredCharacterAnchorId: null });
        const strokes = callsOf(ctx, 'stroke');
        assert.equal(strokes.length, 2);
        assert.equal(strokes[1].strokeStyle, '#mark');
    });
});
