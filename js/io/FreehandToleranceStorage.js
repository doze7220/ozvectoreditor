/**
 * 責務: フリーハンドの精度（エディタ全体で1つ）のブラウザ内の保存先（localStorage）への読み書きとすべて消す口。
 * キャンバスの記録・作業データには入れない。DOMには触れない。
 */

import {
    isValidFreehandTolerance,
    resolveStoredFreehandTolerance,
    formatStoredFreehandTolerance,
} from '../core/FreehandToleranceRules.js';

/**
 * 精度を保存するキー（唯一の定義箇所）。エディタ全体で1つ。
 * @type {string}
 */
export const FREEHAND_TOLERANCE_STORAGE_KEY = 'oz-vector-editor.freehandTolerance';

/**
 * フリーハンドの精度の保存先（localStorage）。例外を投げない。
 */
export class FreehandToleranceStorage {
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
     * 覚えている精度を読む。例外を投げない。保存先が使えない・値が壊れている・範囲外・無いときは初期値。
     * @returns {number} 精度（画面上のpx）
     */
    load() {
        let text = null;
        try {
            text = this.#getStorage().getItem(FREEHAND_TOLERANCE_STORAGE_KEY);
        } catch {
            text = null;
        }
        return resolveStoredFreehandTolerance(text);
    }

    /**
     * 精度を覚える。正しくない値は何もしない。保存に失敗しても例外を投げず警告のみ。
     * @param {number} value 精度（画面上のpx）
     * @returns {void}
     */
    save(value) {
        if (!isValidFreehandTolerance(value)) return;
        try {
            this.#getStorage().setItem(FREEHAND_TOLERANCE_STORAGE_KEY, formatStoredFreehandTolerance(value));
        } catch (error) {
            console.warn('FreehandToleranceStorage: 精度を保存できませんでした', error);
        }
    }

    /**
     * 覚えている精度を消す（「保存データをすべて消去する」の手順 `SavedDataEraser` から呼ばれる）。
     * 例外を投げない。失敗は警告のみで、消せたかどうかを戻り値で返す。
     * @returns {boolean} 消せたら`true`、消せなかったら`false`
     */
    clear() {
        try {
            this.#getStorage().removeItem(FREEHAND_TOLERANCE_STORAGE_KEY);
            return true;
        } catch (error) {
            console.warn('FreehandToleranceStorage: 精度を消去できませんでした', error);
            return false;
        }
    }
}
