# 64_RemovalRules.md の行き先の表

* 元の資料: `./_doc/arch/64_RemovalRules.md`
* 表が覆う行の範囲: 1〜12行（全12行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 64-001 | 1「選んでいるまとまりのうち、消えるもの・残すもの・写すものを求める規則」 | RemovalRulesの責務：選んでいるまとまりのうち、消えるもの・残すもの・写すものを求める規則resolveRemovalを、状態を持たない関数として提供する（削除・切り取り・Alt＋ドラッグの複製の共通の規則）。 | 消す:ソース | `js/core/RemovalRules.js` 先頭の責務定義 |  |  |
| 64-002 | 1「（Phase 11-05で新設。」 | Phase 11-05で新設という記録。 | 消す:経緯 |  |  |  |
| 64-003 | 2「**公開**：`resolveRemoval(items, unitIds)`」 | 公開はresolveRemovalとtypedef RemovalResult（{ nextItems, copies, copyUnitIds }）。 | 消す:ソース | `js/core/RemovalRules.js` `RemovalResult`（export・typedef（コード）） |  |  |
| 64-004 | 3「**`resolveRemoval(items, unitIds)`** → `{ nextItems, copies」 | resolveRemovalはunitIds（互いに含み合わないまとまりのid）からeditable＝collectEditableIdsを求め、まとまりとその中を再帰（splitUnit）で残るものと写すものへ分ける。結果はnextItems・copies・copyUnitIds、何も消えなければnull。 | 消す:ソース | `js/core/RemovalRules.js` `resolveRemoval`（JSDoc）・`js/core/RemovalRules.js` `splitUnit`（JSDoc） |  |  |
| 64-005 | 4「図形：変えられるなら消えて（残らず）写す。」 | 図形は変えられるなら消えて写され、変えられないなら残り写さない。 | 消す:ソース | `js/core/RemovalRules.js` `splitUnit`（JSDoc） |  |  |
| 64-006 | 5「フォルダ：中身をそれぞれ分ける。」 | フォルダは中身をそれぞれ分ける。自分が変えられ残る中身が無い（空を含む）なら消えて中身の写しを入れた形で写す。それ以外は残る中身を入れた形で残り（自分が変えられなくても残る）、写すものがあるときだけ写すものを入れた形で写す。 | 消す:ソース | `js/core/RemovalRules.js` `splitUnit`（JSDoc） |  |  |
| 64-007 | 6「まとまりの外のアイテムは残る」 | まとまりの外のアイテムは残る（フォルダは中のまとまりを分けた結果の中身で残り、空になっても残る）。 | 消す:ソース | `js/core/RemovalRules.js` `resolveRemoval`（コード） |  |  |
| 64-008 | 7「`copies`＝まとまりごとの写し（前順。」 | copies＝まとまりごとの写し（前順。写しの無いまとまりは入らない）、copyUnitIds＝対応するまとまりのid、nextItems＝消えた後の入れ子。写すものが無ければnull。引数は書き換えない（残る・写すフォルダは新しいオブジェクト、図形は同じ参照）。 | 消す:ソース | `js/core/RemovalRules.js` `RemovalResult`（typedef）・`js/core/RemovalRules.js` `resolveRemoval`（JSDoc・コード） |  |  |
| 64-009 | 8「**読むもの**：渡された入れ子の`kind`・フォルダの`id`」 | 読むのは入れ子のkind・フォルダのid・children・itemIdOfの結果・collectEditableIdsの結果だけ。図形のほかのプロパティやvisible・lockedの値は読まない（変えられるかはItemStateRulesが決める）。 | 消す:ソース | `js/core/RemovalRules.js` 先頭の責務定義（図形は id だけを読む・importの列（コード）） |  |  |
| 64-010 | 9「importは`core/ItemTreeRules`（`ITEM_KIND`）・`core/GroupTreeRules`（`itemIdOf`）・`core/ItemStateRules`」 | importはcore/ItemTreeRules・GroupTreeRules・ItemStateRulesのみ。 | 消す:ソース | `js/core/RemovalRules.js` 先頭の責務定義（importの列） |  |  |
| 64-011 | 9「**知らないこと**：DOM・`VectorModel`・図形クラス」 | DOM・VectorModel・図形クラス・図形種別・選択・折りたたみ・描き込む先・操作モード・履歴・作業データ形式を知らない。状態を持たない。 | 移す:先頭 | `js/core/RemovalRules.js` |  |  |
| 64-012 | 10「**使う側**：`core/VectorModel`（`hasRemovableSelection`」 | 使う側はcore/VectorModel（hasRemovableSelection＝結果がnullでないか）、edit/GroupEditor（removeSelectionがnextItemsをrearrangeItemsへ渡す。まとまりが無い・結果がnullならbeginEditも呼ばずfalse）、edit/ClipboardController（#pickRemovable()がcopies・copyUnitIdsを使う。cut・duplicateInPlaceWithinEditだけ）。 | 消す:ソース | `js/core/VectorModel.js` `hasRemovableSelection`・`js/edit/GroupEditor.js` `removeSelection`（コード）・`js/edit/ClipboardController.js` `#pickRemovable`（JSDoc） |  |  |
| 64-013 | 10「`GroupTreeRules.removeItems`のimportはやめた」 | GroupEditorがGroupTreeRules.removeItemsのimportをやめたという記録。 | 消す:経緯 |  |  |  |
| 64-014 | 10「`removeItems`は`ItemPlaceRules`が使うため`GroupTreeRules`に残る」 | removeItemsはItemPlaceRulesが使うのでGroupTreeRulesに残る。 | 消す:ソース | `js/core/ItemPlaceRules.js` `moveItems`（removeItemsをimport（コード）） |  |  |
| 64-015 | 10「`copy`・`duplicate`は今の`#pickSelection()`」 | copy・duplicateは#pickSelection()＝選んでいるまとまり全部を使い、resolveRemovalを使わない。 | 消す:ソース | `js/edit/ClipboardController.js` `#pickSelection`（JSDoc「選んでいるまとまり」。resolveRemovalを呼ばない点はコード）・`js/edit/ClipboardController.js` `#pickRemovable`（JSDoc。resolveRemovalを呼ぶのはこちら（コード）） |  |  |
| 64-016 | 10「`Alt`＋ドラッグの入る場所は`resolveDuplicatePlace(copyUnitIds)`」 | Alt＋ドラッグの入る場所はresolveDuplicatePlace(copyUnitIds)。変えられないまとまりがロックしたフォルダの中にあるとき複製がその中へ入って動かせなくなるのを防ぐ（写すまとまりの上のフォルダはすべて変えられるので複製は必ず変えられる）。 | 移す:JSDoc | `js/core/InsertTargetRules.js` `resolveDuplicatePlace`（JSDocに入る場所を決める理由が無い） |  |  |
| 64-017 | 10「`cut`の「自分のコピー」は`copies`の中のフォルダ」 | cutの「自分のコピー」はcopiesの中のフォルダ（元に残ったフォルダと同じidを含む）。 | 移す:JSDoc | `js/edit/ClipboardController.js` `cut`（JSDocに自分のコピーの範囲が無い） |  |  |
| 64-018 | 11「**置き場所の理由**：削除・切り取り・」 | 削除・切り取り・Alt＋ドラッグの複製が同じ「何が消えるか」の規則を使うため（GroupEditorとClipboardControllerが別々に求めない）。GroupTreeRulesは表示・ロックの値を知らない責務のため、ItemStateRulesを使う計算を別のファイルに分けた。 | 移す:先頭 | `js/core/RemovalRules.js` |  |  |
| 64-019 | 11「循環は無い（`ItemStateRules` ← `RemovalRules`）」 | 循環は無い（ItemStateRules←RemovalRules）。 | 消す:ソース | `js/core/RemovalRules.js` 先頭の責務定義（importの列） |  |  |
| 64-020 | 12「**テスト**：`test/core/RemovalRules.test.js`」 | RemovalRulesのテストの観点（すべて変えられる・ロック・隠した図形・空のフォルダ・null・引数不変など）。 | 消す:ソース | `test/core/RemovalRules.test.js`（先頭の責務定義・コード） |  |  |
| 64-021 | 12「（11件。」 | テスト件数11件の記録。 | 消す:経緯 |  |  |  |
| 64-022 | 10「選んでいるまとまり全部のまま」 | 「今の」「のまま」という、copy・duplicateが#pickSelection()を使うことの過去との比較の言い回し。 | 消す:経緯 |  |  |  |
