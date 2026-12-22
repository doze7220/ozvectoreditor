/**
 * 責務: 点の切り替え（ヒゲをしまう・一直線に引き出す・自動でなめらかにする・角⇔なめらかの切り替え（しまうものがあればしまい、無ければなめらかにする））を当てた新しいパスの組み立てと、切り替えられる図形の判定を、状態を持たない関数として提供する。
 * 区間の計算は`BezierHandle`が持つ（`Path.js`をimportできないので区間の種類の語を引数で受ける）ので、その結果を`Path`にする所をここに置く。`edit/`は図形の種類を知らないので、種類の判定もここが持つ。
 */
import { Path, SEGMENT_KIND_LINE, SEGMENT_KIND_BEZIER } from '../../common/shapes/Path.js';
import { retractAnchorHandles, pullAnchorHandles, smoothAnchorHandles } from '../../common/shapes/BezierHandle.js';
import { strokeCapJoinEntry } from '../../common/shapes/StrokeCapJoin.js';

/**
 * `BezierHandle`の2つの関数へ渡す区間の種類の語（`Path.js`の定義）。
 * @type {{line: string, bezier: string}}
 */
const SEGMENT_KINDS = { line: SEGMENT_KIND_LINE, bezier: SEGMENT_KIND_BEZIER };

/**
 * 点を切り替えられる図形か（パスの点だけ。直線の図形・四角・円・弧には効かない）と、番号が範囲内の整数かを返す。
 * 図形の`type`・`toJSON()`だけを読み、図形を変えない。
 * @param {Object} shape - 図形（`type`・`toJSON()`を持つ）
 * @param {number} vertexIndex - 点の番号
 * @returns {boolean} パスで、番号が0以上・点の数未満の整数なら真
 */
export function canConvertAnchor(shape, vertexIndex) {
    if (shape.type !== 'path' || !Number.isInteger(vertexIndex)) {
        return false;
    }
    return vertexIndex >= 0 && vertexIndex < shape.toJSON().points.length;
}

/**
 * 区間の並びを差し替えた新しいパスを作る（点・閉じているか・スタイルは`data`のまま。`id`は`null`）。
 * @param {Object} data - 元のパスの`toJSON()`の値
 * @param {Array<object>} segments - 新しい区間の並び
 * @returns {Path} 新しいパス
 */
function buildWithSegments(data, segments) {
    return new Path(
        data.points,
        data.closed,
        data.strokeColor,
        data.strokeWidth,
        data.fillColor,
        segments,
        data.strokePosition,
        strokeCapJoinEntry(data),
        data.fillGradient,
    );
}

/**
 * 点`vertexIndex`のヒゲをしまった新しいパスを組み立てる（区間の計算は`BezierHandle.retractAnchorHandles`）。
 * 点・閉じているか・スタイル（線の端と角・線の位置・グラデーション）は同じで、`id`は`null`。引数を書き換えず、結果は引数と何も共有しない。
 * `null`を返すのは、パスでない・番号が不正・しまうヒゲが無い（ヒゲの無い点）ときだけ。
 * @param {Object} shape - 図形（`type`・`toJSON()`を持つ）
 * @param {number} vertexIndex - 点の番号
 * @returns {Path|null} 新しいパス。対象外・何も変わらないときは`null`
 */
export function planAnchorRetraction(shape, vertexIndex) {
    if (!canConvertAnchor(shape, vertexIndex)) {
        return null;
    }
    const data = shape.toJSON();
    const segments = retractAnchorHandles(data, vertexIndex, SEGMENT_KINDS);
    return segments === null ? null : buildWithSegments(data, segments);
}

/**
 * 点`vertexIndex`から一直線のヒゲを引き出した新しいパスを組み立てる（区間の計算は`BezierHandle.pullAnchorHandles`。出る側の先が`point`、入る側は反対向きで同じ長さ）。
 * 点・閉じているか・スタイルは同じで、`id`は`null`。引数を書き換えず、結果は引数と何も共有しない。
 * `null`を返すのは、パスでない・番号が不正・`point`が無い（必須）ときだけ。引いた長さが極端に短く、しまうものも無いときは`null`でなく、元と同じ中身の新しいパスを返す
 * （`pullAnchorHandles`の「しまうものが無ければ元の写し」。`null`と書き分ける）。
 * @param {Object} shape - 図形（`type`・`toJSON()`を持つ）
 * @param {number} vertexIndex - 点の番号
 * @param {{x: number, y: number}} point - 出る側のヒゲの先の位置（ワールド座標。必須）
 * @returns {Path|null} 新しいパス。パスでない・番号が不正・`point`が無いなら`null`
 */
export function planAnchorPull(shape, vertexIndex, point) {
    if (!canConvertAnchor(shape, vertexIndex)) {
        return null;
    }
    const data = shape.toJSON();
    const segments = pullAnchorHandles(data, vertexIndex, point, SEGMENT_KINDS);
    return segments === null ? null : buildWithSegments(data, segments);
}

/**
 * 点`vertexIndex`を前後の点を結ぶ向きの一直線のヒゲでなめらかにした新しいパスを組み立てる（区間の計算は`BezierHandle.smoothAnchorHandles`）。
 * 点・閉じているか・スタイルは同じで、`id`は`null`。引数を書き換えず、結果は引数と何も共有しない。
 * `null`を返すのは、パスでない・番号が不正・なめらかにできない（開いた線の端・前後の点が同じ位置）ときだけ。
 * @param {Object} shape - 図形（`type`・`toJSON()`を持つ）
 * @param {number} vertexIndex - 点の番号
 * @returns {Path|null} 新しいパス。対象外・できないときは`null`
 */
export function planAnchorSmoothing(shape, vertexIndex) {
    if (!canConvertAnchor(shape, vertexIndex)) {
        return null;
    }
    const data = shape.toJSON();
    const segments = smoothAnchorHandles(data, vertexIndex, SEGMENT_KINDS);
    return segments === null ? null : buildWithSegments(data, segments);
}

/**
 * 点`vertexIndex`の角⇔なめらかの切り替えを当てた新しいパスを組み立てる。
 * しまうヒゲがある点は`planAnchorRetraction`（ヒゲをしまって角に）、しまうものが無い点は`planAnchorSmoothing`（なめらかに）の結果にする。
 * `null`を返すのは、パスでない・番号が不正・開いた線の端のヒゲの無い点・前後の点が同じ位置のときだけ。
 * @param {Object} shape - 図形（`type`・`toJSON()`を持つ）
 * @param {number} vertexIndex - 点の番号
 * @returns {Path|null} 新しいパス。切り替えられないときは`null`
 */
export function planAnchorToggle(shape, vertexIndex) {
    return planAnchorRetraction(shape, vertexIndex) ?? planAnchorSmoothing(shape, vertexIndex);
}
