/**
 * 責務：CharacterAnchorEditRules のアンカーの並びへの足し方を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { appendCharacterAnchor } from '../../js/edit/CharacterAnchorEditRules.js';

describe('appendCharacterAnchor', () => {
    const parts = [{ id: 'p1' }, { id: 'p2' }];
    const anchors = [{ id: 'anchor-a', parentId: null }];

    it('最後へ足した新しい並びを返し、引数を書き換えない', () => {
        const anchor = { id: 'anchor-b', parentId: 'p1' };
        const result = appendCharacterAnchor({ parts, anchors, anchor });
        assert.deepEqual(result, [{ id: 'anchor-a', parentId: null }, anchor]);
        assert.notEqual(result, anchors);
        assert.equal(anchors.length, 1);
    });

    it('原点の子（parentId が null）を足せる', () => {
        assert.notEqual(appendCharacterAnchor({ parts, anchors: [], anchor: { id: 'anchor-b', parentId: null } }), null);
    });

    it('識別子がパーツ・アンカーと重なるときは null', () => {
        assert.equal(appendCharacterAnchor({ parts, anchors, anchor: { id: 'p2', parentId: null } }), null);
        assert.equal(appendCharacterAnchor({ parts, anchors, anchor: { id: 'anchor-a', parentId: null } }), null);
    });

    it('親が今のパーツに無いときは null', () => {
        assert.equal(appendCharacterAnchor({ parts, anchors, anchor: { id: 'anchor-b', parentId: 'zzz' } }), null);
    });
});
