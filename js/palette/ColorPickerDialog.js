/**
 * 責務：カラーピッカーの小窓（#color-picker-dialog）の開閉・位置・四角と帯の押下と引きの割合の通知・欄の通知と書き戻し・表示、
 * 開いている間のキーを後ろ（documentのbubbleの購読）へ渡さないことを担う自己完結UI部品。色の計算・線/塗りは持たない。
 */

/**
 * コンストラクタのコールバック（7つとも関数であること）。
 * @typedef {Object} ColorPickerDialogCallbacks
 * @property {(x: number, y: number) => *} onSquarePointer 色の四角が押された／引かれたとき（要素に対する割合。切り詰めない）
 * @property {(y: number) => *} onHuePointer 色相の帯が押された／引かれたとき（要素に対する縦の割合。切り詰めない）
 * @property {(y: number) => *} onAlphaPointer アルファの帯が押された／引かれたとき（要素に対する縦の割合。切り詰めない）
 * @property {(text: string) => *} onHexInput 16進の欄が入力されたとき（欄の文字をそのまま）
 * @property {(text: string) => *} onOpacityInput 不透明度の欄が入力されたとき（欄の文字をそのまま）
 * @property {() => *} onSubmit ［OK］が押されたとき、または［キャンセル］以外にフォーカスがある状態でEnterが押されたとき
 * @property {() => *} onCancel ［キャンセル］が押されたとき、Escapeが押されたとき、ブラウザの閉じる要求（cancelイベント）のとき
 */

/**
 * `render`の引数。`edit/ColorRules`の`ColorPickerView`と同じ形の二重定義（palette/は何もimportしないため）。
 * 形を変えるときは`ColorRules`の`ColorPickerView`と両方を揃える。
 * @typedef {Object} ColorPickerDialogView
 * @property {number} squareX 色の四角のつまみの横の位置（0〜1）
 * @property {number} squareY 色の四角のつまみの縦の位置（0〜1）
 * @property {number} hueY 色相の帯のつまみの縦の位置（0〜1）
 * @property {number} alphaY アルファの帯のつまみの縦の位置（0〜1）
 * @property {string} hueColor 色の四角の地の色
 * @property {string} alphaStartColor アルファの帯の上端の色
 * @property {string} alphaEndColor アルファの帯の下端の色
 * @property {string} color 新しい色の見本の色
 * @property {string} originalColor 開いたときの色の見本の色
 * @property {string} hexText 16進の欄に出す文字
 * @property {string} opacityText 不透明度の欄に出す文字
 */

/**
 * カラーピッカーの小窓のDOM操作専任のUI部品。importを持たない。色の計算・割合の切り詰め・線/塗りを知らない
 * （割合は生のまま通知し、表示は`render`で受けた値を当てるだけ。色の帯の色の並びも`setHueGradient`で受けたまま入れる）。
 *
 * ■ キーの扱い（コンストラクタで`document`のcaptureの`keydown`を1回登録する）
 *   判定順：(1)小窓が開いていない→何もしない／(2)`event.key === 'Alt'`→何もしない（`AltKeyGuard`の抑止を効かせるため）／
 *   (3)ほかはすべて`event.stopPropagation()`（`Ctrl`+`Z`・`Space`・`Tab`のショートカットも働かない）／
 *   (4)`event.isComposing`でなければ、`Escape`→`preventDefault()`して`onCancel()`、
 *   `Enter`→［キャンセル］にフォーカスが無ければ`preventDefault()`して`onSubmit()`
 *   （16進の欄・不透明度の欄・色の四角や帯・［OK］など、［キャンセル］以外のフォーカスでは確定。
 *   ［キャンセル］にフォーカスがあるときは`preventDefault()`せずボタンの標準の押下＝キャンセル。出力（PNG）の小窓`PngExportDialog`と同じ）。
 *   欄への文字の入力・`Tab`のフォーカスの移動は標準の動作のまま（`preventDefault()`しない）。
 *   理由：captureの`document`はbubbleの`document`の購読より先に走るため、ここで`stopPropagation()`すれば、
 *   `document`のbubbleで`keydown`を購読する`KeyboardShortcuts`・`InputTracker`（Spaceのパン）・`AltKeyGuard`へ届かない。
 *
 * ■ モーダル：`showModal()`により後ろ（キャンバス・メニュー・パネル）は操作を受けない（inert）。
 *   小窓は最上位の層に出るためz-indexは要らない。後ろの覆いは透明で、覆いを押しても閉じない（外の押下で閉じる処理は持たない）。
 *
 * ■ cancelイベント：`dialog`の`cancel`（ブラウザの閉じる要求）は`preventDefault()`して`onCancel()`へ回し、閉じる経路を1つにする。
 *
 * ■ 押下と引き：色の四角・色相の帯・アルファの帯は、主ボタンの`pointerdown`で`setPointerCapture`して通知し、
 *   `pointermove`は`hasPointerCapture`の間だけ通知する（小窓の外まで引いても捕まえたまま届く）。
 *   通知する値は`getBoundingClientRect()`に対する割合で、0〜1への切り詰めはしない（切り詰めは色の規則の側）。
 *   `pointerdown`は`preventDefault()`して文字の選択を防ぐ。フォーカスが16進の欄か不透明度の欄にあれば、通知の前に`blur()`で外す（欄の書き戻しが効き、引いている間に欄が古い値のまま残らない）。
 *
 * ■ 欄の書き戻し：16進の欄・不透明度の欄は`input`のたびに文字をそのまま通知する。`render`はフォーカスのある欄の値を書き換えない
 *   （打っている途中の値を消さない）。`blur`で最後に`render`した内容へ書き戻す。`open`では16進の欄にフォーカスして全体を選ぶ。
 *
 * ■ 位置：`open(anchorElement)`が押した要素の左下（`left`・`bottom`）を小窓の`left`・`top`に入れる（間はCSSの`margin-top`）。
 *   画面の端からはみ出すときの寄せはしない。
 *
 * ■ 要素が欠けたとき：`console.warn`して配線しない（公開メソッドは何もしない。`isOpen()`は`false`、`open`は`false`）。
 */
export class ColorPickerDialog {
    /** @type {HTMLDialogElement|null} */
    #dialog = null;
    /** @type {HTMLElement|null} */
    #square = null;
    /** @type {HTMLElement|null} */
    #squareThumb = null;
    /** @type {HTMLElement|null} */
    #hue = null;
    /** @type {HTMLElement|null} */
    #hueThumb = null;
    /** @type {HTMLElement|null} */
    #alpha = null;
    /** @type {HTMLElement|null} */
    #alphaFill = null;
    /** @type {HTMLElement|null} */
    #alphaThumb = null;
    /** @type {HTMLElement|null} */
    #newSwatch = null;
    /** @type {HTMLElement|null} */
    #oldSwatch = null;
    /** @type {HTMLInputElement|null} */
    #hexInput = null;
    /** @type {HTMLInputElement|null} */
    #opacityInput = null;
    /** @type {HTMLButtonElement|null} */
    #okButton = null;
    /** @type {HTMLButtonElement|null} */
    #cancelButton = null;
    /** @type {ColorPickerDialogCallbacks} */
    #callbacks;
    /** 最後に`render`した16進の欄の文字（`blur`の書き戻し用）。@type {string} */
    #hexText = '';
    /** 最後に`render`した不透明度の欄の文字（`blur`の書き戻し用）。@type {string} */
    #opacityText = '';

    /**
     * @param {HTMLDialogElement|null} dialogElement 小窓の`<dialog id="color-picker-dialog">`
     * @param {ColorPickerDialogCallbacks} callbacks コールバック（すべて関数であること）
     * @throws {Error} コールバックが関数でないとき
     */
    constructor(dialogElement, callbacks) {
        const {
            onSquarePointer, onHuePointer, onAlphaPointer, onHexInput, onOpacityInput, onSubmit, onCancel,
        } = callbacks ?? {};
        const all = [onSquarePointer, onHuePointer, onAlphaPointer, onHexInput, onOpacityInput, onSubmit, onCancel];
        if (all.some((fn) => typeof fn !== 'function')) {
            throw new Error('ColorPickerDialog: onSquarePointer・onHuePointer・onAlphaPointer・onHexInput・onOpacityInput・onSubmit・onCancel は関数である必要があります');
        }
        this.#callbacks = {
            onSquarePointer, onHuePointer, onAlphaPointer, onHexInput, onOpacityInput, onSubmit, onCancel,
        };

        const dialog = dialogElement ?? null;
        const find = (id) => dialog?.querySelector(id) ?? null;
        const square = find('#color-picker-square');
        const squareThumb = find('#color-picker-square-thumb');
        const hue = find('#color-picker-hue');
        const hueThumb = find('#color-picker-hue-thumb');
        const alpha = find('#color-picker-alpha');
        const alphaFill = find('#color-picker-alpha-fill');
        const alphaThumb = find('#color-picker-alpha-thumb');
        const newSwatch = find('#color-picker-new');
        const oldSwatch = find('#color-picker-old');
        const hexInput = find('#color-picker-hex');
        const opacityInput = find('#color-picker-opacity');
        const okButton = find('#color-picker-ok');
        const cancelButton = find('#color-picker-cancel');
        const elements = [
            dialog, square, squareThumb, hue, hueThumb, alpha, alphaFill, alphaThumb,
            newSwatch, oldSwatch, hexInput, opacityInput, okButton, cancelButton,
        ];
        if (elements.some((element) => !element)) {
            console.warn('ColorPickerDialog: 小窓の要素が見つかりません');
            return;
        }
        this.#dialog = dialog;
        this.#square = square;
        this.#squareThumb = squareThumb;
        this.#hue = hue;
        this.#hueThumb = hueThumb;
        this.#alpha = alpha;
        this.#alphaFill = alphaFill;
        this.#alphaThumb = alphaThumb;
        this.#newSwatch = newSwatch;
        this.#oldSwatch = oldSwatch;
        this.#hexInput = hexInput;
        this.#opacityInput = opacityInput;
        this.#okButton = okButton;
        this.#cancelButton = cancelButton;

        this.#bindPointer(square, (x, y) => this.#callbacks.onSquarePointer(x, y));
        this.#bindPointer(hue, (x, y) => this.#callbacks.onHuePointer(y));
        this.#bindPointer(alpha, (x, y) => this.#callbacks.onAlphaPointer(y));
        hexInput.addEventListener('input', () => this.#callbacks.onHexInput(hexInput.value));
        opacityInput.addEventListener('input', () => this.#callbacks.onOpacityInput(opacityInput.value));
        hexInput.addEventListener('blur', () => { hexInput.value = this.#hexText; });
        opacityInput.addEventListener('blur', () => { opacityInput.value = this.#opacityText; });
        okButton.addEventListener('click', () => this.#callbacks.onSubmit());
        cancelButton.addEventListener('click', () => this.#callbacks.onCancel());
        dialog.addEventListener('cancel', (event) => {
            event.preventDefault();
            this.#callbacks.onCancel();
        });
        document.addEventListener('keydown', (event) => this.#handleKeyDown(event), true);
    }

    /**
     * 小窓を押した要素のすぐ下に開き、16進の欄にフォーカスして全体を選ぶ。
     * @param {HTMLElement} anchorElement 小窓を出す位置の手がかり（`getBoundingClientRect`を持つ要素）
     * @returns {boolean} 開いたか（開いている・配線されていない・手がかりが不正なときは`false`）
     */
    open(anchorElement) {
        if (!this.#dialog || this.isOpen()) return false;
        if (!anchorElement || typeof anchorElement.getBoundingClientRect !== 'function') return false;
        const rect = anchorElement.getBoundingClientRect();
        this.#dialog.style.left = `${rect.left}px`;
        this.#dialog.style.top = `${rect.bottom}px`;
        this.#dialog.showModal();
        this.#hexInput.focus();
        this.#hexInput.select();
        return true;
    }

    /**
     * 小窓を閉じる。開いていなければ何もしない。
     * @returns {void}
     */
    close() {
        if (!this.#dialog || !this.isOpen()) return;
        this.#dialog.close();
    }

    /**
     * 小窓が開いているか。
     * @returns {boolean}
     */
    isOpen() {
        return this.#dialog !== null && this.#dialog.open === true;
    }

    /**
     * 受け取った表示内容を当てる（つまみの位置・四角の地・アルファの帯・新旧の色見本・欄の文字）。
     * フォーカスのある欄の値は書き換えない。配線されていなければ何もしない。
     * @param {ColorPickerDialogView} view 表示内容
     * @returns {void}
     */
    render(view) {
        if (!this.#dialog) return;
        this.#hexText = view.hexText;
        this.#opacityText = view.opacityText;
        this.#squareThumb.style.left = `${view.squareX * 100}%`;
        this.#squareThumb.style.top = `${view.squareY * 100}%`;
        this.#hueThumb.style.top = `${view.hueY * 100}%`;
        this.#alphaThumb.style.top = `${view.alphaY * 100}%`;
        this.#square.style.backgroundColor = view.hueColor;
        this.#alphaFill.style.backgroundImage = `linear-gradient(to bottom, ${view.alphaStartColor}, ${view.alphaEndColor})`;
        this.#newSwatch.style.backgroundColor = view.color;
        this.#oldSwatch.style.backgroundColor = view.originalColor;
        if (document.activeElement !== this.#hexInput) this.#hexInput.value = view.hexText;
        if (document.activeElement !== this.#opacityInput) this.#opacityInput.value = view.opacityText;
    }

    /**
     * 色相の帯の色の並び（上から下）を当てる。受け取ったまま入れ、計算しない。配線されていなければ何もしない。
     * @param {string[]} colors 帯の上から下への色
     * @returns {void}
     */
    setHueGradient(colors) {
        if (!this.#hue) return;
        this.#hue.style.backgroundImage = `linear-gradient(to bottom, ${colors.join(', ')})`;
    }

    /**
     * 要素に押下と引き（割合の通知）を配線する。
     * 押下では、`setPointerCapture`・通知の前に、フォーカスが16進の欄か不透明度の欄にあればその欄を`blur()`して外す（欄の書き戻しがそのまま効く）。
     * @param {HTMLElement} element 色の四角または帯
     * @param {(x: number, y: number) => *} notify 要素に対する割合（切り詰めない）の通知先
     * @returns {void}
     */
    #bindPointer(element, notify) {
        const report = (event) => {
            const rect = element.getBoundingClientRect();
            notify((event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
        };
        element.addEventListener('pointerdown', (event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            const focused = document.activeElement;
            if (focused === this.#hexInput || focused === this.#opacityInput) focused.blur();
            element.setPointerCapture(event.pointerId);
            report(event);
        });
        element.addEventListener('pointermove', (event) => {
            if (!element.hasPointerCapture(event.pointerId)) return;
            report(event);
        });
    }

    /**
     * capture の `keydown`。判定順はクラスの JSDoc のとおり。
     * @param {KeyboardEvent} event
     * @returns {void}
     */
    #handleKeyDown(event) {
        if (!this.isOpen()) return;
        if (event.key === 'Alt') return;
        event.stopPropagation();
        if (event.isComposing) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            this.#callbacks.onCancel();
        } else if (event.key === 'Enter') {
            if (document.activeElement === this.#cancelButton) return;
            event.preventDefault();
            this.#callbacks.onSubmit();
        }
    }
}
