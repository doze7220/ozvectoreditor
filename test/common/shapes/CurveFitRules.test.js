/**
 * 責務: 当てはめの計算（CurveFitRules）の角の見分け・なめらかな点・点の数・跡との距離・決定性・端の場合を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fitCurveToTrace } from '../../../js/common/shapes/CurveFitRules.js';
import { isSmoothAnchor } from '../../../js/common/shapes/BezierHandle.js';

const LENGTHS = { tolerance: 2, minDistance: 0.5, cornerSpan: 10 };

/**
 * 結果から`isSmoothAnchor`へ渡すパスの形のデータを作る。
 * @param {{points: Array<object>, controls: Array<object>}} fitted - 当てはめの結果
 * @returns {{points: Array<object>, closed: boolean, segments: Array<object>}} パスの形のデータ
 */
function toPathData(fitted) {
    return {
        points: fitted.points,
        closed: false,
        segments: fitted.controls.map((c) => ({ kind: 'bezier', control1: c.control1, control2: c.control2 }))
    };
}

/**
 * 点と線分の距離。
 * @param {{x: number, y: number}} p - 点
 * @param {{x: number, y: number}} s - 線分の始め
 * @param {{x: number, y: number}} e - 線分の終わり
 * @returns {number} 距離
 */
function distanceToSegment(p, s, e) {
    const dx = e.x - s.x;
    const dy = e.y - s.y;
    const lengthSquared = dx * dx + dy * dy;
    let t = lengthSquared === 0 ? 0 : ((p.x - s.x) * dx + (p.y - s.y) * dy) / lengthSquared;
    t = Math.min(1, Math.max(0, t));
    return Math.hypot(p.x - (s.x + dx * t), p.y - (s.y + dy * t));
}

/**
 * 結果の曲線を細かい折れ線にして、点との距離の最小を返す。
 * @param {{points: Array<object>, controls: Array<object>}} fitted - 当てはめの結果
 * @param {{x: number, y: number}} p - 点
 * @returns {number} 最小の距離
 */
function distanceToCurve(fitted, p) {
    let best = Infinity;
    const steps = 200;
    for (let k = 0; k < fitted.controls.length; k++) {
        const p0 = fitted.points[k];
        const p3 = fitted.points[k + 1];
        const { control1: p1, control2: p2 } = fitted.controls[k];
        let previous = p0;
        for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            const v = 1 - t;
            const current = {
                x: v * v * v * p0.x + 3 * v * v * t * p1.x + 3 * v * t * t * p2.x + t * t * t * p3.x,
                y: v * v * v * p0.y + 3 * v * v * t * p1.y + 3 * v * t * t * p2.y + t * t * t * p3.y
            };
            best = Math.min(best, distanceToSegment(p, previous, current));
            previous = current;
        }
    }
    return best;
}

/**
 * 「L」の字の跡（右へ100・下へ100。間隔5）。
 * @returns {Array<{x: number, y: number}>} 跡
 */
function makeLTrace() {
    const trace = [];
    for (let x = 0; x <= 100; x += 5) {
        trace.push({ x, y: 0 });
    }
    for (let y = 5; y <= 100; y += 5) {
        trace.push({ x: 100, y });
    }
    return trace;
}

/**
 * 円に近い開いた跡（半径100・0°から240°・3°刻み）。
 * @returns {Array<{x: number, y: number}>} 跡
 */
function makeArcTrace() {
    const trace = [];
    for (let deg = 0; deg <= 240; deg += 3) {
        const rad = deg * Math.PI / 180;
        trace.push({ x: 100 * Math.cos(rad), y: 100 * Math.sin(rad) });
    }
    return trace;
}

/**
 * ゆるやかな波に決まった式の小さな揺れを足した、数百の点の跡。
 * @returns {Array<{x: number, y: number}>} 跡
 */
function makeWaveTrace() {
    const trace = [];
    for (let i = 0; i <= 400; i++) {
        trace.push({ x: i, y: 40 * Math.sin(i / 40) + 0.4 * Math.sin(i * 1.7) });
    }
    return trace;
}

describe('fitCurveToTrace', () => {
    it('「L」の字は点3つで、真ん中が角の点になる', () => {
        const trace = makeLTrace();
        const fitted = fitCurveToTrace(trace, LENGTHS);
        assert.equal(fitted.points.length, 3);
        assert.deepEqual(fitted.points[0], { x: 0, y: 0 });
        assert.deepEqual(fitted.points[1], { x: 100, y: 0 });
        assert.deepEqual(fitted.points[2], { x: 100, y: 100 });
        assert.equal(fitted.controls.length, 2);
        assert.equal(isSmoothAnchor(toPathData(fitted), 1), false);
        for (const p of trace) {
            assert.ok(distanceToCurve(fitted, p) <= LENGTHS.tolerance * 1.01);
        }
    });

    it('円に近い開いた跡は、間の点がすべてなめらかになる', () => {
        const trace = makeArcTrace();
        const fitted = fitCurveToTrace(trace, LENGTHS);
        assert.ok(fitted.points.length >= 3);
        const data = toPathData(fitted);
        for (let i = 1; i < fitted.points.length - 1; i++) {
            assert.equal(isSmoothAnchor(data, i), true, `点${i}`);
        }
        for (const p of trace) {
            assert.ok(distanceToCurve(fitted, p) <= LENGTHS.tolerance * 1.01);
        }
    });

    it('数百の点の跡は、結果の点がずっと少なく、跡の各点が許容誤差に収まる', () => {
        const trace = makeWaveTrace();
        const fitted = fitCurveToTrace(trace, LENGTHS);
        assert.ok(fitted.points.length < trace.length / 10);
        assert.equal(fitted.controls.length, fitted.points.length - 1);
        for (const p of trace) {
            assert.ok(distanceToCurve(fitted, p) <= LENGTHS.tolerance * 1.01);
        }
    });

    it('同じ入力なら同じ結果で、引数を書き換えない', () => {
        const trace = makeWaveTrace();
        const copy = JSON.parse(JSON.stringify(trace));
        const first = fitCurveToTrace(trace, LENGTHS);
        const second = fitCurveToTrace(trace, LENGTHS);
        assert.deepEqual(first, second);
        assert.deepEqual(trace, copy);
        assert.notEqual(first.points[0], trace[0]);
    });

    it('許容誤差を大きくすると点が減る', () => {
        const trace = makeWaveTrace();
        const tight = fitCurveToTrace(trace, { tolerance: 0.5, minDistance: 0.5, cornerSpan: 10 });
        const loose = fitCurveToTrace(trace, { tolerance: 8, minDistance: 0.5, cornerSpan: 10 });
        assert.ok(loose.points.length < tight.points.length);
    });

    it('点が2つなら1区間になる', () => {
        const fitted = fitCurveToTrace([{ x: 0, y: 0 }, { x: 30, y: 0 }], LENGTHS);
        assert.equal(fitted.points.length, 2);
        assert.equal(fitted.controls.length, 1);
        assert.deepEqual(fitted.controls[0].control1, { x: 10, y: 0 });
        assert.deepEqual(fitted.controls[0].control2, { x: 20, y: 0 });
    });

    it('端の場合で例外を投げない（作れないときは null）', () => {
        assert.equal(fitCurveToTrace([], LENGTHS), null);
        assert.equal(fitCurveToTrace([{ x: 1, y: 1 }], LENGTHS), null);
        assert.equal(fitCurveToTrace([{ x: 1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 1 }], LENGTHS), null);
        assert.equal(fitCurveToTrace([{ x: 0, y: 0 }, { x: NaN, y: 1 }, { x: Infinity, y: 2 }], LENGTHS), null);
        assert.equal(fitCurveToTrace(null, LENGTHS), null);
        assert.equal(fitCurveToTrace([{ x: 0, y: 0 }, { x: 5, y: 5 }], null), null);
        const withDuplicates = fitCurveToTrace(
            [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 0 }, { x: 40, y: 5 }],
            LENGTHS
        );
        assert.ok(withDuplicates.points.length >= 2);
        const tooClose = fitCurveToTrace([{ x: 0, y: 0 }, { x: 0.1, y: 0 }, { x: 0.2, y: 0 }], LENGTHS);
        assert.equal(tooClose, null);
    });
});
