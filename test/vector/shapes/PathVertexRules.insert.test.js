/**
 * 責務: パスの頂点の追加・削除の規則（PathVertexRules）のうち、点を足した図形の組み立て（planVertexInsertion）と、点が入る位置・接線の向きの照会（locateVertexInsertion）を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { planVertexInsertion, locateVertexInsertion } from '../../../js/vector/shapes/PathVertexRules.js';
import { cubicBezierPoint } from '../../../js/common/shapes/ShapeGeometry.js';
import { isSmoothAnchor } from '../../../js/common/shapes/BezierHandle.js';
import {
    Path,
    SEGMENT_KIND_LINE,
    SEGMENT_KIND_BEZIER,
    resolveSegmentControls,
} from '../../../js/common/shapes/Path.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';

const TOL = 3;

/**
 * 2点間の距離を返す。
 * @param {{x: number, y: number}} a - 点1
 * @param {{x: number, y: number}} b - 点2
 * @returns {number} 距離
 */
function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * 区間の種類の並びを返す。
 * @param {Path} path - パス
 * @returns {string[]} 種類の並び
 */
function kindsOf(path) {
    return path.segments.map((segment) => segment.kind);
}

describe('planVertexInsertion: パスの直線の区間', () => {
    it('開いたパスの区間1に足す（点・区間・スタイル・id・insertedIndex・足した点は角）', () => {
        const path = new Path(
            [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }],
            false, '#112233', 4, '#445566',
            [SEGMENT_KIND_LINE, SEGMENT_KIND_LINE],
        );
        path.id = 'p1';
        const plan = planVertexInsertion(path, { x: 101, y: 40 }, TOL);
        assert.equal(plan.insertedIndex, 2);
        const result = plan.shape;
        assert.equal(result.id, null);
        assert.deepEqual(result.points, [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 40 }, { x: 100, y: 100 }]);
        assert.deepEqual(kindsOf(result), ['line', 'line', 'line']);
        assert.equal(isSmoothAnchor(result.toJSON(), 2), false);
        assert.equal(result.closed, false);
        assert.equal(result.strokeColor, '#112233');
        assert.equal(result.strokeWidth, 4);
        assert.equal(result.fillColor, '#445566');
    });

    it('閉じたパスの最後の区間に足すと末尾に入る', () => {
        const path = new Path(
            [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }],
            true, '#000000', 2, '#ff0000', SEGMENT_KIND_LINE,
        );
        const plan = planVertexInsertion(path, { x: 50, y: 51 }, TOL);
        assert.equal(plan.insertedIndex, 3);
        assert.deepEqual(plan.shape.points[3], { x: 50.5, y: 50.5 });
        assert.equal(plan.shape.points.length, 4);
        assert.equal(plan.shape.closed, true);
        assert.deepEqual(kindsOf(plan.shape), ['line', 'line', 'line', 'line']);
        assert.equal(plan.shape.fillColor, '#ff0000');
    });

    it('閉じたパスの途中の区間に足す', () => {
        const path = new Path(
            [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }],
            true, '#000000', 2, null, SEGMENT_KIND_LINE,
        );
        const plan = planVertexInsertion(path, { x: 25, y: 1 }, TOL);
        assert.equal(plan.insertedIndex, 1);
        assert.deepEqual(plan.shape.points[1], { x: 25, y: 0 });
        assert.equal(plan.shape.points.length, 4);
    });
});

describe('planVertexInsertion: bezierの区間', () => {
    const control1 = { x: 20, y: 80 };
    const control2 = { x: 80, y: 80 };

    it('分けた2つの区間が元の曲線と同じ形（開いたパス）', () => {
        const a = { x: 0, y: 0 };
        const b = { x: 100, y: 0 };
        const path = new Path([a, b, { x: 200, y: 0 }], false, '#000000', 2, null, [
            { kind: SEGMENT_KIND_BEZIER, control1, control2 },
            SEGMENT_KIND_LINE,
        ]);
        const mid = cubicBezierPoint(a, control1, control2, b, 0.5);
        const plan = planVertexInsertion(path, mid, TOL);
        assert.equal(plan.insertedIndex, 1);
        const result = plan.shape;
        assert.deepEqual(kindsOf(result), ['bezier', 'bezier', 'line']);
        assert.equal(result.points.length, 4);
        const p = result.points;
        const c1 = result.segments[0];
        const c2 = result.segments[1];
        for (let k = 0; k <= 20; k++) {
            const u = k / 20;
            const original = cubicBezierPoint(a, control1, control2, b, u / 2);
            assert.ok(dist(original, cubicBezierPoint(p[0], c1.control1, c1.control2, p[1], u)) < 1e-6);
            const original2 = cubicBezierPoint(a, control1, control2, b, 0.5 + u / 2);
            assert.ok(dist(original2, cubicBezierPoint(p[1], c2.control1, c2.control2, p[2], u)) < 1e-6);
        }
        assert.equal(isSmoothAnchor(result.toJSON(), 1), true);
    });

    it('閉じたパスの最後の区間（足した点は末尾）', () => {
        const a = { x: 100, y: 0 };
        const b = { x: 0, y: 0 };
        const path = new Path([b, { x: 50, y: -50 }, a], true, '#000000', 2, '#00ff00', [
            SEGMENT_KIND_LINE,
            SEGMENT_KIND_LINE,
            { kind: SEGMENT_KIND_BEZIER, control1: { x: 80, y: 60 }, control2: { x: 20, y: 60 } },
        ]);
        const mid = cubicBezierPoint(a, { x: 80, y: 60 }, { x: 20, y: 60 }, b, 0.5);
        const plan = planVertexInsertion(path, mid, TOL);
        assert.equal(plan.insertedIndex, 3);
        assert.equal(plan.shape.points.length, 4);
        assert.deepEqual(kindsOf(plan.shape), ['line', 'line', 'bezier', 'bezier']);
        assert.ok(dist(plan.shape.points[3], mid) < 1e-6);
        assert.equal(plan.shape.closed, true);
    });
});

describe('planVertexInsertion: ヒゲと点の種類', () => {
    // 点1（100, 0）は区間0の入る側のヒゲ（-20, -40）と区間1の出る側のヒゲ（20, 40）が反対向きの一直線＝なめらか
    const points = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 200, y: 0 }];
    const segments = [
        { kind: SEGMENT_KIND_BEZIER, control1: { x: 20, y: -40 }, control2: { x: 80, y: -40 } },
        { kind: SEGMENT_KIND_BEZIER, control1: { x: 120, y: 40 }, control2: { x: 180, y: 40 } },
    ];

    it('曲線の区間に足した点はなめらかで、前後の点の種類と反対側のヒゲは変わらない', () => {
        const path = new Path(points, false, '#000000', 2, null, segments);
        assert.equal(isSmoothAnchor(path.toJSON(), 1), true);
        const target = cubicBezierPoint(points[1], segments[1].control1, segments[1].control2, points[2], 0.5);
        const plan = planVertexInsertion(path, target, TOL);
        assert.equal(plan.insertedIndex, 2);
        const data = plan.shape.toJSON();
        assert.equal(isSmoothAnchor(data, 2), true);
        assert.equal(isSmoothAnchor(data, 1), true);
        assert.deepEqual(data.segments[0], segments[0]);
        assert.deepEqual(data.segments[1].control1.x, 100 + (segments[1].control1.x - 100) * 0.5);
        assert.ok(dist(data.points[2], target) < 1e-6);
    });

    it('角の点をはさむ曲線の区間に足しても角の点は角のまま', () => {
        const cornerSegments = [segments[0], { kind: SEGMENT_KIND_BEZIER, control1: { x: 120, y: -40 }, control2: { x: 180, y: 40 } }];
        const path = new Path(points, false, '#000000', 2, null, cornerSegments);
        assert.equal(isSmoothAnchor(path.toJSON(), 1), false);
        const target = cubicBezierPoint(points[1], cornerSegments[1].control1, cornerSegments[1].control2, points[2], 0.5);
        const data = planVertexInsertion(path, target, TOL).shape.toJSON();
        assert.equal(isSmoothAnchor(data, 1), false);
        assert.equal(isSmoothAnchor(data, 2), true);
    });

    it('閉じたパスの曲線の区間に足した点はなめらか・足した点の区間は曲線2つで`corners`を出さない', () => {
        const square = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];
        const path = new Path(square, true, '#000000', 2, null, [
            SEGMENT_KIND_LINE,
            SEGMENT_KIND_LINE,
            SEGMENT_KIND_LINE,
            { kind: SEGMENT_KIND_BEZIER, control1: { x: -30, y: 70 }, control2: { x: -30, y: 30 } },
        ]);
        const target = cubicBezierPoint(square[3], { x: -30, y: 70 }, { x: -30, y: 30 }, square[0], 0.5);
        const plan = planVertexInsertion(path, target, TOL);
        assert.equal(plan.insertedIndex, 4);
        const data = plan.shape.toJSON();
        assert.deepEqual(kindsOf(plan.shape), ['line', 'line', 'line', 'bezier', 'bezier']);
        assert.equal(isSmoothAnchor(data, 4), true);
        assert.equal('corners' in data, false);
    });
});

describe('planVertexInsertion: 直線・矩形', () => {
    it('直線は点3つの開いたパス（line×2）になる', () => {
        const line = new Line(0, 0, 100, 0, '#010203', 5, '#0a0b0c');
        const plan = planVertexInsertion(line, { x: 40, y: 2 }, TOL);
        assert.equal(plan.insertedIndex, 1);
        assert.equal(plan.shape.type, 'path');
        assert.deepEqual(plan.shape.points, [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 100, y: 0 }]);
        assert.deepEqual(kindsOf(plan.shape), ['line', 'line']);
        assert.equal(plan.shape.closed, false);
        assert.equal(plan.shape.strokeColor, '#010203');
        assert.equal(plan.shape.strokeWidth, 5);
        assert.equal(plan.shape.fillColor, '#0a0b0c');
        assert.equal(plan.shape.id, null);
    });

    it('矩形は点5つの閉じたパス（line×5）。辺0に足した点は番号1', () => {
        const rect = new Rect(0, 0, 100, 50, '#000000', 2, '#abcdef');
        const plan = planVertexInsertion(rect, { x: 30, y: -1 }, TOL);
        assert.equal(plan.insertedIndex, 1);
        assert.equal(plan.shape.points.length, 5);
        assert.deepEqual(plan.shape.points[1], { x: 30, y: 0 });
        assert.equal(plan.shape.closed, true);
        assert.deepEqual(kindsOf(plan.shape), Array(5).fill('line'));
        assert.equal(plan.shape.fillColor, '#abcdef');
    });

    it('矩形の左辺（bottomLeft→topLeft）に足すと末尾', () => {
        const rect = new Rect(0, 0, 100, 50);
        const plan = planVertexInsertion(rect, { x: 1, y: 20 }, TOL);
        assert.equal(plan.insertedIndex, 4);
        assert.deepEqual(plan.shape.points[4], { x: 0, y: 20 });
    });

    it('回した矩形（斜めの辺）にも足せる', () => {
        const rect = new Rect(0, 0, 100, 50);
        const data = rect.toJSON();
        const rotated = Rect.fromJSON({
            ...data,
            points: [{ x: 50, y: 0 }, { x: 100, y: 50 }, { x: 50, y: 100 }, { x: 0, y: 50 }],
        });
        const plan = planVertexInsertion(rotated, { x: 75, y: 25 }, TOL);
        assert.equal(plan.insertedIndex, 1);
        assert.equal(plan.shape.points.length, 5);
        assert.ok(dist(plan.shape.points[1], { x: 75, y: 25 }) < 1e-9);
    });

});

describe('planVertexInsertion: 足さない場合・引数を書き換えない', () => {
    it('円・弧はnull（toJSONも呼ばない）', () => {
        const ellipse = new Ellipse(0, 0, 100, 100);
        let called = false;
        ellipse.toJSON = () => { called = true; return {}; };
        assert.equal(planVertexInsertion(ellipse, { x: 50, y: 0 }, 100), null);
        assert.equal(called, false);
    });

    it('許容幅の外はnull', () => {
        const line = new Line(0, 0, 100, 0);
        assert.equal(planVertexInsertion(line, { x: 50, y: 10 }, TOL), null);
    });

    it('頂点の上・開いた線の端の外側（tが0か1）はnull', () => {
        const line = new Line(0, 0, 100, 0);
        assert.equal(planVertexInsertion(line, { x: 0, y: 0 }, TOL), null);
        assert.equal(planVertexInsertion(line, { x: 101, y: 0 }, TOL), null);
        assert.equal(planVertexInsertion(line, { x: -2, y: 0 }, TOL), null);
    });

    it('塗りの内側だけで輪郭から遠い位置はnull', () => {
        const rect = new Rect(0, 0, 100, 100, '#000000', 2, '#ff0000');
        assert.equal(planVertexInsertion(rect, { x: 50, y: 50 }, TOL), null);
    });

    it('引数の図形とtoJSON()の値を書き換えない', () => {
        const path = new Path(
            [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }],
            false, '#000000', 2, null,
            [{ kind: SEGMENT_KIND_BEZIER, control1: { x: 20, y: 30 }, control2: { x: 80, y: 30 } }, SEGMENT_KIND_LINE],
        );
        const snapshot = JSON.stringify(path.toJSON());
        const plan = planVertexInsertion(path, { x: 50, y: 22 }, 30);
        assert.notEqual(plan, null);
        assert.equal(JSON.stringify(path.toJSON()), snapshot);
        assert.notEqual(plan.shape, path);
        assert.notEqual(plan.shape.points[0], path.points[0]);
    });
});

describe('planVertexInsertion: 線の位置', () => {
    const SQUARE = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];

    it('矩形（内側）に点を足した閉じたパスは内側', () => {
        const rect = new Rect(0, 0, 100, 100, '#112233', 3, '#445566', 'inside');
        rect.id = 'r';
        const plan = planVertexInsertion(rect, { x: 50, y: 1 }, TOL);
        assert.equal(plan.shape.strokePosition, 'inside');
    });

    it('閉じたパス（外側）に点を足した結果は外側', () => {
        const path = new Path(SQUARE, true, '#112233', 3, '#445566', SEGMENT_KIND_LINE, 'outside');
        path.id = 'p';
        const plan = planVertexInsertion(path, { x: 50, y: 1 }, TOL);
        assert.equal(plan.shape.strokePosition, 'outside');
    });

    it('開いたパスに足した結果の線の位置は null', () => {
        const path = new Path(SQUARE, false, '#112233', 3, '#445566', SEGMENT_KIND_LINE);
        path.id = 'p';
        const plan = planVertexInsertion(path, { x: 50, y: 1 }, TOL);
        assert.equal(plan.shape.strokePosition, null);
    });
});

describe('locateVertexInsertion', () => {
    /**
     * ベクトルの長さを返す。
     * @param {{x: number, y: number}} v - ベクトル
     * @returns {number} 長さ
     */
    function len(v) {
        return Math.hypot(v.x, v.y);
    }

    it('pointはplanVertexInsertionの足した点と同じ（直線の区間・曲線の区間）', () => {
        const path = new Path(
            [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }],
            false, '#000000', 2, null,
            [{ kind: SEGMENT_KIND_BEZIER, control1: { x: 20, y: 40 }, control2: { x: 80, y: 40 } }, SEGMENT_KIND_LINE],
        );
        for (const target of [{ x: 50, y: 31 }, { x: 101, y: 60 }]) {
            const plan = planVertexInsertion(path, target, TOL);
            const located = locateVertexInsertion(path, target, TOL);
            assert.ok(plan !== null && located !== null);
            assert.deepEqual(located.point, plan.shape.points[plan.insertedIndex]);
        }
    });

    it('直線の区間のtangentはa→bの向きで長さ1', () => {
        const path = new Path(
            [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }],
            false, '#000000', 2, null, [SEGMENT_KIND_LINE, SEGMENT_KIND_LINE],
        );
        const first = locateVertexInsertion(path, { x: 40, y: 1 }, TOL);
        assert.deepEqual(first.point, { x: 40, y: 0 });
        assert.ok(Math.abs(first.tangent.x - 1) < 1e-12 && Math.abs(first.tangent.y) < 1e-12);
        const second = locateVertexInsertion(path, { x: 101, y: 50 }, TOL);
        assert.ok(Math.abs(second.tangent.x) < 1e-12 && Math.abs(second.tangent.y - 1) < 1e-12);
        const diagonal = locateVertexInsertion(new Line(0, 0, 30, 40), { x: 15, y: 20 }, TOL);
        assert.ok(Math.abs(diagonal.tangent.x - 0.6) < 1e-12 && Math.abs(diagonal.tangent.y - 0.8) < 1e-12);
    });

    it('四角の辺・直線の図形にも使える', () => {
        const rect = locateVertexInsertion(new Rect(0, 0, 100, 50), { x: 30, y: -1 }, TOL);
        assert.deepEqual(rect.point, { x: 30, y: 0 });
        assert.ok(Math.abs(len(rect.tangent) - 1) < 1e-12);
        const line = locateVertexInsertion(new Line(0, 0, 100, 0), { x: 40, y: 2 }, TOL);
        assert.deepEqual(line.point, { x: 40, y: 0 });
        assert.deepEqual(line.tangent, { x: 1, y: 0 });
    });

    it('曲線の区間のtangentは長さ1で、分割の引っ張る点の向き', () => {
        const a = { x: 0, y: 0 };
        const b = { x: 100, y: 0 };
        const control1 = { x: 20, y: 80 };
        const control2 = { x: 80, y: 80 };
        const path = new Path([a, b], false, '#000000', 2, null, [{ kind: SEGMENT_KIND_BEZIER, control1, control2 }]);
        const mid = cubicBezierPoint(a, control1, control2, b, 0.5);
        const located = locateVertexInsertion(path, mid, TOL);
        assert.ok(Math.abs(len(located.tangent) - 1) < 1e-12);
        // 左右対称の曲線の真ん中の接線は水平
        assert.ok(Math.abs(located.tangent.x - 1) < 1e-6);
        assert.ok(Math.abs(located.tangent.y) < 1e-6);
        // 結果の点のこちら側と向こう側の引っ張る点は、tangentと平行
        const plan = planVertexInsertion(path, mid, TOL);
        const out = plan.shape.segments[1].control1;
        const point = plan.shape.points[1];
        const dx = out.x - point.x;
        const dy = out.y - point.y;
        assert.ok(Math.abs(dx * located.tangent.y - dy * located.tangent.x) < 1e-6);
        assert.ok(dx * located.tangent.x + dy * located.tangent.y > 0);
    });

    it('曲線の区間で分けた点の引っ張る点が重なるときはb-aの向きになる', () => {
        // 両方の引っ張る点が両端の点と同じ位置（長さ0のヒゲ）の曲線は、分割の接線が決まらない場合がある
        const path = new Path(
            [{ x: 0, y: 0 }, { x: 100, y: 0 }], false, '#000000', 2, null,
            [{ kind: SEGMENT_KIND_BEZIER, control1: { x: 0, y: 0 }, control2: { x: 100, y: 0 } }],
        );
        const located = locateVertexInsertion(path, { x: 50, y: 1 }, TOL);
        assert.ok(located !== null);
        assert.ok(Math.abs(len(located.tangent) - 1) < 1e-12);
        assert.ok(Math.abs(located.tangent.x - 1) < 1e-9);
    });

    it('円・弧・許容幅の外・区間の端はnull', () => {
        assert.equal(locateVertexInsertion(new Ellipse(0, 0, 100, 100), { x: 50, y: 0 }, 100), null);
        const line = new Line(0, 0, 100, 0);
        assert.equal(locateVertexInsertion(line, { x: 50, y: 10 }, TOL), null);
        assert.equal(locateVertexInsertion(line, { x: 0, y: 0 }, TOL), null);
        assert.equal(locateVertexInsertion(line, { x: 101, y: 0 }, TOL), null);
    });

    it('引数を書き換えず、結果は図形と何も共有しない', () => {
        const path = new Path(
            [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }],
            false, '#000000', 2, null,
            [{ kind: SEGMENT_KIND_BEZIER, control1: { x: 20, y: 30 }, control2: { x: 80, y: 30 } }, SEGMENT_KIND_LINE],
        );
        const snapshot = JSON.stringify(path.toJSON());
        const target = { x: 50, y: 22 };
        const located = locateVertexInsertion(path, target, 30);
        assert.notEqual(located, null);
        assert.equal(JSON.stringify(path.toJSON()), snapshot);
        assert.deepEqual(target, { x: 50, y: 22 });
        located.point.x = 999;
        located.tangent.x = 999;
        assert.equal(JSON.stringify(path.toJSON()), snapshot);
    });
});

describe('planVertexInsertion: 線の端・角', () => {
    const SQUARE = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];
    const CJ = { strokeCap: 'round', strokeJoin: 'bevel' };

    /**
     * 結果の端・角が元の値（round・bevel）であることを確かめる。
     * @param {Object} plan - 点を足した計画
     * @returns {void}
     */
    function assertCapJoin(plan) {
        assert.ok(plan !== null);
        assert.equal(plan.shape.strokeCap, 'round');
        assert.equal(plan.shape.strokeJoin, 'bevel');
    }

    it('直線に足した結果は元の端・角', () => {
        const line = new Line(0, 0, 100, 0, '#010203', 5, '#0a0b0c', CJ);
        line.id = 'l';
        assertCapJoin(planVertexInsertion(line, { x: 50, y: 1 }, TOL));
    });

    it('矩形に足した結果は元の端・角', () => {
        const rect = new Rect(0, 0, 100, 100, '#112233', 3, '#445566', undefined, CJ);
        rect.id = 'r';
        assertCapJoin(planVertexInsertion(rect, { x: 50, y: 1 }, TOL));
    });

    it('開いたパス・閉じたパスに足した結果は元の端・角', () => {
        for (const closed of [false, true]) {
            const path = new Path(SQUARE, closed, '#112233', 3, '#445566', SEGMENT_KIND_LINE, undefined, CJ);
            path.id = 'p';
            assertCapJoin(planVertexInsertion(path, { x: 50, y: 1 }, TOL));
        }
    });

    it('初期値の元に足した結果は初期値のまま', () => {
        const path = new Path(SQUARE, true, '#112233', 3, '#445566', SEGMENT_KIND_LINE);
        path.id = 'p';
        const plan = planVertexInsertion(path, { x: 50, y: 1 }, TOL);
        assert.equal(plan.shape.strokeCap, 'butt');
        assert.equal(plan.shape.strokeJoin, 'miter');
    });
});
