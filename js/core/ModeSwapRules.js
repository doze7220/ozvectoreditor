/**
 * 責務：`Ctrl`の間だけ選択と頂点の選択を入れ替える「今働くツール」の決め方と、その`Ctrl`がスナップを止めるかの決め方（状態を持たない規則）。
 * importは`InputModes`の値だけ。
 */
import { OperationMode } from './InputModes.js';

/*
 * 今働くツールはここだけで決める。今の値は`InputTracker`が1つだけ控え（`getEffectiveMode()`）、当たり・押下・表示・カーソルがそれを読む。
 * 元のツールは`getMode()`（`Ctrl`では変わらない）。削除・全選択・`Esc`・ショートカット・一覧・位置の欄・微調整は元のツールを読む。
 * 左のツールバーの押し込みを決める`ToolRules.resolveActiveTool`とは別（あちらは押し込みのツール、ここは`Ctrl`の間の働き）。
 */

/**
 * `Ctrl`で入れ替わる操作モードの組（選択⇔頂点の選択）。入れ替えの対象を足すときは、ここへ1組を足す。
 * @type {Readonly<Record<string, string>>}
 */
const SWAP_PARTNER = Object.freeze({
    [OperationMode.SELECT]: OperationMode.VERTEX,
    [OperationMode.VERTEX]: OperationMode.SELECT,
});

/**
 * 今働くツールを決める。元のツールが選択・頂点の選択で、`Ctrl`が押され、キャンバスの中で、待ち受け中でないときだけもう一方を返す。ほかは元のツールのまま。
 * @param {{baseMode: string, ctrl: boolean, isInsideCanvas: boolean, isPickingShape: boolean}} params
 *   baseMode: 元のツール（`getMode()`）／ctrl: `Ctrl`（`⌘`を含む）を押しているか／isInsideCanvas: カーソルがキャンバスの中か／isPickingShape: 図形の位置を待ち受け中か
 * @returns {string} 今働くツール（`OperationMode`の値）
 */
export function resolveEffectiveMode({ baseMode, ctrl, isInsideCanvas, isPickingShape }) {
    const partner = SWAP_PARTNER[baseMode];
    if (partner === undefined) return baseMode;
    if (ctrl && isInsideCanvas && !isPickingShape) return partner;
    return baseMode;
}

/**
 * 点の選択を残さない状態か。元のツールも今働くツールも選択のときだけ真（選択では点の選択は空）。
 * 遷移ではなく状態で決めるのは、click・dblclickが後から点を選んでも外し漏れないようにするため。
 * @param {string} baseMode 元のツール
 * @param {string} effectiveMode 今働くツール
 * @returns {boolean} 点の選択を空にするなら真
 */
export function dropsVertexSelection(baseMode, effectiveMode) {
    return baseMode === OperationMode.SELECT && effectiveMode === OperationMode.SELECT;
}

/**
 * 押した時点で入れ替わっていたか。
 * @param {string} baseMode 元のツール
 * @param {string} effectiveMode 押した時点の今働くツール
 * @returns {boolean} 入れ替わっていれば真
 */
export function startsWithSwapCtrl(baseMode, effectiveMode) {
    return baseMode !== effectiveMode;
}

/**
 * 持ち替えに使った`Ctrl`を押し続けているか。一度偽になったら、押し直しても戻らない。
 * @param {boolean} isSwapCtrlHeld これまで押し続けていたか
 * @param {boolean} ctrl 今`Ctrl`を押しているか
 * @returns {boolean} 押し続けていれば真
 */
export function keepsSwapCtrl(isSwapCtrlHeld, ctrl) {
    return isSwapCtrlHeld && ctrl;
}

/**
 * ドラッグの`Ctrl`がスナップ・吸い付きを止めるか。持ち替えに使った`Ctrl`を押し続けている間は止めない。
 * @param {boolean} ctrl 今`Ctrl`を押しているか
 * @param {boolean} isSwapCtrlHeld 持ち替えに使った`Ctrl`を押し続けているか
 * @returns {boolean} 止めるなら真
 */
export function isSnapSuppressed(ctrl, isSwapCtrlHeld) {
    return ctrl && !isSwapCtrlHeld;
}

/**
 * ステータスバーの座標のスナップを`Ctrl`が止めるか。
 * 元のツールが選択・頂点の選択以外、または待ち受け中なら`ctrl`。それ以外は、左ドラッグ中なら`isSnapSuppressed`、左ドラッグ中でなければ偽（丸めたまま）。
 * @param {{baseMode: string, isPickingShape: boolean, isLeftDragging: boolean, ctrl: boolean, isSwapCtrlHeld: boolean}} params
 * @returns {boolean} 止めるなら真
 */
export function isReadoutSnapSuppressed({ baseMode, isPickingShape, isLeftDragging, ctrl, isSwapCtrlHeld }) {
    if (SWAP_PARTNER[baseMode] === undefined || isPickingShape) return ctrl;
    if (isLeftDragging) return isSnapSuppressed(ctrl, isSwapCtrlHeld);
    return false;
}
