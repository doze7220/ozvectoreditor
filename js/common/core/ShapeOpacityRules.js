/**
 * 責務：図形・フォルダの不透明度の効く値（複合パスのフォルダの中は効かない）・欄の対象の選び方・値をアイテムへ当てる計算の規則。
 * 状態を持たずDOMに触れない。図形クラス・VectorModel・描き方・作業データ形式を知らない。名前の「Shape」は図形の一覧（「図形」パネル）の行の意味で、フォルダの行を含む。
 */
import { ITEM_KIND, listShapeItems } from './ItemTreeRules.js';
import { isCompoundGroup } from './CompoundPathRules.js';
import { collectItemStates } from './ItemStateRules.js';
import { itemIdOf } from './GroupTreeRules.js';
import { OPACITY_FULL, isItemOpacity } from './ItemAttributeRules.js';

/*
 * 不透明度の決まり（値の規則は`ItemAttributeRules`）。
 * ・不透明度はアイテムの属性（図形の行・フォルダの行とも同じキー`opacity`）で、図形クラスは知らない。名前・表示・ロックと同じく行に付く。
 * ・欄の対象は選んでいるまとまりごと（選んでいるフォルダはフォルダの値、フォルダの中に無い選ばれている図形は図形の値）。中の図形の値は変えない。
 *   複合パスのフォルダの中のフォルダ・図形の値は効かない（保つ）。複合パスのフォルダ自身は対象になる。
 * ・効く所は図形1つの描く単位（エディタのキャンバス・サムネイル・書き出し）。複合パスのフォルダの中の図形は効かない（値は行に保つ。出すとまた効く）。
 *   効く値の正本は`collectShapeOpacities`、欄の対象の正本は`selectOpacityTargets`で、描画・書き出し・欄はこれらだけを使う。
 * ・フォルダの効く値の正本は`listGroupOpacityLayers`（100%未満のフォルダの並び。前順。複合パスのフォルダ自身は入り、その中は入らない）。
 *   描く単位の入れ子は`CompoundPathRules.buildDrawUnits`がこれを受けて作る。
 * ・作り直し・変形は`VectorModel.replaceShape`などが行を保つので受け継ぐ。新しい行を作る分割だけは`PathSplitEditor`が写す。
 * ・新しく描く図形・スポイト・`D`は不透明度に触れない（新しい行は属性なし＝100%）。
 * ・データの持ち方は`DocumentSerializer`・`SpriteSerializer`、描き方は`OpacityLayerRenderer`が決める。
 */

/** @typedef {import('./ItemTreeRules.js').Item} Item */

/**
 * 欄の対象1件。
 * @typedef {Object} OpacityTarget
 * @property {string} id - アイテムのid（図形の行は図形のid、フォルダの行はフォルダのid）
 * @property {number} opacity - 今の不透明度（0〜100）
 * @property {Object|null} shape - 図形の行ならその図形、フォルダの行ならnull
 */

/**
 * アイテムの行の不透明度を読む。
 * @param {Object} item - アイテム（図形・フォルダの行）
 * @returns {number} `opacity`が受理できる値ならその値、それ以外は100
 */
export function readItemOpacity(item) {
    return isItemOpacity(item.opacity) ? item.opacity : OPACITY_FULL;
}

/**
 * 効く不透明度（100未満のものだけ）を図形ごとに集める。
 * 入れ子を深さ優先でたどり、複合パスのフォルダの中（その下すべて）は入れない。表示・ロックには依らない。
 * @param {Item[]} items - アイテムの入れ子
 * @returns {Map<Object, number>} 図形 → 不透明度（0〜99）
 */
export function collectShapeOpacities(items) {
    const result = new Map();
    const visit = (list) => {
        for (const item of list) {
            if (item.kind === ITEM_KIND.GROUP) {
                if (!isCompoundGroup(item)) {
                    visit(item.children);
                }
            } else {
                const opacity = readItemOpacity(item);
                if (opacity < OPACITY_FULL) {
                    result.set(item.shape, opacity);
                }
            }
        }
    };
    visit(items);
    return result;
}

/**
 * 不透明度が100%未満で効いているフォルダの並び（描く単位を入れ子にする材料）を前順（外のフォルダが先）で返す。
 * フォルダの効く値の正本はここで、描画（`CanvasManager`）・書き出し（`SpriteSerializer`）は`CompoundPathRules.buildDrawUnits`の第3引数にこれだけを渡す。
 * 入れ子を前順にたどり、隠れているフォルダ（`ItemStateRules`の`hidden`）はその下ごと飛ばす。
 * フォルダの`readItemOpacity`が100未満で、中の見えている図形が1つ以上なら1つ入れる（空のフォルダ・中がすべて隠れたフォルダは入らない）。
 * 複合パスのフォルダも同じ条件で自分を入れ、その中へは進まない（複合パス全体がまとめて薄くなる。中のフォルダ・図形の値は効かない。値は保つ）。
 * 表示のほかロックには依らない。引数は書き換えない。
 * @param {Item[]} items - アイテムの入れ子
 * @returns {import('./CompoundPathRules.js').GroupLayer[]} 効いているフォルダ（前順）
 */
export function listGroupOpacityLayers(items) {
    const states = collectItemStates(items);
    const result = [];
    const visit = (list) => {
        for (const item of list) {
            if (item.kind !== ITEM_KIND.GROUP || states.get(itemIdOf(item)).hidden) {
                continue;
            }
            const opacity = readItemOpacity(item);
            if (opacity < OPACITY_FULL) {
                const shapes = listShapeItems(item.children)
                    .filter((shapeItem) => !states.get(itemIdOf(shapeItem)).hidden)
                    .map((shapeItem) => shapeItem.shape);
                if (shapes.length > 0) {
                    result.push({ groupId: item.id, opacity, shapes });
                }
            }
            if (!isCompoundGroup(item)) {
                visit(item.children);
            }
        }
    };
    visit(items);
    return result;
}

/**
 * 不透明度の欄の対象を選ぶ。`unitIds`の順に、入れ子にあり、変えられ（`ItemStateRules`の`editable`。自分か外のフォルダの表示が切・ロックが入のものは除く）、
 * 祖先に複合パスのフォルダを持たないアイテム（図形・フォルダ）だけを返す。複合パスのフォルダ自身は対象になる。
 * 選んでいるまとまりはここで数え直さず引数で受ける（求めるのは`GroupSelectionRules.resolveSelectedUnitIds`）。
 * 選んでいるフォルダの中の図形はまとまりに入らないので対象にならない（中の値は変えない）。
 * @param {Item[]} items - アイテムの入れ子
 * @param {string[]} unitIds - 選んでいるまとまりのid（前順）
 * @returns {OpacityTarget[]} 対象（`unitIds`の順）
 */
export function selectOpacityTargets(items, unitIds) {
    const rows = new Map();
    const visit = (list, insideCompound) => {
        for (const item of list) {
            rows.set(itemIdOf(item), { item, insideCompound });
            if (item.kind === ITEM_KIND.GROUP) {
                visit(item.children, insideCompound || isCompoundGroup(item));
            }
        }
    };
    visit(items, false);
    const states = collectItemStates(items);
    const result = [];
    for (const id of unitIds) {
        const row = rows.get(id);
        if (row === undefined || row.insideCompound || !states.get(id).editable) {
            continue;
        }
        const isGroup = row.item.kind === ITEM_KIND.GROUP;
        result.push({ id, opacity: readItemOpacity(row.item), shape: isGroup ? null : row.item.shape });
    }
    return result;
}

/**
 * 不透明度を図形・フォルダのidの行へ当てた新しい入れ子を返す。`changes`の`id`は図形の行なら図形のid、フォルダの行ならフォルダのid。
 * 当てる行は写しにし、100ならキーを消し、0〜99なら置く。中の行も再帰で当て、中が変わったら`children`も新しい配列にする
 * （フォルダ自身と中の両方が変わるときも1つの写しにまとめる）。変わる行が1つも無ければ`items`と同じ参照を返す。
 * 受理しない値・無いidは無視する。複合パスのフォルダの中の行にも当たる。引数は書き換えない。
 * @param {Item[]} items - アイテムの入れ子
 * @param {Array<{id: string, opacity: number}>} changes - アイテムのidと新しい不透明度（0〜100の整数）
 * @returns {Item[]} 新しい入れ子。変わらないときは`items`そのもの
 */
export function applyItemOpacities(items, changes) {
    const wanted = new Map();
    for (const change of changes) {
        if (isItemOpacity(change.opacity)) {
            wanted.set(change.id, change.opacity);
        }
    }
    if (wanted.size === 0) {
        return items;
    }
    const withOpacity = (item, opacity) => {
        const copied = { ...item };
        if (opacity === OPACITY_FULL) {
            delete copied.opacity;
        } else {
            copied.opacity = opacity;
        }
        return copied;
    };
    const apply = (list) => {
        let changed = false;
        const next = list.map((item) => {
            let current = item;
            if (item.kind === ITEM_KIND.GROUP) {
                const children = apply(item.children);
                if (children !== item.children) {
                    current = { ...item, children };
                }
            }
            const id = itemIdOf(item);
            if (wanted.has(id) && readItemOpacity(item) !== wanted.get(id)) {
                current = { ...withOpacity(current, wanted.get(id)) };
            }
            if (current !== item) {
                changed = true;
            }
            return current;
        });
        return changed ? next : list;
    };
    return apply(items);
}
