# `47_ItemAttributeRules.md`（`./_doc/arch/47_ItemAttributeRules.md` 1〜13行の項目の行き先）

元の資料: `./_doc/arch/47_ItemAttributeRules.md`
表が覆う行の範囲: 1〜13行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 47-001 | 1「js**：アイテムの名前・表示・ロックの規則」 | ファイルの責務：アイテムの名前・表示・ロックの規則（名前の整え方・自動の名前の番号・不備の補い）を、状態を持たない関数として提供する | 消す:ソース | `js/core/ItemAttributeRules.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:378 |  |
| 47-002 | 1「Phase 11-01で新設」 | Phase 11-01 で新設したという記録 | 消す:経緯 |  |  |  |
| 47-003 | 1「Phase 11-05で、」 | 表示・ロックの規則の持ち主を Phase 11-05 で変えたという記録 | 消す:経緯 |  |  |  |
| 47-004 | 1「表示・ロックの値の判定・変更の計算は`ItemStateRules`が持つ」 | 表示・ロックの値の判定・変更の計算は `ItemStateRules` が持ち、`ItemAttributeRules` は不備を補うだけ | 残す:2章 | `js/core/ItemStateRules.js`（持ち主。ほかで `visible`・`locked` の値の判定・変更の計算をしない） | 46_ItemTreeRules.md:9・PROJECT_ARCHITECTURE.md:72 |  |
| 47-005 | 1「Phase 11-04aで、フォルダの`collapsed`の整えを」 | `resolveItems` へフォルダの `collapsed` の整えを Phase 11-04a で足したという記録 | 消す:経緯 |  |  |  |
| 47-006 | 2「**公開**：`normalizeItemName(value)`」 | 公開する関数（`normalizeItemName`・`resolveItems`（`existingItems` の既定は空）・`applyItemRename`）と戻り値の形 | 消す:ソース | `js/core/ItemAttributeRules.js` `normalizeItemName`・`resolveItems`・`applyItemRename`（コード・JSDoc） |  |  |
| 47-007 | 2「（Phase 11-02）」 | `applyItemRename` を Phase 11-02 で足した記録 | 消す:経緯 |  |  |  |
| 47-008 | 3「**`normalizeItemName`**：文字列でなければ名前なし。」 | 文字列でなければ名前なし、文字列なら前後の空白を除き先頭100文字（`Array.from`。サロゲートペアを分断しない）に切り、切った後の前後の空白を除く。空なら名前なし。キャンバス名の正規化とは別の規則で共通化しない | 消す:ソース | `js/core/ItemAttributeRules.js` `normalizeItemName`・`MAX_NAME_LENGTH` | 14_edit.md:156 |  |
| 47-009 | 4「（名前の規則の1か所）」 | アイテムの名前の整え・自動の名前の番号の規則は `resolveItems` の1か所 | 残す:2章 | `js/core/ItemAttributeRules.js` `resolveItems`（持ち主。ほかで自動の名前の番号を決めない） | PROJECT_ARCHITECTURE.md:378・03_VectorModel.md:13 |  |
| 47-010 | 4「①`values`のすべてのアイテム」 | 手順①：`values` のすべてのアイテム（フォルダとその中身を含む）の名前を整える | 消す:ソース | `js/core/ItemAttributeRules.js` `resolveItems`（JSDoc 手順(1)） |  |  |
| 47-011 | 4「番号を数えるより先に行う（整えて初めて」 | 名前を整えるのを番号を数えるより先に行う理由：整えて初めて自動の名前の形になる名前も数えるため | 移す:JSDoc | `js/core/ItemAttributeRules.js` `resolveItems` |  |  |
| 47-012 | 4「②整えた名前と、`existingItems`」 | 手順②：整えた名前と `existingItems`（書き換えず、同じ整え方をした値で数える）の名前から、自動の名前の形 `<呼び名><半角空白><番号>`（正規表現・番号は +1 しても安全な整数）の呼び名ごとの最大番号を数える | 消す:ソース | `js/core/ItemAttributeRules.js` `resolveItems`（JSDoc 手順(2)・`@param existingItems`）・`AUTO_NAME_PATTERN`・`countName` |  |  |
| 47-013 | 4「図形の`type`ではなく名前の文字列で数える」 | 図形の `type` ではなく名前の文字列で数える（種別が変わった図形「直線 2」も直線の番号として数える） | 消す:ソース | `js/core/ItemAttributeRules.js` `countName`（コード：名前の文字列だけを読む） |  |  |
| 47-014 | 4「フォルダの名前も同じ1回で数える」 | フォルダの名前も同じ1回で数える | 消す:ソース | `js/core/ItemAttributeRules.js` `resolveItems`（コード：`listItems` の全アイテムを数える） |  |  |
| 47-015 | 4「③`visible`が真偽値でなければ`true`」 | 手順③：`visible` が真偽値でなければ `true`、`locked` が真偽値でなければ `false` | 消す:ソース | `js/core/ItemAttributeRules.js` `resolveItems`（JSDoc 手順(3)） |  |  |
| 47-016 | 4「④名前なしになったアイテムに、描画順」 | 手順④：名前なしになったアイテムに、描画順（フォルダはその中身より先）で、呼び名ごとの最大番号＋1を順に付ける。呼び名は図形が `ShapeFactory.getTypeLabel(shape.type)`、フォルダが `フォルダ` | 消す:ソース | `js/core/ItemAttributeRules.js` `resolveItems`（JSDoc 手順(4)）・`labelOf`・`GROUP_LABEL` | 10_ShapeFactory.md:9 |  |
| 47-017 | 5「**フォルダの`collapsed`の整え」 | フォルダのアイテムの `collapsed` が `true` 以外ならキーを消す（写しに対して行い、引数は書き換えない）。`true` のときだけ残り、図形のアイテムには付けない（③の直後・④の前） | 消す:ソース | `js/core/ItemAttributeRules.js` `resolveItems`（JSDoc・コード） | 59_GroupCollapseRules.md:2 |  |
| 47-018 | 5「（Phase 11-04a）**」 | `collapsed` の整えを Phase 11-04a で足した記録 | 消す:経緯 |  |  |  |
| 47-019 | 5「`DocumentSerializer`は`element.collapsed`を無加工で」 | `DocumentSerializer` は `element.collapsed` を無加工でアイテムへ持ち、読み込みの `resolveItems` でここを通る（読み込み結果のフォルダに `collapsed: undefined` のキーは残らない） | 消す:ソース | `js/io/DocumentSerializer.js` `deserialize`・`#readElements`（JSDoc「補い・整えは呼び出し側」・コード：`collapsed: element.collapsed` のあとに `resolveItems`） | 15_io.md:15 |  |
| 47-020 | 5「閉じているときだけキーを持つ形を保つため」 | 閉じているときだけ `collapsed` のキーを持つ形を保つ | 消す:ソース | `js/core/GroupCollapseRules.js` 先頭の責務定義・`js/core/ItemTreeRules.js` `GroupItem` |  |  |
| 47-021 | 5「（既存の作業データ・テストの形を変えない）」 | 既存の作業データ・テストの形を変えないという記録 | 消す:経緯 |  |  |  |
| 47-022 | 5「折りたたみの計算（閉じる・開く・取り除く）は」 | 折りたたみの計算（閉じる・開く・取り除く）は `GroupCollapseRules` | 消す:ソース | `js/core/GroupCollapseRules.js` 先頭の責務定義 | 59_GroupCollapseRules.md:11 |  |
| 47-023 | 6「**フォルダの`compound`の整え」 | `collapsed` と同じ位置・同じ扱いで、フォルダのアイテムの `compound` が `true` 以外ならキーを消す（写しに対して行い、引数は書き換えない）。`true` のときだけ残り、図形のアイテムには付けない | 消す:ソース | `js/core/ItemAttributeRules.js` `resolveItems`（JSDoc・コード）・先頭の責務定義 |  |  |
| 47-024 | 6「（Phase 12-04）**」 | `compound` の整えを Phase 12-04 で足した記録 | 消す:経緯 |  |  |  |
| 47-025 | 6「ファイル先頭の責務・JSDocに複合パスの値の補いを足した」 | ファイル先頭の責務・JSDoc に複合パスの値の補いを足したという記録 | 消す:経緯 |  |  |  |
| 47-026 | 6「値を意味として読む・書くのは`core/CompoundPathRules`」 | `compound` の値を意味として読む・書くのは `core/CompoundPathRules` で、`ItemAttributeRules` は不備を補うだけ | 残す:2章 | `js/core/CompoundPathRules.js` `isCompoundGroup`（持ち主。ほかで `compound` の意味を読まない・書かない） | 46_ItemTreeRules.md:2・15_io.md:15 |  |
| 47-027 | 6「テスト：`test/core/ItemAttributeRules.compound.test.js`」 | `compound` を `true` のときだけ残すことを `ItemAttributeRules.compound.test.js` が確かめている | 消す:ソース | `test/core/ItemAttributeRules.compound.test.js` 先頭の責務定義・`describe('resolveItems: compound')`（コード） |  |  |
| 47-028 | 6「（4件。`16_test.md`）」 | テストの件数（4件）の記録 | 消す:経緯 |  |  |  |
| 47-029 | 7「**契約**：毎回新しいアイテムを返し」 | 毎回新しいアイテムを返し、`values`・`existingItems` を書き換えない。素の図形インスタンスも受け名前の無い図形のアイテムとして扱う。2回通しても値が変わらない。重複した名前は許し、欠番は埋めない（最大番号の次） | 消す:ソース | `js/core/ItemAttributeRules.js` `resolveItems`（JSDoc・コード） |  |  |
| 47-030 | 8「（Phase 11-02。図形の一覧の名前の編集」 | `applyItemRename` を Phase 11-02 で足した記録 | 消す:経緯 |  |  |  |
| 47-031 | 8「図形のアイテムは`item.shape.id`、フォルダは`item.id`で探し」 | 図形のアイテムは `item.shape.id`、フォルダは `item.id` で探し、`normalizeItemName` で整えた名前に変えた新しい入れ子を返す。idのアイテムが無い・整えた名前が空（`value` が文字列でない場合を含む）・今の名前と同じなら `null`。`toItems` で写してから書き換え、引数を書き換えない（図形インスタンスは共有） | 消す:ソース | `js/core/ItemAttributeRules.js` `applyItemRename` |  |  |
| 47-032 | 8「`ItemTreeRules`は図形のプロパティを読まない責務のため、ここに置く」 | `ItemTreeRules` は図形のプロパティを読まない責務のため、図形の id で探す処理は `ItemAttributeRules` に置く | 移す:JSDoc | `js/core/ItemAttributeRules.js` `applyItemRename` |  |  |
| 47-033 | 8「表示・ロック・図形・並びは変わらない」 | 名前以外（表示・ロック・図形・並び）は変わらず、重複した名前は許す | 消す:ソース | `js/core/ItemAttributeRules.js` `applyItemRename`（コード：`target.name` だけを書き換える） |  |  |
| 47-034 | 8「呼び出し元は`core/VectorModel.renameItem`」 | 呼び出し元は `VectorModel.renameItem`（`#items` の入れ子の入れ替え）と `ItemRenameEditor.rename`（変わるかの判定。変わらなければ `beginEdit` も呼ばない） | 消す:ソース | `js/core/VectorModel.js` `renameItem`（JSDoc）・`js/edit/ItemRenameEditor.js` `rename`（JSDoc） |  |  |
| 47-035 | 9「**どこで通るか**：`VectorModel`の`commitDraft`」 | `resolveItems` を通るのは `VectorModel` の `commitDraft`・`addShape`・`addShapesWithNewIds`（`existingItems` に今のキャンバスの `#items` を渡す）・`replaceAllShapes`（`existingItems` なし）と、`DocumentSerializer.serialize`（素の図形の名前の補い）・`deserialize`（読めた要素に1回。ファイルの中だけで番号を決める） | 消す:ソース | `js/core/VectorModel.js` `commitDraft`・`addShape`・`addShapesWithNewIds`・`replaceAllShapes`（コード）・`js/io/DocumentSerializer.js` `serialize`・`deserialize`（JSDoc） | 03_VectorModel.md:13・15_io.md:15 |  |
| 47-036 | 9「名前の無いファイルをインポートすると」 | 名前の無いファイルをインポートすると、ファイルの中の名前のまま入るため、キャンバスにある番号と重なる名前が付くことがある | 移す:JSDoc | `js/io/DocumentSerializer.js` `deserialize` |  |  |
| 47-037 | 10「**読むもの**：渡されたアイテムの`name`・`visible`・`locked`と」 | 渡されたアイテムの `name`・`visible`・`locked` と、図形の `type`（呼び名を引くためだけ）を読む | 消す:ソース | `js/core/ItemAttributeRules.js` `resolveItems`・`labelOf`（コード） |  |  |
| 47-038 | 10「表示・ロックの値は、ここ（不備の補い）と」 | 表示・ロックの値を読むのは、不備を補う `ItemAttributeRules` と書く・読む `DocumentSerializer` のほかは `core/ItemStateRules` だけ | 残す:2章 | `js/core/ItemStateRules.js`（持ち主。ほかで `visible`・`locked` の値を読まない） | 46_ItemTreeRules.md:9・PROJECT_ARCHITECTURE.md:72 |  |
| 47-039 | 10「（Phase 11-05。」 | 表示・ロックの値を読むのが `ItemStateRules` だけになったのが Phase 11-05 という記録 | 消す:経緯 |  |  |  |
| 47-040 | 10「判定・受け継ぎ・変えられるかは」 | 表示・ロックの判定・受け継ぎ・変えられるかは `ItemStateRules` が持つ | 消す:ソース | `js/core/ItemStateRules.js` 先頭の責務定義 | 63_ItemStateRules.md:9 |  |
| 47-041 | 10「ここは真偽値でない値を`visible: true`・`locked: false`へ補うだけで」 | `ItemAttributeRules` は真偽値でない値を `visible: true`・`locked: false` へ補うだけで、値の意味・効かせ方を持たない | 消す:ソース | `js/core/ItemAttributeRules.js` `resolveItems`（JSDoc 手順(3)） |  |  |
| 47-042 | 10「値は描画・当たり判定・選択・変更・端点への吸い付き」 | 表示・ロックの値は描画・当たり判定・選択・変更・端点への吸い付き・書き出し（`elements`・`bounds`）に効く | 移す:先頭 | `js/core/ItemStateRules.js` |  |  |
| 47-043 | 11「**知らないこと**：DOM」 | DOM に触れず、状態を持たない | 消す:ソース | `js/core/ItemAttributeRules.js` 先頭の責務定義 |  |  |
| 47-044 | 11「`VectorModel`・作業データ形式」 | `VectorModel`・作業データ形式・図形固有のプロパティ名を知らない | 移す:先頭 | `js/core/ItemAttributeRules.js` |  |  |
| 47-045 | 11「importは`core/ItemTreeRules`（」 | import は `core/ItemTreeRules`（`ITEM_KIND`・`toItems`・`listItems`）と `core/ShapeFactory` のみ | 消す:ソース | `js/core/ItemAttributeRules.js` import 文（コード） | PROJECT_ARCHITECTURE.md:385 |  |
| 47-046 | 11「（`core/`の規則どうしのimportの例外。循環しない）」 | `core/` の規則どうしの import の例外として `ItemAttributeRules → ItemTreeRules`・`ShapeFactory`（循環しない） | 残す:1章 |  | PROJECT_ARCHITECTURE.md:385 |  |
| 47-047 | 12「**使う側**：`core/VectorModel`（`resolveItems`と`applyItemRename`）」 | `core/VectorModel` が `resolveItems`・`applyItemRename`、`io/DocumentSerializer` が `resolveItems`、`edit/ItemRenameEditor` が `applyItemRename` を使う | 消す:ソース | `js/core/VectorModel.js`・`js/io/DocumentSerializer.js`・`js/edit/ItemRenameEditor.js` import 文（コード） | 03_VectorModel.md:13・15_io.md:15・14_edit.md:156 |  |
| 47-048 | 12「。Phase 11-02）」 | `ItemRenameEditor` が使うようになったのが Phase 11-02 という記録 | 消す:経緯 |  |  |  |
| 47-049 | 12「`resolveItems`は`rearrangeItems`でも通る」 | `resolveItems` は `rearrangeItems` でも通り、新しいフォルダの名前「フォルダ n」はここで決まる | 消す:ソース | `js/core/VectorModel.js` `rearrangeItems`（JSDoc 『`resolveItems` で整える（新しいフォルダの名前「フォルダ n」はここで決まる）』） |  |  |
| 47-050 | 12「で決まる。Phase 11-04a」 | `rearrangeItems` でも通るのが Phase 11-04a という記録 | 消す:経緯 |  |  |  |
| 47-051 | 13「（45件。」 | テストの件数（45件）と、`resolveItems` 系29件・Phase 11-02 の `applyItemRename` 11件・Phase 11-04a の `collapsed` の整え5件を足した記録 | 消す:経緯 |  |  |  |
