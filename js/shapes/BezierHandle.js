/**
 * 責務: パスのヒゲ（点の両側の曲がり方を持つ区間の引っ張る点）を読み・引いた結果と点の切り替え（ヒゲをしまう・引き出す・自動でなめらかにする）の区間の並びを求め、点の種類（なめらか・角）を判定する共通の関数を持つ。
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

/**
 * 区間の並びの写しを作る。ヒゲを持つ区間は`control1`・`control2`を新しい点にし、持たない区間は`kind`だけにする（引数と何も共有しない）。
 * @param {Array<object>} segments - `toJSON()`の`segments`の形
 * @returns {Array<object>} 新しい区間の並び
 */
function cloneSegments(segments) {
    return segments.map((segment) => {
        if (!hasHandles(segment)) {
            return { kind: segment.kind };
        }
        return {
            kind: segment.kind,
            control1: { x: segment.control1.x, y: segment.control1.y },
            control2: { x: segment.control2.x, y: segment.control2.y }
        };
    });
}

/**
 * 点の切り替えの引数の共通の確かめ。パスの形・点の番号が正しければ真。
 * @param {*} data - パスの`toJSON()`の形
 * @param {*} index - 点の番号
 * @param {*} segmentKinds - 区間の種類の語
 * @returns {boolean} 正しければ真
 */
function isValidAnchorConvertInput(data, index, segmentKinds) {
    return Boolean(data)
        && Array.isArray(data.points)
        && Array.isArray(data.segments)
        && Boolean(segmentKinds)
        && Number.isInteger(index)
        && index >= 0
        && index < data.points.length;
}

/**
 * 区間の両端のヒゲがどちらも長さ0（`ZERO_HANDLE_LENGTH`以下）なら、その区間を直線の区間にする（`segments`を書き換える）。
 * @param {Array<object>} segments - 作業中の区間の並び（書き換える）
 * @param {number} segmentIndex - 見る区間の番号
 * @param {{points: Array<{x: number, y: number}>}} data - パスの`toJSON()`の形（点の座標を読む）
 * @param {{line: string, bezier: string}} segmentKinds - 区間の種類の語
 * @returns {void}
 */
function collapseZeroLengthSegment(segments, segmentIndex, data, segmentKinds) {
    const segment = segments[segmentIndex];
    if (!hasHandles(segment)) {
        return;
    }
    const count = data.points.length;
    const start = data.points[segmentIndex];
    const end = data.points[(segmentIndex + 1) % count];
    const startLength = Math.hypot(segment.control1.x - start.x, segment.control1.y - start.y);
    const endLength = Math.hypot(segment.control2.x - end.x, segment.control2.y - end.y);
    if (startLength <= ZERO_HANDLE_LENGTH && endLength <= ZERO_HANDLE_LENGTH) {
        segments[segmentIndex] = { kind: segmentKinds.line };
    }
}

/**
 * 点`index`のヒゲをしまった（長さ0にした）新しい区間の並びを返す。引数は書き換えず、結果は引数と何も共有しない。
 * - 点の入る側の`control2`・出る側の`control1`のうち、長さが`ZERO_HANDLE_LENGTH`より長いものを点の座標にする。
 * - 点につながる区間のうち、両端のヒゲがどちらも`ZERO_HANDLE_LENGTH`以下になったものは`{kind: segmentKinds.line}`（直線の区間）にする。
 *   反対の端にヒゲが残る区間は曲線のまま。
 * - しまうヒゲが1つも無い（ヒゲの無い点・長さ0だけ）なら`null`（何も変わらない）。番号が不正でも`null`。
 * `segmentKinds`を引数で受ける理由: 区間の種類の語の定義は Path.js が持ち、このファイルは Path.js からimportされるため（循環を作らない）。
 * @param {{points: Array<{x: number, y: number}>, closed?: boolean, segments: Array<object>}} data - パスの`toJSON()`の形（しまう前）
 * @param {number} index - 点の番号
 * @param {{line: string, bezier: string}} segmentKinds - 区間の種類の語（`Path.js`の`SEGMENT_KIND_LINE`・`SEGMENT_KIND_BEZIER`）
 * @returns {Array<object>|null} 新しい区間の並び、しまうものが無い・不正なら`null`
 */
export function retractAnchorHandles(data, index, segmentKinds) {
    if (!isValidAnchorConvertInput(data, index, segmentKinds)) {
        return null;
    }
    const anchor = data.points[index];
    const around = segmentIndexesOfAnchor(data, index);
    const segments = cloneSegments(data.segments);
    const touched = [];
    const retractSide = (segmentIndex, key) => {
        if (segmentIndex === null || !hasHandles(segments[segmentIndex])) {
            return;
        }
        const tip = segments[segmentIndex][key];
        if (Math.hypot(tip.x - anchor.x, tip.y - anchor.y) <= ZERO_HANDLE_LENGTH) {
            return;
        }
        segments[segmentIndex][key] = { x: anchor.x, y: anchor.y };
        touched.push(segmentIndex);
    };
    retractSide(around.incoming, 'control2');
    retractSide(around.outgoing, 'control1');
    if (touched.length === 0) {
        return null;
    }
    for (const segmentIndex of new Set(touched)) {
        collapseZeroLengthSegment(segments, segmentIndex, data, segmentKinds);
    }
    return segments;
}

/**
 * 点`index`から一直線のヒゲを引き出した新しい区間の並びを返す。引数は書き換えず、結果は引数と何も共有しない。
 * - 出る側のヒゲの先を`point`（向きは点から`point`へ）、入る側のヒゲの先を`点×2−point`（反対向きで同じ長さ）にする。
 * - 直線の区間だった側は`{kind: segmentKinds.bezier, control1, control2}`にする。反対の端のヒゲは、その端の点の座標（長さ0）にする。
 *   曲線の区間だった側は、この点の側のヒゲだけを置き換える（反対の端のヒゲは変えない）。
 * - 開いたパスの端の点は、ある側だけを変える（始点は出る側だけ、終点は入る側だけ。終点の入る側の先は`点×2−point`）。
 * - 引いた長さ（点から`point`まで）が`ZERO_HANDLE_LENGTH`以下なら、`retractAnchorHandles`と同じ結果にする
 *   （しまうものが無ければ、引数と同じ中身の写し）。
 * - 番号が不正なら`null`。
 * `segmentKinds`を引数で受ける理由は`retractAnchorHandles`と同じ。
 * @param {{points: Array<{x: number, y: number}>, closed?: boolean, segments: Array<object>}} data - パスの`toJSON()`の形（引く前）
 * @param {number} index - 点の番号
 * @param {{x: number, y: number}} point - 出る側のヒゲの先の新しい位置
 * @param {{line: string, bezier: string}} segmentKinds - 区間の種類の語（`Path.js`の`SEGMENT_KIND_LINE`・`SEGMENT_KIND_BEZIER`）
 * @returns {Array<object>|null} 新しい区間の並び、不正なら`null`
 */
export function pullAnchorHandles(data, index, point, segmentKinds) {
    if (!isValidAnchorConvertInput(data, index, segmentKinds) || !point) {
        return null;
    }
    const anchor = data.points[index];
    const pullX = point.x - anchor.x;
    const pullY = point.y - anchor.y;
    if (Math.hypot(pullX, pullY) <= ZERO_HANDLE_LENGTH) {
        return retractAnchorHandles(data, index, segmentKinds) ?? cloneSegments(data.segments);
    }
    const count = data.points.length;
    const around = segmentIndexesOfAnchor(data, index);
    const segments = cloneSegments(data.segments);
    const outTip = { x: point.x, y: point.y };
    const inTip = { x: anchor.x - pullX, y: anchor.y - pullY };
    if (around.outgoing !== null) {
        const end = data.points[(around.outgoing + 1) % count];
        const segment = segments[around.outgoing];
        segments[around.outgoing] = {
            kind: hasHandles(segment) ? segment.kind : segmentKinds.bezier,
            control1: outTip,
            control2: hasHandles(segment) ? segment.control2 : { x: end.x, y: end.y }
        };
    }
    if (around.incoming !== null) {
        const start = data.points[around.incoming];
        const segment = segments[around.incoming];
        segments[around.incoming] = {
            kind: hasHandles(segment) ? segment.kind : segmentKinds.bezier,
            control1: hasHandles(segment) ? segment.control1 : { x: start.x, y: start.y },
            control2: { x: inTip.x, y: inTip.y }
        };
    }
    return segments;
}

/**
 * 点`index`を前後の点を結ぶ向きに平行な一直線のヒゲでなめらかにした新しい区間の並びを返す（自動でなめらかにする）。引数は書き換えず、結果は引数と何も共有しない。
 * - 向きは「前の点→次の点」の単位ベクトル`u`。出る側のヒゲの先は`点＋u×(次の点までの距離/3)`、入る側のヒゲの先は`点−u×(前の点までの距離/3)`。
 * - 区間がヒゲを持たなければ`{kind: segmentKinds.bezier, control1, control2}`にし、反対の端のヒゲはその端の点の座標（長さ0。`pullAnchorHandles`と同じ形）にする。
 *   ヒゲを持つ区間は、この点の側のヒゲだけを置き換える（反対の端は変えない）。距離が`ZERO_HANDLE_LENGTH`以下の側は触らない。
 * - 今のヒゲの有無は見ない（ヒゲのある点にこれを使うかは呼び出し側が決める）。結果の点は`isSmoothAnchor`が真になる（ここでは判定しない）。
 * - 番号・形が不正・開いた線の端（入る側か出る側の区間が無い）・前後の点が同じ位置（向きが決まらない）・両側の距離が`ZERO_HANDLE_LENGTH`以下なら`null`。
 * `segmentKinds`を引数で受ける理由は`retractAnchorHandles`と同じ。
 * @param {{points: Array<{x: number, y: number}>, closed?: boolean, segments: Array<object>}} data - パスの`toJSON()`の形（変える前）
 * @param {number} index - 点の番号
 * @param {{line: string, bezier: string}} segmentKinds - 区間の種類の語（`Path.js`の`SEGMENT_KIND_LINE`・`SEGMENT_KIND_BEZIER`）
 * @returns {Array<object>|null} 新しい区間の並び（`toJSON()`の`segments`の形）、できないなら`null`
 */
export function smoothAnchorHandles(data, index, segmentKinds) {
    if (!isValidAnchorConvertInput(data, index, segmentKinds)) {
        return null;
    }
    const around = segmentIndexesOfAnchor(data, index);
    if (around.incoming === null || around.outgoing === null) {
        return null;
    }
    const count = data.points.length;
    const anchor = data.points[index];
    const prev = data.points[around.incoming];
    const next = data.points[(around.outgoing + 1) % count];
    const spanX = next.x - prev.x;
    const spanY = next.y - prev.y;
    const spanLength = Math.hypot(spanX, spanY);
    if (spanLength <= ZERO_HANDLE_LENGTH) {
        return null;
    }
    const unitX = spanX / spanLength;
    const unitY = spanY / spanLength;
    const outLength = Math.hypot(next.x - anchor.x, next.y - anchor.y) / 3;
    const inLength = Math.hypot(anchor.x - prev.x, anchor.y - prev.y) / 3;
    if (outLength <= ZERO_HANDLE_LENGTH && inLength <= ZERO_HANDLE_LENGTH) {
        return null;
    }
    const segments = cloneSegments(data.segments);
    if (outLength > ZERO_HANDLE_LENGTH) {
        const tip = { x: anchor.x + unitX * outLength, y: anchor.y + unitY * outLength };
        const segment = segments[around.outgoing];
        segments[around.outgoing] = {
            kind: hasHandles(segment) ? segment.kind : segmentKinds.bezier,
            control1: tip,
            control2: hasHandles(segment) ? segment.control2 : { x: next.x, y: next.y }
        };
    }
    if (inLength > ZERO_HANDLE_LENGTH) {
        const tip = { x: anchor.x - unitX * inLength, y: anchor.y - unitY * inLength };
        const segment = segments[around.incoming];
        segments[around.incoming] = {
            kind: hasHandles(segment) ? segment.kind : segmentKinds.bezier,
            control1: hasHandles(segment) ? segment.control1 : { x: prev.x, y: prev.y },
            control2: tip
        };
    }
    return segments;
}
