/**
 * 責務：DoublePressRules（ダブルクリックの見分けの規則）の公開APIを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    DOUBLE_PRESS_INTERVAL_MS,
    DOUBLE_PRESS_DISTANCE_PX,
    isDoublePress
} from '../../../js/common/core/DoublePressRules.js';

/**
 * 押下の記録を作る。
 * @param {string} id 識別子
 * @param {number} time 時刻
 * @param {number} x x座標
 * @param {number} y y座標
 * @returns {{id: string, time: number, x: number, y: number}} 押下の記録
 */
const press = (id, time, x, y) => ({ id, time, x, y });

describe('DoublePressRules', () => {
    it('定数は500ms・4px', () => {
        assert.equal(DOUBLE_PRESS_INTERVAL_MS, 500);
        assert.equal(DOUBLE_PRESS_DISTANCE_PX, 4);
    });

    it('同じ id・間と距離が範囲内なら真', () => {
        assert.equal(isDoublePress(press('a', 100, 10, 10), press('a', 300, 11, 12)), true);
    });

    it('間がちょうど500で真・501で偽', () => {
        assert.equal(isDoublePress(press('a', 0, 0, 0), press('a', 500, 0, 0)), true);
        assert.equal(isDoublePress(press('a', 0, 0, 0), press('a', 501, 0, 0)), false);
    });

    it('x の差がちょうど4で真・5で偽', () => {
        assert.equal(isDoublePress(press('a', 0, 0, 0), press('a', 10, 4, 0)), true);
        assert.equal(isDoublePress(press('a', 0, 0, 0), press('a', 10, 5, 0)), false);
    });

    it('y の差がちょうど4で真・5で偽', () => {
        assert.equal(isDoublePress(press('a', 0, 0, 0), press('a', 10, 0, 4)), true);
        assert.equal(isDoublePress(press('a', 0, 0, 0), press('a', 10, 0, 5)), false);
    });

    it('負の座標差も絶対値で比べる', () => {
        assert.equal(isDoublePress(press('a', 0, 10, 10), press('a', 10, 6, 6)), true);
        assert.equal(isDoublePress(press('a', 0, 10, 10), press('a', 10, 5, 10)), false);
        assert.equal(isDoublePress(press('a', 0, 10, 10), press('a', 10, 10, 5)), false);
    });

    it('id が違えば偽', () => {
        assert.equal(isDoublePress(press('a', 0, 0, 0), press('b', 10, 0, 0)), false);
    });

    it('previous が null・undefined なら偽', () => {
        assert.equal(isDoublePress(null, press('a', 10, 0, 0)), false);
        assert.equal(isDoublePress(undefined, press('a', 10, 0, 0)), false);
    });

    it('間が負なら偽', () => {
        assert.equal(isDoublePress(press('a', 100, 0, 0), press('a', 99, 0, 0)), false);
    });

    it('引数を書き換えない', () => {
        const previous = press('a', 0, 1, 2);
        const current = press('a', 10, 3, 4);
        isDoublePress(previous, current);
        assert.deepEqual(previous, press('a', 0, 1, 2));
        assert.deepEqual(current, press('a', 10, 3, 4));
    });
});
