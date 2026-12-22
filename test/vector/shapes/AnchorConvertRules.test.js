/**
 * 責務: 点の切り替えの組み立て（canConvertAnchor・planAnchorRetraction・planAnchorPull・planAnchorSmoothing・planAnchorToggle）を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { canConvertAnchor, planAnchorRetraction, planAnchorPull, planAnchorSmoothing, planAnchorToggle } from '../../../js/vector/shapes/AnchorConvertRules.js';
import { retractAnchorHandles, pullAnchorHandles, smoothAnchorHandles, isSmoothAnchor } from '../../../js/common/shapes/BezierHandle.js';
import { Path, SEGMENT_KIND_LINE, SEGMENT_KIND_BEZIER } from '../../../js/common/shapes/Path.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';

const KINDS = { line: SEGMENT_KIND_LINE, bezier: SEGMENT_KIND_BEZIER };
/** 座標の点を作る。
 * @param {number} x - X座標
 * @param {number} y - Y座標
 * @returns {{x: number, y: number}} 点
 */
const P = (x, y) => ({ x, y });
/** ベジェ区間の指定を作る。
 * @param {{x: number, y: number}} c1 - 制御点1
 * @param {{x: number, y: number}} c2 - 制御点2
 * @returns {{kind: string, control1: object, control2: object}} 区間の指定
 */
const bez = (c1, c2) => ({ kind: SEGMENT_KIND_BEZIER, control1: c1, control2: c2 });
const LINE = { kind: SEGMENT_KIND_LINE };
const GRADIENT = {
    type: 'linear',
    stops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#0000ff' }],
    origin: { x: 0, y: 5 },
    unitX: { x: 10, y: 5 },
    unitY: { x: 0, y: 15 },
};

/**
 * スタイルを全部入れた、なめらかな点（番号1）を持つ閉じたパスを作る。
 * @returns {Path} パス
 */
function styledSmoothPath() {
    return new Path(
        [P(0, 0), P(50, 0), P(50, 50)],
        true,
        '#010203',
        4,
        '#0a0b0c',
        [bez(P(10, 0), P(40, 0)), bez(P(60, 0), P(50, 40)), LINE],
        'inside',
        { strokeCap: 'square', strokeJoin: 'round' },
        GRADIENT,
    );
}

/**
 * 結果が区間以外の項目を元と同じに持つことを確かめる。
 * @param {Path} result - 結果
 * @param {Path} source - 元
 */
function assertSameExceptSegments(result, source) {
    const a = { ...result.toJSON(), segments: null, id: null };
    const b = { ...source.toJSON(), segments: null, id: null };
    assert.deepEqual(a, b);
}

describe('canConvertAnchor', () => {
    it('パスで番号が範囲内の整数なら真', () => {
        const path = styledSmoothPath();
        assert.equal(canConvertAnchor(path, 0), true);
        assert.equal(canConvertAnchor(path, 2), true);
    });

    it('範囲外・整数でない番号は偽', () => {
        const path = styledSmoothPath();
        assert.equal(canConvertAnchor(path, -1), false);
        assert.equal(canConvertAnchor(path, 3), false);
        assert.equal(canConvertAnchor(path, 1.5), false);
        assert.equal(canConvertAnchor(path, '1'), false);
        assert.equal(canConvertAnchor(path, NaN), false);
    });

    it('直線の図形・四角・円は偽', () => {
        assert.equal(canConvertAnchor(new Line(0, 0, 10, 0), 0), false);
        assert.equal(canConvertAnchor(new Rect(0, 0, 10, 10), 0), false);
        assert.equal(canConvertAnchor(new Ellipse(0, 0, 10, 10), 0), false);
    });
});

describe('planAnchorRetraction', () => {
    it('新しいパスを返し、区間は BezierHandle の結果と同じ・スタイルは同じ・id は null', () => {
        const path = styledSmoothPath();
        path.id = 'p1';
        const before = JSON.stringify(path.toJSON());
        const result = planAnchorRetraction(path, 1);
        assert.ok(result instanceof Path);
        assert.notEqual(result, path);
        assert.equal(result.id, null);
        assert.deepEqual(result.toJSON().segments, retractAnchorHandles(path.toJSON(), 1, KINDS));
        assertSameExceptSegments(result, path);
        assert.equal(result.toJSON().strokePosition, 'inside');
        assert.equal(result.toJSON().strokeCap, 'square');
        assert.deepEqual(result.toJSON().fillGradient, GRADIENT);
        assert.equal(JSON.stringify(path.toJSON()), before);
        assert.equal(isSmoothAnchor(result.toJSON(), 1), false);
    });

    it('ヒゲの無い点・不正な番号は null', () => {
        const path = styledSmoothPath();
        const plain = new Path([P(0, 0), P(50, 0), P(50, 50)], false, '#000000', 2, null, [LINE, LINE]);
        assert.equal(planAnchorRetraction(plain, 1), null);
        assert.equal(planAnchorRetraction(path, 9), null);
        assert.equal(planAnchorRetraction(path, -1), null);
        assert.equal(planAnchorRetraction(path, 0.5), null);
    });

    it('直線の図形・四角・円は null', () => {
        assert.equal(planAnchorRetraction(new Line(0, 0, 10, 0), 0), null);
        assert.equal(planAnchorRetraction(new Rect(0, 0, 10, 10), 0), null);
        assert.equal(planAnchorRetraction(new Ellipse(0, 0, 10, 10), 0), null);
    });
});

describe('planAnchorPull', () => {
    it('新しいパスを返し、区間は BezierHandle の結果と同じ・スタイルは同じ・id は null・元は変わらない', () => {
        const path = new Path([P(0, 0), P(50, 0), P(50, 50)], false, '#010203', 4, null, [LINE, LINE], undefined, { strokeCap: 'round' });
        path.id = 'p2';
        const before = JSON.stringify(path.toJSON());
        const result = planAnchorPull(path, 1, P(70, 0));
        assert.ok(result instanceof Path);
        assert.equal(result.id, null);
        assert.deepEqual(result.toJSON().segments, pullAnchorHandles(path.toJSON(), 1, P(70, 0), KINDS));
        assertSameExceptSegments(result, path);
        assert.equal(result.toJSON().strokeCap, 'round');
        assert.equal(isSmoothAnchor(result.toJSON(), 1), true);
        assert.equal(JSON.stringify(path.toJSON()), before);
    });

    it('点から point への向きで出る側のヒゲが引き出される', () => {
        const path = new Path([P(0, 0), P(50, 0), P(50, 50)], false, '#000000', 2, null, [LINE, LINE]);
        const segments = planAnchorPull(path, 1, P(50, 20)).toJSON().segments;
        assert.deepEqual(segments[1].control1, P(50, 20));
        assert.deepEqual(segments[0].control2, P(50, -20));
    });

    it('引いた長さが0でしまうものが無いときは null でなく元と同じ中身の新しいパス', () => {
        const path = new Path([P(0, 0), P(50, 0), P(50, 50)], false, '#000000', 2, null, [LINE, LINE]);
        const result = planAnchorPull(path, 1, P(50, 0));
        assert.ok(result instanceof Path);
        assert.notEqual(result, path);
        assert.deepEqual(result.toJSON().segments, path.toJSON().segments);
    });

    it('パスでない・不正な番号は null', () => {
        const path = styledSmoothPath();
        assert.equal(planAnchorPull(path, 3, P(1, 1)), null);
        assert.equal(planAnchorPull(path, -1, P(1, 1)), null);
        assert.equal(planAnchorPull(new Line(0, 0, 10, 0), 0, P(1, 1)), null);
        assert.equal(planAnchorPull(new Rect(0, 0, 10, 10), 0, P(1, 1)), null);
        assert.equal(planAnchorPull(new Ellipse(0, 0, 10, 10), 0, P(1, 1)), null);
    });
});

describe('planAnchorSmoothing', () => {
    it('新しいパスを返し、区間は smoothAnchorHandles と同じ・スタイルは同じ・id は null・元は変わらない', () => {
        const path = new Path([P(0, 0), P(50, 0), P(50, 50)], true, '#010203', 4, '#0a0b0c', [LINE, LINE, LINE], 'inside', { strokeCap: 'square' }, GRADIENT);
        path.id = 'p1';
        const before = JSON.stringify(path.toJSON());
        const result = planAnchorSmoothing(path, 1);
        assert.ok(result instanceof Path);
        assert.notEqual(result, path);
        assert.equal(result.id, null);
        assert.deepEqual(result.toJSON().segments, smoothAnchorHandles(path.toJSON(), 1, KINDS));
        assertSameExceptSegments(result, path);
        assert.equal(result.toJSON().strokePosition, 'inside');
        assert.equal(JSON.stringify(path.toJSON()), before);
        assert.equal(isSmoothAnchor(result.toJSON(), 1), true);
    });

    it('開いた線の端・不正な番号は null', () => {
        const path = new Path([P(0, 0), P(50, 0), P(50, 50)], false, '#000000', 2, null, [LINE, LINE]);
        assert.equal(planAnchorSmoothing(path, 0), null);
        assert.equal(planAnchorSmoothing(path, 2), null);
        assert.equal(planAnchorSmoothing(path, 9), null);
    });

    it('直線の図形・四角・円は null', () => {
        assert.equal(planAnchorSmoothing(new Line(0, 0, 10, 0), 0), null);
        assert.equal(planAnchorSmoothing(new Rect(0, 0, 10, 10), 0), null);
        assert.equal(planAnchorSmoothing(new Ellipse(0, 0, 10, 10), 0), null);
    });
});

describe('planAnchorToggle', () => {
    it('ヒゲのある点は planAnchorRetraction と同じ', () => {
        const path = styledSmoothPath();
        assert.deepEqual(planAnchorToggle(path, 1).toJSON().segments, planAnchorRetraction(path, 1).toJSON().segments);
    });

    it('ヒゲの無い点は planAnchorSmoothing と同じ', () => {
        const path = new Path([P(0, 0), P(50, 0), P(50, 50)], false, '#000000', 2, null, [LINE, LINE]);
        assert.deepEqual(planAnchorToggle(path, 1).toJSON().segments, planAnchorSmoothing(path, 1).toJSON().segments);
    });

    it('直線どうしの点に2回当てると元の区間（すべて line）に戻る', () => {
        const path = new Path([P(0, 0), P(50, 0), P(50, 50)], false, '#000000', 2, null, [LINE, LINE]);
        const once = planAnchorToggle(path, 1);
        assert.equal(isSmoothAnchor(once.toJSON(), 1), true);
        const twice = planAnchorToggle(once, 1);
        assert.deepEqual(twice.toJSON().segments, [LINE, LINE]);
    });

    it('パスでない・端のヒゲの無い点・不正な番号は null', () => {
        const path = new Path([P(0, 0), P(50, 0), P(50, 50)], false, '#000000', 2, null, [LINE, LINE]);
        assert.equal(planAnchorToggle(new Rect(0, 0, 10, 10), 0), null);
        assert.equal(planAnchorToggle(path, 0), null);
        assert.equal(planAnchorToggle(path, 7), null);
    });
});
