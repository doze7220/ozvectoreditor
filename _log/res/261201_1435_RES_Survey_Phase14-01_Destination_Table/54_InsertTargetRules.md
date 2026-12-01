# 行き先の表：`54_InsertTargetRules.md`
* 元の資料：`./_doc/arch/54_InsertTargetRules.md`
* 表が覆う行の範囲：1〜12行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`54-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 54-001 | 1「InsertTargetRules.js」 | InsertTargetRules.js は、新しい図形が入る場所を決める「描き込む先」の決まり方と、一覧で印に出す描き込む先・貼り付けと複製の入る場所の規則を、状態を持たない関数として提供する | 消す:ソース | `js/core/InsertTargetRules.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:80 |  |
| 54-002 | 1「Phase 11-03で新設」 | InsertTargetRules.js を新設したPhase番号 | 消す:経緯 |  |  |  |
| 54-003 | 1「図形のidだけの持ち方から」 | 描き込む先を図形のidだけの持ち方から場所の値（ItemPlaceRules）へ書き直したPhase番号と過去との比較 | 消す:経緯 |  |  |  |
| 54-004 | 2「**公開**」 | 公開は resolveNextInsertTarget・resolveRowInsertTarget・isSameInsertTarget・resolvePastePlace・resolveDuplicatePlace・resolveInsertMark（引数の並び付き）と、typedef InsertTarget（ItemPlace のうち above・inside・bottom のいずれかで below にはならない） | 消す:ソース | `js/core/InsertTargetRules.js` export の並び・引数の並び（コード）・`InsertTarget` のtypedef |  |  |
| 54-005 | 2「旧`resolveInsertTarget`」 | 旧 resolveInsertTarget・resolveInsertMarkId を消したという旧称の記録 | 消す:経緯 |  |  |  |
| 54-006 | 3「**描き込む先の3つの形**」 | 描き込む先の3つの形（above＝その行のすぐ上、inside＝そのフォルダの中の一番上、bottom＝そのフォルダの中の一番下で id が null ならいちばん外側の一番下）と、無し＝null（いちばん外側の一番上＝最前面） | 消す:ソース | `js/core/ItemPlaceRules.js` `PLACE_KIND`・`js/core/VectorModel.js` `#insertTarget` のJSDoc・`js/core/InsertTargetRules.js` `resolvePastePlace` の @returns |  |  |
| 54-007 | 4「**`resolveNextInsertTarget`**」 | 変わった後の描き込む先を決める。引数（previousItems・items・selectedIds・selectedGroupIds・target）の意味と、上から順の(1)選んでいるまとまり・(2)null・(3)今も有効（有効の定義）・(4)無くなった、引数を書き換えない | 消す:ソース | `js/core/InsertTargetRules.js` `resolveNextInsertTarget`・`isValidInsertTarget` のJSDoc |  |  |
| 54-008 | 4「(4) 無くなった」 | 描き込む先が無くなったときの求め方（inside・bottom はそのフォルダの行が無くなったものとして扱う。元の並びを index−1 から0へたどり、同じフォルダに残っている最初のものの above。無ければ外側なら items が空で null・そうでなければ { bottom, null }、フォルダなら { bottom, parentId }。元のフォルダも無ければさらに元の場所へさかのぼる。元の場所が分からなければ null） | 消す:ソース | `js/core/InsertTargetRules.js` `resolveVanishedTarget`（コード）のJSDoc | 03_VectorModel.md:14 |  |
| 54-009 | 4「これにより選んでいるまとまりが」 | 選んでいるまとまりが1つ以上あれば描き込む先は必ず選んでいるまとまりの一番上の行になるので、選択と食い違う状態を作れない（この理由はソースに無い） | 移す:JSDoc | `js/core/InsertTargetRules.js` `resolveNextInsertTarget` | 03_VectorModel.md:14 |  |
| 54-010 | 4「`items`のフォルダかどうかは`kind`で見る」 | items のフォルダかどうかは kind で見る | 消す:ソース | `js/core/InsertTargetRules.js` `isValidInsertTarget`・`resolveRowInsertTarget`（コード） |  |  |
| 54-011 | 5「**`resolveRowInsertTarget(items, id)`**」 | 図形なら { above, id }、フォルダなら { inside, id }、無ければ null。描くツールで行を押したとき＝VectorModel.setInsertTarget が使う | 消す:ソース | `js/core/InsertTargetRules.js` `resolveRowInsertTarget` のJSDoc・`js/core/VectorModel.js` `setInsertTarget` のJSDoc |  |  |
| 54-012 | 5「まとまりの一番上から決めるのも同じ関数」 | まとまりの一番上から決めるのも同じ関数で、行から描き込む先を決める規則を二重に書かない | 残す:2章 | `js/core/InsertTargetRules.js` `resolveRowInsertTarget`（行から描き込む先を決める規則の持ち主。ほかで書かない） | 54_InsertTargetRules.md:11 |  |
| 54-013 | 5「**`isSameInsertTarget(a, b)`**」 | どちらも null、または kind と id が同じか | 消す:ソース | `js/core/InsertTargetRules.js` `isSameInsertTarget` のJSDoc |  |  |
| 54-014 | 6「**`resolvePastePlace({ target, copiedGroupIds })`**」 | 貼り付けの入る場所。target が inside でその id が copiedGroupIds（自分のコピーのフォルダのid の Set）にあれば { above, その id }、そうでなければ target（null もそのまま） | 消す:ソース | `js/core/InsertTargetRules.js` `resolvePastePlace` のJSDoc |  |  |
| 54-015 | 6「**`resolveDuplicatePlace(unitIds)`**」 | 複製の入る場所。まとまりが空なら null、そうでなければ { above, 最後のid } | 消す:ソース | `js/core/InsertTargetRules.js` `resolveDuplicatePlace` のJSDoc |  |  |
| 54-016 | 7「**`resolveInsertMark({ selectedCount, target })`**」 | 一覧で印に出す描き込む先。selectedCount（選ばれている図形の数＋選んでいるフォルダの数）が1以上なら null（選ばれた行の見た目が優先）、そうでなければ target ?? null | 消す:ソース | `js/core/InsertTargetRules.js` `resolveInsertMark` のJSDoc |  |  |
| 54-017 | 7「印の割り当て（行・線・見えない行の印）」 | 印の割り当て（行・線・見えない行の印）は ItemRowRules.resolveRowViews が行う | 消す:ソース | `js/core/ItemRowRules.js` `resolveRowViews`（insertMark 引数のJSDoc） | 61_ItemRowRules.md:5 |  |
| 54-018 | 8「**読むもの**」 | 読むものは渡された入れ子の kind・itemIdOf の結果・選択の Set・場所の値だけ。import は ItemTreeRules（ITEM_KIND）・GroupTreeRules（itemIdOf）・GroupSelectionRules（resolveSelectedUnitIds）・ItemPlaceRules（PLACE_KIND・findItemLocation）のみ | 消す:ソース | `js/core/InsertTargetRules.js` 先頭の責務定義・import の並び（コード） |  |  |
| 54-019 | 9「**知らないこと**」 | DOM・VectorModel・図形・操作モード・履歴を知らず、状態を持たず、保存しない | 消す:ソース | `js/core/InsertTargetRules.js` 先頭の責務定義・import の並び（コード） |  |  |
| 54-020 | 10「**使う側**」 | 使う側は core/VectorModel（#applyState が resolveNextInsertTarget、setInsertTarget が resolveRowInsertTarget・isSameInsertTarget）、wiring/ItemListWiring（sync が resolveInsertMark）、edit/ClipboardController（resolvePastePlace・resolveDuplicatePlace） | 消す:ソース | `js/core/VectorModel.js`・`js/wiring/ItemListWiring.js`・`js/edit/ClipboardController.js` の import・呼び出し（コード） | 03_VectorModel.md:14・53_ItemListWiring.md:12 |  |
| 54-021 | 11「描き込む先の決まり方の唯一の定義箇所」 | 描き込む先の決まり方の唯一の定義箇所にするため状態を持たない関数として置いた（VectorModel は規則を知らず持ち主であるだけ） | 残す:2章 | `js/core/InsertTargetRules.js` `resolveNextInsertTarget`（描き込む先の決まり方の持ち主。ほかで書かない） | 03_VectorModel.md:14・54_InsertTargetRules.md:5 |  |
| 54-022 | 11「`node --test`で確かめるため」 | node --test で確かめるため、状態を持たない関数として core/ に置いた | 消す:ソース | `js/core/InsertTargetRules.js` 先頭の責務定義（状態を持たず、DOMにも触れない） |  |  |
| 54-023 | 11「貼り付け・複製の入る場所も、」 | 貼り付け・複製の入る場所も、描き込む先の言葉（場所）で決まるためこのファイルに置いた | 移す:先頭 | `js/core/InsertTargetRules.js` |  |  |
| 54-024 | 12「（46件。」 | テストの件数の記録（46件） | 消す:経緯 |  |  |  |
| 54-025 | 12「**テスト**」 | test/core/InsertTargetRules.test.js が確かめている内容（resolveInsertMark・resolveNextInsertTarget の選択・そのまま・まとまり・inside と bottom・元の場所・resolveRowInsertTarget・isSameInsertTarget・resolvePastePlace・resolveDuplicatePlace） | 消す:ソース | `test/core/InsertTargetRules.test.js` の describe・it の名前 | 16_test.md:259・295・297 |  |
