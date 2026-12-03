# RES: 作業計画・作業レポート (Phase 13-04) : 配色
* 参照元REQ: `./_log/req/261203_2214_REQ_Phase13-04_Color_Scheme.md`

## 1. 作業目的
画面の配色を、Photopeaの標準の暗い灰色の配色に合わせる。並び・寸法・働きは変えない（メニューのプルダウンの寸法だけは要件6のとおり見直す）。
* 色の値は`index.html`の`<style>`の中の「配色の定義」（色だけを持つ`:root`のカスタムプロパティのブロック）1か所に置き、`index.html`のCSSの色はすべてその名前を`var()`で使う。例外はデータURIのSVGの中の色（値を書き、すぐ上のコメントにどの名前と同じ値かを書く）だけ。
* 定規の目盛り・数字・カーソル位置の印の色も配色の定義から決まる。`main.js`が起動時に`getComputedStyle(document.documentElement)`で3つの名前を読み、`core/RulerRenderer`の生成時の値として渡す。`RulerRenderer`は色の値を持たず、DOM・CSSを読まない。
* キャンバスの中（`CanvasManager`の背景の白/黒・グリッド・選択の枠・頂点の印）・スプライトの絵・図形・作業データ・書き出し・確認用ページは変えない。配色にテストは置かない（`RulerRenderer`のテストは無いので、テストは変わらない）。最後に開発資料へ反映する。

## 2. アーキテクチャ設計

### 配色の定義の一覧（REQ手順2。要件1・2・3・5）
置き場所：`index.html`の`<style>`の中、今の寸法の`:root { … }`（`--toolbar-height`などを持つブロック）の**直後に、色だけを持つ2つ目の`:root { … }`を新しく置く**。`body`ではなく`:root`に置くのは、`body`のクラスで上書きする色が無く、`main.js`が`document.documentElement`から読むため。今の`--frame-background-color`（寸法の`:root`の中にある）は消して、下の`--color-frame-background`に置き換える。

決まり（ブロックの直前のCSSのコメントに書く。タスク1）：
* 色の唯一の定義箇所。`index.html`のCSSの色と、定規の目盛り・数字・カーソル位置の印の色は、すべてここの名前を`var()`で使い、値（`#…`・`rgba(…)`）を直接書かない。`transparent`・`currentColor`・`inherit`は色の値として扱わない（直接書いてよい）。
* 値は1つの値につき1回だけ書く。同じ値を別の役割で使うときは、役割の名前を足して`var()`で既にある名前を指す（下の表の「値」欄が`var(…)`の行）。
* 色を変えるときは、ここの値だけを直す。色を足すときは、ここに役割の名前（`--color-`で始める）を足し、使う側で`var()`で使う。
* 定規の3色（`--color-ruler-tick`・`--color-ruler-label`・`--color-ruler-cursor-mark`）は`main.js`が起動時に1回読んで`core/RulerRenderer`へ渡す（名前を変えるときは`main.js`も直す。配色の切り替えは無いので読み直さない）。
* 例外：データURIのSVGの中の色はカスタムプロパティを使えないため値を書き、すぐ上のコメントに「`--color-…`と同じ値」と書く（ここの値を変えたらそこも直す）。キャンバスの中の色（`core/CanvasManager`）とスプライトの絵（`asset/sprite/`）は対象外。
* `color-scheme: dark`はブラウザ標準の部品（スクロールバー・チェックボックス・色の欄の外枠）を暗い配色で描かせるため、`accent-color`はチェックボックスの印を強調の青にするため、このブロックに置く。

| 名前 | 値 | 使う所 | 決めた理由（要件2の表に無いもの） |
| --- | --- | --- | --- |
| `--color-frame-background` | `#474747` | 上端の2行・左のツールバー・右のパネルの列（中身）・ステータスバー・定規・定規の角の地、`?dev`の確認用ウィンドウの地 | （要件2） |
| `--color-divider` | `#252525` | 領域の境目（上端の2行の下・ステータスバーの上・左のツールバーの右・右のパネルの列の左の線、パネルどうしの境目（`.side-panel-splitter`の線と地）、`?dev`のウィンドウの枠）、`body`の地 | （要件2）。`body`の地は見える所が無いが、万一の隙間が境目と同じに見えるように |
| `--color-text` | `#d5d5d5` | 文字（`body`・ステータスバー・パネルの見出し・ボタン・入力欄・`?dev`のウィンドウ・読み込み中の覆い） | （要件2） |
| `--color-text-muted` | `#999999` | うすい文字（単位と見出しの添え字`.option-unit`・▾▸・閉じる×）、受け継いだ値の点線、そろっていないボタンの破線の枠、基準点のボタンの枠 | （要件2） |
| `--color-hover-background` | `#5d5d5d` | ボタンにカーソルを当てたとき・押し込みのボタンの地、基準点のボタンにカーソルを当てたときの地、メニューの名前のカーソル・開いている名前の地 | （要件2・5） |
| `--color-accent` | `#3482f6` | 押し込みの印（左のツールバーは左端の幅3pxの帯、ほかのボタンは枠）、入力欄のフォーカスの枠、一覧の描き込む先の線・帯・ドラッグの線・中へ入れる枠・閉じたフォルダの印の破線、基準点の押し込み（地と枠）、チェックボックス（`accent-color`） | （要件2） |
| `--color-input-background` | `#363636` | 入力欄・選ぶ欄の地、基準点のボタンの地 | （要件2） |
| `--color-input-border` | `#4f4f4f` | 入力欄・選ぶ欄の枠 | （要件2） |
| `--color-selected-row-background` | `#353535` | 図形の一覧の選んだ行の地 | （要件2） |
| `--color-panel-header-background` | `#3c3c3c` | パネルの見出し・`?dev`のウィンドウの見出しの地 | 見出しを中身（`#474747`）と見分けるため。境目（`#252525`）と見分けられるよう、その間の明るさ |
| `--color-separator` | `#333333` | 領域の中の区切り（オプションバーのまとまりの間・ステータスバーのまとまりの間・左のツールバーのまとまりの間・図形の一覧の行の下・一覧の下端の帯の上・パネルの見出しの下・`?dev`の見出しの下） | 地（`#474747`）の上で見え、領域の境目（`#252525`）より弱く見せて、まとまり・行の区切りと領域の境目を見分けるため |
| `--color-pressed-hover-background` | `#6a6a6a` | 押し込みのボタン・押し込みの基準点のボタンにカーソルを当てたときの地 | 押し込み（`#5d5d5d`＋青）のままカーソルを当てたことを、押し込みだけのときと見分けるため。`#5d5d5d`より一段明るい |
| `--color-row-weak-highlight-background` | `#3f3f3f` | 選ばれたフォルダの中の行（`.selected-in-group`）・描き込む先の行（`.insert-target`。青の帯と併せる）の地 | 選んだ行（`#353535`）より浅く、地（`#474747`）より濃くして、選んだ行・ふつうの行の両方と見分けるため（今の`#eef4ff`が`#dbe9ff`より浅いのと同じ関係） |
| `--color-drop-inside-background` | `rgba(52, 130, 246, 0.35)` | フォルダの中へ入れるときの行の地（`.drop-inside`。青の枠と併せる） | 選んだ行・浅い強調の行と見分けるため、強調の青（`#3482f6`）を半透明にした |
| `--color-notice-text` | `#ff8080` | キャンバスの一覧のパネルの知らせの文字（`.canvas-notice`。`#canvas-notice`・`#canvas-file-notice`） | 今の赤`#b00020`は暗い地で読めないため。知らせを文字の色（`#d5d5d5`）と見分ける赤のまま、地（`#474747`）の上で読める明るさにした |
| `--color-loading-cover-background` | `rgba(0, 0, 0, 0.4)` | 読み込み中の覆いの地 | 暗い配色に合わせ、覆いの文字（`--color-text`）を読ませるため（今の白の半透明は暗い配色で浮く）。下のキャンバスが透けて見える濃さ |
| `--color-shadow` | `rgba(0, 0, 0, 0.5)` | メニューのプルダウン・`?dev`のウィンドウの影 | 暗い地の上で影が見える濃さ（今の`0.2`・`0.1`は暗い地で見えない）。2か所で同じ値を使う |
| `--color-sprite-icon-backing` | `var(--color-text-muted)` | 「選択」「頂点の選択」のボタンの中の`<canvas>`（20×20）の地 | 黒の塗りの矢印（選択）と白の塗り・黒の線の矢印（頂点の選択）の両方が見える中間の明るさ。絵は変えずに地で見せる（要件4） |
| `--color-red` | `#e00000` | （下の2つの名前が指す値。今の値のまま） | 今の定規のカーソル位置の印と色の欄の斜線の赤（要件1・要件2の「今の赤のまま」） |
| `--color-ruler-cursor-mark` | `var(--color-red)` | 定規のカーソル位置の印（`main.js`が読む） | 今の赤のまま |
| `--color-color-note-slash` | `var(--color-red)` | 色の欄の「色を表示できない」表示の赤の斜線 | 色の欄の見本は変えない（今の値のまま） |
| `--color-color-note-background` | `#c8c8c8` | 色の欄の「色を表示できない」表示の灰色の地 | 同上（今の値のまま） |
| `--color-ruler-tick` | `var(--color-text-muted)` | 定規の目盛りの線（`main.js`が読む） | 暗い地に明るい灰色（要件2）。数字より弱く見せる |
| `--color-ruler-label` | `var(--color-text)` | 定規の数字（`main.js`が読む） | 暗い地に明るい灰色（要件2）。読めるよう文字の色 |
| `--color-thumbnail-background` | `#b0b0b0` | 図形の一覧のサムネイルの地 | 今の値のまま（小さなキャンバスの見本で、図形の色を見せる地。ページの配色に合わせない） |
| `--color-folder-icon` | `#e8b94a` | フォルダの絵 | アイコンの絵は変えない（今の値のまま） |
| `--color-compound-folder-icon` | `#5b9bd5` | 複合パスのフォルダの絵 | 同上 |
| `--color-white` | `#ffffff` | （下の2つの名前が指す値） | — |
| `--color-folder-hole` | `var(--color-white)` | 複合パスのフォルダの絵の穴 | 同上（今の値のまま） |
| `--color-menu-background` | `var(--color-white)` | メニューのプルダウンの地 | （要件5） |
| `--color-menu-text` | `#000000` | メニューの項目の名前・✓ | （要件5） |
| `--color-menu-key-text` | `#4d4d4d` | メニューの項目のキー | （要件5） |
| `--color-menu-hover-background` | `#bee6ff` | メニューのカーソルを当てた項目の地 | （要件5） |
| `--color-menu-disabled-text` | `#a0a0a0` | 押せない項目の名前・✓ | （要件5） |
| `--color-menu-disabled-key-text` | `#b8b8b8` | 押せない項目のキー | （要件5） |
| `--color-menu-separator` | `#bebebe` | メニューの区切りの線 | （要件5） |

### `index.html`の今の色の値 → 置き換え先の対応表（REQ手順2）
行番号は計画時の`index.html`（1156行）。「→」の先は置き換え後の値。`transparent`は値ではない（決まりのとおり）。

| 行 | セレクタ・プロパティ | 今の値 | 置き換え先 | タスク |
| --- | --- | --- | --- | --- |
| 30 | `:root` `--frame-background-color` | `#f0f0f0` | 消す（色の定義の`--color-frame-background`へ。使う所76・433・444・724の`var(--frame-background-color)`を`var(--color-frame-background)`へ） | 1 |
| 53 | `body` `background-color` | `#f9f9f9` | `var(--color-divider)`（あわせて`color: var(--color-text)`を足す） | 1 |
| 77 | `.side-panel-column` `border-left` | `#ccc` | `var(--color-divider)` | 1 |
| 104 | `.side-panel-header` `border-bottom` | `#ccc` | `var(--color-separator)` | 1 |
| 105 | `.side-panel-header` `background-color` | `#e4e4e4` | `var(--color-panel-header-background)` | 1 |
| 108 | `.side-panel-header` `color` | `#333` | `var(--color-text)` | 1 |
| 116 | `.side-panel-header::before` `color` | `#555` | `var(--color-text-muted)` | 1 |
| 141・142 | `.side-panel-splitter` `border-top`・`border-bottom` | `#ccc` | `var(--color-divider)` | 1 |
| 143 | `.side-panel-splitter` `background-color` | `#e4e4e4` | `var(--color-divider)` | 1 |
| 160 | `.item-list-footer` `border-top` | `#ccc` | `var(--color-separator)` | 1 |
| 185 | `.item-list-compound[aria-pressed="true"]` `background-color` | `#dbe9ff` | `var(--color-hover-background)` | 3 |
| 186 | 同 `border-color` | `#6699ff` | `var(--color-accent)` | 3 |
| 201 | `.item-row` `border-bottom` | `#e0e0e0` | `var(--color-separator)` | 5 |
| 205 | `.item-row.selected` `background-color` | `#dbe9ff` | `var(--color-selected-row-background)` | 5 |
| 209 | `.item-row.selected-in-group` `background-color` | `#eef4ff` | `var(--color-row-weak-highlight-background)` | 5 |
| 213 | `.item-row.has-hidden-mark` `outline` | `#1a73e8` | `var(--color-accent)` | 5 |
| 225 | `.item-row-toggle` `color` | `#555` | `var(--color-text-muted)` | 5 |
| 236・246 | `.item-row-folder-icon`・`::before` `background-color` | `#e8b94a` | `var(--color-folder-icon)` | 5 |
| 250・253 | `.item-row-folder-icon.is-compound`・`::before` `background-color` | `#5b9bd5` | `var(--color-compound-folder-icon)` | 5 |
| 264 | `.item-row-folder-icon.is-compound::after` `background-color` | `#fff` | `var(--color-folder-hole)` | 5 |
| 267 | `.item-row.insert-target` `background-color` | `#eef4ff` | `var(--color-row-weak-highlight-background)` | 5 |
| 268 | 同 `box-shadow` | `#1a73e8` | `var(--color-accent)` | 5 |
| 280 | `.item-row.drop-before::before`・`.drop-after::after` `background-color` | `#1a73e8` | `var(--color-accent)` | 5 |
| 297 | 描き込む先の線 `border-top` | `#1a73e8` | `var(--color-accent)` | 5 |
| 308 | `.item-row.drop-inside` `background-color` | `#b9d4ff` | `var(--color-drop-inside-background)` | 5 |
| 309 | 同 `outline` | `#1a73e8` | `var(--color-accent)` | 5 |
| 315 | `.item-row-thumbnail` `background-color` | `#b0b0b0` | `var(--color-thumbnail-background)` | 5 |
| 360・365・369・374 | 目・鍵のデータURIのSVG（各2か所、計8か所） | `%23444` | `%23d5d5d5`（例外。すぐ上のコメントに「`--color-text`と同じ値」と書く） | 5 |
| 394 | `.item-row-state.is-inherited::after` `border-bottom` | `#888` | `var(--color-text-muted)` | 5 |
| 472 | `.toolbar` `border-bottom` | `#ccc` | `var(--color-divider)` | 1 |
| 503 | `.toolbar-group`の区切り `border-left` | `#ccc` | `var(--color-separator)` | 1 |
| 521 | `.menu-name:hover` `background-color` | `#eee` | `var(--color-hover-background)` | 4 |
| 524 | `.menu-name.active` `background-color` | `#dbe9ff` | `var(--color-hover-background)` | 4 |
| 525 | 同 `border-color` | `#6699ff` | 行を消す（枠は`.menu-name`の`transparent`のまま） | 4 |
| 537 | `.menu-dropdown` `background-color` | `#fff` | `var(--color-menu-background)` | 4 |
| 538 | 同 `border` | `#ccc` | `border: none;`（要件5の枠なし） | 4 |
| 539 | 同 `box-shadow` | `rgba(0, 0, 0, 0.2)` | `0 2px 8px var(--color-shadow)` | 4 |
| 557 | `.menu-item:hover:not(:disabled)` `background-color` | `#dbe9ff` | `var(--color-menu-hover-background)` | 4 |
| 574 | `.menu-item-key` `color` | `#888` | `var(--color-menu-key-text)` | 4 |
| 579 | `.menu-separator` `background-color` | `#ddd` | `var(--color-menu-separator)` | 4 |
| 599 | `.status-bar` `border-top` | `#ccc` | `var(--color-divider)` | 1 |
| 602 | `.status-bar` `color` | `#333` | `var(--color-text)` | 1 |
| 635 | `.status-bar-group`の区切り `border-left` | `#ccc` | `var(--color-separator)` | 1 |
| 659 | `.float-window` `background-color` | `#ffffff` | `var(--color-frame-background)` | 1 |
| 660 | 同 `border` | `#ccc` | `var(--color-divider)` | 1 |
| 661 | 同 `box-shadow` | `rgba(0,0,0,0.1)` | `-2px 0 6px var(--color-shadow)` | 1 |
| 677 | `.window-header` `border-bottom` | `#ddd` | `var(--color-separator)` | 1 |
| 680 | 同 `color` | `#333` | `var(--color-text)` | 1 |
| 681 | 同 `background-color` | `#f0f0f0` | `var(--color-panel-header-background)` | 1 |
| 692 | `.window-close-btn` `color` | `#666` | `var(--color-text-muted)` | 1 |
| 697 | `.window-close-btn:hover` `color` | `#333` | `var(--color-text)` | 1 |
| 721 | `.left-toolbar` `border-right` | `#ccc` | `var(--color-divider)` | 1 |
| 739 | `.tool-palette-group`の区切り `border-top` | `#ddd` | `var(--color-separator)` | 1 |
| 746 | `.tool-btn` `border` | `#ccc` | `1px solid transparent`（太さは変えない） | 3 |
| 748 | `.tool-btn` `background-color` | `#fafafa` | `transparent` | 3 |
| 754 | `.tool-btn:hover:not(:disabled)` `background-color` | `#eee` | `var(--color-hover-background)` | 3 |
| 762 | `.tool-btn.active, .tool-btn[aria-pressed="true"]` `background-color` | `#dbe9ff` | `var(--color-hover-background)` | 3 |
| 763 | 同 `border-color` | `#6699ff` | `var(--color-accent)` | 3 |
| 769 | `.tool-btn[aria-pressed="mixed"]` `border-color` | `#666` | `var(--color-text-muted)` | 3 |
| 807 | `.canvas-name-display` `color` | `#333` | `var(--color-text)` | 1 |
| 848 | `.canvas-row.current .canvas-row-open` `background-color` | `#dbe9ff` | `var(--color-hover-background)` | 3 |
| 849 | 同 `border-color` | `#6699ff` | `var(--color-accent)` | 3 |
| 857 | `.canvas-notice` `color` | `#b00020` | `var(--color-notice-text)` | 1 |
| 869 | `.canvas-loading-cover` `background-color` | `rgba(255, 255, 255, 0.6)` | `var(--color-loading-cover-background)` | 1 |
| 872 | 同 `color` | `#666` | `var(--color-text)` | 1 |
| 902・903 | 色の欄の斜線（`linear-gradient`の中の2か所） | `#e00000` | `var(--color-color-note-slash)` | 3 |
| 904 | 色の欄の灰色の地 | `#c8c8c8` | `var(--color-color-note-background)` | 3 |
| 931 | `.option-reference-btn` `border` | `#999` | `var(--color-text-muted)` | 3 |
| 933 | 同 `background-color` | `#fff` | `var(--color-input-background)` | 3 |
| 937 | `.option-reference-btn[aria-pressed="true"]` `background-color` | `#6699ff` | `var(--color-accent)` | 3 |
| 938 | 同 `border-color` | `#3366cc` | `var(--color-accent)` | 3 |
| 947 | `.option-unit` `color` | `#666` | `var(--color-text-muted)` | 1 |
| 992 | `#dev-result` `color` | `#333` | `var(--color-text)` | 1 |

`core/RulerRenderer.js`の定数`TICK_COLOR`（`#888888`）・`LABEL_COLOR`（`#444444`）・`CURSOR_MARK_COLOR`（`#e00000`）は消し、生成時に受け取る色（`--color-ruler-tick`・`--color-ruler-label`・`--color-ruler-cursor-mark`）へ置き換える（タスク2）。

### 用語（全タスク共通）
* **配色の定義**：上の一覧の、色だけを持つ2つ目の`:root { … }`（タスク1で足す）。
* **ボタンの状態**：ふつう（地・枠とも`transparent`）／カーソルを当てたとき（地`--color-hover-background`）／押し込み（地`--color-hover-background`＋強調の青の印）／押し込みにカーソルを当てたとき（地`--color-pressed-hover-background`＋強調の青の印）／押せないとき（今のまま`opacity: 0.4`、カーソルで地を変えない）。この5つの状態は、オプションバーの基準点の3×3のボタン（`.option-reference-btn`。`.tool-btn`ではなく、押し込みは`aria-pressed="true"`で示す）にも当てはまる。ただし基準点のボタンだけは、ふつうの見た目が地`--color-input-background`・枠`--color-text-muted`（10×10の小さなマスとして見せるため透明にしない）で、押し込みの印が下の「強調の青の印」の別の形（地と枠を強調の青で塗る）になる。カーソルを当てたとき・押し込みにカーソルを当てたときの地は、ほかのボタンと同じ名前を使う（「要件2・3・4」の「基準点の3×3のボタン」）。
* **強調の青の印**：左のツールバーのボタンは`box-shadow: inset 3px 0 0 var(--color-accent)`（左端の幅3pxの帯。枠は`transparent`）、それ以外のボタン（オプションバー（基準点のボタンを除く）・ステータスバー・キャンバスの一覧・`?dev`・複合パスのボタン）は枠（1px）を`var(--color-accent)`にする。基準点の3×3のボタンは、地と枠（1px）をどちらも`var(--color-accent)`にする（10×10のマスでは枠1pxだけでは見えにくいため。今も地と枠を青にしている）。どれも大きさを変えない。

### 全タスク共通の作業の決まり（各タスクの実行AIは必ず守る）
1. 各タスクの「対象ファイル」に挙げたファイル以外は変えない。特に`js/core/CanvasManager.js`・`js/core/ThumbnailRenderer.js`・`js/palette/`・`js/wiring/`・`js/edit/`・`js/io/`・`js/shapes/`・`js/check/`・`asset/`・`sprite-check.html`・`test/`は変えない。
2. 寸法は変えない：`:root`・`body`の寸法のカスタムプロパティ、各ルールの`width`・`height`・`padding`・`margin`・`gap`・`font-size`・`border`の太さ・線の種類（下の例外を除く）。例外は「要件6」のメニューのプルダウン・項目・区切りの寸法（タスク4）と、`.menu-dropdown`の枠を消すこと（タスク4）、ブラウザ標準のボタン・入力欄の`border-style`を`solid`にすること（太さは変えない。タスク3）。
3. 色の値は配色の定義の中だけに書く。タスク1以外で配色の定義に名前を足す・値を変えることが必要になったら、自分で足さずに作業を中断して質問する（一覧は本RESで確定）。
4. タスクの終わりに、リポジトリのルートで`node --test`を実行し、全件合格（`fail 0`）を確かめる（計画時は tests 4464 / suites 728・全件合格。本作業でテストの数は変わらない）。
5. 各タスクの終わりで、`index.html`を開いたときに起動時のエラーにならない状態にする（タスク2は`RulerRenderer`と`main.js`を同じタスクで直す）。
6. コードを直したら、足した・変えた関数・メソッド・typedef・定数のJSDocに漏れが無いことを確かめる。触ったファイルに残る、今回の配色で食い違うコメント（「`.tool-btn.active`と同じ配色」「`.tool-btn:disabled`と同じ薄さ」「背景の白/黒によらず一定」など）は直す。触らないファイルのコメントは直さない。
7. 完了したら本RESの「4. 詳細作業内容」の該当タスクの欄を記入し、「3. タスクリスト」の該当タスクを`[x]`にする。
8. 開発資料の記載に影響が出る点に気づいたら、資料本体は直さず「開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定」の末尾へ追記する。
9. 行末：計画時の実測で、`index.html`・`js/core/RulerRenderer.js`は作業ツリーでLF、`js/main.js`はCRLF。今の行末を保つ（行末だけの書き換えをしない）。

### 要件1: 配色の定義は1か所（タスク1・2・6）
* **CSS**：上の「配色の定義の一覧」のとおり。タスク1で一覧のすべての名前を一度に足す（後のタスクで使う名前も含む。使われる前の名前があっても表示は変わらない）。各名前の行末に、使う所の短いコメント（`/* … */`）を付ける。
* **定規の色の受け渡し**（タスク2）：
    * `RulerRenderer`のコンストラクタを`constructor(horizontalCanvas, verticalCanvas, colors)`にする。typedef`RulerColors`（`{tick: string, label: string, cursorMark: string}`。それぞれCanvasの`strokeStyle`・`fillStyle`に渡すCSSの色の文字列）を足す。
    * 要素が無いときは今のまま`console.warn`して描かない（色は見ない）。要素があるときは`colors`の3つを凍結したオブジェクトとして非公開のフィールド`#colors`に控える。3つのうち文字列でない・空白だけのものがあれば`console.warn`を1回出す（描画は止めない。Canvasは不正な色の代入を無視し、既定の黒のままになる旨をJSDocに書く）。`colors`自体が無い（`undefined`・`null`）・オブジェクトでないときも、`console.warn`を1回出し、例外にしない（3つとも値の無いものとして`#colors`に控え、描画は止めない。Canvasは既定の黒で描く）。**色の値の既定値・予備の値を本ファイルに置かない**。
    * `TICK_COLOR`・`LABEL_COLOR`・`CURSOR_MARK_COLOR`の3つの定数とそのJSDocを消し、`render`・`#drawTicks`の中の参照を`this.#colors.cursorMark`・`.tick`・`.label`にする。`LABEL_FONT`・`MINOR_TICK_LENGTH`・`LABEL_MARGIN`は変えない。
    * クラスのJSDocの「保持するのは2つのCanvas要素・2Dコンテキスト・dprのみ」を「…dprと、生成時に受け取った色（`RulerColors`。描画中に変えない設定）のみ」に直し、「色はDOM・CSSを読まず、呼ぶ側（`main.js`が`index.html`の配色の定義から読む）から受け取る」と書く。コンストラクタのJSDocに`@param {RulerColors} colors`を足す。先頭の責務定義は3行以内のまま、必要なら「色は生成時に受け取る」を足す。
    * `main.js`の`RulerRenderer`を作る行（91行目付近）を、次の形にする（コメントも直す）：
        ```js
        // 定規（横・縦の2本。目盛り・数字・カーソル位置の印の描画のみ。描画に使う値は`renderRulers`が渡す）。
        // 色はindex.htmlの配色の定義（:rootの--color-ruler-*）から起動時に1回だけ読んで渡す（配色の切り替えは無いので読み直さない）
        const rootStyle = getComputedStyle(document.documentElement);
        const rulerRenderer = new RulerRenderer(document.getElementById('ruler-horizontal'), document.getElementById('ruler-vertical'), {
            tick: rootStyle.getPropertyValue('--color-ruler-tick').trim(),
            label: rootStyle.getPropertyValue('--color-ruler-label').trim(),
            cursorMark: rootStyle.getPropertyValue('--color-ruler-cursor-mark').trim()
        });
        ```
        `renderRulers`・`resizeAndRenderViews`・`render`の呼び方は変えない。判定は足さない。
* **データURIのSVG**（タスク5）：目・鍵の4つのSVGの`%23444`（計8か所）を`%23d5d5d5`にし、4つのルールのすぐ上のコメントに「線・塗りの色は`--color-text`と同じ値（データURIの中ではカスタムプロパティを使えないため値を書く）」の趣旨を書く（4つのそれぞれのコメントに足すか、目と鍵の説明のコメント（334行目付近）に1回書く）。

### 要件2・3・4: 各部分の配色と状態（タスク1・3・5）
* **枠（タスク1）**：対応表の「タスク1」の行のとおり。`body`に`color: var(--color-text);`を足す（`.toolbar`・左のツールバー・右のパネルの列の中の文字、図形の一覧の名前が受け継ぐ）。定規の直前のCSSのコメントに「目盛り・数字・カーソル位置の印の色は配色の定義の`--color-ruler-*`（`main.js`が読んで`core/RulerRenderer`へ渡す）」を足す。
* **ボタン（タスク3）**：
    * `.tool-btn`：`color: var(--color-text);`を足し、枠を`1px solid transparent`、地を`transparent`にする。ホバー・押し込み・そろっていないは対応表のとおり。
    * 押し込みにカーソル：`.tool-btn.active:hover:not(:disabled), .tool-btn[aria-pressed="true"]:hover:not(:disabled)`の地を`var(--color-pressed-hover-background)`にするルールを、`.tool-btn.active`のルールの直後に足す。
    * 左のツールバーの押し込み：`.left-toolbar .tool-btn.active { border-color: transparent; box-shadow: inset 3px 0 0 var(--color-accent); }`を、上の押し込みにカーソルのルールの直後に足す（Photopeaと同じ左端の帯）。
    * キャンバスの一覧の開いている行（848行目付近）：対応表のとおりにし、その直後に`.canvas-row.current .canvas-row-open:hover:not(:disabled)`の地を`var(--color-pressed-hover-background)`にするルールを足す。足す理由：開いている行の名前のボタン（`.tool-btn.canvas-row-open`）には`.active`も`aria-pressed`も付かない（`CanvasPalette`が付けるのは行の`.current`だけ）ため、上の`.tool-btn.active:hover:not(:disabled)`の押し込みにカーソルのルールが当たらない。また、押し込みの地を決める`.canvas-row.current .canvas-row-open`（クラス3つ）は、カーソルの地を決める`.tool-btn:hover:not(:disabled)`（クラス1つ・疑似クラス2つ）と詳細度が同じで、後（848行目付近。`.tool-btn:hover`は753行目付近）に書かれているため、カーソルを当てても地が`--color-hover-background`のまま変わらず、押し込みと押し込みにカーソルを見分けられない。足すルール（クラス3つ・疑似クラス2つ）は、この2つのどちらよりも詳細度が高いので、書く位置によらず勝つ（`.canvas-row.current .canvas-row-open`の直後に置き、コメントで理由を書く）。
    * 図形の一覧の下端の2つのボタン（`.item-list-add-group`・`.item-list-compound`。ブラウザ標準のボタン）：両方に`color: var(--color-text); background-color: transparent; border-color: transparent; border-style: solid;`を足す（太さ・余白はブラウザの既定のまま）。`:hover:not(:disabled)`の地を`var(--color-hover-background)`にするルールを足す。`.item-list-compound[aria-pressed="true"]`は対応表のとおりにし、その押し込みにカーソルの地を`var(--color-pressed-hover-background)`にするルールを足す。
    * 「選択」「頂点の選択」のスプライトの矢印（要件4）：`.icon-btn canvas`のルール（787行目付近）に`background-color: var(--color-sprite-icon-backing); border-radius: 2px;`を足し、コメントに「`<canvas>`は`#tool-select`・`#tool-vertex`だけ（`wiring/ToolIconWiring`が入れる）。黒の矢印・白の矢印が暗い地でも見えるよう地を敷く（絵は変えない）」を足す。`ToolIconWiring.js`とスプライトは変えない。
    * 基準点の3×3のボタン（`.option-reference-btn`。926〜943行目付近）：ふつう・押し込みの色は対応表のとおり（ふつうは地`--color-input-background`・枠`--color-text-muted`、押し込み（`[aria-pressed="true"]`）は地・枠とも`--color-accent`）。押せないときは今の`opacity: 0.4`・`cursor: default`のまま。今はこのボタンに`:hover`のルールが無いため、次の2つのルールを`.option-reference-btn[aria-pressed="true"]`のルールの直後（`.option-reference-btn:disabled`の前）に足し、コメントを付ける（寸法・枠の太さは変えない。地の色だけを変える）：
        * `.option-reference-btn:hover:not(:disabled) { background-color: var(--color-hover-background); }`（カーソルを当てたとき。枠は`--color-text-muted`のまま）
        * `.option-reference-btn[aria-pressed="true"]:hover:not(:disabled) { background-color: var(--color-pressed-hover-background); }`（押し込みにカーソルを当てたとき。枠は押し込みのルールの`--color-accent`のまま残るので、カーソルを当てただけのとき（枠`--color-text-muted`）と見分けられる）
        * 詳細度は、押し込みにカーソル（クラス1つ・属性1つ・疑似クラス2つ）＞カーソル（クラス1つ・疑似クラス2つ）＞押し込み（クラス1つ・属性1つ）なので、書く順によらずこの順に勝つ。`:not(:disabled)`により、押せないときはカーソルで地を変えない。
        * 使う名前（`--color-hover-background`・`--color-pressed-hover-background`）は配色の定義に既にあり、名前は足さない。
* **入力欄・ブラウザ標準の部品（タスク3）**：
    * 色の欄の「色を表示できない」表示の3か所を対応表のとおりにする（見た目は今と同じ値）。
    * 新しいルール（`.option-color-frame`の直前など、入力欄のルールの近くに置き、コメントを付ける）：`input[type="number"], input[type="text"], textarea, select { color: var(--color-text); background-color: var(--color-input-background); border-color: var(--color-input-border); border-style: solid; }`（枠の太さ・余白はブラウザの既定のまま変えない）。`input[type="number"]:focus, input[type="text"]:focus, textarea:focus, select:focus { border-color: var(--color-accent); outline: none; }`（フォーカスを強調の青の枠で示す。大きさは変わらない）。色の欄（`input[type="color"]`）・チェックボックスには当てない（色の欄の見本は変えない）。
    * スクロールバー・チェックボックス・色の欄の外枠は、配色の定義の`color-scheme: dark`と`accent-color: var(--color-accent)`で暗い配色にする（タスク1で足す。タスク3で見え方を確かめる）。
* **一覧の行（タスク5）**：対応表の「タスク5」の行のとおり。うすさ（`opacity`）の値は変えない。

### 要件5・6: メニュー（タスク4）
* `.menu-name`：`color: var(--color-text);`を足す。ホバー・開いている名前は対応表のとおり（地`--color-hover-background`、開いている名前の枠の色は消す。`font-weight: bold`は今のまま）。直前のコメントの「開いている名前（.active）は.tool-btn.activeと同じ配色」を「カーソルを当てた名前・開いている名前は地`--color-hover-background`（強調の青の印は付けない）」の趣旨に直す。
* `.menu-dropdown`：`min-width: 190px;`・`padding: 0;`・`border: none;`・地`var(--color-menu-background)`・影`0 2px 8px var(--color-shadow)`。`position`・`top`・`display`・`flex-direction`は変えない（出る位置は変えない）。幅は中身に合わせて広がる（今の`position: fixed`の縮み合わせのまま）。
* `.menu-item`：`box-sizing: border-box; height: 32px; padding: 0 14px 0 0; gap: 0; font-size: 13px; color: var(--color-menu-text);`。ホバーは対応表のとおり（`:not(:disabled)`のまま）。`.menu-item:disabled`は`opacity: 0.4`を消して`color: var(--color-menu-disabled-text);`にし（`cursor: default`は残す）、`.menu-item:disabled .menu-item-key { color: var(--color-menu-disabled-key-text); }`を足す。
* `.menu-item-check`：幅`24px`（名前の左の余白24pxの中に✓を出す。中央寄せのまま）。✓の有る項目と無い項目で名前の左端がそろう（✓の欄は空でも幅を持つ）。
* `.menu-item-key`：`margin-left: 32px;`（名前とキーの間。キーの長い項目でも詰まらない）、色は対応表のとおり。
* `.menu-separator`：`height: 1px; margin: 3px 0 4px;`（線と上下の余白で計8px）、色は対応表のとおり。
* 直前のコメントを直す：項目のコメントの「押せない状態は.tool-btn:disabledと同じ薄さでホバーの色を変えない」を「押せない状態はうすさではなく色（名前`--color-menu-disabled-text`・キー`--color-menu-disabled-key-text`）で示し、ホバーの地を変えない」の趣旨に、寸法（項目の高さ32px・名前の左の余白24px（✓の欄）・キーの右の余白14px・区切り計8px・上下の端の余白なし・最小の幅190px）をコメントに書く。`MenuBar.js`は変えない（クラス名・要素の作りはそのまま使える）。
* 1行目の幅の見積もりのコメント（958行目付近）は、メニューの名前の寸法を変えないので直さない。

### 要件7: 変えないこと
* キャンバスの中の色（`CanvasManager`）・`#editor-canvas`のCSS（背景を付けない）・寸法・並び・働き・キー・テストは変えない。`window.confirm`・ファイルを選ぶ小窓は対象外。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./index.html`（`<style>`の配色）、`./js/core/`（定規の描画）、`./js/main.js`（定規の色の受け渡し）
*   **関連する論理クラス**:
    *   `index.html`：配色の定義（新しい2つ目の`:root`）と、`<style>`の各ルールの色
    *   `js/core/RulerRenderer.js`：`RulerRenderer`（コンストラクタに`colors`を足す）・typedef`RulerColors`（新規）
    *   `js/main.js`：`RulerRenderer`の生成（91行目付近）
    *   確かめるだけ（変えない）：`js/palette/MenuBar.js`（メニューの要素とクラス）、`js/wiring/ToolIconWiring.js`（矢印の`<canvas>`）、`js/palette/ItemListPanel.js`・`CanvasPalette.js`・`ToolPalette.js`・`UnitSnapGroup.js`・`ViewToggleGroup.js`・`SidePanelColumn.js`（付け外しするクラス：`active`・`current`・`selected`・`selected-in-group`・`insert-target`・`has-hidden-mark`・`insert-line-before/after`・`drop-before/after/inside`・`dragging`・`item-hidden`・`is-off`・`is-on`・`is-inherited`・`is-compound`・`is-collapsed`・`is-disabled`・`row-dragging`）

### 参照する責務
*   **層の地図**（`PROJECT_ARCHITECTURE.md` 1章）：
    *   `core/`：状態を持たないレンダラーなど。`core/`は`io/`・`edit/`・`palette/`・`wiring/`・`asset/`をimportしない。`RulerRenderer`は`core/GridSpacingRules`・`core/RulerTickRules`だけをimportする（本作業でimportを足さない）。
    *   `main.js`：エディタ本体の入口。`core/`・`palette/`・`wiring/`・`edit/`などをimportする。判定ロジックを持たない（先頭の責務定義：各モジュールのインスタンス化・依存の注入・イベントバインドと、既存モジュールのAPIを決められた順に呼ぶ連携）。CSSの値を読んで部品へ渡すのは注入の一部。
    *   `palette/`・`wiring/`：本作業では変えない（クラスの付け外しを確かめるだけ）。
    *   `test/`：`RulerRenderer`のテストは無い。テストのためにソースを変えない。DOM・Canvasに依存する描画・配線の見た目は`node --test`で確かめられず、発注者のテストプレイで確かめる。
*   **責務の持ち主**（2章）：
    *   画面の配置の値（領域の寸法・幅・高さ） → `index.html`の`:root`・`body`のカスタムプロパティだけ（本作業で寸法の値を変えない。色の`--frame-background-color`は寸法の`:root`から配色の定義へ移る）。
    *   キャンバス要素の大きさを使う計算の例外に`core/RulerRenderer.js`の`resize`がある（変えない）。
*   **ソースの引き方**（3章）：アイコンの絵（`asset/sprite/`）：`select-arrow.js`は黒の塗り・線なし、`vertex-arrow.js`は白の塗り・黒の線（Photoshopと同じ色の約束）。絵は差し替えない。
*   **各ファイルの先頭の責務定義**：
    *   `core/RulerRenderer.js`：定規（横・縦の2本）の`<canvas>`への純粋な描画（目盛り・数字・カーソル位置の印）のみを担う。ビュー変換値・カーソル位置は引数で受け取り、状態は保持しない。
    *   `index.html`：画面（マークアップと内包のスタイル）を持つHTML。処理はここに書かず、末尾の`js/main.js`が持つ。スタイルは`<style>`に内包する。ボタンのアイコンはそのボタンの中身の1か所だけに書く（例外：`#tool-select`・`#tool-vertex`は`wiring/ToolIconWiring`が`<canvas>`を入れる）。
    *   `palette/MenuBar.js`：メニューバーのDOMの生成と開閉・項目の状態の表示。位置・寸法は`index.html`のCSSで決め、本クラスは書かない。
    *   `wiring/ToolIconWiring.js`：「選択」「頂点の選択」のボタンへスプライトJSを描いた`<canvas>`（20×20）を入れる配線。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   2章「責務の持ち主」に1行足す：「画面の配色（色の値） → `index.html` の配色の定義（色だけを持つ `:root` のカスタムプロパティ）だけ（定規の色は `js/main.js` がそこから読んで `js/core/RulerRenderer.js` へ渡す。例外：データURIのSVGの中の色（同じ値を書き、どの名前と同じかをコメントに書く）・キャンバスの中の色（`js/core/CanvasManager.js`）・スプライトの絵）」。`index.html`のCSS・`RulerRenderer`のどこにでも色の値を書けてしまい、散らばると配色が食い違うため。
*   3章「複数のファイルに書き足す手順」に足す：「画面の色の追加・変更 → `index.html` の配色の定義の `:root` の直前の CSS のコメント」。

## 3. タスクリスト
※ 各タスクは「2. アーキテクチャ設計」の「全タスク共通の作業の決まり」に従う（JSDocの漏れの確認・本RESの4章の記入と`[x]`・開発資料の更新予定への追記・`node --test`の全件合格・画面が開ける状態）。

*   [x] タスク1: 配色の定義と枠（地・境目・区切り・文字）の置き換え
    *   **対象ファイル** :
        *   `./index.html` :（更新。`<style>`だけ）
    *   **作業内容** :
        *   「配色の定義の一覧」のとおりに、寸法の`:root`の直後へ色だけを持つ2つ目の`:root { … }`を足す（一覧のすべての名前・値・`color-scheme: dark`・`accent-color: var(--color-accent)`。各行に使う所の短いコメント）。その直前のCSSのコメントに「決まり」の6項目（唯一の定義箇所・値は1回だけ・変える/足す手順・定規の3色は`main.js`が読む・データURIのSVGの例外とキャンバスの中・スプライトの対象外・`color-scheme`と`accent-color`の理由）を書く。
        *   寸法の`:root`から`--frame-background-color`とその直前のコメント（29・30行目）を消し、使う所（76・433・444・724行目）を`var(--color-frame-background)`にする。
        *   対応表の「タスク1」の行をすべて置き換え、`body`に`color: var(--color-text);`を足し、定規の直前のCSSのコメントに定規の色の出どころを足す（「要件2・3・4」の「枠」）。
        *   この時点で定規の数字は今の`#444444`のまま暗い地で見えにくいが、起動時のエラーにはならない（タスク2で解消）。ボタン・メニュー・一覧の行は今の明るい色のまま残る（タスク3〜5で解消）。食い違うコメントを直し、本RESの4章を記入する。
*   [x] タスク2: 定規の色の受け渡し（`core/RulerRenderer`・`main.js`）
    *   **対象ファイル** :
        *   `./js/core/RulerRenderer.js` :（更新）
        *   `./js/main.js` :（更新。`RulerRenderer`を作る箇所とそのコメントだけ）
    *   **作業内容** :
        *   「要件1」の「定規の色の受け渡し」のとおりに、typedef`RulerColors`（JSDoc付き）・コンストラクタの第3引数`colors`と`#colors`（`@type`付き）・3つの定数の削除と参照の置き換え・クラスとコンストラクタのJSDocの更新を行う。色が不正なとき・`colors`自体が無いときは`console.warn`を1回出して例外にしない。色の値の既定値を置かない。DOM・CSSを読まない。
        *   `main.js`の`RulerRenderer`の生成を、配色の定義の3つの名前を読んで渡す形にする（コメント付き）。ほかの箇所は変えない。
        *   JSDocの漏れを確かめ、本RESの4章を記入する。
*   [x] タスク3: ボタン・入力欄の配色と状態
    *   **対象ファイル** :
        *   `./index.html` :（更新。`<style>`だけ）
    *   **作業内容** :
        *   対応表の「タスク3」の行をすべて置き換え、「要件2・3・4」の「ボタン」「入力欄・ブラウザ標準の部品」のとおりにルールを足す（押し込みにカーソル・左のツールバーの左端の帯・キャンバスの一覧の開いている行のカーソル・下端の2つのボタン・スプライトの`<canvas>`の地・基準点の3×3のボタンのカーソルと押し込みにカーソル（`.option-reference-btn:hover:not(:disabled)`の地`var(--color-hover-background)`・`.option-reference-btn[aria-pressed="true"]:hover:not(:disabled)`の地`var(--color-pressed-hover-background)`。寸法は変えない）・入力欄とフォーカス）。足したルールにはコメントを付ける。配色の定義に名前は足さない。
        *   `.tool-btn`の直前・`.icon-btn`の直前のコメントのうち、新しい状態の示し方と食い違う所を直す（押し込みは強調の青の印で示す旨を、`.tool-btn.active`の直前にコメントとして書く）。本RESの4章を記入する。
*   [x] タスク4: メニューの配色と寸法
    *   **対象ファイル** :
        *   `./index.html` :（更新。`<style>`だけ）
    *   **作業内容** :
        *   対応表の「タスク4」の行を置き換え、「要件5・6」のとおりにメニューの名前・プルダウン・項目・✓の欄・キー・区切りのCSSと直前のコメントを直す。プルダウンの出る位置（`position: fixed`・`top`・`left`を書かない）とメニューの働き・`MenuBar.js`は変えない。本RESの4章を記入する。
*   [x] タスク5: 図形の一覧・キャンバスの一覧の行の配色とアイコン
    *   **対象ファイル** :
        *   `./index.html` :（更新。`<style>`だけ）
    *   **作業内容** :
        *   対応表の「タスク5」の行をすべて置き換える（選んだ行・浅い強調・描き込む先の帯と線・ドラッグの線・中へ入れる枠・閉じたフォルダの印・▸・フォルダの絵・サムネイルの地・受け継いだ値の点線）。うすさ（`opacity`）の値は変えない。
        *   目・鍵のデータURIのSVGの色を`%23d5d5d5`にし、「要件1」の「データURIのSVG」のとおりにコメントを書く（形は変えない）。本RESの4章を記入する。
*   [x] タスク6: JSDoc・コメントの確かめと全体の確かめ
    *   **対象ファイル** :
        *   タスク1〜5の対象ファイル :（確かめて、漏れ・食い違いがあれば更新）
    *   **作業内容** :
        *   タスク2で足した・変えたtypedef・フィールド・コンストラクタ・クラスのJSDocと先頭の責務定義（3行以内）に漏れが無いことを確かめる。
        *   `index.html`の`<style>`で色の値（`#`の16進・`rgb(`・`rgba(`・`%23`）を検索し、配色の定義の中と目・鍵のデータURIのSVG（コメント付き）以外に残っていないこと、配色の定義の中で同じ値が2回書かれていないことを確かめる。`js/core/RulerRenderer.js`に色の値（`#`の16進）が無いこと、`getComputedStyle`・`document`を使っていないことを確かめる。`--frame-background-color`がリポジトリに残っていないことを確かめる。
        *   寸法のカスタムプロパティと、メニュー以外の`width`・`height`・`padding`・`margin`・`gap`・`font-size`・枠の太さが計画時から変わっていないことを`git diff`で確かめる。
        *   食い違うコメント（`.tool-btn.activeと同じ配色`・`.tool-btn:disabledと同じ薄さ`・`背景の白/黒によらず一定`・`frame-background-color`）が対象ファイルに残っていないことを確かめる（対象ファイル以外で見つかったときは直さず懸念事項に書く）。`node --test`の全件合格を確かめ、本RESの4章を記入する。
*   [x] タスク7: 開発資料の反映（`PROJECT_ARCHITECTURE.md`）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   「開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定」の各項目（各タスクで追記されたものを含む）を確かめ、資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方が変わる所だけ。今の形だけを書き、Phaseの番号・経緯・ファイルの責務・手順の中身は書かない）。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、この最終タスクのみ明示的な例外とする（後続タスクが無く、資料の変更によって他タスクの前提が動く危険が無いため）。本RESの4章を記入する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 配色の定義と枠（地・境目・区切り・文字）の置き換え
*   **作業内容** :
    *   `index.html`の`<style>`のみ変更。寸法の`:root`の直後に色だけの2つ目の`:root`（一覧の全名前・`color-scheme: dark`・`accent-color`・各行コメント）と、その直前に「決まり」6項目のコメントを足した。`--frame-background-color`とそのコメントを消し、4か所の使う所を`--color-frame-background`にした。
    *   対応表の「タスク1」の行をすべて置き換え、`body`に`color: var(--color-text)`を足し、定規の直前のコメントに`--color-ruler-*`の出どころを足した。`node --test`は4464件全件合格（fail 0）。
    *   食い違うコメントで残したもの（タスク3・4・5で直す）：`.menu-item`の「.tool-btn:disabledと同じ薄さ」、「角」のチェックボックスの「.tool-btn:disabledと同じ薄さ」。

### タスク2: 定規の色の受け渡し（`core/RulerRenderer`・`main.js`）
*   **作業内容** :
    *   `RulerRenderer.js`：3定数（`TICK_COLOR`・`LABEL_COLOR`・`CURSOR_MARK_COLOR`）とJSDocを削除。typedef`RulerColors`を追加。コンストラクタを`(horizontalCanvas, verticalCanvas, colors)`にし、非公開フィールド`#colors`（凍結）へ控える。`colors`が無い/オブジェクトでない、または3つのうち文字列でない・空白だけのものがあれば`console.warn`を1回出し、例外にせず描画は止めない。色の既定値は持たない。`render`・`#drawTicks`の参照は`this.#colors.*`へ。クラスJSDoc・先頭の責務定義（3行以内）を更新。
    *   `main.js`：`RulerRenderer`の生成を、`getComputedStyle(document.documentElement)`で`--color-ruler-tick`・`-label`・`-cursor-mark`を読んで渡す形にした（コメント付き）。行末CRLFを保持。
    *   `node --test`は4464件全件合格（fail 0）。

### タスク3: ボタン・入力欄の配色と状態
*   **作業内容** :
    *   `index.html`の`<style>`のみ変更。対応表の「タスク3」の行をすべて置き換え（`.tool-btn`は`color`を足し枠`1px solid transparent`・地`transparent`、ホバー・押し込み・そろっていない、`.canvas-row.current .canvas-row-open`、色の欄の斜線・地、`.option-reference-btn`）。
    *   足したルール（コメント付き）：`.tool-btn.active:hover…`（押し込みにカーソル）、`.left-toolbar .tool-btn.active`（左端の帯）、`.canvas-row.current .canvas-row-open:hover:not(:disabled)`、下端の2つのボタンの共通ルール・ホバー・複合パスの押し込みとそのカーソル、`.icon-btn canvas`の地・`border-radius: 2px`、`.option-reference-btn`のホバーと押し込みにカーソル、入力欄・選ぶ欄とフォーカスのルール（色の欄・チェックボックスには当てない）。配色の定義に名前は足していない。
    *   食い違うコメントを直した：`.canvas-row.current .canvas-row-open`の「.tool-btn.activeと同じ配色」。`node --test`は4464件全件合格（fail 0）。

### タスク4: メニューの配色と寸法
*   **作業内容** :
    *   `index.html`の`<style>`のみ変更。`.menu-name`に`color`を足し、ホバー・開いている名前の地を`--color-hover-background`、開いている名前の`border-color`の行を消した。`.menu-dropdown`は`min-width: 190px`・`padding: 0`・`border: none`・地`--color-menu-background`・影`0 2px 8px var(--color-shadow)`（`position`・`top`・`display`・`flex-direction`は変えず）。
    *   `.menu-item`は`box-sizing: border-box; height: 32px; padding: 0 14px 0 0; gap: 0; color`、ホバーは`--color-menu-hover-background`、`:disabled`は`opacity`を消して`color`にし、`.menu-item:disabled .menu-item-key`を足した。`.menu-item-check`の幅を24px、`.menu-item-key`は`margin-left: 32px`・色`--color-menu-key-text`、`.menu-separator`は`margin: 3px 0 4px`・色`--color-menu-separator`。
    *   メニューバー・項目の直前のコメントを直した（寸法をコメントに記載）。配色の定義に名前は足していない。`MenuBar.js`は変えていない。`node --test`は4464件全件合格（fail 0）。

### タスク5: 図形の一覧・キャンバスの一覧の行の配色とアイコン
*   **作業内容** :
    *   `index.html`の`<style>`のみ変更。対応表の「タスク5」の行をすべて置き換えた（行の区切り・選んだ行・浅い強調・閉じたフォルダの印・▸・フォルダの絵と複合パスの絵・穴・描き込む先の行と帯・ドラッグの線・描き込む先の線・中へ入れる行・サムネイルの地・受け継いだ値の点線）。`opacity`の値は変えていない。
    *   目・鍵の4つのデータURIのSVGの`%23444`（8か所）を`%23d5d5d5`にし、目と鍵の説明のコメント（394行目）に「線・塗りの色は`--color-text`と同じ値（データURIの中ではカスタムプロパティを使えないため値を書く）」の趣旨を1回書いた。配色の定義に名前は足していない。`node --test`は全件合格（fail 0）。

### タスク6: JSDoc・コメントの確かめと全体の確かめ
*   **作業内容** :
    *   確かめだけ行い、ファイルは変えていない（本RESのみ更新）。
    *   `RulerRenderer.js`：先頭の責務定義は3行以内。typedef`RulerColors`・`#colors`（`@type`付き）・コンストラクタの`@param colors`・クラスのJSDocに漏れなし。色の値（`#`の16進）・`getComputedStyle`・`document`は無い。
    *   `index.html`：色の値（`#`の16進・`rgb(`・`rgba(`・`%23`）は、配色の定義の中・決まりのコメント（説明文中の`#…`・`rgba(…)`）・目・鍵のデータURIのSVG（`%23d5d5d5`。394行目のコメントに「`--color-text`と同じ値」を記載）だけ。配色の定義の中で同じ値の重複は無い。`--frame-background-color`はリポジトリ（`_log/`・`_doc/`を除く）に無い。
    *   `git diff`（タスク1〜5）：寸法のカスタムプロパティは変わらず。メニュー以外の`width`・`height`・`padding`・`margin`・`gap`・`font-size`・枠の太さの変更は無い（枠の変更は色・`border-style: solid`・`.tool-btn`の`1px solid transparent`・`.menu-dropdown`の`border: none`・`.icon-btn canvas`の`border-radius: 2px`のみ。いずれも計画どおり）。
    *   食い違うコメントの検索：`.tool-btn.activeと同じ配色`・`背景の白/黒によらず一定`・`frame-background-color`は対象ファイルに無い。`.tool-btn:disabledと同じ薄さ`は「角」のチェックボックスのコメント（1059行目付近）に残るが、`.tool-btn:disabled`は`opacity: 0.4`のままで実際に同じ薄さのため食い違いではなく、直していない。
    *   `node --test`は4464件全件合格（fail 0）。

### タスク7: 開発資料の反映（`PROJECT_ARCHITECTURE.md`）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`のみ変更。2章「責務の持ち主」に「画面の配色（色の値）」の1行を足し（他の行と同じ短い形。例外の列挙と定規の色の受け渡しは重複を避けるため書かず、`index.html`のコメントにだけ残す）、3章「複数のファイルに書き足す手順」に「画面の色の追加・変更 → 配色の定義の`:root`の直前のCSSのコメント」を足した。更新予定は2項目のみで、各タスクからの追記は無かった。`index.html`41行目に該当のコメントがあることを確かめた。経緯・Phase番号は書いていない。

## 5. 懸念事項・要確認ポイント
* **読んだ範囲**：【関係する範囲】のファイルのほか、色のクラスを付け外しする`palette/`の部品を確かめるため`js/palette/`全体をクラス名・`style`で検索し、`CanvasPalette.js`の行の作り（`#createRow`）と`ItemListPanel.js`の名前の欄の作り（`<input type="text">`）を読んだ。RESの書き方を合わせるため、前回の`_log/res/261203_2051_RES_Phase13-03_Option_Bar.md`の一部を読んだ。
* **`getComputedStyle`の読み方**：`--color-ruler-tick`などは`var(--color-text-muted)`を指す名前で、カスタムプロパティの計算値は`var()`が置き換わった値（`#999999`など）として読める前提。タスク2の後、定規の目盛り・数字・印が意図の色で出るかを目視で確かめてほしい。
* **入力欄の枠**：ブラウザ標準の入力欄・ボタンは、地・枠の色を付けるとブラウザ固有の描き方が外れ、既定の枠の太さ（Chromeでは入力欄2px）のまま`solid`で描かれる。大きさは変わらないが、枠が今より太く見えることがある。目視で確かめてほしい（太さを変えると寸法が変わるため、本計画では変えない）。
* **ふつうのボタンの見え方**：ふつうのボタンは地・枠とも透明（Photopeaと同じ平らな見た目）にするため、キャンバスの一覧の名前のボタンや`?dev`の「JSONへ変換」などは、カーソルを当てるまでボタンの縁が見えない。目視で確かめてほしい。
* **計画で決めた色**：見出しの地`#3c3c3c`・区切り`#333333`・浅い強調の行`#3f3f3f`・押し込みにカーソル`#6a6a6a`・知らせの赤`#ff8080`は要件2の表から計画で決めた値で、差が小さいもの（浅い強調の行と地・選んだ行）は画面によって見分けにくいことがある。目視で確かめてほしい。
* **スプライトの矢印の地**：「選択」「頂点の選択」のボタンだけ、中の20×20の`<canvas>`に灰色（`#999999`）の地を敷く（絵は変えない）。ほかのボタンと見た目がそろわない。目視で確かめてほしい。
* **基準点のボタンの押し込みにカーソル**：10×10のマスで、押し込み（地・枠とも青）にカーソルを当てると地が`#6a6a6a`になり、青は枠1pxだけ残る。カーソルを当てただけのとき（地`#5d5d5d`・枠`#999999`）と枠の色で見分ける作りで、配色の定義の既存の名前で足りる（名前は足さない）。小さいため見分けにくいことがある。目視で確かめてほしい。
* **うすさ**：鍵の受け継いだ値（`opacity: .2`）などのうすさの値は変えないため、暗い地では今より見えにくいことがある（形と点線で見分ける作りは今のまま）。
* **スクロールバー**：`color-scheme: dark`でブラウザの暗いスクロールバーにする。色をこちらで決めない（`scrollbar-color`は使わない）ため、ブラウザによって色が違う。
