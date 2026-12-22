/**
 * 責務: 線を含む外枠に足す点（とがった角の先・四角の端の角）を、描画要素の形から求める状態を持たない関数を提供する。使うのは`SpriteSerializer`の外枠の計算（`#computeBounds`）だけ。
 * DOMに依存しない。
 */

/**
 * 外枠の計算以外からは呼ばない（外枠の求め方は`SpriteSerializer`の`#computeBounds`だけ。ここで別の外枠を作らない）。
 *
 * Canvasの規則に合わせて点を数える: 端は閉じていないサブパスの両端だけに付き、角は区間と区間のつなぎ目（閉じたサブパスは最後→最初のつなぎ目も）に付く。
 * とがった角（`'miter'`）の先までの長さ÷太さの半分が`miterLimit`（10。`MITER_LIMIT`）を超えると面取りになり、先は出ない。
 * この数え方は`shapes/StrokeCapJoin.js`の`resolveStrokeCapJoinUse`（端・角が効く図形かの判定。端＝閉じていない線、角＝`polyline`・`bezierPath`のつなぎ目）と同じ規則で、
 * 一致は`test/common/io/SpriteSerializer.strokeTips.test.js`の「効く判定と外枠の一致」で確かめる（`io/`は`shapes/`をimportできないため、判定そのものは持たず、描画要素の形から点ごとに数える幾何の計算にする）。
 *
 * 長さ0の区間（始点・終点が同じで向きが決まらない区間）はサブパスから除き、残った区間で求める。残りが0なら点を出さない（長さ0の線の四角の端は、外枠の太さの半分ずつ広げる範囲に収まるとして足さない）。
 * 向きは、ベクトルの長さがちょうど0のときだけ「決まらない」とする。形の項目が足りない要素・輪郭（書き出したJSの`draw`の`canTrace`が偽になるもの）は点を出さず、例外も投げない。
 * 外側の線のへこんだ角のとがった先は`clip`で切れて見えないが、保守的な値としてここでも出す。丸い端・丸い角・面取り・切り落としは点を出さない（太さの半分の広げ方に収まる）。
 */

/**
 * とがった角の先の長さの上限（先までの長さ÷太さの半分。超えると面取りになる）。
 * 書き出したJSの`draw`の`ctx.miterLimit = 10`（`CodeExporter`の`DRAW_SOURCE`）とエディタの`ctx`の既定値（10。エディタは設定しない）に合わせる。
 * @type {number}
 */
const MITER_LIMIT = 10;

/**
 * 点（座標）。
 * @typedef {Object} TipPoint
 * @property {number} x
 * @property {number} y
 */

/**
 * 区間（長さ0でない1本の直線・曲線・弧）。向きは単位ベクトル。
 * @typedef {Object} TipSegment
 * @property {number} x0 - 始点のx
 * @property {number} y0 - 始点のy
 * @property {number} x1 - 終点のx
 * @property {number} y1 - 終点のy
 * @property {TipPoint} d0 - 始点での向き（単位ベクトル）
 * @property {TipPoint} d1 - 終点での向き（単位ベクトル）
 */

/**
 * サブパス（Canvasの`moveTo`から次の`moveTo`までの線）。
 * @typedef {Object} TipSubpath
 * @property {boolean} closed - 閉じているか（閉じていれば最後の区間の終点と最初の区間の始点がつながる）
 * @property {Array<TipSegment>} segments - 長さ0でない区間（描く順）
 */

/**
 * ベクトルを単位ベクトルにする。長さがちょうど0・有限でないときは決まらない。
 * @param {number} vx - x成分
 * @param {number} vy - y成分
 * @returns {TipPoint|null} 単位ベクトル（決まらなければnull）
 */
function unitOf(vx, vy) {
    const length = Math.hypot(vx, vy);
    if (!Number.isFinite(length) || length === 0) {
        return null;
    }
    return { x: vx / length, y: vy / length };
}

/**
 * 直線の区間を作る。
 * @param {TipPoint} a - 始点
 * @param {TipPoint} b - 終点
 * @returns {TipSegment|null} 区間（始点と終点が同じならnull）
 */
function lineSegmentOf(a, b) {
    const d = unitOf(b.x - a.x, b.y - a.y);
    return d === null ? null : { x0: a.x, y0: a.y, x1: b.x, y1: b.y, d0: d, d1: d };
}

/**
 * 向きの候補を前から見て、最初に決まるものを返す。
 * @param {Array<TipPoint|null>} candidates - 向きの候補（決まらないものはnull）
 * @returns {TipPoint|null} 最初に決まった向き（無ければnull）
 */
function firstDirection(candidates) {
    for (const candidate of candidates) {
        if (candidate !== null) {
            return candidate;
        }
    }
    return null;
}

/**
 * 2つの点の差の単位ベクトル（`to − from`）。
 * @param {TipPoint} from - 始まりの点
 * @param {TipPoint} to - 終わりの点
 * @returns {TipPoint|null} 単位ベクトル（決まらなければnull）
 */
function directionOf(from, to) {
    return unitOf(to.x - from.x, to.y - from.y);
}

/**
 * 3次ベジェの区間を作る。向きは始点で`control1 − 始点`→`control2 − 始点`→`終点 − 始点`の最初の決まるもの、終点で`終点 − control2`→`終点 − control1`→`終点 − 始点`の最初の決まるもの。
 * @param {TipPoint} a - 始点
 * @param {TipPoint} c1 - 制御点1
 * @param {TipPoint} c2 - 制御点2
 * @param {TipPoint} b - 終点
 * @returns {TipSegment|null} 区間（向きが決まらなければnull）
 */
function cubicSegmentOf(a, c1, c2, b) {
    const d0 = firstDirection([directionOf(a, c1), directionOf(a, c2), directionOf(a, b)]);
    const d1 = firstDirection([directionOf(c2, b), directionOf(c1, b), directionOf(a, b)]);
    return d0 === null || d1 === null ? null : { x0: a.x, y0: a.y, x1: b.x, y1: b.y, d0, d1 };
}

/**
 * 2次ベジェの区間を作る。向きは始点で`制御点 − 始点`→`終点 − 始点`、終点で`終点 − 制御点`→`終点 − 始点`の最初の決まるもの。
 * @param {TipPoint} a - 始点
 * @param {TipPoint} c - 制御点
 * @param {TipPoint} b - 終点
 * @returns {TipSegment|null} 区間（向きが決まらなければnull）
 */
function quadraticSegmentOf(a, c, b) {
    const d0 = firstDirection([directionOf(a, c), directionOf(a, b)]);
    const d1 = firstDirection([directionOf(c, b), directionOf(a, b)]);
    return d0 === null || d1 === null ? null : { x0: a.x, y0: a.y, x1: b.x, y1: b.y, d0, d1 };
}

/**
 * 楕円の弧の区間を作る（`ctx.ellipse`の媒介変数の式。終わりの角が始まりの角より小さければ1周足す。向きは`R(rotation)·(−rx sin t, ry cos t)`）。
 * @param {Object} element - `kind`が`ellipse`の描画要素
 * @returns {{segment: (TipSegment|null), start: TipPoint, end: TipPoint}} 弧の区間（向きが決まらなければnull）と、弧の始点・終点
 */
function arcSegmentOf(element) {
    const { x, y, radiusX, radiusY, startAngle } = element;
    let endAngle = element.endAngle;
    if (endAngle < startAngle) {
        endAngle += 2 * Math.PI;
    }
    const rotation = Number.isFinite(element.rotation) ? element.rotation : 0;
    const cosR = Math.cos(rotation);
    const sinR = Math.sin(rotation);
    const pointAt = (t) => {
        const ex = radiusX * Math.cos(t);
        const ey = radiusY * Math.sin(t);
        return { x: x + ex * cosR - ey * sinR, y: y + ex * sinR + ey * cosR };
    };
    const directionAt = (t) => {
        const dx = -radiusX * Math.sin(t);
        const dy = radiusY * Math.cos(t);
        return unitOf(dx * cosR - dy * sinR, dx * sinR + dy * cosR);
    };
    const start = pointAt(startAngle);
    const end = pointAt(endAngle);
    const d0 = directionAt(startAngle);
    const d1 = directionAt(endAngle);
    const segment = d0 === null || d1 === null
        ? null
        : { x0: start.x, y0: start.y, x1: end.x, y1: end.y, d0, d1 };
    return { segment, start, end };
}

/**
 * 区間の並び（`null`＝長さ0・向きが決まらない区間）から、`null`を除いたサブパスを作る。
 * @param {Array<TipSegment|null>} candidates - 区間の候補（描く順）
 * @param {boolean} closed - 閉じているか
 * @returns {TipSubpath} サブパス
 */
function subpathOf(candidates, closed) {
    return { closed, segments: candidates.filter((segment) => segment !== null) };
}

/**
 * `canTrace`（書き出したJSの`draw`）と同じ条件で、描画要素の形の項目が足りているかを返す（`compoundPath`以外）。
 * @param {Object} element - 描画要素（`compoundPath`以外）
 * @returns {boolean} 足りていればtrue
 */
function hasTraceableShape(element) {
    if (typeof element !== 'object' || element === null) {
        return false;
    }
    switch (element.kind) {
        case 'polyline':
            return Array.isArray(element.points) && element.points.length >= 2;
        case 'quadratic':
            return Array.isArray(element.points) && element.points.length >= 3;
        case 'bezierPath': {
            const { points, segments } = element;
            if (!Array.isArray(points) || points.length < 2 || !Array.isArray(segments)
                || segments.length !== (element.closed === true ? points.length : points.length - 1)) {
                return false;
            }
            return segments.every((segment) => typeof segment === 'object' && segment !== null
                && (segment.kind === 'line'
                    || (segment.kind === 'cubic'
                        && typeof segment.control1 === 'object' && segment.control1 !== null
                        && typeof segment.control2 === 'object' && segment.control2 !== null)));
        }
        case 'ellipse':
            return typeof element.radiusX === 'number' && element.radiusX >= 0
                && typeof element.radiusY === 'number' && element.radiusY >= 0;
        default:
            return false;
    }
}

/**
 * 描画要素（`compoundPath`以外）1つのサブパスを作る。`polyline`・`bezierPath`・`quadratic`・`ellipse`は1つ。閉じていれば最後の点→最初の点の直線（`closePath`）も区間にする。
 * @param {Object} element - 描画要素（`hasTraceableShape`が真のもの）
 * @returns {TipSubpath} サブパス
 */
function subpathOfElement(element) {
    const closed = element.closed === true;
    switch (element.kind) {
        case 'polyline': {
            const points = element.points;
            const candidates = [];
            for (let i = 0; i + 1 < points.length; i++) {
                candidates.push(lineSegmentOf(points[i], points[i + 1]));
            }
            if (closed) {
                candidates.push(lineSegmentOf(points[points.length - 1], points[0]));
            }
            return subpathOf(candidates, closed);
        }
        case 'bezierPath': {
            const { points, segments } = element;
            const candidates = segments.map((segment, i) => {
                const a = points[i];
                const b = points[(i + 1) % points.length];
                return segment.kind === 'cubic'
                    ? cubicSegmentOf(a, segment.control1, segment.control2, b)
                    : lineSegmentOf(a, b);
            });
            return subpathOf(candidates, closed);
        }
        case 'quadratic': {
            const [a, c, b] = element.points;
            return subpathOf([quadraticSegmentOf(a, c, b)], false);
        }
        default: {
            const arc = arcSegmentOf(element);
            const candidates = [arc.segment];
            if (closed) {
                candidates.push(lineSegmentOf(arc.end, arc.start));
            }
            return subpathOf(candidates, closed);
        }
    }
}

/**
 * 描画要素から、Canvasが描くサブパスの並びを作る（`compoundPath`は輪郭ごとに1つ）。形の項目が足りない要素・輪郭（`compoundPath`では1つでもあれば全体）は空にする。
 * @param {Object} element - 描画要素
 * @returns {Array<TipSubpath>} サブパスの並び
 */
function buildSubpaths(element) {
    if (typeof element !== 'object' || element === null) {
        return [];
    }
    if (element.kind === 'compoundPath') {
        if (!Array.isArray(element.outlines) || element.outlines.length === 0) {
            return [];
        }
        const outlines = element.outlines;
        if (!outlines.every((outline) => outline !== null && typeof outline === 'object'
            && outline.kind !== 'compoundPath' && hasTraceableShape(outline))) {
            return [];
        }
        return outlines.map((outline) => subpathOfElement(outline));
    }
    return hasTraceableShape(element) ? [subpathOfElement(element)] : [];
}

/**
 * つなぎ目のとがった角の先の点を求める。まっすぐ続く・先の長さが`MITER_LIMIT`を超える（面取りになる）ときは出さない。
 * 先は、つなぎ目の点から`d1 − d2`の向き（外側）へ`halfWidth / sinHalf`だけ進んだ点（`sinHalf = sqrt((1 + d1·d2) / 2)`＝内側の角度の半分の正弦）。
 * @param {number} x - つなぎ目のx
 * @param {number} y - つなぎ目のy
 * @param {TipPoint} d1 - 前の区間の終点での向き
 * @param {TipPoint} d2 - 次の区間の始点での向き
 * @param {number} halfWidth - 太さの半分
 * @returns {TipPoint|null} 先の点（出さないときはnull）
 */
function miterTipOf(x, y, d1, d2, halfWidth) {
    const sinHalf = Math.sqrt(Math.max(0, (1 + d1.x * d2.x + d1.y * d2.y) / 2));
    if (1 / sinHalf > MITER_LIMIT) {
        return null;
    }
    const outward = unitOf(d1.x - d2.x, d1.y - d2.y);
    if (outward === null) {
        return null;
    }
    const length = halfWidth / sinHalf;
    return { x: x + outward.x * length, y: y + outward.y * length };
}

/**
 * 四角の端の角の2点を求める（端の点から外向きへ太さの半分進み、法線の両側へ太さの半分ずつ）。
 * @param {number} x - 端の点のx
 * @param {number} y - 端の点のy
 * @param {TipPoint} outward - 外向きの単位ベクトル
 * @param {number} halfWidth - 太さの半分
 * @returns {Array<TipPoint>} 2点
 */
function squareCapCornersOf(x, y, outward, halfWidth) {
    const cx = x + outward.x * halfWidth;
    const cy = y + outward.y * halfWidth;
    const nx = -outward.y * halfWidth;
    const ny = outward.x * halfWidth;
    return [{ x: cx + nx, y: cy + ny }, { x: cx - nx, y: cy - ny }];
}

/**
 * 描画要素の、線を含む外枠に足す点（とがった角の先・四角の端の角）を求める。外枠の計算（`SpriteSerializer`の`#computeBounds`）だけが使う。
 * `strokeJoin`が`'miter'`のとき、つなぎ目（閉じたサブパスは最後→最初も）ごとに先の点を出す。`strokeCap`が`'square'`のとき、閉じていないサブパスの最初の区間の始点と最後の区間の終点で2点ずつ出す。
 * 丸い端・丸い角・面取り・切り落とし、`halfWidth`が0以下のとき、形の項目が足りない要素は点を出さない（例外を投げない）。
 * @param {Object} element - 描画要素（`kind`は`polyline`・`bezierPath`・`quadratic`・`ellipse`・`compoundPath`）
 * @param {number} halfWidth - 線の広がり（太さの半分。外側の線では太さの全部）
 * @param {string} strokeCap - 線の端（`'butt'`・`'round'`・`'square'`）
 * @param {string} strokeJoin - 線の角（`'miter'`・`'round'`・`'bevel'`）
 * @returns {Array<{x: number, y: number}>} 外枠に足す点（新しい配列。有限でない座標は含めない）
 */
export function listStrokeTipPoints(element, halfWidth, strokeCap, strokeJoin) {
    /** @type {Array<TipPoint>} */
    const points = [];
    if (!(halfWidth > 0) || (strokeCap !== 'square' && strokeJoin !== 'miter')) {
        return points;
    }
    for (const subpath of buildSubpaths(element)) {
        const segments = subpath.segments;
        const count = segments.length;
        if (count === 0) {
            continue;
        }
        if (strokeJoin === 'miter') {
            const jointCount = subpath.closed ? count : count - 1;
            for (let i = 0; i < jointCount; i++) {
                const previous = segments[i];
                const next = segments[(i + 1) % count];
                const tip = miterTipOf(previous.x1, previous.y1, previous.d1, next.d0, halfWidth);
                if (tip !== null) {
                    points.push(tip);
                }
            }
        }
        if (strokeCap === 'square' && !subpath.closed) {
            const first = segments[0];
            const last = segments[count - 1];
            points.push(...squareCapCornersOf(first.x0, first.y0, { x: -first.d0.x, y: -first.d0.y }, halfWidth));
            points.push(...squareCapCornersOf(last.x1, last.y1, last.d1, halfWidth));
        }
    }
    return points.filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
}
