/**
 * 責務: SoundVolumeStorage（サウンドの音量の localStorage への読み書き）の振る舞いを検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SoundVolumeStorage, SOUND_VOLUME_STORAGE_KEY } from '../../../js/sound/io/SoundVolumeStorage.js';
import { DEFAULT_SOUND_VOLUME } from '../../../js/sound/core/SoundVolumeRules.js';

/** 偽の保存先を作る。 */
function createFakeStorage(initial = {}) {
    const data = new Map(Object.entries(initial));
    const calls = { setItem: [] };
    return {
        data,
        calls,
        getItem: (key) => (data.has(key) ? data.get(key) : null),
        setItem: (key, value) => {
            calls.setItem.push([key, value]);
            data.set(key, value);
        },
        removeItem: (key) => {
            data.delete(key);
        },
    };
}

test('キー', () => {
    assert.equal(SOUND_VOLUME_STORAGE_KEY, 'oz-vector-editor.soundVolume');
});

test('保存して読み直すと同じ値（0も）', () => {
    const storage = createFakeStorage();
    const s = new SoundVolumeStorage({ getStorage: () => storage });
    for (const v of [35, 0]) {
        s.save(v);
        assert.equal(storage.data.get(SOUND_VOLUME_STORAGE_KEY), String(v));
        assert.equal(s.load(), v);
    }
});

test('何も無い・壊れた値・範囲外は初期値', () => {
    assert.equal(new SoundVolumeStorage({ getStorage: () => createFakeStorage() }).load(), DEFAULT_SOUND_VOLUME);
    for (const bad of ['abc', '{', '-1', '101', '0.5', '']) {
        const storage = createFakeStorage({ [SOUND_VOLUME_STORAGE_KEY]: bad });
        assert.equal(new SoundVolumeStorage({ getStorage: () => storage }).load(), DEFAULT_SOUND_VOLUME);
    }
});

test('save：正しくない値は書かない', () => {
    const storage = createFakeStorage();
    const s = new SoundVolumeStorage({ getStorage: () => storage });
    for (const bad of [-1, 101, 0.5, NaN, '50', null, undefined]) s.save(bad);
    assert.equal(storage.calls.setItem.length, 0);
});

test('例外を投げない：取得自体・getItem・setItem・removeItem が投げるとき', (t) => {
    t.mock.method(console, 'warn', () => {});
    const throwing = () => { throw new Error('x'); };
    const getThrows = new SoundVolumeStorage({ getStorage: throwing });
    assert.equal(getThrows.load(), DEFAULT_SOUND_VOLUME);
    assert.doesNotThrow(() => getThrows.save(30));
    assert.equal(getThrows.clear(), false);

    const itemThrows = new SoundVolumeStorage({
        getStorage: () => ({ getItem: throwing, setItem: throwing, removeItem: throwing }),
    });
    assert.equal(itemThrows.load(), DEFAULT_SOUND_VOLUME);
    assert.doesNotThrow(() => itemThrows.save(30));
    assert.equal(itemThrows.clear(), false);
});

test('clear：消せたら true で、読み直すと初期値', () => {
    const storage = createFakeStorage();
    const s = new SoundVolumeStorage({ getStorage: () => storage });
    s.save(70);
    assert.equal(s.clear(), true);
    assert.equal(storage.data.has(SOUND_VOLUME_STORAGE_KEY), false);
    assert.equal(s.load(), DEFAULT_SOUND_VOLUME);
});
