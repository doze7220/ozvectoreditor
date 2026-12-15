/**
 * 責務：`data-sprite-icon`を持つボタンへ、`asset/sprite/`の同じ名前のスプライトJSを描いた`<canvas>`を入れ、`devicePixelRatio`が変わったら描き直す配線。
 * 判定・計算の規則は持たない（`SpriteIconRules`）。
 */
import {
    isSpriteIconFileName,
    pickDrawableSprite,
    computeSpriteIconCanvasLayout,
} from '../core/SpriteIconRules.js';

/**
 * 描いたアイコンの一覧（描き直し用）。
 * @type {Array<{button: HTMLElement, canvas: HTMLCanvasElement, sprite: {draw: function(CanvasRenderingContext2D): void}, name: string}>}
 */
const drawnIcons = [];

/**
 * 今の`devicePixelRatio`で、DOMに入れていない新しい`<canvas>`へスプライトを描いて返す。例外はそのまま投げる。
 * @param {{draw: function(CanvasRenderingContext2D): void}} sprite 描けるスプライト（`draw`だけを使う）。
 * @returns {HTMLCanvasElement} 描き終えた`<canvas>`。
 */
function createIconCanvas(sprite) {
    const layout = computeSpriteIconCanvasLayout(window.devicePixelRatio);
    const canvas = document.createElement('canvas');
    canvas.width = layout.pixelSize;
    canvas.height = layout.pixelSize;
    canvas.style.width = `${layout.cssSize}px`;
    canvas.style.height = `${layout.cssSize}px`;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(layout.scale, 0, 0, layout.scale, 0, 0);
    sprite.draw(ctx);
    return canvas;
}

/**
 * 1つのボタンのスプライトJSを読みにいき、描けたら中身を`<canvas>`に入れ替える。
 * 読めない（無い・JSとして読めない）ときは何もしない。読めたが描けない・描く途中で失敗したときは`console.warn`して何もしない。
 * @param {HTMLElement} button `data-sprite-icon`を持つボタン。
 * @param {string} name ファイル名（`isSpriteIconFileName`を満たす値）。
 * @param {function(string): Promise<Object|null>} loadSpriteModule スプライトJSを読む関数（読めなければ`null`）。
 * @returns {Promise<void>}
 */
async function loadAndDrawIcon(button, name, loadSpriteModule) {
    const moduleNamespace = await loadSpriteModule(name);
    if (moduleNamespace === null) return;
    const sprite = pickDrawableSprite(moduleNamespace);
    if (sprite === null) {
        console.warn(`ToolIconWiring: ${name}.js は描ける形ではありません。アイコンを替えません。`);
        return;
    }
    try {
        const canvas = createIconCanvas(sprite);
        button.replaceChildren(canvas);
        drawnIcons.push({ button, canvas, sprite, name });
    } catch (error) {
        console.warn(`ToolIconWiring: ${name}.js を描けませんでした。アイコンを替えません。`);
    }
}

/**
 * 描いたアイコンを全部、今の`devicePixelRatio`で描き直して入れ替える（ファイルは読み直さない）。
 * 描き直しに失敗したものは`console.warn`して前の`<canvas>`のまま。
 * @returns {void}
 */
function redrawAllIcons() {
    for (const icon of drawnIcons) {
        try {
            const canvas = createIconCanvas(icon.sprite);
            icon.button.replaceChildren(canvas);
            icon.canvas = canvas;
        } catch (error) {
            console.warn(`ToolIconWiring: ${icon.name}.js を描き直せませんでした。前のアイコンのままにします。`);
        }
    }
}

/**
 * ボタンのアイコンを、`asset/sprite/`のスプライトJSで描く。起動時に1回だけ呼ぶ（2回呼ばない）。
 * 対象は`index.html`の`button[data-sprite-icon]`全部。ボタンとファイル名の対応の1か所は`index.html`の属性で、このファイルはファイル名の表を持たない。
 * 置いたファイルの一覧は持たず、全部を並行して読みにいく（無いファイルはブラウザがコンソールに404を出すが、知らせない）。読めたものから順に替わる。
 * ファイル名として受理できない属性の値は`console.warn`して読まない。
 * 読めたが描けない・描く途中で失敗したものは`console.warn`を1行出して中身のまま。中身の入れ替えは描き終えてから。
 * スプライトJSのうち`draw`だけを使う。正方形の外・`bounds`の扱いは`SpriteIconRules.computeSpriteIconCanvasLayout`のJSDocを参照。
 * `devicePixelRatio`が変わったら、描いたアイコンを全部描き直す（ファイルは読み直さない。描き直しに失敗したものは前の`<canvas>`のまま）。
 * 読み込みと購読は受け取った関数（実体は`SpriteModuleWiring`。`wiring/`どうしは import しないので`main.js`が渡す）を使う。
 * @param {{loadSpriteModule: function(string): Promise<Object|null>, watchDevicePixelRatio: function(function(): void): void}} deps 注入する関数。
 * @returns {void}
 */
export function drawToolIcons({ loadSpriteModule, watchDevicePixelRatio }) {
    const buttons = document.querySelectorAll('button[data-sprite-icon]');
    for (const button of buttons) {
        const name = button.getAttribute('data-sprite-icon');
        if (!isSpriteIconFileName(name)) {
            console.warn(`ToolIconWiring: data-sprite-icon の値 "${name}" はファイル名として受理できません。読みません。`);
            continue;
        }
        loadAndDrawIcon(button, name, loadSpriteModule);
    }
    watchDevicePixelRatio(redrawAllIcons);
}
