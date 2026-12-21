/**
 * 責務: キャラクターエディタのオプションバーの「アンカーの欄」のまとまり（`#character-anchor-field-group`）の表示と、欄の操作のコールバックへの通知を担う。
 * アンカー・パーツ・選択状態には関与しない。DOM操作専任。まとまりの出す・隠す（`hidden`）も担う。
 */

/**
 * 1つの欄の表示の内容。`core/CharacterAnchorFieldRules.js` の typedef `CharacterAnchorFieldCell` と同じ内容（二重定義。形を変える場合は両方を揃える）。
 * @typedef {Object} CharacterAnchorFieldCellView
 * @property {string} text 欄に出す文字列（アンカーが無いときは空文字）
 */

/**
 * 表示する内容。`core/CharacterAnchorFieldRules.js` の typedef `CharacterAnchorFieldView` と同じ内容（二重定義。形を変える場合は両方を揃える）。
 * @typedef {Object} CharacterAnchorFieldGroupView
 * @property {boolean} disabled 欄を押せない見た目にするか
 * @property {CharacterAnchorFieldCellView} worldX 全体のX
 * @property {CharacterAnchorFieldCellView} worldY 全体のY
 * @property {CharacterAnchorFieldCellView} worldAngle 全体の角度
 * @property {CharacterAnchorFieldCellView} x 相対のX
 * @property {CharacterAnchorFieldCellView} y 相対のY
 * @property {CharacterAnchorFieldCellView} angle 相対の角度
 */

/**
 * 利用者の操作を受け取るコールバック。
 * @typedef {Object} CharacterAnchorFieldGroupActions
 * @property {(field: string, text: string) => boolean} onFieldChange 欄の`change`で呼ばれる（引数：欄の名前・欄の文字列）。
 *   戻り値が`false`（受理されなかった）なら、最後に表示した内容で欄の値を書き戻す
 */

/**
 * 欄の名前（`core/CharacterAnchorFieldRules.js` の `CHARACTER_ANCHOR_FIELD` と同じ文字列の二重定義。importを持たない約束のため。形を変える場合は両方を揃える）。
 */
const CHARACTER_ANCHOR_FIELD_WORLD_X = 'worldX';
const CHARACTER_ANCHOR_FIELD_WORLD_Y = 'worldY';
const CHARACTER_ANCHOR_FIELD_WORLD_ANGLE = 'worldAngle';
const CHARACTER_ANCHOR_FIELD_X = 'x';
const CHARACTER_ANCHOR_FIELD_Y = 'y';
const CHARACTER_ANCHOR_FIELD_ANGLE = 'angle';

/**
 * キャラクターエディタの「アンカーの欄」のまとまりのUI部品。importを持たず、アンカー・パーツ・選択状態・編集の手順を参照しない。
 * 受け取るのは`render(view)`の表示内容とコンストラクタのコールバックのみ。`CharacterPartTransformGroup`と同じ決まり。
 *
 * ■ 表示の規則
 *   - `disabled`は`render`のたびに当てる。欄の値は、その欄にフォーカスがある間は書き換えない（打ち込み途中の値が消えないため）。
 *   - 受理されなかったとき・フォーカスが外れたときは最後に表示した内容（`#lastView`）で書き戻す。
 *
 * ■ 操作の通知
 *   - 欄の`change`で`onFieldChange(欄の名前, 欄の文字列)`を呼ぶ。`input`は購読しない（確定は`change`のみ）。
 *
 * ■ 出す・隠す
 *   - `setVisible(visible)`でルート要素の`hidden`を切り替える。判定は持たず、渡された値を当てるだけ（出すか隠すかは呼ぶ側が決める）。
 *   - 隠すとき、まとまりの中の要素にフォーカスがあれば先に`blur()`する（書き戻しを隠す前に済ませ、隠れた要素にフォーカスが残るのを防ぐ）。
 */
export class CharacterAnchorFieldGroup {
    /** @type {Object<string, HTMLInputElement>|null} 欄の名前から欄の要素（配線済みのときのみ） */
    #inputs = null;
    /** @type {boolean} 要素がそろい、配線済みか */
    #wired = false;
    /** @type {HTMLElement|null} まとまりのルート要素（配線済みのときのみ） */
    #groupElement = null;
    /** @type {CharacterAnchorFieldGroupView|null} 最後に表示した内容（書き戻しに使う） */
    #lastView = null;
    /** @type {CharacterAnchorFieldGroupActions} */
    #actions;

    /**
     * 要素を解決してイベントを配線する。要素が欠ければ`console.warn`して配線しない（以後の`render`は何もしない）。
     * @param {HTMLElement} groupElement まとまりのルート要素（`#character-anchor-field-group`）
     * @param {CharacterAnchorFieldGroupActions} actions 利用者の操作を受け取るコールバック
     * @throws {Error} `onFieldChange`が関数でないとき
     */
    constructor(groupElement, actions) {
        if (!actions || typeof actions.onFieldChange !== 'function') {
            throw new Error('CharacterAnchorFieldGroup: actions.onFieldChangeは関数である必要があります。');
        }
        this.#actions = actions;

        const find = (id) => (groupElement ? groupElement.querySelector(id) : null);
        const inputs = {
            [CHARACTER_ANCHOR_FIELD_WORLD_X]: find('#character-anchor-world-x'),
            [CHARACTER_ANCHOR_FIELD_WORLD_Y]: find('#character-anchor-world-y'),
            [CHARACTER_ANCHOR_FIELD_WORLD_ANGLE]: find('#character-anchor-world-angle'),
            [CHARACTER_ANCHOR_FIELD_X]: find('#character-anchor-x'),
            [CHARACTER_ANCHOR_FIELD_Y]: find('#character-anchor-y'),
            [CHARACTER_ANCHOR_FIELD_ANGLE]: find('#character-anchor-angle'),
        };
        if (Object.values(inputs).some((el) => !el)) {
            console.warn('CharacterAnchorFieldGroup: アンカーの欄のまとまりの要素が見つかりません。配線しません。');
            return;
        }
        this.#inputs = inputs;
        this.#wire();
        this.#groupElement = groupElement;
        this.#wired = true;
    }

    /**
     * 表示内容を画面へ反映する。配線されていなければ何もしない。
     * @param {CharacterAnchorFieldGroupView} view 表示する内容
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
     * 各欄のイベント（`change`・`blur`）を購読する。`input`は購読しない。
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
    }

    /**
     * 最後に表示した内容で、欄の値を書き戻す（フォーカスの有無は見ない）。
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
    }
}
