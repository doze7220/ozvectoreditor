/**
 * 責務: キャンバスへの画像ファイルのドラッグ＆ドロップと、ブラウザの貼り付け（`paste`イベント）を、下絵の読み込みへつなぐ配線（購読の登録と、規則の結果を注入の関数へ渡す）。
 * 判定・計算の規則は持たない。
 */
import { acceptsUnderlayPaste } from '../core/UnderlayToolRules.js';
import { hasDraggedFiles, collectTransferFiles, pickFirstImageFile } from '../core/UnderlayTransferRules.js';
import { isTextInputElement } from '../core/FocusKeyYieldRules.js';

/**
 * 下絵の読み込みの入口（ドラッグ＆ドロップ・貼り付け）の配線。
 *
 * - ドロップ: どのツールでも働く。`<canvas>`の`dragover`・`drop`を購読する。ファイルを含むドロップは必ず`preventDefault`する
 *   （画像でないファイルでも、ブラウザがそのファイルを開いて画面が切り替わらないようにするため）。最初の画像のファイルがあれば`loadImage`へ渡す。
 * - 貼り付け: 「下絵」ツール中だけ。`Ctrl`+`V`は`KeyboardShortcuts`が受理しない（`false`を返し`preventDefault`しない）ので`paste`イベントが届く
 *   （`Ctrl`+`Shift`+`V`は受理されて届かない）。フォーカスが文字の入力欄にあるときは扱わない（入力欄への貼り付けを妨げない）。
 *   画像が無ければ何もしない（通知も出さない）。
 * - 公開メソッドは無い（インスタンスを保持しなくてよい）。
 * - 判定は`core/`の規則（`UnderlayTransferRules`・`UnderlayToolRules`・`FocusKeyYieldRules`）が持ち、ここは結果を渡すだけ。
 */
export class UnderlayWiring {
    /**
     * @param {Object} deps - 注入する依存
     * @param {HTMLCanvasElement} deps.canvas - ドロップを受けるキャンバス（無ければ`console.warn`して、ドロップも`paste`も購読しない）
     * @param {() => string} deps.getMode - 今の操作モードの照会
     * @param {(file: File) => *} deps.loadImage - 画像のファイルを下絵として読み込む（`UnderlayController.loadImage`）
     * @throws {Error} `getMode`・`loadImage`が関数でないとき
     */
    constructor({ canvas, getMode, loadImage } = {}) {
        if (typeof getMode !== 'function' || typeof loadImage !== 'function') {
            throw new Error('UnderlayWiring: getMode・loadImage は関数である必要があります');
        }
        if (!canvas) {
            console.warn('UnderlayWiring: キャンバス要素が見つからないため、下絵のドラッグ＆ドロップを配線しません。');
            return;
        }
        canvas.addEventListener('dragover', (event) => {
            if (!hasDraggedFiles(event.dataTransfer)) {
                return;
            }
            event.preventDefault();
            event.dataTransfer.dropEffect = 'copy';
        });
        canvas.addEventListener('drop', (event) => {
            if (!hasDraggedFiles(event.dataTransfer)) {
                return;
            }
            event.preventDefault();
            const file = pickFirstImageFile(collectTransferFiles(event.dataTransfer));
            if (file) {
                void loadImage(file);
            }
        });
        document.addEventListener('paste', (event) => {
            if (!acceptsUnderlayPaste(getMode(), isTextInputElement(document.activeElement))) {
                return;
            }
            const file = pickFirstImageFile(collectTransferFiles(event.clipboardData));
            if (!file) {
                return;
            }
            event.preventDefault();
            void loadImage(file);
        });
    }
}
