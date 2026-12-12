# RES: 作業計画・作業レポート (Interrupt) : 選んでいる図形以外を半透明（選んでいる・描いている図形のほかを薄く表示し、表示メニューで切り替える。左のツールバーに区切り線を足す）
* 参照元REQ: `./_log/req/261211_0938_REQ_Interrupt_Dim_Unselected_Shapes.md`

## 1. 作業目的
図形を選んで直しているときや描いているとき、ほかの図形と見分けにくい。選んでいる図形・描いている図形（以下「さわっている図形」）のほかを、まとめて不透明度50%で表示して、今さわっている図形を目立たせる。表示メニューの「選択パス以外を半透明にする」でON・OFFを切り替える（ページを開いたときはON。保存しない）。
あわせて、左のツールバーのツールの並びを見やすくするため、パスを描く・直すツール（ペン・曲線ツール・点の追加・点の削除・点の切り替え）と、弧・矩形・円のツールの間に区切り線を入れる。
画面の表示だけの変更で、作業データ・書き出し（JS）・PNG出力・キャンバスの一覧のサムネイル・取り消し/やり直しには影響しない。

## 2. アーキテクチャ設計

全体の流れ（判定は規則、照会と受け渡しは `main.js`、描くのは `CanvasManager`）：
`displayState.getState().dimUnselected`・`model.getSelectedIds()`・`model.getDraftShape()`・`inputTracker.getDrawnLineAnchorView()`
→（`main.js` の `renderCurrentState` が新しい規則 `resolveFocusShapeIds` に渡すだけ）→ さわっている図形のidの集合（薄くしないときは `null`）
→ `canvasManager.render` の新しい引数 `focusShapeIds`
→（`CanvasManager` が `buildDrawUnits` の結果と一緒に新しい規則 `splitDimRuns` に渡す）→ 続けて並ぶ単位の並び（薄くするか＋単位の配列）
→ 薄くする並びは `OpacityLayerRenderer.drawWithOpacity` で50%をかけてまとめて描き、ほかは今のまま描く。

### 要件1: 選んでいる図形以外を薄くする
*   **新しい規則のファイル** `js/core/DimUnselectedRules.js`（状態を持たず、DOM・Canvas に触れない。何も import しない。JSDoc の型参照 `import('./CompoundPathRules.js').DrawUnit` だけを使う）。関数は2つ。
    *   `resolveFocusShapeIds({ enabled, selectedIds = [], draftShape = null, drawnLineHandles = [] })` → `Set<string>|null`
        *   判定の順：
            1. `enabled !== true` なら `null`（薄くしない。切り替えがOFF。真偽値でない値もOFFの扱い）。
            2. 集合 `focus` を作る：`selectedIds` のidすべてと、`drawnLineHandles` の各項目のうち `shapeId` が文字列のもの（描き足す元の線。作成途中の線の項目は `shapeId: null` なので入らない）。
            3. `focus` が空で、`draftShape` が `null`・`undefined` なら `null`（何も選んでおらず描いてもいない）。
            4. それ以外は `focus`（描き足していない描いている途中は空の集合＝見えている図形をすべて薄くする）。
        *   引数を書き換えない。毎回新しい `Set` を返す。
        *   JSDoc に書くこと：薄くするかの判定の唯一の箇所であること、さわっている図形＝選択集合の図形（フォルダを選んでいるときは中の図形が選択集合に入っている）と描き足す元の線であること、描き足す元の線のidは線を引いている途中の点の一覧（`VertexHandleRules.collectDrawnLineHandles` の結果＝`InputTracker.getDrawnLineAnchorView()`）の `shapeId` から得て、同じ判定を別に書かないこと、作成途中の図形は `CanvasManager` が全図形・ハンドルの後に重ねて描くので集合に入れない（薄くならない）こと、図形の作成を始めるとき選択は外れる（`InputTracker` の描き始めの `clearSelection`）ので描いている途中の集合は描き足す元の線だけになること、使う側（`main.js` の `renderCurrentState` → `CanvasManager.render` の `focusShapeIds`）。
    *   `splitDimRuns(units, focusShapeIds)` → `Array<{dimmed: boolean, units: DrawUnit[]}>`
        *   `focusShapeIds` が `null`（`Set` でない値も同じ）なら、`units` が空でなければ `[{ dimmed: false, units: [...units] }]`、空なら `[]`（今と同じ描き方になる）。
        *   それ以外は、いちばん外の描く単位ごとに「単位の `shapes`（中の葉の図形すべて）のどれかの `id` が `focusShapeIds` にあれば薄くしない、無ければ薄くする」を決め、描画順のまま、同じ値が続く単位を1つの並びにまとめる。
        *   引数を書き換えない（返す配列・並びの `units` は新しい配列。中の単位のオブジェクトは渡されたものをそのまま入れる）。単位の `kind` を見ない（`shapes` と図形の `id` だけを読む）。
        *   JSDoc に書くこと：どの単位を薄くするか・続けて並ぶ単位のまとめ方の唯一の箇所であること、複合パス・不透明度が100%未満のフォルダ・切り抜きのフォルダは1つの単位なので、中の図形を1つ選べばまとまり全体がふつうに描かれること、不透明度が100%のフォルダは描く単位にならないので中の図形ごとに決まること（`CompoundPathRules.buildDrawUnits`）、描画順を変えないこと、使う側（`CanvasManager.render`）。
*   **`CanvasManager.render`**（`js/core/CanvasManager.js`）
    *   新しい引数 `focusShapeIds = null`（`Set<string>|null`。`null` なら薄くしない）。判定はせず、`splitDimRuns(buildDrawUnits(…), focusShapeIds)` の答えで描くだけ。
    *   新しい import：`import { splitDimRuns } from './DimUnselectedRules.js';`・`import { drawWithOpacity } from './OpacityLayerRenderer.js';`。
    *   新しいモジュール定数 `DIM_UNSELECTED_OPACITY = 50`（薄くする図形の不透明度（%）。50%の値の唯一の箇所。JSDoc つき）。
    *   `// 4.` の描く単位のループを、並びごとのループに直す。
        *   薄くしない並び：並びの単位ごとに、今のループの本体（アウトライン表示なら図形ごとの `drawOutline`＋ホバーの強調、そうでなければ `drawUnit`＋ホバーの強調）をそのまま行う（命令の並びは今と同じ。`focusShapeIds` が `null` のときの描画は今と同じになる）。
        *   薄くする並び：`drawWithOpacity(this.ctx, DIM_UNSELECTED_OPACITY, () => this.#getVisibleWorldBounds(), (target) => { 並びの単位ごとに、アウトライン表示なら unit.shapes の図形ごとに shape.drawOutline(target, view.scale, scheme.outline)、そうでなければ drawUnit(target, unit, { shapeOpacities, measureShapeBounds, measureGroupBounds }) })` で1枚にまとめて描き、その後に並びの単位の `shapes` のうちホバー中の図形の `drawHover(this.ctx, view.scale)` を呼ぶ（ホバーの強調は薄くしない。層の後に描くので、重なり順の小さな違いは問わない（REQの決定））。
        *   層の範囲（`getBounds`）は、キャンバスの見えている範囲（`#getVisibleWorldBounds()`。グリッド・原点表示と共用の今の関数）を使う。図形ごとの外枠を求めずに済み、`drawWithOpacity` が描き先の大きさに切るので、画面外のキャンバスは描き先と同じ大きさ（余白を除く）になる。`getBounds` は `drawWithOpacity` の中で描画変換を変える前に呼ばれるので、いまのワールド座標の描画変換で求めた範囲になる（`drawWithOpacity` の決まりの3・4）。
        *   層の中は100%で描く（`drawWithOpacity` の決まりの7）。図形自身の不透明度・フォルダの不透明度は層の中の `drawUnit` の `drawWithOpacity` の入れ子でかかり、層の50%と掛け合わせになる。`clip` の単位の切り抜きも層の中で今の描き方のまま効く。
        *   描き足す処理は小さな非公開メソッド（例：`#drawDimmedRun(run, …)`。JSDoc つき）に分けてよい。薄くしない並びの今のループの本体は変えない。
        *   まとめて薄く描く描き方（画面外のキャンバス・`globalAlpha`）は `drawWithOpacity` だけが持つ。`CanvasManager` に `globalAlpha` の層の描き方を書かない。`DrawUnitRenderer.js`・`OpacityLayerRenderer.js` は変えない。
    *   `render` の JSDoc：描画順の (1) に「`focusShapeIds` が `null` でなければ、`splitDimRuns` が薄くするとした続けて並ぶ単位を `drawWithOpacity` で `DIM_UNSELECTED_OPACITY`% をかけてまとめて描き（範囲は見えている範囲。アウトライン表示でも同じ）、その後にその単位のホバーの強調を描く。薄くしない単位は今のまま。描画順（重なり順）は変わらない」を足す。`@param state.focusShapeIds` を足す（さわっている図形のidの集合、`null` なら薄くしない、作るのは `DimUnselectedRules.resolveFocusShapeIds`、値は引数で受け取りモデル・表示の状態を持たない、背景・下絵・グリッド・原点・ヒゲ・頂点のハンドル・外枠・グラデーションのハンドル・作成中の図形・線を引いている途中の点・吸い付きの表示・選択矩形・ホバーの強調は薄くしない）。先頭の「状態の判定は一切行わず、渡された引数（…）をそのまま描画に反映する」の列挙に `focusShapeIds` を足す。
    *   先頭の責務定義（3行以内のまま）の描画の列挙に「選んでいる図形以外を薄く描くこと（どの単位かは`DimUnselectedRules`、まとめて薄く描く描き方は`OpacityLayerRenderer`）」の趣旨を足す。
*   **`main.js` の `renderCurrentState`**：照会して規則に渡すだけ。
    *   `const draftShape = model.getDraftShape();`・`const draftVertexHandles = inputTracker.getDrawnLineAnchorView();` をローカルに取り、今の `draftShape`・`draftVertexHandles` の引数にもそのまま使う（照会を2回呼ばないため）。
    *   `focusShapeIds: resolveFocusShapeIds({ enabled: display.dimUnselected, selectedIds: model.getSelectedIds(), draftShape, drawnLineHandles: draftVertexHandles })` を `canvasManager.render` の引数に足す。
    *   import に `import { resolveFocusShapeIds } from './core/DimUnselectedRules.js';` を足す（`main.js → core/` は表で許される）。
    *   JSDoc に「選んでいる図形以外を薄くするかは `resolveFocusShapeIds` に表示の状態（`dimUnselected`）・選択集合・作成途中の図形・線を引いている途中の点の一覧を渡した結果を `focusShapeIds` として渡す（どの単位を薄くするか・描き方は CanvasManager・DimUnselectedRules・OpacityLayerRenderer が持つ。ここに判定・計算は書かない）」を足す。表示の状態の列挙（アウトライン表示・背景の白/黒・グリッドの表示・下絵の表示）に選択パス以外を半透明にするを足す。
*   **重なり順**：薄くする並びと薄くしない並びは、描画順のまま交互に描くので、選んだ図形より前の図形は薄くなって選んだ図形の上に重なる。
*   **再描画**：選択・作成途中の図形・線を引いている途中の点の変化は今の `model.onChange` の経路、表示の状態の変化は今の `displayState.onChange(renderCurrentState)` で再描画される。新しいきっかけを足さない。

### 要件2: 描いている間も薄くする
*   要件1の `resolveFocusShapeIds` の判定の順の3・4で満たす。図形の作成を始めるときは選択が外れる（`InputTracker` の描き始めの `clearSelection`）ので、描いている途中の集合は描き足す元の線（線を引いている途中の点の一覧の `shapeId` が文字列の項目）だけになる。作成途中の図形は今どおり全図形・ハンドルの後に重ねて描くので薄くならない。
*   描き終えた後：ペン・曲線ツールは描いたパスを選んだままなので選択集合で薄いまま、四角・円・弧は何も選ばないので `null`（すべてふつう）になる。どちらも今の選択のふるまいのままで、規則では見分けない。

### 要件3: 薄くしないもの
*   何も選んでおらず描いてもいないときは `resolveFocusShapeIds` が `null` を返し、`splitDimRuns` が薄くしない並び1つを返すので、今と同じ命令の並びで描く。
*   下絵・グリッド・原点・ハンドル・外枠・ヒゲ・吸い付きの表示・選択矩形・作成中の図形・線を引いている途中の点は、描く単位のループの外で描くので変わらない。ホバーの強調は層の外（後）で描く。
*   アウトライン表示でも、薄くする並びは同じ `drawWithOpacity` の層の中で `drawOutline` を描く。

### 要件4: 表示メニューで切り替える
*   **表示の状態** `js/core/DisplayState.js`：
    *   フィールド `#dimUnselected = true`、スナップショットのキー `dimUnselected`（typedef `DisplayStateSnapshot` に `@property {boolean} dimUnselected - 選んでいる図形・描いている図形のほかを薄く表示するか（表示メニューの「選択パス以外を半透明にする」）`）、`setDimUnselected(value)`（真偽値でなければ警告して何もしない・値が変わらなければ通知しない。ほかの `set…` と同じ形）、`toggleDimUnselected()`（通知1回）を、ほかの項目と同じ形で足す。照会の `is…` は足さない（`main.js` は `getState()` から読むため）。
    *   `ViewToggleGroup` の typedef `ViewToggleView` は揃えない（ステータスバーにボタンを足さないため。`ViewToggleView` は今もボタンの無い `floatWindowsVisible` を持たない「一部の写し」）。`DisplayStateSnapshot` の直前の注意書きを「ステータスバーの表示の切り替えのボタンを持つ項目を足すときは、`palette/ViewToggleGroup.js` の typedef `ViewToggleView`（このスナップショットの一部の写し）も揃えること。ボタンの無い項目（`floatWindowsVisible`・`dimUnselected`）は写さない」の趣旨に直す（理由をコメントに残す）。`ViewToggleGroup.js` は変えない。
    *   先頭の責務定義（3行以内のまま）の表示の状態の列挙に「選んでいる図形以外の半透明」の趣旨を足す。
    *   `test/core/DisplayState.test.js`：`SETTERS` の下絵の行の次に `{ setter: 'setDimUnselected', toggle: 'toggleDimUnselected', key: 'dimUnselected', initial: true }` を足し（ほかのテストはこの表で回る）、初期値の `deepEqual` の `underlayVisible` の次に `dimUnselected: true` を足す。表のコメント「5つの状態」を「6つの状態」に直す。
*   **メニュー** `js/core/MenuItemRules.js`：
    *   `MENU_DEFINITIONS` の表示メニューの `underlay` の次（区切りの前）に `item('dimUnselected', '選択パス以外を半透明にする', null, null, undefined, { command: 'toggleDimUnselected', checkable: true })` を足す（キーの無い項目の今の形。キーの割り当ては足さない）。
    *   `resolveMenuItemStates`：`enabledById` に `dimUnselected: true`（常に押せる）、`checkedById` に `dimUnselected: display.dimUnselected === true` を足す。JSDoc の「常に押せる」の列挙に「選択パス以外を半透明にする」を足す。
    *   typedef `MenuItemFacts` の `display` の型に `dimUnselected: boolean` を足し、説明の「`displayState.getState()`の5つ」を「6つ」に直す。
    *   `wiring/MenuBarWiring.js` は変えない（`display: displayState.getState()` をそのまま渡すので新しいキーも渡る。押したときは `this.#options.commands[entry.command]()` を呼ぶ。生成時に `commands` に `command` の名前の関数が無いと例外を投げるので、`main.js` の `commands` に同じタスクで足す）。
    *   `test/core/MenuItemRules.test.js`：`EXPECTED_LAYOUT.view` の `['underlay', '下絵']` の次に `['dimUnselected', '選択パス以外を半透明にする']`、全項目数を39→40（テスト名も）、`checkable` を6項目（`['outline', 'background', 'grid', 'underlay', 'dimUnselected', 'hidePanels']`）、`command` の名前を14個（`'toggleCompound'` と `'fitView'` の間に `'toggleDimUnselected'`。定義の並び順）、`createFacts` の `display` に `dimUnselected: false`、「常に押せる」の列挙に `dimUnselected`、✓のテスト（表示の6項目・全部ON・1つずつの組）に `dimUnselected` を足し、「true以外の値は偽」のテストに `dimUnselected: 1` → ✓が偽を足す。テスト名の「5項目」「5つ」などの数を直す。
*   **`main.js` の `commands`**：`MenuBarWiring` の `commands` に `toggleDimUnselected: () => displayState.toggleDimUnselected()` を足す（再描画・メニューの✓は `displayState.onChange` と開くときの照会で同期される旨のコメントを付ける）。キーが無いので `shortcutActions` には足さない。
*   ONかOFFかは `DisplayState` のフィールドだけが持ち、保存しない（ページを開き直すとONに戻る。`DisplayState` の今の約束のまま）。

### 要件5: 左のツールバーの区切り線
*   `index.html` の `<nav id="left-toolbar">` の2つ目の `<div class="tool-palette-group">` を、「ペン・曲線ツール・点の追加・点の削除・点の切り替え」の `div.tool-palette-group` と「弧・矩形・円」の `div.tool-palette-group` の2つに分ける。区切りは CSS の `.tool-palette-group + .tool-palette-group`（上の罫線と余白）で自動で付くので、CSS の規則・区切りの要素は足さない。ボタンの要素・id・title・並びは変えない（`ToolPalette` はルート要素の中の `tool-` で始まる id を引くので、`div` を分けても配線は変わらない）。
*   `.tool-palette-group` の直前の CSS のコメント「「選択・頂点の選択・キャンバス移動・スポイト・グラデーション」と「図形」の2つ」を、今の3つ（「選択・頂点の選択・キャンバス移動・スポイト・グラデーション・下絵」「ペン・曲線ツール・点の追加・点の削除・点の切り替え」「弧・矩形・円」）に直す。
*   ツールバーの幅は `--left-toolbar-width` のままで変わらない（縦に罫線1本と余白8px分が増えるだけ）。

### 要件6: 変えないこと（確認）
*   `DrawUnitRenderer.js`・`OpacityLayerRenderer.js`・`CodeExporter.js`（`DRAW_SOURCE`）・`ThumbnailRenderer`・`SpriteRasterizer`・`SpriteSerializer`・`DocumentSerializer`・`HistoryManager`・`VectorModel`・`InputTracker`・`VertexHandleRules`・`KeyboardShortcuts`・`ToolRules`・`SelectionKeepRules` は変えない（一致テストも変えない）。
*   薄い表示は `CanvasManager.render` の描く単位のループの中だけで、書き出し・PNG出力・サムネイルの描画の経路（`buildDrawUnits` → `drawUnit`・`DRAW_SOURCE`）に入らない。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/` - 状態を持たない規則（新規 `DimUnselectedRules`）・描画（`CanvasManager`）・表示の状態（`DisplayState`）・メニューの規則（`MenuItemRules`）／`./js/main.js` - 照会と受け渡し／`./index.html` - 左のツールバー／`./test/core/` - テスト
*   **関連する論理クラス**: `DimUnselectedRules`（新規。`resolveFocusShapeIds`・`splitDimRuns`）、`CanvasManager`（`render`）、`DisplayState`、`MenuItemRules`（`MENU_DEFINITIONS`・`resolveMenuItemStates`）、`OpacityLayerRenderer`（`drawWithOpacity`。使うだけ）、`CompoundPathRules`（`buildDrawUnits`・typedef `DrawUnit`。使うだけ）、`DrawUnitRenderer`（`drawUnit`。使うだけ）、`MenuBarWiring`（読むだけ）、`VertexHandleRules`（`collectDrawnLineHandles`。結果の形を読むだけ）、`InputTracker`（`getDrawnLineAnchorView`。呼ぶだけ）

### 参照する責務
*   **層の地図**（`PROJECT_ARCHITECTURE.md` 1章）：
    *   `core/`：横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・DOMの購読を含む小さな部品。
    *   import の向き：`js/main.js -> js/edit/ js/io/ js/core/ js/palette/ js/wiring/`、`js/core/ -> js/core/`。
    *   `core/` 内の import の向きは次だけ：処理・レンダラー・小さな部品・状態を持つクラスが状態を持たない規則の関数を import する向き／`ShapeFactory` を import する向き／`InputTracker` が生成して持つ `DragTracker` を import する向き／規則の関数が別の規則の関数を import する向き／`CanvasManager` が `DrawUnitRenderer` を import する向き／`DrawUnitRenderer` が `CompoundPathRenderer`・`OpacityLayerRenderer` を import する向き／`ThumbnailRenderer` が `OpacityLayerRenderer` を import する向き／`InputModes` を import する向き。逆向き（規則が状態を持つクラスを import する）は無い。→ 本計画で `CanvasManager` が `OpacityLayerRenderer` を import する向きが増える（開発資料の更新予定に記載）。`CanvasManager` → `DimUnselectedRules`・`main.js` → `DimUnselectedRules` は今の向きの範囲。
    *   規則どうしの import：フォルダ・一覧の規則以外の規則が import するのは `InputModes` の値・`ShapeFactory` か、ほかの規則のファイルだけ。`DimUnselectedRules` は何も import しない。
*   **責務の持ち主**（同2章）：
    *   まとめて薄くする描き方（画面外のキャンバスの大きさ・位置の求め方・`globalAlpha` の掛け方・落とし方） → `js/core/OpacityLayerRenderer.js` の `drawWithOpacity` だけ。
    *   描く単位（図形1つ・複合パス1つ・不透明度が100%未満のフォルダの入れ子・切り抜きのフォルダの入れ子）の作り方 → `js/core/CompoundPathRules.js` の `buildDrawUnits` だけ。
    *   切り抜いて描く描き方 → `js/core/DrawUnitRenderer.js` の `drawUnit` だけ。
    *   図形・フォルダの不透明度の効く値 → `js/core/ShapeOpacityRules.js`（本計画では触れない。`main.js` が渡す `shapeOpacities`・`groupLayers` をそのまま使う）。
    *   再描画・UI同期のきっかけ → `js/main.js` の `renderCurrentState` と各 `sync*` 関数・`applyMode`・`applyShapeType`・`applyAnchorTool` だけ。
*   **ファイルの先頭の責務定義**：
    *   `CanvasManager.js`：Canvas要素への純粋な描画処理（背景・下絵・グリッド・原点・アウトライン表示・選択矩形・吸い付きの表示・頂点のハンドル・ヒゲ・外枠・グラデーションのハンドル・複合パス・フォルダの不透明度・切り抜きの描画（描く単位ごとの呼び分け。描く単位1つの描き方は `DrawUnitRenderer`））のみ。描画変換・配色は引数から毎フレーム設定し、状態は保持しない。
    *   `DrawUnitRenderer.js`：描く単位1つを Canvas へ描く。状態を持たず、ホバーの強調・アウトライン表示・ハンドルは描かない。命令の並びは書き出したJSの `draw` とそろえる。（変えない）
    *   `OpacityLayerRenderer.js`：描く物をまとめて薄く描く描き方の正本。状態を持たず、import もしない。（変えない）
    *   `CompoundPathRules.js`：複合パスのフォルダの規則（描く単位を含む）。状態を持たずDOMに触れない。（読むだけ）
    *   `DisplayState.js`：表示の状態の保持・切り替え・変更通知のみ。DOM・VectorModel・CanvasManager・図形に依存しない。作業データ・履歴・保存先に含まれない。
    *   `MenuItemRules.js`：メニューの項目の定義と、項目ごとの押せる/押せない・✓の規則、キャンバスの管理のロック。状態を持たず、DOMにも触れない。import は `ItemListRules` の `isListLocked` と `UnderlayToolRules` の `acceptsShapePaste` だけ。
    *   `MenuBarWiring.js`：メニューバーの配線（照会を集めて規則に渡し、`commands`・キーと同じ注入の関数を呼ぶ）。判定・計算は持たない。（変えない）
    *   `ViewToggleGroup.js`：ステータスバーの表示の切り替えの4つのボタンの押し込みの表示と押下の通知。DOM操作専任。（変えない）
    *   `main.js`：エントリポイントとして、インスタンス化・依存の注入・イベントバインドと、既存モジュールのAPIを決められた順に呼ぶ連携。判定ロジックは持たない。
    *   新規 `DimUnselectedRules.js` の責務定義（案）：「選んでいる図形・描いている図形のほかを薄く表示するかと、薄くするいちばん外の描く単位・続けて並ぶ単位のまとめ方の規則。状態を持たず、DOM・Canvasに触れず、何も import しない（描き方は `CanvasManager`・`OpacityLayerRenderer`）。」
*   **REQ の制約**：`CanvasManager` は状態・図形種別・操作モードを判定せず、渡された値と規則の関数の答えで描くだけ。`main.js` は照会して渡すだけ。まとめて薄くする描き方は `drawWithOpacity`、描く単位の作り方は `buildDrawUnits`、描く単位1つの描き方は `drawUnit`、描き足す元の線の id は今の照会を使い、同じ描き方・判定を別に書かない。`VectorModel` の公開メソッドの形を変える必要が出たら作業を止めて懸念事項に書く。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章「表で照らせない、判断の要る向き」の `core/` 内の import の向きの列挙に、「`CanvasManager` が `OpacityLayerRenderer` を import する向き」を足す（今の「`CanvasManager` が `DrawUnitRenderer` を import する向き」の次）。表（`import-rules`）の行は変わらない（`js/core/ -> js/core/` の範囲）。
*   2章「責務の持ち主」には足さない（選んでいる図形以外を薄くするかの判定は、規則のファイルの先頭と JSDoc の「唯一の箇所」で足りる。記載基準の「迷ったら挙げず、散らばりが実際に起きたら挙げる」に従う）。

## 3. タスクリスト
各タスクの終わりで、リポジトリのルートで `node --test` が全件合格（`fail 0`）し、`node tools/check-rules.js` が終了コード0になること（憲法1章）。各タスクの完了時に、そのタスクの詳細作業内容（4章）を記入し、該当タスクを `[x]` にする。コードを直したタスクでは、足した・直した関数・フィールド・定数・typedef・先頭の責務定義の JSDoc に漏れが無いことを確かめる。開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が出ると分かったときは、資料本体は直さず『開発資料の更新予定』欄に追記する。

*   [x] タスク1: `DisplayState` に「選択パス以外を半透明にする」の項目を足す（テストつき）
    *   **監査** : あり（真偽値の検査・通知つきの `setDimUnselected`/`toggleDimUnselected` という新しいメソッドの追加、スナップショットの形（typedef `DisplayStateSnapshot` のキー）の変更、`ViewToggleView` を揃えるかの判断と注意書きの書き換え）
    *   **対象ファイル** :
        *   `./js/core/DisplayState.js` :（更新）
        *   `./test/core/DisplayState.test.js` :（更新）
    *   **作業内容** :
        *   2章の要件4の「表示の状態」のとおり、`#dimUnselected = true`（JSDoc つき）、`getState()` の `dimUnselected`、`setDimUnselected(value)`、`toggleDimUnselected()` を、ほかの項目と同じ形で、どの並び（フィールド・`getState()` のキー・`set…`・`toggle…`・typedef）でも下絵の項目の後・左右のパネルの項目の前に足す。JSDoc（`@param`・`@returns`）をほかの項目と同じ形で書く。
        *   typedef `DisplayStateSnapshot` に `dimUnselected` を足し、直前の注意書きを2章の要件4のとおりに直す（ボタンの無い項目は `ViewToggleView` に写さない理由）。`ViewToggleGroup.js` は変えない。
        *   先頭の責務定義（3行以内のまま）の列挙に選んでいる図形以外の半透明の趣旨を足す。クラスの JSDoc の内容（作業データ・履歴・保存先に含まれない・ページを開き直すと初期値に戻る）はそのままで新しい項目にも当てはまることを確かめる。
        *   テスト：2章の要件4のとおり `SETTERS` に1行足し、初期値の `deepEqual` に `dimUnselected: true` を足し、「5つの状態」のコメントを直す。

*   [x] タスク2: 薄くするかと薄くする単位の規則 `DimUnselectedRules` を作る（テストつき）
    *   **監査** : あり（新しい規則のファイル。薄くするかの判定と単位のまとめ方の置き場）
    *   **対象ファイル** :
        *   `./js/core/DimUnselectedRules.js` :（新規）
        *   `./test/core/DimUnselectedRules.test.js` :（新規）
    *   **作業内容** :
        *   先頭の責務定義（3行以内）：2章の「参照する責務」の新規ファイルの案のとおり。何も import しない。置き場所の理由のコメント（`CanvasManager` は判定を持たず `node --test` で確かめられない・`main.js` は判定を持たないため、`core/` の状態を持たない規則に置く。描き足す元の線の見分けは `VertexHandleRules.collectDrawnLineHandles` の結果の `shapeId` を読むだけ）を、既存の規則のファイルにならって書く。
        *   `resolveFocusShapeIds({ enabled, selectedIds = [], draftShape = null, drawnLineHandles = [] })`・`splitDimRuns(units, focusShapeIds)` を2章の要件1のとおりに足す（判定の順・戻り値の形・引数を書き換えないこと）。JSDoc に2章の要件1の「JSDoc に書くこと」と `@param`・`@returns` を書く。並びの形は typedef（例：`DimRun`＝`{dimmed: boolean, units: DrawUnit[]}`）にしてよい。`DrawUnit` は `import('./CompoundPathRules.js').DrawUnit` の型参照で書く（実行時の import はしない）。
        *   テスト（新しいファイル。先頭行に単一責務の JSDoc。単位・図形は素のオブジェクトの偽物（`{ kind: 'shape', shapes: [{ id: 'a' }] }` など））：
            *   `resolveFocusShapeIds`：`enabled` が `false`・`1`・`'true'`・`undefined` なら選択・作成途中の図形があっても `null`。`enabled: true` で選択なし・作成途中の図形なし・点の一覧が空なら `null`。選択だけ → 選択のidの `Set`。作成途中の図形だけ（点の一覧は `shapeId: null` の項目だけ）→ 空の `Set`（`null` でない）。作成途中の図形＋描き足す元の線の項目（`shapeId: 'p1'`）→ `Set(['p1'])`。選択と点の一覧の `shapeId` が合わさる（重複は1つ）。`drawnLineHandles` を省略しても動く。引数（配列）を書き換えない・呼ぶたびに別の `Set`。
            *   `splitDimRuns`：`null` → 単位があれば `[{ dimmed: false, units: 全部 }]`、単位が空なら `[]`。空の `Set` → 全部が薄くする並び1つ。`[A, B(さわっている), C, D]` → 薄くする `[A]`・薄くしない `[B]`・薄くする `[C, D]`（描画順のまま）。さわっている単位が続けば1つの並びにまとまる。`group`・`clip`・`compound` の単位（`shapes` に複数の図形）で、中の図形の1つがさわっていればその単位は薄くしない。中の単位のオブジェクトは同じインスタンス（`assert.equal`）で、渡した配列を書き換えない。

*   [x] タスク3: `CanvasManager.render` で薄くする単位をまとめて50%で描く
    *   **監査** : あり（描画のループの変更・新しい import の向き）
    *   **対象ファイル** :
        *   `./js/core/CanvasManager.js` :（更新）
    *   **作業内容** :
        *   2章の要件1の「`CanvasManager.render`」のとおり、import 2つ・定数 `DIM_UNSELECTED_OPACITY`（JSDoc：薄くする図形の不透明度（%）、50%の値の唯一の箇所、`drawWithOpacity` に渡す、表示の状態は真偽値だけを持ち値はここが持つ）・引数 `focusShapeIds = null` を足し、`// 4.` のループを `splitDimRuns(buildDrawUnits(shapes, compoundPaths, groupLayers, clipLayers), focusShapeIds)` の並びごとのループに直す。
        *   薄くしない並びは今のループの本体のまま（命令の並びを変えない）。薄くする並びは `drawWithOpacity(this.ctx, DIM_UNSELECTED_OPACITY, () => this.#getVisibleWorldBounds(), (target) => …)` の中で `target` へ描き（アウトライン表示は `drawOutline`、そうでなければ `drawUnit`）、その後にホバーの強調を `this.ctx` へ描く。分ける非公開メソッドには JSDoc（`@param`・`@returns`、呼び出し時点でワールド座標の描画変換が設定済みであること、`globalAlpha` の層の描き方を持たないこと）を書く。`// 4.` の行のコメントも今の形に直す。
        *   `render` の JSDoc（描画順の (1)・`@param state.focusShapeIds`・判定をしない引数の列挙）と先頭の責務定義（3行以内のまま）を2章の要件1のとおりに直す。`#getVisibleWorldBounds` の JSDoc の「グリッド・原点表示の両方に影響する」の記述に、薄くする層の範囲にも使うことを足す。
        *   `DrawUnitRenderer.js`・`OpacityLayerRenderer.js` は変えない。

*   [x] タスク4: 表示メニューに「選択パス以外を半透明にする」を足す（テストつき）
    *   **監査** : あり（ファイルをまたぐ変更。メニューの定義と `main.js` の `commands` を揃える）
    *   **対象ファイル** :
        *   `./js/core/MenuItemRules.js` :（更新）
        *   `./test/core/MenuItemRules.test.js` :（更新）
        *   `./js/main.js` :（更新。`MenuBarWiring` の `commands` に1つ足すだけ）
    *   **作業内容** :
        *   2章の要件4の「メニュー」のとおり、`MENU_DEFINITIONS` の表示メニューの `underlay` の次に項目を足し、`resolveMenuItemStates` の `enabledById`・`checkedById` に足し、JSDoc（`resolveMenuItemStates` の常に押せる列挙・typedef `MenuItemFacts` の `display`）を直す。常に押せる列挙に「選択パス以外を半透明にする」を足すときは、続く理由「（キーが常に受理するため。…）」がキーの無いこの項目に当てはまらなくなるので、理由の書き方を合わせる（例：キーの無いこの項目は理由を分けて書く。今の `fitView` もキーが無く列挙に入っていない点も見て、食い違わない書き方にする）。
        *   `main.js` の `menuBarWiring` の生成の `commands` に `toggleDimUnselected: () => displayState.toggleDimUnselected()` を足す（`fitView` の前など、表示メニューの並びに近い位置。コメント：表示の状態を切り替えるだけ、再描画は `displayState.onChange` で行われ、✓はメニューを開くときの照会で同期される、キーは無い）。`shortcutActions`・`KeyboardShortcuts` には足さない。
        *   テスト：2章の要件4の「`test/core/MenuItemRules.test.js`」のとおりに直す。
        *   `wiring/MenuBarWiring.js` は変えない（`display: displayState.getState()` で新しいキーが渡ること、`commands` の検査で `toggleDimUnselected` が要ることを読んで確かめるだけ）。

*   [x] タスク5: `main.js` の `renderCurrentState` で `focusShapeIds` を渡す
    *   **監査** : あり（描画の引数の追加。照会の渡し方が判定・計算を持たないことの確認）
    *   **対象ファイル** :
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   2章の要件1の「`main.js` の `renderCurrentState`」のとおり、import を1行足し、`draftShape`・`draftVertexHandles` をローカルに取って今の引数にもそのまま使い、`focusShapeIds: resolveFocusShapeIds({ … })` を `canvasManager.render` の引数に足す。`renderCurrentState` の JSDoc と、`displayState.onChange(renderCurrentState)` の直前のコメント（表示の状態の列挙）に選択パス以外を半透明にするを足す。
        *   判定・計算（`!== null`・集合の組み立てなど）を `main.js` に書かない。

*   [x] タスク6: 左のツールバーの2つ目のまとまりを分けて区切り線を入れる
    *   **監査** : なし（HTML の要素の分け方とコメントだけ。CSS の規則・JS は変えない）
    *   **対象ファイル** :
        *   `./index.html` :（更新）
    *   **作業内容** :
        *   2章の要件5のとおり、`<nav id="left-toolbar">` の2つ目の `div.tool-palette-group` を「`#tool-pen`・`#tool-curve`・`#tool-add-anchor`・`#tool-delete-anchor`・`#tool-convert-anchor`」と「`#tool-arc`・`#tool-rect`・`#tool-circle`」の2つの `div.tool-palette-group` に分ける。ボタンの要素は1文字も変えない。
        *   `.tool-palette-group` の直前の CSS のコメントを、今の3つのまとまりに直す。`.tool-palette-group + .tool-palette-group` の規則とそのコメントは変えない。

*   [x] タスク7: JSDoc の記載漏れの確認と作業レポートの完成
    *   **監査** : なし（確認と記録だけ）
    *   **対象ファイル** :
        *   `./js/core/DimUnselectedRules.js`・`./js/core/CanvasManager.js`・`./js/core/DisplayState.js`・`./js/core/MenuItemRules.js`・`./js/main.js`・`./test/core/DimUnselectedRules.test.js` :（確認。漏れがあれば更新）
        *   `./_log/res/261211_0943_RES_Interrupt_Dim_Unselected_Shapes.md` :（更新）
    *   **作業内容** :
        *   タスク1〜6で足した・直した関数・メソッド・フィールド・定数・typedef・先頭の責務定義に JSDoc の漏れ・今の形との食い違いが無いことを確かめ、あれば直す（先頭の責務定義は3行以内）。
        *   4章の各タスクの詳細作業内容がそろっていることを確かめ、5章の懸念事項に実装で気づいたこと（テストプレイで確かめてほしい見た目・性能など）を追記する。開発資料の記載に影響が出る場合は、資料本体は直さず『開発資料の更新予定』欄に追記する。

*   [x] タスク8: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   2章の『開発資料の更新予定』と各タスクで追記された項目を確かめ、資料冒頭の記載基準に従って反映する（今の形だけを書き、Phase の番号・経緯・REQ/RES への参照は書かない）。見込み：1章の「判断の要る向き」の `core/` 内の import の向きの列挙に「`CanvasManager` が `OpacityLayerRenderer` を import する向き」を足す。2章「責務の持ち主」には足さない。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止であるが、この最終タスクのみ明示的な例外とする（後続タスクが存在せず、資料の変更によって他タスクの前提が動く危険がないため）。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: `DisplayState` に「選択パス以外を半透明にする」の項目を足す（テストつき）
*   **作業内容** :
    *   `js/core/DisplayState.js`：`#dimUnselected = true`（JSDoc つき）、`getState()` の `dimUnselected`、`setDimUnselected(value)`、`toggleDimUnselected()` を、下絵の項目の後・左右のパネルの項目の前に足した。typedef `DisplayStateSnapshot` に `dimUnselected` を足し、直前の注意書きを「ボタンを持つ項目を足すときは `ViewToggleView` も揃える／ボタンの無い項目（`floatWindowsVisible`・`dimUnselected`）は写さない」に直した。先頭の責務定義（3行）に「選んでいる図形以外の半透明」を足した。クラスの JSDoc は変更なしで新項目にも当てはまる。`ViewToggleGroup.js` は変えていない。
    *   `test/core/DisplayState.test.js`：`SETTERS` に1行、初期値の `deepEqual` に `dimUnselected: true`、コメントを「6つの状態」に直した。
    *   `node --test` 全件合格（fail 0）、`node tools/check-rules.js` 終了コード0。

### タスク2: 薄くするかと薄くする単位の規則 `DimUnselectedRules` を作る（テストつき）
*   **作業内容** :
    *   `js/core/DimUnselectedRules.js`（新規）：先頭の責務定義（3行・何も import しない）、置き場所の理由のコメント、typedef `DimRun`、`resolveFocusShapeIds`・`splitDimRuns` を2章のとおりに足した。`DrawUnit` は `import('./CompoundPathRules.js').DrawUnit` の型参照のみ。JSDoc に「唯一の箇所」・使う側・引数を書き換えないことなどを記載した。
    *   `test/core/DimUnselectedRules.test.js`（新規）：計画のテスト項目（OFFの値、null、選択のみ、作成途中のみ＝空Set、描き足す元の線、重複、省略、非破壊、並びのまとめ方、group/clip/compound、同一インスタンス）を足した。
    *   `node --test` 全件合格（fail 0）、`node tools/check-rules.js` 終了コード0。

### タスク3: `CanvasManager.render` で薄くする単位をまとめて50%で描く
*   **作業内容** :
    *   `js/core/CanvasManager.js`：import 2つ（`splitDimRuns`・`drawWithOpacity`）、定数 `DIM_UNSELECTED_OPACITY = 50`（JSDoc つき）、`render` の引数 `focusShapeIds = null` を足した。`// 4.` のループを `splitDimRuns(buildDrawUnits(…), focusShapeIds)` の並びごとのループに直し、薄くしない並びは今のループ本体のまま、薄くする並びは新しい非公開メソッド `#drawDimmedRun`（JSDoc つき。`drawWithOpacity` の層の中で `drawOutline`／`drawUnit`、層の後にホバーの強調）で描く。層の範囲は `#getVisibleWorldBounds()`。
    *   `render` の JSDoc（描画順の (1)・`@param state.focusShapeIds`・判定をしない引数の列挙）、先頭の責務定義（3行のまま）、`#getVisibleWorldBounds` の JSDoc を直した。`DrawUnitRenderer.js`・`OpacityLayerRenderer.js` は変えていない。
    *   `node --test` 全件合格、`node tools/check-rules.js` 終了コード0（タスク3の実装後に実装統括AIが実行して確かめた結果）。

### タスク4: 表示メニューに「選択パス以外を半透明にする」を足す（テストつき）
*   **作業内容** :
    *   `js/core/MenuItemRules.js`：`MENU_DEFINITIONS` の表示メニューの `underlay` の次に `dimUnselected` 項目（`command: 'toggleDimUnselected'`・`checkable: true`・キー無し）を足し、`resolveMenuItemStates` の `enabledById`（`true`）・`checkedById`（`display.dimUnselected === true`）に足した。typedef `MenuItemFacts` の `display` に `dimUnselected: boolean` を足し「6つ」に直した。「常に押せる」の列挙はキーの理由が当てはまらないため、列挙は変えず、続く行で「キーの無い全体を画面に収める・選択パス以外を半透明にするも常に押せる（キーの受理とは関係なく…）」と別に書いた。
    *   `js/main.js`：`menuBarWiring` の `commands` に `toggleDimUnselected: () => displayState.toggleDimUnselected()`（コメントつき）を `fitView` の前に足した。`shortcutActions`・`MenuBarWiring.js` は変えていない。
    *   `test/core/MenuItemRules.test.js`：計画のとおり（並び表・項目数40・checkable6項目・command14個・`createFacts` の `display`・常に押せる・✓の3つの組・`dimUnselected: 1` → ✓偽）に直した。
    *   `node --test` 全件合格（fail 0）、`node tools/check-rules.js` 終了コード0。

### タスク5: `main.js` の `renderCurrentState` で `focusShapeIds` を渡す
*   **作業内容** :
    *   `js/main.js`：`resolveFocusShapeIds` の import を足し、`renderCurrentState` で `draftShape`・`draftVertexHandles` をローカルに取って今の引数にもそのまま使い、`focusShapeIds: resolveFocusShapeIds({ enabled: display.dimUnselected, selectedIds: model.getSelectedIds(), draftShape, drawnLineHandles: draftVertexHandles })` を `canvasManager.render` の引数に足した。`renderCurrentState` の JSDoc（表示の状態の列挙・`focusShapeIds` の説明）と `displayState.onChange` 直前のコメントに「選択パス以外を半透明にする」を足した。判定・計算は書いていない。
    *   `node --test` 全件合格、`node tools/check-rules.js` 終了コード0。

### タスク6: 左のツールバーの2つ目のまとまりを分けて区切り線を入れる
*   **作業内容** :
    *   `index.html`：`<nav id="left-toolbar">` の2つ目の `div.tool-palette-group` を、ペン・曲線ツール・点の追加・点の削除・点の切り替えの `div` と、弧・矩形・円の `div` に分けた（ボタンの要素は変えていない）。`.tool-palette-group` の直前の CSS のコメントを今の3つのまとまりに直した。CSS の規則・JS は変えていない。区切り線は既存の `.tool-palette-group + .tool-palette-group` で付く。

### タスク7: JSDoc の記載漏れの確認と作業レポートの完成
*   **作業内容** :
    *   `DimUnselectedRules.js`・`CanvasManager.js`（`DIM_UNSELECTED_OPACITY`・`#drawDimmedRun`・`render` の JSDoc・先頭の責務定義）・`DisplayState.js`（フィールド・`setDimUnselected`・`toggleDimUnselected`・typedef・先頭の責務定義）・`MenuItemRules.js`・`main.js`（`renderCurrentState`・`commands`）・`DimUnselectedRules.test.js` を確認した。JSDoc の漏れ・今の形との食い違いは無く、ファイルの変更は無し。先頭の責務定義はいずれも3行以内。
    *   4章タスク3の「下記の実行結果を参照」は参照先が無かったため、「タスク3の実装後に実装統括AIが実行して確かめた結果」と今の事実に合わせて直した。
    *   5章に追記（目視確認の推奨）。開発資料の更新予定に新しい項目は無し（2章の見込みのとおり）。

### タスク8: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` 1章の `core/` 内の import の向きの列挙を「`CanvasManager` が `DrawUnitRenderer`・`OpacityLayerRenderer` を import する向き」に直した。2章「責務の持ち主」には足していない。ほかに反映する項目は無し。

## 5. 懸念事項・要確認ポイント
*   **【関係する範囲】の外で読んだもの**：`js/palette/ToolPalette.js` のコンストラクタ（左のツールバーの `div` を分けても配線が変わらないことの確認。ルート要素の中の `tool-` で始まる id を `querySelectorAll` で引く）、`js/wiring/DisplayWiring.js` の `displayState` の購読の箇所（スナップショットにキーを足しても `ViewToggleGroup.render` がキーを選んで読むだけであることの確認）、`js/core/InputTracker.js` の描き始めの `clearSelection` の JSDoc（描いている途中は選択集合が空であることの確認）、`_log/res/` の既存のRES1本（書式の確認）。いずれも読むだけ。
*   **`OpacityLayerRenderer.drawWithOpacity` の JSDoc の「使う所」**：今は「core/DrawUnitRenderer.js（入れ子で呼ぶ）・core/ThumbnailRenderer.js」とあり、本計画で `CanvasManager` も使う所になるが、REQ の制約（`OpacityLayerRenderer.js` を変えない）に従って直さない。この列挙が古くなる点は、発注者・現場設計の判断を待つ（直すなら別の REQ で、コメントだけの変更）。
*   **性能（テストプレイで確かめてほしい）**：薄くする層は、薄くする並びごとに描き先と同じ大きさの画面外のキャンバスを毎回新しく作る（`drawWithOpacity` の決まり）。選んだ図形が真ん中の重なり順にあると層は2枚になる。図形を選んだまま引く・パンするなど、再描画が続く操作で重くならないかを見てほしい（性能の改善だけを目的とした変更はしない約束のため、本計画では対策しない）。
*   **選んでいる図形が見えていないとき**：一覧から隠した図形・形の無い切り抜きの上の図形だけを選んでいるときは、見えている図形がすべて薄くなる（選択集合に図形があるので薄くする場面。REQ の決定どおりの帰結）。
*   **表示の状態の変更での再描画**：`displayState.onChange` には `renderCurrentState` と `resizeAndRenderViews` の両方が登録されているので、メニューで切り替えると描き直しが2回になる（`Z`・`X` などの今の切り替えと同じ。変えない）。
*   **`MenuBarWiring` の JSDoc**：typedef の `displayState` の説明が「✓の4項目」とあり、今も（5項目）新しい項目の後（6項目）も実際と合わない。REQ で `MenuBarWiring.js` は読むだけの見込みのため直さない。
*   **目視確認の推奨（タスク7）**：①ONで図形を選んだとき、ほかの図形が50%になり、重なり順の真ん中の図形でも層の境目に不自然な継ぎ目が出ないか。②フォルダ・複合パス・切り抜きの中の図形を1つ選んだとき、まとまり全体がふつうに描かれるか。③描き足す元の線・作成途中の図形のときの見え方。④表示メニューの✓と、左のツールバーの区切り線の位置（ペン系／弧・矩形・円）。
