/**
 * 責務: CharacterPartFieldSettings（パーツの欄の比率の鍵の保持・切り替え・変更通知）の振る舞いを検証する。
 */
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterPartFieldSettings } from '../../../js/character/core/CharacterPartFieldSettings.js';

describe('CharacterPartFieldSettings', () => {
    test('初めは鍵が掛かっている', () => {
        assert.equal(new CharacterPartFieldSettings().isAspectLocked(), true);
    });

    test('toggleAspectLock は反転して1回ずつ通知する', () => {
        const s = new CharacterPartFieldSettings();
        let n = 0;
        s.onChange(() => { n++; });
        s.toggleAspectLock();
        assert.equal(s.isAspectLocked(), false);
        assert.equal(n, 1);
        s.toggleAspectLock();
        assert.equal(s.isAspectLocked(), true);
        assert.equal(n, 2);
    });

    test('onChange は関数以外を無視する（例外も出ない）', () => {
        const s = new CharacterPartFieldSettings();
        s.onChange(null);
        s.onChange(undefined);
        s.onChange('x');
        s.onChange({});
        assert.doesNotThrow(() => s.toggleAspectLock());
    });

    test('複数登録は登録順にすべて引数なしで呼ばれる', () => {
        const s = new CharacterPartFieldSettings();
        const calls = [];
        s.onChange((...args) => calls.push(['a', args.length]));
        s.onChange((...args) => calls.push(['b', args.length]));
        s.toggleAspectLock();
        assert.deepEqual(calls, [['a', 0], ['b', 0]]);
    });
});
