# PROJECT_ARCHITECTURE.md 表（3章 28.図形の一覧（後半）・29.頂点の追加と削除）

* 元の資料：`./PROJECT_ARCHITECTURE.md`
* 表が覆う行の範囲：1042〜1067行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| A3-5001 | 1042「**フォルダの行・折りたたみ・選択・作るボタン**」 | フォルダの行・折りたたみ・選択・作るボタンの節の見出し（節の題） | 保留 | 資料そのものの構成（節の題）。書き直し後の資料に節を残すか・題をどうするかで決まる |  |  |
| A3-5002 | 1042「（Phase 11-04a。2章「選んでいる」 | 節の見出しに付いたPhase番号 | 消す:経緯 |  |  |  |
| A3-5003 | 1043「行の並び**：`ItemRowRules」 | `buildItemRows(items)`が見えている行だけを上から返す（上が前面。フォルダは行→中身の行。折りたたんだフォルダの中身は行にしない。1回の再帰で作り、引数を書き換えない） | 消す:ソース | `js/core/ItemRowRules.js` `buildItemRows` | 61_ItemRowRules.md:2 |  |
| A3-5004 | 1043「行は`{ id, kind: 'shape'」 | 行のフィールドの一覧（id・kind・name・depth・ancestorIds・shape・shapeIds・groupIds・collapsed・isEmpty・visible・locked・hiddenByAncestor・lockedByAncestor・hidden） | 消す:ソース | `js/core/ItemRowRules.js` `ItemRow`（typedef。`compound`も持つ） |  | 相違 |
| A3-5005 | 1043「（末尾の5つはPhase 11-05）」 | 行のフィールドの末尾5つを足したPhase番号 | 消す:経緯 |  |  |  |
| A3-5006 | 1043「`shapeIds`＝図形は自分、」 | `shapeIds`は図形なら自分・フォルダなら中の図形すべて、`groupIds`はフォルダの中のフォルダすべて | 消す:ソース | `js/core/ItemRowRules.js` `ItemRow`（typedef） |  |  |
| A3-5007 | 1043「アイテムのidは`GroupTree」 | アイテムのidは図形が`item.shape.id`、フォルダが`item.id`（`itemIdOf`） | 消す:ソース | `js/core/GroupTreeRules.js` `itemIdOf` |  |  |
| A3-5008 | 1043「`resolveRowIndent(dep」 | `resolveRowIndent(depth)`は1段12px・6段で頭打ち、7段目以降は同じ字下げ | 消す:ソース | `js/core/ItemRowRules.js` `resolveRowIndent` | 61_ItemRowRules.md:4 |  |
| A3-5009 | 1043「深さは行の並びだけで分かる」 | 7段目以降も深さは行の並びだけで分かる（字下げの頭打ちで深さが隠れない） | 移す:JSDoc | `js/core/ItemRowRules.js` `resolveRowIndent` |  |  |
| A3-5010 | 1043「`resolveRowViews({ rows, isSelected」 | `resolveRowViews`が行ごとの見た目の材料（id・kind・name・indent・collapsed・canToggle・selected・selectedInGroup・insertTarget・insertLine・hiddenMark・visible・locked・hiddenByAncestor・lockedByAncestor・hidden）を決める。引数の並び | 消す:ソース | `js/core/ItemRowRules.js` `resolveRowViews`・`RowView`（typedef。`compound`も持つ） |  | 相違 |
| A3-5011 | 1043「`insertMark`は描き込む先の場所」 | `insertMark`は描き込む先の場所または`null` | 消す:ソース | `js/core/ItemRowRules.js` `resolveRowViews` |  |  |
| A3-5012 | 1043「Phase 11-04bで`insertMarkId`」 | `insertMarkId`から`insertMark`へ変えたPhase番号 | 消す:経緯 |  |  |  |
| A3-5013 | 1043「`selectedInGroup`＝上のフォルダ」 | `selectedInGroup`・`selected`・`hiddenMark`の定義（上のフォルダが選ばれている弱い選択、図形・フォルダの強い選択、閉じたフォルダの見えない行の印。自分が選ばれていても印を出す） | 消す:ソース | `js/core/ItemRowRules.js` `resolveRowViews` |  |  |
| A3-5014 | 1043「`resolveRowHighlight(views)`」 | `resolveRowHighlight`が選択の行のid・印の行のid・スクロールの対象を返し、`hasHighlightChanged`・`resolveSelectionScrollTop`へ渡す | 消す:ソース | `js/core/ItemRowRules.js` `resolveRowHighlight` | 61_ItemRowRules.md:2 |  |
| A3-5015 | 1043「同期は今までどおり」 | 同期の頻度は変えていない（過去との比較） | 消す:経緯 |  |  |  |
| A3-5016 | 1043「1フレームに1回・行の組み立て」 | 一覧の同期は1フレームに1回・行の組み立ては1回（`buildItemRows` → `resolveRowViews` → `panel.render` → `resolveRowHighlight`の順） | 消す:ソース | `js/wiring/ItemListWiring.js` `sync`（JSDoc。1フレームに1回は`#requestSync`のrequestAnimationFrame（コード）） |  |  |
| A3-5017 | 1043「フォルダの行のサムネイルは描かない」 | フォルダの行のサムネイルは描かない（`shape`が無い行を飛ばす） | 消す:ソース | `js/wiring/ItemListWiring.js` `#drawVisibleThumbnails`（コード） |  |  |
| A3-5018 | 1043「ホバーはフォルダのidが`query」 | フォルダのidは`queryExists`（図形だけを見る）で偽になりホバーは`clear`になる | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleRowHover`（コード。`queryExists`は図形だけ）・`js/core/ItemListRules.js` `resolveRowHover` |  |  |
| A3-5019 | 1043「今の規則のまま`clear`」 | ホバーの扱いは今までの規則のまま（過去との比較） | 消す:経緯 |  |  |  |
| A3-5020 | 1044「パネル（`ItemListPanel`）**」 | フォルダの行の部品（`.item-row-toggle`・`.item-row-folder-icon`・名前の`<span>`・サムネイル無し。三角は空のフォルダで`visibility: hidden`。絵はCSSで描き📁は使わない） | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDocの構成） |  |  |
| A3-5021 | 1044「末尾の`.item-row-states`」 | 行の末尾の`.item-row-states`（目・鍵のアイコン。図形の行と同じ） | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDocの構成） | PROJECT_ARCHITECTURE.md:1056「(1)**DOM**」 |  |
| A3-5022 | 1044「。Phase 11-05。」 | 目・鍵のアイコンを足したPhase番号 | 消す:経緯 |  |  |  |
| A3-5023 | 1044「字下げはCSSのカスタムプロパティ」 | 字下げはCSSのカスタムプロパティ`--row-indent` | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDocの構成） |  |  |
| A3-5024 | 1044「`getSelectedRowIds()」 | `getSelectedRowIds()`は`selected`・`selected-in-group`の両方を返し、印の行のidは`getMarkedRowId()`（`insert-target`・`insert-line-before`／`insert-line-after`・`has-hidden-mark`のいずれかを持つ最初の行のid） | 消す:ソース | `js/palette/ItemListPanel.js` `getSelectedRowIds`・`getMarkedRowId` |  |  |
| A3-5025 | 1044「`getInsertMarkId()`」 | `getInsertMarkId()`を消した（過去の変更の記録） | 消す:経緯 |  |  |  |
| A3-5026 | 1044「`render`は同じidで`kind`」 | `render`は同じidで`kind`が変わったとき（編集中なら控えを捨ててから）要素を作り直す | 消す:ソース | `js/palette/ItemListPanel.js` `render` |  |  |
| A3-5027 | 1044「`onGroupToggle(id)`だけ」 | 三角（`.item-row-toggle`）のクリックは`onGroupToggle(id)`だけを呼び`onRowClick`を呼ばない | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanelOptions`（`onGroupToggle`の説明） |  |  |
| A3-5028 | 1044「**名前の編集**はフォルダの行」 | 名前の編集はフォルダの行の名前の`<span>`のダブルクリックで始まる（`ItemRenameEditor`はフォルダのidを扱える。三角・絵は名前の`<span>`の外なので編集に入らない） | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（dblclickは`.item-row-name`の中だけ（コード））・`js/edit/ItemRenameEditor.js` `ItemRenameEditor` |  |  |
| A3-5029 | 1044「今の経路のまま」 | 名前の編集の経路は今までのまま（過去との比較） | 消す:経緯 |  |  |  |
| A3-5030 | 1045「**折りたたみ**：三角は」 | 三角のクリックは`canToggleGroup`が真のとき`model.setGroupCollapsed` → `sync({ allowScroll: false })`（選択に触れない。ロック中・キャンバスのドラッグ中は何もしない） | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleGroupToggle`・`js/core/ItemListRules.js` `canToggleGroup`・`js/core/VectorModel.js` `setGroupCollapsed` |  |  |
| A3-5031 | 1045「選択による自動で開く・自動保存」 | 折りたたみは選択による自動で開く・自動保存・取り消し/やり直しの対象外（2章・3章6.・8.・9.を参照） | 消す:ソース | `js/core/VectorModel.js` `VectorModel`（クラスJSDoc。自動で開く）・`setGroupCollapsed`（取り消しの対象外）・`js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc。折りたたみの変更の保存の契機`requestSave`） |  |  |
| A3-5032 | 1046「**フォルダを選ぶ**：行の押下」 | 行の押下の選択は`resolveRowClickSelection`（`selectedIds`は折りたたまれて行の無い図形も含む選択の全体。`hitId`の行が無ければ今の選択と起点を返す）。ふつう・`Shift`は結果の行の中身の図形とフォルダを選び、`Ctrl`で足す／外すは外すと中のフォルダと上のフォルダも外れる | 消す:ソース | `js/core/ListSelectionRules.js` `resolveRowClickSelection` | PROJECT_ARCHITECTURE.md:813 |  |
| A3-5033 | 1046「`Shift`の範囲では、範囲内」 | `Shift`の範囲では範囲内のフォルダの行がその全中身を選ぶため、範囲の外の中身も選ばれる | 消す:ソース | `js/core/ListSelectionRules.js` `resolveRowClickSelection`（結果の行の`shapeIds`の和） |  |  |
| A3-5034 | 1046「キャンバスのクリックでフォルダごと」 | キャンバスのクリックではフォルダごと選ぶことはしない（一覧の行の押下だけがフォルダを選ぶ） | 移す:JSDoc | `js/core/SelectionRules.js` `resolveUserClickSelection` |  |  |
| A3-5035 | 1047「**フォルダを作るボタン**」 | フォルダを作るボタン`#item-list-add-group`はパネルの下端の`.item-list-footer`の中にあり`.item-list`の子には足さない。`title`は「フォルダを作る (Ctrl+G)」 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDocの構成）・`index.html`（`title`（コード）） |  |  |
| A3-5036 | 1047「クリックで`blur()`してから」 | クリックで`blur()`してから`onAddGroup()`を呼ぶ（ボタンにフォーカスが残って`Space`・`Enter`を奪わないため） | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanelOptions`（`onAddGroup`の説明）・`ItemListPanel`（click配線のコメント） |  |  |
| A3-5037 | 1047「`GroupCommandRules.res」 | ボタンの動作は`resolveFolderButtonAction`の結果（ロック中・ドラッグ中・行のドラッグ中は`none`、選択（`V`）でまとまりがあれば`group`、選択・頂点の選択なら`addAndSelect`、それ以外は`add`）で`groupEditor`の`groupSelection`／`addEmptyGroup`を呼ぶ | 消す:ソース | `js/core/GroupCommandRules.js` `resolveFolderButtonAction`・`js/wiring/ItemListWiring.js` `#handleAddGroup` | 60_GroupCommandRules.md:2 |  |
| A3-5038 | 1047「`setMode`等を呼ばない（ツール」 | 作るボタンは`setMode`等を呼ばない（ツール・引いている途中の線はそのまま） | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleAddGroup`（JSDoc。モード・ツールは変えない） |  |  |
| A3-5039 | 1047「コンストラクタが`groupEd」 | `ItemListWiring`のコンストラクタが`groupEditor`を受け取り、`main.js`の`// 7.15.`が渡す | 消す:ソース | `js/wiring/ItemListWiring.js` `ItemListWiring`（コンストラクタのJSDoc）・`js/main.js`（`// 7.15.`の配線（コード）） |  |  |
| A3-5040 | 1047「では新しい空のフォルダが描き込む先」 | `addEmptyGroup({ selects: false })`では新しい空のフォルダが描き込む先（その中）になり、続けて描くとその中へ入る（フォルダの行に印が出る。開かない） | 消す:ソース | `js/edit/GroupEditor.js` `addEmptyGroup`・`js/core/ItemRowRules.js` `resolveRowViews` |  |  |
| A3-5041 | 1047「。Phase 11-04b）。」 | 新しい空のフォルダが描き込む先になる動きのPhase番号 | 消す:経緯 |  |  |  |
| A3-5042 | 1048「Phase 11-04bで、フォルダのある絵でも」 | 行のドラッグをフォルダのある絵でも始められるようにしたPhase番号 | 消す:経緯 |  |  |  |
| A3-5043 | 1048「行のドラッグでフォルダへの出し入れ」 | 行のドラッグでフォルダへの出し入れ・フォルダごとの移動ができる | 消す:ソース | `js/wiring/ItemListRowDrag.js`（先頭の責務。出し入れ・並べ替え）・`js/core/VectorModel.js` `rearrangeItems`（行のドラッグでの移動（フォルダへの出し入れ）） |  |  |
| A3-5044 | 1048「描くツールでは`setInsertTarget」 | フォルダの行を押すと、描くツールでは`setInsertTarget(フォルダのid)`でそのフォルダの中（`inside`）が描き込む先になる | 消す:ソース | `js/core/VectorModel.js` `setInsertTarget`（フォルダならその中）・`js/wiring/ItemListWiring.js` `#handleRowClick` |  |  |
| A3-5045 | 1048「一覧の削除はメニューの「削除」」 | 一覧の削除はメニューの「削除」・`Delete`と同じ経路（3章3.・6.） | 保留 | 一覧に削除のボタンは見当たらず（`ItemListPanel`に該当なし）、「一覧の削除」が何を指すか決められない。図形・フォルダの削除の経路は`js/core/InputTracker.js` `deleteSelection`（JSDocに「唯一の削除経路」）にある |  |  |
| A3-5046 | 1049「**やらないこと**：1章「存在」 | やらないことは1章「存在しないもの」の図形の一覧のPhaseの分を参照（他の節への参照だけの文） | 保留 | 資料の構成を述べる参照だけの文。1章375行側の判定に従う | PROJECT_ARCHITECTURE.md:375 |  |
| A3-5047 | 1050「**確認の状況**：規則（」 | Phase 11-02の規則・`ItemAttributeRules.applyItemRename`・`VectorModel.renameItem`・`ItemRenameEditor`・`ShapeExtentReader.getShapeBounds`を`node --test`で確かめた記録（2764件すべて合格） | 消す:経緯 |  |  |  |
| A3-5048 | 1050「DOMのため自動テストの対象外」 | `ItemListPanel`・`ItemListWiring`・`main.js`・CSSはDOMのため自動テストの対象外 | 消す:重なる | A3-3300 | PROJECT_ARCHITECTURE.md:1051・1053・1055・1067 |  |
| A3-5183 | 1050「DOMのため自動テストの対象外」 | 判定は規則のファイルに出してある | 消す:ソース | `js/wiring/ItemListWiring.js` 先頭の責務定義（判定・計算の規則は持たない）・`js/palette/ItemListPanel.js` 先頭の責務定義（表示・ロックの規則は持たない） | PROJECT_ARCHITECTURE.md:1051・1053・1055・1067 |  |
| A3-5049 | 1050「発注者のテストプレイで合格」 | 実ブラウザでの確認項目（選択・スクロール・サムネイル・ホバー・名前の編集ほか）のテストプレイの結果の記録（2026-11-24） | 消す:経緯 |  |  |  |
| A3-5050 | 1051「**確認の状況（Phase 11-03）**」 | Phase 11-03の規則・手順を`node --test`で確かめた記録（`InsertTarget.flow.test.js`ほか。2912件すべて合格。「Phase 11-04bで消えた」の注記を含む） | 消す:経緯 |  |  |  |
| A3-5051 | 1051「DOMのため自動テストの対象外」 | `ItemListPanel`・`ItemListRowDrag`・`ItemListWiring`・`InputTracker`・`main.js`・CSSはDOMのため自動テストの対象外 | 消す:重なる | A3-3300 | PROJECT_ARCHITECTURE.md:1050・1053・1055・1067 |  |
| A3-5184 | 1051「DOMのため自動テストの対象外」 | 判定は規則のファイルに出してある | 消す:ソース | `js/wiring/ItemListWiring.js`・`js/palette/ItemListPanel.js`・`js/wiring/ItemListRowDrag.js` 先頭の責務定義（判定・計算は規則へ渡す） | PROJECT_ARCHITECTURE.md:1050・1053・1055・1067 |  |
| A3-5052 | 1051「発注者のテストプレイで合格」 | 実ブラウザでの確認項目（行のドラッグ・描き込む先の印・描く／貼り付け／複製／インポートが入る位置ほか）のテストプレイの結果の記録（2026-11-24） | 消す:経緯 |  |  |  |
| A3-5053 | 1052「**Phase 11-04aのふるまいの注意**」 | ふるまいの注意の節の見出しに付いたPhase番号 | 消す:経緯 |  |  |  |
| A3-5054 | 1052「(a) 取り消し/やり直しで、折りたたんだ」 | 取り消し/やり直しで折りたたんだフォルダの中の図形の選択が戻っても、フォルダは開かない（折りたたみを保つ。フォルダの行に見えない行の印が出る） | 消す:ソース | `js/core/VectorModel.js` `setSelection`（`keepsCollapsed`。一覧の選択・取り消し/やり直し）・`js/edit/SnapshotAdapter.js` `SnapshotAdapter`（復元は`keepsCollapsed: true`） |  |  |
| A3-5055 | 1052「新しく足した図形の上のフォルダだけが開く」 | `Ctrl`＋クリック・`Ctrl`＋範囲選択では新しく足した図形の上のフォルダだけが開く | 消す:ソース | `js/core/VectorModel.js` `setSelectionByUser`（`additive`が真なら新しく選ばれた図形だけ）・`js/core/GroupSelectionRules.js` `resolveRevealIds` |  |  |
| A3-5056 | 1052「`Ctrl`+`A`・`Ctrl`+`I`・結合」 | `Ctrl`+`A`・`Ctrl`+`I`・結合・貼り付け・複製は「一覧以外で選ぶ」扱いで、選択が変わったとき中の図形のある折りたたんだフォルダが開く | 移す:JSDoc | `js/core/VectorModel.js` `setSelection`（`keepsCollapsed`の説明に、一覧以外で選ぶ操作を足す） |  |  |
| A3-5057 | 1052「インポートしたフォルダ自身の折りたたみは保つ」 | インポートしたフォルダ自身の折りたたみは保つ | 移す:JSDoc | `js/core/VectorModel.js` `addShapesWithNewIds` |  |  |
| A3-5058 | 1052「(c) まとめたとき、一番上の行が」 | まとめたとき一番上の行が折りたたんだフォルダの中なら、できたフォルダはその中に隠れる（開かない。閉じたフォルダに印が出る） | 消す:ソース | `js/core/GroupTreeRules.js` `wrapUnits`（前順で最後のまとまりの位置へ置く）・`js/core/VectorModel.js` `rearrangeItems`（折りたたみは入れたアイテムの値のまま）・`js/core/ItemRowRules.js` `resolveRowViews`（`hiddenMark`） |  |  |
| A3-5059 | 1052「(d) 見えない行の印は、閉じた」 | 見えない行の印は、閉じたフォルダ自身が選ばれているときも出す | 消す:ソース | `js/core/ItemRowRules.js` `resolveRowViews`（`hiddenMark`。自分が選ばれていても出す） |  |  |
| A3-5060 | 1052「(e) `Ctrl`＋クリックで「選んでいる」 | `Ctrl`＋クリックで「選んでいるフォルダの中のフォルダ」を押すと、その中のフォルダが外れ、外側のフォルダも選んでいる状態から外れる | 消す:ソース | `js/core/ListSelectionRules.js` `resolveRowClickSelection`（外すとき押した行・中のフォルダ・上のフォルダを外す） |  |  |
| A3-5061 | 1052「(f) 空のフォルダだけを選んだ切り取り」 | 空のフォルダだけを選んだ切り取り・コピーは空のフォルダを写す（切り取りはフォルダごと消える） | 消す:ソース | `js/edit/ClipboardController.js` `copy`・`cut`（選んでいるまとまりをフォルダの形のまま写す） |  |  |
| A3-5062 | 1052「Phase 11-04bから」 | 空のフォルダを写すようになったPhase番号 | 消す:経緯 |  |  |  |
| A3-5063 | 1052「(g) 字下げは6段で頭打ち」 | 字下げは6段で頭打ち | 消す:ソース | `js/core/ItemRowRules.js` `resolveRowIndent` | 61_ItemRowRules.md:4 |  |
| A3-5064 | 1052「(h) `?dev`の復元で、違いが折りたたみだけ」 | `?dev`の復元で、違いが折りたたみだけのときは履歴に記録されず自動保存の契機にもならない（次の編集で保存される） | 保留 | 履歴に入らない理由（`document`が同じなら記録しない）は`js/core/HistoryManager.js` `commitEdit`・`js/edit/SnapshotAdapter.js`（`collapsed`は含まない）にあるが、自動保存の契機にならない点の置き場（`js/edit/CanvasLibrary.js`の契機の説明か`main.js`の`onImport`か）を決められない |  |  |
| A3-5065 | 1052「(i) `rearrangeItems`は新しいフォルダ」 | `rearrangeItems`は新しいフォルダのアイテムを`id`なし（`null`／`undefined`）で渡すこと | 消す:ソース | `js/core/VectorModel.js` `rearrangeItems`（検証。フォルダは`id`が`null`か`undefined`か今あるフォルダのid） |  |  |
| A3-5066 | 1052「(j) 履歴は`document`が同じだと」 | 履歴は`document`が同じだと記録しないため、フォルダを選ぶ・外すだけの変化は記録されない | 消す:ソース | `js/core/HistoryManager.js` `commitEdit`（前後の`document`が同一なら記録しない。選択集合は比較しない） |  |  |
| A3-5067 | 1053「**確認の状況（Phase 11-04a）**」 | Phase 11-04aの規則・手順を`node --test`で確かめた記録（`GroupEditor.flow.test.js`ほか。3192件すべて合格） | 消す:経緯 |  |  |  |
| A3-5068 | 1053「DOMのため自動テストの対象外」 | `ItemListPanel`・`ItemListWiring`・`InputTracker`・`main.js`・CSSはDOMのため自動テストの対象外 | 消す:重なる | A3-3300 | PROJECT_ARCHITECTURE.md:1050・1051・1055・1067 |  |
| A3-5185 | 1053「DOMのため自動テストの対象外」 | 判定は規則のファイルに出してある | 消す:ソース | `js/wiring/ItemListWiring.js` 先頭の責務定義（判定・計算の規則は持たない）・`js/palette/ItemListPanel.js` 先頭の責務定義（表示・ロックの規則は持たない） | PROJECT_ARCHITECTURE.md:1050・1051・1055・1067 |  |
| A3-5069 | 1053「発注者のテストプレイで合格」 | 実ブラウザでの確認項目（まとめる・入れ子・解除・折りたたみほか）のテストプレイの結果の記録（2026-11-25） | 消す:経緯 |  |  |  |
| A3-5070 | 1054「**Phase 11-04bのふるまいの注意**」 | ふるまいの注意の節の見出しに付いたPhase番号 | 消す:経緯 |  |  |  |
| A3-5071 | 1054「(a) 自分のコピーの判定は「描き込む先」 | 自分のコピーの判定は「描き込む先がそのフォルダの中」で行い、貼り付けの時点でフォルダが選ばれているかは見ない（フォルダをコピーして描くツールへ持ち替えて貼り付けても、中ではなくすぐ上に入る） | 消す:ソース | `js/core/InsertTargetRules.js` `resolvePastePlace`・`js/edit/ClipboardController.js` `ClipboardController`（クラスJSDocの「自分のコピーの見分け」） |  |  |
| A3-5072 | 1054「(b) 貼り付けで入ったフォルダも」 | 貼り付けで入ったフォルダも自分のコピーに数える（数えないと`Ctrl`+`V`を続けたとき2つ目が1つ目のコピーの中へ入り込む） | 消す:ソース | `js/edit/ClipboardController.js` `ClipboardController`（クラスJSDocの「自分のコピーの見分け」） |  |  |
| A3-5073 | 1054「`Ctrl`+`D`で作ったフォルダは数えない」 | `Ctrl`+`D`で作ったフォルダは自分のコピーに数えない（選んで貼り付けると、その中に入る） | 移す:JSDoc | `js/edit/ClipboardController.js` `duplicateInPlaceWithinEdit` |  |  |
| A3-5074 | 1054「(c) インポートの後の選択は今まで」 | インポートの後の選択は図形だけで、入ったフォルダは選んでいる状態にならない | 消す:ソース | `js/core/VectorModel.js` `addShapesWithNewIds`（JSDoc(5)。選んでいるフォルダは`asUnits`が偽なら空） |  |  |
| A3-5075 | 1054「今までどおり図形だけで」 | インポートの後の選択は今までと同じ（過去との比較） | 消す:経緯 |  |  |  |
| A3-5076 | 1054「(d) 描き込む先が消えたときの元の場所」 | 描き込む先が消えたときの元の場所のたどりは、今も同じフォルダの中にある行だけを数える（同時に別のフォルダへ移った行は数えず、さらに下の同じ並びの行へたどる） | 消す:ソース | `js/core/InsertTargetRules.js` `resolveNextInsertTarget`（JSDoc 4.）・`resolveVanishedTarget`（コード） |  |  |
| A3-5077 | 1054「(e) 折りたたんだフォルダの中へ図形を」 | 折りたたんだフォルダの中へ図形を貼り付け・複製すると、入った図形が選ばれるためフォルダは開く。描く・行のドラッグ・空のフォルダだけの貼り付け・作るボタンでは開かず、フォルダの行に印が出る | 移す:JSDoc | `js/core/VectorModel.js` `addShapesWithNewIds` |  |  |
| A3-5078 | 1054「(f) 行のドラッグ中は、描き込む先の線」 | 行のドラッグ中は、描き込む先の線（破線）を隠す | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDoc。描き込む先の線は行のドラッグ中はCSSが出さない） |  |  |
| A3-5079 | 1054「(g) フォルダの行の三角の上から」 | フォルダの行の三角の上から押して動かしても行のドラッグになる（動かさずに離せば開閉） | 移す:JSDoc | `js/wiring/ItemListRowDrag.js` `press` |  |  |
| A3-5080 | 1054「(h) 自動スクロールで見えている範囲」 | 自動スクロールで見えている範囲の端の行に入るときの場所はその端の行の位置で決まる。一番下まで送り切ってから下へ外れると、いちばん外側の一番下になる（送り切ったかは`maxScrollTop`との差が1px以内で見る） | 消す:ソース | `js/core/ListDragRules.js` `resolveDropPlace`・`SCROLL_END_TOLERANCE`（コード） |  |  |
| A3-5081 | 1054「(i) 頂点の選択（`A`）でも、行のドラッグ」 | 頂点の選択（`A`）でも行のドラッグ・フォルダの選択はでき、まとめる（`Ctrl`+`G`）・削除・切り取りは選択（`V`）だけ | 消す:ソース | `js/core/ItemListRules.js` `shouldSelectPressedRow`（選択・頂点の選択）・`js/core/GroupCommandRules.js` `canEditGroups`（選択モードだけ） |  |  |
| A3-5082 | 1054「(j) `VectorModel.getInsertTargetId()`」 | `getInsertTargetId()`は製品コードからの呼び出し元が無い（既存のテストのために残す） | 消す:ソース | `js/core/VectorModel.js` `getInsertTarget`（JSDocに「製品コードはこちらを使う」） |  |  |
| A3-5083 | 1054「(k) `setSelection`で選んでいるフォルダ」 | `setSelection`で選んでいるフォルダにできるのは、中の図形がすべて選ばれているものと中が空のフォルダだけ（空のフォルダは図形の選択が空でも選べる） | 消す:ソース | `js/core/GroupSelectionRules.js` `resolveSelectedGroupIds`（不変条件。中が空のフォルダは満たす） |  |  |
| A3-5084 | 1055「**確認の状況（Phase 11-04b）**」 | Phase 11-04bの規則・手順を`node --test`で確かめた記録（`FolderDragTargetCopy.flow.test.js`ほか。3380件すべて合格） | 消す:経緯 |  |  |  |
| A3-5085 | 1055「DOMのため自動テストの対象外」 | `ItemListPanel`・`ItemListRowDrag`・`ItemListWiring`・`main.js`・CSSはDOMのため自動テストの対象外 | 消す:重なる | A3-3300 | PROJECT_ARCHITECTURE.md:1050・1051・1053・1067 |  |
| A3-5186 | 1055「DOMのため自動テストの対象外」 | 判定は規則のファイルに出してある | 消す:ソース | `js/wiring/ItemListWiring.js`・`js/palette/ItemListPanel.js`・`js/wiring/ItemListRowDrag.js` 先頭の責務定義（判定・計算は規則へ渡す） | PROJECT_ARCHITECTURE.md:1050・1051・1053・1067 |  |
| A3-5086 | 1055「発注者のテストプレイで合格」 | 実ブラウザでの確認項目（行のドラッグでの出し入れ・描き込む先の印と線・フォルダごとのコピーほか）のテストプレイの結果の記録（2026-11-25） | 消す:経緯 |  |  |  |
| A3-5087 | 1056「**Phase 11-05（目・鍵のアイコン」 | 目・鍵のアイコンと表示・ロックの節の見出しに付いたPhase番号 | 消す:経緯 |  |  |  |
| A3-5088 | 1056「右端に目と鍵のアイコンを足した」 | すべての行の右端に目と鍵のアイコンを足した（変更の記録） | 消す:経緯 |  |  |  |
| A3-5089 | 1056「すべての行（図形・フォルダ）の」 | 目・鍵のアイコンはすべての行（図形・フォルダ）の右端にある | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDocの構成。すべての行の末尾に`.item-row-states`） |  |  |
| A3-5090 | 1056「(1)**DOM**＝`palette/ItemListPanel`」 | 行の末尾の`.item-row-states`の中に目`span.item-row-state.item-row-eye[data-state-icon="visible"]`・鍵`span.item-row-state.item-row-lock[data-state-icon="lock"]`を作る（`.item-list`の子は行だけ。`tabindex`なし） | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDocの構成）・`#createRow`（コード。`tabindex`なし） |  |  |
| A3-5091 | 1056「`render`が行の`item-hidden`」 | `render`が行の`item-hidden`・目の`is-off`・`is-inherited`・鍵の`is-on`・`is-inherited`を差分で書く（省かれた項目は表示・ロックなし） | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListRowView`（typedef）・`ItemListPanel`（クラスJSDocの構成） |  |  |
| A3-5092 | 1056「名前の欄は名前の`<span>`の直後」 | 名前の欄は名前の`<span>`の直後へ入れる（アイコンが右端のままのため） | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDocの構成。名前の編集は名前の`<span>`の直後） |  |  |
| A3-5093 | 1056「`onStateIconClick(id, icon, event)`を足し」 | 設定に必須の`onStateIconClick(id, icon, event)`を足したこと（変更の記録） | 消す:経緯 |  |  |  |
| A3-5094 | 1056「`mousedown`で押したアイコンの要素」 | `mousedown`で押したアイコンの要素を控えて`onRowPress`の第4引数`isOnStateIcon`で渡し、`onStateIconClick`は必須の設定として行のid・アイコンの種類・`MouseEvent`で呼ばれる | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanelOptions`（`onRowPress`・`onStateIconClick`の説明） |  |  |
| A3-5095 | 1056「`mousedown`は今までどおり」 | `mousedown`は今までどおり`preventDefault()`しない（過去との比較） | 消す:経緯 |  |  |  |
| A3-5096 | 1056「`click`は控えを先に戻し」 | `click`は控えを先に戻し、控えがある・`event.target`がアイコンの中なら行のクリックにせず、控えと同じ要素のときだけ`preventDefault()`して通知する（アイコンから引いて名前の上で離しても選択は変わらない。名前などの上で押してアイコンの上で離したときはアイコンは切り替わらず通常の行のクリック） | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（clickの配線のコメント（コード）） |  |  |
| A3-5097 | 1056「(2)**規則**＝`core/ItemRowRules`」 | `buildItemRows`は行へ`visible`・`locked`・`hiddenByAncestor`・`lockedByAncestor`・`hidden`を持たせ（`collectItemStates`を1回求めてidで引く。受け継ぐ計算は持たない）、`resolveRowViews`がそのまま見た目の材料へ渡す | 消す:ソース | `js/core/ItemRowRules.js` `buildItemRows`・`resolveRowViews` |  |  |
| A3-5098 | 1056「`hidden`を足し（」 | 行へ5つの項目を足したこと（変更の記録） | 消す:経緯 |  |  |  |
| A3-5099 | 1056「`core/ItemListRules`：`STATE_ICON`」 | `STATE_ICON`・`STATE_ICON_ACTION`・`resolveStateIconAction`（キャンバスの左ドラッグ・パン中・行のドラッグ中・一覧のロック中・作成途中の図形がある間は`NONE`。目は`Alt`で`SOLO`、なければ`TOGGLE_VISIBLE`、鍵は`Alt`によらず`TOGGLE_LOCK`。操作モード・選択は見ない）と、`canStartRowDrag`の省ける引数`isOnStateIcon`（真なら行のドラッグを始めない） | 消す:ソース | `js/core/ItemListRules.js` `resolveStateIconAction`・`STATE_ICON`・`STATE_ICON_ACTION`・`canStartRowDrag` | PROJECT_ARCHITECTURE.md:68 |  |
| A3-5100 | 1056「アイテムの`locked`とは別」 | 一覧のロック中（`isListLocked`）はキャンバスの切り替えなどの間の一覧の操作の停止で、アイテムの`locked`（鍵）とは別 | 消す:重なる | 63-025 |  |  |
| A3-5101 | 1056「(3)**配線**＝`wiring/ItemListWiring`」 | `#handleStateIconClick`（`consumeSuppressedClick` → 行の有無 → `resolveStateIconAction` → `ItemStateEditor`の`toggleVisible`／`toggleSolo`／`toggleLocked` → `sync({ allowScroll: false })`）。選択・`Shift`の起点・描き込む先・ツール・折りたたみ・ホバーに触れない（描くツールでも押せ、描き込む先の印は変わらない） | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleStateIconClick`・`js/core/ItemListRules.js` `resolveStateIconAction` |  |  |
| A3-5102 | 1056「`canvasLibrary.onChange`で`openCanvasId`」 | `canvasLibrary.onChange`で`openCanvasId`が変わったとき`itemStateEditor.forgetSolo()`を呼ぶ | 消す:ソース | `js/wiring/ItemListWiring.js` `ItemListWiring`（コンストラクタの`canvasLibrary.onChange`の中のコメント（コード））・`js/edit/ItemStateEditor.js` `forgetSolo` | 14_edit.md:170 |  |
| A3-5103 | 1056「`main.js`の`// 7.15.`が`new ItemStateEditor」 | `main.js`の`// 7.15.`が`new ItemStateEditor({ model, editRecorder: historyManager })`を作って渡す | 消す:ソース | `js/main.js`（`// 7.15.`の配線のコメント（コード）） |  |  |
| A3-5104 | 1056「(4)**CSS**＝`index.html`：絵は」 | 絵はデータURIのSVG4つ（開いた目・閉じた目・塗りつぶした閉じた錠・線だけの開いた錠）で、外部ファイル・文字・絵文字は使わない | 消す:ソース | `index.html`（CSS。`.item-row-eye`・`.item-row-lock`のコメントと`background-image`（コード）） |  |  |
| A3-5105 | 1056「`is-inherited`は形を自分の値のまま」 | `is-inherited`は形を自分の値のままうすくし、`::after`に短い点線を足して、上から受け継いだことを形・塗り・点線で見分けられるようにする（ロックなし＝線だけの錠・点線なし、自分のロックのみ＝塗りつぶし・点線なし、上から受け継いだロック＝点線つき） | 消す:ソース | `index.html`（CSS。`.item-row-state.is-inherited::after`のコメント） |  |  |
| A3-5106 | 1056「隠れた行の名前・サムネイル・フォルダの絵」 | 隠れた行の名前・サムネイル・フォルダの絵は`opacity: .4` | 消す:ソース | `index.html`（CSS。`.item-row.item-hidden`のコメントと値（コード）） |  |  |
| A3-5107 | 1056「不透明度・点線・絵の細部は」 | 不透明度・点線・絵の細部は発注者の目視で調整する値（調整の経緯） | 消す:経緯 |  |  |  |
| A3-5108 | 1056「一覧の幅・行の高さは変えていない」 | 一覧の幅・行の高さは変えていない（過去との比較） | 消す:経緯 |  |  |  |
| A3-5109 | 1056「(5)**その行だけの表示**（目の`Alt`」 | 目の`Alt`+クリックの計算は`resolveSoloToggle`（その行・上のフォルダ・それぞれの兄弟だけを対象に、その行と上のフォルダを表示・兄弟を非表示にする。その行の中のもの・非表示にしたフォルダの中のものは対象外。すでにその行だけの表示で、覚えている表示が使えるときは、はじめの前の表示へ戻す。使えないときは全部の行を表示にする。使えるかは今の表示の値から見分け、戻すものが無ければ何も起きず履歴にも入らない） | 消す:ソース | `js/core/SoloVisibilityRules.js` `resolveSoloToggle`・`js/edit/ItemStateEditor.js` `toggleSolo` | 65_SoloVisibilityRules.md:2 |  |
| A3-5110 | 1056「記憶（はじめの前の値と」 | 記憶（はじめの前の値と「その行だけ」にした直後の表示の控え）は`edit/ItemStateEditor`の一時的な状態で、保存しない・履歴の対象にしない・取り消し/やり直しで変わらない（`forgetSolo()`はキャンバスの切り替えで`ItemListWiring`が呼ぶ） | 消す:ソース | `js/edit/ItemStateEditor.js` `ItemStateEditor`（クラスJSDoc）・`forgetSolo` | 14_edit.md:170 |  |
| A3-5111 | 1056「`Alt`の単独の押下・解放は`AltKeyGuard」 | `Alt`の単独の押下・解放は`AltKeyGuard`が抑えており、アイコンの`click`でも`preventDefault()`を呼ぶ | 消す:ソース | `js/core/AltKeyGuard.js`（先頭の責務）・`js/palette/ItemListPanel.js` `ItemListPanel`（アイコンのclickの`preventDefault()`（コード）） |  |  |
| A3-5112 | 1057「**確認の状況（Phase 11-05）**」 | Phase 11-05の判定・計算を`node --test`で確かめた記録（`_doc/arch/16_test.md`への参照を含む） | 消す:経緯 |  |  |  |
| A3-5113 | 1057「発注者のテストプレイで合格」 | 実ブラウザでの操作のテストプレイの結果の記録（2026-11-25） | 消す:経緯 |  |  |  |
| A3-5114 | 1058「**メニューの「フォルダにまとめる」」 | メニューの「フォルダにまとめる」「フォルダの解除」は`Ctrl`+`G`・`Ctrl`+`Shift`+`G`と同じ注入の`group`・`ungroup`（`performGroupCommand`）を呼ぶ | 消す:ソース | `js/main.js` `performGroupCommand`・`js/core/MenuItemRules.js`（`group`・`ungroup`の項目（コード）） |  |  |
| A3-5115 | 1058「押せる/押せないは`GroupEditor」 | 押せる/押せないは`GroupEditor.canGroupSelection()`・`canUngroupSelection()`（`groupSelection()`・`ungroupSelection()`が受理する条件と同じ判定の照会。記録先に触れない） | 消す:ソース | `js/edit/GroupEditor.js` `canGroupSelection`・`canUngroupSelection` |  |  |
| A3-5116 | 1058「図形の一覧の下端の「フォルダを作る」」 | 図形の一覧の下端の「フォルダを作る」ボタンは変えない（過去との比較） | 消す:経緯 |  |  |  |
| A3-5117 | 1059「**頂点の追加と削除 (`core/InputTracker.js`」 | 節の見出し（29. 頂点の追加と削除）と関わるモジュールの連なり（`InputTracker` → `VertexEditRules`、`main.js` → `PathVertexEditor` → `PathVertexRules`・`VertexTargetRules`・`VectorModel`・`HistoryManager`） | 消す:ソース | `js/edit/PathVertexEditor.js` `PathVertexEditor`（import・依存の制約（コード））・`js/core/VertexEditRules.js`（先頭の責務） |  |  |
| A3-5118 | 1059「（Phase 12-01）：頂点」 | 節の見出しに付いたPhase番号 | 消す:経緯 |  |  |  |
| A3-5119 | 1059「頂点の選択（`A`）で、線・パスの区間の上」 | 頂点の選択（`A`）で線・パスの区間の上をダブルクリックするとその位置に点が増え、選んだ点を`Delete`・`Backspace`・メニューの「削除」で消せる | 消す:ソース | `js/edit/PathVertexEditor.js` `PathVertexEditor`（クラスJSDoc）・`js/core/VertexEditRules.js` `resolveDoubleClickInsertTarget`・`resolveDeleteRoute` | PROJECT_ARCHITECTURE.md:406・66_VertexEditRules.md:2 |  |
| A3-5120 | 1059「直線・矩形・今の曲線（`curve`）」 | 直線・矩形・今の曲線・パス（`line`・`smooth`・`bezier`、開いた・閉じた）で、足したときは形を保ち（`smooth`は曲線のまま）、消したときは前後の区間の種類に合わせてつなぎ、点を減らしすぎたら一段ずつ形を落とす | 消す:ソース | `js/shapes/PathVertexRules.js` `planVertexInsertion`・`planVertexRemoval`・`buildRemovedPath` |  |  |
| A3-5121 | 1059「1回の追加・1回の削除はそれぞれ取り消し1件」 | 1回の追加・1回の削除はそれぞれ取り消し1件 | 消す:ソース | `js/edit/PathVertexEditor.js` `PathVertexEditor`（クラスJSDoc） |  |  |
| A3-5122 | 1059「作業データ・書き出し形式の版は上げない」 | 作業データ・書き出し形式の版は上げない（当時の4のまま。今は5） | 消す:経緯 |  |  |  |
| A3-5123 | 1059「選択（`V`）の削除・切り取り・頂点のドラッグ」 | 選択（`V`）の削除・切り取り・頂点のドラッグ・「曲線に」「直線に」・「角」などの今のふるまいは変えない | 消す:経緯 |  |  |  |
| A3-5124 | 1060「**流れ（点を足す）**：キャンバスの」 | キャンバスの`dblclick` → `InputTracker.handleDoubleClick` → `#classifyPoint` → `VertexEditRules.resolveDoubleClickInsertTarget` → `InputAssist.insertVertexAt`（実体は`main.js`の`// 7.16.`の`PathVertexEditor.insertAt`） | 消す:ソース | `js/core/InputTracker.js` `handleDoubleClick`・`InputAssist`（`insertVertexAt`の説明）・`js/main.js`（`// 7.16.`・InputAssistの注入のコメント） |  |  |
| A3-5125 | 1060「①`getEditableShapes()`から図形を探す」 | ①図形を探す（無ければ`false`）②`planVertexInsertion`が`null`なら`false`③足した点のハンドル名を`getVertexIndexForHandle`で求める（ハンドル名の形式を知らない）④`beginEdit` → `replaceShape(… keepId: true, select: true)` → `setSelectedVertices` → `commitEdit`（鍵なし。名前・表示・ロック・位置・所属・`id`を引き継ぐ） | 消す:ソース | `js/edit/PathVertexEditor.js` `PathVertexEditor`（クラスJSDocの追加の手順）・`insertAt` |  |  |
| A3-5126 | 1060「点を足した直後のカーソルの形は」 | 点を足した直後のカーソルの形は、次にマウスを動かすまで前のまま | 移す:JSDoc | `js/edit/PathVertexEditor.js` `insertAt` | PROJECT_ARCHITECTURE.md:1065「(f) 点を足した直後」 |  |
| A3-5127 | 1061「**流れ（点を消す）**：`Delete`/`Backspace`」 | `Delete`/`Backspace`（`deleteLastLinePointOrSelection`）・メニューの「削除」→ `InputTracker.deleteSelectionOrVertices()` → 頂点の選択なら`InputAssist.removeSelectedVertices()`（実体は`PathVertexEditor.removeSelectedVertices`） | 消す:ソース | `js/core/InputTracker.js` `deleteLastLinePointOrSelection`・`deleteSelectionOrVertices`・`js/main.js`（`// 7.16.`） |  |  |
| A3-5128 | 1061「①`planVertexRemoval(#collectTargets())`」 | ①`planVertexRemoval`が空なら`false`②`beginEdit` → `clearSelectedVertices`（先に空にして、途中の通知で古いハンドル名が残らないようにする）→ 図形の組ごとに`replaceShape` → 図形ごと消える組があれば`deleteShapes` → `commitEdit`（鍵なし。複数の図形でも1件） | 消す:ソース | `js/edit/PathVertexEditor.js` `PathVertexEditor`（クラスJSDocの削除の手順）・`removeSelectedVertices` |  |  |
| A3-5129 | 1061「`#collectTargets()`は`core/VertexTargetRules」 | `PathCornerEditor`・`PathSplitEditor` と共有する唯一の箇所は `collectVertexTargets` | 消す:重なる | 67-009 | 67_VertexTargetRules.md:2 |  |
| A3-5182 | 1061「`#collectTargets()`は`core/VertexTargetRules」 | `#collectTargets()` は `collectVertexTargets` を呼ぶだけで、`resolveNudgeTarget` が `'vertices'` のときだけ頂点の選択から `{ shape, vertexIndex }` を集める。モードの値は解釈せず規則へ渡すだけ | 消す:ソース | `js/core/VertexTargetRules.js` `collectVertexTargets`（JSDoc）・`js/edit/PathCornerEditor.js` `#collectTargets`（コード） | 67_VertexTargetRules.md:2 |  |
| A3-5130 | 1061「Phase 12-01の時点では`」 | `#collectTargets`が以前は`PathCornerEditor.#collectTargets`と同じ手順の写しだったことと、括ったPhase | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:1065「(j) `PathVertexEditor.#collectTargets`」 |  |
| A3-5131 | 1061「削除の後、頂点の選択は空、残った図形」 | 削除の後、頂点の選択は空、残った図形は選ばれたまま、消えた図形は選択から外れる | 消す:ソース | `js/edit/PathVertexEditor.js` `PathVertexEditor`（クラスJSDocの削除の手順） |  |  |
| A3-5132 | 1061「メニューの「削除」の押せる・押せない」 | メニューの「削除」の押せる・押せないは`InputTracker.canDeleteSelectionOrVertices()`（`MenuBarWiring`が集める） | 消す:ソース | `js/core/InputTracker.js` `canDeleteSelectionOrVertices`・`js/wiring/MenuBarWiring.js`（`canDelete`（コード）） |  |  |
| A3-5133 | 1061「頂点の選択は`VectorModel`が変えられる図形」 | 頂点の選択は`VectorModel`が変えられる図形の組しか持たないため、ロック・非表示の図形の点は削除の対象にならず、ダブルクリックも`getEditableShapes()`の当たりと`insertAt`の確認で対象にならない | 消す:ソース | `js/core/VectorModel.js` `setSelectedVertices`・`js/edit/PathVertexEditor.js` `insertAt` |  |  |
| A3-5134 | 1062「**結果の規則の正本**：`shapes/PathVertexRules`」 | 頂点の追加・削除の結果の規則の正本は`shapes/PathVertexRules`（足す＝`planVertexInsertion`、消す＝`planVertexRemoval`。要約は2章`path`の「頂点の追加・削除」） | 消す:ソース | `js/shapes/PathVertexRules.js`（先頭の責務）・`planVertexInsertion`・`planVertexRemoval` | PROJECT_ARCHITECTURE.md:406 |  |
| A3-5135 | 1062「区間の制御点の求め方は`Path.resolveSegmentControls」 | 区間の制御点の求め方は`Path.resolveSegmentControls`（描画・当たり判定・範囲選択・塗りの内側・書き出し・点の追加が共有。区間の種類による制御点の分岐の唯一の箇所） | 消す:ソース | `js/shapes/Path.js` `resolveSegmentControls` |  |  |
| A3-5136 | 1062「今の`#segmentControls`の本体を移したもの」 | `resolveSegmentControls`は今の`#segmentControls`の本体を移したもの（変更の記録） | 消す:経緯 |  |  |  |
| A3-5137 | 1062「結果は移す前とビット単位で同じ」 | 結果は移す前とビット単位で同じ（過去との比較） | 消す:経緯 |  |  |  |
| A3-5138 | 1062「今の曲線の読み替えは`PathJoinRules.chainSourceOf`」 | 今の曲線の読み替えは`PathJoinRules.chainSourceOf`、「直線は直線の区間1つ」は`segmentSpecsOf` | 消す:ソース | `js/shapes/PathJoinRules.js` `chainSourceOf`・`segmentSpecsOf` |  |  |
| A3-5139 | 1062「（`export`にした）」 | `chainSourceOf`を`export`にしたこと（変更の記録） | 消す:経緯 |  |  |  |
| A3-5140 | 1063「**モジュールの分担**：`shapes/PathVertexRules」 | `shapes/PathVertexRules`は状態なしで、輪郭の元への読み替え・区間の上の最も近い位置・ベジェの分割・足した／消した新しい図形の組み立てを行い、図形種別の分岐はここに閉じる | 消す:ソース | `js/shapes/PathVertexRules.js`（先頭の責務） |  |  |
| A3-5141 | 1063「`core/VertexEditRules`（状態なし。import」 | `core/VertexEditRules`は状態なしで、importは`InputModes`のみ。`DELETE_ROUTE`・`resolveDeleteRoute`・`resolveDoubleClickInsertTarget`を持つ | 消す:ソース | `js/core/VertexEditRules.js`（先頭の責務・import・export（コード）） | 66_VertexEditRules.md:2 |  |
| A3-5142 | 1063「`edit/PathVertexEditor`（`insertAt`」 | `edit/PathVertexEditor`は`insertAt`・`canRemoveSelectedVertices`・`removeSelectedVertices`を持ち、`beginEdit`／`commitEdit`の手順を担い、図形種別の分岐・ハンドル名の形式・操作モードの解釈を持たない。importは`core/VertexTargetRules`と`shapes/PathVertexRules`のみ | 消す:ソース | `js/edit/PathVertexEditor.js` `PathVertexEditor`（先頭の責務・依存の制約） |  |  |
| A3-5143 | 1063「Phase 12-02で`core/NudgeTargetRules`」 | importを`core/NudgeTargetRules`から替えたPhase（変更の記録） | 消す:経緯 |  |  |  |
| A3-5144 | 1063「`core/InputTracker`（`dblclick`の購読と」 | `core/InputTracker`は`dblclick`の購読と受け渡し・削除の入口の振り分けの呼び出し・照会・`#lastClickSuppressed`を持ち、`edit/`をimportしない | 消す:ソース | `js/core/InputTracker.js` `handleDoubleClick`・`deleteSelectionOrVertices`・`#lastClickSuppressed`・import（コード） |  |  |
| A3-5145 | 1063「`main.js`（生成・注入だけ）」 | `main.js`は生成・注入だけを持つ | 消す:ソース | `js/main.js`（`// 7.16.`のコメント） |  |  |
| A3-5146 | 1063「`core/KeyboardShortcuts`（対応表は変えない」 | `core/KeyboardShortcuts`の対応表は変えず、注入される`deleteSelection`のJSDocの説明だけ更新した（変更の記録） | 消す:経緯 |  |  |  |
| A3-5147 | 1063「Phase 12-01で変えないもの：」 | Phase 12-01で変えないもの（`VectorModel`・`HistoryManager`・`CanvasManager`・`PathSegmentKindRules`・`PathCornerRules`・`PathCornerEditor`・`io/`・`palette/`・`index.html`。削除ボタンの`title`も変えない） | 消す:経緯 |  |  |  |
| A3-5148 | 1064「**発注者の決定（2026-11-26。」 | 決定の見出し（日付つき。実装側の判断で変えてはならない） | 消す:経緯 |  |  |  |
| A3-5149 | 1064「(1) 頂点の選択（`A`）で線・パスの区間」 | 頂点の選択（`A`）で線・パスの区間の上をダブルクリックするとその位置に点が増える。選んでいない図形でも足す（相手はその位置をクリックしたときに当たる変えられる図形のうち一番手前で、輪郭から許容幅の内のときだけ。塗りの内側・空白・頂点のハンドルの上・円・弧・隠れた図形・ロックされた図形では足さない） | 消す:ソース | `js/core/VertexEditRules.js` `resolveDoubleClickInsertTarget`・`js/shapes/PathVertexRules.js` `planVertexInsertion`・`js/edit/PathVertexEditor.js` `insertAt` |  |  |
| A3-5150 | 1064「(2) 点を通る曲線の区間（`smooth`）」 | 点を通る曲線の区間（`smooth`）に足しても曲線のまま（足した点は前の曲線の上に乗り、角ではない。足した区間とその前後の区間の曲がり方が少しだけ変わることは許す） | 消す:ソース | `js/shapes/PathVertexRules.js` `planVertexInsertion` |  |  |
| A3-5151 | 1064「(3) `Delete`・`Backspace`・削除ボタン」 | `Delete`・`Backspace`・メニューの「削除」で選んだ点を消す。頂点の選択のとき点を1つも選んでいなければ削除は押せない見た目になる。選択（`V`）の削除・切り取りは変わらない | 消す:ソース | `js/core/InputTracker.js` `deleteSelectionOrVertices`・`canDeleteSelectionOrVertices`・`js/edit/PathVertexEditor.js` `canRemoveSelectedVertices` |  |  |
| A3-5152 | 1064「決定の文言のまま」 | 削除ボタン（🗑）という決定の文言のまま写したこと（決定の経緯） | 消す:経緯 |  |  |  |
| A3-5153 | 1064「頂点の選択では今のまま何もしない」 | 選択（`V`）の削除・切り取りは変えない（頂点の選択では今のまま何もしない） | 消す:経緯 |  |  |  |
| A3-5154 | 1064「**3章18.の発注者の決定(4)」 | 3章18.の発注者の決定(4)(8)を、この決定（2026-11-26）で変えた | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:860「発注者の決定」 |  |
| A3-5155 | 1064「(4) 途中の点を消したとき前後の点は」 | 途中の点を消したとき前後の点は区間でつなぐ。種類は前後の区間に合わせる（両方`line`→`line`、両方`bezier`→前の`control1`と後の`control2`の`bezier`、それ以外→`smooth`。続いた点をまとめて消したときは消した点にかかる区間すべてを見て同じ規則） | 消す:ソース | `js/shapes/PathVertexRules.js` `connectRun` |  |  |
| A3-5156 | 1064「(5) 点を減らしすぎたときは一段ずつ」 | 点を減らしすぎたときは一段ずつ形を落とす（閉じたパスが点2つ→開いた線、点1つ以下→図形ごと消える。矩形は1点で三角形、隣り合う2点・向かい合う2点で開いた線。今の曲線は1点で直線） | 消す:ソース | `js/shapes/PathVertexRules.js` `buildRemovedPath`・`buildRemovedCurve`・`planVertexRemoval` |  |  |
| A3-5157 | 1065「**計画で決めたこと（REQの文言から」 | 計画で決めたことの見出し（REQの文言から一意に決まらなかった点） | 消す:経緯 |  |  |  |
| A3-5158 | 1065「(a) 閉じたパスが点2つになり」 | 閉じたパスが点2つになり、消した点に触れていない区間が無いとき（矩形の向かい合う2点を消すなど）の「つないだ区間1つ」は、番号の小さい方の点`a`から大きい方の点`b`への向き（区間`a`〜`b−1`）の`run`をつなぐ | 消す:ソース | `js/shapes/PathVertexRules.js` `buildRemovedPath`（JSDoc。残り2点の扱い） |  |  |
| A3-5159 | 1065「(b) 残った点2つの開いた線は`path`」 | 残った点2つの開いた線は`path`で表し`line`にはしない（一覧の名前は元のまま）。今の曲線の点を消したときだけ`Line`にする | 消す:ソース | `js/shapes/PathVertexRules.js` `buildRemovedPath`・`buildRemovedCurve`・`js/edit/PathVertexEditor.js` `PathVertexEditor`（`keepId: true`で名前を引き継ぐ） |  |  |
| A3-5160 | 1065「(c) `Ctrl`・`Shift`・`Alt`を押したまま」 | `Ctrl`・`Shift`・`Alt`を押したままのダブルクリックでも点を足す（修飾キーを見ない） | 消す:ソース | `js/core/InputTracker.js` `handleDoubleClick`（JSDoc。修飾キーは見ない） |  |  |
| A3-5161 | 1065「`Ctrl`のダブルクリックでは1回目・2回目」 | `Ctrl`のダブルクリックでは1回目・2回目のクリックで図形の選択の追加・解除が起きるが、最後は足した図形だけが選ばれる | 移す:JSDoc | `js/core/InputTracker.js` `handleDoubleClick` |  |  |
| A3-5162 | 1065「(d) 2回目のクリックが閾値を超えたドラッグ」 | 2回目のクリックが閾値を超えたドラッグとして抑止されたときに続くダブルクリックでは、点を足さない（`#lastClickSuppressed`） | 消す:ソース | `js/core/InputTracker.js` `#lastClickSuppressed`・`js/core/VertexEditRules.js` `resolveDoubleClickInsertTarget` |  |  |
| A3-5163 | 1065「(e) 最も近い位置が頂点と同じ」 | 最も近い位置が頂点と同じ（`t`が0か1）ときは足さない | 消す:ソース | `js/shapes/PathVertexRules.js` `planVertexInsertion` |  |  |
| A3-5164 | 1065「(f) 点を足した直後のカーソルの形」 | 点を足した直後のカーソルの形は次にマウスを動かすまで前のまま | 消す:重なる | A3-5126 | PROJECT_ARCHITECTURE.md:1060「点を足した直後のカーソル」 |  |
| A3-5165 | 1065「(g) 点を足すかの許容幅は折れ線の近似」 | 点を足すかの許容幅は折れ線の近似（区間ごとに100の小区間）の距離で測る。パス・直線・矩形は各図形の`hitTest`と同じ測り方 | 消す:ソース | `js/shapes/PathVertexRules.js` `findNearestSegmentLocation`・`SegmentLocation`（`distance`の説明） |  |  |
| A3-5166 | 1065「今の曲線（`curve`）の`hitTest`は101個」 | 今の曲線（`curve`）の`hitTest`は101個の点までの距離で測るため、許容幅のちょうど境目では「クリックでは当たるのに足さない（またはその逆）」がごくわずかに起き得る（許容） | 移す:JSDoc | `js/shapes/PathVertexRules.js` `planVertexInsertion` |  |  |
| A3-5167 | 1065「(h) `VectorModel.deleteShapes`を点の削除」 | `VectorModel.deleteShapes`を点の削除で図形ごと消えるときに使う（フォルダは空になっても残す。`rearrangeItems`＋`RemovalRules`は空になったフォルダを消すため使わない） | 消す:ソース | `js/core/VectorModel.js` `deleteShapes`（フォルダは空になっても残す。フォルダごとの削除は`rearrangeItems`）・`js/edit/PathVertexEditor.js` `removeSelectedVertices` |  |  |
| A3-5168 | 1065「(i) `VectorModel.replaceShape`のJSDoc」 | 選択集合の不変条件は「選択モード・頂点の選択モード以外では空」で、頂点の選択からの`select: true`はこれを崩さない | 消す:ソース | `js/core/VectorModel.js` `replaceShape`（JSDocの前提）・`js/edit/PathVertexEditor.js` `PathVertexEditor`（クラスJSDoc） |  |  |
| A3-5169 | 1065「は古かった（選択集合の不変条件は」 | `replaceShape`のJSDocの記述が古かったこと（JSDocを直した経緯） | 消す:経緯 |  |  |  |
| A3-5170 | 1065「Phase 12-01では`VectorModel.js`を変えず」 | Phase 12-01では`VectorModel.js`を変えず、`_doc/arch/03_VectorModel.md`に正しい記述を残し、JSDocはInterruptで直した（作業の経緯） | 消す:経緯 |  |  |  |
| A3-5171 | 1065「(j) `PathVertexEditor.#collectTargets`は」 | `#collectTargets`が以前は`PathCornerEditor.#collectTargets`と同じ手順の写しだったこと（変更の記録） | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:1061「Phase 12-01の時点では`」 |  |
| A3-5172 | 1065「写しだった。Phase 12-02で」 | Phase 12-02で`collectVertexTargets`へ括り、ふるまいは変えていない（変更の記録） | 消す:経緯 |  |  |  |
| A3-5173 | 1065「3つの手順（`PathCornerEditor`」 | `PathCornerEditor`・`PathVertexEditor`・`PathSplitEditor`の3つの手順が`collectVertexTargets`を共有する | 消す:ソース | `js/core/VertexTargetRules.js` `collectVertexTargets`・`js/edit/PathCornerEditor.js` `PathCornerEditor`（import（コード）） | 67_VertexTargetRules.md:2 |  |
| A3-5174 | 1066「**「曲線に」との関係**：Phase 12-01の時点で」 | 「曲線に」との関係の見出しと、Phase 12-01の時点で`PathSegmentKindRules`・`PathCornerEditor`を変えていないこと・Phase 12-02で括り直したこと（`buildCurvedPath`の結果・`#remapSelectedVertices`はそのまま） | 消す:経緯 |  |  |  |
| A3-5175 | 1066「点の追加は別の規則`PathVertexRules`」 | 点の追加は別の規則`PathVertexRules`・別の手順`PathVertexEditor`で、共有するのは`Path.resolveSegmentControls`・`PathJoinRules.segmentSpecsOf`・`chainSourceOf`だけ | 消す:ソース | `js/shapes/PathVertexRules.js`（import（コード））・`js/edit/PathVertexEditor.js` `PathVertexEditor`（依存の制約） |  |  |
| A3-5176 | 1066「（Phase 12-01の時点で）共有するのは」 | 共有するものを述べた時点（Phase 12-01）の注記 | 消す:経緯 |  |  |  |
| A3-5177 | 1066「テスト（`PathVertexRules.insert.test.js」 | テスト（`PathVertexRules.insert.test.js`）で「曲線に」の結果が今の値のままであることを確かめている | 消す:ソース | `test/shapes/PathVertexRules.insert.test.js`（先頭の責務。「曲線に」の結果が変わらないことを検証） |  |  |
| A3-5178 | 1067「**確認の状況**：判定・計算・手順は」 | Phase 12-01の判定・計算・手順（`PathVertexRules.locate/insert/remove`・`VertexEditRules`・`PathVertexEditor`ほか）を`node --test`で確かめた記録（3801件すべて合格） | 消す:経緯 |  |  |  |
| A3-5179 | 1067「既存のテストの値を変えたものは無い」 | 既存のテストの値を変えたものは無い（過去との比較） | 消す:経緯 |  |  |  |
| A3-5180 | 1067「DOMのため`node --test`で確かめられない」 | DOMのため`node --test`で確かめられない | 消す:重なる | A3-3300 | PROJECT_ARCHITECTURE.md:1050・1051・1053・1055 |  |
| A3-5187 | 1067「DOMのため`node --test`で確かめられない」 | `dblclick` の購読・`handleDoubleClick`・削除の入口の振り分け（`InputTracker`）・`main.js` の配線・ブラウザのダブルクリックの判定・カーソルの形・メニューの「削除」の見た目の切り替わりは、テストプレイで確かめる範囲 | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:1050・1051・1053・1055 |  |
| A3-5181 | 1067「確認項目は`_log/res/261126_1751」 | 確認項目の置き場（RESの5章末尾）への参照 | 消す:経緯 |  |  |  |
