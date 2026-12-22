/**
 * 責務: 開いているキャラクターのアンカーの手順（置く・引く間の並び・値を直す・付け直す・名前・複製・消す・矢印キー・名前の知らせ）と、アンカーの並びの照会、ファイルから読んだアンカーの識別子の発行の口を担う。
 * 中身へ書くのは `CharacterPartEditor.commitCharacterAnchors` を呼ぶだけで、DOM・`core/`・`io/` を import しない（import は `CharacterAnchorEditRules` だけ）。
 */
import {
    appendCharacterAnchor, replaceCharacterAnchorValues, applyCharacterAnchorRelink, applyCharacterAnchorRename,
    removeCharacterAnchor, buildCharacterAnchorNudgeGroupKey
} from './CharacterAnchorEditRules.js';

/**
 * アンカーの識別子の乱数部分の長さ。
 * @type {number}
 */
const CHARACTER_ANCHOR_ID_RANDOM_LENGTH = 8;

/**
 * キャラクターのアンカーの手順クラス。`CharacterEditorSetup` が1つだけ生成する。
 *
 *   - 中身へ書くのは `partEditor.commitCharacterAnchors` だけ（履歴の積み方・通知はそちらが持つ。ここで履歴を触らない）。
 *     どの手順も1件の取り消しで、選択の更新は `commitCharacterAnchors` の `select` で行う（取り消し・やり直しで値と選択が戻る）。
 *   - アンカーの値の形と既定の値は注入の `createCharacterAnchor`（`io/CharacterSerializer` の `createCharacterAnchor`）だけが決める。
 *   - `core/` の計算は注入で受ける（`edit/ → core/` は import できない）：置いたばかりの名前（`resolveNextCharacterAnchorName`）・
 *     名前の変更の受け付け（`resolveCharacterAnchorRename`）・複製の名前（`resolveCharacterAnchorDuplicateName`）・ずらした後の相対の値（`resolveCharacterAnchorOffset`）。
 *   - 置いたアンカー・複製の写しは選ぶ（パーツの選択は外れる。同時に選ばない決まりの持ち主は `CharacterPartSelection`）。消したら選択を外す。
 *   - アンカーを引いている間（`beginCharacterAnchorDrag`〜`endCharacterAnchorDrag`／`cancelCharacterAnchorDrag`）は中身を書かない（保存も履歴も出ない）。
 *     引く間の並びはここだけが控えに持ち、`getCharacterAnchors` がそれを返す。書くのは離したときの1回で、開いているキャラクターが替わっていたら書かない。
 *   - 名前の知らせ（`getCharacterAnchorNotice`）は、アンカーの手順を1つ始めるたびに消す。開いているキャラクターが替わったときも出さない。
 *   - アンカーの形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`（表の都合で型参照しない）。
 */
export class CharacterAnchorEditor {
    /**
     * キャラクターの一覧・開いている中身の持ち主。
     * @type {{getOpenDocument: () => (Object|null), getState: () => {openCharacterId: (string|null)}}}
     */
    #characterLibrary;

    /**
     * パーツの変更の手順（アンカーの並びを書く口の持ち主）。
     * @type {{canPlace: () => (string|null), getParts: () => Array<Object>, commitCharacterAnchors: (compute: (document: Object) => (Array<Object>|null), options?: {select?: () => void, groupKey?: string}) => boolean}}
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
     * アンカーの選択の持ち主（`CharacterPartSelection`）。
     * @type {{getSelectedCharacterAnchorId: () => (string|null), setSelectedCharacterAnchorId: (id: (string|null)) => void}}
     */
    #selection;

    /**
     * 複製のずらし量（パーツの複製と同じ `PASTE_OFFSET_STEP`）。
     * @type {number}
     */
    #duplicateOffset;

    /**
     * 名前の変更の受け付け（`core/CharacterAnchorNameRules` の `resolveCharacterAnchorRename`）。
     * @type {(args: {anchors: Array<Object>, characterAnchorId: string, text: *}) => {name: string, problem: (string|null), maxLength: number}}
     */
    #resolveCharacterAnchorRename;

    /**
     * 複製の名前を決める関数（`core/CharacterAnchorNameRules` の `resolveCharacterAnchorDuplicateName`）。
     * @type {(args: {name: string, anchors: Array<Object>}) => string}
     */
    #resolveCharacterAnchorDuplicateName;

    /**
     * ずらした後の相対の値を求める関数（`core/CharacterAnchorTransformRules` の `resolveCharacterAnchorOffset`）。
     * @type {(args: {anchor: Object, parts: Array<Object>, delta: {dx: number, dy: number}}) => ({x: number, y: number, angle: number}|null)}
     */
    #resolveCharacterAnchorOffset;

    /**
     * アンカーを引いている間の控え。引いていないときは `null`。
     * `anchors` は引く間に見せる並び、`baseCharacterAnchors` は引き始めの並び、`values` は今の相対の値（変わらないときは `null`）。
     * @type {{characterId: string, characterAnchorId: string, values: ({x: number, y: number, angle: number}|null), baseCharacterAnchors: Array<Object>, anchors: Array<Object>}|null}
     */
    #drag = null;

    /**
     * 名前の知らせ。無いときは `null`。
     * @type {{kind: string, name: string, maxLength: number, characterId: (string|null)}|null}
     */
    #notice = null;

    /**
     * 引く間の並び・知らせが変わったときの通知先。
     * @type {Array<function(): void>}
     */
    #listeners = [];

    /**
     * @param {Object} deps - 注入する依存
     * @param {Object} deps.characterLibrary - `CharacterLibrary`（`getOpenDocument`・`getState`）
     * @param {Object} deps.partEditor - `CharacterPartEditor`（`canPlace`・`getParts`・`commitCharacterAnchors`）
     * @param {Function} deps.createCharacterAnchor - `CharacterSerializer.createCharacterAnchor`
     * @param {Object} deps.selection - `CharacterPartSelection`（`getSelectedCharacterAnchorId`・`setSelectedCharacterAnchorId`）
     * @param {number} deps.duplicateOffset - 複製のずらし量（`PASTE_OFFSET_STEP`）
     * @param {Function} deps.resolveNextCharacterAnchorName - `core/CharacterAnchorNameRules` の `resolveNextCharacterAnchorName`（`edit/ → core/` は import できないので `CharacterEditorSetup` が注入する）
     * @param {Function} deps.resolveCharacterAnchorRename - `core/CharacterAnchorNameRules` の `resolveCharacterAnchorRename`
     * @param {Function} deps.resolveCharacterAnchorDuplicateName - `core/CharacterAnchorNameRules` の `resolveCharacterAnchorDuplicateName`
     * @param {Function} deps.resolveCharacterAnchorOffset - `core/CharacterAnchorTransformRules` の `resolveCharacterAnchorOffset`
     */
    constructor({
        characterLibrary, partEditor, createCharacterAnchor, selection, duplicateOffset,
        resolveNextCharacterAnchorName, resolveCharacterAnchorRename, resolveCharacterAnchorDuplicateName, resolveCharacterAnchorOffset
    }) {
        this.#characterLibrary = characterLibrary;
        this.#partEditor = partEditor;
        this.#createCharacterAnchor = createCharacterAnchor;
        this.#selection = selection;
        this.#duplicateOffset = duplicateOffset;
        this.#resolveNextCharacterAnchorName = resolveNextCharacterAnchorName;
        this.#resolveCharacterAnchorRename = resolveCharacterAnchorRename;
        this.#resolveCharacterAnchorDuplicateName = resolveCharacterAnchorDuplicateName;
        this.#resolveCharacterAnchorOffset = resolveCharacterAnchorOffset;
    }

    /**
     * アンカーの並び（置いた順）を返す（読み取り用。書き換えない）。
     * アンカーを引いている間（控えがあり、開いているキャラクターがその識別子のとき）は引く間の並び、ほかは開いている中身の並び。
     * @returns {Array<Object>} 開いているキャラクターが無い・並びが無いときは空の配列
     */
    getCharacterAnchors() {
        if (this.#drag !== null && this.#characterLibrary.getState().openCharacterId === this.#drag.characterId) {
            return this.#drag.anchors;
        }
        return this.#readDocumentCharacterAnchors();
    }

    /**
     * 選んでいるアンカーを返す（`getCharacterAnchors` の並びから探す）。
     * @returns {Object|null} 選んでいない・並びに無いときは `null`
     */
    getSelectedCharacterAnchor() {
        const id = this.#selection.getSelectedCharacterAnchorId();
        if (id === null) {
            return null;
        }
        return this.getCharacterAnchors().find((anchor) => anchor.id === id) ?? null;
    }

    /**
     * メニューの材料：変更を受け付けるときに、選んでいるアンカーがあるか。
     * @returns {{hasSelection: boolean}}
     */
    describeCharacterAnchorEditState() {
        return { hasSelection: this.#partEditor.canPlace() !== null && this.getSelectedCharacterAnchor() !== null };
    }

    /**
     * アンカーを1つ置き、置いたアンカーを選ぶ（1件の取り消し。パーツの選択は外れる）。識別子と名前はここで付ける。
     * 受け付けない（読み込み中・処理中・引いている途中・開いている中身が無い）・足せないときは何もせず `false`。
     * 形の持ち主は `core/CharacterAnchorRules` の `CharacterAnchorPlacement`（表の都合で型参照しない）。
     * @param {{parentId: string|null, x: number, y: number, angle: number}} placement - 親と親からの相対の値
     * @returns {boolean} 置いたか
     */
    placeCharacterAnchor(placement) {
        this.#clearNotice();
        let placedId = null;
        return this.#partEditor.commitCharacterAnchors(
            (document) => {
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
                const result = appendCharacterAnchor({ parts, anchors, anchor });
                placedId = result === null ? null : anchor.id;
                return result;
            },
            { select: () => this.#selection.setSelectedCharacterAnchorId(placedId) }
        );
    }

    /**
     * アンカーを引き始める（中身は書かない。引く間の並びを控えに持つ）。
     * 受け付けない・そのアンカーが無い・引いている途中のときは何もせず `false`。
     * @param {string} characterAnchorId - 引くアンカーの識別子
     * @returns {boolean} 始めたか
     */
    beginCharacterAnchorDrag(characterAnchorId) {
        this.#clearNotice();
        const characterId = this.#partEditor.canPlace();
        if (characterId === null || this.#drag !== null) {
            return false;
        }
        const anchors = this.#readDocumentCharacterAnchors();
        if (!anchors.some((anchor) => anchor.id === characterAnchorId)) {
            return false;
        }
        this.#drag = { characterId, characterAnchorId, values: null, baseCharacterAnchors: anchors, anchors };
        return true;
    }

    /**
     * 引いている間の相対の値を当てる（引き始めの並びに当てた並びを控えにし、通知する。中身は書かない）。
     * 引いていないときは何もしない。引き始めと同じ値なら控えは引き始めの並びに戻る。
     * @param {{x: number, y: number, angle: number}} values - 今の相対の値
     * @returns {void}
     */
    previewCharacterAnchorDrag(values) {
        if (this.#drag === null) {
            return;
        }
        const replaced = replaceCharacterAnchorValues({ anchors: this.#drag.baseCharacterAnchors, characterAnchorId: this.#drag.characterAnchorId, values });
        this.#drag.anchors = replaced ?? this.#drag.baseCharacterAnchors;
        this.#drag.values = replaced === null ? null : values;
        this.#notify();
    }

    /**
     * アンカーを引き終える（離したとき）。控えを捨て、値が変わっていれば1件として書く。
     * 開いているキャラクターが替わっていたら書かない。
     * @returns {boolean} 書いたか
     */
    endCharacterAnchorDrag() {
        const drag = this.#drag;
        if (drag === null) {
            return false;
        }
        this.#drag = null;
        let committed = false;
        if (drag.values !== null && this.#characterLibrary.getState().openCharacterId === drag.characterId) {
            committed = this.#partEditor.commitCharacterAnchors((document) => replaceCharacterAnchorValues({
                anchors: Array.isArray(document.anchors) ? document.anchors : [],
                characterAnchorId: drag.characterAnchorId,
                values: drag.values
            }));
        }
        this.#notify();
        return committed;
    }

    /**
     * アンカーを引くのを中断する（控えを捨てて通知する。中身は書かず、記録しない）。
     * @returns {void}
     */
    cancelCharacterAnchorDrag() {
        if (this.#drag === null) {
            return;
        }
        this.#drag = null;
        this.#notify();
    }

    /**
     * アンカーの相対の値を1回で当てる（欄。1件の取り消し）。受け付けない・無い・変わらないときは `false`。
     * @param {string} characterAnchorId - 値を替えるアンカーの識別子
     * @param {{x: number, y: number, angle: number}} values - 後の相対の値
     * @returns {boolean} 書いたか
     */
    updateCharacterAnchor(characterAnchorId, values) {
        this.#clearNotice();
        return this.#partEditor.commitCharacterAnchors((document) => replaceCharacterAnchorValues({
            anchors: Array.isArray(document.anchors) ? document.anchors : [],
            characterAnchorId,
            values
        }));
    }

    /**
     * アンカーを新しい親へ付け直す（1件の取り消し。並びの最後へ移すので、一覧では新しい親の一番下の行になる）。
     * 受け付けない・無い・新しい親が今のパーツでも原点でもない・今と同じ親のときは `false`。
     * @param {string} characterAnchorId - 付け直すアンカーの識別子
     * @param {{parentId: string|null, x: number, y: number, angle: number}} placement - 新しい親と親からの相対の値
     * @returns {boolean} 書いたか
     */
    relinkCharacterAnchor(characterAnchorId, placement) {
        this.#clearNotice();
        return this.#partEditor.commitCharacterAnchors((document) => applyCharacterAnchorRelink({
            parts: Array.isArray(document.parts) ? document.parts : [],
            anchors: Array.isArray(document.anchors) ? document.anchors : [],
            characterAnchorId,
            placement
        }));
    }

    /**
     * アンカーの名前を替える（1件の取り消し）。入力は前後の空白を除いて確かめる。
     * 使えない名前・ほかのアンカーと同じ名前のときは書かず、知らせ（`getCharacterAnchorNotice`）を出して `false`。
     * 受け付けない・無い・同じ名前のときも `false`（知らせは出さない）。
     * @param {string} characterAnchorId - 名前を替えるアンカーの識別子
     * @param {string} text - 入力された名前
     * @returns {boolean} 書いたか
     */
    renameCharacterAnchor(characterAnchorId, text) {
        this.#clearNotice();
        const characterId = this.#partEditor.canPlace();
        if (characterId === null) {
            return false;
        }
        const result = this.#resolveCharacterAnchorRename({ anchors: this.#readDocumentCharacterAnchors(), characterAnchorId, text });
        if (result.problem !== null) {
            this.#notice = { kind: result.problem, name: result.name, maxLength: result.maxLength, characterId };
            this.#notify();
            return false;
        }
        return this.#partEditor.commitCharacterAnchors((document) => applyCharacterAnchorRename({
            anchors: Array.isArray(document.anchors) ? document.anchors : [],
            characterAnchorId,
            name: result.name
        }));
    }

    /**
     * 選んでいるアンカーの写しを、最後へ足して選ぶ（1件の取り消し）。名前は `resolveCharacterAnchorDuplicateName`、位置は画面の右下へ `duplicateOffset` ずらす。
     * 親・相対の角度・知らないキーは元のまま写す。選んでいない・受け付けない・足せないときは `false`。
     * @returns {boolean} 複製したか
     */
    duplicateSelectedCharacterAnchor() {
        this.#clearNotice();
        const sourceId = this.#selection.getSelectedCharacterAnchorId();
        if (sourceId === null) {
            return false;
        }
        let duplicateId = null;
        return this.#partEditor.commitCharacterAnchors(
            (document) => {
                const parts = Array.isArray(document.parts) ? document.parts : [];
                const anchors = Array.isArray(document.anchors) ? document.anchors : [];
                const source = anchors.find((anchor) => anchor.id === sourceId);
                if (source === undefined) {
                    return null;
                }
                const offset = this.#resolveCharacterAnchorOffset({ anchor: source, parts, delta: { dx: this.#duplicateOffset, dy: this.#duplicateOffset } });
                if (offset === null) {
                    return null;
                }
                const duplicate = {
                    ...source,
                    id: this.#issueCharacterAnchorId(parts, anchors),
                    name: this.#resolveCharacterAnchorDuplicateName({ name: source.name, anchors }),
                    x: offset.x,
                    y: offset.y
                };
                const result = appendCharacterAnchor({ parts, anchors, anchor: duplicate });
                duplicateId = result === null ? null : duplicate.id;
                return result;
            },
            { select: () => this.#selection.setSelectedCharacterAnchorId(duplicateId) }
        );
    }

    /**
     * 選んでいるアンカーを消し、選択を外す（1件の取り消し）。選んでいない・受け付けない・無いときは `false`。
     * @returns {boolean} 消したか
     */
    deleteSelectedCharacterAnchor() {
        this.#clearNotice();
        const id = this.#selection.getSelectedCharacterAnchorId();
        if (id === null) {
            return false;
        }
        return this.#partEditor.commitCharacterAnchors(
            (document) => removeCharacterAnchor({ anchors: Array.isArray(document.anchors) ? document.anchors : [], characterAnchorId: id }),
            { select: () => this.#selection.setSelectedCharacterAnchorId(null) }
        );
    }

    /**
     * 選んでいるアンカーを、キャラ全体の位置で `delta` だけ動かす（矢印キー。丸めない）。
     * 同じアンカーを続けて動かすと1件にまとまる（`buildCharacterAnchorNudgeGroupKey`）。
     * 選んでいない・受け付けない・動かせない・動かない（0）ときは `false`（呼び出し側はパーツの矢印キーへ進む）。
     * @param {{dx: number, dy: number}} delta - キャラ全体でのずらす量
     * @returns {boolean} 動かしたか
     */
    nudgeSelectedCharacterAnchor(delta) {
        this.#clearNotice();
        const id = this.#selection.getSelectedCharacterAnchorId();
        if (id === null) {
            return false;
        }
        return this.#partEditor.commitCharacterAnchors(
            (document) => {
                const parts = Array.isArray(document.parts) ? document.parts : [];
                const anchors = Array.isArray(document.anchors) ? document.anchors : [];
                const anchor = anchors.find((existing) => existing.id === id);
                if (anchor === undefined) {
                    return null;
                }
                const values = this.#resolveCharacterAnchorOffset({ anchor, parts, delta });
                return values === null ? null : replaceCharacterAnchorValues({ anchors, characterAnchorId: id, values });
            },
            { groupKey: buildCharacterAnchorNudgeGroupKey(id) }
        );
    }

    /**
     * 名前の知らせを返す。開いているキャラクターが替わっていたら `null`。
     * `kind` は `core/CharacterAnchorNameRules` の `CHARACTER_ANCHOR_NAME_PROBLEM` の値で、文言は表示する側が決める。
     * @returns {{kind: string, name: string, maxLength: number}|null}
     */
    getCharacterAnchorNotice() {
        if (this.#notice === null || this.#characterLibrary.getState().openCharacterId !== this.#notice.characterId) {
            return null;
        }
        return { kind: this.#notice.kind, name: this.#notice.name, maxLength: this.#notice.maxLength };
    }

    /**
     * 引く間の並び・知らせが変わったときの通知先を登録する（中身へ書いたときは `CharacterPartEditor` の通知が出る）。
     * @param {function(): void} listener - 通知先
     * @returns {void}
     */
    onChange(listener) {
        this.#listeners.push(listener);
    }

    /**
     * 開いている中身のアンカーの並びを返す（引く間の並びは見ない）。
     * @returns {Array<Object>} 開いているキャラクターが無い・並びが無いときは空の配列
     */
    #readDocumentCharacterAnchors() {
        const document = this.#characterLibrary.getOpenDocument();
        return document !== null && Array.isArray(document.anchors) ? document.anchors : [];
    }

    /**
     * 名前の知らせがあれば消して通知する（アンカーの手順を1つ始めるたびに呼ぶ）。
     * @returns {void}
     */
    #clearNotice() {
        if (this.#notice === null) {
            return;
        }
        this.#notice = null;
        this.#notify();
    }

    /**
     * 通知先を呼ぶ（例外は1件ずつ捕まえて `console.warn`）。
     * @returns {void}
     */
    #notify() {
        for (const listener of [...this.#listeners]) {
            try {
                listener();
            } catch (error) {
                console.warn('CharacterAnchorEditor: 通知先でエラーが起きました', error);
            }
        }
    }

    /**
     * ファイルから読んだアンカーに振る識別子を、呼ぶたびに1つ発行する関数を作る。使い手は `CharacterImporter`。
     * 返す関数が出す識別子は、`parts` の識別子と、これまでにその関数が出した識別子のどちらとも重ならない（形式は `#issueCharacterAnchorId` に閉じる）。
     * 今のアンカーの並びは見ない（呼ぶ側が新しいキャラクターの中身に使う）。
     * @param {Array<{id: string}>} parts - 読み込む中身のパーツ（形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない）
     * @returns {() => string} 新しい識別子を発行する関数
     */
    createCharacterAnchorIdIssuer(parts) {
        const issuedCharacterAnchors = [];
        return () => {
            const id = this.#issueCharacterAnchorId(parts, issuedCharacterAnchors);
            issuedCharacterAnchors.push({ id });
            return id;
        };
    }

    /**
     * 新しいアンカーの識別子（`anchor-<Date.now()の36進>-<乱数8文字>`）を発行する。今のパーツ・アンカーの識別子とは重ならない。形式の知識は本メソッドに閉じる。
     * 使い手は、置く・複製の手順と、ファイルから読んだアンカーに振る口 `createCharacterAnchorIdIssuer`。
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
