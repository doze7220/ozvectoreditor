# 68_VertexDragRules.md の行き先の表

* 元の資料: `./_doc/arch/68_VertexDragRules.md`
* 表が覆う行の範囲: 1〜9行（全9行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 68-001 | 1「頂点のハンドルのドラッグ（頂点のまとめ移動）で、押した頂点（アンカー）の行き先から」 | VertexDragRulesの責務：頂点のハンドルのドラッグ（まとめ移動）で、押した頂点（アンカー）の行き先から、動かす頂点すべての座標の組を組み立てる規則を、状態を持たない関数として提供する。 | 消す:ソース | `js/core/VertexDragRules.js` 先頭の責務定義 |  |  |
| 68-002 | 1「（Phase 12-03で新設。」 | Phase 12-03で新設という記録。 | 消す:経緯 |  |  |  |
| 68-003 | 1「`InputTracker`の`#applyLeftDragUpdate`の座標の組み立てを、ふるまいを変えずに切り出した」 | InputTrackerの#applyLeftDragUpdateの座標の組み立てを、ふるまいを変えずに切り出したという記録。 | 消す:経緯 |  |  |  |
| 68-004 | 2「**公開**：`buildVertexDragUpdates(origins, anchor」 | 公開はbuildVertexDragUpdates(origins, anchor, target, anchorOrigin)→VertexDragUpdate[]とtypedef VertexDragOrigin（{ shapeId, handle, vertexIndex, x, y }。x・yはアンカーだけnullがあり得る）・VertexDragUpdate（{ id, vertexIndex, x, y }。VectorModel.updateVerticesの引数の要素の形）。 | 消す:ソース | `js/core/VertexDragRules.js` `buildVertexDragUpdates`（export（コード））・`js/core/VertexDragRules.js` `VertexDragOrigin`（typedef）・`js/core/VertexDragRules.js` `VertexDragUpdate`（typedef） |  |  |
| 68-005 | 3「**`buildVertexDragUpdates`**：`origins`の順に」 | buildVertexDragUpdatesはoriginsの順に新しい配列を返す。アンカー（===で比べる）にはtargetをそのまま入れ（足し算を通さない）、ほかの頂点にはanchorOriginがnullでなければ移動量(target−anchorOrigin)を各自の押下時のx・yへ足した値を、nullなら移動量0として入れる。引数を書き換えない。 | 消す:ソース | `js/core/VertexDragRules.js` `buildVertexDragUpdates`（JSDoc） |  |  |
| 68-006 | 4「**アンカーの行き先をそのまま渡す理由**」 | origin+(target−origin)は浮動小数ではtargetと厳密に一致しないことがあり、吸い付いた先の頂点の座標からずれて隣り合う塗りにすき間ができるため、アンカーの行き先をそのまま渡す。崩さないこと。 | 消す:ソース | `js/core/VertexDragRules.js` `buildVertexDragUpdates`（JSDoc） | PROJECT_ARCHITECTURE.md:562 |  |
| 68-007 | 4「頂点を1つだけ選んだときの結果を、Phase 08-02b以来の動き」 | 頂点を1つだけ選んだときの結果をPhase 08-02b以来の動きと完全に同じに保つ要でもあるという記録。 | 消す:経緯 |  |  |  |
| 68-008 | 5「**読むもの**：渡された引数だけ。importなし。」 | 読むのは渡された引数だけ。importなし。 | 消す:ソース | `js/core/VertexDragRules.js` 先頭の責務定義（importなし） |  |  |
| 68-009 | 6「**知らないこと**：DOM・`VectorModel`・図形・図形種別」 | DOM・モデル・図形・吸い付き（結合する吸い付き・吸い付くだけ）・スナップ（丸め）を知らない。状態を持たない。 | 消す:ソース | `js/core/VertexDragRules.js` 先頭の責務定義 |  |  |
| 68-010 | 6「行き先（吸い付けばその座標、吸い付かなければ丸めた座標）は」 | 行き先（吸い付けばその座標、吸い付かなければ丸めた座標）は呼び出し側（InputTracker）が決めて渡す。 | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate`（JSDoc） |  |  |
| 68-011 | 7「**使う側**：`core/InputTracker`の`#applyLeftDragUpdate`」 | 使う側はcore/InputTrackerの#applyLeftDragUpdate（DRAGGING_HANDLE）だけ。結果をmodel.updateVerticesへ1回で渡す（通知1回・取り消し1件）。 | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate`（JSDoc・コード。import） |  |  |
| 68-012 | 8「**置き場所の理由**：`VertexHandleRules`の責務」 | VertexHandleRulesの責務（頂点のハンドルの一覧・判定・範囲）とは別の責務のため新しいファイル。InputTrackerはテストを置かない方針のため、「押した点だけが吸い付き、ほかの選んだ点は同じ量だけ動く」をnode --testで確かめられるよう、座標の組み立てを状態を持たない規則へ切り出した。 | 移す:先頭 | `js/core/VertexDragRules.js` |  |  |
| 68-013 | 9「**テスト**：`test/core/VertexDragRules.test.js`」 | VertexDragRulesのテストの観点（規則5件：アンカーがtargetと厳密に一致・点3つの移動量と並び・anchorOriginがnull・同一性での比較・引数不変、流れ3件：吸い付き・結合しない吸い付き・動かしている図形には吸い付かない）。 | 消す:ソース | `test/core/VertexDragRules.test.js`（先頭の責務定義・コード） |  |  |
| 68-014 | 9「（8件。」 | テスト件数8件の記録。 | 消す:経緯 |  |  |  |
