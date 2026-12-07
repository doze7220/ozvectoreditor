/**
 * 責務：ツールバーのオプションバーの「下絵」のまとまり（`#option-underlay-group`）の表示と、X・Y・倍率・不透明度の数値の欄と［外す］の操作のコールバックへの通知を担う。
 * 下絵の状態・判定には関与しない。DOM操作専任。まとまりの出す・隠す（`hidden`）も担う。
 */

/**
 * オプションバーの下絵のまとまりに表示する内容。`edit/UnderlayRules.js`のtypedef`UnderlayFieldView`と同じ内容（二重定義。形を変える場合は両方を揃える）。
 * @typedef {Object} UnderlayFieldView
 * @property {string} x Xの欄に入れる文字列（押せないときは空）
 * @property {string} y Yの欄に入れる文字列（押せないときは空）
 * @property {string} scale 倍率の欄に入れる文字列（押せないときは空）
 * @property {string} opacity 不透明度の欄に入れる文字列（押せないときは空）
 * @property {boolean} disabled 欄と［外す］を押せない見た目にするか
 */

/**
 * 利用者の操作を受け取るコールバック。
 * @typedef {Object} OptionBarUnderlayGroupActions
 * @property {(axis: 'x'|'y', value: string) => boolean} onPositionChange X・Yの欄の`change`で呼ばれる（引数：軸・欄の文字列）。`false`なら最後に表示した内容で欄を書き戻す
 * @property {(value: string) => boolean} onScaleChange 倍率の欄の`change`で呼ばれる（引数：欄の文字列）。`false`なら書き戻す
 * @property {(value: string) => boolean} onOpacityChange 不透明度の欄の`change`で呼ばれる（引数：欄の文字列）。`false`なら書き戻す
 * @property {() => *} onRemove ［外す］の`click`で呼ばれる（戻り値は見ない）
 */

/**
 * 軸の値（`edit/PositionInputRules.js`の`POSITION_AXIS`と同じ文字列の二重定義。importを持たない約束のため。形を変える場合は両方を揃える）。
 */
const AXIS_X = 'x';
const AXIS_Y = 'y';

/**
 * オプションバーの「下絵」のまとまりのUI部品。importを持たず、下絵の状態・`UnderlayController`・`UnderlayRules`を参照しない。
 * 受け取るのは`render(view)`の表示内容とコンストラクタのコールバックのみ。
 *
 * ■ 表示の規則
 *   - `disabled`は`render`のたびに4つの欄と［外す］のすべてに当てる。欄の値は、その欄にフォーカスがある間は書き換えない（打ち込み途中の値が再描画で消えないため）。
 *   - 受理されなかったとき・フォーカスが外れたときは最後に表示した内容（`#lastView`）で書き戻す。
 *
 * ■ 操作の通知
 *   - X・Y・倍率・不透明度の欄の`change`（`Enter`・欄から出たとき・欄の矢印の操作）で各コールバックを呼ぶ。`input`は購読しない（確定は`change`のみ）。
 *   - 下絵は履歴に入らないため、確定しても取り消しの記録は増えない。
 *   - ［外す］の`click`では、押したボタンを先に`blur()`してから`onRemove()`を呼ぶ（`Enter`での押し直しを防ぎ、キーをキャンバスへ返す）。
 *
 * ■ キーとの関係
 *   - 欄は`<input type="number">`で、`core/FocusKeyYieldRules`の`isTextInputElement`が真になるため、ショートカットに取られない。
 *     欄にフォーカスが残ったままの`Ctrl`+`Z`はアプリの取り消しではなく、ブラウザの欄の文字の取り消しになる。
 *
 * ■ 保存
 *   - 欄の値は保存しない（持つのは最後に表示した内容`#lastView`だけ）。
 *
 * ■ 出す・隠す
 *   - `setVisible(visible)`でルート要素の`hidden`を切り替える。判定は持たず、渡された値を当てるだけ（出すか隠すかは呼ぶ側が決める）。
 *   - 同じ形の`setVisible`を各まとまりのUI部品が持つ（`palette/`はimportを持たないため）。
 *   - 隠すとき、まとまりの中の要素にフォーカスがあれば先に`blur()`する（確定・書き戻しを隠す前に済ませ、隠れた要素にフォーカスが残ってキーが効かなくなるのを防ぐ）。
 */
export class OptionBarUnderlayGroup {
    /** @type {HTMLInputElement|null} */
    #xInput = null;
    /** @type {HTMLInputElement|null} */
    #yInput = null;
    /** @type {HTMLInputElement|null} */
    #scaleInput = null;
    /** @type {HTMLInputElement|null} */
    #opacityInput = null;
    /** @type {HTMLButtonElement|null} */
    #removeButton = null;
    /** @type {boolean} 要素がそろい、配線済みか */
    #wired = false;
    /** @type {HTMLElement|null} まとまりのルート要素（配線済みのときのみ。出す・隠すに使う） */
    #groupElement = null;
    /** @type {UnderlayFieldView|null} 最後に表示した内容（書き戻しに使う） */
    #lastView = null;
    /** @type {OptionBarUnderlayGroupActions} */
    #actions;

    /**
     * 要素を解決してイベントを配線する。要素が欠ければ`console.warn`して配線しない（以後の`render`・`setVisible`は何もしない）。
     * @param {HTMLElement} groupElement 下絵のまとまりのルート要素（`#option-underlay-group`）
     * @param {OptionBarUnderlayGroupActions} actions 利用者の操作を受け取るコールバック
     * @throws {Error} `onPositionChange`・`onScaleChange`・`onOpacityChange`・`onRemove`のいずれかが関数でないとき
     */
    constructor(groupElement, actions) {
        if (!actions
            || typeof actions.onPositionChange !== 'function'
            || typeof actions.onScaleChange !== 'function'
            || typeof actions.onOpacityChange !== 'function'
            || typeof actions.onRemove !== 'function') {
            throw new Error('OptionBarUnderlayGroup: actions.onPositionChange・onScaleChange・onOpacityChange・onRemoveは関数である必要があります。');
        }
        this.#actions = actions;

        const find = (id) => (groupElement ? groupElement.querySelector(id) : null);
        this.#xInput = find('#option-underlay-x');
        this.#yInput = find('#option-underlay-y');
        this.#scaleInput = find('#option-underlay-scale');
        this.#opacityInput = find('#option-underlay-opacity');
        this.#removeButton = find('#option-underlay-remove');

        if (!this.#xInput || !this.#yInput || !this.#scaleInput || !this.#opacityInput || !this.#removeButton) {
            console.warn('OptionBarUnderlayGroup: 下絵のまとまりの要素が見つかりません。配線しません。');
            return;
        }
        this.#wire();
        this.#groupElement = groupElement;
        this.#wired = true;
    }

    /**
     * 表示内容を画面へ反映する。配線されていなければ何もしない。
     * @param {UnderlayFieldView} view 表示する内容
     * @returns {void}
     */
    render(view) {
        if (!this.#wired || !view) return;
        this.#lastView = view;
        this.#xInput.disabled = view.disabled;
        this.#yInput.disabled = view.disabled;
        this.#scaleInput.disabled = view.disabled;
        this.#opacityInput.disabled = view.disabled;
        this.#removeButton.disabled = view.disabled;
        this.#writeBackIfNotFocused(this.#xInput, view.x);
        this.#writeBackIfNotFocused(this.#yInput, view.y);
        this.#writeBackIfNotFocused(this.#scaleInput, view.scale);
        this.#writeBackIfNotFocused(this.#opacityInput, view.opacity);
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
     * 各欄のイベント（`change`・`blur`）と［外す］の`click`を購読する。`input`は購読しない。
     * @returns {void}
     */
    #wire() {
        const entries = [
            { element: this.#xInput, notify: (text) => this.#actions.onPositionChange(AXIS_X, text), key: 'x' },
            { element: this.#yInput, notify: (text) => this.#actions.onPositionChange(AXIS_Y, text), key: 'y' },
            { element: this.#scaleInput, notify: (text) => this.#actions.onScaleChange(text), key: 'scale' },
            { element: this.#opacityInput, notify: (text) => this.#actions.onOpacityChange(text), key: 'opacity' }
        ];
        for (const { element, notify, key } of entries) {
            element.addEventListener('change', () => {
                const accepted = notify(element.value);
                if (accepted === false) {
                    this.#writeBackField(element, key);
                }
            });
            element.addEventListener('blur', () => {
                this.#writeBackField(element, key);
            });
        }
        this.#removeButton.addEventListener('click', () => {
            this.#removeButton.blur();
            this.#actions.onRemove();
        });
    }

    /**
     * 最後に表示した内容で、欄の値を書き戻す（フォーカスの有無は見ない）。
     * @param {HTMLInputElement} input 対象の欄
     * @param {'x'|'y'|'scale'|'opacity'} key 最後に表示した内容のうち、その欄に対応する項目
     * @returns {void}
     */
    #writeBackField(input, key) {
        const view = this.#lastView;
        if (!view) return;
        this.#writeBack(input, view[key]);
    }

    /**
     * その欄にフォーカスが無いときだけ、値を書き戻す。
     * @param {HTMLInputElement} input 対象の欄
     * @param {string} text 入れる文字列
     * @returns {void}
     */
    #writeBackIfNotFocused(input, text) {
        if (document.activeElement !== input) {
            this.#writeBack(input, text);
        }
    }

    /**
     * 欄の値が違うときだけ代入する。
     * @param {HTMLInputElement} input 対象の欄
     * @param {string} text 入れる文字列
     * @returns {void}
     */
    #writeBack(input, text) {
        if (input.value !== text) {
            input.value = text;
        }
    }
}
