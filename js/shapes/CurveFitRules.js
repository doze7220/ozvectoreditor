/**
 * 責務: 開いた跡・閉じた跡の点の列（ワールド座標）と、つなぐ端の接線の候補から、間引き・角の見分けによる区切り・区切りごとの3次ベジェの当てはめ（Schneider の方法）で、
 * 点の並びと区間ごとの引っ張る点を求める計算を、状態を持たない関数として提供する。点の種類は判定せず、表示倍率・図形クラス・モデル・DOMを知らない。何もimportしない。
 */

/**
 * 当てはめの手順と決まり（フリーハンドの跡を少ない点のヒゲの曲線にする計算。呼び手は`FreehandRules`）。
 *
 * 手順（`fitCurveToTrace`）: 間引き → 角の見分けで区切る → 区切りごとに Schneider の方法で当てはめ → 区切りの結果をつなぐ。
 *   1. 間引き: 有限でない点・同じ位置の点を捨て、最後に残した点からの距離が`minDistance`以上の点だけを残す（最後の点も特別扱いしない）。
 *   2. 角の見分け: 両端を除く点`i`ごとに、弧の長さが`cornerSpan`以上離れた前の点と後の点を探し（どちらかが端まで行っても届かなければ調べない）、
 *      弦の向きの差が`CORNER_ANGLE_DEGREES`以上の点を候補にし、続けて並ぶ候補のまとまりごとに差が最も大きい点（同じなら先の点）を角にする。
 *      角で跡を区切る（角の点は前の区切りの終わりと後の区切りの始め）。
 *   3. 区切りごとの当てはめ: 両端の接線を求め、弦の長さの媒介変数・最小二乗のヒゲの長さで3次ベジェを当てはめ、各点との距離の最大が`tolerance`以下なら採用する。
 *      超えても`tolerance × REPARAMETERIZE_ERROR_FACTOR`以内ならニュートン法で媒介変数を当て直して最大`REPARAMETERIZE_ITERATIONS`回やり直す。
 *      それでも超えるときは誤差が最も大きい点で分け、その点の接線を前後で共有して当てはめ直す。
 *
 * 点の種類: 分けた所の点は、入る側のヒゲと出る側のヒゲが同じ直線の上で反対向き・長さが正になるので、`BezierHandle.isSmoothAnchor`が「なめらか」と判定する。
 * 角の点は両側の接線を別々に求めるので、向きの差が`CORNER_ANGLE_DEGREES`以上あれば「角」になる。このファイルは点の種類を判定しない（ヒゲの値を作るだけ）。
 *
 * 閉じた跡（`options.closed`が真）:
 *   1. 間引いた点が3つ未満なら`null`。最後に残した点が先頭と同じ座標なら除き、先頭の写しを末尾に足した輪`L[0..N]`（`L[N] = L[0]`）にする（除いて3つ未満でも`null`）。
 *   2. 閉じ目（`L[0]`）の角の見分け: `L[N]`から前へ弧の長さ`cornerSpan`以上の点と、`L[0]`から後ろへ同じく探した点の弦の向きのなす角が`CORNER_ANGLE_DEGREES`以上なら角
 *      （どちらかが届かなければなめらか）。間の点の角は`findCorners(L, …)`で求める（閉じ目から弧の長さ`cornerSpan`以内の点は、開いた跡の端と同じく間の角として調べない）。
 *   3. 閉じ目がなめらかなら、閉じ目の前の点 − 後の点の向き（`estimateSplitTangent`と同じ求め方）の1つの接線`c`を、最後の区切りの終わり（`c`）・最初の区切りの始め（`-c`）で共有する。
 *      角なら両端を`estimateEndTangent`で別々に求める。
 *   4. 区切りごとの結果の区間が3つ未満なら、弧の長さの1/3・2/3にいちばん近い点（両端・既にある区切りを除く）で分ける区切りを足し（接線は前後で共有）、当てはめ直す。
 *   5. 結果は閉じ目を1回だけ持つ（`points`は3つ以上。`controls.length === points.length`で、最後の区間は`points[末尾] → points[0]`）。
 *
 * つなぐ端（`options.start`・`options.end`。開いた跡のみ）:
 *   - その端の点は跡の端の点そのものにする。末尾は間引きで落ちる場合でも、跡の最後の有限の点を結果の終点にする
 *     （残した点が2つ以上なら最後に残した点を置き換え、先頭だけなら距離が0でないとき足す）。`end`が`null`の跡は今のまま。
 *   - その端の区切りの接線は、まず跡から求めた自分の接線を使い、相手の線から跡へ進む向きの候補`tangent`があり、
 *     それと自分の接線のなす角が`CORNER_ANGLE_DEGREES`未満なら`tangent`の単位ベクトルを使う（そうでなければ自分の接線）。
 *   - なす角は`findCorners`と同じ非公開関数`angleBetweenDegrees`で求め、`>=`で角とする（値・式を写さない）。
 *
 * 点の種類（つなぎ目・閉じ目を含む）は`BezierHandle.isSmoothAnchor`が決める。なめらかな閉じ目・`tangent`を使ったつなぎ目はヒゲが一直線で反対向きになるのでなめらか、
 * 角の見分けで角になった所は別々の接線なので角になる。このファイルは判定しない。
 *
 * 出典: Philip J. Schneider, "An Algorithm for Automatically Fitting Digitized Curves", Graphics Gems, 1990。
 */

/**
 * 当てはめに使う長さ（どれもワールド座標の長さ。画面上のpxからの換算は呼び手が行う）。
 * @typedef {Object} CurveFitLengths
 * @property {number} tolerance - 許容誤差（跡の各点と曲線の距離の上限）
 * @property {number} minDistance - 間引きの距離（残した点からこの距離以上離れた点だけを残す）
 * @property {number} cornerSpan - 角の見分けの範囲と、端・分けた所の接線を求める範囲（弧の長さ）
 */

/**
 * 当てはめの結果。
 * @typedef {Object} FittedCurve
 * @property {Array<{x: number, y: number}>} points - 点の並び（2つ以上）
 * @property {Array<{control1: {x: number, y: number}, control2: {x: number, y: number}}>} controls - 区間ごとの引っ張る点（絶対座標。開いた結果の長さは`points.length - 1`。
 *   閉じた結果は`points.length`と同じで、最後の区間は`points[末尾] → points[0]`）
 */

/**
 * つなぐ端（相手の線へつなぐ跡の端）の情報。
 * @typedef {Object} CurveFitEnd
 * @property {{x: number, y: number}|null} tangent - 相手の線から跡へ進む向きの候補（長さは問わない。長さ0・有限でない・`null`なら候補なし）
 */

/**
 * 当てはめの追加の指定。省いた・`{}`のときは、開いた跡をつなぐ端なしで当てはめる。
 * @typedef {Object} CurveFitOptions
 * @property {boolean} [closed=false] - 閉じた跡として当てはめる（`start`・`end`は使わない）
 * @property {CurveFitEnd|null} [start=null] - 跡の始めの端を相手の線へつなぐ
 * @property {CurveFitEnd|null} [end=null] - 跡の終わりの端を相手の線へつなぐ
 */

/**
 * 角とみなす向きの差の下限（度）。「L」の字（90°）・「V」の字の先（120°以上）より小さく、
 * 半径40px（画面上）の円を範囲10pxで見たときの向きの差（約14°。速く描いて点の間が16pxでも約23°）に、
 * 手の揺れ（範囲10pxで1〜2pxのぶれ＝最大約20°）を足してもまだ大きい値。
 * @type {number}
 */
const CORNER_ANGLE_DEGREES = 60;

/**
 * ニュートン法で媒介変数を当て直してやり直す最大回数。Graphics Gems の実装（`maxIterations = 4`）と同じ。
 * @type {number}
 */
const REPARAMETERIZE_ITERATIONS = 4;

/**
 * 誤差が許容誤差のこの倍以内のときだけ当て直す倍率。遠いときは当て直しても届かず、分けた方が早い（Graphics Gems の実装の「許容誤差の数倍以内なら当て直す」にならう）。
 * @type {number}
 */
const REPARAMETERIZE_ERROR_FACTOR = 4;

/**
 * ヒゲの長さが弦の長さに比べて0とみなせるかの比。Graphics Gems 系の実装の目安。
 * @type {number}
 */
const ALPHA_EPSILON_RATIO = 1e-6;

/**
 * 長さ・行列式を「ほぼ0」とみなす下限。
 * @type {number}
 */
const TINY = 1e-12;

/**
 * 点の列と手順に使う作業用の値（区切り`[a..b]`の当てはめの1件分）。
 * @typedef {Object} FitTask
 * @property {number} a - 区切りの始めの点の番号
 * @property {number} b - 区切りの終わりの点の番号
 * @property {{x: number, y: number}} tHat1 - 始めの点の接線（曲線の内側へ向く単位ベクトル）
 * @property {{x: number, y: number}} tHat2 - 終わりの点の接線（曲線の内側へ向く単位ベクトル）
 */

/**
 * 3次ベジェ1つ分（始点・2つの引っ張る点・終点）。
 * @typedef {Object} CubicBezier
 * @property {{x: number, y: number}} p0 - 始点
 * @property {{x: number, y: number}} p1 - 始点側の引っ張る点
 * @property {{x: number, y: number}} p2 - 終点側の引っ張る点
 * @property {{x: number, y: number}} p3 - 終点
 */

/**
 * 跡の点の列から3次ベジェの区間の並びを求める。引数は書き換えない。例外を投げない。同じ入力なら同じ結果（乱数・時刻を使わない）。
 * @param {Array<{x: number, y: number}>} trace - 跡の点（ワールド座標）
 * @param {CurveFitLengths} lengths - 当てはめに使う長さ（ワールド座標）
 * @param {CurveFitOptions} [options] - 閉じた跡・つなぐ端の指定（省くと開いた跡・つなぐ端なし）
 * @returns {FittedCurve|null} 当てはめの結果（新しいオブジェクト。`trace`と共有しない）。点が足りないとき（開いた跡は2つ未満、閉じた跡は3つ未満）・引数が使えないときは`null`
 */
export function fitCurveToTrace(trace, lengths, options = {}) {
    if (!Array.isArray(trace) || !lengths) {
        return null;
    }
    const tolerance = lengths.tolerance;
    if (!Number.isFinite(tolerance) || tolerance <= 0) {
        return null;
    }
    const minDistance = Number.isFinite(lengths.minDistance) && lengths.minDistance > 0 ? lengths.minDistance : 0;
    const cornerSpan = Number.isFinite(lengths.cornerSpan) && lengths.cornerSpan > 0 ? lengths.cornerSpan : 0;
    const settings = options || {};

    const points = thinTrace(trace, minDistance);
    if (settings.closed === true) {
        return fitClosedTrace(points, tolerance, cornerSpan);
    }
    const startEnd = settings.start || null;
    const endEnd = settings.end || null;
    if (endEnd) {
        anchorLastPoint(points, trace);
    }
    if (points.length < 2) {
        return null;
    }
    const arc = buildArcLengths(points);
    const corners = findCorners(points, arc, cornerSpan);
    const breaks = [0, ...corners, points.length - 1];

    /** @type {Array<CubicBezier>} */
    const beziers = [];
    for (let k = 0; k < breaks.length - 1; k++) {
        const a = breaks[k];
        const b = breaks[k + 1];
        let tHat1 = estimateEndTangent(points, arc, a, b, cornerSpan, true);
        let tHat2 = estimateEndTangent(points, arc, a, b, cornerSpan, false);
        if (k === 0 && startEnd) {
            tHat1 = pickJoinTangent(tHat1, startEnd.tangent);
        }
        if (k === breaks.length - 2 && endEnd) {
            tHat2 = pickJoinTangent(tHat2, endEnd.tangent);
        }
        fitRange(points, arc, { a, b, tHat1, tHat2 }, tolerance, cornerSpan, beziers);
    }

    const resultPoints = [{ x: beziers[0].p0.x, y: beziers[0].p0.y }];
    const controls = [];
    for (const bezier of beziers) {
        resultPoints.push({ x: bezier.p3.x, y: bezier.p3.y });
        controls.push({
            control1: { x: bezier.p1.x, y: bezier.p1.y },
            control2: { x: bezier.p2.x, y: bezier.p2.y }
        });
    }
    return { points: resultPoints, controls };
}

/**
 * つなぐ端（終わり）のために、間引いた点の最後を跡の最後の有限の点にする。`kept`を書き換える。
 * 残した点が2つ以上なら最後の点を置き換え（直前の点と同じ座標なら最後の点を除く）、1つなら距離が0でないとき足す。
 * @param {Array<{x: number, y: number}>} kept - 間引いた点（書き換える）
 * @param {Array<{x: number, y: number}>} trace - 跡の点
 * @returns {void}
 */
function anchorLastPoint(kept, trace) {
    let lastPoint = null;
    for (let i = trace.length - 1; i >= 0; i--) {
        const point = trace[i];
        if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) {
            lastPoint = point;
            break;
        }
    }
    if (!lastPoint || kept.length === 0) {
        return;
    }
    const last = kept[kept.length - 1];
    if (last.x === lastPoint.x && last.y === lastPoint.y) {
        return;
    }
    if (kept.length === 1) {
        kept.push({ x: lastPoint.x, y: lastPoint.y });
        return;
    }
    const previous = kept[kept.length - 2];
    if (previous.x === lastPoint.x && previous.y === lastPoint.y) {
        kept.pop();
        return;
    }
    kept[kept.length - 1] = { x: lastPoint.x, y: lastPoint.y };
}

/**
 * 2つのベクトルのなす角（度。0〜180）。角の見分け（`findCorners`）・閉じ目の角の見分け・つなぐ端の候補の判定で共有する（`CORNER_ANGLE_DEGREES`との比べ方は呼び手が`>=`で角）。
 * @param {number} v1x - 1つ目のx成分
 * @param {number} v1y - 1つ目のy成分
 * @param {number} v2x - 2つ目のx成分
 * @param {number} v2y - 2つ目のy成分
 * @returns {number} なす角（度）
 */
function angleBetweenDegrees(v1x, v1y, v2x, v2y) {
    const cross = v1x * v2y - v1y * v2x;
    const dot = v1x * v2x + v1y * v2y;
    return Math.atan2(Math.abs(cross), dot) * 180 / Math.PI;
}

/**
 * つなぐ端の区切りの接線を選ぶ。相手の向きの候補`tangent`が使え、自分の接線とのなす角が`CORNER_ANGLE_DEGREES`未満なら`tangent`の単位ベクトル、そうでなければ自分の接線。
 * @param {{x: number, y: number}} own - 跡から求めた自分の接線（単位ベクトル）
 * @param {{x: number, y: number}|null|undefined} tangent - 相手の線から跡へ進む向きの候補（長さは問わない）
 * @returns {{x: number, y: number}} 使う接線
 */
function pickJoinTangent(own, tangent) {
    if (!tangent || !Number.isFinite(tangent.x) || !Number.isFinite(tangent.y)) {
        return own;
    }
    const unit = normalize(tangent.x, tangent.y);
    if (!unit) {
        return own;
    }
    return angleBetweenDegrees(unit.x, unit.y, own.x, own.y) < CORNER_ANGLE_DEGREES ? unit : own;
}

/**
 * 閉じた跡を当てはめる（閉じた跡の手順1〜5）。
 * @param {Array<{x: number, y: number}>} points - 間引いた点
 * @param {number} tolerance - 許容誤差
 * @param {number} cornerSpan - 角の見分けの範囲
 * @returns {FittedCurve|null} 閉じた結果。点が足りないとき`null`
 */
function fitClosedTrace(points, tolerance, cornerSpan) {
    if (points.length < 3) {
        return null;
    }
    const loop = points.map((point) => ({ x: point.x, y: point.y }));
    const first = loop[0];
    const lastKept = loop[loop.length - 1];
    if (lastKept.x === first.x && lastKept.y === first.y) {
        loop.pop();
    }
    if (loop.length < 3) {
        return null;
    }
    loop.push({ x: first.x, y: first.y });
    const n = loop.length - 1;
    const arc = buildArcLengths(loop);
    const closureTangent = resolveClosureTangent(loop, arc, cornerSpan);
    const corners = findCorners(loop, arc, cornerSpan);
    /** @type {Array<number>} */
    const splits = [];
    for (;;) {
        const beziers = fitClosedPieces(loop, arc, { corners, splits, closureTangent }, tolerance, cornerSpan);
        if (beziers.length >= 3) {
            const resultPoints = [];
            const controls = [];
            for (const bezier of beziers) {
                resultPoints.push({ x: bezier.p0.x, y: bezier.p0.y });
                controls.push({
                    control1: { x: bezier.p1.x, y: bezier.p1.y },
                    control2: { x: bezier.p2.x, y: bezier.p2.y }
                });
            }
            return { points: resultPoints, controls };
        }
        const added = pickAddedBreak(arc, n, corners, splits);
        if (added < 0) {
            return null;
        }
        splits.push(added);
    }
}

/**
 * 閉じ目（`L[0]`）がなめらかなときの接線`c`（閉じ目の前の点 − 後の点の向き）を求める。角のとき、また向きが決まらないときは`null`。
 * 角の見分けは`L[N]`から前へ・`L[0]`から後ろへ弧の長さ`cornerSpan`以上の点の弦の向きのなす角（どちらかが届かなければなめらか）。
 * @param {Array<{x: number, y: number}>} loop - 輪（`loop[N]`は`loop[0]`と同じ座標）
 * @param {Array<number>} arc - 弧の長さ
 * @param {number} cornerSpan - 範囲の弧の長さ
 * @returns {{x: number, y: number}|null} なめらかな閉じ目の接線。角なら`null`
 */
function resolveClosureTangent(loop, arc, cornerSpan) {
    const n = loop.length - 1;
    const back = findBackward(arc, n, 0, cornerSpan);
    const forward = findForward(arc, 0, n, cornerSpan);
    if (back >= 0 && forward >= 0) {
        const angle = angleBetweenDegrees(
            loop[n].x - loop[back].x, loop[n].y - loop[back].y,
            loop[forward].x - loop[0].x, loop[forward].y - loop[0].y
        );
        if (angle >= CORNER_ANGLE_DEGREES) {
            return null;
        }
    }
    const before = back >= 0 ? back : n - 1;
    const after = forward >= 0 ? forward : 1;
    return normalize(loop[before].x - loop[after].x, loop[before].y - loop[after].y);
}

/**
 * 閉じた跡の区切りを、角・足した区切りで分けて当てはめ、結果を輪の順に並べる。
 * @param {Array<{x: number, y: number}>} loop - 輪
 * @param {Array<number>} arc - 弧の長さ
 * @param {{corners: Array<number>, splits: Array<number>, closureTangent: {x: number, y: number}|null}} plan - 角の番号・足した区切りの番号・なめらかな閉じ目の接線（角なら`null`）
 * @param {number} tolerance - 許容誤差
 * @param {number} cornerSpan - 範囲の弧の長さ
 * @returns {Array<CubicBezier>} 3次ベジェの並び
 */
function fitClosedPieces(loop, arc, plan, tolerance, cornerSpan) {
    const n = loop.length - 1;
    const breaks = [0, ...[...plan.corners, ...plan.splits].sort((x, y) => x - y), n];
    const splitSet = new Set(plan.splits);
    const beziers = [];
    for (let k = 0; k < breaks.length - 1; k++) {
        const a = breaks[k];
        const b = breaks[k + 1];
        let tHat1;
        if (a === 0 && plan.closureTangent) {
            tHat1 = { x: -plan.closureTangent.x, y: -plan.closureTangent.y };
        } else if (splitSet.has(a)) {
            const shared = estimateSplitTangent(loop, arc, breaks[k - 1], b, a, cornerSpan, { x: 1, y: 0 });
            tHat1 = { x: -shared.x, y: -shared.y };
        } else {
            tHat1 = estimateEndTangent(loop, arc, a, b, cornerSpan, true);
        }
        let tHat2;
        if (b === n && plan.closureTangent) {
            tHat2 = { x: plan.closureTangent.x, y: plan.closureTangent.y };
        } else if (splitSet.has(b)) {
            tHat2 = estimateSplitTangent(loop, arc, a, breaks[k + 2], b, cornerSpan, { x: 1, y: 0 });
        } else {
            tHat2 = estimateEndTangent(loop, arc, a, b, cornerSpan, false);
        }
        fitRange(loop, arc, { a, b, tHat1, tHat2 }, tolerance, cornerSpan, beziers);
    }
    return beziers;
}

/**
 * 区間が3つ未満のとき足す区切りの番号を選ぶ。足した数が0なら弧の長さの1/3、1なら2/3にいちばん近い点（両端・既にある区切りを除く。同じ近さなら先の点）。
 * @param {Array<number>} arc - 弧の長さ
 * @param {number} n - 輪の最後の番号（閉じ目の写し）
 * @param {Array<number>} corners - 角の番号
 * @param {Array<number>} splits - 既に足した区切りの番号
 * @returns {number} 足す点の番号。選べなければ-1
 */
function pickAddedBreak(arc, n, corners, splits) {
    const used = new Set([0, n, ...corners, ...splits]);
    const target = arc[n] * (splits.length === 0 ? 1 / 3 : 2 / 3);
    let best = -1;
    let bestDistance = Infinity;
    for (let i = 1; i < n; i++) {
        if (used.has(i)) {
            continue;
        }
        const distance = Math.abs(arc[i] - target);
        if (distance < bestDistance) {
            bestDistance = distance;
            best = i;
        }
    }
    return best;
}

/**
 * 間引く。有限でない点・同じ位置の点を捨て、最後に残した点からの距離が`minDistance`以上の点だけを残す（先頭は残す）。
 * @param {Array<{x: number, y: number}>} trace - 跡の点
 * @param {number} minDistance - 間引きの距離（0以上）
 * @returns {Array<{x: number, y: number}>} 残した点（新しいオブジェクト）
 */
function thinTrace(trace, minDistance) {
    const kept = [];
    for (const point of trace) {
        if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
            continue;
        }
        if (kept.length === 0) {
            kept.push({ x: point.x, y: point.y });
            continue;
        }
        const last = kept[kept.length - 1];
        const distance = Math.hypot(point.x - last.x, point.y - last.y);
        if (distance > 0 && distance >= minDistance) {
            kept.push({ x: point.x, y: point.y });
        }
    }
    return kept;
}

/**
 * 点ごとの、先頭からの弧の長さ（折れ線の長さ）を求める。
 * @param {Array<{x: number, y: number}>} points - 点の列
 * @returns {Array<number>} 弧の長さ（先頭は0）
 */
function buildArcLengths(points) {
    const arc = [0];
    for (let i = 1; i < points.length; i++) {
        arc.push(arc[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
    }
    return arc;
}

/**
 * 点`i`から跡を前へたどり、弧の長さが`span`以上離れた最初の点の番号を探す。
 * @param {Array<number>} arc - 弧の長さ
 * @param {number} i - 起点の番号
 * @param {number} lo - 探す下限の番号
 * @param {number} span - 弧の長さ
 * @returns {number} 見つかった番号。届かなければ-1
 */
function findBackward(arc, i, lo, span) {
    for (let j = i - 1; j >= lo; j--) {
        if (arc[i] - arc[j] >= span) {
            return j;
        }
    }
    return -1;
}

/**
 * 点`i`から跡を後ろへたどり、弧の長さが`span`以上離れた最初の点の番号を探す。
 * @param {Array<number>} arc - 弧の長さ
 * @param {number} i - 起点の番号
 * @param {number} hi - 探す上限の番号
 * @param {number} span - 弧の長さ
 * @returns {number} 見つかった番号。届かなければ-1
 */
function findForward(arc, i, hi, span) {
    for (let j = i + 1; j <= hi; j++) {
        if (arc[j] - arc[i] >= span) {
            return j;
        }
    }
    return -1;
}

/**
 * 角の点の番号を求める（手順2）。
 * @param {Array<{x: number, y: number}>} points - 間引いた点
 * @param {Array<number>} arc - 弧の長さ
 * @param {number} cornerSpan - 角の見分けの範囲
 * @returns {Array<number>} 角の点の番号（昇順。両端は含まない）
 */
function findCorners(points, arc, cornerSpan) {
    const last = points.length - 1;
    const corners = [];
    let groupBest = -1;
    let groupBestAngle = -1;
    for (let i = 1; i < last; i++) {
        const back = findBackward(arc, i, 0, cornerSpan);
        const forward = findForward(arc, i, last, cornerSpan);
        let angle = -1;
        if (back >= 0 && forward >= 0) {
            angle = angleBetweenDegrees(
                points[i].x - points[back].x, points[i].y - points[back].y,
                points[forward].x - points[i].x, points[forward].y - points[i].y
            );
        }
        if (angle >= CORNER_ANGLE_DEGREES) {
            if (angle > groupBestAngle) {
                groupBestAngle = angle;
                groupBest = i;
            }
        } else if (groupBest >= 0) {
            corners.push(groupBest);
            groupBest = -1;
            groupBestAngle = -1;
        }
    }
    if (groupBest >= 0) {
        corners.push(groupBest);
    }
    return corners;
}

/**
 * ベクトルを単位ベクトルにする。長さがほぼ0なら`null`。
 * @param {number} x - x成分
 * @param {number} y - y成分
 * @returns {{x: number, y: number}|null} 単位ベクトル
 */
function normalize(x, y) {
    const length = Math.hypot(x, y);
    if (!(length > TINY)) {
        return null;
    }
    return { x: x / length, y: y / length };
}

/**
 * 区切りの端の接線（曲線の内側へ向く単位ベクトル）を求める。
 * 始めなら`p[a]`から、後ろへ弧の長さ`cornerSpan`以上の点（区切りの中で届かなければ`p[b]`）への向き。終わりなら`p[b]`から前へ同じく探した点への向き。
 * 長さ0なら隣の点への向き、それも0なら弦の向き、それも0なら(1, 0)。
 * @param {Array<{x: number, y: number}>} points - 間引いた点
 * @param {Array<number>} arc - 弧の長さ
 * @param {number} a - 区切りの始めの番号
 * @param {number} b - 区切りの終わりの番号
 * @param {number} cornerSpan - 範囲の弧の長さ
 * @param {boolean} atStart - 始めの接線なら真、終わりなら偽
 * @returns {{x: number, y: number}} 接線
 */
function estimateEndTangent(points, arc, a, b, cornerSpan, atStart) {
    const from = atStart ? a : b;
    let target = atStart ? findForward(arc, a, b, cornerSpan) : findBackward(arc, b, a, cornerSpan);
    if (target < 0) {
        target = atStart ? b : a;
    }
    const neighbor = atStart ? a + 1 : b - 1;
    const chordTarget = atStart ? b : a;
    const candidates = [target, neighbor, chordTarget];
    for (const index of candidates) {
        const direction = normalize(points[index].x - points[from].x, points[index].y - points[from].y);
        if (direction) {
            return direction;
        }
    }
    return { x: 1, y: 0 };
}

/**
 * 区切りを当てはめる（手順3）。作業の列（スタック）で分けながら、結果を跡の順に`out`へ足す。
 * @param {Array<{x: number, y: number}>} points - 間引いた点
 * @param {Array<number>} arc - 弧の長さ
 * @param {FitTask} firstTask - 最初の区切り
 * @param {number} tolerance - 許容誤差
 * @param {number} cornerSpan - 分けた所の接線を求める範囲
 * @param {Array<CubicBezier>} out - 結果を足す配列
 * @returns {void}
 */
function fitRange(points, arc, firstTask, tolerance, cornerSpan, out) {
    const stack = [firstTask];
    while (stack.length > 0) {
        const task = stack.pop();
        const { a, b, tHat1, tHat2 } = task;
        if (b - a === 1) {
            out.push(buildHeuristicBezier(points[a], points[b], tHat1, tHat2));
            continue;
        }
        const u = chordLengthParameters(arc, a, b);
        let bezier = generateBezier(points, a, b, u, tHat1, tHat2);
        let { maxError, splitIndex } = measureError(points, a, b, u, bezier);
        if (maxError <= tolerance) {
            out.push(bezier);
            continue;
        }
        let accepted = false;
        if (maxError <= tolerance * REPARAMETERIZE_ERROR_FACTOR) {
            let currentU = u;
            for (let iteration = 0; iteration < REPARAMETERIZE_ITERATIONS; iteration++) {
                currentU = reparameterize(points, a, b, currentU, bezier);
                bezier = generateBezier(points, a, b, currentU, tHat1, tHat2);
                ({ maxError, splitIndex } = measureError(points, a, b, currentU, bezier));
                if (maxError <= tolerance) {
                    accepted = true;
                    break;
                }
            }
        }
        if (accepted) {
            out.push(bezier);
            continue;
        }
        const center = estimateSplitTangent(points, arc, a, b, splitIndex, cornerSpan, tHat2);
        stack.push({ a: splitIndex, b, tHat1: { x: -center.x, y: -center.y }, tHat2 });
        stack.push({ a, b: splitIndex, tHat1, tHat2: center });
    }
}

/**
 * 分けた所の接線を求める。`s`から前へ弧の長さ`cornerSpan`以上の点と、後へ同じく探した点の差の向き（前の点 − 後の点）。
 * 長さ0なら`p[s-1] − p[s+1]`の向き、それも0なら`fallback`。
 * @param {Array<{x: number, y: number}>} points - 間引いた点
 * @param {Array<number>} arc - 弧の長さ
 * @param {number} a - 区切りの始めの番号
 * @param {number} b - 区切りの終わりの番号
 * @param {number} s - 分ける点の番号（`a`と`b`の間）
 * @param {number} cornerSpan - 範囲の弧の長さ
 * @param {{x: number, y: number}} fallback - どちらも求まらないときの接線
 * @returns {{x: number, y: number}} 前の区切りの終わりの接線（前へ向く単位ベクトル）
 */
function estimateSplitTangent(points, arc, a, b, s, cornerSpan, fallback) {
    let before = findBackward(arc, s, a, cornerSpan);
    if (before < 0) {
        before = a;
    }
    let after = findForward(arc, s, b, cornerSpan);
    if (after < 0) {
        after = b;
    }
    const wide = normalize(points[before].x - points[after].x, points[before].y - points[after].y);
    if (wide) {
        return wide;
    }
    const narrow = normalize(points[s - 1].x - points[s + 1].x, points[s - 1].y - points[s + 1].y);
    return narrow || fallback;
}

/**
 * 点が2つの区切りの目安（Wu/Barsky）。両端から接線の向きへ弦の長さ/3のヒゲを出す。
 * @param {{x: number, y: number}} start - 始点
 * @param {{x: number, y: number}} end - 終点
 * @param {{x: number, y: number}} tHat1 - 始めの接線
 * @param {{x: number, y: number}} tHat2 - 終わりの接線
 * @returns {CubicBezier} 3次ベジェ
 */
function buildHeuristicBezier(start, end, tHat1, tHat2) {
    const distance = Math.hypot(end.x - start.x, end.y - start.y) / 3;
    return {
        p0: { x: start.x, y: start.y },
        p1: { x: start.x + tHat1.x * distance, y: start.y + tHat1.y * distance },
        p2: { x: end.x + tHat2.x * distance, y: end.y + tHat2.y * distance },
        p3: { x: end.x, y: end.y }
    };
}

/**
 * 弦の長さ（弧の長さ）で媒介変数を割り当てる。始めが0、終わりが1。
 * @param {Array<number>} arc - 弧の長さ
 * @param {number} a - 区切りの始めの番号
 * @param {number} b - 区切りの終わりの番号
 * @returns {Array<number>} 媒介変数（長さ`b - a + 1`。添字0が点`a`）
 */
function chordLengthParameters(arc, a, b) {
    const total = arc[b] - arc[a];
    const u = [];
    for (let i = a; i <= b; i++) {
        u.push(total > 0 ? (arc[i] - arc[a]) / total : (i - a) / (b - a));
    }
    u[0] = 0;
    u[u.length - 1] = 1;
    return u;
}

/**
 * 3次ベジェの`u`での位置。
 * @param {CubicBezier} bezier - 3次ベジェ
 * @param {number} u - 媒介変数
 * @returns {{x: number, y: number}} 位置
 */
function evaluateBezier(bezier, u) {
    const v = 1 - u;
    const b0 = v * v * v;
    const b1 = 3 * v * v * u;
    const b2 = 3 * v * u * u;
    const b3 = u * u * u;
    return {
        x: b0 * bezier.p0.x + b1 * bezier.p1.x + b2 * bezier.p2.x + b3 * bezier.p3.x,
        y: b0 * bezier.p0.y + b1 * bezier.p1.y + b2 * bezier.p2.y + b3 * bezier.p3.y
    };
}

/**
 * 3次ベジェの`u`での1階微分。
 * @param {CubicBezier} bezier - 3次ベジェ
 * @param {number} u - 媒介変数
 * @returns {{x: number, y: number}} 1階微分
 */
function evaluateFirstDerivative(bezier, u) {
    const v = 1 - u;
    const c0 = 3 * v * v;
    const c1 = 6 * v * u;
    const c2 = 3 * u * u;
    return {
        x: c0 * (bezier.p1.x - bezier.p0.x) + c1 * (bezier.p2.x - bezier.p1.x) + c2 * (bezier.p3.x - bezier.p2.x),
        y: c0 * (bezier.p1.y - bezier.p0.y) + c1 * (bezier.p2.y - bezier.p1.y) + c2 * (bezier.p3.y - bezier.p2.y)
    };
}

/**
 * 3次ベジェの`u`での2階微分。
 * @param {CubicBezier} bezier - 3次ベジェ
 * @param {number} u - 媒介変数
 * @returns {{x: number, y: number}} 2階微分
 */
function evaluateSecondDerivative(bezier, u) {
    const v = 1 - u;
    const d0x = bezier.p2.x - 2 * bezier.p1.x + bezier.p0.x;
    const d0y = bezier.p2.y - 2 * bezier.p1.y + bezier.p0.y;
    const d1x = bezier.p3.x - 2 * bezier.p2.x + bezier.p1.x;
    const d1y = bezier.p3.y - 2 * bezier.p2.y + bezier.p1.y;
    return { x: 6 * (v * d0x + u * d1x), y: 6 * (v * d0y + u * d1y) };
}

/**
 * 区切りに3次ベジェを当てはめる。両端の接線の上のヒゲの長さを最小二乗で求める。
 * 行列式がほぼ0、またはヒゲの長さが`弦の長さ × ALPHA_EPSILON_RATIO`以下なら、目安の弦の長さ/3にする（弦の長さがほぼ0なら区切りの弧の長さ/3）。
 * @param {Array<{x: number, y: number}>} points - 間引いた点
 * @param {number} a - 区切りの始めの番号
 * @param {number} b - 区切りの終わりの番号
 * @param {Array<number>} u - 媒介変数（添字0が点`a`）
 * @param {{x: number, y: number}} tHat1 - 始めの接線
 * @param {{x: number, y: number}} tHat2 - 終わりの接線
 * @returns {CubicBezier} 3次ベジェ
 */
function generateBezier(points, a, b, u, tHat1, tHat2) {
    const start = points[a];
    const end = points[b];
    let c00 = 0;
    let c01 = 0;
    let c11 = 0;
    let x0 = 0;
    let x1 = 0;
    let arcLength = 0;
    for (let i = a; i <= b; i++) {
        const t = u[i - a];
        const v = 1 - t;
        const b0 = v * v * v;
        const b1 = 3 * v * v * t;
        const b2 = 3 * v * t * t;
        const b3 = t * t * t;
        const a1x = tHat1.x * b1;
        const a1y = tHat1.y * b1;
        const a2x = tHat2.x * b2;
        const a2y = tHat2.y * b2;
        c00 += a1x * a1x + a1y * a1y;
        c01 += a1x * a2x + a1y * a2y;
        c11 += a2x * a2x + a2y * a2y;
        const tmpX = points[i].x - (start.x * (b0 + b1) + end.x * (b2 + b3));
        const tmpY = points[i].y - (start.y * (b0 + b1) + end.y * (b2 + b3));
        x0 += a1x * tmpX + a1y * tmpY;
        x1 += a2x * tmpX + a2y * tmpY;
        if (i > a) {
            arcLength += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
        }
    }
    const chord = Math.hypot(end.x - start.x, end.y - start.y);
    const fallbackAlpha = (chord > TINY ? chord : arcLength) / 3;
    let alphaL = fallbackAlpha;
    let alphaR = fallbackAlpha;
    const det = c00 * c11 - c01 * c01;
    if (Math.abs(det) > TINY * Math.max(c00 * c11, TINY)) {
        const solvedL = (x0 * c11 - x1 * c01) / det;
        const solvedR = (c00 * x1 - c01 * x0) / det;
        const epsilon = chord * ALPHA_EPSILON_RATIO;
        if (Number.isFinite(solvedL) && Number.isFinite(solvedR) && solvedL > epsilon && solvedR > epsilon) {
            alphaL = solvedL;
            alphaR = solvedR;
        }
    }
    return {
        p0: { x: start.x, y: start.y },
        p1: { x: start.x + tHat1.x * alphaL, y: start.y + tHat1.y * alphaL },
        p2: { x: end.x + tHat2.x * alphaR, y: end.y + tHat2.y * alphaR },
        p3: { x: end.x, y: end.y }
    };
}

/**
 * 各点と曲線（媒介変数での位置）の距離の最大と、その点の番号を求める。番号は区切りの内側の点（`a`と`b`を除く）から選ぶ。
 * @param {Array<{x: number, y: number}>} points - 間引いた点
 * @param {number} a - 区切りの始めの番号
 * @param {number} b - 区切りの終わりの番号
 * @param {Array<number>} u - 媒介変数（添字0が点`a`）
 * @param {CubicBezier} bezier - 3次ベジェ
 * @returns {{maxError: number, splitIndex: number}} 距離の最大（`maxError`）と、その点の番号（`splitIndex`。同じなら先の点）
 */
function measureError(points, a, b, u, bezier) {
    let maxError = 0;
    let splitIndex = Math.floor((a + b) / 2);
    let best = -1;
    for (let i = a + 1; i < b; i++) {
        const position = evaluateBezier(bezier, u[i - a]);
        const distance = Math.hypot(position.x - points[i].x, position.y - points[i].y);
        if (distance > best) {
            best = distance;
            splitIndex = i;
        }
    }
    if (best > maxError) {
        maxError = best;
    }
    return { maxError, splitIndex };
}

/**
 * ニュートン法で媒介変数を1回当て直す。両端は動かさない。分母が0・結果が有限でないときはその点の値を変えない。結果は0〜1に収める。
 * @param {Array<{x: number, y: number}>} points - 間引いた点
 * @param {number} a - 区切りの始めの番号
 * @param {number} b - 区切りの終わりの番号
 * @param {Array<number>} u - 今の媒介変数（添字0が点`a`）
 * @param {CubicBezier} bezier - 今の3次ベジェ
 * @returns {Array<number>} 当て直した媒介変数（新しい配列）
 */
function reparameterize(points, a, b, u, bezier) {
    const next = u.slice();
    for (let i = a + 1; i < b; i++) {
        const t = u[i - a];
        const position = evaluateBezier(bezier, t);
        const d1 = evaluateFirstDerivative(bezier, t);
        const d2 = evaluateSecondDerivative(bezier, t);
        const diffX = position.x - points[i].x;
        const diffY = position.y - points[i].y;
        const numerator = diffX * d1.x + diffY * d1.y;
        const denominator = d1.x * d1.x + d1.y * d1.y + diffX * d2.x + diffY * d2.y;
        if (denominator === 0) {
            continue;
        }
        const moved = t - numerator / denominator;
        if (Number.isFinite(moved)) {
            next[i - a] = Math.min(1, Math.max(0, moved));
        }
    }
    return next;
}
