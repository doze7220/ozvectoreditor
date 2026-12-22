/**
 * 責務: グラデーションの決まりについて、正本（shapes/FillGradient.js）と別に持つ写し
 * （SpriteSerializerのreadElementFillGradient・書き出したJSのdraw・edit/FillGradientRules.jsの種類の一覧と値の組み立て・ハンドルの位置・ハンドルを引いたときの相似の当て方）の一致を確かめる。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isFillGradient, transformFillGradient } from '../../../js/common/shapes/FillGradient.js';
import { readElementFillGradient, SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import {
    isFillType,
    planFillTypeChange,
    replaceGradientStopColor,
    placeSampledFillGradient,
    readFillGradientHandleView,
    planFillGradientHandleMove,
    planFillGradientRedraw
} from '../../../js/vector/edit/FillGradientRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

/**
 * 正しい線形のグラデーションを新しく作る。
 * @returns {Object} 線形のグラデーション
 */
function validLinear() {
    return {
        type: 'linear',
        stops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#0000ff' }],
        origin: { x: 0, y: 5 },
        unitX: { x: 10, y: 5 },
        unitY: { x: 0, y: 15 }
    };
}

/**
 * 正しい円形のグラデーションを新しく作る。
 * @returns {Object} 円形のグラデーション
 */
function validRadial() {
    return { ...validLinear(), type: 'radial' };
}

/**
 * 受理する形・しない形の表（[名前, 値, 受理するか]）。
 * @returns {Array<[string, *, boolean]>} 表
 */
function acceptanceTable() {
    const withChange = (change) => ({ ...validLinear(), ...change });
    return [
        ['線形', validLinear(), true],
        ['円形', validRadial(), true],
        ['余分なキー', withChange({ extra: 1 }), true],
        ['平行な軸', withChange({ unitY: { x: 0, y: 5 } }), true],
        ['null', null, false],
        ['undefined', undefined, false],
        ['文字列', 'linear', false],
        ['配列', [], false],
        ['数値', 1, false],
        ['種類が違う', withChange({ type: 'conic' }), false],
        ['種類の大文字', withChange({ type: 'Linear' }), false],
        ['種類なし', withChange({ type: undefined }), false],
        ['stopsなし', withChange({ stops: undefined }), false],
        ['stopsが1つ', withChange({ stops: [{ offset: 0, color: '#000000' }] }), false],
        ['stopsが3つ', withChange({ stops: [{ offset: 0, color: '#000' }, { offset: 0.5, color: '#111' }, { offset: 1, color: '#222' }] }), false],
        ['stopsの位置が違う', withChange({ stops: [{ offset: 0.1, color: '#000' }, { offset: 1, color: '#fff' }] }), false],
        ['stopsの順が逆', withChange({ stops: [{ offset: 1, color: '#000' }, { offset: 0, color: '#fff' }] }), false],
        ['色が文字列でない', withChange({ stops: [{ offset: 0, color: 1 }, { offset: 1, color: '#fff' }] }), false],
        ['originなし', withChange({ origin: undefined }), false],
        ['unitXがNaN', withChange({ unitX: { x: NaN, y: 5 } }), false],
        ['unitYがInfinity', withChange({ unitY: { x: 0, y: Infinity } }), false],
        ['unitYが配列', withChange({ unitY: [0, 15] }), false]
    ];
}

/**
 * 書き出したJSの`draw`が、四角1つの要素の`fillGradient`に値を入れたとき、グラデーションを作るか調べる。
 * @param {*} value - 要素の`fillGradient`
 * @returns {Promise<{linear: number, radial: number}>} `createLinearGradient`・`createRadialGradient`が呼ばれた回数
 */
async function exportedGradientCalls(value) {
    const data = SpriteSerializer.serialize([new Rect(0, 0, 10, 10, '#000000', 2, '#ff0000')]);
    data.elements[0].fillGradient = value;
    const text = CodeExporter.toModuleText(data);
    const module = await import('data:text/javascript,' + encodeURIComponent(text));
    const counts = { linear: 0, radial: 0 };
    const gradient = { addColorStop() {} };
    const ctx = {};
    for (const name of ['beginPath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'ellipse', 'closePath', 'fill', 'stroke', 'save', 'restore', 'clip', 'rect', 'setLineDash', 'transform']) {
        ctx[name] = () => {};
    }
    ctx.createLinearGradient = () => {
        counts.linear += 1;
        return gradient;
    };
    ctx.createRadialGradient = () => {
        counts.radial += 1;
        return gradient;
    };
    for (const name of ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit']) {
        Object.defineProperty(ctx, name, { set() {}, get() { return undefined; } });
    }
    module.default.draw(ctx);
    return counts;
}

describe('グラデーションの受理の一致', () => {
    it('正本・読み方・書き出したJSの描きが同じ値を受理する', async () => {
        for (const [name, value, accepted] of acceptanceTable()) {
            assert.equal(isFillGradient(value), accepted, `isFillGradient(${name})`);
            assert.equal(readElementFillGradient(value) !== null, accepted, `readElementFillGradient(${name})`);
            const calls = await exportedGradientCalls(value);
            const made = calls.linear + calls.radial;
            // 平行な軸は受理するが、描くときは始まりの色の単色にする（グラデーションを作らない）
            assert.equal(made > 0, accepted && name !== '平行な軸', `書き出したJSの描き（${name}）`);
            if (accepted && name !== '平行な軸' && value.type === 'linear') {
                assert.deepEqual(calls, { linear: 1, radial: 0 }, `書き出したJSの線形（${name}）`);
            }
            if (accepted && name !== '平行な軸' && value.type === 'radial') {
                assert.deepEqual(calls, { linear: 0, radial: 1 }, `書き出したJSの円形（${name}）`);
            }
        }
    });
});

describe('塗りの種類の一覧の一致', () => {
    const CANDIDATES = ['solid', 'linear', 'radial', 'conic', 'Linear', '', null, undefined, 1];

    it("edit/の種類の一覧は正本の種類の一覧に'solid'を加えたもの", () => {
        assert.equal(isFillType('solid'), true);
        for (const candidate of CANDIDATES.filter((v) => v !== 'solid')) {
            const gradient = { ...validLinear(), type: candidate };
            assert.equal(isFillType(candidate), isFillGradient(gradient), `種類${String(candidate)}`);
        }
    });
});

describe('edit/FillGradientRules.jsが作る値の受理', () => {
    const bounds = { minX: 0, minY: 0, maxX: 20, maxY: 10 };
    const flatBounds = [
        { minX: 5, minY: 5, maxX: 5, maxY: 5 },
        { minX: 0, minY: 0, maxX: 0, maxY: 10 },
        { minX: 0, minY: 0, maxX: 20, maxY: 0 }
    ];

    it('planFillTypeChangeの結果のgradientを受理する', () => {
        for (const b of [bounds, ...flatBounds]) {
            const toLinear = planFillTypeChange('#112233', null, 'linear', b, '#000000');
            const toRadial = planFillTypeChange('#112233', null, 'radial', b, '#000000');
            const linearToRadial = planFillTypeChange('#112233', toLinear.gradient, 'radial', b, '#000000');
            const radialToLinear = planFillTypeChange('#112233', toRadial.gradient, 'linear', b, '#000000');
            for (const plan of [toLinear, toRadial, linearToRadial, radialToLinear]) {
                assert.equal(isFillGradient(plan.gradient), true);
            }
        }
    });

    it('replaceGradientStopColorの結果を受理する', () => {
        for (const sample of [validLinear(), validRadial()]) {
            assert.equal(isFillGradient(replaceGradientStopColor(sample, 'start', '#123456')), true);
            assert.equal(isFillGradient(replaceGradientStopColor(sample, 'end', '#654321')), true);
        }
    });

    it('placeSampledFillGradientの結果を受理する', () => {
        for (const sample of [validLinear(), validRadial()]) {
            for (const b of [bounds, ...flatBounds]) {
                assert.equal(isFillGradient(placeSampledFillGradient(sample, b)), true);
            }
        }
    });

    it('planFillGradientHandleMove・planFillGradientRedrawの結果のgradientを受理する', () => {
        for (const sample of [validLinear(), validRadial()]) {
            for (const handle of ['start', 'end']) {
                const plan = planFillGradientHandleMove('#112233', sample, handle, { x: 33, y: -7 });
                assert.equal(isFillGradient(plan.gradient), true);
            }
            assert.equal(isFillGradient(planFillGradientRedraw('#112233', sample, { x: 1, y: 2 }, { x: 9, y: 4 }, bounds, '#000000').gradient), true);
        }
        assert.equal(isFillGradient(planFillGradientRedraw(null, null, { x: 1, y: 2 }, { x: 9, y: 4 }, bounds, '#000000').gradient), true);
    });
});

describe('ハンドルの位置と相似の当て方の一致', () => {
    const tilted = () => transformFillGradient(validLinear(), { a: 1, b: 0.5, c: -0.3, d: 1.2, e: 7, f: -3 });

    /**
     * 正本の空間の点 (u, v) が絵の上で写る点を求める。
     * @param {Object} g グラデーション
     * @param {number} u 空間のX
     * @param {number} v 空間のY
     * @returns {{x: number, y: number}} 絵の上の点
     */
    function mapPoint(g, u, v) {
        return {
            x: g.origin.x + u * (g.unitX.x - g.origin.x) + v * (g.unitY.x - g.origin.x),
            y: g.origin.y + u * (g.unitX.y - g.origin.y) + v * (g.unitY.y - g.origin.y)
        };
    }

    it('ハンドルの始点・終点が空間の(0, 0)・(1, 0)の写る点と一致する', () => {
        for (const type of ['linear', 'radial']) {
            const g = { ...tilted(), type };
            const view = readFillGradientHandleView(g);
            const p0 = mapPoint(g, 0, 0);
            const p1 = mapPoint(g, 1, 0);
            assert.ok(Math.abs(view.start.x - p0.x) < 1e-9 && Math.abs(view.start.y - p0.y) < 1e-9);
            assert.ok(Math.abs(view.end.x - p1.x) < 1e-9 && Math.abs(view.end.y - p1.y) < 1e-9);
        }
    });

    it('終点を引いた結果が、同じ相似の行列をtransformFillGradientへ当てた結果と一致する', () => {
        for (const type of ['linear', 'radial']) {
            const g = { ...tilted(), type };
            const point = { x: 41, y: -12 };
            const plan = planFillGradientHandleMove('#112233', g, 'end', point);
            const F = g.origin;
            const P = g.unitX;
            const d = { x: P.x - F.x, y: P.y - F.y };
            const m = { x: point.x - F.x, y: point.y - F.y };
            const den = d.x * d.x + d.y * d.y;
            const kr = (m.x * d.x + m.y * d.y) / den;
            const ki = (m.y * d.x - m.x * d.y) / den;
            const expected = transformFillGradient(g, {
                a: kr, b: ki, c: -ki, d: kr,
                e: F.x - kr * F.x + ki * F.y,
                f: F.y - ki * F.x - kr * F.y
            });
            for (const key of ['origin', 'unitX', 'unitY']) {
                assert.ok(Math.abs(plan.gradient[key].x - expected[key].x) < 1e-9, key + '.x');
                assert.ok(Math.abs(plan.gradient[key].y - expected[key].y) < 1e-9, key + '.y');
            }
        }
    });
});
