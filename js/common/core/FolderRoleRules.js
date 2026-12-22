/**
 * 責務：フォルダの役割（ふつう・複合パス・切り抜きのどれか1つ）の読み書きの規則。役割のキー`compound`・`clip`を意味として読み書きするのはここだけ（作業データの読み書きの`DocumentSerializer`を除く）。
 * 状態を持たずDOMに触れない。importは ItemTreeRules のみ。
 */
import { ITEM_KIND } from './ItemTreeRules.js';

/*
 * フォルダの役割の決まり。
 * ・役割は「ふつう・複合パス・切り抜き」のどれか1つで、フォルダの行のキー`compound: true`・`clip: true`で表す（ふつうはキーなし。同時には持たない）。
 * ・1つのキー（例：`role`）にまとめない理由：版7の作業データ（すでに`compound: true`で保存された絵）をそのまま読めるようにするため。
 *   版を上げて移行する・版7の中で2通りの書き方を読み分けると、`compound`を読む作業データ・テスト・組み立ての書き換えが大きくなる。
 * ・キーを意味として読み書きするのはここだけ（`DocumentSerializer`の読み書きを除く）。不備の補いをする`ItemAttributeRules`は`normalizeFolderRoleKeys`を呼ぶ。
 * ・受理しない値（`true`でない値・両方`true`）はふつうのフォルダ（読み飛ばさない）。
 * ・役割の効き方は、複合パスは`CompoundPathRules`、切り抜きは`ClipGroupRules`が決める（ここは効き方を持たない）。
 */

/** @typedef {import('./ItemTreeRules.js').Item} Item */

/**
 * フォルダの役割の値。
 * @type {Readonly<{NORMAL: 'normal', COMPOUND: 'compound', CLIP: 'clip'}>}
 */
export const FOLDER_ROLE = Object.freeze({ NORMAL: 'normal', COMPOUND: 'compound', CLIP: 'clip' });

/**
 * フォルダの役割を読む。
 * フォルダで`compound === true`かつ`clip !== true`なら複合パス、`clip === true`かつ`compound !== true`なら切り抜き、
 * それ以外（図形・キーなし・`true`でない値・両方`true`）はふつう。
 * @param {Item} item - アイテム
 * @returns {'normal'|'compound'|'clip'} 役割
 */
export function readFolderRole(item) {
    if (item.kind !== ITEM_KIND.GROUP) {
        return FOLDER_ROLE.NORMAL;
    }
    const compound = item.compound === true;
    const clip = item.clip === true;
    if (compound && !clip) {
        return FOLDER_ROLE.COMPOUND;
    }
    if (clip && !compound) {
        return FOLDER_ROLE.CLIP;
    }
    return FOLDER_ROLE.NORMAL;
}

/**
 * フォルダの役割のキーを受理する形に書き換える（`readFolderRole`の結果のキーだけを`true`で残し、ほかのキーを消す。ふつうなら両方消す）。
 * 引数を書き換える。写した新しいアイテムに対して呼ぶ（`ItemAttributeRules.resolveItems`が呼ぶ）。
 * @param {Item} group - フォルダのアイテム（書き換える）
 * @returns {void}
 */
export function normalizeFolderRoleKeys(group) {
    const role = readFolderRole(group);
    if (role !== FOLDER_ROLE.COMPOUND) {
        delete group.compound;
    }
    if (role !== FOLDER_ROLE.CLIP) {
        delete group.clip;
    }
}

/**
 * idのフォルダの役割を変えた新しい入れ子を返す（そのキーだけを`true`、ほかの役割のキーは消す。ふつうなら両方消す）。
 * 変わらない（無いid・フォルダでない・同じ役割・受理しない`role`）なら引数と同じ参照を返す。
 * 通り道と変わるフォルダだけ新しいオブジェクトにし、図形インスタンスは共有する。引数は書き換えない。
 * 2つの役割が同時に立たない決まりはここだけが持つ。
 * @param {Item[]} items - アイテムの入れ子
 * @param {string} id - 変えるフォルダのid
 * @param {'normal'|'compound'|'clip'} role - 新しい役割
 * @returns {Item[]} 新しい入れ子。変わらないときは`items`そのもの
 */
export function setFolderRole(items, id, role) {
    if (!Object.values(FOLDER_ROLE).includes(role)) {
        return items;
    }
    const next = items.map((item) => {
        if (item.kind !== ITEM_KIND.GROUP) {
            return item;
        }
        if (item.id === id) {
            if (readFolderRole(item) === role) {
                return item;
            }
            const changed = { ...item };
            delete changed.compound;
            delete changed.clip;
            if (role === FOLDER_ROLE.COMPOUND) {
                changed.compound = true;
            } else if (role === FOLDER_ROLE.CLIP) {
                changed.clip = true;
            }
            return changed;
        }
        const children = setFolderRole(item.children, id, role);
        return children === item.children ? item : { ...item, children };
    });
    return next.every((item, index) => item === items[index]) ? items : next;
}

/**
 * ボタン（役割`role`）を押したときの変更を求める。今がその役割ならふつうへ、ちがえばその役割へ。
 * 複合パスのフォルダで切り抜きを押すと切り抜き、切り抜きのフォルダで複合パスを押すと複合パス（入れ替え）になる。
 * @param {Item[]} items - アイテムの入れ子
 * @param {string} id - フォルダのid
 * @param {'compound'|'clip'} role - 押されたボタンの役割
 * @returns {{id: string, role: 'normal'|'compound'|'clip'}|null} 変更。無い・フォルダでないなら null
 */
export function resolveFolderRoleToggle(items, id, role) {
    const walk = (list) => {
        for (const item of list) {
            if (item.kind !== ITEM_KIND.GROUP) {
                continue;
            }
            if (item.id === id) {
                return { id, role: readFolderRole(item) === role ? FOLDER_ROLE.NORMAL : role };
            }
            const found = walk(item.children);
            if (found !== null) {
                return found;
            }
        }
        return null;
    };
    return walk(items);
}
