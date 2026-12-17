/**
 * 責務: CharacterPartSelection（重なりの除き方・同じ値では通知しない・reset・写しを返す・通知先の例外）を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CharacterPartSelection } from '../../js/core/CharacterPartSelection.js';

/**
 * 通知回数を数える状態を作る。
 * @returns {{selection: CharacterPartSelection, count: function(): number}}
 */
function setup() {
    const selection = new CharacterPartSelection();
    let n = 0;
    selection.onChange(() => {
        n += 1;
    });
    return { selection, count: () => n };
}

describe('CharacterPartSelection', () => {
    it('最初は何も選ばない', () => {
        const { selection } = setup();
        assert.deepEqual(selection.getSelectedIds(), []);
        assert.equal(selection.getAnchorId(), null);
        assert.equal(selection.getHoveredId(), null);
        assert.equal(selection.getMarqueeRect(), null);
    });

    it('setSelectedIds は重なりを除き、変わったときだけ通知して真を返す', () => {
        const { selection, count } = setup();
        assert.equal(selection.setSelectedIds(['a', 'b', 'a']), true);
        assert.deepEqual(selection.getSelectedIds(), ['a', 'b']);
        assert.equal(count(), 1);
        assert.equal(selection.setSelectedIds(['a', 'b', 'b']), false);
        assert.equal(count(), 1);
        assert.equal(selection.setSelectedIds(['b', 'a']), true);
        assert.equal(count(), 2);
    });

    it('isSelected は選んでいるものだけ真', () => {
        const { selection } = setup();
        selection.setSelectedIds(['a']);
        assert.equal(selection.isSelected('a'), true);
        assert.equal(selection.isSelected('b'), false);
    });

    it('getSelectedIds・getMarqueeRect は写しを返す', () => {
        const { selection } = setup();
        selection.setSelectedIds(['a']);
        selection.getSelectedIds().push('x');
        assert.deepEqual(selection.getSelectedIds(), ['a']);
        selection.setMarqueeRect({ x1: 1, y1: 2, x2: 3, y2: 4 });
        selection.getMarqueeRect().x1 = 99;
        assert.deepEqual(selection.getMarqueeRect(), { x1: 1, y1: 2, x2: 3, y2: 4 });
    });

    it('起点・ホバー・矩形は同じ値では通知しない', () => {
        const { selection, count } = setup();
        selection.setAnchorId('a');
        selection.setAnchorId('a');
        selection.setHoveredId('b');
        selection.setHoveredId('b');
        selection.setMarqueeRect({ x1: 0, y1: 0, x2: 1, y2: 1 });
        selection.setMarqueeRect({ x1: 0, y1: 0, x2: 1, y2: 1 });
        assert.equal(count(), 3);
        selection.setMarqueeRect(null);
        selection.setMarqueeRect(null);
        assert.equal(count(), 4);
    });

    it('reset は全部を空にして1回だけ通知し、空なら通知しない', () => {
        const { selection, count } = setup();
        selection.reset();
        assert.equal(count(), 0);
        selection.setSelectedIds(['a']);
        selection.setAnchorId('a');
        selection.setHoveredId('a');
        selection.setMarqueeRect({ x1: 0, y1: 0, x2: 1, y2: 1 });
        const before = count();
        selection.reset();
        assert.equal(count(), before + 1);
        assert.deepEqual(selection.getSelectedIds(), []);
        assert.equal(selection.getAnchorId(), null);
        assert.equal(selection.getHoveredId(), null);
        assert.equal(selection.getMarqueeRect(), null);
    });

    it('通知先の例外は残りの通知先を止めない', () => {
        const selection = new CharacterPartSelection();
        let called = 0;
        selection.onChange(() => {
            throw new Error('boom');
        });
        selection.onChange(() => {
            called += 1;
        });
        const original = console.warn;
        console.warn = () => {};
        try {
            selection.setSelectedIds(['a']);
        } finally {
            console.warn = original;
        }
        assert.equal(called, 1);
    });
});
