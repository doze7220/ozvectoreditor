/**
 * 責務: ベクターエディタの描画・定規・倍率の表示・大きさの合わせ直し・表示のリセットのつなぎと、判定し直しのきっかけの購読。
 * キャンバス要素の大きさを使う計算（表示のリセット・中心基準の拡大縮小・画面の中心）を持つ。判定・描画の規則は持たない。
 */
/**
 * 持たないもの: 描画と定規の描き方（`CanvasManager`・`RulerRenderer`）、部品の生成と配色の定義の読み取り（受け取って使うだけ）、
 * `displayState.onChange`への`resizeAndRenderViews`の登録（呼び出し元が行う）。
 * 守る順: 同じ通知元への登録の順は呼ばれる順になる。本関数の中は、描画 → 判定し直し → `modifierKeys` → 定規 → `window`の`resize` →
 * 倍率の表示 → リセットのボタンの順に登録する（判定し直しは描画の後に予約し、`Ctrl`を押し続けているかの更新は判定し直しの予約より前にするため）。
 * 呼び出し元は`DisplayWiring`の生成より前に本関数を呼び（描画の購読をステータスバーの表示より先にするため）、
 * `resizeAndRenderViews`の登録は`DisplayWiring`の生成の後に行う（`body`のクラスが付け外しされた後に領域の大きさを読むため）。
 */
import { WHEEL_ZOOM_STEP } from '../../common/core/CanvasInputRules.js';
import { formatZoomReadout } from '../../common/core/StatusReadoutRules.js';
import { collectVertexHandles } from '../../common/core/VertexHandleRules.js';
import { collectBezierHandles } from '../core/BezierHandleRules.js';
import { collectScaleFrame } from '../../common/core/ScaleHandleRules.js';
import { resolveGradientHandleView } from '../core/GradientToolRules.js';
import { resolveDisplayedScaleFrame } from '../../common/core/RotationRules.js';
import { resolveFocusShapeIds } from '../../common/core/DimUnselectedRules.js';
import { resolveUnderlayDrawView } from '../../common/core/UnderlayToolRules.js';

/**
 * @typedef {Object} VectorViewColors
 * @property {string} underlayFrameColor 下絵の枠の色
 * @property {string} bezierHandleColor ヒゲの線と先の印の色（フリーハンドの跡の色にも使う）
 * @property {string} vertexHandleColor 頂点のハンドル・吸い付きの表示・下絵の角のハンドルの枠の色
 * @property {string} insertionMarkerColor 点が入る位置の印の色
 */

/**
 * @typedef {Object} VectorViewDeps
 * @property {HTMLCanvasElement} canvas
 * @property {import('../../common/core/CanvasManager.js').CanvasManager} canvasManager
 * @property {import('../../common/core/RulerRenderer.js').RulerRenderer} rulerRenderer
 * @property {import('../../common/core/ViewTransform.js').ViewTransform} viewTransform
 * @property {import('../../common/core/VectorModel.js').VectorModel} model
 * @property {import('../../common/core/DisplayState.js').DisplayState} displayState
 * @property {import('../core/InputTracker.js').InputTracker} inputTracker
 * @property {import('../edit/UnderlayController.js').UnderlayController} underlayController
 * @property {import('../../common/edit/ShapeExtentReader.js').ShapeExtentReader} shapeExtentReader
 * @property {import('../edit/StyleEyedropper.js').StyleEyedropper} styleEyedropper
 * @property {import('../core/ModifierKeyTracker.js').ModifierKeyTracker} modifierKeys
 * @property {import('../core/PointerRefreshScheduler.js').PointerRefreshScheduler} pointerRefreshScheduler
 * @property {import('../../common/core/CanvasCursorTracker.js').CanvasCursorTracker} cursorTracker
 * @property {VectorViewColors} colors 配色の定義から起動時に読んだ色
 * @property {() => *} getGradientHandleView グラデーションのハンドルの照会（グラデーションのモードのときだけ呼ぶ）
 */

/**
 * @typedef {Object} VectorViewWired
 * @property {() => void} renderCurrentState 今の状態でキャンバスを再描画する
 * @property {() => void} renderRulers 定規を再描画する
 * @property {() => void} resizeAndRenderViews キャンバスと定規の大きさを合わせ直して再描画する
 * @property {() => void} syncZoomDisplay 倍率の表示を同期する
 * @property {() => void} resetViewToCenter ビュー変換を初期表示へ戻す
 * @property {(direction: 1|-1) => void} zoomAtCanvasCenter キャンバスの中心基準で1刻み拡大・縮小する
 * @property {() => {x: number, y: number}} getCanvasCenterWorld 画面の中心のワールド座標
 * @property {() => (import('../../common/core/UnderlayToolRules.js').UnderlayDrawView|null)} resolveCurrentUnderlayView 今の下絵の描く内容
 */

/**
 * 描画・判定し直し・定規・`window`の`resize`・倍率の表示・リセットのボタンの購読を登録し、それらの関数を返す。
 * @param {VectorViewDeps} deps
 * @returns {VectorViewWired}
 */
export function wireVectorView({
    canvas, canvasManager, rulerRenderer, viewTransform, model, displayState, inputTracker, underlayController,
    shapeExtentReader, styleEyedropper, modifierKeys, pointerRefreshScheduler, cursorTracker, colors, getGradientHandleView
}) {
    const { underlayFrameColor, bezierHandleColor, vertexHandleColor, insertionMarkerColor } = colors;

    /**
     * 今の下絵の描く内容（非表示なら`null`、「下絵」ツール中だけ枠と角のハンドル）を返す照会。
     * 描画（`renderCurrentState`）と入力（`InputTracker`の注入`getUnderlayView`）が同じ1か所から得るためのもので、判定・計算は`resolveUnderlayDrawView`が持つ。
     * @returns {import('../../common/core/UnderlayToolRules.js').UnderlayDrawView|null} 下絵の描く内容
     */
    function resolveCurrentUnderlayView() {
        return resolveUnderlayDrawView(underlayController.getDrawSource(), displayState.getState().underlayVisible, inputTracker.getMode());
    }

    /**
     * Modelの現在の状態（shapes/hoveredId/draftShape/selectionRect/snapPoint/snapPointVertex（吸い付きの表示が吸い付くだけか））とビュー変換の現在の状態
     * （`viewTransform.getState()`による倍率・オフセットのスナップショット）をCanvasManagerへ渡し、
     * 再描画を要求するローカル関数。表示の状態（`displayState.getState()`のアウトライン表示・背景の白/黒・グリッドの表示・下絵の表示・選択パス以外を半透明にする）も
     * あわせて渡す。model.onChange・viewTransform.onChange・displayState.onChange・underlayController.onChangeのコールバックと
     * resizeAndRenderViews（windowのresizeと、左のツールバーと右のパネルの列の出し入れでのdisplayState.onChange）を含む5経路と、
     * フリーハンドの跡が変わったときのInputTrackerのnotifyFreehandTraceChange・点が入る位置の印が変わったときのnotifyInsertionMarkerChange・今働くツールが変わったときのnotifyEffectiveModeChangeから同一の引数構成で呼び出すことで、再描画トリガーの重複定義を避ける。
     * 描く図形は見えている図形（`model.getVisibleShapes()`。隠れた図形は描かない）。図形ごとのハンドルは描かない。選択中の変えられる図形の外枠とそのハンドルは、
     * `collectScaleFrame`が今働くツール（`inputTracker.getEffectiveMode()`。Ctrlの間だけ選択と頂点の選択を入れ替えたもの。元のツールは`getMode()`）・線を含まない外枠（`shapeExtentReader.getSelectedGeometryBounds()`）・表示倍率から
     * 求めた位置を`scaleFrame`として渡す（選択モードで選択があるときだけ値が入る。描くのはCanvasManager）。
     * 回転のドラッグ中は`inputTracker.getRotationDragView()`の控えを`resolveDisplayedScaleFrame`に渡し、傾いた外枠（`corners`付き）を`scaleFrame`にする
     * （回転のドラッグ中でなければ`collectScaleFrame`の結果がそのまま渡る。分岐は規則の関数の中）。頂点のハンドルは`collectVertexHandles`が今働くツール・
     * 変えられる図形（`model.getEditableShapes()`）のうち選択中の図形・選択中の頂点から求めた位置の一覧を`vertexHandles`として渡す（頂点の選択のモードと、作成モード（ペン・曲線ツール・フリーハンドで選んだパスの点）のときだけ中身が入る）。
     * 線を引いている途中の点（`inputTracker.getDrawnLineAnchorView()`。作成途中の線の打った点と描き足す元の線の点）は`draftVertexHandles`として渡す（ここに判定・計算は書かない）。
     * 曲線のヒゲは`collectBezierHandles`が`collectVertexHandles`と同じ引数から求めた一覧を`bezierHandles`として、起動時に配色の定義から読んだ色を`bezierHandleColor`として渡す（描くのはCanvasManager）。
     * ペンで押したまま引いている間のヒゲ（`inputTracker.getDrawnLineHandleView()`の一覧。引いていないときは空）は、その`bezierHandles`の後ろへ続けて渡す（同じ色・描き方。ここに判定・計算は書かない）。
     * 複合パスは`model.getCompoundPaths()`を`compoundPaths`として渡す（描く単位ごとの呼び分けと描き方はCanvasManager・CompoundPathRendererが持つ。ここに判定・計算は書かない）。
     * グラデーションのハンドルは`resolveGradientHandleView`に元のツール（`getMode()`。入れ替えの対象外）と照会の関数（注入の`getGradientHandleView`。`shapeStyleEditor.getGradientHandleView()`の呼び出し）を渡して`gradientHandles`にする
     * （グラデーションのモードのときだけ照会を呼び、ほかのモードは`null`。起動の途中の再描画では選択モードなので、呼び出し元が後で作る`shapeStyleEditor`を参照しない）。
     * 引き直しの線は`inputTracker.getGradientDrawView()`（`InputTracker`の控え）を`gradientDrawLine`として渡す。
     * フリーハンドで引いている間の跡（図形ではない）は`inputTracker.getFreehandTraceView()`（`InputTracker`の控え）を`freehandTrace`として渡す（線の色は`bezierHandleColor`。描くのはCanvasManager。ここに判定・計算は書かない）。
     * 点が入る位置の印（頂点の選択のモードで選んでいる図形の区間の上にマウスを置いたとき）は`inputTracker.getInsertionMarkerView()`（`InputTracker`の控え。出さないときは`null`）を`insertionMarker`として渡す
     * （描くのはCanvasManager。再描画は印が変わったときの`notifyInsertionMarkerChange`が`renderCurrentState`を呼んで行う。ここに判定・計算は書かない）。
     * 印の線の色（`insertionMarkerColor`）と、頂点のハンドル・吸い付きの表示・下絵の角のハンドルの色（`vertexHandleColor`）は、起動時に配色の定義から読んだ文字列をそのまま渡す（ここで色は計算しない）。
     * 図形の不透明度は`model.getShapeOpacities()`を`shapeOpacities`として、線を含む外枠の照会（`shapeExtentReader.getShapeBounds`）を`measureShapeBounds`として渡す
     * （まとめて薄く描く規則はCanvasManager・DrawUnitRenderer・OpacityLayerRendererが持つ。ここに判定・計算は書かない）。
     * フォルダの不透明度は`model.getGroupOpacityLayers()`を`groupLayers`として、描く単位1つの外枠の照会（`shapeExtentReader.getDrawUnitBounds`）を`measureGroupBounds`として渡す
     * （描く単位の入れ子の作り方は`CompoundPathRules.buildDrawUnits`、描き方は`DrawUnitRenderer`が持つ。ここに判定・計算は書かない）。
     * 切り抜きは`model.getClipLayers()`を`clipLayers`として渡す（効いている切り抜きの判定は`ClipGroupRules`、描く単位の作り方は`CompoundPathRules.buildDrawUnits`、
     * 描き方は`DrawUnitRenderer`が持つ。ここに判定・計算は書かない）。
     * 下絵（`underlay`）は`resolveCurrentUnderlayView()`（`underlayController.getDrawSource()`と表示の状態・今の操作モードを`resolveUnderlayDrawView`へ渡したもの。
     * 入力の注入`getUnderlayView`と同じ1か所）の結果（非表示なら`null`、「下絵」ツール中だけ枠と角のハンドル）。枠の色（`underlayFrameColor`）は配色の定義から起動時に読んだ定数を渡す。ここに判定・計算は書かない。
     * 選んでいる図形以外を薄くするかは、`resolveFocusShapeIds`に表示の状態（`dimUnselected`）・選択集合・作成途中の図形・線を引いている途中の点の一覧を渡した結果を
     * `focusShapeIds`として渡す（どの単位を薄くするか・描き方はCanvasManager・DimUnselectedRules・OpacityLayerRendererが持つ。ここに判定・計算は書かない）。
     * 常時ループ（requestAnimationFrame）は持たない。再描画は上の5経路の変化の通知で、この関数を同期的に呼んで行う。機能専用の再描画・同期処理は足さない（再描画・UI同期のきっかけはこの関数に集める）。
     */
    function renderCurrentState() {
        const display = displayState.getState();
        const shapes = model.getVisibleShapes();
        const draftShape = model.getDraftShape();
        const draftVertexHandles = inputTracker.getDrawnLineAnchorView();
        canvasManager.render(shapes, {
            outline: display.outline,
            darkBackground: display.darkBackground,
            showGrid: display.gridVisible,
            vertexHandles: collectVertexHandles(inputTracker.getEffectiveMode(), model.getEditableShapes(), model.getSelectedIds(), model.getSelectedVertices()),
            draftVertexHandles,
            bezierHandles: [
                ...collectBezierHandles(inputTracker.getEffectiveMode(), model.getEditableShapes(), model.getSelectedIds(), model.getSelectedVertices()),
                ...inputTracker.getDrawnLineHandleView(),
            ],
            bezierHandleColor,
            scaleFrame: resolveDisplayedScaleFrame(
                collectScaleFrame(inputTracker.getEffectiveMode(), shapeExtentReader.getSelectedGeometryBounds(), viewTransform.getScale()),
                inputTracker.getRotationDragView(),
            ),
            gradientHandles: resolveGradientHandleView(inputTracker.getMode(), getGradientHandleView),
            gradientDrawLine: inputTracker.getGradientDrawView(),
            freehandTrace: inputTracker.getFreehandTraceView(),
            insertionMarker: inputTracker.getInsertionMarkerView(),
            insertionMarkerColor,
            vertexHandleColor,
            hoveredId: model.getHoveredId(),
            draftShape,
            selectionRect: model.getSelectionRect(),
            snapPoint: model.getSnapPoint(),
            snapPointVertex: model.isSnapPointVertex(),
            view: viewTransform.getState(),
            compoundPaths: model.getCompoundPaths(),
            shapeOpacities: model.getShapeOpacities(),
            measureShapeBounds: (shape) => shapeExtentReader.getShapeBounds(shape),
            groupLayers: model.getGroupOpacityLayers(),
            measureGroupBounds: (unit) => shapeExtentReader.getDrawUnitBounds(unit),
            clipLayers: model.getClipLayers(),
            underlay: resolveCurrentUnderlayView(),
            underlayFrameColor,
            focusShapeIds: resolveFocusShapeIds({
                enabled: display.dimUnselected,
                selectedIds: model.getSelectedIds(),
                draftShape,
                drawnLineHandles: draftVertexHandles,
            })
        });
    }

    // 依存性の注入と連携セットアップ:
    // Modelのデータが変更されたら、Viewに描画を要求する
    model.onChange(renderCurrentState);
    // ビュー変換（パン・ズーム・リセット）が変化したら、同一経路で再描画する
    viewTransform.onChange(renderCurrentState);
    // 表示の状態（アウトライン・背景・グリッド・下絵の表示・選択パス以外を半透明にする）が変化したら、同一経路で再描画する
    displayState.onChange(renderCurrentState);
    // 下絵の読み込み・合わせる・外す・キャンバスの切り替えで同じ経路で再描画する
    underlayController.onChange(renderCurrentState);

    // カーソルの下の場面の形・ホバーの強調・印・吸い付きの表示の判定し直しのきっかけ（判定は書かない）。
    // 図形・選択・ビュー変換（ズーム・パン）・表示の状態・下絵・スポイトの待ち受け・修飾キーのどれかが変わったら、次の描画フレームに1回にまとめて判定し直す
    // （クリック・Delete・ズーム・取り消し・Ctrl+A・Esc・微調整・貼り付け・ツールの切り替え・スポイトは、どれもこれらの通知かInputTrackerからの要求に乗る）。
    // 判定し直しの中で出た通知の要求は、PointerRefreshScheduler側で無視される（終わらない繰り返しにならない）
    const requestPointerRefresh = () => pointerRefreshScheduler.request();
    model.onChange(requestPointerRefresh);
    viewTransform.onChange(requestPointerRefresh);
    displayState.onChange(requestPointerRefresh);
    underlayController.onChange(requestPointerRefresh);
    styleEyedropper.onChange(requestPointerRefresh);
    // 持ち替えに使った`Ctrl`を押し続けているかの更新は、描画フレームへまとめず同期に呼ぶ（1フレームの間に離して押し直したのを見落とさないため）。判定し直しの予約より前の行に置く
    modifierKeys.onChange(() => inputTracker.observeModifiers(modifierKeys.getState()));
    modifierKeys.onChange(requestPointerRefresh);

    /**
     * 現在のビュー変換とカーソル位置（スクリーン座標）で、定規（目盛り・数字・カーソル位置の印）を再描画するローカル関数。
     * viewTransform.onChange・cursorTracker.onChange・resizeAndRenderViewsから呼ぶ（キャンバスは再描画しない）。
     * cursorTrackerは`Ctrl`の状態だけが変わった通知でも呼ぶので本関数も呼ばれるが、定規は位置から毎回描くため結果は同じ。
     */
    function renderRulers() {
        rulerRenderer.render({
            view: viewTransform.getState(),
            cursor: cursorTracker.getScreenPosition()
        });
    }
    // ビュー変換（パン・ズーム・リセット）・カーソル位置が変化したら、定規を再描画する
    viewTransform.onChange(renderRulers);
    cursorTracker.onChange(renderRulers);

    // ウィンドウリサイズ時は、まずCanvasManager.resize()でdprの算出と内部バッファサイズの同期を行い
    // （resize()は描画変換を適用しない。dpr × ビュー変換の描画変換はrender()が毎フレーム設定する）、
    // 続いて定規の内部バッファの大きさを同期し（rulerRenderer.resize()。描画はしない）、
    // その直後に最新のModel状態・ビュー変換状態でキャンバスと定規を再描画する（この呼び出し順序を厳守すること）
    /**
     * キャンバスと定規の内部バッファの大きさを今の領域の大きさへ同期し、最新の状態で両方を再描画するローカル関数。
     * windowのresizeと、displayState.onChange（呼び出し元がDisplayWiringの後に登録）から呼ぶ。
     * 後者は、左のツールバーと右のパネルの列の出し入れ（Tab）でキャンバスの領域の左端・右端が変わるため。
     * ビュー変換の値には触れないため、絵の位置と倍率は動かない（絵はキャンバスの左上からの位置を保つ）。
     * キャンバスの左上は、右のパネルの列の出し入れでは変わらない。左のツールバーの出し入れでは`index.html`の`--left-toolbar-width`の分だけ動くので、
     * 絵は画面の上で左のツールバーの幅だけ左右へ動いて見える。
     * `Z`・`X`・`C`・`B`（アウトライン・背景・グリッド・下絵の表示の切り替え）でも`displayState.onChange`から呼ばれるため、キー1回につき描き直しが1回増える
     * （切り替え前の値を覚える状態を持たないため、`Tab`の出し入れだけに絞ることはしない）。
     */
    function resizeAndRenderViews() {
        canvasManager.resize();
        rulerRenderer.resize();
        renderCurrentState();
        renderRulers();
    }
    window.addEventListener('resize', resizeAndRenderViews);

    // ステータスバーの倍率表示・リセットボタン
    const zoomDisplayEl = document.getElementById('view-zoom-display');
    const viewResetBtn = document.getElementById('view-reset');

    /**
     * ステータスバーの倍率表示（`#view-zoom-display`）を、ViewTransformの現在の倍率に同期する。
     * 倍率は百分率の整数に四捨五入して表示する（例：1.1 → "110%"）。viewTransform.onChangeの
     * コールバックとして登録し、起動時にも明示的に1回呼び出す。表示要素のDOM更新は本ファイルが担い、
     * ViewTransform・CanvasManager・VectorModelはDOMに触れない。
     */
    function syncZoomDisplay() {
        zoomDisplayEl.textContent = formatZoomReadout(viewTransform.getScale());
    }

    // ビュー変換が変化したら倍率表示を更新する（再描画はrenderCurrentStateの登録で別途行われる）
    viewTransform.onChange(syncZoomDisplay);

    /**
     * ビュー変換を初期表示（倍率1.0・ワールド原点がキャンバスの領域（キャンバス要素。上端の2行・定規・ステータスバーと、左のツールバー・右のパネルの列（出ているとき）を除いた領域）の中心）へ戻す。
     * キャンバス要素の大きさ（CSSピクセル）を使う計算はこの関数・zoomAtCanvasCenter・getCanvasCenterWorldに集める。
     * ?devの確認用ウィンドウに隠れる部分は考慮しない。ウィンドウの大きさ変更には追従しない（呼ばれた時点の大きさのみ使う）。
     * リセットボタン・リセットのショートカット・CanvasLibraryへ注入するresetViewの共通経路。
     * 再描画・倍率表示の更新はviewTransform.onChange経由で行われる。
     */
    function resetViewToCenter() {
        viewTransform.reset(canvas.clientWidth / 2, canvas.clientHeight / 2);
    }

    /**
     * 今見ている画面（キャンバスの領域）の中心のワールド座標を返す。
     * キャンバス要素の大きさを使う計算はresetViewToCenter・zoomAtCanvasCenterと同じくここに集める。
     * 使い手は下絵の置く位置（underlayControllerへの注入）だけ。
     * @returns {{x: number, y: number}} 画面の中心のワールド座標
     */
    function getCanvasCenterWorld() {
        return viewTransform.screenToWorld(canvas.clientWidth / 2, canvas.clientHeight / 2);
    }

    // リセットボタン：ビュー変換を初期表示（倍率1.0・原点がキャンバス中央）へ戻すのみ。
    // 操作モード・選択集合には触れない（再描画・倍率表示の更新はviewTransform.onChange経由）
    viewResetBtn.addEventListener('click', () => resetViewToCenter());

    /**
     * 表示中キャンバスの中心を基準に、ホイール1刻みと同じ刻み幅（WHEEL_ZOOM_STEP）で拡大・縮小する。
     * ズーム中心はスクリーン座標（キャンバス左上基準のCSSピクセル）で、変換式・クランプは
     * ViewTransform.zoomAtへ委譲する。再描画・倍率表示の更新はviewTransform.onChange経由で行われる。
     * @param {1|-1} direction - 1：拡大、-1：縮小
     */
    function zoomAtCanvasCenter(direction) {
        viewTransform.zoomAt(canvas.clientWidth / 2, canvas.clientHeight / 2, direction > 0 ? WHEEL_ZOOM_STEP : 1 / WHEEL_ZOOM_STEP);
    }

    return {
        renderCurrentState, renderRulers, resizeAndRenderViews, syncZoomDisplay,
        resetViewToCenter, zoomAtCanvasCenter, getCanvasCenterWorld, resolveCurrentUnderlayView
    };
}
