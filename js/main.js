/**
 * 責務：アプリのエントリポイントとして、各モジュールのインスタンス化・依存の注入・イベントバインドと、既存モジュールのAPIを決められた順に呼ぶ連携を担う。
 * 判定ロジック・作業データの中身の解釈は持たず、別モジュールに置く（持たないものの個別の例は`DOMContentLoaded`の直前のコメント）。
 */

import { VectorModel } from './common/core/VectorModel.js';
import { CanvasManager } from './common/core/CanvasManager.js';
import { RulerRenderer } from './common/core/RulerRenderer.js';
import { CanvasCursorTracker } from './common/core/CanvasCursorTracker.js';
import { OperationMode } from './common/core/InputModes.js';
import { InputTracker } from './vector/core/InputTracker.js';
import { hasCtrlModifier } from './common/core/CanvasInputRules.js';
import { ModifierKeyTracker } from './vector/core/ModifierKeyTracker.js';
import { PointerRefreshScheduler } from './vector/core/PointerRefreshScheduler.js';
import { AltKeyGuard } from './common/core/AltKeyGuard.js';
import { WindowManager } from './vector/core/WindowManager.js';
import { ViewTransform } from './common/core/ViewTransform.js';
import { HistoryManager } from './common/core/HistoryManager.js';
import { ShapeInserter } from './vector/edit/ShapeInserter.js';
import { PathJoiner } from './vector/edit/PathJoiner.js';
import { EndpointSnapper } from './vector/edit/EndpointSnapper.js';
import { ClipboardController } from './vector/edit/ClipboardController.js';
import { SnapshotAdapter } from './vector/edit/SnapshotAdapter.js';
import { CanvasStorage } from './common/io/CanvasStorage.js';
import { CanvasLibrary } from './common/edit/CanvasLibrary.js';
import { DocumentFileIO } from './common/io/DocumentFileIO.js';
import { CanvasFileOperations } from './common/edit/CanvasFileOperations.js';
import { CanvasZipExporter } from './common/edit/CanvasZipExporter.js';
import { SpriteRasterizer } from './vector/io/SpriteRasterizer.js';
import { SavedDataEraser } from './common/edit/SavedDataEraser.js';
import { CanvasNameConflictDialog } from './common/palette/CanvasNameConflictDialog.js';
import { DropReportDialog } from './common/palette/DropReportDialog.js';
import { FileDropBand } from './common/palette/FileDropBand.js';
import { FileDropWiring } from './common/wiring/FileDropWiring.js';
import { CanvasDropImporter } from './common/edit/CanvasDropImporter.js';
import { captureDroppedItems, readDroppedFolder } from './common/io/DroppedItemReader.js';
import { isImageFile } from './common/core/UnderlayTransferRules.js';
import { ShapeStyleEditor } from './vector/edit/ShapeStyleEditor.js';
import { StyleEyedropper } from './vector/edit/StyleEyedropper.js';
import { wireVectorView } from './vector/wiring/VectorViewWiring.js';
import { GroupEditor } from './vector/edit/GroupEditor.js';
import { ShapeExtentReader } from './common/edit/ShapeExtentReader.js';
import { PathVertexEditor } from './vector/edit/PathVertexEditor.js';
import { DisplayState } from './common/core/DisplayState.js';
import { UnitSnapSettings } from './common/core/UnitSnapSettings.js';
import { TransformInputSettings } from './vector/core/TransformInputSettings.js';
import { FreehandToleranceSettings } from './vector/core/FreehandToleranceSettings.js';
import { FreehandToleranceStorage } from './vector/io/FreehandToleranceStorage.js';
import { DisplayWiring } from './vector/wiring/DisplayWiring.js';
import { drawToolIcons } from './common/wiring/ToolIconWiring.js';
import { loadListIcons } from './common/wiring/ListIconWiring.js';
import { loadSpriteModule, watchDevicePixelRatio } from './common/wiring/SpriteModuleWiring.js';
import { CursorSpriteWiring } from './common/wiring/CursorSpriteWiring.js';
import { UnderlayStorage } from './vector/io/UnderlayStorage.js';
import { UnderlayController } from './vector/edit/UnderlayController.js';
import { EDITOR_MODE, canSwitchEditorMode } from './common/core/EditorModeRules.js';
import { EditorModeState } from './common/core/EditorModeState.js';
import { EditorModeStorage } from './common/io/EditorModeStorage.js';
import { EditorModeWiring } from './common/wiring/EditorModeWiring.js';
import { createCharacterEditor } from './character/CharacterEditorSetup.js';
import { connectVectorEditor } from './vector/VectorEditorSetup.js';

// DOMが読み込まれた後に初期化を行う。
// 判定ロジック・作業データの中身の解釈は持たず、生成と注入・購読の登録・既存の関数を呼ぶ順の連携だけを書く。持たないものの例：
// - 削除：メニューの「削除」は`commands.deleteSelectionOrVertices`（`inputTracker.deleteSelectionOrVertices()`）を呼ぶだけで、頂点の選択のときは選んだ点、
//   それ以外は選択の削除という振り分けは`InputTracker`（振り分けの規則は`core/VertexEditRules`）が持つため、削除のための操作モードの判定はここに無い。
//   `model.deleteShapes`も直接呼ばない（受理判定は`InputTracker`、削除の実体は注入する`groupEditor.removeSelection()`）。
// - 項目の押せる/押せない：取り消し・やり直し・削除・結合などの押せる/押せないを同期する関数は無い。メニューの項目の状態は、`MenuBarWiring`が
//   メニューを開くときと項目を押したときに`itemSource`（ベクターエディタは`wiring/VectorMenuItemSource`が各部品の照会を集める）で求める（`model.onChange`・`historyManager.onChange`・`viewTransform.onChange`へは登録しない）。
document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('editor-canvas');
    if (!canvas) {
        console.error('Canvas element not found.');
        return;
    }

    // 1. Model (データ管理)
    const model = new VectorModel();
    
    // 2. View (描画管理)
    const canvasManager = new CanvasManager(canvas);
    // 定規（横・縦の2本。目盛り・数字・カーソル位置の印の描画のみ。描画に使う値は`renderRulers`が渡す）。
    // 色はindex.htmlの配色の定義（:rootの--color-ruler-*）から起動時に1回だけ読んで渡す（配色の切り替えは無いので読み直さない）
    const rootStyle = getComputedStyle(document.documentElement);
    // 読み取った1つの値を、ベクターエディタとキャラクターエディタの2つの定規（RulerRenderer）へ渡す
    const rulerColors = {
        tick: rootStyle.getPropertyValue('--color-ruler-tick').trim(),
        label: rootStyle.getPropertyValue('--color-ruler-label').trim(),
        cursorMark: rootStyle.getPropertyValue('--color-ruler-cursor-mark').trim()
    };
    const rulerRenderer = new RulerRenderer(document.getElementById('ruler-horizontal'), document.getElementById('ruler-vertical'), rulerColors);
    // 下絵の枠の色。定規の色と同じく、index.htmlの配色の定義（:rootの--color-underlay-frame）から起動時に1回だけ読み、
    // renderCurrentStateがcanvasManager.renderへ渡す（CanvasManagerは色を持たない）
    const underlayFrameColor = rootStyle.getPropertyValue('--color-underlay-frame').trim();
    // ヒゲの線と先の印の色。下絵の枠の色と同じく、配色の定義（:rootの--color-bezier-handle）から起動時に1回だけ読み、
    // renderCurrentStateがcanvasManager.renderへ渡す（CanvasManagerは色を持たない）
    const bezierHandleColor = rootStyle.getPropertyValue('--color-bezier-handle').trim();
    // 頂点のハンドル（枠・選んだ点の塗り・吸い付きの表示・下絵の角のハンドルの枠）の色と、点が入る位置の印の色。ヒゲの色と同じく、
    // 配色の定義（:rootの--color-vertex-handle・--color-insertion-marker）から起動時に1回だけ読み、読んだ文字列をそのままrenderCurrentStateがcanvasManager.renderへ渡す
    // （CanvasManagerは色を持たない。ここで色は計算しない）
    const vertexHandleColor = rootStyle.getPropertyValue('--color-vertex-handle').trim();
    const insertionMarkerColor = rootStyle.getPropertyValue('--color-insertion-marker').trim();

    // 3. ViewTransform (ビュー変換：表示倍率・オフセットの保持とスクリーン⇔ワールド座標変換)
    const viewTransform = new ViewTransform();

    // 3.2. DisplayState (表示の状態：アウトライン表示・背景の白/黒・グリッドの表示・左右のパネルと?devの確認用ウィンドウの表示（名前はfloatWindowsだが、指すのは左のツールバー・右のパネルの列・?devの確認用ウィンドウ）。表示専用で保存しない)
    const displayState = new DisplayState();

    // 3.2.1. 今のモード（ベクターエディタ／キャラクターエディタ）。今のモードの持ち主はEditorModeState（core/）、覚える先はEditorModeStorage（io/）。
    // 最後に使っていたモードで始める：保存先の値を読み（loadの中でresolveStoredEditorMode）、その値を初めの値にしてEditorModeStateを作る。
    // 初めの値では通知が来ないので、起動しただけでは書かない（モードが変わったときだけeditorModeStorage.saveを呼ぶ）。
    // inputTrackerの第7引数・UnderlayWiring・FileDropWiringの`isCharacterMode`・`isEditorActive`の照会が参照するため、InputTrackerより前に生成する（UnitSnapSettingsと同じ理由）。
    // 画面へ出す（bodyのクラス・ボタンの文字・document.title）のは、生成の最後のEditorModeWiring。
    const editorModeStorage = new EditorModeStorage();
    const editorModeState = new EditorModeState(editorModeStorage.load());
    editorModeState.onChange(() => editorModeStorage.save(editorModeState.getMode()));

    // 3.3. UnitSnapSettings (スナップの設定：ON/OFF・単位（1px／グリッド10px）。端点への吸い付きとは別。保存せず、履歴・取り消し/やり直しの対象外)
    // ページを開いたときはON・1px。キャンバスの切り替え・取り消し/やり直し・?devの復元では触れない。
    // inputTrackerの第7引数が照会で参照するため、inputTrackerより前に生成する（コンストラクタは照会を呼ばないが、後に宣言するとデッドゾーンになるのを避ける）
    const unitSnapSettings = new UnitSnapSettings();

    // 3.4. TransformInputSettings (基準点・比率の鍵の持ち主。保存せず、履歴・取り消し/やり直しの対象外。アプリ全体で1つ)
    // ページを開いたときは基準点＝中心・鍵＝外れている。キャンバスの切り替え・取り消し/やり直しでは触れない。
    // inputTrackerの第7引数が照会で参照するため、inputTrackerより前に生成する
    const transformInputSettings = new TransformInputSettings();

    // 3.4.1. 下絵（下絵の状態の持ち主。画像・位置・倍率・不透明度を持ち、保存先は作業データとは別のIndexedDB。履歴・自動保存の対象外）
    // renderCurrentStateが照会するため、model.onChangeの登録より前に生成する。
    // canvasFileOperationsは後でconst宣言されるが、reportNoticeが呼ばれるのは利用者の操作の後だけ（起動時には呼ばれない）。
    // getCanvasCenterWorldは後の「wireVectorView」の戻り値だが、呼ばれるのは利用者の操作の後だけなので、ここから参照してよい。
    const underlayImageReader = new DocumentFileIO();
    const underlayStorage = new UnderlayStorage();
    const underlayController = new UnderlayController({
        storage: underlayStorage,
        decodeImage: (blob) => underlayImageReader.readImage(blob),
        getViewCenter: () => getCanvasCenterWorld(),
        showUnderlay: () => displayState.setUnderlayVisible(true),
        reportNotice: (kind) => canvasFileOperations.reportUnderlayNotice(kind)
    });

    // 3.5. 履歴（取り消し・やり直し）配線
    // スナップショットの取得・適用の実体はSnapshotAdapter（edit/。core/からio/をimportしないため、DocumentSerializerを使う処理はedit/に置く）が持ち、
    // ここではその生成とHistoryManagerへの注入を行う（取り消し・やり直しの操作関数performUndo/performRedoはwiring/VectorShortcutActions）。
    // 取り消し・やり直しのメニューの項目とキーの配線はconnectVectorEditor（vector/VectorEditorSetup）、?devの復元の履歴への記録はonImportで行う。
    // HistoryManagerはInputTrackerのコンストラクタへ注入するため、InputTrackerより先に生成する。
    // shouldRestoreSelectionの実体：選択モード・頂点の選択モード・グラデーションのモード・塗りつぶしツールのモードのときのみ記録時点の選択集合を復元する（それ以外のモードでは選択集合は空のまま）。
    // グラデーションのモードを含めるのは、引いたグラデーションを取り消してもハンドルが残る（選択が外れない）ようにするため。
    // 塗りつぶしツールのモードを含めるのは、塗っても選択は変えない（持ち替えで選択を保つ）ので、取り消し・やり直しでも選択集合を戻すため。
    // 本体で後に`const`宣言される`inputTracker`を参照するが、この関数が呼ばれるのは起動完了後の
    // 取り消し・やり直しの実行時のみで、生成時には呼ばれないため問題ない。
    // 起動処理の中で`historyManager`の`undo()`・`redo()`（キーの対応表の取り消し・やり直しを含む）を呼ぶ変更をするときは、`inputTracker`の宣言より後になるかを確かめること。
    const snapshotAdapter = new SnapshotAdapter({
        model,
        shouldRestoreSelection: () => inputTracker.getMode() === OperationMode.SELECT
            || inputTracker.getMode() === OperationMode.VERTEX
            || inputTracker.getMode() === OperationMode.GRADIENT
            || inputTracker.getMode() === OperationMode.FILL
    });

    const historyManager = new HistoryManager({
        capture: () => snapshotAdapter.capture(),
        restore: (snapshot) => snapshotAdapter.restore(snapshot)
    });

    // 4. Controller (入力管理)
    // 端点への吸い付き（結合する吸い付き）と頂点への吸い付き（吸い付くだけ。結合しない）。規則はshapes/EndpointSnapRules・shapes/PathJoinRules・shapes/VertexSnapRules、手順はedit/EndpointSnapperが担い（フリーハンドの跡を当てはめた線の確定もここ）、
    // InputTrackerは注入されたものを呼ぶだけ（core/はedit/をimportしないため、ここで生成して注入する）。
    // フリーハンドの精度（当てはめの許容誤差。画面上のpx）：値の決まり（範囲・刻み・初期値）はcore/FreehandToleranceRules、今の値の持ち主はcore/FreehandToleranceSettings、
    // ブラウザへ覚える保存先はio/FreehandToleranceStorage。ここでは生成して注入するだけ（保存データ・履歴・作業データには入れない）。
    // endpointSnapperが確定のたびに今の値を照会するため、endpointSnapperより前に生成する。
    const freehandToleranceStorage = new FreehandToleranceStorage();
    const freehandToleranceSettings = new FreehandToleranceSettings(freehandToleranceStorage.load());
    const endpointSnapper = new EndpointSnapper({
        model,
        editRecorder: historyManager,
        screenLengthToWorld: (length) => viewTransform.screenLengthToWorld(length),
        getFreehandTolerance: () => freehandToleranceSettings.getTolerance(),
        // shapeStyleEditorは後でconst宣言されるが、呼ばれるのは線の確定時（起動完了後）だけで、
        // EndpointSnapperのコンストラクタは呼ばない（既存のinputTrackerの前方参照と同じ扱い）
        applyNewShapeFillGradient: (shapeId) => { shapeStyleEditor.applyNewShapeFillGradient(shapeId); }
    });
    // スポイトの待ち受けの状態と取り込みの手順（edit/StyleEyedropper。DOM・操作モード・InputTrackerを知らない）。
    // 生成順の制約：InputTrackerのコンストラクタが#updateCursor()でisPickingShape()を呼ぶ（場面の判定resolveCursorSceneへ渡す）ため、
    // inputTrackerより前に生成する（後に宣言すると一時的デッドゾーンでReferenceError）。
    // shapeStyleEditorは後でconst宣言されるが、applyStyleが呼ばれるのは取り込み時（起動完了後）だけで、
    // StyleEyedropperのコンストラクタはapplyStyleを呼ばない（既存のinputTrackerの前方参照と同じ扱い）
    const styleEyedropper = new StyleEyedropper({
        model,
        applyStyle: (style) => shapeStyleEditor.applyStyle(style),
        getCompoundPaths: () => model.getCompoundPaths()
    });
    // 修飾キー（Shift・Alt・Ctrl。⌘を含む）の今の状態（core/ModifierKeyTracker。windowのcaptureで購読する）と、
    // カーソルの形などの判定し直しの要求を次の描画フレームの1回にまとめる部品（core/PointerRefreshScheduler）。どちらもinputTrackerより前に生成する
    // （判定し直しの要求の実体をInputTrackerへ注入するため）。判定は書かず、生成・注入・通知の登録だけを行う。
    // pointerRefreshSchedulerのrefreshが参照するinputTracker・cursorTrackerは後の宣言（const）だが、refreshが呼ばれるのは
    // 起動の処理が終わった後の描画フレームなので参照してよい（既存のinputTrackerの前方参照と同じ扱い）。
    // 描画フレームの時点でカーソルの位置が無い（キャンバスの外・未取得）ときはnullが渡り、InputTrackerが当たり不明の場面の形だけを当てる
    const modifierKeys = new ModifierKeyTracker(window, { readCtrlModifier: hasCtrlModifier });
    const pointerRefreshScheduler = new PointerRefreshScheduler(
        () => inputTracker.refreshPointer(cursorTracker.getScreenPosition(), modifierKeys.getState())
    );
    // カーソルの絵（wiring/CursorSpriteWiring。asset/sprite/のスプライトJSを読み、場面ごとのcursorの値にする）。
    // 生成順の制約：InputTrackerのコンストラクタが#updateCursor()でresolveCursorValue（実体はresolveCursor）を呼ぶため、InputTrackerより前に生成する
    // （読み込みの前は絵が無いので今の形を返す）。読み込みload()は、drawToolIconsと同じ読み込み・購読の関数を使うため、その次の行で呼ぶ。
    const cursorSpriteWiring = new CursorSpriteWiring({
        loadSpriteModule,
        watchDevicePixelRatio,
        // キャラクターエディタのキャンバスのカーソルも当て直す（characterEditorは後でconst宣言されるが、
        // 絵の読み込みの完了は非同期で、起動の処理が終わった後に呼ばれる）
        requestCursorRefresh: () => {
            pointerRefreshScheduler.request();
            characterEditor.refreshCursor();
        },
    });
    // 外枠の照会（edit/ShapeExtentReader。状態を持たない照会）。ShapeExtentReaderの生成はDisplayWiringの内部とここの2か所で、
    // renderCurrentStateの外枠のハンドルとInputTrackerの注入（getSelectionFrameBounds）が使うため、ここ（// 4.）で生成する。
    // connectVectorEditorの位置・整列・大きさ・変形のまとまりと図形の一覧も、この同じインスタンスを使う（新しいインスタンスは作らない）
    const shapeExtentReader = new ShapeExtentReader({ model });
    // 編集操作の記録先（EditRecorder）としてhistoryManagerを、吸い付きの照会と反映（フリーハンドの跡を当てはめた線の確定を含む）としてendpointSnapperを注入する
    // 第6引数は、塗った内側を当たりに含めないかの照会（アウトライン表示の間は含めない）
    // 第7引数は入力の補助：Alt+ドラッグで選択中の図形を複製する補助（実体はclipboardController.duplicateInPlaceWithinEdit()）と、
    // スポイトの待ち受けの照会・クリックした図形の受け渡し（実体はstyleEyedropper。InputTrackerはスポイト・スタイルを知らない）、
    // スナップの刻みの照会（実体はunitSnapSettings.getActiveStep()。ONなら刻み、OFFならnull＝丸めない。InputTrackerはスナップの設定を知らない）、
    // 外枠のハンドルの照会（実体はshapeExtentReader.getSelectedGeometryBounds()。選択中の変えられる図形の線を含まない外枠か、変えられる選択なしでnull。本体ドラッグの押下で基準点を求める元にも使う）、
    // グラデーションの照会と引く間の記録（実体はshapeStyleEditor。InputTrackerはグラデーションの値を知らない）、
    // 下絵の描く内容の照会と引く間の口（実体はunderlayController。InputTrackerは下絵の位置・倍率・範囲を知らない。保存は離したときに1回・取り消し/やり直しに入れない）
    const inputTracker = new InputTracker(canvas, model, viewTransform, historyManager, endpointSnapper, () => displayState.isOutline(), {
        // clipboardControllerは後でconst宣言されるが、呼ばれるのはAlt+ドラッグ中（起動完了後）だけで、
        // InputTrackerのコンストラクタはduplicateSelectionを呼ばない（既存のinputTrackerの前方参照と同じ扱い）
        duplicateSelection: () => { clipboardController.duplicateInPlaceWithinEdit(); },
        isPickingShape: () => styleEyedropper.isPicking(),
        pickShape: (shapeId) => { styleEyedropper.pickFrom(shapeId); },
        // 今効いているスナップの刻み（number|null）。点を打つとき・図形や頂点を動かすときの丸めに使われ、Ctrlの間の一時無効はInputTracker側で扱う
        getUnitSnapStep: () => unitSnapSettings.getActiveStep(),
        getSelectionFrameBounds: () => shapeExtentReader.getSelectedGeometryBounds(),
        // 回転のドラッグの中心・本体ドラッグでスナップの目に乗せる点にする基準点の名前の照会（実体はtransformInputSettings.getReferencePoint()。InputTrackerは設定を知らない）
        getReferencePoint: () => transformInputSettings.getReferencePoint(),
        // 選んでいる図形・フォルダの削除の実体（groupEditorは後でconst宣言されるが、呼ばれるのは削除の操作中（起動完了後）だけ。
        // 記録の手順はGroupEditorが挟み、InputTrackerは受理の判定だけを持つ）
        deleteSelectedItems: () => { groupEditor.removeSelection(); },
        // 頂点の選択で区間を押して点を入れる実体（記録はInputTrackerが挟む）・点が入る位置の照会・選んだ点の削除の実体
        // （pathVertexEditorは後でconst宣言されるが、呼ばれるのは入力・同期の操作中（起動完了後）だけ。InputTrackerは受け渡しだけを持つ）
        insertVertexAt: (shapeId, point, tolerance) => pathVertexEditor.insertAt(shapeId, point, tolerance),
        locateVertexInsertion: (shapeId, point, tolerance) => pathVertexEditor.locateInsertionAt(shapeId, point, tolerance),
        hasRemovableVertices: () => pathVertexEditor.canRemoveSelectedVertices(),
        removeSelectedVertices: () => pathVertexEditor.removeSelectedVertices(),
        // 頂点の選択・ペンのAltの入口（ヒゲをしまう・引き出す・切り替えられる点の照会）と、頂点の選択の点のダブルクリックで角⇔なめらかを切り替える実体。pathVertexEditorの前方参照は上と同じ扱い（呼ばれるのは入力の操作中だけ）。
        // 切り替えの引く間の控え（begin/preview/end）と記録の手順はPathVertexEditor・InputTrackerが持ち、ここは受け渡しだけ
        retractAnchorAt: (shapeId, handle, selects) => pathVertexEditor.retractAnchorAt(shapeId, handle, selects),
        beginAnchorPull: (shapeId, handle, selects) => pathVertexEditor.beginAnchorPull(shapeId, handle, selects),
        previewAnchorPull: (point) => { pathVertexEditor.previewAnchorPull(point); },
        endAnchorPull: () => { pathVertexEditor.endAnchorPull(); },
        canConvertAnchorAt: (shapeId, handle) => pathVertexEditor.canConvertAnchorAt(shapeId, handle),
        toggleAnchorAt: (shapeId, handle) => pathVertexEditor.toggleAnchorAt(shapeId, handle),
        // shapeStyleEditorは後でconst宣言されるが、次の6つが呼ばれるのはグラデーションのモードの入力の操作中（起動完了後）だけで、
        // InputTrackerのコンストラクタは呼ばない（既存のclipboardControllerの前方参照と同じ扱い）
        getGradientHandles: () => shapeStyleEditor.getGradientHandleView(),
        beginGradientDrag: () => shapeStyleEditor.beginGradientDrag(),
        canPlaceGradient: (shapeId) => shapeStyleEditor.canPlaceGradient(shapeId),
        previewGradientHandle: (handle, point) => { shapeStyleEditor.previewGradientHandle(handle, point); },
        previewGradientRedraw: (start, end) => { shapeStyleEditor.previewGradientRedraw(start, end); },
        endGradientDrag: (restore) => { shapeStyleEditor.endGradientDrag(restore); },
        // 塗りつぶしツールの塗る・線を変える・拾う実体と、描き終えた図形に今の塗りのグラデーションを置く実体（shapeStyleEditor。InputTrackerは当たった図形のidを渡すだけ）。
        // shapeStyleEditorの前方参照は上と同じ扱い（呼ばれるのは塗りつぶしツールのクリック・図形の確定の操作中（起動完了後）だけで、InputTrackerのコンストラクタは呼ばない）
        paintFill: (shapeId) => shapeStyleEditor.paintFill(shapeId),
        paintStroke: (shapeId) => shapeStyleEditor.paintStroke(shapeId),
        pickFill: (shapeId) => shapeStyleEditor.pickFill(shapeId),
        pickStroke: (shapeId) => shapeStyleEditor.pickStroke(shapeId),
        applyNewShapeFillGradient: (shapeId) => { shapeStyleEditor.applyNewShapeFillGradient(shapeId); },
        // underlayControllerはinputTrackerより前に生成済み。getUnderlayViewが参照するresolveCurrentUnderlayViewは後の「wireVectorView」の戻り値で、入力の操作中（起動完了後）にだけ呼ばれる
        getUnderlayView: () => resolveCurrentUnderlayView(),
        beginUnderlayDrag: () => underlayController.beginPlacementDrag(),
        previewUnderlayDrag: (change) => { underlayController.previewPlacementDrag(change); },
        endUnderlayDrag: (restore) => { underlayController.endPlacementDrag(restore); },
        // フリーハンドで引いている間はモデルが変わらないので、跡の変化で同じrenderCurrentStateを呼んで再描画する
        // （renderCurrentStateは後の「wireVectorView」の戻り値で、呼ばれるのは入力の操作中だけ）
        notifyFreehandTraceChange: () => renderCurrentState(),
        // 点が入る位置の印が変わったときも同じ（マウスを動かしても図形が変わらないので、印の変化で同じrenderCurrentStateを呼んで再描画する。
        // renderCurrentStateは後の「wireVectorView」の戻り値で、呼ばれるのは入力の操作中だけ）
        notifyInsertionMarkerChange: () => renderCurrentState(),
        // 今働くツール（Ctrlの間だけ選択と頂点の選択を入れ替えたもの）が変わったときも同じ（点・ヒゲ・外枠の表示が今働くツールで決まるので、変わったときに同じrenderCurrentStateを呼んで再描画する）
        notifyEffectiveModeChange: () => renderCurrentState(),
        // 操作の終わり・モードや図形種別の切り替えでの判定し直しの要求（次の描画フレームに1回へまとめる）
        requestPointerRefresh: () => pointerRefreshScheduler.request(),
        // 場面と今の形から、キャンバスへ当てるcursorの値（絵があれば絵の値の後ろに今の形をつないだもの）を求める（実体はcursorSpriteWiring。InputTrackerはスプライトを知らない）
        resolveCursorValue: (scene, baseCursor) => cursorSpriteWiring.resolveCursor(scene, baseCursor),
        // 今のモードがベクターエディタかの照会（偽の間は`Space`のkeydownを解釈しない。keyup・blur・mouseupは止めない。モードの持ち主はeditorModeState）
        isEditorActive: () => editorModeState.isVector(),
    });

    // カーソル位置の追跡（キャンバス上の最後のカーソル位置と、その mousemove で Ctrl が押されていたか。
    // スクリーン座標の求め方・ワールド座標への変換・Ctrl（⌘を含む）の読み取りは既存のものを注入する。座標の表示の丸めの一時無効に使う）
    const cursorTracker = new CanvasCursorTracker(canvas, {
        getScreenPoint: (event) => inputTracker.getScreenCoordinate(event),
        screenToWorld: (x, y) => viewTransform.screenToWorld(x, y),
        readCtrlModifier: hasCtrlModifier
    });

    // 描画・定規・倍率の表示・大きさの合わせ直し・表示のリセットと、判定し直しのきっかけの購読（実体は`wiring/VectorViewWiring`）。
    // 返す関数のうち、ここより前に作る部品（underlayController・inputTracker）へ渡している関数の中で読むものは、呼ばれるのが起動後の操作のときだけ
    const {
        renderCurrentState, renderRulers, resizeAndRenderViews, syncZoomDisplay,
        resetViewToCenter, zoomAtCanvasCenter, getCanvasCenterWorld, resolveCurrentUnderlayView
    } = wireVectorView({
        canvas,
        canvasManager,
        rulerRenderer,
        viewTransform,
        model,
        displayState,
        inputTracker,
        underlayController,
        shapeExtentReader,
        styleEyedropper,
        modifierKeys,
        pointerRefreshScheduler,
        cursorTracker,
        colors: { underlayFrameColor, bezierHandleColor, vertexHandleColor, insertionMarkerColor },
        // shapeStyleEditorは後でconst宣言されるが、呼ばれるのはグラデーションのモードの再描画（起動完了後）だけ
        getGradientHandleView: () => shapeStyleEditor.getGradientHandleView()
    });

    // 5. フロートウィンドウ統治（ドラッグ・最前面化・イベント遮断の一元管理。対象は?devの確認用ウィンドウだけ）
    new WindowManager();

    // 結合（選択中の線の結合）。規則はshapes/PathJoinRules、手順はedit/PathJoinerが担い、ここは配線のみ。
    // 端点の重なりの許容距離（画面上のpx）は、結合を行う時点の表示倍率でワールド座標の長さへ換算する
    const pathJoiner = new PathJoiner({
        model,
        editRecorder: historyManager,
        screenLengthToWorld: (length) => viewTransform.screenLengthToWorld(length),
    });

    // 6.5. 表示配線（実体は`wiring/DisplayWiring`。ステータスバーの表示・表示の切り替え・スナップ・左右のパネルの表示（Tab）・全体を画面に収めるの購読と`click`の登録を行う）
    // 同じ通知元（model・viewTransform・displayState）への登録順が通知の呼ばれる順に効くため、この位置（wireVectorViewの後・connectVectorEditorより前）を動かさないこと
    const displayWiring = new DisplayWiring({ model, viewTransform, displayState, unitSnapSettings, cursorTracker, canvas, isReadoutSnapSuppressed: (ctrl) => inputTracker.isReadoutSnapSuppressed(ctrl) });
    // DisplayWiringがbodyのクラス（float-windows-hidden）を付け外しした後に領域の大きさを読むため、DisplayWiringの生成の直後に登録する
    // （onChangeは登録順に呼ばれる）。一覧のパネルの出し入れでキャンバスの領域の右端が変わるのに追従する
    displayState.onChange(resizeAndRenderViews);

    // 7. ボタン・カーソル・一覧の絵の読み込み
    // ボタンのアイコン（index.htmlのdata-sprite-iconを持つボタン全部。左のツールバーのほか、オプションバー・小パネル・ステータスバー）をasset/sprite/のスプライトJSで描く（wiring/ToolIconWiring。読み込みと解像度の購読はwiring/SpriteModuleWiringの関数を渡す。読めたものから非同期で替わる）
    drawToolIcons({ loadSpriteModule, watchDevicePixelRatio });
    // カーソルの絵の読み込みを始める（起動時に1回。読めたものから判定し直しを要求して絵に替わる。置いていないファイルは今の形のまま）
    cursorSpriteWiring.load();
    // 右の2つの一覧（キャンバス・図形）のアイコンの絵（asset/sprite/list-*.js）の読み込みを始める（起動時に1回。wiring/ListIconWiring。読めて描けたものだけ文書の根へ絵の値と印を書き、index.htmlのCSSが絵に替える。置いていないものは今のまま）
    loadListIcons({ loadSpriteModule, watchDevicePixelRatio });

    // 7.5. クリップボード（コピー・切り取り・貼り付け・複製）配線
    // 処理本体はedit/ClipboardControllerが持ち、ここは生成と注入のみを行う。
    // 貼り付け・複製は編集操作の記録先（EditRecorder）としてhistoryManagerを注入する
    const shapeInserter = new ShapeInserter({ model, editRecorder: historyManager, insertsAtTarget: true });
    // 切り取りの削除は、既存の唯一の削除経路inputTracker.deleteSelection()を注入する（Delete/BackspaceはdeleteLastLinePointOrSelection()を通り、線を引いている途中でなければメニューの削除と同じ振り分けの削除。頂点の選択で点を消す振り分けがあっても、切り取りはdeleteSelection()のままなので何もしない）
    // getCanvasIdは「自分のコピー」の見分け用。canvasLibraryはこの後で宣言されるが、呼ばれるのは操作のとき（起動完了後）だけ
    const clipboardController = new ClipboardController({
        model,
        inserter: shapeInserter,
        deleteSelection: () => inputTracker.deleteSelection(),
        canDeleteSelection: () => inputTracker.canDeleteSelection(),
        getCanvasId: () => canvasLibrary.getState().openCanvasId
    });

    // スタイルの変更（選択中の図形または直前に使った値への適用・履歴への記録）の持ち主。入力の部品が使う
    const shapeStyleEditor = new ShapeStyleEditor({ model, editRecorder: historyManager, measureGeometryBounds: (shapes) => shapeExtentReader.getShapesGeometryBounds(shapes) });

    // まとめる・解除・空のフォルダ・削除の手順（1件の編集操作）はGroupEditor（edit/）が持つ。ここは生成・注入のみ。入力の部品が使う
    const groupEditor = new GroupEditor({ model, editRecorder: historyManager, getMode: () => inputTracker.getMode() });

    // 頂点の追加・削除
    // 規則はshapes/PathVertexRulesとcore/VertexEditRules、手順はedit/PathVertexEditorが担い（点を入れる記録はInputTrackerが挟む。ほかは記録つきの1件）、ここは生成のみを行う（判定・計算を書かない）。
    // InputTrackerへの受け渡しは上のInputTrackerの第7引数（insertVertexAt・locateVertexInsertion・hasRemovableVertices・removeSelectedVertices・retractAnchorAt・beginAnchorPull・previewAnchorPull・endAnchorPull・canConvertAnchorAt・toggleAnchorAt）。操作モードの照会はinputTracker.getMode()を渡すだけで、ここでは解釈しない。
    const pathVertexEditor = new PathVertexEditor({ model, editRecorder: historyManager, getMode: () => inputTracker.getMode() });

    // 7.6. キャンバス管理（キャンバス一覧・自動保存・ファイル操作・キャンバスパレット）配線
    // 処理本体（起動時の復元・開く・新規作成・名前の変更・削除・切り替え処理・自動保存）はCanvasLibrary（edit/）が、
    // ファイル操作（出力（JS）・出力（PNG）・開く（ファイル）・インポート）の組み立てはCanvasFileOperations（edit/）が持ち、
    // ここは生成・注入コールバックのみを行う。
    // viewTransform・historyManagerの生成後であること（切り替え処理の前提）。vectorEditorは後のconnectVectorEditorの戻り値で、ここで渡す関数が呼ばれるのは起動後だけ。

    // 切り替え処理の手順1（進行中の入力操作の中断と選択モードへの切り替え）はvectorEditor.switchToSelectMode（applyModeの経路）、
    // ビュー変換の初期表示化はresetViewToCenter()（原点をキャンバス中央へ）を注入する（再描画・UI同期は既存のonChange経路に任せる）
    // confirmOpenUnsavedが使うvectorEditorは後でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ
    // （起動時の#createAndEnterでは呼ばれない）
    const canvasStorage = new CanvasStorage();
    const canvasLibrary = new CanvasLibrary({
        storage: canvasStorage,
        model,
        historyManager,
        prepareSwitch: () => vectorEditor.switchToSelectMode(),
        resetView: () => resetViewToCenter(),
        confirmOpenUnsaved: () => vectorEditor.confirmOpenUnsaved()
    });

    // 折りたたみの変化（履歴に入らない）の自動保存の予約。保存の可否・保留はCanvasLibraryが判断する
    model.onCollapsedChange(() => canvasLibrary.requestSave());

    // 開いているキャンバスの切り替えで下絵を読み直し、削除・起動時に一覧に無いキャンバスの下絵を消す（判定はUnderlayController）
    canvasLibrary.onChange(() => underlayController.handleCanvasLibraryChange(canvasLibrary.getState()));

    // ファイル操作（出力（JS）・出力（PNG）・zipで保存・開く（ファイル）・インポート）の受理・処理中・知らせはCanvasFileOperationsが持つ。
    // zipで保存の手順（照会→中身の一覧→JS→ダウンロード）はCanvasZipExporter（edit/）が持ち、CanvasFileOperationsへ注入する。
    // ファイルの読み書きはDocumentFileIOのインスタンス1つをCanvasFileOperationsとCanvasZipExporterで共有し、インポートの前提（選択モード）はprepareInsertで満たす
    // 開く（ファイル）で名前がぶつかったときの小窓はCanvasNameConflictDialogが、リネームの欄はキャンバスの一覧のパネル（vectorEditor）が持つ。
    // vectorEditorは後でconst宣言されるが、promptCanvasName・confirmDropFilesが呼ばれるのは起動後の利用者の操作のみ
    // ドロップの読み込みの受け口は下のFileDropWiring（wiring/）、手順はCanvasDropImporter（edit/）、受理と処理中はCanvasFileOperationsが持つ。ここは生成と注入のみを行う。
    const canvasConflictDialog = new CanvasNameConflictDialog(document.getElementById('canvas-conflict-dialog'));
    const documentFileIO = new DocumentFileIO();
    const dropReportDialog = new DropReportDialog(document.getElementById('drop-report-dialog'));
    const canvasDropImporter = new CanvasDropImporter({
        canvasLibrary,
        fileIO: documentFileIO,
        readDroppedFolder,
        isImageFile,
        confirmFileCount: (info) => vectorEditor.confirmDropFiles(info),
        askNameConflict: (info) => canvasConflictDialog.askWithApplyToRest(info),
        promptCanvasName: (name) => vectorEditor.promptCanvasName(name),
        // キャラクターファイルをドロップで読む口と、名前の入力欄（characterEditorは後でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ）
        characterImporter: {
            importCharacter: (request) => characterEditor.importCharacter(request),
            openImported: (id) => characterEditor.openImported(id)
        },
        promptCharacterName: (name) => characterEditor.promptCharacterName(name),
        loadUnderlay: (file) => underlayController.loadImage(file),
        showReport: (report) => dropReportDialog.show(report)
    });
    // プロジェクトのzipのキャラクターファイル（characterFiles）の組み立てはCharacterExporter、書き出したキャラクターの印を外す口（characterMarks）はCharacterExportMarksが持つ（どちらもキャラクターエディタの組み立てが返す口を渡す）。
    // characterEditorは後でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ
    const canvasZipExporter = new CanvasZipExporter({
        canvasLibrary,
        fileIO: documentFileIO,
        characterFiles: {
            planProject: (request) => characterEditor.projectFiles.planProject(request),
            buildProjectFiles: (plan) => characterEditor.projectFiles.buildProjectFiles(plan)
        }
    });
    const canvasFileOperations = new CanvasFileOperations({
        fileIO: documentFileIO,
        zipExporter: canvasZipExporter,
        characterMarks: { markExported: (records) => characterEditor.exportMarks.markExported(records) },
        canvasLibrary,
        inserter: shapeInserter,
        model,
        extentReader: shapeExtentReader,
        pngRenderer: new SpriteRasterizer(),
        prepareInsert: () => vectorEditor.switchToSelectMode(),
        askNameConflict: (info) => canvasConflictDialog.ask(info),
        promptCanvasName: (name) => vectorEditor.promptCanvasName(name),
        dropImporter: canvasDropImporter,
        // スプライトのJS以外のファイルの種類の読み取り（FileContentReaderのFileKindReader）
        fileKinds: [{ kind: 'character', label: 'キャラクターファイル', readText: (text) => characterEditor.readCharacterFileText(text) }],
        // キャラクターファイルを開く口と、処理中の後にキャラクターエディタを出す口（characterEditorは後でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ）
        characterReader: {
            openCharacterFile: (request) => characterEditor.openCharacterFile(request),
            showOpenedCharacter: () => characterEditor.showOpenedCharacter()
        }
    });

    // ページ非表示時（タブの切り替え・閉じる・再読み込み）に保留中の自動保存を直ちに確定する
    // （作業データの取得と書き込みの開始はハンドラ内で同期的に行われる）。キャラクターの分も同じ（characterEditorは後でconst宣言されるが、呼ばれるのは起動完了後）
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
            canvasLibrary.flushPendingSave();
            characterEditor.characterLibrary.flushPendingSave();
        }
    });
    window.addEventListener('pagehide', () => {
        canvasLibrary.flushPendingSave();
        characterEditor.characterLibrary.flushPendingSave();
    });
    // 保存に失敗した変更など、ページを離れると失われる変更があるときは再読み込み・タブを閉じる前に確認を出す（キャンバスかキャラクターのどちらかにあれば出す）
    window.addEventListener('beforeunload', (event) => {
        if (canvasLibrary.hasUnsavedChanges() || characterEditor.characterLibrary.hasUnsavedChanges()) {
            event.preventDefault();
            event.returnValue = true;
        }
    });

    // ファイル・フォルダのドロップ（開く・インポート・下絵）の配線
    // ドロップの読み込みの受け口はFileDropWiring（wiring/）、手順はCanvasDropImporter（edit/。上で生成）、受理と処理中はCanvasFileOperationsが持つ。ここは生成と注入のみを行う。
    // ファイル・フォルダのドロップは両方のモードで受け付け、キャラクターエディタでは画像を下絵にせず（isCharacterMode）、キャラクターファイルとキャンバスのファイルを読む。
    new FileDropWiring({
        band: new FileDropBand(document.getElementById('file-drop-band')),
        getFileState: () => canvasFileOperations.getState(),
        captureDrop: (transfer) => captureDroppedItems(transfer),
        onDrop: (captured, shiftKey, isCharacterMode) => { void canvasFileOperations.importDrop(captured, shiftKey, { isCharacterMode }); },
        isCharacterMode: () => editorModeState.isCharacter()
    });

    // 8. 両方のエディタのキーが使う操作
    // 両方のエディタのキーが使う表示の切り替え（背景・グリッドはステータスバーの◐▦ボタンと同一経路。表示の状態を切り替えるだけで常にtrue。
    // ボタンの押し込みの表示・再描画はdisplayState.onChangeの通知で同期される）。ベクターエディタのキーの対応表（wiring/VectorShortcutActions）とcharacter/CharacterEditorSetupのキーが同じ関数を使う
    const displayShortcutActions = {
        toggleBackground: () => {
            displayState.toggleBackground();
            return true;
        },
        toggleGrid: () => {
            displayState.toggleGrid();
            return true;
        },
        // 左のツールバー・右のパネルの列・?devの確認用ウィンドウをまとめて隠す/出す（名前はfloatWindowsだが、指すのは左のツールバー・右のパネルの列・?devの確認用ウィンドウ。常にtrue。
        // bodyのクラスの同期はdisplayState.onChangeの通知で行われる）
        toggleFloatWindows: () => {
            displayState.toggleFloatWindows();
            return true;
        }
    };

    // ベクターエディタの2段目（実体は`vector/VectorEditorSetup`）。キャンバスの一覧・下絵の貼り付け・ツール・オプションバー・図形の一覧・右の列・キー・メニューを作る。
    // ここより前に登録した購読とdocumentの登録より後、AltKeyGuardとキャラクターエディタの組み立てより前に呼ぶ。
    // 渡す関数が読むcharacterEditor・savedDataEraserは後でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ
    const vectorEditor = connectVectorEditor({
        model,
        displayState,
        shapeExtentReader,
        editorModeState,
        inputTracker,
        historyManager,
        styleEyedropper,
        transformInputSettings,
        freehandToleranceSettings,
        freehandToleranceStorage,
        underlayController,
        clipboardController,
        pathJoiner,
        shapeStyleEditor,
        groupEditor,
        displayWiring,
        renderCurrentState,
        renderRulers,
        syncZoomDisplay,
        resetViewToCenter,
        zoomAtCanvasCenter
    }, {
        canvasLibrary,
        canvasFileOperations,
        displayShortcutActions,
        deleteNodeWithCharacters: (id, deleteNode) => characterEditor.characterLibrary.deleteNodeWithCharacters(id, deleteNode),
        countProjectCharacters: (projectId) => characterEditor.characterLibrary.countProjectCharacters(projectId),
        describeCanvasUsage: (id) => characterEditor.describeCanvasUsage(id),
        eraseSavedData: () => savedDataEraser.eraseAll()
    });

    // Altキーの単独押下・単独解放でブラウザのメニューへフォーカスが移らないようにする（AltKeyGuardが
    // documentのkeydown・keyupを購読して抑止する）。状態を持たず公開メソッドもないためインスタンスは保持しない。
    // InputTracker・KeyboardShortcutsには入れない（KeyboardShortcutsはkeyupを購読せず、Alt押下中は常に不一致の規則も変えない）
    new AltKeyGuard();

    // キャラクターエディタの組み立てとモードの切り替えの配線
    // キャラクターエディタの部品の生成・注入・購読はcharacter/CharacterEditorSetup（部品の持ち主と生成の順はその先頭のコメント）。
    // ここより前に登録した購読（displayState・canvasLibrary・canvasFileOperations・editorModeState）とdocumentのキーの登録より後、EditorModeWiringより前に呼ぶ。
    // switchToVector・switchToCharacter・eraseSavedDataが読むeditorModeWiring・savedDataEraserは後でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ
    const characterEditor = createCharacterEditor({
        rootStyle,
        rulerColors,
        model,
        canvasLibrary,
        canvasFileOperations,
        shapeExtentReader,
        displayState,
        unitSnapSettings,
        editorModeState,
        fileIO: documentFileIO,
        askNameConflict: (info) => canvasConflictDialog.ask(info),
        resolveCursorValue: (scene, baseCursor) => cursorSpriteWiring.resolveCursor(scene, baseCursor),
        displayShortcutActions,
        switchToVector: () => editorModeWiring.switchTo(EDITOR_MODE.VECTOR),
        switchToCharacter: () => editorModeWiring.switchTo(EDITOR_MODE.CHARACTER),
        eraseSavedData: () => savedDataEraser.eraseAll()
    });

    // 保存データをすべて消去する手順（受理・確認・消す順・失敗の扱い・読み込み直し）の持ち主はSavedDataEraser（edit/）。ここは生成と注入のみを行う。
    // キャンバスの側とキャラクターの側の両方を渡すため、createCharacterEditorの後に作る（コンストラクタが依存を受け取る時点で宣言済みである必要がある）。
    // 読み込み直すときの「ページを離れますか」の確認（beforeunload）は、消去中のcanvasLibrary.hasUnsavedChanges()・characterLibrary.hasUnsavedChanges()が偽なので出ない（beforeunloadの配線は変えない）。
    // 書き出していない変更の印のあるキャンバス・キャラクターは、CanvasLibraryの照会（listUnexportedCanvases）とキャラクターエディタの組み立てが返す印の照会（CharacterExportMarksのlistUnexportedCharacters）をキャンバスの一覧のパネル（CanvasPalette）の確認へ渡すだけ（印の判定・文面の組み立てはここに書かない）。
    const savedDataEraser = new SavedDataEraser({
        getState: () => canvasFileOperations.getState(),
        canvasLibrary,
        characterLibrary: characterEditor.characterLibrary,
        canvasStorage,
        underlayStorage,
        characterStorage: characterEditor.characterStorage,
        pngSizeStorage: vectorEditor.pngSizeStorage,
        freehandToleranceStorage,
        editorModeStorage,
        confirmErase: () => vectorEditor.confirmEraseSavedData(canvasLibrary.listUnexportedCanvases(), characterEditor.exportMarks.listUnexportedCharacters()),
        reloadPage: () => window.location.reload(),
        reportFailure: () => canvasFileOperations.reportSavedDataEraseFailed()
    });

    // モードの切り替え（ボタン・bodyのクラス・document.title）。生成のときに今のモードで1回同期する（bodyのクラスが付く）。
    // 大きさの実測とresetView()はここより前に済んでいてよい（クラスの有無で、実測する物の大きさが変わらないため。キャンバス・定規・右のパネルの列はvisibilityで隠し、上端の2行は高さが固定）。
    // 受理の判定はcanSwitchEditorMode（core/）で、ここは値を渡すだけ。ベクターエディタを離れるときは、線を引いている途中を残して終え、作成途中の図形を捨て、スポイトの待ち受けをやめる
    // （実体はvectorEditor.leave。setModeは呼ばず、ツール・選択を残す）。キャラクターエディタを離れるときに行う処理は今は無い
    const editorModeWiring = new EditorModeWiring({
        editorModeState,
        canSwitch: () => canSwitchEditorMode({
            canvasState: canvasFileOperations.getState(),
            characterState: characterEditor.characterLibrary.getState(),
            isVectorDragging: vectorEditor.isDragging(),
            isCharacterDragging: characterEditor.isDragging()
        }),
        leaveHandlers: {
            [EDITOR_MODE.VECTOR]: () => vectorEditor.leave(),
            [EDITOR_MODE.CHARACTER]: () => {}
        },
        titleSources: {
            [EDITOR_MODE.VECTOR]: {
                getName: () => {
                    const state = canvasLibrary.getState();
                    return state.loading ? null : state.openCanvasName;
                },
                onChange: (callback) => canvasLibrary.onChange(callback)
            },
            [EDITOR_MODE.CHARACTER]: {
                getName: () => {
                    const state = characterEditor.characterLibrary.getState();
                    return state.loading ? null : state.openCharacterName;
                },
                onChange: (callback) => characterEditor.characterLibrary.onChange(callback)
            }
        }
    });

    // ベクターエディタの?devのウィンドウと、起動時の1回の同期
    vectorEditor.start();

    // 最後に開いていたキャンバスを非同期に読み込む（awaitしない。start()はrejectしない）。
    // 読み込み完了時に切り替え処理で図形一式が入り（倍率100%・原点はキャンバス中央・選択モード・履歴は空）、
    // onChange通知で覆い要素が非表示になってキャンバスを操作できるようになる
    canvasLibrary.start();
    // キャラクターの一覧と印の控えの読み込みも待たない（CanvasLibraryの読み込みの直後に始める）
    characterEditor.start();
});
