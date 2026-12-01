# 行き先の表：`19_ToolRules.md`
* 元の資料：`./_doc/arch/19_ToolRules.md`
* 表が覆う行の範囲：1〜9行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`19-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 19-001 | 1「ToolRules.js」 | ToolRules.js はツールの一覧と、操作モード・図形種別・スポイトの待ち受けから押し込みの表示にするツールを求める規則を、状態を持たない関数として提供する | 消す:ソース | `js/core/ToolRules.js` 先頭の責務定義 |  |  |
| 19-002 | 1「（Phase 07-01で新設）」 | ToolRules.js を新設したPhase番号 | 消す:経緯 |  |  |  |
| 19-003 | 2「**公開**」 | 公開は EYEDROPPER_TOOL_ID（'eyedropper'。TOOL_IDS より前に宣言する）・TOOL_IDS（凍結した配列。選択・頂点の選択・キャンバス移動・スポイト・SHAPE_TYPES の並びで、左のツールバーのボタンの並び）・resolveActiveTool(mode, shapeType, picking = false) | 消す:ソース | `js/core/ToolRules.js` `EYEDROPPER_TOOL_ID`・`js/core/ToolRules.js` `TOOL_IDS`・`js/core/ToolRules.js` `resolveActiveTool` のJSDoc |  |  |
| 19-004 | 2「頂点の選択は選択の次（Phase 08-02a）」 | 頂点の選択を選択の次に足したPhase番号 | 消す:経緯 |  |  |  |
| 19-005 | 3「**識別子の約束**」 | 選択・頂点の選択・キャンバス移動のツールは OperationMode の値と同じで、頂点の識別子は OperationMode.VERTEX そのものを使い新しい定数を足さない。スポイトは独自の識別子 EYEDROPPER_TOOL_ID（操作モードでも図形種別でもない）、図形のツールは図形種別の値と同じ。ボタンの id tool-${toolId} は index.html 側の約束で、本ファイルは DOM を知らない | 消す:ソース | `js/core/ToolRules.js` `TOOL_IDS` のJSDoc・`js/core/ToolRules.js` `EYEDROPPER_TOOL_ID` のJSDoc |  |  |
| 19-006 | 3「図形種別に`'select'`・`'vertex'`・`'pan'`」 | 図形種別に select・vertex・pan・eyedropper という名前を足さない（TOOL_IDS の重複はテストで検出する）。OperationMode の値を変えると #tool-select・#tool-vertex・#tool-pan と食い違う（起動時に ToolPalette の警告で分かる） | 移す:JSDoc | `js/core/ToolRules.js` `TOOL_IDS`（図形種別に操作モード・スポイトと同じ名前を足さないこと、OperationMode の値を変えるとボタンの id と食い違うことを足す） |  |  |
| 19-007 | 4「**`resolveActiveTool`**」 | resolveActiveTool：picking が true なら操作モード・図形種別によらず EYEDROPPER_TOOL_ID。mode が選択→select、頂点の選択→vertex、キャンバス移動→pan（shapeType は見ない）、図形作成→shapeType（SHAPE_TYPES に含まれるときのみ）。それ以外は null。図形種別ごとの分岐は持たない | 消す:ソース | `js/core/ToolRules.js` `resolveActiveTool` のJSDoc・コード | PROJECT_ARCHITECTURE.md:808 |  |
| 19-008 | 4「省略・偽なら次のとおり従来と同じ結果」 | 省略・偽なら従来と同じ結果、頂点の分岐を選択の分岐の次に足した（Phase 08-02a）という過去との比較 | 消す:経緯 |  |  |  |
| 19-009 | 4「（どのボタンも押し込みにしない。`InputTracker`は不正値を」 | null になる場合は InputTracker が不正値を受け付けないため実際には起きない | 移す:JSDoc | `js/core/ToolRules.js` `resolveActiveTool`（`null` が返る場合は InputTracker が不正値を受け付けないため実際には起きないことを足す） |  |  |
| 19-010 | 5「**import**」 | import は OperationMode（core/InputModes）と SHAPE_TYPES（core/ShapeFactory。正本）のみ。InputTracker・ShapeFactory は ToolRules を import しない（循環なし）。ToolRules は InputTracker.js を import しない | 消す:ソース | `js/core/ToolRules.js` の import（コード） |  |  |
| 19-011 | 5「（Phase 08-01で`OperationMode`を」 | OperationMode を InputModes.js へ移したPhase番号 | 消す:経緯 |  |  |  |
| 19-012 | 5「`InputModes.js`はimportもDOMも持たない値の定義のため」 | InputModes.js は import も DOM も持たない値の定義のため node --test で import できる（最上位で DOM に触れる変更をするとテストが壊れる） | 移す:先頭 | `js/core/InputModes.js` |  |  |
| 19-013 | 6「**使う側**」 | 使う側は main.js のみ（TOOL_IDS を ToolPalette へ渡し、syncToolPalette が resolveActiveTool(getMode(), getShapeType(), styleEyedropper.isPicking()) の結果を toolPalette.setActiveTool へ渡す。EYEDROPPER_TOOL_ID は toolActions のキーにも使う）。core/ の処理からは使われない | 消す:ソース | `js/main.js` の `syncToolPalette`・`toolActions` のJSDoc・コード | PROJECT_ARCHITECTURE.md:808 |  |
| 19-014 | 7「**知らないこと**」 | ToolRules は DOM・InputTracker のインスタンス・ボタンの id・VectorModel・StyleEyedropper を知らない（待ち受けの真偽値は引数で受け取る）。状態を持たず引数を書き換えない | 消す:ソース | `js/core/ToolRules.js` 先頭の責務定義・`js/core/ToolRules.js` `resolveActiveTool` のJSDoc（`picking`・「引数を書き換えない」） |  |  |
| 19-015 | 8「**置き場所の理由**」 | 規則は操作モード（InputModes の OperationMode）と図形種別（ShapeFactory の SHAPE_TYPES）の知識を要する。edit/ は操作モードを知らず、palette/ は import を持たず、main.js は判定を持たず、InputTracker へは入れないため、core/ に状態を持たない関数として置いた。core/ の他の規則（PointHitRules）は core/ の処理から使われるが、ToolRules は main.js だけから使われる | 移す:先頭 | `js/core/ToolRules.js` |  |  |
| 19-016 | 8「（再分離ではない）」 | InputTracker へ入れないのは再分離ではないという過去の設計との比較 | 消す:経緯 |  |  |  |
| 19-017 | 9「**テスト**」 | ToolRules のテストは test/core/ToolRules.test.js にある | 消す:ソース | `test/core/ToolRules.test.js` 先頭の責務定義 |  |  |
