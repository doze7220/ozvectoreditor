/**
 * 責務：キャラクターエディタの描画（キャンバス・パーツ・選択の枠・ホバー・変形の外枠と中心の印・範囲選択の矩形・アンカー・定規）と表示の同期（座標・グリッドの間隔・倍率・選んでいるパーツの大きさ・名前・案内・ツールの押し込み）・キャンバスの大きさの同期・表示のリセットとズーム・全体表示の配線を担う。
 * 判定・計算の規則は持たず各規則へ渡すだけ。キャンバス要素の大きさ（`clientWidth`・`clientHeight`）を使う計算は`resetView`・`zoomStep`・`fitView`の3つに集める。
 */
import { ToolPalette } from '../../common/palette/ToolPalette.js';
import { CHARACTER_TOOL_IDS, resolveCharacterTool, resolveCharacterToolMode } from '../core/CharacterToolRules.js';
import { WHEEL_ZOOM_STEP } from '../../common/core/CanvasInputRules.js';
import { formatCursorReadout, formatGridReadout, formatSizeReadout, formatZoomReadout } from '../../common/core/StatusReadoutRules.js';
import { computeGridSpacing } from '../../common/core/GridSpacingRules.js';
import { resolveUnitSnapStep, roundPointToUnit } from '../../common/core/UnitSnapRules.js';
import { isReadoutSnapSuppressed } from '../../common/core/ModeSwapRules.js';
import { ViewTransform } from '../../common/core/ViewTransform.js';
import { computeFitView } from '../../common/core/ViewFitRules.js';
import { computePartsBounds } from '../core/CharacterPartRules.js';
import { drawCharacterParts, drawPlacementPreview } from '../core/CharacterPartRenderer.js';
import { drawPartHover, drawPartSelectionFrames, drawPartTransformPivot } from '../core/CharacterPartOverlayRenderer.js';
import { pickSelectedParts } from '../core/CharacterPartSelectRules.js';
import { listCharacterAnchorMarks } from '../core/CharacterAnchorRules.js';
import { drawCharacterAnchors } from '../core/CharacterAnchorRenderer.js';
import { collectPartTransformFrame, resolvePartTransformFrameView } from '../core/CharacterPartTransformRules.js';

/**
 * 名前の表示の、読み込み中の文言。
 * @type {string}
 */
const LOADING_LABEL = '読み込み中…';

/**
 * 名前の表示の、開いているキャラクターが無いときの文言。
 * @type {string}
 */
const NO_CHARACTER_LABEL = '（キャラクターなし）';

/**
 * キャラクターエディタの描画・表示の配線。生成のときに要素の取得・`ToolPalette`の生成・購読と`click`の登録・初めの同期を行う。
 * 部品（キャンバス・描画・定規・表示の変換・入力・カーソル位置・表示の状態・スナップの設定・キャラクターの一覧・パーツの変更の手順・絵の控え・パーツの選択の状態）はすべて注入で受け、生成するのは`ToolPalette`だけ。
 * 公開するのはコンストラクタと`resize()`・`resetView()`・`zoomStep(direction)`・`fitView()`・`setPlacementPreview(parts)`・`selectTool(mode)`のみ。
 * `setPlacementPreview`は引いて置く間の薄い絵（`drawPlacementPreview`。パーツの後に描く）の口で、呼ぶのは`CharacterPartDrag`だけ。
 *
 * - パーツ：`#renderCanvas`が`canvasManager.render`の`drawContent`で、パーツ → 薄い絵 → ホバー（`selection.getHoveredId()`のパーツ）→ 選んでいるパーツの選択の枠（`pickSelectedParts`）→ 中心の印 → アンカーの順に描く（`drawCharacterParts`・`drawPartHover`・`drawPartSelectionFrames`・`drawPartTransformPivot`・`drawCharacterAnchors`。絵の控えは`artCache.resolve`）。
 *   アンカーの印の位置・向き・親のリンクの先は、`listCharacterAnchorMarks`に`characterAnchorEditor.getCharacterAnchors()`と`partEditor.getParts()`（引く間の並び）を渡して求める（親のリンクの端を引いている間は、`characterAnchorSelectTool.getCharacterAnchorLinkDragView()`の点を`characterAnchorLinkDrag`で渡す）。親のリンクを描くかは`displayState.isCharacterAnchorLinksVisible()`。
 *   変形の外枠とハンドルは`render`の`scaleFrame`で渡し、`CanvasManager`が描く（`collectPartTransformFrame`と`inputTracker.getRotationDragView()`を`resolvePartTransformFrameView`に通す。ここでは組み立てない）。
 *   範囲選択の矩形（`selection.getMarqueeRect()`）は`render`の`selectionRect`で渡し、最前面に`CanvasManager`が描く。
 *   描き直すきっかけは、パーツの変更（`partEditor.onChange`。変形のドラッグの途中を含む）・アンカーの引く間の並びの変化（`characterAnchorEditor.onChange`）・親のリンクの端を引いている間の点の変化（`characterAnchorSelectTool.onChange`）・絵の控えの変化（`artCache.onChange`）・選択の変化（`selection.onChange`）・ツールの切り替え（`inputTracker.onModeChange`）・キャラクターの一覧の変化・表示の変換などの既存の購読。
 * - 選んでいるパーツの大きさ（`#character-selection-size-readout`）：選んでいて表示しているパーツの線を含む外枠の和（`computePartsBounds`）を`formatSizeReadout`で出す。無ければ`W: —  H: —`。同期のきっかけは選択・パーツ・絵の控えの変化。
 *   パーツの値・絵の控えの形の持ち主は`io/CharacterSerializer`の`CharacterPart`・`core/CanvasArtRules`の`CanvasArt`。ここでは型を写さない。
 * - `fitView()`：表示するパーツの外枠の和（`computePartsBounds`）を`computeFitView`で収める。パーツが無い（外枠が`null`）ときは何もしない。余白などは`ViewFitRules`が持つ。
 * - `displayState.onChange`の登録は、`DisplayWiring`の生成の後に行われる前提（`DisplayWiring`が`body`のクラス（`float-windows-hidden`）を付け外しした後に、領域の大きさを測るため。
 *   `onChange`は登録順に呼ばれる）。呼び出し側（`CharacterEditorSetup`）は`DisplayWiring`より後にこのクラスを生成する。
 * - 生成のときの順：キャンバスと定規の大きさの同期 → `resetView()`を1回 → 表示の同期（描画・座標・間隔・倍率・名前・案内・押し込み）を1回。
 *   `resetView()`を呼ぶのは、`ViewTransform`の初期値がオフセット(0, 0)で、キャラクターが1つも無い状態で始まったとき（開いているキャラクターが替わる契機が来ない）に、原点が左上の角に出てしまうため。
 *   キャンバスは隠れている間も`visibility: hidden`で大きさが保たれるので、どちらのモードで始まっても原点は中央になる。
 * - `resetView()`を呼ぶ契機：生成のとき・開いているキャラクターが替わったとき（無くなったときを含む。キャンバスの切り替えと同じ）・リセットのボタン・キー・メニュー。
 * - `clientWidth`・`clientHeight`を使うのは`resetView`・`zoomStep`・`fitView`の3つだけ（`resize`は`CanvasManager.resize`・`RulerRenderer.resize`に任せ、ここでは読まない）。
 * - `resize`の順は`wiring/VectorViewWiring`の`resizeAndRenderViews`と同じ（キャンバス → 定規 → 描画）。
 */
export class CharacterViewWiring {
    /** @type {HTMLCanvasElement} */
    #canvas;
    /** @type {import('../../common/core/CanvasManager.js').CanvasManager} */
    #canvasManager;
    /** @type {{resize: () => void, render: (state: Object) => void}} */
    #rulerRenderer;
    /** @type {import('../../common/core/ViewTransform.js').ViewTransform} */
    #viewTransform;
    /** @type {import('../core/CharacterInputTracker.js').CharacterInputTracker} */
    #inputTracker;
    /** @type {import('../../common/core/CanvasCursorTracker.js').CanvasCursorTracker} */
    #cursorTracker;
    /** @type {import('../../common/core/DisplayState.js').DisplayState} */
    #displayState;
    /** @type {import('../../common/core/UnitSnapSettings.js').UnitSnapSettings} */
    #unitSnapSettings;
    /** @type {import('../edit/CharacterLibrary.js').CharacterLibrary} */
    #characterLibrary;
    /** @type {{getParts: function(): Array<Object>, onChange: function(function(): void): void}} パーツの変更の手順（`CharacterPartEditor`）。`getParts()`の要素の形の持ち主は`io/CharacterSerializer`の`CharacterPart`（表の都合で型参照しない） */
    #partEditor;
    /** @type {{resolve: function(string): Object, onChange: function(function(): void): void}} 絵の控え（`CanvasArtCache`） */
    #artCache;
    /** @type {function(Object): ({minX: number, minY: number, maxX: number, maxY: number}|null)} */
    #measureShapeBounds;
    /** @type {function(Object): ({minX: number, minY: number, maxX: number, maxY: number}|null)} */
    #measureGroupBounds;
    /** @type {{missing: string, empty: string}} */
    #partMarkColors;
    /** @type {import('../core/CharacterPartSelection.js').CharacterPartSelection} パーツの選択の状態（選んでいるパーツ・ホバー・範囲選択の矩形） */
    #selection;
    /** @type {{selectionFrame: string, markHover: string}} 選択の枠・印のホバーの色 */
    #partOverlayColors;
    /** @type {{getCharacterAnchors: function(): Array<Object>, onChange: function(function(): void): void}} アンカーの並びの照会と変化の購読（`CharacterAnchorEditor`）。要素の形の持ち主は`io/CharacterSerializer`の`CharacterAnchor`（表の都合で型参照しない） */
    #characterAnchorEditor;
    /** @type {{mark: string, outline: string, link: string, selected: string, hover: string}} アンカーの印・縁取り・親のリンク・選んでいるアンカー・ホバーの縁取りの色 */
    #characterAnchorColors;
    /** @type {{getCharacterAnchorLinkDragView: function(): ({characterAnchorId: string, x: number, y: number}|null), onChange: function(function(): void): void}} 親のリンクの端を引いている間の点の照会と変化の購読（`CharacterAnchorSelectTool`） */
    #characterAnchorSelectTool;
    /** @type {Array<Object>|null} 引いている間の薄い絵のパーツの並び（`null`は出さない）。形の持ち主は`io/CharacterSerializer`の`CharacterPart`（表の都合で型参照しない）。保存・履歴に入れない */
    #placementPreview = null;
    /** @type {ToolPalette} 左のツールバー（`#character-toolbar`）の押し込みと選択要求 */
    #toolPalette;
    /** @type {HTMLElement|null} */
    #nameDisplayEl;
    /** @type {HTMLElement|null} */
    #cursorReadoutEl;
    /** @type {HTMLElement|null} */
    #gridSizeReadoutEl;
    /** @type {HTMLElement|null} */
    #selectionSizeReadoutEl;
    /** @type {HTMLElement|null} */
    #zoomDisplayEl;
    /** @type {HTMLElement|null} */
    #emptyNoticeEl;
    /** @type {string|null} 前に同期したときの、開いているキャラクターの識別子（替わったときに`resetView()`を呼ぶため） */
    #lastOpenCharacterId;

    /**
     * @param {Object} deps 注入する依存
     * @param {HTMLCanvasElement} deps.canvas キャラクターエディタのキャンバス要素（`#character-canvas`。大きさを使う計算の元）
     * @param {Object} deps.canvasManager キャラクターエディタのキャンバスの描画（`CanvasManager`。`render`・`resize`）
     * @param {Object} deps.rulerRenderer キャラクターエディタの定規（`RulerRenderer`。`render`・`resize`）
     * @param {Object} deps.viewTransform キャラクターエディタの表示の変換（`ViewTransform`）
     * @param {Object} deps.inputTracker キャラクターエディタのキャンバスの入力（`CharacterInputTracker`。`getMode`・`setMode`・`onModeChange`・`refreshCursor`・`isLeftDragging`・`getRotationDragView`）
     * @param {Object} deps.cursorTracker キャラクターエディタのカーソル位置の追跡（`CanvasCursorTracker`）
     * @param {Object} deps.displayState 表示の状態（`DisplayState`。2つのモードで共通）
     * @param {Object} deps.unitSnapSettings スナップの設定（`UnitSnapSettings`。2つのモードで共通）
     * @param {Object} deps.characterLibrary キャラクターの一覧（`CharacterLibrary`。`getState`・`onChange`）
     * @param {Object} deps.partEditor パーツの変更の手順（`CharacterPartEditor`。`getParts`・`onChange`。`getParts()`の要素の形の持ち主は`io/CharacterSerializer`の`CharacterPart`。表の都合で型参照しない）
     * @param {Object} deps.artCache 絵の控え（`CanvasArtCache`。`resolve`・`onChange`）
     * @param {function(Object): ({minX: number, minY: number, maxX: number, maxY: number}|null)} deps.measureShapeBounds 図形 → 線を含む外枠（`shapeExtentReader.getShapeBounds`）
     * @param {function(Object): ({minX: number, minY: number, maxX: number, maxY: number}|null)} deps.measureGroupBounds 描く単位（`group`）→ 線を含む外枠（`shapeExtentReader.getDrawUnitBounds`）
     * @param {{missing: string, empty: string}} deps.partMarkColors 「絵が無い」印・空の印の色（`index.html`の配色の定義から`CharacterEditorSetup`が読む）
     * @param {Object} deps.selection パーツとアンカーの選択の状態（`CharacterPartSelection`。`isSelected`・`getHoveredId`・`getMarqueeRect`・`getSelectedCharacterAnchorId`・`getHoveredCharacterAnchorId`・`onChange`）
     * @param {{selectionFrame: string, markHover: string}} deps.partOverlayColors 選択の枠・印のホバーの縁取りの色（`index.html`の配色の定義から`CharacterEditorSetup`が読む）
     * @param {{getCharacterAnchors: function(): Array<Object>, onChange: function(function(): void): void}} deps.characterAnchorEditor アンカーの並びの照会と変化の購読（`CharacterAnchorEditor`。`getCharacterAnchors`・`onChange`）
     * @param {{mark: string, outline: string, link: string, selected: string, hover: string}} deps.characterAnchorColors アンカーの印・縁取り・親のリンク・選んでいるアンカー・ホバーの縁取りの色（`index.html`の配色の定義から`CharacterEditorSetup`が読む）
     * @param {{getCharacterAnchorLinkDragView: function(): ({characterAnchorId: string, x: number, y: number}|null), onChange: function(function(): void): void}} deps.characterAnchorSelectTool 親のリンクの端を引いている間の点の照会と変化の購読（`CharacterAnchorSelectTool`。`getCharacterAnchorLinkDragView`・`onChange`）
     */
    constructor({ canvas, canvasManager, rulerRenderer, viewTransform, inputTracker, cursorTracker, displayState, unitSnapSettings, characterLibrary, partEditor, artCache, measureShapeBounds, measureGroupBounds, partMarkColors, selection, partOverlayColors, characterAnchorEditor, characterAnchorColors, characterAnchorSelectTool }) {
        this.#canvas = canvas;
        this.#canvasManager = canvasManager;
        this.#rulerRenderer = rulerRenderer;
        this.#viewTransform = viewTransform;
        this.#inputTracker = inputTracker;
        this.#cursorTracker = cursorTracker;
        this.#displayState = displayState;
        this.#unitSnapSettings = unitSnapSettings;
        this.#characterLibrary = characterLibrary;
        this.#partEditor = partEditor;
        this.#artCache = artCache;
        this.#measureShapeBounds = measureShapeBounds;
        this.#measureGroupBounds = measureGroupBounds;
        this.#partMarkColors = partMarkColors;
        this.#selection = selection;
        this.#partOverlayColors = partOverlayColors;
        this.#characterAnchorEditor = characterAnchorEditor;
        this.#characterAnchorColors = characterAnchorColors;
        this.#characterAnchorSelectTool = characterAnchorSelectTool;

        this.#nameDisplayEl = document.getElementById('character-name-display');
        this.#cursorReadoutEl = document.getElementById('character-cursor-readout');
        this.#gridSizeReadoutEl = document.getElementById('character-grid-size-readout');
        this.#selectionSizeReadoutEl = document.getElementById('character-selection-size-readout');
        this.#zoomDisplayEl = document.getElementById('character-zoom-display');
        this.#emptyNoticeEl = document.getElementById('character-empty-notice');

        // 左のツールバー。ボタンのidは`tool-<識別子>`の約束どおり（`tool-character-select`・`tool-character-pan`・`tool-character-anchor`）
        this.#toolPalette = new ToolPalette(
            document.getElementById('character-toolbar'),
            CHARACTER_TOOL_IDS,
            (toolId) => {
                const mode = resolveCharacterToolMode(toolId);
                if (mode !== null) {
                    this.selectTool(mode);
                }
            }
        );

        // 購読：表示の変換・カーソル位置・スナップの設定・表示の状態・ツール・キャラクターの一覧・ウィンドウの大きさ・リセットのボタン
        this.#viewTransform.onChange(() => {
            this.#renderCanvas();
            this.#renderRulers();
            this.#syncZoomDisplay();
            this.#syncGridSizeReadout();
            this.#syncCursorReadout();
        });
        this.#cursorTracker.onChange(() => {
            this.#renderRulers();
            this.#syncCursorReadout();
        });
        this.#unitSnapSettings.onChange(() => this.#syncCursorReadout());
        // 左のツールバー・右のパネルの列の出し入れ（Tab）でキャンバスの領域が変わるので、大きさを同期し直して描き直す（DisplayWiringの生成の後に登録される前提）
        this.#displayState.onChange(() => this.resize());
        this.#inputTracker.onModeChange(() => {
            this.#syncToolPalette();
            this.#renderCanvas();
        });
        this.#characterLibrary.onChange(() => this.#handleLibraryChange());
        this.#partEditor.onChange(() => {
            this.#renderCanvas();
            this.#syncSelectionSizeReadout();
        });
        this.#characterAnchorEditor.onChange(() => this.#renderCanvas());
        this.#characterAnchorSelectTool.onChange(() => this.#renderCanvas());
        this.#artCache.onChange(() => {
            this.#renderCanvas();
            this.#syncSelectionSizeReadout();
        });
        this.#selection.onChange(() => {
            this.#renderCanvas();
            this.#syncSelectionSizeReadout();
        });
        window.addEventListener('resize', () => this.resize());
        const resetButton = document.getElementById('character-view-reset');
        if (resetButton) {
            resetButton.addEventListener('click', () => this.resetView());
        } else {
            console.warn('CharacterViewWiring: #character-view-reset が見つかりません。リセットのボタンは配線しません。');
        }
        const fitButton = document.getElementById('character-view-fit');
        if (fitButton) {
            fitButton.addEventListener('click', () => this.fitView());
        } else {
            console.warn('CharacterViewWiring: #character-view-fit が見つかりません。全体表示のボタンは配線しません。');
        }

        // 生成のときの順：大きさの同期 → resetView()を1回 → 表示の同期を1回（理由はクラスのJSDoc）
        this.#canvasManager.resize();
        this.#rulerRenderer.resize();
        this.#lastOpenCharacterId = this.#characterLibrary.getState().openCharacterId;
        this.resetView();
        this.#syncAll();
    }

    /**
     * キャンバスと定規の内部バッファの大きさを今の領域の大きさへ同期し、最新の状態で両方を描き直す（順はキャンバス → 定規 → 描画）。
     * ウィンドウの`resize`と`displayState.onChange`から呼ぶ。表示の変換の値には触れない。
     * @returns {void}
     */
    resize() {
        this.#canvasManager.resize();
        this.#rulerRenderer.resize();
        this.#renderCanvas();
        this.#renderRulers();
    }

    /**
     * 表示の変換を初めの表示（倍率1.0・ワールド原点がキャンバスの領域の中心）へ戻す。
     * キャンバス要素の大きさを使う計算は、この関数と`zoomStep`に集める（`wiring/VectorViewWiring`の`resetViewToCenter`と同じ式）。
     * 再描画・倍率表示の更新は`viewTransform.onChange`が行う。
     * @returns {void}
     */
    resetView() {
        this.#viewTransform.reset(this.#canvas.clientWidth / 2, this.#canvas.clientHeight / 2);
    }

    /**
     * キャンバスの領域の中心を基準に、1段階だけ拡大・縮小する（ホイールと同じ刻み）。
     * キャンバス要素の大きさを使う計算は、この関数と`resetView`に集める。
     * @param {number} direction 正なら拡大、それ以外は縮小
     * @returns {void}
     */
    zoomStep(direction) {
        this.#viewTransform.zoomAt(this.#canvas.clientWidth / 2, this.#canvas.clientHeight / 2, direction > 0 ? WHEEL_ZOOM_STEP : 1 / WHEEL_ZOOM_STEP);
    }

    /**
     * 表示するパーツの外枠の和が画面に収まる表示へ替える（`computePartsBounds`で範囲を求め、`computeFitView`で倍率とオフセットを求めて`setView`）。
     * パーツが無い・表示するパーツが無い（範囲が`null`）ときは何もしない。
     * キャンバス要素の大きさを使う計算は、この関数と`resetView`・`zoomStep`に集める。再描画・倍率表示の更新は`viewTransform.onChange`が行う。
     * @returns {void}
     */
    fitView() {
        const bounds = computePartsBounds({
            parts: this.#partEditor.getParts(),
            resolveArt: (canvasId) => this.#artCache.resolve(canvasId),
        });
        if (bounds === null) return;
        const view = computeFitView(bounds, this.#canvas.clientWidth, this.#canvas.clientHeight, {
            minScale: ViewTransform.MIN_SCALE,
            maxScale: ViewTransform.MAX_SCALE,
        });
        this.#viewTransform.setView(view.scale, view.offsetX, view.offsetY);
    }

    /**
     * 引いている間の薄い絵のパーツの並びを控えて描き直す（`CharacterPartDrag`が呼ぶ）。`null`なら薄い絵を出さない。
     * 描くのは`#renderCanvas`の`drawContent`の中で、パーツの後（`drawPlacementPreview`）。
     * パーツの形の持ち主は`io/CharacterSerializer`の`CharacterPart`（読む項目は`canvasId`・`visible`・`x`・`y`など。表の都合で型参照しない）。
     * @param {Array<{canvasId: string, canvasName: string, visible: boolean, x: number, y: number}>|null} parts 置かれるパーツの並び（`CharacterPartEditor.createPlacementParts`の戻り値）。`null`で消す
     * @returns {void}
     */
    setPlacementPreview(parts) {
        this.#placementPreview = parts;
        this.#renderCanvas();
    }

    /**
     * ツールを替える（ボタン・キー・メニューの共通の経路）。知らない値は`CharacterInputTracker`が警告して何もしない。
     * @param {string} mode `OperationMode`（選択・キャンバス移動）か`CharacterOperationMode`（アンカー）の値
     * @returns {void}
     */
    selectTool(mode) {
        this.#inputTracker.setMode(mode);
    }

    /**
     * 生成のときの表示の同期（描画・座標・間隔・選んでいるパーツの大きさ・倍率・名前・案内・押し込み）を1回行う。
     * @returns {void}
     */
    #syncAll() {
        this.#renderCanvas();
        this.#renderRulers();
        this.#syncCursorReadout();
        this.#syncGridSizeReadout();
        this.#syncSelectionSizeReadout();
        this.#syncZoomDisplay();
        this.#syncLibraryDisplay();
        this.#syncToolPalette();
    }

    /**
     * キャンバスを描く。図形は無く、背景・グリッド・原点と、パーツ・薄い絵・ホバー・選択の枠・中心の印・アンカー（この順。`drawContent`。軸線・原点マークの後、描く単位の前に`CanvasManager`が呼ぶ）。
     * 変形の外枠とハンドルは`collectPartTransformFrame`（選んでいるパーツ・今のツール・倍率）と`inputTracker.getRotationDragView()`を`resolvePartTransformFrameView`に通し、`scaleFrame`で渡して`CanvasManager`が描く（キャンバス移動のツールでは`null`）。
     * 中心の印（`pivot`。1枚のときだけ）は`drawPartTransformPivot`で描き、その後にアンカー（`drawCharacterAnchors`。`drawContent`の最後）を描く。
     * 範囲選択の矩形は`selectionRect`で渡し、`CanvasManager`が最前面に描く。
     * 表示の状態と表示の変換は2つのモードで同じ見た目になる。
     * @returns {void}
     */
    #renderCanvas() {
        const display = this.#displayState.getState();
        const viewScale = this.#viewTransform.getScale();
        const selectedParts = pickSelectedParts(this.#partEditor.getParts(), (id) => this.#selection.isSelected(id));
        const transformFrame = collectPartTransformFrame({
            mode: this.#inputTracker.getMode(),
            parts: selectedParts,
            resolveArt: (canvasId) => this.#artCache.resolve(canvasId),
            viewScale,
        });
        const frameView = resolvePartTransformFrameView(transformFrame, this.#inputTracker.getRotationDragView());
        this.#canvasManager.render([], {
            scaleFrame: frameView === null ? null : frameView.scaleFrame,
            darkBackground: display.darkBackground,
            showGrid: display.gridVisible,
            view: this.#viewTransform.getState(),
            selectionRect: this.#selection.getMarqueeRect(),
            drawContent: (ctx) => {
                const options = {
                    resolveArt: (canvasId) => this.#artCache.resolve(canvasId),
                    viewScale,
                    measureShapeBounds: this.#measureShapeBounds,
                    measureGroupBounds: this.#measureGroupBounds,
                    markColors: this.#partMarkColors,
                };
                drawCharacterParts(ctx, this.#partEditor.getParts(), options);
                if (this.#placementPreview !== null) drawPlacementPreview(ctx, this.#placementPreview, options);
                const overlayOptions = {
                    resolveArt: options.resolveArt,
                    viewScale: options.viewScale,
                    colors: this.#partOverlayColors,
                };
                const parts = this.#partEditor.getParts();
                const hoveredId = this.#selection.getHoveredId();
                const hoveredPart = hoveredId === null ? undefined : parts.find((part) => part.id === hoveredId);
                if (hoveredPart !== undefined) drawPartHover(ctx, hoveredPart, overlayOptions);
                drawPartSelectionFrames(ctx, selectedParts, overlayOptions);
                if (frameView !== null && frameView.pivot !== null) drawPartTransformPivot(ctx, frameView.pivot, overlayOptions);
                const characterAnchorMarks = listCharacterAnchorMarks({
                    anchors: this.#characterAnchorEditor.getCharacterAnchors(),
                    parts,
                    characterAnchorLinkDrag: this.#characterAnchorSelectTool.getCharacterAnchorLinkDragView(),
                });
                drawCharacterAnchors(ctx, characterAnchorMarks, {
                    viewScale,
                    colors: this.#characterAnchorColors,
                    showLinks: this.#displayState.isCharacterAnchorLinksVisible(),
                    selectedCharacterAnchorId: this.#selection.getSelectedCharacterAnchorId(),
                    hoveredCharacterAnchorId: this.#selection.getHoveredCharacterAnchorId(),
                });
            },
        });
    }

    /**
     * 定規（目盛り・数字・カーソル位置の印）を描く。
     * @returns {void}
     */
    #renderRulers() {
        this.#rulerRenderer.render({
            view: this.#viewTransform.getState(),
            cursor: this.#cursorTracker.getScreenPosition(),
        });
    }

    /**
     * ステータスバーのカーソル位置の座標を、最後のカーソル位置から求め直して同期する。
     * スナップがONで`Ctrl`が止めていないときは、ベクターエディタの表示と同じ規則（`resolveUnitSnapStep`・`roundPointToUnit`・`isReadoutSnapSuppressed`）で丸めた値を出す。
     * 引いている間（パーツを引く・範囲選択。`inputTracker.isLeftDragging()`）は`Ctrl`が丸めを止める表示にする（`isReadoutSnapSuppressed`へ渡すだけ）。持ち替えの`Ctrl`は無いので`isSwapCtrlHeld`は偽を渡す。
     * @returns {void}
     */
    #syncCursorReadout() {
        if (!this.#cursorReadoutEl) return;
        const world = this.#cursorTracker.getWorldPosition();
        const suppressed = isReadoutSnapSuppressed({
            baseMode: this.#inputTracker.getMode(),
            isPickingShape: false,
            isLeftDragging: this.#inputTracker.isLeftDragging(),
            ctrl: this.#cursorTracker.isCtrlPressed(),
            isSwapCtrlHeld: false,
        });
        const step = resolveUnitSnapStep(this.#unitSnapSettings.getActiveStep(), suppressed);
        this.#cursorReadoutEl.textContent = formatCursorReadout(world === null ? null : roundPointToUnit(world, step));
    }

    /**
     * ステータスバーのグリッド1マスの大きさを、今の倍率から同期する。
     * @returns {void}
     */
    #syncGridSizeReadout() {
        if (!this.#gridSizeReadoutEl) return;
        this.#gridSizeReadoutEl.textContent = formatGridReadout(computeGridSpacing(this.#viewTransform.getScale()).minor);
    }

    /**
     * ステータスバーの選んでいるパーツの大きさ（`W:`・`H:`）を同期する。
     * 選んでいて表示しているパーツの線を含む外枠の和（`computePartsBounds`。隠したパーツは入らない）を`formatSizeReadout`で出す。無ければ`W: —  H: —`。
     * @returns {void}
     */
    #syncSelectionSizeReadout() {
        if (!this.#selectionSizeReadoutEl) return;
        const bounds = computePartsBounds({
            parts: pickSelectedParts(this.#partEditor.getParts(), (id) => this.#selection.isSelected(id)),
            resolveArt: (canvasId) => this.#artCache.resolve(canvasId),
        });
        this.#selectionSizeReadoutEl.textContent = formatSizeReadout(bounds);
    }

    /**
     * ステータスバーの倍率の表示を、今の倍率から同期する。
     * @returns {void}
     */
    #syncZoomDisplay() {
        if (!this.#zoomDisplayEl) return;
        this.#zoomDisplayEl.textContent = formatZoomReadout(this.#viewTransform.getScale());
    }

    /**
     * 左のツールバーの押し込みを、今のツールに同期する。
     * @returns {void}
     */
    #syncToolPalette() {
        this.#toolPalette.setActiveTool(resolveCharacterTool(this.#inputTracker.getMode()));
    }

    /**
     * キャラクターの一覧が変わったときの同期。開いているキャラクターが替わった（無くなった・無かったものが開いた）ときだけ、先に`resetView()`を呼ぶ。
     * その後、名前・案内を同期する。
     * @returns {void}
     */
    #handleLibraryChange() {
        const openId = this.#characterLibrary.getState().openCharacterId;
        if (openId !== this.#lastOpenCharacterId) {
            this.#lastOpenCharacterId = openId;
            this.resetView();
        }
        this.#syncLibraryDisplay();
    }

    /**
     * 名前の表示と案内を、`characterLibrary.getState()`に同期する。
     * 名前：読み込み中は「読み込み中…」、無ければ「（キャラクターなし）」、`issue`があれば頭に`⚠ `。名前全体を`title`にも書く（長い名前は省略表示されるため）。
     * 案内（`#character-empty-notice`）：読み込みが済み、`canManage`が真で、キャラクターが無いときだけ出す。
     * @returns {void}
     */
    #syncLibraryDisplay() {
        const state = this.#characterLibrary.getState();
        if (this.#nameDisplayEl) {
            const name = state.openCharacterName;
            const label = state.loading ? LOADING_LABEL : (name === null ? NO_CHARACTER_LABEL : name);
            this.#nameDisplayEl.textContent = (state.issue ? '⚠ ' : '') + label;
            this.#nameDisplayEl.title = state.loading || name === null ? '' : name;
        }
        if (this.#emptyNoticeEl) {
            this.#emptyNoticeEl.hidden = state.loading || !state.canManage || state.characters.length > 0;
        }
    }
}
