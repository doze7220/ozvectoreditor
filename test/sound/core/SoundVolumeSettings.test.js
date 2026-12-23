/**
 * 責務: SoundVolumeSettings（サウンドの音量の今の値）の振る舞いを検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SoundVolumeSettings } from '../../../js/sound/core/SoundVolumeSettings.js';
import { DEFAULT_SOUND_VOLUME } from '../../../js/sound/core/SoundVolumeRules.js';

test('初期値：正しい値はそのまま、そうでなければ初期値', () => {
    assert.equal(new SoundVolumeSettings(40).getVolume(), 40);
    assert.equal(new SoundVolumeSettings(0).getVolume(), 0);
    assert.equal(new SoundVolumeSettings().getVolume(), DEFAULT_SOUND_VOLUME);
    assert.equal(new SoundVolumeSettings(101).getVolume(), DEFAULT_SOUND_VOLUME);
    assert.equal(new SoundVolumeSettings('30').getVolume(), DEFAULT_SOUND_VOLUME);
});

test('applyInput：結果の値を返し、今の値になり、変わったときだけ通知する', () => {
    const s = new SoundVolumeSettings(20);
    let count = 0;
    s.onChange(() => { count += 1; });
    assert.equal(s.applyInput('50'), 50);
    assert.equal(s.getVolume(), 50);
    assert.equal(count, 1);
    assert.equal(s.applyInput('50.2'), 50);
    assert.equal(count, 1);
});

test('applyInput：範囲外は端に直し、数でないときは今の値のまま通知しない', () => {
    const s = new SoundVolumeSettings(20);
    let count = 0;
    s.onChange(() => { count += 1; });
    assert.equal(s.applyInput('500'), 100);
    assert.equal(count, 1);
    assert.equal(s.applyInput('abc'), 100);
    assert.equal(s.applyInput(''), 100);
    assert.equal(count, 1);
    assert.equal(s.applyInput('-1'), 0);
    assert.equal(count, 2);
});

test('onChange：関数以外は無視する', () => {
    const s = new SoundVolumeSettings(20);
    s.onChange(null);
    s.onChange('x');
    assert.equal(s.applyInput('30'), 30);
});
