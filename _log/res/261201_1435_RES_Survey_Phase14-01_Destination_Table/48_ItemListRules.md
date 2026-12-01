# `48_ItemListRules.md`（`./_doc/arch/48_ItemListRules.md` 1〜19行の項目の行き先）

元の資料: `./_doc/arch/48_ItemListRules.md`
表が覆う行の範囲: 1〜19行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 48-001 | 1「図形の一覧の行の操作（押す」 | ItemListRules.js の責務（行の操作の判定を状態を持たない関数として提供する） | 消す:ソース | `js/core/ItemListRules.js` 先頭の責務定義 |  |  |
| 48-002 | 1「（Phase 11-02で新設。」 | 新設・追加・変更のPhase履歴（11-02〜11-05の追加・移動・削除の記録） | 消す:経緯 |  |  |  |
| 48-003 | 2「**公開**：」 | 公開する定数・関数の一覧 | 消す:ソース | `js/core/ItemListRules.js` export（コード） |  |  |
| 48-004 | 2「（後ろ3つはPhase 11-03）」 | 各公開名を足したPhaseの記録 | 消す:経緯 |  |  |  |
| 48-005 | 2「Phase 11-04aで`buildItemRows`とtypedef」 | buildItemRowsとItemRowをItemRowRulesへ移し、行の並びを作らなくなったという移動の記録 | 消す:経緯 |  |  |  |
| 48-006 | 3「Phase 11-04aで`ItemRowRules`へ移した」 | buildItemRowsを移した記録（見出し） | 消す:経緯 |  |  |  |
| 48-007 | 3「行の並びは`core/ItemRowRules.buildItemRows`」 | 行の並びはItemRowRules.buildItemRows（フォルダも行にし、折りたたんだフォルダの中身は行にしない） | 消す:ソース | `js/core/ItemRowRules.js` `buildItemRows` JSDoc |  |  |
| 48-008 | 3「この規則は行の並びを作らず」 | この規則は行の並びを作らず、渡された行のidと状態だけで判定する | 消す:ソース | `js/core/ItemListRules.js` 先頭の責務定義（行の並びは`ItemRowRules`）・各関数の引数（コード） |  |  |
| 48-009 | 4「resolveRowPressAction({ mode, isPicking」 | resolveRowPressActionの引数の並び | 消す:ソース | `js/core/ItemListRules.js` `resolveRowPressAction` JSDoc @param（コード） |  |  |
| 48-010 | 4「行を押したときの動作`ROW_PRESS_ACTION`」 | 動作の値は none・select・switchAndSelect（凍結） | 消す:ソース | `js/core/ItemListRules.js` `ROW_PRESS_ACTION`（コード） |  |  |
| 48-011 | 4「上から、ロック中または`isDragging`なら」 | 判定の順（ロック中・isDragging→none、isPicking→switchAndSelect、選択・頂点の選択→select、キャンバス移動→switchAndSelect、それ以外→none） | 消す:ソース | `js/core/ItemListRules.js` `resolveRowPressAction`（コード） |  |  |
| 48-012 | 4「`switchAndSelect`は呼び出し側が」 | switchAndSelectは選択ツールへ切り替えてから修飾キーによらずふつうのクリックとして選ぶ | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleRowClick`（コード・コメント「切り替えの後は修飾キーによらず、ふつうのクリックとして選ぶ」） |  |  |
| 48-013 | 4「`none`は何もしない（ツール・選択・」 | noneはこの規則の結果として何もしない（ツール・選択・引いている途中の線に触れない） | 移す:JSDoc | `js/core/ItemListRules.js` `ROW_PRESS_ACTION` |  |  |
| 48-014 | 5「**`isListLocked({ loading, busy })`**」 | isListLockedの引数と、loadingまたはbusyが真ならロック中 | 消す:ソース | `js/core/ItemListRules.js` `isListLocked` JSDoc |  |  |
| 48-015 | 5「`loading`は起動時だけ真で」 | loadingは起動時だけ真・キャンバスの切り替え中はbusyが真・名前の変更や削除の間もbusyで操作を受け付けない・切り替えと区別する照会は無い | 移す:JSDoc | `js/core/ItemListRules.js` `isListLocked` |  |  |
| 48-016 | 5「`core/MenuItemRules`も`isListLocked`をimport」 | MenuItemRulesもisListLockedをimportし、メニューのインポート・出力（JS）の項目の判定とisCanvasManageLockedに使う | 消す:ソース | `js/core/MenuItemRules.js` `isCanvasManageLocked` JSDoc・import（コード） | 74_MenuItemRules.md:8 |  |
| 48-017 | 5「渡すのは`canvasFileOperations.getState()`」 | メニュー側へ渡すのはcanvasFileOperations.getState()のloading・busyで、このbusyはファイル操作の処理中も真になる | 消す:ソース | `js/edit/CanvasFileOperations.js` `getState()の戻り値のtypedef`（`busy`のJSDoc） |  |  |
| 48-018 | 6「resolveRowHover({ id, hoveredRowId」 | resolveRowHoverの引数の並び | 消す:ソース | `js/core/ItemListRules.js` `resolveRowHover` JSDoc @param |  |  |
| 48-019 | 6「行へのカーソルの動きに対するホバーの扱い」 | ホバーの扱いの値は none・record・set・clear（凍結） | 消す:ソース | `js/core/ItemListRules.js` `ROW_HOVER_ACTION`（コード） |  |  |
| 48-020 | 6「上から、`id`が`null`なら`clear`」 | 判定の順（idがnull→clear、記録とモデルのホバーと同じ→none、isDraggingかロック中→clear、モデルのホバーと同じ→record、図形が今あれば→set、なければclear） | 消す:ソース | `js/core/ItemListRules.js` `resolveRowHover`（コード） |  |  |
| 48-021 | 6「`queryLocked()`・`queryExists(id)`は照会の関数」 | queryLocked・queryExistsは照会の関数で、その行まで進んだときだけ呼ぶ（isDraggingが真ならqueryLockedも呼ばない） | 消す:ソース | `js/core/ItemListRules.js` `resolveRowHover` JSDoc・コード |  |  |
| 48-022 | 6「`record`があるのは、」 | recordがある理由（カーソルがキャンバスの外へ出てもホバーが消えないため、キャンバスで出たホバーの図形の行に最初に乗ることがあり、その行から外れたときにも消えるようにする） | 移す:JSDoc | `js/core/ItemListRules.js` `ROW_HOVER_ACTION` |  |  |
| 48-023 | 7「**`isOwnHover(hoveredRowId, hoveredId)`**」 | isOwnHoverは一覧が出したホバーかの判定で、キャンバス側が出したホバーを消さないために使う | 消す:ソース | `js/core/ItemListRules.js` `isOwnHover` JSDoc・`js/wiring/ItemListWiring.js` `#clearOwnHover` JSDoc |  |  |
| 48-024 | 8「**`canStartNameEdit({ isDragging」 | canStartNameEditの引数と式（ドラッグ中・ロック中・修飾キーなしのときだけ始める） | 消す:ソース | `js/core/ItemListRules.js` `canStartNameEdit` JSDoc（コード） |  |  |
| 48-025 | 8「`Ctrl`・`Shift`を押したままのダブルクリックでは始めない」 | Ctrl・Shiftを押したままのダブルクリックでは始めない | 消す:ソース | `js/core/ItemListRules.js` `canStartNameEdit` JSDoc @param hasModifier（コード） |  |  |
| 48-026 | 8「（2回のクリックが追加・解除／範囲選択の操作であるため」 | 修飾キー付きのダブルクリックで始めない理由（2回のクリックが追加・解除／範囲選択の操作であるため） | 移す:JSDoc | `js/core/ItemListRules.js` `canStartNameEdit` |  |  |
| 48-027 | 8「計画での判断」 | 判断の出どころを述べる語（計画での判断） | 消す:経緯 |  |  |  |
| 48-028 | 8「操作モードは見ない（どのツールでもできる）」 | 名前の編集は操作モードを見ない（どのツールでもできる） | 消す:ソース | `js/core/ItemListRules.js` `canStartNameEdit`（コード。引数に`mode`が無い） |  |  |
| 48-029 | 9「**`resolveNameEditKey(key, isComposing)`**」 | 名前の欄のキーの対応（変換中はnull・Enterはcommit・Escapeはcancel・それ以外はnull） | 消す:ソース | `js/core/ItemListRules.js` `resolveNameEditKey` JSDoc |  |  |
| 48-030 | 9「`ItemListPanel`へコールバックとして注入される」 | resolveNameEditKeyはItemListPanelへ注入され、パネルはEnter・Escapeの意味を知らない | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel options.resolveNameEditKey`（typedefのJSDoc） |  |  |
| 48-031 | 10「**`canSetInsertTargetByRow({ mode」 | canSetInsertTargetByRowの引数と式（作成モードで、スポイト待ち受け中・ドラッグ中・ロック中でないときだけ真） | 消す:ソース | `js/core/ItemListRules.js` `canSetInsertTargetByRow` JSDoc（コード） |  |  |
| 48-032 | 10「（Phase 11-03）：描くツール」 | canSetInsertTargetByRowを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 48-033 | 10「描き込む先を変えてよいか。」 | 描くツール（作成モード）で行を押したとき、描き込む先を変えてよいか | 消す:ソース | `js/core/ItemListRules.js` `canSetInsertTargetByRow` JSDoc |  |  |
| 48-034 | 10「`resolveRowPressAction`は既存のテストが」 | resolveRowPressActionを変えなかった事情（既存のテストが作成モード＝noneを確かめているため） | 消す:経緯 |  |  |  |
| 48-035 | 10「`ItemListWiring.#handleRowClick`が`none`のときだけ」 | ItemListWiring.#handleRowClickがnoneのときだけこの判定を見て、真ならmodel.setInsertTarget(id)を呼ぶ | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleRowClick`（コード・コメント） |  |  |
| 48-036 | 10「（決まるのは行のクリック＝離したとき」 | 描き込む先が決まるのは行のクリック（離したとき）で、Ctrl・Shiftは読まない | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleRowClick`・`js/core/ItemListRules.js` `canSetInsertTargetByRow`の引数（コード） |  |  |
| 48-037 | 11「**`canStartRowDrag({ button,」 | canStartRowDragの引数と、始める条件（左ボタン・修飾キーなし・編集中の行でない・キャンバスのドラッグ/パン中でない・ロック中でない・アイコンの上でない） | 消す:ソース | `js/core/ItemListRules.js` `canStartRowDrag` JSDoc |  |  |
| 48-038 | 11「（Phase 11-03。Phase 11-04aで足した」 | canStartRowDragを足したPhaseと、hasGroupsを足して消した記録 | 消す:経緯 |  |  |  |
| 48-039 | 11「Phase 11-05で、省ける`isOnStateIcon`を足した」 | isOnStateIconを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 48-040 | 11「押したのが目・鍵のアイコンの上なら始めない」 | 押したのが目・鍵のアイコンの上ならドラッグを始めない（isOnStateIcon） | 消す:ソース | `js/core/ItemListRules.js` `canStartRowDrag` JSDoc @param isOnStateIcon |  |  |
| 48-041 | 11「行のドラッグ（出し入れ・並べ替え）を始めてよいか。」 | 行のドラッグ（出し入れ・並べ替え）を始めてよいか、各条件の意味 | 消す:ソース | `js/core/ItemListRules.js` `canStartRowDrag` JSDoc |  |  |
| 48-042 | 11「**フォルダのある絵でも始める**」 | canStartRowDragはフォルダのある絵でも行のドラッグを始める | 移す:JSDoc | `js/core/ItemListRules.js` `canStartRowDrag` |  |  |
| 48-043 | 11「（行はフォルダの行を含み、動かすもの・ドロップ位置・線は」 | 行はフォルダの行を含み、動かすもの・ドロップ位置・線はListDragRules、入れる・動かす計算はItemPlaceRulesが持つ | 消す:ソース | `js/core/ListDragRules.js`・`js/core/ItemPlaceRules.js` 先頭の責務定義 |  |  |
| 48-044 | 11「呼び出し側`#handleRowPress`は`hasGroups`を渡さない」 | 呼び出し側がhasGroupsを渡さなくなった記録 | 消す:経緯 |  |  |  |
| 48-045 | 11「**操作モードは見ない**（描くツール・`H`」 | canStartRowDragは操作モードを見ない | 消す:ソース | `js/core/ItemListRules.js` `canStartRowDrag` JSDoc「操作モードは見ない」 |  |  |
| 48-046 | 12「**`shouldSelectPressedRow({ mode」 | shouldSelectPressedRowの引数 | 消す:ソース | `js/core/ItemListRules.js` `shouldSelectPressedRow` JSDoc @param |  |  |
| 48-047 | 12「（Phase 11-03。Phase 11-04bで`isSelected`」 | shouldSelectPressedRowを足したPhaseと、isSelectedの意味を変えた記録 | 消す:経緯 |  |  |  |
| 48-048 | 12「押した行のidが選んでいるまとまり（図形またはフォルダ）にあるか」 | isSelectedの意味（押した行のidが選んでいるまとまりにあるか） | 消す:ソース | `js/core/ItemListRules.js` `shouldSelectPressedRow` JSDoc @param isSelected |  |  |
| 48-049 | 12「コードは変えていない）」 | isSelectedの意味を変えたがコードは変えていないという記録 | 消す:経緯 |  |  |  |
| 48-050 | 12「行のドラッグが始まったとき、押した行を選ぶか。」 | 選択・頂点の選択モードで、スポイトの待ち受け中でなく、押した行が選んでいるまとまりに無いときだけ選ぶ | 消す:ソース | `js/core/ItemListRules.js` `shouldSelectPressedRow` JSDoc |  |  |
| 48-051 | 12「選んでいるフォルダの中の行は、まとまりの1つ」 | 選んでいるフォルダの中の行はまとまりの1つではないため真になり、その行だけが選ばれる | 移す:JSDoc | `js/core/ItemListRules.js` `shouldSelectPressedRow` |  |  |
| 48-052 | 12「`ItemListWiring`が`isSelected`へ渡す値は」 | ItemListWiringがisSelectedへ渡す値は選んでいるまとまりのidに押した行のidがあるか | 消す:ソース | `js/wiring/ItemListWiring.js` `constructor`のshouldSelectPressedRowの注入（コード） |  |  |
| 48-053 | 13「**`canToggleGroup({ isDragging, isLocked })`**」 | canToggleGroupの引数と式（ドラッグ中でなく、ロック中でないとき真） | 消す:ソース | `js/core/ItemListRules.js` `canToggleGroup` JSDoc（コード） |  |  |
| 48-054 | 13「（Phase 11-04a）：フォルダの行の三角」 | canToggleGroupを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 48-055 | 13「選択・操作モードは見ない（どのツールでもできる）」 | canToggleGroupは選択・操作モードを見ない | 消す:ソース | `js/core/ItemListRules.js` `canToggleGroup` JSDoc |  |  |
| 48-056 | 13「呼び出し側`ItemListWiring.#handleGroupToggle`が」 | 呼び出し側#handleGroupToggleが真のときだけmodel.setGroupCollapsedを呼ぶ | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleGroupToggle` JSDoc・コード |  |  |
| 48-057 | 14「**`resolveStateIconAction({ icon,」 | resolveStateIconActionの引数 | 消す:ソース | `js/core/ItemListRules.js` `resolveStateIconAction` JSDoc @param |  |  |
| 48-058 | 14「（Phase 11-05。目・鍵のアイコンを押した」 | resolveStateIconActionを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 48-059 | 14「戻り値は`STATE_ICON_ACTION`」 | 戻り値STATE_ICON_ACTIONとiconのSTATE_ICONの値（凍結） | 消す:ソース | `js/core/ItemListRules.js` `STATE_ICON_ACTION`・`js/core/ItemListRules.js` `STATE_ICON`（コード） |  |  |
| 48-060 | 14「`isDragging`（キャンバスの左ドラッグ・パン）」 | isDragging・isRowDragging・isLocked・hasDraftのどれかが真ならNONE | 消す:ソース | `js/core/ItemListRules.js` `resolveStateIconAction` JSDoc @param・コード |  |  |
| 48-061 | 14「**アイテムの`locked`とは別**」 | isLocked（一覧のロック中）はアイテムのlockedとは別のもの | 移す:JSDoc | `js/core/ItemListRules.js` `resolveStateIconAction` |  |  |
| 48-062 | 14「`icon`が`VISIBLE`なら`hasAlt`で`SOLO`」 | 目はAltならSOLO・なければTOGGLE_VISIBLE、鍵はAltによらずTOGGLE_LOCK、未知のiconはNONE | 消す:ソース | `js/core/ItemListRules.js` `resolveStateIconAction` JSDoc・コード |  |  |
| 48-063 | 14「**操作モード・選択は見ない**」 | resolveStateIconActionは操作モード・選択を見ない（描くツールでも押せる） | 消す:ソース | `js/core/ItemListRules.js` `resolveStateIconAction` JSDoc |  |  |
| 48-064 | 14「呼び出し側`ItemListWiring.#handleStateIconClick`が」 | 呼び出し側#handleStateIconClickが結果でItemStateEditorのtoggleVisible・toggleSolo・toggleLockedを呼ぶ | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleStateIconClick` JSDoc・コード |  |  |
| 48-065 | 15「**読むもの**：渡された値だけ」 | 規則は渡された値だけを読む（mode・フラグ・照会の関数） | 消す:ソース | `js/core/ItemListRules.js` 先頭の責務定義・引数（コード） |  |  |
| 48-066 | 15「importは`core/InputModes`（`OperationMode`）のみ」 | importはInputModesのOperationModeのみ | 消す:ソース | `js/core/ItemListRules.js` 先頭の責務定義・import（コード） |  |  |
| 48-067 | 15「（Phase 11-04aで`core/ItemTreeRules`」 | ItemTreeRulesのimportをなくした記録 | 消す:経緯 |  |  |  |
| 48-068 | 16「**知らないこと**：DOM・`VectorModel`」 | DOM・VectorModel・InputTracker・CanvasLibrary・図形のプロパティ・図形種別を知らず、状態を持たない | 消す:ソース | `js/core/ItemListRules.js` 先頭の責務定義・import（コード） |  |  |
| 48-069 | 17「**使う側**：`wiring/ItemListWiring`と`core/MenuItemRules`」 | 使う側はItemListWiringとMenuItemRules（MenuItemRulesはisListLockedをisCanvasManageLockedとインポート・出力（JS）の項目の判定に使う） | 消す:ソース | `js/wiring/ItemListWiring.js`・`js/core/MenuItemRules.js` import（コード） | 74_MenuItemRules.md:8 |  |
| 48-070 | 17「`wiring/ItemListWiring`の使い方は次のとおり」 | ItemListWiringでの各関数の呼び出し先（resolveNameEditKeyの注入・canToggleGroupは#handleGroupToggle・canStartRowDragは#handleRowPress・shouldSelectPressedRowはItemListRowDragへの注入・canSetInsertTargetByRowは#handleRowClick） | 消す:ソース | `js/wiring/ItemListWiring.js` 各メソッド・constructor（コード） |  |  |
| 48-071 | 17「Phase 11-05：`resolveStateIconAction`は」 | アイコン関連の呼び出しを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 48-072 | 18「**置き場所の理由**：」 | 行の操作の判定をwiring/にもpalette/にも置けず、node --testで確かめるため、状態を持たない関数としてcore/に置いた理由 | 移す:先頭 | `js/core/ItemListRules.js` |  |  |
| 48-073 | 19「**テスト**：`test/core/ItemListRules.test.js」 | ItemListRules.test.jsが規則を確かめている | 消す:ソース | `test/core/ItemListRules.test.js` 先頭の責務定義 | 16_test.md:247 |  |
| 48-074 | 19「（41件。Phase 11-05で」 | テストの件数と、Phase別の増減の記録 | 消す:経緯 |  |  |  |
