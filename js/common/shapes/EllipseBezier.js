/**
 * 責務: 円・弧（`Ellipse`）の点の約束から、輪郭を楕円の4分の1ずつの3次ベジェで表す頂点と引っ張る点を求める式（係数`QUARTER_ELLIPSE_BEZIER_K`）の唯一の箇所。
 * 区間の種類の語・図形クラスを知らず、何もimportしない。状態を持たず、引数を書き換えない。
 */

/**
 * 楕円の4分の1を3次ベジェ1つで表す標準の係数（唯一の定義箇所。`quarterControls`が使う）。
 * 両端の点と中点（`t = 0.5`）が楕円の上にちょうど乗り、両端の接線の向きが楕円と同じ。
 * 円に対するずれは外側へ最大で半径の約0.027%（楕円は円を軸ごとに伸ばした形のため、横・縦の半径で割った比で同じ割合）。
 * アフィン変換（回転・反転・縦横別の拡大）で保たれる。
 * @type {number}
 */
const QUARTER_ELLIPSE_BEZIER_K = 4 * (Math.SQRT2 - 1) / 3;

/**
 * 円・弧の`points`から、中心と中心からのずれ`d0`〜`d3`を読む（非公開）。
 * 輪郭は`P(t) = 中心 + u cos t - w sin t`（`u = points[1] - points[0]`・`w = points[2] - points[0]`）で、
 * `d0 = u`・`d1 = -w`・`d2 = -u`・`d3 = w`（`di`は`P(i·π/2)`の中心からのずれ。符号を変えるだけで丸めない）。
 * `points[3]`・`[4]`は読まない。引数を書き換えない。
 * @param {Array<{x: number, y: number}>} points 円・弧の`toJSON()`の`points`
 * @returns {{xc: number, yc: number, d: Array<{x: number, y: number}>}} 中心の座標と`d0`〜`d3`
 */
function readOffsets(points) {
    const [center, right, top] = points;
    const xc = center.x;
    const yc = center.y;
    const ux = right.x - xc;
    const uy = right.y - yc;
    const wx = top.x - xc;
    const wy = top.y - yc;
    return {
        xc,
        yc,
        d: [{ x: ux, y: uy }, { x: -wx, y: -wy }, { x: -ux, y: -uy }, { x: wx, y: wy }]
    };
}

/**
 * 中心からのずれ`d`の添字`i`の点`Qi`（`P(i·π/2)`）を求める（非公開）。
 * @param {{xc: number, yc: number, d: Array<{x: number, y: number}>}} base `readOffsets`の結果
 * @param {number} i 0〜3
 * @returns {{x: number, y: number}} `Qi`（新しいオブジェクト）
 */
function quarterPoint(base, i) {
    return { x: base.xc + base.d[i].x, y: base.yc + base.d[i].y };
}

/**
 * `Qi`から`Qj`（`j = (i + 1) % 4`）の区間の引っ張る点を求める（非公開。式の唯一の箇所）。
 * `control1 = Qi + k·dj`・`control2 = Qj + k·di`。点を先に求めてから`k`倍のずれを足す計算の順（弧の結果を変えないため、点から中心を引き直さない）。
 * @param {{xc: number, yc: number, d: Array<{x: number, y: number}>}} base `readOffsets`の結果
 * @param {number} i 区間の始まりの添字（0〜3）
 * @returns {{control1: {x: number, y: number}, control2: {x: number, y: number}}} 引っ張る点2つ（新しいオブジェクト）
 */
function quarterControls(base, i) {
    const j = (i + 1) % 4;
    const qi = quarterPoint(base, i);
    const qj = quarterPoint(base, j);
    const di = base.d[i];
    const dj = base.d[j];
    const k = QUARTER_ELLIPSE_BEZIER_K;
    return {
        control1: { x: qi.x + k * dj.x, y: qi.y + k * dj.y },
        control2: { x: qj.x + k * di.x, y: qj.y + k * di.y }
    };
}

/**
 * 弧を開いた頂点の並びと曲線の区間2つで表す（頂点は始点`P(π)`・頂上`P(3π/2)`・終点`P(2π)`）。
 * `controls[0]`は始点→頂上、`controls[1]`は頂上→終点の区間の引っ張る点。両端と頂上は弧の上にちょうど乗り、接線の向きも弧と同じ。
 * ずれは半径の約0.03%以内。回した・裏返した・縦横別に伸ばした弧も点のとおりに読む。`points[3]`・`[4]`は読まない。引数を書き換えない。
 * @param {Array<{x: number, y: number}>} points 弧の`toJSON()`の`points`（`[0]`中心・`[1]`・`[2]`だけを読む）
 * @returns {{points: Array<{x: number, y: number}>, controls: Array<{control1: {x: number, y: number}, control2: {x: number, y: number}}>}} 頂点3つと区間2つの引っ張る点（新しいオブジェクト）
 */
export function arcBezierChain(points) {
    const base = readOffsets(points);
    return {
        points: [quarterPoint(base, 2), quarterPoint(base, 3), quarterPoint(base, 0)],
        controls: [quarterControls(base, 2), quarterControls(base, 3)]
    };
}

/**
 * 円を閉じた頂点の並びと曲線の区間4つで表す（頂点は`P(0)`・`P(π/2)`・`P(π)`・`P(3π/2)`）。
 * `controls[i]`は`i`番目の頂点→次の頂点の区間の引っ張る点（`controls[3]`は`P(3π/2)`→`P(0)`）。
 * 4点とも円の上にちょうど乗り、接線の向きも同じ。ずれは半径の約0.03%以内。回した・裏返した・縦横別に伸ばした円も点のとおりに読む。
 * `points[3]`・`[4]`は読まない。引数を書き換えない。
 * @param {Array<{x: number, y: number}>} points 円の`toJSON()`の`points`（`[0]`中心・`[1]`・`[2]`だけを読む）
 * @returns {{points: Array<{x: number, y: number}>, controls: Array<{control1: {x: number, y: number}, control2: {x: number, y: number}}>}} 頂点4つと区間4つの引っ張る点（新しいオブジェクト）
 */
export function circleBezierChain(points) {
    const base = readOffsets(points);
    return {
        points: [0, 1, 2, 3].map((i) => quarterPoint(base, i)),
        controls: [0, 1, 2, 3].map((i) => quarterControls(base, i))
    };
}
