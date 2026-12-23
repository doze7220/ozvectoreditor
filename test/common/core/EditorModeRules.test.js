/**
 * 責務: EditorModeRules（モードの名前・一覧の中身と開いている間のキー・覚えた値の読み取り・切り替えの受理・タイトル）の振る舞いを検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    EDITOR_MODE,
    isEditorMode,
    getEditorModeLabel,
    listEditorModeItems,
    resolveModeMenuKey,
    resolveStoredEditorMode,
    canSwitchEditorMode,
    resolveDocumentTitle,
} from '../../../js/common/core/EditorModeRules.js';

test('表示する名前', () => {
    assert.equal(getEditorModeLabel(EDITOR_MODE.VECTOR), 'モード：ベクターエディタ');
    assert.equal(getEditorModeLabel(EDITOR_MODE.CHARACTER), 'モード：キャラクターエディタ');
    assert.equal(getEditorModeLabel(EDITOR_MODE.SOUND), 'モード：サウンド');
});

test('知らないモードの表示名はベクター', () => {
    assert.equal(getEditorModeLabel('x'), 'モード：ベクターエディタ');
    assert.equal(getEditorModeLabel(undefined), 'モード：ベクターエディタ');
});

test('一覧の中身は EDITOR_MODE の順で、今のモードに印が付く', () => {
    assert.deepEqual(listEditorModeItems('character'), [
        { mode: 'vector', name: 'ベクターエディタ', isCurrent: false },
        { mode: 'character', name: 'キャラクターエディタ', isCurrent: true },
        { mode: 'sound', name: 'サウンド', isCurrent: false },
    ]);
    assert.deepEqual(listEditorModeItems('x').map((item) => item.isCurrent), [true, false, false]);
});

test('一覧を開いている間のキーの扱い', () => {
    assert.equal(resolveModeMenuKey({ key: 'Escape' }), 'close');
    assert.equal(resolveModeMenuKey({ key: 'Escape', isComposing: true }), 'pass');
    assert.equal(resolveModeMenuKey({ key: 'Alt' }), 'ignore');
    assert.equal(resolveModeMenuKey({ key: 'F4', altKey: true }), 'ignore');
    assert.equal(resolveModeMenuKey({ key: 'F5' }), 'pass');
    assert.equal(resolveModeMenuKey({ key: 'F12' }), 'pass');
    assert.equal(resolveModeMenuKey({ key: 'r', ctrlKey: true }), 'pass');
    assert.equal(resolveModeMenuKey({ key: 'R', metaKey: true }), 'pass');
    assert.equal(resolveModeMenuKey({ key: 'v', ctrlKey: true }), 'block');
    assert.equal(resolveModeMenuKey({ key: 'Tab' }), 'block');
    assert.equal(resolveModeMenuKey({ key: 'r' }), 'block');
    assert.equal(resolveModeMenuKey({ key: 'F' }), 'block');
});

test('isEditorMode は知っているモードだけ真', () => {
    assert.equal(isEditorMode('vector'), true);
    assert.equal(isEditorMode('character'), true);
    assert.equal(isEditorMode('sound'), true);
    assert.equal(isEditorMode('x'), false);
    assert.equal(isEditorMode(null), false);
});

test('覚えた文字列の読み取り：知らない値・null はベクター', () => {
    assert.equal(resolveStoredEditorMode('character'), 'character');
    assert.equal(resolveStoredEditorMode('vector'), 'vector');
    assert.equal(resolveStoredEditorMode('sound'), 'sound');
    assert.equal(resolveStoredEditorMode('other'), 'vector');
    assert.equal(resolveStoredEditorMode(null), 'vector');
    assert.equal(resolveStoredEditorMode(undefined), 'vector');
    assert.equal(resolveStoredEditorMode(1), 'vector');
});

test('切り替えの受理：並びのどれか1つでも真なら偽', () => {
    const idle = { loading: false, busy: false };
    const base = { states: [idle, idle], draggings: [false, false] };
    assert.equal(canSwitchEditorMode(base), true);
    assert.equal(canSwitchEditorMode({ ...base, states: [{ loading: true, busy: false }, idle] }), false);
    assert.equal(canSwitchEditorMode({ ...base, states: [{ loading: false, busy: true }, idle] }), false);
    assert.equal(canSwitchEditorMode({ ...base, states: [idle, { loading: true, busy: false }] }), false);
    assert.equal(canSwitchEditorMode({ ...base, states: [idle, { loading: false, busy: true }] }), false);
    assert.equal(canSwitchEditorMode({ ...base, draggings: [true, false] }), false);
    assert.equal(canSwitchEditorMode({ ...base, draggings: [false, true] }), false);
});

test('切り替えの受理：空の並び・欠けた状態は妨げない', () => {
    assert.equal(canSwitchEditorMode({ states: [], draggings: [] }), true);
    assert.equal(canSwitchEditorMode({}), true);
    assert.equal(canSwitchEditorMode({ states: [undefined, {}], draggings: [undefined] }), true);
});

test('タイトル', () => {
    assert.equal(resolveDocumentTitle(null), 'OZ Vector Editor');
    assert.equal(resolveDocumentTitle('キャラクター 1'), 'キャラクター 1 - OZ Vector Editor');
});
