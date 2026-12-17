/**
 * 責務：キャラクターエディタのメニューの項目の定義（ベクターエディタと同じ項目の取り出しと新規キャラクター）と、項目ごとの押せる/押せない・✓の規則。
 * 状態を持たず、DOMにも触れない。共通の項目は`MenuItemRules`の定義・規則から取り出し、名前・キー・`title`を書き写さない。`wiring/MenuBarWiring`（`itemSource`）・`main.js`から使う。
 */
import { MENU_DEFINITIONS, isCanvasManageLocked, resolveMenuItemStates } from './MenuItemRules.js';

/**
 * ベクターエディタのメニューの定義から、メニューのidと項目のidの並び（区切りは`null`）で定義を取り出す。
 * 項目・メニューが無ければ、起動時に定義の食い違いを見つけるため`Error`を投げる。
 * @param {string} menuId 取り出すメニューのid（`MENU_DEFINITIONS`の`id`）
 * @param {ReadonlyArray<string|null>} entryIds 項目のid。`null`は区切り
 * @returns {Readonly<import('./MenuItemRules.js').MenuDefinition>} 凍結したメニューの定義
 * @throws {Error} メニュー・項目が`MENU_DEFINITIONS`に無いとき
 */
function pickMenu(menuId, entryIds) {
    const source = MENU_DEFINITIONS.find((menu) => menu.id === menuId);
    if (source === undefined) {
        throw new Error(`CharacterMenuItemRules: MENU_DEFINITIONSにメニュー ${menuId} がありません`);
    }
    const separator = source.entries.find((entry) => entry.kind === 'separator');
    const entries = entryIds.map((entryId) => {
        if (entryId === null) {
            return separator;
        }
        const found = source.entries.find((entry) => entry.kind === 'item' && entry.id === entryId);
        if (found === undefined) {
            throw new Error(`CharacterMenuItemRules: メニュー ${menuId} に項目 ${entryId} がありません`);
        }
        return found;
    });
    return Object.freeze({ id: source.id, label: source.label, entries: Object.freeze(entries) });
}

/**
 * キャラクターエディタだけの項目「新規キャラクター」。名前の文字は`index.html`の「＋キャラクター」のボタンと同じ呼び名。
 * @type {Readonly<import('./MenuItemRules.js').MenuItemDefinition>}
 */
const NEW_CHARACTER_ITEM = Object.freeze({
    kind: 'item',
    id: 'newCharacter',
    label: '新規キャラクター',
    keyLabel: null,
    keyAction: null,
    keyArg: undefined,
    command: 'createCharacter',
    checkable: false,
    title: null,
});

/**
 * ファイルのメニューの、キャラクターエディタだけの項目の位置（初めの項目）。`pickMenu`で取り出した並びの先頭へ足す。
 * @param {Readonly<import('./MenuItemRules.js').MenuDefinition>} menu 取り出したメニュー
 * @returns {Readonly<import('./MenuItemRules.js').MenuDefinition>} 先頭に新規キャラクターを足した凍結したメニューの定義
 */
function withNewCharacterFirst(menu) {
    return Object.freeze({ id: menu.id, label: menu.label, entries: Object.freeze([NEW_CHARACTER_ITEM, ...menu.entries]) });
}

/**
 * キャラクターエディタのメニューの定義（ファイル・編集・表示の順）。項目・区切りの並びはこの1か所。
 * ファイル：新規キャラクター・（区切り）・保存データをすべて消去する。編集：取り消し・やり直し。
 * 表示：背景（黒）・グリッド・（区切り）・拡大・縮小・表示のリセット・全体を画面に収める・（区切り）・パネルを隠す。
 * 共通の項目は`MENU_DEFINITIONS`から`id`で取り出す（名前・キー・`title`は書き写さない）。新しく書く項目は`NEW_CHARACTER_ITEM`だけ。
 *
 * 項目を足す手順（後の作業用）：
 * 1. ベクターエディタと同じ項目を使うなら、`pickMenu`の項目のidの並びへ`MENU_DEFINITIONS`のidを足す。キャラクターエディタだけの項目なら、`NEW_CHARACTER_ITEM`と同じ形の定義を書いてここへ足す。
 * 2. 項目にキーがあるなら、`KeyboardShortcuts`の`SHORTCUT_BINDINGS`のそのエントリの`modes`へキャラクターエディタを足す（`MenuItemRules.test.js`が項目のキーと突き合わせる）。
 * 3. `command`のある項目は、`main.js`が`MenuBarWiring`へ渡す`commands`へその名前の関数を足す（キー専用の項目は、`runShortcutAction`が呼ぶ注入の関数）。
 * 4. 押せる/押せない・✓は下の`resolveCharacterMenuItemStates`へ足す（共通の項目は`resolveMenuItemStates`の結果から取り出される）。
 * @type {ReadonlyArray<Readonly<import('./MenuItemRules.js').MenuDefinition>>}
 */
export const CHARACTER_MENU_DEFINITIONS = Object.freeze([
    withNewCharacterFirst(pickMenu('file', [null, 'eraseSavedData'])),
    pickMenu('edit', ['undo', 'redo']),
    pickMenu('view', ['background', 'grid', null, 'zoomIn', 'zoomOut', 'resetView', 'fitView', null, 'hidePanels']),
]);

/**
 * キャラクターエディタのメニューの全項目の押せる/押せない・✓を求める（この判定はこの関数の1か所。`palette/MenuBar`は求めた値に従って描くだけ）。
 * 共通の項目は`resolveMenuItemStates`の結果から取り出し、新規キャラクターは`isCanvasManageLocked(characterState)`が偽のとき押せる（`CanvasPalette`のキャンバスの管理のロックと同じ判定）。
 * 取り消し・やり直しは`history`（キャラクターのパーツの履歴）に従い、ベクターエディタの状態（作成途中の図形など）に左右されない。全体を画面に収めるは常に押せる。
 * 引数を書き換えない。
 * @param {{fileState: {loading: boolean, busy: boolean, canManage: boolean}, display: import('./MenuItemRules.js').MenuItemFacts['display'], characterState: {loading: boolean, busy: boolean, canManage: boolean}, history: {canUndo: boolean, canRedo: boolean}}} facts
 *     `fileState`：`canvasFileOperations.getState()`の3つ（保存データをすべて消去するの判定）、`display`：`displayState.getState()`の6つ（✓）、`characterState`：キャラクターの一覧の状態の3つ（新規キャラクターの判定）、
 *     `history`：キャラクター専用の履歴の`canUndo()`・`canRedo()`（取り消し・やり直しの判定）
 * @returns {Object<string, import('./MenuItemRules.js').MenuItemState>} キャラクターエディタの全項目のidをキーにした新しいオブジェクト
 */
export function resolveCharacterMenuItemStates(facts) {
    const commonStates = resolveMenuItemStates({
        fileState: facts.fileState,
        display: facts.display,
        canUndo: facts.history?.canUndo === true,
        canRedo: facts.history?.canRedo === true
    });
    /** @type {Object<string, import('./MenuItemRules.js').MenuItemState>} */
    const states = {};
    for (const definition of CHARACTER_MENU_DEFINITIONS) {
        for (const entry of definition.entries) {
            if (entry.kind !== 'item') {
                continue;
            }
            states[entry.id] = entry.id === NEW_CHARACTER_ITEM.id
                ? { enabled: !isCanvasManageLocked(facts.characterState ?? {}), checked: false }
                : { enabled: commonStates[entry.id].enabled, checked: commonStates[entry.id].checked };
        }
    }
    return states;
}
