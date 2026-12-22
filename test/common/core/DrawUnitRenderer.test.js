/**
 * 責務: DrawUnitRendererのdrawUnit（描く単位1つの描き方。図形・複合パス・フォルダの入れ子）の命令の並びを、偽のctxで検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawUnit } from '../../../js/common/core/DrawUnitRenderer.js';
import { drawWithOpacity } from '../../../js/common/core/OpacityLayerRenderer.js';
import { drawCompoundPath } from '../../../js/common/core/CompoundPathRenderer.js';
import { DRAW_UNIT_KIND } from '../../../js/common/core/CompoundPathRules.js';

const IDENTITY = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const BOUNDS = { minX: 10, minY: 10, maxX: 50, maxY: 50 };

/**
 * 命令を記録する偽の ctx を作る。画面外のキャンバスの偽の要素も同じ作り（ownerDocument を持つ）なので入れ子でも記録できる。
 * @param {Array} log - 記録の配列（描き先の深さを先頭に付ける）
 * @param {number} depth - 描き先の深さ（0＝最上位）
 * @returns {Object} 偽の ctx
 */
function createCtx(log, depth) {
    let alpha = 1;
    const record = (name) => (...args) => { log.push([depth, name, ...args]); };
    const ctx = {
        save: record('save'),
        restore: record('restore'),
        setTransform: record('setTransform'),
        beginPath: record('beginPath'),
        fill: record('fill'),
        stroke: record('stroke'),
        getTransform: () => IDENTITY,
        drawImage(canvas, x, y) { log.push([depth, 'drawImage', canvas.tag, x, y]); },
        set globalAlpha(v) { alpha = v; log.push([depth, 'globalAlpha', v]); },
        get globalAlpha() { return alpha; },
        set fillStyle(v) { log.push([depth, 'fillStyle', v]); },
        set strokeStyle(v) { log.push([depth, 'strokeStyle', v]); },
        set lineWidth(v) { log.push([depth, 'lineWidth', v]); },
        set lineCap(v) { log.push([depth, 'lineCap', v]); },
        set lineJoin(v) { log.push([depth, 'lineJoin', v]); }
    };
    ctx.canvas = {
        width: 200,
        height: 200,
        ownerDocument: {
            createElement() {
                const element = {
                    tag: `layer${depth + 1}`,
                    width: 0,
                    height: 0,
                    getContext() { return createCtx(log, depth + 1); }
                };
                element.getContext = () => {
                    const layerCtx = createCtx(log, depth + 1);
                    layerCtx.canvas.width = element.width;
                    layerCtx.canvas.height = element.height;
                    return layerCtx;
                };
                return element;
            }
        }
    };
    return ctx;
}

/**
 * 最上位の偽の ctx と記録を作る。
 * @returns {{ctx: Object, log: Array}} 偽の ctx と記録
 */
function setup() {
    const log = [];
    const ctx = createCtx(log, 0);
    return { ctx, log };
}

/**
 * 図形の draw が呼ばれたときに描き先の記録（命令の並びの中の位置）を残す偽の図形を作る。
 * @param {string} id - 図形のid
 * @param {Array} log - 記録の配列
 * @returns {Object} 偽の図形
 */
function createMarkShape(id, log) {
    return {
        id,
        draw() { log.push(['draw', id]); },
        appendOutline() {}
    };
}

test('図形1つの単位：drawWithOpacity＋shape.drawを直接呼んだ記録と同じ（100%・50%）', () => {
    for (const opacity of [undefined, 50]) {
        const a = setup();
        const shapeA = createMarkShape('s', a.log);
        const unit = { kind: DRAW_UNIT_KIND.SHAPE, shapes: [shapeA] };
        drawUnit(a.ctx, unit, { shapeOpacities: new Map(opacity === undefined ? [] : [[shapeA, opacity]]), measureShapeBounds: () => BOUNDS });

        const b = setup();
        const shapeB = createMarkShape('s', b.log);
        drawWithOpacity(b.ctx, opacity, () => BOUNDS, (t) => shapeB.draw(t));
        assert.deepEqual(a.log, b.log, String(opacity));
    }
});

test('複合パスの単位：drawCompoundPathを直接呼んだ記録と同じ', () => {
    const style = { strokeColor: '#000', strokeWidth: 2, strokePosition: 'center', strokeCap: 'butt', strokeJoin: 'miter', fillColor: '#f00', fillGradient: null };
    const a = setup();
    const unit = { kind: DRAW_UNIT_KIND.COMPOUND, groupId: 'g', shapes: [createMarkShape('s', a.log)], style, baseEditable: true };
    drawUnit(a.ctx, unit);
    const b = setup();
    drawCompoundPath(b.ctx, unit);
    assert.deepEqual(a.log, b.log);
    assert.ok(a.log.length > 0);
});

test('50%のgroup：画面外のキャンバスに中を描いてglobalAlpha0.5でdrawImageし、measureGroupBoundsに単位が渡る', () => {
    const { ctx, log } = setup();
    const s1 = createMarkShape('s1', log);
    const s2 = createMarkShape('s2', log);
    const unit = {
        kind: DRAW_UNIT_KIND.GROUP, groupId: 'g', opacity: 50, shapes: [s1, s2],
        units: [{ kind: DRAW_UNIT_KIND.SHAPE, shapes: [s1] }, { kind: DRAW_UNIT_KIND.SHAPE, shapes: [s2] }]
    };
    let measured = null;
    drawUnit(ctx, unit, { measureGroupBounds: (u) => { measured = u; return BOUNDS; } });
    assert.equal(measured, unit);
    const draws = log.filter((e) => e[0] === 'draw');
    assert.deepEqual(draws, [['draw', 's1'], ['draw', 's2']]);
    const alphaEntry = log.find((e) => e[1] === 'globalAlpha');
    assert.deepEqual(alphaEntry, [0, 'globalAlpha', 0.5]);
    assert.ok(log.some((e) => e[0] === 0 && e[1] === 'drawImage' && e[2] === 'layer1'));
    // 図形の draw は最上位の ctx には描かない（画面外のキャンバスの中）
    const drawIndex = log.findIndex((e) => e[0] === 'draw');
    const imageIndex = log.findIndex((e) => e[1] === 'drawImage');
    assert.ok(drawIndex < imageIndex);
});

test('入れ子のgroup：内側も画面外のキャンバスの中で同じ描き方になる', () => {
    const { ctx, log } = setup();
    const s1 = createMarkShape('s1', log);
    const inner = {
        kind: DRAW_UNIT_KIND.GROUP, groupId: 'in', opacity: 20, shapes: [s1],
        units: [{ kind: DRAW_UNIT_KIND.SHAPE, shapes: [s1] }]
    };
    const outer = { kind: DRAW_UNIT_KIND.GROUP, groupId: 'out', opacity: 50, shapes: [s1], units: [inner] };
    drawUnit(ctx, outer, { measureGroupBounds: () => BOUNDS });
    const images = log.filter((e) => e[1] === 'drawImage');
    assert.deepEqual(images.map((e) => [e[0], e[2]]), [[1, 'layer2'], [0, 'layer1']]);
    const alphas = log.filter((e) => e[1] === 'globalAlpha');
    assert.deepEqual(alphas.map((e) => [e[0], e[2]]), [[1, 0.2], [0, 0.5]]);
});

test('50%の図形を入れた50%のgroup：図形の分と外の分がそれぞれ掛かる', () => {
    const { ctx, log } = setup();
    const s1 = createMarkShape('s1', log);
    const unit = {
        kind: DRAW_UNIT_KIND.GROUP, groupId: 'g', opacity: 50, shapes: [s1],
        units: [{ kind: DRAW_UNIT_KIND.SHAPE, shapes: [s1] }]
    };
    drawUnit(ctx, unit, { shapeOpacities: new Map([[s1, 50]]), measureShapeBounds: () => BOUNDS, measureGroupBounds: () => BOUNDS });
    const alphas = log.filter((e) => e[1] === 'globalAlpha');
    assert.deepEqual(alphas.map((e) => e[2]), [0.5, 0.5]);
    assert.deepEqual(alphas.map((e) => e[0]), [1, 0]);
});

test('0%のgroupは何も描かない', () => {
    const { ctx, log } = setup();
    const s1 = createMarkShape('s1', log);
    const unit = {
        kind: DRAW_UNIT_KIND.GROUP, groupId: 'g', opacity: 0, shapes: [s1],
        units: [{ kind: DRAW_UNIT_KIND.SHAPE, shapes: [s1] }]
    };
    drawUnit(ctx, unit, { measureGroupBounds: () => BOUNDS });
    assert.deepEqual(log, []);
});

test('知らないkindは何もしない', () => {
    const { ctx, log } = setup();
    drawUnit(ctx, { kind: 'unknown', shapes: [] });
    assert.deepEqual(log, []);
});

test('描いた後に変換・globalAlphaが残らない（saveとrestoreの数がそろう）', () => {
    const { ctx, log } = setup();
    const s1 = createMarkShape('s1', log);
    const inner = {
        kind: DRAW_UNIT_KIND.GROUP, groupId: 'in', opacity: 20, shapes: [s1],
        units: [{ kind: DRAW_UNIT_KIND.SHAPE, shapes: [s1] }]
    };
    const outer = { kind: DRAW_UNIT_KIND.GROUP, groupId: 'out', opacity: 50, shapes: [s1], units: [inner] };
    drawUnit(ctx, outer, { measureGroupBounds: () => BOUNDS });
    for (const depth of [0, 1]) {
        const saves = log.filter((e) => e[0] === depth && e[1] === 'save').length;
        const restores = log.filter((e) => e[0] === depth && e[1] === 'restore').length;
        assert.equal(saves, restores, `depth ${depth}`);
        assert.equal(saves, 1, `depth ${depth}`);
    }
});
