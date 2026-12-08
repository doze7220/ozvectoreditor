/**
 * 責務: BezierHandle の点の種類の判定（isSmoothAnchor）・出すヒゲの一覧（listBezierHandles）・引いた結果（moveBezierHandle）を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isSmoothAnchor, listBezierHandles, moveBezierHandle } from '../../js/shapes/BezierHandle.js';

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
