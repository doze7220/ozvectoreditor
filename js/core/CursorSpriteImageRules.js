/**
 * 責務: カーソルの絵の32×32の切り取り・描くときの変換・空の絵の判定・`cursor`の値の文字列・`image-set`の書き方の選択を決める（状態・DOMを持たない規則）。
 * <canvas>・`CSS`の呼び出しは持たず、数値・文字列・渡された照会だけで決める。
 */
import { toRotationTransform } from './RotationRules.js';

/**
 * カーソルの絵の一辺（CSSピクセル）。
 * @type {number}
 */
export const CURSOR_SPRITE_SIZE = 32;

/** 向きを回す絵の切り取りの左上（原点から左・上へ）。原点が32×32の中心になる。 */
const TURNED_OFFSET = -CURSOR_SPRITE_SIZE / 2;

/** `image-set`の確かめ用の画像（1×1の透明なPNGのdata URL）。 */
const PROBE_DATA_URL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

/**
 * -0を0にする。
 * @param {number} value
 * @returns {number}
 */
function normalizeZero(value) {
    return value === 0 ? 0 : value;
}

/**
 * 絵の外枠の1つの端から、32×32の左（上）の位置を求める。`floor(min)`を`-31`〜`0`に収める（原点が必ず32×32の中に入る）。
 * @param {number} min 外枠の左（上）の端
 * @returns {number} 切り取りの左（上）。0以下の整数
 */
function toFrameStart(min) {
    return normalizeZero(Math.min(0, Math.max(-(CURSOR_SPRITE_SIZE - 1), Math.floor(min))));
}

/**
 * `bounds`が4つの有限の数を持ち、`min <= max`の形か。
 * @param {*} bounds
 * @returns {boolean}
 */
function isUsableBounds(bounds) {
    if (bounds === null || typeof bounds !== 'object') return false;
    const { minX, minY, maxX, maxY } = bounds;
    return [minX, minY, maxX, maxY].every((v) => typeof v === 'number' && Number.isFinite(v))
        && minX <= maxX && minY <= maxY;
}

/**
 * 絵のどこを32×32として切り取るかと、押す点（切り取りの中の位置）を求める。
 * ふつうの絵は外枠の左上（切り下げ）から切り取り、原点が必ず32×32の中に入る範囲に収める。
 * 向きを回す絵（`turned`が真）は`bounds`を見ず、原点が中心（16, 16）になる切り取りにする。
 * @param {{minX: number, minY: number, maxX: number, maxY: number}|null|undefined} bounds スプライトの外枠
 * @param {boolean} turned 向きを回す絵（`cursor-scale`・`cursor-rotate`）か
 * @returns {{left: number, top: number, hotspot: {x: number, y: number}}|null} 切り取りの左上（ワールド）と押す点（0〜31の整数）。ふつうの絵で`bounds`が使えなければ`null`
 */
export function resolveCursorSpriteFrame(bounds, turned) {
    if (turned) {
        return {
            left: TURNED_OFFSET,
            top: TURNED_OFFSET,
            hotspot: { x: -TURNED_OFFSET, y: -TURNED_OFFSET },
        };
    }
    if (!isUsableBounds(bounds)) return null;
    const left = toFrameStart(bounds.minX);
    const top = toFrameStart(bounds.minY);
    return {
        left,
        top,
        hotspot: { x: normalizeZero(-left), y: normalizeZero(-top) },
    };
}

/**
 * `ctx.setTransform`へ渡す値を求める。ワールドの点を原点の周りに`degrees`だけ時計回り（画面の見た目）に回し、切り取りの左上を引き、`scale`を掛ける。
 * 回転は`RotationRules.toRotationTransform`で組み立てる（式は写さない）。原点は押す点×`scale`に写る。
 * @param {{left: number, top: number}} frame `resolveCursorSpriteFrame`の戻り値
 * @param {number} degrees 回す角度（度。時計回りが正）
 * @param {number} scale `<canvas>`の倍率（`computeSpriteCanvasLayout`の`scale`）
 * @returns {{a: number, b: number, c: number, d: number, e: number, f: number}} 変換の6つの値
 */
export function computeCursorSpriteTransform(frame, degrees, scale) {
    const rotation = toRotationTransform({ x: 0, y: 0 }, degrees * Math.PI / 180);
    return {
        a: normalizeZero(rotation.a * scale),
        b: normalizeZero(rotation.b * scale),
        c: normalizeZero(rotation.c * scale),
        d: normalizeZero(rotation.d * scale),
        e: normalizeZero((rotation.e - frame.left) * scale),
        f: normalizeZero((rotation.f - frame.top) * scale),
    };
}

/**
 * RGBAの並びに、不透明度が0でない画素が1つでもあるか（描かれたものがあるか）。
 * @param {ArrayLike<number>} data `getImageData`の`data`と同じ並び（4つ組のRGBA）
 * @returns {boolean} 1つでもあれば true
 */
export function hasVisiblePixel(data) {
    for (let i = 3; i < data.length; i += 4) {
        if (data[i] !== 0) return true;
    }
    return false;
}

/**
 * `cursor`の値（絵の部分）の文字列を作る。予備の形はつなげない（呼ぶ側が`, <今の形>`をつなぐ）。
 * `scale`が1、または`imageSetName`が`null`なら`url("…") x y`。それ以外は`<imageSetName>(url("…") <scale>x) x y`。
 * 倍率には`devicePixelRatio`でなく丸めた後の`scale`を書く（見た目がちょうど32になる）。押す点はCSSピクセルのまま。
 * @param {{dataUrl: string, hotspot: {x: number, y: number}, scale: number, imageSetName: string|null}} params `imageSetName`は`resolveImageSetName`の戻り値
 * @returns {string} `cursor`の値の絵の部分
 */
export function toCursorImageValue({ dataUrl, hotspot, scale, imageSetName }) {
    const point = `${hotspot.x} ${hotspot.y}`;
    if (scale === 1 || imageSetName === null) {
        return `url("${dataUrl}") ${point}`;
    }
    return `${imageSetName}(url("${dataUrl}") ${scale}x) ${point}`;
}

/**
 * `cursor`で使える`image-set`の書き方の名前を選ぶ。`image-set`、次に`-webkit-image-set`の順に照会へ渡し、先に通った名前を返す。
 * 確かめ用の値は、`image-set(url("…") 2x) 0 0, auto`のように予備のキーワードまで付けた`cursor`の値全体にする
 * （`cursor`は予備のキーワードが無いと文法に合わず、対応しているブラウザでも通らないため）。
 * @param {function(string): boolean} supportsCursor `cursor`の値を渡して使えるか答える照会（`CSS.supports('cursor', 値)`相当）
 * @returns {string|null} 通った名前。どちらも通らなければ`null`
 */
export function resolveImageSetName(supportsCursor) {
    for (const name of ['image-set', '-webkit-image-set']) {
        if (supportsCursor(`${name}(url("${PROBE_DATA_URL}") 2x) 0 0, auto`)) {
            return name;
        }
    }
    return null;
}
