/**
 * 責務：CanvasInputRules（キャンバスの入力の共用の決まり）の公開APIを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { WHEEL_ZOOM_STEP, resolveWheelZoomFactor, toCanvasScreenPoint, isPanPress, hasCtrlModifier, HIT_TOLERANCE_SCREEN_PX, PASTE_OFFSET_STEP } from '../../../js/common/core/CanvasInputRules.js';
import { OperationMode } from '../../../js/common/core/InputModes.js';

describe('resolveWheelZoomFactor', () => {
    it('負は拡大、正は縮小、0はnull', () => {
        assert.equal(resolveWheelZoomFactor(-100), WHEEL_ZOOM_STEP);
        assert.equal(resolveWheelZoomFactor(-1), WHEEL_ZOOM_STEP);
        assert.equal(resolveWheelZoomFactor(100), 1 / WHEEL_ZOOM_STEP);
        assert.equal(resolveWheelZoomFactor(0), null);
    });
});

describe('toCanvasScreenPoint', () => {
    const makeCanvas = (rect, clientWidth, clientHeight) => ({
        getBoundingClientRect: () => rect,
        clientWidth,
        clientHeight
    });

    it('等倍ではキャンバス左上基準の座標になる', () => {
        const canvas = makeCanvas({ left: 10, top: 20, width: 200, height: 100 }, 200, 100);
        assert.deepEqual(toCanvasScreenPoint(canvas, { clientX: 60, clientY: 50 }), { x: 50, y: 30 });
    });

    it('表示のずれ（CSSズーム）を比率で吸収する', () => {
        const canvas = makeCanvas({ left: 0, top: 0, width: 400, height: 200 }, 200, 100);
        assert.deepEqual(toCanvasScreenPoint(canvas, { clientX: 100, clientY: 50 }), { x: 50, y: 25 });
    });

    it('キャンバス外は負の座標になる', () => {
        const canvas = makeCanvas({ left: 10, top: 10, width: 100, height: 100 }, 100, 100);
        assert.deepEqual(toCanvasScreenPoint(canvas, { clientX: 0, clientY: 0 }), { x: -10, y: -10 });
    });
});

describe('isPanPress', () => {
    it('中ボタンは常に画面の移動', () => {
        assert.equal(isPanPress({ button: 1, isSpacePressed: false, mode: OperationMode.SELECT }), true);
        assert.equal(isPanPress({ button: 1, isSpacePressed: true, mode: OperationMode.PAN }), true);
    });

    it('左ボタンはSpace押下中かキャンバス移動のときだけ', () => {
        assert.equal(isPanPress({ button: 0, isSpacePressed: true, mode: OperationMode.SELECT }), true);
        assert.equal(isPanPress({ button: 0, isSpacePressed: false, mode: OperationMode.PAN }), true);
        assert.equal(isPanPress({ button: 0, isSpacePressed: false, mode: OperationMode.SELECT }), false);
    });

    it('右ボタンなどは画面の移動でない', () => {
        assert.equal(isPanPress({ button: 2, isSpacePressed: true, mode: OperationMode.PAN }), false);
    });
});

describe('hasCtrlModifier', () => {
    it('ctrlKeyかmetaKeyが真なら真', () => {
        assert.equal(hasCtrlModifier({ ctrlKey: true, metaKey: false }), true);
        assert.equal(hasCtrlModifier({ ctrlKey: false, metaKey: true }), true);
        assert.equal(hasCtrlModifier({ ctrlKey: false, metaKey: false }), false);
    });
});

describe('定数', () => {
    it('当たりの許容誤差は5px、ずらし量は20', () => {
        assert.equal(HIT_TOLERANCE_SCREEN_PX, 5);
        assert.equal(PASTE_OFFSET_STEP, 20);
    });
});
