/**
 * 責務: 変換の規則（PathConvertRules）が、四角・円・弧・直線を同じ見た目のパスへ変えること（点の並び・区間・点の種類・輪郭とのずれ）を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isPathConvertibleShape, buildConvertedPath, planPathConversion } from '../../../js/vector/shapes/PathConvertRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Path } from '../../../js/common/shapes/Path.js';
import { isSmoothAnchor } from '../../../js/common/shapes/BezierHandle.js';
import { cubicBezierPoint } from '../../../js/common/shapes/ShapeGeometry.js';

const DEVIATION = 3e-4;

const ROTATE = { a: Math.cos(0.7), b: Math.sin(0.7), c: -Math.sin(0.7), d: Math.cos(0.7), e: 5, f: -3 };
const FLIP = { a: -1, b: 0, c: 0, d: 1, e: 300, f: 0 };
const STRETCH = { a: 2.5, b: 0, c: 0, d: 0.5, e: 0, f: 0 };

/**
 * 点`B`の輪郭からのずれを測る（`B − 中心 = a·u − b·w`を2×2で解き、`√(a² + b²)`。輪郭の上なら1）。
 * @param {Array<{x: number, y: number}>} points 円・弧の`points`
 * @param {{x: number, y: number}} b 測る点
 * @returns {number} 輪郭の上なら1
 */
function radialRatio(points, b) {
    const c = points[0];
    const u = { x: points[1].x - c.x, y: points[1].y - c.y };
    const w = { x: points[2].x - c.x, y: points[2].y - c.y };
    const dx = b.x - c.x;
    const dy = b.y - c.y;
    const det = u.x * -w.y - -w.x * u.y;
    return Math.hypot((dx * -w.y - -w.x * dy) / det, (u.x * dy - u.y * dx) / det);
}

/**
 * 結果のパスの各区間の曲線の上の点（`t`を刻んだもの）が、元の円・弧の輪郭の上にあることを確かめる。
 * @param {Object} data パスの`toJSON()`
 * @param {Array<{x: number, y: number}>} originPoints 元の円・弧の`points`
 */
function assertOnOutline(data, originPoints) {
    const n = data.points.length;
    data.segments.forEach((segment, i) => {
        const p0 = data.points[i];
        const p3 = data.points[(i + 1) % n];
        for (let t = 0; t <= 1; t += 0.125) {
            const point = cubicBezierPoint(p0, segment.control1, segment.control2, p3, t);
            assert.ok(Math.abs(radialRatio(originPoints, point) - 1) <= DEVIATION, `区間${i} t=${t}`);
        }
    });
}

describe('isPathConvertibleShape', () => {
    it('四角・円・弧・直線は真、パス・閉じたパスは偽', () => {
        assert.equal(isPathConvertibleShape(new Rect(0, 0, 10, 10)), true);
        assert.equal(isPathConvertibleShape(new Ellipse(0, 0, 10, 10, 'circle')), true);
        assert.equal(isPathConvertibleShape(new Ellipse(0, 0, 10, 10, 'arc')), true);
        assert.equal(isPathConvertibleShape(new Line(0, 0, 10, 10)), true);
        assert.equal(isPathConvertibleShape(new Path([{ x: 0, y: 0 }, { x: 5, y: 5 }])), false);
        assert.equal(isPathConvertibleShape(new Path([{ x: 0, y: 0 }, { x: 5, y: 5 }, { x: 0, y: 5 }], true)), false);
    });

    it('type だけを読み、toJSON を呼ばない', () => {
        assert.equal(isPathConvertibleShape({ type: 'rect' }), true);
        assert.equal(isPathConvertibleShape({ type: 'path' }), false);
    });
});

describe('buildConvertedPath', () => {
    it('四角：閉じた4点・直線×4・すべて角。回転・反転しても元の4頂点の順', () => {
        for (const transform of [null, ROTATE, FLIP]) {
            const rect = transform === null ? new Rect(10, 20, 110, 70) : new Rect(10, 20, 110, 70).createTransformed(transform);
            const source = rect.toJSON();
            const result = buildConvertedPath(rect);
            const data = result.toJSON();
            assert.equal(result.type, 'path');
            assert.equal(result.id, null);
            assert.equal(data.closed, true);
            assert.deepEqual(data.points, source.points);
            assert.deepEqual(data.segments.map((segment) => segment.kind), ['line', 'line', 'line', 'line']);
            for (let i = 0; i < 4; i++) assert.equal(isSmoothAnchor(data, i), false);
        }
    });

    it('円：閉じた4点・曲線×4・4点ともなめらか。輪郭とのずれが小さい（回転・反転・縦横別の伸ばしも）', () => {
        for (const transform of [null, ROTATE, FLIP, STRETCH]) {
            const base = new Ellipse(100, 200, 160, 230, 'circle');
            const circle = transform === null ? base : base.createTransformed(transform);
            const points = circle.toJSON().points;
            const data = buildConvertedPath(circle).toJSON();
            assert.equal(data.type, 'path');
            assert.equal(data.closed, true);
            assert.equal(data.points.length, 4);
            assert.deepEqual(data.segments.map((segment) => segment.kind), ['bezier', 'bezier', 'bezier', 'bezier']);
            for (let i = 0; i < 4; i++) assert.equal(isSmoothAnchor(data, i), true, `点${i}`);
            data.points.forEach((point) => assert.ok(Math.abs(radialRatio(points, point) - 1) <= 1e-9));
            assertOnOutline(data, points);
        }
    });

    it('弧：開いた3点・曲線×2・頂上はなめらか。輪郭とのずれが小さい（回転・反転・縦横別の伸ばしも）', () => {
        for (const transform of [null, ROTATE, FLIP, STRETCH]) {
            const base = new Ellipse(100, 200, 160, 230, 'arc');
            const arc = transform === null ? base : base.createTransformed(transform);
            const points = arc.toJSON().points;
            const data = buildConvertedPath(arc).toJSON();
            assert.equal(data.type, 'path');
            assert.equal(data.closed, false);
            assert.equal(data.points.length, 3);
            assert.deepEqual(data.segments.map((segment) => segment.kind), ['bezier', 'bezier']);
            assert.equal(isSmoothAnchor(data, 1), true);
            data.points.forEach((point) => assert.ok(Math.abs(radialRatio(points, point) - 1) <= 1e-9));
            assertOnOutline(data, points);
        }
    });

    it('直線：開いた2点・直線×1', () => {
        const line = new Line(5, 6, 55, 66);
        const data = buildConvertedPath(line).toJSON();
        assert.equal(data.closed, false);
        assert.deepEqual(data.points, [{ x: 5, y: 6 }, { x: 55, y: 66 }]);
        assert.deepEqual(data.segments.map((segment) => segment.kind), ['line']);
    });

    it('四角・直線の描画要素は元と同じ polyline（同じ点・同じスタイル）', () => {
        const rect = new Rect(10, 20, 110, 70, '#112233', 3, '#445566');
        const line = new Line(5, 6, 55, 66, '#112233', 3);
        for (const shape of [rect, line]) {
            const before = shape.toDrawElement();
            const after = buildConvertedPath(shape).toDrawElement();
            assert.equal(after.kind, 'polyline');
            assert.equal(after.kind, before.kind);
            assert.deepEqual(after.points, before.points);
            assert.equal(after.closed, before.closed);
            assert.equal(after.strokeColor, before.strokeColor);
            assert.equal(after.strokeWidth, before.strokeWidth);
            assert.equal(after.fillColor, before.fillColor);
        }
    });

    it('円・弧の描画要素は bezierPath', () => {
        assert.equal(buildConvertedPath(new Ellipse(0, 0, 10, 10, 'circle')).toDrawElement().kind, 'bezierPath');
        assert.equal(buildConvertedPath(new Ellipse(0, 0, 10, 10, 'arc')).toDrawElement().kind, 'bezierPath');
    });

    it('変えられない図形は null', () => {
        assert.equal(buildConvertedPath(new Path([{ x: 0, y: 0 }, { x: 5, y: 5 }])), null);
    });

    it('引数を書き換えない', () => {
        for (const shape of [new Rect(0, 0, 10, 10), new Ellipse(0, 0, 10, 10, 'circle'), new Ellipse(0, 0, 10, 10, 'arc'), new Line(0, 0, 10, 10)]) {
            const before = JSON.stringify(shape.toJSON());
            buildConvertedPath(shape);
            assert.equal(JSON.stringify(shape.toJSON()), before);
        }
    });

    it('結果は元と配列・点を共有しない', () => {
        const rect = new Rect(0, 0, 10, 10);
        const result = buildConvertedPath(rect);
        result.setVertex?.(0, 99, 99);
        assert.deepEqual(rect.toJSON().points[0], { x: 0, y: 0 });
    });
});

describe('planPathConversion', () => {
    it('変えられない図形を飛ばし、並びの順・targetId で返す', () => {
        const rect = new Rect(0, 0, 10, 10);
        rect.id = 'r';
        const path = new Path([{ x: 0, y: 0 }, { x: 5, y: 5 }]);
        path.id = 'p';
        const circle = new Ellipse(0, 0, 10, 10, 'circle');
        circle.id = 'c';
        const plan = planPathConversion([rect, path, circle]);
        assert.deepEqual(plan.map((item) => item.targetId), ['r', 'c']);
        assert.ok(plan.every((item) => item.shape instanceof Path && item.shape.id === null));
    });

    it('変えられる図形が無ければ空配列', () => {
        assert.deepEqual(planPathConversion([]), []);
        assert.deepEqual(planPathConversion([new Path([{ x: 0, y: 0 }, { x: 5, y: 5 }])]), []);
    });
});
