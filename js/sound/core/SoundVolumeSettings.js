/**
 * 責務: サウンドの音量の今の値の保持・入力の反映・変更通知のみ。
 * DOM・音のエンジン・保存先に依存しない（値の規則 SoundVolumeRules だけを import）。
 */
import {
    DEFAULT_SOUND_VOLUME,
    isValidSoundVolume,
    resolveSoundVolumeInput,
} from './SoundVolumeRules.js';

/**
 * サウンドの音量の今の値を持つクラス。エディタ全体で1つ（SoundEditorSetup だけが生成する）。
 * エンジン・保存先・表示へは、組み立てが `onChange` で渡す（このクラスはどれも知らない）。
 */
export class SoundVolumeSettings {
    /** @type {number} 今の音量（0〜100の整数） */
    #volume;

    /** @type {Array<Function>} 変更通知のコールバック */
    #listeners = [];

    /**
     * @param {*} [initial] 初期値（正しい値でなければ初期値の正本`DEFAULT_SOUND_VOLUME`）
     */
    constructor(initial) {
        this.#volume = isValidSoundVolume(initial) ? initial : DEFAULT_SOUND_VOLUME;
    }

    /**
     * 今の音量を返す。
     * @returns {number} 0〜100の整数
     */
    getVolume() {
        return this.#volume;
    }

    /**
     * 欄の文字列を反映する（読み方は`resolveSoundVolumeInput`）。値が変わったときだけ通知する。
     * @param {*} text 欄の文字列
     * @returns {number} 反映後の値
     */
    applyInput(text) {
        const next = resolveSoundVolumeInput(text, this.#volume);
        if (next !== this.#volume) {
            this.#volume = next;
            for (const listener of this.#listeners) {
                listener();
            }
        }
        return next;
    }

    /**
     * 変更通知のコールバックを登録する。関数以外は無視する。
     * @param {Function} listener 変更のたびに引数なしで呼ばれる関数
     * @returns {void}
     */
    onChange(listener) {
        if (typeof listener !== 'function') return;
        this.#listeners.push(listener);
    }
}
