/**
 * 責務：キャンバスの入力のうち、ベクターエディタとキャラクターエディタで共用する決まり
 * （スクリーン座標の求め方・ホイールの刻みと向き・左ボタンの押下が画面の移動になるか・`Ctrl`の読み取り・当たりの許容誤差・複製と貼り付けのずらし量）を、状態を持たない関数と定数で提供する。
 */

import { OperationMode } from './InputModes.js';

/**
 * ホイール1刻みあたりのズーム倍率（無次元）。拡大時はこの値を、縮小時はその逆数を
 * ViewTransform.zoomAt()のfactorとして渡す。
 * キーボードショートカットの拡大・縮小（VectorViewWiring）でも同値を用いる（刻み幅を重複定義しないため共有する）。
 * @type {number}
 */
export const WHEEL_ZOOM_STEP = 1.1;

/**
 * 当たり判定の許容誤差（画面上のpx）。唯一の定義箇所。ワールド座標への換算は使う側が行う。
 * ベクターエディタ（`InputTracker`の`hitTolerance`）とキャラクターエディタの当たり判定が使う。
 * 線の結合の許容距離（`js/common/shapes/PathJoinRules.js`の`JOIN_TOLERANCE_SCREEN_PX`）も同じ5pxだが別の定義で、どちらを変えても他方は変わらない。
 * @type {number}
 */
export const HIT_TOLERANCE_SCREEN_PX = 5;

/**
 * 貼り付け・複製した図形を元の位置から右下（x・yとも正の方向）へずらす量の1段分（ワールド座標。倍率100%で画面上20px）。
 * 貼り付け・複製のずらし量の唯一の定義箇所。キャラクターエディタのパーツの複製へは `CharacterEditorSetup` がこの値を注入して渡す。
 * @type {number}
 */
export const PASTE_OFFSET_STEP = 20;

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

/**
 * マウスイベントでCtrl（macOSの⌘を含む）が押されているかを読み取る。
 * 用途は、スナップの一時無効（Ctrlの間は丸めない）、吸い付き（結合する吸い付き・吸い付くだけ）の省略。
 * ただし選択・頂点の選択のドラッグでは、持ち替えに使ったCtrlを押し続けている間は止めない（本関数の値をModeSwapRules.isSnapSuppressedへ渡して決める。InputTrackerの#isDragSnapSuppressed）。
 * InputTrackerが使うほか、各エディタの組み立て（VectorEditorSetup・CharacterEditorSetup）がCanvasCursorTracker・ModifierKeyTracker（keydown・keyupのイベントでも呼ばれる）などへ注入する（Ctrl（⌘を含む）の読み取りを二重に定義しないため）。
 * カーソルの場面に使うCtrlの読み取りで、ショートカットのCtrlはKeyboardShortcutsが別に読む。
 * 選択に足す・外す操作はCtrlではなくShift（event.shiftKey）で行う（macOSのCtrl＋クリックがブラウザの右クリックの扱いになる問題もこれで避ける）。
 * @param {MouseEvent} event
 * @returns {boolean} ctrlKeyまたはmetaKeyが真ならtrue
 */
export function hasCtrlModifier(event) {
    return Boolean(event.ctrlKey || event.metaKey);
}
