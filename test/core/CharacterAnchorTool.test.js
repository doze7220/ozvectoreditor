/**
 * 責務：CharacterAnchorTool のテスト。押下の値が規則（resolveCharacterAnchorPlacement）の結果のまま置く口へ渡る。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterAnchorTool } from '../../js/core/CharacterAnchorTool.js';
import { resolveCharacterAnchorPlacement } from '../../js/core/CharacterAnchorRules.js';

const EMPTY_ART = Object.freeze({ kind: 'empty' });

/**
 * 偽の依存でツールを作る。
 * @param {Object} [options]
 * @returns {{tool: CharacterAnchorTool, placed: Array<Object>}}
 */
function createTool({ parts = [], selectedIds = [], resolveArt = () => EMPTY_ART, step = null, result = true } = {}) {
    const placed = [];
    const tool = new CharacterAnchorTool({
        getParts: () => parts,
        selection: { isSelected: (id) => selectedIds.includes(id) },
        resolveArt,
        getUnitSnapStep: () => step,
        hitTolerancePx: 4,
        placeCharacterAnchor: (placement) => {
            placed.push(placement);
            return result;
        },
    });
    return { tool, placed };
}

describe('CharacterAnchorTool', () => {
    it('パーツを選んでいないとき、原点の子として押した所（丸めなし）を渡し、置いたことを返す', () => {
        const { tool, placed } = createTool();
        const ok = tool.placeAt({ world: { x: 123.4, y: -56.7 }, viewScale: 1, ctrl: false });
        assert.equal(ok, true);
        assert.deepEqual(placed, [{ parentId: null, x: 123.4, y: -56.7, angle: 0 }]);
    });

    it('渡す値は規則の結果のまま（刻み・Ctrl・親の決まりを含む）', () => {
        const part = { id: 'p1', canvasId: 'c1', canvasName: 'c', visible: true, x: 100, y: 50, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false };
        for (const ctrl of [false, true]) {
            const { tool, placed } = createTool({ parts: [part], selectedIds: ['p1'], step: 10 });
            const world = { x: 133, y: 77 };
            tool.placeAt({ world, viewScale: 2, ctrl });
            const expected = resolveCharacterAnchorPlacement({
                parts: [part],
                isSelected: (id) => id === 'p1',
                resolveArt: () => EMPTY_ART,
                world,
                viewScale: 2,
                activeStep: 10,
                ctrl,
                tolerancePx: 4,
            });
            assert.deepEqual(placed, [expected]);
            assert.equal(placed[0].parentId, 'p1');
        }
    });

    it('置く口が偽を返したら偽を返す', () => {
        const { tool } = createTool({ result: false });
        assert.equal(tool.placeAt({ world: { x: 0, y: 0 }, viewScale: 1, ctrl: false }), false);
    });

    it('resolveArt が無いときは何もせず偽を返す', () => {
        const placed = [];
        const tool = new CharacterAnchorTool({
            getParts: () => [],
            selection: { isSelected: () => false },
            placeCharacterAnchor: (placement) => {
                placed.push(placement);
                return true;
            },
        });
        assert.equal(tool.placeAt({ world: { x: 1, y: 1 }, viewScale: 1, ctrl: false }), false);
        assert.deepEqual(placed, []);
    });
});
