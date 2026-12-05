/**
 * 責務：ツールバーのオプションバーの「スタイル」のまとまり（`#option-style-group`）の表示と、利用者の操作（線・塗りのON/OFF、太さ、色）のコールバックへの通知を担う。
 * 図形データ・選択状態には関与しない。DOM操作専任。まとまりの出す・隠す（`hidden`）も担う。
 */

/**
 * 色の欄に重ねる表示（覆いと斜線、`title`）の種類。
 * @typedef {'' | 'mixed' | 'unsupported'} OptionBarColorNote
 */

/**
 * 線または塗りの表示内容。
 * @typedef {Object} OptionBarColorView
 * @property {boolean|null} enabled 有無（`null`はそろっていない＝ON/OFFのボタンの`aria-pressed="mixed"`）
 * @property {string} color 色見本にそのまま入れる`#rrggbb`または`#rrggbbaa`（小文字）
 * @property {OptionBarColorNote} colorNote 色の欄に重ねる表示（覆いと斜線、`title`）の種類
 * @property {boolean} disabled ON/OFFのボタンと色の欄を無効にするか
 */

/**
 * オプションバーのスタイルのまとまりに表示する内容。`edit/StylePanelRules.js`のtypedef`StylePanelView`のうち本部品が読むキーの部分型（二重定義。`fillSettings`は`swatchGradient`・`opensPanel`だけを持つ。形を変える場合は両方を揃える）。
 * @typedef {Object} StylePanelView
 * @property {OptionBarColorView} stroke 線の表示内容
 * @property {number|null} strokeWidth 線の太さ（`null`は混在）
 * @property {OptionBarColorView} fill 塗りの表示内容
 * @property {Object} strokeOptions 線の設定の小パネルの選択の欄ごとの表示（本部品は読まない。小パネルの部品`palette/StrokeSettingsPanel.js`が読む）
 * @property {{swatchGradient: ({type: 'linear'|'radial', startColor: string, endColor: string}|null), opensPanel: boolean}} fillSettings
 *   塗りの設定の表示（本部品が読むのは`swatchGradient`＝塗りの色の欄の見本のグラデーション（`null`は単色の見本）と、
 *   `opensPanel`＝塗りの色の欄を押したとき塗りの設定の小パネルを開くか、だけ。残りは小パネルの部品`palette/FillSettingsPanel.js`が読む）
 */

/**
 * 利用者の操作を受け取るコールバック群。5つとも関数であること。
 * @typedef {Object} OptionBarStyleGroupActions
 * @property {() => void} onStrokeToggle 線のON/OFFのボタンの`click`で呼ばれる（「押された」ことだけを通知する。引数なし）
 * @property {() => void} onFillToggle 塗りのON/OFFのボタンの`click`で呼ばれる（「押された」ことだけを通知する。引数なし）
 * @property {(value: string) => boolean} onStrokeWidthChange 太さの欄の`change`（`Enter`・欄から出たとき・矢印の操作）で呼ばれる（引数：欄の文字列）。
 *   戻り値が`false`（受理されなかった）なら、最後に表示した内容で欄の値を書き戻す
 * @property {(target: 'stroke'|'fill', anchorElement: HTMLElement) => void} onColorOpen 色の欄（`<button>`）の`click`で呼ばれる
 *   （引数：色の項目、押した`<button>`。小窓を開く位置の手がかりになる）。塗りの色の欄は、`fillSettings.opensPanel`が真のときは呼ばれない（`onFillSettingsOpen`が呼ばれる）
 * @property {() => void} onFillSettingsOpen 塗りの色の欄の`click`で、最後に表示した内容の`fillSettings.opensPanel`が`true`のときに呼ばれる（塗りの設定の小パネルを開くため。引数なし）
 */

/** 色の欄の`title`の文言（`target`→`colorNote`→文字列。唯一の定義箇所）。 */
const COLOR_TITLE_TEXT = Object.freeze({
    stroke: Object.freeze({
        '': '線の色',
        mixed: '線の色（混在）',
        unsupported: '線の色（表示できない色）'
    }),
    fill: Object.freeze({
        '': '塗りの色',
        mixed: '塗りの色（混在）',
        unsupported: '塗りの色（表示できない色）'
    })
});

/** 太さが混在のときの`placeholder`の文言（唯一の定義箇所）。 */
const STROKE_WIDTH_MIXED_PLACEHOLDER = '混在';

/**
 * オプションバーの「スタイル」のまとまりのUI部品。importを持たず、VectorModel・図形データ・選択状態・ShapeStyleEditorを参照しない。
 * 受け取るのは`render(view)`の表示内容とコンストラクタのコールバックのみ。
 * 色の欄は色見本の`<button>`で、押すと`onColorOpen`を知らせるだけ（小窓は持たない。半透明の色は市松模様の上に重ねて見せる）。
 * オプションバーに「選択中：n個」「次に描く図形」の表示は無い。
 *
 * ■ まとまりの構成
 *   - オプションバーはまとまりごとにUI部品を1つ持つ。本クラスのルート要素は自分の`<div id="option-style-group" class="toolbar-group">`。
 *   - 要素はルート要素内の`querySelector('#id')`で解決する。後からまとまりを足しても、本クラスは変えない。
 *   - 塗りのON/OFFのボタンと色の欄の無効表示は、各要素の`disabled`属性で行う。
 *
 * ■ 表示の規則
 *   - ON/OFFのボタンは`aria-pressed`で状態を表す（ON＝`"true"`・OFF＝`"false"`・そろっていない＝`"mixed"`）。見た目はCSSが`aria-pressed`の値で決める。
 *     状態の持ち方は`aria-pressed`だけで、`.active`は併用しない。
 *   - 色の欄は`<button>`で、中の色見本の`style.backgroundColor`へ`color`を入れる（市松模様の上に重なり、半透明の色は下の市松模様が透ける）。
 *     色の欄とそれを包む要素の`data-color-note`・`title`を`colorNote`から決める（覆いと斜線の見た目はCSSが`data-color-note`で決める）。
 *   - 塗りの色の欄の見本：`fillSettings.swatchGradient`があれば`backgroundColor`を`transparent`・`backgroundImage`を線形は`linear-gradient(to right, 始まり, 終わり)`・
 *     円形は`radial-gradient(circle, 始まり, 終わり)`にし、無ければ`backgroundImage`を空にして今のとおり`backgroundColor`だけを入れる。線の色の欄は変わらない。
 *   - 塗りの色の欄の押下：最後に表示した内容の`fillSettings.opensPanel`が`true`なら`onFillSettingsOpen()`、それ以外は`onColorOpen('fill', 押した要素)`（規則の結果を当てるだけ）。
 *   - 色の欄のキーの扱い：色の欄は`aria-pressed`を持たない普通の`<button>`で、`core/FocusKeyYieldRules.js`の判定は変えていないので、
 *     オプションバーのほかの普通のボタン（反転・整列）と同じ扱いになる。`Enter`＝小窓を開く（ボタンの標準の押下）、
 *     `Space`＝Spaceのパン（`InputTracker`がSpaceの`keyup`を`preventDefault()`するのでボタンは押されない）、ショートカット＝働く。
 *   - 太さの欄は、フォーカスがある間は値を書き換えない（`model.onChange`の経路で`render`が呼ばれても、打ち込み途中の値が消えないようにするため）。
 *     受理されなかったとき・フォーカスが外れたときは最後に表示した内容で書き戻す。
 *
 * ■ 出す・隠す
 *   - `setVisible(visible)`でルート要素の`hidden`を切り替える。判定は持たず、渡された値を当てるだけ（出すか隠すかは呼ぶ側が決める）。
 *   - 同じ形の`setVisible`を各まとまりのUI部品が持つ（`palette/`はimportを持たないため）。
 *   - 隠すとき、まとまりの中の要素にフォーカスがあれば先に`blur()`する（`change`・`blur`による確定・書き戻しを隠す前に済ませ、隠れた要素にフォーカスが残ってキーが効かなくなるのを防ぐ）。
 */
export class OptionBarStyleGroup {
    /** @type {HTMLButtonElement|null} */
    #strokeToggle = null;
    /** @type {HTMLButtonElement|null} */
    #strokeColor = null;
    /** @type {HTMLElement|null} 線の色見本 */
    #strokeColorSwatch = null;
    /** @type {HTMLElement|null} 線の色の欄を包む要素 */
    #strokeColorFrame = null;
    /** @type {HTMLButtonElement|null} */
    #fillToggle = null;
    /** @type {HTMLButtonElement|null} */
    #fillColor = null;
    /** @type {HTMLElement|null} 塗りの色見本 */
    #fillColorSwatch = null;
    /** @type {HTMLElement|null} 塗りの色の欄を包む要素 */
    #fillColorFrame = null;
    /** @type {HTMLInputElement|null} */
    #strokeWidth = null;
    /** @type {boolean} 要素がそろい、配線済みか */
    #wired = false;
    /** @type {HTMLElement|null} まとまりのルート要素（配線済みのときのみ。出す・隠すに使う） */
    #groupElement = null;
    /** @type {StylePanelView|null} 最後に表示した内容（太さの欄の書き戻しに使う） */
    #lastView = null;
    /** @type {OptionBarStyleGroupActions} */
    #actions;

    /**
     * 要素を解決してイベントを配線する。要素が1つでも欠ければ`console.warn`して配線しない（以後の`render`は何もしない）。
     * @param {HTMLElement} groupElement スタイルのまとまりのルート要素（`#option-style-group`）
     * @param {OptionBarStyleGroupActions} actions 利用者の操作を受け取るコールバック群
     * @throws {Error} コールバックのいずれかが関数でないとき
     */
    constructor(groupElement, actions) {
        const names = [
            'onStrokeToggle',
            'onFillToggle',
            'onStrokeWidthChange',
            'onColorOpen',
            'onFillSettingsOpen'
        ];
        for (const name of names) {
            if (!actions || typeof actions[name] !== 'function') {
                throw new Error(`OptionBarStyleGroup: actions.${name}は関数である必要があります。`);
            }
        }
        this.#actions = actions;

        const find = (id) => (groupElement ? groupElement.querySelector(id) : null);
        this.#strokeToggle = find('#option-stroke-toggle');
        this.#strokeColor = find('#option-stroke-color');
        this.#strokeColorSwatch = find('#option-stroke-color-swatch');
        this.#strokeColorFrame = find('#option-stroke-color-frame');
        this.#fillToggle = find('#option-fill-toggle');
        this.#fillColor = find('#option-fill-color');
        this.#fillColorSwatch = find('#option-fill-color-swatch');
        this.#fillColorFrame = find('#option-fill-color-frame');
        this.#strokeWidth = find('#option-stroke-width');

        const elements = [
            this.#strokeToggle, this.#strokeColor, this.#strokeColorSwatch, this.#strokeColorFrame,
            this.#fillToggle, this.#fillColor, this.#fillColorSwatch, this.#fillColorFrame,
            this.#strokeWidth
        ];
        if (elements.some((element) => !element)) {
            console.warn('OptionBarStyleGroup: スタイルのまとまりの要素が見つかりません。配線しません。');
            return;
        }
        this.#wire();
        this.#groupElement = groupElement;
        this.#wired = true;
    }

    /**
     * 表示内容を画面へ反映する。配線されていなければ何もしない。
     * @param {StylePanelView} view 表示する内容
     * @returns {void}
     */
    render(view) {
        if (!this.#wired || !view) return;
        this.#lastView = view;

        OptionBarStyleGroup.#renderToggle(this.#strokeToggle, view.stroke);
        OptionBarStyleGroup.#renderToggle(this.#fillToggle, view.fill);
        OptionBarStyleGroup.#renderColor(this.#strokeColor, this.#strokeColorSwatch, this.#strokeColorFrame, 'stroke', view.stroke);
        OptionBarStyleGroup.#renderColor(this.#fillColor, this.#fillColorSwatch, this.#fillColorFrame, 'fill', view.fill);
        OptionBarStyleGroup.#renderFillSwatchGradient(this.#fillColorSwatch, view.fillSettings?.swatchGradient ?? null);

        if (document.activeElement !== this.#strokeWidth) {
            this.#writeBackStrokeWidth();
        }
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
     * 各要素のイベントを購読する。
     * @returns {void}
     */
    #wire() {
        const actions = this.#actions;
        this.#strokeToggle.addEventListener('click', () => actions.onStrokeToggle());
        this.#fillToggle.addEventListener('click', () => actions.onFillToggle());

        this.#strokeWidth.addEventListener('change', () => {
            const accepted = actions.onStrokeWidthChange(this.#strokeWidth.value);
            if (accepted === false) {
                this.#writeBackStrokeWidth();
            }
        });
        this.#strokeWidth.addEventListener('blur', () => {
            this.#writeBackStrokeWidth();
        });

        const colorButtons = [
            { element: this.#strokeColor, target: 'stroke' },
            { element: this.#fillColor, target: 'fill' }
        ];
        for (const { element, target } of colorButtons) {
            element.addEventListener('click', () => {
                if (target === 'fill' && this.#lastView?.fillSettings?.opensPanel === true) {
                    actions.onFillSettingsOpen();
                    return;
                }
                actions.onColorOpen(target, element);
            });
        }
    }

    /**
     * 最後に表示した内容で太さの欄の値と`placeholder`を書き戻す（フォーカスの有無は見ない）。
     * @returns {void}
     */
    #writeBackStrokeWidth() {
        const view = this.#lastView;
        if (!view) return;
        if (view.strokeWidth === null) {
            this.#strokeWidth.value = '';
            this.#strokeWidth.placeholder = STROKE_WIDTH_MIXED_PLACEHOLDER;
        } else {
            this.#strokeWidth.value = String(view.strokeWidth);
            this.#strokeWidth.placeholder = '';
        }
    }

    /**
     * ON/OFFのボタンの表示を反映する（`aria-pressed`と`disabled`）。
     * @param {HTMLButtonElement} button 対象のボタン
     * @param {OptionBarColorView} colorView 線または塗りの表示内容
     * @returns {void}
     */
    static #renderToggle(button, colorView) {
        let pressed = 'false';
        if (colorView.enabled === true) {
            pressed = 'true';
        } else if (colorView.enabled === null) {
            pressed = 'mixed';
        }
        button.setAttribute('aria-pressed', pressed);
        button.disabled = colorView.disabled;
    }

    /**
     * 塗りの色の欄の見本へグラデーションを当てる（`#renderColor`の後に呼ぶ）。`null`なら`backgroundImage`を空にして単色の見本のまま（`backgroundColor`は`#renderColor`が入れた値）。
     * @param {HTMLElement} swatchElement 塗りの色見本
     * @param {{type: 'linear'|'radial', startColor: string, endColor: string}|null} gradient 見本のグラデーション（`null`は単色）
     * @returns {void}
     */
    static #renderFillSwatchGradient(swatchElement, gradient) {
        if (!gradient) {
            swatchElement.style.backgroundImage = '';
            return;
        }
        const shape = gradient.type === 'radial' ? 'radial-gradient(circle' : 'linear-gradient(to right';
        swatchElement.style.backgroundColor = 'transparent';
        swatchElement.style.backgroundImage = `${shape}, ${gradient.startColor}, ${gradient.endColor})`;
    }

    /**
     * 色の欄の色見本の色と、色の欄・それを包む要素の`disabled`・`data-color-note`・`title`を反映する。
     * @param {HTMLButtonElement} button 色の欄
     * @param {HTMLElement} swatchElement 色の欄の中の色見本（市松模様の上に重なる）
     * @param {HTMLElement} frameElement 色の欄を包む要素（`data-color-note`を持つ）
     * @param {'stroke'|'fill'} target 色の項目
     * @param {OptionBarColorView} colorView 線または塗りの表示内容
     * @returns {void}
     */
    static #renderColor(button, swatchElement, frameElement, target, colorView) {
        swatchElement.style.backgroundColor = colorView.color;
        button.disabled = colorView.disabled;
        frameElement.setAttribute('data-color-note', colorView.colorNote);
        const titles = COLOR_TITLE_TEXT[target];
        button.title = titles[colorView.colorNote] ?? titles[''];
    }
}
