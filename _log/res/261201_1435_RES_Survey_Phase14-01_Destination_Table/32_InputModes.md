# 行き先の表：`32_InputModes.md`
* 元の資料：`./_doc/arch/32_InputModes.md`
* 表が覆う行の範囲：1〜8行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`32-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 32-001 | 1「**InputModes.js**」 | InputModes.js は入力の状態（InputState）と操作モード（OperationMode）の値の定義と、Esc で中断できるドラッグの入力状態の一覧 CANCELABLE_DRAG_STATES だけを持ち、判定・状態・関数を持たない | 消す:ソース | `js/core/InputModes.js` 先頭の責務定義・`CANCELABLE_DRAG_STATES` のJSDoc | PROJECT_ARCHITECTURE.md:32 |  |
| 32-002 | 1「から切り出して新設」 | InputModes.js を InputTracker.js から切り出して新設したPhase番号 | 消す:経緯 |  |  |  |
| 32-003 | 2「**公開**」 | InputState は素のオブジェクトで IDLE・DRAWING・DRAGGING_HANDLE・MOVING_SELECTION・MARQUEE_SELECTING・SCALING_SELECTION（外枠のハンドルを引いて選んでいる図形をまとめて拡大縮小している状態）・ROTATING_SELECTION（外枠の角の外側の回転の範囲を引いてまとめて回転している状態。閾値以前を含む）。値は同名の文字列。OperationMode は Object.freeze した値で SELECT＝'select'・CREATE＝'create'・PAN＝'pan'・VERTEX＝'vertex'（頂点の選択モード：選択中の図形の頂点を選んで動かす） | 消す:ソース | `js/core/InputModes.js` `InputState`・`OperationMode` のJSDoc（`Object.freeze`・値の文字列はコード） |  |  |
| 32-004 | 2「Phase 10-01で`SCALING_SELECTION`」 | SCALING_SELECTION と ROTATING_SELECTION を末尾に1エントリずつ足したPhase番号と、既存の値は変えていないという経緯 | 消す:経緯 |  |  |  |
| 32-005 | 2「Phase 08-02aで`VERTEX`を1エントリだけ足した」 | OperationMode に VERTEX を1エントリだけ足したPhase番号と、既存の3つの値・InputState は変えていないという経緯 | 消す:経緯 |  |  |  |
| 32-006 | 2「値・凍結の有無とも移動前と同じ」 | 値・凍結の有無とも移動前と同じという過去の形との比較 | 消す:経緯 |  |  |  |
| 32-007 | 2「**`CANCELABLE_DRAG_STATES`**」 | CANCELABLE_DRAG_STATES は Object.freeze した配列 [SCALING_SELECTION, ROTATING_SELECTION] で、Esc で中断して引き始めの形に戻すドラッグの入力状態の一覧（値の定義だけ）。判定そのもの（今の入力状態が一覧に含まれるか）は InputTracker.isScalingSelection() の1か所（CANCELABLE_DRAG_STATES.includes(this.state)）が行い、main.js が KeyboardShortcuts の isCancelableDrag として注入する | 消す:ソース | `js/core/InputModes.js` `CANCELABLE_DRAG_STATES` のJSDoc・`js/core/InputTracker.js` `InputTracker.isScalingSelection` のJSDoc（判定の唯一の箇所・main.js が注入）・`js/main.js` の `isCancelableDrag`（コード） |  |  |
| 32-008 | 2「（Phase 10-02。`Object.freeze`」 | CANCELABLE_DRAG_STATES を足したPhase番号 | 消す:経緯 |  |  |  |
| 32-009 | 2「一覧を値として`InputModes`に置く理由」 | 一覧を値として InputModes に置く理由は、対象の状態の一覧だけをここに置いてテストで確かめられるようにするため | 移す:JSDoc | `js/core/InputModes.js` `CANCELABLE_DRAG_STATES`（JSDoc に一覧を値として置く理由は無い） |  |  |
| 32-010 | 2「「回転のドラッグも`Esc`で中断できる状態」」 | 「回転のドラッグも Esc で中断できる状態」を、一覧の中身と KeyboardShortcuts.findCancelableDragBinding への受け渡しで確かめる | 消す:ソース | `test/core/InputModes.test.js`（`CANCELABLE_DRAG_STATES` の describe）・`test/core/KeyboardShortcuts.test.js`（回転のドラッグ中の cancel のテスト） |  |  |
| 32-011 | 2「が一覧を使うことそのものは今はテストが無い」 | isScalingSelection() が一覧を使うこと自体は今はテストが無いという確認の状況 | 消す:経緯 |  |  |  |
| 32-012 | 2「中断できるドラッグの状態を足すときは」 | 中断できるドラッグの状態を足すときは CANCELABLE_DRAG_STATES へ1エントリを足す | 移す:JSDoc | `js/core/InputModes.js` `CANCELABLE_DRAG_STATES`（JSDoc に足し方は無い） |  |  |
| 32-013 | 3「**読むもの**」 | 何も import しない。DOM に触れない。core/ の規則のファイルと同じ約束 | 消す:ソース | `js/core/InputModes.js` 先頭の責務定義（import・DOM・判定を持たない） |  |  |
| 32-014 | 4「**使う側（import元）**」 | import 元は core/InputTracker（InputState・OperationMode）・CursorShapeRules（両方）・ToolRules・KeyboardShortcuts・VertexHandleRules・NudgeTargetRules・ScaleHandleRules・GroupCommandRules・ItemListRules（いずれも OperationMode）・VertexEditRules（InputState・OperationMode）・wiring/ToolIconWiring（OperationMode）・main.js（OperationMode） | 消す:ソース | 各ファイルの import（`js/core/InputTracker.js`・`js/core/CursorShapeRules.js`・`js/core/ToolRules.js`・`js/core/KeyboardShortcuts.js`・`js/core/VertexHandleRules.js`・`js/core/NudgeTargetRules.js`・`js/core/ScaleHandleRules.js`・`js/core/GroupCommandRules.js`・`js/core/ItemListRules.js`・`js/core/VertexEditRules.js`・`js/wiring/ToolIconWiring.js`・`js/main.js`。コード） |  |  |
| 32-015 | 4「Phase 08-02a）・`core/NudgeTargetRules」 | 各 import 元が InputModes を使い始めたPhase番号（08-02a・08-03・10-01・11-02・12-01） | 消す:経緯 |  |  |  |
| 32-016 | 4「テストは`test/core/ToolRules.test.js`」 | InputModes の値を使うテストの一覧（test/core/ToolRules.test.js・ItemListRules・CursorShapeRules・NudgeTargetRules・test/edit/NudgeEditor・VertexHandleRules・PositionInputEditor・RotationRules・ScaleHandleRules・PathCornerEditor・PathCornerEditor.segmentSwitch・TransformInputEditor、InputModes.test.js・KeyboardShortcuts.test.js） | 消す:ソース | 各テストの import（`test/core/` と `test/edit/` の `InputModes.js` を import するテスト。コード） | 32_InputModes.md:8 | 相違 |
| 32-017 | 4「`InputState`を`InputTracker.js`」 | InputState を InputTracker.js・CursorShapeRules.js・VertexEditRules.js の外で使うのはテストだけ。CANCELABLE_DRAG_STATES の import 元は InputTracker と test/core/InputModes.test.js・test/core/KeyboardShortcuts.test.js で、KeyboardShortcuts.js 自身は OperationMode だけを import し、一覧は注入された isCancelableDrag の向こうにある | 消す:ソース | `js/core/InputTracker.js`・`js/core/KeyboardShortcuts.js` ほかの import（コード）・`js/core/KeyboardShortcuts.js` の `isCancelableDrag` のJSDoc |  |  |
| 32-018 | 4「`InputTracker.js`は再exportしない」 | InputTracker.js は InputModes の値を再 export しない | 消す:ソース | `js/core/InputTracker.js`（`export ... from` の無さ。コード） |  |  |
| 32-019 | 5「**知らないこと**」 | InputTracker の実装（JSDoc が InputTracker.setMode() を参照するだけ）・DOM・図形・図形種別を知らない | 消す:ソース | `js/core/InputModes.js` 先頭の責務定義・`OperationMode` のJSDoc（`InputTracker.setMode()` への言及） |  |  |
| 32-020 | 5「`PointHit`のtypedefは`InputTracker.js`に残る」 | PointHit の typedef は PointHitRules.js で定義され、InputTracker.js は import の別名を持つだけ | 消す:ソース | `js/core/PointHitRules.js` `PointHit`（typedef の定義） |  | 相違 |
| 32-021 | 5「（ここへ移していない）」 | PointHit の typedef を InputModes へ移していないという過去との比較 | 消す:経緯 |  |  |  |
| 32-022 | 6「**置き場所の理由**」 | 値だけを使う側（ToolRules・KeyboardShortcuts・CursorShapeRules）が DragTracker・DOM に依存する InputTracker.js を import しないで済むよう、値を InputModes.js に置く。CursorShapeRules が両方の値を使うため CursorShapeRules → InputTracker の import を避ける理由もある | 移す:先頭 | `js/core/InputModes.js`（先頭の責務定義に置き場所の理由は無い） |  |  |
| 32-023 | 6「`ToolRules`が値だけのために」 | ToolRules が値だけのために、KeyboardShortcuts が値と判定の関数の両方のために InputTracker.js を import していたという過去の形 | 消す:経緯 |  |  |  |
| 32-024 | 6「`SHAPE_TYPES`は正本の`ShapeFactory.js`から直接」 | SHAPE_TYPES は正本の ShapeFactory.js から直接 import する | 消す:ソース | `js/core/ToolRules.js` の import（`SHAPE_TYPES`。コード） |  |  |
| 32-025 | 6「`OperationMode`は本ファイルへ移し」 | OperationMode を本ファイルへ移した・直接 import する形になったという過去の形との比較 | 消す:経緯 |  |  |  |
| 32-026 | 6「判定の関数の分は`core/FocusKeyYieldRules`」 | 判定の関数は core/FocusKeyYieldRules が持つ | 消す:ソース | `js/core/FocusKeyYieldRules.js` 先頭の責務定義 | 33_FocusKeyYieldRules.md:8 |  |
| 32-027 | 6「`InputTracker`の再分離（状態の所有者設計）ではない」 | InputTracker の再分離（状態の所有者設計）ではないという過去との比較 | 消す:経緯 |  |  |  |
| 32-028 | 7「**注意**」 | 操作モードを足すときはここへ1エントリを足す（InputTracker.setMode() の受理判定は本定義の値を正とする） | 消す:ソース | `js/core/InputModes.js` `OperationMode` のJSDoc・`js/core/InputTracker.js` `InputTracker.setMode`（`Object.values(OperationMode)`。コード） |  |  |
| 32-029 | 7「`OperationMode`の`SELECT`・`VERTEX`・`PAN`の値は」 | OperationMode の SELECT・VERTEX・PAN の値は index.html のボタンの id（#tool-select・#tool-vertex・#tool-pan）と対応する | 消す:ソース | `js/core/ToolRules.js` `TOOL_IDS` のJSDoc（ボタンの id `tool-${toolId}` は `index.html` 側の約束）・`index.html` のボタンの id（コード） | 19_ToolRules.md:3 |  |
| 32-030 | 8「**テスト**」 | InputModes のテストは test/core/InputModes.test.js にある | 消す:ソース | `test/core/InputModes.test.js` 先頭の責務定義 |  |  |
| 32-031 | 8「（4件。Phase 10-02で新設。」 | テストの件数（4件）と新設したPhase番号の記録 | 消す:経緯 |  |  |  |
| 32-032 | 8「`ROTATING_SELECTION`の値、`CANCELABLE_DRAG_STATES`が」 | テストは ROTATING_SELECTION の値、CANCELABLE_DRAG_STATES が SCALING_SELECTION・ROTATING_SELECTION の2つだけであること・凍結・回転を含み移動・IDLE を含まないことを確かめる | 消す:ソース | `test/core/InputModes.test.js`（`InputState`・`CANCELABLE_DRAG_STATES` の describe） |  |  |
| 32-033 | 8「そのほかは専用のテストなし」 | InputModes のそのほかは専用のテストが無い（値の定義のみ）という確認の状況 | 消す:経緯 |  |  |  |
| 32-034 | 8「（値の定義のみ。`test/core/ToolRules」 | InputModes の値を使うテストの一覧（ToolRules・CursorShapeRules・NudgeTargetRules・VertexHandleRules・RotationRules・ScaleHandleRules・KeyboardShortcuts・NudgeEditor・PositionInputEditor・PathCornerEditor・PathCornerEditor.segmentSwitch・TransformInputEditor） | 消す:ソース | 各テストの import（`test/core/` と `test/edit/` の `InputModes.js` を import するテスト。コード） | 32_InputModes.md:4 | 相違 |
