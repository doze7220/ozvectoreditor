/**
 * 責務：右端の図形の一覧の配線（購読・生成・注入と、規則の結果を`model`・パネル・`itemStateEditor`・`compoundPathEditor`へ渡す橋渡し。複合パス・切り抜きのボタンの見た目と切り替えを含む）を担う。
 * 判定・計算の規則は持たず、各規則のモジュールへ渡すだけ。保存しない一時的な値だけを持つ。
 * 置き場所：購読の登録・DOMの取得・規則の結果の受け渡しを持つため、`core/`・`palette/`・`edit/`のどれにも置けず、配線だけを持つ`wiring/`に置く（`core/`は状態もDOMも持たず、`palette/`はimportを持たず、`edit/`はDOMを知らず、`main.js`は判定を持たないため。`SidePanelWiring`と同じ）。
 */
import {
    ROW_HOVER_ACTION,
    ROW_PRESS_ACTION,
    canSetInsertTargetByRow,
    canStartNameEdit,
    canStartRowDrag,
    canToggleGroup,
    isListLocked,
    isOwnHover,
    resolveNameEditKey,
    resolveRowHover,
    resolveRowPressAction,
    resolveStateIconAction,
    STATE_ICON_ACTION,
    shouldSelectPressedRow
} from '../../common/core/ItemListRules.js';
import { resolveInsertMark } from '../../common/core/InsertTargetRules.js';
import { buildItemRows, resolveRowHighlight, resolveRowViews } from '../../common/core/ItemRowRules.js';
import { resolveSelectedUnitIds } from '../../common/core/GroupSelectionRules.js';
import { canMoveItems } from '../../common/core/ItemPlaceRules.js';
import { collectEditableIds } from '../../common/core/ItemStateRules.js';
import { collectCompoundGroupIds } from '../../common/core/CompoundPathRules.js';
import { collectClipGroupIds } from '../../common/core/ClipGroupRules.js';
import { FOLDER_BUTTON_ACTION, canToggleClip, canToggleCompound, resolveClipButtonState, resolveCompoundButtonState, resolveFolderButtonAction } from '../core/GroupCommandRules.js';
import { resolveRowClickSelection } from '../../common/core/ListSelectionRules.js';
import { hasHighlightChanged, resolveSelectionScrollTop, resolveVisibleRowRange } from '../../common/core/ListScrollRules.js';
import { THUMBNAIL_SIZE_PX, buildThumbnailKey, needsThumbnailRedraw } from '../core/ThumbnailRules.js';
import { drawThumbnail } from '../core/ThumbnailRenderer.js';
import { ItemListPanel } from '../palette/ItemListPanel.js';
import { ItemListRowDrag } from '../../common/wiring/ItemListRowDrag.js';

/** サムネイルを描く範囲の、見えている行の前後に足す余裕の行数。 */
const THUMBNAIL_OVERSCAN_ROWS = 4;

/**
 * 図形の一覧の配線。生成時にパネル・行のドラッグの進行の生成と購読の登録を行い、公開するのはコンストラクタと`sync()`・`isRowDragging()`・`cancelRowDrag()`・`isCompoundToggleAvailable()`・`toggleCompound()`のみ。
 * 一時的な値として、`Shift`＋クリックの起点・自分が出したホバーのid・描いたサムネイルの鍵・最後に見た`openCanvasId`・同期の予約だけを持つ（保存しない）。
 * 起点は履歴・作業データ・書き出し・`VectorModel`に入れず、キャンバスの切り替え（`openCanvasId`の変化）で忘れる。
 * 一覧での選択の変化は履歴に記録せず、一覧のスクロール位置は保存しない（`ItemListPanel`の`scrollTop`を読んで同期に使うだけ）。
 * 一覧の空いている所（行の無い所）のクリックでは選択も描き込む先も変えない（変えるのは行のクリックだけ）。
 * 同期は`model.onChange`を`#requestSync`で1フレームにまとめて行い、一覧専用の通知の経路は持たない。
 */
export class ItemListWiring {
    /** @type {import('../../common/core/VectorModel.js').VectorModel} 図形一式・選択の持ち主 */
    #model;
    /** @type {import('../../common/edit/ShapeExtentReader.js').ShapeExtentReader} 図形1つの外枠の照会 */
    #shapeExtentReader;
    /** @type {ItemListPanel} 一覧のUI部品 */
    #panel;
    /** @type {boolean} 次のフレームでの同期を予約済みか */
    #isSyncRequested = false;
    /** @type {WeakMap<HTMLCanvasElement, string>} サムネイルの`<canvas>`に最後に描いた鍵 */
    #drawnKeys = new WeakMap();
    /** @type {import('../../common/edit/CanvasLibrary.js').CanvasLibrary} キャンバスの状態の照会（ロック中か・開いているキャンバス） */
    #canvasLibrary;
    /** @type {() => string} 操作モードの照会 */
    #getMode;
    /** @type {() => boolean} ドラッグ中（左ドラッグ・パン）かの照会 */
    #isDragging;
    /** @type {() => boolean} スポイトの待ち受け中かの照会 */
    #isPicking;
    /** @type {() => void} 選択ツールへ切り替える */
    #selectSelectTool;
    /** @type {(event: MouseEvent) => boolean} `Ctrl`（`Meta`）が押されているかの読み取り */
    #readCtrlModifier;
    /** @type {import('../edit/ItemRenameEditor.js').ItemRenameEditor} 名前を変える編集操作 */
    #itemRenameEditor;
    /** @type {import('../edit/GroupEditor.js').GroupEditor} フォルダを作る編集操作 */
    #groupEditor;
    /** @type {import('../edit/ItemStateEditor.js').ItemStateEditor} 表示・ロックを切り替える編集操作 */
    #itemStateEditor;
    /** @type {import('../edit/CompoundPathEditor.js').CompoundPathEditor} フォルダの役割（複合パス・切り抜き）を切り替える編集操作 */
    #compoundPathEditor;
    /** @type {ItemListRowDrag} 行のドラッグ（並べ替え）の進行 */
    #rowDrag;
    /** @type {string|null} `Shift`＋クリックの範囲の起点の行のid（図形またはフォルダ） */
    #anchorId = null;
    /** @type {string|null} 自分が出したホバーとして記録している図形id（フォルダの行では記録しない） */
    #hoveredRowId = null;
    /** @type {string|null} 最後に見た`openCanvasId` */
    #lastOpenCanvasId = null;

    /**
     * 一覧のパネルを生成し、`model.onChange`・`window`の`resize`・パネルのスクロール・パネルの大きさの変化で同期を予約する。
     * `resize`は`devicePixelRatio`の変化も拾う（倍率が変わるとサムネイルの鍵が変わり、見えている行を描き直す。鍵は`ThumbnailRules`）。
     * 名前の確定（`onNameCommit`）は`isDragging()`もロック中も見ず、`itemRenameEditor.rename`を直接呼ぶ（打った名前を失わないため。欄の`blur`で確定する。位置の欄と同じ判断で、`wiring/OptionBarGroupWiring`の`OptionBarPositionGroup`の生成の直前のコメントを参照）。
     * 左右のパネルを隠したとき（`displayState.onChange`）は自分が出したホバーを消す。パネルをたたむのは見出しを押す操作で、カーソルが一覧から出た時点で一覧の`mouseleave`により消える。
     * @param {Object} deps
     * @param {import('../../common/core/VectorModel.js').VectorModel} deps.model - 図形一式・選択の持ち主
     * @param {import('../../common/edit/ShapeExtentReader.js').ShapeExtentReader} deps.shapeExtentReader - 図形1つの外枠の照会
     * @param {{ isFloatWindowsVisible: () => boolean, onChange: (listener: Function) => void }} deps.displayState - 表示の状態
     * @param {import('../../common/edit/CanvasLibrary.js').CanvasLibrary} deps.canvasLibrary - キャンバスの状態の照会
     * @param {() => string} deps.getMode - 操作モードの照会
     * @param {() => boolean} deps.isDragging - ドラッグ中かの照会
     * @param {() => boolean} deps.isPicking - スポイトの待ち受け中かの照会
     * @param {() => void} deps.selectSelectTool - 選択ツールへ切り替える
     * @param {(event: MouseEvent) => boolean} deps.readCtrlModifier - `Ctrl`（`Meta`）が押されているかの読み取り
     * @param {import('../edit/ItemRenameEditor.js').ItemRenameEditor} deps.itemRenameEditor - 名前を変える編集操作
     * @param {(ids: Array<string>, place: import('../../common/core/ItemPlaceRules.js').ItemPlace) => boolean} deps.applyRowDrop - 行のドラッグで決まった場所へ動かす（動かすもののidと場所を渡す。記録つきの編集操作）
     * @param {import('../edit/GroupEditor.js').GroupEditor} deps.groupEditor - フォルダをまとめる・空のフォルダを足す編集操作（作るボタンが使う）
     * @param {import('../edit/ItemStateEditor.js').ItemStateEditor} deps.itemStateEditor - 目・鍵・その行だけの表示の編集操作（アイコンが使う。キャンバスを切り替えたときに記憶を忘れさせる）
     * @param {import('../edit/CompoundPathEditor.js').CompoundPathEditor} deps.compoundPathEditor - 選んだフォルダの役割を切り替える編集操作（複合パス・切り抜きのボタンが使う）
     */
    constructor({ model, shapeExtentReader, displayState, canvasLibrary, getMode, isDragging, isPicking, selectSelectTool, readCtrlModifier, itemRenameEditor, applyRowDrop, groupEditor, itemStateEditor, compoundPathEditor }) {
        this.#model = model;
        this.#shapeExtentReader = shapeExtentReader;
        this.#canvasLibrary = canvasLibrary;
        this.#getMode = getMode;
        this.#isDragging = isDragging;
        this.#isPicking = isPicking;
        this.#selectSelectTool = selectSelectTool;
        this.#readCtrlModifier = readCtrlModifier;
        this.#itemRenameEditor = itemRenameEditor;
        this.#groupEditor = groupEditor;
        this.#itemStateEditor = itemStateEditor;
        this.#compoundPathEditor = compoundPathEditor;
        this.#lastOpenCanvasId = canvasLibrary.getState().openCanvasId;
        const panelElement = document.getElementById('item-list-panel');
        this.#panel = new ItemListPanel(panelElement, {
            thumbnailSize: THUMBNAIL_SIZE_PX,
            onScroll: () => {
                this.#requestSync();
                this.#rowDrag.refresh();
            },
            onRowPress: (id, event, isEditingRow, isOnStateIcon) => this.#handleRowPress(id, event, isEditingRow, isOnStateIcon),
            onStateIconClick: (id, icon, event) => this.#handleStateIconClick(id, icon, event),
            onRowClick: (id, event) => this.#handleRowClick(id, event),
            onRowHover: (id) => this.#handleRowHover(id),
            onNameEditRequest: (id, event) => this.#handleNameEditRequest(id, event),
            // 確定は`isDragging()`もロック中も見ない（打った名前を失わないため）
            onNameCommit: (id, text) => this.#itemRenameEditor.rename(id, text),
            resolveNameEditKey,
            onGroupToggle: (id) => this.#handleGroupToggle(id),
            onAddGroup: () => this.#handleAddGroup(),
            onCompoundToggle: () => this.toggleCompound(),
            onClipToggle: () => this.#toggleClip()
        });
        this.#rowDrag = new ItemListRowDrag({
            panel: this.#panel,
            getRows: () => buildItemRows(model.getItems()),
            getUnitIds: () => this.#resolveUnitIds(),
            shouldSelectPressedRow: (id) => shouldSelectPressedRow({
                mode: getMode(),
                isPicking: isPicking(),
                isSelected: this.#resolveUnitIds().includes(id)
            }),
            selectRow: (id) => {
                const result = resolveRowClickSelection({
                    rows: buildItemRows(model.getItems()),
                    selectedIds: model.getSelectedIds(),
                    selectedGroupIds: model.getSelectedGroupIds(),
                    hitId: id,
                    additive: false,
                    range: false,
                    anchorId: this.#anchorId
                });
                model.setSelectionByUser(result.ids, { groupIds: result.groupIds, keepsCollapsed: true });
                this.#anchorId = result.anchorId;
                this.sync({ allowScroll: false });
            },
            canDrop: (ids, place) => canMoveItems(model.getItems(), new Set(ids), place),
            applyDrop: applyRowDrop,
            onDragStart: () => this.#clearOwnHover()
        });
        model.onChange(() => this.#requestSync());
        window.addEventListener('resize', () => this.#requestSync());
        // 境目のドラッグ・折りたたみ・画面の高さで一覧の見えている高さが変わったとき、新しく見えた行のサムネイルを描く
        if (typeof ResizeObserver === 'function') {
            new ResizeObserver(() => this.#requestSync()).observe(panelElement);
        }
        canvasLibrary.onChange(() => {
            const state = canvasLibrary.getState();
            if (state.openCanvasId !== this.#lastOpenCanvasId) {
                this.#lastOpenCanvasId = state.openCanvasId;
                // 図形のidは別のキャンバスと同じ値になり得るため、起点を忘れる
                this.#anchorId = null;
                // その行だけの表示の前の表示の記憶は、別のキャンバスでは使えない
                this.#itemStateEditor.forgetSolo();
                // キャンバスを切り替えてもidが同じ図形があり得るため、編集中の名前は捨てる
                this.#panel.cancelNameEdit();
                this.#rowDrag.cancel();
            }
            if (isListLocked(state)) {
                this.#clearOwnHover();
                this.#rowDrag.cancel();
            }
        });
        displayState.onChange(() => {
            if (!displayState.isFloatWindowsVisible()) {
                this.#clearOwnHover();
                this.#rowDrag.cancel();
            }
        });
    }

    /**
     * 一覧の表示を今の`model`に合わせる。行の組み立て（平らにするのは1回）・パネルへの反映・
     * 選択または描き込む先の印が変わったときのスクロール・見えている行のサムネイルの描画を順に行う。
     * @param {Object} [options]
     * @param {boolean} [options.allowScroll=true] - 偽なら、選択・印が変わってもスクロールしない
     * @returns {void}
     */
    sync({ allowScroll = true } = {}) {
        this.#rowDrag.cancelIfRowsChanged();
        const model = this.#model;
        const rows = buildItemRows(model.getItems());
        const previousIds = this.#panel.getSelectedRowIds();
        const previousMarkId = this.#panel.getMarkedRowId();
        const selectedGroupIds = model.getSelectedGroupIds();
        const insertMark = resolveInsertMark({
            selectedCount: model.getSelectedIds().length + selectedGroupIds.length,
            target: model.getInsertTarget()
        });
        const views = resolveRowViews({
            rows,
            isSelected: (id) => model.isSelected(id),
            selectedGroupIds,
            insertMark
        });
        this.#panel.render(views);
        this.#panel.renderCompoundButton(this.#resolveCompoundButtonState());
        this.#panel.renderClipButton(this.#resolveClipButtonState());
        const { selectedIds, markId, indexes } = resolveRowHighlight(views);

        if (allowScroll && hasHighlightChanged({ previousSelectedIds: previousIds, selectedIds, previousMarkId, markId })) {
            // 選ばれている行があればその行、無ければ印の行を見せる
            const { scrollTop, height, rowHeight } = this.#panel.getViewport();
            const top = resolveSelectionScrollTop({ selectedIndexes: indexes, scrollTop, height, rowHeight });
            if (top !== null) this.#panel.setScrollTop(top);
        }

        this.#drawVisibleThumbnails(rows);
    }

    /**
     * 行の押下を処理する。ドラッグを始めてよいかは`canStartRowDrag`に任せ、結果とともに行のドラッグの進行へ渡すだけ。
     * @param {string} id - 押した行のid（図形またはフォルダ）
     * @param {MouseEvent} event - `mousedown`のイベント
     * @param {boolean} isEditingRow - 押した行が名前の編集中か
     * @param {boolean} isOnStateIcon - 押したのが目・鍵のアイコンの上か（真ならドラッグを始めない）
     * @returns {void}
     */
    #handleRowPress(id, event, isEditingRow, isOnStateIcon) {
        const canStart = canStartRowDrag({
            button: event.button,
            hasModifier: this.#readCtrlModifier(event) || event.shiftKey === true,
            isEditingRow,
            isDragging: this.#isDragging(),
            isLocked: isListLocked(this.#canvasLibrary.getState()),
            isOnStateIcon
        });
        this.#rowDrag.press(id, event, canStart);
    }

    /**
     * 目・鍵のアイコンのクリックを処理する。何をするかは`resolveStateIconAction`に任せ、結果に従って`itemStateEditor`を呼び、表示を今の`model`にそろえるだけ。
     * 選択・描き込む先・ツール・折りたたみ・ホバー・`Shift`＋クリックの起点には触れない。
     * @param {string} id - アイコンを押した行のid（図形またはフォルダ）
     * @param {string} icon - アイコンの種類（`STATE_ICON`の値）
     * @param {MouseEvent} event - クリックのイベント（`Alt`の有無を見る）
     * @returns {void}
     */
    #handleStateIconClick(id, icon, event) {
        // 行のドラッグ（または取りやめ）の直後のclickは、クリックとして扱わない
        if (this.#rowDrag.consumeSuppressedClick()) return;
        if (!buildItemRows(this.#model.getItems()).some((row) => row.id === id)) return;
        const action = resolveStateIconAction({
            icon,
            hasAlt: event.altKey === true,
            isDragging: this.#isDragging(),
            isRowDragging: this.#rowDrag.isActive(),
            isLocked: isListLocked(this.#canvasLibrary.getState()),
            hasDraft: this.#model.getDraftShape() !== null
        });
        if (action === STATE_ICON_ACTION.TOGGLE_VISIBLE) {
            this.#itemStateEditor.toggleVisible(id);
        } else if (action === STATE_ICON_ACTION.SOLO) {
            this.#itemStateEditor.toggleSolo(id);
        } else if (action === STATE_ICON_ACTION.TOGGLE_LOCK) {
            this.#itemStateEditor.toggleLocked(id);
        } else {
            return;
        }
        this.sync({ allowScroll: false });
    }

    /**
     * 選んでいるまとまり（図形またはフォルダ）のidを、規則に任せて求める（前順）。
     * @returns {Array<string>} まとまりのid
     */
    #resolveUnitIds() {
        const model = this.#model;
        return resolveSelectedUnitIds({
            items: model.getItems(),
            isSelected: (id) => model.isSelected(id),
            selectedGroupIds: new Set(model.getSelectedGroupIds())
        });
    }

    /**
     * 行のドラッグ（押下から。閾値以前を含む）の最中かを返す。`Esc`で中断できるドラッグの照会に使う。
     * @returns {boolean}
     */
    isRowDragging() {
        return this.#rowDrag.isActive();
    }

    /**
     * 行のドラッグを取りやめる（元の並びのまま。離したときのclickも無視する）。
     * @returns {boolean} 取りやめる対象があったら真
     */
    cancelRowDrag() {
        return this.#rowDrag.cancel();
    }

    /**
     * 行のクリックを処理する。押したときの判定は`resolveRowPressAction`（描くツールでは`canSetInsertTargetByRow`）、次の選択は`resolveRowClickSelection`に任せ、
     * 結果を`model`へ渡すだけ（選択は`setSelectionByUser`（折りたたみは保つ）、描くツールでは`setInsertTarget`）。選択の変化は記録しない。
     * 描くツールでペン・曲線ツール・フリーハンドで描いたパスを選んでいるときは、選択があると描き込む先が選んでいるまとまりで決まり行のクリックが効かないため、
     * `clearSelection`で選択を外してから描き込む先を指定する。
     * @param {string} id - 押した行のid（図形またはフォルダ）
     * @param {MouseEvent} event - クリックのイベント
     * @returns {void}
     */
    #handleRowClick(id, event) {
        // 行のドラッグ（または取りやめ）の直後のclickは、クリックとして扱わない
        if (this.#rowDrag.consumeSuppressedClick()) return;
        const action = resolveRowPressAction({
            mode: this.#getMode(),
            isPicking: this.#isPicking(),
            isDragging: this.#isDragging(),
            isLocked: isListLocked(this.#canvasLibrary.getState())
        });
        if (action === ROW_PRESS_ACTION.NONE) {
            // 描くツールでは、行（図形もフォルダも）のクリックは描き込む先の指定（行が今あるかは`setInsertTarget`が見る）
            const canSetTarget = canSetInsertTargetByRow({
                mode: this.#getMode(),
                isPicking: this.#isPicking(),
                isDragging: this.#isDragging(),
                isLocked: isListLocked(this.#canvasLibrary.getState())
            });
            if (canSetTarget) {
                // ペン・曲線ツール・フリーハンドで描いたパスを選んでいると、描き込む先は選んでいるまとまりで決まり行のクリックが効かない。選択を外してから指定する（選択が空なら変わらない）
                this.#model.clearSelection();
                this.#model.setInsertTarget(id);
                this.sync({ allowScroll: false });
            }
            return;
        }

        const model = this.#model;
        const rows = buildItemRows(model.getItems());
        if (!rows.some((row) => row.id === id)) return;

        let additive = this.#readCtrlModifier(event);
        let range = event.shiftKey === true;
        if (action === ROW_PRESS_ACTION.SWITCH_AND_SELECT) {
            this.#selectSelectTool();
            // 切り替えの後は修飾キーによらず、ふつうのクリックとして選ぶ
            additive = false;
            range = false;
        }
        const result = resolveRowClickSelection({
            rows,
            selectedIds: model.getSelectedIds(),
            selectedGroupIds: model.getSelectedGroupIds(),
            hitId: id,
            additive,
            range,
            anchorId: this.#anchorId
        });
        model.setSelectionByUser(result.ids, { groupIds: result.groupIds, keepsCollapsed: true });
        this.#anchorId = result.anchorId;
        // 表示を先に今の選択へそろえ、予約済みの同期で「選択が変わった」とならないようにする（一覧での選択ではスクロールしない）
        this.sync({ allowScroll: false });
        // 切り替え（setMode）がホバーを消すため、その行のホバーを当て直す
        this.#handleRowHover(id);
    }

    /**
     * フォルダの三角のクリックを処理する。押してよいかは`canToggleGroup`に任せ、`model.setGroupCollapsed`へ渡すだけ（選択に触れない）。
     * @param {string} id - 三角を押したフォルダの行のid
     * @returns {void}
     */
    #handleGroupToggle(id) {
        if (this.#rowDrag.consumeSuppressedClick()) return;
        const canToggle = canToggleGroup({
            isDragging: this.#isDragging(),
            isLocked: isListLocked(this.#canvasLibrary.getState())
        });
        if (!canToggle) return;
        const row = buildItemRows(this.#model.getItems()).find((candidate) => candidate.id === id);
        if (!row || row.kind !== 'group') return;
        this.#model.setGroupCollapsed(id, !row.collapsed);
        this.sync({ allowScroll: false });
    }

    /**
     * フォルダを作るボタンのクリックを処理する。動作は`resolveFolderButtonAction`に任せ、結果に従って`groupEditor`を呼ぶだけ（モード・ツールは変えない）。
     * @returns {void}
     */
    #handleAddGroup() {
        const action = resolveFolderButtonAction({
            mode: this.#getMode(),
            hasUnits: this.#groupEditor.hasSelectedUnits(),
            isDragging: this.#isDragging(),
            isRowDragging: this.#rowDrag.isActive(),
            isLocked: isListLocked(this.#canvasLibrary.getState())
        });
        if (action === FOLDER_BUTTON_ACTION.GROUP) {
            this.#groupEditor.groupSelection();
        } else if (action === FOLDER_BUTTON_ACTION.ADD_AND_SELECT) {
            this.#groupEditor.addEmptyGroup({ selects: true });
        } else if (action === FOLDER_BUTTON_ACTION.ADD) {
            this.#groupEditor.addEmptyGroup({ selects: false });
        }
    }

    /**
     * 複合パスのボタンの状態を、規則に任せて求める（見た目なのでドラッグ中・ロック中は含めない）。
     * 含めると、行のドラッグの終わりにはボタンが描き直されない（`sync()`は`model.onChange`の同期に乗る）ため、見た目が古くなる。
     * @returns {{groupId: string|null, enabled: boolean, pressed: boolean}} ボタンの状態
     */
    #resolveCompoundButtonState() {
        const model = this.#model;
        const items = model.getItems();
        const editableIds = collectEditableIds(items);
        const compoundIds = collectCompoundGroupIds(items);
        return resolveCompoundButtonState({
            unitIds: this.#resolveUnitIds(),
            selectedGroupIds: model.getSelectedGroupIds(),
            isEditable: (id) => editableIds.has(id),
            isCompound: (id) => compoundIds.has(id)
        });
    }

    /**
     * 複合パスの切り替えを今受理するか（ボタンのクリックの受理）を、規則`canToggleCompound`に任せて求める。受理の式の1か所。
     * @param {{groupId: string|null, enabled: boolean, pressed: boolean}} state - 複合パスのボタンの状態
     * @returns {boolean} 切り替えてよいならtrue
     */
    #canToggleCompoundNow(state) {
        return canToggleCompound({
            state,
            isDragging: this.#isDragging(),
            isRowDragging: this.#rowDrag.isActive(),
            isLocked: isListLocked(this.#canvasLibrary.getState())
        });
    }

    /**
     * 複合パスの切り替えを今受理するかの照会（押せる/押せないの判定。状態を変えない）。呼ぶのは`VectorEditorSetup`だけ（メニューの項目の判定へ関数にくるんで注入する）。
     * メニューの「複合パス」の押せる/押せないにこの受理の式が使われるため、読み込み中・キャンバスの切り替え中は押せない見た目になる（ボタンの見た目`#resolveCompoundButtonState`にはロック中・ドラッグ中を含めない）。
     * @returns {boolean} 今`toggleCompound()`が切り替えを行うならtrue
     */
    isCompoundToggleAvailable() {
        return this.#canToggleCompoundNow(this.#resolveCompoundButtonState());
    }

    /**
     * 複合パスのボタンのクリックの処理そのもの。切り替えてよいかは`#canToggleCompoundNow`に任せ、真なら`compoundPathEditor`を呼び、表示を今の`model`にそろえるだけ。
     * ボタンの`onCompoundToggle`と、`VectorEditorSetup`が注入するメニューの項目が呼ぶ。
     * @returns {void}
     */
    toggleCompound() {
        const state = this.#resolveCompoundButtonState();
        if (this.#canToggleCompoundNow(state)) this.#compoundPathEditor.toggle(state.groupId);
        this.sync({ allowScroll: false });
    }

    /**
     * 切り抜きのボタンの状態を、規則に任せて求める（複合パスのボタンと同じく、見た目なのでドラッグ中・ロック中は含めない）。
     * @returns {{groupId: string|null, enabled: boolean, pressed: boolean}} ボタンの状態
     */
    #resolveClipButtonState() {
        const model = this.#model;
        const items = model.getItems();
        const editableIds = collectEditableIds(items);
        const clipIds = collectClipGroupIds(items);
        return resolveClipButtonState({
            unitIds: this.#resolveUnitIds(),
            selectedGroupIds: model.getSelectedGroupIds(),
            isEditable: (id) => editableIds.has(id),
            isClip: (id) => clipIds.has(id)
        });
    }

    /**
     * 切り抜きの切り替えを今受理するか（ボタンのクリックの受理）を、規則`canToggleClip`に任せて求める。受理の式の1か所。
     * @param {{groupId: string|null, enabled: boolean, pressed: boolean}} state - 切り抜きのボタンの状態
     * @returns {boolean} 切り替えてよいならtrue
     */
    #canToggleClipNow(state) {
        return canToggleClip({
            state,
            isDragging: this.#isDragging(),
            isRowDragging: this.#rowDrag.isActive(),
            isLocked: isListLocked(this.#canvasLibrary.getState())
        });
    }

    /**
     * 切り抜きのボタンのクリックの処理。切り抜きの切り替えを受理するなら`compoundPathEditor`を呼び、表示を今の`model`にそろえるだけ。
     * @returns {void}
     */
    #toggleClip() {
        const state = this.#resolveClipButtonState();
        if (this.#canToggleClipNow(state)) this.#compoundPathEditor.toggleClip(state.groupId);
        this.sync({ allowScroll: false });
    }

    /**
     * 名前の編集の開始を処理する。始めるかは`canStartNameEdit`に任せ、始めるなら表示を今の`model`にそろえて欄を出す。
     * @param {string} id - ダブルクリックされた行のid（図形またはフォルダ）
     * @param {MouseEvent} event - ダブルクリックのイベント
     * @returns {void}
     */
    #handleNameEditRequest(id, event) {
        const canStart = canStartNameEdit({
            isDragging: this.#isDragging(),
            isLocked: isListLocked(this.#canvasLibrary.getState()),
            // `Ctrl`・`Shift`を押したままのダブルクリックでは名前の編集に入らない
            hasModifier: this.#readCtrlModifier(event) || event.shiftKey === true
        });
        if (!canStart) return;
        const row = buildItemRows(this.#model.getItems()).find((candidate) => candidate.id === id);
        if (!row) return;
        this.sync({ allowScroll: false });
        this.#panel.startNameEdit(id, row.name);
    }

    /**
     * 行へのカーソルの出入りを処理する。判定は`resolveRowHover`に任せ、返った値に従って`model`へ反映するだけ。
     * ドラッグ中は`isDragging() || rowDrag.isMoving()`で、押しただけ（閾値以前）の行のドラッグではホバーを消さない。
     * 存在の照会`queryExists`は`getShapes()`（ロック・隠れた図形を含む全部）で引くため、ロックされた図形の行でもホバーは出る（キャンバスの上では強調されない。`InputTracker`が当たりを`getEditableShapes()`で引くため）。隠れている図形は描かれないため強調は見えない。
     * @param {string|null} id - カーソルのある行のid（図形またはフォルダ。行の無い所・外へ出たときは`null`）
     * @returns {void}
     */
    #handleRowHover(id) {
        const model = this.#model;
        const action = resolveRowHover({
            id,
            hoveredRowId: this.#hoveredRowId,
            hoveredId: model.getHoveredId(),
            isDragging: this.#isDragging() || this.#rowDrag.isMoving(),
            queryLocked: () => isListLocked(this.#canvasLibrary.getState()),
            queryExists: (shapeId) => model.getShapes().some((shape) => shape.id === shapeId)
        });
        if (action === ROW_HOVER_ACTION.RECORD) {
            this.#hoveredRowId = id;
        } else if (action === ROW_HOVER_ACTION.SET) {
            model.setHovered(id);
            this.#hoveredRowId = id;
        } else if (action === ROW_HOVER_ACTION.CLEAR) {
            this.#clearOwnHover();
        }
    }

    /**
     * 自分が出したホバーを消す（キャンバス側が出したホバーは消さない）。記録は常に`null`へ戻す。
     * @returns {void}
     */
    #clearOwnHover() {
        if (isOwnHover(this.#hoveredRowId, this.#model.getHoveredId())) {
            this.#model.clearHovered();
        }
        this.#hoveredRowId = null;
    }

    /**
     * 同期を次のフレームへ予約する（予約済みなら何もしない）。通知のたびに行を組み立てない。
     * @returns {void}
     */
    #requestSync() {
        if (this.#isSyncRequested) return;
        this.#isSyncRequested = true;
        requestAnimationFrame(() => {
            this.#isSyncRequested = false;
            this.sync();
        });
    }

    /**
     * 見えている行（前後に余裕を足す）のサムネイルのうち、図形の今の内容が最後に描いたものと違う行だけ描き直す。
     * @param {Array<{id: string, shape: ?Object}>} rows - 行（先頭＝いちばん上。フォルダの行は`shape`が`null`で飛ばす）
     * @returns {void}
     */
    #drawVisibleThumbnails(rows) {
        const { scrollTop, height, rowHeight } = this.#panel.getViewport();
        const { start, end } = resolveVisibleRowRange({
            scrollTop,
            height,
            rowHeight,
            rowCount: rows.length,
            overscan: THUMBNAIL_OVERSCAN_ROWS
        });
        const pixelRatio = window.devicePixelRatio || 1;
        const opacities = this.#model.getShapeOpacities();
        for (let index = start; index < end; index++) {
            const row = rows[index];
            if (!row.shape) continue;
            const canvas = this.#panel.getThumbnailCanvas(row.id);
            if (!canvas) continue;
            // Mapに入らない図形（100%・複合パスの中）はundefined。buildThumbnailKey・drawThumbnailの既定の引数で100%になる
            const opacity = opacities.get(row.shape);
            const key = buildThumbnailKey(row.shape.toJSON(), pixelRatio, opacity);
            if (!needsThumbnailRedraw(this.#drawnKeys.get(canvas), key)) continue;
            drawThumbnail(canvas, row.shape, this.#shapeExtentReader.getShapeBounds(row.shape), pixelRatio, opacity);
            this.#drawnKeys.set(canvas, key);
        }
    }
}
