/**
 * 責務: 塗りの種類の受理、値からの種類・色の読み出し、初めの向き・範囲、種類の切り替え・色の差し替え・スポイトの置き直し、
 * 今の塗りのグラデーション（種類と2色）の値、キャンバスの上でハンドルを引く・引き直すときに当てる値の規則を担う。
 * 状態を持たずDOMに触れない。
 */

/**
 * グラデーションの規則（先頭の責務の続き）。
 *
 * - 値の形は `shapes/FillGradient.js` に合わせる写し（`edit/` は `shapes/` を import できない）。
 *   一致は `test/common/shapes/FillGradient.agreement.test.js` が確かめる。
 *   { type: 'linear'|'radial', stops: [{offset: 0, color}, {offset: 1, color}], origin: {x, y}, unitX: {x, y}, unitY: {x, y} }
 * - 初めの向き・範囲の正本は本ファイルの非公開の `createInitialFillGradient`（使うのは `planFillTypeChange`・
 *   `placeSampledFillGradient`・`placeFillGradientTemplate` だけ）。
 * - 今の塗りのグラデーションの値（`FillGradientTemplate`）の作り方・置き方・切り替えも本ファイルが持つ
 *   （種類の切り替えの色の決め方の正本は非公開の `resolveFillTypeChangeColors`）。
 * - 真円・傾きなしの値の組み立ての正本は非公開の `createRoundFillGradient`（使うのは `createInitialFillGradient`・
 *   `planFillGradientRedraw`・`planFillGradientHandleMove` の潰れた値の置き直しだけ）。
 * - 引き直しで単色・塗りなしの図形に今の塗りのグラデーション（`FillGradientTemplate`）の種類と2色を付ける値も
 *   `planFillGradientRedraw` が求める（`ShapeStyleEditor` は今の塗りを読んで渡すだけ）。
 * - ハンドルを引いたときの形を保つ当て方の正本は `planFillGradientHandleMove`。
 * - 3つの点（`origin`・`unitX`・`unitY`）の意味は `shapes/FillGradient.js` の写しで、ハンドルの位置と相似の当て方の一致は
 *   `test/common/shapes/FillGradient.agreement.test.js` が確かめる。
 * - `core/` の `InputTracker` へは `ShapeStyleEditor` と `VectorEditorSetup` の注入を通して渡す（`core/` は `edit/` を import できない）。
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
 * 今の塗り（`VectorModel` の `NewShapeStyle.fillGradientTemplate`）が持つグラデーションの種類と2色。
 * 座標は持たず、図形に付けるときに図形ごとの初めの向き・範囲で置く。
 * @typedef {Object} FillGradientTemplate
 * @property {'linear'|'radial'} type 種類
 * @property {string} startColor 始まりの色
 * @property {string} endColor 終わりの色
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
 * キャンバスの上に出すグラデーションのハンドルの見え方（位置は絵の上の点）。
 * @typedef {Object} FillGradientHandleView
 * @property {{x: number, y: number}} start 線形の始点・円形の中心（`origin`）
 * @property {{x: number, y: number}} end 線形の終点・円形の半径（`unitX`）
 * @property {boolean} startMovesAll 円形なら真（始点を引くと全体が平行に動く）
 * @property {boolean} line 線形なら真（始点と終点を結ぶ線を描く）
 * @property {{center: {x: number, y: number}, axisU: {x: number, y: number}, axisV: {x: number, y: number}}|null} ellipse
 *   円形のとき終わりの色の輪郭（点 `center + cosθ·axisU + sinθ·axisV`）。線形は null
 */

/**
 * 真円・傾きなしのグラデーションを組み立てる（初めの向き・範囲と引き直しで同じ作り方にそろえる唯一の箇所）。
 * `unitY` は `axis` を画面の座標（yが下向き）で+90°回した同じ長さの軸を `origin` に足した点。
 * `axis`（`origin→unitX` の向きと長さ）は呼ぶ側が渡し、ここで `unitX − origin` を求め直さない
 * （端数のある外枠で `(minX + span) − minX ≠ span` のような浮動小数の誤差を出さないため）。長さ0の判定はしない。
 * 毎回新しいオブジェクトを返し、引数を書き換えない。
 * @param {'linear'|'radial'} type 種類
 * @param {{offset: number, color: string}[]} stops 色の並び（要素は写す）
 * @param {{x: number, y: number}} origin 空間の (0, 0) が写る点（写す）
 * @param {{x: number, y: number}} unitX (1, 0) が写る点（写す）
 * @param {{x: number, y: number}} axis `origin→unitX` の向きと長さ
 * @returns {FillGradientValue} 新しいグラデーション
 */
function createRoundFillGradient(type, stops, origin, unitX, axis) {
    return {
        type,
        stops: stops.map((stop) => ({ offset: stop.offset, color: stop.color })),
        origin: { x: origin.x, y: origin.y },
        unitX: { x: unitX.x, y: unitX.y },
        unitY: { x: origin.x - axis.y, y: origin.y + axis.x },
    };
}

/**
 * 初めの向き・範囲のグラデーションを作る（初めの向き・範囲の正本）。毎回新しいオブジェクトを返す。
 * 外枠は w = maxX - minX、h = maxY - minY、cx・cy = 中心として：
 * - 線形：span = w > 0 ? w : 1。origin = (minX, cy)、unitX = (minX + span, cy)、unitY = (minX, cy + span)
 *   （左端の縦の真ん中から右端の縦の真ん中へ。unitY は直角で同じ長さ）。
 * - 円形：r = √(w² + h²) / 2（外枠の対角線の半分。r が0なら1）。origin = (cx, cy)、unitX = (cx + r, cy)、unitY = (cx, cy + r)（真円）。
 * - 幅・高さが0の外枠は面積0で塗りが見えないので、値を潰さないことだけを決める（線形の幅0は長さ1、円形の半径0は1）。
 * - 外枠は回した図形でも縦横に沿った外枠（呼び出し側が求めて渡す）。
 * 使うのは本ファイルの planFillTypeChange・placeSampledFillGradient・placeFillGradientTemplate だけ。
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
        return createRoundFillGradient(
            type, stops, { x: bounds.minX, y: cy }, { x: bounds.minX + span, y: cy }, { x: span, y: 0 }
        );
    }
    const diagonalHalf = Math.sqrt(w * w + h * h) / 2;
    const r = diagonalHalf > 0 ? diagonalHalf : 1;
    return createRoundFillGradient(type, stops, { x: cx, y: cy }, { x: cx + r, y: cy }, { x: r, y: 0 });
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
    if (readFillType(currentGradient) === nextType) return null;

    const colors = resolveFillTypeChangeColors(
        currentColor, readGradientStartColor(currentGradient), readGradientEndColor(currentGradient), nextType, fallbackColor
    );
    /** @type {FillTypePlan} */
    const plan = {
        gradient: nextType === 'solid'
            ? null
            : createInitialFillGradient(nextType, colors.startColor, colors.endColor, bounds),
    };
    if (colors.color !== undefined) plan.color = colors.color;
    return plan;
}

/**
 * 塗りの種類の切り替えの色の決め方の正本（使うのは `planFillTypeChange`・`planFillTemplateTypeChange` だけ）。
 * - 今がグラデーション（`currentStartColor` が null でない）なら始まり・終わりの色はそのまま、単色なら
 *   始まり＝今の色（読めない・null なら控えの色）・終わり＝同じ色のアルファ0。
 * - 次が単色なら `color` に始まりの色、それ以外でも今の色が null（塗りOFF）なら `color` に始まりの色を足す。
 * 引数は書き換えない。
 * @param {string|null} currentColor 今の塗りの色（null は塗りなし）
 * @param {string|null} currentStartColor 今のグラデーションの始まりの色（単色なら null）
 * @param {string|null} currentEndColor 今のグラデーションの終わりの色（単色なら null）
 * @param {string} nextType 次の種類（`'solid'`・`'linear'`・`'radial'`）
 * @param {string} fallbackColor 控えの色（正規の形の色の文字列）
 * @returns {{startColor: string, endColor: string, color: (string|undefined)}} 始まり・終わりの色と、塗りの色を変えるときの色
 */
function resolveFillTypeChangeColors(currentColor, currentStartColor, currentEndColor, nextType, fallbackColor) {
    const isGradient = currentStartColor !== null;
    const startColor = isGradient ? currentStartColor : (normalizeHexColor(currentColor) ?? fallbackColor);
    const endColor = isGradient ? currentEndColor : (toTransparentHexColor(startColor) ?? startColor);
    const changesColor = nextType === 'solid' || currentColor === null;
    return { startColor, endColor, color: changesColor ? startColor : undefined };
}

/**
 * 今の塗り（`FillGradientTemplate`）の種類の切り替えで当てる値。
 * @typedef {Object} FillTemplateTypePlan
 * @property {FillGradientTemplate|null} template 新しい種類と2色。null は単色
 * @property {string} [color] 塗りの色を変えるときだけ持つ
 */

/**
 * 今の塗りの種類の切り替えで当てる値を求める（色の決め方は `planFillTypeChange` と同じ。座標は持たないので外枠は要らない）。
 * - 種類でない・今と同じ種類（`currentTemplate` が null なら `'solid'`）なら null（塗りOFFでも変えない）。
 * - 結果に color が無く今の色が null（塗りOFF）なら color に始まりの色を足す。
 * 引数は書き換えない。作る `template` は凍結した値。
 * @param {string|null} currentColor 今の塗りの色（null は塗りなし）
 * @param {FillGradientTemplate|null|undefined} currentTemplate 今の塗りのグラデーション（null・undefined は単色）
 * @param {string} nextType 次の種類（`'solid'`・`'linear'`・`'radial'`）
 * @param {string} fallbackColor 控えの色（正規の形の色の文字列）
 * @returns {FillTemplateTypePlan|null} 当てる値。変えないなら null
 */
export function planFillTemplateTypeChange(currentColor, currentTemplate, nextType, fallbackColor) {
    if (!isFillType(nextType)) return null;
    const hasTemplate = currentTemplate !== null && currentTemplate !== undefined;
    if ((hasTemplate ? currentTemplate.type : 'solid') === nextType) return null;

    const colors = resolveFillTypeChangeColors(
        currentColor,
        hasTemplate ? currentTemplate.startColor : null,
        hasTemplate ? currentTemplate.endColor : null,
        nextType,
        fallbackColor
    );
    /** @type {FillTemplateTypePlan} */
    const plan = {
        template: nextType === 'solid'
            ? null
            : createFillGradientTemplate(nextType, colors.startColor, colors.endColor),
    };
    if (colors.color !== undefined) plan.color = colors.color;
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

/**
 * 今の塗りのグラデーション用の、種類と2色の値を作る。凍結した新しいオブジェクトを返す
 * （今の塗りに入り、`getNewShapeStyle()` の浅い写しで共有されるため、書き換えられないようにする）。
 * @param {'linear'|'radial'} type 種類
 * @param {string} startColor 始まりの色
 * @param {string} endColor 終わりの色
 * @returns {FillGradientTemplate} 凍結した新しい値
 */
export function createFillGradientTemplate(type, startColor, endColor) {
    return Object.freeze({ type, startColor, endColor });
}

/**
 * 図形のグラデーションの値から、種類と2色（凍結した新しい値）を読む。引数は書き換えない。
 * @param {FillGradientValue|null|undefined} gradient グラデーション
 * @returns {FillGradientTemplate|null} 種類と2色。null・undefined なら null
 */
export function readFillGradientTemplate(gradient) {
    if (gradient === null || gradient === undefined) return null;
    return createFillGradientTemplate(
        gradient.type,
        readGradientStartColor(gradient),
        readGradientEndColor(gradient)
    );
}

/**
 * 種類と2色を、外枠の初めの向き・範囲で置いた新しいグラデーションを返す（図形へ入る値なので凍結しない）。
 * 引数は書き換えない。
 * @param {FillGradientTemplate} template 種類と2色
 * @param {FillBounds} bounds 当てる図形の線を含まない外枠
 * @returns {FillGradientValue} 新しいグラデーション
 */
export function placeFillGradientTemplate(template, bounds) {
    return createInitialFillGradient(template.type, template.startColor, template.endColor, bounds);
}

/**
 * 種類と2色の始まり・終わりの色を差し替えた、凍結した新しい値を返す。引数は書き換えない。
 * @param {FillGradientTemplate} template 元の値
 * @param {'start'|'end'} which 差し替える側
 * @param {string} color 新しい色
 * @returns {FillGradientTemplate} 凍結した新しい値
 */
export function replaceGradientTemplateColor(template, which, color) {
    return createFillGradientTemplate(
        template.type,
        which === 'start' ? color : template.startColor,
        which === 'end' ? color : template.endColor
    );
}

/**
 * キャンバスの上に出すグラデーションのハンドルの見え方を読む。点はすべて写し（元の値と別のオブジェクト）。
 * - 始点（線形の始点・円形の中心）＝ `origin`、終点（線形の終点・円形の半径）＝ `unitX`。
 * - 線形は始点と終点を結ぶ線（`line: true`）、円形は終わりの色の輪郭（`ellipse`。傾いた楕円もそのまま）。
 * - `startMovesAll` は円形なら真（始点を引くと全体が平行に動く。`Shift` の基準点の決め方に使う）。
 * @param {FillGradientValue|null|undefined} gradient グラデーション
 * @returns {FillGradientHandleView|null} ハンドルの見え方。null・undefined なら null
 */
export function readFillGradientHandleView(gradient) {
    if (gradient === null || gradient === undefined) return null;
    const { origin, unitX, unitY } = gradient;
    const isRadial = gradient.type === 'radial';
    return {
        start: { x: origin.x, y: origin.y },
        end: { x: unitX.x, y: unitX.y },
        startMovesAll: isRadial,
        line: !isRadial,
        ellipse: isRadial
            ? {
                center: { x: origin.x, y: origin.y },
                axisU: { x: unitX.x - origin.x, y: unitX.y - origin.y },
                axisV: { x: unitY.x - origin.x, y: unitY.y - origin.y },
            }
            : null,
    };
}

/**
 * ハンドルを引いたときに当てる値を求める（ハンドルを引いたときの形を保つ当て方の正本）。
 * - 円形の始点（中心）：3つの点すべてを `point − origin` だけ平行移動する。
 * - それ以外は止める点 F・引く点 P を決める。終点（線形・円形とも）は F = origin・P = unitX、線形の始点は F = unitX・P = origin。
 *   複素数として k = (point − F) / (P − F) を求め、各点 q を F + k·(q − F) へ写す（回転・拡大縮小）。
 *   3つの点に同じ変換を当てるので、2つの軸の角度・長さの比（形）は変わらない。
 *   引いた点（P の行き先）は誤差を避けて `point` の値そのもの、止める点はそのまま入れる。
 * - `point` が止める点と同じ（相似が決まらない）ときは null（その追従では変えない）。
 * - 元の値で P と F が同じ（潰れた値）ときは、真円・傾きなしの値で置き直す。
 * - 塗りOFF（`currentColor === null`）なら `color` に始まりの色を足す（塗りをONにする。小パネルで種類を選んだときと同じく、
 *   変えても見えないのを避ける）。2色・種類は変えない。
 * 図形のキーへの詰め替えは呼び出し側が行う。引数は書き換えない。
 * @param {string|null} currentColor 今の塗りの色（null は塗りなし）
 * @param {FillGradientValue|null|undefined} currentGradient 今のグラデーション
 * @param {'start'|'end'} handle 引くハンドル
 * @param {{x: number, y: number}} point 引いている点
 * @returns {FillTypePlan|null} 当てる値。変えないなら null
 */
export function planFillGradientHandleMove(currentColor, currentGradient, handle, point) {
    if (currentGradient === null || currentGradient === undefined) return null;
    if (handle !== 'start' && handle !== 'end') return null;
    const { type, stops, origin, unitX, unitY } = currentGradient;
    /** @type {FillGradientValue} */
    let gradient;
    if (type === 'radial' && handle === 'start') {
        const dx = point.x - origin.x;
        const dy = point.y - origin.y;
        gradient = {
            type,
            stops: stops.map((stop) => ({ offset: stop.offset, color: stop.color })),
            origin: { x: point.x, y: point.y },
            unitX: { x: unitX.x + dx, y: unitX.y + dy },
            unitY: { x: unitY.x + dx, y: unitY.y + dy },
        };
    } else {
        const isEnd = handle === 'end';
        const fixed = isEnd ? origin : unitX;
        const pulled = isEnd ? unitX : origin;
        if (point.x === fixed.x && point.y === fixed.y) return null;
        const d = { x: pulled.x - fixed.x, y: pulled.y - fixed.y };
        const den = d.x * d.x + d.y * d.y;
        if (den === 0) {
            gradient = isEnd
                ? createRoundFillGradient(type, stops, origin, point, { x: point.x - origin.x, y: point.y - origin.y })
                : createRoundFillGradient(type, stops, point, unitX, { x: unitX.x - point.x, y: unitX.y - point.y });
        } else {
            const m = { x: point.x - fixed.x, y: point.y - fixed.y };
            const kr = (m.x * d.x + m.y * d.y) / den;
            const ki = (m.y * d.x - m.x * d.y) / den;
            const map = (q) => ({
                x: fixed.x + (kr * (q.x - fixed.x) - ki * (q.y - fixed.y)),
                y: fixed.y + (ki * (q.x - fixed.x) + kr * (q.y - fixed.y)),
            });
            const fixedCopy = { x: fixed.x, y: fixed.y };
            const pointCopy = { x: point.x, y: point.y };
            gradient = {
                type,
                stops: stops.map((stop) => ({ offset: stop.offset, color: stop.color })),
                origin: isEnd ? fixedCopy : pointCopy,
                unitX: isEnd ? pointCopy : fixedCopy,
                unitY: map(unitY),
            };
        }
    }
    /** @type {FillTypePlan} */
    const plan = { gradient };
    if (currentColor === null) plan.color = readGradientStartColor(currentGradient);
    return plan;
}

/**
 * 引き直したときに当てる値を求める（真円・傾きなしの値。2つの軸は直交で同じ長さ）。
 * - 線形は `start` が始点・`end` が終点、円形は `start` が中心・`end` までの距離が半径。
 * - `start` と `end` が同じ点（長さ0）なら null（その追従では変えない）。
 * - 今の塗りのグラデーション `template` があり、図形が単色・塗りなし（`currentGradient` が null・undefined、
 *   または `currentColor === null`。塗りOFFでグラデーションの値を残す図形を含む）なら、`template` の種類と2色を
 *   引いた向き・範囲に置き、`color` は `template.startColor`（塗りをONにする）。`bounds`・`fallbackColor` は使わない。
 * - それ以外（`template` が null・undefined、または塗りONのグラデーションの図形）は図形ごとのまま：
 *   - グラデーションの図形は種類と2色を残す。塗りOFF（`currentColor === null`）なら `color` に始まりの色を足す（塗りをONにする）。
 *   - 単色の図形（塗りOFFを含む）は線形になり、2色と塗りの色は
 *     `planFillTypeChange(currentColor, null, 'linear', …)` の結果を使う（向き・範囲だけを置き換える）。
 * - `bounds`・`fallbackColor` は `template` を使わない単色の図形のときだけ使う。
 * 引数は書き換えない。
 * @param {string|null} currentColor 今の塗りの色（null は塗りなし）
 * @param {FillGradientValue|null|undefined} currentGradient 今のグラデーション（null・undefined は単色）
 * @param {{x: number, y: number}} start 引き始めの点
 * @param {{x: number, y: number}} end 引いている点
 * @param {FillBounds} bounds 線を含まない外枠（`template` を使わない単色のときだけ使う）
 * @param {string} fallbackColor 控えの色（`template` を使わない単色のときだけ使う）
 * @param {FillGradientTemplate|null|undefined} [template] 今の塗りのグラデーション（種類と2色。省略・null は付けない）
 * @returns {FillTypePlan|null} 当てる値。変えないなら null
 */
export function planFillGradientRedraw(currentColor, currentGradient, start, end, bounds, fallbackColor, template = null) {
    if (start.x === end.x && start.y === end.y) return null;
    const axis = { x: end.x - start.x, y: end.y - start.y };
    const isPlain = currentGradient === null || currentGradient === undefined || currentColor === null;
    if (template && isPlain) {
        const stops = [{ offset: 0, color: template.startColor }, { offset: 1, color: template.endColor }];
        return { gradient: createRoundFillGradient(template.type, stops, start, end, axis), color: template.startColor };
    }
    if (currentGradient === null || currentGradient === undefined) {
        const base = planFillTypeChange(currentColor, null, 'linear', bounds, fallbackColor);
        /** @type {FillTypePlan} */
        const plan = { gradient: createRoundFillGradient('linear', base.gradient.stops, start, end, axis) };
        if (Object.hasOwn(base, 'color')) plan.color = base.color;
        return plan;
    }
    /** @type {FillTypePlan} */
    const plan = { gradient: createRoundFillGradient(currentGradient.type, currentGradient.stops, start, end, axis) };
    if (currentColor === null) plan.color = readGradientStartColor(currentGradient);
    return plan;
}
