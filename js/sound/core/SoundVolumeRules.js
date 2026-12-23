/**
 * 責務: サウンドの音量の範囲・初期値と、入力の文字列の直し方・保存の文字列の読み直しと形・エンジンへ渡す割合の規則（状態・DOMを持たない）。
 * import なし。localStorage は呼ばない（呼ぶのは io/SoundVolumeStorage）。
 */

/**
 * 音量の最小値。
 * @type {number}
 */
export const SOUND_VOLUME_MIN = 0;

/**
 * 音量の最大値。
 * @type {number}
 */
export const SOUND_VOLUME_MAX = 100;

/**
 * 音量の初期値。初期値の正本はここだけ（`index.html`に書かない）。
 * @type {number}
 */
export const DEFAULT_SOUND_VOLUME = 100;

/**
 * 音量として正しい値か（最小値以上最大値以下の整数）。
 * @param {*} value 調べる値
 * @returns {boolean}
 */
export function isValidSoundVolume(value) {
    return Number.isInteger(value) && value >= SOUND_VOLUME_MIN && value <= SOUND_VOLUME_MAX;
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
 * 欄の文字列を音量の値に読む。範囲の外は近い端に直し、小数は四捨五入する。
 * 文字列でない・空・数でないときは直前の値（直前の値が正しくなければ初期値）。
 * @param {*} text 欄の文字列
 * @param {*} previous 直前の値
 * @returns {number} 正しい音量の値
 */
export function resolveSoundVolumeInput(text, previous) {
    const number = parseFiniteNumber(text);
    if (number === null) {
        return isValidSoundVolume(previous) ? previous : DEFAULT_SOUND_VOLUME;
    }
    return Math.round(Math.min(SOUND_VOLUME_MAX, Math.max(SOUND_VOLUME_MIN, number)));
}

/**
 * 保存の文字列を読み直す。例外を投げない。
 * 正しい値ならその値、`null`・壊れている・小数・範囲外は初期値。
 * @param {*} text 保存の文字列（保存が無ければ`null`）
 * @returns {number} 正しい音量の値
 */
export function resolveStoredSoundVolume(text) {
    const number = parseFiniteNumber(text);
    return number !== null && isValidSoundVolume(number) ? number : DEFAULT_SOUND_VOLUME;
}

/**
 * 音量を保存の文字列にする（保存の文字列の形の唯一の箇所。`resolveStoredSoundVolume`と往復する）。
 * @param {number} value 正しい音量の値
 * @returns {string}
 */
export function formatStoredSoundVolume(value) {
    return String(value);
}

/**
 * 音量の値を、音のエンジンへ渡す割合（0〜1）にする（割合への換算の唯一の箇所）。
 * @param {*} value 音量の値（正しくなければ初期値とみなす）
 * @returns {number} 0以上1以下の割合
 */
export function toSoundVolumeRatio(value) {
    return (isValidSoundVolume(value) ? value : DEFAULT_SOUND_VOLUME) / SOUND_VOLUME_MAX;
}
