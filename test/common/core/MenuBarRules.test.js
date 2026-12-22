/**
 * 責務：MenuBarRules（メニューの開閉と、開いている間のキーの扱いの規則）の公開APIを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    MENU_KEY_ACTION,
    resolveMenuNamePress,
    resolveMenuNameHover,
    resolveOutsidePress,
    resolveItemPress,
    resolveMenuOpenKey
} from '../../../js/common/core/MenuBarRules.js';

describe('resolveMenuNamePress', () => {
    it('閉じていれば押した名前のメニューを開く', () => {
        assert.equal(resolveMenuNamePress({ openMenuId: null, menuId: 'file', isDragging: false }), 'file');
    });

    it('開いているのと同じ名前を押すと閉じる', () => {
        assert.equal(resolveMenuNamePress({ openMenuId: 'file', menuId: 'file', isDragging: false }), null);
    });

    it('ほかのメニューが開いていれば押した名前へ切り替える', () => {
        assert.equal(resolveMenuNamePress({ openMenuId: 'file', menuId: 'edit', isDragging: false }), 'edit');
    });

    it('閉じていてドラッグ中なら開かない', () => {
        assert.equal(resolveMenuNamePress({ openMenuId: null, menuId: 'file', isDragging: true }), null);
    });

    it('開いていてドラッグ中にほかの名前を押すと切り替える', () => {
        assert.equal(resolveMenuNamePress({ openMenuId: 'file', menuId: 'view', isDragging: true }), 'view');
    });

    it('引数を書き換えない', () => {
        const params = Object.freeze({ openMenuId: 'file', menuId: 'edit', isDragging: false });
        assert.doesNotThrow(() => resolveMenuNamePress(params));
        assert.deepEqual(params, { openMenuId: 'file', menuId: 'edit', isDragging: false });
    });
});

describe('resolveMenuNameHover', () => {
    it('閉じていれば開かない', () => {
        assert.equal(resolveMenuNameHover({ openMenuId: null, menuId: 'file' }), null);
    });

    it('開いていれば乗った名前のメニューを返す', () => {
        assert.equal(resolveMenuNameHover({ openMenuId: 'file', menuId: 'edit' }), 'edit');
    });

    it('開いているのと同じ名前なら同じ値を返す', () => {
        assert.equal(resolveMenuNameHover({ openMenuId: 'file', menuId: 'file' }), 'file');
    });

    it('引数を書き換えない', () => {
        const params = Object.freeze({ openMenuId: 'file', menuId: 'edit' });
        assert.doesNotThrow(() => resolveMenuNameHover(params));
        assert.deepEqual(params, { openMenuId: 'file', menuId: 'edit' });
    });
});

describe('resolveOutsidePress', () => {
    it('開いていても閉じる', () => {
        assert.equal(resolveOutsidePress({ openMenuId: 'file' }), null);
    });

    it('閉じているときも null', () => {
        assert.equal(resolveOutsidePress({ openMenuId: null }), null);
    });
});

describe('resolveItemPress', () => {
    it('押せる項目なら働かせて閉じる', () => {
        assert.deepEqual(resolveItemPress({ openMenuId: 'edit', enabled: true }), { run: true, openMenuId: null });
    });

    it('押せない項目なら働かせず開いたまま', () => {
        assert.deepEqual(resolveItemPress({ openMenuId: 'edit', enabled: false }), { run: false, openMenuId: 'edit' });
    });

    it('閉じていれば押せる項目でも働かせない', () => {
        assert.deepEqual(resolveItemPress({ openMenuId: null, enabled: true }), { run: false, openMenuId: null });
    });

    it('閉じていて押せない項目でも働かせない', () => {
        assert.deepEqual(resolveItemPress({ openMenuId: null, enabled: false }), { run: false, openMenuId: null });
    });

    it('引数を書き換えない', () => {
        const params = Object.freeze({ openMenuId: 'edit', enabled: true });
        assert.doesNotThrow(() => resolveItemPress(params));
        assert.deepEqual(params, { openMenuId: 'edit', enabled: true });
    });
});

describe('MENU_KEY_ACTION・resolveMenuOpenKey', () => {
    it('MENU_KEY_ACTION は close と block を持ち凍結されている', () => {
        assert.equal(MENU_KEY_ACTION.CLOSE, 'close');
        assert.equal(MENU_KEY_ACTION.BLOCK, 'block');
        assert.ok(Object.isFrozen(MENU_KEY_ACTION));
    });

    it('isCancel が真なら CLOSE', () => {
        assert.equal(resolveMenuOpenKey({ isCancel: true }), MENU_KEY_ACTION.CLOSE);
    });

    it('isCancel が偽なら BLOCK', () => {
        assert.equal(resolveMenuOpenKey({ isCancel: false }), MENU_KEY_ACTION.BLOCK);
    });
});
