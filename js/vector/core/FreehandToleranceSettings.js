/**
 * 責務: フリーハンドの精度の今の値の保持・入力の反映・変更通知のみ。
 * DOM・VectorModel・保存先に依存しない（値の規則 FreehandToleranceRules だけを import）。
 */
import {
    DEFAULT_FREEHAND_TOLERANCE,
    isValidFreehandTolerance,
    resolveFreehandToleranceInput,
} from './FreehandToleranceRules.js';

/**
 * フリーハンドの精度の今の値を持つクラス。エディタ全体で1つ（VectorEditorSetup だけが生成する）。
 * 作業データ・履歴・VectorModel に入れず、取り消し/やり直しの対象でもない。
 * 覚える（保存する）のは wiring/OptionBarGroupWiring が `onChange` で保存先へ渡す（このクラスは保存先を知らない）。
 */
export class FreehandToleranceSettings {
    /** @type {number} 今の精度（画面上のpx） */
    #tolerance;

    /** @type {Array<Function>} 変更通知のコールバック */
    #listeners = [];

    /**
     * @param {*} [initial] 初期値（正しい値でなければ初期値の正本`DEFAULT_FREEHAND_TOLERANCE`）
     */
    constructor(initial) {
        this.#tolerance = isValidFreehandTolerance(initial) ? initial : DEFAULT_FREEHAND_TOLERANCE;
    }

    /**
     * 今の精度を返す。
     * @returns {number} 画面上のpx
     */
    getTolerance() {
        return this.#tolerance;
    }

    /**
     * 欄の文字列を反映する（読み方は`resolveFreehandToleranceInput`）。値が変わったときだけ通知する。
     * @param {*} text 欄の文字列
     * @returns {number} 反映後の値
     */
    applyInput(text) {
        const next = resolveFreehandToleranceInput(text, this.#tolerance);
        if (next !== this.#tolerance) {
            this.#tolerance = next;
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
