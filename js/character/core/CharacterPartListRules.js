/**
 * 責務：キャラクターエディタの「パーツ」の一覧の規則（表示の名前・パーツとアンカーの行の並びと見た目・選ばれている行（パーツとアンカー）・行のドラッグの落とし先の直しと新しい並び・行を押すときのモード）。
 * 状態を持たず、DOMにも`VectorModel`にも触れない。引数を書き換えない。importは`ItemPlaceRules`・`CanvasArtRules`・`ItemRowRules`・`InputModes`・`CharacterAnchorRules`だけ。
 */
import { PLACE_KIND } from '../../common/core/ItemPlaceRules.js';
import { findCharacterAnchorParentPart } from './CharacterAnchorRules.js';
import { CANVAS_ART_STATUS } from './CanvasArtRules.js';
import { resolveRowIndent } from '../../common/core/ItemRowRules.js';
import { OperationMode, CharacterOperationMode } from '../../common/core/InputModes.js';

/** パーツの行の`kind`の値（`ItemTreeRules`の`ITEM_KIND`のフォルダ（`'group'`）ではない値。`ListDragRules`は`'group'`だけをフォルダとして扱う）。 */
const PART_ROW_KIND = 'part';

/** アンカーの行の`kind`の値（フォルダではない。パーツの行とは別の種類で、`data-character-anchor-id`を持つ）。 */
const CHARACTER_ANCHOR_ROW_KIND = 'characterAnchor';

/**
 * 一覧の1行（`ListDragRules`・`ItemListRowDrag`が読む項目だけ）。
 * @typedef {Object} PartRow
 * @property {string} id - パーツまたはアンカーの識別子
 * @property {'part'|'characterAnchor'} kind - 行の種類（どちらもフォルダでない）
 * @property {number} depth - 字下げの深さ（パーツと原点のアンカーは0、親がパーツのアンカーは1）
 * @property {string[]} ancestorIds - 親がパーツのアンカーの行は[親の識別子]、そのほかは空（親のパーツを引くとその下のアンカーの行も薄く出る）
 * @property {boolean} collapsed - 折りたたまれているか（常に`false`）
 * @property {boolean} isEmpty - フォルダが空か（常に`false`）
 */

/**
 * 一覧の行の見た目。パーツの行は`kind: 'part'`・`indent: 0`、アンカーの行は`kind: 'characterAnchor'`（`selected`だけを持ち、`visible`・`missing`は持たない）。
 * @typedef {Object} PartRowView
 * @property {string} id - パーツまたはアンカーの識別子
 * @property {'part'|'characterAnchor'} kind - 行の種類
 * @property {string} name - 行に出す名前（パーツは`resolvePartDisplayName`、アンカーは`name`）
 * @property {number} indent - 字下げ（px。`ItemRowRules.resolveRowIndent`）
 * @property {boolean} [selected] - 選ばれているか（パーツの行はパーツの選択、アンカーの行はアンカーの選択）
 * @property {boolean} [visible] - 表示しているか（パーツの行だけ）
 * @property {boolean} [missing] - 元のキャンバスが見つからないか（パーツの行だけ。絵の控えが`missing`）
 */

/**
 * 一覧に出すパーツの名前を返す。名前を付けていない（`name`が`null`）パーツは元のキャンバスの名前の控え（`canvasName`）で出す。
 * 元のキャンバスの名前を変えると`canvasName`が合わせられ、名前の無いパーツの表示も変わる。
 * @param {{name: ?string, canvasName: string}} part - パーツ
 * @returns {string} 表示の名前
 */
export function resolvePartDisplayName(part) {
    return part.name === null || part.name === undefined ? part.canvasName : part.name;
}

/**
 * 一覧の行の並びを1か所で作る（行・見た目・行の識別子がこの並びを使う）。
 * 一番上に原点が親のアンカー（`parentId`が`null`、または親が今のパーツに無いもの。アンカーの並びの順）、続いてパーツ（手前＝並びの後ろが上）と、その直下にそのパーツが親のアンカー（アンカーの並びの順）。
 * @param {Array<{id: string}>} parts - パーツの並び（書き換えない）
 * @param {Array<{id: string, parentId: ?string}>} anchors - アンカーの並び（書き換えない。形の持ち主は`io/CharacterSerializer`の`CharacterAnchor`。表の都合で型参照せず、読む項目だけを書く）
 * @returns {Array<{part: ?Object, anchor: ?Object, depth: number}>} 並びの要素（パーツの行は`part`、アンカーの行は`anchor`を持つ）
 */
function listPartRowEntries(parts, anchors) {
    const entries = [];
    for (const anchor of anchors) {
        if (findCharacterAnchorParentPart(parts, anchor.parentId) === null) {
            entries.push({ part: null, anchor, depth: 0 });
        }
    }
    for (let index = parts.length - 1; index >= 0; index -= 1) {
        const part = parts[index];
        entries.push({ part, anchor: null, depth: 0 });
        for (const anchor of anchors) {
            if (anchor.parentId === part.id) {
                entries.push({ part: null, anchor, depth: 1 });
            }
        }
    }
    return entries;
}

/**
 * パーツとアンカーの並びから、一覧の行を作る。並びは`listPartRowEntries`のとおり（原点のアンカーが一番上、パーツは手前が上でその直下にそのパーツのアンカー）。
 * 親が見つからない（今のパーツに無い）アンカーの行も、原点のアンカーとして一番上に出す。
 * `ListDragRules`・`ItemListRowDrag`が読む項目だけを、`ItemRowRules`の`ItemRow`と同じ名前で持つ（フォルダの行は無い）。
 * `kind`がフォルダでないので、行のドラッグの場所は「その行の上・下」と「一番下」だけになる。
 * @param {Object} params - 材料
 * @param {Array<{id: string}>} params.parts - パーツの並び（書き換えない）
 * @param {Array<{id: string, parentId: ?string}>} [params.anchors] - アンカーの並び（書き換えない。省くと空）
 * @returns {PartRow[]} 行（上の行から）
 */
export function buildPartRows({ parts, anchors = [] }) {
    return listPartRowEntries(parts, anchors).map((entry) => {
        if (entry.part !== null) {
            return { id: entry.part.id, kind: PART_ROW_KIND, depth: 0, ancestorIds: [], collapsed: false, isEmpty: false };
        }
        return {
            id: entry.anchor.id,
            kind: CHARACTER_ANCHOR_ROW_KIND,
            depth: entry.depth,
            ancestorIds: entry.depth === 1 ? [entry.anchor.parentId] : [],
            collapsed: false,
            isEmpty: false
        };
    });
}

/**
 * 行の見た目を求める（`buildPartRows`と同じ並び）。親が見つからないアンカーは原点のアンカーとして一番上に出す。
 * @param {Object} params - 材料
 * @param {Array<{id: string, name: ?string, canvasName: string, canvasId: string, visible: boolean}>} params.parts - パーツの並び（書き換えない）
 * @param {Array<{id: string, name: string, parentId: ?string}>} [params.anchors] - アンカーの並び（書き換えない。省くと空）
 * @param {(id: string) => boolean} params.isSelected - パーツが選ばれているか
 * @param {(id: string) => boolean} [params.isCharacterAnchorSelected] - アンカーが選ばれているか（省くと常に偽。アンカーの行の`selected`になる）
 * @param {(canvasId: string) => ?{status: string}} params.resolveArt - 元のキャンバスの絵の控えを返す関数（`status`だけを読む）
 * @returns {PartRowView[]} 行の見た目（上の行から）
 */
export function resolvePartRowViews({ parts, anchors = [], isSelected, isCharacterAnchorSelected = () => false, resolveArt }) {
    return listPartRowEntries(parts, anchors).map((entry) => {
        if (entry.part === null) {
            return {
                id: entry.anchor.id,
                kind: CHARACTER_ANCHOR_ROW_KIND,
                name: entry.anchor.name,
                indent: resolveRowIndent(entry.depth),
                selected: isCharacterAnchorSelected(entry.anchor.id)
            };
        }
        const part = entry.part;
        const art = resolveArt(part.canvasId);
        return {
            id: part.id,
            kind: PART_ROW_KIND,
            name: resolvePartDisplayName(part),
            indent: 0,
            selected: isSelected(part.id),
            visible: part.visible !== false,
            missing: art !== null && art !== undefined && art.status === CANVAS_ART_STATUS.MISSING
        };
    });
}

/**
 * パーツの行の識別子だけを、行の順（手前が上）で返す。アンカーの行は飛ばす。
 * 一覧の`Shift`・`Ctrl`の選び方（`resolveListClickSelection`の`rowIds`）と、選んでいる行の並びに使う。
 * @param {Array<{id: string}>} parts - パーツの並び（書き換えない）
 * @returns {string[]} パーツの識別子（上の行から）
 */
export function listPartRowIds(parts) {
    const ids = [];
    for (let index = parts.length - 1; index >= 0; index -= 1) {
        ids.push(parts[index].id);
    }
    return ids;
}

/**
 * 一覧の行を押したときの規則（`resolveRowPressAction`・`shouldSelectPressedRow`）へ渡す操作モードを求める。
 * アンカーのツールの間も一覧の行で選べるよう、アンカーのツールは選択（`OperationMode.SELECT`）として渡す。ほかは同じ値。
 * @param {string} mode - 操作モード（`OperationMode`か`CharacterOperationMode`の値）
 * @returns {string} 規則へ渡す操作モード
 */
export function toPartListRowMode(mode) {
    return mode === CharacterOperationMode.CHARACTER_ANCHOR ? OperationMode.SELECT : mode;
}

/**
 * 行の見た目から、選ばれている行の識別子と添字を求める。`ListScrollRules`の`hasSelectionChanged`・`resolveSelectionScrollTop`へ渡す値。
 * @param {PartRowView[]} views - `resolvePartRowViews`の結果（書き換えない）
 * @returns {{selectedIds: string[], indexes: number[]}} 選ばれている行の識別子（行の順）と添字
 */
export function resolvePartRowHighlight(views) {
    const selectedIds = [];
    const indexes = [];
    views.forEach((view, index) => {
        if (view.selected) {
            selectedIds.push(view.id);
            indexes.push(index);
        }
    });
    return { selectedIds, indexes };
}

/**
 * 行のドラッグの落とす場所を、まとまり（パーツの行とその直下のアンカーの行）の境目へ直す（線の出る所を落とす所と合わせるため）。
 * `ItemListRowDrag`が`resolveDropPlace`の直後に通す（`resolveDropPlace`が返した`null`は、そのまま`null`を返す＝並びも線も出ない）。
 * 親が見つからない（今のパーツに無い）アンカーの行は、原点のアンカーの行として扱う（`buildPartRows`が原点のアンカーとして出した行）。
 * - 場所の行のまとまりのパーツが動かすものの中なら（そのパーツの行の上・下と、そのパーツのアンカーの行の上・下）、直さずそのまま返す（`resolvePartDropOrder`が`null`を返すので線が出ず、並びも変わらない）。
 * - パーツの行の`above`はそのまま。アンカーの行を持たないパーツの行の`below`もそのまま。
 * - 動かすもの以外のまとまりのとき、アンカーの行を持つパーツの行の`below`と、親がパーツのアンカーの行（上・下とも）は、そのまとまりの後ろの境目にする。
 *   表し方は、まとまりの後の行のうち動かすもの以外で一番上のパーツの行の`above`、無ければ`{kind: 'bottom', id: null}`。
 *   まとまりの最後の行（1段下げたアンカーの行）の`below`で表すと、`ListDragRules.resolvePlaceMark`が行の`depth`で線を字下げし、まとまりの境目が1段下げた線になるため、字下げ0の線になるこの表し方にした。
 *   並びは、まとまりの最後の行の`below`と同じになる。間に動かすものの行があるときは線がその行の下に出るが、そこへ落としても並びは変わらない。
 * - 原点のアンカーの行（上・下とも）は、動かすもの以外で一番上のパーツの行の`above`（無ければ`null`＝全部のパーツを動かしているときは線が出ず、並びは変わらない）。
 * - `bottom`・`above`／`below`でない場所・行に無い場所はそのまま返す。
 * @param {Object} params - 材料
 * @param {PartRow[]} params.rows - 見えている行（`buildPartRows`の結果。始まった時点の行）
 * @param {?{kind: string, id: ?string}} params.place - `ListDragRules.resolveDropPlace`の結果
 * @param {Iterable<string>} params.draggedIds - 動かすパーツの識別子
 * @returns {?{kind: string, id: ?string}} 直した場所。`place`が`null`、または原点のアンカーの行で動かすもの以外のパーツが無いときは`null`
 */
export function resolvePartDropPlace({ rows, place, draggedIds }) {
    if (place === null || place === undefined) {
        return null;
    }
    if (place.kind !== PLACE_KIND.ABOVE && place.kind !== PLACE_KIND.BELOW) {
        return place;
    }
    const at = rows.findIndex((row) => row.id === place.id);
    if (at < 0) {
        return place;
    }
    const dragged = new Set(draggedIds);
    const row = rows[at];
    /** 指す行の後で、動かすもの以外で一番上のパーツの行の`above`（無ければ`null`）。 */
    const findNextPlace = (from) => {
        for (let index = from; index < rows.length; index += 1) {
            if (rows[index].kind === PART_ROW_KIND && !dragged.has(rows[index].id)) {
                return { kind: PLACE_KIND.ABOVE, id: rows[index].id };
            }
        }
        return null;
    };
    if (row.kind === CHARACTER_ANCHOR_ROW_KIND && row.depth === 0) {
        return findNextPlace(0);
    }
    const partId = row.kind === CHARACTER_ANCHOR_ROW_KIND ? row.ancestorIds[0] : row.id;
    if (dragged.has(partId)) {
        return place;
    }
    if (row.kind === PART_ROW_KIND) {
        if (place.kind === PLACE_KIND.ABOVE) {
            return place;
        }
        const next = rows[at + 1];
        if (next === undefined || next.kind !== CHARACTER_ANCHOR_ROW_KIND || next.depth !== 1) {
            return place;
        }
    }
    let end = at + 1;
    while (end < rows.length && rows[end].kind === CHARACTER_ANCHOR_ROW_KIND && rows[end].depth === 1) {
        end += 1;
    }
    return findNextPlace(end) ?? { kind: PLACE_KIND.BOTTOM, id: null };
}

/**
 * 行のドラッグの落とし先から、新しいパーツの並び（識別子。後ろほど手前）を求める。
 * 動かすパーツは元の並びの順のまま、場所へまとめて入る。場所は`ListDragRules.resolveDropPlace`の結果（`resolvePartDropPlace`で直す前・直した後のどちらでも同じ結果になる）。
 * `above`＝その行のすぐ手前（並びでそのすぐ後ろ）、`below`＝その行のすぐ後ろ（並びでそのすぐ前）、`bottom`（`id`が`null`）＝一番後ろ（並びの先頭）。
 * 場所の行がアンカーなら、親がパーツのときはその親の`below`として求める（親が動かすものの中なら`null`）。原点のアンカー（`parentId`が`null`、または親が今のパーツに無い）のときは、一番手前（並びの最後）へ動かすとして求める。
 * ただし原点のアンカーの行で、動かすもの以外のパーツが1枚も無い（全部のパーツを動かしている）ときは`null`（`resolvePartDropPlace`が`null`にするのと合わせ、線と並びを食い違わせない）。
 * 場所の行が動かすものの中・並びに無い行・ほかの場所の種類・動かすものが1つも無いときは`null`。
 * 並びが変わらない場所でも`null`にはしない（同じ並びかどうかは受け取る側が決める）。
 * @param {Object} params - 材料
 * @param {Array<{id: string}>} params.parts - パーツの並び（書き換えない）
 * @param {Array<{id: string, parentId: ?string}>} [params.anchors] - アンカーの並び（書き換えない。省くと空）
 * @param {Iterable<string>} params.draggedIds - 動かすパーツの識別子
 * @param {?{kind: string, id: ?string}} params.place - 落とし先の場所
 * @returns {?string[]} 新しい識別子の並び。入れられなければ`null`
 */
export function resolvePartDropOrder({ parts, anchors = [], draggedIds, place }) {
    if (place === null || place === undefined) {
        return null;
    }
    const dragged = new Set(draggedIds);
    const moved = parts.map((part) => part.id).filter((id) => dragged.has(id));
    if (moved.length === 0) {
        return null;
    }
    const rest = parts.map((part) => part.id).filter((id) => !dragged.has(id));
    if (place.kind === PLACE_KIND.BOTTOM) {
        return place.id === null ? [...moved, ...rest] : null;
    }
    if (place.kind !== PLACE_KIND.ABOVE && place.kind !== PLACE_KIND.BELOW) {
        return null;
    }
    let target = place;
    const anchor = anchors.find((candidate) => candidate.id === place.id);
    if (anchor !== undefined) {
        if (findCharacterAnchorParentPart(parts, anchor.parentId) !== null) {
            target = { kind: PLACE_KIND.BELOW, id: anchor.parentId };
        } else {
            return rest.length === 0 ? null : [...rest, ...moved];
        }
    }
    const at = rest.indexOf(target.id);
    if (at < 0) {
        return null;
    }
    const insertAt = target.kind === PLACE_KIND.ABOVE ? at + 1 : at;
    return [...rest.slice(0, insertAt), ...moved, ...rest.slice(insertAt)];
}
