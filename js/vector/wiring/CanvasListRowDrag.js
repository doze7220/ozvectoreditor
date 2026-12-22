/**
 * 責務：キャンバスの一覧の行のドラッグ（移す）の進行（押下・しきい値・移動・離す・取りやめ・自動スクロールの毎フレーム）を担う。
 * 判定・計算は`ListDragRules`・`CanvasTreeRules`・注入された照会へ渡し、結果をパレット・注入された関数へ渡すだけ。キャンバスの図形・構成の状態・履歴は知らない。
 */
import { DragTracker } from '../../common/core/DragTracker.js';
import { ROW_DRAG_THRESHOLD_PX, resolveAutoScrollTop, resolveDraggedRowIds } from '../../common/core/ListDragRules.js';
import { canStartNodeDrag } from '../../common/edit/CanvasTreeRules.js';

/**
 * キャンバスの一覧の行のドラッグの進行。`DragTracker`を1つ持ち、始まってから終わる（離す・取りやめ）までの控えだけを持つ（保存しない）。
 * ほかのドラッグ（キャンバスの左ドラッグ・パン、図形の一覧の行のドラッグ、右のパネルの列の境目のドラッグ）の最中に行を押したときは、ドラッグを始めない
 * （`isOtherDragging()`を`CanvasTreeRules.canStartNodeDrag`の`isDragging`へ渡す。押下がドラッグにならないだけで、clickの扱いは今のまま）。
 * 逆に、行のドラッグ中は`window`のcaptureの`mousedown`を止めるので、ほかのドラッグは始まらない。
 * 動かさずに離せば今までどおりの押下（clickが届き、キャンバスを開く・開閉）。動かしたときは続くclickを抑止する（`suppressClick: 'whenMoved'`）。
 */
export class CanvasListRowDrag {
    /** @type {import('../palette/CanvasPalette.js').CanvasPalette} 一覧のUI部品（動かす行・落とし先の表示、箱の寸法、スクロール、ポインター下の行） */
    #palette;
    /** @type {() => Array<{id: string, ancestorIds: Array<string>, draggable: boolean}>} 今の見えている行の照会 */
    #getRows;
    /** @type {() => boolean} キャンバスの管理がロック中かの照会 */
    #isLocked;
    /** @type {() => boolean} ほかのドラッグの最中かの照会 */
    #isOtherDragging;
    /** @type {(draggedId: string, targetId: (string|null)) => (string|null)} 落とし先の入れ物の識別子の照会（落とせなければ`null`） */
    #resolveDropParent;
    /** @type {(id: string, parentId: string) => *} 行を落とし先へ移す */
    #applyMove;
    /** @type {DragTracker} クライアント座標で動くドラッグの進行 */
    #drag = new DragTracker((event) => ({ x: event.clientX, y: event.clientY }));
    /** @type {string|null} 押した行のid（押下から終わりまで） */
    #pressedId = null;
    /** @type {boolean} しきい値を超えて動き始めたか */
    #isStarted = false;
    /** @type {{x: number, y: number}|null} 最後のポインター位置（クライアント座標） */
    #pointer = null;
    /** @type {number|null} 自動スクロールの`requestAnimationFrame`のID */
    #frameId = null;
    /** @type {number|null} 前のフレームの時刻（ミリ秒）。まだ無ければ`null` */
    #lastFrameTime = null;

    /**
     * 配線の登録（`window`のcaptureの`mousedown`）を行う。
     * @param {Object} deps
     * @param {import('../palette/CanvasPalette.js').CanvasPalette} deps.palette - 一覧のUI部品
     * @param {() => Array<{id: string, ancestorIds: Array<string>, draggable: boolean}>} deps.getRows - 今の見えている行の照会（`canvasLibrary.getState().rows`）
     * @param {() => boolean} deps.isLocked - キャンバスの管理がロック中かの照会
     * @param {() => boolean} deps.isOtherDragging - ほかのドラッグの最中かの照会
     * @param {(draggedId: string, targetId: (string|null)) => (string|null)} deps.resolveDropParent - 落とし先の入れ物の識別子の照会
     * @param {(id: string, parentId: string) => *} deps.applyMove - 行を落とし先へ移す
     */
    constructor({ palette, getRows, isLocked, isOtherDragging, resolveDropParent, applyMove }) {
        this.#palette = palette;
        this.#getRows = getRows;
        this.#isLocked = isLocked;
        this.#isOtherDragging = isOtherDragging;
        this.#resolveDropParent = resolveDropParent;
        this.#applyMove = applyMove;
        // 行のドラッグ中は、キャンバスの中ボタンのパン等を始めさせない（InputTrackerへ状態を足さないため、ここで止める。ItemListRowDragと同じ）
        window.addEventListener('mousedown', (event) => {
            if (!this.#drag.isActive()) return;
            event.preventDefault();
            event.stopPropagation();
        }, true);
    }

    /**
     * 行の押下を受ける。先にclick抑止の残りを消し、始めてよければドラッグの待ち受けを始める。
     * 始めてよいかは`canStartNodeDrag`（左ボタン・修飾キーなし・ロック中でない・ほかのドラッグ中でない・`draggable`の行）。
     * @param {string} id - 押した行のid
     * @param {MouseEvent} event - `mousedown`のイベント
     * @returns {void}
     */
    press(id, event) {
        this.#drag.clearSuppressedClick();
        const row = this.#getRows().find((candidate) => candidate.id === id);
        const canStart = canStartNodeDrag({
            button: event.button,
            hasModifier: Boolean(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey),
            isDragging: this.#isOtherDragging(),
            isLocked: this.#isLocked(),
            draggable: row !== undefined && row.draggable === true
        });
        if (!canStart) return;
        this.#pressedId = id;
        const began = this.#drag.begin(event, {
            onStart: () => this.#handleStart(),
            onMove: (moveEvent) => this.#handleMove(moveEvent),
            onEnd: (endEvent) => this.#handleEnd(endEvent),
            onCancel: () => this.#cleanup()
        }, { threshold: ROW_DRAG_THRESHOLD_PX, suppressClick: 'whenMoved' });
        if (!began) this.#pressedId = null;
    }

    /**
     * ドラッグを取りやめる（始まる前の押下中を含む）。離したときのclickは1回無視する。
     * @returns {boolean} 取りやめる対象があったら真
     */
    cancel() {
        const wasActive = this.#drag.isActive();
        this.#drag.cancel({ suppressClick: true });
        return wasActive;
    }

    /**
     * 押下から（しきい値以前を含む）ドラッグ中か。
     * @returns {boolean}
     */
    isActive() {
        return this.#drag.isActive();
    }

    /**
     * 終わった直後のclickを無視すべきなら、抑止を解いて真を返す。
     * @returns {boolean}
     */
    consumeSuppressedClick() {
        return this.#drag.consumeSuppressedClick();
    }

    /**
     * しきい値を超えたときの処理。押した行が今もあれば、動かす行とその中の行をうすくし、自動スクロールを始める。
     * @returns {void}
     */
    #handleStart() {
        const pressedId = this.#pressedId;
        const rows = this.#getRows();
        if (pressedId === null || !rows.some((row) => row.id === pressedId)) {
            this.#drag.cancel();
            return;
        }
        this.#isStarted = true;
        this.#palette.setDraggedRows(resolveDraggedRowIds({ rows, draggedIds: [pressedId] }));
        this.#lastFrameTime = null;
        this.#frameId = requestAnimationFrame((time) => this.#handleFrame(time));
    }

    /**
     * 動くたびの処理。ポインター位置を控え、落とし先の表示を引き直す。
     * @param {MouseEvent} event - `mousemove`のイベント
     * @returns {void}
     */
    #handleMove(event) {
        if (!this.#isStarted) return;
        this.#pointer = { x: event.clientX, y: event.clientY };
        this.#updateDropTarget();
    }

    /**
     * 離したときの処理。始まっていなければ何もしない（続くclickはそのまま届く。抑止しない）。
     * 後始末の後、離した位置で落とし先を求め直し、`null`でなければ移す。
     * @param {MouseEvent} event - 解放とみなしたイベント
     * @returns {void}
     */
    #handleEnd(event) {
        const pressedId = this.#pressedId;
        const wasStarted = this.#isStarted;
        this.#cleanup();
        if (!wasStarted || pressedId === null) return;
        const parentId = this.#resolveParentAt(pressedId, event.clientX, event.clientY);
        if (parentId !== null) this.#applyMove(pressedId, parentId);
    }

    /**
     * 自動スクロールの毎フレーム。経過時間から量を求めてスクロールし、落とし先の表示を引き直して次のフレームを予約する。
     * @param {number} time - フレームの時刻（ミリ秒）
     * @returns {void}
     */
    #handleFrame(time) {
        if (!this.#isStarted) return;
        const elapsedMs = this.#lastFrameTime === null ? 0 : time - this.#lastFrameTime;
        this.#lastFrameTime = time;
        if (this.#pointer !== null) {
            const top = resolveAutoScrollTop({
                pointerX: this.#pointer.x,
                pointerY: this.#pointer.y,
                area: this.#palette.getListArea(),
                elapsedMs
            });
            if (top !== null) this.#palette.setScrollTop(top);
            this.#updateDropTarget();
        }
        this.#frameId = requestAnimationFrame((nextTime) => this.#handleFrame(nextTime));
    }

    /**
     * 最後のポインター位置から落とし先を求め、パレットへ表示する（落とせないなら消す）。
     * @returns {void}
     */
    #updateDropTarget() {
        if (!this.#isStarted || this.#pressedId === null || this.#pointer === null) return;
        this.#palette.showDropTarget(this.#resolveParentAt(this.#pressedId, this.#pointer.x, this.#pointer.y));
    }

    /**
     * 位置の下の行を求め、動かす行の落とし先の入れ物の識別子を照会する。
     * @param {string} draggedId - 動かす行のid
     * @param {number} clientX - ポインターのクライアントX
     * @param {number} clientY - ポインターのクライアントY
     * @returns {string|null} 落とし先の入れ物の識別子。行が無い・落とせないなら`null`
     */
    #resolveParentAt(draggedId, clientX, clientY) {
        const targetId = this.#palette.findRowIdAt(clientX, clientY);
        if (targetId === null) return null;
        return this.#resolveDropParent(draggedId, targetId);
    }

    /**
     * 表示・控え・`requestAnimationFrame`を消す。
     * @returns {void}
     */
    #cleanup() {
        if (this.#frameId !== null) cancelAnimationFrame(this.#frameId);
        this.#frameId = null;
        this.#lastFrameTime = null;
        const wasStarted = this.#isStarted;
        this.#isStarted = false;
        this.#pressedId = null;
        this.#pointer = null;
        if (wasStarted) {
            this.#palette.setDraggedRows([]);
            this.#palette.showDropTarget(null);
        }
    }
}
