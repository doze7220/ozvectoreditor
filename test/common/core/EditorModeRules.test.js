/**
 * 責務: EditorModeRules（モードの名前・次のモード・覚えた値の読み取り・切り替えの受理・タイトル）の振る舞いを検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    EDITOR_MODE,
    isEditorMode,
    getEditorModeLabel,
    resolveNextEditorMode,
    resolveStoredEditorMode,
    canSwitchEditorMode,
    resolveDocumentTitle,
} from '../../../js/common/core/EditorModeRules.js';

test('表示する名前', () => {
    assert.equal(getEditorModeLabel(EDITOR_MODE.VECTOR), 'モード：ベクターエディタ');
    assert.equal(getEditorModeLabel(EDITOR_MODE.CHARACTER), 'モード：キャラクターエディタ');
});

test('次のモードは入れ替わる', () => {
    assert.equal(resolveNextEditorMode(EDITOR_MODE.VECTOR), EDITOR_MODE.CHARACTER);
    assert.equal(resolveNextEditorMode(EDITOR_MODE.CHARACTER), EDITOR_MODE.VECTOR);
});

test('isEditorMode は知っているモードだけ真', () => {
    assert.equal(isEditorMode('vector'), true);
    assert.equal(isEditorMode('character'), true);
    assert.equal(isEditorMode('x'), false);
    assert.equal(isEditorMode(null), false);
});

test('覚えた文字列の読み取り：知らない値・null はベクター', () => {
    assert.equal(resolveStoredEditorMode('character'), 'character');
    assert.equal(resolveStoredEditorMode('vector'), 'vector');
    assert.equal(resolveStoredEditorMode('other'), 'vector');
    assert.equal(resolveStoredEditorMode(null), 'vector');
    assert.equal(resolveStoredEditorMode(undefined), 'vector');
    assert.equal(resolveStoredEditorMode(1), 'vector');
});

test('切り替えの受理：すべて偽のときだけ真', () => {
    const idle = { loading: false, busy: false };
    const base = { canvasState: idle, characterState: idle, isVectorDragging: false, isCharacterDragging: false };
    assert.equal(canSwitchEditorMode(base), true);
    assert.equal(canSwitchEditorMode({ ...base, canvasState: { loading: true, busy: false } }), false);
    assert.equal(canSwitchEditorMode({ ...base, canvasState: { loading: false, busy: true } }), false);
    assert.equal(canSwitchEditorMode({ ...base, characterState: { loading: true, busy: false } }), false);
    assert.equal(canSwitchEditorMode({ ...base, characterState: { loading: false, busy: true } }), false);
    assert.equal(canSwitchEditorMode({ ...base, isVectorDragging: true }), false);
    assert.equal(canSwitchEditorMode({ ...base, isCharacterDragging: true }), false);
});

test('タイトル', () => {
    assert.equal(resolveDocumentTitle(null), 'OZ Vector Editor');
    assert.equal(resolveDocumentTitle('キャラクター 1'), 'キャラクター 1 - OZ Vector Editor');
});
