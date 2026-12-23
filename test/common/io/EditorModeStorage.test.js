/**
 * 責務: EditorModeStorage（最後に使っていたモードの localStorage への読み書き）の振る舞いを検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EditorModeStorage, EDITOR_MODE_STORAGE_KEY } from '../../../js/common/io/EditorModeStorage.js';

/** 偽の保存先を作る。 */
function createFakeStorage(initial = {}) {
    const data = new Map(Object.entries(initial));
    return {
        data,
        getItem: (key) => (data.has(key) ? data.get(key) : null),
        setItem: (key, value) => { data.set(key, value); },
        removeItem: (key) => { data.delete(key); },
    };
}

/** 警告を黙らせて関数を実行する。 */
function quiet(fn) {
    const original = console.warn;
    console.warn = () => {};
    try {
        return fn();
    } finally {
        console.warn = original;
    }
}

test('保存して読み直すと同じ値', () => {
    const storage = createFakeStorage();
    const s = new EditorModeStorage({ getStorage: () => storage });
    s.save('character');
    assert.equal(storage.data.get(EDITOR_MODE_STORAGE_KEY), 'character');
    assert.equal(s.load(), 'character');
});

test('サウンドも保存して読み直せる', () => {
    const storage = createFakeStorage();
    const s = new EditorModeStorage({ getStorage: () => storage });
    s.save('sound');
    assert.equal(storage.data.get(EDITOR_MODE_STORAGE_KEY), 'sound');
    assert.equal(s.load(), 'sound');
});

test('何も無い・知らない値はベクター', () => {
    const empty = new EditorModeStorage({ getStorage: () => createFakeStorage() });
    assert.equal(empty.load(), 'vector');
    const bad = new EditorModeStorage({ getStorage: () => createFakeStorage({ [EDITOR_MODE_STORAGE_KEY]: 'zzz' }) });
    assert.equal(bad.load(), 'vector');
});

test('知らない値は保存しない', () => {
    const storage = createFakeStorage();
    new EditorModeStorage({ getStorage: () => storage }).save('zzz');
    assert.equal(storage.data.size, 0);
});

test('clear は消して真を返す', () => {
    const storage = createFakeStorage({ [EDITOR_MODE_STORAGE_KEY]: 'character' });
    const s = new EditorModeStorage({ getStorage: () => storage });
    assert.equal(s.clear(), true);
    assert.equal(s.load(), 'vector');
});

test('保存先が例外を投げても例外を投げない', () => {
    const s = new EditorModeStorage({ getStorage: () => { throw new Error('denied'); } });
    assert.equal(s.load(), 'vector');
    quiet(() => s.save('character'));
    assert.equal(quiet(() => s.clear()), false);
});

test('setItem が例外を投げても例外を投げない', () => {
    const storage = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => { throw new Error('x'); } };
    const s = new EditorModeStorage({ getStorage: () => storage });
    quiet(() => s.save('character'));
    assert.equal(quiet(() => s.clear()), false);
});
