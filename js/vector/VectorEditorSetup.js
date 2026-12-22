/**
 * 責務: ベクターエディタの組み立てのうち、キャンバスの一覧のパネル（出力（PNG）の小窓・行のドラッグ・名前の表示・読み込み中の覆いを含む）と?devの確認用ウィンドウの生成・依存の注入・購読の登録。
 */

/**
 * 持たないもの：判定のロジックと、作業データの中身の解釈（各部品と規則が持つ）。共通の部品の生成とエディタをまたぐつなぎ（main.jsが注入する）。
 * キャラクターエディタの部品は参照しない。
 *
 * 守る順：
 * - createCanvasListPanelは、main.jsで、CanvasFileOperationsの生成より後、図形の一覧（canvasLibraryを購読する）と
 *   右の列の並べ直し（canvasFileOperations.onChangeへ登録する）より前に呼ぶ（同じ通知元への登録の順を守るため。
 *   canvasLibraryは下絵 → CanvasFileOperations → 名前の表示 → 覆い → 図形の一覧、canvasFileOperationsはパレットの描き直し → 右の列の並べ直し）。
 */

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
export function createCanvasListPanel({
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
export function openDevPanel({ model, canvasLibrary, inputTracker, styleEyedropper, historyManager }) {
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
