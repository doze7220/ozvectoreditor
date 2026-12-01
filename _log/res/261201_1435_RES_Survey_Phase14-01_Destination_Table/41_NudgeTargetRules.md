# 表: 41_NudgeTargetRules.md

* 元の資料: `./_doc/arch/41_NudgeTargetRules.md`
* 表が覆う行: 1〜9行（全行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 41-001 | 1「**NudgeTargetRules.js**」 | 矢印キーの微調整で動かす対象（図形の組／頂点の組）の決定と、続けた微調整を取り消し1件にまとめるための鍵の組み立てを、状態を持たない関数として提供する。 | 消す:ソース | `js/core/NudgeTargetRules.js`（先頭の責務定義） |  |  |
| 41-002 | 1「（Phase 08-03で新設。」 | 新設したPhaseの記録。 | 消す:経緯 |  |  |  |
| 41-003 | 2「**公開**：`resolveNudgeTarget」 | 公開はresolveNudgeTarget(mode, selectedIds, selectedVertices)・buildNudgeGroupKey(target)・typedef NudgeTarget（shapesまたはvertices）。 | 消す:ソース | `js/core/NudgeTargetRules.js` `resolveNudgeTarget`・`buildNudgeGroupKey`・`NudgeTarget`（JSDoc・コード） |  |  |
| 41-004 | 3「**`resolveNudgeTarget`**：」 | SELECTで図形の選択が1つ以上ならshapes、VERTEXで頂点の選択が1つ以上ならvertices、それ以外はnull。モードに対応しない側の選択は見ない。並びは与えられた順のまま。引数を書き換えず毎回新しい配列・オブジェクトを返す。 | 消す:ソース | `js/core/NudgeTargetRules.js` `resolveNudgeTarget`（JSDoc・コード） | 14_edit.md:11 |  |
| 41-005 | 4「**`buildNudgeGroupKey`**：」 | 対象がnullならnull、そうでなければJSON.stringify。同じ対象を続けて動かしたときだけ同じ鍵になる。区切り文字を自前で決めないのは、idやハンドル名の文字の衝突を避けるため。 | 消す:ソース | `js/core/NudgeTargetRules.js` `buildNudgeGroupKey`（JSDoc） |  |  |
| 41-006 | 4「鍵の約束（畳む条件・往復で消える・鍵を忘れる契機）」 | 鍵の約束（畳む条件・鍵を忘れる契機）はHistoryManager側が持つ。 | 消す:ソース | `js/core/HistoryManager.js`（クラスJSDoc・まとめの鍵の記述） |  |  |
| 41-007 | 5「**読むもの**：渡された配列と」 | 読むのは渡された配列とOperationModeだけで、importはInputModesのみ。頂点の位置・頂点インデックスは求めない（図形を知らないため）。ハンドル名は文字列として運ぶだけ。 | 消す:ソース | `js/core/NudgeTargetRules.js` 先頭の責務定義・`NudgeTarget`（JSDoc・コード：import文） |  |  |
| 41-008 | 5「（図形を知らないため。`edit/NudgeEditor`が求める）」 | 頂点の位置・頂点インデックスはedit/NudgeEditorが求める。 | 消す:ソース | `js/edit/NudgeEditor.js`（先頭の責務定義・クラスJSDoc） |  |  |
| 41-009 | 6「**知らないこと**：DOM・`VectorModel`」 | DOM・VectorModel・図形クラス・図形種別・図形固有のプロパティ名・履歴・表示倍率・スナップの設定・移動量を知らない。 | 消す:ソース | `js/core/NudgeTargetRules.js` 先頭の責務定義（コード：import文） |  |  |
| 41-010 | 7「**使う側**：`edit/NudgeEditor`」 | 使うのはedit/NudgeEditor・edit/PositionInputEditor・edit/TransformInputEditor（resolveNudgeTargetだけ）・core/VertexTargetRules（resolveNudgeTargetだけ。'vertices'のときだけ使う）。PathCornerEditor・PathVertexEditor・PathSplitEditorはVertexTargetRulesを通して間接に使い、NudgeTargetRulesを直接importしない。main.js・KeyboardShortcutsは使わない。VertexTargetRules → NudgeTargetRulesの一方向。 | 消す:ソース | `js/edit/NudgeEditor.js`・`js/edit/PositionInputEditor.js`・`js/edit/TransformInputEditor.js`（コード：import文）、`js/core/VertexTargetRules.js` `collectVertexTargets`（JSDoc） | 14_edit.md:11・27・40 |  |
| 41-011 | 7「Phase 08-04」 | PositionInputEditorが使い始めたPhaseの記録。 | 消す:経緯 |  |  |  |
| 41-012 | 7「Phase 10-03。3章27.」 | TransformInputEditorが使い始めたPhaseの記録。 | 消す:経緯 |  |  |  |
| 41-013 | 7「Phase 12-02。`edit/PathCornerEditor」 | VertexTargetRulesが使い始めたPhaseの記録。 | 消す:経緯 |  |  |  |
| 41-014 | 7「は、Phase 09-02a・09-02b・12-01の時点では」 | PathCornerEditor・PathVertexEditorがPhase 12-02まで直接使っていた記録。 | 消す:経緯 |  |  |  |
| 41-015 | 8「**置き場所の理由**：対象の決定は」 | 対象の決定は操作モードの知識を要し、edit/は操作モードを知らない約束のためedit/には置けない。main.jsは判定を持たず、InputTrackerは矢印キーの経路に関わらない。そこで状態を持たない規則としてcore/に置いた（edit/NudgeEditorはgetModeの戻り値を解釈せずこの規則へ渡すだけ）。 | 移す:先頭 | `js/core/NudgeTargetRules.js` |  |  |
| 41-016 | 8「`edit/`から`core/`をimportする最初の例だが」 | edit/からcore/をimportする最初の例という記録。 | 消す:経緯 |  |  |  |
| 41-017 | 8「`main.js → edit → io → core → shapes`の下向きに沿い」 | main.js → edit → io → core → shapesの下向きに沿い、循環しない。 | 残す:1章 | ¦ PROJECT_ARCHITECTURE.md:385 |  |  |
| 41-018 | 9「`test/core/NudgeTargetRules.test.js`」 | 微調整の対象の規則のテストが`test/core/NudgeTargetRules.test.js`にある。 | 消す:ソース | `test/core/NudgeTargetRules.test.js` 先頭の責務定義 |  |  |
| 41-019 | 9「（16件。」 | テストの件数と内訳の記録。 | 消す:経緯 |  |  |  |
