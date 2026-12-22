/**
 * 責務：カラーピッカーの小窓の配線（開いている間の状態の保持・部品の知らせを色の規則へ渡して結果を部品へ当てる・呼んだ側へ変化／確定／取り消しを知らせる）。
 * 計算は edit/ColorRules、DOMは palette/ColorPickerDialog、反映は呼んだ側の知らせ先が持つ。色の持ち主を知らない。
 */
import {
    pickerStateFromColor,
    colorFromPickerState,
    updateStateFromSquare,
    updateStateFromHue,
    updateStateFromAlpha,
    updateStateFromHexInput,
    updateStateFromOpacityInput,
    buildColorPickerView,
    buildHueGradientColors
} from '../edit/ColorRules.js';
import { ColorPickerDialog } from '../palette/ColorPickerDialog.js';

/**
 * @typedef {Object} ColorPickerOpenOptions
 * @property {string} color 初めの色の文字列（`#rrggbb`・`#rrggbbaa`など`ColorRules`が読める形）
 * @property {HTMLElement} anchorElement 小窓を出す位置の手がかり（押した色の欄の要素。小窓はそのすぐ下に出る）
 * @property {(color: string) => *} onChange 色が変わったとき（引数は`#rrggbb`／`#rrggbbaa`）
 * @property {(color: string) => *} onCommit ［OK］・Enterのとき（引数は確定の色）
 * @property {() => *} onCancel ［キャンセル］・Escのとき
 */

/**
 * @typedef {Object} ColorPickerSession
 * @property {(color: string) => *} onChange
 * @property {(color: string) => *} onCommit
 * @property {() => *} onCancel
 */

/**
 * カラーピッカーの小窓の配線。色の持ち主を知らず、受け取った初めの色・位置の手がかり・知らせ先だけで動く。
 *
 * - 開いている間のカラーピッカーの状態（`ColorRules`の状態）と、開いたときの色・今の色を持つ。
 * - 部品（`ColorPickerDialog`）からの知らせは`ColorRules`の`updateStateFrom…`へ渡し、`null`（正しくない値）なら何もしない。
 * - 小窓の外を押しても閉じない（`showModal()`の標準）。閉じるのは［OK］・Enter・［キャンセル］・Escだけ。
 */
export class ColorPickerWiring {
    /** @type {ColorPickerDialog} */
    #dialog;
    /** 開いている間のカラーピッカーの状態。閉じていれば null。@type {import('../edit/ColorRules.js').ColorPickerState|null} */
    #state = null;
    /** 開いたときの色（正規の形）。@type {string} */
    #originalColor = '';
    /** 最後に知らせた（今の）色（正規の形）。@type {string} */
    #currentColor = '';
    /** 開いている間の知らせ先。閉じていれば null。@type {ColorPickerSession|null} */
    #session = null;

    /**
     * @param {{dialogElement: HTMLDialogElement|null}} options 小窓の`<dialog id="color-picker-dialog">`
     */
    constructor({ dialogElement } = {}) {
        this.#dialog = new ColorPickerDialog(dialogElement ?? null, {
            onSquarePointer: (x, y) => this.#applyFrom((state) => updateStateFromSquare(state, x, y)),
            onHuePointer: (y) => this.#applyFrom((state) => updateStateFromHue(state, y)),
            onAlphaPointer: (y) => this.#applyFrom((state) => updateStateFromAlpha(state, y)),
            onHexInput: (text) => this.#applyFrom((state) => updateStateFromHexInput(state, text)),
            onOpacityInput: (text) => this.#applyFrom((state) => updateStateFromOpacityInput(state, text)),
            onSubmit: () => this.#finish(true),
            onCancel: () => this.#finish(false)
        });
        this.#dialog.setHueGradient(buildHueGradientColors());
    }

    /**
     * 小窓を開く。これが唯一の入口。開いたときは`onChange`を呼ばない。
     *
     * 知らせの契約：
     * - `onChange(color)`：色の文字列（`#rrggbb`／`#rrggbbaa`）が変わったときだけ（つまみだけが動いて同じ色のときは呼ばない）。
     * - `onCommit(color)`：［OK］・Enter。小窓を閉じ、状態を外してから、直前の正しい入力の結果の色で呼ぶ。
     * - `onCancel()`：［キャンセル］・Esc。小窓を閉じ、状態を外してから呼ぶ。
     *
     * 色の欄を足すときの手順（後のグラデーションの色の欄など）（カラーピッカーの部品は変えない）：
     * 1. その色の欄のUI部品が、押下を`(識別, 押した要素)`で知らせる。
     * 2. `wiring/OptionBarStyleWiring`（配線）が、その色の持ち主（手順のクラス）で開いた記録を作り、初めの色を受け取る。
     * 3. 押した要素と、持ち主の反映・確定・取り消しの3つの知らせ先を、この`open`へ渡す。
     * 4. `false`が返ったら（開けなかった）、呼んだ側が持ち主の開いた記録を閉じる。
     *
     * @param {ColorPickerOpenOptions} options 初めの色・位置の手がかり・3つの知らせ先
     * @returns {boolean} 開いたか（開いている・色が読めない・小窓が開けないときは`false`）
     * @throws {Error} `onChange`・`onCommit`・`onCancel`が関数でないとき
     */
    open(options) {
        const { color, anchorElement, onChange, onCommit, onCancel } = options ?? {};
        if ([onChange, onCommit, onCancel].some((fn) => typeof fn !== 'function')) {
            throw new Error('ColorPickerWiring.open: onChange・onCommit・onCancel は関数である必要があります');
        }
        if (this.#session !== null) return false;
        const state = pickerStateFromColor(color);
        if (state === null) return false;

        this.#state = state;
        this.#originalColor = colorFromPickerState(state);
        this.#currentColor = this.#originalColor;
        this.#session = { onChange, onCommit, onCancel };
        this.#dialog.render(buildColorPickerView(state, this.#originalColor));
        if (!this.#dialog.open(anchorElement)) {
            this.#reset();
            return false;
        }
        return true;
    }

    /**
     * 小窓が開いているか（開いている間の知らせ先を持っているか）。
     * @returns {boolean}
     */
    isOpen() {
        return this.#session !== null;
    }

    /**
     * 部品の知らせを規則へ渡し、受理された状態を当てる。開いていなければ何もしない。
     * @param {(state: import('../edit/ColorRules.js').ColorPickerState) => (import('../edit/ColorRules.js').ColorPickerState|null)} update 状態の更新（`ColorRules`の関数）
     * @returns {void}
     */
    #applyFrom(update) {
        if (this.#session === null || this.#state === null) return;
        const next = update(this.#state);
        if (next === null) return;
        this.#apply(next);
    }

    /**
     * 新しい状態を保持して表示へ当て、色の文字列が変わったときだけ`onChange`で知らせる。
     * @param {import('../edit/ColorRules.js').ColorPickerState} next 新しい状態
     * @returns {void}
     */
    #apply(next) {
        this.#state = next;
        this.#dialog.render(buildColorPickerView(next, this.#originalColor));
        const color = colorFromPickerState(next);
        if (color === this.#currentColor) return;
        this.#currentColor = color;
        this.#session.onChange(color);
    }

    /**
     * 小窓を閉じ、状態を外してから、確定または取り消しを知らせる。開いていなければ何もしない。
     * @param {boolean} commit true＝確定（`onCommit(今の色)`）、false＝取り消し（`onCancel()`）
     * @returns {void}
     */
    #finish(commit) {
        if (this.#session === null) return;
        const session = this.#session;
        const color = this.#currentColor;
        this.#reset();
        this.#dialog.close();
        if (commit) session.onCommit(color);
        else session.onCancel();
    }

    /**
     * 開いている間の状態と知らせ先を外す。
     * @returns {void}
     */
    #reset() {
        this.#state = null;
        this.#session = null;
        this.#originalColor = '';
        this.#currentColor = '';
    }
}
