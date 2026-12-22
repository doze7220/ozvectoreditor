/**
 * 責務：メニューバー（メニューの名前・プルダウン・項目・覆い）のDOMの生成と、開閉・項目の状態の表示、
 * 押下・ホバーのコールバックへの通知を担う自己完結UI部品。開閉の判断と項目の処理は注入されたコールバックへ委譲する。
 * メニューは生成時に1回だけ作り、上端の2行（メニューバーの行・オプションバーの行）の中身の入れ替えは持たない。
 */

/**
 * 項目の定義。`js/common/core/MenuItemRules.js`のtypedef`MenuItemDefinition`のうち、本クラスが読む値だけ。
 * @typedef {Object} MenuBarItem
 * @property {'item'} kind 項目であること
 * @property {string} id 項目のid
 * @property {string} label 表示する名前
 * @property {string|null} keyLabel 表示するキーの文字列（キーの無い項目は`null`）
 * @property {string|null} title 項目の`title`（付けない項目は`null`）
 */

/**
 * 区切りの定義。
 * @typedef {Object} MenuBarSeparator
 * @property {'separator'} kind 区切りであること
 */

/**
 * メニューの定義。`js/common/core/MenuItemRules.js`のtypedef`MenuDefinition`と同じ形であり、形を変える場合は両方を揃えること。
 * @typedef {Object} MenuBarMenu
 * @property {string} id メニューのid
 * @property {string} label メニューの名前
 * @property {ReadonlyArray<MenuBarItem|MenuBarSeparator>} entries 項目と区切りの並び
 */

/**
 * コンストラクタのオプション。
 * @typedef {Object} MenuBarOptions
 * @property {ReadonlyArray<MenuBarMenu>} menus メニューの定義（`MenuItemRules`の`MENU_DEFINITIONS`と同じ形）
 * @property {(menuId: string) => *} onMenuNamePress メニューの名前が押されたとき
 * @property {(menuId: string) => *} onMenuNameHover メニューの名前にマウスが入ったとき
 * @property {(itemId: string) => *} onItemPress 項目が押されたとき（押せない項目では呼ばれない）
 * @property {() => *} onOutsidePress メニューを開いている間に外（覆い・メニューバーの名前でもプルダウンでもない所）が押されたとき
 * @property {string} [barSelector] `hostElement`の中でメニューの置き場を探すセレクタ（省くと`#menu-bar`。キャラクターエディタは`#character-menu-bar`）
 * @property {string} [backdropSelector] `hostElement`の中で覆いを探すセレクタ（省くと`#menu-backdrop`。キャラクターエディタは`#character-menu-backdrop`）
 */

/**
 * `render`が受け取る表示の状態。
 * @typedef {Object} MenuBarRenderState
 * @property {string|null} openMenuId 開いているメニューのid（閉じていれば`null`）
 * @property {Record<string, {enabled: boolean, checked: boolean}>|null} itemStates 項目idごとの状態（描き直さないときは`null`）
 */

/** ✓の欄に出す文字。 */
const CHECK_MARK = '✓';

/**
 * メニューバーのDOM部品。
 *
 * ■ 構成
 * - `hostElement`（`header#toolbar`）の中の`#menu-bar`（`barSelector`で替えられる。キャラクターエディタは`#character-menu-bar`。同じ部品を2つ作る）へ、メニューごとに`div.menu`（名前の`button.menu-name`と
 *   プルダウンの`div.menu-dropdown`）を作る。項目は`button.menu-item`（✓の`span.menu-item-check`・名前の
 *   `span.menu-item-label`・キーの`span.menu-item-key`）、区切りは`div.menu-separator`。
 * - `#menu-backdrop`（覆い。`backdropSelector`で替えられる）は`hostElement`の中にあるものを使う。メニューの名前・項目に`aria-checked`は付けない。
 *   `aria-pressed`も付けない（付けると`FocusKeyYieldRules`の`isToggleButtonElement`が真になり、フォーカス中の
 *   `Space`がパンにならなくなるため）。
 *
 * ■ 操作
 * - 名前の`click`・`mouseenter`、項目の`click`は`blur()`のうえ（`click`のみ）対応するコールバックへ通知する。
 *   `blur()`するのは、押したボタンにフォーカスが残って`Tab`・`Space`を奪わないため。
 * - 覆いの`mousedown`は常に外の押下。`#menu-bar`の`mousedown`は、開いている間だけ（直近の`render`の
 *   `openMenuId`の控えで判断）、名前・プルダウンの外なら外の押下として扱う。どちらも`preventDefault()`する。
 * - 覆いはキャンバスより手前で`mousedown`を受けてメニューを閉じるだけなので、`Space`を押していてもパンは始まらない。
 *   右ボタンの`mousedown`でも閉じ（ボタンの種類は見ない）、そのあとにブラウザの右クリックのメニューが出ることがある。
 * - 覆いはホイールを購読せず、`Ctrl`+ホイールも抑止しない。覆いの上のホイールは何もせず（キャンバスに届かないので
 *   拡大縮小は起きない）、`Ctrl`+ホイールはブラウザの拡大縮小が働く。
 * - `Alt`でメニューを開くこと・矢印キーでの項目の移動・右クリックのメニューは持たない（キー・`contextmenu`を購読しない）。
 *
 * ■ 表示
 * - `render`で開いているメニューのプルダウン・名前の`active`・覆い・`hostElement`の`is-menu-open`・項目の
 *   `disabled`と✓を切り替える。開閉の状態は持たない（直近の表示に使った値の控えのみ）。
 * - ✓は`itemStates`の`checked`に従って描くだけで、どの項目に付くかは`core/MenuItemRules`が決める（複合パスの項目に✓は付かない）。
 * - 位置・寸法は`index.html`のCSSで決め、本クラスは書かない。プルダウンが画面の右端・下端からはみ出るときの折り返しは
 *   無い（メニューはメニューバーの左端に並び、項目の数が少ない前提）。
 *
 * ■ 知らないこと
 * - 開閉の規則は`core/MenuBarRules`、項目の定義・押せる/押せない・✓の判定は`core/MenuItemRules`、開いている
 *   メニューの状態の持ち主は`wiring/MenuBarWiring`。`VectorModel`・図形データ・選択状態・`InputTracker`・
 *   `HistoryManager`も知らない。
 */
export class MenuBar {
    /** @type {HTMLElement|null} ホスト要素（`header#toolbar`） */
    #hostElement;
    /** @type {HTMLElement|null} `#menu-bar`（メニューの名前とプルダウンの置き場） */
    #menuBarElement = null;
    /** @type {HTMLElement|null} `#menu-backdrop`（覆い） */
    #backdropElement = null;
    /** @type {Map<string, {nameButton: HTMLElement, dropdown: HTMLElement}>} メニューidごとの名前とプルダウン */
    #menuElements = new Map();
    /** @type {Map<string, {button: HTMLButtonElement, check: HTMLElement}>} 項目idごとのボタンと✓の欄 */
    #itemElements = new Map();
    /** @type {string|null} 直近の`render`で受けた`openMenuId`の控え（開閉の状態の持ち主は呼び出し側） */
    #renderedOpenMenuId = null;
    /** @type {MenuBarOptions} */
    #options;

    /**
     * @param {HTMLElement} hostElement `header#toolbar`。中の`#menu-bar`・`#menu-backdrop`を解決する
     * @param {MenuBarOptions} options メニューの定義とコールバック
     * @throws {Error} コールバックが関数でないとき
     */
    constructor(hostElement, options) {
        const {
            menus, onMenuNamePress, onMenuNameHover, onItemPress, onOutsidePress,
            barSelector = '#menu-bar', backdropSelector = '#menu-backdrop'
        } = options ?? {};
        if (typeof onMenuNamePress !== 'function'
            || typeof onMenuNameHover !== 'function'
            || typeof onItemPress !== 'function'
            || typeof onOutsidePress !== 'function') {
            throw new Error('MenuBar: onMenuNamePress / onMenuNameHover / onItemPress / onOutsidePress は関数である必要があります');
        }
        this.#hostElement = hostElement ?? null;
        this.#options = options;
        this.#menuBarElement = this.#hostElement?.querySelector(barSelector) ?? null;
        this.#backdropElement = this.#hostElement?.querySelector(backdropSelector) ?? null;
        if (!this.#menuBarElement || !this.#backdropElement) {
            console.warn(`MenuBar: ${barSelector} / ${backdropSelector} が見つからないためメニューバーを配線しません`);
            this.#menuBarElement = null;
            this.#backdropElement = null;
            return;
        }
        this.#buildMenus(Array.isArray(menus) ? menus : []);
        this.#bindOutsidePress();
    }

    /**
     * 表示を更新する。開いているメニューのプルダウンだけを出し、`itemStates`があれば項目の`disabled`と✓を書く。
     * 要素が見つからず配線していないときは何もしない。
     * @param {MenuBarRenderState} state 表示の状態
     * @returns {void}
     */
    render({ openMenuId, itemStates }) {
        if (!this.#menuBarElement || !this.#backdropElement) return;
        this.#renderedOpenMenuId = openMenuId ?? null;
        for (const [menuId, elements] of this.#menuElements) {
            const isOpen = menuId === this.#renderedOpenMenuId;
            elements.dropdown.hidden = !isOpen;
            elements.nameButton.classList.toggle('active', isOpen);
        }
        const isAnyOpen = this.#renderedOpenMenuId !== null;
        this.#backdropElement.hidden = !isAnyOpen;
        this.#hostElement.classList.toggle('is-menu-open', isAnyOpen);
        if (!itemStates) return;
        for (const [itemId, elements] of this.#itemElements) {
            const itemState = itemStates[itemId];
            if (!itemState) continue;
            elements.button.disabled = !itemState.enabled;
            elements.check.textContent = itemState.checked ? CHECK_MARK : '';
        }
    }

    /**
     * メニューの定義から`#menu-bar`の中のDOMを作り、名前・項目のイベントを登録する（`innerHTML`は使わない）。
     * @param {ReadonlyArray<MenuBarMenu>} menus メニューの定義
     * @returns {void}
     */
    #buildMenus(menus) {
        for (const menu of menus) {
            const menuElement = document.createElement('div');
            menuElement.className = 'menu';
            menuElement.dataset.menuId = menu.id;

            const nameButton = document.createElement('button');
            nameButton.type = 'button';
            nameButton.className = 'menu-name';
            nameButton.dataset.menuId = menu.id;
            nameButton.textContent = menu.label;
            nameButton.addEventListener('click', () => {
                nameButton.blur();
                this.#options.onMenuNamePress(menu.id);
            });
            nameButton.addEventListener('mouseenter', () => {
                this.#options.onMenuNameHover(menu.id);
            });

            const dropdown = document.createElement('div');
            dropdown.className = 'menu-dropdown';
            dropdown.hidden = true;
            for (const entry of menu.entries) {
                dropdown.appendChild(entry.kind === 'separator'
                    ? this.#createSeparator()
                    : this.#createItem(entry));
            }

            menuElement.appendChild(nameButton);
            menuElement.appendChild(dropdown);
            this.#menuBarElement.appendChild(menuElement);
            this.#menuElements.set(menu.id, { nameButton, dropdown });
        }
    }

    /**
     * 区切りの要素を作る。
     * @returns {HTMLElement} `div.menu-separator`
     */
    #createSeparator() {
        const separator = document.createElement('div');
        separator.className = 'menu-separator';
        return separator;
    }

    /**
     * 項目のボタンを作り、`click`を登録して`#itemElements`へ控える。
     * @param {MenuBarItem} item 項目の定義
     * @returns {HTMLButtonElement} `button.menu-item`
     */
    #createItem(item) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'menu-item';
        button.dataset.itemId = item.id;
        if (typeof item.title === 'string') button.title = item.title;

        const check = document.createElement('span');
        check.className = 'menu-item-check';
        const label = document.createElement('span');
        label.className = 'menu-item-label';
        label.textContent = item.label;
        const key = document.createElement('span');
        key.className = 'menu-item-key';
        key.textContent = item.keyLabel ?? '';
        button.appendChild(check);
        button.appendChild(label);
        button.appendChild(key);

        button.addEventListener('click', () => {
            button.blur();
            this.#options.onItemPress(item.id);
        });
        this.#itemElements.set(item.id, { button, check });
        return button;
    }

    /**
     * 外の押下（覆いの`mousedown`・開いている間の`#menu-bar`の余白の`mousedown`）を登録する。
     * @returns {void}
     */
    #bindOutsidePress() {
        this.#backdropElement.addEventListener('mousedown', (event) => {
            event.preventDefault();
            this.#options.onOutsidePress();
        });
        this.#menuBarElement.addEventListener('mousedown', (event) => {
            if (this.#renderedOpenMenuId === null) return;
            const target = event.target;
            if (target && typeof target.closest === 'function' && target.closest('.menu-name, .menu-dropdown')) return;
            event.preventDefault();
            this.#options.onOutsidePress();
        });
    }
}
