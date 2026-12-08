/**
 * 責務: BezierHandle の点の種類の判定（isSmoothAnchor）を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isSmoothAnchor } from '../../js/shapes/BezierHandle.js';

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
