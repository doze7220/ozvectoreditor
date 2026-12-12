/**
 * 責務: フリーハンドの精度（当てはめの許容誤差。画面上のpx）の範囲・刻み・初期値と、入力の文字列の直し方・保存の文字列の読み直しと形の規則（状態・DOMを持たない）。
 * import なし。localStorage は呼ばない（呼ぶのは io/FreehandToleranceStorage）。
 */

/**
 * 精度の最小値（画面上のpx）。
 * @type {number}
 */
export const FREEHAND_TOLERANCE_MIN = 0.5;

/**
 * 精度の最大値（画面上のpx）。
 * @type {number}
 */
export const FREEHAND_TOLERANCE_MAX = 10;

/**
 * 欄の矢印・キーで動かすときの刻み（画面上のpx）。手で打った値は刻みの倍数でなくても範囲の中ならそのまま使う。
 * @type {number}
 */
export const FREEHAND_TOLERANCE_STEP = 0.5;

/**
 * 精度の初期値（画面上のpx）。初期値の正本はここだけ（`FreehandRules`・`index.html`に書かない）。
 * 精度の意味：当てはめの許容誤差を画面上のpxで表した値。小さいほど点が増えて跡に近く、大きいほど点が減ってなめらか。
 * 表示の倍率で変わらない（ワールド座標の長さへの換算は`FreehandRules.resolveFreehandFitLengths`）。
 * 角の見分け（`CurveFitRules.CORNER_ANGLE_DEGREES`）・間引きの距離・角の見分けの範囲には効かない。
 * @type {number}
 */
export const DEFAULT_FREEHAND_TOLERANCE = 2;

/**
 * 精度として正しい値か（有限の数で、最小値以上最大値以下）。
 * @param {*} value 調べる値
 * @returns {boolean}
 */
export function isValidFreehandTolerance(value) {
    return typeof value === 'number'
        && Number.isFinite(value)
        && value >= FREEHAND_TOLERANCE_MIN
        && value <= FREEHAND_TOLERANCE_MAX;
}

/**
 * 空白を除いて空でない文字列を数に読む。読めなければ`null`。
 * @param {*} text 読む値
 * @returns {number|null} 有限の数、または`null`
 */
function parseFiniteNumber(text) {
    if (typeof text !== 'string') return null;
    const trimmed = text.trim();
    if (trimmed === '') return null;
    const number = Number(trimmed);
    return Number.isFinite(number) ? number : null;
}

/**
 * 欄の文字列を精度の値に読む。範囲の中はそのまま（0.5の倍数でなくてもそのまま）、範囲の外は近い端に直す。
 * 文字列でない・空・数でないときは直前の値（直前の値が正しくなければ初期値）。
 * @param {*} text 欄の文字列
 * @param {*} previous 直前の値
 * @returns {number} 正しい精度の値
 */
export function resolveFreehandToleranceInput(text, previous) {
    const number = parseFiniteNumber(text);
    if (number === null) {
        return isValidFreehandTolerance(previous) ? previous : DEFAULT_FREEHAND_TOLERANCE;
    }
    return Math.min(FREEHAND_TOLERANCE_MAX, Math.max(FREEHAND_TOLERANCE_MIN, number));
}

/**
 * 保存の文字列を読み直す。例外を投げない。
 * 正しい値ならその値、`null`・壊れている・範囲外は初期値。
 * @param {*} text 保存の文字列（保存が無ければ`null`）
 * @returns {number} 正しい精度の値
 */
export function resolveStoredFreehandTolerance(text) {
    const number = parseFiniteNumber(text);
    return number !== null && isValidFreehandTolerance(number) ? number : DEFAULT_FREEHAND_TOLERANCE;
}

/**
 * 精度を保存の文字列にする（保存の文字列の形の唯一の箇所。`resolveStoredFreehandTolerance`と往復する）。
 * @param {number} value 正しい精度の値
 * @returns {string}
 */
export function formatStoredFreehandTolerance(value) {
    return String(value);
}
