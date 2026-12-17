/**
 * 責務：キャラクターエディタのオプションバーの「パーツの欄」のまとまり（`#character-part-transform-group`）の表示と、欄・比率の鍵・反転のボタンの操作のコールバックへの通知を担う。
 * パーツ・選択状態には関与しない。DOM操作専任。まとまりの出す・隠す（`hidden`）も担う。
 */

/**
 * 1つの欄の表示の内容。`core/CharacterPartFieldRules.js` の typedef `PartFieldCell` と同じ内容（二重定義。形を変える場合は両方を揃える）。
 * @typedef {Object} PartFieldCellView
 * @property {string} text 欄に出す文字列（混在・空のときは空文字）
 * @property {boolean} mixed 値が違う（`placeholder` に「混在」を出す）
 */

/**
 * 表示する内容。`core/CharacterPartFieldRules.js` の typedef `PartFieldView` と同じ内容（二重定義。形を変える場合は両方を揃える）。
 * @typedef {Object} PartFieldGroupView
 * @property {boolean} disabled 欄を押せない見た目にするか
 * @property {PartFieldCellView} x X
 * @property {PartFieldCellView} y Y
 * @property {PartFieldCellView} rotation 角度
 * @property {PartFieldCellView} scaleX 横の倍率
 * @property {PartFieldCellView} scaleY 縦の倍率
 * @property {boolean} aspectLocked 比率の鍵が掛かっているか
 * @property {boolean} flipDisabled 反転のボタンを押せない見た目にするか
 */

/**
 * 利用者の操作を受け取るコールバック。
 * @typedef {Object} CharacterPartTransformGroupActions
 * @property {(field: string, text: string) => boolean} onFieldChange 欄の`change`で呼ばれる（引数：欄の名前・欄の文字列）。
 *   戻り値が`false`（受理されなかった）なら、最後に表示した内容で欄の値を書き戻す
 * @property {() => void} onAspectLockToggle 比率の鍵のボタンが押されたとき呼ばれる
 * @property {(axis: string) => void} onFlip 反転のボタンが押されたとき呼ばれる（引数：反転の軸）
 */

/**
 * 欄の名前（`core/CharacterPartFieldRules.js` の `PART_FIELD` と同じ文字列の二重定義。importを持たない約束のため。形を変える場合は両方を揃える）。
 */
const FIELD_X = 'x';
const FIELD_Y = 'y';
const FIELD_ROTATION = 'rotation';
const FIELD_SCALE_X = 'scaleX';
const FIELD_SCALE_Y = 'scaleY';

/**
 * 反転の軸（`core/CharacterPartTransformRules.js` の `PART_FLIP_AXIS` と同じ文字列の二重定義。形を変える場合は両方を揃える）。
 */
const AXIS_HORIZONTAL = 'horizontal';
const AXIS_VERTICAL = 'vertical';

/** 値が違うときに欄の`placeholder`へ出す文字列。 */
const MIXED_PLACEHOLDER = '混在';

/**
 * キャラクターエディタの「パーツの欄」のまとまりのUI部品。importを持たず、パーツ・選択状態・編集の手順を参照しない。
 * 受け取るのは`render(view)`の表示内容とコンストラクタのコールバックのみ。ベクターエディタの`OptionBarSizeGroup`・`OptionBarTransformGroup`と同じ決まり。
 *
 * ■ 表示の規則
 *   - `disabled`・`aria-pressed`・`placeholder`は`render`のたびに当てる。欄の値は、その欄にフォーカスがある間は書き換えない（打ち込み途中の値が消えないため）。
 *   - 値が違う（混在）の欄は、値を空にして`placeholder`に「混在」を出す。
 *   - 受理されなかったとき・フォーカスが外れたときは最後に表示した内容（`#lastView`）で書き戻す。
 *
 * ■ 操作の通知
 *   - 欄の`change`で`onFieldChange(欄の名前, 欄の文字列)`を呼ぶ。`input`は購読しない（確定は`change`のみ）。
 *   - 比率の鍵の`click`で`onAspectLockToggle()`、反転のボタンの`click`で`onFlip(軸)`を呼ぶ。
 *
 * ■ キー
 *   - 欄・ボタンにキーは割り当てない（反転のキーは`core/KeyboardShortcuts`の表にある）。
 *
 * ■ 出す・隠す
 *   - `setVisible(visible)`でルート要素の`hidden`を切り替える。判定は持たず、渡された値を当てるだけ（出すか隠すかは呼ぶ側が決める）。
 *   - 隠すとき、まとまりの中の要素にフォーカスがあれば先に`blur()`する（確定・書き戻しを隠す前に済ませ、隠れた要素にフォーカスが残るのを防ぐ）。
 */
export class CharacterPartTransformGroup {
    /** @type {Object<string, HTMLInputElement>|null} 欄の名前から欄の要素（配線済みのときのみ） */
    #inputs = null;
    /** @type {HTMLElement|null} */
    #lockButton = null;
    /** @type {HTMLElement|null} */
    #flipHorizontalButton = null;
    /** @type {HTMLElement|null} */
    #flipVerticalButton = null;
    /** @type {boolean} 要素がそろい、配線済みか */
    #wired = false;
    /** @type {HTMLElement|null} まとまりのルート要素（配線済みのときのみ） */
    #groupElement = null;
    /** @type {PartFieldGroupView|null} 最後に表示した内容（書き戻しに使う） */
    #lastView = null;
    /** @type {CharacterPartTransformGroupActions} */
    #actions;

    /**
     * 要素を解決してイベントを配線する。要素が欠ければ`console.warn`して配線しない（以後の`render`は何もしない）。
     * @param {HTMLElement} groupElement まとまりのルート要素（`#character-part-transform-group`）
     * @param {CharacterPartTransformGroupActions} actions 利用者の操作を受け取るコールバック
     * @throws {Error} `onFieldChange`・`onAspectLockToggle`・`onFlip`が関数でないとき
     */
    constructor(groupElement, actions) {
        if (!actions || typeof actions.onFieldChange !== 'function') {
            throw new Error('CharacterPartTransformGroup: actions.onFieldChangeは関数である必要があります。');
        }
        if (typeof actions.onAspectLockToggle !== 'function') {
            throw new Error('CharacterPartTransformGroup: actions.onAspectLockToggleは関数である必要があります。');
        }
        if (typeof actions.onFlip !== 'function') {
            throw new Error('CharacterPartTransformGroup: actions.onFlipは関数である必要があります。');
        }
        this.#actions = actions;

        const find = (id) => (groupElement ? groupElement.querySelector(id) : null);
        const inputs = {
            [FIELD_X]: find('#character-part-x'),
            [FIELD_Y]: find('#character-part-y'),
            [FIELD_ROTATION]: find('#character-part-rotation'),
            [FIELD_SCALE_X]: find('#character-part-scale-x'),
            [FIELD_SCALE_Y]: find('#character-part-scale-y'),
        };
        this.#lockButton = find('#character-part-aspect-lock');
        this.#flipHorizontalButton = find('#character-part-flip-horizontal');
        this.#flipVerticalButton = find('#character-part-flip-vertical');

        if (Object.values(inputs).some((el) => !el) || !this.#lockButton
            || !this.#flipHorizontalButton || !this.#flipVerticalButton) {
            console.warn('CharacterPartTransformGroup: パーツの欄のまとまりの要素が見つかりません。配線しません。');
            return;
        }
        this.#inputs = inputs;
        this.#wire();
        this.#groupElement = groupElement;
        this.#wired = true;
    }

    /**
     * 表示内容を画面へ反映する。配線されていなければ何もしない。
     * @param {PartFieldGroupView} view 表示する内容
     * @returns {void}
     */
    render(view) {
        if (!this.#wired || !view) return;
        this.#lastView = view;
        for (const [field, input] of Object.entries(this.#inputs)) {
            input.disabled = view.disabled;
            if (document.activeElement !== input) {
                this.#writeBack(field);
            }
        }
        this.#lockButton.disabled = view.disabled;
        this.#lockButton.setAttribute('aria-pressed', String(view.aspectLocked));
        this.#flipHorizontalButton.disabled = view.flipDisabled;
        this.#flipVerticalButton.disabled = view.flipDisabled;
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
     * 各要素のイベント（欄の`change`・`blur`、鍵・反転の`click`）を購読する。`input`は購読しない。
     * @returns {void}
     */
    #wire() {
        for (const [field, input] of Object.entries(this.#inputs)) {
            input.addEventListener('change', () => {
                const accepted = this.#actions.onFieldChange(field, input.value);
                if (accepted === false) {
                    this.#writeBack(field);
                }
            });
            input.addEventListener('blur', () => {
                this.#writeBack(field);
            });
        }
        this.#lockButton.addEventListener('click', () => {
            this.#actions.onAspectLockToggle();
        });
        this.#flipHorizontalButton.addEventListener('click', () => {
            this.#actions.onFlip(AXIS_HORIZONTAL);
        });
        this.#flipVerticalButton.addEventListener('click', () => {
            this.#actions.onFlip(AXIS_VERTICAL);
        });
    }

    /**
     * 最後に表示した内容で、欄の値と`placeholder`を書き戻す（フォーカスの有無は見ない）。
     * @param {string} field 欄の名前
     * @returns {void}
     */
    #writeBack(field) {
        const view = this.#lastView;
        if (!view) return;
        const cell = view[field];
        const input = this.#inputs[field];
        if (!cell || !input) return;
        if (input.value !== cell.text) {
            input.value = cell.text;
        }
        const placeholder = cell.mixed ? MIXED_PLACEHOLDER : '';
        if (input.placeholder !== placeholder) {
            input.placeholder = placeholder;
        }
    }
}
