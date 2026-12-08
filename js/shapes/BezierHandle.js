/**
 * 責務: パスのヒゲ（点の両側の曲がり方を持つ区間の引っ張る点）を読み・引いた結果の区間の並びを求め、点の種類（なめらか・角）を判定する共通の関数を持つ。
 * 点の種類の判定はこのファイルの isSmoothAnchor だけで行う（ほかのファイルは判定を写さず、これを呼ぶ）。
 * ヒゲの名前（'bezier-in-<i>'・'bezier-out-<i>'）の作り方・読み方はこのファイルだけが持つ。何もimportしない（Path.js がこのファイルをimportするため、循環を作らない）。
 */

/**
 * ヒゲの持ち方（このファイルの読み方）:
 * - 点`i`の入る側のヒゲ＝前の区間（`segments[i-1]`）の`control2`、出る側のヒゲ＝後の区間（`segments[i]`）の`control1`。
 * - 閉じたパスは区間が点の数と同じだけあり、点0の入る側は最後の区間、最後の点の出る側は最初の区間（折り返し）。
 * - 開いたパスの点0には入る側が無く、最後の点には出る側が無い。
 * - 直線の区間の側にはヒゲが無い。ヒゲがある区間かどうかは、区間の種類の語ではなく`control1`・`control2`を持つかで読む
 *   （区間の種類の語の定義は Path.js が持ち、ここではimportしないため）。
 */

/**
 * 点の種類の判定で「一直線」とみなす許容の角度（度）。入る側と出る側のヒゲのなす角と180°の差がこの値以下ならなめらか。
 * 理由: 外のAIが手で書いた値・小数第2位までに丸めた値（座標の誤差0.005）でも、ヒゲの長さが約1.2以上なら一直線とみなせる。
 * 0.5°以下の折れは画面で見分けられない。移行で求めたヒゲ・de Casteljauで分けたヒゲは計算の誤差（1e-12程度）しか持たない。
 * @type {number}
 */
const SMOOTH_ANGLE_TOLERANCE_DEGREES = 0.5;

/**
 * 長さ0とみなすヒゲの長さ（ワールド座標）。これ以下のヒゲは無いものとして扱う（その点は角）。
 * 理由: 引っ張る点が点と同じ位置のヒゲ（点の削除で直線の側にできるヒゲ）を、`setVertex`の足し引きの誤差があっても長さ0とみなすため。
 * @type {number}
 */
const ZERO_HANDLE_LENGTH = 1e-9;

/**
 * ヒゲの名前の形（このファイルだけが持つ。`core/`は名前を解釈せず、受け取った名前をそのまま図形へ返す）:
 * - `'bezier-in-<i>'`＝点`i`の入る側のヒゲ（前の区間の`control2`）、`'bezier-out-<i>'`＝点`i`の出る側のヒゲ（後の区間の`control1`）。
 * - 頂点のハンドルの名前（`'vertex-<i>'`）とは別。
 * @type {RegExp}
 */
const HANDLE_NAME_PATTERN = /^bezier-(in|out)-(0|[1-9][0-9]*)$/;

/**
 * ヒゲの名前を作る。
 * @param {'in'|'out'} side - 入る側か出る側か
 * @param {number} index - 点の番号
 * @returns {string} ヒゲの名前
 */
function makeHandleName(side, index) {
    return `bezier-${side}-${index}`;
}

/**
 * ヒゲの名前を読む。
 * @param {*} name - ヒゲの名前
 * @returns {{side: 'in'|'out', index: number}|null} 読めたら側と点の番号、不正なら`null`
 */
function parseHandleName(name) {
    if (typeof name !== 'string') {
        return null;
    }
    const match = HANDLE_NAME_PATTERN.exec(name);
    if (!match) {
        return null;
    }
    return { side: match[1], index: Number(match[2]) };
}

/**
 * 区間がヒゲ（`control1`・`control2`）を持つかを返す。
 * @param {{control1?: {x: number, y: number}, control2?: {x: number, y: number}}|null|undefined} segment - 区間の値
 * @returns {boolean} 持つなら真
 */
function hasHandles(segment) {
    return Boolean(segment && segment.control1 && segment.control2);
}

/**
 * 点`index`の入る側・出る側のヒゲの先の座標を読む。無い側は`null`。引数は書き換えない。
 * @param {{points: Array<{x: number, y: number}>, closed?: boolean, segments?: Array<object>}} data - パスの`toJSON()`の形
 * @param {number} index - 点の番号
 * @returns {{incoming: {x: number, y: number}|null, outgoing: {x: number, y: number}|null}} 入る側・出る側のヒゲの先（無ければ`null`）
 */
function readHandleTips(data, index) {
    const segments = data.segments;
    const count = data.points.length;
    const closed = Boolean(data.closed);
    let incomingSegment = null;
    let outgoingSegment = null;
    if (closed) {
        incomingSegment = segments[(index - 1 + count) % count];
        outgoingSegment = segments[index % count];
    } else {
        incomingSegment = index - 1 >= 0 ? segments[index - 1] : null;
        outgoingSegment = index < count - 1 ? segments[index] : null;
    }
    return {
        incoming: hasHandles(incomingSegment) ? incomingSegment.control2 : null,
        outgoing: hasHandles(outgoingSegment) ? outgoingSegment.control1 : null
    };
}

/**
 * 点`index`がなめらか（入る側と出る側のヒゲが長さを持ち、ほぼ反対向きの一直線）かを返す。引数は書き換えない。
 * 両側にヒゲがあり、2本とも長さが`ZERO_HANDLE_LENGTH`より長く、なす角と180°の差が`SMOOTH_ANGLE_TOLERANCE_DEGREES`以下なら真。
 * それ以外（片側だけ・直線の区間・長さ0・一直線でない・開いた線の端・`segments`が無い・番号が範囲外）は偽（角）。
 * @param {{points: Array<{x: number, y: number}>, closed?: boolean, segments?: Array<object>}} data - パスの`toJSON()`の形
 * @param {number} index - 点の番号
 * @returns {boolean} なめらかなら真、角なら偽
 */
export function isSmoothAnchor(data, index) {
    if (!data || !Array.isArray(data.points) || !Array.isArray(data.segments)) {
        return false;
    }
    if (!Number.isInteger(index) || index < 0 || index >= data.points.length) {
        return false;
    }
    const tips = readHandleTips(data, index);
    if (!tips.incoming || !tips.outgoing) {
        return false;
    }
    const anchor = data.points[index];
    const inX = tips.incoming.x - anchor.x;
    const inY = tips.incoming.y - anchor.y;
    const outX = tips.outgoing.x - anchor.x;
    const outY = tips.outgoing.y - anchor.y;
    if (Math.hypot(inX, inY) <= ZERO_HANDLE_LENGTH || Math.hypot(outX, outY) <= ZERO_HANDLE_LENGTH) {
        return false;
    }
    const angle = Math.abs(Math.atan2(inX * outY - inY * outX, inX * outX + inY * outY));
    const deviationDegrees = Math.abs(Math.PI - angle) * 180 / Math.PI;
    return deviationDegrees <= SMOOTH_ANGLE_TOLERANCE_DEGREES;
}

/**
 * 点`index`の入る側（前の区間）・出る側（後の区間）の区間の番号を返す。無い側は`null`（開いたパスの端。番号は`readHandleTips`と同じ読み方）。
 * @param {{points: Array<object>, closed?: boolean}} data - パスの`toJSON()`の形
 * @param {number} index - 点の番号
 * @returns {{incoming: number|null, outgoing: number|null}} 入る側・出る側の区間の番号
 */
function segmentIndexesOfAnchor(data, index) {
    const count = data.points.length;
    if (data.closed) {
        return { incoming: (index - 1 + count) % count, outgoing: index % count };
    }
    return {
        incoming: index - 1 >= 0 ? index - 1 : null,
        outgoing: index < count - 1 ? index : null
    };
}

/**
 * 出すヒゲの一覧を返す。引数は書き換えず、結果は新しい配列・新しい点。
 * **出すヒゲの範囲**: `vertexIndexes`の点それぞれについて、その点につながる`'bezier'`の区間（前の区間・後の区間）の2つの引っ張る点
 * （選んだ点の側のヒゲと、隣の点のこちら側のヒゲ）。同じ区間のヒゲを2回挙げない。引っ張る点が付け根の点から`ZERO_HANDLE_LENGTH`以下のヒゲは出さない。
 * 並びは点の番号（小さい順）・区間（前→後）・区間の中（`control1`→`control2`）の順。範囲外・重複の番号は無視する。
 * @param {{points: Array<{x: number, y: number}>, closed?: boolean, segments?: Array<object>}} data - パスの`toJSON()`の形
 * @param {number[]} vertexIndexes - 選んだ点の番号
 * @returns {Array<{name: string, anchor: {x: number, y: number}, tip: {x: number, y: number}}>} ヒゲの一覧（付け根の点・先の位置つき）
 */
export function listBezierHandles(data, vertexIndexes) {
    const result = [];
    if (!data || !Array.isArray(data.points) || !Array.isArray(data.segments) || !Array.isArray(vertexIndexes)) {
        return result;
    }
    const count = data.points.length;
    const indexes = [...new Set(vertexIndexes)]
        .filter((index) => Number.isInteger(index) && index >= 0 && index < count)
        .sort((a, b) => a - b);
    const seenNames = new Set();
    const pushHandle = (name, anchor, tip) => {
        if (seenNames.has(name) || Math.hypot(tip.x - anchor.x, tip.y - anchor.y) <= ZERO_HANDLE_LENGTH) {
            return;
        }
        seenNames.add(name);
        result.push({ name, anchor: { x: anchor.x, y: anchor.y }, tip: { x: tip.x, y: tip.y } });
    };
    for (const index of indexes) {
        const around = segmentIndexesOfAnchor(data, index);
        for (const segmentIndex of [around.incoming, around.outgoing]) {
            if (segmentIndex === null || !hasHandles(data.segments[segmentIndex])) {
                continue;
            }
            const segment = data.segments[segmentIndex];
            const startIndex = segmentIndex;
            const endIndex = (segmentIndex + 1) % count;
            pushHandle(makeHandleName('out', startIndex), data.points[startIndex], segment.control1);
            pushHandle(makeHandleName('in', endIndex), data.points[endIndex], segment.control2);
        }
    }
    return result;
}

/**
 * ヒゲ`name`の先を`point`にした新しい区間の並びを返す。引数は書き換えず、結果は引数と何も共有しない。
 * 名前が不正・点の番号が範囲外・その側に区間が無い・その区間が`'bezier'`でない（ヒゲを持たない）ときは`null`。
 * - `breakSmooth`が偽で、その点が`isSmoothAnchor(data, i)`（引数`data`＝引く前の図形で判定）で真なら、反対側のヒゲを
 *   「点から`point`への向きの逆向き・反対側の元の長さ」の位置へ回す（反対側の長さは変えない）。
 *   引いたヒゲの長さが`ZERO_HANDLE_LENGTH`以下になったときは向きが決まらないので反対側を動かさない。
 * - `breakSmooth`が真、または角の点なら、引いた側だけを動かす（`breakSmooth`で引くと結果は一般に一直線でなくなり、角になる）。
 * @param {{points: Array<{x: number, y: number}>, closed?: boolean, segments: Array<object>}} data - パスの`toJSON()`の形（引く前）
 * @param {string} name - ヒゲの名前（`'bezier-in-<i>'`・`'bezier-out-<i>'`）
 * @param {{x: number, y: number}} point - 引いたヒゲの先の新しい位置
 * @param {boolean} breakSmooth - 真なら引いた側だけを動かす
 * @returns {Array<object>|null} 新しい区間の並び（`toJSON()`の`segments`の形）か`null`
 */
export function moveBezierHandle(data, name, point, breakSmooth) {
    const parsed = parseHandleName(name);
    if (!parsed || !data || !Array.isArray(data.points) || !Array.isArray(data.segments)) {
        return null;
    }
    const { side, index } = parsed;
    if (index >= data.points.length) {
        return null;
    }
    const around = segmentIndexesOfAnchor(data, index);
    const draggedSegmentIndex = side === 'in' ? around.incoming : around.outgoing;
    if (draggedSegmentIndex === null || !hasHandles(data.segments[draggedSegmentIndex])) {
        return null;
    }
    const segments = data.segments.map((segment) => {
        if (!hasHandles(segment)) {
            return { kind: segment.kind };
        }
        return {
            kind: segment.kind,
            control1: { x: segment.control1.x, y: segment.control1.y },
            control2: { x: segment.control2.x, y: segment.control2.y }
        };
    });
    const draggedKey = side === 'in' ? 'control2' : 'control1';
    const oppositeSegmentIndex = side === 'in' ? around.outgoing : around.incoming;
    const oppositeKey = side === 'in' ? 'control1' : 'control2';
    const anchor = data.points[index];
    if (!breakSmooth && isSmoothAnchor(data, index)) {
        const oppositeOriginal = data.segments[oppositeSegmentIndex][oppositeKey];
        const oppositeLength = Math.hypot(oppositeOriginal.x - anchor.x, oppositeOriginal.y - anchor.y);
        const dragX = point.x - anchor.x;
        const dragY = point.y - anchor.y;
        const dragLength = Math.hypot(dragX, dragY);
        if (dragLength > ZERO_HANDLE_LENGTH) {
            segments[oppositeSegmentIndex][oppositeKey] = {
                x: anchor.x - dragX / dragLength * oppositeLength,
                y: anchor.y - dragY / dragLength * oppositeLength
            };
        }
    }
    segments[draggedSegmentIndex][draggedKey] = { x: point.x, y: point.y };
    return segments;
}
