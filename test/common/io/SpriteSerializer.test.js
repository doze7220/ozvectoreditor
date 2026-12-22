/**
 * 責務: SpriteSerializerが組み立てるスプライトデータ（描画要素・外枠・source・JSON文字列化）の中身を、公開APIのみを通して検証する。
 * 拡大縮小（createTransformed）した全図形の種類の書き出し（描画要素・外枠）、描画要素の線の位置（キーの有無と並び・外枠の広がり・resolveElementStrokePosition）も含む。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SpriteSerializer, DEFAULT_STROKE_WIDTH, resolveElementStrokePosition, resolveElementStrokeCap, resolveElementStrokeJoin } from '../../../js/common/io/SpriteSerializer.js';
import { DocumentSerializer } from '../../../js/common/io/DocumentSerializer.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Path } from '../../../js/common/shapes/Path.js';
import { cubicBezierPoint } from '../../../js/common/shapes/ShapeGeometry.js';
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

/**
 * 図形へ文字列のidを代入して返す。
 * @param {object} shape - 図形
 * @param {string} id - 代入するid
 * @returns {object} 同じ図形
 */
function withId(shape, id) {
    shape.id = id;
    return shape;
}

/**
 * 外枠の4値を許容誤差つきで比べる。
 * @param {object} actual - 実際の外枠
 * @param {{minX: number, minY: number, maxX: number, maxY: number}} expected - 期待する外枠
 * @param {number} [tolerance=1e-9] - 許容誤差
 * @returns {void}
 */
function assertBoundsClose(actual, expected, tolerance = 1e-9) {
    assert.deepEqual(Object.keys(actual), ['minX', 'minY', 'maxX', 'maxY']);
    for (const key of ['minX', 'minY', 'maxX', 'maxY']) {
        assert.ok(Math.abs(actual[key] - expected[key]) <= tolerance, `${key}: ${actual[key]} != ${expected[key]}`);
    }
}

/**
 * 前の版のJSにある2次ベジェの描画要素（`kind: 'quadratic'`）だけを返す、外枠の計算用の図形の代わりを作る。
 * 今のエディタに2次ベジェの図形は無い（書き出さない）が、外枠の計算は前の版のJSの`quadratic`も扱うため、描画要素を直接渡して確かめる。
 * `toDrawElement`だけを持つので、`computeShapesBounds`・`computeShapesGeometryBounds`に渡せる（`serialize`には渡せない）。
 * @param {Array<{x: number, y: number}>} points - 始点・制御点・終点の3点
 * @returns {{toDrawElement: () => object}} 描画要素を返すだけの図形の代わり
 */
function makeQuadraticShape(points) {
    return {
        toDrawElement: () => ({
            kind: 'quadratic',
            points: points.map((p) => ({ ...p })),
            strokeColor: '#000000',
            strokeWidth: 2,
            fillColor: null,
        }),
    };
}

describe('SpriteSerializer.serialize: 描画要素', () => {
    it('キーの順と識別子・版を持ち、最上位にversionを持たない', () => {
        const data = SpriteSerializer.serialize([withId(new Line(0, 0, 10, 10), 'a')]);
        assert.deepEqual(Object.keys(data), ['format', 'formatVersion', 'bounds', 'elements', 'source']);
        assert.equal(data.format, 'oz-vector-editor-sprite');
        assert.equal(data.formatVersion, 8);
        assert.equal('version' in data, false);
        const work = DocumentSerializer.serialize([withId(new Line(0, 0, 10, 10), 'a')]);
        assert.deepEqual(data.source, work);
        assert.equal(work.version, 9);
        assert.equal(work.format, 'oz-vector-editor');
    });

    it('lineはpolyline（closed: false・2点）', () => {
        const line = withId(new Line(1, 2, 3, 4, '#ff0000', 5), 'L1');
        const [el] = SpriteSerializer.serialize([line]).elements;
        assert.deepEqual(Object.keys(el), ['kind', 'points', 'closed', 'strokeColor', 'strokeWidth', 'fillColor']);
        assert.deepEqual(el, {
            kind: 'polyline', points: [{ x: 1, y: 2 }, { x: 3, y: 4 }],
            closed: false, strokeColor: '#ff0000', strokeWidth: 5, fillColor: null,
        });
    });

    it('rectはpolyline（closed: true・4点をpointsの並びのまま）', () => {
        const rect = withId(new Rect(10, 20, 50, 80, '#00ff00', 3), 'R1');
        const [el] = SpriteSerializer.serialize([rect]).elements;
        assert.equal(el.kind, 'polyline');
        assert.equal(el.closed, true);
        assert.deepEqual(el.points, rect.points);
        assert.equal(el.points.length, 4);
        assert.equal(el.strokeColor, '#00ff00');
        assert.equal(el.strokeWidth, 3);
    });

    it('circleはellipse（0〜2π・closed: true）', () => {
        const circle = withId(new Ellipse(10, 20, 40, 60, 'circle', '#123456', 4), 'E1');
        const [el] = SpriteSerializer.serialize([circle]).elements;
        assert.deepEqual(Object.keys(el), [
            'kind', 'x', 'y', 'radiusX', 'radiusY', 'rotation', 'startAngle', 'endAngle', 'closed', 'strokeColor', 'strokeWidth', 'fillColor',
        ]);
        assert.equal(el.kind, 'ellipse');
        assert.equal(el.x, 10);
        assert.equal(el.y, 20);
        assert.equal(el.radiusX, 30);
        assert.equal(el.radiusY, 40);
        assert.equal(el.startAngle, 0);
        assert.equal(el.endAngle, 2 * Math.PI);
        assert.equal(el.closed, true);
        assert.equal(el.strokeColor, '#123456');
        assert.equal(el.strokeWidth, 4);
    });

    it('arcはellipse（π〜2π・closed: false）', () => {
        const arc = withId(new Ellipse(10, 20, 40, 60, 'arc'), 'E2');
        const [el] = SpriteSerializer.serialize([arc]).elements;
        assert.equal(el.kind, 'ellipse');
        assert.equal(el.startAngle, Math.PI);
        assert.equal(el.endAngle, 2 * Math.PI);
        assert.equal(el.closed, false);
    });

    it('頂点を動かした図形の位置が描画要素へ反映され、描画順が保たれる', () => {
        const line = withId(new Line(0, 0, 10, 10), 'first');
        const rect = withId(new Rect(0, 0, 5, 5), 'second');
        line.translate(3, 4);
        const data = SpriteSerializer.serialize([line, rect]);
        assert.deepEqual(data.elements.map((e) => e.closed), [false, true]);
        assert.deepEqual(data.elements[1].points[0], { x: 0, y: 0 });
        assert.deepEqual(data.elements[0].points, [{ x: 3, y: 4 }, { x: 13, y: 14 }]);
    });
});

describe('SpriteSerializer.serialize: 外枠', () => {
    it('図形0個は elements: []・bounds: null・sourceは図形0個の作業データ', () => {
        const data = SpriteSerializer.serialize([]);
        assert.deepEqual(data.elements, []);
        assert.equal(data.bounds, null);
        assert.deepEqual(DocumentSerializer.serialize([]), { format: 'oz-vector-editor', version: 9, shapes: [] });
        assert.deepEqual(data.source, { format: 'oz-vector-editor', version: 9, shapes: [] });
    });

    it('線は線の太さの半分だけ広がる', () => {
        const data = SpriteSerializer.serialize([new Line(10, 20, 30, 5, '#000000', 4)]);
        assertBoundsClose(data.bounds, { minX: 8, minY: 3, maxX: 32, maxY: 22 });
    });

    it('前の版のJSの2次ベジェ（quadratic）は制御点ではなく極値を使う', () => {
        const curve = makeQuadraticShape([{ x: 0, y: 0 }, { x: 50, y: 100 }, { x: 100, y: 0 }]);
        assertBoundsClose(SpriteSerializer.computeShapesBounds([curve]), { minX: -1, minY: -1, maxX: 101, maxY: 51 });
    });

    it('円は全周', () => {
        const data = SpriteSerializer.serialize([new Ellipse(10, 20, 40, 60, 'circle')]);
        assertBoundsClose(data.bounds, { minX: -21, minY: -21, maxX: 41, maxY: 61 });
    });

    it('弧は上半分（maxYは中心線の高さ＋太さの半分）', () => {
        const data = SpriteSerializer.serialize([new Ellipse(10, 20, 40, 60, 'arc')]);
        assertBoundsClose(data.bounds, { minX: -21, minY: -21, maxX: 41, maxY: 21 });
    });

    it('複数の図形は和を取る', () => {
        const data = SpriteSerializer.serialize([
            new Line(0, 0, 10, 10, '#000000', 2),
            new Rect(-20, 5, 30, 40, '#000000', 6),
        ]);
        assertBoundsClose(data.bounds, { minX: -23, minY: -1, maxX: 33, maxY: 43 });
    });

    it('strokeWidthがundefinedの要素は2pxで外枠を求める', () => {
        const line = new Line(0, 0, 10, 10);
        line.strokeWidth = undefined;
        const data = SpriteSerializer.serialize([line]);
        assert.equal(DEFAULT_STROKE_WIDTH, 2);
        assertBoundsClose(data.bounds, { minX: -1, minY: -1, maxX: 11, maxY: 11 });
    });

    it('未知のkindの描画要素はErrorをthrowする', () => {
        const fake = { toDrawElement: () => ({ kind: 'unknown', strokeWidth: 2 }), toJSON: () => ({}) };
        assert.throws(() => SpriteSerializer.serialize([fake]), Error);
    });
});

describe('SpriteSerializer: 作業データ・JSON・独立性', () => {
    it('作業データはDocumentSerializer.deserializeで元の図形に戻る', () => {
        const shapes = [
            withId(new Line(0, 0, 10, 10, '#111111', 3), 's1'),
            withId(new Rect(1, 2, 30, 40), 's2'),
            withId(new Ellipse(5, 5, 20, 30, 'arc'), 's3'),
        ];
        const source = DocumentSerializer.serialize(shapes);
        const result = DocumentSerializer.deserialize(source);
        assert.equal(result.ok, true);
        assert.deepEqual(result.shapes.map((s) => s.toJSON()), shapes.map((s) => s.toJSON()));
    });

    it('stringifyの結果をJSON.parseするとserializeの結果と同じ（字下げ2）', () => {
        const data = SpriteSerializer.serialize([withId(new Line(0, 0, 10, 10), 'a'), withId(new Ellipse(0, 0, 5, 5), 'b')]);
        const text = SpriteSerializer.stringify(data);
        assert.deepEqual(JSON.parse(text), data);
        assert.equal(text, JSON.stringify(data, null, 2));
        assert.ok(text.startsWith('{\n  "format"'));
    });

    it('戻り値を書き換えても図形は変わらず、引数も書き換えない', () => {
        const rect = withId(new Rect(0, 0, 10, 10), 'r');
        const line = withId(new Line(0, 0, 10, 10), 'l');
        const curve = withId(makeBezierLine(0, 0, 10, 0), 'c');
        const shapes = [rect, line, curve];
        const before = shapes.map((s) => JSON.stringify(s.toJSON()));
        const data = SpriteSerializer.serialize(shapes);
        for (const el of data.elements) {
            if (el.points) {
                el.points.push({ x: 999, y: 999 });
                el.points[0].x = 999;
            }
            el.strokeColor = '#ffffff';
        }
        assert.deepEqual(shapes.map((s) => JSON.stringify(s.toJSON())), before);
        assert.equal(shapes.length, 3);
        assert.deepEqual(shapes, [rect, line, curve]);
    });
});

describe('SpriteSerializer.checkFormat', () => {
    /**
     * checkFormatのテストで使う、IDつきの図形2個（矩形と線）を作る。
     * @returns {Array<object>} 図形の配列
     */
    const sampleShapes = () => [withId(new Rect(0, 0, 10, 10), 'r1'), withId(new Line(0, 0, 5, 5), 'l1')];

    it('serializeの戻り値とそのJSONのJSON.parseは supported（図形0個も）', () => {
        for (const shapes of [sampleShapes(), []]) {
            const data = SpriteSerializer.serialize(shapes);
            assert.equal(SpriteSerializer.checkFormat(data), 'supported');
            assert.equal(SpriteSerializer.checkFormat(JSON.parse(SpriteSerializer.stringify(data))), 'supported');
        }
    });

    it('プレーンなオブジェクトでない値・作業データ・他のformatは notSprite', () => {
        const work = DocumentSerializer.serialize(sampleShapes());
        const cases = [null, undefined, [], [1, 2], 'text', 42, true, work, { format: 'other', formatVersion: 1 }, {}];
        for (const value of cases) {
            assert.equal(SpriteSerializer.checkFormat(value), 'notSprite');
        }
    });

    it('formatVersionが範囲外・整数でない・キーが無い場合は unsupportedVersion', () => {
        const base = SpriteSerializer.serialize([]);
        const current = base.formatVersion;
        for (const formatVersion of [0, current + 1, 1.5, '1', -1, null, NaN]) {
            assert.equal(SpriteSerializer.checkFormat({ ...base, formatVersion }), 'unsupportedVersion');
        }
        const noVersion = { ...base };
        delete noVersion.formatVersion;
        assert.equal(SpriteSerializer.checkFormat(noVersion), 'unsupportedVersion');
    });

    it('bounds・elements・sourceの形は見ず、例外を投げない', () => {
        const base = SpriteSerializer.serialize([]);
        assert.equal(SpriteSerializer.checkFormat({ format: base.format, formatVersion: base.formatVersion }), 'supported');
        const weird = [Object.create(null), () => {}, Symbol('x'), 10n];
        for (const value of weird) {
            assert.doesNotThrow(() => SpriteSerializer.checkFormat(value));
        }
    });
});

/**
 * 頂点(0,0)・(100,0)・(100,100)・(0,100)のパスを作り、idを代入して返す。
 * @param {boolean} closed - 閉じたパスか
 * @param {string} id - 代入するid
 * @param {string} [strokeColor='#123456'] - 線の色
 * @param {number} [strokeWidth=4] - 線の太さ
 * @returns {Path} パス
 */
function makeSquarePath(closed, id, strokeColor = '#123456', strokeWidth = 4) {
    const points = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];
    return withId(new Path(points, closed, strokeColor, strokeWidth), id);
}

describe('SpriteSerializer.serialize: パス', () => {
    it('開いたパスはpolyline（closed: false・segmentsなし・キー順）', () => {
        const [el] = SpriteSerializer.serialize([makeSquarePath(false, 'P1')]).elements;
        assert.deepEqual(Object.keys(el), ['kind', 'points', 'closed', 'strokeColor', 'strokeWidth', 'fillColor']);
        assert.deepEqual(el, {
            kind: 'polyline',
            points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }],
            closed: false, strokeColor: '#123456', strokeWidth: 4, fillColor: null,
        });
        assert.equal('segments' in el, false);
    });

    it('閉じたパスはclosed: true・頂点n個（始点を重複させない）', () => {
        const [el] = SpriteSerializer.serialize([makeSquarePath(true, 'P2')]).elements;
        assert.equal(el.kind, 'polyline');
        assert.equal(el.closed, true);
        assert.equal(el.points.length, 4);
        assert.deepEqual(el.points[0], { x: 0, y: 0 });
        assert.equal('segments' in el, false);
    });

    it('開いたパス・閉じたパスの外枠は全頂点の最小・最大を線の太さの半分だけ広げた値', () => {
        const open = SpriteSerializer.serialize([makeSquarePath(false, 'a')]);
        const closed = SpriteSerializer.serialize([makeSquarePath(true, 'b')]);
        assertBoundsClose(open.bounds, { minX: -2, minY: -2, maxX: 102, maxY: 102 });
        assertBoundsClose(closed.bounds, { minX: -2, minY: -2, maxX: 102, maxY: 102 });
    });

    it('パスと他の図形の混在は描画順を保ち、外枠は和を取る', () => {
        const shapes = [
            withId(new Line(-30, 10, -10, 20, '#000000', 2), 'L'),
            makeSquarePath(true, 'P'),
            withId(new Rect(50, 50, 200, 120, '#000000', 6), 'R'),
        ];
        const data = SpriteSerializer.serialize(shapes);
        assert.deepEqual(data.elements.map((el) => el.strokeWidth), [2, 4, 6]);
        assert.deepEqual(data.elements.map((el) => el.kind), ['polyline', 'polyline', 'polyline']);
        assertBoundsClose(data.bounds, { minX: -31, minY: -2, maxX: 203, maxY: 123 });
    });

    it('作業データはDocumentSerializer.deserializeでclosed・segmentsを含めて元のパスに戻る', () => {
        const shapes = [makeSquarePath(false, 's1'), makeSquarePath(true, 's2', '#abcdef', 7), withId(new Line(0, 0, 5, 5), 's3')];
        const result = DocumentSerializer.deserialize(DocumentSerializer.serialize(shapes));
        assert.equal(result.ok, true);
        assert.deepEqual(result.shapes.map((s) => s.toJSON()), shapes.map((s) => s.toJSON()));
        assert.ok(result.shapes[0] instanceof Path);
        assert.equal(result.shapes[0].closed, false);
        assert.equal(result.shapes[1].closed, true);
        assert.deepEqual(result.shapes[0].segments, [{ kind: 'line' }, { kind: 'line' }, { kind: 'line' }]);
        assert.deepEqual(result.shapes[1].segments.length, 4);
    });
});

/**
 * 塗れる形・塗れない形を含む、fillColorを持つ図形の一覧を作る。
 * @returns {Array<object>} 図形の配列（id: rect, circle, closedPath, line, curve, arc, openPath）
 */
function makeFilledShapes() {
    const points = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];
    return [
        withId(new Rect(0, 0, 10, 10, '#000000', 2, '#ff0000'), 'rect'),
        withId(new Ellipse(0, 0, 10, 10, 'circle', '#000000', 2, '#00ff00'), 'circle'),
        withId(new Path(points, true, '#000000', 2, '#0000ff'), 'closedPath'),
        withId(new Line(0, 0, 10, 10, '#000000', 2, '#111111'), 'line'),
        withId(makeBezierLine(0, 0, 10, 10, '#000000', 2, '#222222'), 'curve'),
        withId(new Ellipse(0, 0, 10, 10, 'arc', '#000000', 2, '#333333'), 'arc'),
        withId(new Path(points, false, '#000000', 2, '#444444'), 'openPath'),
    ];
}

describe('SpriteSerializer.serialize: 版2のfillColor', () => {
    it('描画要素のfillColorは開いた形も図形の値（最後のキー）', () => {
        const data = SpriteSerializer.serialize(makeFilledShapes());
        assert.deepEqual(
            data.elements.map((el) => el.fillColor),
            ['#ff0000', '#00ff00', '#0000ff', '#111111', '#222222', '#333333', '#444444'],
        );
        for (const el of data.elements) {
            const keys = Object.keys(el);
            assert.equal(keys[keys.length - 1], 'fillColor');
        }
    });

    it('作業データの図形データには開いた形のfillColorも残る', () => {
        const source = DocumentSerializer.serialize(makeFilledShapes());
        const fills = Object.fromEntries(source.shapes.map((s) => [s.id, s.fillColor]));
        assert.deepEqual(fills, {
            rect: '#ff0000', circle: '#00ff00', closedPath: '#0000ff',
            line: '#111111', curve: '#222222', arc: '#333333', openPath: '#444444',
        });
    });

    it('checkFormatは formatVersion: 1 を supported とする', () => {
        const base = SpriteSerializer.serialize([]);
        assert.equal(SpriteSerializer.checkFormat({ ...base, formatVersion: 1 }), 'supported');
    });
});

describe('SpriteSerializer.serialize: 線なしの外枠', () => {
    it('strokeColor: null の各図形は形の範囲のまま広げない', () => {
        const points = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }];
        const cases = [
            [new Line(10, 20, 30, 5, null, 8), { minX: 10, minY: 5, maxX: 30, maxY: 20 }],
            [new Rect(10, 20, 30, 50, null, 8, '#ff0000'), { minX: 10, minY: 20, maxX: 30, maxY: 50 }],
            [new Path(points, true, null, 8, '#ff0000'), { minX: 0, minY: 0, maxX: 100, maxY: 100 }],
            [new Path(points, false, null, 8), { minX: 0, minY: 0, maxX: 100, maxY: 100 }],
        ];
        for (const [shape, expected] of cases) {
            assertBoundsClose(SpriteSerializer.serialize([shape]).bounds, expected);
        }
        const circleBounds = SpriteSerializer.serialize([new Ellipse(0, 0, 20, 10, 'circle', null, 8, '#ff0000')]).bounds;
        const circleStroke = SpriteSerializer.serialize([new Ellipse(0, 0, 20, 10, 'circle', '#000000', 8, '#ff0000')]).bounds;
        assertBoundsClose(circleBounds, {
            minX: circleStroke.minX + 4, minY: circleStroke.minY + 4, maxX: circleStroke.maxX - 4, maxY: circleStroke.maxY - 4,
        });
        const curve = makeBezierLine(0, 0, 100, 0, null, 8);
        const curveBounds = SpriteSerializer.serialize([curve]).bounds;
        const withStroke = SpriteSerializer.serialize([makeBezierLine(0, 0, 100, 0, '#000000', 8)]).bounds;
        assertBoundsClose(curveBounds, {
            minX: withStroke.minX + 4, minY: withStroke.minY + 4, maxX: withStroke.maxX - 4, maxY: withStroke.maxY - 4,
        });
        const arcBounds = SpriteSerializer.serialize([new Ellipse(0, 0, 20, 10, 'arc', null, 8)]).bounds;
        const arcStroke = SpriteSerializer.serialize([new Ellipse(0, 0, 20, 10, 'arc', '#000000', 8)]).bounds;
        assertBoundsClose(arcBounds, {
            minX: arcStroke.minX + 4, minY: arcStroke.minY + 4, maxX: arcStroke.maxX - 4, maxY: arcStroke.maxY - 4,
        });
    });

    it('線ありは従来どおり広がる', () => {
        const data = SpriteSerializer.serialize([new Rect(10, 20, 30, 50, '#000000', 8, '#ff0000')]);
        assertBoundsClose(data.bounds, { minX: 6, minY: 16, maxX: 34, maxY: 54 });
    });

    it('線なしと線ありの混在は和を取り、線なしで塗れない要素も含める', () => {
        const data = SpriteSerializer.serialize([
            new Line(-50, -50, -40, -40, null, 10),
            new Rect(0, 0, 10, 10, '#000000', 4, '#ff0000'),
        ]);
        assertBoundsClose(data.bounds, { minX: -50, minY: -50, maxX: 12, maxY: 12 });
    });
});

describe('SpriteSerializer.computeShapesBounds', () => {
    it('各種の図形（線あり・線なし・弧・曲線・パス・複数）でserialize(shapes).boundsと同じ値', () => {
        const caseList = [
            [withId(new Line(10, 20, 30, 5, '#000000', 8), 'a')],
            [withId(new Line(10, 20, 30, 5, null, 8), 'b')],
            [withId(new Ellipse(0, 0, 20, 10, 'arc', '#000000', 4), 'c')],
            [withId(new Ellipse(0, 0, 20, 10, 'circle', null, 4, '#ff0000'), 'd')],
            [withId(makeBezierLine(0, 0, 100, 40), 'g')],
            [makeSquarePath(true, 'e'), makeSquarePath(false, 'f', null)],
            makeFilledShapes(),
        ];
        for (const shapes of caseList) {
            assert.deepEqual(SpriteSerializer.computeShapesBounds(shapes), SpriteSerializer.serialize(shapes).bounds);
        }
    });

    it('図形0個でnull', () => {
        assert.equal(SpriteSerializer.computeShapesBounds([]), null);
    });

    it('引数の配列と図形を書き換えない', () => {
        const shapes = makeFilledShapes();
        const shapesBefore = [...shapes];
        const jsonBefore = shapes.map((shape) => shape.toJSON());
        SpriteSerializer.computeShapesBounds(shapes);
        assert.equal(shapes.length, shapesBefore.length);
        shapes.forEach((shape, i) => assert.equal(shape, shapesBefore[i]));
        assert.deepEqual(shapes.map((shape) => shape.toJSON()), jsonBefore);
    });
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
 * 曲線の区間だけのパスを作る（idつき）。
 * @param {Array<{x: number, y: number}>} points - 頂点
 * @param {boolean} closed - 閉じるか
 * @param {string|null} [strokeColor='#000000'] - 線の色
 * @param {number} [strokeWidth=2] - 線の太さ
 * @param {string|null} [fillColor=null] - 塗りの色
 * @returns {Path} 曲線のパス
 */
function makeSmoothPathShape(points, closed, strokeColor = '#000000', strokeWidth = 2, fillColor = null) {
    return withId(new Path(points, closed, strokeColor, strokeWidth, fillColor, curveSegments(points, closed)), 'sp');
}

/**
 * 描画要素の区間を細かくサンプリングして外接矩形を求める（形の範囲の検算用）。
 * @param {object} element - `bezierPath`の描画要素
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}} 外接矩形
 */
function sampleBezierPathRange(element) {
    const { points, segments } = element;
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    segments.forEach((segment, i) => {
        if (segment.kind !== 'cubic') {
            return;
        }
        const a = points[i];
        const b = points[(i + 1) % points.length];
        for (let k = 0; k <= 2000; k++) {
            const p = cubicBezierPoint(a, segment.control1, segment.control2, b, k / 2000);
            xs.push(p.x);
            ys.push(p.y);
        }
    });
    return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}

describe('SpriteSerializer: 版3・bezierPath', () => {
    const openPoints = [{ x: 0, y: 0 }, { x: 50, y: 80 }, { x: 100, y: 0 }, { x: 150, y: 60 }];

    it('曲線のパスは bezierPath の形・キー順で、区間がすべて直線のパスは polyline', () => {
        const open = SpriteSerializer.serialize([makeSmoothPathShape(openPoints, false)]).elements[0];
        assert.equal(open.kind, 'bezierPath');
        assert.deepEqual(Object.keys(open), ['kind', 'points', 'closed', 'segments', 'strokeColor', 'strokeWidth', 'fillColor']);
        assert.equal(open.segments.length, 3);
        assert.deepEqual(Object.keys(open.segments[0]), ['kind', 'control1', 'control2']);
        assert.equal(open.segments[0].kind, 'cubic');
        assert.equal(open.fillColor, null);

        const closed = SpriteSerializer.serialize([makeSmoothPathShape(openPoints, true, '#000000', 2, '#ff0000')]).elements[0];
        assert.equal(closed.kind, 'bezierPath');
        assert.equal(closed.segments.length, 4);
        assert.equal(closed.fillColor, '#ff0000');

        const line = SpriteSerializer.serialize([makeSquarePath(true, 'e')]).elements[0];
        assert.equal(line.kind, 'polyline');
    });

    it('直線と曲線が混在するパスの区間は line と cubic', () => {
        const path = makeSmoothPathShape(openPoints, false);
        path.segments[1] = { kind: 'line' };
        const element = SpriteSerializer.serialize([path]).elements[0];
        assert.deepEqual(element.segments.map((s) => s.kind), ['cubic', 'line', 'cubic']);
        assert.deepEqual(Object.keys(element.segments[1]), ['kind']);
    });

    it('区間の種類の配列で作った直線と曲線が混ざる開いたパス: 区間・制御点・外枠（Phase 09-01b）', () => {
        const points = [{ x: 0, y: 0 }, { x: 40, y: 60 }, { x: 80, y: 0 }, { x: 120, y: 70 }, { x: 160, y: 10 }];
        const path = withId(new Path(points, false, null, 2, null, curveSegments(points, false, ['line', 'bezier', 'bezier', 'line'])), 'mx');
        const data = SpriteSerializer.serialize([path]);
        const element = data.elements[0];
        assert.equal(element.kind, 'bezierPath');
        assert.deepEqual(element.segments.map((s) => s.kind), ['line', 'cubic', 'cubic', 'line']);
        const expected = path.toDrawElement();
        assert.deepEqual(element.segments, expected.segments);
        assert.deepEqual(element.points, expected.points);
        assertBoundsClose(data.bounds, sampleBezierPathRange(element), 1e-3);
    });

    it('外枠は曲線の膨らみ（極値）を含み、制御点を含まない', () => {
        for (const closed of [false, true]) {
            const shape = makeSmoothPathShape(openPoints, closed, null);
            const data = SpriteSerializer.serialize([shape]);
            const expected = sampleBezierPathRange(data.elements[0]);
            assertBoundsClose(data.bounds, expected, 1e-3);
            const vertexXs = openPoints.map((p) => p.x);
            const vertexYs = openPoints.map((p) => p.y);
            const hasBulge = data.bounds.minX < Math.min(...vertexXs) || data.bounds.maxX > Math.max(...vertexXs)
                || data.bounds.minY < Math.min(...vertexYs) || data.bounds.maxY > Math.max(...vertexYs);
            assert.ok(hasBulge);
            const controls = data.elements[0].segments.flatMap((s) => [s.control1, s.control2]);
            const controlMaxY = Math.max(...controls.map((c) => c.y));
            assert.ok(data.bounds.maxY <= controlMaxY + 1e-9);
        }
    });

    it('線の太さの半分だけ広げ、線なしなら広げない', () => {
        const noStroke = SpriteSerializer.serialize([makeSmoothPathShape(openPoints, false, null)]).bounds;
        const stroke = SpriteSerializer.serialize([makeSmoothPathShape(openPoints, false, '#000000', 10)]).bounds;
        assertBoundsClose(stroke, {
            minX: noStroke.minX - 5, minY: noStroke.minY - 5, maxX: noStroke.maxX + 5, maxY: noStroke.maxY + 5,
        });
    });

    it('3次ベジェの極値: 手計算の例（y軸がp0=0,c1=40,c2=40,p3=0の山なりの形）', () => {
        const element = {
            kind: 'bezierPath',
            id: 'x',
            points: [{ x: 0, y: 0 }, { x: 30, y: 0 }],
            closed: false,
            segments: [{ kind: 'cubic', control1: { x: 0, y: 40 }, control2: { x: 30, y: 40 } }],
            strokeColor: null,
            strokeWidth: 2,
            fillColor: null,
        };
        const shape = { toDrawElement: () => element };
        const bounds = SpriteSerializer.computeShapesBounds([shape]);
        // y(t) = 3(1-t)^2 t*40 + 3(1-t) t^2*40 = 120 t (1-t) → t=0.5 で最大 30
        assertBoundsClose(bounds, { minX: 0, minY: 0, maxX: 30, maxY: 30 });
    });

    it('computeShapesBounds は serialize(shapes).bounds と同じ値', () => {
        const shapes = [makeSmoothPathShape(openPoints, true, '#000000', 6), makeSquarePath(true, 'e')];
        assert.deepEqual(SpriteSerializer.computeShapesBounds(shapes), SpriteSerializer.serialize(shapes).bounds);
    });

    it('checkFormat は版8・7・6・5・4・3・2・1を supported、9を unsupportedVersion とする', () => {
        const base = SpriteSerializer.serialize([]);
        assert.equal(base.formatVersion, 8);
        for (const formatVersion of [8, 7, 6, 5, 4, 3, 2, 1]) {
            assert.equal(SpriteSerializer.checkFormat({ ...base, formatVersion }), 'supported');
        }
        assert.equal(SpriteSerializer.checkFormat({ ...base, formatVersion: 9 }), 'unsupportedVersion');
    });
});

describe('SpriteSerializer: ヒゲが一直線でない点を含むパスの bezierPath（Phase 09-02a）', () => {
    const points = [{ x: 0, y: 0 }, { x: 50, y: 80 }, { x: 100, y: 0 }, { x: 150, y: 60 }];

    for (const closed of [false, true]) {
        it(`${closed ? '閉じた' : '開いた'}パス: 制御点は一直線の場合と違い toDrawElement と一致し、外枠が形を囲む`, () => {
            const plain = withId(new Path(points, closed, null, 2, null, curveSegments(points, closed)), 'pl');
            const cornered = withId(new Path(points, closed, null, 2, null, curveSegments(points, closed, true, [false, true, true, false])), 'co');
            const data = SpriteSerializer.serialize([cornered]);
            const element = data.elements[0];
            assert.equal(element.kind, 'bezierPath');
            const expected = cornered.toDrawElement();
            assert.deepEqual(element.segments, expected.segments);
            assert.deepEqual(element.points, expected.points);
            assert.notDeepEqual(element.segments, SpriteSerializer.serialize([plain]).elements[0].segments);
            assertBoundsClose(data.bounds, sampleBezierPathRange(element), 1e-3);
        });
    }
});

describe('SpriteSerializer: 曲線の区間だけのパス（Phase 09-02b）', () => {
    /**
     * すべての区間が曲線（`'bezier'`）のパスを直接作る（引っ張る点は区間の1/3・2/3の位置から少しずらす）。
     * @param {Array<{x: number, y: number}>} pts - 頂点
     * @param {boolean} closed - 閉じるか
     * @param {string|null} [fillColor] - 塗りの色
     * @param {number} [width] - 線の太さ
     * @returns {Path} idを付けたパス
     */
    const curvedPath = (pts, closed, fillColor = null, width = 4) => {
        const count = closed ? pts.length : pts.length - 1;
        const segments = [];
        for (let i = 0; i < count; i++) {
            const a = pts[i];
            const b = pts[(i + 1) % pts.length];
            segments.push({
                kind: 'bezier',
                control1: { x: a.x + (b.x - a.x) / 3, y: a.y + (b.y - a.y) / 3 - 10 },
                control2: { x: a.x + (b.x - a.x) * 2 / 3, y: a.y + (b.y - a.y) * 2 / 3 - 10 },
            });
        }
        return withId(new Path(pts, closed, '#102030', width, fillColor, segments), 'sw');
    };

    const points = [{ x: 0, y: 0 }, { x: 60, y: 0 }, { x: 120, y: 60 }, { x: 120, y: 120 }];

    for (const closed of [false, true]) {
        it(`${closed ? '閉じた' : '開いた'}曲線のパス: bezierPath の要素が toDrawElement と一致し、外枠が形を囲む`, () => {
            const path = curvedPath(points, closed, closed ? '#ffcc00' : null);
            const data = SpriteSerializer.serialize([path]);
            const element = data.elements[0];
            assert.equal(element.kind, 'bezierPath');
            assert.equal(element.points.length, points.length);
            assert.equal(element.segments.length, closed ? element.points.length : element.points.length - 1);
            const expected = path.toDrawElement();
            assert.deepEqual(element.segments, expected.segments);
            assert.deepEqual(element.points, expected.points);
            assert.ok(element.segments.some((s) => s.kind === 'cubic'));
            if (closed) {
                assert.equal(element.fillColor, '#ffcc00');
            }
            const range = sampleBezierPathRange(element);
            const half = 2;
            // 開いたパスの外枠は形を囲む範囲に線幅の半分を足した値。閉じたパスは継ぎ目のとがった角の先が、左と下の2辺だけ外枠を広げる
            // （この形・引っ張る点では、先の量は左が4/√5≒1.78885、下が≒3.70156。他の辺は出ない。測った値で固定する）
            const tipLeft = closed ? 4 / Math.sqrt(5) : 0;
            const tipDown = closed ? 3.70156 : 0;
            assertBoundsClose(data.bounds, {
                minX: range.minX - half - tipLeft, minY: range.minY - half, maxX: range.maxX + half, maxY: range.maxY + half + tipDown,
            }, 1e-3);
        });
    }

    it('直線に沿った引っ張る点の曲線1区間の外枠は、同じ両端の直線の外枠と同じ', () => {
        const line = withId(new Line(0, 0, 30, 60, '#102030', 4), 'ln');
        const before = SpriteSerializer.serialize([line]).bounds;
        const path = withId(new Path([{ x: 0, y: 0 }, { x: 30, y: 60 }], false, '#102030', 4, null, [{ kind: 'bezier', control1: { x: 10, y: 20 }, control2: { x: 20, y: 40 } }]), 'sw');
        const data = SpriteSerializer.serialize([path]);
        assert.equal(data.elements[0].kind, 'bezierPath');
        assertBoundsClose(data.bounds, before, 1e-9);
        for (const segment of data.elements[0].segments) {
            assert.equal(segment.kind, 'cubic');
        }
    });

    it('書き出し形式の版は6のまま', () => {
        const path = curvedPath(points, false);
        assert.equal(SpriteSerializer.serialize([path]).formatVersion, 8);
    });
});

describe('SpriteSerializer: 曲がり方を持つ区間を含むパス（Phase 09-03a）', () => {
    const control1 = { x: 10, y: 50 };
    const control2 = { x: 70, y: -20 };
    const points = [{ x: 0, y: 0 }, { x: 80, y: 30 }, { x: 140, y: 0 }];

    it('bezierPath の区間の cubic の control1・control2 が作業データの引っ張る点と一致し、版は6', () => {
        const path = withId(new Path(points, false, '#102030', 2, null, [{ kind: 'bezier', control1, control2 }, 'line']), 'bz');
        const data = SpriteSerializer.serialize([path]);
        assert.equal(data.formatVersion, 8);
        const element = data.elements[0];
        assert.equal(element.kind, 'bezierPath');
        assert.deepEqual(element.segments.map((s) => s.kind), ['cubic', 'line']);
        assert.deepEqual(element.segments[0].control1, path.toJSON().segments[0].control1);
        assert.deepEqual(element.segments[0].control2, path.toJSON().segments[0].control2);
        assert.deepEqual(element.segments[0].control1, control1);
        assert.deepEqual(element.segments[0].control2, control2);
        assert.deepEqual(element.segments, path.toDrawElement().segments);
    });

    it('曲がり方を持つ区間1つの開いたパスの外枠は、同じ形の前の版のJSの2次ベジェ（quadratic）の外枠と一致する', () => {
        const quadratic = { bounds: SpriteSerializer.computeShapesBounds([makeQuadraticShape([{ x: 0, y: 0 }, { x: 30, y: 60 }, { x: 60, y: 0 }])]) };
        // 2次→3次: control1 = s + (c - s) * 2 / 3、control2 = e + (c - e) * 2 / 3
        const path = withId(new Path(
            [{ x: 0, y: 0 }, { x: 60, y: 0 }], false, '#000000', 2, null,
            [{ kind: 'bezier', control1: { x: 20, y: 40 }, control2: { x: 40, y: 40 } }],
        ), 'bp');
        const data = SpriteSerializer.serialize([path]);
        assert.equal(data.elements[0].kind, 'bezierPath');
        assertBoundsClose(data.bounds, quadratic.bounds, 1e-6);
    });

    it('曲線のパスと直線を結合した結果の外枠は形を囲む', () => {
        const curve = withId(new Path(
            [{ x: 0, y: 0 }, { x: 60, y: 0 }], false, '#000000', 2, null,
            [{ kind: 'bezier', control1: { x: 20, y: 40 }, control2: { x: 40, y: 40 } }],
        ), 'cv');
        const line = withId(new Line(60, 0, 100, -20, '#000000', 2), 'ln');
        const plan = planJoin([curve, line], 0);
        assert.notEqual(plan, null);
        const joined = withId(plan.path, 'jn');
        const data = SpriteSerializer.serialize([joined]);
        const element = data.elements[0];
        assert.equal(element.kind, 'bezierPath');
        assert.deepEqual(element.segments.map((s) => s.kind), ['cubic', 'line']);
        const range = sampleBezierPathRange(element);
        const half = 1;
        assertBoundsClose(data.bounds, {
            minX: range.minX - half, minY: range.minY - half, maxX: range.maxX + half, maxY: range.maxY + half,
        }, 1e-3);
        // 曲線の山（y=30）を含む
        assert.ok(data.bounds.maxY >= 30);
    });
});

describe('SpriteSerializer: 弧を結合した結果（Phase 09-03b）', () => {
    /**
     * 弧（中心(100,200)・横の半径60・縦の半径30。左端(40,200)・右端(160,200)）と別の線を`planJoin`で結合した結果のパスを作る。
     * @param {object} other - 弧と結合するもう1本の図形
     * @param {string} id - 結果のパスに付けるid
     * @param {string|null} [arcFill=null] - 弧の塗りの色
     * @returns {Path} 結合した結果のパス
     */
    function joinArc(other, id, arcFill = null) {
        const arc = withId(new Ellipse(100, 200, 160, 230, 'arc', '#102030', 4, arcFill), 'arc');
        const plan = planJoin([arc, withId(other, 'other')], 0);
        assert.notEqual(plan, null);
        return withId(plan.path, id);
    }

    it('bezierPath の区間は cubic・cubic・line で、引っ張る点が作業データと一致し、版は6・外枠は形を囲む', () => {
        const path = joinArc(new Line(160, 200, 220, 260, '#102030', 4), 'jn');
        const data = SpriteSerializer.serialize([path]);
        assert.equal(data.formatVersion, 8);
        const element = data.elements[0];
        assert.equal(element.kind, 'bezierPath');
        assert.deepEqual(element.segments.map((s) => s.kind), ['cubic', 'cubic', 'line']);
        const source = path.toJSON().segments;
        assert.deepEqual(element.segments[0].control1, source[0].control1);
        assert.deepEqual(element.segments[0].control2, source[0].control2);
        assert.deepEqual(element.segments[1].control1, source[1].control1);
        assert.deepEqual(element.segments[1].control2, source[1].control2);
        assert.deepEqual(element.segments, path.toDrawElement().segments);
        const range = sampleBezierPathRange(element);
        const half = 2;
        assertBoundsClose(data.bounds, {
            minX: range.minX - half, minY: range.minY - half, maxX: range.maxX + half, maxY: range.maxY + half,
        }, 1e-3);
    });

    it('弧と弧の外接矩形の内側に収まる直線を結合した結果の外枠は、元の弧だけの外枠と一致する', () => {
        const arc = withId(new Ellipse(100, 200, 160, 230, 'arc', '#102030', 4), 'arc-only');
        const original = SpriteSerializer.serialize([arc]);
        assert.equal(original.elements[0].kind, 'ellipse');
        const path = joinArc(new Line(160, 200, 100, 200, '#102030', 4), 'jn');
        const joined = SpriteSerializer.serialize([path]);
        assert.equal(joined.elements[0].kind, 'bezierPath');
        assertBoundsClose(joined.bounds, original.bounds, 1e-6);
    });

    it('半月形の閉じた塗りありは closed: true で fillColor を持つ', () => {
        const open = joinArc(new Line(160, 200, 40, 200, '#102030', 4), 'open', '#ffcc00');
        const closedPlan = planJoin([open], 0);
        assert.notEqual(closedPlan, null);
        const closed = withId(closedPlan.path, 'half-moon');
        const element = SpriteSerializer.serialize([closed]).elements[0];
        assert.equal(element.kind, 'bezierPath');
        assert.equal(element.closed, true);
        assert.equal(element.fillColor, '#ffcc00');
        assert.deepEqual(element.segments.map((s) => s.kind), ['cubic', 'cubic', 'line']);
    });
});

describe('SpriteSerializer.computeShapesGeometryBounds', () => {
    it('線は線の太さを含まない（線を含む外枠より太さの半分ずつ内側）', () => {
        const line = new Line(10, 20, 30, 5, '#000000', 4);
        assertBoundsClose(SpriteSerializer.computeShapesGeometryBounds([line]), { minX: 10, minY: 5, maxX: 30, maxY: 20 });
        assertBoundsClose(SpriteSerializer.computeShapesBounds([line]), { minX: 8, minY: 3, maxX: 32, maxY: 22 });
        const rect = new Rect(10, 20, 30, 50, '#000000', 8, '#ff0000');
        assertBoundsClose(SpriteSerializer.computeShapesGeometryBounds([rect]), { minX: 10, minY: 20, maxX: 30, maxY: 50 });
        assertBoundsClose(SpriteSerializer.computeShapesBounds([rect]), { minX: 6, minY: 16, maxX: 34, maxY: 54 });
    });

    it('前の版のJSの2次ベジェ（quadratic）は制御点ではなく極値を使う（線の太さを含まない）', () => {
        const curve = makeQuadraticShape([{ x: 0, y: 0 }, { x: 50, y: 100 }, { x: 100, y: 0 }]);
        // y(t) = 2(1-t)t*100 → t=0.5 で 50
        assertBoundsClose(SpriteSerializer.computeShapesGeometryBounds([curve]), { minX: 0, minY: 0, maxX: 100, maxY: 50 });
    });

    it('3次ベジェ（bezierPath）は端点と極値を使い、線の太さを含まない', () => {
        const element = {
            kind: 'bezierPath',
            id: 'x',
            points: [{ x: 0, y: 0 }, { x: 30, y: 0 }],
            closed: false,
            segments: [{ kind: 'cubic', control1: { x: 0, y: 40 }, control2: { x: 30, y: 40 } }],
            strokeColor: '#000000',
            strokeWidth: 10,
            fillColor: null,
        };
        const shape = { toDrawElement: () => element };
        // y(t) = 120 t (1-t) → t=0.5 で最大 30
        assertBoundsClose(SpriteSerializer.computeShapesGeometryBounds([shape]), { minX: 0, minY: 0, maxX: 30, maxY: 30 });
        assertBoundsClose(SpriteSerializer.computeShapesBounds([shape]), { minX: -5, minY: -5, maxX: 35, maxY: 35 });
    });

    it('円は全周・弧は上半分の範囲（線の太さを含まない）', () => {
        const circle = new Ellipse(10, 20, 40, 60, 'circle');
        assertBoundsClose(SpriteSerializer.computeShapesGeometryBounds([circle]), { minX: -20, minY: -20, maxX: 40, maxY: 60 });
        const arc = new Ellipse(10, 20, 40, 60, 'arc');
        assertBoundsClose(SpriteSerializer.computeShapesGeometryBounds([arc]), { minX: -20, minY: -20, maxX: 40, maxY: 20 });
    });

    it('線なしの要素も和に含め、複数の図形は和を取る', () => {
        const shapes = [
            new Line(-50, -50, -40, -40, null, 10),
            new Rect(0, 0, 10, 10, '#000000', 4, '#ff0000'),
        ];
        assertBoundsClose(SpriteSerializer.computeShapesGeometryBounds(shapes), { minX: -50, minY: -50, maxX: 10, maxY: 10 });
        const mixed = [new Line(0, 0, 10, 10, '#000000', 2), new Rect(-20, 5, 30, 40, '#000000', 6)];
        assertBoundsClose(SpriteSerializer.computeShapesGeometryBounds(mixed), { minX: -20, minY: 0, maxX: 30, maxY: 40 });
        assertBoundsClose(SpriteSerializer.computeShapesBounds(mixed), { minX: -23, minY: -1, maxX: 33, maxY: 43 });
    });

    it('図形0個でnull', () => {
        assert.equal(SpriteSerializer.computeShapesGeometryBounds([]), null);
    });

    it('未知のkindの描画要素はErrorをthrowする', () => {
        const fake = { toDrawElement: () => ({ kind: 'unknown', strokeWidth: 2 }) };
        assert.throws(() => SpriteSerializer.computeShapesGeometryBounds([fake]), Error);
    });

    it('引数の配列と図形を書き換えず、毎回新しいオブジェクトを返す', () => {
        const shapes = makeFilledShapes();
        const shapesBefore = [...shapes];
        const jsonBefore = shapes.map((shape) => shape.toJSON());
        const first = SpriteSerializer.computeShapesGeometryBounds(shapes);
        const second = SpriteSerializer.computeShapesGeometryBounds(shapes);
        assert.notEqual(first, second);
        assert.deepEqual(first, second);
        assert.equal(shapes.length, shapesBefore.length);
        shapes.forEach((shape, i) => assert.equal(shape, shapesBefore[i]));
        assert.deepEqual(shapes.map((shape) => shape.toJSON()), jsonBefore);
    });

    it('線を含む外枠（computeShapesBounds・serialize）の値は変わらない', () => {
        const shapes = [new Line(10, 20, 30, 5, '#000000', 4), new Rect(-20, 5, 30, 40, '#000000', 6)];
        const expected = { minX: -23, minY: 2, maxX: 33, maxY: 43 };
        assertBoundsClose(SpriteSerializer.computeShapesBounds(shapes), expected);
        assertBoundsClose(SpriteSerializer.serialize(shapes).bounds, expected);
    });
});

/**
 * 拡大縮小（createTransformed）の確認用の変換。x方向は-2倍（左右の裏返し）・y方向は-0.5倍（上下の裏返し）・平行移動(100, 50)。
 * 点(x, y)→(-2x + 100, -0.5y + 50)。
 */
const SCALE_TRANSFORM = { a: -2, b: 0, c: 0, d: -0.5, e: 100, f: 50 };

/**
 * 6種の図形（直線・曲がり方を持つ区間1つの開いたパス・矩形・円・弧・パス）を作って`SCALE_TRANSFORM`を当てた新しい図形を、この順で返す。
 * 元の座標・変換後の座標は手計算の固定値（呼び出し側のテストの題・期待値に書く）。
 * @returns {object[]} 変換後の図形（id は L1・C1・R1・E1・E2・P1）
 */
function makeScaledShapes() {
    const line = withId(new Line(10, 20, 30, 40, '#ff0000', 4), 'L1');
    const curve = withId(new Path(
        [{ x: 0, y: 0 }, { x: 100, y: 40 }], false, '#00ff00', 2, null,
        [{ kind: 'bezier', control1: { x: 30, y: 10 }, control2: { x: 70, y: 30 } }],
    ), 'C1');
    const rect = withId(new Rect(10, 10, 90, 60, '#112233', 6, '#ff0000'), 'R1');
    const circle = withId(new Ellipse(50, 50, 80, 20, 'circle', '#0000ff', 2, '#00ff00'), 'E1');
    const arc = withId(new Ellipse(50, 50, 80, 20, 'arc', '#778899', 2), 'E2');
    const bezier = { kind: 'bezier', control1: { x: 120, y: 30 }, control2: { x: 120, y: 70 } };
    const path = withId(new Path(
        [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }],
        true, '#102030', 4, '#ffcc00', ['line', bezier, 'line', 'line'],
    ), 'P1');
    return [line, curve, rect, circle, arc, path].map((shape) => shape.createTransformed(SCALE_TRANSFORM));
}

describe('SpriteSerializer: createTransformed した図形の書き出し', () => {
    it('直線の描画要素（(10,20)→(80,40)・(30,40)→(40,30)。太さ・色は変わらず、idのキーは無い）', () => {
        const [el] = SpriteSerializer.serialize([makeScaledShapes()[0]]).elements;
        assert.deepEqual(el, {
            kind: 'polyline', points: [{ x: 80, y: 40 }, { x: 40, y: 30 }],
            closed: false, strokeColor: '#ff0000', strokeWidth: 4, fillColor: null,
        });
    });

    it('曲がり方を持つ区間1つの開いたパスの描画要素（(0,0)→(100,50)・(100,40)→(-100,30)・引っ張る点(30,10)→(40,45)・(70,30)→(-40,35)）', () => {
        const [el] = SpriteSerializer.serialize([makeScaledShapes()[1]]).elements;
        assert.deepEqual(el, {
            kind: 'bezierPath', points: [{ x: 100, y: 50 }, { x: -100, y: 30 }], closed: false,
            segments: [{ kind: 'cubic', control1: { x: 40, y: 45 }, control2: { x: -40, y: 35 } }],
            strokeColor: '#00ff00', strokeWidth: 2, fillColor: null,
        });
    });

    it('矩形の描画要素（頂点の並びのまま (80,45)・(-80,45)・(-80,20)・(80,20)）', () => {
        const [el] = SpriteSerializer.serialize([makeScaledShapes()[2]]).elements;
        assert.deepEqual(el, {
            kind: 'polyline',
            points: [{ x: 80, y: 45 }, { x: -80, y: 45 }, { x: -80, y: 20 }, { x: 80, y: 20 }],
            closed: true, strokeColor: '#112233', strokeWidth: 6, fillColor: '#ff0000',
        });
    });

    it('円の描画要素（中心(50,50)→(0,25)・半径30→横60・縦15）', () => {
        const [el] = SpriteSerializer.serialize([makeScaledShapes()[3]]).elements;
        assert.deepEqual(el, {
            kind: 'ellipse', x: 0, y: 25, radiusX: 60, radiusY: 15, rotation: 0,
            startAngle: 0, endAngle: 2 * Math.PI, closed: true,
            strokeColor: '#0000ff', strokeWidth: 2, fillColor: '#00ff00',
        });
    });

    it('弧の描画要素（5つの点を写した位置で中心は(0,25)・横60・縦15・上下・左右に裏返った下半分）', () => {
        const [el] = SpriteSerializer.serialize([makeScaledShapes()[4]]).elements;
        assert.deepEqual(el, {
            kind: 'ellipse', x: 0, y: 25, radiusX: 60, radiusY: 15, rotation: 0,
            startAngle: 0, endAngle: Math.PI, closed: false,
            strokeColor: '#778899', strokeWidth: 2, fillColor: null,
        });
    });

    it('曲がり方を持つ区間を含むパスの描画要素（頂点と引っ張る点が写り、cubicの制御点は(-140,35)・(-140,15)）', () => {
        const [el] = SpriteSerializer.serialize([makeScaledShapes()[5]]).elements;
        assert.deepEqual(el, {
            kind: 'bezierPath',
            points: [{ x: 100, y: 50 }, { x: -100, y: 50 }, { x: -100, y: 0 }, { x: 100, y: 0 }],
            closed: true,
            segments: [
                { kind: 'line' },
                { kind: 'cubic', control1: { x: -140, y: 35 }, control2: { x: -140, y: 15 } },
                { kind: 'line' },
                { kind: 'line' },
            ],
            strokeColor: '#102030', strokeWidth: 4, fillColor: '#ffcc00',
        });
    });

    it('図形ごとの外枠（線の太さを含む／含まない）が固定の値になる', () => {
        // 線の太さの半分: 直線2・開いたパス1・矩形3・円1・弧1・パス2
        const expected = [
            { geometry: { minX: 40, minY: 30, maxX: 80, maxY: 40 }, stroke: { minX: 38, minY: 28, maxX: 82, maxY: 42 } },
            // 開いたパス: 4つの点のxは100・40・-40・-100、yは50・45・35・30で、どちらも単調なので範囲は両端の点
            { geometry: { minX: -100, minY: 30, maxX: 100, maxY: 50 }, stroke: { minX: -101, minY: 29, maxX: 101, maxY: 51 } },
            { geometry: { minX: -80, minY: 20, maxX: 80, maxY: 45 }, stroke: { minX: -83, minY: 17, maxX: 83, maxY: 48 } },
            { geometry: { minX: -60, minY: 10, maxX: 60, maxY: 40 }, stroke: { minX: -61, minY: 9, maxX: 61, maxY: 41 } },
            { geometry: { minX: -60, minY: 25, maxX: 60, maxY: 40 }, stroke: { minX: -61, minY: 24, maxX: 61, maxY: 41 } },
            // パス: 曲がり方を持つ区間のxの極値は-100-30=-130（-120·t(1-t)の最小は t=0.5 で-30）
            { geometry: { minX: -130, minY: 0, maxX: 100, maxY: 50 }, stroke: { minX: -132, minY: -2, maxX: 102, maxY: 52 } },
        ];
        const shapes = makeScaledShapes();
        shapes.forEach((shape, i) => {
            assertBoundsClose(SpriteSerializer.computeShapesGeometryBounds([shape]), expected[i].geometry);
            assertBoundsClose(SpriteSerializer.computeShapesBounds([shape]), expected[i].stroke);
            assertBoundsClose(SpriteSerializer.serialize([shape]).bounds, expected[i].stroke);
        });
    });

    it('6種を並べた書き出しの描画順・種類・外枠（和）が固定の値になる', () => {
        const data = SpriteSerializer.serialize(makeScaledShapes());
        assert.deepEqual(
            data.elements.map((e) => e.strokeColor),
            ['#ff0000', '#00ff00', '#112233', '#0000ff', '#778899', '#102030'],
        );
        assert.deepEqual(
            data.elements.map((e) => e.kind),
            ['polyline', 'bezierPath', 'polyline', 'ellipse', 'ellipse', 'bezierPath'],
        );
        assertBoundsClose(data.bounds, { minX: -132, minY: -2, maxX: 102, maxY: 52 });
        assertBoundsClose(
            SpriteSerializer.computeShapesGeometryBounds(makeScaledShapes()),
            { minX: -130, minY: 0, maxX: 100, maxY: 50 },
        );
    });

    it('作業データにも変換後の図形が入り、版は変わらない', () => {
        const source = DocumentSerializer.serialize(makeScaledShapes());
        assert.equal(source.version, 9);
        assert.deepEqual(source.shapes.map((s) => s.type), ['line', 'path', 'rect', 'circle', 'arc', 'path']);
        assert.deepEqual(source.shapes[0].points, [{ x: 80, y: 40 }, { x: 40, y: 30 }]);
        assert.deepEqual(source.shapes[4].points[0], { x: 0, y: 25 });
    });
});

describe('SpriteSerializer: 回した楕円の外枠と版4（Phase 10-02）', () => {
    /**
     * 描画要素を返すだけの`Ellipse`を作る（`toDrawElement`を差し替える）。
     * @param {object} fields - 描画要素の`ellipse`のキーのうち上書きする値
     * @param {string|null} [strokeColor='#000000'] - 線の色
     * @param {number} [strokeWidth=4] - 線の太さ
     * @returns {Ellipse} 図形
     */
    function ellipseWith(fields, strokeColor = '#000000', strokeWidth = 4) {
        const shape = withId(new Ellipse(0, 0, 1, 1, 'arc', strokeColor, strokeWidth), 'R');
        const element = {
            kind: 'ellipse', id: 'R', x: 100, y: 50, radiusX: 30, radiusY: 10, rotation: 0, startAngle: 0, endAngle: 2 * Math.PI,
            closed: true, strokeColor, strokeWidth, fillColor: null, ...fields,
        };
        shape.toDrawElement = () => element;
        return shape;
    }

    /**
     * 回した楕円をサンプリングして求めた形の範囲を返す。
     * @param {{x: number, y: number, radiusX: number, radiusY: number, rotation: number, startAngle: number, endAngle: number}} e - 描画要素の値
     * @returns {{minX: number, minY: number, maxX: number, maxY: number}} 範囲
     */
    function sampledRange(e) {
        let end = e.endAngle;
        if (end < e.startAngle) {
            end += 2 * Math.PI;
        }
        const range = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
        const steps = 200000;
        for (let i = 0; i <= steps; i++) {
            const t = e.startAngle + (end - e.startAngle) * i / steps;
            const ex = e.radiusX * Math.cos(t);
            const ey = e.radiusY * Math.sin(t);
            const x = e.x + ex * Math.cos(e.rotation) - ey * Math.sin(e.rotation);
            const y = e.y + ex * Math.sin(e.rotation) + ey * Math.cos(e.rotation);
            range.minX = Math.min(range.minX, x);
            range.minY = Math.min(range.minY, y);
            range.maxX = Math.max(range.maxX, x);
            range.maxY = Math.max(range.maxY, y);
        }
        return range;
    }

    it('formatVersionは8で、checkFormatは版1〜8をsupported・版9をunsupportedVersionとする', () => {
        const base = SpriteSerializer.serialize([]);
        assert.equal(base.formatVersion, 8);
        for (const formatVersion of [1, 2, 3, 4, 5, 6, 7, 8]) {
            assert.equal(SpriteSerializer.checkFormat({ ...base, formatVersion }), 'supported');
        }
        assert.equal(SpriteSerializer.checkFormat({ ...base, formatVersion: 9 }), 'unsupportedVersion');
    });

    it('45°回した全周の楕円の外枠は、サンプリングで求めた範囲と一致する（線を含まない）', () => {
        const fields = { rotation: Math.PI / 4 };
        const bounds = SpriteSerializer.computeShapesGeometryBounds([ellipseWith(fields)]);
        const half = Math.sqrt((30 * 30 + 10 * 10) / 2);
        assertBoundsClose(bounds, { minX: 100 - half, minY: 50 - half, maxX: 100 + half, maxY: 50 + half });
    });

    it('45°回した弧・30°回した弧の外枠は、サンプリングで求めた範囲と一致する', () => {
        const cases = [
            { rotation: Math.PI / 4, startAngle: Math.PI, endAngle: 2 * Math.PI },
            { rotation: Math.PI / 6, startAngle: 1, endAngle: 2.5 },
            { rotation: -2, startAngle: 5, endAngle: 1 },
            { rotation: Math.PI / 2, startAngle: 3 * Math.PI / 2, endAngle: 5 * Math.PI / 2 },
        ];
        for (const fields of cases) {
            const element = { x: 100, y: 50, radiusX: 30, radiusY: 10, ...fields };
            assertBoundsClose(SpriteSerializer.computeShapesGeometryBounds([ellipseWith(fields, null)]), sampledRange(element), 1e-3);
        }
    });

    it('線を含む外枠は、回した楕円の形の範囲を線の太さの半分だけ広げる', () => {
        const fields = { rotation: Math.PI / 4, startAngle: Math.PI, endAngle: 2 * Math.PI };
        const geometry = SpriteSerializer.computeShapesGeometryBounds([ellipseWith(fields)]);
        const withStroke = SpriteSerializer.serialize([ellipseWith(fields)]).bounds;
        // 閉じた弧（半楕円＋弦）の継ぎ目は弧の両端で内側の角度が90°。先は始点から(-2√2, 0)・終点から(0, +2√2)の点（Phase 15-03で外枠に入る）
        const k = 30 * Math.SQRT1_2;
        const tipStart = { x: 100 - k - 2 * Math.SQRT2, y: 50 - k };
        const tipEnd = { x: 100 + k, y: 50 + k + 2 * Math.SQRT2 };
        assertBoundsClose(withStroke, {
            minX: Math.min(geometry.minX - 2, tipStart.x, tipEnd.x),
            minY: Math.min(geometry.minY - 2, tipStart.y, tipEnd.y),
            maxX: Math.max(geometry.maxX + 2, tipStart.x, tipEnd.x),
            maxY: Math.max(geometry.maxY + 2, tipStart.y, tipEnd.y),
        });
    });

    it('rotationが0・キー無し・数値でない要素の外枠は回していない楕円の手順と同じ', () => {
        const expected = { minX: 70, minY: 40, maxX: 130, maxY: 60 };
        for (const fields of [{ rotation: 0 }, { rotation: undefined }, { rotation: Number.NaN }, { rotation: '1' }, { rotation: Infinity }]) {
            assertBoundsClose(SpriteSerializer.computeShapesGeometryBounds([ellipseWith(fields)]), expected, 0);
        }
        const noKey = ellipseWith({});
        const element = { ...noKey.toDrawElement() };
        delete element.rotation;
        noKey.toDrawElement = () => element;
        assertBoundsClose(SpriteSerializer.computeShapesGeometryBounds([noKey]), expected, 0);
    });

    it('serializeした円・弧の描画要素は`rotation`を持ち、回していなければ0', () => {
        const data = SpriteSerializer.serialize([new Ellipse(10, 20, 40, 60, 'circle'), new Ellipse(10, 20, 40, 60, 'arc')]);
        assert.deepEqual(data.elements.map((e) => e.rotation), [0, 0]);
    });
});

describe('SpriteSerializer: 線の位置（版6）', () => {
    /**
     * 線の位置を指定した閉じた図形を種類ごとに作る。
     * @param {string} position - 線の位置
     * @returns {Array<object>} 四角・円・閉じたパス
     */
    function closedShapes(position) {
        return [
            new Rect(0, 0, 100, 100, '#000000', 4, null, position),
            new Ellipse(0, 0, 100, 100, 'circle', '#000000', 4, null, position),
            new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }], true, '#000000', 4, null, undefined, position),
        ];
    }

    it('内側・外側の閉じた要素はstrokeWidthの直後にstrokePositionを持つ', () => {
        for (const position of ['inside', 'outside']) {
            for (const shape of closedShapes(position)) {
                const element = SpriteSerializer.serialize([shape]).elements[0];
                const keys = Object.keys(element);
                assert.equal(element.strokePosition, position);
                assert.equal(keys.indexOf('strokePosition'), keys.indexOf('strokeWidth') + 1);
                assert.equal(keys[keys.length - 1], 'fillColor');
            }
        }
    });

    it('中央の閉じた要素・開いた線の要素はstrokePositionを持たない', () => {
        for (const shape of closedShapes('center')) {
            assert.equal('strokePosition' in SpriteSerializer.serialize([shape]).elements[0], false);
        }
        const open = [new Line(0, 0, 10, 10), makeBezierLine(0, 0, 10, 0), new Ellipse(0, 0, 10, 10, 'arc')];
        for (const shape of open) {
            assert.equal('strokePosition' in SpriteSerializer.serialize([shape]).elements[0], false);
        }
    });

    it('boundsは太さ4の四角で、内側は形のまま・中央は2・外側は4ずつ広い', () => {
        const boundsOf = (position) => SpriteSerializer.serialize([new Rect(0, 0, 100, 100, '#000000', 4, null, position)]).bounds;
        assertBoundsClose(boundsOf('inside'), { minX: 0, minY: 0, maxX: 100, maxY: 100 });
        assertBoundsClose(boundsOf('center'), { minX: -2, minY: -2, maxX: 102, maxY: 102 });
        assertBoundsClose(boundsOf('outside'), { minX: -4, minY: -4, maxX: 104, maxY: 104 });
    });

    it('線なしの要素は線の位置に関わらず広げない', () => {
        for (const position of ['inside', 'center', 'outside']) {
            const bounds = SpriteSerializer.serialize([new Rect(0, 0, 100, 100, null, 4, '#ff0000', position)]).bounds;
            assertBoundsClose(bounds, { minX: 0, minY: 0, maxX: 100, maxY: 100 });
        }
    });

    it('computeShapesBoundsはserializeのboundsと同じ値、computeShapesGeometryBoundsは線の位置で変わらない', () => {
        for (const position of ['inside', 'center', 'outside']) {
            const shapes = [new Rect(0, 0, 100, 100, '#000000', 4, null, position)];
            assert.deepEqual(SpriteSerializer.computeShapesBounds(shapes), SpriteSerializer.serialize(shapes).bounds);
            assert.deepEqual(SpriteSerializer.computeShapesGeometryBounds(shapes), { minX: 0, minY: 0, maxX: 100, maxY: 100 });
        }
    });

    it('resolveElementStrokePositionは内側・外側をそのまま返し、中央・未知の値・undefinedは中央', () => {
        assert.equal(resolveElementStrokePosition('inside'), 'inside');
        assert.equal(resolveElementStrokePosition('outside'), 'outside');
        for (const value of ['center', 'other', undefined, null, 1]) {
            assert.equal(resolveElementStrokePosition(value), 'center');
        }
    });
});

describe('SpriteSerializer: 線の端・角（版6）', () => {
    const capJoin = { strokeCap: 'square', strokeJoin: 'bevel' };

    /**
     * 初期値でない端・角を持つ5種類の図形を作る。
     * @returns {Array<object>} 図形
     */
    function makeShapes() {
        return [
            new Rect(0, 0, 10, 10, '#000000', 3, '#ff0000', 'inside', capJoin),
            new Ellipse(0, 0, 10, 10, 'circle', '#000000', 3, '#ff0000', 'inside', capJoin),
            new Path([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], true, '#000000', 3, '#ff0000', undefined, 'inside', capJoin),
            new Line(0, 0, 10, 10, '#000000', 3, null, capJoin),
            makeBezierLine(0, 0, 10, 10, '#000000', 3, null, capJoin),
        ];
    }

    it('初期値でない端・角の5種類の要素にキーがあり、strokeWidth（閉じた内側は位置）の後・fillColorの前', () => {
        for (const shape of makeShapes()) {
            const [element] = SpriteSerializer.serialize([{ kind: 'shape', shape }]).elements;
            const keys = Object.keys(element);
            assert.equal(element.strokeCap, 'square');
            assert.equal(element.strokeJoin, 'bevel');
            assert.equal(keys.indexOf('strokeJoin'), keys.indexOf('strokeCap') + 1);
            assert.equal(keys.at(-1), 'fillColor');
            const before = keys[keys.indexOf('strokeCap') - 1];
            assert.equal(before, 'strokePosition' in element ? 'strokePosition' : 'strokeWidth');
        }
    });

    it('初期値の要素にキーが無い', () => {
        const shape = new Rect(0, 0, 10, 10);
        const [element] = SpriteSerializer.serialize([{ kind: 'shape', shape }]).elements;
        assert.equal('strokeCap' in element, false);
        assert.equal('strokeJoin' in element, false);
    });

    it('resolveElementStrokeCap: 受理する値はそのまま、初期値・未知の値・相手の値は切り落とし', () => {
        assert.equal(resolveElementStrokeCap('round'), 'round');
        assert.equal(resolveElementStrokeCap('square'), 'square');
        for (const value of ['butt', 'other', 'bevel', 'miter', undefined, null, 1]) {
            assert.equal(resolveElementStrokeCap(value), 'butt');
        }
    });

    it('resolveElementStrokeJoin: 受理する値はそのまま、初期値・未知の値・相手の値はとがった角', () => {
        assert.equal(resolveElementStrokeJoin('round'), 'round');
        assert.equal(resolveElementStrokeJoin('bevel'), 'bevel');
        for (const value of ['miter', 'other', 'square', 'butt', undefined, null, 1]) {
            assert.equal(resolveElementStrokeJoin(value), 'miter');
        }
    });
});
