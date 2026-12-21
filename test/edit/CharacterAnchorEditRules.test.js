/**
 * 責務：CharacterAnchorEditRules の名前の番号の決め方と、アンカーの並びへの足し方を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveNextCharacterAnchorName, appendCharacterAnchor } from '../../js/edit/CharacterAnchorEditRules.js';

describe('resolveNextCharacterAnchorName', () => {
    it('アンカーが無ければ anchor1', () => {
        assert.equal(resolveNextCharacterAnchorName([]), 'anchor1');
    });

    it('抜けた番号の一番小さい物を使う', () => {
        assert.equal(resolveNextCharacterAnchorName([{ name: 'anchor1' }, { name: 'anchor3' }]), 'anchor2');
        assert.equal(resolveNextCharacterAnchorName([{ name: 'anchor1' }, { name: 'anchor2' }]), 'anchor3');
    });

    it('ほかの名前は数えない', () => {
        assert.equal(resolveNextCharacterAnchorName([{ name: 'wing' }, { name: 'anchor' }, { name: 'Anchor1' }]), 'anchor1');
    });
});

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
