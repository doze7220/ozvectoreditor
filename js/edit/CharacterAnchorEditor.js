/**
 * 責務: 開いているキャラクターへアンカーを置く手順（識別子の発行・名前・値を作る）と、アンカーの並びの照会を担う。
 * 中身へ書くのは `CharacterPartEditor.commitCharacterAnchors` を呼ぶだけで、DOM・`core/`・`io/` を import しない（import は `CharacterAnchorEditRules` だけ）。
 */
import { appendCharacterAnchor } from './CharacterAnchorEditRules.js';

/**
 * アンカーの識別子の乱数部分の長さ。
 * @type {number}
 */
const CHARACTER_ANCHOR_ID_RANDOM_LENGTH = 8;

/**
 * キャラクターのアンカーを置く手順クラス。`main.js` が1つだけ生成する。
 *
 *   - 中身へ書くのは `partEditor.commitCharacterAnchors` だけ（履歴の積み方・通知はそちらが持つ。ここで履歴を触らない）。
 *   - アンカーの値の形と既定の値は注入の `createCharacterAnchor`（`io/CharacterSerializer` の `createCharacterAnchor`）だけが決める。
 *   - 置いたばかりの名前は注入の `resolveNextCharacterAnchorName`（`core/CharacterAnchorNameRules`）だけが決める。
 *   - 置いても選択は変えない（アンカーは選べない）。
 *   - 次の作業で選ぶ・動かす・消す・複製をここに足す。
 *   - アンカーの形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`（表の都合で型参照しない）。
 */
export class CharacterAnchorEditor {
    /**
     * キャラクターの一覧・開いている中身の持ち主。
     * @type {{getOpenDocument: () => (Object|null)}}
     */
    #characterLibrary;

    /**
     * パーツの変更の手順（アンカーの並びを書く口の持ち主）。
     * @type {{commitCharacterAnchors: (compute: (document: Object) => (Array<Object>|null)) => boolean}}
     */
    #partEditor;

    /**
     * アンカーの値を作る関数（`CharacterSerializer.createCharacterAnchor`）。
     * @type {(source: {id: string, name: string, parentId: string|null, x: number, y: number, angle: number}) => Object}
     */
    #createCharacterAnchor;

    /**
     * 置いたばかりの名前を決める関数（`core/CharacterAnchorNameRules` の `resolveNextCharacterAnchorName`）。
     * @type {(anchors: Array<{name: string}>) => string}
     */
    #resolveNextCharacterAnchorName;

    /**
     * @param {Object} deps - 注入する依存
     * @param {Object} deps.characterLibrary - `CharacterLibrary`（`getOpenDocument`）
     * @param {Object} deps.partEditor - `CharacterPartEditor`（`commitCharacterAnchors`）
     * @param {Function} deps.createCharacterAnchor - `CharacterSerializer.createCharacterAnchor`
     * @param {Function} deps.resolveNextCharacterAnchorName - `core/CharacterAnchorNameRules` の `resolveNextCharacterAnchorName`（`edit/ → core/` は import できないので `main.js` が注入する）
     */
    constructor({ characterLibrary, partEditor, createCharacterAnchor, resolveNextCharacterAnchorName }) {
        this.#characterLibrary = characterLibrary;
        this.#partEditor = partEditor;
        this.#createCharacterAnchor = createCharacterAnchor;
        this.#resolveNextCharacterAnchorName = resolveNextCharacterAnchorName;
    }

    /**
     * 開いている中身のアンカーの並び（置いた順）を返す（読み取り用。書き換えない）。
     * @returns {Array<Object>} 開いているキャラクターが無い・並びが無いときは空の配列
     */
    getCharacterAnchors() {
        const document = this.#characterLibrary.getOpenDocument();
        return document !== null && Array.isArray(document.anchors) ? document.anchors : [];
    }

    /**
     * アンカーを1つ置く（1件の取り消し。選択は変えない）。識別子と名前はここで付ける。
     * 受け付けない（読み込み中・処理中・引いている途中・開いている中身が無い）・足せないときは何もせず `false`。
     * 形の持ち主は `core/CharacterAnchorRules` の `CharacterAnchorPlacement`（表の都合で型参照しない）。
     * @param {{parentId: string|null, x: number, y: number, angle: number}} placement - 親と親からの相対の値
     * @returns {boolean} 置いたか
     */
    placeCharacterAnchor(placement) {
        return this.#partEditor.commitCharacterAnchors((document) => {
            const parts = Array.isArray(document.parts) ? document.parts : [];
            const anchors = Array.isArray(document.anchors) ? document.anchors : [];
            const anchor = this.#createCharacterAnchor({
                id: this.#issueCharacterAnchorId(parts, anchors),
                name: this.#resolveNextCharacterAnchorName(anchors),
                parentId: placement.parentId,
                x: placement.x,
                y: placement.y,
                angle: placement.angle
            });
            return appendCharacterAnchor({ parts, anchors, anchor });
        });
    }

    /**
     * 新しいアンカーの識別子（`anchor-<Date.now()の36進>-<乱数8文字>`）を発行する。今のパーツ・アンカーの識別子とは重ならない。形式の知識は本メソッドに閉じる。
     * 前提：発行のときは今のパーツとアンカーの識別子を避けるが、パーツの採番（`CharacterPartEditor` の `#issuePartId`）はアンカーの識別子を見ない。
     * 後から作るパーツの識別子と重ならないのは、新しく作るパーツの識別子が `part-` で始まり、アンカーの識別子が `anchor-` で始まることに頼っている。
     * パーツの識別子の形を変えるときは、この前提を見直す。
     * @param {Array<{id: string}>} parts - 今のパーツの並び
     * @param {Array<{id: string}>} anchors - 今のアンカーの並び
     * @returns {string}
     */
    #issueCharacterAnchorId(parts, anchors) {
        const usedIds = new Set([...parts.map((part) => part.id), ...anchors.map((anchor) => anchor.id)]);
        let id;
        do {
            const randomPart = Math.random().toString(36).slice(2).padEnd(CHARACTER_ANCHOR_ID_RANDOM_LENGTH, '0').slice(0, CHARACTER_ANCHOR_ID_RANDOM_LENGTH);
            id = `anchor-${Date.now().toString(36)}-${randomPart}`;
        } while (usedIds.has(id));
        return id;
    }
}
