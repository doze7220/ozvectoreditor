/**
 * 責務: ブラウザの貼り付け（`paste`イベント）を、下絵の読み込みへつなぐ配線（購読の登録と、規則の結果を注入の関数へ渡す）。
 * 落とした画像は`FileDropWiring`→`CanvasDropImporter`の経路で、ここでは扱わない。判定・計算の規則は持たない。
 */
import { acceptsUnderlayPaste } from '../../common/core/UnderlayToolRules.js';
import { collectTransferFiles, pickFirstImageFile } from '../../common/core/UnderlayTransferRules.js';
import { isTextInputElement } from '../../common/core/FocusKeyYieldRules.js';

/**
 * 下絵の読み込みの入口（貼り付け）の配線。
 *
 * - ドロップ: ここでは購読しない。落とした画像は`FileDropWiring`（document の購読）→`CanvasDropImporter`（`loadUnderlay`）の経路で下絵になる。
 * - 貼り付け: 「下絵」ツール中だけ。`Ctrl`+`V`は`KeyboardShortcuts`が受理しない（`false`を返し`preventDefault`しない）ので`paste`イベントが届く
 *   （`Ctrl`+`Shift`+`V`は受理されて届かない）。フォーカスが文字の入力欄にあるときは扱わない（入力欄への貼り付けを妨げない）。
 *   画像が無ければ何もしない（通知も出さない）。
 * - 公開メソッドは無い（インスタンスを保持しなくてよい）。
 * - 判定は`core/`の規則（`UnderlayTransferRules`・`UnderlayToolRules`・`FocusKeyYieldRules`）が持ち、ここは結果を渡すだけ。
 */
export class UnderlayWiring {
    /**
     * @param {Object} deps - 注入する依存
     * @param {() => string} deps.getMode - 今の操作モードの照会
     * @param {(file: File) => *} deps.loadImage - 画像のファイルを下絵として読み込む（`UnderlayController.loadImage`）
     * @param {() => boolean} [deps.isActive] - 今、ベクターエディタが働いてよいかの照会。省くと常に真。偽の間は`paste`で何もしない（`preventDefault`もしない。キャラクターエディタの間に下絵を読み込まないため）
     * @throws {Error} `getMode`・`loadImage`が関数でない、または`isActive`が渡されて関数でないとき
     */
    constructor({ getMode, loadImage, isActive = () => true } = {}) {
        if (typeof getMode !== 'function' || typeof loadImage !== 'function' || typeof isActive !== 'function') {
            throw new Error('UnderlayWiring: getMode・loadImage・isActive は関数である必要があります');
        }
        document.addEventListener('paste', (event) => {
            if (!isActive()) {
                return;
            }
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
