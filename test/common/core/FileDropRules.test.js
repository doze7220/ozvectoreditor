/**
 * 責務: FileDropRules（ファイルのドロップの受け付けと開く／インポートの決め方）のテスト。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptsFileDrop, resolveFileDropMode } from '../../../js/common/core/FileDropRules.js';

test('acceptsFileDrop: loading・busy・小窓が開いている間は偽', () => {
    assert.equal(acceptsFileDrop({ fileState: { loading: true }, isDialogOpen: false }), false);
    assert.equal(acceptsFileDrop({ fileState: { busy: true }, isDialogOpen: false }), false);
    assert.equal(acceptsFileDrop({ fileState: {}, isDialogOpen: true }), false);
});

test('acceptsFileDrop: どれも無ければ真。canManage が偽でも真', () => {
    assert.equal(acceptsFileDrop({ fileState: { loading: false, busy: false }, isDialogOpen: false }), true);
    assert.equal(acceptsFileDrop({ fileState: { canManage: false }, isDialogOpen: false }), true);
});

test('acceptsFileDrop: fileState が無ければ loading・busy が無いものとして扱う', () => {
    assert.equal(acceptsFileDrop({ fileState: undefined, isDialogOpen: false }), true);
    assert.equal(acceptsFileDrop({ fileState: null, isDialogOpen: false }), true);
});

test('acceptsFileDrop: isDialogOpen が true 以外なら開いていないものとして扱う', () => {
    for (const value of [undefined, 1, 'true', false]) {
        assert.equal(acceptsFileDrop({ fileState: {}, isDialogOpen: value }), true);
    }
});

test('resolveFileDropMode: true だけ import、それ以外は open', () => {
    assert.equal(resolveFileDropMode(true), 'import');
    assert.equal(resolveFileDropMode(false), 'open');
    assert.equal(resolveFileDropMode(undefined), 'open');
    assert.equal(resolveFileDropMode(1), 'open');
});

test('resolveFileDropMode: isCharacterMode が true なら Shift によらず character', () => {
    assert.equal(resolveFileDropMode(true, true), 'character');
    assert.equal(resolveFileDropMode(false, true), 'character');
    assert.equal(resolveFileDropMode(undefined, true), 'character');
});

test('resolveFileDropMode: isCharacterMode の省略・true 以外は今までと同じ', () => {
    assert.equal(resolveFileDropMode(true, false), 'import');
    assert.equal(resolveFileDropMode(false, undefined), 'open');
    assert.equal(resolveFileDropMode(true, 1), 'import');
    assert.equal(resolveFileDropMode(false, 'true'), 'open');
});
