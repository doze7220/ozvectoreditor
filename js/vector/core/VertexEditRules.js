/**
 * 責務: 頂点の選択のダブルクリックで角⇔なめらかを切り替える点の決め方・点が入る位置の印を出すか・削除の入口（`Delete`・`Backspace`・削除ボタン）の振り分けを、状態を持たない関数と値として提供する。
 * importは`InputModes`のみ。DOM・VectorModel・図形・履歴・点の足し方・消し方・切り替え方（`shapes/`・`edit/PathVertexEditor`が持つ）・表示倍率・許容幅を知らない。
 */
import { InputState, OperationMode } from '../../common/core/InputModes.js';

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
 * 削除の判定は持たない（メニューの削除の押せる・押せないは`InputTracker`の`canDeleteSelectionOrVertices()`を`VectorMenuItemSource`経由で渡す）。
 * 頂点の選択では切り取り（`Ctrl+X`・メニュー）は何もしない（頂点も選択集合の図形も切り取らず、クリップボードも変えない）。切り取りの削除は選択モード・塗りつぶしツールのモード・グラデーションのモード・作成モード（ペン・曲線ツール・フリーハンドで選んだパス）だけ受理する`InputTracker.canDeleteSelection()`を通り、この振り分けを通らないため。
 * @param {string} mode 元のツール（`InputTracker.getMode()`。`OperationMode`の値）
 * @returns {string} `DELETE_ROUTE`の値
 */
export function resolveDeleteRoute(mode) {
    return mode === OperationMode.VERTEX ? DELETE_ROUTE.VERTICES : DELETE_ROUTE.ITEMS;
}

/**
 * ダブルクリックで角⇔なめらかを切り替える点を決める。次をすべて満たすときだけ`{ shapeId, handle }`（新しいオブジェクト）、それ以外は`null`。
 * ・操作モードが`VERTEX`・入力状態が`IDLE`・ドラッグ中でない・直前のクリックが抑止されていない・`hit`と`hit.handle`がある。
 * ・`presses`（押下の控えの並び。古い順）が2件以上あり、最後の2件の`vertex`がどちらも`null`でなく、どちらも`hit.handle`と`shapeId`・`handle`が同じ。
 * `presses`の作り方の約束：`InputTracker`が押下ごとに1件足し、引かずに点のドラッグ（`dragSelectedVertices`・`selectVertexAndDrag`）を始めた押下だけ`vertex`を持つ（それ以外の押下・閾値を超えて引いた押下は`null`）。
 * よってこの規則は修飾キーを見ない（`Shift`＋選んでいない点・`Alt`の押下は`vertex`が`null`になる）。区間のダブルクリックは1回目の押下で点が入り（`vertex`が`null`）、切り替わらない。
 * 今働くツールが選択の押下も`vertex`が`null`なので、1回目と2回目で今働くツールが違えば切り替わらない。
 * 置き場所の理由：`InputTracker`に判定を持ち込まず、`node --test`で確かめられる状態を持たない規則として`core/`に置く。引数を書き換えない。
 * @param {Object} params 判定の材料
 * @param {string} params.mode 今働くツール（`InputTracker.getEffectiveMode()`。`OperationMode`の値）
 * @param {string} params.state 入力状態（`InputState`の値）
 * @param {boolean} params.isDragging ドラッグ中か
 * @param {boolean} params.clickSuppressed 直前の`click`がドラッグ後として抑止されたか
 * @param {{handle: ({shapeId: string, handle: string}|null)}|null} params.hit 当たりの分類結果（`PointHit`の形。`handle`だけを読む）
 * @param {Array<{vertex: ({shapeId: string, handle: string}|null)}>} params.presses 押下の控えの並び（古い順。書き換えない）
 * @returns {{shapeId: string, handle: string}|null} 切り替える点。切り替えないときはnull
 */
export function resolveDoubleClickToggleTarget({ mode, state, isDragging, clickSuppressed, hit, presses }) {
    if (mode !== OperationMode.VERTEX) return null;
    if (state !== InputState.IDLE) return null;
    if (isDragging || clickSuppressed) return null;
    if (!hit || !hit.handle) return null;
    if (!Array.isArray(presses) || presses.length < 2) return null;

    const last = presses[presses.length - 1].vertex;
    const previous = presses[presses.length - 2].vertex;
    if (!last || !previous) return null;

    for (const vertex of [previous, last]) {
        if (vertex.shapeId !== hit.handle.shapeId || vertex.handle !== hit.handle.handle) return null;
    }
    return { shapeId: hit.handle.shapeId, handle: hit.handle.handle };
}

/**
 * 点が入る位置の印（区間と直角の短い線）を出すかを決める。
 * `mode`が`VERTEX`・`state`が`IDLE`・ドラッグ中でない・`Space`が押されていない・`action`が`{ type: 'insertVertex' }`で`action.location.tangent`が`null`でない、のときだけ`{ point, tangent }`（新しいオブジェクト）、それ以外は`null`。
 * 印を出す条件は「押したときに点が入る条件と同じ」なので、`action`は`PressActionRules.resolveVertexPressAction`の結果をそのまま受ける（条件を書き写さない）。引数を書き換えない。
 * 置き場所の理由：`InputTracker`に判定を持ち込まず、`node --test`で確かめられる状態を持たない規則として`core/`に置く。
 * @param {Object} params 判定の材料
 * @param {string} params.mode 今働くツール（`InputTracker.getEffectiveMode()`。`OperationMode`の値）
 * @param {string} params.state 入力状態（`InputState`の値）
 * @param {boolean} params.isDragging ドラッグ中か
 * @param {boolean} params.isSpacePressed `Space`（パン）が押されているか
 * @param {import('./PressActionRules.js').VertexPressAction} params.action 押下の表の結果
 * @returns {{point: {x: number, y: number}, tangent: {x: number, y: number}}|null} 印の位置と接線の向き。出さないときはnull
 */
export function resolveInsertionMarker({ mode, state, isDragging, isSpacePressed, action }) {
    if (mode !== OperationMode.VERTEX) return null;
    if (state !== InputState.IDLE) return null;
    if (isDragging || isSpacePressed) return null;
    if (!action || action.type !== 'insertVertex') return null;
    const location = action.location;
    if (!location || !location.tangent) return null;
    return {
        point: { x: location.point.x, y: location.point.y },
        tangent: { x: location.tangent.x, y: location.tangent.y },
    };
}
