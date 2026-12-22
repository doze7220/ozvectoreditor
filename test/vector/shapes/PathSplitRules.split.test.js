/**
 * 責務: PathSplitRules の分割（planSplitAtVertices）の結果を、表Aの図形の種類ごとの行に沿って公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { planSplitAtVertices } from '../../../js/vector/shapes/PathSplitRules.js';
import { Path, SEGMENT_KIND_LINE, SEGMENT_KIND_BEZIER, resolveSegmentControls } from '../../../js/common/shapes/Path.js';
import { isSmoothAnchor } from '../../../js/common/shapes/BezierHandle.js';
import { buildJoinedPath, buildJoinedPathAt, buildClosedPath } from '../../../js/common/shapes/PathJoinRules.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { cubicBezierPoint } from '../../../js/common/shapes/ShapeGeometry.js';

/** 座標の点を作る。
 * @param {number} x - X座標
 * @param {number} y - Y座標
 * @returns {{x: number, y: number}} 点
 */
const P = (x, y) => ({ x, y });
const STYLE = ['#112233', 5, '#445566'];

/** 点5つの開いたパス（点0〜4）。 */
function open5(kinds = SEGMENT_KIND_LINE) {
    return withId(new Path([P(0, 0), P(10, 0), P(20, 5), P(30, 0), P(40, 10)], false, ...STYLE, kinds), 'o');
}
/** 点5つの閉じたパス（点0〜4）。 */
function closed5(kinds = SEGMENT_KIND_LINE) {
    return withId(new Path([P(0, 0), P(10, 0), P(20, 5), P(30, 0), P(40, 10)], true, ...STYLE, kinds), 'c');
}
/** 図形にidを付けて返す。
 * @param {object} shape - 対象の図形
 * @param {string} id - 付けるid
 * @returns {object} idを付けた同じ図形
 */
function withId(shape, id) {
    shape.id = id;
    return shape;
}
/** 頂点の指定（図形と点番号）の配列を作る。
 * @param {object} shape - 対象の図形
 * @param {number[]} ...indexes - 点番号
 * @returns {{shape: object, vertexIndex: number}[]} 点の指定の配列
 */
const targets = (shape, ...indexes) => indexes.map((vertexIndex) => ({ shape, vertexIndex }));
/** パスの点を [x, y] の配列にして返す。
 * @param {object} path - パス
 * @returns {number[][]} [x, y] の並び
 */
const pointsOf = (path) => path.points.map((p) => [p.x, p.y]);
/**
 * 点5つの開いたパス（`open5`と同じ点）用の区間4つ。点1・点3はヒゲが一直線（なめらか）、点2はヒゲが一直線でない（角）。
 * @type {Array<{kind: string, control1: {x: number, y: number}, control2: {x: number, y: number}}>}
 */
const HANDLE_SEGMENTS = [
    { kind: SEGMENT_KIND_BEZIER, control1: P(4, 0), control2: P(6, 0) },
    { kind: SEGMENT_KIND_BEZIER, control1: P(14, 0), control2: P(14, 6) },
    { kind: SEGMENT_KIND_BEZIER, control1: P(23, 9), control2: P(26, 0) },
    { kind: SEGMENT_KIND_BEZIER, control1: P(34, 0), control2: P(36, 8) },
];

describe('planSplitAtVertices：切れない図形', () => {
    it('直線・円・点2つのパスは計画が空', () => {
        const line = withId(new Line(0, 0, 10, 0), 'l');
        assert.deepEqual(planSplitAtVertices(targets(line, 0, 1)), []);
        const ellipse = withId(new Ellipse(0, 0, 10, 10), 'e');
        assert.deepEqual(planSplitAtVertices(targets(ellipse, 0, 1)), []);
        const two = withId(new Path([P(0, 0), P(10, 0)], false), 't');
        assert.deepEqual(planSplitAtVertices(targets(two, 0, 1)), []);
    });

    it('開いたパスの端の点だけを選んでも計画が空（端を混ぜても数えない）', () => {
        const path = open5();
        assert.deepEqual(planSplitAtVertices(targets(path, 0, 4)), []);
        const plan = planSplitAtVertices(targets(path, 0, 2, 4));
        assert.equal(plan.length, 1);
        assert.equal(plan[0].pieces.length, 2);
    });

    it('範囲外・整数でない番号・同じ点の重複は無視', () => {
        const path = open5();
        assert.deepEqual(planSplitAtVertices(targets(path, -1, 5, 1.5, NaN)), []);
        const plan = planSplitAtVertices(targets(path, 2, 2, 2));
        assert.equal(plan[0].pieces.length, 2);
    });
});

describe('planSplitAtVertices：開いたパス', () => {
    it('途中の点1つで2本（引き継ぐ1本が[0..c]・新しい線が[c..]）', () => {
        const path = open5();
        const plan = planSplitAtVertices(targets(path, 2));
        assert.equal(plan.length, 1);
        assert.equal(plan[0].targetId, 'o');
        const [keeper, added] = plan[0].pieces;
        assert.deepEqual(pointsOf(keeper), [[0, 0], [10, 0], [20, 5]]);
        assert.deepEqual(pointsOf(added), [[20, 5], [30, 0], [40, 10]]);
        for (const piece of plan[0].pieces) {
            assert.equal(piece.type, 'path');
            assert.equal(piece.closed, false);
            assert.equal(piece.id, null);
            assert.equal(piece.strokeColor, '#112233');
            assert.equal(piece.strokeWidth, 5);
            assert.equal(piece.fillColor, '#445566');
            assert.equal(piece.segments.length, piece.points.length - 1);
        }
    });

    it('途中の点2つで3本（start の小さい順）', () => {
        const path = open5();
        const [keeper, a, b] = planSplitAtVertices(targets(path, 3, 1))[0].pieces;
        assert.deepEqual(pointsOf(keeper), [[0, 0], [10, 0]]);
        assert.deepEqual(pointsOf(a), [[10, 0], [20, 5], [30, 0]]);
        assert.deepEqual(pointsOf(b), [[30, 0], [40, 10]]);
    });

    it('続いた2点で切ると間が点2つの線になる', () => {
        const path = open5();
        const pieces = planSplitAtVertices(targets(path, 1, 2))[0].pieces;
        assert.equal(pieces.length, 3);
        assert.deepEqual(pointsOf(pieces[1]), [[10, 0], [20, 5]]);
        assert.equal(pieces[1].type, 'path');
    });

    it('区間の種類・bezier の引っ張る点（ヒゲ）を元の値のまま写す（Phase12-02 (d)）', () => {
        const bez = { kind: SEGMENT_KIND_BEZIER, control1: P(12, 3), control2: P(18, 3) };
        const bez2 = { kind: SEGMENT_KIND_BEZIER, control1: P(22, 9), control2: P(28, 9) };
        const bez3 = { kind: SEGMENT_KIND_BEZIER, control1: P(32, -3), control2: P(38, 6) };
        const segments = [{ kind: SEGMENT_KIND_LINE }, bez, bez2, bez3];
        const path = open5(segments);
        const [keeper, added] = planSplitAtVertices(targets(path, 2))[0].pieces;
        assert.deepEqual(keeper.segments, [{ kind: SEGMENT_KIND_LINE }, bez]);
        assert.deepEqual(added.segments, [bez2, bez3]);
        assert.deepEqual(keeper.toJSON().segments, path.toJSON().segments.slice(0, 2));
        assert.deepEqual(added.toJSON().segments, path.toJSON().segments.slice(2));
        assert.equal(keeper.toJSON().corners, undefined);
        assert.equal(added.toJSON().corners, undefined);
        assert.notEqual(keeper.segments[1], bez);
        assert.notEqual(keeper.segments[1].control1, bez.control1);
    });

    it('切った点は端になり、残る点の種類（ヒゲの向きで決まる）は変わらない', () => {
        const path = open5(HANDLE_SEGMENTS);
        const original = path.toJSON();
        assert.equal(isSmoothAnchor(original, 1), true);
        assert.equal(isSmoothAnchor(original, 3), true);
        assert.equal(isSmoothAnchor(original, 2), false);
        const [keeper, added] = planSplitAtVertices(targets(path, 2))[0].pieces;
        assert.equal(isSmoothAnchor(keeper.toJSON(), 1), true);
        assert.equal(isSmoothAnchor(added.toJSON(), 1), true);
        assert.equal(isSmoothAnchor(keeper.toJSON(), 2), false, '切った点（前の線の終点）は端');
        assert.equal(isSmoothAnchor(added.toJSON(), 0), false, '切った点（後の線の始点）は端');
    });

    it('bezier・line のピースの形が元の区間と同じ（多数の t で一致）', () => {
        const bez = { kind: SEGMENT_KIND_BEZIER, control1: P(12, 3), control2: P(18, 3) };
        const segments = [bez, { kind: SEGMENT_KIND_LINE }, bez, { kind: SEGMENT_KIND_LINE }];
        const path = open5(segments);
        const originalControls = resolveSegmentControls(path);
        const [keeper, added] = planSplitAtVertices(targets(path, 2))[0].pieces;
        const check = (piece, offset) => {
            const controls = resolveSegmentControls(piece);
            controls.forEach((control, i) => {
                const original = originalControls[offset + i];
                if (original === null) {
                    assert.equal(control, null);
                    return;
                }
                for (let k = 0; k <= 20; k++) {
                    const t = k / 20;
                    const a = cubicBezierPoint(piece.points[i], control.control1, control.control2, piece.points[i + 1], t);
                    const b = cubicBezierPoint(path.points[offset + i], original.control1, original.control2, path.points[offset + i + 1], t);
                    assert.ok(Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9);
                }
            });
        };
        check(keeper, 0);
        check(added, 2);
    });

    it('角の点で切って2本を結合（閉じ直し）すると、その点のヒゲが元の値で角のまま（Phase12-02 (b)）', () => {
        const path = open5(HANDLE_SEGMENTS);
        const original = path.toJSON();
        const [keeper, added] = planSplitAtVertices(targets(path, 2))[0].pieces;
        const rejoined = [
            buildJoinedPath(keeper, added, 0.001),
            buildJoinedPath(added, keeper, 0.001),
            buildJoinedPathAt(keeper, 'end', added, 'start', 0.001),
            buildJoinedPathAt(added, 'start', keeper, 'end', 0.001),
        ];
        for (const joined of rejoined) {
            const data = joined.toJSON();
            assert.deepEqual(data.points, original.points);
            assert.deepEqual(data.segments, original.segments);
            assert.equal(isSmoothAnchor(data, 2), false);
            assert.equal(isSmoothAnchor(data, 1), true);
            assert.equal(isSmoothAnchor(data, 3), true);
        }
    });

    it('なめらかな点で切って2本を結合すると、その点はなめらかなまま', () => {
        const path = open5(HANDLE_SEGMENTS);
        const original = path.toJSON();
        const [keeper, added] = planSplitAtVertices(targets(path, 3))[0].pieces;
        for (const joined of [buildJoinedPath(keeper, added, 0.001), buildJoinedPath(added, keeper, 0.001)]) {
            const data = joined.toJSON();
            assert.deepEqual(data.segments, original.segments);
            assert.equal(isSmoothAnchor(data, 3), true);
        }
    });
});

describe('planSplitAtVertices：閉じたパス', () => {
    it('1点（点0）で切ると点n+1の1本（始点と終点が同じ座標）・新しい線なし', () => {
        const path = closed5();
        const plan = planSplitAtVertices(targets(path, 0));
        assert.equal(plan[0].pieces.length, 1);
        const piece = plan[0].pieces[0];
        assert.deepEqual(pointsOf(piece), [[0, 0], [10, 0], [20, 5], [30, 0], [40, 10], [0, 0]]);
        assert.equal(piece.closed, false);
        assert.equal(piece.segments.length, 5);
        assert.equal(piece.fillColor, '#445566');
    });

    it('1点（途中の点・最後の点）で切ると、その点から始まりその点で終わる', () => {
        const path = closed5();
        const mid = planSplitAtVertices(targets(path, 2))[0].pieces;
        assert.equal(mid.length, 1);
        assert.deepEqual(pointsOf(mid[0]), [[20, 5], [30, 0], [40, 10], [0, 0], [10, 0], [20, 5]]);
        const last = planSplitAtVertices(targets(path, 4))[0].pieces;
        assert.deepEqual(pointsOf(last[0]), [[40, 10], [0, 0], [10, 0], [20, 5], [30, 0], [40, 10]]);
    });

    it('2点で切る：点0を切れば[0..c2]が引き継ぐ', () => {
        const path = closed5();
        const [keeper, added] = planSplitAtVertices(targets(path, 3, 0))[0].pieces;
        assert.deepEqual(pointsOf(keeper), [[0, 0], [10, 0], [20, 5], [30, 0]]);
        assert.deepEqual(pointsOf(added), [[30, 0], [40, 10], [0, 0]]);
    });

    it('2点で切る：点0を切らないと折り返しのピースが引き継ぐ', () => {
        const path = closed5();
        const [keeper, added] = planSplitAtVertices(targets(path, 1, 3))[0].pieces;
        assert.deepEqual(pointsOf(keeper), [[30, 0], [40, 10], [0, 0], [10, 0]]);
        assert.deepEqual(pointsOf(added), [[10, 0], [20, 5], [30, 0]]);
    });

    it('すべての点で切ると点2つの線がn本', () => {
        const path = closed5();
        const pieces = planSplitAtVertices(targets(path, 0, 1, 2, 3, 4))[0].pieces;
        assert.equal(pieces.length, 5);
        assert.deepEqual(pieces.map((p) => p.points.length), [2, 2, 2, 2, 2]);
        assert.deepEqual(pointsOf(pieces[0]), [[0, 0], [10, 0]]);
        assert.deepEqual(pointsOf(pieces[4]), [[40, 10], [0, 0]]);
        assert.ok(pieces.every((p) => p.type === 'path' && p.closed === false));
    });

    it('区間の値（ヒゲ）を回して写し、1点で切って閉じ直すと切った点が元の種類に戻る（Phase12-02 (b)）', () => {
        const segments = [...HANDLE_SEGMENTS, { kind: SEGMENT_KIND_BEZIER, control1: P(30, 20), control2: P(4, 10) }];
        const path = closed5(segments);
        const original = path.toJSON();
        const [piece] = planSplitAtVertices(targets(path, 2))[0].pieces;
        assert.deepEqual(piece.toJSON().segments, [2, 3, 4, 0, 1].map((i) => original.segments[i]));
        assert.equal(piece.toJSON().corners, undefined);
        const closed = buildClosedPath(piece, 0.001).toJSON();
        assert.deepEqual(closed.points, [2, 3, 4, 0, 1].map((i) => original.points[i]));
        assert.deepEqual(closed.segments, piece.toJSON().segments);
        for (let i = 0; i < 5; i++) {
            assert.equal(isSmoothAnchor(closed, (i - 2 + 5) % 5), isSmoothAnchor(original, i), `点${i}`);
        }
    });
});

describe('planSplitAtVertices：矩形', () => {
    const rect = () => withId(new Rect(0, 0, 40, 20, ...STYLE), 'r');

    it('1点で点5つ・line×4の開いたパス（開始が切った角）', () => {
        const base = rect();
        const corners = base.toJSON().points;
        for (let i = 0; i < 4; i++) {
            const plan = planSplitAtVertices(targets(base, i));
            assert.equal(plan[0].pieces.length, 1);
            const piece = plan[0].pieces[0];
            assert.equal(piece.points.length, 5);
            assert.deepEqual(pointsOf(piece), [0, 1, 2, 3, 4].map((k) => [corners[(i + k) % 4].x, corners[(i + k) % 4].y]));
            assert.deepEqual(piece.segments, Array.from({ length: 4 }, () => ({ kind: SEGMENT_KIND_LINE })));
            assert.equal(piece.closed, false);
            assert.equal(piece.fillColor, '#445566');
        }
    });

    it('2点・4点：閉じたパスの行と同じ', () => {
        const base = rect();
        const two = planSplitAtVertices(targets(base, 0, 2))[0].pieces;
        assert.equal(two.length, 2);
        assert.equal(two[0].points.length, 3);
        assert.equal(two[1].points.length, 3);
        const four = planSplitAtVertices(targets(base, 0, 1, 2, 3))[0].pieces;
        assert.equal(four.length, 4);
        assert.ok(four.every((p) => p.points.length === 2));
    });

    it('回した矩形でも点の並びのまま読む', () => {
        const base = withId(new Rect(0, 0, 40, 20, ...STYLE), 'rr');
        const rotated = base.createTransformed
            ? base.createTransformed({ a: 0, b: 1, c: -1, d: 0, e: 0, f: 0 })
            : base;
        const data = rotated.toJSON();
        const plan = planSplitAtVertices(targets(rotated, 1));
        assert.equal(plan[0].pieces[0].points.length, 5);
        assert.deepEqual(plan[0].pieces[0].points[0], data.points[1]);
    });
});

describe('planSplitAtVertices：複数の図形・引数', () => {
    it('図形は最初に現れた順に束ねる（切れない図形は結果に入れない）', () => {
        const a = open5();
        const b = closed5();
        const line = withId(new Line(0, 0, 10, 0), 'l');
        const plan = planSplitAtVertices([
            ...targets(b, 1),
            ...targets(line, 0),
            ...targets(a, 2),
            ...targets(b, 3),
        ]);
        assert.deepEqual(plan.map((item) => item.targetId), ['c', 'o']);
        assert.equal(plan[0].pieces.length, 2);
        assert.equal(plan[1].pieces.length, 2);
    });

    it('引数を書き換えず、結果は元の配列・点を共有しない・fromJSON で読める', () => {
        const path = open5(HANDLE_SEGMENTS);
        const before = JSON.stringify(path.toJSON());
        const list = targets(path, 2);
        const listBefore = JSON.stringify(list.map((t) => t.vertexIndex));
        const plan = planSplitAtVertices(list);
        assert.equal(JSON.stringify(path.toJSON()), before);
        assert.equal(JSON.stringify(list.map((t) => t.vertexIndex)), listBefore);
        for (const piece of plan[0].pieces) {
            for (const point of piece.points) {
                assert.ok(!path.points.includes(point));
            }
            assert.ok(piece.segments !== path.segments);
            const restored = Path.fromJSON({ ...piece.toJSON(), id: 'x' });
            assert.deepEqual(restored.toJSON(), { ...piece.toJSON(), id: 'x' });
        }
    });
});

describe('planSplitAtVertices：線の位置', () => {
    it('閉じたパス・矩形（内側）の分割の結果はすべて null', () => {
        const closed = withId(new Path([P(0, 0), P(10, 0), P(20, 5), P(30, 0), P(40, 10)], true, ...STYLE, SEGMENT_KIND_LINE, 'inside'), 'c');
        const rect = withId(new Rect(0, 0, 40, 20, ...STYLE, 'inside'), 'r');
        for (const shape of [closed, rect]) {
            const plan = planSplitAtVertices(targets(shape, 1, 2));
            assert.ok(plan[0].pieces.length > 0);
            for (const piece of plan[0].pieces) {
                assert.equal(piece.strokePosition, null);
            }
        }
    });
});

describe('planSplitAtVertices：線の端・角', () => {
    const CJ = { strokeCap: 'square', strokeJoin: 'round' };
    it('開いたパス・閉じたパス・矩形の分割の結果は元の端・角を受け継ぐ', () => {
        const open = withId(new Path([P(0, 0), P(10, 0), P(20, 5), P(30, 0), P(40, 10)], false, ...STYLE, SEGMENT_KIND_LINE, undefined, CJ), 'o');
        const closed = withId(new Path([P(0, 0), P(10, 0), P(20, 5), P(30, 0), P(40, 10)], true, ...STYLE, SEGMENT_KIND_LINE, undefined, CJ), 'c');
        const rect = withId(new Rect(0, 0, 40, 20, ...STYLE, undefined, CJ), 'r');
        for (const shape of [open, closed, rect]) {
            const plan = planSplitAtVertices(targets(shape, 1, 2));
            assert.ok(plan[0].pieces.length > 0);
            for (const piece of plan[0].pieces) {
                assert.equal(piece.strokeCap, 'square');
                assert.equal(piece.strokeJoin, 'round');
            }
        }
    });

    it('初期値の元の結果は初期値のまま', () => {
        const plan = planSplitAtVertices(targets(open5(), 1, 2));
        for (const piece of plan[0].pieces) {
            assert.equal(piece.strokeCap, 'butt');
            assert.equal(piece.strokeJoin, 'miter');
        }
    });
});
