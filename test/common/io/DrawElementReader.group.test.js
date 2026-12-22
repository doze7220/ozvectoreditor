/**
 * 責務: `DrawElementReader.toGroupLayer`（描画要素`group`の読み取り）の契約を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DrawElementReader } from '../../../js/common/io/DrawElementReader.js';

describe('DrawElementReader.toGroupLayer', () => {
    it('groupでない要素・オブジェクトでない値はnull', () => {
        assert.equal(DrawElementReader.toGroupLayer({ kind: 'polyline', points: [] }), null);
        assert.equal(DrawElementReader.toGroupLayer({ kind: 'compoundPath', outlines: [] }), null);
        assert.equal(DrawElementReader.toGroupLayer({}), null);
        assert.equal(DrawElementReader.toGroupLayer(null), null);
        assert.equal(DrawElementReader.toGroupLayer(undefined), null);
        assert.equal(DrawElementReader.toGroupLayer('group'), null);
        assert.equal(DrawElementReader.toGroupLayer([]), null);
    });

    it('opacityの50・0はそのまま', () => {
        assert.deepEqual(DrawElementReader.toGroupLayer({ kind: 'group', elements: [], opacity: 50 }), { opacity: 50, elements: [] });
        assert.equal(DrawElementReader.toGroupLayer({ kind: 'group', elements: [], opacity: 0 }).opacity, 0);
    });

    it('受理しないopacity（101・文字列・小数・キーなし）は100', () => {
        for (const opacity of [101, '50', 50.5, -1, null, NaN]) {
            assert.equal(DrawElementReader.toGroupLayer({ kind: 'group', elements: [], opacity }).opacity, 100);
        }
        assert.equal(DrawElementReader.toGroupLayer({ kind: 'group', elements: [] }).opacity, 100);
    });

    it('elementsが配列でなければ例外', () => {
        assert.throws(() => DrawElementReader.toGroupLayer({ kind: 'group', opacity: 50 }), Error);
        assert.throws(() => DrawElementReader.toGroupLayer({ kind: 'group', opacity: 50, elements: {} }), Error);
    });

    it('引数を書き換えない（elementsは同じ配列をそのまま返す）', () => {
        const element = { kind: 'group', opacity: 50, elements: [{ kind: 'polyline' }], layerBounds: { x: 0 } };
        const snapshot = JSON.stringify(element);
        const result = DrawElementReader.toGroupLayer(element);
        assert.equal(JSON.stringify(element), snapshot);
        assert.equal(result.elements, element.elements);
    });
});
