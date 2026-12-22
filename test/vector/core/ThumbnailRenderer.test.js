/**
 * 責務: ThumbnailRenderer（図形1つのサムネイル描画）の振る舞いを、偽のcanvas・図形を使い公開APIのみで検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { drawThumbnail } from '../../../js/vector/core/ThumbnailRenderer.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Path } from '../../../js/common/shapes/Path.js';

/**
 * 2点を結ぶ開いたパス（頂点2つ・`'bezier'`の区間1つ）を作る。引っ張る点は始点→終点を3等分する点（曲線の図形の例だった形と同じ）。
 * @param {number} x1 - 始点X
 * @param {number} y1 - 始点Y
 * @param {number} x2 - 終点X
 * @param {number} y2 - 終点Y
 * @param {string|null} [strokeColor='#000000'] - 線の色
 * @param {number} [strokeWidth=2] - 線の太さ
 * @param {string|null} [fillColor=null] - 塗りの色
 * @returns {Path} 開いたパス
 */
function makeBezierLine(x1, y1, x2, y2, strokeColor = '#000000', strokeWidth = 2, fillColor = null) {
    const segment = {
        kind: 'bezier',
        control1: { x: x1 + (x2 - x1) / 3, y: y1 + (y2 - y1) / 3 },
        control2: { x: x1 + (x2 - x1) * 2 / 3, y: y1 + (y2 - y1) * 2 / 3 },
    };
    return new Path([{ x: x1, y: y1 }, { x: x2, y: y2 }], false, strokeColor, strokeWidth, fillColor, [segment]);
}

/**
 * 呼び出しを記録する偽のcanvasを作る。
 * @param {Array<Array>} log 記録先
 * @returns {Object} 偽のcanvas
 */
function createFakeCanvas(log) {
    const ctx = {
        setTransform: (...args) => log.push(['setTransform', ...args]),
    };
    return {
        width: 0,
        height: 0,
        getContext: (kind) => {
            log.push(['getContext', kind]);
            return ctx;
        },
        ctx,
    };
}

/**
 * 偽の図形を作る（createTransformedで写しを返し、写しのdrawで記録する）。
 * @param {Array<Array>} log 記録先
 * @param {number} strokeWidth 線の太さ
 * @returns {Object} 偽の図形（`copies`に作った写しが入る）
 */
function createFakeShape(log, strokeWidth) {
    const shape = {
        strokeWidth,
        copies: [],
        transforms: [],
        createTransformed(transform) {
            shape.transforms.push(transform);
            const copy = {
                strokeWidth,
                draw(ctx) { log.push(['draw', copy.strokeWidth, ctx]); },
            };
            shape.copies.push(copy);
            return copy;
        },
        draw() { throw new Error('元の図形は描かない'); },
    };
    return shape;
}

describe('drawThumbnail', () => {
    it('内部バッファを22×pixelRatioの正方形にし、収める変換を設定して写しを描く', () => {
        const log = [];
        const canvas = createFakeCanvas(log);
        const shape = createFakeShape(log, 4);
        drawThumbnail(canvas, shape, { minX: 0, minY: 0, maxX: 12, maxY: 12 }, 2);
        assert.equal(canvas.width, 44);
        assert.equal(canvas.height, 44);
        assert.deepEqual(log[1], ['setTransform', 3, 0, 0, 3, 4, 4]);
        assert.equal(log[2][0], 'draw');
        assert.equal(log[2][1], 4);
        assert.equal(log[2][2], canvas.ctx);
    });

    it('写しは恒等変換で作り、元の図形のstrokeWidthは書き換えない', () => {
        const log = [];
        const canvas = createFakeCanvas(log);
        const shape = createFakeShape(log, 0.1);
        drawThumbnail(canvas, shape, { minX: 0, minY: 0, maxX: 48, maxY: 48 }, 1);
        assert.deepEqual(shape.transforms[0], { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
        assert.equal(Object.isFrozen(shape.transforms[0]), true);
        assert.equal(shape.strokeWidth, 0.1);
        // scale = 18/48 = 0.375、枠上で0.0375pxなので 1/scale = 8/3
        assert.equal(shape.copies[0].strokeWidth, 1 / 0.375);
    });

    it('外枠が求められなければ描かずバッファだけ作り直す', () => {
        const log = [];
        const canvas = createFakeCanvas(log);
        const shape = createFakeShape(log, 1);
        drawThumbnail(canvas, shape, null, 1);
        assert.equal(canvas.width, 22);
        assert.equal(shape.copies.length, 0);
        assert.deepEqual(log, []);
    });

    it('pixelRatioが極端に小さくてもバッファは1以上', () => {
        const log = [];
        const canvas = createFakeCanvas(log);
        drawThumbnail(canvas, createFakeShape(log, 1), null, 0.001);
        assert.equal(canvas.width, 1);
        assert.equal(canvas.height, 1);
    });
});

/**
 * 2Dコンテキストのメソッド呼び出しを名前順に記録する偽のcanvasを作る（プロパティの代入は受け流す）。
 * @param {Array<string>} calls 呼び出したメソッド名の記録先
 * @returns {Object} 偽のcanvas
 */
function createRecordingCanvas(calls) {
    const ctx = new Proxy({}, {
        get: (_target, name) => (...args) => { calls.push(String(name)); return args; },
        set: () => true,
    });
    return { width: 0, height: 0, getContext: () => ctx };
}

/**
 * 不透明度の確認用の偽のcanvasを作る（描き先と画面外のキャンバスの呼び出しを`log`へ記録する）。
 * @param {Array<Array>} log 記録先
 * @returns {Object} 偽のcanvas（`ctx`・`layerCtx`・`layers`を持つ）
 */
function createOpacityCanvas(log) {
    const layers = [];
    const layerCtx = {
        setTransform: (...args) => log.push(['layer.setTransform', ...args]),
    };
    const ctx = {
        globalAlpha: 1,
        setTransform: (...args) => log.push(['setTransform', ...args]),
        getTransform: () => ({ a: 2, b: 0, c: 0, d: 2, e: 3, f: 4 }),
        save: () => log.push(['save']),
        restore: () => log.push(['restore']),
        drawImage: (...args) => log.push(['drawImage', ctx.globalAlpha, ...args]),
    };
    ctx.canvas = {
        width: 56,
        height: 56,
        ownerDocument: {
            createElement: () => {
                const layer = { width: 0, height: 0, getContext: () => layerCtx };
                layers.push(layer);
                return layer;
            },
        },
    };
    return { width: 0, height: 0, getContext: () => ctx, ctx, layerCtx, layers };
}

describe('drawThumbnail: 不透明度', () => {
    const bounds = { minX: 0, minY: 0, maxX: 12, maxY: 12 };

    it('不透明度を省いたときと100のときは、今までと同じ命令（save・globalAlphaを足さず直接描く）', () => {
        const logOmitted = [];
        drawThumbnail(createFakeCanvas(logOmitted), createFakeShape(logOmitted, 4), bounds, 2);
        const logFull = [];
        drawThumbnail(createFakeCanvas(logFull), createFakeShape(logFull, 4), bounds, 2, 100);
        assert.deepEqual(logOmitted.map((entry) => entry[0]), ['getContext', 'setTransform', 'draw']);
        assert.deepEqual(logFull.map((entry) => entry[0]), ['getContext', 'setTransform', 'draw']);
    });

    it('50のときは画面外のキャンバスへ100%で描き、globalAlpha0.5でdrawImageする', () => {
        const log = [];
        const canvas = createOpacityCanvas(log);
        const shape = createFakeShape(log, 4);
        drawThumbnail(canvas, shape, bounds, 2, 50);
        const draw = log.find((entry) => entry[0] === 'draw');
        assert.equal(draw[2], canvas.layerCtx);
        assert.equal(canvas.layers.length, 1);
        const image = log.find((entry) => entry[0] === 'drawImage');
        assert.equal(image[1], 0.5);
        assert.equal(image[2], canvas.layers[0]);
        const names = log.map((entry) => entry[0]);
        assert.ok(names.indexOf('save') < names.indexOf('drawImage') && names.indexOf('drawImage') < names.indexOf('restore'));
    });

    it('0のときは何も描かない', () => {
        const log = [];
        const canvas = createOpacityCanvas(log);
        drawThumbnail(canvas, createFakeShape(log, 4), bounds, 2, 0);
        assert.equal(log.some((entry) => entry[0] === 'draw'), false);
        assert.equal(log.some((entry) => entry[0] === 'drawImage'), false);
        assert.equal(canvas.layers.length, 0);
    });
});

describe('drawThumbnail: 実際の図形', () => {
    const shapes = {
        rect: () => new Rect(0, 0, 40, 30, '#000000', 2, '#ff0000'),
        line: () => new Line(0, 0, 40, 30, '#000000', 2),
        circle: () => new Ellipse(0, 0, 40, 40, 'circle', '#000000', 2, '#00ff00'),
        curve: () => makeBezierLine(0, 0, 40, 30, '#000000', 2),
        path: () => new Path([{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 20, y: 30 }], true, '#000000', 2, '#0000ff'),
    };

    for (const [name, create] of Object.entries(shapes)) {
        it(`${name}を描き、元の図形のtoJSON()は変わらない`, () => {
            const calls = [];
            const canvas = createRecordingCanvas(calls);
            const shape = create();
            const before = JSON.stringify(shape.toJSON());
            const bounds = SpriteSerializer.computeShapesBounds([shape]);
            drawThumbnail(canvas, shape, bounds, 1);
            assert.equal(canvas.width, 22);
            assert.equal(calls[0], 'setTransform');
            assert.ok(calls.includes('stroke') || calls.includes('fill'));
            assert.equal(JSON.stringify(shape.toJSON()), before);
        });
    }

    it('線も塗りもない図形では何も描かない', () => {
        const calls = [];
        const canvas = createRecordingCanvas(calls);
        const shape = new Rect(0, 0, 40, 30, null, 2, null);
        const bounds = SpriteSerializer.computeShapesBounds([shape]);
        drawThumbnail(canvas, shape, bounds, 1);
        assert.equal(calls.includes('stroke'), false);
        assert.equal(calls.includes('fill'), false);
        assert.equal(calls.includes('beginPath'), false);
    });
});
