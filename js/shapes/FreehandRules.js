/**
 * 責務: フリーハンドのツールの種類の値と見分け、当てはめの許容誤差・間引き・角の見分けの範囲の画面上のpxからワールド座標の長さへの直し方、
 * 当てはめた結果の開いた・閉じたパスへの組み立て（つなぐ端の向きを含む）・仮の作成途中の図形・閉じるかの判定を、状態を持たない関数と定数として提供する。
 * 表示倍率・モデル・DOMを知らず、換算の関数を引数で受ける。
 */
import { Path, SEGMENT_KIND_LINE, SEGMENT_KIND_BEZIER } from './Path.js';
import { fitCurveToTrace } from './CurveFitRules.js';

/**
 * フリーハンドのツールの種類の値。唯一の定義箇所。
 * `core/ShapeFactory`の対応表の種別と同じ値で、こちらが正本（`shapes/`は`core/`をimportできないため）。
 * `PathJoinRules`の`DRAWN_LINE_TOOL`には入れない（吸い付くだけ・持ち替えの判定・続けて引く線の作成途中の手順を使わないため。
 * 結合する吸い付きは`EndpointSnapRules.isSnapDrawShapeType`、計画は`PathJoinRules`のツールの種類の表の行で使う）。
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
 * 跡が閉じた形にできる状態か。跡の先頭の点から、ほかのどれかの有限の点までの距離が`distance`より大きい（ちょうどは含まない）なら真。
 * 閉じるのは、引いている間に一度でも始点から吸い付く距離より遠くへ出たときだけ（始点のまわりで小さく動かしただけでは閉じない。発注者の決定）。
 * 点が3つ以上になるかは当てはめ（`buildFreehandClosedPath`）が決め、ここでは見ない。引数を書き換えない。
 * @param {Array<{x: number, y: number}>} trace - 跡の点（ワールド座標）
 * @param {number} distance - 吸い付く距離（ワールド座標の長さ）
 * @returns {boolean} 一度でも始点から`distance`より遠くへ出ていれば真。跡が空・始点が有限でなければ偽
 */
export function canCloseFreehandTrace(trace, distance) {
    if (!Array.isArray(trace) || trace.length === 0) return false;
    const start = trace[0];
    if (!Number.isFinite(start.x) || !Number.isFinite(start.y)) return false;
    for (let i = 1; i < trace.length; i++) {
        const p = trace[i];
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
        if (Math.hypot(p.x - start.x, p.y - start.y) > distance) return true;
    }
    return false;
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
 * 跡の端をつなぐ相手の線の端。相手の線は読むだけで変えない。
 * @typedef {Object} FreehandJoint
 * @property {{x: number, y: number}} point - 相手の端点（ワールド座標）。跡のその端の点をここに置き換える
 * @property {{x: number, y: number}|null} handle - 相手の端の引っ張る点（`PathJoinRules.lineEndpointHandleOf`の結果）。ヒゲが無ければ`null`
 */

/**
 * つなぐ端の指定から、当てはめへ渡す端の情報を作る。相手の線から跡へ進む向き（`point − handle`）を候補にする。
 * `handle`が`null`・端点と同じ座標（長さ0）・有限でないときは候補なし（`tangent: null`）。点の種類はここでは判定しない（`BezierHandle.isSmoothAnchor`が決める）。
 * @param {FreehandJoint|null|undefined} joint - つなぐ端。`null`・省略ならつなぐ端なし
 * @returns {import('./CurveFitRules.js').CurveFitEnd|null} つなぐ端なしなら`null`
 */
function toCurveFitEnd(joint) {
    if (!joint) return null;
    const { point, handle } = joint;
    if (!handle) return { tangent: null };
    const tx = point.x - handle.x;
    const ty = point.y - handle.y;
    if (!Number.isFinite(tx) || !Number.isFinite(ty) || (tx === 0 && ty === 0)) return { tangent: null };
    return { tangent: { x: tx, y: ty } };
}

/**
 * 当てはめた結果を、区間がすべて`'bezier'`の`Path`にする。
 * @param {import('./CurveFitRules.js').FittedCurve} fitted - 当てはめの結果
 * @param {boolean} closed - 閉じたパスにするか
 * @returns {Path} 作ったパス
 */
function toBezierPath(fitted, closed) {
    const segments = fitted.controls.map((c) => ({ kind: SEGMENT_KIND_BEZIER, control1: c.control1, control2: c.control2 }));
    return new Path(fitted.points, closed, undefined, undefined, undefined, segments);
}

/**
 * 跡を当てはめて、区間がすべて`'bezier'`の開いたパスを作る。スタイルは`Path`の既定（確定のとき`VectorModel.replaceDraft`が直前に使った値を当てる）。
 * `joints`の端があれば、跡のその端の点を相手の端点の座標に置き換えてから当てはめる（結果の端がちょうど相手の端点になる）。
 * その端の向きは、相手の端にヒゲがあり跡がその向きのまま続くときは相手のヒゲに合わせ、跡が急に向きを変えるときや相手にヒゲが無いときは跡自身の向きにする
 * （当てはめ`fitCurveToTrace`が決める）。省いたときは跡をそのまま当てはめる。
 * @param {Array<{x: number, y: number}>} trace - 跡の点（ワールド座標。書き換えない）
 * @param {import('./CurveFitRules.js').CurveFitLengths} lengths - 当てはめの長さ（ワールド座標）
 * @param {{start: FreehandJoint|null, end: FreehandJoint|null}} [joints] - 跡の始め・終わりをつなぐ相手の端（省くとつなぐ端なし）
 * @returns {Path|null} 作ったパス。当てはめが作れないとき`null`
 */
export function buildFreehandPath(trace, lengths, joints = { start: null, end: null }) {
    const start = joints && joints.start ? joints.start : null;
    const end = joints && joints.end ? joints.end : null;
    if (!Array.isArray(trace) || trace.length === 0) return null;
    let source = trace;
    if (start || end) {
        source = trace.map((p) => ({ x: p.x, y: p.y }));
        if (start) source[0] = { x: start.point.x, y: start.point.y };
        if (end && source.length > 1) source[source.length - 1] = { x: end.point.x, y: end.point.y };
    }
    const fitted = fitCurveToTrace(source, lengths, { start: toCurveFitEnd(start), end: toCurveFitEnd(end) });
    if (!fitted) return null;
    return toBezierPath(fitted, false);
}

/**
 * 跡を閉じた跡として当てはめて、区間がすべて`'bezier'`の閉じたパスを作る（閉じ目の点を1回だけ持つ）。
 * 閉じ目の点の種類（角かなめらか）は跡の閉じ目での向きの変わり方で決まる（当てはめ`fitCurveToTrace`が決め、ここでは判定しない）。
 * @param {Array<{x: number, y: number}>} trace - 跡の点（ワールド座標。書き換えない）
 * @param {import('./CurveFitRules.js').CurveFitLengths} lengths - 当てはめの長さ（ワールド座標）
 * @returns {Path|null} 作ったパス（点3つ以上）。作れないとき`null`
 */
export function buildFreehandClosedPath(trace, lengths) {
    const fitted = fitCurveToTrace(trace, lengths, { closed: true });
    if (!fitted || fitted.points.length < 3) return null;
    return toBezierPath(fitted, true);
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
