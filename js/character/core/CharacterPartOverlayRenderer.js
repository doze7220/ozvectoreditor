/**
 * 責務: キャラクターエディタのパーツの上に重ねる表示（選んでいるパーツの選択の枠・ホバーの強調・回転と反転の中心の印）をCanvasへ描く。
 * 状態を持たず、パーツ本体・印・薄い絵は描かない（`CharacterPartRenderer`の担当）。範囲選択の矩形は`CanvasManager`が描く。
 */
import { computePartTransform, computePartMarkRect, computePartFrameCorners, computePartLinearScale } from './CharacterPartRules.js';
import { CANVAS_ART_STATUS } from './CanvasArtRules.js';

/**
 * 選択の枠・印のホバーの縁取りの線の太さ（画面上のpx）。描くとき`÷ viewScale`して画面上一定にする。
 * @type {number}
 */
const OVERLAY_LINE_WIDTH_PX = 1;

/**
 * 回転・反転の中心の印の十字の半分の長さ（画面上のpx）。描くとき`÷ viewScale`して画面上一定にする。
 * @type {number}
 */
const PIVOT_CROSS_HALF_PX = 6;

/**
 * 回転・反転の中心の印の丸の半径（画面上のpx）。描くとき`÷ viewScale`して画面上一定にする。
 * @type {number}
 */
const PIVOT_RADIUS_PX = 3;

/**
 * 描く材料。
 * @typedef {Object} PartOverlayOptions
 * @property {function(string): Object} resolveArt - 元のキャンバスの識別子 → 絵の控え（`CanvasArtRules`の`CanvasArt`。`CanvasArtCache.resolve`）
 * @property {number} viewScale - ビューの倍率（線を画面上一定にするため）
 * @property {{selectionFrame: string, markHover: string}} colors - 選択の枠の色・印のホバーの縁取りの色（CSSの色の文字列。正本は`index.html`の配色の定義）
 */

/**
 * 選んでいるパーツの選択の枠を描く。表示するパーツ（`visible`が偽でない）ごとに、`computePartFrameCorners`の4つの角を閉じた線で結ぶ。
 * 線は画面上1px・`colors.selectionFrame`。角が求められない（`loading`など）パーツは描かない。
 * 枠の角は`computePartFrameCorners`の結果だけを使い、ここで求め直さない（印の四角・変換も同じ）。
 * 呼ぶ前後で`ctx`の変換・線の設定は変わらない（`save`と`restore`が対）。
 * `parts`の形の持ち主は`io/CharacterSerializer`の`CharacterPart`。表の都合で型参照しない。
 * @param {CanvasRenderingContext2D} ctx - 描画先（描画変換はワールド座標＝キャラクターの座標に設定済み）
 * @param {Array<{canvasId: string, visible: boolean, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} parts - 枠を描くパーツ（選んでいるパーツ。並びの順）
 * @param {PartOverlayOptions} options - 描く材料
 * @returns {void}
 */
export function drawPartSelectionFrames(ctx, parts, options) {
    const { viewScale } = options;
    ctx.save();
    ctx.strokeStyle = options.colors.selectionFrame;
    ctx.lineWidth = OVERLAY_LINE_WIDTH_PX / viewScale;
    ctx.setLineDash([]);
    for (const part of parts) {
        if (part.visible === false) {
            continue;
        }
        const corners = computePartFrameCorners(part, options.resolveArt(part.canvasId), viewScale);
        if (corners === null) {
            continue;
        }
        ctx.beginPath();
        ctx.moveTo(corners[0].x, corners[0].y);
        for (let i = 1; i < corners.length; i++) {
            ctx.lineTo(corners[i].x, corners[i].y);
        }
        ctx.closePath();
        ctx.stroke();
    }
    ctx.restore();
}

/**
 * 回転・反転の中心（1枚のとき元のキャンバスの原点の位置）の印を描く。画面上一定の大きさの十字と小さな丸を、`colors.selectionFrame`・画面上1pxの線で描く（新しい色は足さない）。
 * 位置は渡された点のまま使い、ここで求め直さない。呼ぶ前後で`ctx`の変換・線の設定は変わらない（`save`と`restore`が対）。
 * @param {CanvasRenderingContext2D} ctx - 描画先（描画変換はワールド座標）
 * @param {{x: number, y: number}} pivot - 中心の印の位置（ワールド座標。`resolvePartTransformFrameView`の`pivot`）
 * @param {PartOverlayOptions} options - 描く材料（`viewScale`・`colors.selectionFrame`を使う）
 * @returns {void}
 */
export function drawPartTransformPivot(ctx, pivot, options) {
    const { viewScale } = options;
    const half = PIVOT_CROSS_HALF_PX / viewScale;
    ctx.save();
    ctx.strokeStyle = options.colors.selectionFrame;
    ctx.lineWidth = OVERLAY_LINE_WIDTH_PX / viewScale;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(pivot.x - half, pivot.y);
    ctx.lineTo(pivot.x + half, pivot.y);
    ctx.moveTo(pivot.x, pivot.y - half);
    ctx.lineTo(pivot.x, pivot.y + half);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(pivot.x, pivot.y, PIVOT_RADIUS_PX / viewScale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
}

/**
 * ホバーしているパーツを強調して描く。隠したパーツ・`loading`・知らない状態は何も描かない。
 * - `ready`：`save` → `computePartTransform`の結果を`transform`で当てる → `art.shapes`の`drawHover(ctx, viewScale · computePartLinearScale(part))`を順に呼ぶ（ベクターエディタのホバーと同じ見た目）→ `restore`。
 *   変換は`computePartTransform`の結果を当てるだけで、ここでは求め直さない。
 *   `drawHover`へ渡す倍率に変換の線形の倍率を掛けて、線の上乗せ幅を画面上で一定に保つ（縦横の倍率が違うときは軸の向きで少し太い・細いが出る）。
 * - `empty`・`missing`：`computePartMarkRect`の四角を`colors.markHover`・画面上一定の太さで縁取る（印の四角は求め直さない）。
 * 呼ぶ前後で`ctx`の変換・線の設定は変わらない（`save`と`restore`が対）。
 * `part`の形の持ち主は`io/CharacterSerializer`の`CharacterPart`。表の都合で型参照しない。
 * @param {CanvasRenderingContext2D} ctx - 描画先（描画変換はワールド座標）
 * @param {{canvasId: string, visible: boolean, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}} part - ホバーしているパーツ
 * @param {PartOverlayOptions} options - 描く材料
 * @returns {void}
 */
export function drawPartHover(ctx, part, options) {
    if (part.visible === false) {
        return;
    }
    const { viewScale } = options;
    const art = options.resolveArt(part.canvasId);
    if (art.status === CANVAS_ART_STATUS.READY) {
        const t = computePartTransform(part);
        ctx.save();
        ctx.transform(t.a, t.b, t.c, t.d, t.e, t.f);
        for (const shape of art.shapes) {
            shape.drawHover(ctx, viewScale * computePartLinearScale(part));
        }
        ctx.restore();
    } else if (art.status === CANVAS_ART_STATUS.EMPTY || art.status === CANVAS_ART_STATUS.MISSING) {
        const rect = computePartMarkRect(part, viewScale);
        ctx.save();
        ctx.strokeStyle = options.colors.markHover;
        ctx.lineWidth = OVERLAY_LINE_WIDTH_PX / viewScale;
        ctx.setLineDash([]);
        ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
        ctx.restore();
    }
}
