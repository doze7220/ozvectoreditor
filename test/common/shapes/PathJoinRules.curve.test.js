/**
 * 責務: 曲線ツールの作成途中の線と引き終えた線の関係（開いたまま・閉じる・最後の点の取り消し）を、PathJoinRulesの公開関数どうしの結果で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    createDrawnCurve,
    addDrawnPoint,
    moveDrawnTip,
    removeLastDrawnPoint,
    buildFinishedDrawnLine,
} from '../../../js/common/shapes/PathJoinRules.js';
import { isSmoothAnchor } from '../../../js/common/shapes/BezierHandle.js';

const TOOL = 'curve';

/**
 * 曲線ツールの作成途中の線を、描き始め・点を打つ・先を動かすの順で組み立てる。
 * @param {number[][]} coords - [x, y] の並び（先頭＝描き始め、末尾＝付いてくる線の先。2つ以上）
 * @returns {Object} 作成途中の線
 */
function makeDrawn(coords) {
    let draft = createDrawnCurve(coords[0][0], coords[0][1], coords[1][0], coords[1][1]);
    for (let k = 2; k < coords.length; k++) {
        draft = moveDrawnTip(addDrawnPoint(draft, TOOL), { x: coords[k][0], y: coords[k][1] }, TOOL);
    }
    return draft;
}

/**
 * 図形の頂点と区間をデータで返す（比較用）。
 * @param {Object} shape - 図形
 * @returns {{points: Array<{x: number, y: number}>, segments: Array<Object>}} 頂点と区間
 */
function shapeOf(shape) {
    const data = shape.toJSON();
    return { points: data.points, segments: data.segments };
}

describe('曲線ツール: 引き終えた形と作成途中の形', () => {
    it('開いたまま終えた線は、最後の点を打つ直前の作成途中の線と頂点・区間が同じ（全区間bezier・中ほどの点はなめらか）', () => {
        const cases = [
            [[0, 0], [40, 10], [80, -10]],
            [[0, 0], [40, 10], [80, -10], [120, 30]],
            [[5, 5], [50, 60], [90, 20], [130, 80], [200, 10]],
        ];
        for (const coords of cases) {
            const last = coords[coords.length - 1];
            const beforeLast = makeDrawn([...coords.slice(0, -1), last]);
            const finished = buildFinishedDrawnLine(addDrawnPoint(beforeLast, TOOL), false, TOOL);
            assert.equal(finished.type, 'path');
            assert.deepEqual(shapeOf(finished), shapeOf(beforeLast));
            const data = finished.toJSON();
            assert.ok(data.segments.every((s) => s.kind === 'bezier'));
            for (let k = 1; k < data.points.length - 1; k++) {
                assert.equal(isSmoothAnchor(data, k), true);
            }
        }
    });

    it('閉じて終えた線は、始点まわりの2区間を除く区間が始点へ動かした作成途中の線と同じ', () => {
        const points = [[0, 0], [60, 10], [90, 70], [20, 90]];
        const toStart = makeDrawn([...points, [0, 0]]);
        const closed = buildFinishedDrawnLine(addDrawnPoint(toStart, TOOL), true, TOOL);
        assert.equal(closed.toJSON().closed, true);
        const drawnSegments = toStart.toJSON().segments;
        const closedSegments = closed.toJSON().segments;
        for (let k = 1; k < points.length - 1; k++) {
            assert.deepEqual(closedSegments[k], drawnSegments[k]);
        }
    });

    it('頂点4つ以上での最後の点の取り消しは、付いてくる線の先を動かした線と同じ（前の区間の曲がりも描き直す）', () => {
        const base = makeDrawn([[0, 0], [50, 20], [90, -10], [130, 30]]);
        const tip2 = { x: 160, y: 70 };
        const added = moveDrawnTip(addDrawnPoint(base, TOOL), tip2, TOOL);
        const removed = removeLastDrawnPoint(added, TOOL);
        assert.ok(removed.toJSON().segments.length >= 2);
        assert.deepEqual(shapeOf(removed), shapeOf(moveDrawnTip(base, tip2, TOOL)));
    });
});
