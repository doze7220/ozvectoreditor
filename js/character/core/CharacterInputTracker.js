/**
 * 責務: キャラクターエディタのキャンバスの入力（選ぶ・範囲選択・引いて動かす（`Alt`で複製）・外枠のハンドルと回転の範囲のドラッグ・アンカーの印と掴む所のドラッグ・反転・ホバー・カーソルの形・画面の移動・ホイールのズーム・`Space`・ツールの選択）を受け、`ViewTransform`・注入先へ伝える。
 * パーツのダブルクリックを注入へ渡す。変形の値の計算は`CharacterPartTransformRules`、並びの更新・履歴は注入先が持つ。ベクターの図形・`VectorModel`は知らない。
 */

import { OperationMode, CharacterOperationMode, InputState } from '../../common/core/InputModes.js';
import { DragTracker } from '../../common/core/DragTracker.js';
import { isTextInputElement, isSpaceYieldedElement } from '../../common/core/FocusKeyYieldRules.js';
import { isPanPress, resolveWheelZoomFactor, toCanvasScreenPoint } from '../../common/core/CanvasInputRules.js';
import { resolveCursorScene } from '../../common/core/CursorSceneRules.js';
import { resolveSceneCursor } from '../../common/core/CursorShapeRules.js';
import { findPartAt, findPartsInRect } from './CharacterPartRules.js';
import { isDoublePress } from '../../common/core/DoublePressRules.js';
import { resolveUserClickSelection, resolveMarqueeSelection, invertSelection } from '../../common/core/SelectionRules.js';
import { resolveCharacterSelectPressAction, resolvePartMoveDelta, listCanvasSelectablePartIds, pickSelectedParts } from './CharacterPartSelectRules.js';
import { resolveUnitSnapStep } from '../../common/core/UnitSnapRules.js';
import {
    collectPartTransformFrame, hitTestPartTransformFrame, orientPartCursorScene,
    resolvePartScaleDrag, resolvePartRotationDrag, resolvePartFlip,
} from './CharacterPartTransformRules.js';

/**
 * パーツを引く・範囲選択を始める移動量の閾値（スクリーンのCSSピクセル）。`InputTracker`の`DRAG_START_THRESHOLD`（3）と同じ値
 * （あちらは状態を持つクラスの中の非公開の定数なので、ここに同じ値を置く。変えるときは両方を合わせる）。画面の移動は閾値0。
 * @type {number}
 */
const PART_DRAG_THRESHOLD = 3;

/**
 * `setMode`が受ける操作モード（選択・キャンバス移動・アンカー）。ツールを足すときは`CharacterToolRules.js`の手順に合わせてここへ足す。
 * @type {ReadonlyArray<string>}
 */
const CHARACTER_OPERATION_MODES = Object.freeze([OperationMode.SELECT, OperationMode.PAN, CharacterOperationMode.CHARACTER_ANCHOR]);

/**
 * キャラクターエディタのキャンバスの入力の部品。`InputTracker`は使い回さない（`VectorModel`・図形・吸い付き・記録先を前提にしているため）。
 * 画面の移動・ホイール・`Space`の扱い（部品に譲る要素・`preventDefault`・繰り返し）は`InputTracker`と同じ決まり（`CanvasInputRules`・`FocusKeyYieldRules`）を使う。
 * 2つのモードの`Space`の取り合いは、`isActive`（今のモードの照会）が偽のとき`keydown`を何もせず返すことで止める。
 * `keyup`・`blur`は止めない（押したまま切り替えて切り替え先で離したとき、控えが残らないようにするため。離す側は控えを解くだけ）。
 * キャンバス要素の購読（`mousedown`・`wheel`）は、要素ごと隠れる（`visibility: hidden`）ので止めない。
 * ドラッグは`DragTracker`で、画面の移動は閾値0（差分を`ViewTransform.panBy`へ渡す）、パーツを引く・範囲選択は閾値3px（`PART_DRAG_THRESHOLD`・クリック抑止`'whenMoved'`）。
 * ドラッグは同時に1つだけで、押した時点で種類（画面の移動・パーツを引く・範囲選択・拡大縮小・回転）が決まる。
 * パーツのダブルクリック：画面の移動でない左の押下で`findPartAt`（当たりの規則）を引き、押下の記録を`isDoublePress`（`DoublePressRules`）で前の記録と比べ、真なら注入の`onPartDoublePress(hit)`を呼ぶ。
 * ブラウザの`dblclick`は使わない（名前のダブルクリックと同じ規則・同じ間と距離）。開く手順は持たない（注入先）。
 *
 * パーツの選ぶ・動かす・変形：選択のツールの左の押下で、アンカーの当たり（注入の`characterAnchorSelectTool.probe`）・変形の外枠（`collectPartTransformFrame`・`hitTestPartTransformFrame`）・`findPartAt`の当たりを集め、
 * `resolveCharacterSelectPressAction`（`CharacterPartSelectRules`。アンカーとパーツの間の順は規則が持つ）の結果の種類で振り分ける。アンカーなら`characterAnchorSelectTool`で引く準備をし、外枠のハンドル・回転の範囲なら変形のドラッグを始める
 * （どちらもダブルクリックの記録は捨てる）。それ以外はダブルクリックの判定の後、結果で動かす・範囲選択を始める。アンカーのドラッグは`characterAnchorSelectTool`の`start`・`follow`・`finish`・`cancel`を`DragTracker`の1つに乗せる（click抑止`'always'`）。
 * 選択の変化は`selection`を変えるだけで、履歴にも保存にも入れない。
 * 動かす手順（中身の更新・履歴）は注入の`beginPartMove`・`previewPartMove`・`endPartMove`、変形の手順は`beginPartTransform`・`previewPartTransform`・`endPartTransform`・`cancelPartTransform`、
 * 1回で当てる変更（反転）は`applyPartTransformValues`（持ち主はどれも`CharacterPartEditor`）。ホバーは`selection.setHoveredId`、範囲の矩形は`selection.setMarqueeRect`。
 * アンカーのツール：左の押下を、押した所・表示倍率・`Ctrl`にして注入の`placeCharacterAnchorAt`へ渡して終わる（置く値の計算・手順は注入先。選ぶ・引く・ダブルクリックの記録はしない）。
 * 変形のドラッグ：押した時点の外枠・対象の値の写し・ハンドル名／角・押した位置を控え、追従のたびに`resolvePartScaleDrag`・`resolvePartRotationDrag`の結果（押した時点の値から求めた後の値）を`previewPartTransform`へ渡す。
 * `Esc`・`blur`・ツールの切り替えでは`cancelPartTransform`（引き始めに戻し、記録しない）。
 */
export class CharacterInputTracker {
    /** @type {HTMLCanvasElement} */
    #canvas;

    /** @type {import('../../common/core/ViewTransform.js').ViewTransform} */
    #viewTransform;

    /** @type {() => boolean} 今のモードがキャラクターエディタかを返す照会（`keydown`の`Space`だけが見る） */
    #isActive;

    /** @type {(scene: Object, baseCursor: string) => string} 場面と今の形からキャンバスへ当てるcursorの値を返す口 */
    #resolveCursorValue;

    /** @type {DragTracker} */
    #drag;

    /** @type {string} 今のツール（`OperationMode`（選択・キャンバス移動）か`CharacterOperationMode`（アンカー）の値） */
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

    /** @type {import('../../common/core/DoublePressRules.js').PressRecord|null} 直前のパーツの押下の記録（当たらなかった押下で捨てる） */
    #lastPartPress = null;

    /** @type {import('./CharacterPartSelection.js').CharacterPartSelection} 選択の表示の状態（画面と一覧で共有する1つ） */
    #selection;

    /** @type {() => number|null} 今効いているスナップの刻み（`null`＝丸めない） */
    #getUnitSnapStep;

    /** @type {(event: MouseEvent) => boolean} イベントの`Ctrl`の有無を読む口（丸めを止める） */
    #readCtrlModifier;

    /** @type {(options: {duplicate: boolean}) => boolean} パーツを動かし始める口 */
    #beginPartMove;

    /** @type {(delta: {dx: number, dy: number}) => boolean} 引く間の並びを作り直す口 */
    #previewPartMove;

    /** @type {() => boolean} パーツを動かすのを終える口 */
    #endPartMove;

    /** @type {(press: {world: {x: number, y: number}, viewScale: number, ctrl: boolean}) => (boolean|void)} アンカーのツールの押下を渡す口 */
    #placeCharacterAnchorAt;

    /** @type {(ids: string[]) => boolean} 変形を始める口 */
    #beginPartTransform;

    /** @type {(changes: Array<{id: string, values: Object}>) => boolean} 引く間の並びを作り直す口（変形） */
    #previewPartTransform;

    /** @type {() => boolean} 変形を終える口（1件で確定） */
    #endPartTransform;

    /** @type {() => boolean} 変形を引き始めに戻す口（記録しない） */
    #cancelPartTransform;

    /** @type {(changes: Array<{id: string, values: Object}>) => boolean} 1回で値を当てる口（反転） */
    #applyPartTransformValues;

    /** @type {'move'|'marquee'|'scale'|'rotate'|'characterAnchor'|null} 左のドラッグの種類（押した時点で決まり、離す・中断で`null`へ戻る） */
    #dragKind = null;

    /** @type {import('./CharacterPartTransformRules.js').PartTransformFrame|null} 変形のドラッグの、押した時点の外枠 */
    #transformFrame = null;

    /** @type {Array<Object>} 変形のドラッグの、押した時点の対象のパーツの値の写し */
    #transformParts = [];

    /** @type {string|null} 拡大縮小で引いているハンドル名（向きの座標の名前） */
    #transformHandle = null;

    /** @type {string|null} 回転で押した角の名前 */
    #transformCorner = null;

    /** @type {{scaleX: number, scaleY: number}} 拡大縮小の直前の倍率（`resolvePartScaleDrag`の`previous`） */
    #transformPrevious = { scaleX: 1, scaleY: 1 };

    /** @type {number} 回転の直前の丸めない角度（`resolvePartRotationDrag`の`previousRaw`） */
    #transformPreviousRaw = 0;

    /** @type {number} 回転の今当てている角度（ラジアン） */
    #transformAngle = 0;

    /** @type {boolean} `beginPartTransform`が受け付けられたか（偽なら以後の移動で何もしない） */
    #transformBegun = false;

    /** @type {{x: number, y: number}|null} 押した位置（キャラクターの座標） */
    #pressWorld = null;

    /** @type {{x: number, y: number}|null} 押したパーツの位置（動かす量の丸めの基準点） */
    #pressReference = null;

    /** @type {boolean} 押した時点で`Alt`を押していたか（複製して動かす） */
    #pressDuplicate = false;

    /** @type {boolean} `beginPartMove`が受け付けられたか（偽なら以後の移動で何もしない） */
    #moveBegun = false;

    /** @type {import('./CharacterAnchorSelectTool.js').CharacterAnchorSelectTool|null} 選択のツールでのアンカーの押下・引く操作の部品（無ければアンカーを扱わない） */
    #characterAnchorSelectTool;

    /** @type {{kind: string, dragging: boolean, angle: number}|null} カーソル位置のアンカーの当たり（待機中のカーソルの形の材料） */
    #pointerCharacterAnchorTarget = null;

    /** @type {MouseEvent|null} 最後の追従のイベント（ドラッグ中のホイールのズームの後に求め直す） */
    #lastFollowEvent = null;

    /** @type {{action: ({type: string}|null), bodyId: string|null, duplicates: boolean, rotation: number}|null} カーソル位置で押したら起きること（待機中のカーソルの形の材料。`rotation`は当たった外枠の向き（度）。位置が不明なら`null`） */
    #pointerPress = null;

    /**
     * @param {HTMLCanvasElement} canvas キャラクターエディタのキャンバス要素（`#character-canvas`）
     * @param {import('../../common/core/ViewTransform.js').ViewTransform} viewTransform キャラクターエディタの表示の変換
     * @param {Object} assist 注入の補助
     * @param {() => boolean} assist.isActive 今のモードがキャラクターエディタかを返す照会
     * @param {(scene: Object, baseCursor: string) => string} assist.resolveCursorValue 場面と形の表で得た今の形を渡し、キャンバスへ当てるcursorの値を返す口（絵があれば絵の値を前に付ける。無ければ今の形のまま）
     * @param {() => Array<{id: string, canvasId: string, canvasName: string, visible: boolean, x: number, y: number}>} [assist.getParts] 今のパーツの並び（後ろほど手前）。形の持ち主は`io/CharacterSerializer`の`CharacterPart`（表の都合で型参照しない）
     * @param {(canvasId: string) => import('./CanvasArtRules.js').CanvasArt} [assist.resolveArt] キャンバスの識別子から絵の控えを引く
     * @param {number} [assist.hitTolerancePx] パーツの当たりの許容誤差（画面上のpx）
     * @param {(hit: import('./CharacterPartRules.js').PartHit) => void} [assist.onPartDoublePress] パーツをダブルクリックしたときに呼ぶ口
     * @param {import('./CharacterPartSelection.js').CharacterPartSelection} assist.selection 選択の表示の状態（選択の変化は履歴にも保存にも入れず、これを変えるだけ）
     * @param {() => (number|null)} [assist.getUnitSnapStep] 今効いているスナップの刻みの照会（`null`＝丸めない）
     * @param {(event: MouseEvent) => boolean} [assist.readCtrlModifier] イベントの`Ctrl`の有無を読む口（`hasCtrlModifier`は状態を持つクラスにあるので注入で受ける）
     * @param {(options: {duplicate: boolean}) => boolean} [assist.beginPartMove] パーツを動かし始める口（`CharacterPartEditor.beginPartMove`）
     * @param {(delta: {dx: number, dy: number}) => boolean} [assist.previewPartMove] 引く間の並びを作り直す口（`CharacterPartEditor.previewPartMove`）
     * @param {() => boolean} [assist.endPartMove] パーツを動かすのを終える口（`CharacterPartEditor.endPartMove`）
     * @param {(press: {world: {x: number, y: number}, viewScale: number, ctrl: boolean}) => (boolean|void)} [assist.placeCharacterAnchorAt] アンカーのツールの左の押下を渡す口（`CharacterAnchorTool.placeAt`。押した所・表示倍率・`Ctrl`だけを渡し、計算は持たない）
     * @param {(ids: string[]) => boolean} [assist.beginPartTransform] 変形を始める口（`CharacterPartEditor.beginPartTransform`）
     * @param {(changes: Array<{id: string, values: Object}>) => boolean} [assist.previewPartTransform] 引く間の並びを作り直す口（`CharacterPartEditor.previewPartTransform`）
     * @param {() => boolean} [assist.endPartTransform] 変形を終える口（`CharacterPartEditor.endPartTransform`）
     * @param {() => boolean} [assist.cancelPartTransform] 変形を引き始めに戻す口（`CharacterPartEditor.cancelPartTransform`）
     * @param {(changes: Array<{id: string, values: Object}>) => boolean} [assist.applyPartTransformValues] 1回で値を当てる口（`CharacterPartEditor.applyTransformValues`）
     * @param {import('./CharacterAnchorSelectTool.js').CharacterAnchorSelectTool|null} [assist.characterAnchorSelectTool] 選択のツールでのアンカーの押下・引く操作の部品（省くと`null`＝アンカーを扱わない）
     */
    constructor(canvas, viewTransform, {
        isActive, resolveCursorValue, getParts, resolveArt, hitTolerancePx, onPartDoublePress,
        selection, getUnitSnapStep, readCtrlModifier, beginPartMove, previewPartMove, endPartMove, placeCharacterAnchorAt,
        beginPartTransform, previewPartTransform, endPartTransform, cancelPartTransform, applyPartTransformValues,
        characterAnchorSelectTool,
    }) {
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
        this.#selection = selection;
        this.#getUnitSnapStep = typeof getUnitSnapStep === 'function' ? getUnitSnapStep : () => null;
        this.#readCtrlModifier = typeof readCtrlModifier === 'function' ? readCtrlModifier : () => false;
        this.#beginPartMove = typeof beginPartMove === 'function' ? beginPartMove : () => false;
        this.#previewPartMove = typeof previewPartMove === 'function' ? previewPartMove : () => false;
        this.#endPartMove = typeof endPartMove === 'function' ? endPartMove : () => false;
        this.#placeCharacterAnchorAt = typeof placeCharacterAnchorAt === 'function' ? placeCharacterAnchorAt : () => {};
        this.#beginPartTransform = typeof beginPartTransform === 'function' ? beginPartTransform : () => false;
        this.#previewPartTransform = typeof previewPartTransform === 'function' ? previewPartTransform : () => false;
        this.#endPartTransform = typeof endPartTransform === 'function' ? endPartTransform : () => false;
        this.#cancelPartTransform = typeof cancelPartTransform === 'function' ? cancelPartTransform : () => false;
        this.#applyPartTransformValues = typeof applyPartTransformValues === 'function' ? applyPartTransformValues : () => false;
        this.#characterAnchorSelectTool = characterAnchorSelectTool ?? null;

        this.#drag = new DragTracker((event) => this.getScreenCoordinate(event));

        this.#canvas.addEventListener('mousedown', this.#handleMouseDown.bind(this));
        this.#canvas.addEventListener('mousemove', this.#handleMouseMove.bind(this));
        this.#canvas.addEventListener('mouseleave', this.#handleMouseLeave.bind(this));
        this.#canvas.addEventListener('click', this.#handleClick.bind(this));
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
     * @returns {string} `OperationMode.SELECT`・`OperationMode.PAN`か`CharacterOperationMode.CHARACTER_ANCHOR`
     */
    getMode() {
        return this.#mode;
    }

    /**
     * ツールを替える。選択・キャンバス移動・アンカー以外の値は警告して何もしない。画面の移動・パーツを引く・範囲選択・拡大縮小・回転の途中なら中断してから替える
     * （パーツを引いているなら反映済みを残して1件、範囲は矩形を消すだけ、変形しているなら引き始めに戻す（記録しない）。中断の扱いは`#cancelLeftDrag`）。キャンバス移動のツールへ替えるとホバーを消す。
     * 同じツールの再指定は、中断とカーソルの当て直しだけを行い、通知しない。替わったときだけ`onModeChange`のコールバックを呼ぶ。
     * @param {string} mode `OperationMode`（選択・キャンバス移動）か`CharacterOperationMode`（アンカー）の値
     */
    setMode(mode) {
        if (!CHARACTER_OPERATION_MODES.includes(mode)) {
            console.warn(`CharacterInputTracker.setMode: 未知のツールのため無視します: ${mode}`);
            return;
        }

        this.#drag.cancel();

        const changed = mode !== this.#mode;
        this.#mode = mode;
        if (mode !== OperationMode.SELECT) {
            this.#clearPointer();
        }
        this.refreshCursor();

        if (changed) {
            this.#notifyModeChange();
        }
    }

    /**
     * ドラッグ（画面の移動・パーツを引く・範囲選択・拡大縮小・回転）中か（閾値以前を含む）。モードの切り替えの受理（`canSwitchEditorMode`）が見る。
     * @returns {boolean}
     */
    isDragging() {
        return this.#drag.isActive();
    }

    /**
     * パーツを引く・範囲選択・拡大縮小・回転の左のドラッグ中か（画面の移動は含まない）。座標の表示の丸めを`Ctrl`が止めるかの判定（`isReadoutSnapSuppressed`の`isLeftDragging`）へ渡す。
     * @returns {boolean}
     */
    isLeftDragging() {
        return this.#dragKind !== null;
    }

    /**
     * `Esc`で中断できるドラッグ（拡大縮小・回転・アンカーを引く。閾値以前を含む）中か。`main.js`の`characterShortcutActions.isCancelableDrag`が見る。
     * @returns {boolean}
     */
    isCancelableDrag() {
        return this.#isTransformKind(this.#dragKind) || this.#dragKind === 'characterAnchor';
    }

    /**
     * アンカーを引いている間（閾値以前を含む）なら中断する（引き始めに戻し、記録しない。離した後のclickは抑止する）。`main.js`の`cancel`の鎖が呼ぶ。
     * @returns {boolean} 中断したか（アンカーを引いている間でなければ`false`）
     */
    cancelCharacterAnchorDrag() {
        if (this.#dragKind !== 'characterAnchor') {
            return false;
        }
        this.#drag.cancel({ suppressClick: true });
        return true;
    }

    /**
     * 拡大縮小・回転のドラッグ中なら中断する（変形を始めていれば引き始めに戻し、記録しない。離した後のclickは抑止する）。
     * @returns {boolean} 中断したか（変形のドラッグ中でなければ`false`）
     */
    cancelTransformDrag() {
        if (!this.#isTransformKind(this.#dragKind)) {
            return false;
        }
        this.#drag.cancel({ suppressClick: true });
        return true;
    }

    /**
     * 複数のパーツを回している間（閾値を超えた後）の外枠の控え。描く側が`resolvePartTransformFrameView`へ渡す。
     * @returns {import('../../common/core/RotationRules.js').RotationDragView|null} 回している間だけ。ほかは`null`
     */
    getRotationDragView() {
        const frame = this.#transformFrame;
        if (this.#dragKind !== 'rotate' || !this.#transformBegun || frame === null || frame.kind !== 'multi') {
            return null;
        }
        return { frame: frame.frame, center: { x: frame.pivot.x, y: frame.pivot.y }, angle: this.#transformAngle };
    }

    /**
     * 選んでいて表示しているパーツを反転する（1枚は元のキャンバスの原点、複数は全体の外枠の中心が軸。計算は`resolvePartFlip`）。
     * ドラッグ中は何もしない。
     * @param {string} axis 反転の軸（`PART_FLIP_AXIS`の値）
     * @returns {boolean} 反転して当てたか
     */
    flipSelection(axis) {
        if (this.#resolveArt === null || this.#drag.isActive()) {
            return false;
        }
        const changes = resolvePartFlip({
            parts: this.#pickSelectedParts(),
            resolveArt: this.#resolveArt,
            viewScale: this.#viewTransform.getScale(),
            axis,
        });
        if (changes === null) {
            return false;
        }
        return this.#applyPartTransformValues(changes) === true;
    }

    /**
     * 画面で選べるパーツ（表示している物）をすべて選ぶ。選択の変化は履歴にも保存にも入れない。
     * @returns {void}
     */
    selectAll() {
        this.#selection.setSelectedIds(listCanvasSelectablePartIds(this.#getParts()));
    }

    /**
     * 選択を反転する（表示しているパーツのうち、選んでいない物を選ぶ）。選択の変化は履歴にも保存にも入れない。
     * @returns {void}
     */
    invertSelection() {
        this.#selection.setSelectedIds(
            invertSelection(listCanvasSelectablePartIds(this.#getParts()), this.#selection.getSelectedIds()),
        );
    }

    /**
     * 選択を解除する（選んでいるパーツ・アンカー。`setSelectedIds`がアンカーの選択も外す）。
     * @returns {boolean} 選んでいて解除したか（何も選んでいなければ`false`）
     */
    clearSelection() {
        if (this.#selection.getSelectedIds().length === 0 && this.#selection.getSelectedCharacterAnchorId() === null) {
            return false;
        }
        this.#selection.setSelectedIds([]);
        return true;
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
     * 今の場面（画面の移動中・`Space`押下中・キャンバス移動のツール・選択のツール）からカーソルの形を決め、前に当てた値と違うときだけキャンバス要素へ当てる。
     * 場面の条件も形の表も本クラスは持たず、`CursorSceneRules`・`CursorShapeRules`の結果を、注入の`resolveCursorValue`（絵の値）へ渡して得た値を当てるだけ。
     * 選択のツールの待機中はカーソル位置で押したら起きること（`resolvePartPressAction`の結果。ベクターエディタの押下の表と同じ形）を、ドラッグ中は引いている種類の状態（`MOVING_SELECTION`・`MARQUEE_SELECTING`・`SCALING_SELECTION`・`ROTATING_SELECTION`）を渡す。
     * 得た場面は`orientPartCursorScene`で外枠の向き（待機中はカーソル位置の外枠、ドラッグ中は押した時点の外枠）に合わせて直してから形・絵の値を求める。
     * `Alt`だけを押した・離したときは次の`mousemove`で替わる（キーの購読を足さない）。
     * カーソルの絵の読み込みの完了などで外から当て直すときにも呼ぶ。
     */
    refreshCursor() {
        const scene = resolveCursorScene({
            isPanning: this.#isPanning,
            isSpacePressed: this.#isSpacePressed,
            isLeftDragState: this.#dragKind !== null,
            mode: this.#mode,
            state: this.#resolveCursorState(),
            tool: null,
            isPickingShape: () => false,
            press: this.#resolveCursorPress(),
            underlayTarget: null,
            characterAnchorTarget: this.#resolveCharacterAnchorCursorTarget(),
            fillAction: null,
            lineClick: null,
            hasLeftLastPoint: false,
            drag: this.#dragKind === null ? null : {
                handle: this.#dragKind === 'scale' ? this.#transformHandle : null,
                corner: this.#dragKind === 'rotate' ? this.#transformCorner : null,
                angle: this.#dragKind === 'rotate' ? this.#transformAngle : 0,
                underlayTarget: null,
                duplicates: this.#dragKind === 'move' && this.#pressDuplicate,
                converts: false,
                joins: false,
            },
            heldScene: null,
        });
        const oriented = orientPartCursorScene(scene, this.#resolveCursorRotation());
        const cursor = this.#resolveCursorValue(oriented, resolveSceneCursor(oriented));
        if (cursor !== this.#appliedCursor) {
            this.#canvas.style.cursor = cursor;
            this.#appliedCursor = cursor;
        }
    }

    /**
     * ツールが替わったときに呼ぶコールバックを登録する。
     * @param {(mode: string) => void} callback 新しいツール（`OperationMode`か`CharacterOperationMode`の値）を受けて呼ばれる
     */
    onModeChange(callback) {
        this.#modeListeners.push(callback);
    }

    // ---- 購読のハンドラ ----

    /**
     * mousedownのハンドラ。中ボタンは`preventDefault`して画面の移動を始める。
     * 左ボタンは`isPanPress`（`Space`押下中かキャンバス移動のツール）のときだけ画面の移動を始める。
     * 判定の順（上ほど優先）：中ボタン → 画面の移動を始める（ドラッグ中なら何もしない）→ ドラッグ中なら何もしない → 画面の移動の押下（`isPanPress`）→
     * 左でアンカーのツール（`CharacterOperationMode.CHARACTER_ANCHOR`）なら、ここで止める（パーツを選ぶ・引くことはしない）。押した所・表示倍率・`Ctrl`を注入の`placeCharacterAnchorAt`へ渡して終わる。
     * 左：アンカーの当たり・変形の外枠・パーツの当たり（`findPartAt`。選んでいるパーツの輪郭が先）を集め、押下の表（`resolveCharacterSelectPressAction`。順は規則が持つ）の結果で振り分ける（`#handlePartPress`）。
     * 結果が`characterAnchor`ならアンカーを引く準備、`scaleSelection`・`rotateSelection`なら変形のドラッグを始め（どちらもダブルクリックの記録は捨てる）、それ以外はダブルクリック（真なら開いて終わる）の後、`moveSelection`なら（選んでいないパーツで`Shift`なしならそれだけを選んで）引く、`marquee`なら範囲選択を始め、`null`は何もしない（離した後のclickで決まる）。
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

        // アンカーのツールの左の押下は、パーツの選ぶ・引く（下の振り分け）へ渡さず、置く口へ渡して終わる（ダブルクリックの記録・選択・ドラッグは扱わない）。
        if (event.button === 0 && this.#mode === CharacterOperationMode.CHARACTER_ANCHOR) {
            this.#placeCharacterAnchorAt({
                world: this.#toWorld(event),
                viewScale: this.#viewTransform.getScale(),
                ctrl: this.#readCtrlModifier(event),
            });
            return;
        }

        // ここが「画面の移動でない左の押下」。外枠 → 当たり → ダブルクリック → 押下の表の順。
        if (event.button === 0) {
            this.#handlePartPress(event);
        }
    }

    /**
     * 画面の移動でない左の押下の本体。⓪当たり（アンカー・変形の外枠・`findPartAt`のパーツ）を集めて`resolveCharacterSelectPressAction`へ渡す（外枠に当たっても`findPartAt`を呼ぶ。外枠・アンカーが勝つので使われない）。
     * 結果が`characterAnchor`なら、ダブルクリックの記録を捨て、`characterAnchorSelectTool.press`が真のときアンカーを引く準備をして終わる。
     * `scaleSelection`・`rotateSelection`なら、ダブルクリックの記録を捨て、変形のドラッグを始めて終わる。
     * ①当たらなければダブルクリックの記録を捨てる。
     * ②前の押下とダブルクリックなら注入の`onPartDoublePress`へ渡して終わる（記録を捨ててから呼ぶ。3回目の押下を新しい1回目にするため）。
     * ③結果で、`moveSelection`なら（`selects`が真ならそれだけを選んで）引く準備、`marquee`なら範囲選択の準備をし、`null`は何もしない。
     * 前のドラッグのclick抑止の残留は、先に解除する（`DragTracker.clearSuppressedClick`）。
     * @param {MouseEvent} event
     */
    #handlePartPress(event) {
        if (this.#resolveArt === null) {
            return;
        }
        this.#drag.clearSuppressedClick();
        const point = this.#toWorld(event);
        const probe = this.#probeTransformFrame(point);
        const hit = this.#findHit(point);
        const action = resolveCharacterSelectPressAction({
            characterAnchorHit: this.#probeCharacterAnchor(point),
            hit,
            isSelected: hit !== null && this.#selection.isSelected(hit.partId),
            additive: event.shiftKey,
            frameHit: probe.frameHit,
        });
        if (action !== null && action.type === 'characterAnchor') {
            this.#lastPartPress = null;
            if (this.#characterAnchorSelectTool.press(action.characterAnchorHit, point)) {
                this.#beginLeftDrag(event, 'characterAnchor', point, null);
            }
            return;
        }
        if (action !== null && (action.type === 'scaleSelection' || action.type === 'rotateSelection')) {
            this.#lastPartPress = null;
            this.#beginTransformDrag(event, action, probe.frame, point);
            return;
        }
        if (hit === null) {
            this.#lastPartPress = null;
        } else {
            const current = { id: hit.partId, time: event.timeStamp, x: event.clientX, y: event.clientY };
            if (isDoublePress(this.#lastPartPress, current)) {
                this.#lastPartPress = null;
                this.#onPartDoublePress(hit);
                return;
            }
            this.#lastPartPress = current;
        }

        if (action === null) {
            return;
        }
        if (action.type === 'moveSelection') {
            if (action.selects) {
                this.#selection.setSelectedIds([hit.partId]);
            }
            const pressed = this.#getParts().find((part) => part.id === hit.partId);
            this.#beginLeftDrag(event, 'move', point, pressed ? { x: pressed.x, y: pressed.y } : null);
            return;
        }
        this.#beginLeftDrag(event, 'marquee', point, null);
    }

    /**
     * キャンバスのキャラクターの座標の点に当たるパーツを返す（選んでいるパーツの輪郭が先。`findPartAt`）。
     * @param {{x: number, y: number}} point キャラクターの座標
     * @returns {import('./CharacterPartRules.js').PartHit|null}
     */
    #findHit(point) {
        if (this.#resolveArt === null) {
            return null;
        }
        return findPartAt({
            parts: this.#getParts(),
            resolveArt: this.#resolveArt,
            point,
            viewScale: this.#viewTransform.getScale(),
            tolerancePx: this.#hitTolerancePx,
            isSelected: (id) => this.#selection.isSelected(id),
        });
    }

    /**
     * 点に当たるアンカーの印・掴む所を返す（`characterAnchorSelectTool.probe`。ツールが無ければ`null`）。
     * @param {{x: number, y: number}} point キャラクターの座標
     * @returns {{kind: string, characterAnchorId: string}|null}
     */
    #probeCharacterAnchor(point) {
        const tool = this.#characterAnchorSelectTool;
        return tool === null ? null : tool.probe({ world: point, viewScale: this.#viewTransform.getScale() });
    }

    /**
     * 選んでいるパーツ（並びの順。隠したものも含む）を返す。
     * @returns {Array<Object>}
     */
    #pickSelectedParts() {
        return pickSelectedParts(this.#getParts(), (id) => this.#selection.isSelected(id));
    }

    /**
     * 今の変形の外枠と、点がそのハンドル・回転の範囲に当たるかを求める（`collectPartTransformFrame`・`hitTestPartTransformFrame`）。
     * @param {{x: number, y: number}} point キャラクターの座標
     * @returns {{frame: (import('./CharacterPartTransformRules.js').PartTransformFrame|null), frameHit: ({handle: (string|null), corner: (string|null)}|null)}} 外枠（出さないなら`null`）と、当たったとき（ハンドルか角のどちらか）だけの当たり（当たらなければ`null`）
     */
    #probeTransformFrame(point) {
        if (this.#resolveArt === null) {
            return { frame: null, frameHit: null };
        }
        const viewScale = this.#viewTransform.getScale();
        const frame = collectPartTransformFrame({
            mode: this.#mode,
            parts: this.#pickSelectedParts(),
            resolveArt: this.#resolveArt,
            viewScale,
        });
        if (frame === null) {
            return { frame: null, frameHit: null };
        }
        const frameHit = hitTestPartTransformFrame(frame, point, viewScale);
        const hits = frameHit.handle !== null || frameHit.corner !== null;
        return { frame, frameHit: hits ? frameHit : null };
    }

    /**
     * 拡大縮小・回転のドラッグ種別か。
     * @param {string|null} kind
     * @returns {boolean}
     */
    #isTransformKind(kind) {
        return kind === 'scale' || kind === 'rotate';
    }

    /**
     * マウスイベントの位置をキャラクターの座標にする。
     * @param {MouseEvent} event
     * @returns {{x: number, y: number}}
     */
    #toWorld(event) {
        const screen = this.getScreenCoordinate(event);
        return this.#viewTransform.screenToWorld(screen.x, screen.y);
    }

    /**
     * `SelectionChange`（`SelectionRules`の結果）を選択へ当てる。`set`は`setSelectedIds(ids)`、`clear`は`setSelectedIds([])`、`null`は何もしない。
     * 選択の当て方はここ1つ（クリック・範囲選択が使う）。
     * @param {import('../../common/core/SelectionRules.js').SelectionChange} change
     * @returns {void}
     */
    #applySelectionChange(change) {
        if (change === null) {
            return;
        }
        this.#selection.setSelectedIds(change.type === 'set' ? change.ids : []);
    }

    // ---- 左のドラッグ（パーツを引く・範囲選択・拡大縮小・回転） ----

    /**
     * 変形のドラッグ（拡大縮小・回転）を始める。押した時点の外枠・対象のパーツの値の写し・ハンドル名／角・倍率と角度の控えの初期値を控え、`#beginLeftDrag`で`DragTracker`を始める。
     * @param {MouseEvent} event 押下
     * @param {{type: string, handle?: string, corner?: string}} action `resolvePartPressAction`の結果（`scaleSelection`か`rotateSelection`）
     * @param {import('./CharacterPartTransformRules.js').PartTransformFrame} frame 押した時点の外枠
     * @param {{x: number, y: number}} point 押した位置（キャラクターの座標）
     * @returns {void}
     */
    #beginTransformDrag(event, action, frame, point) {
        const kind = action.type === 'scaleSelection' ? 'scale' : 'rotate';
        this.#transformFrame = frame;
        this.#transformParts = this.#getParts().filter((part) => frame.partIds.includes(part.id)).map((part) => ({ ...part }));
        this.#transformHandle = kind === 'scale' ? action.handle : null;
        this.#transformCorner = kind === 'rotate' ? action.corner : null;
        this.#transformPrevious = { scaleX: 1, scaleY: 1 };
        this.#transformPreviousRaw = 0;
        this.#transformAngle = 0;
        this.#transformBegun = false;
        this.#beginLeftDrag(event, kind, point, null);
        if (this.#dragKind === null) {
            this.#resetLeftDrag();
        }
    }

    /**
     * 左のドラッグ（パーツを引く・範囲選択）を始める。`DragTracker`を閾値`PART_DRAG_THRESHOLD`・click抑止`'whenMoved'`で開始し、
     * 押した位置・押したパーツの位置（基準点）・押した時点の`Alt`を控える。ベクターエディタの`#beginLeftDrag`と同じ形（種類は押した時点で決まり、閾値を超えるまで何も動かさない）。
     * @param {MouseEvent} event 押下
     * @param {'move'|'marquee'|'scale'|'rotate'|'characterAnchor'} kind 種類
     * @param {{x: number, y: number}} point 押した位置（キャラクターの座標）
     * @param {{x: number, y: number}|null} reference 押したパーツの位置（`move`のとき。丸めの基準点）
     * @returns {void}
     */
    #beginLeftDrag(event, kind, point, reference) {
        const started = this.#drag.begin(
            event,
            {
                onStart: () => this.#startLeftDrag(),
                onMove: (e) => this.#followLeftDrag(e),
                onEnd: (e, moved) => this.#finishLeftDrag(e, moved),
                onCancel: () => this.#cancelLeftDrag(),
            },
            // アンカーは押しただけでも'always'（押した後のclickが当たりでパーツを選び直し、アンカーの選択を外すのを防ぐ）
            { threshold: PART_DRAG_THRESHOLD, suppressClick: kind === 'characterAnchor' ? 'always' : 'whenMoved' },
        );
        if (!started) {
            return;
        }
        this.#dragKind = kind;
        this.#pressWorld = point;
        this.#pressReference = reference;
        this.#pressDuplicate = event.altKey;
        this.#moveBegun = false;
        this.#lastFollowEvent = null;
        this.refreshCursor();
    }

    /**
     * 閾値を超えた時点（1回）。ホバーを消す。動かすなら`beginPartMove({duplicate: 押した時点のAlt})`、変形なら`beginPartTransform(対象のパーツの識別子)`（偽なら以後の移動で何もしない）。範囲選択は矩形を次の追従で出す。
     * @returns {void}
     */
    #startLeftDrag() {
        this.#selection.setHoveredId(null);
        if (this.#dragKind === 'characterAnchor') {
            this.#characterAnchorSelectTool.start();
        } else if (this.#dragKind === 'move') {
            this.#moveBegun = this.#beginPartMove({ duplicate: this.#pressDuplicate });
        } else if (this.#isTransformKind(this.#dragKind) && this.#transformFrame !== null) {
            this.#transformBegun = this.#beginPartTransform(this.#transformFrame.partIds);
        }
    }

    /**
     * 閾値超過後の追従（`mousemove`・ドラッグ中の`wheel`）。拡大縮小・回転：`#followTransformDrag`。動かす：押した位置からの移動量を`resolvePartMoveDelta`（`Shift`で向きを限定・`Ctrl`で丸めを止める。
     * 追従のたびのイベントで読む）で動かす量にして`previewPartMove`へ。範囲：押した位置と今の位置で`selection.setMarqueeRect`。
     * @param {MouseEvent} event 追従のイベント
     * @returns {void}
     */
    #followLeftDrag(event) {
        if (this.#dragKind === null || this.#pressWorld === null) {
            return;
        }
        this.#lastFollowEvent = event;
        const point = this.#toWorld(event);
        if (this.#dragKind === 'characterAnchor') {
            this.#characterAnchorSelectTool.follow({ world: point, shift: event.shiftKey, ctrl: this.#readCtrlModifier(event) });
            this.refreshCursor();
            return;
        }
        if (this.#dragKind === 'marquee') {
            this.#selection.setMarqueeRect({ x1: this.#pressWorld.x, y1: this.#pressWorld.y, x2: point.x, y2: point.y });
            return;
        }
        if (this.#isTransformKind(this.#dragKind)) {
            this.#followTransformDrag(event, point);
            return;
        }
        if (!this.#moveBegun) {
            return;
        }
        this.#previewPartMove(resolvePartMoveDelta({
            delta: { dx: point.x - this.#pressWorld.x, dy: point.y - this.#pressWorld.y },
            constrained: event.shiftKey,
            reference: this.#pressReference,
            step: resolveUnitSnapStep(this.#getUnitSnapStep(), this.#readCtrlModifier(event)),
        }));
    }

    /**
     * 変形のドラッグの追従。拡大縮小は`resolvePartScaleDrag`（`Shift`で比を保つ・`Alt`で中心を動かさない・`Ctrl`で丸めを止める。追従のたびのイベントで読む）、
     * 回転は`resolvePartRotationDrag`（`Shift`で15°刻み）で、押した時点の値から後の値を求め、`previewPartTransform`へ渡す。
     * 直前の倍率・角度の控えは、回転の場合は`previewPartTransform`を呼ぶ前に直す（描き直しで回している間の外枠を読むため）。
     * @param {MouseEvent} event 追従のイベント
     * @param {{x: number, y: number}} point 今のカーソル位置（キャラクターの座標）
     * @returns {void}
     */
    #followTransformDrag(event, point) {
        if (!this.#transformBegun || this.#transformFrame === null || this.#pressWorld === null) {
            return;
        }
        if (this.#dragKind === 'scale') {
            const result = resolvePartScaleDrag({
                frame: this.#transformFrame,
                parts: this.#transformParts,
                handle: this.#transformHandle,
                pointer: point,
                keepAspect: event.shiftKey,
                fromCenter: event.altKey,
                step: resolveUnitSnapStep(this.#getUnitSnapStep(), this.#readCtrlModifier(event)),
                previous: this.#transformPrevious,
            });
            this.#transformPrevious = result.applied;
            this.#previewPartTransform(result.changes);
            return;
        }
        const result = resolvePartRotationDrag({
            frame: this.#transformFrame,
            parts: this.#transformParts,
            origin: this.#pressWorld,
            pointer: point,
            previousRaw: this.#transformPreviousRaw,
            snapToStep: event.shiftKey,
        });
        this.#transformPreviousRaw = result.raw;
        this.#transformAngle = result.angle;
        this.#previewPartTransform(result.changes);
        this.refreshCursor();
    }

    /**
     * 離したとき。ベクターエディタと同じ扱い：動かした範囲選択は、輪郭が矩形に掛かったパーツ（`findPartsInRect`）で`resolveMarqueeSelection`（離した時点の`Shift`で足す）の結果を選択へ当て、矩形を消す。
     * 動かしたパーツは`endPartMove`、変形したパーツは`endPartTransform`で1件として確定（動かなければ記録しない）。閾値以内で離したときは何もしない（続くclickで決まる）。終わったらカーソル位置から当たりを求め直す。
     * @param {MouseEvent} event 離したイベント
     * @param {boolean} moved 閾値を超えて動いたか
     * @returns {void}
     */
    #finishLeftDrag(event, moved) {
        const kind = this.#dragKind;
        if (kind === 'marquee' && moved && this.#pressWorld !== null && this.#resolveArt !== null) {
            const point = this.#toWorld(event);
            const hitIds = findPartsInRect({
                parts: this.#getParts(),
                resolveArt: this.#resolveArt,
                rect: { x1: this.#pressWorld.x, y1: this.#pressWorld.y, x2: point.x, y2: point.y },
                viewScale: this.#viewTransform.getScale(),
            });
            this.#selection.setMarqueeRect(null);
            this.#applySelectionChange(resolveMarqueeSelection(this.#selection.getSelectedIds(), hitIds, event.shiftKey));
        } else if (kind === 'marquee') {
            this.#selection.setMarqueeRect(null);
        } else if (kind === 'characterAnchor') {
            this.#characterAnchorSelectTool.finish({ world: this.#toWorld(event), viewScale: this.#viewTransform.getScale(), moved });
        } else if (kind === 'move' && this.#moveBegun) {
            this.#endPartMove();
        } else if (this.#isTransformKind(kind) && this.#transformBegun) {
            this.#endPartTransform();
        }
        this.#resetLeftDrag();
        this.#pointerPress = null;
        if (event.target === this.#canvas) {
            this.#updatePointer(event);
        } else {
            this.refreshCursor();
        }
    }

    /**
     * 中断（`blur`・`setMode`・`Esc`）。ベクターエディタの本体のドラッグ・範囲選択と同じ扱い：動かしているなら反映済みを残して`endPartMove`（1件）、範囲は矩形を消すだけで選択は変えない。
     * 変形しているなら`cancelPartTransform`（引き始めに戻し、記録しない。ベクターエディタの拡大縮小・回転の中断と同じ）。アンカーを引いているなら`characterAnchorSelectTool.cancel`（同じく引き始めに戻し、記録しない）。
     * @returns {void}
     */
    #cancelLeftDrag() {
        if (this.#dragKind === 'characterAnchor') {
            this.#characterAnchorSelectTool.cancel();
        } else if (this.#dragKind === 'move' && this.#moveBegun) {
            this.#endPartMove();
        } else if (this.#dragKind === 'marquee') {
            this.#selection.setMarqueeRect(null);
        } else if (this.#isTransformKind(this.#dragKind) && this.#transformBegun) {
            this.#cancelPartTransform();
        }
        this.#resetLeftDrag();
        this.#pointerPress = null;
        this.refreshCursor();
    }

    /**
     * 左のドラッグの控えを捨てる。
     * @returns {void}
     */
    #resetLeftDrag() {
        this.#dragKind = null;
        this.#pressWorld = null;
        this.#pressReference = null;
        this.#pressDuplicate = false;
        this.#moveBegun = false;
        this.#lastFollowEvent = null;
        this.#transformFrame = null;
        this.#transformParts = [];
        this.#transformHandle = null;
        this.#transformCorner = null;
        this.#transformPrevious = { scaleX: 1, scaleY: 1 };
        this.#transformPreviousRaw = 0;
        this.#transformAngle = 0;
        this.#transformBegun = false;
    }

    // ---- ホバー・カーソルの材料 ----

    /**
     * カーソルの規則へ渡す入力の状態（左のドラッグの種類から）。
     * @returns {string} `InputState`の値
     */
    #resolveCursorState() {
        if (this.#dragKind === 'move') {
            return InputState.MOVING_SELECTION;
        }
        if (this.#dragKind === 'marquee') {
            return InputState.MARQUEE_SELECTING;
        }
        if (this.#dragKind === 'scale') {
            return InputState.SCALING_SELECTION;
        }
        if (this.#dragKind === 'rotate') {
            return InputState.ROTATING_SELECTION;
        }
        return InputState.IDLE;
    }

    /**
     * カーソルの場面を直す外枠の向き（度）。変形のドラッグ中は押した時点の外枠、待機中はカーソル位置の外枠（当たっていなければ0）。
     * @returns {number}
     */
    #resolveCursorRotation() {
        if (this.#isTransformKind(this.#dragKind)) {
            return this.#transformFrame === null ? 0 : this.#transformFrame.rotation;
        }
        return this.#dragKind === null && this.#pointerPress !== null ? this.#pointerPress.rotation : 0;
    }

    /**
     * カーソルの規則へ渡す「カーソル位置で押したら起きること」。選択のツールの待機中だけ（控えがあれば）。
     * @returns {{action: ({type: string}|null), bodyId: string|null, duplicates: boolean, converts: boolean, extendsLine: boolean}|null}
     */
    #resolveCursorPress() {
        if (this.#mode !== OperationMode.SELECT || this.#dragKind !== null || this.#pointerPress === null) {
            return null;
        }
        const { action, bodyId, duplicates } = this.#pointerPress;
        return { action, bodyId, duplicates, converts: false, extendsLine: false };
    }

    /**
     * カーソル位置の当たりから、ホバー（`selection.setHoveredId`）と、押したら起きること（カーソルの形の材料）を求め直してカーソルを当て直す。
     * 結果は押したときと同じ`resolveCharacterSelectPressAction`で振り分ける。アンカーの印・掴む所の上では、アンカーのホバー（`setHoveredCharacterAnchorId`）を出し、パーツのホバーと押したら起きることの控えは`null`にして、カーソルの材料（`#pointerCharacterAnchorTarget`）を持つ。
     * 変形の外枠のハンドル・回転の範囲の上では、ホバーは出さず（外枠に当たったら`findPartAt`を呼ばずパーツの当たりを`null`にする。押したときと違う）、押したら起きることは変形（`scaleSelection`・`rotateSelection`）にする。
     * 選択のツール以外・`Space`押下中・ドラッグ中は何もしない。
     * @param {MouseEvent} event カーソル位置と`Shift`・`Alt`を持つイベント
     * @returns {void}
     */
    #updatePointer(event) {
        if (this.#mode !== OperationMode.SELECT || this.#isSpacePressed || this.#drag.isActive() || this.#resolveArt === null) {
            return;
        }
        const point = this.#toWorld(event);
        const { frame, frameHit } = this.#probeTransformFrame(point);
        const hit = frameHit === null ? this.#findHit(point) : null;
        const action = resolveCharacterSelectPressAction({
            characterAnchorHit: this.#probeCharacterAnchor(point),
            hit,
            isSelected: hit !== null && this.#selection.isSelected(hit.partId),
            additive: event.shiftKey,
            frameHit,
        });
        if (action !== null && action.type === 'characterAnchor') {
            this.#selection.setHoveredCharacterAnchorId(action.characterAnchorHit.characterAnchorId);
            this.#selection.setHoveredId(null);
            this.#pointerCharacterAnchorTarget = this.#characterAnchorSelectTool.describeCursorTarget(action.characterAnchorHit);
            this.#pointerPress = null;
        } else {
            this.#selection.setHoveredCharacterAnchorId(null);
            this.#selection.setHoveredId(hit === null ? null : hit.partId);
            this.#pointerCharacterAnchorTarget = null;
            this.#pointerPress = {
                action,
                bodyId: hit === null ? null : hit.partId,
                duplicates: event.altKey,
                rotation: frameHit === null || frame === null ? 0 : frame.rotation,
            };
        }
        this.refreshCursor();
    }

    /**
     * カーソルの規則へ渡すアンカーの当たり。引いている間は`characterAnchorSelectTool.getCursorTarget()`（まだ引き始めていなければカーソル位置の当たり）、待機中の選択のツールはカーソル位置の当たりの控え、ほかは`null`。
     * @returns {{kind: string, dragging: boolean, angle: number}|null}
     */
    #resolveCharacterAnchorCursorTarget() {
        if (this.#mode !== OperationMode.SELECT) {
            return null;
        }
        if (this.#dragKind === 'characterAnchor') {
            return this.#characterAnchorSelectTool.getCursorTarget() ?? this.#pointerCharacterAnchorTarget;
        }
        return this.#dragKind === null ? this.#pointerCharacterAnchorTarget : null;
    }

    /**
     * ホバー（パーツ・アンカー）と押したら起きることの控え・アンカーのカーソルの材料を消す（キャンバス移動のツール・`Space`・キャンバスの外）。カーソルは呼び出し側が当て直す。
     * @returns {void}
     */
    #clearPointer() {
        this.#selection.setHoveredId(null);
        this.#selection.setHoveredCharacterAnchorId(null);
        this.#pointerPress = null;
        this.#pointerCharacterAnchorTarget = null;
    }

    /**
     * mousemoveのハンドラ。ドラッグ中でない選択のツール（`Space`を押していない）で、当たりからホバーとカーソルの形を求め直す（`#updatePointer`）。
     * ドラッグ中の追従は`DragTracker`が担う。
     * @param {MouseEvent} event
     * @returns {void}
     */
    #handleMouseMove(event) {
        this.#updatePointer(event);
    }

    /**
     * mouseleaveのハンドラ。ホバーを消し、押したら起きることの控えを捨てる（ドラッグ中はホバーをもう消してあるので控えだけ）。
     * @returns {void}
     */
    #handleMouseLeave() {
        this.#clearPointer();
        this.refreshCursor();
    }

    /**
     * clickのハンドラ。ベクターエディタと同じ扱い：ドラッグ直後の抑止の分（`consumeSuppressedClick`）は無視し、選択のツールで`findPartAt`の当たりから
     * `resolveUserClickSelection`（`Shift`なし：その1つ・空白で全解除、`Shift`：足す・外す・空白は何もしない。`Shift`はこのclickイベントで読む）を選択へ当てる。
     * @param {MouseEvent} event
     * @returns {void}
     */
    #handleClick(event) {
        if (this.#drag.consumeSuppressedClick()) {
            return;
        }
        if (this.#mode !== OperationMode.SELECT || event.button !== 0) {
            return;
        }
        const hit = this.#findHit(this.#toWorld(event));
        this.#applySelectionChange(
            resolveUserClickSelection(this.#selection.getSelectedIds(), hit === null ? null : hit.partId, event.shiftKey),
        );
    }

    /**
     * wheelのハンドラ。ページスクロール・ブラウザズームを抑止し、カーソル位置を中心にズームする（向きと刻みは`resolveWheelZoomFactor`）。
     * ツール・ドラッグ中かによらず常に有効。パーツを引く・範囲選択で閾値を超えているときは、ズームの後に最後の追従を、このホイールのイベントで求め直す（ベクターエディタと同じ）。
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

        if (this.#dragKind !== null && this.#drag.hasMoved() && this.#lastFollowEvent !== null) {
            this.#followLeftDrag(event);
        }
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
        this.#clearPointer();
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
