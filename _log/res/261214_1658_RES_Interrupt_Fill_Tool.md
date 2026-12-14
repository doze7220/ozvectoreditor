# RES: 作業計画・作業レポート (Interrupt) : 塗りつぶしツール（図形をクリックして今の塗り・今の線で塗る・線の色を変える・拾う。今の塗りにグラデーションを持たせる）
* 参照元REQ: `./_log/req/261214_1640_REQ_Interrupt_Fill_Tool.md`

## 1. 作業目的
Graphite の塗りつぶしツールを手本に、左のツールバー（スポイトの次・グラデーションの前。仮のアイコン `🪣`・`title`「塗りつぶし (F)」）とキー `F` で選べる塗りつぶしツールを足す。
*   図形をクリックすると今の塗り（`VectorModel` の直前に使った値の塗り）でその図形を塗る（単色・グラデーション・塗りなし）。`Shift`＋クリックで線の有無と色を今の線にする。`Alt`＋クリックでその図形の塗りを今の塗りに拾い、`Shift`＋`Alt`＋クリックで線の有無と色を今の線に拾う。
*   当たりは選択のツールの本体の当たりと同じ決め方（輪郭・塗った内側・複合パスの塗られた所・切り抜きで見えている所）で、手前から最初に見えている図形。選んでいる図形を優先せず、隠れた図形は素通りし、最初に当たったのがロックされた図形なら何もしない。複合パスの中は一番下の図形を変える。
*   塗っても拾っても選択は変えない。持ち替えで選択を保つ（どのツールから塗りつぶしツールへも、塗りつぶしツールから選択・頂点の選択へも）。塗る・線を変えるクリック1回が取り消し1件、拾うクリックは履歴に積まない。
*   あわせて、今の塗りがグラデーション（種類と2色。座標は持たない）を持てるようにする。何も選んでいないときも塗りの設定で単色・線形・円形と2色を選べ、選んだ図形の塗りの種類・グラデーションの色の変更・スポイトの取り込みも今の塗りに覚える。次に描く塗りの付く図形にも、描き終えた時点でその図形の初めの向き・範囲で付く。
*   作業データ・書き出し（`js/io/`）は変えない。今の塗りは保存しない。

## 2. アーキテクチャ設計
### 最初に決めること：塗りつぶしツールを操作モード `OperationMode.FILL`（値 `'fill'`）にする
*   スポイトが操作モードでないのは、操作モードを切り替えると選択が外れ、取り込んだスタイルを選択中の図形へ当てられないため（`StyleEyedropper` の「待ち受けを操作モードにしない理由」）。本REQでは持ち替えで選択を保つ決まりを `SelectionKeepRules` に足すので、この理由は当たらない。
*   待ち受けにすると選択モードのまま動くため、選択モードの押下（範囲選択・本体ドラッグ・外枠のハンドル・回転）・クリックの選択・外枠の表示（`ScaleHandleRules.collectScaleFrame` は選択モードで外枠を出す。本REQは外枠を出さない）・カーソルのすべてに「塗りつぶしの待ち受け中」の例外が要る。操作モードにすれば、グラデーション・下絵と同じく、`ToolRules`・`OptionBarGroupRules`・`CursorShapeRules`・`InputTracker` のモードの分岐に1つ足す形で済み、外枠・頂点のハンドル・回転の範囲・グラデーションのハンドルは今の規則（モードで出す・出さないを決める）のまま出ない。
*   ツールの識別子は操作モードの値と同じ `'fill'`（`ToolRules` 先頭の「新しいツールの足し方」の形。グラデーション・下絵と同じ）。`TOOL_IDS` の並びはスポイトの次・グラデーションの前。

### 要件1: ツールとキー
*   `js/core/InputModes.js`：`OperationMode` に `FILL: 'fill'` を足す（JSDoc に塗りつぶしツールのモードの説明。グラデーションのモードと同じく選択集合に働く操作は働く）。`InputTracker.setMode` の受理は `OperationMode` の値を正とするので、受理の分岐を書き足さない。
*   `js/core/ToolRules.js`：`TOOL_IDS` を `[SELECT, VERTEX, PAN, EYEDROPPER_TOOL_ID, FILL, GRADIENT, UNDERLAY, ...SHAPE_TYPES]` にし、`resolveActiveTool` に `FILL → 'fill'` を足す（JSDoc の識別子の約束・図形種別に足さない名前に `'fill'`・`#tool-fill`）。
*   `js/core/OptionBarGroupRules.js`：`GROUPS_BY_TOOL` に `[OperationMode.FILL]: ['style']` を足す。
*   `js/core/KeyboardShortcuts.js`：`{ codes: ['KeyF'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, action: 'setMode', arg: OperationMode.FILL }` を足し、`SHORTCUT_BINDINGS` の直前の JSDoc に「KeyFはF単体のみ（ctrl: false・FORBIDDEN。塗りつぶしツールのモードへの切り替え）。Ctrl+F（ブラウザの検索）・Shift+Fは一致しない」を足す。`main.js` の注入 `setMode` は `selectModeTool(mode)` で、左のツールバーの `toolActions` も `selectModeTool(OperationMode.FILL)` にするので同じ経路になる。
*   `js/core/CursorShapeRules.js`：(0a)(0b) の後、図形作成モードと同じ所で `FILL → 'crosshair'`（判定の JSDoc を直す）。
*   `index.html`：`#left-toolbar` の1つ目の `.tool-palette-group` の `#tool-eyedropper` の次に `<button type="button" id="tool-fill" class="tool-btn icon-btn" title="塗りつぶし (F)">🪣</button>`。`.tool-palette-group` の直前の CSS のコメントの並びにも「塗りつぶし」を足す。
*   `MenuItemRules`（メニューに `F` の項目は無い）・`AltKeyGuard`（`Alt` の単独押下だけを抑える。`Alt`＋クリックは妨げない）・`ToolPalette`（識別子の一覧を受け取るだけ）は変えない。

### 要件2: 選択の持ち替えと、選択集合に働く操作
*   `js/core/SelectionKeepRules.js` の `keepsSelectionOnModeChange`：判定の先頭に「`toMode` が `FILL` → `true`」「`fromMode` が `FILL` → `toMode` が `SELECT`・`VERTEX` なら `true`、それ以外 `false`」を足す（今の行1・行2はその後）。保つときの頂点の選択の扱いは今の `InputTracker.setMode`（頂点の選択だけを空にする）のまま。
*   グラデーションのモードで働く選択集合の操作を、塗りつぶしツールのモードでも働かせる（モードの一覧に `FILL` を足すだけ）：
    *   `js/core/GroupCommandRules.js`：`canEditGroups`・`resolveFolderButtonAction` の `group` の行（フォルダにまとめる・解除）。
    *   `js/core/NudgeTargetRules.js`：`resolveNudgeTarget` の図形の組の行（矢印キー。同じ関数を読む反転・位置の入力・頂点の対象の規則も同じになる）。
    *   `js/core/InputTracker.js`：`canDeleteSelection`（削除）・`cancelDraftOrClearSelection` の(4)（`Esc` で選択を外す）。
    *   `js/main.js`：`SnapshotAdapter` の `shouldRestoreSelection`（取り消し・やり直しで選択集合を戻す）。
    *   コピー・切り取り・貼り付け・複製・重なり順・オプションバーでのスタイルの変更は操作モードを見ないので変えない（貼り付け・全選択・スポイトは今どおり選択モードへ切り替えてから働き、`FILL → SELECT` は選択を保つ）。一覧の行の押下（`ItemListRules`）はグラデーションのモードと同じ（何もしない）のまま変えない。
*   外枠・外枠のハンドル・回転の範囲・頂点のハンドル・ヒゲ・グラデーションのハンドルは、今の規則（`ScaleHandleRules`・`VertexHandleRules`・`BezierHandleRules`・`GradientToolRules`）がモードで決めるので、塗りつぶしツールの間は出ない（変えない）。
*   `js/edit/StyleEyedropper.js` の「待ち受けを操作モードにしない理由」の JSDoc（「setModeが選択を保つのはペン…からだけ」）を今の決まりに合わせて直す（ふるまいは変えない）。

### 要件3・4: 塗る・線を変える・拾う（押下・クリック・ホバー）
*   **当たり（`js/core/PointHitRules.js` に `findFillToolHit` を足す）**：`findFillToolHit(shapes, editableShapes, x, y, tolerance, includeFill = true, compoundPaths = [], clipLayers = [])` → `{bodyId, targetId} | null`。
    *   `shapes` は見えている図形（`model.getVisibleShapes()`。ロックされた図形を含み、隠れた図形を含まない）、`editableShapes` は変えられる図形（`model.getEditableShapes()`）。
    *   今の非公開の `findBodyHit(shapes, () => false, …)` で手前から最初に当たる図形を求める（選択集合を優先しない。輪郭・塗った内側・複合パスの塗られた所・切り抜きで見えている所の計算は今のもの。新しく書かない）。
    *   当たらなければ `null`。当たった図形が効いている複合パスの中なら、その複合パスの `baseEditable` が真のとき `{bodyId: 当たった図形, targetId: 一番下の図形（compound.shapes[0]）のid}`、偽なら `null`（中のほかの図形のロックは見ない）。複合パスの外なら、`editableShapes` に入っていれば `{bodyId, targetId: bodyId}`、入っていなければ（ロック）`null`。
    *   `bodyId` はホバーの強調（選択のツールで複合パスの中の図形にカーソルを置いたときと同じく、当たった図形）、`targetId` は塗る・変える・拾う先。
*   **クリックで何をするか（新しいファイル `js/core/FillToolRules.js`）**：`resolveFillClickAction(shiftKey, altKey)` → `{type: 'paintFill'|'paintStroke'|'pickFill'|'pickStroke'}`（修飾なし＝塗る、`Shift`＝線を変える、`Alt`＝塗りを拾う、`Shift`＋`Alt`＝線を拾う。`true` のときだけ真として扱う。`Ctrl` は受け取らない）。何も import しない状態を持たない規則。`PressActionRules` は押下の表、`PointHitRules` は当たりの分類が責務なので、クリックの修飾キーの表は別のファイルに置く。
*   **`js/core/InputTracker.js`**（判定は規則へ、実体は注入された補助へ渡すだけ）：
    *   `handleMouseMove`：IDLE かつ `FILL` なら、`#findFillToolHit(point)`（`findFillToolHit` に `getVisibleShapes()`・`getEditableShapes()`・許容誤差・`!#isFillHitExcluded()`・`getCompoundPaths()`・`getClipLayers()` を渡すだけ）の結果が `null` でなければ `setHovered(bodyId)`、`null` なら `clearHovered()`、カーソルを再評価して終わる。
    *   `handleMouseDown`：IDLE かつ `FILL` の左ボタンの押下（`Space`・中ボタン・キャンバス移動のパンは今のとおり先に判定される）は、`DragTracker` のセッション（`threshold: DRAG_START_THRESHOLD`・`suppressClick: 'whenMoved'`。コールバックは何もしない）だけを始め、状態は変えない（ペンの押したまま引く押下 `#beginPenPress` と同じ形）。閾値を超えて引いた後の click は抑止され、何も塗られない（範囲選択にもならない）。
    *   `handleClick`：IDLE かつ `FILL` なら、クリック位置の `#findFillToolHit` が `null` なら何もしない。そうでなければ `resolveFillClickAction(event.shiftKey, event.altKey)` の種類に応じて、注入された補助の `paintFill`・`paintStroke`・`pickFill`・`pickStroke` のどれかへ `targetId` を渡す。選択は変えない。`Ctrl` は見ない。
    *   `InputAssist` に `paintFill`・`paintStroke`・`pickFill`・`pickStroke`（`(shapeId) => boolean`。既定は何もせず `false`）と `applyNewShapeFillGradient`（`(shapeId) => void`。既定は何もしない。要件5）を足す。
*   **実体（`js/edit/ShapeStyleEditor.js`）**：`paintFill(shapeId)`・`paintStroke(shapeId)`・`pickFill(shapeId)`・`pickStroke(shapeId)` を足す。どれも冒頭でカラーピッカーの開いた記録を暗黙に確定し、`shapeId` の図形を `model.getEditableShapes()` から探し（無ければ何もせず `false`）、`resolveStyleTargets([図形], getCompoundPaths())` で反映先へ読み替える（一番下の図形・ふつうの図形はそのまま）。
    *   `paintFill`：今の塗りから当てる値を作り（塗りなし＝`{fillColor: null}`、単色＝`{fillColor: 色, fillGradient: null}`、グラデーション＝`{fillColor: 始まりの色, fillGradient: 今の塗りのグラデーション}`）、`applyStyle` と共有する非公開の組み立て（下の要件5）で反映先の `fillShapes` へ1件の編集操作で当てる。グラデーションは図形ごとの初めの向き・範囲（`#fillExtentBounds`＝複合パスの一番下なら複合パス全体の外枠）で置く。塗りなしのときは `fillColor` だけを `null` にし、図形の `fillGradient` は変えない（オプションバーで塗りを「なし」にしたときと同じ。見た目は塗りなし）。今の塗りは変えない。
    *   `paintStroke`：`{strokeColor: 線ありなら今の線の色、なしなら null}` を反映先の `shapes` へ1件の編集操作で当てる（太さ・線の位置・端・角は変えない）。
    *   `pickFill`：反映先の塗りの図形（一番下の図形・ふつうの図形）から `sampleStyleFromShape` で塗りの色とグラデーションを読み（一番下の図形の値は複合パスの `compound.style` と同じ）、`applyStyle` と共有する直前に使った値への写し方で今の塗り（有無・色・グラデーション）だけを変える。図形・履歴は変えない。
    *   `pickStroke`：同じく線の色だけを読み、今の線（有無・色）だけを変える。
    *   当たった先が無い（ロック・一番下が変えられない複合パス）ときは `InputTracker` が補助を呼ばないので、拾うクリックも何もしない。
*   **`js/main.js`**：`toolActions` に `[OperationMode.FILL]: () => selectModeTool(OperationMode.FILL)`、`InputTracker` の第7引数に `paintFill`・`paintStroke`・`pickFill`・`pickStroke`・`applyNewShapeFillGradient` を `shapeStyleEditor` の同名のメソッドへつなぐ行（前方参照の注意のコメント付き）、`EndpointSnapper` の生成に `applyNewShapeFillGradient` を足す。判定は持たない。

### 要件5: 今の塗りのグラデーション
*   **持ち方（`js/core/VectorModel.js`）**：typedef `NewShapeStyle` に `fillGradientTemplate`（`{type: 'linear'|'radial', startColor: string, endColor: string}|null`。`null`＝単色。座標は持たない。塗りを「なし」にしても残る）を足し、`DEFAULT_NEW_SHAPE_STYLE` は `null`、`NEW_SHAPE_STYLE_KEYS` に足す（`updateNewShapeStyle` は9つのキーを受ける。値の検証・写しはしない。オブジェクトは参照が違えば変わったとみなす）。グラデーションのときの `fillColor` は始まりの色にそろえる（そろえるのは `ShapeStyleEditor`）。図形のキー `fillGradient`（座標を持つ値）と混ざらないよう、別の名前にする。公開メソッドの形は変えない。
*   **作成途中の図形は単色のまま**：`#toShapeStyle` は今どおり `fillGradient: null`（作成途中の図形は始まりの色の単色で見える）。描き終えて確定した時点で、`ShapeStyleEditor.applyNewShapeFillGradient(id)` が今の塗りのグラデーションをその図形の初めの向き・範囲で置く。
    *   置く所を `VectorModel` にしない理由：初めの向き・範囲は `js/edit/FillGradientRules.js` だけが持ち（開発資料2章）、`core/` は `edit/` を import できない。`VectorModel` へ置く関数を注入すると、コンストラクタか公開メソッドの形が変わる（REQ の「モデル・履歴」で止める対象）。
    *   描き終えた図形が確定する所は2か所だけ：`InputTracker.handleClick` の DRAWING（ペン・曲線のツール以外＝弧・矩形・円）の `beginEdit` → `commitDraft` → `commitEdit` と、`EndpointSnapper.#commitDrawnShape`（ペン・曲線のツール・フリーハンドの吸い付きなしで終えた線・始点で閉じた線）の `beginEdit` → `commitDraft` → `commitEdit`。どちらも `commitDraft` の直後・`commitEdit` の前に注入された `applyNewShapeFillGradient(確定した図形のid)` を呼ぶ（取り消し1件のまま）。吸い付いた端点での描き足し・結合・閉じる（`replaceShape`）は基準の線のスタイルになり直前に使った値を当てないので、呼ばない。
    *   `applyNewShapeFillGradient(shapeId)`：今の塗りのグラデーションが `null`、図形が無い、図形の `fillColor` が文字列でない（開いたまま描き終えた線・塗りなしで描いた図形）なら何もしない。そうでなければ `{fillColor: 始まりの色, fillGradient: 今の塗りのグラデーション}` を、その図形そのもの（`resolveStyleTargets` で読み替えない。複合パスの中へ描いても一番下の図形を変えない）へ、共有の組み立てで `model.updateShapeStyles` の1回で当てる。呼び出し側が開いた編集操作の中で呼ぶので、`#recordEdit`・`#finishColorEdit` を呼ばない（入れ子の `beginEdit` を起こさない）。
*   **規則（`js/edit/FillGradientRules.js`）**：typedef `FillGradientTemplate`（上の形）と次を足す。作る値は凍結する（今の塗りに入り、`getNewShapeStyle()` の浅い写しで共有されるため）。
    *   `createFillGradientTemplate(type, startColor, endColor)`：凍結した新しい値。
    *   `readFillGradientTemplate(gradient)`：図形のグラデーションの値から種類と2色を読む（`null`・`undefined` は `null`）。
    *   `placeFillGradientTemplate(template, bounds)`：種類と2色を外枠の初めの向き・範囲で置いた新しいグラデーション（非公開の `createInitialFillGradient` を呼ぶ。初めの向き・範囲を写さない）。
    *   `planFillTemplateTypeChange(currentColor, currentTemplate, nextType, fallbackColor)`：今の塗りの種類の切り替え（`{template, color?}|null`）。色の決め方は `planFillTypeChange` と同じ（単色→線形・円形は始まり＝今の色（読めなければ控え）・終わり＝同じ色のアルファ0、線形↔円形は2色そのまま、グラデーション→単色は `color` に始まりの色、塗りOFFなら `color` に始まりの色）。`planFillTypeChange` の色の決め方を非公開の関数に切り出して両方が使う（`planFillTypeChange` の結果は今と同じ）。
    *   `replaceGradientTemplateColor(template, which, color)`：始まり・終わりの色を差し替えた新しい値。
    *   `placeSampledFillGradient` は今のまま残す（`FillGradient.agreement.test.js` などが使う）。
*   **オプションバーの表示（`js/edit/StylePanelRules.js`）**：typedef `PanelNewShapeStyle` に `fillGradientTemplate` を足す。何も選んでいないときの `fillSettings` を今の塗りから求める：種類は `template ? template.type : 'solid'` で3つとも押せる、始まり・終わりの色の欄はグラデーションなら今の塗りの2色（`toColorInputValue`。読めなければ控えの色と `'unsupported'`）で押せ、単色なら今どおり控えの色で押せない、`swatchGradient` はグラデーションならその種類と2色（色の欄と同じ値）、`opensPanel` はグラデーションなら `true`。`fill` の欄は今のまま（`colorNote: ''`）。色の欄の表示の求め方は、今の `buildGradientColorView` を「色の文字列の並び」から求める形に直して、図形と今の塗りで共有する（同じ計算を2つ書かない）。
*   **`js/palette/FillSettingsPanel.js`・`js/palette/OptionBarStyleGroup.js` は変えない**（REQ の【関係する範囲】の確認）：小パネルは種類のボタンの `disabled` を `view.type.disabled[種類] === true`、色の欄の `disabled` を `colorView.disabled` から当てるだけ、オプションバーは塗りの色の欄の見本を `fillSettings.swatchGradient` から描き、押下で `fillSettings.opensPanel === true` なら小パネルを開くだけで、どちらも選んでいるかを見ない。何も選んでいないときの押せる／押せないは `StylePanelRules` の結果だけで変わる。
*   **覚える（`js/edit/ShapeStyleEditor.js`）**：今の塗りを覚えるときは有無を「あり」にする（単色の塗りの色を変えると今の塗りが「あり」になるのと同じ）。
    *   `setFillType(type)`：選んでいないときは、`planFillTemplateTypeChange(今の塗り（なしなら null）, 今の塗りのグラデーション, type, 塗りの色の欄の色)` が `null` でなければ `{fillGradientTemplate: plan.template, fillColor: 始まりの色か plan.color, fillEnabled: true}` を今の塗りへ写して `true`（`null` なら何もせず `true`。図形・履歴は変えない）。選んでいるときは今のとおり図形を変えて記録した後、オプションバーの表示（`getPanelView()`）から今の塗りに覚える（`#rememberFillFromSelection`：`fillSettings.swatchGradient`＝一番手前のグラデーションの図形の種類と2色。無ければ単色。グラデーションなら `fillColor` は始まりの色、単色なら `fill.color`。混在のときは一番手前のグラデーションの図形の値＝塗りの色の欄の見本と同じ値を覚える）。塗りの反映先が無いときは今どおり `false`。
    *   グラデーションの始まり・終わりの色の欄（`COLOR_ITEMS` の `gradientStart`・`gradientEnd`）：選んでいないときは今の塗りがグラデーションのときだけ開け、映すたびに今の塗りのグラデーションの色を差し替える（始まりの色なら `fillColor` も）。選んでいるときは今のとおり図形へ映した後、`#rememberFillFromSelection` で覚える。［キャンセル］では今の塗り（グラデーション・色・有無）も開く前へ戻す。動かさずに［OK］で混在をそろえたときは今の塗りを変えない（単色の塗りの色の欄と同じ）。表の項目の形（`newShapeStyle`・`requiresTargets`）は、控えて戻すキーの並び・選んでいないときの写し方・選んでいないときに開けるか・選択から覚えるか、を表せる形に直す（表引きのまま、項目による分岐を `if` で書き足さない）。
    *   `applyStyle(style)`（`D`・スポイト）：`fillGradient` のキーを持てば今の塗りのグラデーションも当てる（`null` なら単色、オブジェクトなら `readFillGradientTemplate` の種類と2色）。`D` は単色の白、スポイトでグラデーションの図形から取り込むと今の塗りもそのグラデーションになる。図形へ当てる値の組み立て（色・グラデーション・太さ・線の位置・端・角を反映先ごとに集める所）と、直前に使った値への写し方を非公開のメソッド（`#collectStyleChanges(style, targets)`・`#toNewShapeStylePatch(style)`）に切り出し、`paintFill`・`paintStroke`・`pickFill`・`pickStroke`・`applyNewShapeFillGradient` と共有する（組み立ての中のグラデーションは `placeFillGradientTemplate` で置く。`applyStyle` は入口で手本のグラデーションを `readFillGradientTemplate` で種類と2色にしてから渡す）。
    *   グラデーションのツールでハンドルを引く・引き直す（`beginGradientDrag`・`previewGradient*`・`endGradientDrag`）は今の塗りを変えない（変えない）。
*   `js/shapes/FillGradient.js` の先頭の決まりのコメントの「新しく描く図形と作成途中の置き換えは VectorModel が null を当てる」に「今の塗りがグラデーションなら、描き終えて確定した後に edit/ShapeStyleEditor が初めの向き・範囲で置く」を足す（コメントだけ）。

### 要件6: 変えないこと
*   選択・頂点の選択・グラデーション・スポイト・下絵のツールのふるまい、選択のツールの当たり（`classifyPointHit` は変えない。`findBodyHit` を呼ぶ関数を足すだけ）、取り消しの積み方（`HistoryManager`）、作業データ・書き出し（`js/io/`・`guide/`）、グラデーションのツールで選んでいない図形にグラデーションを置く操作（作らない）、ツールのアイコンのスプライト・カーソルの整備。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`（操作モード・ツール・キー・カーソル・持ち替え・当たり・クリックの表・入力の解釈・モデル）、`./js/edit/`（グラデーションの規則・オプションバーの表示の規則・スタイルの編集操作・吸い付きの手順・スポイトの JSDoc）、`./js/shapes/`（`FillGradient.js` のコメントのみ）、`./js/main.js`・`./index.html`（配線とボタン）、`./test/`
*   **関連する論理クラス**: `OperationMode`（`FILL` を足す）、`ToolRules`・`OptionBarGroupRules`・`KeyboardShortcuts`・`CursorShapeRules`・`SelectionKeepRules`・`GroupCommandRules`・`NudgeTargetRules`（モード・ツールの表と判定）、`PointHitRules`（`findFillToolHit`）、`FillToolRules`（新規。クリックの修飾キーの表）、`InputTracker`（塗りつぶしツールのモードの押下・クリック・ホバー、確定した図形の通知）、`VectorModel`（`NewShapeStyle.fillGradientTemplate`）、`FillGradientRules`（今の塗りのグラデーションの値の規則）、`StylePanelRules`（選んでいないときの塗りの設定の表示）、`ShapeStyleEditor`（塗る・線を変える・拾う・今の塗りに覚える・描き終えた図形に置く）、`EndpointSnapper`（確定した線の通知）、`StyleEyedropper`（JSDoc のみ）

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `core/`：横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・DOMの購読を含む小さな部品。`core/` 内の import は、処理（`InputTracker` など）が状態を持たない規則の関数を import する向き、規則が別の規則を import する向き（使われる側が使う側を import しない一方向）、`InputModes` を import する向きなど。規則が状態を持つクラスを import することは無い。フォルダ・一覧の規則以外の規則が import するのは `InputModes` の値・`ShapeFactory` か、ほかの規則のファイルだけ。
    *   `edit/`：io/・core/ の機能を組み合わせて図形一式を扱う手順。DOM・図形種別の分岐・図形固有のプロパティ名（例外は `StylePanelRules`・`ShapeStyleEditor`。共通プロパティのスタイル7つを読む）・図形のid形式・操作モードを知らず、`InputTracker` に依存しない。状態を持つ依存（`VectorModel`・`HistoryManager` など）と操作モードに依存する判定・処理は注入で受け取る。`edit/ → core/` で import するのは `core/` の状態を持たない規則のファイルのみで、出元は表の「出元だけ」のファイル（`ShapeStyleEditor`・`StyleEyedropper` などは載っている。`EndpointSnapper` は `core/` を import しない）。`edit/` 内は、規則の `StylePanelRules`・`FillGradientRules` が `ColorRules` を、`StylePanelRules` が `FillGradientRules` を import する形と、手順が規則を import する形だけ。
    *   `palette/`：自己完結するUI部品（DOM操作専任）。VectorModel・図形データ・選択状態に関与せず、注入された値とコールバックのみ。import を持たない。
    *   `main.js`：エディタ本体の入口。判定を持たない（生成・注入・配線）。`main.js → edit/ io/ core/ palette/ wiring/`。
    *   `test/`：`js/` を import する。`InputTracker`・`main.js`・`wiring/` にはテストを置かない（`node --test` で確かめられず、発注者のテストプレイで確かめる）。テストのためにソースを変えない。判定・規則を変えたらテストも直す。注入される依存は素のオブジェクトの偽物（実物の `VectorModel` を組み合わせるテストは例外）。図形の `id` は公開プロパティへ文字列を直接代入する。
*   **責務の持ち主（同2章）**：
    *   履歴の積み方 → `js/core/HistoryManager.js` の `beginEdit`・`commitEdit` だけ（変えない）。
    *   オプションバーのまとまりの出す・隠す → `js/core/OptionBarGroupRules.js` の `resolveOptionBarGroupVisibility` だけ（`main.js`・`palette/`・`index.html` は照会の結果を当てるだけ）。
    *   効いている切り抜きと形の内側の判定 → `js/core/ClipGroupRules.js` だけ（当たり判定はその答えを使う）。
    *   描く単位の作り方 → `js/core/CompoundPathRules.js` の `buildDrawUnits` だけ（変えない）。
    *   色の文字列の読み書きと受理・アルファと不透明度の換算 → `js/edit/ColorRules.js` だけ（`StylePanelRules` の `toColorInputValue` はこれを呼ぶ入口）。
    *   グラデーションの値の決まり（種類・色の並び・座標の持ち方・受理）と変形に合わせて動かす計算 → `js/shapes/FillGradient.js` だけ。
    *   グラデーションの初めの向き・範囲の求め方と、キャンバスの上でハンドルを引く・引き直すときの値の求め方 → `js/edit/FillGradientRules.js` だけ。
    *   再描画・UI同期のきっかけ → `js/main.js` の `renderCurrentState` と各 `sync*` 関数・`applyMode`・`applyShapeType` だけ（新しい再描画の経路を足さない。モデルの変更通知で同期される）。
    *   `P` で切り替えるツールの仲間の順 → `js/core/ToolRules.js` の仲間の順の表だけ（塗りつぶしツールは仲間に入れない）。
    *   REQ の【計画立案時の絶対遵守ルール】が挙げる持ち主：当たりの分類は `PointHitRules`、効いている切り抜きと形の内側は `ClipGroupRules`、複合パスの反映先の読み替えは `CompoundPathRules`、表示・ロックの受け継ぎは `ItemStateRules`、ツールの識別子と押し込みは `ToolRules`、持ち替えで選択を保つかは `SelectionKeepRules`、キーの対応表は `KeyboardShortcuts`、図形のスタイルの書き換えと今の塗りへの反映は `ShapeStyleEditor`（と `VectorModel` の `updateShapeStyles`・`updateNewShapeStyle`）。`InputTracker` は受けて規則・補助へ渡すだけ、`main.js` は判定を持たない、`edit/` は操作モードと図形種別を知らない。
*   **ソースの引き方（同3章）**：判定の表・判定順・手順・契約の正本は、その関数・クラス・typedef の JSDoc（仕様を変えたらクラスとメソッドの JSDoc を併せて直す）。キー入力の判定順・修飾キー → `KeyboardShortcuts` の `#handleKeyDown`・`#findBinding`、コールバックの契約 → typedef `ShortcutActions`。マウス押下の判定順 → `InputTracker` の `handleMouseDown` ほか各ハンドラ。ツールを足す手順 → `ToolRules` の先頭の「新しいツールの足し方」。オプションバーのまとまりの出し方 → `OptionBarGroupRules` の `GROUPS_BY_TOOL` の直前のコメント。
*   **関係するファイルの先頭の責務定義（抜粋）**：
    *   `InputModes.js`：入力の状態・操作モードの値の定義だけ。import・DOM・判定を持たない。
    *   `ToolRules.js`：ツールの識別子と、操作モード・図形種別・スポイトの待ち受けから押し込みにするツールと、`P` の仲間の順を求める規則。
    *   `OptionBarGroupRules.js`：オプションバーのまとまりの一覧と、今のツールから出すまとまりを求める規則。
    *   `SelectionKeepRules.js`：ツールの持ち替えで選択集合を保つかの規則。import は `InputModes` のみ。
    *   `CursorShapeRules.js`：操作モード・入力状態・当たり分類から CSS cursor の値を決める規則。
    *   `KeyboardShortcuts.js`：キー→操作の対応表と keydown の受理判定。操作の実体は `main.js` の注入へ委譲。
    *   `GroupCommandRules.js`：フォルダを作る・解除する操作を受け付ける操作モードと、フォルダのボタンの動作と状態の判定。import は `InputModes` のみ。
    *   `NudgeTargetRules.js`：矢印キーの微調整で動かす対象の決定。import は `InputModes` のみ。
    *   `PointHitRules.js`：選択・頂点の選択のモードと、ペンの `Alt` の入口の当たり分類の規則（図形の公開メソッドと選択中かの照会だけで判定）。複合パス内の塗った内側は `CompoundPathRules`、切り抜かれる図形の見えている所は `ClipGroupRules` に委ねる。
    *   `CompoundPathRules.js`：複合パスの規則（中身と一番下の図形・描く単位・塗られた所の判定・スタイルの反映先への読み替え）。
    *   `InputTracker.js`：ユーザー入力の解釈とModel・ビュー変換への反映、編集操作の開始・確定の通知、カーソル形状の適用（形の判定は規則の関数）。修飾キーの読み取りは規則の関数へ渡すことなどにだけ使う。
    *   `VectorModel.js`：図形とフォルダの並び・選択集合・ホバー・作成中図形・新しく描く図形のスタイル（直前に使った値）の状態管理と更新通知。
    *   `FillGradientRules.js`：塗りの種類の受理、値からの種類・色の読み出し、初めの向き・範囲、種類の切り替え・色の差し替え・スポイトの置き直し、ハンドルを引く・引き直すときに当てる値の規則。状態を持たずDOMに触れない。図形のプロパティ名を知らない。import は `ColorRules` だけ。
    *   `StylePanelRules.js`：オプションバーのスタイルのまとまりに出す値の算出・色の表示用の変換・スタイルをまとめて当てる値（`D`・手本の図形から取り込む値）・塗りの設定の小パネルに出す値の算出。状態を持たずDOMに触れない。import は `ColorRules`・`FillGradientRules` だけ。
    *   `ShapeStyleEditor.js`：オプションバーでの変更とスタイルをまとめて当てる入口（`D`・スポイト）を、選択中で変えられる図形と直前に使った値へ反映する編集操作、カラーピッカーの開いた記録、キャンバスの上でグラデーションを引く間の記録。DOMに触れない。import は `CompoundPathRules` の `mapCompoundsByShape`・`resolveStyleTargets` と `FillGradientRules`・`StylePanelRules` のみ。
    *   `EndpointSnapper.js`：吸い付きの照会と、描き足し・結合・閉じる・ペン・曲線のツールの線・フリーハンドの線の確定のモデルへの反映。import は `shapes/` の規則のみ。DOMに触れない。
    *   `StyleEyedropper.js`：スポイトの待ち受けの状態と、手本の図形（複合パスの中なら複合パスのスタイル）からスタイルを取り込む手順。
    *   `FillGradient.js`：グラデーションの値の形・受理・写し・変形の当て方と描き方。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし（計画時点）。
    *   1章の import の表：新しいファイル `js/core/FillToolRules.js` は何も import せず、`InputTracker`（`core/`）から使われるだけなので表の行は変わらない。`edit/ → core/` の「出元だけ」に新しく加わるファイルは無い（`ShapeStyleEditor` は載っている。`EndpointSnapper` は `core/` を import しない）。
    *   2章：塗りつぶしツールの当たりの決め方は `PointHitRules` の1つの関数（ホバーとクリックが同じ関数を呼ぶ）、今の塗りのグラデーションの更新は「直前に使った値を更新するのは `ShapeStyleEditor` だけ」（同クラスの JSDoc）に収まり、初めの向き・範囲は今の2章の行（`FillGradientRules` だけ）のまま正しい。散らばりが起きていないので行を挙げない（2章の「迷ったら挙げず」）。
    *   3章：ツールを足す手順・キーの表の置き場は今のまま。

## 3. タスクリスト
*   [x] タスク1: 今の塗りのグラデーション（種類と2色）の値の規則を `FillGradientRules` に足す
    *   **監査** : あり（新しい値の規則と、既存の種類の切り替えの色の決め方の切り出し）
    *   **対象ファイル** :
        *   `./js/edit/FillGradientRules.js` : 更新
        *   `./test/edit/FillGradientRules.test.js` : 更新（テストを足す）
    *   **作業内容** :
        *   typedef `FillGradientTemplate`（`{type: 'linear'|'radial', startColor: string, endColor: string}`。「今の塗り（`VectorModel` の `NewShapeStyle.fillGradientTemplate`）が持つグラデーションの種類と2色。座標は持たず、図形に付けるときに図形ごとの初めの向き・範囲で置く」）を足す。
        *   公開の関数を足す（どれも引数を書き換えず、作る値は `Object.freeze` した新しいオブジェクト。理由「今の塗りに入り、`getNewShapeStyle()` の浅い写しで共有されるため」を JSDoc に書く）：
            *   `createFillGradientTemplate(type, startColor, endColor)`。
            *   `readFillGradientTemplate(gradient)`：`null`・`undefined` は `null`、それ以外は `createFillGradientTemplate(gradient.type, readGradientStartColor(gradient), readGradientEndColor(gradient))`。
            *   `placeFillGradientTemplate(template, bounds)`：`createInitialFillGradient(template.type, template.startColor, template.endColor, bounds)`（凍結しない。図形へ入る値は今のグラデーションの値と同じ扱い）。
            *   `planFillTemplateTypeChange(currentColor, currentTemplate, nextType, fallbackColor)` → `{template: FillGradientTemplate|null, color?: string}|null`。`isFillType` が偽・今と同じ種類（`currentTemplate` が `null` なら `'solid'`）なら `null`。色の決め方は `planFillTypeChange` と同じ（2章の要件5）。
            *   `replaceGradientTemplateColor(template, which, color)`：`which` が `'start'` なら始まり、`'end'` なら終わりの色を差し替えた新しい値。
        *   `planFillTypeChange` の色の決め方（始まりの色・終わりの色・塗りOFFのときに `color` を足すこと）を非公開の関数に切り出し、`planFillTypeChange` と `planFillTemplateTypeChange` の両方がそれを使う（`planFillTypeChange` の戻り値は今と同じ。今のテストがそのまま通ること）。
        *   先頭の決まりのコメントの「初めの向き・範囲の正本は … `createInitialFillGradient`（使うのは `planFillTypeChange`・`placeSampledFillGradient` だけ）」に `placeFillGradientTemplate` を足し、「今の塗りのグラデーションの値（`FillGradientTemplate`）の作り方・置き方・切り替えも本ファイルが持つ」旨を1行足す。先頭の責務定義（3行以内）に「今の塗りのグラデーション（種類と2色）の値」を収める。`placeSampledFillGradient` は変えない。
        *   テスト：各関数の結果（凍結・新しいオブジェクト・引数を書き換えない）、`placeFillGradientTemplate` が同じ種類と2色の `placeSampledFillGradient` と同じ値になること、`planFillTemplateTypeChange` が単色→線形・円形／線形↔円形／グラデーション→単色／同じ種類（`null`）／塗りOFF（`color` が足される）／色が読めないとき控えの色、で `planFillTypeChange` と同じ色を返すこと、`replaceGradientTemplateColor` の両側。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク1」に作業内容を記入する。開発資料に影響が出たら2章の『開発資料の更新予定』に追記する（資料本体は変えない）。
*   [x] タスク2: 今の塗りにグラデーションを持たせる（`VectorModel` の `NewShapeStyle`）
    *   **監査** : あり（モデルの状態の形の変更）
    *   **対象ファイル** :
        *   `./js/core/VectorModel.js` : 更新
        *   `./js/shapes/FillGradient.js` : 更新（先頭の決まりのコメントのみ）
        *   `./test/core/VectorModel.style.test.js`・`./test/core/VectorModel.fillGradient.test.js` : 更新（テストを足す）
        *   `./test/edit/ShapeStyleEditor.test.js` : 更新（今の塗りの全体を8つのキーの値と `deepEqual` で比べている所（107・149・177・187・258 行など。行番号は計画時点）に `fillGradientTemplate: null` を足す。`DEFAULT_NEW_SHAPE_STYLE` に足した時点で落ちるため）
        *   そのほか `getNewShapeStyle()` の全体を比べていて落ちるテスト（`node --test` で落ちるもの）: 更新
    *   **作業内容** :
        *   typedef `NewShapeStyle` に `fillGradientTemplate`（`{type: 'linear'|'radial', startColor: string, endColor: string}|null`。`core/` は `edit/` の型を参照できないので形を書く。「`null`＝単色。座標を持たない。塗りを『なし』にしても残る。グラデーションのときの `fillColor` は始まりの色（そろえるのは `edit/ShapeStyleEditor`）。図形の `fillGradient`（座標を持つ値）とは別のもの」）を足し、typedef の末尾の「グラデーション `fillGradient` は持たない。新しく描く図形・作成途中の図形は常に単色」を「作成途中の図形は単色（`#toShapeStyle` が `fillGradient: null`）。今の塗りがグラデーションなら、描き終えて確定した後に `edit/ShapeStyleEditor` が初めの向き・範囲で置く」に直す。
        *   `DEFAULT_NEW_SHAPE_STYLE` に `fillGradientTemplate: null`、`NEW_SHAPE_STYLE_KEYS` に `'fillGradientTemplate'` を足す。`DEFAULT_NEW_SHAPE_STYLE` の JSDoc の「本定数はグラデーションを持たない」を「今の塗りのグラデーションは `null`（単色）」に直す。
        *   `updateNewShapeStyle` の JSDoc：「8つのキー」を9つに、「値の検証・写しはしない。オブジェクト（`fillGradientTemplate`）は参照が違えば変わったとみなす」を足す。
        *   `#toShapeStyle`・`#toDraftStyle`・`startDraft`・`replaceDraft` の JSDoc の「直前に使った値はグラデーションを持たないので」を「作成途中の図形は単色にする（今の塗りのグラデーションは描き終えた後に `edit/ShapeStyleEditor` が置く）」に直す。処理（`fillGradient: null`）は変えない。公開メソッドの形は変えない。
        *   `FillGradient.js` の先頭の決まりのコメントの「新しく描く図形と作成途中の置き換えは VectorModel が null を当てる」の後に「（今の塗りがグラデーションなら、描き終えて確定した後に edit/ShapeStyleEditor が初めの向き・範囲で置く）」を足す。
        *   テスト：既定の `getNewShapeStyle().fillGradientTemplate` が `null`、`updateNewShapeStyle({ fillGradientTemplate: 値 })` で変わり通知が1回・同じ参照では `false`、`fillGradientTemplate` を持たせても作成途中の図形（`startDraft`・`replaceDraft`・作成途中があるときの `updateNewShapeStyle`）の `fillGradient` は `null`。`getNewShapeStyle()` の全体を比べているテストは新しいキーを足して直す。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク2」に作業内容を記入する。開発資料に影響が出たら追記する。
*   [x] タスク3: 何も選んでいないときの塗りの設定の表示を、今の塗りのグラデーションから求める（`StylePanelRules`）
    *   **監査** : あり（表示の規則の変更）
    *   **対象ファイル** :
        *   `./js/edit/StylePanelRules.js` : 更新
        *   `./test/edit/StylePanelRules.test.js` : 更新
    *   **作業内容** :
        *   typedef `PanelNewShapeStyle` に `fillGradientTemplate`（`import('./FillGradientRules.js').FillGradientTemplate|null`）を足す。
        *   `buildFillSettingsView` の選んでいないときの枝を、2章の要件5の「オプションバーの表示」のとおり今の塗りのグラデーションから決める（`buildStylePanelView` の選んでいないときの呼び出しに `newShapeStyle.fillGradientTemplate` を渡す。引数の形は実装で決めてよいが、JSDoc に書く）。選んでいるときの結果は変えない。
        *   `buildGradientColorView` を、色の文字列の並び（描画順。一番手前が最後）と控えの色から求める形に直し、図形（`gradientShapes` から `readGradientStartColor`・`readGradientEndColor` で読んだ並び）と今の塗り（1つの色）で共有する。結果（`color`・`colorNote`・`disabled`）の決め方は今と同じ。
        *   `buildFillSettingsView`・`buildStylePanelView`・typedef `FillSettingsView` の JSDoc の「選んでいない（`hasSelection` が偽）なら … linear: true, radial: true」を新しい決まりに直す。
        *   テスト：選んでいないときに今の塗りが単色なら `type` が `{value: 'solid', disabled: すべて false}`・色の欄は押せない・見本なし・`opensPanel: false`、線形・円形なら `type.value` がその種類・2色の欄がその色で押せる・`swatchGradient` がその種類と2色・`opensPanel: true`、読めない色は `'unsupported'` と控えの色、選んでいるときの結果は今と同じ。今の「選んでいないときは線形・円形を押せない」を確かめているテストは新しい決まりに直す。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク3」に作業内容を記入する。開発資料に影響が出たら追記する。
*   [x] タスク4: `applyStyle` の組み立てを切り出し、`D`・スポイトで今の塗りのグラデーションも当てる（`ShapeStyleEditor`）
    *   **監査** : あり（スタイルを当てる手順の切り出しと、今の塗りへの反映の追加）
    *   **対象ファイル** :
        *   `./js/edit/ShapeStyleEditor.js` : 更新
        *   `./test/edit/ShapeStyleEditor.fillGradient.test.js`・`./test/edit/StyleEyedropper.test.js` : 更新（テストを足す）
        *   タスク4の変更で落ちるテスト（`node --test` で落ちるもの。`applyStyle`（`D`・スポイト）の後の今の塗りを比べていて、`fillGradientTemplate` の値が変わる所。タスク2で足した `fillGradientTemplate: null` の期待は、手本がグラデーションの図形のときだけ変わる）: 更新
    *   **作業内容** :
        *   `applyStyle` の中の「反映先（`{shapes, fillShapes}`）ごとに当てる項目を集めて `changes` を作る所」を非公開の `#collectStyleChanges(style, targets)` に、「直前に使った値へ写す patch を作る所」を非公開の `#toNewShapeStylePatch(style)` に切り出す。`style` の `fillGradient` はこの2つの中では今の塗りのグラデーションの値（`FillGradientTemplate|null`）として扱い、グラデーションは `placeFillGradientTemplate(template, this.#fillExtentBounds(shape))` で置き、`fillColor` が文字列なら図形と直前に使った値の `fillColor` を `template.startColor` にする（今の規則のまま）。
        *   `applyStyle` は入口で、`fillGradient` のキーを持てば手本の値を `readFillGradientTemplate(style.fillGradient ?? null)` にした写しを作って2つへ渡す。`#toNewShapeStylePatch` は `fillGradient` のキーを持つとき `fillGradientTemplate` にその値（`null` を含む）を入れる（`D` は `null`＝単色の白、スポイトでグラデーションの図形なら種類と2色。手本の塗りOFFでもグラデーションは覚え、有無は今のとおり `false`）。それ以外の結果は今と同じ。`placeSampledFillGradient` の import をやめ、`readFillGradientTemplate`・`placeFillGradientTemplate` を import する。
        *   JSDoc を直す：`applyStyle`（「直前に使った値はグラデーションを持たない」を消し、今の塗りのグラデーションを当てることを書く）、`resetColors`、クラスの JSDoc（「直前に使った値はグラデーションを持たない」の記述）、先頭の import の説明。
        *   テスト：`applyStyle` でグラデーションの手本を当てると、選んでいないときも選んでいるときも `getNewShapeStyle().fillGradientTemplate` が手本の種類と2色・`fillColor` が始まりの色、手本が単色なら `null`、手本の塗りOFFならグラデーションは覚えて `fillEnabled` は `false`、`resetColors()` で `null`。図形への結果は今と同じ。スポイト（`StyleEyedropper` に実物の `ShapeStyleEditor.applyStyle` をつなぐ形）でグラデーションの図形・複合パスから取り込むと今の塗りがグラデーションになること。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク4」に作業内容を記入する。開発資料に影響が出たら追記する。
*   [x] タスク5: 塗りの種類・グラデーションの色の変更を今の塗りに覚える（何も選んでいないときも選べる）（`ShapeStyleEditor`）
    *   **監査** : あり（カラーピッカーの開いた記録の表の形の変更と、今の塗りへの反映の規則）
    *   **対象ファイル** :
        *   `./js/edit/ShapeStyleEditor.js` : 更新
        *   `./test/edit/ShapeStyleEditor.fillGradient.test.js`・`./test/edit/ShapeStyleEditor.test.js` : 更新（テストを足す）
        *   選んでいないときの `setFillType`・グラデーションの色の欄が開けないことを確かめていて落ちるテスト: 更新
    *   **作業内容** :
        *   非公開の `#rememberFillFromSelection()` を足す：`getPanelView()` の `fillSettings.swatchGradient` が `null` でなければ `{fillGradientTemplate: createFillGradientTemplate(種類, 始まりの色, 終わりの色), fillColor: 始まりの色, fillEnabled: true}`、`null` なら `{fillGradientTemplate: null, fillColor: fill.color, fillEnabled: true}` を `updateNewShapeStyle` の1回で写す（JSDoc に「オプションバーに出ている値を覚える。混在のときは一番手前のグラデーションの図形の値（塗りの色の欄の見本と同じ）。有無を『あり』にするのは単色の塗りの色の変更と同じ」）。
        *   `setFillType(type)`：選んでいない（反映先 `shapes` が0）ときは `planFillTemplateTypeChange(fillEnabled ? fillColor : null, fillGradientTemplate, type, getPanelView().fill.color)` の結果が `null` でなければ `{fillGradientTemplate: plan.template, fillColor: plan.template ? plan.template.startColor : plan.color, fillEnabled: true}` を写して `true`（`null` でも `true`。図形・履歴は変えない）。選んでいて塗りの反映先が0なら今どおり `false`。選んでいるときは今のとおり記録した後に `#rememberFillFromSelection()`。JSDoc の「選んでいない…なら何もせず`false`。直前に使った値は変えない」を新しい決まりに直す。
        *   `COLOR_ITEMS` の表の項目の形を直す（項目による分岐は表引きのまま）：`newShapeStyle`（`{colorKey, enabledKey}|null`）と `requiresTargets` を、(1) 開いたときに控えて［キャンセル］で戻す直前に使った値のキーの並び（線：`strokeColor`・`strokeEnabled`、塗り：`fillColor`・`fillEnabled`、グラデーションの色：`fillGradientTemplate`・`fillColor`・`fillEnabled`）、(2) 反映先の図形が無いときに映す直前に使った値の patch（線・塗り：今どおり色と有無「あり」、グラデーションの色：`replaceGradientTemplateColor` で差し替えた今の塗りのグラデーションと、その始まりの色の `fillColor`・`fillEnabled: true`）、(3) 選んでいないときに開けるか（線・塗り：常に、グラデーションの色：今の塗りのグラデーションが `null` でないとき）、(4) 反映先の図形があるとき、映した後に `#rememberFillFromSelection()` で覚えるか（グラデーションの色だけ。線・塗りは今どおり (2) を映す）、を表せる形にする。typedef `ColorEditSession` の `originalNewStyle` を控えたキーの値の写しに直す。
        *   `beginColorEdit`・`previewColorEdit`・`#restoreColorEdit`・`#finishColorEdit` を新しい表で動かす。結果：線・塗りの色の欄のふるまいは今と同じ。グラデーションの色の欄は、選んでいないとき今の塗りがグラデーションなら開け、映すたびに今の塗りが変わり、［キャンセル］で戻る。選んでいるときは図形へ映した後に今の塗りへ覚え、［キャンセル］で図形と今の塗りが戻る。動かさずに［OK］で混在をそろえたときは今の塗りを変えない。`gradientDrag` 系（ハンドルを引く・引き直す）は今の塗りを変えない（変えない）。
        *   クラスの JSDoc（「`setFillType` は直前に使った値を変えない」「グラデーションの色の欄…反映先が0個（選んでいないときを含む）なら開けない。直前に使った値は変えない」）と `COLOR_ITEMS` の直前の JSDoc（表の項目の説明・項目を足すときの手順）を直す。
        *   テスト：選んでいないときの `setFillType('linear'|'radial'|'solid')` で今の塗りが変わり（単色の色から始まり・アルファ0の終わり、塗りOFFからでも「あり」になる、線形↔円形で2色はそのまま、単色へ戻すと始まりの色の単色）、図形・履歴は変わらない。選んでいるときの `setFillType` の後に今の塗りが図形の種類と2色になり（単色にしたら `null`）、混在のとき一番手前のグラデーションの図形の値になる。グラデーションの色の欄：選んでいないとき単色なら開けない・グラデーションなら開けて映すと今の塗りの色が変わる・［キャンセル］で戻る・［OK］で残る（履歴は増えない）。選んでいるとき映すと図形と今の塗りが変わり、［キャンセル］で両方戻る。グラデーションのツールのドラッグ（`beginGradientDrag`〜`endGradientDrag`）で今の塗りが変わらない。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク5」に作業内容を記入する。開発資料に影響が出たら追記する。
*   [x] タスク6: 塗りつぶしツールの実体（塗る・線を変える・拾う）と、描き終えた図形に今の塗りのグラデーションを置く手順（`ShapeStyleEditor`）
    *   **監査** : あり（新しい編集操作と、編集操作の中で呼ぶ手順）
    *   **対象ファイル** :
        *   `./js/edit/ShapeStyleEditor.js` : 更新
        *   `./test/edit/ShapeStyleEditor.fillTool.test.js` : 新規
    *   **作業内容** :
        *   公開のメソッド `paintFill(shapeId)`・`paintStroke(shapeId)`・`pickFill(shapeId)`・`pickStroke(shapeId)`（戻り値は受理したか）を、2章の要件3・4の「実体」のとおり足す。図形を探すのは `model.getEditableShapes()`、反映先は `resolveStyleTargets([図形], model.getCompoundPaths())`、図形へ当てる値の組み立ては `#collectStyleChanges`、直前に使った値への写し方は `#toNewShapeStylePatch`（タスク4）を使い、同じ組み立てを別に書かない。`paintFill`・`paintStroke` は `#recordEdit` で1件（前後が同じなら `HistoryManager` が記録しない）、今の塗り・今の線は変えない。`pickFill`・`pickStroke` は `sampleStyleFromShape`（`./StylePanelRules.js` から import）で読み、`updateNewShapeStyle` の1回だけ（図形・履歴は変えない）。反映先が無い（`pickFill` で塗りの反映先が無い・図形が無い）ときは何もせず `false`。どれも冒頭で `#finishColorEdit()` を呼ぶ。
        *   公開のメソッド `applyNewShapeFillGradient(shapeId)` を2章の要件5のとおり足す（`model.getShapes()` から探す。`#finishColorEdit`・`#recordEdit` を呼ばない理由「呼び出し側（`InputTracker`・`EndpointSnapper`）が開いた編集操作の中で呼ぶため。入れ子の `beginEdit` を起こさない」を JSDoc に書く）。
        *   JSDoc：先頭の責務定義（3行以内に収める。例：「オプションバーでの変更・スタイルをまとめて当てる入口（`D`・スポイト）・塗りつぶしツールのクリック（塗る・線を変える・拾う）を、反映先の図形（…）と直前に使った値（今の塗りのグラデーションを含む）へ反映する編集操作と、描き終えた図形へ今の塗りのグラデーションを置く手順、カラーピッカーの開いた記録…、キャンバスの上でグラデーションを引く間の記録を担う。DOMに触れない。」）、クラスの JSDoc（反映先が「選択中の図形」でないメソッドがあること、`model` の使うメソッドに `getEditableShapes` を足す、`measureGeometryBounds` を呼ぶときに塗りつぶしツールの塗る・描き終えた図形に置くを足す）、コンストラクタの JSDoc の依存の説明。
        *   テスト（新規ファイル。先頭に責務の JSDoc。実物の `VectorModel`・`HistoryManager` か記録先の偽物を使う）：`paintFill` が単色・グラデーション（図形ごとの初めの向き・範囲。`fillColor` は始まりの色）・塗りなし（`fillColor` だけ `null`、`fillGradient` は残る）を当て、選択・今の塗りを変えず、取り消し1件。塗りのない開いた線・閉じた図形にも当たる（当てられる）。複合パスの中の図形の id を渡したとき一番下の図形が変わり、グラデーションの範囲は複合パス全体の外枠。ロックされた図形・無い id では何もしない。`paintStroke` が線の有無と色だけを変える（太さ・位置・端・角は変わらない。今の線が「なし」なら `null`）。`pickFill` が塗り（有無・色・グラデーションの種類と2色）を今の塗りにし、図形・選択・履歴を変えない（複合パスの一番下の図形からは複合パスの塗り）。`pickStroke` が線の有無と色だけを今の線にする（太さなどは拾わない）。`applyNewShapeFillGradient` がグラデーションの今の塗りで塗りの付く図形に置き、今の塗りが単色・図形の `fillColor` が `null` なら何もせず、記録先の `beginEdit`・`commitEdit` を呼ばない。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク6」に作業内容を記入する。開発資料に影響が出たら追記する。
*   [x] タスク7: ペン・曲線のツール・フリーハンドで描き終えた線の確定で、今の塗りのグラデーションを置く補助を呼ぶ（`EndpointSnapper`）
    *   **監査** : あり（確定の手順の順番の変更。ファイルをまたぐ注入）
    *   **対象ファイル** :
        *   `./js/edit/EndpointSnapper.js` : 更新
        *   `./test/edit/EndpointSnapper.test.js`（またはペン・フリーハンドの確定を確かめている `./test/edit/EndpointSnapper.pen.test.js`・`./test/edit/EndpointSnapper.freehand.test.js`）: 更新（テストを足す）
    *   **作業内容** :
        *   コンストラクタの依存に省ける `applyNewShapeFillGradient`（`(shapeId: string) => void`。省くと何もしない）を足し、非公開のフィールドに持つ。
        *   `#commitDrawnShape(shape)` の手順を `replaceDraft` → `beginEdit` → `commitDraft` → `applyNewShapeFillGradient(shape.id)` → `commitEdit` → `setSelection` にする（JSDoc の処理順を直す。「今の塗りのグラデーションの置き方は知らない。描き終えた図形の id を渡すだけ」）。`#reflectDrawnJoin`（描き足し・結合・閉じる）では呼ばない。
        *   クラスの JSDoc の「依存の制約」に注入の説明を足す（`main.js` が `ShapeStyleEditor.applyNewShapeFillGradient` をつなぐ）。
        *   テスト：吸い付きなしで終えた線・始点で閉じた線・フリーハンドの確定で、注入した関数が確定した図形の id で `beginEdit` と `commitEdit` の間に1回呼ばれること、描き足し・結合では呼ばれないこと、省いても今どおり確定すること。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク7」に作業内容を記入する。開発資料に影響が出たら追記する。
*   [x] タスク8: 塗りつぶしツールの操作モード・ツールの識別子・オプションバーのまとまり・キー `F` を足す
    *   **監査** : なし（値の定義・表への行の追加と、同じ形の分岐1つ）
    *   **対象ファイル** :
        *   `./js/core/InputModes.js` : 更新
        *   `./js/core/ToolRules.js` : 更新
        *   `./js/core/OptionBarGroupRules.js` : 更新
        *   `./js/core/KeyboardShortcuts.js` : 更新
        *   `./test/core/InputModes.test.js`・`./test/core/ToolRules.test.js`・`./test/core/OptionBarGroupRules.test.js`・`./test/core/KeyboardShortcuts.keydown.test.js` : 更新（テストを足す・並びの期待を直す）
    *   **作業内容** :
        *   `OperationMode` に `FILL: 'fill'` を足し、JSDoc に「FILL: 塗りつぶしツールのモード（図形をクリックして今の塗りで塗る・Shiftで線の色を変える・Altで拾う。選択を変えない。外枠・回転の範囲・頂点のハンドルは出さない）。塗りつぶしツールのモードでも、選択集合に対して働く操作はグラデーションのモードと同じく働く。ツールパレットの『塗りつぶし』のボタンに対応する」を書く。
        *   `ToolRules`：`TOOL_IDS` の並びと `resolveActiveTool` を2章の要件1のとおりにし、JSDoc（並びの説明・識別子の約束・足さない名前・`#tool-fill`・先頭の責務定義のツールの列挙）を直す。
        *   `OptionBarGroupRules`：`GROUPS_BY_TOOL` に `[OperationMode.FILL]: ['style']` を足し、直前の JSDoc のツールの列挙に塗りつぶしを足す。
        *   `KeyboardShortcuts`：2章の要件1の行を `KeyG` の行の次に足し、`SHORTCUT_BINDINGS` の直前の JSDoc に `KeyF` の説明を足す。typedef `ShortcutActions` の `setMode` の説明は変えない。
        *   テスト：`OperationMode.FILL === 'fill'`、`TOOL_IDS` の並び（`'fill'` がスポイトの次・グラデーションの前。グラデーション・下絵の位置の期待を1つずらす）、`resolveActiveTool(FILL, …)` が `'fill'`（スポイトの待ち受け中はスポイト）、塗りつぶしツールでスタイルだけを出す（モードを総当たりする表のテストに `FILL` の行を足す）、`F` 単体で `setMode(OperationMode.FILL)` を呼び `preventDefault`、`Ctrl`+`F`・`Shift`+`F`・`Alt`+`F`・キーリピートでは呼ばず `preventDefault` しない。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク8」に作業内容を記入する。開発資料に影響が出たら追記する。
*   [x] タスク9: 持ち替えで選択を保つ決まり・カーソル・選択集合に働く操作のモードの一覧に、塗りつぶしツールを入れる
    *   **監査** : あり（持ち替えの判定の変更と、モードで決める判定の変更）
    *   **対象ファイル** :
        *   `./js/core/SelectionKeepRules.js` : 更新
        *   `./js/core/CursorShapeRules.js` : 更新
        *   `./js/core/GroupCommandRules.js` : 更新
        *   `./js/core/NudgeTargetRules.js` : 更新
        *   `./js/edit/StyleEyedropper.js` : 更新（JSDoc のみ）
        *   `./test/core/SelectionKeepRules.test.js`・`./test/core/CursorShapeRules.test.js`・`./test/core/GroupCommandRules.test.js`・`./test/core/NudgeTargetRules.test.js` : 更新（テストを足す）
    *   **作業内容** :
        *   `keepsSelectionOnModeChange` に2章の要件2の2行を判定の先頭に足し、JSDoc の判定の表（行の番号・行2の「グラデーションのモードからの切り替えなど」の例・呼ぶ側の説明）を直す。先頭の責務定義・置き場所の理由は変えない。
        *   `resolveCursorShape`：図形作成モードの `'crosshair'` の行を「図形作成モード・塗りつぶしツールのモード」にし（(0a)(0b) が先）、判定順の JSDoc と(3)の「ここへ来るのは…」の説明、「ツールごとにカーソルの形を変えない（例外…）」の例外に塗りつぶしツールを足す。
        *   `canEditGroups`・`resolveFolderButtonAction` の `group` の行・`resolveNudgeTarget` の図形の組の行に `OperationMode.FILL` を足し、JSDoc（「グラデーションのモードも受け付けるのは…」）を「グラデーション・塗りつぶしツールのモードも」に直す。
        *   `StyleEyedropper.js` の「待ち受けを操作モードにしない理由」の「InputTracker.setModeが選択を保つのは…だけで、ほかのモードへは選択集合を空にする」と「選択集合が空でないのは…」を、塗りつぶしツールのモード（選択を保って入り、選択・頂点の選択へ保って戻る）を含む今の決まりに合わせて直す（判定の正本は `SelectionKeepRules` と書き、列挙を写しすぎない）。ふるまいは変えない。
        *   テスト：どのモード（作成モードのペン・曲線ツール・フリーハンド・ほかの図形を含む）から `FILL` へも `true`、`FILL` から `SELECT`・`VERTEX`・`FILL` へ `true`、`CREATE`・`PAN`・`GRADIENT`・`UNDERLAY` へ `false`、今の行の結果は変わらない。`FILL` のカーソルは `'crosshair'`（パン中 `'grabbing'`・`Space` 押下中 `'grab'` が先）。`canEditGroups(FILL)` が真、`resolveFolderButtonAction` が `FILL` でまとまりがあれば `group`・無ければ `add`、`resolveNudgeTarget(FILL, …)` が図形の組。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク9」に作業内容を記入する。開発資料に影響が出たら追記する。
*   [x] タスク10: 塗りつぶしツールの当たりの決め方と、クリックの修飾キーの表を足す（`PointHitRules`・`FillToolRules`）
    *   **監査** : あり（新しい当たりの規則と新しいファイル）
    *   **対象ファイル** :
        *   `./js/core/PointHitRules.js` : 更新
        *   `./js/core/FillToolRules.js` : 新規
        *   `./test/core/PointHitRules.fillTool.test.js` : 新規
        *   `./test/core/FillToolRules.test.js` : 新規
    *   **作業内容** :
        *   `PointHitRules` に typedef `FillToolHit`（`{bodyId: string, targetId: string}`）と `findFillToolHit` を2章の要件3・4のとおり足す（`findBodyHit` と `mapCompoundsByShape`・`mapClipLayersByShape` を使い、輪郭・塗った内側・複合パス・切り抜きの計算を新しく書かない。`editableShapes` はインスタンスの `Set` にして引く。`shapes`・`editableShapes` を書き換えない）。JSDoc に「渡すのは見えている図形（ロックされた図形を含む）。選択集合を優先しない。最初に当たったのが変えられない図形なら、奥へ素通りせず `null`（何もしない）。複合パスの中の図形は一番下の図形を返し、中のほかの図形のロックは見ない」と、呼ぶ側（`InputTracker` のホバーとクリック。同じ関数を呼ぶので食い違わない）を書く。先頭の責務定義（3行以内）と `classifyPointHit` の JSDoc の「守る決まり」「importは…」の説明に塗りつぶしツールを足す。`classifyPointHit`・`classifyPenAltPointHit` は変えない。
        *   新規 `FillToolRules.js`：先頭に責務定義（例：「責務: 塗りつぶしツールのクリック（押して引かずに離す）で何をするか（修飾キー → 塗る・線を変える・塗りを拾う・線を拾う）を決める判定表を、状態を持たない関数として提供する。何もimportしない。DOMなし。」）と置き場所の理由（`InputTracker` は判定を持たず `node --test` で確かめられない、`main.js` は判定を持たない、`edit/` は入力を知らない。`PressActionRules` は押下の表で、クリックの修飾キーの表は別に置く）。`resolveFillClickAction(shiftKey, altKey)` と typedef `FillClickAction` を2章の要件3・4のとおり（`Ctrl` は受け取らない＝見ない。引数を書き換えず新しいオブジェクトを返す）。
        *   テスト：`findFillToolHit`（実物の図形・`VectorModel` の照会の結果か、それを組み立てた配列で）：手前から最初に当たる図形（選んでいる図形の輪郭を優先しない）、塗りのない閉じた図形・開いた線は内側・囲む範囲が当たらず奥へ進み、線には当たる、塗った図形は内側で当たる、`includeFill` が偽なら輪郭だけ、手前がロックされた図形なら奥に当たる図形があっても `null`、渡さない（隠れた）図形は素通り、複合パスの中の図形は一番下の図形の id（中のロックされた図形に当たっても一番下が変えられれば一番下）・一番下が変えられない複合パスは `null`・穴は奥へ素通り、切り抜かれる図形は見えている所だけ当たる、何も無い所は `null`。`resolveFillClickAction` の4通りと、`true` 以外の値を偽として扱うこと。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク10」に作業内容を記入する。開発資料に影響が出たら追記する。
*   [x] タスク11: 塗りつぶしツールのモードの押下・クリック・ホバーと、確定した図形の通知（`InputTracker`）
    *   **監査** : あり（入力の解釈の変更。テストを置けないファイル）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` : 更新
    *   **作業内容** :
        *   `FillToolRules` の `resolveFillClickAction` と `PointHitRules` の `findFillToolHit` を import し、非公開の `#findFillToolHit(point)`（受け渡しだけ。2章の要件3・4）を足す。
        *   typedef `InputAssist`・`NO_INPUT_ASSIST`・コンストラクタの関数でなければ既定へ置き換える所・コンストラクタとクラスの JSDoc の項目の列挙に、`paintFill`・`paintStroke`・`pickFill`・`pickStroke`（既定は `false`）と `applyNewShapeFillGradient`（既定は何もしない）を足す。
        *   `handleMouseMove`・`handleMouseDown`・`handleClick` に2章の要件3・4の枝を足す（押下はペンの押したまま引く押下と同じく `DragTracker` のセッションだけを始め、状態は変えない。押下の控え・ホバー・カーソルは今の流れのまま）。各ハンドラの判定順の JSDoc に塗りつぶしツールのモードの段を足す（`handleMouseDown` の (5b) の「頂点の選択・グラデーション・下絵のモードと選択モード以外」、`handleClick` の「…以外のモードでは IDLE のクリックを無視する」なども直す）。
        *   `handleClick` の DRAWING の確定（`commitDrawnLine` が偽のとき）を、`beginEdit` → 作成途中の図形を控える → `commitDraft` → 控えた図形があれば `applyNewShapeFillGradient(その id)` → `commitEdit` にする（JSDoc の確定の段に書く）。
        *   `canDeleteSelection`・`cancelDraftOrClearSelection` の(4) に `OperationMode.FILL` を足し、JSDoc（受理条件・判定順）とそれを写している `deleteSelection` の JSDoc・`deleteSelectionOrVertices` の JSDoc（`js/core/InputTracker.js:1327`「受理するのは選択モード・グラデーションのモード・図形作成モード」。行番号は計画時点）を直す。
        *   `setMode`・`getMode` の型の列挙（`'select'|'create'|…`）・`currentMode` のフィールドの型に `'fill'` を足し、`setMode` の JSDoc の(3)の「保つのはペン・曲線ツール・フリーハンドから…だけ」を「保つかは `SelectionKeepRules.keepsSelectionOnModeChange`（塗りつぶしツールのモードへ・から選択・頂点の選択へを含む）」の形に直す。先頭の責務定義（3行以内）に「塗りつぶしツールのモードのクリックは当たった図形の id を注入された補助へ渡すだけ」を収め、修飾キーの読み取りの用途の列挙に「塗りつぶしツールのクリックでShift・Altを規則の関数へ渡すこと」を足す。
        *   テストは置かない（開発資料3章）。`node --test`・`node tools/check-rules.js` が通ることを確かめる。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク11」に作業内容を記入する。開発資料に影響が出たら追記する。
*   [x] タスク12: 左のツールバーのボタンと配線（`index.html`・`main.js`）
    *   **監査** : あり（ファイルをまたぐ配線）
    *   **対象ファイル** :
        *   `./index.html` : 更新
        *   `./js/main.js` : 更新
    *   **作業内容** :
        *   `index.html`：2章の要件1のボタンを `#tool-eyedropper` の次に足し、`.tool-palette-group` の直前の CSS のコメントのまとまりの列挙に「塗りつぶし」を足す（スポイトの次）。
        *   `main.js`：`toolActions` に `[OperationMode.FILL]: () => selectModeTool(OperationMode.FILL)` を足す（`toolActions`・`selectModeTool`・`applyMode`・ツールバーの配線のコメントの列挙、`setMode` の注入のコメントに塗りつぶしを足す）。`InputTracker` の第7引数に `paintFill`・`paintStroke`・`pickFill`・`pickStroke`・`applyNewShapeFillGradient` を足し、`shapeStyleEditor` の同名のメソッドを呼ぶだけにする（`shapeStyleEditor` は後で宣言されるが、呼ばれるのは入力の操作中だけ、の前方参照のコメントを今の形で書く）。`EndpointSnapper` の生成に `applyNewShapeFillGradient: (shapeId) => { shapeStyleEditor.applyNewShapeFillGradient(shapeId); }`（同じ前方参照のコメント）を足す。`SnapshotAdapter` の `shouldRestoreSelection` に `|| inputTracker.getMode() === OperationMode.FILL` を足し、直前のコメントに塗りつぶしツールを足す。JSDoc の `mode` の型の列挙（`applyMode`・`selectModeTool`）に `'fill'` を足す。判定・計算を書かない。
        *   テストは置かない。`node --test`・`node tools/check-rules.js` が通ることを確かめ、`index.html` をブラウザで開いたときに `ToolPalette` の警告が出ない形（`#tool-fill` と `TOOL_IDS` の `'fill'` が対になる）であることをソースで確かめる。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク12」に作業内容を記入する。開発資料に影響が出たら追記する。
*   [x] タスク13: JSDoc の記載漏れと、「直前に使った値はグラデーションを持たない」「何も選んでいないときは線形・円形を押せない」などの古い記述が残っていないことを確かめ、作業レポートを完成させる
    *   **監査** : なし（確認とコメント・レポートの記入）
    *   **対象ファイル** :
        *   タスク1〜12で変えたファイル（JSDoc・コメントのみ。見つかったときだけ）
        *   `./js/edit/ShapeAlignEditor.js` : 更新（JSDoc のみ）
        *   `./js/edit/ShapeInserter.js` : 更新（JSDoc のみ）
        *   `./js/edit/PathVertexEditor.js` : 更新（JSDoc のみ）
        *   `./js/core/VertexEditRules.js` : 更新（JSDoc のみ）
        *   `./js/core/VectorModel.js` : 更新（JSDoc のみ。タスク2でも変える）
        *   `./_log/res/261214_1658_RES_Interrupt_Fill_Tool.md` : 更新
    *   **作業内容** :
        *   タスク1〜12で足した・変えた関数・メソッド・typedef・定数に JSDoc（引数・戻り値・責務）があり、先頭の責務定義が3行以内で実態と合うことを確かめる。
        *   `js/`・`test/` を `グラデーションを持たない`・`単色だけを持つ`・`linear: true` などで探し、今の塗りのグラデーションと食い違う記述（`StylePanelRules`・`ShapeStyleEditor`・`VectorModel`・`FillGradient.js`・`FillGradientRules` の JSDoc とテスト名）があれば直す（ふるまいは変えない）。操作モードの列挙（「選択・頂点の選択・キャンバス移動・グラデーション・下絵」の列挙など）が塗りつぶしを欠いて誤りになっている JSDoc・コメントがあれば直す。
        *   塗りつぶしツールのモードで選択集合を保つ（タスク9）・削除を受理する（タスク11）ようになって誤りになる、次の操作モードの列挙を直す（JSDoc のみ。行番号は計画時点。保つかの正本は `SelectionKeepRules.keepsSelectionOnModeChange`、削除の受理の正本は `InputTracker.canDeleteSelection` と書き、列挙を写しすぎない。ふるまいは変えない）：
            *   `js/edit/ShapeAlignEditor.js:39`（「選択集合が空でないのは選択モード・頂点の選択モード・グラデーションのモードと、作成モードのペン・曲線ツール・フリーハンドで描いたパスを選んでいる間」）と、同:42（「`InputTracker.setMode`が（ペン・曲線ツール・フリーハンドから選択モード・頂点の選択のモード・作成モードへの持ち替えを除き）選択集合を空にする」）。
            *   `js/edit/ShapeInserter.js:38`・`js/edit/PathVertexEditor.js:30`・`js/core/VectorModel.js:1155`（`addShapesWithNewIds` の前提）・同:1223（`replaceShape` の前提）の「選択集合が空でないのは選択モード・頂点の選択モード・グラデーションのモードと、作成モードの…だけ」。
            *   `js/core/VertexEditRules.js:23`（「切り取りの削除は選択モード・グラデーションのモード・作成モード（ペン・曲線ツール・フリーハンドで選んだパス）だけ受理する`InputTracker.canDeleteSelection()`」）。
            *   計画時に `js/` を `選択集合が空でないのは`・`選択集合を空に`・`canDeleteSelection`・`グラデーションのモード` で探した結果、同じ種類の列挙はこれらと、タスク9で直す `js/edit/StyleEyedropper.js:30・31`、タスク11で直す `js/core/InputTracker.js:1327`（`deleteSelectionOrVertices` の JSDoc の「受理するのは選択モード・グラデーションのモード・図形作成モード」）、タスク12で直す `js/main.js` の `shouldRestoreSelection` の直前のコメントだけ。`js/core/VertexHandleRules.js:33`（「作成モードで選択集合が空でないのはペン・曲線ツール・フリーハンドの間だけ」）は作成モードの中の話で誤りにならないので変えない。
        *   RES の4章の各タスクの記入がそろっていることを確かめ、5章の懸念事項を最新にする。`node --test`（`fail 0`）・`node tools/check-rules.js`（終了コード0）を確かめる。
*   [x] タスク14: 各タスクで記録した『開発資料の更新予定』を確認し、開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新（2章の『開発資料の更新予定』に追記があったときだけ）
    *   **作業内容** :
        *   2章の『開発資料の更新予定』を確かめ、「特になし」のままなら資料を変えずに完了とし、4章にその旨を書く。追記があれば、資料冒頭の記載基準に従い、層の地図・責務の持ち主・ソースの引き方が変わる分だけを今の形で書く（ファイルの責務・決まり・手順・Phase の番号・経緯は書かない）。import の表を変えたときは `node tools/check-rules.js` が終了コード0であることを確かめる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 今の塗りのグラデーション（種類と2色）の値の規則を `FillGradientRules` に足す
*   **作業内容** :
    *   `js/edit/FillGradientRules.js`：typedef `FillGradientTemplate`・`FillTemplateTypePlan` と、公開関数 `createFillGradientTemplate`（凍結）・`readFillGradientTemplate`（凍結）・`placeFillGradientTemplate`・`planFillTemplateTypeChange`・`replaceGradientTemplateColor`（凍結）を足した。`planFillTypeChange` の色の決め方を非公開の `resolveFillTypeChangeColors` に切り出し、両方の plan 関数が使う（`planFillTypeChange` の結果は同じ。既存テストはそのまま通る）。先頭の責務定義・決まりのコメントを更新した。
    *   `test/edit/FillGradientRules.test.js`：新しい関数のテストを足した（凍結・新しいオブジェクト・引数不変、`placeSampledFillGradient` との一致、`planFillTypeChange` と同じ色を返す12ケース、`replaceGradientTemplateColor` の両側）。
    *   `node --test`（全件合格）・`node tools/check-rules.js`（合格）を確認済み。
    *   `planFillTemplateTypeChange` の戻り値は `{template, color?}`（RES 指定どおり）。`template` は種類と2色の凍結値で、単色への切り替えは `template: null`・`color: 始まりの色`。

### タスク2: 今の塗りにグラデーションを持たせる（`VectorModel` の `NewShapeStyle`）
*   **作業内容** :
    *   `js/core/VectorModel.js`：typedef `NewShapeStyle` に `fillGradientTemplate`、`DEFAULT_NEW_SHAPE_STYLE`（`null`）・`NEW_SHAPE_STYLE_KEYS` に追加。`updateNewShapeStyle`・`startDraft`・`replaceDraft`・`#toShapeStyle`・`#toDraftStyle`・`DEFAULT_NEW_SHAPE_STYLE` の JSDoc を計画どおり直した（処理は変えず、作成途中の図形は `fillGradient: null` のまま）。
    *   `js/shapes/FillGradient.js`：先頭の決まりのコメントのみ追記。
    *   テスト：`VectorModel.fillGradient.test.js` に既定値・更新と通知・作成途中の図形が単色のままのテストを足し、`VectorModel.style.test.js` と `ShapeStyleEditor.test.js`（12か所）の `getNewShapeStyle()` 全体比較に `fillGradientTemplate: null` を足した。
    *   `node --test`（全件合格）・`node tools/check-rules.js`（合格）を確認済み。

### タスク3: 何も選んでいないときの塗りの設定の表示を、今の塗りのグラデーションから求める（`StylePanelRules`）
*   **作業内容** :
    *   `js/edit/StylePanelRules.js`：typedef `PanelNewShapeStyle` に `fillGradientTemplate`（省略可・`null`/省略＝単色）を足した。`buildFillSettingsView` に第4引数 `template` を足し、選んでいないときは種類を `template ? template.type : 'solid'`・3つとも押せる、色の欄・見本・`opensPanel` を今の塗りの2色から決める（選んでいるときは `template` を見ず結果は同じ）。`buildGradientColorView` は色の文字列の並び（描画順）と控えの色から求める形に直し、図形（`readGradientStartColor`・`readGradientEndColor` で読んだ並び）と今の塗り（1色）で共有した。`buildStylePanelView` は選んでいないとき `newShapeStyle.fillGradientTemplate ?? null` を渡す。関連 JSDoc を直した。
    *   `test/edit/StylePanelRules.test.js`：選んでいないときの期待を新しい決まりに直し、今の塗りが単色・線形/円形・読めない色・選んでいるときは見ない、のテストを足した。
    *   `node --test`（6700件合格）・`node tools/check-rules.js`（合格）を確認済み。

### タスク4: `applyStyle` の組み立てを切り出し、`D`・スポイトで今の塗りのグラデーションも当てる（`ShapeStyleEditor`）
*   **作業内容** :
    *   `js/edit/ShapeStyleEditor.js`：`applyStyle` の図形へ当てる値の組み立てを非公開の `#collectStyleChanges(style, targets)`（反映先が無ければ空配列）に、直前に使った値への写し方を `#toNewShapeStylePatch(style)` に切り出した。`applyStyle` は入口で `fillGradient` のキーを持てば `readFillGradientTemplate` で種類と2色にした写しを作って2つへ渡し、組み立て内のグラデーションは `placeFillGradientTemplate` で置く。`#toNewShapeStylePatch` は `fillGradient` のキーを持つとき `fillGradientTemplate` にその値（`null` 含む）を入れ、`fillColor` が文字列なら始まりの色にそろえる。`placeSampledFillGradient` の import をやめ、`readFillGradientTemplate`・`placeFillGradientTemplate` を import。`applyStyle`・`resetColors`・クラスの JSDoc を直した。
    *   テスト：`ShapeStyleEditor.fillGradient.test.js` に今の塗りのグラデーション（選んでいない／選んでいる・単色の手本で `null`・塗りOFFの手本・キー無しは不変・`resetColors`）、`StyleEyedropper.test.js` に実物のスポイト（グラデーションの図形・複合パス）で今の塗りが変わるテストを足した。既存テストは変更不要で通った。
    *   `node --test`（6708件合格）・`node tools/check-rules.js`（合格）を確認済み。
    *   `#collectStyleChanges` は `style` の `fillGradient` を `FillGradientTemplate|null` として読む。呼び出し側（タスク6の塗りつぶしツール）は同じ形で渡すこと。

### タスク5: 塗りの種類・グラデーションの色の変更を今の塗りに覚える（何も選んでいないときも選べる）（`ShapeStyleEditor`）
*   **作業内容** :
    *   `js/edit/ShapeStyleEditor.js`：非公開の `#rememberFillFromSelection()`（`getPanelView()` の `swatchGradient` から今の塗りへ。有無は「あり」）を足した。`setFillType` は選んでいないとき `planFillTemplateTypeChange` で今の塗りだけを変えて `true`（図形・履歴は変えない）、選んでいるときは記録後に `#rememberFillFromSelection()`。`COLOR_ITEMS` の項目の形を `newShapeStyle`・`requiresTargets` から `newStyleKeys`（控えて戻すキーの並び）・`newStylePatch(color, newStyle)`（反映先が無いときに映す今の塗りの patch）・`canOpenWithoutTargets(newStyle)`・`remembersFromSelection`・`enabledKey`（`#setEnabled` 用）に直し、`beginColorEdit`・`previewColorEdit`・`#restoreColorEdit` を表引きで動かした（`#finishColorEdit` は変更なし）。グラデーションの色の欄は、選んでいないとき今の塗りがグラデーションなら開け、映すたびに今の塗りの色（始まりなら `fillColor` も）が変わり、［キャンセル］で戻り、動かさない［OK］は今の塗りを変えない。ハンドルを引く記録は今の塗りを変えない。クラス・`COLOR_ITEMS`・`setFillType`・`beginColorEdit`・typedef `ColorEditSession` の JSDoc を直した。
    *   `test/edit/ShapeStyleEditor.fillGradient.test.js`：選んでいないときの `setFillType`、選んでいるときの今の塗りへの覚え（混在含む）、グラデーションの色の欄（選んでいない／選んでいる・キャンセル・OK）、ハンドル操作で今の塗りが変わらないテストを足し、変わった決まりの既存テスト3件を直した。`ShapeStyleEditor.test.js` は変更不要。
    *   `node --test`（6716件合格）・`node tools/check-rules.js`（合格）を確認済み。

### タスク6: 塗りつぶしツールの実体（塗る・線を変える・拾う）と、描き終えた図形に今の塗りのグラデーションを置く手順（`ShapeStyleEditor`）
*   **作業内容** :
    *   `js/edit/ShapeStyleEditor.js`：公開メソッド `paintFill`・`paintStroke`・`pickFill`・`pickStroke`（戻り値は受理したか。冒頭で `#finishColorEdit()`）と `applyNewShapeFillGradient(shapeId)`（`#finishColorEdit`・`#recordEdit` を呼ばず、`model.getShapes()` の図形そのものへ `updateShapeStyles` 1回）を足した。非公開の `#resolveToolTargets(shapeId)`（`getEditableShapes()` から探して `resolveStyleTargets` で読み替え。無ければ `null`）と `#applyToolChanges(changes)`（変更があれば `#recordEdit` で1件）を足した。組み立ては `#collectStyleChanges`、今の塗り・線への写し方は `#toNewShapeStylePatch` を共有（`sampleStyleFromShape` を import）。先頭の責務定義・クラス・コンストラクタの JSDoc（`getEditableShapes`・`measureGeometryBounds` の呼ぶ場面・反映先が選択でないメソッド）を直した。
    *   `test/edit/ShapeStyleEditor.fillTool.test.js`（新規・16件）：単色・グラデーション（初めの向き・範囲）・塗りなし、開いた線、複合パス（一番下の図形・外枠は複合パス全体）、ロック・無いid、`paintStroke` の有無と色だけ、`pickFill`・`pickStroke`（図形・履歴不変）、`applyNewShapeFillGradient`（編集操作を開閉しない・単色/`null`/無い図形は何もしない・複合パスの一番下は変えない）。
    *   `node --test`（6732件合格）・`node tools/check-rules.js`（合格）を確認済み。

### タスク7: ペン・曲線のツール・フリーハンドで描き終えた線の確定で、今の塗りのグラデーションを置く補助を呼ぶ（`EndpointSnapper`）
*   **作業内容** :
    *   `js/edit/EndpointSnapper.js`：コンストラクタに省ける `applyNewShapeFillGradient`（省くと何もしない関数）を足して非公開フィールドに持ち、`#commitDrawnShape` を `replaceDraft` → `beginEdit` → `commitDraft` → `applyNewShapeFillGradient(shape.id)` → `commitEdit` → `setSelection` にした。`#reflectDrawnJoin` は変えていない（呼ばない）。`#commitDrawnShape`・コンストラクタ・クラスの「依存の制約」の JSDoc を直した。
    *   `test/edit/EndpointSnapper.freehand.test.js`：`setup` に注入の引数を足し、フリーハンドの確定・ペンの吸い付きなしの線・始点で閉じた線で `begin` → `apply` → `commit` の順に1回呼ばれること、描き足しでは呼ばれないこと、省いても確定することのテスト4件を足した。
    *   `node --test`（6736件合格）・`node tools/check-rules.js`（合格）を確認済み。

### タスク8: 塗りつぶしツールの操作モード・ツールの識別子・オプションバーのまとまり・キー `F` を足す
*   **作業内容** :
    *   `InputModes.js`：`OperationMode.FILL: 'fill'` と JSDoc を足した。`ToolRules.js`：`TOOL_IDS`（スポイトの次・グラデーションの前）・`resolveActiveTool`・JSDoc（責務定義・識別子の約束・足さない名前・`#tool-fill`）を直した。`OptionBarGroupRules.js`：`GROUPS_BY_TOOL` に `FILL → ['style']` と JSDoc。`KeyboardShortcuts.js`：`KeyF` の行（`KeyG` の次）と `SHORTCUT_BINDINGS` 直前の JSDoc を足した。
    *   テスト：`InputModes`・`ToolRules`（並び・位置の期待を1つずらし、`resolveActiveTool(FILL)` を足した）・`OptionBarGroupRules`（表の2か所に `FILL`）・`KeyboardShortcuts.keydown`（`F` 単体・`Ctrl`/`Meta`/`Shift`/`Alt`+`F`・リピート）。
    *   `node --test`（6741件合格）・`node tools/check-rules.js`（合格）を確認済み。

### タスク9: 持ち替えで選択を保つ決まり・カーソル・選択集合に働く操作のモードの一覧に、塗りつぶしツールを入れる
*   **作業内容** :
    *   `SelectionKeepRules.keepsSelectionOnModeChange`：判定の先頭に「`toMode` が `FILL` → `true`」「`fromMode` が `FILL` → `toMode` が `SELECT`・`VERTEX` のとき `true`、それ以外 `false`」を足し、JSDoc の判定の表（行番号を4行に）を直した。`CursorShapeRules.resolveCursorShape`：`FILL` を図形作成モードと同じ行で `'crosshair'`（(0a)(0b) が先）にし、判定順・(3)・例外の JSDoc を直した。`GroupCommandRules`（`canEditGroups`・`resolveFolderButtonAction` の `group`）・`NudgeTargetRules.resolveNudgeTarget` に `FILL` を足し JSDoc を直した。`StyleEyedropper.js` の「待ち受けを操作モードにしない理由」を、列挙を写さず正本（`SelectionKeepRules`・`InputTracker.canDeleteSelection`）を指す形に直した（JSDoc のみ）。
    *   テスト：4つのテストファイルに、どのモードから `FILL` へも保つ・`FILL` から `SELECT`・`VERTEX` へ保ち他へ外す、`FILL` のカーソル `'crosshair'`（パン・スペースが先）、`canEditGroups`・`resolveFolderButtonAction`・`resolveNudgeTarget` の `FILL` を足した。
    *   `node --test`（6748件合格）・`node tools/check-rules.js`（合格）を確認済み。

### タスク10: 塗りつぶしツールの当たりの決め方と、クリックの修飾キーの表を足す（`PointHitRules`・`FillToolRules`）
*   **作業内容** :
    *   `js/core/PointHitRules.js`：typedef `FillToolHit` と `findFillToolHit` を足した（`findBodyHit(shapes, () => false, …)` で手前から最初の図形を求め、複合パスの中なら `baseEditable` が真のとき `compound.shapes[0]` を `targetId` に、複合パスの外なら `editableShapes` の `Set` に入っているときだけ返す）。先頭の責務定義・`classifyPointHit` の JSDoc の import・守る決まりに塗りつぶしツールを足した。`classifyPointHit`・`classifyPenAltPointHit` は変えていない。
    *   `js/core/FillToolRules.js`（新規）：`resolveFillClickAction(shiftKey, altKey)` と typedef `FillClickAction`（`true` のときだけ真。何も import しない）。
    *   テスト：`test/core/PointHitRules.fillTool.test.js`（新規・13件。実物の `VectorModel`）、`test/core/FillToolRules.test.js`（新規・3件）。
    *   `node --test`（6764件合格）・`node tools/check-rules.js`（合格）を確認済み。

### タスク11: 塗りつぶしツールのモードの押下・クリック・ホバーと、確定した図形の通知（`InputTracker`）
*   **作業内容** :
    *   `js/core/InputTracker.js`：`findFillToolHit`・`resolveFillClickAction` を import し、非公開の `#findFillToolHit(point)`（`getVisibleShapes`・`getEditableShapes`・許容誤差・`!#isFillHitExcluded()`・複合パス・切り抜きの層を渡すだけ）と `#beginFillPress(event)`（`DragTracker` のセッションだけ。`threshold: DRAG_START_THRESHOLD`・`suppressClick: 'whenMoved'`・コールバック無し）を足した。
    *   `InputAssist` の typedef・`NO_INPUT_ASSIST`・コンストラクタの既定への置き換え・JSDoc の項目の列挙に `paintFill`・`paintStroke`・`pickFill`・`pickStroke`（既定 `false`）と `applyNewShapeFillGradient`（既定は何もしない）を足した（列挙に抜けていた `notifyInsertionMarkerChange` も併せて揃えた）。
    *   `handleMouseMove`（IDLE かつ `FILL`：当たれば `setHovered(bodyId)`・なければ `clearHovered()`、`#updateCursor()` で終わる）・`handleMouseDown`（IDLE かつ `FILL` は `#beginFillPress` で終了。`Space`・中ボタン・パンの判定は今のとおり先）・`handleClick`（IDLE かつ `FILL`：当たりが `null` なら何もせず、そうでなければ修飾キーの種類に応じて補助へ `targetId` を渡す。選択は変えない）に枝を足し、各 JSDoc の判定順（(5a)(5b)・ホバーの段・クリックの段・無視するモードの列挙）を直した。
    *   `handleClick` の DRAWING の確定を `beginEdit` → `model.getDraftShape()` を控える → `commitDraft` → 控えた図形があれば `applyNewShapeFillGradient(その id)` → `commitEdit` にした（id は `commitDraft` が控えた図形のオブジェクトへ付けるので、控えたオブジェクトの `id` を `commitDraft` の後に読む）。JSDoc の確定の段に書いた。
    *   `canDeleteSelection`・`cancelDraftOrClearSelection` の(4) に `OperationMode.FILL` を足し、`canDeleteSelection`・`deleteSelection`・`deleteSelectionOrVertices`・`cancelDraftOrClearSelection` の JSDoc を直した。
    *   `setMode`・`getMode` の型の列挙・`currentMode` の型に `'fill'` を足し、`setMode` の JSDoc の(3)を、保つかの正本が `SelectionKeepRules.keepsSelectionOnModeChange` である書き方に直した。先頭の責務定義とクラスの JSDoc に、塗りつぶしツールのクリックで Shift・Alt を規則の関数へ渡すことと、当たった図形の id を補助へ渡すだけであることを足した。
    *   テストは置かない（開発資料3章）。`node --test`（6764件合格）・`node tools/check-rules.js`（合格）を確認済み。

### タスク12: 左のツールバーのボタンと配線（`index.html`・`main.js`）
*   **作業内容** :
    *   `index.html`：`#tool-eyedropper` の次に `<button id="tool-fill" … title="塗りつぶし (F)">🪣</button>` を足し、`.tool-palette-group` の直前の CSS のコメントの列挙に「塗りつぶし」を足した。`#tool-fill` と `TOOL_IDS` の `'fill'`（並びもスポイトの次・グラデーションの前）が対になることをソースで確かめた（`ToolPalette` の警告は出ない形）。
    *   `js/main.js`：`toolActions` に `[OperationMode.FILL]: () => selectModeTool(OperationMode.FILL)` を足した。`InputTracker` の第7引数に `paintFill`・`paintStroke`・`pickFill`・`pickStroke`・`applyNewShapeFillGradient`（`shapeStyleEditor` の同名のメソッドを呼ぶだけ。前方参照のコメント付き）、`EndpointSnapper` の生成に `applyNewShapeFillGradient` を足した。`SnapshotAdapter` の `shouldRestoreSelection` に `|| inputTracker.getMode() === OperationMode.FILL` を足し、直前のコメントに塗りつぶしツールを足した。`applyMode`・`selectModeTool` の JSDoc の `mode` の型に `'fill'` を足し、`applyMode`・`selectModeTool`・`toolActions`・`shortcutActions.setMode` のコメントの列挙に塗りつぶし（キー `F`）を足した。判定・計算は書いていない。
    *   テストは置かない。`node --test`（6764件合格）・`node tools/check-rules.js`（合格）を確認済み。

### タスク13: JSDoc の記載漏れと古い記述の確認、作業レポートの完成
*   **作業内容** :
    *   `js/`・`test/` を `グラデーションを持たない`・`単色だけを持つ`・`linear: true`・`常に単色` などで探した。今の塗りのグラデーションと食い違う記述は無かった（`VectorModel`・`StylePanelRules`・`ShapeStyleEditor`・`FillGradient.js` は前のタスクで直済み。テスト名の「単色だけ」は図形の塗りが単色の意味で誤りでない）。
    *   選択集合を保つ・削除を受理するモードの列挙に塗りつぶしツールのモードを足した（JSDoc のみ）：`ShapeAlignEditor.js`（2か所。行42は列挙をやめ、正本 `SelectionKeepRules.keepsSelectionOnModeChange` を示す形にした）、`ShapeInserter.js`、`PathVertexEditor.js`、`VectorModel.js`（`addShapesWithNewIds`・`replaceShape`）、`VertexEditRules.js`。`InputTracker.js`・`StyleEyedropper.js`・`main.js`・`GroupCommandRules.js`・`InputModes.js`・`CursorShapeRules.js` は前のタスクで直済み。`VertexHandleRules.js:33`・`SelectionKeepRules.js` 行21 は誤りにならないので変えない。
    *   4章のタスク1〜12の記入がそろっていることを確かめ、5章の懸念事項は最新（追記なし）。`node --test`（6764件・fail 0）・`node tools/check-rules.js`（終了コード0）を確認済み。開発資料への影響なし。

### タスク14: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **作業内容** :
    *   2章の『開発資料の更新予定』を確かめた。「特になし」のままで、タスク1〜13の記入にも追記は無かった。よって `PROJECT_ARCHITECTURE.md` は変えず、`node tools/check-rules.js` も実行していない（import の表を変えていないため）。

### 通しの監査の修正
*   **作業内容** :
    *   指摘1：`test/edit/ShapeStyleEditor.fillGradient.test.js` の「色がそろわないときの［OK］（動かさない）で表示中の色にそろう」に、`beginColorEdit` の前に `getNewShapeStyle()` を `structuredClone` で控え、`commitColorEdit` の後に `deepEqual` で比べる assert を足した。
    *   指摘2：`js/core/VectorModel.js` の `getNewShapeStyle()` の JSDoc を「浅い写し（`fillGradientTemplate` はモデルの中と同じ参照。凍結済みで呼び出し側は書き換えない）」に直した（コードは不変）。
    *   指摘3：`js/edit/ShapeStyleEditor.js` の `pickStroke` を `sampleStyleFromShape(targets.shapes[0]).strokeColor` に直した。複合パスの中は `resolveStyleTargets` が `shapes`・`fillShapes` とも一番下の図形にするので、`pickFill` と同じ図形を読む。
    *   指摘4：`test/core/KeyboardShortcuts.keydown.test.js:10`（`SHAPE_TYPES, ShapeFactory`）と `test/core/ToolRules.test.js:104`（`7 + SHAPE_TYPES.length`）の空白を元の書式に戻した。
    *   `node --test`（6764件・fail 0）・`node tools/check-rules.js`（終了コード0）を確認済み。

## 5. 懸念事項・要確認ポイント
*   **【関係する範囲】の外で読んだソースと理由**（計画時）：
    *   `js/core/GroupCommandRules.js`・`js/core/NudgeTargetRules.js`・`js/core/ItemListRules.js`（`OperationMode.GRADIENT` を見る判定の一覧を探すため。「グラデーションのモードと同じく働く」操作のうち、フォルダにまとめる・矢印キーがこの2つの規則でモードを見ていたので、タスク9で `FILL` を足す。一覧の行の押下はグラデーションのモードと同じく何もしないので変えない）。
    *   `js/edit/EndpointSnapper.js`（作成途中の図形の `commitDraft` の呼び出し元を探すため。描き終えた線の確定 `#commitDrawnShape` がここにあるので、タスク7で通知を足す）。
    *   `js/core/DragTracker.js`（押して引いたときに click を抑止する方法の確認。`begin` の `suppressClick: 'whenMoved'` を使う）、`js/core/CanvasManager.js` の `render` のホバーの描き方（`hoveredId` の図形1つの `drawHover`。複合パスの中は当たった図形をホバーにすれば選択のツールと同じ見た目になることの確認）、`js/wiring/MenuBarWiring.js`・`js/core/UnderlayToolRules.js` の `acceptsShapePaste`（メニュー・貼り付けがモードを見る所の確認。変えない）、`js/core/ShapeFactory.js` の図形種別の表（`'fill'` が図形種別に無いことの確認）、`js/main.js` の `SnapshotAdapter` の生成（`shouldRestoreSelection` がモードを見ていたので、タスク12で `FILL` を足す）。
    *   `js/edit/ShapeAlignEditor.js`・`js/edit/ShapeInserter.js`・`js/edit/PathVertexEditor.js`・`js/core/VertexEditRules.js`（`js/` を `選択集合が空でないのは`・`選択集合を空に`・`canDeleteSelection`・`グラデーションのモード` で検索し、選択集合を持つモード・削除を受理するモードの列挙を探すため。見つかったのは `ShapeAlignEditor.js:39・42`、`ShapeInserter.js:38`、`PathVertexEditor.js:30`、`VertexEditRules.js:23` の JSDoc（行番号は計画時点）。塗りつぶしツールのモードで選択を保つ（タスク9）・削除を受理する（タスク11）ようになるとこれらの列挙が誤りになるので、タスク13で JSDoc だけを直し、ふるまいは変えない。`PathVertexEditor` は REQ の【関係しない】の「頂点の選択・パスツールの操作」の層だが、変えるのは JSDoc の列挙だけ）。
*   **作成途中の図形の見た目**：今の塗りがグラデーションのとき、四角・円・閉じていく線を描いている間は始まりの色の単色で見え、描き終えた時点でグラデーションになる（REQ が計画に任せた点。`VectorModel` に初めの向き・範囲を持ち込まないため）。テストプレイ6で違和感があれば報告してほしい。
*   **塗りなしで塗るとき**：`fillColor` だけを `null` にし、図形が持っていたグラデーションの値は残す（オプションバーで塗りを「なし」にしたときと同じ。見た目は塗りなし）。後でその図形の塗りを「あり」にすると元のグラデーションに戻る。
*   **ロック・一番下が変えられない複合パスでの拾うクリック**：塗る・線を変えるだけでなく、`Alt`・`Shift`＋`Alt` の拾うクリックも何もしない（当たった先が無いときは補助を呼ばない形にそろえた）。
*   **今の塗りを覚えるときの有無**：選んだ図形の塗りの種類・グラデーションの色を変えたとき、選んでいないときに塗りの設定で種類・グラデーションの色を変えたときは、今の塗りの有無を「あり」にする（単色の塗りの色を変えると今の塗りが「あり」になる今の決まりと同じ。テストプレイ11で、既定の「塗りなし」のまま図形の塗りを円形にしても、何も選ばない状態で塗りが円形の「あり」になるため）。混在のときは一番手前のグラデーションの図形の種類と2色（塗りの色の欄の見本と同じ値）を覚える。カラーピッカーを動かさずに［OK］で混在の色をそろえたときは今の塗りを変えない（単色の塗りの色の欄と同じ）。
*   **`placeSampledFillGradient`**：`ShapeStyleEditor` は `placeFillGradientTemplate` を使うようになり、`placeSampledFillGradient` を呼ぶのはテスト（`FillGradient.agreement.test.js` など）だけになる。削除はREQの範囲外のため残す（同じ計算は `createInitialFillGradient` の1か所のまま）。
*   **`EndpointSnapper` を変えること**：REQ の【関係する範囲】に挙がっていないが、描き終えた線の確定がここにあり、通知を足さないとペン・曲線のツール・フリーハンドで閉じた線にグラデーションが付かない（要件5）。注入を1つ足し、`#commitDrawnShape` の順番に1行足すだけにした。
*   **`Shift`＋`Alt`**：Windows で複数の入力言語を入れていると、`Alt`＋`Shift` が入力言語の切り替えになることがある（OS の設定）。本REQでは対処しない。テストプレイで切り替わって困るときは発注者に報告する。
*   **目視で確かめてほしい所**（`node --test` で確かめられない）：左のツールバーの `🪣` の位置と押し込み、塗りつぶしツールの間のカーソル（`crosshair`）・ホバーの強調（複合パスの中は当たった図形の強調）・外枠が出ないこと、押したまま引いて離しても塗られないこと、`Space`＋ドラッグ・中ボタン・ホイールが働くこと、`F`／`V` の持ち替えで選択が残ること、描き終えた四角・円・閉じた線にグラデーションが付くこと。
*   **タスク3の注意点**：`PanelNewShapeStyle.fillGradientTemplate` は省略可（既存の呼び出し・テストが持たなくても `null` 扱い）。選んでいないときの色の欄の控えの色は今の塗りの `fillColor`（読めなければ覚えている色）で、グラデーション時はタスク5で `fillColor` を始まりの色にそろえるので始まりの色の欄と一致する。開発資料への影響なし。
*   **タスク5の注意点**：選んでいるときのグラデーションの色の欄は、映すたびに `#rememberFillFromSelection()`（混在なら一番手前のグラデーションの図形の値）で覚えるので、［キャンセル］は控えた値（`originalNewStyle`）を `updateNewShapeStyle` へ丸ごと戻す。`#setEnabled` は表の `enabledKey` を使う（グラデーションの項目は `null` で `#setEnabled` の対象外）。開発資料への影響なし。
*   **タスク6の注意点**：`pickFill` は手本の塗りがOFF（`fillColor: null`）でも `fillGradientTemplate` に図形のグラデーションを覚え、有無を `false` にする（`applyStyle` と同じ写し方）。`applyNewShapeFillGradient` の外枠は `#fillExtentBounds` なので、複合パスの一番下の図形そのものへ置く場合だけ複合パス全体の外枠になる。開発資料への影響なし。
*   **タスク6の監査修正**：`ShapeStyleEditor` のクラス JSDoc の「識別子の「Panel」」の行頭に ` * ` を戻し、`ShapeStyleEditor.fillTool.test.js` の `applyNewShapeFillGradient` 最初のテストから未使用の `editor` と `assert.ok(editor)` を外した。
*   **タスク11の注意点**：塗りつぶしツールのホバーは `#findFillToolHit` の `bodyId`（複合パスの中は当たった図形）、塗る・拾う先は `targetId`（複合パスなら一番下の図形）で、`handleMouseMove`・`handleClick` が同じ入口を呼ぶ。押下は `DragTracker` のセッションだけを始めるので、閾値を超えて引いた後の click は抑止される。DRAWING の確定で `applyNewShapeFillGradient` に渡す id は、`commitDraft` が付ける id なので控えた図形のオブジェクトを `commitDraft` の後に読む（`getDraftShape()` は `commitDraft` の後は `null`）。`InputTracker` にテストを置けないため、目視（塗る・Shift・Alt・Shift+Alt のクリック、引いても塗れない、四角・円・弧を描き終えたときに今の塗りのグラデーションが付き取り消し1件、塗りつぶしツールでの削除・Esc）で確かめてほしい。
