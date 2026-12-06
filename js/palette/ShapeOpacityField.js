/**
 * 責務：図形のパネルの不透明度の欄（`#shape-opacity-field`）の表示（スライダー・数字の欄・押せる/押せない・「混在」）と、スライダー・数字の欄の操作のコールバックへの通知を担う。
 * 判定・選択状態・図形には関与しない。DOM操作専任でimportを持たない。
 */

/**
 * 不透明度の欄の表示内容。
 * `edit/OpacityFieldRules.js`のtypedef`OpacityFieldView`と同じ内容（二重定義。形を変える場合は両方を揃える）。
 * @typedef {Object} OpacityFieldView
 * @property {boolean} enabled 押せるか
 * @property {number|null} value 数字の欄に出す値（0〜100の整数。混在・押せないときは`null`）
 * @property {boolean} mixed 対象の値がそろっていないか
 * @property {number} sliderValue スライダーのつまみの位置（0〜100）
 */

/**
 * 利用者の操作を受け取るコールバック。
 * @typedef {Object} ShapeOpacityFieldActions
 * @property {(text: string) => *} onPreview スライダーを引いている間（`input`）に呼ばれる（途中の値。戻り値は使わない）
 * @property {() => *} onPreviewEnd スライダーの操作が終わったとき（`pointerup`・`pointercancel`・`change`）に呼ばれる（途中の値が無ければ何も記録されない。戻り値は使わない）
 * @property {(text: string) => *} onCommit 数字の欄の`change`で呼ばれる（戻り値は使わない）
 */

/**
 * 図形のパネルの不透明度の欄（スライダーと数字の欄）のUI部品。importを持たず、判定・選択状態を持たず、VectorModel・図形・不透明度の規則を参照しない。
 * 持つ状態は最後に表示した内容（`#lastView`）とポインタで操作中の印（`#pointerActive`）だけ。
 *
 * ■ 要素
 *   - 要素は`rootElement`内の`#shape-opacity-slider`（`type=range`）・`#shape-opacity-number`（`type=number`）。どちらかが欠ければ`console.warn`して何もしない部品にする。
 *
 * ■ スライダーの操作
 *   - `input`（引いている間）→`onPreview`、`pointerup`・`pointercancel`・`change`→`onPreviewEnd`（引き終わり）。`pointerup`と`change`の両方で`onPreviewEnd`が呼ばれても、
 *     2回目は途中の値が無く何も記録されない（1回引いて離すまでが1件）。
 *
 * ■ キーの扱い
 *   - スライダー・数字の欄にフォーカスがある間のキーは、`core/FocusKeyYieldRules.js`の判定（`range`・`number`を譲る欄に含める）によって
 *     キャンバスのショートカット（削除・ツールの切り替え・微調整・色を戻す）に取られず、欄自身の操作になる。
 *   - ポインタで操作した後は`blur()`してキーをキャンバスへ返す。今と同じ値の所をクリックして離したときは`change`が起きないため、`pointerup`・`pointercancel`で外す。
 *     スライダーの外で離して`pointerup`がスライダーに来ないときは、`pointerdown`で立てた印がある`change`で外す。
 *   - キーボード（`Tab`でフォーカスして矢印キー・`Home`・`End`など）で値を変えたときの`change`では`blur()`しない。外すと2回目の矢印キーが図形の微調整に取られるため。
 *
 * ■ 数字の欄
 *   - `change`（`Enter`・離れたとき）で`onCommit`を呼んだ後、常に最後に受けた表示を書き戻す（受理されないと`render`が来ないため）。`blur`でも書き戻す。
 *   - `render`は数字の欄がフォーカス中なら値を書かない（打ち込み中の値を壊さない）。
 */
export class ShapeOpacityField {
    /** @type {HTMLInputElement|null} スライダー（配線済みのときのみ） */
    #slider = null;
    /** @type {HTMLInputElement|null} 数字の欄（配線済みのときのみ） */
    #number = null;
    /** @type {boolean} 要素がそろい、配線済みか */
    #wired = false;
    /** @type {ShapeOpacityFieldActions} */
    #actions;
    /** @type {OpacityFieldView|null|undefined} 最後に表示した内容 */
    #lastView = null;
    /** @type {boolean} スライダーをポインタで操作中か（`pointerdown`から`pointerup`・`pointercancel`・`change`まで） */
    #pointerActive = false;

    /**
     * 要素を解決してイベントを配線する。2要素のどちらかが欠ければ`console.warn`して配線しない（以後の`render`は何もしない）。
     * @param {Object} params
     * @param {HTMLElement} params.rootElement 欄のルート要素（`#shape-opacity-field`）
     * @param {(text: string) => *} params.onPreview スライダーを引いている間に呼ばれる
     * @param {() => *} params.onPreviewEnd スライダーの操作が終わったときに呼ばれる
     * @param {(text: string) => *} params.onCommit 数字の欄の確定で呼ばれる
     * @throws {Error} コールバックのどれかが関数でないとき
     */
    constructor({ rootElement, onPreview, onPreviewEnd, onCommit } = {}) {
        if (typeof onPreview !== 'function') {
            throw new Error('ShapeOpacityField: onPreviewは関数である必要があります。');
        }
        if (typeof onPreviewEnd !== 'function') {
            throw new Error('ShapeOpacityField: onPreviewEndは関数である必要があります。');
        }
        if (typeof onCommit !== 'function') {
            throw new Error('ShapeOpacityField: onCommitは関数である必要があります。');
        }
        this.#actions = { onPreview, onPreviewEnd, onCommit };

        const slider = rootElement ? rootElement.querySelector('#shape-opacity-slider') : null;
        const number = rootElement ? rootElement.querySelector('#shape-opacity-number') : null;
        if (!slider || !number) {
            console.warn('ShapeOpacityField: 不透明度の欄の要素が見つからないため、配線しません。');
            return;
        }
        this.#slider = slider;
        this.#number = number;

        slider.addEventListener('input', () => {
            this.#actions.onPreview(slider.value);
        });
        slider.addEventListener('pointerdown', () => {
            this.#pointerActive = true;
        });
        const finishPointer = () => {
            this.#actions.onPreviewEnd();
            this.#pointerActive = false;
            slider.blur();
        };
        slider.addEventListener('pointerup', finishPointer);
        slider.addEventListener('pointercancel', finishPointer);
        slider.addEventListener('change', () => {
            this.#actions.onPreviewEnd();
            if (this.#pointerActive) {
                this.#pointerActive = false;
                slider.blur();
            }
        });

        number.addEventListener('change', () => {
            this.#actions.onCommit(number.value);
            this.#writeBack();
        });
        number.addEventListener('blur', () => {
            this.#writeBack();
        });
        this.#wired = true;
    }

    /**
     * 表示内容を当てる（押せる/押せない・つまみの位置・数字の欄の値・「混在」）。判定はせず照会の結果を当てるだけ。配線されていなければ何もしない。
     * @param {OpacityFieldView|null|undefined} view 表示内容（無ければ押せない・つまみは右端・空）
     * @returns {void}
     */
    render(view) {
        if (!this.#wired) return;
        this.#lastView = view;
        this.#applyView(view, false);
    }

    /**
     * 最後に受けた表示を数字の欄へ書き戻す（フォーカス中でも書く。確定・離れたときに用いる）。
     * @returns {void}
     */
    #writeBack() {
        this.#applyView(this.#lastView, true);
    }

    /**
     * 表示内容をスライダー・数字の欄へ当てる。
     * @param {OpacityFieldView|null|undefined} view 表示内容
     * @param {boolean} force `true`なら数字の欄がフォーカス中でも値を書く
     * @returns {void}
     */
    #applyView(view, force) {
        const enabled = !!(view && view.enabled === true);
        this.#slider.disabled = !enabled;
        this.#number.disabled = !enabled;
        const sliderValue = view && Number.isFinite(view.sliderValue) ? view.sliderValue : 100;
        this.#slider.value = String(sliderValue);
        this.#number.placeholder = view && view.mixed === true ? '混在' : '';
        if (force || document.activeElement !== this.#number) {
            const value = view ? view.value : null;
            this.#number.value = Number.isFinite(value) ? String(value) : '';
        }
    }
}
