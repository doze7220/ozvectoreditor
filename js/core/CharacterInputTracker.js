/**
 * 責務: キャラクターエディタのキャンバスの入力（画面の移動・ホイールのズーム・`Space`・ツールの選択・カーソルの形）を受け、`ViewTransform`へ伝える。パーツのダブルクリックを注入へ渡す。
 * パーツの選択・変形は持たない（後の作業でここへ足す）。ベクターの図形・`VectorModel`は知らない。
 */

import { OperationMode, InputState } from './InputModes.js';
import { DragTracker } from './DragTracker.js';
import { isTextInputElement, isSpaceYieldedElement } from './FocusKeyYieldRules.js';
import { isPanPress, resolveWheelZoomFactor, toCanvasScreenPoint } from './CanvasInputRules.js';
import { resolveCursorScene } from './CursorSceneRules.js';
import { resolveSceneCursor } from './CursorShapeRules.js';
import { findPartAt } from './CharacterPartRules.js';
import { isDoublePress } from './DoublePressRules.js';

/**
 * `setMode`が受ける操作モード（選択・キャンバス移動だけ）。ツールを足すときは`CharacterToolRules.js`の手順に合わせてここへ足す。
 * @type {ReadonlyArray<string>}
 */
const CHARACTER_OPERATION_MODES = Object.freeze([OperationMode.SELECT, OperationMode.PAN]);

/**
 * キャラクターエディタのキャンバスの入力の部品。`InputTracker`は使い回さない（`VectorModel`・図形・吸い付き・記録先を前提にしているため）。
 * 画面の移動・ホイール・`Space`の扱い（部品に譲る要素・`preventDefault`・繰り返し）は`InputTracker`と同じ決まり（`CanvasInputRules`・`FocusKeyYieldRules`）を使う。
 * 2つのモードの`Space`の取り合いは、`isActive`（今のモードの照会）が偽のとき`keydown`を何もせず返すことで止める。
 * `keyup`・`blur`は止めない（押したまま切り替えて切り替え先で離したとき、控えが残らないようにするため。離す側は控えを解くだけ）。
 * キャンバス要素の購読（`mousedown`・`wheel`）は、要素ごと隠れる（`visibility: hidden`）ので止めない。
 * ドラッグ（画面の移動）は`DragTracker`（閾値0）で、差分を`ViewTransform.panBy`へ渡す。
 * パーツのダブルクリック：画面の移動でない左の押下で`findPartAt`（当たりの規則）を引き、押下の記録を`isDoublePress`（`DoublePressRules`）で前の記録と比べ、真なら注入の`onPartDoublePress(hit)`を呼ぶ。
 * ブラウザの`dblclick`は使わない（名前のダブルクリックと同じ規則・同じ間と距離）。開く手順は持たない（注入先）。
 *
 * 後の作業でパーツの選択・変形を足すときの入口：`#handleMouseDown`の「画面の移動でない左の押下」の所（今はダブルクリックの判定だけ）から始める。
 */
export class CharacterInputTracker {
    /** @type {HTMLCanvasElement} */
    #canvas;

    /** @type {import('./ViewTransform.js').ViewTransform} */
    #viewTransform;

    /** @type {() => boolean} 今のモードがキャラクターエディタかを返す照会（`keydown`の`Space`だけが見る） */
    #isActive;

    /** @type {(scene: Object, baseCursor: string) => string} 場面と今の形からキャンバスへ当てるcursorの値を返す口 */
    #resolveCursorValue;

    /** @type {DragTracker} */
    #drag;

    /** @type {string} 今のツール（`OperationMode`の値。選択かキャンバス移動） */
    #mode = OperationMode.SELECT;

    /** @type {boolean} `Space`を押している間 */
    #isSpacePressed = false;

    /** @type {boolean} 画面の移動のドラッグ中 */
    #isPanning = false;

    /** @type {string|null} キャンバスへ最後に当てたcursorの値（要素から読み戻さず、前の値と違うときだけ当てる） */
    #appliedCursor = null;

    /** @type {Array<(mode: string) => void>} */
    #modeListeners = [];

    /** @type {() => Array<{id: string, canvasId: string, canvasName: string, visible: boolean, x: number, y: number}>} 今のパーツの並び。形の持ち主は`io/CharacterSerializer`の`CharacterPart`（表の都合で型参照しない） */
    #getParts;

    /** @type {(canvasId: string) => import('./CanvasArtRules.js').CanvasArt} */
    #resolveArt;

    /** @type {number} パーツの当たりの許容誤差（画面上のpx） */
    #hitTolerancePx;

    /** @type {(hit: import('./CharacterPartRules.js').PartHit) => void} */
    #onPartDoublePress;

    /** @type {import('./DoublePressRules.js').PressRecord|null} 直前のパーツの押下の記録（当たらなかった押下で捨てる） */
    #lastPartPress = null;

    /**
     * @param {HTMLCanvasElement} canvas キャラクターエディタのキャンバス要素（`#character-canvas`）
     * @param {import('./ViewTransform.js').ViewTransform} viewTransform キャラクターエディタの表示の変換
     * @param {Object} assist 注入の補助
     * @param {() => boolean} assist.isActive 今のモードがキャラクターエディタかを返す照会
     * @param {(scene: Object, baseCursor: string) => string} assist.resolveCursorValue 場面と形の表で得た今の形を渡し、キャンバスへ当てるcursorの値を返す口（絵があれば絵の値を前に付ける。無ければ今の形のまま）
     * @param {() => Array<{id: string, canvasId: string, canvasName: string, visible: boolean, x: number, y: number}>} [assist.getParts] 今のパーツの並び（後ろほど手前）。形の持ち主は`io/CharacterSerializer`の`CharacterPart`（表の都合で型参照しない）
     * @param {(canvasId: string) => import('./CanvasArtRules.js').CanvasArt} [assist.resolveArt] キャンバスの識別子から絵の控えを引く
     * @param {number} [assist.hitTolerancePx] パーツの当たりの許容誤差（画面上のpx）
     * @param {(hit: import('./CharacterPartRules.js').PartHit) => void} [assist.onPartDoublePress] パーツをダブルクリックしたときに呼ぶ口
     */
    constructor(canvas, viewTransform, { isActive, resolveCursorValue, getParts, resolveArt, hitTolerancePx, onPartDoublePress }) {
        this.#canvas = canvas;
        this.#viewTransform = viewTransform;
        this.#isActive = typeof isActive === 'function' ? isActive : () => true;
        this.#resolveCursorValue = typeof resolveCursorValue === 'function'
            ? resolveCursorValue
            : (scene, baseCursor) => baseCursor;
        this.#getParts = typeof getParts === 'function' ? getParts : () => [];
        this.#resolveArt = typeof resolveArt === 'function' ? resolveArt : null;
        this.#hitTolerancePx = Number.isFinite(hitTolerancePx) ? hitTolerancePx : 0;
        this.#onPartDoublePress = typeof onPartDoublePress === 'function' ? onPartDoublePress : () => {};

        this.#drag = new DragTracker((event) => this.getScreenCoordinate(event));

        this.#canvas.addEventListener('mousedown', this.#handleMouseDown.bind(this));
        // preventDefault()でページスクロール・ブラウザズームを抑止するため、passive: falseで購読する
        this.#canvas.addEventListener('wheel', this.#handleWheel.bind(this), { passive: false });
        document.addEventListener('keydown', this.#handleKeyDown.bind(this));
        document.addEventListener('keyup', this.#handleKeyUp.bind(this));
        // タブ切替等でkeyupを取りこぼした場合に、スペース押下状態を残留させない（ドラッグの中断はDragTracker自身のblur購読が担う）
        window.addEventListener('blur', this.#handleWindowBlur.bind(this));

        this.refreshCursor();
    }

    // ---- 公開API ----

    /**
     * 今のツールを返す。
     * @returns {string} `OperationMode.SELECT`か`OperationMode.PAN`
     */
    getMode() {
        return this.#mode;
    }

    /**
     * ツールを替える。選択・キャンバス移動以外の値は警告して何もしない。ドラッグ（画面の移動）中なら中断してから替える。
     * 同じツールの再指定は、中断とカーソルの当て直しだけを行い、通知しない。替わったときだけ`onModeChange`のコールバックを呼ぶ。
     * @param {string} mode `OperationMode`の値（選択・キャンバス移動）
     */
    setMode(mode) {
        if (!CHARACTER_OPERATION_MODES.includes(mode)) {
            console.warn(`CharacterInputTracker.setMode: 未知のツールのため無視します: ${mode}`);
            return;
        }

        this.#drag.cancel();

        const changed = mode !== this.#mode;
        this.#mode = mode;
        this.refreshCursor();

        if (changed) {
            this.#notifyModeChange();
        }
    }

    /**
     * ドラッグ（画面の移動）中か。モードの切り替えの受理（`canSwitchEditorMode`）が見る。
     * @returns {boolean}
     */
    isDragging() {
        return this.#drag.isActive();
    }

    /**
     * マウスイベントから、キャンバス左上基準のスクリーン座標（CSSピクセル）を返す（`CanvasInputRules.toCanvasScreenPoint`）。
     * @param {{clientX: number, clientY: number}} event
     * @returns {{x: number, y: number}}
     */
    getScreenCoordinate(event) {
        return toCanvasScreenPoint(this.#canvas, event);
    }

    /**
     * 今の場面（画面の移動中・`Space`押下中・キャンバス移動のツール・それ以外）からカーソルの形を決め、前に当てた値と違うときだけキャンバス要素へ当てる。
     * 場面の条件も形の表も本クラスは持たず、`CursorSceneRules`・`CursorShapeRules`の結果を、注入の`resolveCursorValue`（絵の値）へ渡して得た値を当てるだけ。
     * カーソルの絵の読み込みの完了などで外から当て直すときにも呼ぶ。
     */
    refreshCursor() {
        const scene = resolveCursorScene({
            isPanning: this.#isPanning,
            isSpacePressed: this.#isSpacePressed,
            isLeftDragState: false,
            mode: this.#mode,
            state: InputState.IDLE,
            tool: null,
            isPickingShape: () => false,
            press: null,
            underlayTarget: null,
            fillAction: null,
            lineClick: null,
            hasLeftLastPoint: false,
            drag: null,
            heldScene: null,
        });
        const cursor = this.#resolveCursorValue(scene, resolveSceneCursor(scene));
        if (cursor !== this.#appliedCursor) {
            this.#canvas.style.cursor = cursor;
            this.#appliedCursor = cursor;
        }
    }

    /**
     * ツールが替わったときに呼ぶコールバックを登録する。
     * @param {(mode: string) => void} callback 新しいツール（`OperationMode`の値）を受けて呼ばれる
     */
    onModeChange(callback) {
        this.#modeListeners.push(callback);
    }

    // ---- 購読のハンドラ ----

    /**
     * mousedownのハンドラ。中ボタンは`preventDefault`して画面の移動を始める。
     * 左ボタンは`isPanPress`（`Space`押下中かキャンバス移動のツール）のときだけ画面の移動を始める。
     * 画面の移動でない左の押下（選択のツール）は、パーツのダブルクリックを注入（`onPartDoublePress`）へ渡す。選択・変形は持たない（後の作業でここから始める）。
     * @param {MouseEvent} event
     */
    #handleMouseDown(event) {
        if (event.button === 1) {
            event.preventDefault();
            if (!this.#drag.isActive()) {
                this.#beginPan(event);
            }
            return;
        }

        if (this.#drag.isActive()) {
            return;
        }

        if (isPanPress({ button: event.button, isSpacePressed: this.#isSpacePressed, mode: this.#mode })) {
            this.#beginPan(event);
            return;
        }

        // ここが「画面の移動でない左の押下」。パーツの選択・変形は後の作業でここへ足す。
        if (event.button === 0) {
            this.#handlePartPress(event);
        }
    }

    /**
     * 画面の移動でない左の押下で、パーツに当たったか調べ、前の押下とダブルクリックなら注入の`onPartDoublePress`へ渡す。
     * 当たらなければ記録を捨てる。ダブルクリックと判ったら記録を捨ててから呼ぶ（3回目の押下を新しい1回目にするため）。
     * @param {MouseEvent} event
     */
    #handlePartPress(event) {
        if (this.#resolveArt === null) {
            return;
        }
        const screen = this.getScreenCoordinate(event);
        const hit = findPartAt({
            parts: this.#getParts(),
            resolveArt: this.#resolveArt,
            point: this.#viewTransform.screenToWorld(screen.x, screen.y),
            viewScale: this.#viewTransform.getScale(),
            tolerancePx: this.#hitTolerancePx,
        });
        if (hit === null) {
            this.#lastPartPress = null;
            return;
        }
        const current = { id: hit.partId, time: event.timeStamp, x: event.clientX, y: event.clientY };
        if (isDoublePress(this.#lastPartPress, current)) {
            this.#lastPartPress = null;
            this.#onPartDoublePress(hit);
            return;
        }
        this.#lastPartPress = current;
    }

    /**
     * wheelのハンドラ。ページスクロール・ブラウザズームを抑止し、カーソル位置を中心にズームする（向きと刻みは`resolveWheelZoomFactor`）。
     * ツール・ドラッグ中かによらず常に有効。
     * @param {WheelEvent} event
     */
    #handleWheel(event) {
        event.preventDefault();

        const factor = resolveWheelZoomFactor(event.deltaY);
        if (factor === null) {
            return;
        }

        const { x, y } = this.getScreenCoordinate(event);
        this.#viewTransform.zoomAt(x, y, factor);
    }

    /**
     * keydownのハンドラ。`Space`だけを解釈する。今のモードでなければ（`isActive()`が偽）何もしない（`preventDefault`もしない）。
     * テキスト入力中・`Space`を部品に譲る要素（`FocusKeyYieldRules`）にフォーカスがあるときも何もしない。
     * それ以外は`preventDefault`し、初回の押下だけ控えを立ててカーソルを当て直す（キーの繰り返しでは二重に変えない）。
     * @param {KeyboardEvent} event
     */
    #handleKeyDown(event) {
        if (event.code !== 'Space') {
            return;
        }
        if (!this.#isActive()) {
            return;
        }
        if (isTextInputElement(document.activeElement) || isSpaceYieldedElement(document.activeElement)) {
            return;
        }

        event.preventDefault();

        if (this.#isSpacePressed) {
            return;
        }
        this.#isSpacePressed = true;
        this.refreshCursor();
    }

    /**
     * keyupのハンドラ。`Space`の解放で控えを解き、カーソルを当て直す（今のモードかによらず。止めない理由はクラスのJSDoc）。
     * テキスト入力中・`Space`を部品に譲る要素でなければ`preventDefault`する（フォーカス中のボタンの誤クリックの抑止）。
     * 画面の移動のドラッグ中に離しても、ドラッグはマウスボタンを離すまで続く。
     * @param {KeyboardEvent} event
     */
    #handleKeyUp(event) {
        if (event.code !== 'Space') {
            return;
        }

        if (!isTextInputElement(document.activeElement) && !isSpaceYieldedElement(document.activeElement)) {
            event.preventDefault();
        }

        this.#isSpacePressed = false;
        this.refreshCursor();
    }

    /**
     * windowのblurのハンドラ。keyupを取りこぼしても`Space`の控えが残らないよう解き、カーソルを当て直す
     * （画面の移動のドラッグの中断は`DragTracker`のblur購読が担う）。
     */
    #handleWindowBlur() {
        this.#isSpacePressed = false;
        this.refreshCursor();
    }

    // ---- 画面の移動 ----

    /**
     * 画面の移動のドラッグを始める。`DragTracker`を閾値0・click抑止`'always'`で開始し、追従では現在位置と直前位置の差分を`ViewTransform.panBy`へ渡す。
     * 既にドラッグ中で開始できなかったときは何もしない。
     * @param {MouseEvent} event 開始したmousedown
     */
    #beginPan(event) {
        const started = this.#drag.begin(
            event,
            {
                onMove: (e, screen, prevScreen) =>
                    this.#viewTransform.panBy(screen.x - prevScreen.x, screen.y - prevScreen.y),
                onEnd: () => this.#finishPan(),
                onCancel: () => this.#finishPan(),
            },
            { threshold: 0, suppressClick: 'always' },
        );
        if (!started) {
            return;
        }

        this.#isPanning = true;
        this.refreshCursor();
    }

    /**
     * 画面の移動の終了処理（`DragTracker`の解放・中断から呼ばれる）。控えを解き、カーソルを当て直す。
     */
    #finishPan() {
        this.#isPanning = false;
        this.refreshCursor();
    }

    /**
     * 登録された`onModeChange`のコールバックを呼ぶ。1件の例外で残りを止めない。
     */
    #notifyModeChange() {
        for (const listener of this.#modeListeners) {
            try {
                listener(this.#mode);
            } catch (error) {
                console.warn('CharacterInputTracker: リスナーでエラーが発生しました', error);
            }
        }
    }
}
