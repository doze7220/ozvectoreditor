/**
 * 責務: OpacityFieldRules（不透明度の欄の押せる/押せない・混在・出す値の判定と、数字の欄の入力の受理）の振る舞いを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildOpacityFieldView, parseOpacityInput } from '../../js/edit/OpacityFieldRules.js';

describe('buildOpacityFieldView', () => {
    it('対象0個は押せない', () => {
        assert.deepEqual(
            buildOpacityFieldView({ targetOpacities: [], hasSelectedGroup: false }),
            { enabled: false, value: null, mixed: false, sliderValue: 100 }
        );
    });

    it('フォルダを選んでいると対象があっても押せない', () => {
        assert.deepEqual(
            buildOpacityFieldView({ targetOpacities: [30, 30], hasSelectedGroup: true }),
            { enabled: false, value: null, mixed: false, sliderValue: 100 }
        );
    });

    it('値がそろえばその値（1個でも複数でも）', () => {
        assert.deepEqual(
            buildOpacityFieldView({ targetOpacities: [40], hasSelectedGroup: false }),
            { enabled: true, value: 40, mixed: false, sliderValue: 40 }
        );
        assert.deepEqual(
            buildOpacityFieldView({ targetOpacities: [0, 0, 0], hasSelectedGroup: false }),
            { enabled: true, value: 0, mixed: false, sliderValue: 0 }
        );
    });

    it('値がそろわなければ混在で空、つまみは右端', () => {
        assert.deepEqual(
            buildOpacityFieldView({ targetOpacities: [10, 100], hasSelectedGroup: false }),
            { enabled: true, value: null, mixed: true, sliderValue: 100 }
        );
    });
});

describe('parseOpacityInput', () => {
    it('整数・前後の空白つき', () => {
        assert.equal(parseOpacityInput('50'), 50);
        assert.equal(parseOpacityInput('  7 '), 7);
        assert.equal(parseOpacityInput('0'), 0);
        assert.equal(parseOpacityInput('100'), 100);
    });

    it('四捨五入して0〜100に収める', () => {
        assert.equal(parseOpacityInput('50.5'), 51);
        assert.equal(parseOpacityInput('49.4'), 49);
        assert.equal(parseOpacityInput('-3'), 0);
        assert.equal(parseOpacityInput('120'), 100);
    });

    it('読めない入力はnull', () => {
        assert.equal(parseOpacityInput('abc'), null);
        assert.equal(parseOpacityInput(''), null);
        assert.equal(parseOpacityInput('  '), null);
        assert.equal(parseOpacityInput('Infinity'), null);
        assert.equal(parseOpacityInput('NaN'), null);
    });
});
