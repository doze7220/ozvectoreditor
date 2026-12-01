# 63_ItemStateRules.md の行き先の表

* 元の資料: `./_doc/arch/63_ItemStateRules.md`
* 表が覆う行の範囲: 1〜13行（全13行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 63-001 | 1「アイテムの表示・ロックの規則（自分の値・上のフォルダから受け継ぐ計算」 | ItemStateRulesの責務：表示・ロックの規則（自分の値・受け継ぐ計算・変えられるかの判定・値を変えた入れ子の計算）を、状態を持たない関数として提供する。 | 消す:ソース | `js/core/ItemStateRules.js` 先頭の責務定義 |  |  |
| 63-002 | 1「（Phase 11-05で新設。」 | Phase 11-05で新設という記録。 | 消す:経緯 |  |  |  |
| 63-003 | 2「**用語**：**自分の値**＝アイテムの`visible`」 | 用語：自分の値（visibleがfalseだけが切、lockedがtrueだけが入、値が無ければ表示あり・ロックなし）、隠れている、ロックされている、変えられる。 | 消す:ソース | `js/core/ItemStateRules.js` `ItemState`（typedef）・`js/core/ItemStateRules.js` `listItemStates`（JSDoc・コード） |  |  |
| 63-004 | 2「隠れているもの・ロックされているものの両方が、キャンバスの当たり・変更の対象から外れる」 | 隠れているもの・ロックされているものの両方がキャンバスの当たり・変更の対象から外れる（一覧からは選べる）。 | 移す:JSDoc | `js/core/ItemStateRules.js` `listEditableShapes`（JSDocが「変えられる図形」の定義だけで、一覧から選べることが無い） |  |  |
| 63-005 | 3「**公開**：`listItemStates(items)`・」 | 公開はlistItemStates・listVisibleShapes・listEditableShapes・collectEditableIds・collectItemStates・resolveVisibleToggle・resolveLockToggle・applyItemStatesとtypedef ItemState・ItemStateChange。 | 消す:ソース | `js/core/ItemStateRules.js` `ItemState`（export・typedef（コード）） |  |  |
| 63-006 | 4「**`listItemStates(items)`** → `ItemState[]`」 | listItemStatesは前順（フォルダ自身→中身）の1回の再帰でItemState（item・id・visible・locked・hiddenByAncestor・lockedByAncestor・hidden・editable）を返す。ほかの関数はこれを使う。 | 消す:ソース | `js/core/ItemStateRules.js` `listItemStates`（JSDoc・コード）・`js/core/ItemStateRules.js` `ItemState`（typedef） | 63_ItemStateRules.md:4「「変えられるか」の判定はここだけ」 |  |
| 63-007 | 5「**`listVisibleShapes(items)`**・**`listEditableShapes(items)`**」 | listVisibleShapes・listEditableShapesは見えている図形・変えられる図形の配列、collectEditableIdsは変えられる図形・フォルダのidのSet、collectItemStatesはid→状態のMap。 | 消す:ソース | `js/core/ItemStateRules.js` `listVisibleShapes`（JSDoc）・`js/core/ItemStateRules.js` `listEditableShapes`（JSDoc）・`js/core/ItemStateRules.js` `collectEditableIds`（JSDoc）・`js/core/ItemStateRules.js` `collectItemStates`（JSDoc） |  |  |
| 63-008 | 6「**`resolveVisibleToggle(items, id)`**・」 | resolveVisibleToggle・resolveLockToggleは自分の値の反対（上のフォルダから隠れている図形でも自分の値の反対）を返す。無いidならnull。入れ子を変えない。 | 消す:ソース | `js/core/ItemStateRules.js` `resolveVisibleToggle`（JSDoc・コード）・`js/core/ItemStateRules.js` `resolveLockToggle`（JSDoc・コード） |  |  |
| 63-009 | 7「**`applyItemStates(items, changes)`** → 入れ子」 | applyItemStatesは変更（同じidは後が優先、真偽値でない値・無いidは無視）を適用した入れ子を返す。変わるものが無ければ同じ参照。変わるときは通り道と変わるアイテムだけ新しくし、フォルダの値を変えても中の値は変えない。collapsed等は保ち、片方だけ変えるときはもう片方のキーを足さない。引数は書き換えない。 | 消す:ソース | `js/core/ItemStateRules.js` `applyItemStates`（JSDoc・コード） |  |  |
| 63-010 | 7「（`VectorModel.setItemStates`が通知の要否の判定に使う）」 | VectorModel.setItemStatesが同じ参照かで通知の要否を判定する。 | 消す:ソース | `js/core/VectorModel.js` `setItemStates`（JSDoc「変わらなければ何もせず（通知もせず）」・コード） |  |  |
| 63-011 | 8「**読むもの**：渡された入れ子の`kind`・`children`・`visible`・`locked`」 | 読むのは入れ子のkind・children・visible・lockedとitemIdOfの結果（図形のshape.id）だけ。図形のほかのプロパティを読まない。 | 消す:ソース | `js/core/ItemStateRules.js` 先頭の責務定義（図形は id だけを読む） |  |  |
| 63-012 | 8「**`visible`・`locked`の値を読むのはここだけ**」 | visible・lockedの値を読むのはItemStateRulesだけ（不備を補うItemAttributeRulesと、読み書きするDocumentSerializerを除く）。 | 残す:2章 | `js/core/ItemStateRules.js` `listItemStates`（持ち主） | PROJECT_ARCHITECTURE.md:378・63_ItemStateRules.md:4「「変えられるか」の判定はここだけ」 |  |
| 63-013 | 9「importは`core/ItemTreeRules`（`ITEM_KIND`）・`core/GroupTreeRules`（`itemIdOf`）のみ」 | importはcore/ItemTreeRules・core/GroupTreeRulesのみ。 | 消す:ソース | `js/core/ItemStateRules.js` 先頭の責務定義（importの列） |  |  |
| 63-014 | 9「のみ。引数を書き換えない。」 | 引数を書き換えない。 | 消す:ソース | `js/core/ItemStateRules.js` `listItemStates`（JSDoc） |  |  |
| 63-015 | 9「**知らないこと**：DOM・`VectorModel`・図形クラス」 | DOM・VectorModel・図形クラス・図形種別・選択・折りたたみ・描き込む先・操作モード・履歴を知らない。状態を持たない。 | 移す:先頭 | `js/core/ItemStateRules.js` |  |  |
| 63-016 | 10「**使う側**：`core/VectorModel`（`listVisibleShapes`」 | 使う側はcore/VectorModel・ItemRowRules・RemovalRules・SoloVisibilityRules・edit/ItemStateEditor・io/SpriteSerializer・core/CompoundPathRules（使う関数の対応）。 | 消す:ソース | `js/core/VectorModel.js`・`js/core/ItemRowRules.js`・`js/core/RemovalRules.js`・`js/core/SoloVisibilityRules.js`・`js/edit/ItemStateEditor.js`・`js/io/SpriteSerializer.js`・`js/core/CompoundPathRules.js`・`js/wiring/ItemListWiring.js`（コード。import。ItemListWiringは`collectEditableIds`を25行でimport） |  | 相違 |
| 63-017 | 10「効いている複合パスの中身の「見えている図形」を、この規則の状態の`hidden`で決める」 | CompoundPathRulesは効いている複合パスの中身の「見えている図形」を、この規則の状態のhiddenで決め、表示の判定はこのファイルだけが持つ（結果を読むだけ）。 | 消す:ソース | `js/core/CompoundPathRules.js` `listCompoundPaths`（JSDoc「見えている（隠れていない）子孫の図形」・コード） |  |  |
| 63-018 | 10「ロックされた図形も中の図形に入る」 | ロックされた図形も複合パスの中の図形に入る。 | 移す:JSDoc | `js/core/CompoundPathRules.js` `listCompoundPaths`（JSDocはロックの扱いに触れていない） |  |  |
| 63-019 | 10「`CompoundPathRules`もこのファイルをimportするため」 | CompoundPathRulesもこのファイルをimportするので、ItemStateRulesはCompoundPathRulesをimportしない（一方向）。 | 消す:ソース | `js/core/ItemStateRules.js` 先頭の責務定義（importの列）・`js/core/CompoundPathRules.js` 先頭の責務定義（importは ItemTreeRules・ItemStateRules のみ） |  |  |
| 63-020 | 10「（`listItemStates`。Phase 12-04。」 | CompoundPathRulesの使い方がPhase 12-04で足された・引き続きこのファイルだけが判定を持つという記録。 | 消す:経緯 |  |  |  |
| 63-021 | 11「**置き場所の理由**：表示・ロックの受け継ぎと」 | 表示・ロックの受け継ぎと「変えられるか」を1か所に置き、描画・当たり・変更・吸い付き・書き出し・一覧の見た目が同じ判定を使う（食い違いを作らない）。ItemTreeRules・GroupTreeRulesには値の意味を持つ計算を置けないので別のファイルに分けた。 | 移す:先頭 | `js/core/ItemStateRules.js` |  |  |
| 63-022 | 11「循環は無い（`ItemTreeRules` ← `GroupTreeRules` ← `ItemStateRules`」 | 循環は無い（ItemTreeRules←GroupTreeRules←ItemStateRules←RemovalRules・SoloVisibilityRules・ItemRowRules。GroupTreeRules・ItemPlaceRulesはItemStateRulesをimportしない）。 | 消す:ソース | `js/core/ItemStateRules.js` 先頭の責務定義（importの列）・各規則のimport（コード） |  |  |
| 63-023 | 12「クリックが当たる図形は「変えられる図形」と同じ」 | クリックが当たる図形は「変えられる図形」と同じ（隠れているものもロックされているものも素通り）。 | 消す:ソース | `js/core/PointHitRules.js` `classifyPointHit`（JSDocのparams.shapes「getEditableShapes()の戻り値」） |  |  |
| 63-024 | 12「当たり用の別の照会を作らない」 | 当たり用の別の照会を作らない。 | 移す:JSDoc | `js/core/VectorModel.js` `getEditableShapes`（JSDocに当たり用の別の照会を作らない決まりが無い） |  |  |
| 63-025 | 12「**一覧のロック中**（`ItemListRules.isListLocked`」 | 「一覧のロック中」（isListLocked＝読み込み中・キャンバスの切り替え中の操作を止める）は表示・ロックの「ロック」とは別の言葉で、混同しない。 | 移す:JSDoc | `js/core/ItemListRules.js` `isListLocked`（JSDocに混同しない注意が無い） | PROJECT_ARCHITECTURE.md:1056・48_ItemListRules.md:14 |  |
| 63-026 | 13「**テスト**：`test/core/ItemStateRules.test.js`」 | ItemStateRulesのテストの観点（listItemStates・listVisibleShapes等・切り替え・applyItemStates）。 | 消す:ソース | `test/core/ItemStateRules.test.js`（先頭の責務定義・コード） |  |  |
| 63-027 | 13「（28件。」 | テスト件数28件の記録。 | 消す:経緯 |  |  |  |
| 63-028 | 4「「変えられるか」の判定はここだけ」 | 上のフォルダから受け継ぐ計算と「変えられるか」の判定はlistItemStatesだけが持つ（ほかの関数はこれを使う）。 | 残す:2章 | `js/core/ItemStateRules.js` `listItemStates`（持ち主） | 63_ItemStateRules.md:8「値を読むのはここだけ」・PROJECT_ARCHITECTURE.md:400 |  |
