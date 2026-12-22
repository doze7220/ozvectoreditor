/**
 * 責務：ModeSwapRules（Ctrlの間の選択と頂点の選択の入れ替え・スナップ停止の規則）の公開APIを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { OperationMode } from '../../../js/common/core/InputModes.js';
import {
    resolveEffectiveMode,
    dropsVertexSelection,
    startsWithSwapCtrl,
    keepsSwapCtrl,
    isSnapSuppressed,
    isReadoutSnapSuppressed,
} from '../../../js/common/core/ModeSwapRules.js';

const BOOLS = [false, true];

describe('resolveEffectiveMode', () => {
    for (const baseMode of Object.values(OperationMode)) {
        for (const ctrl of BOOLS) {
            for (const isInsideCanvas of BOOLS) {
                for (const isPickingShape of BOOLS) {
                    const swappable = baseMode === OperationMode.SELECT || baseMode === OperationMode.VERTEX;
                    const swaps = swappable && ctrl && isInsideCanvas && !isPickingShape;
                    const partner = baseMode === OperationMode.SELECT ? OperationMode.VERTEX : OperationMode.SELECT;
                    const expected = swaps ? partner : baseMode;
                    it(`${baseMode} ctrl=${ctrl} inside=${isInsideCanvas} picking=${isPickingShape} -> ${expected}`, () => {
                        assert.equal(resolveEffectiveMode({ baseMode, ctrl, isInsideCanvas, isPickingShape }), expected);
                    });
                }
            }
        }
    }
});

describe('dropsVertexSelection', () => {
    const { SELECT, VERTEX } = OperationMode;
    it('どちらも選択のときだけ真', () => {
        assert.equal(dropsVertexSelection(SELECT, SELECT), true);
    });
    it('元が選択・今が頂点の選択なら偽', () => {
        assert.equal(dropsVertexSelection(SELECT, VERTEX), false);
    });
    it('元が頂点の選択・今が選択なら偽', () => {
        assert.equal(dropsVertexSelection(VERTEX, SELECT), false);
    });
    it('どちらも頂点の選択なら偽', () => {
        assert.equal(dropsVertexSelection(VERTEX, VERTEX), false);
    });
});

describe('startsWithSwapCtrl', () => {
    it('元と今が違えば真', () => {
        assert.equal(startsWithSwapCtrl(OperationMode.SELECT, OperationMode.VERTEX), true);
        assert.equal(startsWithSwapCtrl(OperationMode.VERTEX, OperationMode.SELECT), true);
    });
    it('同じなら偽', () => {
        assert.equal(startsWithSwapCtrl(OperationMode.SELECT, OperationMode.SELECT), false);
        assert.equal(startsWithSwapCtrl(OperationMode.CREATE, OperationMode.CREATE), false);
    });
});

describe('keepsSwapCtrl', () => {
    it('押し続けていれば真・離せば偽', () => {
        assert.equal(keepsSwapCtrl(true, true), true);
        assert.equal(keepsSwapCtrl(true, false), false);
    });
    it('持ち替えていなければ常に偽', () => {
        assert.equal(keepsSwapCtrl(false, true), false);
        assert.equal(keepsSwapCtrl(false, false), false);
    });
    it('離して押し直しても偽のまま', () => {
        let held = true;
        held = keepsSwapCtrl(held, false);
        held = keepsSwapCtrl(held, true);
        assert.equal(held, false);
    });
});

describe('isSnapSuppressed', () => {
    it('Ctrlあり・持ち替えなしなら真', () => {
        assert.equal(isSnapSuppressed(true, false), true);
    });
    it('Ctrlあり・持ち替えの Ctrl を押し続けていれば偽', () => {
        assert.equal(isSnapSuppressed(true, true), false);
    });
    it('Ctrlなしなら偽', () => {
        assert.equal(isSnapSuppressed(false, false), false);
        assert.equal(isSnapSuppressed(false, true), false);
    });
});

describe('isReadoutSnapSuppressed', () => {
    const base = { baseMode: OperationMode.SELECT, isPickingShape: false, isLeftDragging: false, ctrl: true, isSwapCtrlHeld: false };
    it('選択・頂点の選択の待機中（左ドラッグでない）は偽', () => {
        assert.equal(isReadoutSnapSuppressed(base), false);
        assert.equal(isReadoutSnapSuppressed({ ...base, baseMode: OperationMode.VERTEX }), false);
    });
    it('左ドラッグ中は isSnapSuppressed と同じ', () => {
        for (const ctrl of BOOLS) {
            for (const isSwapCtrlHeld of BOOLS) {
                assert.equal(
                    isReadoutSnapSuppressed({ ...base, isLeftDragging: true, ctrl, isSwapCtrlHeld }),
                    isSnapSuppressed(ctrl, isSwapCtrlHeld),
                );
            }
        }
    });
    it('ほかのツールは ctrl のまま', () => {
        for (const baseMode of [OperationMode.CREATE, OperationMode.PAN, OperationMode.GRADIENT, OperationMode.FILL, OperationMode.UNDERLAY]) {
            for (const ctrl of BOOLS) {
                assert.equal(isReadoutSnapSuppressed({ ...base, baseMode, ctrl, isLeftDragging: true, isSwapCtrlHeld: true }), ctrl);
            }
        }
    });
    it('待ち受け中は ctrl のまま', () => {
        for (const ctrl of BOOLS) {
            assert.equal(isReadoutSnapSuppressed({ ...base, isPickingShape: true, isLeftDragging: true, ctrl, isSwapCtrlHeld: true }), ctrl);
        }
    });
});
