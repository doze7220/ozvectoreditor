/**
 * 責務: edit/FillGradientRules.js のハンドルの位置・ハンドルを引いたときの値・引き直しの値・初めの向き・範囲の組み立てを確かめる。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    readFillGradientHandleView,
    planFillGradientHandleMove,
    planFillGradientRedraw,
    planFillTypeChange,
    placeSampledFillGradient,
    createFillGradientTemplate
} from '../../../js/vector/edit/FillGradientRules.js';

const EPS = 1e-9;

/**
 * 傾いた（2つの軸が直交でない）線形のグラデーションを新しく作る。
 * @param {'linear'|'radial'} [type] 種類
 * @returns {Object} グラデーション
 */
function skewed(type = 'linear') {
    return {
        type,
        stops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#ff000000' }],
        origin: { x: 10, y: 20 },
        unitX: { x: 40, y: 30 },
        unitY: { x: 5, y: 60 }
    };
}

/**
 * 近い値か確かめる。
 * @param {number} actual 実際の値
 * @param {number} expected 期待する値
 * @param {string} [message] 失敗時の説明
 * @returns {void}
 */
function near(actual, expected, message) {
    assert.ok(Math.abs(actual - expected) < EPS, `${message ?? ''} ${actual} != ${expected}`);
}

/**
 * 点の組から、2つの軸（unitX − origin、unitY − origin）の長さの比と角度の差を求める。
 * @param {Object} g グラデーション
 * @returns {{ratio: number, angle: number}} 比と角度
 */
function shapeOf(g) {
    const ax = g.unitX.x - g.origin.x;
    const ay = g.unitX.y - g.origin.y;
    const bx = g.unitY.x - g.origin.x;
    const by = g.unitY.y - g.origin.y;
    return {
        ratio: Math.hypot(bx, by) / Math.hypot(ax, ay),
        angle: Math.atan2(ax * by - ay * bx, ax * bx + ay * by)
    };
}

describe('readFillGradientHandleView', () => {
    it('null・undefinedはnull', () => {
        assert.equal(readFillGradientHandleView(null), null);
        assert.equal(readFillGradientHandleView(undefined), null);
    });

    it('線形は線を描き、輪郭を持たない', () => {
        const g = skewed('linear');
        const v = readFillGradientHandleView(g);
        assert.deepStrictEqual(v.start, { x: 10, y: 20 });
        assert.deepStrictEqual(v.end, { x: 40, y: 30 });
        assert.equal(v.line, true);
        assert.equal(v.ellipse, null);
        assert.equal(v.startMovesAll, false);
    });

    it('円形は傾いた値でも点をそのまま返す', () => {
        const g = skewed('radial');
        const v = readFillGradientHandleView(g);
        assert.equal(v.line, false);
        assert.equal(v.startMovesAll, true);
        assert.deepStrictEqual(v.ellipse, {
            center: { x: 10, y: 20 },
            axisU: { x: 30, y: 10 },
            axisV: { x: -5, y: 40 }
        });
    });

    it('戻り値の点は元の値と別のオブジェクト', () => {
        const g = skewed('radial');
        const v = readFillGradientHandleView(g);
        assert.notEqual(v.start, g.origin);
        assert.notEqual(v.end, g.unitX);
        v.start.x = 999;
        assert.equal(g.origin.x, 10);
    });
});

describe('planFillGradientHandleMove', () => {
    it('線形の終点：始点が動かず、形が保たれる', () => {
        const g = skewed('linear');
        const before = shapeOf(g);
        const point = { x: 70, y: -15 };
        const plan = planFillGradientHandleMove('#112233', g, 'end', point);
        assert.deepStrictEqual(plan.gradient.origin, g.origin);
        assert.deepStrictEqual(plan.gradient.unitX, point);
        const after = shapeOf(plan.gradient);
        near(after.ratio, before.ratio, '比');
        near(after.angle, before.angle, '角度');
    });

    it('線形の始点：終点が動かず、始点がカーソルの位置', () => {
        const g = skewed('linear');
        const before = shapeOf(g);
        const point = { x: -20, y: 5 };
        const plan = planFillGradientHandleMove('#112233', g, 'start', point);
        assert.deepStrictEqual(plan.gradient.unitX, g.unitX);
        assert.deepStrictEqual(plan.gradient.origin, point);
        const after = shapeOf(plan.gradient);
        near(after.ratio, before.ratio, '比');
        near(after.angle, before.angle, '角度');
    });

    it('円形の始点：3点が同じだけ動く', () => {
        const g = skewed('radial');
        const plan = planFillGradientHandleMove('#112233', g, 'start', { x: 15, y: 17 });
        assert.deepStrictEqual(plan.gradient.origin, { x: 15, y: 17 });
        assert.deepStrictEqual(plan.gradient.unitX, { x: 45, y: 27 });
        assert.deepStrictEqual(plan.gradient.unitY, { x: 10, y: 57 });
    });

    it('円形の終点：中心が動かず形が保たれる', () => {
        const g = skewed('radial');
        const before = shapeOf(g);
        const plan = planFillGradientHandleMove('#112233', g, 'end', { x: 0, y: 80 });
        assert.deepStrictEqual(plan.gradient.origin, g.origin);
        assert.deepStrictEqual(plan.gradient.unitX, { x: 0, y: 80 });
        const after = shapeOf(plan.gradient);
        near(after.ratio, before.ratio, '比');
        near(after.angle, before.angle, '角度');
    });

    it('止める点と同じ点ならnull', () => {
        assert.equal(planFillGradientHandleMove('#112233', skewed('linear'), 'end', { x: 10, y: 20 }), null);
        assert.equal(planFillGradientHandleMove('#112233', skewed('linear'), 'start', { x: 40, y: 30 }), null);
        assert.equal(planFillGradientHandleMove('#112233', skewed('radial'), 'end', { x: 10, y: 20 }), null);
    });

    it('潰れた値の終点は真円で置き直す', () => {
        const g = { ...skewed('linear'), unitX: { x: 10, y: 20 }, unitY: { x: 10, y: 20 } };
        const plan = planFillGradientHandleMove('#112233', g, 'end', { x: 30, y: 20 });
        assert.deepStrictEqual(plan.gradient.origin, { x: 10, y: 20 });
        assert.deepStrictEqual(plan.gradient.unitX, { x: 30, y: 20 });
        assert.deepStrictEqual(plan.gradient.unitY, { x: 10, y: 40 });
    });

    it('潰れた値の線形の始点は真円で置き直す', () => {
        const g = { ...skewed('linear'), unitX: { x: 10, y: 20 }, unitY: { x: 10, y: 20 } };
        const plan = planFillGradientHandleMove('#112233', g, 'start', { x: 0, y: 20 });
        assert.deepStrictEqual(plan.gradient.origin, { x: 0, y: 20 });
        assert.deepStrictEqual(plan.gradient.unitX, { x: 10, y: 20 });
        assert.deepStrictEqual(plan.gradient.unitY, { x: 0, y: 30 });
    });

    it('塗りOFFならcolorに始まりの色が入り、文字列ならcolorのキーが無い', () => {
        const g = skewed('linear');
        assert.equal(planFillGradientHandleMove(null, g, 'end', { x: 50, y: 50 }).color, '#ff0000');
        assert.equal(Object.hasOwn(planFillGradientHandleMove('#112233', g, 'end', { x: 50, y: 50 }), 'color'), false);
    });

    it('2色・種類が変わらない', () => {
        for (const type of ['linear', 'radial']) {
            const g = skewed(type);
            for (const handle of ['start', 'end']) {
                const plan = planFillGradientHandleMove('#112233', g, handle, { x: 77, y: 3 });
                assert.equal(plan.gradient.type, type);
                assert.deepStrictEqual(plan.gradient.stops, g.stops);
                assert.notEqual(plan.gradient.stops, g.stops);
            }
        }
    });

    it('nullのグラデーション・不正なhandleはnull', () => {
        assert.equal(planFillGradientHandleMove('#112233', null, 'end', { x: 1, y: 1 }), null);
        assert.equal(planFillGradientHandleMove('#112233', undefined, 'end', { x: 1, y: 1 }), null);
        assert.equal(planFillGradientHandleMove('#112233', skewed(), 'middle', { x: 1, y: 1 }), null);
    });

    it('引数を書き換えない', () => {
        const g = skewed('linear');
        const point = { x: 70, y: -15 };
        planFillGradientHandleMove(null, g, 'end', point);
        assert.deepStrictEqual(g, skewed('linear'));
        assert.deepStrictEqual(point, { x: 70, y: -15 });
    });
});

describe('planFillGradientRedraw', () => {
    const bounds = { minX: 0, minY: 0, maxX: 20, maxY: 10 };
    const start = { x: 5, y: 5 };
    const end = { x: 5, y: 25 };

    it('線形・円形とも始点＝start、unitX＝end、軸は直交で同じ長さ', () => {
        for (const type of ['linear', 'radial']) {
            const plan = planFillGradientRedraw('#112233', skewed(type), start, end, bounds, '#000000');
            const g = plan.gradient;
            assert.equal(g.type, type);
            assert.deepStrictEqual(g.origin, start);
            assert.deepStrictEqual(g.unitX, end);
            assert.deepStrictEqual(g.unitY, { x: -15, y: 5 });
            const a = { x: g.unitX.x - g.origin.x, y: g.unitX.y - g.origin.y };
            const b = { x: g.unitY.x - g.origin.x, y: g.unitY.y - g.origin.y };
            near(a.x * b.x + a.y * b.y, 0, '直交');
            near(Math.hypot(a.x, a.y), Math.hypot(b.x, b.y), '長さ');
        }
    });

    it('長さ0はnull', () => {
        assert.equal(planFillGradientRedraw('#112233', skewed(), start, { x: 5, y: 5 }, bounds, '#000000'), null);
        assert.equal(planFillGradientRedraw('#112233', null, start, { x: 5, y: 5 }, bounds, '#000000'), null);
    });

    it('単色は線形になり、2色とcolorがplanFillTypeChangeと同じ', () => {
        for (const color of ['#112233', null]) {
            const base = planFillTypeChange(color, null, 'linear', bounds, '#abcdef');
            const plan = planFillGradientRedraw(color, null, start, end, bounds, '#abcdef');
            assert.equal(plan.gradient.type, 'linear');
            assert.deepStrictEqual(plan.gradient.stops, base.gradient.stops);
            assert.equal(Object.hasOwn(plan, 'color'), Object.hasOwn(base, 'color'));
            assert.equal(plan.color, base.color);
        }
        assert.equal(planFillGradientRedraw(null, null, start, end, bounds, '#abcdef').color, '#abcdef');
    });

    it('グラデーションの図形は種類と2色を保ち、塗りOFFならcolorが始まりの色', () => {
        const g = skewed('radial');
        const on = planFillGradientRedraw('#112233', g, start, end, bounds, '#000000');
        assert.equal(on.gradient.type, 'radial');
        assert.deepStrictEqual(on.gradient.stops, g.stops);
        assert.equal(Object.hasOwn(on, 'color'), false);
        const off = planFillGradientRedraw(null, g, start, end, bounds, '#000000');
        assert.equal(off.color, '#ff0000');
    });

    it('同じstart・endを別の図形の値へ当てると位置が同じ', () => {
        const a = planFillGradientRedraw('#112233', skewed('linear'), start, end, bounds, '#000000').gradient;
        const b = planFillGradientRedraw('#445566', null, start, end, bounds, '#000000').gradient;
        const c = planFillGradientRedraw(null, skewed('radial'), start, end, bounds, '#000000').gradient;
        for (const g of [b, c]) {
            assert.deepStrictEqual(g.origin, a.origin);
            assert.deepStrictEqual(g.unitX, a.unitX);
            assert.deepStrictEqual(g.unitY, a.unitY);
        }
    });
});

describe('planFillGradientRedraw: 今の塗りのグラデーション（template）', () => {
    const bounds = { minX: 0, minY: 0, maxX: 20, maxY: 10 };
    const start = { x: 5, y: 5 };
    const end = { x: 5, y: 25 };

    it('単色・塗りなし・塗りOFFでグラデーションを残す図形に、種類と2色・引いた向き・範囲で付き、colorは始まりの色', () => {
        for (const type of ['linear', 'radial']) {
            const template = createFillGradientTemplate(type, '#aa0000', '#0000bb');
            const cases = [['#112233', null], [null, null], [null, skewed('linear')], ['#112233', undefined]];
            for (const [color, gradient] of cases) {
                const plan = planFillGradientRedraw(color, gradient, start, end, bounds, '#000000', template);
                assert.equal(plan.gradient.type, type);
                assert.deepStrictEqual(plan.gradient.stops, [
                    { offset: 0, color: '#aa0000' },
                    { offset: 1, color: '#0000bb' }
                ]);
                assert.deepStrictEqual(plan.gradient.origin, start);
                assert.deepStrictEqual(plan.gradient.unitX, end);
                assert.deepStrictEqual(plan.gradient.unitY, { x: -15, y: 5 });
                assert.equal(plan.color, '#aa0000');
            }
        }
    });

    it('塗りONのグラデーションの図形は種類と2色を残す（今と同じ）', () => {
        const template = createFillGradientTemplate('linear', '#aa0000', '#0000bb');
        const g = skewed('radial');
        const withTemplate = planFillGradientRedraw('#112233', g, start, end, bounds, '#000000', template);
        const without = planFillGradientRedraw('#112233', g, start, end, bounds, '#000000');
        assert.deepStrictEqual(withTemplate, without);
        assert.equal(withTemplate.gradient.type, 'radial');
        assert.deepStrictEqual(withTemplate.gradient.stops, g.stops);
        assert.equal(Object.hasOwn(withTemplate, 'color'), false);
    });

    it('template の省略・null は今の結果と同じ', () => {
        for (const [color, gradient] of [['#112233', null], [null, null], [null, skewed('radial')], ['#112233', skewed()]]) {
            const base = planFillGradientRedraw(color, gradient, start, end, bounds, '#abcdef');
            assert.deepStrictEqual(planFillGradientRedraw(color, gradient, start, end, bounds, '#abcdef', null), base);
            assert.deepStrictEqual(planFillGradientRedraw(color, gradient, start, end, bounds, '#abcdef', undefined), base);
        }
    });

    it('長さ0はnull、引数を書き換えない', () => {
        const template = createFillGradientTemplate('radial', '#aa0000', '#0000bb');
        assert.equal(planFillGradientRedraw(null, null, start, { x: 5, y: 5 }, bounds, '#000000', template), null);
        const g = skewed('linear');
        const s = { x: 5, y: 5 };
        const e = { x: 5, y: 25 };
        const b = { minX: 0, minY: 0, maxX: 20, maxY: 10 };
        planFillGradientRedraw(null, g, s, e, b, '#000000', template);
        assert.deepStrictEqual(g, skewed('linear'));
        assert.deepStrictEqual(s, { x: 5, y: 5 });
        assert.deepStrictEqual(e, { x: 5, y: 25 });
        assert.deepStrictEqual(b, { minX: 0, minY: 0, maxX: 20, maxY: 10 });
        assert.equal(template.type, 'radial');
    });
});

describe('初めの向き・範囲の組み立て', () => {
    it('端数のある外枠でも今の式の値と正確に等しい', () => {
        const b = { minX: 0.1, minY: 0.3, maxX: 0.3, maxY: 0.7 };
        const w = b.maxX - b.minX;
        const h = b.maxY - b.minY;
        const cx = (b.minX + b.maxX) / 2;
        const cy = (b.minY + b.maxY) / 2;
        const span = w > 0 ? w : 1;
        const r = Math.sqrt(w * w + h * h) / 2;

        const linear = planFillTypeChange('#112233', null, 'linear', b, '#000000').gradient;
        assert.deepStrictEqual(linear.origin, { x: b.minX, y: cy });
        assert.deepStrictEqual(linear.unitX, { x: b.minX + span, y: cy });
        assert.deepStrictEqual(linear.unitY, { x: b.minX, y: cy + span });

        const radial = planFillTypeChange('#112233', null, 'radial', b, '#000000').gradient;
        assert.deepStrictEqual(radial.origin, { x: cx, y: cy });
        assert.deepStrictEqual(radial.unitX, { x: cx + r, y: cy });
        assert.deepStrictEqual(radial.unitY, { x: cx, y: cy + r });
    });

    it('幅・高さ0の外枠は長さ1で潰さず、スポイトの置き直しも同じ作り方', () => {
        const flat = { minX: 5, minY: 5, maxX: 5, maxY: 5 };
        const linear = planFillTypeChange('#112233', null, 'linear', flat, '#000000').gradient;
        assert.deepStrictEqual(linear.unitX, { x: 6, y: 5 });
        assert.deepStrictEqual(linear.unitY, { x: 5, y: 6 });
        const placed = placeSampledFillGradient(skewed('radial'), flat);
        assert.deepStrictEqual(placed.origin, { x: 5, y: 5 });
        assert.deepStrictEqual(placed.unitX, { x: 6, y: 5 });
        assert.deepStrictEqual(placed.unitY, { x: 5, y: 6 });
    });
});
