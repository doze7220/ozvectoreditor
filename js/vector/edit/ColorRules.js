/**
 * 責務: 色の文字列の読み書きと受理（16進の形・不透明は6桁/半透明は8桁）、色相・彩度・明度との変換、
 * アルファと不透明度の%の換算、カラーピッカーの状態の更新と表示内容の算出の規則を担う。
 * 状態を持たずDOMに触れず、importを持たない。線・塗りを知らない。
 */

/**
 * 色の持ち方と受け方（本ファイルが唯一の持ち主）
 *
 * - 書く形：不透明（アルファ255）は `#rrggbb`、半透明（アルファ0〜254）は `#rrggbbaa`
 *   （`aa` はアルファ0〜255の16進2桁）。すべて小文字。アプリが書く色の文字列はこの2つだけ。
 * - 読む形（図形の色の文字列として受ける形）：`#` ＋ 16進3・4・6・8桁（大文字小文字を問わない。
 *   3・4桁は各桁を2回並べる）。前後の空白・`#` なしは受けない（CSSの色として正しくない文字列を
 *   図形の色として扱わないため）。色名・`rgb(...)` などは「表示できない色」として null にする。
 * - 16進の欄の受理：前後の空白を除き、先頭の `#` は有っても無くてもよく、大文字小文字を問わず
 *   3・6・8桁を受ける。4桁は受けない（6桁を打つ途中の4桁目で不透明度が変わらないように）。
 *   3・6桁は色だけを変え（アルファは今のまま）、8桁はアルファも変える。
 * - 不透明度の欄の受理：前後の空白を除いて空でなく、Number で整数になり0以上100以下。
 * - %とアルファの換算：%→アルファ＝Math.round(p * 255 / 100)。アルファ→%は、255なら100、0なら0、
 *   それ以外は1〜99へ切り詰めた Math.round(a * 100 / 255)（「100% ⇔ 255（6桁）」「0% ⇔ 0」にそろえるため。
 *   丸めだけだとアルファ254が100%と表示されるのに8桁で持つことになり、アルファ1が0%と表示される）。
 *   %→アルファ→% はどの整数の%でも元に戻る。
 * - 色相・彩度・明度：色相 0≦h≦360（360は0と同じ色。上端の位置を保つため状態では360も持つ）、
 *   彩度・明度は0〜1の小数。RGBへは各成分を Math.round で0〜255の整数にする。
 * - 色相を保つ：四角・帯は割合からその軸だけを変える（RGBから求め直さない）ので、彩度・明度を0に
 *   しても色相は変わらない。16進の欄から入れたときだけRGBから求め直し、灰色（最大＝最小）では
 *   色相を、黒（最大＝0）では色相と彩度を今の状態のまま保つ。
 * - 公開する口は export の11個だけ（テストのためだけの export はしない。テストは公開する口を通す）。
 */

/**
 * RGBAの色。いずれも0〜255の整数。aはアルファ（255＝不透明）。
 * @typedef {{r: number, g: number, b: number, a: number}} RgbaColor
 */

/**
 * カラーピッカーの状態。hは0〜360の小数、s・vは0〜1の小数、aは0〜255の整数。
 * @typedef {{h: number, s: number, v: number, a: number}} ColorPickerState
 */

/**
 * カラーピッカーの小窓に当てる表示内容。squareX・squareY・hueY・alphaYは0〜1（要素の左上からの割合）。
 * @typedef {Object} ColorPickerView
 * @property {number} squareX 色の四角のつまみの横位置（＝彩度）
 * @property {number} squareY 色の四角のつまみの縦位置（＝1 - 明度）
 * @property {number} hueY 色相の帯のつまみの縦位置（＝1 - h / 360）
 * @property {number} alphaY アルファの帯のつまみの縦位置（＝1 - a / 255）
 * @property {string} hueColor 色相h・彩度1・明度1の `#rrggbb`（色の四角の地）
 * @property {string} alphaStartColor 今の色の不透明の `#rrggbb`（アルファの帯の上端）
 * @property {string} alphaEndColor 同じ色の `#rrggbb00`（アルファの帯の下端）
 * @property {string} color 今の色
 * @property {string} originalColor 開いたときの色（引数のまま）
 * @property {string} hexText 今の色のRGBの `#rrggbb`（アルファを含めない）
 * @property {string} opacityText 不透明度の%の文字列
 */

const HEX_COLOR_PATTERN = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const HEX_INPUT_PATTERN = /^([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

/**
 * 値を0〜1へ切り詰める。
 * @param {number} value 有限の数
 * @returns {number} 0〜1に切り詰めた値
 */
function clamp(value) {
    return Math.min(1, Math.max(0, value));
}

/**
 * 16進の文字列（3・4・6・8桁。`#`なし）をRGBAにする。3・4桁は各桁を2回並べる。
 * @param {string} digits 16進の桁だけの文字列
 * @returns {RgbaColor} アルファの無い形は a = 255
 */
function digitsToRgba(digits) {
    const full = digits.length <= 4
        ? digits.split('').map((ch) => ch + ch).join('')
        : digits;
    return {
        r: parseInt(full.slice(0, 2), 16),
        g: parseInt(full.slice(2, 4), 16),
        b: parseInt(full.slice(4, 6), 16),
        a: full.length === 8 ? parseInt(full.slice(6, 8), 16) : 255
    };
}

/**
 * 図形の色の文字列（`#`＋16進3・4・6・8桁）を読む。
 * @param {*} color 色の文字列
 * @returns {RgbaColor|null} 読めなければ null
 */
function parseHexColor(color) {
    if (typeof color !== 'string') return null;
    const match = HEX_COLOR_PATTERN.exec(color);
    if (!match) return null;
    return digitsToRgba(match[1]);
}

/**
 * 0〜255の整数を2桁の小文字の16進にする。
 * @param {number} value 0〜255の整数
 * @returns {string} 2桁の16進
 */
function toHex2(value) {
    return value.toString(16).padStart(2, '0');
}

/**
 * RGBAを色の文字列に書く。アルファ255なら `#rrggbb`、それ以外は `#rrggbbaa`。
 * @param {RgbaColor} rgba 色
 * @returns {string} 小文字の色の文字列
 */
function formatHexColor(rgba) {
    const base = `#${toHex2(rgba.r)}${toHex2(rgba.g)}${toHex2(rgba.b)}`;
    return rgba.a === 255 ? base : `${base}${toHex2(rgba.a)}`;
}

/**
 * 色の文字列を正規の形（小文字・不透明は6桁・半透明は8桁）にする。
 * @param {*} color 色の文字列
 * @returns {string|null} 読めなければ null
 */
export function normalizeHexColor(color) {
    const rgba = parseHexColor(color);
    return rgba ? formatHexColor(rgba) : null;
}

/**
 * 図形の色の文字列（読む形）を読み、同じRGBでアルファ0の `#rrggbb00`（小文字）にする。
 * @param {*} color 色の文字列
 * @returns {string|null} 読めなければ null
 */
export function toTransparentHexColor(color) {
    const rgba = parseHexColor(color);
    return rgba ? formatHexColor({ r: rgba.r, g: rgba.g, b: rgba.b, a: 0 }) : null;
}

/**
 * 16進の欄の文字を受理する。前後の空白を除き、先頭の `#` を1つまで除いた残りが3・6・8桁なら受ける（4桁は受けない）。
 * @param {*} text 欄の文字
 * @returns {{r: number, g: number, b: number, a: (number|null)}|null} 3・6桁は a = null（今のアルファのまま）。不正なら null
 */
function parseHexInput(text) {
    if (typeof text !== 'string') return null;
    let body = text.trim();
    if (body.startsWith('#')) body = body.slice(1);
    if (!HEX_INPUT_PATTERN.test(body)) return null;
    const rgba = digitsToRgba(body);
    return { r: rgba.r, g: rgba.g, b: rgba.b, a: body.length === 8 ? rgba.a : null };
}

/**
 * 不透明度の欄の文字を受理する。前後の空白を除いて空でなく、整数で0以上100以下。
 * @param {*} text 欄の文字
 * @returns {number|null} 0〜100の整数。不正なら null
 */
function parseOpacityInput(text) {
    if (typeof text !== 'string') return null;
    const trimmed = text.trim();
    if (trimmed === '') return null;
    const value = Number(trimmed);
    if (!Number.isInteger(value) || value < 0 || value > 100) return null;
    return value;
}

/**
 * 不透明度の%をアルファ（0〜255）にする。
 * @param {number} percent 0〜100の整数
 * @returns {number} 0〜255の整数
 */
function percentToAlpha(percent) {
    return Math.round(percent * 255 / 100);
}

/**
 * アルファ（0〜255）を不透明度の%にする。255→100、0→0、それ以外は1〜99へ切り詰める。
 * @param {number} alpha 0〜255の整数
 * @returns {number} 0〜100の整数
 */
function alphaToPercent(alpha) {
    if (alpha === 255) return 100;
    if (alpha === 0) return 0;
    return Math.min(99, Math.max(1, Math.round(alpha * 100 / 255)));
}

/**
 * 色相・彩度・明度をRGBにする。hが360なら0として扱う。各成分は Math.round で0〜255の整数。
 * @param {number} h 色相（0〜360）
 * @param {number} s 彩度（0〜1）
 * @param {number} v 明度（0〜1）
 * @returns {{r: number, g: number, b: number}} RGB
 */
function hsvToRgb(h, s, v) {
    const hue = (h >= 360 ? 0 : h) / 60;
    const sector = Math.floor(hue);
    const f = hue - sector;
    const p = v * (1 - s);
    const q = v * (1 - s * f);
    const t = v * (1 - s * (1 - f));
    let rgb;
    switch (sector) {
        case 0: rgb = [v, t, p]; break;
        case 1: rgb = [q, v, p]; break;
        case 2: rgb = [p, v, t]; break;
        case 3: rgb = [p, q, v]; break;
        case 4: rgb = [t, p, v]; break;
        default: rgb = [v, p, q]; break;
    }
    return {
        r: Math.round(rgb[0] * 255),
        g: Math.round(rgb[1] * 255),
        b: Math.round(rgb[2] * 255)
    };
}

/**
 * RGBを色相・彩度・明度にする。最大＝最小（灰色・黒・白）なら色相を、最大＝0（黒）なら彩度も previous のまま保つ。
 * @param {{r: number, g: number, b: number}} rgb RGB（0〜255の整数）
 * @param {{h: number, s: number}} previous 保つ色相・彩度
 * @returns {{h: number, s: number, v: number}} h は 0≦h＜360
 */
function rgbToHsv(rgb, previous) {
    const max = Math.max(rgb.r, rgb.g, rgb.b);
    const min = Math.min(rgb.r, rgb.g, rgb.b);
    const delta = max - min;
    const v = max / 255;
    if (max === 0) return { h: previous.h, s: previous.s, v };
    const s = delta / max;
    if (delta === 0) return { h: previous.h, s, v };
    let h;
    if (max === rgb.r) {
        h = ((rgb.g - rgb.b) / delta) % 6;
    } else if (max === rgb.g) {
        h = (rgb.b - rgb.r) / delta + 2;
    } else {
        h = (rgb.r - rgb.g) / delta + 4;
    }
    h *= 60;
    if (h < 0) h += 360;
    return { h, s, v };
}

/**
 * 色の文字列からカラーピッカーの状態を作る。
 * @param {*} color 色の文字列
 * @returns {ColorPickerState|null} 読めなければ null
 */
export function pickerStateFromColor(color) {
    const rgba = parseHexColor(color);
    if (!rgba) return null;
    const hsv = rgbToHsv(rgba, { h: 0, s: 0 });
    return { h: hsv.h, s: hsv.s, v: hsv.v, a: rgba.a };
}

/**
 * カラーピッカーの状態から色の文字列を作る。
 * @param {ColorPickerState} state 状態
 * @returns {string} `#rrggbb` または `#rrggbbaa`
 */
export function colorFromPickerState(state) {
    return formatHexColor({ ...hsvToRgb(state.h, state.s, state.v), a: state.a });
}

/**
 * 色の四角の押下位置（要素に対する割合）で彩度・明度を更新する。0〜1へ切り詰める。有限でない値はその軸を変えない。
 * @param {ColorPickerState} state 今の状態
 * @param {number} x 横の割合（→彩度）
 * @param {number} y 縦の割合（→1 - 明度）
 * @returns {ColorPickerState} 新しい状態
 */
export function updateStateFromSquare(state, x, y) {
    return {
        ...state,
        s: Number.isFinite(x) ? clamp(x) : state.s,
        v: Number.isFinite(y) ? 1 - clamp(y) : state.v
    };
}

/**
 * 色相の帯の押下位置（要素に対する割合）で色相を更新する。上端＝360。有限でない値は変えない。
 * @param {ColorPickerState} state 今の状態
 * @param {number} y 縦の割合
 * @returns {ColorPickerState} 新しい状態
 */
export function updateStateFromHue(state, y) {
    if (!Number.isFinite(y)) return { ...state };
    return { ...state, h: (1 - clamp(y)) * 360 };
}

/**
 * アルファの帯の押下位置（要素に対する割合）でアルファを更新する。上端＝255。有限でない値は変えない。
 * @param {ColorPickerState} state 今の状態
 * @param {number} y 縦の割合
 * @returns {ColorPickerState} 新しい状態
 */
export function updateStateFromAlpha(state, y) {
    if (!Number.isFinite(y)) return { ...state };
    return { ...state, a: Math.round((1 - clamp(y)) * 255) };
}

/**
 * 16進の欄の文字で状態を更新する。RGBから求め直し、灰色・黒では色相（と彩度）を今の状態のまま保つ。
 * 3・6桁はアルファを今のまま、8桁はアルファも変える。
 * @param {ColorPickerState} state 今の状態
 * @param {*} text 欄の文字
 * @returns {ColorPickerState|null} 受理できなければ null
 */
export function updateStateFromHexInput(state, text) {
    const parsed = parseHexInput(text);
    if (!parsed) return null;
    const hsv = rgbToHsv(parsed, state);
    return { h: hsv.h, s: hsv.s, v: hsv.v, a: parsed.a === null ? state.a : parsed.a };
}

/**
 * 不透明度の欄の文字で状態のアルファを更新する。
 * @param {ColorPickerState} state 今の状態
 * @param {*} text 欄の文字
 * @returns {ColorPickerState|null} 受理できなければ null
 */
export function updateStateFromOpacityInput(state, text) {
    const percent = parseOpacityInput(text);
    if (percent === null) return null;
    return { ...state, a: percentToAlpha(percent) };
}

/**
 * 状態から小窓に当てる表示内容を作る。
 * @param {ColorPickerState} state 状態
 * @param {string} originalColor 開いたときの色（そのまま入れる）
 * @returns {ColorPickerView} 表示内容
 */
export function buildColorPickerView(state, originalColor) {
    const rgb = hsvToRgb(state.h, state.s, state.v);
    const hueRgb = hsvToRgb(state.h, 1, 1);
    return {
        squareX: state.s,
        squareY: 1 - state.v,
        hueY: 1 - state.h / 360,
        alphaY: 1 - state.a / 255,
        hueColor: formatHexColor({ ...hueRgb, a: 255 }),
        alphaStartColor: formatHexColor({ ...rgb, a: 255 }),
        alphaEndColor: formatHexColor({ ...rgb, a: 0 }),
        color: colorFromPickerState(state),
        originalColor,
        hexText: formatHexColor({ ...rgb, a: 255 }),
        opacityText: String(alphaToPercent(state.a))
    };
}

/**
 * 色相の帯の上から下への色（色相360・300・240・180・120・60・0の純色）を返す。
 * @returns {string[]} 7色の `#rrggbb`（呼ぶたびに新しい配列）
 */
export function buildHueGradientColors() {
    return [360, 300, 240, 180, 120, 60, 0].map((h) =>
        formatHexColor({ ...hsvToRgb(h, 1, 1), a: 255 }));
}
