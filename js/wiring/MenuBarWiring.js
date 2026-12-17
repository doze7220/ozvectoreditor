/**
 * 責務：メニューバーの配線と開閉の状態（開いているメニュー）の保持を担う。
 * 開閉・項目の押せる/押せないの判定は`core/`の規則へ、DOMは`palette/MenuBar`へ、項目の処理は注入された関数へ委ねる。
 * ほかの`wiring/`はimportせず、そのインスタンスも受けない（`main.js`だけが使う）。
 */
import { MenuBar } from '../palette/MenuBar.js';
import {
    resolveMenuNamePress,
    resolveMenuNameHover,
    resolveOutsidePress,
    resolveItemPress
} from '../core/MenuBarRules.js';
import { MENU_DEFINITIONS, resolveMenuItemStates } from '../core/MenuItemRules.js';
import { ShapeOrderOperation } from '../edit/ShapeOrderRules.js';

/**
 * メニューの定義と項目の状態の照会の差し替え（キャラクターエディタのメニュー用。省くと今のベクターエディタの定義と照会）。
 * @typedef {Object} MenuItemSource
 * @property {ReadonlyArray<import('../palette/MenuBar.js').MenuBarMenu>} menus メニューの定義（`MENU_DEFINITIONS`と同じ形）
 * @property {() => Object<string, {enabled: boolean, checked: boolean}>} resolveItemStates 全項目の状態を求める関数（項目idごと）
 * @property {(callback: () => void) => void} onChange 項目の状態が変わりうる通知の購読（開いている間だけ描き直す）
 */

/**
 * `MenuBarWiring`のコンストラクタのオプション。
 * @typedef {Object} MenuBarWiringOptions
 * @property {HTMLElement} hostElement `header#toolbar`（中のメニューバー・覆いを`MenuBar`が解決する）
 * @property {string} [barSelector] メニューバーのセレクタ（省くと`#menu-bar`。`MenuBar`へ渡す）
 * @property {string} [backdropSelector] 覆いのセレクタ（省くと`#menu-backdrop`。`MenuBar`へ渡す）
 * @property {MenuItemSource} [itemSource] メニューの定義と項目の状態の照会の差し替え。あるときは、`model`から`hasUnderlay`までの照会と`canvasFileOperations`・`canToggleCompound`・`hasUnderlay`は要らない
 * @property {import('../core/VectorModel.js').VectorModel} model 作成途中の図形・見えている図形の照会（`getDraftShape()`・`getVisibleShapes()`）
 * @property {import('../core/HistoryManager.js').HistoryManager} historyManager 取り消し・やり直しの照会（`canUndo()`・`canRedo()`）
 * @property {import('../core/InputTracker.js').InputTracker} inputTracker 削除の照会（`canDeleteSelectionOrVertices()`）・今の操作モードの照会（`getMode()`）
 * @property {import('../edit/ClipboardController.js').ClipboardController} clipboardController `canCut()`・`canCopy()`・`isEmpty()`の照会
 * @property {import('../edit/PathJoiner.js').PathJoiner} pathJoiner `canJoin()`の照会
 * @property {import('../edit/PathSplitEditor.js').PathSplitEditor} pathSplitEditor `getAvailability()`の照会
 * @property {import('../edit/PathConvertEditor.js').PathConvertEditor} pathConvertEditor `canConvert()`の照会
 * @property {import('../edit/GroupEditor.js').GroupEditor} groupEditor `canGroupSelection()`・`canUngroupSelection()`の照会
 * @property {import('../edit/ShapeOrderEditor.js').ShapeOrderEditor} shapeOrderEditor `canApply(operation)`の照会
 * @property {import('../edit/TransformInputEditor.js').TransformInputEditor} transformInputEditor `getTransformView()`の照会（反転の押せる/押せない）
 * @property {import('../core/DisplayState.js').DisplayState} displayState `getState()`の照会（「表示」メニューの✓）
 * @property {import('../edit/CanvasFileOperations.js').CanvasFileOperations} canvasFileOperations `getState()`の照会と`onChange`の購読（`itemSource`が無いときだけ）
 * @property {() => boolean} isDragging ドラッグ中か（真の間はメニューを開かない）
 * @property {() => boolean} canToggleCompound 複合パスの切り替えを受理するかの照会（`itemSource`が無いときだけ）
 * @property {() => boolean} hasUnderlay 開いているキャンバスに下絵があるかの照会（「下絵を外す」の押せる/押せない。`itemSource`が無いときだけ）
 * @property {(action: string, arg?: *) => *} runShortcutAction キーと同じ注入の関数（`KeyboardShortcuts`へ渡すものと同じ）を名前で呼ぶ関数
 * @property {Object<string, () => *>} commands `command`を持つ項目の処理（`MENU_DEFINITIONS`の`command`の名前の関数）
 */

/**
 * メニューバーの配線。生成時に`MenuBar`を作って初期表示を描き、押下・ホバーを規則に通して開閉の状態へ反映する。
 *
 * ■ 2つのメニューバー
 * - ベクターエディタ用（`#menu-bar`。既定）とキャラクターエディタ用（`#character-menu-bar`。`barSelector`・`backdropSelector`・`itemSource`を渡す）で、同じクラスを2つ作る。
 *   開閉・外の押下・項目の押下の手順は共通で、違うのはメニューの定義と項目の状態の照会（`itemSource`）だけ。新しい値を省いたときの動きは変わらない。
 *
 * ■ 置き場所
 * - `wiring/DisplayWiring`・`wiring/SidePanelWiring`と同じく、購読（`canvasFileOperations.onChange`）・DOMの取得（UI部品`MenuBar`の生成）・規則の結果の受け渡しと開閉の状態の
 *   保持を持つため、`core/`の規則にも、importを持たない`palette/`にも置けない。`main.js`は判定を持たないので
 *   そこにも置かず、配線だけを持つ`wiring/`に置く。
 *
 * ■ 知らないこと
 * - 判定・計算（開閉は`core/MenuBarRules`、項目の定義・押せる/押せない・✓は`core/MenuItemRules`）・DOM
 *   （`palette/MenuBar`）・項目を押したときの処理の中身（注入の関数）・キーの対応表（`KeyboardShortcuts`）・
 *   図形・履歴の中身。
 *
 * ■ 状態
 * - 持つのは開いているメニューのid（閉じていれば`null`）だけ。保存しない。作業データ・`VectorModel`・
 *   `HistoryManager`・`DisplayState`・ブラウザの保存先に入れず、取り消し/やり直しの対象外。
 *
 * ■ 項目の状態
 * - 項目の押せる/押せない（結合の`PathJoiner.canJoin()`を含む）・✓は購読で同期しない。各部品の照会は、
 *   メニューを開くとき・項目を押したとき・開いている間の`canvasFileOperations.onChange`で集めて
 *   `resolveMenuItemStates`で求める（集めるだけで判定はしない）。
 *
 * ■ 公開
 * - `isOpen()`・`close()`のみ（`KeyboardShortcuts`のメニューを開いている間の扱いへ`main.js`が注入する）。
 */
export class MenuBarWiring {
    /** @type {MenuBarWiringOptions} 注入された照会・関数（コンストラクタで受けた値の控え） */
    #options;
    /** @type {MenuBar} メニューバーのDOM部品 */
    #menuBar;
    /** @type {ReadonlyArray<import('../palette/MenuBar.js').MenuBarMenu>} 使うメニューの定義（`itemSource`があればその`menus`、無ければ`MENU_DEFINITIONS`） */
    #menus;
    /** @type {string|null} 開いているメニューのid（閉じていれば`null`） */
    #openMenuId = null;

    /**
     * @param {MenuBarWiringOptions} options 注入する照会・関数
     * @throws {Error} `isDragging`・`runShortcutAction`が関数でないとき、`itemSource`が無くて`canToggleCompound`・`hasUnderlay`が関数でないとき、
     *   `itemSource`があって`menus`が配列でない・`resolveItemStates`・`onChange`が関数でないとき、または項目の`command`の名前に当たる関数が`commands`に無いとき
     */
    constructor(options) {
        const { isDragging, canToggleCompound, hasUnderlay, runShortcutAction, commands, itemSource } = options ?? {};
        if (typeof isDragging !== 'function' || typeof runShortcutAction !== 'function') {
            throw new Error('MenuBarWiring: isDragging / runShortcutAction は関数である必要があります');
        }
        if (itemSource === undefined) {
            if (typeof canToggleCompound !== 'function' || typeof hasUnderlay !== 'function') {
                throw new Error('MenuBarWiring: canToggleCompound / hasUnderlay は関数である必要があります');
            }
        } else if (!Array.isArray(itemSource?.menus)
            || typeof itemSource.resolveItemStates !== 'function'
            || typeof itemSource.onChange !== 'function') {
            throw new Error('MenuBarWiring: itemSource は menus（配列）・resolveItemStates・onChange（関数）を持つ必要があります');
        }
        this.#menus = itemSource?.menus ?? MENU_DEFINITIONS;
        for (const menu of this.#menus) {
            for (const entry of menu.entries) {
                if (entry.kind === 'item' && entry.command !== null && typeof commands?.[entry.command] !== 'function') {
                    throw new Error(`MenuBarWiring: commands.${entry.command} は関数である必要があります`);
                }
            }
        }
        this.#options = options;
        this.#menuBar = new MenuBar(options.hostElement, {
            menus: this.#menus,
            barSelector: options.barSelector,
            backdropSelector: options.backdropSelector,
            onMenuNamePress: (menuId) => this.#handleMenuNamePress(menuId),
            onMenuNameHover: (menuId) => this.#handleMenuNameHover(menuId),
            onItemPress: (itemId) => this.#handleItemPress(itemId),
            onOutsidePress: () => this.#handleOutsidePress()
        });
        this.#menuBar.render({ openMenuId: null, itemStates: null });
        // 読み込みの完了・ファイルの読み取りの終わりでファイルの項目が変わるため、開いている間だけ描き直す
        // （ほかの項目は開いている間に変わらない前提：Esc以外のキーと覆いで編集が止まるため）
        const handleChange = () => {
            if (this.#openMenuId !== null) {
                this.#render();
            }
        };
        if (itemSource === undefined) {
            options.canvasFileOperations.onChange(handleChange);
        } else {
            itemSource.onChange(handleChange);
        }
    }

    /**
     * メニューが開いているか。
     * @returns {boolean} 開いていれば`true`
     */
    isOpen() {
        return this.#openMenuId !== null;
    }

    /**
     * メニューを閉じる。閉じていれば何もしない。
     * @returns {void}
     */
    close() {
        if (this.#openMenuId === null) return;
        this.#setOpen(null);
    }

    /**
     * メニューの名前が押されたときの処理（開閉の規則の結果を反映する）。
     * @param {string} menuId 押されたメニューのid
     * @returns {void}
     */
    #handleMenuNamePress(menuId) {
        this.#setOpen(resolveMenuNamePress({
            openMenuId: this.#openMenuId,
            menuId,
            isDragging: this.#options.isDragging()
        }));
    }

    /**
     * メニューの名前にマウスが入ったときの処理（開いているときだけ切り替わる）。
     * @param {string} menuId カーソルが入ったメニューのid
     * @returns {void}
     */
    #handleMenuNameHover(menuId) {
        const next = resolveMenuNameHover({ openMenuId: this.#openMenuId, menuId });
        if (next !== this.#openMenuId) {
            this.#setOpen(next);
        }
    }

    /**
     * 外が押されたときの処理（閉じるだけ）。
     * @returns {void}
     */
    #handleOutsidePress() {
        this.#setOpen(resolveOutsidePress({ openMenuId: this.#openMenuId }));
    }

    /**
     * 項目が押されたときの処理。その時点の状態で押せるかを求め直し、押せるなら先に閉じてから項目を働かせる
     * （働いた先の確認の窓・ファイルの選択の窓がメニューの上に出ないため。ファイルの選択の窓は利用者の操作の中で開く必要があるため同期的に呼ぶ）。
     * 押せないときは何もせず開いたまま（状態の描き直しだけ）。
     * @param {string} itemId 押された項目のid
     * @returns {void}
     */
    #handleItemPress(itemId) {
        const states = this.#resolveStates();
        const { run, openMenuId } = resolveItemPress({
            openMenuId: this.#openMenuId,
            enabled: states[itemId]?.enabled === true
        });
        if (!run) {
            if (this.#openMenuId !== null) {
                this.#render();
            }
            return;
        }
        this.#setOpen(openMenuId);
        this.#runItem(itemId);
    }

    /**
     * 項目の定義に従って注入の関数を呼ぶ（`command`があれば`commands`の関数、無ければキーと同じ注入の関数）。戻り値は使わない。
     * @param {string} itemId 項目のid
     * @returns {void}
     */
    #runItem(itemId) {
        for (const menu of this.#menus) {
            for (const entry of menu.entries) {
                if (entry.kind !== 'item' || entry.id !== itemId) continue;
                if (entry.command !== null) {
                    this.#options.commands[entry.command]();
                } else {
                    this.#options.runShortcutAction(entry.keyAction, entry.keyArg);
                }
                return;
            }
        }
    }

    /**
     * 開いているメニューを切り替え、表示へ反映する（開いていれば項目の状態を求めて渡す）。
     * @param {string|null} menuId 次に開くメニューのid（閉じるなら`null`）
     * @returns {void}
     */
    #setOpen(menuId) {
        this.#openMenuId = menuId;
        this.#render();
    }

    /**
     * 今の開閉の状態を`MenuBar`へ描く。開いていれば項目の状態を求め直して渡し、閉じていれば項目の状態は渡さない。
     * @returns {void}
     */
    #render() {
        this.#menuBar.render({
            openMenuId: this.#openMenuId,
            itemStates: this.#openMenuId === null ? null : this.#resolveStates()
        });
    }

    /**
     * 全項目の状態を求める（`itemSource`があればその`resolveItemStates`、無ければ照会を集めて`resolveMenuItemStates`で求める）。
     * @returns {Object<string, {enabled: boolean, checked: boolean}>} 項目idごとの状態
     */
    #resolveStates() {
        return this.#options.itemSource === undefined
            ? resolveMenuItemStates(this.#collectFacts())
            : this.#options.itemSource.resolveItemStates();
    }

    /**
     * 項目の状態を求めるための照会の値を集める（集めるだけで判定はしない）。
     * @returns {import('../core/MenuItemRules.js').MenuItemFacts} 照会の値の組
     */
    #collectFacts() {
        const {
            model, historyManager, inputTracker, clipboardController, pathJoiner, pathSplitEditor,
            pathConvertEditor, groupEditor, shapeOrderEditor, transformInputEditor, displayState, canvasFileOperations, canToggleCompound, hasUnderlay
        } = this.#options;
        const fileState = canvasFileOperations.getState();
        const splitAvailability = pathSplitEditor.getAvailability();
        return {
            fileState: { loading: fileState.loading, busy: fileState.busy, canManage: fileState.canManage },
            visibleShapeCount: model.getVisibleShapes().length,
            canUndo: historyManager.canUndo(),
            hasDraftShape: model.getDraftShape() !== null,
            canRedo: historyManager.canRedo(),
            canCut: clipboardController.canCut(),
            canCopy: clipboardController.canCopy(),
            isClipboardEmpty: clipboardController.isEmpty(),
            mode: inputTracker.getMode(),
            canDelete: inputTracker.canDeleteSelectionOrVertices(),
            canTransform: !transformInputEditor.getTransformView().disabled,
            canJoin: pathJoiner.canJoin(),
            canSplit: splitAvailability.split,
            canDeleteSegments: splitAvailability.deleteSegments,
            canConvertToPath: pathConvertEditor.canConvert(),
            canGroup: groupEditor.canGroupSelection(),
            canUngroup: groupEditor.canUngroupSelection(),
            canToggleCompound: canToggleCompound(),
            canReorder: {
                bringToFront: shapeOrderEditor.canApply(ShapeOrderOperation.BRING_TO_FRONT),
                bringForward: shapeOrderEditor.canApply(ShapeOrderOperation.BRING_FORWARD),
                sendBackward: shapeOrderEditor.canApply(ShapeOrderOperation.SEND_BACKWARD),
                sendToBack: shapeOrderEditor.canApply(ShapeOrderOperation.SEND_TO_BACK)
            },
            hasUnderlay: hasUnderlay(),
            display: displayState.getState()
        };
    }
}
