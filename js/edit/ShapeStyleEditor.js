/**
 * 責務: オプションバーでの変更とスタイルをまとめて当てる入口（`D`・スポイト）を、選択中で変えられる図形（塗りは塗れる形だけ。複合パスの中の図形は一番下の図形へ）と
 * 直前に使った値へ反映する編集操作と、ピッカー操作中の記録の確定、オプションバーが覚えている色の保持を担う。DOMに触れない。
 */
import { resolveStyleTargets } from '../core/CompoundPathRules.js';
import { buildStylePanelView, nextEnabledOnToggle, parseStrokeWidthInput, RESET_COLORS_STYLE, toColorInputValue } from './StylePanelRules.js';

/**
 * 色の項目（線・塗り）ごとの対応表。項目による分岐はこの表引きで行う。
 * `shapeKey`は図形の共通プロパティ名（直前に使った値の色のキーも同じ名前。項目を足すときは`VectorModel`の`updateNewShapeStyle`が受理するキー（`NewShapeStyle`）とそろえる）、`enabledKey`は直前に使った値の有無のキー、
 * `selectTargets`は読み替えた反映先（`#styleTargets()`の結果）から反映の対象を選ぶ関数（線は`shapes`、塗りは`fillShapes`）。
 * @type {Readonly<Record<string, {shapeKey: string, enabledKey: string, selectTargets: (targets: {shapes: object[], fillShapes: object[]}) => object[]}>>}
 */
const COLOR_ITEMS = Object.freeze({
    stroke: Object.freeze({
        shapeKey: 'strokeColor',
        enabledKey: 'strokeEnabled',
        selectTargets: (targets) => targets.shapes
    }),
    fill: Object.freeze({
        shapeKey: 'fillColor',
        enabledKey: 'fillEnabled',
        selectTargets: (targets) => targets.fillShapes
    })
});

/**
 * ピッカー操作中の記録（確定するまで履歴に記録せず、図形へ反映した色と開始時の色を保持する）。
 * @typedef {Object} ColorPreview
 * @property {string} target - 色の項目（`'stroke'`・`'fill'`）
 * @property {Array<{shape: object, original: (string|null)}>} entries - 反映した図形のインスタンスと開始時の色
 * @property {string} color - 最後に反映した色（`#rrggbb`）
 */

/**
 * オプションバーでの変更と、スタイルをまとめて当てる入口（`applyStyle`・`resetColors`。`D`・スポイトが使う）を反映する編集操作のクラス。
 * 図形への反映の対象は「選択中で変えられる図形」（`model.getEditableSelectedShapes()`。隠れてもロックされてもいない図形）を`resolveStyleTargets`で読み替えたもの（複合パスの中の図形は、その複合パスの一番下の図形1つに読み替え、一番下の図形は塗りの対象にもなる。一番下がロックされた複合パスの分は外す）だけ。選択中の図形が変えられないものだけのときは、選択が無いときと同じ（直前に使った値だけが変わり、記録しない。オプションバーの表示も選択なしと同じ）。
 * 識別子の「Panel」の意味は`StylePanelRules`の先頭を見る。テスト名（`test/edit/ShapeStyleEditor.test.js`）の「パネル」「パネルが覚えている色」は、オプションバー・「オプションバーが覚えている色」（`#rememberedColors`）のこと。
 * 依存の制約：importは`../core/CompoundPathRules.js`の`resolveStyleTargets`（`edit/ → core/`の状態を持たない規則）と`./StylePanelRules.js`のみ。`model`（`getShapes`・`getEditableSelectedShapes`・`getCompoundPaths`・`getNewShapeStyle`・`updateNewShapeStyle`・`updateShapeStyles`だけを使う）と
 * `editRecorder`（`beginEdit()`・`commitEdit()`）は注入で受け取る。知らないこと：DOM・図形種別の分岐・操作モード・`InputTracker`。
 * 図形の共通プロパティのスタイル3つ（`strokeColor`・`strokeWidth`・`fillColor`）は読むが、書き換えは`model.updateShapeStyles`へ渡すだけ。
 * 前提：ドラッグ中（`isDragging()`）を判定しない。判定すると太さの欄に打ち込んで`Enter`を押さずにキャンバスを押したときに入力が失われるため
 * （閾値以前・パン中は編集操作が開いていないので対は崩れない。編集操作が開いている閾値超過後の左ドラッグ中は、キャンバスの押下でオプションバーの部品がフォーカスを失うため通常は起こらない。`Tab`でフォーカスを移して操作した場合だけ対が崩れ得る。
 * そのとき`beginEdit()`がドラッグの前の状態を上書きし（`console.warn`）、その後のドラッグの`commitEdit()`は対を失って記録されず、ドラッグ前の位置へは取り消しで戻れなくなる。アプリは停止せず、対処していない）。
 * ピッカー操作中の記録の方式：`input`の間は編集操作を開かずに図形へ反映し、確定のときに開始時の色へ戻して
 * `beginEdit()` → 最後の色 → `commitEdit()`の1件として記録する（編集操作を開いたままにしないため、他の操作と対が崩れない）。
 * 確定の契機は`commitColor`・`finishColorPreview`、および他の変更メソッドの冒頭。反映した図形が入れ替わっていれば記録せず捨てる。
 * 確定前に他の操作が起きた場合：`blur`・`keydown`の来ない操作（フォーカスを移さないボタンの押下、非同期に終わった読み込みによるキャンバスの切り替え）が確定の前に起きると、
 * ピッカーで入れた色は他の操作のスナップショットに含まれる、または図形が入れ替わってその色の変化が履歴に残らないことがある（`console.warn`は出ず、停止しない）。
 * ブラウザによっては1回のピッカーの操作が複数件の入力に分かれるため、確定前の入力の間に他の操作が入りうる。その例として、色の欄のピッカーを開いたまま（確定前に）外枠のハンドルで拡大縮小・回転すると、選んだ図形が入れ替わるため、その色の変化は記録されず捨てられる（通常のマウス操作では起こりにくく、対処していない）。
 * `getPanelView()`はオプションバーが覚えている色を更新するため、表示の同期とこのクラスの内部からだけ呼ぶ。
 * 直前に使った値（`model.updateNewShapeStyle`）を更新するのは本クラスだけ（`js/`の中の呼び出し元は本クラスのみで、`VectorModel`の中にも別の更新経路は無い）。
 * 持たないもの：直前に使った値の保存（作業データ・ブラウザの保存先に入れない）とキャンバスごとの既定の色、透明度、独自のカラーピッカー（色の欄はブラウザ標準の`<input type="color">`）。
 */
export class ShapeStyleEditor {
    /** @type {object} */
    #model;
    /** @type {{beginEdit: function(): void, commitEdit: function(): boolean}} */
    #editRecorder;
    /** @type {{stroke: string, fill: string}} オプションバーが覚えている色（色の欄に最後に表示した色） */
    #rememberedColors;
    /** @type {ColorPreview|null} ピッカー操作中の記録 */
    #preview = null;

    /**
     * @param {Object} deps - 依存
     * @param {object} deps.model - `getShapes`・`getEditableSelectedShapes`・`getCompoundPaths`・`getNewShapeStyle`・`updateNewShapeStyle`・`updateShapeStyles`を持つモデル（`VectorModel`）
     * @param {{beginEdit: function(): void, commitEdit: function(): boolean}} deps.editRecorder - 編集操作の記録先（`HistoryManager`）
     */
    constructor({ model, editRecorder }) {
        this.#model = model;
        this.#editRecorder = editRecorder;
        const style = model.getNewShapeStyle();
        this.#rememberedColors = { stroke: style.strokeColor, fill: style.fillColor };
    }

    /**
     * オプションバーに出す内容を求め、色の欄に表示する色（`stroke.color`・`fill.color`）をオプションバーが覚えている色にする。
     * 表示の同期（`model.onChange`）とこのクラスの内部からだけ呼ぶこと。直前に使った値・図形は変えない。
     * 同じ状態なら何度呼んでも結果は同じ（覚えている色は、色が決まらない項目で直前の表示を保つためだけに使う）。
     * @returns {import('./StylePanelRules.js').StylePanelView} オプションバーに出す内容
     */
    getPanelView() {
        const targets = this.#styleTargets();
        const view = buildStylePanelView({
            selectedShapes: targets.shapes,
            fillableShapes: targets.fillShapes,
            newShapeStyle: this.#model.getNewShapeStyle(),
            rememberedColors: { ...this.#rememberedColors }
        });
        this.#rememberedColors = { stroke: view.stroke.color, fill: view.fill.color };
        return view;
    }

    /**
     * 線の有無を変える。線を「なし」にした結果の見えない図形（何も描かれない図形）も受け付ける。
     * @param {boolean} enabled - 線ありか
     * @returns {boolean} 受理したか
     */
    setStrokeEnabled(enabled) {
        return this.#setEnabled('stroke', enabled);
    }

    /**
     * 塗りの有無を変える。選択中で変えられる図形があるのに塗れる形が1つも無ければ何もせず`false`。
     * @param {boolean} enabled - 塗りありか
     * @returns {boolean} 受理したか
     */
    setFillEnabled(enabled) {
        return this.#setEnabled('fill', enabled);
    }

    /**
     * 線の有無を切り替える（ON→OFF、OFF・そろっていない→ON）。
     * @returns {boolean} 受理したか
     */
    toggleStrokeEnabled() {
        return this.#toggleEnabled('stroke');
    }

    /**
     * 塗りの有無を切り替える。選択中で変えられる図形があるのに塗れる形が無ければ何もせず`false`。
     * @returns {boolean} 受理したか
     */
    toggleFillEnabled() {
        return this.#toggleEnabled('fill');
    }

    /**
     * 線の太さを変える（線なしの図形を含む選択中で変えられる全図形、対象の図形が無ければ直前に使った値だけ）。
     * @param {string} text - 太さの入力（`<input type="number">`の`value`の形）
     * @returns {boolean} 受理したか（`parseStrokeWidthInput`が`null`なら`false`）
     */
    setStrokeWidth(text) {
        this.#finishPreview();
        const width = parseStrokeWidthInput(text);
        if (width === null) {
            return false;
        }
        const shapes = this.#styleTargets().shapes;
        if (shapes.length > 0) {
            this.#recordEdit(() => {
                this.#model.updateShapeStyles(shapes.map((shape) => ({ id: shape.id, style: { strokeWidth: width } })));
            });
        }
        this.#model.updateNewShapeStyle({ strokeWidth: width });
        return true;
    }

    /**
     * スタイル（線の色・塗りの色・線の太さ）をまとめて当てる入口（`D`・スポイトが使う）。
     * 冒頭でピッカー操作中の記録を確定する。`style`が自身のプロパティとして持つ項目だけを当て、値の検証・変換はしない
     * （スポイトの「そのまま写す」ため。オプションバー由来の値は既存のメソッドが検証済み）。
     * 選択中で変えられる図形があれば、当てる項目（線の色・太さは全図形、塗りの色は塗れる形だけ）を1件の編集操作で反映する
     * （前後が同じなら`HistoryManager`が記録しない）。選択の有無によらず、直前に使った値へ`updateNewShapeStyle`の1回で写す
     * （色が`null`なら有無を`false`にして色は変えない、文字列なら有無を`true`にして色、太さはその値）。
     * 既存の変更メソッドを続けて呼ばない（図形への反映を1件の編集操作に、直前に使った値の更新を`updateNewShapeStyle`の1回にまとめるため）。
     * @param {import('./StylePanelRules.js').StyleApplication} style - 当てる項目（持たない項目は変えない）
     * @returns {boolean} 受理したか（3項目のどれも持たなければ`false`で何も変えない）
     */
    applyStyle(style) {
        this.#finishPreview();
        const has = (key) => Object.hasOwn(style, key);
        const colorTargets = Object.values(COLOR_ITEMS).filter((item) => has(item.shapeKey));
        const hasWidth = has('strokeWidth');
        if (colorTargets.length === 0 && !hasWidth) {
            return false;
        }
        const targets = this.#styleTargets();
        const shapes = targets.shapes;
        if (shapes.length > 0) {
            /** @type {Map<string, Object>} 図形idごとに当てる項目 */
            const styleById = new Map();
            for (const item of colorTargets) {
                for (const shape of item.selectTargets(targets)) {
                    styleById.set(shape.id, { ...styleById.get(shape.id), [item.shapeKey]: style[item.shapeKey] });
                }
            }
            if (hasWidth) {
                for (const shape of shapes) {
                    styleById.set(shape.id, { ...styleById.get(shape.id), strokeWidth: style.strokeWidth });
                }
            }
            const changes = [...styleById].map(([id, partial]) => ({ id, style: partial }));
            if (changes.length > 0) {
                this.#recordEdit(() => this.#model.updateShapeStyles(changes));
            }
        }
        const newShapeStyle = {};
        for (const item of colorTargets) {
            const color = style[item.shapeKey];
            if (color === null) {
                newShapeStyle[item.enabledKey] = false;
            } else {
                newShapeStyle[item.enabledKey] = true;
                newShapeStyle[item.shapeKey] = color;
            }
        }
        if (hasWidth) {
            newShapeStyle.strokeWidth = style.strokeWidth;
        }
        this.#model.updateNewShapeStyle(newShapeStyle);
        return true;
    }

    /**
     * 線を黒・塗りを白にする（`D`用の入口。`main.js`が値を知らずに済むよう`RESET_COLORS_STYLE`を`applyStyle`へ渡すだけ。太さは変えない）。
     * @returns {boolean} 受理したか（常に`true`）
     */
    resetColors() {
        return this.applyStyle(RESET_COLORS_STYLE);
    }

    /**
     * ピッカーで色を動かしている間の反映（履歴には記録しない。確定は`commitColor`・`finishColorPreview`・他の変更メソッドの冒頭）。
     * 対象は線＝選択中で変えられる全図形、塗り＝その中の塗れる形。選択中で変えられる図形が無ければ直前に使った値だけを変える。
     * 別の項目、または対象の図形の組が違うピッカー操作中の記録があれば、先に確定してから作り直す。
     * @param {string} target - 色の項目（`'stroke'`・`'fill'`。表に無ければ`false`）
     * @param {string} color - 色（`toColorInputValue`で変換できなければ`false`）
     * @returns {boolean} 受理したか
     */
    previewColor(target, color) {
        if (!Object.hasOwn(COLOR_ITEMS, target)) {
            return false;
        }
        const item = COLOR_ITEMS[target];
        const converted = toColorInputValue(color);
        if (converted === null) {
            return false;
        }
        const styleTargets = this.#styleTargets();
        const shapes = styleTargets.shapes;
        const targets = item.selectTargets(styleTargets);
        if (this.#preview !== null && !this.#isSamePreview(target, targets)) {
            this.#finishPreview();
        }
        if (shapes.length === 0) {
            this.#model.updateNewShapeStyle({ [item.shapeKey]: converted, [item.enabledKey]: true });
            return true;
        }
        if (targets.length === 0) {
            return false;
        }
        if (this.#preview === null) {
            this.#preview = {
                target,
                entries: targets.map((shape) => ({ shape, original: shape[item.shapeKey] })),
                color: converted
            };
        }
        this.#preview.color = converted;
        this.#model.updateShapeStyles(targets.map((shape) => ({ id: shape.id, style: { [item.shapeKey]: converted } })));
        this.#model.updateNewShapeStyle({ [item.shapeKey]: converted, [item.enabledKey]: true });
        return true;
    }

    /**
     * ピッカーを閉じたときの確定（`previewColor`の後にピッカー操作中の記録を確定する）。
     * @param {string} target - 色の項目（`'stroke'`・`'fill'`）
     * @param {string} color - 色
     * @returns {boolean} 受理したか
     */
    commitColor(target, color) {
        const accepted = this.previewColor(target, color);
        this.#finishPreview();
        return accepted;
    }

    /**
     * ピッカー操作中の記録があれば確定する（色の欄の`blur`・`keydown`の契機。無ければ何もしない）。
     */
    finishColorPreview() {
        this.#finishPreview();
    }

    /**
     * 有無の切り替えの共通処理。ピッカー操作中の記録を先に確定してから、今の表示内容（`getPanelView`）の有無に
     * `nextEnabledOnToggle`を当てて次の有無を求め、`#setEnabled`と同じ処理で反映する。
     * @param {string} target - 色の項目（`'stroke'`・`'fill'`）
     * @returns {boolean} 受理したか
     */
    #toggleEnabled(target) {
        this.#finishPreview();
        const next = nextEnabledOnToggle(this.getPanelView()[target].enabled);
        return this.#setEnabled(target, next);
    }

    /**
     * 線・塗りの有無を変える共通の処理。
     * 「あり」にするときの色は`getPanelView()`の表示中の色（覚えている色を含む）なので、線を「なし」にした後に選択を変えずに「あり」にすると元の色に戻る。
     * @param {string} target - 色の項目（`'stroke'`・`'fill'`）
     * @param {boolean} enabled - 有無
     * @returns {boolean} 受理したか
     */
    #setEnabled(target, enabled) {
        this.#finishPreview();
        const item = COLOR_ITEMS[target];
        const styleTargets = this.#styleTargets();
        if (styleTargets.shapes.length > 0) {
            const targets = item.selectTargets(styleTargets);
            if (targets.length === 0) {
                return false;
            }
            const color = enabled ? this.getPanelView()[target].color : null;
            this.#recordEdit(() => {
                this.#model.updateShapeStyles(targets.map((shape) => ({ id: shape.id, style: { [item.shapeKey]: color } })));
            });
        }
        this.#model.updateNewShapeStyle({ [item.enabledKey]: enabled });
        return true;
    }

    /**
     * 選択中で変えられる図形（隠れてもロックされてもいない図形）を、スタイルの反映先へ読み替えて返す
     * （複合パスの中の図形は一番下の図形へ。複合パスが無ければ選択中の図形のまま）。
     * 一番下の図形が変えられない（ロックされた、または隠れた）複合パスは反映先からも表示からも外す（表示だけ一番下の値を出すと、変えても変わらない値が出るため）。
     * 読み込み中（`CanvasLibrary`の`loading`）は選択集合が空なので、結果の`shapes`も空になり、変更は直前に使った値だけへ向く（理由は`CanvasLibrary`）。
     * @returns {{shapes: object[], fillShapes: object[]}} 反映先の図形と、塗りの反映先の図形
     */
    #styleTargets() {
        return resolveStyleTargets(this.#model.getEditableSelectedShapes(), this.#model.getCompoundPaths());
    }

    /**
     * ピッカー操作中の記録が、指定の項目・対象の図形の組と同じか。
     * @param {string} target - 色の項目
     * @param {object[]} targets - 今の対象の図形
     * @returns {boolean} 同じならtrue
     */
    #isSamePreview(target, targets) {
        const preview = this.#preview;
        return preview.target === target
            && preview.entries.length === targets.length
            && preview.entries.every((entry, index) => entry.shape === targets[index]);
    }

    /**
     * ピッカー操作中の記録を確定する。無ければ何もしない。
     * 記録した図形が1つでも現在の図形に無ければ（入れ替わった）記録せず捨てる。
     * 「現在の図形」は`getShapes()`（全部）で見る：プレビューの後に図形が隠れた・ロックされても、変えられる間に付けた色を1件として記録し終えるため（`getEditableShapes()`にしない。そうすると、プレビュー中にロックした図形の色が記録されないまま残り、取り消しで戻せなくなる）。
     * 入れ替わる場面は、取り消し・やり直し、キャンバスの切り替え、`?dev`の復元、削除。
     * 残っていれば、開始時の色へ戻し、`beginEdit()` → 最後の色 → `commitEdit()`の1件として記録する。
     */
    #finishPreview() {
        const preview = this.#preview;
        if (preview === null) {
            return;
        }
        this.#preview = null;
        const { shapeKey } = COLOR_ITEMS[preview.target];
        const current = new Set(this.#model.getShapes());
        if (!preview.entries.every((entry) => current.has(entry.shape))) {
            return;
        }
        this.#model.updateShapeStyles(preview.entries.map((entry) => ({ id: entry.shape.id, style: { [shapeKey]: entry.original } })));
        this.#recordEdit(() => {
            this.#model.updateShapeStyles(preview.entries.map((entry) => ({ id: entry.shape.id, style: { [shapeKey]: preview.color } })));
        });
    }

    /**
     * 変更を`beginEdit()`と`commitEdit()`で挟んで1件として記録する。
     * @param {function(): void} apply - 図形へ反映する処理
     */
    #recordEdit(apply) {
        this.#editRecorder.beginEdit();
        apply();
        this.#editRecorder.commitEdit();
    }
}
