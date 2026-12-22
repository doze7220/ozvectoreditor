/**
 * 責務: 端点への吸い付きの規則（吸い付く対象の端点・候補の選び方・吸い付く距離・描く図形種別と端点のハンドルの判定、
 * 線を引いている途中の吸い付き＝描き始めの端点を除く端点と作成途中の線の始点（フリーハンドは跡の始点）、吸い付く先の点の走査と距離の測り方＝吸い付くだけの規則`VertexSnapRules`と共有）を、状態を持たない関数と定数として提供する。
 * 表示倍率（`ViewTransform`）・モデル・履歴・DOM・操作モード・図形idの形式を知らない（許容距離はワールドの長さで引数に受け取り、図形idは不透明な値として写す）。
 */
import { isFreehandTool, canCloseFreehandTrace } from '../../common/shapes/FreehandRules.js';
import { isDrawnLineTool, isJoinableLine, canCloseByMergingEnds, canCloseDrawnLine, lineEndpointOf, endpointVertexIndexOf } from '../../common/shapes/PathJoinRules.js';

/**
 * 端点へ吸い付く距離（画面上のpx）。唯一の定義箇所。
 * `PathJoinRules.JOIN_TOLERANCE_SCREEN_PX`（端点が重なっているとみなす距離）とは別の定数で、どちらを変えても他方は変わらない。
 * `CanvasInputRules.js`の`HIT_TOLERANCE_SCREEN_PX`（当たり判定の許容誤差）・`CanvasManager`の表示の大きさの定数（吸い付きの表示`SNAP_INDICATOR_SIZE`・頂点のハンドル`VERTEX_HANDLE_SIZE`）ともそれぞれ別の定義で、どれを変えても他は変わらない。
 * ワールド座標への換算は呼び出し側（`EndpointSnapper`）が行い、`findSnapTarget`へ`tolerance`として渡す。
 * @type {number}
 */
export const SNAP_TOLERANCE_SCREEN_PX = 8;

/**
 * 吸い付いた端点。`PathJoinRules`のtypedef`EndpointRef`（`{ shapeId, end }`）を満たす。
 * @typedef {Object} SnapTarget
 * @property {*} shapeId 吸い付いた端点を持つ図形のid（不透明な値として読み写す）
 * @property {'start'|'end'} end 'start'＝始点（結合できる線として読んだ頂点の並びの先頭。弧は左端）／'end'＝終点（末尾。弧は右端）
 * @property {number} x 端点のワールド座標x
 * @property {number} y 端点のワールド座標y
 */

/**
 * 始点への吸い付き（作成途中の線の自分の始点へ吸い付くこと）の結果の種類の値。唯一の定義箇所。
 * @type {string}
 */
export const DRAWN_START_SNAP_KIND = 'drawnStart';

/**
 * 始点へ吸い付いた結果。`shapeId`・`end`を持たないため`PathJoinRules`のtypedef`EndpointRef`を満たさない。
 * `planDrawnLineJoin`・`planEndpointDragJoin`へ渡してはならない（呼び出し側が`isDrawnStartSnap`で先に区別する）。
 * `SnapTarget`とは`kind`の有無で区別する（`SnapTarget`には`kind`を足さない）。
 * @typedef {Object} DrawnStartSnap
 * @property {'drawnStart'} kind 結果の種類（`DRAWN_START_SNAP_KIND`）
 * @property {number} x 始点のワールド座標x
 * @property {number} y 始点のワールド座標y
 */

/**
 * 描く図形種別が吸い付く種別か。「ペン・曲線のツール・フリーハンドで描くときだけ吸い付く」の規則の唯一の定義箇所。
 * `'pen'`・`'curve'`は続けて引く線のツールの種類（`PathJoinRules.isDrawnLineTool`が判定する）、`'freehand'`は`FreehandRules.isFreehandTool`が判定する。弧・矩形・円・読み込み専用の`'line'`は偽。
 * @param {*} shapeType 描く図形種別
 * @returns {boolean} `'pen'`・`'curve'`・`'freehand'`のときだけ真
 */
export function isSnapDrawShapeType(shapeType) {
    return isDrawnLineTool(shapeType) || isFreehandTool(shapeType);
}

/**
 * ハンドルが結合できる線の端点のハンドルか。
 * 端点の頂点の番号は`endpointVertexIndexOf`に任せる（直線・パスは0が始点・`points.length - 1`が終点）。
 * 途中の頂点・番号の得られないハンドル名・結合できない線（矩形・円・閉じたパス）はnull。結合できる線は直線・開いたパス（曲線のパスを含む）・
 * 弧（結合できる線だが、頂点のハンドルを持たないためハンドル名の番号が得られず端点として解決しない＝null）。図形を書き換えない。
 * 「頂点の番号`i`＝図形データの`points[i]`」に依る（`getVertexIndexForHandle`の番号を、`endpointVertexIndexOf`が図形データの`points`の添字で返す始点・終点の番号と比べる）。
 * 結合できる線の種類を足すとき、`Line`・`Path`の頂点の番号の約束を変えるときは見直すこと。
 * @param {Object} shape 図形（`type`・`toJSON()`・`getVertexIndexForHandle`を持つ）
 * @param {*} handleName ハンドル名
 * @returns {'start'|'end'|null} 端点のハンドルなら'start'/'end'、それ以外はnull
 */
export function resolveEndpointHandle(shape, handleName) {
    if (!isJoinableLine(shape)) return null;
    const index = shape.getVertexIndexForHandle(handleName);
    if (index === null) return null;
    const data = shape.toJSON();
    if (index === endpointVertexIndexOf(data, 'start')) return 'start';
    if (index === endpointVertexIndexOf(data, 'end')) return 'end';
    return null;
}

/**
 * 吸い付く端点を1つ選ぶ。
 * 対象は`shapes`のうち結合できる線（直線・開いたパス（曲線のパスを含む）・弧）の始点・終点だけ（弧の中心・頂上・制御点は対象にならない。弧の始点・終点は左端・右端）。距離は`Math.hypot`が`tolerance`以下（ちょうどを含む）。
 * 図形を`shapes`の末尾（前面）から先頭へ、各図形は始点→終点の順に調べ、距離が厳密に小さいときだけ更新する
 * （いちばん近い端点／同距離なら前面の図形／同じ図形の始点と終点が同距離なら始点）。
 * `dragged`を渡したとき、`dragged.shapeId`の図形では`dragged.end`の端点を対象にせず、もう一方の端点は
 * `canCloseByMergingEnds`が真（頂点4つ以上の開いたパス）のときだけ対象にする。他の図形は通常どおり。
 * 引数を書き換えない。
 * @param {Array<Object>} shapes 図形の配列（`model.getEditableShapes()`の並び（変えられる図形だけ）。奥が先）
 * @param {{x: number, y: number}} point 照会する点（ワールド座標）
 * @param {number} tolerance ワールド座標の許容距離（長さ。表示倍率の換算は呼び出し側）
 * @param {{shapeId: *, end: 'start'|'end'}|null} [dragged=null] ドラッグしている端点（ハンドルのドラッグのときだけ渡す）
 * @returns {SnapTarget|null} 吸い付く端点。無ければnull
 */
export function findSnapTarget(shapes, point, tolerance, dragged = null) {
    return findNearestEndpoint(shapes, point, tolerance, (shape, end) => {
        if (dragged === null || shape.id !== dragged.shapeId) return false;
        return end === dragged.end || !canCloseByMergingEnds(shape);
    }).target;
}

/**
 * 吸い付きの距離の測り方（2点間の距離）の唯一の箇所。使う側はこのファイルの走査と`VertexSnapRules`。
 * 差の符号によらず同じ値になる。引数を書き換えない。
 * @param {{x: number, y: number}} a 点（ワールド座標）
 * @param {{x: number, y: number}} b 点（ワールド座標）
 * @returns {number} 2点間の距離
 */
export function snapDistance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * 吸い付く先の点の走査の唯一の箇所。使う側はこのファイルの`findNearestEndpoint`と`VertexSnapRules`。
 * 図形を`shapes`の末尾（前面）から先頭へ、各図形は`pointsOf(shape)`が返す配列の並びの順に調べ、
 * `snapDistance(候補, point)`が`tolerance`以下（ちょうどを含む）で、かつそれまでの最小より厳密に小さいときだけ更新する
 * （いちばん近い点／同距離なら前面の図形／同じ図形の中で同距離なら並びの前の方）。引数を書き換えない。
 * @param {Array<Object>} shapes 図形の配列（奥が先）
 * @param {{x: number, y: number}} point 照会する点（ワールド座標）
 * @param {number} tolerance ワールド座標の許容距離
 * @param {function(Object): Array<{x: number, y: number}>} pointsOf 図形から吸い付く先の候補（`{ x, y, ...}`）の配列を返す関数
 * @returns {{shape: Object|null, candidate: Object|null, distance: number}} 選んだ図形・候補（`pointsOf`が返したオブジェクトそのもの）・距離。無ければ`shape`・`candidate`はnullで`distance`は`Infinity`
 */
export function findNearestSnapPoint(shapes, point, tolerance, pointsOf) {
    let bestShape = null;
    let bestCandidate = null;
    let bestDist = Infinity;
    for (let i = shapes.length - 1; i >= 0; i--) {
        const shape = shapes[i];
        for (const candidate of pointsOf(shape)) {
            const d = snapDistance(candidate, point);
            if (d <= tolerance && d < bestDist) {
                bestShape = shape;
                bestCandidate = candidate;
                bestDist = d;
            }
        }
    }
    return { shape: bestShape, candidate: bestCandidate, distance: bestDist };
}

/**
 * 結合できる線の端点のうち、`point`にいちばん近い端点を選ぶ。`findSnapTarget`と`findDrawnLineSnapTarget`が共有する（候補の選び方の唯一の箇所）。
 * 走査は`findNearestSnapPoint`に任せる。各図形は結合できる線のときだけ`toJSON()`を1回読み、始点→終点の順に`isExcluded`が偽の端点を候補にする
 * （結合できる線でなければ候補なし）。端点は`lineEndpointOf`で読む。引数を書き換えない。
 * @param {Array<Object>} shapes 図形の配列（奥が先）
 * @param {{x: number, y: number}} point 照会する点（ワールド座標）
 * @param {number} tolerance ワールド座標の許容距離
 * @param {function(Object, 'start'|'end'): boolean} isExcluded 図形と端点を受け取り、対象から除くなら真を返す関数
 * @returns {{target: SnapTarget|null, distance: number}} 選んだ端点とその距離。無ければ`target`はnullで`distance`は`Infinity`
 */
function findNearestEndpoint(shapes, point, tolerance, isExcluded) {
    const found = findNearestSnapPoint(shapes, point, tolerance, (shape) => {
        if (!isJoinableLine(shape)) return [];
        const data = shape.toJSON();
        const candidates = [];
        for (const end of ['start', 'end']) {
            if (isExcluded(shape, end)) continue;
            const p = lineEndpointOf(data, end);
            candidates.push({ end, x: p.x, y: p.y });
        }
        return candidates;
    });
    if (found.shape === null) return { target: null, distance: Infinity };
    const { end, x, y } = found.candidate;
    return { target: { shapeId: found.shape.id, end, x, y }, distance: found.distance };
}

/**
 * 結果が始点への吸い付き（`DrawnStartSnap`）か。照会の結果と反映の取り違えを防ぐ判定の唯一の箇所。
 * @param {*} snap 吸い付きの結果（`SnapTarget`・`DrawnStartSnap`・null・undefined）
 * @returns {boolean} `null`・`undefined`でなく`snap.kind === DRAWN_START_SNAP_KIND`なら真
 */
export function isDrawnStartSnap(snap) {
    return snap !== null && snap !== undefined && snap.kind === DRAWN_START_SNAP_KIND;
}

/**
 * 線を引いている途中の吸い付く先を1つ選ぶ。
 * 1. 端点：作成途中の線は続けて引く線の形で常に結合できる線（`isJoinableLine(drawn)`が真）のため、ペン・曲線のツールのどちらでも既存の端点を候補にする
 *    （偽なら端点を走査せず結果なし・距離`Infinity`とする分岐はコードに残る）。
 *    `findSnapTarget`と同じ対象・走査順・選び方。ただし`startSnap`が`null`でなければ、その図形のその端点だけを対象にしない
 *    （同じ図形のもう一方の端点は頂点の数によらず対象。`canCloseByMergingEnds`は使わない）。
 * 2. 始点：`startSnap`が`null`で`canCloseDrawnLine(drawn)`（打った点が3つ以上）のときだけ、`drawn`の始点（`toJSON().points[0]`）を候補にする。
 *    距離が`tolerance`以下で、かつ1.の結果が無いか1.の距離より厳密に小さいときだけ選ぶ（同距離なら端点が残る）。
 * 結果の`DrawnStartSnap`は`PathJoinRules`の計画へ渡してはならない（`isDrawnStartSnap`で先に区別する）。引数を書き換えない。
 * @param {Array<Object>} shapes 図形の配列（`model.getEditableShapes()`の並び（変えられる図形だけ）。奥が先。作成途中の図形は含まない）
 * @param {Object} drawn 作成途中の線
 * @param {{x: number, y: number}} point 照会する点（ワールド座標）
 * @param {number} tolerance ワールド座標の許容距離（長さ）
 * @param {{shapeId: *, end: 'start'|'end'}|null} startSnap 描き始めに吸い付いた端点。無ければnull
 * @returns {SnapTarget|DrawnStartSnap|null} 端点なら`SnapTarget`、始点なら`DrawnStartSnap`、無ければnull
 */
export function findDrawnLineSnapTarget(shapes, drawn, point, tolerance, startSnap) {
    const nearest = isJoinableLine(drawn)
        ? findNearestEndpoint(shapes, point, tolerance, (shape, end) =>
            startSnap !== null && shape.id === startSnap.shapeId && end === startSnap.end
        )
        : { target: null, distance: Infinity };
    if (startSnap === null && canCloseDrawnLine(drawn)) {
        const start = drawn.toJSON().points[0];
        const snap = pickDrawnStartOrEndpoint(start, point, tolerance, nearest);
        if (snap !== null) return snap;
    }
    return nearest.target;
}

/**
 * 始点を候補にするときの始点と端点の比べ方の唯一の箇所（`findDrawnLineSnapTarget`と`findFreehandSnapTarget`が共有する）。
 * 始点までの距離が`tolerance`以下で、かつ端点の結果が無いか端点より厳密に近いときだけ始点を選ぶ（同距離なら端点が残る）。
 * @param {{x: number, y: number}} start 始点（ワールド座標）
 * @param {{x: number, y: number}} point 照会する点
 * @param {number} tolerance ワールド座標の許容距離
 * @param {{target: SnapTarget|null, distance: number}} nearest 端点の結果（`findNearestEndpoint`）
 * @returns {DrawnStartSnap|null} 始点を選ぶときは`DrawnStartSnap`、そうでなければnull
 */
function pickDrawnStartOrEndpoint(start, point, tolerance, nearest) {
    const d = snapDistance(start, point);
    if (d <= tolerance && (nearest.target === null || d < nearest.distance)) {
        return { kind: DRAWN_START_SNAP_KIND, x: start.x, y: start.y };
    }
    return null;
}

/**
 * フリーハンドで線を引いている途中の吸い付く先を1つ選ぶ（作成途中の線を持たないため、跡`trace`で照会する）。
 * 1. 端点：`findDrawnLineSnapTarget`と同じ対象・走査順・選び方（`startSnap`の図形のその端点だけ対象にしない。同じ図形のもう一方の端点は対象）。
 * 2. 始点：`startSnap`が`null`で、`FreehandRules.canCloseFreehandTrace(trace, tolerance)`（一度でも始点から`tolerance`より遠くへ出た）のときだけ、
 *    `trace[0]`を候補にする。端点との比べ方は`findDrawnLineSnapTarget`と同じ（同距離なら端点）。
 * 吸い付くだけ（ほかの図形の頂点）は混ぜない。結果の`DrawnStartSnap`は`PathJoinRules`の計画へ渡してはならない（`isDrawnStartSnap`で先に区別する）。引数を書き換えない。
 * @param {Array<Object>} shapes 図形の配列（`model.getEditableShapes()`の並び。奥が先）
 * @param {Array<{x: number, y: number}>} trace 跡の点（ワールド座標）
 * @param {{x: number, y: number}} point 照会する点（ワールド座標）
 * @param {number} tolerance ワールド座標の許容距離（長さ）
 * @param {{shapeId: *, end: 'start'|'end'}|null} startSnap 描き始めに吸い付いた端点。無ければnull
 * @returns {SnapTarget|DrawnStartSnap|null} 端点なら`SnapTarget`、始点なら`DrawnStartSnap`、無ければnull
 */
export function findFreehandSnapTarget(shapes, trace, point, tolerance, startSnap) {
    const nearest = findNearestEndpoint(shapes, point, tolerance, (shape, end) =>
        startSnap !== null && shape.id === startSnap.shapeId && end === startSnap.end
    );
    if (startSnap === null && canCloseFreehandTrace(trace, tolerance)) {
        const snap = pickDrawnStartOrEndpoint(trace[0], point, tolerance, nearest);
        if (snap !== null) return snap;
    }
    return nearest.target;
}
