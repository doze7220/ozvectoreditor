/**
 * 責務: 書き出したJSの`draw`（`DRAW_SOURCE`）の不透明度の描き方が、エディタ側の正本`OpacityLayerRenderer.drawWithOpacity`と同じ命令の並びになることを、偽のctxの記録で検証する。
 * 書き出したJSはdata URLで動的importして呼ぶ。`globalThis`には代入しない。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { drawWithOpacity } from '../../../js/common/core/OpacityLayerRenderer.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';

const IDENTITY = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
const METHODS = [
    'beginPath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'ellipse', 'closePath', 'fill', 'stroke',
    'save', 'restore', 'clip', 'rect', 'setLineDash', 'transform', 'setTransform',
];
const PROPERTIES = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit', 'globalAlpha'];

/**
 * `createLinearGradient`が返す偽のグラデーション。メソッドをプロトタイプに持つので、`fillStyle`への代入の記録を`deepStrictEqual`で比べられる。
 */
class FakeGradient {
    #log;
    #prefix;

    /**
     * @param {Array<Array<*>>} log - 記録（共有）
     * @param {string} prefix - 記録の名前の前に付ける文字列
     */
    constructor(log, prefix) {
        this.#log = log;
        this.#prefix = prefix;
    }

    /**
     * 色の止まりを記録する。
     * @param {...*} args - 引数
     */
    addColorStop(...args) {
        this.#log.push([`${this.#prefix}addColorStop`, ...args]);
    }
}

/**
 * 命令・代入を同じ記録へ入れる偽のctxを作る。
 * @param {Array<Array<*>>} log - 記録（共有）
 * @param {string} prefix - 記録の名前の前に付ける文字列（画面外のキャンバスは`layer:`）
 * @returns {object} 偽のctx
 */
function createContext(log, prefix) {
    const ctx = {};
    for (const name of METHODS) {
        ctx[name] = (...args) => {
            log.push([prefix + name, ...args]);
        };
    }
    for (const name of PROPERTIES) {
        let current = name === 'globalAlpha' ? 1 : undefined;
        Object.defineProperty(ctx, name, {
            set(value) {
                current = value;
                log.push([`${prefix}set:${name}`, value]);
            },
            get() {
                return current;
            },
        });
    }
    ctx.createLinearGradient = (...args) => {
        log.push([`${prefix}createLinearGradient`, ...args]);
        return new FakeGradient(log, prefix);
    };
    return ctx;
}

/**
 * 描き先の偽のctxを作る。オプションで落とし方の道筋（getTransformなし・ctx.canvasなし・getContextがnull）にできる。
 * @param {object} [options] - width・height・transform・noGetTransform・noCanvas・nullContext・globalAlpha
 * @returns {{ctx: object, log: Array<Array<*>>}} 偽のctxと記録
 */
function createRecordingTarget(options = {}) {
    const { width = 400, height = 400, transform = IDENTITY, noGetTransform = false, noCanvas = false, nullContext = false } = options;
    const log = [];
    const ctx = createContext(log, '');
    if (options.globalAlpha !== undefined) {
        ctx.globalAlpha = options.globalAlpha;
        log.length = 0;
    }
    ctx.drawImage = (canvas, x, y) => {
        log.push(['drawImage', canvas.width, canvas.height, x, y]);
    };
    if (!noGetTransform) {
        ctx.getTransform = () => {
            log.push(['getTransform']);
            return transform;
        };
    }
    if (!noCanvas) {
        ctx.canvas = {
            width,
            height,
            ownerDocument: {
                createElement(tag) {
                    log.push(['createElement', tag]);
                    return { width: 0, height: 0, getContext: () => (nullContext ? null : createContext(log, 'layer:')) };
                },
            },
        };
    }
    return { ctx, log };
}

/**
 * スプライトデータからJSのテキストを組み立て、動的importして既定のexportを返す。
 * @param {object} spriteData - スプライトデータ
 * @returns {Promise<object>} 既定のexport
 */
async function importSprite(spriteData) {
    const text = CodeExporter.toModuleText(spriteData);
    const module = await import('data:text/javascript,' + encodeURIComponent(text));
    return module.default;
}

/**
 * 図形1つを、エディタ側の正本`drawWithOpacity`で描いた記録を返す。
 * @param {object} shape - 図形
 * @param {number} opacity - 不透明度
 * @param {object} options - 描き先のオプション
 * @returns {Array<Array<*>>} 記録
 */
function recordEditor(shape, opacity, options) {
    const { ctx, log } = createRecordingTarget(options);
    drawWithOpacity(ctx, opacity, () => SpriteSerializer.computeShapesBounds([shape]), (target) => shape.draw(target));
    return log;
}

/**
 * 図形1つを、書き出したJSの`draw`で描いた記録（外側の`save`・線の設定・`restore`を除く）を返す。
 * @param {object} shape - 図形
 * @param {number} opacity - 不透明度（100は要素へキーを書かない）
 * @param {object} options - 描き先のオプション
 * @returns {Promise<Array<Array<*>>>} 記録
 */
async function recordExported(shape, opacity, options) {
    const data = SpriteSerializer.serialize([{ kind: 'shape', shape, opacity }]);
    const sprite = await importSprite(data);
    const { ctx, log } = createRecordingTarget(options);
    sprite.draw(ctx);
    const start = log.findIndex((entry) => entry[0] === 'setLineDash') + 1;
    return log.slice(start, log.length - 1);
}

/**
 * 手で組み立てた描画要素を書き出したJSの`draw`で描いた記録（外側の前置き・`restore`を除く）を返す。
 * @param {Array<object>} elements - 描画要素
 * @param {object} options - 描き先のオプション
 * @returns {Promise<Array<Array<*>>>} 記録
 */
async function recordElements(elements, options) {
    const data = SpriteSerializer.serialize([]);
    data.elements = elements;
    const sprite = await importSprite(data);
    const { ctx, log } = createRecordingTarget(options);
    sprite.draw(ctx);
    const start = log.findIndex((entry) => entry[0] === 'setLineDash') + 1;
    return log.slice(start, log.length - 1);
}

const GRADIENT = {
    type: 'linear',
    stops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#0000ff' }],
    origin: { x: 10, y: 10 },
    unitX: { x: 30, y: 10 },
    unitY: { x: 10, y: 40 },
};

/**
 * 組み合わせに使う図形を作る（作るたびに新しいインスタンス）。
 * @returns {Array<{name: string, make: function(): object}>} 名前と作る関数
 */
function shapeCases() {
    return [
        { name: '線と塗り', make: () => new Rect(10, 10, 60, 50, '#112233', 4, '#445566') },
        { name: '線だけ', make: () => new Line(5, 5, 70, 40, '#112233', 3) },
        { name: '塗りだけ', make: () => new Rect(10, 10, 60, 50, null, 2, '#445566') },
        { name: 'グラデーションの塗り', make: () => new Rect(10, 10, 60, 50, '#112233', 2, '#445566', 'center', {}, GRADIENT) },
        { name: '内側の線', make: () => new Rect(10, 10, 60, 50, '#112233', 6, '#445566', 'inside') },
        { name: '外側の線', make: () => new Ellipse(10, 10, 60, 50, 'arc', '#112233', 6, '#445566', 'outside') },
    ];
}

const TRANSFORMS = [
    { name: '恒等', transform: IDENTITY },
    { name: '倍率2', transform: { a: 2, b: 0, c: 0, d: 2, e: 5, f: 7 } },
    { name: '回転', transform: { a: Math.cos(0.5), b: Math.sin(0.5), c: -Math.sin(0.5), d: Math.cos(0.5), e: 40, f: 10 } },
    { name: '縦横の倍率が違う', transform: { a: 3, b: 0, c: 0, d: 0.5, e: -10, f: 20 } },
];

describe('書き出したJSのdraw: 不透明度の描き方がエディタの正本と一致する', () => {
    for (const opacity of [100, 50, 0]) {
        for (const { name, make } of shapeCases()) {
            for (const { name: transformName, transform } of TRANSFORMS) {
                it(`不透明度${opacity}・${name}・${transformName}`, async () => {
                    const options = { transform };
                    assert.deepStrictEqual(await recordExported(make(), opacity, options), recordEditor(make(), opacity, options));
                });
            }
        }
    }

    it('50%は画面外のキャンバスへ描き、globalAlphaを掛けてdrawImageする（記録に画面外の命令がある）', async () => {
        const log = await recordExported(new Rect(10, 10, 60, 50, '#112233', 4, '#445566'), 50, {});
        assert.ok(log.some((entry) => entry[0] === 'createElement'));
        assert.ok(log.some((entry) => entry[0] === 'layer:fill'));
        assert.ok(log.some((entry) => entry[0] === 'drawImage'));
        assert.deepStrictEqual(log.filter((entry) => entry[0] === 'set:globalAlpha'), [['set:globalAlpha', 0.5]]);
    });

    it('呼ばれた時点のglobalAlphaに掛け合わせる', async () => {
        const options = { globalAlpha: 0.5 };
        const shape = () => new Rect(10, 10, 60, 50, '#112233', 4, '#445566');
        const exported = await recordExported(shape(), 50, options);
        assert.deepStrictEqual(exported, recordEditor(shape(), 50, options));
        assert.deepStrictEqual(exported.filter((entry) => entry[0] === 'set:globalAlpha'), [['set:globalAlpha', 0.25]]);
    });

    it('描き先の外にある図形は何も描かない', async () => {
        const options = { width: 20, height: 20, transform: { a: 1, b: 0, c: 0, d: 1, e: 500, f: 500 } };
        const exported = await recordExported(new Rect(10, 10, 60, 50, '#112233', 4, '#445566'), 50, options);
        assert.deepStrictEqual(exported, recordEditor(new Rect(10, 10, 60, 50, '#112233', 4, '#445566'), 50, options));
        assert.deepStrictEqual(exported, [['getTransform']]);
    });

    describe('落とし方', () => {
        const cases = [
            { name: 'getTransformなし', options: { noGetTransform: true } },
            { name: 'ctx.canvasなし（OffscreenCanvasもない環境）', options: { noCanvas: true } },
            { name: 'getContextがnull', options: { nullContext: true } },
        ];
        for (const { name, options } of cases) {
            it(`${name}: 例外を出さずglobalAlphaだけで描き、エディタと一致する`, async () => {
                const shape = () => new Rect(10, 10, 60, 50, '#112233', 4, '#445566');
                const exported = await recordExported(shape(), 50, options);
                assert.deepStrictEqual(exported, recordEditor(shape(), 50, options));
                assert.ok(exported.some((entry) => entry[0] === 'set:globalAlpha'));
                assert.equal(exported.some((entry) => entry[0] === 'drawImage'), false);
            });

            for (const opacity of [0, 100]) {
                it(`${name}: 不透明度${opacity}でもエディタと記録が一致する`, async () => {
                    const shape = () => new Rect(10, 10, 60, 50, '#112233', 4, '#445566');
                    const exported = await recordExported(shape(), opacity, options);
                    assert.deepStrictEqual(exported, recordEditor(shape(), opacity, options));
                });
            }
        }
    });

    it('layerBoundsが読めない要素は落とし方で描く（四つの有限の数でない・min>max）', async () => {
        const base = { kind: 'polyline', points: [{ x: 0, y: 0 }, { x: 10, y: 10 }], closed: false, strokeColor: '#000000', strokeWidth: 2, opacity: 50 };
        for (const layerBounds of [undefined, null, { minX: 0, minY: 0, maxX: 'x', maxY: 1 }, { minX: 5, minY: 0, maxX: 1, maxY: 1 }, { minX: 0, minY: 0, maxX: Infinity, maxY: 1 }]) {
            const log = await recordElements([{ ...base, layerBounds }], {});
            assert.equal(log.some((entry) => entry[0] === 'drawImage'), false);
            assert.deepStrictEqual(log.filter((entry) => entry[0] === 'set:globalAlpha'), [['set:globalAlpha', 0.5]]);
        }
    });
});

describe('書き出したJSのdraw: 100%の要素は今までと同じ命令', () => {
    it('opacityのキーが無い・100・受理しない値・compoundPathは直接描き、save・globalAlpha・getTransformに触れない', async () => {
        const element = { kind: 'polyline', points: [{ x: 0, y: 0 }, { x: 10, y: 10 }], closed: false, strokeColor: '#000000', strokeWidth: 2 };
        const compound = {
            kind: 'compoundPath',
            outlines: [{ kind: 'polyline', points: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], closed: true }],
            fillColor: '#ff0000',
            opacity: 30,
            layerBounds: { minX: 0, minY: 0, maxX: 10, maxY: 10 },
        };
        const reference = await recordElements([element], { noGetTransform: true });
        const forbidden = ['save', 'restore', 'set:globalAlpha', 'drawImage', 'createElement', 'getTransform', 'setTransform'];
        const assertDirect = (log, label) => {
            assert.deepStrictEqual(log.filter((entry) => forbidden.includes(entry[0]) || entry[0].startsWith('layer:')), [], label);
        };
        assertDirect(reference, 'reference');
        for (const opacity of [undefined, 100, 120, -1, 50.5, '50', null, NaN]) {
            const log = await recordElements([{ ...element, opacity }], {});
            assert.deepStrictEqual(log, reference, String(opacity));
            assertDirect(log, String(opacity));
        }
        assertDirect(await recordElements([compound], {}), 'compoundPath');
    });

    it('100%の図形の記録は、不透明度の処理を通らない図形のdrawの記録と同じ', async () => {
        const shape = () => new Line(5, 5, 70, 40, '#112233', 3);
        const direct = createRecordingTarget();
        shape().draw(direct.ctx);
        assert.deepStrictEqual(await recordExported(shape(), 100, {}), direct.log);
        assert.deepStrictEqual(await recordExported(shape(), 100, { noGetTransform: true }), direct.log);
    });

    it('draw(ctx)の外側は今までどおり（save・線の設定・restore）', async () => {
        const sprite = await importSprite(SpriteSerializer.serialize([]));
        const { ctx, log } = createRecordingTarget();
        sprite.draw(ctx);
        assert.deepStrictEqual(log, [
            ['save'],
            ['set:lineCap', 'butt'],
            ['set:lineJoin', 'miter'],
            ['set:miterLimit', 10],
            ['setLineDash', []],
            ['restore'],
        ]);
    });
});

describe('書き出したJSのdraw: 実行環境の外部の名前', () => {
    it('OffscreenCanvasはtypeofの確認の後でだけ参照する', () => {
        const text = CodeExporter.toModuleText(SpriteSerializer.serialize([]));
        const code = text.replace(/\/\*\*[\s\S]*?\*\//g, '');
        const guard = code.indexOf("typeof OffscreenCanvas === 'function'");
        const use = code.indexOf('new OffscreenCanvas(');
        assert.ok(guard !== -1 && use > guard);
        assert.equal(code.indexOf('OffscreenCanvas'), guard + 'typeof '.length);
        assert.equal(code.split('OffscreenCanvas').length - 1, 2);
        assert.equal(text.includes('document.createElement'), false);
        assert.equal(/\bwindow\b/.test(text.replace(/\/\*\*[\s\S]*?\*\//g, '')), false);
    });

    it('余白LAYER_MARGINはエディタ側の値を埋め込む', async () => {
        const { OPACITY_LAYER_MARGIN_PX } = await import('../../../js/common/core/OpacityLayerRenderer.js');
        const text = CodeExporter.toModuleText(SpriteSerializer.serialize([]));
        assert.ok(text.includes(`const LAYER_MARGIN = ${OPACITY_LAYER_MARGIN_PX};`));
    });

    it('ctx.canvasの無い偽のctxで50%の要素を描いても例外が出ない（OffscreenCanvasが無いNodeでも落とし方になる）', async () => {
        assert.equal(typeof OffscreenCanvas, 'undefined');
        const element = { kind: 'polyline', points: [{ x: 0, y: 0 }, { x: 10, y: 10 }], closed: false, strokeColor: '#000000', strokeWidth: 2, opacity: 50, layerBounds: { minX: 0, minY: 0, maxX: 10, maxY: 10 } };
        const log = await recordElements([element], { noCanvas: true });
        assert.equal(log.some((entry) => entry[0] === 'drawImage'), false);
        assert.deepStrictEqual(log.filter((entry) => entry[0] === 'set:globalAlpha'), [['set:globalAlpha', 0.5]]);
    });
});
