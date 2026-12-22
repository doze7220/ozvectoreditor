/**
 * 責務: EndpointSnapRulesのフリーハンドの吸い付き（`isSnapDrawShapeType`・`findFreehandSnapTarget`）を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isSnapDrawShapeType, findFreehandSnapTarget, isDrawnStartSnap } from '../../../js/vector/shapes/EndpointSnapRules.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

/**
 * 図形にidを付ける。
 * @param {Object} shape - 図形
 * @param {string} id - id
 * @returns {Object} 同じ図形
 */
function withId(shape, id) {
    shape.id = id;
    return shape;
}

const FAR_TRACE = [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 5, y: 0 }];
const NEAR_TRACE = [{ x: 0, y: 0 }, { x: 3, y: 0 }];

describe('EndpointSnapRules フリーハンド', () => {
    it('isSnapDrawShapeType: freehandが真', () => {
        assert.equal(isSnapDrawShapeType('freehand'), true);
    });

    it('端点に吸い付く（吸い付くだけの図形の頂点は対象外）', () => {
        const shapes = [withId(new Line(100, 100, 200, 100), 'a'), withId(new Rect(300, 0, 20, 20), 'r')];
        const hit = findFreehandSnapTarget(shapes, NEAR_TRACE, { x: 103, y: 100 }, 8, null);
        assert.deepEqual(hit, { shapeId: 'a', end: 'start', x: 100, y: 100 });
        assert.equal(findFreehandSnapTarget(shapes, NEAR_TRACE, { x: 301, y: 1 }, 8, null), null);
    });

    it('描き始めの端点は対象外で、同じ線のもう一方の端点は対象', () => {
        const shapes = [withId(new Line(100, 100, 200, 100), 'a')];
        const startSnap = { shapeId: 'a', end: 'start' };
        assert.equal(findFreehandSnapTarget(shapes, NEAR_TRACE, { x: 101, y: 100 }, 8, startSnap), null);
        const other = findFreehandSnapTarget(shapes, NEAR_TRACE, { x: 199, y: 100 }, 8, startSnap);
        assert.deepEqual(other, { shapeId: 'a', end: 'end', x: 200, y: 100 });
    });

    it('始点は一度離れたときだけ候補になる', () => {
        assert.equal(findFreehandSnapTarget([], NEAR_TRACE, { x: 1, y: 0 }, 8, null), null);
        const snap = findFreehandSnapTarget([], FAR_TRACE, { x: 5, y: 0 }, 8, null);
        assert.equal(isDrawnStartSnap(snap), true);
        assert.equal(snap.x, 0);
        assert.equal(snap.y, 0);
    });

    it('描き始めに吸い付いているときは始点を候補にしない', () => {
        assert.equal(findFreehandSnapTarget([], FAR_TRACE, { x: 5, y: 0 }, 8, { shapeId: 'z', end: 'start' }), null);
    });

    it('同距離なら端点が残り、始点のほうが近ければ始点', () => {
        const shapes = [withId(new Line(10, 0, 100, 0), 'a')];
        const same = findFreehandSnapTarget(shapes, FAR_TRACE, { x: 5, y: 0 }, 5, null);
        assert.deepEqual(same, { shapeId: 'a', end: 'start', x: 10, y: 0 });
        const closer = findFreehandSnapTarget(shapes, FAR_TRACE, { x: 4, y: 0 }, 8, null);
        assert.equal(isDrawnStartSnap(closer), true);
    });
});
