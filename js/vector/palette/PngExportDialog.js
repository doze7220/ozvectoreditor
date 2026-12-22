/**
 * 責務：出力（PNG）の小窓（#png-export-dialog）の開閉・幅と高さの欄・範囲の表示・［出力］の押せる/押せないの表示と、
 * 入力・出力・キャンセルのコールバックへの通知、開いている間のキーを後ろ（documentのbubbleの購読）へ渡さないことを担う自己完結UI部品。
 * 検証・保存・出力の処理は持たない（数値の範囲・初期値も持たず、openの引数で受ける）。
 */

/**
 * コンストラクタのコールバック。
 * @typedef {Object} PngExportDialogCallbacks
 * @property {() => *} onInput 幅・高さの欄が入力されたとき
 * @property {() => *} onSubmit ［出力］が押されたとき、または欄などにフォーカスがある状態でEnterが押されたとき
 * @property {() => *} onCancel ［キャンセル］が押されたとき、Escapeが押されたとき、ブラウザの閉じる要求（cancelイベント）のとき
 */

/**
 * `open`の引数。
 * @typedef {Object} PngExportDialogOpenOptions
 * @property {number} width 幅の欄の初期値
 * @property {number} height 高さの欄の初期値
 * @property {number} min 欄のmin属性・範囲の表示の下限
 * @property {number} max 欄のmax属性・範囲の表示の上限
 */

/**
 * 出力（PNG）の小窓のDOM操作専任のUI部品。
 *
 * ■ キーの扱い（コンストラクタで`document`のcaptureの`keydown`を1回登録する）
 *   判定順：(1)小窓が開いていない→何もしない／(2)`event.key === 'Alt'`→何もしない（`AltKeyGuard`の抑止を効かせるため）／
 *   (3)ほかはすべて`event.stopPropagation()`／(4)`event.isComposing`でなければ、`Escape`→`preventDefault()`して`onCancel()`、
 *   `Enter`→［キャンセル］にフォーカスが無ければ`preventDefault()`して`onSubmit()`（［キャンセル］にフォーカスがあるときはボタンの標準の押下＝キャンセル）。
 *   欄への文字の入力・`Tab`のフォーカスの移動は標準の動作のまま（`preventDefault()`しない）。
 *   理由：captureの`document`はbubbleの`document`の購読より先に走るため、ここで`stopPropagation()`すれば、
 *   `document`のbubbleで`keydown`を購読する`KeyboardShortcuts`・`InputTracker`（Spaceのパン）・`AltKeyGuard`へ届かない。
 *
 * ■ モーダル：`showModal()`により後ろ（キャンバス・メニュー・パネル）は操作を受けない（inert）。小窓は最上位の層に出るためz-indexは要らない。
 *
 * ■ cancelイベント：`dialog`の`cancel`（ブラウザの閉じる要求）は`preventDefault()`して`onCancel()`へ回し、閉じる経路を1つにする。
 *
 * ■ 要素が欠けたとき：`console.warn`して配線しない（公開メソッドは何もしない。`isOpen()`は`false`）。
 */
export class PngExportDialog {
    /** @type {HTMLDialogElement|null} */
    #dialog = null;
    /** @type {HTMLInputElement|null} */
    #widthInput = null;
    /** @type {HTMLInputElement|null} */
    #heightInput = null;
    /** @type {HTMLElement|null} */
    #rangeLabel = null;
    /** @type {HTMLButtonElement|null} */
    #submitButton = null;
    /** @type {HTMLButtonElement|null} */
    #cancelButton = null;
    /** @type {PngExportDialogCallbacks} */
    #callbacks;

    /**
     * @param {HTMLDialogElement|null} dialogElement 小窓の`<dialog id="png-export-dialog">`
     * @param {PngExportDialogCallbacks} callbacks コールバック（すべて関数であること）
     * @throws {Error} コールバックが関数でないとき
     */
    constructor(dialogElement, callbacks) {
        const { onInput, onSubmit, onCancel } = callbacks ?? {};
        if (typeof onInput !== 'function' || typeof onSubmit !== 'function' || typeof onCancel !== 'function') {
            throw new Error('PngExportDialog: onInput・onSubmit・onCancel は関数である必要があります');
        }
        this.#callbacks = { onInput, onSubmit, onCancel };

        const dialog = dialogElement ?? null;
        const widthInput = dialog?.querySelector('#png-export-width') ?? null;
        const heightInput = dialog?.querySelector('#png-export-height') ?? null;
        const rangeLabel = dialog?.querySelector('#png-export-range') ?? null;
        const submitButton = dialog?.querySelector('#png-export-submit') ?? null;
        const cancelButton = dialog?.querySelector('#png-export-cancel') ?? null;
        if (!dialog || !widthInput || !heightInput || !rangeLabel || !submitButton || !cancelButton) {
            console.warn('PngExportDialog: 小窓の要素が見つかりません');
            return;
        }
        this.#dialog = dialog;
        this.#widthInput = widthInput;
        this.#heightInput = heightInput;
        this.#rangeLabel = rangeLabel;
        this.#submitButton = submitButton;
        this.#cancelButton = cancelButton;

        widthInput.addEventListener('input', () => this.#callbacks.onInput());
        heightInput.addEventListener('input', () => this.#callbacks.onInput());
        submitButton.addEventListener('click', () => this.#callbacks.onSubmit());
        cancelButton.addEventListener('click', () => this.#callbacks.onCancel());
        dialog.addEventListener('cancel', (event) => {
            event.preventDefault();
            this.#callbacks.onCancel();
        });
        document.addEventListener('keydown', (event) => this.#handleKeyDown(event), true);
    }

    /**
     * 小窓を開く。開いていれば何もしない。
     * @param {PngExportDialogOpenOptions} options 欄の初期値と範囲
     * @returns {void}
     */
    open({ width, height, min, max }) {
        if (!this.#dialog || this.isOpen()) return;
        this.#widthInput.value = String(width);
        this.#heightInput.value = String(height);
        this.#widthInput.min = String(min);
        this.#widthInput.max = String(max);
        this.#heightInput.min = String(min);
        this.#heightInput.max = String(max);
        this.#rangeLabel.textContent = `${min}〜${max}の整数（px）`;
        this.#dialog.showModal();
        this.#widthInput.focus();
        this.#widthInput.select();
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
     * 欄の文字をそのまま返す（解釈しない）。
     * @returns {{widthText: string, heightText: string}}
     */
    readValues() {
        return {
            widthText: this.#widthInput ? this.#widthInput.value : '',
            heightText: this.#heightInput ? this.#heightInput.value : '',
        };
    }

    /**
     * ［出力］の押せる/押せないを表示する。
     * @param {boolean} enabled 押せるか
     * @returns {void}
     */
    setSubmitEnabled(enabled) {
        if (!this.#submitButton) return;
        this.#submitButton.disabled = !enabled;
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
