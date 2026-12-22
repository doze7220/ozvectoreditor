/**
 * 責務: 「下絵」ツールで下絵を引くときの、角のハンドルの位置・押下の当たり（角・本体・外）・引いたときの変化（移動量、倍率に掛ける率と動かない点）を、状態を持たない関数として提供する。
 * importは`ScaleHandleRules`・`MoveDirectionRules`のみ。DOM・操作モード・下絵の状態・倍率の範囲を知らない（範囲に収めて位置・倍率に直すのは`edit/UnderlayRules`）。
 */

// 置き場所の理由：`InputTracker`はDOM・`DragTracker`に依存し`node --test`で確かめられないため、判定・計算はここに出す。
// `core/`は`edit/`をimportできず、下絵の位置・倍率は`VectorEditorSetup`の注入で渡された描く内容（`UnderlayToolRules.resolveUnderlayDrawView`の結果）を、
// 本ファイルの typedef `UnderlayHitView`の形で受けて読むだけ（`UnderlayToolRules`は本ファイルを使う側なので、import も JSDoc の型参照もしない）。
// 対角・中心を固定する計算と比を保つ倍率の決め方は`ScaleHandleRules.computeBoundsScale`、向きの限定は`MoveDirectionRules.constrainMoveDirection`、
// 角の位置は`ScaleHandleRules.collectFrameCorners`、角の当たりは`ScaleHandleRules.hitTestScaleHandle`を使い、同じ式を写さない。
// 使い手は`InputTracker`・`UnderlayToolRules`・`CursorSceneRules`（`underlayTarget`の形を読むだけ。importしない）・`edit/UnderlayRules`（型参照だけ）・`edit/UnderlayController`（型参照だけ）。

import { collectFrameCorners, hitTestScaleHandle, computeBoundsScale } from './ScaleHandleRules.js';
import { constrainMoveDirection } from './MoveDirectionRules.js';

/**
 * 下絵の四角（左上のワールド座標と描く幅・高さ）。
 * @typedef {Object} UnderlayRect
 * @property {number} x 左上のワールドX
 * @property {number} y 左上のワールドY
 * @property {number} width 描く幅（ワールド座標）
 * @property {number} height 描く高さ（ワールド座標）
 */

/**
 * `hitTestUnderlay`の受け取りに要る形だけの構造。`UnderlayToolRules.resolveUnderlayDrawView`の結果（画像・不透明度などのほかの欄を含む）をそのまま渡してよい。ほかの欄は読まない。
 * @typedef {Object} UnderlayHitView
 * @property {number} x 左上のワールドX
 * @property {number} y 左上のワールドY
 * @property {number} width 描く幅（ワールド座標）
 * @property {number} height 描く高さ（ワールド座標）
 * @property {boolean} frame 枠と角のハンドルを出しているか（真のときだけ当たる）
 * @property {Array<{name: string, x: number, y: number}>} [handles] 角のハンドル（`collectUnderlayCorners`の結果。無ければ角には当たらない）
 */

/**
 * 押下の当たり。`kind`が`'corner'`のとき`handle`は`ScaleHandleRules`の角のハンドル名（`nw`・`ne`・`se`・`sw`）、`'body'`のとき`null`。
 * @typedef {Object} UnderlayDragTarget
 * @property {'corner'|'body'} kind 当たりの種類
 * @property {string|null} handle 角のハンドル名（本体なら`null`）
 */

/**
 * 引いたときの変化。`{kind: 'move', dx, dy}`または`{kind: 'scale', factor, originX, originY}`。
 * `factor`は引き始めの倍率に掛ける率。ふつうは正で、反対側へ越えたとき・動かない点にちょうど重なったときは0。範囲には収めていない。
 * `edit/UnderlayRules.resolveUnderlayDragPlacement`がJSDocの型参照で受け、範囲に収めて位置・倍率に直す。
 * @typedef {{kind: 'move', dx: number, dy: number}|{kind: 'scale', factor: number, originX: number, originY: number}} UnderlayDragChange
 */

/**
 * 下絵の四角から外枠の形への唯一の直し方。モジュール内だけで使う（exportしない）。
 * @param {UnderlayRect} rect 下絵の四角
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}} 外枠の形（新しいオブジェクト）
 */
function toBounds(rect) {
    return { minX: rect.x, minY: rect.y, maxX: rect.x + rect.width, maxY: rect.y + rect.height };
}

/**
 * 値が有限の数か。モジュール内だけで使う（exportしない）。
 * @param {*} value 値
 * @returns {boolean} 有限の数なら true
 */
function isFiniteNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
}

/**
 * 下絵の四隅の位置（角のハンドル）の唯一の求め方。描画（`UnderlayToolRules.resolveUnderlayDrawView`の`handles`→`CanvasManager`）と当たり（`hitTestUnderlay`）が同じ位置を使うために、ここだけで求める。
 * 並びは`nw`・`ne`・`se`・`sw`。検証しない。引数を書き換えず、毎回新しいオブジェクトを返す。
 * @param {UnderlayRect} rect 下絵の四角
 * @returns {Array<{name: string, x: number, y: number}>} 角のハンドル4つ
 */
export function collectUnderlayCorners(rect) {
    return collectFrameCorners(toBounds(rect));
}

/**
 * 押下・カーソルの当たりを求める。判定の順は角のハンドル → 本体（四角の内側。境界を含む）→ 外。
 * 角の当たりは`ScaleHandleRules.hitTestScaleHandle`（外枠のハンドルと同じ画面上6pxの正方形）をそのまま使う。
 * `view.frame`が真になるのは「下絵」ツール中で下絵があって表示されているときだけ（`resolveUnderlayDrawView`）なので、それ以外では当たらない。
 * `view`が`null`・`undefined`、`frame`が真でない、`x`・`y`・`width`・`height`が有限の数でない、`width`か`height`が0以下、`viewScale`が正の有限の数でない場合は`null`。
 * 引数を書き換えない。
 * @param {UnderlayHitView|null|undefined} view 下絵の描く内容
 * @param {{x: number, y: number}} point カーソル位置（ワールド座標）
 * @param {number} viewScale 表示倍率
 * @returns {UnderlayDragTarget|null} 当たり。外・当たらない条件なら`null`
 */
export function hitTestUnderlay(view, point, viewScale) {
    if (view === null || view === undefined || view.frame !== true) {
        return null;
    }
    if (!isFiniteNumber(view.x) || !isFiniteNumber(view.y) || !isFiniteNumber(view.width) || !isFiniteNumber(view.height)) {
        return null;
    }
    if (view.width <= 0 || view.height <= 0) {
        return null;
    }
    if (!isFiniteNumber(viewScale) || viewScale <= 0) {
        return null;
    }
    const bounds = toBounds(view);
    const handle = hitTestScaleHandle(
        { bounds, handles: Array.isArray(view.handles) ? view.handles : [] },
        point,
        viewScale
    );
    if (handle !== null) {
        return { kind: 'corner', handle };
    }
    if (point.x >= bounds.minX && point.x <= bounds.maxX && point.y >= bounds.minY && point.y <= bounds.maxY) {
        return { kind: 'body', handle: null };
    }
    return null;
}

/**
 * 引いたときの変化を求める。`rect`・`pressPoint`は押下時の値（引き始めから毎回求めるので誤差がたまらない）。スナップは当てない（`step: null`）。
 * - 本体：移動量は押した所からカーソルまで。`constrain`（`Shift`）が真なら図形の本体ドラッグと同じ約束（`constrainMoveDirection`）で横・縦・斜め45°へ限定する。
 * - 角：比は常に保つ（`keepAspect: true`。`Shift`は角では読まない）。`fromCenter`（`Alt`）が真なら中心、偽なら引いた角の対角が動かない（`computeBoundsScale`の手順2）。
 *   `previous`を0にするのは、動かない点にちょうど重なったとき倍率0（＝範囲の下限）にするため（`computeBoundsScale`の手順6）。
 *   `scaleX`・`scaleY`のどちらかが0以下（図形なら裏返る位置）なら`factor`は0（下絵は反転せず、範囲の下限で止まる）。両方が正のとき`scaleX === scaleY`。
 * 引数を書き換えない。
 * @param {Object} params 引数
 * @param {UnderlayDragTarget} params.target 押下の当たり
 * @param {UnderlayRect} params.rect 押下時の下絵の四角
 * @param {{x: number, y: number}} params.pressPoint 押した位置（ワールド座標）
 * @param {{x: number, y: number}} params.pointer 今のカーソル位置（ワールド座標）
 * @param {boolean} [params.constrain] 本体の移動の向きを限定するか（`Shift`）
 * @param {boolean} [params.fromCenter] 角で中心を動かさないか（`Alt`）
 * @returns {UnderlayDragChange} 変化（新しいオブジェクト）
 */
export function resolveUnderlayDragChange({ target, rect, pressPoint, pointer, constrain, fromCenter }) {
    if (target.kind === 'body') {
        let dx = pointer.x - pressPoint.x;
        let dy = pointer.y - pressPoint.y;
        if (constrain) {
            ({ dx, dy } = constrainMoveDirection(dx, dy));
        }
        return { kind: 'move', dx, dy };
    }
    const s = computeBoundsScale({
        handle: target.handle,
        bounds: toBounds(rect),
        pointer: { x: pointer.x, y: pointer.y },
        keepAspect: true,
        fromCenter: Boolean(fromCenter),
        step: null,
        previous: { scaleX: 0, scaleY: 0 }
    });
    const factor = (s.scaleX > 0 && s.scaleY > 0) ? s.scaleX : 0;
    return { kind: 'scale', factor, originX: s.originX, originY: s.originY };
}
