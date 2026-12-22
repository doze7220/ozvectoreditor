/**
 * 責務：アイテムの名前・表示・ロック・不透明度・フォルダの折りたたみ・役割（複合パス・切り抜き）の値の規則（名前の整え方・自動の名前の番号・不備の補い・名前の変更）。
 * 状態を持たず、DOMにも触れない。VectorModel・作業データ形式・図形固有のプロパティ名を知らない。
 * 表示・ロックの値は、不備の補いと DocumentSerializer（書く・読む）のほかは ItemStateRules だけが読み、ここは値の意味・効かせ方を持たない。
 */
import { ITEM_KIND, toItems, listItems } from './ItemTreeRules.js';
import { normalizeFolderRoleKeys } from './FolderRoleRules.js';
import { ShapeFactory } from './ShapeFactory.js';

/*
 * 不透明度の値の決まり。
 * ・値は0〜100の整数（%）で、アイテムの属性`opacity`として図形の行とフォルダの行が同じキー・同じ値の範囲で持つ（図形クラスは知らない）。
 * ・100（`OPACITY_FULL`）はキーを持たない。受理しない値（範囲外・整数でない・数でない）は100%に補う（キーを消す。図形・フォルダとも）。
 * ・効く値（図形の効く値・フォルダの効く値の並び。複合パスのフォルダの中は効かない）と欄の対象は`ShapeOpacityRules`が決める。
 * ・フォルダの値は中身をまとめて薄く描く（入れ子では掛け合わせる。描く単位の入れ子は`CompoundPathRules.buildDrawUnits`）。
 * ・新しいフォルダ（まとめる・空のフォルダ）は属性なし＝100%。解除したフォルダの値は捨てる（中身へ写さない）。
 * ・データの持ち方は`DocumentSerializer`（作業データ）・`SpriteSerializer`（書き出し形式）、描き方は`OpacityLayerRenderer`が決める。
 */

/**
 * 不透明度の最大で既定の値（%）。この値の行は`opacity`のキーを持たない。
 * @type {number}
 */
export const OPACITY_FULL = 100;

/**
 * 値が不透明度として受理できるか（0〜100の整数か）を判定する。
 * @param {*} value - 判定する値
 * @returns {boolean} 0〜100の整数なら true
 */
export function isItemOpacity(value) {
    return Number.isInteger(value) && value >= 0 && value <= OPACITY_FULL;
}

/**
 * 名前の長さの上限（文字数。サロゲートペアは1文字と数える）。
 * @type {number}
 */
const MAX_NAME_LENGTH = 100;

/**
 * フォルダの自動の名前に使う呼び名。
 * @type {string}
 */
const GROUP_LABEL = 'フォルダ';

/**
 * 自動の名前の形 `<呼び名><半角空白><番号>` に一致する正規表現。
 * 第1グループ＝呼び名、第2グループ＝番号（先頭が0でない整数）。改行を含む名前には一致しない。
 * @type {RegExp}
 */
const AUTO_NAME_PATTERN = /^(.*[^\s]) ([1-9][0-9]*)$/;

/**
 * 名前を整える。文字列でなければ名前なし、文字列なら前後の空白を除き、先頭100文字に切り、切った後の前後の空白を除く。
 * 本規則は edit/CanvasLibrary のキャンバス名の正規化とは別のもので、共通化しない。
 * @param {*} value - 名前の候補
 * @returns {string} 整えた名前（名前なしは空文字列）
 */
export function normalizeItemName(value) {
    if (typeof value !== 'string') {
        return '';
    }
    return Array.from(value.trim()).slice(0, MAX_NAME_LENGTH).join('').trim();
}

/**
 * 整えた名前が自動の名前の形なら、呼び名ごとの最大番号の表へ反映する。
 * @param {Map<string, number>} maxByLabel - 呼び名 → 最大番号（書き換える）
 * @param {string} name - 整えた名前
 * @returns {void}
 */
function countName(maxByLabel, name) {
    const match = AUTO_NAME_PATTERN.exec(name);
    if (match === null) {
        return;
    }
    const number = Number(match[2]);
    if (!Number.isSafeInteger(number + 1)) {
        return;
    }
    const current = maxByLabel.get(match[1]);
    if (current === undefined || number > current) {
        maxByLabel.set(match[1], number);
    }
}

/**
 * アイテムの自動の名前の呼び名を返す。
 * 図形の呼び名は、図形データの `type` で決まる。ペンで点を2つだけ打って終えた線は `type` が path なので「パス n」になる（`type` が line の図形は読み込み専用）。
 * @param {Object} item - アイテム
 * @returns {string} 呼び名（フォルダは「フォルダ」、図形は種別の呼び名）
 */
function labelOf(item) {
    return item.kind === ITEM_KIND.GROUP ? GROUP_LABEL : ShapeFactory.getTypeLabel(item.shape.type);
}

/**
 * アイテムの並び（アイテムまたは素の図形インスタンス）から、名前・表示・ロックが決まった新しい入れ子を作る。
 * フォルダの collapsed は true のときだけ残し、役割のキー（compound・clip）は`normalizeFolderRoleKeys`で補う（true でない値・両方 true はふつう。図形のアイテムには付けない）。
 * 図形の行・フォルダの行とも opacity は0〜99の整数のときだけ残し、100・受理しない値はキーを消す（100%に補う）。
 * 手順：(1) 全アイテムの名前を整える (2) 整えた名前と existingItems の名前から呼び名ごとの最大番号を数える
 * (3) visible が真偽値でなければ true、locked が真偽値でなければ false (4) 名前なしに描画順で「呼び名 最大番号+1」を付ける。
 * (1) を (2) より先に行うのは、整えて初めて自動の名前の形になる名前も数えるため。
 * 番号は図形の `type` ではなく名前の文字列から数える（種別が変わった「直線 2」も直線の番号に数える。フォルダの名前も数える）。重複は許す。
 * 毎回新しいアイテムを返し、引数は書き換えない。2回通しても値は変わらない。
 * 名前を整えることと自動の名前の番号の数え方は、この関数だけが行う（`countName`・`labelOf`は非公開の関数で、ほかからは呼べない）。
 * @param {Array<Object>} values - アイテムまたは素の図形インスタンスの配列
 * @param {Array<Object>} [existingItems] - 今のキャンバスのアイテムの入れ子（番号の重複を避けるために名前を読むだけ）
 * @returns {Object[]} 名前・表示・ロックが決まった新しいアイテムの入れ子
 */
export function resolveItems(values, existingItems = []) {
    const resolved = toItems(values);
    const flat = listItems(resolved);
    const maxByLabel = new Map();

    for (const item of flat) {
        item.name = normalizeItemName(item.name);
        countName(maxByLabel, item.name);
    }
    for (const item of listItems(existingItems)) {
        countName(maxByLabel, normalizeItemName(item.name));
    }
    for (const item of flat) {
        if (typeof item.visible !== 'boolean') {
            item.visible = true;
        }
        if (typeof item.locked !== 'boolean') {
            item.locked = false;
        }
    }
    for (const item of flat) {
        if (item.kind === ITEM_KIND.GROUP && item.collapsed !== true) {
            delete item.collapsed;
        }
        if (item.kind === ITEM_KIND.GROUP) {
            normalizeFolderRoleKeys(item);
        }
        // 不透明度は図形の行・フォルダの行とも同じ規則で補う。
        if (!isItemOpacity(item.opacity) || item.opacity === OPACITY_FULL) {
            delete item.opacity;
        }
    }
    for (const item of flat) {
        if (item.name !== '') {
            continue;
        }
        const label = labelOf(item);
        const next = (maxByLabel.get(label) ?? 0) + 1;
        maxByLabel.set(label, next);
        item.name = `${label} ${next}`;
    }
    return resolved;
}

/**
 * アイテムの名前を変えた新しい入れ子を作る。図形のアイテムは`item.shape.id`、フォルダは`item.id`で探す。
 * 変えない場合（idのアイテムが無い・整えた名前が空・今の名前と同じ）は`null`を返す。
 * `ItemTreeRules`は図形のプロパティを読まない責務のため、図形の id で探す処理はここに置く。
 * 毎回新しいアイテムへ写してから書き換え、引数は書き換えない（図形インスタンスは共有）。
 * @param {Object[]} items - アイテムの入れ子
 * @param {string} id - 名前を変えるアイテムのid（図形のid、またはフォルダのid）
 * @param {*} value - 新しい名前の候補（`normalizeItemName`で整える）
 * @returns {Object[]|null} 名前を変えた新しい入れ子。変わらないときは`null`
 */
export function applyItemRename(items, id, value) {
    const name = normalizeItemName(value);
    if (name === '') {
        return null;
    }
    const copied = toItems(items);
    const target = listItems(copied).find((item) => (
        item.kind === ITEM_KIND.GROUP ? item.id === id : item.shape.id === id
    ));
    if (target === undefined || target.name === name) {
        return null;
    }
    target.name = name;
    return copied;
}
