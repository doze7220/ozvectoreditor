# 行き先の表：`58_GroupSelectionRules.md`
* 元の資料：`./_doc/arch/58_GroupSelectionRules.md`
* 表が覆う行の範囲：1〜12行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`58-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 58-001 | 1「GroupSelectionRules.js」 | GroupSelectionRules.js は、フォルダを選んでいる状態の規則（候補・不変条件・選んでいるまとまり・自動で開く図形）を、状態を持たない関数として提供する | 消す:ソース | `js/core/GroupSelectionRules.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:75 |  |
| 58-002 | 1「Phase 11-04aで新設」 | GroupSelectionRules.js を新設したPhase番号 | 消す:経緯 |  |  |  |
| 58-003 | 1「持ち主は`VectorModel`の`#selectedGroupIds`」 | 選んでいるフォルダの状態の持ち主は VectorModel の #selectedGroupIds | 消す:ソース | `js/core/VectorModel.js` `#selectedGroupIds` のJSDoc・クラスのJSDoc | 03_VectorModel.md:16 |  |
| 58-004 | 2「**公開**」 | 公開は resolveGroupCandidates・resolveSelectedGroupIds・resolveSelectedUnitIds・resolveRevealIds（引数の並び付き） | 消す:ソース | `js/core/GroupSelectionRules.js` export の並び・引数の並び（コード） |  |  |
| 58-005 | 3「選び直したか、足しただけかの区別。」 | 選び直したか、足しただけかの区別（VectorModel の setSelection・setSelectionByUser）は resolveGroupCandidates が唯一の定義箇所 | 残す:2章 | `js/core/GroupSelectionRules.js` `resolveGroupCandidates`（選んでいるフォルダの候補を決める規則の持ち主。ほかで書かない） | 03_VectorModel.md:17 |  |
| 58-006 | 3「**`resolveGroupCandidates`**」 | requestedIds が渡されていればそれ（空の配列も指定）、無ければ additive が真なら今の値（currentIds）、偽なら空（選び直し）。新しい Set を返す | 消す:ソース | `js/core/GroupSelectionRules.js` `resolveGroupCandidates` のJSDoc | 03_VectorModel.md:17 |  |
| 58-007 | 3「集合の差では」 | 集合の差では「中に図形が1つだけのフォルダを選んでいて、その図形をふつうにクリックした」を見分けられないため、呼び出し側の Ctrl（additive）を受ける | 移す:JSDoc | `js/core/GroupSelectionRules.js` `resolveGroupCandidates` |  |  |
| 58-008 | 4「不変条件の唯一の定義箇所。」 | 選んでいるフォルダの不変条件は resolveSelectedGroupIds が唯一の定義箇所で、VectorModel.#applyState が毎回通す | 残す:2章 | `js/core/GroupSelectionRules.js` `resolveSelectedGroupIds`（選んでいるフォルダの不変条件の持ち主。ほかで書かない） | 03_VectorModel.md:16 |  |
| 58-009 | 4「**`resolveSelectedGroupIds`**」 | 候補のうち、(1)items に今あるフォルダで、(2)items での中の図形（入れ子の中も）がすべて selectedIds にあり、(3)previousItems でそのフォルダの中にあった図形もすべて selectedIds にある、ものだけを残す。中が空のフォルダは(2)(3)を満たす。候補が空なら入れ子を見ずにすぐ空を返す | 消す:ソース | `js/core/GroupSelectionRules.js` `resolveSelectedGroupIds` のJSDoc |  |  |
| 58-010 | 4「(3)により、中の図形が削除・結合で消えたとき」 | (3)により、中の図形が削除・結合で消えたときも外れる（条件(3)を置く理由） | 移す:JSDoc | `js/core/GroupSelectionRules.js` `resolveSelectedGroupIds` |  |  |
| 58-011 | 4「中の図形が増えただけでも」 | 中の図形が増えただけでも、増えた図形が選ばれていなければ(2)で落ちる | 消す:ソース | `js/core/GroupSelectionRules.js` `resolveSelectedGroupIds`（(2)の判定）（コード） |  |  |
| 58-012 | 5「**`resolveSelectedUnitIds`**」 | 選んでいるまとまり（選んでいるフォルダと、選んでいるフォルダの中に無い選ばれている図形）のidを前順で返す。選んでいるフォルダに当たったら中へは進まない | 消す:ソース | `js/core/GroupSelectionRules.js` `resolveSelectedUnitIds` のJSDoc |  |  |
| 58-013 | 5「互いに含み合わないため、前順で最後のものが」 | まとまりは互いに含み合わないため、前順で最後のものが一覧で一番上の行になる | 移す:JSDoc | `js/core/GroupSelectionRules.js` `resolveSelectedUnitIds` |  |  |
| 58-014 | 5「`GroupEditor`（まとめる・解除・削除。」 | resolveSelectedUnitIds を使うのは GroupEditor（まとめる・解除・削除。削除はまとまりを RemovalRules.resolveRemoval へ通す）・ShapeOrderEditor.apply（キー）・InsertTargetRules.resolveNextInsertTarget（一番上のまとまり）・ClipboardController（コピー・切り取り・複製の写すまとまり。切り取り・Alt+ドラッグの複製は RemovalRules.resolveRemoval を通した結果）・ItemListWiring の #resolveUnitIds（行のドラッグの動かすまとまり） | 消す:ソース | `js/edit/GroupEditor.js`・`js/edit/ShapeOrderEditor.js`・`js/core/InsertTargetRules.js`・`js/edit/ClipboardController.js`・`js/wiring/ItemListWiring.js` `#resolveUnitIds` の import・呼び出し（コード） | 54_InsertTargetRules.md:4 |  |
| 58-015 | 5「へ通す＝Phase 11-05」 | 削除がまとまりを RemovalRules.resolveRemoval へ通すようになったPhase番号 | 消す:経緯 |  |  |  |
| 58-016 | 5「Phase 11-04bから、」 | 描き込む先の規則1・コピー・切り取り・複製・行のドラッグでも resolveSelectedUnitIds を使うようになったPhase番号 | 消す:経緯 |  |  |  |
| 58-017 | 5「を通した結果＝Phase 11-05」 | 切り取り・Alt+ドラッグの複製が RemovalRules.resolveRemoval を通した結果になったPhase番号 | 消す:経緯 |  |  |  |
| 58-018 | 6「**`resolveRevealIds`**」 | 折りたたんだフォルダを自動で開くために見る図形のid。additive が真なら新しく選ばれた図形だけ（前の選択に無いもの。フォルダの選択の変化は見ない）。偽なら、図形の選択かフォルダの選択が集合として変わったときだけ次の選択の全部、変わらなければ空 | 消す:ソース | `js/core/GroupSelectionRules.js` `resolveRevealIds` のJSDoc |  |  |
| 58-019 | 6「呼び出し元は`VectorModel.#resolveReveal」 | 呼び出し元は VectorModel.#resolveReveal（前後のフォルダの選択は不変条件を通した値で比べる）。開く計算は GroupCollapseRules.expandGroupsContaining | 消す:ソース | `js/core/VectorModel.js` `#resolveReveal` のJSDoc・`#applyState`（`expandGroupsContaining` の呼び出し＝コード） | 59_GroupCollapseRules.md:5 |  |
| 58-020 | 7「**契約**」 | 引数を書き換えず、新しい Set・配列を返す。Iterable を受ける引数は Set・配列のどちらでもよい | 消す:ソース | `js/core/GroupSelectionRules.js` 各関数のJSDoc（引数は書き換えない・`Iterable` の型） |  |  |
| 58-021 | 8「**読むもの**」 | 読むものは渡された入れ子の kind・フォルダの id・children・図形の shape.id と、渡された値だけ | 消す:ソース | `js/core/GroupSelectionRules.js` 先頭の責務定義・import の並び（コード） |  |  |
| 58-022 | 9「**知らないこと**」 | DOM・VectorModel・図形クラス・図形種別・操作モード・折りたたみの値・名前を知らず、状態を持たない。import は core/ItemTreeRules（ITEM_KIND）・core/GroupTreeRules（itemIdOf）のみ | 消す:ソース | `js/core/GroupSelectionRules.js` 先頭の責務定義・import の並び（コード） |  |  |
| 58-023 | 10「**使う側**」 | 使う側は core/VectorModel（resolveGroupCandidates・resolveSelectedGroupIds・resolveRevealIds と、hasRemovableSelection の選んでいるまとまり）・core/InsertTargetRules・edit/GroupEditor・edit/ShapeOrderEditor・edit/ClipboardController・wiring/ItemListWiring（いずれも resolveSelectedUnitIds） | 消す:ソース | `js/core/VectorModel.js`・`js/core/InsertTargetRules.js`・`js/edit/GroupEditor.js`・`js/edit/ShapeOrderEditor.js`・`js/edit/ClipboardController.js`・`js/wiring/ItemListWiring.js` の import・呼び出し（コード） | 03_VectorModel.md:16・17・18 |  |
| 58-024 | 10「。Phase 11-05）」 | hasRemovableSelection が resolveSelectedUnitIds を使うようになったPhase番号 | 消す:経緯 |  |  |  |
| 58-025 | 10「。Phase 11-04b）」 | InsertTargetRules・ClipboardController・ItemListWiring が resolveSelectedUnitIds を使うようになったPhase番号 | 消す:経緯 |  |  |  |
| 58-026 | 10「`resolveSelectedGroupIds`の不変条件は、`VectorModel.#applyState`が」 | resolveSelectedGroupIds の不変条件は、VectorModel.#applyState が描き込む先を決める前に通す（先に通した選んでいるフォルダを resolveNextInsertTarget へ渡す） | 消す:ソース | `js/core/VectorModel.js` `#applyState` のJSDoc（選んでいるフォルダを先に求めてから resolveNextInsertTarget で決める） | 54_InsertTargetRules.md:10 |  |
| 58-027 | 11「**表示・ロックとの関係（Phase 11-05）**」 | 表示・ロックとの関係の見出しに付いたPhase番号 | 消す:経緯 |  |  |  |
| 58-028 | 11「この規則は変えていない」 | 表示・ロックとの関係でこの規則は変えていないという過去との比較 | 消す:経緯 |  |  |  |
| 58-029 | 11「選んでいるまとまり・選んでいるフォルダ・不変条件は」 | 選んでいるまとまり・選んでいるフォルダ・不変条件は、隠れている・ロックされているものも含めた選択（isSelected・getSelectedGroupIds()＝全部）から求める（変えられないものも一覧からは選べるため） | 移す:JSDoc | `js/core/GroupSelectionRules.js` `resolveSelectedUnitIds` |  |  |
| 58-030 | 11「変えられるものだけに絞るのは、使う側」 | 変えられるものだけに絞るのは使う側（RemovalRules・VectorModel の getEditable… 照会） | 消す:ソース | `js/core/RemovalRules.js` 先頭の責務定義・import の並び（コード）・`js/core/VectorModel.js` `getEditableShapes`・`getEditableSelectedIds` のJSDoc |  |  |
| 58-031 | 12「（26件。」 | テストの件数の記録（26件） | 消す:経緯 |  |  |  |
| 58-032 | 12「**テスト**」 | test/core/GroupSelectionRules.test.js が確かめている内容（resolveGroupCandidates・resolveSelectedGroupIds・resolveSelectedUnitIds・resolveRevealIds） | 消す:ソース | `test/core/GroupSelectionRules.test.js` の describe・it の名前 | 16_test.md:271 |  |
