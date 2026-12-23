/**
 * 責務: 今のエディタのモード（ベクターエディタ・キャラクターエディタ・サウンド）の保持・切り替え・変更通知のみを担う。
 * DOM・保存先に依存しない（DisplayState と同じ位置づけ）。今のモードの持ち主は本ファイルだけ。
 */

import { EDITOR_MODE, isEditorMode } from './EditorModeRules.js';

/**
 * 今のモードを持つクラス。初めの値はコンストラクタで受ける（このとき通知は来ない）。
 * 画面の出し分けのきっかけは `wiring/EditorModeWiring.js` が `onChange` から作る。
 */
export class EditorModeState {
    /** @type {string} */
    #mode;

    /** @type {Array<Function>} */
    #listeners = [];

    /**
     * @param {string} [initialMode] 初めのモード。知らない値・省略はベクターエディタ
     */
    constructor(initialMode = EDITOR_MODE.VECTOR) {
        this.#mode = isEditorMode(initialMode) ? initialMode : EDITOR_MODE.VECTOR;
    }

    /**
     * 今のモードを返す。
     * @returns {string} EDITOR_MODE の値
     */
    getMode() {
        return this.#mode;
    }

    /**
     * 今がベクターエディタかを返す。
     * @returns {boolean}
     */
    isVector() {
        return this.#mode === EDITOR_MODE.VECTOR;
    }

    /**
     * 今がキャラクターエディタかを返す。
     * @returns {boolean}
     */
    isCharacter() {
        return this.#mode === EDITOR_MODE.CHARACTER;
    }

    /**
     * 今がサウンドかを返す。
     * @returns {boolean}
     */
    isSound() {
        return this.#mode === EDITOR_MODE.SOUND;
    }

    /**
     * モードを設定する。知らないモードなら警告して何もしない。値が変わらなければ通知しない。
     * @param {string} mode EDITOR_MODE の値
     * @returns {void}
     */
    setMode(mode) {
        if (!isEditorMode(mode)) {
            console.warn('EditorModeState: 知らないモードです', mode);
            return;
        }
        if (mode === this.#mode) return;
        this.#mode = mode;
        this.#notify();
    }

    /**
     * 変更通知のコールバックを登録する。
     * @param {(mode: string) => void} callback 変更のたびに新しいモードを受けて呼ばれる
     * @returns {void}
     */
    onChange(callback) {
        this.#listeners.push(callback);
    }

    /**
     * 登録された全コールバックを呼ぶ。1件の例外で残りを止めない。
     * @returns {void}
     */
    #notify() {
        for (const listener of this.#listeners) {
            try {
                listener(this.#mode);
            } catch (error) {
                console.warn('EditorModeState: リスナーでエラーが発生しました', error);
            }
        }
    }
}
