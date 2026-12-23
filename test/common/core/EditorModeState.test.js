/**
 * 責務: EditorModeState（今のモードの保持・切り替え・通知）の振る舞いを検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EditorModeState } from '../../../js/common/core/EditorModeState.js';

test('初めの値はコンストラクタで受け、通知は来ない', () => {
    const s = new EditorModeState('character');
    assert.equal(s.getMode(), 'character');
    assert.equal(s.isCharacter(), true);
    assert.equal(s.isVector(), false);
});

test('省略・知らない初めの値はベクター', () => {
    assert.equal(new EditorModeState().getMode(), 'vector');
    assert.equal(new EditorModeState('x').getMode(), 'vector');
});

test('setMode で替わると通知する。同じ値は通知しない', () => {
    const s = new EditorModeState('vector');
    const calls = [];
    s.onChange((m) => calls.push(m));
    s.setMode('vector');
    assert.deepEqual(calls, []);
    s.setMode('character');
    assert.deepEqual(calls, ['character']);
    assert.equal(s.isCharacter(), true);
});

test('isSound はサウンドのときだけ真', () => {
    const s = new EditorModeState('sound');
    assert.equal(s.getMode(), 'sound');
    assert.equal(s.isSound(), true);
    assert.equal(s.isVector(), false);
    assert.equal(s.isCharacter(), false);
    s.setMode('vector');
    assert.equal(s.isSound(), false);
});

test('知らないモードは警告して何もしない', () => {
    const s = new EditorModeState('vector');
    const calls = [];
    s.onChange((m) => calls.push(m));
    const original = console.warn;
    let warned = 0;
    console.warn = () => { warned++; };
    try {
        s.setMode('bogus');
    } finally {
        console.warn = original;
    }
    assert.equal(warned, 1);
    assert.equal(s.getMode(), 'vector');
    assert.deepEqual(calls, []);
});

test('リスナーの例外で残りを止めない', () => {
    const s = new EditorModeState('vector');
    const calls = [];
    s.onChange(() => { throw new Error('x'); });
    s.onChange((m) => calls.push(m));
    const original = console.warn;
    console.warn = () => {};
    try {
        s.setMode('character');
    } finally {
        console.warn = original;
    }
    assert.deepEqual(calls, ['character']);
});
