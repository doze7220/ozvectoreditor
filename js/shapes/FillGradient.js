/**
 * 責務: 図形の塗りのグラデーション（線形・円形の2色）の値の形・受理の判定・写し・変形の当て方を決める共通の関数群。
 * 描き方（fillCurrentPath）は別のタスクで本ファイルに足す。初めの向き・範囲と切り替えの規則は edit/FillGradientRules.js が持つ。
 */
/**
 * グラデーションの決まり（先頭の責務の続き）。
 *
 * ■ 値の形（キー順もこの順）
 *   { type: 'linear'|'radial', stops: [{offset: 0, color}, {offset: 1, color}], origin: {x, y}, unitX: {x, y}, unitY: {x, y} }
 *   グラデーションの空間の点 (u, v) は、絵の上の origin + u·(unitX − origin) + v·(unitY − origin) へ写る（アフィン写像）。
 *   線形は u で色が決まり、円形は √(u² + v²) で色が決まる。色の並びは今は2つ（位置0と1）だけ受理する（増やすときは isFillGradient と resolveFillGradient を直す）。
 *
 * ■ 持つ図形と塗る条件
 *   すべての図形が公開プロパティ fillGradient を持てる（null＝単色。塗れない形・塗りOFFでも値を保つ）。
 *   塗るのは今の単色と同じ条件（isFillable() が真で fillColor が文字列）で、そのとき fillGradient が null でなければグラデーションで塗る。
 *   図形は値を書き換えない（変えるときは新しいオブジェクトに置き換える。同じオブジェクトを複数の図形が持っても壊れない）。
 *
 * ■ 変形と頂点の編集
 *   createTransformed は transformFillGradient で形と同じ変換を当て、translate は translateFillGradient で動かす。
 *   setVertex では動かさない（絵の上の位置に残る）。グラデーションを変形に合わせて動かす計算はこのファイルだけが持つ。
 *
 * ■ 作り直しでの扱い
 *   図形を作り直す所（結合・閉じる・分割・区間の削除・頂点の追加と削除・角や区間の種類の切り替え・四角からパスへの作り直し・描き足し）は、
 *   元の図形の値をコンストラクタの最後の引数（fillGradient）へ渡す（漏れると単色に戻る）。
 *   輪郭の元（図形データの形）へは fillGradientEntry で写す。新しく描く図形と作成途中の置き換えは VectorModel が null を当てる。
 *
 * ■ 置き場
 *   データの持ち方は io/DocumentSerializer.js・io/SpriteSerializer.js、描き方は本ファイルの fillCurrentPath・core/CompoundPathRenderer.js・
 *   io/CodeExporter.js の DRAW_SOURCE（命令をそろえる）、初めの向き・範囲は edit/FillGradientRules.js。
 *
 * ■ 写しの一覧（どれも本ファイルに合わせる側）
 *   io/SpriteSerializer.js の readElementFillGradient、io/CodeExporter.js の DRAW_SOURCE の isFillGradient・fillOutline、
 *   core/CompoundPathRenderer.js の塗りの命令、edit/FillGradientRules.js の種類の一覧と値の組み立て。
 */
import { applyAffineTransformToPoint } from './ShapeGeometry.js';

/**
 * グラデーションの種類の一覧の正本（isFillGradient だけが使う。使い手がソースに他に無いので export しない）。
 * @type {ReadonlyArray<string>}
 */
const FILL_GRADIENT_TYPES = Object.freeze(['linear', 'radial']);

/**
 * グラデーションの色の並びの要素。
 * @typedef {Object} FillGradientStop
 * @property {number} offset - 位置（今は 0 または 1）
 * @property {string} color - 色の文字列（中身は検証しない）
 */

/**
 * 塗りのグラデーションの値。
 * @typedef {Object} FillGradient
 * @property {'linear'|'radial'} type - 種類
 * @property {FillGradientStop[]} stops - 色の並び（今は位置0と1の2つ）
 * @property {{x: number, y: number}} origin - グラデーションの空間の (0, 0) が写る絵の上の点
 * @property {{x: number, y: number}} unitX - (1, 0) が写る点
 * @property {{x: number, y: number}} unitY - (0, 1) が写る点
 */

/**
 * プレーンなオブジェクト（null・配列でないオブジェクト）か判定する。
 * @param {*} value - 判定する値
 * @returns {boolean} プレーンなオブジェクトなら true
 */
function isPlainObject(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 有限の x・y を持つ点か判定する。
 * @param {*} point - 判定する値
 * @returns {boolean} 点として受理できるなら true
 */
function isFinitePoint(point) {
    return isPlainObject(point) && Number.isFinite(point.x) && Number.isFinite(point.y);
}

/**
 * 値がグラデーションとして受理できるか判定する。
 * 余分なキー・平行な（潰れた）軸は受理する。
 * @param {*} value - 判定する値
 * @returns {boolean} 受理できるなら true
 */
export function isFillGradient(value) {
    if (!isPlainObject(value)) return false;
    if (!FILL_GRADIENT_TYPES.includes(value.type)) return false;
    const stops = value.stops;
    if (!Array.isArray(stops) || stops.length !== 2) return false;
    if (!isPlainObject(stops[0]) || stops[0].offset !== 0 || typeof stops[0].color !== 'string') return false;
    if (!isPlainObject(stops[1]) || stops[1].offset !== 1 || typeof stops[1].color !== 'string') return false;
    return isFinitePoint(value.origin) && isFinitePoint(value.unitX) && isFinitePoint(value.unitY);
}

/**
 * 受理できる値を新しいオブジェクトへ深く写す。受理できない値（undefined・null を含む）は null。
 * キー順は type, stops, origin, unitX, unitY。余分なキーは写さない。
 * @param {*} value - 写す値
 * @returns {FillGradient|null} 写し。受理できなければ null
 */
export function resolveFillGradient(value) {
    if (!isFillGradient(value)) return null;
    return {
        type: value.type,
        stops: value.stops.map((stop) => ({ offset: stop.offset, color: stop.color })),
        origin: { x: value.origin.x, y: value.origin.y },
        unitX: { x: value.unitX.x, y: value.unitX.y },
        unitY: { x: value.unitY.x, y: value.unitY.y },
    };
}

/**
 * 図形・図形データ・輪郭の元から、グラデーションのキーを写す展開用のオブジェクトを作る（toJSON・輪郭の元が展開する）。
 * @param {{fillGradient?: *}} source - 読み元
 * @returns {{fillGradient?: FillGradient}} 値があれば { fillGradient: 写し }、なければ {}
 */
export function fillGradientEntry(source) {
    const gradient = resolveFillGradient(source.fillGradient);
    return gradient === null ? {} : { fillGradient: gradient };
}

/**
 * 描画要素用のグラデーションのキーを作る（toDrawElement が fillColor の後に展開する）。
 * 要素の fillColor が文字列（描画要素で塗る）のときだけ値を写す。
 * @param {*} elementFillColor - 描画要素の fillColor
 * @param {{fillGradient?: *}} source - 読み元
 * @returns {{fillGradient?: FillGradient}} 塗る要素で値があれば { fillGradient: 写し }、それ以外は {}
 */
export function fillGradientElementEntry(elementFillColor, source) {
    return typeof elementFillColor === 'string' ? fillGradientEntry(source) : {};
}

/**
 * グラデーションに形と同じアフィン変換を当てた新しい値を返す。引数は書き換えない。
 * origin・unitX・unitY の3点へ変換を当て、type・stops は写す。
 * @param {*} gradient - 元のグラデーション（null・受理できない値は null を返す）
 * @param {{a: number, b: number, c: number, d: number, e: number, f: number}} transform - アフィン変換
 * @returns {FillGradient|null} 変換後の値。元が受理できなければ null
 */
export function transformFillGradient(gradient, transform) {
    const copy = resolveFillGradient(gradient);
    if (copy === null) return null;
    return {
        type: copy.type,
        stops: copy.stops,
        origin: applyAffineTransformToPoint(transform, copy.origin),
        unitX: applyAffineTransformToPoint(transform, copy.unitX),
        unitY: applyAffineTransformToPoint(transform, copy.unitY),
    };
}

/**
 * グラデーションを平行移動した新しい値を返す。引数は書き換えない。
 * @param {*} gradient - 元のグラデーション
 * @param {number} dx - X方向の移動量
 * @param {number} dy - Y方向の移動量
 * @returns {FillGradient|null} 移動後の値。元が受理できなければ null
 */
export function translateFillGradient(gradient, dx, dy) {
    return transformFillGradient(gradient, { a: 1, b: 0, c: 0, d: 1, e: dx, f: dy });
}
