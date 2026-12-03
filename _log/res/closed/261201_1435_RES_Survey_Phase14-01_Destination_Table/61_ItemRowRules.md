# 61_ItemRowRules.md の行き先の表

* 元の資料: `./_doc/arch/61_ItemRowRules.md`
* 表が覆う行の範囲: 1〜14行（全14行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 61-001 | 1「図形の一覧の行の並び（フォルダの入れ子・折りたたみ）」 | ItemRowRulesの責務：一覧の行の並び・字下げ・行の見た目・スクロールの対象を決める、状態を持たない関数群。 | 消す:ソース | `js/core/ItemRowRules.js` 先頭の責務定義 |  |  |
| 61-002 | 1「（Phase 11-04aで新設。」 | Phase 11-04aで新設、buildItemRowsをItemListRulesから移した、Phase 11-04bで描き込む先の印を行ごとの見た目にした、Phase 11-05で行に表示・ロックの状態を足したという記録。 | 消す:経緯 |  |  |  |
| 61-003 | 2「**公開**：`buildItemRows(items)`」 | 公開は buildItemRows・resolveRowIndent・resolveRowViews・resolveRowHighlight と typedef ItemRow・RowView。 | 消す:ソース | `js/core/ItemRowRules.js` `ItemRow`（export・typedef（コード）） |  |  |
| 61-004 | 3「並びの後ろの要素から順に、フォルダなら」 | buildItemRowsは見えている行だけを上から返す。並びの後ろから順に、フォルダは行→中身の行。折りたたんだフォルダの中身は行にしないがフォルダの行のshapeIds・groupIdsには入る。隠れている・ロックの図形・フォルダも行にする（消すのは折りたたみだけ）。 | 消す:ソース | `js/core/ItemRowRules.js` `buildItemRows`（JSDoc）・`js/core/ItemRowRules.js` `ItemRow`（typedef shapeIds・groupIds）・`js/core/ItemRowRules.js` `visitList`（JSDoc） |  |  |
| 61-005 | 3「1回の再帰で作り、表示・ロックの状態は」 | 行は1回の再帰で作り、表示・ロックの状態はcollectItemStatesを1回求めてidで引く（受け継ぐ計算はここに書かない）。 | 消す:ソース | `js/core/ItemRowRules.js` `buildItemRows`（JSDoc） | PROJECT_ARCHITECTURE.md:1056 |  |
| 61-006 | 3「ここに書かない。Phase 11-05）」 | 受け継ぐ計算をここに書かないのはPhase 11-05で決めたという記録。 | 消す:経緯 |  |  |  |
| 61-007 | 3「（図形の数×深さ）」 | buildItemRowsの計算量は図形の数×深さ。 | 移す:JSDoc | `js/core/ItemRowRules.js` `buildItemRows`（JSDocに計算量の記述が無い） |  |  |
| 61-008 | 3「引数を書き換えない。`ItemRow`＝」 | buildItemRowsは引数を書き換えない。 | 消す:ソース | `js/core/ItemRowRules.js` `buildItemRows`（JSDoc） |  |  |
| 61-009 | 3「`ItemRow`＝`{ id, kind」 | ItemRowの各フィールド（id・kind・name・depth・ancestorIds・shape・shapeIds・groupIds・collapsed・isEmpty・visible・locked・hiddenByAncestor・lockedByAncestor・hidden）の意味と、visible等がItemStateの値そのものであること。 | 消す:ソース | `js/core/ItemRowRules.js` `ItemRow`（typedef） |  |  |
| 61-010 | 3「hidden（隠れている）＝Phase 11-05」 | visible・locked・hiddenByAncestor・lockedByAncestor・hiddenがPhase 11-05で足されたという記録。 | 消す:経緯 |  |  |  |
| 61-011 | 4「字下げ（px）。1段12px、6段で頭打ち」 | resolveRowIndentは字下げ（px）を返す。1段12px、6段で頭打ち（72px、7段目以降は同じ）。 | 消す:ソース | `js/core/ItemRowRules.js` `resolveRowIndent`（JSDoc・定数INDENT_STEP・INDENT_MAX_DEPTH） |  |  |
| 61-012 | 4「名前の幅の見積もり（`index.html`のCSS」 | 名前の幅の見積もり（index.htmlのCSSの値からの計算で実測ではない。240−枠−スクロールバー−余白−サムネイル−間−字下げ72−目・鍵の帯40…≒50px、フォルダは約42px）。 | 移す:JSDoc | `js/core/ItemRowRules.js` `resolveRowIndent`（JSDocに名前の幅の見積もりが無い） |  |  |
| 61-013 | 4「（20×2。Phase 11-05）」 | 目・鍵のアイコンの帯がPhase 11-05で足されたという記録。 | 消す:経緯 |  |  |  |
| 61-014 | 5「→ 行ごとの`RowView`＝`{ id, kind, name, indent」 | resolveRowViewsの戻りは行ごとのRowView（id・kind・name・indent・collapsed・canToggle・selected・selectedInGroup・insertTarget・insertLine・hiddenMark・visible・locked・hiddenByAncestor・lockedByAncestor・hidden・compound）。 | 消す:ソース | `js/core/ItemRowRules.js` `RowView`（typedef）・`js/core/ItemRowRules.js` `resolveRowViews`（JSDoc） |  |  |
| 61-015 | 5「`compound`はPhase 12-04で足した」 | compoundはPhase 12-04で、末尾の5つ（visible等）はPhase 11-05で足したという記録。 | 消す:経緯 |  |  |  |
| 61-016 | 5「行の値をそのまま渡し、目・鍵・行のうすい見た目の材料にする」 | visible・locked等は行の値をそのまま渡し、目・鍵・行のうすい見た目の材料にする。 | 消す:ソース | `js/core/ItemRowRules.js` `resolveRowViews`（JSDoc） |  |  |
| 61-017 | 5「`ItemListPanel`が`item-hidden`・目の`is-off`」 | ItemListPanelがitem-hidden・目のis-off・is-inherited・鍵のis-on・is-inheritedのクラスで表す。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスのJSDoc） |  |  |
| 61-018 | 5「`insertMark`は描き込む先の印（場所または`null`」 | insertMarkは描き込む先の印（場所またはnull。InsertTargetRules.resolveInsertMarkの結果）。 | 消す:ソース | `js/core/ItemRowRules.js` `resolveRowViews`（JSDocのparams.insertMark） |  |  |
| 61-019 | 5「旧`insertMarkId`は図形のidだったが」 | 旧insertMarkIdは図形のidだったがPhase 11-04bで場所へ変えたという記録。 | 消す:経緯 |  |  |  |
| 61-020 | 5「`selectedInGroup`＝上のフォルダのどれかが選ばれている」 | selectedInGroup＝上のフォルダのどれかが選ばれている（弱い見た目）。selected＝selectedInGroupでなく、図形ならisSelected(id)、フォルダならselectedGroupIdsにある（強い見た目）。 | 消す:ソース | `js/core/ItemRowRules.js` `resolveRowViews`（JSDoc） |  |  |
| 61-021 | 5「**描き込む先の印の割り当て**は非公開の」 | 描き込む先の印の割り当ては非公開resolveInsertMarkEffectsの1か所にまとめる（above・inside・bottomごとの行の印・線・hiddenMarkの付け方、insertTargetはinsertLineと同時に付かない）。 | 消す:ソース | `js/core/ItemRowRules.js` `resolveInsertMarkEffects`（JSDoc・コード） |  |  |
| 61-022 | 5「**見えない行の印`hiddenMark`**」 | hiddenMarkは閉じたフォルダの行で、中の選択・描き込む先の割り当てがあるとき真（自分が選ばれていても出す。見えている外側の閉じたフォルダにだけ出る）。 | 消す:ソース | `js/core/ItemRowRules.js` `resolveRowViews`（JSDoc・コード） |  |  |
| 61-023 | 5「`selectedGroupIds`は`Iterable`で受ける」 | selectedGroupIdsはIterableで受ける。 | 消す:ソース | `js/core/ItemRowRules.js` `resolveRowViews`（JSDocのparams.selectedGroupIds） |  |  |
| 61-024 | 5「`insertLine`＝`{ edge: 'before'」 | insertLine＝{ edge: before\|after, indent }またはnull。ItemListPanelがクラスinsert-line-before／after・カスタムプロパティ--insert-line-indentで表す。 | 消す:ソース | `js/core/ItemRowRules.js` `RowView`（typedef insertLine）・`js/palette/ItemListPanel.js` `ItemListPanel`（クラスのJSDoc） |  |  |
| 61-025 | 6「→ `{ selectedIds, markId, indexes }`」 | resolveRowHighlightは強調の行のid・印の行のid・スクロールの対象の添字を返し、hasHighlightChanged・resolveSelectionScrollTopへ渡す。 | 消す:ソース | `js/core/ItemRowRules.js` `resolveRowHighlight`（JSDoc） |  |  |
| 61-026 | 6「（`ListScrollRules`は変えていない）」 | ListScrollRulesは変えていないという記録。 | 消す:経緯 |  |  |  |
| 61-027 | 7「複合パスの行の値（Phase 12-04」 | 複合パスの行の値をPhase 12-04で足した（ItemRow・RowViewにcompoundを足した）という記録。 | 消す:経緯 |  |  |  |
| 61-028 | 7「`buildItemRows`（非公開の`visitList`）が行に」 | visitListが行にcompound（フォルダならisCompoundGroup(item)、図形はfalse）を持たせ、resolveRowViewsが見た目にrow.compoundを渡す。 | 消す:ソース | `js/core/ItemRowRules.js` `ItemRow`（typedef compound）・`js/core/ItemRowRules.js` `RowView`（typedef compound）・`js/core/ItemRowRules.js` `visitList`（コード） |  |  |
| 61-029 | 7「`ItemListPanel`がフォルダの行の絵」 | ItemListPanelがフォルダの行の絵.item-row-folder-iconへのis-compoundの付け外しに使う。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスのJSDoc） |  |  |
| 61-030 | 7「内側の複合パス（外側の複合パスの中のフォルダ）」 | 内側の複合パス・閉じた／空のフォルダも、値を持てば複合パスの絵になる（効くかは絵では示さない）。 | 移す:JSDoc | `js/core/ItemRowRules.js` `ItemRow`（typedef compound。内側・閉じた・空のフォルダの扱いが無い） |  |  |
| 61-031 | 7「importに`core/CompoundPathRules`の`isCompoundGroup`を足し」 | importにisCompoundGroupを足し、先頭の責務のimportの列も直したという記録。 | 消す:経緯 |  |  |  |
| 61-032 | 7「（**importの向き**：`CompoundPathRules`は」 | importの向き：CompoundPathRulesはItemTreeRules・ItemStateRulesだけをimportし（このファイルをimportしないので循環しない）、ListDragRulesがこのファイルをimportする。 | 消す:ソース | `js/core/CompoundPathRules.js` 先頭の責務定義（importは ItemTreeRules・ItemStateRules のみ）・`js/core/ListDragRules.js`（コード。import） |  |  |
| 61-033 | 7「ほかの項目は変えていない」 | compound以外の項目は変えていないという記録。 | 消す:経緯 |  |  |  |
| 61-034 | 7「テスト：`test/core/ItemRowRules.compound.test.js`」 | compoundのテストの置き場（ItemRowRules.compound.test.js）。 | 消す:ソース | `test/core/ItemRowRules.compound.test.js`（先頭の責務定義） |  |  |
| 61-035 | 7「（5件。」 | テスト件数5件の記録。 | 消す:経緯 |  |  |  |
| 61-036 | 7「既存の`ItemRowRules.test.js`は行・見た目」 | 既存のItemRowRules.test.jsは変更なしで合格したという記録。 | 消す:経緯 |  |  |  |
| 61-037 | 8「`resolveRowHover`の`queryExists`（図形だけを見る）」 | フォルダの行のホバー：resolveRowHoverのqueryExistsは図形だけを見るのでフォルダのidでは偽になり、規則はclearを返す。 | 移す:JSDoc | `js/core/ItemListRules.js` `resolveRowHover`（JSDocにフォルダのidでclearになることが無い） |  |  |
| 61-038 | 8「（変更なし）」 | ホバーの扱いは変更なしという記録。 | 消す:経緯 |  |  |  |
| 61-039 | 9「渡された入れ子の`kind`・`name`・`children`・`collapsed`」 | 読むのは入れ子のkind・name・children・collapsed、図形のitem.shapeとitemIdOfの結果だけ。 | 移す:先頭 | `js/core/ItemRowRules.js` |  |  |
| 61-040 | 9「`visible`・`locked`の値は読まない」 | visible・lockedの値は読まない（ItemStateRulesが決めた状態を受け取る）。 | 消す:ソース | `js/core/ItemRowRules.js` `buildItemRows`（JSDoc「受け継ぐ計算はここに書かない」） |  |  |
| 61-041 | 9「importは`core/ItemTreeRules`（`ITEM_KIND`）」 | importはcore/ItemTreeRules・GroupTreeRules・ItemPlaceRules・ItemStateRules・CompoundPathRulesのみ。 | 消す:ソース | `js/core/ItemRowRules.js` 先頭の責務定義（importの列） |  |  |
| 61-042 | 9「（`collectItemStates`。Phase 11-05）」 | importの括弧に付いたPhase 11-05・Phase 12-04の記録。 | 消す:経緯 |  |  |  |
| 61-043 | 10「DOM・`VectorModel`・`ItemListPanel`」 | DOMにも VectorModel にも触れない・状態を持たない。 | 消す:ソース | `js/core/ItemRowRules.js` 先頭の責務定義 |  |  |
| 61-044 | 10「図形のプロパティ・図形種別・操作モード」 | ItemListPanel・図形のプロパティ・図形種別・操作モードを知らない。 | 移す:先頭 | `js/core/ItemRowRules.js` |  |  |
| 61-045 | 11「**使う側**：`wiring/ItemListWiring`」 | 使う側はwiring/ItemListWiring（sync・行のクリック・三角・行のドラッグのgetRows・サムネイルの描画）とcore/ListDragRules（resolveRowIndent。線の字下げ）。 | 消す:ソース | `js/wiring/ItemListWiring.js`・`js/core/ListDragRules.js`（コード。import） |  |  |
| 61-046 | 12「**重さ**：同期は1フレームに1回」 | 同期は1フレームに1回、行の組み立ては1回、パネルは変わった行だけDOMへ書く、フォルダの行のサムネイルは描かない。 | 消す:ソース | `js/wiring/ItemListWiring.js` `#requestSync`（JSDoc）・`js/palette/ItemListPanel.js` `render`（JSDoc）・`js/wiring/ItemListWiring.js`（サムネイルの描画のJSDoc「フォルダの行はshapeがnullで飛ばす」） |  |  |
| 61-047 | 13「**置き場所の理由**：行の並び・見た目の判定を」 | 行の並び・見た目の判定をwiring/（判定を持たない）にもpalette/（何もimportしない）にも置けず、node --testで確かめるため、状態を持たない関数としてcore/に置いた。 | 移す:先頭 | `js/core/ItemRowRules.js` |  |  |
| 61-048 | 13「`buildItemRows`は元は`ItemListRules`にあったが」 | buildItemRowsは元はItemListRulesにあったが分けたという記録。 | 消す:経緯 |  |  |  |
| 61-049 | 14「**テスト**：`test/core/ItemRowRules.test.js`」 | ItemRowRulesのテストの置き場と観点（行・見た目・resolveRowHighlight・表示ロックの状態）。 | 消す:ソース | `test/core/ItemRowRules.test.js`（先頭の責務定義・コード） |  |  |
| 61-050 | 14「（50件。Phase 11-05で」 | テスト件数50件と、Phase 11-05・11-04a・11-04bで足したテストの件数の記録。 | 消す:経緯 |  |  |  |
