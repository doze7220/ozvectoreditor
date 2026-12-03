# 67_VertexTargetRules.md の行き先の表

* 元の資料: `./_doc/arch/67_VertexTargetRules.md`
* 表が覆う行の範囲: 1〜8行（全8行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 67-001 | 1「頂点の選択から、点を対象にする編集操作へ渡す図形と頂点の番号の組」 | VertexTargetRulesの責務：頂点の選択から、点を対象にする編集操作へ渡す図形と頂点の番号の組（{ shape, vertexIndex }）を集める手順を、状態を持たない関数として提供する。 | 消す:ソース | `js/core/VertexTargetRules.js` 先頭の責務定義 |  |  |
| 67-002 | 1「（Phase 12-02で新設。」 | Phase 12-02で新設という記録。 | 消す:経緯 |  |  |  |
| 67-003 | 2「**公開**：`collectVertexTargets(mode, selectedIds」 | 公開はcollectVertexTargets(mode, selectedIds, selectedVertices, shapes)→Array<{ shape, vertexIndex }>とtypedef VertexTargetPair（PathVertexRules.VertexTarget・PathCornerRules.CornerTarget・PathSegmentKindRules.SegmentSwitchTarget・PathSplitRules.SplitTargetと同じ形）。 | 消す:ソース | `js/core/VertexTargetRules.js` `collectVertexTargets`（export（コード））・`js/core/VertexTargetRules.js` `VertexTargetPair`（typedef） |  |  |
| 67-004 | 3「**`collectVertexTargets`**：`resolveNudgeTarget(mode」 | collectVertexTargetsは、resolveNudgeTargetがverticesのときだけ、頂点の選択の順にshapesからidで図形を探してgetVertexIndexForHandle(handle)で番号を得る。図形が無い組・番号がnullの組は飛ばし、重複はそのまま並べる。それ以外は空配列。引数を書き換えず、毎回新しい配列を返す。 | 消す:ソース | `js/core/VertexTargetRules.js` `collectVertexTargets`（JSDoc） |  |  |
| 67-005 | 4「**読むもの**：渡された引数と`core/NudgeTargetRules`の」 | 読むのは渡された引数とcore/NudgeTargetRulesのresolveNudgeTargetの結果だけ。図形は共通プロパティidと共通メソッドgetVertexIndexForHandleだけを使う。importはcore/NudgeTargetRulesのみ。 | 消す:ソース | `js/core/VertexTargetRules.js` 先頭の責務定義（importは`NudgeTargetRules`のみ）・`js/core/VertexTargetRules.js` `collectVertexTargets`（JSDoc） |  |  |
| 67-006 | 5「**知らないこと**：DOM・`VectorModel`・履歴・図形種別」 | DOM・VectorModel・履歴・図形種別・ハンドル名の形式・図形固有のプロパティ名・操作モードの意味（modeはresolveNudgeTargetへ渡すだけ）を知らない。状態を持たない。 | 消す:ソース | `js/core/VertexTargetRules.js` 先頭の責務定義・`js/core/VertexTargetRules.js` `collectVertexTargets`（JSDocのparams.mode・「共通プロパティidと共通メソッドだけ」） |  |  |
| 67-007 | 6「**使う側**：`edit/PathCornerEditor`（角の切り替え・区間の切り替え）」 | 使う側はedit/PathCornerEditor（角の切り替え・区間の切り替え）・PathVertexEditor（点の削除）・PathSplitEditor（分割・区間の削除・押せるかの照会）の非公開#collectTargets()が呼ぶだけ。 | 消す:ソース | `js/edit/PathCornerEditor.js` `#collectTargets`・`js/edit/PathVertexEditor.js` `#collectTargets`・`js/edit/PathSplitEditor.js`（コード。import・呼び出し） |  |  |
| 67-008 | 6「以前は`PathCornerEditor`・`PathVertexEditor`が同じ手順を別々に持っていた」 | 以前はPathCornerEditor・PathVertexEditorが同じ手順を別々に持っていた（写し）。Phase 12-02で1か所に括ったという記録。 | 消す:経緯 |  |  |  |
| 67-009 | 6「3つ目の写しを作らない」 | 3つの編集操作に共通の手順を1か所に括ったので、3つ目の写しを作らない。 | 移す:JSDoc | `js/core/VertexTargetRules.js` `collectVertexTargets`（JSDocに写しを作らない決まりが無い） |  |  |
| 67-010 | 7「**置き場所の理由**：「頂点の選択から対象の組を集める」は」 | 「頂点の選択から対象の組を集める」は操作モードの知識（resolveNudgeTarget）を要し、edit/は操作モードを知らない約束のため、3つの編集操作に共通の手順をedit/に置けない。状態を持たない規則としてcore/に置いた（NudgeTargetRules・VertexEditRulesと同じ形）。 | 移す:先頭 | `js/core/VertexTargetRules.js` |  |  |
| 67-011 | 7「循環は無い（`NudgeTargetRules` ← `VertexTargetRules` ← `edit/`）」 | 循環は無い（NudgeTargetRules←VertexTargetRules←edit/）。 | 消す:ソース | `js/core/VertexTargetRules.js` 先頭の責務定義（importは`NudgeTargetRules`のみ） |  |  |
| 67-012 | 8「**テスト**：`test/core/VertexTargetRules.test.js`」 | VertexTargetRulesのテストの観点（順序・非VERTEXモードで空・選択空・飛ばす組・重複・引数を書き換えない）。 | 消す:ソース | `test/core/VertexTargetRules.test.js`（先頭の責務定義・コード） |  |  |
| 67-013 | 8「（6件。」 | テスト件数6件の記録。 | 消す:経緯 |  |  |  |
