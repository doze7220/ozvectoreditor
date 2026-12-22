/**
 * 責務: 四角・円・弧・直線を同じ見た目のパスへ変える規則（変換できる図形の判定・パスの組み立て・変換の計画）を、状態を持たない関数として提供する。
 * 読み替えの式は持たず、四角・直線は`PathVertexRules.outlineSourceOf`、弧は`PathJoinRules.chainSourceOf`、円は`EllipseBezier`を使う。モデル・履歴・選択・DOMを知らない。
 */
import { Path, SEGMENT_KIND_BEZIER } from '../../common/shapes/Path.js';
import { outlineSourceOf } from './PathVertexRules.js';
import { chainSourceOf } from '../../common/shapes/PathJoinRules.js';
import { circleBezierChain } from '../../common/shapes/EllipseBezier.js';
import { strokePositionEntry } from '../../common/shapes/StrokePosition.js';
import { strokeCapJoinEntry } from '../../common/shapes/StrokeCapJoin.js';
import { fillGradientEntry } from '../../common/shapes/FillGradient.js';

/**
 * 変換できる図形の種類（`type`の値）。唯一の定義箇所。
 * @type {ReadonlyArray<string>}
 */
const CONVERTIBLE_TYPES = Object.freeze(['rect', 'circle', 'arc', 'line']);

/**
 * 変換の計画の1件。
 * @typedef {Object} PathConversionPlanItem
 * @property {*} targetId 差し替える位置の図形のid（元の図形のid。結果のパスは同じidに差し替える）
 * @property {Path} shape 変換した新しいパス（`id`は`null`）
 */

/**
 * パスに変えられる図形か（`type`が`'rect'`・`'circle'`・`'arc'`・`'line'`のどれか）。`type`だけを読み、`toJSON()`を呼ばない。
 * パス（開いた線・閉じたパス）・ほかの図形は偽。
 * @param {{type: string}} shape 図形
 * @returns {boolean} 変えられるなら真
 */
export function isPathConvertibleShape(shape) {
    return CONVERTIBLE_TYPES.includes(shape.type);
}

/**
 * 円の`toJSON()`の値を、閉じたパスの図形データに読み替える（非公開。式は`EllipseBezier.circleBezierChain`が持ち、ここは組み立てだけ）。
 * 頂点4つ・曲線の区間4つの閉じた形。線の位置は内側・外側のときだけ写す（中央は書かない）。引数を書き換えない。
 * @param {{points: Array<{x: number, y: number}>, strokeColor: *, strokeWidth: *, fillColor: *, strokePosition?: string}} data 円の`toJSON()`の値
 * @returns {Object} 閉じたパスの図形データ（`PathVertexRules`の`OutlineSource`と同じ形）
 */
function circleSourceOf(data) {
    const chain = circleBezierChain(data.points);
    return {
        type: 'path',
        points: chain.points,
        closed: true,
        segments: chain.controls.map(({ control1, control2 }) => ({ kind: SEGMENT_KIND_BEZIER, control1, control2 })),
        strokeColor: data.strokeColor,
        strokeWidth: data.strokeWidth,
        fillColor: data.fillColor,
        ...strokePositionEntry(data.strokePosition),
        ...strokeCapJoinEntry(data),
        ...fillGradientEntry(data)
    };
}

/**
 * 変えられる図形の`toJSON()`の値を、パスの図形データの形に読み替える（非公開。式は写さず、読み替えを持つ関数へ振り分ける）。
 * 四角・直線＝`outlineSourceOf`、弧＝`chainSourceOf`、円＝`circleSourceOf`。
 * @param {Object} data 変えられる図形の`toJSON()`の値
 * @returns {Object|null} パスの図形データ。変えられない図形は`null`
 */
function convertedSourceOf(data) {
    switch (data.type) {
        case 'rect':
        case 'line':
            return outlineSourceOf(data);
        case 'arc':
            return chainSourceOf(data);
        case 'circle':
            return circleSourceOf(data);
        default:
            return null;
    }
}

/**
 * 四角・円・弧・直線を、同じ見た目の新しいパスにする。引数を書き換えない。変えられない図形は`null`。
 *
 * 点の並び：
 * - 四角＝閉じた4点（四角の4頂点`points[0..3]`の順）・直線の区間4つ・すべて角。
 * - 円＝閉じた4点（`P(0)`・`P(π/2)`・`P(π)`・`P(3π/2)`）・曲線の区間4つ・4点ともなめらか。
 * - 弧＝開いた3点（始点`P(π)`・頂上`P(3π/2)`・終点`P(2π)`）・曲線の区間2つ・頂上はなめらか。
 * - 直線＝開いた2点（始点・終点）・直線の区間1つ。
 * 円・弧は半径の約0.03%以内のずれで同じ輪郭（`EllipseBezier`）。
 *
 * 引き継ぐ値（図形データの値を読み替えの結果が写し、`Path`のコンストラクタへ渡す）：線の色・線の太さ・
 * 線の位置（四角・円は内側・外側・中央のまま。弧・直線は今も中央で、開いたパスも中央）・線の端・線の角・塗りの色・
 * グラデーション（絵の上の位置のまま）。名前・表示・ロック・不透明度・並び・フォルダ・複合パス／切り抜きの中の位置は行の値で、
 * 保つのは呼び出し側の手順（`VectorModel.replaceShapesKeepingIds`）。
 * @param {{type: string, toJSON: function(): Object}} shape 図形
 * @returns {Path|null} 新しいパス（`id`は`null`）。変えられない図形は`null`
 */
export function buildConvertedPath(shape) {
    if (!isPathConvertibleShape(shape)) return null;
    const source = convertedSourceOf(shape.toJSON());
    if (source === null) return null;
    return new Path(source.points, source.closed, source.strokeColor, source.strokeWidth, source.fillColor, source.segments, source.strokePosition, strokeCapJoinEntry(source), source.fillGradient);
}

/**
 * 渡された図形のうち変えられるものごとに、変換の計画を並びの順で返す。変えられない図形は入れない（無ければ空配列）。引数を書き換えない。
 * @param {Array<{id: *, type: string, toJSON: function(): Object}>} shapes 図形の並び（選択中で変えられる図形）
 * @returns {PathConversionPlanItem[]} 変換の計画（`targetId`＝元の図形のid、`shape`＝新しいパス）
 */
export function planPathConversion(shapes) {
    return shapes
        .filter(isPathConvertibleShape)
        .map((shape) => ({ targetId: shape.id, shape: buildConvertedPath(shape) }));
}
