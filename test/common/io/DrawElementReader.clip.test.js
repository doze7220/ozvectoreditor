/**
 * 責務: `DrawElementReader.toClipGroup`（`clip`要素の読み取り）の契約を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DrawElementReader } from '../../../js/common/io/DrawElementReader.js';

describe('DrawElementReader.toClipGroup', () => {
    it('clipの要素から{ base, elements }が返る（配列・baseは同じ参照、引数を書き換えない）', () => {
        const base = { kind: 'polyline', points: [], closed: true };
        const elements = [{ kind: 'polyline', points: [] }];
        const element = { kind: 'clip', base, outlines: [{ kind: 'polyline' }], elements };
        const snapshot = JSON.stringify(element);
        const result = DrawElementReader.toClipGroup(element);
        assert.equal(result.base, base);
        assert.equal(result.elements, elements);
        assert.deepEqual(Object.keys(result), ['base', 'elements']);
        assert.equal(JSON.stringify(element), snapshot);
    });

    it('clipでない要素・オブジェクトでない値はnull', () => {
        assert.equal(DrawElementReader.toClipGroup({ kind: 'group', elements: [] }), null);
        assert.equal(DrawElementReader.toClipGroup({ kind: 'polyline' }), null);
        assert.equal(DrawElementReader.toClipGroup(null), null);
        assert.equal(DrawElementReader.toClipGroup(undefined), null);
        assert.equal(DrawElementReader.toClipGroup('clip'), null);
        assert.equal(DrawElementReader.toClipGroup([]), null);
    });

    it('baseが無い・オブジェクトでないときは例外', () => {
        assert.throws(() => DrawElementReader.toClipGroup({ kind: 'clip', elements: [] }), /base/);
        assert.throws(() => DrawElementReader.toClipGroup({ kind: 'clip', base: 'x', elements: [] }), /base/);
        assert.throws(() => DrawElementReader.toClipGroup({ kind: 'clip', base: [], elements: [] }), /base/);
        assert.throws(() => DrawElementReader.toClipGroup({ kind: 'clip', base: null, elements: [] }), /base/);
    });

    it('elementsが配列でないときは例外', () => {
        assert.throws(() => DrawElementReader.toClipGroup({ kind: 'clip', base: {} }), /elements/);
        assert.throws(() => DrawElementReader.toClipGroup({ kind: 'clip', base: {}, elements: {} }), /elements/);
    });
});
