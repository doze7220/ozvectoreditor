/**
 * 責務: キャラクターエディタがパーツとして描くキャンバスごとの絵の控え（描く単位・外枠・読み込みの状態）を、1つのキャンバスにつき1つだけ持つ表示専用の状態のクラス。
 * 保存・履歴に入れず、読み出しと外枠の求め方は注入で受ける（DOM・保存先に触れない）。
 */

import { buildCanvasArt, LOADING_ART, MISSING_ART } from './CanvasArtRules.js';

/**
 * キャンバスの識別子ごとの絵の控え（`CanvasArt`）を持つ。保存・履歴に入れない表示専用の値。
 *
 * 決まり:
 *  - 1つのキャンバスにつき控えは1つ（同じキャンバスを何回置いても `resolve` の読み出しは1回）。
 *  - 作り直すきっかけは3つ。①キャラクターエディタへ入ったとき（`handleModeChange(true)` で全部捨てる）、
 *    ②キャンバスの一覧が変わったとき（`syncCanvases`。一覧から消えた物を捨てる・読み込み中）、③初めて `resolve` で引いたとき。
 *    ①で足りるのは、キャンバスの絵が変わるのはベクターエディタにいる間だけで、直してから戻ると①で読み直すため。
 *  - 開いているキャンバスは `readCanvasDocument` を使わず `getOpenItems()` から組み立てる
 *    （保存先の記録は画面より古いことがある。`CanvasLibrary` の `readCanvasDocument` の JSDoc の決まり）。
 *  - 読み出しの結果は、始めたときの世代（`handleModeChange(true)` で進む）と、その識別子の読み出しの札が今も同じときだけ使う。違えば捨てる。
 */
export class CanvasArtCache {
    /** @type {function(string): Promise<({ok: boolean, items: Array<Object>}|null)>} */
    #readCanvasDocument;
    /** @type {function(): Array<Object>} */
    #getOpenItems;
    /** @type {function(Array<Object>): ({minX: number, minY: number, maxX: number, maxY: number}|null)} */
    #measureShapesBounds;
    /** @type {function(Array<Object>): ({minX: number, minY: number, maxX: number, maxY: number}|null)} */
    #measureShapesGeometryBounds;
    /** @type {Map<string, Object>} キャンバスの識別子 → 絵の控え（読み込み中は `LOADING_ART`） */
    #arts = new Map();
    /** @type {Map<string, Object>} 読み出し中の識別子 → その読み出しの札 */
    #pending = new Map();
    /** @type {boolean} */
    #isListLoading = true;
    /** @type {string|null} */
    #openCanvasId = null;
    /** @type {Set<string>} */
    #canvasIds = new Set();
    /** @type {number} */
    #generation = 0;
    /** @type {Array<function(): void>} */
    #listeners = [];

    /**
     * @param {Object} deps 依存
     * @param {function(string): Promise<({ok: boolean, items: Array<Object>}|null)>} deps.readCanvasDocument
     *   キャンバスの記録の読み出し（`canvasLibrary.readCanvasDocument`）。戻り値の形の持ち主は `io/DocumentSerializer` の `deserialize` の結果（表の都合で型参照しない）
     * @param {function(): Array<Object>} deps.getOpenItems 開いているキャンバスの図形・フォルダの並び（`model.getItems()`）
     * @param {function(Array<Object>): ({minX: number, minY: number, maxX: number, maxY: number}|null)} deps.measureShapesBounds
     *   線を含む外枠を求める関数（`shapeExtentReader.getShapesBounds`）
     * @param {function(Array<Object>): ({minX: number, minY: number, maxX: number, maxY: number}|null)} deps.measureShapesGeometryBounds
     *   線を含まない外枠を求める関数（`shapeExtentReader.getShapesGeometryBounds`。選択の枠の元）
     */
    constructor({ readCanvasDocument, getOpenItems, measureShapesBounds, measureShapesGeometryBounds }) {
        this.#readCanvasDocument = readCanvasDocument;
        this.#getOpenItems = getOpenItems;
        this.#measureShapesBounds = measureShapesBounds;
        this.#measureShapesGeometryBounds = measureShapesGeometryBounds;
    }

    /**
     * キャンバスの一覧の状態を控える。控えにある識別子が一覧から消えたらその控え（と読み出しの札）を捨てる（次の `resolve` で `missing`）。
     * 読み込み中・開いているキャンバス・控えが変わったときは通知する。読み込み中の間は控えを捨てない。
     * @param {{loading: boolean, openCanvasId: (string|null), canvases: Array<{id: string}>}} canvasState `canvasLibrary.getState()` の結果
     * @returns {void}
     */
    syncCanvases(canvasState) {
        const isListLoading = canvasState.loading === true;
        const openCanvasId = canvasState.openCanvasId ?? null;
        const canvasIds = new Set(canvasState.canvases.map((canvas) => canvas.id));
        let changed = isListLoading !== this.#isListLoading || openCanvasId !== this.#openCanvasId;
        this.#isListLoading = isListLoading;
        this.#openCanvasId = openCanvasId;
        this.#canvasIds = canvasIds;
        if (!isListLoading) {
            for (const id of [...this.#arts.keys()]) {
                if (canvasIds.has(id)) continue;
                this.#arts.delete(id);
                this.#pending.delete(id);
                changed = true;
            }
        }
        if (changed) this.#notify();
    }

    /**
     * キャンバスの絵の控えを同期で返す。一覧が読み込み中なら `LOADING_ART`（控えない）、一覧に無ければ `MISSING_ART`、控えがあればそれ。
     * 開いているキャンバスは `getOpenItems()` から組み立てて控える（`readCanvasDocument` は使わない）。
     * ほかは `LOADING_ART` を控えて読み出しを始め、終わったら控えを替えて通知する。
     * @param {string} canvasId キャンバスの識別子
     * @returns {import('./CanvasArtRules.js').CanvasArt} 絵の控え
     */
    resolve(canvasId) {
        if (this.#isListLoading) return LOADING_ART;
        if (!this.#canvasIds.has(canvasId)) return MISSING_ART;
        const cached = this.#arts.get(canvasId);
        if (cached !== undefined) return cached;
        if (canvasId === this.#openCanvasId) {
            const art = this.#buildArt(this.#getOpenItems());
            this.#arts.set(canvasId, art);
            return art;
        }
        this.#arts.set(canvasId, LOADING_ART);
        this.#startRead(canvasId);
        return LOADING_ART;
    }

    /**
     * モードの切り替えを受ける。キャラクターエディタへ入ったとき（真）は控えを全部捨て、世代を1つ進めて通知する。偽では何もしない。
     * @param {boolean} isCharacterMode キャラクターエディタのモードか
     * @returns {void}
     */
    handleModeChange(isCharacterMode) {
        if (isCharacterMode !== true) return;
        this.#arts.clear();
        this.#pending.clear();
        this.#generation += 1;
        this.#notify();
    }

    /**
     * 控えが替わったときの通知を登録する（リスナーの例外は1件ずつ捕まえて `console.warn`）。
     * @param {function(): void} listener 通知先
     * @returns {void}
     */
    onChange(listener) {
        this.#listeners.push(listener);
    }

    /**
     * 図形の並びから控えを組み立てる。外枠を求められなければ読めない物として `MISSING_ART`。
     * @param {Array<Object>} items 図形・フォルダの並び
     * @returns {import('./CanvasArtRules.js').CanvasArt}
     */
    #buildArt(items) {
        try {
            return buildCanvasArt(items, this.#measureShapesBounds, this.#measureShapesGeometryBounds);
        } catch (error) {
            console.warn('CanvasArtCache: 絵の控えを組み立てられませんでした', error);
            return MISSING_ART;
        }
    }

    /**
     * 開いていないキャンバスの記録の読み出しを始め、終わったら控えを替えて通知する。
     * 世代か札が変わっていれば結果を捨てる。
     * @param {string} canvasId キャンバスの識別子
     * @returns {void}
     */
    #startRead(canvasId) {
        const generation = this.#generation;
        const token = {};
        this.#pending.set(canvasId, token);
        const finish = (art) => {
            if (generation !== this.#generation || this.#pending.get(canvasId) !== token) return;
            this.#pending.delete(canvasId);
            this.#arts.set(canvasId, art);
            this.#notify();
        };
        this.#readCanvasDocument(canvasId).then(
            (result) => {
                if (generation !== this.#generation || this.#pending.get(canvasId) !== token) return;
                if (result === null || result === undefined || result.ok !== true) {
                    finish(MISSING_ART);
                    return;
                }
                finish(this.#buildArt(result.items));
            },
            () => finish(MISSING_ART)
        );
    }

    /**
     * 登録された通知先を呼ぶ（例外は1件ずつ捕まえて `console.warn`）。
     * @returns {void}
     */
    #notify() {
        for (const listener of [...this.#listeners]) {
            try {
                listener();
            } catch (error) {
                console.warn('CanvasArtCache: 通知先でエラーが起きました', error);
            }
        }
    }
}
