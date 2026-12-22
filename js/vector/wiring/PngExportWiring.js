/**
 * 責務：出力（PNG）の小窓の配線（開くときに覚えた値を出す・入力のたびに検証の規則の結果を［出力］へ渡す・出力で値を覚えて注入された出力の関数を呼ぶ・キャンセルで閉じる）。
 * 判定・計算は core/PngExportRules、DOMは palette/PngExportDialog、記憶は注入された sizeStorage、出力の手順は注入された exportPng が持つ。
 */
import { PNG_SIZE_MIN, PNG_SIZE_MAX, resolvePngSizeInput } from '../core/PngExportRules.js';
import { PngExportDialog } from '../palette/PngExportDialog.js';

/**
 * @typedef {Object} PngExportWiringOptions
 * @property {HTMLElement|null} dialogElement 小窓の`<dialog id="png-export-dialog">`。
 * @property {{load: function(): {width: number, height: number}, save: function({width: number, height: number}): void}} sizeStorage
 *   幅・高さの記憶（実体は VectorEditorSetup が与える。この配線は io/ を import しない）。
 * @property {function(number, number): (Promise<boolean>|boolean|void)} exportPng 出力の手順（幅, 高さ）。戻り値は待たない。
 */

/**
 * 出力（PNG）の小窓の配線。状態は持たない（小窓の開閉は PngExportDialog の isOpen()）。
 *
 * - 覚えるのは［出力］/Enter で出力を始めたとき（PNGの描画・ダウンロードの成否によらない）。
 * - キャンセル（［キャンセル］・Escape・ブラウザの閉じる要求）では何も保存せず、覚えている値を変えない。
 */
export class PngExportWiring {
    /** @type {PngExportDialog} */
    #dialog;
    /** @type {{load: function(): {width: number, height: number}, save: function({width: number, height: number}): void}} */
    #sizeStorage;
    /** @type {function(number, number): (Promise<boolean>|boolean|void)} */
    #exportPng;

    /**
     * @param {PngExportWiringOptions} options
     * @throws {Error} sizeStorage.load・sizeStorage.save・exportPng が関数でない場合。
     */
    constructor({ dialogElement, sizeStorage, exportPng } = {}) {
        if (!sizeStorage || typeof sizeStorage.load !== 'function' || typeof sizeStorage.save !== 'function') {
            throw new Error('PngExportWiring: sizeStorage.load と sizeStorage.save は関数である必要があります。');
        }
        if (typeof exportPng !== 'function') {
            throw new Error('PngExportWiring: exportPng は関数である必要があります。');
        }
        this.#sizeStorage = sizeStorage;
        this.#exportPng = exportPng;
        this.#dialog = new PngExportDialog(dialogElement, {
            onInput: () => this.#syncSubmit(),
            onSubmit: () => this.#handleSubmit(),
            onCancel: () => this.#dialog.close()
        });
    }

    /**
     * 小窓を開く。開いていれば何もしない。覚えた値（なければ初期値）を欄に出し、［出力］の押せる/押せないを同期する。
     * @returns {void}
     */
    open() {
        if (this.#dialog.isOpen()) return;
        const { width, height } = this.#sizeStorage.load();
        this.#dialog.open({ width, height, min: PNG_SIZE_MIN, max: PNG_SIZE_MAX });
        this.#syncSubmit();
    }

    /**
     * 欄の値を検証の規則に渡し、結果を［出力］の押せる/押せないへ渡す。
     * @returns {void}
     */
    #syncSubmit() {
        const { widthText, heightText } = this.#dialog.readValues();
        this.#dialog.setSubmitEnabled(resolvePngSizeInput(widthText, heightText).ok);
    }

    /**
     * ［出力］/Enter の処理。値が不正なら何もしない。正しければ小窓を閉じ、値を覚え、出力の関数を呼ぶ（戻り値は待たない）。
     * @returns {void}
     */
    #handleSubmit() {
        const { widthText, heightText } = this.#dialog.readValues();
        const result = resolvePngSizeInput(widthText, heightText);
        if (!result.ok) return;
        const { width, height } = result;
        this.#dialog.close();
        this.#sizeStorage.save({ width, height });
        void this.#exportPng(width, height);
    }
}
