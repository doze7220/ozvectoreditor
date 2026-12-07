/**
 * 責務: UnderlayToolRules（下絵ツールに依る規則）のテスト。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { OperationMode } from '../../js/core/InputModes.js';
import {
    acceptsShapePaste,
    acceptsUnderlayPaste,
    resolveUnderlayDrawView
} from '../../js/core/UnderlayToolRules.js';

test('acceptsShapePaste: 下絵のモードだけ偽', () => {
    for (const mode of Object.values(OperationMode)) {
        assert.equal(acceptsShapePaste(mode), mode !== OperationMode.UNDERLAY);
    }
});

test('acceptsUnderlayPaste: 下絵のモードで入力欄にフォーカスが無いときだけ真', () => {
    assert.equal(acceptsUnderlayPaste(OperationMode.UNDERLAY, false), true);
    assert.equal(acceptsUnderlayPaste(OperationMode.UNDERLAY, true), false);
    for (const bad of [undefined, null, 0, 'false']) {
        assert.equal(acceptsUnderlayPaste(OperationMode.UNDERLAY, bad), false);
    }
    for (const mode of Object.values(OperationMode)) {
        if (mode === OperationMode.UNDERLAY) continue;
        assert.equal(acceptsUnderlayPaste(mode, false), false);
    }
});

test('resolveUnderlayDrawView: 無い・非表示なら null', () => {
    const source = { image: {}, x: 1, y: 2, width: 3, height: 4, opacity: 50 };
    assert.equal(resolveUnderlayDrawView(null, true, OperationMode.UNDERLAY), null);
    assert.equal(resolveUnderlayDrawView(undefined, true, OperationMode.UNDERLAY), null);
    assert.equal(resolveUnderlayDrawView(source, false, OperationMode.UNDERLAY), null);
    assert.equal(resolveUnderlayDrawView(source, undefined, OperationMode.UNDERLAY), null);
});

test('resolveUnderlayDrawView: 下絵のモードだけ frame が真で、元を書き換えない', () => {
    const source = { image: {}, x: 1, y: 2, width: 3, height: 4, opacity: 50 };
    const inUnderlay = resolveUnderlayDrawView(source, true, OperationMode.UNDERLAY);
    assert.deepEqual(inUnderlay, { ...source, frame: true });
    assert.notEqual(inUnderlay, source);
    for (const mode of Object.values(OperationMode)) {
        if (mode === OperationMode.UNDERLAY) continue;
        assert.equal(resolveUnderlayDrawView(source, true, mode).frame, false);
    }
    assert.equal('frame' in source, false);
});
