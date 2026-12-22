/**
 * 責務: 1つの`<canvas>`へ図形1つをサムネイルとして描く（引数だけから描き、状態を持たない）。
 * `CanvasManager`・`RulerRenderer`と同じく、引数だけから毎回描くレンダラー。
 */

import { THUMBNAIL_SIZE_PX, computeThumbnailFit, resolveThumbnailStrokeWidth } from './ThumbnailRules.js';
import { OPACITY_FULL } from '../../common/core/ItemAttributeRules.js';
import { drawWithOpacity } from '../../common/core/OpacityLayerRenderer.js';

/** 恒等変換（写しを作るためだけに使う。凍結した定数）。 */
const IDENTITY_TRANSFORM = Object.freeze({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });

/**
 * 図形1つをサムネイルとして`<canvas>`へ描く。元の図形は書き換えず、`createTransformed`の写しへ線の太さの下限を当てて描く。
 * 内部バッファは `THUMBNAIL_SIZE_PX × pixelRatio` の正方形にし直す（代入で内容も消える）。外枠が求められなければ空のまま。
 * 写しの`strokeWidth`を書き換えるのは、`draw`が`lineWidth`に自身の`strokeWidth`を使うため。図形種別の分岐・固有のプロパティ名は持たない。
 * 線も塗りもない図形は`draw`が何も描かず、空の枠になる。
 * `<canvas>`は透明に消えて図形だけを描くので、キャンバスの背景・アウトライン表示の影響を受けない（枠の背景はCSSの灰色で、同じ灰色の図形は枠の上で見えない）。
 * 図形1つの`draw`だけを呼ぶので、複合パスの中の図形も図形自身のスタイルで描き、複合パスの色にはしない。フォルダ・複合パス専用の描き方やホバーの強調は持たない。
 * @param {HTMLCanvasElement} canvas 描画先
 * @param {{ strokeWidth: number, createTransformed: function(Object): Object }} shape 図形（共通メソッド`createTransformed`・`draw`を持つ）
 * @param {{minX:number, minY:number, maxX:number, maxY:number}|null} bounds 図形の外枠（線の太さを含む）
 * @param {number} pixelRatio `devicePixelRatio`
 * @param {number} [opacity] 不透明度（0〜100の整数。`drawWithOpacity`でまとめて薄く描く。省略時は100%＝今までと同じ命令）。0%は空に見える。複合パスの中の図形は呼び出し側が100を渡す
 * @returns {void}
 */
export function drawThumbnail(canvas, shape, bounds, pixelRatio, opacity = OPACITY_FULL) {
    const size = Math.max(1, Math.round(THUMBNAIL_SIZE_PX * pixelRatio));
    canvas.width = size;
    canvas.height = size;
    const fit = computeThumbnailFit(bounds);
    if (fit === null) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const copy = shape.createTransformed(IDENTITY_TRANSFORM);
    copy.strokeWidth = resolveThumbnailStrokeWidth(shape.strokeWidth, fit.scale);
    const r = canvas.width / THUMBNAIL_SIZE_PX;
    ctx.setTransform(r * fit.scale, 0, 0, r * fit.scale, r * fit.offsetX, r * fit.offsetY);
    drawWithOpacity(ctx, opacity, () => bounds, (target) => copy.draw(target));
}
