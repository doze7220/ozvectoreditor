/**
 * 責務：ツールバーのオプションバーの「分割」のまとまり（`#option-split-group`）の「分割」「区間を消す」のボタンの押せる・押せないの表示と、
 * 操作のコールバックへの通知を担う。判定・選択状態には関与しない。DOM操作専任。まとまりの出す・隠す（`hidden`）も担う。
 */

/**
 * 「分割」のまとまりのボタンの押せる・押せない。
 * `shapes/PathSplitRules.js`のtypedef`SplitAvailability`と同じ内容（二重定義。形を変える場合は両方を揃える）。
 * @typedef {Object} SplitAvailability
 * @property {boolean} split 「分割」を押せるか
 * @property {boolean} deleteSegments 「区間を消す」を押せるか
 */

/**
 * 利用者の操作を受け取るコールバック。
 * @typedef {Object} OptionBarSplitGroupActions
 * @property {() => boolean} onSplit 「分割」ボタンの`click`で呼ばれる（戻り値は本部品では使わない）
 * @property {() => boolean} onDeleteSegments 「区間を消す」ボタンの`click`で呼ばれる（戻り値は本部品では使わない）
 */

/**
 * オプションバーの「分割」のまとまり（「分割」「区間を消す」の2つのボタン）のUI部品。importを持たず、判定・選択状態を持たず、
 * VectorModel・図形・PathSplitEditor・分割の規則を参照しない。持つ状態は配線済みかどうかとボタンの参照だけ。
 *
 * ■ まとまりの構成
 *   - ルート要素は自分の`<div id="option-split-group" class="toolbar-group">`。要素はルート要素内の`querySelector('#id')`で解決する。
 *   - 要素は`#option-split-at-vertices`（「分割」）・`#option-delete-segments`（「区間を消す」）。1つでも欠ければ配線しない。
 *   - まとまり1つにUI部品1つを置く分け方に従い、本クラスは角のまとまり（`OptionBarCornerGroup`）の責務に入れない別のUI部品（理由は`OptionBarCornerGroup`の「名前と中身」）。
 *
 * ■ 操作の入口
 *   - 閉じたパスを開く専用のボタン・キーは無く、閉じる専用のボタン・キーも無い。閉じるのは結合（キー`J`・メニューの「結合」）、開くのは「分割」「区間を消す」が兼ねる。
 *   - 「分割」「区間を消す」のボタンにキーは割り当てない（`core/KeyboardShortcuts`の`SHORTCUT_BINDINGS`に無い）。2つの操作は、このまとまりのボタンのほか、メニューの「パス」の「分割」「区間を消す」からも行う（`core/MenuItemRules`の`MENU_DEFINITIONS`）。
 *
 * ■ ボタン
 *   - `click`でコールバックを呼ぶだけ（押せない判定は持たない。`disabled`のボタンは`click`が来ない）。押せる・押せないは`render`で当てる。
 *   - `blur`しない・`aria-pressed`を付けない（`core/FocusKeyYieldRules`が`Space`をパンに使わせ、`Ctrl`なしのショートカットを働かせるため。「直線に」「曲線に」・整列のボタンと同じ）。
 *
 * ■ 出す・隠す
 *   - `setVisible(visible)`でルート要素の`hidden`を切り替える。判定は持たず、渡された値を当てるだけ（出すか隠すかは呼ぶ側が決める）。
 *   - 同じ形の`setVisible`を各まとまりのUI部品が持つ（`palette/`はimportを持たないため）。
 *   - 隠すとき、まとまりの中の要素にフォーカスがあれば先に`blur()`する（`change`・`blur`による確定・書き戻しを隠す前に済ませ、隠れた要素にフォーカスが残ってキーが効かなくなるのを防ぐ）。
 */
export class OptionBarSplitGroup {
    /** @type {HTMLButtonElement|null} 解決済みの「分割」ボタン（配線済みのときのみ） */
    #splitButton = null;
    /** @type {HTMLButtonElement|null} 解決済みの「区間を消す」ボタン（配線済みのときのみ） */
    #deleteButton = null;
    /** @type {boolean} 要素がそろい、配線済みか */
    #wired = false;
    /** @type {HTMLElement|null} まとまりのルート要素（配線済みのときのみ。出す・隠すに使う） */
    #groupElement = null;
    /** @type {OptionBarSplitGroupActions} */
    #actions;

    /**
     * 要素を解決してイベントを配線する。2つのボタンのどちらかが欠ければ`console.warn`して配線しない（以後の`render`は何もしない）。
     * @param {HTMLElement} groupElement 「分割」のまとまりのルート要素（`#option-split-group`）
     * @param {OptionBarSplitGroupActions} actions 利用者の操作を受け取るコールバック
     * @throws {Error} `actions.onSplit`・`actions.onDeleteSegments`のどちらかが関数でないとき
     */
    constructor(groupElement, actions) {
        if (!actions || typeof actions.onSplit !== 'function') {
            throw new Error('OptionBarSplitGroup: actions.onSplitは関数である必要があります。');
        }
        if (typeof actions.onDeleteSegments !== 'function') {
            throw new Error('OptionBarSplitGroup: actions.onDeleteSegmentsは関数である必要があります。');
        }
        this.#actions = actions;

        const splitButton = groupElement ? groupElement.querySelector('#option-split-at-vertices') : null;
        const deleteButton = groupElement ? groupElement.querySelector('#option-delete-segments') : null;
        if (!splitButton || !deleteButton) {
            console.warn('OptionBarSplitGroup: 分割のまとまりの要素が見つからないため、配線しません。');
            return;
        }
        this.#splitButton = splitButton;
        this.#deleteButton = deleteButton;
        splitButton.addEventListener('click', () => {
            this.#actions.onSplit();
        });
        deleteButton.addEventListener('click', () => {
            this.#actions.onDeleteSegments();
        });
        this.#groupElement = groupElement;
        this.#wired = true;
    }

    /**
     * 2つのボタンの押せる・押せないを当てる。配線されていなければ何もしない。
     * @param {SplitAvailability|null|undefined} availability 押せるか（無ければ両方押せない）
     * @returns {void}
     */
    render(availability) {
        if (!this.#wired) return;
        this.#splitButton.disabled = !(availability && availability.split === true);
        this.#deleteButton.disabled = !(availability && availability.deleteSegments === true);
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
}
