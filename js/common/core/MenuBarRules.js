/**
 * 責務：メニューバーの開閉（名前の押下・ホバー・外の押下・項目の押下）と、開いている間のキーの扱いの規則。
 * 状態を持たず、DOMにも触れず、何もimportしない。`wiring/MenuBarWiring`・`KeyboardShortcuts`から使う。引数を書き換えない。
 * `core/`に置く理由は`SidePanelLayoutRules`の先頭と同じ。
 */

/**
 * メニューを開いている間に、対応表に一致したキーをどう扱うか。
 * @readonly
 * @enum {string}
 */
export const MENU_KEY_ACTION = Object.freeze({
    CLOSE: 'close',
    BLOCK: 'block'
});

/**
 * メニューの名前を押したときの、次の開いているメニューを求める。
 * 開いているのが同じメニューなら閉じる／ほかが開いていれば切り替える／閉じていてドラッグ中なら開かない／それ以外は開く。
 * @param {Object} params - 引数
 * @param {string|null} params.openMenuId - 今開いているメニューのid（閉じていれば`null`）
 * @param {string} params.menuId - 押された名前のメニューのid
 * @param {boolean} params.isDragging - ドラッグ中か
 * @returns {string|null} 次の開いているメニューのid（閉じるなら`null`）
 */
export function resolveMenuNamePress({ openMenuId, menuId, isDragging }) {
    if (openMenuId === menuId) return null;
    if (openMenuId !== null && openMenuId !== undefined) return menuId;
    if (isDragging) return null;
    return menuId;
}

/**
 * メニューの名前の上にマウスが乗ったときの、次の開いているメニューを求める。
 * 閉じていれば開かず、開いていれば乗った名前のメニューへ切り替える。
 * @param {Object} params - 引数
 * @param {string|null} params.openMenuId - 今開いているメニューのid（閉じていれば`null`）
 * @param {string} params.menuId - マウスが乗った名前のメニューのid
 * @returns {string|null} 次の開いているメニューのid
 */
export function resolveMenuNameHover({ openMenuId, menuId }) {
    if (openMenuId === null || openMenuId === undefined) return null;
    return menuId;
}

/**
 * メニューの外を押したときの、次の開いているメニューを求める（常に閉じる）。
 * @param {Object} params - 引数
 * @param {string|null} params.openMenuId - 今開いているメニューのid（使わない）
 * @returns {null} 常に`null`
 */
export function resolveOutsidePress({ openMenuId }) {
    return null;
}

/**
 * 項目を押したときの、働かせるか・次の開いているメニューを求める。
 * 閉じていれば何もしない／押せる項目なら働かせて閉じる／押せない項目なら何も起きず開いたまま。
 * @param {Object} params - 引数
 * @param {string|null} params.openMenuId - 今開いているメニューのid（閉じていれば`null`）
 * @param {boolean} params.enabled - 押された項目が押せるか
 * @returns {{ run: boolean, openMenuId: string|null }} 項目を働かせるか・次の開いているメニューのid
 */
export function resolveItemPress({ openMenuId, enabled }) {
    if (openMenuId === null || openMenuId === undefined) return { run: false, openMenuId: null };
    if (enabled === true) return { run: true, openMenuId: null };
    return { run: false, openMenuId };
}

/**
 * メニューを開いている間に、対応表に一致したキーの扱いを求める。
 * `Esc`（`cancel`のエントリ）ならメニューを閉じ、ほかのキーは働かせない。
 * @param {Object} params - 引数
 * @param {boolean} params.isCancel - 一致したエントリが`cancel`（`Esc`）か
 * @returns {string} `MENU_KEY_ACTION.CLOSE`または`MENU_KEY_ACTION.BLOCK`
 */
export function resolveMenuOpenKey({ isCancel }) {
    return isCancel ? MENU_KEY_ACTION.CLOSE : MENU_KEY_ACTION.BLOCK;
}
