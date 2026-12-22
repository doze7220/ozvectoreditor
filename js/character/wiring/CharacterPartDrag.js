/**
 * 責務：キャラクターエディタの「キャンバス」の一覧の行を画面へ引いて置く進行（押下・しきい値・薄い絵・離す・取りやめ）を担う。
 * 判定・計算は`CharacterPartRules`・注入された照会へ渡し、結果を注入された部品へ渡すだけ。パーツの値の形・履歴の積み方・一覧の木は知らない。
 */
import { DragTracker } from '../../common/core/DragTracker.js';
import { ROW_DRAG_THRESHOLD_PX } from '../../common/core/ListDragRules.js';
import { toCanvasScreenPoint } from '../../common/core/CanvasInputRules.js';
import { resolvePartDropPoint } from '../core/CharacterPartRules.js';

/**
 * 一覧の行を画面へ引いて置く進行。`DragTracker`を1つ持ち、始まってから終わる（離す・取りやめ）までの控えだけを持つ（保存しない）。
 * 置くパーツの並び（`editor.createPlacementParts`の戻り値・`view.setPlacementPreview`へ渡す値）は、中を読まずに渡すだけ。
 * 形の持ち主は`io/CharacterSerializer`の`CharacterPart`。表の都合で型参照しない（typedefを写さない）。
 *
 * 流れ（動かさずに離せば始まっていない扱いで、`click`が今のまま届く＝フォルダなら開閉する）：
 * - 行の押下（`mousedown`）：`clearSuppressedClick()`の後、始めてよいか。左ボタン・修飾キーなし・ほかのドラッグ中でない（`isOtherDragging()`）・
 *   `editor.canPlace()`が`null`でない・`link.listPlacementCanvases(nodeId)`が1つ以上。満たせば置くキャンバスの並びと`characterId`を控えて`DragTracker.begin`。満たさなければ何もしない。
 * - しきい値を超えた：`palette.setDraggedRow(nodeId)`（行を薄く）。続けて動かす処理。
 * - 動かす・画面の上（`document.elementFromPoint(clientX, clientY) === canvas`）：落とす位置を求め、`view.setPlacementPreview(editor.createPlacementParts(並び, 位置))`。`Ctrl`は動かしたときのイベントで読む。
 * - 動かす・画面の外：`view.setPlacementPreview(null)`。
 * - 離す・画面の上：後始末（行・薄い絵を戻す）の後、離したイベントで位置を求め直し、`editor.placeParts(characterId, editor.createPlacementParts(並び, 位置))`（1件の取り消し。押したときと開いているキャラクターが違えば置かない）。続く`click`は抑止。
 * - 離す・画面の外：後始末だけ（取りやめ）。続く`click`は抑止。
 * - `Esc`・フォーカスが外れる：`cancel()`・`DragTracker`の`blur`の購読で後始末だけ（取りやめ）。
 * - 引いている間は`window`のcaptureの`mousedown`を止めるので、ほかのドラッグは始まらない。キーは呼び出し側の`isDragging`（`isActive()`）で止まる。
 * 落とす位置の規則（スナップ・原点に合わせる・`Ctrl`）は`resolvePartDropPoint`だけ。ここで丸めない。
 */
export class CharacterPartDrag {
    /** @type {{setDraggedRow: function((string|null)): void}} 「キャンバス」の一覧のUI部品（動かす行を薄くする） */
    #palette;
    /** @type {HTMLCanvasElement} キャラクターエディタのキャンバス要素 */
    #canvas;
    /** @type {{screenToWorld: function(number, number): {x: number, y: number}, getScale: function(): number}} 表示の変換 */
    #viewTransform;
    /** @type {{getActiveStep: function(): *}} スナップの設定 */
    #unitSnapSettings;
    /** @type {{listPlacementCanvases: function(string): Array<{id: string, name: string}>}} 置くキャンバスの並びの照会（`CharacterCanvasLink`） */
    #link;
    /** @type {{canPlace: function(): (string|null), createPlacementParts: function(Array<{id: string, name: string}>, {x: number, y: number}): Array<Object>, placeParts: function(string, Array<Object>): boolean}} パーツの変更の手順（`CharacterPartEditor`。パーツの形の持ち主は`io/CharacterSerializer`の`CharacterPart`。表の都合で型参照しない） */
    #editor;
    /** @type {{setPlacementPreview: function((Array<Object>|null)): void}} 薄い絵の口（`CharacterViewWiring`） */
    #view;
    /** @type {() => boolean} ほかのドラッグの最中かの照会 */
    #isOtherDragging;
    /** @type {(event: MouseEvent) => boolean} `Ctrl`（スナップを止める修飾キー）が押されているかの照会 */
    #readCtrlModifier;
    /** @type {DragTracker} クライアント座標で動くドラッグの進行 */
    #drag = new DragTracker((event) => ({ x: event.clientX, y: event.clientY }));
    /** @type {string|null} 押した行のid（押下から終わりまで） */
    #pressedId = null;
    /** @type {Array<{id: string, name: string}>} 置くキャンバスの並び（置く順。押下のときに控える） */
    #canvases = [];
    /** @type {string|null} 押したときの開いているキャラクターの識別子 */
    #characterId = null;
    /** @type {boolean} しきい値を超えて動き始めたか */
    #isStarted = false;

    /**
     * 配線の登録（`window`のcaptureの`mousedown`）を行う。
     * @param {Object} deps
     * @param {{setDraggedRow: function((string|null)): void}} deps.palette 「キャンバス」の一覧のUI部品
     * @param {HTMLCanvasElement} deps.canvas キャラクターエディタのキャンバス要素
     * @param {Object} deps.viewTransform 表示の変換（`ViewTransform`。`screenToWorld`・`getScale`）
     * @param {Object} deps.unitSnapSettings スナップの設定（`UnitSnapSettings`。`getActiveStep`）
     * @param {Object} deps.link 一覧とのつなぎ（`CharacterCanvasLink`。`listPlacementCanvases`）
     * @param {Object} deps.editor パーツの変更の手順（`CharacterPartEditor`。`canPlace`・`createPlacementParts`・`placeParts`）
     * @param {Object} deps.view 薄い絵の口（`CharacterViewWiring`。`setPlacementPreview`）
     * @param {() => boolean} deps.isOtherDragging ほかのドラッグ（キャンバスのドラッグ（画面の移動・パーツを引く・範囲選択）・列の境目・パーツの一覧の行のドラッグ）の最中かの照会
     * @param {(event: MouseEvent) => boolean} deps.readCtrlModifier `Ctrl`が押されているかの照会
     */
    constructor({ palette, canvas, viewTransform, unitSnapSettings, link, editor, view, isOtherDragging, readCtrlModifier }) {
        this.#palette = palette;
        this.#canvas = canvas;
        this.#viewTransform = viewTransform;
        this.#unitSnapSettings = unitSnapSettings;
        this.#link = link;
        this.#editor = editor;
        this.#view = view;
        this.#isOtherDragging = isOtherDragging;
        this.#readCtrlModifier = readCtrlModifier;
        // 引いている間は、ほかのドラッグ（キャンバスの中ボタンのパン等）を始めさせない（CanvasListRowDragと同じ）
        window.addEventListener('mousedown', (event) => {
            if (!this.#drag.isActive()) return;
            event.preventDefault();
            event.stopPropagation();
        }, true);
    }

    /**
     * 行の押下を受ける。先にclick抑止の残りを消し、始めてよければドラッグの待ち受けを始める（条件はクラスのJSDoc）。
     * @param {string} nodeId 押した行のid（フォルダまたはキャンバス）
     * @param {MouseEvent} event `mousedown`のイベント
     * @returns {void}
     */
    press(nodeId, event) {
        this.#drag.clearSuppressedClick();
        if (event.button !== 0) return;
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        if (this.#isOtherDragging()) return;
        const characterId = this.#editor.canPlace();
        if (characterId === null) return;
        const canvases = this.#link.listPlacementCanvases(nodeId);
        if (canvases.length === 0) return;
        this.#pressedId = nodeId;
        this.#canvases = canvases;
        this.#characterId = characterId;
        const began = this.#drag.begin(event, {
            onStart: () => this.#handleStart(),
            onMove: (moveEvent) => this.#handleMove(moveEvent),
            onEnd: (endEvent) => this.#handleEnd(endEvent),
            onCancel: () => this.#cleanup()
        }, { threshold: ROW_DRAG_THRESHOLD_PX, suppressClick: 'whenMoved' });
        if (!began) this.#reset();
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
     * しきい値を超えたときの処理。押した行を薄くする。
     * @returns {void}
     */
    #handleStart() {
        if (this.#pressedId === null) {
            this.#drag.cancel();
            return;
        }
        this.#isStarted = true;
        this.#palette.setDraggedRow(this.#pressedId);
    }

    /**
     * 動くたびの処理。画面の上なら置かれる位置に薄い絵を出し、外なら薄い絵を消す。
     * @param {MouseEvent} event `mousemove`のイベント
     * @returns {void}
     */
    #handleMove(event) {
        if (!this.#isStarted) return;
        const point = this.#resolveDropPointAt(event);
        this.#view.setPlacementPreview(point === null ? null : this.#editor.createPlacementParts(this.#canvases, point));
    }

    /**
     * 離したときの処理。始まっていなければ何もしない（続くclickはそのまま届く）。
     * 後始末の後、画面の上なら離した位置で置く（押したときと開いているキャラクターが違えば`placeParts`が置かない）。外なら何もしない。
     * @param {MouseEvent} event 解放とみなしたイベント
     * @returns {void}
     */
    #handleEnd(event) {
        const wasStarted = this.#isStarted;
        const canvases = this.#canvases;
        const characterId = this.#characterId;
        this.#cleanup();
        if (!wasStarted || characterId === null) return;
        const point = this.#resolveDropPointAt(event);
        if (point === null) return;
        this.#editor.placeParts(characterId, this.#editor.createPlacementParts(canvases, point));
    }

    /**
     * イベントの位置が画面（キャンバス）の上なら、落とす位置を求める。
     * @param {MouseEvent} event
     * @returns {{x: number, y: number}|null} キャラクターの座標の落とす位置。画面の外なら`null`
     */
    #resolveDropPointAt(event) {
        if (document.elementFromPoint(event.clientX, event.clientY) !== this.#canvas) return null;
        const screen = toCanvasScreenPoint(this.#canvas, event);
        const world = this.#viewTransform.screenToWorld(screen.x, screen.y);
        return resolvePartDropPoint({
            world,
            viewScale: this.#viewTransform.getScale(),
            activeStep: this.#unitSnapSettings.getActiveStep(),
            ctrl: this.#readCtrlModifier(event)
        });
    }

    /**
     * 行・薄い絵を戻し、控えを消す。
     * @returns {void}
     */
    #cleanup() {
        const wasStarted = this.#isStarted;
        this.#reset();
        if (wasStarted) {
            this.#palette.setDraggedRow(null);
            this.#view.setPlacementPreview(null);
        }
    }

    /**
     * 控えを消す。
     * @returns {void}
     */
    #reset() {
        this.#isStarted = false;
        this.#pressedId = null;
        this.#canvases = [];
        this.#characterId = null;
    }
}
