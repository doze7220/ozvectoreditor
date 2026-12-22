/**
 * 責務: 線を含む外枠にとがった角の先・四角の端の点が正確に入ること（`serialize`の`bounds`・`computeShapesBounds`・`computeShapesGeometryBounds`）を、公開APIのみを通して検証する。
 * 値は手で求めた式で比べる。端・角が効くかの判定（`getStrokeCapJoinUse`）と外枠の一致も確かめる。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Path, SEGMENT_KIND_LINE } from '../../../js/common/shapes/Path.js';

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

const TOLERANCE = 1e-9;

/**
 * 外枠の4値を許容誤差つきで比べる。
 * @param {object} actual - 実際の外枠
 * @param {{minX: number, minY: number, maxX: number, maxY: number}} expected - 期待する外枠
 * @returns {void}
 */
function assertBounds(actual, expected) {
    for (const key of ['minX', 'minY', 'maxX', 'maxY']) {
        assert.ok(Math.abs(actual[key] - expected[key]) <= TOLERANCE, `${key}: ${actual[key]} != ${expected[key]}`);
    }
}

/**
 * 図形へidを付けて返す。
 * @param {object} shape - 図形
 * @returns {object} 同じ図形
 */
function withId(shape) {
    shape.id = 'T';
    return shape;
}

/**
 * 線を含む外枠（`serialize`の`bounds`）を返す。
 * @param {object} shape - 図形
 * @returns {object} 外枠
 */
function boundsOf(shape) {
    return SpriteSerializer.serialize([withId(shape)]).bounds;
}

/**
 * 開いた・閉じたパスを作る（太さ2・塗りなし）。
 * @param {Array<{x: number, y: number}>} points - 頂点
 * @param {boolean} closed - 閉じるか
 * @param {{strokeCap?: string, strokeJoin?: string}} [capJoin] - 端・角
 * @param {number} [width] - 線の太さ
 * @param {string} [position] - 線の位置
 * @returns {Path} パス
 */
function pathOf(points, closed, capJoin = {}, width = 2, position = 'center') {
    return new Path(points, closed, '#000000', width, null, SEGMENT_KIND_LINE, position, capJoin);
}

const TRIANGLE = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 10 }];

/**
 * 回転の変換（原点まわり）。
 * @param {number} angle - ラジアン
 * @returns {{a: number, b: number, c: number, d: number, e: number, f: number}} 変換
 */
function rotation(angle) {
    return { a: Math.cos(angle), b: Math.sin(angle), c: -Math.sin(angle), d: Math.cos(angle), e: 0, f: 0 };
}

describe('SpriteSerializer 外枠: とがった角の先', () => {
    it('開いたパス(0,0)→(10,0)→(0,10)・太さ2・とがった角は、つなぎ目(10,0)の先が入る', () => {
        const bounds = boundsOf(pathOf(TRIANGLE, false, { strokeJoin: 'miter' }));
        assertBounds(bounds, { minX: -1, minY: -1, maxX: 10 + 1 + Math.SQRT2, maxY: 11 });
    });

    it('面取り・丸い角では太さの半分の広げ方のまま', () => {
        for (const strokeJoin of ['bevel', 'round']) {
            assertBounds(boundsOf(pathOf(TRIANGLE, false, { strokeJoin })), { minX: -1, minY: -1, maxX: 11, maxY: 11 });
        }
    });

    it('miterLimit: 内側の角度12°は入り、11°は面取りで入らない', () => {
        const build = (degrees) => {
            const theta = (degrees * Math.PI) / 180;
            return pathOf([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100 - 50 * Math.cos(theta), y: 50 * Math.sin(theta) }], false);
        };
        const inside = boundsOf(build(12));
        assert.ok(Math.abs(inside.maxX - (100 + 1 / Math.tan((6 * Math.PI) / 180))) < 1e-9);
        assertBounds(boundsOf(build(11)), { ...boundsOf(build(11)), maxX: 101 });
    });

    it('閉じたパスは最後→最初のつなぎ目の先も入る', () => {
        // 閉じた三角形(0,0)(10,0)(0,10)・中央・太さ2: (10,0)と(0,10)で内側45°、(0,0)で90°
        assertBounds(boundsOf(pathOf(TRIANGLE, true)), { minX: -1 - 0, minY: -1, maxX: 11 + Math.SQRT2, maxY: 11 + Math.SQRT2 });
    });

    it('内側の線は足さない（形の範囲そのもの）', () => {
        const shape = pathOf(TRIANGLE, true, {}, 2, 'inside');
        assertBounds(boundsOf(shape), SpriteSerializer.computeShapesGeometryBounds([withId(shape)]));
    });

    it('外側の線は太さの全部を半分の幅として求め、中央なら太さの半分で求める', () => {
        assertBounds(boundsOf(pathOf(TRIANGLE, true, {}, 2, 'outside')), {
            minX: -2, minY: -2, maxX: 12 + 2 * Math.SQRT2, maxY: 12 + 2 * Math.SQRT2,
        });
        assertBounds(boundsOf(pathOf(TRIANGLE, true, {}, 2, 'center')), {
            minX: -1, minY: -1, maxX: 11 + Math.SQRT2, maxY: 11 + Math.SQRT2,
        });
    });

    it('縦横に沿った四角は今までと同じ値', () => {
        assertBounds(boundsOf(new Rect(0, 0, 10, 10, '#000000', 2)), { minX: -1, minY: -1, maxX: 11, maxY: 11 });
        assertBounds(boundsOf(new Rect(0, 0, 10, 10, '#000000', 2, null, 'outside')), { minX: -2, minY: -2, maxX: 12, maxY: 12 });
    });

    it('長さ0の区間を含むパスでも、残った区間のつなぎ目で先が入る', () => {
        const points = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 10 }];
        assertBounds(boundsOf(pathOf(points, false)), { minX: -1, minY: -1, maxX: 10 + 1 + Math.SQRT2, maxY: 11 });
    });
});

describe('SpriteSerializer 外枠: 四角の端', () => {
    it('直線(0,0)→(10,10)・太さ2・四角の端は端の角が入り、切り落とし・丸では入らない', () => {
        assertBounds(boundsOf(new Line(0, 0, 10, 10, '#000000', 2, null, { strokeCap: 'square' })), {
            minX: -Math.SQRT2, minY: -Math.SQRT2, maxX: 10 + Math.SQRT2, maxY: 10 + Math.SQRT2,
        });
        for (const strokeCap of ['butt', 'round']) {
            assertBounds(boundsOf(new Line(0, 0, 10, 10, '#000000', 2, null, { strokeCap })), { minX: -1, minY: -1, maxX: 11, maxY: 11 });
        }
    });

    it('ヒゲの曲線のパス・回した弧の四角の端も入る', () => {
        const curve = (strokeCap) => makeBezierLine(0, 0, 40, 40, '#000000', 2, null, { strokeCap });
        const wider = boundsOf(curve('square'));
        const base = boundsOf(curve('butt'));
        assert.ok(wider.minX < base.minX - 1e-9 || wider.minY < base.minY - 1e-9 || wider.maxX > base.maxX + 1e-9 || wider.maxY > base.maxY + 1e-9);
        const arc = (strokeCap) => new Ellipse(0, 0, 60, 20, 'arc', '#000000', 2, null, 'center', { strokeCap }).createTransformed(rotation(Math.PI / 5));
        const arcWider = boundsOf(arc('square'));
        const arcBase = boundsOf(arc('butt'));
        assert.ok(arcWider.minX < arcBase.minX - 1e-9 || arcWider.minY < arcBase.minY - 1e-9 || arcWider.maxX > arcBase.maxX + 1e-9 || arcWider.maxY > arcBase.maxY + 1e-9);
    });

    it('すべて同じ点の線は四角の端でも今の広げ方のまま', () => {
        assertBounds(boundsOf(new Line(5, 5, 5, 5, '#000000', 2, null, { strokeCap: 'square' })), { minX: 4, minY: 4, maxX: 6, maxY: 6 });
    });
});

describe('SpriteSerializer 外枠: 複合パス・線なし・線を含まない外枠', () => {
    /**
     * 複合パスのフォルダを作る。
     * @param {Array<object>} shapes - 中の図形（描画順。先頭が一番下）
     * @returns {object} フォルダのアイテム
     */
    const compoundOf = (shapes) => ({
        kind: 'group', id: 'c', compound: true, children: shapes.map((shape) => ({ kind: 'shape', shape: withIdOf(shape) })),
    });
    let counter = 0;
    /**
     * 図形へ一意のidを付ける。
     * @param {object} shape - 図形
     * @returns {object} 同じ図形
     */
    function withIdOf(shape) {
        counter += 1;
        shape.id = `S${counter}`;
        return shape;
    }

    it('複合パスは一番下の図形の端・角で求め、中の別の図形の値は効かない', () => {
        const top = [{ x: 100, y: 0 }, { x: 110, y: 0 }, { x: 100, y: 10 }];
        const bevelBottom = compoundOf([pathOf(TRIANGLE, true, { strokeJoin: 'bevel' }), pathOf(top, true, { strokeJoin: 'miter' })]);
        assertBounds(SpriteSerializer.serialize([bevelBottom]).bounds, { minX: -1, minY: -1, maxX: 111, maxY: 11 });
        const miterBottom = compoundOf([pathOf(TRIANGLE, true, { strokeJoin: 'miter' }), pathOf(top, true, { strokeJoin: 'bevel' })]);
        assertBounds(SpriteSerializer.serialize([miterBottom]).bounds, {
            minX: -1, minY: -1, maxX: 111 + Math.SQRT2, maxY: 11 + Math.SQRT2,
        });
    });

    it('線なしの要素は変わらない', () => {
        const shape = new Path(TRIANGLE, true, null, 2, '#ff0000', SEGMENT_KIND_LINE, 'center', { strokeJoin: 'miter' });
        assertBounds(boundsOf(shape), { minX: 0, minY: 0, maxX: 10, maxY: 10 });
    });

    it('線を含まない外枠（computeShapesGeometryBounds）は変わらない', () => {
        const shape = withId(pathOf(TRIANGLE, false, { strokeCap: 'square', strokeJoin: 'miter' }));
        assertBounds(SpriteSerializer.computeShapesGeometryBounds([shape]), { minX: 0, minY: 0, maxX: 10, maxY: 10 });
    });

    it('computeShapesBoundsはserializeのboundsと同じ値', () => {
        const shape = withId(pathOf(TRIANGLE, false, { strokeCap: 'square', strokeJoin: 'miter' }));
        assert.deepEqual(SpriteSerializer.computeShapesBounds([shape]), SpriteSerializer.serialize([shape]).bounds);
    });
});

describe('SpriteSerializer 外枠: 効く判定と外枠の一致', () => {
    const squareShape = (capJoin) => new Rect(0, 0, 40, 30, '#000000', 4, null, 'center', capJoin).createTransformed(rotation(Math.PI / 4));
    const cases = [
        { name: '45°回した四角', make: squareShape },
        { name: '円', make: (capJoin) => new Ellipse(0, 0, 40, 30, 'circle', '#000000', 4, null, 'center', capJoin) },
        { name: '回した弧', make: (capJoin) => new Ellipse(0, 0, 60, 20, 'arc', '#000000', 4, null, 'center', capJoin).createTransformed(rotation(Math.PI / 5)) },
        { name: '直線', make: (capJoin) => new Line(0, 0, 30, 20, '#000000', 4, null, capJoin) },
        { name: 'ヒゲの曲線のパス（2点）', make: (capJoin) => makeBezierLine(0, 0, 30, 20, '#000000', 4, null, capJoin) },
        { name: '頂点2つの開いたパス', make: (capJoin) => pathOf([{ x: 0, y: 0 }, { x: 30, y: 20 }], false, capJoin, 4) },
        { name: '頂点3つの開いたパス（直角でない）', make: (capJoin) => pathOf([{ x: 0, y: 0 }, { x: 30, y: 10 }, { x: 10, y: 40 }], false, capJoin, 4) },
        { name: '閉じたパス', make: (capJoin) => pathOf([{ x: 0, y: 0 }, { x: 30, y: 10 }, { x: 10, y: 40 }], true, capJoin, 4) },
    ];

    /**
     * 外枠が2つの設定で違うか。
     * @param {object} a - 外枠
     * @param {object} b - 外枠
     * @returns {boolean} 違えばtrue
     */
    const differs = (a, b) => ['minX', 'minY', 'maxX', 'maxY'].some((key) => Math.abs(a[key] - b[key]) > 1e-9);

    for (const { name, make } of cases) {
        it(`${name}: 端・角が効く判定のときだけ四角の端・とがった角で外枠が広がる`, () => {
            const use = make({}).getStrokeCapJoinUse();
            assert.equal(differs(boundsOf(make({ strokeCap: 'square' })), boundsOf(make({ strokeCap: 'butt' }))), use.cap);
            assert.equal(differs(boundsOf(make({ strokeJoin: 'miter' })), boundsOf(make({ strokeJoin: 'bevel' }))), use.join);
        });
    }
});
