/**
 * 責務：図形の不透明度の効く値（複合パスのフォルダの中は効かない）・欄の対象の選び方・値をアイテムへ当てる計算の規則。
 * 状態を持たずDOMに触れない。図形クラス・VectorModel・描き方・作業データ形式を知らない。
 */
import { ITEM_KIND } from './ItemTreeRules.js';
import { isCompoundGroup } from './CompoundPathRules.js';
import { OPACITY_FULL, isItemOpacity } from './ItemAttributeRules.js';

/*
 * 不透明度の決まり（値の規則は`ItemAttributeRules`）。
 * ・不透明度はアイテムの属性（`ShapeItem.opacity`）で、図形クラスは知らない。名前・表示・ロックと同じく行に付く。
 * ・効く所は図形1つの描く単位（エディタのキャンバス・サムネイル・書き出し）。複合パスのフォルダの中の図形は効かない（値は行に保つ。出すとまた効く）。
 *   効く値の正本は`collectShapeOpacities`、欄の対象の正本は`selectOpacityTargets`で、描画・書き出し・欄はこれらだけを使う。
 * ・作り直し・変形は`VectorModel.replaceShape`などが行を保つので受け継ぐ。新しい行を作る分割だけは`PathSplitEditor`が写す。
 * ・新しく描く図形・スポイト・`D`は不透明度に触れない（新しい行は属性なし＝100%）。
 * ・データの持ち方は`DocumentSerializer`・`SpriteSerializer`、描き方は`OpacityLayerRenderer`が決める。
 */

/** @typedef {import('./ItemTreeRules.js').Item} Item */

/**
 * 図形の行の不透明度を読む。
 * @param {Object} item - アイテム（図形の行）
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
 * 不透明度の欄の対象を選ぶ。`shapes`の並びの順に、複合パスのフォルダの中でない図形だけを返す。`items`に無い図形は除く。
 * @param {Item[]} items - アイテムの入れ子
 * @param {Object[]} shapes - 選択中で変えられる図形
 * @returns {Array<{shape: Object, opacity: number}>} 対象の図形と今の不透明度（0〜100）
 */
export function selectOpacityTargets(items, shapes) {
    const rows = new Map();
    const visit = (list) => {
        for (const item of list) {
            if (item.kind === ITEM_KIND.GROUP) {
                if (!isCompoundGroup(item)) {
                    visit(item.children);
                }
            } else {
                rows.set(item.shape, item);
            }
        }
    };
    visit(items);
    const result = [];
    for (const shape of shapes) {
        const row = rows.get(shape);
        if (row !== undefined) {
            result.push({ shape, opacity: readItemOpacity(row) });
        }
    }
    return result;
}

/**
 * 不透明度を図形のidの行へ当てた新しい入れ子を返す。
 * 当てる行は写しにし、100ならキーを消し、0〜99なら置く。変わる行が1つも無ければ`items`と同じ参照を返す。
 * 受理しない値・無いidは無視する。複合パスのフォルダの中の行にも当たる。引数は書き換えない。
 * @param {Item[]} items - アイテムの入れ子
 * @param {Array<{id: string, opacity: number}>} changes - 図形のidと新しい不透明度（0〜100の整数）
 * @returns {Item[]} 新しい入れ子。変わらないときは`items`そのもの
 */
export function applyShapeOpacities(items, changes) {
    const wanted = new Map();
    for (const change of changes) {
        if (isItemOpacity(change.opacity)) {
            wanted.set(change.id, change.opacity);
        }
    }
    if (wanted.size === 0) {
        return items;
    }
    const apply = (list) => {
        let changed = false;
        const next = list.map((item) => {
            if (item.kind === ITEM_KIND.GROUP) {
                const children = apply(item.children);
                if (children === item.children) {
                    return item;
                }
                changed = true;
                return { ...item, children };
            }
            if (!wanted.has(item.shape.id)) {
                return item;
            }
            const opacity = wanted.get(item.shape.id);
            if (readItemOpacity(item) === opacity) {
                return item;
            }
            changed = true;
            const copied = { ...item };
            if (opacity === OPACITY_FULL) {
                delete copied.opacity;
            } else {
                copied.opacity = opacity;
            }
            return copied;
        });
        return changed ? next : list;
    };
    return apply(items);
}
