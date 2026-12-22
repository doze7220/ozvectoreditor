/**
 * 責務: グラデーションのツールのハンドルの当たり・引いている点の位置（`Shift`の向きの限定とスナップの当て方）・引き直しの線の両端・ハンドルを描くかを、状態を持たない関数として提供する。
 * importは`InputModes`・`MoveDirectionRules`・`UnitSnapRules`のみ。DOMなし。グラデーションの値は知らず、渡された位置だけを読む。
 */
import { OperationMode } from '../../common/core/InputModes.js';
import { constrainMoveDirection } from '../../common/core/MoveDirectionRules.js';
import { roundPointToUnit, roundConstrainedPointFromOriginToUnit } from '../../common/core/UnitSnapRules.js';

/*
 * 置き場所の理由：
 * ・計算を本ファイルへ出すのは、`InputTracker`がDOM・`DragTracker`に依存し、`node --test`で確かめられないため。
 * ・`core/`は`edit/`をimportできない。グラデーションの値からハンドルの位置を求めるのは`edit/FillGradientRules.js`
 *   （`readFillGradientHandleView`）で、本ファイルは`VectorEditorSetup`の注入で渡された位置（`GradientHandles`）だけを読む。
 */

/**
 * グラデーションのハンドルの位置。`edit/FillGradientRules.js`の`FillGradientHandleView`のうち本ファイルが読む部分（ほかのキーは読まない）。
 * - `start`：始点のハンドルの位置（線形の始点・円形の中心）。
 * - `end`：終点のハンドルの位置（線形の終点・円形の半径の端）。
 * - `startMovesAll`：始点を引くと全体が平行に動くか（円形なら真）。`Shift`の基準点の決め方に使う。
 * @typedef {{start: {x: number, y: number}, end: {x: number, y: number}, startMovesAll: boolean}} GradientHandles
 */

/**
 * カーソルの下にあるグラデーションのハンドルを求める。
 * `handles`が`null`・`undefined`、`tolerance`が有限の0以上でなければ`null`。
 * 始点・終点への距離が`tolerance`以下（ちょうども当たり）のもの。両方なら近い方、同じ距離なら`'end'`（重なっていても終点を引き出せるように）。
 * 引数を書き換えない。
 * @param {GradientHandles|null|undefined} handles ハンドルの位置
 * @param {{x: number, y: number}} point カーソルの位置（ワールド座標）
 * @param {number} tolerance 当たりの許容距離（ワールド座標。画面上の距離を倍率で割った値）
 * @returns {'start'|'end'|null} 当たったハンドル名
 */
export function hitTestGradientHandle(handles, point, tolerance) {
    if (!handles || typeof tolerance !== 'number' || !Number.isFinite(tolerance) || tolerance < 0) {
        return null;
    }
    const startDistance = Math.hypot(point.x - handles.start.x, point.y - handles.start.y);
    const endDistance = Math.hypot(point.x - handles.end.x, point.y - handles.end.y);
    const startHit = startDistance <= tolerance;
    const endHit = endDistance <= tolerance;
    if (startHit && endHit) {
        return startDistance < endDistance ? 'start' : 'end';
    }
    if (endHit) {
        return 'end';
    }
    if (startHit) {
        return 'start';
    }
    return null;
}

/**
 * ハンドルを引いているときの、引いている点（ハンドルの新しい位置）を求める。
 * 目標＝押下時のハンドルの位置＋（カーソル−押した所）（つかんだずれを保つ）。
 * 基準点＝終点なら押下時の始点、始点なら`startMovesAll`が真（円形の中心）のとき押下時の始点そのもの・偽（線形）のとき押下時の終点。
 * `constrain`が偽なら`roundPointToUnit(目標, step)`（図形の点を打つ位置と同じ）。
 * 真なら`roundConstrainedPointFromOriginToUnit(基準点, constrainMoveDirection(目標−基準点), step)`
 * （限定→丸めの順。線を引いている途中の付いてくる線の先`InputTracker.#resolveDrawnLineEnd`と同じ）。
 * 円形の中心（`startMovesAll`）は、押下時の中心からの移動の向きを限定する。
 * `step`が`null`（スナップOFF・`Ctrl`の間）なら丸めない。引数を書き換えず新しいオブジェクトを返す。
 * @param {{handles: GradientHandles, handle: 'start'|'end', pressPoint: {x: number, y: number}, pointer: {x: number, y: number}, constrain: boolean, step: number|null}} params
 *   handles：押下時のハンドルの位置／handle：引いているハンドル名／pressPoint：押した所／pointer：今のカーソル位置／constrain：`Shift`／step：刻み
 * @returns {{x: number, y: number}} 引いている点
 */
export function resolveGradientHandleDragPoint({ handles, handle, pressPoint, pointer, constrain, step }) {
    const grabbed = handles[handle];
    const target = {
        x: grabbed.x + (pointer.x - pressPoint.x),
        y: grabbed.y + (pointer.y - pressPoint.y),
    };
    if (!constrain) {
        return roundPointToUnit(target, step);
    }
    let base;
    if (handle === 'end') {
        base = handles.start;
    } else {
        base = handles.startMovesAll ? handles.start : handles.end;
    }
    const delta = constrainMoveDirection(target.x - base.x, target.y - base.y);
    return roundConstrainedPointFromOriginToUnit(base, delta, step);
}

/**
 * 引き直しの線の両端を求める。
 * `start = roundPointToUnit(押した所, step)`。`end`は`constrain`が偽なら`roundPointToUnit(カーソル, step)`、
 * 真なら`roundConstrainedPointFromOriginToUnit(start, constrainMoveDirection(カーソル−start), step)`（引いている向きを45°刻みに限定）。
 * 押した所の丸めも追従のたびのイベントの`Ctrl`（`step`が`null`）で決める。引数を書き換えず新しいオブジェクトを返す。
 * @param {{pressPoint: {x: number, y: number}, pointer: {x: number, y: number}, constrain: boolean, step: number|null}} params
 *   pressPoint：押した所／pointer：今のカーソル位置／constrain：`Shift`／step：刻み
 * @returns {{start: {x: number, y: number}, end: {x: number, y: number}}} 線の両端
 */
export function resolveGradientRedrawLine({ pressPoint, pointer, constrain, step }) {
    const start = roundPointToUnit(pressPoint, step);
    if (!constrain) {
        return { start, end: roundPointToUnit(pointer, step) };
    }
    const delta = constrainMoveDirection(pointer.x - start.x, pointer.y - start.y);
    return { start, end: roundConstrainedPointFromOriginToUnit(start, delta, step) };
}

/**
 * 描くグラデーションのハンドルの内容を、操作モードで出し分ける。
 * グラデーションのモードのときだけ`readView()`を呼んでその結果を返し、それ以外のモードでは呼ばずに`null`を返す
 * （出すモードの判定を`main.js`に書かないため。関数で受けるのは、ほかのモードで照会を呼ばないため）。
 * @template T
 * @param {string} mode 操作モード（`OperationMode`の値）
 * @param {() => T} readView ハンドルの描く内容の照会（`ShapeStyleEditor.getGradientHandleView`の呼び出し）
 * @returns {T|null} グラデーションのモードなら照会の結果、それ以外は`null`
 */
export function resolveGradientHandleView(mode, readView) {
    return mode === OperationMode.GRADIENT ? readView() : null;
}
