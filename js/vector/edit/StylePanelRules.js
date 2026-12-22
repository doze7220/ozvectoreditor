/**
 * 責務: オプションバーのスタイルのまとまりに出す値の算出・色の表示用の変換・線の太さの入力の受理・ON/OFFの次の有無の規則と、
 * スタイルをまとめて当てるときの値（`D`の色・手本の図形から取り込む値）の規則と、線の位置（内側・中央・外側）・線の端・線の角の値の受理と、線の設定の小パネルの選択の欄（位置・端・角）に出す値（`strokeOptions`）の算出と、塗りの設定の小パネルに出す値（`fillSettings`。塗りの種類・始まり／終わりの色・見本・押下の振り分け）の算出を、手順を持つ`ShapeStyleEditor`と分けて担う（`PathJoinRules`と`PathJoiner`と同じ分け方）。
 * 状態を持たずDOMに触れない。importは`./ColorRules.js`の`normalizeHexColor`（色の変換の規則はColorRulesが持つ）と、`./FillGradientRules.js`の`readFillType`・`readGradientStartColor`・`readGradientEndColor`（グラデーションの値の読み出しはFillGradientRulesが持つ）だけ。識別子の「Panel」は表示の部品一般を指す（実体はオプションバー）。
 */
import { normalizeHexColor } from './ColorRules.js';
import { readFillType, readGradientStartColor, readGradientEndColor } from './FillGradientRules.js';

/** @type {number} 線の太さの下限（整数。オプションバーの太さの入力の受理範囲） */
export const STROKE_WIDTH_MIN = 1;

/** @type {number} 線の太さの上限（整数。オプションバーの太さの入力の受理範囲） */
export const STROKE_WIDTH_MAX = 100;

/**
 * 線の位置の値（内側・中央・外側）。`shapes/StrokePosition.js`の値と同じ並びであるべき別の定義（`edit/`は`shapes/`をimportできない）。
 * @type {ReadonlyArray<string>}
 */
const STROKE_POSITION_VALUES = Object.freeze(['inside', 'center', 'outside']);

/**
 * 線の端の値（切り落とし・丸・四角）。`shapes/StrokeCapJoin.js`の`STROKE_CAP`の値に合わせる別の定義（`edit/`は`shapes/`をimportできない）。
 * 一致は`test/common/shapes/StrokeCapJoin.agreement.test.js`で確かめる。
 * @type {ReadonlyArray<string>}
 */
const STROKE_CAP_VALUES = Object.freeze(['butt', 'round', 'square']);

/**
 * 線の角の値（とがった角・丸い角・面取り）。`shapes/StrokeCapJoin.js`の`STROKE_JOIN`の値に合わせる別の定義（`edit/`は`shapes/`をimportできない）。
 * 一致は`test/common/shapes/StrokeCapJoin.agreement.test.js`で確かめる。
 * @type {ReadonlyArray<string>}
 */
const STROKE_JOIN_VALUES = Object.freeze(['miter', 'round', 'bevel']);

/**
 * 色の欄の表示の補足。`''`＝なし、`'mixed'`＝混在、`'unsupported'`＝表示できない色。
 * @typedef {'' | 'mixed' | 'unsupported'} ColorNote
 */

/**
 * 線・塗りの1項目の表示内容。
 * `enabled`の`null`はそろっていない（ボタンの`aria-pressed="mixed"`）、`color`は色の欄にそのまま入れる`#rrggbb`または`#rrggbbaa`（`toColorInputValue`の結果。小文字）、
 * `disabled`は欄を無効にするか（線は常に`false`。塗りは塗りの反映先（`isFillable()`が真の形）が選択中に1つも無いとき`true`）。
 * @typedef {Object} StylePanelColorView
 * @property {boolean|null} enabled - 有無（`null`＝混在）
 * @property {string} color - 色の欄に入れる`#rrggbb`または`#rrggbbaa`
 * @property {ColorNote} colorNote - 色の欄に重ねる表示（混在・表示できない色の覆いと斜線、`title`）の種類
 * @property {boolean} disabled - 欄を無効にするか
 */

/**
 * オプションバーのスタイルのまとまりに出す内容（`palette/OptionBarStyleGroup.js`の同名typedefは、本部品が読むキーだけの部分型の二重定義。形を変えるときは揃える）。
 * @typedef {Object} StylePanelView
 * @property {StylePanelColorView} stroke - 線の表示
 * @property {number|null} strokeWidth - 線の太さ（`null`＝混在）
 * @property {StylePanelColorView} fill - 塗りの表示
 * @property {StrokeOptionsView} strokeOptions - 線の設定の小パネルの選択の欄ごとの表示
 * @property {FillSettingsView} fillSettings - 塗りの設定の小パネル・塗りの色の欄の見本と押下に出す表示（palette/の側はそれぞれ読むキーだけの部分型の二重定義。`palette/FillSettingsPanel.js`の`FillSettingsView`は`type`・`startColor`・`endColor`、`palette/OptionBarStyleGroup.js`は`StylePanelView`の中の`swatchGradient`・`opensPanel`。形を変えるときはそろえる）
 */

/**
 * 塗りの種類の欄の表示内容。`value`は押し込む種類（`null`はどれも押し込まない）、`disabled`は種類ごとに押せないか。
 * @typedef {Object} FillTypeOptionView
 * @property {('solid'|'linear'|'radial'|null)} value - 押し込む種類（`null`＝どれも押し込まない）
 * @property {{solid: boolean, linear: boolean, radial: boolean}} disabled - 種類ごとに押せないか
 */

/**
 * グラデーションの色の欄（始まり・終わり）1つの表示内容（`StylePanelColorView`の色の欄と同じ意味）。
 * @typedef {Object} GradientColorView
 * @property {string} color - 色の欄に入れる`#rrggbb`または`#rrggbbaa`
 * @property {ColorNote} colorNote - 色の欄に重ねる表示の種類
 * @property {boolean} disabled - 欄を無効にするか
 */

/**
 * 塗りの設定の表示内容。
 * `swatchGradient`は塗りの色の欄の見本（グラデーションの図形が無ければ`null`＝単色の見本。あれば一番手前のグラデーションの図形の種類と2色）、
 * `opensPanel`は塗りの色の欄を押したとき塗りの設定の小パネルを開くか（グラデーションの図形が1つ以上あれば`true`）。
 * @typedef {Object} FillSettingsView
 * @property {FillTypeOptionView} type - 塗りの種類の欄
 * @property {GradientColorView} startColor - 始まりの色の欄
 * @property {GradientColorView} endColor - 終わりの色の欄
 * @property {({type: 'linear'|'radial', startColor: string, endColor: string}|null)} swatchGradient - 塗りの色の欄の見本
 * @property {boolean} opensPanel - 塗りの色の欄の押下で小パネルを開くか
 */

/**
 * 線の設定の小パネルの選択の欄1つの表示内容。`value`は押し込む選択肢の値（`null`はどれも押し込みにしない）、`disabled`は欄の選択肢を押せないか。
 * @typedef {Object} StrokeOptionView
 * @property {string|null} value - 押し込む選択肢の値（`null`＝どれも押し込まない）
 * @property {boolean} disabled - 押せないか
 */

/**
 * 線の設定の小パネルの選択の欄ごとの表示（`palette/StrokeSettingsPanel.js`の`StrokeSettingsView`（欄の名前→表示内容の汎用の型`Object<string, StrokeSettingsOptionView>`）の各欄が持つ形は、ここの`StrokeOptionView`と同じ内容。欄の中身の形を変えるときは両方をそろえる）。
 * @typedef {Object} StrokeOptionsView
 * @property {StrokeOptionView} position - 線の位置の欄
 * @property {StrokeOptionView} cap - 線の端の欄
 * @property {StrokeOptionView} join - 線の角の欄
 */

/**
 * 覚えている色（色の欄に最後に表示した色）。
 * @typedef {Object} RememberedColors
 * @property {string} stroke - 線の色（`#rrggbb`または`#rrggbbaa`）
 * @property {string} fill - 塗りの色（`#rrggbb`または`#rrggbbaa`）
 */

/**
 * 直前に使った値（`core/VectorModel.js`の`NewShapeStyle`と同じ形。本モジュールはimportしないため必要な形だけ再掲する）。
 * @typedef {Object} PanelNewShapeStyle
 * @property {boolean} strokeEnabled - 線ありか
 * @property {string} strokeColor - 線の色
 * @property {number} strokeWidth - 線の太さ
 * @property {boolean} fillEnabled - 塗りありか
 * @property {string} fillColor - 塗りの色
 * @property {string} strokePosition - 線の位置（`'inside'`・`'center'`・`'outside'`）
 * @property {string} strokeCap - 線の端（`'butt'`・`'round'`・`'square'`）
 * @property {string} strokeJoin - 線の角（`'miter'`・`'round'`・`'bevel'`）
 * @property {import('./FillGradientRules.js').FillGradientTemplate|null} [fillGradientTemplate] - 今の塗りのグラデーション（種類と2色。`null`または省略＝単色。選んでいないときの塗りの設定の表示に使う）
 */

/**
 * スタイルをまとめて当てるときの値（`ShapeStyleEditor.applyStyle`へ渡す）。自身のプロパティとして持つ項目だけを当てる。
 * `strokeColor`・`fillColor`の`null`は線なし・塗りなし、文字列は線あり・塗りありでその色。値の検証・変換はしない。
 * @typedef {Object} StyleApplication
 * @property {(string|null)} [strokeColor] - 線の色（`null`＝線なし）
 * @property {(string|null)} [fillColor] - 塗りの色（`null`＝塗りなし）
 * @property {(object|null)} [fillGradient] - 塗りのグラデーション（`null`＝単色にする、オブジェクト＝種類と2色を当てる図形ごとの初めの向き・範囲で置く。当てる処理は`ShapeStyleEditor.applyStyle`）
 * @property {number} [strokeWidth] - 線の太さ
 * @property {(string|null)} [strokePosition] - 線の位置（`isStrokePosition`が真のときだけ当てる。`null`＝手本が線の位置を選べない形）
 * @property {string} [strokeCap] - 線の端（`isStrokeCap`が真のときだけ当てる。当てる処理は`ShapeStyleEditor.applyStyle`）
 * @property {string} [strokeJoin] - 線の角（`isStrokeJoin`が真のときだけ当てる。当てる処理は`ShapeStyleEditor.applyStyle`）
 */

/**
 * `D`キーの値：線を黒・塗りを単色の白にする（線あり黒・塗りあり白・グラデーションをやめる。太さは含めない＝変えない）。唯一の定義箇所（凍結）。
 * `core/VectorModel.js`の`DEFAULT_NEW_SHAPE_STYLE`（起動時の直前に使った値。線あり黒・塗りなし・塗りの色は白）とは
 * 色の値が重なるが別の定義（塗りの有無が違い、`edit/`は`core/VectorModel.js`をimportしない）。片方を変えてももう片方は変わらない。
 * @type {Readonly<StyleApplication>}
 */
export const RESET_COLORS_STYLE = Object.freeze({ strokeColor: '#000000', fillColor: '#ffffff', fillGradient: null });

/**
 * 色の文字列を、オプションバーの色の欄に出す形（不透明は`#rrggbb`・半透明は`#rrggbbaa`。小文字）へ変換する。
 * 変換と受理の規則は`ColorRules.normalizeHexColor`（`#rgb`・`#rgba`は展開し、アルファ`ff`は6桁にする）。
 * それ以外（色名・`rgb(...)`・空文字・文字列でない値）は変換しない。名前の「ColorInput」はオプションバーの色の欄を指す。
 * @param {*} color - 色の値
 * @returns {string|null} `#rrggbb`または`#rrggbbaa`（小文字）。変換できなければ`null`
 */
export function toColorInputValue(color) {
    return normalizeHexColor(color);
}

/**
 * 線の太さの入力（`<input type="number">`の`value`の形の文字列）を受理する。
 * 前後の空白を除いて空でなく、`Number`で整数になり、`STROKE_WIDTH_MIN`以上`STROKE_WIDTH_MAX`以下なら受理する（`'1.0'`・`'1e1'`は整数として受理）。
 * @param {*} text - 入力の値
 * @returns {number|null} 受理した太さ。受理しなければ`null`
 */
export function parseStrokeWidthInput(text) {
    if (typeof text !== 'string') {
        return null;
    }
    const trimmed = text.trim();
    if (trimmed === '') {
        return null;
    }
    const value = Number(trimmed);
    if (!Number.isInteger(value) || value < STROKE_WIDTH_MIN || value > STROKE_WIDTH_MAX) {
        return null;
    }
    return value;
}

/**
 * ON/OFFのボタンを押したときの次の有無を求める（今の表示がONならOFF、OFFまたはそろっていないならON）。
 * @param {boolean|null} enabled - 今の表示（true＝ON・false＝OFF・null＝そろっていない）
 * @returns {boolean} 次の有無
 */
export function nextEnabledOnToggle(enabled) {
    return enabled !== true;
}

/**
 * 線の位置の値として受理できるか（`'inside'`・`'center'`・`'outside'`のどれか）。
 * @param {*} value - 値
 * @returns {boolean} 3つのどれかなら`true`
 */
export function isStrokePosition(value) {
    return STROKE_POSITION_VALUES.includes(value);
}

/**
 * 線の端の値として受理できるか（`'butt'`・`'round'`・`'square'`のどれか）。
 * @param {*} value - 値
 * @returns {boolean} 3つのどれかなら`true`
 */
export function isStrokeCap(value) {
    return STROKE_CAP_VALUES.includes(value);
}

/**
 * 線の角の値として受理できるか（`'miter'`・`'round'`・`'bevel'`のどれか）。
 * @param {*} value - 値
 * @returns {boolean} 3つのどれかなら`true`
 */
export function isStrokeJoin(value) {
    return STROKE_JOIN_VALUES.includes(value);
}

/**
 * 図形が線の位置を選べるか（図形の`strokePosition`が文字列か）。`edit/`で「線の位置を選べる図形」を読む唯一の述語（`selectStrokePositionShapes`と`sampleStyleFromShape`が使う）。
 * 選べるかは`shapes/StrokePosition.js`の`resolveStrokePosition`が図形の値に表した結果を読むだけで、`isClosedOutline()`・種別から決め直さない。
 * @param {{strokePosition?: *}} shape - 図形
 * @returns {boolean} 文字列なら`true`
 */
function canSelectStrokePosition(shape) {
    return typeof shape.strokePosition === 'string';
}

/**
 * 図形の配列から、線の位置を選べる図形だけを取り出す（新しい配列。引数を書き換えない）。
 * @param {object[]} shapes - 図形
 * @returns {object[]} `strokePosition`が文字列の図形（順序は元のまま）
 */
export function selectStrokePositionShapes(shapes) {
    return shapes.filter(canSelectStrokePosition);
}

/**
 * 図形の配列から、線の端が効く図形（開いた線）だけを取り出す（新しい配列。引数を書き換えない）。
 * `edit/`で「端が効く図形」を読む唯一の箇所。判定は`shapes/StrokeCapJoin.js`の`resolveStrokeCapJoinUse`が図形の共通メソッド`getStrokeCapJoinUse()`で出す結果を読むだけで、種別・`isClosedOutline()`から決め直さない。
 * @param {Array<{getStrokeCapJoinUse: function(): {cap: boolean, join: boolean}}>} shapes - 図形
 * @returns {object[]} `getStrokeCapJoinUse().cap`が真の図形（順序は元のまま）
 */
export function selectStrokeCapShapes(shapes) {
    return shapes.filter((shape) => shape.getStrokeCapJoinUse().cap === true);
}

/**
 * 図形の配列から、線の角が効く図形（四角・頂点3つ以上のパスなど）だけを取り出す（新しい配列。引数を書き換えない）。
 * `edit/`で「角が効く図形」を読む唯一の箇所。判定の読み方は`selectStrokeCapShapes`と同じ。
 * @param {Array<{getStrokeCapJoinUse: function(): {cap: boolean, join: boolean}}>} shapes - 図形
 * @returns {object[]} `getStrokeCapJoinUse().join`が真の図形（順序は元のまま）
 */
export function selectStrokeJoinShapes(shapes) {
    return shapes.filter((shape) => shape.getStrokeCapJoinUse().join === true);
}

/**
 * 図形の配列から、グラデーションの図形だけを取り出す（新しい配列。引数を書き換えない）。
 * `edit/`で「グラデーションの図形」を読む唯一の述語（`fillGradient`が`null`でも`undefined`でもない図形）。
 * @param {Array<{fillGradient?: *}>} shapes - 図形
 * @returns {object[]} グラデーションの図形（順序は元のまま）
 */
export function selectFillGradientShapes(shapes) {
    return shapes.filter((shape) => shape.fillGradient !== null && shape.fillGradient !== undefined);
}

/**
 * 手本の図形から取り込むスタイルの値を求める（スポイト用。検証・丸め・色の形式の変換はせず、図形を書き換えない）。
 * 線の色・太さは常に、塗りの色は`isFillable()`が真のときだけ取り込む（偽の形は`fillColor`のキーを持たない。今はすべての図形が真で、開いた線も取り込む）。
 * 塗りのグラデーションは、`isFillable()`が真のとき`fillColor`と一緒に`fillGradient`（`null`＝単色、オブジェクト＝グラデーション）を取り込む（偽の形は持たない）。
 * 線の位置は、手本の`strokePosition`が文字列（線の位置を選べる閉じた図形）のときだけ取り込む（開いた線は`strokePosition`のキーを持たない）。
 * 線の端・角は全図形が持つので、手本の種類によらず常に取り込む（`ShapeStyleEditor.applyStyle`が反映先すべてと直前に使った値へ当てる）。
 * 読むのは図形の共通プロパティ`strokeColor`・`strokeWidth`・`strokePosition`・`strokeCap`・`strokeJoin`・`fillColor`・`fillGradient`と`isFillable()`だけ。
 * @param {{strokeColor: (string|null), strokeWidth: number, strokePosition?: (string|null), strokeCap: string, strokeJoin: string, fillColor: (string|null), fillGradient?: (object|null), isFillable: function(): boolean}} shape - 手本の図形
 * @returns {StyleApplication} 取り込む値（呼ぶたびに新しいオブジェクト）
 */
export function sampleStyleFromShape(shape) {
    const style = { strokeColor: shape.strokeColor, strokeWidth: shape.strokeWidth };
    if (shape.isFillable()) {
        style.fillColor = shape.fillColor;
        style.fillGradient = shape.fillGradient ?? null;
    }
    if (canSelectStrokePosition(shape)) {
        style.strokePosition = shape.strokePosition;
    }
    style.strokeCap = shape.strokeCap;
    style.strokeJoin = shape.strokeJoin;
    return style;
}

/**
 * 図形の配列から、色の項目（線または塗り）の有無・表示する色・補足を決める（線と塗りで共有する）。
 * 有無は、全図形が文字列なら`true`・全図形が文字列でなければ`false`・混在なら`null`。
 * 色は文字列の図形だけで決め、1つも無ければ`remembered`、あれば最も手前（配列の最後）の図形の色の変換結果（変換できなければ`remembered`）。
 * 補足は、色の文字列の種類（完全一致）が2つ以上なら`'mixed'`、1つで変換できなければ`'unsupported'`、それ以外は`''`。
 * 図形は書き換えない。
 * @param {object[]} shapes - 対象の図形（描画順。1個以上）
 * @param {'strokeColor'|'fillColor'} key - 読む図形のプロパティ名
 * @param {string} remembered - 覚えている色（`#rrggbb`または`#rrggbbaa`）
 * @returns {{enabled: boolean|null, color: string, colorNote: ColorNote}} 決めた内容
 */
function resolveColorView(shapes, key, remembered) {
    const colors = shapes.map((shape) => shape[key]).filter((color) => typeof color === 'string');
    let enabled = null;
    if (colors.length === shapes.length) {
        enabled = true;
    } else if (colors.length === 0) {
        enabled = false;
    }
    if (colors.length === 0) {
        return { enabled, color: remembered, colorNote: '' };
    }
    const converted = toColorInputValue(colors[colors.length - 1]);
    let colorNote = '';
    if (new Set(colors).size >= 2) {
        colorNote = 'mixed';
    } else if (converted === null) {
        colorNote = 'unsupported';
    }
    return { enabled, color: converted ?? remembered, colorNote };
}

/**
 * 直前に使った値の1項目（有無と色）を、そのまま表示内容にする。
 * @param {boolean} enabled - 有無
 * @param {string} color - 色の文字列
 * @param {string} remembered - 変換できないときに表示する、覚えている色
 * @returns {StylePanelColorView} 表示内容
 */
function newShapeColorView(enabled, color, remembered) {
    return { enabled, color: toColorInputValue(color) ?? remembered, colorNote: '', disabled: false };
}

/**
 * 線の設定の小パネルの「線の位置」の欄の表示内容を求める。
 * 選んでいない（`targetShapes`が空）なら`{value: 直前に使った値（受理できなければ null）, disabled: false}`。
 * 反映先に線の位置を選べる図形があれば、その値がそろっていればその値・そろっていなければ`null`で、`disabled: false`。
 * 反映先があって線の位置を選べる図形が1つも無い（開いた線だけ）なら`{value: null, disabled: true}`。
 * @param {object[]} targetShapes - 反映先の図形（選んでいなければ空）
 * @param {string} newShapeStylePosition - 直前に使った値の線の位置
 * @returns {StrokeOptionView} 表示内容
 */
function buildPositionOptionView(targetShapes, newShapeStylePosition) {
    if (targetShapes.length === 0) {
        return { value: isStrokePosition(newShapeStylePosition) ? newShapeStylePosition : null, disabled: false };
    }
    const selectable = selectStrokePositionShapes(targetShapes);
    if (selectable.length === 0) {
        return { value: null, disabled: true };
    }
    const first = selectable[0].strokePosition;
    return { value: selectable.every((shape) => shape.strokePosition === first) ? first : null, disabled: false };
}

/**
 * 線の設定の小パネルの「線の端」「線の角」の欄の表示内容を求める。
 * 選んでいない（`targetShapes`が空）なら`{value: 直前に使った値（`accepts`が偽なら null）, disabled: false}`。
 * 反映先に効く図形（`effectiveShapes`）があれば、その`key`の値がそろっていればその値・そろっていなければ`null`で、`disabled: false`。
 * 反映先があって効く図形が1つも無いなら`{value: null, disabled: true}`。
 * @param {object[]} targetShapes - 反映先の図形（選んでいなければ空）
 * @param {object[]} effectiveShapes - 反映先のうち、その欄が効く図形（`selectStrokeCapShapes`・`selectStrokeJoinShapes`の結果）
 * @param {'strokeCap'|'strokeJoin'} key - 読む図形のプロパティ名
 * @param {*} newShapeValue - 直前に使った値
 * @param {function(*): boolean} accepts - 値の受理（`isStrokeCap`・`isStrokeJoin`）
 * @returns {StrokeOptionView} 表示内容
 */
function buildEffectiveOptionView(targetShapes, effectiveShapes, key, newShapeValue, accepts) {
    if (targetShapes.length === 0) {
        return { value: accepts(newShapeValue) ? newShapeValue : null, disabled: false };
    }
    if (effectiveShapes.length === 0) {
        return { value: null, disabled: true };
    }
    const first = effectiveShapes[0][key];
    return { value: effectiveShapes.every((shape) => shape[key] === first) ? first : null, disabled: false };
}

/**
 * 線の設定の小パネルの選択の欄ごとの表示内容（位置・端・角）を求める。
 * @param {object[]} targetShapes - 反映先の図形（選んでいなければ空）
 * @param {PanelNewShapeStyle} newShapeStyle - 直前に使った値
 * @returns {StrokeOptionsView} 欄ごとの表示内容
 */
function buildStrokeOptionsView(targetShapes, newShapeStyle) {
    return {
        position: buildPositionOptionView(targetShapes, newShapeStyle.strokePosition),
        cap: buildEffectiveOptionView(
            targetShapes, selectStrokeCapShapes(targetShapes), 'strokeCap', newShapeStyle.strokeCap, isStrokeCap),
        join: buildEffectiveOptionView(
            targetShapes, selectStrokeJoinShapes(targetShapes), 'strokeJoin', newShapeStyle.strokeJoin, isStrokeJoin),
    };
}

/**
 * グラデーションの色の欄（始まり・終わり）1つの表示内容を、色の文字列の並びから求める（図形の選択中と、今の塗り（選んでいないとき）で共有する）。
 * 並びが空なら`{color: fallbackColor, colorNote: '', disabled: true}`。
 * あれば色は一番手前（配列の最後）の色の変換結果（変換できなければ`fallbackColor`）、補足は色の文字列の種類が2つ以上なら`'mixed'`・1つで変換できなければ`'unsupported'`・それ以外`''`、`disabled: false`。
 * @param {Array<(string|null)>} colors - 色の文字列の並び（描画順。一番手前が最後。図形なら反映先のグラデーションの図形から読んだ色、今の塗りなら1つの色）
 * @param {string} fallbackColor - 色の欄に出す控えの色
 * @returns {GradientColorView} 表示内容
 */
function buildGradientColorView(colors, fallbackColor) {
    if (colors.length === 0) {
        return { color: fallbackColor, colorNote: '', disabled: true };
    }
    const converted = toColorInputValue(colors[colors.length - 1]);
    let colorNote = '';
    if (new Set(colors).size >= 2) {
        colorNote = 'mixed';
    } else if (converted === null) {
        colorNote = 'unsupported';
    }
    return { color: converted ?? fallbackColor, colorNote, disabled: false };
}

/**
 * 塗りの設定の表示内容（`fillSettings`）を求める。
 * 種類：選んでいない（`hasSelection`が偽）なら今の塗りのグラデーション（`template`）から決め、`{value: template ? template.type : 'solid', disabled: すべてfalse}`（3つとも押せる）、
 * 塗りの反映先が0個なら`{value: null, disabled: すべてtrue}`、
 * それ以外は反映先の種類（`readFillType`）がそろっていればその値・そろっていなければ`null`で`disabled`はすべて`false`。
 * 色の欄・見本・`opensPanel`は、選んでいるときはグラデーションの図形（`selectFillGradientShapes`）の一番手前の図形の値、
 * 選んでいないときは`template`の2色（`template`が`null`＝単色なら色の欄は`fallbackColor`で押せず、見本なし・`opensPanel`は`false`。`template`があれば色の欄は押せて見本はその種類と2色・`opensPanel`は`true`）から決める。
 * 色の欄の求め方は`buildGradientColorView`で共有する（読めない色は控えの色と`'unsupported'`）。
 * @param {boolean} hasSelection - 図形を1個以上選んでいるか
 * @param {object[]} fillShapes - 塗りの反映先の図形（選んでいなければ空）
 * @param {string} fallbackColor - 色の欄に出す控えの色（`fill.color`）
 * @param {import('./FillGradientRules.js').FillGradientTemplate|null} template - 今の塗りのグラデーション（選んでいるときは見ない。`null`＝単色）
 * @returns {FillSettingsView} 表示内容
 */
function buildFillSettingsView(hasSelection, fillShapes, fallbackColor, template) {
    let type;
    if (!hasSelection) {
        type = { value: template ? template.type : 'solid', disabled: { solid: false, linear: false, radial: false } };
    } else if (fillShapes.length === 0) {
        type = { value: null, disabled: { solid: true, linear: true, radial: true } };
    } else {
        const first = readFillType(fillShapes[0].fillGradient);
        const same = fillShapes.every((shape) => readFillType(shape.fillGradient) === first);
        type = { value: same ? first : null, disabled: { solid: false, linear: false, radial: false } };
    }
    let frontType = null;
    let startColors = [];
    let endColors = [];
    if (!hasSelection) {
        if (template) {
            frontType = template.type;
            startColors = [template.startColor];
            endColors = [template.endColor];
        }
    } else {
        const gradientShapes = selectFillGradientShapes(fillShapes);
        if (gradientShapes.length > 0) {
            frontType = gradientShapes[gradientShapes.length - 1].fillGradient.type;
        }
        startColors = gradientShapes.map((shape) => readGradientStartColor(shape.fillGradient));
        endColors = gradientShapes.map((shape) => readGradientEndColor(shape.fillGradient));
    }
    const startColor = buildGradientColorView(startColors, fallbackColor);
    const endColor = buildGradientColorView(endColors, fallbackColor);
    const swatchGradient = frontType === null
        ? null
        : { type: frontType, startColor: startColor.color, endColor: endColor.color };
    return { type, startColor, endColor, swatchGradient, opensPanel: frontType !== null };
}

/**
 * 塗りの色の欄の補足を、グラデーションの図形があるときの規則で決める。
 * 塗りの反映先がすべてグラデーションの図形で、種類・始まりの色・終わりの色がすべて同じなら`''`、それ以外（単色が混ざる・グラデーションがそろわない）は`'mixed'`。
 * @param {object[]} fillShapes - 塗りの反映先の図形（グラデーションの図形が1つ以上ある）
 * @returns {ColorNote} 補足
 */
function resolveGradientFillNote(fillShapes) {
    const first = fillShapes[0].fillGradient;
    const same = fillShapes.every((shape) => {
        const gradient = shape.fillGradient;
        return gradient !== null && gradient !== undefined
            && gradient.type === first?.type
            && readGradientStartColor(gradient) === readGradientStartColor(first)
            && readGradientEndColor(gradient) === readGradientEndColor(first);
    });
    return same ? '' : 'mixed';
}

/**
 * オプションバーのスタイルのまとまりに出す内容を求める（DOMに触れない純粋な関数。引数を書き換えない）。
 * 図形を1個以上選んでいるときは選択中の図形から、選んでいないときは直前に使った値から決める。
 * 太さは線の有無にかかわらず全図形の`strokeWidth`が`===`でそろえばその値、違えば`null`。
 * 塗りは`fillableShapes`（省くと`selectedShapes`のうち`isFillable()`が真の図形）だけで決め、1つも無ければ無効（`disabled: true`・`enabled: false`・`color: rememberedColors.fill`）。
 * 線の設定の小パネルの選択の欄（`strokeOptions`）は`buildPositionOptionView`・`buildEffectiveOptionView`の判定で決める（位置は線の位置を選べる図形、端は`selectStrokeCapShapes`・角は`selectStrokeJoinShapes`の図形で決める）。
 * 読むのは図形の共通プロパティ`strokeColor`・`strokeWidth`・`strokePosition`・`strokeCap`・`strokeJoin`・`fillColor`・`fillGradient`と`isFillable()`・`getStrokeCapJoinUse()`だけ。
 * 塗りの設定（`fillSettings`）は`buildFillSettingsView`で決める（選んでいないときは`newShapeStyle.fillGradientTemplate`から。種類は3つとも押せ、色の欄・見本・`opensPanel`は今の塗りがグラデーションのときだけ有効）。グラデーションの図形があるとき`fill.colorNote`は、反映先がすべてグラデーションの図形で種類・始まりの色・終わりの色が同じなら`''`、それ以外は`'mixed'`（`fill`のほかのキーは変えない）。
 * @param {Object} params - 引数
 * @param {object[]} params.selectedShapes - 選択中の図形（描画順＝重なり順で最も手前が最後）
 * @param {object[]} [params.fillableShapes] - 塗りの欄を決める図形（省くと`selectedShapes`のうち`isFillable()`が真のもの）
 * @param {PanelNewShapeStyle} params.newShapeStyle - 直前に使った値
 * @param {RememberedColors} params.rememberedColors - 覚えている色
 * @returns {StylePanelView} オプションバーのスタイルのまとまりに出す内容
 */
export function buildStylePanelView({ selectedShapes, fillableShapes, newShapeStyle, rememberedColors }) {
    if (selectedShapes.length === 0) {
        return {
            stroke: newShapeColorView(newShapeStyle.strokeEnabled, newShapeStyle.strokeColor, rememberedColors.stroke),
            strokeWidth: newShapeStyle.strokeWidth,
            fill: newShapeColorView(newShapeStyle.fillEnabled, newShapeStyle.fillColor, rememberedColors.fill),
            strokeOptions: buildStrokeOptionsView([], newShapeStyle),
            fillSettings: buildFillSettingsView(
                false, [], toColorInputValue(newShapeStyle.fillColor) ?? rememberedColors.fill, newShapeStyle.fillGradientTemplate ?? null),
        };
    }
    const firstWidth = selectedShapes[0].strokeWidth;
    const strokeWidth = selectedShapes.every((shape) => shape.strokeWidth === firstWidth) ? firstWidth : null;
    const fillShapes = fillableShapes ?? selectedShapes.filter((shape) => shape.isFillable());
    const fill = fillShapes.length === 0
        ? { enabled: false, color: rememberedColors.fill, colorNote: '', disabled: true }
        : { ...resolveColorView(fillShapes, 'fillColor', rememberedColors.fill), disabled: false };
    const fillSettings = buildFillSettingsView(true, fillShapes, fill.color, null);
    if (fillSettings.opensPanel) {
        fill.colorNote = resolveGradientFillNote(fillShapes);
    }
    return {
        stroke: { ...resolveColorView(selectedShapes, 'strokeColor', rememberedColors.stroke), disabled: false },
        strokeWidth,
        fill,
        strokeOptions: buildStrokeOptionsView(selectedShapes, newShapeStyle),
        fillSettings,
    };
}
