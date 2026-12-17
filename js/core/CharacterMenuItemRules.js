/**
 * 責務：キャラクターエディタのメニューの項目の定義（ベクターエディタと同じ項目の取り出しと新規キャラクター）と、項目ごとの押せる/押せない・✓の規則。
 * 状態を持たず、DOMにも触れない。共通の項目は`MenuItemRules`の定義・規則から取り出し、名前・キー・`title`を書き写さない。`wiring/MenuBarWiring`（`itemSource`）・`main.js`から使う。
 */
import { MENU_DEFINITIONS, isCanvasManageLocked, resolveMenuItemStates } from './MenuItemRules.js';

/**
 * 別のメニューから項目を取り出して並べる指定（`pickMenu`の項目の指定の1つ）。
 * @typedef {Object} PickFrom
 * @property {string} menuId 取り出し元のメニューのid（`MENU_DEFINITIONS`の`id`）
 * @property {string} itemId 取り出す項目のid
 */

/**
 * `pickMenu`の項目の指定で、別のメニュー（`menuId`）の項目を指す。
 * @param {string} menuId 取り出し元のメニューのid
 * @param {...string} itemIds 取り出す項目のid（並べる順）
 * @returns {PickFrom[]} 項目の指定の並び（`pickMenu`の項目の並びへ展開して使う）
 */
function fromMenu(menuId, ...itemIds) {
    return itemIds.map((itemId) => ({ menuId, itemId }));
}

/**
 * ベクターエディタのメニューの定義から項目を取り出して、並べたメニューの定義を作る。
 * 項目の指定は、`null`（区切り）・文字列（`menuId`のメニューの項目のid）・`fromMenu`の結果（別のメニューの項目。キャラクターエディタの編集のメニューの重なり順の4つは「パス」のメニューから取り出す）。
 * 項目・メニューが無ければ、起動時に定義の食い違いを見つけるため`Error`を投げる。
 * @param {string} menuId 作るメニューのid（`MENU_DEFINITIONS`の`id`。名前と、文字列の指定の取り出し元）
 * @param {ReadonlyArray<string|null|PickFrom>} picks 項目の指定
 * @returns {Readonly<import('./MenuItemRules.js').MenuDefinition>} 凍結したメニューの定義
 * @throws {Error} メニュー・項目が`MENU_DEFINITIONS`に無いとき
 */
function pickMenu(menuId, picks) {
    const findMenu = (id) => {
        const found = MENU_DEFINITIONS.find((menu) => menu.id === id);
        if (found === undefined) {
            throw new Error(`CharacterMenuItemRules: MENU_DEFINITIONSにメニュー ${id} がありません`);
        }
        return found;
    };
    const source = findMenu(menuId);
    const separator = source.entries.find((entry) => entry.kind === 'separator');
    const entries = picks.map((pick) => {
        if (pick === null) {
            return separator;
        }
        const fromId = typeof pick === 'string' ? menuId : pick.menuId;
        const itemId = typeof pick === 'string' ? pick : pick.itemId;
        const found = findMenu(fromId).entries.find((entry) => entry.kind === 'item' && entry.id === itemId);
        if (found === undefined) {
            throw new Error(`CharacterMenuItemRules: メニュー ${fromId} に項目 ${itemId} がありません`);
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
 * ファイル：新規キャラクター・（区切り）・保存データをすべて消去する。編集：取り消し・やり直し・（区切り）・複製・削除・（区切り）・すべて選択・選択の反転・（区切り）・横に反転・縦に反転・（区切り）・最前面へ・前へ・後ろへ・最背面へ。
 * 表示：背景（黒）・グリッド・（区切り）・拡大・縮小・表示のリセット・全体を画面に収める・（区切り）・パネルを隠す。
 * 共通の項目は`MENU_DEFINITIONS`から`id`で取り出す（名前・キー・`title`は書き写さない）。新しく書く項目は`NEW_CHARACTER_ITEM`だけ。
 *
 * 項目を足す手順（後の作業用）：
 * 1. ベクターエディタと同じ項目を使うなら、`pickMenu`の項目の指定の並びへ`MENU_DEFINITIONS`のidを足す（別のメニューにある項目は`fromMenu('path', 'bringToFront')`のように取り出し元のメニューを添える）。キャラクターエディタだけの項目なら、`NEW_CHARACTER_ITEM`と同じ形の定義を書いてここへ足す。
 * 2. 項目にキーがあるなら、`KeyboardShortcuts`の`SHORTCUT_BINDINGS`のそのエントリの`modes`へキャラクターエディタを足す（`MenuItemRules.test.js`が項目のキーと突き合わせる）。
 * 3. `command`のある項目は、`main.js`が`MenuBarWiring`へ渡す`commands`へその名前の関数を足す（キー専用の項目は、`runShortcutAction`が呼ぶ注入の関数）。
 * 4. 押せる/押せない・✓は下の`resolveCharacterMenuItemStates`へ足す（共通の項目は`resolveMenuItemStates`の結果から取り出される）。
 * @type {ReadonlyArray<Readonly<import('./MenuItemRules.js').MenuDefinition>>}
 */
export const CHARACTER_MENU_DEFINITIONS = Object.freeze([
    withNewCharacterFirst(pickMenu('file', [null, 'eraseSavedData'])),
    pickMenu('edit', ['undo', 'redo', null, 'duplicate', 'delete', null, 'selectAll', 'invertSelection', null, 'flipHorizontal', 'flipVertical', null, ...fromMenu('path', 'bringToFront', 'bringForward', 'sendBackward', 'sendToBack')]),
    pickMenu('view', ['background', 'grid', null, 'zoomIn', 'zoomOut', 'resetView', 'fitView', null, 'hidePanels']),
]);

/**
 * キャラクターエディタのメニューの全項目の押せる/押せない・✓を求める（この判定はこの関数の1か所。`palette/MenuBar`は求めた値に従って描くだけ）。
 * 共通の項目は`resolveMenuItemStates`の結果から取り出し、新規キャラクターは`isCanvasManageLocked(characterState)`が偽のとき押せる（`CanvasPalette`のキャンバスの管理のロックと同じ判定）。
 * 取り消し・やり直しは`history`（キャラクターのパーツの履歴）に従い、ベクターエディタの状態（作成途中の図形など）に左右されない。全体を画面に収めるは常に押せる。
 * 複製・削除は`parts.hasSelection`、重なり順の4つは`parts.canReorder`、横・縦に反転は`parts.canFlip`の各値に従う（`resolveMenuItemStates`の`canCopy`・`canDelete`・`canReorder`・`canTransform`へ渡して求める）。すべて選択・選択の反転は常に押せる（ベクターエディタと同じ）。
 * 引数を書き換えない。
 * @param {{fileState: {loading: boolean, busy: boolean, canManage: boolean}, display: import('./MenuItemRules.js').MenuItemFacts['display'], characterState: {loading: boolean, busy: boolean, canManage: boolean}, history: {canUndo: boolean, canRedo: boolean}, parts: {hasSelection: boolean, canFlip: boolean, canReorder: {bringToFront: boolean, bringForward: boolean, sendBackward: boolean, sendToBack: boolean}}}} facts
 *     `fileState`：`canvasFileOperations.getState()`の3つ（保存データをすべて消去するの判定）、`display`：`displayState.getState()`の6つ（✓）、`characterState`：キャラクターの一覧の状態の3つ（新規キャラクターの判定）、
 *     `history`：キャラクター専用の履歴の`canUndo()`・`canRedo()`（取り消し・やり直しの判定）、
 *     `parts`：`CharacterPartEditor.describeEditState()`の結果（複製・削除・重なり順・反転の判定。省くと全部押せない）
 * @returns {Object<string, import('./MenuItemRules.js').MenuItemState>} キャラクターエディタの全項目のidをキーにした新しいオブジェクト
 */
export function resolveCharacterMenuItemStates(facts) {
    const commonStates = resolveMenuItemStates({
        fileState: facts.fileState,
        display: facts.display,
        canUndo: facts.history?.canUndo === true,
        canRedo: facts.history?.canRedo === true,
        canCopy: facts.parts?.hasSelection === true,
        canDelete: facts.parts?.hasSelection === true,
        canReorder: facts.parts?.canReorder,
        canTransform: facts.parts?.canFlip === true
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
