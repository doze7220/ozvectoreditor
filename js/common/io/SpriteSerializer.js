/**
 * 責務: スプライトデータ形式（書き出し形式）の定義と判別（識別子・版）、および図形一式からのスプライトデータ（描画要素・外枠・作業データ`source`。複合パスは描く単位ごとに描画要素`compoundPath`1つ、不透明度が100%未満のフォルダは`group`、切り抜きのフォルダは`clip`）の組み立て・JSON文字列化、外枠（線を含む・線を含まない）の照会を担う。
 * DOMに依存しない。
 */
import { DocumentSerializer } from './DocumentSerializer.js';
import { toItems } from '../core/ItemTreeRules.js';
import { collectShapeOpacities, listGroupOpacityLayers } from '../core/ShapeOpacityRules.js';
import { listVisibleShapes } from '../core/ItemStateRules.js';
import { listClipLayers } from '../core/ClipGroupRules.js';
import { buildDrawUnits, listCompoundPaths, DRAW_UNIT_KIND } from '../core/CompoundPathRules.js';
import { listStrokeTipPoints } from './StrokeTipGeometry.js';

/**
 * スプライトデータ形式の識別子。スプライトデータ最上位の`format`に格納する（作業データの識別子とは別の値）。
 * @type {string}
 */
const SPRITE_FORMAT = 'oz-vector-editor-sprite';

/**
 * スプライトデータ形式（書き出し形式）の現行版番号（唯一の定義箇所）。作業データの版とは別。
 * 版3以降は、曲線のパスの描画要素`bezierPath`を持つ（古い読み手は未知の`kind`として描かず正しく描けないため、版を分けている）。
 * 版4以降は、描画要素`ellipse`に回転の角度`rotation`（ラジアン）を持つ（版3の読み手は未知のキーとして無視すると回した楕円を正しく描けないため、版を分けている）。
 * 版5以降は、複合パスの描画要素`compoundPath`を持つ（古い読み手は未知の`kind`として描かず正しく描けないため、版を分けている）。
 * 版6以降は、閉じた要素と`compoundPath`に線の位置`strokePosition`（`'inside'`・`'outside'`）を、全要素に線の端`strokeCap`（`'round'`・`'square'`）・線の角`strokeJoin`（`'round'`・`'bevel'`）を持つ（古い読み手は未知のキーとして無視すると線を中央・切り落とし・とがった角で描き、見た目と外枠が変わるため、版を分けている）。
 * 版6は塗る要素（`fillColor`が文字列）が塗りのグラデーション`fillGradient`を持てる（版は上げない。古い読み手は未知のキーとして無視し`fillColor`の単色で描く）。
 * 版7以降は、図形1つの描画要素（`compoundPath`以外）が、効く不透明度が100未満のときだけ`opacity`（0〜99の整数）と`layerBounds`（その要素の線を含む外枠）を持つ（古い読み手は未知のキーとして無視すると濃く描き、見た目が変わるため、版を分けている。`checkFormat`は版1〜現行版を受理する）。
 * 版8以降は、開いた要素（`closed`が`true`でない`polyline`・`bezierPath`・`ellipse`）も`fillColor`が文字列なら塗る（始点と終点を結んだ形の内側。結んだ所に線は描かない）。今までは開いた要素の`fillColor`は常に`null`で、古い読み手は開いた要素を塗らないため、版を分けている。
 * 版7は、不透明度が100%未満のフォルダを描画要素`group`（中の要素を`elements`に入れ子で持つ）で表す。版7をエンジンへ渡す前に足したため版は分けない（古い読み手は未知の`kind`として`group`を描かない）。
 * 版7は、効いている切り抜きのフォルダを描画要素`clip`（`base`・`outlines`・`elements`）で表す。版7をエンジンへ渡す前に足したため版は分けない（古い読み手は未知の`kind`として`clip`を描かない）。
 * `source`（作業データ）と描画要素の`id`の有無では版を変えない（描く処理・`bounds`は`source`を読まず、`checkFormat`も`source`を見ない。描画要素は`id`を持たず、`DrawElementReader`は`id`を読まない。`source`のキーが無いスプライトデータは`FileContentReader`が`elements`から読む）。
 * 版を上げる基準: エンジンが読む部分（`format`・`formatVersion`・`bounds`・`elements`の形と意味、JSのexportの形）が変わったとき（項目の追加で、古い読み手が未知の項目として無視すると正しく描けなくなる場合を含む）。読む側が使っていない項目を外すだけなら上げない。
 * 作業データの版（`source.version`。`DocumentSerializer`）だけが上がる変更では本版を上げない（エンジンは`source`を読まないため、エンジンへの連絡票も要らない）。本版を上げるとき・JSのexportの形や`draw`の約束を変えるときは、エンジンへ連絡票を出す。
 * 新しい区間の種類で`bezierPath`でも表せなくなるときは、新しい描画要素の`kind`と本版を上げるかの判断（エンジンへの連絡票）が要る。
 * @type {number}
 */
const SPRITE_FORMAT_VERSION = 8;

/**
 * 線の太さの既定値（px）。`strokeWidth`が正の有限の数値でない要素はこの値として扱う（唯一の定義箇所。`CodeExporter`が埋め込みに使う）。
 * @type {number}
 */
export const DEFAULT_STROKE_WIDTH = 2;

/**
 * 外枠（ワールド座標の最小・最大。`minX ≤ maxX`・`minY ≤ maxY`）。
 * @typedef {Object} SpriteBounds
 * @property {number} minX
 * @property {number} minY
 * @property {number} maxX
 * @property {number} maxY
 */

/**
 * 描画要素（図形1つ分。`compoundPath`は複合パス1つ分）。共通のキーは`kind`・`strokeColor`・`strokeWidth`・`strokePosition`（任意）・`strokeCap`（任意）・`strokeJoin`（任意）・`fillColor`・`fillGradient`（任意。`fillGradient`は各`kind`のキー列の最後）。
 * `kind`ごとの追加のキー: `polyline`＝`points`・`closed`／`bezierPath`＝`points`・`closed`・`segments`／`quadratic`＝`points`／`ellipse`＝`x`・`y`・`radiusX`・`radiusY`・`rotation`・`startAngle`・`endAngle`・`closed`（`rotation`は`ctx.ellipse`の回転の角度。有限の数値でなければ0として扱う）。
 * `bezierPath`の`segments[i]`は`points[i]`→`points[(i + 1) % points.length]`の区間で、直線は`{kind: 'line'}`、3次ベジェは`{kind: 'cubic', control1: {x, y}, control2: {x, y}}`。
 * キー列（図形1つの要素は、さらに最後に`(opacity), (layerBounds)`を持つ。`compoundPath`は持たない）: `polyline`＝`kind, points, closed, strokeColor, strokeWidth, (strokePosition), (strokeCap), (strokeJoin), fillColor, (fillGradient)`／`bezierPath`＝`kind, points, closed, segments, strokeColor, strokeWidth, (strokePosition), (strokeCap), (strokeJoin), fillColor, (fillGradient)`／`quadratic`＝`kind, points, strokeColor, strokeWidth, (strokeCap), (strokeJoin), fillColor`（`fillColor`は常に`null`。線の位置・`fillGradient`を持たない）／`ellipse`＝`kind, x, y, radiusX, radiusY, rotation, startAngle, endAngle, closed, strokeColor, strokeWidth, (strokePosition), (strokeCap), (strokeJoin), fillColor, (fillGradient)`／`compoundPath`＝`kind, outlines, strokeColor, strokeWidth, (strokePosition), (strokeCap), (strokeJoin), fillColor, (fillGradient)`（括弧は任意のキー）。
 * `fillGradient`（版6）: 塗りのグラデーション。値は`{ type: 'linear'|'radial', stops: [{offset: 0, color}, {offset: 1, color}], origin: {x, y}, unitX: {x, y}, unitY: {x, y} }`（キー順もこの順。点`(u, v)`は`origin + u·(unitX − origin) + v·(unitY − origin)`へ写る。正本の形は`shapes/FillGradient.js`）。持つのは`fillColor`が文字列（塗る要素）で、図形の`fillGradient`が`null`でないときだけ（塗りなしの要素は持たない）。`compoundPath`は複合パスのスタイル（一番下の図形の値）で同じ規則（`fillColor`が文字列なら開いた図形でも書く。`outlines`には書かない）。読む側（書き出したJSの`draw`・`DrawElementReader`）は受理しない形・キーなしを`fillColor`の単色として扱う（`readElementFillGradient`）。グラデーションは外枠を変えない。
 * `strokePosition`（版6）: 線を輪郭の内側・外側のどこに引くか。値は`'inside'`・`'outside'`。持つのは閉じた要素（`closed`が`true`の`polyline`・`bezierPath`・`ellipse`）と`compoundPath`で、線の位置が中央でないものだけ（中央と開いた線ではキーを書かない）。読む側（外枠・書き出したJSの`draw`・`DrawElementReader`）は`'inside'`・`'outside'`以外を中央として扱い（`resolveElementStrokePosition`）、`kind`・`closed`は見ない。
 * `strokeCap`・`strokeJoin`（版6）: 線の端（`'round'`・`'square'`）・線の角（`'round'`・`'bevel'`）。全要素（`quadratic`・`compoundPath`を含む）が持ち、効かない形（閉じた図形の端・円・弧・直線・曲線の角）でも値を保つ。初期値（`'butt'`・`'miter'`）のときはキーを書かない。読む側（外枠・書き出したJSの`draw`・`DrawElementReader`）は受理しない値・キーなしを初期値として扱う（`resolveElementStrokeCap`・`resolveElementStrokeJoin`）。
 * `compoundPath`（版5）は複合パス（フォルダの属性`compound`）1つを輪郭を複数持つ要素1つにしたもの。`outlines`は中の図形（見えているもの。描画順）の`toDrawElement()`から`strokeColor`・`strokeWidth`・`strokePosition`・`strokeCap`・`strokeJoin`・`fillColor`・`fillGradient`を除いた輪郭（`kind`と形の項目だけ）の配列で、スタイルは複合パスのスタイル（一番下の図形の値。`fillColor`は開いた図形でも値のまま。線の位置は一番下の図形が内側・外側のときだけ`strokePosition`として持ち、端・角も一番下の図形が初期値でないときだけ`strokeCap`・`strokeJoin`として持つ）。
 * `opacity`・`layerBounds`（版7）: 不透明度（%。0〜99の整数）と、まとめて薄く描くときの画面外のキャンバスの範囲に使う、その要素の線を含む外枠`{minX, minY, maxX, maxY}`（`#computeBounds([要素])`の値。`opacity`を足す前の要素で求める）。この順で各`kind`のキー列の最後（`fillColor`・`fillGradient`の後）に置く。持つのは図形1つの要素（`compoundPath`以外）で、図形の効く不透明度（`ShapeOpacityRules.collectShapeOpacities`。複合パスのフォルダの中の図形は効かない）が100未満のときだけ（100%ではキーを書かない）。`compoundPath`は持たない。最上位の`bounds`は`opacity`・`layerBounds`を読まず変わらない。読む側（書き出したJSの`draw`・`DrawElementReader`）は0〜100の整数でない`opacity`を100%として扱い（`resolveElementOpacity`）、`compoundPath`の`opacity`は無視する。`layerBounds`が読めない（四つの有限の数でない・min>max）ときは`globalAlpha`だけの落とし方で描く。
 * `group`（版7）: 不透明度が100%未満で効いているフォルダ1つ。キー列は`kind, elements, opacity, layerBounds`。`elements`は中の描画要素（図形1つの要素・`compoundPath`・内側の`group`。描画順。1つ以上）、`opacity`はフォルダの不透明度（0〜99の整数。常に書く。0%も書く）、`layerBounds`は中の葉の描画要素（入れ子の中・`compoundPath`を含む。図形1つの要素は`opacity`・`layerBounds`を足す前のもの）の線を含む外枠（`computeDrawUnitBounds`と同じ値）。書かないとき：フォルダの効く値が100（キーなし）・空のフォルダ・中がすべて隠れたフォルダ・隠れたフォルダ・複合パスのフォルダの中のフォルダ（効かない）。複合パスのフォルダに不透明度があるときは、中に`compoundPath`1つを持つ`group`で表し、`compoundPath`は`opacity`・`layerBounds`を持たない。読む側（書き出したJSの`draw`・`DrawElementReader.toGroupLayer`）は、0〜100の整数でない`opacity`を100%（中を直接描く）、`elements`が配列でなければ何も描かない、`layerBounds`が読めなければ`globalAlpha`だけの落とし方とする。
 * `clip`（版7）: 効いている切り抜きのフォルダ1つ。キー列は`kind, base, outlines, elements`。`base`は一番下の描画要素1つ（図形1つの要素（不透明度があれば`opacity`・`layerBounds`付き）・`compoundPath`・中に`compoundPath`1つを持つ`group`）で、切り抜かずにそのまま描く。`outlines`は形を貸す輪郭の配列（`compoundPath`の`outlines`と同じ形）で、読む側は`evenodd`で`clip`する。`elements`は切り抜かれる描画要素（図形1つの要素・`compoundPath`・`group`・内側の`clip`。描画順。1つ以上）。`opacity`・`layerBounds`は持たない（切り抜きのフォルダの不透明度は外の`group`で表す。読む側は`clip`の`opacity`を無視する）。読む側（書き出したJSの`draw`）は、`outlines`が空でない配列でなく全輪郭が読めるものでないとき`base`だけ描き、`elements`が配列でなければ切り抜くだけで何も描かない。書かないとき：効いていない切り抜き（一番下が形を貸せない・中が1つ・空・複合パスの中）はふつうのフォルダと同じ平らな要素、形が無い（一番下を隠した等）切り抜きの上のアイテムは要素にしない。
 * 描画要素に`id`・名前は無い。頂点は作業データの`points`の並び順のまま。`ellipse`の`x`・`y`・`radiusX`・`radiusY`・`rotation`・`startAngle`・`endAngle`は`Ellipse.draw`と同じ式の結果なので、読む側は`Ellipse`の`points`の約束を知らなくてよい。
 * 読む側の規則（書き出したJSの`draw`もこれに従う）: 項目を足しても既存の項目の意味を変えないため、未知のキー（最上位・描画要素とも）は無視し、未知の`kind`の要素は描かない。
 * @typedef {Object} DrawElement
 * @property {string} kind 描き方の種類（'polyline'|'bezierPath'|'quadratic'|'ellipse'|'compoundPath'|'group'|'clip'）
 * @property {DrawElement} [base] 切り抜かずに描く一番下の描画要素（`clip`だけ）
 * @property {Array<Object>} [outlines] 形を貸す輪郭の配列（`clip`・`compoundPath`。`evenodd`で数える）
 * @property {Array<DrawElement>} [elements] 中の描画要素（`group`・`clip`。描画順。1つ以上）
 * @property {string|null} strokeColor 線の色（nullは線なし）
 * @property {number} strokeWidth 線の太さ
 * @property {string} [strokePosition] 線の位置（'inside'|'outside'。中央・開いた線では持たない。読む側は'inside'・'outside'以外を中央として扱う）
 * @property {string} [strokeCap] 線の端（'round'|'square'。切り落とし（初期値）では持たない。読む側は'round'・'square'以外を切り落としとして扱う）
 * @property {string} [strokeJoin] 線の角（'round'|'bevel'。とがった角（初期値）では持たない。読む側は'round'・'bevel'以外をとがった角として扱う）
 * @property {string|null} fillColor 塗りの色（nullは塗りなし。図形の`fillColor`の値そのもの（開いた線も。版8以降）。読む側は開いた要素も文字列なら塗る（始点と終点を結んだ形の内側。結んだ所に線は描かない）。`quadratic`は常にnullで塗らない。版7以前は開いた要素の値が常にnull）
 * @property {Object} [fillGradient] 塗りのグラデーション（`fillColor`が文字列の要素が持ち、図形に値があるときだけ。`fillColor`の直後。読む側は受理しない形・キーなしを`fillColor`の単色として扱う）
 * @property {number} [opacity] 不透明度（版7。図形1つの要素の効く値が100未満のときだけ。0〜99の整数。`fillGradient`の後。読む側は0〜100の整数でない値を100%として扱う）
 * @property {SpriteBounds} [layerBounds] 線を含むその要素の外枠（版7。`opacity`と同時に持ち、`opacity`の直後で最後のキー）
 */

/**
 * スプライトデータ（書き出し形式・版8）の最上位の形。
 * キーはこの順で出力するが、読む側はキーの順に依存しないこと。最上位に`version`キーは置かない（版は`formatVersion`）。
 * 単位はpx、角度はラジアン。基準点はワールド座標の原点(0, 0)、y軸は下向き。エディタのワールド座標をそのまま使い、平行移動・拡大・丸めをしない。
 * 含めないもの: スプライトごとの変わらないID・キャンバス名・作成日時（参照はファイル名で行う）。
 * エンジン本体は既定のexportの`draw(ctx)`だけを使う（`CanvasCache`も範囲をスプライトから読まず、`create`の`options.bounds`で受ける）。`bounds`は利用側が`CanvasCache.create(sprite, {bounds: sprite.bounds})`の形で読んでよい。`format`・`formatVersion`・`elements`・`source`は、エンジンも利用側も読まない。
 * `bounds`は書き出し時にエディタが計算した値で、読む側は再計算しない。図形0個のときは`null`（0×0の原点の点にすると、アニメーションエディタモードで外枠の和を取るとき原点が誤って含まれるため）。読む側は`null`を確かめること。
 * @typedef {Object} SpriteData
 * @property {string} format 書き出し形式の識別子（'oz-vector-editor-sprite'）
 * @property {number} formatVersion 書き出し形式の版（現行は8。1以上の整数）
 * @property {SpriteBounds|null} bounds 外枠（図形0個ならnull）
 * @property {Array<DrawElement>} elements 描画データ（描画順）
 * @property {Object} source 作業データ（`DocumentSerializer.serialize`の戻り値。隠した図形・名前・表示・ロック・フォルダの入れ子・折りたたみ・複合パスを含む）
 */

/**
 * 形の範囲（中心線の外接矩形。線の太さを含まない）。
 * @typedef {Object} ShapeRange
 * @property {number} minX
 * @property {number} minY
 * @property {number} maxX
 * @property {number} maxY
 */

/**
 * `polyline`の形の範囲（全頂点の最小・最大）。
 * @param {DrawElement} element - `kind`が`polyline`の描画要素
 * @returns {ShapeRange} 形の範囲
 */
function polylineRange(element) {
    const xs = element.points.map((p) => p.x);
    const ys = element.points.map((p) => p.y);
    return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}

/**
 * 2次ベジェ曲線の1軸分の最小・最大（始点・終点と、内部の極値）。制御点そのものは含めない。
 * @param {number} p0 - 始点の値
 * @param {number} p1 - 制御点の値
 * @param {number} p2 - 終点の値
 * @returns {{min: number, max: number}} 最小・最大
 */
function quadraticAxisRange(p0, p1, p2) {
    let min = Math.min(p0, p2);
    let max = Math.max(p0, p2);
    const denominator = p0 - 2 * p1 + p2;
    if (denominator !== 0) {
        const t = (p0 - p1) / denominator;
        if (t > 0 && t < 1) {
            const u = 1 - t;
            const value = u * u * p0 + 2 * u * t * p1 + t * t * p2;
            min = Math.min(min, value);
            max = Math.max(max, value);
        }
    }
    return { min, max };
}

/**
 * `quadratic`の形の範囲（始点・終点と各軸の極値）。
 * @param {DrawElement} element - `kind`が`quadratic`の描画要素
 * @returns {ShapeRange} 形の範囲
 */
function quadraticRange(element) {
    const [a, b, c] = element.points;
    const xr = quadraticAxisRange(a.x, b.x, c.x);
    const yr = quadraticAxisRange(a.y, b.y, c.y);
    return { minX: xr.min, minY: yr.min, maxX: xr.max, maxY: yr.max };
}

/**
 * 3次ベジェ曲線の1軸分の最小・最大（始点・終点と、内部の極値）。制御点そのものは含めない。
 * この3次ベジェの計算は`shapes/ShapeGeometry`の`cubicBezierPoint`とは別の定義（`io/`は`shapes/`をimportできない。`quadraticAxisRange`と同じ扱い）。
 * 極値は描画要素の制御点（`control1`・`control2`。式の結果）から求め、Catmull-Romの式は持たない。
 * @param {number} p0 - 始点の値
 * @param {number} c1 - 制御点1の値
 * @param {number} c2 - 制御点2の値
 * @param {number} p3 - 終点の値
 * @returns {{min: number, max: number}} 最小・最大
 */
function cubicAxisRange(p0, c1, c2, p3) {
    let min = Math.min(p0, p3);
    let max = Math.max(p0, p3);
    const a = -p0 + 3 * c1 - 3 * c2 + p3;
    const b = 2 * (p0 - 2 * c1 + c2);
    const c = c1 - p0;
    /** @type {Array<number>} */
    const roots = [];
    if (a === 0) {
        if (b !== 0) {
            roots.push(-c / b);
        }
    } else {
        const discriminant = b * b - 4 * a * c;
        if (discriminant >= 0) {
            const root = Math.sqrt(discriminant);
            roots.push((-b + root) / (2 * a), (-b - root) / (2 * a));
        }
    }
    for (const t of roots) {
        if (t > 0 && t < 1) {
            const u = 1 - t;
            const value = u * u * u * p0 + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t * t * t * p3;
            min = Math.min(min, value);
            max = Math.max(max, value);
        }
    }
    return { min, max };
}

/**
 * `bezierPath`の形の範囲（全頂点の最小・最大と、`kind`が`'cubic'`の区間ごとの各軸の極値の和。制御点そのものは含めない）。
 * 区間`i`の始点は`points[i]`、終点は`points[(i + 1) % points.length]`。
 * 弧と外接矩形の内側の直線の結合でできた区間の範囲は、両端と頂上で極値を取るため元の弧の範囲と一致する。
 * @param {DrawElement} element - `kind`が`bezierPath`の描画要素
 * @returns {ShapeRange} 形の範囲
 */
function bezierPathRange(element) {
    const { points, segments } = element;
    const range = polylineRange(element);
    let { minX, minY, maxX, maxY } = range;
    segments.forEach((segment, i) => {
        if (segment.kind !== 'cubic') {
            return;
        }
        const a = points[i];
        const b = points[(i + 1) % points.length];
        const xr = cubicAxisRange(a.x, segment.control1.x, segment.control2.x, b.x);
        const yr = cubicAxisRange(a.y, segment.control1.y, segment.control2.y, b.y);
        minX = Math.min(minX, xr.min);
        maxX = Math.max(maxX, xr.max);
        minY = Math.min(minY, yr.min);
        maxY = Math.max(maxY, yr.max);
    });
    return { minX, minY, maxX, maxY };
}

/**
 * `ellipse`の形の範囲（弧の両端の点と、弧が通る軸上の端の点の最小・最大。弦は範囲に影響しない）。
 * `rotation`が有限の数値で0でないときは、回した楕円として両端の点と、x・yそれぞれの極値の角度（範囲内のもの）の点の最小・最大を返す。
 * `rotation`が0・キーが無い・数値でないときは回していない楕円の手順（弧の両端と軸上の端の点の最小・最大）。
 * 描画要素の値だけから求め、`Ellipse`の`points`の約束を知らない。`io/`は`shapes/`をimportできないため、回した楕円の外接矩形の式は`io/`のここ1か所だけが持つ（`shapes/`は持たない）。
 * @param {DrawElement} element - `kind`が`ellipse`の描画要素
 * @returns {ShapeRange} 形の範囲
 */
function ellipseRange(element) {
    const { x, y, radiusX, radiusY, startAngle } = element;
    let endAngle = element.endAngle;
    const fullTurn = 2 * Math.PI;
    if (endAngle < startAngle) {
        endAngle += fullTurn;
    }
    const rotation = element.rotation;
    if (typeof rotation === 'number' && Number.isFinite(rotation) && rotation !== 0) {
        const cosR = Math.cos(rotation);
        const sinR = Math.sin(rotation);
        const pointAt = (t) => {
            const ex = radiusX * Math.cos(t);
            const ey = radiusY * Math.sin(t);
            return { x: x + ex * cosR - ey * sinR, y: y + ex * sinR + ey * cosR };
        };
        /** @type {Array<{x: number, y: number}>} */
        const candidates = [pointAt(startAngle), pointAt(endAngle)];
        const tx = Math.atan2(-radiusY * sinR, radiusX * cosR);
        const ty = Math.atan2(radiusY * cosR, radiusX * sinR);
        for (const base of [tx, tx + Math.PI, ty, ty + Math.PI]) {
            for (let k = Math.ceil((startAngle - base) / fullTurn); base + fullTurn * k <= endAngle; k++) {
                candidates.push(pointAt(base + fullTurn * k));
            }
        }
        const rxs = candidates.map((p) => p.x);
        const rys = candidates.map((p) => p.y);
        return { minX: Math.min(...rxs), minY: Math.min(...rys), maxX: Math.max(...rxs), maxY: Math.max(...rys) };
    }
    if (endAngle - startAngle >= fullTurn) {
        return { minX: x - radiusX, minY: y - radiusY, maxX: x + radiusX, maxY: y + radiusY };
    }
    /** @type {Array<{x: number, y: number}>} */
    const points = [
        { x: x + radiusX * Math.cos(startAngle), y: y + radiusY * Math.sin(startAngle) },
        { x: x + radiusX * Math.cos(endAngle), y: y + radiusY * Math.sin(endAngle) },
    ];
    const quarter = Math.PI / 2;
    const kFirst = Math.ceil(startAngle / quarter);
    const kLast = Math.floor(endAngle / quarter);
    for (let k = kFirst; k <= kLast; k++) {
        switch (((k % 4) + 4) % 4) {
            case 0: points.push({ x: x + radiusX, y }); break;
            case 1: points.push({ x, y: y + radiusY }); break;
            case 2: points.push({ x: x - radiusX, y }); break;
            default: points.push({ x, y: y - radiusY }); break;
        }
    }
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}

/**
 * `compoundPath`の形の範囲（輪郭ごとに表の範囲関数で求めた形の範囲の和。線の太さは含まない）。
 * @param {DrawElement} element - `kind`が`compoundPath`の描画要素
 * @returns {ShapeRange} 形の範囲
 * @throws {Error} 輪郭の`kind`が表に無い（入れ子の`compoundPath`を含む）場合
 */
function compoundPathRange(element) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const outline of element.outlines) {
        const rangeOf = outline.kind !== 'compoundPath' && Object.prototype.hasOwnProperty.call(SHAPE_RANGE_BY_KIND, outline.kind)
            ? SHAPE_RANGE_BY_KIND[outline.kind]
            : undefined;
        if (typeof rangeOf !== 'function') {
            throw new Error(`SpriteSerializer: 未知の輪郭のkindです: ${String(outline.kind)}`);
        }
        const range = rangeOf(outline);
        minX = Math.min(minX, range.minX);
        minY = Math.min(minY, range.minY);
        maxX = Math.max(maxX, range.maxX);
        maxY = Math.max(maxY, range.maxY);
    }
    return { minX, minY, maxX, maxY };
}

/**
 * `kind`→形の範囲を求める関数の対応表。`kind`を足すときはここへ追加する。
 * 描画要素の`kind`を足す手順（複数のファイルに書き足す）: ①図形の`toDrawElement()`（`shapes/`）②本表（`kind`ごとの形の範囲）②'`StrokeTipGeometry`の区間の読み方（とがった角の先・四角の端。`kind`の形からサブパスと区間を作る所）③`CodeExporter`の描画処理 ④`test/common/io/SpriteSerializer.test.js`・`test/common/io/CodeExporter.test.js`のケース
 * ⑤`source`の無いJSをエディタで開くときの変換（`DrawElementReader`の`CONVERTER_BY_KIND`と`test/common/io/DrawElementReader.test.js`・`test/common/io/SpriteRoundTrip.test.js`。足さなければ、`DrawElementReader.toShapeData`が未知の`kind`として例外を投げ、その要素は読み飛ばされる）⑥書き出し形式の版（`SPRITE_FORMAT_VERSION`）を上げるか判断する。
 * `group`（フォルダの不透明度）・`clip`（切り抜きのフォルダ）は入れ物で形を持たないので本表に入れず、`#computeBounds`には葉の要素だけを渡す。`group`の読み取りは`DrawElementReader.toGroupLayer`、`clip`の読み取りは`DrawElementReader.toClipGroup`（⑤の`CONVERTER_BY_KIND`には足さない）。
 * 既存の`kind`で表せる図形なら①のみで`io/`の変更は要らない（開くときは既存の`kind`の変換のとおりに戻る）。
 * @type {Readonly<Object<string, (element: DrawElement) => ShapeRange>>}
 */
const SHAPE_RANGE_BY_KIND = Object.freeze({
    polyline: polylineRange,
    bezierPath: bezierPathRange,
    quadratic: quadraticRange,
    ellipse: ellipseRange,
    compoundPath: compoundPathRange,
});

/**
 * 図形1つの輪郭（`toDrawElement()`からスタイルの7キー（線の位置・端・角・`fillGradient`を含む）を除いたもの）を求める。`compoundPath`の`outlines`と`clip`の`outlines`が共有する。
 * @param {Object} shape - 図形インスタンス
 * @returns {Object} 輪郭（`kind`と形の項目だけ）
 */
function toOutline(shape) {
    const { strokeColor, strokeWidth, strokePosition, strokeCap, strokeJoin, fillColor, fillGradient, ...outline } = shape.toDrawElement();
    return outline;
}

/**
 * 複合パスの描く単位から描画要素`compoundPath`を組み立てる（キー順`kind, outlines, strokeColor, strokeWidth, (strokePosition), (strokeCap), (strokeJoin), fillColor, (fillGradient)`）。
 * 輪郭は中の図形の`toDrawElement()`からスタイルの7キー（線の位置・端・角・`fillGradient`を含む）を除いたもの、スタイルは複合パスのスタイル。`fillGradient`は`unit.style.fillColor`が文字列で`readElementFillGradient(unit.style.fillGradient)`が`null`でないときだけ、最後に写しを書く。`strokePosition`は複合パスのスタイル（一番下の図形の値）が内側・外側のときだけ`strokeWidth`の直後に書く（中央・開いた線（`null`）は書かない）。`strokeCap`・`strokeJoin`は複合パスのスタイルが初期値でないときだけ、`strokePosition`の後・`fillColor`の前に書く。
 * @param {{shapes: Array<Object>, style: {strokeColor: (string|null), strokeWidth: number, strokePosition: (string|null), strokeCap: string, strokeJoin: string, fillColor: (string|null), fillGradient: *}}} unit - 複合パスの描く単位
 * @returns {DrawElement} 描画要素`compoundPath`
 */
function buildCompoundPathElement(unit) {
    const outlines = unit.shapes.map(toOutline);
    const fillGradient = typeof unit.style.fillColor === 'string' ? readElementFillGradient(unit.style.fillGradient) : null;
    return {
        kind: 'compoundPath',
        outlines,
        strokeColor: unit.style.strokeColor,
        strokeWidth: unit.style.strokeWidth,
        ...(resolveElementStrokePosition(unit.style.strokePosition) !== 'center'
            ? { strokePosition: unit.style.strokePosition }
            : {}),
        ...(resolveElementStrokeCap(unit.style.strokeCap) !== 'butt' ? { strokeCap: unit.style.strokeCap } : {}),
        ...(resolveElementStrokeJoin(unit.style.strokeJoin) !== 'miter' ? { strokeJoin: unit.style.strokeJoin } : {}),
        fillColor: unit.style.fillColor,
        ...(fillGradient !== null ? { fillGradient } : {}),
    };
}

/**
 * 描画要素の`fillGradient`を読む（描画要素の塗りのグラデーションの読み方の唯一の箇所）。
 * 受理できる値は新しい写し（キー順`type, stops, origin, unitX, unitY`。余分なキーは写さない）、受理できない値・キーなしは`null`（`fillColor`の単色）。
 * 受理の判定は`shapes/FillGradient.js`に合わせる（`io/`は`shapes/`をimportできない）。一致は`test/common/shapes/FillGradient.agreement.test.js`。
 * 使う側は`buildCompoundPathElement`と`DrawElementReader`。
 * @param {*} value - 描画要素の`fillGradient`
 * @returns {{type: string, stops: Array<{offset: number, color: string}>, origin: {x: number, y: number}, unitX: {x: number, y: number}, unitY: {x: number, y: number}}|null} 写し。受理できなければ`null`
 */
export function readElementFillGradient(value) {
    const isPlain = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
    const isPoint = (p) => isPlain(p) && Number.isFinite(p.x) && Number.isFinite(p.y);
    if (!isPlain(value) || (value.type !== 'linear' && value.type !== 'radial')) {
        return null;
    }
    const stops = value.stops;
    if (!Array.isArray(stops) || stops.length !== 2) {
        return null;
    }
    if (!isPlain(stops[0]) || stops[0].offset !== 0 || typeof stops[0].color !== 'string') {
        return null;
    }
    if (!isPlain(stops[1]) || stops[1].offset !== 1 || typeof stops[1].color !== 'string') {
        return null;
    }
    if (!isPoint(value.origin) || !isPoint(value.unitX) || !isPoint(value.unitY)) {
        return null;
    }
    return {
        type: value.type,
        stops: stops.map((stop) => ({ offset: stop.offset, color: stop.color })),
        origin: { x: value.origin.x, y: value.origin.y },
        unitX: { x: value.unitX.x, y: value.unitX.y },
        unitY: { x: value.unitY.x, y: value.unitY.y },
    };
}

/**
 * 線の太さを解決する（正の有限の数値でなければ既定値）。使う側は外枠の計算と`DrawElementReader`（描画要素の`strokeWidth`の読み方を`draw`と合わせる）。
 * @param {*} strokeWidth - 描画要素の`strokeWidth`
 * @returns {number} 外枠の計算に使う線の太さ
 */
export function resolveStrokeWidth(strokeWidth) {
    return typeof strokeWidth === 'number' && Number.isFinite(strokeWidth) && strokeWidth > 0
        ? strokeWidth
        : DEFAULT_STROKE_WIDTH;
}

/**
 * 描画要素の線の位置を解決する（`'inside'`・`'outside'`ならそのまま、ほかは`'center'`）。描画要素の線の位置の読み方の唯一の箇所。
 * 使う側は外枠の計算と`DrawElementReader`（書き出したJSの`draw`の読み方と同じ。`kind`・`closed`は見ない）。
 * @param {*} strokePosition - 描画要素の`strokePosition`
 * @returns {'inside'|'center'|'outside'} 線の位置
 */
export function resolveElementStrokePosition(strokePosition) {
    return strokePosition === 'inside' || strokePosition === 'outside' ? strokePosition : 'center';
}

/**
 * 描画要素の線の端を解決する（`'round'`・`'square'`ならそのまま、ほかは`'butt'`）。描画要素の線の端の読み方の唯一の箇所。
 * 使う側は外枠の計算と`DrawElementReader`（書き出したJSの`draw`の読み方と同じ）。受理する値は`shapes/StrokeCapJoin.js`の値に合わせる（`io/`は`shapes/`をimportできない）。
 * @param {*} strokeCap - 描画要素の`strokeCap`
 * @returns {'butt'|'round'|'square'} 線の端
 */
export function resolveElementStrokeCap(strokeCap) {
    return strokeCap === 'round' || strokeCap === 'square' ? strokeCap : 'butt';
}

/**
 * 描画要素の線の角を解決する（`'round'`・`'bevel'`ならそのまま、ほかは`'miter'`）。描画要素の線の角の読み方の唯一の箇所。
 * 使う側は外枠の計算と`DrawElementReader`（書き出したJSの`draw`の読み方と同じ）。受理する値は`shapes/StrokeCapJoin.js`の値に合わせる（`io/`は`shapes/`をimportできない）。
 * @param {*} strokeJoin - 描画要素の`strokeJoin`
 * @returns {'miter'|'round'|'bevel'} 線の角
 */
export function resolveElementStrokeJoin(strokeJoin) {
    return strokeJoin === 'round' || strokeJoin === 'bevel' ? strokeJoin : 'miter';
}

/**
 * 描画要素の不透明度を解決する（0〜100の整数ならそのまま、ほかは100）。描画要素の不透明度の読み方の唯一の箇所。
 * 使う側は`DrawElementReader.toOpacity`（書き出したJSの`draw`の読み方と同じ。`compoundPath`の扱いは呼び出し側が決める）。
 * 受理する範囲は`core/ItemAttributeRules.js`の`isItemOpacity`に合わせる（`io/`内の読み取りはここに集める）。
 * @param {*} value - 描画要素の`opacity`
 * @returns {number} 不透明度（0〜100の整数）
 */
export function resolveElementOpacity(value) {
    return Number.isInteger(value) && value >= 0 && value <= 100 ? value : 100;
}

/**
 * 線を描く描画要素の線の外枠への広がり（形の範囲から外へ何px広げるか）。内側は0・中央は太さの半分・外側は太さの全部。
 * @param {DrawElement} element - 描画要素
 * @returns {number} 広がり
 */
function strokeOutset(element) {
    const width = resolveStrokeWidth(element.strokeWidth);
    const position = resolveElementStrokePosition(element.strokePosition);
    if (position === 'inside') {
        return 0;
    }
    return position === 'outside' ? width : width / 2;
}

/**
 * 識別子・版の判別結果。
 * `'supported'`＝本アプリのスプライトデータで、版が1以上・現行版以下の整数／`'notSprite'`＝プレーンなオブジェクトでない、または`format`が識別子と一致しない／`'unsupportedVersion'`＝`format`は一致するが版が範囲外・整数でない・キーが無い。
 * @typedef {'supported'|'notSprite'|'unsupportedVersion'} SpriteFormatCheck
 */

/**
 * スプライトデータ形式の判別（識別子・版）・組み立て・JSON文字列化を行う静的メソッド群。インスタンス状態を持たず、DOMにも依存しない。
 * キャンバス名・図形種別の分岐・図形固有のプロパティ名を知らず、各図形の`toDrawElement()`（`shapes/`の共通契約）を呼ぶだけ。知っているのは描画要素の`kind`の語彙と形の項目名（外枠の計算で`strokeColor`が文字列か・線の位置・端・角を見る）。
 */
export class SpriteSerializer {
    /**
     * 値が本アプリのスプライトデータ（書き出し形式）かを、識別子`format`と版`formatVersion`だけで判別する。
     * `bounds`・`elements`の形は見ない（必要な側が見る。`source`も見ない）。例外を投げず、警告も出さない。
     * 識別子は本アプリが書き出したものかを見分ける手がかり（エディタの「開く」「インポート」ではJSに埋め込まれたデータ、確認用ページではJSの既定のexport）。判別は本メソッドが唯一の入口で、識別子・版の条件を呼び出し側で重ねて持たない。
     * 呼び出し元: `FileContentReader`・確認用ページの`SpriteCheckInspector`。
     * @param {*} value - 判別する値（JSON.parseの結果など。任意）
     * @returns {SpriteFormatCheck} `'notSprite'`（プレーンなオブジェクトでない／`format`不一致）、`'unsupportedVersion'`（`format`一致だが`formatVersion`が整数でない・1未満・現行版より大きい・キーが無い）、`'supported'`（上記以外）
     */
    static checkFormat(value) {
        if (typeof value !== 'object' || value === null || Array.isArray(value)) {
            return 'notSprite';
        }
        if (value.format !== SPRITE_FORMAT) {
            return 'notSprite';
        }
        const version = value.formatVersion;
        if (!Number.isInteger(version) || version < 1 || version > SPRITE_FORMAT_VERSION) {
            return 'unsupportedVersion';
        }
        return 'supported';
    }

    /**
     * アイテムまたは素の図形インスタンスの配列をスプライトデータ（現行版）へ変換する。入力を検証しない（`toDrawElement`を持たない図形が混ざると例外）。
     * `elements`・`bounds`は入れ子を描画順（深さ優先・前順）に平らにした図形のうち、見えている図形（自分の表示が切でなく、上のフォルダのどれも表示が切でないもの。ロックは効かない）だけから求める（名前・ロックは効かない）。
     * 描く単位は入れ子で、不透明度が100%未満で効いているフォルダは描画要素`group`1つ（中の単位の要素を`elements`に入れ子で持つ）、効いている切り抜きのフォルダは描画要素`clip`1つ（キー順`kind, base, outlines, elements`）にする。形が無い切り抜き（一番下を隠した等）の上のアイテムは描く単位にならないので要素にしない（`elements`・`bounds`に入らない）。`bounds`は入れ子を平らにした葉の要素（図形1つの要素・`compoundPath`）だけから求めるので、フォルダの不透明度では変わらない。`clip`の`bounds`も葉（`base`と`elements`の葉。`outlines`は数えない）から求めるので、切り抜かれて見えない部分も含み、切り抜きの役割が無いときと同じ値。100%のフォルダしか無い絵・切り抜きを使わない絵の`elements`・`bounds`はフォルダが無いときと同じ。
     * 描く単位ごとに要素を作る。効いている複合パスの中の図形は複合パス1つの要素`compoundPath`（最初の中の図形の位置に置く）、そのほかの図形は図形ごとの`toDrawElement()`。中が空・すべて隠れた複合パスは要素を作らない。すべて隠れていれば`elements`は空・`bounds`は`null`。戻り値は`format`・`formatVersion`・`bounds`・`elements`・`source`（この順）。`source`は`DocumentSerializer.serialize(values)`の戻り値そのもので、隠した図形も含む全部（名前・表示・ロック・フォルダの入れ子・折りたたみ・複合パス）を持つ（`elements`・`bounds`には名前・フォルダ・ロック・隠した図形の情報は残らない）。
     * 名前・表示・ロック・フォルダを保つには`model.getItems()`または`DocumentSerializer.deserialize`の`items`を渡す（素の図形を渡すと名前が振り直され、フォルダは無い）。素の図形はすべて表示として扱う（隠した図形を除くには`items`を渡す）。
     * 座標は丸めない（位置の欄の値の保存も書き出しの座標も、エディタのワールド座標のまま）。
     * @param {Array<Object>} values - アイテムまたは素の図形インスタンスの配列（描画順）
     * @returns {SpriteData} 新しいスプライトデータ（図形インスタンスと配列・頂点を共有しない。引数は書き換えない）
     * @throws {Error} 未知の`kind`の描画要素が得られた場合、または`toDrawElement`を持たない要素が混ざった場合
     */
    static serialize(values) {
        const items = toItems(values);
        const opacities = collectShapeOpacities(items);
        const units = buildDrawUnits(listVisibleShapes(items), listCompoundPaths(items), listGroupOpacityLayers(items), listClipLayers(items));
        const elements = units.map((unit) => SpriteSerializer.#buildElement(unit, opacities));
        return {
            format: SPRITE_FORMAT,
            formatVersion: SPRITE_FORMAT_VERSION,
            bounds: SpriteSerializer.#computeBounds(SpriteSerializer.#collectLeafElements(units)),
            elements,
            source: DocumentSerializer.serialize(values),
        };
    }

    /**
     * 描く単位1つを描画要素1つにする（`group`・`clip`の単位は中の単位を再帰で要素にして入れ子で持つ）。
     * @param {{kind: string, shapes: Array<Object>, units?: Array<Object>, opacity?: number, base?: Object, clipShapes?: Array<Object>}} unit - 描く単位
     * @param {Map<Object, number>} opacities - 図形→効く不透明度（`collectShapeOpacities`の結果）
     * @returns {DrawElement} 描画要素（`group`はキー順`kind, elements, opacity, layerBounds`、`clip`はキー順`kind, base, outlines, elements`）
     */
    static #buildElement(unit, opacities) {
        if (unit.kind === DRAW_UNIT_KIND.CLIP) {
            return {
                kind: 'clip',
                base: SpriteSerializer.#buildElement(unit.base, opacities),
                outlines: unit.clipShapes.map(toOutline),
                elements: unit.units.map((child) => SpriteSerializer.#buildElement(child, opacities)),
            };
        }
        if (unit.kind === DRAW_UNIT_KIND.GROUP) {
            return {
                kind: 'group',
                elements: unit.units.map((child) => SpriteSerializer.#buildElement(child, opacities)),
                opacity: unit.opacity,
                layerBounds: SpriteSerializer.computeDrawUnitBounds(unit),
            };
        }
        if (unit.kind === DRAW_UNIT_KIND.COMPOUND) {
            return buildCompoundPathElement(unit);
        }
        const shape = unit.shapes[0];
        const element = shape.toDrawElement();
        const opacity = opacities.get(shape);
        if (opacity === undefined || opacity >= 100) {
            return element;
        }
        return { ...element, opacity, layerBounds: SpriteSerializer.#computeBounds([element]) };
    }

    /**
     * 図形の配列から外枠を求める（`serialize(shapes).bounds`と同じ値。`serialize`の外枠の計算をそのまま使う）。
     * 線を含む外枠の求め方はここだけ（線の位置で広げ方が変わり、とがった角の先・四角の端の点が入る。`#computeBounds`）で、書き出しの`bounds`と、整列・分布・ステータスバーの大きさ（`ShapeExtentReader`経由）が同じ値を使う。別の式で求めて2通りにしないこと。
     * 図形ごとの描画要素から求めるため、複合パスの中に線の太さ・線の位置・線の端・線の角の違う図形があると（複合パスの中の図形は図形ごとの値で求める一方、`serialize`は複合パスのスタイル＝一番下の図形の値で求めるため）、`serialize`が複合パスのスタイル（一番下の図形の値）で求める`bounds`とわずかに違い得る（外枠のハンドルの位置は線を含まない外枠（`computeShapesGeometryBounds`）のため影響しない）。
     * @param {Array<Object>} shapes - 図形インスタンスの配列（描画順。引数は書き換えない）
     * @returns {SpriteBounds|null} 外枠（図形0個ならnull）
     * @throws {Error} `serialize`の外枠の計算と同じ（未知の`kind`の描画要素が得られた場合、または`toDrawElement`を持たない要素が混ざった場合）
     */
    static computeShapesBounds(shapes) {
        return SpriteSerializer.#computeBounds(shapes.map((shape) => shape.toDrawElement()));
    }

    /**
     * 描く単位1つの外枠を求める（線を含む。単位の葉の描画要素の外枠の和）。
     * 葉は、図形1つの単位なら`toDrawElement()`、複合パスの単位なら`buildCompoundPathElement`（複合パスのスタイルの線で囲む）、`group`の単位なら`units`を再帰でたどったもの、`clip`の単位なら`base`の葉と`units`の葉（描画順。`clipShapes`は`base`の図形なので重ねて数えない）。
     * `clip`の単位の外枠は、切り抜かれて見えない部分も含めた図形全部の範囲になる。
     * エディタの`group`の単位の画面外のキャンバスの範囲（`ShapeExtentReader.getDrawUnitBounds`経由）と、書き出しの`group`要素の`layerBounds`が同じ値を使う（線を含む外枠の求め方は`#computeBounds`の1か所のまま）。
     * @param {{kind: string, shapes: Array<Object>, units?: Array<Object>}} unit - 描く単位（`CompoundPathRules.buildDrawUnits`の要素）
     * @returns {SpriteBounds|null} 外枠（葉が0個ならnull）
     * @throws {Error} `computeShapesBounds`と同じ（未知の`kind`の描画要素が得られた場合、または`toDrawElement`を持たない要素が混ざった場合）
     */
    static computeDrawUnitBounds(unit) {
        return SpriteSerializer.#computeBounds(SpriteSerializer.#collectLeafElements([unit]));
    }

    /**
     * 描く単位の並びから葉の描画要素（図形1つの要素・`compoundPath`）を、`group`・`clip`の中を再帰でたどって描画順に集める。
     * `clip`の単位は`base`の葉と`units`の葉を集める（`clipShapes`は数えない。切り抜かれて見えない部分も含む）。
     * @param {Array<{kind: string, shapes: Array<Object>, units?: Array<Object>, base?: Object}>} units - 描く単位の並び
     * @returns {Array<DrawElement>} 葉の描画要素（`group`・`clip`の要素は含まない）
     */
    static #collectLeafElements(units) {
        const leaves = [];
        for (const unit of units) {
            if (unit.kind === DRAW_UNIT_KIND.GROUP) {
                leaves.push(...SpriteSerializer.#collectLeafElements(unit.units));
            } else if (unit.kind === DRAW_UNIT_KIND.CLIP) {
                leaves.push(...SpriteSerializer.#collectLeafElements([unit.base, ...unit.units]));
            } else if (unit.kind === DRAW_UNIT_KIND.COMPOUND) {
                leaves.push(buildCompoundPathElement(unit));
            } else {
                leaves.push(unit.shapes[0].toDrawElement());
            }
        }
        return leaves;
    }

    /**
     * 図形の配列から線を含まない外枠を求める（描画要素ごとの形の範囲＝中心線の外接矩形の和。線の太さの半分は広げない）。
     * `polyline`は全頂点、`quadratic`・`bezierPath`は端点と各軸の極値（制御点そのものは含めない）、`ellipse`は弧の両端と軸上の端点の範囲。線なしの要素も和に含める。
     * 線を含む外枠（`computeShapesBounds`）より、線を描く図形の分だけ線の位置に応じた分だけ内側になる（内側の線では同じ）。
     * @param {Array<Object>} shapes - 図形インスタンスの配列（描画順。引数は書き換えない）
     * @returns {SpriteBounds|null} 線を含まない外枠（図形0個ならnull。毎回新しいオブジェクト）
     * @throws {Error} `computeShapesBounds`と同じ（未知の`kind`の描画要素が得られた場合、または`toDrawElement`を持たない要素が混ざった場合）
     */
    static computeShapesGeometryBounds(shapes) {
        return SpriteSerializer.#computeBounds(shapes.map((shape) => shape.toDrawElement()), false);
    }

    /**
     * スプライトデータをJSON文字列へ変換する（字下げ2）。
     * 戻り値は`CodeExporter`がJSに埋め込む文字列で、ファイルとして出力・読み込みはせず、確認用ページでJSONを表示することもしない（スプライトはJSだけ）。
     * @param {SpriteData} spriteData - スプライトデータ
     * @returns {string} JSON文字列
     */
    static stringify(spriteData) {
        return JSON.stringify(spriteData, null, 2);
    }

    /**
     * 描画要素の配列から外枠を求める（各要素の形の範囲の和。`strokeColor`が文字列の要素は形の範囲を線の位置に応じた分（内側0・中央は太さの半分・外側は太さの全部。`strokeOutset`）だけ広げ、線を描かない要素は形の範囲のまま。線なしで塗りもない要素も和に含める）。
     * `includeStroke`が偽なら線の分を広げない（線を含まない外枠。形の範囲の和そのもの）。
     * 線を描く要素で広がりが0より大きいとき（内側の線は足さない）、とがった角（`miter`）の先と四角の端（`square`）の点を正確に外枠へ入れる（点の計算は`StrokeTipGeometry`の`listStrokeTipPoints`。外側の線は太さの全部を半分の幅として求める）。丸い端・丸い角・面取り・切り落としは太さの半分の広げ方に収まる。
     * 塗りのグラデーション（`fillGradient`）は外枠を変えない（形の範囲・線の広がりに影響しない）。
     * 残る近似: 長さ0の線・向きの決まらない所の四角の端は軸に沿った太さの半分の広げ方のまま。外側の線のへこんだ角のとがった先は`clip`で切れて見えなくても入る（保守的な値）。線の端・長さ0の線も中央では太さの半分を広げるため、実際より大きくなることがある。弧の両端は三角関数の誤差（1e-15程度）を含む。
     * @param {Array<DrawElement>} elements - 描画要素の配列
     * @param {boolean} [includeStroke=true] - 線の分を広げるか（省略時は広げる）
     * @returns {SpriteBounds|null} 外枠（要素0個ならnull）
     * @throws {Error} 未知の`kind`の要素がある場合
     */
    static #computeBounds(elements, includeStroke = true) {
        if (elements.length === 0) {
            return null;
        }
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (const element of elements) {
            const rangeOf = Object.prototype.hasOwnProperty.call(SHAPE_RANGE_BY_KIND, element.kind)
                ? SHAPE_RANGE_BY_KIND[element.kind]
                : undefined;
            if (typeof rangeOf !== 'function') {
                throw new Error(`SpriteSerializer: 未知の描画要素のkindです: ${String(element.kind)}`);
            }
            const range = rangeOf(element);
            const outset = includeStroke && typeof element.strokeColor === 'string'
                ? strokeOutset(element)
                : 0;
            minX = Math.min(minX, range.minX - outset);
            minY = Math.min(minY, range.minY - outset);
            maxX = Math.max(maxX, range.maxX + outset);
            maxY = Math.max(maxY, range.maxY + outset);
            if (outset > 0) {
                const tips = listStrokeTipPoints(
                    element,
                    outset,
                    resolveElementStrokeCap(element.strokeCap),
                    resolveElementStrokeJoin(element.strokeJoin),
                );
                for (const tip of tips) {
                    minX = Math.min(minX, tip.x);
                    minY = Math.min(minY, tip.y);
                    maxX = Math.max(maxX, tip.x);
                    maxY = Math.max(maxY, tip.y);
                }
            }
        }
        return { minX, minY, maxX, maxY };
    }
}
