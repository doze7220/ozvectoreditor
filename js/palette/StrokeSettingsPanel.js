/**
 * 責務：オプションバーの「線の設定」のボタン・小パネル・覆いの開閉と、小パネルの選択の欄のボタンの表示（押し込み・押せない）・押下のコールバックへの通知、開いている間の`Esc`を担う。
 * DOM操作専任でimportを持たない。図形・`VectorModel`・`ShapeStyleEditor`・押せる/押し込みの判定は知らない。
 */

/**
 * 選択の欄1つの表示内容。`value`は押し込む選択肢の`data-value`（`null`はどれも押し込まない）、`disabled`は欄の選択肢を押せないか。
 * @typedef {Object} StrokeSettingsOptionView
 * @property {string|null} value 押し込む選択肢の値（`null`＝どれも押し込まない）
 * @property {boolean} disabled 押せないか
 */

/**
 * 選択の欄ごとの表示（欄の名前→表示内容）。各欄の形（`StrokeSettingsOptionView`）が`edit/StylePanelRules.js`の`StrokeOptionView`と同じ内容の二重定義（欄の中身の形を変えるときは両方をそろえる）。欄の名前の一覧は持たない汎用の型。
 * @typedef {Object<string, StrokeSettingsOptionView>} StrokeSettingsView
 */

/**
 * 利用者の操作を受け取るコールバック群。
 * @typedef {Object} StrokeSettingsPanelActions
 * @property {Object<string, (value: string) => *>} onOptionSelect 欄の名前ごとの関数。選択肢の`click`で`data-value`を渡して呼ばれる
 */

/** 小パネルを開いている間にホスト要素へ付ける名前（上端の2行の重なりを上げるためCSSが使う）。 */
const OPEN_CLASS = 'is-stroke-settings-open';

/**
 * 「線の設定」の小パネルのUI部品。importを持たず、`VectorModel`・図形・`ShapeStyleEditor`を参照しない。
 * 受け取るのは`render(options)`の表示内容とコンストラクタのコールバックのみ。選択の欄を足す手順は`index.html`の小パネルの欄の直前のHTMLコメントにある（欄を足しても本ファイルは変えない）。
 *
 * ■ 構成
 *   - `hostElement`（`header#toolbar`）の中の`#option-stroke-settings`（開閉のボタン）・`#stroke-settings-panel`（小パネル）・`#stroke-settings-backdrop`（覆い）を`querySelector`で解決する。
 *   - 小パネルの中の`[data-stroke-option="<名前>"]`の要素1つが選択の欄1つで、その中の`button[data-value]`が選択肢。位置はCSSが決める（本部品は位置を持たない）。
 *
 * ■ 開閉の状態
 *   - 開いているか否かは本部品が持つ（小パネルの`hidden`と一致させる）。開くと小パネルと覆いの`hidden`を外し、`hostElement`へ`is-stroke-settings-open`を付け、ボタンの`aria-expanded`を`"true"`にする。閉じるとその逆。
 *   - 閉じるとき、小パネルの中にフォーカスがあれば`blur()`する（隠れた要素にフォーカスが残ってキーが効かなくなるのを防ぐ）。
 *   - 選択肢を押しても閉じない。`setVisible(false)`（スタイルのまとまりが隠れるとき）は閉じる。出す・隠す自体の判定は持たない。
 *
 * ■ 押下と覆い
 *   - 「線の設定」のボタンの`click`で開く／閉じる。開いている間は覆い（画面全体・透明）が出て、覆いの`mousedown`で`preventDefault()`して閉じる（押下はキャンバスへ届かない）。
 *     開いている間はボタンも覆いの下になるので、もう一度押すと覆いの押下として閉じる。
 *
 * ■ Esc
 *   - `document`のcaptureの`keydown`で受ける。開いていなければ何もしない。開いていて`event.key === 'Escape'`かつ`!event.isComposing`のとき、`preventDefault()`・`stopPropagation()`して閉じる。
 *     captureで先に受けて止めるので`KeyboardShortcuts`の`cancel`へ届かず、選択の解除・作成途中の取りやめは起きない。テキストの欄にフォーカスがあっても閉じる。ほかのキーは触らない。
 *
 * ■ キーの扱い（フォーカス中の`Space`の扱いは`core/FocusKeyYieldRules.js`の判定に従う）
 *   - 選択肢のボタンは`aria-pressed`を持つので、フォーカス中の`Space`はボタンの押下（Spaceのパンにならない）、ショートカットは働く（オプションバーのON/OFFのボタンと同じ）。
 *   - 「線の設定」のボタンは`aria-pressed`を持たない普通のボタン（開閉は`aria-expanded`で表す）で、`Enter`＝開閉・`Space`＝Spaceのパン（色の欄と同じ）。
 */
export class StrokeSettingsPanel {
    /** @type {HTMLElement|null} ホスト要素（`header#toolbar`） */
    #hostElement = null;
    /** @type {HTMLButtonElement|null} 「線の設定」のボタン */
    #button = null;
    /** @type {HTMLElement|null} 小パネル */
    #panel = null;
    /** @type {HTMLElement|null} 覆い */
    #backdrop = null;
    /** @type {Array<{name: string, buttons: HTMLButtonElement[]}>} 選択の欄（名前と選択肢のボタン） */
    #sections = [];
    /** @type {boolean} 要素がそろい、配線済みか */
    #wired = false;
    /** @type {boolean} 小パネルを開いているか */
    #open = false;
    /** @type {StrokeSettingsPanelActions} */
    #actions;

    /**
     * 要素を解決してイベントを配線する。要素が欠ける・欄が0個・欄の名前の関数が無いときは`console.warn`して配線しない（公開メソッドは何もしない。`isOpen()`・`close()`は`false`）。
     * @param {HTMLElement} hostElement ツールバー（`header#toolbar`）
     * @param {StrokeSettingsPanelActions} actions 利用者の操作を受け取るコールバック群
     * @throws {Error} `actions.onOptionSelect`がオブジェクトでないとき
     */
    constructor(hostElement, actions) {
        if (!actions || !actions.onOptionSelect || typeof actions.onOptionSelect !== 'object') {
            throw new Error('StrokeSettingsPanel: actions.onOptionSelectはオブジェクトである必要があります。');
        }
        this.#actions = actions;

        const find = (selector) => (hostElement ? hostElement.querySelector(selector) : null);
        this.#button = find('#option-stroke-settings');
        this.#panel = find('#stroke-settings-panel');
        this.#backdrop = find('#stroke-settings-backdrop');
        if (!this.#button || !this.#panel || !this.#backdrop) {
            console.warn('StrokeSettingsPanel: 線の設定の要素が見つかりません。配線しません。');
            return;
        }

        const sections = [];
        for (const sectionElement of this.#panel.querySelectorAll('[data-stroke-option]')) {
            const name = sectionElement.getAttribute('data-stroke-option');
            sections.push({ name, buttons: Array.from(sectionElement.querySelectorAll('button[data-value]')) });
        }
        if (sections.length === 0) {
            console.warn('StrokeSettingsPanel: 選択の欄が見つかりません。配線しません。');
            return;
        }
        const missing = sections.find((section) => typeof actions.onOptionSelect[section.name] !== 'function');
        if (missing) {
            console.warn(`StrokeSettingsPanel: 選択の欄「${missing.name}」の関数がありません。配線しません。`);
            return;
        }

        this.#hostElement = hostElement;
        this.#sections = sections;
        this.#wire();
        this.#wired = true;
    }

    /**
     * 選択の欄のボタンの表示を当てる。配線されていなければ何もしない。欄ごとに`options?.[名前]`を当てる（無ければその欄のボタンは押せない・押し込みなし）。
     * @param {StrokeSettingsView} options 欄の名前→表示内容
     * @returns {void}
     */
    render(options) {
        if (!this.#wired) return;
        for (const section of this.#sections) {
            const view = options?.[section.name];
            const value = view ? view.value : null;
            const disabled = view ? view.disabled === true : true;
            for (const button of section.buttons) {
                button.setAttribute('aria-pressed', value !== null && button.getAttribute('data-value') === value ? 'true' : 'false');
                button.disabled = disabled;
            }
        }
    }

    /**
     * 小パネルを開いているか。
     * @returns {boolean}
     */
    isOpen() {
        return this.#wired && this.#open;
    }

    /**
     * 小パネルを閉じる。小パネルの中にフォーカスがあれば先に`blur()`する。
     * @returns {boolean} 開いていたか（配線されていない・閉じていたときは`false`）
     */
    close() {
        if (!this.#wired || !this.#open) return false;
        const active = document.activeElement;
        if (active && this.#panel.contains(active)) {
            active.blur();
        }
        this.#open = false;
        this.#panel.hidden = true;
        this.#backdrop.hidden = true;
        this.#hostElement.classList.remove(OPEN_CLASS);
        this.#button.setAttribute('aria-expanded', 'false');
        return true;
    }

    /**
     * スタイルのまとまりの出す・隠すに合わせる。隠すとき（`true`以外）は閉じる。出すときは何もしない（出す・隠すの判定は持たない）。
     * @param {boolean} visible 出すなら`true`
     * @returns {void}
     */
    setVisible(visible) {
        if (visible !== true) {
            this.close();
        }
    }

    /**
     * 小パネルを開く（`close()`の逆）。
     * @returns {void}
     */
    #openPanel() {
        if (this.#open) return;
        this.#open = true;
        this.#panel.hidden = false;
        this.#backdrop.hidden = false;
        this.#hostElement.classList.add(OPEN_CLASS);
        this.#button.setAttribute('aria-expanded', 'true');
    }

    /**
     * 各要素のイベントを購読する。
     * @returns {void}
     */
    #wire() {
        this.#button.addEventListener('click', () => {
            if (this.#open) {
                this.close();
            } else {
                this.#openPanel();
            }
        });
        for (const section of this.#sections) {
            for (const button of section.buttons) {
                button.addEventListener('click', () => {
                    this.#actions.onOptionSelect[section.name](button.getAttribute('data-value'));
                });
            }
        }
        this.#backdrop.addEventListener('mousedown', (event) => {
            event.preventDefault();
            this.close();
        });
        document.addEventListener('keydown', (event) => {
            if (!this.#open) return;
            if (event.key !== 'Escape' || event.isComposing) return;
            event.preventDefault();
            event.stopPropagation();
            this.close();
        }, true);
    }
}
