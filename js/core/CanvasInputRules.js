/**
 * 責務：キャンバスの入力のうち、ベクターエディタとキャラクターエディタで共用する決まり
 * （スクリーン座標の求め方・ホイールの刻みと向き・左ボタンの押下が画面の移動になるか）を、状態を持たない関数として提供する。
 */

import { OperationMode } from './InputModes.js';

/**
 * ホイール1刻みあたりのズーム倍率（無次元）。拡大時はこの値を、縮小時はその逆数を
 * ViewTransform.zoomAt()のfactorとして渡す。
 * キーボードショートカットの拡大・縮小（main.js）でも同値を用いる（刻み幅を重複定義しないため共有する）。
 * @type {number}
 */
export const WHEEL_ZOOM_STEP = 1.1;

/**
 * ホイールの向き（deltaY）からズーム倍率を求める。負：拡大、正：縮小。大きさは用いない。
 * @param {number} deltaY - ホイールイベントのdeltaY
 * @returns {number|null} ZoomAtへ渡す倍率。deltaYが0（横スクロールのみ）なら`null`
 */
export function resolveWheelZoomFactor(deltaY) {
    if (deltaY === 0) {
        return null;
    }
    return deltaY < 0 ? WHEEL_ZOOM_STEP : 1 / WHEEL_ZOOM_STEP;
}

/**
 * マウスイベントから、キャンバス左上基準のスクリーン座標（CSSピクセル）を求める。
 * CSSズームによる表示位置のずれを吸収する。キャンバス外のイベントに対しても、キャンバス左上基準の座標を返す。
 * @param {{getBoundingClientRect: () => {left: number, top: number, width: number, height: number}, clientWidth: number, clientHeight: number}} canvas - 対象のキャンバス要素
 * @param {{clientX: number, clientY: number}} event - マウスイベント
 * @returns {{x: number, y: number}} スクリーン座標
 */
export function toCanvasScreenPoint(canvas, event) {
    const rect = canvas.getBoundingClientRect();

    // CSSでの表示サイズ（スクリーン座標のCSSピクセル）と実際のDOM要素サイズ（rect）の比率から
    // CSSのズーム等による表示位置ズレを完全に吸収してスクリーン座標へ逆換算する
    const scaleX = canvas.clientWidth / rect.width;
    const scaleY = canvas.clientHeight / rect.height;

    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;

    return { x, y };
}

/**
 * マウスボタンの押下が画面の移動（パン）の開始になるかを返す。
 * 中ボタンは常に真。左ボタンは`Space`を押している間か、今のツールがキャンバス移動のとき真。それ以外は偽。
 * @param {Object} params
 * @param {number} params.button - 押したボタン（0：左、1：中）
 * @param {boolean} params.isSpacePressed - `Space`を押しているか
 * @param {string} params.mode - 今のツール（`OperationMode`の値）
 * @returns {boolean} 画面の移動になるなら`true`
 */
export function isPanPress({ button, isSpacePressed, mode }) {
    if (button === 1) {
        return true;
    }
    return button === 0 && (isSpacePressed || mode === OperationMode.PAN);
}
