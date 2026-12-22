/**
 * 責務：ツールバーのオプションバーの「変形」のまとまり（`#option-transform-group`）の表示と、角度の欄・基準点・反転の操作のコールバックへの通知を担う。
 * 図形データ・選択状態には関与しない。DOM操作専任。まとまりの出す・隠す（`hidden`）も担う。
 */

/**
 * オプションバーの変形のまとまりに表示する内容。`edit/TransformInputRules.js`のtypedef`TransformInputView`と同じ内容（二重定義。形を変える場合は両方を揃える）。
 * @typedef {Object} TransformInputView
 * @property {string} angle 角度の欄に入れる文字列（押せないときは空）
 * @property {string|null} referencePoint 押された見た目にする基準点の名前（無ければ`null`）
 * @property {boolean} disabled 角度の欄・基準点・反転を押せない見た目にするか
 */

/**
 * 利用者の操作を受け取るコールバック。
 * @typedef {Object} OptionBarTransformGroupActions
 * @property {(value: string) => boolean} onAngleChange 角度の欄の`change`で呼ばれる（引数：欄の文字列）。戻り値によらず欄は最後に表示した内容で書き戻される
 * @property {(referencePoint: string) => void} onReferencePointSelect 基準点のボタンが押されたとき呼ばれる（引数：ボタンの`data-reference-point`の値）
 * @property {(axis: 'horizontal'|'vertical') => boolean} onFlip 反転のボタンが押されたとき呼ばれる（戻り値は使わない）
 */

/**
 * 反転の向きの値（`edit/TransformInputRules.js`の`FLIP_AXIS`と同じ文字列の二重定義。importを持たない約束のため。形を変える場合は両方を揃える）。
 */
const FLIP_HORIZONTAL = 'horizontal';
const FLIP_VERTICAL = 'vertical';

/**
 * オプションバーの「変形」のまとまりのUI部品。importを持たず、VectorModel・図形データ・選択状態・TransformInputEditorを参照しない。
 * 受け取るのは`render(view)`の表示内容とコンストラクタのコールバックのみ。基準点の名前は持たず、ボタンの`dataset.referencePoint`を読んで渡すだけ。
 *
 * ■ 表示の規則
 *   - `disabled`・`aria-pressed`は`render`のたびに当てる。角度の欄の値は、フォーカスがある間は書き換えない。
 *   - 角度の欄の`change`のあとは、戻り値によらず最後に表示した内容（`#lastView.angle`）で書き戻す。受理すれば`model.onChange`の同期で最後の表示は0のままなので、
 *     フォーカスが残っていても欄は0に戻る（受理しなくても0に戻る）。
 *
 * ■ キー
 *   - 基準点・角度の欄にキーは割り当てない（`core/KeyboardShortcuts`の`SHORTCUT_BINDINGS`に無い）。
 *
 * ■ 操作の通知
 *   - 角度の欄の`change`で`onAngleChange(欄の文字列)`、基準点のボタンの`click`で`onReferencePointSelect(名前)`、反転のボタンの`click`で`onFlip(向き)`を呼ぶ。`input`は購読しない。
 *
 * ■ 出す・隠す
 *   - `setVisible(visible)`でルート要素の`hidden`を切り替える。判定は持たず、渡された値を当てるだけ（出すか隠すかは呼ぶ側が決める）。
 *   - 同じ形の`setVisible`を各まとまりのUI部品が持つ（`palette/`はimportを持たないため）。
 *   - 隠すとき、まとまりの中の要素にフォーカスがあれば先に`blur()`する（`change`・`blur`による確定・書き戻しを隠す前に済ませ、隠れた要素にフォーカスが残ってキーが効かなくなるのを防ぐ）。
 */
export class OptionBarTransformGroup {
    /** @type {HTMLInputElement|null} */
    #angleInput = null;
    /** @type {HTMLElement[]} 基準点のボタン（`[data-reference-point]`） */
    #referenceButtons = [];
    /** @type {HTMLElement|null} */
    #flipHorizontalButton = null;
    /** @type {HTMLElement|null} */
    #flipVerticalButton = null;
    /** @type {boolean} 要素がそろい、配線済みか */
    #wired = false;
    /** @type {HTMLElement|null} まとまりのルート要素（配線済みのときのみ。出す・隠すに使う） */
    #groupElement = null;
    /** @type {TransformInputView|null} 最後に表示した内容（書き戻しに使う） */
    #lastView = null;
    /** @type {OptionBarTransformGroupActions} */
    #actions;

    /**
     * 要素を解決してイベントを配線する。要素が欠ければ`console.warn`して配線しない（以後の`render`は何もしない）。
     * @param {HTMLElement} groupElement 変形のまとまりのルート要素（`#option-transform-group`）
     * @param {OptionBarTransformGroupActions} actions 利用者の操作を受け取るコールバック
     * @throws {Error} `onAngleChange`・`onReferencePointSelect`・`onFlip`が関数でないとき
     */
    constructor(groupElement, actions) {
        if (!actions || typeof actions.onAngleChange !== 'function') {
            throw new Error('OptionBarTransformGroup: actions.onAngleChangeは関数である必要があります。');
        }
        if (typeof actions.onReferencePointSelect !== 'function') {
            throw new Error('OptionBarTransformGroup: actions.onReferencePointSelectは関数である必要があります。');
        }
        if (typeof actions.onFlip !== 'function') {
            throw new Error('OptionBarTransformGroup: actions.onFlipは関数である必要があります。');
        }
        this.#actions = actions;

        const find = (id) => (groupElement ? groupElement.querySelector(id) : null);
        this.#angleInput = find('#option-angle');
        this.#flipHorizontalButton = find('#option-flip-horizontal');
        this.#flipVerticalButton = find('#option-flip-vertical');
        this.#referenceButtons = groupElement
            ? Array.from(groupElement.querySelectorAll('[data-reference-point]'))
            : [];

        if (!this.#angleInput || !this.#flipHorizontalButton || !this.#flipVerticalButton
            || this.#referenceButtons.length === 0) {
            console.warn('OptionBarTransformGroup: 変形のまとまりの要素が見つかりません。配線しません。');
            return;
        }
        this.#wire();
        this.#groupElement = groupElement;
        this.#wired = true;
    }

    /**
     * 表示内容を画面へ反映する。配線されていなければ何もしない。
     * @param {TransformInputView} view 表示する内容
     * @returns {void}
     */
    render(view) {
        if (!this.#wired || !view) return;
        this.#lastView = view;
        this.#angleInput.disabled = view.disabled;
        if (document.activeElement !== this.#angleInput) {
            this.#writeBackAngle();
        }
        for (const button of this.#referenceButtons) {
            button.disabled = view.disabled;
            const pressed = !view.disabled && button.dataset.referencePoint === view.referencePoint;
            button.setAttribute('aria-pressed', String(pressed));
        }
        this.#flipHorizontalButton.disabled = view.disabled;
        this.#flipVerticalButton.disabled = view.disabled;
    }

    /**
     * まとまりを出す・隠す（ルート要素の`hidden`）。判定は持たず、渡された値を当てるだけ（呼ぶ側が決める）。配線されていなければ何もしない。
     * 隠すとき、まとまりの中の要素にフォーカスがあれば先に`blur()`する（打ち込み中の値の確定・書き戻しを隠す前に済ませ、
     * 隠れた要素にフォーカスが残ってキー操作が効かなくなるのを防ぐ。隠した後は`change`・`blur`が来ない・遅れるブラウザがあるため）。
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
     * 各要素のイベント（角度の欄の`change`・`blur`、各ボタンの`click`）を購読する。`input`は購読しない。
     * @returns {void}
     */
    #wire() {
        this.#angleInput.addEventListener('change', () => {
            this.#actions.onAngleChange(this.#angleInput.value);
            this.#writeBackAngle();
        });
        this.#angleInput.addEventListener('blur', () => {
            this.#writeBackAngle();
        });
        for (const button of this.#referenceButtons) {
            button.addEventListener('click', () => {
                this.#actions.onReferencePointSelect(button.dataset.referencePoint);
            });
        }
        this.#flipHorizontalButton.addEventListener('click', () => {
            this.#actions.onFlip(FLIP_HORIZONTAL);
        });
        this.#flipVerticalButton.addEventListener('click', () => {
            this.#actions.onFlip(FLIP_VERTICAL);
        });
    }

    /**
     * 最後に表示した内容で、角度の欄の値を書き戻す（フォーカスの有無は見ない）。値が違うときだけ代入する。
     * @returns {void}
     */
    #writeBackAngle() {
        const view = this.#lastView;
        if (!view) return;
        if (this.#angleInput.value !== view.angle) {
            this.#angleInput.value = view.angle;
        }
    }
}
