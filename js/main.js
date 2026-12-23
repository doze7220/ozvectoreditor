/**
 * 責務：アプリのエントリポイントとして、共通の部品の生成、各エディタの組み立ての呼び出し、エディタをまたぐつなぎ（依存の注入・イベントバインド）と、起動の順を担う。
 * 判定ロジック・作業データの中身の解釈は持たず、別モジュールに置く。
 */

import { VectorModel } from './common/core/VectorModel.js';
import { AltKeyGuard } from './common/core/AltKeyGuard.js';
import { DisplayState } from './common/core/DisplayState.js';
import { UnitSnapSettings } from './common/core/UnitSnapSettings.js';
import { EDITOR_MODE, canSwitchEditorMode } from './common/core/EditorModeRules.js';
import { EditorModeState } from './common/core/EditorModeState.js';
import { isImageFile } from './common/core/UnderlayTransferRules.js';
import { resolveSoundFileKind } from './common/core/SoundFileRules.js';
import { CanvasStorage } from './common/io/CanvasStorage.js';
import { DocumentFileIO } from './common/io/DocumentFileIO.js';
import { EditorModeStorage } from './common/io/EditorModeStorage.js';
import { captureDroppedItems, readDroppedFolder } from './common/io/DroppedItemReader.js';
import { CanvasLibrary } from './common/edit/CanvasLibrary.js';
import { CanvasFileOperations } from './common/edit/CanvasFileOperations.js';
import { CanvasZipExporter } from './common/edit/CanvasZipExporter.js';
import { CanvasDropImporter } from './common/edit/CanvasDropImporter.js';
import { SavedDataEraser } from './common/edit/SavedDataEraser.js';
import { ShapeExtentReader } from './common/edit/ShapeExtentReader.js';
import { CanvasNameConflictDialog } from './common/palette/CanvasNameConflictDialog.js';
import { DropReportDialog } from './common/palette/DropReportDialog.js';
import { FileDropBand } from './common/palette/FileDropBand.js';
import { FileDropWiring } from './common/wiring/FileDropWiring.js';
import { drawToolIcons } from './common/wiring/ToolIconWiring.js';
import { loadListIcons } from './common/wiring/ListIconWiring.js';
import { loadSpriteModule, watchDevicePixelRatio } from './common/wiring/SpriteModuleWiring.js';
import { CursorSpriteWiring } from './common/wiring/CursorSpriteWiring.js';
import { EditorModeWiring } from './common/wiring/EditorModeWiring.js';
import { createCharacterEditor } from './character/CharacterEditorSetup.js';
import { createSoundEditor } from './sound/SoundEditorSetup.js';
import { createVectorEditor } from './vector/VectorEditorSetup.js';

// DOMが読み込まれた後に初期化を行う。
// 共通の部品を生成し、ベクターエディタ（vector/VectorEditorSetup）・キャラクターエディタ（character/CharacterEditorSetup）・サウンド（sound/SoundEditorSetup）の組み立てを呼んで、
// エディタをまたぐつなぎを注入する。呼び出しの順は、同じ通知元・window・documentへの登録の順と、生成の前提になるので変えない。
// 判定ロジック・作業データの中身の解釈は持たず、生成と注入・購読の登録・既存の関数を呼ぶ順の連携だけを書く。
document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('editor-canvas');
    if (!canvas) {
        console.error('Canvas element not found.');
        return;
    }

    // Model (データ管理)
    const model = new VectorModel();

    // 定規の色は、index.htmlの配色の定義（:rootの--color-ruler-*）から起動時に1回だけ読んで渡す（配色の切り替えは無いので読み直さない）。
    const rootStyle = getComputedStyle(document.documentElement);
    // 読み取った1つの値を、ベクターエディタとキャラクターエディタの2つの定規（RulerRenderer）へ渡す
    const rulerColors = {
        tick: rootStyle.getPropertyValue('--color-ruler-tick').trim(),
        label: rootStyle.getPropertyValue('--color-ruler-label').trim(),
        cursorMark: rootStyle.getPropertyValue('--color-ruler-cursor-mark').trim()
    };

    // DisplayState (表示の状態：アウトライン表示・背景の白/黒・グリッドの表示・左右のパネルと?devの確認用ウィンドウの表示（名前はfloatWindowsだが、指すのは左のツールバー・右のパネルの列・?devの確認用ウィンドウ）。表示専用で保存しない)
    const displayState = new DisplayState();

    // 今のモード（ベクターエディタ／キャラクターエディタ／サウンド）。今のモードの持ち主はEditorModeState（core/）、覚える先はEditorModeStorage（io/）。
    // 最後に使っていたモードで始める：保存先の値を読み（loadの中でresolveStoredEditorMode）、その値を初めの値にしてEditorModeStateを作る。
    // 初めの値では通知が来ないので、起動しただけでは書かない（モードが変わったときだけeditorModeStorage.saveを呼ぶ）。
    // inputTrackerの第7引数・UnderlayWiringの`isEditorActive`の照会・FileDropWiringの`getEditorMode`の照会が参照するため、InputTrackerを作るcreateVectorEditorより前に生成する（UnitSnapSettingsと同じ理由）。
    // 画面へ出す（bodyの属性data-editor-mode・ボタンの文字・document.title）のは、生成の最後のEditorModeWiring。
    const editorModeStorage = new EditorModeStorage();
    const editorModeState = new EditorModeState(editorModeStorage.load());
    editorModeState.onChange(() => editorModeStorage.save(editorModeState.getMode()));

    // UnitSnapSettings (スナップの設定：ON/OFF・単位（1px／グリッド10px）。端点への吸い付きとは別。保存せず、履歴・取り消し/やり直しの対象外)
    // ページを開いたときはON・1px。キャンバスの切り替え・取り消し/やり直し・?devの復元では触れない。
    // InputTrackerの第7引数が照会で参照するため、InputTrackerを作るcreateVectorEditorより前に生成する（createVectorEditorの引数に渡すので、後に宣言するとデッドゾーンになる）
    const unitSnapSettings = new UnitSnapSettings();

    // 外枠の照会（edit/ShapeExtentReader。状態を持たない照会）。ShapeExtentReaderの生成はDisplayWiringの内部とここの2か所で、
    // ベクターエディタ（再描画の外枠のハンドル・InputTrackerのgetSelectionFrameBounds・オプションバーのまとまり・図形の一覧）、
    // キャラクターエディタ、CanvasFileOperationsは、この同じインスタンスを使う
    const shapeExtentReader = new ShapeExtentReader({ model });

    // カーソルの絵（wiring/CursorSpriteWiring。asset/sprite/のスプライトJSを読み、場面ごとのcursorの値にする）。
    // 生成順の制約：InputTrackerのコンストラクタが#updateCursor()でresolveCursorValue（実体はresolveCursor）を呼ぶため、createVectorEditor（中でInputTrackerを作る）より前に生成する
    // （読み込みの前は絵が無いので今の形を返す）。読み込みload()は、drawToolIconsと同じ読み込み・購読の関数を使うため、その次の行で呼ぶ。
    const cursorSpriteWiring = new CursorSpriteWiring({
        loadSpriteModule,
        watchDevicePixelRatio,
        // キャラクターエディタのキャンバスのカーソルも当て直す（vectorEditorBase・characterEditorは後でconst宣言されるが、
        // 絵の読み込みの完了は非同期で、起動の処理が終わった後に呼ばれる）
        requestCursorRefresh: () => {
            vectorEditorBase.requestPointerRefresh();
            characterEditor.refreshCursor();
        },
    });

    // ベクターエディタとキャラクターエディタの2つのキーが使う表示の切り替え（背景・グリッドはステータスバーの◐▦ボタンと同一経路。表示の状態を切り替えるだけで常にtrue。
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

    // ベクターエディタの1段目（入力・描画・表示。実体は`vector/VectorEditorSetup`）。
    // 渡す関数が読むcanvasLibrary・canvasFileOperationsは後でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ
    const vectorEditorBase = createVectorEditor({
        canvas,
        rootStyle,
        rulerColors,
        model,
        displayState,
        unitSnapSettings,
        editorModeState,
        shapeExtentReader,
        resolveCursorValue: (scene, baseCursor) => cursorSpriteWiring.resolveCursor(scene, baseCursor),
        getOpenCanvasId: () => canvasLibrary.getState().openCanvasId,
        reportUnderlayNotice: (kind) => canvasFileOperations.reportUnderlayNotice(kind)
    });

    // ボタン・カーソル・一覧の絵の読み込み
    // ボタンのアイコン（index.htmlのdata-sprite-iconを持つボタン全部。左のツールバーのほか、オプションバー・小パネル・ステータスバー）をasset/sprite/のスプライトJSで描く（wiring/ToolIconWiring。読み込みと解像度の購読はwiring/SpriteModuleWiringの関数を渡す。読めたものから非同期で替わる）
    drawToolIcons({ loadSpriteModule, watchDevicePixelRatio });
    // カーソルの絵の読み込みを始める（起動時に1回。読めたものから判定し直しを要求して絵に替わる。置いていないファイルは今の形のまま）
    cursorSpriteWiring.load();
    // 右の2つの一覧（キャンバス・図形）のアイコンの絵（asset/sprite/list-*.js）の読み込みを始める（起動時に1回。wiring/ListIconWiring。読めて描けたものだけ文書の根へ絵の値と印を書き、index.htmlのCSSが絵に替える。置いていないものは今のまま）
    loadListIcons({ loadSpriteModule, watchDevicePixelRatio });

    // キャンバス管理（キャンバス一覧・自動保存・ファイル操作・キャンバスパレット）配線
    // 処理本体（起動時の復元・開く・新規作成・名前の変更・削除・切り替え処理・自動保存）はCanvasLibrary（edit/）が、
    // ファイル操作（出力（JS）・出力（PNG）・開く（ファイル）・インポート）の組み立てはCanvasFileOperations（edit/）が持ち、
    // ここは生成・注入コールバックのみを行う。
    // createVectorEditorの後であること（切り替え処理の前提のビュー変換・履歴がそこで作られる）。vectorEditorは後のvectorEditorBase.connectCanvasFilesの戻り値で、ここで渡す関数が呼ばれるのは起動後だけ。

    // 切り替え処理の手順1（進行中の入力操作の中断と選択モードへの切り替え）はvectorEditor.switchToSelectMode（applyModeの経路）、
    // ビュー変換の初期表示化はvectorEditorBase.resetView（原点をキャンバス中央へ）を注入する（再描画・UI同期は既存のonChange経路に任せる）
    // confirmOpenUnsavedが使うvectorEditorは後でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ
    // （起動時の#createAndEnterでは呼ばれない）
    const canvasStorage = new CanvasStorage();
    const canvasLibrary = new CanvasLibrary({
        storage: canvasStorage,
        model,
        historyManager: vectorEditorBase.historyManager,
        prepareSwitch: () => vectorEditor.switchToSelectMode(),
        resetView: () => vectorEditorBase.resetView(),
        confirmOpenUnsaved: () => vectorEditor.confirmOpenUnsaved()
    });

    // 折りたたみの変化（履歴に入らない）の自動保存の予約。保存の可否・保留はCanvasLibraryが判断する
    model.onCollapsedChange(() => canvasLibrary.requestSave());

    // 下絵をキャンバスの切り替え・削除に追従させる購読（canvasLibraryの購読は下絵 → ファイル操作の順にするので、CanvasFileOperationsの生成の前に呼ぶ）
    vectorEditorBase.connectCanvasLibrary(canvasLibrary);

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
        // サウンドでないモードで落とした音のファイルは、読まずに一覧の小窓で案内する（見分けはcore/SoundFileRules）
        isSoundFileName: (name) => resolveSoundFileKind(name) !== null,
        confirmFileCount: (info) => vectorEditor.confirmDropFiles(info),
        askNameConflict: (info) => canvasConflictDialog.askWithApplyToRest(info),
        promptCanvasName: (name) => vectorEditor.promptCanvasName(name),
        // キャラクターファイルをドロップで読む口と、名前の入力欄（characterEditorは後でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ）
        characterImporter: {
            importCharacter: (request) => characterEditor.importCharacter(request),
            openImported: (id) => characterEditor.openImported(id)
        },
        promptCharacterName: (name) => characterEditor.promptCharacterName(name),
        loadUnderlay: (file) => vectorEditorBase.loadUnderlay(file),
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
        inserter: vectorEditorBase.shapeInserter,
        model,
        extentReader: shapeExtentReader,
        pngRenderer: vectorEditorBase.pngRenderer,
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

    // ファイル・フォルダのドロップ（開く・インポート・下絵・音の読み込み）の配線
    // ドロップの読み込みの受け口はFileDropWiring（wiring/）。手順は、音の読み込みがサウンドのSoundImporter（sound/edit/）、ほかはCanvasDropImporter（edit/。上で生成）で、処理中はCanvasFileOperationsが持つ。ここは生成と注入のみを行う。
    // ファイル・フォルダのドロップは3つのモードで受け付ける。キャラクターエディタでは画像を下絵にせず（skipsImages）、キャラクターファイルとキャンバスのファイルを読み、サウンドでは音のファイルを読み込む（soundEditorは後でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ）。
    // 動作の値はcore/FileDropRulesがモードから決め、ここは行き先へ渡すだけ。
    new FileDropWiring({
        band: new FileDropBand(document.getElementById('file-drop-band')),
        getFileState: () => canvasFileOperations.getState(),
        captureDrop: (transfer) => captureDroppedItems(transfer),
        /**
         * 落とした物を、動作の値の行き先へ渡す（結果は待たない）。
         * @param {*} captured 取り出した物
         * @param {'open'|'import'|'character'|'sound'} dropMode 落としたときの動作
         * @returns {void}
         */
        onDrop: (captured, dropMode) => {
            if (dropMode === 'sound') {
                void soundEditor.importDrop(captured);
                return;
            }
            void canvasFileOperations.importDrop(captured, dropMode === 'import', { skipsImages: dropMode === 'character' });
        },
        getEditorMode: () => editorModeState.getMode()
    });

    // ベクターエディタの2段目（実体は`vector/VectorEditorSetup`）。キャンバスの一覧・下絵の貼り付け・ツール・オプションバー・図形の一覧・右の列・キー・メニューを作る。
    // ここより前に登録した購読とdocumentの登録より後、AltKeyGuardとキャラクターエディタの組み立てより前に呼ぶ。
    // 渡す関数が読むcharacterEditor・soundEditor・savedDataEraserは後でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ。
    // プロジェクトの削除は、キャラクターの削除の手順の中に音の削除の手順を入れ子にする（両方の記録は、プロジェクトを消せたときだけ消える）
    const vectorEditor = vectorEditorBase.connectCanvasFiles({
        canvasLibrary,
        canvasFileOperations,
        displayShortcutActions,
        /**
         * 中のキャラクターと音も一緒に消すプロジェクト・フォルダの削除。
         * @param {string} id 削除するプロジェクト・フォルダの識別子
         * @param {(nodeId: string) => Promise<boolean>} deleteNode 一覧のノードを消す関数
         * @returns {Promise<boolean>}
         */
        deleteNodeWithCharacters: (id, deleteNode) => {
            /**
             * 中の音も一緒に消すノードの削除（キャラクターの削除の手順が呼ぶ）。
             * @param {string} nodeId 削除するノードの識別子
             * @returns {Promise<boolean>}
             */
            const deleteWithSounds = (nodeId) => soundEditor.soundLibrary.deleteNodeWithSounds(nodeId, deleteNode);
            return characterEditor.characterLibrary.deleteNodeWithCharacters(id, deleteWithSounds);
        },
        countProjectCharacters: (projectId) => characterEditor.characterLibrary.countProjectCharacters(projectId),
        /**
         * プロジェクトの音の数を求める。
         * @param {string} projectId プロジェクトの識別子
         * @returns {number|null}
         */
        countProjectSounds: (projectId) => soundEditor.soundLibrary.countProjectSounds(projectId),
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

    // サウンドの組み立て（部品の持ち主と生成の順はsound/SoundEditorSetupの先頭のコメント）。
    // ここより前に登録した購読（canvasFileOperations・editorModeState）とdocumentのキーの登録の後に登録を足すので、createCharacterEditorより後に呼ぶ。
    // eraseSavedDataが読むsavedDataEraserは後でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ
    const soundEditor = createSoundEditor({
        canvasLibrary,
        canvasFileOperations,
        editorModeState,
        fileIO: documentFileIO,
        showReport: (report) => dropReportDialog.show(report),
        eraseSavedData: () => savedDataEraser.eraseAll()
    });

    // 保存データをすべて消去する手順（受理・確認・消す順・失敗の扱い・読み込み直し）の持ち主はSavedDataEraser（edit/）。ここは生成と注入のみを行う。
    // キャンバス・キャラクター・音の3つの側を渡すため、createCharacterEditorとcreateSoundEditorの後に作る（コンストラクタが依存を受け取る時点で宣言済みである必要がある）。
    // 読み込み直すときの「ページを離れますか」の確認（beforeunload）は、消去中のcanvasLibrary.hasUnsavedChanges()・characterLibrary.hasUnsavedChanges()が偽なので出ない（beforeunloadの配線は変えない）。
    // 書き出していない変更の印のあるキャンバス・キャラクターは、CanvasLibraryの照会（listUnexportedCanvases）とキャラクターエディタの組み立てが返す印の照会（CharacterExportMarksのlistUnexportedCharacters）をキャンバスの一覧のパネル（CanvasPalette）の確認へ渡すだけ（印の判定・文面の組み立てはここに書かない）。
    const savedDataEraser = new SavedDataEraser({
        getState: () => canvasFileOperations.getState(),
        canvasLibrary,
        characterLibrary: characterEditor.characterLibrary,
        soundLibrary: soundEditor.soundLibrary,
        canvasStorage,
        underlayStorage: vectorEditorBase.underlayStorage,
        characterStorage: characterEditor.characterStorage,
        soundStorage: soundEditor.soundStorage,
        pngSizeStorage: vectorEditor.pngSizeStorage,
        freehandToleranceStorage: vectorEditorBase.freehandToleranceStorage,
        editorModeStorage,
        soundVolumeStorage: soundEditor.soundVolumeStorage,
        confirmErase: () => vectorEditor.confirmEraseSavedData(canvasLibrary.listUnexportedCanvases(), characterEditor.exportMarks.listUnexportedCharacters()),
        reloadPage: () => window.location.reload(),
        reportFailure: () => canvasFileOperations.reportSavedDataEraseFailed()
    });

    // モードの切り替え（ボタン・bodyの属性data-editor-mode・document.title）。生成のときに今のモードで1回同期する（bodyの属性が今のモードの値になる）。
    // 大きさの実測とresetView()はここより前に済んでいてよい（属性の値がどれでも、実測する物の大きさが変わらないため。キャンバス・定規・右のパネルの列はvisibilityで隠し、上端の2行は高さが固定）。
    // 受理の判定はcanSwitchEditorMode（core/）で、ここは値を渡すだけ。ベクターエディタを離れるときは、線を引いている途中を残して終え、作成途中の図形を捨て、スポイトの待ち受けをやめる
    // （実体はvectorEditor.leave。setModeは呼ばず、ツール・選択を残す）。サウンドを離れるときは、鳴っている音と待っている要求を止める（実体はsoundEditor.leave）。
    // キャラクターエディタを離れるときに行う処理は今は無い
    const editorModeWiring = new EditorModeWiring({
        editorModeState,
        canSwitch: () => canSwitchEditorMode({
            states: [canvasFileOperations.getState(), characterEditor.characterLibrary.getState(), soundEditor.soundLibrary.getState()],
            draggings: [vectorEditor.isDragging(), characterEditor.isDragging(), soundEditor.isDragging()]
        }),
        leaveHandlers: {
            [EDITOR_MODE.VECTOR]: () => vectorEditor.leave(),
            [EDITOR_MODE.CHARACTER]: () => {},
            /**
             * サウンドを離れるときに、鳴っている音と待っている要求を止める。
             * @returns {void}
             */
            [EDITOR_MODE.SOUND]: () => soundEditor.leave()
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
            },
            [EDITOR_MODE.SOUND]: {
                /**
                 * 選んでいる音の名前を返す。
                 * @returns {string|null} 読み込み中・選んでいないときは`null`
                 */
                getName: () => {
                    const state = soundEditor.soundLibrary.getState();
                    return state.loading ? null : (state.selectedSound?.name ?? null);
                },
                /**
                 * 音の一覧の変化を購読する。
                 * @param {() => void} callback リスナー
                 * @returns {void}
                 */
                onChange: (callback) => soundEditor.soundLibrary.onChange(callback)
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
    // 音の一覧の読み込みも待たない
    soundEditor.start();
});
