/**
 * 責務：サウンドのオプションバーの音量の欄（スライダーと数字の欄）の表示と、操作の文字列のコールバックへの通知を担う。
 * 値の直し方・保存・音のエンジンには関与しない。DOM操作専任でimportを持たない。
 */

/**
 * 利用者の操作を受け取るコールバック。
 * @typedef {Object} SoundVolumeFieldActions
 * @property {(text: string) => *} onInput スライダーの`input`と数字の欄の`change`で、欄の文字列を受ける（戻り値は使わない）
 */

/**
 * 音量の欄（スライダーと数字の欄）のUI部品。値の規則を持たず、持つ状態は最後に表示した値（`#lastValue`）と、
 * ポインタで操作中の印（`#pointerActive`）・数字の欄がフォーカス中の印（`#numberFocused`。`focus`・`blur`で控える）だけ。
 *
 * ■ 要素
 *   - `rootElement`内の`#sound-volume-slider`（`type=range`）・`#sound-volume-number`（`type=number`）。どちらかが欠ければ`console.warn`して何もしない部品にする。
 *
 * ■ スライダーの操作
 *   - `input`（引いている間・キーで動かしたとき）→`onInput`。
 *
 * ■ キーの扱い
 *   - スライダー・数字の欄にフォーカスがある間のキーは、`common/core/FocusKeyYieldRules.js`の判定（`range`・`number`を譲る欄に含める）によって
 *     サウンドのショートカット（`Space`・`Esc`・`↑`・`↓`・削除）に取られず、欄自身の操作になる。
 *   - ポインタで操作した後は`blur()`してキーを画面へ返す。今と同じ値の所をクリックして離したときは`change`が起きないため、`pointerup`・`pointercancel`で外す。
 *     スライダーの外で離して`pointerup`がスライダーに来ないときは、`pointerdown`で立てた印がある`change`で外す。
 *   - キーボード（`Tab`でフォーカスして矢印キー・`Home`・`End`など）で値を変えたときの`change`では`blur()`しない。外すと2回目の矢印キーが一覧の選択の移動に取られるため。
 *
 * ■ 数字の欄
 *   - `change`（`Enter`・離れたとき）で`onInput`を呼んだ後、常に最後に表示した値を書き戻す（値が変わらないと`render`が来ないため）。`blur`でも書き戻す。
 *   - `Enter`では`blur()`してキーを画面へ返す。
 *   - `render`は数字の欄がフォーカス中なら値を書かない（打ち込み中の値を壊さない）。
 */
export class SoundVolumeField {
    /** @type {HTMLInputElement|null} スライダー（配線済みのときのみ） */
    #slider = null;
    /** @type {HTMLInputElement|null} 数字の欄（配線済みのときのみ） */
    #number = null;
    /** @type {number|null} 最後に表示した値 */
    #lastValue = null;
    /** @type {boolean} スライダーをポインタで操作中か（`pointerdown`から`pointerup`・`pointercancel`・`change`まで） */
    #pointerActive = false;
    /** @type {boolean} 数字の欄がフォーカス中か */
    #numberFocused = false;

    /**
     * 要素を解決してイベントを配線する。2要素のどちらかが欠ければ`console.warn`して配線しない（以後の`render`は何もしない）。
     * @param {HTMLElement|null} rootElement 欄のルート要素（`#sound-volume-group`）
     * @param {SoundVolumeFieldActions} actions 操作のコールバック
     * @throws {Error} `onInput`が関数でないとき
     */
    constructor(rootElement, { onInput } = {}) {
        if (typeof onInput !== 'function') {
            throw new Error('SoundVolumeField: onInputは関数である必要があります。');
        }
        const slider = rootElement ? rootElement.querySelector('#sound-volume-slider') : null;
        const number = rootElement ? rootElement.querySelector('#sound-volume-number') : null;
        if (!slider || !number) {
            console.warn('SoundVolumeField: 音量の欄の要素が見つからないため、配線しません。');
            return;
        }
        this.#slider = slider;
        this.#number = number;

        slider.addEventListener('input', () => {
            onInput(slider.value);
        });
        slider.addEventListener('pointerdown', () => {
            this.#pointerActive = true;
        });
        /**
         * ポインタの操作を終えて、フォーカスを外す。
         * @returns {void}
         */
        const finishPointer = () => {
            this.#pointerActive = false;
            slider.blur();
        };
        slider.addEventListener('pointerup', finishPointer);
        slider.addEventListener('pointercancel', finishPointer);
        slider.addEventListener('change', () => {
            if (this.#pointerActive) {
                finishPointer();
            }
        });

        number.addEventListener('focus', () => {
            this.#numberFocused = true;
        });
        number.addEventListener('change', () => {
            onInput(number.value);
            this.#writeNumber();
        });
        number.addEventListener('blur', () => {
            this.#numberFocused = false;
            this.#writeNumber();
        });
        number.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                number.blur();
            }
        });
    }

    /**
     * 音量の値を当てる。数字の欄がフォーカス中なら、数字は書かない。配線されていなければ何もしない。
     * @param {number} value 音量の値
     * @returns {void}
     */
    render(value) {
        if (!this.#slider) return;
        this.#lastValue = value;
        this.#slider.value = String(value);
        if (!this.#numberFocused) {
            this.#writeNumber();
        }
    }

    /**
     * 最後に表示した値を数字の欄へ書く。まだ表示していなければ何もしない。
     * @returns {void}
     */
    #writeNumber() {
        if (this.#lastValue !== null) {
            this.#number.value = String(this.#lastValue);
        }
    }
}
