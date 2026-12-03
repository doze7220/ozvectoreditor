/**
 * 責務：ツールバーのオプションバーの「角」のまとまり（`#option-corner-group`）の、区間の「直線に」「曲線に」のボタンの押せる・押せないと
 * 「角」のチェックボックスの表示（チェックあり・なし・「−」・押せない）、および操作のコールバックへの通知を担う。角・区間の判定・選択状態には関与しない。DOM操作専任。まとまりの出す・隠す（`hidden`）も担う。
 */

/**
 * 「角」のチェックボックスの表示内容。
 * `shapes/PathCornerRules.js`のtypedef`CornerToggleView`と同じ内容（二重定義。形を変える場合は両方を揃える）。
 * @typedef {Object} CornerToggleView
 * @property {boolean} enabled 押せるか
 * @property {boolean} checked チェックありか（`mixed`が真のときは見た目に使わない）
 * @property {boolean} mixed 角となめらかが混ざっているか（「−」の見た目）
 */

/**
 * 区間の切り替えのボタン（「直線に」「曲線に」）の押せる・押せない。
 * `shapes/PathSegmentKindRules.js`のtypedef`SegmentSwitchAvailability`と同じ内容（二重定義。形を変える場合は両方を揃える）。
 * @typedef {Object} SegmentSwitchAvailability
 * @property {boolean} toLine 「直線に」を押せるか
 * @property {boolean} toCurve 「曲線に」を押せるか
 */

/**
 * 利用者の操作を受け取るコールバック。
 * @typedef {Object} OptionBarCornerGroupActions
 * @property {() => boolean} onCornerToggle チェックボックスの`change`で呼ばれる（戻り値は本部品では使わない）
 * @property {() => boolean} onSegmentToLine 「直線に」ボタンの`click`で呼ばれる（戻り値は本部品では使わない）
 * @property {() => boolean} onSegmentToCurve 「曲線に」ボタンの`click`で呼ばれる（戻り値は本部品では使わない）
 */

/**
 * オプションバーの「角」のまとまり（区間の切り替えの2つのボタンと「角」のチェックボックス）のUI部品。importを持たず、判定・選択状態を持たず、VectorModel・図形・PathCornerEditor・角の規則を参照しない。
 * 持つ状態は最後に表示した内容（`#lastView`）だけ。
 *
 * ■ 名前と中身
 *   - 名前は`Corner`だが、中身は「角」のチェックボックスと区間の切り替えの2つのボタン。オプションバーはまとまり（`.toolbar-group`）ごとにUI部品を1つ持つため、
 *     区間の切り替えのボタンも同じ角のまとまりに置き、本クラスが担う。まとまりの一部だけを別のUI部品にすると、ルート要素を2つの部品が分け合うことになり分け方が崩れる。
 *
 * ■ 操作の入口
 *   - 区間の「直線に」「曲線に」と角の切り替えは、このまとまりの2つのボタンとチェックボックスだけが入口。`core/KeyboardShortcuts`の`SHORTCUT_BINDINGS`にキーの割り当ては無く、
 *     `core/MenuItemRules`の`MENU_DEFINITIONS`にも項目は無い。
 *
 * ■ まとまりの構成
 *   - ルート要素は自分の`<div id="option-corner-group" class="toolbar-group">`。要素はルート要素内の`querySelector('#id')`で解決する。
 *   - 要素は`#option-corner-toggle`（チェックボックス）・`#option-segment-to-line`（「直線に」）・`#option-segment-to-curve`（「曲線に」）。1つでも欠ければ配線しない。
 *   - チェックボックスとラベルはまとまりの中では常にDOMに置く（押せないときは`disabled`）。まとまり自体の出す・隠すのは`setVisible`による。
 *
 * ■ 区間の切り替えのボタン
 *   - `click`でコールバックを呼ぶだけ（押せない判定は持たない。`disabled`のボタンは`click`が来ない）。押せる・押せないは`renderSegmentSwitch`で当てる。
 *   - `blur`しない・`aria-pressed`を付けない（`core/FocusKeyYieldRules`が`Space`をパンに使わせ、`Ctrl`なしのショートカットを働かせるため。整列のボタンと同じ）。
 *   - `blur`しないので、ボタンにフォーカスがある間に`Enter`を押すと、押せるときだけもう一度切り替わる（整列・分割のボタンと同じふるまいで、不具合ではない。チェックボックスは`Space`を譲るため`blur`が要る点が違う）。
 *
 * ■ `change`のあとの処理
 *   - ブラウザは`change`の前に`checked`を反転し`indeterminate`を外す。受理されれば`model.onChange`の経路で`render`が先に呼ばれて正しい内容になるが、
 *     受理されない（ドラッグ中・変わる点が無い）と`render`が来ず反転した見た目が残るため、コールバックの後に最後の表示内容を当て直す。
 *   - 続けて`blur()`する。フォーカスが残ると、`core/FocusKeyYieldRules`が`Space`をチェックボックスに譲り（パンできず、意図せず切り替わる）、
 *     `Ctrl`なしのショートカット（`V`・`A`・矢印の微調整等）を止めてしまうため。
 *   - `Tab`でフォーカスして`Space`で切り替えた場合も、切り替え後にフォーカスが外れる。外れた後の`Tab`は左右のパネルを隠す/出す（`SHORTCUT_BINDINGS`の`toggleFloatWindows`）だけで、チェックボックスへは戻らない。
 *
 * ■ 出す・隠す
 *   - `setVisible(visible)`でルート要素の`hidden`を切り替える。判定は持たず、渡された値を当てるだけ（出すか隠すかは呼ぶ側が決める）。
 *   - 同じ形の`setVisible`を各まとまりのUI部品が持つ（`palette/`はimportを持たないため）。
 *   - 隠すとき、まとまりの中の要素にフォーカスがあれば先に`blur()`する（`change`・`blur`による確定・書き戻しを隠す前に済ませ、隠れた要素にフォーカスが残ってキーが効かなくなるのを防ぐ）。
 */
export class OptionBarCornerGroup {
    /** @type {HTMLInputElement|null} 解決済みのチェックボックス（配線済みのときのみ） */
    #checkbox = null;
    /** @type {HTMLButtonElement|null} 解決済みの「直線に」ボタン（配線済みのときのみ） */
    #toLineButton = null;
    /** @type {HTMLButtonElement|null} 解決済みの「曲線に」ボタン（配線済みのときのみ） */
    #toCurveButton = null;
    /** @type {boolean} 要素がそろい、配線済みか */
    #wired = false;
    /** @type {HTMLElement|null} まとまりのルート要素（配線済みのときのみ。出す・隠すに使う） */
    #groupElement = null;
    /** @type {OptionBarCornerGroupActions} */
    #actions;
    /** @type {CornerToggleView|null|undefined} 最後に表示した内容 */
    #lastView = null;

    /**
     * 要素を解決してイベントを配線する。3要素（チェックボックス・「直線に」・「曲線に」）のどれか1つでも欠ければ`console.warn`して配線しない（以後の`render`・`renderSegmentSwitch`は何もしない）。
     * @param {HTMLElement} groupElement 「角」のまとまりのルート要素（`#option-corner-group`）
     * @param {OptionBarCornerGroupActions} actions 利用者の操作を受け取るコールバック
     * @throws {Error} `actions.onCornerToggle`・`actions.onSegmentToLine`・`actions.onSegmentToCurve`のどれかが関数でないとき
     */
    constructor(groupElement, actions) {
        if (!actions || typeof actions.onCornerToggle !== 'function') {
            throw new Error('OptionBarCornerGroup: actions.onCornerToggleは関数である必要があります。');
        }
        if (typeof actions.onSegmentToLine !== 'function') {
            throw new Error('OptionBarCornerGroup: actions.onSegmentToLineは関数である必要があります。');
        }
        if (typeof actions.onSegmentToCurve !== 'function') {
            throw new Error('OptionBarCornerGroup: actions.onSegmentToCurveは関数である必要があります。');
        }
        this.#actions = actions;

        const checkbox = groupElement ? groupElement.querySelector('#option-corner-toggle') : null;
        const toLineButton = groupElement ? groupElement.querySelector('#option-segment-to-line') : null;
        const toCurveButton = groupElement ? groupElement.querySelector('#option-segment-to-curve') : null;
        if (!checkbox || !toLineButton || !toCurveButton) {
            console.warn('OptionBarCornerGroup: 角のまとまりの要素が見つからないため、配線しません。');
            return;
        }
        this.#checkbox = checkbox;
        this.#toLineButton = toLineButton;
        this.#toCurveButton = toCurveButton;
        checkbox.addEventListener('change', () => {
            this.#actions.onCornerToggle();
            this.#applyView(this.#lastView);
            checkbox.blur();
        });
        toLineButton.addEventListener('click', () => {
            this.#actions.onSegmentToLine();
        });
        toCurveButton.addEventListener('click', () => {
            this.#actions.onSegmentToCurve();
        });
        this.#groupElement = groupElement;
        this.#wired = true;
    }

    /**
     * チェックボックスの表示（押せる/押せない・チェック・「−」）を当てる。配線されていなければ何もしない。
     * @param {CornerToggleView|null|undefined} view 表示内容（無ければ押せない・チェックなし）
     * @returns {void}
     */
    render(view) {
        if (!this.#wired) return;
        this.#lastView = view;
        this.#applyView(view);
    }

    /**
     * 区間の切り替えの2つのボタンの押せる・押せないを当てる。配線されていなければ何もしない。
     * @param {SegmentSwitchAvailability|null|undefined} availability 押せるか（無ければ両方押せない）
     * @returns {void}
     */
    renderSegmentSwitch(availability) {
        if (!this.#wired) return;
        this.#toLineButton.disabled = !(availability && availability.toLine === true);
        this.#toCurveButton.disabled = !(availability && availability.toCurve === true);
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
     * 表示内容をチェックボックスへ当てる。
     * @param {CornerToggleView|null|undefined} view 表示内容
     * @returns {void}
     */
    #applyView(view) {
        if (!this.#wired) return;
        const checkbox = this.#checkbox;
        checkbox.disabled = !(view && view.enabled === true);
        checkbox.indeterminate = view?.mixed === true;
        checkbox.checked = view?.checked === true && view?.mixed !== true;
    }
}
