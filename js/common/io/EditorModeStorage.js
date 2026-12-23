/**
 * 責務: 最後に使っていたエディタのモードのブラウザ内の保存先（localStorage）への読み書き。localStorage のAPIを呼ぶのは io/ の保存先（本ファイル・PngSizeStorage・FreehandToleranceStorage・SoundVolumeStorage）だけ。
 * キャンバスの記録・作業データには入れない。DOMには触れない。
 */

import { isEditorMode, resolveStoredEditorMode } from '../core/EditorModeRules.js';

/**
 * 最後に使っていたモードを保存するキー（唯一の定義箇所）。
 * @type {string}
 */
export const EDITOR_MODE_STORAGE_KEY = 'oz-vector-editor.editorMode';

/**
 * エディタのモードの保存先（localStorage）。例外を投げない。
 */
export class EditorModeStorage {
    /** @type {() => {getItem: Function, setItem: Function, removeItem: Function}} */
    #getStorage;

    /**
     * @param {Object} [options]
     * @param {() => {getItem: (key: string) => (string|null), setItem: (key: string, value: string) => void, removeItem: (key: string) => void}} [options.getStorage]
     *   保存先を返す関数。既定は `() => globalThis.localStorage`（テストは偽物を返す関数を渡す）。
     *   取得自体が例外を投げるブラウザがあるため、取得は毎回 `load`・`save`・`clear` の try の中で行う。
     */
    constructor({ getStorage } = {}) {
        this.#getStorage = getStorage ?? (() => globalThis.localStorage);
    }

    /**
     * 覚えているモードを読む。例外を投げない。保存先が使えない・値が壊れている・知らない値のときはベクターエディタ。
     * @returns {string} EDITOR_MODE の値
     */
    load() {
        let text = null;
        try {
            text = this.#getStorage().getItem(EDITOR_MODE_STORAGE_KEY);
        } catch {
            text = null;
        }
        return resolveStoredEditorMode(text);
    }

    /**
     * モードを覚える。知らない値は何もしない。保存に失敗しても例外を投げず警告のみ。
     * @param {string} mode EDITOR_MODE の値
     * @returns {void}
     */
    save(mode) {
        if (!isEditorMode(mode)) return;
        try {
            this.#getStorage().setItem(EDITOR_MODE_STORAGE_KEY, mode);
        } catch (error) {
            console.warn('EditorModeStorage: モードを保存できませんでした', error);
        }
    }

    /**
     * 覚えているモードを消す（「保存データをすべて消去する」の手順 `SavedDataEraser` から呼ばれる）。
     * 例外を投げない。失敗は警告のみで、消せたかどうかを戻り値で返す。
     * @returns {boolean} 消せたら`true`、保存先が使えないなどで消せなかったら`false`
     */
    clear() {
        try {
            this.#getStorage().removeItem(EDITOR_MODE_STORAGE_KEY);
            return true;
        } catch (error) {
            console.warn('EditorModeStorage: モードを消去できませんでした', error);
            return false;
        }
    }
}
