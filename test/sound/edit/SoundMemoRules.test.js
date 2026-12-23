/**
 * 責務: SoundMemoRules（覚え書きの取り出し）のテスト。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { extractSoundMemo } from '../../../js/sound/edit/SoundMemoRules.js';

test('extractSoundMemo: 一番外側の memo の文字列を、改行のまま返す', () => {
    assert.equal(extractSoundMemo('{"memo":"1行目\\n2行目","tracks":[]}'), '1行目\n2行目');
    assert.equal(extractSoundMemo('{"memo":""}'), '');
    assert.equal(extractSoundMemo('{"memo":"<b>x</b>"}'), '<b>x</b>');
});

test('extractSoundMemo: memo が無い・文字列でない・一番外側でないときは null', () => {
    for (const text of ['{}', '{"memo":1}', '{"memo":null}', '{"memo":["a"]}', '{"memo":{}}', '{"a":{"memo":"x"}}']) {
        assert.equal(extractSoundMemo(text), null, text);
    }
});

test('extractSoundMemo: 一番外側がオブジェクトでない・壊れた JSON・空・文字列でない値は null', () => {
    for (const value of ['[{"memo":"x"}]', '"memo"', '1', 'null', '{"memo":"x"', '', undefined, null, { memo: 'x' }]) {
        assert.equal(extractSoundMemo(value), null);
    }
});
