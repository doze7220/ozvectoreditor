/**
 * 責務: キャラクターのアンカーの手順が使う、並びへの足し方・値と名前の替え方・付け直し・除き方・矢印キーのまとめの鍵を、状態を持たない関数として求める。
 * 何も import せず、DOM・保存先・履歴を知らない。
 */

/*
 * 置き場所の理由。
 * 表に `js/character/edit/ -> js/character/core/` の向きが無いから、`edit/ → core/` は import できない。そのためアンカーの並びを足す規則は `core/` ではなくここ（`edit/`）に置く。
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

/**
 * 1つのアンカーの相対の値（`x`・`y`・`angle`）を替えた新しい並びを返す。ほかのキー（親・名前・知らないキー）と並びの順はそのまま。引数を書き換えない。
 * `-0` は 0 にする。そのアンカーが無い・どの値も変わらないときは `null`（記録しない）。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {Array<{id: string, x: number, y: number, angle: number}>} args.anchors - 今のアンカーの並び
 * @param {string} args.characterAnchorId - 値を替えるアンカーの識別子
 * @param {{x: number, y: number, angle: number}} args.values - 後の相対の値
 * @returns {Array<Object>|null} 新しい並び。無い・変わらないときは `null`
 */
export function replaceCharacterAnchorValues({ anchors, characterAnchorId, values }) {
    const index = anchors.findIndex((anchor) => anchor.id === characterAnchorId);
    if (index < 0) {
        return null;
    }
    const x = values.x + 0;
    const y = values.y + 0;
    const angle = values.angle + 0;
    const current = anchors[index];
    if (current.x === x && current.y === y && current.angle === angle) {
        return null;
    }
    return anchors.map((anchor, i) => (i === index ? { ...anchor, x, y, angle } : anchor));
}

/**
 * アンカーを新しい親へ付け直し、並びの最後へ移した新しい並びを返す（一覧では新しい親の一番下の行になる）。引数を書き換えない。
 * そのアンカーが無い、`placement.parentId` が `null` でも今のパーツの識別子でもない、今と同じ `parentId` のときは `null`。
 * この親の検査は付け直す値の受け付けで、「親が今のパーツに無いアンカーは原点の子として扱う」判定（`core/CharacterAnchorRules` の `findCharacterAnchorParentPart`）ではない。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`・`CharacterPart`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {Array<{id: string}>} args.parts - 今のパーツの並び
 * @param {Array<{id: string, parentId: string|null}>} args.anchors - 今のアンカーの並び
 * @param {string} args.characterAnchorId - 付け直すアンカーの識別子
 * @param {{parentId: string|null, x: number, y: number, angle: number}} args.placement - 新しい親と親からの相対の値
 * @returns {Array<Object>|null} 新しい並び。付け直せないときは `null`
 */
export function applyCharacterAnchorRelink({ parts, anchors, characterAnchorId, placement }) {
    const anchor = anchors.find((existing) => existing.id === characterAnchorId);
    if (anchor === undefined) {
        return null;
    }
    if (placement.parentId !== null && !parts.some((part) => part.id === placement.parentId)) {
        return null;
    }
    if (anchor.parentId === placement.parentId) {
        return null;
    }
    const moved = { ...anchor, parentId: placement.parentId, x: placement.x + 0, y: placement.y + 0, angle: placement.angle + 0 };
    return [...anchors.filter((existing) => existing.id !== characterAnchorId), moved];
}

/**
 * アンカーの名前を替えた新しい並びを返す。引数を書き換えない。名前の受け付けの検査は呼ぶ側（`core/CharacterAnchorNameRules` の `resolveCharacterAnchorRename`）が済ませている前提。
 * そのアンカーが無い・同じ名前のときは `null`。
 * @param {Object} args
 * @param {Array<{id: string, name: string}>} args.anchors - 今のアンカーの並び
 * @param {string} args.characterAnchorId - 名前を替えるアンカーの識別子
 * @param {string} args.name - 新しい名前
 * @returns {Array<Object>|null} 新しい並び。無い・変わらないときは `null`
 */
export function applyCharacterAnchorRename({ anchors, characterAnchorId, name }) {
    const index = anchors.findIndex((anchor) => anchor.id === characterAnchorId);
    if (index < 0 || anchors[index].name === name) {
        return null;
    }
    return anchors.map((anchor, i) => (i === index ? { ...anchor, name } : anchor));
}

/**
 * アンカーを除いた新しい並びを返す。引数を書き換えない。
 * @param {Object} args
 * @param {Array<{id: string}>} args.anchors - 今のアンカーの並び
 * @param {string} args.characterAnchorId - 消すアンカーの識別子
 * @returns {Array<Object>|null} 新しい並び。そのアンカーが無いときは `null`
 */
export function removeCharacterAnchor({ anchors, characterAnchorId }) {
    if (!anchors.some((anchor) => anchor.id === characterAnchorId)) {
        return null;
    }
    return anchors.filter((anchor) => anchor.id !== characterAnchorId);
}

/**
 * アンカーの矢印キーのまとめの鍵を作る。同じアンカーを続けて動かすと1件にまとまる。
 * パーツの矢印キーの鍵（`{type: 'parts', …}`）とは `type` が違うので重ならない。
 * @param {string} characterAnchorId - 動かすアンカーの識別子
 * @returns {string}
 */
export function buildCharacterAnchorNudgeGroupKey(characterAnchorId) {
    return JSON.stringify({ type: 'characterAnchor', characterAnchorId });
}
