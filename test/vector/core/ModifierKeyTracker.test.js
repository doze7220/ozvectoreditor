/**
 * 責務：ModifierKeyTracker（修飾キーの今の状態の保持と変更通知）の公開APIを検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ModifierKeyTracker } from '../../../js/vector/core/ModifierKeyTracker.js';

/** 偽の target。購読を記録し、emit で呼ぶ。 */
function createTarget() {
    const handlers = new Map();
    return {
        handlers,
        options: new Map(),
        addEventListener(type, listener, options) {
            handlers.set(type, listener);
            this.options.set(type, options);
        },
        emit(type, event = {}) {
            handlers.get(type)(event);
        }
    };
}

/** 偽の target と通知回数つきの追跡器を作る。 */
function create() {
    const target = createTarget();
    const tracker = new ModifierKeyTracker(target, { readCtrlModifier: (e) => Boolean(e.ctrlKey || e.metaKey) });
    let count = 0;
    tracker.onChange(() => { count += 1; });
    return { target, tracker, calls: () => count };
}

test('初期状態は全部偽で、getState は新しいオブジェクトを返す', () => {
    const { tracker } = create();
    assert.deepEqual(tracker.getState(), { shift: false, alt: false, ctrl: false });
    assert.notEqual(tracker.getState(), tracker.getState());
});

test('keydown・keyup・mousemove・mousedown・mouseup を capture で購読し、wheel は購読しない', () => {
    const { target } = create();
    for (const type of ['keydown', 'keyup', 'mousemove', 'mousedown', 'mouseup']) {
        assert.equal(target.options.get(type).capture, true, type);
    }
    assert.equal(target.handlers.has('wheel'), false);
});

test('キーとマウスのイベントで状態が変わり、変わったときだけ通知する', () => {
    const { target, tracker, calls } = create();
    target.emit('keydown', { shiftKey: true });
    assert.deepEqual(tracker.getState(), { shift: true, alt: false, ctrl: false });
    assert.equal(calls(), 1);
    target.emit('mousemove', { shiftKey: true });
    assert.equal(calls(), 1);
    target.emit('mousedown', { shiftKey: true, altKey: true });
    assert.deepEqual(tracker.getState(), { shift: true, alt: true, ctrl: false });
    assert.equal(calls(), 2);
    target.emit('keyup', {});
    assert.deepEqual(tracker.getState(), { shift: false, alt: false, ctrl: false });
    assert.equal(calls(), 3);
    target.emit('mouseup', {});
    assert.equal(calls(), 3);
});

test('Ctrl は注入された関数で読む（metaKey を含められる）', () => {
    const { target, tracker } = create();
    target.emit('keydown', { metaKey: true });
    assert.equal(tracker.getState().ctrl, true);
    target.emit('keyup', {});
    assert.equal(tracker.getState().ctrl, false);
});

test('blur で全部偽に戻り、変わるときだけ通知する', () => {
    const { target, tracker, calls } = create();
    target.emit('blur');
    assert.equal(calls(), 0);
    target.emit('keydown', { shiftKey: true, altKey: true, ctrlKey: true });
    assert.equal(calls(), 1);
    target.emit('blur');
    assert.deepEqual(tracker.getState(), { shift: false, alt: false, ctrl: false });
    assert.equal(calls(), 2);
});

test('preventDefault も stopPropagation も呼ばない', () => {
    const { target } = create();
    const event = {
        shiftKey: true,
        preventDefault() { throw new Error('preventDefault を呼んだ'); },
        stopPropagation() { throw new Error('stopPropagation を呼んだ'); },
        stopImmediatePropagation() { throw new Error('stopImmediatePropagation を呼んだ'); }
    };
    for (const type of ['keydown', 'keyup', 'mousemove', 'mousedown', 'mouseup']) target.emit(type, event);
});

test('readCtrlModifier が関数でないと例外', () => {
    assert.throws(() => new ModifierKeyTracker(createTarget(), {}), /readCtrlModifier/);
});
