/**
 * 責務: UnderlayToolRules（下絵ツールに依る規則）のテスト。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { OperationMode } from '../../../js/common/core/InputModes.js';
import {
    acceptsShapePaste,
    acceptsUnderlayPaste,
    resolveUnderlayDrawView
} from '../../../js/common/core/UnderlayToolRules.js';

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
    assert.deepEqual(inUnderlay, {
        ...source,
        frame: true,
        handles: [
            { name: 'nw', x: 1, y: 2 },
            { name: 'ne', x: 4, y: 2 },
            { name: 'se', x: 4, y: 6 },
            { name: 'sw', x: 1, y: 6 }
        ]
    });
    assert.notEqual(inUnderlay, source);
    for (const mode of Object.values(OperationMode)) {
        if (mode === OperationMode.UNDERLAY) continue;
        const view = resolveUnderlayDrawView(source, true, mode);
        assert.equal(view.frame, false);
        assert.deepEqual(view.handles, []);
    }
    assert.equal('frame' in source, false);
    assert.equal('handles' in source, false);
});
