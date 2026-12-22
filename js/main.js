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
import { WHEEL_ZOOM_STEP, hasCtrlModifier, HIT_TOLERANCE_SCREEN_PX, PASTE_OFFSET_STEP } from './common/core/CanvasInputRules.js';
import { formatZoomReadout } from './common/core/StatusReadoutRules.js';
import { ModifierKeyTracker } from './vector/core/ModifierKeyTracker.js';
import { PointerRefreshScheduler } from './vector/core/PointerRefreshScheduler.js';
import { KeyboardShortcuts } from './common/core/KeyboardShortcuts.js';
import { AltKeyGuard } from './common/core/AltKeyGuard.js';
import { invertSelection } from './common/core/SelectionRules.js';
import { collectVertexHandles } from './common/core/VertexHandleRules.js';
import { collectBezierHandles } from './vector/core/BezierHandleRules.js';
import { collectScaleFrame } from './common/core/ScaleHandleRules.js';
import { resolveGradientHandleView } from './vector/core/GradientToolRules.js';
import { resolveDisplayedScaleFrame } from './common/core/RotationRules.js';
import { WindowManager } from './vector/core/WindowManager.js';
import { ViewTransform } from './common/core/ViewTransform.js';
import { HistoryManager } from './common/core/HistoryManager.js';
import { ToolPalette } from './common/palette/ToolPalette.js';
import { TOOL_IDS, EYEDROPPER_TOOL_ID, resolveActiveTool, resolvePenFamilyTool } from './vector/core/ToolRules.js';
import { resolveOptionBarGroupVisibility } from './vector/core/OptionBarGroupRules.js';
import { SHAPE_TYPES } from './common/core/ShapeFactory.js';
import { resolveFocusShapeIds } from './common/core/DimUnselectedRules.js';
import { DocumentSerializer } from './common/io/DocumentSerializer.js';
import { DevPanel } from './vector/palette/DevPanel.js';
import { ShapeInserter } from './vector/edit/ShapeInserter.js';
import { PathJoiner } from './vector/edit/PathJoiner.js';
import { EndpointSnapper } from './vector/edit/EndpointSnapper.js';
import { ClipboardController } from './vector/edit/ClipboardController.js';
import { SnapshotAdapter } from './vector/edit/SnapshotAdapter.js';
import { CanvasStorage } from './common/io/CanvasStorage.js';
import { CanvasLibrary } from './common/edit/CanvasLibrary.js';
import { DocumentFileIO, toCanvasNameKey } from './common/io/DocumentFileIO.js';
import { CanvasFileOperations } from './common/edit/CanvasFileOperations.js';
import { CanvasZipExporter } from './common/edit/CanvasZipExporter.js';
import { SpriteRasterizer } from './vector/io/SpriteRasterizer.js';
import { PngSizeStorage } from './vector/io/PngSizeStorage.js';
import { SavedDataEraser } from './common/edit/SavedDataEraser.js';
import { PngExportWiring } from './vector/wiring/PngExportWiring.js';
import { CanvasPalette } from './vector/palette/CanvasPalette.js';
import { CanvasNameConflictDialog } from './common/palette/CanvasNameConflictDialog.js';
import { DropReportDialog } from './common/palette/DropReportDialog.js';
import { FileDropBand } from './common/palette/FileDropBand.js';
import { FileDropWiring } from './common/wiring/FileDropWiring.js';
import { CanvasDropImporter } from './common/edit/CanvasDropImporter.js';
import { captureDroppedItems, readDroppedFolder } from './common/io/DroppedItemReader.js';
import { isImageFile } from './common/core/UnderlayTransferRules.js';
import { ShapeStyleEditor } from './vector/edit/ShapeStyleEditor.js';
import { StyleEyedropper } from './vector/edit/StyleEyedropper.js';
import { OptionBarStyleGroup } from './vector/palette/OptionBarStyleGroup.js';
import { StrokeSettingsPanel } from './vector/palette/StrokeSettingsPanel.js';
import { FillSettingsPanel } from './vector/palette/FillSettingsPanel.js';
import { ColorPickerWiring } from './vector/wiring/ColorPickerWiring.js';
import { ShapeOrderEditor } from './vector/edit/ShapeOrderEditor.js';
import { GroupEditor } from './vector/edit/GroupEditor.js';
import { ItemRenameEditor } from './vector/edit/ItemRenameEditor.js';
import { ItemStateEditor } from './vector/edit/ItemStateEditor.js';
import { CompoundPathEditor } from './vector/edit/CompoundPathEditor.js';
import { NudgeEditor } from './vector/edit/NudgeEditor.js';
import { PositionInputEditor } from './vector/edit/PositionInputEditor.js';
import { ShapeExtentReader } from './common/edit/ShapeExtentReader.js';
import { ShapeOrderOperation } from './common/edit/ShapeOrderRules.js';
import { OptionBarPositionGroup } from './vector/palette/OptionBarPositionGroup.js';
import { ShapeAlignEditor } from './vector/edit/ShapeAlignEditor.js';
import { OptionBarAlignGroup } from './vector/palette/OptionBarAlignGroup.js';
import { PathVertexEditor } from './vector/edit/PathVertexEditor.js';
import { ShapeOpacityEditor } from './vector/edit/ShapeOpacityEditor.js';
import { ShapeOpacityField } from './vector/palette/ShapeOpacityField.js';
import { PathSplitEditor } from './vector/edit/PathSplitEditor.js';
import { PathConvertEditor } from './vector/edit/PathConvertEditor.js';
import { OptionBarSplitGroup } from './vector/palette/OptionBarSplitGroup.js';
import { OptionBarUnderlayGroup } from './vector/palette/OptionBarUnderlayGroup.js';
import { OptionBarFreehandGroup } from './vector/palette/OptionBarFreehandGroup.js';
import { DisplayState } from './common/core/DisplayState.js';
import { UnitSnapSettings } from './common/core/UnitSnapSettings.js';
import { TransformInputSettings } from './vector/core/TransformInputSettings.js';
import { FreehandToleranceSettings } from './vector/core/FreehandToleranceSettings.js';
import { FREEHAND_TOLERANCE_MIN, FREEHAND_TOLERANCE_MAX, FREEHAND_TOLERANCE_STEP } from './vector/core/FreehandToleranceRules.js';
import { FreehandToleranceStorage } from './vector/io/FreehandToleranceStorage.js';
import { TransformInputEditor } from './vector/edit/TransformInputEditor.js';
import { FLIP_AXIS } from './vector/edit/TransformInputRules.js';
import { OptionBarSizeGroup } from './vector/palette/OptionBarSizeGroup.js';
import { OptionBarTransformGroup } from './vector/palette/OptionBarTransformGroup.js';
import { DisplayWiring } from './vector/wiring/DisplayWiring.js';
import { ItemListWiring } from './vector/wiring/ItemListWiring.js';
import { SidePanelWiring } from './common/wiring/SidePanelWiring.js';
import { CanvasListRowDrag } from './vector/wiring/CanvasListRowDrag.js';
import { MenuBarWiring } from './common/wiring/MenuBarWiring.js';
import { createVectorMenuItemSource } from './vector/wiring/VectorMenuItemSource.js';
import { isCanvasManageLocked } from './common/core/MenuItemRules.js';
import { resolveNameEditKey } from './common/core/ItemListRules.js';
import { isDoublePress } from './common/core/DoublePressRules.js';
import { drawToolIcons } from './common/wiring/ToolIconWiring.js';
import { loadListIcons } from './common/wiring/ListIconWiring.js';
import { loadSpriteModule, watchDevicePixelRatio } from './common/wiring/SpriteModuleWiring.js';
import { CursorSpriteWiring } from './common/wiring/CursorSpriteWiring.js';
import { UnderlayStorage } from './vector/io/UnderlayStorage.js';
import { UnderlayController } from './vector/edit/UnderlayController.js';
import { UnderlayWiring } from './vector/wiring/UnderlayWiring.js';
import { acceptsShapePaste, resolveUnderlayDrawView } from './common/core/UnderlayToolRules.js';
import { EDITOR_MODE, canSwitchEditorMode } from './common/core/EditorModeRules.js';
import { EditorModeState } from './common/core/EditorModeState.js';
import { EditorModeStorage } from './common/io/EditorModeStorage.js';
import { EditorModeWiring } from './common/wiring/EditorModeWiring.js';
import { CharacterInputTracker } from './character/core/CharacterInputTracker.js';
import { CharacterViewWiring } from './character/wiring/CharacterViewWiring.js';
import { CharacterPartListWiring } from './character/wiring/CharacterPartListWiring.js';
import { ItemListRowDrag } from './common/wiring/ItemListRowDrag.js';
import { CanvasArtCache } from './character/core/CanvasArtCache.js';
import { CharacterPartEditor } from './character/edit/CharacterPartEditor.js';
import { CharacterAnchorEditor } from './character/edit/CharacterAnchorEditor.js';
import { releaseCharacterAnchors, findCharacterAnchorParentPart, toCharacterAnchorWorldPose } from './character/core/CharacterAnchorRules.js';
import { resolveNextCharacterAnchorName, resolveCharacterAnchorRename, resolveCharacterAnchorDuplicateName } from './character/core/CharacterAnchorNameRules.js';
import { resolveCharacterAnchorOffset } from './character/core/CharacterAnchorTransformRules.js';
import { CharacterAnchorTool } from './character/core/CharacterAnchorTool.js';
import { CharacterAnchorSelectTool } from './character/core/CharacterAnchorSelectTool.js';
import { CharacterPartSelection } from './character/core/CharacterPartSelection.js';
import { PART_FLIP_AXIS } from './character/core/CharacterPartTransformRules.js';
import { CharacterPartFieldSettings } from './character/core/CharacterPartFieldSettings.js';
import { CharacterPartFieldWiring } from './character/wiring/CharacterPartFieldWiring.js';
import { CharacterAnchorFieldWiring } from './character/wiring/CharacterAnchorFieldWiring.js';
import { normalizeItemName } from './common/core/ItemAttributeRules.js';
import { CharacterCanvasLink } from './character/edit/CharacterCanvasLink.js';
import { CharacterImporter } from './character/edit/CharacterImporter.js';
import { CharacterLibrary } from './character/edit/CharacterLibrary.js';
import { CharacterStorage } from './character/io/CharacterStorage.js';
import { CharacterModuleExporter } from './character/io/CharacterModuleExporter.js';
import { CharacterExporter } from './character/edit/CharacterExporter.js';
import { CharacterFileOperations } from './character/edit/CharacterFileOperations.js';
import { CharacterExportMarks } from './character/edit/CharacterExportMarks.js';
import * as CharacterSerializer from './character/io/CharacterSerializer.js';
import { CharacterPalette } from './character/palette/CharacterPalette.js';
import { CharacterCanvasPalette } from './character/palette/CharacterCanvasPalette.js';
import { CharacterPartDrag } from './character/wiring/CharacterPartDrag.js';
import { CHARACTER_MENU_DEFINITIONS, resolveCharacterMenuItemStates } from './character/core/CharacterMenuItemRules.js';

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
    // 画面へ出す（bodyのクラス・ボタンの文字・document.title）のは、生成の最後（// 8.2.）のEditorModeWiring。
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
    // getCanvasCenterWorldは関数宣言（巻き上げ）なので、ここから参照してよい。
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
    // ここではその生成とHistoryManagerへの注入に加えて、取り消し・やり直しの操作関数performUndo/performRedoを置く。
    // 取り消し・やり直しのメニューの項目とキーの配線は「// 8.」「// 8.1.」、?devの復元の履歴への記録はonImportで行う。
    // HistoryManagerはInputTrackerのコンストラクタへ注入するため、InputTrackerより先に生成する。
    // shouldRestoreSelectionの実体：選択モード・頂点の選択モード・グラデーションのモード・塗りつぶしツールのモードのときのみ記録時点の選択集合を復元する（それ以外のモードでは選択集合は空のまま）。
    // グラデーションのモードを含めるのは、引いたグラデーションを取り消してもハンドルが残る（選択が外れない）ようにするため。
    // 塗りつぶしツールのモードを含めるのは、塗っても選択は変えない（持ち替えで選択を保つ）ので、取り消し・やり直しでも選択集合を戻すため。
    // 本体で後に`const`宣言される`inputTracker`を参照するが、この関数が呼ばれるのは起動完了後の
    // 取り消し・やり直しの実行時のみで、生成時には呼ばれないため問題ない。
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

    /**
     * 取り消しの操作関数。キーボードショートカット（Ctrl+Z）とメニューの取り消しの項目の
     * 共通経路であり、受理条件・動作はどちらから呼ばれても同一。
     * (1) ドラッグ中（InputTracker.isDragging()が真）なら何もせずfalse（不受理）。
     * (2) ペン・曲線のツールで線を引いている途中なら、最後の点を消して終了しtrue（始点だけならやめる。履歴は変化させない。
     *     判定は`inputTracker.removeLastLinePoint()`が持つ）。
     * (3) 進行中の入力操作を中断し、作成途中の図形を破棄した場合はそれで終了しtrue（履歴は変化させない。Escと同じ結果。
     *     (1)でドラッグ中でないことを確認済みのため、ここで中断し得るのはペン・曲線のツール以外（弧・矩形・円）の作成途中の図形のみ）。
     * (4) それ以外は履歴の取り消しを行いtrue。
     * 戻り値の方針：ドラッグ中でなければ、取り消せる履歴がなくても常にtrue（ブラウザ標準のCtrl+Zを起こさないため）。
     * Ctrl+Zはキーリピートでも実行される（`SHORTCUT_BINDINGS`の`repeatable`）ため、押し続けると(2)で線の点が1つずつ消え、
     * 始点だけで引くのをやめた後は、続くリピートで(4)の履歴の取り消しが進む。
     * 本体で後に`const`宣言される`inputTracker`を参照するが、本関数が呼ばれるのは起動完了後のみのため問題ない
     * （8.の注入・6.のボタン登録より前で宣言しており、関数宣言の巻き上げには頼らない）。
     * 起動処理の中で`undo()`・`redo()`（本関数・`performRedo`を含む）を呼ぶ変更をするときは、`inputTracker`の宣言より後になるかを確かめること。
     * @returns {boolean} 受理したか（ドラッグ中のみfalse）
     */
    function performUndo() {
        if (inputTracker.isDragging()) {
            return false;
        }
        if (inputTracker.removeLastLinePoint()) {
            return true;
        }
        if (inputTracker.abortOngoingOperation()) {
            return true;
        }
        historyManager.undo();
        return true;
    }

    /**
     * やり直しの操作関数。キーボードショートカット（Ctrl+Y／Ctrl+Shift+Z）とメニューのやり直しの項目の
     * 共通経路であり、受理条件・動作はどちらから呼ばれても同一。
     * (1) ドラッグ中（InputTracker.isDragging()が真）なら何もせずfalse（不受理）。
     * (2) 進行中の入力操作を中断する（作成途中の図形があれば破棄する。戻り値は使わない）。
     * (3) 履歴のやり直しを行いtrue（やり直せる履歴がなければ(2)の破棄のみ）。
     * 戻り値の方針：ドラッグ中でなければ、やり直せる履歴がなくても常にtrue（ブラウザ標準のCtrl+Y等を起こさないため）。
     * 本体で後に`const`宣言される`inputTracker`を参照するが、本関数が呼ばれるのは起動完了後のみのため問題ない
     * （8.の注入・6.のボタン登録より前で宣言しており、関数宣言の巻き上げには頼らない）。
     * @returns {boolean} 受理したか（ドラッグ中のみfalse）
     */
    function performRedo() {
        if (inputTracker.isDragging()) {
            return false;
        }
        inputTracker.abortOngoingOperation();
        historyManager.redo();
        return true;
    }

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
        // shapeStyleEditorは後の「// 7.7.」でconst宣言されるが、呼ばれるのは線の確定時（起動完了後）だけで、
        // EndpointSnapperのコンストラクタは呼ばない（既存のinputTrackerの前方参照と同じ扱い）
        applyNewShapeFillGradient: (shapeId) => { shapeStyleEditor.applyNewShapeFillGradient(shapeId); }
    });
    // スポイトの待ち受けの状態と取り込みの手順（edit/StyleEyedropper。DOM・操作モード・InputTrackerを知らない）。
    // 生成順の制約：InputTrackerのコンストラクタが#updateCursor()でisPickingShape()を呼ぶ（場面の判定resolveCursorSceneへ渡す）ため、
    // inputTrackerより前に生成する（後に宣言すると一時的デッドゾーンでReferenceError）。
    // shapeStyleEditorは後の「// 7.7.」でconst宣言されるが、applyStyleが呼ばれるのは取り込み時（起動完了後）だけで、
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
        // キャラクターエディタのキャンバスのカーソルも当て直す（characterInputTrackerは後の「// 8.2.」でconst宣言されるが、
        // 絵の読み込みの完了は非同期で、起動の処理が終わった後に呼ばれる）
        requestCursorRefresh: () => {
            pointerRefreshScheduler.request();
            characterInputTracker.refreshCursor();
        },
    });
    // 外枠の照会（edit/ShapeExtentReader。状態を持たない照会）。ShapeExtentReaderの生成はDisplayWiringの内部とここの2か所で、
    // renderCurrentStateの外枠のハンドルとInputTrackerの注入（getSelectionFrameBounds）が使うため、ここ（// 4.）で生成する。
    // 「// 7.10.」「// 7.11.」「// 7.13.」「// 7.14.」はこの同じインスタンスを使い続ける（新しいインスタンスは作らない）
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
        // clipboardControllerは後の「// 7.5.」でconst宣言されるが、呼ばれるのはAlt+ドラッグ中（起動完了後）だけで、
        // InputTrackerのコンストラクタはduplicateSelectionを呼ばない（既存のinputTrackerの前方参照と同じ扱い）
        duplicateSelection: () => { clipboardController.duplicateInPlaceWithinEdit(); },
        isPickingShape: () => styleEyedropper.isPicking(),
        pickShape: (shapeId) => { styleEyedropper.pickFrom(shapeId); },
        // 今効いているスナップの刻み（number|null）。点を打つとき・図形や頂点を動かすときの丸めに使われ、Ctrlの間の一時無効はInputTracker側で扱う
        getUnitSnapStep: () => unitSnapSettings.getActiveStep(),
        getSelectionFrameBounds: () => shapeExtentReader.getSelectedGeometryBounds(),
        // 回転のドラッグの中心・本体ドラッグでスナップの目に乗せる点にする基準点の名前の照会（実体はtransformInputSettings.getReferencePoint()。InputTrackerは設定を知らない）
        getReferencePoint: () => transformInputSettings.getReferencePoint(),
        // 選んでいる図形・フォルダの削除の実体（groupEditorは後の「// 7.8.」でconst宣言されるが、呼ばれるのは削除の操作中（起動完了後）だけ。
        // 記録の手順はGroupEditorが挟み、InputTrackerは受理の判定だけを持つ）
        deleteSelectedItems: () => { groupEditor.removeSelection(); },
        // 頂点の選択で区間を押して点を入れる実体（記録はInputTrackerが挟む）・点が入る位置の照会・選んだ点の削除の実体
        // （pathVertexEditorは後の「// 7.16.」でconst宣言されるが、呼ばれるのは入力・同期の操作中（起動完了後）だけ。InputTrackerは受け渡しだけを持つ）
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
        // shapeStyleEditorは後の「// 7.7.」でconst宣言されるが、次の6つが呼ばれるのはグラデーションのモードの入力の操作中（起動完了後）だけで、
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
        // underlayControllerはinputTrackerより前に生成済み。getUnderlayViewが参照するresolveCurrentUnderlayViewは入力の操作中（起動完了後）にだけ呼ばれる
        getUnderlayView: () => resolveCurrentUnderlayView(),
        beginUnderlayDrag: () => underlayController.beginPlacementDrag(),
        previewUnderlayDrag: (change) => { underlayController.previewPlacementDrag(change); },
        endUnderlayDrag: (restore) => { underlayController.endPlacementDrag(restore); },
        // フリーハンドで引いている間はモデルが変わらないので、跡の変化で同じrenderCurrentStateを呼んで再描画する
        // （renderCurrentStateは関数宣言で、呼ばれるのは入力の操作中だけ）
        notifyFreehandTraceChange: () => renderCurrentState(),
        // 点が入る位置の印が変わったときも同じ（マウスを動かしても図形が変わらないので、印の変化で同じrenderCurrentStateを呼んで再描画する。
        // renderCurrentStateは関数宣言で、呼ばれるのは入力の操作中だけ）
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

    /**
     * 今の下絵の描く内容（非表示なら`null`、「下絵」ツール中だけ枠と角のハンドル）を返す照会。
     * 描画（`renderCurrentState`）と入力（`InputTracker`の注入`getUnderlayView`）が同じ1か所から得るためのもので、判定・計算は`resolveUnderlayDrawView`が持つ。
     * `inputTracker`を参照するが、呼ばれるのは起動完了後・`renderCurrentState`の中と入力の操作中だけ（既存の前方参照と同じ扱い）。
     * @returns {import('./common/core/UnderlayToolRules.js').UnderlayDrawView|null} 下絵の描く内容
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
     * グラデーションのハンドルは`resolveGradientHandleView`に元のツール（`getMode()`。入れ替えの対象外）と照会の関数（`shapeStyleEditor.getGradientHandleView()`の呼び出し）を渡して`gradientHandles`にする
     * （グラデーションのモードのときだけ照会を呼び、ほかのモードは`null`。起動の途中の再描画では選択モードなので、後に宣言される`shapeStyleEditor`を参照しない）。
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
            gradientHandles: resolveGradientHandleView(inputTracker.getMode(), () => shapeStyleEditor.getGradientHandleView()),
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

    // カーソル位置の追跡（キャンバス上の最後のカーソル位置と、その mousemove で Ctrl が押されていたか。
    // スクリーン座標の求め方・ワールド座標への変換・Ctrl（⌘を含む）の読み取りは既存のものを注入する。座標の表示の丸めの一時無効に使う）
    const cursorTracker = new CanvasCursorTracker(canvas, {
        getScreenPoint: (event) => inputTracker.getScreenCoordinate(event),
        screenToWorld: (x, y) => viewTransform.screenToWorld(x, y),
        readCtrlModifier: hasCtrlModifier
    });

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
     * windowのresizeと、displayState.onChange（DisplayWiringの後に登録）から呼ぶ。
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

    // 5. フロートウィンドウ統治（ドラッグ・最前面化・イベント遮断の一元管理。対象は?devの確認用ウィンドウだけ）
    new WindowManager();

    // 6. ステータスバー配線
    // ステータスバーの倍率表示・リセットボタン
    const zoomDisplayEl = document.getElementById('view-zoom-display');
    const viewResetBtn = document.getElementById('view-reset');

    /**
     * ステータスバーの倍率表示（`#view-zoom-display`）を、ViewTransformの現在の倍率に同期する。
     * 倍率は百分率の整数に四捨五入して表示する（例：1.1 → "110%"）。viewTransform.onChangeの
     * コールバックとして登録し、起動時にも明示的に1回呼び出す。表示要素のDOM更新はmain.jsが担い、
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

    // 結合（選択中の線の結合）。規則はshapes/PathJoinRules、手順はedit/PathJoinerが担い、ここは配線のみ。
    // 端点の重なりの許容距離（画面上のpx）は、結合を行う時点の表示倍率でワールド座標の長さへ換算する
    const pathJoiner = new PathJoiner({
        model,
        editRecorder: historyManager,
        screenLengthToWorld: (length) => viewTransform.screenLengthToWorld(length),
    });

    /**
     * 選択中の線を結合する。メニューの項目とキー`J`の共通経路（どちらもこの関数のみを呼ぶ）。
     * (1) ドラッグ中（InputTracker.isDragging()が真）なら何もせずfalse（不受理）。メニューの項目はショートカット以外の
     *     呼び出し元のため、中ボタンのパン中に左クリックで押される場合に備えてここで判定する。
     * (2) それ以外はpathJoiner.join()の結果を返す。
     * @returns {boolean} 結合した場合のみtrue（不受理・結合できない選択ではfalse）
     */
    function performJoin() {
        if (inputTracker.isDragging()) {
            return false;
        }
        return pathJoiner.join();
    }

    // 6.5. 表示配線（実体は`wiring/DisplayWiring`。ステータスバーの表示・表示の切り替え・スナップ・左右のパネルの表示（Tab）・全体を画面に収めるの購読と`click`の登録を行う）
    // 同じ通知元（model・viewTransform・displayState）への登録順が通知の呼ばれる順に効くため、この位置（6.の後・7.の前）を動かさないこと
    const displayWiring = new DisplayWiring({ model, viewTransform, displayState, unitSnapSettings, cursorTracker, canvas, isReadoutSnapSuppressed: (ctrl) => inputTracker.isReadoutSnapSuppressed(ctrl) });
    // DisplayWiringがbodyのクラス（float-windows-hidden）を付け外しした後に領域の大きさを読むため、DisplayWiringの生成の直後に登録する
    // （onChangeは登録順に呼ばれる）。一覧のパネルの出し入れでキャンバスの領域の右端が変わるのに追従する
    displayState.onChange(resizeAndRenderViews);

    // 7. 左のツールバー（ツールのボタン）配線
    // ツールの識別子一覧はToolRulesのTOOL_IDS（選択・頂点の選択・キャンバス移動・スポイト・グラデーション・SHAPE_TYPES）。ボタンはid`tool-${toolId}`で照合される
    const toolPalette = new ToolPalette(document.getElementById('left-toolbar'), TOOL_IDS, (toolId) => selectTool(toolId));
    // ボタンのアイコン（index.htmlのdata-sprite-iconを持つボタン全部。左のツールバーのほか、オプションバー・小パネル・ステータスバー）をasset/sprite/のスプライトJSで描く（wiring/ToolIconWiring。読み込みと解像度の購読はwiring/SpriteModuleWiringの関数を渡す。読めたものから非同期で替わる）
    drawToolIcons({ loadSpriteModule, watchDevicePixelRatio });
    // カーソルの絵の読み込みを始める（起動時に1回。読めたものから判定し直しを要求して絵に替わる。置いていないファイルは今の形のまま）
    cursorSpriteWiring.load();
    // 右の2つの一覧（キャンバス・図形）のアイコンの絵（asset/sprite/list-*.js）の読み込みを始める（起動時に1回。wiring/ListIconWiring。読めて描けたものだけ文書の根へ絵の値と印を書き、index.htmlのCSSが絵に替える。置いていないものは今のまま）
    loadListIcons({ loadSpriteModule, watchDevicePixelRatio });

    /**
     * 今のツールを、InputTrackerの現在の操作モード・図形種別・スポイトの待ち受けから求める（判定はToolRulesのresolveActiveTool）。
     * syncToolPaletteと、キー`P`のselectPenFamilyToolが共用する（今のツールを求める所を1か所にするため）。
     * @returns {string|null} 今のツールの識別子（resolveActiveToolの戻り値）
     */
    function resolveCurrentTool() {
        return resolveActiveTool(inputTracker.getMode(), inputTracker.getShapeType(), styleEyedropper.isPicking());
    }

    /**
     * 左のツールバーの押し込みと、オプションバーの出すまとまりを、InputTrackerの現在の操作モード・図形種別・スポイトの待ち受けから求めた今のツールに同期する。
     * 今のツールはここで1回だけ求め（ToolRulesのresolveActiveTool）、押し込み（toolPalette.setActiveTool）と
     * 出すまとまり（syncOptionBarGroupVisibility）の両方へ同じ値を渡す（食い違わないようにするため）。呼ばれる経路は、applyMode・applyShapeTypeの中と、
     * styleEyedropper.onChange（待ち受けの開始・終了（?devの復元でやめる場合を含む）・取り込み。applyMode・applyShapeTypeを通らないため）の2系統だけ。
     */
    function syncToolPalette() {
        const activeTool = resolveCurrentTool();
        toolPalette.setActiveTool(activeTool);
        syncOptionBarGroupVisibility(activeTool);
    }

    // スポイトの待ち受けの変化（I・ボタン・Esc・applyModeでのやめる・?devの復元でのやめる・取り込み）のたびに押し込みを同期する。
    // 同期の経路へ足す1つの通知で、キャンバスの再描画はしない
    styleEyedropper.onChange(syncToolPalette);

    /**
     * 操作モードの切り替えを一元的に行う共通関数。左のツールバーの選択・頂点の選択・キャンバス移動・塗りつぶし・グラデーションのボタン
     * （`selectTool`経由の`toolActions`から`selectModeTool`経由）、図形のツール・数字キー（`selectShapeTool`経由）、
     * キー`V`・`A`・`H`・`F`・`G`（`KeyboardShortcuts`の`setMode`から`selectModeTool`経由）、「下絵」のボタンとキー`U`（`startUnderlayTool`から`selectModeTool`経由）、貼り付け・同じ位置に貼り付け・全選択・選択の反転・スポイトの開始
     * （いずれも`ensureSelectMode`経由）、キャンバスの切り替え（`prepareSwitch`）・インポート（`prepareInsert`）、
     * 起動時の初期化から呼び出される。
     * InputTrackerへのモード切り替え要求の後、切替後に`inputTracker.getMode()`・`getShapeType()`で
     * 実際の内部状態を読み返し、`resolveActiveTool`で求めたツールを押し込みにする（オプションバーの出すまとまりも同じツールに合わせる。未知の値が渡され
     * InputTracker側で無視された場合でも、UI表示と内部状態が乖離しないようにするため）。
     * applyModeを通ったらスポイトの待ち受けは必ずやめる（`styleEyedropper.stop()`）。待ち受け中だったときは
     * stopの通知によるsyncToolPaletteと末尾の呼び出しの2回呼ばれ得るが、同じ結果を設定するだけで害はない。
     * @param {'select'|'vertex'|'create'|'pan'|'fill'|'gradient'|'underlay'} mode - 切り替え先の操作モード（OperationModeの値）
     */
    function applyMode(mode) {
        inputTracker.setMode(mode);
        styleEyedropper.stop();
        syncToolPalette();
    }

    /**
     * 操作モードが選択モード以外なら、先に`applyMode(OperationMode.SELECT)`で選択モードへ切り替える（すでに選択モードなら何もしない）。
     * 全選択・貼り付け・同じ位置に貼り付け・選択の反転・スポイトの開始が共通に使う前処理（同じ前処理を各所に書かないため）。
     * 判定は現在の操作モードの照会だけで、切り替えは`applyMode`の経路（作成途中の図形の破棄・押し込みの同期。選択の扱いは`InputTracker.setMode`が決め、ペン・曲線ツール・フリーハンドで選んでいるときは保ち、それ以外は全解除）に任せる。
     */
    function ensureSelectMode() {
        if (inputTracker.getMode() !== OperationMode.SELECT) {
            applyMode(OperationMode.SELECT);
        }
    }

    /**
     * 図形種別の切り替えを一元的に行う共通関数。操作モードは変更しない。
     * InputTrackerへの図形種別切り替え要求の後、切替後に`inputTracker.getMode()`・`getShapeType()`で
     * 実際の内部状態を読み返し、`resolveActiveTool`で求めたツールを押し込みにする（オプションバーの出すまとまりも同じツールに合わせる）
     * （未知の値が無視された場合でもUIと内部状態を一致させるため）。
     * @param {string} type - 切り替え先の図形種別（`SHAPE_TYPES`のいずれか）
     */
    function applyShapeType(type) {
        inputTracker.setShapeType(type);
        syncToolPalette();
    }

    /**
     * ツールの切り替えでモードを選ぶ（左のツールバーの選択・頂点の選択・キャンバス移動・塗りつぶし・グラデーションのボタンと、キー`V`・`A`・`P`・`H`・`F`・`G`の共通経路）。
     * 線を引いている途中なら描いた分を残して終えてから（`inputTracker.finishLineDrawing()`。判定は`InputTracker`が持つ）
     * `applyMode`で切り替える。貼り付け・全選択・キャンバスの切り替え等の`applyMode`の経路は通らない（作成途中の線は`applyMode`の切り替えで、`InputTracker.setMode`が進行中の操作を打ち切って捨てる）。
     * @param {'select'|'vertex'|'create'|'pan'|'fill'|'gradient'|'underlay'} mode - 切り替え先の操作モード（OperationModeの値）
     */
    function selectModeTool(mode) {
        inputTracker.finishLineDrawing();
        applyMode(mode);
    }

    /**
     * 図形のツールを選ぶ。左のツールバーの図形のボタンと数字キーの共通経路。
     * 先に、線を引いている途中なら描いた分を残して終える（`inputTracker.finishLineDrawing()`。同じペン・曲線のツールを選び直したときも含む）。
     * 図形作成モード以外では先に図形作成モードへ切り替えてから、図形種別を切り替える。
     * @param {string} type - 選ぶ図形種別（`SHAPE_TYPES`のいずれか）
     */
    function selectShapeTool(type) {
        inputTracker.finishLineDrawing();
        if (inputTracker.getMode() !== OperationMode.CREATE) {
            applyMode(OperationMode.CREATE);
        }
        applyShapeType(type);
    }

    /**
     * スポイトの待ち受けを始める（左のツールバーのスポイトのボタンとキー`I`の同一経路。どちらもこの関数を呼ぶ）。
     * 先に、線を引いている途中なら描いた分を残して終える（`inputTracker.finishLineDrawing()`）。
     * 選択モード以外なら先に選択モードへ切り替え（`ensureSelectMode`。待ち受けは切り替えの後に始まる）、
     * 待ち受けを始める。すでに待ち受け中なら何も変わらない。判定は持たない。
     */
    function startEyedropper() {
        inputTracker.finishLineDrawing();
        ensureSelectMode();
        styleEyedropper.start();
    }

    /**
     * 「下絵」ツールを選ぶ（左のツールバーの「下絵」のボタンとキー`U`の同一経路。どちらもこの関数を呼ぶ）。
     * `selectModeTool`で「下絵」ツールへ切り替えた後、下絵を表示にする（ツールを選んだら表示にする決まりはここ1か所）。判定は持たない。
     */
    function startUnderlayTool() {
        selectModeTool(OperationMode.UNDERLAY);
        displayState.setUnderlayVisible(true);
    }

    /**
     * ツールの識別子から操作への対応表。識別子は`TOOL_IDS`と同じ（同じ並び）。
     * 選択・頂点の選択・キャンバス移動・塗りつぶし・グラデーションは`selectModeTool`、スポイトは`startEyedropper`、「下絵」は`startUnderlayTool`、図形は`selectShapeTool`の経路を通る。
     * @type {Object<string, function(): void>}
     */
    const toolActions = {
        [OperationMode.SELECT]: () => selectModeTool(OperationMode.SELECT),
        [OperationMode.VERTEX]: () => selectModeTool(OperationMode.VERTEX),
        [OperationMode.PAN]: () => selectModeTool(OperationMode.PAN),
        [EYEDROPPER_TOOL_ID]: () => startEyedropper(),
        [OperationMode.FILL]: () => selectModeTool(OperationMode.FILL),
        [OperationMode.GRADIENT]: () => selectModeTool(OperationMode.GRADIENT),
        [OperationMode.UNDERLAY]: () => startUnderlayTool(),
        ...Object.fromEntries(SHAPE_TYPES.map((type) => [type, () => selectShapeTool(type)])),
    };

    /**
     * 左のツールバーのボタンが押されたときの処理（ToolPaletteへ`onToolSelected`として渡す）。
     * 対応表に無い識別子は無視する（判定ではなく一覧外の識別子に対する防御のみ）。
     * @param {string} toolId - 選ばれたツールの識別子（`TOOL_IDS`のいずれか）
     */
    function selectTool(toolId) {
        const action = toolActions[toolId];
        if (action) {
            action();
        }
    }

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

    /**
     * 貼り付け系の操作（`Ctrl`+`V`の貼り付け・`Ctrl`+`Shift`+`V`の同じ位置に貼り付け）の共通の前処理。
     * クリップボードが空なら何もしない（操作モードも切り替えない）。空でなければ`ensureSelectMode()`で
     * 選択モードへ切り替えてから、渡された貼り付けの手順を呼ぶ。判定は`isEmpty()`の照会だけで、
     * 貼り付けの中身（ずらし量・追加・選択・記録）は`clipboardController`・`ShapeInserter`が持つ。
     * @param {() => boolean} pasteDocument - 貼り付けの手順（`clipboardController.paste`または`pasteInPlace`の呼び出し）
     * @returns {boolean} 常にtrue（ブラウザ標準の貼り付けを起こさないため）
     */
    function performPaste(pasteDocument) {
        if (clipboardController.isEmpty()) {
            return true;
        }
        ensureSelectMode();
        pasteDocument();
        return true;
    }

    // 7.6. キャンバス管理（キャンバス一覧・自動保存・ファイル操作・キャンバスパレット）配線
    // 処理本体（起動時の復元・開く・新規作成・名前の変更・削除・切り替え処理・自動保存）はCanvasLibrary（edit/）が、
    // ファイル操作（出力（JS）・出力（PNG）・開く（ファイル）・インポート）の組み立てはCanvasFileOperations（edit/）が持ち、
    // ここは生成・注入コールバック・表示の同期・イベントの配線のみを行う。
    // applyMode・viewTransform・historyManagerの生成後であること（切り替え処理の前提）。

    // 切り替え処理の手順1（進行中の入力操作の中断と選択モードへの切り替え）はapplyModeの経路、
    // ビュー変換の初期表示化はresetViewToCenter()（原点をキャンバス中央へ）を注入する（再描画・UI同期は既存のonChange経路に任せる）
    // confirmOpenUnsavedが使うcanvasPaletteは後でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ
    // （起動時の#createAndEnterでは呼ばれない）
    const canvasStorage = new CanvasStorage();
    const canvasLibrary = new CanvasLibrary({
        storage: canvasStorage,
        model,
        historyManager,
        prepareSwitch: () => applyMode(OperationMode.SELECT),
        resetView: () => resetViewToCenter(),
        confirmOpenUnsaved: () => canvasPalette.confirmOpenUnsaved()
    });

    // 折りたたみの変化（履歴に入らない）の自動保存の予約。保存の可否・保留はCanvasLibraryが判断する
    model.onCollapsedChange(() => canvasLibrary.requestSave());

    // 開いているキャンバスの切り替えで下絵を読み直し、削除・起動時に一覧に無いキャンバスの下絵を消す（判定はUnderlayController）
    canvasLibrary.onChange(() => underlayController.handleCanvasLibraryChange(canvasLibrary.getState()));

    // ファイル操作（出力（JS）・出力（PNG）・zipで保存・開く（ファイル）・インポート）の受理・処理中・知らせはCanvasFileOperationsが持つ。
    // zipで保存の手順（照会→中身の一覧→JS→ダウンロード）はCanvasZipExporter（edit/）が持ち、CanvasFileOperationsへ注入する。
    // ファイルの読み書きはDocumentFileIOのインスタンス1つをCanvasFileOperationsとCanvasZipExporterで共有し、インポートの前提（選択モード）はprepareInsertで満たす
    // 開く（ファイル）で名前がぶつかったときの小窓はCanvasNameConflictDialogが、リネームの欄はcanvasPaletteが持つ。
    // canvasPaletteは後でconst宣言されるが、promptCanvasName・confirmDropFilesが呼ばれるのは起動後の利用者の操作のみ
    // ドロップの読み込みの受け口は7.6.1.のFileDropWiring（wiring/）、手順はCanvasDropImporter（edit/）、受理と処理中はCanvasFileOperationsが持つ。ここは生成と注入のみを行う。
    const canvasConflictDialog = new CanvasNameConflictDialog(document.getElementById('canvas-conflict-dialog'));
    const documentFileIO = new DocumentFileIO();
    const dropReportDialog = new DropReportDialog(document.getElementById('drop-report-dialog'));
    const canvasDropImporter = new CanvasDropImporter({
        canvasLibrary,
        fileIO: documentFileIO,
        readDroppedFolder,
        isImageFile,
        confirmFileCount: (info) => canvasPalette.confirmDropFiles(info),
        askNameConflict: (info) => canvasConflictDialog.askWithApplyToRest(info),
        promptCanvasName: (name) => canvasPalette.promptCanvasName(name),
        // キャラクターファイルをドロップで読む口と、名前の入力欄（characterImporter・characterPaletteは後の「// 8.2.」でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ）
        characterImporter: {
            importCharacter: (request) => characterImporter.importCharacter(request),
            openImported: (id) => characterImporter.openImported(id)
        },
        promptCharacterName: (name) => characterPalette.promptCharacterName(name),
        loadUnderlay: (file) => underlayController.loadImage(file),
        showReport: (report) => dropReportDialog.show(report)
    });
    // プロジェクトのzipのキャラクターファイル（characterFiles）の組み立てはCharacterExporter、書き出したキャラクターの印を外す口（characterMarks）はCharacterExportMarksが持つ。
    // characterExporter・characterExportMarksは後の「// 8.2.」でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ
    const canvasZipExporter = new CanvasZipExporter({
        canvasLibrary,
        fileIO: documentFileIO,
        characterFiles: {
            planProject: (request) => characterExporter.planProject(request),
            buildProjectFiles: (plan) => characterExporter.buildProjectFiles(plan)
        }
    });
    const canvasFileOperations = new CanvasFileOperations({
        fileIO: documentFileIO,
        zipExporter: canvasZipExporter,
        characterMarks: { markExported: (records) => characterExportMarks.markExported(records) },
        canvasLibrary,
        inserter: shapeInserter,
        model,
        extentReader: shapeExtentReader,
        pngRenderer: new SpriteRasterizer(),
        prepareInsert: () => applyMode(OperationMode.SELECT),
        askNameConflict: (info) => canvasConflictDialog.ask(info),
        promptCanvasName: (name) => canvasPalette.promptCanvasName(name),
        dropImporter: canvasDropImporter,
        // スプライトのJS以外のファイルの種類の読み取り（FileContentReaderのFileKindReader）
        fileKinds: [{ kind: 'character', label: 'キャラクターファイル', readText: (text) => CharacterModuleExporter.readModuleText(text) }],
        // キャラクターファイルを開く口と、処理中の後にキャラクターエディタを出す口（characterFileOperations・characterImporterは後の「// 8.2.」でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ）
        characterReader: {
            openCharacterFile: (request) => characterFileOperations.openCharacterFile(request),
            showOpenedCharacter: () => characterImporter.showOpenedCharacter()
        }
    });

    // 出力（PNG）の小窓の配線はPngExportWiring（wiring/）が、幅と高さの記憶はPngSizeStorage（io/）が、
    // PNGの描き出しはSpriteRasterizer（io/。上のCanvasFileOperationsへ注入）が持つ。ここは生成・注入のみを行う。
    const pngSizeStorage = new PngSizeStorage();
    const pngExportWiring = new PngExportWiring({
        dialogElement: document.getElementById('png-export-dialog'),
        sizeStorage: pngSizeStorage,
        exportPng: (width, height) => canvasFileOperations.exportPng(width, height)
    });

    // キャンバスパレットの操作は通知をCanvasLibrary／CanvasFileOperationsへ渡すのみ（受理判定は各クラスが行う。プロジェクト・フォルダの開閉・作る・名前の変更・削除も同じ）。
    // プロジェクトの一覧（▾）で選ばれた切り替えも同じくCanvasLibraryへ渡すだけ。
    // 行のボタンと下端の＋キャンバス・＋フォルダ・プロジェクトの一覧の「プロジェクト新規作成」のロックは規則isCanvasManageLocked（メニューの新規・開くと同じ関数）を注入する。
    // 下端の＋キャンバスはメニューの「新規」と同じcanvasLibrary.createCanvas()を呼ぶだけ（置き場所・名前はCanvasLibraryが決める）。新規作成・出力（JS）・出力（PNG）はメニューから呼ぶ。
    // 行の📤はCanvasFileOperationsのexportCanvasSprite（キャンバスの行）・exportContainerZip（フォルダ・プロジェクトの行）へ渡すだけ。
    // 名前の欄のキーの判定は図形の一覧と同じ規則resolveNameEditKeyを注入する（判定を2か所に書かない）。
    // 名前のダブルクリックの見分けは規則isDoublePressを注入する。
    // 行の押下・直後のclickの抑止はcanvasListRowDrag（下の行で後に宣言されるが、呼ばれるのは起動後の利用者の操作のみ）へ渡すだけ
    const canvasPalette = new CanvasPalette(document.getElementById('canvas-list-panel'), {
        onOpen: (id) => canvasLibrary.openCanvas(id),
        onRename: (id, name) => canvasLibrary.renameCanvas(id, name),
        onExportCanvas: (id) => canvasFileOperations.exportCanvasSprite(id),
        onExportContainer: (id) => canvasFileOperations.exportContainerZip(id),
        onDelete: (id) => canvasLibrary.deleteCanvas(id),
        onSwitchProject: (id) => canvasLibrary.switchProject(id),
        onToggle: (id) => canvasLibrary.toggleNodeCollapsed(id),
        onRenameNode: (id, name) => canvasLibrary.renameNode(id, name),
        // プロジェクトの削除は、中のキャラクターも一緒に消す手順（characterLibraryは後で宣言されるが、呼ばれるのは起動後の利用者の操作のみ）
        onDeleteNode: (id) => characterLibrary.deleteNodeWithCharacters(id, (nodeId) => canvasLibrary.deleteNode(nodeId)),
        countProjectCharacters: (projectId) => characterLibrary.countProjectCharacters(projectId),
        // 削除の確認の文に足す「使っているキャラクター」の文（characterCanvasLinkは後で宣言されるが、呼ばれるのは起動後の利用者の操作のみ）
        describeCanvasUsage: (id) => characterCanvasLink.describeCanvasUsage(id),
        onCreateCanvas: () => canvasLibrary.createCanvas(),
        onCreateProject: () => canvasLibrary.createProject(),
        onCreateFolder: () => canvasLibrary.createFolder(),
        onRowPress: (id, event) => canvasListRowDrag.press(id, event),
        consumeSuppressedClick: () => canvasListRowDrag.consumeSuppressedClick(),
        onOpenFile: (file) => canvasFileOperations.openFile(file),
        onImportFile: (file) => canvasFileOperations.importFile(file),
        onUnderlayFile: (file) => underlayController.loadImage(file),
        isManageLocked: isCanvasManageLocked,
        resolveNameEditKey,
        isDoublePress
    });

    // キャンバスの一覧の行のドラッグ（移す）の進行。ロックは行のボタンと同じ規則isCanvasManageLockedを注入する。
    // isOtherDragging（ほかのドラッグ中は始めない）が読むitemListWiring・sidePanelWiringは後で宣言されるが、呼ばれるのは起動後の利用者の操作のみ
    const canvasListRowDrag = new CanvasListRowDrag({
        palette: canvasPalette,
        getRows: () => canvasLibrary.getState().rows,
        isLocked: () => isCanvasManageLocked(canvasFileOperations.getState()),
        isOtherDragging: () => inputTracker.isDragging() || itemListWiring.isRowDragging() || sidePanelWiring.isDragging(),
        resolveDropParent: (id, targetId) => canvasLibrary.resolveDropParent(id, targetId),
        applyMove: (id, parentId) => canvasLibrary.moveNode(id, parentId)
    });

    const canvasNameDisplayEl = document.getElementById('canvas-name-display');
    const canvasLoadingCoverEl = document.getElementById('canvas-loading-cover');

    /**
     * 開いているキャンバスの名前の表示（`#canvas-name-display`）を、`canvasLibrary.getState()`に同期する。
     * ページのタイトル（`document.title`）は書かない（書くのは`EditorModeWiring`だけ。キャラクターエディタの間もキャンバスの通知が来て、書き戻してしまうため）。
     * 読み込み中は「読み込み中…」。`openCanvasName`が`null`のとき
     * （起動時の読み込み中と、開いているキャンバスの記録の削除に成功してから切り替えが完了するまで）も同様に「読み込み中…」と表示する。それ以外はキャンバス名とし、
     * 保存の問題があるとき（`hasSaveProblem`）は表示の先頭に`⚠ `を付ける。長い名前は省略表示されるため、
     * 名前全体を`title`属性に設定する。canvasLibrary.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。
     * 表示要素が無ければ表示の更新は行わない。
     */
    function syncCanvasNameDisplay() {
        const state = canvasLibrary.getState();
        const name = state.openCanvasName;
        const isLoading = state.loading || name === null;
        const label = isLoading ? '読み込み中…' : name;
        if (canvasNameDisplayEl) {
            canvasNameDisplayEl.textContent = (state.hasSaveProblem ? '⚠ ' : '') + label;
            canvasNameDisplayEl.title = isLoading ? '' : name;
        }
    }

    /**
     * 読み込み中の覆い要素（`#canvas-loading-cover`）の表示を`canvasLibrary.getState().loading`に同期する
     * （読み込み中なら表示、それ以外は非表示。`hidden`属性の切り替えのみ）。
     * 目的：起動時の読み込み完了まで、キャンバスへのマウス入力（図形作成・選択・ドラッグ・パン・ホイールズーム）を
     * 前面の覆い要素で遮り、読み込み完了時の切り替え処理（図形一式の入れ替え・履歴のリセット）で利用者の操作が消されたり、
     * 別のキャンバスに保存されたりしないようにする。覆い要素はindex.htmlの時点で表示状態で始まる。
     * canvasLibrary.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。要素が無ければ`console.warn`のみ。
     * キーボードショートカットは読み込み中も働く（`KeyboardShortcuts`は読み込みの状態を見ず、覆いが遮るのはキャンバスの領域へのマウス入力だけ）。
     * 覆いを消すのはこの関数だけで、起動の初期化が途中で失敗してこの関数（と`canvasLibrary.start()`による読み込みの完了）まで届かないと、覆いは消えない（その場合はコンソールのエラーを確認する）。
     */
    function syncLoadingCover() {
        if (!canvasLoadingCoverEl) {
            console.warn('読み込み中の覆い要素（#canvas-loading-cover）が見つかりません。');
            return;
        }
        canvasLoadingCoverEl.hidden = !canvasLibrary.getState().loading;
    }

    // キャンバス一覧の状態の変化（名前の変更・切り替え・削除・読み込み完了・保存の問題）で表示を直ちに更新する
    canvasLibrary.onChange(syncCanvasNameDisplay);
    canvasLibrary.onChange(syncLoadingCover);
    // パレットの表示同期は、canvasLibrary.onChangeの転送を含むcanvasFileOperations.onChangeの1経路で行う
    canvasFileOperations.onChange(() => canvasPalette.render(canvasFileOperations.getState()));

    // ページ非表示時（タブの切り替え・閉じる・再読み込み）に保留中の自動保存を直ちに確定する
    // （作業データの取得と書き込みの開始はハンドラ内で同期的に行われる）。キャラクターの分も同じ（characterLibraryは後の「// 8.2.」でconst宣言されるが、呼ばれるのは起動完了後）
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
            canvasLibrary.flushPendingSave();
            characterLibrary.flushPendingSave();
        }
    });
    window.addEventListener('pagehide', () => {
        canvasLibrary.flushPendingSave();
        characterLibrary.flushPendingSave();
    });
    // 保存に失敗した変更など、ページを離れると失われる変更があるときは再読み込み・タブを閉じる前に確認を出す（キャンバスかキャラクターのどちらかにあれば出す）
    window.addEventListener('beforeunload', (event) => {
        if (canvasLibrary.hasUnsavedChanges() || characterLibrary.hasUnsavedChanges()) {
            event.preventDefault();
            event.returnValue = true;
        }
    });

    // 7.6.1. ファイル・フォルダのドロップ（開く・インポート・下絵）と下絵の貼り付けの配線。公開メソッドは無いのでインスタンスは保持しない（AltKeyGuardと同じ）
    // ドロップの読み込みの受け口はFileDropWiring（wiring/）、手順はCanvasDropImporter（edit/。7.6.で生成）、受理と処理中はCanvasFileOperationsが持つ。ここは生成と注入のみを行う。
    // 下絵の貼り付け（paste）だけUnderlayWiringが持つ（落とした画像はCanvasDropImporterが下絵へ渡す）
    // 下絵の貼り付けだけ、今のモードがベクターエディタのときだけ働く（isActive。キャラクターエディタの間に下絵を読み込まない）。
    // ファイル・フォルダのドロップは両方のモードで受け付け、キャラクターエディタでは画像を下絵にせず（isCharacterMode）、キャラクターファイルとキャンバスのファイルを読む。
    new UnderlayWiring({
        getMode: () => inputTracker.getMode(),
        loadImage: (blob) => underlayController.loadImage(blob),
        isActive: () => editorModeState.isVector()
    });
    new FileDropWiring({
        band: new FileDropBand(document.getElementById('file-drop-band')),
        getFileState: () => canvasFileOperations.getState(),
        captureDrop: (transfer) => captureDroppedItems(transfer),
        onDrop: (captured, shiftKey, isCharacterMode) => { void canvasFileOperations.importDrop(captured, shiftKey, { isCharacterMode }); },
        isCharacterMode: () => editorModeState.isCharacter()
    });

    // 7.7. オプションバー（スタイルのまとまり）配線
    // 表示（描き分け・入力値の受け取り）はOptionBarStyleGroup（palette/）が、変更の手順（選択中の図形または
    // 直前に使った値への適用・履歴への記録・カラーピッカーの開いた記録）はShapeStyleEditor（edit/）が持ち、ここは生成・注入・同期のみを行う。
    // 表示の同期はmodel.onChangeのみで行う（機能専用の同期経路は足さない）。
    // まとまりを足すときは、まとまりごとにこのブロックと同じ形のブロックと、7.17.1.のsyncOptionBarGroupVisibilityへの1行を足す（既存のまとまりの配線は変えない）。
    // コールバックはshapeStyleEditorのメソッドを呼ぶだけで、判定を持たない。
    // inputTracker.isDragging()は見ない（ここでは判定しない）。見ると、太さの欄に打ち込んで`Enter`を押さずにキャンバスを押したときに入力が失われる（理由の詳細はShapeStyleEditorのクラスのJSDoc）。
    const shapeStyleEditor = new ShapeStyleEditor({ model, editRecorder: historyManager, measureGeometryBounds: (shapes) => shapeExtentReader.getShapesGeometryBounds(shapes) });
    // 小窓の配線はColorPickerWiring（wiring/）が持ち、線・塗りを知らない。ここは生成とつなぎだけ。
    const colorPickerWiring = new ColorPickerWiring({ dialogElement: document.getElementById('color-picker-dialog') });

    /**
     * 線・塗りの色の欄が押されたとき、カラーピッカーの小窓を開く。開いた記録は`shapeStyleEditor`が持ち、
     * 小窓へは初めの色・押した欄の要素・反映／確定／取り消しの3つの知らせ先を渡すだけ。開けなかったとき（`false`）は開いた記録を閉じる。
     * @param {'stroke'|'fill'|'gradientStart'|'gradientEnd'} target 色の項目（`'gradientStart'`・`'gradientEnd'`は塗りの設定の小パネルのグラデーションの色の欄）
     * @param {HTMLElement} anchorElement 押した色の欄（小窓を出す位置の手がかり）
     * @returns {void}
     */
    function openStyleColorPicker(target, anchorElement) {
        const opened = colorPickerWiring.open({
            color: shapeStyleEditor.beginColorEdit(target),
            anchorElement,
            onChange: (color) => shapeStyleEditor.previewColorEdit(color),
            onCommit: (color) => shapeStyleEditor.commitColorEdit(color),
            onCancel: () => shapeStyleEditor.cancelColorEdit()
        });
        if (!opened) {
            shapeStyleEditor.cancelColorEdit();
        }
    }

    const optionBarStyleGroup = new OptionBarStyleGroup(document.getElementById('option-style-group'), {
        onStrokeToggle: () => shapeStyleEditor.toggleStrokeEnabled(),
        onFillToggle: () => shapeStyleEditor.toggleFillEnabled(),
        onStrokeWidthChange: (text) => shapeStyleEditor.setStrokeWidth(text),
        onColorOpen: (target, anchorElement) => openStyleColorPicker(target, anchorElement),
        // 塗りの色の欄が小パネルを開く場合（グラデーションの図形がある）。fillSettingsPanelは下で生成する（押されるのは生成後）。2つの小パネルは同時に開かないので線の設定の小パネルを先に閉じる
        onFillSettingsOpen: () => {
            strokeSettingsPanel.close();
            fillSettingsPanel.open();
        }
    });

    // 「線の設定」の小パネル（スタイルのまとまりの中。開閉・選択の欄の表示はStrokeSettingsPanel（palette/）が持つ）。
    // 選択の欄の押下は欄の名前ごとにshapeStyleEditorの変更メソッドへつなぐ（欄を足すときはここへ1行足す。手順はindex.htmlの小パネルの欄の直前のコメント）。
    const strokeSettingsPanel = new StrokeSettingsPanel(document.getElementById('toolbar'), {
        onOptionSelect: {
            position: (value) => shapeStyleEditor.setStrokePosition(value),
            cap: (value) => shapeStyleEditor.setStrokeCap(value),
            join: (value) => shapeStyleEditor.setStrokeJoin(value)
        }
    });

    // 「塗りの設定」の小パネル（スタイルのまとまりの中。開閉・種類のボタン・グラデーションの色の欄の表示はFillSettingsPanel（palette/）が持つ）。
    // 種類のボタンはshapeStyleEditor.setFillTypeへ、グラデーションの色の欄はカラーピッカー（openStyleColorPicker）へつなぐだけ。
    const fillSettingsPanel = new FillSettingsPanel(document.getElementById('toolbar'), {
        onTypeSelect: (type) => shapeStyleEditor.setFillType(type),
        onColorOpen: (target, anchorElement) => openStyleColorPicker(target, anchorElement)
    });

    /**
     * オプションバーのスタイルのまとまりの表示を、`shapeStyleEditor.getPanelView()`（選択中の図形、
     * 選択がなければ直前に使った値）に同期する（`optionBarStyleGroup.render`）。
     * 線の設定の小パネルの選択の欄も同じ`view`の`strokeOptions`で描く（`strokeSettingsPanel.render`。`getPanelView()`は1回だけ呼ぶ）。
     * 塗りの設定の小パネル・塗りの色の欄の見本と押下も同じ`view`の`fillSettings`で描く（`fillSettingsPanel.render`。塗りの色の欄の分は`optionBarStyleGroup.render`が`view.fillSettings`から読む）。
     * model.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。
     * DOMの更新はOptionBarStyleGroup・StrokeSettingsPanel・FillSettingsPanelが担い、ここは橋渡しのみ。
     */
    function syncOptionBarStyleGroup() {
        const view = shapeStyleEditor.getPanelView();
        optionBarStyleGroup.render(view);
        strokeSettingsPanel.render(view.strokeOptions);
        fillSettingsPanel.render(view.fillSettings);
    }

    model.onChange(syncOptionBarStyleGroup);

    // 7.8. 重なり順（キー）配線
    // 変更の手順（並びを変える1件の編集操作）はShapeOrderEditor（edit/）が、並べ替えの規則はShapeOrderRules（edit/）が持ち、
    // ここは生成・注入のみを行う。重なり順の変更はキー（Home/PageUp/PageDown/End）から呼ばれる。
    const shapeOrderEditor = new ShapeOrderEditor({ model, editRecorder: historyManager });

    // まとめる・解除・空のフォルダ・削除の手順（1件の編集操作）はGroupEditor（edit/）が持つ。ここは生成・注入のみ
    const groupEditor = new GroupEditor({ model, editRecorder: historyManager, getMode: () => inputTracker.getMode() });

    /**
     * 選択中の図形の重なり順を変える。キー（Home/PageUp/PageDown/End）の経路
     * （キーはこの関数のみを呼び、shapeOrderEditor.applyを直接呼ばない）。
     * (1) ドラッグ中（InputTracker.isDragging()が真）なら何もせずfalse（不受理）。キーの受理判定とは別に、
     *     この関数の呼び出し元が増えても、ドラッグ中に並びが変わらないようここで判定する。
     * (2) それ以外はshapeOrderEditor.apply(operation)の結果を返す。
     * @param {string} operation - ShapeOrderOperationの値
     * @returns {boolean} 並びを変えた場合のみtrue（不受理・並びが変わらない操作ではfalse）
     */
    function performShapeOrder(operation) {
        if (inputTracker.isDragging()) {
            return false;
        }
        return shapeOrderEditor.apply(operation);
    }

    // 7.9. 微調整（矢印キー）配線
    // 動かす対象の決定とまとめの鍵はNudgeTargetRules（core/）が、動かす1件の編集操作はNudgeEditor（edit/）が持ち、
    // ここは生成・注入のみを行う（判定・計算を書かない）。再描画・UI同期は既存のmodel.onChange・historyManager.onChangeの経路のみで行う。
    const nudgeEditor = new NudgeEditor({ model, editRecorder: historyManager, getMode: () => inputTracker.getMode() });

    // 7.10. オプションバー（位置のまとまり）配線
    // 表示（X・Yの数値の欄）はOptionBarPositionGroup（palette/）が、欄の内容と移動量の規則はPositionInputRules（edit/）が、
    // 手順はPositionInputEditor（edit/）が、移動と記録はNudgeEditor（7.9.で生成した同じインスタンス）が持つ。
    // ここは生成・注入・同期のみを行う（判定・計算を書かない）。表示の同期はmodel.onChangeのみで行う（機能専用の同期経路は足さない）。
    // shapeExtentReader（edit/ShapeExtentReader。状態を持たない照会）は、renderCurrentStateとInputTrackerの注入も使うため「// 4.」で生成済み。
    // DisplayWiringが内部に持つものとは別の、生成済みの同じインスタンスをここでも使う（新しいインスタンスは作らない）。
    const positionInputEditor = new PositionInputEditor({
        model,
        getMode: () => inputTracker.getMode(),
        shapeExtentReader,
        nudgeEditor,
        getReferencePoint: () => transformInputSettings.getReferencePoint()
    });

    // 欄の文字列をそのまま渡し、戻り値をそのまま返すだけ（isDragging()は見ない。見ると打ち込んだ値が失われる）
    const optionBarPositionGroup = new OptionBarPositionGroup(document.getElementById('option-position-group'), {
        onPositionChange: (axis, text) => positionInputEditor.setPosition(axis, text)
    });

    /**
     * オプションバーの位置のまとまりのX・Yの欄の表示を、現在の選択・操作モードの実値（positionInputEditor.getPositionView()）に
     * 同期する（optionBarPositionGroup.render）。
     * model.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。DOMの更新はOptionBarPositionGroupが担い、ここは橋渡しのみ。
     */
    function syncOptionBarPositionGroup() {
        optionBarPositionGroup.render(positionInputEditor.getPositionView());
    }

    model.onChange(syncOptionBarPositionGroup);
    // 基準点のボタンを押したとき、図形が変わらなくても（model.onChangeが来なくても）位置の欄を基準点の位置に直す
    transformInputSettings.onChange(syncOptionBarPositionGroup);

    // 7.11. オプションバー（整列・分布のまとまり）配線
    // 表示（8ボタンの押せる/押せない）はOptionBarAlignGroup（palette/）が、変更の手順（1件の編集操作と各操作で動くかの照会）は
    // ShapeAlignEditor（edit/）が、移動量の規則はShapeAlignRules（edit/）が、外枠の照会は4.で生成した同じshapeExtentReaderが持つ。
    // ここは生成・注入・同期のみを行う（判定・計算を書かない）。表示の同期はmodel.onChangeのみで行う（機能専用の同期経路は足さない）。
    // キーボードショートカットは割り当てない（ボタンのみ）。
    const shapeAlignEditor = new ShapeAlignEditor({ model, editRecorder: historyManager, shapeExtentReader });

    /**
     * 選択中の図形を整列・分布する。オプションバーの整列・分布のボタンの経路（キーは割り当てない）。
     * (1) ドラッグ中（InputTracker.isDragging()が真）なら何もせずfalse（不受理）。メニューの項目はショートカット以外の
     *     呼び出し元のため、中ボタンのパン中に左クリックで押される場合に備えてここで判定する。
     *     ドラッグが開いている編集操作とbeginEdit／commitEditの対を崩さないため（重なり順のperformShapeOrderと同じ。
     *     位置の欄・スタイルの欄は打ち込んだ値を失わないためisDragging()を見ず、拒まない）。
     * (2) それ以外はshapeAlignEditor.apply(operation)の結果を返す。
     * @param {string} operation - ShapeAlignOperationの値
     * @returns {boolean} 図形を動かした場合のみtrue（不受理・動かない操作ではfalse）
     */
    function performShapeAlign(operation) {
        if (inputTracker.isDragging()) {
            return false;
        }
        return shapeAlignEditor.apply(operation);
    }

    // 操作の文字列をそのまま渡し、戻り値をそのまま返すだけ
    const optionBarAlignGroup = new OptionBarAlignGroup(document.getElementById('option-align-group'), {
        onAlign: (operation) => performShapeAlign(operation)
    });

    /**
     * オプションバーの整列・分布のまとまりの8ボタンの押せる/押せない状態を、現在の選択と図形の外枠で各操作により
     * 図形が動くか（shapeAlignEditor.getAvailability()）に同期する（optionBarAlignGroup.render）。
     * model.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。DOMの更新はOptionBarAlignGroupが担い、ここは橋渡しのみ。
     */
    function syncOptionBarAlignGroup() {
        optionBarAlignGroup.render(shapeAlignEditor.getAvailability());
    }

    model.onChange(syncOptionBarAlignGroup);

    // 図形のパネルの不透明度の欄の配線
    // 表示（スライダー・数字の欄）はShapeOpacityField（palette/）が、欄の判定・入力の受理はOpacityFieldRules（edit/）が、
    // 手順（スライダーの途中の見た目・確定を1件の編集操作として記録）はShapeOpacityEditor（edit/）が持つ。ここは生成・注入・同期のみを行う（判定・計算を書かない）。
    const shapeOpacityEditor = new ShapeOpacityEditor({ model, editRecorder: historyManager });
    const shapeOpacityField = new ShapeOpacityField({
        rootElement: document.getElementById('shape-opacity-field'),
        onPreview: (text) => shapeOpacityEditor.previewOpacity(text),
        onPreviewEnd: () => shapeOpacityEditor.commitPreview(),
        onCommit: (text) => shapeOpacityEditor.setOpacity(text)
    });

    /**
     * 不透明度の欄の表示を、現在の選択・図形の値に同期する（shapeOpacityField.render（shapeOpacityEditor.getView()））。
     * model.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。DOMの更新はShapeOpacityFieldが担い、ここは橋渡しのみ。
     */
    function syncShapeOpacityField() {
        shapeOpacityField.render(shapeOpacityEditor.getView());
    }

    model.onChange(syncShapeOpacityField);

    // 7.13. オプションバー（大きさのまとまり）配線
    // 表示（幅・高さの欄・比率の鍵）はOptionBarSizeGroup（palette/）が、欄の内容・変換・押せる条件の規則はTransformInputRules（edit/）が、
    // 手順（1件の編集操作と表示内容の照会）はTransformInputEditor（edit/）が持つ。基準点・鍵の状態は3.4.のtransformInputSettingsが持つ。
    // ここは生成・注入・同期のみを行う（判定・計算を書かない）。外枠の照会は4.で生成した同じshapeExtentReaderを使う。
    // 表示の同期はmodel.onChangeに加え、基準点・鍵のボタンが図形を変えない（model.onChangeが来ない）ためtransformInputSettings.onChangeでも行う。
    const transformInputEditor = new TransformInputEditor({
        model,
        getMode: () => inputTracker.getMode(),
        shapeExtentReader,
        editRecorder: historyManager,
        getReferencePoint: () => transformInputSettings.getReferencePoint(),
        isAspectLocked: () => transformInputSettings.isAspectLocked()
    });

    // 欄の文字列をそのまま渡し、戻り値をそのまま返すだけ（isDragging()は見ない。見ると打ち込んだ値が失われる＝位置の欄と同じ）
    const optionBarSizeGroup = new OptionBarSizeGroup(document.getElementById('option-size-group'), {
        onSizeChange: (axis, text) => transformInputEditor.setSize(axis, text),
        onAspectLockToggle: () => { transformInputSettings.toggleAspectLock(); }
    });

    /**
     * オプションバーの大きさのまとまりの幅・高さの欄と比率の鍵の表示を、現在の選択・操作モード・外枠・鍵の実値
     * （transformInputEditor.getSizeView()）に同期する（optionBarSizeGroup.render）。
     * model.onChangeとtransformInputSettings.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。DOMの更新はOptionBarSizeGroupが担い、ここは橋渡しのみ。
     * 基準点・鍵のボタンは設定を変えるだけで図形を変えず、model.onChangeが来ないため、同期はボタンのコールバックから本関数を直接呼ばず、
     * 設定の持ち主のtransformInputSettings.onChangeに登録する（設定に依存する表示が増えても配線を直さずに済む）。
     * unitSnapSettings.onChange（DisplayWiring）と同じ形で、この通知ではキャンバスを再描画しない（基準点の印はキャンバスに出さない）。
     */
    function syncOptionBarSizeGroup() {
        optionBarSizeGroup.render(transformInputEditor.getSizeView());
    }

    model.onChange(syncOptionBarSizeGroup);
    transformInputSettings.onChange(syncOptionBarSizeGroup);

    // 7.14. オプションバー（変形のまとまり）配線
    // 表示（角度の欄・基準点の3×3・反転の2ボタン）はOptionBarTransformGroup（palette/）が、手順はTransformInputEditor（7.13.で生成した同じインスタンス）が持つ。
    // ここは生成・注入・同期とドラッグ中の受理判定のみを行う（判定・計算を書かない）。同期はmodel.onChangeとtransformInputSettings.onChangeで行う。
    /**
     * 選んでいる図形を基準点を通る縦（横）の線を軸に反転する。オプションバーの反転のボタンと反転のキーの同じ経路。
     * (1) ドラッグ中（InputTracker.isDragging()が真）なら何もせずfalse（不受理）。ドラッグが開いている編集操作と
     *     beginEdit／commitEditの対を崩さないため。
     * (2) それ以外はtransformInputEditor.flip(axis)の結果を返す。
     * @param {string} axis - FLIP_AXISの値
     * @returns {boolean} 図形を反転した場合のみtrue（不受理・押せない状態ではfalse）
     */
    function performFlip(axis) {
        if (inputTracker.isDragging()) {
            return false;
        }
        return transformInputEditor.flip(axis);
    }

    // 角度の文字列・基準点の名前・反転の軸をそのまま渡すだけ
    const optionBarTransformGroup = new OptionBarTransformGroup(document.getElementById('option-transform-group'), {
        onAngleChange: (text) => transformInputEditor.rotateBy(text),
        onReferencePointSelect: (referencePoint) => { transformInputSettings.setReferencePoint(referencePoint); },
        onFlip: (axis) => performFlip(axis)
    });

    /**
     * オプションバーの変形のまとまりの角度の欄・基準点の3×3・反転の2ボタンの表示を、現在の選択・操作モード・基準点の実値
     * （transformInputEditor.getTransformView()）に同期する（optionBarTransformGroup.render）。
     * model.onChangeとtransformInputSettings.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。DOMの更新はOptionBarTransformGroupが担い、ここは橋渡しのみ。
     */
    function syncOptionBarTransformGroup() {
        optionBarTransformGroup.render(transformInputEditor.getTransformView());
    }

    model.onChange(syncOptionBarTransformGroup);
    transformInputSettings.onChange(syncOptionBarTransformGroup);

    // 7.15. 図形の一覧配線
    // 表示・サムネイル・スクロールはItemListWiring（wiring/）が、行のDOMはItemListPanel（palette/）が、判定は各規則（core/）が持つ。
    // ここは生成のみを行う（判定・計算を書かない）。外枠の照会は4.で生成した同じshapeExtentReaderを使う。同期はmodel.onChangeで行う。
    // 名前の変更の編集操作（記録つき）はItemRenameEditor（edit/）が持ち、ここで生成して渡す。
    const itemRenameEditor = new ItemRenameEditor({ model, editRecorder: historyManager });
    // 目・鍵・その行だけの表示の編集操作（記録つき）はItemStateEditor（edit/）が持ち、ここで生成して渡す。
    const itemStateEditor = new ItemStateEditor({ model, editRecorder: historyManager });
    // 複合パスの切り替えの編集操作（記録つき）はCompoundPathEditor（edit/）が持ち、ここで生成して渡す。
    const compoundPathEditor = new CompoundPathEditor({ model, editRecorder: historyManager });
    const itemListWiring = new ItemListWiring({
        model,
        shapeExtentReader,
        displayState,
        canvasLibrary,
        getMode: () => inputTracker.getMode(),
        isDragging: () => inputTracker.isDragging(),
        isPicking: () => styleEyedropper.isPicking(),
        selectSelectTool: () => selectTool(OperationMode.SELECT),
        readCtrlModifier: hasCtrlModifier,
        itemRenameEditor,
        // 行のドラッグで決まった場所へ動かす編集操作（動かすもののidと場所を渡す）。記録つきの1件はShapeOrderEditorが持つ
        applyRowDrop: (ids, place) => shapeOrderEditor.moveTo(ids, place),
        // フォルダを作るボタンが使う編集操作（7.8.で生成済み）
        groupEditor,
        // 目・鍵のアイコンが使う編集操作（上で生成）
        itemStateEditor,
        // 複合パスのボタンが使う編集操作（上で生成）
        compoundPathEditor
    });

    // 7.16. 頂点の追加・削除配線
    // 規則はshapes/PathVertexRulesとcore/VertexEditRules、手順はedit/PathVertexEditorが担い（点を入れる記録はInputTrackerが挟む。ほかは記録つきの1件）、ここは生成のみを行う（判定・計算を書かない）。
    // InputTrackerへの受け渡しは「// 4.」の第7引数（insertVertexAt・locateVertexInsertion・hasRemovableVertices・removeSelectedVertices・retractAnchorAt・beginAnchorPull・previewAnchorPull・endAnchorPull・canConvertAnchorAt・toggleAnchorAt）。操作モードの照会はinputTracker.getMode()を渡すだけで、ここでは解釈しない。
    const pathVertexEditor = new PathVertexEditor({ model, editRecorder: historyManager, getMode: () => inputTracker.getMode() });

    // 7.17. オプションバー（分割のまとまり）配線
    // 表示（「分割」「区間を消す」の押せる・押せない）はOptionBarSplitGroup（palette/）が、変更の手順（1件の編集操作と押せるかの照会）は
    // PathSplitEditor（edit/）が、切れる点・ピースの組み立て・押せるかの判定はPathSplitRules（shapes/）が持つ。
    // ここは生成・注入・同期とドラッグ中の受理判定のみを行う（判定・計算・操作モードの判定を書かない）。表示の同期はmodel.onChangeのみで行う
    // （モードの切り替えは選択の解除の通知で追従する。機能専用の同期経路は足さない）。キーボードショートカットは割り当てない（ボタンのみ）。
    const pathSplitEditor = new PathSplitEditor({ model, editRecorder: historyManager, getMode: () => inputTracker.getMode() });

    /**
     * 頂点の選択で選んだ点での分割・選んでいる区間の削除を行う。オプションバーの「分割」「区間を消す」ボタンの経路（キーは割り当てない）。
     * (1) ドラッグ中（InputTracker.isDragging()が真）なら何もせずfalse（不受理）。ドラッグが開いている編集操作と
     *     beginEdit／commitEditの対を崩さないため。
     * (2) それ以外はapplySplit()の結果を返す。
     * @param {() => boolean} applySplit pathSplitEditorの操作のメソッド（splitAtSelectedVertices／deleteSelectedSegments）を呼ぶ関数
     * @returns {boolean} 図形を変えた場合のみtrue（不受理・変わらない操作ではfalse）
     */
    function performPathSplit(applySplit) {
        if (inputTracker.isDragging()) {
            return false;
        }
        return applySplit();
    }

    // 戻り値をそのまま返すだけ
    const optionBarSplitGroup = new OptionBarSplitGroup(document.getElementById('option-split-group'), {
        onSplit: () => performPathSplit(() => pathSplitEditor.splitAtSelectedVertices()),
        onDeleteSegments: () => performPathSplit(() => pathSplitEditor.deleteSelectedSegments())
    });

    /**
     * オプションバーの分割のまとまりの2つのボタンの押せる・押せない表示を、現在の選択・頂点の選択・図形の状態に同期する
     * （optionBarSplitGroup.render（pathSplitEditor.getAvailability()））。
     * model.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。DOMの更新はOptionBarSplitGroupが担い、ここは橋渡しのみ。
     */
    function syncOptionBarSplitGroup() {
        optionBarSplitGroup.render(pathSplitEditor.getAvailability());
    }

    model.onChange(syncOptionBarSplitGroup);

    // 7.17.0.0. メニュー「パス」の「パスに変換」配線
    // 変える図形の判定・パスの組み立ては shapes/PathConvertRules が、1件の編集の手順と押せるかの照会は edit/PathConvertEditor が持つ。
    // ここは生成とドラッグ中の受理だけを行う（判定・計算を書かない）。キー・オプションバーのボタンは無く、メニューの項目（MENU_DEFINITIONSのconvertToPath）だけ。
    const pathConvertEditor = new PathConvertEditor({ model, editRecorder: historyManager });

    /**
     * 選択中で変えられる四角・円・弧・直線を、同じ見た目のパスへ変える。メニューの「パスに変換」の経路。
     * (1) ドラッグ中（InputTracker.isDragging()が真）なら何もせずfalse（不受理）。ドラッグが開いている編集操作と
     *     beginEdit／commitEditの対を崩さないため。
     * (2) それ以外はpathConvertEditor.convertSelected()の結果を返す。
     * @returns {boolean} 図形を変えた場合のみtrue（不受理・変えられる図形が無いときはfalse）
     */
    function performPathConvert() {
        if (inputTracker.isDragging()) {
            return false;
        }
        return pathConvertEditor.convertSelected();
    }

    // 7.17.0. オプションバー（下絵のまとまり）配線
    // 表示（X・Y・倍率・不透明度の欄と［外す］）はOptionBarUnderlayGroup（palette/）が、状態と手順はunderlayController（edit/）が、
    // 欄の受け付けの判定はUnderlayRules（edit/）が持つ。ここは生成・注入・同期のみを行う（判定・計算を書かない）。
    const optionBarUnderlayGroup = new OptionBarUnderlayGroup(document.getElementById('option-underlay-group'), {
        onPositionChange: (axis, text) => underlayController.setPosition(axis, text),
        onScaleChange: (text) => underlayController.setScale(text),
        onOpacityChange: (text) => underlayController.setOpacity(text),
        onRemove: () => {
            underlayController.remove();
        }
    });

    /**
     * オプションバーの下絵のまとまりの欄・［外す］を、下絵の実値に同期する
     * （optionBarUnderlayGroup.render（underlayController.getFieldView()））。
     * underlayController.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。DOMの更新はOptionBarUnderlayGroupが担い、ここは橋渡しのみ。
     */
    function syncOptionBarUnderlayGroup() {
        optionBarUnderlayGroup.render(underlayController.getFieldView());
    }

    underlayController.onChange(syncOptionBarUnderlayGroup);

    // 7.17.0.1. オプションバー（フリーハンドのまとまり）配線
    // 表示（精度の欄）はOptionBarFreehandGroup（palette/）が、今の値はfreehandToleranceSettings（core/）が、値の決まり（範囲・刻み・直し方）はFreehandToleranceRules（core/）が、
    // 覚える先はfreehandToleranceStorage（io/）が持つ。ここは生成・注入・同期のみを行う（判定・計算を書かない）。精度の変更は履歴に記録しない（beginEdit・commitEditを呼ばない）。
    const optionBarFreehandGroup = new OptionBarFreehandGroup(document.getElementById('option-freehand-group'), {
        // 範囲外を直した値・数でないときに戻した値を欄に出すため、値が変わらなくても描き直す
        onToleranceChange: (text) => {
            freehandToleranceSettings.applyInput(text);
            syncOptionBarFreehandGroup();
        }
    });

    /**
     * オプションバーのフリーハンドのまとまりの精度の欄を、今の精度に同期する
     * （optionBarFreehandGroup.render（今の値・範囲・刻み））。範囲・刻みの数は規則の定数を渡す（index.htmlに書かない）。
     * freehandToleranceSettings.onChangeのコールバックとして登録し、起動時にも明示的に1回呼び出す。DOMの更新はOptionBarFreehandGroupが担い、ここは橋渡しのみ。
     */
    function syncOptionBarFreehandGroup() {
        optionBarFreehandGroup.render({
            value: freehandToleranceSettings.getTolerance(),
            min: FREEHAND_TOLERANCE_MIN,
            max: FREEHAND_TOLERANCE_MAX,
            step: FREEHAND_TOLERANCE_STEP
        });
    }

    freehandToleranceSettings.onChange(() => {
        freehandToleranceStorage.save(freehandToleranceSettings.getTolerance());
        syncOptionBarFreehandGroup();
    });

    // 7.17.1. オプションバーの各まとまりの出す・隠す
    // 判定（今のツール → 出すまとまり）はOptionBarGroupRules（core/）だけが持ち、ここは照会の結果を各まとまりのsetVisibleへ渡すだけ（判定を書かない）。
    /**
     * オプションバーの各まとまりの出す・隠すを今のツールに同期する。判定はOptionBarGroupRulesの
     * resolveOptionBarGroupVisibilityだけが持ち、ここは照会の結果を各まとまりのsetVisibleへ渡すだけ。
     * 呼ぶのはsyncToolPaletteだけ（今のツールを求める所を1か所にするため）。まとまりを足すときはここへ1行足す。
     * 線の設定の小パネル（strokeSettingsPanel）・塗りの設定の小パネル（fillSettingsPanel）はまとまりではなく、スタイルのまとまりが隠れるときに閉じるだけ（setVisible）。
     * 起動の途中（7.17.1.より前）でsyncToolPalette（applyMode・applyShapeTypeを含む）を呼ばないこと
     * （上の9つのまとまりのconstが未生成のまま参照されてエラーになる）。
     * @param {string|null} activeTool - 今のツール（resolveActiveToolの戻り値）
     * @returns {void}
     */
    function syncOptionBarGroupVisibility(activeTool) {
        const visibility = resolveOptionBarGroupVisibility(activeTool);
        optionBarStyleGroup.setVisible(visibility.style);
        strokeSettingsPanel.setVisible(visibility.style);
        fillSettingsPanel.setVisible(visibility.style);
        optionBarFreehandGroup.setVisible(visibility.freehand);
        optionBarPositionGroup.setVisible(visibility.position);
        optionBarSizeGroup.setVisible(visibility.size);
        optionBarTransformGroup.setVisible(visibility.transform);
        optionBarAlignGroup.setVisible(visibility.align);
        optionBarSplitGroup.setVisible(visibility.split);
        optionBarUnderlayGroup.setVisible(visibility.underlay);
    }

    // 7.18. 右のパネルの列配線
    // 見出しの折りたたみ・境目のドラッグ・高さの配分はSidePanelWiring（wiring/）が、DOMはSidePanelColumn（palette/）が、規則はSidePanelLayoutRules（core/）が持つ。ここは生成と注入のみ（判定・計算を書かない）。
    const sidePanelWiring = new SidePanelWiring({ columnElement: document.getElementById('side-panel-column') });
    // 知らせの欄の出し入れでキャンバスの一覧のパネルの固定の高さが変わるのに合わせて測り直す（表示を書く// 7.6.の登録より後なので、書いた後に測る）
    canvasFileOperations.onChange(() => sidePanelWiring.relayout());

    // 8. キーボードショートカット配線
    /**
     * 表示中キャンバスの中心を基準に、ホイール1刻みと同じ刻み幅（WHEEL_ZOOM_STEP）で拡大・縮小する。
     * ズーム中心はスクリーン座標（キャンバス左上基準のCSSピクセル）で、変換式・クランプは
     * ViewTransform.zoomAtへ委譲する。再描画・倍率表示の更新はviewTransform.onChange経由で行われる。
     * @param {1|-1} direction - 1：拡大、-1：縮小
     */
    function zoomAtCanvasCenter(direction) {
        viewTransform.zoomAt(canvas.clientWidth / 2, canvas.clientHeight / 2, direction > 0 ? WHEEL_ZOOM_STEP : 1 / WHEEL_ZOOM_STEP);
    }

    /**
     * 選択の反転（`Ctrl`+`I`）。`ensureSelectMode()`で選択モードへ切り替えた後、変えられる図形のid（`model.getEditableShapes()`。一覧から選んだ変えられない図形は外れる。複合パスは見ず、図形ごとに判定する）と現在の選択から
     * `invertSelection`（SelectionRules）で求めた選択を`model.setSelection`へ渡す。規則の結果をモデルへ渡すだけで
     * 判定を持たない。編集操作として記録しない（選択の変更は履歴の対象外）。InputTrackerへは入れない。
     */
    function performInvertSelection() {
        ensureSelectMode();
        model.setSelection(invertSelection(model.getEditableShapes().map((shape) => shape.id), model.getSelectedIds()));
    }

    /**
     * フォルダにまとめる・解除のキー（Ctrl+G・Ctrl+Shift+G）の経路。キャンバスのドラッグ中（InputTracker.isDragging()が真）は実行しない
     * （ドラッグが開いている編集操作とbeginEdit／commitEditの対を崩さないため）。実行した後は結果によらず常にtrue
     * （ブラウザの標準の動作＝ページ内検索等を起こさない）。ドラッグ中もtrueを返す（KeyboardShortcuts側でもctrl付きはpreventDefault()される）。
     * @param {() => boolean} run groupEditorのメソッド（groupSelection／ungroupSelection）を呼ぶ関数
     * @returns {boolean} 常にtrue
     */
    function performGroupCommand(run) {
        if (!inputTracker.isDragging()) {
            run();
        }
        return true;
    }

    // キー→操作の対応表と受理判定はKeyboardShortcutsが担い、操作の実体はここで注入するコールバックが行う。
    // 各コールバックの戻り値はtrue＝受理（KeyboardShortcutsがpreventDefault()する）、false＝受理せず。
    // UI同期は既存経路（applyMode/applyShapeType、viewTransform.onChange、model.onChange）のみを通り、
    // ショートカット専用のUI同期・再描画呼び出しは書かない。
    const shortcutActions = {
        // ドラッグ中（キャンバスのパン・左ドラッグ、一覧の行のドラッグ（図形の一覧・キャンバスの一覧）、右のパネルの列の境目のドラッグ。閾値以前を含む）か。受理判定専用
        isDragging: () => inputTracker.isDragging() || itemListWiring.isRowDragging() || canvasListRowDrag.isActive() || sidePanelWiring.isDragging(),
        // Escで中断できるドラッグ（拡大縮小・回転・グラデーションのハンドルを引く・引き直すドラッグ・下絵の本体・角を引くドラッグ・フリーハンドの線を引くドラッグ中（InputModesのCANCELABLE_DRAG_STATES）、一覧の行のドラッグ（図形の一覧・キャンバスの一覧）中）か。受理判定専用（真の間はcancelだけがShift・Alt・Ctrlを問わず通る）
        isCancelableDrag: () => inputTracker.isScalingSelection() || itemListWiring.isRowDragging() || canvasListRowDrag.isActive(),
        // 操作モード切替（左のツールバーの選択・頂点の選択・キャンバス移動・塗りつぶし・グラデーションのボタンと同一経路のselectModeTool。
        // 線を引いている途中なら描いた分を残して終えてから切り替える）
        setMode: (mode) => {
            selectModeTool(mode);
            return true;
        },
        // キー`P`：ペンの仲間のツールを選ぶ（左のツールバーのボタンと同一経路のselectTool。次に選ぶツールの判定はToolRulesのresolvePenFamilyTool）
        selectPenFamilyTool: () => {
            selectTool(resolvePenFamilyTool(resolveCurrentTool()));
            return true;
        },
        // 図形種別切替。図形作成モード以外では先に図形作成モードへ切り替える（左のツールバーの図形のボタンと同一経路）
        setShapeType: (type) => {
            selectShapeTool(type);
            return true;
        },
        // 表示中キャンバスの中心基準で拡大・縮小
        zoomStep: (direction) => {
            zoomAtCanvasCenter(direction);
            return true;
        },
        // ビュー変換のリセット（原点をキャンバス中央へ。リセットボタンと同一。操作モード・選択集合には触れない）
        resetView: () => {
            resetViewToCenter();
            return true;
        },
        // 一覧の行のドラッグ（図形の一覧の並べ替え・キャンバスの一覧の移動）中（押下中を含む）ならその取りやめ（並び・置き場所は変えない。true）。そうでなければ
        // スポイトの待ち受け中は待ち受けだけをやめる（選択は残す。true）。待ち受けでなければ
        // 拡大縮小・回転のドラッグ中ならその中断（引き始めの形へ戻す）、グラデーションのハンドルを引く・引き直すドラッグ中ならその中断（引き始めの値へ戻す。
        // どちらもcancelDraftOrClearSelectionの(1)）、そうでなければ
        // 作成途中の図形の破棄／選択解除（何もしなかった場合はfalse）。判定はstyleEyedropper.cancelPickingが持つ
        cancel: () => canvasListRowDrag.cancel() || itemListWiring.cancelRowDrag() || styleEyedropper.cancelPicking(() => inputTracker.cancelDraftOrClearSelection()),
        // 全選択。選択モード以外では先に選択モードへ切り替える（ensureSelectMode。共通に使う操作は同関数のJSDoc参照）。
        // 図形0個・非受理でもページ全選択を起こさないよう常にtrueを返す
        selectAll: () => {
            ensureSelectMode();
            inputTracker.selectAll();
            return true;
        },
        // 選択の反転（Ctrl+I）。選択モード以外では先に選択モードへ切り替える（ペン・曲線ツール・フリーハンドで描いたパスを選んでいるときは選択が保たれてその反転になり、ほかのモードからは選択が空になって結果は全選択）。
        // 記録しない。ブラウザ標準の動作（Firefoxのページの情報等）を起こさないよう常にtrueを返す
        invertSelection: () => {
            performInvertSelection();
            return true;
        },
        // 線を引いている途中は最後の点を消し、それ以外はメニューの削除と同じ振り分けの削除（頂点の選択では選んだ点を消し、ほかのモードでは選択集合の`deleteSelection()`）。
        // 判定はInputTrackerが持つ
        deleteSelection: () => inputTracker.deleteLastLinePointOrSelection(),
        // 選択中の線の結合（メニューの項目と同一経路。結合した場合のみtrue）
        join: performJoin,
        // 重なり順の変更（performShapeOrder。並びを変えた場合のみtrue）
        bringToFront: () => performShapeOrder(ShapeOrderOperation.BRING_TO_FRONT),
        bringForward: () => performShapeOrder(ShapeOrderOperation.BRING_FORWARD),
        sendBackward: () => performShapeOrder(ShapeOrderOperation.SEND_BACKWARD),
        sendToBack: () => performShapeOrder(ShapeOrderOperation.SEND_TO_BACK),
        // 取り消し・やり直し（取り消し・やり直しのメニューの項目と同一経路。受理条件はperformUndo/performRedoのみが判定する）
        undo: performUndo,
        redo: performRedo,
        // コピー・切り取り（記録・切り取りした場合のみtrue。何もしなかった場合はページ上の文字の標準のコピー等を妨げない）
        copy: () => clipboardController.copy(),
        cut: () => clipboardController.cut(),
        // 貼り付け。クリップボードが空なら何もしない（モードも切り替えない）。選択モード以外では先に選択モードへ
        // 切り替えてから貼り付ける（作成途中の図形はapplyModeの経路で破棄される）。前処理はperformPaste
        // （同じ位置に貼り付けと共通）。ブラウザ標準の貼り付けを起こさないよう常にtrueを返す。
        // 「下絵」ツール中は図形を貼らない。Ctrl+Vはfalse（preventDefaultしない）でブラウザのpasteイベントを届かせ、
        // 画像があればUnderlayWiringが下絵にする。判定はUnderlayToolRules
        paste: () => (acceptsShapePaste(inputTracker.getMode()) ? performPaste(() => clipboardController.paste()) : false),
        // 同じ位置に貼り付け（Ctrl+Shift+V）。前処理・戻り値はpasteと同じ（performPaste）。
        // 貼り付けの中身（段数を読まず変えない）はclipboardController.pasteInPlaceが持つ。
        // 「下絵」ツール中は何もせずtrue（書式なし貼り付けのpasteイベントも起こさない）
        pasteInPlace: () => (acceptsShapePaste(inputTracker.getMode()) ? performPaste(() => clipboardController.pasteInPlace()) : true),
        // 複製（選択集合が空でもブラウザ標準のブックマーク追加を起こさないよう常にtrueを返す）
        duplicate: () => {
            clipboardController.duplicate();
            return true;
        },
        // 線を黒・塗りを白にする（D）。選択あり＝選択中の図形へ記録し直前に使った値も更新、選択なし＝直前に使った値だけ。
        // 操作モードは切り替えず、どの状態でも働く。値と判定はshapeStyleEditor.resetColors()が持ち、表示はmodel.onChangeの既存の同期。常にtrue
        resetColors: () => {
            shapeStyleEditor.resetColors();
            return true;
        },
        // 表示の切り替え（ステータスバーの▢◐▦ボタンと同一経路。表示の状態を切り替えるだけで常にtrue。
        // ボタンの押し込みの表示・再描画はdisplayState.onChangeの通知で同期される）
        toggleOutline: () => {
            displayState.toggleOutline();
            return true;
        },
        toggleBackground: () => {
            displayState.toggleBackground();
            return true;
        },
        toggleGrid: () => {
            displayState.toggleGrid();
            return true;
        },
        toggleUnderlay: () => {
            displayState.toggleUnderlay();
            return true;
        },
        // 左のツールバー・右のパネルの列・?devの確認用ウィンドウをまとめて隠す/出す（名前はfloatWindowsだが、指すのは左のツールバー・右のパネルの列・?devの確認用ウィンドウ。常にtrue。
        // bodyのクラスの同期はdisplayState.onChangeの通知で行われる）
        toggleFloatWindows: () => {
            displayState.toggleFloatWindows();
            return true;
        },
        // スポイトの待ち受けを始める（I。左のツールバーのスポイトのボタンと同一経路のstartEyedropper。
        // 選択モード以外では先に選択モードへ切り替える。Ctrl+I（選択の反転）とはctrlの値で別。常にtrue）
        startEyedropper: () => {
            startEyedropper();
            return true;
        },
        // 「下絵」ツールを選ぶ（U。左のツールバーの「下絵」のボタンと同一経路のstartUnderlayTool。下絵を表示にする。常にtrue）
        startUnderlayTool: () => {
            startUnderlayTool();
            return true;
        },
        // 矢印キーによる微調整（選んでいる図形・頂点をワールド座標のpxで動かす。動かした場合のみtrue。
        // 動かす対象がないときはfalseを返し、ブラウザ側の既定の動きを妨げない）
        nudgeSelection: (delta) => nudgeEditor.nudge(delta.dx, delta.dy),
        // 反転（Shift+H＝横に反転、Shift+V＝縦に反転。オプションバーの反転のボタンと同一経路のperformFlip。
        // 反転した場合のみtrue。選択（V）で図形を選んでいない・ドラッグ中はfalseを返し、preventDefault()しない）
        flipHorizontal: () => performFlip(FLIP_AXIS.HORIZONTAL),
        flipVertical: () => performFlip(FLIP_AXIS.VERTICAL),
        // フォルダにまとめる（Ctrl+G）・フォルダの解除（Ctrl+Shift+G）。groupEditorの結果によらず常にtrue（performGroupCommand）
        group: () => performGroupCommand(() => groupEditor.groupSelection()),
        ungroup: () => performGroupCommand(() => groupEditor.ungroupSelection()),
    };

    // 8.1. メニューバー配線（実体は`wiring/MenuBarWiring`。開閉の状態と表示の同期を持ち、判定・計算は持たない）
    // 項目を押したときは、キーと同じ注入の関数（上のshortcutActions）か、下のcommandsの関数（今のボタンが呼んでいる関数と同じもの）を呼ぶだけ。
    // 押せる/押せないの照会は各部品のものをcreateVectorMenuItemSource（itemSource）へ注入する（複合パスの照会・全体を画面に収める・複合パスの切り替えは、
    // itemListWiring・displayWiringのインスタンスを渡さず、関数にくるんで渡す）。KeyboardShortcutsより前に生成する（開いている間のキーの扱いへ渡すため）
    const menuBarWiring = new MenuBarWiring({
        hostElement: document.getElementById('toolbar'),
        itemSource: createVectorMenuItemSource({
            model,
            historyManager,
            inputTracker,
            clipboardController,
            pathJoiner,
            pathSplitEditor,
            pathConvertEditor,
            groupEditor,
            shapeOrderEditor,
            transformInputEditor,
            displayState,
            canvasFileOperations,
            canToggleCompound: () => itemListWiring.isCompoundToggleAvailable(),
            hasUnderlay: () => underlayController.hasUnderlay()
        }),
        isDragging: () => shortcutActions.isDragging(),
        runShortcutAction: (action, arg) => shortcutActions[action](arg),
        commands: {
            createCanvas: () => canvasLibrary.createCanvas(),
            openFile: () => canvasPalette.openFilePicker(),
            importFile: () => canvasPalette.openImportPicker(),
            exportSprite: () => canvasFileOperations.exportSprite(),
            exportProjectZip: () => canvasFileOperations.exportProjectZip(),
            exportPng: () => pngExportWiring.open(),
            loadUnderlay: () => canvasPalette.openUnderlayPicker(),
            removeUnderlay: () => underlayController.remove(),
            eraseSavedData: () => savedDataEraser.eraseAll(),
            deleteSelectionOrVertices: () => inputTracker.deleteSelectionOrVertices(),
            splitAtVertices: () => performPathSplit(() => pathSplitEditor.splitAtSelectedVertices()),
            deleteSegments: () => performPathSplit(() => pathSplitEditor.deleteSelectedSegments()),
            convertToPath: () => performPathConvert(),
            // 複合パスにする入口は、このメニューの項目（MENU_DEFINITIONSのcompound）と一覧の行のボタン（ItemListPanelのonCompoundToggle）の2つだけ。
            // どちらも選んでいるフォルダ1つの切り替えで、キーの割り当て（SHORTCUT_BINDINGS）は無く、図形を選んだ状態から1回の操作で複合パスを作る入口も無い
            toggleCompound: () => itemListWiring.toggleCompound(),
            // 表示の状態を切り替えるだけ。再描画は displayState.onChange で行われ、メニューの✓は開くときの照会（display: displayState.getState()）で同期される。キーは無い
            toggleDimUnselected: () => displayState.toggleDimUnselected(),
            fitView: () => displayWiring.fitView()
        }
    });

    // メニューを開いている間は、Escでメニューを閉じるだけにし、ほかの対応表のキーは働かせない（isMenuOpen・closeMenuはmenuBarWiringの照会）
    // 第3引数：ベクターエディタのキーの表（mode）を、今のモードがベクターエディタの間だけ働かせる（isActive）
    new KeyboardShortcuts(shortcutActions, {
        isMenuOpen: () => menuBarWiring.isOpen(),
        closeMenu: () => menuBarWiring.close()
    }, { mode: EDITOR_MODE.VECTOR, isActive: () => editorModeState.isVector() });

    // Altキーの単独押下・単独解放でブラウザのメニューへフォーカスが移らないようにする（AltKeyGuardが
    // documentのkeydown・keyupを購読して抑止する）。状態を持たず公開メソッドもないためインスタンスは保持しない。
    // InputTracker・KeyboardShortcutsには入れない（KeyboardShortcutsはkeyupを購読せず、Alt押下中は常に不一致の規則も変えない）
    new AltKeyGuard();

    // 8.2. キャラクターエディタの部品の生成とモードの切り替えの配線（このブロックに集める）
    // 持ち主：キャラクターの一覧・保存の手順はCharacterLibrary（edit/）、記録の形はCharacterSerializer（io/）、保存先はCharacterStorage（io/）、
    // キャンバスの入力はCharacterInputTracker（core/）、描画・表示の同期・大きさを使う計算はCharacterViewWiring（wiring/）、パネルはCharacterPalette（palette/）、
    // メニューの定義はCharacterMenuItemRules（core/）、モードの切り替えの画面への出し方はEditorModeWiring（wiring/）。ここは生成・注入・つなぎだけを行う（判定・計算を書かない）。
    // 書き出し：キャラクターファイルの形式はCharacterModuleExporter（io/）、書き出しの手順はCharacterExporter（edit/）、受理・処理中の合成・知らせ・印の当て方はCharacterFileOperations（edit/）、
    // 書き出していない変更の印の状態はCharacterExportMarks（edit/）。
    // 読み込み：キャラクターファイルを読み込む手順（名前のぶつかり・パーツのつなぎ先・作る／上書き・印の控え・開いて処理中の後にキャラクターエディタを出す）はCharacterImporter（edit/）、つなぎ先の決め方はCharacterCanvasRules（edit/）。
    // パーツの絵の控えはCanvasArtCache（core/。表示専用の状態）、パーツの変更と専用の履歴はCharacterPartEditor（edit/）、一覧とのつなぎの照会・開く手順はCharacterCanvasLink（edit/）、
    // パーツの値の既定はCharacterSerializer.createPart（io/）。パーツを描く規則・レンダラーはcore/、描く配線はCharacterViewWiring。
    // 生成の順：キャラクターの保存先 → CharacterLibrary → 書き出しの部品（印 → 手順 → ファイル操作。CharacterLibraryの後・パレットやメニューの前）→ 絵の控え・パーツの変更・つなぎ（表示の部品が描くときに使うので、その前）→ 表示の部品（DisplayWiringより後。displayState.onChangeの登録順を守る）→ パネル・列 → メニュー → KeyboardShortcuts → EditorModeWiring。
    // 起動の読み込み（characterLibrary.start()・characterExportMarks.start()）は、起動の最後のcanvasLibrary.start()の直後。
    // 読み込みの完了前でも、プロジェクトの識別子はCanvasLibraryの状態から受ける（最初の通知が来るまでloadingが真のまま）。
    const characterStorage = new CharacterStorage();
    const characterLibrary = new CharacterLibrary({
        storage: characterStorage,
        serializer: CharacterSerializer,
        toNameKey: toCanvasNameKey,
        switchProject: (projectId) => canvasLibrary.switchProject(projectId)
    });
    // 開いているプロジェクトに追いつく（canvasLibrary.onChangeのたびに呼ぶ。CanvasLibraryの通知を取りこぼしても追いつくよう、生成の直後にも1回呼ぶ）
    canvasLibrary.onChange(() => characterLibrary.handleCanvasLibraryChange(canvasLibrary.getState()));
    characterLibrary.handleCanvasLibraryChange(canvasLibrary.getState());

    const characterExportMarks = new CharacterExportMarks({ storage: characterStorage, characterLibrary });
    const characterExporter = new CharacterExporter({
        characterLibrary,
        canvasLibrary,
        buildSpriteModule: (items) => canvasFileOperations.buildSpriteModule(items),
        toCharacterModuleText: (params) => CharacterModuleExporter.toModuleText(params),
        fileIO: documentFileIO,
        toNameKey: toCanvasNameKey,
        findCharacterAnchorParentPart,
        toCharacterAnchorWorldPose
    });
    const characterFileOperations = new CharacterFileOperations({
        characterLibrary,
        canvasFileOperations,
        canvasLibrary,
        model,
        exporter: characterExporter,
        marks: characterExportMarks,
        // キャラクターファイルを開く手順・名前のぶつかりの小窓・名前の入力欄（characterImporter・characterPaletteは後で宣言されるが、呼ばれるのは起動後の利用者の操作のみ）
        importer: {
            importCharacter: (request) => characterImporter.importCharacter(request),
            openImported: (id) => characterImporter.openImported(id)
        },
        askNameConflict: (info) => canvasConflictDialog.ask(info),
        promptCharacterName: (name) => characterPalette.promptCharacterName(name)
    });

    // 保存データをすべて消去する手順（受理・確認・消す順・失敗の扱い・読み込み直し）の持ち主はSavedDataEraser（edit/）。ここは生成と注入のみを行う。
    // キャンバスの側とキャラクターの側の両方を渡すため、characterLibraryの生成の後に作る（コンストラクタが依存を受け取る時点で宣言済みである必要がある）。
    // 読み込み直すときの「ページを離れますか」の確認（beforeunload）は、消去中のcanvasLibrary.hasUnsavedChanges()・characterLibrary.hasUnsavedChanges()が偽なので出ない（beforeunloadの配線は変えない）。
    // 書き出していない変更の印のあるキャンバス・キャラクターは、CanvasLibraryの照会（listUnexportedCanvases）とCharacterExportMarksの照会（listUnexportedCharacters）をCanvasPaletteの確認へ渡すだけ（印の判定・文面の組み立てはここに書かない）。
    const savedDataEraser = new SavedDataEraser({
        getState: () => canvasFileOperations.getState(),
        canvasLibrary,
        characterLibrary,
        canvasStorage,
        underlayStorage,
        characterStorage,
        pngSizeStorage,
        freehandToleranceStorage,
        editorModeStorage,
        confirmErase: () => canvasPalette.confirmEraseSavedData(canvasLibrary.listUnexportedCanvases(), characterExportMarks.listUnexportedCharacters()),
        reloadPage: () => window.location.reload(),
        reportFailure: () => canvasFileOperations.reportSavedDataEraseFailed()
    });

    // パーツの絵の控え。読み出しはcanvasLibrary.readCanvasDocument、開いているキャンバスはmodel.getItems()、線を含む外枠はshapeExtentReader.getShapesBounds・線を含まない外枠はshapeExtentReader.getShapesGeometryBounds。
    // 作り直すきっかけ：キャンバスの一覧の変化（syncCanvases。生成の直後にも1回呼ぶ。呼ぶまで読み込み中のまま）・キャラクターエディタへ入ったとき（handleModeChange）
    const canvasArtCache = new CanvasArtCache({
        readCanvasDocument: (id) => canvasLibrary.readCanvasDocument(id),
        getOpenItems: () => model.getItems(),
        measureShapesBounds: (shapes) => shapeExtentReader.getShapesBounds(shapes),
        measureShapesGeometryBounds: (shapes) => shapeExtentReader.getShapesGeometryBounds(shapes)
    });
    canvasLibrary.onChange(() => canvasArtCache.syncCanvases(canvasLibrary.getState()));
    canvasArtCache.syncCanvases(canvasLibrary.getState());
    editorModeState.onChange(() => canvasArtCache.handleModeChange(editorModeState.isCharacter()));

    // キャラクター専用の履歴（ベクターエディタのhistoryManagerとは別のインスタンス）とパーツの変更の手順。
    // capture・restoreは、後でconst宣言されるcharacterPartEditorを参照するが、呼ばれるのは起動完了後の取り消し・やり直しの実行時のみ。
    // characterLibrary.onChange（開いているキャラクターが替わると履歴を空にする）・canvasLibrary.onChange（名前の控えを今に合わせる）の購読もここで足す
    const characterHistoryManager = new HistoryManager({
        capture: () => characterPartEditor.capture(),
        restore: (snapshot) => characterPartEditor.restore(snapshot)
    });
    // パーツの選択の表示の状態（画面と一覧で共有する1つ。保存・履歴の中身には入れない）。パーツの変更の手順より前に作る
    const characterPartSelection = new CharacterPartSelection();
    const characterPartEditor = new CharacterPartEditor({
        characterLibrary,
        historyManager: characterHistoryManager,
        createPart: CharacterSerializer.createPart,
        readCanvasState: () => canvasLibrary.getState(),
        selection: characterPartSelection,
        normalizeName: normalizeItemName,
        duplicateOffset: PASTE_OFFSET_STEP,
        releaseCharacterAnchors
    });
    // アンカーを置く手順（中身へ書くのはcharacterPartEditor.commitCharacterAnchorsだけ）
    const characterAnchorEditor = new CharacterAnchorEditor({
        characterLibrary,
        partEditor: characterPartEditor,
        createCharacterAnchor: CharacterSerializer.createCharacterAnchor,
        selection: characterPartSelection,
        duplicateOffset: PASTE_OFFSET_STEP,
        resolveNextCharacterAnchorName,
        resolveCharacterAnchorRename,
        resolveCharacterAnchorDuplicateName,
        resolveCharacterAnchorOffset
    });
    characterLibrary.onChange(() => characterPartEditor.handleLibraryChange());
    canvasLibrary.onChange(() => characterPartEditor.syncCanvasNames());

    // 一覧とのつなぎ（パネル・ダブルクリック・削除の確認の文へ注入する）。switchToVectorは、後でconst宣言されるeditorModeWiringを遅れて参照する（呼ばれるのは起動完了後のみ）
    // partEditor・marks・toNameKey・isShownは、絵が無いパーツを後からつなぐ手順（linkMissingParts）の依存
    const characterCanvasLink = new CharacterCanvasLink({
        canvasLibrary,
        characterLibrary,
        switchToVector: () => editorModeWiring.switchTo(EDITOR_MODE.VECTOR),
        partEditor: characterPartEditor,
        marks: characterExportMarks,
        toNameKey: toCanvasNameKey,
        isShown: () => editorModeState.isCharacter()
    });
    // 絵が無いパーツを後からつなぐきっかけ（キャンバスの一覧・キャラクターの一覧・パーツの中身・モード・印の控えの変化）。
    // 名前の控えの合わせ（上のcanvasLibrary.onChange → syncCanvasNames）が先に済んだ状態でつなぐため、その購読より後にここで登録する。
    // 取り消しの1件にせず、書き出していない変更の印の有無も変えない（決まりはCharacterCanvasLinkのJSDoc）
    canvasLibrary.onChange(() => characterCanvasLink.linkMissingParts());
    characterLibrary.onChange(() => characterCanvasLink.linkMissingParts());
    characterPartEditor.onChange(() => characterCanvasLink.linkMissingParts());
    editorModeState.onChange(() => characterCanvasLink.linkMissingParts());
    characterExportMarks.onChange(() => characterCanvasLink.linkMissingParts());

    // キャラクターファイルを読み込む手順（名前のぶつかり・パーツのつなぎ先・作る／上書き・印の控え）。canvasLink・partEditor・marksを受けるため、characterCanvasLinkの生成の直後に作る。
    // switchToCharacterは、後でconst宣言されるeditorModeWiringを遅れて参照する（呼ばれるのはCanvasFileOperationsが処理中を終えた後の、起動完了後のみ）
    const characterImporter = new CharacterImporter({
        characterLibrary,
        canvasLink: characterCanvasLink,
        partEditor: characterPartEditor,
        characterAnchorEditor,
        marks: characterExportMarks,
        fileIO: documentFileIO,
        toNameKey: toCanvasNameKey,
        readFilePart: CharacterSerializer.readFilePart,
        readFileCharacterAnchor: CharacterSerializer.readFileCharacterAnchor,
        createEmptyDocument: CharacterSerializer.createEmptyDocument,
        switchToCharacter: () => editorModeWiring.switchTo(EDITOR_MODE.CHARACTER)
    });

    // パーツの印の色。配色の定義（:rootの--color-part-missing-mark・--color-part-empty-mark）から起動時に1回だけ読み、CharacterViewWiringへ渡す（色は計算しない）
    const partMarkColors = {
        missing: rootStyle.getPropertyValue('--color-part-missing-mark').trim(),
        empty: rootStyle.getPropertyValue('--color-part-empty-mark').trim()
    };
    // パーツの選択の枠・印のホバーの色（:rootの--color-part-selection-frame・--color-part-mark-hover）。起動時に1回だけ読み、CharacterViewWiringへ渡す
    const partOverlayColors = {
        selectionFrame: rootStyle.getPropertyValue('--color-part-selection-frame').trim(),
        markHover: rootStyle.getPropertyValue('--color-part-mark-hover').trim()
    };
    // アンカーの印・縁取り・親のリンクの色（:rootの--color-character-anchor・-outline・-link・-selected・-hover）。起動時に1回だけ読み、CharacterViewWiringへ渡す
    const characterAnchorColors = {
        mark: rootStyle.getPropertyValue('--color-character-anchor').trim(),
        outline: rootStyle.getPropertyValue('--color-character-anchor-outline').trim(),
        link: rootStyle.getPropertyValue('--color-character-anchor-link').trim(),
        selected: rootStyle.getPropertyValue('--color-character-anchor-selected').trim(),
        hover: rootStyle.getPropertyValue('--color-character-anchor-hover').trim()
    };

    // キャラクターエディタのキャンバス・定規・表示の変換・カーソル位置・入力（ベクターエディタと同じ部品の2つめのインスタンス）。
    // 定規の色は上で読んだ同じ値（rulerColors）を渡す。カーソルの絵はcursorSpriteWiringのresolveCursorを渡す（絵の読み込みの完了で、requestCursorRefreshがcharacterInputTracker.refreshCursor()を呼ぶ）
    const characterCanvas = document.getElementById('character-canvas');
    const characterCanvasManager = new CanvasManager(characterCanvas);
    const characterRulerRenderer = new RulerRenderer(document.getElementById('character-ruler-horizontal'), document.getElementById('character-ruler-vertical'), rulerColors);
    const characterViewTransform = new ViewTransform();
    // アンカーのツールの押下（置く値は規則で求め、置く手順はcharacterAnchorEditorへ渡す）
    const characterAnchorTool = new CharacterAnchorTool({
        getParts: () => characterPartEditor.getParts(),
        selection: characterPartSelection,
        resolveArt: (id) => canvasArtCache.resolve(id),
        getUnitSnapStep: () => unitSnapSettings.getActiveStep(),
        hitTolerancePx: HIT_TOLERANCE_SCREEN_PX,
        getSelectedCharacterAnchor: () => characterAnchorEditor.getSelectedCharacterAnchor(),
        placeCharacterAnchor: (placement) => characterAnchorEditor.placeCharacterAnchor(placement)
    });
    // 選択のツールでのアンカーの押下・引く操作（当たり・値は規則、引く手順・付け直しはcharacterAnchorEditorへ渡す）。characterInputTrackerとcharacterViewWiringへ渡す
    const characterAnchorSelectTool = new CharacterAnchorSelectTool({
        getParts: () => characterPartEditor.getParts(),
        characterAnchorEditor,
        selection: characterPartSelection,
        isCharacterAnchorLinksVisible: () => displayState.isCharacterAnchorLinksVisible(),
        resolveArt: (id) => canvasArtCache.resolve(id),
        getUnitSnapStep: () => unitSnapSettings.getActiveStep(),
        hitTolerancePx: HIT_TOLERANCE_SCREEN_PX
    });
    const characterInputTracker = new CharacterInputTracker(characterCanvas, characterViewTransform, {
        isActive: () => editorModeState.isCharacter(),
        resolveCursorValue: (scene, baseCursor) => cursorSpriteWiring.resolveCursor(scene, baseCursor),
        getParts: () => characterPartEditor.getParts(),
        resolveArt: (id) => canvasArtCache.resolve(id),
        hitTolerancePx: HIT_TOLERANCE_SCREEN_PX,
        onPartDoublePress: (hit) => { void characterCanvasLink.openFromPart(hit); },
        selection: characterPartSelection,
        getUnitSnapStep: () => unitSnapSettings.getActiveStep(),
        readCtrlModifier: hasCtrlModifier,
        beginPartMove: (options) => characterPartEditor.beginPartMove(options),
        previewPartMove: (delta) => characterPartEditor.previewPartMove(delta),
        endPartMove: () => characterPartEditor.endPartMove(),
        placeCharacterAnchorAt: (press) => characterAnchorTool.placeAt(press),
        beginPartTransform: (ids) => characterPartEditor.beginPartTransform(ids),
        previewPartTransform: (changes) => characterPartEditor.previewPartTransform(changes),
        endPartTransform: () => characterPartEditor.endPartTransform(),
        cancelPartTransform: () => characterPartEditor.cancelPartTransform(),
        applyPartTransformValues: (changes) => characterPartEditor.applyTransformValues(changes),
        characterAnchorSelectTool
    });
    const characterCursorTracker = new CanvasCursorTracker(characterCanvas, {
        getScreenPoint: (event) => characterInputTracker.getScreenCoordinate(event),
        screenToWorld: (x, y) => characterViewTransform.screenToWorld(x, y),
        readCtrlModifier: hasCtrlModifier
    });
    const characterViewWiring = new CharacterViewWiring({
        canvas: characterCanvas,
        canvasManager: characterCanvasManager,
        rulerRenderer: characterRulerRenderer,
        viewTransform: characterViewTransform,
        inputTracker: characterInputTracker,
        cursorTracker: characterCursorTracker,
        displayState,
        unitSnapSettings,
        characterLibrary,
        partEditor: characterPartEditor,
        artCache: canvasArtCache,
        measureShapeBounds: (shape) => shapeExtentReader.getShapeBounds(shape),
        measureGroupBounds: (unit) => shapeExtentReader.getDrawUnitBounds(unit),
        partMarkColors,
        selection: characterPartSelection,
        partOverlayColors,
        characterAnchorEditor,
        characterAnchorColors,
        characterAnchorSelectTool
    });

    // 右のパネルの列（「キャラクター」「キャンバス」「パーツ」の3枚）。名前・案内の同期はCharacterViewWiringが行うので、ここでは重ねて同期しない。
    // 一覧の行・知らせの出し入れの後に、パネルの高さを測り直す（表示を書く登録より後なので、書いた後に測る）
    const characterSidePanelWiring = new SidePanelWiring({ columnElement: document.getElementById('character-side-panel-column') });
    const characterPalette = new CharacterPalette(document.getElementById('character-list-panel'), {
        // 開く・プロジェクトの切り替えは、書き出しの処理中に断るためCharacterFileOperationsを通す（ほかの受理はCharacterLibrary）
        onOpen: (id) => characterFileOperations.openCharacter(id),
        onRename: (id, name) => characterLibrary.renameCharacter(id, name),
        onDelete: (id) => characterLibrary.deleteCharacter(id),
        onCreate: () => characterLibrary.createCharacter(),
        onSwitchProject: (id) => characterFileOperations.switchProject(id),
        onOpenFile: (file) => characterFileOperations.openFile(file),
        onExport: (id) => characterFileOperations.exportCharacter(id),
        isManageLocked: isCanvasManageLocked,
        resolveNameEditKey,
        isDoublePress
    });
    // 描く元は合成した状態（書き出しの処理中・印・知らせを含む）。characterFileOperations.onChangeはcharacterLibrary.onChangeと印の通知を中継する。
    // 開いていないキャラクターの中身（印の元）はキャンバスの名前の合わせ（syncCanvasNames）で替わり、その通知が無いため、
    // canvasLibrary.onChangeの描き直しはsyncCanvasNamesの購読（上）より後に登録して、合わせた後の状態で描く。
    const renderCharacterPalette = () => characterPalette.render(characterFileOperations.getState());
    characterFileOperations.onChange(renderCharacterPalette);
    canvasLibrary.onChange(renderCharacterPalette);
    characterPartEditor.onChange(renderCharacterPalette);
    // 一覧の行に加え、書き出しの知らせ（#character-file-notice）の出し入れでもパネルの固定の高さが変わるため、描き直しの登録より後に測り直す
    // （ベクターエディタのcanvasFileOperations.onChange→sidePanelWiring.relayoutと同じ形）
    characterFileOperations.onChange(() => characterSidePanelWiring.relayout());
    renderCharacterPalette();

    // 「キャンバス」のパネル（開いているプロジェクトの木。開閉はベクターエディタの一覧と共通のcanvasLibrary.toggleNodeCollapsed）と、行を画面へ引いて置く進行。
    // onRowPressは、後でconst宣言されるcharacterPartDragを参照するが、呼ばれるのは起動完了後の行の押下の実行時のみ。
    // 描き直しは、一覧の変化（canvasLibrary.onChange）と知らせの変化（characterCanvasLink.onChange）。パネルの高さは描いた後に測り直す
    const characterCanvasPalette = new CharacterCanvasPalette(document.getElementById('character-canvas-panel'), {
        onToggle: (id) => canvasLibrary.toggleNodeCollapsed(id),
        onRowPress: (id, event) => characterPartDrag.press(id, event),
        consumeSuppressedClick: () => characterPartDrag.consumeSuppressedClick()
    });
    const characterPartDrag = new CharacterPartDrag({
        palette: characterCanvasPalette,
        canvas: characterCanvas,
        viewTransform: characterViewTransform,
        unitSnapSettings,
        link: characterCanvasLink,
        editor: characterPartEditor,
        view: characterViewWiring,
        // characterPartListWiringは後でconst宣言されるが、呼ばれるのは起動完了後の行の押下の実行時のみ
        isOtherDragging: () => characterInputTracker.isDragging() || characterSidePanelWiring.isDragging() || characterPartListWiring.isRowDragging(),
        readCtrlModifier: hasCtrlModifier
    });
    const renderCharacterCanvasPalette = () => {
        characterCanvasPalette.render(characterCanvasLink.getPaletteState());
        characterSidePanelWiring.relayout();
    };
    canvasLibrary.onChange(renderCharacterCanvasPalette);
    characterCanvasLink.onChange(renderCharacterCanvasPalette);
    characterCanvasPalette.render(characterCanvasLink.getPaletteState());

    // 「パーツ」のパネル（開いているキャラクターのパーツの一覧。選択は画面と共有のcharacterPartSelection）と、行を引いて並べ替える進行。
    // 行のドラッグの進行は図形の一覧と同じItemListRowDrag。wiring/どうしのimportを増やさないため、生成の関数をここから注入する。
    // isDraggingは、キャンバスの画面の移動・パーツを引く・範囲選択、列の境目のドラッグ、行を引いて置く進行（一覧の行のドラッグ自身は含めない）
    const characterPartListWiring = new CharacterPartListWiring({
        partEditor: characterPartEditor,
        selection: characterPartSelection,
        artCache: canvasArtCache,
        characterLibrary,
        characterAnchorEditor,
        displayState,
        createRowDrag: (deps) => new ItemListRowDrag(deps),
        getMode: () => characterInputTracker.getMode(),
        selectSelectTool: () => characterViewWiring.selectTool(OperationMode.SELECT),
        isDragging: () => characterInputTracker.isDragging() || characterSidePanelWiring.isDragging() || characterPartDrag.isActive(),
        readCtrlModifier: hasCtrlModifier,
        relayoutPanels: () => characterSidePanelWiring.relayout()
    });

    // オプションバーのパーツの欄（位置・角度・倍率・比率の鍵・反転）。比率の鍵の設定はアプリ全体で1つをここだけが生成して配線へ注入する（保存・履歴に入れない）
    const characterPartFieldSettings = new CharacterPartFieldSettings();
    new CharacterPartFieldWiring({
        partEditor: characterPartEditor,
        selection: characterPartSelection,
        getMode: () => characterInputTracker.getMode(),
        onModeChange: (listener) => characterInputTracker.onModeChange(listener),
        flipSelection: (axis) => characterInputTracker.flipSelection(axis),
        fieldSettings: characterPartFieldSettings
    });

    // オプションバーのアンカーの欄（全体・相対のX・Y・角度。アンカーを選んでいる間だけ出る）
    new CharacterAnchorFieldWiring({
        characterAnchorEditor,
        partEditor: characterPartEditor,
        selection: characterPartSelection,
        getMode: () => characterInputTracker.getMode(),
        onModeChange: (listener) => characterInputTracker.onModeChange(listener)
    });

    // キャラクターエディタのキーの実体。背景・グリッド・パネルを隠すはベクターエディタと同じ関数、ツール・拡大縮小・表示のリセットはCharacterViewWiring。
    // toggleCharacterAnchorLinks（L）はキャラクターエディタだけで、アンカーから親への点線の表示（displayState）を切り替える。
    // 選択・複製・削除・重なり順・矢印キーの実体は、選択（selectAll・invertSelection・cancelの選択の解除）が characterInputTracker の口、
    // 複製・削除・重なり順・矢印キーが characterPartEditor の口（どちらも履歴・保存への記録はcharacterPartEditorだけが行い、選択だけの変化は記録しない）。
    // 複製・削除・矢印キー（メニューの「削除」も）は、先に characterAnchorEditor の口（選んでいるアンカーの複製・削除・移動。選んでいないときはfalse）を呼び、falseのときだけパーツの口へ進む
    // （アンカーとパーツは同時に選ばない。反転・重なり順はアンカーを選んでいる間はパーツの選択が空なので何もしない）。
    // flipHorizontal・flipVerticalは、選んでいて表示しているパーツの反転（characterInputTracker.flipSelection。1枚は原点、複数は全体の外枠の中心。メニューも同じ経路）。
    // cancelは、キャンバスの拡大縮小・回転のドラッグの取りやめ（characterInputTracker.cancelTransformDrag。引き始めに戻して記録しない）、無ければアンカーを引くドラッグの取りやめ（characterInputTracker.cancelCharacterAnchorDrag。引き始めに戻して記録しない）、
    // 無ければ引いて置く進行（characterPartDrag）の取りやめ、無ければパーツの一覧の行のドラッグの取りやめ、無ければパーツ・アンカーの選択の解除（characterInputTracker.clearSelection。cancelの口はメニューを開いている間にEscで閉じるためにも要る）。
    // isCancelableDragは、キャンバスの拡大縮小・回転・アンカーを引くドラッグと、引いて置く進行とパーツの一覧の行のドラッグだけ（選択の解除はEscで中断するドラッグではない。キャンバスのパーツを引く・範囲選択のドラッグ中はEscを受けない）
    // isDraggingは、キャラクターのキャンバスのドラッグ（characterInputTracker.isDragging()が返す、画面の移動・パーツを引く・範囲選択・アンカーを引く。閾値以前を含む）と、キャラクターの列の境目のドラッグ、
    // 行を引いて置く進行、パーツの一覧の行のドラッグ。この同じ1つを、
    // キャラクターのKeyboardShortcuts・MenuBarWiringと、モードの切り替えの受理（isCharacterDragging）へ渡す（ベクターエディタの側は上のshortcutActions.isDragging）
    const characterShortcutActions = {
        isDragging: () => characterInputTracker.isDragging() || characterSidePanelWiring.isDragging() || characterPartDrag.isActive() || characterPartListWiring.isRowDragging(),
        isCancelableDrag: () => characterInputTracker.isCancelableDrag() || characterPartDrag.isActive() || characterPartListWiring.isRowDragging(),
        setMode: (mode) => {
            characterViewWiring.selectTool(mode);
            return true;
        },
        zoomStep: (direction) => {
            characterViewWiring.zoomStep(direction);
            return true;
        },
        resetView: () => {
            characterViewWiring.resetView();
            return true;
        },
        // 選択のツール以外のとき、先に選択のツールへ替えてから選ぶ（ベクターエディタのensureSelectModeと同じ。常にtrueでブラウザ標準の全選択・Ctrl+Iを起こさない）
        selectAll: () => {
            characterViewWiring.selectTool(OperationMode.SELECT);
            characterInputTracker.selectAll();
            return true;
        },
        invertSelection: () => {
            characterViewWiring.selectTool(OperationMode.SELECT);
            characterInputTracker.invertSelection();
            return true;
        },
        deleteSelection: () => characterAnchorEditor.deleteSelectedCharacterAnchor() || characterPartEditor.deleteSelected(),
        duplicate: () => {
            characterAnchorEditor.duplicateSelectedCharacterAnchor() || characterPartEditor.duplicateSelected();
            return true;
        },
        bringToFront: () => characterPartEditor.reorderSelected(ShapeOrderOperation.BRING_TO_FRONT),
        bringForward: () => characterPartEditor.reorderSelected(ShapeOrderOperation.BRING_FORWARD),
        sendBackward: () => characterPartEditor.reorderSelected(ShapeOrderOperation.SEND_BACKWARD),
        sendToBack: () => characterPartEditor.reorderSelected(ShapeOrderOperation.SEND_TO_BACK),
        nudgeSelection: (delta) => characterAnchorEditor.nudgeSelectedCharacterAnchor(delta) || characterPartEditor.nudgeSelected(delta),
        flipHorizontal: () => characterInputTracker.flipSelection(PART_FLIP_AXIS.HORIZONTAL),
        flipVertical: () => characterInputTracker.flipSelection(PART_FLIP_AXIS.VERTICAL),
        cancel: () => characterInputTracker.cancelTransformDrag() || characterInputTracker.cancelCharacterAnchorDrag() || characterPartDrag.cancel() || characterPartListWiring.cancelRowDrag() || characterInputTracker.clearSelection(),
        undo: () => characterPartEditor.undo(),
        redo: () => characterPartEditor.redo(),
        toggleBackground: shortcutActions.toggleBackground,
        toggleGrid: shortcutActions.toggleGrid,
        // アンカーから親への点線の表示の切り替え（L。キャラクターエディタだけ。表示の状態を切り替えるだけで常にtrue。メニューの「親のリンク」と同じキー）
        toggleCharacterAnchorLinks: () => {
            displayState.toggleCharacterAnchorLinks();
            return true;
        },
        toggleFloatWindows: shortcutActions.toggleFloatWindows
    };

    // キャラクターエディタのメニュー。開閉の手順はベクターエディタと同じMenuBarWiringを使い、渡す定義と項目の状態の照会（itemSource）だけが違う。
    // 項目の状態は、ファイル操作の側（保存データをすべて消去する）・表示の状態（✓）・キャラクターの一覧の状態（新規キャラクター）・
    // パーツの手順の状態（characterPartEditor.describeEditState()。複製・削除・重なり順の押せる/押せない）と、アンカーの手順の状態（characterAnchorEditor.describeCharacterAnchorEditState()。選んでいるアンカーの複製・削除）の値を規則へ渡して求める。
    // 購読は、ファイル操作・キャラクターの一覧・履歴に加えて、パーツの選択（characterPartSelection）と中身の変化（characterPartEditor）
    const characterMenuBarWiring = new MenuBarWiring({
        hostElement: document.getElementById('toolbar'),
        barSelector: '#character-menu-bar',
        backdropSelector: '#character-menu-backdrop',
        itemSource: {
            menus: CHARACTER_MENU_DEFINITIONS,
            resolveItemStates: () => {
                const fileState = canvasFileOperations.getState();
                const characterState = characterFileOperations.getState();
                return resolveCharacterMenuItemStates({
                    fileState: { loading: fileState.loading, busy: fileState.busy, canManage: fileState.canManage },
                    display: displayState.getState(),
                    characterState: { loading: characterState.loading, busy: characterState.busy, canManage: characterState.canManage, openCharacterId: characterState.openCharacterId },
                    history: { canUndo: characterHistoryManager.canUndo(), canRedo: characterHistoryManager.canRedo() },
                    parts: characterPartEditor.describeEditState(),
                    characterAnchors: characterAnchorEditor.describeCharacterAnchorEditState()
                });
            },
            onChange: (callback) => {
                canvasFileOperations.onChange(callback);
                characterFileOperations.onChange(callback);
                characterHistoryManager.onChange(callback);
                characterPartSelection.onChange(callback);
                characterPartEditor.onChange(callback);
            }
        },
        isDragging: () => characterShortcutActions.isDragging(),
        runShortcutAction: (action, arg) => characterShortcutActions[action](arg),
        commands: {
            createCharacter: () => characterLibrary.createCharacter(),
            openFile: () => characterPalette.openFilePicker(),
            exportCharacter: () => characterFileOperations.exportOpenCharacter(),
            exportCharacterSet: () => characterFileOperations.exportCharacterSet(),
            exportProjectZip: () => characterFileOperations.exportProjectZip(),
            fitView: () => characterViewWiring.fitView(),
            eraseSavedData: () => savedDataEraser.eraseAll(),
            deleteSelectionOrVertices: () => characterAnchorEditor.deleteSelectedCharacterAnchor() || characterPartEditor.deleteSelected()
        }
    });
    new KeyboardShortcuts(characterShortcutActions, {
        isMenuOpen: () => characterMenuBarWiring.isOpen(),
        closeMenu: () => characterMenuBarWiring.close()
    }, { mode: EDITOR_MODE.CHARACTER, isActive: () => editorModeState.isCharacter() });

    // モードの切り替え（ボタン・bodyのクラス・document.title）。生成のときに今のモードで1回同期する（bodyのクラスが付く）。
    // 大きさの実測とresetView()はここより前に済んでいてよい（クラスの有無で、実測する物の大きさが変わらないため。キャンバス・定規・右のパネルの列はvisibilityで隠し、上端の2行は高さが固定）。
    // 受理の判定はcanSwitchEditorMode（core/）で、ここは値を渡すだけ。ベクターエディタを離れるときは、線を引いている途中を残して終え、作成途中の図形を捨て、スポイトの待ち受けをやめる
    // （setModeは呼ばない。ツール・選択を残すため）。キャラクターエディタを離れるときに行う処理は今は無い
    const editorModeWiring = new EditorModeWiring({
        editorModeState,
        canSwitch: () => canSwitchEditorMode({
            canvasState: canvasFileOperations.getState(),
            characterState: characterLibrary.getState(),
            isVectorDragging: shortcutActions.isDragging(),
            isCharacterDragging: characterShortcutActions.isDragging()
        }),
        leaveHandlers: {
            [EDITOR_MODE.VECTOR]: () => {
                inputTracker.finishLineDrawing();
                inputTracker.abortOngoingOperation();
                styleEyedropper.stop();
            },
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
                    const state = characterLibrary.getState();
                    return state.loading ? null : state.openCharacterName;
                },
                onChange: (callback) => characterLibrary.onChange(callback)
            }
        }
    });

    // 9. 開発者向け確認用ウィンドウ配線（URLに`?dev`がある場合のみ。判定結果はグローバルへ公開しない）
    const isDevMode = new URLSearchParams(window.location.search).has('dev');
    if (isDevMode) {
        const devPanel = new DevPanel(document.getElementById('window-dev-panel'), {
            // 現在の全図形を作業データ形式のJSON文字列へ変換する
            onExport: () => DocumentSerializer.serializeToString(model.getItems()),
            // JSON文字列から図形一式を復元する。全体の読み込みに失敗した場合はキャンバスを変更しない。
            // 成功時のみ、進行中の入力操作を中断してから図形一式を入れ替える（この順序を厳守すること）。
            // 再描画はmodel.onChange経路のみで行い、ここでは呼ばない。
            // 復元は1件の編集操作として履歴に記録する（失敗時は記録しない）。中断を先に行うのは、
            // ドラッグ中だった場合にその中断分が先に1件として確定するため（beginEditは必ず中断の後）。
            // 復元前後の違いが折りたたみだけのときは、commitEditは作業データ（折りたたみを含まない）が同じなら記録せず、model.replaceAllShapesはonCollapsedChangeを通知しないため、
            // 履歴にも自動保存の予約（requestSave）にも入らない（開発用の画面だけ。折りたたみは次に自動保存が走るときに一緒に保存される）。
            // 成功時はスポイトの待ち受けもやめる（通常のインポートはapplyModeの経路でやめるが、復元はapplyModeを通らないためここで呼ぶ。
            // 押し込みの同期はstyleEyedropper.onChange経路に任せる）。失敗時は何も変えない
            // 本コールバックから例外を漏らさないこと（DevPanelは捕捉しない）
            // キャンバスの読み込み中（起動時の復元の完了前）は、図形一式・履歴に触れずに失敗として返す
            // （読み込み完了時の切り替え処理で図形一式が入れ替えられ、履歴もリセットされて復元内容が消されるため）
            onImport: (text) => {
                if (canvasLibrary.getState().loading) {
                    return { ok: false, restoredCount: 0, reassignedCount: 0, skipped: [], error: 'キャンバスの読み込み中です' };
                }
                const result = DocumentSerializer.deserializeFromString(text);
                if (!result.ok) {
                    return { ok: false, restoredCount: 0, reassignedCount: 0, skipped: [], error: result.error };
                }
                inputTracker.abortOngoingOperation();
                styleEyedropper.stop();
                historyManager.beginEdit();
                const reassignedCount = model.replaceAllShapes(result.items);
                historyManager.commitEdit();
                return { ok: true, restoredCount: result.shapes.length, reassignedCount, skipped: result.skipped, error: null };
            },
        });
        devPanel.show();
    }

    // 起動時初期化：UIの初期表示（左のツールバーの押し込みの表示とオプションバーの出すまとまり）を
    // InputTrackerの内部状態に同期させる
    applyMode(OperationMode.SELECT);

    // 起動直後の初回描画を明示的に行う。上記applyModeの経路（setMode → clearSelection）が
    // 無条件にmodel.onChangeを通知するため描画はされるが、それは副作用への偶然の依存になる。
    // 通知を「値が変化した場合のみ」にすると起動直後に何も描画されなくなる。
    // 初期化の最後に1回描画することで、起動時の表示（背景グリッド等）を通知の有無から独立させる。
    renderCurrentState();

    // 定規も同様に、onChange通知（ビュー変換・カーソル位置）やリサイズに依存させず、起動時に1回描く
    // （カーソル位置は未取得のため印は出ない）
    renderRulers();

    // 倍率表示の初期化も同様に、index.htmlの初期文字列（"100%"）やonChange通知に依存させず、
    // ViewTransformの実値で明示的に1回同期する
    syncZoomDisplay();

    // ステータスバーの各表示（座標・大きさ・グリッド・表示の切り替え・スナップ・左右のパネルの表示）も同様に、
    // index.htmlの初期状態やonChange通知に依存させず、実値で明示的に1回ずつ同期する
    displayWiring.syncAll();

    // オプションバーのスタイルのまとまりの表示も同様に、index.htmlの初期状態やonChange通知に依存させず、
    // Modelの選択・直前に使った値の実値で明示的に1回同期する
    syncOptionBarStyleGroup();

    // オプションバーの位置のまとまりのX・Yの欄も同様に、index.htmlの初期状態やonChange通知に依存させず、
    // 選択・操作モード・図形の実値で明示的に1回同期する
    syncOptionBarPositionGroup();

    // オプションバーの整列・分布のまとまりの8ボタンの押せる/押せない状態も同様に、index.htmlの初期disabled属性や
    // onChange通知に依存させず、選択集合と図形の外枠の実値で明示的に1回同期する
    syncOptionBarAlignGroup();

    // 図形のパネルの不透明度の欄も同様に、index.htmlの初期disabled属性やonChange通知に依存させず、選択集合・図形の実値で明示的に1回同期する
    syncShapeOpacityField();

    // オプションバーの分割のまとまり（「分割」「区間を消す」）の押せる/押せないも同様に、index.htmlの初期disabled属性や
    // onChange通知に依存させず、選択集合・頂点の選択・図形の実値で明示的に1回同期する
    syncOptionBarSplitGroup();

    // オプションバーの大きさのまとまり（幅・高さ・比率の鍵）と変形のまとまり（角度・基準点・反転）も同様に、index.htmlの初期状態や
    // onChange通知に依存させず、選択・操作モード・図形の実値と設定の実値で明示的に1回同期する
    syncOptionBarSizeGroup();
    syncOptionBarTransformGroup();
    // 下絵のまとまりも同様に、下絵の実値で明示的に1回同期する
    syncOptionBarUnderlayGroup();
    // フリーハンドのまとまり（精度の欄）も同様に、精度の今の値で明示的に1回同期する
    syncOptionBarFreehandGroup();

    // 図形の一覧（行・選択の見た目・サムネイル）も同様に、onChange通知に依存させず、図形一式と選択の実値で明示的に1回同期する
    itemListWiring.sync();

    // キャンバス名の表示・読み込み中の覆い要素・キャンバスパレットも同様に、onChange通知に依存させず
    // 状態の実値で明示的に1回同期する（名前の表示・覆い要素はCanvasLibrary、パレットはCanvasFileOperationsの状態。
    // start()前のloadingは真のため「読み込み中」として表示される）
    syncCanvasNameDisplay();
    syncLoadingCover();
    canvasPalette.render(canvasFileOperations.getState());

    // 最後に開いていたキャンバスを非同期に読み込む（awaitしない。start()はrejectしない）。
    // 読み込み完了時に切り替え処理で図形一式が入り（倍率100%・原点はキャンバス中央・選択モード・履歴は空）、
    // onChange通知で覆い要素が非表示になってキャンバスを操作できるようになる
    canvasLibrary.start();
    // キャラクターの一覧の読み込みも同じく待たない（start()はrejectしない）。CanvasLibraryの読み込みとどちらが先に終わってもよい
    characterLibrary.start();
    // 書き出していない変更の印の控えの読み込みも待たない（start()はrejectしない）。一覧の読み込みとどちらが先に終わってもよい（読み込み前は全部に印）
    characterExportMarks.start();
});
