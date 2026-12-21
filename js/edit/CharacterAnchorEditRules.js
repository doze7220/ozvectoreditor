/**
 * 責務: キャラクターのアンカーを置く手順が使う、並びへの足し方を、状態を持たない関数として求める。
 * 何も import せず、DOM・保存先・履歴を知らない。
 */

/*
 * 置き場所の理由。
 * `edit/ → core/` は表の「出元だけ」に無いファイルでは import できないので、アンカーの並びを足す規則は `core/` ではなくここ（`edit/`）に置く。
 * 使うのは `CharacterAnchorEditor` だけ。アンカーの形（`id`・`name`・`parentId`・`x`・`y`・`angle`）の持ち主は `io/CharacterSerializer` の `CharacterAnchor`
 * （表の都合で型参照せず、読む項目だけを各関数に書く）。
 */

/**
 * アンカーを並びの最後へ足した新しい並びを返す。引数を書き換えない。
 * `anchor.id` がパーツ・アンカーの識別子と重なる、`anchor.parentId` が `null` でも今のパーツの識別子でもないときは足さない。
 * この検査は新しく置く値の受け付けで、「親が今のパーツに無いアンカーは原点の子として扱う」判定（`core/CharacterAnchorRules` の `findCharacterAnchorParentPart`）ではない。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`・`CharacterPart`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {Array<{id: string}>} args.parts - 今のパーツの並び
 * @param {Array<{id: string}>} args.anchors - 今のアンカーの並び
 * @param {{id: string, parentId: string|null}} args.anchor - 足すアンカー
 * @returns {Array<Object>|null} 足した後の新しい並び。足せないときは `null`
 */
export function appendCharacterAnchor({ parts, anchors, anchor }) {
    const partIds = new Set(parts.map((part) => part.id));
    if (partIds.has(anchor.id) || anchors.some((existing) => existing.id === anchor.id)) {
        return null;
    }
    if (anchor.parentId !== null && !partIds.has(anchor.parentId)) {
        return null;
    }
    return [...anchors, anchor];
}
