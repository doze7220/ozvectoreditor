/**
 * 責務: 描く物をまとめて薄く描く描き方（画面外のキャンバスの大きさ・位置の求め方・globalAlphaの掛け方・落とし方）の正本。
 * 状態を持たず、importもしない。書き出したJSの draw の写し（io/CodeExporter.js の DRAW_SOURCE）はこれに合わせる。
 */

/**
 * 画面外のキャンバスの範囲の外枠に足す余白（描き先の画素）。
 * サムネイルの線の太さの下限の広がり（0.5CSSピクセル×倍率）とアンチエイリアスのにじみを覆う。
 * 書き出したJSの写し（DRAW_SOURCE）へは CodeExporter.toModuleText がこの値を埋め込む。
 * @type {number}
 */
export const OPACITY_LAYER_MARGIN_PX = 4;

/**
 * 不透明度の上限（%）。これ以上は薄くしない（今までと同じ命令の並びで直接描く）。
 * @type {number}
 */
const OPACITY_FULL = 100;

/**
 * 描く物を、不透明度（%）をかけてまとめて薄く描く。線と塗りの重なりを含めて1枚の絵として薄くする。
 *
 * 決まり（これが正本。io/CodeExporter.js の DRAW_SOURCE の drawWithOpacity はこれに合わせた写しで、一致テストで確かめる。
 * 使う所は core/DrawUnitRenderer.js（入れ子で呼ぶ）・core/ThumbnailRenderer.js・core/CanvasManager.js（選んでいる図形以外をまとめて薄くする）・core/CharacterPartRenderer.js（引いている間の薄い絵））：
 * 1. opacity が数で opacity < 100 でなければ（100・undefined・受理しない値）drawContent(ctx) だけ呼ぶ
 *    （今と同じ命令の並び。save・globalAlpha を足さない）。
 * 2. opacity <= 0 なら何も描かない（命令なし）。
 * 3. ctx.getTransform が関数でない、または getBounds() が読めない（null・四つの有限の数でない・min>max）なら落とし方（9）。
 * 4. m = ctx.getTransform()。外枠の4隅を m で写し（回転・縦横の倍率が違う変換もそのまま）、
 *    x0 = floor(最小x) - 余白、y0 = floor(最小y) - 余白、x1 = ceil(最大x) + 余白、y1 = ceil(最大y) + 余白。
 *    余白は OPACITY_LAYER_MARGIN_PX。写した値が有限でなければ落とし方。
 * 5. 描き先と重なる範囲だけにする。ctx.canvas の width・height が正の有限の数なら x0・y0 を 0 以上に、
 *    x1・y1 を width・height 以下に切る。幅か高さが0以下、または切った後に面積が無ければ何も描かない。
 *    （大きく拡大しても画面外のキャンバスが描き先より大きくならないようにするため。）
 * 6. 画面外のキャンバスを毎回新しく作る（使い回さない）。ctx.canvas.ownerDocument.createElement('canvas') があればそれ、
 *    無ければ OffscreenCanvas が使えるときそれ。どちらも無い・例外・getContext('2d') が null なら落とし方。
 *    グローバルの document を使わないのは、描き先と同じ文書で作るためと、偽の ctx.canvas でテストできるため。
 * 7. layer.setTransform(m.a, m.b, m.c, m.d, m.e - x0, m.f - y0) してから drawContent(layer)（100%で描く）。
 *    作ったばかりの画面外のキャンバスは既定値（butt・miter・miterLimit 10・破線なし・globalAlpha 1）なので線の設定は足さない。
 * 8. base = ctx.globalAlpha（数でなければ1）。ctx.save() → ctx.setTransform(1,0,0,1,0,0) →
 *    ctx.globalAlpha = base * opacity / 100 → ctx.drawImage(layerCanvas, x0, y0) → ctx.restore()。
 *    clip・globalCompositeOperation・filter などは触らない。
 * 9. 落とし方：base を読み、ctx.save() → ctx.globalAlpha = base * opacity / 100 → drawContent(ctx) → ctx.restore()
 *    （重なりは濃くなるが例外を出さない）。
 *
 * 線だけ・塗りだけの図形も1〜99%は常に画面外のキャンバスを使う（描き分けない）。
 * drawContent の中の例外は捕まえない。
 *
 * @param {CanvasRenderingContext2D} ctx - 描き先。呼ぶ前後で変換・globalAlpha は変わらない（直接描く道筋は drawContent が決める）。
 * @param {number|undefined} opacity - 不透明度（%）。100・undefined・受理しない値は100%として扱う。
 * @param {() => ({minX:number, minY:number, maxX:number, maxY:number}|null)} getBounds
 *   いまの ctx の座標系での、描く物の線を含む外枠を返す関数。
 * @param {(target: CanvasRenderingContext2D) => void} drawContent - target へ100%で描く関数。
 * @returns {void}
 */
export function drawWithOpacity(ctx, opacity, getBounds, drawContent) {
    if (typeof opacity !== 'number' || !(opacity < OPACITY_FULL)) {
        drawContent(ctx);
        return;
    }
    if (opacity <= 0) {
        return;
    }
    if (typeof ctx.getTransform !== 'function') {
        drawWithAlphaOnly(ctx, opacity, drawContent);
        return;
    }
    const bounds = readBounds(getBounds());
    if (bounds === null) {
        drawWithAlphaOnly(ctx, opacity, drawContent);
        return;
    }
    const m = ctx.getTransform();
    const range = computeLayerRange(m, bounds);
    if (range === null) {
        drawWithAlphaOnly(ctx, opacity, drawContent);
        return;
    }
    const clipped = clipToTarget(range, ctx.canvas);
    if (clipped === null) {
        return;
    }
    const width = clipped.x1 - clipped.x0;
    const height = clipped.y1 - clipped.y0;
    const layerCanvas = createLayerCanvas(ctx, width, height);
    const layer = layerCanvas === null ? null : getLayerContext(layerCanvas);
    if (layer === null) {
        drawWithAlphaOnly(ctx, opacity, drawContent);
        return;
    }
    layer.setTransform(m.a, m.b, m.c, m.d, m.e - clipped.x0, m.f - clipped.y0);
    drawContent(layer);
    const base = readBaseAlpha(ctx);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = base * opacity / 100;
    ctx.drawImage(layerCanvas, clipped.x0, clipped.y0);
    ctx.restore();
}

/**
 * 落とし方：画面外のキャンバスを使わず globalAlpha だけで薄く描く（重なりは濃くなる）。
 * @param {CanvasRenderingContext2D} ctx - 描き先。
 * @param {number} opacity - 不透明度（%）。
 * @param {(target: CanvasRenderingContext2D) => void} drawContent - 描く関数。
 * @returns {void}
 */
function drawWithAlphaOnly(ctx, opacity, drawContent) {
    const base = readBaseAlpha(ctx);
    ctx.save();
    ctx.globalAlpha = base * opacity / 100;
    drawContent(ctx);
    ctx.restore();
}

/**
 * 呼ばれた時点の globalAlpha を読む。数でなければ1。
 * @param {CanvasRenderingContext2D} ctx - 描き先。
 * @returns {number} 掛け合わせる元の globalAlpha。
 */
function readBaseAlpha(ctx) {
    return typeof ctx.globalAlpha === 'number' ? ctx.globalAlpha : 1;
}

/**
 * 外枠が四つの有限の数で min <= max のときだけそのまま返す。
 * @param {*} value - getBounds() の戻り値。
 * @returns {{minX:number, minY:number, maxX:number, maxY:number}|null} 読めた外枠。読めなければ null。
 */
function readBounds(value) {
    if (value === null || typeof value !== 'object') {
        return null;
    }
    const { minX, minY, maxX, maxY } = value;
    if (!Number.isFinite(minX) || !Number.isFinite(minY) || !Number.isFinite(maxX) || !Number.isFinite(maxY)) {
        return null;
    }
    if (minX > maxX || minY > maxY) {
        return null;
    }
    return { minX, minY, maxX, maxY };
}

/**
 * 外枠の4隅を変換で写し、余白を足した描き先の画素の範囲を求める。
 * @param {{a:number, b:number, c:number, d:number, e:number, f:number}} m - いまの変換。
 * @param {{minX:number, minY:number, maxX:number, maxY:number}} bounds - 外枠。
 * @returns {{x0:number, y0:number, x1:number, y1:number}|null} 範囲。有限でなければ null。
 */
function computeLayerRange(m, bounds) {
    const xs = [];
    const ys = [];
    const corners = [
        [bounds.minX, bounds.minY],
        [bounds.maxX, bounds.minY],
        [bounds.minX, bounds.maxY],
        [bounds.maxX, bounds.maxY]
    ];
    for (const [x, y] of corners) {
        xs.push(m.a * x + m.c * y + m.e);
        ys.push(m.b * x + m.d * y + m.f);
    }
    const x0 = Math.floor(Math.min(...xs)) - OPACITY_LAYER_MARGIN_PX;
    const y0 = Math.floor(Math.min(...ys)) - OPACITY_LAYER_MARGIN_PX;
    const x1 = Math.ceil(Math.max(...xs)) + OPACITY_LAYER_MARGIN_PX;
    const y1 = Math.ceil(Math.max(...ys)) + OPACITY_LAYER_MARGIN_PX;
    if (!Number.isFinite(x0) || !Number.isFinite(y0) || !Number.isFinite(x1) || !Number.isFinite(y1)) {
        return null;
    }
    return { x0, y0, x1, y1 };
}

/**
 * 範囲を描き先のキャンバスと重なる部分だけにする。大きさが読めないときは切らない。
 * @param {{x0:number, y0:number, x1:number, y1:number}} range - 余白を含む範囲。
 * @param {*} canvas - 描き先のキャンバス（無くてもよい）。
 * @returns {{x0:number, y0:number, x1:number, y1:number}|null} 切った範囲。描き先の外（面積なし）なら null。
 */
function clipToTarget(range, canvas) {
    let { x0, y0, x1, y1 } = range;
    if (canvas && Number.isFinite(canvas.width) && Number.isFinite(canvas.height)) {
        if (canvas.width <= 0 || canvas.height <= 0) {
            return null;
        }
        x0 = Math.max(x0, 0);
        y0 = Math.max(y0, 0);
        x1 = Math.min(x1, canvas.width);
        y1 = Math.min(y1, canvas.height);
    }
    if (x1 <= x0 || y1 <= y0) {
        return null;
    }
    return { x0, y0, x1, y1 };
}

/**
 * 画面外のキャンバスを新しく作る。作れなければ null。
 * ctx.canvas.ownerDocument.createElement('canvas') があればそれ、無ければ OffscreenCanvas。
 * @param {CanvasRenderingContext2D} ctx - 描き先。
 * @param {number} width - 幅（画素）。
 * @param {number} height - 高さ（画素）。
 * @returns {*} 作ったキャンバス。作れなければ null。
 */
function createLayerCanvas(ctx, width, height) {
    try {
        const doc = ctx.canvas && ctx.canvas.ownerDocument;
        if (doc && typeof doc.createElement === 'function') {
            const element = doc.createElement('canvas');
            element.width = width;
            element.height = height;
            return element;
        }
        if (typeof OffscreenCanvas === 'function') {
            return new OffscreenCanvas(width, height);
        }
    } catch (error) {
        return null;
    }
    return null;
}

/**
 * 画面外のキャンバスの2D描画文脈を得る。得られなければ null。
 * @param {*} layerCanvas - 画面外のキャンバス。
 * @returns {*} 2D描画文脈。得られなければ null。
 */
function getLayerContext(layerCanvas) {
    try {
        return layerCanvas.getContext('2d') || null;
    } catch (error) {
        return null;
    }
}
