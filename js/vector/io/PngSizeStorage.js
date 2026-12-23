/**
 * 責務: PNG出力の幅・高さ（エディタ全体で1組）のブラウザ内の保存先（localStorage）への読み書き。localStorage のAPIを呼ぶのは io/ の保存先（本ファイル・FreehandToleranceStorage・EditorModeStorage・SoundVolumeStorage）だけ。
 * キャンバスの記録（IndexedDB・CanvasStorage）・作業データには入れない。DOMには触れない。
 */

import { isValidPngSize, resolveStoredPngSize, formatStoredPngSize } from '../core/PngExportRules.js';

/**
 * 幅・高さを保存するキー（唯一の定義箇所）。エディタ全体で1組。
 * @type {string}
 */
export const PNG_SIZE_STORAGE_KEY = 'oz-vector-editor.pngExportSize';

/**
 * PNG出力の幅・高さの保存先（localStorage）。例外を投げない。
 */
export class PngSizeStorage {
    /** @type {() => {getItem: Function, setItem: Function, removeItem: Function}} */
    #getStorage;

    /**
     * @param {Object} [options]
     * @param {() => {getItem: (key: string) => (string|null), setItem: (key: string, value: string) => void, removeItem: (key: string) => void}} [options.getStorage]
     *   保存先を返す関数。既定は `() => globalThis.localStorage`（テストは偽物を返す関数を渡す）。
     *   localStorage の取得自体が例外を投げるブラウザがあるため、取得は毎回 `load`・`save` の try の中で行う。
     */
    constructor({ getStorage } = {}) {
        this.#getStorage = getStorage ?? (() => globalThis.localStorage);
    }

    /**
     * 覚えている幅・高さを読む。例外を投げない。
     * 保存先が使えない・値が壊れている・範囲外のときは初期値（512×512）。
     * @returns {{width: number, height: number}} 幅・高さ（毎回新しいオブジェクト）
     */
    load() {
        let text = null;
        try {
            text = this.#getStorage().getItem(PNG_SIZE_STORAGE_KEY);
        } catch {
            text = null;
        }
        return resolveStoredPngSize(text);
    }

    /**
     * 幅・高さを覚える。範囲外・整数でない値は何もしない。保存に失敗しても例外を投げず警告のみ。
     * @param {{width: number, height: number}} size 幅・高さ
     * @returns {void}
     */
    save(size) {
        if (!size || !isValidPngSize(size.width) || !isValidPngSize(size.height)) return;
        try {
            this.#getStorage().setItem(PNG_SIZE_STORAGE_KEY, formatStoredPngSize(size));
        } catch (error) {
            console.warn('PngSizeStorage: 幅・高さを保存できませんでした', error);
        }
    }

    /**
     * 覚えている幅・高さを消す（「保存データをすべて消去する」の手順 `SavedDataEraser` から呼ばれる）。
     * 例外を投げない。失敗は警告のみで、消せたかどうかを戻り値で返す（偽ならその手順が全体の失敗として扱う）。
     * @returns {boolean} 消せたら`true`、保存先が使えないなどで消せなかったら`false`
     */
    clear() {
        try {
            this.#getStorage().removeItem(PNG_SIZE_STORAGE_KEY);
            return true;
        } catch (error) {
            console.warn('PngSizeStorage: 幅・高さを消去できませんでした', error);
            return false;
        }
    }
}
