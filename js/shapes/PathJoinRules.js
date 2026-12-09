/**
 * 責務: 線の結合の規則（結合できる線＝直線・開いたパス（区間の種類によらない）・弧。結果は元の区間の値（ヒゲ）をそのまま保つ。閉じる（開いたパス・弧1本）／2本の結合／描き足し／吸い付いた端点での計画）と、
 * ペン・曲線のツールで続けて引く作成途中の線の点の並びの規則（ツールの種類の表で見分ける。ペンは区間の値を保ち点2つでもパス、曲線のツールは打った点から求め直し点2つなら直線）と、
 * 続けて引く線のツールの種類の値（ペン・曲線のツール）の定義を、状態を持たない関数と定数として提供する。表示倍率・`ViewTransform`・モデル・履歴・DOM・操作モードを知らず、ワールド座標の許容距離を引数で受け取る。
 */
import { Path, SEGMENT_KIND_LINE, SEGMENT_KIND_BEZIER } from './Path.js';
import { Line } from './Line.js';
import { strokeCapJoinEntry } from './StrokeCapJoin.js';
import { fillGradientEntry } from './FillGradient.js';

/**
 * 続けて引く線のツールの種類の値（ペン・曲線のツール）。唯一の定義箇所。
 * `core/ShapeFactory`の対応表の種別（`'pen'`・`'curve'`）と同じ値（`shapes/`は`core/`をimportできないため、こちらを正本とし`ShapeFactory`がこの値を使う）。
 * @type {Readonly<{PEN: string, CURVE: string}>}
 */
export const DRAWN_LINE_TOOL = Object.freeze({ PEN: 'pen', CURVE: 'curve' });

/**
 * 続けて引く線のツールの種類の値か（`DRAWN_LINE_TOOL`のどちらかの値なら真）。図形種別は不透明な値として受ける。
 * @param {*} tool 描く図形種別（ツールの種類）
 * @returns {boolean} `'pen'`・`'curve'`のときだけ真
 */
export function isDrawnLineTool(tool) {
    return tool === DRAWN_LINE_TOOL.PEN || tool === DRAWN_LINE_TOOL.CURVE;
}

/**
 * 端点が「重なっている」とみなす距離（画面上のpx）。唯一の定義箇所。
 * ワールド座標への換算は呼び出し側が行い、規則の関数へ`tolerance`として渡す（`PathJoiner`・`EndpointSnapper`が使う）。
 * `InputTracker`の`hitTolerance`も同じ5pxだが別の定義で、どちらを変えても他方は変わらない。
 * @type {number}
 */
export const JOIN_TOLERANCE_SCREEN_PX = 5;

/**
 * 閉じたパスの頂点数の下限。`classifyJoin`・`buildClosedPath`・`canCloseByMergingEnds`・`buildFinishedDrawnLine`・`canCloseDrawnLine`が共有する。
 * @type {number}
 */
const CLOSED_MIN_POINTS = 3;

/**
 * 直線の頂点数。`Line.js`の非公開の同名定数と同じ値であるべき別の定義（`CLOSED_MIN_POINTS`と同じ扱い）。
 * @type {number}
 */
const LINE_POINT_COUNT = 2;

/**
 * 結合（ボタン・`J`）で間を埋める区間の種類（直線）。
 * 間を埋める区間・描き足す区間の種類を受け取る組み立て関数の既定値。唯一の定義箇所。
 * @type {string}
 */
const JOIN_GAP_SEGMENT_KIND = SEGMENT_KIND_LINE;

/**
 * 楕円の4分の1を3次ベジェ1つで表す標準の係数（唯一の定義箇所。`arcChainSourceOf`が使う）。
 * 両端の点と中点（`t = 0.5`）が楕円の上にちょうど乗り、両端の接線の向きが楕円と同じ。
 * 円に対するずれは外側へ最大で半径の約0.027%（楕円は円を軸ごとに伸ばした形のため、横・縦の半径で割った比で同じ割合）。
 * @type {number}
 */
const QUARTER_ELLIPSE_BEZIER_K = 4 * (Math.SQRT2 - 1) / 3;

/**
 * 結合できる線の端点の指定。`EndpointSnapRules`のtypedef`SnapTarget`もこの形を満たす。
 * @typedef {Object} EndpointRef
 * @property {*} shapeId 図形のid（不透明な値として扱う）
 * @property {'start'|'end'} end 'start'＝始点／'end'＝終点（結合できる線として読んだ頂点の並び＝`chainSourceOf`の結果の先頭／末尾。直線・パスは`points`の先頭／末尾、弧は始点`P(π)`／終点`P(2π)`＝今の約束の位置では左端／右端）
 */

/**
 * 結合の計画。
 * @typedef {Object} JoinPlan
 * @property {Path} path 結合の結果のパス（idは未採番）
 * @property {*} targetId 差し替える位置の図形のid（重なり順で奥の図形）
 * @property {boolean} keepId trueなら`targetId`のidを結果が引き継ぐ。falseなら新しいidを採番する
 * @property {Array<*>} removeIds 取り除く図形のid
 */

/**
 * 続けて引く線の形か（`type`が`'line'`、または`type`が`'path'`で`closed`が真でない。区間の種類によらない）。
 * 「線を引いている途中か」（`EndpointSnapper.isDrawingLine`）と、作成途中の線の規則の関数の受け付け条件の唯一の箇所。
 * 結合できる線（`isJoinableLine`）はこの形に弧を足した条件（弧はこの関数では偽のまま）。図形を書き換えない。
 * @param {Object} shape 図形（`type`と`toJSON()`を持つ）
 * @returns {boolean}
 */
export function isDrawnLineShape(shape) {
    if (shape.type === 'line') return true;
    if (shape.type === 'path') return !shape.toJSON().closed;
    return false;
}

/**
 * 結合できる線か。直線、区間の種類によらず開いたパス（曲線のパスを含む）、または弧（円は含めない）。
 * 続けて引く線の形の条件は`isDrawnLineShape`に任せ、ここでは弧（`'arc'`）だけを足す。2つの関数を分けて残すのは意味が違うため
 * （結合・吸い付きの対象／続けて引く線の形）で、結合できる線を広げるときはこの関数だけを変える。
 * 結合・吸い付きの対象の判定はすべてこの関数に従い、端点への吸い付きの対象の判定（`EndpointSnapRules`）もこの関数を使う。図形を書き換えない。
 * 弧でも`toJSON()`を呼ばずに真を返す。
 * @param {Object} shape 図形（`type`と`toJSON()`を持つ）
 * @returns {boolean}
 */
export function isJoinableLine(shape) {
    return isDrawnLineShape(shape) || shape.type === 'arc';
}

/**
 * 開いた線の頂点と区間の指定の並び。`kinds.length === points.length - 1`。
 * @typedef {Object} SegmentChain
 * @property {Array<{x: number, y: number}>} points 頂点の並び
 * @property {Array<string|{kind: string, control1?: {x: number, y: number}, control2?: {x: number, y: number}}>} kinds 区間の並び（区間の指定`SegmentSpec`。種類の文字列か、曲がり方を持つ区間は引っ張る点を持つ区間の値）
 */

/**
 * `toJSON()`の値から区間の種類の並びを新しい配列で返す。
 * `type`が`'line'`なら`[SEGMENT_KIND_LINE]`（直線は直線の区間1つとして扱う）、それ以外は`segments`の各`kind`。
 * 「`type`が`'line'`の図形は直線の区間1つ」という規則の唯一の定義箇所。直線とパス（開いた線・閉じたパス）の`toJSON()`の値を渡す。
 * 使う側は`PathJoinRules`の中（`segmentSpecsOf`・`drawnSegmentKind`）だけ。引数を書き換えない。
 * @param {{type?: string, segments?: Array<{kind: string}>}} data 直線かパス（開いた線・閉じたパス）の`toJSON()`の値
 * @returns {string[]} 区間の種類の並び（新しい配列）
 */
export function segmentKindsOf(data) {
    if (data.type === 'line') return [SEGMENT_KIND_LINE];
    return data.segments.map((segment) => segment.kind);
}

/**
 * `toJSON()`の値から区間の指定（`Path`のコンストラクタの第6引数の要素＝`SegmentSpec`）の新しい配列を返す。
 * `type`が`'line'`なら`segmentKindsOf(data)`（直線は直線の区間1つ。規則は`segmentKindsOf`に任せて写さない）、
 * それ以外は`data.segments.slice()`（要素は`toJSON()`が作った区間の値のまま。曲がり方を持つ区間は引っ張る点を含む。
 * `Path`のコンストラクタが写すため結果は共有しない）。使う側は`PathJoinRules`の中（`chainOf`）だけ。引数を書き換えない。
 * 弧は`chainSourceOf`を通してから渡す。
 * @param {{type?: string, segments?: Array<Object>}} data 直線かパス（開いた線・閉じたパス）の`toJSON()`の値
 * @returns {Array<string|Object>} 区間の指定の並び（新しい配列）
 */
export function segmentSpecsOf(data) {
    if (data.type === 'line') return segmentKindsOf(data);
    return data.segments.slice();
}

/**
 * 弧を区間として読む（弧から区間への変換の唯一の箇所。楕円の4分の1の近似の式は`arcChainSourceOf`）。
 * 弧（`data.type`が`'arc'`）なら`arcChainSourceOf`の結果（頂点3つと曲がり方を持つ区間2つの開いたパス）を返す。それ以外の図形の値はそのまま返す。引数を書き換えない。
 * @param {Object} data 結合できる線の`toJSON()`の値
 * @returns {Object} 弧なら開いたパスの図形データ、それ以外は`data`そのもの
 */
export function chainSourceOf(data) {
    if (data.type === 'arc') return arcChainSourceOf(data);
    return data;
}

/**
 * 弧の`toJSON()`の値を開いたパスの図形データに読み替える（非公開。楕円の4分の1の近似の式の唯一の箇所）。
 * 弧の`points`の約束だけから読む（`[0]`中心・`[1]`右端の制御点・`[2]`上端の制御点）。`u = right - 中心`・`w = top - 中心`として、
 * 輪郭`P(t) = 中心 + u cos t - w sin t`（`Ellipse`の読み方と同じ）の頂点を、始点`P(π) = 中心 - u`・頂上`P(3π/2) = 中心 + w`・終点`P(2π) = 中心 + u`とする。
 * `points[3]`・`[4]`（開始角・終了角の制御点）は読まない。回した・裏返した・縦横別に伸ばした弧でも点のとおりに読む。
 * 今の約束の位置（`u = (rx, 0)`・`w = (0, -ry)`）では始点が左端・頂上が上端・終点が右端になる（点を先に求めてから`k`倍のずれを足す計算の順）。
 * ここで求める始点・頂上・終点は結合の計算の中だけの値で、弧の頂点の選択（弧は頂点のハンドルを持たない）にも弧の角度の変更にも使わない。
 * 区間は頂上で2つに分けた楕円の4分の1ずつ（どちらも`'bezier'`）。両端と頂上の点は弧の上にちょうど乗り、接線の向きも弧と同じ。
 * ずれは半径の約0.03%以内（`QUARTER_ELLIPSE_BEZIER_K`。アフィン変換で保たれる）。
 * 左右に裏返した弧（`u`が左向き）は始点が右側になる（弧の描く向きの始点）。
 * 半径が0の弧（点・線分に縮んだ弧）も同じ式で、縮んだ形になる。スタイル3つと線の端・角・グラデーションは元の値（グラデーションは絵の上の位置のまま）。引数を書き換えない。
 * @param {{points: Array<{x: number, y: number}>, strokeColor: *, strokeWidth: *, fillColor: *}} data 弧の`toJSON()`の値
 * @returns {Object} 開いたパスの図形データ（`type: 'path'`・頂点3つ・曲がり方を持つ区間2つ）
 */
function arcChainSourceOf(data) {
    const [center, right, top] = data.points;
    const xc = center.x;
    const yc = center.y;
    const ux = right.x - xc;
    const uy = right.y - yc;
    const wx = top.x - xc;
    const wy = top.y - yc;
    const k = QUARTER_ELLIPSE_BEZIER_K;
    const startX = xc - ux;
    const startY = yc - uy;
    const apexX = xc + wx;
    const apexY = yc + wy;
    const endX = xc + ux;
    const endY = yc + uy;
    return {
        type: 'path',
        points: [{ x: startX, y: startY }, { x: apexX, y: apexY }, { x: endX, y: endY }],
        closed: false,
        segments: [
            {
                kind: SEGMENT_KIND_BEZIER,
                control1: { x: startX + k * wx, y: startY + k * wy },
                control2: { x: apexX - k * ux, y: apexY - k * uy }
            },
            {
                kind: SEGMENT_KIND_BEZIER,
                control1: { x: apexX + k * ux, y: apexY + k * uy },
                control2: { x: endX + k * wx, y: endY + k * wy }
            }
        ],
        strokeColor: data.strokeColor,
        strokeWidth: data.strokeWidth,
        fillColor: data.fillColor,
        ...strokeCapJoinEntry(data),
        ...fillGradientEntry(data)
    };
}

/**
 * 結合できる線の端点の座標を返す（端点の読み方の唯一の箇所。外から読む入口）。
 * `chainSourceOf`で読み替えた頂点の並びの先頭（`'start'`）・末尾（`'end'`）。直線・パスは`points`の先頭・末尾、
 * 弧は始点`P(π)`・終点`P(2π)`（今の約束の位置では左端・右端。弧の`points`の先頭の中心・末尾の終了角の制御点ではない）。結合できる線の`toJSON()`の値を渡す。
 * 使う側は`PathJoinRules`の中（`buildJoinedPath`・`buildJoinedPathAt`・`buildExtendedPath`）と`EndpointSnapRules`（`findNearestEndpoint`）・`VertexSnapRules`（`snapVerticesOf`。弧の両端）。引数を書き換えない。
 * @param {Object} data 結合できる線の`toJSON()`の値
 * @param {'start'|'end'} end 'start'＝始点／'end'＝終点
 * @returns {{x: number, y: number}} 端点の座標（新しいオブジェクト）
 */
export function lineEndpointOf(data, end) {
    const points = chainSourceOf(data).points;
    const p = end === 'end' ? points[points.length - 1] : points[0];
    return { x: p.x, y: p.y };
}

/**
 * 結合できる線の端点が図形データの何番目の頂点か（`getVertexIndexForHandle`が返す番号＝`points[i]`の`i`）を返す。
 * 端点のハンドルの判定（`EndpointSnapRules.resolveEndpointHandle`）の頂点の番号の読み方の唯一の箇所。
 * 直線・パスは0／`points.length - 1`。
 * 弧は`null`（弧の端は`chainSourceOf`が中心と半径から求めた点で、弧は頂点のハンドルを持たないためハンドル名から番号は得られない）。
 * 結合できる線の`toJSON()`の値を渡す。引数を書き換えない。
 * @param {{type?: string, points: Array<{x: number, y: number}>}} data 結合できる線の`toJSON()`の値
 * @param {'start'|'end'} end 'start'＝始点／'end'＝終点
 * @returns {number|null} 端点の頂点の番号。弧はnull
 */
export function endpointVertexIndexOf(data, end) {
    if (data.type === 'arc') return null;
    return end === 'end' ? data.points.length - 1 : 0;
}

/**
 * `toJSON()`の値から頂点と区間の指定の並びを作る（非公開）。頂点の配列は共有する（呼び出し側は書き換えない）。
 * 点の種類は持たない。つないだ点がなめらかかどうかは、つないだ両側の区間のヒゲ（区間の値）で決まる。
 * 弧は`chainSourceOf`で曲がり方を持つ区間の開いたパスとして読む（弧を区間として読むのはここを通る）。区間は`segmentSpecsOf`で読む。
 * @param {{points: Array<{x: number, y: number}>, type?: string, segments?: Array<Object>}} data 開いた線・弧の`toJSON()`の値
 * @returns {SegmentChain}
 */
function chainOf(data) {
    const source = chainSourceOf(data);
    return { points: source.points, kinds: segmentSpecsOf(source) };
}

/**
 * 区間の指定を逆向きにする（非公開）。曲がり方を持つ区間（区間の値で`kind`が`'bezier'`）は区間の向きが逆になるため
 * 2つの引っ張る点を入れ替える（3次ベジェは制御点の並びを逆にすると同じ曲線を逆向きにたどるため形は変わらない）。それ以外はそのまま返す。引数を書き換えない。
 * @param {string|Object} spec 区間の指定（種類の文字列か区間の値）
 * @returns {string|Object} 逆向きの区間の指定
 */
function reverseSegmentSpec(spec) {
    if (typeof spec !== 'string' && spec.kind === SEGMENT_KIND_BEZIER) {
        return { kind: spec.kind, control1: spec.control2, control2: spec.control1 };
    }
    return spec;
}

/**
 * 区間の指定の並びを逆向きにたどる並びにする（非公開）。並びを逆にし、各区間を`reverseSegmentSpec`で逆向きにする。引数を書き換えない。
 * @param {Array<string|Object>} specs 区間の指定の並び
 * @returns {Array<string|Object>} 新しい並び
 */
function reverseSpecs(specs) {
    return specs.slice().reverse().map(reverseSegmentSpec);
}

/**
 * 「端点から外へたどる向き」の区間の指定を、結果のパスの並びの向きにする（非公開）。端点が'end'（結果のパスの末尾の側）ならそのまま、
 * 'start'（先頭の側。外へたどる向きと並びの向きが逆）なら`reverseSegmentSpec`で逆向きにする。閉じる区間・間を埋める区間の向きの決まりの唯一の箇所（足す区間は`extendWithPoints`が同じ決まりで扱う）。引数を書き換えない。
 * @param {string|Object} spec 区間の指定（端点から外へたどる向き）
 * @param {'start'|'end'} end つなぐ端点
 * @returns {string|Object} 結果のパスの並びの向きの区間の指定
 */
function toPathDirection(spec, end) {
    return end === 'end' ? spec : reverseSegmentSpec(spec);
}

/**
 * 頂点と区間の指定の並びを逆順にした新しい並びを返す（非公開。Bを逆順にして並べるときの唯一の箇所）。
 * 区間の並びも逆順にする（曲がり方を持つ区間は`reverseSegmentSpec`で2つの引っ張る点を入れ替える）。形の決め方の式は向きを逆にしても同じ形になるため、逆順にしても形は変わらない。引数を書き換えない。
 * @param {SegmentChain} chain 頂点と区間の種類の並び
 * @returns {SegmentChain}
 */
function reverseChain(chain) {
    return { points: chain.points.slice().reverse(), kinds: chain.kinds.slice().reverse().map(reverseSegmentSpec) };
}

/**
 * 選択中の図形から結合の種類を判定する分類（表示倍率は見ない）。ボタンの押せる/押せないは、この分類ではなく`planJoin`の結果（許容距離を見る）で決まる（`PathJoiner.canJoin`）。
 * 負荷回避のため、図形の数 → `isJoinableLine`（`type`を先に見て、パスのときだけ`toJSON()`を呼ぶ）の順に判定し、`toJSON()`を呼ぶ回数を抑える。
 * @param {Array<Object>} shapes 選択中で変えられる図形を重なり順（`model.getEditableSelectedShapes()`の並び。奥が先）で並べた配列
 * @returns {'close'|'join'|null} 'close'＝結合できる線1本のうち、線として読んだ頂点（`chainSourceOf`）が3つ以上のもの（頂点3つ以上の開いたパスと弧。区間の種類によらない。直線・頂点2つのパスは頂点が2つでnull）を閉じる／'join'＝結合できる線2本（弧を含む）／それ以外はnull
 */
export function classifyJoin(shapes) {
    if (shapes.length === 1) {
        const shape = shapes[0];
        if (!isJoinableLine(shape)) return null;
        return chainSourceOf(shape.toJSON()).points.length >= CLOSED_MIN_POINTS ? 'close' : null;
    }
    if (shapes.length === 2) {
        const [a, b] = shapes;
        return isJoinableLine(a) && isJoinableLine(b) ? 'join' : null;
    }
    return null;
}

/**
 * 頂点3つ以上の開いたパス1本・弧1本を、閉じたパスにする。
 * 始点と終点の距離が`tolerance`以下なら最後の頂点を除く。残りが3つ未満ならnull。頂点の並び・向きは変えない。色・太さ・塗りは元のパスのもの（開いたパスの塗りが閉じることで現れる）。
 * 区間の値（ヒゲ）は元のまま保つ（閉じた点の種類は、閉じる区間と最初の区間のヒゲで決まる）。始点と終点が離れているときは閉じる区間（終点→始点）を`gapSegmentKind`で足し、
 * 重なっているときは除いた頂点につながっていた区間（最後の区間）が閉じる区間として種類を保つ。
 * 弧1本は`chainOf`（→`chainSourceOf`）の頂点3つ（始点・頂上・終点）・曲がり方を持つ区間2つに閉じる区間（終点→始点）を足した半月形の閉じたパスになる（見た目の弧は変わらない）。
 * 半月形は、弧1本と直線1本を結合（頂点4つで始点と終点が重なる開いたパス）した後にもう一度閉じても得られる（始点と終点が重なるため最後の頂点を除いた頂点3つの閉じたパス。塗れる）。
 * 直線・頂点2つのパス（`chainOf`の頂点が2つ）・閉じたパス・矩形・円は`null`。
 * 線の位置は渡さない（元は開いた線で線の位置を持たず、結果は既定の中央。開いた線を閉じても見た目を変えない）。
 * 線の端・角は元の図形の値を受け継ぐ（`strokeCapJoinEntry`）。
 * グラデーションは元（基準の線A）の値を受け継ぐ（絵の上の位置のまま）。
 * @param {Object} shape 図形
 * @param {number} tolerance ワールド座標の許容距離（長さ）
 * @param {string|Object} [gapSegmentKind] 始点と終点が離れているときの閉じる区間の指定（種類の文字列か区間の値＝`Path`のコンストラクタの`SegmentSpec`。向きは終点→始点）。省くと直線。重なっているときは使わない（閉じる区間は最後の区間のまま）
 * @returns {Path|null} 閉じたパス（idはnull）。結合できる線として読んだ頂点が3つ以上でない場合、またはまとめると3つ未満になる場合はnull
 */
export function buildClosedPath(shape, tolerance, gapSegmentKind = JOIN_GAP_SEGMENT_KIND) {
    if (!isJoinableLine(shape)) return null;
    const data = shape.toJSON();
    const chain = chainOf(data);
    if (chain.points.length < CLOSED_MIN_POINTS) return null;
    const points = chain.points.slice();
    const kinds = chain.kinds.slice();
    const first = points[0];
    const last = points[points.length - 1];
    if (Math.hypot(last.x - first.x, last.y - first.y) <= tolerance) {
        points.pop();
    } else {
        kinds.push(gapSegmentKind);
    }
    if (points.length < CLOSED_MIN_POINTS) return null;
    return new Path(points, true, data.strokeColor, data.strokeWidth, data.fillColor, kinds, undefined, strokeCapJoinEntry(data), data.fillGradient);
}

/**
 * 結合できる線2本を、1本の開いたパスにする（つなぐ端点はいちばん近い組から選ぶ。端点を指定する場合は`buildJoinedPathAt`）。
 * 端点の組を次の優先順に調べ、距離が厳密に小さいときだけ更新して最小の組を選ぶ（同距離なら先の組が残る）：
 * (1) Aの終点とBの始点（A＋Bそのまま）、(2) Aの終点とBの終点（A＋Bを逆順）、
 * (3) Aの始点とBの終点（Bそのまま＋A）、(4) Aの始点とBの始点（Bを逆順＋A）。
 * 選んだ組の距離が`tolerance`以下なら、Bの側のつなぐ端点を除く（Aの端点の座標を残す）。
 * 結果は開いたパスで、色・太さ・塗りはAのもの。区間の値（ヒゲ）は元のまま保ち（Bを逆順にするときは区間も逆順）、つないだ点の種類はつないだ両側のヒゲで決まる（間を埋める区間は直線で、その側のヒゲは長さ0。発注者の決定）。
 * 端点は`lineEndpointOf`（Bは`chainOf`の並び）で読む（弧は左端・右端）。
 * まとめるのは選んだ組1つだけ。両端の端点の組がどちらも重なる（曲線1本と直線1本の半月形・曲線2本のレンズ形の）2本は、頂点3つで始点と終点が重なる開いたパスになる（もう一方の組はまとめない）。
 * まとめた端点の側の引っ張る点の扱いは`assembleOpenPath`に書く。
 * @param {Object} a 基準の線A（重なり順で奥）
 * @param {Object} b もう一方の線B
 * @param {number} tolerance ワールド座標の許容距離（長さ）
 * @returns {Path|null} 開いたパス（idはnull）。a・bのどちらかが結合できる線でなければnull
 */
export function buildJoinedPath(a, b, tolerance) {
    if (!isJoinableLine(a) || !isJoinableLine(b)) return null;
    const dataA = a.toJSON();
    const bChain = chainOf(b.toJSON());
    const B = bChain.points;
    const aStart = lineEndpointOf(dataA, 'start');
    const aEnd = lineEndpointOf(dataA, 'end');
    const bStart = B[0];
    const bEnd = B[B.length - 1];
    const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
    const bReversed = reverseChain(bChain);

    const candidates = [
        { d: dist(aEnd, bStart), chain: bChain, aFirst: true },
        { d: dist(aEnd, bEnd), chain: bReversed, aFirst: true },
        { d: dist(aStart, bEnd), chain: bChain, aFirst: false },
        { d: dist(aStart, bStart), chain: bReversed, aFirst: false }
    ];
    let best = candidates[0];
    for (let i = 1; i < candidates.length; i++) {
        if (candidates[i].d < best.d) best = candidates[i];
    }

    return assembleOpenPath(dataA, best.chain, best.aFirst, best.d <= tolerance, JOIN_GAP_SEGMENT_KIND);
}

/**
 * Aの頂点・区間とBの頂点・区間をつないで開いたパスを作る（非公開。`buildJoinedPath`・`buildJoinedPathAt`・`buildExtendedPath`が共有する）。
 * 頂点・区間の並べ方の規則はここだけに置く。入力の配列は書き換えない。結果の`Path`は頂点・区間を写して持つため、元の図形と配列・頂点を共有しない（`buildClosedPath`の閉じたパスも`Path`のコンストラクタが写すため同じ）。結果は元の区間の値（ヒゲ）をそのまま保ち、点の種類を決め直さない（つないだ点の種類はつないだ両側のヒゲで決まる）。
 * `merge`のとき除くのはBの端点だけで、その端点につながっていた区間（`bChain.kinds`の先頭／末尾）は残ったAの端点につながる区間として種類を保つ。
 * 除いたBの端点の側の引っ張る点は動かさない（Bの区間が曲がり方を持つ区間で2つの端点が`tolerance`以内で離れていた場合だけ、その差の分Bの区間の端が動いて端の近くの形が変わる。完全に重なっていれば元のまま）。
 * 結合後に頂点を動かしたときの引っ張る点のふるまいは、`Path`クラスのJSDocにある（`setVertex`・`translate`）。
 * 頂点の並べ方・まとめ方はここだけに置くため、規則を変えると`buildJoinedPath`・`buildJoinedPathAt`・`buildExtendedPath`が同時に変わる。変えるときは`test/shapes/PathJoinRules.test.js`の全ケースで確かめる。
 * 離れているとき（`merge`が偽）はAの区間とBの区間の間に間を埋める区間`gapSegmentKind`を1つ入れる。
 * 線の位置は渡さない（結果は開いた線で、開いた線は線の位置を選べない）。
 * 線の端・角は基準の線Aの値を受け継ぐ（`strokeCapJoinEntry`。Bの値は使わない）。
 * グラデーションは元（基準の線A）の値を受け継ぐ（絵の上の位置のまま。Bの値は使わない）。
 * @param {{points: Array<{x: number, y: number}>, strokeColor: *, strokeWidth: *, fillColor: *, type?: string, segments?: Array<{kind: string}>}} dataA 基準の線Aの`toJSON()`（頂点・区間・色・太さ・塗りの元）
 * @param {SegmentChain} bChain 向きを合わせ済みのBの頂点と区間の種類の並び
 * @param {boolean} aFirst trueならA＋bChain、falseならbChain＋A
 * @param {boolean} merge trueならBのつなぐ端点（Aが先なら`bChain.points`の先頭、後なら末尾）を除く（Aの端点の座標を残す）
 * @param {string|Object} gapSegmentKind `merge`が偽のときの間を埋める区間の指定（種類の文字列か区間の値。向きは結果のパスの並びの向き）
 * @returns {Path} 開いたパス（idはnull。色・太さ・塗りはAのもの）
 */
function assembleOpenPath(dataA, bChain, aFirst, merge, gapSegmentKind) {
    const aChain = chainOf(dataA);
    const bPoints = bChain.points.slice();
    if (merge) {
        if (aFirst) {
            bPoints.shift();
        } else {
            bPoints.pop();
        }
    }
    const joint = merge ? [] : [gapSegmentKind];
    const points = aFirst ? aChain.points.concat(bPoints) : bPoints.concat(aChain.points);
    const kinds = aFirst ? aChain.kinds.concat(joint, bChain.kinds) : bChain.kinds.concat(joint, aChain.kinds);
    return new Path(points, false, dataA.strokeColor, dataA.strokeWidth, dataA.fillColor, kinds, undefined, strokeCapJoinEntry(dataA), dataA.fillGradient);
}

/**
 * 結合できる線2本を、つなぐ端点を指定して1本の開いたパスにする（いちばん近い組は選ばない）。
 * 並べ方は`buildJoinedPath`と同じ：`aEnd`が'end'ならA＋Bの側の並び、'start'ならBの側の並び＋A。
 * Bは`aEnd`と`bEnd`が同じとき逆順になる。2つの端点の距離が`tolerance`以下ならBの側の端点を除く（Aの端点の座標を残す）。
 * 線の端・角は基準の線Aの値を受け継ぐ（`assembleOpenPath`）。
 * 結果は常に開いたパス（両端が重なっても閉じない）で、色・太さ・塗りはAのもの。区間の値（ヒゲ）は元のまま保つ（Bを逆順にするときは区間も逆順）。つないだ点の種類はつないだ両側のヒゲで決まる。
 * @param {Object} a 基準の線A（向き・色・太さ・塗りの元。重なり順で奥）
 * @param {'start'|'end'} aEnd Aのつなぐ端点（'start'＝始点／'end'＝終点）
 * @param {Object} b もう一方の線B
 * @param {'start'|'end'} bEnd Bのつなぐ端点
 * @param {number} tolerance ワールド座標の許容距離（長さ）
 * @param {string|Object} [gapSegmentKind] 端点が離れているときに間を埋める区間の指定（種類の文字列か区間の値。向きは結果のパスの並びの向き）。省くと直線。端点が重なってまとめるときは使わない
 * @returns {Path|null} 開いたパス（idはnull）。a・bのどちらかが結合できる線でなければnull
 */
export function buildJoinedPathAt(a, aEnd, b, bEnd, tolerance, gapSegmentKind = JOIN_GAP_SEGMENT_KIND) {
    if (!isJoinableLine(a) || !isJoinableLine(b)) return null;
    const dataA = a.toJSON();
    const bData = chainOf(b.toJSON());
    const B = bData.points;
    const pa = lineEndpointOf(dataA, aEnd);
    const pb = bEnd === 'end' ? B[B.length - 1] : B[0];
    const bChain = aEnd === bEnd ? reverseChain(bData) : bData;
    return assembleOpenPath(dataA, bChain, aEnd === 'end', Math.hypot(pa.x - pb.x, pa.y - pb.y) <= tolerance, gapSegmentKind);
}

/**
 * 結合できる線の指定した端点に、頂点を1つ描き足した開いたパスを作る（元の線の向きを保つ）。
 * `end`が'end'なら末尾、'start'なら先頭に`point`を加える。色・太さ・塗りは元の線のもの。
 * 線の端・角は元の線の値を受け継ぐ（`assembleOpenPath`）。
 * `point`と指定した端点の距離が`tolerance`以下（重なる）なら何も起きない（null）。元の線の区間の値（ヒゲ）は保つ（足した点・元の端の点の種類は両側のヒゲで決まる）。
 * @param {Object} shape 元の線
 * @param {'start'|'end'} end 描き足す端点
 * @param {{x: number, y: number}} point 足す頂点（ワールド座標）
 * @param {number} tolerance ワールド座標の許容距離（長さ）
 * @param {string|Object} [segmentKind] 描き足す区間（足す頂点と端点の間の区間）の指定（種類の文字列か区間の値。向きは結果のパスの並びの向き＝`end`が'start'なら足す頂点→先頭の向き）。省くと直線
 * @returns {Path|null} 開いたパス（idはnull）。結合できる線でない場合、または`point`が端点と重なる場合はnull
 */
export function buildExtendedPath(shape, end, point, tolerance, segmentKind = JOIN_GAP_SEGMENT_KIND) {
    if (!isJoinableLine(shape)) return null;
    const dataA = shape.toJSON();
    const p = lineEndpointOf(dataA, end);
    if (Math.hypot(point.x - p.x, point.y - p.y) <= tolerance) return null;
    return assembleOpenPath(dataA, { points: [{ x: point.x, y: point.y }], kinds: [] }, end === 'end', false, segmentKind);
}

/**
 * 開いたパスの両端を1つにまとめて閉じても、頂点が3つ以上残るか（頂点4つ以上の開いたパスか）。
 * 頂点2つの閉じた形（曲線1本と直線1本の半月形・曲線2本のレンズ形を頂点2つで作ること）は作らない（閉じたパスの下限`CLOSED_MIN_POINTS`未満になる）。
 * 端点のハンドルのドラッグで「吸い付く＝閉じられる」を判定するために使う。図形を書き換えない。
 * @param {Object} shape 図形
 * @returns {boolean} `type`が'path'・結合できる線・`closed`が偽・頂点数`- 1`が閉じたパスの下限以上なら真
 */
export function canCloseByMergingEnds(shape) {
    if (shape.type !== 'path' || !isJoinableLine(shape)) return false;
    const data = shape.toJSON();
    return !data.closed && data.points.length - 1 >= CLOSED_MIN_POINTS;
}

/**
 * `shapes`からidで図形を探す（非公開）。
 * @param {Array<Object>} shapes 図形の配列
 * @param {*} id 図形のid
 * @returns {number} 添字。無ければ-1
 */
function indexOfShape(shapes, id) {
    return shapes.findIndex((shape) => shape.id === id);
}

/**
 * 別々の2本の線の指定した端点同士を結合する計画を作る（非公開）。
 * 基準の線＝`shapes`で先（奥）の方。基準の位置に新しいidで結果を置き、もう一方を除く。
 * @param {Array<Object>} shapes 重なり順（奥が先）の図形の配列
 * @param {EndpointRef} first 一方の端点
 * @param {EndpointRef} second もう一方の端点（`shapeId`は`first`と異なる）
 * @param {number} tolerance ワールド座標の許容距離（長さ）
 * @param {string|Object} gapSegmentKind 端点が離れているときに間を埋める区間の指定（必須。種類の文字列か区間の値。向きは結果のパスの並びの向き。重なってまとめるときは使われない）
 * @returns {JoinPlan|null} 図形が無い・結合できる線でない・結果が作れない場合はnull
 */
function planJoinAt(shapes, first, second, tolerance, gapSegmentKind) {
    const i = indexOfShape(shapes, first.shapeId);
    const j = indexOfShape(shapes, second.shapeId);
    if (i < 0 || j < 0 || i === j) return null;
    const [base, other] = i < j ? [first, second] : [second, first];
    const baseShape = shapes[Math.min(i, j)];
    const otherShape = shapes[Math.max(i, j)];
    const path = buildJoinedPathAt(baseShape, base.end, otherShape, other.end, tolerance, gapSegmentKind);
    if (path === null) return null;
    return { path, targetId: baseShape.id, keepId: false, removeIds: [otherShape.id] };
}

/**
 * 同じ線を閉じる計画を作る（非公開。弧も閉じたパスにする）。元のidと位置を保つ。
 * @param {Array<Object>} shapes 重なり順の図形の配列
 * @param {*} shapeId 閉じる線のid
 * @param {number} tolerance ワールド座標の許容距離（長さ）
 * @param {string|Object} gapSegmentKind 始点と終点が離れているときの閉じる区間の指定（必須。種類の文字列か区間の値。向きは終点→始点。重なっているときは使われない）
 * @returns {JoinPlan|null} 図形が無い・閉じられない場合はnull
 */
function planCloseOf(shapes, shapeId, tolerance, gapSegmentKind) {
    const i = indexOfShape(shapes, shapeId);
    if (i < 0 || !isJoinableLine(shapes[i])) return null;
    const path = buildClosedPath(shapes[i], tolerance, gapSegmentKind);
    if (path === null) return null;
    return { path, targetId: shapes[i].id, keepId: true, removeIds: [] };
}

/**
 * 結合できる線の指定した端点の側へ、`points`を並びの順に1つずつ描き足した開いたパスを作る（非公開）。
 * `points[0]`が端点のすぐ隣になる。1つずつ`buildExtendedPath`で足すため、`end`が'start'のときも元の線の向きが保たれる。
 * `buildExtendedPath`がnullを返した点（直前の端点と重なる点）は足さずに次の点へ進む（重なりの規則は`buildExtendedPath`の1か所のまま）。
 * そのとき足さない点の区間の指定`specs[k]`は捨て、次の点は`specs[k + 1]`をそのまま使う（点と区間の指定は添字でそろえる）。
 * 区間の指定は「端点から外へたどる向き」で受け、`end`が'start'のときは結果のパスの並びの向き（足す頂点→先頭）に合わせて`reverseSegmentSpec`で逆にしてから`buildExtendedPath`へ渡す（向きの決まりはこの関数の1か所）。
 * 点が1つのときの結果は、`end`が'end'なら`buildExtendedPath(shape, end, points[0], tolerance, specs[0])`と同じ。引数を書き換えず、結果は引数と頂点を共有しない。
 * @param {Object} shape 元の線
 * @param {'start'|'end'} end 描き足す端点
 * @param {Array<{x: number, y: number}>} points 足す頂点（ワールド座標）。端点のすぐ隣から並べる
 * @param {Array<string|Object>} specs 足す区間（足す頂点と直前の頂点の間の区間）の指定（`points`と同じ並び。端点から外へたどる向き。必須。元の線の区間は保つ。`points`より多くてもよい）
 * @param {number} tolerance ワールド座標の許容距離（長さ）
 * @returns {Path|null} 開いたパス（idはnull。色・太さ・塗りは元の線のもの）。1つも足せない場合・結合できる線でない場合はnull
 */
function extendWithPoints(shape, end, points, specs, tolerance) {
    let current = shape;
    let extended = null;
    for (let k = 0; k < points.length; k++) {
        const spec = toPathDirection(specs[k], end);
        const next = buildExtendedPath(current, end, points[k], tolerance, spec);
        if (next === null) continue;
        extended = next;
        current = next;
    }
    return extended;
}

/**
 * 同じ線の両端に吸い付いた場合に、打った点を加えて閉じる計画を作る（非公開）。元のidと位置を保つ（スタイルは元の線）。
 * 引数を書き換えず、結果は引数と頂点を共有しない。
 * @param {Array<Object>} shapes 重なり順の図形の配列
 * @param {EndpointRef} ref 描き始めが吸い付いた端点
 * @param {Array<{x: number, y: number}>} interior 打った途中の点（描き始めの次から描き終えの手前まで）
 * @param {number} tolerance ワールド座標の許容距離（長さ）
 * @param {Array<string|Object>} specs 描いた区間の指定（`ref`の端点から外へたどる向きで、`interior.length + 1`個。必須。先頭から`interior`の点の区間、最後が最後の点から元の線のもう一方の端点までの閉じる区間）
 * @returns {JoinPlan|null} 図形が無い・結合できる線でない・閉じられない場合はnull
 */
function planCloseWithPoints(shapes, ref, interior, tolerance, specs) {
    const i = indexOfShape(shapes, ref.shapeId);
    if (i < 0 || !isJoinableLine(shapes[i])) return null;
    const extended = extendWithPoints(shapes[i], ref.end, interior, specs, tolerance) ?? shapes[i];
    const path = buildClosedPath(extended, tolerance, toPathDirection(specs[interior.length], ref.end));
    if (path === null) return null;
    return { path, targetId: shapes[i].id, keepId: true, removeIds: [] };
}

/**
 * 別々の2本の端点に吸い付いた場合に、打った点を間に入れて1本にする計画を作る（非公開）。
 * 基準＝`shapes`で奥（先）の方（`planJoinAt`と同じ）。基準が描き始めの側なら`interior`の順、描き終えの側なら逆順の写しで、基準の端点のすぐ隣から足す。
 * 基準の位置に新しいidで結果を置き、もう一方を除く（向き・スタイルは基準の線）。
 * 引数を書き換えず、結果は引数と頂点を共有しない。
 * @param {Array<Object>} shapes 重なり順（奥が先）の図形の配列
 * @param {EndpointRef} startRef 描き始めが吸い付いた端点
 * @param {EndpointRef} endRef 描き終えが吸い付いた端点（`shapeId`は`startRef`と異なる）
 * @param {Array<{x: number, y: number}>} interior 打った途中の点（描き始めの次から描き終えの手前まで）
 * @param {number} tolerance ワールド座標の許容距離（長さ）
 * @param {Array<string|Object>} specs 描いた区間の指定（描き始めから描き終えへたどる向きで、`interior.length + 1`個。必須。基準が描き終えの側なら内部で逆向きに並べ替える）
 * @returns {JoinPlan|null} 図形が無い・結合できる線でない・結果が作れない場合はnull
 */
function planJoinWithPoints(shapes, startRef, endRef, interior, tolerance, specs) {
    const i = indexOfShape(shapes, startRef.shapeId);
    const j = indexOfShape(shapes, endRef.shapeId);
    if (i < 0 || j < 0 || i === j) return null;
    const baseIsStart = i < j;
    const [base, other] = baseIsStart ? [startRef, endRef] : [endRef, startRef];
    const baseShape = shapes[Math.min(i, j)];
    const otherShape = shapes[Math.max(i, j)];
    const seq = baseIsStart ? interior : interior.slice().reverse();
    const outward = baseIsStart ? specs : reverseSpecs(specs);
    const extended = extendWithPoints(baseShape, base.end, seq, outward, tolerance) ?? baseShape;
    const path = buildJoinedPathAt(extended, base.end, otherShape, other.end, tolerance, toPathDirection(outward[interior.length], base.end));
    if (path === null) return null;
    return { path, targetId: baseShape.id, keepId: false, removeIds: [otherShape.id] };
}

/**
 * 直線または続けて引いた線を描いた結果の計画を作る（吸い付いた端点での描き足し・閉じる・結合）。
 * 描き足しは元のid・重なり順の位置を保つ計画になる（`keepId: true`）。両方nullなら計画はnullで、呼び出し側が吸い付きなしの確定を行う。
 * 図形から読むのは`type`・公開プロパティ`id`・`toJSON()`の図形データだけで、図形クラスの内部プロパティを読まない（idは不透明な値として読み写すだけ）。
 * 確定した瞬間につなぎ目の近くの形が少し変わるのは許容し、描いている間に元の線を含めた形を見せる仕組みは設けない（まとめた端点の側の引っ張る点は`assembleOpenPath`）。
 * 作成途中の線の点は`lineEndpointOf`で読まない（結合できる線の端点の読み方ではないため。`toJSON().points`の先頭・末尾・間をそのまま読む）。
 * 同じ線を閉じる計画は`planCloseOf`（途中の点が無い）・`planCloseWithPoints`（途中の点を1つ以上打った）が作る。弧の一方の端から引き始め、途中に点を打たずに同じ弧のもう一方の端で終えると、`planCloseOf`が`buildClosedPath(弧, tolerance, 描いた区間の種類)`で弧を閉じる（足す区間はツールの種類。idを保つ）。途中に点を1つ以上打てば`planCloseWithPoints`で閉じる。
 * 始点側のみ吸い付き→描き始めの次から描き終えまでの点を描き足す／終点側のみ→描き終えの手前から描き始めまでの点を逆順に描き足す／
 * 同じ線の別の端点→打った途中の点を加えて閉じる／同じ端点→何も起きない（null）／別の線の端点→途中の点を間に入れて結合（基準＝`shapes`で奥の方）。
 * 足す頂点が端点と重なる場合は足さない（足せる点が無ければ何も起きない）。引数を書き換えない。
 * 線の端・角は基準の線の値を受け継ぐ（描き足し・結合は`assembleOpenPath`、閉じるは`buildClosedPath`。作成途中の線の値は使わない）。
 * 描き足す区間・間を埋める区間・閉じる区間は描いた区間（`sk`は`Dk-1`→`Dk`）。ツールの種類（`tool`）がペンなら`drawn`の区間の値そのまま（`segmentSpecsOf`。求め直さない）、
 * 曲線のツールなら描いた線の点`D0..Dn`だけから`drawnCurveSegments`で求めた`'bezier'`の値。相手の線の区間は変えない。
 * 区間の指定の向きの決まり（ここに集める）：つなぐ端点から描いた線を外へたどる向きに並べ（描き終えの側から足すときは並びを逆にして各区間を`reverseSegmentSpec`で逆向きにする）、
 * 結果のパスの並びの向きに合わせる（結果のパスの先頭の側へ足す・閉じる区間・間を埋める区間は`reverseSegmentSpec`で逆にする。`extendWithPoints`・`toPathDirection`）。
 * `tool`を省いた（`undefined`）ときは、区間の種類を作成途中の線から読む（開いたまま終えたときは`drawn`に終えた線＝点2つなら区間の種類を持たない`Line`を渡すため、呼び出し側が作成途中の線を`drawnKindSource`に渡す。
 * `'line'`なら直線の区間、それ以外なら曲線のツールとして求め直す）。`tool`がツールの種類の値でない（`undefined`以外）ときは`null`。
 * @param {Array<Object>} shapes 重なり順（奥が先）の図形の配列
 * @param {Object} drawn 作成途中の線（頂点2つ以上の直線か開いたパス。`toJSON().points`の先頭＝描き始めの点、末尾＝描き終えの点、間＝打った途中の点）
 * @param {EndpointRef|null} startSnap 描き始めの点が吸い付いた端点。吸い付いていなければnull（`undefined`は渡さない前提で、未対応）
 * @param {EndpointRef|null} endSnap 描き終えの点が吸い付いた端点。吸い付いていなければnull（`undefined`は渡さない前提で、未対応）
 * @param {number} tolerance ワールド座標の許容距離（長さ）
 * @param {Object} [drawnKindSource] `tool`を省いたときだけ、直線の区間か曲線のツールかを読む作成途中の線（`toJSON()`を持つ直線か開いたパス）。省くと`drawn`
 * @param {string} [tool] ツールの種類（`DRAWN_LINE_TOOL`の値）。省くと上のとおり区間の種類から読む
 * @returns {JoinPlan|null} 両方nullの場合、図形が無い・結合できる線でない場合、何も起きない場合、ツールの種類が不明な場合はnull
 */
export function planDrawnLineJoin(shapes, drawn, startSnap, endSnap, tolerance, drawnKindSource = drawn, tool = undefined) {
    if (startSnap === null && endSnap === null) return null;
    const drawnData = drawn.toJSON();
    const mode = resolveDrawnToolMode(drawnKindSource.toJSON(), tool);
    if (mode === null) return null;
    const drawnPoints = drawnData.points;
    const specs = mode.keepSpecs ? segmentSpecsOf(drawnData) : drawnSegmentSpecs(drawnPoints, false, mode.kind);
    const interior = drawnPoints.slice(1, -1);
    if (startSnap !== null && endSnap !== null) {
        if (startSnap.shapeId === endSnap.shapeId) {
            if (startSnap.end === endSnap.end) return null;
            if (interior.length === 0) return planCloseOf(shapes, startSnap.shapeId, tolerance, toPathDirection(specs[0], startSnap.end));
            return planCloseWithPoints(shapes, startSnap, interior, tolerance, specs);
        }
        if (interior.length === 0) {
            const baseIsStart = indexOfShape(shapes, startSnap.shapeId) < indexOfShape(shapes, endSnap.shapeId);
            const [base, outward] = baseIsStart ? [startSnap, specs[0]] : [endSnap, reverseSegmentSpec(specs[0])];
            return planJoinAt(shapes, startSnap, endSnap, tolerance, toPathDirection(outward, base.end));
        }
        return planJoinWithPoints(shapes, startSnap, endSnap, interior, tolerance, specs);
    }
    const snap = startSnap !== null ? startSnap : endSnap;
    const i = indexOfShape(shapes, snap.shapeId);
    if (i < 0) return null;
    const points = startSnap !== null ? drawnPoints.slice(1) : drawnPoints.slice(0, -1).reverse();
    const outwardSpecs = startSnap !== null ? specs : reverseSpecs(specs);
    const path = extendWithPoints(shapes[i], snap.end, points, outwardSpecs, tolerance);
    if (path === null) return null;
    return { path, targetId: shapes[i].id, keepId: true, removeIds: [] };
}

/**
 * 頂点の並びから直線かパスを作る（非公開。直線とパスの作り分けの唯一の箇所）。
 * 作り分けは`ShapeFactory`の入口にしない。使うのは`edit/EndpointSnapper`だけで、`PathJoinRules`は`EndpointSnapper`がすでにimportしているため。`ShapeFactory`へ入口を足すと`edit/`から`core/ShapeFactory`へのimportの例外が増えるか、`VectorModel`が点の並びを読む（図形固有の構造を知る）ことになる。
 * ここに置くと、閉じたパスの頂点数の下限・結合できる線の判定・描き足しの組み立てを同じファイルで共有でき、二重定義を避けられる。
 * 線の位置は渡さない（基準の線は開いた線で線の位置を持たず、結果は中央。既存の線を閉じた結果も中央）。
 * 線の端・角は作成途中の線の値（`data`の`strokeCapJoinEntry`）。置き換えで`VectorModel.replaceDraft`が直前に使った値を当て直す。
 * グラデーションは作成途中の線の値（`data.fillGradient`）。置き換えで`VectorModel.replaceDraft`が`null`を当てる。
 * `closed`が偽で頂点が`LINE_POINT_COUNT`個で`allowLine`が真なら`Line`（区間の指定によらない）、それ以外は区間が`segments`の`Path`。`allowLine`はツールの種類の表（`resolveDrawnToolMode`の`line`）から受ける。頂点数の検証はしない（呼び出し側が下限を満たす値を渡す）。
 * @param {Array<{x: number, y: number}>} points 頂点の並び
 * @param {boolean} closed 閉じたパスか
 * @param {{strokeColor: *, strokeWidth: *, fillColor: *}} data 色・太さ・塗りの元（`toJSON()`の値）
 * @param {Array<string|Object>} segments `Path`にするときの区間の指定の並び（`Line`になるときは使わない）
 * @param {boolean} allowLine 頂点2つの開いた線を`Line`にしてよいか（ツールの種類の表の`line`）
 * @returns {Line|Path} 新しいインスタンス（idはnull）
 */
function buildLineOrPath(points, closed, data, segments, allowLine) {
    if (allowLine && !closed && points.length === LINE_POINT_COUNT) {
        const [p0, p1] = points;
        return new Line(p0.x, p0.y, p1.x, p1.y, data.strokeColor, data.strokeWidth, data.fillColor, strokeCapJoinEntry(data), data.fillGradient);
    }
    return new Path(points, closed, data.strokeColor, data.strokeWidth, data.fillColor, segments, undefined, strokeCapJoinEntry(data), data.fillGradient);
}

/**
 * 点を通る曲線の区間の引っ張る点を、頂点の並びから求める（非公開）。
 * 作成途中の見た目と引き終えた形を作るためだけに使う式で、ほかでは使わない（`ShapeGeometry`の式は呼ばない。旧版の知識を図形クラス・規則に残さない）。
 * 角の印は持たない。一様なCatmull-Romを3次ベジェに直した式：区間`Pk→Pk+1`（`a`→`b`）で`control1 = a + (b - 前) / 6`・`control2 = b - (次 - a) / 6`。
 * `前`は前の区間の始点の頂点、`次`は次の区間の終点の頂点。前・次が無い端は折り返した仮の点（`前 = 2a - b`・`次 = 2b - a`）。
 * 閉じたときは1周を折り返して求める（始点・終点の両側にも隣の頂点がある）。区間が1つだけなら両側が仮の点で、引っ張る点は区間を3等分する点（直線と同じ形）。
 * 打った点の間隔が大きく違うと膨らむ・小さな輪ができることがあるのは式の性質（許容）。引数を書き換えず、結果は呼び出しごとに新しいオブジェクト。
 * @param {Array<{x: number, y: number}>} points 頂点の並び（開いた線は2つ以上、閉じたときは3つ以上を想定。検証しない）
 * @param {boolean} closed 閉じたパスか
 * @returns {Array<{kind: string, control1: {x: number, y: number}, control2: {x: number, y: number}}>} 区間ごとの区間の値（要素数は開いた線`points.length - 1`・閉じたパス`points.length`）
 */
function drawnCurveSegments(points, closed) {
    const n = points.length;
    const m = closed ? n : n - 1;
    return Array.from({ length: m }, (_, i) => {
        const a = points[i];
        const b = points[(i + 1) % n];
        const prevIndex = closed ? (i - 1 + m) % m : i - 1;
        const q0 = prevIndex >= 0 && prevIndex !== i
            ? points[prevIndex]
            : { x: 2 * a.x - b.x, y: 2 * a.y - b.y };
        const nextIndex = closed ? (i + 1) % m : i + 1;
        const q3 = nextIndex < m && nextIndex !== i
            ? points[(nextIndex + 1) % n]
            : { x: 2 * b.x - a.x, y: 2 * b.y - a.y };
        return {
            kind: SEGMENT_KIND_BEZIER,
            control1: { x: a.x + (b.x - q0.x) / 6, y: a.y + (b.y - q0.y) / 6 },
            control2: { x: b.x - (q3.x - a.x) / 6, y: b.y - (q3.y - a.y) / 6 }
        };
    });
}

/**
 * 作成途中の線・描いた線の頂点の並びから、区間の指定の並びを作る（非公開）。
 * `kind`が`SEGMENT_KIND_LINE`なら直線の区間だけ、それ以外（`SEGMENT_KIND_BEZIER`＝曲線のツール）なら`drawnCurveSegments`の値。
 * 作成途中の線・描いた線の区間の求め方の唯一の箇所（`buildDrawnDraft`・`buildFinishedDrawnLine`・`moveDrawnTip`・`planDrawnLineJoin`が使う）。
 * @param {Array<{x: number, y: number}>} points 頂点の並び
 * @param {boolean} closed 閉じたパスか
 * @param {string} kind 作成途中の線の区間の種類（`drawnSegmentKind`の値）
 * @returns {Array<string|Object>} 区間の指定の並び（新しい配列。要素数は開いた線`points.length - 1`・閉じたパス`points.length`）
 */
function drawnSegmentSpecs(points, closed, kind) {
    if (kind === SEGMENT_KIND_LINE) {
        return Array.from({ length: Math.max(closed ? points.length : points.length - 1, 0) }, () => SEGMENT_KIND_LINE);
    }
    return drawnCurveSegments(points, closed);
}

/**
 * 作成途中の線の図形データから、`tool`を省いたときの区間の種類を読む（非公開。`resolveDrawnToolMode`だけが呼ぶ）。
 * `segmentKindsOf`の最後の要素（直線は直線の区間1つとして扱う規則は`segmentKindsOf`に任せる）。`'line'`＝直線の区間、それ以外（`'bezier'`）＝曲線のツールとして求め直す。
 * 値そのもの（引っ張る点）は読まない。
 * @param {{type?: string, segments?: Array<{kind: string}>}} data 作成途中の線の`toJSON()`の値
 * @returns {string} 区間の種類
 */
function drawnSegmentKind(data) {
    const kinds = segmentKindsOf(data);
    return kinds[kinds.length - 1];
}

/**
 * ツールの種類の表の1行（非公開）。`resolveDrawnToolMode`の結果。
 * @typedef {Object} DrawnToolMode
 * @property {boolean} keepSpecs 真なら作成途中の線の区間の値をそのまま使う（求め直さない。ペン）。偽なら`kind`と打った点から求める
 * @property {string} kind `keepSpecs`が偽のときの区間の種類（`SEGMENT_KIND_LINE`＝直線の区間だけ、`SEGMENT_KIND_BEZIER`＝`drawnCurveSegments`で求め直す）。`keepSpecs`が真のときは使わない
 * @property {boolean} line 頂点2つの開いた線を`Line`にしてよいか
 */

/**
 * ツールの種類の表（非公開。ペンと曲線のツールを見分ける唯一の箇所。`InputTracker`・`EndpointSnapper`はツールの種類を不透明な値として渡すだけで解釈しない）。
 * 続けて引く線のツールの種類を足すときは、`DRAWN_LINE_TOOL`・`isDrawnLineTool`とこの表の行を足す。
 *   - `'pen'`：作成途中の線の区間の値をそのまま使う（求め直さない）。開いたまま点2つでもパス。
 *     作成途中の線の形は、点`[P0..Pn, T]`（`P0..Pn`＝打った点、`T`＝付いてくる線の先）・区間`[s1..sn, t]`（`t`＝`Pn→T`の付いてくる線の区間）。
 *     `Pn`の出る側のヒゲは`t`の`control1`（`t`が`'bezier'`のとき）、入る側は`sn`の`control2`。
 *   - `'curve'`：区間の引っ張る点を打った点の並びから`drawnCurveSegments`で毎回求め直す。開いたまま点2つなら`Line`。
 *     求め直しは表の結果が曲線のツールのときだけ当てる。
 *   - `undefined`（ツールの種類を省いた）：作成途中の線の最後の区間の種類から読む（`'line'`なら直線の区間、それ以外は曲線のツール。点2つなら`Line`）。
 *   - それ以外の値：`null`（続けて引く線の操作は計画なし）。
 * @param {{type?: string, segments?: Array<{kind: string}>}} data 作成途中の線の`toJSON()`の値（`tool`を省いたときだけ読む）
 * @param {string|undefined} tool ツールの種類（`DRAWN_LINE_TOOL`の値、または`undefined`）
 * @returns {DrawnToolMode|null} 表の行。ツールの種類でない値なら`null`
 */
function resolveDrawnToolMode(data, tool) {
    if (tool === DRAWN_LINE_TOOL.PEN) return { keepSpecs: true, kind: SEGMENT_KIND_LINE, line: false };
    if (tool === DRAWN_LINE_TOOL.CURVE) return { keepSpecs: false, kind: SEGMENT_KIND_BEZIER, line: true };
    if (tool === undefined) return { keepSpecs: false, kind: drawnSegmentKind(data), line: true };
    return null;
}

/**
 * ペンで描き始めた作成途中の線を作る（頂点2つ・`'line'`の区間1つの開いた`Path`）。
 * 色・太さ・塗りは`Path`の既定（`VectorModel.startDraft`が直前に使った値を当てる）。対応表へはまだつながない。
 * @param {number} x1 始点のX座標（ワールド座標）
 * @param {number} y1 始点のY座標
 * @param {number} x2 終点のX座標
 * @param {number} y2 終点のY座標
 * @returns {Path} 新しい開いたパス（idはnull）
 */
export function createPenDraft(x1, y1, x2, y2) {
    return new Path([{ x: x1, y: y1 }, { x: x2, y: y2 }], false, undefined, undefined, undefined, [SEGMENT_KIND_LINE]);
}

/**
 * 曲線のツールで描き始めた作成途中の線を作る（頂点2つ・`'bezier'`の区間1つの開いたパス）。引っ張る点は`drawnCurveSegments`で求める。
 * 使う側は`ShapeFactory`の`'curve'`の`create`だけ。`buildLineOrPath`のJSDocの「作り分けは`ShapeFactory`の入口にしない」は直線とパスの作り分けの話で、
 * 描き始めの曲線の作成途中はこの口で作る（種別の対応づけは`ShapeFactory`の対応表に閉じる）。色・太さ・塗りは`Path`の既定（`VectorModel.startDraft`が直前に使った値を当てる）。
 * @param {number} x1 始点のX座標（ワールド座標）
 * @param {number} y1 始点のY座標
 * @param {number} x2 終点のX座標
 * @param {number} y2 終点のY座標
 * @returns {Path} 新しい開いたパス（idはnull）
 */
export function createDrawnCurve(x1, y1, x2, y2) {
    const points = [{ x: x1, y: y1 }, { x: x2, y: y2 }];
    return new Path(points, false, undefined, undefined, undefined, drawnCurveSegments(points, false));
}

/**
 * 区間の指定の値を写す（非公開）。区間の値（`kind`と引っ張る点を持つオブジェクト）は引っ張る点も写し、種類の文字列はそのまま返す。ペンの作成途中の線が元の線と値を共有しないために使う。
 * @param {string|Object} spec 区間の指定
 * @returns {string|Object} 写した区間の指定
 */
function copySegmentSpec(spec) {
    if (typeof spec === 'string') return spec;
    const copy = { kind: spec.kind };
    if (spec.control1 !== undefined) copy.control1 = { x: spec.control1.x, y: spec.control1.y };
    if (spec.control2 !== undefined) copy.control2 = { x: spec.control2.x, y: spec.control2.y };
    return copy;
}

/**
 * 作成途中の線を組み立てる（非公開）。ペン（`mode.keepSpecs`）は渡された区間の指定をそのまま使い、常に開いた`Path`（点2つでも`Line`にしない）。
 * それ以外は、区間の種類が`SEGMENT_KIND_LINE`なら`buildLineOrPath`へ任せる（頂点2つなら`Line`）。
 * `'bezier'`（曲線のツール）は頂点の数によらず区間が`drawnCurveSegments`の開いた`Path`（点が1つに戻っても曲線のツールの線であることを失わないため。引っ張る点は頂点の並びから毎回求め直す）。
 * 線の位置は渡さない（作成途中は開いた線で中央。始点に戻って閉じた線は`VectorModel.replaceDraft`が直前に使った値を当てる）。
 * 線の端・角は作成途中の線の値を受け継ぐ（`strokeCapJoinEntry`。置き換えで`VectorModel.replaceDraft`が直前に使った値を当て直す）。
 * グラデーションは作成途中の線の値。置き換えで`VectorModel.replaceDraft`が`null`を当てる。
 * 直線とパスの作り分けの規則そのものは持たない。作成途中の線の区間は描いた区間の値だけ（点の種類は持たない）。
 * @param {Array<{x: number, y: number}>} points 頂点の並び
 * @param {{strokeColor: *, strokeWidth: *, fillColor: *}} data 色・太さ・塗りの元
 * @param {DrawnToolMode} mode ツールの種類の表の行
 * @param {Array<string|Object>} penSpecs `mode.keepSpecs`が真のときの区間の指定の並び（`points.length - 1`個）。偽のときは使わない
 * @returns {Line|Path} 新しいインスタンス（idはnull）
 */
function buildDrawnDraft(points, data, mode, penSpecs) {
    const segments = mode.keepSpecs ? penSpecs : drawnSegmentSpecs(points, false, mode.kind);
    if (!mode.keepSpecs && mode.kind === SEGMENT_KIND_LINE) return buildLineOrPath(points, false, data, segments, mode.line);
    return new Path(points, false, data.strokeColor, data.strokeWidth, data.fillColor, segments, undefined, strokeCapJoinEntry(data), data.fillGradient);
}

/**
 * 付いてくる線の先（末尾の頂点）を`point`へ動かした作成途中の線を作る。
 * ペンは`T`を動かし、付いてくる線の区間`t`が`'bezier'`ならその`control2`を`T`にする（`control1`は保つ）。ほかの区間は変えない。
 * 曲線のツールなら引っ張る点を毎回求め直す（最後の2区間の曲がりが変わる）。ツールの種類を省いたときは区間の種類から読む（直線の区間なら末尾の頂点を動かすだけ）。
 * 作成途中の線の約束・引数を書き換えないこと・共有しないことは`addDrawnPoint`と同じ。スタイルは`drawn`のもの。
 * @param {Object} drawn 作成途中の線
 * @param {{x: number, y: number}} point 付いてくる線の先の新しい座標（ワールド座標）
 * @param {string} [tool] ツールの種類（`DRAWN_LINE_TOOL`の値）。省くと作成途中の線の区間の種類から読む
 * @returns {Line|Path|null} 組み立て直した作成途中の線（idはnull。ペンは常に`Path`、曲線のツールは頂点2つで`Path`）。続けて引く線の形でない・ツールの種類が不明ならnull
 */
export function moveDrawnTip(drawn, point, tool = undefined) {
    if (!isDrawnLineShape(drawn)) return null;
    const data = drawn.toJSON();
    const mode = resolveDrawnToolMode(data, tool);
    if (mode === null) return null;
    const points = data.points.map((p) => ({ x: p.x, y: p.y }));
    points[points.length - 1] = { x: point.x, y: point.y };
    let specs = null;
    if (mode.keepSpecs) {
        specs = segmentSpecsOf(data).map(copySegmentSpec);
        const last = specs[specs.length - 1];
        if (typeof last !== 'string' && last.kind === SEGMENT_KIND_BEZIER) {
            specs[specs.length - 1] = { kind: last.kind, control1: last.control1, control2: { x: point.x, y: point.y } };
        }
    }
    return buildDrawnDraft(points, data, mode, specs);
}

/**
 * 点を打った作成途中の線を作る。頂点は`drawn`の頂点＋末尾の頂点（付いてくる線の先）の写し。
 * 作成途中の線の約束：`drawn`は続けて引く線の形（`isDrawnLineShape`）で、`toJSON().points`は打った点（先頭＝始点）＋付いてくる線の先（末尾）。
 * `drawn`を書き換えず、結果は`drawn`と配列・頂点を共有しない。スタイルは`drawn`のもの。
 * ペンは今の付いてくる線の区間`t`がそのまま新しい打った点の区間になり、新しい`t`は`'line'`。曲線のツールなら引っ張る点は点を打つたびに前の区間も含めて求め直す。
 * @param {Object} drawn 作成途中の線
 * @param {string} [tool] ツールの種類（`DRAWN_LINE_TOOL`の値）。省くと作成途中の線の区間の種類から読む
 * @returns {Path|null} 常に開いたパス（頂点3つ以上。idはnull）。続けて引く線の形でない・ツールの種類が不明ならnull
 */
export function addDrawnPoint(drawn, tool = undefined) {
    if (!isDrawnLineShape(drawn)) return null;
    const data = drawn.toJSON();
    const mode = resolveDrawnToolMode(data, tool);
    if (mode === null) return null;
    const points = data.points.map((p) => ({ x: p.x, y: p.y }));
    const tip = points[points.length - 1];
    points.push({ x: tip.x, y: tip.y });
    const specs = mode.keepSpecs ? segmentSpecsOf(data).map(copySegmentSpec).concat([SEGMENT_KIND_LINE]) : null;
    return buildDrawnDraft(points, data, mode, specs);
}

/**
 * 最後の点を消した作成途中の線を作る。頂点のうち最後の点（末尾から2番目）を除き、付いてくる線の先は残す。
 * 作成途中の線の約束・引数を書き換えないこと・共有しないことは`addDrawnPoint`と同じ。スタイルは`drawn`のもの。
 * ペンは最後の点`Pn`・その手前の区間`sn`・付いてくる線の区間`t`を除き、新しい`t`は`sn`が`'bezier'`なら`{ bezier, control1: sn.control1, control2: T }`
 * （前の点の出る側のヒゲを戻す）、そうでなければ`'line'`。
 * @param {Object} drawn 作成途中の線
 * @param {string} [tool] ツールの種類（`DRAWN_LINE_TOOL`の値）。省くと作成途中の線の区間の種類から読む
 * @returns {Line|Path|null} 直線の区間なら残りが2つで`Line`、3つ以上で開いた`Path`。ペン・曲線のツールなら常に開いた`Path`（idはnull）。続けて引く線の形でない・頂点が2つ以下（打った点が始点だけ）・ツールの種類が不明ならnull
 */
export function removeLastDrawnPoint(drawn, tool = undefined) {
    if (!isDrawnLineShape(drawn)) return null;
    const data = drawn.toJSON();
    const mode = resolveDrawnToolMode(data, tool);
    if (mode === null) return null;
    if (data.points.length <= LINE_POINT_COUNT) return null;
    const points = data.points.map((p) => ({ x: p.x, y: p.y }));
    points.splice(points.length - 2, 1);
    let specs = null;
    if (mode.keepSpecs) {
        const old = segmentSpecsOf(data).map(copySegmentSpec);
        const sn = old[old.length - 2];
        const tip = points[points.length - 1];
        const t = typeof sn !== 'string' && sn.kind === SEGMENT_KIND_BEZIER
            ? { kind: SEGMENT_KIND_BEZIER, control1: sn.control1, control2: { x: tip.x, y: tip.y } }
            : SEGMENT_KIND_LINE;
        specs = old.slice(0, -2).concat([t]);
    }
    return buildDrawnDraft(points, data, mode, specs);
}

/**
 * 終えた線を作る。打った点（頂点の末尾＝付いてくる線の先を除いた並び）から組み立てる。
 * 作成途中の線の約束・引数を書き換えないこと・共有しないことは`addDrawnPoint`と同じ。スタイルは`drawn`のもの。
 * ペンは区間の値をそのまま使い（付いてくる線の区間`t`を除く）、開いたまま点2つでもパス。閉じるときの閉じる区間（`Pn→P0`）は`t`が`'bezier'`なら
 * `{ bezier, control1: t.control1, control2: P0 }`、そうでなければ`'line'`。
 * 曲線のツールは区間を打った点だけから求め直す（`drawnCurveSegments`。付いてくる線の先は含めない）。点2つで開いたまま終えた線は`Line`になる（データ上は直線）。
 * ツールの種類を省いたときは、区間の種類が直線の区間なら直線の区間（点2つで`Line`）、それ以外は曲線のツールとして求め直す。
 * 閉じて終えるとき、曲線のツールなら閉じたパスは1周を折り返して求める（始点のところもなめらかになる）。このため、始点へ吸い付いている間の形と閉じた後の形は始点付近で少し変わる。
 * @param {Object} drawn 作成途中の線
 * @param {boolean} [closed=false] 閉じて終えるか
 * @param {string} [tool] ツールの種類（`DRAWN_LINE_TOOL`の値）。省くと作成途中の線の区間の種類から読む
 * @returns {Line|Path|null} 開いたまま：打った点が2つ未満でnull・2つで`Line`（ペンは`Path`）・3つ以上で開いた`Path`。閉じて：打った点が`CLOSED_MIN_POINTS`未満でnull、それ以外は閉じた`Path`（始点を重ねて足さない）。続けて引く線の形でない・ツールの種類が不明ならnull（idはnull）
 */
export function buildFinishedDrawnLine(drawn, closed = false, tool = undefined) {
    if (!isDrawnLineShape(drawn)) return null;
    const data = drawn.toJSON();
    const mode = resolveDrawnToolMode(data, tool);
    if (mode === null) return null;
    const points = data.points.slice(0, -1).map((p) => ({ x: p.x, y: p.y }));
    if (closed) {
        if (points.length < CLOSED_MIN_POINTS) return null;
        return buildLineOrPath(points, true, data, closedSegmentSpecs(data, points, mode), mode.line);
    }
    if (points.length < LINE_POINT_COUNT) return null;
    const segments = mode.keepSpecs ? segmentSpecsOf(data).slice(0, -1).map(copySegmentSpec) : drawnSegmentSpecs(points, false, mode.kind);
    return buildLineOrPath(points, false, data, segments, mode.line);
}

/**
 * 閉じて終える線の区間の指定の並びを作る（非公開。`buildFinishedDrawnLine`が使う）。
 * ペンは打った点の区間の値をそのまま使い、閉じる区間は付いてくる線の区間`t`が`'bezier'`なら`{ bezier, control1: t.control1, control2: P0 }`、そうでなければ`'line'`。
 * それ以外は打った点から求める（`drawnSegmentSpecs`）。
 * @param {{segments?: Array<Object>, type?: string}} data 作成途中の線の`toJSON()`の値
 * @param {Array<{x: number, y: number}>} points 打った点の並び（付いてくる線の先を除く）
 * @param {DrawnToolMode} mode ツールの種類の表の行
 * @returns {Array<string|Object>} 区間の指定の並び（`points.length`個）
 */
function closedSegmentSpecs(data, points, mode) {
    if (!mode.keepSpecs) return drawnSegmentSpecs(points, true, mode.kind);
    const specs = segmentSpecsOf(data).map(copySegmentSpec);
    const t = specs.pop();
    const first = points[0];
    const closing = typeof t !== 'string' && t.kind === SEGMENT_KIND_BEZIER
        ? { kind: SEGMENT_KIND_BEZIER, control1: t.control1, control2: { x: first.x, y: first.y } }
        : SEGMENT_KIND_LINE;
    return specs.concat([closing]);
}

/**
 * 作成途中の線の最後の点（頂点の末尾から2番目）を返す。`drawn`を書き換えない。
 * @param {Object} drawn 作成途中の線
 * @returns {{x: number, y: number}|null} 最後の点の新しい座標。続けて引く線の形でない・頂点が2つ未満ならnull
 */
export function getLastDrawnPoint(drawn) {
    if (!isDrawnLineShape(drawn)) return null;
    const points = drawn.toJSON().points;
    if (points.length < LINE_POINT_COUNT) return null;
    const p = points[points.length - 2];
    return { x: p.x, y: p.y };
}

/**
 * 付いてくる線の先（末尾の頂点）が最後の点と重なるか。距離が`tolerance`以下（ちょうどを含む）なら真。
 * 「最後の点をもう1回クリック」の判定の唯一の箇所（`JOIN_TOLERANCE_SCREEN_PX`のワールド座標への換算は呼び出し側が行う）。`drawn`を書き換えない。
 * 許容距離は画面上のpxなので、打った点の間隔が狭いまま表示を縮小すると、点を打つつもりのクリックが「最後の点と重なる」と判定されて終えることがある。
 * @param {Object} drawn 作成途中の線
 * @param {number} tolerance ワールド座標の許容距離（長さ）
 * @returns {boolean} 重なっていれば真。続けて引く線の形でない・頂点が2つ未満なら偽
 */
export function isOnLastDrawnPoint(drawn, tolerance) {
    if (!isDrawnLineShape(drawn)) return false;
    const points = drawn.toJSON().points;
    if (points.length < LINE_POINT_COUNT) return false;
    const last = points[points.length - 2];
    const tip = points[points.length - 1];
    return Math.hypot(tip.x - last.x, tip.y - last.y) <= tolerance;
}

/**
 * 作成途中の線を閉じて終えられるか。打った点（頂点数`- 1`）が`CLOSED_MIN_POINTS`以上なら真。
 * 始点への吸い付きが働く条件の唯一の箇所。`drawn`を書き換えない。
 * @param {Object} drawn 作成途中の線
 * @returns {boolean} 閉じて終えられれば真。続けて引く線の形でなければ偽
 */
export function canCloseDrawnLine(drawn) {
    if (!isDrawnLineShape(drawn)) return false;
    return drawn.toJSON().points.length - 1 >= CLOSED_MIN_POINTS;
}

/**
 * 端点のハンドルをドラッグして別の端点に吸い付いたまま離したときの計画を作る。
 * ドラッグした頂点はもう一方の端点（`snap`）の座標に置かれている前提で、
 * 同じ線の別の端点なら`buildClosedPath`が距離0でまとめて閉じる（元のidと位置を保つ）。
 * 別の線なら基準＝`shapes`で奥の方として結合する（新しいid）。同じ端点・`snap`なしは何も起きない。
 * 弧の自分の端点どうしでも閉じたパスの計画を返すが、弧は頂点のハンドルを持たず`resolveEndpointHandle`が`null`を返すため、実際の操作では起きない。
 * ドラッグした頂点は吸い付いた端点の座標にあり端点が重なっているため、間を埋める区間はできない（形式上、既定の種類`JOIN_GAP_SEGMENT_KIND`を渡す）。区間の種類は元の区間の種類を保つ。
 * @param {Array<Object>} shapes 重なり順（奥が先）の図形の配列
 * @param {EndpointRef} dragged ドラッグしていた端点
 * @param {EndpointRef|null|undefined} snap 吸い付いた端点。無ければnull（`undefined`もnullとして扱い、何も起きない）
 * @param {number} tolerance ワールド座標の許容距離（長さ）
 * @returns {JoinPlan|null} 図形が無い・結合できる線でない・結果が作れない場合、何も起きない場合はnull
 */
export function planEndpointDragJoin(shapes, dragged, snap, tolerance) {
    if (snap === null || snap === undefined) return null;
    if (snap.shapeId === dragged.shapeId) {
        if (snap.end === dragged.end) return null;
        return planCloseOf(shapes, dragged.shapeId, tolerance, JOIN_GAP_SEGMENT_KIND);
    }
    return planJoinAt(shapes, dragged, snap, tolerance, JOIN_GAP_SEGMENT_KIND);
}

/**
 * 選択中の図形から結合の計画を作る。
 * 'close'は`shapes[0]`を閉じて同じidを保つ。'join'は`shapes[0]`（奥＝A）の位置に新しいidで結果を置き、`shapes[1]`を除く。
 * idは不透明な値として読み写すだけで、形式を解釈しない。間を埋める区間・閉じる区間は直線（元の区間の種類は保つ）。
 * @param {Array<Object>} shapes 選択集合の図形を重なり順（奥が先）で並べた配列
 * @param {number} tolerance ワールド座標の許容距離（長さ）
 * @returns {JoinPlan|null} 結合できない、または結果が作れない場合はnull
 */
export function planJoin(shapes, tolerance) {
    const kind = classifyJoin(shapes);
    if (kind === 'close') {
        const path = buildClosedPath(shapes[0], tolerance);
        if (path === null) return null;
        return { path, targetId: shapes[0].id, keepId: true, removeIds: [] };
    }
    if (kind === 'join') {
        const path = buildJoinedPath(shapes[0], shapes[1], tolerance);
        if (path === null) return null;
        return { path, targetId: shapes[0].id, keepId: false, removeIds: [shapes[1].id] };
    }
    return null;
}
