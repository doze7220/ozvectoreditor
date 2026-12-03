# RES: 作業計画・作業レポート (Phase 13-01) : 画面の骨組み（左のツールバー・右のパネルの列・フロートウィンドウ2つの廃止）
* 参照元REQ: `./_log/req/261130_1201_REQ_Phase13-01_Layout_Frame.md`

## 1. 作業目的
画面を「上端の2行（今のツールバーの1行目＝メニューバーの行、2行目＝オプションバーの行）・左のツールバー・右のパネルの列・ステータスバー」の形に組み替え、ツールパレットとキャンバスパレットのフロートウィンドウをなくす。機能は増やさず、操作の働き・キーの割り当ては変えない（置き場所が変わるだけ）。
* 左のツールバー：今のツールパレットの9個のボタン（同じid・同じ順・同じ2つのまとまり）を、画面の左端（上端の2行の下〜ステータスバーの上）に固定で縦一列に置く。ドラッグで動かない。縦の定規・キャンバスの領域はその右から始まる。
* 右のパネルの列：画面の右端（幅`--item-list-width`＝240px）に、上から「キャンバス」（今のキャンバスパレットの中身）・「図形」（今の図形の一覧）の2つのパネルを積む。パネルは見出しを押すと折りたためる。2つのパネルの境目をドラッグして高さの配分を変えられる。配分と折りたたみは保存しない。パネルの見出し・折りたたみ・境目のドラッグの仕組みは、パネルごとに書き分けず、後からパネルを足せる形にする（本サブフェイズでは足さない）。
* `Tab`で左のツールバーと右のパネルの列（と`?dev`の確認用ウィンドウ）が隠れる・出る。🧰・📁はなくす。`PaletteLauncher`は消す。
* フロートウィンドウとして残るのは`?dev`の確認用ウィンドウだけ（`WindowManager`はそのために残す）。
* 高さの配分の計算は、DOMに触れない状態を持たない規則`core/SidePanelLayoutRules.js`に出してテストを足す。DOMは`palette/SidePanelColumn.js`、配線と一時的な状態は`wiring/SidePanelWiring.js`。`main.js`は生成と注入だけ。
* 作業データ・書き出し形式の版、`io/`・`edit/`・`shapes/`・`CanvasManager.js`・`sprite-check.html`・`js/check/`は変えない。既存のテストの値は変えない（消すテストも無い）。最後に開発資料へ反映する。

## 2. アーキテクチャ設計

### 用語（全タスク共通）
* **上端の2行**：`header#toolbar`の2つの`.toolbar-row`。1行目＝**メニューバーの行**、2行目＝**オプションバーの行**（本サブフェイズでは中身・高さ（`--toolbar-height` 80px）を変えず、名前だけそう呼ぶ。1行目の🧰・📁のまとまりだけを消す）。
* **左のツールバー**：`nav#left-toolbar.left-toolbar`。中は今のツールパレットの2つの`.tool-palette-group`と9個のボタン。
* **右のパネルの列**：`aside#side-panel-column.side-panel-column`。子は「パネル（`section.side-panel`）・境目（`div.side-panel-splitter`）・パネル…」の交互の並び。
* **パネル**：`section.side-panel`。子は**見出し**`div.side-panel-header`と**中身**`div.side-panel-body`。中身の中に、縦にスクロールする部分がちょうど1つあり、印のクラス`side-panel-scroll`を付ける（キャンバスの一覧＝`#canvas-list`、図形の一覧＝`#item-list`）。たたんでいるパネルには`is-collapsed`のクラスを付ける。
* **キャンバスの一覧のパネル**：`section#canvas-list-panel.side-panel`（見出し「キャンバス」）。中身は今の`#window-canvas-palette`の`.window-body`の中身をそのまま移したもの。中のDOMのidは変えない。
* **図形の一覧のパネル**：`section#item-list-panel.side-panel`（見出し「図形」）。`#item-list-panel`のidは今のまま（`ItemListPanel`・`ItemListWiring`のルート）。中身（`#item-list`・`.item-list-footer`・`#item-list-add-group`・`#item-list-compound`）のDOMは今のまま。
* **境目**：パネルとパネルの間の`div.side-panel-splitter`（高さ5px）。上下のパネルが両方開いているときだけドラッグできる（できないときは`is-disabled`のクラス）。
* **残りを使うパネル**：開いているパネルのうち一番下のもの。高さは列の残り全部。今の2枚では、図形の一覧が開いていれば図形の一覧、たたんでいればキャンバスの一覧。
* **覚えている高さ**（`requestedHeight`）：パネルごとに覚える、利用者が選んだ高さ（初期は起動時のCSSだけの高さ、境目のドラッグで更新）。画面の高さ・折りたたみでは変えない（足りないときだけ表示上は縮み、戻せば元の高さになる）。
* **見出し以外の固定の高さ**（`chromeHeight`）：開いているパネルの高さから、スクロールする部分の高さを引いたもの（見出し・ボタンの段・知らせの欄・下端のボタンの帯など）。DOMの実測の値（パネルとスクロールする部分の`offsetHeight`）から、規則の`resolveChromeHeight`で求める。
* **隠す/出す**：`Tab`での`displayState.toggleFloatWindows()`。状態・関数・CSSのクラスの名前は変えない（下の「名前を変えない判断」）。

### 全タスク共通の作業の決まり（各タスクの実行AIは必ず守る）
1. 対象ファイルに挙げたファイル以外は変えない。`io/`・`edit/`・`shapes/`・`js/check/`・`CanvasManager.js`・`sprite-check.html`・`WindowManager.js`・`ToolIconWiring.js`・`ToolRules.js`・`InputTracker.js`・`CanvasCursorTracker.js`・`ItemListPanel.js`・`CanvasPalette.js`のコード（JSDoc・コメント以外）は変えない（`CanvasPalette.js`はタスク3でJSDoc・コメントだけ直す）。
2. タスクの終わりに、リポジトリのルートで`node --test`を実行し、全件合格（`fail 0`）を確かめる（計画時は4214件・全件合格）。
3. 各タスクの終わりで、`index.html`を開いたときに起動時のエラーにならない状態にする（`getElementById`の結果が`null`のまま`addEventListener`等を呼ぶ形を残さない。DOMの要素を消すタスクは、その要素を参照するJSを同じタスクで直す）。実ブラウザでは確かめられないため、消した・名前を変えたidとクラスを`js/`・`index.html`で検索して、参照が残っていないことを確かめる。
4. コードを直したら、足した・変えたクラス・関数・メソッド・typedef・定数・テストの補助関数のJSDocに漏れが無いことを確かめる（各`.js`の先頭の責務定義は3行以内）。触ったファイルに残る、今回の組み替えで食い違うコメント（ツールパレット・キャンバスパレット・🧰・📁・フロートウィンドウの位置の説明）は直す。触らないファイルのコメントは直さない。
5. 完了したら本RESの「4. 詳細作業内容」の該当タスクの欄を記入し、「3. タスクリスト」の該当タスクを`[x]`にする。
6. 開発資料の記載に影響が出る点に気づいたら、資料本体は直さず「開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定」の末尾へ追記する（資料の反映はタスク7〜10だけで行う）。
7. 画面の領域の寸法は`index.html`の`<style>`の`:root`・`body`のCSSの変数だけに書く。JSに寸法の数値（px）を書かない（JSが使う高さはすべてDOMの実測）。`0px`の単位は省かない（`calc`の引き算が無効になる）。
8. ボタンの押し込みは`.active`で表し、左のツールバーのボタンに`aria-pressed`を付けない（フォーカス中の`Space`をパンにするため）。見出し・境目はボタンにせず`div`にする（フォーカスを受けないため、`Space`・`Enter`・`Tab`の扱いが今と変わらない）。
9. `KeyboardShortcuts.js`の対応表のキー・アクション名、`FocusKeyYieldRules.js`、`DisplayWiring`の生成位置と`displayState.onChange(resizeAndRenderViews)`の登録位置（`new DisplayWiring`の直後）、`ToolPalette`のボタンのid`tool-${toolId}`と初期の`.active`（`#tool-select`）、図形の一覧のパネルの中のDOMのidは変えない。

### 画面の各領域の位置と大きさ（REQ手順2の表。組み替えた後・1280×800）
座標は画面の左上を(0,0)とするCSSピクセル。「〜」は始まり〜終わり（終わりは含まない）。高さが文字の大きさで決まる所（ボタン・見出しの中の文字の行の高さ）は「約」とし、計画時の見積もり（13pxの文字のボタン＝約33px）で書く。寸法の出どころはCSSの変数・ルール。

**パネルを出しているとき（初期の状態）**

| 領域 | 要素 | x | y | 幅 | 高さ | 寸法の出どころ |
| --- | --- | --- | --- | --- | --- | --- |
| 上端の2行（全体） | `header#toolbar` | 0〜1280 | 0〜80 | 1280 | 80 | `--toolbar-height`（`border-bottom` 1pxを含む。`box-sizing: border-box`） |
| メニューバーの行 | 1つ目の`.toolbar-row` | 8〜1272 | 0〜39.5 | 1264 | 39.5 | (80−1)/2。左右の余白8px |
| オプションバーの行 | 2つ目の`.toolbar-row` | 8〜1272 | 39.5〜79 | 1264 | 39.5 | 同上（79〜80は下の罫線） |
| 左のツールバー | `nav#left-toolbar` | 0〜44 | 80〜772 | 44 | 692 | 幅`--left-toolbar-width`（右の罫線1pxを含む）、上端`--toolbar-height`、下端`--statusbar-height` |
| 左のツールバーのボタン | 9個の`.tool-btn.icon-btn` | 5.5〜37.5 | 86〜411 | 32 | 325 | 上下の余白6px・ボタン32px×9・間隔4px×7・区切り9px（上の余白4＋罫線1＋下の余白4） |
| 定規の角 | `#ruler-corner` | 44〜64 | 80〜100 | 20 | 20 | 左端`--vertical-ruler-left`、`--ruler-size` |
| 横の定規 | `#ruler-horizontal` | 64〜1040 | 80〜100 | 976 | 20 | 左端`--canvas-area-left`、幅`--canvas-area-width` |
| 縦の定規 | `#ruler-vertical` | 44〜64 | 100〜772 | 20 | 672 | 左端`--vertical-ruler-left`、高さ`--canvas-area-height` |
| キャンバスの領域 | `#editor-canvas` | 64〜1040 | 100〜772 | 976 | 672 | `--canvas-area-left`（44＋20）・`--canvas-area-top`（80＋20）・`--canvas-area-width`（1280−64−240）・`--canvas-area-height`（800−100−28） |
| 読み込み中の覆い | `#canvas-loading-cover` | 64〜1040 | 100〜772 | 976 | 672 | キャンバスと同じルール |
| 右のパネルの列 | `aside#side-panel-column` | 1040〜1280 | 80〜772 | 240 | 692 | 幅`--item-list-width`（左の罫線1pxを含む。内側は1041〜1280の239px） |
| キャンバスの一覧のパネル | `section#canvas-list-panel` | 1041〜1280 | 80〜約429 | 239 | 約349 | 見出し24＋中身約325（下の内訳）。初期は起動時のCSSだけの高さ（覚えている高さの初期値） |
| 　見出し「キャンバス」 | `.side-panel-header` | 1041〜1280 | 80〜104 | 239 | 24 | `.side-panel-header`の`height`（下の罫線1pxを含む） |
| 　中身 | `.side-panel-body.canvas-panel-body` | 1041〜1280 | 104〜約429 | 239 | 約325 | 余白8px（上下左右）＋新規作成 約33＋間隔8＋出力（JS） 約33＋間隔8＋開く・インポートの行 約33＋間隔8＋キャンバスの一覧186＋余白8。知らせの欄2つは出ていない（`hidden`） |
| 　キャンバスの一覧 | `#canvas-list` | 1049〜1272 | 約235〜約421 | 223 | 186 | 5行（`--canvas-list-initial-rows`）×`--canvas-row-height` 34px＋4×`--canvas-row-gap` 4px。中だけ縦にスクロール |
| 境目 | `.side-panel-splitter` | 1041〜1280 | 約429〜約434 | 239 | 5 | `.side-panel-splitter`の`height` |
| 図形の一覧のパネル | `section#item-list-panel` | 1041〜1280 | 約434〜772 | 239 | 約338 | 列の残り全部（692−約349−5） |
| 　見出し「図形」 | `.side-panel-header` | 1041〜1280 | 約434〜約458 | 239 | 24 | 同上 |
| 　図形の一覧 | `#item-list` | 1041〜1280 | 約458〜約739 | 239 | 約281 | 残り（約7.8行。1行`--item-row-height` 36px） |
| 　下端のボタンの帯 | `.item-list-footer` | 1041〜1280 | 約739〜772 | 239 | 約33 | 上の罫線1＋上下の余白4×2＋ボタン約24（今のまま） |
| ステータスバー | `footer#status-bar` | 0〜1280 | 772〜800 | 1280 | 28 | `--statusbar-height`（中身・並び・高さは今のまま） |
| `?dev`の確認用ウィンドウ | `#window-dev-panel` | 72〜434 | 108〜（中身次第） | 362 | 中身次第 | `top: --float-window-top`（100＋8）、`left: --float-window-left`（64＋8）、幅360px＋枠2px。左のツールバー（〜44）・右のパネルの列（1040〜）に重ならない |

* 最小の高さ（開いている間これより小さくならない。DOMの実測で決まる）：キャンバスの一覧のパネル＝見出し以外の固定の高さ（見出し24＋中身の固定部分 約139＝約163。知らせの欄が出ていればその分増える）＋キャンバスの行1つ34＝約197。図形の一覧のパネル＝見出し24＋下端のボタンの帯 約33＋図形の行1つ36＝約93。2つとも最小で並ぶのは列の高さ約295px（画面の高さ約403px）まで。それより低い画面では両方最小のまま下が切れる（列は`overflow: hidden`）。
* 重なりの順（`z-index`）：キャンバス1・覆い5・上端の2行／ステータスバー／定規／左のツールバー／右のパネルの列 8・`?dev`の確認用ウィンドウ10以上（今のまま。`?dev`のウィンドウは列・ツールバーの上へドラッグできる）。

**`Tab`で隠したとき**

| 領域 | 要素 | x | y | 幅 | 高さ | 備考 |
| --- | --- | --- | --- | --- | --- | --- |
| 上端の2行 | `header#toolbar` | 0〜1280 | 0〜80 | 1280 | 80 | 変わらない |
| 左のツールバー | `nav#left-toolbar` | （0〜44） | （80〜772） | — | — | `visibility: hidden`（場所は占めるが見えず、マウスの操作も受けない。下のキャンバス・定規が受ける） |
| 定規の角 | `#ruler-corner` | 0〜20 | 80〜100 | 20 | 20 | `--vertical-ruler-left`が`0px` |
| 横の定規 | `#ruler-horizontal` | 20〜1280 | 80〜100 | 1260 | 20 | |
| 縦の定規 | `#ruler-vertical` | 0〜20 | 100〜772 | 20 | 672 | 画面の左端に寄る |
| キャンバスの領域 | `#editor-canvas` | 20〜1280 | 100〜772 | 1260 | 672 | 左右に広がる（1280−20−0） |
| 読み込み中の覆い | `#canvas-loading-cover` | 20〜1280 | 100〜772 | 1260 | 672 | 同上 |
| 右のパネルの列 | `aside#side-panel-column` | （1040〜1280） | （80〜772） | — | — | `visibility: hidden`（高さの配分・折りたたみ・スクロール位置はそのまま残る） |
| ステータスバー | `footer#status-bar` | 0〜1280 | 772〜800 | 1280 | 28 | 変わらない |
| `?dev`の確認用ウィンドウ | `#window-dev-panel` | — | — | — | — | `display: none`（今のまま） |

* 隠す/出すでキャンバスの左上の位置が44px動くため、絵はキャンバスの左上からの位置を保ったまま画面の上で44px左右へ動く（ビュー変換の値には触れない。今の右端の出し入れと同じ`resizeAndRenderViews`の追従。懸念事項1）。

### 要件1: 左のツールバー（タスク2）
* **DOM**（`index.html`）：`</header>`の直後（右のパネルの列の前）に`<nav id="left-toolbar" class="left-toolbar">`を置き、今の`#window-tool-palette`の`.window-body`の中身（2つの`<div class="tool-palette-group">`と9個のボタン）を**一字も変えずに**移す（id・class・`title`・中身・`#tool-select`の`active`・並び）。`#window-tool-palette`（見出し`.window-header`を含む）は消す。
* **CSS**：
    *   `:root`に`--left-toolbar-width: 44px;`（左のツールバーの幅。右の罫線1pxを含む。唯一の定義）を足す。
    *   `--canvas-area-left`と`--float-window-left`を`:root`から`body`の規則へ移す（`body.float-windows-hidden`の上書きを届かせるため。今の`--canvas-area-right`と同じ理由）。`body`に`--vertical-ruler-left: var(--left-toolbar-width);`（縦の定規・定規の角の左端）を足し、`--canvas-area-left: calc(var(--vertical-ruler-left) + var(--ruler-size));`・`--float-window-left: calc(var(--canvas-area-left) + var(--float-window-margin));`とする。`body.float-windows-hidden`に`--vertical-ruler-left: 0px;`を足す。
    *   `#ruler-vertical`・`#ruler-corner`の`left: 0;`を`left: var(--vertical-ruler-left);`にする。
    *   `.left-toolbar`：`position: fixed; top: var(--toolbar-height); bottom: var(--statusbar-height); left: 0; width: var(--left-toolbar-width); box-sizing: border-box; display: flex; flex-direction: column; align-items: center; padding: 6px 0; border-right: 1px solid #ccc; overflow: hidden; z-index: 8; background-color: var(--frame-background-color); font-family: sans-serif; user-select: none;`。`body.float-windows-hidden .left-toolbar { visibility: hidden; }`。
    *   `.tool-palette-group`・`.tool-palette-group + .tool-palette-group`のルールは値を変えずに残す（コメントの「「選択・キャンバス移動・スポイト」と「図形」」を「「選択・頂点の選択・キャンバス移動・スポイト」と「図形」」に直し、置き場所を左のツールバーと書く）。
    *   `#window-tool-palette`・`#window-tool-palette .window-body`のルールとそのコメントを消す。
    *   `#window-dev-panel`の`left`を`var(--float-window-left)`（`+ 54px`をやめる）にし、コメントを「キャンバスの領域の左上から余白を空ける。1280×800ではx 72〜434、y 108〜。左のツールバー・右のパネルの列に重ならない」に直す。
    *   `:root`の先頭のコメント（領域の説明）・`.icon-btn`のコメント（「ツールバー・ツールパレットは32×32」→「上端の2行・左のツールバーは32×32」）を直す。
* **JS**：`main.js`の`// 7.`で`new ToolPalette(document.getElementById('left-toolbar'), TOOL_IDS, …)`にする（ほかは変えない）。`ToolPalette.js`はJSDoc・コメントだけを直す（責務の`#window-tool-palette`→`#left-toolbar`、クラスJSDocの「`Tab`・ツールバーのパレットの表示・非表示のボタンでは、他のフロートウィンドウとまとめて隠される」→「`Tab`で右のパネルの列と一緒に隠れる」、コンストラクタの`@param`）。`ToolIconWiring`はidで引くため変えない。`WindowManager`は変えない（左のツールバーは`.float-window`ではないため管理対象にならない。キャンバスの子ではない兄弟要素のため、その上の押下はキャンバスに届かない＝今の図形の一覧のパネルと同じ）。
* このタスクの後もキャンバスパレットはフロートウィンドウのまま（📁で開く）。

### 要件2: 右のパネルの列（DOM・CSSはタスク3、DOMの部品はタスク4、配線はタスク5）
* **DOM**（`index.html`）：今の`<aside id="item-list-panel" class="item-list-panel">…</aside>`の位置に次を置き、`#window-canvas-palette`を消す。
    ```html
    <aside id="side-panel-column" class="side-panel-column">
        <section id="canvas-list-panel" class="side-panel">
            <div class="side-panel-header"><span class="side-panel-title">キャンバス</span></div>
            <div class="side-panel-body canvas-panel-body">
                （今の#window-canvas-paletteの.window-bodyの中身を一字も変えずに。ただし#canvas-listのclassは"canvas-list side-panel-scroll"）
            </div>
        </section>
        <div class="side-panel-splitter"></div>
        <section id="item-list-panel" class="side-panel">
            <div class="side-panel-header"><span class="side-panel-title">図形</span></div>
            <div class="side-panel-body">（今の#item-list-panelの中身を一字も変えずに。ただし#item-listのclassは"item-list side-panel-scroll"）</div>
        </section>
    </aside>
    ```
    中身の並びは今のまま（新規作成・出力（JS）・開く/インポートの行・隠したファイルの入力欄2つ・キャンバスの一覧・知らせの欄2つ）。知らせの欄は一覧の下にあるため、一覧がスクロールしても見えたまま。`×`（`.window-close-btn`）は持たない。
* **CSS**：
    *   `:root`に足す：`--canvas-row-height: 34px;`（キャンバスの一覧の1行の高さ）・`--canvas-row-gap: 4px;`（行の間隔）・`--canvas-list-initial-rows: 5;`（初期に見えるキャンバスの行の数。発注者の決定、2026-11-30）・`--item-row-height: 36px;`（図形の一覧の1行の高さ。今の`.item-row`の36pxを変数にしただけ）。`--item-list-width`のコメントを「右のパネルの列の幅（名前は図形の一覧の幅だったときのまま。唯一の定義箇所）」に直す。
    *   `.side-panel-column`：`display: flex; flex-direction: column; position: fixed; top: var(--toolbar-height); bottom: var(--statusbar-height); right: 0; width: var(--item-list-width); box-sizing: border-box; overflow: hidden; z-index: 8; background-color: var(--frame-background-color); border-left: 1px solid #ccc; font-family: sans-serif; user-select: none;`（今の`.item-list-panel`の位置・重なり・地の色・罫線をここへ移す）。`body.float-windows-hidden .side-panel-column { visibility: hidden; }`（`display: none`にしない理由は今のコメントのまま）。
    *   `.side-panel { display: flex; flex-direction: column; flex: none; min-height: 0; overflow: hidden; }`、`.side-panel:last-child { flex: 1 1 0; }`（JSが高さを決めるまで＝起動の直後の、一番下のパネルが残りを使う形。JSが高さを決めた後は、JSが各パネルに`flex: none`を書く）。
    *   `.side-panel-header { flex: none; display: flex; align-items: center; gap: 4px; height: 24px; box-sizing: border-box; padding: 0 8px; border-bottom: 1px solid #ccc; background-color: #e4e4e4; font-size: 12px; font-weight: bold; color: #333; cursor: pointer; }`。開いている・たたんでいるの印はCSSだけで描く：`.side-panel-header::before { content: '▾'; flex: none; width: 10px; font-size: 11px; color: #555; }`・`.side-panel.is-collapsed > .side-panel-header::before { content: '▸'; }`（図形の一覧のフォルダの三角と同じ字。JSは`is-collapsed`のクラスを付け外しするだけ）。
    *   `.side-panel-body { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }`・`.side-panel.is-collapsed > .side-panel-body { display: none; }`・`.canvas-panel-body { padding: 8px; gap: 8px; }`（今のキャンバスパレットの`.window-body`は余白12px・間隔8px。列の内側の幅は239px−16px＝223px）。
    *   `.side-panel-splitter { flex: none; height: 5px; box-sizing: border-box; border-top: 1px solid #ccc; border-bottom: 1px solid #ccc; background-color: #e4e4e4; cursor: ns-resize; }`・`.side-panel-splitter.is-disabled { cursor: default; }`。
    *   `.canvas-list`：`max-height: 240px`をやめ、`flex: none; height: calc(var(--canvas-list-initial-rows) * var(--canvas-row-height) + (var(--canvas-list-initial-rows) - 1) * var(--canvas-row-gap)); min-height: var(--canvas-row-height); overflow-y: auto; display: flex; flex-direction: column; gap: var(--canvas-row-gap);`にする（`height`は初期の高さ＝5行。JSが高さを決めた後はJSが書く`style.height`が勝つ。`min-height`＝1行が最小の高さ）。`.canvas-row`に`flex: none; height: var(--canvas-row-height);`を足し、`.canvas-row > .tool-btn { box-sizing: border-box; height: 100%; }`を足す（行の高さを文字の大きさから切り離し、5行・1行の高さをCSSの変数だけで決めるため。今の行は約33pxで、見た目はほぼ同じ）。
    *   `.item-list`：`flex: 1;`→`flex: 1 1 0;`、`min-height: 0;`→`min-height: var(--item-row-height);`（1行が最小の高さ）。`.item-row`の`height: 36px;`→`height: var(--item-row-height);`。ほかの図形の一覧のCSSは変えない。
    *   今の`.item-list-panel`のルールと`body.float-windows-hidden .item-list-panel`のルールは消す（中身は`.side-panel-column`へ移した。`#item-list-panel`の要素から`item-list-panel`のクラスを外す）。`#window-canvas-palette`のルールとそのコメントを消す。`.canvas-file-row`のコメントの「パレットの内側は216px（幅240px−余白24px）」を「パネルの内側は223px（列の内側239px−余白16px）」に直す。
* **JS**（タスク3）：`main.js`の`new CanvasPalette(document.getElementById('canvas-list-panel'), …)`にする。`CanvasPalette.js`はコードを変えず、JSDoc・コメントの「キャンバスパレット（`#window-canvas-palette`）」をルート要素`#canvas-list-panel`（右のパネルの列のキャンバスの一覧のパネル）に直す（クラス名`CanvasPalette`・ファイル名・`ISSUE_MESSAGES`等の名前は変えない。テスト`test/palette/CanvasPalette.test.js`は偽のルート要素の`querySelector`だけを使うため変わらない）。`ItemListPanel`・`ItemListWiring`のルートは`document.getElementById('item-list-panel')`のまま（変えない）。
* **タスク3の後の状態**：見出しを押しても何も起きず、境目もドラッグできない（カーソルの形だけ上下の矢印）。高さはCSSだけで決まる（キャンバスの一覧のパネルは中身の高さ＝5行、図形の一覧のパネルが残り）。画面は開けて、ほかの操作は働く。
* **後からパネルを足す方法**（要件2の最後の項。資料にも書く）：`index.html`の`#side-panel-column`へ、境目`div.side-panel-splitter`とパネル`section.side-panel`（見出し`div.side-panel-header`・中身`div.side-panel-body`・中身の中にスクロールする部分`.side-panel-scroll`を1つ。スクロールする部分の`min-height`が1行の高さ、`height`（CSS）が初期の高さ）を交互になるよう足し、中身のUI部品を作って配線するだけ。`SidePanelColumn`・`SidePanelWiring`・`SidePanelLayoutRules`は変えない。

### 要件3: 高さの配分と折りたたみ（規則はタスク1、DOMの部品はタスク4、配線はタスク5）
**規則：`js/core/SidePanelLayoutRules.js`（新規。状態なし・DOMなし・importなし）**。パネルの並びを配列で受け、パネルの種類を知らない（何枚でも同じ規則）。引数を書き換えず、新しい値・配列を返す。長さの引数は、有限の0以上の数でなければ0として扱う（内部の関数`toLength`。テストで確かめる）。
*   typedef`SidePanelState`：`{ open: boolean, requestedHeight: number|null }`（配線が持つパネルごとの一時的な状態。`requestedHeight`＝覚えている高さ）。
*   typedef`SidePanelLayoutInput`：`{ open: boolean, headerHeight: number, minHeight: number, requestedHeight: number|null }`（`headerHeight`＝たたんだときの高さ、`minHeight`＝開いているときの最小の高さ）。
*   `resolveAvailableHeight({ columnHeight, splitterHeights })`：パネルに配れる高さ＝`max(0, columnHeight − splitterHeights`の合計`)`（`columnHeight`＝列の`clientHeight`、`splitterHeights`＝境目の`offsetHeight`の配列。どちらも`SidePanelColumn.measure()`の生の実測値。配列でなければ空として扱う）。
*   `resolveChromeHeight({ panelHeight, scrollHeight })`：開いているパネルの見出し以外の固定の高さ＝`max(0, panelHeight − scrollHeight)`（パネルとスクロールする部分の`offsetHeight`の生の実測値から求める）。
*   `resolvePanelMinHeight({ chromeHeight, scrollMinHeight })`：開いているパネルの最小の高さ＝`chromeHeight`＋`scrollMinHeight`（見出しと中身の1行以上が見える高さ。`scrollMinHeight`は`measure()`の`parseFloat`の結果をそのまま受け、数でなければ`toLength`で0）。
*   `resolveFillPanelIndex(panels)`：開いているパネルのうち一番下のものの番号。開いているパネルが無ければ`-1`。
*   `resolvePanelHeights({ availableHeight, panels })`：各パネルの表示の高さの配列を返す。`availableHeight`は`resolveAvailableHeight`の結果（列の高さから境目の高さの合計を引いたもの）。手順：(1) たたんでいるパネルは`headerHeight`。(2) 残りを使うパネル以外の開いているパネルは`max(minHeight, requestedHeight)`（`requestedHeight`が`null`・不正なら`minHeight`）。(3) 残りを使うパネルは`availableHeight`から(1)(2)の合計を引いた残り。(4) 残りが残りを使うパネルの`minHeight`より小さいときは、足りない分を、残りを使うパネルより上の開いているパネルから、近い順に（下から上へ）それぞれの`minHeight`まで縮めて作り、残りを使うパネルは`minHeight`にする（それでも足りなければ、全部最小のまま合計が`availableHeight`を超える）。(5) 開いているパネルが無ければ(1)だけ。覚えている高さは引数のまま変えない（この関数は高さを返すだけ）ため、画面が戻れば元の高さになる。
*   `resolveScrollHeight({ panelHeight, chromeHeight, scrollMinHeight })`：開いているパネルのスクロールする部分の高さ＝`max(scrollMinHeight, panelHeight − chromeHeight)`。
*   `resolveSplitterStates(panels)`：境目ごと（`i`番目＝`i`と`i+1`のパネルの間。長さは`panels.length − 1`、パネルが1枚以下なら空）にドラッグできるか＝上下のパネルが両方開いているか。
*   `resolveSplitterDrag({ upperStartHeight, lowerStartHeight, startY, currentY, upperMinHeight, lowerMinHeight })`：境目をドラッグしたときの上下のパネルの新しい高さ`{ upperHeight, lowerHeight }`。`startY`＝押した位置のy、`currentY`＝今の位置のy（どちらもクライアント座標。配線は引き算をせずそのまま渡す）。移動量`delta`＝`currentY − startY`をこの関数の中で求める（`startY`・`currentY`のどちらかが有限の数でなければ、または差が有限でなければ`delta`は0。y座標は負もありうるため`toLength`は使わない）。上下の合計（引き始めの高さの合計）を保ち、`upperHeight`＝`upperStartHeight + delta`を`upperMinHeight`以上、`合計 − lowerMinHeight`以下に収めたもの（上限が下限より小さいときは下限）、`lowerHeight`＝合計−`upperHeight`。
*   `togglePanelOpen(states, index)`：`index`のパネルの`open`だけを反転した新しい配列（`requestedHeight`はそのまま＝開き直すとたたむ前の配分に戻る）。`index`が範囲の外なら写しを返す。

**DOMの部品：`js/palette/SidePanelColumn.js`（新規。importなし。タスク4）**。右のパネルの列のDOMだけを扱い、パネルの中身・高さの規則・状態を知らない。
*   コンストラクタ`(columnElement, { onHeaderClick, onSplitterPress })`：`onHeaderClick(index)`・`onSplitterPress(index, event)`が関数でなければ`Error`（`palette/`の規約）。`columnElement`の直接の子を順に見て、`.side-panel`と`.side-panel-splitter`が「パネル・境目・パネル…」と交互に並び（先頭と末尾がパネル、パネル1枚以上）、各パネルが直接の子の`.side-panel-header`・`.side-panel-body`と、中身の中の`.side-panel-scroll`（`querySelector`で最初の1つ）を持つことを確かめる。欠けていれば`console.warn`して配線しない（以後の公開メソッドは何もしない。`measure()`は`{ columnHeight: 0, splitterHeights: [], panels: [] }`、`getPanelCount()`は0）。見出しの`click`で`onHeaderClick(index)`、境目の`mousedown`で`onSplitterPress(index, event)`を呼ぶ（`preventDefault()`は呼ばない＝配線が決める）。
*   `getPanelCount()`：パネルの数。
*   `setOpenStates(openFlags)`：各パネルの`is-collapsed`のクラスを`!openFlags[i]`に合わせる。
*   `setSplitterStates(enabledFlags)`：各境目の`is-disabled`のクラスを`!enabledFlags[i]`に合わせる。
*   `measure()`：生の実測値だけを`{ columnHeight, splitterHeights: number[], panels: [{ headerHeight, panelHeight, scrollHeight, scrollMinHeight }] }`で返す（読むだけで書かない。足し引き・判定をしない）。`columnHeight`＝列の`clientHeight`、`splitterHeights`＝各境目の`offsetHeight`の配列、`headerHeight`＝見出しの`offsetHeight`、`panelHeight`＝パネルの`offsetHeight`、`scrollHeight`＝スクロールする部分の`offsetHeight`、`scrollMinHeight`＝`parseFloat(getComputedStyle(スクロールする部分).minHeight)`（`NaN`でもそのまま返す。0への置き換えは規則が行う）。たたんでいるパネルも同じ4つを返す（使うかどうかは配線が状態で決める。たたんでいるパネルのスクロールする部分は`display: none`の中のため0）。`availableHeight`・`chromeHeight`は規則の`resolveAvailableHeight`・`resolveChromeHeight`で求める。
*   `setScrollHeights(heights)`：各パネルの`style.flex`を`'none'`にし（パネルの高さは中身で決まる）、`heights[i]`が数のパネルはスクロールする部分の`style.flex`を`'none'`・`style.height`を`${heights[i]}px`にする（`null`のパネルはスクロールする部分に触れない）。
*   **高さの決め方の要点**：JSはパネルの高さを直接書かず、スクロールする部分の高さだけを書く（パネルは中身の高さ＝見出し以外の固定の高さ＋スクロールする部分）。このため、`chromeHeight`はパネルとスクロールする部分の実測の値から`resolveChromeHeight`でいつも正しく求まり（知らせの欄が出た・開き直した直後も）、図形の一覧のスクロールする部分の高さが計算の外で変わってスクロール位置が失われることも無い。

**配線：`js/wiring/SidePanelWiring.js`（新規。タスク5）**。import：`core/DragTracker`・`core/SidePanelLayoutRules`・`palette/SidePanelColumn`のみ。
*   持つもの（保存しない・履歴に入れない一時的な値）：`SidePanelColumn`のインスタンス、パネルごとの状態の配列`SidePanelState[]`、最後の実測、最後の表示の高さの配列、境目のドラッグの控え（境目の番号・押した位置のy・上下のパネルの引き始めの高さと最小の高さ。ドラッグ中でなければ`null`）、`DragTracker`（自分で1つ生成する。座標の取得関数は`(event) => ({ x: event.clientX, y: event.clientY })`）。
*   コンストラクタ`({ columnElement })`：(1) `SidePanelColumn`を生成。(2) **起動時の実測**：`measure()`の各パネルの`panelHeight`を覚えている高さの初期値にし、すべて`open: true`（このときはまだCSSだけの高さ＝キャンバスの一覧のパネルは中身の高さ（5行の一覧と、出ていない知らせの欄）。初期の配分はCSSの変数だけで決まり、JSは数値を持たない）。(3) `window`の`resize`で`relayout()`。(4) `relayout()`を1回呼ぶ。
*   `relayout()`（公開）：`setOpenStates(開いているか)` → `measure()`（生の実測値） → `availableHeight`を`resolveAvailableHeight({ columnHeight, splitterHeights })`、開いているパネルの`chromeHeight`を`resolveChromeHeight({ panelHeight, scrollHeight })`、`minHeight`を`resolvePanelMinHeight`で求め、たたんでいるパネルの`headerHeight`は実測の`headerHeight`のまま組み → `resolvePanelHeights` → 開いているパネルは`resolveScrollHeight`、たたんでいるパネルは`null` → `setScrollHeights` → `setSplitterStates(resolveSplitterStates(…))`。実測と表示の高さを控える。パネルの数が状態の数と違う（配線されていない）ときは何もしない。配線は足し引きを書かず、実測値を規則の関数へ渡してその結果をUI部品へ渡すだけ。
*   `isDragging()`（公開）：境目のドラッグ（押下から離すまで）の最中かを返す（`DragTracker.isActive()`をそのまま返す。`ItemListWiring.isRowDragging()`と同じ形）。`main.js`の`// 8.`で`KeyboardShortcuts`の`isDragging`の照会に加える（REQ要件4の「ドラッグ中は何もしない」を境目のドラッグにも及ぼすため）。JSDocに「`KeyboardShortcuts`の`isDragging`の照会に使う。`Esc`で中断できるドラッグ（`isCancelableDrag`）には含めない」と書く。
*   **見出しの`click`**：境目のドラッグ中（`isDragging()`が真）なら何もしない。それ以外は状態を`togglePanelOpen`の結果へ置き換えて`relayout()`。
*   **境目の`mousedown`**：左ボタン以外・ドラッグ中・その境目が`resolveSplitterStates`で偽なら何もしない。それ以外は`event.preventDefault()`（文字の選択とフォーカスの移動を起こさない）→ `relayout()`（その時点の実測と高さ）→ 控え（押した位置のy＝`event.clientY`を含む）を作る → `DragTracker.clearSuppressedClick()` → `DragTracker.begin(event, { onMove, onEnd, onCancel }, { threshold: 0 })`。`onMove(event, screen)`は控えの押した位置のyを`startY`、`screen.y`を`currentY`として、引き算をせずにそのまま`resolveSplitterDrag`へ渡し（移動量は規則が求める）、上下のパネルの覚えている高さを結果へ置き換え（新しい配列）、控えた実測で`resolvePanelHeights`以降を行う（ドラッグ中は実測し直さない）。`onEnd`・`onCancel`は控えを`null`にする（高さはそのまま）。取りこぼしの保険（画面の外で離した・`mouseup`を取りこぼした・`window`の`blur`）は`DragTracker`の今の仕組みのまま。
*   **`main.js`（タスク5）**：`// 7.17.`の後に`// 7.18. 右のパネルの列配線`を足し、`const sidePanelWiring = new SidePanelWiring({ columnElement: document.getElementById('side-panel-column') });`と、`canvasFileOperations.onChange(() => sidePanelWiring.relayout());`（知らせの欄の出し入れでキャンバスの一覧のパネルの固定の高さが変わるのに合わせる。`// 7.6.`の`canvasPalette.render`の登録より後なので、表示を書いた後に測る）の2つだけを書く（判定・計算を書かない）。importを1行足す。加えて`// 8.`の`new KeyboardShortcuts({ … })`の`isDragging`を`() => inputTracker.isDragging() || itemListWiring.isRowDragging() || sidePanelWiring.isDragging()`にし、その前のコメント「ドラッグ中（キャンバスのパン・左ドラッグ、一覧の行のドラッグ。閾値以前を含む）か」に「右のパネルの列の境目のドラッグ」を足す（`isCancelableDrag`は変えない＝境目のドラッグは`Esc`で中断しない）。生成順は実コードで確かめた：`// 7.18.`は`// 7.17.`（計画時の`main.js`の997行目〜）の後・`// 8.`（同1036行目。`new KeyboardShortcuts`は1075行目）の前に入るため、`sidePanelWiring`は`isDragging`の定義より前に生成される（`itemListWiring`も`// 7.15.`の971行目で先に生成済み。照会は矢印関数の中で呼ぶため、キーが押されたときに読む）。
*   **`ItemListWiring`（タスク5）**：コンストラクタで、`typeof ResizeObserver === 'function'`のときだけ`new ResizeObserver(() => this.#requestSync()).observe(document.getElementById('item-list-panel'))`を足す（境目のドラッグ・折りたたみ・画面の高さで一覧の見えている高さが変わったとき、新しく見えた行のサムネイルを描く。同期は今の`#requestSync`の1フレーム1回のまま）。要素は今`ItemListPanel`へ渡しているものと同じ`getElementById`の結果を変数に受けて使う。ほかは変えない（JSDocの「`model.onChange`・`window`の`resize`・パネルのスクロールで同期を予約する」に「パネルの大きさの変化」を足す）。
*   **保存しない**：状態は`SidePanelWiring`の中だけにあり、作業データ・`VectorModel`・`HistoryManager`・`CanvasLibrary`・`DisplayState`・ブラウザの保存先に入れない。キャンバスの切り替えでは触れない（購読しない）。ページを開き直すと初期（両方開いた・5行）に戻る。

### 要件4: `Tab`で隠す・出す（タスク2・3。境目のドラッグ中の照会はタスク5、JSDocはタスク6）
*   `body.float-windows-hidden`で、左のツールバー（`visibility: hidden`）・右のパネルの列（`visibility: hidden`）・`.float-window`（`display: none`。`?dev`の確認用ウィンドウだけ）が隠れ、`--vertical-ruler-left`と`--canvas-area-right`が`0px`になる。上端の2行・定規・ステータスバーは残る。
*   `visibility: hidden`のため、隠している間も列の中の高さ・折りたたみ・スクロール位置は保たれる（`SidePanelWiring`は表示の状態を知らず、購読しない。隠している間の`resize`でも`relayout()`は実測できる）。
*   `displayState.onChange(resizeAndRenderViews)`（`new DisplayWiring`の直後）が今のまま、広がった・戻ったキャンバスの領域の大きさへ追従する（⛶・`Ctrl`+`0`・🎯・キーの拡大縮小の中心は`canvas.clientWidth / 2`等のまま、そのときの領域を基準にする）。
*   `Tab`の受け付けの規則（`KeyboardShortcuts`・`FocusKeyYieldRules`）は変えない。`KeyboardShortcuts.js`は対応表・コードを変えず、JSDoc・コメントの「フロートウィンドウをまとめて隠す/出す」「ツールパレット」と、typedef`ShortcutActions`の`isDragging`の説明（境目のドラッグを足す）だけをタスク6で直す。
*   **境目のドラッグ中も「ドラッグ中は何もしない」**：REQ要件4の「ドラッグ中は何もしない」を新しい境目のドラッグにも及ぼす。`main.js`の`// 8.`で`KeyboardShortcuts`へ注入する`isDragging`に`sidePanelWiring.isDragging()`を`||`で加える（タスク5。「要件3」の「`main.js`（タスク5）」）。これで境目のドラッグ中（押下から離すまで）は`Tab`を含むショートカットのキーが実行されない（`KeyboardShortcuts`の手順5。今のキャンバス・一覧の行のドラッグと同じ扱い）。`isCancelableDrag`には加えないため、境目のドラッグ中の`Esc`も何もしない（境目のドラッグは`Esc`で中断しない。離すと終わる）。`KeyboardShortcuts.js`・`FocusKeyYieldRules.js`のコードは変えない（注入する照会が増えるだけ）。
*   **名前を変えない判断**：`DisplayState`の`floatWindowsVisible`・`isFloatWindowsVisible`・`setFloatWindowsVisible`・`toggleFloatWindows`、`KeyboardShortcuts`のアクション名`toggleFloatWindows`、`DisplayWiring`の`#syncFloatWindowVisibility`、CSSのクラス`float-windows-hidden`は名前を変えない（REQの「直してよい」の範囲で、直さない方を選ぶ）。理由：(1) `DisplayState.test.js`が`setFloatWindowsVisible`・`toggleFloatWindows`・スナップショットのキー`floatWindowsVisible`・`isFloatWindowsVisible`を確かめており、直すと既存のテストの確かめる名前・形が変わる。(2) 隠すものには今もフロートウィンドウ（`?dev`）が含まれる。代わりに、`DisplayState.js`・`KeyboardShortcuts.js`・`DisplayWiring.js`・`main.js`のJSDoc・コメントと開発資料で「左のツールバー・右のパネルの列・`?dev`の確認用ウィンドウの表示（名前は`floatWindows`のまま）」と明記する。名前を直すなら、のちに単発の作業で行う（懸念事項4）。
*   `DisplayState.setFloatWindowsVisible`は、製品コードの唯一の呼び出し元（`PaletteLauncher`へ注入していた`showFloatWindows`）が無くなるが、`set…`/`toggle…`の対の形とテストのため残す（資料に「製品コードの呼び出し元は無い」と書く）。

### 要件5: 上端の2行（タスク3）
*   1行目の最初の`.toolbar-group`（🧰`#float-windows-toggle`・📁`#launcher-canvas`）を丸ごと消す（1行目は取り消し/やり直しのまとまりから始まる）。ほかの中身・並び・高さは変えない。
*   `DisplayWiring`：🧰のフィールド`#floatWindowsToggleBtn`・`getElementById('float-windows-toggle')`・`click`の登録・`#syncFloatWindowVisibility`の中の`.active`の付け外しを消す（`body`のクラスの付け外しと`displayState.onChange`の登録・`syncAll()`の中の呼び出しは残す）。責務・JSDoc・コメントの「フロートウィンドウ」「🧰」を直す。生成位置・購読の順序は変えない。
*   `index.html`のCSSコメントの1行目の幅の見積もりを、🧰📁のまとまり68pxと区切り17pxを除いた「左右の余白16px＋取り消し/やり直し68px＋削除/結合68px＋スタイル約218px＋区切り17px×2＝約404px」に直す。`.toolbar`のコメントに「1行目＝メニューバーの行、2行目＝オプションバーの行（中身の入れ替えは後のサブフェイズ）」を足す。

### 要件6: キャンバスの領域（タスク2・3）
*   キャンバスと覆いのルール（`#editor-canvas, .canvas-loading-cover`）は変えない（変数が変わるだけ）。キャンバス・定規の`<canvas>`に枠線・内側の余白を付けない。
*   `main.js`の`resetViewToCenter`・`resizeAndRenderViews`・`renderCurrentState`のJSDoc・コメントの領域の説明（「出ているときの図形の一覧のパネルを除いた」「図形の一覧のパネルの出し入れ（Tab・🧰）」）を「左のツールバー・右のパネルの列（出ているとき）を除いた」「左のツールバーと右のパネルの列の出し入れ（Tab）」に直す（コードは変えない）。

### 要件7: フロートウィンドウ（消す範囲の一覧）
| 消すもの | 場所 | タスク |
| --- | --- | --- |
| `PaletteLauncher.js`（ファイルごと） | `js/palette/` | 3 |
| `PaletteLauncher`のimport・`paletteLaunchers`の対応表とそのJSDoc・`new PaletteLauncher(…)`とそのコメント（📁の「隠している間に押したら出して開く」規則の注入） | `js/main.js`の`// 7.6.` | 3 |
| 🧰`#float-windows-toggle`・📁`#launcher-canvas`とそのまとまり | `index.html` | 3 |
| 🧰の参照・`click`・`.active` | `js/wiring/DisplayWiring.js` | 3 |
| `#window-tool-palette`（DOM・`.window-header`を含む）・`#window-tool-palette`と`#window-tool-palette .window-body`のCSS | `index.html` | 2 |
| `#window-canvas-palette`（DOM・見出し・×を含む）・`#window-canvas-palette`のCSS・`.canvas-list`の`max-height: 240px` | `index.html` | 3 |
| `.item-list-panel`のCSS（`.side-panel-column`へ移す）・`body.float-windows-hidden .item-list-panel` | `index.html` | 3 |
| テスト | — | 消すテストは無い（`PaletteLauncher`・🧰・📁・ツールパレット／キャンバスパレットのウィンドウを確かめるテストは無い。`DisplayState.test.js`は`DisplayState`のAPIを確かめるもので、APIは残すため変えない） |
*   残すもの：`.float-window`・`.window-header`・`.window-title`・`.window-close-btn`・`.window-body`のCSS（`?dev`の確認用ウィンドウが使う）、`body.float-windows-hidden .float-window`、`WindowManager.js`（変えない）、`DevPanel.js`（変えない）。`?dev`のウィンドウは今までどおりドラッグで動かせ、×で閉じ、`Tab`で隠れる。

### 要件8・9: 今までどおり働くこと・自動テスト
*   すべての操作は、要素の置き場所が変わるだけで、配線（`ToolPalette`・`CanvasPalette`・`ItemListPanel`・`ItemListWiring`・`KeyboardShortcuts`・`InputTracker`）のコードを変えない。`InputTracker.getScreenCoordinate`は`getBoundingClientRect`で読むため、キャンバスの左端が動いても座標はずれない。
*   作業データの版・書き出し形式の版は変えない（`io/`は変えない）。
*   **既存のテストの値は変えない**（直すテスト・消すテストは無い）。
*   **足すテスト**：`test/core/SidePanelLayoutRules.test.js`（タスク1）。DOMに触れる`SidePanelColumn`・`SidePanelWiring`・`ItemListWiring`の`ResizeObserver`・CSSは自動テストの対象外（判定・計算は規則のファイルにある）。テストの観点（2枚のパネルの例は、キャンバスの一覧＝`{ headerHeight: 24, minHeight: 197, requestedHeight: 349 }`・図形の一覧＝`{ headerHeight: 24, minHeight: 93 }`・`availableHeight: 687`（692−境目5）を基本の値にする）：
    *   `resolveAvailableHeight`：`{ columnHeight: 692, splitterHeights: [5] }`→687、境目が無い（`[]`）→列の高さのまま、境目が2つ（3枚のとき）→両方を引く、境目の合計が列の高さを超える→0、不正な値（`NaN`・負・`Infinity`）は0として扱う、`splitterHeights`が配列でない→空として扱う。
    *   `resolveChromeHeight`：`{ panelHeight: 349, scrollHeight: 186 }`→163、スクロールする部分の方が大きい→0、不正な値は0として扱う。
    *   `resolvePanelMinHeight`：和・不正な値（`parseFloat`の`NaN`を含む）は0。
    *   `resolveFillPanelIndex`：両方開く→1、下だけたたむ→0、上だけたたむ→1、両方たたむ→-1、3枚（開・開・たたむ）→1、空の配列→-1。
    *   **初期の配分**：両方開いて覚えている高さ349→`[349, 338]`。
    *   **最小の高さ**：覚えている高さが最小より小さい（100）→上は197、下は残り。覚えている高さが`null`→最小。
    *   **画面の高さが変わったとき**：`availableHeight`を小さくすると、まず下が縮む（例500→`[349, 151]`）。下が最小に届くと上が縮む（例350→`[257, 93]`）。両方の最小に満たない（例250）→`[197, 93]`（合計が超える）。同じ覚えている高さのまま687へ戻すと`[349, 338]`。
    *   **折りたたみの組み合わせ**：上だけたたむ→`[24, 663]`、下だけたたむ→`[663, 24]`（上が残りを使い、覚えている高さを使わない）、両方→`[24, 24]`。
    *   **開き直したとき前の配分に戻る**：`togglePanelOpen`で上をたたんで開き直す（下も同じ）と、`requestedHeight`が変わらず、`resolvePanelHeights`が元の`[349, 338]`。`togglePanelOpen`は新しい配列を返し引数を書き換えない・範囲の外の`index`は写し。
    *   **境目のドラッグ**：`resolveSplitterDrag`に押した位置と今の位置のyを渡す（`startY: 430`を基本にする）。`currentY: 480`（+50）→`{ upperHeight: 399, lowerHeight: 288 }`、`currentY`が`startY`と同じ→引き始めの高さのまま、−1000→上は最小197・下は残り、+1000→下が最小93・上は残り、合計を保つ、`startY`・`currentY`のどちらかが`NaN`・`Infinity`→動かない、y座標が負（例`startY: -10`・`currentY: 40`＝+50）でも差で動く、上限が下限より小さい→上は最小。ドラッグの結果を覚えている高さにして`resolvePanelHeights`へ渡すと同じ高さになる。
    *   `resolveSplitterStates`：両方開く→`[true]`、どちらかをたたむ→`[false]`、1枚→`[]`、3枚の組み合わせ。
    *   `resolveScrollHeight`：差・最小で止まる。
    *   **後から足せる作り**：3枚（開・開・開）で真ん中が覚えている高さ、一番下が残り、足りないときは真ん中から先に縮むこと。
    *   すべての関数が引数を書き換えないこと（`structuredClone`の写しと比べる）・新しい配列を返すこと。

### 関連フォルダと論理クラス
*   **対象フォルダ**：`./index.html`（DOM・CSS）、`./js/main.js`（生成と注入）、`./js/core/`（規則`SidePanelLayoutRules`の新設。`DisplayState`・`KeyboardShortcuts`はJSDoc・コメントのみ）、`./js/palette/`（`SidePanelColumn`の新設・`PaletteLauncher`の削除・`ToolPalette`・`CanvasPalette`のJSDoc）、`./js/wiring/`（`SidePanelWiring`の新設・`DisplayWiring`の🧰の削除・`ItemListWiring`の`ResizeObserver`）、`./test/core/`（新しいテスト1ファイル）、開発資料（タスク7〜10）。
*   **新しい論理クラス・モジュール**：
    *   `core/SidePanelLayoutRules`（状態なし・DOMなし・importなし）：右のパネルの列の高さの配分・最小の高さ・境目のドラッグ・折りたたみの規則。`wiring/SidePanelWiring`だけが使う。`core/`に置く理由：状態・DOMを持たない規則の関数を`node --test`で確かめるため（`ItemListRules`・`ListDragRules`と同じ置き方）。`palette/`は何もimportしない・`main.js`と`wiring/`は判定・計算を持たないため。
    *   `palette/SidePanelColumn`（importなし）：列のDOMの取得・見出しと境目のイベントの通知・クラスと高さの書き込み・実測。`ItemListPanel`と同じ「表示とコールバックの通知のみ」の部品。`wiring/SidePanelWiring`だけが使う。
    *   `wiring/SidePanelWiring`（import：`core/DragTracker`・`core/SidePanelLayoutRules`・`palette/SidePanelColumn`）：列の配線と、高さの配分・折りたたみの一時的な状態。`DragTracker`を自分で生成して持つ（`ItemListRowDrag`と同じ例外）。`main.js`から注入しない理由：境目専用のドラッグのセッションで、ほかのドラッグ（`InputTracker`・`ItemListRowDrag`がそれぞれ自分の`DragTracker`を持つ）と`DragTracker`を共有しないため（`DragTracker`は1度に1つのセッションしか持たず、座標の取得関数も生成時に決まる。境目はクライアント座標）。公開はコンストラクタ・`relayout()`・`isDragging()`。`main.js`だけが使う。`ItemListWiring`・`DisplayWiring`とはimportし合わない（`wiring/`内のimportは`ItemListWiring → ItemListRowDrag`の1件のまま）。
*   **消す論理クラス**：`palette/PaletteLauncher`。
*   **変える論理クラス**：`DisplayWiring`（🧰を消す）、`ItemListWiring`（`ResizeObserver`の購読を足す）、`main.js`（ルートのid2つ・`PaletteLauncher`を消す・`SidePanelWiring`の生成と`relayout`の登録・`// 8.`の`KeyboardShortcuts`の`isDragging`へ`sidePanelWiring.isDragging()`を加える）。JSDoc・コメントだけ：`ToolPalette`・`CanvasPalette`・`DisplayState`・`KeyboardShortcuts`。
*   **依存方向**：`main.js → wiring/SidePanelWiring → palette/SidePanelColumn`・`core/SidePanelLayoutRules`・`core/DragTracker`。`core/`は`wiring/`・`palette/`をimportしない。循環は無い。

### 参照する責務
*   **依存方向**（1章）：`main.js → edit → io → core → shapes`の一方向。`main.js`は加えて`wiring/`をimportし、`wiring/`は`palette/`・`edit/`・`core/`・`asset/sprite/`をimportする。`js/`の他のフォルダは`wiring/`をimportしない。`core/`は`io/`・`edit/`・`palette/`・`wiring/`・`asset/`をimportしない。`palette/`は何もimportしない。循環importは無い。`wiring/`が`core/`の状態を持つ部品を生成して持つのは、今は`ItemListRowDrag`の`DragTracker`だけ（本作業で`SidePanelWiring`の`DragTracker`が加わる）。
*   **`core/`の規則**：状態・DOMを持たない関数で、`node --test`で確かめられる形にするために切り出す。引数を書き換えない。`main.js`・`wiring/`から使うUI・表示の規則も`core/`に置く。
*   **`palette/`**：1つのUI部品。importを持たず、図形・`VectorModel`・`InputTracker`・`HistoryManager`を知らない。コールバックが関数でなければ`Error`、要素が欠ければ`console.warn`して配線しない（`CanvasPalette`・`ItemListPanel`の形）。
*   **`wiring/`**：`main.js`から切り出した、DOMの取得・購読の登録・同期の配線。判定・計算の規則は持たず、規則の関数・`palette/`の部品・注入された`core/`の状態のメソッドを呼ぶ。保存しない一時的な値だけを持つ（`ItemListWiring`の`Shift`の起点等）。`main.js`だけが使う。
*   **`main.js`**：生成・注入・配線のみ。判定・計算を持たない。`// 6.5.`の`new DisplayWiring(…)`の直後に`displayState.onChange(resizeAndRenderViews)`を登録する（`DisplayWiring`が`body`のクラスを付け外しした後に大きさを読むため。`onChange`は登録順に呼ばれる。位置を動かさない）。`resizeAndRenderViews`＝`canvasManager.resize()` → `rulerRenderer.resize()` → `renderCurrentState()` → `renderRulers()`の順で、`window`の`resize`と`displayState.onChange`から呼ぶ。ビュー変換の値に触れないため、絵のキャンバス上の位置と倍率は動かない。`resetViewToCenter`は`canvas.clientWidth / 2`・`clientHeight / 2`。
*   **`index.html`**：画面の領域の寸法は`<style>`の`:root`・`body`のカスタムプロパティが唯一の定義箇所。`body.float-windows-hidden`で上書きする変数は`body`に置く（`:root`に置くと届かない）。`0px`の単位を省かない。キャンバス・定規の`<canvas>`に枠線・内側の余白を付けない（`InputTracker.getScreenCoordinate`の比がずれる）。ツールバー・ステータスバー・定規・図形の一覧のパネルはフロートウィンドウではなく`WindowManager`の対象外（キャンバスの子ではない兄弟要素のため、その上の押下はキャンバスに届かない）。ボタンの押し込みは`.active`、`aria-pressed`はオプションバーのON/OFFのボタンだけ（付けると`FocusKeyYieldRules.isToggleButtonElement`が真になり、フォーカス中の`Space`がパンにならない）。
*   **`DisplayState`**：表示の状態（アウトライン・背景・グリッド・フロートウィンドウの表示）の保持・切り替え・通知のみ。初期値はウィンドウ表示。キャンバスの切り替えでは触れない。ページを開き直すと初期値。`main.js`だけが1つ生成。
*   **`wiring/DisplayWiring`**：ステータスバー・表示の切り替え・スナップ・🧰・⛶の配線。`#syncFloatWindowVisibility`が`body`のクラス`float-windows-hidden`を付け外しする（クラス名は`index.html`のCSSとここの2か所だけ）。生成の位置と`syncAll()`の位置を動かさない。
*   **`WindowManager`**：起動時にDOMにある`.float-window`を検知し、見出し`.window-header`のドラッグ移動・最前面化・イベント遮断を行う。`mouseup`の取りこぼしは`buttons === 0`の`mousemove`と`blur`で解除する。開閉には関与しない。
*   **`palette/ToolPalette`**：ルート要素の中のid`tool-${toolId}`のボタンを起動時に照合し、`click`で`onToolSelected(toolId)`、`setActiveTool(toolId)`で`.active`を排他に付ける。`TOOL_IDS`は`ToolRules`。選択・頂点の選択のボタンの絵は`wiring/ToolIconWiring`がidで引いて描く。
*   **`palette/CanvasPalette`**：ルート要素の中の`#canvas-create`・`#canvas-list`・`#canvas-notice`・`#canvas-export-sprite`・`#canvas-open-file`・`#canvas-import`・2つの`input type="file"`・`#canvas-file-notice`を`querySelector`で解決する。表示は`canvasFileOperations.onChange`で`render(getState())`。
*   **`palette/ItemListPanel`・`wiring/ItemListWiring`**：ルートは`#item-list-panel`、一覧は`#item-list`（子は行だけ）。`.item-list`の子に行以外の要素を足さない。同期は`model.onChange`等から`#requestSync`（1フレーム1回）。見えている行だけサムネイルを描く。`displayState.onChange`で隠れたら自分のホバーを消し行のドラッグを取りやめる。行の高さ36px。
*   **`core/DragTracker`**：押下から解放まで（閾値・`window`のcaptureでの追従・`buttons`による取りこぼしの検知・`blur`での中断・終了直後のclick抑止）。座標の取得関数は注入（`ItemListRowDrag`はクライアント座標）。`begin(event, { onStart, onMove(event, screen, prevScreen), onEnd(event, moved), onCancel }, { threshold, suppressClick })`。`clearSuppressedClick()`。
*   **`Tab`の規則**（3章3.・15.・`FocusKeyYieldRules`）：テキスト入力扱いの欄（数値の欄・名前の欄を含む）・色の欄・チェックボックスにフォーカスがあるときはブラウザのフォーカスの移動。ボタン・フォーカスなしでは隠す/出す（`preventDefault()`）。`Shift`+`Tab`は一致しない。ドラッグ中（`isDragging()`）は実行しない。キーリピートでは実行しない。
*   **`test/`**（`_doc/arch/16_test.md`）：`node:test`・`node:assert/strict`のみ。置き場所は`test/<js/からの相対フォルダ>/<対象>[.<観点>].test.js`。先頭行に責務のJSDoc（3行以内）、補助関数にJSDoc。公開APIだけを通し、テストのためにソースへ`export`を足さない。`globalThis`・`window`へ代入しない。`console.warn`は`t.mock.method`で抑止する。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
資料本体はタスク7〜10でだけ直す（`PROJECT_ARCHITECTURE.md`＝タスク7、`_doc/arch/`の構成が大きく変わるもの＝タスク8、`_doc/arch/`の語の直しが中心のもの＝タスク9、`_doc/arch/16_test.md`＝タスク10。下の`_doc/arch/`の各項にタスクを書く）。直す前に各ファイルの行末を実測し保つ（計画時の実測：作業ツリーでは`PROJECT_ARCHITECTURE.md`と`_doc/arch/`の該当ファイル・`index.html`・`main.js`はすべてCRLF、`core.autocrlf=true`。混在は無かった。直す直前にもう一度測る。新しく作る資料のファイルはCRLFにそろえる）。過去のPhaseの経緯として正しい記述（「Phase 11-02で…」等）は残してよいが、今の画面の意味で書いている箇所は直す。
*   **`PROJECT_ARCHITECTURE.md` 1章**：構成図の`index.html`の行（ツールパレット・キャンバスパレットのフロートウィンドウ→左のツールバー`#left-toolbar`・右のパネルの列`#side-panel-column`（キャンバスの一覧のパネル`#canvas-list-panel`・図形の一覧のパネル`#item-list-panel`・境目）・`?dev`のウィンドウだけがフロートウィンドウ、寸法の変数（`--left-toolbar-width`・`--vertical-ruler-left`・`--canvas-row-height`・`--canvas-row-gap`・`--canvas-list-initial-rows`・`--item-row-height`、`--canvas-area-left`・`--float-window-left`を`body`へ移したこと）、1行目から🧰📁を消したこと）。`core/`に`SidePanelLayoutRules.js`（責務と「`wiring/SidePanelWiring`から使う」）、`palette/`から`PaletteLauncher.js`を消し`SidePanelColumn.js`を足す（`palette/`の最後の行の「自己完結するUI部品をここに追加する」の注記は残す位置を直す）、`wiring/`に`SidePanelWiring.js`、`DisplayWiring.js`の行の「🧰」を消す、`ToolIconWiring.js`の行の「ツールパレット」→「左のツールバー」、`DisplayState.js`の行の「フロートウィンドウの表示」の意味、`test/core/`に`SidePanelLayoutRules.test.js`。「存在しないもの」：「フロートウィンドウの位置・表示状態の保存、フロートウィンドウを動かせる範囲の制限」（`?dev`だけになった旨）、「表示の状態（…パレットの表示）の保存」→「左右のパネルの表示」、足すもの＝右のパネルの列の高さの配分・折りたたみの保存、パネルのドラッグでの移動・つなぎ替え、列の幅の変更、パネルの追加（塗りの表現のPhaseなどで足す）、左のツールバーのドラッグ、隠す/出すでの絵の位置の補正。「フォルダ分割の方針」の`core/`（`SidePanelLayoutRules`の置き場所の理由）・`palette/`（`SidePanelColumn`）・`wiring/`（`SidePanelWiring`と、`DragTracker`を生成して持つ例外が2つになったこと。理由は境目専用のドラッグのセッションで、ほかのドラッグと`DragTracker`を共有しないため）。「依存方向」の`wiring/`の項（`SidePanelWiring → core/DragTracker`・`core/SidePanelLayoutRules`・`palette/SidePanelColumn`。`wiring/`内のimportは変わらない）。
*   **3章**：同期の経路の前文（「ツールパレットの押し込みの表示」→左のツールバー）。1.（起動処理の「読み込み完了前の操作」の「ツールバー・ステータスバー・フロートウィンドウ上のボタン」→上端の2行・左のツールバー・右のパネルの列・ステータスバー・`?dev`のウィンドウ。表示の切り替えの列挙から🧰を消す）。2.（`resizeAndRenderViews`の「パレットを隠す/出すと右端の一覧のパネルの分だけ」→左右）。3.（キーボード操作の「`Tab`（フロートウィンドウをまとめて隠す/出す）」の意味、「数字キーとツールパレットの図形のボタン」→左のツールバー、ドラッグ中（`isDragging()`）に右のパネルの列の境目のドラッグが加わったこと（`Esc`での中断の対象ではない））。8.（見出しの`CanvasPalette.js`の呼び出し元の名前はそのまま、「パレットの一覧」→キャンバスの一覧のパネル）。9.（同じ）。13.（「1行目＝🧰📁・取り消しとやり直し…」→🧰📁を消す、「フロートウィンドウの既定の位置」の追従の記述、1行目の見積もり約404px）。14.（「1行目の幅の見積もりは約489px」→約404px）。15.（見出しの`palette/PaletteLauncher.js`を消し、「パレットをまとめて隠す/出す」の項を書き直す＝対象は左のツールバー・右のパネルの列（`visibility: hidden`）・`?dev`のウィンドウ（`display: none`）、`--vertical-ruler-left`・`--canvas-area-right`が`0px`、🧰と📁の規則・「キャンバスパレットの既定の位置」を消す。「表示の状態の持ち主と通知」の`syncFloatWindowVisibility`（🧰の押し込みを消す）・`resizeAndRenderViews`の理由。「ボタンに`aria-pressed`を付けない理由」から🧰を消す。発注者の決定の「`Tab`の扱い」の「パレットを隠す/出す」→左右のパネル、「隠している間に📁を押したとき」は「Phase 13-01で📁をなくした」の経緯に直す、「押し込みの表示は`.active`」の🧰・📁。「全体を画面に収める」の「フロートウィンドウに隠れる部分は考慮せず」→今は`?dev`だけ）。17.（3章17.にツールパレット等の記述があれば）。28.（見出し「右端のパネル」→右のパネルの列の下のパネル、「キャンバスの領域の大きさの同期」の`--item-list-width`の意味、「発注者の決定」(1)の幅240pxは列の幅として使うこと、(f)の注意、ホバーの「一覧を隠した」→左右のパネルを隠した・パネルをたたんだときは一覧の`mouseleave`、サムネイルの同期の契機に`ResizeObserver`を足す）。**新しい節「32. 画面の骨組み（左のツールバー・右のパネルの列）」**を足す：領域の表（本RESの表の要点）、パネルの構成と足し方、高さの配分の規則（初期＝CSSだけで5行・残りを使うパネル・最小の高さ・画面の高さの追従・折りたたみ・開き直し・境目のドラッグ・保存しない）、モジュールの分担（規則（実測値からの`availableHeight`・`chromeHeight`の差し引き、押した位置と今の位置のyからの移動量を含む）・DOMの部品（生の実測値を返すだけ）・配線・`main.js`の`// 7.18.`の2行と`// 8.`の`isDragging`への`sidePanelWiring.isDragging()`の追加・`ItemListWiring`の`ResizeObserver`・`relayout`の契機）、境目のドラッグ中はショートカットのキーを実行しないこと（`Esc`でも中断しない）、名前を`floatWindows`のまま残した判断、消したもの、やらないこと、確認の状況（`node --test`の件数と本RESのテストプレイの確認項目）。
*   **4章の表**：`SidePanelLayoutRules.js`＝`_doc/arch/71_SidePanelLayoutRules.md`、`wiring/SidePanelWiring.js`＝`_doc/arch/72_SidePanelWiring.md`の2行を足す（`SidePanelColumn.js`は`palette/`の`13_palette.md`）。
*   **`_doc/arch/`**：
    *   **構成が大きく変わるもの（タスク8）**：
        *   `01_index_html.md`：「画面の領域」（左のツールバー・右のパネルの列・新しい変数・`body`へ移した変数）、「ツールバー・ステータスバー」（保っているidから`#float-windows-toggle`・`#launcher-canvas`を消す）、「フロートウィンドウをまとめて隠すCSS」（左右のパネル・`?dev`）、「読み込み中の覆い要素」（手前の要素の列挙）、「ツールパレット」→「左のツールバー」（ドラッグしない・見出しなし・幅`--left-toolbar-width`・WindowManagerの対象外）、「キャンバスパレットのボタンの並び」「キャンバスパレットのファイル選択」→キャンバスの一覧のパネルの中身（行の高さ・5行の初期の高さ・一覧だけスクロール・内側の幅223px）、「ウィンドウの既定の位置」（`?dev`だけ。x 72〜434）、「フロートウィンドウの`×`ボタン」（`?dev`だけ）、「図形の一覧のパネル」（列の下のパネル・行の高さの変数・`min-height`）、新しい項「右のパネルの列」（構成・CSSのクラス・見出しの印・境目・JSが書くもの）、「オプションバーは2行」の1行目の🧰📁。
        *   `02_main.md`：「行数」（実測し直す）、「配線ブロック」（`// 5.`は`?dev`のウィンドウだけ、`// 7.`の左のツールバー、`// 7.6.`から`PaletteLauncher`を消す、`// 7.18.`を足す）、「注入の一覧」（`CanvasPalette`のルート`#canvas-list-panel`・`ToolPalette`のルート`#left-toolbar`・`PaletteLauncher`の行を消す・`SidePanelWiring`の行を足す）、「生成順の制約」（`SidePanelWiring`は`canvasFileOperations`の後。`relayout`の登録は`canvasPalette.render`の登録の後）、「起動時の同期」（`SidePanelWiring`は生成時に1回配分する）、「キーボードショートカットのコールバック」の`toggleFloatWindows`の説明と`isDragging`の照会に`sidePanelWiring.isDragging()`が加わったこと（`// 8.`。`sidePanelWiring`は`// 7.18.`で先に生成）、「キャンバス管理の表示同期」。
        *   `11_WindowManager.md`：対象は`?dev`の確認用ウィンドウだけ。管理対象外に左のツールバー・右のパネルの列。「開閉は`PaletteLauncher`」を消す（開閉するウィンドウは無い。`?dev`の×は`DevPanel`）。
        *   `13_palette.md`：`ToolPalette.js`（ルート`#left-toolbar`）、`CanvasPalette.js`（ルート`#canvas-list-panel`。名前はキャンバスパレットのまま）、`PaletteLauncher.js`の項を消す、`SidePanelColumn.js`の項を足す（公開メソッド・注入・契約（`measure()`は生の実測値だけを返し、足し引きは規則が行う）・知らないこと・テスト対象外）、`ItemListPanel.js`の項にルートが列の下のパネルになったこと（コードは変えていない）。
        *   `36_DisplayWiring.md`：責務・コンストラクタの順序(5)の🧰を消す、`#syncFloatWindowVisibility`は`body`のクラスだけ、図形の一覧との関係を左右のパネルに。
        *   新規`71_SidePanelLayoutRules.md`・`72_SidePanelWiring.md`（責務・公開・契約・読むもの・使う側・知らないこと・置き場所の理由・テスト。`71`には実測値からの差し引き`resolveAvailableHeight`・`resolveChromeHeight`と、`resolveSplitterDrag`が押した位置と今の位置のyを受けて移動量を求めることを含める。`72`には公開の`isDragging()`と`// 8.`の`KeyboardShortcuts`の`isDragging`への照会、`DragTracker`を自分で生成する理由を含める）。
    *   **語の直しが中心のもの（タスク9）**：
        *   `07_KeyboardShortcuts.md`：表示の切り替えのキーの`Tab`の意味（アクション名は`toggleFloatWindows`のまま）、注入の`isDragging`の意味に右のパネルの列の境目のドラッグが加わったこと（`isCancelableDrag`には含まない。`KeyboardShortcuts.js`のコードは変えていない）。
        *   `09_DragTracker.md`：使う側に`wiring/SidePanelWiring`（境目のドラッグ。クライアント座標・閾値0）を足す。
        *   `19_ToolRules.md`：「並び＝ツールパレットのボタンの並び」→左のツールバー（`ToolRules.js`のコードは変えていない）。
        *   `20_DisplayState.md`：`floatWindowsVisible`の意味（左のツールバー・右のパネルの列・`?dev`のウィンドウ。名前は変えていない）、`PaletteLauncher`への注入を消す（`setFloatWindowsVisible`は製品コードの呼び出し元なし）、🧰を消す。
        *   `23_RulerRenderer.md`：横の定規の幅が左右の出し入れで変わること・縦の定規の左端が動くこと（コードは変えていない）。
        *   `24_CanvasCursorTracker.md`：「フロートウィンドウの上へ出ると」に左のツールバー・右のパネルの列（コードは変えていない）。
        *   `39_ToolIconWiring.md`：ボタンの置き場所が左のツールバーになったこと（コードは変えていない）。
        *   `53_ItemListWiring.md`：`ResizeObserver`の購読（境目のドラッグ・折りたたみ・画面の高さ）。
        *   そのほか計画時の検索で語が当たった`06_InputTracker.md`・`10_ShapeFactory.md`・`14_edit.md`・`25_ViewFitRules.md`・`31_UnitSnapSettings.md`：「ツールパレット」等が今の画面の意味の記述なら直す（コードの変わらないモジュールの資料は、画面の名前の直しだけにとどめる）。
    *   **テストの資料（タスク10）**：
        *   `16_test.md`：`test/core/SidePanelLayoutRules.test.js`の件数・観点。テストできない箇所に`palette/SidePanelColumn`・`wiring/SidePanelWiring`・`ItemListWiring`の`ResizeObserver`・CSS（判定・計算は規則のファイル）。ツールパレット等の語が今の画面の意味の記述なら直す。
*   **`index.html`のCSSコメント**：寸法の見積もり（範囲・1280×800での位置）を組み替えた後の値にする（タスク2・3で書き、タスク7で本RESの表と食い違いが無いか確かめる）。

## 3. タスクリスト
※ 各タスクは「2. アーキテクチャ設計」の「全タスク共通の作業の決まり」に従う（JSDocの漏れの確認・本RESの4章の記入と`[x]`・開発資料の更新予定への追記・`node --test`の全件合格・画面が開ける状態）。

*   [x] タスク1: 高さの配分の規則（`core/SidePanelLayoutRules`）とテスト
    *   **対象ファイル** :
        *   `./js/core/SidePanelLayoutRules.js` :（新規）
        *   `./test/core/SidePanelLayoutRules.test.js` :（新規）
    *   **作業内容** :
        *   「要件3」の「規則」のとおりに、typedef2つ・関数9つ（`resolveAvailableHeight`・`resolveChromeHeight`・`resolvePanelMinHeight`・`resolveFillPanelIndex`・`resolvePanelHeights`・`resolveScrollHeight`・`resolveSplitterStates`・`resolveSplitterDrag`・`togglePanelOpen`）と内部の`toLength`を書く。`resolveAvailableHeight`・`resolveChromeHeight`は`SidePanelColumn.measure()`の生の実測値からの差し引きを受け持ち、`resolveSplitterDrag`は押した位置と今の位置のy（`startY`・`currentY`）を受けて移動量を中で求める（配線に引き算を書かせないため）。状態なし・DOMなし・importなし。先頭に責務定義（3行以内）、すべての関数・typedefにJSDoc（`@param`・`@returns`。`resolvePanelHeights`は手順(1)〜(5)をJSDocに書く）。
        *   「要件8・9」の「足すテスト」の観点のとおりにテストを書く。製品コードは使う側がまだ無い（タスク5で使う）。
*   [x] タスク2: 左のツールバー（ツールパレットのフロートウィンドウをなくす）
    *   **対象ファイル** :
        *   `./index.html` :（更新）
        *   `./js/main.js` :（更新。`ToolPalette`のルートのidと、`// 7.`・`syncToolPalette`・起動時の`applyMode`の前のコメントのツールパレットの語のみ）
        *   `./js/palette/ToolPalette.js` :（更新。JSDoc・コメントのみ）
    *   **作業内容** :
        *   「要件1」のとおり。`--canvas-area-left`・`--float-window-left`を`body`へ移し、`--left-toolbar-width`・`--vertical-ruler-left`を足す。`#window-tool-palette`をなくして`#left-toolbar`へボタンを移す（id・class・`title`・中身・並び・`#tool-select`の`active`を変えない）。`?dev`のウィンドウの`left`を`var(--float-window-left)`にする。
        *   このタスクでは右のパネルの列・キャンバスパレット・🧰📁には触れない（`#window-canvas-palette`のCSSコメントの「ツールパレット（x 28〜74）」はタスク3で消える）。
        *   終わりに`js/`・`index.html`で`window-tool-palette`を検索し、残っていないことを確かめる。
*   [x] タスク3: 右のパネルの列（DOM・CSS）と、キャンバスパレットのフロートウィンドウ・🧰・📁・`PaletteLauncher`の削除
    *   **対象ファイル** :
        *   `./index.html` :（更新）
        *   `./js/main.js` :（更新）
        *   `./js/wiring/DisplayWiring.js` :（更新）
        *   `./js/palette/CanvasPalette.js` :（更新。JSDoc・コメントのみ）
        *   `./js/palette/PaletteLauncher.js` :（削除）
    *   **作業内容** :
        *   「要件2」の「DOM」「CSS」「JS（タスク3）」、「要件4」のCSS、「要件5」、「要件6」の`main.js`のコメント、「要件7」の表のタスク3の行のとおり。移す中身（キャンバスパレットの中身・図形の一覧のパネルの中身）は一字も変えない（`#canvas-list`・`#item-list`のclassに`side-panel-scroll`を足すことだけを除く）。
        *   `main.js`：`PaletteLauncher`のimport・`paletteLaunchers`・`new PaletteLauncher`を消し、`new CanvasPalette(document.getElementById('canvas-list-panel'), …)`にする。コメントの直し（`// 3.2.`・`// 6.5.`・`// 7.6.`の見出し・`toggleFloatWindows`の注入のコメント「ツールバーの🧰ボタンと同一経路」・起動時の`displayWiring.syncAll()`の前のコメント・`canvasPalette.render`の前のコメント・`renderCurrentState`・`resizeAndRenderViews`・`resetViewToCenter`のJSDoc）。`// 5.`の`new WindowManager()`は残し、コメントを「`?dev`の確認用ウィンドウだけが対象」に直す。
        *   `DisplayWiring.js`：「要件5」のとおり。
        *   終わりに`js/`・`index.html`で`float-windows-toggle`・`launcher-canvas`・`window-canvas-palette`・`PaletteLauncher`・`paletteLaunchers`・`item-list-panel`のクラスとしての使用（`.item-list-panel`）・`🧰`・`📁`を検索し、残っていないこと（`#item-list-panel`のidの使用は残る）を確かめる。
*   [x] タスク4: 右のパネルの列のDOMの部品（`palette/SidePanelColumn`）
    *   **対象ファイル** :
        *   `./js/palette/SidePanelColumn.js` :（新規）
    *   **作業内容** :
        *   「要件3」の「DOMの部品」のとおり。`measure()`は生の実測値（列の`clientHeight`・境目の`offsetHeight`の配列・各パネルの見出し・パネル・スクロールする部分の`offsetHeight`・`minHeight`の`parseFloat`の結果）を返すだけにし、足し引き・`NaN`の置き換え・開いているかでの出し分けをしない。importなし。先頭に責務定義（3行以内）、クラス・公開メソッド・typedef（`SidePanelColumnOptions`・`SidePanelMeasure`・パネル1つの実測）・非公開のフィールドとメソッドにJSDoc。クラスJSDocに「■ 構成」（列の子の並び・パネルの子・スクロールする部分の印・`is-collapsed`・`is-disabled`）と「■ 高さの決め方」（スクロールする部分の高さだけを書く理由）を書く。
        *   このタスクでは使う側が無い（タスク5で使う）。画面は変わらない。
*   [x] タスク5: 右のパネルの列の配線（`wiring/SidePanelWiring`）と`main.js`・`ItemListWiring`
    *   **対象ファイル** :
        *   `./js/wiring/SidePanelWiring.js` :（新規）
        *   `./js/main.js` :（更新。importの1行と`// 7.18.`のブロック、`// 8.`の`new KeyboardShortcuts({ … })`の`isDragging`の1行とその前のコメントのみ）
        *   `./js/wiring/ItemListWiring.js` :（更新。`ResizeObserver`の購読とそのJSDoc・コメントのみ）
    *   **作業内容** :
        *   「要件3」の「配線」「`main.js`（タスク5）」「`ItemListWiring`（タスク5）」のとおり。`SidePanelWiring`の先頭に責務定義（3行以内）、クラス・コンストラクタ・`relayout`・`isDragging`・非公開のフィールドとメソッド・ドラッグの控えのtypedefにJSDoc（クラスJSDocに公開はコンストラクタ・`relayout()`・`isDragging()`のみと書き、`DragTracker`を`main.js`から注入せず自分で生成する理由を書く）。`SidePanelWiring`は判定・計算を書かず、規則の関数の結果をUI部品へ渡すだけにする（`availableHeight`・`chromeHeight`の差し引きは`resolveAvailableHeight`・`resolveChromeHeight`、境目のドラッグの移動量は`resolveSplitterDrag`へ押した位置と今の位置のyを渡して規則が求める。配線に引き算を書かない）。
        *   「要件4」の「境目のドラッグ中も「ドラッグ中は何もしない」」のとおり、`main.js`の`// 8.`の`isDragging`に`sidePanelWiring.isDragging()`を加える（`isCancelableDrag`は変えない）。`sidePanelWiring`の生成（`// 7.18.`）が`// 8.`より前にあることを確かめる。
        *   終わりに、`SidePanelWiring.js`・`main.js`にpxの数値（寸法）を書いていないことを確かめる。
*   [x] タスク6: 名前を変えない状態・アクションのJSDocの直しと、全体の確かめ
    *   **対象ファイル** :
        *   `./js/core/DisplayState.js` :（更新。JSDoc・コメントのみ）
        *   `./js/core/KeyboardShortcuts.js` :（更新。JSDoc・コメントのみ）
        *   `./_log/res/261130_1314_RES_Phase13-01_Layout_Frame.md` :（4章の記入のみ）
    *   **作業内容** :
        *   `DisplayState.js`：責務定義・typedef`DisplayStateSnapshot`の`floatWindowsVisible`・フィールド・`isFloatWindowsVisible`・`setFloatWindowsVisible`・`toggleFloatWindows`のJSDocの「フロートウィンドウの表示」を「左右のパネル（左のツールバー・右のパネルの列）と`?dev`の確認用ウィンドウの表示（名前は旧来の`floatWindows`のまま）」の趣旨に直す。識別子・値・処理は変えない。
        *   `KeyboardShortcuts.js`：typedef`ShortcutActions`の`toggleFloatWindows`・`startEyedropper`の説明と`isDragging`の説明（「InputTrackerのDragTrackerセッション中、または一覧の行のドラッグ中」に「右のパネルの列の境目のドラッグ中」を足す。`isCancelableDrag`の説明は変えない）、対応表のJSDocの「`SHAPE_TYPES`の並び＝ツールパレットの図形のボタンの並び順」・「Tab（フロートウィンドウをまとめて隠す/出す）」、対応表の`Tab`のエントリの前のコメントを、左のツールバー・左右のパネルの意味に直す。対応表のキー・アクション名・コードは変えない。
        *   全体の確かめ（コードは変えない）：タスク1〜5で変えた・足した`.js`の先頭の責務定義（3行以内）とJSDocの漏れが無いこと、`js/`・`index.html`に`window-tool-palette`・`window-canvas-palette`・`float-windows-toggle`・`launcher-canvas`・`PaletteLauncher`・`paletteLaunchers`が残っていないこと、`SidePanelWiring.js`・`SidePanelColumn.js`・`main.js`に寸法のpxの数値が無いこと、`io/`・`edit/`・`shapes/`・`js/check/`・`CanvasManager.js`・`sprite-check.html`・`WindowManager.js`・`ItemListPanel.js`が変わっていないこと、既存のテストファイルが変わっていないことを確かめ（このリポジトリはタスクごとにコミットするため、作業ツリーの`git diff`にはタスク1〜5の変更が出ない。「変わっていない」ことは、REQのコミット`96051c6`との差分で確かめる。例：`git diff 96051c6 --stat -- js/io js/edit js/shapes js/check js/core/CanvasManager.js sprite-check.html js/core/WindowManager.js js/palette/ItemListPanel.js`が何も出さないこと（パスは計画時に`ls`・`git ls-files`で確かめた置き場所）と、`git diff 96051c6 --name-status -- test`に足したテスト`test/core/SidePanelLayoutRules.test.js`の`A`の1行だけが出ること）、結果を4章に書く（食い違いがあれば直さずに書き、懸念事項へも書く）。`index.html`のCSSコメントの寸法の見積もりが本RESの「画面の各領域の位置と大きさ」の表と食い違っていないかを確かめて書く。`node --test`の全件合格を確かめる。
*   [x] タスク7: 開発資料の反映（`PROJECT_ARCHITECTURE.md`）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
        *   `./index.html` :（更新。CSSコメントの寸法の見積もりの直しのみ。タスク6で食い違いが見つかった場合だけ）
    *   **作業内容** :
        *   本作業の最終固定タスクの1つ目（実装AIによる開発資料の書き換えの明示的な例外）。「開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定」の`PROJECT_ARCHITECTURE.md`の項（1章・3章・4章の表・新しい節32.）と、各タスクで追記された項を反映する。REQの【計画書に必ず含めるべき固定タスク】に挙げられた箇所（1章の構成図・依存方向、3章1.・8.・9.の呼び出し元の名前、15.の「パレットをまとめて隠す/出す」と発注者の決定の📁の規則・🧰の記述、28.の置き場所、ほか「ツールパレット」「キャンバスパレット」「フロートウィンドウ」「ツールバー」を今の画面の意味で書いている箇所）を漏らさない。直した後、`PROJECT_ARCHITECTURE.md`の中を「ツールパレット」「キャンバスパレット」「フロートウィンドウ」「🧰」「📁」「PaletteLauncher」「float-windows-toggle」「launcher-canvas」「右端」で検索し、本作業の後の実際と食い違う記述が残っていないことを確かめる（過去のPhaseの経緯として正しい記述は残してよい。クラス名`CanvasPalette`・`ToolPalette`は名前として残る）。
        *   書き換える前に行末（CRLF／LF）を実測し、保つ。
*   [x] タスク8: 開発資料の反映（`_doc/arch/`のうち構成が大きく変わるもの）
    *   **対象ファイル** :
        *   `./_doc/arch/01_index_html.md` :（更新）
        *   `./_doc/arch/02_main.md` :（更新）
        *   `./_doc/arch/11_WindowManager.md` :（更新）
        *   `./_doc/arch/13_palette.md` :（更新）
        *   `./_doc/arch/36_DisplayWiring.md` :（更新）
        *   `./_doc/arch/71_SidePanelLayoutRules.md` :（新規）
        *   `./_doc/arch/72_SidePanelWiring.md` :（新規）
    *   **作業内容** :
        *   「開発資料の更新予定」の`_doc/arch/`の「構成が大きく変わるもの（タスク8）」の各項と、各タスクで追記された項のうちこれらのファイルに当たるものを反映する。書き換える前に各ファイルの行末を実測し、保つ（新しいファイルはCRLF）。`02_main.md`の`main.js`の行数は`wc -l`で実測して直す。
        *   このタスクでは「語の直しが中心のもの（タスク9）」・`16_test.md`（タスク10）のファイルには触れない。
*   [x] タスク9: 開発資料の反映（`_doc/arch/`のうち語の直しが中心のもの）
    *   **対象ファイル** :
        *   `./_doc/arch/07_KeyboardShortcuts.md` :（更新）
        *   `./_doc/arch/09_DragTracker.md` :（更新）
        *   `./_doc/arch/19_ToolRules.md` :（更新）
        *   `./_doc/arch/20_DisplayState.md` :（更新）
        *   `./_doc/arch/23_RulerRenderer.md` :（更新）
        *   `./_doc/arch/24_CanvasCursorTracker.md` :（更新）
        *   `./_doc/arch/39_ToolIconWiring.md` :（更新）
        *   `./_doc/arch/53_ItemListWiring.md` :（更新）
        *   `./_doc/arch/06_InputTracker.md`・`10_ShapeFactory.md`・`14_edit.md`・`25_ViewFitRules.md`・`31_UnitSnapSettings.md` :（更新。今の画面の意味の語の直しが要る場合のみ）
    *   **作業内容** :
        *   「開発資料の更新予定」の`_doc/arch/`の「語の直しが中心のもの（タスク9）」の各項と、各タスクで追記された項のうちこれらのファイルに当たるものを反映する。書き換える前に各ファイルの行末を実測し、保つ。コードの変わらないモジュールの資料は、画面の名前の直しだけにとどめる。
        *   このタスクでは「構成が大きく変わるもの（タスク8）」・`16_test.md`（タスク10）のファイルには触れない。
*   [x] タスク10: 開発資料の反映（`_doc/arch/16_test.md`）
    *   **対象ファイル** :
        *   `./_doc/arch/16_test.md` :（更新）
    *   **作業内容** :
        *   「開発資料の更新予定」の`_doc/arch/`の「テストの資料（タスク10）」の`16_test.md`の項を反映する（新しいテストファイルの件数・観点、テストできない箇所）。件数は`node --test`の実行結果で数える。書き換える前に行末を実測し、保つ。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 高さの配分の規則（`core/SidePanelLayoutRules`）とテスト
*   **作業内容** :
    *   `js/core/SidePanelLayoutRules.js`を新規作成（typedef2つ・関数9つ・内部`toLength`。状態・DOM・importなし、JSDoc付き）。`test/core/SidePanelLayoutRules.test.js`を新規作成（要件8・9の観点。約49件）。`node --test`は4263件・全件合格（`fail 0`）。両ファイルはCRLF。製品コードの使う側はタスク5。
    *   判断：`resolveSplitterStates`は`open`だけを見るため、`SidePanelState[]`も`SidePanelLayoutInput[]`も受けられる（JSDocに併記）。`resolvePanelHeights`の`headerHeight`・`minHeight`・`requestedHeight`も`toLength`で不正値を0扱いにした（`requestedHeight`の`null`・`NaN`は最小になる）。

### タスク2: 左のツールバー（ツールパレットのフロートウィンドウをなくす）
*   **作業内容** :
    *   `index.html`：`:root`に`--left-toolbar-width: 44px`を足し、`--canvas-area-left`・`--float-window-left`を`body`へ移して`--vertical-ruler-left`を足した。`body.float-windows-hidden`に`--vertical-ruler-left: 0px`を足し、縦の定規・定規の角の`left`を`var(--vertical-ruler-left)`にした。`.left-toolbar`のCSSと`nav#left-toolbar`（`</header>`の直後。ボタン9個を同じid・class・title・並びで移した）を足し、`#window-tool-palette`（DOM・CSS）を消した。`#window-dev-panel`の`left`は`var(--float-window-left)`。関連コメントを直した。
    *   `main.js`：`ToolPalette`のルートを`left-toolbar`にし、コメントの「ツールパレット」を「左のツールバー」に直した（コードは上の1行だけ）。コメントの直しは計9か所（`applyMode`・`selectModeTool`・`selectShapeTool`・`startEyedropper`・`toolActions`のJSDoc、`KeyboardShortcuts`注入部のコメントなど）で、RES 3章に挙げた3か所（`// 7.`・`syncToolPalette`・起動時の`applyMode`の前）より広げた。理由はREQの「古いコメントの直し」の範囲で、語の置き換えのみ。`ToolPalette.js`はJSDoc・コメントのみ。
    *   `node --test`は4263件・全件合格。`js/`・`index.html`で`window-tool-palette`の参照が残っていないことを確認した。

### タスク3: 右のパネルの列（DOM・CSS）と、キャンバスパレットのフロートウィンドウ・🧰・📁・`PaletteLauncher`の削除
*   **作業内容** :
    *   `index.html`：`aside#side-panel-column`（キャンバスの一覧のパネル`section#canvas-list-panel`・境目・図形の一覧のパネル`section#item-list-panel`）を置き、`#window-canvas-palette`（DOM・CSS）と`.item-list-panel`のCSSを消した。中身は一字も変えず移し（`#canvas-list`・`#item-list`のclassに`side-panel-scroll`を足しただけ）、`.side-panel-column`・`.side-panel`・`.side-panel-header`（▾▸の印）・`.side-panel-body`・`.canvas-panel-body`・`.side-panel-splitter`のCSSを足した。`:root`に`--canvas-row-height`・`--canvas-row-gap`・`--canvas-list-initial-rows`・`--item-row-height`を足し、`.canvas-list`（`max-height`をやめ初期5行の`height`・`min-height`1行）・`.canvas-row`・`.item-list`（`min-height`1行）・`.item-row`の高さを変数にした。1行目の🧰・📁のまとまりを消し、CSSコメント（領域の説明・1行目の幅の見積もり約404px・`.toolbar`のメニューバーの行／オプションバーの行・`--item-list-width`・ファイル操作の行の内側223px等）を直した。
    *   `main.js`：`PaletteLauncher`のimport・`paletteLaunchers`・`new PaletteLauncher`を消し、`new CanvasPalette(document.getElementById('canvas-list-panel'), …)`にした。コメント（`// 3.2.`・`// 5.`・`// 6.5.`・`// 7.6.`・`toggleFloatWindows`の注入・`displayWiring.syncAll()`の前・`renderCurrentState`・`resizeAndRenderViews`・`resetViewToCenter`のJSDoc）を直した。`DisplayWiring.js`：🧰のフィールド・`getElementById`・`click`・`.active`の付け外しを消し、責務・JSDoc・コメントを直した（`displayState.onChange`の登録・`body`のクラスの付け外しは残した）。`CanvasPalette.js`はJSDoc（クラス・`@param`）だけルートを`#canvas-list-panel`に直した。`js/palette/PaletteLauncher.js`を削除した（`git rm`）。
    *   `js/`・`index.html`で`float-windows-toggle`・`launcher-canvas`・`window-canvas-palette`・`window-tool-palette`・`PaletteLauncher`・`paletteLaunchers`・🧰・📁・`.item-list-panel`が残っていないことを確認した（`#item-list-panel`のidの使用は`ItemListWiring`・`ItemListPanel`のJSDoc・`index.html`に残る）。`node --test`は4263件・全件合格。`index.html`・`main.js`・`DisplayWiring.js`・`CanvasPalette.js`はCRLFのまま。
    *   判断：`CanvasPalette.js`の`console.warn`の文言（「キャンバスパレットの要素…」）はコードのため直していない。`ItemListPanel.js`のJSDoc（「右端の図形の一覧のパネル」）は対象外のため触れていない。

### タスク4: 右のパネルの列のDOMの部品（`palette/SidePanelColumn`）
*   **作業内容** :
    *   `js/palette/SidePanelColumn.js`を新規作成（importなし・CRLF）。先頭に責務定義（3行以内）、typedef3つ（`SidePanelColumnOptions`・`SidePanelMeasureEntry`・`SidePanelMeasure`）、クラスJSDocに「■ 構成」「■ 高さの決め方」。公開は`getPanelCount()`・`setOpenStates()`・`setSplitterStates()`・`measure()`・`setScrollHeights()`。コンストラクタは`onHeaderClick`・`onSplitterPress`が関数でなければ`Error`、列の構成（子が「パネル・境目・パネル…」の交互・各パネルの見出し・中身・`.side-panel-scroll`）が欠ければ`console.warn`して配線しない（`measure()`は`{ columnHeight: 0, splitterHeights: [], panels: [] }`、`getPanelCount()`は0）。見出しの`click`・境目の`mousedown`は通知のみ（`preventDefault()`なし）。`measure()`は生の実測値だけ（`scrollMinHeight`は`parseFloat`の結果をそのまま）。`setScrollHeights()`は各パネルの`style.flex`を`'none'`にし、数のパネルだけスクロールする部分へ`flex: none`・`height`を書く。
    *   使う側はまだ無い（タスク5）。画面は変わらない。`node --test`は4263件・全件合格（`fail 0`）。

### タスク5: 右のパネルの列の配線（`wiring/SidePanelWiring`）と`main.js`・`ItemListWiring`
*   **作業内容** :
    *   `js/wiring/SidePanelWiring.js`を新規作成（CRLF。importは`DragTracker`・`SidePanelLayoutRules`・`SidePanelColumn`のみ）。公開はコンストラクタ・`relayout()`・`isDragging()`。`DragTracker`は自分で生成（座標は`clientX/clientY`）。見出しの`click`は境目のドラッグ中は何もせず`togglePanelOpen`→`relayout()`、境目の`mousedown`は左ボタン以外・ドラッグ中・不可の境目は何もせず、`preventDefault()`→`relayout()`→控え→`clearSuppressedClick()`→`begin(threshold: 0)`。`onMove`は押した位置のyと`screen.y`をそのまま`resolveSplitterDrag`へ渡し、上下の覚えている高さを置き換えて控えた実測（`#lastMeasure`）で書き直す。配線に引き算・pxの数値は無い。
    *   `main.js`：import1行、`// 7.18.`（`new SidePanelWiring`と`canvasFileOperations.onChange(() => sidePanelWiring.relayout())`）、`// 8.`の`isDragging`に`|| sidePanelWiring.isDragging()`とコメントの追記（`isCancelableDrag`は変えず）。`// 7.18.`は`// 8.`の前で、`sidePanelWiring`は`isDragging`の定義より先に生成される。`ItemListWiring`：`item-list-panel`の要素を変数`panelElement`に受け、`ResizeObserver`が使えるときだけ購読して`#requestSync()`、コンストラクタJSDocに「パネルの大きさの変化」を追記。
    *   `node --test`は4263件・全件合格（`fail 0`）。`main.js`・`ItemListWiring.js`の行末はCRLFのまま。
    *   判断：控えの型は、`resolveSplitterDrag`に要る値（番号・押した位置のy・上下の引き始めの高さと最小の高さ）だけにした。ドラッグ中の書き直しは`relayout()`でなく、最後の実測（`#lastMeasure`、押下時の`relayout()`で更新）を使う`#applyLayout`で行う。

### タスク6: 名前を変えない状態・アクションのJSDocの直しと、全体の確かめ
*   **作業内容** :
    *   `DisplayState.js`：責務定義・`DisplayStateSnapshot`の`floatWindowsVisible`・フィールド・`isFloatWindowsVisible`・`setFloatWindowsVisible`・`toggleFloatWindows`のJSDocを「左右のパネル（左のツールバー・右のパネルの列）と`?dev`の確認用ウィンドウの表示（名前は旧来の`floatWindows`のまま）」の趣旨に直した（JSDoc・コメントのみ）。`KeyboardShortcuts.js`：`ShortcutActions`の`isDragging`（右のパネルの列の境目のドラッグ中を足した。`isCancelableDrag`は変えず）・`toggleFloatWindows`・`startEyedropper`、対応表のJSDoc（左のツールバーの図形のボタン・`Tab`）、`Tab`のエントリの前のコメントを直した（キー・アクション名・コードは変えず）。両ファイルはCRLFのまま。
    *   全体の確かめ（結果）：(1) 新規3ファイル（`SidePanelLayoutRules.js`・`SidePanelColumn.js`・`SidePanelWiring.js`）の先頭の責務定義は3行以内。(2) `js/`・`index.html`に`window-tool-palette`・`window-canvas-palette`・`float-windows-toggle`・`launcher-canvas`・`PaletteLauncher`・`paletteLaunchers`は残っていない。(3) `SidePanelWiring.js`・`SidePanelColumn.js`にpxの数値は無い。`main.js`に当たったのは`// 3.3.`のスナップの単位（1px／グリッド10px）のコメントのみで、寸法ではない。(4) `git diff 96051c6 --stat -- js/io js/edit js/shapes js/check js/core/CanvasManager.js sprite-check.html js/core/WindowManager.js js/palette/ItemListPanel.js`は何も出さなかった。`git diff 96051c6 --name-status -- test`は`A test/core/SidePanelLayoutRules.test.js`の1行のみ。(5) `index.html`のCSSコメントの寸法（左のツールバー1280×800でx 0〜44・y 80〜772、右のパネルの列x 1040〜1280・y 80〜772、`--canvas-area-left`＝44＋20）は本RESの表と食い違いが無かった（タスク7での`index.html`の直しは不要）。(6) `node --test`は4263件・全件合格（`fail 0`）。

### タスク7: 開発資料の反映（`PROJECT_ARCHITECTURE.md`）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`のみ書き換えた（行末はCRLFのまま。書き換えの前後で、行の数とCRLFの数が等しいことを確かめた）。`index.html`のCSSコメントの寸法はタスク6の確かめどおり本RESの表と食い違いが無く、直していない。
    *   1章：構成図の`index.html`の行（左のツールバー・右のパネルの列・`?dev`だけがフロートウィンドウ・`--left-toolbar-width`・`--vertical-ruler-left`・`--canvas-row-height`等・`--canvas-area-left`・`--float-window-left`を`body`へ移したこと・🧰📁を消したこと）、`core/`に`SidePanelLayoutRules.js`、`palette/`の`PaletteLauncher.js`を消し`SidePanelColumn.js`を足し（「自己完結するUI部品をここに追加する」の注記は`SidePanelColumn`の行の末尾へ移した）、`wiring/`に`SidePanelWiring.js`、`DisplayWiring`・`ToolIconWiring`・`ItemListWiring`・`ItemListPanel`・`DisplayState`の行、`test/core/`に`SidePanelLayoutRules.test.js`、「存在しないもの」（フロートウィンドウの保存・制限は`?dev`だけになった旨、パレットの表示→左右のパネルの表示、Phase 13-01でやらないこと）、「フォルダ分割の方針」の`core/`・`palette/`・`wiring/`（`DragTracker`を生成して持つ例外が2つ）、「依存方向」の`wiring/`の項を反映。
    *   3章：同期の経路の前文・1.・2.・3.（`Tab`の意味、`isDragging`に境目のドラッグが加わり`isCancelableDrag`には含めないこと）・8.・9.の本文（呼び出し元の名前はそのまま、「パレット」→キャンバスの一覧のパネル）・13.・14.（1行目約404px）・15.（見出しと`PaletteLauncher`、「左右のパネルをまとめて隠す/出す」の書き直し、`syncFloatWindowVisibility`、`aria-pressed`、`Tab`の扱い、📁の規則を「Phase 13-01で📁をなくした」の経緯に直した、`setFloatWindowsVisible`の呼び出し元なし）・16.（スポイト・待ち受け）・17.（`Tab`の言い方）・18.（ツールの並び）・22.・23.（ツールのボタン・`Tab`の言い方）・28.（見出し・領域の大きさの同期・発注者の決定(1)・ホバー・ふるまいの注意(g)）。新しい節「32. 画面の骨組み（左のツールバー・右のパネルの列）」を足した（用語・領域の位置と大きさ・パネルの構成と足し方・高さの配分の規則・モジュールの分担・境目のドラッグ中のキー・名前を`floatWindows`のまま残した判断・消したもの・やらないこと・確認の状況）。4章の表に`_doc/arch/71_SidePanelLayoutRules.md`・`72_SidePanelWiring.md`の2行を足した（この2ファイルの作成はタスク8）。
    *   確かめ：`PROJECT_ARCHITECTURE.md`を「ツールパレット」「キャンバスパレット」「フロートウィンドウ」「🧰」「📁」「PaletteLauncher」「float-windows-toggle」「launcher-canvas」「パレット」「右端」で検索し、残るのは、過去のPhaseの経緯として正しい記述（Phase 11-02等）、Phase 13-01でなくしたことの説明、クラス名`CanvasPalette`・`ToolPalette`、図形の座標の「右端」だけであることを確かめた。見出し（`##`・`###`）に変化は無く（`git diff`で確認）、`$1`等の置換の跡も無い。
    *   判断：(1) 3章の「確認の状況」にあるPhase 10-03の「定規・パレットの位置」と、3章15.の📁の経緯の文中の「パレット」は、過去のPhaseの記述として残した。(2) 3章28.のホバーの「一覧を隠した」は、更新予定の「パネルをたたんだときは一覧の`mouseleave`」を、見出しを押す操作でカーソルが一覧から出た時点で消える、という形で書いた（実機での確認はテストプレイ）。(3) 1章の`test/core/`の`SidePanelLayoutRules.test.js`は`ShapeFactory.test.js`の次（名前順）に置いた。(4) `SidePanelColumn.js`の行を`palette/`の最後（`└──`）にし、「自己完結するUI部品をここに追加する」の注記をその行の末尾へ移した。

### タスク8: 開発資料の反映（`_doc/arch/`のうち構成が大きく変わるもの）
*   **作業内容** :
    *   `_doc/arch/`の7ファイルだけを書き換えた・作った（`01_index_html.md`・`02_main.md`・`11_WindowManager.md`・`13_palette.md`・`36_DisplayWiring.md`は更新、`71_SidePanelLayoutRules.md`・`72_SidePanelWiring.md`は新規）。行末はCRLFのまま（書き換えの前後で確かめ、新しい2ファイルもCRLF）。`16_test.md`・タスク9のファイル・`PROJECT_ARCHITECTURE.md`・コードには触れていない。
    *   `01_index_html.md`：画面の領域（上端の2行・左のツールバー・右のパネルの列・新しい変数・`--vertical-ruler-left`・`--canvas-area-left`・`--float-window-left`を`body`へ移したこと・重なりの順・`Tab`での左右の追従）、保っているidから🧰📁を消した、表示の切り替えのボタン・ショートカットの表記から🧰を消した、「フロートウィンドウをまとめて隠すCSS」（左右のパネルは`visibility: hidden`・`.float-window`は`?dev`だけ）、読み込み中の覆い、「ツールパレット」→「左のツールバー」、「キャンバスパレット」の2項→キャンバスの一覧のパネルの中身、オプションバー・「オプションバーは2行」の1行目（🧰📁を消して約404px）、「ウィンドウの既定の位置」「フロートウィンドウの`×`ボタン」（`?dev`だけ）、図形の一覧のパネル（列の下のパネル・行の高さの変数・`min-height`・隠し方）、新しい項「右のパネルの列」（構成・CSS・見出しの印・境目・JSが書くもの・1280×800の位置・後からパネルを足す方法）を反映した。
    *   `02_main.md`：行数（`wc -l`で実測して1296行。計画時の実測1304行から8行減）、主な関数の注記、配線ブロック（`// 5.`・`// 6.5.`・`// 7.`・`// 7.6.`・新しい`// 7.18.`・`// 8.`）、注入の一覧（`ToolPalette`・`CanvasPalette`のルート、`PaletteLauncher`の行を消した、`SidePanelWiring`の行、`KeyboardShortcuts`の`isDragging`と`toggleFloatWindows`）、生成順の制約（`SidePanelWiring`の位置）、同一経路の原則・操作モード・起動時の同期・キャンバス管理の表示同期・図形の一覧の配線（`ResizeObserver`・隠す/出すで絵が44px動いて見えること）、新しい項「右のパネルの列の配線」。
    *   `11_WindowManager.md`（対象は`?dev`のウィンドウだけ・管理対象外に左のツールバーと右のパネルの列・`PaletteLauncher`の記述を消した）、`13_palette.md`（`ToolPalette`・`CanvasPalette`・`ItemListPanel`のルート、`PaletteLauncher.js`の項を消した、`SidePanelColumn.js`の項を末尾へ足した、ツールバーの位置づけ・冒頭の🧰）、`36_DisplayWiring.md`（責務・コンストラクタの順序(5)・`syncAll`の順・左右のパネルとの関係・テストプレイの項目から🧰を消した）。
    *   新規`71_SidePanelLayoutRules.md`（用語・公開・実測値からの差し引き・`resolvePanelHeights`の手順・境目と`resolveSplitterDrag`が押した位置と今の位置のyから移動量を求めること・使う側・置き場所の理由・テスト49件）、`72_SidePanelWiring.md`（持つ値・コンストラクタ・`relayout()`・見出しと境目の扱い・公開の`isDragging()`と`// 8.`の`KeyboardShortcuts`の`isDragging`への照会（`isCancelableDrag`には含めない）・`DragTracker`を自分で生成する理由・import・使う側・置き場所の理由・テスト）。
    *   確かめ：書き換えたファイルに`$1`等の置換の跡・見出しの変化は無い（`git diff`で確認。資料は箇条書きの行で、見出し行は無い）。5ファイルを「ツールパレット」「キャンバスパレット」「フロートウィンドウ」「🧰」「📁」「PaletteLauncher」「window-tool-palette」「window-canvas-palette」で検索し、残るのは、過去のPhaseの経緯として正しい記述、Phase 13-01でなくしたことの説明、クラス名`CanvasPalette`・`ToolPalette`・`DisplayState`の`floatWindows`の名前だけであることを確かめた（`02_main.md`の3行目＝行数の履歴は過去のPhaseの記述として残した）。
    *   判断：(1) `01_index_html.md`の長い箇条書き（「画面の領域」等）は、行ごと書き直さず、今の画面の意味の文だけを置き換えた（過去のPhaseの経緯の文は残した）。(2) 「右のパネルの列」の項は、`index.html`の実際のCSSの宣言（`.side-panel-header`の地・文字・印、`.side-panel-splitter`の罫線、`z-index`）と照らして書いた。(3) 3章32.（`PROJECT_ARCHITECTURE.md`）に「詳細は`_doc/arch/`」の誘導が無いが、4章の表に71・72を足してあるため、`01_index_html.md`・`72_SidePanelWiring.md`から3章32.を指して相互に探せる形にした。

### タスク9: 開発資料の反映（`_doc/arch/`のうち語の直しが中心のもの）
*   **作業内容** :
    *   `_doc/arch/`の13ファイルだけを書き換えた（`06_InputTracker.md`・`07_KeyboardShortcuts.md`・`09_DragTracker.md`・`10_ShapeFactory.md`・`14_edit.md`・`19_ToolRules.md`・`20_DisplayState.md`・`23_RulerRenderer.md`・`24_CanvasCursorTracker.md`・`25_ViewFitRules.md`・`31_UnitSnapSettings.md`・`39_ToolIconWiring.md`・`53_ItemListWiring.md`）。行末はCRLFに保つ。ただし書き換えの手段で`07_KeyboardShortcuts.md`・`10_ShapeFactory.md`・`20_DisplayState.md`・`23_RulerRenderer.md`・`24_CanvasCursorTracker.md`・`25_ViewFitRules.md`・`31_UnitSnapSettings.md`・`39_ToolIconWiring.md`・`53_ItemListWiring.md`の9ファイルがLFになっていたため、監査の指摘を受けてCRLFに戻した（13ファイルとも、行数とCRの数が等しく、`git ls-files --eol`で`w/crlf`であることを確かめた）。タスク8のファイル・`16_test.md`・`PROJECT_ARCHITECTURE.md`・コードには触れていない。
    *   `07`：`Tab`の意味（アクション名は`toggleFloatWindows`のまま）、注入の`isDragging`に境目のドラッグが加わったこと（`isCancelableDrag`には含めない）。`09`：使う側に`SidePanelWiring`（クライアント座標・閾値0。使う側が3つ）。`19`：並び＝左のツールバー。`20`：`floatWindowsVisible`の意味・`PaletteLauncher`への注入と🧰を消した（`setFloatWindowsVisible`は呼び出し元なし）。`23`：左右のパネルの出し入れで横の定規の幅・縦の定規の左端が動く。`24`：左のツールバー・右のパネルの列・`?dev`のウィンドウの上へ出ると`mouseleave`。`39`：左のツールバー。`53`：右のパネルの列の下のパネルになったこと・`ResizeObserver`の購読・`isDragging`に境目を含めないこと・ツールパレット→左のツールバー。`06`・`10`・`14`・`25`・`31`：画面の名前の直しだけ（ツールパレット→左のツールバー、キャンバスパレット→キャンバスの一覧のパネル、`25`のフロートウィンドウ→左右のパネルと`?dev`、`31`の📁はPhase 13-01でなくした旨）。
    *   確かめ：13ファイルを「ツールパレット」「キャンバスパレット」「フロートウィンドウ」「🧰」「📁」「PaletteLauncher」で検索した。残るのは、過去のPhaseの経緯として正しい記述・Phase 13-01でなくしたことの説明・`floatWindowsVisible`等の名前・クラス名`ToolPalette`・`CanvasPalette`だけ。`git diff`で、見出し行（`#`）の変化・`$1`等の置換の跡が無いことを確認（資料は箇条書きの行で見出し行は無い）。
    *   判断：`14_edit.md`の3章9.関連の「パレットの『出力（作業ファイル）』」は、なくした過去の機能の経緯として残した。`10_ShapeFactory.md`の`ToolPalette`の警告はクラス名なので残した。

### タスク10: 開発資料の反映（`_doc/arch/16_test.md`）
*   **作業内容** :
    *   `_doc/arch/16_test.md`だけを書き換えた（4項目を追記。既存の行は1行も変えていない。`git diff`は5行の追加のみ）。書き換え前後とも行末はCRLF（356行・CR 356個・`git ls-files --eol`で`w/crlf`）。
    *   追記：「Phase 13-01の新設分」（`test/core/SidePanelLayoutRules.test.js`の49件・10 suites。関数ごとの件数と観点）、「書き換えた既存のテスト」（無し）、「テストできない箇所」（`palette/SidePanelColumn`・`wiring/SidePanelWiring`・`ItemListWiring`の`ResizeObserver`・`index.html`のCSS・`main.js`の配線）、「件数」。位置は「Interrupt `261129_1347`の件数」の行と「やらないと決めたこと」の間。
    *   件数は`node --test`の実行結果：tests 4263 / suites 709 / pass 4263 / fail 0（作業前の資料の記載は4214 / 699。差は49・10で新しいテストファイルの分と一致。テストファイルは177 → 178）。
    *   ツールパレット等の語：`16_test.md`の残りの出現（50・60・228・256行目）は過去のPhaseの経緯として正しい記述（その時点のテストできない箇所）なので直していない。

## 5. 懸念事項・要確認ポイント
1. **隠す/出すで絵が44px左右へ動いて見える**：キャンバスの左上が44px動くが、ビュー変換の値に触れない（今の`resizeAndRenderViews`の追従のまま。REQ要件6）ため、絵はキャンバスの左上からの位置を保ち、画面の上では44px動く（右端の出し入れでは今も絵は動かない）。止めるにはビュー変換を44px動かす補正が要り、本サブフェイズでは行わない（「存在しないもの」に書く）。テストプレイで違和感があれば次のサブフェイズ以降で決める。
2. **図形の一覧をたたむと一覧のスクロール位置が先頭へ戻ることがある**：たたんだパネルの中身は`display: none`のため、開き直すとスクロール位置が0になるブラウザがある（`Tab`で隠すときは`visibility: hidden`のため保たれる）。開き直した後の同期は選択が変わっていないためスクロールしない。REQに定めが無いため、この扱いで計画した。
3. **キャンバスの一覧の行の高さを34pxに固定する**：5行・1行の高さをCSSの変数だけで決めるため。今の行（約33px）とほぼ同じ見た目。知らせの欄が出ている間は、キャンバスの一覧の部分が知らせの分だけ縮む（パネルの高さは保つ。足りないときは最小の高さまでパネルが伸び、図形の一覧が縮む）。
4. **名前を`floatWindows`のまま残す**（要件4の「名前を変えない判断」）：意味は左のツールバー・右のパネルの列・`?dev`のウィンドウの表示。JSDoc・資料に明記する。名前を直すなら単発の作業で、`DisplayState.test.js`の確かめる名前と一緒に直す。
5. **境目のドラッグ中のほかの入力**：境目のドラッグは`main.js`の`// 8.`で`KeyboardShortcuts`の`isDragging`に含める（要件4の「境目のドラッグ中も「ドラッグ中は何もしない」」）。このため境目のドラッグ中（押下から離すまで）は、`Tab`を含むショートカットのキーが実行されない（`KeyboardShortcuts`の手順5。ドラッグ中に`Tab`で列が隠れることは無い）。`Ctrl`なしのキー（`Tab`を含む）は`preventDefault()`もされないため、ブラウザの標準の動作（`Tab`ならフォーカスの移動）が起きる。`Ctrl`付きのキーは実行せず`preventDefault()`だけ行う（今のキャンバス・一覧の行のドラッグ中と同じ）。`isCancelableDrag`には含めないため、`Esc`でも境目のドラッグは中断しない（離すと終わる）。入力欄にフォーカスがあるときの`Tab`（`KeyboardShortcuts`の手順2で先に除かれる）は、ドラッグ中かによらず今までどおりフォーカスの移動。`ItemListWiring`へ注入している`isDragging`（`inputTracker.isDragging()`）には加えない（一覧の行の押下・行のドラッグの開始の判定は変えない。境目のドラッグ中は左ボタンを押したままのため、その間に一覧の行を押すのはほかのボタンになり、通常の操作では起こりにくい）。ドラッグ中にキャンバスの上でほかのボタン（中ボタン等）を押したときの取り合いも止めない（行のドラッグの`window`のcaptureの`mousedown`の抑止のような仕組みは足さない）。通常の操作では起こりにくい。
6. **`scrollbar`の幅**：キャンバスの一覧・図形の一覧に縦のスクロールバーが出ると、行の幅がその分狭くなる（今と同じ）。
7. **起動時の測り方**：覚えている高さの初期値は、`SidePanelWiring`の生成時（`// 7.18.`。`canvasLibrary.start()`の前）のCSSだけの高さ。このとき知らせの欄は出ていない（`index.html`で`hidden`）。起動の後に知らせが出た場合は、パネルの高さは保ったまま一覧の部分が縮む（懸念3）。
8. 計画時の見積もり（ボタン約33px・見出しの文字等）は実際のフォントで数px違うことがある。表の「約」の値は目安で、正は実測（JSは実測で配分する）。
9. （タスク3）目視確認を推奨：キャンバスの一覧のパネル（見出し24px＋余白8px＋ボタン3段＋5行の一覧）と図形の一覧のパネルが縦に並び、図形の一覧のパネルが残りを使うこと、キャンバスの行の高さ34px（`.canvas-row > .tool-btn`の`height: 100%`）の見た目、`?dev`のウィンドウが左のツールバー・右の列に重ならないこと。この時点では見出し・境目は何も起きない（タスク4・5で配線）。`.side-panel-header`の`cursor: pointer`・境目の`ns-resize`は先に付いている。

*   タスク5：`SidePanelWiring`・境目のドラッグ・折りたたみ・`ResizeObserver`はブラウザの実機でのみ確かめられる（テスト対象外）。目視推奨：起動直後の配分（キャンバス5行・図形が残り）、見出しで折りたたむ・開き直すと配分が戻る、境目のドラッグ（両方開いているときだけ。最小の高さで止まる）、ウィンドウの高さを変えたときの追従、知らせの欄が出たときの高さ、境目のドラッグ中の`Tab`が働かないこと。`relayout()`は実測した`measure()`を控え、ドラッグ中は実測し直さない。
*   タスク4：`SidePanelColumn`がグローバルを使うのは`measure()`の`getComputedStyle`だけ（テスト対象外。判定・計算は規則のファイル）。構成の検査は、列の子の数が偶数なら配線しない・並びの種類が違えば配線しない、とした（RESの「交互・先頭と末尾がパネル」の文面どおり）。実ブラウザでの`measure()`の値は目視・タスク5以降の動作で確認する。
*   タスク2：`index.html`の`#window-canvas-palette`のCSSコメント1箇所（「ツールパレット（x 28〜74）」）は、計画どおりタスク3で消えるため残した。`ToolPalette`のクラス名・`syncToolPalette`等の名前は変えていない。左のツールバーの見た目（ボタンの中央寄せ・区切り・Tab時の隠れ方・縦の定規の左寄せ）は目視確認を推奨。
*   タスク7：`PROJECT_ARCHITECTURE.md`の3章32.は本RESの内容の要約で、詳細（`SidePanelLayoutRules`の関数ごとの契約・`SidePanelColumn`の公開メソッド・`main.js`の配線の位置・`index.html`のCSSのクラス）はタスク8の`_doc/arch/71`・`72`・`13_palette.md`・`01_index_html.md`・`02_main.md`へ書く（1章・3章32.に「詳細は`_doc/arch/`」とは書いていないが、4章の表に2行を足した）。3章28.のホバーの記述（パネルをたたんだときの消え方）は実機の確認が無い推測を含むため、目視（見出しを押してたたむ→開き直すと行にホバーの強調が残らないこと）を推奨。資料を今後直すとき、「`?dev`のウィンドウ」と「`floatWindows`の名前」は、名前を直す単発の作業が入るまで資料中の「名前は旧来の`floatWindows`のまま」の注記と一緒に保つこと。

*   タスク10：`16_test.md`の過去のPhaseの記述に残る「ツールパレット」「`PaletteLauncher`の規則（隠している間の📁）」等は、当時の事実として残した。新しい追記の「テストできない箇所」は`SidePanelWiring`・`SidePanelColumn`のソース（RESの記述）に基づく列挙で、ブラウザの実機の確認は無い。

### テストプレイの確認項目（発注者がブラウザで確かめる手順）
0. **準備**：画面を開き、`Ctrl`+`F5`（強制再読み込み）で最新の状態にする。キャンバスを6つ以上作り（5行を超えたときのスクロールを確かめるため）、図形をいくつか描く（フォルダを1つ作り、図形の一覧が10行以上になるようにするとよい）。
1. **並び**：上端に今のツールバーの2行（1行目は取り消し/やり直しから始まり、🧰・📁は無い）、左端にツールのボタンが縦一列（選択・頂点の選択・キャンバス移動・スポイト、区切りの線、直線・曲線・弧・矩形・円）、右端に上から「キャンバス」「図形」の見出しのパネル、下端にステータスバーが出ている。フロートウィンドウは無い（`?dev`なし）。縦の定規・横の定規・キャンバスは左のツールバーの右から始まり、右のパネルの列の左で終わる。
2. **左のツールバー**：ボタンを押すとツールが切り替わり、押し込みが移る。`V`・`A`・`H`・`I`・`1`〜`5`でも切り替わり、押し込みが追従する。ボタンの上でドラッグしてもツールバーは動かない（見出しが無い）。選択・頂点の選択のボタンの絵がつぶれず出ている。
3. **キャンバスの一覧**：キャンバスの行を押すと切り替わる。✎で名前の変更、🗑で削除（確認の小窓が出る）、「＋ 新規作成」・「出力（JS）」・「開く」・「インポート」が今までどおり働く。キャンバスが6つ以上あると、キャンバスの一覧の部分だけが縦にスクロールし、新規作成・出力（JS）・開く・インポートのボタンは見えたまま。×は無い。（注意：本アプリで出力したJS以外のファイルを「インポート」で選ぶと、一覧の下に赤い知らせが出る。このときもボタンと知らせが見えたままで、一覧の部分が縮む）
4. **高さの配分**：初期はキャンバスの一覧にキャンバスの行がちょうど5行見える高さで、残りが図形の一覧。境目（2つのパネルの間の細い帯）にカーソルを置くと上下の矢印になり、ドラッグすると配分が変わる（ドラッグ中に文字が選択されない）。上へ動かしても、キャンバスの一覧のパネルは見出し・ボタンの段・キャンバスの行1つより小さくならず、下へ動かしても、図形の一覧のパネルは見出し・図形の行1つ・下端のボタンの帯より小さくならない。ドラッグしたままマウスをブラウザの窓の外へ出して離し、戻ってマウスを動かしても境目が付いてこない（ドラッグが終わっている）。境目をドラッグしている間（マウスのボタンを押したまま）に`Tab`を押しても左右のパネルは隠れず、`V`・`1`等のツールのキーでもツールは切り替わらない（ドラッグ中はキーを受け付けない。`Esc`を押してもドラッグは続き、離すと終わる）。（注意：ドラッグ中の`Tab`では、ブラウザのフォーカスの移動が起きてボタン等に枠が出ることがある）ブラウザの窓の高さを縮めると、まず図形の一覧が縮み、図形の一覧が最小になってからキャンバスの一覧が縮む。窓の高さを戻すと、キャンバスの一覧は元の高さに戻る。図形の一覧を広げたとき、新しく見えた行のサムネイルも描かれる。
5. **折りたたみ**：見出し（「キャンバス」「図形」）を押すと、そのパネルが見出しだけになり、もう一方が残りの高さを使う。見出しの印は開いている間`▾`、たたんでいる間`▸`。もう一度押すと開き、たたむ前の配分に戻る。両方たためる（見出しが2つ上に並ぶ）。片方でもたたんでいる間は境目のカーソルが矢印にならず、ドラッグしても何も起きない。ページを開き直す（`F5`）と、初期の配分（5行）・両方開いた状態に戻る。キャンバスを切り替えても配分・折りたたみは変わらない。
6. **`Tab`**：キャンバスをクリックした後（何にもフォーカスが無い）や、左のツールバーのボタンを押した直後に`Tab`を押すと、左のツールバーと右のパネルの列が隠れ、キャンバスの領域が左右に広がる（縦の定規が画面の左端に寄る。上端の2行・定規・ステータスバーは残る）。絵はキャンバスの左上からの位置を保つため、画面の上では左へ44px動いて見える（懸念事項1）。もう一度押すと元に戻り、高さの配分・折りたたみ・図形の一覧のスクロール位置も隠す前のまま。オプションバーの数値の欄（位置・大きさ・角度・太さ）・図形の一覧の名前の欄・色の欄・「角」のチェックボックスにフォーカスがあるときの`Tab`はフォーカスの移動になり、隠れない。`Shift`+`Tab`はいつもフォーカスの移動。隠している間もツールのキーは働く。境目のドラッグ中・キャンバスのドラッグ中・図形の一覧の行のドラッグ中の`Tab`では隠れない（確認項目4）。
7. **キャンバスの領域**：⛶で図形全体がキャンバスの領域（左のツールバー・縦の定規・右のパネルの列を除いた所）の中央に収まる。`Ctrl`+`0`・🎯で原点がその中央に来る。キーボードでの拡大縮小（`Ctrl`+`+`/`-`）の中心もその中央。定規の目盛り・カーソル位置の赤い印・ステータスバーの座標が、パネルを出しているとき・隠しているときの両方でカーソルの位置と合っている。キャンバスの左端（縦の定規との境）・右端（右のパネルの列との境）の近くでも、クリックした位置に図形が描ける。
8. **`?dev`**：URLに`?dev`を付けて開くと、確認用ウィンドウがキャンバスの領域の左上から少し空けた所（左のツールバーに重ならない）に出る。見出しをドラッグで動かせ、×で閉じ、`Tab`で左右のパネルと一緒に隠れる・出る。
9. **ほかが今までどおり**：図形の一覧の操作（行の選択・`Ctrl`/`Shift`のクリック・並べ替えのドラッグ・名前の変更・目と鍵・フォルダの三角・フォルダを作るボタン・複合パスのボタン）、オプションバーの欄、取り消し/やり直し（ボタンとキー）、表示の切り替え（`Z`・`X`・`C`・ステータスバーのボタン）、スナップ（🧲・単位）が今までどおり働く。ステータスバーの中身・並び・高さは変わっていない。
10. **狭い画面**：ブラウザの窓を幅1280pxにしても、キャンバスの領域が幅976px（1280−左のツールバー44−縦の定規20−右のパネルの列240）残り、描ける。上端の2行は今までどおり（1行目の右側が空いた）。
*   タスク9：`07`・`53`・`09`に書いた境目のドラッグまわりの記述（`isDragging`に含める範囲、`ItemListWiring`の`isDragging`には含めないこと）は`js/main.js`の1069行目と`js/wiring/ItemListWiring.js`の`ResizeObserver`を見て書いた。`53`の冒頭は1行に追記したため長い。`06_InputTracker.md`のほかの「ドラッグ中」等の記述は今の画面の意味に当たらないため触れていない。
*   タスク8：`_doc/arch/`の「右のパネルの列」（`01_index_html.md`）・`71`・`72`・`13_palette.md`の`SidePanelColumn`の項は、実コード（`js/core/SidePanelLayoutRules.js`・`js/palette/SidePanelColumn.js`・`js/wiring/SidePanelWiring.js`・`index.html`のCSS）と照らして書いた。寸法の「約」の値（1280×800の位置・最小の高さ）はRESの見積もりのままで実測ではない（正は実測）。`02_main.md`の行数1296行は`wc -l`の実測（計画時の実測1304行から8行減。Phase 12-04完了時の記載1305行は過去の記述として残した）。作業の途中で`36_DisplayWiring.md`の行末がLFに変わっていたのに気づき、CRLFへ戻した（原因は未確認）。今後この資料を直すときは、書き換えの前後で行末を確かめること。語の直しが残るもの（タスク9のファイル）には、`53_ItemListWiring.md`の冒頭「右端の図形の一覧」・`39_ToolIconWiring.md`等がある（このタスクでは触れていない）。
