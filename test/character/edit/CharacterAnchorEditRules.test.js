/**
 * 責務：CharacterAnchorEditRules のアンカーの並びへの足し方・値と名前の替え方・付け直し・除き方・矢印キーの鍵を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    appendCharacterAnchor, replaceCharacterAnchorValues, applyCharacterAnchorRelink, applyCharacterAnchorRename,
    removeCharacterAnchor, buildCharacterAnchorNudgeGroupKey
} from '../../../js/character/edit/CharacterAnchorEditRules.js';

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

describe('replaceCharacterAnchorValues', () => {
    const anchors = [
        { id: 'a', name: 'n1', parentId: 'p1', x: 1, y: 2, angle: 3, extra: 'k' },
        { id: 'b', name: 'n2', parentId: null, x: 0, y: 0, angle: 0 }
    ];

    it('値だけ替え、ほかのキーと並びの順はそのまま。引数を書き換えない', () => {
        const result = replaceCharacterAnchorValues({ anchors, characterAnchorId: 'a', values: { x: 5, y: 6, angle: 7 } });
        assert.deepEqual(result, [{ id: 'a', name: 'n1', parentId: 'p1', x: 5, y: 6, angle: 7, extra: 'k' }, anchors[1]]);
        assert.equal(anchors[0].x, 1);
    });

    it('-0 は 0 にする', () => {
        const result = replaceCharacterAnchorValues({ anchors, characterAnchorId: 'b', values: { x: -0, y: 1, angle: -0 } });
        assert.ok(Object.is(result[1].x, 0));
        assert.ok(Object.is(result[1].angle, 0));
    });

    it('無い・変わらないときは null', () => {
        assert.equal(replaceCharacterAnchorValues({ anchors, characterAnchorId: 'zz', values: { x: 1, y: 2, angle: 3 } }), null);
        assert.equal(replaceCharacterAnchorValues({ anchors, characterAnchorId: 'a', values: { x: 1, y: 2, angle: 3 } }), null);
    });
});

describe('applyCharacterAnchorRelink', () => {
    const parts = [{ id: 'p1' }, { id: 'p2' }];
    const anchors = [
        { id: 'a', name: 'n1', parentId: 'p1', x: 1, y: 2, angle: 3 },
        { id: 'b', name: 'n2', parentId: 'p2', x: 0, y: 0, angle: 0 }
    ];

    it('付け直して並びの最後へ移す', () => {
        const result = applyCharacterAnchorRelink({ parts, anchors, characterAnchorId: 'a', placement: { parentId: 'p2', x: 9, y: 8, angle: 7 } });
        assert.deepEqual(result.map((anchor) => anchor.id), ['b', 'a']);
        assert.deepEqual(result[1], { id: 'a', name: 'n1', parentId: 'p2', x: 9, y: 8, angle: 7 });
    });

    it('原点（null）へ付け直せる', () => {
        const result = applyCharacterAnchorRelink({ parts, anchors, characterAnchorId: 'a', placement: { parentId: null, x: 0, y: 0, angle: 0 } });
        assert.equal(result[1].parentId, null);
    });

    it('無い・親が今のパーツでも原点でもない・今と同じ親は null', () => {
        assert.equal(applyCharacterAnchorRelink({ parts, anchors, characterAnchorId: 'zz', placement: { parentId: null, x: 0, y: 0, angle: 0 } }), null);
        assert.equal(applyCharacterAnchorRelink({ parts, anchors, characterAnchorId: 'a', placement: { parentId: 'zz', x: 0, y: 0, angle: 0 } }), null);
        assert.equal(applyCharacterAnchorRelink({ parts, anchors, characterAnchorId: 'a', placement: { parentId: 'p1', x: 0, y: 0, angle: 0 } }), null);
    });
});

describe('applyCharacterAnchorRename', () => {
    const anchors = [{ id: 'a', name: 'n1' }, { id: 'b', name: 'n2' }];

    it('名前を替えた新しい並びを返す', () => {
        const result = applyCharacterAnchorRename({ anchors, characterAnchorId: 'b', name: 'x' });
        assert.deepEqual(result, [{ id: 'a', name: 'n1' }, { id: 'b', name: 'x' }]);
        assert.equal(anchors[1].name, 'n2');
    });

    it('無い・同じ名前は null', () => {
        assert.equal(applyCharacterAnchorRename({ anchors, characterAnchorId: 'zz', name: 'x' }), null);
        assert.equal(applyCharacterAnchorRename({ anchors, characterAnchorId: 'a', name: 'n1' }), null);
    });
});

describe('removeCharacterAnchor / buildCharacterAnchorNudgeGroupKey', () => {
    it('除いた新しい並びを返し、無ければ null', () => {
        const anchors = [{ id: 'a' }, { id: 'b' }];
        assert.deepEqual(removeCharacterAnchor({ anchors, characterAnchorId: 'a' }), [{ id: 'b' }]);
        assert.equal(removeCharacterAnchor({ anchors, characterAnchorId: 'zz' }), null);
        assert.equal(anchors.length, 2);
    });

    it('まとめの鍵はアンカーごとで、パーツの鍵（type: parts）と重ならない', () => {
        assert.equal(buildCharacterAnchorNudgeGroupKey('a'), buildCharacterAnchorNudgeGroupKey('a'));
        assert.notEqual(buildCharacterAnchorNudgeGroupKey('a'), buildCharacterAnchorNudgeGroupKey('b'));
        assert.equal(JSON.parse(buildCharacterAnchorNudgeGroupKey('a')).type, 'characterAnchor');
    });
});
