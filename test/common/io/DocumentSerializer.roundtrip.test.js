/**
 * 責務: DocumentSerializerの往復（図形インスタンス→作業データ→図形インスタンス）で5種の図形とパス（塗り・線なし・
 * 拡大縮小したcreateTransformedの結果を含む）が元と同じ図形に戻ることを、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { ShapeFactory } from '../../../js/common/core/ShapeFactory.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Path } from '../../../js/common/shapes/Path.js';
import { planJoin } from '../../../js/common/shapes/PathJoinRules.js';

/**
 * 2点を結ぶ開いたパス（頂点2つ・`'bezier'`の区間1つ）を作る。引っ張る点は始点→終点を3等分する点（曲線の図形の例だった形と同じ）。
 * @param {number} x1 - 始点X
 * @param {number} y1 - 始点Y
 * @param {number} x2 - 終点X
 * @param {number} y2 - 終点Y
 * @param {string|null} [strokeColor='#000000'] - 線の色
 * @param {number} [strokeWidth=2] - 線の太さ
 * @param {string|null} [fillColor=null] - 塗りの色
 * @param {{strokeCap?: *, strokeJoin?: *}} [strokeCapJoin={}] - 線の端・角
 * @returns {Path} 開いたパス
 */
function makeBezierLine(x1, y1, x2, y2, strokeColor = '#000000', strokeWidth = 2, fillColor = null, strokeCapJoin = {}) {
    const segment = {
        kind: 'bezier',
        control1: { x: x1 + (x2 - x1) / 3, y: y1 + (y2 - y1) / 3 },
        control2: { x: x1 + (x2 - x1) * 2 / 3, y: y1 + (y2 - y1) * 2 / 3 },
    };
    return new Path([{ x: x1, y: y1 }, { x: x2, y: y2 }], false, strokeColor, strokeWidth, fillColor, [segment], undefined, strokeCapJoin);
}

/** 種別ごとの頂点数（`toJSON().points`の長さ。arc・circleは5つ）。 */
const POINT_COUNTS = { line: 2, rect: 4, arc: 5, circle: 5 };

/**
 * console.warn を、そのテストの終了時に自動で元へ戻るモックへ置き換えて抑止する。
 * @param {import('node:test').TestContext} t - テストコンテキスト
 * @returns {object} console.warn のモック（呼び出し回数の確認に使う）
 */
function silenceWarn(t) {
    return t.mock.method(console, 'warn', () => {});
}

/**
 * 復元した図形が元の図形と同じ内容の別インスタンスであることを検証する。
 * @param {object} actual - 復元後の図形
 * @param {object} expected - 元の図形
 * @returns {void}
 */
function assertSameShape(actual, expected) {
    assert.notStrictEqual(actual, expected);
    assert.equal(actual.constructor, expected.constructor);
    assert.deepStrictEqual(actual.toJSON(), expected.toJSON());
    assert.equal(actual.toJSON().points.length, POINT_COUNTS[expected.type]);
    if (expected.type === 'arc' || expected.type === 'circle') {
        assert.equal(actual.startAngle, expected.startAngle);
        assert.equal(actual.endAngle, expected.endAngle);
    }
}

/**
 * 結果が成功・スキップなしであることと、各図形が元と一致することを検証する。
 * @param {object} result - デシリアライズの結果
 * @param {object[]} shapes - 元の図形の配列
 * @returns {void}
 */
function assertRestored(result, shapes) {
    assert.equal(result.ok, true);
    assert.deepStrictEqual(result.skipped, []);
    assert.equal(result.error, null);
    assert.equal(result.shapes.length, shapes.length);
    shapes.forEach((shape, i) => assertSameShape(result.shapes[i], shape));
}

/**
 * オブジェクト層で往復させる。
 * @param {object[]} shapes - 図形インスタンスの配列
 * @returns {object} デシリアライズの結果
 */
function roundTripByObject(shapes) {
    return DocumentSerializer.deserialize(DocumentSerializer.serialize(shapes));
}

/**
 * 文字列層で往復させる。
 * @param {object[]} shapes - 図形インスタンスの配列
 * @returns {object} デシリアライズの結果
 */
function roundTripByString(shapes) {
    return DocumentSerializer.deserializeFromString(DocumentSerializer.serializeToString(shapes));
}

/** 往復の経路（名前と関数）。 */
const ROUTES = [
    { name: 'オブジェクト層', run: roundTripByObject },
    { name: '文字列層', run: roundTripByString },
];

/**
 * 状態の定義。build は図形を作る関数、baseline は「動かす前」の図形を作る関数（なければ null）、
 * styled は線の色・太さを変えた状態かどうか。
 * @param {string} type - 図形種別
 * @returns {{name: string, build: Function, baseline: (Function|null), styled: boolean}[]} 状態の配列
 */
function statesFor(type) {
    /**
     * 対象の種別の図形を作る（直線は読み込み専用で ShapeFactory では作れないため Line を直接作る）。
     * @param {...number} args - 図形の生成へ渡す座標引数
     * @returns {object} 図形インスタンス
     */
    const mk = (...args) => (type === 'line' ? new Line(...args) : ShapeFactory.create(type, ...args));
    /**
     * 生成後に図形を動かす状態（build）と、動かす前の図形を作る関数（baseline）を持つ定義を作る。
     * @param {number[]} args - 図形の生成引数
     * @param {(shape: object) => void} fn - 生成した図形を動かす関数
     * @returns {{build: Function, baseline: Function, styled: boolean}} 状態の定義（名前を除く）
     */
    const moved = (args, fn) => ({
        build: () => { const s = mk(...args); fn(s); return s; },
        baseline: () => mk(...args),
        styled: false,
    });
    /**
     * 生成直後のまま（動かさない）状態の定義を作る。
     * @param {number[]} args - 図形の生成引数
     * @returns {{build: Function, baseline: null, styled: boolean}} 状態の定義（名前を除く）
     */
    const plain = (args) => ({ build: () => mk(...args), baseline: null, styled: false });
    switch (type) {
        case 'line':
            return [
                { name: '生成直後', ...plain([10, 20, 110, 70]) },
                { name: '逆向き', ...plain([110, 70, 10, 20]) },
                { name: '頂点を動かした', ...moved([10, 20, 110, 70], (s) => { s.setVertex(0, -15.5, 30.25); s.setVertex(1, 240, -60); }) },
                { name: '平行移動した', ...moved([10, 20, 110, 70], (s) => s.translate(12.5, -7)) },
                { name: '線の色・太さを変えた', build: () => new Line(0, 0, 50, 50, '#ff0000', 5.5), baseline: null, styled: true },
            ];
        case 'rect':
            return [
                { name: '生成直後', ...plain([10, 10, 90, 60]) },
                { name: '右下から左上へ作った', ...plain([90, 60, 10, 10]) },
                { name: '頂点を動かした', ...moved([10, 10, 90, 60], (s) => { s.setVertex(2, 120, 95); s.setVertex(3, 5, 70.5); }) },
                { name: '平行移動した', ...moved([10, 10, 90, 60], (s) => s.translate(100, -50)) },
                { name: '線の色・太さを変えた', build: () => new Rect(10, 10, 90, 60, '#123456', 8), baseline: null, styled: true },
            ];
        default:
            return [
                { name: '生成直後', ...plain([50, 50, 80, 20]) },
                { name: '楕円にした', ...moved([50, 50, 80, 20], (s) => { s.setVertex(1, 120, 0); s.setVertex(2, 0, 10); }) },
                { name: '中心を動かした', ...moved([50, 50, 80, 20], (s) => s.setVertex(0, -20, 35.5)) },
                { name: '平行移動した', ...moved([50, 50, 80, 20], (s) => s.translate(7, -9)) },
                { name: '線の色・太さを変えた', build: () => new Ellipse(50, 50, 80, 20, type, '#0000ff', 3), baseline: null, styled: true },
            ];
    }
}

// 曲線のツール（curve）は作業データでは読めない種別で、作るのは開いたパス。パスの往復は下の「パス」の往復で確かめる。
for (const type of ['line', 'arc', 'rect', 'circle']) {
    describe(`${type} の往復`, () => {
        for (const state of statesFor(type)) {
            for (const route of ROUTES) {
                it(`${state.name}（${route.name}）`, (t) => {
                    const warn = silenceWarn(t);
                    const shape = state.build();
                    shape.id = 'shape-1';
                    if (state.baseline) {
                        assert.notDeepStrictEqual(shape.toJSON().points, state.baseline().toJSON().points);
                    }
                    if (state.styled) {
                        assert.notEqual(shape.toJSON().strokeColor, '#000000');
                        assert.notEqual(shape.toJSON().strokeWidth, 2);
                    }
                    assertRestored(route.run([shape]), [shape]);
                    assert.equal(warn.mock.callCount(), 0);
                });
            }
        }
    });
}

describe('混在・図形0個・補足の検証', () => {
    /**
     * 既定と異なる並びの5種の図形（一部は頂点を動かした状態）を作る。
     * @returns {object[]} 図形の配列（id は shape-1〜shape-5）
     */
    function makeMixed() {
        const rect = ShapeFactory.create('rect', 10, 10, 90, 60);
        rect.setVertex(2, 120, 95);
        const arc = ShapeFactory.create('arc', 50, 50, 80, 20);
        arc.setVertex(1, 120, 0);
        const line = new Line(10, 20, 110, 70);
        const circle = ShapeFactory.create('circle', 50, 50, 80, 20);
        circle.translate(7, -9);
        const curve = makeBezierLine(0, 0, 100, 40);
        curve.setVertex(1, 30, -80);
        const shapes = [rect, arc, line, circle, curve];
        shapes.forEach((s, i) => { s.id = `shape-${i + 1}`; });
        return shapes;
    }

    for (const route of ROUTES) {
        it(`混在の往復で描画順・idが保たれる（${route.name}）`, (t) => {
            const warn = silenceWarn(t);
            const shapes = makeMixed();
            const result = route.run(shapes);
            assertRestoredWithPaths(result, shapes);
            assert.deepStrictEqual(result.shapes.map((s) => s.type), ['rect', 'arc', 'line', 'circle', 'path']);
            assert.deepStrictEqual(result.shapes.map((s) => s.id), ['shape-1', 'shape-2', 'shape-3', 'shape-4', 'shape-5']);
            assert.equal(warn.mock.callCount(), 0);
        });

        it(`図形0個の往復（${route.name}）`, (t) => {
            const warn = silenceWarn(t);
            const result = route.run([]);
            assert.equal(result.ok, true);
            assert.deepStrictEqual(result.shapes, []);
            assert.deepStrictEqual(result.skipped, []);
            assert.equal(result.error, null);
            assert.equal(warn.mock.callCount(), 0);
        });
    }

    it('文字列層とオブジェクト層が同じ作業データを表す', (t) => {
        silenceWarn(t);
        const shapes = makeMixed();
        assert.deepStrictEqual(
            JSON.parse(DocumentSerializer.serializeToString(shapes)),
            DocumentSerializer.serialize(shapes),
        );
    });

    it('serializeの結果の形（format・version・shapes）', (t) => {
        silenceWarn(t);
        const shapes = makeMixed();
        const doc = DocumentSerializer.serialize(shapes);
        assert.equal(doc.format, 'oz-vector-editor');
        assert.ok(Number.isInteger(doc.version) && doc.version >= 1);
        assert.deepStrictEqual(doc.shapes, shapes.map((s, i) => ({ ...s.toJSON(), name: ['矩形 1', '弧 1', '直線 1', '円 1', 'パス 1'][i], visible: true, locked: false })));
    });

    it('復元した図形を動かしても元の図形が変わらない', (t) => {
        silenceWarn(t);
        const shapes = makeMixed();
        const before = shapes.map((s) => s.toJSON());
        const result = roundTripByObject(shapes);
        result.shapes.forEach((s) => s.translate(30, 40));
        assert.deepStrictEqual(shapes.map((s) => s.toJSON()), before);
    });

    it('serializeの結果を書き換えても元の図形が変わらない', (t) => {
        silenceWarn(t);
        const shapes = makeMixed();
        const before = shapes.map((s) => s.toJSON());
        const doc = DocumentSerializer.serialize(shapes);
        doc.shapes.forEach((data) => data.points.forEach((p) => { p.x += 1000; p.y += 1000; }));
        assert.deepStrictEqual(shapes.map((s) => s.toJSON()), before);
    });
});

/**
 * 復元したパスが元のパスと同じ内容の別インスタンスであることを検証する。
 * @param {object} actual - 復元後のパス
 * @param {object} expected - 元のパス
 * @returns {void}
 */
function assertSamePath(actual, expected) {
    assert.notStrictEqual(actual, expected);
    assert.equal(actual.constructor, expected.constructor);
    assert.equal(actual.constructor, Path);
    assert.deepStrictEqual(actual.toJSON(), expected.toJSON());
    assert.deepStrictEqual(actual.points, expected.points);
    assert.equal(actual.closed, expected.closed);
    assert.deepStrictEqual(actual.segments, expected.segments);
    assert.equal(actual.strokeColor, expected.strokeColor);
    assert.equal(actual.strokeWidth, expected.strokeWidth);
}

/**
 * 結果が成功・スキップなしであることと、パスと既存の5種が混在する各図形が元と一致することを検証する。
 * @param {object} result - デシリアライズの結果
 * @param {object[]} shapes - 元の図形の配列（パスを含んでよい）
 * @returns {void}
 */
function assertRestoredWithPaths(result, shapes) {
    assert.equal(result.ok, true);
    assert.deepStrictEqual(result.skipped, []);
    assert.equal(result.error, null);
    assert.equal(result.shapes.length, shapes.length);
    shapes.forEach((shape, i) => {
        if (shape.type === 'path') {
            assertSamePath(result.shapes[i], shape);
        } else {
            assertSameShape(result.shapes[i], shape);
        }
    });
}

/**
 * パスを作る。
 * @param {{x: number, y: number}[]} points - 頂点の並び
 * @param {boolean} closed - 閉じているか
 * @param {string} [strokeColor] - 線の色
 * @param {number} [strokeWidth] - 線の太さ
 * @returns {Path} パス
 */
function makePath(points, closed, strokeColor, strokeWidth) {
    return new Path(points, closed, strokeColor, strokeWidth);
}

/** パスの頂点の例（4点）。 */
const PATH_POINTS = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];

/** パスの状態の定義（名前・build・baseline・styled）。 */
const PATH_STATES = [
    { name: '開いたパス（4点）', build: () => makePath(PATH_POINTS, false), baseline: null, styled: false },
    { name: '閉じたパス', build: () => makePath(PATH_POINTS, true), baseline: null, styled: false },
    { name: '2点の開いたパス', build: () => makePath([{ x: 5, y: 6 }, { x: 70.5, y: -20 }], false), baseline: null, styled: false },
    {
        name: '頂点を動かした',
        build: () => { const p = makePath(PATH_POINTS, true); p.setVertex(1, 130.25, -15.5); p.setVertex(3, -8, 90); return p; },
        baseline: () => makePath(PATH_POINTS, true),
        styled: false,
    },
    {
        name: '平行移動した',
        build: () => { const p = makePath(PATH_POINTS, false); p.translate(12.5, -7); return p; },
        baseline: () => makePath(PATH_POINTS, false),
        styled: false,
    },
    { name: '線の色・太さを変えた', build: () => makePath(PATH_POINTS, true, '#ff8800', 5.5), baseline: null, styled: true },
    {
        name: '長さ0の区間を含む',
        build: () => makePath([{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 100, y: 0 }], false),
        baseline: null,
        styled: false,
    },
];

describe('path の往復', () => {
    for (const state of PATH_STATES) {
        for (const route of ROUTES) {
            it(`${state.name}（${route.name}）`, (t) => {
                const warn = silenceWarn(t);
                const path = state.build();
                path.id = 'path-1';
                if (state.baseline) {
                    assert.notDeepStrictEqual(path.toJSON().points, state.baseline().toJSON().points);
                }
                if (state.styled) {
                    assert.notEqual(path.toJSON().strokeColor, '#000000');
                    assert.notEqual(path.toJSON().strokeWidth, 2);
                }
                assertRestoredWithPaths(route.run([path]), [path]);
                assert.equal(warn.mock.callCount(), 0);
            });
        }
    }
});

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

/**
 * 区間の種類を指定して曲線のパスを作る（kinds の長さは頂点数-1。closed なら頂点数）。
 * @param {{x: number, y: number}[]} points - 頂点の並び
 * @param {boolean} closed - 閉じているか
 * @param {string[]} kinds - 区間ごとの種類（'line' または 'bezier'）
 * @param {(string|null)} [fillColor=null] - 塗りの色
 * @returns {Path} 区間の種類を設定したパス
 */
function makeSmoothPath(points, closed, kinds, fillColor = null) {
    return new Path(points, closed, '#102030', 3, fillColor, curveSegments(points, closed, kinds));
}

describe('曲線のパスの往復', () => {
    const states = [
        { name: '開いた曲線のパス', build: () => makeSmoothPath(PATH_POINTS, false, ['bezier', 'bezier', 'bezier']) },
        { name: '閉じた曲線のパス', build: () => makeSmoothPath(PATH_POINTS, true, ['bezier', 'bezier', 'bezier', 'bezier']) },
        { name: '直線と曲線の混在', build: () => makeSmoothPath(PATH_POINTS, false, ['line', 'bezier', 'line']) },
        {
            name: '頂点を動かした',
            build: () => { const p = makeSmoothPath(PATH_POINTS, true, ['bezier', 'line', 'bezier', 'bezier']); p.setVertex(1, 130.25, -15.5); return p; },
        },
        { name: '塗りを付けた', build: () => makeSmoothPath(PATH_POINTS, true, ['bezier', 'bezier', 'bezier', 'bezier'], '#ffcc00') },
    ];
    for (const state of states) {
        for (const route of ROUTES) {
            it(`${state.name}（${route.name}）`, (t) => {
                const warn = silenceWarn(t);
                const path = state.build();
                path.id = 'path-1';
                assert.ok(path.segments.some((segment) => segment.kind === 'bezier'));
                assertRestoredWithPaths(route.run([path]), [path]);
                const restored = route.run([path]).shapes[0];
                assert.deepStrictEqual(restored.segments, path.segments);
                assert.equal(warn.mock.callCount(), 0);
            });
        }
    }
});

describe('パスと既存の5種の混在の往復', () => {
    /**
     * 既存の5種とパス（開いた・閉じた）が混在する図形を作る。
     * @returns {object[]} 図形の配列（id は shape-1〜shape-7）
     */
    function makeMixedWithPaths() {
        const rect = ShapeFactory.create('rect', 10, 10, 90, 60);
        const openPath = makePath(PATH_POINTS, false, '#112233', 4);
        openPath.setVertex(2, 150, 120);
        const line = new Line(10, 20, 110, 70);
        const closedPath = makePath(PATH_POINTS, true);
        closedPath.translate(30, -10);
        const circle = ShapeFactory.create('circle', 50, 50, 80, 20);
        const curve = makeBezierLine(0, 0, 100, 40);
        const arc = ShapeFactory.create('arc', 50, 50, 80, 20);
        const shapes = [rect, openPath, line, closedPath, circle, curve, arc];
        shapes.forEach((s, i) => { s.id = `shape-${i + 1}`; });
        return shapes;
    }

    for (const route of ROUTES) {
        it(`描画順（type の並び）・id・各図形の内容が保たれる（${route.name}）`, (t) => {
            const warn = silenceWarn(t);
            const shapes = makeMixedWithPaths();
            const result = route.run(shapes);
            assertRestoredWithPaths(result, shapes);
            assert.deepStrictEqual(
                result.shapes.map((s) => s.type),
                ['rect', 'path', 'line', 'path', 'circle', 'path', 'arc'],
            );
            assert.deepStrictEqual(
                result.shapes.map((s) => s.id),
                ['shape-1', 'shape-2', 'shape-3', 'shape-4', 'shape-5', 'shape-6', 'shape-7'],
            );
            assert.deepStrictEqual(result.shapes.map((s) => s.closed), [undefined, false, undefined, true, undefined, false, undefined]);
            assert.equal(warn.mock.callCount(), 0);
        });
    }
});

describe('塗り・線なしの往復（作業データの版5）', () => {
    /** 自分自身と交差する閉じたパス（五角形の星形）の頂点。 */
    const STAR_POINTS = [
        { x: 50, y: 0 }, { x: 80, y: 95 }, { x: 0, y: 36 }, { x: 100, y: 36 }, { x: 20, y: 95 },
    ];

    /**
     * 塗り・線なしを含む図形を作る。
     * @returns {object[]} 図形の配列（id は shape-1〜shape-9）
     */
    function makeFillStrokeShapes() {
        const shapes = [
            new Rect(10, 10, 90, 60, '#112233', 3, '#ff0000'),
            new Ellipse(50, 50, 80, 20, 'circle', null, 2, '#00ff00'),
            makeFilledPath(PATH_POINTS, true, null, 2, '#0000ff'),
            makeFilledPath(STAR_POINTS, true, '#000000', 2, '#ffff00'),
            new Line(0, 0, 50, 50, '#123456', 2, '#abcdef'),
            makeBezierLine(0, 0, 100, 40, '#654321', 4, '#fedcba'),
            new Ellipse(50, 50, 80, 20, 'arc', '#778899', 2, '#112233'),
            makeFilledPath(PATH_POINTS, false, '#445566', 2, '#778899'),
            new Line(5, 5, 60, 80, null, 2, null),
        ];
        shapes.forEach((s, i) => { s.id = `shape-${i + 1}`; });
        return shapes;
    }

    /**
     * 塗りを指定してパスを作る。
     * @param {{x: number, y: number}[]} points - 頂点の並び
     * @param {boolean} closed - 閉じているか
     * @param {(string|null)} strokeColor - 線の色（nullは線なし）
     * @param {number} strokeWidth - 線の太さ
     * @param {(string|null)} fillColor - 塗りの色（nullは塗りなし）
     * @returns {Path} パス
     */
    function makeFilledPath(points, closed, strokeColor, strokeWidth, fillColor) {
        return new Path(points, closed, strokeColor, strokeWidth, fillColor);
    }

    /**
     * 復元した図形の fillColor・strokeColor・strokeWidth が元と同じであることを明示的に比べる。
     * @param {object} result - デシリアライズの結果
     * @param {object[]} shapes - 元の図形の配列
     * @returns {void}
     */
    function assertStyles(result, shapes) {
        assert.equal(result.shapes.length, shapes.length);
        shapes.forEach((shape, i) => {
            assert.equal(result.shapes[i].fillColor, shape.fillColor);
            assert.equal(result.shapes[i].strokeColor, shape.strokeColor);
            assert.equal(result.shapes[i].strokeWidth, shape.strokeWidth);
            assert.equal(result.shapes[i].toJSON().fillColor, shape.fillColor);
            assert.equal(result.shapes[i].toJSON().strokeColor, shape.strokeColor);
        });
    }

    for (const route of ROUTES) {
        it(`塗り・線なしを含む図形が元どおりに戻る（${route.name}）`, (t) => {
            const warn = silenceWarn(t);
            const shapes = makeFillStrokeShapes();
            const result = route.run(shapes);
            assertRestoredWithPaths(result, shapes);
            assertStyles(result, shapes);
            assert.deepStrictEqual(
                result.shapes.map((s) => s.fillColor),
                ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#abcdef', '#fedcba', '#112233', '#778899', null],
            );
            assert.deepStrictEqual(
                result.shapes.map((s) => s.strokeColor),
                ['#112233', null, null, '#000000', '#123456', '#654321', '#778899', '#445566', null],
            );
            assert.equal(warn.mock.callCount(), 0);
        });

        it(`塗れない形の fillColor も保持される（${route.name}）`, (t) => {
            const warn = silenceWarn(t);
            const shapes = makeFillStrokeShapes();
            const result = route.run(shapes);
            const unfillable = result.shapes.filter((s) => !s.isClosedOutline());
            assert.deepStrictEqual(unfillable.map((s) => s.type), ['line', 'path', 'arc', 'path', 'line']);
            assert.deepStrictEqual(
                unfillable.map((s) => s.fillColor),
                ['#abcdef', '#fedcba', '#112233', '#778899', null],
            );
            assert.equal(warn.mock.callCount(), 0);
        });

        it(`自分自身と交差する閉じたパスの塗りが保たれる（${route.name}）`, (t) => {
            const warn = silenceWarn(t);
            const star = makeFilledPath(STAR_POINTS, true, '#000000', 2, '#ffff00');
            star.id = 'star-1';
            const result = route.run([star]);
            assertRestoredWithPaths(result, [star]);
            assert.equal(result.shapes[0].fillColor, '#ffff00');
            assert.equal(result.shapes[0].isClosedOutline(), true);
            assert.equal(warn.mock.callCount(), 0);
        });

        it(`線なしで塗りなしの直線も受理され元どおりに戻る（${route.name}）`, (t) => {
            const warn = silenceWarn(t);
            const line = new Line(5, 5, 60, 80, null, 2, null);
            line.id = 'line-1';
            const result = route.run([line]);
            assertRestoredWithPaths(result, [line]);
            assert.equal(result.shapes[0].strokeColor, null);
            assert.equal(result.shapes[0].fillColor, null);
            assert.equal(warn.mock.callCount(), 0);
        });
    }

    it('serializeの version が 5 である', (t) => {
        silenceWarn(t);
        assert.equal(DocumentSerializer.serialize(makeFillStrokeShapes()).version, 9);
        assert.equal(JSON.parse(DocumentSerializer.serializeToString(makeFillStrokeShapes())).version, 9);
    });
});

describe('ヒゲが一直線でない点を含むパスの往復（Phase 09-02a）', () => {
    const points = [{ x: 0, y: 0 }, { x: 100, y: 20 }, { x: 150, y: 100 }, { x: 40, y: 120 }];
    const states = [
        { name: '開いたパス', build: () => new Path(points, false, '#102030', 3, null, curveSegments(points, false, true, [false, true, true, false])) },
        { name: '閉じたパス', build: () => new Path(points, true, '#102030', 3, '#ffcc00', curveSegments(points, true, true, [true, false, true, false])) },
    ];
    for (const state of states) {
        for (const route of ROUTES) {
            it(`${state.name}のヒゲ（区間の値）が保たれる（${route.name}）`, (t) => {
                const warn = silenceWarn(t);
                const path = state.build();
                path.id = 'path-1';
                assert.ok(path.segments.every((segment) => segment.kind === 'bezier'));
                const result = route.run([path]);
                assertRestoredWithPaths(result, [path]);
                assert.deepStrictEqual(result.shapes[0].segments, path.segments);
                assert.equal('corners' in result.shapes[0].toJSON(), false);
                assert.equal(warn.mock.callCount(), 0);
            });
        }
    }

    it('パスの作業データには corners が出ない', () => {
        const path = new Path(points, false, '#102030', 3, null, curveSegments(points, false));
        path.id = 'path-1';
        const doc = DocumentSerializer.serialize([path]);
        assert.equal('corners' in doc.shapes[0], false);
    });
});

describe('曲線の区間を持つパスの往復（Phase 09-02b）', () => {
    /**
     * 引っ張る点をつけた曲線の区間（`'bezier'`）と直線の区間を並べたパスを直接作る。
     * @param {Array<{x: number, y: number}>} points - 頂点
     * @param {boolean} closed - 閉じるか
     * @param {string[]} kinds - 区間ごとの種類（`'bezier'`か`'line'`）
     * @param {string|null} fillColor - 塗りの色
     * @returns {Path} idを付けたパス
     */
    const curvedPath = (points, closed, kinds, fillColor = null) => {
        const segments = kinds.map((kind, index) => {
            if (kind === 'line') return 'line';
            const a = points[index];
            const b = points[(index + 1) % points.length];
            return {
                kind: 'bezier',
                control1: { x: a.x + (b.x - a.x) / 3, y: a.y + (b.y - a.y) / 3 - 10 },
                control2: { x: a.x + (b.x - a.x) * 2 / 3, y: a.y + (b.y - a.y) * 2 / 3 - 10 },
            };
        });
        const path = new Path(points, closed, '#102030', 3, fillColor, segments);
        path.id = 'switched-1';
        return path;
    };

    const openPoints = [{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 120, y: 60 }, { x: 120, y: 120 }];
    const states = [
        {
            name: '曲線と直線の区間を持つ開いたパス',
            build: () => curvedPath(openPoints, false, ['bezier', 'bezier', 'line']),
        },
        {
            name: '閉じた塗りありの曲線のパス（終点→始点の区間を含む）',
            build: () => curvedPath(openPoints, true, ['bezier', 'bezier', 'bezier', 'bezier'], '#ffcc00'),
        },
        {
            name: '曲線の区間1つだけのパス',
            build: () => curvedPath([{ x: 0, y: 0 }, { x: 30, y: 60 }], false, ['bezier']),
        },
        {
            name: '直線の区間1つだけのパス',
            build: () => curvedPath([{ x: 0, y: 0 }, { x: 90, y: 30 }], false, ['line']),
        },
    ];

    for (const state of states) {
        for (const route of ROUTES) {
            it(`${state.name}が保たれる（${route.name}）`, (t) => {
                const warn = silenceWarn(t);
                const shape = state.build();
                if (shape.type === 'path') {
                    assert.equal('corners' in shape.toJSON(), false);
                }
                const result = route.run([shape]);
                assertRestoredWithPaths(result, [shape]);
                assert.deepStrictEqual(result.shapes[0].toJSON(), shape.toJSON());
                assert.equal(warn.mock.callCount(), 0);
            });
        }
    }

    it('作業データの版は5のまま・図形データのキーは名前・表示・ロックのほかに増えない', () => {
        const path = curvedPath(openPoints, false, ['bezier', 'bezier', 'line']);
        const doc = DocumentSerializer.serialize([path]);
        assert.equal(doc.version, 9);
        assert.deepStrictEqual(Object.keys(doc.shapes[0]), [
            'type', 'id', 'points', 'closed', 'segments', 'strokeColor', 'strokeWidth', 'fillColor',
            'name', 'visible', 'locked',
        ]);
    });
});

describe('曲がり方を持つ区間を含むパスの往復（Phase 09-03a）', () => {
    const points = [{ x: 0, y: 0 }, { x: 60, y: 40 }, { x: 120, y: 0 }, { x: 160, y: 50 }];
    /**
     * 曲がり方を持つ区間の指定を作る。
     * @param {number} c1x - control1のx
     * @param {number} c1y - control1のy
     * @param {number} c2x - control2のx
     * @param {number} c2y - control2のy
     * @returns {{kind: string, control1: object, control2: object}} 区間の指定
     */
    const bez = (c1x, c1y, c2x, c2y) => ({ kind: 'bezier', control1: { x: c1x, y: c1y }, control2: { x: c2x, y: c2y } });
    const states = [
        {
            name: '開いたパス',
            build: () => new Path(points, false, '#102030', 3, null, [bez(10, 30, 40, 50), 'line', bez(130, 20, 150, 60)]),
        },
        {
            name: '閉じた塗りありのパス',
            build: () => new Path(points, true, '#102030', 3, '#ffcc00', [bez(10, 30, 40, 50), 'line', bez(130, 20, 150, 60), 'line']),
        },
        {
            name: '直線・曲線・曲がり方を持つ区間が混ざったパス',
            build: () => new Path(points, false, '#102030', 3, null, ['line', curveSegments(points, false, ['line', 'bezier', 'line'])[1], bez(130, 20, 150, 60)]),
        },
        {
            name: '曲線の区間が続くパス（ヒゲが一直線でない点を含む）',
            build: () => {
                const through = curveSegments(points, false, ['line', 'bezier', 'bezier'], [false, true, false, false]);
                return new Path(points, false, '#102030', 3, null, [bez(10, 30, 40, 50), through[1], through[2]]);
            },
        },
    ];
    for (const state of states) {
        for (const route of ROUTES) {
            it(`${state.name}が保たれる（${route.name}）`, (t) => {
                const warn = silenceWarn(t);
                const path = state.build();
                path.id = 'path-1';
                assert.ok(path.segments.some((segment) => segment.kind === 'bezier'));
                const result = route.run([path]);
                assertRestoredWithPaths(result, [path]);
                assert.deepStrictEqual(result.shapes[0].toJSON(), path.toJSON());
                assert.deepStrictEqual(result.shapes[0].segments, path.segments);
                assert.equal(warn.mock.callCount(), 0);
            });
        }
    }

    it('曲線のパスと直線を結合した結果が往復で保たれ、作業データの版は9のまま', (t) => {
        const warn = silenceWarn(t);
        const curve = makeBezierLine(0, 0, 60, 0);
        curve.id = 'c-1';
        const line = new Line(60, 0, 100, 20);
        line.id = 'l-1';
        const plan = planJoin([curve, line], 0);
        assert.notEqual(plan, null);
        const joined = plan.path;
        joined.id = 'joined-1';
        assert.deepStrictEqual(joined.toJSON().segments.map((s) => s.kind), ['bezier', 'line']);
        for (const route of ROUTES) {
            const result = route.run([joined]);
            assertRestoredWithPaths(result, [joined]);
            assert.deepStrictEqual(result.shapes[0].toJSON(), joined.toJSON());
        }
        assert.equal(DocumentSerializer.serialize([joined]).version, 9);
        assert.equal(JSON.parse(DocumentSerializer.serializeToString([joined])).version, 9);
        assert.equal(warn.mock.callCount(), 0);
    });
});

/**
 * 弧と直線などを`planJoin`で結合した結果のパスを作る（弧は中心(100,200)・横の半径60・縦の半径30。左端(40,200)・右端(160,200)）。
 * @param {object[]} shapes - 結合する図形（基準の線Aが先頭）
 * @param {string} id - 結果のパスに付けるid
 * @returns {Path} 結合した結果のパス
 */
function joinForArcRoundtrip(shapes, id) {
    shapes.forEach((shape, i) => {
        shape.id = `src-${i}`;
    });
    const plan = planJoin(shapes, 0);
    assert.notEqual(plan, null);
    plan.path.id = id;
    return plan.path;
}

describe('弧を結合した結果の往復（Phase 09-03b）', () => {
    const states = [
        {
            name: '弧と直線を結合した開いたパス',
            build: () => joinForArcRoundtrip(
                [new Ellipse(100, 200, 160, 230, 'arc', '#102030', 3), new Line(160, 200, 220, 220, '#102030', 3)],
                'arc-line',
            ),
            kinds: ['bezier', 'bezier', 'line'],
            closed: false,
        },
        {
            name: '半月形の閉じた塗りありのパス',
            build: () => {
                const open = joinForArcRoundtrip(
                    [new Ellipse(100, 200, 160, 230, 'arc', '#102030', 3, '#ffcc00'), new Line(160, 200, 40, 200, '#102030', 3)],
                    'half-moon',
                );
                const closedPlan = planJoin([open], 0);
                assert.notEqual(closedPlan, null);
                return closedPlan.path;
            },
            kinds: ['bezier', 'bezier', 'line'],
            closed: true,
        },
        {
            name: '弧2本を結合したパス',
            build: () => joinForArcRoundtrip(
                [new Ellipse(100, 200, 160, 230, 'arc', '#102030', 3), new Ellipse(220, 200, 280, 230, 'arc', '#102030', 3)],
                'arc-arc',
            ),
            kinds: ['bezier', 'bezier', 'bezier', 'bezier'],
            closed: false,
        },
    ];
    for (const state of states) {
        for (const route of ROUTES) {
            it(`${state.name}が保たれ、作業データの版は5のまま（${route.name}）`, (t) => {
                const warn = silenceWarn(t);
                const path = state.build();
                path.id = 'joined-arc';
                assert.deepStrictEqual(path.segments.map((s) => s.kind), state.kinds);
                assert.equal(path.closed, state.closed);
                const result = route.run([path]);
                assertRestoredWithPaths(result, [path]);
                assert.deepStrictEqual(result.shapes[0].toJSON(), path.toJSON());
                assert.deepStrictEqual(result.shapes[0].segments, path.segments);
                assert.equal(DocumentSerializer.serialize([path]).version, 9);
                assert.equal(warn.mock.callCount(), 0);
            });
        }
    }
});

describe('拡大縮小（createTransformed）した図形の往復（Phase 10-01）', () => {
    /** 変換。点(x, y)→(-2x + 100, -0.5y + 50)（左右・上下の裏返しを含む）。 */
    const TRANSFORM = { a: -2, b: 0, c: 0, d: -0.5, e: 100, f: 50 };

    /**
     * 6種の図形を作って変換を当てた新しい図形を、直線・曲線・矩形・円・弧・パスの順で返す。
     * @returns {object[]} 変換後の図形（id は L1・C1・R1・E1・E2・P1）
     */
    function makeTransformedShapes() {
        const line = new Line(10, 20, 30, 40, '#ff0000', 4);
        const bentLine = new Path(
            [{ x: 0, y: 0 }, { x: 100, y: 40 }], false, '#00ff00', 2, null,
            [{ kind: 'bezier', control1: { x: 30, y: -80 }, control2: { x: 70, y: 120 } }],
        );
        const rect = new Rect(10, 10, 90, 60, '#112233', 6, '#ff0000');
        const circle = new Ellipse(50, 50, 80, 20, 'circle', '#0000ff', 2, '#00ff00');
        const arc = new Ellipse(50, 50, 80, 20, 'arc', '#778899', 2);
        const bezier = { kind: 'bezier', control1: { x: 120, y: 30 }, control2: { x: 120, y: 70 } };
        const path = new Path(
            [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }],
            true, '#102030', 4, '#ffcc00', ['line', bezier, 'line', 'line'],
        );
        const sources = [line, bentLine, rect, circle, arc, path];
        sources.forEach((s, i) => { s.id = ['L1', 'C1', 'R1', 'E1', 'E2', 'P1'][i]; });
        return sources.map((s) => s.createTransformed(TRANSFORM));
    }

    /** 変換後の図形の作業データ（手計算の固定値）。 */
    const EXPECTED_JSON = [
        {
            type: 'line', id: 'L1', points: [{ x: 80, y: 40 }, { x: 40, y: 30 }],
            strokeColor: '#ff0000', strokeWidth: 4, fillColor: null,
        },
        {
            type: 'path', id: 'C1', points: [{ x: 100, y: 50 }, { x: -100, y: 30 }], closed: false,
            segments: [{ kind: 'bezier', control1: { x: 40, y: 90 }, control2: { x: -40, y: -10 } }],
            strokeColor: '#00ff00', strokeWidth: 2, fillColor: null,
        },
        {
            type: 'rect', id: 'R1', points: [{ x: 80, y: 45 }, { x: -80, y: 45 }, { x: -80, y: 20 }, { x: 80, y: 20 }],
            strokeColor: '#112233', strokeWidth: 6, fillColor: '#ff0000',
        },
        {
            type: 'circle', id: 'E1',
            points: [{ x: 0, y: 25 }, { x: -60, y: 25 }, { x: 0, y: 40 }, { x: -60, y: 25 }, { x: -60, y: 25 }],
            strokeColor: '#0000ff', strokeWidth: 2, fillColor: '#00ff00',
        },
        {
            type: 'arc', id: 'E2',
            points: [{ x: 0, y: 25 }, { x: -60, y: 25 }, { x: 0, y: 40 }, { x: 60, y: 25 }, { x: -60, y: 25 }],
            strokeColor: '#778899', strokeWidth: 2, fillColor: null,
        },
        {
            type: 'path', id: 'P1',
            points: [{ x: 100, y: 50 }, { x: -100, y: 50 }, { x: -100, y: 0 }, { x: 100, y: 0 }], closed: true,
            segments: [
                { kind: 'line' },
                { kind: 'bezier', control1: { x: -140, y: 35 }, control2: { x: -140, y: 15 } },
                { kind: 'line' },
                { kind: 'line' },
            ],
            strokeColor: '#102030', strokeWidth: 4, fillColor: '#ffcc00',
        },
    ];

    it('変換後の図形の作業データが固定の値になる（往復の前提）', () => {
        const shapes = makeTransformedShapes();
        assert.deepStrictEqual(shapes.map((s) => s.toJSON()), EXPECTED_JSON);
    });

    for (const route of ROUTES) {
        it(`6種それぞれが元と同じ図形に戻り、作業データが固定の値のまま（${route.name}）`, (t) => {
            const warn = silenceWarn(t);
            const shapes = makeTransformedShapes();
            shapes.forEach((shape) => {
                const result = route.run([shape]);
                assertRestoredWithPaths(result, [shape]);
            });
            const result = route.run(shapes);
            assertRestoredWithPaths(result, shapes);
            assert.deepStrictEqual(result.shapes.map((s) => s.toJSON()), EXPECTED_JSON);
            assert.deepStrictEqual(result.shapes.map((s) => s.type), ['line', 'path', 'rect', 'circle', 'arc', 'path']);
            assert.deepStrictEqual(result.shapes.map((s) => s.id), ['L1', 'C1', 'R1', 'E1', 'E2', 'P1']);
            assert.equal(warn.mock.callCount(), 0);
        });
    }

    it('円は楕円（横60・縦15）、弧は上下・左右に裏返った弧（下半分）として復元され、角度は種別から決まる', (t) => {
        silenceWarn(t);
        const result = roundTripByObject(makeTransformedShapes());
        const circle = result.shapes[3];
        const arc = result.shapes[4];
        assert.equal(circle.startAngle, 0);
        assert.equal(circle.endAngle, 2 * Math.PI);
        assert.equal(arc.startAngle, Math.PI);
        assert.equal(arc.endAngle, 2 * Math.PI);
        assert.deepStrictEqual(circle.toDrawElement().radiusX, 60);
        assert.deepStrictEqual(circle.toDrawElement().radiusY, 15);
        assert.deepStrictEqual([arc.toDrawElement().x, arc.toDrawElement().y], [0, 25]);
    });

    it('復元したパスの曲がり方を持つ区間・描画要素が変換後のまま保たれる', (t) => {
        silenceWarn(t);
        const path = roundTripByString(makeTransformedShapes()).shapes[5];
        assert.deepStrictEqual(path.segments[1], { kind: 'bezier', control1: { x: -140, y: 35 }, control2: { x: -140, y: 15 } });
        assert.deepStrictEqual(path.toDrawElement().segments[1], {
            kind: 'cubic', control1: { x: -140, y: 35 }, control2: { x: -140, y: 15 },
        });
    });

    it('変換後の図形の作業データは版5で、図形データのキーが名前・表示・ロックのほかに増えない', (t) => {
        silenceWarn(t);
        const doc = DocumentSerializer.serialize(makeTransformedShapes());
        assert.equal(doc.version, 9);
        assert.deepStrictEqual(doc.shapes.map((s) => Object.keys(s)), [
            ['type', 'id', 'points', 'strokeColor', 'strokeWidth', 'fillColor', 'name', 'visible', 'locked'],
            ['type', 'id', 'points', 'closed', 'segments', 'strokeColor', 'strokeWidth', 'fillColor', 'name', 'visible', 'locked'],
            ['type', 'id', 'points', 'strokeColor', 'strokeWidth', 'fillColor', 'name', 'visible', 'locked'],
            ['type', 'id', 'points', 'strokeColor', 'strokeWidth', 'fillColor', 'name', 'visible', 'locked'],
            ['type', 'id', 'points', 'strokeColor', 'strokeWidth', 'fillColor', 'name', 'visible', 'locked'],
            ['type', 'id', 'points', 'closed', 'segments', 'strokeColor', 'strokeWidth', 'fillColor', 'name', 'visible', 'locked'],
        ]);
    });

    it('復元した図形を動かしても変換後の図形が変わらない', (t) => {
        silenceWarn(t);
        const shapes = makeTransformedShapes();
        const result = roundTripByObject(shapes);
        result.shapes.forEach((s) => s.translate(30, 40));
        assert.deepStrictEqual(shapes.map((s) => s.toJSON()), EXPECTED_JSON);
    });
});

describe('回した図形の往復（Phase 10-02）', () => {
    /**
     * 回した5種の図形（円・弧・矩形・直線・パス）を作る。
     * @param {{a: number, b: number, c: number, d: number, e: number, f: number}} transform - 当てる変換
     * @returns {object[]} 変換後の図形
     */
    function makeRotatedShapes(transform) {
        const sources = [
            new Ellipse(100, 100, 130, 140, 'circle', '#102030', 3, '#aabbcc'),
            new Ellipse(100, 100, 130, 140, 'arc', '#102030', 3),
            ShapeFactory.create('rect', 10, 20, 70, 50),
            new Line(0, 0, 40, 30),
            new Path([{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 40, y: 30 }], false, '#102030', 3),
        ];
        sources.forEach((s, i) => { s.id = `r-${i}`; });
        return sources.map((s) => s.createTransformed(transform));
    }

    const ROTATIONS = [
        { name: '90度', transform: { a: 0, b: 1, c: -1, d: 0, e: 150, f: -20 } },
        { name: '30度', transform: { a: Math.cos(Math.PI / 6), b: Math.sin(Math.PI / 6), c: -Math.sin(Math.PI / 6), d: Math.cos(Math.PI / 6), e: 12.5, f: 7.25 } },
    ];

    for (const rotation of ROTATIONS) {
        for (const route of ROUTES) {
            it(`${rotation.name}回した円・弧・矩形・直線・パスの作業データの往復（${route.name}）`, (t) => {
                const warn = silenceWarn(t);
                const shapes = makeRotatedShapes(rotation.transform);
                const result = route.run(shapes);
                assert.equal(result.ok, true);
                assert.deepStrictEqual(result.skipped, []);
                assert.equal(result.shapes.length, shapes.length);
                result.shapes.forEach((restored, i) => {
                    assert.notStrictEqual(restored, shapes[i]);
                    assert.equal(restored.constructor, shapes[i].constructor);
                    assert.deepStrictEqual(restored.toJSON(), shapes[i].toJSON());
                });
                assert.deepStrictEqual(result.shapes.map((s) => s.toDrawElement()), shapes.map((s) => s.toDrawElement()));
                assert.equal(warn.mock.callCount(), 0);
            });
        }
    }

    it('回した円・弧はserializeの版5のまま読み込み時に点を変えない', (t) => {
        silenceWarn(t);
        const shapes = makeRotatedShapes(ROTATIONS[1].transform).slice(0, 2);
        const doc = DocumentSerializer.serialize(shapes);
        assert.equal(doc.version, 9);
        const result = DocumentSerializer.deserialize(structuredClone(doc));
        assert.deepStrictEqual(result.shapes.map((s) => s.toJSON().points), doc.shapes.map((s) => s.points));
    });
});

describe('線の位置の往復（作業データの版6）', () => {
    /**
     * 線の位置を指定した閉じた図形（四角・円・閉じたパス）を作る。
     * @param {string} position - 'inside'|'center'|'outside'
     * @returns {object[]} 図形インスタンス3つ
     */
    function makePositionedShapes(position) {
        const triangle = [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 20, y: 30 }];
        return [
            new Rect(0, 0, 40, 30, '#112233', 4, '#ffffff', position),
            new Ellipse(0, 0, 40, 30, 'circle', '#112233', 4, null, position),
            new Path(triangle, true, '#112233', 4, null, undefined, position),
        ];
    }

    ['inside', 'outside'].forEach((position) => {
        it(`${position}の四角・円・閉じたパスは出力にstrokePositionがあり、読み込みで保たれる`, () => {
            const shapes = makePositionedShapes(position);
            const doc = DocumentSerializer.serialize(shapes);
            doc.shapes.forEach((element) => assert.equal(element.strokePosition, position));
            const result = DocumentSerializer.deserialize(structuredClone(doc));
            assertRestoredWithPaths(result, shapes);
            assert.deepStrictEqual(result.shapes.map((s) => s.strokePosition), [position, position, position]);
            const viaString = DocumentSerializer.deserializeFromString(DocumentSerializer.serializeToString(shapes));
            assert.deepStrictEqual(viaString.shapes.map((s) => s.strokePosition), [position, position, position]);
        });
    });

    it('中央の図形の要素にstrokePositionのキーが無く、読み込みで中央に戻る', () => {
        const shapes = makePositionedShapes('center');
        const doc = DocumentSerializer.serialize(shapes);
        doc.shapes.forEach((element) => assert.equal(Object.hasOwn(element, 'strokePosition'), false));
        const result = DocumentSerializer.deserialize(structuredClone(doc));
        assert.deepStrictEqual(result.shapes.map((s) => s.strokePosition), ['center', 'center', 'center']);
    });

    it('内側の図形の要素ではstrokePositionがstrokeWidthの直後・fillColorの前に並ぶ', () => {
        const [rect] = DocumentSerializer.serialize(makePositionedShapes('inside')).shapes;
        const keys = Object.keys(rect);
        assert.equal(keys.indexOf('strokePosition'), keys.indexOf('strokeWidth') + 1);
        assert.ok(keys.indexOf('strokePosition') < keys.indexOf('fillColor'));
    });
});

describe('線の端・角の往復（作業データの版6）', () => {
    /**
     * 端・角を指定した5種類の図形（閉じた図形の端・開いた線の角も含む）を作る。
     * @param {{strokeCap: string, strokeJoin: string}} capJoin - 端・角
     * @returns {object[]} 図形インスタンス5つ（line・曲線のパス・rect・circle・closed path）
     */
    function makeCapJoinShapes(capJoin) {
        const triangle = [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 20, y: 30 }];
        return [
            new Line(0, 0, 30, 20, '#112233', 4, null, capJoin),
            makeBezierLine(0, 0, 30, 20, '#112233', 4, null, capJoin),
            new Rect(0, 0, 40, 30, '#112233', 4, '#ffffff', 'center', capJoin),
            new Ellipse(0, 0, 40, 30, 'circle', '#112233', 4, null, 'center', capJoin),
            new Path(triangle, true, '#112233', 4, null, undefined, 'center', capJoin),
        ];
    }

    it('初期値でない端・角は出力にキーがあり、読み込みで保たれる（オブジェクト層・文字列層）', () => {
        const shapes = makeCapJoinShapes({ strokeCap: 'square', strokeJoin: 'bevel' });
        const doc = DocumentSerializer.serialize(shapes);
        doc.shapes.forEach((element) => {
            assert.equal(element.strokeCap, 'square');
            assert.equal(element.strokeJoin, 'bevel');
        });
        const result = DocumentSerializer.deserialize(structuredClone(doc));
        assert.equal(result.ok, true);
        assert.deepStrictEqual(result.skipped, []);
        result.shapes.forEach((s, i) => assert.deepStrictEqual(s.toJSON(), shapes[i].toJSON()));
        const viaString = DocumentSerializer.deserializeFromString(DocumentSerializer.serializeToString(shapes));
        assert.deepStrictEqual(viaString.shapes.map((s) => [s.strokeCap, s.strokeJoin]), shapes.map(() => ['square', 'bevel']));
    });

    it('丸い端・丸い角も保たれる', () => {
        const shapes = makeCapJoinShapes({ strokeCap: 'round', strokeJoin: 'round' });
        const result = DocumentSerializer.deserialize(structuredClone(DocumentSerializer.serialize(shapes)));
        assert.deepStrictEqual(result.shapes.map((s) => [s.strokeCap, s.strokeJoin]), shapes.map(() => ['round', 'round']));
    });

    it('フォルダの中の図形の端・角も保たれる', () => {
        const [shape] = makeCapJoinShapes({ strokeCap: 'round', strokeJoin: 'bevel' });
        shape.id = 's1';
        const item = { kind: 'shape', shape, name: 's1', visible: true, locked: false };
        const group = { kind: 'group', id: 'g1', name: 'g1', visible: true, locked: false, children: [item] };
        const result = DocumentSerializer.deserialize(structuredClone(DocumentSerializer.serialize([group])));
        assert.equal(result.ok, true);
        assert.deepStrictEqual(result.shapes.map((s) => [s.strokeCap, s.strokeJoin]), [['round', 'bevel']]);
    });

    it('初期値の図形の要素にstrokeCap・strokeJoinのキーが無く、読み込みで初期値に戻る', () => {
        const shapes = makeCapJoinShapes({});
        const doc = DocumentSerializer.serialize(shapes);
        doc.shapes.forEach((element) => {
            assert.equal(Object.hasOwn(element, 'strokeCap'), false);
            assert.equal(Object.hasOwn(element, 'strokeJoin'), false);
        });
        const result = DocumentSerializer.deserialize(structuredClone(doc));
        assert.deepStrictEqual(result.shapes.map((s) => [s.strokeCap, s.strokeJoin]), shapes.map(() => ['butt', 'miter']));
    });

    it('キーの並びはstrokePositionの後・fillColorの前', () => {
        const triangle = [{ x: 0, y: 0 }, { x: 40, y: 0 }, { x: 20, y: 30 }];
        const path = new Path(triangle, true, '#112233', 4, null, undefined, 'inside', { strokeCap: 'round', strokeJoin: 'round' });
        const [element] = DocumentSerializer.serialize([path]).shapes;
        const keys = Object.keys(element);
        assert.equal(keys.indexOf('strokeCap'), keys.indexOf('strokePosition') + 1);
        assert.equal(keys.indexOf('strokeJoin'), keys.indexOf('strokeCap') + 1);
        assert.ok(keys.indexOf('strokeJoin') < keys.indexOf('fillColor'));
    });

    it('版6で端・角のキーを持たない作業データを読むと初期値になる', () => {
        const doc = DocumentSerializer.serialize(makeCapJoinShapes({}));
        assert.equal(doc.version, 9);
        const result = DocumentSerializer.deserialize(structuredClone(doc));
        assert.equal(result.ok, true);
        assert.deepStrictEqual(result.shapes.map((s) => [s.strokeCap, s.strokeJoin]), doc.shapes.map(() => ['butt', 'miter']));
    });

    it('受理しない値（Round）の図形は読み飛ばしの記録に入り、ほかの図形は読める', (t) => {
        silenceWarn(t);
        const doc = DocumentSerializer.serialize(makeCapJoinShapes({ strokeCap: 'square', strokeJoin: 'bevel' }));
        doc.shapes[0].strokeCap = 'Round';
        doc.shapes[1].strokeJoin = null;
        const result = DocumentSerializer.deserialize(structuredClone(doc));
        assert.equal(result.ok, true);
        assert.equal(result.skipped.length, 2);
        assert.equal(result.shapes.length, 3);
    });
});
