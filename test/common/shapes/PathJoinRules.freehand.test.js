/**
 * 責務: ツールの種類の表のフリーハンドの行（`planDrawnLineJoin(…, 'freehand')`）と、相手の端のヒゲの読み方（`lineEndpointHandleOf`）を、
 * 公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    planDrawnLineJoin,
    acceptsDrawnHandleDrag,
    lineEndpointHandleOf,
    isDrawnLineTool
} from '../../../js/common/shapes/PathJoinRules.js';
import { FREEHAND_TOOL } from '../../../js/common/shapes/FreehandRules.js';
import { Path } from '../../../js/common/shapes/Path.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';

const TOLERANCE = 5;

/**
 * 区間がすべて`'bezier'`の開いたパスを作る（引っ張る点は区間ごとに異なる値にして、求め直されないことを確かめられるようにする）。
 * @param {Array<{x: number, y: number}>} points 頂点の並び
 * @param {number} seed 引っ張る点をずらす値
 * @param {*} id 図形のid
 * @returns {Path}
 */
function bezierPath(points, seed, id) {
    const segments = [];
    for (let i = 0; i < points.length - 1; i++) {
        const a = points[i];
        const b = points[i + 1];
        segments.push({
            kind: 'bezier',
            control1: { x: a.x + (b.x - a.x) / 3 + seed, y: a.y + (b.y - a.y) / 3 + seed * 2 },
            control2: { x: a.x + (b.x - a.x) * 2 / 3 - seed * 3, y: a.y + (b.y - a.y) * 2 / 3 + seed }
        });
    }
    const path = new Path(points, false, '#112233', 3, null, segments);
    path.id = id;
    return path;
}

describe('ツールの種類の表のフリーハンドの行', () => {
    it('acceptsDrawnHandleDrag(freehand)は偽で、isDrawnLineToolにも入らない', () => {
        assert.equal(acceptsDrawnHandleDrag(FREEHAND_TOOL), false);
        assert.equal(isDrawnLineTool(FREEHAND_TOOL), false);
    });

    it('終点側への描き足しは、描いた区間の値がそのまま入り相手の線の点と区間が変わらない', () => {
        const a = bezierPath([{ x: 0, y: 0 }, { x: 100, y: 0 }], 4, 'A');
        const before = JSON.stringify(a.toJSON());
        const drawn = bezierPath([{ x: 100, y: 0 }, { x: 150, y: 30 }, { x: 200, y: 0 }], 7, null);
        const specs = drawn.toJSON().segments;
        const plan = planDrawnLineJoin([a], drawn, { shapeId: 'A', end: 'end' }, null, TOLERANCE, FREEHAND_TOOL);
        assert.ok(plan);
        assert.equal(plan.keepId, true);
        assert.equal(plan.targetId, 'A');
        assert.deepEqual(plan.removeIds, []);
        const data = plan.path.toJSON();
        assert.deepEqual(data.points, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 150, y: 30 }, { x: 200, y: 0 }]);
        assert.deepEqual(data.segments.slice(1), specs);
        assert.deepEqual(data.segments[0], JSON.parse(before).segments[0]);
        assert.equal(JSON.stringify(a.toJSON()), before);
    });

    it('始点側への描き足し（描き終えが相手の始点）は、描いた線が前に付く', () => {
        const a = bezierPath([{ x: 100, y: 0 }, { x: 200, y: 0 }], 4, 'A');
        const aData = a.toJSON();
        const drawn = bezierPath([{ x: 0, y: 0 }, { x: 50, y: 30 }, { x: 100, y: 0 }], 7, null);
        const specs = drawn.toJSON().segments;
        const plan = planDrawnLineJoin([a], drawn, null, { shapeId: 'A', end: 'start' }, TOLERANCE, FREEHAND_TOOL);
        assert.ok(plan);
        assert.equal(plan.keepId, true);
        const data = plan.path.toJSON();
        assert.deepEqual(data.points, [{ x: 0, y: 0 }, { x: 50, y: 30 }, { x: 100, y: 0 }, { x: 200, y: 0 }]);
        assert.deepEqual(data.segments, [...specs, aData.segments[0]]);
    });

    it('同じ線の両端で閉じる（idと位置を保つ。描いた区間の値が入る）', () => {
        const a = bezierPath([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }], 4, 'A');
        const aData = a.toJSON();
        const drawn = bezierPath([{ x: 100, y: 100 }, { x: 50, y: 150 }, { x: 0, y: 0 }], 7, null);
        const specs = drawn.toJSON().segments;
        const plan = planDrawnLineJoin([a], drawn, { shapeId: 'A', end: 'end' }, { shapeId: 'A', end: 'start' }, TOLERANCE, FREEHAND_TOOL);
        assert.ok(plan);
        assert.equal(plan.keepId, true);
        assert.equal(plan.targetId, 'A');
        const data = plan.path.toJSON();
        assert.equal(data.closed, true);
        assert.deepEqual(data.points, [...aData.points, { x: 50, y: 150 }]);
        assert.deepEqual(data.segments, [...aData.segments, specs[0], specs[1]]);
    });

    it('2本と1本をつなぐ（基準は奥の線・新しいid・もう一方を除く）', () => {
        const a = bezierPath([{ x: 0, y: 0 }, { x: 100, y: 0 }], 4, 'A');
        const b = bezierPath([{ x: 200, y: 0 }, { x: 300, y: 0 }], 9, 'B');
        const drawn = bezierPath([{ x: 100, y: 0 }, { x: 150, y: 30 }, { x: 200, y: 0 }], 7, null);
        const specs = drawn.toJSON().segments;
        const aData = a.toJSON();
        const bData = b.toJSON();
        const plan = planDrawnLineJoin([a, b], drawn, { shapeId: 'A', end: 'end' }, { shapeId: 'B', end: 'start' }, TOLERANCE, FREEHAND_TOOL);
        assert.ok(plan);
        assert.equal(plan.keepId, false);
        assert.equal(plan.targetId, 'A');
        assert.deepEqual(plan.removeIds, ['B']);
        const data = plan.path.toJSON();
        assert.deepEqual(data.points, [...aData.points, { x: 150, y: 30 }, ...bData.points]);
        assert.deepEqual(data.segments, [...aData.segments, specs[0], specs[1], ...bData.segments]);
    });

    it('作成途中の線を持たないので、ツールの種類でない値はnullのまま', () => {
        const a = bezierPath([{ x: 0, y: 0 }, { x: 100, y: 0 }], 4, 'A');
        const drawn = bezierPath([{ x: 100, y: 0 }, { x: 150, y: 30 }], 7, null);
        assert.equal(planDrawnLineJoin([a], drawn, { shapeId: 'A', end: 'end' }, null, TOLERANCE, 'unknown'), null);
    });
});

describe('lineEndpointHandleOf', () => {
    it('曲線の区間の端のヒゲ（始点は最初のcontrol1、終点は最後のcontrol2）の写しを返す', () => {
        const path = bezierPath([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 50 }], 4, 'P');
        const data = path.toJSON();
        const before = JSON.stringify(data);
        const start = lineEndpointHandleOf(data, 'start');
        const end = lineEndpointHandleOf(data, 'end');
        assert.deepEqual(start, data.segments[0].control1);
        assert.deepEqual(end, data.segments[1].control2);
        start.x = -999;
        assert.equal(JSON.stringify(data), before);
        assert.notEqual(start, data.segments[0].control1);
    });

    it('直線の区間・Lineはnull', () => {
        const path = new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }], false);
        assert.equal(lineEndpointHandleOf(path.toJSON(), 'start'), null);
        assert.equal(lineEndpointHandleOf(path.toJSON(), 'end'), null);
        const line = new Line(0, 0, 100, 0);
        assert.equal(lineEndpointHandleOf(line.toJSON(), 'start'), null);
        assert.equal(lineEndpointHandleOf(line.toJSON(), 'end'), null);
    });

    it('弧は曲がり方を持つ区間として読め、両端のヒゲが返る', () => {
        const arc = new Ellipse(0, 0, 100, 100, 'arc');
        const data = arc.toJSON();
        const start = lineEndpointHandleOf(data, 'start');
        const end = lineEndpointHandleOf(data, 'end');
        assert.ok(start !== null && Number.isFinite(start.x) && Number.isFinite(start.y));
        assert.ok(end !== null && Number.isFinite(end.x) && Number.isFinite(end.y));
    });

    it('引っ張る点が端点と同じ座標ならnull', () => {
        const path = new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }], false, '#000000', 2, null, [
            { kind: 'bezier', control1: { x: 0, y: 0 }, control2: { x: 100, y: 0 } }
        ]);
        assert.equal(lineEndpointHandleOf(path.toJSON(), 'start'), null);
        assert.equal(lineEndpointHandleOf(path.toJSON(), 'end'), null);
    });
});
