/**
 * 責務: キャラクターエディタに置いたパーツ（キャンバスの絵の控えを変換して置いたもの）と、元の絵が無い・空のときの印、引いている間の薄い絵をCanvasへ描く。
 * 状態を持たず、選択・ホバーの強調・ハンドル・アウトライン表示・下絵は描かない。描く単位1つの描き方は`DrawUnitRenderer`に任せる。
 */
import { drawUnit } from '../../common/core/DrawUnitRenderer.js';
import { drawWithOpacity } from '../../common/core/OpacityLayerRenderer.js';
import { computePartTransform, computePartMarkRect } from './CharacterPartRules.js';
import { CANVAS_ART_STATUS } from './CanvasArtRules.js';

/**
 * 引いている間の薄い絵の不透明度（%）。この値の唯一の箇所。`drawWithOpacity`に渡す。
 * @type {number}
 */
export const PLACEMENT_PREVIEW_OPACITY = 50;

/**
 * 印の名前の文字の大きさ（画面上のpx）。描くとき`÷ viewScale`して画面上一定にする。
 * @type {number}
 */
const MARK_FONT_PX = 11;

/**
 * 「絵が無い」印の破線のパターン（画面上のpx）。描くとき各値を`÷ viewScale`する。
 * @type {ReadonlyArray<number>}
 */
const MISSING_MARK_DASH_PX = Object.freeze([4, 3]);

/**
 * 空の印の細かい点線のパターン（画面上のpx）。描くとき各値を`÷ viewScale`する。
 * @type {ReadonlyArray<number>}
 */
const EMPTY_MARK_DASH_PX = Object.freeze([1, 3]);

/**
 * 印の線の太さ（画面上のpx）。描くとき`÷ viewScale`する。
 * @type {number}
 */
const MARK_LINE_WIDTH_PX = 1;

/**
 * 名前の文字と印の四角の下端のすき間（画面上のpx）。描くとき`÷ viewScale`する。
 * @type {number}
 */
const MARK_LABEL_GAP_PX = 2;

/**
 * 描く材料。
 * @typedef {Object} PartDrawOptions
 * @property {function(string): Object} resolveArt - 元のキャンバスの識別子 → 絵の控え（`CanvasArtRules`の`CanvasArt`。`CanvasArtCache.resolve`）
 * @property {number} viewScale - ビューの倍率（印の大きさ・線・文字を画面上一定にするため）
 * @property {function(Object): ({minX:number, minY:number, maxX:number, maxY:number}|null)} measureShapeBounds - 図形 → 線を含む外枠（キャンバスの座標）
 * @property {function(Object): ({minX:number, minY:number, maxX:number, maxY:number}|null)} measureGroupBounds - `group`の描く単位 → 線を含む外枠（キャンバスの座標）
 * @property {{missing: string, empty: string}} markColors - 印の色（CSSの色の文字列。正本は`index.html`の配色の定義）
 */

/**
 * パーツを並びの順（後ろほど手前）に描く。表示するパーツ（`visible`が偽でない）だけを描く。
 * 絵の控えの状態ごとに、
 * - `ready`：`save` → `computePartTransform`の結果を`transform`で当てる → `art.units`を`drawUnit`で順に描く → `restore`。
 *   描く単位の作り方・不透明度・切り抜き・複合パスの描き方はここに書かず、`drawUnit`を使い回す。変換は`computePartTransform`の結果だけを当てる（値から変換を求める所はそこだけ）。
 * - `missing`：「絵が無い」印（破線の四角と`canvasName`の文字）。
 * - `empty`：控えめな印（細かい点線の四角。文字なし）。
 * - `loading`・知らない状態：何も描かない。
 * 印の四角の位置・大きさは`CharacterPartRules.computePartMarkRect`の結果だけを使い、ここで求め直さない（当たりの`findPartAt`と同じ範囲にするため）。
 * ホバーの強調・選択の枠・ハンドル・アウトライン表示・選んでいない物を薄くする表示・下絵は描かない。
 * 呼ぶ前後で`ctx`の変換・線の設定は変わらない（`save`と`restore`が対）。
 * `parts`の形の持ち主は`io/CharacterSerializer`の`CharacterPart`。表の都合で型参照しない。
 * @param {CanvasRenderingContext2D} ctx - 描画先（描画変換はワールド座標＝キャラクターの座標に設定済み）
 * @param {Array<{canvasId: string, canvasName: string, visible: boolean, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} parts - パーツの並び（後ろほど手前）
 * @param {PartDrawOptions} options - 描く材料
 * @returns {void}
 */
export function drawCharacterParts(ctx, parts, options) {
    for (const part of parts) {
        if (part.visible === false) {
            continue;
        }
        const art = options.resolveArt(part.canvasId);
        if (art.status === CANVAS_ART_STATUS.READY) {
            ctx.save();
            applyPartTransform(ctx, part);
            drawArtUnits(ctx, art, options);
            ctx.restore();
        } else if (art.status === CANVAS_ART_STATUS.MISSING) {
            drawMissingMark(ctx, part, options);
        } else if (art.status === CANVAS_ART_STATUS.EMPTY) {
            drawEmptyMark(ctx, part, options);
        }
    }
}

/**
 * 引いている間の薄い絵を描く。パーツごとに`save` → 変換 → `drawWithOpacity`（`PLACEMENT_PREVIEW_OPACITY`%・外枠は`art.bounds`）で描く単位を描く → `restore`。
 * `empty`の印はそのまま描き、`loading`・`missing`は描かない。変換・描く単位の描き方は`drawCharacterParts`と同じ（`computePartTransform`・`drawUnit`）。
 * `parts`の形の持ち主は`io/CharacterSerializer`の`CharacterPart`。表の都合で型参照しない。
 * @param {CanvasRenderingContext2D} ctx - 描画先（描画変換はワールド座標）
 * @param {Array<{canvasId: string, canvasName: string, visible: boolean, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} parts - 置こうとしているパーツの並び（後ろほど手前）
 * @param {PartDrawOptions} options - 描く材料
 * @returns {void}
 */
export function drawPlacementPreview(ctx, parts, options) {
    for (const part of parts) {
        if (part.visible === false) {
            continue;
        }
        const art = options.resolveArt(part.canvasId);
        if (art.status === CANVAS_ART_STATUS.READY) {
            ctx.save();
            applyPartTransform(ctx, part);
            drawWithOpacity(ctx, PLACEMENT_PREVIEW_OPACITY, () => art.bounds, (target) => drawArtUnits(target, art, options));
            ctx.restore();
        } else if (art.status === CANVAS_ART_STATUS.EMPTY) {
            drawEmptyMark(ctx, part, options);
        }
    }
}

/**
 * パーツの変換（`computePartTransform`の結果）を`ctx`へ当てる。
 * @param {CanvasRenderingContext2D} ctx - 描画先
 * @param {{x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}} part - パーツ（形の持ち主は`io/CharacterSerializer`の`CharacterPart`。表の都合で型参照しない）
 * @returns {void}
 */
function applyPartTransform(ctx, part) {
    const t = computePartTransform(part);
    ctx.transform(t.a, t.b, t.c, t.d, t.e, t.f);
}

/**
 * 絵の控えの描く単位を順に描く（変換は呼ぶ側で当てる）。
 * @param {CanvasRenderingContext2D} target - 描画先
 * @param {{units: Array<Object>, shapeOpacities: Map<Object, number>}} art - 絵の控え
 * @param {PartDrawOptions} options - 描く材料
 * @returns {void}
 */
function drawArtUnits(target, art, options) {
    for (const unit of art.units) {
        drawUnit(target, unit, {
            shapeOpacities: art.shapeOpacities,
            measureShapeBounds: options.measureShapeBounds,
            measureGroupBounds: options.measureGroupBounds,
        });
    }
}

/**
 * 「絵が無い」印を描く：破線の四角と、四角の下の中央に`canvasName`。
 * @param {CanvasRenderingContext2D} ctx - 描画先
 * @param {{canvasName: string, x: number, y: number}} part - パーツ
 * @param {PartDrawOptions} options - 描く材料
 * @returns {void}
 */
function drawMissingMark(ctx, part, options) {
    const { viewScale } = options;
    const color = options.markColors.missing;
    const rect = computePartMarkRect(part, viewScale);
    ctx.save();
    strokeMarkRect(ctx, rect, color, MISSING_MARK_DASH_PX, viewScale);
    ctx.fillStyle = color;
    ctx.font = `${MARK_FONT_PX / viewScale}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(part.canvasName, rect.x + rect.width / 2, rect.y + rect.height + MARK_LABEL_GAP_PX / viewScale);
    ctx.restore();
}

/**
 * 空の印を描く：細かい点線の四角（文字なし）。
 * @param {CanvasRenderingContext2D} ctx - 描画先
 * @param {{x: number, y: number}} part - パーツ
 * @param {PartDrawOptions} options - 描く材料
 * @returns {void}
 */
function drawEmptyMark(ctx, part, options) {
    const { viewScale } = options;
    const rect = computePartMarkRect(part, viewScale);
    ctx.save();
    strokeMarkRect(ctx, rect, options.markColors.empty, EMPTY_MARK_DASH_PX, viewScale);
    ctx.restore();
}

/**
 * 印の四角を、画面上一定の太さ・破線で縁取る（呼ぶ側が`save`と`restore`で挟む）。
 * @param {CanvasRenderingContext2D} ctx - 描画先
 * @param {{x: number, y: number, width: number, height: number}} rect - 印の四角（`computePartMarkRect`の結果）
 * @param {string} color - 線の色
 * @param {ReadonlyArray<number>} dashPx - 破線のパターン（画面上のpx）
 * @param {number} viewScale - ビューの倍率
 * @returns {void}
 */
function strokeMarkRect(ctx, rect, color, dashPx, viewScale) {
    ctx.strokeStyle = color;
    ctx.lineWidth = MARK_LINE_WIDTH_PX / viewScale;
    ctx.setLineDash(dashPx.map((v) => v / viewScale));
    ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
}
