/**
 * 責務：モードの切り替えのボタンの文字・一覧・覆いのDOMの表示と開閉、項目の選択の通知、開いている間のキーの受け止めを担う自己完結UI部品。
 * 一覧の中身とキーの扱いの判定は持たない（中身は`render`で受け、判定は注入の`resolveKey`）。
 */

/** 今のモードの項目の✓の欄に出す文字。 */
const CHECK_MARK = '✓';

/** ボタンの文字の右に出す印。 */
const OPEN_MARK = '▾';

/**
 * 一覧の項目1件。`core/EditorModeRules`の`listEditorModeItems`の戻り値の要素と同じ形。
 * @typedef {Object} EditorModeMenuItem
 * @property {string} mode モードの値
 * @property {string} name 表示する名前
 * @property {boolean} isCurrent 今のモードか
 */

/**
 * モードの一覧のDOM部品。
 *
 * ■ 構成：`hostElement`（`header#toolbar`）の中の`#editor-mode-switch`（ボタン）・`#editor-mode-menu`（一覧）・`#editor-mode-backdrop`（覆い）。
 *   ボタンの`click`は本クラスでは購読しない（呼び出し側が`open`・`close`を呼ぶ）。
 *
 * ■ 操作
 * - 項目の`click`は`blur()`のうえ`onSelect(mode)`へ通知する（閉じるのは呼び出し側）。
 * - 覆いの`mousedown`は`preventDefault()`して閉じる。
 * - 開いている間の`keydown`は`document`のcaptureで受け、`resolveKey(event)`の結果で扱う：`'ignore'`は何もしない／`'pass'`は`stopPropagation()`だけ／
 *   `'close'`は閉じて`preventDefault()`・`stopPropagation()`／ほかは`preventDefault()`・`stopPropagation()`。
 *
 * ■ 要素が欠けたとき：`console.warn`して配線しない（`render`・`open`・`close`は何もせず、`isOpen()`は`false`）。
 */
export class EditorModeMenu {
    /** @type {HTMLElement|null} */
    #host = null;
    /** @type {HTMLElement|null} */
    #button = null;
    /** @type {HTMLElement|null} */
    #menu = null;
    /** @type {HTMLElement|null} */
    #backdrop = null;
    /** @type {(mode: string) => void} */
    #onSelect;
    /** @type {(event: KeyboardEvent) => string} */
    #resolveKey;

    /**
     * @param {HTMLElement|null} hostElement `header#toolbar`
     * @param {Object} options
     * @param {(mode: string) => void} options.onSelect 項目が押されたとき
     * @param {(event: KeyboardEvent) => string} options.resolveKey 開いている間の`keydown`の扱いの判定（`'ignore'`・`'pass'`・`'close'`・`'block'`）
     * @throws {Error} `onSelect`・`resolveKey`が関数でないとき
     */
    constructor(hostElement, { onSelect, resolveKey } = {}) {
        if (typeof onSelect !== 'function' || typeof resolveKey !== 'function') {
            throw new Error('EditorModeMenu: onSelect・resolveKey は関数である必要があります');
        }
        this.#onSelect = onSelect;
        this.#resolveKey = resolveKey;
        const button = hostElement?.querySelector('#editor-mode-switch') ?? null;
        const menu = hostElement?.querySelector('#editor-mode-menu') ?? null;
        const backdrop = hostElement?.querySelector('#editor-mode-backdrop') ?? null;
        if (!button || !menu || !backdrop) {
            console.warn('EditorModeMenu: #editor-mode-switch / #editor-mode-menu / #editor-mode-backdrop が見つかりません');
            return;
        }
        this.#host = hostElement;
        this.#button = button;
        this.#menu = menu;
        this.#backdrop = backdrop;

        backdrop.addEventListener('mousedown', (event) => {
            event.preventDefault();
            this.close();
        });
        document.addEventListener('keydown', (event) => this.#handleKeyDown(event), true);
    }

    /**
     * ボタンの文字と一覧の項目を描き直す（開閉は変えない）。文字は`textContent`だけで入れる。
     * @param {Object} state
     * @param {string} state.label ボタンの文字
     * @param {EditorModeMenuItem[]} state.items 一覧の項目（この順に並べる）
     * @returns {void}
     */
    render({ label, items }) {
        if (!this.#menu) return;
        const mark = this.#createSpan('', OPEN_MARK);
        mark.setAttribute('aria-hidden', 'true');
        this.#button.replaceChildren(this.#createSpan('', label), mark);
        this.#menu.replaceChildren(...items.map((item) => this.#createItem(item)));
    }

    /**
     * 一覧と覆いを出す。
     * @returns {void}
     */
    open() {
        this.#setOpen(true);
    }

    /**
     * 一覧と覆いを隠す。
     * @returns {void}
     */
    close() {
        this.#setOpen(false);
    }

    /**
     * 一覧が開いているか。
     * @returns {boolean}
     */
    isOpen() {
        return this.#menu !== null && !this.#menu.hidden;
    }

    /**
     * 開閉を画面へ出す（一覧・覆い・`hostElement`の`is-mode-menu-open`・ボタンの`aria-expanded`）。
     * @param {boolean} isOpen 開くなら`true`
     * @returns {void}
     */
    #setOpen(isOpen) {
        if (!this.#menu) return;
        this.#menu.hidden = !isOpen;
        this.#backdrop.hidden = !isOpen;
        this.#host.classList.toggle('is-mode-menu-open', isOpen);
        this.#button.setAttribute('aria-expanded', String(isOpen));
    }

    /**
     * 項目のボタン（✓の欄と名前）を作る。
     * @param {EditorModeMenuItem} item 項目
     * @returns {HTMLButtonElement}
     */
    #createItem({ mode, name, isCurrent }) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'menu-item';
        button.replaceChildren(
            this.#createSpan('menu-item-check', isCurrent ? CHECK_MARK : ''),
            this.#createSpan('menu-item-label', name)
        );
        button.addEventListener('click', () => {
            button.blur();
            this.#onSelect(mode);
        });
        return button;
    }

    /**
     * 文字を持つ`span`を作る。
     * @param {string} className クラス名（無ければ空）
     * @param {string} text 文字
     * @returns {HTMLSpanElement}
     */
    #createSpan(className, text) {
        const span = document.createElement('span');
        span.className = className;
        span.textContent = text;
        return span;
    }

    /**
     * captureの`keydown`。扱いはクラスのJSDocのとおり。閉じている間は何もしない。
     * @param {KeyboardEvent} event
     * @returns {void}
     */
    #handleKeyDown(event) {
        if (!this.isOpen()) return;
        const action = this.#resolveKey(event);
        if (action === 'ignore') return;
        event.stopPropagation();
        if (action === 'pass') return;
        event.preventDefault();
        if (action === 'close') this.close();
    }
}
