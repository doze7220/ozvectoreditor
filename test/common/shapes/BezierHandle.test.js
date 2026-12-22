/**
 * 責務: BezierHandle の点の種類の判定（isSmoothAnchor）・出すヒゲの一覧（listBezierHandles）・引いた結果（moveBezierHandle）・点の切り替え（retractAnchorHandles・pullAnchorHandles・smoothAnchorHandles）を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isSmoothAnchor, listBezierHandles, moveBezierHandle, retractAnchorHandles, pullAnchorHandles, smoothAnchorHandles } from '../../../js/common/shapes/BezierHandle.js';

/** 座標の点を作る。
 * @param {number} x - X座標
 * @param {number} y - Y座標
 * @returns {{x: number, y: number}} 点
 */
const P = (x, y) => ({ x, y });
/** ヒゲのある区間を作る。
 * @param {{x: number, y: number}} control1 - 出る側の先
 * @param {{x: number, y: number}} control2 - 入る側の先
 * @returns {object} 区間の値
 */
const B = (control1, control2) => ({ kind: 'bezier', control1, control2 });
const LINE = { kind: 'line' };

/** 点(10,0)を中心に、入る側のヒゲの先・出る側のヒゲの先を指定した開いたパスのデータを作る。
 * @param {{x: number, y: number}} inTip - 点1の入る側の先
 * @param {{x: number, y: number}} outTip - 点1の出る側の先
 * @returns {object} データ
 */
const openData = (inTip, outTip) => ({
    points: [P(0, 0), P(10, 0), P(20, 0)],
    closed: false,
    segments: [B(P(3, 0), inTip), B(outTip, P(17, 0))]
});

describe('isSmoothAnchor', () => {
    it('反対向きの一直線は長さが違ってもなめらか', () => {
        assert.equal(isSmoothAnchor(openData(P(7, 0), P(15, 0)), 1), true);
        assert.equal(isSmoothAnchor(openData(P(9, 5), P(12, -10)), 1), true);
    });

    it('許容の内（0.4°）はなめらか、外（0.6°）は角', () => {
        const rad = (deg) => deg * Math.PI / 180;
        const tip = (deg) => P(10 + 5 * Math.cos(rad(deg)), 5 * Math.sin(rad(deg)));
        assert.equal(isSmoothAnchor(openData(P(5, 0), tip(0.4)), 1), true);
        assert.equal(isSmoothAnchor(openData(P(5, 0), tip(0.6)), 1), false);
        assert.equal(isSmoothAnchor(openData(P(5, 0), tip(-0.4)), 1), true);
        assert.equal(isSmoothAnchor(openData(P(5, 0), tip(-0.6)), 1), false);
    });

    it('同じ向き（折り返し）は角', () => {
        assert.equal(isSmoothAnchor(openData(P(15, 0), P(15, 0)), 1), false);
    });

    it('片側が直線の区間なら角', () => {
        const left = { points: [P(0, 0), P(10, 0), P(20, 0)], closed: false, segments: [LINE, B(P(15, 0), P(17, 0))] };
        const right = { points: [P(0, 0), P(10, 0), P(20, 0)], closed: false, segments: [B(P(3, 0), P(7, 0)), LINE] };
        assert.equal(isSmoothAnchor(left, 1), false);
        assert.equal(isSmoothAnchor(right, 1), false);
    });

    it('片側のヒゲの長さが0なら角', () => {
        assert.equal(isSmoothAnchor(openData(P(10, 0), P(15, 0)), 1), false);
        assert.equal(isSmoothAnchor(openData(P(5, 0), P(10, 0)), 1), false);
    });

    it('開いた線の端（点0・最後の点）は角', () => {
        const data = openData(P(7, 0), P(15, 0));
        assert.equal(isSmoothAnchor(data, 0), false);
        assert.equal(isSmoothAnchor(data, 2), false);
    });

    it('閉じたパスの点0と最後の点は折り返しで読む', () => {
        const data = {
            points: [P(0, 0), P(10, 0), P(10, 10)],
            closed: true,
            segments: [B(P(3, 0), P(7, 0)), B(P(10, 3), P(10, 7)), B(P(5, 5), P(-5, 0))]
        };
        // 点0: 入る側＝最後の区間のcontrol2(-5,0)、出る側＝最初の区間のcontrol1(3,0)
        assert.equal(isSmoothAnchor(data, 0), true);
        // 点2: 入る側＝区間1のcontrol2(10,7)、出る側＝区間2のcontrol1(5,5)。(0,-3)と(-5,-5)は一直線でない
        assert.equal(isSmoothAnchor(data, 2), false);
        const smoothLast = {
            points: [P(0, 0), P(10, 0), P(10, 10)],
            closed: true,
            segments: [B(P(3, 0), P(7, 0)), B(P(10, 3), P(10, 7)), B(P(10, 13), P(0, 3))]
        };
        // 点2: 入る側(10,7)から(0,-3)、出る側(10,13)から(0,3)
        assert.equal(isSmoothAnchor(smoothLast, 2), true);
    });

    it('segmentsの無いデータ・範囲外の番号は偽で、引数を書き換えない', () => {
        assert.equal(isSmoothAnchor({ points: [P(0, 0), P(1, 0)], closed: false }, 0), false);
        const data = openData(P(7, 0), P(15, 0));
        const before = JSON.stringify(data);
        assert.equal(isSmoothAnchor(data, -1), false);
        assert.equal(isSmoothAnchor(data, 3), false);
        assert.equal(isSmoothAnchor(data, 1), true);
        assert.equal(JSON.stringify(data), before);
    });
});

describe('listBezierHandles', () => {
    it('選んだ点の両側と、隣の点のこちら側が並ぶ（点の番号・区間の順）', () => {
        const data = openData(P(7, 0), P(13, 0));
        const list = listBezierHandles(data, [1]);
        assert.deepEqual(list.map((h) => h.name), ['bezier-out-0', 'bezier-in-1', 'bezier-out-1', 'bezier-in-2']);
        assert.deepEqual(list[1], { name: 'bezier-in-1', anchor: P(10, 0), tip: P(7, 0) });
        assert.deepEqual(list[0], { name: 'bezier-out-0', anchor: P(0, 0), tip: P(3, 0) });
    });
    it('同じ区間を2回挙げない（隣り合う2点を選ぶ）', () => {
        const data = openData(P(7, 0), P(13, 0));
        const names = listBezierHandles(data, [0, 1]).map((h) => h.name);
        assert.deepEqual(names, ['bezier-out-0', 'bezier-in-1', 'bezier-out-1', 'bezier-in-2']);
        assert.equal(new Set(names).size, names.length);
    });
    it('長さ0のヒゲ・直線の区間の側は出さない', () => {
        const data = { points: [P(0, 0), P(10, 0), P(20, 0)], closed: false, segments: [B(P(0, 0), P(7, 0)), LINE] };
        assert.deepEqual(listBezierHandles(data, [1]).map((h) => h.name), ['bezier-in-1']);
    });
    it('閉じたパスは折り返す', () => {
        const data = {
            points: [P(0, 0), P(10, 0), P(10, 10)], closed: true,
            segments: [B(P(3, 0), P(7, 0)), B(P(10, 3), P(10, 7)), B(P(6, 6), P(2, 2))]
        };
        assert.deepEqual(listBezierHandles(data, [0]).map((h) => h.name), ['bezier-out-2', 'bezier-in-0', 'bezier-out-0', 'bezier-in-1']);
    });
    it('範囲外・重複の番号は無視し、引数を変えず、結果は共有しない', () => {
        const data = openData(P(7, 0), P(13, 0));
        const before = JSON.stringify(data);
        const list = listBezierHandles(data, [1, 1, -1, 9]);
        assert.equal(list.length, 4);
        list[0].tip.x = 99;
        assert.equal(JSON.stringify(data), before);
    });
});

describe('moveBezierHandle', () => {
    it('なめらかな点: 反対側が一直線に回り、長さは保たれる', () => {
        const data = openData(P(7, 0), P(13, 0));
        const segments = moveBezierHandle(data, 'bezier-in-1', P(10, -4), false);
        assert.deepEqual(segments[0].control2, P(10, -4));
        assert.ok(Math.abs(segments[1].control1.x - 10) < 1e-9);
        assert.ok(Math.abs(segments[1].control1.y - 3) < 1e-9);
    });
    it('角の点: 引いた側だけ動く', () => {
        const data = openData(P(7, 0), P(10, 3));
        const segments = moveBezierHandle(data, 'bezier-out-1', P(14, 4), false);
        assert.deepEqual(segments[1].control1, P(14, 4));
        assert.deepEqual(segments[0].control2, P(7, 0));
    });
    it('breakSmooth: なめらかな点でも引いた側だけ動き、結果は角', () => {
        const data = openData(P(7, 0), P(13, 0));
        const segments = moveBezierHandle(data, 'bezier-in-1', P(10, -4), true);
        assert.deepEqual(segments[1].control1, P(13, 0));
        const after = { ...data, segments };
        assert.equal(isSmoothAnchor(after, 1), false);
    });
    it('引いた側の長さが0になると反対側は動かさない', () => {
        const data = openData(P(7, 0), P(13, 0));
        const segments = moveBezierHandle(data, 'bezier-in-1', P(10, 0), false);
        assert.deepEqual(segments[0].control2, P(10, 0));
        assert.deepEqual(segments[1].control1, P(13, 0));
    });
    it('閉じたパス: 点0の bezier-in-0 は最後の区間の control2、なめらかなら先頭の区間の control1 が一直線で動く', () => {
        const data = {
            points: [P(0, 0), P(10, 0), P(5, 10)],
            closed: true,
            segments: [B(P(3, 0), P(7, 0)), B(P(9, 3), P(7, 7)), B(P(4, 7), P(-4, 0))]
        };
        assert.equal(isSmoothAnchor(data, 0), true);
        const segments = moveBezierHandle(data, 'bezier-in-0', P(0, -4), false);
        assert.deepEqual(segments[2].control2, P(0, -4));
        assert.ok(Math.abs(segments[0].control1.x) < 1e-9);
        assert.ok(Math.abs(segments[0].control1.y - 3) < 1e-9);
        assert.deepEqual(segments[1], data.segments[1]);
    });
    it('不正な名前・ヒゲの無い側・直線の区間は null、引数は変えない', () => {
        const data = { points: [P(0, 0), P(10, 0), P(20, 0)], closed: false, segments: [B(P(3, 0), P(7, 0)), LINE] };
        const before = JSON.stringify(data);
        for (const name of ['vertex-1', 'bezier-in-01', 'bezier-in-9', 'bezier-in-0', 'bezier-out-2', 'bezier-out-1', null]) {
            assert.equal(moveBezierHandle(data, name, P(1, 1), false), null, String(name));
        }
        assert.notEqual(moveBezierHandle(data, 'bezier-in-1', P(1, 1), false), null);
        assert.equal(JSON.stringify(data), before);
    });
    it('【Phase11-06a】JSから組み立てた曲線と同じ形のデータ（折れ角の点）でも一覧・引いた結果が働く', () => {
        const data = { points: [P(0, 0), P(100, 0)], closed: false, segments: [B(P(30, 40), P(70, 40))] };
        assert.deepEqual(listBezierHandles(data, [0, 1]).map((h) => h.name), ['bezier-out-0', 'bezier-in-1']);
        const segments = moveBezierHandle(data, 'bezier-out-0', P(30, 80), false);
        assert.deepEqual(segments[0], { kind: 'bezier', control1: P(30, 80), control2: P(70, 40) });
    });
});

const KINDS = { line: 'line', bezier: 'bezier' };
/** 値の深い写しを作る。
 * @param {*} value - 写す値
 * @returns {*} 写し
 */
const clone = (value) => JSON.parse(JSON.stringify(value));

describe('retractAnchorHandles', () => {
    it('なめらかな点は両側のヒゲが点の座標になり、反対の端にヒゲのある区間は曲線のまま', () => {
        const data = openData(P(7, 0), P(15, 0));
        const before = clone(data);
        const segments = retractAnchorHandles(data, 1, KINDS);
        assert.deepEqual(segments[0], { kind: 'bezier', control1: P(3, 0), control2: P(10, 0) });
        assert.deepEqual(segments[1], { kind: 'bezier', control1: P(10, 0), control2: P(17, 0) });
        assert.deepEqual(data, before);
        assert.equal(isSmoothAnchor({ ...data, segments }, 1), false);
    });

    it('両端が長さ0になった区間は直線の区間になる', () => {
        const data = { points: [P(0, 0), P(10, 0), P(20, 0)], closed: false, segments: [B(P(0, 0), P(7, 0)), B(P(15, 0), P(20, 0))] };
        const segments = retractAnchorHandles(data, 1, KINDS);
        assert.deepEqual(segments, [{ kind: 'line' }, { kind: 'line' }]);
    });

    it('片側だけヒゲのある角の点はその側だけしまう', () => {
        const data = { points: [P(0, 0), P(10, 0), P(20, 0)], closed: false, segments: [LINE, B(P(15, 5), P(17, 0))] };
        const segments = retractAnchorHandles(data, 1, KINDS);
        assert.deepEqual(segments[0], { kind: 'line' });
        assert.deepEqual(segments[1], { kind: 'bezier', control1: P(10, 0), control2: P(17, 0) });
    });

    it('ヒゲの無い点・長さ0だけの点は null', () => {
        const lines = { points: [P(0, 0), P(10, 0)], closed: false, segments: [LINE] };
        assert.equal(retractAnchorHandles(lines, 0, KINDS), null);
        assert.equal(retractAnchorHandles(lines, 1, KINDS), null);
        const zero = { points: [P(0, 0), P(10, 0)], closed: false, segments: [B(P(0, 0), P(4, 0))] };
        assert.equal(retractAnchorHandles(zero, 0, KINDS), null);
    });

    it('閉じたパスの点0は最後の区間（入る側）と最初の区間（出る側）を扱う', () => {
        const data = {
            points: [P(0, 0), P(10, 0), P(10, 10)],
            closed: true,
            segments: [B(P(3, 0), P(10, 0)), LINE, B(P(10, 10), P(-3, 0))]
        };
        const segments = retractAnchorHandles(data, 0, KINDS);
        assert.deepEqual(segments[0], { kind: 'line' });
        assert.deepEqual(segments[2], { kind: 'line' });
        assert.deepEqual(segments[1], { kind: 'line' });
        const last = retractAnchorHandles({ ...data, segments: [B(P(3, 0), P(8, 0)), LINE, B(P(10, 8), P(-3, 0))] }, 2, KINDS);
        assert.deepEqual(last[2], { kind: 'bezier', control1: P(10, 10), control2: P(-3, 0) });
    });

    it('不正な番号・入力は null', () => {
        const data = openData(P(7, 0), P(15, 0));
        for (const bad of [-1, 3, 1.5, NaN, '1']) {
            assert.equal(retractAnchorHandles(data, bad, KINDS), null);
        }
        assert.equal(retractAnchorHandles(null, 0, KINDS), null);
        assert.equal(retractAnchorHandles(data, 1, null), null);
    });
});

describe('pullAnchorHandles', () => {
    it('直線の区間の両側に、出る側が point・入る側が反対向きで同じ長さのヒゲができる', () => {
        const data = { points: [P(0, 0), P(10, 0), P(20, 0)], closed: false, segments: [LINE, LINE] };
        const before = clone(data);
        const segments = pullAnchorHandles(data, 1, P(15, 5), KINDS);
        assert.deepEqual(segments[1], { kind: 'bezier', control1: P(15, 5), control2: P(20, 0) });
        assert.deepEqual(segments[0], { kind: 'bezier', control1: P(0, 0), control2: P(5, -5) });
        assert.deepEqual(data, before);
        assert.equal(isSmoothAnchor({ ...data, segments }, 1), true);
    });

    it('曲線の区間は、この点の側のヒゲだけを置き換える', () => {
        const data = openData(P(7, 0), P(15, 0));
        const segments = pullAnchorHandles(data, 1, P(10, 6), KINDS);
        assert.deepEqual(segments[0], { kind: 'bezier', control1: P(3, 0), control2: P(10, -6) });
        assert.deepEqual(segments[1], { kind: 'bezier', control1: P(10, 6), control2: P(17, 0) });
    });

    it('開いたパスの始点は出る側だけ、終点は入る側だけ（引いた向きの反対）', () => {
        const data = { points: [P(0, 0), P(10, 0)], closed: false, segments: [LINE] };
        const start = pullAnchorHandles(data, 0, P(4, 3), KINDS);
        assert.deepEqual(start, [{ kind: 'bezier', control1: P(4, 3), control2: P(10, 0) }]);
        const end = pullAnchorHandles(data, 1, P(14, 3), KINDS);
        assert.deepEqual(end, [{ kind: 'bezier', control1: P(0, 0), control2: P(6, -3) }]);
    });

    it('閉じたパスの点0は最後の区間の入る側も変える', () => {
        const data = { points: [P(0, 0), P(10, 0), P(10, 10)], closed: true, segments: [LINE, LINE, LINE] };
        const segments = pullAnchorHandles(data, 0, P(2, 2), KINDS);
        assert.deepEqual(segments[0], { kind: 'bezier', control1: P(2, 2), control2: P(10, 0) });
        assert.deepEqual(segments[2], { kind: 'bezier', control1: P(10, 10), control2: P(-2, -2) });
        assert.deepEqual(segments[1], { kind: 'line' });
    });

    it('引いた長さが0なら retract と同じ結果、しまうものが無ければ元の写し', () => {
        const data = openData(P(7, 0), P(15, 0));
        assert.deepEqual(pullAnchorHandles(data, 1, P(10, 0), KINDS), retractAnchorHandles(data, 1, KINDS));
        const lines = { points: [P(0, 0), P(10, 0)], closed: false, segments: [LINE] };
        const copy = pullAnchorHandles(lines, 0, P(0, 0), KINDS);
        assert.deepEqual(copy, lines.segments);
        assert.notEqual(copy, lines.segments);
        assert.notEqual(copy[0], lines.segments[0]);
    });

    it('不正な番号は null、結果は引数と何も共有しない', () => {
        const data = openData(P(7, 0), P(15, 0));
        for (const bad of [-1, 3, 0.5]) {
            assert.equal(pullAnchorHandles(data, bad, P(1, 1), KINDS), null);
        }
        const point = P(10, 6);
        const segments = pullAnchorHandles(data, 1, point, KINDS);
        assert.notEqual(segments[1].control1, point);
        assert.notEqual(segments[0].control1, data.segments[0].control1);
    });
});

describe('smoothAnchorHandles', () => {
    const near = (a, b) => Math.abs(a - b) < 1e-9;
    const straight = () => ({ points: [P(0, 0), P(30, 30), P(60, 0)], closed: false, segments: [LINE, LINE] });

    it('直線どうしの点は両側がbezierになり、先は前後の点を結ぶ向きで長さは隣までの1/3、反対の端は端の点と同じ座標', () => {
        const data = straight();
        const result = smoothAnchorHandles(data, 1, KINDS);
        const u = { x: 1, y: 0 };
        const outLen = Math.hypot(30, -30) / 3;
        assert.equal(result[1].kind, 'bezier');
        assert.ok(near(result[1].control1.x, 30 + u.x * outLen) && near(result[1].control1.y, 30));
        assert.deepEqual(result[1].control2, P(60, 0));
        assert.equal(result[0].kind, 'bezier');
        assert.ok(near(result[0].control2.x, 30 - u.x * outLen) && near(result[0].control2.y, 30));
        assert.deepEqual(result[0].control1, P(0, 0));
        assert.equal(isSmoothAnchor({ ...data, segments: result }, 1), true);
    });

    it('片側が曲線の区間なら、その区間の反対の端の引っ張る点を変えない', () => {
        const data = { points: [P(0, 0), P(30, 30), P(60, 0)], closed: false, segments: [B(P(5, 5), P(25, 40)), LINE] };
        const result = smoothAnchorHandles(data, 1, KINDS);
        assert.deepEqual(result[0].control1, P(5, 5));
        assert.notDeepEqual(result[0].control2, P(25, 40));
        assert.equal(isSmoothAnchor({ ...data, segments: result }, 1), true);
    });

    it('閉じたパスの点0・最後の点（折り返し）もなめらかにできる', () => {
        const data = { points: [P(0, 0), P(40, 0), P(40, 40)], closed: true, segments: [LINE, LINE, LINE] };
        for (const index of [0, 2]) {
            const result = smoothAnchorHandles(data, index, KINDS);
            assert.ok(result);
            assert.equal(isSmoothAnchor({ ...data, segments: result }, index), true);
        }
    });

    it('開いた線の端は null', () => {
        const data = straight();
        assert.equal(smoothAnchorHandles(data, 0, KINDS), null);
        assert.equal(smoothAnchorHandles(data, 2, KINDS), null);
    });

    it('前後の点が同じ位置なら null', () => {
        const data = { points: [P(0, 0), P(30, 30), P(0, 0)], closed: false, segments: [LINE, LINE] };
        assert.equal(smoothAnchorHandles(data, 1, KINDS), null);
    });

    it('不正な番号・形は null', () => {
        const data = straight();
        assert.equal(smoothAnchorHandles(data, -1, KINDS), null);
        assert.equal(smoothAnchorHandles(data, 3, KINDS), null);
        assert.equal(smoothAnchorHandles(data, 0.5, KINDS), null);
        assert.equal(smoothAnchorHandles(null, 1, KINDS), null);
        assert.equal(smoothAnchorHandles(data, 1, null), null);
    });

    it('引数を書き換えず、結果は引数と何も共有しない', () => {
        const data = { points: [P(0, 0), P(30, 30), P(60, 0)], closed: false, segments: [B(P(5, 5), P(25, 40)), B(P(35, 20), P(55, 5))] };
        const before = clone(data);
        const result = smoothAnchorHandles(data, 1, KINDS);
        assert.deepEqual(data, before);
        assert.notEqual(result[0].control1, data.segments[0].control1);
        assert.notEqual(result[1].control2, data.segments[1].control2);
    });
});
