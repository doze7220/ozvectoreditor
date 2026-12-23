/**
 * 責務: ベクターエディタの部品の生成・依存の注入・購読の登録と、起動時の1回の同期、既存のAPIを決められた順に呼ぶ連携（ベクターエディタの組み立て）。
 */

/**
 * 持たないもの：判定のロジックと、作業データの中身の解釈（各部品と規則が持つ）。共通の部品の生成とエディタをまたぐつなぎ（main.jsが注入する）。
 * キャラクターエディタの部品は参照しない。持たないものの例：
 * - 削除：メニューの「削除」はcommands.deleteSelectionOrVertices（inputTracker.deleteSelectionOrVertices()）を呼ぶだけで、頂点の選択のときは選んだ点、
 *   それ以外は選択の削除という振り分けはInputTracker（振り分けの規則はcore/VertexEditRules）が持つため、削除のための操作モードの判定はここに無い。
 *   model.deleteShapesも直接呼ばない（受理判定はInputTracker、削除の実体は注入するgroupEditor.removeSelection()）。
 * - 項目の押せる/押せない：取り消し・やり直し・削除・結合などの押せる/押せないを同期する関数は無い。メニューの項目の状態は、MenuBarWiringが
 *   メニューを開くときと項目を押したときにitemSource（wiring/VectorMenuItemSourceが各部品の照会を集める）で求める
 *   （model.onChange・historyManager.onChange・viewTransform.onChangeへは登録しない）。
 *
 * 2段に分ける理由：CanvasLibraryのコンストラクタは1段目で作るhistoryManagerを要り、2段目の部品（図形の一覧・メニュー）のコンストラクタは
 * canvasLibrary・canvasFileOperationsの実物を要る。さらにcanvasLibraryの購読は下絵 → CanvasFileOperationsの順にする。
 *
 * 守る順：
 * - createVectorEditorの中で、InputTrackerより前に作る物：transformInputSettings（第7引数の照会が参照する）、historyManager（コンストラクタへ注入する）、
 *   endpointSnapper（同じ）、styleEyedropper（コンストラクタが#updateCursor()でisPickingShape()を呼ぶ）、pointerRefreshScheduler（判定し直しの要求を注入する）。
 *   注入で受けるeditorModeState・unitSnapSettings・shapeExtentReader・resolveCursorValue（コンストラクタが呼ぶ）も、main.jsがcreateVectorEditorより前に用意する。
 * - underlayControllerは、再描画の購読（wireVectorView）より前に作る（再描画が下絵の描く内容を照会する）。
 * - connectCanvasLibraryは、main.jsで、CanvasLibraryの生成の直後・CanvasFileOperationsの生成の前に呼ぶ（canvasLibraryの購読を下絵 → ファイル操作の順にする）。
 * - connectCanvasFiles（中身はconnectVectorEditor）は、main.jsで、CanvasFileOperationsの生成とFileDropWiringの後、AltKeyGuardと
 *   キャラクターエディタの組み立てより前に呼ぶ（同じ通知元・documentへの登録の順を守るため。
 *   canvasLibraryは下絵 → CanvasFileOperations → 名前の表示 → 覆い → 図形の一覧、canvasFileOperationsはパレットの描き直し → 右の列の並べ直し → メニュー。
 *   documentのkeydownはInputTracker → ベクターエディタのKeyboardShortcuts → AltKeyGuard）。
 * - connectVectorEditorの中は、オプションバーの全部のまとまりを作る前にツールの切り替え（applyModeなど）を呼ばない
 *   （出す・隠すの同期が、まだ無いまとまりを参照する）。
 */

import { OperationMode } from '../common/core/InputModes.js';
import { EDITOR_MODE } from '../common/core/EditorModeRules.js';
import { hasCtrlModifier } from '../common/core/CanvasInputRules.js';
import { KeyboardShortcuts } from '../common/core/KeyboardShortcuts.js';
import { ToolPalette } from '../common/palette/ToolPalette.js';
import { SidePanelWiring } from '../common/wiring/SidePanelWiring.js';
import { MenuBarWiring } from '../common/wiring/MenuBarWiring.js';
import { TOOL_IDS } from './core/ToolRules.js';
import { resolveOptionBarGroupVisibility } from './core/OptionBarGroupRules.js';
import { ShapeOrderEditor } from './edit/ShapeOrderEditor.js';
import { ItemRenameEditor } from './edit/ItemRenameEditor.js';
import { ItemStateEditor } from './edit/ItemStateEditor.js';
import { CompoundPathEditor } from './edit/CompoundPathEditor.js';
import { NudgeEditor } from './edit/NudgeEditor.js';
import { PositionInputEditor } from './edit/PositionInputEditor.js';
import { ShapeAlignEditor } from './edit/ShapeAlignEditor.js';
import { ShapeOpacityEditor } from './edit/ShapeOpacityEditor.js';
import { PathSplitEditor } from './edit/PathSplitEditor.js';
import { PathConvertEditor } from './edit/PathConvertEditor.js';
import { TransformInputEditor } from './edit/TransformInputEditor.js';
import { ColorPickerWiring } from './wiring/ColorPickerWiring.js';
import { wireOptionBarStyleGroup } from './wiring/OptionBarStyleWiring.js';
import {
    wireOptionBarPositionGroup, wireOptionBarAlignGroup, wireShapeOpacityField, wireOptionBarSizeGroup,
    wireOptionBarTransformGroup, wireOptionBarSplitGroup, wireOptionBarUnderlayGroup, wireOptionBarFreehandGroup
} from './wiring/OptionBarGroupWiring.js';
import { createVectorShortcutActions } from './wiring/VectorShortcutActions.js';
import { wireToolSwitch } from './wiring/ToolSwitchWiring.js';
import { ItemListWiring } from './wiring/ItemListWiring.js';
import { createVectorMenuItemSource } from './wiring/VectorMenuItemSource.js';
import { UnderlayWiring } from './wiring/UnderlayWiring.js';
import { DocumentSerializer } from '../common/io/DocumentSerializer.js';
import { isCanvasManageLocked } from '../common/core/MenuItemRules.js';
import { resolveNameEditKey } from '../common/core/ItemListRules.js';
import { isDoublePress } from '../common/core/DoublePressRules.js';
import { PngSizeStorage } from './io/PngSizeStorage.js';
import { CanvasPalette } from './palette/CanvasPalette.js';
import { DevPanel } from './palette/DevPanel.js';
import { CanvasListRowDrag } from './wiring/CanvasListRowDrag.js';
import { PngExportWiring } from './wiring/PngExportWiring.js';
import { CanvasManager } from '../common/core/CanvasManager.js';
import { RulerRenderer } from '../common/core/RulerRenderer.js';
import { CanvasCursorTracker } from '../common/core/CanvasCursorTracker.js';
import { ViewTransform } from '../common/core/ViewTransform.js';
import { HistoryManager } from '../common/core/HistoryManager.js';
import { DocumentFileIO } from '../common/io/DocumentFileIO.js';
import { InputTracker } from './core/InputTracker.js';
import { ModifierKeyTracker } from './core/ModifierKeyTracker.js';
import { PointerRefreshScheduler } from './core/PointerRefreshScheduler.js';
import { WindowManager } from './core/WindowManager.js';
import { TransformInputSettings } from './core/TransformInputSettings.js';
import { FreehandToleranceSettings } from './core/FreehandToleranceSettings.js';
import { ShapeInserter } from './edit/ShapeInserter.js';
import { PathJoiner } from './edit/PathJoiner.js';
import { EndpointSnapper } from './edit/EndpointSnapper.js';
import { ClipboardController } from './edit/ClipboardController.js';
import { SnapshotAdapter } from './edit/SnapshotAdapter.js';
import { ShapeStyleEditor } from './edit/ShapeStyleEditor.js';
import { StyleEyedropper } from './edit/StyleEyedropper.js';
import { GroupEditor } from './edit/GroupEditor.js';
import { PathVertexEditor } from './edit/PathVertexEditor.js';
import { UnderlayController } from './edit/UnderlayController.js';
import { SpriteRasterizer } from './io/SpriteRasterizer.js';
import { FreehandToleranceStorage } from './io/FreehandToleranceStorage.js';
import { UnderlayStorage } from './io/UnderlayStorage.js';
import { wireVectorView } from './wiring/VectorViewWiring.js';
import { DisplayWiring } from './wiring/DisplayWiring.js';

/**
 * createCanvasListPanelが受けるもの。
 * @typedef {Object} CanvasListPanelDeps
 * @property {import('../common/edit/CanvasLibrary.js').CanvasLibrary} canvasLibrary - キャンバスの一覧の状態と操作
 * @property {import('../common/edit/CanvasFileOperations.js').CanvasFileOperations} canvasFileOperations - ファイル操作
 * @property {import('./edit/UnderlayController.js').UnderlayController} underlayController - 下絵の読み込み先
 * @property {() => boolean} isOtherDragging - ほかのドラッグ中か（真の間は行のドラッグを始めない）
 * @property {(id: string, deleteNode: (nodeId: string) => *) => *} deleteNodeWithCharacters - 中のキャラクターと音も一緒に消すプロジェクト・フォルダの削除。deleteNodeは一覧のノードを消す関数
 * @property {(projectId: string) => (number|null)} countProjectCharacters - プロジェクトのキャラクターの数（nullは数えられない間で、確認の文を出さず、消させない）
 * @property {(projectId: string) => (number|null)} countProjectSounds - プロジェクトの音の数（nullの扱いはキャラクターの数と同じ）
 * @property {(canvasId: string) => string} describeCanvasUsage - キャンバスの削除の確認の文に足す文
 */

/**
 * createCanvasListPanelが返すもの。
 * @typedef {Object} CanvasListPanel
 * @property {PngSizeStorage} pngSizeStorage - 出力（PNG）の幅と高さの記憶
 * @property {PngExportWiring} pngExportWiring - 出力（PNG）の小窓の配線
 * @property {CanvasPalette} canvasPalette - キャンバスの一覧のパネル
 * @property {CanvasListRowDrag} canvasListRowDrag - キャンバスの一覧の行のドラッグ
 * @property {() => void} syncCanvasNameDisplay - 開いているキャンバスの名前の表示の同期
 * @property {() => void} syncLoadingCover - 読み込み中の覆いの表示の同期
 */

/**
 * キャンバスの一覧のパネルと、出力（PNG）の小窓・行のドラッグ・キャンバス名の表示・読み込み中の覆いを生成し、購読を登録する。
 * 起動時の1回の同期は呼び出し側が行う（返り値のsyncCanvasNameDisplay・syncLoadingCover・canvasPalette.render）。
 * @param {CanvasListPanelDeps} deps - 受けるもの
 * @returns {CanvasListPanel} 生成した部品と同期の関数
 */
function createCanvasListPanel({
    canvasLibrary,
    canvasFileOperations,
    underlayController,
    isOtherDragging,
    deleteNodeWithCharacters,
    countProjectCharacters,
    countProjectSounds,
    describeCanvasUsage
}) {
    // 出力（PNG）の小窓の配線はPngExportWiring（wiring/）が、幅と高さの記憶はPngSizeStorage（io/）が、
    // PNGの描き出しはSpriteRasterizer（io/。createVectorEditorが生成して返し、main.jsがCanvasFileOperationsへ注入）が持つ。ここは生成・注入のみを行う。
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
        // プロジェクトの削除は、中のキャラクターと音も一緒に消す手順（受けた関数が読むキャラクターエディタとサウンドは後で組み立てられるが、呼ばれるのは起動後の利用者の操作のみ）
        onDeleteNode: (id) => deleteNodeWithCharacters(id, (nodeId) => canvasLibrary.deleteNode(nodeId)),
        countProjectCharacters: (projectId) => countProjectCharacters(projectId),
        /**
         * プロジェクトの音の数を求める。
         * @param {string} projectId プロジェクトの識別子
         * @returns {number|null}
         */
        countProjectSounds: (projectId) => countProjectSounds(projectId),
        // 削除の確認の文に足す「使っているキャラクター」の文（受けた関数が読むキャラクターエディタは後で組み立てられるが、呼ばれるのは起動後の利用者の操作のみ）
        describeCanvasUsage: (id) => describeCanvasUsage(id),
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
    // isOtherDragging（ほかのドラッグ中は始めない）は受けた関数。読む先（図形の一覧・右の列）は後で生成されるが、呼ばれるのは起動後の利用者の操作のみ
    const canvasListRowDrag = new CanvasListRowDrag({
        palette: canvasPalette,
        getRows: () => canvasLibrary.getState().rows,
        isLocked: () => isCanvasManageLocked(canvasFileOperations.getState()),
        isOtherDragging,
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

    return { pngSizeStorage, pngExportWiring, canvasPalette, canvasListRowDrag, syncCanvasNameDisplay, syncLoadingCover };
}

/**
 * openDevPanelが受けるもの。
 * @typedef {Object} DevPanelDeps
 * @property {import('../common/core/VectorModel.js').VectorModel} model - 図形一式の書き出し・入れ替え先
 * @property {import('../common/edit/CanvasLibrary.js').CanvasLibrary} canvasLibrary - 読み込み中かの照会
 * @property {import('./core/InputTracker.js').InputTracker} inputTracker - 復元の前の入力操作の中断
 * @property {import('./edit/StyleEyedropper.js').StyleEyedropper} styleEyedropper - 復元の前のスポイトの待ち受けの取りやめ
 * @property {import('../common/core/HistoryManager.js').HistoryManager} historyManager - 復元の記録先
 */

/**
 * 開発者向け確認用ウィンドウを生成して表示する。URLに`?dev`がある場合のみ（判定結果はグローバルへ公開しない）。
 * @param {DevPanelDeps} deps - 受けるもの
 * @returns {void}
 */
function openDevPanel({ model, canvasLibrary, inputTracker, styleEyedropper, historyManager }) {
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
}

/**
 * connectVectorEditorが内部の部品として受けるもの（1段目で作る部品と、描画・表示の関数）。
 * @typedef {Object} VectorEditorParts
 * @property {import('../common/core/VectorModel.js').VectorModel} model - 図形一式
 * @property {import('../common/core/DisplayState.js').DisplayState} displayState - 表示の状態
 * @property {import('../common/edit/ShapeExtentReader.js').ShapeExtentReader} shapeExtentReader - 外枠の照会
 * @property {import('../common/core/EditorModeState.js').EditorModeState} editorModeState - 今のモード
 * @property {import('./core/InputTracker.js').InputTracker} inputTracker - 入力
 * @property {import('../common/core/HistoryManager.js').HistoryManager} historyManager - 履歴
 * @property {import('./edit/StyleEyedropper.js').StyleEyedropper} styleEyedropper - スポイト
 * @property {import('./core/TransformInputSettings.js').TransformInputSettings} transformInputSettings - 基準点・比率の鍵
 * @property {import('./core/FreehandToleranceSettings.js').FreehandToleranceSettings} freehandToleranceSettings - フリーハンドの精度の今の値
 * @property {import('./io/FreehandToleranceStorage.js').FreehandToleranceStorage} freehandToleranceStorage - フリーハンドの精度の保存先
 * @property {import('./edit/UnderlayController.js').UnderlayController} underlayController - 下絵
 * @property {import('./edit/ClipboardController.js').ClipboardController} clipboardController - クリップボード
 * @property {import('./edit/PathJoiner.js').PathJoiner} pathJoiner - 結合
 * @property {import('./edit/ShapeStyleEditor.js').ShapeStyleEditor} shapeStyleEditor - スタイルの変更
 * @property {import('./edit/GroupEditor.js').GroupEditor} groupEditor - まとめる・解除・削除
 * @property {import('./wiring/DisplayWiring.js').DisplayWiring} displayWiring - ステータスバーと表示の切り替え
 * @property {() => void} renderCurrentState - 再描画
 * @property {() => void} renderRulers - 定規の描画
 * @property {() => void} syncZoomDisplay - 倍率の表示の同期
 * @property {() => void} resetViewToCenter - 表示のリセット
 * @property {(direction: 1|-1) => void} zoomAtCanvasCenter - キャンバスの中心基準で1刻み拡大・縮小する
 */

/**
 * connectCanvasFiles（connectVectorEditor）が受けるもの（main.jsが渡す）。
 * @typedef {Object} VectorEditorDeps
 * @property {import('../common/edit/CanvasLibrary.js').CanvasLibrary} canvasLibrary - キャンバスの一覧の状態と操作
 * @property {import('../common/edit/CanvasFileOperations.js').CanvasFileOperations} canvasFileOperations - ファイル操作
 * @property {{toggleBackground: () => boolean, toggleGrid: () => boolean, toggleFloatWindows: () => boolean}} displayShortcutActions - 両方のエディタで使う表示の切り替え
 * @property {(id: string, deleteNode: (nodeId: string) => *) => *} deleteNodeWithCharacters - 中のキャラクターと音も一緒に消すプロジェクト・フォルダの削除
 * @property {(projectId: string) => (number|null)} countProjectCharacters - プロジェクトのキャラクターの数（nullは数えられない間で、確認の文を出さず、消させない）
 * @property {(projectId: string) => (number|null)} countProjectSounds - プロジェクトの音の数（nullの扱いはキャラクターの数と同じ）
 * @property {(canvasId: string) => string} describeCanvasUsage - キャンバスの削除の確認の文に足す文
 * @property {() => *} eraseSavedData - 保存データをすべて消去する
 */

/**
 * connectCanvasFiles（connectVectorEditor）が返すもの（使うのはmain.js）。
 * @typedef {Object} VectorEditor
 * @property {() => void} switchToSelectMode - 進行中の入力操作を中断して選択モードにする
 * @property {() => *} confirmOpenUnsaved - CanvasPalette.confirmOpenUnsavedをそのまま呼ぶ
 * @property {(info: {count: number, isImport: boolean}) => *} confirmDropFiles - CanvasPalette.confirmDropFilesをそのまま呼ぶ
 * @property {(initialName: string) => *} promptCanvasName - CanvasPalette.promptCanvasNameをそのまま呼ぶ
 * @property {(unexported: *, unexportedCharacters: *) => *} confirmEraseSavedData - CanvasPalette.confirmEraseSavedDataをそのまま呼ぶ
 * @property {import('./io/PngSizeStorage.js').PngSizeStorage} pngSizeStorage - 出力（PNG）の幅と高さの記憶
 * @property {() => boolean} isDragging - ドラッグ中か
 * @property {() => void} leave - ベクターエディタを離れるときの処理
 * @property {() => void} start - ?devのウィンドウと、起動時の1回の同期
 */

/**
 * ベクターエディタの2段目（キャンバスの一覧・下絵の貼り付け・ツール・オプションバー・図形の一覧・右の列・キー・メニュー）を生成し、購読を登録する。
 * この中の生成と登録の順は、同じ通知元・documentへの登録の順になるので変えない。
 * 起動時の1回の同期は、返すstartを呼び出し側が起動の終わり（キャンバスの読み込みの開始より前）に呼ぶ。
 * @param {VectorEditorParts} parts - 内部の部品
 * @param {VectorEditorDeps} deps - 受けるもの
 * @returns {VectorEditor} エディタの外から使う口
 */
function connectVectorEditor(parts, deps) {
    const {
        model, displayState, shapeExtentReader, editorModeState, inputTracker, historyManager, styleEyedropper,
        transformInputSettings, freehandToleranceSettings, freehandToleranceStorage, underlayController,
        clipboardController, pathJoiner, shapeStyleEditor, groupEditor, displayWiring,
        renderCurrentState, renderRulers, syncZoomDisplay, resetViewToCenter, zoomAtCanvasCenter
    } = parts;
    const {
        canvasLibrary, canvasFileOperations, displayShortcutActions,
        deleteNodeWithCharacters, countProjectCharacters, countProjectSounds, describeCanvasUsage, eraseSavedData
    } = deps;

    // キャンバスの一覧のパネル（出力（PNG）の小窓・行のドラッグ・キャンバス名の表示・読み込み中の覆いを含む）。
    // isOtherDraggingが読むitemListWiring・sidePanelWiringは後でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ
    const { pngSizeStorage, pngExportWiring, canvasPalette, canvasListRowDrag, syncCanvasNameDisplay, syncLoadingCover } = createCanvasListPanel({
        canvasLibrary,
        canvasFileOperations,
        underlayController,
        isOtherDragging: () => inputTracker.isDragging() || itemListWiring.isRowDragging() || sidePanelWiring.isDragging(),
        deleteNodeWithCharacters,
        countProjectCharacters,
        countProjectSounds,
        describeCanvasUsage
    });

    // 下絵の貼り付け（paste）の配線。公開メソッドは無いのでインスタンスは保持しない（落とした画像はCanvasDropImporterが下絵へ渡す）。
    // 貼り付けは、今のモードがベクターエディタのときだけ働く（isActive。キャラクターエディタの間に下絵を読み込まない）
    new UnderlayWiring({
        getMode: () => inputTracker.getMode(),
        loadImage: (blob) => underlayController.loadImage(blob),
        isActive: () => editorModeState.isVector()
    });

    // 左のツールバー（ツールのボタン）の配線
    // ツールの識別子一覧はToolRulesのTOOL_IDS（選択・頂点の選択・キャンバス移動・スポイト・グラデーション・SHAPE_TYPES）。ボタンはid`tool-${toolId}`で照合される
    const toolPalette = new ToolPalette(document.getElementById('left-toolbar'), TOOL_IDS, (toolId) => selectTool(toolId));

    // ツールの切り替えの経路と押し込みの同期（実体は`wiring/ToolSwitchWiring`）。
    // オプションバーの出す・隠すは下のsyncOptionBarGroupVisibilityを渡す。全部のまとまりを作る前にapplyModeなどを呼ばないこと
    const {
        resolveCurrentTool, applyMode, ensureSelectMode, selectModeTool, selectShapeTool,
        startEyedropper, startUnderlayTool, selectTool
    } = wireToolSwitch({
        toolPalette,
        inputTracker,
        styleEyedropper,
        displayState,
        syncOptionBarGroupVisibility: (activeTool) => syncOptionBarGroupVisibility(activeTool)
    });

    // オプションバー（スタイルのまとまり）の配線（実体は`wiring/OptionBarStyleWiring`）
    // 変更の手順（選択中の図形または直前に使った値への適用・履歴への記録・カラーピッカーの開いた記録）はShapeStyleEditor（edit/）が持つ。
    // 小窓の配線はColorPickerWiring（wiring/）が持ち、線・塗りを知らない。ここは生成とつなぎだけ。
    const colorPickerWiring = new ColorPickerWiring({ dialogElement: document.getElementById('color-picker-dialog') });
    const { optionBarStyleGroup, strokeSettingsPanel, fillSettingsPanel, syncOptionBarStyleGroup } =
        wireOptionBarStyleGroup({ model, shapeStyleEditor, colorPickerWiring });

    // 重なり順（キー）の配線
    // 変更の手順（並びを変える1件の編集操作）はShapeOrderEditor（edit/）が、並べ替えの規則はShapeOrderRules（edit/）が持ち、
    // ここは生成・注入のみを行う。重なり順の変更はキー（Home/PageUp/PageDown/End）から呼ばれる。
    const shapeOrderEditor = new ShapeOrderEditor({ model, editRecorder: historyManager });

    // 微調整（矢印キー）の配線
    // 動かす対象の決定とまとめの鍵はNudgeTargetRules（core/）が、動かす1件の編集操作はNudgeEditor（edit/）が持ち、
    // ここは生成・注入のみを行う（判定・計算を書かない）。再描画・UI同期は既存のmodel.onChange・historyManager.onChangeの経路のみで行う。
    const nudgeEditor = new NudgeEditor({ model, editRecorder: historyManager, getMode: () => inputTracker.getMode() });

    // オプションバー（位置のまとまり）の配線（実体は`wiring/OptionBarGroupWiring`）
    // 欄の内容と移動量の規則はPositionInputRules（edit/）が、手順はPositionInputEditor（edit/）が、
    // 移動と記録はNudgeEditor（上で生成した同じインスタンス）が持つ。
    // shapeExtentReader（edit/ShapeExtentReader。状態を持たない照会）は、renderCurrentStateとInputTrackerも使う、受け取った同じインスタンスを使う。
    // DisplayWiringが内部に持つものとは別（新しいインスタンスは作らない）。
    const positionInputEditor = new PositionInputEditor({
        model,
        getMode: () => inputTracker.getMode(),
        shapeExtentReader,
        nudgeEditor,
        getReferencePoint: () => transformInputSettings.getReferencePoint()
    });

    const { optionBarPositionGroup, syncOptionBarPositionGroup } =
        wireOptionBarPositionGroup({ model, positionInputEditor, transformInputSettings });

    // オプションバー（整列・分布のまとまり）の配線（実体は`wiring/OptionBarGroupWiring`）
    // 変更の手順（1件の編集操作と各操作で動くかの照会）はShapeAlignEditor（edit/）が、移動量の規則はShapeAlignRules（edit/）が、
    // 外枠の照会は受け取った同じshapeExtentReaderが持つ。
    const shapeAlignEditor = new ShapeAlignEditor({ model, editRecorder: historyManager, shapeExtentReader });

    const { optionBarAlignGroup, syncOptionBarAlignGroup } = wireOptionBarAlignGroup({ model, inputTracker, shapeAlignEditor });

    // 図形のパネルの不透明度の欄の配線（実体は`wiring/OptionBarGroupWiring`）
    const shapeOpacityEditor = new ShapeOpacityEditor({ model, editRecorder: historyManager });
    const { syncShapeOpacityField } = wireShapeOpacityField({ model, shapeOpacityEditor });

    // オプションバー（大きさのまとまり）の配線（実体は`wiring/OptionBarGroupWiring`）
    // 手順（1件の編集操作と表示内容の照会）はTransformInputEditor（edit/）が持つ。基準点・鍵の状態はtransformInputSettingsが持つ。
    // 外枠の照会は受け取った同じshapeExtentReaderを使う。
    const transformInputEditor = new TransformInputEditor({
        model,
        getMode: () => inputTracker.getMode(),
        shapeExtentReader,
        editRecorder: historyManager,
        getReferencePoint: () => transformInputSettings.getReferencePoint(),
        isAspectLocked: () => transformInputSettings.isAspectLocked()
    });

    const { optionBarSizeGroup, syncOptionBarSizeGroup } =
        wireOptionBarSizeGroup({ model, transformInputEditor, transformInputSettings });

    // オプションバー（変形のまとまり）の配線（実体は`wiring/OptionBarGroupWiring`。手順は上で生成した同じtransformInputEditorが持つ）
    const { optionBarTransformGroup, syncOptionBarTransformGroup, performFlip } =
        wireOptionBarTransformGroup({ model, inputTracker, transformInputEditor, transformInputSettings });

    // 図形の一覧の配線
    // 表示・サムネイル・スクロールはItemListWiring（wiring/）が、行のDOMはItemListPanel（palette/）が、判定は各規則（core/）が持つ。
    // ここは生成のみを行う（判定・計算を書かない）。外枠の照会は受け取った同じshapeExtentReaderを使う。同期はmodel.onChangeで行う。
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
        // フォルダを作るボタンが使う編集操作（受け取ったもの）
        groupEditor,
        // 目・鍵のアイコンが使う編集操作（上で生成）
        itemStateEditor,
        // 複合パスのボタンが使う編集操作（上で生成）
        compoundPathEditor
    });

    // オプションバー（分割のまとまり）の配線（実体は`wiring/OptionBarGroupWiring`）
    const pathSplitEditor = new PathSplitEditor({ model, editRecorder: historyManager, getMode: () => inputTracker.getMode() });

    const { optionBarSplitGroup, syncOptionBarSplitGroup, performPathSplit } =
        wireOptionBarSplitGroup({ model, inputTracker, pathSplitEditor });

    // メニュー「パス」の「パスに変換」の配線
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

    // オプションバー（下絵のまとまり）の配線（実体は`wiring/OptionBarGroupWiring`）
    const { optionBarUnderlayGroup, syncOptionBarUnderlayGroup } = wireOptionBarUnderlayGroup({ underlayController });

    // オプションバー（フリーハンドのまとまり）の配線（実体は`wiring/OptionBarGroupWiring`）
    const { optionBarFreehandGroup, syncOptionBarFreehandGroup } =
        wireOptionBarFreehandGroup({ freehandToleranceSettings, freehandToleranceStorage });

    // オプションバーの各まとまりの出す・隠す
    // 判定（今のツール → 出すまとまり）はOptionBarGroupRules（core/）だけが持ち、ここは照会の結果を各まとまりのsetVisibleへ渡すだけ（判定を書かない）。
    /**
     * オプションバーの各まとまりの出す・隠すを今のツールに同期する。判定はOptionBarGroupRulesの
     * resolveOptionBarGroupVisibilityだけが持ち、ここは照会の結果を各まとまりのsetVisibleへ渡すだけ。
     * 呼ぶのはwiring/ToolSwitchWiringのsyncToolPaletteだけ（今のツールを求める所を1か所にするため）。まとまりを足すときはここへ1行足す。
     * 線の設定の小パネル（strokeSettingsPanel）・塗りの設定の小パネル（fillSettingsPanel）はまとまりではなく、スタイルのまとまりが隠れるときに閉じるだけ（setVisible）。
     * 起動の途中（この関数がsetVisibleを呼ぶ部品を全部作り終える前）でsyncToolPalette（applyMode・applyShapeTypeを含む）を呼ばないこと
     * （まだ無い部品のconstが参照されてエラーになる）。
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

    // 右のパネルの列の配線
    // 見出しの折りたたみ・境目のドラッグ・高さの配分はSidePanelWiring（wiring/）が、DOMはSidePanelColumn（palette/）が、規則はSidePanelLayoutRules（core/）が持つ。ここは生成と注入のみ（判定・計算を書かない）。
    const sidePanelWiring = new SidePanelWiring({ columnElement: document.getElementById('side-panel-column') });
    // 知らせの欄の出し入れでキャンバスの一覧のパネルの固定の高さが変わるのに合わせて測り直す（表示を書くcreateCanvasListPanelの登録より後なので、書いた後に測る）
    canvasFileOperations.onChange(() => sidePanelWiring.relayout());

    // キーの対応表へ渡す操作の実体（実体は`wiring/VectorShortcutActions`）。下のメニューバーとKeyboardShortcutsへ渡す
    const shortcutActions = createVectorShortcutActions({
        model,
        inputTracker,
        historyManager,
        pathJoiner,
        clipboardController,
        shapeOrderEditor,
        groupEditor,
        nudgeEditor,
        shapeStyleEditor,
        styleEyedropper,
        displayState,
        displayShortcutActions,
        resolveCurrentTool,
        ensureSelectMode,
        selectModeTool,
        selectShapeTool,
        startEyedropper,
        startUnderlayTool,
        selectTool,
        resetViewToCenter,
        zoomAtCanvasCenter,
        performFlip,
        itemListWiring,
        canvasListRowDrag,
        sidePanelWiring
    });

    // メニューバーの配線（実体は`wiring/MenuBarWiring`。開閉の状態と表示の同期を持ち、判定・計算は持たない）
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
            eraseSavedData: () => eraseSavedData(),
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

    return {
        switchToSelectMode: () => applyMode(OperationMode.SELECT),
        confirmOpenUnsaved: () => canvasPalette.confirmOpenUnsaved(),
        confirmDropFiles: (info) => canvasPalette.confirmDropFiles(info),
        promptCanvasName: (name) => canvasPalette.promptCanvasName(name),
        confirmEraseSavedData: (unexported, unexportedCharacters) => canvasPalette.confirmEraseSavedData(unexported, unexportedCharacters),
        pngSizeStorage,
        isDragging: () => shortcutActions.isDragging(),
        // ツール・選択を残すため、setModeは呼ばない
        leave: () => {
            inputTracker.finishLineDrawing();
            inputTracker.abortOngoingOperation();
            styleEyedropper.stop();
        },
        start: () => {
            openDevPanel({ model, canvasLibrary, inputTracker, styleEyedropper, historyManager });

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
        }
    };
}

/**
 * createVectorEditorが受けるもの（main.jsが渡す）。
 * @typedef {Object} VectorEditorBaseDeps
 * @property {HTMLCanvasElement} canvas - ベクターエディタのキャンバス
 * @property {CSSStyleDeclaration} rootStyle - 配色の定義（:root）。下絵の枠・ヒゲ・頂点のハンドル・点が入る位置の印の色を1回だけ読む
 * @property {{tick: string, label: string, cursorMark: string}} rulerColors - 定規の色
 * @property {import('../common/core/VectorModel.js').VectorModel} model - 図形一式
 * @property {import('../common/core/DisplayState.js').DisplayState} displayState - 表示の状態
 * @property {import('../common/core/UnitSnapSettings.js').UnitSnapSettings} unitSnapSettings - スナップの設定
 * @property {import('../common/core/EditorModeState.js').EditorModeState} editorModeState - 今のモード
 * @property {import('../common/edit/ShapeExtentReader.js').ShapeExtentReader} shapeExtentReader - 外枠の照会
 * @property {(scene: *, baseCursor: string) => string} resolveCursorValue - 場面と今の形からキャンバスのcursorの値を求める（InputTrackerのコンストラクタの中でも呼ばれる）
 * @property {() => (string|null)} getOpenCanvasId - 開いているキャンバスのid（起動後の操作でだけ呼ぶ）
 * @property {(kind: *) => void} reportUnderlayNotice - 下絵の知らせを出す（起動後の操作でだけ呼ぶ）
 */

/**
 * createVectorEditorが返すもの（使うのはmain.js）。
 * @typedef {Object} VectorEditorBase
 * @property {import('../common/core/HistoryManager.js').HistoryManager} historyManager - 履歴
 * @property {ShapeInserter} shapeInserter - 図形の挿入
 * @property {SpriteRasterizer} pngRenderer - PNGの描き出し
 * @property {UnderlayStorage} underlayStorage - 下絵の保存先
 * @property {FreehandToleranceStorage} freehandToleranceStorage - フリーハンドの精度の保存先
 * @property {() => void} resetView - ビュー変換を初期表示へ戻す
 * @property {(file: *) => *} loadUnderlay - UnderlayController.loadImageをそのまま呼ぶ
 * @property {() => void} requestPointerRefresh - カーソルの形などの判定し直しを要求する
 * @property {(canvasLibrary: import('../common/edit/CanvasLibrary.js').CanvasLibrary) => void} connectCanvasLibrary - 下絵をキャンバスの切り替えに追従させる
 * @property {(deps: VectorEditorDeps) => VectorEditor} connectCanvasFiles - 2段目を組み立てる
 */

/**
 * ベクターエディタの1段目（入力・描画・表示）を生成し、購読を登録する。2段目は返すconnectCanvasFilesが組み立てる。
 * この中の生成と登録の順は、初期化の前提と、同じ通知元・window・documentへの登録の順になるので変えない。
 * @param {VectorEditorBaseDeps} deps - 受けるもの
 * @returns {VectorEditorBase} main.jsがつなぎに使う口
 */
export function createVectorEditor({
    canvas,
    rootStyle,
    rulerColors,
    model,
    displayState,
    unitSnapSettings,
    editorModeState,
    shapeExtentReader,
    resolveCursorValue,
    getOpenCanvasId,
    reportUnderlayNotice
}) {
    // 描画管理
    const canvasManager = new CanvasManager(canvas);
    // 定規（横・縦の2本。目盛り・数字・カーソル位置の印の描画のみ。描画に使う値は`renderRulers`が渡す）。
    // 色は受け取ったrulerColors（main.jsが配色の定義から起動時に1回だけ読んだ値）を渡す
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

    // ViewTransform (ビュー変換：表示倍率・オフセットの保持とスクリーン⇔ワールド座標変換)
    const viewTransform = new ViewTransform();

    // TransformInputSettings (基準点・比率の鍵の持ち主。保存せず、履歴・取り消し/やり直しの対象外。アプリ全体で1つ)
    // ページを開いたときは基準点＝中心・鍵＝外れている。キャンバスの切り替え・取り消し/やり直しでは触れない。
    // inputTrackerの第7引数が照会で参照するため、inputTrackerより前に生成する
    const transformInputSettings = new TransformInputSettings();

    // 下絵（下絵の状態の持ち主。画像・位置・倍率・不透明度を持ち、保存先は作業データとは別のIndexedDB。履歴・自動保存の対象外）
    // renderCurrentStateが照会するため、model.onChangeの登録より前に生成する。
    // reportUnderlayNotice（main.jsが渡す関数）が読むファイル操作は後で作られるが、呼ばれるのは利用者の操作の後だけ（起動時には呼ばれない）。
    // getCanvasCenterWorldは後の「wireVectorView」の戻り値だが、呼ばれるのは利用者の操作の後だけなので、ここから参照してよい。
    const underlayImageReader = new DocumentFileIO();
    const underlayStorage = new UnderlayStorage();
    const underlayController = new UnderlayController({
        storage: underlayStorage,
        decodeImage: (blob) => underlayImageReader.readImage(blob),
        getViewCenter: () => getCanvasCenterWorld(),
        showUnderlay: () => displayState.setUnderlayVisible(true),
        reportNotice: (kind) => reportUnderlayNotice(kind)
    });

    // 履歴（取り消し・やり直し）配線
    // スナップショットの取得・適用の実体はSnapshotAdapter（edit/。core/からio/をimportしないため、DocumentSerializerを使う処理はedit/に置く）が持ち、
    // ここではその生成とHistoryManagerへの注入を行う（取り消し・やり直しの操作関数performUndo/performRedoはwiring/VectorShortcutActions）。
    // 取り消し・やり直しのメニューの項目とキーの配線はconnectVectorEditor、?devの復元の履歴への記録はonImportで行う。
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

    // Controller (入力管理)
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
        // 場面と今の形から、キャンバスへ当てるcursorの値（絵があれば絵の値の後ろに今の形をつないだもの）を求める（実体はmain.jsが生成するCursorSpriteWiringのresolveCursor。InputTrackerはスプライトを知らない）
        resolveCursorValue: (scene, baseCursor) => resolveCursorValue(scene, baseCursor),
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

    // フロートウィンドウ統治（ドラッグ・最前面化・イベント遮断の一元管理。対象は?devの確認用ウィンドウだけ）
    new WindowManager();

    // 結合（選択中の線の結合）。規則はshapes/PathJoinRules、手順はedit/PathJoinerが担い、ここは配線のみ。
    // 端点の重なりの許容距離（画面上のpx）は、結合を行う時点の表示倍率でワールド座標の長さへ換算する
    const pathJoiner = new PathJoiner({
        model,
        editRecorder: historyManager,
        screenLengthToWorld: (length) => viewTransform.screenLengthToWorld(length),
    });

    // 表示配線（実体は`wiring/DisplayWiring`。ステータスバーの表示・表示の切り替え・スナップ・左右のパネルの表示（Tab）・全体を画面に収めるの購読と`click`の登録を行う）
    // 同じ通知元（model・viewTransform・displayState）への登録順が通知の呼ばれる順に効くため、この位置（wireVectorViewの後・connectCanvasFilesの呼び出しより前）を動かさないこと
    const displayWiring = new DisplayWiring({ model, viewTransform, displayState, unitSnapSettings, cursorTracker, canvas, isReadoutSnapSuppressed: (ctrl) => inputTracker.isReadoutSnapSuppressed(ctrl) });
    // DisplayWiringがbodyのクラス（float-windows-hidden）を付け外しした後に領域の大きさを読むため、DisplayWiringの生成の直後に登録する
    // （onChangeは登録順に呼ばれる）。一覧のパネルの出し入れでキャンバスの領域の右端が変わるのに追従する
    displayState.onChange(resizeAndRenderViews);

    // クリップボード（コピー・切り取り・貼り付け・複製）配線
    // 処理本体はedit/ClipboardControllerが持ち、ここは生成と注入のみを行う。
    // 貼り付け・複製は編集操作の記録先（EditRecorder）としてhistoryManagerを注入する
    const shapeInserter = new ShapeInserter({ model, editRecorder: historyManager, insertsAtTarget: true });
    // 切り取りの削除は、既存の唯一の削除経路inputTracker.deleteSelection()を注入する（Delete/BackspaceはdeleteLastLinePointOrSelection()を通り、線を引いている途中でなければメニューの削除と同じ振り分けの削除。頂点の選択で点を消す振り分けがあっても、切り取りはdeleteSelection()のままなので何もしない）
    // getCanvasIdは「自分のコピー」の見分け用。受けたgetOpenCanvasIdが読むキャンバスの一覧は後で作られるが、呼ばれるのは操作のとき（起動完了後）だけ
    const clipboardController = new ClipboardController({
        model,
        inserter: shapeInserter,
        deleteSelection: () => inputTracker.deleteSelection(),
        canDeleteSelection: () => inputTracker.canDeleteSelection(),
        getCanvasId: () => getOpenCanvasId()
    });

    // スタイルの変更（選択中の図形または直前に使った値への適用・履歴への記録）の持ち主。入力の部品が使う
    const shapeStyleEditor = new ShapeStyleEditor({ model, editRecorder: historyManager, measureGeometryBounds: (shapes) => shapeExtentReader.getShapesGeometryBounds(shapes) });

    // まとめる・解除・空のフォルダ・削除の手順（1件の編集操作）はGroupEditor（edit/）が持つ。ここは生成・注入のみ。入力の部品が使う
    const groupEditor = new GroupEditor({ model, editRecorder: historyManager, getMode: () => inputTracker.getMode() });

    // 頂点の追加・削除
    // 規則はshapes/PathVertexRulesとcore/VertexEditRules、手順はedit/PathVertexEditorが担い（点を入れる記録はInputTrackerが挟む。ほかは記録つきの1件）、ここは生成のみを行う（判定・計算を書かない）。
    // InputTrackerへの受け渡しは上のInputTrackerの第7引数（insertVertexAt・locateVertexInsertion・hasRemovableVertices・removeSelectedVertices・retractAnchorAt・beginAnchorPull・previewAnchorPull・endAnchorPull・canConvertAnchorAt・toggleAnchorAt）。操作モードの照会はinputTracker.getMode()を渡すだけで、ここでは解釈しない。
    const pathVertexEditor = new PathVertexEditor({ model, editRecorder: historyManager, getMode: () => inputTracker.getMode() });

    // 2段目へ渡す内部の部品（ここより外へは出さない）
    const parts = {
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
    };

    return {
        historyManager,
        shapeInserter,
        pngRenderer: new SpriteRasterizer(),
        underlayStorage,
        freehandToleranceStorage,
        resetView: () => resetViewToCenter(),
        loadUnderlay: (file) => underlayController.loadImage(file),
        requestPointerRefresh: () => pointerRefreshScheduler.request(),
        connectCanvasLibrary: (canvasLibrary) => {
            // 開いているキャンバスの切り替えで下絵を読み直し、削除・起動時に一覧に無いキャンバスの下絵を消す（判定はUnderlayController）
            canvasLibrary.onChange(() => underlayController.handleCanvasLibraryChange(canvasLibrary.getState()));
        },
        connectCanvasFiles: (deps) => connectVectorEditor(parts, deps)
    };
}
