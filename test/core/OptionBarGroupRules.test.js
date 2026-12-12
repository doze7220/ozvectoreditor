/**
 * 責務: OptionBarGroupRulesの、まとまりの一覧と、今のツールから出すまとまりを求める規則の検証。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { OPTION_BAR_GROUP_KEYS, resolveOptionBarGroupVisibility } from '../../js/core/OptionBarGroupRules.js';
import { TOOL_IDS, EYEDROPPER_TOOL_ID, resolveActiveTool } from '../../js/core/ToolRules.js';
import { OperationMode, AnchorTool } from '../../js/core/InputModes.js';
import { SHAPE_TYPES, FREEHAND_SHAPE_TYPE } from '../../js/core/ShapeFactory.js';

/**
 * テスト内の期待の表。ツールの識別子から、出すまとまりのキー（左からの並び）を返す。
 * @param {string} toolId - ツールの識別子
 * @returns {string[]} 出すまとまりのキー
 * @throws {Error} 期待の無いツールのとき（図形以外のツールが増えたことを知らせる）
 */
function expectedVisibleKeys(toolId) {
    if (toolId === OperationMode.SELECT) return ['style', 'position', 'size', 'transform', 'align'];
    if (toolId === OperationMode.VERTEX) return ['position', 'split'];
    if (Object.values(AnchorTool).includes(toolId)) return ['position', 'split'];
    if (toolId === OperationMode.PAN) return [];
    if (toolId === EYEDROPPER_TOOL_ID) return ['style'];
    if (toolId === OperationMode.GRADIENT) return ['style'];
    if (toolId === OperationMode.UNDERLAY) return ['underlay'];
    if (toolId === FREEHAND_SHAPE_TYPE) return ['style', 'freehand'];
    if (SHAPE_TYPES.includes(toolId)) return ['style'];
    throw new Error(`期待の表に無いツール: ${toolId}`);
}

/**
 * 戻り値のうち値が`true`のキーを、`OPTION_BAR_GROUP_KEYS`の順に並べて返す。
 * @param {Object} visibility - `resolveOptionBarGroupVisibility`の戻り値
 * @returns {string[]} 出すキー
 */
function visibleKeysOf(visibility) {
    return OPTION_BAR_GROUP_KEYS.filter((key) => visibility[key] === true);
}

test('OPTION_BAR_GROUP_KEYSは凍結され、左からの並びである', () => {
    assert.ok(Object.isFrozen(OPTION_BAR_GROUP_KEYS));
    assert.deepEqual([...OPTION_BAR_GROUP_KEYS], ['style', 'freehand', 'position', 'size', 'transform', 'align', 'split', 'underlay']);
});

test('TOOL_IDSの全要素で、出すまとまりが期待の表と一致する', () => {
    for (const toolId of TOOL_IDS) {
        assert.deepEqual(visibleKeysOf(resolveOptionBarGroupVisibility(toolId)), expectedVisibleKeys(toolId), toolId);
    }
});

test('点の3つのツールで、位置・分割が出る', () => {
    for (const tool of Object.values(AnchorTool)) {
        assert.deepEqual(visibleKeysOf(resolveOptionBarGroupVisibility(tool)), ['position', 'split'], tool);
    }
});

test('SHAPE_TYPESの全要素で、フリーハンド以外はstyleだけがtrueである', () => {
    for (const shapeType of SHAPE_TYPES) {
        if (shapeType === FREEHAND_SHAPE_TYPE) continue;
        assert.deepEqual(visibleKeysOf(resolveOptionBarGroupVisibility(shapeType)), ['style'], shapeType);
    }
});

test('freehandのまとまりは、フリーハンド以外のどのツールでも出ない', () => {
    for (const toolId of TOOL_IDS) {
        if (toolId === FREEHAND_SHAPE_TYPE) continue;
        assert.equal(resolveOptionBarGroupVisibility(toolId).freehand, false, toolId);
    }
});

test('戻り値は凍結され、キーの並びがOPTION_BAR_GROUP_KEYSと同じで、値はbooleanである', () => {
    for (const toolId of TOOL_IDS) {
        const visibility = resolveOptionBarGroupVisibility(toolId);
        assert.ok(Object.isFrozen(visibility), toolId);
        assert.deepEqual(Object.keys(visibility), [...OPTION_BAR_GROUP_KEYS], toolId);
        for (const key of OPTION_BAR_GROUP_KEYS) {
            assert.equal(typeof visibility[key], 'boolean', `${toolId}:${key}`);
        }
    }
});

test('フリーハンドではスタイルと精度のまとまりが出る', () => {
    assert.deepEqual(visibleKeysOf(resolveOptionBarGroupVisibility('freehand')), ['style', 'freehand']);
});

test('ツールの識別子でない値は、すべてのキーがfalseである', () => {
    for (const value of [null, undefined, 'unknown', OperationMode.CREATE, 'toString', '__proto__']) {
        assert.deepEqual(visibleKeysOf(resolveOptionBarGroupVisibility(value)), [], String(value));
    }
});

test('全操作モード×図形種別×スポイトの待ち受けで、今のツールの表どおりになる', () => {
    for (const mode of Object.values(OperationMode)) {
        for (const shapeType of SHAPE_TYPES) {
            for (const picking of [false, true]) {
                const visibility = resolveOptionBarGroupVisibility(resolveActiveTool(mode, shapeType, picking));
                let expected;
                if (picking) expected = ['style'];
                else if (mode === OperationMode.SELECT) expected = ['style', 'position', 'size', 'transform', 'align'];
                else if (mode === OperationMode.VERTEX) expected = ['position', 'split'];
                else if (mode === OperationMode.PAN) expected = [];
                else if (mode === OperationMode.GRADIENT) expected = ['style'];
                else if (mode === OperationMode.UNDERLAY) expected = ['underlay'];
                else if (mode === OperationMode.CREATE) expected = shapeType === FREEHAND_SHAPE_TYPE ? ['style', 'freehand'] : ['style'];
                else throw new Error(`未知の操作モード: ${mode}`);
                assert.deepEqual(visibleKeysOf(visibility), expected, `${mode}/${shapeType}/${picking}`);
            }
        }
    }
});

test('同じ引数で2回呼ぶと同じ内容になる', () => {
    for (const toolId of TOOL_IDS) {
        assert.deepEqual(resolveOptionBarGroupVisibility(toolId), resolveOptionBarGroupVisibility(toolId), toolId);
    }
});
