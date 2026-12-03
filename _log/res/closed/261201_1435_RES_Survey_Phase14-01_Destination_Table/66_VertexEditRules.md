# 66_VertexEditRules.md の行き先の表

* 元の資料: `./_doc/arch/66_VertexEditRules.md`
* 表が覆う行の範囲: 1〜10行（全10行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 66-001 | 1「頂点の選択（`A`）のダブルクリックで点を足す図形の決定と」 | VertexEditRulesの責務：頂点の選択のダブルクリックで点を足す図形の決定と、削除の入口を点の削除と図形・アイテムの削除のどちらへ振り分けるかの決定を、状態を持たない関数と値として提供する。 | 消す:ソース | `js/core/VertexEditRules.js` 先頭の責務定義 |  |  |
| 66-002 | 1「（Phase 12-01で新設。」 | Phase 12-01で新設という記録。 | 消す:経緯 |  |  |  |
| 66-003 | 2「**公開**：`DELETE_ROUTE`（`Object.freeze`した値。」 | 公開はDELETE_ROUTE（凍結した値。ITEMS＝items・VERTICES＝vertices）・resolveDeleteRoute・resolveDoubleClickInsertTarget。 | 消す:ソース | `js/core/VertexEditRules.js` `DELETE_ROUTE`（export・値（コード）） |  |  |
| 66-004 | 3「**`resolveDeleteRoute(mode)`**：`mode`が`OperationMode.VERTEX`なら」 | resolveDeleteRouteはmodeがVERTEXならVERTICES、それ以外（SELECT・CREATE・PAN・未知の値）はITEMS。 | 消す:ソース | `js/core/VertexEditRules.js` `resolveDeleteRoute`（JSDoc） |  |  |
| 66-005 | 4「**`resolveDoubleClickInsertTarget`**：操作モードが`VERTEX`」 | resolveDoubleClickInsertTargetは、モードがVERTEX・入力状態がIDLE・ドラッグ中でない・直前のclickが抑止されていない・当たりが頂点のハンドルでない・本体（bodyId）があるときだけbodyIdを返し、ほかはnull。修飾キーは見ない。hitはhandle・bodyIdだけを読む。 | 消す:ソース | `js/core/VertexEditRules.js` `resolveDoubleClickInsertTarget`（JSDoc） |  |  |
| 66-006 | 5「**読むもの**：渡された引数と`core/InputModes`の」 | 読むのは渡された引数とcore/InputModesのInputState・OperationModeだけ。importはcore/InputModesのみ。引数を書き換えない。 | 消す:ソース | `js/core/VertexEditRules.js` 先頭の責務定義（importは`InputModes`のみ）・`js/core/VertexEditRules.js` `resolveDoubleClickInsertTarget`（JSDoc「引数を書き換えない」） |  |  |
| 66-007 | 6「**知らないこと**：DOM・`VectorModel`・図形クラス・図形種別・履歴」 | DOM・VectorModel・図形・履歴を知らない。状態を持たない。 | 消す:ソース | `js/core/VertexEditRules.js` 先頭の責務定義 |  |  |
| 66-008 | 6「点の足し方・消し方（」 | 点の足し方・消し方（shapes/PathVertexRules・edit/PathVertexEditorが持つ）・表示倍率・許容幅を知らない。 | 移す:先頭 | `js/core/VertexEditRules.js` |  |  |
| 66-009 | 7「**使う側**：`core/InputTracker`だけ（`handleDoubleClick`が」 | 使う側はcore/InputTrackerだけ（handleDoubleClickがresolveDoubleClickInsertTargetを、deleteSelectionOrVertices・canDeleteSelectionOrVerticesがresolveDeleteRoute・DELETE_ROUTEを呼ぶ。結果に従って注入された補助InputAssistのinsertVertexAt・hasRemovableVertices・removeSelectedVerticesを呼ぶだけ）。 | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc）・`deleteSelectionOrVertices`（JSDoc） |  |  |
| 66-010 | 7「`main.js`・`edit/`は使わない」 | main.js・edit/は使わない。main.jsに操作モードの判定を書かないため、削除ボタンの押せる・押せないはInputTracker.canDeleteSelectionOrVertices()の照会を通す。 | 消す:ソース | `js/core/InputTracker.js` `canDeleteSelectionOrVertices`（JSDoc「メニューの「削除」の押せる・押せないの唯一の照会」）・VertexEditRulesのimportはInputTrackerだけ（コード） |  |  |
| 66-011 | 8「**置き場所の理由**：「頂点の選択のときだけ点を足す・点を消す」の判定は」 | 「頂点の選択のときだけ点を足す・点を消す」の判定は操作モードの知識を要し、edit/は操作モードを知らない約束・main.jsは判定を持たない約束のため置けない。InputTrackerに判定を持ち込まず、node --testで確かめるため、状態を持たない規則としてcore/に置いた（NudgeTargetRules・PressActionRulesと同じ形）。 | 移す:先頭 | `js/core/VertexEditRules.js` |  |  |
| 66-012 | 8「循環は無い（`InputModes` ← `VertexEditRules` ← `InputTracker`）」 | 循環は無い（InputModes←VertexEditRules←InputTracker）。 | 消す:ソース | `js/core/VertexEditRules.js` 先頭の責務定義（importは`InputModes`のみ） |  |  |
| 66-013 | 9「は変えておらず、切り取り・選択モードの削除は今までどおり」 | deleteSelection()（InputTracker）は変えておらず、今までどおりという過去との比較の記録。 | 消す:経緯 |  |  |  |
| 66-014 | 9「`ITEMS`の経路（`deleteSelection()`）を通る」 | 切り取り・選択モードの削除はITEMSの経路（deleteSelection()）を通る。 | 消す:ソース | `js/core/InputTracker.js` `deleteSelectionOrVertices`（JSDoc「DELETE_ROUTE.ITEMS…deleteSelection()の結果をそのまま返す」）・`deleteSelection`（JSDoc「共有する唯一の削除経路」） |  |  |
| 66-015 | 9「頂点の選択で`Delete`を押したときに点でなく図形を消す振り分けへ戻す場合は」 | 頂点の選択でDeleteを押したときに点でなく図形を消す振り分けへ戻す場合の将来の手順の案内（resolveDeleteRouteではなくInputTrackerのdeleteSelectionOrVertices()を見る）。 | 消す:経緯 |  |  |  |
| 66-016 | 10「**テスト**：`test/core/VertexEditRules.test.js`」 | VertexEditRulesのテストの観点（resolveDeleteRouteの振り分け・DELETE_ROUTEが凍結・resolveDoubleClickInsertTargetの条件と各否定・引数不変）。 | 消す:ソース | `test/core/VertexEditRules.test.js`（先頭の責務定義・コード） |  |  |
| 66-017 | 10「（11件。」 | テスト件数11件の記録。 | 消す:経緯 |  |  |  |
