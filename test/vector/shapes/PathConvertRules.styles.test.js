/**
 * 責務: 変換の規則（PathConvertRules）が、四角・円・弧・直線の見た目の値（線の色・太さ・位置・端・角・塗り・グラデーション）をパスへ引き継ぐことを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildConvertedPath } from '../../../js/vector/shapes/PathConvertRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Line } from '../../../js/common/shapes/Line.js';

const CAP_JOIN = { strokeCap: 'round', strokeJoin: 'bevel' };

/**
 * グラデーションの値を作る。
 * @param {'linear'|'radial'} type 種類
 * @returns {Object} 値
 */
function makeGradient(type) {
    return {
        type,
        stops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#0000ff' }],
        origin: { x: 5, y: 6 },
        unitX: { x: 55, y: 6 },
        unitY: { x: 5, y: 56 }
    };
}

/**
 * 4種類の図形を同じスタイルで作る。
 * @param {string} position 閉じた形の線の位置
 * @param {Object|null} gradient グラデーション
 * @returns {Array<Object>} 図形
 */
function makeShapes(position, gradient) {
    return [
        new Rect(0, 0, 60, 40, '#112233', 5, '#445566', position, CAP_JOIN, gradient),
        new Ellipse(0, 0, 60, 40, 'circle', '#112233', 5, '#445566', position, CAP_JOIN, gradient),
        new Ellipse(0, 0, 60, 40, 'arc', '#112233', 5, '#445566', position, CAP_JOIN, gradient),
        new Line(0, 0, 60, 40, '#112233', 5, '#445566', CAP_JOIN, gradient)
    ];
}

describe('PathConvertRules の引き継ぐ値', () => {
    it('線の色・太さ・塗りの色・線の端・線の角が同じ', () => {
        for (const shape of makeShapes('center', null)) {
            const result = buildConvertedPath(shape);
            assert.equal(result.strokeColor, '#112233', shape.type);
            assert.equal(result.strokeWidth, 5, shape.type);
            assert.equal(result.fillColor, '#445566', shape.type);
            assert.equal(result.strokeCap, 'round', shape.type);
            assert.equal(result.strokeJoin, 'bevel', shape.type);
        }
    });

    it('線の位置：四角・円は内側・外側・中央のまま、弧・直線は null（中央）', () => {
        for (const position of ['inside', 'outside', 'center']) {
            const [rect, circle, arc, line] = makeShapes(position, null).map(buildConvertedPath);
            assert.equal(rect.strokePosition, rect.isClosedOutline() ? position : null);
            assert.equal(circle.strokePosition, position);
            assert.equal(arc.strokePosition, null);
            assert.equal(line.strokePosition, null);
        }
    });

    it('グラデーション（線形・円形）は絵の上の位置のまま同じ値', () => {
        for (const type of ['linear', 'radial']) {
            const gradient = makeGradient(type);
            for (const shape of makeShapes('center', gradient)) {
                assert.deepEqual(buildConvertedPath(shape).fillGradient, gradient, `${type} ${shape.type}`);
            }
        }
    });

    it('グラデーションが無い図形は単色（null）のまま', () => {
        for (const shape of makeShapes('center', null)) {
            assert.equal(buildConvertedPath(shape).fillGradient, null, shape.type);
        }
    });

    it('線の端・角が初期値の図形は初期値のまま', () => {
        const rect = new Rect(0, 0, 60, 40);
        const result = buildConvertedPath(rect);
        assert.equal(result.strokeCap, 'butt');
        assert.equal(result.strokeJoin, 'miter');
    });
});
