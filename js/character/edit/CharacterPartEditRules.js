/**
 * 責務: キャラクターのパーツの並び・値の変更（動かす・変形の値の当て方・複製・削除・重なり順・表示・名前）の結果を、状態を持たない関数として求める。
 * import は `ShapeOrderRules` だけ。引数を書き換えず、変わらないときは `null` を返す。DOM・`core/`・`io/` を知らない。
 */
import { reorderSelected, canReorderSelected } from '../../common/edit/ShapeOrderRules.js';

/**
 * @typedef {import('../io/CharacterSerializer.js').CharacterPart} CharacterPart
 */

/**
 * 動かす対象（選んでいて表示しているパーツ）の識別子を並びの順で返す。
 * 画面で引く・矢印キーで動かすの両方がこれだけを使う（隠したパーツは動かない）。
 * @param {ReadonlyArray<CharacterPart>} parts パーツの並び
 * @param {ReadonlyArray<string>} selectedIds 選んでいる識別子
 * @returns {string[]} 動かすパーツの識別子（並びの順）
 */
export function listMovablePartIds(parts, selectedIds) {
    const selected = new Set(selectedIds);
    return parts.filter((part) => selected.has(part.id) && part.visible !== false).map((part) => part.id);
}

/**
 * `origins` にあるパーツを、始めの位置から `delta` だけずらした並びを求める（ほかの要素は同じ参照）。
 * @param {ReadonlyArray<CharacterPart>} parts パーツの並び
 * @param {ReadonlyMap<string, {x: number, y: number}>|Object<string, {x: number, y: number}>} origins 識別子 → 始めの位置
 * @param {{dx: number, dy: number}} delta 始めの位置からのずれ
 * @returns {CharacterPart[]} 新しい並び
 */
export function applyPartOffsets(parts, origins, delta) {
    const lookup = (id) => (origins instanceof Map ? origins.get(id) : (Object.hasOwn(origins, id) ? origins[id] : undefined));
    return parts.map((part) => {
        const origin = lookup(part.id);
        if (!origin) return part;
        return { ...part, x: origin.x + delta.dx, y: origin.y + delta.dy };
    });
}

/**
 * 変形の7つの値のキー（`io/CharacterSerializer` の `CharacterPart` の `x`・`y`・`rotation`・`scaleX`・`scaleY`・`flipX`・`flipY`）。
 * @type {ReadonlyArray<string>}
 */
const PART_TRANSFORM_KEYS = ['x', 'y', 'rotation', 'scaleX', 'scaleY', 'flipX', 'flipY'];

/**
 * `changes` の `id` のパーツへ、変形の7つの値を当てた並びを求める（ほかの要素は同じ参照。知らない `id` は無視）。
 * 値の範囲・そろえ方は呼び出し側（計算済みの値）の責任で、ここでは丸めない。
 * `changes` の形は `core/CharacterPartTransformRules` の `PartTransformChange`（`edit/` は `core/` を import しないため項目だけを書く）。
 * @param {ReadonlyArray<CharacterPart>} parts パーツの並び
 * @param {ReadonlyArray<{id: string, values: {x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}}>} changes 当てる値
 * @returns {CharacterPart[]|null} どのパーツも値が変わらないときは `null`
 */
export function applyPartTransformValues(parts, changes) {
    const byId = new Map(changes.map((change) => [change.id, change.values]));
    let changed = false;
    const result = parts.map((part) => {
        const values = byId.get(part.id);
        if (!values || PART_TRANSFORM_KEYS.every((key) => part[key] === values[key])) return part;
        changed = true;
        const next = { ...part };
        for (const key of PART_TRANSFORM_KEYS) {
            next[key] = values[key];
        }
        return next;
    });
    return changed ? result : null;
}

/**
 * `ids` のパーツの写しを、元のすぐ手前（並びで元の直後）へ入れた並びを求める。
 * 写しは `structuredClone` した値に新しい `id`（`issueId()`）と `x + offset.dx`・`y + offset.dy` を当てたもの。
 * 名前（`null` は `null` のまま）・表示・知らないキーは元の値のまま。
 * ずらし量は呼び出し側が渡す（`ClipboardController` の `PASTE_OFFSET_STEP`。ここでは定義しない）。
 * パーツを新しく作る所は `CharacterSerializer.createPart` で、複製はそれを通さず元の写しに id・位置を当てる。
 * @param {ReadonlyArray<CharacterPart>} parts パーツの並び
 * @param {ReadonlyArray<string>} ids 複製するパーツの識別子
 * @param {() => string} issueId 新しい識別子を発行する関数
 * @param {{dx: number, dy: number}} offset 写しの位置のずらし量
 * @returns {{parts: CharacterPart[], duplicateIds: string[]}|null} 複製するものが無ければ `null`
 */
export function insertPartDuplicates(parts, ids, issueId, offset) {
    const targets = new Set(ids);
    const result = [];
    const duplicateIds = [];
    for (const part of parts) {
        result.push(part);
        if (!targets.has(part.id)) continue;
        const copy = structuredClone(part);
        copy.id = issueId();
        copy.x = part.x + offset.dx;
        copy.y = part.y + offset.dy;
        result.push(copy);
        duplicateIds.push(copy.id);
    }
    if (duplicateIds.length === 0) return null;
    return { parts: result, duplicateIds };
}

/**
 * `ids` のパーツを除いた並びを求める。
 * @param {ReadonlyArray<CharacterPart>} parts パーツの並び
 * @param {ReadonlyArray<string>} ids 削除するパーツの識別子
 * @returns {CharacterPart[]|null} 除くものが無ければ `null`
 */
export function removeParts(parts, ids) {
    const targets = new Set(ids);
    const result = parts.filter((part) => !targets.has(part.id));
    return result.length === parts.length ? null : result;
}

/**
 * 選んでいるパーツの重なり順を変えた並びを求める（`ShapeOrderRules.reorderSelected` を呼ぶだけ）。
 * @param {ReadonlyArray<CharacterPart>} parts パーツの並び
 * @param {ReadonlyArray<string>} ids 対象のパーツの識別子
 * @param {string} operation `ShapeOrderOperation` の値
 * @returns {CharacterPart[]|null} 変わらないときは `null`
 */
export function reorderParts(parts, ids, operation) {
    if (!canReorderParts(parts, ids, operation)) return null;
    const targets = new Set(ids);
    return reorderSelected(parts, (part) => targets.has(part.id), operation);
}

/**
 * 重なり順の操作で並びが変わるかを返す（`ShapeOrderRules.canReorderSelected` を呼ぶだけ）。
 * @param {ReadonlyArray<CharacterPart>} parts パーツの並び
 * @param {ReadonlyArray<string>} ids 対象のパーツの識別子
 * @param {string} operation `ShapeOrderOperation` の値
 * @returns {boolean} 変わるなら `true`
 */
export function canReorderParts(parts, ids, operation) {
    const targets = new Set(ids);
    return canReorderSelected(parts, (part) => targets.has(part.id), operation);
}

/**
 * 一覧の行のドラッグで決まった並び `orderedIds` を、パーツの並びへ適用する。
 * 今のパーツと同じ識別子の組の並べ替えだけ受ける（組が違う・今と同じ並びは `null`）。
 * @param {ReadonlyArray<CharacterPart>} parts パーツの並び
 * @param {ReadonlyArray<string>} orderedIds 新しい並びの識別子
 * @returns {CharacterPart[]|null}
 */
export function applyPartOrder(parts, orderedIds) {
    if (orderedIds.length !== parts.length) return null;
    const byId = new Map(parts.map((part) => [part.id, part]));
    if (byId.size !== parts.length) return null;
    const seen = new Set();
    const result = [];
    for (const id of orderedIds) {
        if (seen.has(id) || !byId.has(id)) return null;
        seen.add(id);
        result.push(byId.get(id));
    }
    return result.every((part, i) => part === parts[i]) ? null : result;
}

/**
 * パーツの表示・非表示を切り替えた並びを求める。
 * @param {ReadonlyArray<CharacterPart>} parts パーツの並び
 * @param {string} id 対象のパーツの識別子
 * @returns {CharacterPart[]|null} 該当するパーツが無ければ `null`
 */
export function togglePartVisible(parts, id) {
    if (!parts.some((part) => part.id === id)) return null;
    return parts.map((part) => (part.id === id ? { ...part, visible: part.visible === false } : part));
}

/**
 * パーツの名前を変えた並びを求める。`name` は整えた後の文字列。
 * 空文字列は `null`（元のキャンバスの名前で出る形）へ戻す。同じ名前のパーツがあってもよい。
 * 変わらないとき（今の名前と同じ・名前が `null` で `name` が今の `canvasName` と同じ・該当なし）は `null`。
 * 名前が `null` のまま欄を開いて確定しても、元のキャンバスの名前に付いていく形のままにするため。
 * @param {ReadonlyArray<CharacterPart>} parts パーツの並び
 * @param {string} id 対象のパーツの識別子
 * @param {string} name 整えた後の名前
 * @returns {CharacterPart[]|null}
 */
export function renamePart(parts, id, name) {
    const target = parts.find((part) => part.id === id);
    if (!target) return null;
    const next = name === '' ? null : name;
    if (next === target.name) return null;
    if (target.name === null && next === target.canvasName) return null;
    return parts.map((part) => (part === target ? { ...part, name: next } : part));
}

/**
 * 矢印キーの動かしをまとめる鍵を作る。対象（パーツの識別子の並び）を必ず含める。
 * 含めないと、対象の違う関係の無い操作まで1件の履歴に畳まれてしまう。
 * `NudgeTargetRules.buildNudgeGroupKey` は対象が図形・頂点と操作モードで決まり、
 * かつ `edit/` から `core/` を import できないため使い回さず、同じ考え方でここに置く。
 * @param {ReadonlyArray<string>} partIds 動かすパーツの識別子
 * @returns {string} まとめの鍵
 */
export function buildPartNudgeGroupKey(partIds) {
    return JSON.stringify({ type: 'parts', partIds });
}
