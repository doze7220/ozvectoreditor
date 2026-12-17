/**
 * 責務：開いているキャラクターのパーツの照会と変更の手順（置く・取り消し・やり直し・履歴の取得と適用・キャンバスの名前の控えの合わせ）を担う。
 * 中身の保存は `CharacterLibrary`、履歴の積み方は `HistoryManager`（注入）に任せ、DOM・`core/`・`io/` を import しない（import は `CharacterCanvasRules` だけ）。
 */
import { syncPartCanvasNames } from './CharacterCanvasRules.js';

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
 *   - 開いているキャラクターの識別子が変わったら履歴を空にする（`handleLibraryChange`）。モードの切り替えでは空にしない。
 *   - 名前の控えの書き直し（`syncCanvasNames`）は履歴に積まない。
 *
 * ■ 通知
 *   - `CharacterLibrary.updateOpenDocument` は通知しないので、描き直しのきっかけはこのクラスの `onChange` に置く（中身が替わった・履歴が空になったとき）。
 *
 * ■ パーツの値
 *   - キーと既定の値は注入の `createPart`（`io/CharacterSerializer` の `createPart`）だけが決める。このクラスは並びの付け足し（`{...doc, parts}`）だけを行う。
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
     */
    constructor({ characterLibrary, historyManager, createPart, readCanvasState }) {
        this.#characterLibrary = characterLibrary;
        this.#historyManager = historyManager;
        this.#createPart = createPart;
        this.#readCanvasState = readCanvasState;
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
        this.#historyManager.commitEdit();
        this.#notify();
        return true;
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
     * @returns {{document: (Object|null), selectedIds: string[]}} 開いているキャラクターが無ければ `document` は `null`
     */
    capture() {
        const document = this.#characterLibrary.getOpenDocument();
        return { document: document === null ? null : structuredClone(document), selectedIds: [] };
    }

    /**
     * 履歴のスナップショットを開いているキャラクターへ適用する（`HistoryManager` の `restore`）。
     * 複製してから、名前の控えを今の一覧に合わせて中身を替え、通知する。
     * @param {{document: (Object|null)}} snapshot - 適用するスナップショット
     * @returns {boolean} 適用したか（開いているキャラクターが無い・`document` が `null` なら `false`）
     */
    restore(snapshot) {
        if (this.#characterLibrary.getOpenDocument() === null || !snapshot || snapshot.document === null || snapshot.document === undefined) {
            return false;
        }
        const document = structuredClone(snapshot.document);
        this.#characterLibrary.updateOpenDocument(this.#withSyncedNames(document));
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
