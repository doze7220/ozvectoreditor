/**
 * 責務: CharacterPartValueRules の角度のそろえ方と倍率の範囲の振る舞いを検証する。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PART_SCALE_RANGE, normalizePartRotation, clampPartScale } from '../../../js/character/core/CharacterPartValueRules.js';

test('normalizePartRotation: -180より大きく180以下にそろえる', () => {
    assert.equal(normalizePartRotation(0), 0);
    assert.equal(normalizePartRotation(90), 90);
    assert.equal(normalizePartRotation(180), 180);
    assert.equal(normalizePartRotation(-180), 180);
    assert.equal(normalizePartRotation(190), -170);
    assert.equal(normalizePartRotation(-190), 170);
    assert.equal(normalizePartRotation(540), 180);
    assert.equal(normalizePartRotation(360), 0);
    assert.equal(normalizePartRotation(-360), 0);
});

test('normalizePartRotation: -0は0にする', () => {
    assert.ok(Object.is(normalizePartRotation(-0), 0));
    assert.ok(Object.is(normalizePartRotation(-360), 0));
});

test('clampPartScale: 範囲の端で止める', () => {
    assert.deepEqual({ ...PART_SCALE_RANGE }, { min: 0.01, max: 100 });
    assert.equal(clampPartScale(1), 1);
    assert.equal(clampPartScale(0.001), 0.01);
    assert.equal(clampPartScale(1000), 100);
    assert.equal(clampPartScale(0.01), 0.01);
    assert.equal(clampPartScale(100), 100);
});
