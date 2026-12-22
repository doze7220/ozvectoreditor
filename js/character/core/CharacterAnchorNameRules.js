/**
 * 責務: キャラクターのアンカーの名前の決まり（使える文字・長さ・同じ名前・名前の変更の受け付け・置いたばかり／複製の名前）を、状態を持たない関数として求める。
 * 何も import せず、DOM・保存先・履歴を知らない。
 */

/*
 * 置き場所の理由。
 * ファイルから読んだ名前の検査（`io/`）でも同じ決まりを使うので、`io/` から import できる `core/` に置く。
 * `edit/` へは `CharacterEditorSetup` が注入で渡す（表に `js/character/edit/ -> js/character/core/` の向きが無いから `edit/ → core/` は import できない）。
 * 同じ名前の判定と名前の接頭辞をこのファイルの1か所にするため、置いたばかりの名前もここに置く。
 *
 * 名前の比べ方：大文字と小文字は別の名前として扱う（`Wing` と `wing` は重ならない）。
 * `__proto__` を使えない理由は `isValidCharacterAnchorName` の JSDoc に書く。
 * アンカーの形（`id`・`name`）の持ち主は `io/CharacterSerializer` の `CharacterAnchor`（表の都合で型参照せず、読む項目だけを各関数に書く）。
 */

/**
 * アンカーの名前の長さの上限。
 * @type {number}
 */
export const CHARACTER_ANCHOR_NAME_MAX_LENGTH = 64;

/**
 * 置いたばかりの名前と、複製の名前の予備の元になる接頭辞。
 * @type {string}
 */
const CHARACTER_ANCHOR_NAME_PREFIX = 'anchor';

/**
 * 名前に使える文字の並び（先頭は英字か `_`、2文字目からは英数字か `_`）。
 * @type {RegExp}
 */
const CHARACTER_ANCHOR_NAME_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * 名前の変更を受け付けないときの理由（知らせの種類にもそのまま使う）。
 * 二重に持つ：一覧のパネル（`CharacterPartListPanel`）の知らせの文言の表（`CHARACTER_ANCHOR_NOTICE_MESSAGES`）のキーがこの値の写し。
 * 値を変えるときは一覧のパネルの知らせの表のキーもそろえること（食い違うと知らない種類として知らせが出ない）。
 * @type {Readonly<{INVALID: string, TAKEN: string}>}
 */
export const CHARACTER_ANCHOR_NAME_PROBLEM = Object.freeze({
    INVALID: 'characterAnchorNameInvalid',
    TAKEN: 'characterAnchorNameTaken'
});

/**
 * アンカーの名前として使えるかを返す。
 * 文字列で、`/^[A-Za-z_][A-Za-z0-9_]*$/` に合い、長さが1〜`CHARACTER_ANCHOR_NAME_MAX_LENGTH`で、`'__proto__'` でないとき真。
 * 理由：ゲームのコードで `anchors.vulcan_l` のように書ける文字だけにするため。
 * また、書き出したJSのデータでは `__proto__` が特別な意味を持つため、この名前は使えない。
 * 二重に持つ：一覧のパネル（`CharacterPartListPanel`）の知らせの文言（`CHARACTER_ANCHOR_NOTICE_MESSAGES`）がこの決まりの説明を写している。
 * 決まりを変えるときは一覧のパネルの知らせの文言もそろえること。
 * @param {*} name - 調べる名前
 * @returns {boolean}
 */
export function isValidCharacterAnchorName(name) {
    return typeof name === 'string'
        && name.length >= 1
        && name.length <= CHARACTER_ANCHOR_NAME_MAX_LENGTH
        && CHARACTER_ANCHOR_NAME_PATTERN.test(name)
        && name !== '__proto__';
}

/**
 * `exceptCharacterAnchorId` 以外のアンカーに、`name` と同じ名前（大文字と小文字は別）があるかを返す。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {Array<{id: string, name: string}>} args.anchors - 今のアンカーの並び
 * @param {string} args.name - 調べる名前
 * @param {string|null} [args.exceptCharacterAnchorId] - 調べから外すアンカーの識別子（自分自身）
 * @returns {boolean}
 */
export function hasCharacterAnchorName({ anchors, name, exceptCharacterAnchorId = null }) {
    return anchors.some((anchor) => anchor.id !== exceptCharacterAnchorId && anchor.name === name);
}

/**
 * 置いたばかりのアンカーの名前を決める。そのキャラのアンカーの名前の集まりに無い `anchor<n>` のうち、`n = 1, 2, …` の一番小さいもの
 * （例：`anchor1`・`anchor3` があれば `anchor2`）。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`（表の都合で型参照しない）。
 * @param {Array<{id?: string, name: string}>} anchors - 今のアンカーの並び
 * @returns {string} 新しい名前
 */
export function resolveNextCharacterAnchorName(anchors) {
    let number = 1;
    while (hasCharacterAnchorName({ anchors, name: `${CHARACTER_ANCHOR_NAME_PREFIX}${number}`, exceptCharacterAnchorId: null })) {
        number += 1;
    }
    return `${CHARACTER_ANCHOR_NAME_PREFIX}${number}`;
}

/**
 * 名前の変更の入力を検査する。入力は `String(text).trim()` した名前で見る。
 * 使えない名前は `INVALID`、ほかのアンカーと同じ名前は `TAKEN`、受け付けられるときは `null`。
 * `maxLength` は知らせの文言が上限の数を書き写さずに済むよう、どの結果にも入れて渡す。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {Array<{id: string, name: string}>} args.anchors - 今のアンカーの並び
 * @param {string} args.characterAnchorId - 名前を替えるアンカーの識別子
 * @param {*} args.text - 入力された文字列
 * @returns {{name: string, problem: (string|null), maxLength: number}}
 */
export function resolveCharacterAnchorRename({ anchors, characterAnchorId, text }) {
    const name = String(text).trim();
    const maxLength = CHARACTER_ANCHOR_NAME_MAX_LENGTH;
    if (!isValidCharacterAnchorName(name)) {
        return { name, problem: CHARACTER_ANCHOR_NAME_PROBLEM.INVALID, maxLength };
    }
    if (hasCharacterAnchorName({ anchors, name, exceptCharacterAnchorId: characterAnchorId })) {
        return { name, problem: CHARACTER_ANCHOR_NAME_PROBLEM.TAKEN, maxLength };
    }
    return { name, problem: null, maxLength };
}

/**
 * 複製したアンカーの名前を決める。元の名前の末尾の数字を除いた部分（`/\d+$/`）を元に、`n = 2, 3, …` を付けた名前のうち、
 * どのアンカーの名前とも重ならない一番小さいものを返す（例：`vulcan_l` → `vulcan_l2`、`anchor1` → `anchor2`。`anchor2` があれば `anchor3`）。
 * 元にする部分が空、または名前として使えないときは接頭辞 `anchor` を元にする。
 * 長さの上限を超えるときは、元にする部分を縮めて数字を含めて上限に収める。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {string} args.name - 複製元の名前
 * @param {Array<{name: string}>} args.anchors - 今のアンカーの並び（複製元を含む）
 * @returns {string} 新しい名前
 */
export function resolveCharacterAnchorDuplicateName({ name, anchors }) {
    let base = String(name).replace(/\d+$/, '');
    if (base === '' || !isValidCharacterAnchorName(base)) {
        base = CHARACTER_ANCHOR_NAME_PREFIX;
    }
    let number = 2;
    for (;;) {
        const suffix = String(number);
        const candidate = base.slice(0, CHARACTER_ANCHOR_NAME_MAX_LENGTH - suffix.length) + suffix;
        if (!hasCharacterAnchorName({ anchors, name: candidate, exceptCharacterAnchorId: null })) {
            return candidate;
        }
        number += 1;
    }
}
