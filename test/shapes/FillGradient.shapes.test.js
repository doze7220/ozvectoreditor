/**
 * 責務: 図形クラスが塗りのグラデーション（fillGradient）を持ち、データへ出し入れし、変形・平行移動で動かすことを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Rect } from '../../js/shapes/Rect.js';
import { Ellipse } from '../../js/shapes/Ellipse.js';
import { Path } from '../../js/shapes/Path.js';
import { Line } from '../../js/shapes/Line.js';
import { applyAffineTransformToPoint } from '../../js/shapes/ShapeGeometry.js';

/**
 * 正しいグラデーションの値を作る。
 * @param {Object} [override] - 上書きするキー
 * @returns {Object} 値
 */
function makeGradient(override = {}) {
    return {
        type: 'linear',
        stops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#0000ff' }],
        origin: { x: 10, y: 20 },
        unitX: { x: 110, y: 20 },
        unitY: { x: 10, y: 120 },
        ...override,
    };
}

/**
 * 絵の上の点を、グラデーションの空間の座標(u, v)へ直す（2×2の逆行列）。
 * @param {Object} gradient - グラデーションの値
 * @param {{x: number, y: number}} p - 絵の上の点
 * @returns {{u: number, v: number}} グラデーションの空間の座標
 */
function toGradientSpace(gradient, p) {
    const a = gradient.unitX.x - gradient.origin.x;
    const b = gradient.unitX.y - gradient.origin.y;
    const c = gradient.unitY.x - gradient.origin.x;
    const d = gradient.unitY.y - gradient.origin.y;
    const det = a * d - b * c;
    const dx = p.x - gradient.origin.x;
    const dy = p.y - gradient.origin.y;
    return { u: (d * dx - c * dy) / det, v: (-b * dx + a * dy) / det };
}

/**
 * 3つの点が期待の値とほぼ等しいことを確かめる。
 * @param {Object} actual - 実際のグラデーション
 * @param {Object} expected - 期待のグラデーション
 */
function assertPointsClose(actual, expected) {
    for (const key of ['origin', 'unitX', 'unitY']) {
        assert.ok(Math.abs(actual[key].x - expected[key].x) < 1e-9, key);
        assert.ok(Math.abs(actual[key].y - expected[key].y) < 1e-9, key);
    }
}

describe('Rect のグラデーション', () => {
    const baseArgs = [0, 0, 100, 50, '#000000', 2, '#ffffff', 'center', {}];

    it('既定は null で、toJSON・toDrawElement にキーが無い', () => {
        const rect = new Rect(0, 0, 100, 50);
        assert.equal(rect.fillGradient, null);
        assert.equal('fillGradient' in rect.toJSON(), false);
        assert.equal('fillGradient' in rect.toDrawElement(), false);
    });

    it('値を渡すと写しを持ち、受理しない値は null', () => {
        const source = makeGradient();
        const rect = new Rect(...baseArgs, source);
        source.origin.x = 999;
        source.stops[0].color = '#123456';
        assert.deepEqual(rect.fillGradient, makeGradient());
        assert.equal(new Rect(...baseArgs, { type: 'conic' }).fillGradient, null);
    });

    it('toJSON→fromJSON の往復で同じ値・キー順・塗りなしでも書く', () => {
        const rect = new Rect(...baseArgs, makeGradient());
        const json = rect.toJSON();
        const keys = Object.keys(json);
        assert.deepEqual(keys.slice(-2), ['fillColor', 'fillGradient']);
        assert.deepEqual(Rect.fromJSON(json).fillGradient, makeGradient());

        const noFill = new Rect(0, 0, 100, 50, '#000000', 2, null, 'center', {}, makeGradient());
        const noFillJson = noFill.toJSON();
        assert.deepEqual(noFillJson.fillGradient, makeGradient());
        assert.deepEqual(Rect.fromJSON(noFillJson).fillGradient, makeGradient());
    });

    it('toDrawElement は塗りありで fillColor の直後に書き、塗りなしでは書かない', () => {
        const filled = new Rect(...baseArgs, makeGradient()).toDrawElement();
        const keys = Object.keys(filled);
        assert.equal(keys[keys.indexOf('fillColor') + 1], 'fillGradient');
        assert.deepEqual(filled.fillGradient, makeGradient());
        const noFill = new Rect(0, 0, 100, 50, '#000000', 2, null, 'center', {}, makeGradient()).toDrawElement();
        assert.equal('fillGradient' in noFill, false);
    });

    it('fromJSON は受理しない値をエラーにし、null は単色として読む', () => {
        const json = new Rect(...baseArgs).toJSON();
        assert.throws(() => Rect.fromJSON({ ...json, fillGradient: makeGradient({ type: 'conic' }) }), /^Error: Rect\.fromJSON: fillGradientが/);
        const three = makeGradient();
        three.stops.push({ offset: 1, color: '#00ff00' });
        assert.throws(() => Rect.fromJSON({ ...json, fillGradient: three }), /^Error: Rect\.fromJSON: fillGradientが/);
        assert.equal(Rect.fromJSON({ ...json, fillGradient: null }).fillGradient, null);
    });

    it('createTransformed は形と同じ変換を当て、元は変わらない', () => {
        const transforms = {
            移動: { a: 1, b: 0, c: 0, d: 1, e: 30, f: -10 },
            拡大縮小: { a: 2, b: 0, c: 0, d: 0.5, e: 5, f: 7 },
            回転: { a: Math.cos(0.7), b: Math.sin(0.7), c: -Math.sin(0.7), d: Math.cos(0.7), e: 3, f: 4 },
            反転: { a: -1, b: 0, c: 0, d: 1, e: 100, f: 0 },
        };
        for (const [name, transform] of Object.entries(transforms)) {
            const rect = new Rect(...baseArgs, makeGradient());
            const before = JSON.stringify(rect.toJSON());
            const moved = rect.createTransformed(transform);
            const original = makeGradient();
            assertPointsClose(moved.fillGradient, {
                origin: applyAffineTransformToPoint(transform, original.origin),
                unitX: applyAffineTransformToPoint(transform, original.unitX),
                unitY: applyAffineTransformToPoint(transform, original.unitY),
            });
            assert.equal(JSON.stringify(rect.toJSON()), before, name);
            for (let i = 0; i < 4; i++) {
                const a = toGradientSpace(rect.fillGradient, rect.points[i]);
                const b = toGradientSpace(moved.fillGradient, moved.points[i]);
                assert.ok(Math.abs(a.u - b.u) < 1e-9 && Math.abs(a.v - b.v) < 1e-9, `${name} 頂点${i}`);
            }
        }
    });

    it('translate で3つの点が同じだけ動き、setVertex では変わらない', () => {
        const rect = new Rect(...baseArgs, makeGradient());
        rect.translate(5, -3);
        const g = makeGradient();
        assert.deepEqual(rect.fillGradient.origin, { x: g.origin.x + 5, y: g.origin.y - 3 });
        assert.deepEqual(rect.fillGradient.unitX, { x: g.unitX.x + 5, y: g.unitX.y - 3 });
        assert.deepEqual(rect.fillGradient.unitY, { x: g.unitY.x + 5, y: g.unitY.y - 3 });

        const other = new Rect(...baseArgs, makeGradient());
        other.setVertex(2, 300, 400);
        assert.deepEqual(other.fillGradient, makeGradient());
    });
});

for (const shapeType of ['circle', 'arc']) {
    describe(`Ellipse（${shapeType}）のグラデーション`, () => {
        const isCircle = shapeType === 'circle';
        const baseArgs = [50, 50, 80, 70, shapeType, '#000000', 2, '#ffffff', 'center', {}];

        it('既定は null で、toJSON・toDrawElement にキーが無い', () => {
            const ellipse = new Ellipse(50, 50, 80, 70, shapeType);
            assert.equal(ellipse.fillGradient, null);
            assert.equal('fillGradient' in ellipse.toJSON(), false);
            assert.equal('fillGradient' in ellipse.toDrawElement(), false);
        });

        it('値を渡すと写しを持ち、受理しない値は null', () => {
            const source = makeGradient();
            const ellipse = new Ellipse(...baseArgs, source);
            source.origin.x = 999;
            source.stops[0].color = '#123456';
            assert.deepEqual(ellipse.fillGradient, makeGradient());
            assert.equal(new Ellipse(...baseArgs, { type: 'conic' }).fillGradient, null);
        });

        it('toJSON→fromJSON の往復で同じ値・キー順・塗りなしでも書く', () => {
            const ellipse = new Ellipse(...baseArgs, makeGradient());
            const json = ellipse.toJSON();
            assert.deepEqual(Object.keys(json).slice(-2), ['fillColor', 'fillGradient']);
            assert.deepEqual(Ellipse.fromJSON(json).fillGradient, makeGradient());

            const noFill = new Ellipse(50, 50, 80, 70, shapeType, '#000000', 2, null, 'center', {}, makeGradient());
            const noFillJson = noFill.toJSON();
            assert.deepEqual(noFillJson.fillGradient, makeGradient());
            assert.deepEqual(Ellipse.fromJSON(noFillJson).fillGradient, makeGradient());
        });

        it('toDrawElement は円だけ fillColor の直後に書き、弧・塗りなしでは書かない', () => {
            const element = new Ellipse(...baseArgs, makeGradient()).toDrawElement();
            if (isCircle) {
                const keys = Object.keys(element);
                assert.equal(keys[keys.indexOf('fillColor') + 1], 'fillGradient');
                assert.deepEqual(element.fillGradient, makeGradient());
            } else {
                assert.equal('fillGradient' in element, false);
            }
            const noFill = new Ellipse(50, 50, 80, 70, shapeType, '#000000', 2, null, 'center', {}, makeGradient()).toDrawElement();
            assert.equal('fillGradient' in noFill, false);
        });

        it('fromJSON は受理しない値をエラーにし、null は単色として読む', () => {
            const json = new Ellipse(...baseArgs).toJSON();
            assert.throws(() => Ellipse.fromJSON({ ...json, fillGradient: makeGradient({ type: 'conic' }) }), /^Error: Ellipse\.fromJSON: fillGradientが/);
            const three = makeGradient();
            three.stops.push({ offset: 1, color: '#00ff00' });
            assert.throws(() => Ellipse.fromJSON({ ...json, fillGradient: three }), /^Error: Ellipse\.fromJSON: fillGradientが/);
            assert.equal(Ellipse.fromJSON({ ...json, fillGradient: null }).fillGradient, null);
        });

        it('createTransformed は形と同じ変換を当て、元は変わらない', () => {
            const transforms = {
                移動: { a: 1, b: 0, c: 0, d: 1, e: 30, f: -10 },
                拡大縮小: { a: 2, b: 0, c: 0, d: 0.5, e: 5, f: 7 },
                回転: { a: Math.cos(0.7), b: Math.sin(0.7), c: -Math.sin(0.7), d: Math.cos(0.7), e: 3, f: 4 },
                反転: { a: -1, b: 0, c: 0, d: 1, e: 100, f: 0 },
            };
            for (const [name, transform] of Object.entries(transforms)) {
                const ellipse = new Ellipse(...baseArgs, makeGradient());
                const before = JSON.stringify(ellipse.toJSON());
                const moved = ellipse.createTransformed(transform);
                const original = makeGradient();
                assertPointsClose(moved.fillGradient, {
                    origin: applyAffineTransformToPoint(transform, original.origin),
                    unitX: applyAffineTransformToPoint(transform, original.unitX),
                    unitY: applyAffineTransformToPoint(transform, original.unitY),
                });
                assert.equal(JSON.stringify(ellipse.toJSON()), before, name);
                for (let i = 0; i < 3; i++) {
                    const a = toGradientSpace(ellipse.fillGradient, ellipse.points[i]);
                    const b = toGradientSpace(moved.fillGradient, moved.points[i]);
                    assert.ok(Math.abs(a.u - b.u) < 1e-9 && Math.abs(a.v - b.v) < 1e-9, `${name} 点${i}`);
                }
            }
        });

        it('translate で3つの点が同じだけ動き、setVertex では変わらない', () => {
            const ellipse = new Ellipse(...baseArgs, makeGradient());
            ellipse.translate(5, -3);
            const g = makeGradient();
            assert.deepEqual(ellipse.fillGradient.origin, { x: g.origin.x + 5, y: g.origin.y - 3 });
            assert.deepEqual(ellipse.fillGradient.unitX, { x: g.unitX.x + 5, y: g.unitX.y - 3 });
            assert.deepEqual(ellipse.fillGradient.unitY, { x: g.unitY.x + 5, y: g.unitY.y - 3 });

            const other = new Ellipse(...baseArgs, makeGradient());
            other.setVertex(1, 300, 400);
            assert.deepEqual(other.fillGradient, makeGradient());
        });
    });
}

/**
 * Path のテスト用の条件（閉じた直線のパス・開いたパス・曲線の区間を持つ閉じたパス）。
 * `make`は第1引数に塗りの色、第2引数にグラデーションを受けて Path を作る。
 */
const PATH_CASES = [
    {
        name: '閉じた直線のパス',
        closed: true,
        kind: 'polyline',
        drawn: true,
        segmentKind: 'line',
    },
    {
        name: '開いたパス',
        closed: false,
        kind: 'polyline',
        drawn: false,
        segmentKind: 'line',
    },
    {
        name: '曲線の区間を持つ閉じたパス',
        closed: true,
        kind: 'bezierPath',
        drawn: true,
        segmentKind: 'bezier',
    },
];

/**
 * 頂点を通る曲線（一様なCatmull-Romを3次ベジェに直した形）になる、`'bezier'`と`'line'`の区間の並びを作る。
 * 曲がる区間の前後の区間が曲がる区間なら、その頂点を前後の点として使い、そうでなければ折り返した仮の点を使う。
 * 角の点（`corners[k] === true`の頂点k）では、両側の連なりを切る（その側は折り返した仮の点）。
 * @param {Array<{x: number, y: number}>} points - 頂点
 * @param {boolean} closed - 閉じたパスか
 * @param {Array<string>|boolean} [kinds] - 区間ごとの種類（`'bezier'`なら曲がる区間、それ以外は`'line'`）。省く・`true`なら全区間が`'bezier'`
 * @param {boolean[]} [corners] - 頂点ごとの角の点の印（省くと角なし）
 * @returns {Array<{kind: string, control1?: {x: number, y: number}, control2?: {x: number, y: number}}>} 区間の並び（開いたパスn−1・閉じたパスn個）
 */
function curveSegments(points, closed, kinds = true, corners = []) {
    const n = points.length;
    const m = closed ? n : n - 1;
    const curve = Array.from({ length: m }, (_, i) => kinds === true || kinds[i] === 'bezier');
    return curve.map((isCurve, i) => {
        if (!isCurve) return { kind: 'line' };
        const a = points[i];
        const b = points[(i + 1) % n];
        const prev = closed ? (i - 1 + m) % m : i - 1;
        const next = closed ? (i + 1) % m : i + 1;
        const q0 = prev >= 0 && prev !== i && curve[prev] && corners[i] !== true ? points[prev] : { x: 2 * a.x - b.x, y: 2 * a.y - b.y };
        const q3 = next < m && next !== i && curve[next] && corners[(i + 1) % n] !== true ? points[(next + 1) % n] : { x: 2 * b.x - a.x, y: 2 * b.y - a.y };
        return {
            kind: 'bezier',
            control1: { x: a.x + (b.x - q0.x) / 6, y: a.y + (b.y - q0.y) / 6 },
            control2: { x: b.x - (q3.x - a.x) / 6, y: b.y - (q3.y - a.y) / 6 },
        };
    });
}

for (const pathCase of PATH_CASES) {
    describe(`Path（${pathCase.name}）のグラデーション`, () => {
        const points = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 60 }, { x: 20, y: 80 }];

        /**
         * 条件に合う Path を作る。
         * @param {string|null} fillColor - 塗りの色
         * @param {Object|null} [gradient] - グラデーションの値
         * @returns {Path} 作った Path
         */
        function make(fillColor, gradient = null) {
            return new Path(points, pathCase.closed, '#000000', 2, fillColor, pathCase.segmentKind === 'bezier' ? curveSegments(points, pathCase.closed) : pathCase.segmentKind, [], 'center', {}, gradient);
        }

        it('既定は null で、toJSON・toDrawElement にキーが無い', () => {
            const path = make('#ffffff');
            assert.equal(path.fillGradient, null);
            assert.equal('fillGradient' in path.toJSON(), false);
            assert.equal('fillGradient' in path.toDrawElement(), false);
            assert.equal(path.toDrawElement().kind, pathCase.kind);
        });

        it('値を渡すと写しを持ち、受理しない値は null', () => {
            const source = makeGradient();
            const path = make('#ffffff', source);
            source.origin.x = 999;
            source.stops[0].color = '#123456';
            assert.deepEqual(path.fillGradient, makeGradient());
            assert.equal(make('#ffffff', { type: 'conic' }).fillGradient, null);
        });

        it('toJSON→fromJSON の往復で同じ値・キー順・塗りなしでも書く', () => {
            const json = make('#ffffff', makeGradient()).toJSON();
            assert.deepEqual(Object.keys(json).slice(-2), ['fillColor', 'fillGradient']);
            assert.deepEqual(Path.fromJSON(json).fillGradient, makeGradient());

            const noFillJson = make(null, makeGradient()).toJSON();
            assert.deepEqual(noFillJson.fillGradient, makeGradient());
            assert.deepEqual(Path.fromJSON(noFillJson).fillGradient, makeGradient());
        });

        it('toDrawElement は閉じたパスだけ fillColor の直後に書き、開いたパス・塗りなしでは書かない', () => {
            const element = make('#ffffff', makeGradient()).toDrawElement();
            assert.equal(element.kind, pathCase.kind);
            if (pathCase.drawn) {
                const keys = Object.keys(element);
                assert.equal(keys[keys.indexOf('fillColor') + 1], 'fillGradient');
                assert.equal(keys[keys.length - 1], 'fillGradient');
                assert.deepEqual(element.fillGradient, makeGradient());
            } else {
                assert.equal('fillGradient' in element, false);
            }
            assert.equal('fillGradient' in make(null, makeGradient()).toDrawElement(), false);
        });

        it('fromJSON は受理しない値をエラーにし、null は単色として読む', () => {
            const json = make('#ffffff').toJSON();
            assert.throws(() => Path.fromJSON({ ...json, fillGradient: makeGradient({ type: 'conic' }) }), /^Error: Path\.fromJSON: fillGradientが/);
            const three = makeGradient();
            three.stops.push({ offset: 1, color: '#00ff00' });
            assert.throws(() => Path.fromJSON({ ...json, fillGradient: three }), /^Error: Path\.fromJSON: fillGradientが/);
            assert.equal(Path.fromJSON({ ...json, fillGradient: null }).fillGradient, null);
        });

        it('createTransformed は形と同じ変換を当て、元は変わらない', () => {
            const transforms = {
                移動: { a: 1, b: 0, c: 0, d: 1, e: 30, f: -10 },
                拡大縮小: { a: 2, b: 0, c: 0, d: 0.5, e: 5, f: 7 },
                回転: { a: Math.cos(0.7), b: Math.sin(0.7), c: -Math.sin(0.7), d: Math.cos(0.7), e: 3, f: 4 },
                反転: { a: -1, b: 0, c: 0, d: 1, e: 100, f: 0 },
            };
            for (const [name, transform] of Object.entries(transforms)) {
                const path = make('#ffffff', makeGradient());
                const before = JSON.stringify(path.toJSON());
                const moved = path.createTransformed(transform);
                const original = makeGradient();
                assertPointsClose(moved.fillGradient, {
                    origin: applyAffineTransformToPoint(transform, original.origin),
                    unitX: applyAffineTransformToPoint(transform, original.unitX),
                    unitY: applyAffineTransformToPoint(transform, original.unitY),
                });
                assert.equal(JSON.stringify(path.toJSON()), before, name);
                for (let i = 0; i < points.length; i++) {
                    const a = toGradientSpace(path.fillGradient, path.points[i]);
                    const b = toGradientSpace(moved.fillGradient, moved.points[i]);
                    assert.ok(Math.abs(a.u - b.u) < 1e-9 && Math.abs(a.v - b.v) < 1e-9, `${name} 頂点${i}`);
                }
            }
        });

        it('translate で3つの点が同じだけ動き、setVertex では変わらない', () => {
            const path = make('#ffffff', makeGradient());
            path.translate(5, -3);
            const g = makeGradient();
            assert.deepEqual(path.fillGradient.origin, { x: g.origin.x + 5, y: g.origin.y - 3 });
            assert.deepEqual(path.fillGradient.unitX, { x: g.unitX.x + 5, y: g.unitX.y - 3 });
            assert.deepEqual(path.fillGradient.unitY, { x: g.unitY.x + 5, y: g.unitY.y - 3 });

            const other = make('#ffffff', makeGradient());
            other.setVertex(2, 300, 400);
            assert.deepEqual(other.fillGradient, makeGradient());
        });
    });
}

describe('Path（曲がり方を持つ区間を含む閉じたパス）のグラデーション', () => {
    it('bezierPath の要素の末尾に fillGradient を書き、変形・往復で保たれる', () => {
        const segments = [
            { kind: 'bezier', control1: { x: 30, y: -20 }, control2: { x: 70, y: -20 } },
            { kind: 'line' },
            { kind: 'line' },
        ];
        const path = new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 60 }], true, '#000000', 2, '#ffffff', segments, [], 'center', {}, makeGradient());
        const element = path.toDrawElement();
        assert.equal(element.kind, 'bezierPath');
        assert.equal(Object.keys(element).at(-1), 'fillGradient');
        assert.deepEqual(Path.fromJSON(path.toJSON()).fillGradient, makeGradient());
        const transform = { a: 2, b: 0, c: 0, d: 0.5, e: 5, f: 7 };
        assert.deepEqual(path.createTransformed(transform).fillGradient.unitX, applyAffineTransformToPoint(transform, makeGradient().unitX));
    });
});

const OPEN_LINE_CASES = [
    { name: 'Line', ShapeClass: Line, make: (...rest) => new Line(0, 0, 100, 50, '#000000', 2, '#ffffff', ...rest) },
];

for (const { name, ShapeClass, make } of OPEN_LINE_CASES) {
    describe(`${name}（塗れない形）のグラデーション`, () => {
        it('既定は null で、toJSON にキーが無い', () => {
            const shape = new ShapeClass(0, 0, 100, 50);
            assert.equal(shape.fillGradient, null);
            assert.equal('fillGradient' in shape.toJSON(), false);
        });

        it('値を渡すと写しを持ち、受理しない値は null', () => {
            const source = makeGradient();
            const shape = make({}, source);
            source.origin.x = 999;
            assert.deepEqual(shape.fillGradient, makeGradient());
            assert.equal(make({}, { type: 'conic' }).fillGradient, null);
        });

        it('toJSON→fromJSON の往復で値を保ち、キー順は fillColor の後', () => {
            const json = make({}, makeGradient()).toJSON();
            assert.deepEqual(Object.keys(json).slice(-2), ['fillColor', 'fillGradient']);
            assert.deepEqual(ShapeClass.fromJSON(json).fillGradient, makeGradient());
        });

        it('fromJSON は受理しない値をエラーにし、null は単色として読む', () => {
            const json = make({}).toJSON();
            assert.throws(() => ShapeClass.fromJSON({ ...json, fillGradient: makeGradient({ type: 'conic' }) }), new RegExp(`^Error: ${name}\.fromJSON: fillGradientが`));
            assert.equal(ShapeClass.fromJSON({ ...json, fillGradient: null }).fillGradient, null);
        });

        it('toDrawElement には書かない', () => {
            assert.equal('fillGradient' in make({}, makeGradient()).toDrawElement(), false);
        });

        it('createTransformed は形と同じ変換を当て、元は変わらない', () => {
            const transform = { a: Math.cos(0.7) * 2, b: Math.sin(0.7) * 2, c: -Math.sin(0.7) * 0.5, d: Math.cos(0.7) * 0.5, e: 3, f: 4 };
            const shape = make({}, makeGradient());
            const before = JSON.stringify(shape.toJSON());
            const moved = shape.createTransformed(transform);
            const original = makeGradient();
            assertPointsClose(moved.fillGradient, {
                origin: applyAffineTransformToPoint(transform, original.origin),
                unitX: applyAffineTransformToPoint(transform, original.unitX),
                unitY: applyAffineTransformToPoint(transform, original.unitY),
            });
            assert.equal(JSON.stringify(shape.toJSON()), before);
        });

        it('translate で動き、setVertex では動かない', () => {
            const shape = make({}, makeGradient());
            shape.translate(30, -10);
            assertPointsClose(shape.fillGradient, {
                origin: { x: 40, y: 10 },
                unitX: { x: 140, y: 10 },
                unitY: { x: 40, y: 110 },
            });
            const kept = JSON.stringify(shape.fillGradient);
            shape.setVertex(1, 500, 500);
            assert.equal(JSON.stringify(shape.fillGradient), kept);
        });
    });
}
