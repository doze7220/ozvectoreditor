# `46_ItemTreeRules.md`（`./_doc/arch/46_ItemTreeRules.md` 1〜12行の項目の行き先）

元の資料: `./_doc/arch/46_ItemTreeRules.md`
表が覆う行の範囲: 1〜12行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 46-001 | 1「js**：図形とフォルダのアイテム（入れ子の並び）を扱う計算」 | ファイルの責務：図形とフォルダのアイテム（入れ子の並び）を扱う計算を、状態を持たない関数として提供する | 消す:ソース | `js/core/ItemTreeRules.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:385 |  |
| 46-002 | 1「Phase 11-01で新設」 | Phase 11-01 で新設したという記録 | 消す:経緯 |  |  |  |
| 46-003 | 2「図形のアイテム＝`{ kind: 'shape'」 | 図形のアイテムの形（`kind: 'shape'`・`shape`・`name`・`visible`・`locked`） | 消す:ソース | `js/core/ItemTreeRules.js` `ShapeItem`（typedef） | 03_VectorModel.md:3 |  |
| 46-004 | 2「フォルダのアイテム＝`{ kind: 'group'」 | フォルダのアイテムの形（`kind: 'group'`・`id`・`name`・`visible`・`locked`・`collapsed`・`compound`・`children`） | 消す:ソース | `js/core/ItemTreeRules.js` `GroupItem`（typedef） | 03_VectorModel.md:3 |  |
| 46-005 | 2「Phase 12-04で足した」 | `compound` を Phase 12-04 で足したという記録 | 消す:経緯 |  |  |  |
| 46-006 | 2「複合パスのときだけ`true`・普通のフォルダはキー自体が無い」 | `compound` は複合パスのときだけ `true` で、普通のフォルダはキー自体が無い（`collapsed` と同じ） | 消す:ソース | `js/core/ItemTreeRules.js` `GroupItem`（`@property {true} [compound]`） |  |  |
| 46-007 | 2「この規則はコードを変えておらず」 | `compound` の足し方がJSDocだけでコードは変えていないという記録 | 消す:経緯 |  |  |  |
| 46-008 | 2「`toItems`・`placeShapeItems`・`filterShapes`等はスプレッドで写すため値は保たれる」 | `toItems`・`placeShapeItems`・`filterShapes` 等はスプレッドでアイテムを写すため `compound`・`collapsed` の値は保たれる | 消す:ソース | `js/core/ItemTreeRules.js` `toItems`・`placeShapeItems`・`filterShapes`（コード：`{ ...item }`） |  |  |
| 46-009 | 2「値を意味として読むのは`core/CompoundPathRules`」 | `compound` の値を意味として読むのは `core/CompoundPathRules` だけ | 消す:重なる | A2-112 | 15_io.md:15・47_ItemAttributeRules.md:6 |  |
| 46-010 | 2「`children`は入れ子。`collapsed`は閉じているときだけ`true`」 | `children` は入れ子。`collapsed` は閉じているときだけ `true` で、開いているときはキー自体が無い | 消す:ソース | `js/core/ItemTreeRules.js` `GroupItem`（`@property {true} [collapsed]`・`@property {Item[]} children`） |  |  |
| 46-011 | 2「＝Phase 11-04a」 | `collapsed` を Phase 11-04a で足したという記録 | 消す:経緯 |  |  |  |
| 46-012 | 2「値の整えは`ItemAttributeRules.resolveItems`、折りたたみの計算は」 | `collapsed` の値の整えは `ItemAttributeRules.resolveItems`、折りたたみの計算は `GroupCollapseRules` | 消す:ソース | `js/core/ItemAttributeRules.js` `resolveItems`（JSDoc）・`js/core/GroupCollapseRules.js` 先頭の責務定義 | 47_ItemAttributeRules.md:5・59_GroupCollapseRules.md:2 |  |
| 46-013 | 2「この規則は`collapsed`を読まず」 | この規則は `collapsed` を読まない（写して保つだけ） | 消す:ソース | `js/core/ItemTreeRules.js` 全関数（コード：`collapsed` を参照しない） |  |  |
| 46-014 | 2「typedef`GroupItem`にJSDocの項目を足しただけ」 | `collapsed` を typedef `GroupItem` の JSDoc の項目として足しただけという記録 | 消す:経緯 |  |  |  |
| 46-015 | 2「図形の`id`は`item.shape.id`（アイテムには写さない）」 | 図形の `id` は `item.shape.id`（アイテムには写さない）、フォルダの `id` は `item.id` | 消す:ソース | `js/core/ItemTreeRules.js` `ShapeItem`・`GroupItem`（typedef）・`js/core/GroupTreeRules.js` `itemIdOf` |  |  |
| 46-016 | 2「`name`・`visible`・`locked`は未定なら無い」 | `name`・`visible`・`locked` は未定なら無く、`ItemAttributeRules.resolveItems` が決める | 消す:ソース | `js/core/ItemTreeRules.js` `ShapeItem`・`GroupItem`（typedef）・`js/core/ItemAttributeRules.js` `resolveItems` | 47_ItemAttributeRules.md:4 |  |
| 46-017 | 2「`kind`はエディタの中だけの値で作業データには出ない」 | `kind` はエディタの中だけの値で作業データには出ない。作業データのフォルダは `type: 'group'` で、知るのは `DocumentSerializer` だけ | 消す:重なる | 15-012 | 15_io.md:5 |  |
| 46-018 | 2「typedef`ShapeItem`・`GroupItem`・`Item`」 | 公開する typedef は `ShapeItem`・`GroupItem`・`Item` | 消す:ソース | `js/core/ItemTreeRules.js` `ShapeItem`・`GroupItem`・`Item`（typedef） |  |  |
| 46-019 | 3「**公開**：`ITEM_KIND`」 | 公開する定数・関数（`ITEM_KIND`＝`{ SHAPE: 'shape', GROUP: 'group' }` の凍結・`toItems`・`listItems`・`listShapeItems`・`listShapes`・`placeShapeItems`・`filterShapes`） | 消す:ソース | `js/core/ItemTreeRules.js` `ITEM_KIND`・各 export 関数（コード・JSDoc） |  |  |
| 46-020 | 3「Phase 11-04bで`insertItemsAbove`を消した」 | `insertItemsAbove` を Phase 11-04b で消したという記録 | 消す:経緯 |  |  |  |
| 46-021 | 3「入る場所へ入れる計算は`ItemPlaceRules.insertItemsAt`」 | 入る場所へ入れる計算は `ItemPlaceRules.insertItemsAt` | 消す:ソース | `js/core/ItemPlaceRules.js` `insertItemsAt` | 62_ItemPlaceRules.md:5 |  |
| 46-022 | 4「**`toItems(values)`**：アイテムまたは素の図形インスタンスの配列から」 | `toItems` は配列から新しいアイテムの入れ子を作る（アイテムは入れ子まで写し、図形インスタンスは共有、素の図形は名前・表示・ロックのキーが無い図形のアイテムになる）。アイテム判定は非公開 `isItem` の1か所。引数を書き換えない | 消す:ソース | `js/core/ItemTreeRules.js` `toItems`・`isItem` |  |  |
| 46-023 | 5「**`listItems`・`listShapeItems`・`listShapes`**」 | 入れ子を前順（フォルダ自身→その中身）で平らにした新しい配列を返す。`listItems` は全アイテム（要素は引数のアイテムそのもの）、`listShapeItems` は図形のアイテムだけ、`listShapes` は図形だけ（重なり順）。描画順はこの前順の並び | 消す:ソース | `js/core/ItemTreeRules.js` `listItems`・`listShapeItems`・`listShapes`・`js/core/ItemAttributeRules.js` `resolveItems`（JSDoc の『描画順（フォルダはその中身より先）』） |  |  |
| 46-024 | 6「**`placeShapeItems(items, shapeItems)`**：フォルダの位置・id・属性・入れ子を保ち」 | `placeShapeItems` はフォルダの位置・id・属性・入れ子を保ち、図形のアイテムの位置へ `shapeItems` を前から順に置いた新しい入れ子を返す（前提：数が同じ）。置くのは `shapeItems` の要素そのもので、フォルダだけ新しいオブジェクト | 消す:ソース | `js/core/ItemTreeRules.js` `placeShapeItems` |  |  |
| 46-025 | 6「`VectorModel`の`replaceShape`・`replaceShapesKeepingIds`が使う」 | `VectorModel` の `replaceShape`・`replaceShapesKeepingIds` が `placeShapeItems` を使い、`shape` だけを差し替えたアイテムを置くので名前・表示・ロック・所属は位置のまま残る | 消す:ソース | `js/core/VectorModel.js` `replaceShape`・`replaceShapesKeepingIds`（コード：`{ ...item, shape }`） |  |  |
| 46-026 | 6「Phase 11-04bで`reorderShapes`を消したため」 | `reorderShapes` を Phase 11-04b で消したため並べ替えでは使わないという記録 | 消す:経緯 |  |  |  |
| 46-027 | 7「**`filterShapes(items, keep)`**：`keep(shape)`が偽の」 | `filterShapes` は `keep(shape)` が偽の図形のアイテムだけを除いた新しい入れ子を返す。フォルダは空になっても残し（新しいオブジェクト、残す図形のアイテムは同じ参照）、`keep` は図形1つにつき1回・前順で呼び、フォルダでは呼ばない | 消す:ソース | `js/core/ItemTreeRules.js` `filterShapes` |  |  |
| 46-028 | 7「`VectorModel`の`deleteShapes`・`addShapesWithNewIds`・`replaceShape`」 | `VectorModel` の `deleteShapes`・`addShapesWithNewIds`・`replaceShape`（統合で除く図形の除去）が `filterShapes` を使う | 消す:ソース | `js/core/VectorModel.js` `deleteShapes`・`addShapesWithNewIds`・`replaceShape`（コード） |  |  |
| 46-029 | 8「**読むもの**：渡された入れ子だけ。」 | 渡された入れ子だけを読み、図形は不透明に扱い（アイテムかどうかの判定で値の `kind` を見ることを除き、図形のプロパティを読まない）、引数を書き換えず毎回新しい配列・オブジェクトを返す | 消す:ソース | `js/core/ItemTreeRules.js` 先頭の責務定義・各関数の JSDoc |  |  |
| 46-030 | 9「**知らないこと**：DOM」 | DOM に触れず、import を持たず、図形のプロパティを読まない | 消す:ソース | `js/core/ItemTreeRules.js` 先頭の責務定義 |  |  |
| 46-031 | 9「`VectorModel`・図形クラス・図形種別」 | `VectorModel`・図形クラス・図形種別・図形固有のプロパティ名・名前・表示・ロックの規則・作業データ形式を知らない | 移す:先頭 | `js/core/ItemTreeRules.js` |  |  |
| 46-032 | 9「表示・ロックの判定は`ItemStateRules`」 | 表示・ロックの判定は `ItemStateRules` が持つ | 消す:重なる | A2-079 | PROJECT_ARCHITECTURE.md:72・03_VectorModel.md:3・47_ItemAttributeRules.md:10 |  |
| 46-050 | 9「表示・ロックの判定は`ItemStateRules`」 | この規則（`ItemTreeRules`）は `visible`・`locked` の値を読まず写して保つだけ | 消す:ソース | `js/core/ItemTreeRules.js` `toItems`（JSDoc：素の図形は名前・表示・ロックが未定のアイテムになる。値を読まず写すのはコード） | PROJECT_ARCHITECTURE.md:72・03_VectorModel.md:3・47_ItemAttributeRules.md:10 |  |
| 46-033 | 10「**使う側**：`core/VectorModel`（`#items`の操作）」 | `core/VectorModel` が `#items` の操作に使う | 消す:ソース | `js/core/VectorModel.js` import 文（コード） | 03_VectorModel.md:3 |  |
| 46-034 | 10「`core/ItemAttributeRules`（`toItems`・`listItems`・`ITEM_KIND`）」 | `core/ItemAttributeRules` が `toItems`・`listItems`・`ITEM_KIND` を使う | 消す:ソース | `js/core/ItemAttributeRules.js` import 文（コード） | 47_ItemAttributeRules.md:11 |  |
| 46-035 | 10「`io/DocumentSerializer`（`ITEM_KIND`・`listShapes`）」 | `io/DocumentSerializer` が `ITEM_KIND`・`listShapes` を使う | 消す:ソース | `js/io/DocumentSerializer.js` import 文（コード） | 15_io.md:5 |  |
| 46-036 | 10「`io/SpriteSerializer`（`toItems`。」 | `io/SpriteSerializer` は `toItems` を使い、`elements`・`bounds` の図形は `ItemStateRules.listVisibleShapes` で求めるため `listShapes` は import しない | 消す:ソース | `js/io/SpriteSerializer.js` import 文（コード） | 15_io.md:33 |  |
| 46-037 | 10「Phase 11-05から」 | `ItemStateRules.listVisibleShapes` で求めるのが Phase 11-05 からという記録 | 消す:経緯 |  |  |  |
| 46-038 | 10「`core/ItemListRules`（`listShapeItems`」 | `core/ItemListRules` が `listShapeItems` を一覧の行の並びに使った（Phase 11-02）が、Phase 11-04a で行の並びを `ItemRowRules` へ移し import しなくなった記録 | 消す:経緯 |  |  |  |
| 46-039 | 10「`core/GroupTreeRules`・`core/GroupSelectionRules`・」 | `core/GroupTreeRules`・`core/GroupSelectionRules`・`core/GroupCollapseRules`・`core/ItemRowRules` が `ITEM_KIND` を使い、`edit/GroupEditor` も `ITEM_KIND` を使う | 消す:ソース | 各 `js/core/GroupTreeRules.js`・`js/core/GroupSelectionRules.js`・`js/core/GroupCollapseRules.js`・`js/core/ItemRowRules.js`・`js/edit/GroupEditor.js` import 文（コード） | 61_ItemRowRules.md:9・57_GroupTreeRules.md:3 |  |
| 46-040 | 10「いずれもPhase 11-04a」 | これらが `ITEM_KIND` を使うようになったのが Phase 11-04a という記録 | 消す:経緯 |  |  |  |
| 46-041 | 10「`core/ItemPlaceRules`・`core/InsertTargetRules`・」 | `core/ItemPlaceRules`・`core/InsertTargetRules`・`core/ItemStateRules`・`core/ListDragRules`・`core/RemovalRules` が `ITEM_KIND` を使う | 消す:ソース | 各 `js/core/ItemPlaceRules.js`・`js/core/InsertTargetRules.js`・`js/core/ItemStateRules.js`・`js/core/ListDragRules.js`・`js/core/RemovalRules.js` import 文（コード） | 62_ItemPlaceRules.md:5・54_InsertTargetRules.md:8・55_ListDragRules.md:9・63_ItemStateRules.md:9・64_RemovalRules.md:9 |  |
| 46-042 | 10「`edit/PathSplitEditor`（`ITEM_KIND`・`listShapeItems`。」 | `edit/PathSplitEditor` が `ITEM_KIND`・`listShapeItems` を元のアイテムの名前を控えるために使う | 消す:ソース | `js/edit/PathSplitEditor.js` import 文・`listShapeItems(this.#model.getItems())` の呼び出し（コード） | 14_edit.md:111 |  |
| 46-043 | 10「Phase 12-02）」 | `PathSplitEditor` が使うようになったのが Phase 12-02 という記録 | 消す:経緯 |  |  |  |
| 46-044 | 10「入れ子を動かす計算（まとめる・解除・除く・」 | 入れ子を動かす計算（まとめる・解除・除く・兄弟の並びごとの並べ替え・構造の比較）と図形・フォルダの id を種類で分けて読む計算は、この規則が図形のプロパティを読まない責務のため `GroupTreeRules` に置く | 消す:ソース | `js/core/GroupTreeRules.js` 先頭の責務定義・`itemIdOf`・`isSameTree`（JSDoc）・`js/core/ItemTreeRules.js` 先頭の責務定義 | 57_GroupTreeRules.md:3 |  |
| 46-045 | 10「`core/`・`io/`・`edit/`のどこからも」 | `ItemTreeRules` は `core/`・`io/`・`edit/` のどこからも『状態を持たない規則』として import される（`edit → core` の例外） | 残す:1章 |  | PROJECT_ARCHITECTURE.md:385 |  |
| 46-046 | 11「**置き場所の理由**：入れ子の計算を」 | 入れ子の計算を `VectorModel` に持たせると状態を持つクラスが計算の規則まで抱え `io/`・`edit/` が同じ計算を使えないため、状態を持たない別のファイルに分け、`VectorModel` は図形の並びの状態を `#items` だけにでき、`io/` は `core/` の規則だけを import して入れ子を平らにできる | 移す:先頭 | `js/core/ItemTreeRules.js` |  |  |
| 46-047 | 12「（26件。」 | テストの件数（26件）の記録 | 消す:経緯 |  |  |  |
| 46-048 | 12「Phase 11-03で足した`insertItemsAbove`」 | Phase 11-03 で足した `insertItemsAbove` の9件を Phase 11-04b で消し、同じ値の確認を `ItemPlaceRules.test.js` へ移したという記録 | 消す:経緯 |  |  |  |
| 46-049 | 10「**使う側**：」 | 使う側の一覧に無い `core/CompoundPathRules` も `ITEM_KIND`・`listShapeItems` を import して使う | 消す:ソース | `js/core/CompoundPathRules.js` import 文（コード） | 69_CompoundPathRules.md:10 | 相違 |
