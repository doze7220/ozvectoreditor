/**
 * 責務: DrawUnitRendererのdrawUnitが描く`clip`の単位（切り抜きのフォルダ1つ）の命令の並びを、偽のctxで検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawUnit } from '../../../js/common/core/DrawUnitRenderer.js';
import { drawWithOpacity } from '../../../js/common/core/OpacityLayerRenderer.js';
import { drawCompoundPath } from '../../../js/common/core/CompoundPathRenderer.js';
import { DRAW_UNIT_KIND } from '../../../js/common/core/CompoundPathRules.js';

const IDENTITY = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const BOUNDS = { minX: 10, minY: 10, maxX: 50, maxY: 50 };
const STYLE = { strokeColor: '#000', strokeWidth: 2, strokePosition: 'center', strokeCap: 'butt', strokeJoin: 'miter', fillColor: '#f00', fillGradient: null };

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
        clip: record('clip'),
        moveTo: record('moveTo'),
        lineTo: record('lineTo'),
        closePath: record('closePath'),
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
                const element = { tag: `layer${depth + 1}`, width: 0, height: 0 };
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
    return { ctx: createCtx(log, 0), log };
}

/**
 * draw と appendOutline が呼ばれたときに、描き先の深さつきで記録を残す偽の図形を作る。
 * @param {string} id - 図形のid
 * @param {Array} log - 記録の配列
 * @returns {Object} 偽の図形
 */
function createShape(id, log) {
    return {
        id,
        draw() { log.push(['draw', id]); },
        appendOutline(ctx) { ctx.moveTo(id, 0); ctx.lineTo(id, 1); ctx.closePath(); }
    };
}

/**
 * 図形1つの描く単位を作る。
 * @param {Object} shape - 図形
 * @returns {Object} 描く単位
 */
function shapeUnit(shape) {
    return { kind: DRAW_UNIT_KIND.SHAPE, shapes: [shape] };
}

/**
 * clip の描く単位を作る。
 * @param {Object} base - 一番下の描く単位
 * @param {Object[]} clipShapes - 形を貸す図形
 * @param {Object[]} units - 切り抜かれる描く単位
 * @returns {Object} clip の描く単位
 */
function clipUnit(base, clipShapes, units) {
    return { kind: DRAW_UNIT_KIND.CLIP, groupId: 'g', shapes: [...clipShapes, ...units.flatMap((u) => u.shapes)], base, clipShapes, units };
}

/**
 * 記録1件の命令名を返す（図形の draw の記録は 'draw'）。
 * @param {Array} record - 記録1件
 * @returns {string} 命令名
 */
function nameOf(record) {
    return record[0] === 'draw' ? 'draw' : record[1];
}

/**
 * 記録の中の save と restore の数が等しいことを確かめる。
 * @param {Array} log - 記録
 * @returns {void}
 */
function assertBalanced(log) {
    for (const depth of new Set(log.filter((r) => typeof r[0] === 'number').map((r) => r[0]))) {
        const saves = log.filter((r) => r[0] === depth && r[1] === 'save').length;
        const restores = log.filter((r) => r[0] === depth && r[1] === 'restore').length;
        assert.equal(saves, restores, `depth ${depth}`);
    }
}

test('clipの単位：base → save → beginPath → 輪郭 → clip(evenodd) → 子 → restore の並び', () => {
    const { ctx, log } = setup();
    const base = createShape('base', log);
    const top = createShape('top', log);
    drawUnit(ctx, clipUnit(shapeUnit(base), [base], [shapeUnit(top)]));
    assert.deepEqual(log, [
        ['draw', 'base'],
        [0, 'save'],
        [0, 'beginPath'],
        [0, 'moveTo', 'base', 0],
        [0, 'lineTo', 'base', 1],
        [0, 'closePath'],
        [0, 'clip', 'evenodd'],
        ['draw', 'top'],
        [0, 'restore']
    ]);
});

test('clipShapesが複数なら輪郭を全部足してから1回だけclipする', () => {
    const { ctx, log } = setup();
    const a = createShape('a', log);
    const b = createShape('b', log);
    const top = createShape('top', log);
    drawUnit(ctx, clipUnit(shapeUnit(a), [a, b], [shapeUnit(top)]));
    assert.equal(log.filter((r) => r[1] === 'clip').length, 1);
    assert.equal(log.filter((r) => r[1] === 'beginPath').length, 1);
    assert.equal(log.filter((r) => r[1] === 'moveTo').length, 2);
});

test('子が複数なら描画順に並ぶ', () => {
    const { ctx, log } = setup();
    const base = createShape('base', log);
    const t1 = createShape('t1', log);
    const t2 = createShape('t2', log);
    drawUnit(ctx, clipUnit(shapeUnit(base), [base], [shapeUnit(t1), shapeUnit(t2)]));
    const draws = log.filter((r) => r[0] === 'draw').map((r) => r[1]);
    assert.deepEqual(draws, ['base', 't1', 't2']);
    const clipIndex = log.findIndex((r) => r[1] === 'clip');
    assert.ok(log.findIndex((r) => r[0] === 'draw' && r[1] === 't1') > clipIndex);
    assert.ok(log.findIndex((r) => r[0] === 'draw' && r[1] === 'base') < log.findIndex((r) => r[1] === 'save'));
});

test('一番下が複合パス：drawCompoundPathの記録の後に、中の図形すべての輪郭でclipする', () => {
    const a = setup();
    const s1 = createShape('s1', a.log);
    const s2 = createShape('s2', a.log);
    const top = createShape('top', a.log);
    const compound = { kind: DRAW_UNIT_KIND.COMPOUND, groupId: 'c', shapes: [s1, s2], style: STYLE, baseEditable: true };
    drawUnit(a.ctx, clipUnit(compound, [s1, s2], [shapeUnit(top)]));

    const b = setup();
    drawCompoundPath(b.ctx, { ...compound, shapes: [createShape('s1', b.log), createShape('s2', b.log)] });
    assert.deepEqual(a.log.slice(0, b.log.length), b.log);
    const rest = a.log.slice(b.log.length);
    assert.deepEqual(rest.map(nameOf), ['save', 'beginPath', 'moveTo', 'lineTo', 'closePath', 'moveTo', 'lineTo', 'closePath', 'clip', 'draw', 'restore']);
    assert.deepEqual(rest.find((r) => r[1] === 'clip'), [0, 'clip', 'evenodd']);
});

test('一番下が50%の図形：一番下だけ画面外のキャンバスに描いて重ね、clipの後ろは最上位', () => {
    const { ctx, log } = setup();
    const base = createShape('base', log);
    const top = createShape('top', log);
    drawUnit(ctx, clipUnit(shapeUnit(base), [base], [shapeUnit(top)]), { shapeOpacities: new Map([[base, 50]]), measureShapeBounds: () => BOUNDS });

    const ref = setup();
    const refBase = createShape('base', ref.log);
    drawWithOpacity(ref.ctx, 50, () => BOUNDS, (t) => refBase.draw(t));
    assert.deepEqual(log.slice(0, ref.log.length), ref.log);
    assert.ok(log.some((r) => r[0] === 1));
    const after = log.slice(ref.log.length);
    assert.deepEqual(after.map(nameOf), ['save', 'beginPath', 'moveTo', 'lineTo', 'closePath', 'clip', 'draw', 'restore']);
    assert.ok(after.every((r) => r[0] === 0 || r[0] === 'draw'));
    assertBalanced(log);
});

test('clipの中のgroup：clipの後・restoreの前にdrawImageで重なる', () => {
    const { ctx, log } = setup();
    const base = createShape('base', log);
    const inner = createShape('inner', log);
    const group = { kind: DRAW_UNIT_KIND.GROUP, groupId: 'h', opacity: 50, shapes: [inner], units: [shapeUnit(inner)] };
    drawUnit(ctx, clipUnit(shapeUnit(base), [base], [group]), { measureGroupBounds: () => BOUNDS });
    const clipIndex = log.findIndex((r) => r[1] === 'clip');
    const imageIndex = log.findIndex((r) => r[1] === 'drawImage');
    const restoreIndex = log.map((r) => r[1]).lastIndexOf('restore');
    assert.ok(clipIndex >= 0 && imageIndex > clipIndex && restoreIndex > imageIndex);
    assert.equal(log[imageIndex][0], 0);
    assert.equal(log.find((r) => r[0] === 'draw' && r[1] === 'inner') !== undefined, true);
    assertBalanced(log);
});

test('groupの中のclip：画面外のキャンバスのctxの上でsave〜restoreされる', () => {
    const { ctx, log } = setup();
    const base = createShape('base', log);
    const top = createShape('top', log);
    const clip = clipUnit(shapeUnit(base), [base], [shapeUnit(top)]);
    const group = { kind: DRAW_UNIT_KIND.GROUP, groupId: 'h', opacity: 50, shapes: clip.shapes, units: [clip] };
    drawUnit(ctx, group, { measureGroupBounds: () => BOUNDS });
    const layered = log.filter((r) => r[0] === 1).map((r) => r[1]);
    assert.ok(layered.includes('clip'));
    assert.ok(layered.indexOf('save') < layered.indexOf('clip') && layered.indexOf('clip') < layered.lastIndexOf('restore'));
    assert.equal(log.some((r) => r[0] === 0 && r[1] === 'clip'), false);
    assertBalanced(log);
});

test('切り抜きの中の切り抜き：clipが入れ子になり、save/restoreが対になる', () => {
    const { ctx, log } = setup();
    const outerBase = createShape('ob', log);
    const innerBase = createShape('ib', log);
    const top = createShape('top', log);
    const inner = clipUnit(shapeUnit(innerBase), [innerBase], [shapeUnit(top)]);
    drawUnit(ctx, clipUnit(shapeUnit(outerBase), [outerBase], [inner]));
    const names = log.map((r) => (r[0] === 'draw' ? `draw:${r[1]}` : r[1]));
    assert.deepEqual(names.filter((n) => ['save', 'clip', 'restore'].includes(n) || n.startsWith('draw:')),
        ['draw:ob', 'save', 'clip', 'draw:ib', 'save', 'clip', 'draw:top', 'restore', 'restore']);
    assertBalanced(log);
});

test('描いた後にclipが残らない：saveとrestoreの数がそろい、最後はrestoreで終わる', () => {
    const { ctx, log } = setup();
    const base = createShape('base', log);
    const top = createShape('top', log);
    drawUnit(ctx, clipUnit(shapeUnit(base), [base], [shapeUnit(top)]));
    assertBalanced(log);
    assert.equal(log[log.length - 1][1], 'restore');
});
