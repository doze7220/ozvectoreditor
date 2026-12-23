/**
 * 責務: サウンドの音量（エディタ全体で1つ）のブラウザ内の保存先（localStorage）への読み書きとすべて消す口。
 * 音のデータの保存先（SoundStorage）には入れない。DOMには触れない。
 */

import {
    isValidSoundVolume,
    resolveStoredSoundVolume,
    formatStoredSoundVolume,
} from '../core/SoundVolumeRules.js';

/**
 * 音量を保存するキー（唯一の定義箇所）。エディタ全体で1つ。
 * @type {string}
 */
export const SOUND_VOLUME_STORAGE_KEY = 'oz-vector-editor.soundVolume';

/**
 * サウンドの音量の保存先（localStorage）。例外を投げない。
 */
export class SoundVolumeStorage {
    /** @type {() => {getItem: Function, setItem: Function, removeItem: Function}} */
    #getStorage;

    /**
     * @param {Object} [options]
     * @param {() => {getItem: (key: string) => (string|null), setItem: (key: string, value: string) => void, removeItem: (key: string) => void}} [options.getStorage]
     *   保存先を返す関数。既定は `() => globalThis.localStorage`（テストは偽物を返す関数を渡す）。
     *   取得自体が例外を投げるブラウザがあるため、取得は毎回 try の中で行う。
     */
    constructor({ getStorage } = {}) {
        this.#getStorage = getStorage ?? (() => globalThis.localStorage);
    }

    /**
     * 覚えている音量を読む。例外を投げない。保存先が使えない・値が壊れている・範囲外・無いときは初期値。
     * @returns {number} 音量（0〜100の整数）
     */
    load() {
        let text = null;
        try {
            text = this.#getStorage().getItem(SOUND_VOLUME_STORAGE_KEY);
        } catch {
            text = null;
        }
        return resolveStoredSoundVolume(text);
    }

    /**
     * 音量を覚える。正しくない値は何もしない。保存に失敗しても例外を投げず警告のみ。
     * @param {number} value 音量（0〜100の整数）
     * @returns {void}
     */
    save(value) {
        if (!isValidSoundVolume(value)) return;
        try {
            this.#getStorage().setItem(SOUND_VOLUME_STORAGE_KEY, formatStoredSoundVolume(value));
        } catch (error) {
            console.warn('SoundVolumeStorage: 音量を保存できませんでした', error);
        }
    }

    /**
     * 覚えている音量を消す（「保存データをすべて消去する」の手順 `SavedDataEraser` から呼ぶための口）。
     * 例外を投げない。失敗は警告のみで、消せたかどうかを戻り値で返す。
     * @returns {boolean} 消せたら`true`、消せなかったら`false`
     */
    clear() {
        try {
            this.#getStorage().removeItem(SOUND_VOLUME_STORAGE_KEY);
            return true;
        } catch (error) {
            console.warn('SoundVolumeStorage: 音量を消去できませんでした', error);
            return false;
        }
    }
}
