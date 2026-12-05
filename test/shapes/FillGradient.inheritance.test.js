/**
 * 責務: 図形を作り直す規則が、元の図形の塗りのグラデーション（fillGradient）を受け継ぐことを検証する（規則ごとに describe）。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Path } from '../../js/shapes/Path.js';
import { Line } from '../../js/shapes/Line.js';
import { Curve } from '../../js/shapes/Curve.js';
import { Ellipse } from '../../js/shapes/Ellipse.js';
import {
    buildClosedPath,
    buildJoinedPath,
    buildJoinedPathAt,
    buildExtendedPath,
    chainSourceOf,
    planJoin,
    addDrawnPoint,
    removeLastDrawnPoint,
    buildFinishedDrawnLine
} from '../../js/shapes/PathJoinRules.js';

/**
 * グラデーションの値を作る。
 * @param {string} [color] - 始まりの色
 * @returns {Object} 値
 */
function makeGradient(color = '#ff0000') {
    return {
        type: 'radial',
        stops: [{ offset: 0, color }, { offset: 1, color: '#0000ff' }],
        origin: { x: 5, y: 6 },
        unitX: { x: 55, y: 6 },
        unitY: { x: 5, y: 56 },
    };
}

/**
 * 開いたパスを作る。
 * @param {Array<Array<number>>} pts - 頂点
 * @param {Object|null} gradient - グラデーション
 * @returns {Path} パス
 */
function makePath(pts, gradient) {
    return new Path(pts.map(([x, y]) => ({ x, y })), false, '#000000', 2, '#ffffff', undefined, undefined, undefined, undefined, gradient);
}

describe('PathJoinRules のグラデーションの受け継ぎ', () => {
    it('buildClosedPath：開いたパスの値を受け継ぐ', () => {
        const g = makeGradient();
        const result = buildClosedPath(makePath([[0, 0], [100, 0], [100, 100]], g), 1);
        assert.deepEqual(result.fillGradient, g);
    });

    it('buildClosedPath：弧の値を受け継ぐ', () => {
        const g = makeGradient();
        const arc = new Ellipse(0, 0, 60, 40, 'arc', '#000000', 2, '#ffffff', undefined, undefined, g);
        assert.equal(arc.toJSON().type, 'arc');
        const result = buildClosedPath(arc, 1);
        assert.deepEqual(result.fillGradient, g);
        assert.deepEqual(chainSourceOf(arc.toJSON()).fillGradient, g);
    });

    it('buildJoinedPath：基準の線Aの値を受け継ぎ、Bの値は使わない', () => {
        const ga = makeGradient('#111111');
        const gb = makeGradient('#222222');
        const a = makePath([[0, 0], [10, 0], [20, 0]], ga);
        const b = makePath([[20, 0], [30, 0]], gb);
        assert.deepEqual(buildJoinedPath(a, b, 1).fillGradient, ga);
        const aNone = makePath([[0, 0], [10, 0], [20, 0]], null);
        assert.equal(buildJoinedPath(aNone, b, 1).fillGradient, null);
    });

    it('buildJoinedPathAt・planJoin：Aの値を受け継ぐ', () => {
        const ga = makeGradient('#111111');
        const a = makePath([[0, 0], [10, 0], [20, 0]], ga);
        const b = makePath([[20, 0], [30, 0]], makeGradient('#222222'));
        assert.deepEqual(buildJoinedPathAt(a, 'end', b, 'start', 1).fillGradient, ga);
        a.id = 1;
        b.id = 2;
        assert.deepEqual(planJoin([a, b], 1).path.fillGradient, ga);
    });

    it('buildJoinedPath：直線Aの値を受け継ぐ', () => {
        const g = makeGradient();
        const a = new Line(0, 0, 10, 0, '#000000', 2, '#ffffff', undefined, g);
        const b = new Line(10, 0, 20, 0, '#000000', 2, '#ffffff');
        assert.deepEqual(buildJoinedPath(a, b, 1).fillGradient, g);
    });

    it('buildExtendedPath：描き足しで元の値を受け継ぐ', () => {
        const g = makeGradient();
        const result = buildExtendedPath(makePath([[0, 0], [10, 0]], g), 'end', { x: 20, y: 5 }, 1);
        assert.deepEqual(result.fillGradient, g);
    });

    it('chainSourceOf：今の曲線の値を写す。値が無ければキーを持たない', () => {
        const g = makeGradient();
        const curve = new Curve(0, 0, 10, 0, '#000000', 2, '#ffffff', undefined, g);
        const data = curve.toJSON();
        const src = chainSourceOf(data);
        assert.deepEqual(src.fillGradient, g);
        assert.notEqual(src.fillGradient, undefined);
        const none = chainSourceOf(new Curve(0, 0, 10, 0).toJSON());
        assert.equal(Object.hasOwn(none, 'fillGradient'), false);
    });

    it('作成途中の線：点を足す・消す・終える結果が、作成途中の線の値を受け継ぐ', () => {
        const g = makeGradient();
        const drawn = makePath([[0, 0], [10, 0]], g);
        assert.deepEqual(addDrawnPoint(drawn).fillGradient, g);
        const three = makePath([[0, 0], [10, 0], [20, 5]], g);
        assert.deepEqual(removeLastDrawnPoint(three).fillGradient, g);
        const twoLine = new Line(0, 0, 10, 0, '#000000', 2, '#ffffff', undefined, g);
        assert.deepEqual(removeLastDrawnPoint(twoLine), null);
        assert.deepEqual(addDrawnPoint(twoLine).fillGradient, g);
        assert.deepEqual(buildFinishedDrawnLine(three).fillGradient, g);
        assert.deepEqual(buildFinishedDrawnLine(makePath([[0, 0], [10, 0], [10, 10], [5, 5]], g), true).fillGradient, g);
    });
});
