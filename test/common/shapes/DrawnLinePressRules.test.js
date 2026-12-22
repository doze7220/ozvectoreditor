/**
 * 責務: ペンの押下の判定の表（DrawnLinePressRules）の行ごとの結果・判定の順・値の凍結・引数を書き換えないことを、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DRAWN_LINE_PRESS_ACTION, resolveDrawnLinePress } from '../../../js/common/shapes/DrawnLinePressRules.js';

const A = DRAWN_LINE_PRESS_ACTION;

/** 期待値を判定の順（START＞CLOSE＞FINISH＞JOIN＞ADD_POINT）から別の書き方で求める。 */
function expected(p) {
    const order = [
        [p.starting, A.START],
        [p.closeTarget, A.CLOSE],
        [p.onLastPoint, A.FINISH],
        [p.joinTarget, A.JOIN]
    ];
    const hit = order.find(([flag]) => flag);
    const action = hit ? hit[1] : A.ADD_POINT;
    return { action, withHandles: p.dragged && action !== A.FINISH };
}

describe('DRAWN_LINE_PRESS_ACTION', () => {
    it('凍結されていて5つの値が重ならない', () => {
        assert.ok(Object.isFrozen(A));
        const values = Object.values(A);
        assert.equal(values.length, 5);
        assert.equal(new Set(values).size, 5);
    });
});

describe('resolveDrawnLinePress: 表の行', () => {
    const base = { starting: false, closeTarget: false, onLastPoint: false, joinTarget: false };

    it('1・2: 待機はクリックでも引いてもSTART（引いたときだけヒゲ）', () => {
        assert.deepEqual(resolveDrawnLinePress({ ...base, starting: true, dragged: false }), { action: A.START, withHandles: false });
        assert.deepEqual(resolveDrawnLinePress({ ...base, starting: true, dragged: true }), { action: A.START, withHandles: true });
    });
    it('6・7: 始点はCLOSE（引いたときだけヒゲ）', () => {
        assert.deepEqual(resolveDrawnLinePress({ ...base, closeTarget: true, dragged: false }), { action: A.CLOSE, withHandles: false });
        assert.deepEqual(resolveDrawnLinePress({ ...base, closeTarget: true, dragged: true }), { action: A.CLOSE, withHandles: true });
    });
    it('8: 最後の点の上はFINISH（引いてもヒゲなし）', () => {
        assert.deepEqual(resolveDrawnLinePress({ ...base, onLastPoint: true, dragged: false }), { action: A.FINISH, withHandles: false });
        assert.deepEqual(resolveDrawnLinePress({ ...base, onLastPoint: true, dragged: true }), { action: A.FINISH, withHandles: false });
    });
    it('9〜11: ほかの線の端点はJOIN（引いたときだけヒゲ）', () => {
        assert.deepEqual(resolveDrawnLinePress({ ...base, joinTarget: true, dragged: false }), { action: A.JOIN, withHandles: false });
        assert.deepEqual(resolveDrawnLinePress({ ...base, joinTarget: true, dragged: true }), { action: A.JOIN, withHandles: true });
    });
    it('12・13: それ以外はADD_POINT（引いたときだけヒゲ）', () => {
        assert.deepEqual(resolveDrawnLinePress({ ...base, dragged: false }), { action: A.ADD_POINT, withHandles: false });
        assert.deepEqual(resolveDrawnLinePress({ ...base, dragged: true }), { action: A.ADD_POINT, withHandles: true });
    });
});

describe('resolveDrawnLinePress: 判定の順', () => {
    it('真偽の全32通りで、START＞CLOSE＞FINISH＞JOIN＞ADD_POINTの順になり、withHandlesは dragged && action !== FINISH', () => {
        let count = 0;
        for (let bits = 0; bits < 32; bits++) {
            const p = {
                starting: (bits & 1) !== 0,
                closeTarget: (bits & 2) !== 0,
                onLastPoint: (bits & 4) !== 0,
                joinTarget: (bits & 8) !== 0,
                dragged: (bits & 16) !== 0
            };
            assert.deepEqual(resolveDrawnLinePress(p), expected(p), JSON.stringify(p));
            count++;
        }
        assert.equal(count, 32);
    });
    it('CLOSEはFINISH・JOINより優先し、FINISHはJOINより優先する', () => {
        const base = { starting: false, dragged: false };
        assert.equal(resolveDrawnLinePress({ ...base, closeTarget: true, onLastPoint: true, joinTarget: true }).action, A.CLOSE);
        assert.equal(resolveDrawnLinePress({ ...base, closeTarget: false, onLastPoint: true, joinTarget: true }).action, A.FINISH);
    });
});

describe('resolveDrawnLinePress: 引数', () => {
    it('引数を書き換えず、毎回新しいオブジェクトを返す', () => {
        const p = Object.freeze({ starting: false, closeTarget: true, onLastPoint: false, joinTarget: true, dragged: true });
        const r1 = resolveDrawnLinePress(p);
        const r2 = resolveDrawnLinePress(p);
        assert.notEqual(r1, r2);
        assert.deepEqual(p, { starting: false, closeTarget: true, onLastPoint: false, joinTarget: true, dragged: true });
    });
});
