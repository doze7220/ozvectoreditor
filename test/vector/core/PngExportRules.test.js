/**
 * 責務: PngExportRules（PNG出力の幅・高さの検証・保存値の読み直し・形の規則）の振る舞いを検証する。
 */
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import {
    PNG_SIZE_MIN,
    PNG_SIZE_MAX,
    DEFAULT_PNG_SIZE,
    isValidPngSize,
    parsePngSizeText,
    resolvePngSizeInput,
    resolveStoredPngSize,
    formatStoredPngSize
} from '../../../js/vector/core/PngExportRules.js';

describe('PngExportRules', () => {
    test('範囲と初期値', () => {
        assert.equal(PNG_SIZE_MIN, 1);
        assert.equal(PNG_SIZE_MAX, 4096);
        assert.deepEqual(DEFAULT_PNG_SIZE, { width: 512, height: 512 });
        assert.ok(Object.isFrozen(DEFAULT_PNG_SIZE));
    });

    test('isValidPngSize', () => {
        assert.equal(isValidPngSize(1), true);
        assert.equal(isValidPngSize(4096), true);
        for (const v of [0, 4097, 1.5, NaN, '512', null, undefined]) {
            assert.equal(isValidPngSize(v), false);
        }
    });

    test('parsePngSizeText', () => {
        assert.equal(parsePngSizeText('512'), 512);
        assert.equal(parsePngSizeText(' 256 '), 256);
        assert.equal(parsePngSizeText('0512'), 512);
        for (const v of ['', '0', '4097', '5000', '1.5', '-1', '1e3', 'abc', null, 512]) {
            assert.equal(parsePngSizeText(v), null);
        }
    });

    test('resolvePngSizeInput', () => {
        assert.deepEqual(resolvePngSizeInput('100', '200'), { ok: true, width: 100, height: 200 });
        assert.deepEqual(resolvePngSizeInput('100', ''), { ok: false, width: null, height: null });
        assert.deepEqual(resolvePngSizeInput('0', '200'), { ok: false, width: null, height: null });
        assert.notEqual(resolvePngSizeInput('1', '1'), resolvePngSizeInput('1', '1'));
    });

    test('resolveStoredPngSize: 読めない値は初期値の新しいオブジェクト', () => {
        for (const v of [null, '{', '[]', '{"width":0,"height":10}', '{"width":5000,"height":10}', '{"width":1.5,"height":10}', '{"width":10}', '"x"', 'null']) {
            const r = resolveStoredPngSize(v);
            assert.deepEqual(r, { width: 512, height: 512 });
            assert.notEqual(r, DEFAULT_PNG_SIZE);
        }
    });

    test('resolveStoredPngSize: 正しい値はその値', () => {
        assert.deepEqual(resolveStoredPngSize('{"width":64,"height":4096}'), { width: 64, height: 4096 });
    });

    test('formatStoredPngSize と resolveStoredPngSize の往復', () => {
        const size = { width: 300, height: 77 };
        assert.deepEqual(resolveStoredPngSize(formatStoredPngSize(size)), size);
        assert.equal(formatStoredPngSize({ width: 1, height: 2, extra: 3 }), '{"width":1,"height":2}');
    });
});
