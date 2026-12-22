/**
 * 責務: ベクターエディタのキーの対応表（`KeyboardShortcuts`）へ渡す操作の実体を作る。
 * 操作ごとの受理条件（ドラッグ中は実行しない等）と呼ぶ順を持ち、キー→操作の対応表・キー入力の受理判定・計算の規則は持たない。
 */
/**
 * 持たないもの: キー→操作の対応表とキー入力の受理判定（`common/core/KeyboardShortcuts`）、部品の生成（受け取って使うだけ）、
 * ツールの切り替えの経路・ビューのリセットと拡大縮小・反転の実体（関数で受け取る）。
 * 守る順: 受け取る部品と値は呼んだ時点で取り出すので、呼び出し元はすべて生成した後に本関数を呼ぶ。
 * メニューバー（`runShortcutAction`）も同じ戻り値の関数を呼ぶので、キーと同じ経路になる。
 */
import { invertSelection } from '../../common/core/SelectionRules.js';
import { acceptsShapePaste } from '../../common/core/UnderlayToolRules.js';
import { ShapeOrderOperation } from '../../common/edit/ShapeOrderRules.js';
import { resolvePenFamilyTool } from '../core/ToolRules.js';
import { FLIP_AXIS } from '../edit/TransformInputRules.js';

/**
 * @typedef {Object} VectorShortcutActionsDeps
 * @property {import('../../common/core/VectorModel.js').VectorModel} model
 * @property {import('../core/InputTracker.js').InputTracker} inputTracker
 * @property {import('../../common/core/HistoryManager.js').HistoryManager} historyManager
 * @property {import('../edit/PathJoiner.js').PathJoiner} pathJoiner
 * @property {import('../edit/ClipboardController.js').ClipboardController} clipboardController
 * @property {import('../edit/ShapeOrderEditor.js').ShapeOrderEditor} shapeOrderEditor
 * @property {import('../edit/GroupEditor.js').GroupEditor} groupEditor
 * @property {import('../edit/NudgeEditor.js').NudgeEditor} nudgeEditor
 * @property {import('../edit/ShapeStyleEditor.js').ShapeStyleEditor} shapeStyleEditor
 * @property {import('../edit/StyleEyedropper.js').StyleEyedropper} styleEyedropper
 * @property {import('../../common/core/DisplayState.js').DisplayState} displayState
 * @property {{toggleBackground: () => boolean, toggleGrid: () => boolean, toggleFloatWindows: () => boolean}} displayShortcutActions 両方のエディタが使う表示の切り替え
 * @property {() => (string|null)} resolveCurrentTool 今のツールの照会
 * @property {() => void} ensureSelectMode 選択モード以外なら選択モードへ切り替える
 * @property {(mode: string) => void} selectModeTool モードを選ぶ
 * @property {(type: string) => void} selectShapeTool 図形のツールを選ぶ
 * @property {() => void} startEyedropper スポイトの待ち受けを始める
 * @property {() => void} startUnderlayTool 「下絵」ツールを選ぶ
 * @property {(toolId: string) => void} selectTool 左のツールバーのボタンと同じ経路でツールを選ぶ
 * @property {() => void} resetViewToCenter ビュー変換を初期表示へ戻す
 * @property {(direction: 1|-1) => void} zoomAtCanvasCenter キャンバスの中心基準で1刻み拡大・縮小する
 * @property {(axis: string) => boolean} performFlip 反転（反転した場合のみtrue）
 * @property {{isRowDragging: () => boolean, cancelRowDrag: () => boolean}} itemListWiring 図形の一覧の行のドラッグ
 * @property {{isActive: () => boolean, cancel: () => boolean}} canvasListRowDrag キャンバスの一覧の行のドラッグ
 * @property {{isDragging: () => boolean}} sidePanelWiring 右のパネルの列の境目のドラッグ
 */

/**
 * キーの対応表へ渡す操作の実体を作る。
 * @param {VectorShortcutActionsDeps} deps
 * @returns {import('../../common/core/KeyboardShortcuts.js').ShortcutActions}
 */
export function createVectorShortcutActions({
    model, inputTracker, historyManager, pathJoiner, clipboardController, shapeOrderEditor, groupEditor, nudgeEditor,
    shapeStyleEditor, styleEyedropper, displayState, displayShortcutActions,
    resolveCurrentTool, ensureSelectMode, selectModeTool, selectShapeTool, startEyedropper, startUnderlayTool, selectTool,
    resetViewToCenter, zoomAtCanvasCenter, performFlip,
    itemListWiring, canvasListRowDrag, sidePanelWiring
}) {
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

    // キー→操作の対応表とキー入力の受理判定はKeyboardShortcutsが担い、操作の実体はここで注入するコールバックが行う。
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
        toggleBackground: displayShortcutActions.toggleBackground,
        toggleGrid: displayShortcutActions.toggleGrid,
        toggleUnderlay: () => {
            displayState.toggleUnderlay();
            return true;
        },
        toggleFloatWindows: displayShortcutActions.toggleFloatWindows,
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

    return shortcutActions;
}
