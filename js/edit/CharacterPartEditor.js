/**
 * 責務：開いているキャラクターのパーツの照会と変更の手順（置く・複製・削除・重なり順・並びの適用・表示・名前・取り消し・やり直し・履歴の取得と適用（選択の写しと戻し）・キャンバスの名前の控えの合わせ）を担う。
 * 中身の保存は `CharacterLibrary`、履歴の積み方は `HistoryManager`（注入）に任せ、DOM・`core/`・`io/` を import しない（import は `CharacterCanvasRules`・`CharacterPartEditRules` だけ）。
 */
import { syncPartCanvasNames } from './CharacterCanvasRules.js';
import {
    insertPartDuplicates, removeParts, reorderParts, canReorderParts, applyPartOrder, togglePartVisible, renamePart
} from './CharacterPartEditRules.js';

/**
 * パーツの識別子の乱数部分の長さ。
 * @type {number}
 */
const PART_ID_RANDOM_LENGTH = 8;

/**
 * 開いているキャラクターのパーツの変更と履歴の手順クラス。`main.js` が1つだけ生成する。
 *
 * ■ 履歴
 *   - 履歴の積み方は `HistoryManager` の `beginEdit`・`commitEdit` だけ（ここで履歴の列を直接触らない）。
 *   - 注入される `historyManager` は、ベクターエディタの履歴とは別のインスタンス（`capture`・`restore` にこのクラスのものを渡して作る）。
 *   - `capture()` は開いている中身の複製を返す。`HistoryManager` は取得した物を再帰的に凍結するので、メモリの中身そのもの
 *     （`CharacterLibrary` が持ち、後で書き換えられる物）を渡さないため。`restore()` も複製してから `CharacterLibrary` へ渡す。
 *   - スナップショットの `selectedIds` は `capture()` が `selection.getSelectedIds()` から写し、`restore()` が中身を戻した後に、今あるパーツだけを選び直す
 *     （取り消すと変更の前に選んでいたパーツ、やり直すと変更の後に選んでいたパーツが選ばれる）。選択だけの変化は履歴にも保存にも入らない。
 *   - どの変更も、受け付けるなら `beginEdit` → 中身の更新と選択の更新 → `commitEdit` → 通知（変わらないときは何も書かず記録しない）。受け付けない（`canPlace()` が `null`）ときは何もせず `false`。
 *   - 開いているキャラクターの識別子が変わったら履歴を空にする（`handleLibraryChange`）。モードの切り替えでは空にしない。
 *   - 名前の控えの書き直し（`syncCanvasNames`）は履歴に積まない。
 *
 * ■ 通知
 *   - `CharacterLibrary.updateOpenDocument` は通知しないので、描き直しのきっかけはこのクラスの `onChange` に置く（中身が替わった・履歴が空になったとき）。
 *   - 選択の変化はこのクラスの `onChange` ではなく、注入された `CharacterPartSelection` の `onChange` で知らせる。
 *
 * ■ パーツの値
 *   - キーと既定の値は注入の `createPart`（`io/CharacterSerializer` の `createPart`）だけが決める。このクラスは `CharacterPartEditRules` が返した並びを中身へ当てる（`{...doc, parts}`）だけを行う（並び・値の変え方は持たない）。
 *     複製は元のパーツの写しに新しい `id`・位置を当てる（`insertPartDuplicates`。キーと既定の値は元のパーツのまま）。
 *   - パーツの形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない（読む項目だけを書く）。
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
     * @type {{getSelectedIds: () => string[], setSelectedIds: (ids: string[]) => boolean, reset: () => void}}
     */
    #selection;

    /**
     * 名前の整え方（`ItemAttributeRules.normalizeItemName`）。
     * @type {(value: *) => string}
     */
    #normalizeName;

    /**
     * 複製のずらし量（`ClipboardController` の `PASTE_OFFSET_STEP`）。
     * @type {number}
     */
    #duplicateOffset;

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
     * @param {Object} deps - 注入する依存
     * @param {Object} deps.characterLibrary - `CharacterLibrary`（`getState`・`getOpenDocument`・`updateOpenDocument`・`reviseDocuments`）
     * @param {Object} deps.historyManager - キャラクター専用の `HistoryManager`（ベクターエディタの物とは別のインスタンス）
     * @param {(source: {id: string, canvasId: string, canvasName: string, x: number, y: number}) => Object} deps.createPart - `CharacterSerializer.createPart`
     * @param {() => {loading: boolean, canvases: Array<{id: string, name: string}>}} deps.readCanvasState - `canvasLibrary.getState`
     * @param {Object} deps.selection - `CharacterPartSelection`（`getSelectedIds`・`setSelectedIds`・`reset`）
     * @param {(value: *) => string} deps.normalizeName - `ItemAttributeRules.normalizeItemName`
     * @param {number} deps.duplicateOffset - 複製のずらし量（`ClipboardController` の `PASTE_OFFSET_STEP`）
     */
    constructor({ characterLibrary, historyManager, createPart, readCanvasState, selection, normalizeName, duplicateOffset }) {
        this.#characterLibrary = characterLibrary;
        this.#historyManager = historyManager;
        this.#createPart = createPart;
        this.#readCanvasState = readCanvasState;
        this.#selection = selection;
        this.#normalizeName = normalizeName;
        this.#duplicateOffset = duplicateOffset;
    }

    /**
     * 開いているキャラクターのパーツの並び（後ろほど手前）を返す（読み取り用。書き換えない）。
     * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない。
     * @returns {Array<Object>} 開いているキャラクターが無い・並びが無いときは空の配列
     */
    getParts() {
        const document = this.#characterLibrary.getOpenDocument();
        return document !== null && Array.isArray(document.parts) ? document.parts : [];
    }

    /**
     * パーツを置けるか。読み込み中・処理中でなく、キャラクターを開いているときに、その識別子を返す。
     * @returns {string|null} 置けないときは `null`
     */
    canPlace() {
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
                const used = new Set(parts.map((part) => part.id));
                const result = insertPartDuplicates(parts, ids, () => {
                    const id = this.#issuePartId(used);
                    used.add(id);
                    return id;
                }, { dx: this.#duplicateOffset, dy: this.#duplicateOffset });
                if (result === null) return null;
                duplicateIds = result.duplicateIds;
                return result.parts;
            },
            () => this.#selection.setSelectedIds(duplicateIds)
        );
    }

    /**
     * 選んでいるパーツ全部（隠した物も）を消し、選択を空にする（1件の取り消し）。元のキャンバスには触れない。
     * @returns {boolean} 消したか
     */
    deleteSelected() {
        const ids = this.#selection.getSelectedIds();
        return this.#commitParts((parts) => removeParts(parts, ids), () => this.#selection.setSelectedIds([]));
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
     * メニューの押せる・押せないの材料を返す。受け付けないときは全部偽。
     * キー名は `ShapeOrderOperation` の値と同じ。
     * @returns {{hasSelection: boolean, canReorder: {bringToFront: boolean, bringForward: boolean, sendBackward: boolean, sendToBack: boolean}}}
     */
    describeEditState() {
        const canReorder = {
            bringToFront: this.canReorderSelected('bringToFront'),
            bringForward: this.canReorderSelected('bringForward'),
            sendBackward: this.canReorderSelected('sendBackward'),
            sendToBack: this.canReorderSelected('sendToBack')
        };
        const hasSelection = this.canPlace() !== null && this.#selection.getSelectedIds().length > 0;
        return { hasSelection, canReorder };
    }

    /**
     * 取り消す。ブラウザ標準の `Ctrl`＋`Z` などを起こさないため、常に `true` を返す。
     * @returns {boolean} 常に `true`
     */
    undo() {
        this.#historyManager.undo();
        return true;
    }

    /**
     * やり直す。ブラウザ標準の `Ctrl`＋`Y` などを起こさないため、常に `true` を返す。
     * @returns {boolean} 常に `true`
     */
    redo() {
        this.#historyManager.redo();
        return true;
    }

    /**
     * 履歴のためのスナップショットを返す（`HistoryManager` の `capture`）。
     * `HistoryManager` が取得した物を凍結するので、メモリの中身そのものではなく複製を返す。
     * 選択（`selectedIds`）は `selection.getSelectedIds()` の写し。
     * @returns {{document: (Object|null), selectedIds: string[]}} 開いているキャラクターが無ければ `document` は `null`
     */
    capture() {
        const document = this.#characterLibrary.getOpenDocument();
        return { document: document === null ? null : structuredClone(document), selectedIds: this.#selection.getSelectedIds() };
    }

    /**
     * 履歴のスナップショットを開いているキャラクターへ適用する（`HistoryManager` の `restore`）。
     * 複製してから、名前の控えを今の一覧に合わせて中身を替え、スナップショットの選択のうち今あるパーツだけを選び、通知する。
     * @param {{document: (Object|null), selectedIds?: string[]}} snapshot - 適用するスナップショット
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
        const selectedIds = Array.isArray(snapshot.selectedIds) ? snapshot.selectedIds : [];
        this.#selection.setSelectedIds(selectedIds.filter((id) => existing.has(id)));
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
     * @returns {boolean} 変えたか
     */
    #commitParts(compute, select) {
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
        this.#historyManager.beginEdit();
        this.#characterLibrary.updateOpenDocument({ ...document, parts: next });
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
