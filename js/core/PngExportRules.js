/**
 * 責務: PNG出力の幅・高さの範囲・初期値と、入力の文字列の検証・保存の文字列の読み直しと形の規則（状態・DOMを持たない）。
 * import なし。localStorage は呼ばない（呼ぶのは io/PngSizeStorage）。
 */

/**
 * PNGの幅・高さの最小値（px）。範囲の唯一の定義箇所。
 * @type {number}
 */
export const PNG_SIZE_MIN = 1;

/**
 * PNGの幅・高さの最大値（px）。範囲の唯一の定義箇所。
 * @type {number}
 */
export const PNG_SIZE_MAX = 4096;

/**
 * PNGの幅・高さの初期値。初期値の唯一の定義箇所（凍結。使う側は写しを作って返す）。
 * @type {Readonly<{width: number, height: number}>}
 */
export const DEFAULT_PNG_SIZE = Object.freeze({ width: 512, height: 512 });

/**
 * 値がPNGの幅・高さとして正しい（整数で `PNG_SIZE_MIN` 以上 `PNG_SIZE_MAX` 以下）かを返す。
 * @param {*} value 検査する値
 * @returns {boolean} 正しければ true
 */
export function isValidPngSize(value) {
    return Number.isInteger(value) && value >= PNG_SIZE_MIN && value <= PNG_SIZE_MAX;
}

/**
 * 入力欄の文字列を幅・高さの数へ読む。
 * 通す例：'512'・' 256 '・'0512'（512）。通さない例：''・'0'・'5000'・'1.5'・'-1'・'1e3'・'abc'・文字列でない値。
 * @param {*} text 入力欄の文字列
 * @returns {number|null} 正しい整数なら数、そうでなければ null
 */
export function parsePngSizeText(text) {
    if (typeof text !== 'string') return null;
    const trimmed = text.trim();
    if (!/^[0-9]+$/.test(trimmed)) return null;
    const value = Number(trimmed);
    return isValidPngSize(value) ? value : null;
}

/**
 * 幅・高さの2つの入力欄の文字列を検証する。
 * @param {*} widthText 幅の入力欄の文字列
 * @param {*} heightText 高さの入力欄の文字列
 * @returns {{ok: true, width: number, height: number}|{ok: false, width: null, height: null}} 検証結果（毎回新しいオブジェクト）
 */
export function resolvePngSizeInput(widthText, heightText) {
    const width = parsePngSizeText(widthText);
    const height = parsePngSizeText(heightText);
    if (width === null || height === null) {
        return { ok: false, width: null, height: null };
    }
    return { ok: true, width, height };
}

/**
 * 保存の文字列から幅・高さを読み直す。例外を投げず、読めない・範囲外・形が違う場合は初期値の写しを返す。
 * `formatStoredPngSize` と往復する。
 * @param {string|null} text 保存の文字列（無ければ null）
 * @returns {{width: number, height: number}} 幅・高さ（毎回新しいオブジェクト）
 */
export function resolveStoredPngSize(text) {
    try {
        const parsed = JSON.parse(text);
        if (
            parsed !== null &&
            typeof parsed === 'object' &&
            !Array.isArray(parsed) &&
            isValidPngSize(parsed.width) &&
            isValidPngSize(parsed.height)
        ) {
            return { width: parsed.width, height: parsed.height };
        }
    } catch {
        // 壊れた保存値は初期値へ倒す
    }
    return { width: DEFAULT_PNG_SIZE.width, height: DEFAULT_PNG_SIZE.height };
}

/**
 * 幅・高さを保存の文字列にする。保存の文字列の形の唯一の定義箇所（`resolveStoredPngSize` と往復する）。
 * @param {{width: number, height: number}} size 幅・高さ
 * @returns {string} 保存の文字列
 */
export function formatStoredPngSize(size) {
    return JSON.stringify({ width: size.width, height: size.height });
}
