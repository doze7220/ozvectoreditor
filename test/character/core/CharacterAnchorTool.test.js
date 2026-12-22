/**
 * 責務：CharacterAnchorTool のテスト。押下の値が規則（resolveCharacterAnchorPlacement）の結果のまま置く口へ渡る。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterAnchorTool } from '../../../js/character/core/CharacterAnchorTool.js';
import { resolveCharacterAnchorPlacement } from '../../../js/character/core/CharacterAnchorRules.js';

const EMPTY_ART = Object.freeze({ kind: 'empty' });

/**
 * 偽の依存でツールを作る。
 * @param {Object} [options]
 * @returns {{tool: CharacterAnchorTool, placed: Array<Object>}}
 */
function createTool({ parts = [], selectedIds = [], resolveArt = () => EMPTY_ART, step = null, result = true, selectedCharacterAnchor } = {}) {
    const placed = [];
    const tool = new CharacterAnchorTool({
        getParts: () => parts,
        selection: { isSelected: (id) => selectedIds.includes(id) },
        resolveArt,
        getUnitSnapStep: () => step,
        hitTolerancePx: 4,
        getSelectedCharacterAnchor: selectedCharacterAnchor === undefined ? undefined : () => selectedCharacterAnchor,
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

    it('選んでいるアンカーがあれば、その親に置く（選んでいるパーツより先）', () => {
        const part = (id, x) => ({ id, canvasId: 'c1', canvasName: 'c', visible: true, x, y: 0, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false });
        const parts = [part('p1', 100), part('p2', 200)];
        const selectedCharacterAnchor = { id: 'n1', parentId: 'p2', x: 0, y: 0, angle: 0 };
        const { tool, placed } = createTool({ parts, selectedIds: ['p1'], selectedCharacterAnchor });
        tool.placeAt({ world: { x: 250, y: 10 }, viewScale: 1, ctrl: false });
        assert.deepEqual(placed, [{ parentId: 'p2', x: 50, y: 10, angle: 0 }]);
    });

    it('選んでいるアンカーの親が原点なら原点の子に置く', () => {
        const { tool, placed } = createTool({ selectedCharacterAnchor: { id: 'n1', parentId: null, x: 0, y: 0, angle: 0 } });
        tool.placeAt({ world: { x: 12, y: 34 }, viewScale: 1, ctrl: false });
        assert.deepEqual(placed, [{ parentId: null, x: 12, y: 34, angle: 0 }]);
    });

    it('選んでいるアンカーの照会が null を返せば今までどおり', () => {
        const { tool, placed } = createTool({ selectedCharacterAnchor: null });
        tool.placeAt({ world: { x: 12, y: 34 }, viewScale: 1, ctrl: false });
        assert.deepEqual(placed, [{ parentId: null, x: 12, y: 34, angle: 0 }]);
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
