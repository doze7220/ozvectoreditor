# 62_ItemPlaceRules.md の行き先の表

* 元の資料: `./_doc/arch/62_ItemPlaceRules.md`
* 表が覆う行の範囲: 1〜12行（全12行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 62-001 | 1「アイテムの入る場所（行の上・行の下・フォルダの中・一番下）の値」 | ItemPlaceRulesの責務：アイテムの入る場所の値と、その場所へ入れる・動かす計算、位置の照会を、状態を持たない関数として提供する。 | 消す:ソース | `js/core/ItemPlaceRules.js` 先頭の責務定義 |  |  |
| 62-002 | 1「（Phase 11-04bで新設。」 | Phase 11-04bで新設という記録。 | 消す:経緯 |  |  |  |
| 62-003 | 2「**公開**：`PLACE_KIND`・`findItemLocation(items, id)`」 | 公開はPLACE_KIND・findItemLocation・insertItemsAt・canMoveItems・moveItemsとtypedef ItemPlace・ItemLocation。 | 消す:ソース | `js/core/ItemPlaceRules.js` `PLACE_KIND`（export・typedef（コード）） |  |  |
| 62-004 | 3「**`PLACE_KIND`**：`{ ABOVE: 'above'」 | PLACE_KINDの値（above・below・inside・bottom）と意味、typedef ItemPlaceの形（idがnullになるのはbottomのいちばん外側だけ）。 | 消す:ソース | `js/core/ItemPlaceRules.js` `PLACE_KIND`（JSDoc）・`js/core/ItemPlaceRules.js` `ItemPlace`（typedef） |  |  |
| 62-005 | 3「**ドロップ位置だけが使う**」 | belowはドロップ位置だけが使う（描き込む先にはならない）。 | 消す:ソース | `js/core/InsertTargetRules.js` `InsertTarget`（typedef「'below' にはならない」）・`js/core/ListDragRules.js` `PLACE_KIND.BELOW`（コード） |  |  |
| 62-006 | 3「描き込む先は場所のうち`'above'`・`'inside'`・`'bottom'`」 | 描き込む先は場所のうちabove・inside・bottom、またはnull（無し＝いちばん外側の末尾＝一番上）。 | 消す:ソース | `js/core/InsertTargetRules.js` `InsertTarget`（typedef）・`js/core/ItemPlaceRules.js` `insertItemsAt`（JSDoc「place が null…いちばん外側の末尾」） |  |  |
| 62-007 | 4「**`findItemLocation(items, id)`** → `{ parentId」 | findItemLocationは前順で最初に見つかったアイテムの、入っている並び・添字・入っているフォルダのid・外側からのidを返す。無ければnull。 | 消す:ソース | `js/core/ItemPlaceRules.js` `findItemLocation`（JSDoc・typedef ItemLocation） |  |  |
| 62-008 | 5「**`insertItemsAt(items, place, addedItems)`** → 新しい入れ子」 | insertItemsAtはplaceの場所へaddedItemsを順のまま入れる（above＝すぐ後ろ、below＝すぐ前、inside＝中の末尾、bottom＝中の先頭）。placeがnull・idが無い・フォルダでないときはいちばん外側の末尾、{bottom,null}だけ先頭。通り道のフォルダだけ新しいオブジェクトにし、引数を書き換えない。 | 消す:ソース | `js/core/ItemPlaceRules.js` `insertItemsAt`（JSDoc）・`js/core/ItemPlaceRules.js` `updateListAt`（JSDoc） |  |  |
| 62-009 | 5「使う側：`VectorModel`の`#placeAdded`」 | insertItemsAtの使う側はVectorModelの#placeAdded・GroupEditor.addEmptyGroup・moveItems。 | 消す:ソース | `js/core/VectorModel.js`・`js/edit/GroupEditor.js`（コード。import・呼び出し） |  |  |
| 62-010 | 5「旧`ItemTreeRules.insertItemsAbove`」 | 旧insertItemsAboveの後継でaboveの値は同じ、insertItemsAboveは消したという記録。 | 消す:経緯 |  |  |  |
| 62-011 | 6「**`canMoveItems(items, ids, place)`** → boolean」 | canMoveItemsの判定：placeがnullなら偽、{bottom,null}は真、place.idのアイテムが無ければ偽、動かすフォルダの中なら偽、inside・bottomで自分の中か基準がフォルダでなければ偽、ほかは真。 | 消す:ソース | `js/core/ItemPlaceRules.js` `canMoveItems`（JSDoc・コード） |  |  |
| 62-012 | 6「**「自分の中・自分の中のフォルダの中へは入れられない」の唯一の判定箇所**」 | 「自分の中・自分の中のフォルダの中へは入れられない」の唯一の判定箇所はcanMoveItems。 | 消す:ソース | `js/core/ItemPlaceRules.js` `canMoveItems`（JSDoc：「唯一の判定箇所」） | PROJECT_ARCHITECTURE.md:770 |  |
| 62-013 | 6「`ItemListWiring`の`canDrop`と`moveItems`が使う」 | canMoveItemsはItemListWiringのcanDropとmoveItemsが使う。 | 消す:ソース | `js/wiring/ItemListWiring.js`・`js/core/ItemPlaceRules.js` `moveItems`（コード） |  |  |
| 62-014 | 7「**`moveItems(items, ids, place)`** → 新しい入れ子または`null`」 | moveItemsは、canMoveItemsが偽またはidsのアイテムが無ければnull。手順（pickItems→目印を置く→removeItems→mapSiblingListsで置き換え）。目印を先に置くので自身の行の上下を指しても位置がずれない。抜いたフォルダが空でも残り、属性は保たれる。 | 消す:ソース | `js/core/ItemPlaceRules.js` `moveItems`（JSDoc・コード） |  |  |
| 62-015 | 8「**読むもの**：渡された入れ子の`kind`・フォルダの`id`」 | 読むのは入れ子のkind・フォルダのid・children・itemIdOfの結果（図形のshape.id）だけ。図形のほかのプロパティを読まない。 | 消す:ソース | `js/core/ItemPlaceRules.js` 先頭の責務定義（図形は id だけを読む） |  |  |
| 62-016 | 9「importは`core/ItemTreeRules`（`ITEM_KIND`）」 | importはcore/ItemTreeRules・core/GroupTreeRulesのみ。 | 消す:ソース | `js/core/ItemPlaceRules.js` 先頭の責務定義（importの列） |  |  |
| 62-017 | 9「のみ。引数を書き換えない。」 | 引数を書き換えない。 | 消す:ソース | `js/core/ItemPlaceRules.js` `insertItemsAt`（JSDoc）・`js/core/ItemPlaceRules.js` `moveItems`（JSDoc） |  |  |
| 62-018 | 9「**知らないこと**：DOM・`VectorModel`・図形クラス」 | DOM・VectorModel・図形クラス・図形種別・選択・折りたたみ・描き込む先の決まり方・操作モード・履歴を知らない。 | 移す:先頭 | `js/core/ItemPlaceRules.js` |  |  |
| 62-019 | 10「**使う側**：`core/InsertTargetRules`」 | 使う側はcore/InsertTargetRules・ItemRowRules・ListDragRules・SoloVisibilityRules・VectorModel・edit/GroupEditor・ShapeOrderEditor・PathSplitEditor・wiring/ItemListWiring（使う関数の対応）。 | 消す:ソース | `js/core/InsertTargetRules.js`・`js/core/ItemRowRules.js`・`js/core/ListDragRules.js`・`js/core/SoloVisibilityRules.js`・`js/core/VectorModel.js`・`js/edit/GroupEditor.js`・`js/edit/ShapeOrderEditor.js`・`js/edit/PathSplitEditor.js`・`js/wiring/ItemListWiring.js`（コード。import） |  |  |
| 62-020 | 10「`core/SoloVisibilityRules`（`findItemLocation`の`siblings`」 | SoloVisibilityRulesはfindItemLocationのsiblings・ancestorIdsから、その行と上のフォルダ・それぞれの兄弟を求める。 | 消す:ソース | `js/core/SoloVisibilityRules.js` `buildTargets`（JSDoc・コード） | 65_SoloVisibilityRules.md:4 |  |
| 62-021 | 10「。Phase 11-05。`65_SoloVisibilityRules.md`」 | SoloVisibilityRulesの使い方がPhase 11-05で足されたという記録。 | 消す:経緯 |  |  |  |
| 62-022 | 10「`edit/PathSplitEditor`（`PLACE_KIND`。新しくできた線を」 | PathSplitEditorは新しくできた線を元の行のすぐ上（ABOVE）へ入れる。 | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（クラスのJSDoc） |  |  |
| 62-023 | 10「元の行のすぐ上＝`ABOVE`へ入れる。Phase 12-02）」 | PathSplitEditorの使い方がPhase 12-02で足されたという記録。 | 消す:経緯 |  |  |  |
| 62-024 | 10「`edit/ → core/`の例外に`GroupEditor`・`ShapeOrderEditor`が加わる」 | edit/→core/の例外にGroupEditor・ShapeOrderEditorがある。 | 残す:1章 |  | PROJECT_ARCHITECTURE.md:385 |  |
| 62-025 | 11「**置き場所の理由**：入る場所の値と、入れる・動かす計算を1か所に置くため」 | 入る場所の値と入れる・動かす計算を1か所に置く理由（描き込む先・行のドラッグ・作るボタン・貼り付けと複製が同じ「場所」で話す）。ItemTreeRulesは図形のプロパティを読まず、GroupTreeRulesは入れ子を動かす基本の計算を持つため、場所の計算を別のファイルに分けた。 | 移す:先頭 | `js/core/ItemPlaceRules.js` |  |  |
| 62-026 | 11「循環は無い（`ItemTreeRules` ← `GroupTreeRules`」 | 循環は無い（ItemTreeRules←GroupTreeRules←ItemPlaceRules←InsertTargetRules・ItemRowRules・ListDragRules・SoloVisibilityRules。ItemPlaceRulesはItemStateRulesをimportしない）。 | 消す:ソース | `js/core/ItemPlaceRules.js` 先頭の責務定義（importの列）・各規則のimport（コード） |  |  |
| 62-027 | 11「をimportしない。Phase 11-05）」 | ItemPlaceRulesがItemStateRulesをimportしないという記述がPhase 11-05で足されたという記録。 | 消す:経緯 |  |  |  |
| 62-028 | 12「`PLACE_KIND`・`findItemLocation`・`insertItemsAt`（4つの種類」 | ItemPlaceRulesのテストの観点（PLACE_KIND・findItemLocation・insertItemsAt・canMoveItems・moveItems）。 | 消す:ソース | `test/core/ItemPlaceRules.test.js`（先頭の責務定義・コード） |  |  |
| 62-029 | 12「（40件。」 | テスト件数40件の記録。 | 消す:経緯 |  |  |  |
| 62-030 | 12「旧`insertItemsAbove`と同じ値の5件」 | 旧insertItemsAboveと同じ値の5件という記録。 | 消す:経緯 |  |  |  |
| 62-031 | 10「`ShapeOrderEditor`が加わる」 | edit/→core/の例外にGroupEditor・ShapeOrderEditorが「加わる」という変更の言い回し。 | 消す:経緯 |  |  |  |
