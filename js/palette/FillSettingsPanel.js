/**
 * 責務：オプションバーの「塗りの設定」のボタン・小パネル・覆いの開閉と、塗りの種類のボタン・グラデーションの2つの色の欄の表示と押下の通知、開いている間の`Esc`を担う。
 * DOM操作専任でimportを持たない。図形・`VectorModel`・`ShapeStyleEditor`・押せる/押し込みの判定は知らない。
 */

/**
 * 色の欄に重ねる表示（覆いと斜線、`title`）の種類。`''`は重ねない。
 * @typedef {('mixed'|'unsupported'|'')} FillSettingsColorNote
 */

/**
 * 塗りの種類の欄の表示内容。`value`は押し込む種類（`null`はどれも押し込まない）、`disabled`は種類ごとに押せないか。
 * @typedef {Object} FillTypeOptionView
 * @property {('solid'|'linear'|'radial'|null)} value 押し込む種類（`null`＝どれも押し込まない）
 * @property {{solid: boolean, linear: boolean, radial: boolean}} disabled 種類ごとに押せないか
 */

/**
 * グラデーションの色の欄（始まり・終わり）1つの表示内容。
 * @typedef {Object} GradientColorView
 * @property {string} color 色の欄に入れる`#rrggbb`または`#rrggbbaa`
 * @property {FillSettingsColorNote} colorNote 色の欄に重ねる表示の種類
 * @property {boolean} disabled 欄を無効にするか
 */

/**
 * 塗りの設定の表示内容（`edit/StylePanelRules.js`の同名typedefのうち本部品が読む3キーだけの部分型の二重定義。形を変えるときはそろえる）。
 * 本部品が読むのは`type`・`startColor`・`endColor`だけ（`swatchGradient`・`opensPanel`は`OptionBarStyleGroup`が読む）。
 * @typedef {Object} FillSettingsView
 * @property {FillTypeOptionView} type 塗りの種類の欄
 * @property {GradientColorView} startColor 始まりの色の欄
 * @property {GradientColorView} endColor 終わりの色の欄
 */

/**
 * 利用者の操作を受け取るコールバック群。
 * @typedef {Object} FillSettingsPanelActions
 * @property {(type: string) => *} onTypeSelect 種類のボタンの`click`で`data-fill-type`（`'solid'`・`'linear'`・`'radial'`）を渡して呼ばれる
 * @property {(target: string, anchorElement: HTMLElement) => *} onColorOpen 色の欄の`click`で呼ばれる。`target`は`'gradientStart'`・`'gradientEnd'`、`anchorElement`は押した色の欄のボタン
 */

/** 小パネルを開いている間にホスト要素へ付ける名前（上端の2行の重なりを上げるためCSSが使う）。 */
const OPEN_CLASS = 'is-fill-settings-open';

/** 色の欄の定義（`target`→要素の`id`。始まり・終わりの2つ）。 */
const COLOR_FIELDS = [
    { target: 'gradientStart', viewKey: 'startColor', buttonId: 'fill-gradient-start', swatchId: 'fill-gradient-start-swatch', frameId: 'fill-gradient-start-frame' },
    { target: 'gradientEnd', viewKey: 'endColor', buttonId: 'fill-gradient-end', swatchId: 'fill-gradient-end-swatch', frameId: 'fill-gradient-end-frame' }
];

/** 色の欄の`title`の文言（`target`→`colorNote`→文字列。唯一の定義箇所）。 */
const COLOR_TITLE_TEXT = {
    gradientStart: {
        '': '始まりの色',
        mixed: '始まりの色（混在）',
        unsupported: '始まりの色（表示できない色）'
    },
    gradientEnd: {
        '': '終わりの色',
        mixed: '終わりの色（混在）',
        unsupported: '終わりの色（表示できない色）'
    }
};

/**
 * 「塗りの設定」の小パネルのUI部品。importを持たず、`VectorModel`・図形・`ShapeStyleEditor`を参照しない。
 * 受け取るのは`render(view)`の表示内容とコンストラクタのコールバックのみ。`StrokeSettingsPanel`と同じ形の開閉を持つ（中身・知らせの形が違うので共通にしない）。
 *
 * ■ 構成
 *   - `hostElement`（`header#toolbar`）の中の`#option-fill-settings`（開閉のボタン）・`#fill-settings-panel`（小パネル）・`#fill-settings-backdrop`（覆い）を`querySelector`で解決する。
 *   - 小パネルの中の`button[data-fill-type]`（3つ。種類のボタン）と、色の欄2つ（`#fill-gradient-start`／`-swatch`／`-frame`・`#fill-gradient-end`／`-swatch`／`-frame`。ボタン・見本・包む要素）。
 *     どれかが欠ければ`console.warn`して配線しない。位置はCSSが決める（本部品は位置を持たない）。
 *
 * ■ 開閉の状態
 *   - 開いているか否かは本部品が持つ（小パネルの`hidden`と一致させる）。開くと小パネルと覆いの`hidden`を外し、`hostElement`へ`is-fill-settings-open`を付け、ボタンの`aria-expanded`を`"true"`にする。閉じるとその逆。
 *   - 閉じるとき、小パネルの中にフォーカスがあれば`blur()`する（隠れた要素にフォーカスが残ってキーが効かなくなるのを防ぐ）。
 *   - 種類のボタン・色の欄を押しても閉じない。`setVisible(false)`（スタイルのまとまりが隠れるとき）は閉じる。出す・隠す自体の判定は持たない。
 *   - 公開メソッド：`open()`（オプションバーの塗りの色の欄から開くため。開いていれば何もしない）・`close()`（開いていたかを返す）・`setVisible(visible)`（`true`以外で閉じる）。
 *
 * ■ 押下と覆い
 *   - 「塗りの設定」のボタンの`click`で開く／閉じる。開いている間は覆い（画面全体・透明）が出て、覆いの`mousedown`で`preventDefault()`して閉じる（押下はキャンバスへ届かない）。
 *     開いている間はボタンも覆いの下になるので、もう一度押すと覆いの押下として閉じる。
 *
 * ■ Esc
 *   - `document`のcaptureの`keydown`で受ける。開いていない・`event.defaultPrevented`・`event.target`が`<dialog>`の中（`closest('dialog')`）・`event.isComposing`・`Escape`以外のときは何もしない。
 *     それ以外は`preventDefault()`・`stopPropagation()`して閉じる。captureで先に受けて止めるので`KeyboardShortcuts`の`cancel`へ届かず、選択の解除・作成途中の取りやめは起きない。
 *   - カラーピッカーが開いている間は閉じない理由：カラーピッカーの部品も`document`のcaptureで`Esc`を受ける。同じ`document`の購読どうしでは`stopPropagation()`が効かないため、
 *     見ないと1回の`Esc`でカラーピッカーと小パネルの両方が閉じる。そこでカラーピッカーの`Esc`（`<dialog>`の中・または先に`preventDefault()`済み）には反応せず、小パネルは開いたままにする（もう一度`Esc`で閉じる）。
 *
 * ■ キーの扱い（フォーカス中の`Space`の扱いは`core/FocusKeyYieldRules.js`の判定に従う）
 *   - 種類のボタンは`aria-pressed`を持つので、フォーカス中の`Space`はボタンの押下（Spaceのパンにならない）、ショートカットは働く（オプションバーのON/OFFのボタンと同じ）。
 *   - 「塗りの設定」のボタンと色の欄のボタンは`aria-pressed`を持たない普通のボタン（開閉は`aria-expanded`で表す）で、`Enter`＝押下・`Space`＝Spaceのパン（色の欄と同じ）。
 *
 * ■ 色の欄の表示（`render`）
 *   - 見本の`style.backgroundColor`・ボタンの`disabled`・包む要素の`data-color-note`・ボタンの`title`（文言の表は本ファイルの`COLOR_TITLE_TEXT`の1か所）を`view`から決める。覆いと斜線の見た目はCSSが`data-color-note`で決める。
 */
export class FillSettingsPanel {
    /** @type {HTMLElement|null} ホスト要素（`header#toolbar`） */
    #hostElement = null;
    /** @type {HTMLButtonElement|null} 「塗りの設定」のボタン */
    #button = null;
    /** @type {HTMLElement|null} 小パネル */
    #panel = null;
    /** @type {HTMLElement|null} 覆い */
    #backdrop = null;
    /** @type {HTMLButtonElement[]} 種類のボタン（`data-fill-type`を持つ） */
    #typeButtons = [];
    /** @type {Array<{target: string, viewKey: string, button: HTMLButtonElement, swatch: HTMLElement, frame: HTMLElement}>} 色の欄 */
    #colorFields = [];
    /** @type {boolean} 要素がそろい、配線済みか */
    #wired = false;
    /** @type {boolean} 小パネルを開いているか */
    #open = false;
    /** @type {FillSettingsPanelActions} */
    #actions;

    /**
     * 要素を解決してイベントを配線する。要素が欠けるときは`console.warn`して配線しない（公開メソッドは何もしない。`close()`は`false`）。
     * @param {HTMLElement} hostElement ツールバー（`header#toolbar`）
     * @param {FillSettingsPanelActions} actions 利用者の操作を受け取るコールバック群
     * @throws {Error} `actions.onTypeSelect`・`actions.onColorOpen`のどちらかが関数でないとき
     */
    constructor(hostElement, actions) {
        if (!actions || typeof actions.onTypeSelect !== 'function' || typeof actions.onColorOpen !== 'function') {
            throw new Error('FillSettingsPanel: actions.onTypeSelectとactions.onColorOpenは関数である必要があります。');
        }
        this.#actions = actions;

        const find = (selector) => (hostElement ? hostElement.querySelector(selector) : null);
        this.#button = find('#option-fill-settings');
        this.#panel = find('#fill-settings-panel');
        this.#backdrop = find('#fill-settings-backdrop');
        if (!this.#button || !this.#panel || !this.#backdrop) {
            console.warn('FillSettingsPanel: 塗りの設定の要素が見つかりません。配線しません。');
            return;
        }

        const typeButtons = Array.from(this.#panel.querySelectorAll('button[data-fill-type]'));
        if (typeButtons.length === 0) {
            console.warn('FillSettingsPanel: 塗りの種類のボタンが見つかりません。配線しません。');
            return;
        }

        const colorFields = [];
        for (const field of COLOR_FIELDS) {
            const button = find(`#${field.buttonId}`);
            const swatch = find(`#${field.swatchId}`);
            const frame = find(`#${field.frameId}`);
            if (!button || !swatch || !frame) {
                console.warn(`FillSettingsPanel: 色の欄「${field.target}」の要素が見つかりません。配線しません。`);
                return;
            }
            colorFields.push({ target: field.target, viewKey: field.viewKey, button, swatch, frame });
        }

        this.#hostElement = hostElement;
        this.#typeButtons = typeButtons;
        this.#colorFields = colorFields;
        this.#wire();
        this.#wired = true;
    }

    /**
     * 種類のボタンと色の欄の表示を当てる。配線されていなければ何もしない。
     * 種類のボタンは`aria-pressed`（`view.type.value`と`data-fill-type`が同じなら`"true"`）と`disabled`（`view.type.disabled[種類] === true`）、
     * 色の欄は見本の`backgroundColor`・ボタンの`disabled`・包む要素の`data-color-note`・ボタンの`title`を当てる。
     * @param {FillSettingsView} view 表示内容
     * @returns {void}
     */
    render(view) {
        if (!this.#wired) return;
        const typeView = view?.type;
        const value = typeView ? typeView.value : null;
        for (const button of this.#typeButtons) {
            const type = button.getAttribute('data-fill-type');
            button.setAttribute('aria-pressed', value !== null && value !== undefined && type === value ? 'true' : 'false');
            button.disabled = typeView?.disabled?.[type] === true;
        }
        for (const field of this.#colorFields) {
            const colorView = view?.[field.viewKey];
            const colorNote = colorView?.colorNote ?? '';
            if (colorView && typeof colorView.color === 'string') {
                field.swatch.style.backgroundColor = colorView.color;
            }
            field.button.disabled = colorView ? colorView.disabled === true : true;
            field.frame.setAttribute('data-color-note', colorNote);
            const titles = COLOR_TITLE_TEXT[field.target];
            field.button.title = titles[colorNote] ?? titles[''];
        }
    }

    /**
     * 小パネルを開く（塗りの色の欄の押下から呼ぶ）。開いていれば・配線されていなければ何もしない。
     * @returns {void}
     */
    open() {
        if (!this.#wired) return;
        this.#openPanel();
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
        for (const button of this.#typeButtons) {
            button.addEventListener('click', () => {
                this.#actions.onTypeSelect(button.getAttribute('data-fill-type'));
            });
        }
        for (const field of this.#colorFields) {
            field.button.addEventListener('click', () => {
                this.#actions.onColorOpen(field.target, field.button);
            });
        }
        this.#backdrop.addEventListener('mousedown', (event) => {
            event.preventDefault();
            this.close();
        });
        document.addEventListener('keydown', (event) => {
            if (!this.#open) return;
            if (event.defaultPrevented) return;
            if (event.key !== 'Escape' || event.isComposing) return;
            const target = event.target;
            if (target && typeof target.closest === 'function' && target.closest('dialog')) return;
            event.preventDefault();
            event.stopPropagation();
            this.close();
        }, true);
    }
}
