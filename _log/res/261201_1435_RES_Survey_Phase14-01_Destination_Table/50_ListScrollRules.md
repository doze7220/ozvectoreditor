# `50_ListScrollRules.md`（`./_doc/arch/50_ListScrollRules.md` 1〜9行の項目の行き先）

元の資料: `./_doc/arch/50_ListScrollRules.md`
表が覆う行の範囲: 1〜9行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 50-001 | 1「図形の一覧の、見えている行の範囲」 | ListScrollRules.jsの責務（見えている行の範囲・選択が変わったかの判定・強調が変わったかの判定・強調の行へのスクロール位置を状態を持たない関数として提供する） | 消す:ソース | `js/core/ListScrollRules.js` 先頭の責務定義（流れの参照は3章28.） |  |  |
| 50-002 | 1「（Phase 11-02で新設。」 | 新設のPhaseの記録 | 消す:経緯 |  |  |  |
| 50-003 | 2「**公開**：`resolveVisibleRowRange`」 | 公開する関数の一覧 | 消す:ソース | `js/core/ListScrollRules.js` export（コード） |  |  |
| 50-004 | 2「`hasHighlightChanged`（Phase 11-03）」 | hasHighlightChangedを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 50-005 | 3「**`resolveVisibleRowRange({ scrollTop」 | resolveVisibleRowRangeの引数と戻り値（{start,end}。endは含まない） | 消す:ソース | `js/core/ListScrollRules.js` `resolveVisibleRowRange` JSDoc |  |  |
| 50-006 | 3「見えている行の添字の範囲（`end`は含まない）」 | 前後にoverscan行の余裕を足し、0〜rowCountに収める | 消す:ソース | `js/core/ListScrollRules.js` `resolveVisibleRowRange` JSDoc |  |  |
| 50-007 | 3「行数・高さ・行の高さのどれかが正でなければ」 | 行数・高さ・行の高さのどれかが正でなければ{start:0,end:0} | 消す:ソース | `js/core/ListScrollRules.js` `resolveVisibleRowRange`（コード） |  |  |
| 50-008 | 3「サムネイルを描く行の範囲に使う」 | サムネイルを描く行の範囲に使い、ItemListWiringが余裕4行で呼ぶ | 消す:ソース | `js/wiring/ItemListWiring.js` `THUMBNAIL_OVERSCAN_ROWS`・`js/wiring/ItemListWiring.js` `#drawVisibleThumbnails` JSDoc |  |  |
| 50-009 | 4「**`hasSelectionChanged(previousIds, nextIds)`**」 | 選択が集合として違えば真（並びの違いは同じとみなす） | 消す:ソース | `js/core/ListScrollRules.js` `hasSelectionChanged` JSDoc |  |  |
| 50-010 | 4「「前」は選択集合の写しではなく、今の**表示**」 | 「前」には今の表示（panel.getSelectedRowIds()）を渡す | 消す:ソース | `js/wiring/ItemListWiring.js` `sync`（コード） |  |  |
| 50-011 | 4「（一覧は選択集合の写しを持たない。2章）」 | 一覧は選択集合の写しを持たない（選択の持ち主はVectorModel） | 残す:2章 | `js/core/VectorModel.js` | PROJECT_ARCHITECTURE.md:523・53_ItemListWiring.md:11 |  |
| 50-012 | 5「**`hasHighlightChanged({ previousSelectedIds,」 | hasHighlightChangedの引数 | 消す:ソース | `js/core/ListScrollRules.js` `hasHighlightChanged` JSDoc @param |  |  |
| 50-013 | 5「（Phase 11-03）：強調が変わったか」 | hasHighlightChangedを足したPhaseの記録 | 消す:経緯 |  |  |  |
| 50-014 | 5「強調が変わったか。`hasSelectionChanged」 | 強調が変わったとは、選択が集合として違う、または印のidが違うこと | 消す:ソース | `js/core/ListScrollRules.js` `hasHighlightChanged` JSDoc |  |  |
| 50-015 | 5「`wiring/ItemListWiring.sync`が、真なら」 | ItemListWiring.syncが、真なら選ばれている行（無ければ印の行）の添字をresolveSelectionScrollTopへ渡してスクロールする（見えていれば動かない） | 消す:ソース | `js/wiring/ItemListWiring.js` `sync`（コード・コメント「選ばれている行があればその行、無ければ印の行を見せる」） |  |  |
| 50-016 | 5「一覧で押して変わったときは`sync({ allowScroll: false })`」 | 一覧で押して変わったときはsync({ allowScroll: false })を先に呼ぶためスクロールしない | 消す:ソース | `js/wiring/ItemListWiring.js` `sync` JSDoc @param allowScroll・`js/wiring/ItemListWiring.js` `#handleRowClick`（コメント） |  |  |
| 50-017 | 6「**`resolveSelectionScrollTop({ selectedIndexes」 | resolveSelectionScrollTopの引数と戻り値（number\|null） | 消す:ソース | `js/core/ListScrollRules.js` `resolveSelectionScrollTop` JSDoc |  |  |
| 50-018 | 6「選ばれている行が無い・`height`か`rowHeight`が正」 | 選ばれている行が無い・heightかrowHeightが正でないならnull | 消す:ソース | `js/core/ListScrollRules.js` `resolveSelectionScrollTop`（コード） |  |  |
| 50-019 | 6「**行の中心が見えている範囲」 | 行の中心が見えている範囲にある行が1つでもあればnull、そうでなければいちばん上の選ばれている行が全部見える最小の移動（rowHeight>heightなら上端） | 消す:ソース | `js/core/ListScrollRules.js` `resolveSelectionScrollTop` JSDoc |  |  |
| 50-020 | 6「「行が見えている」を行の中心で決める」 | 「行が見えている」を行の中心で決める | 消す:ソース | `js/core/ListScrollRules.js` `resolveSelectionScrollTop` JSDoc |  |  |
| 50-021 | 6「は計画での判断」 | 判断の出どころを述べる語（計画での判断） | 消す:経緯 |  |  |  |
| 50-022 | 7「**読むもの・知らないこと**：渡された数値と配列だけ」 | 渡された数値と配列だけを読み、何もimportせず、DOM・VectorModel・図形を知らず、引数を書き換えない | 消す:ソース | `js/core/ListScrollRules.js` 先頭の責務定義・各関数のJSDoc |  |  |
| 50-023 | 8「**使う側**：`wiring/ItemListWiring`だけ」 | 使う側はItemListWiringだけ（sync・#drawVisibleThumbnails） | 消す:ソース | `js/wiring/ItemListWiring.js` import（コード） |  |  |
| 50-024 | 9「**テスト**：`test/core/ListScrollRules.test.js」 | ListScrollRules.test.jsが規則を確かめている | 消す:ソース | `test/core/ListScrollRules.test.js` 先頭の責務定義 | 16_test.md:249 |  |
| 50-025 | 9「（27件。22件＋Phase 11-03の」 | テストの件数と、Phase別の増減の記録 | 消す:経緯 |  |  |  |
