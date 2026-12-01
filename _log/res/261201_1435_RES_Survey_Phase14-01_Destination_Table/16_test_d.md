# 16_test.md (d) 行き先の表

元の資料: `./_doc/arch/16_test.md`
覆う行の範囲: 236〜307行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 16-1501 | 236「**Phase 11-01の新設・追加分**」 | Phase 11-01の新設・追加の件数の記録 | 消す:経緯 |  |  |  |
| 16-1502 | 237「（26件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1503 | 237「`ITEM_KIND`（値・凍結）」 | ItemTreeRulesのテストの検証範囲 | 消す:ソース | `test/core/ItemTreeRules.test.js`（各ケース名・コード） |  |  |
| 16-1504 | 238「（29件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1505 | 238「`normalizeItemName`（文字列でない」 | ItemAttributeRulesのテストの検証範囲 | 消す:ソース | `test/core/ItemAttributeRules.test.js`（各ケース名・コード） |  |  |
| 16-1506 | 239「（22件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1507 | 239「`getItems`・`commitDraft`（曲線」 | VectorModelのアイテムの入れ子のテストの検証範囲 | 消す:ソース | `test/core/VectorModel.items.test.js`（各ケース名・コード） |  |  |
| 16-1508 | 240「（26件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1509 | 240「当時の版4（今は5）の書き出し」 | 版の数字の過去との比較の記録 | 消す:経緯 |  |  |  |
| 16-1510 | 240「（キー順）・往復（200段の入れ子）」 | DocumentSerializerの書き出し・往復・読み込み・移行・全体失敗のテストの検証範囲 | 消す:ソース | `test/io/DocumentSerializer.items.test.js`（各ケース名・コード） |  |  |
| 16-1511 | 240「版1・2から当時は4（今は5）まで」 | 版の数字の過去との比較の記録 | 消す:経緯 |  |  |  |
| 16-1512 | 240「当時は版5以上（今は版6以上）」 | 版の数字の過去との比較の記録 | 消す:経緯 |  |  |  |
| 16-1513 | 241「（9件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1514 | 241「`elements`・`bounds`が素の配列と同じ」 | SpriteSerializerのアイテムを受けた書き出しのテストの検証範囲 | 消す:ソース | `test/io/SpriteSerializer.items.test.js`（各ケース名・コード） |  |  |
| 16-1515 | 241「（Phase 11-06aで入力を`withSource`」 | 入力を替えた経緯の記録 | 消す:経緯 |  |  |  |
| 16-1516 | 242「`test/edit/*.items.test.js`（実物の」 | edit/の各 items テストの検証範囲（入れ子の取り消し/やり直し・名前・表示・ロック・所属が保たれ記録1件） | 消す:ソース | `test/edit/SnapshotAdapter.items.test.js`・`test/edit/ShapeInserter.items.test.js`・`test/edit/ClipboardController.items.test.js`・`test/edit/CanvasFileOperations.items.test.js`・`test/edit/CanvasLibrary.items.test.js`・`test/edit/PathJoiner.items.test.js`・`test/edit/EndpointSnapper.items.test.js`・`test/edit/PathCornerEditor.items.test.js`・`test/edit/TransformInputEditor.items.test.js`・`test/edit/ShapeOrderEditor.items.test.js`（各ケース名・コード） |  |  |
| 16-1517 | 242「`SnapshotAdapter`（10件。」 | 各テストファイルの件数の記録 | 消す:経緯 |  |  |  |
| 16-1518 | 242「これらは「注入される依存」の例外」 | テストの件数の数え方に加わった旨の記録 | 消す:経緯 |  | 16_test.md:10・56 |  |
| 16-1519 | 243「既存への追加：`test/core/」 | 既存2ファイルへの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1520 | 243「`getTypeLabel`の6種と未知」 | ShapeFactory.getTypeLabelのテストの検証範囲 | 消す:ソース | `test/core/ShapeFactory.test.js`（各ケース名・コード） |  |  |
| 16-1521 | 243「JS・JSONから読むと`items`に入れ子」 | FileContentReaderがitemsを返すことのテストの検証範囲 | 消す:ソース | `test/io/FileContentReader.test.js`（各ケース名・コード） |  |  |
| 16-1522 | 244「**書き換えた既存のテスト（Phase 11-01）**」 | Phase 11-01で書き換えた既存テストの記録 | 消す:経緯 |  |  |  |
| 16-1523 | 245「**件数（Phase 11-01完了時）**」 | Phase 11-01完了時のテスト件数の記録 | 消す:経緯 |  |  |  |
| 16-1524 | 246「**Phase 11-02の新設・追加分**」 | Phase 11-02の新設・追加の件数の記録 | 消す:経緯 |  |  |  |
| 16-1525 | 247「（31件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1526 | 247「`buildItemRows`（前面が先頭」 | ItemListRulesのテストの検証範囲（行の並び・押下の判定・ホバー・名前編集） | 消す:ソース | `test/core/ItemListRules.test.js`（各ケース名・コード） |  |  |
| 16-1527 | 248「（16件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1528 | 248「ふつうのクリック（押した行だけ」 | ListSelectionRulesのテストの検証範囲 | 消す:ソース | `test/core/ListSelectionRules.test.js`（各ケース名・コード） |  |  |
| 16-1529 | 249「（22件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1530 | 249「`resolveVisibleRowRange`（先頭」 | ListScrollRulesのテストの検証範囲 | 消す:ソース | `test/core/ListScrollRules.test.js`（各ケース名・コード） |  |  |
| 16-1531 | 250「（10件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1532 | 250「`THUMBNAIL_SIZE_PX`が28」 | ThumbnailRulesのテストの検証範囲 | 消す:ソース | `test/core/ThumbnailRules.test.js`（各ケース名・コード） |  |  |
| 16-1533 | 251「（10件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1534 | 251「偽の`<canvas>`・偽の図形」 | ThumbnailRendererのテストの検証範囲（描画命令の記録を見るだけでピクセルは確認しない） | 消す:ソース | `test/core/ThumbnailRenderer.test.js`（各ケース名・コード） |  |  |
| 16-1535 | 252「（5件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1536 | 252「名前が変わるとき`true`・通知1回」 | VectorModel.renameItemのテストの検証範囲 | 消す:ソース | `test/core/VectorModel.renameItem.test.js`（各ケース名・コード） |  |  |
| 16-1537 | 253「（6件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1538 | 253「偽の依存（変わるときは`beginEdit`」 | ItemRenameEditorのテストの検証範囲（偽の依存と実物の組み合わせ） | 消す:ソース | `test/edit/ItemRenameEditor.test.js`（各ケース名・コード） |  |  |
| 16-1539 | 253「これは「注入される依存」の例外」 | テストの件数の数え方に加わった旨の記録 | 消す:経緯 |  | 16_test.md:10・56 |  |
| 16-1540 | 254「既存への追加：`test/core/」 | 既存2ファイルへの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1541 | 254「`applyItemRename`＝前後の空白を除く」 | applyItemRenameのテストの検証範囲 | 消す:ソース | `test/core/ItemAttributeRules.test.js`（各ケース名・コード） |  |  |
| 16-1542 | 254「`getShapeBounds`＝正本（図形1つの」 | ShapeExtentReader.getShapeBoundsのテストの検証範囲 | 消す:ソース | `test/edit/ShapeExtentReader.test.js`（各ケース名・コード） |  |  |
| 16-1543 | 255「**書き換えた既存のテスト（Phase 11-02）**」 | 書き換えが無かった旨の記録 | 消す:経緯 |  |  |  |
| 16-1544 | 256「**テストできない箇所（11-02の追加）**」 | Phase 11-02で追加したテストできない箇所と実ブラウザの確認の状況の記録 | 消す:経緯 |  |  |  |
| 16-1545 | 257「**件数（Phase 11-02完了時）**」 | Phase 11-02完了時のテスト件数の記録 | 消す:経緯 |  |  |  |
| 16-1546 | 258「**Phase 11-03の新設・追加分**」 | Phase 11-03の新設・追加の件数の記録 | 消す:経緯 |  |  |  |
| 16-1547 | 259「（新設・12件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1548 | 259「`resolveInsertTarget`の規則1〜5のすべて」 | 描き込む先の規則のテストの検証範囲（今のテストは`resolveNextInsertTarget`・`resolveRowInsertTarget`・`resolveInsertMark`等を検証する） | 消す:ソース | `test/core/InsertTargetRules.test.js`（各ケース名・コード） |  | 相違 |
| 16-1549 | 260「（新設・38件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1550 | 260「実物の`VectorModel`で、描き込む先の持ち方」 | VectorModelの描き込む先の持ち方の全経路のテストの検証範囲（今は`reorderShapes`ではなく`rearrangeItems`で作る形） | 消す:ソース | `test/core/VectorModel.insertTarget.test.js`（各ケース名・コード） |  | 相違 |
| 16-1551 | 261「（新設・32件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1552 | 261「動かす行、ドロップ位置」 | 行のドラッグの規則のテストの検証範囲（今のテストは`resolveDropPlace`・`resolvePlaceMark`・`resolveAutoScrollTop`等を検証する） | 消す:ソース | `test/core/ListDragRules.test.js`（各ケース名・コード） |  | 相違 |
| 16-1553 | 262「（新設・10件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1554 | 262「貼り付け・同じ位置に貼り付け・複製」 | ShapeInserterの描き込む先への挿入のテストの検証範囲 | 消す:ソース | `test/edit/ShapeInserter.insertTarget.test.js`（各ケース名・コード） |  |  |
| 16-1555 | 263「（新設・8件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1556 | 263「実物の`VectorModel`で、続けて引いて終えた線」 | EndpointSnapperの描き込む先のテストの検証範囲 | 消す:ソース | `test/edit/EndpointSnapper.insertTarget.test.js`（各ケース名・コード） |  |  |
| 16-1557 | 264「（新設・9件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1558 | 264「実物の通し。描く → 取り消す」 | 描き込む先の通しのテストの検証範囲 | 消す:ソース | `test/edit/InsertTarget.flow.test.js`（各ケース名・コード） |  |  |
| 16-1559 | 265「既存への追加：`test/core/」 | 既存6ファイルへの追加・消した件数の記録 | 消す:経緯 |  |  |  |
| 16-1560 | 265「`resolveUserClickSelection`の4件＋規則」 | SelectionRulesのresolveUserClickSelectionのテストの検証範囲 | 消す:ソース | `test/core/SelectionRules.test.js`（各ケース名・コード） |  |  |
| 16-1561 | 265「`canSetInsertTargetByRow`・`canStartRowDrag`」 | ItemListRulesのテストの検証範囲（行に描き込む先を決められるか・行のドラッグを始められるか・押した行を選ぶか） | 消す:ソース | `test/core/ItemListRules.test.js`（各ケース名・コード） |  |  |
| 16-1562 | 265「`hasHighlightChanged`」 | ListScrollRules.hasHighlightChangedのテストの検証範囲 | 消す:ソース | `test/core/ListScrollRules.test.js`（各ケース名・コード） |  |  |
| 16-1563 | 265「`applyOrder`の偽の依存2件・実物4件」 | ShapeOrderEditorの`applyOrder`のテスト（今は無い当時の記録） | 消す:経緯 |  |  |  |
| 16-1564 | 265「行のドラッグ中を想定した`isDragging`」 | KeyboardShortcutsの行のドラッグ中の不実行とEscの取りやめのテストの検証範囲 | 消す:ソース | `test/core/KeyboardShortcuts.keydown.test.js`（各ケース名・コード） |  |  |
| 16-1565 | 265「`insertItemsAbove`）、`test/core/Sel」 | ItemTreeRulesの`insertItemsAbove`のテスト（今は無い当時の記録） | 消す:経緯 |  |  |  |
| 16-1566 | 265「なお、この項のテストが扱う」 | テストが扱った関数が今のjs/に無い旨（当時の記録） | 消す:経緯 |  |  |  |
| 16-1567 | 266「**書き換えた既存のテスト（Phase 11-03）**」 | Phase 11-03で書き換えた既存テストの記録 | 消す:経緯 |  |  |  |
| 16-1568 | 267「**テストできない箇所（11-03の追加）**」 | Phase 11-03で追加したテストできない箇所と実ブラウザの確認の状況の記録 | 消す:経緯 |  |  |  |
| 16-1569 | 268「**件数（Phase 11-03完了時）**」 | Phase 11-03完了時のテスト件数の記録 | 消す:経緯 |  |  |  |
| 16-1570 | 269「**Phase 11-04aの新設・追加分**」 | Phase 11-04aの新設・追加の件数の記録 | 消す:経緯 |  |  |  |
| 16-1571 | 270「（新設・38件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1572 | 270「`itemIdOf`・`hasGroupItem`、`wrapUnits`」 | GroupTreeRulesのテストの検証範囲（`hasGroupItem`は今は無い） | 消す:ソース | `test/core/GroupTreeRules.test.js`（各ケース名・コード） |  | 相違 |
| 16-1573 | 271「（新設・26件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1574 | 271「`resolveGroupCandidates`（指定が優先」 | GroupSelectionRulesのテストの検証範囲 | 消す:ソース | `test/core/GroupSelectionRules.test.js`（各ケース名・コード） |  |  |
| 16-1575 | 272「（新設・16件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1576 | 272「`setCollapsed`（閉じる＝」 | GroupCollapseRulesのテストの検証範囲 | 消す:ソース | `test/core/GroupCollapseRules.test.js`（各ケース名・コード） |  |  |
| 16-1577 | 273「（新設・8件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1578 | 273「`canEditGroups`（選択モードだけ）」 | GroupCommandRulesのテストの検証範囲 | 消す:ソース | `test/core/GroupCommandRules.test.js`（各ケース名・コード） |  |  |
| 16-1579 | 274「（新設・28件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1580 | 274「から移した7件を含む15件」 | ItemListRules.test.jsから移した件数の記録 | 消す:経緯 |  |  |  |
| 16-1581 | 274「フォルダの行・深さ・`ancestorIds`」 | ItemRowRulesのテストの検証範囲 | 消す:ソース | `test/core/ItemRowRules.test.js`（各ケース名・コード） |  |  |
| 16-1582 | 275「（新設・8件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1583 | 275「`Ctrl`+`G`は`group`、」 | KeyboardShortcutsのフォルダのキーのテストの検証範囲 | 消す:ソース | `test/core/KeyboardShortcuts.group.test.js`（各ケース名・コード） |  |  |
| 16-1584 | 276「（新設・19件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1585 | 276「`setGroupCollapsed`（戻り値」 | VectorModelの折りたたみのテストの検証範囲 | 消す:ソース | `test/core/VectorModel.collapse.test.js`（各ケース名・コード） |  |  |
| 16-1586 | 277「（新設・24件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1587 | 277「フォルダの選択の持ち方の全経路」 | VectorModelのフォルダの選択のテストの検証範囲 | 消す:ソース | `test/core/VectorModel.groupSelection.test.js`（各ケース名・コード） |  |  |
| 16-1588 | 278「（新設・21件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1589 | 278「まとめる（`group-`のidと」 | VectorModel.rearrangeItemsのテストの検証範囲 | 消す:ソース | `test/core/VectorModel.rearrangeItems.test.js`（各ケース名・コード） |  |  |
| 16-1590 | 279「（新設・10件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1591 | 279「閉じているときだけ`collapsed: true`」 | DocumentSerializerの折りたたみの書き出し・読み込み・往復のテストの検証範囲 | 消す:ソース | `test/io/DocumentSerializer.collapsed.test.js`（各ケース名・コード） |  |  |
| 16-1592 | 279「版は当時の4のまま（今は5）」 | 版の数字の過去との比較の記録 | 消す:経緯 |  |  |  |
| 16-1593 | 279「（Phase 11-06aで`source`から替えた）」 | 入力を替えた経緯の記録 | 消す:経緯 |  |  |  |
| 16-1594 | 280「（新設・6件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1595 | 280「`requestSave`による折りたたみの自動保存」 | CanvasLibraryの折りたたみの自動保存のテストの検証範囲 | 消す:ソース | `test/edit/CanvasLibrary.collapse.test.js`（各ケース名・コード） |  |  |
| 16-1596 | 281「（新設・11件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1597 | 281「`capture`の`document`に`collapsed`が出ない」 | SnapshotAdapterの折りたたみ・フォルダの選択のテストの検証範囲 | 消す:ソース | `test/edit/SnapshotAdapter.groups.test.js`（各ケース名・コード） |  |  |
| 16-1598 | 282「（新設・21件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1599 | 282「偽の依存での呼び出し順（まとめる」 | GroupEditorのテストの検証範囲 | 消す:ソース | `test/edit/GroupEditor.test.js`（各ケース名・コード） |  |  |
| 16-1600 | 283「（新設・13件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1601 | 283「フォルダの中の図形はその中だけで動く」 | ShapeOrderEditorのフォルダを含む重なり順のテストの検証範囲 | 消す:ソース | `test/edit/ShapeOrderEditor.groups.test.js`（各ケース名・コード） |  |  |
| 16-1602 | 284「（新設・18件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1603 | 284「実物（`VectorModel`・`SnapshotAdapter`」 | フォルダの基本操作の通しのテストの検証範囲 | 消す:ソース | `test/edit/GroupEditor.flow.test.js`（各ケース名・コード） |  |  |
| 16-1604 | 284「Phase 11-06aで入力を替えた」 | 入力を替えた経緯の記録 | 消す:経緯 |  |  |  |
| 16-1605 | 285「既存への追加：`test/core/」 | 既存3ファイルへの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1606 | 285「フォルダの`collapsed`が`true`以外」 | ItemAttributeRulesのcollapsedの整えのテストの検証範囲 | 消す:ソース | `test/core/ItemAttributeRules.test.js`（各ケース名・コード） |  |  |
| 16-1607 | 285「`canStartRowDrag`の`hasGroups`」 | ItemListRulesのフォルダ関連のテストの検証範囲 | 消す:ソース | `test/core/ItemListRules.test.js`（各ケース名・コード） |  |  |
| 16-1608 | 285「へ移して消した。計35件」 | buildItemRowsのテストを移して消した件数の記録 | 消す:経緯 |  |  |  |
| 16-1609 | 285「`resolveRowClickSelection`＝ふつう」 | ListSelectionRules.resolveRowClickSelectionのテストの検証範囲 | 消す:ソース | `test/core/ListSelectionRules.test.js`（各ケース名・コード） |  |  |
| 16-1610 | 286「**書き換えた既存のテスト（Phase 11-04a）**」 | Phase 11-04aで書き換えた既存テストの記録 | 消す:経緯 |  |  |  |
| 16-1611 | 287「**テストできない箇所（11-04aの追加）**」 | Phase 11-04aで追加したテストできない箇所と実ブラウザの確認の状況の記録 | 消す:経緯 |  |  |  |
| 16-1612 | 288「**件数（Phase 11-04a完了時）**」 | Phase 11-04a完了時のテスト件数の記録 | 消す:経緯 |  |  |  |
| 16-1613 | 289「**Phase 11-04bの新設・追加分**」 | Phase 11-04bの新設・追加の件数の記録 | 消す:経緯 |  |  |  |
| 16-1614 | 290「（新設・40件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1615 | 290「`PLACE_KIND`・`findItemLocation`」 | ItemPlaceRulesのテストの検証範囲 | 消す:ソース | `test/core/ItemPlaceRules.test.js`（各ケース名・コード） |  |  |
| 16-1616 | 290「旧`insertItemsAbove`と同じ値の5件」 | 旧関数と同じ値の件数の記録 | 消す:経緯 |  |  |  |
| 16-1617 | 291「（新設・18件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1618 | 291「`addShapesWithNewIds`の`place`（」 | VectorModel.addShapesWithNewIdsのplace・asUnitsのテストの検証範囲 | 消す:ソース | `test/core/VectorModel.addPlace.test.js`（各ケース名・コード） |  |  |
| 16-1619 | 292「（新設・30件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1620 | 292「実物（`VectorModel`・`ShapeInserter`（」 | ClipboardControllerのフォルダの形でのコピー・貼り付け・複製・切り取りのテストの検証範囲 | 消す:ソース | `test/edit/ClipboardController.groups.test.js`（各ケース名・コード） |  |  |
| 16-1621 | 293「（新設・15件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1622 | 293「偽の依存で`moveTo`の呼び出し順」 | ShapeOrderEditor.moveToのテストの検証範囲 | 消す:ソース | `test/edit/ShapeOrderEditor.move.test.js`（各ケース名・コード） |  |  |
| 16-1623 | 294「（新設・24件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1624 | 294「実物（`VectorModel`・`SnapshotAdapter`」 | フォルダのドラッグ・描き込む先・複製の通しのテストの検証範囲 | 消す:ソース | `test/edit/FolderDragTargetCopy.flow.test.js`（各ケース名・コード） |  |  |
| 16-1625 | 295「既存の増減（最終の件数。」 | 既存12ファイルの件数の増減の記録 | 消す:経緯 |  |  |  |
| 16-1626 | 296「**消したテストファイル（Phase 11-04b）**」 | 消したテストファイルとその件の移し先の記録 | 消す:経緯 |  |  |  |
| 16-1627 | 297「**書き換えた既存のテスト（Phase 11-04b）**」 | Phase 11-04bで書き換えた既存テストの記録 | 消す:経緯 |  |  |  |
| 16-1628 | 298「**テストできない箇所（11-04bの追加）**」 | Phase 11-04bで追加したテストできない箇所と実ブラウザの確認の状況の記録 | 消す:経緯 |  |  |  |
| 16-1629 | 299「**件数（Phase 11-04b完了時）**」 | Phase 11-04b完了時のテスト件数の記録 | 消す:経緯 |  |  |  |
| 16-1630 | 300「**Phase 11-05の新設・追加分**」 | Phase 11-05の新設・追加の件数の記録 | 消す:経緯 |  |  |  |
| 16-1631 | 301「新設（`test/core/`）：」 | 新設5ファイルの件数の記録 | 消す:経緯 |  |  |  |
| 16-1632 | 301「`ItemStateRules.test.js`（28件。」 | 各テストファイルの件数の記録 | 消す:経緯 |  |  |  |
| 16-1633 | 301「`listItemStates`・`listVisibleShapes`」 | ItemStateRulesのテストの検証範囲 | 消す:ソース | `test/core/ItemStateRules.test.js`（各ケース名・コード） |  |  |
| 16-1634 | 301「`resolveRemoval`＝図形・フォルダの分け方」 | RemovalRulesのテストの検証範囲 | 消す:ソース | `test/core/RemovalRules.test.js`（各ケース名・コード） |  |  |
| 16-1635 | 301「`resolveSoloToggle`＝目標の値」 | SoloVisibilityRulesのテストの検証範囲 | 消す:ソース | `test/core/SoloVisibilityRules.test.js`（各ケース名・コード） |  |  |
| 16-1636 | 301「表示・ロックの照会・`setItemStates`の通知」 | VectorModelの表示・ロックの照会のテストの検証範囲 | 消す:ソース | `test/core/VectorModel.itemStates.test.js`（各ケース名・コード） |  |  |
| 16-1637 | 301「実物の`VectorModel`と規則の関数で、」 | InputTrackerと同じ受け渡しのEditableHitのテストの検証範囲 | 消す:ソース | `test/core/EditableHit.test.js`（各ケース名・コード） |  |  |
| 16-1638 | 302「新設（`test/edit/`。実物の」 | 新設6ファイルの件数の記録 | 消す:経緯 |  |  |  |
| 16-1639 | 302「`ItemStateEditor.test.js`（18件。」 | 各テストファイルの件数の記録 | 消す:経緯 |  |  |  |
| 16-1640 | 302「偽の依存での呼び出し順6・実物での」 | ItemStateEditorのテストの検証範囲 | 消す:ソース | `test/edit/ItemStateEditor.test.js`（各ケース名・コード） |  |  |
| 16-1641 | 302「`NudgeEditor`・`PositionInputEditor`」 | 移動・変形・外枠・整列の対象が変えられる図形だけであることのテストの検証範囲 | 消す:ソース | `test/edit/EditableTargets.move.test.js`（各ケース名・コード） |  |  |
| 16-1642 | 302「削除7・切り取り4・`Alt`＋ドラッグ3」 | 削除・切り取り・Alt+ドラッグの対象のテストの検証範囲 | 消す:ソース | `test/edit/EditableTargets.removal.test.js`（各ケース名・コード） |  |  |
| 16-1643 | 302「`PathJoiner`・`ShapeStyleEditor`・`StyleEyedropper`」 | 結合・色と線と塗り・スポイトの対象のテストの検証範囲 | 消す:ソース | `test/edit/EditableTargets.style.test.js`（各ケース名・コード） |  |  |
| 16-1644 | 302「隠れ・ロック・フォルダ越しの吸い付き」 | EndpointSnapperの隠れ・ロックの扱いのテストの検証範囲 | 消す:ソース | `test/edit/EndpointSnapper.itemStates.test.js`（各ケース名・コード） |  |  |
| 16-1645 | 302「隠す・ロック、フォルダの切り替え」 | 表示・ロックの通しのテストの検証範囲 | 消す:ソース | `test/edit/VisibilityAndLock.flow.test.js`（各ケース名・コード） |  |  |
| 16-1646 | 303「新設（`test/io/`）：」 | 新設1ファイルの記録 | 消す:経緯 |  |  |  |
| 16-1647 | 303「（12件。隠れた図形が」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-1648 | 303「隠れた図形が`elements`・`bounds`に無く」 | SpriteSerializerの隠れた図形の書き出しのテストの検証範囲 | 消す:ソース | `test/io/SpriteSerializer.visibility.test.js`（各ケース名・コード） |  |  |
| 16-1649 | 303「Phase 11-06aで`source`から替えた」 | 入力を替えた経緯の記録 | 消す:経緯 |  |  |  |
| 16-1650 | 303「当時の版4（今は5）・キーの並び」 | 版の数字の過去との比較の記録 | 消す:経緯 |  |  |  |
| 16-1651 | 304「既存の増減（最終の件数。」 | 既存2ファイルの件数の増減の記録 | 消す:経緯 |  |  |  |
| 16-1652 | 305「**書き換えた既存のテスト（Phase 11-05）**」 | Phase 11-05で書き換えた既存テストの記録 | 消す:経緯 |  |  |  |
| 16-1653 | 306「**テストできない箇所（11-05の追加）**」 | Phase 11-05で追加したテストできない箇所と実ブラウザの確認の状況の記録 | 消す:経緯 |  |  |  |
| 16-1654 | 307「**件数（Phase 11-05完了時）**」 | Phase 11-05完了時のテスト件数の記録 | 消す:経緯 |  |  |  |
