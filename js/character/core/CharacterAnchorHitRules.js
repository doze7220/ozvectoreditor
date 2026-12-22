/**
 * 責務: キャラクターエディタのアンカーの当たり（印・矢印の先・親のリンクの端）の画面の上の大きさと矢印の先の位置を、状態を持たない関数として求める。
 * 入力の側（当たり）と描く側（矢印の先）が同じ大きさ・同じ先を使うための持ち主。
 */
import { toCharacterAnchorDirection } from './CharacterAnchorRules.js';

/*
 * 置き場所の理由。
 * 当たりをレンダラーに持たせず（レンダラーの定数を規則が import する向きを作らない）、入力と描く側がこのファイルの同じ口を使う。
 * 当たりの大きさは画面の上のpx（表示倍率によらない）。距離はキャラクターの座標の距離 × `viewScale` で比べる。
 * アンカーの形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`（表の都合でこのファイルは型参照しない）。
 */

/**
 * 矢印の線の長さ（画面上のpx。中心の点から先まで）。描く側もこの値を使う。
 * @type {number}
 */
export const CHARACTER_ANCHOR_ARROW_LENGTH_PX = 28;

/**
 * 印の当たりの半径（画面上のpx。中心からの距離）。
 * @type {number}
 */
export const CHARACTER_ANCHOR_MARK_HIT_PX = 8;

/**
 * 掴む所（矢印の先・親のリンクの端）の当たりの半径（画面上のpx）。
 * @type {number}
 */
export const CHARACTER_ANCHOR_HANDLE_HIT_PX = 8;

/**
 * 当たりの種類。
 * @type {Readonly<{ARROW: string, LINK: string, MARK: string}>}
 */
export const CHARACTER_ANCHOR_HIT_KIND = Object.freeze({
    ARROW: 'arrow',
    LINK: 'link',
    MARK: 'mark'
});

/**
 * 矢印の先の位置を求める。印の中心から、キャラ全体の角度の向きへ、画面の上で `CHARACTER_ANCHOR_ARROW_LENGTH_PX` の長さ。
 * 描く側と当たりの側が同じ先を使うので、描いた先と掴める先は食い違わない。
 * @param {{x: number, y: number, angle: number}} mark 印（キャラ全体の位置・角度。`CharacterAnchorRules.listCharacterAnchorMarks` の要素）
 * @param {number} viewScale 表示倍率（正の数）
 * @returns {{x: number, y: number}} 矢印の先（キャラクターの座標。新しいオブジェクト）
 */
export function resolveCharacterAnchorArrowTip(mark, viewScale) {
    const direction = toCharacterAnchorDirection(mark.angle);
    const length = CHARACTER_ANCHOR_ARROW_LENGTH_PX / viewScale;
    return { x: mark.x + direction.x * length, y: mark.y + direction.y * length };
}

/**
 * 2点が画面の上で `radiusPx` 以内か。
 * @param {{x: number, y: number}} a 点（キャラクターの座標）
 * @param {{x: number, y: number}} b 点（キャラクターの座標）
 * @param {number} viewScale 表示倍率（正の数）
 * @param {number} radiusPx 半径（画面上のpx）
 * @returns {boolean} 以内なら真
 */
function isWithinScreenDistance(a, b, viewScale, radiusPx) {
    return Math.hypot(a.x - b.x, a.y - b.y) * viewScale <= radiusPx;
}

/**
 * 押した点に当たるアンカーの印・掴む所を調べる。判定の順（最初に当たった物を返す）：
 * 1. 選んでいるアンカーの矢印の先（`arrow`）。
 * 2. 選んでいるアンカーの親のリンクの親の側の端（`link`。`showLinks` が偽なら調べない）。
 * 3. アンカーの印（`mark`。どのアンカーも。並びの後ろ＝後に置いた物から調べる）。
 * 掴む所（矢印の先・親のリンクの端）は選んでいるアンカーにだけある。選んでいないアンカーには印しか当たらない。
 * 大きさは画面の上のpx（印は `CHARACTER_ANCHOR_MARK_HIT_PX`、掴む所は `CHARACTER_ANCHOR_HANDLE_HIT_PX`。以内で当たり）で、表示倍率によらない。
 * 掴む所を印より先に調べるのは、選んでいるアンカーの矢印の先・親のリンクの端を別のアンカーの印と重なっても掴めるようにするため。
 * @param {Object} args
 * @param {Array<{id: string, x: number, y: number, angle: number, linkX: number, linkY: number}>} args.marks 印の並び（`CharacterAnchorRules.listCharacterAnchorMarks` の結果）
 * @param {string|null} args.selectedCharacterAnchorId 選んでいるアンカーの識別子
 * @param {boolean} args.showLinks 親のリンクを出しているか
 * @param {{x: number, y: number}} args.point 押した点（キャラクターの座標）
 * @param {number} args.viewScale 表示倍率（正の数）
 * @returns {{kind: string, characterAnchorId: string}|null} 当たり。当たらなければ `null`
 */
export function hitTestCharacterAnchors({ marks, selectedCharacterAnchorId, showLinks, point, viewScale }) {
    const selected = selectedCharacterAnchorId === null || selectedCharacterAnchorId === undefined
        ? null
        : marks.find((mark) => mark.id === selectedCharacterAnchorId) ?? null;
    if (selected) {
        const tip = resolveCharacterAnchorArrowTip(selected, viewScale);
        if (isWithinScreenDistance(point, tip, viewScale, CHARACTER_ANCHOR_HANDLE_HIT_PX)) {
            return { kind: CHARACTER_ANCHOR_HIT_KIND.ARROW, characterAnchorId: selected.id };
        }
        if (showLinks && isWithinScreenDistance(point, { x: selected.linkX, y: selected.linkY }, viewScale, CHARACTER_ANCHOR_HANDLE_HIT_PX)) {
            return { kind: CHARACTER_ANCHOR_HIT_KIND.LINK, characterAnchorId: selected.id };
        }
    }
    for (let index = marks.length - 1; index >= 0; index -= 1) {
        const mark = marks[index];
        if (isWithinScreenDistance(point, mark, viewScale, CHARACTER_ANCHOR_MARK_HIT_PX)) {
            return { kind: CHARACTER_ANCHOR_HIT_KIND.MARK, characterAnchorId: mark.id };
        }
    }
    return null;
}
