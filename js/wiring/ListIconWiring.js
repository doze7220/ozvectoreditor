/**
 * 責務：`asset/sprite/`の一覧のアイコンのスプライトJS（`list-*.js`）を読んで16×16に描き、データURLと印のクラスを文書の根へ書く配線。`devicePixelRatio`が変わったら描き直す。
 * 判定・計算の規則は持たない（`ListIconRules`・`SpriteIconRules`）。見せ方は`index.html`のCSSの塊「一覧のアイコンの絵」。
 */
import {
    LIST_ICON_SIZE,
    LIST_ICON_NAMES,
    toListIconClassName,
    toListIconPropertyName,
    toListIconImageValue,
} from '../core/ListIconRules.js';
import { pickDrawableSprite, computeSpriteCanvasLayout } from '../core/SpriteIconRules.js';

/**
 * 描けたアイコンの一覧（描き直し用）。
 * @type {Array<{name: string, sprite: {draw: function(CanvasRenderingContext2D): void}}>}
 */
const drawnIcons = [];

/**
 * 今の`devicePixelRatio`で、DOMに入れていない新しい`<canvas>`へスプライトを描き、PNGのデータURLを返す。例外はそのまま投げる。
 * @param {{draw: function(CanvasRenderingContext2D): void}} sprite 描けるスプライト（`draw`だけを使う。`bounds`は見ない）。
 * @returns {string} PNGのデータURL。
 */
function renderIconDataUrl(sprite) {
    const layout = computeSpriteCanvasLayout(LIST_ICON_SIZE, window.devicePixelRatio);
    const canvas = document.createElement('canvas');
    canvas.width = layout.pixelSize;
    canvas.height = layout.pixelSize;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(layout.scale, 0, 0, layout.scale, 0, 0);
    sprite.draw(ctx);
    return canvas.toDataURL('image/png');
}

/**
 * 1つのファイルを読みにいき、描けたら根へ絵の値と印のクラスを書く。
 * 読めない（無い・JSとして読めない）ときは何もしない。読めたが描けない・描く途中で失敗したときは`console.warn`して何もしない。
 * 根へは、描き終えてデータURLができてから、絵の値→印のクラスの順に書く（逆だと、今のアイコンが隠れて絵が無い瞬間ができる）。
 * @param {string} name ファイル名（`LIST_ICON_NAMES`の要素）。
 * @param {function(string): Promise<Object|null>} loadSpriteModule スプライトJSを読む関数（読めなければ`null`）。
 * @returns {Promise<void>}
 */
async function loadAndApplyIcon(name, loadSpriteModule) {
    const moduleNamespace = await loadSpriteModule(name);
    if (moduleNamespace === null) return;
    const sprite = pickDrawableSprite(moduleNamespace);
    if (sprite === null) {
        console.warn(`ListIconWiring: ${name}.js は描ける形ではありません。アイコンを替えません。`);
        return;
    }
    try {
        const dataUrl = renderIconDataUrl(sprite);
        const root = document.documentElement;
        root.style.setProperty(toListIconPropertyName(name), toListIconImageValue(dataUrl));
        root.classList.add(toListIconClassName(name));
        drawnIcons.push({ name, sprite });
    } catch (error) {
        console.warn(`ListIconWiring: ${name}.js を描けませんでした。アイコンを替えません。`);
    }
}

/**
 * 描けたアイコンを全部、今の`devicePixelRatio`で描き直し、絵の値だけを書き換える（ファイルは読み直さない）。
 * 描き直しに失敗したものは`console.warn`して前の絵のまま。
 * @returns {void}
 */
function redrawAllIcons() {
    const root = document.documentElement;
    for (const icon of drawnIcons) {
        try {
            const dataUrl = renderIconDataUrl(icon.sprite);
            root.style.setProperty(toListIconPropertyName(icon.name), toListIconImageValue(dataUrl));
        } catch (error) {
            console.warn(`ListIconWiring: ${icon.name}.js を描き直せませんでした。前のアイコンのままにします。`);
        }
    }
}

/**
 * 右の2つの一覧（キャンバス・図形）のアイコンを、`asset/sprite/list-*.js`で描く。起動時に1回だけ呼ぶ（2回呼ばない）。
 * 読みにいくファイル名は`LIST_ICON_NAMES`の全部を並行して読む（無いファイルはブラウザがコンソールに404を出すが、知らせない）。読めたものから順に替わる。
 * 描けたものだけ、文書の根へ`--sprite-<ファイル名>`と印のクラス`has-<ファイル名>`を書く。ファイル名と出る所の対応は`index.html`のCSSの塊「一覧のアイコンの絵」だけが持つ。
 * 何も描かれない（透明のままの）絵も、そのまま出す（警告しない）。
 * `devicePixelRatio`が変わったら、描けたものを全部描き直す（ファイルは読み直さない）。
 * 読み込みと購読は受け取った関数（実体は`SpriteModuleWiring`。`wiring/`どうしは import しないので`main.js`が渡す）を使う。
 * @param {{loadSpriteModule: function(string): Promise<Object|null>, watchDevicePixelRatio: function(function(): void): void}} deps 注入する関数。
 * @returns {void}
 */
export function loadListIcons({ loadSpriteModule, watchDevicePixelRatio }) {
    for (const name of LIST_ICON_NAMES) {
        loadAndApplyIcon(name, loadSpriteModule);
    }
    watchDevicePixelRatio(redrawAllIcons);
}
