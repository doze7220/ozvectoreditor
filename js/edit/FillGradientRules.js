/**
 * 責務: 塗りの種類（単色・線形・円形）の受理、グラデーションの値からの種類・色の読み出し、初めの向き・範囲の求め方、
 * 種類の切り替え・色の差し替え・スポイトの置き直しで当てる値の規則を担う。状態を持たずDOMに触れない。
 */

/**
 * グラデーションの規則（先頭の責務の続き）。
 *
 * - 値の形は `shapes/FillGradient.js` に合わせる写し（`edit/` は `shapes/` を import できない）。
 *   一致は `test/shapes/FillGradient.agreement.test.js` が確かめる。
 *   { type: 'linear'|'radial', stops: [{offset: 0, color}, {offset: 1, color}], origin: {x, y}, unitX: {x, y}, unitY: {x, y} }
 * - 初めの向き・範囲の正本は本ファイルの非公開の `createInitialFillGradient`（使うのは `planFillTypeChange`・
 *   `placeSampledFillGradient` だけ）。
 * - 作る値は毎回新しいオブジェクトで、引数を書き換えない。
 * - 図形のプロパティ名（`fillColor`・`fillGradient` など）を知らない。今の色・今のグラデーションは別々の引数で受け、
 *   規則の側の名前 `{gradient, color}` で返す。図形のキーへの詰め替えは `ShapeStyleEditor` が行う。
 * - import は `./ColorRules.js` の `normalizeHexColor`・`toTransparentHexColor` だけ。
 */
import { normalizeHexColor, toTransparentHexColor } from './ColorRules.js';

/**
 * 塗りの種類の一覧（`'linear'`・`'radial'` は `shapes/FillGradient.js` の種類の一覧の写し。`'solid'` はUIの単色）。
 * @type {ReadonlyArray<string>}
 */
const FILL_TYPES = Object.freeze(['solid', 'linear', 'radial']);

/**
 * 線を含まない外枠。
 * @typedef {{minX: number, minY: number, maxX: number, maxY: number}} FillBounds
 */

/**
 * グラデーションの値（`shapes/FillGradient.js` の `FillGradient` の写し）。
 * @typedef {Object} FillGradientValue
 * @property {'linear'|'radial'} type 種類
 * @property {{offset: number, color: string}[]} stops 色の並び（位置0と1の2つ）
 * @property {{x: number, y: number}} origin 空間の (0, 0) が写る点
 * @property {{x: number, y: number}} unitX (1, 0) が写る点
 * @property {{x: number, y: number}} unitY (0, 1) が写る点
 */

/**
 * 塗りの種類の切り替えで当てる値。
 * @typedef {Object} FillTypePlan
 * @property {FillGradientValue|null} gradient 新しいグラデーション。null は単色
 * @property {string} [color] 塗りの色を変えるときだけ持つ
 */

/**
 * 値が塗りの種類（`'solid'`・`'linear'`・`'radial'`）か判定する。
 * @param {*} value 判定する値
 * @returns {boolean} 種類なら true
 */
export function isFillType(value) {
    return FILL_TYPES.includes(value);
}

/**
 * グラデーションの種類を読む。
 * @param {FillGradientValue|null|undefined} gradient 今のグラデーション（null・undefined は単色）
 * @returns {string} 単色なら `'solid'`、それ以外は gradient.type
 */
export function readFillType(gradient) {
    return gradient === null || gradient === undefined ? 'solid' : gradient.type;
}

/**
 * グラデーションの始まりの色（stops の最初）を読む。
 * @param {FillGradientValue|null|undefined} gradient グラデーション
 * @returns {string|null} 色。グラデーションが null・undefined なら null
 */
export function readGradientStartColor(gradient) {
    if (gradient === null || gradient === undefined) return null;
    return gradient.stops[0].color;
}

/**
 * グラデーションの終わりの色（stops の最後）を読む。
 * @param {FillGradientValue|null|undefined} gradient グラデーション
 * @returns {string|null} 色。グラデーションが null・undefined なら null
 */
export function readGradientEndColor(gradient) {
    if (gradient === null || gradient === undefined) return null;
    return gradient.stops[gradient.stops.length - 1].color;
}

/**
 * 初めの向き・範囲のグラデーションを作る（初めの向き・範囲の正本）。毎回新しいオブジェクトを返す。
 * 外枠は w = maxX - minX、h = maxY - minY、cx・cy = 中心として：
 * - 線形：span = w > 0 ? w : 1。origin = (minX, cy)、unitX = (minX + span, cy)、unitY = (minX, cy + span)
 *   （左端の縦の真ん中から右端の縦の真ん中へ。unitY は直角で同じ長さ）。
 * - 円形：r = √(w² + h²) / 2（外枠の対角線の半分。r が0なら1）。origin = (cx, cy)、unitX = (cx + r, cy)、unitY = (cx, cy + r)（真円）。
 * - 幅・高さが0の外枠は面積0で塗りが見えないので、値を潰さないことだけを決める（線形の幅0は長さ1、円形の半径0は1）。
 * - 外枠は回した図形でも縦横に沿った外枠（呼び出し側が求めて渡す）。
 * 使うのは本ファイルの planFillTypeChange・placeSampledFillGradient だけ。
 * @param {'linear'|'radial'} type 種類
 * @param {string} startColor 始まりの色
 * @param {string} endColor 終わりの色
 * @param {FillBounds} bounds 線を含まない外枠
 * @returns {FillGradientValue} 新しいグラデーション
 */
function createInitialFillGradient(type, startColor, endColor, bounds) {
    const w = bounds.maxX - bounds.minX;
    const h = bounds.maxY - bounds.minY;
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = (bounds.minY + bounds.maxY) / 2;
    const stops = [{ offset: 0, color: startColor }, { offset: 1, color: endColor }];
    if (type === 'linear') {
        const span = w > 0 ? w : 1;
        return {
            type,
            stops,
            origin: { x: bounds.minX, y: cy },
            unitX: { x: bounds.minX + span, y: cy },
            unitY: { x: bounds.minX, y: cy + span },
        };
    }
    const diagonalHalf = Math.sqrt(w * w + h * h) / 2;
    const r = diagonalHalf > 0 ? diagonalHalf : 1;
    return {
        type,
        stops,
        origin: { x: cx, y: cy },
        unitX: { x: cx + r, y: cy },
        unitY: { x: cx, y: cy + r },
    };
}

/**
 * 塗りの種類の切り替えで当てる値を求める。
 * - 今の種類と同じなら null（塗りOFFでも変えない）。
 * - 単色 → 線形・円形：始まりの色は今の色（読めない・null なら控えの色）、終わりの色は同じ色のアルファ0。
 * - 線形 ↔ 円形：2色はそのまま、向き・範囲を置き直す。
 * - 線形・円形 → 単色：`{gradient: null, color: 始まりの色}`。
 * - 結果に color が無く今の色が null（塗りOFF）なら color に始まりの色を足す（塗りをONにする）。
 * 図形のキーへの詰め替えは呼び出し側（ShapeStyleEditor）が行う。引数は書き換えない。
 * @param {string|null} currentColor 今の塗りの色（null は塗りなし）
 * @param {FillGradientValue|null} currentGradient 今のグラデーション（null は単色）
 * @param {string} nextType 次の種類（`'solid'`・`'linear'`・`'radial'`）
 * @param {FillBounds} bounds 線を含まない外枠
 * @param {string} fallbackColor 控えの色（正規の形の色の文字列）
 * @returns {FillTypePlan|null} 当てる値。変えないなら null
 */
export function planFillTypeChange(currentColor, currentGradient, nextType, bounds, fallbackColor) {
    if (!isFillType(nextType)) return null;
    const currentType = readFillType(currentGradient);
    if (currentType === nextType) return null;

    const startColor = currentGradient !== null && currentGradient !== undefined
        ? readGradientStartColor(currentGradient)
        : (normalizeHexColor(currentColor) ?? fallbackColor);

    /** @type {FillTypePlan} */
    let plan;
    if (nextType === 'solid') {
        plan = { gradient: null, color: startColor };
    } else {
        const endColor = currentGradient !== null && currentGradient !== undefined
            ? readGradientEndColor(currentGradient)
            : (toTransparentHexColor(startColor) ?? startColor);
        plan = { gradient: createInitialFillGradient(nextType, startColor, endColor, bounds) };
    }
    if (!Object.hasOwn(plan, 'color') && currentColor === null) {
        plan.color = startColor;
    }
    return plan;
}

/**
 * グラデーションの始まり・終わりの色を差し替えた新しいグラデーションを返す（ほかは写す）。引数は書き換えない。
 * @param {FillGradientValue} gradient 元のグラデーション
 * @param {'start'|'end'} which 差し替える側
 * @param {string} color 新しい色
 * @returns {FillGradientValue} 新しいグラデーション
 */
export function replaceGradientStopColor(gradient, which, color) {
    const lastIndex = gradient.stops.length - 1;
    const targetIndex = which === 'start' ? 0 : lastIndex;
    return {
        type: gradient.type,
        stops: gradient.stops.map((stop, index) => ({
            offset: stop.offset,
            color: index === targetIndex ? color : stop.color,
        })),
        origin: { x: gradient.origin.x, y: gradient.origin.y },
        unitX: { x: gradient.unitX.x, y: gradient.unitX.y },
        unitY: { x: gradient.unitY.x, y: gradient.unitY.y },
    };
}

/**
 * スポイトの手本のグラデーションの種類と2色を、当てる図形の初めの向き・範囲で置いた新しいグラデーションを返す
 * （手本の位置は写さない）。引数は書き換えない。
 * @param {FillGradientValue} sample 手本のグラデーション
 * @param {FillBounds} bounds 当てる図形の線を含まない外枠
 * @returns {FillGradientValue} 新しいグラデーション
 */
export function placeSampledFillGradient(sample, bounds) {
    return createInitialFillGradient(
        sample.type,
        readGradientStartColor(sample),
        readGradientEndColor(sample),
        bounds
    );
}
