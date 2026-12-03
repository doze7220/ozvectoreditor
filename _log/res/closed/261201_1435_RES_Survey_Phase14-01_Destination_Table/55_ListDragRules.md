# 行き先の表：`55_ListDragRules.md`
* 元の資料：`./_doc/arch/55_ListDragRules.md`
* 表が覆う行の範囲：1〜13行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`55-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 55-001 | 1「ListDragRules.js」 | ListDragRules.js は、図形の一覧の行のドラッグ（出し入れ・並べ替え）の規則を状態を持たない関数として提供し、動かすもの・ドロップ位置（場所）・線と目立たせる行・行の並びの比較・自動スクロールの量を求める | 消す:ソース | `js/core/ListDragRules.js` 先頭の責務定義・`isSameRows` のJSDoc | PROJECT_ARCHITECTURE.md:81 |  |
| 55-002 | 1「Phase 11-03で新設」 | ListDragRules.js を新設したPhase番号 | 消す:経緯 |  |  |  |
| 55-003 | 1「行の並びの添字ではなく入る場所」 | 行の並びの添字ではなく入る場所（ItemPlaceRules）で話すよう書き直したPhase番号と過去との比較 | 消す:経緯 |  |  |  |
| 55-004 | 2「**公開**」 | 公開は resolveDraggedUnitIds・resolveDraggedRowIds・resolveDropPlace・resolvePlaceMark・isSameRows・resolveAutoScrollTop と typedef ListArea・PlaceMark。定数（自動スクロールの帯24px・最小90px/秒・最大900px/秒・経過時間の上限50ms、割合の境0.5・0.25・0.75、送り切りの余裕1px）はファイル内のもので export しない | 消す:ソース | `js/core/ListDragRules.js` export の並び（コード）・`AUTO_SCROLL_BAND` ほか定数のJSDocと値（コード）・`ListArea`・`PlaceMark` のtypedef |  |  |
| 55-005 | 2「旧`resolveDraggedIds`」 | 旧 resolveDraggedIds・resolveDropIndex・resolveDropMark・reorderRowsForDrop・isSameOrder・toDrawOrder と typedef RowIds・DropMark を消した旧称の記録と、並びごと組み直す手順を moveItems の1回の計算に置き換えたこと | 消す:経緯 |  |  |  |
| 55-006 | 3「**`resolveDraggedUnitIds({ unitIds, pressedId })`**」 | 動かすまとまりのid。unitIds（選んでいるまとまり。前順。折りたたまれて行の無いものも含む）に pressedId があれば unitIds の写し、無ければ [pressedId]（選んでいるフォルダの中の行はその行だけ）。新しい配列 | 消す:ソース | `js/core/ListDragRules.js` `resolveDraggedUnitIds` のJSDoc |  |  |
| 55-007 | 3「**`resolveDraggedRowIds({ rows, draggedIds })`**」 | うすく見せる行のid（動かすものの行と、動かすフォルダの中の行）。row.id か row.ancestorIds のどれかが draggedIds にある行のid（行の並びの順） | 消す:ソース | `js/core/ListDragRules.js` `resolveDraggedRowIds` のJSDoc |  |  |
| 55-008 | 4「**`resolveDropPlace({ pointerX, pointerY, area, rows })`**」 | ポインターの位置から場所（ItemPlace）または null を求める。area（ListArea）・rows（ドラッグが始まった時点の見えている行）の意味と、上から順の(1)左右へ外れたら null・(2)行が空・寸法が正でないなら null・(3)y を [top, top+height] へ収め scrollTop を足す・(4)最後の行より下の空いている所と、一番下まで送り切って下へ外れたときは { bottom, null }・(5)図形の行は fraction 0.5 で above／below、フォルダの行は 0.25・0.75 の境で above／inside／（開いていて中身があれば inside、折りたたみ・空なら below）。一番上の行より上へ外れるとその行の above | 消す:ソース | `js/core/ListDragRules.js` `resolveDropPlace` のJSDoc・本文のコード |  |  |
| 55-009 | 4「(b)が要るのは」 | 一番下まで送り切った判定(b)が要る理由：height（clientHeight）は整数へ丸められ scrollTop は小数を取り得て、送り切っても(a)の和が行の総高に1px未満だけ足りないことがあるため（例：見える高さ498.4px・20行 → 498＋221.6＝719.6＜720。表示倍率が125%等でも届く） | 移す:JSDoc | `js/core/ListDragRules.js` `resolveDropPlace` | 55_ListDragRules.md:13 |  |
| 55-010 | 4「入れられない場所かどうか（自分の中など）」 | 入れられない場所かどうか（自分の中など）はこの関数では見ない（ItemPlaceRules.canMoveItems。ItemListRowDrag が注入された canDrop で見る） | 移す:JSDoc | `js/core/ListDragRules.js` `resolveDropPlace` | 56_ItemListRowDrag.md:11 |  |
| 55-011 | 5「**`resolvePlaceMark({ rows, place })`**」 | 場所から、線を出す行（または目立たせる行）と見せ方（id・edge の before／after／inside・indent）を求める。above→before・字下げは resolveRowIndent(row.depth)、below→after、inside→inside・字下げ0（線は出さず行を目立たせる＝ItemListPanel の drop-inside）、{ bottom, null }→最後の行の after・字下げ0。place が null・行が無い・place.id の行が rows に無い・{ bottom, フォルダ } は null | 消す:ソース | `js/core/ListDragRules.js` `resolvePlaceMark`・`PlaceMark` のJSDoc・`js/palette/ItemListPanel.js` クラスのJSDoc（`drop-inside`） |  |  |
| 55-012 | 6「**`isSameRows(a, b)`**」 | 2つの行の並びが同じか。長さと各位置の id・depth・collapsed・isEmpty が同じなら真（並びのid が同じでも入れ子・折りたたみが変わったら違うとして、取りやめるため） | 消す:ソース | `js/core/ListDragRules.js` `isSameRows` のJSDoc |  |  |
| 55-013 | 7「**`resolveAutoScrollTop({ pointerX, pointerY, area, elapsedMs })`**」 | 新しいスクロール位置または null。左右へ外れている・height が正でない・maxScrollTop が正でないなら null。上端・下端の帯（24px。height/2 を超えない）に入った深さに応じて90〜900px/秒（外れていれば最大）、経過時間は50msまで、0〜maxScrollTop に収め、今の scrollTop と同じなら null | 消す:ソース | `js/core/ListDragRules.js` `resolveAutoScrollTop` のJSDoc |  |  |
| 55-014 | 7「帯の境目ちょうど（`y === top + band`）は帯の外」 | 帯の境目ちょうど（y === top + band）は帯の外 | 消す:ソース | `js/core/ListDragRules.js` `resolveAutoScrollTop`（`<`・`>` の比較＝コード） |  |  |
| 55-015 | 7「Phase 11-03から変えていない」 | 帯の境目の扱いを Phase 11-03 から変えていないという過去との比較 | 消す:経緯 |  |  |  |
| 55-016 | 8「**フォルダの無い絵**」 | フォルダの無い絵では above(行i)／below(行i) は旧規則の dropIndex = i／i+1 と同じ並びになるという過去の規則との比較 | 消す:経緯 |  |  |  |
| 55-017 | 8「境目の0.5は下側」 | 図形の行の境目の0.5は下側（Math.round と同じ） | 消す:ソース | `js/core/ListDragRules.js` `resolveDropPlace`（`fraction < SHAPE_HALF`＝コード）・`test/core/ListDragRules.test.js` の「図形の行の境目（0.5）は下側」 |  |  |
| 55-018 | 8「テストで`moveItems`の結果と一致を確かめている」 | フォルダの無い並びで moveItems の結果と一致することをテストで確かめている | 消す:ソース | `test/core/ListDragRules.test.js` の「フォルダの無い並びでは、ItemPlaceRules.moveItems の結果が…と一致する」 |  |  |
| 55-019 | 9「**読むもの**」 | 読むものは渡された配列・数値・area・行の kind・depth・collapsed・isEmpty・ancestorIds だけ。import は core/ItemTreeRules（ITEM_KIND）・core/ItemRowRules（resolveRowIndent）・core/ItemPlaceRules（PLACE_KIND）のみで、ItemRowRules は ListDragRules を import しない | 消す:ソース | `js/core/ListDragRules.js` 先頭の責務定義・import の並び（コード）・`js/core/ItemRowRules.js` の import の並び（コード） | 61_ItemRowRules.md:11 |  |
| 55-020 | 10「**知らないこと**」 | DOM・VectorModel・図形・操作モード・履歴・requestAnimationFrame を知らず、状態を持たず、引数を書き換えない | 消す:ソース | `js/core/ListDragRules.js` 先頭の責務定義・import の並び（コード） |  |  |
| 55-021 | 11「**使う側**」 | 使う側は wiring/ItemListRowDrag だけ（main.js・ItemListWiring は直接使わない） | 消す:ソース | `js/wiring/ItemListRowDrag.js` の import（コード） | 56_ItemListRowDrag.md:10 |  |
| 55-022 | 12「行のドラッグの判定・計算を」 | 行のドラッグの判定・計算を、wiring/（判定を持たない）にも palette/（何もimportしない）にも置けず、node --test で確かめるため、状態を持たない関数として core/ に置いた | 消す:ソース | `js/core/ListDragRules.js` 先頭の責務定義（状態を持たず、DOMにも触れない） |  |  |
| 55-023 | 12「行の操作の判定（ドラッグを始めてよいか等）は」 | 行の操作の判定（ドラッグを始めてよいか等）は操作モードを知る ItemListRules に置き、ListDragRules には操作モードを知らない計算だけを置く | 移す:先頭 | `js/core/ListDragRules.js` |  |  |
| 55-024 | 13「（49件。」 | テストの件数の記録（49件） | 消す:経緯 |  |  |  |
| 55-025 | 13「（Phase 11-03から変えていない）」 | resolveAutoScrollTop のテストを Phase 11-03 から変えていないという過去との比較 | 消す:経緯 |  |  |  |
| 55-026 | 13「**テスト**」 | test/core/ListDragRules.test.js が確かめている内容（resolveAutoScrollTop・resolveDraggedUnitIds・resolveDraggedRowIds・resolveDropPlace の図形・フォルダの各境・折りたたみ・空・一番上より上・左右・空いている所・小数のスクロール位置での送り切り・resolvePlaceMark・isSameRows） | 消す:ソース | `test/core/ListDragRules.test.js` の describe・it の名前 | 16_test.md:261・294・295 |  |
