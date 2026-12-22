/**
 * 責務: 頂点の選択のモードで出す曲線のヒゲの一覧・ヒゲの先の当たり・ヒゲを引いている先の位置（`Shift`の向きの限定とスナップの当て方）を、状態を持たない関数として提供する。
 * importは`InputModes`・`MoveDirectionRules`・`UnitSnapRules`のみ。DOM・`VectorModel`・図形種別・ヒゲの名前の形式を知らず、図形の共通メソッドと渡された位置だけを読む。
 */
import { OperationMode } from '../../common/core/InputModes.js';
import { constrainMoveDirection } from '../../common/core/MoveDirectionRules.js';
import { roundPointToUnit, roundConstrainedPointFromOriginToUnit } from '../../common/core/UnitSnapRules.js';

/*
 * 置き場所の理由：
 * ・一覧・当たり・引いた先の計算を本ファイルへ出すのは、`InputTracker`がDOM・`DragTracker`に依存し`node --test`で確かめられないため、
 *   `CanvasManager`は状態・図形を知らず`main.js`は判定・計算を持たないため（`VertexHandleRules`・`GradientToolRules`と同じ形）。
 * ・ヒゲの先と頂点の当たりの優先は本ファイルでは決めない。押下の表（`PressActionRules.resolveVertexPressAction`）が、ヒゲの先の当たりを頂点の当たりより先に見る。
 * ・範囲選択（`VertexHandleRules.collectVertexHandlesInRect`）はヒゲを選ばない。ヒゲは頂点のハンドルの一覧（`getVertexHandleNames`）に入らない。
 * ・ヒゲの名前は図形が作って読むもので、本ファイルは名前を解釈せず、図形から受け取った名前をそのまま持ち回る。
 */

/**
 * 出すヒゲ1本。`name`は図形のヒゲの名前（解釈しない）、`anchor`はヒゲが付く点、`tip`はヒゲの先（引っ張る点）。
 * @typedef {{shapeId: string, name: string, anchor: {x: number, y: number}, tip: {x: number, y: number}}} BezierHandleView
 */

/**
 * 頂点の選択のモードで出すヒゲを、図形ごとの描画の順に集める。引数は書き換えない。
 * `mode`が`OperationMode.VERTEX`でなければ空配列。そうでなければ`shapes`の並び（描画順）のうち`selectedIds`に含まれる図形について、
 * `selectedVertices`のうちその図形の組を`getVertexIndexForHandle(handle)`で番号にし（`null`は飛ばす）、
 * 番号があれば`shape.getBezierHandles(番号の配列)`の結果（その並びのまま）を`{ shapeId, name, anchor, tip }`にして続ける。
 * 頂点の選択に組が無い図形は出さない。ヒゲを出さない図形（四角・円・直線）は空配列が返るので何も足されない。
 * 引数は`VertexHandleRules.collectVertexHandles`と同じ（`wiring/VectorViewWiring`・`InputTracker`が同じ値を渡す）。
 * @param {string} mode 今働くツール（`OperationMode`の値。`InputTracker.getEffectiveMode()`。`Ctrl`の間は選択と頂点の選択が入れ替わる）
 * @param {Array<Object>} shapes 図形の並び（描画順）
 * @param {Iterable<string>|Array<string>} selectedIds 選択中の図形のid
 * @param {Array<{shapeId: string, handle: string}>} selectedVertices 選ばれている頂点の組
 * @returns {BezierHandleView[]} 出すヒゲ（新しい配列。描画の順＝図形の並び→図形が返す並び）
 */
export function collectBezierHandles(mode, shapes, selectedIds, selectedVertices) {
    if (mode !== OperationMode.VERTEX) return [];
    const idSet = new Set(selectedIds);
    const result = [];
    for (const shape of shapes) {
        if (!idSet.has(shape.id)) continue;
        const indexes = [];
        for (const pair of selectedVertices) {
            if (pair.shapeId !== shape.id) continue;
            const index = shape.getVertexIndexForHandle(pair.handle);
            if (index === null || index === undefined) continue;
            indexes.push(index);
        }
        if (indexes.length === 0) continue;
        for (const handle of shape.getBezierHandles(indexes)) {
            result.push({
                shapeId: shape.id,
                name: handle.name,
                anchor: { x: handle.anchor.x, y: handle.anchor.y },
                tip: { x: handle.tip.x, y: handle.tip.y },
            });
        }
    }
    return result;
}

/**
 * カーソルの下にあるヒゲの先を求める。引数は書き換えない。
 * ヒゲの先と`point`の距離が`tolerance`以下（ちょうども当たり）のうち、いちばん手前（並びの後ろ）のヒゲをそのまま（同じオブジェクトで）返す。
 * `handles`が配列でない、`tolerance`が有限の0以上でないときは`null`。
 * @param {BezierHandleView[]} handles 出しているヒゲ（`collectBezierHandles`の結果）
 * @param {{x: number, y: number}} point カーソルの位置（ワールド座標）
 * @param {number} tolerance 当たりの許容距離（ワールド座標。画面上の距離を倍率で割った値）
 * @returns {BezierHandleView|null} 当たったヒゲ。無ければ`null`
 */
export function hitTestBezierHandle(handles, point, tolerance) {
    if (!Array.isArray(handles) || typeof tolerance !== 'number' || !Number.isFinite(tolerance) || tolerance < 0) {
        return null;
    }
    for (let i = handles.length - 1; i >= 0; i--) {
        const tip = handles[i].tip;
        if (Math.hypot(point.x - tip.x, point.y - tip.y) <= tolerance) {
            return handles[i];
        }
    }
    return null;
}

/**
 * ヒゲを引いているときの、引いている先（ヒゲの先の新しい位置）を求める。引数を書き換えず新しいオブジェクトを返す。
 * 目標＝押下時のヒゲの先＋（カーソル−押した所）（つかんだずれを保つ）。吸い付きは照会しない（呼び出し側もしない）。
 * `constrain`が偽なら`roundPointToUnit(目標, step)`。
 * 真なら`roundConstrainedPointFromOriginToUnit(anchor, constrainMoveDirection(目標−anchor), step)`（点からヒゲの先への向きを45°刻みにして丸める。限定→丸めの順。`GradientToolRules.resolveGradientHandleDragPoint`と同じ）。
 * `step`が`null`（スナップOFF・`Ctrl`でスナップを止めている間）なら丸めない。
 * @param {{anchor: {x: number, y: number}, tip: {x: number, y: number}, pressPoint: {x: number, y: number}, pointer: {x: number, y: number}, constrain: boolean, step: number|null}} params
 *   anchor：ヒゲが付く点（押下時）／tip：押下時のヒゲの先／pressPoint：押した所／pointer：今のカーソル位置／constrain：`Shift`／step：刻み
 * @returns {{x: number, y: number}} 引いている先
 */
export function resolveBezierHandleDragPoint({ anchor, tip, pressPoint, pointer, constrain, step }) {
    const target = {
        x: tip.x + (pointer.x - pressPoint.x),
        y: tip.y + (pointer.y - pressPoint.y),
    };
    if (!constrain) {
        return roundPointToUnit(target, step);
    }
    const delta = constrainMoveDirection(target.x - anchor.x, target.y - anchor.y);
    return roundConstrainedPointFromOriginToUnit(anchor, delta, step);
}
