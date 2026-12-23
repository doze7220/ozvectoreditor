/**
 * 責務: SoundFileRules（音のファイルの見分け）のテスト。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveSoundFileKind } from '../../../js/common/core/SoundFileRules.js';

test('resolveSoundFileKind: 3つの種類を、大文字の拡張子も含めて見分ける', () => {
    assert.equal(resolveSoundFileKind('shot.chip.json'), 'chip');
    assert.equal(resolveSoundFileKind('SHOT.Chip.JSON'), 'chip');
    assert.equal(resolveSoundFileKind('bgm.mp3'), 'mp3');
    assert.equal(resolveSoundFileKind('bgm.MP3'), 'mp3');
    assert.equal(resolveSoundFileKind('se.wav'), 'wav');
    assert.equal(resolveSoundFileKind('se.WAV'), 'wav');
});

test('resolveSoundFileKind: 音でない名前・拡張子だけの名前は null', () => {
    for (const name of ['.json', 'data.json', 'chip.json', '.chip.json', '.mp3', '.wav', 'wav', 'shot', '', 'a.wav.txt', 'a.ogg']) {
        assert.equal(resolveSoundFileKind(name), null, name);
    }
});

test('resolveSoundFileKind: 文字列でない値は null', () => {
    for (const value of [undefined, null, 1, {}, ['a.wav']]) {
        assert.equal(resolveSoundFileKind(value), null);
    }
});
