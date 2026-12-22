/**
 * 責務：キャラクターエディタの「パーツ」の一覧の配線（購読・生成・注入と、規則の結果を`CharacterPartSelection`・`CharacterPartEditor`・パネルへ渡す橋渡し）を担う。
 * 判定・計算の規則は持たず、各規則のモジュールへ渡すだけ。保存しない一時的な値だけを持つ。
 * 置き場所：購読の登録・DOMの取得・規則の結果の受け渡しを持つため、`core/`・`palette/`・`edit/`のどれにも置けず、配線だけを持つ`wiring/`に置く（`ItemListWiring`と同じ）。
 */
import {
    ROW_PRESS_ACTION,
    STATE_ICON_ACTION,
    canStartNameEdit,
    canStartRowDrag,
    resolveNameEditKey,
    resolveRowPressAction,
    resolveStateIconAction,
    shouldSelectPressedRow
} from '../../common/core/ItemListRules.js';
import { resolveListClickSelection } from '../../common/core/ListSelectionRules.js';
import { hasSelectionChanged, resolveSelectionScrollTop } from '../../common/core/ListScrollRules.js';
import {
    buildPartRows,
    listPartRowIds,
    resolvePartDisplayName,
    resolvePartDropOrder,
    resolvePartDropPlace,
    resolvePartRowHighlight,
    resolvePartRowViews,
    toPartListRowMode
} from '../core/CharacterPartListRules.js';
import { CharacterPartListPanel } from '../palette/CharacterPartListPanel.js';

/**
 * 「パーツ」の一覧の配線。生成時にパネル・行のドラッグの進行（注入された生成の関数で作る）の生成と購読の登録を行い、公開するのはコンストラクタと`sync()`・`isRowDragging()`・`cancelRowDrag()`のみ。
 * 一時的な値として、同期の予約と最後に見た開いているキャラクターの識別子だけを持つ（保存しない）。
 * `Shift`＋クリックの起点・選択は`CharacterPartSelection`が持つ（画面と一覧の選択はその1つ。一覧は書き写さない）。
 * 一覧での選択の変化は履歴にも保存にも記録しない（`selection`を変えるだけ）。パーツの値の変更（並べ替え・表示・名前）は`CharacterPartEditor`の口だけで行い、記録はそちらが行う。
 * 一覧のクリックではスクロールしない（`sync({ allowScroll: false })`で表示を先にそろえる）。画面での選択など一覧のクリック以外で選択が変わったときだけ、選んだ行が見える所までスクロールする。
 * 目の`Alt`は見ない（その行だけの表示は無いので、`resolveStateIconAction`へ`hasAlt: false`を渡し、`Alt`＋クリックも表示の切り替えになる）。
 * アンカーの行（キャラクターのアンカー。`characterAnchorEditor.getCharacterAnchors()`の並び）は、クリックで選べる（1つだけ。修飾キーは見ない。パーツの選択は外れる）・名前を直せる（`characterAnchorEditor.renameCharacterAnchor`。確定はパーツと同じく`isDragging()`・ロック中を見ない）。引いても何も起きない（行のドラッグは始まらない）。名前の知らせ（`getCharacterAnchorNotice`）は一覧の下の欄へ出し、表示が変わったら`relayoutPanels`で列を組み直す。パーツの行の`listPartRowIds`の選び方には入らない。`CharacterPartSelection`の`getAnchorId`・`setAnchorId`は一覧の`Shift`の起点で、キャラクターのアンカーではない。
 * ホバー・フォルダ・鍵・描き込む先・サムネイルは持たない。
 * 同期は`partEditor`・`selection`・絵の控え・キャラクターの一覧の通知と`resize`を`#requestSync`で1フレームにまとめて行う。
 */
export class CharacterPartListWiring {
    /** @type {import('../edit/CharacterPartEditor.js').CharacterPartEditor} パーツの照会と変更の手順 */
    #partEditor;
    /** @type {import('../core/CharacterPartSelection.js').CharacterPartSelection} パーツの選択の表示の状態（画面と一覧で共有する1つ） */
    #selection;
    /** @type {import('../core/CanvasArtCache.js').CanvasArtCache} キャンバスごとの絵の控え（元のキャンバスが無い印の判定に使う） */
    #artCache;
    /** @type {CharacterPartListPanel} 一覧のUI部品 */
    #panel;
    /** @type {import('../../common/wiring/ItemListRowDrag.js').ItemListRowDrag} 行のドラッグ（並べ替え）の進行（注入された関数で作る） */
    #rowDrag;
    /** @type {import('../edit/CharacterAnchorEditor.js').CharacterAnchorEditor} キャラクターのアンカーの並びの照会（一覧の行に出す。パスの点や一覧の`Shift`の起点とは別） */
    #characterAnchorEditor;
    /** @type {() => string} 操作モードの照会 */
    #getMode;
    /** @type {() => boolean} キャンバスのドラッグ・列の境目・行を引いて置く進行の最中かの照会 */
    #isDragging;
    /** @type {() => void} 選択のツールへ切り替える */
    #selectSelectTool;
    /** @type {() => void} 右の列のパネルの高さを組み直す */
    #relayoutPanels;
    /** @type {(event: MouseEvent) => boolean} `Ctrl`（`Meta`）が押されているかの読み取り */
    #readCtrlModifier;
    /** @type {boolean} 次のフレームでの同期を予約済みか */
    #isSyncRequested = false;
    /** @type {string|null} 最後に見た開いているキャラクターの識別子 */
    #lastOpenCharacterId = null;

    /**
     * 一覧のパネルと行のドラッグの進行を生成し、`partEditor`・`selection`・`artCache`・`characterLibrary`・`window`の`resize`・パネルのスクロールで同期を予約する。
     * 名前の確定（`onNameCommit`）は`isDragging()`もロック中も見ず、`partEditor.renamePart`を直接呼ぶ（打った名前を失わないため。図形の一覧と同じ）。
     * 開いているキャラクターが替わったときは名前の欄と行のドラッグを取りやめる。左右のパネルを隠したとき（`displayState.onChange`）は行のドラッグを取りやめる。
     * 一覧がロック中とは`partEditor.canPlace() === null`（読み込み中・処理中・キャラクターを開いていない・パーツを動かしている途中）のこと。
     * @param {Object} deps
     * @param {import('../edit/CharacterPartEditor.js').CharacterPartEditor} deps.partEditor - パーツの照会（`getParts`・`canPlace`）と変更（`setPartOrder`・`togglePartVisible`・`renamePart`）の手順
     * @param {import('../core/CharacterPartSelection.js').CharacterPartSelection} deps.selection - パーツの選択の表示の状態
     * @param {import('../core/CanvasArtCache.js').CanvasArtCache} deps.artCache - キャンバスごとの絵の控え（`resolve`・`onChange`）
     * @param {import('../edit/CharacterLibrary.js').CharacterLibrary} deps.characterLibrary - キャラクターの一覧の状態（開いているキャラクターの変化の購読）
     * @param {{ isFloatWindowsVisible: () => boolean, onChange: (listener: Function) => void }} deps.displayState - 表示の状態
     * @param {(deps: Object) => import('../../common/wiring/ItemListRowDrag.js').ItemListRowDrag} deps.createRowDrag - 行のドラッグの進行を作る関数（`wiring/ -> wiring/`の向きを増やさないため、`CharacterEditorSetup`が`ItemListRowDrag`の生成を注入する）
     * @param {import('../edit/CharacterAnchorEditor.js').CharacterAnchorEditor} deps.characterAnchorEditor - キャラクターのアンカーの並びの照会（`getCharacterAnchors`）。アンカーの行を出す・落とす場所に使う
     * @param {() => string} deps.getMode - 操作モードの照会（アンカーのツールは一覧の規則へ渡すとき選択に直す）
     * @param {() => void} deps.selectSelectTool - 選択のツールへ切り替える
     * @param {() => boolean} deps.isDragging - キャンバスのドラッグ・列の境目・行を引いて置く進行の最中かの照会
     * @param {(event: MouseEvent) => boolean} deps.readCtrlModifier - `Ctrl`（`Meta`）が押されているかの読み取り
     * @param {() => void} deps.relayoutPanels - 右の列のパネルの高さを組み直す（アンカーの名前の知らせの表示が変わったときに呼ぶ）
     */
    constructor({ partEditor, selection, artCache, characterLibrary, characterAnchorEditor, displayState, createRowDrag, getMode, selectSelectTool, isDragging, readCtrlModifier, relayoutPanels }) {
        this.#partEditor = partEditor;
        this.#selection = selection;
        this.#artCache = artCache;
        this.#characterAnchorEditor = characterAnchorEditor;
        this.#getMode = getMode;
        this.#isDragging = isDragging;
        this.#selectSelectTool = selectSelectTool;
        this.#relayoutPanels = relayoutPanels;
        this.#readCtrlModifier = readCtrlModifier;
        this.#lastOpenCharacterId = characterLibrary.getState().openCharacterId;
        const panelElement = document.getElementById('character-part-panel');
        this.#panel = new CharacterPartListPanel(panelElement, {
            onScroll: () => {
                this.#requestSync();
                this.#rowDrag.refresh();
            },
            onRowPress: (id, event, isEditingRow, isOnStateIcon) => this.#handleRowPress(id, event, isEditingRow, isOnStateIcon),
            onStateIconClick: (id, icon, event) => this.#handleStateIconClick(id, icon, event),
            onRowClick: (id, event) => this.#handleRowClick(id, event),
            onNameEditRequest: (id, event) => this.#handleNameEditRequest(id, event),
            // 確定は`isDragging()`もロック中も見ない（打った名前を失わないため）
            onNameCommit: (id, text) => { this.#partEditor.renamePart(id, text); },
            onCharacterAnchorRowClick: (id, event) => this.#handleCharacterAnchorRowClick(id, event),
            onCharacterAnchorNameEditRequest: (id, event) => this.#handleCharacterAnchorNameEditRequest(id, event),
            onCharacterAnchorNameCommit: (id, text) => { this.#characterAnchorEditor.renameCharacterAnchor(id, text); },
            resolveNameEditKey
        });
        this.#rowDrag = createRowDrag({
            panel: this.#panel,
            getRows: () => buildPartRows({ parts: partEditor.getParts(), anchors: characterAnchorEditor.getCharacterAnchors() }),
            getUnitIds: () => this.#listSelectedRowIds(),
            shouldSelectPressedRow: (id) => shouldSelectPressedRow({
                mode: toPartListRowMode(getMode()),
                isPicking: false,
                isSelected: selection.isSelected(id)
            }),
            selectRow: (id) => {
                selection.setSelectedIds([id]);
                selection.setAnchorId(id);
                this.sync({ allowScroll: false });
            },
            // 落とす場所はまとまり（パーツの行とその直下のアンカーの行）の境目へ直してから、線・並びに使う
            resolvePlace: (ids, place, rows) => resolvePartDropPlace({ rows, place, draggedIds: ids }),
            canDrop: (ids, place) => resolvePartDropOrder({ parts: partEditor.getParts(), anchors: characterAnchorEditor.getCharacterAnchors(), draggedIds: ids, place }) !== null,
            applyDrop: (ids, place) => {
                const order = resolvePartDropOrder({ parts: partEditor.getParts(), anchors: characterAnchorEditor.getCharacterAnchors(), draggedIds: ids, place });
                return order !== null && partEditor.setPartOrder(order);
            },
            // パーツの一覧にはホバーが無い。`ItemListRowDrag`は条件なしで呼ぶので何もしない関数を渡す
            onDragStart: () => {}
        });
        partEditor.onChange(() => this.#requestSync());
        characterAnchorEditor.onChange(() => this.#requestSync());
        selection.onChange(() => this.#requestSync());
        artCache.onChange(() => this.#requestSync());
        window.addEventListener('resize', () => this.#requestSync());
        characterLibrary.onChange(() => {
            this.#requestSync();
            const state = characterLibrary.getState();
            if (state.openCharacterId !== this.#lastOpenCharacterId) {
                this.#lastOpenCharacterId = state.openCharacterId;
                // 別のキャラクターではパーツの識別子が違うため、編集中の名前と行のドラッグは捨てる（起点は`selection.reset()`が忘れる）
                this.#panel.cancelNameEdit();
                this.#rowDrag.cancel();
            }
        });
        displayState.onChange(() => {
            if (!displayState.isFloatWindowsVisible()) this.#rowDrag.cancel();
        });
    }

    /**
     * 一覧の表示を今のパーツ・選択に合わせる。行の組み立て・パネルへの反映・選択が変わったときのスクロールを順に行う。
     * @param {Object} [options]
     * @param {boolean} [options.allowScroll=true] - 偽なら、選択が変わってもスクロールしない
     * @returns {void}
     */
    sync({ allowScroll = true } = {}) {
        this.#rowDrag.cancelIfRowsChanged();
        const selection = this.#selection;
        const views = resolvePartRowViews({
            parts: this.#partEditor.getParts(),
            anchors: this.#characterAnchorEditor.getCharacterAnchors(),
            isSelected: (id) => selection.isSelected(id),
            isCharacterAnchorSelected: (id) => selection.isCharacterAnchorSelected(id),
            resolveArt: (canvasId) => this.#artCache.resolve(canvasId)
        });
        const previousIds = this.#panel.getSelectedRowIds();
        this.#panel.render(views);
        const { selectedIds, indexes } = resolvePartRowHighlight(views);
        if (this.#panel.renderCharacterAnchorNotice(this.#characterAnchorEditor.getCharacterAnchorNotice())) {
            this.#relayoutPanels();
        }

        if (allowScroll && hasSelectionChanged(previousIds, selectedIds)) {
            const { scrollTop, height, rowHeight } = this.#panel.getViewport();
            const top = resolveSelectionScrollTop({ selectedIndexes: indexes, scrollTop, height, rowHeight });
            if (top !== null) this.#panel.setScrollTop(top);
        }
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
     * 一覧がロック中か（`partEditor.canPlace() === null`）を返す。
     * @returns {boolean}
     */
    #isLocked() {
        return this.#partEditor.canPlace() === null;
    }

    /**
     * 選んでいるパーツの識別子を一覧の行の順（手前が上。パーツの行だけを返す。アンカーの選択は別）で返す。
     * @returns {string[]}
     */
    #listSelectedRowIds() {
        return listPartRowIds(this.#partEditor.getParts())
            .filter((id) => this.#selection.isSelected(id));
    }

    /**
     * 行の押下を処理する。ドラッグを始めてよいかは`canStartRowDrag`に任せ、結果とともに行のドラッグの進行へ渡すだけ。
     * @param {string} id - 押した行の識別子
     * @param {MouseEvent} event - `mousedown`のイベント
     * @param {boolean} isEditingRow - 押した行が名前の編集中か
     * @param {boolean} isOnStateIcon - 押したのが目のアイコンの上か（真ならドラッグを始めない）
     * @returns {void}
     */
    #handleRowPress(id, event, isEditingRow, isOnStateIcon) {
        const canStart = canStartRowDrag({
            button: event.button,
            hasModifier: this.#readCtrlModifier(event) || event.shiftKey === true,
            isEditingRow,
            isDragging: this.#isDragging(),
            isLocked: this.#isLocked(),
            isOnStateIcon
        });
        this.#rowDrag.press(id, event, canStart);
    }

    /**
     * 目のアイコンのクリックを処理する。何をするかは`resolveStateIconAction`に任せ、表示の切り替えなら`partEditor.togglePartVisible`を呼ぶだけ。
     * 選択・ツール・起点には触れない。`Alt`は見ない（その行だけの表示は無い）。
     * @param {string} id - アイコンを押した行の識別子
     * @param {string} icon - アイコンの種類（`STATE_ICON`の値）
     * @param {MouseEvent} _event - クリックのイベント（使わない）
     * @returns {void}
     */
    #handleStateIconClick(id, icon, _event) {
        // 行のドラッグ（または取りやめ）の直後のclickは、クリックとして扱わない
        if (this.#rowDrag.consumeSuppressedClick()) return;
        if (!this.#partEditor.getParts().some((part) => part.id === id)) return;
        const action = resolveStateIconAction({
            icon,
            hasAlt: false,
            isDragging: this.#isDragging(),
            isRowDragging: this.#rowDrag.isActive(),
            isLocked: this.#isLocked(),
            hasDraft: false
        });
        if (action !== STATE_ICON_ACTION.TOGGLE_VISIBLE) return;
        this.#partEditor.togglePartVisible(id);
        this.sync({ allowScroll: false });
    }

    /**
     * 行のクリックを処理する。押したときの判定は`resolveRowPressAction`（キャンバス移動のツールでは選択のツールへ替えてからふつうのクリック）、
     * 次の選択は`resolveListClickSelection`に任せ、結果を`selection`へ渡すだけ（選択の変化は記録しない）。
     * @param {string} id - 押した行の識別子
     * @param {MouseEvent} event - クリックのイベント
     * @returns {void}
     */
    #handleRowClick(id, event) {
        // 行のドラッグ（または取りやめ）の直後のclickは、クリックとして扱わない
        if (this.#rowDrag.consumeSuppressedClick()) return;
        const action = resolveRowPressAction({
            mode: toPartListRowMode(this.#getMode()),
            isPicking: false,
            isDragging: this.#isDragging(),
            isLocked: this.#isLocked()
        });
        if (action === ROW_PRESS_ACTION.NONE) return;

        const rowIds = listPartRowIds(this.#partEditor.getParts());
        if (!rowIds.includes(id)) return;

        let additive = this.#readCtrlModifier(event);
        let range = event.shiftKey === true;
        if (action === ROW_PRESS_ACTION.SWITCH_AND_SELECT) {
            this.#selectSelectTool();
            // 切り替えの後は修飾キーによらず、ふつうのクリックとして選ぶ
            additive = false;
            range = false;
        }
        const result = resolveListClickSelection({
            rowIds,
            selectedIds: this.#listSelectedRowIds(),
            hitId: id,
            additive,
            range,
            anchorId: this.#selection.getAnchorId()
        });
        this.#selection.setSelectedIds(result.ids);
        this.#selection.setAnchorId(result.anchorId);
        // 表示を先に今の選択へそろえ、予約済みの同期で「選択が変わった」とならないようにする（一覧での選択ではスクロールしない）
        this.sync({ allowScroll: false });
    }

    /**
     * アンカーの行のクリックを処理する。押したときの判定は`resolveRowPressAction`（キャンバス移動のツールでは選択のツールへ替える）。
     * アンカーを1つ選ぶだけで、修飾キーは見ない（パーツの選択は`setSelectedCharacterAnchorId`が外す。選択の変化は記録しない）。
     * @param {string} id - 押したアンカーの行の識別子
     * @param {MouseEvent} _event - クリックのイベント（使わない）
     * @returns {void}
     */
    #handleCharacterAnchorRowClick(id, _event) {
        // 行のドラッグ（または取りやめ）の直後のclickは、クリックとして扱わない
        if (this.#rowDrag.consumeSuppressedClick()) return;
        const action = resolveRowPressAction({
            mode: toPartListRowMode(this.#getMode()),
            isPicking: false,
            isDragging: this.#isDragging(),
            isLocked: this.#isLocked()
        });
        if (action === ROW_PRESS_ACTION.NONE) return;
        if (!this.#characterAnchorEditor.getCharacterAnchors().some((anchor) => anchor.id === id)) return;
        if (action === ROW_PRESS_ACTION.SWITCH_AND_SELECT) {
            this.#selectSelectTool();
        }
        this.#selection.setSelectedCharacterAnchorId(id);
        this.sync({ allowScroll: false });
    }

    /**
     * アンカーの名前の編集の開始を処理する。始めるかは`canStartNameEdit`に任せ、始めるなら表示を今のアンカーにそろえて今の名前で欄を出す。
     * @param {string} id - ダブルクリックされたアンカーの行の識別子
     * @param {MouseEvent} event - ダブルクリックのイベント
     * @returns {void}
     */
    #handleCharacterAnchorNameEditRequest(id, event) {
        const canStart = canStartNameEdit({
            isDragging: this.#isDragging(),
            isLocked: this.#isLocked(),
            hasModifier: this.#readCtrlModifier(event) || event.shiftKey === true
        });
        if (!canStart) return;
        const anchor = this.#characterAnchorEditor.getCharacterAnchors().find((candidate) => candidate.id === id);
        if (!anchor) return;
        this.sync({ allowScroll: false });
        this.#panel.startNameEdit(id, anchor.name);
    }

    /**
     * 名前の編集の開始を処理する。始めるかは`canStartNameEdit`に任せ、始めるなら表示を今のパーツにそろえて欄を出す。
     * @param {string} id - ダブルクリックされた行の識別子
     * @param {MouseEvent} event - ダブルクリックのイベント
     * @returns {void}
     */
    #handleNameEditRequest(id, event) {
        const canStart = canStartNameEdit({
            isDragging: this.#isDragging(),
            isLocked: this.#isLocked(),
            // `Ctrl`・`Shift`を押したままのダブルクリックでは名前の編集に入らない
            hasModifier: this.#readCtrlModifier(event) || event.shiftKey === true
        });
        if (!canStart) return;
        const part = this.#partEditor.getParts().find((candidate) => candidate.id === id);
        if (!part) return;
        this.sync({ allowScroll: false });
        this.#panel.startNameEdit(id, resolvePartDisplayName(part));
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
}
