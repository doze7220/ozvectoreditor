/**
 * 責務: 不透明度の欄の押せる/押せない・混在・出す値の判定と、数字の欄の入力の受理の規則。
 * 状態を持たずDOMに触れず、importしない。
 */

/*
 * 値の範囲は`core/ItemAttributeRules.js`の`OPACITY_FULL`（100）・`isItemOpacity`（0〜100の整数）に合わせて写す。
 * `edit/`の規則は`core/`のimport先に列挙されていないので、ここでは数字を持つ（変えるときは`ItemAttributeRules`と同時に直す）。
 */
const OPACITY_MIN = 0;
const OPACITY_MAX = 100;

/**
 * 不透明度の欄の表示。
 * @typedef {Object} OpacityFieldView
 * @property {boolean} enabled - 欄を押せるか（対象があり、フォルダを選んでいない）
 * @property {number|null} value - 数字の欄に出す値（0〜100）。押せない・混在のときはnull
 * @property {boolean} mixed - 対象の値がそろっていないか（押せるときだけtrue）
 * @property {number} sliderValue - スライダーのつまみの値。そろうときはその値、混在・押せないときは100（右端）
 */

/**
 * 不透明度の欄の表示を判定する。
 * 対象が0個、またはフォルダを選んでいるときは押せない。対象の値がそろえばその値、そろわなければ混在（つまみは右端）。
 * @param {Object} params - 引数
 * @param {number[]} params.targetOpacities - 対象の図形の今の不透明度（0〜100）
 * @param {boolean} params.hasSelectedGroup - フォルダを選んでいるか
 * @returns {OpacityFieldView} 欄の表示
 */
export function buildOpacityFieldView({ targetOpacities, hasSelectedGroup }) {
    if (hasSelectedGroup || targetOpacities.length === 0) {
        return { enabled: false, value: null, mixed: false, sliderValue: OPACITY_MAX };
    }
    const first = targetOpacities[0];
    if (targetOpacities.every((opacity) => opacity === first)) {
        return { enabled: true, value: first, mixed: false, sliderValue: first };
    }
    return { enabled: true, value: null, mixed: true, sliderValue: OPACITY_MAX };
}

/**
 * 数字の欄・スライダーの入力の文字を不透明度の値（0〜100の整数）に直す。
 * 前後の空白を除き、空・数として読めない（NaN・有限でない）ならnull。読めれば四捨五入して0〜100に収める。
 * @param {string} text - 入力の文字
 * @returns {number|null} 0〜100の整数。受理しないときはnull
 */
export function parseOpacityInput(text) {
    const trimmed = String(text).trim();
    if (trimmed === '') {
        return null;
    }
    const number = Number(trimmed);
    if (!Number.isFinite(number)) {
        return null;
    }
    return Math.min(OPACITY_MAX, Math.max(OPACITY_MIN, Math.round(number)));
}
