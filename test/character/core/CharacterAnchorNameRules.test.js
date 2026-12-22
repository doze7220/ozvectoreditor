/**
 * 責務：CharacterAnchorNameRules の名前の決まり（使える名前・同じ名前・置いたばかりの名前・名前の変更の受け付け・複製の名前）を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    CHARACTER_ANCHOR_NAME_MAX_LENGTH,
    CHARACTER_ANCHOR_NAME_PROBLEM,
    isValidCharacterAnchorName,
    hasCharacterAnchorName,
    resolveNextCharacterAnchorName,
    resolveCharacterAnchorRename,
    resolveCharacterAnchorDuplicateName
} from '../../../js/character/core/CharacterAnchorNameRules.js';

describe('isValidCharacterAnchorName', () => {
    it('英字・_ で始まり、英数字・_ が続く名前は使える', () => {
        assert.equal(isValidCharacterAnchorName('vulcan_l'), true);
        assert.equal(isValidCharacterAnchorName('_a1'), true);
        assert.equal(isValidCharacterAnchorName('A'), true);
    });

    it('空・数字で始まる・記号や空白や日本語を含む名前は使えない', () => {
        for (const name of ['', '1a', 'a-b', 'a b', 'あ', 'a.b']) {
            assert.equal(isValidCharacterAnchorName(name), false, name);
        }
    });

    it('文字列でない値は使えない', () => {
        for (const value of [null, undefined, 1, {}, ['a']]) {
            assert.equal(isValidCharacterAnchorName(value), false);
        }
    });

    it('長さは上限ちょうどまで使え、超えると使えない', () => {
        assert.equal(CHARACTER_ANCHOR_NAME_MAX_LENGTH, 64);
        assert.equal(isValidCharacterAnchorName('a'.repeat(64)), true);
        assert.equal(isValidCharacterAnchorName('a'.repeat(65)), false);
    });

    it('__proto__ は使えない（ほかの _ 始まりは使える）', () => {
        assert.equal(isValidCharacterAnchorName('__proto__'), false);
        assert.equal(isValidCharacterAnchorName('__proto'), true);
    });
});

describe('hasCharacterAnchorName', () => {
    const anchors = [{ id: 'a1', name: 'wing' }, { id: 'a2', name: 'Head' }];

    it('同じ名前があれば真、大文字と小文字は別', () => {
        assert.equal(hasCharacterAnchorName({ anchors, name: 'wing', exceptCharacterAnchorId: null }), true);
        assert.equal(hasCharacterAnchorName({ anchors, name: 'Wing', exceptCharacterAnchorId: null }), false);
        assert.equal(hasCharacterAnchorName({ anchors, name: 'head', exceptCharacterAnchorId: null }), false);
    });

    it('除くアンカーの名前は数えない', () => {
        assert.equal(hasCharacterAnchorName({ anchors, name: 'wing', exceptCharacterAnchorId: 'a1' }), false);
        assert.equal(hasCharacterAnchorName({ anchors, name: 'wing', exceptCharacterAnchorId: 'a2' }), true);
    });
});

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

describe('resolveCharacterAnchorRename', () => {
    const anchors = [{ id: 'a1', name: 'wing' }, { id: 'a2', name: 'head' }];

    it('使える名前は problem が null で、前後の空白を除く', () => {
        assert.deepEqual(resolveCharacterAnchorRename({ anchors, characterAnchorId: 'a1', text: '  tail ' }), { name: 'tail', problem: null, maxLength: 64 });
    });

    it('自分と同じ名前は受け付ける', () => {
        assert.equal(resolveCharacterAnchorRename({ anchors, characterAnchorId: 'a1', text: 'wing' }).problem, null);
    });

    it('使えない名前（空を含む）は INVALID', () => {
        assert.deepEqual(resolveCharacterAnchorRename({ anchors, characterAnchorId: 'a1', text: ' ' }), { name: '', problem: CHARACTER_ANCHOR_NAME_PROBLEM.INVALID, maxLength: 64 });
        assert.equal(resolveCharacterAnchorRename({ anchors, characterAnchorId: 'a1', text: '1a' }).problem, CHARACTER_ANCHOR_NAME_PROBLEM.INVALID);
        assert.equal(resolveCharacterAnchorRename({ anchors, characterAnchorId: 'a1', text: '__proto__' }).problem, CHARACTER_ANCHOR_NAME_PROBLEM.INVALID);
    });

    it('ほかのアンカーと同じ名前は TAKEN（大文字と小文字は別）', () => {
        assert.deepEqual(resolveCharacterAnchorRename({ anchors, characterAnchorId: 'a1', text: 'head' }), { name: 'head', problem: CHARACTER_ANCHOR_NAME_PROBLEM.TAKEN, maxLength: 64 });
        assert.equal(resolveCharacterAnchorRename({ anchors, characterAnchorId: 'a1', text: 'Head' }).problem, null);
    });

    it('知らせの種類の値', () => {
        assert.equal(CHARACTER_ANCHOR_NAME_PROBLEM.INVALID, 'characterAnchorNameInvalid');
        assert.equal(CHARACTER_ANCHOR_NAME_PROBLEM.TAKEN, 'characterAnchorNameTaken');
        assert.equal(Object.isFrozen(CHARACTER_ANCHOR_NAME_PROBLEM), true);
    });
});

describe('resolveCharacterAnchorDuplicateName', () => {
    it('末尾に 2 を付ける', () => {
        assert.equal(resolveCharacterAnchorDuplicateName({ name: 'vulcan_l', anchors: [{ name: 'vulcan_l' }] }), 'vulcan_l2');
    });

    it('末尾の数字は除いて数え直す（anchor1 → anchor2、あれば anchor3）', () => {
        assert.equal(resolveCharacterAnchorDuplicateName({ name: 'anchor1', anchors: [{ name: 'anchor1' }] }), 'anchor2');
        assert.equal(resolveCharacterAnchorDuplicateName({ name: 'anchor1', anchors: [{ name: 'anchor1' }, { name: 'anchor2' }] }), 'anchor3');
    });

    it('元にする部分が空・使えないときは anchor を元にする', () => {
        assert.equal(resolveCharacterAnchorDuplicateName({ name: '123', anchors: [{ name: '123' }] }), 'anchor2');
        assert.equal(resolveCharacterAnchorDuplicateName({ name: 'a-b3', anchors: [{ name: 'a-b3' }] }), 'anchor2');
    });

    it('64文字の名前は元の部分を縮めて上限に収める', () => {
        const name = 'a'.repeat(64);
        const result = resolveCharacterAnchorDuplicateName({ name, anchors: [{ name }] });
        assert.equal(result, `${'a'.repeat(63)}2`);
        assert.equal(result.length, 64);
    });

    it('どのアンカーの名前とも重ならない', () => {
        const anchors = [{ name: 'x' }, { name: 'x2' }, { name: 'x3' }];
        assert.equal(resolveCharacterAnchorDuplicateName({ name: 'x', anchors }), 'x4');
    });
});
