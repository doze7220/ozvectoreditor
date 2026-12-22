/**
 * 責務: CharacterToolRules（キャラクターエディタのツールの識別子の一覧と、操作モードとの行き来）の振る舞いを検証する。
 */
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTER_TOOL_IDS, resolveCharacterTool, resolveCharacterToolMode } from '../../../js/character/core/CharacterToolRules.js';
import { TOOL_IDS } from '../../../js/vector/core/ToolRules.js';
import { OperationMode, CharacterOperationMode } from '../../../js/common/core/InputModes.js';

describe('CHARACTER_TOOL_IDS', () => {
    test('凍結されていて、並びが character-select, character-pan, character-anchor である', () => {
        assert.ok(Object.isFrozen(CHARACTER_TOOL_IDS));
        assert.deepEqual([...CHARACTER_TOOL_IDS], ['character-select', 'character-pan', 'character-anchor']);
    });

    test('ベクターエディタのツールの識別子と重ならない（ボタンのidが重ならない）', () => {
        for (const id of CHARACTER_TOOL_IDS) {
            assert.ok(!TOOL_IDS.includes(id), id);
        }
    });
});

describe('resolveCharacterTool', () => {
    test('選択・キャンバス移動・アンカーの操作モードから識別子を返す', () => {
        assert.equal(resolveCharacterTool(OperationMode.SELECT), 'character-select');
        assert.equal(resolveCharacterTool(OperationMode.PAN), 'character-pan');
        assert.equal(resolveCharacterTool(CharacterOperationMode.CHARACTER_ANCHOR), 'character-anchor');
    });

    test('それ以外の操作モード・未知の値・未定義は null', () => {
        assert.equal(resolveCharacterTool(OperationMode.CREATE), null);
        assert.equal(resolveCharacterTool(OperationMode.VERTEX), null);
        assert.equal(resolveCharacterTool('unknown'), null);
        assert.equal(resolveCharacterTool(undefined), null);
    });
});

describe('resolveCharacterToolMode', () => {
    test('識別子から操作モードを返す', () => {
        assert.equal(resolveCharacterToolMode('character-select'), OperationMode.SELECT);
        assert.equal(resolveCharacterToolMode('character-pan'), OperationMode.PAN);
        assert.equal(resolveCharacterToolMode('character-anchor'), CharacterOperationMode.CHARACTER_ANCHOR);
    });

    test('一覧に無い識別子（ベクターエディタのもの・未知の値・継承のキー）は null', () => {
        assert.equal(resolveCharacterToolMode('select'), null);
        assert.equal(resolveCharacterToolMode('pan'), null);
        assert.equal(resolveCharacterToolMode('toString'), null);
        assert.equal(resolveCharacterToolMode(undefined), null);
    });

    test('一覧の全識別子が往復する', () => {
        for (const id of CHARACTER_TOOL_IDS) {
            assert.equal(resolveCharacterTool(resolveCharacterToolMode(id)), id);
        }
    });
});
