# `01_index_html.md` 前半（画面の領域〜キャンバスの一覧のパネルのファイル）の行き先の表

* 元の資料: `./_doc/arch/01_index_html.md`
* 表が覆う行の範囲: 1〜14行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 01-001 | 1「スタイルはCSSファイル分割せず」 | index.html のスタイルは CSS ファイルに分けず `<style>` タグに内包する | 移す:先頭 | `index.html` | | |
| 01-002 | 1「配置・見た目はマークアップとCSSの宣言を正とする」 | 配置・見た目の正はマークアップと CSS の宣言である | 移す:先頭 | `index.html` | | |
| 01-003 | 1「CSSコメントの中の見積もりの数値は」 | CSS コメントの中の見積もりの数値は正本でなく、古いことがある | 移す:先頭 | `index.html` | | |
| 01-004 | 2「**画面の領域**：上端に上端の2行」 | 画面の領域の並び（上端の2行・定規・左のツールバー・ステータスバー・右のパネルの列・その間のキャンバスの領域） | 消す:ソース | `index.html` `:root`（先頭のCSSコメント12〜14行・`.side-panel-column` `.left-toolbar` のCSSコメント・HTMLの並び（コード）） | | |
| 01-005 | 2「行。Phase 10-03・13-01」 | 上端の2行へ Phase 10-03・13-01 で変えたという経緯 | 消す:経緯 | | | |
| 01-006 | 2「`#left-toolbar`。Phase 13-01」 | 左のツールバーを Phase 13-01 で足したという経緯 | 消す:経緯 | | | |
| 01-007 | 2「`#side-panel-column`。Phase 13-01」 | 右のパネルの列を Phase 13-01 で足したという経緯 | 消す:経緯 | | | |
| 01-008 | 2「`#item-list-panel`。Phase 11-02」 | 図形の一覧のパネルを Phase 11-02 で足したという経緯 | 消す:経緯 | | | |
| 01-009 | 2「フロートウィンドウとして残るのは」 | フロートウィンドウとして残るのは `?dev` の確認用ウィンドウだけ | 消す:ソース | `index.html` `.float-window`（CSSコメント644行・`#window-dev-panel` のCSSコメント938行） | | |
| 01-010 | 2「が唯一の定義箇所（定規の太さ」 | 画面の領域の寸法は `<style>` 先頭の `:root` のカスタムプロパティだけが定義箇所（定規の太さも1か所） | 残す:2章 | `index.html` `:root` | PROJECT_ARCHITECTURE.md:23・567 | |
| 01-011 | 2「40pxなど写した値を作らない」 | 上端の2行の高さの半分を別の値（40pxなど）に写して作らない | 残す:2章 | `index.html` `:root`（`--toolbar-height`） | | |
| 01-012 | 2「を作らない。Phase 10-03）」 | 上端の2行の高さの規則を Phase 10-03 で定めたという経緯 | 消す:経緯 | | | |
| 01-013 | 2「寸法は`<style>`先頭の`:root`」 | 各カスタムプロパティの意味と値（`--toolbar-height` 80px・`--statusbar-height`・`--ruler-size`・`--left-toolbar-width` 44px・`--item-list-width`・`--canvas-row-height` 34px・`--canvas-row-gap` 4px・`--canvas-list-initial-rows` 5・`--item-row-height` 36px・`--canvas-area-*`・`--float-window-*`） | 消す:ソース | `index.html` `:root`（CSSコメント12〜33行・値はコード） | | |
| 01-014 | 2「44px。右の罫線1pxを含む。Phase 13-01）」 | 左のツールバーの幅を Phase 13-01 で足したという経緯 | 消す:経緯 | | | |
| 01-015 | 2「名前は図形の一覧の幅だったときのまま」 | `--item-list-width` の名前が旧称（図形の一覧の幅）のままという旧称の説明 | 消す:経緯 | | | |
| 01-016 | 2「Phase 11-02・13-01）」 | `--item-list-width` を Phase 11-02・13-01 で変えたという経緯 | 消す:経緯 | | | |
| 01-017 | 2「（この4つはキャンバスの一覧・図形の一覧の行の高さ」 | `--canvas-row-height` など4つはキャンバスの一覧・図形の一覧の行の高さ | 消す:ソース | `index.html` `:root`（CSSコメント29行） | | |
| 01-018 | 2「の行の高さ。Phase 13-01）」 | 行の高さの4つを Phase 13-01 で足したという経緯 | 消す:経緯 | | | |
| 01-019 | 2「ツールバー・ステータスバー・定規・定規の角の地の色は」 | 上端の2行・ステータスバー・定規・定規の角の地の色は `--frame-background-color` で共有する | 消す:ソース | `index.html` `:root`（CSSコメント21行・`--frame-background-color`） | | |
| 01-020 | 2「キャンバス（`#editor-canvas`）と読み込み中の覆い要素は」 | キャンバスと覆い要素は1つのCSSルールで同じ領域に置き、`<canvas>` が置換要素で left・right で伸びないため width/height を変数で明示する | 消す:ソース | `index.html` `#editor-canvas, .canvas-loading-cover`（CSSコメント394〜396行） | | |
| 01-021 | 2「定規（横は`--toolbar-height`の下」 | 定規の分だけキャンバスの領域を `--canvas-area-top`・`--canvas-area-left` で狭め、幅・高さ・フロートウィンドウの既定位置の基準が追従する | 消す:ソース | `index.html` `:root`（CSSコメント12〜14行・23行・35行・`--canvas-area-top` `--canvas-area-left`（コード）） | | |
| 01-022 | 2「（領域を狭めるときに直すのはこの2行）」 | キャンバスの領域を狭めるときに直すのは `--canvas-area-top` と `--canvas-area-left` の2行 | 移す:先頭 | `index.html` | | |
| 01-023 | 2「Phase 13-01から、キャンバスの領域は」 | キャンバスの領域が左端も狭くなったのは Phase 13-01 からという経緯 | 消す:経緯 | | | |
| 01-024 | 2「領域は左端も左のツールバーの幅」 | キャンバスの領域は左端も左のツールバーの幅の分だけ狭く、`--vertical-ruler-left`・`--canvas-area-left`・`--float-window-left` は `:root` でなく `body` の規則に置く（`body.float-windows-hidden` で上書きするため） | 消す:ソース | `index.html` `body`（CSSコメント35〜36行・47行・`--vertical-ruler-left`（コード）） | | |
| 01-025 | 2「1280×800ではキャンバスの領域がx 64」 | 1280×800 ではキャンバスの領域が x 64〜1040・y 100〜772（976×672） | 消す:ソース | `index.html` `:root`・`body`（コード：数値は書かれておらず、左のツールバー44px＋定規20px、右のパネルの列240px、上端80px＋定規20px、ステータスバー28px から計算で出る値） |  |  |
| 01-026 | 2「Phase 11-02から、キャンバスの領域は」 | キャンバスの領域が右端も狭くなったのは Phase 11-02 からという経緯 | 消す:経緯 | | | |
| 01-027 | 2「`--canvas-area-right`と`--canvas-area-width`は」 | キャンバスの領域は右端も右のパネルの列の幅の分だけ狭く、`--canvas-area-right`・`--canvas-area-width` は `body` の規則に置く（`body.float-windows-hidden` で `0px`） | 消す:ソース | `index.html` `body`（CSSコメント35〜36行・47行・body の規則（コード）） | | |
| 01-028 | 2「`:root`に置いたままでは動かない：」 | `:root` に置くと `var()` が宣言した要素で解決されるため `body` のクラスで上書きしても届かない | 消す:ソース | `index.html` `body`（CSSコメント35〜36行） | | |
| 01-029 | 2「`0px`の単位を省かない」 | `0px` の単位を省かない（`calc` の引き算が無効になる） | 消す:ソース | `index.html` `body`（CSSコメント36行） | | |
| 01-030 | 2「使う側の`#editor-canvas`・`.canvas-loading-cover`」 | 使う側（`#editor-canvas`・`.canvas-loading-cover`・`#ruler-horizontal`）はすべて `body` の子孫で `var(--canvas-area-width)` に追従する | 消す:ソース | `index.html` `body`（CSSコメント36行・使う側のCSS（コード）） | | |
| 01-031 | 2「定規の要素`#ruler-horizontal`・`#ruler-vertical`」 | 定規の要素（2つの `<canvas>` と角の `<div>`）を `#canvas-loading-cover` の直後に静的に置き、`.ruler` の位置をキャンバスの領域の左端・上端にそろえる（横の定規の左端は `--canvas-area-left`、縦の定規・角の左端は `--vertical-ruler-left`） | 消す:ソース | `index.html` `.ruler`（CSSコメント426〜436行・HTMLの並び（コード）） | | |
| 01-032 | 2「Phase 13-01で`left: 0`から」 | 縦の定規・角の `left` を Phase 13-01 で変えたという経緯 | 消す:経緯 | | | |
| 01-033 | 2「キャンバスと同じく**定規の`<canvas>`にも」 | 定規の `<canvas>` にも枠線・内側の余白を付けない（位置とキャンバスの座標がずれるため） | 消す:ソース | `index.html` `.ruler`（CSSコメント429行） | | |
| 01-034 | 2「縦の定規はステータスバーの上で終わる」 | 縦の定規はステータスバーの上で終わる | 消す:ソース | `index.html` `#ruler-vertical`（CSSコメント442行） | | |
| 01-035 | 2「定規は兄弟要素のため」 | 定規の上の押下・クリック・ホイールはキャンバスへ届かない | 消す:ソース | `index.html` `.ruler`（CSSコメント426〜429行「定規の上の押下・ホイールはキャンバスへ届かない」。理由は重なり順（z-index 8でキャンバス・覆い要素より前面）） |  |  |
| 01-036 | 2「**キャンバスに枠線・内側の余白を付けない**」 | キャンバスに枠線・内側の余白を付けない（`InputTracker.getScreenCoordinate` の `clientWidth / rect.width` の比が1でなくなり座標がずれるため）。領域を狭めるときは `:root`・`body` のカスタムプロパティで行う | 消す:ソース | `index.html` `#editor-canvas, .canvas-loading-cover`（CSSコメント394〜396行） | PROJECT_ARCHITECTURE.md:567 | |
| 01-037 | 2「**`#editor-canvas`に背景色をCSSで付けない**」 | `#editor-canvas` に背景色をCSSで付けない（背景の白/黒は `CanvasManager` の配色の組で塗り、色の定義を1か所にするため） | 消す:ソース | `index.html` `#editor-canvas`（CSSコメント404行） | | |
| 01-038 | 2「重なりの順（`z-index`）：」 | 重なりの順（キャンバス1 → 覆い要素5 → 上端の2行・ステータスバー・定規・左のツールバー・右のパネルの列8 → フロートウィンドウ10以上。`WindowManager` の最前面化で増える一方） | 消す:ソース | `index.html` `.toolbar, .status-bar` `.canvas-loading-cover` `.float-window`（CSSコメント410行・685行・838行・z-index の値（コード））・`js/core/WindowManager.js` `WindowManager`（`#currentMaxZIndex` のJSDoc） | PROJECT_ARCHITECTURE.md:23・782・1091・1107 | |
| 01-039 | 2「ブラウザのウィンドウの大きさの変化と」 | ウィンドウの大きさの変化と左のツールバー・右のパネルの列の出し入れ（`Tab`）は、`main.js` の `resizeAndRenderViews()`（`canvasManager.resize()` → `rulerRenderer.resize()` → `renderCurrentState()` → `renderRulers()`）が追従する | 消す:ソース | `js/main.js` `resizeAndRenderViews`（JSDoc・本文のコード） | 02_main.md:3・4 | |
| 01-040 | 2「絵はキャンバスの左上からの位置を保つため」 | 絵はキャンバスの左上からの位置を保つため、領域の端が変わると画面の上では絵が左右へ動いて見える | 移す:JSDoc | `js/main.js` `resizeAndRenderViews`（JSDoc に「絵の位置と倍率は動かない」とだけある） | | |
| 01-041 | 2「（呼ぶのは`window`の`resize`と」 | 呼ぶのは `window` の `resize` と `DisplayWiring` の生成の直後に登録した `displayState.onChange` の2経路。ビュー変換の値に触れないので絵の位置と倍率は動かない | 消す:ソース | `js/main.js` `resizeAndRenderViews`（JSDoc・`displayState.onChange(resizeAndRenderViews)` の直前のコメント） | 02_main.md:3・4 | |
| 01-042 | 3「**ツールバー・ステータスバー**：固定の要素」 | ツールバー・ステータスバー・定規は固定の要素で、フロートウィンドウではない（`WindowManager` の管理対象外） | 消す:ソース | `index.html` `.toolbar, .status-bar`（CSSコメント408〜410行）・`.ruler`（CSSコメント426〜429行） |  |  |
| 01-043 | 3「高さ固定で、ツールバーは2行（」 | 高さ固定で、ツールバーは `<header>` の中の `<div class="toolbar-row">` 2つ（`.toolbar` は `flex-direction: column`、行は `flex: 1 1 0` で高さを等分） | 消す:ソース | `index.html` `.toolbar` `.toolbar-row`（CSSコメント456行・465行・コード） | | |
| 01-044 | 3「高さを等分する。Phase 10-03）」 | ツールバーの2行化を Phase 10-03 で行ったという経緯 | 消す:経緯 | | | |
| 01-045 | 3「ステータスバーは1行（どの行も」 | ステータスバーは1行で、どの行も `flex-wrap: nowrap; overflow: hidden` | 消す:ソース | `index.html` `.toolbar, .status-bar`（CSSコメント408〜409行・コード） | | |
| 01-046 | 3「各行の収まらない右側の項目は画面の外へ切れる」 | 各行の収まらない右側の項目は画面の外へ切れ、折り返し・横スクロールはせず、ステータスバーのキャンバス名だけは先に `…` で省略される | 消す:ソース | `index.html` `.toolbar, .status-bar`（CSSコメント409行）・`.canvas-name-display`（CSSコメント777〜778行） | | |
| 01-047 | 3「折り返し・横スクロール・省略メニューは無い」 | 省略メニューは無い | 移す:先頭 | `index.html` | | |
| 01-048 | 3「`user-select: none`。項目は」 | ツールバー・ステータスバーは `user-select: none` | 消す:ソース | `index.html` `.toolbar, .status-bar`（コード） | | |
| 01-049 | 3「項目はまとまりごとに置く：ツールバーは行」 | 項目はまとまりごとに置く（ツールバーは行の中の `.toolbar-group`、ステータスバーは左右の `.status-bar-side` の中の `.status-bar-group`） | 消す:ソース | `index.html` `.toolbar` `.status-bar-side`（CSSコメント456行・585行・HTMLの並び（コード）） | | |
| 01-050 | 3「まとまりの区切りは隣接セレクタ」 | まとまりの区切りは隣接セレクタ（`.toolbar-group + .toolbar-group`・`.status-bar-group + .status-bar-group`）の `border-left` で付け、区切りの要素は置かない | 消す:ソース | `index.html` `.toolbar-group + .toolbar-group`（CSSコメント482行）・`.status-bar-group + .status-bar-group`（CSSコメント613行） | | |
| 01-051 | 3「項目を足すときはまとまりを足すだけで」 | 項目を足すときはまとまりを足すだけで既存のまとまりを変えない | 消す:ソース | `index.html` `.toolbar-group + .toolbar-group`（CSSコメント482行）・`.status-bar-right`（CSSコメント598〜600行） | | |
| 01-052 | 3「保っているid（`main.js`・`wiring/DisplayWiring`が」 | 保っている id は `main.js`・`DisplayWiring` が `getElementById` で解決する | 消す:ソース | `js/main.js`（`getElementById`（コード））・`js/wiring/DisplayWiring.js` `DisplayWiring`（コンストラクタの `getElementById`（コード）） | | |
| 01-053 | 3「`#menu-backdrop`・`#menu-bar`（ツールバー。覆いと」 | `#menu-backdrop`（覆い）・`#menu-bar`（1行目の左端のメニューバー。中身は JS が作る） | 消す:ソース | `index.html` `#menu-bar` `#menu-backdrop`（HTML（コード））・`js/palette/MenuBar.js` `MenuBar`（JSDoc：`#menu-bar` へメニューを作る） | | |
| 01-054 | 3「`#option-style-group`・`#option-stroke-toggle`」 | オプションバーの各まとまり・各要素の id の一覧（スタイル・位置・大きさ・変形・整列・角・分割の各まとまり） | 消す:ソース | `index.html` `#option-style-group` ほか（HTML（コード）） | | |
| 01-055 | 3「`#option-reference-nw`〜`#option-reference-se`」 | 基準点の9つの id は `#option-reference-<名前>`（`nw`・`n`・`ne`・`w`・`center`・`e`・`sw`・`s`・`se`） | 消す:ソース | `index.html` `#option-reference-nw` ほか（HTML（コード）：`data-reference-point`） | | |
| 01-056 | 3「`main.js`はまとまりのルート要素」 | `main.js` はまとまりのルート要素7つだけを解決し、中の要素は UI 部品がルート要素内で解決する | 消す:ソース | `js/main.js`（`OptionBar*Group` の生成の `getElementById`（コード））・`js/palette/OptionBarStyleGroup.js` `OptionBarStyleGroup`（JSDoc） | | |
| 01-057 | 3「`#canvas-name-display`・`#cursor-readout`」 | ステータスバーの id（`#canvas-name-display`・`#cursor-readout`・`#selection-size-readout`・`#grid-size-readout`） | 消す:ソース | `index.html` `#cursor-readout` ほか（HTML（コード））・`js/main.js`・`js/wiring/DisplayWiring.js` `DisplayWiring`（`getElementById`（コード）） | | |
| 01-058 | 3「`#view-toggle-group`（まとまりのルート要素。中の」 | `#view-toggle-group` はルート要素で、中の3つのボタンは `ViewToggleGroup` がルート要素内で解決する | 消す:ソース | `js/palette/ViewToggleGroup.js` `ViewToggleGroup`（JSDoc「まとまりの構成」） | | |
| 01-059 | 3「`#unit-snap-group`（まとまりのルート要素。中の」 | `#unit-snap-group` はルート要素で、中の2つのボタンは `UnitSnapGroup` がルート要素内で解決する | 消す:ソース | `js/palette/UnitSnapGroup.js` `UnitSnapGroup`（JSDoc「まとまりの構成」） | | |
| 01-060 | 3「で解決する。Phase 07-05）」 | スナップのまとまりを Phase 07-05 で足したという経緯 | 消す:経緯 | | | |
| 01-061 | 3「`#view-zoom-display`・`#view-fit`・`#view-reset`（ステータスバー）」 | 表示倍率の id（`#view-zoom-display`・`#view-fit`・`#view-reset`） | 消す:ソース | `index.html` `#view-zoom-display`（HTML（コード））・`js/main.js`（`getElementById`（コード）） | | |
| 01-062 | 3「`#ruler-horizontal`・`#ruler-vertical`・`#ruler-corner`（定規。」 | 定規の id と、`main.js` は2本の `<canvas>` だけを `RulerRenderer` へ渡す | 消す:ソース | `js/main.js`（`new RulerRenderer(document.getElementById('ruler-horizontal'), …)`（コード））・`index.html` `#ruler-corner`（HTML（コード）） | | |
| 01-063 | 4「**ボタンの見た目**：上端の2行・ステータスバー・左のツールバーのボタンは」 | 上端の2行・ステータスバー・左のツールバーのボタンはアイコンのみで、文字のラベルは付けない（`class="tool-btn icon-btn"`） | 消す:ソース | `index.html` `.icon-btn`（CSSコメント748〜749行・各ボタンの class（コード）） | | |
| 01-064 | 4「例外はスナップの単位のボタン`#unit-snap-unit-toggle`で」 | 例外はスナップの単位のボタン `#unit-snap-unit-toggle` で、今の単位の数字を表示する | 消す:ソース | `js/palette/UnitSnapGroup.js` `UnitSnapGroup`（JSDoc「単位のボタンは…文字（今の単位の数字）」） | | |
| 01-065 | 4「メニューバーの名前・項目は文字で」 | メニューバーの名前・項目は文字で、`tool-btn icon-btn` ではない | 消す:ソース | `js/palette/MenuBar.js` `MenuBar`（`menu-name`・`menu-item` のクラス（コード）） | | |
| 01-066 | 4「アイコンは`index.html`のそのボタンの中身の1か所だけに書く」 | アイコンは `index.html` のそのボタンの中身の1か所だけに書き、JS はボタンの中身を書き換えず、CSS の `content` で重ねない | 移す:先頭 | `index.html` | 01_index_html.md:5 | |
| 01-067 | 4「例外は単位のボタンの数字を書く`palette/UnitSnapGroup.js`と」 | アイコンを JS が書く例外は、単位のボタンの数字を書く `UnitSnapGroup` と、選択・頂点の選択のボタンの中身を `<canvas>` に入れ替える `ToolIconWiring` の2つ | 消す:ソース | `js/palette/UnitSnapGroup.js` `UnitSnapGroup`（JSDoc）・`js/wiring/ToolIconWiring.js` `drawToolIcons`（JSDoc・先頭の責務定義） | | |
| 01-068 | 4「説明とショートカットは`title`に書く」 | 説明とショートカットは `title` に書く | 消す:ソース | `index.html` 各ボタンの `title`（HTML（コード）） | 01_index_html.md:10 | |
| 01-069 | 4「**例外（Phase 08-02a）**」 | 例外の取り決めを Phase 08-02a で足したという経緯 | 消す:経緯 | | | |
| 01-070 | 4「左のツールバーの選択のボタン`#tool-select`と頂点の選択のボタン」 | 選択のボタンと頂点の選択のボタンは `index.html` では中身を空にし、起動時に `ToolIconWiring` がスプライトJS（`asset/sprite/`）を描いた `<canvas>`（20×20px）を中へ入れる | 消す:ソース | `js/wiring/ToolIconWiring.js` `drawToolIcons`（JSDoc・先頭の責務定義・`ICON_CANVAS_SIZE`（コード））・`index.html` `#tool-select` `#tool-vertex`（HTML（コード）） | | |
| 01-071 | 4「（アイコンの定義をスプライトJSの1か所にするため」 | 選択・頂点の選択のアイコンを `index.html` に書かないのは、アイコンの定義をスプライトJSの1か所にするため | 移す:JSDoc | `js/wiring/ToolIconWiring.js` `drawToolIcons`（JSDoc に理由が無い） | | |
| 01-072 | 4「仮のアイコンで、後日本アプリで描き直して差し替える」 | 仮のアイコンで、後日本アプリで描き直して差し替えるという予定 | 消す:経緯 | | | |
| 01-073 | 4「`.icon-btn`のルールの後に`.icon-btn canvas」 | `.icon-btn` のルールの後に `.icon-btn canvas { display: block; }` を置く（`<canvas>` のベースラインの隙間をなくす） | 移す:先頭 | `index.html` `.icon-btn canvas`（CSSのコメント） |  |  |
| 01-074 | 4「大きさはJSが要素へ直接設定する」 | アイコンの `<canvas>` の大きさは JS が要素へ直接設定する | 消す:ソース | `js/wiring/ToolIconWiring.js` `drawIconInto`（`canvas.style.width`・`canvas.style.height`（コード）） | | |
| 01-075 | 4「ボタンは32×32のまま」 | アイコンを入れてもボタンは 32×32 | 消す:ソース | `js/wiring/ToolIconWiring.js` `ICON_CANVAS_SIZE`（JSDoc「ボタンは32×32のまま」）・`index.html` `.icon-btn`（width・height（コード）） | | |
| 01-076 | 4「`#tool-vertex`は`aria-pressed`を付けず」 | `#tool-vertex` は `aria-pressed` を付けず（押し込みは `.active`）、押し込みの初期状態は `#tool-select` の `active` のみ | 消す:ソース | `index.html` `#tool-select` `#tool-vertex`（HTML（コード）） | | |
| 01-077 | 4「`.icon-btn`は`.tool-btn`のルールの後に置き」 | `.icon-btn` は `.tool-btn` のルールの後に置き、大きさと中央寄せだけを上書きする（押し込み・押せない・ホバーは `.tool-btn` のルールをそのまま使う） | 消す:ソース | `index.html` `.icon-btn`（CSSコメント748〜749行・CSSの並び（コード）） | | |
| 01-078 | 4「オプションバーの線・塗りのON/OFFのボタンは`aria-pressed`」 | 線・塗りの ON/OFF のボタンは `aria-pressed`（`"true"`／`"false"`／`"mixed"`）が状態の持ち方で、ON の押し込みは `.tool-btn.active` のルールを共有し、そろっていない（`mixed`）は破線の枠のルール1つ | 消す:ソース | `js/palette/OptionBarStyleGroup.js` `OptionBarStyleGroup`（JSDoc「ON/OFFのボタンは`aria-pressed`で状態を表す」）・`index.html` `.tool-btn[aria-pressed="mixed"]`（CSSコメント743行・コード） |  |  |
| 01-079 | 5「**表示の切り替えのボタンの押し込み**：ステータスバーの▢◐▦」 | ▢◐▦と⛶は `tool-btn icon-btn` で、▢◐▦の押し込みは `.active`（`.tool-btn.active`）で表し、⛶は押し込みの状態を持たない | 消す:ソース | `js/palette/ViewToggleGroup.js` `ViewToggleGroup`（JSDoc「押し込みは`.active`のみで表す」）・`index.html` `#view-outline-toggle` ほか（HTML（コード）） | | |
| 01-080 | 5「（Phase 13-01でツールバーの🧰」 | ツールバーの🧰 `#float-windows-toggle` を Phase 13-01 でなくしたという経緯 | 消す:経緯 | | | |
| 01-081 | 5「**`aria-pressed`を付けない**（付けると」 | 表示の切り替えのボタンに `aria-pressed` を付けない（付けると `isToggleButtonElement` が真になり、フォーカス中の `Space` がパンにならなくなるため） | 消す:ソース | `js/palette/ViewToggleGroup.js` `ViewToggleGroup`（JSDoc「`aria-pressed`は付けない」）・`js/core/FocusKeyYieldRules.js` `isSpaceYieldedElement`（JSDoc） | PROJECT_ARCHITECTURE.md:565 | |
| 01-082 | 5「押し込みの初期状態は`index.html`に書かない」 | 押し込みの初期状態は `index.html` に書かず、起動時に `DisplayWiring` の同期関数が付ける（既定値を二重に書かないため） | 移す:JSDoc | `js/wiring/DisplayWiring.js` `#syncViewToggleGroup`（JSDoc は「起動時にも`syncAll()`で1回呼び出す」までで、`index.html` に書かない理由が無い） | | |
| 01-083 | 5「アイコン（▢◐▦⛶。仮）は各ボタンのマークアップの1か所だけ」 | アイコンは各ボタンのマークアップの1か所だけ | 移す:先頭 | `index.html` | 01_index_html.md:4 |  |
| 01-084 | 6「**スナップのまとまり**（Phase 07-05）」 | スナップのまとまりを Phase 07-05 で足したという経緯 | 消す:経緯 | | | |
| 01-085 | 6「`<div id="unit-snap-group" class="status-bar-group">`の中にON/OFFのボタン」 | `#unit-snap-group` の中に ON/OFF のボタン `#unit-snap-toggle` と単位のボタン `#unit-snap-unit-toggle`（中身は空）の2つ（どちらも `tool-btn icon-btn`） | 消す:ソース | `js/palette/UnitSnapGroup.js` `UnitSnapGroup`（JSDoc「まとまりの構成」）・`index.html` `#unit-snap-group`（HTML（コード）） | | |
| 01-086 | 6「（アイコン🧲は仮。そのボタンの中身の1か所だけ。」 | アイコン🧲はボタンの中身の1か所だけ | 移す:先頭 | `index.html` | 01_index_html.md:4・5 |  |
| 01-087 | 6「**2つとも`aria-pressed`を付けない**」 | 2つとも `aria-pressed` を付けない（付けると `isToggleButtonElement` が真になりフォーカス中の `Space` がパンにならないため。押し込みは `.active`） | 消す:ソース | `js/palette/UnitSnapGroup.js` `UnitSnapGroup`（JSDoc「`aria-pressed`は付けない」）・`js/core/FocusKeyYieldRules.js` `isSpaceYieldedElement`（JSDoc） | PROJECT_ARCHITECTURE.md:565 | |
| 01-088 | 6「**押し込みの初期状態・単位のボタンの文字と`title`は`index.html`に書かない**」 | 押し込みの初期状態・単位のボタンの文字と `title` は起動時に `DisplayWiring` の `syncAll()`（`syncUnitSnapGroup`）が付ける | 消す:ソース | `js/wiring/DisplayWiring.js` `#syncUnitSnapGroup`（JSDoc）・`js/palette/UnitSnapGroup.js` `render` | 36_DisplayWiring.md:9 | |
| 01-089 | 6「既定値を二重に書かないため」 | 押し込みの初期状態・単位の文字と `title` を `index.html` に書かないのは、既定値を二重に書かないため | 移す:JSDoc | `js/wiring/DisplayWiring.js` `#syncUnitSnapGroup`（JSDoc に理由が無い） | | |
| 01-090 | 6「文字は今の単位の数字`1`・`10`、`title`は」 | 文字は今の単位の数字（`1`・`10`）、`title` は `スナップの単位: 1px`／`スナップの単位: グリッド (10px)` で、定義は `UNIT_TITLE_FORMATS` | 消す:ソース | `js/palette/UnitSnapGroup.js` `UNIT_TITLE_FORMATS`（JSDoc「唯一の定義箇所」） | 13_palette.md:27 | |
| 01-091 | 6「CSS`#unit-snap-unit-toggle { font-variant-numeric: tabular-nums; }`（幅は」 | `#unit-snap-unit-toggle { font-variant-numeric: tabular-nums; }`（幅は `.status-bar .icon-btn` の24pxで固定され、文字が `1`・`10` で変わってもまわりが動かない） | 消す:ソース | `index.html` `#unit-snap-unit-toggle`（CSSコメント772〜773行・コード） | | |
| 01-092 | 6「1280px幅で、`#unit-snap-group`は左から1107〜1168px」 | 1280px幅でのステータスバーの各まとまりの位置・最後のボタンの右端（1272px）の実測値 | 保留 | 1280px幅の実測値で、ソースの CSS から値は読めるが記載の要否は設計側の判断（現在の値かの確認も要る） | | |
| 01-093 | 6「ツールバーの最後のボタンの右端は637pxのまま」 | ツールバーの最後のボタンの右端は637pxのまま、現場設計AIの実測・発注者のテストプレイ（2026-11-14）で問題なしという記録 | 消す:経緯 | | | |
| 01-094 | 6「1280px幅でのステータスバーの残りは8pxで」 | 1280px幅でのステータスバーの残りは8px で、右側へ項目をもう1つ足すと収まらない | 保留 | 1280px幅の実測値（01-092 と同じ）で、現在の値かをこの調査では確かめていない | | |
| 01-095 | 6「（足すときは、項目の並び・幅の見直しが要る）」 | ステータスバーの右側へ項目を足すときは項目の並び・幅の見直しが要る | 移す:先頭 | `index.html` | | |
| 01-096 | 7「**ステータスバーの並びと縮む項目**：左側`.status-bar-left`は名前のまとまり」 | ステータスバーの並び（左側：名前のまとまり → 座標 → 選んでいる図形の大きさ → グリッド1マス、右側：表示の切り替え → スナップ → 表示倍率） | 消す:ソース | `index.html` `.status-bar-left` `.status-bar-right`（HTMLの並び（コード）・CSSコメント585〜605行） | | |
| 01-097 | 7「`#selection-size-readout`。Phase 11-05」 | 選んでいる図形の大きさの表示を Phase 11-05 で足したという経緯 | 消す:経緯 | | | |
| 01-098 | 7「`#unit-snap-group`。Phase 07-05」 | スナップのまとまりを Phase 07-05 で足したという経緯 | 消す:経緯 | | | |
| 01-099 | 7「`.status-bar-group`は縮まず」 | `.status-bar-group` は縮まず（`flex: none`）、縮むのは名前のまとまりだけ | 消す:ソース | `index.html` `.status-bar-group` `.status-bar-group-shrink`（CSSコメント606行・619行・コード） | | |
| 01-100 | 7「**`.status-bar-left`は`display: contents`で箱を作らず**」 | `.status-bar-left` は `display: contents` で箱を作らず、右側は `margin-left: auto` で右端へ寄せる（`.status-bar` の `justify-content` は `flex-start`） | 消す:ソース | `index.html` `.status-bar-left` `.status-bar-right`（CSSコメント575行・590〜600行） | | |
| 01-101 | 7「理由：左側を箱（入れ子のflex）にすると」 | 左側を入れ子の flex の箱にすると、`min-width: 0` を付けない限り名前が縮まず、付けると縮まないまとまりが右側へはみ出して重なるため | 消す:ソース | `index.html` `.status-bar-left`（CSSコメント590〜594行） | | |
| 01-102 | 7「この作りで、幅が足りないときはまず名前だけが」 | 幅が足りないときはまず名前だけが省略表示で縮み、それでも足りないと右側が右端から切れる（左側の表示は右側へ重ならない） | 消す:ソース | `index.html` `.status-bar-left`（CSSコメント593〜594行） | | |
| 01-103 | 7「まとまりを足すときは`.status-bar-left`/`.status-bar-right`の中へ」 | まとまりを足すときは `.status-bar-left`/`.status-bar-right` の中へ `.status-bar-group` を足すだけでよい | 消す:ソース | `index.html` `.status-bar-right`（CSSコメント598〜600行） | | |
| 01-104 | 7「`.status-readout`は`white-space: pre`」 | `.status-readout` は `white-space: pre`（項目の間の空白2つを保つ）・数字は等幅・最小の幅（24ch・22ch・17ch。桁が変わっても右側が揺れないため。超える桁ではその分伸びる） | 消す:ソース | `index.html` `.status-readout` `#cursor-readout`（CSSコメント624〜626行・コード） | | |
| 01-105 | 8「**フロートウィンドウをまとめて隠すCSS**：」 | `body.float-windows-hidden .float-window { display: none; }` でフロートウィンドウをまとめて隠す | 消す:ソース | `index.html` `body.float-windows-hidden .float-window`（CSSコメント644〜645行・コード） | | |
| 01-106 | 8「各ウィンドウの`hidden`属性・位置・重なり順には触れない」 | 各ウィンドウの `hidden` 属性・位置・重なり順には触れない | 消す:ソース | `index.html` `body.float-windows-hidden .float-window`（CSSコメント644〜645行） | | |
| 01-107 | 8「（`.float-window`と、`hidden`属性を付ける要素は`display`を」 | `.float-window` と `hidden` 属性を付ける要素は `display` を指定していないため `hidden` 属性と衝突せず、ウィンドウ自体が `display: none` になれば中の `display` 指定の要素も隠れる | 移す:先頭 | `index.html` `.float-window` `body.float-windows-hidden .float-window`（CSSのコメント） |  |  |
| 01-108 | 8「クラス名は`index.html`のCSSと`wiring/DisplayWiring`の」 | クラス名 `float-windows-hidden` は `index.html` のCSSと `DisplayWiring` の `#syncFloatWindowVisibility` の2か所だけ | 消す:ソース | `js/wiring/DisplayWiring.js` `#syncFloatWindowVisibility`（JSDoc）・`index.html` `body.float-windows-hidden .float-window`（コード） | PROJECT_ARCHITECTURE.md:784 | |
| 01-109 | 8「**Phase 13-01から**」 | 左のツールバーと右のパネルの列も同じクラスで隠れるようにしたのは Phase 13-01 からという経緯 | 消す:経緯 | | | |
| 01-110 | 8「左のツールバーと右のパネルの列も同じクラスで」 | 左のツールバーと右のパネルの列も同じクラスで隠れる（`visibility: hidden`。`display: none` にしない＝列の高さの配分・折りたたみ・スクロール位置を保つため。マウスの操作も受けない） | 消す:ソース | `index.html` `.side-panel-column` `.left-toolbar`（CSSコメント52〜55行・683〜686行・705〜707行）・`js/wiring/DisplayWiring.js` `#syncFloatWindowVisibility`（JSDoc） | | |
| 01-111 | 8「Phase 11-02では右端の図形の一覧のパネル」 | Phase 11-02 では右端の図形の一覧のパネルだけが同じ形で隠れていたという経緯 | 消す:経緯 | | | |
| 01-112 | 8「同じクラスで`--vertical-ruler-left`と`--canvas-area-right`が」 | 同じクラスで `--vertical-ruler-left` と `--canvas-area-right` が `0px` になり、キャンバスの領域が左右へ広がる | 消す:ソース | `index.html` `body.float-windows-hidden`（CSSコメント47行・コード）・`js/wiring/DisplayWiring.js` `#syncFloatWindowVisibility`（JSDoc） | | |
| 01-113 | 8「`.float-window`で隠れるのは`?dev`の確認用ウィンドウだけ」 | `.float-window` で隠れるのは `?dev` の確認用ウィンドウだけ | 消す:ソース | `index.html` `body.float-windows-hidden .float-window`（CSSコメント644行）・`#window-dev-panel`（CSSコメント938行） | | |
| 01-114 | 8「は旧来のフロートウィンドウのまま変えていない」 | クラス名 `float-windows-hidden` と `floatWindowsVisible` 等の名前が旧来のフロートウィンドウのまま変えていないという旧称の説明 | 消す:経緯 | | | |
| 01-115 | 8「（意味は左のツールバー・右のパネルの列」 | `float-windows-hidden`・`floatWindowsVisible` の意味は左のツールバー・右のパネルの列・`?dev` のウィンドウの表示 | 消す:ソース | `js/core/DisplayState.js` `DisplayState`（JSDoc・`floatWindowsVisible` のJSDoc） | | |
| 01-116 | 9「**非活性の表現**：ボタン単体の押せない状態は」 | ボタン単体の押せない状態は HTML の `disabled` 属性と `.tool-btn:disabled` のみで表す | 消す:ソース | `index.html` `.tool-btn:disabled`（CSSコメント733行・コード） | | |
| 01-117 | 9「フロートウィンドウ全体を非活性にする`.disabled`クラスは以前あったが」 | フロートウィンドウ全体を非活性にする `.disabled` クラスを Phase 07-01 で削除したという経緯 | 消す:経緯 | | | |
| 01-118 | 9「（CSSのルールごとなくなった。」 | `.disabled` クラスは CSS のルールごとなくなったという経緯 | 消す:経緯 | | | |
| 01-119 | 9「左のツールバーは常に押せる）」 | 左のツールバーは常に押せる | 消す:ソース | `index.html` `.left-toolbar`（CSSコメント683行）・`js/palette/ToolPalette.js` `ToolPalette`（JSDoc「左のツールバーは常に押せる」） | | |
| 01-120 | 10「**ショートカットの表記**：各ボタンの`title`属性にショートカットキーを併記している」 | 各ボタンの `title` にショートカットキーを併記している（左のツールバーの図形のボタンは `SHAPE_TYPES` の並びに対応する数字） | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc「`index.html`の各ボタンのtitle属性は…対応表と手動で一致」・`SHAPE_TYPES` から生成する旨）・`index.html` 各ボタンの `title`（HTML（コード）） | 07_KeyboardShortcuts.md:11・14 | |
| 01-121 | 10「`KeyboardShortcuts.js`の`SHORTCUT_BINDINGS`と手動で同期する必要がある」 | `title` のキー表記は `SHORTCUT_BINDINGS` と手動で同期する必要がある | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc「`index.html`の各ボタンのtitle属性は…手動で一致させている」） | PROJECT_ARCHITECTURE.md:565・07_KeyboardShortcuts.md:11・14 | |
| 01-122 | 10「選択のボタン`#tool-select`の`title`は`選択 (V)`」 | `#tool-select` の `title` は `選択 (V)`、`#tool-vertex` の `title` は `頂点の選択 (A)`（`KeyV`・`KeyA`（`ctrl: false`）と同期。`Ctrl`+`A` は全選択でボタンなし） | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc「KeyAはctrlの値でA単体…とCtrl+A…に排他的に分かれる」・`KeyV` のエントリ（コード））・`index.html` `#tool-select` `#tool-vertex`（HTML（コード）） | | |
| 01-123 | 10「ボタンなし。Phase 08-02a）」 | `#tool-vertex` の `title` を Phase 08-02a で足したという経緯 | 消す:経緯 | | | |
| 01-124 | 10「スポイトのボタン`#tool-eyedropper`の`title`は」 | `#tool-eyedropper` の `title` は `スポイト (I)`（`Ctrl`+`I` は選択の反転でボタンなし） | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（`KeyI` の2つのエントリ（コード））・`index.html` `#tool-eyedropper`（HTML（コード）） | | |
| 01-125 | 10「Phase 07-03で足したボタンの」 | `#view-outline-toggle` などの `title` のキー表記を Phase 07-03 で足したという経緯 | 消す:経緯 | | | |
| 01-126 | 10「`#view-outline-toggle`は`Z`、」 | `title` のキー表記は `#view-outline-toggle` が `Z`、`#view-background-toggle` が `X`、`#view-grid-toggle` が `C`（`SHORTCUT_BINDINGS` と手動で同期） | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc「KeyZ・KeyX・KeyCも同様にctrlの値で区別される」）・`index.html` `#view-outline-toggle` ほか（HTML（コード）） | | |
| 01-127 | 10「（`#view-fit`はキーがなく`title`にキーを書かない。」 | `#view-fit` はキーがなく `title` にキーを書かない | 消す:ソース | `js/wiring/DisplayWiring.js` `#fitViewToShapes`（JSDoc「⛶（`#view-fit`）のclickと公開の`fitView()`から呼ぶ（キーは割り当てない）」）・`index.html` `#view-fit`（`title`にキーなし（コード）） |  |  |
| 01-128 | 10「Phase 13-01で🧰`#float-windows-toggle`」 | 🧰 `#float-windows-toggle`（`Tab`）を Phase 13-01 でなくしたという経緯 | 消す:経緯 | | | |
| 01-129 | 10「`Tab`はボタンのないキーだけになった）」 | `Tab` はボタンのないキー | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc「Tab（…まとめて隠す/出す）は…ボタン・フォーカスなしでは実行され」・`Tab` のエントリ（コード）） | | |
| 01-130 | 10「Phase 07-05のスナップの」 | スナップの🧲の `title` を Phase 07-05 で足したという経緯 | 消す:経緯 | | | |
| 01-131 | 10「🧲`#unit-snap-toggle`の`title`は」 | 🧲 `#unit-snap-toggle` の `title` は `スナップ`。単位のボタンの `title` は JS が付ける | 消す:ソース | `index.html` `#unit-snap-toggle`（HTML（コード））・`js/palette/UnitSnapGroup.js` `UNIT_TITLE_FORMATS`（JSDoc） | | |
| 01-132 | 10「（スナップにキーは割り当てない」 | スナップにキーは割り当てない | 移す:JSDoc | `js/palette/UnitSnapGroup.js` `UnitSnapGroup`（JSDoc に「キーは割り当てない」の記載が無い。`js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS` は割り当てないキーを列挙しない） |  |  |
| 01-133 | 10「（Phase 11-03で、オプションバーの重なり順の4ボタン」 | オプションバーの重なり順の4ボタン（`#option-order-group`）を Phase 11-03 でなくしたという経緯 | 消す:経緯 | | | |
| 01-134 | 10「重なり順はキー`Home`・`PageUp`・`PageDown`・`End`と」 | 重なり順はキー `Home`・`PageUp`・`PageDown`・`End` と一覧の行のドラッグで変える | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（`Home`・`PageUp` ほかのエントリ（コード））・`js/core/ListDragRules.js`（先頭の責務定義：一覧の行のドラッグ） | | |
| 01-135 | 10「整列・分布の8ボタン（Phase 08-05）の」 | 整列・分布の8ボタンを Phase 08-05 で足したという経緯 | 消す:経緯 | | | |
| 01-136 | 10「`title`にはキーを書かない（キーは割り当てない）」 | 整列・分布の8ボタンの `title` にはキーを書かず、キーは割り当てない | 消す:ソース | `js/main.js` `performShapeAlign`（JSDoc「オプションバーの整列・分布のボタンの経路（キーは割り当てない）」）・7.11の配線のコメント718行「キーボードショートカットは割り当てない（ボタンのみ）」・`index.html` `#option-align-group`（各ボタンの `title`（コード）） |  |  |
| 01-137 | 10「反転の2ボタン`#option-flip-horizontal`」 | 反転の2ボタンを Phase 10-03 で足したという経緯 | 消す:経緯 | | | |
| 01-138 | 10「の`title`は`横に反転 (Shift+H)`」 | `#option-flip-horizontal`・`#option-flip-vertical` の `title` は `横に反転 (Shift+H)`・`縦に反転 (Shift+V)`（`KeyH`・`KeyV`（`shift: REQUIRED`）と手動で同期） | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc「KeyHはShiftの有無で…Shift+H（REQUIRED。横に反転）」・`KeyV` の `flipVertical` のエントリ（コード））・`index.html` `#option-flip-horizontal` ほか（HTML（コード）） | | |
| 01-139 | 10「基準点・比率の鍵・幅・高さ・角度にキーは割り当てない」 | 基準点・比率の鍵・幅・高さ・角度にキーは割り当てない | 移す:JSDoc | `js/palette/OptionBarTransformGroup.js` `OptionBarTransformGroup`（基準点・角度。JSDocにキーの記載が無い。比率の鍵・幅・高さは `js/palette/OptionBarSizeGroup.js` `OptionBarSizeGroup`。`js/main.js` 756・762行は角（チェックボックス）の記述で、角度ではない） |  |  |
| 01-140 | 10「区間の切り替えの2つのボタン`#option-segment-to-line`」 | 区間の切り替えの2つのボタンを Phase 09-02b で足したという経緯 | 消す:経緯 | | | |
| 01-141 | 10「の`title`にもキーを書かない（キーは割り当てない）」 | 区間の切り替えの2つのボタンの `title` にもキーを書かず、キーは割り当てない | 消す:ソース | `js/main.js` `performSegmentKindSwitch`（JSDoc「オプションバーの「直線に」「曲線に」ボタンの経路（キーは割り当てない）」）・`index.html` `#option-segment-to-line` `#option-segment-to-curve`（`title`（コード）） |  |  |
| 01-142 | 10「メニューの項目の右に出すキーの表記は」 | メニューの項目の右に出すキーの表記は `MenuItemRules` の `MENU_DEFINITIONS` の `keyLabel` が持ち、対応表と手で合わせる（突き合わせるテストは `test/core/MenuItemRules.test.js`） | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc「メニューの項目の表示するキー（core/MenuItemRulesのkeyLabel）はこの表とテスト（MenuItemRules.test.js）で突き合わせる」）・`js/core/MenuItemRules.js` `MENU_DEFINITIONS` | 07_KeyboardShortcuts.md:11・14 | 相違 |
| 01-143 | 11「**読み込み中の覆い要素**：`#canvas-loading-cover`は`hidden`を付けずに」 | `#canvas-loading-cover` は `hidden` を付けずに表示状態で始める（`main.js` の実行前からキャンバスへのマウス入力を遮るため） | 消す:ソース | `index.html` `.canvas-loading-cover`（CSSコメント836〜837行）・`js/main.js` `syncLoadingCover`（JSDoc「覆い要素は`index.html`の時点で表示状態で始まる」） | PROJECT_ARCHITECTURE.md:549 | |
| 01-144 | 11「キャンバスの領域だけを覆い、上端の2行・」 | 覆いはキャンバスの領域だけを覆い、上端の2行・ステータスバー・定規・左のツールバー・右のパネルの列（`z-index` が上）は読み込み中も押せる | 消す:ソース | `index.html` `.canvas-loading-cover`（CSSコメント838〜839行） | | |
| 01-145 | 11「`.canvas-loading-cover[hidden] { display: none; }`の指定は必須」 | `.canvas-loading-cover[hidden] { display: none; }` の指定は必須 | 消す:ソース | `index.html` `.canvas-loading-cover[hidden]`（CSSコメント852行） | | |
| 01-146 | 11「`main.js`の初期化が途中で失敗すると覆いが消えない」 | `main.js` の初期化が途中で失敗すると覆いが消えない（その場合はコンソールのエラーを確認する） | 移す:JSDoc | `js/main.js` `syncLoadingCover`（JSDoc に初期化の失敗で覆いが消えない旨が無い） | | |
| 01-147 | 12「（Phase 13-01。以前はフロートウィンドウのツールパレット」 | 左のツールバーを Phase 13-01 で足し、以前はフロートウィンドウのツールパレット `#window-tool-palette` だったという経緯・旧称 | 消す:経緯 | | | |
| 01-148 | 12「**左のツールバー（Phase 13-01。以前はフロートウィンドウのツールパレット`#window-tool-palette`）**：`<nav id="left-toolbar"」 | `<nav id="left-toolbar" class="left-toolbar">` を `</header>` の直後（右のパネルの列の前）に静的に置く | 消す:ソース | `index.html` `#left-toolbar`（HTMLの並び（コード）） | | |
| 01-149 | 12「固定でドラッグしない。見出し」 | 左のツールバーは固定でドラッグしない（`.float-window` ではないため `WindowManager` の管理対象外） | 消す:ソース | `index.html` `.left-toolbar`（CSSコメント683〜684行） |  |  |
| 01-150 | 12「見出し（`.window-header`）・`×`は無い」 | 左のツールバーに見出し（`.window-header`）・`×` は無い | 移す:先頭 | `index.html` | | |
| 01-151 | 12「中身は以前のツールパレットの`.window-body`の中身」 | 中身は以前のツールパレットの `.window-body` の中身を同じ id・同じ順で移したものという経緯 | 消す:経緯 | | | |
| 01-152 | 12「（2つの`.tool-palette-group`と9個のボタン）」 | 中身は2つの `.tool-palette-group` と9個のボタン | 消す:ソース | `index.html` `#left-toolbar`（HTML（コード）） | | |
| 01-153 | 12「CSS：`.left-toolbar { position: fixed;」 | `.left-toolbar` のCSS（`position: fixed`・`top`・`bottom`・`left: 0`・`width`・`flex` の縦並び・`border-right`・`overflow: hidden`・`z-index: 8`・地は `--frame-background-color`・`user-select: none`） | 消す:ソース | `index.html` `.left-toolbar`（コード） | | |
| 01-154 | 12「`Tab`で隠れる：`body.float-windows-hidden .left-toolbar」 | `Tab` で隠れる（`visibility: hidden`。場所は占めるが見えず、マウスの操作も受けない） | 消す:ソース | `index.html` `body.float-windows-hidden .left-toolbar`（CSSコメント686行・コード） | | |
| 01-155 | 12「ボタンのidは`tool-${toolId}`」 | ボタンの id は `tool-${toolId}`（`toolId` は `TOOL_IDS` の値＝`select`・`vertex`・`pan`・`eyedropper` と `SHAPE_TYPES` の値） | 消す:ソース | `js/core/ToolRules.js` `TOOL_IDS`（JSDoc「ボタンのid`tool-${toolId}`は`index.html`側の約束」）・`js/palette/ToolPalette.js` `TOOL_BUTTON_ID_PREFIX` | | |
| 01-156 | 12「`ToolPalette`が起動時にこの規則で照合・配線する」 | `ToolPalette` が起動時にこの規則でボタンを照合・配線する | 消す:ソース | `js/palette/ToolPalette.js` `ToolPalette`（コンストラクタのJSDoc）・`js/main.js`（`new ToolPalette(…)`（コード）） | | |
| 01-157 | 12「左のツールバーの中では、ツールのボタン以外の要素に」 | 左のツールバーの中でツールのボタン以外の要素に `tool-` で始まる id を使わない（照合時に警告される） | 消す:ソース | `js/palette/ToolPalette.js` `ToolPalette`（コンストラクタのJSDoc「識別子一覧とDOMの不整合は次の2点を`console.warn`で報告する」） | | |
| 01-158 | 12「区切りは`.tool-palette-group`の隣接セレクタ」 | 区切りは `.tool-palette-group` の隣接セレクタ | 消す:ソース | `index.html` `.tool-palette-group + .tool-palette-group`（CSSコメント714行） | | |
| 01-159 | 12「最初のまとまりは「選択・頂点の選択・キャンバス移動・スポイト」」 | 最初のまとまりは選択・頂点の選択・キャンバス移動・スポイト（`#tool-select`・`#tool-vertex`・`#tool-pan`・`#tool-eyedropper`。`TOOL_IDS` の並びと同じ）、次のまとまりが図形のボタン（`TOOL_IDS` の並びと同じ） | 消す:ソース | `js/core/ToolRules.js` `TOOL_IDS`（JSDoc・並び（コード））・`index.html` `.tool-palette-group`（CSSコメント708行・HTMLの並び（コード）） | | |
| 01-160 | 12「Phase 08-02aで`#tool-vertex`を`#tool-select`の次に」 | `#tool-vertex` を Phase 08-02a で `#tool-select` の次に足したという経緯 | 消す:経緯 | | | |
| 01-161 | 12「スポイトのボタン`#tool-eyedropper`（Phase 07-04。」 | スポイトのボタン `#tool-eyedropper` を Phase 07-04 で足したという経緯 | 消す:経緯 | | | |
| 01-162 | 12「アイコン💉は仮でそのボタンの中身の1か所だけ」 | `#tool-eyedropper` のアイコン💉はボタンの中身の1か所だけ | 移す:先頭 | `index.html` | 01_index_html.md:4・5 |  |
| 01-163 | 12「左のツールバーの範囲は1280×800でx 0〜44」 | 左のツールバーの範囲は 1280×800 で x 0〜44・y 80〜772（ボタン9個は x 5.5〜37.5・y 86〜411） | 消す:ソース | `index.html` `.left-toolbar`（CSSコメント684行「1280×800ではx 0〜44、y 80〜772」・ボタン9個の座標は `.left-toolbar`・`.tool-palette-group`・`.icon-btn` の寸法から計算で出る値（コード）） |  |  |
| 01-164 | 12「Phase 13-01より前は、フロートウィンドウのツールパレットが」 | Phase 13-01 より前はフロートウィンドウのツールパレットが y 108〜486 にあったという経緯 | 消す:経緯 | | | |
| 01-165 | 12「起動時は`#tool-select`だけに`index.html`で`active`を付ける」 | 起動時は `#tool-select` だけに `index.html` で `active` を付ける（`InputTracker` の初期モードは選択で、JS の読み込み前も押し込みを見せるため。起動時の `applyMode(OperationMode.SELECT)` が同じ結果を同期する） | 移す:先頭 | `index.html` `#tool-select`（HTMLのコメント） |  |  |
| 01-166 | 12「旧id`#mode-select`・`#mode-create`・`#mode-pan`」 | 旧 id `#mode-select`・`#mode-create`・`#mode-pan`・`#palette-${type}` は無いという旧称 | 消す:経緯 | | | |
| 01-167 | 13「**キャンバスの一覧のパネルの中身**：キャンバスの一覧`#canvas-list`」 | キャンバスの一覧のパネルの中身は、キャンバスの一覧 `#canvas-list`・知らせの欄（`#canvas-notice`・`#canvas-file-notice`）・非表示のファイル選択 `input` 2つ | 消す:ソース | `js/palette/CanvasPalette.js` `CanvasPalette`（JSDoc・コンストラクタのJSDoc「ルート要素内の`#canvas-list`・`#canvas-notice`…を解決し」）・`index.html` `#canvas-list-panel`（HTML（コード）） | 13_palette.md:76 | |
| 01-168 | 13「ボタンの段は無い」 | キャンバスの一覧のパネルにボタンの段は無い | 移す:先頭 | `index.html` `#canvas-list-panel`（HTMLのコメント） |  |  |
| 01-169 | 13「新規作成・出力（JS）・開く・インポートはメニューバーの」 | 新規作成・出力（JS）・開く・インポートはメニューバーの「ファイル」の項目 | 消す:ソース | `js/core/MenuItemRules.js` `MENU_DEFINITIONS`（項目の定義（コード）） | | |
| 01-170 | 13「出力（JS）の項目の`title`は「エディタで開き直せる」 | 出力（JS）の項目の `title` は「エディタで開き直せる作業データ入りのスプライトを、JS（.js）のファイルとしてダウンロードします」で、`MenuItemRules` の項目の定義が持つ | 消す:ソース | `js/core/MenuItemRules.js` `MENU_DEFINITIONS`（`exportSprite` の `title`（コード）） | | |
| 01-171 | 14「**キャンバスの一覧のパネルのファイル選択**：非表示の」 | 非表示の `<input type="file">` を「開く」用（`#canvas-open-file-input`）と「インポート」用（`#canvas-import-file-input`）の2つ置く | 消す:ソース | `js/palette/CanvasPalette.js` `CanvasPalette`（JSDoc）・`index.html` `#canvas-open-file-input` `#canvas-import-file-input`（HTML（コード）） | 13_palette.md:76 | |
| 01-172 | 14「（`CanvasPalette`が配線し、メニューの「開く」「インポート」が」 | `CanvasPalette` が配線し、メニューの「開く」「インポート」が `openFilePicker()`／`openImportPicker()` で小窓を開く | 消す:ソース | `js/palette/CanvasPalette.js` `CanvasPalette`（JSDoc「公開メソッド`openFilePicker()`・`openImportPicker()`は…小窓を開く」） | | |
| 01-173 | 14「どちらの項目から開いたかの状態を持たずに済むため」 | どちらの項目から開いたかの状態を持たずに済むため、ファイル選択を1つにまとめない | 移す:JSDoc | `js/palette/CanvasPalette.js` `CanvasPalette`（JSDoc に2つに分ける理由が無い） | | |
| 01-174 | 14「`accept=".json,.js,application/json,text/javascript"`は」 | `accept` は `.json,.js,application/json,text/javascript` | 消す:ソース | `index.html` `#canvas-open-file-input`（`accept`（コード）） | | |
| 01-175 | 14「拡張子の末尾で照合するため`.ozve.json`も選べ」 | `accept` は拡張子の末尾で照合するため `.ozve.json` も選べ、スプライトのJSも選べる | 移す:先頭 | `index.html` `#canvas-open-file-input` `#canvas-import-file-input`（HTMLのコメント） |  |  |
| 01-176 | 14「（`.json`は作業データファイルのため外さない。」 | `.json` は作業データファイルのため `accept` から外さない（変更しない） | 移す:先頭 | `index.html` `#canvas-open-file-input` `#canvas-import-file-input`（HTMLのコメント。`js/io/DocumentFileIO.js` `DocumentFileIO` のJSDocは `.json` も読めると書くが、`accept` から外さない・変更しない理由の記載は無い） |  |  |
| 01-177 | 14「ボタンの`title`に「本アプリで出力したJS（.js）、または作業ファイル」 | メニューの「開く」「インポート」の項目の `title` は「本アプリで出力したJS（.js）、または作業ファイル（.ozve.json）…」 | 消す:ソース | `js/core/MenuItemRules.js` `MENU_DEFINITIONS`（`title`（コード）） | | |
| 01-178 | 14「作業ファイルは開く・インポートで読むだけ。出力はできない」 | 作業ファイルは開く・インポートで読むだけで、出力はできない | 消す:ソース | `js/io/DocumentFileIO.js` `DocumentFileIO`（JSDoc「作業データファイルは、開く・インポートで読み取るだけで、本アプリは書き出さない」） | | |
| 01-179 | 6「・キーなし）と単位のボタン」 | `#unit-snap-toggle` は `title="スナップ"`・キーなし | 消す:ソース | `index.html` `#unit-snap-toggle`（HTML（コード）） | 01_index_html.md:10 | |
| 01-180 | 12「`#tool-pan`の下）は、」 | `#tool-eyedropper` は `title="スポイト (I)"`・`aria-pressed` なし・`#tool-pan` の下で、`KeyboardShortcuts` の `KeyI`（`ctrl: false`）と手動で同期する | 消す:ソース | `index.html` `#tool-eyedropper`（HTML（コード））・`js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（`KeyI` のエントリ（コード））・`js/core/ToolRules.js` `EYEDROPPER_TOOL_ID`（JSDoc「ボタンのid`tool-eyedropper`は`index.html`側の約束」） |  | |
| 01-181 | 4「、`.active`は併用しない」 | 線・塗りの ON/OFF のボタンは `aria-pressed` が状態の唯一の持ち方で、`.active` は併用しない | 移す:JSDoc | `js/palette/OptionBarStyleGroup.js` `OptionBarStyleGroup`（JSDoc は `aria-pressed` で状態を表すとあるが、`.active` を併用しない旨と「唯一の持ち方」の記載が無い） |  | |
| 01-182 | 2「専用のイベント遮断は不要」 | 定規の上の押下がキャンバスへ届かないのは定規がキャンバスの兄弟要素のためで、専用のイベント遮断は不要 | 移す:先頭 | `index.html` `.ruler`（CSSのコメント。426〜429行は重なり順を理由にしており、兄弟要素・イベント遮断は不要の記載が無い） |  | |
| 01-183 | 3「イベント遮断も不要。キャンバスの子」 | ツールバー・ステータスバー・定規はイベント遮断も不要で、キャンバスの子でない兄弟要素のため上の押下・クリックはキャンバスの操作にならない | 移す:先頭 | `index.html` `.toolbar, .status-bar` `.ruler`（CSSのコメント。408〜410・426〜429行は重なり順を理由にしており、兄弟要素・イベント遮断は不要の記載が無い） |  | |
| 01-184 | 12「キャンバスの子ではない兄弟要素のため」 | 左のツールバーはキャンバスの子でない兄弟要素のため、その上の押下はキャンバスに届かない | 移す:先頭 | `index.html` `.left-toolbar`（CSSのコメント。683〜686行に届かない理由の記載が無い） |  | |