/**
 * 責務：キャラクターエディタの右のパネル「キャンバス」（`#character-canvas-panel`。開いているプロジェクトのフォルダとキャンバスの木・開閉・行の押下の通知・動かす行の表示・開けなかった知らせ）のDOM操作を担う自己完結UI部品。
 * 開閉・行の押下（引いて置く）は注入されたコールバックへ委譲し、木の内容・開閉の状態・置く手順は知らない（import なし）。
 */

/**
 * 知らせ（`notice`）の種類ごとの、パネル内の表示（`#character-canvas-notice`）の文言を作る関数の対応表。
 * 対応表はこのファイルにのみ持つ（`CharacterCanvasLink`は種類と名前のみを返し、文言を知らない）。
 * @type {Readonly<Record<string, (notice: CharacterCanvasNotice) => string>>}
 */
const NOTICE_MESSAGES = Object.freeze({
    canvasOpenFailed: (notice) => `キャンバス「${notice.name}」を開けませんでした。`
});

/** 読み込み中に一覧の代わりに表示する文言。 */
const LOADING_TEXT = '読み込み中…';

/**
 * パネルの知らせ。形の持ち主は`js/character/edit/CharacterCanvasLink.js`の`getPaletteState`の戻り値の`notice`（`edit/`を import しないため、読む項目だけを書く）。
 * @typedef {Object} CharacterCanvasNotice
 * @property {string} kind 知らせの種類（`'canvasOpenFailed'`）
 * @property {string} name 文言に入れる名前（キャンバスの名前）
 */

/**
 * 一覧の1行。形の持ち主は`js/common/edit/CanvasTreeRules.js`の`CanvasTreeRow`（`canvasLibrary.getState().rows`の要素）。`palette/`は何も import しないため、読む項目だけを書く。
 * @typedef {Object} CharacterCanvasRow
 * @property {string} id 行の識別子（フォルダまたはキャンバス）
 * @property {string} kind `'folder'`か`'canvas'`
 * @property {string} name 名前
 * @property {number} depth 深さ（開いているプロジェクトの直下が0）
 * @property {boolean} collapsed フォルダが閉じているか
 * @property {boolean} isEmpty フォルダの中身が空か
 */

/**
 * 「キャンバス」のパネルの表示に必要な状態（`CharacterCanvasLink.getPaletteState()`の戻り値）。
 * @typedef {Object} CharacterCanvasPaletteState
 * @property {boolean} loading キャンバスの一覧が読み込み中か
 * @property {Array<CharacterCanvasRow>} rows 一覧の行（入れ子・名前順。閉じたフォルダの中の行は含まれない）
 * @property {CharacterCanvasNotice|null} notice 知らせ（無ければ`null`）
 */

/**
 * 「キャンバス」のパネルの操作コールバック群（`CharacterEditorSetup`から注入される）。
 * @typedef {Object} CharacterCanvasPaletteActions
 * @property {(id: string) => *} onToggle フォルダの三角・名前が押されたとき、そのフォルダを開閉する（`CharacterEditorSetup`が`CanvasLibrary.toggleNodeCollapsed`へ渡す。ベクターエディタの一覧と開閉の状態は共通）
 * @property {(id: string, event: MouseEvent) => *} onRowPress 一覧の行の上で左ボタンが押されたとき、行の識別子と`mousedown`を渡す（引いて置く進行の始まり。`preventDefault()`はしない）
 * @property {() => boolean} consumeSuppressedClick 引いて置く進行の後に続く`click`を無視するかの照会（真なら一覧の`click`は何もしない。呼ぶと残りを消す）
 */

/**
 * 「キャンバス」のパネル（キャラクターエディタの右のパネルの列の2枚目）の自己完結UI部品。importを持たず、`CanvasLibrary`・`CharacterCanvasLink`を参照しない
 * （受け取るのは`render(state)`の状態とコールバックのみ）。見た目は`CanvasPalette`と同じCSSのクラスを使い、DOMの出し入れだけを持つ。
 *
 * ■ 一覧（`#character-canvas-list`）
 *   - 行は`.canvas-row`（`data-node-id`・`data-node-kind`・`--canvas-row-depth`を持つ）。フォルダ＝［三角（`.canvas-row-toggle`。`▸`/`▾`・`.is-empty`・`.is-collapsed`）］［絵（`.item-row-folder-icon`）］［名前のボタン（`button.tool-btn.canvas-row-open`）］、
 *     キャンバス＝［名前のボタン］。📤・🗑・名前の欄は無い。名前は`textContent`と`title`だけで書き、`innerHTML`は使わない。
 *   - フォルダの三角と名前のボタンは`data-action="toggle"`で、押すと`onToggle(id)`。キャンバスの名前のボタンは`data-action`を持たず、押しても何も起きない（押下は引いて置くための物）。
 *   - 一覧の`mousedown`（左ボタン・行の上）で`onRowPress(id, event)`を呼ぶ（`preventDefault()`はしない）。`click`は最初に`consumeSuppressedClick()`を聞き、真なら何もしない。
 *   - `setDraggedRow(id)`：その行に`.dragging`（薄く見せる。CSSは`CanvasPalette`の行のドラッグと共通）を付け、`null`で外す。一覧の作り直しの後も、動かしている行（`#draggedId`）に付け直す。
 *   - 読み込み中（`loading`）は一覧の代わりに「読み込み中…」（`.canvas-list-loading`）。
 *
 * ■ 知らせ（`#character-canvas-notice`）
 *   - `notice`の種類に応じた文言（`NOTICE_MESSAGES`）を`textContent`で書き、`null`（または未知の種類）なら`hidden`にする。
 */
export class CharacterCanvasPalette {
    /**
     * @type {HTMLElement|null} 一覧の表示先（`#character-canvas-list`）。見つからなければnull。
     * @private
     */
    #listElement = null;

    /**
     * @type {HTMLElement|null} 知らせの表示先（`#character-canvas-notice`）。見つからなければnull。
     * @private
     */
    #noticeElement = null;

    /**
     * @type {CharacterCanvasPaletteActions} 操作コールバック群。
     * @private
     */
    #actions;

    /**
     * @type {boolean} 必要な要素がすべて見つかり配線したか（falseなら`render`・`setDraggedRow`は何もしない）。
     * @private
     */
    #isWired = false;

    /**
     * @type {string|null} 薄く見せている行の識別子（無ければ`null`。一覧の作り直しの後に付け直す）。
     * @private
     */
    #draggedId = null;

    /**
     * ルート要素内の`#character-canvas-list`・`#character-canvas-notice`を解決し、一覧の`click`・`mousedown`を配線する。
     * コールバックが関数でなければ`Error`を投げる。要素が1つでも欠ける場合は`console.warn`で報告し、配線しない。
     * @param {HTMLElement|null} rootElement 「キャンバス」のパネルのルート要素（`#character-canvas-panel`）
     * @param {CharacterCanvasPaletteActions} actions 操作コールバック群
     * @throws {Error} `onToggle`・`onRowPress`・`consumeSuppressedClick`のいずれかが関数でない場合
     */
    constructor(rootElement, actions) {
        const { onToggle, onRowPress, consumeSuppressedClick } = actions || {};
        const callbacks = { onToggle, onRowPress, consumeSuppressedClick };
        if (Object.values(callbacks).some((callback) => typeof callback !== 'function')) {
            throw new Error('CharacterCanvasPalette: onToggle / onRowPress / consumeSuppressedClick には関数を指定してください。');
        }
        this.#actions = callbacks;

        if (rootElement) {
            this.#listElement = rootElement.querySelector('#character-canvas-list');
            this.#noticeElement = rootElement.querySelector('#character-canvas-notice');
        }
        if (!this.#listElement || !this.#noticeElement) {
            console.warn('CharacterCanvasPalette: 「キャンバス」のパネルの要素（#character-canvas-list / #character-canvas-notice）が見つかりません。配線しません。');
            return;
        }

        this.#listElement.addEventListener('mousedown', (event) => this.#handleListMouseDown(event));
        this.#listElement.addEventListener('click', (event) => this.#handleListClick(event));
        this.#isWired = true;
    }

    /**
     * 状態から一覧（行・読み込み中）と知らせを作り直す。配線していない場合は何もしない。
     * @param {CharacterCanvasPaletteState} state 表示に必要な状態（`CharacterCanvasLink.getPaletteState()`の戻り値）
     * @returns {void}
     */
    render(state) {
        if (!this.#isWired || !state) {
            return;
        }
        const fragment = document.createDocumentFragment();
        if (state.loading) {
            const loadingElement = document.createElement('div');
            loadingElement.className = 'canvas-list-loading';
            loadingElement.textContent = LOADING_TEXT;
            fragment.appendChild(loadingElement);
        } else {
            for (const row of Array.isArray(state.rows) ? state.rows : []) {
                fragment.appendChild(CharacterCanvasPalette.#createRow(row));
            }
        }
        this.#listElement.replaceChildren(fragment);
        this.#applyDraggedRow();

        const notice = state.notice;
        const message = notice != null && Object.hasOwn(NOTICE_MESSAGES, notice.kind) ? NOTICE_MESSAGES[notice.kind](notice) : null;
        this.#noticeElement.textContent = message ?? '';
        this.#noticeElement.hidden = message === null;
    }

    /**
     * 引いている行を薄く見せる（`.dragging`）。`null`で戻す。配線していない場合は何もしない。
     * @param {string|null} id 引いている行の識別子（無ければ`null`）
     * @returns {void}
     */
    setDraggedRow(id) {
        if (!this.#isWired) {
            return;
        }
        this.#draggedId = typeof id === 'string' && id !== '' ? id : null;
        this.#applyDraggedRow();
    }

    /**
     * 今の一覧の行へ、`.dragging`を`#draggedId`の行だけに付け直す。
     * @private
     */
    #applyDraggedRow() {
        for (const element of this.#listElement.querySelectorAll('.canvas-row')) {
            element.classList.toggle('dragging', this.#draggedId !== null && element.dataset.nodeId === this.#draggedId);
        }
    }

    /**
     * 一覧の1行を作る（フォルダ＝三角・絵・名前、キャンバス＝名前）。名前は`textContent`と`title`で設定する。
     * @param {CharacterCanvasRow} row 一覧の1行
     * @returns {HTMLElement} 行の要素（`.canvas-row`）
     * @private
     */
    static #createRow(row) {
        const element = document.createElement('div');
        element.className = 'canvas-row';
        element.dataset.nodeId = row.id;
        element.dataset.nodeKind = row.kind;
        element.style.setProperty('--canvas-row-depth', String(row.depth));
        const isFolder = row.kind === 'folder';
        if (isFolder) {
            const toggleButton = CharacterCanvasPalette.#createButtonElement(
                'canvas-row-toggle', 'toggle', row.collapsed ? '▸' : '▾', row.collapsed ? '開く' : '閉じる'
            );
            toggleButton.classList.toggle('is-empty', Boolean(row.isEmpty));
            toggleButton.classList.toggle('is-collapsed', Boolean(row.collapsed));
            const icon = document.createElement('span');
            icon.className = 'item-row-folder-icon';
            element.append(toggleButton, icon);
        }
        element.appendChild(CharacterCanvasPalette.#createButtonElement('tool-btn canvas-row-open', isFolder ? 'toggle' : null, row.name, row.name));
        return element;
    }

    /**
     * 一覧の行に置くボタンを作る。
     * @param {string} className 付けるクラス（空白区切り）
     * @param {'toggle'|null} action `data-action`に設定する操作の種類（`null`なら付けない）
     * @param {string} text ボタンの表示文字列（`textContent`で設定）
     * @param {string} title ボタンの`title`
     * @returns {HTMLButtonElement}
     * @private
     */
    static #createButtonElement(className, action, text, title) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = className;
        if (action !== null) {
            button.dataset.action = action;
        }
        button.textContent = text;
        button.title = title;
        return button;
    }

    /**
     * 一覧の`mousedown`のイベント委譲。左ボタンで行（`[data-node-id]`）の上なら`onRowPress(id, event)`を呼ぶ（`preventDefault()`しない）。
     * @param {MouseEvent} event 一覧で発生したmousedownイベント
     * @private
     */
    #handleListMouseDown(event) {
        if (event.button !== 0) {
            return;
        }
        const target = event.target instanceof Element ? event.target : null;
        const row = target ? target.closest('[data-node-id]') : null;
        const id = row ? row.dataset.nodeId : undefined;
        if (typeof id !== 'string' || id === '' || !this.#listElement.contains(row)) {
            return;
        }
        this.#actions.onRowPress(id, event);
    }

    /**
     * 一覧のクリックのイベント委譲。最初に`consumeSuppressedClick()`を聞き、真なら何もしない。
     * `data-action="toggle"`のボタン（フォルダの三角・名前）なら、押されたボタンのフォーカスを外して`onToggle(id)`を呼ぶ。
     * @param {MouseEvent} event 一覧で発生したclickイベント
     * @private
     */
    #handleListClick(event) {
        if (this.#actions.consumeSuppressedClick()) {
            return;
        }
        const target = event.target instanceof Element ? event.target : null;
        const button = target ? target.closest('button[data-action]') : null;
        if (!button || !this.#listElement.contains(button) || button.dataset.action !== 'toggle') {
            return;
        }
        const row = button.closest('[data-node-id]');
        const id = row ? row.dataset.nodeId : undefined;
        if (typeof id !== 'string' || id === '') {
            return;
        }
        button.blur();
        this.#actions.onToggle(id);
    }
}
