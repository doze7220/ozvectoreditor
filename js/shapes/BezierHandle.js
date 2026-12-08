/**
 * 責務: パスのヒゲ（点の両側の曲がり方を持つ区間の引っ張る点）を読み、点の種類（なめらか・角）を判定する共通の関数を持つ。
 * 点の種類の判定はこのファイルの isSmoothAnchor だけで行う（ほかのファイルは判定を写さず、これを呼ぶ）。
 * 何もimportしない（17-01cで Path.js がこのファイルをimportするため、Path.js をimportして循環を作らない）。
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
