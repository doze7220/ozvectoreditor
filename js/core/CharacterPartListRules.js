/**
 * 責務：キャラクターエディタの「パーツ」の一覧の規則（表示の名前・行の並びと見た目・選ばれている行・行のドラッグの落とし先から求める新しい並び）。
 * 状態を持たず、DOMにも`VectorModel`にも触れない。引数を書き換えない。importは`ItemPlaceRules`（`PLACE_KIND`）・`CanvasArtRules`（`CANVAS_ART_STATUS`）だけ。
 */
import { PLACE_KIND } from './ItemPlaceRules.js';
import { CANVAS_ART_STATUS } from './CanvasArtRules.js';

/** パーツの行の`kind`の値（`ItemTreeRules`の`ITEM_KIND`のフォルダ（`'group'`）ではない値。`ListDragRules`は`'group'`だけをフォルダとして扱う）。 */
const PART_ROW_KIND = 'part';

/**
 * 一覧の1行（`ListDragRules`・`ItemListRowDrag`が読む項目だけ）。
 * @typedef {Object} PartRow
 * @property {string} id - パーツの識別子
 * @property {'part'} kind - 行の種類（フォルダでない）
 * @property {number} depth - 字下げの深さ（常に0）
 * @property {string[]} ancestorIds - 入っているフォルダのid（常に空）
 * @property {boolean} collapsed - 折りたたまれているか（常に`false`）
 * @property {boolean} isEmpty - フォルダが空か（常に`false`）
 */

/**
 * 一覧の行の見た目。
 * @typedef {Object} PartRowView
 * @property {string} id - パーツの識別子
 * @property {string} name - 行に出す名前（`resolvePartDisplayName`）
 * @property {boolean} selected - 選ばれているか
 * @property {boolean} visible - 表示しているか
 * @property {boolean} missing - 元のキャンバスが見つからないか（絵の控えが`missing`）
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
 * パーツの並び（後ろほど手前）から、一覧の行を作る。手前のものほど上＝並びの逆の順。
 * `ListDragRules`・`ItemListRowDrag`が読む項目だけを、`ItemRowRules`の`ItemRow`と同じ名前で持つ（フォルダの行は無い）。
 * `kind`がフォルダでないので、行のドラッグの場所は「その行の上・下」と「一番下」だけになる。
 * @param {Array<{id: string}>} parts - パーツの並び（書き換えない）
 * @returns {PartRow[]} 行（上の行から）
 */
export function buildPartRows(parts) {
    const rows = [];
    for (let index = parts.length - 1; index >= 0; index -= 1) {
        rows.push({
            id: parts[index].id,
            kind: PART_ROW_KIND,
            depth: 0,
            ancestorIds: [],
            collapsed: false,
            isEmpty: false
        });
    }
    return rows;
}

/**
 * 行の見た目を求める（手前が上の順）。
 * @param {Object} params - 材料
 * @param {Array<{id: string, name: ?string, canvasName: string, canvasId: string, visible: boolean}>} params.parts - パーツの並び（書き換えない）
 * @param {(id: string) => boolean} params.isSelected - パーツが選ばれているか
 * @param {(canvasId: string) => ?{status: string}} params.resolveArt - 元のキャンバスの絵の控えを返す関数（`status`だけを読む）
 * @returns {PartRowView[]} 行の見た目（上の行から）
 */
export function resolvePartRowViews({ parts, isSelected, resolveArt }) {
    const views = [];
    for (let index = parts.length - 1; index >= 0; index -= 1) {
        const part = parts[index];
        const art = resolveArt(part.canvasId);
        views.push({
            id: part.id,
            name: resolvePartDisplayName(part),
            selected: isSelected(part.id),
            visible: part.visible !== false,
            missing: art !== null && art !== undefined && art.status === CANVAS_ART_STATUS.MISSING
        });
    }
    return views;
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
 * 行のドラッグの落とし先から、新しいパーツの並び（識別子。後ろほど手前）を求める。
 * 動かすパーツは元の並びの順のまま、場所へまとめて入る。場所は`ListDragRules.resolveDropPlace`の結果をそのまま渡す。
 * `above`＝その行のすぐ手前（並びでそのすぐ後ろ）、`below`＝その行のすぐ後ろ（並びでそのすぐ前）、`bottom`（`id`が`null`）＝一番後ろ（並びの先頭）。
 * 場所の行が動かすものの中・並びに無い行・ほかの場所の種類・動かすものが1つも無いときは`null`。
 * 並びが変わらない場所でも`null`にはしない（同じ並びかどうかは受け取る側が決める）。
 * @param {Object} params - 材料
 * @param {Array<{id: string}>} params.parts - パーツの並び（書き換えない）
 * @param {Iterable<string>} params.draggedIds - 動かすパーツの識別子
 * @param {?{kind: string, id: ?string}} params.place - 落とし先の場所
 * @returns {?string[]} 新しい識別子の並び。入れられなければ`null`
 */
export function resolvePartDropOrder({ parts, draggedIds, place }) {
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
    const at = rest.indexOf(place.id);
    if (at < 0) {
        return null;
    }
    const insertAt = place.kind === PLACE_KIND.ABOVE ? at + 1 : at;
    return [...rest.slice(0, insertAt), ...moved, ...rest.slice(insertAt)];
}
