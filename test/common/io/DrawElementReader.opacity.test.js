/**
 * 責務: DrawElementReader.toOpacity（描画要素の不透明度の読み取り）を、公開APIのみで検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DrawElementReader } from '../../../js/common/io/DrawElementReader.js';

describe('DrawElementReader.toOpacity', () => {
    it('キーなしは100', () => {
        assert.equal(DrawElementReader.toOpacity({ kind: 'polyline' }), 100);
    });

    it('0・50・100はそのまま', () => {
        for (const value of [0, 50, 100]) {
            assert.equal(DrawElementReader.toOpacity({ kind: 'ellipse', opacity: value }), value);
        }
    });

    it('受理しない値は100', () => {
        for (const value of [-1, 101, 50.5, '50', null, NaN]) {
            assert.equal(DrawElementReader.toOpacity({ kind: 'polyline', opacity: value }), 100);
        }
    });

    it('compoundPath は opacity があっても100', () => {
        assert.equal(DrawElementReader.toOpacity({ kind: 'compoundPath', opacity: 30 }), 100);
    });

    it('オブジェクトでない要素は例外を投げず100', () => {
        for (const value of [null, undefined, 5, 'x', []]) {
            assert.equal(DrawElementReader.toOpacity(value), 100);
        }
    });
});
