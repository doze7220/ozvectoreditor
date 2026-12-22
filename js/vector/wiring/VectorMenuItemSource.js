/**
 * 責務：ベクターエディタのメニューの定義と項目の状態の照会（`MenuBarWiring`の`itemSource`）の組み立てを担う。
 * 各部品の照会を集めて`core/MenuItemRules`の規則へ渡すだけで、押せる/押せないの判定は持たない（`VectorEditorSetup`だけが使う）。
 */
import { MENU_DEFINITIONS, resolveMenuItemStates } from '../../common/core/MenuItemRules.js';
import { ShapeOrderOperation } from '../../common/edit/ShapeOrderRules.js';

/**
 * `createVectorMenuItemSource`が受ける照会の部品。
 * @typedef {Object} VectorMenuItemSourceDeps
 * @property {import('../../common/core/VectorModel.js').VectorModel} model 作成途中の図形・見えている図形の照会（`getDraftShape()`・`getVisibleShapes()`）
 * @property {import('../../common/core/HistoryManager.js').HistoryManager} historyManager 取り消し・やり直しの照会（`canUndo()`・`canRedo()`）
 * @property {import('../core/InputTracker.js').InputTracker} inputTracker 削除の照会（`canDeleteSelectionOrVertices()`）・今の操作モードの照会（`getMode()`）
 * @property {import('../edit/ClipboardController.js').ClipboardController} clipboardController `canCut()`・`canCopy()`・`isEmpty()`の照会
 * @property {import('../edit/PathJoiner.js').PathJoiner} pathJoiner `canJoin()`の照会
 * @property {import('../edit/PathSplitEditor.js').PathSplitEditor} pathSplitEditor `getAvailability()`の照会
 * @property {import('../edit/PathConvertEditor.js').PathConvertEditor} pathConvertEditor `canConvert()`の照会
 * @property {import('../edit/GroupEditor.js').GroupEditor} groupEditor `canGroupSelection()`・`canUngroupSelection()`の照会
 * @property {import('../edit/ShapeOrderEditor.js').ShapeOrderEditor} shapeOrderEditor `canApply(operation)`の照会
 * @property {import('../edit/TransformInputEditor.js').TransformInputEditor} transformInputEditor `getTransformView()`の照会（反転の押せる/押せない）
 * @property {import('../../common/core/DisplayState.js').DisplayState} displayState `getState()`の照会（「表示」メニューの✓）
 * @property {import('../../common/edit/CanvasFileOperations.js').CanvasFileOperations} canvasFileOperations `getState()`の照会と`onChange`の購読
 * @property {() => boolean} canToggleCompound 複合パスの切り替えを受理するかの照会
 * @property {() => boolean} hasUnderlay 開いているキャンバスに下絵があるかの照会（「下絵を外す」の押せる/押せない）
 */

/**
 * ベクターエディタのメニューの定義と項目の状態の照会を作る。照会は`resolveItemStates`が呼ばれるたびに行う（控えない）。
 * @param {VectorMenuItemSourceDeps} deps 照会の部品
 * @returns {import('../../common/wiring/MenuBarWiring.js').MenuItemSource} `MenuBarWiring`の`itemSource`
 * @throws {Error} `canToggleCompound`・`hasUnderlay`が関数でないとき
 */
export function createVectorMenuItemSource(deps) {
    const { canToggleCompound, hasUnderlay } = deps ?? {};
    if (typeof canToggleCompound !== 'function' || typeof hasUnderlay !== 'function') {
        throw new Error('VectorMenuItemSource: canToggleCompound / hasUnderlay は関数である必要があります');
    }
    return {
        menus: MENU_DEFINITIONS,
        resolveItemStates: () => resolveMenuItemStates(collectFacts(deps)),
        onChange: (callback) => deps.canvasFileOperations.onChange(callback)
    };
}

/**
 * 項目の状態を求めるための照会の値を集める（集めるだけで判定はしない）。
 * @param {VectorMenuItemSourceDeps} deps 照会の部品
 * @returns {import('../../common/core/MenuItemRules.js').MenuItemFacts} 照会の値の組
 */
function collectFacts(deps) {
    const {
        model, historyManager, inputTracker, clipboardController, pathJoiner, pathSplitEditor,
        pathConvertEditor, groupEditor, shapeOrderEditor, transformInputEditor, displayState, canvasFileOperations, canToggleCompound, hasUnderlay
    } = deps;
    const fileState = canvasFileOperations.getState();
    const splitAvailability = pathSplitEditor.getAvailability();
    return {
        fileState: { loading: fileState.loading, busy: fileState.busy, canManage: fileState.canManage },
        visibleShapeCount: model.getVisibleShapes().length,
        canUndo: historyManager.canUndo(),
        hasDraftShape: model.getDraftShape() !== null,
        canRedo: historyManager.canRedo(),
        canCut: clipboardController.canCut(),
        canCopy: clipboardController.canCopy(),
        isClipboardEmpty: clipboardController.isEmpty(),
        mode: inputTracker.getMode(),
        canDelete: inputTracker.canDeleteSelectionOrVertices(),
        canTransform: !transformInputEditor.getTransformView().disabled,
        canJoin: pathJoiner.canJoin(),
        canSplit: splitAvailability.split,
        canDeleteSegments: splitAvailability.deleteSegments,
        canConvertToPath: pathConvertEditor.canConvert(),
        canGroup: groupEditor.canGroupSelection(),
        canUngroup: groupEditor.canUngroupSelection(),
        canToggleCompound: canToggleCompound(),
        canReorder: {
            bringToFront: shapeOrderEditor.canApply(ShapeOrderOperation.BRING_TO_FRONT),
            bringForward: shapeOrderEditor.canApply(ShapeOrderOperation.BRING_FORWARD),
            sendBackward: shapeOrderEditor.canApply(ShapeOrderOperation.SEND_BACKWARD),
            sendToBack: shapeOrderEditor.canApply(ShapeOrderOperation.SEND_TO_BACK)
        },
        hasUnderlay: hasUnderlay(),
        display: displayState.getState()
    };
}
