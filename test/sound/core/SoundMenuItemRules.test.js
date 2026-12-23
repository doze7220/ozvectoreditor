/**
 * 責務：core/SoundMenuItemRulesのサウンドのメニューの定義（項目・順・区切り・commandの名前）と、項目の押せる/押せないを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SOUND_MENU_DEFINITIONS, resolveSoundMenuItemStates } from '../../../js/sound/core/SoundMenuItemRules.js';
import { MENU_DEFINITIONS } from '../../../js/common/core/MenuItemRules.js';

/**
 * 定義の中の項目を全部取り出す。
 * @param {ReadonlyArray<Object>} definitions メニューの定義
 * @returns {Object[]} 項目の並び
 */
function itemsOf(definitions) {
    return definitions.flatMap((menu) => menu.entries.filter((entry) => entry.kind === 'item'));
}

describe('SoundMenuItemRules', () => {
    it('ファイル（音を読み込む・区切り・消去）と編集（削除）の並び', () => {
        const shape = SOUND_MENU_DEFINITIONS.map((menu) => [
            menu.id,
            menu.label,
            menu.entries.map((entry) => (entry.kind === 'separator' ? '-' : entry.label)),
        ]);
        assert.deepEqual(shape, [
            ['file', 'ファイル', ['音を読み込む', '-', '保存データをすべて消去する']],
            ['edit', '編集', ['削除']],
        ]);
    });

    it('commandは2つだけで、削除はキーと同じ注入の関数を呼ぶ', () => {
        const items = itemsOf(SOUND_MENU_DEFINITIONS);
        assert.deepEqual(items.map((entry) => entry.command), ['importSound', 'eraseSavedData', null]);
        const soundDelete = items.find((entry) => entry.id === 'delete');
        const vectorDelete = itemsOf(MENU_DEFINITIONS).find((entry) => entry.id === 'delete');
        assert.deepEqual(soundDelete, { ...vectorDelete, command: null });
        assert.equal(soundDelete.keyAction, 'deleteSelection');
    });

    it('共通の消去の項目はベクターエディタの定義そのもの', () => {
        const erase = itemsOf(MENU_DEFINITIONS).find((entry) => entry.id === 'eraseSavedData');
        assert.equal(itemsOf(SOUND_MENU_DEFINITIONS).find((entry) => entry.id === 'eraseSavedData'), erase);
    });

    it('押せる/押せないの全部の組み合わせ', () => {
        for (const loading of [false, true]) {
            for (const busy of [false, true]) {
                for (const selectedId of [null, 'sound-1']) {
                    const unlocked = !loading && !busy;
                    assert.deepEqual(resolveSoundMenuItemStates({ loading, busy, selectedId }), {
                        importSound: { enabled: unlocked, checked: false },
                        eraseSavedData: { enabled: unlocked, checked: false },
                        delete: { enabled: unlocked && selectedId !== null, checked: false },
                    });
                }
            }
        }
    });
});
