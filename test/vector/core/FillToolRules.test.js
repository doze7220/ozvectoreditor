/**
 * 責務: FillToolRules.resolveFillClickActionの修飾キーの表を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveFillClickAction } from '../../../js/vector/core/FillToolRules.js';

describe('resolveFillClickAction', () => {
    it('4通りの修飾キー', () => {
        assert.deepEqual(resolveFillClickAction(false, false), { type: 'paintFill' });
        assert.deepEqual(resolveFillClickAction(true, false), { type: 'paintStroke' });
        assert.deepEqual(resolveFillClickAction(false, true), { type: 'pickFill' });
        assert.deepEqual(resolveFillClickAction(true, true), { type: 'pickStroke' });
    });

    it('true以外の値は偽として扱う', () => {
        assert.deepEqual(resolveFillClickAction(1, 'yes'), { type: 'paintFill' });
        assert.deepEqual(resolveFillClickAction(undefined, null), { type: 'paintFill' });
        assert.deepEqual(resolveFillClickAction(true, 1), { type: 'paintStroke' });
        assert.deepEqual(resolveFillClickAction('true', true), { type: 'pickFill' });
    });

    it('呼ぶたびに新しいオブジェクトを返す', () => {
        assert.notEqual(resolveFillClickAction(false, false), resolveFillClickAction(false, false));
    });
});
