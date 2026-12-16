/**
 * 責務: アイコンとカーソルの絵のスプライトJSに共通の、ファイル名の形・読めたモジュールが描ける形か・描くときの<canvas>の大きさと倍率・devicePixelRatioの変化を知る問い合わせを決める（状態・DOMを持たない規則）。
 * wiring/の判定・計算をnode --testで確かめるためcore/に置く。
 */

/**
 * ボタンのアイコン（`data-sprite-icon`）の正方形の一辺。ワールド座標の (0, 0)〜(20, 20) で、CSSピクセルの<canvas>の一辺と同じ値。
 * @type {number}
 */
export const SPRITE_ICON_SIZE = 20;

const FILE_NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * ファイル名が、英小文字・数字を `-` でつないだ形か判定する。
 * キャンバス名をこの名前にして出力（JS）すると同じファイル名になる文字だけ
 * （`DocumentFileIO` のファイル名の変換で変わらない）。フォルダの外を指させない。
 * @param {*} name 判定する値
 * @returns {boolean} 受理できる名前なら true
 */
export function isSpriteIconFileName(name) {
    return typeof name === 'string' && FILE_NAME_PATTERN.test(name);
}

/**
 * 動的 import() で読めたモジュールの名前空間から、描けるスプライトを取り出す。
 * `draw` だけを見て `format`・`formatVersion`・`bounds` は見ない（同じ形のスプライトJSならどの版でも描ける）。
 * @param {*} moduleNamespace import() の結果
 * @returns {{draw: function}|null} 既定の export が draw の関数を持つオブジェクトならそれ、そうでなければ null
 */
export function pickDrawableSprite(moduleNamespace) {
    if (moduleNamespace === null || moduleNamespace === undefined) return null;
    const sprite = moduleNamespace.default;
    if (sprite === null || sprite === undefined) return null;
    if (typeof sprite !== 'object' && typeof sprite !== 'function') return null;
    if (typeof sprite.draw !== 'function') return null;
    return sprite;
}

/**
 * devicePixelRatio を正の有限の数に正す。そうでなければ 1。
 * @param {*} devicePixelRatio
 * @returns {number}
 */
function normalizeDevicePixelRatio(devicePixelRatio) {
    return (typeof devicePixelRatio === 'number' && Number.isFinite(devicePixelRatio) && devicePixelRatio > 0)
        ? devicePixelRatio
        : 1;
}

/**
 * 一辺 `cssSize`（CSSピクセル）の正方形の<canvas>の画素数と描くときの倍率を求める（アイコンとカーソルの絵で共用。丸め方はここだけ）。
 * devicePixelRatio が正の有限の数でなければ 1 とみなす。
 * @param {number} cssSize CSSピクセルの一辺（正の数）
 * @param {number} devicePixelRatio 画面の解像度比
 * @returns {{cssSize: number, pixelSize: number, scale: number}} cssSize: 渡した値、pixelSize: <canvas>の画素数の一辺、scale: ctx.setTransform に渡す倍率
 */
export function computeSpriteCanvasLayout(cssSize, devicePixelRatio) {
    const dpr = normalizeDevicePixelRatio(devicePixelRatio);
    const pixelSize = Math.max(1, Math.round(cssSize * dpr));
    return {
        cssSize,
        pixelSize,
        scale: pixelSize / cssSize,
    };
}

/**
 * ボタンのアイコン（`data-sprite-icon`）の<canvas>の大きさと描くときの倍率を求める。
 * ワールドの (0, 0)〜(SPRITE_ICON_SIZE, SPRITE_ICON_SIZE) が<canvas>の全体に重なる。
 * 平行移動は無く、`bounds` は使わない（収める計算はしない）。計算は `computeSpriteCanvasLayout`。
 * @param {number} devicePixelRatio 画面の解像度比
 * @returns {{cssSize: number, pixelSize: number, scale: number}} cssSize: CSSピクセルの一辺、pixelSize: <canvas>の画素数の一辺、scale: ctx.setTransform に渡す倍率
 */
export function computeSpriteIconCanvasLayout(devicePixelRatio) {
    return computeSpriteCanvasLayout(SPRITE_ICON_SIZE, devicePixelRatio);
}

/**
 * devicePixelRatio の変化を知るための matchMedia の問い合わせの文字列を返す。
 * @param {number} devicePixelRatio 画面の解像度比（正の有限の数でなければ 1）
 * @returns {string} `(resolution: <dpr>dppx)`
 */
export function toResolutionMediaQuery(devicePixelRatio) {
    return `(resolution: ${normalizeDevicePixelRatio(devicePixelRatio)}dppx)`;
}
