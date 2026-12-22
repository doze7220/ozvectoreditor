/**
 * 責務: CharacterPartSelectRules（押下の4通り・動かす量の丸め・選べるパーツ・選んでいるパーツの順）を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    resolvePartPressAction,
    resolveCharacterSelectPressAction,
    resolvePartMoveDelta,
    listCanvasSelectablePartIds,
    pickSelectedParts,
} from '../../../js/character/core/CharacterPartSelectRules.js';
import { resolveUnitSnapStep } from '../../../js/common/core/UnitSnapRules.js';

describe('resolveCharacterSelectPressAction（アンカーとパーツの間の順）', () => {
    const characterAnchorHit = { kind: 'mark', characterAnchorId: 'a1' };
    const frames = [
        undefined,
        null,
        { handle: null, corner: null },
        { handle: 'se', corner: null },
        { handle: null, corner: 'nw' },
        { handle: 'e', corner: 'ne' },
    ];

    it('アンカーの当たりがあれば、外枠・本体・空いている所・Shift のどれと重なっても先に勝つ', () => {
        for (const frameHit of frames) {
            for (const hit of [null, { partId: 'p' }]) {
                for (const isSelected of [false, true]) {
                    for (const additive of [false, true]) {
                        assert.deepEqual(
                            resolveCharacterSelectPressAction({ characterAnchorHit, hit, isSelected, additive, frameHit }),
                            { type: 'characterAnchor', characterAnchorHit }
                        );
                    }
                }
            }
        }
    });

    it('当たりの種類（矢印の先・親のリンクの端）もそのまま持ち回る', () => {
        for (const kind of ['arrow', 'link', 'mark']) {
            const anchorHit = { kind, characterAnchorId: 'a2' };
            const result = resolveCharacterSelectPressAction({ characterAnchorHit: anchorHit, hit: null, isSelected: false, additive: false });
            assert.equal(result.characterAnchorHit, anchorHit);
        }
    });

    it('アンカーの当たりが無ければ、同じ引数の resolvePartPressAction の結果と同じ', () => {
        for (const frameHit of frames) {
            for (const hit of [null, { partId: 'p' }]) {
                for (const isSelected of [false, true]) {
                    for (const additive of [false, true]) {
                        for (const none of [null, undefined]) {
                            assert.deepEqual(
                                resolveCharacterSelectPressAction({ characterAnchorHit: none, hit, isSelected, additive, frameHit }),
                                resolvePartPressAction(hit, isSelected, additive, frameHit)
                            );
                        }
                    }
                }
            }
        }
    });
});

describe('resolvePartPressAction', () => {
    it('何にも当たらなければ範囲選択', () => {
        assert.deepEqual(resolvePartPressAction(null, false, false), { type: 'marquee' });
        assert.deepEqual(resolvePartPressAction(null, false, true), { type: 'marquee' });
    });

    it('選んでいるパーツは選択を変えずに動かす', () => {
        assert.deepEqual(resolvePartPressAction({ partId: 'a' }, true, false), { type: 'moveSelection', selects: false });
        assert.deepEqual(resolvePartPressAction({ partId: 'a' }, true, true), { type: 'moveSelection', selects: false });
    });

    it('選んでいないパーツは Shift なしなら選んで動かす', () => {
        assert.deepEqual(resolvePartPressAction({ partId: 'a' }, false, false), { type: 'moveSelection', selects: true });
    });

    it('選んでいないパーツは Shift ありなら何も始めない', () => {
        assert.equal(resolvePartPressAction({ partId: 'a' }, false, true), null);
    });

    it('外枠のハンドルは本体・空いている所より優先する', () => {
        const frameHit = { handle: 'se', corner: null };
        assert.deepEqual(resolvePartPressAction({ partId: 'a' }, true, false, frameHit), { type: 'scaleSelection', handle: 'se' });
        assert.deepEqual(resolvePartPressAction({ partId: 'a' }, false, true, frameHit), { type: 'scaleSelection', handle: 'se' });
        assert.deepEqual(resolvePartPressAction(null, false, false, frameHit), { type: 'scaleSelection', handle: 'se' });
    });

    it('ハンドルと回転の範囲の両方なら外枠のハンドルが先', () => {
        assert.deepEqual(resolvePartPressAction(null, false, false, { handle: 'e', corner: 'ne' }), { type: 'scaleSelection', handle: 'e' });
    });

    it('回転の範囲は本体・空いている所より優先する', () => {
        const frameHit = { handle: null, corner: 'nw' };
        assert.deepEqual(resolvePartPressAction({ partId: 'a' }, false, false, frameHit), { type: 'rotateSelection', corner: 'nw' });
        assert.deepEqual(resolvePartPressAction({ partId: 'a' }, true, true, frameHit), { type: 'rotateSelection', corner: 'nw' });
        assert.deepEqual(resolvePartPressAction(null, false, false, frameHit), { type: 'rotateSelection', corner: 'nw' });
    });

    it('外枠に当たっていない（省く・null・どちらも null）なら今の判定のまま', () => {
        const none = { handle: null, corner: null };
        for (const frameHit of [undefined, null, none]) {
            assert.deepEqual(resolvePartPressAction({ partId: 'a' }, true, false, frameHit), { type: 'moveSelection', selects: false });
            assert.deepEqual(resolvePartPressAction({ partId: 'a' }, false, false, frameHit), { type: 'moveSelection', selects: true });
            assert.equal(resolvePartPressAction({ partId: 'a' }, false, true, frameHit), null);
            assert.deepEqual(resolvePartPressAction(null, false, false, frameHit), { type: 'marquee' });
        }
    });
});

describe('resolvePartMoveDelta', () => {
    it('スナップOFF（step が null）なら丸めない', () => {
        const d = resolvePartMoveDelta({ delta: { dx: 3.3, dy: 4.4 }, constrained: false, reference: { x: 1, y: 1 }, step: null });
        assert.deepEqual(d, { dx: 3.3, dy: 4.4 });
    });

    it('Ctrl で止める（resolveUnitSnapStep が null）と丸めない', () => {
        const step = resolveUnitSnapStep(10, true);
        const d = resolvePartMoveDelta({ delta: { dx: 3.3, dy: 4.4 }, constrained: false, reference: { x: 1, y: 1 }, step });
        assert.deepEqual(d, { dx: 3.3, dy: 4.4 });
    });

    it('基準点が刻みの目に乗る', () => {
        const reference = { x: 3, y: 7 };
        const d = resolvePartMoveDelta({ delta: { dx: 12, dy: 8 }, constrained: false, reference, step: 10 });
        assert.equal(reference.x + d.dx, 20);
        assert.equal(reference.y + d.dy, 20);
    });

    it('まとめて動かしても同じ移動量を足すので位置関係は変わらない', () => {
        const d = resolvePartMoveDelta({ delta: { dx: 12, dy: 8 }, constrained: false, reference: { x: 3, y: 7 }, step: 10 });
        const a = { x: 3, y: 7 };
        const b = { x: 40, y: -5 };
        const na = { x: a.x + d.dx, y: a.y + d.dy };
        const nb = { x: b.x + d.dx, y: b.y + d.dy };
        assert.equal(nb.x - na.x, b.x - a.x);
        assert.equal(nb.y - na.y, b.y - a.y);
    });

    it('Shift で横に限定する', () => {
        const d = resolvePartMoveDelta({ delta: { dx: 30, dy: 4 }, constrained: true, reference: { x: 0, y: 0 }, step: 10 });
        assert.deepEqual(d, { dx: 30, dy: 0 });
    });

    it('Shift で縦に限定する', () => {
        const d = resolvePartMoveDelta({ delta: { dx: 3, dy: -40 }, constrained: true, reference: { x: 0, y: 0 }, step: null });
        assert.deepEqual(d, { dx: 0, dy: -40 });
    });

    it('Shift で斜め45度に限定する', () => {
        const d = resolvePartMoveDelta({ delta: { dx: 20, dy: 18 }, constrained: true, reference: { x: 0, y: 0 }, step: null });
        assert.equal(Math.abs(d.dx), Math.abs(d.dy));
        assert.equal(d.dx, 19);
    });

    it('引数を書き換えない', () => {
        const delta = { dx: 12, dy: 8 };
        resolvePartMoveDelta({ delta, constrained: true, reference: { x: 0, y: 0 }, step: 10 });
        assert.deepEqual(delta, { dx: 12, dy: 8 });
    });
});

describe('listCanvasSelectablePartIds / pickSelectedParts', () => {
    const parts = [
        { id: 'a', visible: true },
        { id: 'b', visible: false },
        { id: 'c', visible: true },
    ];

    it('選べるのは表示している物だけ（並びの順）', () => {
        assert.deepEqual(listCanvasSelectablePartIds(parts), ['a', 'c']);
    });

    it('選んでいる物は隠した物も含めて並びの順で返す', () => {
        const picked = pickSelectedParts(parts, (id) => id === 'c' || id === 'b');
        assert.deepEqual(picked.map((p) => p.id), ['b', 'c']);
    });
});
