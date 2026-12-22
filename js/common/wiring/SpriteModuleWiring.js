/**
 * 責務：`asset/sprite/`のスプライトJSを動的importで読む口と、`devicePixelRatio`の変化の購読の口を、アイコンとカーソルの絵で共用する配線。
 * 判定・計算の規則は持たない（`SpriteIconRules`）。
 */
import { toResolutionMediaQuery } from '../core/SpriteIconRules.js';

/** スプライトJSの置き場のフォルダ（`asset/sprite/`）を指す場所。置き場を指すのはここ1か所。 */
const SPRITE_DIRECTORY_URL = new URL('../../../asset/sprite/', import.meta.url);

/**
 * `asset/sprite/<name>.js`を動的`import()`し、モジュールの名前空間を返す。読めない（無い・JSとして読めない）ときは`null`（知らせない）。
 * `name`は`SpriteIconRules.isSpriteIconFileName`を満たす値であること（呼ぶ側の約束。ここでは確かめない）。
 * @param {string} name 拡張子を除いたファイル名。
 * @returns {Promise<Object|null>} モジュールの名前空間。読めなければ`null`。
 */
export async function loadSpriteModule(name) {
    try {
        return await import(new URL(`${name}.js`, SPRITE_DIRECTORY_URL).href);
    } catch (error) {
        return null;
    }
}

/**
 * `devicePixelRatio`が変わったら`onChange()`を呼ぶよう購読する。変わったら呼んだ後、新しい値で購読し直す。`matchMedia`が無い環境では購読しない。
 * 呼ぶたびに独立した購読になる（共用する側ごとに1回ずつ呼んでよい）。
 * @param {function(): void} onChange 変わったときに呼ぶ関数。
 * @returns {void}
 */
export function watchDevicePixelRatio(onChange) {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia(toResolutionMediaQuery(window.devicePixelRatio));
    query.addEventListener('change', () => {
        onChange();
        watchDevicePixelRatio(onChange);
    }, { once: true });
}
