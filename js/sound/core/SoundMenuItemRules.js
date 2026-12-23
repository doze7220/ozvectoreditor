/**
 * 責務：サウンドのモードのメニューの項目の定義（ファイル：音を読み込む・保存データをすべて消去する／編集：削除）と、項目ごとの押せる/押せないの規則。
 * 状態を持たず、DOMにも触れない。ベクターエディタと同じ項目の名前・キー・titleは`MenuItemRules`の定義から取り出し、書き写さない。
 */
import { MENU_DEFINITIONS } from '../../common/core/MenuItemRules.js';
import { isListLocked } from '../../common/core/ItemListRules.js';

/** @typedef {import('../../common/core/MenuItemRules.js').MenuItemDefinition} MenuItemDefinition */

/**
 * ベクターエディタのメニューの定義からメニュー1つを取り出す。
 * 無ければ、起動時に定義の食い違いを見つけるため`Error`を投げる。
 * @param {string} menuId メニューのid
 * @returns {Readonly<import('../../common/core/MenuItemRules.js').MenuDefinition>} メニューの定義
 * @throws {Error} メニューが`MENU_DEFINITIONS`に無いとき
 */
function findCommonMenu(menuId) {
    const found = MENU_DEFINITIONS.find((menu) => menu.id === menuId);
    if (found === undefined) {
        throw new Error(`SoundMenuItemRules: MENU_DEFINITIONSにメニュー ${menuId} がありません`);
    }
    return found;
}

/**
 * ベクターエディタのメニューの定義から項目1つを取り出す。
 * @param {string} menuId 取り出し元のメニューのid
 * @param {string} itemId 項目のid
 * @returns {Readonly<MenuItemDefinition>} 項目の定義
 * @throws {Error} メニュー・項目が`MENU_DEFINITIONS`に無いとき
 */
function findCommonItem(menuId, itemId) {
    const found = findCommonMenu(menuId).entries.find((entry) => entry.kind === 'item' && entry.id === itemId);
    if (found === undefined) {
        throw new Error(`SoundMenuItemRules: メニュー ${menuId} に項目 ${itemId} がありません`);
    }
    return found;
}

/**
 * 区切りの定義。
 * @type {Readonly<import('../../common/core/MenuItemRules.js').MenuSeparatorDefinition>}
 */
const SEPARATOR = Object.freeze({ kind: 'separator' });

/**
 * サウンドのモードだけの項目「音を読み込む」。
 * @type {Readonly<MenuItemDefinition>}
 */
const IMPORT_SOUND_ITEM = Object.freeze({
    kind: 'item',
    id: 'importSound',
    label: '音を読み込む',
    keyLabel: null,
    keyAction: null,
    keyArg: undefined,
    command: 'importSound',
    checkable: false,
    title: '音のファイル（.chip.json・.mp3・.wav）を、開いているプロジェクトに読み込みます',
});

/**
 * 「削除」。名前とキーはベクターエディタの定義のまま、`command`だけを外す（押すとキーと同じ`deleteSelection`が動く）。
 * @type {Readonly<MenuItemDefinition>}
 */
const DELETE_SOUND_ITEM = Object.freeze({ ...findCommonItem('edit', 'delete'), command: null });

/**
 * メニュー1つを作る。idと名前はベクターエディタの定義から取り出す。
 * @param {string} menuId メニューのid
 * @param {Array<Readonly<MenuItemDefinition>|Readonly<import('../../common/core/MenuItemRules.js').MenuSeparatorDefinition>>} entries 項目と区切りの並び
 * @returns {Readonly<import('../../common/core/MenuItemRules.js').MenuDefinition>} 凍結したメニューの定義
 */
function soundMenu(menuId, entries) {
    const { id, label } = findCommonMenu(menuId);
    return Object.freeze({ id, label, entries: Object.freeze(entries) });
}

/**
 * サウンドのモードのメニューの定義（ファイル・編集の順）。項目・区切りの並びはこの1か所。
 * 音はzipに入らないので、zipで保存する項目は持たない。
 *
 * 項目を足すとき：ここへ項目を置き、`resolveSoundMenuItemStates`へ押せる/押せないを足す。
 * `command`のある項目は`SoundEditorSetup`が`MenuBarWiring`へ渡す`commands`へ同じ名前の関数を足す。
 * キーのある項目は`KeyboardShortcuts`の`SHORTCUT_BINDINGS`のそのエントリの`modes`へサウンドを足す。
 * @type {ReadonlyArray<Readonly<import('../../common/core/MenuItemRules.js').MenuDefinition>>}
 */
export const SOUND_MENU_DEFINITIONS = Object.freeze([
    soundMenu('file', [IMPORT_SOUND_ITEM, SEPARATOR, findCommonItem('file', 'eraseSavedData')]),
    soundMenu('edit', [DELETE_SOUND_ITEM]),
]);

/**
 * サウンドのモードのメニューの全項目の押せる/押せないを求める（✓を出す項目は無い）。引数を書き換えない。
 * 音を読み込む・保存データをすべて消去するは読み込み中・処理中でないとき押せる。削除はそれに加えて音を選んでいるとき押せる。
 * @param {{loading: boolean, busy: boolean, selectedId: (string|null)}} state `SoundLibrary.getState()`のうち3つ
 * @returns {Object<string, import('../../common/core/MenuItemRules.js').MenuItemState>} 全項目のidをキーにした新しいオブジェクト
 */
export function resolveSoundMenuItemStates(state) {
    const unlocked = !isListLocked(state);
    return {
        [IMPORT_SOUND_ITEM.id]: { enabled: unlocked, checked: false },
        eraseSavedData: { enabled: unlocked, checked: false },
        [DELETE_SOUND_ITEM.id]: { enabled: unlocked && typeof state.selectedId === 'string', checked: false },
    };
}
