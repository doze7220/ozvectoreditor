/**
 * 責務: InputModes（入力状態InputStateの値・`Esc`で中断できるドラッグの一覧CANCELABLE_DRAG_STATES）の定義を検証する。
 */
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { InputState, CANCELABLE_DRAG_STATES, OperationMode, AnchorTool } from '../../js/core/InputModes.js';

describe('OperationMode', () => {
    test('GRADIENTの値は"gradient"', () => {
        assert.equal(OperationMode.GRADIENT, 'gradient');
    });
    test('UNDERLAYの値は"underlay"', () => {
        assert.equal(OperationMode.UNDERLAY, 'underlay');
    });
});

describe('InputState', () => {
    test('グラデーションの2つの状態の値は同名の文字列', () => {
        assert.equal(InputState.DRAGGING_GRADIENT_HANDLE, 'DRAGGING_GRADIENT_HANDLE');
        assert.equal(InputState.REDRAWING_GRADIENT, 'REDRAWING_GRADIENT');
    });
    test('ROTATING_SELECTIONの値は同名の文字列', () => {
        assert.equal(InputState.ROTATING_SELECTION, 'ROTATING_SELECTION');
    });
    test('DRAGGING_UNDERLAYの値は同名の文字列', () => {
        assert.equal(InputState.DRAGGING_UNDERLAY, 'DRAGGING_UNDERLAY');
    });
    test('DRAGGING_BEZIER_HANDLEの値は同名の文字列', () => {
        assert.equal(InputState.DRAGGING_BEZIER_HANDLE, 'DRAGGING_BEZIER_HANDLE');
    });
    test('PULLING_ANCHOR_HANDLESの値は同名の文字列', () => {
        assert.equal(InputState.PULLING_ANCHOR_HANDLES, 'PULLING_ANCHOR_HANDLES');
    });
    test('DRAWING_FREEHANDの値は同名の文字列', () => {
        assert.equal(InputState.DRAWING_FREEHAND, 'DRAWING_FREEHAND');
    });
});

describe('CANCELABLE_DRAG_STATES', () => {
    test('SCALING_SELECTION・ROTATING_SELECTION・DRAGGING_GRADIENT_HANDLE・REDRAWING_GRADIENT・DRAGGING_UNDERLAY・DRAWING_FREEHANDの6つだけ', () => {
        assert.deepEqual([...CANCELABLE_DRAG_STATES], [
            InputState.SCALING_SELECTION,
            InputState.ROTATING_SELECTION,
            InputState.DRAGGING_GRADIENT_HANDLE,
            InputState.REDRAWING_GRADIENT,
            InputState.DRAGGING_UNDERLAY,
            InputState.DRAWING_FREEHAND,
        ]);
    });
    test('凍結されている', () => {
        assert.equal(Object.isFrozen(CANCELABLE_DRAG_STATES), true);
    });
    test('回転のドラッグの状態を含み、中断できないドラッグの状態は含まない', () => {
        assert.equal(CANCELABLE_DRAG_STATES.includes(InputState.ROTATING_SELECTION), true);
        assert.equal(CANCELABLE_DRAG_STATES.includes(InputState.MOVING_SELECTION), false);
        assert.equal(CANCELABLE_DRAG_STATES.includes(InputState.IDLE), false);
        assert.equal(CANCELABLE_DRAG_STATES.includes(InputState.DRAGGING_BEZIER_HANDLE), false);
        assert.equal(CANCELABLE_DRAG_STATES.includes(InputState.PULLING_ANCHOR_HANDLES), false);
    });
});

describe('AnchorTool', () => {
    test('3つの値はそのままツールの識別子', () => {
        assert.deepEqual({ ...AnchorTool }, { ADD: 'add-anchor', DELETE: 'delete-anchor', CONVERT: 'convert-anchor' });
    });
    test('凍結されている', () => {
        assert.equal(Object.isFrozen(AnchorTool), true);
    });
    test('操作モードの値と重ならない', () => {
        const modes = new Set(Object.values(OperationMode));
        for (const v of Object.values(AnchorTool)) {
            assert.equal(modes.has(v), false);
        }
    });
});
