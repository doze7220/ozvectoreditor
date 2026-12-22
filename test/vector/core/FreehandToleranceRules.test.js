/**
 * 責務: FreehandToleranceRules（フリーハンドの精度の値の規則）の振る舞いを検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    FREEHAND_TOLERANCE_MIN,
    FREEHAND_TOLERANCE_MAX,
    FREEHAND_TOLERANCE_STEP,
    DEFAULT_FREEHAND_TOLERANCE,
    isValidFreehandTolerance,
    resolveFreehandToleranceInput,
    resolveStoredFreehandTolerance,
    formatStoredFreehandTolerance,
} from '../../../js/vector/core/FreehandToleranceRules.js';

test('範囲・刻み・初期値', () => {
    assert.equal(FREEHAND_TOLERANCE_MIN, 0.5);
    assert.equal(FREEHAND_TOLERANCE_MAX, 10);
    assert.equal(FREEHAND_TOLERANCE_STEP, 0.5);
    assert.equal(DEFAULT_FREEHAND_TOLERANCE, 2);
});

test('isValidFreehandTolerance: 範囲の中の有限の数だけ真', () => {
    for (const v of [0.5, 1.3, 2, 10]) assert.equal(isValidFreehandTolerance(v), true);
    for (const v of [0.4, 10.1, NaN, Infinity, '2', null, undefined]) assert.equal(isValidFreehandTolerance(v), false);
});

test('resolveFreehandToleranceInput: 範囲の中はそのまま（0.5の倍数でなくても）', () => {
    assert.equal(resolveFreehandToleranceInput('3', 2), 3);
    assert.equal(resolveFreehandToleranceInput(' 1.3 ', 2), 1.3);
    assert.equal(resolveFreehandToleranceInput('0.5', 2), 0.5);
    assert.equal(resolveFreehandToleranceInput('10', 2), 10);
});

test('resolveFreehandToleranceInput: 範囲外は近い端', () => {
    assert.equal(resolveFreehandToleranceInput('0', 2), 0.5);
    assert.equal(resolveFreehandToleranceInput('-5', 2), 0.5);
    assert.equal(resolveFreehandToleranceInput('99', 2), 10);
});

test('resolveFreehandToleranceInput: 数でない・空・文字列でないときは直前の値', () => {
    for (const text of ['abc', '', '   ', 'NaN', 'Infinity', null, undefined, 5]) {
        assert.equal(resolveFreehandToleranceInput(text, 4), 4);
    }
});

test('resolveFreehandToleranceInput: 直前の値が不正なら初期値', () => {
    assert.equal(resolveFreehandToleranceInput('abc', 99), DEFAULT_FREEHAND_TOLERANCE);
    assert.equal(resolveFreehandToleranceInput('', undefined), DEFAULT_FREEHAND_TOLERANCE);
});

test('保存の文字列は往復する', () => {
    for (const v of [0.5, 1.3, 2, 10]) {
        assert.equal(resolveStoredFreehandTolerance(formatStoredFreehandTolerance(v)), v);
    }
    assert.equal(formatStoredFreehandTolerance(2.5), '2.5');
});

test('resolveStoredFreehandTolerance: null・壊れた値・範囲外は初期値', () => {
    for (const text of [null, undefined, '', 'abc', '{', '0.1', '11', '-1', 'Infinity', 3]) {
        assert.equal(resolveStoredFreehandTolerance(text), DEFAULT_FREEHAND_TOLERANCE);
    }
});
