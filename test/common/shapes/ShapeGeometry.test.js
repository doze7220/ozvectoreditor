/**
 * 責務: 共通モジュールShapeGeometryのうち多角形の内側の判定（isPointInPolygonNonzero）・3次ベジェの点・点へのアフィン変換（applyAffineTransformToPoint）を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { applyAffineTransformToPoint, isPointInPolygonNonzero, cubicBezierPoint } from '../../../js/common/shapes/ShapeGeometry.js';

/**
 * 頂点の座標の組から点の配列を作る。
 * @param {Array<[number, number]>} pairs - [x, y]の配列
 * @returns {Array<{x: number, y: number}>} 頂点の配列
 */
function pts(pairs) {
    return pairs.map(([x, y]) => ({ x, y }));
}

const SQUARE = pts([[0, 0], [100, 0], [100, 100], [0, 100]]);
const TRIANGLE = pts([[0, 0], [100, 0], [50, 100]]);
const ARROW = pts([[20, 0], [-10, -10], [-4, 0], [-10, 10]]);

/**
 * 正五角形の頂点を1つおきに結んだ五芒星（外周半径100・中心原点）。
 * @returns {Array<{x: number, y: number}>} 五芒星の頂点
 */
function makeStar() {
    const result = [];
    for (let i = 0; i < 5; i++) {
        const angle = -Math.PI / 2 + (i * 2 * 2 * Math.PI) / 5;
        result.push({ x: 100 * Math.cos(angle), y: 100 * Math.sin(angle) });
    }
    return result;
}

describe('isPointInPolygonNonzero', () => {
    it('凸（正方形）の内側は真・外側は偽', () => {
        assert.equal(isPointInPolygonNonzero(50, 50, SQUARE), true);
        assert.equal(isPointInPolygonNonzero(150, 50, SQUARE), false);
        assert.equal(isPointInPolygonNonzero(-1, 50, SQUARE), false);
        assert.equal(isPointInPolygonNonzero(50, 101, SQUARE), false);
    });

    it('凸（三角形）の内側は真・外側は偽', () => {
        assert.equal(isPointInPolygonNonzero(50, 30, TRIANGLE), true);
        assert.equal(isPointInPolygonNonzero(5, 80, TRIANGLE), false);
        assert.equal(isPointInPolygonNonzero(50, 120, TRIANGLE), false);
    });

    it('凹（矢じり形）の本体は真・くぼみは偽', () => {
        assert.equal(isPointInPolygonNonzero(0, 0, ARROW), true);
        assert.equal(isPointInPolygonNonzero(-7, 0, ARROW), false);
        assert.equal(isPointInPolygonNonzero(-5, 5, ARROW), true);
        assert.equal(isPointInPolygonNonzero(30, 0, ARROW), false);
    });

    it('境界上（辺の上・頂点の上・閉じる辺の上）は偽', () => {
        assert.equal(isPointInPolygonNonzero(50, 0, SQUARE), false);
        assert.equal(isPointInPolygonNonzero(100, 50, SQUARE), false);
        assert.equal(isPointInPolygonNonzero(0, 50, SQUARE), false);
        assert.equal(isPointInPolygonNonzero(0, 0, SQUARE), false);
        assert.equal(isPointInPolygonNonzero(100, 100, SQUARE), false);
        assert.equal(isPointInPolygonNonzero(25, 50, TRIANGLE), false);
    });

    it('五芒星の中心（巻き数2）と先端の三角形の内側は真', () => {
        const star = makeStar();
        assert.equal(isPointInPolygonNonzero(0, 0, star), true);
        // 先端（上: (0,-100)）付近の三角形の内側
        assert.equal(isPointInPolygonNonzero(0, -85, star), true);
        // 先端の外側
        assert.equal(isPointInPolygonNonzero(0, -105, star), false);
    });

    it('巻き数0の穴は偽・外側の帯は真', () => {
        // 外側（0,0)-(100,0)-(100,100)-(0,100)を時計回り、橋(0,100)->(25,75)、内側を逆回り、橋で戻る
        const donut = pts([
            [0, 0], [100, 0], [100, 100], [0, 100],
            [25, 75], [75, 75], [75, 25], [25, 25], [25, 75],
            [0, 100],
        ]);
        // 最後の[0,100]は閉じる辺(0,100)->(0,0)の前の頂点。穴の中心は偽
        assert.equal(isPointInPolygonNonzero(50, 50, donut), false);
        // 外側の帯は真
        assert.equal(isPointInPolygonNonzero(10, 50, donut), true);
        assert.equal(isPointInPolygonNonzero(50, 10, donut), true);
        assert.equal(isPointInPolygonNonzero(90, 90, donut), true);
    });

    it('頂点0・1・2個は偽', () => {
        assert.equal(isPointInPolygonNonzero(0, 0, []), false);
        assert.equal(isPointInPolygonNonzero(0, 0, pts([[0, 0]])), false);
        assert.equal(isPointInPolygonNonzero(5, 0, pts([[0, 0], [10, 0]])), false);
        assert.equal(isPointInPolygonNonzero(5, 5, pts([[0, 0], [10, 0]])), false);
    });

    it('面積0（一直線上・すべて同じ点）は辺の上も外も偽で例外を投げない', () => {
        const line = pts([[0, 0], [50, 0], [100, 0]]);
        assert.equal(isPointInPolygonNonzero(25, 0, line), false);
        assert.equal(isPointInPolygonNonzero(25, 1, line), false);
        assert.equal(isPointInPolygonNonzero(150, 0, line), false);
        const same = pts([[5, 5], [5, 5], [5, 5]]);
        assert.equal(isPointInPolygonNonzero(5, 5, same), false);
        assert.equal(isPointInPolygonNonzero(6, 5, same), false);
        const zeroEdge = pts([[0, 0], [0, 0], [100, 0]]);
        assert.doesNotThrow(() => isPointInPolygonNonzero(50, 10, zeroEdge));
        assert.equal(isPointInPolygonNonzero(50, 10, zeroEdge), false);
    });

    it('頂点の向き（時計回り・反時計回り）によらず同じ結果', () => {
        const reversedSquare = [...SQUARE].reverse();
        const reversedArrow = [...ARROW].reverse();
        const probes = [[50, 50], [150, 50], [50, 0], [0, 0], [-7, 0], [-5, 5]];
        for (const [x, y] of probes) {
            assert.equal(
                isPointInPolygonNonzero(x, y, reversedSquare),
                isPointInPolygonNonzero(x, y, SQUARE),
            );
            assert.equal(
                isPointInPolygonNonzero(x, y, reversedArrow),
                isPointInPolygonNonzero(x, y, ARROW),
            );
        }
    });

    it('引数の配列・頂点を書き換えない', () => {
        const input = pts([[0, 0], [100, 0], [100, 100], [0, 100]]);
        const snapshot = JSON.stringify(input);
        isPointInPolygonNonzero(50, 50, input);
        isPointInPolygonNonzero(0, 0, input);
        assert.equal(JSON.stringify(input), snapshot);
        assert.equal(input.length, 4);
    });
});

/**
 * 2つの点が許容誤差内で一致することを検証する。
 * @param {{x: number, y: number}} actual - 実際の点
 * @param {{x: number, y: number}} expected - 期待する点
 */
function assertPointClose(actual, expected) {
    assert.ok(Math.abs(actual.x - expected.x) < 1e-9, `x: ${actual.x} != ${expected.x}`);
    assert.ok(Math.abs(actual.y - expected.y) < 1e-9, `y: ${actual.y} != ${expected.y}`);
}

describe('cubicBezierPoint', () => {
    const p0 = { x: 0, y: 0 };
    const p1 = { x: 0, y: 10 };
    const p2 = { x: 10, y: 10 };
    const p3 = { x: 10, y: 0 };

    it('t=0で始点、t=1で終点になる', () => {
        assert.deepEqual(cubicBezierPoint(p0, p1, p2, p3, 0), { x: 0, y: 0 });
        assert.deepEqual(cubicBezierPoint(p0, p1, p2, p3, 1), { x: 10, y: 0 });
    });

    it('t=0.5で式どおりの点になる', () => {
        assertPointClose(cubicBezierPoint(p0, p1, p2, p3, 0.5), { x: 5, y: 7.5 });
    });

    it('呼び出しごとに新しいオブジェクトを返し、引数を書き換えない', () => {
        const a = cubicBezierPoint(p0, p1, p2, p3, 0.3);
        const b = cubicBezierPoint(p0, p1, p2, p3, 0.3);
        assert.notEqual(a, b);
        assert.deepEqual(p1, { x: 0, y: 10 });
    });
});

describe('applyAffineTransformToPoint', () => {
    it('拡大・裏返し・平行移動を当てる（動かない点は固定）', () => {
        const t = { a: 2, b: 0, c: 0, d: -1, e: 10, f: 20 };
        assert.deepEqual(applyAffineTransformToPoint(t, { x: 3, y: 4 }), { x: 16, y: 16 });
        // 動かない点(5, 5)を固定した横2倍・縦裏返し
        const fixed = { a: 2, b: 0, c: 0, d: -1, e: 5 - 2 * 5, f: 5 + 5 };
        assert.deepEqual(applyAffineTransformToPoint(fixed, { x: 5, y: 5 }), { x: 5, y: 5 });
    });
    it('回転を含む一般の変換（90度）を当てる', () => {
        const t = { a: 0, b: 1, c: -1, d: 0, e: 0, f: 0 };
        assert.deepEqual(applyAffineTransformToPoint(t, { x: 1, y: 0 }), { x: 0, y: 1 });
        assert.deepEqual(applyAffineTransformToPoint(t, { x: 0, y: 1 }), { x: -1, y: 0 });
    });
    it('新しいオブジェクトを返し、引数を書き換えない', () => {
        const t = { a: 1, b: 0, c: 0, d: 1, e: 1, f: 1 };
        const p = { x: 2, y: 3 };
        const r = applyAffineTransformToPoint(t, p);
        assert.notEqual(r, p);
        assert.deepEqual(p, { x: 2, y: 3 });
        assert.deepEqual(t, { a: 1, b: 0, c: 0, d: 1, e: 1, f: 1 });
    });
});
