/**
 * 責務: 図形を作り直す規則が、元の図形の塗りのグラデーション（fillGradient）を受け継ぐことを検証する（規則ごとに describe）。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Path } from '../../js/shapes/Path.js';
import { Line } from '../../js/shapes/Line.js';
import { Curve } from '../../js/shapes/Curve.js';
import { Ellipse } from '../../js/shapes/Ellipse.js';
import { Rect } from '../../js/shapes/Rect.js';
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
import { planVertexInsertion, planVertexRemoval, outlineSourceOf } from '../../js/shapes/PathVertexRules.js';
import { planSplitAtVertices, planSegmentDeletion } from '../../js/shapes/PathSplitRules.js';
import { planCornerToggle } from '../../js/shapes/PathCornerRules.js';
import { planSegmentKindSwitch, SegmentKindSwitch } from '../../js/shapes/PathSegmentKindRules.js';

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

describe('PathVertexRules のグラデーションの受け継ぎ', () => {
    it('outlineSourceOf：直線・四角・今の曲線・パスの値を写す。値が無ければキーを持たない', () => {
        const g = makeGradient();
        const line = new Line(0, 0, 10, 0, '#000000', 2, '#ffffff', undefined, g);
        const rect = new Rect(0, 0, 100, 50, '#000000', 2, '#ffffff', undefined, undefined, g);
        const curve = new Curve(0, 0, 10, 0, '#000000', 2, '#ffffff', undefined, g);
        for (const shape of [line, rect, curve, makePath([[0, 0], [10, 0], [20, 5]], g)]) {
            assert.deepEqual(outlineSourceOf(shape.toJSON()).fillGradient, g);
        }
        assert.equal(Object.hasOwn(outlineSourceOf(new Line(0, 0, 10, 0).toJSON()), 'fillGradient'), false);
    });

    it('planVertexInsertion：四角（パスへの作り直し）・直線・今の曲線・開いたパス・閉じたパスへの追加で値を受け継ぐ', () => {
        const g = makeGradient();
        const closed = new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }], true, '#000000', 2, '#ffffff', undefined, undefined, undefined, undefined, g);
        const cases = [
            [new Rect(0, 0, 100, 50, '#000000', 2, '#ffffff', undefined, undefined, g), { x: 50, y: 0 }],
            [new Line(0, 0, 100, 0, '#000000', 2, '#ffffff', undefined, g), { x: 50, y: 0 }],
            [new Curve(0, 0, 100, 0, '#000000', 2, '#ffffff', undefined, g), { x: 50, y: 0 }],
            [makePath([[0, 0], [100, 0], [100, 100]], g), { x: 50, y: 0 }],
            [closed, { x: 50, y: 50 }],
        ];
        for (const [shape, point] of cases) {
            const plan = planVertexInsertion(shape, point, 1);
            assert.notEqual(plan, null, shape.type);
            assert.deepEqual(plan.shape.fillGradient, g, shape.type);
        }
    });

    it('planVertexRemoval：パスのまま・直線になる・今の曲線の点の削除で値を受け継ぐ', () => {
        const g = makeGradient();
        const path = makePath([[0, 0], [10, 0], [20, 5], [30, 5]], g);
        assert.deepEqual(planVertexRemoval([{ shape: path, vertexIndex: 1 }])[0].shape.fillGradient, g);
        const closed = new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }], true, '#000000', 2, '#ffffff', undefined, undefined, undefined, undefined, g);
        assert.deepEqual(planVertexRemoval([{ shape: closed, vertexIndex: 0 }])[0].shape.fillGradient, g);
        const rect = new Rect(0, 0, 100, 50, '#000000', 2, '#ffffff', undefined, undefined, g);
        assert.deepEqual(planVertexRemoval([{ shape: rect, vertexIndex: 0 }])[0].shape.fillGradient, g);
        const curve = new Curve(0, 0, 100, 0, '#000000', 2, '#ffffff', undefined, g);
        const item = planVertexRemoval([{ shape: curve, vertexIndex: 1 }])[0];
        assert.equal(item.shape.type, 'line');
        assert.deepEqual(item.shape.fillGradient, g);
    });
});

describe('PathSplitRules のグラデーションの受け継ぎ', () => {
    it('planSplitAtVertices：閉じたパス・四角・開いたパスの分割で、できたすべての線が値を受け継ぐ', () => {
        const g = makeGradient();
        const closed = new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }], true, '#000000', 2, '#ffffff', undefined, undefined, undefined, undefined, g);
        const rect = new Rect(0, 0, 100, 50, '#000000', 2, '#ffffff', undefined, undefined, g);
        const open = makePath([[0, 0], [10, 0], [20, 5], [30, 5]], g);
        const cases = [
            [closed, [0, 2]],
            [rect, [0, 1, 2, 3]],
            [open, [1, 2]],
        ];
        for (const [shape, indexes] of cases) {
            const plan = planSplitAtVertices(indexes.map((vertexIndex) => ({ shape, vertexIndex })));
            assert.equal(plan.length, 1, shape.type);
            assert.ok(plan[0].pieces.length >= 2, shape.type);
            for (const piece of plan[0].pieces) {
                assert.deepEqual(piece.fillGradient, g, shape.type);
            }
        }
    });

    it('planSegmentDeletion：閉じたパス・四角の区間の削除で、できた線が値を受け継ぐ', () => {
        const g = makeGradient();
        const closed = new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }], true, '#000000', 2, '#ffffff', undefined, undefined, undefined, undefined, g);
        const rect = new Rect(0, 0, 100, 50, '#000000', 2, '#ffffff', undefined, undefined, g);
        for (const shape of [closed, rect]) {
            const plan = planSegmentDeletion([0, 1].map((vertexIndex) => ({ shape, vertexIndex })));
            assert.equal(plan.length, 1, shape.type);
            assert.ok(plan[0].pieces.length >= 1, shape.type);
            for (const piece of plan[0].pieces) {
                assert.deepEqual(piece.fillGradient, g, shape.type);
            }
        }
    });

    it('値が無い図形の分割では、できた線も単色（fillGradient が null）', () => {
        const closed = new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }], true);
        const plan = planSplitAtVertices([{ shape: closed, vertexIndex: 1 }]);
        assert.equal(plan[0].pieces[0].fillGradient, null);
    });
});

describe('PathCornerRules・PathSegmentKindRules のグラデーションの受け継ぎ', () => {
    const smoothClosed = (g) => new Path(
        [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }, { x: 0, y: 100 }],
        true, '#000000', 2, '#ffffff', ['smooth', 'smooth', 'smooth', 'smooth'], undefined, undefined, undefined, g,
    );

    it('planCornerToggle：角の切り替えで値を受け継ぐ', () => {
        const g = makeGradient();
        const path = smoothClosed(g);
        const plan = planCornerToggle([{ shape: path, vertexIndex: 1 }]);
        assert.equal(plan.length, 1);
        assert.deepEqual(plan[0].path.fillGradient, g);
    });

    it('planSegmentKindSwitch：区間を曲線に・直線に で値を受け継ぐ', () => {
        const g = makeGradient();
        const straight = makePath([[0, 0], [100, 0], [100, 100]], g);
        const toCurve = planSegmentKindSwitch([0, 1].map((vertexIndex) => ({ shape: straight, vertexIndex })), SegmentKindSwitch.TO_CURVE);
        assert.equal(toCurve.length, 1);
        assert.deepEqual(toCurve[0].shape.fillGradient, g);
        const curved = smoothClosed(g);
        const toLine = planSegmentKindSwitch([0, 1].map((vertexIndex) => ({ shape: curved, vertexIndex })), SegmentKindSwitch.TO_LINE);
        assert.equal(toLine.length, 1);
        assert.deepEqual(toLine[0].shape.fillGradient, g);
    });

    it('planSegmentKindSwitch：今の曲線を直線にしても値を受け継ぐ', () => {
        const g = makeGradient();
        const curve = new Curve(0, 0, 100, 0, '#000000', 2, '#ffffff', undefined, g);
        const plan = planSegmentKindSwitch([0, 2].map((vertexIndex) => ({ shape: curve, vertexIndex })), SegmentKindSwitch.TO_LINE);
        assert.equal(plan.length, 1);
        assert.equal(plan[0].shape.type, 'line');
        assert.deepEqual(plan[0].shape.fillGradient, g);
    });
});
