/**
 * 責務: 塗りのグラデーションについて、エディタの描画（図形の`draw`・`drawCompoundPath`）と書き出したJSの`draw`の命令の記録が一致することを、
 * 動的importと偽のctxで検証する（潰れたグラデーション・読めない色を飛ばす分岐・受理しない値・塗りなしを含む。命令の並びと引数の一致の確認で、ピクセルの一致ではない）。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { drawCompoundPath } from '../../../js/common/core/CompoundPathRenderer.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Path } from '../../../js/common/shapes/Path.js';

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
 * メソッド呼び出しとプロパティ代入を順に記録する偽のctxを作る。グラデーションは記録の中では'gradient'の文字列で表し、作成と`addColorStop`も記録する。
 * @param {string[]} [throwColors] - `addColorStop`が例外を投げる色
 * @returns {{ctx: object, log: Array<Array<*>>}} 偽のctxと記録
 */
function createRecordingCtx(throwColors = []) {
    const log = [];
    const ctx = {};
    for (const name of ['beginPath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'ellipse', 'closePath', 'fill', 'stroke', 'save', 'restore', 'clip', 'rect', 'setLineDash', 'transform']) {
        ctx[name] = (...args) => {
            log.push([name, ...args]);
        };
    }
    const makeGradient = (name) => (...args) => {
        log.push([name, ...args]);
        return {
            isGradient: true,
            addColorStop(offset, color) {
                log.push(['addColorStop', offset, color]);
                if (throwColors.includes(color)) {
                    throw new Error('unreadable color');
                }
            },
        };
    };
    ctx.createLinearGradient = makeGradient('createLinearGradient');
    ctx.createRadialGradient = makeGradient('createRadialGradient');
    for (const name of ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit']) {
        Object.defineProperty(ctx, name, {
            set(value) {
                log.push([`set:${name}`, value !== null && typeof value === 'object' && value.isGradient ? 'gradient' : value]);
            },
            get() {
                return undefined;
            },
        });
    }
    return { ctx, log };
}

/**
 * 書き出しの`draw`が出すはずの記録（前置きの設定・中身・restore）を作る。
 * @param {Array<Array<*>>} body - 描画の記録
 * @returns {Array<Array<*>>} 期待する記録
 */
function expectedExportLog(body) {
    return [
        ['save'],
        ['set:lineCap', 'butt'],
        ['set:lineJoin', 'miter'],
        ['set:miterLimit', 10],
        ['setLineDash', []],
        ...body,
        ['restore'],
    ];
}

/**
 * 描画要素を書き出したJSの`draw`で描いた記録を返す。
 * @param {object[]} elements - 描画要素
 * @param {string[]} [throwColors] - `addColorStop`が例外を投げる色
 * @returns {Promise<Array<Array<*>>>} 記録
 */
async function recordExported(elements, throwColors = []) {
    const data = SpriteSerializer.serialize([]);
    data.elements = elements;
    const sprite = await importSprite(data);
    const { ctx, log } = createRecordingCtx(throwColors);
    sprite.draw(ctx);
    return log;
}

/**
 * 図形をエディタの`draw`で描いた記録と、書き出したJSの`draw`の記録が一致することを確かめる。
 * @param {object[]} shapes - 図形
 * @param {string[]} [throwColors] - `addColorStop`が例外を投げる色
 * @returns {Promise<Array<Array<*>>>} エディタの記録
 */
async function assertShapesSame(shapes, throwColors = []) {
    const editor = createRecordingCtx(throwColors);
    for (const shape of shapes) {
        shape.draw(editor.ctx);
    }
    const data = SpriteSerializer.serialize(shapes);
    const sprite = await importSprite(data);
    const exported = createRecordingCtx(throwColors);
    sprite.draw(exported.ctx);
    assert.deepStrictEqual(exported.log, expectedExportLog(editor.log));
    return editor.log;
}

/**
 * 図形の`toDrawElement()`からスタイルのキーを除いた輪郭を作る。
 * @param {object} shape - 図形
 * @returns {object} 輪郭
 */
function outlineOf(shape) {
    const { strokeColor, strokeWidth, strokePosition, strokeCap, strokeJoin, fillColor, fillGradient, ...outline } = shape.toDrawElement();
    return outline;
}

/**
 * 同じ複合パスを、エディタの`drawCompoundPath`と書き出したJSの`draw`で描いて記録が一致することを確かめる。
 * @param {object[]} shapes - 中の図形
 * @param {object} style - 複合パスのスタイル
 * @param {string[]} [throwColors] - `addColorStop`が例外を投げる色
 * @returns {Promise<Array<Array<*>>>} エディタの記録
 */
async function assertCompoundSame(shapes, style, throwColors = []) {
    const editor = createRecordingCtx(throwColors);
    drawCompoundPath(editor.ctx, { shapes, style });
    const element = { kind: 'compoundPath', outlines: shapes.map(outlineOf), ...style };
    const exported = await recordExported([element], throwColors);
    assert.deepStrictEqual(exported, expectedExportLog(editor.log));
    return editor.log;
}

/**
 * 線形または円形のグラデーションの値を作る。
 * @param {'linear'|'radial'} type - 種類
 * @param {Object} [overrides] - 差し替える点
 * @returns {object} グラデーション
 */
function gradientOf(type, overrides = {}) {
    return {
        type,
        stops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#0000ff80' }],
        origin: { x: 10, y: 20 },
        unitX: { x: 110, y: 20 },
        unitY: { x: 10, y: 70 },
        ...overrides,
    };
}

/**
 * 頂点を通る曲線（一様なCatmull-Romを3次ベジェに直した形）になる、`'bezier'`と`'line'`の区間の並びを作る。
 * 曲がる区間の前後の区間が曲がる区間なら、その頂点を前後の点として使い、そうでなければ折り返した仮の点を使う。
 * 角の点（`corners[k] === true`の頂点k）では、両側の連なりを切る（その側は折り返した仮の点）。
 * @param {Array<{x: number, y: number}>} points - 頂点
 * @param {boolean} closed - 閉じたパスか
 * @param {Array<string>|boolean} [kinds] - 区間ごとの種類（`'bezier'`なら曲がる区間、それ以外は`'line'`）。省く・`true`なら全区間が`'bezier'`
 * @param {boolean[]} [corners] - 頂点ごとの角の点の印（省くと角なし）
 * @returns {Array<{kind: string, control1?: {x: number, y: number}, control2?: {x: number, y: number}}>} 区間の並び（開いたパスn−1・閉じたパスn個）
 */
function curveSegments(points, closed, kinds = true, corners = []) {
    const n = points.length;
    const m = closed ? n : n - 1;
    const curve = Array.from({ length: m }, (_, i) => kinds === true || kinds[i] === 'bezier');
    return curve.map((isCurve, i) => {
        if (!isCurve) return { kind: 'line' };
        const a = points[i];
        const b = points[(i + 1) % n];
        const prev = closed ? (i - 1 + m) % m : i - 1;
        const next = closed ? (i + 1) % m : i + 1;
        const q0 = prev >= 0 && prev !== i && curve[prev] && corners[i] !== true ? points[prev] : { x: 2 * a.x - b.x, y: 2 * a.y - b.y };
        const q3 = next < m && next !== i && curve[next] && corners[(i + 1) % n] !== true ? points[(next + 1) % n] : { x: 2 * b.x - a.x, y: 2 * b.y - a.y };
        return {
            kind: 'bezier',
            control1: { x: a.x + (b.x - q0.x) / 6, y: a.y + (b.y - q0.y) / 6 },
            control2: { x: b.x - (q3.x - a.x) / 6, y: b.y - (q3.y - a.y) / 6 },
        };
    });
}

const square = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];
const STYLE = { strokeColor: '#112233', strokeWidth: 3, strokePosition: 'center', strokeCap: 'butt', strokeJoin: 'miter', fillColor: '#abcdef' };

describe('書き出したJSの draw とエディタの draw: グラデーションの一致', () => {
    for (const type of ['linear', 'radial']) {
        it(`${type}: 四角・円・閉じたパス・閉じた曲線のパスで一致する`, async () => {
            const g = gradientOf(type);
            const log = await assertShapesSame([
                new Rect(0, 0, 100, 60, '#000000', 2, '#abcdef', 'center', {}, g),
                new Ellipse(0, 0, 80, 50, 'circle', '#000000', 2, '#abcdef', 'center', {}, g),
                new Path(square, true, '#000000', 2, '#abcdef', undefined, 'center', {}, g),
                new Path(square, true, '#000000', 2, '#abcdef', curveSegments(square, true), 'center', {}, g),
            ]);
            const createName = type === 'linear' ? 'createLinearGradient' : 'createRadialGradient';
            assert.equal(log.filter((c) => c[0] === createName).length, 4);
            assert.deepStrictEqual(log.find((c) => c[0] === 'transform'), ['transform', 100, 0, 0, 50, 10, 20]);
        });
    }

    it('開いたパス・開いた曲線のパス・弧・直線のグラデーションの塗りで一致する', async () => {
        const g = gradientOf('linear');
        const log = await assertShapesSame([
            new Path(square, false, '#000000', 2, '#abcdef', undefined, 'center', {}, g),
            new Path(square, false, null, 2, '#abcdef', curveSegments(square, false), 'center', {}, g),
            new Ellipse(0, 0, 80, 50, 'arc', '#000000', 2, '#abcdef', 'center', {}, g),
        ]);
        assert.equal(log.filter((c) => c[0] === 'createLinearGradient').length, 3);
        assert.equal(log.filter((c) => c[0] === 'closePath').length, 0);
    });

    it('アルファ付きの色で一致する', async () => {
        const g = gradientOf('linear', { stops: [{ offset: 0, color: '#ff000080' }, { offset: 1, color: 'rgba(0, 0, 255, 0.25)' }] });
        await assertShapesSame([new Rect(0, 0, 100, 60, '#000000', 2, '#abcdef', 'center', {}, g)]);
    });

    it('変形（縦横の比を変えた拡大縮小・回転・反転）した図形で一致する', async () => {
        const base = new Rect(0, 0, 100, 60, '#000000', 2, '#abcdef', 'center', {}, gradientOf('radial'));
        const cos = Math.cos(Math.PI / 6);
        const sin = Math.sin(Math.PI / 6);
        const transforms = [
            { a: 2, b: 0, c: 0, d: 0.5, e: 5, f: 7 },
            { a: cos, b: sin, c: -sin, d: cos, e: 0, f: 0 },
            { a: -1, b: 0, c: 0, d: 1, e: 100, f: 0 },
        ];
        await assertShapesSame(transforms.map((t) => base.createTransformed(t)));
    });

    it('線の位置（内側・中央・外側）との組み合わせで一致する', async () => {
        const g = gradientOf('linear');
        await assertShapesSame(['inside', 'center', 'outside'].map(
            (position) => new Rect(0, 0, 100, 60, '#000000', 4, '#abcdef', position, {}, g)));
    });

    it('複合パス（線形・円形・線の位置）で drawCompoundPath と一致する', async () => {
        const big = new Ellipse(0, 0, 100, 100, 'circle', '#000000', 2, '#abcdef');
        const small = new Ellipse(25, 25, 75, 75, 'circle', '#000000', 2, '#abcdef');
        for (const type of ['linear', 'radial']) {
            for (const strokePosition of ['inside', 'center', 'outside']) {
                const log = await assertCompoundSame([big, small], { ...STYLE, strokePosition, fillGradient: gradientOf(type) });
                const fillIndex = log.findIndex((c) => c[0] === 'fill');
                assert.deepStrictEqual(log[fillIndex], ['fill', 'evenodd']);
                assert.deepStrictEqual(log[fillIndex - 1], ['set:fillStyle', 'gradient']);
            }
        }
    });
});

describe('書き出したJSの draw とエディタの draw: 潰れたとき・読めない色・受理しない値', () => {
    const flat = [
        ['2つの軸が平行', { unitY: { x: 10, y: 20 } }],
        ['長さ0', { unitX: { x: 10, y: 20 }, unitY: { x: 10, y: 20 } }],
    ];
    for (const [label, overrides] of flat) {
        it(`潰れたグラデーション（${label}）は始まりの色の単色で、図形1つと複合パスで一致する`, async () => {
            const g = gradientOf('linear', overrides);
            const rectLog = await assertShapesSame([new Rect(0, 0, 100, 60, '#000000', 2, '#abcdef', 'center', {}, g)]);
            assert.deepStrictEqual(rectLog.slice(rectLog.findIndex((c) => c[0] === 'set:fillStyle'), rectLog.findIndex((c) => c[0] === 'fill') + 1),
                [['set:fillStyle', '#ff0000'], ['fill']]);
            assert.ok(!rectLog.some((c) => c[0] === 'transform'));
            const ellipse = new Ellipse(0, 0, 100, 100, 'circle', '#000000', 2, '#abcdef');
            const compoundLog = await assertCompoundSame([ellipse], { ...STYLE, fillGradient: g });
            const i = compoundLog.findIndex((c) => c[0] === 'set:fillStyle');
            assert.deepStrictEqual(compoundLog.slice(i, i + 2), [['set:fillStyle', '#ff0000'], ['fill', 'evenodd']]);
            assert.ok(!compoundLog.some((c) => c[0] === 'transform'));
        });
    }

    for (const [label, color] of [['始まりの色', '#ff0000'], ['終わりの色', '#0000ff80']]) {
        it(`addColorStop が${label}で例外を投げても、その色を飛ばして続く（図形1つと複合パスで一致）`, async () => {
            const g = gradientOf('linear');
            const rectLog = await assertShapesSame([new Rect(0, 0, 100, 60, '#000000', 2, '#abcdef', 'center', {}, g)], [color]);
            const stopCalls = rectLog.filter((c) => c[0] === 'addColorStop');
            assert.equal(stopCalls.length, 2);
            const fillIndex = rectLog.findIndex((c) => c[0] === 'fill');
            assert.deepStrictEqual(rectLog.slice(fillIndex - 1, fillIndex + 2), [['set:fillStyle', 'gradient'], ['fill'], ['restore']]);
            const ellipse = new Ellipse(0, 0, 100, 100, 'circle', '#000000', 2, '#abcdef');
            const compoundLog = await assertCompoundSame([ellipse], { ...STYLE, fillGradient: g }, [color]);
            const compoundFill = compoundLog.findIndex((c) => c[0] === 'fill');
            assert.deepStrictEqual(compoundLog.slice(compoundFill - 1, compoundFill + 2), [['set:fillStyle', 'gradient'], ['fill', 'evenodd'], ['restore']]);
        });
    }

    it('手で組み立てた要素: 受理しない fillGradient は fillColor の単色で描く', async () => {
        const rejected = [
            { ...gradientOf('linear'), type: 'conic' },
            { ...gradientOf('linear'), stops: [{ offset: 0, color: '#ff0000' }] },
            { ...gradientOf('linear'), origin: { x: NaN, y: 0 } },
            'gradient',
            [],
        ];
        for (const value of rejected) {
            const element = { kind: 'polyline', points: square, closed: true, strokeColor: null, fillColor: '#abcdef', fillGradient: value };
            const log = await recordExported([element]);
            const i = log.findIndex((c) => c[0] === 'set:fillStyle');
            assert.deepStrictEqual(log.slice(i, i + 2), [['set:fillStyle', '#abcdef'], ['fill']]);
            assert.ok(!log.some((c) => c[0] === 'createLinearGradient' || c[0] === 'transform'));
        }
    });

    it('手で組み立てた要素: fillColor が null ならグラデーションがあっても塗らない', async () => {
        const element = { kind: 'polyline', points: square, closed: true, strokeColor: '#112233', strokeWidth: 2, fillColor: null, fillGradient: gradientOf('linear') };
        const log = await recordExported([element]);
        assert.ok(!log.some((c) => c[0] === 'fill' || c[0] === 'createLinearGradient' || c[0] === 'transform'));
        const compound = { kind: 'compoundPath', outlines: [{ kind: 'polyline', points: square, closed: true }], strokeColor: '#112233', fillColor: null, fillGradient: gradientOf('linear') };
        const compoundLog = await recordExported([compound]);
        assert.ok(!compoundLog.some((c) => c[0] === 'fill' || c[0] === 'createLinearGradient'));
    });
});
