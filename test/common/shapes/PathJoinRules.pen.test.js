/**
 * 責務: ペンの押したまま引いたヒゲの組み立て（PathJoinRulesの`applyDrawnLinePress`・`getDrawnTip`・`acceptsDrawnHandleDrag`・
 * 閉じる区間の`startHandle`・結合の計画の`handles`）を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    acceptsDrawnHandleDrag,
    applyDrawnLinePress,
    getDrawnTip,
    getLastDrawnPoint,
    addDrawnPoint,
    moveDrawnTip,
    removeLastDrawnPoint,
    buildFinishedDrawnLine,
    planDrawnLineJoin,
    lineEndpointOf
} from '../../../js/common/shapes/PathJoinRules.js';
import { DRAWN_LINE_PRESS_ACTION as ACTION } from '../../../js/common/shapes/DrawnLinePressRules.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Path } from '../../../js/common/shapes/Path.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { isSmoothAnchor } from '../../../js/common/shapes/BezierHandle.js';

const TOLERANCE = 0.5;

/**
 * 点を作る。
 * @param {number} x X座標
 * @param {number} y Y座標
 * @returns {{x: number, y: number}}
 */
function p(x, y) {
    return { x, y };
}

/**
 * 曲がり方を持つ区間の値を作る。
 * @param {{x: number, y: number}} c1 始点側の引っ張る点
 * @param {{x: number, y: number}} c2 終点側の引っ張る点
 * @returns {Object}
 */
function bez(c1, c2) {
    return { kind: 'bezier', control1: c1, control2: c2 };
}

/**
 * ペンの作成途中の線を作る（点は`[P0..Pn, T]`、区間は`[s1..sn, t]`）。
 * @param {Array<{x: number, y: number}>} points 頂点
 * @param {Array<string|Object>} specs 区間の指定
 * @returns {Path}
 */
function draft(points, specs) {
    return new Path(points, false, '#112233', 3, null, specs);
}

/**
 * 図形に id を付けて返す。
 * @param {Object} shape 図形
 * @param {string} id id
 * @returns {Object} 同じ図形
 */
function withId(shape, id) {
    shape.id = id;
    return shape;
}

const OUT = p(120, 0);
const IN = p(80, 0);
const HANDLES = Object.freeze({ out: OUT, in: IN, broken: false });

describe('acceptsDrawnHandleDrag', () => {
    it('ペンだけ真。曲線のツール・不明な値は偽', () => {
        assert.equal(acceptsDrawnHandleDrag('pen'), true);
        assert.equal(acceptsDrawnHandleDrag('curve'), false);
        assert.equal(acceptsDrawnHandleDrag('line'), false);
        assert.equal(acceptsDrawnHandleDrag(undefined), false);
    });
});

describe('getDrawnTip', () => {
    it('付いてくる線の先Tを返し、打った最後の点Pnと違う', () => {
        const d = draft([p(0, 0), p(100, 0), p(130, 40)], ['line', 'line']);
        assert.deepEqual(getDrawnTip(d), p(130, 40));
        assert.deepEqual(getLastDrawnPoint(d), p(100, 0));
    });
    it('新しいオブジェクトを返し、drawnを書き換えない', () => {
        const d = draft([p(0, 0), p(5, 5)], ['line']);
        const before = JSON.stringify(d.toJSON());
        const tip = getDrawnTip(d);
        tip.x = 99;
        assert.equal(JSON.stringify(d.toJSON()), before);
    });
    it('直線でも読める', () => {
        assert.deepEqual(getDrawnTip(new Line(1, 2, 3, 4)), p(3, 4));
    });
    it('続けて引く線の形でない（矩形・閉じたパス）・頂点が2つ未満はnull', () => {
        assert.equal(getDrawnTip(new Rect(0, 0, 10, 10)), null);
        assert.equal(getDrawnTip(new Path([p(0, 0), p(10, 0), p(0, 10)], true)), null);
        assert.equal(getDrawnTip(new Path([p(0, 0)], false, '#000000', 2, null, [])), null);
    });
});

describe('applyDrawnLinePress: ペン以外', () => {
    it('曲線のツール・不明な値はnull', () => {
        const d = draft([p(0, 0), p(10, 0)], ['line']);
        assert.equal(applyDrawnLinePress(d, ACTION.START, HANDLES, 'curve'), null);
        assert.equal(applyDrawnLinePress(d, ACTION.START, HANDLES, undefined), null);
    });
    it('続けて引く線の形でない図形はnull', () => {
        assert.equal(applyDrawnLinePress(new Rect(0, 0, 10, 10), ACTION.START, HANDLES, 'pen'), null);
    });
});

describe('applyDrawnLinePress: START', () => {
    it('tを{bezier, out, out}、Tをoutへ', () => {
        const d = draft([p(0, 0), p(0, 0)], ['line']);
        const r = applyDrawnLinePress(d, ACTION.START, HANDLES, 'pen').toJSON();
        assert.deepEqual(r.points, [p(0, 0), OUT]);
        assert.deepEqual(r.segments, [bez(OUT, OUT)]);
    });
    it('引いた後に先を動かしてもcontrol1（出る側）が残る', () => {
        const d = draft([p(0, 0), p(0, 0)], ['line']);
        const started = applyDrawnLinePress(d, ACTION.START, HANDLES, 'pen');
        const moved = moveDrawnTip(started, p(100, 50), 'pen').toJSON();
        assert.deepEqual(moved.segments, [bez(OUT, p(100, 50))]);
    });
    it('handlesがnullならクリックと同じ形（変わらない）', () => {
        const d = draft([p(0, 0), p(7, 3)], ['line']);
        const r = applyDrawnLinePress(d, ACTION.START, null, 'pen').toJSON();
        assert.deepEqual(r.points, [p(0, 0), p(7, 3)]);
        assert.deepEqual(r.segments, [{ kind: 'line' }]);
    });
});

describe('applyDrawnLinePress: ADD_POINT', () => {
    const base = () => draft([p(0, 0), p(100, 0)], [bez(p(10, 0), p(100, 0))]);

    it('Aを打った点にし、前の区間のcontrol2＝in・新しいtのcontrol1＝out・Tをoutへ。前の点の出る側は保つ', () => {
        const r = applyDrawnLinePress(base(), ACTION.ADD_POINT, HANDLES, 'pen').toJSON();
        assert.deepEqual(r.points, [p(0, 0), p(100, 0), OUT]);
        assert.deepEqual(r.segments, [bez(p(10, 0), IN), bez(OUT, OUT)]);
    });
    it('前の区間が直線ならcontrol1は前の点（長さ0）', () => {
        const d = draft([p(0, 0), p(100, 0)], ['line']);
        const r = applyDrawnLinePress(d, ACTION.ADD_POINT, HANDLES, 'pen').toJSON();
        assert.deepEqual(r.segments[0], bez(p(0, 0), IN));
    });
    it('出る側と入る側が一直線なら打った点はなめらか', () => {
        const r = applyDrawnLinePress(base(), ACTION.ADD_POINT, HANDLES, 'pen').toJSON();
        assert.equal(isSmoothAnchor(r, 1), true);
    });
    it('Altで入る側が長さ0なら角（なめらかでない）', () => {
        const broken = { out: OUT, in: p(100, 0), broken: true };
        const r = applyDrawnLinePress(base(), ACTION.ADD_POINT, broken, 'pen').toJSON();
        assert.equal(isSmoothAnchor(r, 1), false);
    });
    it('handlesがnullならaddDrawnPoint（クリック）と同じ形', () => {
        const a = applyDrawnLinePress(base(), ACTION.ADD_POINT, null, 'pen').toJSON();
        const b = addDrawnPoint(base(), 'pen').toJSON();
        assert.deepEqual(a, b);
    });
    it('点を打った後に先を動かす・最後の点を消す・終えるでもヒゲが同じ値で残る', () => {
        const added = applyDrawnLinePress(base(), ACTION.ADD_POINT, HANDLES, 'pen');
        const moved = moveDrawnTip(added, p(200, 40), 'pen').toJSON();
        assert.deepEqual(moved.segments, [bez(p(10, 0), IN), bez(OUT, p(200, 40))]);
        const finished = buildFinishedDrawnLine(added, false, 'pen').toJSON();
        assert.deepEqual(finished.points, [p(0, 0), p(100, 0)]);
        assert.deepEqual(finished.segments, [bez(p(10, 0), IN)]);
        const removed = removeLastDrawnPoint(added, 'pen').toJSON();
        assert.deepEqual(removed.points, [p(0, 0), OUT]);
        assert.deepEqual(removed.segments, [bez(p(10, 0), OUT)]);
    });
    it('drawn・handlesを書き換えない', () => {
        const d = base();
        const before = JSON.stringify(d.toJSON());
        const h = { out: p(120, 0), in: p(80, 0), broken: false };
        const hBefore = JSON.stringify(h);
        applyDrawnLinePress(d, ACTION.ADD_POINT, h, 'pen');
        assert.equal(JSON.stringify(d.toJSON()), before);
        assert.equal(JSON.stringify(h), hBefore);
    });
});

describe('applyDrawnLinePress: CLOSE', () => {
    const square = () => draft([p(0, 0), p(100, 0), p(100, 100), p(0, 0)], ['line', 'line', 'line']);
    const closeHandles = { out: p(0, -30), in: p(0, 30), broken: false };

    it('s1のcontrol1＝out（s1が直線ならcontrol2はP1）、tを{bezier, Pn, in}', () => {
        const r = applyDrawnLinePress(square(), ACTION.CLOSE, closeHandles, 'pen').toJSON();
        assert.deepEqual(r.points, [p(0, 0), p(100, 0), p(100, 100), p(0, 0)]);
        assert.deepEqual(r.segments, [bez(p(0, -30), p(100, 0)), { kind: 'line' }, bez(p(100, 100), p(0, 30))]);
    });
    it('s1が曲線ならcontrol2はそのまま。tが曲線ならcontrol1（Pnの出る側）を保つ', () => {
        const d = draft(
            [p(0, 0), p(100, 0), p(100, 100), p(0, 0)],
            [bez(p(10, 0), p(90, 0)), 'line', bez(p(100, 130), p(0, 0))]
        );
        const r = applyDrawnLinePress(d, ACTION.CLOSE, closeHandles, 'pen').toJSON();
        assert.deepEqual(r.segments[0], bez(p(0, -30), p(90, 0)));
        assert.deepEqual(r.segments[2], bez(p(100, 130), p(0, 30)));
    });
    it('閉じて終えると始点がなめらか（閉じる区間のcontrol2とs1のcontrol1が一直線）', () => {
        const applied = applyDrawnLinePress(square(), ACTION.CLOSE, closeHandles, 'pen');
        const closed = buildFinishedDrawnLine(applied, true, 'pen', closeHandles.in).toJSON();
        assert.equal(closed.closed, true);
        assert.equal(closed.points.length, 3);
        assert.deepEqual(closed.segments[0], bez(p(0, -30), p(100, 0)));
        assert.deepEqual(closed.segments[2], bez(p(100, 100), p(0, 30)));
        assert.equal(isSmoothAnchor(closed, 0), true);
    });
    it('handlesがnullなら変わらない', () => {
        const r = applyDrawnLinePress(square(), ACTION.CLOSE, null, 'pen').toJSON();
        assert.deepEqual(r.segments, [{ kind: 'line' }, { kind: 'line' }, { kind: 'line' }]);
    });
});

describe('buildFinishedDrawnLine: 閉じる区間のstartHandle', () => {
    const open = (t) => draft([p(0, 0), p(100, 0), p(100, 100), p(0, 0)], ['line', 'line', t]);

    it('startHandleが無くtが直線なら直線のまま', () => {
        const r = buildFinishedDrawnLine(open('line'), true, 'pen').toJSON();
        assert.deepEqual(r.segments[2], { kind: 'line' });
    });
    it('startHandleがありtが直線なら{bezier, Pn, startHandle}（始点の外側のヒゲ＋最後の点の出る側なし）', () => {
        const r = buildFinishedDrawnLine(open('line'), true, 'pen', p(0, 30)).toJSON();
        assert.deepEqual(r.segments[2], bez(p(100, 100), p(0, 30)));
    });
    it('startHandleがありtが曲線ならcontrol1はtのcontrol1', () => {
        const r = buildFinishedDrawnLine(open(bez(p(100, 140), p(0, 0))), true, 'pen', p(0, 30)).toJSON();
        assert.deepEqual(r.segments[2], bez(p(100, 140), p(0, 30)));
    });
    it('startHandleが無くtが曲線ならcontrol2は始点（今のまま）', () => {
        const r = buildFinishedDrawnLine(open(bez(p(100, 140), p(0, 0))), true, 'pen').toJSON();
        assert.deepEqual(r.segments[2], bez(p(100, 140), p(0, 0)));
    });
    it('開いたまま終えるときはstartHandleを使わない', () => {
        const r = buildFinishedDrawnLine(open('line'), false, 'pen', p(0, 30)).toJSON();
        assert.deepEqual(r.segments, [{ kind: 'line' }, { kind: 'line' }]);
    });
});

describe('applyDrawnLinePress: JOIN', () => {
    it('tのcontrol2をin（tが直線ならcontrol1はPn）', () => {
        const d = draft([p(0, 0), p(50, 50)], ['line']);
        const r = applyDrawnLinePress(d, ACTION.JOIN, { out: p(60, 60), in: p(40, 40), broken: false }, 'pen').toJSON();
        assert.deepEqual(r.points, [p(0, 0), p(50, 50)]);
        assert.deepEqual(r.segments, [bez(p(0, 0), p(40, 40))]);
    });
    it('tが曲線ならcontrol1を保つ', () => {
        const d = draft([p(0, 0), p(50, 50)], [bez(p(0, 20), p(50, 50))]);
        const r = applyDrawnLinePress(d, ACTION.JOIN, { out: p(60, 60), in: p(40, 40), broken: false }, 'pen').toJSON();
        assert.deepEqual(r.segments, [bez(p(0, 20), p(40, 40))]);
    });
    it('handlesがnullなら変わらない', () => {
        const d = draft([p(0, 0), p(50, 50)], ['line']);
        assert.deepEqual(applyDrawnLinePress(d, ACTION.JOIN, null, 'pen').toJSON().segments, [{ kind: 'line' }]);
    });
});

describe('applyDrawnLinePress: FINISH', () => {
    it('ヒゲがあっても変えない', () => {
        const d = draft([p(0, 0), p(100, 0), p(100, 0)], ['line', 'line']);
        const r = applyDrawnLinePress(d, ACTION.FINISH, HANDLES, 'pen').toJSON();
        assert.deepEqual(r.points, [p(0, 0), p(100, 0), p(100, 0)]);
        assert.deepEqual(r.segments, [{ kind: 'line' }, { kind: 'line' }]);
    });
});

describe('planDrawnLineJoin: 相手の線へヒゲを当てる', () => {
    it('handlesを省く・nullなら今と同じ（相手の区間は直線のまま）', () => {
        const a = withId(new Path([p(0, 0), p(100, 0), p(200, 0)], false, '#000000', 2, null, ['line', 'line']), 'A');
        const d = draft([p(200, 0), p(250, 50), p(300, 50)], ['line', 'line']);
        const snap = { shapeId: 'A', end: 'end' };
        const plain = planDrawnLineJoin([a], d, snap, null, TOLERANCE, 'pen');
        const nulls = planDrawnLineJoin([a], d, snap, null, TOLERANCE, 'pen', { start: null, end: null });
        assert.deepEqual(plain.path.toJSON().segments.map((s) => s.kind), ['line', 'line', 'line', 'line']);
        assert.deepEqual(nulls.path.toJSON(), plain.path.toJSON());
    });
    it('曲線のツール：handlesが非nullでも相手の線は変わらない（渡さないときと同じ計画）', () => {
        const a = withId(new Path([p(0, 0), p(100, 0), p(200, 0)], false, '#000000', 2, null, ['line', 'line']), 'A');
        const d = new Path([p(200, 0), p(250, 50)], false, '#112233', 3, null, [bez(p(210, 10), p(240, 40))]);
        const snap = { shapeId: 'A', end: 'end' };
        const plain = planDrawnLineJoin([a], d, snap, null, TOLERANCE, 'curve');
        const withHandles = planDrawnLineJoin([a], d, snap, null, TOLERANCE, 'curve', { start: p(210, -20), end: p(1, 1) });
        assert.deepEqual(withHandles.path.toJSON(), plain.path.toJSON());
        assert.deepEqual(withHandles.path.toJSON().segments.slice(0, 2).map((s) => s.kind), ['line', 'line']);
    });
    it('描き足し（相手の終点）：最後の区間のcontrol2だけが曲線になり、ほかの区間は同じ値', () => {
        const a = withId(new Path([p(0, 0), p(100, 0), p(200, 0)], false, '#000000', 2, null, ['line', 'line']), 'A');
        const d = draft([p(200, 0), p(250, 50), p(300, 50)], ['line', 'line']);
        const plan = planDrawnLineJoin([a], d, { shapeId: 'A', end: 'end' }, null, TOLERANCE, 'pen', { start: p(210, -20), end: null });
        const r = plan.path.toJSON();
        assert.equal(plan.targetId, 'A');
        assert.equal(plan.keepId, true);
        assert.deepEqual(r.points, [p(0, 0), p(100, 0), p(200, 0), p(250, 50), p(300, 50)]);
        assert.deepEqual(r.segments, [{ kind: 'line' }, bez(p(100, 0), p(210, -20)), { kind: 'line' }, { kind: 'line' }]);
    });
    it('描き足し（相手の始点）：最初の区間のcontrol1だけが曲線になる', () => {
        const a = withId(new Path([p(0, 0), p(100, 0), p(200, 0)], false, '#000000', 2, null, ['line', 'line']), 'A');
        const d = draft([p(0, 0), p(-50, 50), p(-80, 50)], ['line', 'line']);
        const plan = planDrawnLineJoin([a], d, { shapeId: 'A', end: 'start' }, null, TOLERANCE, 'pen', { start: p(-20, 10), end: null });
        const r = plan.path.toJSON();
        assert.deepEqual(r.points, [p(-80, 50), p(-50, 50), p(0, 0), p(100, 0), p(200, 0)]);
        assert.deepEqual(r.segments[2], bez(p(-20, 10), p(100, 0)));
        assert.deepEqual(r.segments[3], { kind: 'line' });
    });
    it('相手が曲線の区間なら、端点の側の引っ張る点だけが替わる', () => {
        const a = withId(new Path([p(0, 0), p(100, 0)], false, '#000000', 2, null, [bez(p(30, 10), p(70, 10))]), 'A');
        const d = draft([p(100, 0), p(150, 50)], ['line']);
        const plan = planDrawnLineJoin([a], d, { shapeId: 'A', end: 'end' }, null, TOLERANCE, 'pen', { start: p(120, -10), end: null });
        assert.deepEqual(plan.path.toJSON().segments[0], bez(p(30, 10), p(120, -10)));
    });
    it('相手がLineのときパスの写しになり、端点の区間が曲線になる（もう一方の引っ張る点は区間のもう一方の端点）', () => {
        const a = withId(new Line(0, 0, 100, 0), 'L');
        const d = draft([p(100, 0), p(150, 50)], ['line']);
        const plan = planDrawnLineJoin([a], d, { shapeId: 'L', end: 'end' }, null, TOLERANCE, 'pen', { start: p(120, 10), end: null });
        const r = plan.path.toJSON();
        assert.equal(r.type, 'path');
        assert.deepEqual(r.segments, [bez(p(0, 0), p(120, 10)), { kind: 'line' }]);
    });
    it('値が端点と同じ座標なら当てない', () => {
        const a = withId(new Path([p(0, 0), p(100, 0), p(200, 0)], false, '#000000', 2, null, ['line', 'line']), 'A');
        const d = draft([p(200, 0), p(250, 50)], ['line']);
        const plan = planDrawnLineJoin([a], d, { shapeId: 'A', end: 'end' }, null, TOLERANCE, 'pen', { start: p(200, 0), end: null });
        assert.deepEqual(plan.path.toJSON().segments.map((s) => s.kind), ['line', 'line', 'line']);
    });
    it('つながる：描き始めの相手のhandles.start・つながる相手のhandles.endがそれぞれの端点の区間に当たる', () => {
        const a = withId(new Path([p(0, 0), p(100, 0)], false, '#000000', 2, null, ['line']), 'A');
        const b = withId(new Path([p(200, 0), p(300, 0)], false, '#000000', 2, null, ['line']), 'B');
        const d = draft([p(100, 0), p(200, 0)], [bez(p(100, 0), p(180, 10))]);
        const plan = planDrawnLineJoin(
            [a, b], d, { shapeId: 'A', end: 'end' }, { shapeId: 'B', end: 'start' }, TOLERANCE, 'pen',
            { start: p(110, 10), end: p(190, -10) }
        );
        const r = plan.path.toJSON();
        assert.deepEqual(r.points, [p(0, 0), p(100, 0), p(200, 0), p(300, 0)]);
        assert.deepEqual(r.segments, [bez(p(0, 0), p(110, 10)), bez(p(100, 0), p(180, 10)), bez(p(190, -10), p(300, 0))]);
        assert.deepEqual(plan.removeIds, ['B']);
    });
    it('つながる：handles.endだけ（クリックで描き始めの側はなし）', () => {
        const a = withId(new Path([p(0, 0), p(100, 0)], false, '#000000', 2, null, ['line']), 'A');
        const b = withId(new Path([p(200, 0), p(300, 0)], false, '#000000', 2, null, ['line']), 'B');
        const d = draft([p(100, 0), p(200, 0)], ['line']);
        const plan = planDrawnLineJoin(
            [a, b], d, { shapeId: 'A', end: 'end' }, { shapeId: 'B', end: 'start' }, TOLERANCE, 'pen',
            { start: null, end: p(190, -10) }
        );
        const r = plan.path.toJSON();
        assert.deepEqual(r.segments, [{ kind: 'line' }, { kind: 'line' }, bez(p(190, -10), p(300, 0))]);
    });
    it('描き終えの側だけ吸い付く：handles.endが相手の端点の区間に当たる', () => {
        const b = withId(new Path([p(200, 0), p(300, 0)], false, '#000000', 2, null, ['line']), 'B');
        const d = draft([p(100, 50), p(200, 0)], ['line']);
        const plan = planDrawnLineJoin([b], d, null, { shapeId: 'B', end: 'start' }, TOLERANCE, 'pen', { start: null, end: p(190, -10) });
        const r = plan.path.toJSON();
        assert.deepEqual(r.points, [p(100, 50), p(200, 0), p(300, 0)]);
        assert.deepEqual(r.segments, [{ kind: 'line' }, bez(p(190, -10), p(300, 0))]);
    });

    describe('同じ線の両端で閉じる', () => {
        const startHandle = p(120, -10);
        const endHandle = p(-20, -10);
        const snaps = [{ shapeId: 'S', end: 'end' }, { shapeId: 'S', end: 'start' }];
        const closingDraft = () => draft([p(100, 0), p(50, 50), p(0, 0)], ['line', 'line']);

        it('相手がLine：パスになり、両端のヒゲがどちらも残る', () => {
            const s = withId(new Line(0, 0, 100, 0), 'S');
            const plan = planDrawnLineJoin([s], closingDraft(), snaps[0], snaps[1], TOLERANCE, 'pen', { start: startHandle, end: endHandle });
            const r = plan.path.toJSON();
            assert.equal(r.type, 'path');
            assert.equal(r.closed, true);
            assert.deepEqual(r.segments[0], bez(endHandle, startHandle));
        });
        it('相手が開いたパス：両端の区間にそれぞれ当たり、ほかの区間は同じ値', () => {
            const s = withId(new Path([p(0, 0), p(50, 0), p(100, 0)], false, '#000000', 2, null, ['line', 'line']), 'S');
            const plan = planDrawnLineJoin([s], closingDraft(), snaps[0], snaps[1], TOLERANCE, 'pen', { start: startHandle, end: endHandle });
            const r = plan.path.toJSON();
            assert.equal(r.closed, true);
            assert.deepEqual(r.segments[0], bez(endHandle, p(50, 0)));
            assert.deepEqual(r.segments[1], bez(p(50, 0), startHandle));
        });
    });

    describe('弧の端点', () => {
        it('弧の形は変わらない（handlesを渡しても渡さなくても同じ計画）', () => {
            const arc = withId(new Ellipse(0, 0, 100, 100, 'arc'), 'ARC');
            const end = lineEndpointOf(arc.toJSON(), 'end');
            const d = draft([p(end.x, end.y), p(end.x + 40, end.y + 40)], ['line']);
            const snap = { shapeId: 'ARC', end: 'end' };
            const plain = planDrawnLineJoin([arc], d, snap, null, TOLERANCE, 'pen');
            const withHandle = planDrawnLineJoin([arc], d, snap, null, TOLERANCE, 'pen', { start: p(end.x + 5, end.y - 30), end: null });
            assert.deepEqual(withHandle.path.toJSON(), plain.path.toJSON());
        });
    });

    it('shapes・drawn・handlesを書き換えない', () => {
        const a = withId(new Path([p(0, 0), p(100, 0)], false, '#000000', 2, null, ['line']), 'A');
        const d = draft([p(100, 0), p(150, 50)], ['line']);
        const h = { start: p(120, 10), end: null };
        const before = [JSON.stringify(a.toJSON()), JSON.stringify(d.toJSON()), JSON.stringify(h)];
        planDrawnLineJoin([a], d, { shapeId: 'A', end: 'end' }, null, TOLERANCE, 'pen', h);
        assert.deepEqual([JSON.stringify(a.toJSON()), JSON.stringify(d.toJSON()), JSON.stringify(h)], before);
    });
});
