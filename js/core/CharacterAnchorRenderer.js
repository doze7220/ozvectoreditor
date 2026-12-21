/**
 * 責務: キャラクターエディタのアンカー（印・線だけの矢印・親への点線）をCanvasへ描く。
 * 状態を持たず、印の位置・向き・親のリンクの先は渡されたまま使う（求めるのは`CharacterAnchorRules`）。
 */
import { toCharacterAnchorDirection } from './CharacterAnchorRules.js';

/**
 * 印の中心の円の半径（画面上のpx）。描くとき`÷ viewScale`して画面上一定にする。
 * @type {number}
 */
const MARK_RADIUS_PX = 4;

/**
 * 矢印の線の長さ（画面上のpx。中心の点から先まで）。
 * @type {number}
 */
const ARROW_LENGTH_PX = 28;

/**
 * 矢印の先の返し（2本の線）の長さ（画面上のpx）。
 * @type {number}
 */
const ARROW_HEAD_LENGTH_PX = 8;

/**
 * 矢印の先の返しが矢印の線から開く角度（ラジアン）。
 * @type {number}
 */
const ARROW_HEAD_SPREAD_RAD = Math.PI / 6;

/**
 * 印の線の太さ（画面上のpx）。
 * @type {number}
 */
const MARK_LINE_WIDTH_PX = 1.5;

/**
 * 縁取りの線の太さ（画面上のpx。印の線より太くして、絵と重なっても見えるようにする）。
 * @type {number}
 */
const OUTLINE_LINE_WIDTH_PX = 3.5;

/**
 * 親のリンクの点線の太さ（画面上のpx）。
 * @type {number}
 */
const LINK_LINE_WIDTH_PX = 1;

/**
 * 親のリンクの点線の刻み（画面上のpx。線の長さ・すき間）。
 * @type {Array<number>}
 */
const LINK_DASH_PX = [4, 4];

/**
 * 描く材料。
 * @typedef {Object} CharacterAnchorDrawOptions
 * @property {number} viewScale - ビューの倍率（大きさ・太さ・破線の刻みを画面上一定にするため）
 * @property {{mark: string, outline: string, link: string}} colors - 印・矢印の色、縁取りの色、親のリンクの色（CSSの色の文字列。正本は`index.html`の配色の定義）
 * @property {boolean} showLinks - 親のリンクの点線を描くか
 */

/**
 * アンカーの印を描く。`showLinks`なら先に、各印から親のリンクの先（`linkX`・`linkY`）への細い点線を描く。
 * 各印は、中心の小さな円と、その点から`toCharacterAnchorDirection(angle)`の向きへの線と、先の2本の返しだけの塗らない矢印。
 * 先に縁取り（`colors.outline`の太い線）、上に`colors.mark`の細い線で同じ形を描く。大きさ・太さ・破線の刻みは画面上一定（`÷ viewScale`）。
 * 位置・向き・リンクの先は渡された値のまま使い、ここで求め直さない。呼ぶ前後で`ctx`の変換・線の設定は変わらない（`save`と`restore`が対）。
 * @param {CanvasRenderingContext2D} ctx - 描画先（描画変換はワールド座標＝キャラクターの座標に設定済み）
 * @param {Array<{id: string, x: number, y: number, angle: number, linkX: number, linkY: number}>} marks - 描く印（`CharacterAnchorRules.listCharacterAnchorMarks`の結果）
 * @param {CharacterAnchorDrawOptions} options - 描く材料
 * @returns {void}
 */
export function drawCharacterAnchors(ctx, marks, options) {
    const { viewScale, colors, showLinks } = options;
    ctx.save();
    if (showLinks) {
        ctx.strokeStyle = colors.link;
        ctx.lineWidth = LINK_LINE_WIDTH_PX / viewScale;
        ctx.setLineDash(LINK_DASH_PX.map((length) => length / viewScale));
        for (const mark of marks) {
            ctx.beginPath();
            ctx.moveTo(mark.x, mark.y);
            ctx.lineTo(mark.linkX, mark.linkY);
            ctx.stroke();
        }
    }
    ctx.setLineDash([]);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const mark of marks) {
        strokeMarkShape(ctx, mark, viewScale, colors.outline, OUTLINE_LINE_WIDTH_PX);
    }
    for (const mark of marks) {
        strokeMarkShape(ctx, mark, viewScale, colors.mark, MARK_LINE_WIDTH_PX);
    }
    ctx.restore();
}

/**
 * 1つの印の形（円・矢印の線・先の返し）を、指定の色・太さで線だけ描く。
 * @param {CanvasRenderingContext2D} ctx - 描画先
 * @param {{x: number, y: number, angle: number}} mark - 印
 * @param {number} viewScale - ビューの倍率
 * @param {string} color - 線の色
 * @param {number} widthPx - 線の太さ（画面上のpx）
 * @returns {void}
 */
function strokeMarkShape(ctx, mark, viewScale, color, widthPx) {
    const direction = toCharacterAnchorDirection(mark.angle);
    const length = ARROW_LENGTH_PX / viewScale;
    const head = ARROW_HEAD_LENGTH_PX / viewScale;
    const tipX = mark.x + direction.x * length;
    const tipY = mark.y + direction.y * length;
    const back = Math.atan2(-direction.y, -direction.x);
    ctx.strokeStyle = color;
    ctx.lineWidth = widthPx / viewScale;
    ctx.beginPath();
    ctx.arc(mark.x, mark.y, MARK_RADIUS_PX / viewScale, 0, Math.PI * 2);
    ctx.moveTo(mark.x, mark.y);
    ctx.lineTo(tipX, tipY);
    ctx.moveTo(tipX + Math.cos(back + ARROW_HEAD_SPREAD_RAD) * head, tipY + Math.sin(back + ARROW_HEAD_SPREAD_RAD) * head);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(tipX + Math.cos(back - ARROW_HEAD_SPREAD_RAD) * head, tipY + Math.sin(back - ARROW_HEAD_SPREAD_RAD) * head);
    ctx.stroke();
}
