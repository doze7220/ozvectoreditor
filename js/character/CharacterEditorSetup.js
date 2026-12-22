/**
 * 責務: キャラクターエディタの部品の生成・依存の注入・購読の登録と、既存のAPIを決められた順に呼ぶ連携（キャラクターエディタの組み立て）。
 */

/**
 * 持たないもの：判定のロジックと、作業データの中身の解釈（各部品と規則が持つ）。共通の部品の生成とエディタをまたぐつなぎ（main.jsが注入する）。
 * ベクターエディタの部品は参照しない。
 *
 * 守る順：
 * - メニュー（MenuBarWiring）はKeyboardShortcutsより前に生成する（開いている間のキーの扱いへ渡すため）。
 * - 本ファイルの呼び出しは、main.jsのEditorModeWiringの生成より前（モードの切り替えの受理へisDraggingを渡すため）。
 *   KeyboardShortcutsのdocumentへの登録は、ベクターエディタのKeyboardShortcuts・AltKeyGuardより後。
 */

import { OperationMode } from '../common/core/InputModes.js';
import { KeyboardShortcuts } from '../common/core/KeyboardShortcuts.js';
import { EDITOR_MODE } from '../common/core/EditorModeRules.js';
import { ShapeOrderOperation } from '../common/edit/ShapeOrderRules.js';
import { MenuBarWiring } from '../common/wiring/MenuBarWiring.js';
import { PART_FLIP_AXIS } from './core/CharacterPartTransformRules.js';
import { CHARACTER_MENU_DEFINITIONS, resolveCharacterMenuItemStates } from './core/CharacterMenuItemRules.js';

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
export function connectCharacterCommands({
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
    // キャラクターのKeyboardShortcuts・MenuBarWiringへ渡し、戻り値のisDraggingとしてモードの切り替えの受理（main.jsのisCharacterDragging）へ渡す（ベクターエディタの側はベクターエディタのshortcutActions.isDragging）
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
