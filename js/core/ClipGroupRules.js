/**
 * 責務：切り抜きのフォルダの規則（効いている切り抜きの判定＝一番下が形を貸せるか・形を貸す範囲・隠れたときの扱い、形の内側の判定、下線を引く一番下の行）。
 * 図形は`isClosedOutline`・`fillColor`・`isInsideOutline`だけを読む。状態を持たずDOMに触れない。
 * importは ItemTreeRules・ItemStateRules・GroupTreeRules・FolderRoleRules・CompoundPathRules のみ。
 */
import { ITEM_KIND, listShapeItems } from './ItemTreeRules.js';
import { collectItemStates } from './ItemStateRules.js';
import { itemIdOf } from './GroupTreeRules.js';
import { FOLDER_ROLE, readFolderRole } from './FolderRoleRules.js';
import { isCompoundGroup, listCompoundPaths } from './CompoundPathRules.js';

/*
 * 切り抜きの決まり（正本はここ。描画・当たり・一覧・書き出しはこの答えを使い、ほかで数え直さない）。
 * ・一番下：切り抜きのフォルダの`children[0]`（直下のうち描画順で一番下）。中のフォルダの中までは下りない。
 * ・効いている切り抜き：役割が切り抜き／上のフォルダのどれも複合パスでない（複合パスの中では内側の役割は効かない）／直下が2つ以上／
 *   一番下が「形を貸せる種類」（閉じた図形＝`isClosedOutline()`が真は塗りの有無を問わず、塗りのある開いた線＝`fillColor`が文字列の弧・直線・開いたパス、複合パスのフォルダ）。
 *   塗りのない開いた線・ふつうのフォルダ・切り抜きのフォルダが一番下なら効かない（ふつうのフォルダと同じく中身をそのまま描く）。切り抜きのフォルダが一番下なら、その内側の切り抜きは内側で効く。
 *   開いた線の形は始点と終点を結んだ形（弧は弓形）。点が2つの直線は面積0なので、塗りがあっても形の内側が無く、上は何も見えない。
 * ・形を貸す範囲：一番下が図形ならその輪郭の内側、複合パスのフォルダなら中の見えている図形すべての輪郭の内側を`evenodd`で数えた所（穴のあいた形）。
 *   線の太さは含まない。複合パスの塗りの有無は問わない。描き方の`clip('evenodd')`と当たりの`isInsideOutline`の偶奇が同じ規則になるよう、図形1つでも`evenodd`にそろえる
 *   （図形1つの塗りは`nonzero`なので、自己交差した閉じたパス（五芒星など）だけは真ん中が形に入らない）。形は毎回今の図形から求める。
 * ・形が無いとき：一番下が隠れている、または一番下の複合パスの中の見えている図形が無い（空・すべて隠れた）ときは`baseShapes`が空。
 *   上のアイテムは描かず・当たらず・書き出さない。形を貸せないので一番下の行に下線も引かない。表示・ロックは効いている判定には入れない。
 * ・入れ子：不透明度のある切り抜きのフォルダ・切り抜きの中の切り抜き・切り抜きの中の不透明度のフォルダの描く単位の作り方は`CompoundPathRules.buildDrawUnits`。
 * ・当たり：`isShownThroughClips`が偽の点では、切り抜かれる図形に当たらない（`PointHitRules`が使う）。範囲選択・選択の外枠・`bounds`は図形全部の形のまま。
 * ・データの持ち方：役割のキーは`FolderRoleRules`・`DocumentSerializer`、書き出しの描画要素`clip`は`SpriteSerializer`、描き方は`DrawUnitRenderer`。
 */

/** @typedef {import('./ItemTreeRules.js').Item} Item */
/** @typedef {import('./CompoundPathRules.js').ClipLayer} ClipLayer */
/** @typedef {import('./ItemStateRules.js').ItemState} ItemState */

/**
 * 効いている切り抜きのフォルダ1つ（判定の中間結果）。
 * @typedef {Object} EffectiveClip
 * @property {Item} group - 切り抜きのフォルダ
 * @property {Item} base - 一番下のアイテム（`children[0]`）
 * @property {Item[]} uppers - 一番下より上のアイテム（描画順）
 */

/**
 * 一番下のアイテムが形を貸せる種類か（閉じた図形＝`isClosedOutline()`が真は塗りの有無を問わず、開いた線は塗りのある＝`fillColor`が文字列のときだけ、
 * または複合パスのフォルダ）を判定する。この判定はここだけに書く。
 * @param {Item} baseItem - 一番下のアイテム
 * @returns {boolean} 形を貸せる種類なら true
 */
function lendsShape(baseItem) {
    if (baseItem.kind === ITEM_KIND.GROUP) {
        return isCompoundGroup(baseItem);
    }
    return baseItem.shape.isClosedOutline() || typeof baseItem.shape.fillColor === 'string';
}

/**
 * 効いている切り抜きのフォルダを前順で返す（役割・外の複合パス・直下の数・一番下の種類の判定。表示・ロックは見ない）。
 * 複合パスのフォルダの中へは下りない（複合パスの中では内側の役割は効かない）。
 * @param {Item[]} items - アイテムの入れ子
 * @returns {EffectiveClip[]} 効いている切り抜き（外が先）
 */
function findEffectiveClips(items) {
    /** @type {EffectiveClip[]} */
    const result = [];
    const walk = (list) => {
        for (const item of list) {
            if (item.kind !== ITEM_KIND.GROUP || isCompoundGroup(item)) {
                continue;
            }
            if (readFolderRole(item) === FOLDER_ROLE.CLIP && item.children.length >= 2 && lendsShape(item.children[0])) {
                result.push({ group: item, base: item.children[0], uppers: item.children.slice(1) });
            }
            walk(item.children);
        }
    };
    walk(items);
    return result;
}

/**
 * 一番下の形を貸す図形を求める。`listClipLayers`の`baseShapes`と`collectClipBaseIds`の判定が使う（形を貸せるかを数え直さない）。
 * 一番下が隠れていれば空、図形ならその図形1つ、複合パスのフォルダならその複合パスの中の見えている図形すべて（無ければ空）。
 * @param {Item} base - 一番下のアイテム（`lendsShape`が真のもの）
 * @param {Map<string, ItemState>} states - `collectItemStates`の結果
 * @param {Map<string, Object>} compoundsByGroupId - 複合パスのフォルダのid → `listCompoundPaths`の要素
 * @returns {Object[]} 形を貸す図形（空なら形が無い）
 */
function resolveBaseShapes(base, states, compoundsByGroupId) {
    if (states.get(itemIdOf(base)).hidden) {
        return [];
    }
    if (base.kind === ITEM_KIND.GROUP) {
        return compoundsByGroupId.get(base.id)?.shapes ?? [];
    }
    return [base.shape];
}

/**
 * アイテムが切り抜きのフォルダか（役割が切り抜きか）を判定する。効くかどうかは問わない。役割の読み取りは`FolderRoleRules`に委ねる。
 * @param {Item} item - アイテム
 * @returns {boolean} 切り抜きのフォルダなら true
 */
export function isClipGroup(item) {
    return readFolderRole(item) === FOLDER_ROLE.CLIP;
}

/**
 * 切り抜きのフォルダ（入れ子の中・隠れたもの・効かないものも）のidを集める。
 * @param {Item[]} items - アイテムの入れ子
 * @returns {Set<string>} 切り抜きのフォルダのid
 */
export function collectClipGroupIds(items) {
    const ids = new Set();
    const walk = (list) => {
        for (const item of list) {
            if (item.kind !== ITEM_KIND.GROUP) {
                continue;
            }
            if (isClipGroup(item)) {
                ids.add(item.id);
            }
            walk(item.children);
        }
    };
    walk(items);
    return ids;
}

/**
 * 効いている切り抜きの材料を前順（外の切り抜きが先）で返す。引数は書き換えない。
 * 形があるもの（`baseShapes`が1つ以上）は、`shapes`から形の無い切り抜きで見えなくなる図形（形の無い層の`shapes`に入る図形）を除き、1つ以上残るときだけ入れる。
 * 形が無いもの（一番下が隠れた・一番下の複合パスの中が空かすべて隠れた）は`baseShapes: []`で、`shapes`が1つ以上のときだけ入れる（描く単位・当たりが「この`shapes`は見えない」と知るため）。
 * 切り抜きのフォルダ自身が隠れているとき、上のアイテムがすべて隠れているときは入らない。
 * @param {Item[]} items - アイテムの入れ子
 * @returns {ClipLayer[]} 効いている切り抜きの材料
 */
export function listClipLayers(items) {
    const states = collectItemStates(items);
    const compoundsByGroupId = new Map();
    for (const compound of listCompoundPaths(items)) {
        compoundsByGroupId.set(compound.groupId, compound);
    }
    /** @type {ClipLayer[]} */
    const layers = [];
    for (const { group, base, uppers } of findEffectiveClips(items)) {
        if (states.get(group.id).hidden) {
            continue;
        }
        const shapes = listShapeItems(uppers)
            .filter((shapeItem) => !states.get(shapeItem.shape.id).hidden)
            .map((shapeItem) => shapeItem.shape);
        if (shapes.length === 0) {
            continue;
        }
        layers.push({ groupId: group.id, baseShapes: resolveBaseShapes(base, states, compoundsByGroupId), shapes });
    }
    const invisible = new Set();
    for (const layer of layers) {
        if (layer.baseShapes.length === 0) {
            for (const shape of layer.shapes) {
                invisible.add(shape);
            }
        }
    }
    const result = [];
    for (const layer of layers) {
        if (layer.baseShapes.length === 0) {
            result.push(layer);
            continue;
        }
        const visible = layer.shapes.filter((shape) => !invisible.has(shape));
        if (visible.length > 0) {
            result.push({ groupId: layer.groupId, baseShapes: layer.baseShapes, shapes: visible });
        }
    }
    return result;
}

/**
 * 下線を引く一番下の行のidを集める。一覧の下線の判定の正本。
 * 効いている切り抜きのうち、形を貸す図形が1つ以上あるもの（形を貸せるとき）の一番下の行のid（図形のid、または複合パスのフォルダのid）。
 * 一番下が隠れている・一番下の複合パスの中の見えている図形が無い・切り抜きのフォルダ自身が隠れているときは入れない（隠した一番下は形が無いものとして下線を引かない）。
 * 上のアイテムの見え方には依らない。
 * @param {Item[]} items - アイテムの入れ子
 * @returns {Set<string>} 下線を引く行のid
 */
export function collectClipBaseIds(items) {
    const states = collectItemStates(items);
    const compoundsByGroupId = new Map();
    for (const compound of listCompoundPaths(items)) {
        compoundsByGroupId.set(compound.groupId, compound);
    }
    const ids = new Set();
    for (const { group, base } of findEffectiveClips(items)) {
        if (states.get(group.id).hidden) {
            continue;
        }
        if (resolveBaseShapes(base, states, compoundsByGroupId).length > 0) {
            ids.add(itemIdOf(base));
        }
    }
    return ids;
}

/**
 * 切り抜かれる図形（インスタンス）→それを切り抜く層の並び（`clipLayers`の順＝外→内）の`Map`を返す。引数は書き換えない。
 * @param {ClipLayer[]} clipLayers - `listClipLayers`の結果
 * @returns {Map<Object, ClipLayer[]>} 図形 → 層の並び
 */
export function mapClipLayersByShape(clipLayers) {
    const map = new Map();
    for (const layer of clipLayers) {
        for (const shape of layer.shapes) {
            const chain = map.get(shape);
            if (chain === undefined) {
                map.set(shape, [layer]);
            } else {
                chain.push(layer);
            }
        }
    }
    return map;
}

/**
 * 点が層の形の内側か（`baseShapes`の`isInsideOutline`が真の数が奇数か）を判定する。`baseShapes`が空（形が無い）なら偽。
 * 描き方の`clip('evenodd')`と同じ範囲。境界の上は`isInsideOutline`のとおり偽。
 * @param {ClipLayer} layer - 切り抜きの層
 * @param {number} x - X座標
 * @param {number} y - Y座標
 * @returns {boolean} 形の内側なら true
 */
export function isInsideClipShape(layer, x, y) {
    let count = 0;
    for (const shape of layer.baseShapes) {
        if (shape.isInsideOutline(x, y)) {
            count += 1;
        }
    }
    return count % 2 === 1;
}

/**
 * 点でその図形が見えているか（その図形を切り抜くすべての層で形の内側か）を判定する。切り抜かれていない図形は常に真。
 * 当たり判定（`PointHitRules`）が使い、描き方の`clip('evenodd')`と同じ範囲で判定する。
 * @param {Map<Object, ClipLayer[]>} layersByShape - `mapClipLayersByShape`の結果
 * @param {Object} shape - 図形
 * @param {number} x - X座標
 * @param {number} y - Y座標
 * @returns {boolean} 見えている点なら true
 */
export function isShownThroughClips(layersByShape, shape, x, y) {
    const chain = layersByShape.get(shape);
    if (chain === undefined) {
        return true;
    }
    return chain.every((layer) => isInsideClipShape(layer, x, y));
}
