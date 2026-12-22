/**
 * 責務: 楕円の4分の1の式（EllipseBezier）の頂点・引っ張る点が、円・弧の輪郭の上にあること（頂点・区間の中点・接線の向き・ずれ）を、
 * 回転・反転・縦横別に伸ばした円・弧を含めて公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { arcBezierChain, circleBezierChain } from '../../../js/common/shapes/EllipseBezier.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { cubicBezierPoint } from '../../../js/common/shapes/ShapeGeometry.js';

const CLOSE = 1e-9;
const DEVIATION = 3e-4;

/**
 * 円・弧の点の並びの`[0]`中心・`[1]`・`[2]`から、中心・u・wを読む。
 * @param {Array<{x: number, y: number}>} points 円・弧の`points`
 * @returns {{c: {x: number, y: number}, u: {x: number, y: number}, w: {x: number, y: number}}}
 */
function frameOf(points) {
    const c = points[0];
    return {
        c,
        u: { x: points[1].x - c.x, y: points[1].y - c.y },
        w: { x: points[2].x - c.x, y: points[2].y - c.y }
    };
}

/**
 * 輪郭の上の点`P(t) = 中心 + u·cos t − w·sin t`を返す。
 * @param {Array<{x: number, y: number}>} points 円・弧の`points`
 * @param {number} t 角度
 * @returns {{x: number, y: number}}
 */
function outlineAt(points, t) {
    const { c, u, w } = frameOf(points);
    return {
        x: c.x + u.x * Math.cos(t) - w.x * Math.sin(t),
        y: c.y + u.y * Math.cos(t) - w.y * Math.sin(t)
    };
}

/**
 * 点`B`の輪郭からのずれを測る（`B − 中心 = a·u − b·w`を2×2で解き、`√(a² + b²)`。輪郭の上なら1）。
 * @param {Array<{x: number, y: number}>} points 円・弧の`points`
 * @param {{x: number, y: number}} b 測る点
 * @returns {number} 輪郭の上なら1
 */
function radialRatio(points, b) {
    const { c, u, w } = frameOf(points);
    const dx = b.x - c.x;
    const dy = b.y - c.y;
    const det = u.x * -w.y - -w.x * u.y;
    const a = (dx * -w.y - -w.x * dy) / det;
    const bb = (u.x * dy - u.y * dx) / det;
    return Math.hypot(a, bb);
}

/**
 * 角度の始まりの頂点の並びと区間から、区間`i`の曲線の4点を取り出す。
 * @param {{points: Array<Object>, controls: Array<Object>}} chain 結果
 * @param {number} i 区間の番号
 * @returns {Array<{x: number, y: number}>} p0・c1・c2・p3
 */
function segmentOf(chain, i) {
    const p0 = chain.points[i];
    const p3 = chain.points[(i + 1) % chain.points.length];
    return [p0, chain.controls[i].control1, chain.controls[i].control2, p3];
}

/**
 * 検証に使う円・弧の`points`の例（そのまま・回転・左右反転・縦横別に伸ばした・回転して伸ばした）を返す。
 * @param {'circle'|'arc'} type 種別
 * @returns {Array<Array<{x: number, y: number}>>} `points`の並びの配列
 */
function samplePoints(type) {
    const base = new Ellipse(100, 200, 160, 230, type);
    const transforms = [
        { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 },
        { a: Math.cos(0.7), b: Math.sin(0.7), c: -Math.sin(0.7), d: Math.cos(0.7), e: 5, f: -3 },
        { a: -1, b: 0, c: 0, d: 1, e: 300, f: 0 },
        { a: 2.5, b: 0, c: 0, d: 0.5, e: 0, f: 0 },
        { a: 1.5, b: 1.2, c: -0.4, d: 0.8, e: 10, f: 20 }
    ];
    return transforms.map((transform) => base.createTransformed(transform).toJSON().points);
}

describe('EllipseBezier.arcBezierChain', () => {
    for (const points of samplePoints('arc')) {
        it('頂点が輪郭の上にあり、並びは始点・頂上・終点', () => {
            const chain = arcBezierChain(points);
            assert.equal(chain.points.length, 3);
            assert.equal(chain.controls.length, 2);
            [Math.PI, 1.5 * Math.PI, 2 * Math.PI].forEach((t, i) => {
                const expected = outlineAt(points, t);
                assert.ok(Math.abs(chain.points[i].x - expected.x) < CLOSE);
                assert.ok(Math.abs(chain.points[i].y - expected.y) < CLOSE);
            });
        });

        it('各区間の中点と曲線の上の点が輪郭の上にある', () => {
            const chain = arcBezierChain(points);
            for (let i = 0; i < 2; i++) {
                const [p0, c1, c2, p3] = segmentOf(chain, i);
                const mid = cubicBezierPoint(p0, c1, c2, p3, 0.5);
                assert.ok(Math.abs(radialRatio(points, mid) - 1) <= DEVIATION);
                for (let s = 0; s <= 10; s++) {
                    const b = cubicBezierPoint(p0, c1, c2, p3, s / 10);
                    assert.ok(Math.abs(radialRatio(points, b) - 1) <= DEVIATION);
                }
            }
        });

        it('引っ張る点の向きが輪郭の接線の向き', () => {
            const chain = arcBezierChain(points);
            const ts = [[Math.PI, 1.5 * Math.PI], [1.5 * Math.PI, 2 * Math.PI]];
            for (let i = 0; i < 2; i++) {
                const [p0, c1, c2, p3] = segmentOf(chain, i);
                const [t0, t1] = ts[i];
                const f = frameOf(points);
                const tangent = (t) => ({
                    x: -f.u.x * Math.sin(t) - f.w.x * Math.cos(t),
                    y: -f.u.y * Math.sin(t) - f.w.y * Math.cos(t)
                });
                const a = tangent(t0);
                const b = tangent(t1);
                const cross0 = (c1.x - p0.x) * a.y - (c1.y - p0.y) * a.x;
                const cross1 = (p3.x - c2.x) * b.y - (p3.y - c2.y) * b.x;
                const scale0 = Math.hypot(c1.x - p0.x, c1.y - p0.y) * Math.hypot(a.x, a.y);
                const scale1 = Math.hypot(p3.x - c2.x, p3.y - c2.y) * Math.hypot(b.x, b.y);
                assert.ok(Math.abs(cross0) <= 1e-9 * scale0);
                assert.ok(Math.abs(cross1) <= 1e-9 * scale1);
                assert.ok((c1.x - p0.x) * a.x + (c1.y - p0.y) * a.y > 0);
                assert.ok((p3.x - c2.x) * b.x + (p3.y - c2.y) * b.y > 0);
            }
        });
    }

    it('今の約束の位置では始点が左端・頂上が上端・終点が右端', () => {
        const points = new Ellipse(100, 200, 160, 230, 'arc').toJSON().points;
        const chain = arcBezierChain(points);
        assert.deepEqual(chain.points[0], { x: 40, y: 200 });
        assert.deepEqual(chain.points[1], { x: 100, y: 170 });
        assert.deepEqual(chain.points[2], { x: 160, y: 200 });
    });

    it('引数を書き換えず、points[3]・[4]を読まない', () => {
        const points = new Ellipse(0, 0, 50, 30, 'arc').toJSON().points;
        const before = JSON.parse(JSON.stringify(points));
        const expected = arcBezierChain(points);
        const changed = points.map((p) => ({ ...p }));
        changed[3] = { x: 999, y: -999 };
        changed[4] = { x: -5, y: 7 };
        assert.deepEqual(arcBezierChain(changed), expected);
        assert.deepEqual(points, before);
    });
});

describe('EllipseBezier.circleBezierChain', () => {
    for (const points of samplePoints('circle')) {
        it('頂点が輪郭の上にあり、並びは P(0)・P(π/2)・P(π)・P(3π/2)', () => {
            const chain = circleBezierChain(points);
            assert.equal(chain.points.length, 4);
            assert.equal(chain.controls.length, 4);
            [0, 0.5 * Math.PI, Math.PI, 1.5 * Math.PI].forEach((t, i) => {
                const expected = outlineAt(points, t);
                assert.ok(Math.abs(chain.points[i].x - expected.x) < CLOSE);
                assert.ok(Math.abs(chain.points[i].y - expected.y) < CLOSE);
            });
        });

        it('4つの区間（最後は P(3π/2)→P(0)）の中点と曲線の上の点が輪郭の上にある', () => {
            const chain = circleBezierChain(points);
            for (let i = 0; i < 4; i++) {
                const [p0, c1, c2, p3] = segmentOf(chain, i);
                assert.equal(p3, chain.points[(i + 1) % 4]);
                const mid = cubicBezierPoint(p0, c1, c2, p3, 0.5);
                assert.ok(Math.abs(radialRatio(points, mid) - 1) <= DEVIATION);
                for (let s = 0; s <= 10; s++) {
                    const b = cubicBezierPoint(p0, c1, c2, p3, s / 10);
                    assert.ok(Math.abs(radialRatio(points, b) - 1) <= DEVIATION);
                }
            }
        });

        it('引っ張る点の向きが輪郭の接線の向き', () => {
            const chain = circleBezierChain(points);
            const f = frameOf(points);
            const tangent = (t) => ({
                x: -f.u.x * Math.sin(t) - f.w.x * Math.cos(t),
                y: -f.u.y * Math.sin(t) - f.w.y * Math.cos(t)
            });
            for (let i = 0; i < 4; i++) {
                const [p0, c1, c2, p3] = segmentOf(chain, i);
                const a = tangent(i * 0.5 * Math.PI);
                const b = tangent((i + 1) * 0.5 * Math.PI);
                const cross0 = (c1.x - p0.x) * a.y - (c1.y - p0.y) * a.x;
                const cross1 = (p3.x - c2.x) * b.y - (p3.y - c2.y) * b.x;
                assert.ok(Math.abs(cross0) <= 1e-9 * Math.hypot(c1.x - p0.x, c1.y - p0.y) * Math.hypot(a.x, a.y));
                assert.ok(Math.abs(cross1) <= 1e-9 * Math.hypot(p3.x - c2.x, p3.y - c2.y) * Math.hypot(b.x, b.y));
                assert.ok((c1.x - p0.x) * a.x + (c1.y - p0.y) * a.y > 0);
                assert.ok((p3.x - c2.x) * b.x + (p3.y - c2.y) * b.y > 0);
            }
        });
    }

    it('円の終わりの2区間は同じ円の弧の区間と同じ値', () => {
        const circle = new Ellipse(100, 200, 160, 230, 'circle').toJSON().points;
        const arc = arcBezierChain(circle);
        const full = circleBezierChain(circle);
        assert.deepEqual(arc.points, [full.points[2], full.points[3], full.points[0]]);
        assert.deepEqual(arc.controls, [full.controls[2], full.controls[3]]);
    });

    it('引数を書き換えず、points[3]・[4]を読まない', () => {
        const points = new Ellipse(0, 0, 50, 30, 'circle').toJSON().points;
        const before = JSON.parse(JSON.stringify(points));
        const expected = circleBezierChain(points);
        const changed = points.map((p) => ({ ...p }));
        changed[3] = { x: 999, y: -999 };
        changed[4] = { x: -5, y: 7 };
        assert.deepEqual(circleBezierChain(changed), expected);
        assert.deepEqual(points, before);
    });
});
