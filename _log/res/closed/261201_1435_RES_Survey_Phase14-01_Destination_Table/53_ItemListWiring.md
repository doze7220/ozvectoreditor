# `53_ItemListWiring.md`（`./_doc/arch/53_ItemListWiring.md` 1〜18行の項目の行き先）

元の資料: `./_doc/arch/53_ItemListWiring.md`
表が覆う行の範囲: 1〜18行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 53-001 | 1「右のパネルの列の下のパネル（図形の一覧）の配線」 | ItemListWiring.jsの責務（購読・生成・注入と、規則の結果をmodel・パネルへ渡す橋渡しのみ） | 消す:ソース | `js/wiring/ItemListWiring.js` 先頭の責務定義 |  |  |
| 53-002 | 1「（Phase 11-02で新設。Phase 11-03で、」 | 新設・追加・変更のPhase履歴（11-03〜11-05） | 消す:経緯 |  |  |  |
| 53-003 | 1「クラス`ItemListWiring`。」 | クラス名ItemListWiring（流れの参照は3章28.） | 消す:ソース | `js/wiring/ItemListWiring.js` `ItemListWiring`（コード） |  |  |
| 53-004 | 1「判定・計算の規則は持たず、各規則のモジュールへ渡すだけ」 | 判定・計算の規則は持たず、各規則のモジュールへ渡すだけ | 消す:ソース | `js/wiring/ItemListWiring.js` 先頭の責務定義 |  |  |
| 53-005 | 1「Phase 13-01で、パネルの要素を」 | パネルの要素のResizeObserver購読を足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-006 | 1「`ResizeObserver`で購読する（境目のドラッグ」 | パネルの要素をResizeObserverで購読し、見えている高さが変わったとき#requestSyncする（新しく見えた行のサムネイルを描くため） | 消す:ソース | `js/wiring/ItemListWiring.js` `constructor`（コード・コメント） |  |  |
| 53-007 | 1「右のパネルの列の境目のドラッグ中は、」 | 右のパネルの列の境目のドラッグ中はItemListWiringへ注入するisDraggingに含めず、main.jsのKeyboardShortcutsへの注入にだけ加える | 消す:ソース | `js/main.js` `// 7.15.・shortcutActions.isDragging`（コード） |  |  |
| 53-008 | 2「**公開**：コンストラクタ`({ model」 | コンストラクタの引数の一覧 | 消す:ソース | `js/wiring/ItemListWiring.js` `constructor` JSDoc @param |  |  |
| 53-009 | 2「（`compoundPathEditor`はPhase 12-04で足した。」 | compoundPathEditorを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-010 | 2「と`sync({ allowScroll = true } = {})`」 | 公開するのはコンストラクタとsync・isRowDragging・cancelRowDrag・isCompoundToggleAvailable・toggleCompoundのみ（isRowDraggingは押下から閾値以前を含む） | 消す:ソース | `js/wiring/ItemListWiring.js` `ItemListWiring` クラスのJSDoc・`js/wiring/ItemListWiring.js` `isRowDragging` JSDoc |  |  |
| 53-011 | 2「（後ろ2つ・`applyRowDrop`はPhase 11-03。」 | 公開の引数・メソッドを足したPhaseと、applyRowOrderの旧称の記録 | 消す:経緯 |  |  |  |
| 53-012 | 2「フォルダを作るボタンが使う。`itemStateEditor`」 | groupEditorはフォルダを作るボタンが使い、itemStateEditorは目・鍵のアイコンが使う | 消す:ソース | `js/wiring/ItemListWiring.js` `constructor` JSDoc @param groupEditor・itemStateEditor |  |  |
| 53-013 | 2「`main.js`の`// 7.15.`が生成と注入のみを行い」 | main.jsの7.15.が生成と注入のみを行い、起動時にsync()を1回呼ぶ（syncOptionBarTransformGroup()の後・syncCanvasNameDisplay()の前） | 消す:ソース | `js/main.js` `// 7.15.・起動時の同期`（コード・コメント） |  |  |
| 53-014 | 3「**コンストラクタ**：`#lastOpenCanvasId`を初期化」 | コンストラクタの手順（#lastOpenCanvasIdの初期化→ItemListPanelの生成とコールバック・resolveNameEditKeyの注入） | 消す:ソース | `js/wiring/ItemListWiring.js` `constructor`（コード） |  |  |
| 53-015 | 3「（Phase 11-05で第4引数`isOnStateIcon`が付く）」 | onRowPressの第4引数を足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-016 | 3「（後ろ2つはPhase 11-04a）」 | onGroupToggle・onAddGroupを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-017 | 3「（Phase 11-05。`#handleStateIconClick`）」 | onStateIconClickを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-018 | 3「`ItemListRowDrag`の生成（`panel`・`getRows`」 | ItemListRowDragの生成と注入（panel・getRows・getUnitIds・shouldSelectPressedRow・selectRow・canDrop・applyDrop・onDragStart） | 消す:ソース | `js/wiring/ItemListWiring.js` `constructor`（コード） |  |  |
| 53-019 | 3「購読：`model.onChange`・`window`の`resize`」 | 購読（model.onChange・window.resize→#requestSync、canvasLibrary.onChangeでopenCanvasIdが変わったら起点・その行だけの表示の記憶・名前の編集・行のドラッグを捨てる／ロック中なら自分のホバーを消して行のドラッグを取りやめ、displayState.onChangeでパネルを隠したら同様） | 消す:ソース | `js/wiring/ItemListWiring.js` `constructor`（コード・コメント） |  |  |
| 53-020 | 3「記憶を忘れる。Phase 11-05）」 | forgetSoloを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-021 | 4「**`sync({ allowScroll })`の順**：⓪」 | syncの順の⓪（先頭でrowDrag.cancelIfRowsChanged()） | 消す:ソース | `js/wiring/ItemListWiring.js` `sync`（コード） |  |  |
| 53-022 | 4「（Phase 11-03。行の並びがドラッグの控えと違えば」 | cancelIfRowsChangedを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-023 | 4「行の並びがドラッグの控えと違えば取りやめる」 | 行の並びがドラッグの控えと違えば取りやめる | 消す:ソース | `js/wiring/ItemListRowDrag.js` `cancelIfRowsChanged` JSDoc |  |  |
| 53-024 | 4「①`rows = buildItemRows(model.getItems())」 | syncの順の①②（行の組み立ては1回、今の表示の取得） | 消す:ソース | `js/wiring/ItemListWiring.js` `sync` JSDoc・コード |  |  |
| 53-025 | 4「③`insertMark = resolveInsertMark({ selectedCount」 | syncの順の③（resolveInsertMarkとresolveRowViewsを求めpanel.renderへ渡す。空のフォルダだけを選んでいるときも印を出さない。図形はパネルへ渡さない） | 消す:ソース | `js/wiring/ItemListWiring.js` `sync`（コード）・`js/core/InsertTargetRules.js` `resolveInsertMark` JSDoc |  |  |
| 53-026 | 4「④`{ selectedIds, markId, indexes }」 | syncの順の④⑤（resolveRowHighlightで強調を求め、allowScrollが真でhasHighlightChangedならresolveSelectionScrollTopでスクロール） | 消す:ソース | `js/wiring/ItemListWiring.js` `sync` JSDoc・コード |  |  |
| 53-027 | 4「⑥`#drawVisibleThumbnails(rows)`（見えている行を」 | syncの順の⑥（見えている行を余裕4行で求め、フォルダの行は描かず、鍵が違う行だけdrawThumbnailで描き直す） | 消す:ソース | `js/wiring/ItemListWiring.js` `#drawVisibleThumbnails` JSDoc・コード |  |  |
| 53-028 | 5「**非公開メソッド**：`#requestSync`」 | #requestSyncはまだ予約していなければrequestAnimationFrameで1回だけ予約し、getItems()等を呼ばない（1フレームに何回通知が来ても行の組み立ては1回） | 消す:ソース | `js/wiring/ItemListWiring.js` `#requestSync` JSDoc・コード |  |  |
| 53-029 | 5「とともに`rowDrag.press(id, event, canStart)`」 | #handleRowPressはcanStartRowDragの結果とともにrowDrag.press(id, event, canStart)を呼ぶ | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleRowPress` JSDoc・コード |  |  |
| 53-030 | 5「（Phase 11-03。`canStartRowDrag`の結果（Phase 11-05で」 | #handleRowPressを足したPhaseと、isOnStateIconを渡すようにした記録 | 消す:経緯 |  |  |  |
| 53-031 | 5「`hasModifier`は`readCtrlModifier(event) \|\| event.shiftKey`」 | hasModifierはreadCtrlModifier(event)\|\|event.shiftKey | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleRowPress`（コード） |  |  |
| 53-032 | 5「Phase 11-04aで`hasGroups`を渡していたが」 | hasGroupsを渡していたが11-04bでやめたという記録 | 消す:経緯 |  |  |  |
| 53-033 | 5「`#handleStateIconClick(id, icon, event)`（Phase 11-05。」 | #handleStateIconClickを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-034 | 5「→ 行が今あるか（`buildItemRows`）→」 | #handleStateIconClickの手順（rowDrag.consumeSuppressedClick()が真なら終わり→行が今あるか→resolveStateIconAction→toggleVisible/toggleSolo/toggleLocked/none→sync） | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleStateIconClick` JSDoc・コード |  |  |
| 53-035 | 5「（`ItemStateEditor`。1件の編集として記録される）」 | toggleVisible・toggleSolo・toggleLockedはItemStateEditorが1件の編集として記録する | 消す:ソース | `js/edit/ItemStateEditor.js` 先頭の責務定義 |  |  |
| 53-036 | 5「アイコンの行のクリックとして選択を変えない」 | アイコンの押下は選択・描き込む先・ツール・折りたたみ・ホバー・Shift＋クリックの起点に触れず、行のクリックとして選択を変えない | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleStateIconClick` JSDoc |  |  |
| 53-037 | 5「（先頭で`rowDrag.consumeSuppressedClick()`が真なら終わり（行のドラッグ」 | #handleRowClickの先頭で、行のドラッグ・取りやめの直後のclickなら終わる | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleRowClick`（コード・コメント） |  |  |
| 53-038 | 5「→ `resolveRowPressAction` → `none`なら、」 | noneなら、canSetInsertTargetByRowが真のときmodel.setInsertTarget(id)→sync({ allowScroll: false })して終わる（行が今あるかはsetInsertTargetが見る。ホバーの当て直しはしない） | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleRowClick`（コード・コメント） |  |  |
| 53-039 | 5「→ 行が今あるか確かめる → `switchAndSelect`なら」 | 行が今あるか確かめ、switchAndSelectならselectSelectTool()の後に修飾キーを無視する | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleRowClick`（コード・コメント） |  |  |
| 53-040 | 5「（Phase 11-04aで`resolveListClickSelection`から差し替え）」 | resolveRowClickSelectionへ差し替えた記録 | 消す:経緯 |  |  |  |
| 53-041 | 5「→ `model.setSelectionByUser(ids, { groupIds, keepsCollapsed: true })`・起点の更新」 | 選択をmodel.setSelectionByUserへ渡し・起点を更新し・sync({ allowScroll: false })し・その行のホバーを当て直す | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleRowClick`（コード・コメント） |  |  |
| 53-042 | 5「`#handleGroupToggle(id)`（Phase 11-04a。」 | #handleGroupToggleを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-043 | 5「→ `canToggleGroup({ isDragging, isLocked })`が偽なら」 | #handleGroupToggleの手順（先頭でconsumeSuppressedClick→canToggleGroupが偽なら何もしない→フォルダの行ならmodel.setGroupCollapsed→sync。選択に触れない） | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleGroupToggle` JSDoc・コード |  |  |
| 53-044 | 5「`#handleAddGroup()`（Phase 11-04a。」 | #handleAddGroupを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-045 | 5「`resolveFolderButtonAction({ mode: getMode()」 | #handleAddGroupはresolveFolderButtonActionの結果でgroupSelection／addEmptyGroup({selects:true})／addEmptyGroup({selects:false})／何もしない、モード・ツールには触れない | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleAddGroup` JSDoc・コード |  |  |
| 53-046 | 5「ボタンの`blur()`は`ItemListPanel`」 | ボタンのblur()はItemListPanelが行う | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel options.onAddGroup`（typedefのJSDoc「ボタンを`blur()`してから」） |  |  |
| 53-047 | 5「`#handleNameEditRequest`（`canStartNameEdit`が真なら」 | #handleNameEditRequestはcanStartNameEditが真ならsync({ allowScroll: false })の後panel.startNameEditする | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleNameEditRequest` JSDoc・コード |  |  |
| 53-048 | 5「`#handleRowHover`（`resolveRowHover`の結果」 | #handleRowHoverはresolveRowHoverの結果record・set・clearに従い、判定を書かない | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleRowHover` JSDoc |  |  |
| 53-049 | 5「＝押しただけでは消さない）」 | isDraggingはisDragging()\|\|rowDrag.isMoving()で、押しただけ（閾値以前）ではホバーを消さない | 移す:JSDoc | `js/wiring/ItemListWiring.js` `#handleRowHover` |  |  |
| 53-050 | 5「`#clearOwnHover`（`isOwnHover`が真のときだけ」 | #clearOwnHoverはisOwnHoverが真のときだけmodel.clearHovered()し、記録は常にnullへ戻す | 消す:ソース | `js/wiring/ItemListWiring.js` `#clearOwnHover` JSDoc・コード |  |  |
| 53-051 | 6「**複合パスのボタン（Phase 12-04。」 | 複合パスのボタンの節を足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-052 | 7「**見た目の同期**：`sync()`の`panel.render(views)`の後に」 | 見た目の同期は、sync()のpanel.render(views)の後にpanel.renderCompoundButton(#resolveCompoundButtonState())を呼ぶ（model.onChangeの1フレーム1回の同期に乗る） | 消す:ソース | `js/wiring/ItemListWiring.js` `sync`・`js/wiring/ItemListWiring.js` `#resolveCompoundButtonState`（コード） |  |  |
| 53-053 | 7「ドラッグの終わりには描き直されない）」 | ドラッグの終わりには複合パスのボタンが描き直されない | 移す:JSDoc | `js/wiring/ItemListWiring.js` `#resolveCompoundButtonState` |  |  |
| 53-054 | 7「非公開`#resolveCompoundButtonState()`＝`items」 | #resolveCompoundButtonStateはcollectEditableIds・collectCompoundGroupIdsとresolveCompoundButtonStateで{groupId, enabled, pressed}を返す | 消す:ソース | `js/wiring/ItemListWiring.js` `#resolveCompoundButtonState` JSDoc・コード |  |  |
| 53-055 | 7「**見た目なので、ロック中・ドラッグ中・行のドラッグ中は含めない**」 | 見た目なのでロック中・ドラッグ中・行のドラッグ中は含めない | 消す:ソース | `js/wiring/ItemListWiring.js` `#resolveCompoundButtonState` JSDoc |  |  |
| 53-056 | 7「（含めると、ドラッグの終わりに描き直されず」 | ロック中・ドラッグ中を含めない理由（含めると、ドラッグの終わりに描き直されず見た目が古くなる） | 移す:JSDoc | `js/wiring/ItemListWiring.js` `#resolveCompoundButtonState` |  |  |
| 53-057 | 8「**押したとき**：`ItemListPanel`の`onCompoundToggle`」 | 押したときの経路（ItemListPanelのonCompoundToggle→toggleCompound()） | 消す:ソース | `js/wiring/ItemListWiring.js` `constructor`（コード） |  |  |
| 53-058 | 8「上の状態を、非公開`#canToggleCompoundNow(state)`」 | #canToggleCompoundNow(state)（受理の式の1か所）に状態を渡し、真ならcompoundPathEditor.toggle(state.groupId)（1件の編集操作） | 消す:ソース | `js/wiring/ItemListWiring.js` `#canToggleCompoundNow`・`js/wiring/ItemListWiring.js` `toggleCompound` JSDoc |  |  |
| 53-059 | 8「何も切り替えなくても最後に`this.sync({ allowScroll: false })`」 | 何も切り替えなくても最後にsync({ allowScroll: false })を呼ぶ（押した見た目をそろえるため） | 消す:ソース | `js/wiring/ItemListWiring.js` `toggleCompound` JSDoc「表示を今の`model`にそろえる」・コード |  |  |
| 53-060 | 8「判定・計算は規則に任せ、ここは橋渡しだけ」 | 判定・計算は規則に任せ、ここは橋渡しだけ | 消す:ソース | `js/wiring/ItemListWiring.js` 先頭の責務定義 |  |  |
| 53-061 | 9「**メニューからの呼び出し**：公開`isCompoundToggleAvailable()`」 | isCompoundToggleAvailable()は今toggleCompound()が切り替えを行うかを返す照会（状態を変えない） | 消す:ソース | `js/wiring/ItemListWiring.js` `isCompoundToggleAvailable` JSDoc |  |  |
| 53-062 | 9「`toggleCompound()`はボタンのクリックの処理そのもの」 | toggleCompound()はボタンのクリックの処理そのもの（切り替えてよいかは#canToggleCompoundNow、真ならcompoundPathEditor.toggle、最後にsync） | 消す:ソース | `js/wiring/ItemListWiring.js` `toggleCompound` JSDoc |  |  |
| 53-063 | 9「呼ぶのは`main.js`だけで、メニューへは関数にくるんで注入する」 | 呼ぶのはmain.jsだけで、メニューへは関数にくるんで注入する（照会はcanToggleCompound、押したときはcommands.toggleCompound。MenuBarWiringはItemListWiringのインスタンスを受けない） | 消す:ソース | `js/wiring/ItemListWiring.js` `isCompoundToggleAvailable` JSDoc・`js/main.js` `canToggleCompound・commands.toggleCompound`（コード） |  |  |
| 53-064 | 9「メニューの「複合パス」の押せる/押せないにこの受理の式が」 | メニューの「複合パス」の押せる/押せないに受理の式が使われるため、読み込み中・キャンバスの切り替え中は押せない見た目になる（ボタンの見た目にはロック中・ドラッグ中を含めない） | 移す:JSDoc | `js/wiring/ItemListWiring.js` `isCompoundToggleAvailable` |  |  |
| 53-065 | 10「**import**：`core/CompoundPathRules`の」 | 複合パス関連のimport（collectCompoundGroupIds・canToggleCompound・resolveCompoundButtonState・collectEditableIds） | 消す:ソース | `js/wiring/ItemListWiring.js` import（コード） |  |  |
| 53-066 | 10「`collectEditableIds`を足した」 | 複合パス関連のimportを足した記録 | 消す:経緯 |  |  |  |
| 53-067 | 10「テストは置かない（DOMの取得と配線。」 | 配線（DOMの取得と購読）にはテストを置かない | 消す:重なる | A3-3300 | 53_ItemListWiring.md:18 |  |
| 53-068 | 10「判定は`test/core/GroupCommandRules.compound.test.js`」 | 複合パスの判定は規則のテスト（GroupCommandRules.compound.test.js・CompoundPath.flow.test.js）で確かめている | 消す:ソース | `test/core/GroupCommandRules.compound.test.js`・`test/edit/CompoundPath.flow.test.js` 先頭の責務定義 |  |  |
| 53-069 | 11「保存・履歴・作業データ・書き出しに入れない）**」 | 履歴・作業データ・書き出しに入れない | 移す:JSDoc | `js/wiring/ItemListWiring.js` `ItemListWiring`（クラス） |  |  |
| 53-070 | 11「選択集合の写しは持たない」 | 選択集合の写しは持たない（選択の持ち主はVectorModel） | 消す:重なる | A2-1021 | PROJECT_ARCHITECTURE.md:523・50_ListScrollRules.md:4 |  |
| 53-071 | 12「**import**：`core/ItemListRules`」 | import一覧（core/の各規則・palette/ItemListPanel・wiring/ItemListRowDrag） | 消す:ソース | `js/wiring/ItemListWiring.js` import（コード） |  |  |
| 53-072 | 12「（Phase 11-05で`STATE_ICON_ACTION`」 | STATE_ICON_ACTION・resolveStateIconActionのimportを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-073 | 12「（`resolveSelectedUnitIds`。Phase 11-04b）」 | resolveSelectedUnitIdsのimportを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-074 | 12「（`canMoveItems`。Phase 11-04b）」 | canMoveItemsのimportを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-075 | 12「（`resolveFolderButtonAction`・`FOLDER_BUTTON_ACTION`。Phase 11-04a）」 | resolveFolderButtonAction・FOLDER_BUTTON_ACTIONのimportを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-076 | 12「（`wiring/`内のimportは今回が初めて）」 | wiring/内のimportは初めてという記録 | 消す:経緯 |  |  |  |
| 53-077 | 12「`edit/CompoundPathEditor`（Phase 12-04）」 | CompoundPathEditorを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-078 | 12「は型の参照だけで、インスタンスは注入で受け取る。」 | edit/の各クラス・VectorModelは型の参照だけでインスタンスは注入で受け取り、io/はimportしない | 消す:ソース | `js/wiring/ItemListWiring.js` import・各フィールドのJSDoc（コード） |  |  |
| 53-079 | 13「**注入するもの（`main.js`）**：`shapeExtentReader`は」 | 注入する値（shapeExtentReaderは4.で生成した同じインスタンス、getMode・isDraggingはinputTracker、isPickingはstyleEyedropper、selectSelectToolはselectTool(OperationMode.SELECT)、readCtrlModifierはhasCtrlModifier、itemRenameEditor・groupEditor・itemStateEditorの生成） | 消す:ソース | `js/main.js` `// 7.15.`（コード・コメント） |  |  |
| 53-080 | 13「（生成は2か所のまま）」 | shapeExtentReaderの生成が2か所のままという比較 | 消す:経緯 |  |  |  |
| 53-081 | 13「（Phase 11-03で`applyRowOrder`。」 | applyRowDropの旧称と場所を渡す形にした記録 | 消す:経緯 |  |  |  |
| 53-082 | 13「`applyRowDrop`＝`(ids, place) => shapeOrderEditor.moveTo(ids, place)`」 | applyRowDropは(ids, place) => shapeOrderEditor.moveTo(ids, place) | 消す:ソース | `js/main.js` `// 7.15. applyRowDrop`（コード・コメント） |  |  |
| 53-083 | 13「`groupEditor`（`// 7.8.`で生成済みのインスタンス。」 | groupEditorは7.8.で生成済みのインスタンス（Phase 11-04aの記録つき） | 消す:経緯 |  |  |  |
| 53-084 | 13「`itemStateEditor`（`// 7.15.`で`new ItemStateEditor」 | itemStateEditorは7.15.でnew ItemStateEditor({ model, editRecorder: historyManager })を作って渡す（Phase 11-05の記録つき） | 消す:経緯 |  |  |  |
| 53-085 | 13「`main.js`はさらに`isDragging: () => inputTracker.isDragging()」 | main.jsはisDragging・isCancelableDrag・cancelをKeyboardShortcutsへ注入する | 消す:ソース | `js/main.js` `shortcutActions`（コード・コメント） | 07_KeyboardShortcuts.md:17 |  |
| 53-086 | 14「**知らないこと**：判定・計算（行の並び・見た目」 | 判定・計算は各規則・各クラス（ItemRowRules・ItemListRules・GroupCommandRules・ListDragRules・ItemListRowDrag・InsertTargetRules・VectorModel・ListSelectionRules・ListScrollRules・ThumbnailRules・ThumbnailRenderer・ItemRenameEditor・GroupEditor・ItemStateEditor・SoloVisibilityRules・ItemStateRules）が持ち、DOMの更新の中身・図形種別・履歴は知らない | 消す:ソース | `js/wiring/ItemListWiring.js` 先頭の責務定義・各メソッドのJSDoc・各ファイルの先頭の責務定義 |  |  |
| 53-087 | 14「選択・描き込む先の変化は記録しない」 | 選択・描き込む先の変化は記録しない（beginEditを呼ばない） | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleRowClick` JSDoc「選択の変化は記録しない」 |  |  |
| 53-088 | 14「行のドラッグの記録は`applyRowDrop`」 | 行のドラッグの記録はapplyRowDrop（ShapeOrderEditor.moveTo）の側 | 消す:ソース | `js/wiring/ItemListWiring.js` `constructor` JSDoc @param applyRowDrop（記録つきの編集操作） |  |  |
| 53-089 | 14「入れられる場所かどうかの計算は`ItemPlaceRules`」 | 入れられる場所かどうかの計算はItemPlaceRules | 消す:ソース | `js/core/ItemPlaceRules.js` 先頭の責務定義 |  |  |
| 53-090 | 14「ドラッグの控え・座標を持たない」 | ドラッグの控え・座標を持たない（ItemListRowDragが持つ） | 消す:ソース | `js/wiring/ItemListRowDrag.js` 先頭の責務定義 |  |  |
| 53-091 | 15「**使う側**：`main.js`だけ」 | 使う側はmain.jsだけ（起動時のsync()、KeyboardShortcutsの注入、メニューへ注入する関数のために保持する） | 消す:ソース | `js/main.js` `// 7.15.・itemListWiring`（コード） |  |  |
| 53-092 | 15「`js/`の他のフォルダは`wiring/`をimportしない」 | js/の他のフォルダはwiring/をimportしない | 消す:重なる | A1-1198 | PROJECT_ARCHITECTURE.md:385 |  |
| 53-093 | 16「**置き場所の理由**：購読の登録」 | 購読の登録・DOMの取得・規則の結果の受け渡しを持つため、core/にもpalette/にもedit/にも置けず、wiring/に置いた理由 | 移す:先頭 | `js/wiring/ItemListWiring.js` |  |  |
| 53-094 | 17「**注意**：(a) `sync({ allowScroll: false })`を」 | sync({ allowScroll: false })を行を押した後・名前の編集の開始の前に呼ぶ理由（表示が先に今の選択へそろい、予約済みの同期で「選択が変わった」にならず、スクロールしないため） | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleRowClick`（コメント）・`js/wiring/ItemListWiring.js` `#handleNameEditRequest` JSDoc |  |  |
| 53-095 | 17「(b) 切り替え（`switchAndSelect`）の`setMode`が」 | 切り替えのsetModeがホバーを消すため、行を押した後にホバーを当て直す | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleRowClick`（コメント） |  |  |
| 53-096 | 17「(c) 行の要素を作り直さないことが、」 | 行の要素を作り直さないことが、ダブルクリック（2回のクリックの間に同期が走る）が成り立つ前提 | 移す:JSDoc | `js/palette/ItemListPanel.js` `render` |  |  |
| 53-097 | 17「(d) `isDragging()`は左ドラッグとパンの両方で真に」 | isDragging()は左ドラッグとパンの両方で真になり、パン中も行の押下・ホバー・編集の開始を受け付けない | 消す:ソース | `js/wiring/ItemListWiring.js` `constructor` JSDoc @param isDragging・コード |  |  |
| 53-098 | 17「(e) 名前の確定（`onNameCommit`）は」 | 名前の確定（onNameCommit）はisDragging()もロック中も見ない（打った名前を失わないため） | 移す:JSDoc | `js/wiring/ItemListWiring.js` `constructor` |  |  |
| 53-099 | 17「(f) `sync`のスクロール対象は、」 | syncのスクロール対象は、選択が1つ以上なら選ばれている行、無ければ印の行 | 消す:ソース | `js/wiring/ItemListWiring.js` `sync`（コード・コメント） |  |  |
| 53-100 | 17「（Phase 11-03）」 | スクロール対象を足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-101 | 17「(h) （Phase 11-04a）三角は」 | 三角はcanToggleGroupが偽（ロック中・キャンバスのドラッグ中）なら何もしない | 消す:ソース | `js/core/ItemListRules.js` `canToggleGroup` JSDoc・`js/wiring/ItemListWiring.js` `#handleGroupToggle` |  |  |
| 53-102 | 17「（Phase 11-04a）三角は」 | 三角の挙動を足したPhaseの記録 | 消す:経緯 |  |  |  |
| 53-103 | 17「（Phase 11-04b）フォルダのある絵でも行のドラッグ」 | Phase 11-04bでフォルダのある絵でも行のドラッグを始めるようにした記録 | 消す:経緯 |  |  |  |
| 53-104 | 17「三角の上から押して動かしても行のドラッグになる」 | 三角の上から押して動かしても行のドラッグになり、動かさずに離せば開閉する | 移す:JSDoc | `js/palette/ItemListPanel.js` `ItemListPanelOptions` の `onRowPress` |  |  |
| 53-105 | 17「図形を描くツールでフォルダの行を押すと、」 | 図形を描くツールでフォルダの行を押すと、そのフォルダの{inside, フォルダのid}が描き込む先になる（setInsertTarget） | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleRowClick`（コメント「行（図形もフォルダも）のクリックは描き込む先の指定」） |  |  |
| 53-106 | 17「Phase 11-04aは何も起きなかった」 | Phase 11-04aではフォルダの行を押しても何も起きなかったという記録 | 消す:経緯 |  |  |  |
| 53-107 | 17「(i) （Phase 11-05）一覧のホバー」 | Phase 11-05の注意の項（記録） | 消す:経緯 |  |  |  |
| 53-108 | 17「ロックされた図形の行では」 | 一覧のホバーは、ロックされた図形の行では出る（#handleRowHoverのqueryExistsはgetShapes()＝全部で引く。キャンバスの上では強調されない）。隠れている図形は描かれないため出ない | 移す:JSDoc | `js/wiring/ItemListWiring.js` `#handleRowHover` |  |  |
| 53-109 | 17「アイコンの押下は、描くツールでも・」 | アイコンの押下は、描くツールでも直線を引いている途中以外なら押せ、描き込む先の印は変わらない | 消す:ソース | `js/core/ItemListRules.js` `resolveStateIconAction` JSDoc・`js/wiring/ItemListWiring.js` `#handleStateIconClick` JSDoc |  |  |
| 53-110 | 17「(g) 行のドラッグは作成途中の図形・」 | 行のドラッグは作成途中の図形・InputTrackerに触れず（setModeを呼ばない）、描くツール・キャンバス移動・スポイト待ち受け中のドラッグではselectRowを呼ばない | 消す:ソース | `js/wiring/ItemListRowDrag.js` 先頭の責務定義・`js/core/ItemListRules.js` `shouldSelectPressedRow` JSDoc |  |  |
| 53-111 | 17「`isRowDragging()`は閾値以前の押下中も真で、」 | isRowDragging()は閾値以前の押下中も真で、Escで取りやめるとその後のclickは無視される | 消す:ソース | `js/wiring/ItemListWiring.js` `isRowDragging`・`js/wiring/ItemListWiring.js` `cancelRowDrag` JSDoc |  |  |
| 53-112 | 18「なし（DOMの取得と購読の配線。」 | ItemListWiringのテストは置かない（DOMの取得と購読の配線） | 消す:重なる | A3-3300 | 53_ItemListWiring.md:10 |  |
| 53-113 | 18「Phase 11-03の行のドラッグ・描き込む先の橋渡しも同じ」 | Phase 11-03の橋渡しもテストが無いという記録 | 消す:経緯 |  |  |  |
| 53-114 | 18「判定は規則のファイルに出してあり、」 | 判定は規則のファイルに出してある | 消す:ソース | `js/wiring/ItemListWiring.js` 先頭の責務定義 |  |  |
| 53-115 | 18「テストプレイで確かめる」 | テストプレイで確かめるという確認の状況 | 消す:経緯 |  |  |  |
| 53-116 | 17「ロックされた図形の行では今までどおり出る」 | 「今までどおり」（過去との比較を示す語） | 消す:経緯 |  |  |  |
| 53-117 | 11「持つ値（すべて一時的。保存」 | 持つ値はすべて一時的で保存しない。持つのは起点・自分が出したホバーのid・最後に見たopenCanvasId・同期の予約・サムネイルの鍵（WeakMap） | 消す:ソース | `js/wiring/ItemListWiring.js` `ItemListWiring` クラスのJSDoc・各フィールドのJSDoc |  |  |
