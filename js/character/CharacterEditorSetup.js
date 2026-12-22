/**
 * 責務: キャラクターエディタの部品の生成・依存の注入・購読の登録と、既存のAPIを決められた順に呼ぶ連携（キャラクターエディタの組み立て）。
 */

/**
 * 持たないもの：判定のロジックと、作業データの中身の解釈（各部品と規則が持つ）。共通の部品の生成とエディタをまたぐつなぎ（main.jsが注入する）。
 * ベクターエディタの部品は参照しない。
 *
 * 部品の持ち主：キャラクターの一覧・保存の手順はCharacterLibrary（edit/）、記録の形はCharacterSerializer（io/）、保存先はCharacterStorage（io/）、
 * キャンバスの入力はCharacterInputTracker（core/）、描画・表示の同期・大きさを使う計算はCharacterViewWiring（wiring/）、パネルはCharacterPalette（palette/）、
 * メニューの定義はCharacterMenuItemRules（core/）。モードの切り替えの画面への出し方はEditorModeWiring（js/common/wiring/。main.jsが生成する）。ここは生成・注入・つなぎだけを行う（判定・計算を書かない）。
 * 書き出し：キャラクターファイルの形式はCharacterModuleExporter（io/）、書き出しの手順はCharacterExporter（edit/）、受理・処理中の合成・知らせ・印の当て方はCharacterFileOperations（edit/）、
 * 書き出していない変更の印の状態はCharacterExportMarks（edit/）。
 * 読み込み：キャラクターファイルを読み込む手順（名前のぶつかり・パーツのつなぎ先・作る／上書き・印の控え・開いて処理中の後にキャラクターエディタを出す）はCharacterImporter（edit/）、つなぎ先の決め方はCharacterCanvasRules（edit/）。
 * パーツの絵の控えはCanvasArtCache（core/。表示専用の状態）、パーツの変更と専用の履歴はCharacterPartEditor（edit/）、一覧とのつなぎの照会・開く手順はCharacterCanvasLink（edit/）、
 * パーツの値の既定はCharacterSerializer.createPart（io/）。パーツを描く規則・レンダラーはcore/、描く配線はCharacterViewWiring。
 *
 * 守る順：
 * - 生成の順：キャラクターの保存先 → CharacterLibrary → 書き出しの部品（印 → 手順 → ファイル操作。CharacterLibraryの後・パレットやメニューの前）→ 絵の控え・パーツの変更・つなぎ（表示の部品が描くときに使うので、その前）→ 表示の部品 → パネル・列 → メニュー → KeyboardShortcuts。
 * - 本ファイルの呼び出し（createCharacterEditor）は、main.jsで、ベクターエディタの組み立てより後（displayState.onChange・canvasLibrary.onChange・canvasFileOperations.onChangeの登録順と、
 *   documentへの登録順を守る。KeyboardShortcutsの登録は、ベクターエディタのKeyboardShortcuts・AltKeyGuardより後）、EditorModeWiringの生成より前（モードの切り替えの受理へisDraggingを渡すため）。
 * - メニュー（MenuBarWiring）はKeyboardShortcutsより前に生成する（開いている間のキーの扱いへ渡すため）。
 * - 起動の読み込み（返り値のstart）は、main.jsがcanvasLibrary.start()の直後に呼ぶ。読み込みの完了前でも、プロジェクトの識別子はCanvasLibraryの状態から受ける（最初の通知が来るまでloadingが真のまま）。
 */

import { CanvasManager } from '../common/core/CanvasManager.js';
import { RulerRenderer } from '../common/core/RulerRenderer.js';
import { CanvasCursorTracker } from '../common/core/CanvasCursorTracker.js';
import { OperationMode } from '../common/core/InputModes.js';
import { hasCtrlModifier, HIT_TOLERANCE_SCREEN_PX, PASTE_OFFSET_STEP } from '../common/core/CanvasInputRules.js';
import { KeyboardShortcuts } from '../common/core/KeyboardShortcuts.js';
import { ViewTransform } from '../common/core/ViewTransform.js';
import { HistoryManager } from '../common/core/HistoryManager.js';
import { EDITOR_MODE } from '../common/core/EditorModeRules.js';
import { isCanvasManageLocked } from '../common/core/MenuItemRules.js';
import { resolveNameEditKey } from '../common/core/ItemListRules.js';
import { isDoublePress } from '../common/core/DoublePressRules.js';
import { normalizeItemName } from '../common/core/ItemAttributeRules.js';
import { toCanvasNameKey } from '../common/io/DocumentFileIO.js';
import { ShapeOrderOperation } from '../common/edit/ShapeOrderRules.js';
import { SidePanelWiring } from '../common/wiring/SidePanelWiring.js';
import { MenuBarWiring } from '../common/wiring/MenuBarWiring.js';
import { ItemListRowDrag } from '../common/wiring/ItemListRowDrag.js';
import { CharacterInputTracker } from './core/CharacterInputTracker.js';
import { CanvasArtCache } from './core/CanvasArtCache.js';
import { releaseCharacterAnchors, findCharacterAnchorParentPart, toCharacterAnchorWorldPose } from './core/CharacterAnchorRules.js';
import { resolveNextCharacterAnchorName, resolveCharacterAnchorRename, resolveCharacterAnchorDuplicateName } from './core/CharacterAnchorNameRules.js';
import { resolveCharacterAnchorOffset } from './core/CharacterAnchorTransformRules.js';
import { CharacterAnchorTool } from './core/CharacterAnchorTool.js';
import { CharacterAnchorSelectTool } from './core/CharacterAnchorSelectTool.js';
import { CharacterPartSelection } from './core/CharacterPartSelection.js';
import { CharacterPartFieldSettings } from './core/CharacterPartFieldSettings.js';
import { PART_FLIP_AXIS } from './core/CharacterPartTransformRules.js';
import { CHARACTER_MENU_DEFINITIONS, resolveCharacterMenuItemStates } from './core/CharacterMenuItemRules.js';
import { CharacterViewWiring } from './wiring/CharacterViewWiring.js';
import { CharacterPartListWiring } from './wiring/CharacterPartListWiring.js';
import { CharacterPartFieldWiring } from './wiring/CharacterPartFieldWiring.js';
import { CharacterAnchorFieldWiring } from './wiring/CharacterAnchorFieldWiring.js';
import { CharacterPartDrag } from './wiring/CharacterPartDrag.js';
import { CharacterPartEditor } from './edit/CharacterPartEditor.js';
import { CharacterAnchorEditor } from './edit/CharacterAnchorEditor.js';
import { CharacterCanvasLink } from './edit/CharacterCanvasLink.js';
import { CharacterImporter } from './edit/CharacterImporter.js';
import { CharacterLibrary } from './edit/CharacterLibrary.js';
import { CharacterExporter } from './edit/CharacterExporter.js';
import { CharacterFileOperations } from './edit/CharacterFileOperations.js';
import { CharacterExportMarks } from './edit/CharacterExportMarks.js';
import { CharacterStorage } from './io/CharacterStorage.js';
import { CharacterModuleExporter } from './io/CharacterModuleExporter.js';
import * as CharacterSerializer from './io/CharacterSerializer.js';
import { CharacterPalette } from './palette/CharacterPalette.js';
import { CharacterCanvasPalette } from './palette/CharacterCanvasPalette.js';

/**
 * createCharacterEditorが受ける部品と関数。
 * @typedef {Object} CharacterEditorDeps
 * @property {CSSStyleDeclaration} rootStyle 配色の定義（:root）。印・枠・アンカーの色を1回だけ読む
 * @property {{tick: string, label: string, cursorMark: string}} rulerColors 定規の色
 * @property {import('../common/core/VectorModel.js').VectorModel} model 開いているキャンバスの図形
 * @property {import('../common/edit/CanvasLibrary.js').CanvasLibrary} canvasLibrary キャンバスの一覧
 * @property {import('../common/edit/CanvasFileOperations.js').CanvasFileOperations} canvasFileOperations ファイル操作の状態・スプライトのJSの組み立て
 * @property {import('../common/edit/ShapeExtentReader.js').ShapeExtentReader} shapeExtentReader 図形の外枠の照会
 * @property {import('../common/core/DisplayState.js').DisplayState} displayState 表示の状態
 * @property {import('../common/core/UnitSnapSettings.js').UnitSnapSettings} unitSnapSettings スナップの設定
 * @property {import('../common/core/EditorModeState.js').EditorModeState} editorModeState 今のモード
 * @property {import('../common/io/DocumentFileIO.js').DocumentFileIO} fileIO ファイルの読み書き
 * @property {(info: *) => Promise<*>} askNameConflict 名前のぶつかりの小窓
 * @property {(scene: *, baseCursor: string) => string} resolveCursorValue カーソルの値の解決（CharacterInputTrackerのコンストラクタの中で呼ばれる）
 * @property {{toggleBackground: () => boolean, toggleGrid: () => boolean, toggleFloatWindows: () => boolean}} displayShortcutActions 両方のエディタが使う表示の切り替えのキーの実体
 * @property {() => boolean} switchToVector ベクターエディタへ切り替える（起動後の操作でだけ呼ぶ）
 * @property {() => boolean} switchToCharacter キャラクターエディタへ切り替える（起動後の操作でだけ呼ぶ）
 * @property {() => *} eraseSavedData 保存データをすべて消去する（起動後のメニューの操作でだけ呼ぶ）
 */

/**
 * createCharacterEditorが返す口（main.jsが、共通の部品とエディタをまたぐつなぎに使う）。
 * @typedef {Object} CharacterEditor
 * @property {import('./edit/CharacterLibrary.js').CharacterLibrary} characterLibrary キャラクターの一覧
 * @property {import('./io/CharacterStorage.js').CharacterStorage} characterStorage キャラクターの保存先
 * @property {{planProject: (request: *) => *, buildProjectFiles: (plan: *) => *}} projectFiles プロジェクトのzipのキャラクターファイルの組み立て
 * @property {{markExported: (records: *) => *, listUnexportedCharacters: () => *}} exportMarks 書き出していない変更の印を外す口と、印のあるキャラクターの照会
 * @property {(request: *) => *} importCharacter キャラクターファイルを読み込む
 * @property {(id: string) => *} openImported 読み込んだキャラクターを開く
 * @property {(request: *) => *} openCharacterFile キャラクターファイルを開く
 * @property {() => *} showOpenedCharacter 開いたキャラクターをキャラクターエディタで出す
 * @property {(text: string) => import('../common/io/FileContentReader.js').FileKindReadResult} readCharacterFileText キャラクターファイルの文字列の読み取り
 * @property {(name: string) => *} promptCharacterName 名前の入力欄
 * @property {(canvasId: string) => string} describeCanvasUsage キャンバスを使っているキャラクターの文
 * @property {() => boolean} isDragging キャラクターエディタがドラッグ中か
 * @property {() => void} refreshCursor キャンバスのカーソルを当て直す
 * @property {() => void} start キャラクターの一覧と印の控えの読み込みを始める
 */

/**
 * キャラクターエディタの部品を生成し、依存を注入して購読を登録する。呼ぶ順の決まりは本ファイルの先頭のコメント。
 * 前の段の関数が後の段の部品を使う所（読み込みの手順・名前の入力欄）は、起動後の操作でだけ呼ばれる関数にくるんで渡す。
 * @param {CharacterEditorDeps} deps 注入する部品と関数
 * @returns {CharacterEditor} main.jsが使う口
 */
export function createCharacterEditor(deps) {
    const store = createCharacterStore({
        ...deps,
        // contents・panelsは後でconst宣言されるが、呼ばれるのは起動後の利用者の操作のみ
        importer: {
            importCharacter: (request) => contents.characterImporter.importCharacter(request),
            openImported: (id) => contents.characterImporter.openImported(id)
        },
        promptCharacterName: (name) => panels.characterPalette.promptCharacterName(name)
    });
    const contents = createCharacterContents({ ...deps, ...store });
    const view = createCharacterCanvas({ ...deps, ...store, ...contents });
    const panels = createCharacterPanels({ ...deps, ...store, ...contents, ...view });
    const commands = connectCharacterCommands({ ...deps, ...store, ...contents, ...view, ...panels });

    const { characterStorage, characterLibrary, characterExportMarks, characterExporter, characterFileOperations } = store;
    const { characterImporter, characterCanvasLink } = contents;
    return {
        characterLibrary,
        characterStorage,
        projectFiles: {
            planProject: (request) => characterExporter.planProject(request),
            buildProjectFiles: (plan) => characterExporter.buildProjectFiles(plan)
        },
        exportMarks: {
            markExported: (records) => characterExportMarks.markExported(records),
            listUnexportedCharacters: () => characterExportMarks.listUnexportedCharacters()
        },
        importCharacter: (request) => characterImporter.importCharacter(request),
        openImported: (id) => characterImporter.openImported(id),
        openCharacterFile: (request) => characterFileOperations.openCharacterFile(request),
        showOpenedCharacter: () => characterImporter.showOpenedCharacter(),
        readCharacterFileText: (text) => CharacterModuleExporter.readModuleText(text),
        promptCharacterName: (name) => panels.characterPalette.promptCharacterName(name),
        describeCanvasUsage: (canvasId) => characterCanvasLink.describeCanvasUsage(canvasId),
        isDragging: commands.isDragging,
        refreshCursor: () => view.characterInputTracker.refreshCursor(),
        start: () => {
            // キャラクターの一覧の読み込みは待たない（start()はrejectしない）。CanvasLibraryの読み込みとどちらが先に終わってもよい
            characterLibrary.start();
            // 書き出していない変更の印の控えの読み込みも待たない（start()はrejectしない）。一覧の読み込みとどちらが先に終わってもよい（読み込み前は全部に印）
            characterExportMarks.start();
        }
    };
}

/**
 * キャラクターの保存先・一覧と、書き出しの部品（印・手順・ファイル操作）を生成する。
 * @param {CharacterEditorDeps & {importer: {importCharacter: (request: *) => *, openImported: (id: string) => *}, promptCharacterName: (name: string) => *}} deps 注入する部品と関数
 * @returns {{characterStorage: CharacterStorage, characterLibrary: CharacterLibrary, characterExportMarks: CharacterExportMarks, characterExporter: CharacterExporter, characterFileOperations: CharacterFileOperations}} 生成した部品
 */
function createCharacterStore({ model, canvasLibrary, canvasFileOperations, fileIO, askNameConflict, importer, promptCharacterName }) {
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
        fileIO,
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
        // キャラクターファイルを開く手順・名前のぶつかりの小窓・名前の入力欄
        importer,
        askNameConflict,
        promptCharacterName
    });

    return { characterStorage, characterLibrary, characterExportMarks, characterExporter, characterFileOperations };
}

/**
 * パーツの絵の控え・キャラクター専用の履歴・パーツとアンカーの変更の手順・一覧とのつなぎ・読み込みの手順を生成する。
 * @param {CharacterEditorDeps & ReturnType<typeof createCharacterStore>} deps 注入する部品と関数
 * @returns {{canvasArtCache: CanvasArtCache, characterHistoryManager: HistoryManager, characterPartSelection: CharacterPartSelection, characterPartEditor: CharacterPartEditor, characterAnchorEditor: CharacterAnchorEditor, characterCanvasLink: CharacterCanvasLink, characterImporter: CharacterImporter}} 生成した部品
 */
function createCharacterContents({ model, canvasLibrary, shapeExtentReader, editorModeState, fileIO, switchToVector, switchToCharacter, characterLibrary, characterExportMarks }) {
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

    // 一覧とのつなぎ（パネル・ダブルクリック・削除の確認の文へ注入する）。switchToVectorは注入される関数（モードの切り替えの受理。呼ばれるのは起動完了後のみ）
    // partEditor・marks・toNameKey・isShownは、絵が無いパーツを後からつなぐ手順（linkMissingParts）の依存
    const characterCanvasLink = new CharacterCanvasLink({
        canvasLibrary,
        characterLibrary,
        switchToVector,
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
    // switchToCharacterは注入される関数（モードの切り替えの受理。呼ばれるのはCanvasFileOperationsが処理中を終えた後の、起動完了後のみ）
    const characterImporter = new CharacterImporter({
        characterLibrary,
        canvasLink: characterCanvasLink,
        partEditor: characterPartEditor,
        characterAnchorEditor,
        marks: characterExportMarks,
        fileIO,
        toNameKey: toCanvasNameKey,
        readFilePart: CharacterSerializer.readFilePart,
        readFileCharacterAnchor: CharacterSerializer.readFileCharacterAnchor,
        createEmptyDocument: CharacterSerializer.createEmptyDocument,
        switchToCharacter
    });

    return { canvasArtCache, characterHistoryManager, characterPartSelection, characterPartEditor, characterAnchorEditor, characterCanvasLink, characterImporter };
}

/**
 * キャラクターエディタのキャンバス・定規・表示の変換・カーソル位置・入力と、描画・表示の配線を生成する。
 * @param {CharacterEditorDeps & ReturnType<typeof createCharacterStore> & ReturnType<typeof createCharacterContents>} deps 注入する部品と関数
 * @returns {{characterCanvas: HTMLCanvasElement, characterViewTransform: ViewTransform, characterInputTracker: CharacterInputTracker, characterViewWiring: CharacterViewWiring}} 生成した部品
 */
function createCharacterCanvas({ rootStyle, rulerColors, displayState, unitSnapSettings, editorModeState, shapeExtentReader, resolveCursorValue, characterLibrary, canvasArtCache, characterPartSelection, characterPartEditor, characterAnchorEditor, characterCanvasLink }) {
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
    // 定規の色は注入された値（rulerColors。ベクターエディタの定規と同じ値）を渡す。カーソルの絵は注入されるresolveCursorValueを渡す（絵の読み込みの完了で、返り値のrefreshCursorがcharacterInputTracker.refreshCursor()を呼ぶ）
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
        resolveCursorValue,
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

    return { characterCanvas, characterViewTransform, characterInputTracker, characterViewWiring };
}

/**
 * 右のパネルの列と3枚のパネル、行を引く進行、オプションバーのパーツの欄・アンカーの欄を生成する。
 * @param {CharacterEditorDeps & ReturnType<typeof createCharacterStore> & ReturnType<typeof createCharacterContents> & ReturnType<typeof createCharacterCanvas>} deps 注入する部品と関数
 * @returns {{characterSidePanelWiring: SidePanelWiring, characterPalette: CharacterPalette, characterPartDrag: CharacterPartDrag, characterPartListWiring: CharacterPartListWiring}} 生成した部品
 */
function createCharacterPanels({ canvasLibrary, displayState, unitSnapSettings, characterLibrary, characterFileOperations, canvasArtCache, characterPartSelection, characterPartEditor, characterAnchorEditor, characterCanvasLink, characterCanvas, characterViewTransform, characterInputTracker, characterViewWiring }) {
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

    return { characterSidePanelWiring, characterPalette, characterPartDrag, characterPartListWiring };
}

/**
 * connectCharacterCommandsが受ける部品と関数。
 * @typedef {Object} CharacterCommandDeps
 * @property {import('./core/CharacterInputTracker.js').CharacterInputTracker} characterInputTracker キャンバスの入力
 * @property {import('./wiring/CharacterViewWiring.js').CharacterViewWiring} characterViewWiring ツール・拡大縮小・表示のリセット
 * @property {import('../common/wiring/SidePanelWiring.js').SidePanelWiring} characterSidePanelWiring キャラクターの右の列
 * @property {import('./wiring/CharacterPartDrag.js').CharacterPartDrag} characterPartDrag 引いて置く進行
 * @property {import('./wiring/CharacterPartListWiring.js').CharacterPartListWiring} characterPartListWiring パーツの一覧
 * @property {import('./edit/CharacterAnchorEditor.js').CharacterAnchorEditor} characterAnchorEditor アンカーの手順
 * @property {import('./edit/CharacterPartEditor.js').CharacterPartEditor} characterPartEditor パーツの変更の手順
 * @property {import('./core/CharacterPartSelection.js').CharacterPartSelection} characterPartSelection パーツの選択
 * @property {import('../common/core/HistoryManager.js').HistoryManager} characterHistoryManager キャラクターの履歴
 * @property {import('./edit/CharacterLibrary.js').CharacterLibrary} characterLibrary キャラクターの一覧
 * @property {import('./palette/CharacterPalette.js').CharacterPalette} characterPalette 一覧のパネル（ファイルを開く）
 * @property {import('./edit/CharacterFileOperations.js').CharacterFileOperations} characterFileOperations キャラクターのファイル操作
 * @property {import('../common/edit/CanvasFileOperations.js').CanvasFileOperations} canvasFileOperations メニューの項目の状態
 * @property {import('../common/core/DisplayState.js').DisplayState} displayState 表示の状態
 * @property {import('../common/core/EditorModeState.js').EditorModeState} editorModeState 今のモード
 * @property {{toggleBackground: () => boolean, toggleGrid: () => boolean, toggleFloatWindows: () => boolean}} displayShortcutActions 両方のエディタが使う表示の切り替えのキーの実体
 * @property {() => *} eraseSavedData 保存データをすべて消去する（起動後のメニューの操作でだけ呼ぶ）
 */

/**
 * キャラクターエディタのキー（KeyboardShortcuts）とメニュー（MenuBarWiring）をつなぐ。
 * @param {CharacterCommandDeps} deps 注入する部品と関数
 * @returns {{isDragging: () => boolean}} isDragging：キャラクターエディタがドラッグ中か（モードの切り替えの受理用）
 */
function connectCharacterCommands({
    characterInputTracker,
    characterViewWiring,
    characterSidePanelWiring,
    characterPartDrag,
    characterPartListWiring,
    characterAnchorEditor,
    characterPartEditor,
    characterPartSelection,
    characterHistoryManager,
    characterLibrary,
    characterPalette,
    characterFileOperations,
    canvasFileOperations,
    displayState,
    editorModeState,
    displayShortcutActions,
    eraseSavedData
}) {
    // キャラクターエディタのキーの実体。背景・グリッド・パネルを隠すはベクターエディタと同じ関数（注入されるdisplayShortcutActions）、ツール・拡大縮小・表示のリセットはCharacterViewWiring。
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
    // キャラクターのKeyboardShortcuts・MenuBarWiringへ渡し、戻り値のisDragging（createCharacterEditorの返り値にもなる）としてモードの切り替えの受理（main.jsのisCharacterDragging）へ渡す（ベクターエディタの側はベクターエディタのshortcutActions.isDragging）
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
        toggleBackground: displayShortcutActions.toggleBackground,
        toggleGrid: displayShortcutActions.toggleGrid,
        // アンカーから親への点線の表示の切り替え（L。キャラクターエディタだけ。表示の状態を切り替えるだけで常にtrue。メニューの「親のリンク」と同じキー）
        toggleCharacterAnchorLinks: () => {
            displayState.toggleCharacterAnchorLinks();
            return true;
        },
        toggleFloatWindows: displayShortcutActions.toggleFloatWindows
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
            eraseSavedData: () => eraseSavedData(),
            deleteSelectionOrVertices: () => characterAnchorEditor.deleteSelectedCharacterAnchor() || characterPartEditor.deleteSelected()
        }
    });
    new KeyboardShortcuts(characterShortcutActions, {
        isMenuOpen: () => characterMenuBarWiring.isOpen(),
        closeMenu: () => characterMenuBarWiring.close()
    }, { mode: EDITOR_MODE.CHARACTER, isActive: () => editorModeState.isCharacter() });

    return { isDragging: characterShortcutActions.isDragging };
}
