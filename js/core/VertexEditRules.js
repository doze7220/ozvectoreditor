/**
 * 責務: 頂点の選択のダブルクリックで点を足す相手の決め方と、削除の入口（`Delete`・`Backspace`・削除ボタン）を点の削除と図形の削除のどちらへ振り分けるかを、状態を持たない関数と値として提供する。
 * importは`InputModes`のみ。DOM・VectorModel・図形・履歴・点の足し方・消し方（`shapes/PathVertexRules`・`edit/PathVertexEditor`が持つ）・表示倍率・許容幅を知らない。
 */
import { InputState, OperationMode } from './InputModes.js';

/**
 * 削除の入口の振り分け先。
 * - `ITEMS`：図形・アイテムの削除（今の`deleteSelection()`）。
 * - `VERTICES`：選んだ点の削除（頂点の選択のとき）。
 * @readonly
 * @enum {string}
 */
export const DELETE_ROUTE = Object.freeze({
    ITEMS: 'items',
    VERTICES: 'vertices',
});

/**
 * 操作モードから、削除の入口の振り分け先を決める。
 * `VERTEX`なら`VERTICES`、ほか（`SELECT`・`CREATE`・`PAN`・未知の値）は`ITEMS`。
 * 削除の判定は持たない（メニューの削除の押せる・押せないは`InputTracker`の`canDeleteSelectionOrVertices()`を`MenuBarWiring`経由で渡す）。
 * 頂点の選択では切り取り（`Ctrl+X`・メニュー）は何もしない（頂点も選択集合の図形も切り取らず、クリップボードも変えない）。切り取りの削除は選択モード・グラデーションのモード・作成モード（ペン・曲線ツール・フリーハンドで選んだパス）だけ受理する`InputTracker.canDeleteSelection()`を通り、この振り分けを通らないため。
 * @param {string} mode 操作モード（`OperationMode`の値）
 * @returns {string} `DELETE_ROUTE`の値
 */
export function resolveDeleteRoute(mode) {
    return mode === OperationMode.VERTEX ? DELETE_ROUTE.VERTICES : DELETE_ROUTE.ITEMS;
}

/**
 * ダブルクリックで点を足す図形のidを決める。
 * 操作モードが`VERTEX`・点のツールが選ばれていない（`anchorTool`が`null`）・入力状態が`IDLE`・ドラッグ中でない・直前のクリックが抑止されていない・当たりが頂点のハンドルでない・本体（`bodyId`）がある、のときだけ`bodyId`を返す。
 * 点のツール（点の追加・削除・切り替え）の間は、`anchorTool`が`null`でなければ`null`を返す（ダブルクリックの点の追加もしない）。`null`かどうかだけを見るので`AnchorTool`はimportしない。
 * 修飾キーは見ない（修飾キーでダブルクリックのふるまいを変えることは無い）。点を足した直後のカーソルの形の再評価もここでは行わない。引数を書き換えない。
 * 「頂点の選択のときだけ点を足す・点を消す」の判定は操作モードの知識を要する。`edit/`の点の編集操作は操作モードを解釈せず、`main.js`は判定を持たないため、
 * `InputTracker`に判定を持ち込まず`node --test`で確かめられる状態を持たない規則として`core/`に置く（`NudgeTargetRules`・`PressActionRules`と同じ形）。
 * @param {Object} params 判定の材料
 * @param {string} params.mode 操作モード（`OperationMode`の値）
 * @param {string} params.state 入力状態（`InputState`の値）
 * @param {boolean} params.isDragging ドラッグ中か
 * @param {boolean} params.clickSuppressed 直前の`click`がドラッグ後として抑止されたか
 * @param {{handle: (Object|null), bodyId: (string|null)}|null} params.hit 当たりの分類結果（`PointHit`の形。`handle`・`bodyId`だけを読む）
 * @param {(string|null)} [params.anchorTool=null] 今の点のツール（`InputTracker`の`getAnchorTool()`の値。`null`＝ふつうの頂点の選択）。`null`でなければ`null`を返す
 * @returns {string|null} 点を足す図形のid。足さないときはnull
 */
export function resolveDoubleClickInsertTarget({ mode, state, isDragging, clickSuppressed, hit, anchorTool = null }) {
    if (mode !== OperationMode.VERTEX) return null;
    if (anchorTool !== null) return null;
    if (state !== InputState.IDLE) return null;
    if (isDragging || clickSuppressed) return null;
    if (!hit) return null;
    if (hit.handle) return null;
    return hit.bodyId ? hit.bodyId : null;
}
