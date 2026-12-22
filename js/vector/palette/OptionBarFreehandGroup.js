/**
 * 責務：ツールバーのオプションバーの「フリーハンド」のまとまり（`#option-freehand-group`）の表示と、精度の数値の欄（`#option-freehand-tolerance`）の操作のコールバックへの通知を担う。
 * 精度の値の範囲・直し方・保存には関与しない。DOM操作専任。まとまりの出す・隠す（`hidden`）も担う。
 */

/**
 * 精度の欄に当てる表示内容。範囲・刻みの数は`index.html`に書かず、呼ぶ側（`wiring/OptionBarGroupWiring`）が`core/FreehandToleranceRules`の定数を渡す。
 * @typedef {Object} FreehandToleranceView
 * @property {number} value 欄に入れる精度の値
 * @property {number} min 欄の`min`属性に当てる数
 * @property {number} max 欄の`max`属性に当てる数
 * @property {number} step 欄の`step`属性に当てる数
 */

/**
 * 利用者の操作を受け取るコールバック。
 * @typedef {Object} OptionBarFreehandGroupActions
 * @property {(text: string) => *} onToleranceChange 精度の欄の`change`で呼ばれる（引数：欄の文字列。戻り値は見ない）。値の受理・範囲外の直しは呼ぶ側が決める
 */

/**
 * オプションバーの「フリーハンド」のまとまり（精度の数値の欄）のUI部品。importを持たず、精度の規則・設定・保存先を参照しない。
 * 受け取るのは`render(view)`の表示内容とコンストラクタのコールバックのみ。
 *
 * ■ 表示の規則
 *   - `render`は欄の`min`・`max`・`step`の属性を当て、値を書く。値は、その欄にフォーカスがある間は書き換えない（打ち込み途中の値が再描画で消えないため）。
 *   - 最後に表示した値（`#lastValue`）を、`change`でコールバックを呼んだ直後と、フォーカスが外れたとき（`blur`）に書き戻す
 *     （範囲外の値を打って`Enter`を押したときに、直した値が`Enter`の時点で欄に出る。数でない・空の値は直前の値に戻る）。
 *     下絵のまとまり（`OptionBarUnderlayGroup`）の「受理されなかったとき」の書き戻しと同じ時点で、受理した値は、フォーカスが外れるまで打った文字のままになる前例（線の太さの欄）とは違い、直した値を即座に出す。
 *
 * ■ 操作の通知
 *   - 精度の欄の`change`（`Enter`・欄から出たとき・欄の矢印の操作）で`onToleranceChange(欄の文字列)`を呼ぶ。`input`は購読しない（確定は`change`のみ）。
 *   - 精度は履歴に入らないため、確定しても取り消しの記録は増えない。
 *
 * ■ キーとの関係
 *   - 欄は`<input type="number">`で、`core/FocusKeyYieldRules`の`isTextInputElement`が真になるため、ショートカットに取られない。
 *     欄にフォーカスが残ったままの`Ctrl`+`Z`はアプリの取り消しではなく、ブラウザの欄の文字の取り消しになる。
 *
 * ■ 保存
 *   - 欄の値は保存しない（持つのは最後に表示した値`#lastValue`だけ。覚えるのは`VectorEditorSetup`が注入した保存先）。
 *
 * ■ 出す・隠す
 *   - `setVisible(visible)`でルート要素の`hidden`を切り替える。判定は持たず、渡された値を当てるだけ（出すか隠すかは呼ぶ側が決める）。
 *   - 同じ形の`setVisible`を各まとまりのUI部品が持つ（`palette/`はimportを持たないため）。
 *   - 隠すとき、まとまりの中の要素にフォーカスがあれば先に`blur()`する（確定・書き戻しを隠す前に済ませ、隠れた要素にフォーカスが残ってキーが効かなくなるのを防ぐ）。
 */
export class OptionBarFreehandGroup {
    /** @type {HTMLInputElement|null} */
    #toleranceInput = null;
    /** @type {boolean} 要素がそろい、配線済みか */
    #wired = false;
    /** @type {HTMLElement|null} まとまりのルート要素（配線済みのときのみ。出す・隠すに使う） */
    #groupElement = null;
    /** @type {string|null} 最後に表示した値の文字列（書き戻しに使う。まだ表示していなければ`null`） */
    #lastValue = null;
    /** @type {OptionBarFreehandGroupActions} */
    #actions;

    /**
     * 要素を解決してイベントを配線する。要素が欠ければ`console.warn`して配線しない（以後の`render`・`setVisible`は何もしない）。
     * @param {HTMLElement} groupElement フリーハンドのまとまりのルート要素（`#option-freehand-group`）
     * @param {OptionBarFreehandGroupActions} actions 利用者の操作を受け取るコールバック
     * @throws {Error} `onToleranceChange`が関数でないとき
     */
    constructor(groupElement, actions) {
        if (!actions || typeof actions.onToleranceChange !== 'function') {
            throw new Error('OptionBarFreehandGroup: actions.onToleranceChangeは関数である必要があります。');
        }
        this.#actions = actions;

        this.#toleranceInput = groupElement ? groupElement.querySelector('#option-freehand-tolerance') : null;
        if (!this.#toleranceInput) {
            console.warn('OptionBarFreehandGroup: フリーハンドのまとまりの要素が見つかりません。配線しません。');
            return;
        }
        this.#wire();
        this.#groupElement = groupElement;
        this.#wired = true;
    }

    /**
     * 表示内容を画面へ反映する（欄の`min`・`max`・`step`の属性と値）。値は欄にフォーカスがある間は書き換えない。配線されていなければ何もしない。
     * @param {FreehandToleranceView} view 表示する内容
     * @returns {void}
     */
    render(view) {
        if (!this.#wired || !view) return;
        const input = this.#toleranceInput;
        input.min = String(view.min);
        input.max = String(view.max);
        input.step = String(view.step);
        this.#lastValue = String(view.value);
        if (document.activeElement !== input) {
            this.#writeBack();
        }
    }

    /**
     * まとまりを出す・隠す（ルート要素の`hidden`）。判定は持たず、渡された値を当てるだけ（呼ぶ側が決める）。配線されていなければ何もしない。
     * 隠すとき、まとまりの中の要素にフォーカスがあれば先に`blur()`する。
     * @param {boolean} visible 出すなら`true`（`true`以外は隠す）
     * @returns {void}
     */
    setVisible(visible) {
        if (!this.#wired) return;
        const hidden = visible !== true;
        const active = document.activeElement;
        if (hidden && active && this.#groupElement.contains(active)) {
            active.blur();
        }
        if (this.#groupElement.hidden !== hidden) {
            this.#groupElement.hidden = hidden;
        }
    }

    /**
     * 精度の欄のイベント（`change`・`blur`）を購読する。`input`は購読しない。
     * @returns {void}
     */
    #wire() {
        this.#toleranceInput.addEventListener('change', () => {
            this.#actions.onToleranceChange(this.#toleranceInput.value);
            this.#writeBack();
        });
        this.#toleranceInput.addEventListener('blur', () => {
            this.#writeBack();
        });
    }

    /**
     * 最後に表示した値で欄の値を書き戻す（フォーカスの有無は見ない。値が違うときだけ代入する。まだ表示していなければ何もしない）。
     * @returns {void}
     */
    #writeBack() {
        if (this.#lastValue === null) return;
        if (this.#toleranceInput.value !== this.#lastValue) {
            this.#toleranceInput.value = this.#lastValue;
        }
    }
}
