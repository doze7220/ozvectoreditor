/**
 * 責務: ToolRules（ツールの一覧TOOL_IDS・スポイトの識別子EYEDROPPER_TOOL_ID・押し込みにするツールを求めるresolveActiveTool・`P`で選ぶツールを求めるresolvePenFamilyTool）の振る舞いを検証する。
 */
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { TOOL_IDS, EYEDROPPER_TOOL_ID, resolveActiveTool, resolvePenFamilyTool } from '../../../js/vector/core/ToolRules.js';
import { OperationMode } from '../../../js/common/core/InputModes.js';
import { SHAPE_TYPES, PEN_SHAPE_TYPE, FREEHAND_SHAPE_TYPE, CURVE_SHAPE_TYPE } from '../../../js/common/core/ShapeFactory.js';

/** 図形種別の入力として試す値（全種別・図形ではない値・未知の値・未定義）。 */
const SHAPE_TYPE_INPUTS = [...SHAPE_TYPES, 'path', 'unknown', undefined];

describe('TOOL_IDS', () => {
    test('凍結されている', () => {
        assert.ok(Object.isFrozen(TOOL_IDS));
    });

    test('並びが select, vertex, pan, eyedropper, fill, gradient, underlay, ...SHAPE_TYPES である', () => {
        assert.deepEqual([...TOOL_IDS], ['select', 'vertex', 'pan', 'eyedropper', 'fill', 'gradient', 'underlay', ...SHAPE_TYPES]);
    });

    test('OperationMode.FILL が TOOL_IDS の5番目（スポイトの次・グラデーションの前）である', () => {
        assert.equal(TOOL_IDS[4], OperationMode.FILL);
    });

    test('重複が無い', () => {
        assert.equal(new Set(TOOL_IDS).size, TOOL_IDS.length);
    });

    test('OperationMode.UNDERLAY が TOOL_IDS の7番目（グラデーションの次）である', () => {
        assert.equal(TOOL_IDS[6], OperationMode.UNDERLAY);
    });

    test('OperationMode.GRADIENT が TOOL_IDS の6番目（塗りつぶしの次）である', () => {
        assert.equal(TOOL_IDS[5], OperationMode.GRADIENT);
    });

    test('EYEDROPPER_TOOL_ID が TOOL_IDS の4番目に含まれる', () => {
        assert.equal(TOOL_IDS[3], EYEDROPPER_TOOL_ID);
        assert.ok(TOOL_IDS.includes(EYEDROPPER_TOOL_ID));
    });

    test('先頭3つが OperationMode.SELECT・VERTEX・PAN と同じ値である', () => {
        assert.equal(TOOL_IDS[0], OperationMode.SELECT);
        assert.equal(TOOL_IDS[1], OperationMode.VERTEX);
        assert.equal(TOOL_IDS[2], OperationMode.PAN);
    });

    test('重複がない', () => {
        assert.equal(new Set(TOOL_IDS).size, TOOL_IDS.length);
    });

    test('SHAPE_TYPES の全要素を含む', () => {
        for (const type of SHAPE_TYPES) {
            assert.ok(TOOL_IDS.includes(type), type);
        }
    });
});

describe('resolveActiveTool', () => {
    test('選択モードは図形種別によらず select', () => {
        for (const type of SHAPE_TYPE_INPUTS) {
            assert.equal(resolveActiveTool(OperationMode.SELECT, type), 'select');
        }
    });

    test('頂点の選択モードは図形種別によらず vertex', () => {
        for (const type of SHAPE_TYPE_INPUTS) {
            assert.equal(resolveActiveTool(OperationMode.VERTEX, type), 'vertex');
        }
    });

    test('キャンバス移動モードは図形種別によらず pan', () => {
        for (const type of SHAPE_TYPE_INPUTS) {
            assert.equal(resolveActiveTool(OperationMode.PAN, type), 'pan');
        }
    });

    test('塗りつぶしのモードは図形種別によらず fill（スポイトの待ち受けが優先）', () => {
        for (const type of SHAPE_TYPE_INPUTS) {
            assert.equal(resolveActiveTool(OperationMode.FILL, type), 'fill');
            assert.equal(resolveActiveTool(OperationMode.FILL, type, true), EYEDROPPER_TOOL_ID);
        }
    });

    test('グラデーションのモードは図形種別によらず gradient（スポイトの待ち受けが優先）', () => {
        for (const type of SHAPE_TYPE_INPUTS) {
            assert.equal(resolveActiveTool(OperationMode.GRADIENT, type), 'gradient');
            assert.equal(resolveActiveTool(OperationMode.GRADIENT, type, true), EYEDROPPER_TOOL_ID);
        }
    });

    test('下絵のモードは図形種別によらず underlay（スポイトの待ち受けが優先）', () => {
        for (const type of SHAPE_TYPE_INPUTS) {
            assert.equal(resolveActiveTool(OperationMode.UNDERLAY, type), 'underlay');
            assert.equal(resolveActiveTool(OperationMode.UNDERLAY, type, true), EYEDROPPER_TOOL_ID);
        }
    });

    test('図形作成モードでペン・曲線ツールを選ぶとそれが押し込みになる（TOOL_IDS はペン・フリーハンド・曲線・弧・矩形・円）', () => {
        assert.equal(resolveActiveTool(OperationMode.CREATE, 'pen'), 'pen');
        assert.equal(resolveActiveTool(OperationMode.CREATE, 'curve'), 'curve');
        assert.equal(resolveActiveTool(OperationMode.CREATE, 'freehand'), 'freehand');
        assert.deepEqual(TOOL_IDS.slice(7, 7 + SHAPE_TYPES.length), ['pen', 'freehand', 'curve', 'arc', 'rect', 'circle']);
    });

    test('図形作成モードは各図形種別でその種別', () => {
        for (const type of SHAPE_TYPES) {
            assert.equal(resolveActiveTool(OperationMode.CREATE, type), type);
        }
    });

    test('全操作モード×全図形種別で結果が TOOL_IDS にちょうど1回現れる', () => {
        for (const mode of Object.values(OperationMode)) {
            for (const type of SHAPE_TYPES) {
                const result = resolveActiveTool(mode, type);
                assert.equal(TOOL_IDS.filter((id) => id === result).length, 1, `${mode}/${type}`);
            }
        }
    });

    test('picking が true のときの結果が TOOL_IDS にちょうど1回現れる', () => {
        for (const mode of Object.values(OperationMode)) {
            for (const type of SHAPE_TYPES) {
                const result = resolveActiveTool(mode, type, true);
                assert.equal(TOOL_IDS.filter((id) => id === result).length, 1, `${mode}/${type}`);
            }
        }
    });

    test('未知の mode は null', () => {
        assert.equal(resolveActiveTool('unknown', SHAPE_TYPES[0]), null);
        assert.equal(resolveActiveTool(undefined, SHAPE_TYPES[0]), null);
    });

    test('図形作成モードで図形種別が SHAPE_TYPES 外なら null', () => {
        assert.equal(resolveActiveTool(OperationMode.CREATE, 'path'), null);
        assert.equal(resolveActiveTool(OperationMode.CREATE, 'unknown'), null);
        assert.equal(resolveActiveTool(OperationMode.CREATE, undefined), null);
    });

    test('picking が true なら全操作モード×図形種別で EYEDROPPER_TOOL_ID', () => {
        for (const mode of [...Object.values(OperationMode), 'unknown', undefined]) {
            for (const type of SHAPE_TYPE_INPUTS) {
                assert.equal(resolveActiveTool(mode, type, true), EYEDROPPER_TOOL_ID, `${mode}/${type}`);
            }
        }
    });

    test('picking が省略・false のとき第3引数なしと同じ結果', () => {
        for (const mode of [...Object.values(OperationMode), 'unknown', undefined]) {
            for (const type of SHAPE_TYPE_INPUTS) {
                const expected = resolveActiveTool(mode, type);
                assert.equal(resolveActiveTool(mode, type, undefined), expected, `${mode}/${type}`);
                assert.equal(resolveActiveTool(mode, type, false), expected, `${mode}/${type}`);
            }
        }
    });
});

describe('resolvePenFamilyTool', () => {
    test('ペンからはフリーハンドを返す', () => {
        assert.equal(resolvePenFamilyTool(PEN_SHAPE_TYPE), FREEHAND_SHAPE_TYPE);
    });

    test('フリーハンドからは曲線ツールを返す', () => {
        assert.equal(resolvePenFamilyTool(FREEHAND_SHAPE_TYPE), CURVE_SHAPE_TYPE);
    });

    test('ペン → フリーハンド → 曲線ツール → ペンの順に切り替わる', () => {
        assert.equal(resolvePenFamilyTool(PEN_SHAPE_TYPE), FREEHAND_SHAPE_TYPE);
        assert.equal(resolvePenFamilyTool(FREEHAND_SHAPE_TYPE), CURVE_SHAPE_TYPE);
        assert.equal(resolvePenFamilyTool(CURVE_SHAPE_TYPE), PEN_SHAPE_TYPE);
    });

    test('ペンの仲間でないどのツールからでもペンを返す', () => {
        for (const tool of TOOL_IDS) {
            if (tool === PEN_SHAPE_TYPE || tool === FREEHAND_SHAPE_TYPE || tool === CURVE_SHAPE_TYPE) {
                continue;
            }
            assert.equal(resolvePenFamilyTool(tool), PEN_SHAPE_TYPE, tool);
        }
    });

    test('null・表の外の値でもペンを返す', () => {
        assert.equal(resolvePenFamilyTool(null), PEN_SHAPE_TYPE);
        assert.equal(resolvePenFamilyTool('unknown'), PEN_SHAPE_TYPE);
    });

    test('結果はいつも TOOL_IDS にある', () => {
        for (const tool of [...TOOL_IDS, null, 'unknown']) {
            assert.ok(TOOL_IDS.includes(resolvePenFamilyTool(tool)), String(tool));
        }
    });
});

describe('EYEDROPPER_TOOL_ID', () => {
    test('OperationMode の値・SHAPE_TYPES のどれとも違う', () => {
        assert.ok(!Object.values(OperationMode).includes(EYEDROPPER_TOOL_ID));
        assert.ok(!SHAPE_TYPES.includes(EYEDROPPER_TOOL_ID));
    });
});
