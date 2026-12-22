/**
 * 責務: GroupCommandRules の切り抜きのボタンの状態（resolveClipButtonState）と受け付けの条件（canToggleClip）を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveClipButtonState, canToggleClip, resolveCompoundButtonState } from '../../../js/vector/core/GroupCommandRules.js';

/**
 * 既定の引数に上書きして状態を求める。
 * @param {Object} overrides 上書きする引数
 * @returns {Object} ボタンの状態
 */
function resolve(overrides) {
    return resolveClipButtonState({
        unitIds: ['g1'],
        selectedGroupIds: ['g1'],
        isEditable: () => true,
        isClip: () => false,
        ...overrides
    });
}

describe('resolveClipButtonState', () => {
    it('フォルダを1つだけ選んでいる：押せる・ふつうのフォルダは押されていない', () => {
        assert.deepEqual(resolve({}), { groupId: 'g1', enabled: true, pressed: false });
    });

    it('切り抜きのフォルダなら押された見た目', () => {
        assert.deepEqual(resolve({ isClip: (id) => id === 'g1' }), { groupId: 'g1', enabled: true, pressed: true });
    });

    it('複合パスのフォルダ（isClipが偽）では押されていない', () => {
        const state = resolve({ isClip: () => false });
        assert.equal(state.pressed, false);
        assert.equal(state.enabled, true);
        const compound = resolveCompoundButtonState({
            unitIds: ['g1'], selectedGroupIds: ['g1'], isEditable: () => true, isCompound: () => true
        });
        assert.equal(compound.pressed, true);
    });

    it('変えられない：押せないが押された見た目は値のまま', () => {
        assert.deepEqual(resolve({ isEditable: () => false }), { groupId: 'g1', enabled: false, pressed: false });
        assert.deepEqual(resolve({ isEditable: () => false, isClip: () => true }), {
            groupId: 'g1', enabled: false, pressed: true
        });
    });

    it('何も選んでいない・図形だけ・フォルダ2つ・フォルダと外の図形：groupIdなし・押せない', () => {
        const none = { groupId: null, enabled: false, pressed: false };
        assert.deepEqual(resolve({ unitIds: [], selectedGroupIds: [] }), none);
        assert.deepEqual(resolve({ unitIds: ['s1'], selectedGroupIds: [] }), none);
        assert.deepEqual(resolve({ unitIds: ['g1', 'g2'], selectedGroupIds: ['g1', 'g2'] }), none);
        assert.deepEqual(resolve({ unitIds: ['g1', 's1'], selectedGroupIds: ['g1'] }), none);
    });
});

describe('canToggleClip', () => {
    const base = { state: { groupId: 'g1', enabled: true, pressed: false }, isDragging: false, isRowDragging: false, isLocked: false };

    it('押せて、ロック・ドラッグなしなら真', () => {
        assert.equal(canToggleClip(base), true);
    });

    it('押せないなら偽', () => {
        assert.equal(canToggleClip({ ...base, state: { groupId: null, enabled: false, pressed: false } }), false);
    });

    it('ロック中・ドラッグ中・行のドラッグ中は偽', () => {
        assert.equal(canToggleClip({ ...base, isLocked: true }), false);
        assert.equal(canToggleClip({ ...base, isDragging: true }), false);
        assert.equal(canToggleClip({ ...base, isRowDragging: true }), false);
    });
});
