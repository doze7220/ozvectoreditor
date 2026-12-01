# `49_ListSelectionRules.md`（`./_doc/arch/49_ListSelectionRules.md` 1〜9行の項目の行き先）

元の資料: `./_doc/arch/49_ListSelectionRules.md`
表が覆う行の範囲: 1〜9行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 49-001 | 1「一覧の行（図形・フォルダ）のクリック」 | ListSelectionRules.jsの責務（行のクリック・Ctrl・Shiftでの次の選択と起点の次の値を状態を持たない関数として提供する） | 消す:ソース | `js/core/ListSelectionRules.js` 先頭の責務定義（流れの参照は3章28.） |  |  |
| 49-002 | 1「（Phase 11-02で新設。」 | 新設とresolveRowClickSelectionを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 49-003 | 2「**公開**：`resolveListClickSelection({ rowIds」 | resolveListClickSelectionの引数の並びと戻り値（ids・anchorId） | 消す:ソース | `js/core/ListSelectionRules.js` `resolveListClickSelection`・`js/core/ListSelectionRules.js` `ListClickSelection` JSDoc |  |  |
| 49-004 | 2「`rowIds`は行の図形idの並び」 | rowIds・selectedIds・hitId・additive・range・anchorIdの意味（rowIdsは行のid=図形またはフォルダの並び） | 消す:ソース | `js/core/ListSelectionRules.js` `resolveListClickSelection` JSDoc @param |  | 相違 |
| 49-005 | 2「Phase 11-04aで、フォルダの行を含む」 | resolveRowClickSelectionを足したPhaseの記録（既存の関数は変えていない） | 消す:経緯 |  |  |  |
| 49-006 | 3「**規則**：`range`（`additive`によらず優先）」 | range（Shift）の規則（起点から`hitId`までの`rowIds`の連続した部分、起点の選び方、返すanchorIdは渡されたまま） | 消す:ソース | `js/core/ListSelectionRules.js` `resolveListClickSelection` JSDoc |  |  |
| 49-007 | 3「`additive`＝`SelectionRules.resolveClickSelection」 | additive（Ctrl）は resolveClickSelection(selectedIds, hitId, true) の結果、anchorIdはhitId | 消す:ソース | `js/core/ListSelectionRules.js` `resolveListClickSelection` JSDoc |  |  |
| 49-008 | 3「（外したときも。外した行は選ばれていないため」 | Ctrlで外したときもanchorIdはhitId。外した行は選ばれていないため、次のShiftではいちばん上の選ばれている行が起点になる | 移す:JSDoc | `js/core/ListSelectionRules.js` `resolveListClickSelection` |  |  |
| 49-009 | 3「どちらでもなければ`ids = [hitId]`」 | どちらでもなければids=[hitId]・anchorId=hitId | 消す:ソース | `js/core/ListSelectionRules.js` `resolveListClickSelection` JSDoc |  |  |
| 49-010 | 3「`hitId`が`rowIds`に無いときは」 | hitIdがrowIdsに無いときは選択の写しと渡された起点をそのまま返す（防御） | 消す:ソース | `js/core/ListSelectionRules.js` `resolveListClickSelection` JSDoc |  |  |
| 49-011 | 3「引数を書き換えず、新しい配列を返す」 | 引数を書き換えず新しい配列を返す | 消す:ソース | `js/core/ListSelectionRules.js` 先頭の責務定義 |  |  |
| 49-012 | 4「**`resolveRowClickSelection({ rows,」 | resolveRowClickSelectionの引数の並びと戻り値（ids・groupIds・anchorId） | 消す:ソース | `js/core/ListSelectionRules.js` `resolveRowClickSelection`・`js/core/ListSelectionRules.js` `RowClickSelection` JSDoc |  |  |
| 49-013 | 4「（Phase 11-04a。typedef`RowClickSelection`）」 | resolveRowClickSelectionを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 49-014 | 4「`rows`は`ItemRowRules.buildItemRows`の見えている行」 | rows・selectedIds・selectedGroupIdsの意味（見えている行・折りたたまれて行の無い図形も含む選択の全体・選んでいるフォルダ） | 消す:ソース | `js/core/ListSelectionRules.js` `resolveRowClickSelection` JSDoc @param |  |  |
| 49-015 | 4「行ごとの「選ばれている」を、図形の行＝」 | 図形の行＝selectedIdsにある、フォルダの行＝自分か上のフォルダがselectedGroupIdsにある、とし、resolveListClickSelectionで次の行のidと起点を得る（起点・範囲の規則を二重に書かない） | 消す:ソース | `js/core/ListSelectionRules.js` `resolveRowClickSelection` JSDoc |  |  |
| 49-016 | 4「ふつう・`Shift`：結果の行の`shapeIds`の和」 | ふつう・Shiftでは、結果の行のshapeIdsの和がids、フォルダの行がgroupIds | 消す:ソース | `js/core/ListSelectionRules.js` `resolveRowClickSelection` JSDoc |  |  |
| 49-017 | 4「`Ctrl`で足すとき：今の`selectedIds`＋押した行の」 | Ctrlで足すとき、今のselectedIds＋押した行のshapeIds、selectedGroupIds＋（フォルダなら）そのid | 消す:ソース | `js/core/ListSelectionRules.js` `resolveRowClickSelection` JSDoc |  |  |
| 49-018 | 4「`Ctrl`で外すとき（`resolveListClickSelection`の結果に」 | Ctrlで外すとき、selectedIdsから押した行のshapeIdsを、selectedGroupIdsから押したid・中のフォルダ・上のフォルダを引く | 消す:ソース | `js/core/ListSelectionRules.js` `resolveRowClickSelection` JSDoc |  |  |
| 49-019 | 4「＝選んでいるフォルダの中の図形を外すと外側のフォルダも」 | 上のフォルダを引くのは、選んでいるフォルダの中の図形を外すと外側のフォルダも選んでいる状態から外れるため（ほかの図形は選ばれたまま） | 移す:JSDoc | `js/core/ListSelectionRules.js` `resolveRowClickSelection` |  |  |
| 49-020 | 4「`Shift`の範囲ではフォルダの行が全中身を選ぶため」 | Shiftの範囲ではフォルダの行が全中身を選ぶため、範囲の外の中身も選ばれる | 移す:JSDoc | `js/core/ListSelectionRules.js` `resolveRowClickSelection` |  |  |
| 49-021 | 4「`hitId`の行が無ければ今の選択と起点をそのまま返す」 | hitIdの行が無ければ今の選択と起点をそのまま返す（防御） | 消す:ソース | `js/core/ListSelectionRules.js` `resolveRowClickSelection` JSDoc |  |  |
| 49-022 | 4「引数を書き換えず、新しい配列を返す。」 | 引数を書き換えず新しい配列を返す | 消す:ソース | `js/core/ListSelectionRules.js` 先頭の責務定義 |  |  |
| 49-023 | 5「**読むもの**：渡された配列と値だけ」 | 規則は渡された配列と値（行のid・kind・ancestorIds・shapeIds・groupIds）だけを読み、importはSelectionRulesのみ（core/の規則どうしで循環しない） | 消す:ソース | `js/core/ListSelectionRules.js` 先頭の責務定義・import（コード） |  |  |
| 49-024 | 6「**知らないこと**：DOM・`VectorModel`・図形」 | DOM・VectorModel・図形・InputTracker・操作モード・修飾キーのイベント（Ctrl・Shiftの読み取りは呼び出し側）を知らない | 消す:ソース | `js/core/ListSelectionRules.js` 先頭の責務定義・引数（コード） |  |  |
| 49-025 | 6「起点を覚えない（覚えるのは」 | 起点を覚えない。覚えるのはItemListWiringの一時的な値#anchorId | 消す:ソース | `js/wiring/ItemListWiring.js` `#anchorId`・`js/wiring/ItemListWiring.js` `ItemListWiring` クラスのJSDoc |  |  |
| 49-026 | 7「**使う側**：`wiring/ItemListWiring`だけ」 | 使う側はItemListWiringだけ（#handleRowClick）で、結果をmodel.setSelectionByUser(ids, { groupIds, keepsCollapsed: true })へ渡し、anchorIdを起点へ渡す | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleRowClick` JSDoc・コード |  |  |
| 49-027 | 7「（Phase 11-04aで`resolveRowClickSelection`に差し替え」 | resolveRowClickSelectionへ差し替え、groupIdsとkeepsCollapsedを足した記録 | 消す:経緯 |  |  |  |
| 49-028 | 7「一覧の選択では閉じたフォルダを開かない」 | 一覧の選択では閉じたフォルダを開かない（keepsCollapsed） | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleRowClick` JSDoc「折りたたみは保つ」 |  |  |
| 49-029 | 8「**注意**：キャンバスの切り替え」 | キャンバスの切り替え（openCanvasIdが変わった）でwiring/が起点を忘れる（図形のidは別のキャンバスと同じ値になり得るため） | 消す:ソース | `js/wiring/ItemListWiring.js` `constructor`のcanvasLibrary.onChangeのコメント |  |  |
| 49-030 | 8「選択から外れた図形の頂点の選択は、」 | 選択から外れた図形の頂点の選択はVectorModelが落とし、wiring/はclearSelectedVertices()を呼ばない | 消す:ソース | `js/core/VectorModel.js` `setSelectionByUser` JSDoc |  |  |
| 49-031 | 9「**テスト**：`test/core/ListSelectionRules.test.js」 | ListSelectionRules.test.jsが規則を確かめている | 消す:ソース | `test/core/ListSelectionRules.test.js` 先頭の責務定義 | 16_test.md:285 |  |
| 49-032 | 9「（29件。16件に、Phase 11-04aの」 | テストの件数と、Phase別の増減の記録 | 消す:経緯 |  |  |  |
| 49-033 | 6「保存・履歴・作業データ・書き出しに入れない」 | 起点は履歴・作業データ・書き出しに入れない | 移す:JSDoc | `js/wiring/ItemListWiring.js` `ItemListWiring`（クラス） |  |  |
