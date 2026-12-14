/**
 * 責務: `SelectionKeepRules`（ツールの持ち替えで選択集合を保つかの規則）の判定を確かめる。
 * 公開APIだけを通す。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { keepsSelectionOnModeChange, keepsSelectionOnShapeTypeChange } from '../../js/core/SelectionKeepRules.js';
import { OperationMode } from '../../js/core/InputModes.js';

/**
 * `keepsSelectionOnModeChange` を呼ぶ補助。
 * @param {string} fromMode 切り替え前の操作モード。
 * @param {*} fromDrawnLineTool ペン・曲線ツールか。
 * @param {string} toMode 切り替え先の操作モード。
 * @returns {boolean} 判定結果。
 */
function mode(fromMode, fromDrawnLineTool, toMode) {
    return keepsSelectionOnModeChange({ fromMode, fromDrawnLineTool, toMode });
}

test('ペン・曲線ツールから選択・頂点の選択・作成へは保つ', () => {
    assert.equal(mode(OperationMode.CREATE, true, OperationMode.SELECT), true);
    assert.equal(mode(OperationMode.CREATE, true, OperationMode.VERTEX), true);
    assert.equal(mode(OperationMode.CREATE, true, OperationMode.CREATE), true);
});

test('ペン・曲線ツールからパン・グラデーション・下絵へは外す', () => {
    assert.equal(mode(OperationMode.CREATE, true, OperationMode.PAN), false);
    assert.equal(mode(OperationMode.CREATE, true, OperationMode.GRADIENT), false);
    assert.equal(mode(OperationMode.CREATE, true, OperationMode.UNDERLAY), false);
});

test('四角など（ペン・曲線ツールでない）の作成モードからは外す', () => {
    assert.equal(mode(OperationMode.CREATE, false, OperationMode.SELECT), false);
    assert.equal(mode(OperationMode.CREATE, false, OperationMode.VERTEX), false);
});

test('頂点の選択のモードからは外す（点のツールから一回りしてペンへ戻るときも外れる）', () => {
    assert.equal(mode(OperationMode.VERTEX, false, OperationMode.CREATE), false);
    assert.equal(mode(OperationMode.VERTEX, true, OperationMode.CREATE), false);
    assert.equal(mode(OperationMode.VERTEX, false, OperationMode.SELECT), false);
    assert.equal(mode(OperationMode.VERTEX, false, OperationMode.PAN), false);
});

test('選択・グラデーションのモードからは外す', () => {
    assert.equal(mode(OperationMode.SELECT, false, OperationMode.VERTEX), false);
    assert.equal(mode(OperationMode.SELECT, false, OperationMode.CREATE), false);
    assert.equal(mode(OperationMode.GRADIENT, false, OperationMode.CREATE), false);
    assert.equal(mode(OperationMode.SELECT, false, OperationMode.SELECT), false);
});

test('どのモード（作成モードのペン・曲線ツール・フリーハンド・ほかの図形を含む）から塗りつぶしツールへも保つ', () => {
    for (const from of Object.values(OperationMode)) {
        assert.equal(mode(from, false, OperationMode.FILL), true);
        assert.equal(mode(from, true, OperationMode.FILL), true);
        assert.equal(keepsSelectionOnModeChange({ fromMode: from, fromDrawnLineTool: false, fromFreehandTool: true, toMode: OperationMode.FILL }), true);
    }
});

test('塗りつぶしツールから選択・頂点の選択へは保ち、それ以外へは外す', () => {
    assert.equal(mode(OperationMode.FILL, false, OperationMode.SELECT), true);
    assert.equal(mode(OperationMode.FILL, false, OperationMode.VERTEX), true);
    assert.equal(mode(OperationMode.FILL, false, OperationMode.CREATE), false);
    assert.equal(mode(OperationMode.FILL, true, OperationMode.CREATE), false);
    assert.equal(mode(OperationMode.FILL, false, OperationMode.PAN), false);
    assert.equal(mode(OperationMode.FILL, false, OperationMode.GRADIENT), false);
    assert.equal(mode(OperationMode.FILL, false, OperationMode.UNDERLAY), false);
});

test('fromDrawnLineTool は true のときだけ真として扱う', () => {
    assert.equal(mode(OperationMode.CREATE, 'pen', OperationMode.SELECT), false);
    assert.equal(mode(OperationMode.CREATE, 1, OperationMode.SELECT), false);
    assert.equal(mode(OperationMode.CREATE, undefined, OperationMode.SELECT), false);
});

/**
 * フリーハンドからの `keepsSelectionOnModeChange` を呼ぶ補助。
 * @param {string} fromMode 切り替え前の操作モード。
 * @param {*} fromFreehandTool フリーハンドか。
 * @param {string} toMode 切り替え先の操作モード。
 * @returns {boolean} 判定結果。
 */
function freehandMode(fromMode, fromFreehandTool, toMode) {
    return keepsSelectionOnModeChange({ fromMode, fromDrawnLineTool: false, fromFreehandTool, toMode });
}

test('フリーハンドから選択・頂点の選択・作成へは保つ', () => {
    assert.equal(freehandMode(OperationMode.CREATE, true, OperationMode.SELECT), true);
    assert.equal(freehandMode(OperationMode.CREATE, true, OperationMode.VERTEX), true);
    assert.equal(freehandMode(OperationMode.CREATE, true, OperationMode.CREATE), true);
});

test('フリーハンドからパン・グラデーション・下絵へは外す', () => {
    assert.equal(freehandMode(OperationMode.CREATE, true, OperationMode.PAN), false);
    assert.equal(freehandMode(OperationMode.CREATE, true, OperationMode.GRADIENT), false);
    assert.equal(freehandMode(OperationMode.CREATE, true, OperationMode.UNDERLAY), false);
});

test('フリーハンドでも作成モード以外からは外す', () => {
    assert.equal(freehandMode(OperationMode.SELECT, true, OperationMode.CREATE), false);
    assert.equal(freehandMode(OperationMode.VERTEX, true, OperationMode.CREATE), false);
    assert.equal(freehandMode(OperationMode.GRADIENT, true, OperationMode.SELECT), false);
});

test('fromFreehandTool は true のときだけ真として扱い、省くと今のまま', () => {
    assert.equal(freehandMode(OperationMode.CREATE, 'freehand', OperationMode.SELECT), false);
    assert.equal(freehandMode(OperationMode.CREATE, 1, OperationMode.SELECT), false);
    assert.equal(freehandMode(OperationMode.CREATE, undefined, OperationMode.SELECT), false);
    assert.equal(keepsSelectionOnModeChange({ fromMode: OperationMode.CREATE, fromDrawnLineTool: false, toMode: OperationMode.SELECT }), false);
    assert.equal(keepsSelectionOnModeChange({ fromMode: OperationMode.CREATE, fromDrawnLineTool: true, toMode: OperationMode.SELECT }), true);
});

test('keepsSelectionOnShapeTypeChange はフリーハンドへも保つ（(false, true) は真・(false, false) と省略は偽）', () => {
    assert.equal(keepsSelectionOnShapeTypeChange(false, true), true);
    assert.equal(keepsSelectionOnShapeTypeChange(true, true), true);
    assert.equal(keepsSelectionOnShapeTypeChange(false, false), false);
    assert.equal(keepsSelectionOnShapeTypeChange(false), false);
    assert.equal(keepsSelectionOnShapeTypeChange(false, 'freehand'), false);
});

test('keepsSelectionOnShapeTypeChange は true のときだけ真', () => {
    assert.equal(keepsSelectionOnShapeTypeChange(true), true);
    assert.equal(keepsSelectionOnShapeTypeChange(false), false);
    assert.equal(keepsSelectionOnShapeTypeChange(undefined), false);
    assert.equal(keepsSelectionOnShapeTypeChange('pen'), false);
});
