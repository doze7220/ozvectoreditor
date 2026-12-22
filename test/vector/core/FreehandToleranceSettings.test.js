/**
 * 責務: FreehandToleranceSettings（フリーハンドの精度の今の値）の振る舞いを検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FreehandToleranceSettings } from '../../../js/vector/core/FreehandToleranceSettings.js';
import { DEFAULT_FREEHAND_TOLERANCE } from '../../../js/vector/core/FreehandToleranceRules.js';

test('初期値：正しい値はそのまま、そうでなければ初期値', () => {
    assert.equal(new FreehandToleranceSettings(4).getTolerance(), 4);
    assert.equal(new FreehandToleranceSettings().getTolerance(), DEFAULT_FREEHAND_TOLERANCE);
    assert.equal(new FreehandToleranceSettings(99).getTolerance(), DEFAULT_FREEHAND_TOLERANCE);
    assert.equal(new FreehandToleranceSettings('3').getTolerance(), DEFAULT_FREEHAND_TOLERANCE);
});

test('applyInput：結果の値を返し、今の値になり、変わったときだけ通知する', () => {
    const s = new FreehandToleranceSettings(2);
    let count = 0;
    s.onChange(() => { count += 1; });
    assert.equal(s.applyInput('5'), 5);
    assert.equal(s.getTolerance(), 5);
    assert.equal(count, 1);
    assert.equal(s.applyInput('5'), 5);
    assert.equal(count, 1);
});

test('applyInput：範囲外は端に直し、数でないときは今の値のまま通知しない', () => {
    const s = new FreehandToleranceSettings(2);
    let count = 0;
    s.onChange(() => { count += 1; });
    assert.equal(s.applyInput('100'), 10);
    assert.equal(count, 1);
    assert.equal(s.applyInput('abc'), 10);
    assert.equal(s.applyInput(''), 10);
    assert.equal(count, 1);
    assert.equal(s.applyInput('0'), 0.5);
    assert.equal(count, 2);
});

test('onChange：関数以外は無視する', () => {
    const s = new FreehandToleranceSettings(2);
    s.onChange(null);
    s.onChange('x');
    assert.equal(s.applyInput('3'), 3);
});
