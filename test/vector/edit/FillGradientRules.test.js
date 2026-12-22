/**
 * 責務: FillGradientRulesの公開する口（種類の受理・読み出し・初めの向き・範囲・切り替え・色の差し替え・スポイトの置き直し）を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    isFillType,
    readFillType,
    readGradientStartColor,
    readGradientEndColor,
    planFillTypeChange,
    replaceGradientStopColor,
    placeSampledFillGradient,
    createFillGradientTemplate,
    readFillGradientTemplate,
    placeFillGradientTemplate,
    planFillTemplateTypeChange,
    replaceGradientTemplateColor
} from '../../../js/vector/edit/FillGradientRules.js';

const BOUNDS = { minX: 0, minY: 0, maxX: 100, maxY: 40 };
const FALLBACK = '#123456';

describe('FillGradientRules 初めの向き・範囲', () => {
    it('線形：左端の縦の真ん中から右端へ', () => {
        const { gradient } = planFillTypeChange('#ff0000', null, 'linear', BOUNDS, FALLBACK);
        assert.deepEqual(gradient, {
            type: 'linear',
            stops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#ff000000' }],
            origin: { x: 0, y: 20 },
            unitX: { x: 100, y: 20 },
            unitY: { x: 0, y: 120 }
        });
    });

    it('円形：中心と外枠の対角線の半分の半径', () => {
        const { gradient } = planFillTypeChange('#ff0000', null, 'radial', BOUNDS, FALLBACK);
        const r = Math.sqrt(100 * 100 + 40 * 40) / 2;
        assert.equal(gradient.type, 'radial');
        assert.deepEqual(gradient.origin, { x: 50, y: 20 });
        assert.deepEqual(gradient.unitX, { x: 50 + r, y: 20 });
        assert.deepEqual(gradient.unitY, { x: 50, y: 20 + r });
    });

    it('幅0の線形は長さ1', () => {
        const { gradient } = planFillTypeChange('#ff0000', null, 'linear', { minX: 5, minY: 0, maxX: 5, maxY: 10 }, FALLBACK);
        assert.deepEqual(gradient.origin, { x: 5, y: 5 });
        assert.deepEqual(gradient.unitX, { x: 6, y: 5 });
        assert.deepEqual(gradient.unitY, { x: 5, y: 6 });
    });

    it('幅・高さ0の円形は半径1', () => {
        const { gradient } = planFillTypeChange('#ff0000', null, 'radial', { minX: 3, minY: 4, maxX: 3, maxY: 4 }, FALLBACK);
        assert.deepEqual(gradient.origin, { x: 3, y: 4 });
        assert.deepEqual(gradient.unitX, { x: 4, y: 4 });
        assert.deepEqual(gradient.unitY, { x: 3, y: 5 });
    });

    it('placeSampledFillGradient：種類と2色を置き直し、手本の位置は写さない', () => {
        const sample = {
            type: 'linear',
            stops: [{ offset: 0, color: '#00ff00' }, { offset: 1, color: '#0000ff' }],
            origin: { x: 900, y: 900 },
            unitX: { x: 901, y: 900 },
            unitY: { x: 900, y: 901 }
        };
        const placed = placeSampledFillGradient(sample, BOUNDS);
        assert.deepEqual(placed, {
            type: 'linear',
            stops: [{ offset: 0, color: '#00ff00' }, { offset: 1, color: '#0000ff' }],
            origin: { x: 0, y: 20 },
            unitX: { x: 100, y: 20 },
            unitY: { x: 0, y: 120 }
        });
        const radial = placeSampledFillGradient({ ...sample, type: 'radial' }, BOUNDS);
        assert.equal(radial.type, 'radial');
        assert.deepEqual(radial.origin, { x: 50, y: 20 });
    });
});

describe('FillGradientRules isFillType・読み出し', () => {
    it('isFillType', () => {
        for (const v of ['solid', 'linear', 'radial']) assert.equal(isFillType(v), true);
        for (const v of ['conic', 'Linear', '', null, undefined]) assert.equal(isFillType(v), false);
    });

    it('readFillType・色の読み出し', () => {
        const { gradient } = planFillTypeChange('#ff0000', null, 'radial', BOUNDS, FALLBACK);
        assert.equal(readFillType(null), 'solid');
        assert.equal(readFillType(undefined), 'solid');
        assert.equal(readFillType(gradient), 'radial');
        assert.equal(readGradientStartColor(gradient), '#ff0000');
        assert.equal(readGradientEndColor(gradient), '#ff000000');
        assert.equal(readGradientStartColor(null), null);
        assert.equal(readGradientEndColor(null), null);
    });
});

describe('FillGradientRules planFillTypeChange', () => {
    it('単色→線形：終わりは同じ色のアルファ0（半透明でも）', () => {
        const a = planFillTypeChange('#ff0000', null, 'linear', BOUNDS, FALLBACK);
        assert.equal(readGradientEndColor(a.gradient), '#ff000000');
        const b = planFillTypeChange('#ff000080', null, 'linear', BOUNDS, FALLBACK);
        assert.equal(readGradientStartColor(b.gradient), '#ff000080');
        assert.equal(readGradientEndColor(b.gradient), '#ff000000');
    });

    it('単色→円形', () => {
        const plan = planFillTypeChange('#00ff00', null, 'radial', BOUNDS, FALLBACK);
        assert.equal(plan.gradient.type, 'radial');
        assert.equal(readGradientStartColor(plan.gradient), '#00ff00');
    });

    it('読めない今の色・null は控えの色', () => {
        const a = planFillTypeChange('red', null, 'linear', BOUNDS, FALLBACK);
        assert.equal(readGradientStartColor(a.gradient), FALLBACK);
        assert.equal(readGradientEndColor(a.gradient), '#12345600');
        const b = planFillTypeChange(null, null, 'linear', BOUNDS, FALLBACK);
        assert.equal(readGradientStartColor(b.gradient), FALLBACK);
    });

    it('線形→円形：2色を保ち向きを置き直す', () => {
        const linear = {
            type: 'linear',
            stops: [{ offset: 0, color: '#111111' }, { offset: 1, color: '#222222' }],
            origin: { x: 500, y: 500 },
            unitX: { x: 501, y: 500 },
            unitY: { x: 500, y: 501 }
        };
        const plan = planFillTypeChange('#ffffff', linear, 'radial', BOUNDS, FALLBACK);
        assert.equal(plan.gradient.type, 'radial');
        assert.equal(readGradientStartColor(plan.gradient), '#111111');
        assert.equal(readGradientEndColor(plan.gradient), '#222222');
        assert.deepEqual(plan.gradient.origin, { x: 50, y: 20 });
        assert.equal(Object.hasOwn(plan, 'color'), false);
    });

    it('グラデーション→単色：始まりの色の単色', () => {
        const { gradient } = planFillTypeChange('#ff0000', null, 'linear', BOUNDS, FALLBACK);
        const plan = planFillTypeChange('#ff0000', gradient, 'solid', BOUNDS, FALLBACK);
        assert.deepEqual(plan, { gradient: null, color: '#ff0000' });
    });

    it('同じ種類は null（塗りOFFでも）', () => {
        assert.equal(planFillTypeChange('#ff0000', null, 'solid', BOUNDS, FALLBACK), null);
        assert.equal(planFillTypeChange(null, null, 'solid', BOUNDS, FALLBACK), null);
        const { gradient } = planFillTypeChange('#ff0000', null, 'linear', BOUNDS, FALLBACK);
        assert.equal(planFillTypeChange('#ff0000', gradient, 'linear', BOUNDS, FALLBACK), null);
        assert.equal(planFillTypeChange(null, gradient, 'linear', BOUNDS, FALLBACK), null);
    });

    it('塗りOFFで種類を変えると color に始まりの色が入る。塗りONの単色→グラデーションは color を持たない', () => {
        const off = planFillTypeChange(null, null, 'linear', BOUNDS, FALLBACK);
        assert.equal(off.color, FALLBACK);
        const on = planFillTypeChange('#ff0000', null, 'linear', BOUNDS, FALLBACK);
        assert.equal(Object.hasOwn(on, 'color'), false);
        const { gradient } = on;
        const offGradient = planFillTypeChange(null, gradient, 'radial', BOUNDS, FALLBACK);
        assert.equal(offGradient.color, '#ff0000');
    });

    it('単色→グラデーション→単色で元の色に戻る', () => {
        const { gradient } = planFillTypeChange('#abcdef', null, 'radial', BOUNDS, FALLBACK);
        const back = planFillTypeChange('#abcdef', gradient, 'solid', BOUNDS, FALLBACK);
        assert.equal(back.color, '#abcdef');
        assert.equal(back.gradient, null);
    });

    it('戻り値に図形のキーが無い', () => {
        const plan = planFillTypeChange(null, null, 'linear', BOUNDS, FALLBACK);
        assert.equal(Object.hasOwn(plan, 'fillColor'), false);
        assert.equal(Object.hasOwn(plan, 'fillGradient'), false);
    });

    it('未知の種類は null', () => {
        assert.equal(planFillTypeChange('#ff0000', null, 'conic', BOUNDS, FALLBACK), null);
    });
});

describe('FillGradientRules 引数を書き換えず新しいオブジェクトを返す', () => {
    const makeGradient = () => ({
        type: 'linear',
        stops: [{ offset: 0, color: '#111111' }, { offset: 1, color: '#222222' }],
        origin: { x: 0, y: 0 },
        unitX: { x: 1, y: 0 },
        unitY: { x: 0, y: 1 }
    });

    it('replaceGradientStopColor', () => {
        const g = makeGradient();
        const start = replaceGradientStopColor(g, 'start', '#333333');
        assert.deepEqual(g, makeGradient());
        assert.notEqual(start, g);
        assert.notEqual(start.stops, g.stops);
        assert.notEqual(start.origin, g.origin);
        assert.equal(readGradientStartColor(start), '#333333');
        assert.equal(readGradientEndColor(start), '#222222');
        const end = replaceGradientStopColor(g, 'end', '#444444');
        assert.equal(readGradientStartColor(end), '#111111');
        assert.equal(readGradientEndColor(end), '#444444');
        assert.deepEqual(end.unitY, g.unitY);
    });

    it('placeSampledFillGradient・planFillTypeChange', () => {
        const g = makeGradient();
        const bounds = { ...BOUNDS };
        const placed = placeSampledFillGradient(g, bounds);
        const plan = planFillTypeChange('#ff0000', g, 'radial', bounds, FALLBACK);
        assert.deepEqual(g, makeGradient());
        assert.deepEqual(bounds, BOUNDS);
        assert.notEqual(placed.stops, g.stops);
        assert.notEqual(plan.gradient.stops, g.stops);
        assert.notEqual(placeSampledFillGradient(g, bounds), placed);
    });
});

describe('FillGradientRules 今の塗りのグラデーション（種類と2色）', () => {
    const makeGradient = () => ({
        type: 'radial',
        stops: [{ offset: 0, color: '#111111' }, { offset: 1, color: '#22222280' }],
        origin: { x: 5, y: 5 },
        unitX: { x: 9, y: 5 },
        unitY: { x: 5, y: 9 }
    });

    it('createFillGradientTemplate は凍結した新しい値', () => {
        const a = createFillGradientTemplate('linear', '#111111', '#222222');
        assert.deepEqual(a, { type: 'linear', startColor: '#111111', endColor: '#222222' });
        assert.equal(Object.isFrozen(a), true);
        assert.notEqual(createFillGradientTemplate('linear', '#111111', '#222222'), a);
    });

    it('readFillGradientTemplate：null・undefined は null、値からは種類と2色（凍結・引数は変えない）', () => {
        assert.equal(readFillGradientTemplate(null), null);
        assert.equal(readFillGradientTemplate(undefined), null);
        const g = makeGradient();
        const t = readFillGradientTemplate(g);
        assert.deepEqual(t, { type: 'radial', startColor: '#111111', endColor: '#22222280' });
        assert.equal(Object.isFrozen(t), true);
        assert.deepEqual(g, makeGradient());
    });

    it('placeFillGradientTemplate は placeSampledFillGradient と同じ値で、新しい凍結でないオブジェクト', () => {
        const g = makeGradient();
        const t = readFillGradientTemplate(g);
        const bounds = { ...BOUNDS };
        const placed = placeFillGradientTemplate(t, bounds);
        assert.deepEqual(placed, placeSampledFillGradient(g, bounds));
        assert.deepEqual(bounds, BOUNDS);
        assert.equal(Object.isFrozen(placed), false);
        assert.notEqual(placeFillGradientTemplate(t, bounds), placed);
        const linear = createFillGradientTemplate('linear', '#ff0000', '#00ff00');
        const expected = replaceGradientStopColor(
            planFillTypeChange('#ff0000', null, 'linear', BOUNDS, FALLBACK).gradient, 'end', '#00ff00'
        );
        assert.deepEqual(placeFillGradientTemplate(linear, BOUNDS), expected);
    });

    it('replaceGradientTemplateColor：始まり・終わりの両側（引数は変えない・凍結）', () => {
        const t = createFillGradientTemplate('linear', '#111111', '#222222');
        const start = replaceGradientTemplateColor(t, 'start', '#333333');
        const end = replaceGradientTemplateColor(t, 'end', '#444444');
        assert.deepEqual(start, { type: 'linear', startColor: '#333333', endColor: '#222222' });
        assert.deepEqual(end, { type: 'linear', startColor: '#111111', endColor: '#444444' });
        assert.deepEqual(t, { type: 'linear', startColor: '#111111', endColor: '#222222' });
        assert.equal(Object.isFrozen(start), true);
        assert.notEqual(start, t);
    });

    describe('planFillTemplateTypeChange は planFillTypeChange と同じ色を返す', () => {
        /** planFillTypeChange の結果を種類と2色へ読み替える。 */
        const asTemplatePlan = (plan) => {
            if (plan === null) return null;
            const out = { template: readFillGradientTemplate(plan.gradient) };
            if (Object.hasOwn(plan, 'color')) out.color = plan.color;
            return out;
        };
        const cases = [
            ['単色→線形', '#ff0000', null, 'linear'],
            ['単色→円形', '#ff000080', null, 'radial'],
            ['単色→線形（色が読めない）', 'red', null, 'linear'],
            ['塗りOFF（単色）→円形', null, null, 'radial'],
            ['線形→円形', '#ffffff', 'linear', 'radial'],
            ['円形→線形（塗りOFF）', null, 'radial', 'linear'],
            ['線形→単色', '#ff0000', 'linear', 'solid'],
            ['円形→単色（塗りOFF）', null, 'radial', 'solid'],
            ['単色→単色', '#ff0000', null, 'solid'],
            ['同じ種類', '#ff0000', 'linear', 'linear'],
            ['同じ種類（塗りOFF）', null, 'radial', 'radial'],
            ['未知の種類', '#ff0000', null, 'conic']
        ];
        for (const [name, color, gradientType, nextType] of cases) {
            it(name, () => {
                const gradient = gradientType === null
                    ? null
                    : { ...makeGradient(), type: gradientType };
                const template = readFillGradientTemplate(gradient);
                const expected = asTemplatePlan(planFillTypeChange(color, gradient, nextType, BOUNDS, FALLBACK));
                assert.deepEqual(planFillTemplateTypeChange(color, template, nextType, FALLBACK), expected);
            });
        }

        it('undefined の今の値は単色。作る値は凍結し、引数は変えない', () => {
            const plan = planFillTemplateTypeChange('#00ff00', undefined, 'linear', FALLBACK);
            assert.deepEqual(plan, {
                template: { type: 'linear', startColor: '#00ff00', endColor: '#00ff0000' }
            });
            assert.equal(Object.isFrozen(plan.template), true);
            const current = createFillGradientTemplate('radial', '#111111', '#222222');
            const back = planFillTemplateTypeChange('#abcdef', current, 'solid', FALLBACK);
            assert.deepEqual(back, { template: null, color: '#111111' });
            assert.deepEqual(current, { type: 'radial', startColor: '#111111', endColor: '#222222' });
        });

        it('塗りOFFから種類を選ぶと color に始まりの色が足され、色が読めなければ控えの色', () => {
            assert.deepEqual(planFillTemplateTypeChange(null, null, 'linear', FALLBACK).color, FALLBACK);
            assert.equal(Object.hasOwn(planFillTemplateTypeChange('#ff0000', null, 'linear', FALLBACK), 'color'), false);
        });
    });
});
