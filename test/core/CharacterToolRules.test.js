/**
 * 責務: CharacterToolRules（キャラクターエディタのツールの識別子の一覧と、操作モードとの行き来）の振る舞いを検証する。
 */
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTER_TOOL_IDS, resolveCharacterTool, resolveCharacterToolMode } from '../../js/core/CharacterToolRules.js';
import { TOOL_IDS } from '../../js/core/ToolRules.js';
import { OperationMode } from '../../js/core/InputModes.js';

describe('CHARACTER_TOOL_IDS', () => {
    test('凍結されていて、並びが character-select, character-pan である', () => {
        assert.ok(Object.isFrozen(CHARACTER_TOOL_IDS));
        assert.deepEqual([...CHARACTER_TOOL_IDS], ['character-select', 'character-pan']);
    });

    test('ベクターエディタのツールの識別子と重ならない（ボタンのidが重ならない）', () => {
        for (const id of CHARACTER_TOOL_IDS) {
            assert.ok(!TOOL_IDS.includes(id), id);
        }
    });
});

describe('resolveCharacterTool', () => {
    test('選択・キャンバス移動の操作モードから識別子を返す', () => {
        assert.equal(resolveCharacterTool(OperationMode.SELECT), 'character-select');
        assert.equal(resolveCharacterTool(OperationMode.PAN), 'character-pan');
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
