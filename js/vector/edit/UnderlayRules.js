/**
 * 責務: 下絵の位置・倍率・不透明度の値の決まり（初めの値・範囲・欄の受け付けと表示・画面の中心に置く位置・キャンバスの上で引いたときの位置・倍率・保存した記録の受理・描く大きさ）を、状態を持たない関数として提供する。
 * DOM・操作モード・保存先を知らない（落とした・貼り付けたデータからの画像のファイルの選び方はDOMの決まりなので`core/UnderlayTransferRules`が持つ）。
 */
/*
 * 位置の欄の受け付け・表示は`PositionInputRules`、不透明度の欄の受け付けは`OpacityFieldRules`に任せる。
 * 「X・Yは位置の欄と同じ」「不透明度は不透明度の欄に合わせる」を、規則を写さずに同じ関数で満たすため。
 */
import { buildPositionInputView, resolvePositionDelta } from './PositionInputRules.js';
import { parseOpacityInput } from './OpacityFieldRules.js';

/**
 * 下絵を読み込んだときの初めの値（倍率の%・不透明度の%）。
 * @type {Readonly<{scale: number, opacity: number}>}
 */
export const UNDERLAY_DEFAULTS = Object.freeze({ scale: 100, opacity: 50 });

/**
 * 倍率（%）の範囲。
 * @type {Readonly<{min: number, max: number}>}
 */
export const UNDERLAY_SCALE_RANGE = Object.freeze({ min: 1, max: 10000 });

/**
 * 下絵の位置と倍率。位置・倍率を変える口（`UnderlayController.setPlacement`）の引数の形。
 * @typedef {Object} UnderlayPlacement
 * @property {number} x - 画像の左上のワールドX座標
 * @property {number} y - 画像の左上のワールドY座標
 * @property {number} scale - 倍率（%。`UNDERLAY_SCALE_RANGE`の範囲）
 */

/**
 * 下絵の状態（`UnderlayController`が持つ形）。
 * @typedef {Object} Underlay
 * @property {Blob} blob - 読み込んだ画像そのまま
 * @property {ImageBitmap} image - デコードした画像
 * @property {number} imageWidth - 画像の幅（px）
 * @property {number} imageHeight - 画像の高さ（px）
 * @property {number} x - 画像の左上のワールドX座標
 * @property {number} y - 画像の左上のワールドY座標
 * @property {number} scale - 倍率（%）
 * @property {number} opacity - 不透明度（%。0〜100の整数）
 */

/**
 * 下絵の欄に出す内容。`palette/OptionBarUnderlayGroup.js`のtypedefと同じ内容の二重定義（形を変えるときは両方を揃える）。
 * @typedef {Object} UnderlayFieldView
 * @property {string} x - Xの欄の値（空なら`''`）
 * @property {string} y - Yの欄の値（空なら`''`）
 * @property {string} scale - 倍率の欄の値（空なら`''`）
 * @property {string} opacity - 不透明度の欄の値（空なら`''`）
 * @property {boolean} disabled - 欄を押せない見た目にするか
 */

/**
 * 下絵を描くための値。
 * @typedef {Object} UnderlayDrawSource
 * @property {ImageBitmap} image - 描く画像
 * @property {number} x - 左上のワールドX座標
 * @property {number} y - 左上のワールドY座標
 * @property {number} width - 描く幅（画像の幅×倍率÷100。ワールド座標）
 * @property {number} height - 描く高さ（画像の高さ×倍率÷100。ワールド座標）
 * @property {number} opacity - 不透明度（%）
 */

/**
 * 値が有限の数か。
 * @param {*} value - 調べる値
 * @returns {boolean} 有限の数ならtrue
 */
function isFiniteNumber(value) {
    return typeof value === 'number' && Number.isFinite(value);
}

/**
 * 倍率を`UNDERLAY_SCALE_RANGE`へ収める唯一の式（丸めない）。
 * @param {number} value - 収める前の倍率（%。有限の数）
 * @returns {number} 範囲内に収めた倍率
 */
function clampScale(value) {
    return Math.min(UNDERLAY_SCALE_RANGE.max, Math.max(UNDERLAY_SCALE_RANGE.min, value));
}

/**
 * 画面の中心に画像を置くときの位置と倍率を求める。
 * 左上は整数へ丸める（倍率100%で画像の1画素がワールド座標の整数に乗るようにするため）。
 * @param {{x: number, y: number}|null|undefined} center - 画面の中心のワールド座標
 * @param {number} imageWidth - 画像の幅（px）
 * @param {number} imageHeight - 画像の高さ（px）
 * @returns {UnderlayPlacement|null} 置く位置と初めの倍率。引数が有限でない・幅高さが正でないときは`null`
 */
export function computeCenteredPlacement(center, imageWidth, imageHeight) {
    if (center === null || center === undefined || !isFiniteNumber(center.x) || !isFiniteNumber(center.y)
        || !isFiniteNumber(imageWidth) || !isFiniteNumber(imageHeight) || imageWidth <= 0 || imageHeight <= 0) {
        return null;
    }
    return {
        x: Math.round(center.x - imageWidth / 2),
        y: Math.round(center.y - imageHeight / 2),
        scale: UNDERLAY_DEFAULTS.scale,
    };
}

/**
 * 位置と倍率が受理できる値か。
 * @param {*} placement - 調べる値
 * @returns {boolean} オブジェクトで、`x`・`y`が有限、`scale`が有限で`UNDERLAY_SCALE_RANGE`の範囲内ならtrue
 */
export function isValidPlacement(placement) {
    return typeof placement === 'object' && placement !== null
        && isFiniteNumber(placement.x) && isFiniteNumber(placement.y) && isFiniteNumber(placement.scale)
        && placement.scale >= UNDERLAY_SCALE_RANGE.min && placement.scale <= UNDERLAY_SCALE_RANGE.max;
}

/**
 * 不透明度が受理できる値か。
 * @param {*} value - 調べる値
 * @returns {boolean} 0以上100以下の整数ならtrue
 */
export function isValidOpacity(value) {
    return Number.isInteger(value) && value >= 0 && value <= 100;
}

/**
 * X・Yの欄の入力から、新しい位置と倍率を求める（受け付けの判定は`resolvePositionDelta`に任せる）。
 * @param {string} axis - `POSITION_AXIS`の値
 * @param {*} text - 欄の文字列
 * @param {UnderlayPlacement} placement - 今の位置と倍率
 * @returns {UnderlayPlacement|null} 新しい位置と倍率。受け付けない・同じ値・`placement`が無効なときは`null`
 */
export function resolvePositionInput(axis, text, placement) {
    if (!isValidPlacement(placement)) {
        return null;
    }
    const delta = resolvePositionDelta(axis, text, { minX: placement.x, minY: placement.y });
    if (delta === null) {
        return null;
    }
    return { x: placement.x + delta.dx, y: placement.y + delta.dy, scale: placement.scale };
}

/**
 * 倍率の欄の入力から、新しい位置と倍率を求める。
 * 有限の数を`UNDERLAY_SCALE_RANGE`へ収める（丸めない）。左上（X・Y）は動かさない。
 * @param {*} text - 欄の文字列
 * @param {UnderlayPlacement} placement - 今の位置と倍率
 * @returns {UnderlayPlacement|null} 新しい位置と倍率。受け付けない・今の倍率と同じ・`placement`が無効なときは`null`
 */
export function resolveScaleInput(text, placement) {
    if (!isValidPlacement(placement) || typeof text !== 'string' || text.trim() === '') {
        return null;
    }
    const value = Number(text);
    if (!Number.isFinite(value)) {
        return null;
    }
    const scale = clampScale(value);
    if (scale === placement.scale) {
        return null;
    }
    return { x: placement.x, y: placement.y, scale };
}

/**
 * キャンバスの上で引いたときの変化から、新しい位置と倍率を求める。
 * 移動は移動量を足すだけ（スナップなし）。拡大縮小は「引き始めの倍率×`factor`」を`UNDERLAY_SCALE_RANGE`へ収め、
 * 収めた倍率の比で動かない点から左上を伸ばす（範囲の端に達したらそれ以上大きく・小さくならず、動かない点は動かない。
 * `factor`が0以下なら下限で止まり、反転しない）。
 * 移動量・`factor`・動かない点の求め方は`core/UnderlayDragRules`の`resolveUnderlayDragChange`が持ち、
 * 本関数は範囲に収めて位置・倍率に直すだけ（範囲の持ち主が本ファイルのため）。
 * 引き始めから毎回求める（誤差がたまらない）。引数は書き換えず、新しいオブジェクトを返す。
 * @param {UnderlayPlacement} start - 引き始めの位置と倍率
 * @param {import('../../common/core/UnderlayDragRules.js').UnderlayDragChange} change - 引いたときの変化
 * @returns {UnderlayPlacement|null} 新しい位置と倍率。`start`が無効・`change`が無効（形・有限でない値・未知の`kind`）のときは`null`
 */
export function resolveUnderlayDragPlacement(start, change) {
    if (!isValidPlacement(start) || typeof change !== 'object' || change === null) {
        return null;
    }
    if (change.kind === 'move') {
        if (!isFiniteNumber(change.dx) || !isFiniteNumber(change.dy)) {
            return null;
        }
        return { x: start.x + change.dx, y: start.y + change.dy, scale: start.scale };
    }
    if (change.kind === 'scale') {
        if (!isFiniteNumber(change.factor) || !isFiniteNumber(change.originX) || !isFiniteNumber(change.originY)) {
            return null;
        }
        const scale = clampScale(start.scale * change.factor);
        const ratio = scale / start.scale;
        return {
            x: change.originX + (start.x - change.originX) * ratio,
            y: change.originY + (start.y - change.originY) * ratio,
            scale,
        };
    }
    return null;
}

/**
 * 不透明度の欄の入力を値に直す（受け付けは`parseOpacityInput`に任せる）。
 * @param {string} text - 欄の文字列
 * @returns {number|null} 0〜100の整数。受け付けないときは`null`
 */
export function parseOpacityText(text) {
    return parseOpacityInput(text);
}

/**
 * 保存先から読んだ記録を、受理できれば下絵の値（画像を除く）にする。
 * @param {import('../io/UnderlayStorage.js').UnderlayRecord} record - 保存先から読んだ記録（形は受理するまで保証されない）
 * @param {string} canvasId - 開いているキャンバスの識別子
 * @returns {{blob: Blob, x: number, y: number, scale: number, opacity: number}|null} 新しいオブジェクト。識別子の不一致・画像が無い・範囲外のときは`null`
 */
export function readUnderlayRecord(record, canvasId) {
    if (typeof record !== 'object' || record === null || record.canvasId !== canvasId
        || typeof record.blob !== 'object' || record.blob === null
        || !isValidPlacement(record) || !isValidOpacity(record.opacity)) {
        return null;
    }
    return { blob: record.blob, x: record.x, y: record.y, scale: record.scale, opacity: record.opacity };
}

/**
 * 下絵の状態を保存先の記録にする。
 * @param {string} canvasId - キャンバスの識別子
 * @param {Underlay} underlay - 下絵の状態
 * @returns {import('../io/UnderlayStorage.js').UnderlayRecord} 保存先へ書く記録
 */
export function toUnderlayRecord(canvasId, underlay) {
    return {
        canvasId,
        blob: underlay.blob,
        x: underlay.x,
        y: underlay.y,
        scale: underlay.scale,
        opacity: underlay.opacity,
    };
}

/**
 * 下絵の欄に出す内容を返す。
 * X・Yの数字の形は位置の欄と同じ。倍率は小数第2位まで（末尾の0なし）。
 * @param {Underlay|null|undefined} underlay - 下絵の状態（無ければ`null`）
 * @returns {UnderlayFieldView} 欄に出す内容。下絵が無ければ空＋押せない
 */
export function buildUnderlayFieldView(underlay) {
    if (underlay === null || underlay === undefined) {
        return { x: '', y: '', scale: '', opacity: '', disabled: true };
    }
    const position = buildPositionInputView(underlay, { minX: underlay.x, minY: underlay.y });
    return {
        x: position.x,
        y: position.y,
        scale: String(Math.round(underlay.scale * 100) / 100),
        opacity: String(underlay.opacity),
        disabled: false,
    };
}

/**
 * 下絵を描くための値を求める。描く大きさは画像の大きさ×倍率÷100（ワールド座標）。
 * @param {Underlay|null|undefined} underlay - 下絵の状態（無ければ`null`）
 * @returns {UnderlayDrawSource|null} 描く値。下絵が無ければ`null`
 */
export function buildUnderlayDrawSource(underlay) {
    if (underlay === null || underlay === undefined) {
        return null;
    }
    return {
        image: underlay.image,
        x: underlay.x,
        y: underlay.y,
        width: underlay.imageWidth * underlay.scale / 100,
        height: underlay.imageHeight * underlay.scale / 100,
        opacity: underlay.opacity,
    };
}
