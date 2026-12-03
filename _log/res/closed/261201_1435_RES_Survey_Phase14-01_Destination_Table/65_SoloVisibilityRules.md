# 65_SoloVisibilityRules.md の行き先の表

* 元の資料: `./_doc/arch/65_SoloVisibilityRules.md`
* 表が覆う行の範囲: 1〜17行（全17行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 65-001 | 1「その行だけの表示（目の`Alt`＋クリック）の見分け・次の表示の値・覚える内容」 | SoloVisibilityRulesの責務：その行だけの表示（目のAlt＋クリック）の見分け・次の表示の値・覚える内容を求める規則resolveSoloToggleを、状態を持たない関数として提供する。 | 消す:ソース | `js/core/SoloVisibilityRules.js` 先頭の責務定義 |  |  |
| 65-002 | 1「記憶の持ち主は`edit/ItemStateEditor`」 | 記憶の持ち主はedit/ItemStateEditor。 | 消す:ソース | `js/edit/ItemStateEditor.js` `ItemStateEditor`（クラスのJSDoc） |  |  |
| 65-003 | 1「（Phase 11-05で新設。」 | Phase 11-05で新設という記録。 | 消す:経緯 |  |  |  |
| 65-004 | 2「**公開**：`resolveSoloToggle({ items, id, memory = null })`」 | 公開はresolveSoloToggleとtypedef SoloDisplay・SoloMemory。 | 消す:ソース | `js/core/SoloVisibilityRules.js` `resolveSoloToggle`（export・typedef（コード）） |  |  |
| 65-005 | 3「**typedef**：`SoloDisplay`＝」 | SoloDisplay＝{ visibleById, knownIds }（1回のその行だけにした直後の控え）、SoloMemory＝{ visibleById, displays }（はじめの前の値と、はじめから今までの控え）。 | 消す:ソース | `js/core/SoloVisibilityRules.js` `SoloDisplay`（typedef）・`js/core/SoloVisibilityRules.js` `SoloMemory`（typedef） |  |  |
| 65-006 | 4「**行ごとの目標の値**（非公開`buildTargets`）」 | 行ごとの目標の値：その行と上のフォルダはtrue、その行と上のフォルダそれぞれの兄弟はfalse。行の中・兄弟の中・非表示にしたフォルダの中は入らない（値を変えない）。行が無ければnull。 | 消す:ソース | `js/core/SoloVisibilityRules.js` `buildTargets`（JSDoc・コード） |  |  |
| 65-007 | 5「**今の表示に当たる控え**（非公開`findMatchingDisplay`）」 | 今の表示に当たる控え：displaysのうち、memory.visibleByIdにある今ある行のすべてで今の値が控えの値（控えに無い行はmemoryの値）と同じもの。複数あれば最後。覚えている行が今無い・当たるものが無い・memoryが無いならnull。 | 消す:ソース | `js/core/SoloVisibilityRules.js` `findMatchingDisplay`（JSDoc・コード） |  |  |
| 65-008 | 6「**その行だけの表示か**（非公開`isSoloDisplay`）」 | その行だけの表示か：目標の値が今の値とすべて同じ。当たる控えがあるときは、目標がfalseの行のうち控えのknownIdsに無いもの（増えた行）を見ない。 | 消す:ソース | `js/core/SoloVisibilityRules.js` `isSoloDisplay`（JSDoc） |  |  |
| 65-009 | 7「**`resolveSoloToggle({ items, id, memory })`** → `{ changes」 | resolveSoloToggleは{ changes, memory }を返す。changesは今の値と違うものだけ（ItemStateEditorがsetItemStatesへ渡す）。 | 消す:ソース | `js/core/SoloVisibilityRules.js` `resolveSoloToggle`（JSDoc） |  |  |
| 65-010 | 8「行が無ければ`{ changes: [], memory }`」 | 行が無ければ{ changes: [], memory }。 | 消す:ソース | `js/core/SoloVisibilityRules.js` `resolveSoloToggle`（コード） |  |  |
| 65-011 | 9「`id`が「その行だけの表示」のとき」 | idがその行だけの表示のとき（memoryはそのまま返す）：覚えている表示が使えるならmemory.visibleByIdの今ある行を元の値へ戻し、戻すものが無ければchangesは空（何も起きず履歴にも入らない）。使えなければ全部の行を表示にする。 | 消す:ソース | `js/core/SoloVisibilityRules.js` `resolveSoloToggle`（コード）・`js/edit/ItemStateEditor.js` `toggleSolo`（JSDoc「変えるものが無いときは何もせず」） |  |  |
| 65-012 | 10「それ以外：`id`の目標の値にする。」 | それ以外はidの目標の値にする。当たる控えがあれば記憶を保って継ぎ足し、無ければ新しく始める。新しいmemory＝{ visibleById, displays }の作り方。 | 消す:ソース | `js/core/SoloVisibilityRules.js` `resolveSoloToggle`（コード） |  |  |
| 65-013 | 11「**契約**：引数（`memory`を含む）は書き換えない。」 | 引数（memoryを含む）は書き換えない。戻す・変えるのは自分の表示visibleだけで、ロックには触れない。 | 消す:ソース | `js/core/SoloVisibilityRules.js` `resolveSoloToggle`（JSDoc・コード） |  |  |
| 65-014 | 12「**読むもの**：渡された入れ子の`kind`・フォルダの`id`」 | 読むのは入れ子のkind・フォルダのid・children・itemIdOfの結果・ItemStateRules.listItemStatesの自分の表示だけ。図形のほかのプロパティを読まない。 | 消す:ソース | `js/core/SoloVisibilityRules.js` 先頭の責務定義（図形は id だけを読む） |  |  |
| 65-015 | 13「importは`core/GroupTreeRules`（`itemIdOf`）・`core/ItemPlaceRules`」 | importはcore/GroupTreeRules・core/ItemPlaceRules・core/ItemStateRulesのみ。 | 消す:ソース | `js/core/SoloVisibilityRules.js` 先頭の責務定義（importの列） |  |  |
| 65-016 | 13「**知らないこと**：DOM・`VectorModel`・図形クラス」 | DOM・VectorModel・図形クラス・図形種別・選択・折りたたみ・描き込む先・操作モード・履歴を知らない。状態を持たない（記憶の持ち主はedit/ItemStateEditor）。 | 移す:先頭 | `js/core/SoloVisibilityRules.js` |  |  |
| 65-017 | 14「**使う側**：`edit/ItemStateEditor.toggleSolo`だけ」 | 使う側はedit/ItemStateEditor.toggleSoloだけ。結果のchangesが空なら何もせず記憶も変えない。空でなければ記憶を置き換えてから1件の編集としてsetItemStatesする。 | 消す:ソース | `js/edit/ItemStateEditor.js` `toggleSolo`（JSDoc・コード） |  |  |
| 65-018 | 14「記憶は保存しない・履歴の対象にしない・取り消し／やり直しで変わらない」 | 記憶は保存しない・履歴の対象にしない・取り消し／やり直しで変わらない（次のAlt＋クリックで今の表示に当たる控えを値から探す）。忘れるのはキャンバスの切り替え（forgetSolo）だけ。 | 消す:ソース | `js/edit/ItemStateEditor.js` `ItemStateEditor`（クラスのJSDoc）・`forgetSolo`（JSDoc） |  |  |
| 65-019 | 15「**置き場所の理由**：「その行だけの表示」の見分けと戻し方は」 | 見分けと戻し方は、行・兄弟・上のフォルダの関係と覚えている値から決まる複雑な規則で、手順（ItemStateEditor）・配線（ItemListWiring）に置けず、node --testで確かめるため、状態を持たない関数としてcore/に置いた。 | 移す:先頭 | `js/core/SoloVisibilityRules.js` |  |  |
| 65-020 | 15「循環は無い（`GroupTreeRules`・`ItemPlaceRules`・`ItemStateRules`」 | 循環は無い（GroupTreeRules・ItemPlaceRules・ItemStateRules←SoloVisibilityRules）。 | 消す:ソース | `js/core/SoloVisibilityRules.js` 先頭の責務定義（importの列） |  |  |
| 65-021 | 16「**注意**：もう一度押しても何も変わらない」 | もう一度押しても何も変わらない（changesが空で履歴にも入らない）のは、その行がその行だけの表示で、覚えている表示が使え、かつはじめの前の表示が今の表示と同じときだけ。外側の行Aと別の外側の行B、フォルダGの中のXとその兄弟Yを押す例（外側の行を挟んだ場合と、フォルダの中の行を挟んだ場合の違い）。 | 移す:JSDoc | `js/core/SoloVisibilityRules.js` `resolveSoloToggle`（JSDocに「何も変わらない」条件と例が無い） |  |  |
| 65-022 | 16「覚えている表示が無いときは、この押し直しで」 | 覚えている表示が無いときは押し直しで全部の行が表示になる。上のフォルダを押したときもはじめの前の表示へ戻る。その行だけにした後に描いた図形は、兄弟でも「間に表示が変わった」とみなさない。手で目を切り替えて控えと同じ表示に戻したときは控えに当たるとみなす。 | 消す:ソース | `js/core/SoloVisibilityRules.js` `resolveSoloToggle`（コード）・`js/core/SoloVisibilityRules.js` `isSoloDisplay`（JSDoc「その後に増えた行を見ない」）・`js/core/SoloVisibilityRules.js` `findMatchingDisplay`（JSDoc） |  |  |
| 65-023 | 16「（`test/edit/VisibilityAndLock.flow.test.js`の確認項目10の2件）」 | VisibilityAndLock.flow.test.jsの確認項目10の2件という確認の記録。 | 消す:経緯 |  |  |  |
| 65-024 | 17「**テスト**：`test/core/SoloVisibilityRules.test.js`」 | SoloVisibilityRulesのテストの観点（その行だけにする・もう一度で戻る・記憶が使えないとき・変えないとき・引数不変）。 | 消す:ソース | `test/core/SoloVisibilityRules.test.js`（先頭の責務定義・コード） |  |  |
| 65-025 | 17「（29件。」 | テスト件数29件の記録。 | 消す:経緯 |  |  |  |
| 65-026 | 16「兄弟の無い行をはじめからその行だけの表示」 | 兄弟の無い行を、はじめからその行だけの表示のまま・覚えている表示無しで押すと全部の行が表示になる（取り消し1回で戻る）。 | 移す:JSDoc | `js/core/SoloVisibilityRules.js` `resolveSoloToggle`（JSDocに取り消し1回で戻ることが無い。65-021と同じ移し先） | 65_SoloVisibilityRules.md:16「覚えている表示が無いときは、この押し直しで」 |  |
