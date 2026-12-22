/**
 * 【責務】ペンで押したまま引くときの、ヒゲの向き・長さ（出る側・入る側）と、描くヒゲの一覧を求める規則。状態・DOMを持たない。
 * 点の種類（なめらか・角）は判定しない（判定は`BezierHandle.isSmoothAnchor`だけ。ここはヒゲの値を作るだけ）。
 */
import { resolveBezierHandleDragPoint } from './BezierHandleRules.js';

/**
 * ペンで引いているヒゲの組。
 * @typedef {Object} PenHandles
 * @property {{x: number, y: number}} out 出る側のヒゲの先（押した所から今のカーソルへ向く側）
 * @property {{x: number, y: number}} in 入る側のヒゲの先（なめらかなら出る側の点対称。`Alt`後はその時点の位置で止まる）
 * @property {boolean} broken 一度でも`Alt`を押したか（真なら入る側は動かさない。戻らない）
 */

/**
 * ペンのヒゲの向き・長さを求める。引数を書き換えず、新しいオブジェクトを返す。
 * - 出る側＝押した所から今のカーソルへの向き（`resolveBezierHandleDragPoint`と同じ。`constrain`＝`Shift`で点からの45°刻み、`step`で丸め、`null`なら丸めない）。
 * - 入る側＝`anchor`についての出る側の点対称（同じ長さの一直線）。
 * - `Alt`（`breakSmooth`）を一度押したら、入る側はその時点の位置（`previous.in`）で止めて戻さない。
 *   最初の移動から`Alt`で`previous`が無ければ、入る側は点と同じ位置（長さ0）。
 * @param {{anchor: {x: number, y: number}, pressPoint: {x: number, y: number}, pointer: {x: number, y: number}, constrain: boolean, step: number|null, breakSmooth: boolean, previous: PenHandles|null}} params
 *   anchor：ヒゲが付く点／pressPoint：押した所／pointer：今のカーソル位置／constrain：`Shift`／step：丸めの刻み（`null`で丸めない）／breakSmooth：`Alt`を押しているか／previous：前回の結果（初回は`null`）
 * @returns {PenHandles} 新しいヒゲの組
 */
export function resolvePenHandles({ anchor, pressPoint, pointer, constrain, step, breakSmooth, previous }) {
    const out = resolveBezierHandleDragPoint({ anchor, tip: anchor, pressPoint, pointer, constrain, step });
    const broken = breakSmooth === true || (previous !== null && previous !== undefined && previous.broken === true);
    let inTip;
    if (broken) {
        const held = previous !== null && previous !== undefined ? previous.in : anchor;
        inTip = { x: held.x, y: held.y };
    } else {
        inTip = { x: 2 * anchor.x - out.x, y: 2 * anchor.y - out.y };
    }
    return { out, in: inTip, broken };
}

/**
 * 描くヒゲの一覧を求める。先が点と同じ座標のヒゲは出さない。`handles`が`null`なら空配列。引数を書き換えない。
 * @param {{x: number, y: number}} anchor ヒゲが付く点
 * @param {PenHandles|null} handles ヒゲの組
 * @returns {Array<{anchor: {x: number, y: number}, tip: {x: number, y: number}}>} 描くヒゲ（出る側・入る側の順）
 */
export function penHandleViewOf(anchor, handles) {
    if (handles === null || handles === undefined) {
        return [];
    }
    const view = [];
    for (const tip of [handles.out, handles.in]) {
        if (tip.x === anchor.x && tip.y === anchor.y) {
            continue;
        }
        view.push({ anchor: { x: anchor.x, y: anchor.y }, tip: { x: tip.x, y: tip.y } });
    }
    return view;
}
