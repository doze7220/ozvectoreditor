# `06_InputTracker.md` 前半（責務〜外枠の角の外側での回転）の行き先の表

* 元の資料: `./_doc/arch/06_InputTracker.md`
* 表が覆う行の範囲: 1〜43行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 06-001 | 1「ユーザー入力（図形作成・選択・範囲選択」 | InputTrackerの責務（入力の解釈とModel・ビュー変換への反映、状態依存の操作の公開、編集操作の開始・確定の通知、カーソル形状のフィードバック。形の判定は規則へ渡しキャンバスへ適用するだけ） | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（先頭の責務定義・クラスのJSDoc） |  |  |
| 06-002 | 1「拡大縮小（Phase 10-01）」 | 外枠のハンドルでの拡大縮小を足したPhase番号 | 消す:経緯 |  |  |  |
| 06-003 | 1「回転（Phase 10-02）」 | 外枠の角の外側での回転を足したPhase番号 | 消す:経緯 |  |  |  |
| 06-004 | 1「各ハンドラの判定順はJSDocを正とする」 | 各ハンドラの判定順はJSDocを正とするという案内 | 残す:3章 | ソースの引き方（各ハンドラの判定順の正は `js/core/InputTracker.js` の各ハンドラのJSDoc） | PROJECT_ARCHITECTURE.md:9 |  |
| 06-005 | 2「公開メソッド**：`setMode`」 | 公開メソッドの名前の一覧（setModeからgetWorldCoordinateまで） | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（コード：公開メソッドの並び） |  |  |
| 06-006 | 2「拡大縮小・回転のドラッグ中かに」 | isScalingSelectionは拡大縮小・回転のドラッグ中かを返す | 消す:ソース | `js/core/InputTracker.js` `isScalingSelection` |  |  |
| 06-007 | 2「（Phase 10-01。拡大縮小の」 | isScalingSelectionを足したPhase番号 | 消す:経緯 |  |  |  |
| 06-008 | 2「Phase 10-02で拡大縮小・回転の」 | isScalingSelectionの意味を拡大縮小・回転のドラッグ中へ広げたPhase番号 | 消す:経緯 |  |  |  |
| 06-009 | 2「名前は変えていない）」 | isScalingSelectionの名前を変えていないという過去との比較 | 消す:経緯 |  |  |  |
| 06-010 | 2「回している間の外枠の表示用の控え」 | getRotationDragViewは回している間の外枠の表示用の控えを返す | 消す:ソース | `js/core/InputTracker.js` `getRotationDragView` |  |  |
| 06-011 | 2「（Phase 10-02。回している」 | getRotationDragViewを足したPhase番号 | 消す:経緯 |  |  |  |
| 06-012 | 2「が今受理されるかの照会」 | canDeleteSelectionはdeleteSelectionが今受理されるかの照会 | 消す:ソース | `js/core/InputTracker.js` `canDeleteSelection` |  |  |
| 06-013 | 2「削除の入口の振り分け」 | deleteSelectionOrVerticesは削除の入口の振り分け | 消す:ソース | `js/core/InputTracker.js` `deleteSelectionOrVertices` |  |  |
| 06-014 | 2「（Phase 12-01。削除の」 | deleteSelectionOrVerticesを足したPhase番号 | 消す:経緯 |  |  |  |
| 06-015 | 2「押せる・押せないの唯一の照会」 | canDeleteSelectionOrVerticesはメニューの「削除」の押せる・押せないの唯一の照会 | 消す:ソース | `js/core/InputTracker.js` `canDeleteSelectionOrVertices` |  |  |
| 06-016 | 2「（Phase 12-01。メニューの」 | canDeleteSelectionOrVerticesを足したPhase番号 | 消す:経緯 |  |  |  |
| 06-017 | 2「ダブルクリックで点を足す入口」 | handleDoubleClickはダブルクリックで点を足す入口 | 消す:ソース | `js/core/InputTracker.js` `handleDoubleClick` |  |  |
| 06-018 | 2「（Phase 12-01。ダブルクリック」 | handleDoubleClickを足したPhase番号 | 消す:経緯 |  |  |  |
| 06-019 | 3「キーボードの拡大・縮小と同値を共有」 | WHEEL_ZOOM_STEPはキーボードの拡大・縮小と同値を共有するホイール1刻みの倍率 | 消す:ソース | `js/core/InputTracker.js` `WHEEL_ZOOM_STEP` |  |  |
| 06-020 | 3「注入するためにexportする」 | hasCtrlModifierはCtrl（⌘を含む）の読み取りで、main.jsがCanvasCursorTrackerへ注入するためにexportする。クラスの公開APIではなくモジュールのexport | 消す:ソース | `js/core/InputTracker.js` `hasCtrlModifier` | 06_InputTracker.md:44 |  |
| 06-021 | 3「export。Phase 07-05）」 | hasCtrlModifierをexportしたPhase番号 | 消す:経緯 |  |  |  |
| 06-022 | 3「08-01で外したexport」 | 外したexportという過去の変更の見出し（Phase 08-01） | 消す:経緯 |  |  |  |
| 06-023 | 3「`core/InputModes.js`」 | InputState・OperationModeの値の定義はInputModes.jsにある | 消す:ソース | `js/core/InputModes.js` `InputState`・`OperationMode`（コード） |  |  |
| 06-024 | 3「`isTextInputElement`」 | isTextInputElement・isSpaceOperatedInputElementの定義はFocusKeyYieldRules.jsにある | 消す:ソース | `js/core/FocusKeyYieldRules.js` `isTextInputElement`・`isSpaceOperatedInputElement`（コード） |  |  |
| 06-025 | 3「）へ移した。`SHAPE_TYPES`」 | 各exportをInputTrackerから移したという経緯 | 消す:経緯 |  |  |  |
| 06-026 | 3「の再exportはやめた」 | SHAPE_TYPESの再exportをやめたという経緯 | 消す:経緯 |  |  |  |
| 06-027 | 3「正本は`ShapeFactory.js`」 | SHAPE_TYPESの正本はShapeFactory.jsで、取り込み側がShapeFactory.jsから直接importする | 消す:ソース | `js/core/ShapeFactory.js` `SHAPE_TYPES`（コード） |  |  |
| 06-028 | 3「`setShapeType`の受理判定」 | InputTrackerはSHAPE_TYPESをsetShapeTypeの受理判定・currentShapeTypeの初期値に使う | 消す:ソース | `js/core/InputTracker.js` `setShapeType` |  |  |
| 06-029 | 3「再exportは残していない」 | SHAPE_TYPESの再exportを残していないという過去との比較 | 消す:経緯 |  |  |  |
| 06-030 | 4「値の定義は`core/Input」 | InputState・OperationModeの値の定義はcore/InputModes.js | 消す:ソース | `js/core/InputModes.js` `InputState`・`OperationMode` |  |  |
| 06-031 | 4「両方を`InputModes.js`から」 | InputTrackerは両方をInputModes.jsからimportし、再exportしない | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（コード：import） |  |  |
| 06-032 | 4「import元は`KeyboardS」 | OperationModeのimport元の一覧（KeyboardShortcuts・ToolRules・CursorShapeRules・NudgeTargetRules・VertexHandleRules・ToolIconWiring・main.js） | 消す:ソース | `js/core/*.js`・`js/main.js`・`js/wiring/ToolIconWiring.js` の `import { OperationMode }`（コード） |  | 相違 |
| 06-033 | 4「の値をツールの識別子に使う」 | ToolRulesはOperationModeの値をツールの識別子に使う | 消す:ソース | `js/core/ToolRules.js` `TOOL_IDS` |  |  |
| 06-034 | 4「ToolRules`をimportしない」 | InputTrackerはToolRulesをimportしない | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（コード：import） |  |  |
| 06-035 | 4「`KeyboardShortcuts`は」 | ToolRules・KeyboardShortcutsはInputTrackerをimportしない | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts`（コード：import） |  |  |
| 06-036 | 4「をimportしなくなった」 | ToolRules・KeyboardShortcutsがInputTrackerをimportしなくなったという過去との比較 | 消す:経緯 |  |  |  |
| 06-037 | 5「handleSpaceKeyDown`は」 | Spaceのkeydownは、テキスト入力中・Spaceを部品に譲る要素にフォーカスがあれば何もしない（パンしない・preventDefaultしない・押下状態にしない） | 消す:ソース | `js/core/InputTracker.js` `#handleSpaceKeyDown` |  |  |
| 06-038 | 5「`handleKeyUp`は両方偽のとき」 | Spaceのkeyupは、テキスト入力中でもSpaceを部品に譲る要素でもないときだけpreventDefaultする | 消す:ソース | `js/core/InputTracker.js` `handleKeyUp` |  |  |
| 06-039 | 5「ボタン・チェックボックスの操作は」 | ボタン・チェックボックスの操作はSpaceの解放（keyup）で起きるため、keyupでpreventDefaultする理由 | 消す:ソース | `js/core/InputTracker.js` `handleKeyUp` |  |  |
| 06-040 | 5「押下状態の解除・カーソルの再」 | keyupの押下状態の解除・カーソルの再評価は欄にフォーカスがあっても常に行う | 消す:ソース | `js/core/InputTracker.js` `handleKeyUp` |  |  |
| 06-041 | 5「は従来どおり常に行う」 | 押下状態の解除・カーソルの再評価を従来どおり行うという過去との比較 | 消す:経緯 |  |  |  |
| 06-042 | 5「属性を持つ`button`＝オプション」 | isSpaceYieldedElementはisSpaceOperatedInputElementまたはisToggleButtonElement（aria-pressedを持つbutton＝線・塗りのON/OFFのボタン） | 消す:ソース | `js/core/FocusKeyYieldRules.js` `isSpaceYieldedElement` |  |  |
| 06-043 | 5「判定の関数は`core/Focus」 | これらの判定の関数はFocusKeyYieldRules.jsにある | 消す:ソース | `js/core/FocusKeyYieldRules.js` `isTextInputElement`・`isSpaceYieldedElement`（コード） |  |  |
| 06-044 | 5「だけをimportして呼ぶ」 | InputTrackerはisTextInputElement・isSpaceYieldedElementだけをimportして呼ぶ | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（コード：import） |  |  |
| 06-045 | 5「Phase 08-01。`isSpace」 | FocusKeyYieldRules.jsへ移したPhase番号 | 消す:経緯 |  |  |  |
| 06-046 | 5「移動に伴い非公開から」 | isSpaceYieldedElementが移動に伴い非公開からexportに変わったという経緯 | 消す:経緯 |  |  |  |
| 06-047 | 5「中身・判定の条件は変えていない」 | isSpaceYieldedElementの中身・判定の条件を変えていないという過去との比較 | 消す:経緯 |  |  |  |
| 06-048 | 5「Rules.js`内だけの非公開」 | isToggleButtonElementはFocusKeyYieldRules.js内だけの非公開 | 消す:ソース | `js/core/FocusKeyYieldRules.js` `isToggleButtonElement`（コード：exportなし） |  |  |
| 06-049 | 5「使うのは`Space`の処理の2か所」 | isSpaceYieldedElementを使うのはSpaceの処理の2か所（keydownとkeyup）だけ | 消す:ソース | `js/core/InputTracker.js` `handleKeyUp`・`#handleSpaceKeyDown`（コード） |  |  |
| 06-050 | 5「の手順4には使わない（手順4」 | isSpaceYieldedElementはKeyboardShortcutsの手順4には使わない（手順4はisSpaceOperatedInputElement） | 消す:ソース | `js/core/FocusKeyYieldRules.js` `isSpaceYieldedElement` |  |  |
| 06-051 | 5「なしのショートカット側の規則は」 | Ctrlなしのショートカット側の規則はKeyboardShortcutsにあり、ON/OFFのボタンにフォーカスがあってもショートカットは働く | 消す:ソース | `js/core/KeyboardShortcuts.js` `#handleKeyDown` |  |  |
| 06-052 | 5「`node --test`で確かめ」 | isSpaceOperatedInputElement・isToggleButtonElement・isSpaceYieldedElementはHTMLInputElement・HTMLButtonElementに依存し、node --testで確かめられない | 移す:先頭 | `js/core/FocusKeyYieldRules.js` |  |  |
| 06-053 | 5「（公開になっても同じ）」 | 公開になっても同じという過去との比較 | 消す:経緯 |  |  |  |
| 06-054 | 6「if/switch分岐を一切行わない」 | 図形種別のif/switch分岐を行わない | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc「図形種別の分岐・図形固有のプロパティ名は持たない」） |  |  |
| 06-055 | 6「経由でのみ呼び、`inte」 | 図形の当たり判定のメソッド（hitTest・hitTestHandle・hitTestFill）はPointHitRules経由でのみ呼び、intersectsRect・getVertexIndexForHandleは直接ポリモーフィックに呼ぶ | 消す:ソース | `js/core/InputTracker.js` `#classifyPoint`・`#commitMarquee`・`#beginLeftDrag` |  |  |
| 06-056 | 6「`fillColor`を読まない」 | isFillable()・fillColorを読まない | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc「図形固有のプロパティ名は持たない」） |  |  |
| 06-057 | 6「層にハードコードしない」 | vertexIndex規約をcore/層にハードコードしない（頂点の番号の規約は補助側が持つ） | 消す:ソース | `js/core/InputTracker.js` `#beginLeftDrag` |  |  |
| 06-058 | 6「図形種別ごとの位置の求め方を持たない」 | ハンドルの位置は図形のgetHandlePositionをポリモーフィックに呼ぶだけで、図形種別ごとの位置の求め方を持たない | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） |  |  |
| 06-059 | 6「スナップの設定（ON/OFF・単位」 | スナップの設定（ON/OFF・単位・単位の値）を知らず、注入された照会getUnitSnapStepで刻みを受け取るだけ | 消す:ソース | `js/core/InputTracker.js` `InputAssist` |  |  |
| 06-060 | 6「`HistoryManager.js`」 | HistoryManager.jsをimportしない（編集操作の記録先は注入された2メソッドだけ） | 消す:ソース | `js/core/InputTracker.js` `EditRecorder` |  |  |
| 06-061 | 6「ショートカットは解釈しない」 | ショートカットは解釈しない（KeyboardShortcutsの担当） | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） |  |  |
| 06-062 | 6「`main.js`の関数を呼ばない」 | main.jsの関数を呼ばない | 消す:ソース | `js/core/InputTracker.js` `selectAll` |  |  |
| 06-063 | 6「スポイト・スタイルという言葉と」 | スポイト・スタイルという言葉と図形のスタイルのプロパティを知らず、待ち受けの照会と図形idの受け渡しだけを注入された補助で行う | 消す:ソース | `js/core/InputTracker.js` `InputTracker`・`InputAssist` |  |  |
| 06-064 | 6「外枠のハンドルの位置・倍率と動かない点」 | 外枠のハンドルの位置・倍率と動かない点の計算・スナップの当て方・変換の組み立てを持たず、ScaleHandleRulesの関数へ渡すだけ | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） |  |  |
| 06-065 | 6「回転の範囲の当たり・回転の中心」 | 回転の範囲の当たり・回転の中心・回した角度・回転の変換・回した外枠の位置・回転のカーソルの絵を持たず、RotationRulesの関数へ渡すだけ | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） |  |  |
| 06-066 | 6「へ渡すだけ。Phase 10-02」 | 回転の規則の呼び出しを足したPhase番号 | 消す:経緯 |  |  |  |
| 06-067 | 6「図形種別ごとの変形の当て方を知らない」 | 図形種別ごとの変形の当て方を知らず、図形のcreateTransformedをポリモーフィックに呼ぶだけ | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） |  |  |
| 06-068 | 6「に呼ぶだけ。Phase 10-01」 | 図形のcreateTransformedを呼ぶ形にしたPhase番号 | 消す:経緯 |  |  |  |
| 06-069 | 7「入力状態`InputState`（」 | 入力状態InputStateの値（IDLE・DRAWING・DRAGGING_HANDLE・MOVING_SELECTION・MARQUEE_SELECTING・SCALING_SELECTION・ROTATING_SELECTION） | 消す:ソース | `js/core/InputModes.js` `InputState` |  |  |
| 06-070 | 7「は外枠のハンドルでの拡大縮小」 | SCALING_SELECTIONは外枠のハンドルでの拡大縮小 | 消す:ソース | `js/core/InputModes.js` `InputState` |  |  |
| 06-071 | 7「拡大縮小。Phase 10-01。」 | SCALING_SELECTIONを足したPhase番号 | 消す:経緯 |  |  |  |
| 06-072 | 7「は外枠の角の外側での回転」 | ROTATING_SELECTIONは外枠の角の外側での回転 | 消す:ソース | `js/core/InputModes.js` `InputState` |  |  |
| 06-073 | 7「外側での回転。Phase 10-02」 | ROTATING_SELECTIONを足したPhase番号 | 消す:経緯 |  |  |  |
| 06-074 | 7「操作モード（`'select'`/」 | 操作モードの値（select・vertex・create・pan） | 消す:ソース | `js/core/InputModes.js` `OperationMode` |  |  |
| 06-075 | 7「`'vertex'`は頂点の選択モード」 | vertexは頂点の選択モード | 消す:ソース | `js/core/InputModes.js` `OperationMode` |  |  |
| 06-076 | 7「Phase 08-02a）、図形」 | vertexモードを足したPhase番号 | 消す:経緯 |  |  |  |
| 06-077 | 7「図形種別を独立に保持する」 | 入力状態・操作モード・図形種別を独立に保持する | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） |  |  |
| 06-078 | 7「パン状態は`InputState`と直交」 | パン状態はInputStateと直交する別フラグで、DRAWINGを保持したまま行える | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） |  |  |
| 06-079 | 7「図形種別はモード切替でリセットされない」 | 図形種別はモード切替でリセットされない | 消す:ソース | `js/core/InputTracker.js` `setMode` |  |  |
| 06-080 | 8「線を引く公開操作（直線・曲線」 | 線を続けて引くための公開操作はfinishLineDrawing・removeLastLinePoint・deleteLastLinePointOrSelection | 消す:ソース | `js/core/InputTracker.js` `finishLineDrawing`・`removeLastLinePoint`・`deleteLastLinePointOrSelection` |  |  |
| 06-081 | 8「開いたまま終えて`IDLE`へ戻し」 | finishLineDrawingは線を引いている途中なら開いたまま終えてIDLEへ戻し、吸い付きの状態を消す | 消す:ソース | `js/core/InputTracker.js` `finishLineDrawing` |  |  |
| 06-082 | 8「ドラッグ中かを見ない」 | finishLineDrawingはドラッグ中かを見ない（中ボタンのパン中にツールバーのボタンを押しても描いた分を残す）。パンのドラッグそのものは中断しない | 消す:ソース | `js/core/InputTracker.js` `finishLineDrawing` |  |  |
| 06-083 | 8「ため、パンは離すまで続く」 | 図形作成モードのまま図形のツールを選ぶ経路はsetModeを通らないため、パンは離すまで続く | 消す:ソース | `js/core/InputTracker.js` `finishLineDrawing` |  |  |
| 06-084 | 8「`selectShapeTool`は」 | 図形作成モードのままなら（selectShapeToolは）applyModeを呼ばない | 消す:ソース | `js/main.js` `selectShapeTool`（コード） |  |  |
| 06-085 | 8「`selectModeTool`・」 | finishLineDrawingの呼び出し元はmain.jsのselectModeTool・selectShapeTool・startEyedropper | 消す:ソース | `js/main.js` `selectModeTool`・`selectShapeTool`・`startEyedropper`（コード） |  |  |
| 06-086 | 8「最後の点を消したら`true`」 | removeLastLinePointは線を引いている途中で最後の点を消したらtrue | 消す:ソース | `js/core/InputTracker.js` `removeLastLinePoint` |  |  |
| 06-087 | 8「ドラッグ中は受け付けない」 | removeLastLinePointはドラッグ中は受け付けない | 消す:ソース | `js/core/InputTracker.js` `removeLastLinePoint` |  |  |
| 06-088 | 8「消した直後は付いてくる線の先をそのまま」 | 消した直後は付いてくる線の先をそのままに照会結果と表示を消す（#drawEndSnapをnull） | 消す:ソース | `js/core/InputTracker.js` `removeLastLinePoint` |  |  |
| 06-089 | 8「点が1つなら引くのをやめて」 | 点が1つなら引くのをやめてIDLEへ戻る | 消す:ソース | `js/core/InputTracker.js` `removeLastLinePoint` |  |  |
| 06-090 | 8「`performUndo`）・」 | removeLastLinePointの呼び出し元はmain.jsのperformUndo | 消す:ソース | `js/core/InputTracker.js` `removeLastLinePoint` |  |  |
| 06-091 | 8「の実体。線を引いている途中なら」 | deleteLastLinePointOrSelectionはBackspace/Deleteの実体で、線を引いている途中なら最後の点を消し、でなければ削除の入口の振り分けへ進む | 消す:ソース | `js/core/InputTracker.js` `deleteLastLinePointOrSelection` |  | 相違 |
| 06-092 | 8「どちらも線を引いている途中の点を消さない」 | メニューの「削除」（deleteSelectionOrVertices）・切り取り（deleteSelection）は、どちらも線を引いている途中の点を消さない | 移す:JSDoc | `js/core/InputTracker.js` `deleteLastLinePointOrSelection` |  |  |
| 06-093 | 8「いずれも判定は注入された補助」 | 線の途中かの判定は注入された補助isDrawingLine()と自分のInputState.DRAWINGで行い、図形種別を知らない | 消す:ソース | `js/core/InputTracker.js` `#isDrawingLine` |  |  |
| 06-094 | 8「作業用フィールドは足していない」 | 作業用フィールドを足していないという過去との比較 | 消す:経緯 |  |  |  |
| 06-095 | 8「既存の`#drawStartSnap`・」 | 線を引く操作で使う作業用フィールドは既存の#drawStartSnap・#drawEndSnapだけ | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc「作業用フィールドも足さない」） |  |  |
| 06-096 | 9「取り消し・やり直しの前処理として」 | abortOngoingOperationは?devの復元と取り消し・やり直しの前処理としてmain.jsが呼ぶ | 消す:ソース | `js/core/InputTracker.js` `abortOngoingOperation` |  |  |
| 06-097 | 9「線を引いている途中の線も、」 | abortOngoingOperationは線を引いている途中の線もここで捨てる | 消す:ソース | `js/core/InputTracker.js` `abortOngoingOperation` |  |  |
| 06-098 | 9「従来どおりここで捨てる」 | 線を引いている途中の線を従来どおり捨てるという過去との比較 | 消す:経緯 |  |  |  |
| 06-099 | 9「取り消しの経路ではここまで来ない」 | performUndoは先にremoveLastLinePointを呼ぶため、取り消しの経路ではここまで来ない | 消す:ソース | `js/core/InputTracker.js` `abortOngoingOperation` |  |  |
| 06-100 | 9「新たに直接呼ぶ場合は再評価を忘れない」 | 非公開の中断処理本体はカーソルを再評価しないため、新たに直接呼ぶ場合は再評価を忘れない | 消す:ソース | `js/core/InputTracker.js` `#abortOngoingOperation` |  |  |
| 06-101 | 10「選択モード以外からの全選択は呼び出し側」 | 選択モード以外からの全選択は呼び出し側（main.js）が先にモードを切り替える | 消す:ソース | `js/core/InputTracker.js` `selectAll` |  |  |
| 06-102 | 10「Phase 11-05から、全選択」 | 全選択の対象を変えられる図形にしたPhase番号 | 消す:経緯 |  |  |  |
| 06-103 | 10「ロックされている図形は選ばれない」 | 全選択の対象はmodel.getEditableShapes()のid（隠れている・ロックされている図形は選ばれない） | 消す:ソース | `js/core/InputTracker.js` `selectAll` |  |  |
| 06-104 | 11「第4引数`editRecorder`」 | 編集操作の開始・確定はコンストラクタ第4引数editRecorder（main.jsが注入するHistoryManager。省略時は何もしない）へ伝える | 消す:ソース | `js/core/InputTracker.js` `EditRecorder` |  |  |
| 06-105 | 11「開始通知の時点で状態が遷移済み」 | 左ドラッグの開始通知の時点で状態が遷移済みであることは、DragTracker.begin()がonStartを同期的に呼ばないことに依存する | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragStart` |  |  |
| 06-106 | 11「ドラッグ中断の確定が選択集合の」 | setModeではドラッグ中断の確定が選択集合のクリアより前に行われる | 消す:ソース | `js/core/InputTracker.js` `setMode` |  |  |
| 06-107 | 12「（Phase 07-04で変更）」 | 本体ドラッグの移動量を変えたPhase番号 | 消す:経緯 |  |  |  |
| 06-108 | 12「`lastCursor`は廃止した」 | 公開フィールドlastCursorを廃止した経緯 | 消す:経緯 |  |  |  |
| 06-109 | 12「（押した位置。ワールド座標）」 | 作業用フィールド#moveOrigin（押した位置）と#appliedMoveDelta（すでに図形へ反映した移動量）を持つ | 消す:ソース | `js/core/InputTracker.js` `#moveOrigin`・`#appliedMoveDelta` |  |  |
| 06-110 | 12「追従のたびに、押した位置からの移動量」 | MOVING_SELECTIONの追従のたびに、押した位置からの移動量を求めて加工し、目標との差分をmodel.moveShapesへ渡す | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate` |  |  |
| 06-111 | 12「移動量を加工する唯一の箇所」 | #resolveMoveDeltaは押した位置からの移動量を加工する唯一の箇所 | 消す:ソース | `js/core/InputTracker.js` `#resolveMoveDelta` |  |  |
| 06-112 | 12「刻みを`resolveUnitSnap」 | 刻みの決め方・Shiftの限定・スナップの丸めの順序（移動量→Shiftの限定→丸め）とCtrlの間は丸めない | 消す:ソース | `js/core/InputTracker.js` `#resolveMoveDelta` |  |  |
| 06-113 | 12「Phase 07-05）→ 目標」 | Ctrlの間は丸めない規則を足したPhase番号 | 消す:経緯 |  |  |  |
| 06-114 | 12「更新1回につき1回。差分0でも呼ぶ」 | 目標と反映済みの差分をmodel.moveShapesへ渡す（更新1回につき1回。差分0でも呼ぶ） | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate` |  |  |
| 06-115 | 12「のときだけ両方を設定し、」 | #beginLeftDragはMOVING_SELECTIONのときだけ両方を設定し、#finishLeftDragでnullにする | 消す:ソース | `js/core/InputTracker.js` `#beginLeftDrag`・`#finishLeftDrag` |  |  |
| 06-116 | 12「`commitEdit()`の後という順」 | #finishLeftDragはcommitEditの後に#resetSnapState()という順で後始末する | 消す:ソース | `js/core/InputTracker.js` `#finishLeftDrag` |  |  |
| 06-117 | 12「SELECTING`は押下点を使わない」 | DRAGGING_HANDLE・MARQUEE_SELECTINGは押下点（#moveOrigin）を使わない | 消す:ソース | `js/core/InputTracker.js` `#moveOrigin` |  |  |
| 06-118 | 12「最初の更新でまとめて反映される」 | 閾値分の移動量は閾値超過時の最初の更新でまとめて反映される | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate` |  |  |
| 06-119 | 13「モデルの変えられる図形の配列」 | #classifyPointはPointHitRules.classifyPointHitへ変えられる図形の配列・isSelected・許容誤差・塗った内側の可否を渡して結果を返すだけ（規則の正本はclassifyPointHit） | 消す:ソース | `js/core/InputTracker.js` `#classifyPoint` |  |  |
| 06-120 | 13「Phase 11-05）・`isSel」 | 当たり分類の対象を変えられる図形にしたPhase番号 | 消す:経緯 |  |  |  |
| 06-121 | 13「1つの分類処理の結果をホバー・押下」 | 1つの分類処理の結果をホバー・押下・クリック・ダブルクリックで共用する | 消す:ソース | `js/core/InputTracker.js` `#classifyPoint` | 06_InputTracker.md:17 |  |
| 06-122 | 13「カーソルはホバーの結果を使う」 | カーソルはホバーの結果を使う | 消す:ソース | `js/core/InputTracker.js` `handleMouseMove` |  |  |
| 06-123 | 13「頂点のハンドルだけに絞る処理は」 | 頂点のハンドルだけに絞る処理はPointHitRules.findHandleHitの中にあり、#classifyPointは結果をそのまま返す | 消す:ソース | `js/core/PointHitRules.js` `findHandleHit` | 06_InputTracker.md:16 |  |
| 06-124 | 13「Interrupt `261123_12」 | 頂点のハンドルだけに絞る処理の変更元のInterrupt番号 | 消す:経緯 |  |  |  |
| 06-125 | 13「クリックの解釈にホバー状態を参照しない」 | クリックの解釈にホバー状態を参照しない | 消す:ソース | `js/core/InputTracker.js` `handleClick` |  |  |
| 06-126 | 13「ハンドルの優先順位（図形配列の後ろ」 | ハンドルの優先順位（図形配列の後ろ＝前面優先）はCanvasManagerのハンドル描画順と一致させる | 消す:ソース | `js/core/PointHitRules.js` `findHandleHit` |  |  |
| 06-127 | 13「矩形の正規化は確定処理の1箇所のみ」 | 範囲選択の矩形の正規化は確定処理の1箇所のみ | 消す:ソース | `js/core/InputTracker.js` `#commitMarquee` |  |  |
| 06-128 | 14「押下時の分岐・カーソルの形の規則への委譲」 | 押下時の分岐とカーソルの形の判定を規則へ委ねる（InputTrackerは持たない） | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） |  |  |
| 06-129 | 14「（Phase 08-01）：」 | 押下時の分岐・カーソルの形を規則へ委譲したPhase番号 | 消す:経緯 |  |  |  |
| 06-130 | 14「それ以前の中ボタン・`Space`・パン」 | handleMouseDownの選択モード・IDLEの最後の分岐より前の中ボタン・Space・パン・スポイトの待ち受け等の判定はInputTrackerに残る | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown` |  |  |
| 06-131 | 14「へ振り分けるだけで（」 | handleMouseDownの最後の分岐はresolvePressActionの結果を#beginMoveSelection・#beginLeftDragへ振り分けるだけ | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown` |  |  |
| 06-132 | 14「Phase 10-01で第3引数と」 | resolvePressActionへ第3引数とscaleSelectionを足したPhase番号 | 消す:経緯 |  |  |  |
| 06-133 | 14「Phase 10-02で第4引数に」 | resolvePressActionへ第4引数（回転の範囲の角）とrotateSelectionを足したPhase番号 | 消す:経緯 |  |  |  |
| 06-134 | 14「分岐の表は持たない（表の正本」 | 分岐の表は持たず、表の正本はPressActionRules | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction` |  |  |
| 06-135 | 14「`#updateCursor`が現在」 | #updateCursorが現在の状態を規則resolveCursorShapeへ渡し、戻り値をcanvas.style.cursorへ入れるだけ | 消す:ソース | `js/core/InputTracker.js` `#updateCursor` |  |  |
| 06-136 | 14「#resolveCursor`は無くなり」 | #resolveCursorが無くなったという経緯 | 消す:経緯 |  |  |  |
| 06-137 | 14「はDOMへの適用だけを担う」 | #updateCursorはDOMへの適用だけを担う | 消す:ソース | `js/core/InputTracker.js` `#updateCursor` |  |  |
| 06-138 | 14「判定表の正本は`_doc/arch/35」 | カーソルの形の判定表の正本はCursorShapeRules | 消す:ソース | `js/core/CursorShapeRules.js` `resolveCursorShape` |  |  |
| 06-139 | 14「は値ではなくアロー関数で渡し」 | isPickingShape・isSelectedは値ではなく関数で渡し、短絡評価による呼び出しの回数を保つ | 消す:ソース | `js/core/CursorShapeRules.js` `resolveCursorShape` |  |  |
| 06-140 | 14「の回数を変えていない（」 | 短絡評価による呼び出しの回数を変えていないという過去との比較 | 消す:経緯 |  |  |  |
| 06-141 | 14「の呼び出し箇所・引数も変えていない」 | #updateCursorの呼び出し箇所・引数も変えていないという過去との比較 | 消す:経緯 |  |  |  |
| 06-142 | 14「`#isLeftDragState()`」 | #isLeftDragState()はInputTrackerに残る | 消す:ソース | `js/core/InputTracker.js` `#isLeftDragState`（コード） |  |  |
| 06-143 | 15「（Phase 08-02a。」 | 頂点の選択モードの分岐を足したPhase番号 | 消す:経緯 |  |  |  |
| 06-144 | 15「モード`OperationMode.V」 | 操作モードOperationMode.VERTEXの入力の解釈をInputTrackerが行う | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） |  |  |
| 06-145 | 15「頂点の選択の**状態を持たず**」 | InputTrackerは頂点の選択の状態を持たず、持ち主はVectorModel（setSelectedVertices・clearSelectedVertices）で、呼ぶだけ | 残す:2章 | `js/core/VectorModel.js` `setSelectedVertices`・`clearSelectedVertices` |  |  |
| 06-146 | 15「作業用フィールドの持ち主も分けない」 | InputState・パンのフラグ・ドラッグの作業用フィールドの持ち主もInputTrackerで、分けない | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） |  |  |
| 06-147 | 15「（いずれも`core/`内」 | 頂点の選択モードで使う規則（VertexHandleRules・PressActionRules・SelectionRules）の関数のimport（いずれもcore/内） | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（コード：import） |  |  |
| 06-148 | 15「`isVertexHandle`は」 | isVertexHandleはPointHitRulesが使う | 消す:ソース | `js/core/PointHitRules.js` `findHandleHit` |  |  |
| 06-149 | 15「Interrupt `261123_12」 | isVertexHandleをPointHitRulesが使う形にしたInterrupt番号 | 消す:経緯 |  |  |  |
| 06-150 | 15「Phase 08-02bで後ろの4つ」 | 後ろの4つのimportを足したPhase番号 | 消す:経緯 |  |  |  |
| 06-151 | 15「のみimportする）」 | VertexHandleRulesはcore/InputModesのみimportする | 消す:ソース | `js/core/VertexHandleRules.js`（コード：import） |  |  |
| 06-152 | 15「クラス先頭の責務定義に、」 | クラス先頭の責務定義へ反映したという経緯 | 消す:経緯 |  |  |  |
| 06-153 | 15「範囲選択でのまとめ選択・まとめ移動」 | 頂点の選択のクリック（Ctrlの有無で足す・外す・選び直す）・範囲選択でのまとめ選択・まとめ移動の中身 | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） |  |  |
| 06-154 | 16「第7引数`includeHandles`」 | #classifyPointはclassifyPointHitの第7引数includeHandlesに頂点の選択モードかを渡す | 消す:ソース | `js/core/InputTracker.js` `#classifyPoint` |  |  |
| 06-155 | 16「選択モードでは偽＝ハンドルを当たりに」 | 選択モードではハンドルを当たりに含めない（includeHandlesは偽） | 消す:ソース | `js/core/InputTracker.js` `#classifyPoint` |  |  |
| 06-156 | 16「当たりはこのため無くなった」 | 選択モードのハンドルのドラッグ・moveハンドルの当たりが無くなったという経緯 | 消す:経緯 |  |  |  |
| 06-157 | 16「Interrupt `261123_12」 | 頂点のハンドルだけに絞る処理を移したInterrupt番号 | 消す:経緯 |  |  |  |
| 06-158 | 16「頂点のハンドルだけに絞る処理（円・弧」 | 頂点のハンドルだけに絞る処理（円・弧のハンドル・直線の中点は頂点として扱わない）はPointHitRules.findHandleHitが行う | 消す:ソース | `js/core/PointHitRules.js` `findHandleHit` | 06_InputTracker.md:13 |  |
| 06-159 | 16「の結果をそのまま返す**（」 | #classifyPointはclassifyPointHitの結果をそのまま返す | 消す:ソース | `js/core/InputTracker.js` `#classifyPoint` |  |  |
| 06-160 | 16「図形を探す`find`は無い」 | #classifyPointにisVertexHandleのimportと図形を探すfindは無い | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（コード：import） |  |  |
| 06-161 | 16「以前の後からの絞り込みは」 | 以前の後からの絞り込みが原因だったという経緯 | 消す:経緯 |  |  |  |
| 06-162 | 16「手前の頂点でないハンドルが奥の頂点を隠す」 | 手前の頂点でないハンドルが奥の頂点を隠してはならない（頂点でないハンドルは当たりにせず奥へ進む） | 消す:ソース | `js/core/PointHitRules.js` `findHandleHit` |  |  |
| 06-163 | 17「（Phase 12-04。」 | 複合パスの受け渡しを足したPhase番号 | 消す:経緯 |  |  |  |
| 06-164 | 17「第8引数に`this.model」 | #classifyPointはclassifyPointHitの第8引数にthis.model.getCompoundPaths()を渡すだけ | 消す:ソース | `js/core/InputTracker.js` `#classifyPoint` |  |  |
| 06-165 | 17「穴は素通りの判定は`PointHit」 | 複合パスの中の図形の塗られた所・穴は素通りの判定はPointHitRules・CompoundPathRulesが行う | 消す:ソース | `js/core/PointHitRules.js` `classifyPointHit` |  |  |
| 06-166 | 17「InputTracker`は判定を持たず」 | InputTrackerは複合パスの判定を持たない | 消す:ソース | `js/core/InputTracker.js` `#classifyPoint` |  |  |
| 06-167 | 17「新しいimportも足していない」 | 新しいimportも足していないという過去との比較 | 消す:経緯 |  |  |  |
| 06-168 | 17「同じ`#classifyPoint`の」 | ホバー・押下・クリック・ダブルクリックは同じ#classifyPointの結果を共用し、カーソルはホバーの結果を使うため、すべて同じ当たりになる | 消す:ソース | `js/core/InputTracker.js` `#classifyPoint` | 06_InputTracker.md:13 |  |
| 06-169 | 17「複合パスの状態を持たない」 | getCompoundPaths()は毎回modelから求めるため、InputTrackerは複合パスの状態を持たない | 消す:ソース | `js/core/InputTracker.js` `#classifyPoint`（コード） |  |  |
| 06-170 | 18「IDLEかつ選択モードまたは頂点の選択」 | handleMouseMoveはIDLEかつ選択モードまたは頂点の選択モードで、当たり分類→ホバー→カーソルを更新する（ホバーの強調は両モードで同じ） | 消す:ソース | `js/core/InputTracker.js` `handleMouseMove` |  |  |
| 06-171 | 19「を単独の早期`return`にし」 | 「IDLEでなければreturn」を単独の早期returnにし、その後に頂点の選択モードの枝と選択モードの枝を置く | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown`（コード） |  |  |
| 06-172 | 19「頂点の選択モードの枝は、」 | 頂点の選択モードの枝はresolveVertexPressActionの結果を振り分ける（dragSelectedVertices・selectVertexAndDrag・marquee・null）。選んでいる頂点すべてのドラッグでは選択は変えない | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown` |  |  |
| 06-173 | 19「（Phase 08-02b。判定表」 | 頂点の選択モードの押下の判定を足したPhase番号 | 消す:経緯 |  |  |  |
| 06-174 | 19「既存のハンドルのドラッグ・範囲選択と同じ」 | 頂点の選択モードの押下は既存のハンドルのドラッグ・範囲選択と同じ状態・同じ経路で、スナップ・取り消し1件はそのまま効く | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown`（コード） |  |  |
| 06-175 | 19「選択モードの枝の中に残る」 | isPickingShapeの早期returnは選択モードの枝の中にある | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown` |  |  |
| 06-176 | 19「スポイトの開始は`ensure」 | スポイトの開始はensureSelectModeで選択モードへ切り替わるため、頂点の選択モードで待ち受けになることはない | 消す:ソース | `js/main.js` `startEyedropper` |  |  |
| 06-177 | 19「中ボタン・`Space`・パンの優先」 | 中ボタン・Space・パンの判定を優先する | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown` |  |  |
| 06-178 | 19「優先は動かしていない」 | 中ボタン・Space・パンの優先を動かしていないという過去との比較 | 消す:経緯 |  |  |  |
| 06-179 | 20「頂点の選択モードでは`Ctrl`」 | 頂点の選択モードのhandleClickはCtrl（hasCtrlModifier。見るのはこのclickイベント）を読み、①頂点のハンドル・②Ctrlあり・③Ctrlなしの順に判定する | 消す:ソース | `js/core/InputTracker.js` `handleClick` |  |  |
| 06-180 | 20「次の順（Phase 08-02b）」 | 頂点の選択モードのクリックの判定を足したPhase番号 | 消す:経緯 |  |  |  |
| 06-181 | 20「①頂点のハンドルなら`Selec」 | ①頂点のハンドルならresolveVertexClickSelectionの結果を#applyVertexSelectionChangeへ渡す（図形の選択は変えない。Ctrlなしは単一選択、Ctrlありは追加・解除） | 消す:ソース | `js/core/InputTracker.js` `handleClick` |  |  |
| 06-182 | 20「②頂点でなく`Ctrl`ありなら」 | ②頂点でなくCtrlありならresolveUserClickSelection(…, true)の結果を#applySelectionChangeへ渡す（頂点の選択は空にしない。空白は何もしない） | 消す:ソース | `js/core/InputTracker.js` `handleClick` |  |  |
| 06-183 | 20「③頂点でなく`Ctrl`なしなら」 | ③頂点でなくCtrlなしならclearSelectedVertices()の後にresolveUserClickSelection(…, false)の結果を反映する | 消す:ソース | `js/core/InputTracker.js` `handleClick` |  |  |
| 06-184 | 20「選択の有無によらず`clear`」 | 空白のクリックは選択の有無によらずclear | 消す:ソース | `js/core/InputTracker.js` `handleClick` |  |  |
| 06-185 | 20「11-03で、何も選んでいない」 | 何も選んでいないときの空いている所のクリックもclearにしたPhase番号 | 消す:経緯 |  |  |  |
| 06-186 | 20「、描き込む先が外れる）」 | 空白のクリックで描き込む先が外れる | 消す:ソース | `js/core/InputTracker.js` `handleClick` |  |  |
| 06-187 | 20「図形の選択から外れた図形の頂点は」 | 図形の選択から外れた図形の頂点はVectorModelが頂点の選択から落とす | 消す:ソース | `js/core/InputTracker.js` `handleClick` |  |  |
| 06-188 | 20「空でなければ変更通知が最大2回」 | ③は頂点の選択が空でなければ変更通知が最大2回出る | 消す:ソース | `js/core/InputTracker.js` `handleClick` |  |  |
| 06-189 | 20「再描画も2回。見た目・結果に違いは無い」 | ③は再描画も2回だが見た目・結果に違いは無く、②は通知1回 | 移す:JSDoc | `js/core/InputTracker.js` `handleClick` |  |  |
| 06-190 | 20「選ばれている頂点を押して閾値以内で離すと」 | Ctrl＋選ばれている頂点を押して閾値以内で離すと、その頂点は選択から外れる | 消す:ソース | `js/core/InputTracker.js` `handleClick` |  |  |
| 06-191 | 20「押下の判定表は`Ctrl`で変えないため」 | 押下の判定表はCtrlで変えないため、離したclickで選択から外れる（図形側と同じ約束） | 消す:ソース | `js/core/InputTracker.js` `handleClick` |  |  |
| 06-192 | 20「REQどおりの正しいふるまい」 | 選択から外れるふるまいがREQどおりであるというREQへの参照 | 消す:経緯 |  |  |  |
| 06-193 | 20「ガード処理（押下で`Ctrl`を見て」 | ガード処理（押下でCtrlを見て分岐を変える・clickを抑止する等）を足さない | 消す:ソース | `js/core/InputTracker.js` `handleClick` |  |  |
| 06-194 | 20「閾値を超えて動かすと移動し、直後の」 | 閾値を超えて動かすと移動し、直後のclickは抑止されるので選択は変わらない | 消す:ソース | `js/core/InputTracker.js` `handleClick` |  |  |
| 06-195 | 21「拡大縮小・回転のドラッグなら中断して」 | cancelDraftOrClearSelectionの(1)：拡大縮小・回転のドラッグ中なら中断してtrue、それ以外のドラッグはfalse | 消す:ソース | `js/core/InputTracker.js` `cancelDraftOrClearSelection` |  |  |
| 06-196 | 21「（Phase 10-01。回転は」 | 拡大縮小・回転の中断を足したPhase番号 | 消す:経緯 |  |  |  |
| 06-197 | 21「は線を引いている途中なら開いたまま終える」 | DRAWINGは線を引いている途中なら開いたまま終える（finishDrawnLine。始点だけなら何も残らない） | 消す:ソース | `js/core/InputTracker.js` `cancelDraftOrClearSelection` |  |  |
| 06-198 | 21「直線・曲線以外のツール（弧・矩形・円）」 | 直線・曲線以外のツール（弧・矩形・円）は作成途中の図形を破棄する | 消す:ソース | `js/core/InputTracker.js` `cancelDraftOrClearSelection` |  |  |
| 06-199 | 21「）は従来どおり破棄、」 | 弧・矩形・円のツールは従来どおり破棄するという過去との比較 | 消す:経緯 |  |  |  |
| 06-200 | 21「頂点の選択が1つ以上あれば」 | 頂点の選択が1つ以上あればclearSelectedVertices()してtrue（図形の選択・頂点の表示は残す） | 消す:ソース | `js/core/InputTracker.js` `cancelDraftOrClearSelection` |  |  |
| 06-201 | 21「なければ選択モードまたは頂点の選択」 | なければ選択モードまたは頂点の選択モードのIDLEならsetSelectionByUser([])で全解除する | 消す:ソース | `js/core/InputTracker.js` `cancelDraftOrClearSelection` |  |  |
| 06-202 | 21「（Phase 11-03。選択集合も」 | 全解除で描き込む先も外す動きを足したPhase番号 | 消す:経緯 |  |  |  |
| 06-203 | 21「選択集合も描き込む先も無ければ」 | 選択集合も描き込む先も無ければfalseでpreventDefaultされない。選択が空になれば描き込む先も外れる | 消す:ソース | `js/core/InputTracker.js` `cancelDraftOrClearSelection` |  |  |
| 06-204 | 21「一覧の行のドラッグ中の`Esc`は」 | 一覧の行のドラッグ中のEscはmain.jsのcancelがitemListWiring.cancelRowDrag()で先に受け、InputTrackerは知らない | 消す:ソース | `js/main.js` `cancel`（コード） |  |  |
| 06-205 | 22「**変えていないもの**：」 | 変えていないものの見出し（過去との比較） | 消す:経緯 |  |  |  |
| 06-206 | 22「`#onLeftDragStart`・」 | #onLeftDragStart・#onLeftDragEndを変えていないという過去との比較 | 消す:経緯 |  |  |  |
| 06-207 | 22「受理条件が選択モードのまま」 | deleteSelectionの受理条件が選択モードのままという過去との比較 | 消す:経緯 |  |  |  |
| 06-208 | 22「頂点の選択モードでは`false`で」 | deleteSelectionは頂点の選択モードではfalseで図形は消えない | 消す:ソース | `js/core/InputTracker.js` `deleteSelection` |  |  |
| 06-209 | 22「Phase 12-01でも変えていない」 | Phase 12-01でも変えていないという過去との比較 | 消す:経緯 |  |  |  |
| 06-210 | 22「メニューの「削除」は別の公開メソッド」 | 頂点の選択でのDelete・メニューの「削除」は別の公開メソッドdeleteSelectionOrVerticesが点の削除へ振り分ける | 消す:ソース | `js/core/InputTracker.js` `deleteSelectionOrVertices` |  |  |
| 06-211 | 22「`selectAll()`・`abort」 | selectAll()・abortOngoingOperation()を変えていないという過去との比較 | 消す:経緯 |  |  |  |
| 06-212 | 22「切り替えのたびに選択集合を無条件で」 | setModeは切り替えのたびに選択集合を無条件でクリアする | 消す:ソース | `js/core/InputTracker.js` `setMode` |  |  |
| 06-213 | 22「頂点の選択は`VectorModel`の」 | 頂点の選択はVectorModelの落とし方で空になる | 消す:ソース | `js/core/VectorModel.js` `clearSelection` |  |  |
| 06-214 | 22「・`handleKeyDown`／」 | handleKeyDown・handleKeyUpを変えていないという過去との比較 | 消す:経緯 |  |  |  |
| 06-215 | 22「・`handleWheel`。」 | handleWheelを変えていないという過去との比較 | 消す:経緯 |  |  |  |
| 06-216 | 22「引数の型は`'select'」 | setModeの引数の型はselect・create・pan・vertex | 消す:ソース | `js/core/InputTracker.js` `setMode` |  |  |
| 06-217 | 22「Phase 08-02bで変えた。下の」 | 各メソッドを変えたPhase番号 | 消す:経緯 |  |  |  |
| 06-218 | 23「（Phase 08-02b。」 | 頂点のまとめ移動を足したPhase番号 | 消す:経緯 |  |  |  |
| 06-219 | 23「頂点のまとめ移動**（」 | 頂点の複数選択とまとめ移動を解釈する | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） |  |  |
| 06-220 | 24「動かす頂点それぞれの押下時の位置」 | #vertexDragOriginsはDRAGGING_HANDLEで動かす頂点それぞれの押下時の位置と頂点インデックス（アンカーを含む） | 消す:ソース | `js/core/InputTracker.js` `#vertexDragOrigins` |  |  |
| 06-221 | 24「押下の時点に1回だけ」 | #beginLeftDragが押下の時点に1回だけ組み立てる（選択に含まれていればその全体、いなければ押した1つだけ。アンカーは位置が得られなくても残す） | 消す:ソース | `js/core/InputTracker.js` `#vertexDragOrigins` |  |  |
| 06-222 | 24「は追従から押下時へ移った」 | 頂点インデックスの解決を追従から押下時へ移したという経緯 | 消す:経緯 |  |  |  |
| 06-223 | 24「追従のたびには求めない」 | 頂点インデックスの解決は追従のたびには求めない | 消す:ソース | `js/core/InputTracker.js` `#vertexDragOrigins` |  |  |
| 06-224 | 24「ドラッグ中に図形が入れ替わる経路は無い」 | ドラッグ中に図形が入れ替わる経路は無く、押下時に求めた頂点インデックスは追従で有効 | 移す:JSDoc | `js/core/InputTracker.js` `#vertexDragOrigins` |  |  |
| 06-225 | 24「寿命は`#unitSnapHand」 | #vertexDragOriginsの寿命は#unitSnapHandleOriginと同じ（#beginLeftDragで設定、#finishLeftDragで空配列に戻す） | 消す:ソース | `js/core/InputTracker.js` `#vertexDragOrigins` |  |  |
| 06-226 | 24「状態の所有者を分けるときは遷移のたびに」 | 状態の所有者を分けるときは遷移のたびに消す対応を崩さない | 移す:JSDoc | `js/core/InputTracker.js` `#vertexDragOrigins` |  |  |
| 06-227 | 24「ShapeId`はアンカーを指す」 | activeHandle・activeShapeIdはアンカーを指す | 消す:ソース | `js/core/InputTracker.js` `#beginLeftDrag`（コード） |  |  |
| 06-228 | 25「から探し（無ければ何もしない）」 | 追従はアンカーを#vertexDragOriginsから探し、無ければ何もしない | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate` |  |  |
| 06-229 | 25「Phase 12-03から、動かす」 | 吸い付きの照会を動かす点の数によらず行うようにしたPhase番号 | 消す:経緯 |  |  |  |
| 06-230 | 25「端点かによらず注入された補助の」 | 動かす点の数・端点かによらず補助のfindVertexDragSnapで吸い付きを照会し、Ctrlの間は照会せずnull | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate` |  |  |
| 06-231 | 25「吸い付けばその座標 → 吸い付かなければ」 | アンカーの行き先は、吸い付けばその座標、吸い付かなければ#unitSnapHandleOriginを基準に丸め、丸めない／位置が得られなければカーソル位置 | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate` |  |  |
| 06-232 | 25「結果は`#dragSnap`へ保持して」 | 吸い付きの結果は#dragSnapへ保持して#showSnapで表示する | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate` |  |  |
| 06-233 | 25「結果の種類は解釈しない」 | 吸い付きの結果の種類は解釈しない | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate` |  |  |
| 06-234 | 25「ほかの頂点には「アンカーの移動量」 | 座標の組はbuildVertexDragUpdatesが組み立て、ほかの頂点にはアンカーの移動量を各自の押下時の位置へ足した座標を渡す | 消す:ソース | `js/core/VertexDragRules.js` `buildVertexDragUpdates` |  |  |
| 06-235 | 25「Phase 12-03で`Input」 | 座標の組み立てをVertexDragRulesへ切り出したPhase番号 | 消す:経緯 |  |  |  |
| 06-236 | 25「アンカー自身には行き先そのものを渡し」 | アンカー自身には行き先そのものを渡し、足し算を通さない（origin+(target−origin)は浮動小数でtargetと厳密に一致しないため。崩さない） | 消す:ソース | `js/core/VertexDragRules.js` `buildVertexDragUpdates` |  |  |
| 06-237 | 25「結果を前半と完全に同じに保つ要」 | 頂点を1つだけ選んだときの結果を前半と同じに保つという過去との比較 | 消す:経緯 |  |  |  |
| 06-238 | 25「渡す（通知1回・取り消し1件）」 | { id, vertexIndex, x, y }の配列をmodel.updateVerticesへ1回で渡す（通知1回・取り消し1件） | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate` |  |  |
| 06-239 | 25「位置が得られないアンカーでは移動量0」 | 位置が得られないアンカーでは移動量0 | 消す:ソース | `js/core/VertexDragRules.js` `buildVertexDragUpdates` |  |  |
| 06-240 | 25「アンカーだけがカーソルへ追従する退避」 | 位置が得られないアンカーはカーソルへ追従する退避で、通常は通らない | 移す:JSDoc | `js/core/InputTracker.js` `#applyLeftDragUpdate` |  |  |
| 06-241 | 26「が**1つだけのときに限る**」 | 端点の解決（resolveDragEndpoint）は#vertexDragOriginsが1つだけのときに限る | 消す:ソース | `js/core/InputTracker.js` `#beginLeftDrag` |  |  |
| 06-242 | 26「2つ以上を動かすときは」 | 2つ以上を動かすときは#dragEndpointがnullのままで、結合する吸い付きは起きない | 消す:ソース | `js/core/InputTracker.js` `#beginLeftDrag` |  |  |
| 06-243 | 26「は結合する吸い付きのためだけに使い」 | #dragEndpointは結合する吸い付きのためだけに使う | 消す:ソース | `js/core/InputTracker.js` `#dragEndpoint` |  |  |
| 06-244 | 26「吸い付くだけ（頂点への吸い付き。」 | 吸い付くだけ（頂点への吸い付き。結合しない）は点の数によらず押した点（アンカー）について働く | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate` |  |  |
| 06-245 | 26「吸い付かなかったときだけ働く」 | スナップの丸めは吸い付かなかったときだけ働く | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate` |  |  |
| 06-246 | 27「矩形の正規化（この1か所のみ）の後」 | 頂点の選択モードの範囲選択の確定：矩形の正規化の後、collectVertexHandlesInRectで頂点の組を集め、選択矩形を破棄してresolveVertexMarqueeSelectionの結果を反映して終わる | 消す:ソース | `js/core/InputTracker.js` `#commitMarquee` |  |  |
| 06-247 | 27「を呼ばず、図形の選択を変えない」 | 頂点の選択モードの範囲選択はintersectsRect・resolveMarqueeSelectionを呼ばず、図形の選択を変えない | 消す:ソース | `js/core/InputTracker.js` `#commitMarquee` |  |  |
| 06-248 | 27「通知は選択矩形の破棄と頂点の選択の変更で」 | 通知は選択矩形の破棄と頂点の選択の変更で最大2回 | 消す:ソース | `js/core/InputTracker.js` `#commitMarquee` |  |  |
| 06-249 | 28「`model`へ受け渡すだけの非公開」 | #applyVertexSelectionChangeはVertexSelectionChangeをmodelへ受け渡すだけ（null＝何もしない・clear・set。判定を持たない） | 消す:ソース | `js/core/InputTracker.js` `#applyVertexSelectionChange` |  |  |
| 06-250 | 29「（Phase 10-01。」 | 外枠のハンドルでの拡大縮小を足したPhase番号 | 消す:経緯 |  |  |  |
| 06-251 | 29「は判定・計算を持たず、規則の呼び出し」 | 拡大縮小でInputTrackerは判定・計算を持たず、規則の呼び出し・控えの保持・replaceShapesKeepingIdsへの受け渡し・確定と中断の後始末だけを持つ | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） |  |  |
| 06-252 | 30「入力状態`SCALING_SELEC」 | 入力状態SCALING_SELECTIONの値の定義 | 消す:ソース | `js/core/InputModes.js` `InputState` |  |  |
| 06-253 | 30「に載せない理由は、端点への吸い付き」 | 拡大縮小をDRAGGING_HANDLEに載せない理由は、端点への吸い付き・moveのカーソル・#vertexDragOriginsの枝と混ざるため | 移す:JSDoc | `js/core/InputModes.js` `InputState` |  |  |
| 06-254 | 30「（`beginEdit`の対象）」 | #isLeftDragState・#onLeftDragStart・#applyLeftDragUpdate・#onLeftDragCancelがSCALING_SELECTIONを扱う | 消す:ソース | `js/core/InputTracker.js` `#isLeftDragState`・`#onLeftDragStart`・`#applyLeftDragUpdate`・`#onLeftDragCancel`（コード） |  |  |
| 06-255 | 30「（Phase 10-02でこの4か所は」 | この4か所が回転も扱うようにしたPhase番号 | 消す:経緯 |  |  |  |
| 06-256 | 30「の一覧への所属で判定する」 | isScalingSelectionはCANCELABLE_DRAG_STATESの一覧への所属で判定する | 消す:ソース | `js/core/InputTracker.js` `isScalingSelection` |  |  |
| 06-257 | 30「との比較をやめ、`CANCEL」 | isScalingSelectionがSCALING_SELECTIONとの比較をやめたという過去との比較 | 消す:経緯 |  |  |  |
| 06-258 | 30「#moveOrigin`等は`null`」 | #beginLeftDragでは#moveOrigin等はnullのまま・#vertexDragOriginsは空のまま | 消す:ソース | `js/core/InputTracker.js` `#beginLeftDrag` |  |  |
| 06-259 | 31「`handle`＝引いているハンドル名」 | #scaleDragは{ handle, bounds, originals, lastScale }（引いているハンドル名・押下時の外枠・押下時の図形のインスタンス・直前の倍率） | 消す:ソース | `js/core/InputTracker.js` `#scaleDrag` |  |  |
| 06-260 | 31「Phase 11-05）のインス」 | 控える図形を変えられる図形にしたPhase番号 | 消す:経緯 |  |  |  |
| 06-261 | 31「beginLeftDrag`の前に設定し」 | #beginScaleSelectionが#beginLeftDragの前に設定し（カーソルのため）、開始できなければnullへ戻し、#finishLeftDragで必ずnullにする | 消す:ソース | `js/core/InputTracker.js` `#beginScaleSelection` |  |  |
| 06-262 | 31「寿命は`SCALING_SELECTIO」 | #scaleDragの寿命はSCALING_SELECTIONと同じ | 消す:ソース | `js/core/InputTracker.js` `#scaleDrag` |  |  |
| 06-263 | 31「状態の所有者を分けるときは遷移のたびに」 | 状態の所有者を分けるときは遷移のたびに消す対応を崩さない | 移す:JSDoc | `js/core/InputTracker.js` `#scaleDrag` |  |  |
| 06-264 | 31「`Alt`は複製ではなく中心固定」 | #duplicateOnMoveは立てない（Altは複製ではなく中心固定） | 消す:ソース | `js/core/InputTracker.js` `#beginScaleSelection` |  |  |
| 06-265 | 32「へ渡すだけ。選択モード以外は」 | #findScaleHandleは#collectCurrentScaleFrameの結果をhitTestScaleHandleへ渡すだけ。選択モード以外は規則がnullを返す | 消す:ソース | `js/core/InputTracker.js` `#findScaleHandle`・`#collectCurrentScaleFrame` |  |  |
| 06-266 | 32「はPhase 10-02で切り出して」 | #collectCurrentScaleFrameを切り出したPhase番号 | 消す:経緯 |  |  |  |
| 06-267 | 32「RotationZone`と共用する」 | #collectCurrentScaleFrameは#findRotationZoneと共用する | 消す:ソース | `js/core/InputTracker.js` `#collectCurrentScaleFrame` |  |  |
| 06-268 | 32「共用する。結果は同じ）」 | 共用しても結果は同じという過去との比較 | 消す:経緯 |  |  |  |
| 06-269 | 32「の第2引数へ渡し（ホバー」 | handleMouseMoveは外枠のハンドル名を#updateCursorの第2引数へ渡す | 消す:ソース | `js/core/InputTracker.js` `handleMouseMove` |  |  |
| 06-270 | 32「ホバーの強調は外枠のハンドルの下でも」 | ホバーの強調は外枠のハンドルの下でも出る | 消す:ソース | `js/core/InputTracker.js` `handleMouseMove` |  |  |
| 06-271 | 32「ハンドルの下でも今のまま」 | ホバーの強調が外枠のハンドルの下でも今のままという過去との比較 | 消す:経緯 |  |  |  |
| 06-272 | 32「の第3引数へ渡して`scale」 | handleMouseDownは外枠のハンドル名をresolvePressActionの第3引数へ渡し、scaleSelectionなら#beginScaleSelectionを呼ぶ | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown` |  |  |
| 06-273 | 32「は`null`でなければ何もしない」 | handleClickは外枠のハンドルの上なら何もしない（押して閾値以内で離した・Ctrl+クリックでも選択を変えない） | 消す:ソース | `js/core/InputTracker.js` `handleClick` |  |  |
| 06-274 | 32「があれば引いているハンドル（」 | #updateCursorは#scaleDragがあれば引いているハンドルを必ず渡す（nullのままだとSCALING_SELECTIONで当たり分類の枝へ落ちるため） | 消す:ソース | `js/core/InputTracker.js` `#updateCursor` |  |  |
| 06-275 | 32「第3引数はPhase 10-02」 | #updateCursorへ第3引数を足したPhase番号 | 消す:経緯 |  |  |  |
| 06-276 | 33「丸めていないカーソル位置」 | 拡大縮小の追従は、丸めていないカーソル位置・Shift・Alt・刻み・直前の倍率をcomputeBoundsScaleへ渡し、lastScaleを更新してtoScaleTransformを当てる | 消す:ソース | `js/core/InputTracker.js` `#applyScaleUpdate` |  |  |
| 06-277 | 33「差し替えはPhase 10-02から」 | 差し替えを#replaceWithTransformedへ切り出したPhase番号 | 消す:経緯 |  |  |  |
| 06-278 | 33「に切り出して回転と共用する」 | #replaceWithTransformedは押下時の各図形にcreateTransformedで変換を当て、replaceShapesKeepingIdsで1回で差し替える（拡大縮小・回転で共用） | 消す:ソース | `js/core/InputTracker.js` `#replaceWithTransformed` |  |  |
| 06-279 | 33「回転と共用する。結果は同じ）」 | 切り出しても結果は同じという過去との比較 | 消す:経緯 |  |  |  |
| 06-280 | 33「毎回求めるため誤差がたまらない」 | 引き始めの図形から毎回求めるため誤差がたまらない | 消す:ソース | `js/core/InputTracker.js` `#replaceWithTransformed` |  |  |
| 06-281 | 33「追従のたびのイベント（`mouse」 | Shift・Alt・Ctrlは追従のたびのイベント（mousemove・ドラッグ中のwheel）で読む | 消す:ソース | `js/core/InputTracker.js` `#applyScaleUpdate` |  |  |
| 06-282 | 34「閾値超過で`beginEdit`」 | 閾値超過でbeginEdit、離すと#finishLeftDragのcommitEditで1件 | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragStart`・`#finishLeftDrag` |  |  |
| 06-283 | 34「が閾値超過で`#isEditOpen`」 | 中断では、#onLeftDragCancelが閾値超過で#isEditOpenならoriginalsをreplaceShapesKeepingIdsで戻してから#finishLeftDragする | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragCancel` |  |  |
| 06-284 | 34「（Phase 10-02から非公開の」 | 戻す処理を#restoreOriginalsへ切り出したPhase番号 | 消す:経緯 |  |  |  |
| 06-285 | 34「`#restoreOriginals(」 | #restoreOriginalsは控えのインスタンスを同じidの位置へ戻す（拡大縮小・回転で共用） | 消す:ソース | `js/core/InputTracker.js` `#restoreOriginals` |  |  |
| 06-286 | 34「は前後が同じで記録しない」 | 中断で戻した後のcommitEditは前後が同じで記録しない | 消す:ソース | `js/core/InputTracker.js` `#finishLeftDrag` |  |  |
| 06-287 | 34「閾値以前は何も変えていないため戻さない」 | 閾値以前は何も変えていないため戻さない | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragCancel` |  |  |
| 06-288 | 34「中断で引き始めの形に戻るのは」 | 中断で引き始めの形に戻るのは拡大縮小・回転だけで、ほかの左ドラッグは反映済みの変化が残って1件記録される | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragCancel` |  |  |
| 06-289 | 35「`CANCELABLE_DRAG_ST」 | isScalingSelectionはCANCELABLE_DRAG_STATESへの所属で判定する（SCALING_SELECTION・ROTATING_SELECTION。押下から離す・中断まで。閾値以前を含む） | 消す:ソース | `js/core/InputTracker.js` `isScalingSelection` |  |  |
| 06-290 | 35「名前は拡大縮小の時代のまま、意味を」 | isScalingSelectionの名前は拡大縮小の時代のままで意味を広げたという過去との比較 | 消す:経緯 |  |  |  |
| 06-291 | 35「Phase 10-02）。「」 | isScalingSelectionの意味を広げたPhase番号 | 消す:経緯 |  |  |  |
| 06-292 | 35「の判定の**唯一の箇所**で、」 | isScalingSelectionは「Escで中断できるドラッグか」の判定の唯一の箇所で、main.jsがisCancelableDragとして注入し、cancelDraftOrClearSelectionの(1)も使う | 消す:ソース | `js/core/InputTracker.js` `isScalingSelection` |  |  |
| 06-293 | 35「キャンバスのドラッグについてだけの照会で」 | キャンバスのドラッグについてだけの照会で、main.jsのisCancelableDragの式には一覧の行のドラッグの照会が並ぶ | 消す:ソース | `js/core/InputTracker.js` `isScalingSelection` |  |  |
| 06-294 | 35「Phase 11-03。`InputTr」 | 一覧の行のドラッグの照会を足したPhase番号 | 消す:経緯 |  |  |  |
| 06-295 | 35「は一覧の行のドラッグを知らない」 | InputTrackerは一覧の行のドラッグを知らない | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） |  |  |
| 06-296 | 36「が真なら`this.#drag」 | 拡大縮小・回転のドラッグ中でisScalingSelection()が真ならDragTracker.cancel({ suppressClick: true })でtrue。中断の後に左ボタンを離したときのclickを1回抑止する | 消す:ソース | `js/core/InputTracker.js` `cancelDraftOrClearSelection` |  |  |
| 06-297 | 36「Phase 10-02で回転を加えた」 | (1)に回転を加えたPhase番号 | 消す:経緯 |  |  |  |
| 06-298 | 36「それ以外のドラッグ（パン・本体・ハンドル」 | それ以外のドラッグ（パン・本体・ハンドル・範囲選択）は何もせずfalse | 消す:ソース | `js/core/InputTracker.js` `cancelDraftOrClearSelection` |  |  |
| 06-299 | 36「）は今のまま何もせず`false`」 | それ以外のドラッグは今のまま何もしないという過去との比較 | 消す:経緯 |  |  |  |
| 06-300 | 37「（Phase 10-02。」 | 外枠の角の外側での回転を足したPhase番号 | 消す:経緯 |  |  |  |
| 06-301 | 37「外枠の表示用の控えの照会だけを持つ」 | 回転でInputTrackerは判定・計算を持たず、規則の呼び出し・控えの保持・replaceShapesKeepingIdsへの受け渡し・確定と中断の後始末・回している間の外枠の表示用の控えの照会だけを持つ | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） |  |  |
| 06-302 | 38「入力状態`ROTATING_SELEC」 | 入力状態ROTATING_SELECTIONの値の定義 | 消す:ソース | `js/core/InputModes.js` `InputState` |  |  |
| 06-303 | 38「の控えを広げると、カーソルの判定」 | 回転をSCALING_SELECTIONの控えを広げずに別の状態にした理由は、カーソルの判定・倍率の計算と混ざるため | 移す:JSDoc | `js/core/InputModes.js` `InputState` |  |  |
| 06-304 | 38「・`#onLeftDragEnd`・」 | #isLeftDragState・#onLeftDragStart・#applyLeftDragUpdate・#onLeftDragEnd・#onLeftDragCancelがROTATING_SELECTIONを扱う | 消す:ソース | `js/core/InputTracker.js` `#isLeftDragState`・`#onLeftDragStart`・`#applyLeftDragUpdate`・`#onLeftDragEnd`・`#onLeftDragCancel`（コード） |  |  |
| 06-305 | 38「#moveOrigin`等は`null`」 | #beginLeftDragでは#moveOrigin等はnullのまま・#vertexDragOriginsは空のまま | 消す:ソース | `js/core/InputTracker.js` `#beginLeftDrag` |  |  |
| 06-306 | 39「`corner`＝押した角の名前」 | #rotateDragは{ corner, frame, center, origin, originals, rawAngle, angle }（押した角・押下時の外枠・回転の中心・押した位置・押下時の図形のインスタンス・直前の丸めない角度・直前に当てた角度） | 消す:ソース | `js/core/InputTracker.js` `#rotateDrag` |  |  |
| 06-307 | 39「＝引き始めの外枠の上の基準点」 | 回転の中心は引き始めの外枠の上の基準点（computeRotationCenterへ外枠と基準点を渡して求める） | 消す:ソース | `js/core/InputTracker.js` `#beginRotateSelection` |  |  |
| 06-308 | 39「10-03）、`origin`」 | 回転の中心を基準点にしたPhase番号 | 消す:経緯 |  |  |  |
| 06-309 | 39「Phase 11-05）のインス」 | 控える図形を変えられる図形にしたPhase番号 | 消す:経緯 |  |  |  |
| 06-310 | 39「beginLeftDrag`の前に設定し」 | #beginRotateSelectionが#beginLeftDragの前に設定し（カーソルのため）、開始できなければnullへ戻し、#finishLeftDragで必ずnullにする | 消す:ソース | `js/core/InputTracker.js` `#beginRotateSelection` |  |  |
| 06-311 | 39「寿命は`ROTATING_SELEC」 | #rotateDragの寿命はROTATING_SELECTIONと同じ | 消す:ソース | `js/core/InputTracker.js` `#rotateDrag` |  |  |
| 06-312 | 39「状態の所有者を分けるときは遷移のたびに」 | 状態の所有者を分けるときは遷移のたびに消す対応を崩さない | 移す:JSDoc | `js/core/InputTracker.js` `#rotateDrag` |  |  |
| 06-313 | 39「**`Alt`・`Ctrl`は見ない**」 | #duplicateOnMoveは立てず、Alt・Ctrlは見ない（複製しない・回転にスナップを当てない） | 消す:ソース | `js/core/InputTracker.js` `#beginRotateSelection` |  |  |
| 06-314 | 40「へ渡し、当たれば`{ corner」 | #findRotationZoneは#collectCurrentScaleFrameの結果をhitTestRotationZoneへ渡し、当たれば{ corner, frame }、なければnull | 消す:ソース | `js/core/InputTracker.js` `#findRotationZone` |  |  |
| 06-315 | 40「外枠のハンドルに当たっていないときだけ」 | handleMouseMoveは外枠のハンドルに当たっていないときだけ回転の角を#updateCursorの第3引数へ渡す | 消す:ソース | `js/core/InputTracker.js` `handleMouseMove`（コード） |  |  |
| 06-316 | 40「ホバーの強調は回転の範囲の上でも」 | ホバーの強調は回転の範囲の上でも出る | 消す:ソース | `js/core/InputTracker.js` `handleMouseMove` |  |  |
| 06-317 | 40「回転の範囲の上でも今のまま」 | ホバーの強調が回転の範囲の上でも今のままという過去との比較 | 消す:経緯 |  |  |  |
| 06-318 | 40「は`scaleHit`が無ければ」 | handleMouseDownはscaleHitが無ければ#findRotationZoneを求めてresolvePressActionの第4引数へ渡し、rotateSelectionなら#beginRotateSelectionを呼ぶ | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown` |  |  |
| 06-319 | 40「`handleClick`は変えていない」 | handleClickを変えていないという過去との比較 | 消す:経緯 |  |  |  |
| 06-320 | 40「押して閾値以内で離したときは」 | 押して閾値以内で離したときは今のクリックと同じ通常処理になる | 消す:ソース | `js/core/InputTracker.js` `handleClick` |  |  |
| 06-321 | 40「回転は始まらず`#isEditO」 | 閾値以内で離したときは回転は始まらず#isEditOpenが偽のため確定の処理も走らない | 移す:JSDoc | `js/core/InputTracker.js` `handleClick` |  |  |
| 06-322 | 40「があれば押した角（`#rotate」 | #updateCursorは#rotateDragがあれば押した角を必ず渡す（nullのままだとROTATING_SELECTIONで当たり分類の枝へ落ちるため） | 消す:ソース | `js/core/InputTracker.js` `#updateCursor` |  |  |
| 06-323 | 41「・`angle`）を先に更新」 | 回転の追従は、computeRotationAngleで角度を求め、控え（rawAngle・angle）を先に更新（描画がgetRotationDragViewで新しい角度を読むため）してからtoRotationTransformを当てる | 消す:ソース | `js/core/InputTracker.js` `#applyRotateUpdate` |  |  |
| 06-324 | 41「へ1回で渡す。通知1回。引き始め」 | 各createTransformedをreplaceShapesKeepingIdsへ1回で渡す（通知1回。引き始めの図形から毎回求めるため誤差がたまらない） | 消す:ソース | `js/core/InputTracker.js` `#replaceWithTransformed` |  |  |
| 06-325 | 41「は追従のたびのイベント（」 | Shiftは追従のたびのイベント（mousemove・ドラッグ中のwheel）のshiftKeyで読む | 消す:ソース | `js/core/InputTracker.js` `#applyRotateUpdate` |  |  |
| 06-326 | 41「押した・離しただけでは切り替わらない」 | Shiftは押した・離しただけでは切り替わらず、次の追従で反映される | 移す:JSDoc | `js/core/InputTracker.js` `#applyRotateUpdate` |  |  |
| 06-327 | 41「`Alt`・`Ctrl`は読まない。座標」 | Alt・Ctrlは読まず、座標のスナップ（getUnitSnapStep）は使わない | 消す:ソース | `js/core/InputTracker.js` `#applyRotateUpdate` |  |  |
| 06-328 | 42「閾値超過で`beginEdit`、離す」 | 閾値超過でbeginEdit、離すと#finishLeftDragのcommitEditで1件（取り消し1回で回す前に戻る） | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragStart`・`#finishLeftDrag` |  |  |
| 06-329 | 42「かつ`#rotateDrag`ありなら、」 | #onLeftDragEndはROTATING_SELECTIONで#isEditOpenかつ#rotateDragありなら、#rotateDragをnullにしてから今の図形のうち控えと同じidのインスタンスそのものをreplaceShapesKeepingIdsへ渡して1回通知する | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragEnd` |  |  |
| 06-330 | 42「控えを消した後の通知なので」 | 控えを消した後の通知なので、マウスを動かさなくても傾いた外枠が縦横の外枠に戻る（図形・作業データは変わらない） | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragEnd` |  |  |
| 06-331 | 42「に無いものは飛ばす。図形が1つも」 | originalsと同じidの図形がmodel.getShapes()に無いものは飛ばす | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragEnd`（コード） |  |  |
| 06-332 | 42「図形が1つも残っていなければ空配列で呼ぶ」 | 図形が1つも残っていなければ空配列で呼び、その場合の通知の有無はVectorModelの約束に従う（0件なら通知しない） | 消す:ソース | `js/core/VectorModel.js` `replaceShapesKeepingIds` |  |  |
| 06-333 | 42「で引き始めのインスタンスへ戻す」 | #onLeftDragCancelは同条件で#rotateDragをnullにしてから#restoreOriginalsで引き始めのインスタンスへ戻す（commitEditは前後が同じで記録しない。拡大縮小の戻しも同じ） | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragCancel` |  |  |
| 06-334 | 42「閾値以前は何も変えていないため戻さない」 | 閾値以前は何も変えていないため戻さない | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragCancel` |  |  |
| 06-335 | 42「中断で引き始めの形に戻るのは拡大縮小」 | 中断で引き始めの形に戻るのは拡大縮小・回転だけ | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragCancel` |  |  |
| 06-336 | 43「ありのときだけ`{ frame」 | getRotationDragViewはROTATING_SELECTIONかつ#isEditOpen（閾値超過後）かつ#rotateDragありのときだけ{ frame, center（写し）, angle }を返し、それ以外はnull | 消す:ソース | `js/core/InputTracker.js` `getRotationDragView` |  |  |
| 06-337 | 43「`renderCurrentState`」 | main.jsのrenderCurrentStateがRotationRules.resolveDisplayedScaleFrameへ渡して回した外枠を作る | 消す:ソース | `js/core/InputTracker.js` `getRotationDragView` |  |  |
| 06-338 | 43「保存・履歴・`VectorModel」 | 回している間の控えは保存・履歴・VectorModelに持たせず、InputTrackerのドラッグ中だけ | 移す:JSDoc | `js/core/InputTracker.js` `getRotationDragView` |  |  |
| 06-339 | 8「従来の`deleteSelection」 | 線を引いている途中でなければ進む先を従来の削除（deleteSelection）と呼ぶ過去との比較 | 消す:経緯 |  |  |  |
| 06-340 | 12「後という順は変えない）」 | #resetSnapState()の位置・commitEdit()の後という順を変えないという過去との比較 | 消す:経緯 |  |  |  |
