# 行き先の表：`04_CanvasManager.md`
* 元の資料：`./_doc/arch/04_CanvasManager.md`
* 表が覆う行の範囲：1〜9行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`04-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 04-001 | 1 | CanvasManager.js は Canvas への純粋な描画（レンダラー）だけを担う | 消す:ソース | `js/core/CanvasManager.js` 先頭の責務定義 |  |  |
| 04-002 | 2「`render(shapes, {」 | 公開メソッドは `render(shapes, {…} = {})` と `resize()`。引数の名前の並びと既定値 | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc の `state.*`・引数の並びはコード）・`CanvasManager.resize`（JSDoc） |  |  |
| 04-003 | 2「Phase 12-04で足した`compoundPaths`」 | `compoundPaths` を足したPhase | 消す:経緯 |  |  |  |
| 04-004 | 2「（既定`[]`）＝効いている複合パス」 | `compoundPaths`（既定 `[]`）は効いている複合パス（`CompoundPath` の配列） | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc の `state.compoundPaths`） |  |  |
| 04-005 | 2「省略は従来と同じ見た目」 | 省略は従来と同じ見た目（過去との比較） | 消す:経緯 |  |  |  |
| 04-006 | 2「Phase 12-03で足した`snapPointVertex`」 | `snapPointVertex` を足したPhase | 消す:経緯 |  |  |  |
| 04-007 | 2「＝真なら吸い付くだけ（ほかの図形の」 | `snapPointVertex` が真なら吸い付くだけ（ほかの図形の頂点への吸い付き。結合しない）の表示で中を白で塗り、偽・省略は結合する吸い付きで中を青で塗る | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc の `state.snapPointVertex`）・`#drawSnapIndicator`（JSDoc） |  |  |
| 04-008 | 2「Phase 10-01で足した`scaleFrame`」 | `scaleFrame` を足したPhase | 消す:経緯 |  |  |  |
| 04-009 | 2「＝外枠とハンドルの位置`{ bounds」 | `scaleFrame` は外枠とハンドルの位置 `{ bounds, handles, corners? }` | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc の `state.scaleFrame`） |  |  |
| 04-010 | 2「はPhase 10-02で足した省ける4点」 | `corners` を足したPhase | 消す:経緯 |  |  |  |
| 04-011 | 2「＝回した外枠の角。後述）」 | `corners` は回した外枠の角の4点 | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc の `state.scaleFrame`）・`#drawScaleFrame`（JSDoc） |  |  |
| 04-012 | 2「省略・`null`では何も描かず」 | `scaleFrame` の省略・`null` では何も描かない | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc の `state.scaleFrame`） |  |  |
| 04-013 | 2「今までと同じ見た目。どのモードか」 | 何も描かない場合は今までと同じ見た目（過去との比較） | 消す:経緯 |  |  |  |
| 04-014 | 2「どのモードか・図形・選択状態を知らず」 | CanvasManager はモード・図形・選択状態を知らず、呼び出し側が `collectScaleFrame` の結果（回している間は `resolveDisplayedScaleFrame` を通した傾いた外枠）を渡す | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc）・`js/core/CanvasManager.js` `CanvasManager.render`（JSDoc の `state.scaleFrame`） |  |  |
| 04-015 | 2「Phase 10-02から`core/」 | 回転中は `RotationRules.resolveDisplayedScaleFrame` を通す、のPhase | 消す:経緯 |  |  |  |
| 04-016 | 2「`outline`＝アウトライン表示・」 | `outline`＝アウトライン表示・`darkBackground`＝背景が黒・`showGrid`＝グリッドの表示。省略時は偽・偽・真 | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc の `state.outline`・`state.darkBackground`・`state.showGrid`） |  |  |
| 04-017 | 2「真で、従来と同じ見た目」 | 省略時の見た目は従来と同じ（過去との比較） | 消す:経緯 |  |  |  |
| 04-018 | 2「Phase 08-02aで足した`vertexHandles`」 | `vertexHandles` を足したPhase | 消す:経緯 |  |  |  |
| 04-019 | 2「＝頂点のハンドルの一覧`[{ shapeId」 | `vertexHandles` は頂点のハンドルの一覧（省略時は空）。どのモードかは知らず呼び出し側が渡す | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc の `state.vertexHandles`） |  |  |
| 04-020 | 2「呼び出し元は`main.js`」 | `render()` の呼び出し元は `main.js` | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc） |  |  |
| 04-021 | 2「Interrupt `261123_1213`で」 | `selectedIds`・`showHandles` と選択集合の図形の `drawHandles` を描く段を消したInterruptの記録 | 消す:経緯 |  |  |  |
| 04-022 | 3 | 図形データ・選択状態・ビュー変換状態・表示の状態を持たず、保持するのは Canvas 要素・2Dコンテキスト・dpr のみ。`ViewTransform`・`DisplayState` は import しない | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager`（クラスの JSDoc）・import の並び（コード） |  |  |
| 04-023 | 4「**描画順**：背景の塗り」 | 描画順は、背景の塗り（内部バッファ全体を背景色）→ 背景グリッド（`showGrid` が偽なら描かない）→ 軸線・原点マーク（常に描く）→ 図形 → 頂点のハンドル → 外枠とそのハンドル → 作成中の図形 → 吸い付きの表示 → 選択矩形 | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc の描画順） |  |  |
| 04-024 | 4「全図形の`draw(ctx)`（」 | 図形は `draw(ctx)`（`outline` が真なら `drawOutline`）、ホバー図形は `drawHover` を呼ぶ | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc） |  |  |
| 04-025 | 4「同じ位置＝全図形の描画の後」 | 頂点のハンドルは全図形の描画の後・作成中の図形の前に描く | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc の描画順（2）） |  |  |
| 04-026 | 4「選ばれていない頂点は画面上8px」 | 頂点のハンドルの見た目（画面上8pxの白い四角・青い枠 `#4a90e2`・線幅1.5px、選ばれている頂点は青で塗る）。定数 `VERTEX_HANDLE_*` は CanvasManager 内 | 消す:ソース | `js/core/CanvasManager.js` `#drawVertexHandles`（JSDoc）・定数 `VERTEX_HANDLE_*`（JSDoc・値はコード） |  |  |
| 04-027 | 4「大きさ・線幅は`÷ view.scale`で」 | 大きさ・線幅は `÷ view.scale` で画面上一定にし、倍率が正の有限値でなければ描かない | 消す:ソース | `js/core/CanvasManager.js` `#drawVertexHandles`（JSDoc） |  |  |
| 04-028 | 4「Phase 10-01。頂点のハンドル」 | 外枠とそのハンドルを足したPhase | 消す:経緯 |  |  |  |
| 04-029 | 4「非`null`のときだけ非公開の」 | 外枠とそのハンドルは頂点のハンドルの後・作成中の図形の前に、`scaleFrame` が非 `null` のときだけ `#drawScaleFrame(frame, scale)` で描く | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc の描画順（2-2））・`#drawScaleFrame`（JSDoc） |  |  |
| 04-030 | 4「外枠の線を線幅`SCALE_FRAME」 | 外枠の線は線幅 `SCALE_FRAME_LINE_WIDTH ÷ view.scale`（画面上1px）・色 `#4a90e2`。倍率が正の有限値でなければ描かない。定数 `SCALE_FRAME_*` は CanvasManager 内 | 消す:ソース | `js/core/CanvasManager.js` `#drawScaleFrame`（JSDoc）・定数 `SCALE_FRAME_*`（JSDoc・値はコード） |  |  |
| 04-031 | 4「（**Phase 10-02**：」 | 傾いた外枠の描き方を足したPhase | 消す:経緯 |  |  |  |
| 04-032 | 4「で傾いた四角形を、そうでなければ」 | `corners` が4点なら `beginPath` → `moveTo`・`lineTo` → `closePath` → `stroke` で傾いた四角形、そうでなければ `bounds` を `strokeRect` | 消す:ソース | `js/core/CanvasManager.js` `#drawScaleFrame`（JSDoc・処理はコード） |  |  |
| 04-033 | 4「今までどおり`bounds`を」 | `bounds` の描き方は今までどおり（過去との比較） | 消す:経緯 |  |  |  |
| 04-034 | 4「回している間だけ`corners`が来る」 | 回している間だけ `corners` が来る（呼び出し側が回転のドラッグ中の控えから渡す） | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc） |  |  |
| 04-035 | 4「ハンドルの四角・線の色・太さは不変」 | ハンドルの四角・線の色・太さは不変（過去との比較） | 消す:経緯 |  |  |  |
| 04-036 | 4「`handles`の並びの順に、選ばれ」 | ハンドルは `handles` の並びの順に頂点のハンドルと同じ見た目（`VERTEX_HANDLE_*` を流用・`÷ view.scale`）で描き、後ろ（角）が前面に重なる。`save`/`restore` する | 消す:ソース | `js/core/CanvasManager.js` `#drawScaleFrame`（JSDoc） |  |  |
| 04-037 | 4「位置を受け取って描くだけで、状態・図形」 | 位置を受け取って描くだけで、状態・図形種別・選択・操作モードを判定しない。傾いた四角形は受け取った `corners` をつなぐだけ、ハンドルの四角は傾けない | 消す:ソース | `js/core/CanvasManager.js` `#drawScaleFrame`（JSDoc） |  |  |
| 04-038 | 4「`draftShape`の`draw」 | 作成中の図形は `draw(ctx)`（`outline` が真なら `drawOutline`）で描く | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc の描画順（3）） |  |  |
| 04-039 | 4「吸い付きの表示（`snapPoint`が」 | 吸い付きの表示は `snapPoint` が非 `null` のとき中を塗った正方形で描く。中の色は結合する吸い付き `#4a90e2`・吸い付くだけ `#ffffff`、枠の色 `#1f4e8c`・大きさ8px・線幅は両方で同じ。大きさ・線幅は `÷ view.scale` で画面上一定。定数は CanvasManager 内 | 消す:ソース | `js/core/CanvasManager.js` `#drawSnapIndicator`（JSDoc）・定数 `SNAP_INDICATOR_*`（JSDoc・値はコード） |  |  |
| 04-040 | 4「Phase 12-03で足した定数」 | 吸い付くだけの白の定数を足したPhase | 消す:経緯 |  |  |  |
| 04-041 | 4「→ 選択矩形。補助描画はいずれも」 | 選択矩形を最後に描く。補助描画はいずれもポリモーフィックに呼び、`draw` に `t` は渡さない（`draw(ctx)`・`drawOutline(ctx, scale, color)`・`drawHover(ctx, scale)` を呼ぶ） | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc の `@param shapes`・描画順（4））・`#drawSelectionRect`（JSDoc） |  |  |
| 04-042 | 5「複合パスの描画（Phase 12-04。」 | 複合パスの描画を足したPhase。`PROJECT_ARCHITECTURE.md` 3章31.・`69_CompoundPathRules.md`・`70_CompoundPathRenderer.md` への参照 | 消す:経緯 |  |  |  |
| 04-043 | 5「を「描く単位ごと」に置き換えた」 | 「全図形の `draw(ctx)`」を「描く単位ごと」に置き換えた | 消す:経緯 |  |  |  |
| 04-044 | 5「の単位を前から順に処理する」 | `render` は `buildDrawUnits(shapes, compoundPaths)` の単位を前から順に処理する。図形1つの単位は `draw`（`outline` が真なら `drawOutline`）、複合パスの単位は `outline` が偽なら `drawCompoundPath` で1つのパス（中の図形の `draw` は呼ばない）、真なら図形ごとの `drawOutline`。ホバー中の図形の `drawHover` は複合パスの単位でも図形ごとに複合パスの直後に呼ぶ | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc の描画順（1）・処理はコード）・`js/core/CompoundPathRenderer.js` `drawCompoundPath`（JSDoc） |  |  |
| 04-045 | 5「単位は中の最初の図形の描画順の位置」 | 複合パスの単位は中の最初の図形の描画順の位置に置かれる | 消す:ソース | `js/core/CompoundPathRules.js` `buildDrawUnits`（JSDoc） |  |  |
| 04-046 | 5「が空なら命令の並びは今までと同じ」 | `compoundPaths` が空なら命令の並びは今までと同じ（過去との比較） | 消す:経緯 |  |  |  |
| 04-047 | 5「は状態を持たず、複合パスの中身・」 | CanvasManager は状態を持たず、複合パスの中身・一番下の図形・スタイルの読み替えは知らない（`CompoundPathRules` が持つ） | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager`（クラスの JSDoc）・`js/core/CompoundPathRules.js` 先頭の責務定義 |  |  |
| 04-048 | 5「importは`CompoundPat」 | CanvasManager が import するのは `CompoundPathRules` の `buildDrawUnits`・`DRAW_UNIT_KIND` と `CompoundPathRenderer` の `drawCompoundPath` | 消す:ソース | `js/core/CanvasManager.js` import の並び（コード） |  |  |
| 04-049 | 5「CompoundPath`を足した」 | import を足した記録 | 消す:経緯 |  |  |  |
| 04-050 | 5「node --test`では確かめられず」 | `CanvasManager` はテストを置かない（描画は `node --test` で確かめない） | 消す:重なる | A3-3300 |  |  |
| 04-051 | 5「evenodd`の穴・アンチエイリアスの」 | `evenodd` の穴・アンチエイリアスの見た目は自動テストで確かめられず、テストプレイで確かめる範囲 | 移す:JSDoc | `js/core/CompoundPathRenderer.js` `drawCompoundPath`（JSDoc に無い） |  |  |
| 04-052 | 5「命令は`test/core/Compo」 | `drawCompoundPath` の命令（順・スタイル・何も描かない条件）は `test/core/CompoundPathRenderer.test.js` で確かめる | 消す:ソース | `test/core/CompoundPathRenderer.test.js` 先頭の責務定義 |  |  |
| 04-053 | 6「**配色の組**：白・黒の2組（定数」 | 配色の組は白・黒の2組（定数 `COLOR_SCHEMES` は CanvasManager 内。背景・グリッドの細線/太線・軸線・原点マーク・アウトラインの線の色） | 消す:ソース | `js/core/CanvasManager.js` `COLOR_SCHEMES`・`ColorScheme`（JSDoc） |  |  |
| 04-054 | 6「が真なら黒の組、偽なら白の組」 | `darkBackground` が真なら黒の組、偽なら白の組 | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc の `state.darkBackground`） |  |  |
| 04-055 | 6「白の組は07-03前の見た目と同じ値」 | 白の組は07-03前の見た目と同じ値（過去との比較） | 消す:経緯 |  |  |  |
| 04-056 | 6「**背景の色はCSSに置かず（」 | 背景の色はCSSに置かず（`index.html` の `#editor-canvas` に背景色を付けない）、配色の組が唯一の定義箇所 | 消す:ソース | `index.html` `#editor-canvas` の前のCSSコメント・`js/core/CanvasManager.js` `COLOR_SCHEMES`（JSDoc） | PROJECT_ARCHITECTURE.md:779 |  |
| 04-057 | 6「ホバーの強調・ハンドル・頂点のハンドル」 | ホバーの強調・ハンドル・頂点のハンドル・外枠とそのハンドル・範囲選択の矩形・吸い付きの表示の色は配色の組に含めず、白黒どちらの組でも同じ固定色 | 移す:JSDoc | `js/core/CanvasManager.js` `COLOR_SCHEMES` |  |  |
| 04-058 | 7「**グリッドの間隔**：」 | グリッドの間隔は `computeGridSpacing` で求め、定規・ステータスバーのグリッド1マスの表示と共有する（間隔の規則を1か所にするため） | 消す:ソース | `js/core/CanvasManager.js` `#drawGrid`（JSDoc）・`js/core/GridSpacingRules.js` 先頭の責務定義 |  |  |
| 04-059 | 7「倍率の検査は`CanvasMana」 | 倍率の検査（正の有限値でなければ描かない）は CanvasManager に残る | 消す:ソース | `js/core/CanvasManager.js` `#drawGrid`（コード） |  |  |
| 04-060 | 8「**`resize()`**：コンスト」 | `resize()` はコンストラクタと `main.js` の `resizeAndRenderViews()` から呼ばれる | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.resize`（JSDoc）・`js/main.js` `resizeAndRenderViews`（JSDoc） |  |  |
| 04-061 | 8「呼ぶのはウィンドウリサイズ時と、」 | 呼ぶのはウィンドウリサイズ時と、図形の一覧のパネルの出し入れでキャンバスの領域の右端が変わるときの `displayState.onChange` | 消す:ソース | `js/main.js` `resizeAndRenderViews`（JSDoc。実際は左のツールバーと右のパネルの列の出し入れ） |  | 相違 |
| 04-062 | 8「。Phase 11-02）」 | `resize()` を呼ぶ契機を足したPhase | 消す:経緯 |  |  |  |
| 04-063 | 8「`render()`を呼ばない（再描画」 | `resize()` は `render()` を呼ばない（再描画トリガーは `main.js` 側の責務） | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.resize`（JSDoc）・`js/main.js` `renderCurrentState`（JSDoc） |  |  |
| 04-064 | 9「可視範囲の計算は対角2隅のみを写すため」 | 可視範囲の計算は対角2隅のみを写すため、回転・せん断を含まない描画変換を前提とする | 消す:ソース | `js/core/CanvasManager.js` `#getVisibleWorldBounds`（JSDoc） |  |  |
| 04-065 | 9「ビューに回転を加える場合は四隅を写す」 | ビューに回転を加えるなら四隅を写す実装への変更が要り、グリッド・原点表示の両方に影響する | 移す:JSDoc | `js/core/CanvasManager.js` `#getVisibleWorldBounds` |  |  |
| 04-066 | 9「軸線はグリッド線と重なって描かれるため」 | 軸線はグリッド線と重なって描かれるため、色を変える場合は見分けやすさを再確認する | 移す:JSDoc | `js/core/CanvasManager.js` `COLOR_SCHEMES` |  |  |
| 04-067 | 9「初期表示（開く・新規作成・」 | 初期表示は、開く・新規作成・開く（ファイル）・起動時の復元とビューのリセット時に、ビュー変換を初期表示へ戻す | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（JSDoc の手順5）・`js/main.js` `resetViewToCenter`（JSDoc） |  |  |
| 04-068 | 9「の中央・倍率100%に位置する」 | 原点がキャンバスの領域の中央・倍率100%に位置する（`main.js` の `resetViewToCenter`） | 消す:ソース | `js/main.js` `resetViewToCenter`（JSDoc） |  |  |
| 04-069 | 9「定規の分と、一覧のパネルが出ている間は」 | 領域の範囲は定規の分と一覧のパネルが出ている間はその幅の分だけ狭まったキャンバスの領域 | 消す:ソース | `js/main.js` `resetViewToCenter`（JSDoc。実際は上端の2行・定規・ステータスバーと左のツールバー・右のパネルの列（出ているとき）を除いた領域） |  | 相違 |
| 04-070 | 9「ウィンドウの大きさの変更には追従しない」 | ウィンドウの大きさの変更には追従しない | 消す:ソース | `js/main.js` `resetViewToCenter`（JSDoc） |  |  |
| 04-071 | 9「インポートでは表示を変えない」 | インポートでは表示（ビュー変換）を変えない | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（JSDoc の ■インポート） |  |  |
