/**
 * 責務: キャラクターエディタのパーツとキャラクターのアンカーの選択の表示の状態（選んでいるパーツの識別子・選んでいるアンカー（1つ）・
 * 一覧の `Shift` の起点・パーツとアンカーのホバー・範囲選択の矩形）を持ち、変わったときだけ通知する。
 * 保存・キャラクターの中身・履歴には入れない。何も import しない。
 */

/**
 * 範囲選択の矩形（対角2点。`CanvasManager` の `selectionRect` と同じ形。正規化はしない）。
 * @typedef {Object} PartMarqueeRect
 * @property {number} x1 1点目のX
 * @property {number} y1 1点目のY
 * @property {number} x2 2点目のX
 * @property {number} y2 2点目のY
 */

/**
 * 2つの矩形が同じ値か。
 * @param {PartMarqueeRect|null} a 片方
 * @param {PartMarqueeRect|null} b もう片方
 * @returns {boolean}
 */
function isSameRect(a, b) {
    if (a === null || b === null) return a === b;
    return a.x1 === b.x1 && a.y1 === b.y1 && a.x2 === b.x2 && a.y2 === b.y2;
}

/**
 * パーツとキャラクターのアンカーの選択の表示の状態。
 * - パーツとアンカーは同時に選ばない（1つの状態の中で守れば、パーツを選ぶ各所で外す呼び出しが散らばらないため）。
 *   守るのは `setSelectedIds`・`setSelectedCharacterAnchorId` だけ。呼ぶ側は外す処理を書かない。
 * - `getAnchorId`・`setAnchorId` は一覧の `Shift` の起点（パーツの行の起点）で、キャラクターのアンカーではない。
 * - 保存・キャラクターの中身に入れない（選択だけの変化は取り消しにも保存にも入らない）。
 * - 履歴のスナップショットの `selectedIds`・`selectedCharacterAnchorId` へ写す・戻すのは `CharacterPartEditor` の `capture`・`restore` だけ。
 * - 画面と一覧の選択はこの1つ（`CharacterEditorSetup` が1つ作って入力・手順・描画・一覧の配線へ注入する）。
 * - リスナーの例外は `console.warn` して残りを続ける。
 */
export class CharacterPartSelection {
    /** @type {string[]} 選んでいるパーツの識別子（重なりなし） */
    #selectedIds = [];
    /** @type {string|null} 選んでいるキャラクターのアンカー（1つだけ） */
    #selectedCharacterAnchorId = null;
    /** @type {string|null} ホバーのキャラクターのアンカー */
    #hoveredCharacterAnchorId = null;
    /** @type {string|null} 一覧の `Shift` の起点 */
    #anchorId = null;
    /** @type {string|null} ホバーのパーツ */
    #hoveredId = null;
    /** @type {PartMarqueeRect|null} 範囲選択の矩形 */
    #marqueeRect = null;
    /** @type {Array<function(): void>} 通知先 */
    #listeners = [];

    /**
     * 選んでいるパーツの識別子の写しを返す。
     * @returns {string[]}
     */
    getSelectedIds() {
        return [...this.#selectedIds];
    }

    /**
     * 識別子のパーツを選んでいるか。
     * @param {string} id パーツの識別子
     * @returns {boolean}
     */
    isSelected(id) {
        return this.#selectedIds.includes(id);
    }

    /**
     * 選ぶパーツを置き換える（重なりは最初の1つだけ残す）。パーツを選ぶ口なので、アンカーの選択も外す（`ids` が空でも外す）。
     * 変わったときだけ通知する。
     * @param {string[]} ids 選ぶパーツの識別子
     * @returns {boolean} 変わったか
     */
    setSelectedIds(ids) {
        const next = [...new Set(ids)];
        if (
            next.length === this.#selectedIds.length &&
            next.every((id, i) => id === this.#selectedIds[i]) &&
            this.#selectedCharacterAnchorId === null
        ) {
            return false;
        }
        this.#selectedIds = next;
        this.#selectedCharacterAnchorId = null;
        this.#notify();
        return true;
    }

    /**
     * 選んでいるキャラクターのアンカーの識別子を返す。
     * @returns {string|null}
     */
    getSelectedCharacterAnchorId() {
        return this.#selectedCharacterAnchorId;
    }

    /**
     * 識別子のキャラクターのアンカーを選んでいるか。
     * @param {string} id アンカーの識別子
     * @returns {boolean}
     */
    isCharacterAnchorSelected(id) {
        return this.#selectedCharacterAnchorId === id;
    }

    /**
     * 選ぶキャラクターのアンカーを決める。文字列ならそのアンカーを選びパーツの選択を空にする。`null` ならアンカーの選択を外すだけ。
     * 変わったときだけ通知する。
     * @param {string|null} id アンカーの識別子（外すときは `null`）
     * @returns {boolean} 変わったか
     */
    setSelectedCharacterAnchorId(id) {
        const next = typeof id === 'string' ? id : null;
        const clearsParts = next !== null && this.#selectedIds.length > 0;
        if (this.#selectedCharacterAnchorId === next && !clearsParts) {
            return false;
        }
        this.#selectedCharacterAnchorId = next;
        if (next !== null) {
            this.#selectedIds = [];
        }
        this.#notify();
        return true;
    }

    /**
     * ホバーのキャラクターのアンカーを返す。
     * @returns {string|null}
     */
    getHoveredCharacterAnchorId() {
        return this.#hoveredCharacterAnchorId;
    }

    /**
     * ホバーのキャラクターのアンカーを決める。変わったときだけ通知する。
     * @param {string|null} id アンカーの識別子（無ければ `null`）
     * @returns {void}
     */
    setHoveredCharacterAnchorId(id) {
        if (this.#hoveredCharacterAnchorId === id) return;
        this.#hoveredCharacterAnchorId = id;
        this.#notify();
    }

    /**
     * 一覧の `Shift` の起点を返す。
     * @returns {string|null}
     */
    getAnchorId() {
        return this.#anchorId;
    }

    /**
     * 一覧の `Shift` の起点を決める。変わったときだけ通知する。
     * @param {string|null} id パーツの識別子（無ければ `null`）
     * @returns {void}
     */
    setAnchorId(id) {
        if (this.#anchorId === id) return;
        this.#anchorId = id;
        this.#notify();
    }

    /**
     * ホバーのパーツを返す。
     * @returns {string|null}
     */
    getHoveredId() {
        return this.#hoveredId;
    }

    /**
     * ホバーのパーツを決める。変わったときだけ通知する。
     * @param {string|null} id パーツの識別子（無ければ `null`）
     * @returns {void}
     */
    setHoveredId(id) {
        if (this.#hoveredId === id) return;
        this.#hoveredId = id;
        this.#notify();
    }

    /**
     * 範囲選択の矩形の写しを返す。
     * @returns {PartMarqueeRect|null}
     */
    getMarqueeRect() {
        return this.#marqueeRect === null ? null : { ...this.#marqueeRect };
    }

    /**
     * 範囲選択の矩形を決める（消すときは `null`）。値が同じなら通知しない。
     * @param {PartMarqueeRect|null} rect 矩形
     * @returns {void}
     */
    setMarqueeRect(rect) {
        const next = rect === null ? null : { x1: rect.x1, y1: rect.y1, x2: rect.x2, y2: rect.y2 };
        if (isSameRect(this.#marqueeRect, next)) return;
        this.#marqueeRect = next;
        this.#notify();
    }

    /**
     * 全部を空にする。何か変わったときだけ1回通知する。
     * @returns {void}
     */
    reset() {
        if (
            this.#selectedIds.length === 0 &&
            this.#selectedCharacterAnchorId === null &&
            this.#hoveredCharacterAnchorId === null &&
            this.#anchorId === null &&
            this.#hoveredId === null &&
            this.#marqueeRect === null
        ) {
            return;
        }
        this.#selectedIds = [];
        this.#selectedCharacterAnchorId = null;
        this.#hoveredCharacterAnchorId = null;
        this.#anchorId = null;
        this.#hoveredId = null;
        this.#marqueeRect = null;
        this.#notify();
    }

    /**
     * 変化の通知先を登録する。
     * @param {function(): void} listener 通知先
     * @returns {void}
     */
    onChange(listener) {
        this.#listeners.push(listener);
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
                console.warn('CharacterPartSelection: 通知先でエラーが起きました', error);
            }
        }
    }
}
