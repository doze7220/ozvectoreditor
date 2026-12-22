/**
 * 責務: PngSizeStorage（PNG出力の幅・高さの localStorage への読み書き）の振る舞いを検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PngSizeStorage, PNG_SIZE_STORAGE_KEY } from '../../../js/vector/io/PngSizeStorage.js';
import { formatStoredPngSize } from '../../../js/vector/core/PngExportRules.js';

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

test('保存して読み直すと同じ値', () => {
    const storage = createFakeStorage();
    const s = new PngSizeStorage({ getStorage: () => storage });
    s.save({ width: 300, height: 4096 });
    assert.deepEqual(s.load(), { width: 300, height: 4096 });
});

test('何も無ければ512×512', () => {
    const s = new PngSizeStorage({ getStorage: () => createFakeStorage() });
    assert.deepEqual(s.load(), { width: 512, height: 512 });
});

test('壊れた値・範囲外は512×512', () => {
    for (const bad of ['{', '[]', JSON.stringify({ width: 0, height: 10 }), JSON.stringify({ width: 5000, height: 10 })]) {
        const s = new PngSizeStorage({ getStorage: () => createFakeStorage({ [PNG_SIZE_STORAGE_KEY]: bad }) });
        assert.deepEqual(s.load(), { width: 512, height: 512 });
    }
});

test('getItem が例外でも512×512', () => {
    const s = new PngSizeStorage({
        getStorage: () => ({ getItem: () => { throw new Error('x'); }, setItem: () => {} }),
    });
    assert.deepEqual(s.load(), { width: 512, height: 512 });
});

test('getStorage 自体が例外でも512×512', () => {
    const s = new PngSizeStorage({ getStorage: () => { throw new Error('denied'); } });
    assert.deepEqual(s.load(), { width: 512, height: 512 });
});

test('setItem が例外でも投げず console.warn する', (t) => {
    const warn = t.mock.method(console, 'warn', () => {});
    const s = new PngSizeStorage({
        getStorage: () => ({ getItem: () => null, setItem: () => { throw new Error('quota'); } }),
    });
    assert.doesNotThrow(() => s.save({ width: 10, height: 10 }));
    assert.equal(warn.mock.callCount(), 1);
});

test('getStorage 自体が例外でも save は投げず console.warn する', (t) => {
    const warn = t.mock.method(console, 'warn', () => {});
    const s = new PngSizeStorage({ getStorage: () => { throw new Error('denied'); } });
    assert.doesNotThrow(() => s.save({ width: 10, height: 10 }));
    assert.equal(warn.mock.callCount(), 1);
});

test('範囲外・整数でない値の save は setItem を呼ばない', () => {
    const storage = createFakeStorage();
    const s = new PngSizeStorage({ getStorage: () => storage });
    s.save({ width: 0, height: 10 });
    s.save({ width: 10, height: 4097 });
    s.save({ width: 1.5, height: 10 });
    s.save({ width: '10', height: 10 });
    assert.equal(storage.calls.setItem.length, 0);
});

test('clear の後の load は512×512で、clear は true を返す', () => {
    const storage = createFakeStorage();
    const s = new PngSizeStorage({ getStorage: () => storage });
    s.save({ width: 300, height: 200 });
    assert.equal(s.clear(), true);
    assert.equal(storage.data.has(PNG_SIZE_STORAGE_KEY), false);
    assert.deepEqual(s.load(), { width: 512, height: 512 });
});

test('removeItem が例外でも clear は投げず console.warn して false', (t) => {
    const warn = t.mock.method(console, 'warn', () => {});
    const s = new PngSizeStorage({
        getStorage: () => ({ getItem: () => null, setItem: () => {}, removeItem: () => { throw new Error('denied'); } }),
    });
    assert.doesNotThrow(() => s.clear());
    assert.equal(s.clear(), false);
    assert.equal(warn.mock.callCount(), 2);
});

test('getStorage 自体が例外でも clear は投げず false', (t) => {
    t.mock.method(console, 'warn', () => {});
    const s = new PngSizeStorage({ getStorage: () => { throw new Error('denied'); } });
    assert.equal(s.clear(), false);
});

test('保存のキーは1つで値は formatStoredPngSize の形', () => {
    const storage = createFakeStorage();
    const s = new PngSizeStorage({ getStorage: () => storage });
    s.save({ width: 64, height: 128 });
    assert.deepEqual(storage.calls.setItem, [[PNG_SIZE_STORAGE_KEY, formatStoredPngSize({ width: 64, height: 128 })]]);
    assert.equal(PNG_SIZE_STORAGE_KEY, 'oz-vector-editor.pngExportSize');
});
