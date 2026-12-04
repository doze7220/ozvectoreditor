/**
 * 責務：書き出したスプライトJSのテキストをBlob URLの動的importで読み込み、その既定のexportの draw(ctx) を、
 * 外枠を収める変換を当てた指定の大きさの画面外の<canvas>へ描くことだけを担う。描画命令を持たず、状態を持たない。
 */
import { computeSpriteFitTransform } from '../core/SpriteFitRules.js';
import { isValidPngSize } from '../core/PngExportRules.js';

/**
 * スプライトJSのテキストから、PNG用の<canvas>を描く。
 *
 * 描き方は出力（JS）と共有する：絵はスプライトJSの `draw(ctx)` そのものを呼ぶので、
 * `DRAW_SOURCE`（CodeExporter）が変わってもこのクラスを直さずに同じ見た目になる。描画命令（moveTo・fill など）は持たない。
 * 外枠（bounds）は呼び出し側が渡す「線を含まない外枠」を使う（スプライトJSの `bounds` は線を含むので使わない）。
 * `devicePixelRatio` は掛けず、<canvas>の幅・高さは入力の値そのもの。背景は塗らない（余りも透明）。
 * テキストの読み込み手順は `check/SpriteCheckPage.js` の `#importModule` と同じだが、`check/` は import しない。
 * 例外は捕らえない（呼び出し側が捕らえる）。DOM に依存するため `node --test` のテストは置かない。
 */
export class SpriteRasterizer {
    /**
     * スプライトJSのテキストを、外枠を収める変換を当てて指定の大きさの<canvas>へ描く。
     * @param {string} moduleText 出力（JS）と同じ形のスプライトJSのテキスト
     * @param {{minX:number, minY:number, maxX:number, maxY:number}} bounds 線を含まない外枠（ワールド座標）
     * @param {number} width PNGの幅（px。1〜4096の整数）
     * @param {number} height PNGの高さ（px。1〜4096の整数）
     * @returns {Promise<HTMLCanvasElement>} 描き終えた画面外の<canvas>
     * @throws {Error} 幅・高さが範囲外／収める変換が求められない／既定のexportが draw 関数を持たない／2Dコンテキストが取れない
     */
    async render(moduleText, bounds, width, height) {
        if (!isValidPngSize(width) || !isValidPngSize(height)) {
            throw new Error('SpriteRasterizer: 幅・高さが範囲外です');
        }

        const fit = computeSpriteFitTransform(bounds, width, height, 0);
        if (fit === null) {
            throw new Error('SpriteRasterizer: 外枠を収める変換を求められません');
        }

        const sprite = await this.#importModule(moduleText);
        if (sprite === null || sprite === undefined || typeof sprite.draw !== 'function') {
            throw new Error('SpriteRasterizer: スプライトJSの既定のexportに draw 関数がありません');
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx === null) {
            throw new Error('SpriteRasterizer: 2Dコンテキストを取得できません');
        }

        ctx.setTransform(fit.scale, 0, 0, fit.scale, fit.offsetX, fit.offsetY);
        sprite.draw(ctx);
        return canvas;
    }

    /**
     * テキストをBlob URLの動的`import`で読み込み、既定のexportを返す（URLは成否にかかわらず解放する）。
     * @param {string} moduleText JSのテキスト
     * @returns {Promise<*>} 既定のexport
     */
    async #importModule(moduleText) {
        const blob = new Blob([moduleText], { type: 'text/javascript' });
        const url = URL.createObjectURL(blob);
        try {
            const module = await import(url);
            return module.default;
        } finally {
            URL.revokeObjectURL(url);
        }
    }
}
