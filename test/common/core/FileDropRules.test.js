/**
 * 責務: FileDropRules（ファイルのドロップの受け付けと開く／インポートの決め方）のテスト。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { EDITOR_MODE } from '../../../js/common/core/EditorModeRules.js';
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
    assert.equal(resolveFileDropMode(true, EDITOR_MODE.VECTOR), 'import');
    assert.equal(resolveFileDropMode(false, EDITOR_MODE.VECTOR), 'open');
    assert.equal(resolveFileDropMode(undefined, EDITOR_MODE.VECTOR), 'open');
    assert.equal(resolveFileDropMode(1, EDITOR_MODE.VECTOR), 'open');
});

test('resolveFileDropMode: キャラクターエディタは Shift によらず character', () => {
    assert.equal(resolveFileDropMode(true, EDITOR_MODE.CHARACTER), 'character');
    assert.equal(resolveFileDropMode(false, EDITOR_MODE.CHARACTER), 'character');
    assert.equal(resolveFileDropMode(undefined, EDITOR_MODE.CHARACTER), 'character');
});

test('resolveFileDropMode: サウンドは Shift によらず sound', () => {
    assert.equal(resolveFileDropMode(true, EDITOR_MODE.SOUND), 'sound');
    assert.equal(resolveFileDropMode(false, EDITOR_MODE.SOUND), 'sound');
    assert.equal(resolveFileDropMode(undefined, EDITOR_MODE.SOUND), 'sound');
});

test('resolveFileDropMode: 知らないモードは null', () => {
    for (const mode of [undefined, null, '', 'unknown', true, false]) {
        assert.equal(resolveFileDropMode(true, mode), null);
        assert.equal(resolveFileDropMode(false, mode), null);
    }
});
