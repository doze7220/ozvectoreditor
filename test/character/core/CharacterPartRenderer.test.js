/**
 * 責務: CharacterPartRendererがパーツを描く手順（変換・描く単位・印・隠したパーツ・並びの順・薄い絵）を、記録する偽のctxで検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { drawCharacterParts, drawPlacementPreview, PLACEMENT_PREVIEW_OPACITY } from '../../../js/character/core/CharacterPartRenderer.js';
import { computePartMarkRect } from '../../../js/character/core/CharacterPartRules.js';
import { CANVAS_ART_STATUS, LOADING_ART, MISSING_ART } from '../../../js/character/core/CanvasArtRules.js';
import { DRAW_UNIT_KIND } from '../../../js/common/core/CompoundPathRules.js';

const COLORS = { missing: '#f00', empty: '#888' };

/**
 * 呼び出しを記録する偽のctxを作る（getTransformは持たない）。
 * @returns {{ctx: Object, log: Array<Array<*>>}} ctxと記録
 */
function createFakeCtx() {
    const log = [];
    const ctx = { globalAlpha: 1, strokeStyle: '', fillStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '' };
    for (const name of ['save', 'restore', 'transform', 'strokeRect', 'setLineDash']) {
        ctx[name] = (...args) => log.push([name, ...args]);
    }
    ctx.fillText = (text, x, y) => log.push(['fillText', text, x, y, ctx.fillStyle, ctx.font, ctx.textAlign]);
    return { ctx, log };
}

/**
 * 呼ばれたらlogへ印を残す図形を持つ、ready の絵の控えを作る。
 * @param {Array<Array<*>>} log 記録
 * @param {string} name 図形の名前
 * @returns {Object} 絵の控え
 */
function readyArt(log, name) {
    const shape = { draw: () => log.push(['draw', name]) };
    return {
        status: CANVAS_ART_STATUS.READY,
        shapes: [shape],
        units: [{ kind: DRAW_UNIT_KIND.SHAPE, shapes: [shape] }],
        shapeOpacities: new Map(),
        compoundPaths: [],
        clipLayers: [],
        bounds: { minX: 0, minY: 0, maxX: 10, maxY: 10 },
    };
}

/**
 * 描く材料を作る。
 * @param {Object<string, Object>} arts 識別子 → 絵の控え
 * @param {number} [viewScale] 倍率
 * @returns {Object} options
 */
function opts(arts, viewScale = 1) {
    return {
        resolveArt: (id) => arts[id] ?? MISSING_ART,
        viewScale,
        measureShapeBounds: () => null,
        measureGroupBounds: () => null,
        markColors: COLORS,
    };
}

/**
 * パーツを作る。
 * @param {string} canvasId 識別子
 * @param {Object} [extra] 上書き
 * @returns {Object} パーツ
 */
function part(canvasId, extra = {}) {
    return { canvasId, canvasName: `name-${canvasId}`, visible: true, x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false, ...extra };
}

describe('drawCharacterParts', () => {
    it('ready は save → transform → 描く単位 → restore の順に描く', () => {
        const { ctx, log } = createFakeCtx();
        drawCharacterParts(ctx, [part('a', { x: 30, y: 40 })], opts({ a: readyArt(log, 'A') }));
        assert.deepEqual(log, [['save'], ['transform', 1, 0, 0, 1, 30, 40], ['draw', 'A'], ['restore']]);
    });

    it('save と restore は対になる', () => {
        const { ctx, log } = createFakeCtx();
        const arts = {
            a: readyArt(log, 'A'),
            e: { ...readyArt(log, 'E'), status: CANVAS_ART_STATUS.EMPTY, units: [] },
        };
        drawCharacterParts(ctx, [part('a'), part('e'), part('zzz'), part('l')], opts({ ...arts, l: LOADING_ART }));
        const saves = log.filter((c) => c[0] === 'save').length;
        const restores = log.filter((c) => c[0] === 'restore').length;
        assert.equal(saves, restores);
    });

    it('隠したパーツは描かない', () => {
        const { ctx, log } = createFakeCtx();
        drawCharacterParts(ctx, [part('a', { visible: false }), part('m', { visible: false })], opts({ a: readyArt(log, 'A') }));
        assert.deepEqual(log, []);
    });

    it('loading は何も描かない', () => {
        const { ctx, log } = createFakeCtx();
        drawCharacterParts(ctx, [part('a')], opts({ a: LOADING_ART }));
        assert.deepEqual(log, []);
    });

    it('並びの順に描く（後ろほど手前）', () => {
        const { ctx, log } = createFakeCtx();
        drawCharacterParts(ctx, [part('a'), part('b')], opts({ a: readyArt(log, 'A'), b: readyArt(log, 'B') }));
        assert.deepEqual(log.filter((c) => c[0] === 'draw').map((c) => c[1]), ['A', 'B']);
    });

    it('missing は破線の四角と名前の文字を描く（四角は computePartMarkRect と同じ・倍率で大きさが変わる）', () => {
        for (const scale of [1, 2]) {
            const { ctx, log } = createFakeCtx();
            const p = part('gone', { x: 10, y: 20 });
            drawCharacterParts(ctx, [p], opts({}, scale));
            const rect = computePartMarkRect(p, scale);
            assert.deepEqual(log.find((c) => c[0] === 'strokeRect'), ['strokeRect', rect.x, rect.y, rect.width, rect.height]);
            assert.deepEqual(log.find((c) => c[0] === 'setLineDash'), ['setLineDash', [4 / scale, 3 / scale]]);
            const text = log.find((c) => c[0] === 'fillText');
            assert.equal(text[1], 'name-gone');
            assert.equal(text[2], rect.x + rect.width / 2);
            assert.ok(text[3] > rect.y + rect.height);
            assert.equal(text[4], COLORS.missing);
            assert.equal(text[5], `${11 / scale}px sans-serif`);
            assert.equal(text[6], 'center');
            assert.equal(log.filter((c) => c[0] === 'save').length, log.filter((c) => c[0] === 'restore').length);
        }
    });

    it('empty は細かい点線の四角だけを描く（文字なし）', () => {
        const { ctx, log } = createFakeCtx();
        const p = part('e', { x: 5, y: 6 });
        const art = { ...readyArt([], 'E'), status: CANVAS_ART_STATUS.EMPTY, units: [], bounds: null };
        drawCharacterParts(ctx, [p], opts({ e: art }, 2));
        const rect = computePartMarkRect(p, 2);
        assert.deepEqual(log.find((c) => c[0] === 'strokeRect'), ['strokeRect', rect.x, rect.y, rect.width, rect.height]);
        assert.deepEqual(log.find((c) => c[0] === 'setLineDash'), ['setLineDash', [0.5, 1.5]]);
        assert.equal(log.some((c) => c[0] === 'fillText'), false);
    });
});

describe('drawPlacementPreview', () => {
    it('ready は globalAlpha の落とし方で薄く描く（変換 → save → 描く単位 → restore）', () => {
        const { ctx, log } = createFakeCtx();
        let alphaInDraw = null;
        const art = readyArt(log, 'A');
        art.units[0].shapes[0].draw = () => {
            alphaInDraw = ctx.globalAlpha;
            log.push(['draw', 'A']);
        };
        drawPlacementPreview(ctx, [part('a', { x: 3, y: 4 })], opts({ a: art }));
        assert.equal(PLACEMENT_PREVIEW_OPACITY, 50);
        assert.equal(alphaInDraw, 0.5);
        assert.deepEqual(log.map((c) => c[0]), ['save', 'transform', 'save', 'draw', 'restore', 'restore']);
    });

    it('empty の印は描き、loading・missing・隠したパーツは描かない', () => {
        const { ctx, log } = createFakeCtx();
        const art = { ...readyArt([], 'E'), status: CANVAS_ART_STATUS.EMPTY, units: [], bounds: null };
        drawPlacementPreview(ctx, [part('l'), part('m'), part('e', { visible: false })], opts({ l: LOADING_ART, e: art }));
        assert.deepEqual(log, []);
        drawPlacementPreview(ctx, [part('e')], opts({ e: art }));
        assert.equal(log.filter((c) => c[0] === 'strokeRect').length, 1);
        assert.equal(log.some((c) => c[0] === 'fillText'), false);
    });
});
