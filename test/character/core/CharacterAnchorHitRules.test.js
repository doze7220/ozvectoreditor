/**
 * 責務：CharacterAnchorHitRules の当たりの判定の順・画面の上の大きさ・矢印の先の位置を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    CHARACTER_ANCHOR_ARROW_LENGTH_PX,
    CHARACTER_ANCHOR_MARK_HIT_PX,
    CHARACTER_ANCHOR_HANDLE_HIT_PX,
    CHARACTER_ANCHOR_HIT_KIND,
    resolveCharacterAnchorArrowTip,
    hitTestCharacterAnchors
} from '../../../js/character/core/CharacterAnchorHitRules.js';

/**
 * 印を作る。
 * @param {string} id 識別子
 * @param {number} x 位置x
 * @param {number} y 位置y
 * @param {number} angle 角度
 * @param {number} linkX 親のリンクの先x
 * @param {number} linkY 親のリンクの先y
 * @returns {Object} 印
 */
function mark(id, x, y, angle = 0, linkX = 0, linkY = 0) {
    return { id, x, y, angle, linkX, linkY };
}

describe('resolveCharacterAnchorArrowTip', () => {
    it('向きへ画面の上で28pxの先を返す（倍率で割る）', () => {
        const tip = resolveCharacterAnchorArrowTip(mark('a', 10, 20, 0), 1);
        assert.equal(tip.x, 10 + CHARACTER_ANCHOR_ARROW_LENGTH_PX);
        assert.equal(tip.y, 20);
        const scaled = resolveCharacterAnchorArrowTip(mark('a', 10, 20, 90), 2);
        assert.equal(scaled.x, 10);
        assert.equal(scaled.y, 20 + CHARACTER_ANCHOR_ARROW_LENGTH_PX / 2);
    });
});

describe('hitTestCharacterAnchors', () => {
    const base = { showLinks: true, viewScale: 1 };

    it('当たらなければ null', () => {
        const marks = [mark('a', 100, 100)];
        assert.equal(hitTestCharacterAnchors({ ...base, marks, selectedCharacterAnchorId: null, point: { x: 0, y: 0 } }), null);
    });

    it('印の中心の近くは mark', () => {
        const marks = [mark('a', 100, 100)];
        assert.deepEqual(
            hitTestCharacterAnchors({ ...base, marks, selectedCharacterAnchorId: null, point: { x: 103, y: 100 } }),
            { kind: CHARACTER_ANCHOR_HIT_KIND.MARK, characterAnchorId: 'a' }
        );
    });

    it('選んでいるアンカーの矢印の先は arrow', () => {
        const marks = [mark('a', 100, 100, 0)];
        assert.deepEqual(
            hitTestCharacterAnchors({ ...base, marks, selectedCharacterAnchorId: 'a', point: { x: 128, y: 100 } }),
            { kind: CHARACTER_ANCHOR_HIT_KIND.ARROW, characterAnchorId: 'a' }
        );
    });

    it('選んでいないアンカーの矢印の先は掴めない', () => {
        const marks = [mark('a', 100, 100, 0)];
        assert.equal(hitTestCharacterAnchors({ ...base, marks, selectedCharacterAnchorId: null, point: { x: 128, y: 100 } }), null);
    });

    it('選んでいるアンカーの親のリンクの端は link。隠すと掴めない', () => {
        const marks = [mark('a', 100, 100, 0, 50, 50)];
        assert.deepEqual(
            hitTestCharacterAnchors({ ...base, marks, selectedCharacterAnchorId: 'a', point: { x: 50, y: 50 } }),
            { kind: CHARACTER_ANCHOR_HIT_KIND.LINK, characterAnchorId: 'a' }
        );
        assert.equal(
            hitTestCharacterAnchors({ ...base, showLinks: false, marks, selectedCharacterAnchorId: 'a', point: { x: 50, y: 50 } }),
            null
        );
    });

    it('選んでいないアンカーの親のリンクの端は掴めない', () => {
        const marks = [mark('a', 100, 100, 0, 50, 50)];
        assert.equal(hitTestCharacterAnchors({ ...base, marks, selectedCharacterAnchorId: null, point: { x: 50, y: 50 } }), null);
    });

    it('矢印の先は親のリンクの端・印より先に当たる', () => {
        const marks = [mark('a', 100, 100, 0, 128, 100), mark('b', 128, 100, 0)];
        assert.equal(
            hitTestCharacterAnchors({ ...base, marks, selectedCharacterAnchorId: 'a', point: { x: 128, y: 100 } }).kind,
            CHARACTER_ANCHOR_HIT_KIND.ARROW
        );
    });

    it('親のリンクの端は印より先に当たる', () => {
        const marks = [mark('a', 100, 100, 180, 20, 20), mark('b', 20, 20, 0)];
        assert.deepEqual(
            hitTestCharacterAnchors({ ...base, marks, selectedCharacterAnchorId: 'a', point: { x: 20, y: 20 } }),
            { kind: CHARACTER_ANCHOR_HIT_KIND.LINK, characterAnchorId: 'a' }
        );
    });

    it('印が重なるときは並びの後ろの物', () => {
        const marks = [mark('a', 100, 100), mark('b', 102, 100)];
        assert.equal(
            hitTestCharacterAnchors({ ...base, marks, selectedCharacterAnchorId: null, point: { x: 101, y: 100 } }).characterAnchorId,
            'b'
        );
    });

    it('印・掴む所の大きさは画面の上で8px（表示倍率によらない）', () => {
        for (const viewScale of [0.5, 1, 4]) {
            const marks = [mark('a', 100, 100, 0)];
            const inside = CHARACTER_ANCHOR_MARK_HIT_PX / viewScale;
            const outside = (CHARACTER_ANCHOR_MARK_HIT_PX + 1) / viewScale;
            const pick = (dx) => hitTestCharacterAnchors({ marks, selectedCharacterAnchorId: null, showLinks: true, viewScale, point: { x: 100 + dx, y: 100 } });
            assert.equal(pick(inside)?.kind, CHARACTER_ANCHOR_HIT_KIND.MARK);
            assert.equal(pick(outside), null);

            const tipX = 100 + CHARACTER_ANCHOR_ARROW_LENGTH_PX / viewScale;
            const pickTip = (dx) => hitTestCharacterAnchors({ marks, selectedCharacterAnchorId: 'a', showLinks: false, viewScale, point: { x: tipX + dx, y: 100 } });
            assert.equal(pickTip(CHARACTER_ANCHOR_HANDLE_HIT_PX / viewScale)?.kind, CHARACTER_ANCHOR_HIT_KIND.ARROW);
            assert.equal(pickTip((CHARACTER_ANCHOR_HANDLE_HIT_PX + 1) / viewScale), null);
        }
    });
});
