/**
 * 責務：開いているキャラクターのパーツの照会と変更の手順（置く・複製・動かす・変形（どちらも引く間の並び・1件の確定・中断）・矢印キー・削除（親のパーツを消したアンカーの付け替えも同じ1件）・重なり順・並びの適用・表示・名前・取り消し・やり直し・履歴の取得と適用（選択の写しと戻し）・キャンバスの名前の控えの合わせ・絵が無いパーツのつなぎ・新しいパーツの識別子の発行・アンカーの並びの書き込み口・中身が外から入れ替わった後の履歴と選択の破棄）を担う。
 * 中身の保存は `CharacterLibrary`、履歴の積み方は `HistoryManager`（注入）に任せ、DOM・`core/`・`io/` を import しない（import は `CharacterCanvasRules`・`CharacterPartEditRules` だけ）。
 */
import { syncPartCanvasNames, linkMissingParts } from './CharacterCanvasRules.js';
import {
    listMovablePartIds, applyPartOffsets, insertPartDuplicates, removeParts, reorderParts, canReorderParts, applyPartOrder,
    togglePartVisible, renamePart, buildPartNudgeGroupKey, applyPartTransformValues
} from './CharacterPartEditRules.js';

/**
 * パーツの識別子の乱数部分の長さ。
 * @type {number}
 */
const PART_ID_RANDOM_LENGTH = 8;

/**
 * 開いているキャラクターのパーツの変更と履歴の手順クラス。`CharacterEditorSetup` が1つだけ生成する。
 *
 * ■ 履歴
 *   - 履歴の積み方は `HistoryManager` の `beginEdit`・`commitEdit` だけ（ここで履歴の列を直接触らない）。
 *   - 注入される `historyManager` は、ベクターエディタの履歴とは別のインスタンス（`capture`・`restore` にこのクラスのものを渡して作る）。
 *   - `capture()` は開いている中身の複製を返す。`HistoryManager` は取得した物を再帰的に凍結するので、メモリの中身そのもの
 *     （`CharacterLibrary` が持ち、後で書き換えられる物）を渡さないため。`restore()` も複製してから `CharacterLibrary` へ渡す。
 *   - スナップショットの `selectedIds` は `capture()` が `selection.getSelectedIds()` から写し、`restore()` が中身を戻した後に、今あるパーツだけを選び直す
 *     （取り消すと変更の前に選んでいたパーツ、やり直すと変更の後に選んでいたパーツが選ばれる）。選択だけの変化は履歴にも保存にも入らない。
 *   - 選んでいるアンカーも同じ：`capture()` が `selectedCharacterAnchorId`（`selection.getSelectedCharacterAnchorId()` の写し）を持ち、`restore()` は
 *     その識別子が戻した中身の `anchors` にあれば `setSelectedCharacterAnchorId`、なければ今あるパーツだけを選び直す。
 *   - どの変更も、受け付けるなら `beginEdit` → 中身の更新と選択の更新 → `commitEdit` → 通知（変わらないときは何も書かず記録しない）。受け付けない（`canPlace()` が `null`）ときは何もせず `false`。
 *   - 開いているキャラクターの識別子が変わったら履歴を空にする（`handleLibraryChange`）。モードの切り替えでは空にしない。
 *   - 名前の控えの書き直し（`syncCanvasNames`）と、絵が無いパーツのつなぎ（`linkMissingParts`）は履歴に積まない
 *     （自動の書き直しで、取り消しの1件にしないため。つないだ前後の中身は呼ぶ側へ返す）。
 *   - ファイルからの上書きなどで開いているキャラクターの中身が外から入れ替わったら、呼ぶ側が `handleDocumentReplaced` を呼び、
 *     引いている途中・選択・履歴を捨てる（入れ替え前の中身へ取り消せないようにするため）。
 *   - 動かす（`beginPartMove`〜`endPartMove`）：引いている間は中身を書かない（保存も履歴も出ない。引く間の並びは控えに持ち、`getParts` がそれを返す）。
 *     書くのは離したとき・中断したときの1回（`endPartMove`）で、1件として記録する（動かず複製もしなければ書かず記録しない）。
 *     始めた時点で `beginEdit` するので、取り消すと引く前の中身と選択に戻る。動かしている間はほかの変更を受け付けない（`canPlace()` が `null`・取り消し・やり直しも何もしない）。
 *     開いているキャラクターが替わったら引いている途中を捨てる（書かない）。
 *   - 変形（`beginPartTransform`〜`endPartTransform`／`cancelPartTransform`）：動かすと同じ形。計算済みの `changes`（値の求め方は `core/` の規則）を受けて当てるだけで、
 *     引く間（`previewPartTransform`）は引き始めの並びに当てた並びを控えに持ち（`getParts` がそれを返す）、中身は書かない。離したとき（`endPartTransform`）に1件として記録し、
 *     変わらなければ記録しない。中断（`cancelPartTransform`）は中身を書かず引き始めに戻す（記録しない）。変形している間はほかの変更を受け付けない（`canPlace()` が `null`・取り消し・やり直しも何もしない）。
 *     開いているキャラクターが替わったら控えを捨てる。1回で当てる変更（欄・反転）は `applyTransformValues` で1件。
 *   - 矢印キー（`nudgeSelected`）：選んでいて表示しているパーツを `commitEdit(buildPartNudgeGroupKey(ids))` で記録する（続けて同じ対象なら1件にまとまる）。
 *
 * ■ 通知
 *   - `CharacterLibrary.updateOpenDocument` は通知しないので、描き直しのきっかけはこのクラスの `onChange` に置く（中身が替わった・履歴が空になったとき）。
 *   - 選択の変化はこのクラスの `onChange` ではなく、注入された `CharacterPartSelection` の `onChange` で知らせる。
 *
 * ■ パーツの値
 *   - キーと既定の値は注入の `createPart`（`io/CharacterSerializer` の `createPart`）だけが決める。このクラスは `CharacterPartEditRules` が返した並びを中身へ当てる（`{...doc, parts}`）だけを行う（並び・値の変え方は持たない）。
 *     引いている間の並びは中身へ書かず控えに持ち、書くのは離したとき・中断したときの1回だけ。
 *     複製は元のパーツの写しに新しい `id`・位置を当てる（`insertPartDuplicates`。キーと既定の値は元のパーツのまま）。
 *   - パーツの形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない（読む項目だけを書く）。
 *
 * ■ アンカーの並び
 *   - 中身の `anchors` へ書く所は `commitCharacterAnchors`（並びの求め方は呼ぶ側の `CharacterAnchorEditor`）と、`deleteSelected` の付け替えだけ。
 *   - 親のパーツを消すときの付け替えの計算は注入の `releaseCharacterAnchors`（`core/CharacterAnchorRules`）に任せ、消すのと同じ1件で書く。
 *   - 複製（`duplicateSelected`・`Alt` を押しながら引く）は変えない：`insertPartDuplicates` はパーツの並びだけを写すので、アンカーは複製されず元のパーツに残る。
 *   - アンカーの形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`。表の都合で型参照しない。
 */
export class CharacterPartEditor {
    /**
     * キャラクターの一覧・開いている中身の持ち主。
     * @type {{getState: () => {loading: boolean, busy: boolean, openCharacterId: string|null}, getOpenDocument: () => (Object|null), updateOpenDocument: (document: Object) => void, reviseDocuments: (revise: (document: Object) => Object) => boolean}}
     */
    #characterLibrary;

    /**
     * キャラクター専用の履歴。
     * @type {{beginEdit: () => void, commitEdit: (groupKey?: string) => boolean, undo: () => boolean, redo: () => boolean, clear: () => void}}
     */
    #historyManager;

    /**
     * パーツの値を作る関数（`CharacterSerializer.createPart`）。
     * @type {(source: {id: string, canvasId: string, canvasName: string, x: number, y: number}) => Object}
     */
    #createPart;

    /**
     * キャンバスの一覧の状態の照会（`canvasLibrary.getState`）。
     * @type {() => {loading: boolean, canvases: Array<{id: string, name: string}>}}
     */
    #readCanvasState;

    /**
     * パーツの選択の表示の状態（`CharacterPartSelection`。画面と一覧で1つ）。
     * @type {{getSelectedIds: () => string[], setSelectedIds: (ids: string[]) => boolean, getSelectedCharacterAnchorId: () => (string|null), setSelectedCharacterAnchorId: (id: (string|null)) => boolean, reset: () => void}}
     */
    #selection;

    /**
     * 名前の整え方（`ItemAttributeRules.normalizeItemName`）。
     * @type {(value: *) => string}
     */
    #normalizeName;

    /**
     * 複製のずらし量（`CanvasInputRules` の `PASTE_OFFSET_STEP`）。
     * @type {number}
     */
    #duplicateOffset;

    /**
     * 親のパーツを消すときのアンカーの付け替えを求める関数（`CharacterAnchorRules.releaseCharacterAnchors`）。
     * @type {(args: {parts: Array<Object>, anchors: Array<Object>, removedIds: string[]}) => (Array<Object>|null)}
     */
    #releaseCharacterAnchors;

    /**
     * 前に見た、開いているキャラクターの識別子。
     * @type {string|null}
     */
    #lastOpenCharacterId = null;

    /**
     * 変更通知のリスナー。
     * @type {Function[]}
     */
    #listeners = [];

    /**
     * 動かしている途中の控え（動かしていないときは `null`）。`parts` が引く間の並び（中身には書かない）、
     * `baseParts` が引き始めの並び（`duplicate` なら写しを入れた後）、`origins` が動かす対象の始めの位置、`delta` が今のずれ。
     * @type {{characterId: string, baseParts: Array<Object>, parts: Array<Object>, origins: Map<string, {x: number, y: number}>, delta: {dx: number, dy: number}, duplicated: boolean}|null}
     */
    #move = null;

    /**
     * 変形している途中の控え（変形していないときは `null`）。`baseParts` が引き始めの並び、`parts` が引く間の並び（中身には書かない）。
     * @type {{characterId: string, baseParts: Array<Object>, parts: Array<Object>}|null}
     */
    #transform = null;

    /**
     * @param {Object} deps - 注入する依存
     * @param {Object} deps.characterLibrary - `CharacterLibrary`（`getState`・`getOpenDocument`・`updateOpenDocument`・`reviseDocuments`）
     * @param {Object} deps.historyManager - キャラクター専用の `HistoryManager`（ベクターエディタの物とは別のインスタンス）
     * @param {(source: {id: string, canvasId: string, canvasName: string, x: number, y: number}) => Object} deps.createPart - `CharacterSerializer.createPart`
     * @param {() => {loading: boolean, canvases: Array<{id: string, name: string}>}} deps.readCanvasState - `canvasLibrary.getState`
     * @param {Object} deps.selection - `CharacterPartSelection`（`getSelectedIds`・`setSelectedIds`・`reset`）
     * @param {(value: *) => string} deps.normalizeName - `ItemAttributeRules.normalizeItemName`
     * @param {number} deps.duplicateOffset - 複製のずらし量（`CanvasInputRules` の `PASTE_OFFSET_STEP`）
     * @param {Function} deps.releaseCharacterAnchors - `CharacterAnchorRules.releaseCharacterAnchors`（`{parts, anchors, removedIds} → anchors|null`）
     */
    constructor({ characterLibrary, historyManager, createPart, readCanvasState, selection, normalizeName, duplicateOffset, releaseCharacterAnchors }) {
        this.#characterLibrary = characterLibrary;
        this.#historyManager = historyManager;
        this.#createPart = createPart;
        this.#readCanvasState = readCanvasState;
        this.#selection = selection;
        this.#normalizeName = normalizeName;
        this.#duplicateOffset = duplicateOffset;
        this.#releaseCharacterAnchors = releaseCharacterAnchors;
    }

    /**
     * 開いているキャラクターのパーツの並び（後ろほど手前）を返す（読み取り用。書き換えない）。
     * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない。
     * 動かしている間・変形している間は、中身ではなく引く間の並び（動いた位置・複製した写し・変形した値）を返す（描く・当たり・一覧・全体表示が同じ物を見る）。
     * @returns {Array<Object>} 開いているキャラクターが無い・並びが無いときは空の配列
     */
    getParts() {
        if (this.#move !== null) {
            return this.#move.parts;
        }
        if (this.#transform !== null) {
            return this.#transform.parts;
        }
        const document = this.#characterLibrary.getOpenDocument();
        return document !== null && Array.isArray(document.parts) ? document.parts : [];
    }

    /**
     * パーツを置けるか（変更を受け付けるか）。読み込み中・処理中・動かしている途中・変形している途中でなく、キャラクターを開いているときに、その識別子を返す。
     * @returns {string|null} 置けないときは `null`
     */
    canPlace() {
        if (this.#move !== null || this.#transform !== null) {
            return null;
        }
        const state = this.#characterLibrary.getState();
        if (state.loading || state.busy || state.openCharacterId === null) {
            return null;
        }
        return state.openCharacterId;
    }

    /**
     * 置くパーツの並びを作る（保存しない。引いている間の薄い絵にも同じ値を使う）。
     * 識別子は今のパーツと、この並びの中で重ならないものにする。
     * @param {Array<{id: string, name: string}>} canvases - 置くキャンバス（置く順）
     * @param {{x: number, y: number}} point - 原点を置く、キャラクターの座標
     * @returns {Array<Object>} 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）
     */
    createPlacementParts(canvases, point) {
        const usedIds = new Set(this.getParts().map((part) => part.id));
        const parts = [];
        for (const canvas of canvases) {
            const id = this.#issuePartId(usedIds);
            usedIds.add(id);
            parts.push(this.#createPart({ id, canvasId: canvas.id, canvasName: canvas.name, x: point.x, y: point.y }));
        }
        return parts;
    }

    /**
     * パーツを一番手前へ置く（複数でも1件の取り消し）。`characterId` が今置ける物と違う・空・今のパーツと識別子が重なるときは何もせず `false`。
     * 履歴は `beginEdit` → 中身の更新 → `commitEdit` だけで積む。
     * @param {string} characterId - 置く先のキャラクターの識別子（押したときに開いていた物）
     * @param {Array<Object>} parts - 置くパーツ（`createPlacementParts` の結果）
     * @returns {boolean} 置いたか
     */
    placeParts(characterId, parts) {
        if (this.canPlace() !== characterId || !Array.isArray(parts) || parts.length === 0) {
            return false;
        }
        const document = this.#characterLibrary.getOpenDocument();
        if (document === null) {
            return false;
        }
        const current = Array.isArray(document.parts) ? document.parts : [];
        const usedIds = new Set(current.map((part) => part.id));
        for (const part of parts) {
            if (usedIds.has(part.id)) {
                return false;
            }
            usedIds.add(part.id);
        }
        this.#historyManager.beginEdit();
        this.#characterLibrary.updateOpenDocument({ ...document, parts: [...current, ...parts] });
        this.#selection.setSelectedIds(parts.map((part) => part.id));
        this.#historyManager.commitEdit();
        this.#notify();
        return true;
    }

    /**
     * 選んでいるパーツ全部（隠した物も）の写しを、それぞれ元のすぐ手前へ入れ、写しを選ぶ（1件の取り消し）。
     * @returns {boolean} 複製したか（受け付けない・選んでいない・該当なしは `false`）
     */
    duplicateSelected() {
        const ids = this.#selection.getSelectedIds();
        let duplicateIds = [];
        return this.#commitParts(
            (parts) => {
                const result = insertPartDuplicates(parts, ids, this.#createIdIssuer(parts), { dx: this.#duplicateOffset, dy: this.#duplicateOffset });
                if (result === null) return null;
                duplicateIds = result.duplicateIds;
                return result.parts;
            },
            () => this.#selection.setSelectedIds(duplicateIds)
        );
    }

    /**
     * 選んでいるパーツ全部（隠した物も）を消し、選択を空にする（1件の取り消し）。元のキャンバスには触れない。
     * 消すパーツを親に持つアンカーは、画面の上の位置と向きを保って原点の子へ付け替え、同じ1件で書く（取り消すと元の親に戻る）。
     * @returns {boolean} 消したか
     */
    deleteSelected() {
        const ids = this.#selection.getSelectedIds();
        return this.#commitParts(
            (parts) => removeParts(parts, ids),
            () => this.#selection.setSelectedIds([]),
            (document) => this.#releaseCharacterAnchors({
                parts: Array.isArray(document.parts) ? document.parts : [],
                anchors: Array.isArray(document.anchors) ? document.anchors : [],
                removedIds: ids
            })
        );
    }

    /**
     * アンカーの並びを中身へ書く口（1件の取り消し）。並びの求め方は呼ぶ側（`CharacterAnchorEditor`）が持つ。選択は `select` が変える。
     * 受け付けない（`canPlace()` が `null`）・開いている中身が無い・`compute` が `null`（変わらない・足せない）ときは何もせず `false`。
     * そうでなければ `beginEdit` → 中身の更新 → `select?.()` → `commitEdit(groupKey)` → 通知。
     * @param {(document: Object) => (Array<Object>|null)} compute - 開いている中身から新しいアンカーの並びを求める（足せないときは `null`）
     * @param {{select?: () => void, groupKey?: string}} [options] - `select`：中身の更新の後・`commitEdit` の前に呼ぶ選択の更新。`groupKey`：`commitEdit` へ渡すまとめの鍵（省略時は畳まない）
     * @returns {boolean} 書いたか
     */
    commitCharacterAnchors(compute, { select, groupKey } = {}) {
        if (this.canPlace() === null) {
            return false;
        }
        const document = this.#characterLibrary.getOpenDocument();
        if (document === null) {
            return false;
        }
        const anchors = compute(document);
        if (anchors === null) {
            return false;
        }
        this.#historyManager.beginEdit();
        this.#characterLibrary.updateOpenDocument({ ...document, anchors });
        select?.();
        this.#historyManager.commitEdit(groupKey);
        this.#notify();
        return true;
    }

    /**
     * 選んでいるパーツ全部（隠した物も）の重なり順を変える（1件の取り消し）。
     * @param {string} operation - `ShapeOrderOperation` の値
     * @returns {boolean} 変えたか
     */
    reorderSelected(operation) {
        const ids = this.#selection.getSelectedIds();
        return this.#commitParts((parts) => reorderParts(parts, ids, operation));
    }

    /**
     * 選んでいるパーツの重なり順を `operation` で変えられるか（受け付けないときは `false`）。
     * @param {string} operation - `ShapeOrderOperation` の値
     * @returns {boolean}
     */
    canReorderSelected(operation) {
        if (this.canPlace() === null) {
            return false;
        }
        return canReorderParts(this.getParts(), this.#selection.getSelectedIds(), operation);
    }

    /**
     * 一覧の行のドラッグで決まった並び（識別子。後ろほど手前）を適用する（1件の取り消し。選択は変えない）。
     * @param {string[]} orderedIds - 新しい並び（今と同じ識別子の組だけ受け付ける）
     * @returns {boolean} 変えたか
     */
    setPartOrder(orderedIds) {
        return this.#commitParts((parts) => applyPartOrder(parts, orderedIds));
    }

    /**
     * パーツの表示・非表示を切り替える（1件の取り消し。選択は変えない）。
     * @param {string} id - パーツの識別子
     * @returns {boolean} 切り替えたか
     */
    togglePartVisible(id) {
        return this.#commitParts((parts) => togglePartVisible(parts, id));
    }

    /**
     * パーツの名前を変える（`normalizeName` で整えてから規則へ。1件の取り消し）。
     * @param {string} id - パーツの識別子
     * @param {string} text - 入力された名前
     * @returns {boolean} 変えたか
     */
    renamePart(id, text) {
        const name = this.#normalizeName(text);
        return this.#commitParts((parts) => renamePart(parts, id, name));
    }

    /**
     * 選んでいて表示しているパーツを動かし始める（引き始め）。`beginEdit` して前の状態（中身と選択）を取る。
     * `duplicate` なら、動かす対象の写しを同じ位置に元のすぐ手前（並びで直後）へ入れ、写しを選び、写しを動かす対象にする。
     * 引く間の並びは控えに持つだけで、中身には書かない。動かす対象が無い・受け付けない・すでに動かしているときは何もせず `false`。
     * @param {{duplicate?: boolean}} [options] - `duplicate` が真なら複製して動かす（`Alt`）
     * @returns {boolean} 始めたか
     */
    beginPartMove({ duplicate = false } = {}) {
        const characterId = this.canPlace();
        const document = this.#characterLibrary.getOpenDocument();
        if (characterId === null || document === null) {
            return false;
        }
        const current = Array.isArray(document.parts) ? document.parts : [];
        const movableIds = listMovablePartIds(current, this.#selection.getSelectedIds());
        if (movableIds.length === 0) {
            return false;
        }
        let baseParts = current;
        let moveIds = movableIds;
        if (duplicate) {
            const result = insertPartDuplicates(current, movableIds, this.#createIdIssuer(current), { dx: 0, dy: 0 });
            if (result === null) {
                return false;
            }
            baseParts = result.parts;
            moveIds = result.duplicateIds;
        }
        this.#historyManager.beginEdit();
        if (duplicate) {
            this.#selection.setSelectedIds(moveIds);
        }
        const targets = new Set(moveIds);
        const origins = new Map();
        for (const part of baseParts) {
            if (targets.has(part.id)) {
                origins.set(part.id, { x: part.x, y: part.y });
            }
        }
        this.#move = { characterId, baseParts, parts: baseParts, origins, delta: { dx: 0, dy: 0 }, duplicated: duplicate };
        this.#notify();
        return true;
    }

    /**
     * 引いている間の並びを、始めの位置から `delta` だけずらして作り直し、通知する。中身は書かない（保存も履歴も出ない）。
     * @param {{dx: number, dy: number}} delta - 始めの位置からのずれ（加工は呼び出し側。ここでは丸めない）
     * @returns {boolean} 動かしている途中だったか
     */
    previewPartMove(delta) {
        if (this.#move === null) {
            return false;
        }
        this.#move.delta = { dx: delta.dx, dy: delta.dy };
        this.#move.parts = applyPartOffsets(this.#move.baseParts, this.#move.origins, this.#move.delta);
        this.#notify();
        return true;
    }

    /**
     * 動かすのを終える（離したとき・中断したときの1回）。引く間の並びを中身へ書き、1件として記録する。
     * 動かず複製もしなかったときは書かず記録しない。
     * @returns {boolean} 中身を書いて記録したか（動かしていない・動かなかった・開いているキャラクターが無いときは `false`）
     */
    endPartMove() {
        const move = this.#move;
        if (move === null) {
            return false;
        }
        this.#move = null;
        const document = this.#characterLibrary.getOpenDocument();
        const state = this.#characterLibrary.getState();
        const moved = move.delta.dx !== 0 || move.delta.dy !== 0;
        if (document === null || state.openCharacterId !== move.characterId || (!moved && !move.duplicated)) {
            this.#historyManager.commitEdit();
            this.#notify();
            return false;
        }
        this.#characterLibrary.updateOpenDocument(this.#withSyncedNames({ ...document, parts: move.parts }));
        const recorded = this.#historyManager.commitEdit();
        this.#notify();
        return recorded;
    }

    /**
     * パーツを変形し始める（引き始め）。`beginEdit` して前の状態（中身と選択）を取り、引き始めの並びを控える。
     * 対象が今の並びに無い・受け付けない（動かしている／変形している途中を含む）ときは何もせず `false`。
     * @param {ReadonlyArray<string>} ids - 変形するパーツの識別子
     * @returns {boolean} 始めたか
     */
    beginPartTransform(ids) {
        const characterId = this.canPlace();
        const document = this.#characterLibrary.getOpenDocument();
        if (characterId === null || document === null || !Array.isArray(ids)) {
            return false;
        }
        const current = Array.isArray(document.parts) ? document.parts : [];
        const targets = new Set(ids);
        if (!current.some((part) => targets.has(part.id))) {
            return false;
        }
        this.#historyManager.beginEdit();
        this.#transform = { characterId, baseParts: current, parts: current };
        this.#notify();
        return true;
    }

    /**
     * 引いている間の並びを、引き始めの並びへ `changes` を当てて作り直し、通知する。中身は書かない（保存も履歴も出ない）。
     * 形の持ち主は `core/CharacterPartTransformRules` の `PartTransformChange`（表の都合で型参照しない）。
     * @param {ReadonlyArray<{id: string, values: Object}>} changes - 当てる値（計算済み。引き始めの並びに対する全体の値）
     * @returns {boolean} 変形している途中だったか
     */
    previewPartTransform(changes) {
        if (this.#transform === null) {
            return false;
        }
        this.#transform.parts = applyPartTransformValues(this.#transform.baseParts, changes) ?? this.#transform.baseParts;
        this.#notify();
        return true;
    }

    /**
     * 変形を終える（離したとき）。引く間の並びを中身へ書き、1件として記録する。変わらなかったときは書かず記録しない。
     * @returns {boolean} 中身を書いて記録したか（変形していない・変わらなかった・開いているキャラクターが替わったときは `false`）
     */
    endPartTransform() {
        const transform = this.#transform;
        if (transform === null) {
            return false;
        }
        this.#transform = null;
        const document = this.#characterLibrary.getOpenDocument();
        const state = this.#characterLibrary.getState();
        if (document === null || state.openCharacterId !== transform.characterId || transform.parts === transform.baseParts) {
            this.#historyManager.commitEdit();
            this.#notify();
            return false;
        }
        this.#characterLibrary.updateOpenDocument({ ...document, parts: transform.parts });
        const recorded = this.#historyManager.commitEdit();
        this.#notify();
        return recorded;
    }

    /**
     * 変形を中断する（`Esc`・フォーカスが外れた・ツールの切り替え）。中身は書かず、引き始めに戻して通知する（記録しない）。
     * @returns {boolean} 変形していた途中だったか
     */
    cancelPartTransform() {
        if (this.#transform === null) {
            return false;
        }
        this.#transform = null;
        this.#historyManager.commitEdit();
        this.#notify();
        return true;
    }

    /**
     * 変形の値を1回で当てる（欄・反転。1件の取り消し。選択は変えない）。受け付けない・変わらないときは何もせず `false`。
     * 形の持ち主は `core/CharacterPartTransformRules` の `PartTransformChange`（表の都合で型参照しない）。
     * @param {ReadonlyArray<{id: string, values: Object}>} changes - 当てる値（計算済み）
     * @returns {boolean} 当てたか
     */
    applyTransformValues(changes) {
        return this.#commitParts((parts) => applyPartTransformValues(parts, changes));
    }

    /**
     * パーツを動かしている途中か。
     * @returns {boolean}
     */
    isMoving() {
        return this.#move !== null;
    }

    /**
     * 選んでいて表示しているパーツを矢印キーで動かす（1件の取り消し。続けて同じ対象なら1件にまとまる。選択は変えない）。
     * 動かす対象が無い・受け付けない・ずれが0のときは何もせず `false`。
     * @param {{dx: number, dy: number}} delta - 動かす量
     * @returns {boolean} 動かしたか
     */
    nudgeSelected(delta) {
        if (this.canPlace() === null || (delta.dx === 0 && delta.dy === 0)) {
            return false;
        }
        const document = this.#characterLibrary.getOpenDocument();
        if (document === null) {
            return false;
        }
        const current = Array.isArray(document.parts) ? document.parts : [];
        const ids = listMovablePartIds(current, this.#selection.getSelectedIds());
        if (ids.length === 0) {
            return false;
        }
        const targets = new Set(ids);
        const origins = new Map(current.filter((part) => targets.has(part.id)).map((part) => [part.id, { x: part.x, y: part.y }]));
        this.#historyManager.beginEdit();
        this.#characterLibrary.updateOpenDocument({ ...document, parts: applyPartOffsets(current, origins, delta) });
        this.#historyManager.commitEdit(buildPartNudgeGroupKey(ids));
        this.#notify();
        return true;
    }

    /**
     * メニューの押せる・押せないの材料を返す。受け付けないときは全部偽。
     * キー名は `ShapeOrderOperation` の値と同じ。
     * `canFlip` は、選んでいて表示しているパーツがあるか（反転できるか）。
     * @returns {{hasSelection: boolean, canFlip: boolean, canReorder: {bringToFront: boolean, bringForward: boolean, sendBackward: boolean, sendToBack: boolean}}}
     */
    describeEditState() {
        const canReorder = {
            bringToFront: this.canReorderSelected('bringToFront'),
            bringForward: this.canReorderSelected('bringForward'),
            sendBackward: this.canReorderSelected('sendBackward'),
            sendToBack: this.canReorderSelected('sendToBack')
        };
        const hasSelection = this.canPlace() !== null && this.#selection.getSelectedIds().length > 0;
        const canFlip = this.canPlace() !== null && listMovablePartIds(this.getParts(), this.#selection.getSelectedIds()).length > 0;
        return { hasSelection, canFlip, canReorder };
    }

    /**
     * 取り消す。ブラウザ標準の `Ctrl`＋`Z` などを起こさないため、常に `true` を返す。
     * 動かしている間・変形している間は何もしない。
     * @returns {boolean} 常に `true`
     */
    undo() {
        if (this.#move !== null || this.#transform !== null) {
            return true;
        }
        this.#historyManager.undo();
        return true;
    }

    /**
     * やり直す。ブラウザ標準の `Ctrl`＋`Y` などを起こさないため、常に `true` を返す。
     * 動かしている間・変形している間は何もしない。
     * @returns {boolean} 常に `true`
     */
    redo() {
        if (this.#move !== null || this.#transform !== null) {
            return true;
        }
        this.#historyManager.redo();
        return true;
    }

    /**
     * 履歴のためのスナップショットを返す（`HistoryManager` の `capture`）。
     * `HistoryManager` が取得した物を凍結するので、メモリの中身そのものではなく複製を返す。
     * 選択（`selectedIds`・`selectedCharacterAnchorId`）は `selection` の写し。
     * @returns {{document: (Object|null), selectedIds: string[], selectedCharacterAnchorId: (string|null)}} 開いているキャラクターが無ければ `document` は `null`
     */
    capture() {
        const document = this.#characterLibrary.getOpenDocument();
        return {
            document: document === null ? null : structuredClone(document),
            selectedIds: this.#selection.getSelectedIds(),
            selectedCharacterAnchorId: this.#selection.getSelectedCharacterAnchorId()
        };
    }

    /**
     * 履歴のスナップショットを開いているキャラクターへ適用する（`HistoryManager` の `restore`）。
     * 複製してから、名前の控えを今の一覧に合わせて中身を替え、スナップショットの選択（アンカーを選んでいて戻した中身にそのアンカーがあればアンカー、そうでなければ今あるパーツだけ）を選び、通知する。
     * @param {{document: (Object|null), selectedIds?: string[], selectedCharacterAnchorId?: (string|null)}} snapshot - 適用するスナップショット
     * @returns {boolean} 適用したか（開いているキャラクターが無い・`document` が `null` なら `false`）
     */
    restore(snapshot) {
        if (this.#characterLibrary.getOpenDocument() === null || !snapshot || snapshot.document === null || snapshot.document === undefined) {
            return false;
        }
        const document = structuredClone(snapshot.document);
        const restored = this.#withSyncedNames(document);
        this.#characterLibrary.updateOpenDocument(restored);
        const existing = new Set(Array.isArray(restored.parts) ? restored.parts.map((part) => part.id) : []);
        const selectedCharacterAnchorId = snapshot.selectedCharacterAnchorId;
        const anchors = Array.isArray(restored.anchors) ? restored.anchors : [];
        if (typeof selectedCharacterAnchorId === 'string' && anchors.some((anchor) => anchor.id === selectedCharacterAnchorId)) {
            this.#selection.setSelectedCharacterAnchorId(selectedCharacterAnchorId);
        } else {
            const selectedIds = Array.isArray(snapshot.selectedIds) ? snapshot.selectedIds : [];
            this.#selection.setSelectedIds(selectedIds.filter((id) => existing.has(id)));
        }
        this.#notify();
        return true;
    }

    /**
     * `characterLibrary.onChange` のたびに呼ぶ。開いているキャラクターの識別子が前と違えば履歴を空にして通知する
     * （キャラクターを切り替えると履歴は空。モードの切り替えでは残る）。続けて名前の控えを合わせる。
     * @returns {void}
     */
    handleLibraryChange() {
        const openId = this.#characterLibrary.getState().openCharacterId;
        if (openId !== this.#lastOpenCharacterId) {
            this.#lastOpenCharacterId = openId;
            this.#move = null;
            this.#transform = null;
            this.#selection.reset();
            this.#historyManager.clear();
            this.#notify();
        }
        this.syncCanvasNames();
    }

    /**
     * 全キャラクターのパーツの元のキャンバスの名前の控えを、一覧の今の名前に合わせて書き直す（`canvasLibrary.onChange` のたびにも呼ぶ）。
     * 一覧が読み込み中なら何もしない。履歴には積まない。開いているキャラクターの中身が替わったら通知する。
     * @returns {void}
     */
    syncCanvasNames() {
        const canvasState = this.#readCanvasState();
        if (canvasState.loading) {
            return;
        }
        const openChanged = this.#characterLibrary.reviseDocuments((document) => this.#withSyncedNames(document, canvasState));
        if (openChanged) {
            this.#notify();
        }
    }

    /**
     * 新しいパーツの識別子を、呼ぶたびに1つ発行する関数を作る。これまでにこの関数が出した物とは重ならない（識別子の形式はこのクラスに閉じる）。
     * 使い手は、ファイルから読んだパーツの識別子を求める `CharacterImporter`。絵が無いパーツの「どのキャンバスも指さない `canvasId`」にも使ってよい：
     * パーツの識別子とキャンバスの識別子は採る所も形も別で重ならず、つなぐ判定（`linkMissingParts`）は一覧にその識別子があるかだけを見るため。
     * 今のパーツとの重なりは見ない（呼ぶ側が新しいキャラクターの中身に使う）。
     * @returns {() => string} 新しい識別子を発行する関数
     */
    createPartIdIssuer() {
        return this.#createIdIssuer([]);
    }

    /**
     * 開いているキャラクターの中身が外から入れ替わったとき（ファイルからの上書き）に呼ぶ。
     * キャラクターを替えたときと同じく、引いている途中・選択・履歴を捨てて通知する（入れ替え前の中身へ取り消せないようにする）。
     * @returns {void}
     */
    handleDocumentReplaced() {
        this.#move = null;
        this.#transform = null;
        this.#selection.reset();
        this.#historyManager.clear();
        this.#notify();
    }

    /**
     * 元のキャンバスが一覧（全プロジェクト）に無い（絵が無い）パーツを、開いているプロジェクトの同じ名前のキャンバスへつなぐ。
     * 履歴に積まない（`syncCanvasNames` と同じ扱い。取り消しの1件にしない）。変わったら中身を書いて通知し、前後の中身を返す。
     * 受け付けない（`canPlace()` が `null`）・開いている中身が無い・一覧が読み込み中・つなぐパーツが無いときは何もせず `null`
     * （つなぐパーツが無いときは `projectCanvases` を呼ばない）。
     * @param {Object} args
     * @param {() => Array<{id: string, name: string}>} args.projectCanvases - 開いているプロジェクトのキャンバス（一覧の行の並び）を求める関数（要るときだけ呼ぶ）
     * @param {(name: string) => string} args.toNameKey - 名前を比べる元へ直す関数
     * @returns {{characterId: string, before: Object, after: Object}|null} つないだときの、開いているキャラクターの識別子と前後の中身
     */
    linkMissingParts({ projectCanvases, toNameKey }) {
        const characterId = this.canPlace();
        const document = this.#characterLibrary.getOpenDocument();
        const canvasState = this.#readCanvasState();
        if (characterId === null || document === null || canvasState.loading || !Array.isArray(canvasState.canvases) || !Array.isArray(document.parts)) {
            return null;
        }
        const canvasIds = new Set(canvasState.canvases.map((canvas) => canvas.id));
        if (!document.parts.some((part) => !canvasIds.has(part.canvasId))) {
            return null;
        }
        const linked = linkMissingParts({ parts: document.parts, canvasIds, projectCanvases: projectCanvases(), toNameKey });
        if (linked === document.parts) {
            return null;
        }
        const after = { ...document, parts: linked };
        this.#characterLibrary.updateOpenDocument(after);
        this.#notify();
        return { characterId, before: document, after };
    }

    /**
     * 開いているキャラクターの中身が替わった・履歴が空になったときの通知を登録する。
     * @param {Function} listener - 登録するリスナー（関数以外は無視する）
     * @returns {void}
     */
    onChange(listener) {
        if (typeof listener === 'function') {
            this.#listeners.push(listener);
        }
    }

    /**
     * 並びを変える変更の共通の手順。受け付けない・`compute` が `null`（変わらない）なら何も書かず `false`。
     * 受け付けたら `beginEdit` → 中身の更新と選択の更新 → `commitEdit` → 通知。
     * @param {(parts: Array<Object>) => (Array<Object>|null)} compute - 新しい並びを求める（変わらないときは `null`）
     * @param {() => void} [select] - 中身を更新した後に呼ぶ選択の更新
     * @param {(document: Object) => (Array<Object>|null)} [reviseCharacterAnchors] - 同じ1件で書くアンカーの並びを、更新前の中身から求める（変えないときは `null`）
     * @returns {boolean} 変えたか
     */
    #commitParts(compute, select, reviseCharacterAnchors) {
        if (this.canPlace() === null) {
            return false;
        }
        const document = this.#characterLibrary.getOpenDocument();
        if (document === null) {
            return false;
        }
        const next = compute(Array.isArray(document.parts) ? document.parts : []);
        if (next === null) {
            return false;
        }
        const anchors = reviseCharacterAnchors ? reviseCharacterAnchors(document) : null;
        this.#historyManager.beginEdit();
        this.#characterLibrary.updateOpenDocument(anchors === null ? { ...document, parts: next } : { ...document, parts: next, anchors });
        if (select) {
            select();
        }
        this.#historyManager.commitEdit();
        this.#notify();
        return true;
    }

    /**
     * 中身のパーツの名前の控えを、一覧の今の名前に合わせた中身を返す。変わらない・一覧が読み込み中・並びが無いときは同じ中身を返す。
     * @param {Object} document - キャラクターの中身（書き換えない）
     * @param {{loading: boolean, canvases: Array<{id: string, name: string}>}} [canvasState] - 一覧の状態（省略時は今の状態）
     * @returns {Object}
     */
    #withSyncedNames(document, canvasState = this.#readCanvasState()) {
        if (canvasState.loading || !Array.isArray(document.parts) || !Array.isArray(canvasState.canvases)) {
            return document;
        }
        const synced = syncPartCanvasNames(document.parts, canvasState.canvases);
        return synced === document.parts ? document : { ...document, parts: synced };
    }

    /**
     * 新しいパーツの識別子（`part-<Date.now()の36進>-<乱数8文字>`）を採番する。`usedIds` にある物とは重ならない。形式の知識は本メソッドに閉じる。
     * @param {Set<string>} usedIds - すでに使っている識別子
     * @returns {string}
     */
    #issuePartId(usedIds) {
        let id;
        do {
            const randomPart = Math.random().toString(36).slice(2).padEnd(PART_ID_RANDOM_LENGTH, '0').slice(0, PART_ID_RANDOM_LENGTH);
            id = `part-${Date.now().toString(36)}-${randomPart}`;
        } while (usedIds.has(id));
        return id;
    }

    /**
     * `parts` の識別子と、これまでに発行した識別子の両方と重ならない識別子を、呼ぶたびに1つ発行する関数を作る。
     * @param {Array<{id: string}>} parts - すでにあるパーツ
     * @returns {() => string} 新しい識別子を発行する関数
     */
    #createIdIssuer(parts) {
        const used = new Set(parts.map((part) => part.id));
        return () => {
            const id = this.#issuePartId(used);
            used.add(id);
            return id;
        };
    }

    /**
     * 登録されたすべてのリスナーへ通知する。リスナーごとに例外を捕捉して `console.warn` し、残りへの通知を続ける。
     * @returns {void}
     */
    #notify() {
        for (const listener of this.#listeners) {
            try {
                listener();
            } catch (error) {
                console.warn('CharacterPartEditor: 変更通知のリスナーで例外が発生しました。', error);
            }
        }
    }
}
