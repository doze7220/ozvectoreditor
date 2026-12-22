/**
 * 責務: ベクターエディタの組み立てのうち、キャンバスの一覧・ツール・オプションバー・図形の一覧・右の列・キー・メニュー・?devの確認用ウィンドウの生成・依存の注入・購読の登録と、起動時の1回の同期。
 */

/**
 * 持たないもの：判定のロジックと、作業データの中身の解釈（各部品と規則が持つ）。共通の部品の生成とエディタをまたぐつなぎ（main.jsが注入する）。
 * キャラクターエディタの部品は参照しない。
 *
 * 守る順：
 * - connectVectorEditorは、main.jsで、CanvasFileOperationsの生成とFileDropWiringの後、AltKeyGuardと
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

/**
 * createCanvasListPanelが受けるもの。
 * @typedef {Object} CanvasListPanelDeps
 * @property {import('../common/edit/CanvasLibrary.js').CanvasLibrary} canvasLibrary - キャンバスの一覧の状態と操作
 * @property {import('../common/edit/CanvasFileOperations.js').CanvasFileOperations} canvasFileOperations - ファイル操作
 * @property {import('./edit/UnderlayController.js').UnderlayController} underlayController - 下絵の読み込み先
 * @property {() => boolean} isOtherDragging - ほかのドラッグ中か（真の間は行のドラッグを始めない）
 * @property {(id: string, deleteNode: (nodeId: string) => *) => *} deleteNodeWithCharacters - 中のキャラクターも一緒に消すプロジェクト・フォルダの削除。deleteNodeは一覧のノードを消す関数
 * @property {(projectId: string) => number} countProjectCharacters - プロジェクトのキャラクターの数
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
    describeCanvasUsage
}) {
    // 出力（PNG）の小窓の配線はPngExportWiring（wiring/）が、幅と高さの記憶はPngSizeStorage（io/）が、
    // PNGの描き出しはSpriteRasterizer（io/。main.jsがCanvasFileOperationsへ注入）が持つ。ここは生成・注入のみを行う。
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
        // プロジェクトの削除は、中のキャラクターも一緒に消す手順（受けた関数が読むキャラクターエディタは後で組み立てられるが、呼ばれるのは起動後の利用者の操作のみ）
        onDeleteNode: (id) => deleteNodeWithCharacters(id, (nodeId) => canvasLibrary.deleteNode(nodeId)),
        countProjectCharacters: (projectId) => countProjectCharacters(projectId),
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
 * @property {(factor: number) => *} zoomAtCanvasCenter - キャンバスの中心を基準にした拡大縮小
 */

/**
 * connectVectorEditorが受けるもの（main.jsが渡す）。
 * @typedef {Object} VectorEditorDeps
 * @property {import('../common/edit/CanvasLibrary.js').CanvasLibrary} canvasLibrary - キャンバスの一覧の状態と操作
 * @property {import('../common/edit/CanvasFileOperations.js').CanvasFileOperations} canvasFileOperations - ファイル操作
 * @property {{toggleBackground: () => boolean, toggleGrid: () => boolean, toggleFloatWindows: () => boolean}} displayShortcutActions - 両方のエディタで使う表示の切り替え
 * @property {(id: string, deleteNode: (nodeId: string) => *) => *} deleteNodeWithCharacters - 中のキャラクターも一緒に消すプロジェクト・フォルダの削除
 * @property {(projectId: string) => number} countProjectCharacters - プロジェクトのキャラクターの数
 * @property {(canvasId: string) => string} describeCanvasUsage - キャンバスの削除の確認の文に足す文
 * @property {() => *} eraseSavedData - 保存データをすべて消去する
 */

/**
 * connectVectorEditorが返すもの（使うのはmain.js）。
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
export function connectVectorEditor(parts, deps) {
    const {
        model, displayState, shapeExtentReader, editorModeState, inputTracker, historyManager, styleEyedropper,
        transformInputSettings, freehandToleranceSettings, freehandToleranceStorage, underlayController,
        clipboardController, pathJoiner, shapeStyleEditor, groupEditor, displayWiring,
        renderCurrentState, renderRulers, syncZoomDisplay, resetViewToCenter, zoomAtCanvasCenter
    } = parts;
    const {
        canvasLibrary, canvasFileOperations, displayShortcutActions,
        deleteNodeWithCharacters, countProjectCharacters, describeCanvasUsage, eraseSavedData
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
     * 起動の途中（上の9つのまとまりを作り終える前）でsyncToolPalette（applyMode・applyShapeTypeを含む）を呼ばないこと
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
