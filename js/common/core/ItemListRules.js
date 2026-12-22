/**
 * 責務：図形の一覧の行の操作（押す・カーソルを置く・名前の編集・行のドラッグ・三角・目と鍵のアイコン）の判定の規則。
 * 状態を持たず、DOMにも`VectorModel`にも触れない。importは`InputModes`だけ（行の並びは`ItemRowRules`）。
 * `core/`に置くのは、判定を`wiring/`（判定を持たない）にも`palette/`（何もimportしない）にも置けず、`node --test`で確かめるため。
 */
import { OperationMode } from './InputModes.js';

/**
 * 行を押したときの動作の値。
 * `NONE`はこの規則の結果として何もしない（ツール・選択・引いている途中の線に触れない）。
 * `SWITCH_AND_SELECT`は呼び出し側が選択ツールへ切り替えてから、修飾キーによらずふつうのクリックとして選ぶ。
 * @readonly
 * @enum {string}
 */
export const ROW_PRESS_ACTION = Object.freeze({
    NONE: 'none',
    SELECT: 'select',
    SWITCH_AND_SELECT: 'switchAndSelect'
});

/**
 * 行を押したときに何をするかを決める。
 * 上から、ロック中またはドラッグ中なら`NONE`／スポイトの待ち受け中なら`SWITCH_AND_SELECT`／選択・頂点の選択なら`SELECT`／キャンバス移動なら`SWITCH_AND_SELECT`／それ以外（図形作成・未知の値）は`NONE`。
 * 頂点の選択でも行を押すとモードを切り替えずに図形が選ばれ、頂点が出る。
 * `SWITCH_AND_SELECT`の切り替えは左のツールバーの選択のボタンと同じ経路で、スポイトの待ち受けは終わり、選択集合は空になってから選ぶ（色は取り込まれない）。
 * ドラッグ中を受け付けないのは、`isDragging`が左ドラッグとキャンバス移動のパンを区別しないため（パン中も受け付けない）。
 * @param {Object} params - 判定の材料
 * @param {string} params.mode - 操作モード（OperationMode の値）
 * @param {boolean} params.isPicking - スポイトの待ち受け中か
 * @param {boolean} params.isDragging - ドラッグ・パンの最中か
 * @param {boolean} params.isLocked - 一覧がロック中か
 * @returns {string} ROW_PRESS_ACTION の値
 */
export function resolveRowPressAction({ mode, isPicking, isDragging, isLocked }) {
    if (isLocked || isDragging) {
        return ROW_PRESS_ACTION.NONE;
    }
    if (isPicking) {
        return ROW_PRESS_ACTION.SWITCH_AND_SELECT;
    }
    if (mode === OperationMode.SELECT || mode === OperationMode.VERTEX) {
        return ROW_PRESS_ACTION.SELECT;
    }
    if (mode === OperationMode.PAN) {
        return ROW_PRESS_ACTION.SWITCH_AND_SELECT;
    }
    return ROW_PRESS_ACTION.NONE;
}

/**
 * 描くツール等（行を押しても選択・ツールが変わらない操作モード）で、行のクリックを「描き込む先」の指定にするかを判定する。
 * 作成モードで、スポイトの待ち受け中・ドラッグ中・ロック中のどれでもないときだけ真。
 * @param {Object} params - 判定の材料
 * @param {string} params.mode - 操作モード（OperationMode の値）
 * @param {boolean} params.isPicking - スポイトの待ち受け中か
 * @param {boolean} params.isDragging - ドラッグ・パンの最中か
 * @param {boolean} params.isLocked - 一覧がロック中か
 * @returns {boolean} 描き込む先にするなら true
 */
export function canSetInsertTargetByRow({ mode, isPicking, isDragging, isLocked }) {
    return mode === OperationMode.CREATE && !isPicking && !isDragging && !isLocked;
}

/**
 * 行のドラッグ（出し入れ・並べ替え）を始めてよいかを判定する。操作モードは見ない。フォルダのある絵でも始める（行にはフォルダの行を含む）。
 * 左ボタンで、修飾キーなし・編集中の行でない（名前の欄の中の押下を含む）・キャンバスのドラッグ/パン中でない・ロック中でないときだけ真。
 * @param {Object} params - 判定の材料
 * @param {number} params.button - `MouseEvent.button`
 * @param {boolean} params.hasModifier - `Ctrl`（`⌘`）・`Shift`を押しているか
 * @param {boolean} params.isEditingRow - 押した行が名前の編集中か
 * @param {boolean} params.isDragging - キャンバスの左ドラッグ・パンの最中か
 * @param {boolean} params.isLocked - 一覧がロック中か
 * @param {boolean} [params.isOnStateIcon=false] - 押したのが目・鍵のアイコンの上か（真なら始めない）
 * @returns {boolean} 始めてよいなら true
 */
export function canStartRowDrag({ button, hasModifier, isEditingRow, isDragging, isLocked, isOnStateIcon = false }) {
    return button === 0 && !hasModifier && !isEditingRow && !isDragging && !isLocked && !isOnStateIcon;
}

/**
 * 行の目・鍵のアイコンの種類。
 * @readonly
 * @enum {string}
 */
export const STATE_ICON = Object.freeze({
    VISIBLE: 'visible',
    LOCK: 'lock'
});

/**
 * アイコンを押したときの動作の値。
 * @readonly
 * @enum {string}
 */
export const STATE_ICON_ACTION = Object.freeze({
    NONE: 'none',
    TOGGLE_VISIBLE: 'toggleVisible',
    SOLO: 'solo',
    TOGGLE_LOCK: 'toggleLock'
});

/**
 * 目・鍵のアイコンを押したときに何をするかを決める。操作モード・選択は見ない。
 * キャンバスのドラッグ/パン中・行のドラッグ中・一覧のロック中・作成途中の図形があるときは何もしない。
 * 目は`Alt`を押していればその行だけの表示、なければ表示の切り替え。鍵は`Alt`によらず切り替え。
 * @param {Object} params - 判定の材料
 * @param {string} params.icon - アイコンの種類（STATE_ICON の値）
 * @param {boolean} params.hasAlt - `Alt`を押しているか
 * @param {boolean} params.isDragging - キャンバスの左ドラッグ・パンの最中か
 * @param {boolean} params.isRowDragging - 行のドラッグの最中か
 * @param {boolean} params.isLocked - 一覧がロック中か
 * @param {boolean} params.hasDraft - 作成途中の図形があるか
 * @returns {string} STATE_ICON_ACTION の値
 */
export function resolveStateIconAction({ icon, hasAlt, isDragging, isRowDragging, isLocked, hasDraft }) {
    if (isDragging || isRowDragging || isLocked || hasDraft) {
        return STATE_ICON_ACTION.NONE;
    }
    if (icon === STATE_ICON.VISIBLE) {
        return hasAlt ? STATE_ICON_ACTION.SOLO : STATE_ICON_ACTION.TOGGLE_VISIBLE;
    }
    if (icon === STATE_ICON.LOCK) {
        return STATE_ICON_ACTION.TOGGLE_LOCK;
    }
    return STATE_ICON_ACTION.NONE;
}

/**
 * フォルダの行の三角（折りたたみ・開く）を押してよいかを判定する。選択・操作モードは見ない。
 * キャンバスのドラッグ/パン中でなく、ロック中でないときだけ真。
 * @param {Object} params - 判定の材料
 * @param {boolean} params.isDragging - キャンバスの左ドラッグ・パンの最中か
 * @param {boolean} params.isLocked - 一覧がロック中か
 * @returns {boolean} 押してよいなら true
 */
export function canToggleGroup({ isDragging, isLocked }) {
    return !isDragging && !isLocked;
}

/**
 * 行のドラッグが始まったとき、押した行を選ぶかを判定する。
 * 選択・頂点の選択モードで、スポイトの待ち受け中でなく、押した行が選んでいるまとまり（図形またはフォルダ）に無いときだけ真。
 * 選んでいるフォルダの中の行は、まとまりの1つ（フォルダ）ではないため真になり、その行だけが選ばれる。
 * @param {Object} params - 判定の材料
 * @param {string} params.mode - 操作モード（OperationMode の値）
 * @param {boolean} params.isPicking - スポイトの待ち受け中か
 * @param {boolean} params.isSelected - 押した行のidが選んでいるまとまりにあるか
 * @returns {boolean} 選ぶなら true
 */
export function shouldSelectPressedRow({ mode, isPicking, isSelected }) {
    return (mode === OperationMode.SELECT || mode === OperationMode.VERTEX) && !isPicking && !isSelected;
}

/**
 * 一覧の操作をロックする状態かを判定する（読み込み中・キャンバスの切り替え中など）。
 * ロックの対象は図形の一覧の行の操作（押す・カーソルを置く・名前の編集の開始・行のドラッグ・描くツールでの描き込む先の指定）で、覆いの要素は足さない。
 * `loading`は起動時だけ真で、キャンバスの切り替え中は`busy`が真になる。キャンバスの名前の変更・削除の間も`busy`のため、その間も一覧の操作を受け付けない（切り替えと区別する照会は無い）。
 * 「一覧のロック中」は、図形・フォルダの表示・ロック（アイテムの`locked`）とは別の言葉で、混同しない。
 * メニューの項目の判定（`MenuItemRules`）も、渡された状態の`loading`・`busy`をこの関数で見る。
 * @param {Object} state - キャンバスの一覧の状態
 * @param {boolean} [state.loading] - 起動時の読み込み中か
 * @param {boolean} [state.busy] - 切り替え等の処理中か
 * @returns {boolean} ロック中なら true
 */
export function isListLocked({ loading, busy }) {
    return Boolean(loading) || Boolean(busy);
}

/**
 * 行にカーソルを置いたとき・外れたときの動作の値。
 * `RECORD`があるのは、カーソルがキャンバスの外へ出てもホバーを消さないため、キャンバスで出たホバーの図形の行に最初に乗ることがあり、
 * その行から外れたときにも消えるよう、一覧が出したホバーとして記録だけを行うため。
 * @readonly
 * @enum {string}
 */
export const ROW_HOVER_ACTION = Object.freeze({
    NONE: 'none',
    RECORD: 'record',
    SET: 'set',
    CLEAR: 'clear'
});

/**
 * 行へのカーソルの動きに対する、ホバーの扱いを決める。照会の関数は、表の順にその行まで進んだときだけ呼ぶ。
 * フォルダの行は、`queryExists`が図形だけを見るのでフォルダのidでは偽になり、`CLEAR`になる。
 * @param {Object} params - 判定の材料
 * @param {?string} params.id - カーソルの下の行の id（図形またはフォルダ。行が無ければ null）
 * @param {?string} params.hoveredRowId - 一覧が出したホバーとして記録している id
 * @param {?string} params.hoveredId - モデルの今のホバーの id
 * @param {boolean} params.isDragging - ドラッグ・パンの最中か
 * @param {function(): boolean} params.queryLocked - ロック中かの照会
 * @param {function(string): boolean} params.queryExists - その id の図形が今あるかの照会
 * @returns {string} ROW_HOVER_ACTION の値
 */
export function resolveRowHover({ id, hoveredRowId, hoveredId, isDragging, queryLocked, queryExists }) {
    if (id === null) {
        return ROW_HOVER_ACTION.CLEAR;
    }
    if (id === hoveredRowId && id === hoveredId) {
        return ROW_HOVER_ACTION.NONE;
    }
    if (isDragging || queryLocked()) {
        return ROW_HOVER_ACTION.CLEAR;
    }
    if (id === hoveredId) {
        return ROW_HOVER_ACTION.RECORD;
    }
    if (queryExists(id)) {
        return ROW_HOVER_ACTION.SET;
    }
    return ROW_HOVER_ACTION.CLEAR;
}

/**
 * 今のホバーが、一覧が出したものかを判定する。
 * @param {?string} hoveredRowId - 一覧が出したホバーとして記録している id
 * @param {?string} hoveredId - モデルの今のホバーの id
 * @returns {boolean} 一覧が出したホバーなら true
 */
export function isOwnHover(hoveredRowId, hoveredId) {
    return hoveredRowId !== null && hoveredRowId === hoveredId;
}

/**
 * 名前の編集を始めるかを判定する。操作モードは見ない（どのツールでもできる）。
 * 修飾キーを押したままのダブルクリックで始めないのは、2回のクリックが追加・解除／範囲選択の操作であるため。
 * @param {Object} params - 判定の材料
 * @param {boolean} params.isDragging - ドラッグ・パンの最中か
 * @param {boolean} params.isLocked - 一覧がロック中か
 * @param {boolean} params.hasModifier - `Ctrl`・`Shift`等の修飾キーを押しているか
 * @returns {boolean} 始めるなら true
 */
export function canStartNameEdit({ isDragging, isLocked, hasModifier }) {
    return !isDragging && !isLocked && !hasModifier;
}

/**
 * 名前の欄のキー入力を、確定・取りやめに対応づける。
 * キャンバスパレット・キャラクターパレットの名前の欄も同じ関数を使う（`VectorEditorSetup`が`CanvasPalette`へ、`CharacterEditorSetup`が`CharacterPalette`へ注入する。判定を2か所に書かない）。
 * @param {string} key - `KeyboardEvent.key`
 * @param {boolean} isComposing - 文字の変換中か
 * @returns {('commit'|'cancel'|null)} 確定・取りやめ、それ以外・変換中は null
 */
export function resolveNameEditKey(key, isComposing) {
    if (isComposing) {
        return null;
    }
    if (key === 'Enter') {
        return 'commit';
    }
    if (key === 'Escape') {
        return 'cancel';
    }
    return null;
}
