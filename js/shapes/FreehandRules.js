/**
 * 責務: フリーハンドの線のツールの種類の値と見分け、当てはめの許容誤差・間引きの距離・角の見分けの範囲の画面上のpxの既定値とワールド座標の長さへの直し方、
 * 当てはめた結果の開いたパスへの組み立てと仮の作成途中の図形を、状態を持たない関数と定数として提供する。
 * 表示倍率・`ViewTransform`・モデル・DOMを知らず、換算の関数を引数で受ける。
 */
import { Path, SEGMENT_KIND_LINE, SEGMENT_KIND_BEZIER } from './Path.js';
import { fitCurveToTrace } from './CurveFitRules.js';

/**
 * フリーハンドのツールの種類の値。唯一の定義箇所。
 * `core/ShapeFactory`の対応表の種別と同じ値で、こちらが正本（`shapes/`は`core/`をimportできないため）。
 * `PathJoinRules`の`DRAWN_LINE_TOOL`には入れない（吸い付き・続けて引く線の手順を使わないため）。
 * @type {string}
 */
export const FREEHAND_TOOL = 'freehand';

/**
 * フリーハンドのツールの種類の値か。図形種別は不透明な値として受ける。
 * @param {*} tool - 描く図形種別（ツールの種類）
 * @returns {boolean} `FREEHAND_TOOL`のときだけ真
 */
export function isFreehandTool(tool) {
    return tool === FREEHAND_TOOL;
}

/**
 * 当てはめの許容誤差（画面上のpx）。Photoshop の「曲線の精度」の既定と同じ（発注者の決定）。
 * 次の作業で描く人が変えられる値に置き換える（`resolveFreehandFitLengths`の第2引数で差し替える）。
 * @type {number}
 */
const FREEHAND_FIT_TOLERANCE_SCREEN_PX = 2;

/**
 * 間引きの距離（画面上のpx）。許容誤差と同じ。許容誤差より細かい点の間隔は形に効かず、1px刻みの階段状のぶれ・同じ位置の点を落とす。
 * 端は最大でこの距離だけ離した所とずれる。
 * @type {number}
 */
const FREEHAND_MIN_POINT_DISTANCE_SCREEN_PX = 2;

/**
 * 角の見分けの範囲と端・分けた所の接線を求める範囲（画面上のpx）。手の揺れ1〜2pxに対して向きのぶれを抑え、
 * 角の位置が範囲の分しかずれない長さ。半径40pxの円で向きの差が約14°にとどまる。
 * @type {number}
 */
const FREEHAND_CORNER_SPAN_SCREEN_PX = 10;

/**
 * 当てはめに使う3つの長さ（画面上のpx）を、呼び出しの時点の表示の倍率でワールド座標の長さに直す。
 * @param {(screenLength: number) => number} screenLengthToWorld - 画面上のpxの長さをワールド座標の長さへ直す関数
 * @param {number} [toleranceScreenPx=FREEHAND_FIT_TOLERANCE_SCREEN_PX] - 許容誤差（画面上のpx）。次の作業で描く人の値を渡す
 * @returns {import('./CurveFitRules.js').CurveFitLengths} ワールド座標の長さ
 */
export function resolveFreehandFitLengths(screenLengthToWorld, toleranceScreenPx = FREEHAND_FIT_TOLERANCE_SCREEN_PX) {
    return {
        tolerance: screenLengthToWorld(toleranceScreenPx),
        minDistance: screenLengthToWorld(FREEHAND_MIN_POINT_DISTANCE_SCREEN_PX),
        cornerSpan: screenLengthToWorld(FREEHAND_CORNER_SPAN_SCREEN_PX)
    };
}

/**
 * 跡を当てはめて、区間がすべて`'bezier'`の開いたパスを作る。スタイルは`Path`の既定（確定のとき`VectorModel.replaceDraft`が直前に使った値を当てる）。
 * @param {Array<{x: number, y: number}>} trace - 跡の点（ワールド座標。書き換えない）
 * @param {import('./CurveFitRules.js').CurveFitLengths} lengths - 当てはめの長さ（ワールド座標）
 * @returns {Path|null} 作ったパス。当てはめが作れないとき`null`
 */
export function buildFreehandPath(trace, lengths) {
    const fitted = fitCurveToTrace(trace, lengths);
    if (!fitted) return null;
    const segments = fitted.controls.map((c) => ({ kind: SEGMENT_KIND_BEZIER, control1: c.control1, control2: c.control2 }));
    return new Path(fitted.points, false, undefined, undefined, undefined, segments);
}

/**
 * 仮の作成途中の図形（頂点2つ・`'line'`の区間1つの開いたパス）を作る。`ShapeFactory`の`'freehand'`の`create`だけが使い、
 * 離した直後に当てはめた結果へ置き換える。
 * @param {number} x1 - 始点のx
 * @param {number} y1 - 始点のy
 * @param {number} x2 - 終点のx
 * @param {number} y2 - 終点のy
 * @returns {Path} 開いたパス
 */
export function createFreehandDraft(x1, y1, x2, y2) {
    return new Path([{ x: x1, y: y1 }, { x: x2, y: y2 }], false, undefined, undefined, undefined, SEGMENT_KIND_LINE);
}
