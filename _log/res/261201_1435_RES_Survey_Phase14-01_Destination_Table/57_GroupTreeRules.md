# 行き先の表：`57_GroupTreeRules.md`
* 元の資料：`./_doc/arch/57_GroupTreeRules.md`
* 表が覆う行の範囲：1〜15行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`57-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 57-001 | 1「GroupTreeRules.js」 | GroupTreeRules.js は、図形とフォルダのアイテムの入れ子を動かす計算（まとめる・解除・除く・兄弟の並びごとの並べ替え・構造の比較）と、アイテムのidの照会・指定したアイテムの取り出しを、状態を持たない関数として提供する | 消す:ソース | `js/core/GroupTreeRules.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:70 |  |
| 57-002 | 1「Phase 11-04aで新設」 | GroupTreeRules.js を新設したPhase番号 | 消す:経緯 |  |  |  |
| 57-003 | 1「Phase 11-04bで`pickItems`」 | Phase 11-04bで pickItems・listGroupIds を足し hasGroupItem を消したという記録 | 消す:経緯 |  |  |  |
| 57-004 | 2「**公開**」 | 公開は itemIdOf・pickItems・listGroupIds・wrapUnits・unwrapGroups・removeItems・listSiblingLists・mapSiblingLists・isSameTree | 消す:ソース | `js/core/GroupTreeRules.js` export の並び・引数の並び（コード） |  |  |
| 57-005 | 3「**種類で分ける式の唯一の箇所**」 | アイテムのidを種類（図形は shape.id、フォルダは id）で分けて求める式の持ち主は itemIdOf で、新しく書くコードは必ずこれを使う | 残す:2章 | `js/core/GroupTreeRules.js` `itemIdOf`（持ち主。アイテムのidを種類で分ける式をほかで書かない） | PROJECT_ARCHITECTURE.md:70 | 相違 |
| 57-006 | 3「にある同じ式はそのまま」 | 既存の2か所にある同じ式はそのまま残してあるという過去との比較 | 消す:経緯 |  |  |  |
| 57-032 | 3「既存の`ItemAttributeRules.applyItemRename`」 | ItemAttributeRules.applyItemRename・VectorModel.replaceAllShapes には itemIdOf を使わず、アイテムのidを種類で分ける同じ式を書いた箇所がある | 消す:ソース | `js/core/ItemAttributeRules.js` `applyItemRename`・`js/core/VectorModel.js` `replaceAllShapes` の本文（コード） | | |
| 57-007 | 3「**`itemIdOf(item)`**」 | itemIdOf(item) はアイテムのid（図形は item.shape.id、フォルダは item.id）を返す | 消す:ソース | `js/core/GroupTreeRules.js` `itemIdOf` のJSDoc |  |  |
| 57-008 | 3「`ItemTreeRules`が図形のプロパティを読まない責務のため」 | ItemTreeRules が図形のプロパティを読まない責務のため、id を読む計算はこのファイルに置く | 消す:ソース | `js/core/ItemTreeRules.js` 先頭の責務定義・`js/core/GroupTreeRules.js` 先頭の責務定義（図形は id だけを読む） |  |  |
| 57-009 | 4「（Phase 11-04b。`ids`は`Set`）」 | pickItems を Phase 11-04b で足したという記録 | 消す:経緯 |  |  |  |
| 57-010 | 4「**`pickItems(items, ids)`**」 | ids（Set）のアイテムを前順で集めた新しい配列。当たったアイテム（フォルダ）の中へは進まない（まとまりの中身は取り出さない）。要素は引数のアイテムそのもの（写しを作らない） | 消す:ソース | `js/core/GroupTreeRules.js` `pickItems` のJSDoc |  |  |
| 57-011 | 4「`wrapUnits`の内部の取り出しと、」 | pickItems を使うのは wrapUnits の内部の取り出しと、ItemPlaceRules.moveItems（動かすまとまり）・ClipboardController（写すまとまり・貼り付けで入ったフォルダ） | 消す:ソース | `js/core/GroupTreeRules.js` `wrapUnits`・`js/core/ItemPlaceRules.js`・`js/edit/ClipboardController.js` の import・呼び出し（コード） |  |  |
| 57-012 | 4「（Phase 11-04b）：」 | listGroupIds を Phase 11-04b で足したという記録 | 消す:経緯 |  |  |  |
| 57-013 | 4「**`listGroupIds(items)`**」 | フォルダのidを前順で、入れ子の中も列挙した新しい配列。ClipboardController が「自分のコピー」のフォルダのidを作るのに使う | 消す:ソース | `js/core/GroupTreeRules.js` `listGroupIds` のJSDoc・`js/edit/ClipboardController.js` の呼び出し（コード） |  |  |
| 57-014 | 5「**`wrapUnits(items, unitIds, group)`**」 | unitIds のアイテム（まとまり。互いに含み合わない）をすべて抜き、前順で最後のまとまりの位置へ、group の children にまとまりを前順で入れたフォルダを置いた新しい入れ子を返す。離れたまとまりをまとめると重なり順が変わる。元のフォルダが空になっても残る。まとまりが1つも無ければ並びは変えない（写しを返す） | 消す:ソース | `js/core/GroupTreeRules.js` `wrapUnits` のJSDoc・本文のコード |  |  |
| 57-015 | 5「`group`のid・名前は渡された値のまま」 | group の id・名前は渡された値のままで、新しいフォルダは id・name が無く VectorModel.rearrangeItems が決める | 消す:ソース | `js/core/VectorModel.js` `rearrangeItems` のJSDoc（新しいフォルダの名前・id の採番） |  |  |
| 57-016 | 6「**`unwrapGroups(items, groupIds)`**」 | groupIds のフォルダを、その children へ置き換えた新しい入れ子を返す。中のフォルダは groupIds に無ければそのまま残り、groupIds が入れ子の中のフォルダを含めばそれも解除する。空のフォルダは消える | 消す:ソース | `js/core/GroupTreeRules.js` `unwrapGroups` のJSDoc・本文のコード |  |  |
| 57-017 | 7「**`removeItems(items, ids)`**」 | ids のアイテムを除いた新しい入れ子（フォルダは中身ごと）。図形だけを除いたフォルダは空になっても残す。使うのは ItemPlaceRules.moveItems だけ | 消す:ソース | `js/core/GroupTreeRules.js` `removeItems` のJSDoc・`js/core/ItemPlaceRules.js` の import（コード） | 64_RemovalRules.md:10 |  |
| 57-018 | 7「（Phase 11-05で、」 | Phase 11-05で GroupEditor.removeSelection が RemovalRules.resolveRemoval へ変わり removeItems を import しなくなったこと（変えられないものを残すかどうかの規則が要るため）という過去との比較 | 消す:経緯 |  |  |  |
| 57-019 | 8「**`listSiblingLists(items)`**」 | 兄弟の並び（いちばん外側と各フォルダの children）を、いちばん外側 → 前順のフォルダの順に列挙する（空のフォルダの空の並びも含む。要素は引数の配列そのもの） | 消す:ソース | `js/core/GroupTreeRules.js` `listSiblingLists` のJSDoc |  |  |
| 57-020 | 8「`mapSiblingLists(items, fn)`：」 | それぞれの並びを fn(並び) の結果にした新しい入れ子（fn は外側 → 前順のフォルダの順に、空の並びでも1回ずつ呼ぶ。fn は並びを書き換えず新しい配列を返すこと）。ShapeOrderEditor.apply が兄弟の並びごとの重なり順に使う | 消す:ソース | `js/core/GroupTreeRules.js` `mapSiblingLists` のJSDoc・`js/edit/ShapeOrderEditor.js` の import・呼び出し（コード） |  |  |
| 57-021 | 9「**`isSameTree(a, b)`**」 | 2つの入れ子の構造（並び順・入れ子・アイテムのid・種類）が同じか。名前・表示・ロック・折りたたみ等の属性は見ない。VectorModel.rearrangeItems の「今と同じなら何もしない」の判定 | 消す:ソース | `js/core/GroupTreeRules.js` `isSameTree` のJSDoc・`js/core/VectorModel.js` `rearrangeItems` のJSDoc |  |  |
| 57-022 | 10「**契約**」 | 引数を書き換えず、毎回新しい配列・オブジェクトを返す（図形のアイテムは共有） | 消す:ソース | `js/core/GroupTreeRules.js` 各関数のJSDoc（引数は書き換えない）・本文のコード |  |  |
| 57-023 | 11「**読むもの**」 | 読むものは渡された入れ子の kind・フォルダの id・children と、図形の shape.id だけで、図形のほかのプロパティを読まない | 消す:ソース | `js/core/GroupTreeRules.js` 先頭の責務定義（図形は id だけを読む） |  |  |
| 57-024 | 12「**知らないこと**」 | DOM・VectorModel・図形クラス・図形種別・選択・折りたたみ・名前の規則・作業データ形式を知らない。import は core/ItemTreeRules（ITEM_KIND）のみ | 消す:ソース | `js/core/GroupTreeRules.js` 先頭の責務定義・import の並び（コード） |  |  |
| 57-025 | 13「**使う側**」 | 使う側は core/GroupSelectionRules・GroupCollapseRules・ItemRowRules・ItemStateRules・RemovalRules・SoloVisibilityRules（いずれも itemIdOf）・InsertTargetRules・ItemPlaceRules（itemIdOf・pickItems・removeItems・mapSiblingLists）・VectorModel（itemIdOf・isSameTree）・edit/GroupEditor（wrapUnits・unwrapGroups）・ShapeOrderEditor（itemIdOf・listSiblingLists・mapSiblingLists・isSameTree）・ClipboardController（pickItems・listGroupIds） | 消す:ソース | 各ファイルの GroupTreeRules の import の並び（コード）（`js/core/GroupSelectionRules.js`・`js/core/GroupCollapseRules.js`・`js/core/ItemRowRules.js`・`js/core/ItemStateRules.js`・`js/core/RemovalRules.js`・`js/core/SoloVisibilityRules.js`・`js/core/InsertTargetRules.js`・`js/core/ItemPlaceRules.js`・`js/core/VectorModel.js`・`js/edit/GroupEditor.js`・`js/edit/ShapeOrderEditor.js`・`js/edit/ClipboardController.js`） |  |  |
| 57-026 | 13「`itemIdOf`。Phase 11-05」 | core/ItemStateRules・RemovalRules・SoloVisibilityRules が itemIdOf を使うようになったPhase番号 | 消す:経緯 |  |  |  |
| 57-027 | 13「Phase 11-05で`removeItems`をやめた」 | GroupEditor が Phase 11-05 で removeItems をやめたという過去との比較 | 消す:経緯 |  |  |  |
| 57-028 | 14「入れ子の計算を`VectorModel`に持たせると」 | 入れ子の計算を VectorModel に持たせると状態を持つクラスが計算の規則まで抱え edit/ が同じ計算を使えず、ItemTreeRules は図形のプロパティを読まないため id を読む計算を置けないので、状態を持たない新しいファイルに分け、edit/ が core/ の規則だけを import して入れ子を動かせるようにした（置き場所の理由） | 移す:先頭 | `js/core/GroupTreeRules.js` |  |  |
| 57-029 | 14「循環は無い」 | 循環は無い（ItemTreeRules ← GroupTreeRules ← GroupSelectionRules・GroupCollapseRules・ItemPlaceRules・ItemRowRules・ItemStateRules。ItemStateRules ← RemovalRules・SoloVisibilityRules・ItemRowRules。GroupTreeRules は ItemStateRules を import しない） | 消す:ソース | 各ファイルの import の並び（コード）（`js/core/GroupTreeRules.js`・`js/core/ItemStateRules.js`・`js/core/ItemRowRules.js`） |  |  |
| 57-030 | 15「（40件。」 | テストの件数の記録と、Phase 11-04aの38件に pickItems・listGroupIds の3件を足し hasGroupItem の1件を消したという増減の記録 | 消す:経緯 |  |  |  |
| 57-031 | 15「**テスト**」 | test/core/GroupTreeRules.test.js が確かめている内容（pickItems＝前順・当たったフォルダの中へ進まない・要素は同じ参照・引数不変、listGroupIds＝前順・入れ子の中も ほか各関数） | 消す:ソース | `test/core/GroupTreeRules.test.js` の describe・it の名前 | 16_test.md:270 |  |
