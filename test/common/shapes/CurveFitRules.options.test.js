/**
 * 責務: 当てはめの計算（CurveFitRules）の追加の指定（閉じた跡・つなぐ端）の結果を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fitCurveToTrace } from '../../../js/common/shapes/CurveFitRules.js';
import { isSmoothAnchor } from '../../../js/common/shapes/BezierHandle.js';

const LENGTHS = { tolerance: 2, minDistance: 0.5, cornerSpan: 10 };

/**
 * 結果から`isSmoothAnchor`へ渡すパスの形のデータを作る。
 * @param {{points: Array<object>, controls: Array<object>}} fitted - 当てはめの結果
 * @param {boolean} closed - 閉じたパスか
 * @returns {{points: Array<object>, closed: boolean, segments: Array<object>}} パスの形のデータ
 */
function toPathData(fitted, closed) {
    return {
        points: fitted.points,
        closed,
        segments: fitted.controls.map((c) => ({ kind: 'bezier', control1: c.control1, control2: c.control2 }))
    };
}

/**
 * 円周上の跡（最後の点は最初の点と同じ座標）。
 * @param {number} count - 分割数
 * @param {number} radius - 半径
 * @returns {Array<{x: number, y: number}>} 跡
 */
function circleTrace(count, radius) {
    const trace = [];
    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        trace.push({ x: 100 + radius * Math.cos(angle), y: 100 + radius * Math.sin(angle) });
    }
    trace.push({ x: trace[0].x, y: trace[0].y });
    return trace;
}

/**
 * 頂点を直線でつなぎ、辺を`step`刻みで点にした閉じた跡（最後は最初に戻る）。
 * @param {Array<{x: number, y: number}>} corners - 頂点
 * @param {number} step - 刻みの数
 * @returns {Array<{x: number, y: number}>} 跡
 */
function polygonTrace(corners, step) {
    const trace = [];
    for (let c = 0; c < corners.length; c++) {
        const from = corners[c];
        const to = corners[(c + 1) % corners.length];
        for (let i = 0; i < step; i++) {
            trace.push({ x: from.x + (to.x - from.x) * i / step, y: from.y + (to.y - from.y) * i / step });
        }
    }
    trace.push({ x: corners[0].x, y: corners[0].y });
    return trace;
}

/**
 * 右へ進む波の跡（開いた跡）。
 * @returns {Array<{x: number, y: number}>} 跡
 */
function openTrace() {
    const trace = [];
    for (let i = 0; i <= 40; i++) {
        trace.push({ x: i * 3, y: Math.sin(i / 8) * 10 });
    }
    return trace;
}

describe('CurveFitRules options: closed', () => {
    it('円に近い跡は閉じた結果で、点3つ以上・controlsと同数・閉じ目を含めすべてなめらか', () => {
        const fitted = fitCurveToTrace(circleTrace(60, 40), LENGTHS, { closed: true });
        assert.ok(fitted);
        assert.ok(fitted.points.length >= 3);
        assert.equal(fitted.controls.length, fitted.points.length);
        const data = toPathData(fitted, true);
        for (let i = 0; i < fitted.points.length; i++) {
            assert.equal(isSmoothAnchor(data, i), true, `点${i}がなめらか`);
        }
    });

    it('角から描き始めた三角形の跡は閉じ目が角になる', () => {
        const trace = polygonTrace([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 80 }], 20);
        const fitted = fitCurveToTrace(trace, LENGTHS, { closed: true });
        assert.ok(fitted);
        assert.ok(fitted.points.length >= 3);
        assert.deepEqual(fitted.points[0], { x: 0, y: 0 });
        assert.equal(isSmoothAnchor(toPathData(fitted, true), 0), false);
    });

    it('短い閉じた跡（点4つ）でも点3つ以上になる', () => {
        const trace = [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 10, y: 15 }, { x: 0, y: 0 }];
        const fitted = fitCurveToTrace(trace, LENGTHS, { closed: true });
        assert.ok(fitted);
        assert.ok(fitted.points.length >= 3);
        assert.equal(fitted.controls.length, fitted.points.length);
    });

    it('点が足りない閉じた跡はnull', () => {
        assert.equal(fitCurveToTrace([{ x: 0, y: 0 }, { x: 10, y: 0 }], LENGTHS, { closed: true }), null);
        assert.equal(fitCurveToTrace([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 0 }], LENGTHS, { closed: true }), null);
    });
});

describe('CurveFitRules options: join ends', () => {
    it('endを渡すと、間引きで落ちる距離でも終点が跡の最後の点になる', () => {
        const trace = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 20, y: 0 }, { x: 20.1, y: 0 }];
        const plain = fitCurveToTrace(trace, LENGTHS);
        assert.deepEqual(plain.points[plain.points.length - 1], { x: 20, y: 0 });
        const joined = fitCurveToTrace(trace, LENGTHS, { end: { tangent: null } });
        assert.deepEqual(joined.points[joined.points.length - 1], { x: 20.1, y: 0 });
        assert.deepEqual(joined.points[0], { x: 0, y: 0 });
    });

    it('start.tangentが跡の向きに近いと使い、90度ずれると自分の接線を使う', () => {
        const trace = openTrace();
        const plain = fitCurveToTrace(trace, LENGTHS);
        const ownX = plain.controls[0].control1.x - plain.points[0].x;
        const ownY = plain.controls[0].control1.y - plain.points[0].y;
        const ownLength = Math.hypot(ownX, ownY);
        const angle = Math.atan2(ownY, ownX) + (20 * Math.PI) / 180;
        const near = fitCurveToTrace(trace, LENGTHS, { start: { tangent: { x: 5 * Math.cos(angle), y: 5 * Math.sin(angle) } } });
        const nearX = near.controls[0].control1.x - near.points[0].x;
        const nearY = near.controls[0].control1.y - near.points[0].y;
        assert.ok(Math.abs(nearX / Math.hypot(nearX, nearY) - Math.cos(angle)) < 1e-9);
        assert.ok(Math.abs(nearY / Math.hypot(nearX, nearY) - Math.sin(angle)) < 1e-9);
        assert.ok(ownLength > 0);

        const farAngle = Math.atan2(ownY, ownX) + Math.PI / 2;
        const far = fitCurveToTrace(trace, LENGTHS, { start: { tangent: { x: Math.cos(farAngle), y: Math.sin(farAngle) } } });
        assert.deepEqual(far, plain);
    });

    it('end.tangentが近いと終点のヒゲがその向きになる', () => {
        const trace = openTrace();
        const plain = fitCurveToTrace(trace, LENGTHS);
        const last = plain.points.length - 1;
        const ownX = plain.controls[last - 1].control2.x - plain.points[last].x;
        const ownY = plain.controls[last - 1].control2.y - plain.points[last].y;
        const angle = Math.atan2(ownY, ownX) - (15 * Math.PI) / 180;
        const joined = fitCurveToTrace(trace, LENGTHS, { end: { tangent: { x: Math.cos(angle), y: Math.sin(angle) } } });
        const jl = joined.points.length - 1;
        const x = joined.controls[jl - 1].control2.x - joined.points[jl].x;
        const y = joined.controls[jl - 1].control2.y - joined.points[jl].y;
        assert.ok(Math.abs(x / Math.hypot(x, y) - Math.cos(angle)) < 1e-9);
        assert.ok(Math.abs(y / Math.hypot(x, y) - Math.sin(angle)) < 1e-9);
    });

    it('長さ0・有限でない・nullのtangentは候補なし（自分の接線）', () => {
        const trace = openTrace();
        const plain = fitCurveToTrace(trace, LENGTHS);
        for (const tangent of [null, { x: 0, y: 0 }, { x: NaN, y: 1 }]) {
            assert.deepEqual(fitCurveToTrace(trace, LENGTHS, { start: { tangent } }), plain);
        }
    });
});

describe('CurveFitRules options: 共通', () => {
    it('optionsを省いた・{}・つなぐ端なしの結果は同じ', () => {
        const trace = openTrace();
        const plain = fitCurveToTrace(trace, LENGTHS);
        assert.deepEqual(fitCurveToTrace(trace, LENGTHS, {}), plain);
        assert.deepEqual(fitCurveToTrace(trace, LENGTHS, { closed: false, start: null, end: null }), plain);
    });

    it('引数を書き換えない', () => {
        const trace = circleTrace(30, 40);
        const lengths = { ...LENGTHS };
        const options = { closed: true };
        const traceCopy = JSON.parse(JSON.stringify(trace));
        fitCurveToTrace(trace, lengths, options);
        assert.deepEqual(trace, traceCopy);
        assert.deepEqual(lengths, LENGTHS);
        assert.deepEqual(options, { closed: true });
        const open = openTrace();
        const openCopy = JSON.parse(JSON.stringify(open));
        fitCurveToTrace(open, lengths, { end: { tangent: { x: 1, y: 0 } } });
        assert.deepEqual(open, openCopy);
    });
});
