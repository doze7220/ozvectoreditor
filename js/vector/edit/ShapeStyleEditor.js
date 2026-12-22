/**
 * 責務: オプションバーでの変更・スタイルをまとめて当てる入口（`D`・スポイト）・塗りつぶしツールのクリック（塗る・線を変える・拾う）を、反映先の図形（複合パスの中は一番下の図形へ）と直前に使った値（今の塗りのグラデーションを含む）へ反映する編集操作と、
 * 描き終えた図形へ今の塗りのグラデーションを置く手順、カラーピッカーの開いた記録（映す・確定・取り消し）、オプションバーが覚えている色の保持、
 * キャンバスの上でグラデーションの向き・範囲を引く間の記録を担う。DOMに触れない。
 */
import { mapCompoundsByShape, resolveStyleTargets } from '../../common/core/CompoundPathRules.js';
import { createFillGradientTemplate, isFillType, placeFillGradientTemplate, planFillGradientHandleMove, planFillGradientRedraw, planFillTemplateTypeChange, planFillTypeChange, readFillGradientHandleView, readFillGradientTemplate, readGradientEndColor, readGradientStartColor, replaceGradientStopColor, replaceGradientTemplateColor } from './FillGradientRules.js';
import { buildStylePanelView, isStrokeCap, isStrokeJoin, isStrokePosition, nextEnabledOnToggle, parseStrokeWidthInput, RESET_COLORS_STYLE, sampleStyleFromShape, selectFillGradientShapes, selectStrokeCapShapes, selectStrokeJoinShapes, selectStrokePositionShapes, toColorInputValue } from './StylePanelRules.js';

/** グラデーションの色の欄が控えて戻す直前に使った値のキー（今の塗りのグラデーション・色・有無）。 */
const GRADIENT_NEW_STYLE_KEYS = Object.freeze(['fillGradientTemplate', 'fillColor', 'fillEnabled']);

/**
 * 色の項目（線・塗り・グラデーションの始まり／終わりの色）ごとの対応表。項目による分岐はこの表引きで行う。
 * 色の項目を足すときは、この表に項目を足し、`beginColorEdit`のJSDocの項目の一覧とクラスのJSDocの反映先を直す。
 * 各項目の関数・値：
 * - `original(shape)`：開いたときの図形の元の値（戻すための値。線は`strokeColor`、塗りは`fillColor`、グラデーションは`fillGradient`のオブジェクト）。
 * - `readColor(original)`：元の値から色の欄の色（文字列。読めなければ`null`）を読む。線・塗りは元の値そのもの、グラデーションは始まり／終わりの色。
 * - `styleOf(original, color)`：図形へ映す・確定する部分のスタイル。元の値から作るので重ねて映しても崩れない（グラデーションは`replaceGradientStopColor`の結果を`fillGradient`へ詰め替える）。
 * - `restoreStyleOf(original)`：元の値へ戻す部分のスタイル。
 * - `selectTargets(targets)`：読み替えた反映先（`#styleTargets()`の結果）から反映の対象を選ぶ（線は`shapes`、塗りは`fillShapes`、グラデーションは`fillShapes`のうちグラデーションの図形）。
 * - `viewOf(view)`：`getPanelView()`の結果から色の欄の表示（`{color, colorNote}`）を取り出す。
 * - `newStyleKeys`：開いたときに控えて［キャンセル］で戻す直前に使った値のキーの並び（`VectorModel`の`updateNewShapeStyle`が受理するキー）。
 * - `newStylePatch(color, newStyle)`：反映先の図形が無いとき（と、映した後に覚えない項目）に映す直前に使った値の部分（`updateNewShapeStyle`へ渡す。映さないなら`null`）。`newStyle`は今の`getNewShapeStyle()`。線・塗りは色と有無「あり」、グラデーションの色は差し替えた今の塗りのグラデーションと、その始まりの色の`fillColor`・`fillEnabled: true`。
 * - `canOpenWithoutTargets(newStyle)`：選んでいない（反映先の図形が無い）ときに開けるか（線・塗りは常に、グラデーションの色は今の塗りのグラデーションが`null`でないとき）。選んでいて反映先が0個のときは項目によらず開けない。
 * - `remembersFromSelection`：反映先の図形があるとき、映した後に`#rememberFillFromSelection()`で直前に使った値へ覚えるか（グラデーションの色だけ。偽の項目は`newStylePatch`を映す）。
 * - `enabledKey`：直前に使った値の有無のキー（`'strokeEnabled'`・`'fillEnabled'`。有無を変える`#setEnabled`が使う）。`null`なら有無を持たない。
 * - `rememberKey`：オプションバーが覚えている色のキー（`'stroke'`・`'fill'`）。`null`なら覚えている色を持たない。
 * - `shapeKey`：`applyStyle`が読む色のキー（図形の共通プロパティ名）。`null`なら`applyStyle`の色の項目ではない。
 * @type {Readonly<Record<string, {
 *   original: function(object): *,
 *   readColor: function(*): (string|null),
 *   styleOf: function(*, string): Object,
 *   restoreStyleOf: function(*): Object,
 *   selectTargets: function({shapes: object[], fillShapes: object[]}): object[],
 *   viewOf: function(import('./StylePanelRules.js').StylePanelView): {color: string, colorNote: string},
 *   newStyleKeys: readonly string[],
 *   newStylePatch: function(string, object): (Object|null),
 *   canOpenWithoutTargets: function(object): boolean,
 *   remembersFromSelection: boolean,
 *   enabledKey: (string|null),
 *   rememberKey: ('stroke'|'fill'|null),
 *   shapeKey: (string|null)
 * }>>}
 */
const COLOR_ITEMS = Object.freeze({
    stroke: Object.freeze({
        original: (shape) => shape.strokeColor,
        readColor: (original) => original,
        styleOf: (original, color) => ({ strokeColor: color }),
        restoreStyleOf: (original) => ({ strokeColor: original }),
        selectTargets: (targets) => targets.shapes,
        viewOf: (view) => view.stroke,
        newStyleKeys: Object.freeze(['strokeColor', 'strokeEnabled']),
        newStylePatch: (color) => ({ strokeColor: color, strokeEnabled: true }),
        canOpenWithoutTargets: () => true,
        remembersFromSelection: false,
        enabledKey: 'strokeEnabled',
        rememberKey: 'stroke',
        shapeKey: 'strokeColor'
    }),
    fill: Object.freeze({
        original: (shape) => shape.fillColor,
        readColor: (original) => original,
        styleOf: (original, color) => ({ fillColor: color }),
        restoreStyleOf: (original) => ({ fillColor: original }),
        selectTargets: (targets) => targets.fillShapes,
        viewOf: (view) => view.fill,
        newStyleKeys: Object.freeze(['fillColor', 'fillEnabled']),
        newStylePatch: (color) => ({ fillColor: color, fillEnabled: true }),
        canOpenWithoutTargets: () => true,
        remembersFromSelection: false,
        enabledKey: 'fillEnabled',
        rememberKey: 'fill',
        shapeKey: 'fillColor'
    }),
    gradientStart: Object.freeze({
        original: (shape) => shape.fillGradient,
        readColor: (original) => readGradientStartColor(original),
        styleOf: (original, color) => ({ fillGradient: replaceGradientStopColor(original, 'start', color) }),
        restoreStyleOf: (original) => ({ fillGradient: original }),
        selectTargets: (targets) => selectFillGradientShapes(targets.fillShapes),
        viewOf: (view) => view.fillSettings.startColor,
        newStyleKeys: GRADIENT_NEW_STYLE_KEYS,
        newStylePatch: (color, newStyle) => {
            const template = replaceGradientTemplateColor(newStyle.fillGradientTemplate, 'start', color);
            return { fillGradientTemplate: template, fillColor: template.startColor, fillEnabled: true };
        },
        canOpenWithoutTargets: (newStyle) => newStyle.fillGradientTemplate !== null,
        remembersFromSelection: true,
        enabledKey: null,
        rememberKey: null,
        shapeKey: null
    }),
    gradientEnd: Object.freeze({
        original: (shape) => shape.fillGradient,
        readColor: (original) => readGradientEndColor(original),
        styleOf: (original, color) => ({ fillGradient: replaceGradientStopColor(original, 'end', color) }),
        restoreStyleOf: (original) => ({ fillGradient: original }),
        selectTargets: (targets) => selectFillGradientShapes(targets.fillShapes),
        viewOf: (view) => view.fillSettings.endColor,
        newStyleKeys: GRADIENT_NEW_STYLE_KEYS,
        newStylePatch: (color, newStyle) => {
            const template = replaceGradientTemplateColor(newStyle.fillGradientTemplate, 'end', color);
            return { fillGradientTemplate: template, fillColor: template.startColor, fillEnabled: true };
        },
        canOpenWithoutTargets: (newStyle) => newStyle.fillGradientTemplate !== null,
        remembersFromSelection: true,
        enabledKey: null,
        rememberKey: null,
        shapeKey: null
    })
});

/**
 * カラーピッカーを開いている間の記録（［OK］まで履歴に記録せず、図形ごとの元の値・直前に使った値・覚えている色・開いたときの色を保持する）。
 * @typedef {Object} ColorEditSession
 * @property {string} target - 色の項目（`COLOR_ITEMS`のキー。`'stroke'`・`'fill'`・`'gradientStart'`・`'gradientEnd'`）
 * @property {Array<{shape: object, original: *}>} entries - 開いたときの反映先の図形のインスタンスと元の値（`COLOR_ITEMS`の`original`。線・塗りは色の文字列か`null`、グラデーションは`fillGradient`のオブジェクト）
 * @property {Object} originalNewStyle - 開いたときの直前に使った値のうち`COLOR_ITEMS`の`newStyleKeys`のキーの値の写し（［キャンセル］で戻す）
 * @property {string|null} originalRemembered - 開いたときの覚えている色（覚えている色を持たない項目（グラデーションの色）は`null`）
 * @property {string} openedColor - 開いたときに色の欄に出ていた色（`beginColorEdit`が返した正規の形）
 * @property {boolean} mixed - 開いたときに反映先の色がそろっていなかったか（`colorNote === 'mixed'`）
 * @property {string|null} color - 最後に反映した色（`toColorInputValue`で正規の形にした値。まだ無ければ`null`）
 */

/**
 * キャンバスの上でグラデーションを引いている間の記録（編集操作は開かず、元の値から毎回求めて映す）。
 * @typedef {Object} GradientDragSession
 * @property {Array<{shape: object, color: (string|null), gradient: (object|null), bounds: ({minX: number, minY: number, maxX: number, maxY: number}|null)}>} entries - 開始時の塗りの反映先の図形のインスタンスと元の`fillColor`・`fillGradient`、単色の図形だけ`#fillExtentBounds`の外枠（ほかは`null`）
 * @property {string} fallbackColor - 開始時の塗りの色の欄の色（`getPanelView().fill.color`。単色・塗りOFFの図形を線形にするときの色）
 * @property {import('./FillGradientRules.js').FillGradientTemplate|null} template - 開始時の今の塗りのグラデーション（`getNewShapeStyle().fillGradientTemplate`。`null`は単色。引き直しで単色・塗りなしの図形に付ける種類と2色。ハンドルを引くときは使わない）
 * @property {boolean} applied - 一度でも映したか
 */

/**
 * オプションバーでの変更と、スタイルをまとめて当てる入口（`applyStyle`・`resetColors`。`D`・スポイトが使う）を反映する編集操作のクラス。
 * 図形への反映の対象は「選択中で変えられる図形」（`model.getEditableSelectedShapes()`。隠れてもロックされてもいない図形）を`resolveStyleTargets`で読み替えたもの（複合パスの中の図形は、その複合パスの一番下の図形1つに読み替え、一番下の図形は塗りの対象にもなる。一番下がロックされた複合パスの分は外す）だけ。選択中の図形が変えられないものだけのときは、選択が無いときと同じ（直前に使った値だけが変わり、記録しない。オプションバーの表示も選択なしと同じ）。
 * 例外として、塗りつぶしツールのメソッド（`paintFill`・`paintStroke`・`pickFill`・`pickStroke`）と置けるかの照会（`canPlaceGradient`）の反映先は選択ではなく渡された図形のid（`model.getEditableShapes()`にある図形を同じく`resolveStyleTargets`で読み替える）で、`applyNewShapeFillGradient`の反映先は渡された図形のid（`model.getShapes()`にある図形そのもの）。
 * 識別子の「Panel」の意味は`StylePanelRules`の先頭を見る。テスト名（`test/vector/edit/ShapeStyleEditor.test.js`）の「パネル」「パネルが覚えている色」は、オプションバー・「オプションバーが覚えている色」（`#rememberedColors`）のこと。
 * 依存の制約：importは`../../common/core/CompoundPathRules.js`の`mapCompoundsByShape`・`resolveStyleTargets`（`edit/ → core/`の状態を持たない規則）と`./FillGradientRules.js`・`./StylePanelRules.js`のみ。`model`（`getShapes`・`getEditableShapes`・`getEditableSelectedShapes`・`getCompoundPaths`・`getNewShapeStyle`・`updateNewShapeStyle`・`updateShapeStyles`だけを使う）と
 * `editRecorder`（`beginEdit()`・`commitEdit()`）、`measureGeometryBounds`（図形の線を含まない外枠。呼ぶのは塗りの種類を切り替えるとき（単色への切り替えや、種類が同じで変えない場合も含む）と、スポイトでグラデーションを置き直すとき、塗りつぶしツールの塗る・描き終えた図形に置くとき、グラデーションの引き直しを始めるとき（単色の塗りの反映先だけ）だけ。図形が1つも無いときだけ`null`を返すので、塗りの反映先の図形1つ（または複合パス全体）を渡す限り`null`にならない）は注入で受け取る。知らないこと：DOM・図形種別の分岐・操作モード・`InputTracker`。
 * 図形の共通プロパティのスタイル7つ（`strokeColor`・`strokeWidth`・`strokePosition`・`strokeCap`・`strokeJoin`・`fillColor`・`fillGradient`）は読むが、書き換えは`model.updateShapeStyles`へ渡すだけ。
 * グラデーションの始まり／終わりの色の欄（`beginColorEdit('gradientStart'|'gradientEnd')`）の反映先は、塗りの反映先のうちグラデーションの図形（`selectFillGradientShapes`）だけ。選んでいて反映先が0個なら開けない。選んでいないときは今の塗りがグラデーションのときだけ開け、映すたびに今の塗りのグラデーション（始まりの色なら`fillColor`も）を差し替える。
 * 選んでいるときは図形へ映した後に`#rememberFillFromSelection()`で今の塗りへ覚える（［キャンセル］で図形と今の塗りが戻る。動かさずに［OK］で混在をそろえたときは今の塗りを変えない）。
 * 塗りの種類（`setFillType`）の反映先は塗りの反映先（`fillShapes`）。`FillGradientRules`は図形のキーを知らないので、結果の図形のキー（`fillGradient`・`fillColor`）への詰め替えは本クラスが行う。
 * `setFillType`は、選んでいないときは今の塗り（グラデーション・色・有無「あり」）だけを変え、選んでいるときは図形を変えた後に`#rememberFillFromSelection()`で今の塗りへ覚える。キャンバスの上でグラデーションを引く記録は今の塗りを変えない。
 * 線の位置の反映先は、反映先の図形のうち線の位置を選べる図形（`selectStrokePositionShapes`。`strokePosition`が文字列の図形）だけ。
 * 線の端・角の反映先は反映先すべて（効かない図形にも値を保つ）。`setStrokeCap`・`setStrokeJoin`は欄が押せるとき（効く図形が1つ以上）だけ、`applyStyle`は効く図形の有無によらず当てる。
 * 前提：ドラッグ中（`isDragging()`）を判定しない。判定すると太さの欄に打ち込んで`Enter`を押さずにキャンバスを押したときに入力が失われるため
 * （閾値以前・パン中は編集操作が開いていないので対は崩れない。編集操作が開いている閾値超過後の左ドラッグ中は、キャンバスの押下でオプションバーの部品がフォーカスを失うため通常は起こらない。`Tab`でフォーカスを移して操作した場合だけ対が崩れ得る。
 * そのとき`beginEdit()`がドラッグの前の状態を上書きし（`console.warn`）、その後のドラッグの`commitEdit()`は対を失って記録されず、ドラッグ前の位置へは取り消しで戻れなくなる。アプリは停止せず、対処していない）。
 * カラーピッカーの開いた記録の方式（`beginColorEdit`・`previewColorEdit`・`commitColorEdit`・`cancelColorEdit`。項目ごとの違いは`COLOR_ITEMS`の表）：開く→色を動かす間は編集操作を開かずに図形（と、あれば直前に使った値）へ映す
 * →［OK］で開く前の値へ戻してから`beginEdit()` → 色 → `commitEdit()`の1件として記録／［キャンセル］で図形ごとの元の値・直前に使った値（色と有無。持つ項目だけ）・覚えている色（持つ項目だけ）を開く前へ戻して記録しない。
 * ［キャンセル］で覚えている色も戻すのは、続く通知の`getPanelView()`が線なし・表示できない色の欄の色を開く前の表示へ戻すため。他の変更メソッドの冒頭では暗黙に確定する
 * （色を動かしていれば1件で記録、動かしていなければ開く前へ戻すだけ）。映した図形が入れ替わっていれば記録せず捨てる（入れ替わりは`getShapes()`全部で見る）。
 * `getPanelView()`はオプションバーが覚えている色を更新するため、表示の同期とこのクラスの内部からだけ呼ぶ。
 * 直前に使った値（`model.updateNewShapeStyle`）を更新するのは本クラスだけ（`js/`の中の呼び出し元は本クラスのみで、`VectorModel`の中にも別の更新経路は無い）。
 * キャンバスの上でグラデーションを引く間の記録（`getGradientHandleView`・`beginGradientDrag`・`previewGradientHandle`・`previewGradientRedraw`・`endGradientDrag`）：反映先はハンドルの照会も引き直しも`#styleTargets()`（塗りの反映先）で、
 * ハンドルを出すのは反映先`shapes`・`fillShapes`がちょうど1つで`fillGradient`が`null`でないときだけ。引く間は編集操作を開かずに`model.updateShapeStyles`で映し、編集操作の開閉は呼び出し側（`InputTracker`。閾値を超えた後に`beginEdit`、放す・中断の後に`commitEdit`）が持つ。
 * `beginGradientDrag`は呼び出し側の`beginEdit`より前に呼ぶ（冒頭のカラーピッカーの暗黙の確定が記録を作り得るため）。直前に使った値は変えない。値の規則は`FillGradientRules`。
 * 引き直しの単色・塗りなしの図形には、開始時の今の塗りのグラデーション（`getNewShapeStyle().fillGradientTemplate`）を渡す（値は`FillGradientRules`）。
 * 持たないもの：直前に使った値の保存（作業データ・ブラウザの保存先に入れない）とキャンバスごとの既定の色、図形ごとの不透明度（色の文字列に含まれるアルファは色のまま通す）、カラーピッカーのDOM（`palette/ColorPickerDialog`が持つ）。
 */
export class ShapeStyleEditor {
    /** @type {object} */
    #model;
    /** @type {{beginEdit: function(): void, commitEdit: function(): boolean}} */
    #editRecorder;
    /** @type {{stroke: string, fill: string}} オプションバーが覚えている色（色の欄に最後に表示した色） */
    #rememberedColors;
    /** @type {ColorEditSession|null} カラーピッカーを開いている間の記録 */
    #colorEdit = null;
    /** @type {function(object[]): ({minX: number, minY: number, maxX: number, maxY: number}|null)} 図形の線を含まない外枠を求める */
    #measureGeometryBounds;
    /** @type {GradientDragSession|null} キャンバスの上でグラデーションを引いている間の記録 */
    #gradientDrag = null;

    /**
     * @param {Object} deps - 依存
     * @param {object} deps.model - `getShapes`・`getEditableShapes`・`getEditableSelectedShapes`・`getCompoundPaths`・`getNewShapeStyle`・`updateNewShapeStyle`・`updateShapeStyles`を持つモデル（`VectorModel`）
     * @param {{beginEdit: function(): void, commitEdit: function(): boolean}} deps.editRecorder - 編集操作の記録先（`HistoryManager`）
     * @param {function(object[]): ({minX: number, minY: number, maxX: number, maxY: number}|null)} deps.measureGeometryBounds - 図形の線を含まない外枠を求める関数。呼ぶのは塗りの種類を切り替えるとき（単色への切り替えや、種類が同じで変えない場合も含む）と、スポイトでグラデーションを置き直すとき、塗りつぶしツールの塗る・描き終えた図形に置くとき、グラデーションの引き直しを始めるとき（単色の塗りの反映先だけ）だけ。図形が1つも無いときだけ`null`を返すので、塗りの反映先の図形1つ（または複合パス全体）を渡す限り`null`にならない
     */
    constructor({ model, editRecorder, measureGeometryBounds }) {
        this.#model = model;
        this.#editRecorder = editRecorder;
        this.#measureGeometryBounds = measureGeometryBounds;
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
     * 塗りの有無を変える。選択中で変えられる図形があるのに塗りの反映先が1つも無ければ何もせず`false`。
     * @param {boolean} enabled - 塗りありか
     * @returns {boolean} 受理したか
     */
    setFillEnabled(enabled) {
        return this.#setEnabled('fill', enabled);
    }

    /**
     * 塗りの種類（単色・線形・円形）を変える。冒頭でカラーピッカーの開いた記録を暗黙に確定する。
     * 選んでいない（反映先が0）ときは今の塗りだけを変える：`planFillTemplateTypeChange`の結果（`null`なら変えない）を、グラデーション・色・有無「あり」として直前に使った値へ写して`true`（図形・履歴は変えない）。
     * 選んでいて塗りの反映先が0なら何もせず`false`。
     * 図形ごとに`planFillTypeChange`で当てる値を求め（`null`の図形は変えない）、図形のキーへ詰め替えて（`gradient`→`fillGradient`、`color`を持つときだけ→`fillColor`）、
     * 1件の編集操作で反映する（前後が同じなら`HistoryManager`が記録しない）。その後`#rememberFillFromSelection()`で今の塗りへ覚える。
     * @param {string} type - 塗りの種類（`'solid'`・`'linear'`・`'radial'`）
     * @returns {boolean} 受理したか（`isFillType`が偽、選んでいて塗りの反映先が無ければ`false`）
     */
    setFillType(type) {
        this.#finishColorEdit();
        if (!isFillType(type)) {
            return false;
        }
        const targets = this.#styleTargets();
        if (targets.shapes.length === 0) {
            const newStyle = this.#model.getNewShapeStyle();
            const plan = planFillTemplateTypeChange(newStyle.fillEnabled ? newStyle.fillColor : null, newStyle.fillGradientTemplate, type, this.getPanelView().fill.color);
            if (plan !== null) {
                this.#model.updateNewShapeStyle({
                    fillGradientTemplate: plan.template,
                    fillColor: plan.template === null ? plan.color : plan.template.startColor,
                    fillEnabled: true
                });
            }
            return true;
        }
        if (targets.fillShapes.length === 0) {
            return false;
        }
        const fallbackColor = this.getPanelView().fill.color;
        const changes = [];
        for (const shape of targets.fillShapes) {
            const plan = planFillTypeChange(shape.fillColor, shape.fillGradient, type, this.#fillExtentBounds(shape), fallbackColor);
            if (plan === null) {
                continue;
            }
            const style = { fillGradient: plan.gradient };
            if (Object.hasOwn(plan, 'color')) {
                style.fillColor = plan.color;
            }
            changes.push({ id: shape.id, style });
        }
        if (changes.length > 0) {
            this.#recordEdit(() => this.#model.updateShapeStyles(changes));
        }
        this.#rememberFillFromSelection();
        return true;
    }

    /**
     * オプションバーに出ている塗りの値を今の塗り（直前に使った値）へ覚える：塗りの色の欄の見本がグラデーションならその種類と2色（`fillColor`は始まりの色）、
     * 単色なら`fill.color`とグラデーション無し。混在のときは一番手前のグラデーションの図形の値（見本と同じ）。
     * 有無を「あり」にするのは、単色の塗りの色を変えると今の塗りが「あり」になるのと同じ。`getPanelView()`を呼ぶので、`#colorEdit`を開いている間の呼び出しは映した後の値を読む。
     */
    #rememberFillFromSelection() {
        const view = this.getPanelView();
        const swatch = view.fillSettings.swatchGradient;
        if (swatch === null) {
            this.#model.updateNewShapeStyle({ fillGradientTemplate: null, fillColor: view.fill.color, fillEnabled: true });
            return;
        }
        this.#model.updateNewShapeStyle({
            fillGradientTemplate: createFillGradientTemplate(swatch.type, swatch.startColor, swatch.endColor),
            fillColor: swatch.startColor,
            fillEnabled: true
        });
    }

    /**
     * 線の有無を切り替える（ON→OFF、OFF・そろっていない→ON）。
     * @returns {boolean} 受理したか
     */
    toggleStrokeEnabled() {
        return this.#toggleEnabled('stroke');
    }

    /**
     * 塗りの有無を切り替える。選択中で変えられる図形があるのに塗りの反映先が無ければ何もせず`false`。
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
        this.#finishColorEdit();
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
     * 線の位置を変える。反映先（選択中で変えられる図形）があるときは、そのうち線の位置を選べる図形（`selectStrokePositionShapes`）へ1件の編集操作で反映する
     * （選べる図形が1つも無ければ何もせず`false`）。続けて直前に使った値も同じ値にする（反映先が無ければ直前に使った値だけ。記録しない）。
     * @param {string} position - 線の位置（`'inside'`・`'center'`・`'outside'`）
     * @returns {boolean} 受理したか（`isStrokePosition`が偽、または反映先があるのに線の位置を選べる図形が無ければ`false`）
     */
    setStrokePosition(position) {
        this.#finishColorEdit();
        if (!isStrokePosition(position)) {
            return false;
        }
        const shapes = this.#styleTargets().shapes;
        if (shapes.length > 0) {
            const selectable = selectStrokePositionShapes(shapes);
            if (selectable.length === 0) {
                return false;
            }
            this.#recordEdit(() => {
                this.#model.updateShapeStyles(selectable.map((shape) => ({ id: shape.id, style: { strokePosition: position } })));
            });
        }
        this.#model.updateNewShapeStyle({ strokePosition: position });
        return true;
    }

    /**
     * 線の端を変える。反映先（選択中で変えられる図形）があるときは、端が効く図形（`selectStrokeCapShapes`。開いた線）が1つでもあれば（欄が押せるとき）、
     * 効かない図形（閉じた図形）を含む反映先すべてへ1件の編集操作で反映する（効かない図形にも値を保つ）。効く図形が1つも無ければ何もせず`false`。
     * 続けて直前に使った値も同じ値にする（反映先が無ければ直前に使った値だけ。記録しない）。
     * @param {string} cap - 線の端（`'butt'`・`'round'`・`'square'`）
     * @returns {boolean} 受理したか（`isStrokeCap`が偽、または反映先があるのに端が効く図形が無ければ`false`）
     */
    setStrokeCap(cap) {
        return this.#setCapOrJoin('strokeCap', cap, isStrokeCap, selectStrokeCapShapes);
    }

    /**
     * 線の角を変える。反映先（選択中で変えられる図形）があるときは、角が効く図形（`selectStrokeJoinShapes`。四角・頂点3つ以上のパスなど）が1つでもあれば（欄が押せるとき）、
     * 効かない図形を含む反映先すべてへ1件の編集操作で反映する（効かない図形にも値を保つ）。効く図形が1つも無ければ何もせず`false`。
     * 続けて直前に使った値も同じ値にする（反映先が無ければ直前に使った値だけ。記録しない）。
     * @param {string} join - 線の角（`'miter'`・`'round'`・`'bevel'`）
     * @returns {boolean} 受理したか（`isStrokeJoin`が偽、または反映先があるのに角が効く図形が無ければ`false`）
     */
    setStrokeJoin(join) {
        return this.#setCapOrJoin('strokeJoin', join, isStrokeJoin, selectStrokeJoinShapes);
    }

    /**
     * スタイル（線の色・塗りの色・塗りのグラデーション・線の太さ・線の位置・線の端・線の角）をまとめて当てる入口（`D`・スポイトが使う）。
     * 冒頭でカラーピッカーの開いた記録を暗黙に確定する。`style`が自身のプロパティとして持つ項目だけを当て、値の検証・変換はしない
     * （スポイトの「そのまま写す」ため。オプションバー由来の値は既存のメソッドが検証済み）。
     * 選択中で変えられる図形があれば、当てる項目（線の色・太さは全図形、塗りの色は塗りの反映先（`isFillable()`が真の形。開いた線も含む）だけ、線の位置は線の位置を選べる図形だけ）を1件の編集操作で反映する
     * （前後が同じなら`HistoryManager`が記録しない）。選択の有無によらず、直前に使った値へ`updateNewShapeStyle`の1回で写す
     * （色が`null`なら有無を`false`にして色は変えない、文字列なら有無を`true`にして色、太さはその値、線の位置は`isStrokePosition`が真のときだけその値。`null`・キーなしは当てない）。
     * 線の端・角は`isStrokeCap`・`isStrokeJoin`が真のときだけ、効く・効かないによらず反映先すべてと直前に使った値へ当てる（全図形が値を持つ）。
     * 塗りのグラデーション（`fillGradient`のキー）は塗りの反映先（`fillShapes`）へ当てる：`null`なら単色にし（`D`は`fillColor`の白と合わせて単色の白になる）、オブジェクト（スポイトの手本）なら
     * 手本の種類と2色（`readFillGradientTemplate`）を図形ごとの初めの向き・範囲（`measureGeometryBounds`の外枠）で置き直す（手本の位置は写さない）。オブジェクトで`fillColor`が文字列なら、図形と直前に使った値の`fillColor`は手本の始まりの色にする
     * （`fillColor`が`null`＝手本の塗りOFFなら今のとおり塗りなしで、グラデーションの値だけを置く）。直前に使った値の`fillGradientTemplate`にも手本の種類と2色（`null`なら単色）を覚える（手本の塗りOFFでもグラデーションは覚え、有無は`false`）。
     * 図形へ当てる値の組み立ては`#collectStyleChanges`、直前に使った値への写し方は`#toNewShapeStylePatch`（塗りつぶしツールと共有）。
     * 既存の変更メソッドを続けて呼ばない（図形への反映を1件の編集操作に、直前に使った値の更新を`updateNewShapeStyle`の1回にまとめるため）。
     * @param {import('./StylePanelRules.js').StyleApplication} style - 当てる項目（持たない項目は変えない）
     * @returns {boolean} 受理したか（線の色・塗りの色・塗りのグラデーション・太さ・受理できる線の位置・端・角のどれも持たなければ`false`で何も変えない）
     */
    applyStyle(style) {
        this.#finishColorEdit();
        const has = (key) => Object.hasOwn(style, key);
        const colorTargets = Object.values(COLOR_ITEMS).filter((item) => item.shapeKey !== null && has(item.shapeKey));
        const hasGradient = has('fillGradient');
        if (colorTargets.length === 0 && !hasGradient && !has('strokeWidth') && !isStrokePosition(style.strokePosition) && !isStrokeCap(style.strokeCap) && !isStrokeJoin(style.strokeJoin)) {
            return false;
        }
        const templateStyle = hasGradient ? { ...style, fillGradient: readFillGradientTemplate(style.fillGradient ?? null) } : style;
        const changes = this.#collectStyleChanges(templateStyle, this.#styleTargets());
        if (changes.length > 0) {
            this.#recordEdit(() => this.#model.updateShapeStyles(changes));
        }
        this.#model.updateNewShapeStyle(this.#toNewShapeStylePatch(templateStyle));
        return true;
    }

    /**
     * `applyStyle`・塗りつぶしツールが共有する、図形へ当てる値の組み立て（反映先ごとに当てる項目を集める）。図形・モデルは変えない。
     * `style`が自身のプロパティとして持つ項目だけを集める：線の色・塗りの色（表`COLOR_ITEMS`の`selectTargets`の反映先）、
     * 塗りのグラデーション（`fillGradient`のキー。値は今の塗りのグラデーションの値`FillGradientTemplate|null`。`null`なら単色、値なら`placeFillGradientTemplate`で図形ごとの初めの向き・範囲（`#fillExtentBounds`）に置く。
     * `fillColor`が文字列なら図形の`fillColor`は値の始まりの色にする）、太さ（全図形）、線の位置（選べる図形だけ）、線の端・角（反映先すべて）。
     * @param {import('./StylePanelRules.js').StyleApplication} style - 当てる項目。`fillGradient`は`FillGradientTemplate|null`（`applyStyle`が入口で変換して渡す）
     * @param {{shapes: object[], fillShapes: object[]}} targets - 読み替えた反映先
     * @returns {Array<{id: string, style: object}>} `model.updateShapeStyles`へ渡す変更（反映先が無い・当てる項目が無ければ空）
     */
    #collectStyleChanges(style, targets) {
        const shapes = targets.shapes;
        if (shapes.length === 0) {
            return [];
        }
        const has = (key) => Object.hasOwn(style, key);
        const template = has('fillGradient') ? (style.fillGradient ?? null) : null;
        const startColor = template !== null && typeof style.fillColor === 'string' ? template.startColor : null;
        /** @type {Map<string, Object>} 図形idごとに当てる項目 */
        const styleById = new Map();
        const add = (shape, partial) => styleById.set(shape.id, { ...styleById.get(shape.id), ...partial });
        for (const item of Object.values(COLOR_ITEMS).filter((entry) => entry.shapeKey !== null && has(entry.shapeKey))) {
            for (const shape of item.selectTargets(targets)) {
                add(shape, { [item.shapeKey]: style[item.shapeKey] });
            }
        }
        if (has('fillGradient')) {
            for (const shape of targets.fillShapes) {
                const partial = { fillGradient: template === null ? null : placeFillGradientTemplate(template, this.#fillExtentBounds(shape)) };
                if (startColor !== null) {
                    partial.fillColor = startColor;
                }
                add(shape, partial);
            }
        }
        if (has('strokeWidth')) {
            for (const shape of shapes) {
                add(shape, { strokeWidth: style.strokeWidth });
            }
        }
        if (isStrokePosition(style.strokePosition)) {
            for (const shape of selectStrokePositionShapes(shapes)) {
                add(shape, { strokePosition: style.strokePosition });
            }
        }
        for (const shape of shapes) {
            if (isStrokeCap(style.strokeCap)) {
                add(shape, { strokeCap: style.strokeCap });
            }
            if (isStrokeJoin(style.strokeJoin)) {
                add(shape, { strokeJoin: style.strokeJoin });
            }
        }
        return [...styleById].map(([id, partial]) => ({ id, style: partial }));
    }

    /**
     * `applyStyle`・塗りつぶしツールが共有する、直前に使った値へ写す値の組み立て。モデルは変えない。
     * 色が`null`なら有無を`false`にして色は変えず、文字列なら有無を`true`にして色を写す。`fillGradient`のキーを持てば`fillGradientTemplate`にその値（`null`を含む。手本の塗りOFFでも覚える）を入れ、
     * `fillColor`が文字列なら`fillColor`は値の始まりの色にする。太さ・受理できる線の位置・端・角はその値。
     * @param {import('./StylePanelRules.js').StyleApplication} style - 当てる項目。`fillGradient`は`FillGradientTemplate|null`
     * @returns {object} `model.updateNewShapeStyle`へ渡す値
     */
    #toNewShapeStylePatch(style) {
        const has = (key) => Object.hasOwn(style, key);
        const patch = {};
        for (const item of Object.values(COLOR_ITEMS).filter((entry) => entry.shapeKey !== null && has(entry.shapeKey))) {
            const color = style[item.shapeKey];
            if (color === null) {
                patch[item.enabledKey] = false;
            } else {
                patch[item.enabledKey] = true;
                patch[item.shapeKey] = color;
            }
        }
        if (has('fillGradient')) {
            const template = style.fillGradient ?? null;
            patch.fillGradientTemplate = template;
            if (template !== null && typeof style.fillColor === 'string') {
                patch.fillColor = template.startColor;
            }
        }
        if (has('strokeWidth')) {
            patch.strokeWidth = style.strokeWidth;
        }
        if (isStrokePosition(style.strokePosition)) {
            patch.strokePosition = style.strokePosition;
        }
        if (isStrokeCap(style.strokeCap)) {
            patch.strokeCap = style.strokeCap;
        }
        if (isStrokeJoin(style.strokeJoin)) {
            patch.strokeJoin = style.strokeJoin;
        }
        return patch;
    }

    /**
     * 線を黒・塗りを単色の白にする（図形のグラデーションも、直前に使った値のグラデーションもやめる。`D`用の入口。`wiring/VectorShortcutActions`が値を知らずに済むよう`RESET_COLORS_STYLE`を`applyStyle`へ渡すだけ。太さは変えない）。
     * @returns {boolean} 受理したか（常に`true`）
     */
    resetColors() {
        return this.applyStyle(RESET_COLORS_STYLE);
    }

    /**
     * 塗りつぶしツールのクリック：図形を今の塗りで塗る。冒頭でカラーピッカーの開いた記録を暗黙に確定する。
     * 反映先は`#resolveToolTargets`（選択ではなく`shapeId`の図形。複合パスの中なら一番下の図形）の塗りの反映先。
     * 今の塗りが塗りなしなら`fillColor`だけを`null`にし（図形のグラデーションは変えない）、単色なら`fillColor`と`fillGradient: null`、
     * グラデーションなら`fillColor`は始まりの色・`fillGradient`は図形ごとの初めの向き・範囲（`#fillExtentBounds`）で置いた今の塗りの種類と2色にする。
     * 組み立ては`#collectStyleChanges`（`applyStyle`と共有）で、1件の編集操作で反映する（前後が同じなら`HistoryManager`が記録しない）。今の塗り・選択は変えない。
     * @param {string} shapeId - 塗る図形のid（`model.getEditableShapes()`にあるもの）
     * @returns {boolean} 受理したか（図形が無い・ロックされた・隠れた、塗りの反映先が無ければ`false`で何も変えない）
     */
    paintFill(shapeId) {
        this.#finishColorEdit();
        const targets = this.#resolveToolTargets(shapeId);
        if (targets === null || targets.fillShapes.length === 0) {
            return false;
        }
        const newStyle = this.#model.getNewShapeStyle();
        let style;
        if (!newStyle.fillEnabled) {
            style = { fillColor: null };
        } else if (newStyle.fillGradientTemplate === null) {
            style = { fillColor: newStyle.fillColor, fillGradient: null };
        } else {
            style = { fillColor: newStyle.fillGradientTemplate.startColor, fillGradient: newStyle.fillGradientTemplate };
        }
        this.#applyToolChanges(this.#collectStyleChanges(style, targets));
        return true;
    }

    /**
     * 塗りつぶしツールの`Shift`＋クリック：図形の線の有無と色を今の線にする。冒頭でカラーピッカーの開いた記録を暗黙に確定する。
     * 線ありなら今の線の色、なしなら`null`を`strokeColor`へ当てる（太さ・線の位置・端・角は変えない）。反映先・記録・今の線を変えないことは`paintFill`と同じ。
     * @param {string} shapeId - 線を変える図形のid
     * @returns {boolean} 受理したか（反映先が無ければ`false`で何も変えない）
     */
    paintStroke(shapeId) {
        this.#finishColorEdit();
        const targets = this.#resolveToolTargets(shapeId);
        if (targets === null || targets.shapes.length === 0) {
            return false;
        }
        const newStyle = this.#model.getNewShapeStyle();
        this.#applyToolChanges(this.#collectStyleChanges({ strokeColor: newStyle.strokeEnabled ? newStyle.strokeColor : null }, targets));
        return true;
    }

    /**
     * 塗りつぶしツールの`Alt`＋クリック：図形の塗り（有無・色・グラデーションの種類と2色）を今の塗りに拾う。冒頭でカラーピッカーの開いた記録を暗黙に確定する。
     * 反映先の塗りの図形（複合パスの中なら一番下の図形。値は複合パスのスタイルと同じ）を`sampleStyleFromShape`で読み、`#toNewShapeStylePatch`で今の塗りだけを変える。図形・選択・履歴は変えない。
     * @param {string} shapeId - 拾う図形のid
     * @returns {boolean} 受理したか（塗りの反映先が無ければ`false`で何も変えない）
     */
    pickFill(shapeId) {
        this.#finishColorEdit();
        const targets = this.#resolveToolTargets(shapeId);
        if (targets === null || targets.fillShapes.length === 0) {
            return false;
        }
        const sample = sampleStyleFromShape(targets.fillShapes[0]);
        this.#model.updateNewShapeStyle(this.#toNewShapeStylePatch({ fillColor: sample.fillColor, fillGradient: readFillGradientTemplate(sample.fillGradient) }));
        return true;
    }

    /**
     * 塗りつぶしツールの`Shift`＋`Alt`＋クリック：図形の線の有無と色を今の線に拾う（太さ・線の位置・端・角は拾わない）。冒頭でカラーピッカーの開いた記録を暗黙に確定する。
     * 反映先・図形・履歴を変えないことは`pickFill`と同じ。
     * @param {string} shapeId - 拾う図形のid
     * @returns {boolean} 受理したか（反映先が無ければ`false`で何も変えない）
     */
    pickStroke(shapeId) {
        this.#finishColorEdit();
        const targets = this.#resolveToolTargets(shapeId);
        if (targets === null || targets.shapes.length === 0) {
            return false;
        }
        this.#model.updateNewShapeStyle(this.#toNewShapeStylePatch({ strokeColor: sampleStyleFromShape(targets.shapes[0]).strokeColor }));
        return true;
    }

    /**
     * 描き終えて確定した図形へ、今の塗りのグラデーションをその図形の初めの向き・範囲で置く（`InputTracker`・`EndpointSnapper`が`commitDraft`の直後・`commitEdit`の前に呼ぶ）。
     * 今の塗りのグラデーションが`null`、図形が`model.getShapes()`に無い、図形の`fillColor`が文字列でない（開いたまま描き終えた線・塗りなしで描いた図形）なら何もしない。
     * 図形そのものへ当てる（`resolveStyleTargets`で読み替えない。複合パスの中へ描いても一番下の図形を変えない）。`#collectStyleChanges`の`updateShapeStyles`1回で`fillColor`（始まりの色）と`fillGradient`を置く。
     * `#finishColorEdit`・`#recordEdit`を呼ばない理由：呼び出し側（`InputTracker`・`EndpointSnapper`）が開いた編集操作の中で呼ぶため。入れ子の`beginEdit`を起こさない。
     * @param {string} shapeId - 確定した図形のid
     */
    applyNewShapeFillGradient(shapeId) {
        const template = this.#model.getNewShapeStyle().fillGradientTemplate;
        if (template === null) {
            return;
        }
        const shape = this.#model.getShapes().find((candidate) => candidate.id === shapeId);
        if (shape === undefined || typeof shape.fillColor !== 'string') {
            return;
        }
        const changes = this.#collectStyleChanges({ fillColor: template.startColor, fillGradient: template }, { shapes: [shape], fillShapes: [shape] });
        if (changes.length > 0) {
            this.#model.updateShapeStyles(changes);
        }
    }

    /**
     * 図形1つにグラデーションを置けるかを照会する（`InputTracker`が図形の上から引いて閾値を超えた時点で、選択を変える前に呼ぶ）。
     * 真なら、その図形1つを選んだ後の`beginGradientDrag`の反映先（`#styleTargets()`の塗りの反映先）が空でない（同じ`resolveStyleTargets`の読み替え）。
     * 図形・選択・今の塗り・記録・カラーピッカーの記録を変えない（`#finishColorEdit`も呼ばない）。
     * @param {string} shapeId - 置く図形のid
     * @returns {boolean} 置けるか（変えられる図形でない、一番下が変えられない複合パスの中、塗りの反映先が空なら`false`）
     */
    canPlaceGradient(shapeId) {
        const targets = this.#resolveToolTargets(shapeId);
        return targets !== null && targets.fillShapes.length >= 1;
    }

    /**
     * 塗りつぶしツールが使う反映先：`model.getEditableShapes()`にある`shapeId`の図形を`resolveStyleTargets`で読み替える（複合パスの中は一番下の図形、一番下が変えられない複合パスは空）。
     * @param {string} shapeId - 図形のid
     * @returns {{shapes: object[], fillShapes: object[]}|null} 反映先（図形が変えられる図形に無ければ`null`）
     */
    #resolveToolTargets(shapeId) {
        const shape = this.#model.getEditableShapes().find((candidate) => candidate.id === shapeId);
        return shape === undefined ? null : resolveStyleTargets([shape], this.#model.getCompoundPaths());
    }

    /**
     * 塗りつぶしツールの図形への反映：変更があれば1件の編集操作で`updateShapeStyles`へ渡す（前後が同じなら`HistoryManager`が記録しない）。
     * @param {Array<{id: string, style: object}>} changes - `#collectStyleChanges`の結果
     */
    #applyToolChanges(changes) {
        if (changes.length > 0) {
            this.#recordEdit(() => this.#model.updateShapeStyles(changes));
        }
    }

    /**
     * カラーピッカーを開く記録を作り、色の欄に出ている色を返す。先に開いている記録があれば暗黙に確定する（`#finishColorEdit()`）。
     * 反映先は`#styleTargets()`と表の`selectTargets`（線＝変えられる全図形、塗り＝その中の`isFillable()`が真の形、グラデーションの色＝その中のグラデーションの図形）。
     * 表の`canOpenWithoutTargets`が真の項目（線・塗り）は、選んでいる図形が無ければ`entries`は空（直前に使った値だけが変わる）。グラデーションの色は、選んでいて反映先が0個なら開けず、選んでいないときは今の塗りがグラデーションのときだけ開ける。
     * @param {string} target - 色の項目（`'stroke'`・`'fill'`・`'gradientStart'`・`'gradientEnd'`。表に無ければ`null`）
     * @returns {string|null} 色の欄に出ている色（`#rrggbb`・`#rrggbbaa`）。開けなければ（表に無い項目、反映先が0個で開けない場合）`null`で記録を作らない
     */
    beginColorEdit(target) {
        if (!Object.hasOwn(COLOR_ITEMS, target)) {
            return null;
        }
        this.#finishColorEdit();
        const item = COLOR_ITEMS[target];
        const styleTargets = this.#styleTargets();
        const targets = item.selectTargets(styleTargets);
        const newShapeStyle = this.#model.getNewShapeStyle();
        if (targets.length === 0 && (styleTargets.shapes.length > 0 || !item.canOpenWithoutTargets(newShapeStyle))) {
            return null;
        }
        const view = item.viewOf(this.getPanelView());
        this.#colorEdit = {
            target,
            entries: targets.map((shape) => ({ shape, original: item.original(shape) })),
            originalNewStyle: Object.fromEntries(item.newStyleKeys.map((key) => [key, newShapeStyle[key]])),
            originalRemembered: item.rememberKey === null ? null : this.#rememberedColors[item.rememberKey],
            openedColor: view.color,
            mixed: view.colorNote === 'mixed',
            color: null
        };
        return view.color;
    }

    /**
     * カラーピッカーで色を動かしている間の反映（履歴に記録しない）。`entries`の図形（元の値から作る`styleOf`）と、あれば直前に使った値（色と有無「あり」）へ映す。
     * 記録が無い、`toColorInputValue`で変換できなければ`false`。`entries`の図形が1つでも`getShapes()`に無ければ（入れ替わった）記録を捨てて`false`（戻さず記録しない）。
     * @param {string} color - 色
     * @returns {boolean} 受理したか
     */
    previewColorEdit(color) {
        const session = this.#colorEdit;
        if (session === null) {
            return false;
        }
        const converted = toColorInputValue(color);
        if (converted === null) {
            return false;
        }
        if (!this.#isSessionIntact(session)) {
            this.#colorEdit = null;
            return false;
        }
        const item = COLOR_ITEMS[session.target];
        if (session.entries.length > 0) {
            this.#model.updateShapeStyles(session.entries.map((entry) => ({ id: entry.shape.id, style: item.styleOf(entry.original, converted) })));
        }
        if (session.entries.length > 0 && item.remembersFromSelection) {
            this.#rememberFillFromSelection();
        } else {
            const patch = item.newStylePatch(converted, this.#model.getNewShapeStyle());
            if (patch !== null) {
                this.#model.updateNewShapeStyle(patch);
            }
        }
        session.color = converted;
        return true;
    }

    /**
     * ［OK］の確定。`previewColorEdit(color)`の結果を返す値にし、続けて`#finishColorEdit({ alignMixed: true })`で確定する
     * （`color`が受理されなくても、それまでに映した色で確定する）。`alignMixed: true`を渡すのはこの経路だけ。
     * 確定時の色が開いたときの色と同じなら「色を動かしていない」とし（途中で動かして戻した場合も同じ）、混在のときだけ表示中の色で揃えて1件記録し
     * （線・塗りのあり/なしは変えない）、混在でなければ何も変えず記録しない（`#finishColorEdit`）。
     * @param {string} color - 色
     * @returns {boolean} 受理したか（記録が無ければ`false`）
     */
    commitColorEdit(color) {
        if (this.#colorEdit === null) {
            return false;
        }
        const accepted = this.previewColorEdit(color);
        this.#finishColorEdit({ alignMixed: true });
        return accepted;
    }

    /**
     * ［キャンセル］。図形ごとの元の値・直前に使った値・覚えている色を開く前へ戻す（持たない項目は戻さない）。履歴に記録しない。
     * @returns {boolean} 記録があったか（無ければ`false`）
     */
    cancelColorEdit() {
        const session = this.#colorEdit;
        if (session === null) {
            return false;
        }
        this.#colorEdit = null;
        this.#restoreColorEdit(session);
        return true;
    }

    /**
     * キャンバスの上に出すグラデーションのハンドルの位置を求める。反映先`shapes`がちょうど1つ・塗りの反映先`fillShapes`がちょうど1つ・
     * その図形の`fillGradient`が`null`でない（`selectFillGradientShapes`と同じ判定。塗りOFFでグラデーションを保つ図形も含む）ときだけ返し、それ以外は`null`。
     * 図形・直前に使った値・覚えている色を変えない（`getPanelView`を呼ばない）。
     * @returns {import('./FillGradientRules.js').FillGradientHandleView|null} ハンドルの位置（出さないときは`null`）
     */
    getGradientHandleView() {
        const targets = this.#styleTargets();
        if (targets.shapes.length !== 1 || targets.fillShapes.length !== 1 || selectFillGradientShapes(targets.fillShapes).length !== 1) {
            return null;
        }
        return readFillGradientHandleView(targets.fillShapes[0].fillGradient);
    }

    /**
     * グラデーションを引く間の記録を始める（`beginEdit`より前に呼ぶ。冒頭でカラーピッカーの開いた記録を暗黙に確定する）。
     * 反映先は塗りの反映先（`fillShapes`）の全部。0個なら記録を持たず`false`（先に残っていた記録も捨てる）。
     * 開始時の図形のインスタンスと元の`fillColor`・`fillGradient`を控え、単色の図形だけ`#fillExtentBounds`の外枠も控える。
     * 開始時の今の塗りのグラデーション（`getNewShapeStyle().fillGradientTemplate`）も`template`に控える（引き直しの単色・塗りなしの図形に使う）。今の塗りは変えない。
     * @returns {boolean} 記録を始めたか（塗りの反映先が無ければ`false`）
     */
    beginGradientDrag() {
        this.#finishColorEdit();
        const fillShapes = this.#styleTargets().fillShapes;
        if (fillShapes.length === 0) {
            this.#gradientDrag = null;
            return false;
        }
        const fallbackColor = this.getPanelView().fill.color;
        this.#gradientDrag = {
            entries: fillShapes.map((shape) => ({
                shape,
                color: shape.fillColor,
                gradient: shape.fillGradient,
                bounds: shape.fillGradient === null ? this.#fillExtentBounds(shape) : null
            })),
            fallbackColor,
            template: this.#model.getNewShapeStyle().fillGradientTemplate,
            applied: false
        };
        return true;
    }

    /**
     * ハンドルを引いている間の反映（履歴に記録しない）。記録の図形がちょうど1つでグラデーションを持つときだけ、
     * 元の値から毎回`planFillGradientHandleMove`で求めて映す（求められなければ元の値を映す）。直前に使った値は変えない。
     * 記録が無い、図形が1つでない、グラデーションが無ければ`false`。記録の図形が`getShapes()`に1つでも無ければ（入れ替わった）記録を捨てて`false`。
     * @param {'start'|'end'} handle - 引いているハンドル名
     * @param {{x: number, y: number}} point - 引いている点
     * @returns {boolean} 映したか
     */
    previewGradientHandle(handle, point) {
        const session = this.#gradientDrag;
        if (session === null || session.entries.length !== 1 || session.entries[0].gradient === null) {
            return false;
        }
        if (!this.#isSessionIntact(session)) {
            this.#gradientDrag = null;
            return false;
        }
        this.#applyGradientPlans(session, (entry) => planFillGradientHandleMove(entry.color, entry.gradient, handle, point));
        return true;
    }

    /**
     * グラデーションを引き直している間の反映（履歴に記録しない）。記録の全図形へ、元の値から毎回`planFillGradientRedraw`で求めた同じ位置の1本を映す
     * （長さ0などで求められない図形は元の値を映す）。単色・塗りなしの図形には開始時の今の塗りのグラデーション（`session.template`）の種類と2色を付ける（値は`FillGradientRules`）。直前に使った値は変えない。
     * 記録が無ければ`false`。記録の図形が`getShapes()`に1つでも無ければ（入れ替わった）記録を捨てて`false`。
     * @param {{x: number, y: number}} start - 引き始めの点
     * @param {{x: number, y: number}} end - 今の点
     * @returns {boolean} 映したか
     */
    previewGradientRedraw(start, end) {
        const session = this.#gradientDrag;
        if (session === null) {
            return false;
        }
        if (!this.#isSessionIntact(session)) {
            this.#gradientDrag = null;
            return false;
        }
        this.#applyGradientPlans(session, (entry) => planFillGradientRedraw(entry.color, entry.gradient, start, end, entry.bounds, session.fallbackColor, session.template));
        return true;
    }

    /**
     * グラデーションを引く間の記録を終える（記録を外す）。映していて図形が入れ替わっていなければ、`updateShapeStyles`を1回だけ呼ぶ
     * （`restore`が真なら元の値、偽なら今の図形の値のまま＝確定）。確定でも通知を1回起こすのは、呼び出し側が引き直しの線の控えを消してから呼び、
     * この通知の描き直しで線を消すため（値は変わらないので記録は増えない）。
     * @param {boolean} restore - 元の値へ戻すか（中断は真、確定は偽）
     * @returns {boolean} 記録があったか（無ければ`false`）
     */
    endGradientDrag(restore) {
        const session = this.#gradientDrag;
        if (session === null) {
            return false;
        }
        this.#gradientDrag = null;
        if (session.applied && this.#isSessionIntact(session)) {
            this.#model.updateShapeStyles(session.entries.map((entry) => ({
                id: entry.shape.id,
                style: restore ? { fillGradient: entry.gradient, fillColor: entry.color } : { fillGradient: entry.shape.fillGradient, fillColor: entry.shape.fillColor }
            })));
        }
        return true;
    }

    /**
     * 記録の各図形へ、元の値から求めた値を`model.updateShapeStyles`の1回で映す（重ねて映しても崩れない）。
     * `planOf`が`null`を返す図形は元の値へ戻す。`color`を持たない結果は元の`fillColor`のまま。
     * @param {GradientDragSession} session - 記録
     * @param {function(object): (import('./FillGradientRules.js').FillTypePlan|null)} planOf - 図形の記録から当てる値を求める関数
     */
    #applyGradientPlans(session, planOf) {
        this.#model.updateShapeStyles(session.entries.map((entry) => {
            const plan = planOf(entry);
            const style = plan === null
                ? { fillGradient: entry.gradient, fillColor: entry.color }
                : { fillGradient: plan.gradient, fillColor: Object.hasOwn(plan, 'color') ? plan.color : entry.color };
            return { id: entry.shape.id, style };
        }));
        session.applied = true;
    }

    /**
     * カラーピッカーの記録を開く前の状態へ戻す（何も映していなければ何もしない）。先に覚えている色を戻してから
     * （続く通知の`getPanelView()`が開く前の表示に戻るよう。覚えている色を持つ項目だけ）、図形が全部残っていれば元の値へ、直前に使った値を開く前の色と有無へ戻す（持つ項目だけ）。記録しない。
     * @param {ColorEditSession} session - 外した記録
     */
    #restoreColorEdit(session) {
        if (session.color === null) {
            return;
        }
        const item = COLOR_ITEMS[session.target];
        if (item.rememberKey !== null) {
            this.#rememberedColors[item.rememberKey] = session.originalRemembered;
        }
        if (session.entries.length > 0 && this.#isSessionIntact(session)) {
            this.#model.updateShapeStyles(session.entries.map((entry) => ({ id: entry.shape.id, style: item.restoreStyleOf(entry.original) })));
        }
        this.#model.updateNewShapeStyle(session.originalNewStyle);
    }

    /**
     * 記録した図形がすべて現在の図形（`getShapes()`全部）に残っているか。
     * 全部で見る理由：映した後に隠れた・ロックされた図形も、変えられる間に付けた色を記録し終えるため（`getEditableShapes()`にすると、映した後にロックした図形の色が記録されないまま残り、取り消しで戻せなくなる）。
     * @param {{entries: Array<{shape: object}>}} session - 記録（`ColorEditSession`・`GradientDragSession`）
     * @returns {boolean} 残っていればtrue
     */
    #isSessionIntact(session) {
        const current = new Set(this.#model.getShapes());
        return session.entries.every((entry) => current.has(entry.shape));
    }

    /**
     * カラーピッカーの記録を確定する。無ければ何もしない。記録を外し、図形が入れ替わっていれば何もしない（捨てる）。
     * 確定時の色（`color ?? openedColor`）が`openedColor`と同じなら「動かしていない」、違えば「動かした」とする。
     * 動かした：`entries`が空なら何もしない（直前に使った値は映したまま）。それ以外は`entries`を元の値へ戻し、`#recordEdit`で全`entries`へその色を入れて1件（図形の色が文字列になるので「あり」になる。グラデーションは元の値から色だけを差し替える）。
     * 動かしていない：開く前へ戻す（`#restoreColorEdit`）。そのうえで`alignMixed`かつ開いたとき混在かつ`entries`のうち元の値から色が読める（`readColor`が文字列）図形があれば、その図形だけに`openedColor`を入れて1件
     * （色が読めない（`null`）図形は変えない。あり/なしは変えず、直前に使った値は開く前のまま）。それ以外は戻すだけで記録しない。
     * `alignMixed`は［OK］（`commitColorEdit`）だけが`true`で渡し、暗黙の確定（他の変更メソッド・`beginColorEdit`の冒頭。引数なし）では`false`。
     * @param {{alignMixed?: boolean}} [options] - `alignMixed`：動かしていない混在を揃えて記録するか
     */
    #finishColorEdit({ alignMixed = false } = {}) {
        const session = this.#colorEdit;
        if (session === null) {
            return;
        }
        this.#colorEdit = null;
        if (!this.#isSessionIntact(session)) {
            return;
        }
        const item = COLOR_ITEMS[session.target];
        const finalColor = session.color ?? session.openedColor;
        if (finalColor !== session.openedColor) {
            if (session.entries.length === 0) {
                return;
            }
            this.#model.updateShapeStyles(session.entries.map((entry) => ({ id: entry.shape.id, style: item.restoreStyleOf(entry.original) })));
            this.#recordEdit(() => {
                this.#model.updateShapeStyles(session.entries.map((entry) => ({ id: entry.shape.id, style: item.styleOf(entry.original, finalColor) })));
            });
            return;
        }
        this.#restoreColorEdit(session);
        if (!alignMixed || !session.mixed) {
            return;
        }
        const aligned = session.entries.filter((entry) => typeof item.readColor(entry.original) === 'string');
        if (aligned.length === 0) {
            return;
        }
        this.#recordEdit(() => {
            this.#model.updateShapeStyles(aligned.map((entry) => ({ id: entry.shape.id, style: item.styleOf(entry.original, session.openedColor) })));
        });
    }

    /**
     * 線の端・角を変える共通の処理（`setStrokeCap`・`setStrokeJoin`）。冒頭でカラーピッカーの開いた記録を暗黙に確定する。
     * @param {string} key - 図形の共通プロパティ名・直前に使った値のキー（`'strokeCap'`・`'strokeJoin'`）
     * @param {string} value - 変更後の値
     * @param {function(*): boolean} accepts - 値の受理判定（`isStrokeCap`・`isStrokeJoin`）
     * @param {function(object[]): object[]} selectEffective - 効く図形の選び出し（`selectStrokeCapShapes`・`selectStrokeJoinShapes`）
     * @returns {boolean} 受理したか
     */
    #setCapOrJoin(key, value, accepts, selectEffective) {
        this.#finishColorEdit();
        if (!accepts(value)) {
            return false;
        }
        const shapes = this.#styleTargets().shapes;
        if (shapes.length > 0) {
            if (selectEffective(shapes).length === 0) {
                return false;
            }
            this.#recordEdit(() => {
                this.#model.updateShapeStyles(shapes.map((shape) => ({ id: shape.id, style: { [key]: value } })));
            });
        }
        this.#model.updateNewShapeStyle({ [key]: value });
        return true;
    }

    /**
     * 有無の切り替えの共通処理。カラーピッカーの開いた記録を先に確定してから、今の表示内容（`getPanelView`）の有無に
     * `nextEnabledOnToggle`を当てて次の有無を求め、`#setEnabled`と同じ処理で反映する。
     * @param {string} target - 色の項目（`'stroke'`・`'fill'`）
     * @returns {boolean} 受理したか
     */
    #toggleEnabled(target) {
        this.#finishColorEdit();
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
        this.#finishColorEdit();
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
     * グラデーションを置く範囲の外枠（線を含まない）を求める。複合パスの一番下の図形なら複合パスの中の図形すべて、それ以外はその図形1つ。
     * @param {object} shape - 塗りの反映先の図形
     * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null} 外枠
     */
    #fillExtentBounds(shape) {
        const compound = mapCompoundsByShape(this.#model.getCompoundPaths()).get(shape);
        const shapes = compound !== undefined && compound.shapes[0] === shape ? compound.shapes : [shape];
        return this.#measureGeometryBounds(shapes);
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
