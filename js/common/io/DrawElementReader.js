/**
 * 責務: スプライトデータの描画要素1つを、図形クラスの`toJSON()`の形（図形データ）へ変換する規則を持つ（描画要素→図形データの知識はここだけ。`compoundPath`は輪郭ごとの図形データの並びへ変換する）と、描画要素の不透明度の読み取り・`group`要素（フォルダの不透明度）・`clip`要素（切り抜きのフォルダ）の読み取り。
 * 状態・DOMを持たず、図形データの規則（点の数・座標の有限性等）の検証は`ShapeFactory.fromJSON`に任せる。
 */
import { resolveStrokeWidth, resolveElementStrokePosition, resolveElementStrokeCap, resolveElementStrokeJoin, readElementFillGradient, resolveElementOpacity } from './SpriteSerializer.js';

/**
 * 角度の比較の許容差（ラジアン）。1周・半周・4分の1回転の整数倍の判定に使う。
 * @type {number}
 */
const ANGLE_TOLERANCE = 1e-9;

/**
 * 1周（2π）。
 * @type {number}
 */
const FULL_TURN = 2 * Math.PI;

/**
 * 4分の1回転ごとの余弦の正確な値（0・90・180・270度）。
 * @type {ReadonlyArray<number>}
 */
const QUARTER_COS = Object.freeze([1, 0, -1, 0]);

/**
 * 4分の1回転ごとの正弦の正確な値（0・90・180・270度）。
 * @type {ReadonlyArray<number>}
 */
const QUARTER_SIN = Object.freeze([0, 1, 0, -1]);

/**
 * プレーンなオブジェクト（`null`・配列でない）か。
 * @param {*} value - 調べる値
 * @returns {boolean} プレーンなオブジェクトなら`true`
 */
function isPlainObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 有限の数値か。
 * @param {*} value - 調べる値
 * @returns {boolean} 有限の数値なら`true`
 */
function isFiniteNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
}

/**
 * 点（`{x, y}`）を新しいオブジェクトへ写す。プレーンなオブジェクトでなければそのまま返す（検証は`ShapeFactory.fromJSON`に任せる）。
 * @param {*} point - 点
 * @returns {*} 新しい点、または元の値
 */
function copyPoint(point) {
    return isPlainObject(point) ? { x: point.x, y: point.y } : point;
}

/**
 * 点の並びを新しい配列へ写す。
 * @param {Array} points - 点の並び
 * @returns {Array} 新しい配列
 */
function copyPoints(points) {
    return points.map(copyPoint);
}

/**
 * 角度の余弦・正弦を返す。角度が4分の1回転の整数倍（許容差`ANGLE_TOLERANCE`以内）ならちょうどの値（0・1・−1）を返す。
 * ちょうどの値を使う理由：回していない円・約束の位置の弧が`Ellipse`の縦横に沿った枝に入り、描いたときと同じ点になるため
 * （`Math.cos`・`Math.sin`の丸め誤差が入ると、縦横に沿った枝の判定から外れる）。
 * @param {number} angle - 角度（ラジアン）
 * @returns {{cos: number, sin: number}} 余弦・正弦
 */
function exactCosSin(angle) {
    const quarters = angle / (Math.PI / 2);
    const nearest = Math.round(quarters);
    if (Math.abs(quarters - nearest) * (Math.PI / 2) <= ANGLE_TOLERANCE) {
        const index = ((nearest % 4) + 4) % 4;
        return { cos: QUARTER_COS[index], sin: QUARTER_SIN[index] };
    }
    return { cos: Math.cos(angle), sin: Math.sin(angle) };
}

/**
 * スタイル（線の色・太さ・線の位置・線の端・線の角・塗りの色）を図形データの項目へ読む（`draw`と同じ読み方）。
 * 線の位置は`resolveElementStrokePosition`で読み、`'inside'`・`'outside'`のときだけ`strokeWidth`の直後に`strokePosition`を足す（中央・未知の値・キーなしは足さない）。
 * `drawsFill`に関わらず写し、開いた要素（直線・曲線・弧・開いたパス）は図形のコンストラクタが`null`（中央）にする。
 * 線の端・角は`resolveElementStrokeCap`・`resolveElementStrokeJoin`で読み、初期値（`'butt'`・`'miter'`）でないときだけ`strokePosition`の後に`strokeCap`・`strokeJoin`を足す
 * （受理しない値・キーなしは足さない）。全図形が値を持つので、`drawsFill`に関わらず写す（効かない形でも値を保つ）。
 * 塗りのグラデーションは、返す`fillColor`が文字列で`readElementFillGradient(element.fillGradient)`が`null`でないときだけ`fillColor`の後に`fillGradient`（写し）を足す（受理しない形・塗らない要素は足さない＝単色）。
 * @param {Object} element - 描画要素
 * @param {boolean} drawsFill - 書き出しの`draw`が塗る種類の要素か（`polyline`・`bezierPath`・`ellipse`は閉じているかを問わず真、`quadratic`は偽。偽なら`fillColor`は`null`）
 * @returns {{strokeColor: (string|null), strokeWidth: number, strokePosition?: ('inside'|'outside'), strokeCap?: ('round'|'square'), strokeJoin?: ('round'|'bevel'), fillColor: (string|null), fillGradient?: Object}} スタイル（`strokePosition`は内側・外側、`strokeCap`・`strokeJoin`は初期値でないとき、`fillGradient`は読めたときだけ）
 */
function readStyle(element, drawsFill) {
    const strokePosition = resolveElementStrokePosition(element.strokePosition);
    const strokeCap = resolveElementStrokeCap(element.strokeCap);
    const strokeJoin = resolveElementStrokeJoin(element.strokeJoin);
    const fillColor = drawsFill && typeof element.fillColor === 'string' ? element.fillColor : null;
    const fillGradient = fillColor !== null ? readElementFillGradient(element.fillGradient) : null;
    return {
        strokeColor: typeof element.strokeColor === 'string' ? element.strokeColor : null,
        strokeWidth: resolveStrokeWidth(element.strokeWidth),
        ...(strokePosition !== 'center' ? { strokePosition } : {}),
        ...(strokeCap !== 'butt' ? { strokeCap } : {}),
        ...(strokeJoin !== 'miter' ? { strokeJoin } : {}),
        fillColor,
        ...(fillGradient !== null ? { fillGradient } : {}),
    };
}

/**
 * `points`が配列であることを確かめる。
 * @param {Object} element - 描画要素
 * @returns {Array} `points`
 * @throws {Error} 配列でないとき
 */
function requirePoints(element) {
    if (!Array.isArray(element.points)) {
        throw new Error(`DrawElementReader: ${element.kind}のpointsが配列ではありません`);
    }
    return element.points;
}

/**
 * `polyline`を図形データへ変換する。閉じていない2点は直線、ほかはすべて直線区間のパス。
 * 四角い閉じたパスも矩形には戻さず、4点・4区間の閉じたパスになる。
 * @param {Object} element - 描画要素
 * @returns {Object} 図形データ
 * @throws {Error} `points`が配列でないとき
 */
function convertPolyline(element) {
    const points = copyPoints(requirePoints(element));
    const closed = element.closed === true;
    if (!closed && points.length === 2) {
        return { type: 'line', points, ...readStyle(element, true) };
    }
    const segmentCount = Math.max(0, closed ? points.length : points.length - 1);
    return {
        type: 'path',
        points,
        closed,
        segments: Array.from({ length: segmentCount }, () => ({ kind: 'line' })),
        ...readStyle(element, true),
    };
}

/**
 * `bezierPath`の区間1つを図形データの区間へ変換する（`cubic`→`bezier`）。
 * @param {*} segment - 描画要素の区間
 * @param {number} index - 区間の位置
 * @returns {Object} 図形データの区間
 * @throws {Error} プレーンなオブジェクトでない・知らない`kind`のとき
 */
function convertSegment(segment, index) {
    if (!isPlainObject(segment)) {
        throw new Error(`DrawElementReader: bezierPathのsegments[${index}]がオブジェクトではありません`);
    }
    if (segment.kind === 'line') {
        return { kind: 'line' };
    }
    if (segment.kind === 'cubic') {
        return { kind: 'bezier', control1: copyPoint(segment.control1), control2: copyPoint(segment.control2) };
    }
    throw new Error(`DrawElementReader: bezierPathのsegments[${index}]のkindが'line'・'cubic'ではありません（${String(segment.kind)}）`);
}

/**
 * `bezierPath`を図形データ（パス）へ変換する。
 * 組み立てた曲線のパスの区間はすべて曲がり方を持つ区間（`bezier`）になり、引っ張る点（ヒゲ）の値をそのまま写す。
 * 点の種類（なめらか・角）は保存せず、ヒゲの向きから決まる（`shapes/BezierHandle.js`）。頂点を動かしてもなめらかにつなぎ直さない。
 * @param {Object} element - 描画要素
 * @returns {Object} 図形データ
 * @throws {Error} `points`・`segments`が配列でない・区間が不正なとき
 */
function convertBezierPath(element) {
    const points = copyPoints(requirePoints(element));
    if (!Array.isArray(element.segments)) {
        throw new Error('DrawElementReader: bezierPathのsegmentsが配列ではありません');
    }
    const closed = element.closed === true;
    return {
        type: 'path',
        points,
        closed,
        segments: element.segments.map(convertSegment),
        ...readStyle(element, true),
    };
}

/**
 * `quadratic`（始点・制御点・終点の2次ベジェ）を図形データ（頂点2つ・曲がり方を持つ区間1つの開いたパス）へ変換する。
 * 2次→3次の式：`control1 = 始点 + (制御点 − 始点)·2/3`・`control2 = 終点 + (制御点 − 終点)·2/3`（差に2を掛けてから3で割る）。同じ曲線の形になる。
 * 点が3点でなければErrorを投げ、その要素は読み飛ばされる。点の値（有限の座標か）の検証は`ShapeFactory.fromJSON`に任せる
 * （有限でない値から求めた引っ張る点も有限でなく、そこで断られる）。
 * @param {Object} element - 描画要素
 * @returns {Object} 図形データ（パス）
 * @throws {Error} `points`が配列でない・3点でない・点がオブジェクトでないとき
 */
function convertQuadratic(element) {
    const points = requirePoints(element);
    if (points.length !== 3) {
        throw new Error(`DrawElementReader: quadraticのpointsが3点ではありません（${points.length}点）`);
    }
    if (!points.every(isPlainObject)) {
        throw new Error('DrawElementReader: quadraticのpointsの要素がオブジェクトではありません');
    }
    const [start, control, end] = copyPoints(points);
    return {
        type: 'path',
        points: [start, end],
        closed: false,
        segments: [{
            kind: 'bezier',
            control1: { x: start.x + ((control.x - start.x) * 2) / 3, y: start.y + ((control.y - start.y) * 2) / 3 },
            control2: { x: end.x + ((control.x - end.x) * 2) / 3, y: end.y + ((control.y - end.y) * 2) / 3 },
        }],
        ...readStyle(element, false),
    };
}

/**
 * `ellipse`を図形データ（円・弧）へ変換する。閉じた1周は円、開いた半周は弧。ほかは断る。
 * `Ellipse`の`points`の約束（`[0]`＝中心・`[1]`＝`u`・`[2]`＝`w`・`[3]`＝開始角の点・`[4]`＝終了角の点。輪郭は`中心 + u·cos t − w·sin t`）に合わせ、
 * 描画要素の輪郭（`rotation`・開始角を含む）と同じ輪郭になる共役な半径`u`・`w`を求め、`points`を`[中心, 中心 + u, 中心 + w, 開始角の点, 中心 + u]`にする。
 * 角度が4分の1回転の整数倍のときは`exactCosSin`のちょうどの値を使う。
 * @param {Object} element - 描画要素
 * @returns {Object} 図形データ
 * @throws {Error} 項目が有限の数値でない・半径が負・円でも弧でもない角度のとき
 */
function convertEllipse(element) {
    const { x, y, radiusX, radiusY, startAngle, endAngle } = element;
    const required = { x, y, radiusX, radiusY, startAngle, endAngle };
    Object.keys(required).forEach((name) => {
        if (!isFiniteNumber(required[name])) {
            throw new Error(`DrawElementReader: ellipseの${name}が有限の数値ではありません`);
        }
    });
    if (radiusX < 0 || radiusY < 0) {
        throw new Error('DrawElementReader: ellipseの半径が負です');
    }
    const rotation = isFiniteNumber(element.rotation) ? element.rotation : 0;
    const closed = element.closed === true;
    let sweep = endAngle - startAngle;
    if (sweep < 0) {
        sweep += FULL_TURN;
    }
    let type;
    let delta;
    if (closed && Math.abs(sweep - FULL_TURN) <= ANGLE_TOLERANCE) {
        type = 'circle';
        delta = 0;
    } else if (!closed && Math.abs(sweep - Math.PI) <= ANGLE_TOLERANCE) {
        type = 'arc';
        delta = startAngle - Math.PI;
    } else {
        throw new Error('DrawElementReader: ellipseの角度が閉じた1周でも開いた半周でもありません');
    }
    const rot = exactCosSin(rotation);
    const del = exactCosSin(delta);
    const rotate = (a, b) => ({ x: a * rot.cos - b * rot.sin, y: a * rot.sin + b * rot.cos });
    const u = rotate(radiusX * del.cos, radiusY * del.sin);
    const w = rotate(radiusX * del.sin, -radiusY * del.cos);
    const plus = (v) => ({ x: x + v.x, y: y + v.y });
    const startPoint = type === 'circle' ? plus(u) : { x: x - u.x, y: y - u.y };
    return {
        type,
        points: [{ x, y }, plus(u), plus(w), startPoint, plus(u)],
        ...readStyle(element, true),
    };
}

/**
 * 描画要素の`kind`→変換関数の対応表。
 * @type {Readonly<Record<string, (element: Object) => Object>>}
 */
const CONVERTER_BY_KIND = Object.freeze({
    polyline: convertPolyline,
    bezierPath: convertBezierPath,
    quadratic: convertQuadratic,
    ellipse: convertEllipse,
});

/**
 * 描画要素から図形データへの変換器（静的メソッドのみ）。
 */
export class DrawElementReader {
    /**
     * 描画要素1つを図形データ（新しいオブジェクト。`id`・名前・表示・ロックのキーは持たない）へ変換する。
     * `source`のキーを持たないスプライトのJSの`elements`から図形を組み立てるときに使う（`FileContentReader`）。
     * 図形データの規則（点の数・座標の有限性・区間の数等）は検証しない（`ShapeFactory.fromJSON`に任せる）。引数を書き換えず、警告を出さない。知らないキー（`id`等）は読まない。
     * 推し量って戻すことはしない：四角い閉じたパスを矩形に戻すこと・曲線の通る点や角・フォルダ・名前を付けること、
     * 半周でない弧や1周でない円を図形として表すこと（後者は断って例外にする）。
     * @param {Object} element - 描画要素（`polyline`・`bezierPath`・`quadratic`・`ellipse`）
     * @returns {Object} 図形データ（`ShapeFactory.fromJSON`が受ける形）
     * @throws {Error} 要素がプレーンなオブジェクトでない・`kind`が未知・変換に要る項目が無い・表に当てはまらない円弧のとき
     */
    static toShapeData(element) {
        if (!isPlainObject(element)) {
            throw new Error('DrawElementReader: 描画要素がオブジェクトではありません');
        }
        const kind = element.kind;
        if (typeof kind !== 'string' || !Object.prototype.hasOwnProperty.call(CONVERTER_BY_KIND, kind)) {
            throw new Error(`DrawElementReader: 描画要素のkindが未知です（${String(kind)}）`);
        }
        return CONVERTER_BY_KIND[kind](element);
    }

    /**
     * 描画要素1つの不透明度（%。0〜100の整数）を読む。キーなし・0〜100の整数でない値・`compoundPath`・オブジェクトでない要素は100。
     * `compoundPath`は不透明度を持たない（書かない）ため、`opacity`があっても無視する。例外を投げず、引数を書き換えない。
     * @param {*} element - 描画要素
     * @returns {number} 不透明度（0〜100の整数）
     */
    static toOpacity(element) {
        if (!isPlainObject(element) || element.kind === 'compoundPath') {
            return 100;
        }
        return resolveElementOpacity(element.opacity);
    }

    /**
     * 描画要素`group`（不透明度が100%未満のフォルダ）を、フォルダの不透明度と中の描画要素の並びに読む。
     * 不透明度は`resolveElementOpacity`で読む（0〜100の整数でなければ100）。中の描画要素の変換は呼び出し側が決める（フォルダの語彙はここでは扱わない）。
     * 引数を書き換えず、警告を出さない。`elements`の配列は写さずそのまま返す（書き換えない）。
     * @param {*} element - 描画要素
     * @returns {{opacity: number, elements: Array}|null} フォルダの不透明度と中の描画要素の並び。`group`でない要素（オブジェクトでない・`kind`が`group`でない）は`null`（対象外）
     * @throws {Error} `elements`が配列でないとき
     */
    static toGroupLayer(element) {
        if (!isPlainObject(element) || element.kind !== 'group') {
            return null;
        }
        if (!Array.isArray(element.elements)) {
            throw new Error('DrawElementReader: groupのelementsが配列ではありません');
        }
        return { opacity: resolveElementOpacity(element.opacity), elements: element.elements };
    }

    /**
     * 描画要素`clip`（切り抜きのフォルダ）を、一番下の描画要素と切り抜かれる描画要素の並びに読む。
     * `outlines`は読まない（形を貸す図形は一番下から戻る）。中の描画要素の変換は呼び出し側が決める（フォルダの語彙はここでは扱わない）。
     * 引数を書き換えず、警告を出さない。`base`・`elements`は写さずそのまま返す（書き換えない）。
     * @param {*} element - 描画要素
     * @returns {{base: Object, elements: Array}|null} 一番下の描画要素と切り抜かれる描画要素の並び。`clip`でない要素（オブジェクトでない・`kind`が`clip`でない）は`null`（対象外）
     * @throws {Error} `base`がプレーンなオブジェクトでない・`elements`が配列でないとき
     */
    static toClipGroup(element) {
        if (!isPlainObject(element) || element.kind !== 'clip') {
            return null;
        }
        if (!isPlainObject(element.base)) {
            throw new Error('DrawElementReader: clipのbaseがオブジェクトではありません');
        }
        if (!Array.isArray(element.elements)) {
            throw new Error('DrawElementReader: clipのelementsが配列ではありません');
        }
        return { base: element.base, elements: element.elements };
    }

    /**
     * 描画要素`compoundPath`を、輪郭ごとの図形データ（`ShapeFactory.fromJSON`が受ける形）の配列にして返す。
     * 輪郭に要素のスタイル（線の色・太さ・線の位置・線の端・線の角・塗りの色）を足したものを`toShapeData`と同じ変換関数で図形データにし、
     * 塗りの色だけを要素の値（文字列ならその値、でなければ`null`。塗らない種類の要素でも保つ）で上書きする。
     * 塗りのグラデーションも、塗りの色が文字列で`readElementFillGradient`が読めたときだけ全輪郭へ写す（塗らない種類の要素でも保つ。無い・読めないときは図形データに`fillGradient`のキーを残さない）。
     * 線の位置は要素の値を全輪郭へ写す（効くのは閉じた輪郭だけ。開いた輪郭は図形のコンストラクタが`null`にする）。
     * 線の端・角も要素の値を全輪郭へ写す（初期値でないときだけ図形データのキーになる。全図形が値を持つ）。
     * 図形データの並びを返すだけで、それをどう組み立てて読むかは呼び出し側が決める（作業データの語彙はここでは扱わない）。
     * 引数を書き換えず、警告を出さない。
     * @param {*} element - 描画要素
     * @returns {Array<Object>|null} 輪郭ごとの図形データの配列。`compoundPath`でない要素（オブジェクトでない・`kind`が`compoundPath`でない）は`null`（対象外）
     * @throws {Error} `outlines`が配列でない・空、輪郭がオブジェクトでない・`kind`が変換表に無い、または輪郭の変換に失敗したとき
     */
    static toCompoundPathShapeData(element) {
        if (!isPlainObject(element) || element.kind !== 'compoundPath') {
            return null;
        }
        if (!Array.isArray(element.outlines) || element.outlines.length === 0) {
            throw new Error('DrawElementReader: compoundPathのoutlinesが空でない配列ではありません');
        }
        const fillColor = typeof element.fillColor === 'string' ? element.fillColor : null;
        return element.outlines.map((outline, index) => {
            if (!isPlainObject(outline)) {
                throw new Error(`DrawElementReader: compoundPathのoutlines[${index}]がオブジェクトではありません`);
            }
            const kind = outline.kind;
            if (typeof kind !== 'string' || !Object.prototype.hasOwnProperty.call(CONVERTER_BY_KIND, kind)) {
                throw new Error(`DrawElementReader: compoundPathのoutlines[${index}]のkindが未知です（${String(kind)}）`);
            }
            const data = CONVERTER_BY_KIND[kind]({
                ...outline,
                strokeColor: element.strokeColor,
                strokeWidth: element.strokeWidth,
                strokePosition: element.strokePosition,
                strokeCap: element.strokeCap,
                strokeJoin: element.strokeJoin,
                fillColor: element.fillColor,
                fillGradient: element.fillGradient,
            });
            const fillGradient = fillColor !== null ? readElementFillGradient(element.fillGradient) : null;
            return { ...data, fillColor, ...(fillGradient !== null ? { fillGradient } : {}) };
        });
    }
}
