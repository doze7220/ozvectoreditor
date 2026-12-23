/**
 * 責務: SoundVolumeRules（サウンドの音量の値の規則）の振る舞いを検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    SOUND_VOLUME_MIN,
    SOUND_VOLUME_MAX,
    DEFAULT_SOUND_VOLUME,
    isValidSoundVolume,
    resolveSoundVolumeInput,
    resolveStoredSoundVolume,
    formatStoredSoundVolume,
    toSoundVolumeRatio,
} from '../../../js/sound/core/SoundVolumeRules.js';

test('範囲・初期値', () => {
    assert.equal(SOUND_VOLUME_MIN, 0);
    assert.equal(SOUND_VOLUME_MAX, 100);
    assert.equal(DEFAULT_SOUND_VOLUME, 100);
});

test('isValidSoundVolume: 0〜100の整数だけ真', () => {
    for (const v of [0, 1, 50, 100]) assert.equal(isValidSoundVolume(v), true);
    for (const v of [-1, 101, 0.5, NaN, Infinity, '50', null, undefined]) assert.equal(isValidSoundVolume(v), false);
});

test('resolveSoundVolumeInput: 範囲の中の整数はそのまま', () => {
    assert.equal(resolveSoundVolumeInput('0', 50), 0);
    assert.equal(resolveSoundVolumeInput(' 30 ', 50), 30);
    assert.equal(resolveSoundVolumeInput('100', 50), 100);
});

test('resolveSoundVolumeInput: 範囲の外は端、小数は四捨五入', () => {
    assert.equal(resolveSoundVolumeInput('-5', 50), 0);
    assert.equal(resolveSoundVolumeInput('999', 50), 100);
    assert.equal(resolveSoundVolumeInput('30.4', 50), 30);
    assert.equal(resolveSoundVolumeInput('30.5', 50), 31);
});

test('resolveSoundVolumeInput: 数でない・空・文字列でないときは直前の値', () => {
    for (const text of ['abc', '', '   ', 'NaN', 'Infinity', null, undefined, 5]) {
        assert.equal(resolveSoundVolumeInput(text, 40), 40);
    }
});

test('resolveSoundVolumeInput: 直前の値が不正なら初期値', () => {
    assert.equal(resolveSoundVolumeInput('abc', 101), DEFAULT_SOUND_VOLUME);
    assert.equal(resolveSoundVolumeInput('', undefined), DEFAULT_SOUND_VOLUME);
});

test('保存の文字列は往復する', () => {
    for (const v of [0, 1, 50, 100]) {
        assert.equal(resolveStoredSoundVolume(formatStoredSoundVolume(v)), v);
    }
    assert.equal(formatStoredSoundVolume(35), '35');
});

test('resolveStoredSoundVolume: null・壊れた値・小数・範囲外は初期値', () => {
    for (const text of [null, undefined, '', 'abc', '{', '0.5', '101', '-1', 'Infinity', 3]) {
        assert.equal(resolveStoredSoundVolume(text), DEFAULT_SOUND_VOLUME);
    }
});

test('toSoundVolumeRatio: 0〜1の割合。正しくない値は初期値の割合', () => {
    assert.equal(toSoundVolumeRatio(0), 0);
    assert.equal(toSoundVolumeRatio(25), 0.25);
    assert.equal(toSoundVolumeRatio(100), 1);
    for (const bad of [-1, 101, '50', NaN, undefined]) assert.equal(toSoundVolumeRatio(bad), 1);
});
