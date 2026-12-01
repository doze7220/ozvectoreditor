# PROJECT_ARCHITECTURE.md 1章 フォルダ構成図（前半）の行き先の表（タスク2）

* 元の資料: `./PROJECT_ARCHITECTURE.md`
* 表が覆う行の範囲: 18〜118行（1章の見出し・導入・構成図の `index.html`・`js/` の `main.js`・`core/`・`shapes/`・`palette/`）。空行（20行）・コードブロックの囲み線（21行）は載せない。
* 番号は `A1-001` から振った。

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| A1-001 | 18 | 1章の見出し「プロジェクトフォルダ構造」 | 残す:1章 |  |  |  |
| A1-002 | 19「新規にファイルを作成、あるいはログを記録する際」 | 新規にファイルを作成・ログを記録する際はこの構造に準拠する | 残す:1章 |  |  |  |
| A1-003 | 19「各ファイルの責務は4章を正とする。」 | ファイル単位の責務の正を示す一文（書き直した後は「各ファイルの先頭の責務定義を正とし、ここには書かない」に変わる） | 残す:1章 |  |  |  |
| A1-004 | 22 | 構成図のルートフォルダ `/oz-vector-editor/` | 残す:1章 |  |  |  |
| A1-005 | 23「スタイルはCSSファイル分割せず」 | スタイルはCSSファイルに分けず `<style>` タグに内包する | 消す:ソース | `index.html`:11 の `<style>`（コード） |  |  |
| A1-006 | 23「フロートウィンドウとして静的に置くのは」 | フロートウィンドウとして静的に置くのは `?dev` の確認用ウィンドウ `#window-dev-panel` だけ | 消す:ソース | `index.html`:1101（コード。`class="float-window"` の要素はこれだけ） |  |  |
| A1-007 | 23「（Phase 13-01でツールパレット・キャンバスパレットの」 | Phase 13-01でツールパレット・キャンバスパレットのフロートウィンドウをなくした | 消す:経緯 |  |  |  |
| A1-008 | 23「画面の左端に左のツールバー`#left-toolbar`」 | 画面の左端の左のツールバー `#left-toolbar` は固定の縦一列にツールのボタン9個（選択・頂点の選択・キャンバス移動・スポイト💉（仮）と図形5つ）を置き、選択と頂点の選択のボタンの中身はJSが描く `<canvas>` | 消す:ソース | `index.html`:1043-1056（コード）・`index.html`:683（CSSコメント）・`js/wiring/ToolIconWiring.js` 先頭の責務定義 |  |  |
| A1-009 | 23「旧ツールパレットの9個のボタンを同じid・並びで」 | 旧ツールパレットの9個のボタンを同じid・並びで置いた（過去との比較） | 消す:経緯 |  |  |  |
| A1-010 | 23「上端にツールバー（2行。」 | 上端のツールバーは2行。1行目＝メニューバー・スタイル、2行目＝位置・大きさ・変形・整列・分布・角・分割のオプションバー | 消す:ソース | `index.html`:456（CSSコメント）・`index.html`:976-1040（コード） |  |  |
| A1-011 | 23「分割のまとまり`#option-split-group`の「分割」」 | 分割のまとまり `#option-split-group` の「分割」`#option-split-at-vertices`・「区間を消す」`#option-delete-segments` | 消す:ソース | `index.html`:1037-1039（コード）・`js/palette/OptionBarSplitGroup.js` 先頭の責務定義 |  |  |
| A1-012 | 23「はPhase 12-02。3章30.）」 | 分割のまとまりを足したのはPhase 12-02 | 消す:経緯 |  |  |  |
| A1-013 | 23「高さは<style>の:rootの`--toolbar-height`」 | 上端の2行は各行が `--toolbar-height` の半分の高さ | 消す:ソース | `index.html`:12-16（CSSコメント・値はコード） |  |  |
| A1-228 | 23「高さは<style>の:rootの`--toolbar-height`（80px）が唯一」 | 上端の2行の高さは `<style>` の `:root` の `--toolbar-height`（80px）が唯一の定義 | 消す:重なる | A1-031 | PROJECT_ARCHITECTURE.md:23「キャンバスの領域の寸法は」 |  |
| A1-014 | 23「Phase 10-03）・その下（横）」 | 上端の2行の高さの記述にあるPhase 10-03 | 消す:経緯 |  |  |  |
| A1-015 | 23「・その下（横）と左端（縦）に定規（固定）」 | ツールバーの下（横）と左端（縦）に定規を固定で置く | 消す:ソース | `index.html`:426（CSSコメント）・`index.html`:973-975（コード） |  |  |
| A1-016 | 23「下端にステータスバー（固定。」 | 下端にステータスバーを固定で置く。右側に表示の切り替え・スナップのまとまり（`#unit-snap-group`。ON/OFFのボタン🧲（仮）と単位のボタン）・表示倍率のまとまりが並ぶ | 消す:ソース | `index.html`:575（CSSコメント）・`index.html`:1075-1100（コード）・`js/palette/ViewToggleGroup.js`・`js/palette/UnitSnapGroup.js` 先頭の責務定義 |  |  |
| A1-017 | 23「ツールバー・左のツールバー・定規・ステータスバー・右のパネルの列はフロートウィンドウではない」 | ツールバー・左のツールバー・定規・ステータスバー・右のパネルの列はフロートウィンドウではない | 消す:ソース | `index.html`:408・426・683・52（CSSコメント） |  |  |
| A1-018 | 23「右端に右のパネルの列`#side-panel-column`」 | 右端に右のパネルの列 `#side-panel-column`（`WindowManager` の対象外）。上から「キャンバス」のパネル・境目・「図形」のパネルの並びで、見出しの押下でたたみ、境目のドラッグで高さの配分を変える | 消す:ソース | `index.html`:20・52・86・127（CSSコメント）・`index.html`:1058-1071（コード）・`js/core/SidePanelLayoutRules.js` 先頭の責務定義 |  |  |
| A1-229 | 23「幅は`--item-list-width`（240px）が唯一」 | 右のパネルの列の幅は `--item-list-width`（240px）が唯一の定義 | 消す:重なる | A1-031 | PROJECT_ARCHITECTURE.md:23「キャンバスの領域の寸法は」 |  |
| A1-019 | 23「（旧キャンバスパレットの中身）」 | キャンバスのパネルは旧キャンバスパレットの中身（旧称） | 消す:経緯 |  |  |  |
| A1-020 | 23「Phase 13-01。3章32.。上から」 | 右のパネルの列を足したのはPhase 13-01（3章32.への参照） | 消す:経緯 |  |  |  |
| A1-021 | 23「図形の一覧のパネル（`#item-list-panel`。」 | 図形の一覧のパネルは `#item-list-panel` | 消す:ソース | `index.html`:1070（コード）・`js/palette/ItemListPanel.js` 先頭の責務定義 |  |  |
| A1-022 | 23「Phase 11-02。3章28.。Phase 11-04aで、」 | 図形の一覧のパネルを足したのはPhase 11-02（3章28.への参照） | 消す:経緯 |  |  |  |
| A1-023 | 23「パネルを縦の並び（一覧が伸び、下端の`.item-list-footer`」 | 図形の一覧のパネルは縦の並びで、一覧が伸び、下端の `.item-list-footer` に「フォルダを作る」ボタン `#item-list-add-group` | 消す:ソース | `index.html`:146（CSSコメント）・`index.html`:1072（コード） |  |  |
| A1-024 | 23「行のCSSにフォルダの行の見た目」 | 行のCSSにフォルダの行の見た目がある | 消す:ソース | `index.html`:218（CSSコメント） |  |  |
| A1-025 | 23「Phase 11-04aで、パネルを縦の並び」 | Phase 11-04aでパネルを縦の並びにし、フォルダの行の見た目を足した | 消す:経緯 |  |  |  |
| A1-026 | 23「行のドラッグの線の字下げ（`--drop-indent`）」 | 行のドラッグの線の字下げ（`--drop-indent`）・フォルダの中へ入る行の目立たせ（`.drop-inside`）・描き込む先の線（`.insert-line-before`／`.insert-line-after`）のCSS | 消す:ソース | `index.html`:280・297（CSSコメント）・`js/palette/ItemListPanel.js` 先頭のクラスJSDoc（`showDropMark`・`--drop-indent`・`--insert-line-indent`） |  |  |
| A1-027 | 23「Phase 11-04bで、行のドラッグの線の字下げ」 | Phase 11-04bでこれらのCSSを足した | 消す:経緯 |  |  |  |
| A1-028 | 23「すべての行の右端の目と鍵のアイコン（」 | すべての行の右端の目と鍵のアイコン（`.item-row-states`・`.item-row-state`・`.item-row-eye`・`.item-row-lock`）。絵はデータURIのSVG4つで `::before` に描く。`is-off`・`is-on`・`is-inherited`・`item-hidden` のうすさと点線 | 消す:ソース | `index.html`:324-367（CSSコメント）・`js/palette/ItemListPanel.js` 先頭のクラスJSDoc（行の末尾の `.item-row-states`・`data-state-icon`・`item-hidden`） |  |  |
| A1-029 | 23「Phase 11-05で、すべての行の右端の目と鍵」 | Phase 11-05で目と鍵のアイコンのCSSを足した | 消す:経緯 |  |  |  |
| A1-030 | 23「一覧の幅・行の高さは変えていない）」 | 一覧の幅・行の高さは変えていない | 消す:経緯 |  |  |  |
| A1-031 | 23「キャンバスの領域の寸法は<style>のカスタムプロパティが唯一の定義箇所」 | キャンバスの領域の寸法は `<style>` のカスタムプロパティが唯一の定義箇所（画面の配置の値の持ち主） | 残す:2章 | `index.html` の `:root`・`body` のカスタムプロパティ（`--toolbar-height`・`--left-toolbar-width`・`--item-list-width`・`--canvas-area-*` など） | 01_index_html.md:2・01_index_html.md:23・PROJECT_ARCHITECTURE.md:567・PROJECT_ARCHITECTURE.md:23「（80px）が唯一」「幅は`--item-list-width`（240px）が唯一」「`--left-toolbar-width`（左のツールバーの」 |  |
| A1-032 | 23「（幅`--canvas-area-width`は`:root`ではなく`body`の規則で」 | 幅 `--canvas-area-width` は `:root` ではなく `body` の規則で、右端 `--canvas-area-right`（パネルの幅の分）を引く。`:root` に置くと `body.float-windows-hidden` の上書きが届かない | 消す:ソース | `index.html`:35-36・47（CSSコメント）・値は`index.html`:41-42（コード） |  |  |
| A1-033 | 23「Phase 13-01：`--left-toolbar-width`」 | 左のツールバーの幅 `--left-toolbar-width` は `:root`、縦の定規・定規の角の左端 `--vertical-ruler-left`・`--canvas-area-left`・`--float-window-left` は同じ理由で `body` の規則に置く | 消す:ソース | `index.html`:17・35-40（CSSコメントと値。コード） |  |  |
| A1-230 | 23「`--left-toolbar-width`（左のツールバーの」 | 左のツールバーの幅 `--left-toolbar-width`（44px）は唯一の定義 | 消す:重なる | A1-031 | PROJECT_ARCHITECTURE.md:23「キャンバスの領域の寸法は」 |  |
| A1-034 | 23「＝`--canvas-area-left`・`--float-window-left`を`:root`から」 | `--canvas-area-left`・`--float-window-left` を `:root` から `body` へ移した | 消す:経緯 |  |  |  |
| A1-035 | 23「Phase 12-04：一覧の下端`.item-list-footer`の」 | 一覧の下端の「フォルダを作る」ボタンの後ろに複合パスのボタン `#item-list-compound`（押された見た目は `aria-pressed`）があり、複合パスのフォルダの行の絵 `.item-row-folder-icon.is-compound`（丸い穴）のCSSがある | 消す:ソース | `index.html`:165・239（CSSコメント）・`index.html`:1072（コード）・`js/palette/ItemListPanel.js` 先頭のクラスJSDoc（`#item-list-compound`・`is-compound`） | 13_palette.md:89・PROJECT_ARCHITECTURE.md:1027 |  |
| A1-036 | 23「を足した（3章28.・31.）。Phase 13-01：1行目」 | Phase 12-04で複合パスのボタンとCSSを足した（3章28.・31.への参照） | 消す:経緯 |  |  |  |
| A1-037 | 23「Phase 13-01：1行目の🧰`#float-windows-toggle`」 | Phase 13-01で1行目の🧰・📁のまとまりを消した（中身・高さは変えていない） | 消す:経緯 |  |  |  |
| A1-038 | 23「`:root`に`--canvas-row-height`（34px。」 | `:root` に `--canvas-row-height`（34px。キャンバスの一覧の1行の高さ）・`--canvas-row-gap`（4px）・`--canvas-list-initial-rows`（5。初期に見えるキャンバスの行の数）・`--item-row-height`（36px。図形の一覧の1行の高さ）がある | 消す:ソース | `index.html`:29-33（CSSコメントと値。コード） |  |  |
| A1-039 | 23「を足した（3章32.）。1行目の左端」 | Phase 13-01で行の高さなどの変数を `:root` に足した（3章32.への参照） | 消す:経緯 |  |  |  |
| A1-040 | 23「今の値を変数にしただけ」 | `--item-row-height` は今の値を変数にしただけ | 消す:経緯 |  |  |  |
| A1-041 | 23「1行目の左端はメニューバー`nav#menu-bar.toolbar-group.menu-bar`」 | 1行目の左端はメニューバー `nav#menu-bar`。`index.html` には空の `nav` だけを置き、中身は `palette/MenuBar` が作る | 消す:ソース | `index.html`:488（CSSコメント）・`index.html`:979（コード）・`js/palette/MenuBar.js` 先頭の責務定義 |  |  |
| A1-042 | 23「`header#toolbar`の最初の子に覆い`div#menu-backdrop」 | `header#toolbar` の最初の子に覆い `div#menu-backdrop.menu-backdrop`（`hidden`）を置く | 消す:ソース | `index.html`:562（CSSコメント）・`index.html`:976-977（コード） |  |  |
| A1-043 | 23「取り消し・やり直し・削除・結合のボタンと、」 | 取り消し・やり直し・削除・結合のボタンと、キャンバスの一覧のパネルの新規作成・出力（JS）・開く・インポートのボタンは `index.html` に置かない | 移す:先頭 | `index.html` 先頭（HTMLコメントとして新設。`index.html` に先頭の責務定義は無い） |  |  |
| A1-044 | 23「（開く・インポートの非表示の`input type="file"`は」 | 開く・インポートの非表示の `input type="file"` はキャンバスの一覧のパネルにある | 消す:ソース | `index.html`:1062-1063（コード） |  |  |
| A1-045 | 23「メニューのCSSは`.menu-bar`・`.menu-name`」 | メニューのCSSは `.menu-bar`・`.menu-name`・`.menu-dropdown`・`.menu-item`（と子 `.menu-item-check`・`.menu-item-label`・`.menu-item-key`）・`.menu-separator`・`.menu-backdrop`・`.toolbar.is-menu-open`（開いている間だけ上端の2行の `z-index` を1000000に上げる） | 消す:ソース | `index.html`:488-573（CSSコメントとセレクタ・値。コード） |  |  |
| A1-046 | 23「1行目の幅の見積もり（CSSコメント）は約481px」 | 1行目の幅の見積もり（CSSコメント）は約481px | 消す:ソース | `index.html`:934-937（CSSコメント。約481pxは935行） | 01_index_html.md:16・01_index_html.md:19・PROJECT_ARCHITECTURE.md:753 |  |
| A1-047 | 24「sprite-check.html」 | 確認用ページ。`index.html` とは別に開く | 移す:先頭 | `sprite-check.html` 先頭（HTMLコメントとして新設。ファイルの先頭に責務定義が無い） |  |  |
| A1-048 | 24「スタイルは<style>に内包」 | スタイルは `<style>` に内包する | 消す:ソース | `sprite-check.html`:11（コード） |  |  |
| A1-049 | 25 | 構成図の `js/` フォルダ | 残す:1章 |  |  |  |
| A1-050 | 26 | 構成図の `main.js`（説明なし。ファイルの存在） | 消す:ソース | `js/main.js` の存在（コード） |  |  |
| A1-051 | 27 | 構成図の `core/` フォルダ | 残す:1章 |  |  |  |
| A1-052 | 28 | 構成図の `VectorModel.js`（説明なし。ファイルの存在） | 消す:ソース | `js/core/VectorModel.js` の存在（コード） |  |  |
| A1-053 | 29 | 構成図の `CanvasManager.js`（説明なし。ファイルの存在） | 消す:ソース | `js/core/CanvasManager.js` の存在（コード） |  |  |
| A1-054 | 30 | 構成図の `ViewTransform.js`（説明なし。ファイルの存在） | 消す:ソース | `js/core/ViewTransform.js` の存在（コード） |  |  |
| A1-055 | 31 | 構成図の `InputTracker.js`（説明なし。ファイルの存在） | 消す:ソース | `js/core/InputTracker.js` の存在（コード） |  |  |
| A1-056 | 32「入力の状態（InputState）と操作モード（OperationMode）」 | 入力の状態（InputState）と操作モード（OperationMode）の値の定義と、`Esc` で中断できるドラッグの入力状態の一覧 `CANCELABLE_DRAG_STATES`（拡大縮小・回転）。状態なし・importなし。使う側の一覧 | 消す:ソース | `js/core/InputModes.js` 先頭の責務定義・`js/core/InputModes.js` `CANCELABLE_DRAG_STATES` のJSDoc・使う側は各ファイルのimport（コード） | 32_InputModes.md:1・32_InputModes.md:2・07_KeyboardShortcuts.md:17 |  |
| A1-057 | 32「（拡大縮小・回転。Phase 10-02）」 | `CANCELABLE_DRAG_STATES` を足したのはPhase 10-02 | 消す:経緯 |  |  |  |
| A1-058 | 33「フォーカスしている要素がキー（Space・ショートカット）を部品に譲るべきかの規則」 | フォーカスしている要素がキー（Space・ショートカット）を部品に譲るべきかの規則（状態なし。DOMの型は関数の中でだけ参照）。使う側の一覧 | 消す:ソース | `js/core/FocusKeyYieldRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード） |  |  |
| A1-059 | 34「選択モード・頂点の選択モードでマウスを押したときに何を始めるか」 | 選択モード・頂点の選択モードでマウスを押したときに何を始めるかの判定表（状態なし。外枠のハンドルは第3引数、回転の範囲の角は第4引数）。使う側は `InputTracker` | 消す:ソース | `js/core/PressActionRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード） |  |  |
| A1-060 | 35「キャンバスのカーソルの形の規則」 | キャンバスのカーソルの形の規則（状態なし。外枠のハンドルの向きの形は `ScaleHandleRules` の表、回転の範囲・回転中のカーソルは `RotationRules` の表を使う）。使う側は `InputTracker` | 消す:ソース | `js/core/CursorShapeRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード） |  |  |
| A1-061 | 36「当たり分類の規則（状態なし。importは」 | 当たり分類の規則（状態なし。importは `VertexHandleRules`・`CompoundPathRules` のみ）。複合パスの塗られた所の当たり（第8引数 `compoundPaths`）。使う側は `InputTracker` | 消す:ソース | `js/core/PointHitRules.js` 先頭の責務定義・`js/core/PointHitRules.js` `classifyPointHit` のJSDoc（第8引数 `compoundPaths`）・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-062 | 36「Phase 12-04で第8引数`compoundPaths`と」 | Phase 12-04で第8引数 `compoundPaths` と複合パスの塗られた所の当たりを足した（3章31.への参照） | 消す:経緯 |  |  |  |
| A1-063 | 37「図形と頂点の両方のクリック・範囲選択の次の選択の規則と」 | 図形と頂点の両方のクリック・範囲選択の次の選択の規則と、図形の選択の反転の規則（反転は図形のみ）。利用者のクリックの次の選択 `resolveUserClickSelection`（何も選んでいない空いている所のクリックも `clear` にする）。状態なし。使う側の一覧 | 消す:ソース | `js/core/SelectionRules.js` 先頭の責務定義・`js/core/SelectionRules.js` `resolveUserClickSelection`・`invertSelection` のJSDoc・使う側は各ファイルのimport（コード） | 27_SelectionRules.md:2・27_SelectionRules.md:10 |  |
| A1-064 | 37「（Phase 11-03。」 | `resolveUserClickSelection` を足したのはPhase 11-03 | 消す:経緯 |  |  |  |
| A1-065 | 38「移動方向（横・縦・斜め45°）の限定の規則」 | 移動方向（横・縦・斜め45°）の限定の規則（状態なし）。使う側は `InputTracker` | 消す:ソース | `js/core/MoveDirectionRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード） |  |  |
| A1-066 | 39「スナップ（座標・移動量を単位の倍数へ丸めること。」 | スナップ（座標・移動量を単位の倍数へ丸めること。端点への吸い付きとは別）の規則（状態なし）。使う側の一覧 | 消す:ソース | `js/core/UnitSnapRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード） |  |  |
| A1-067 | 40「スナップの設定（ON/OFF・単位）の持ち主」 | スナップの設定（ON/OFF・単位）の持ち主。保存しない・履歴の対象外 | 消す:ソース | `js/core/UnitSnapSettings.js` 先頭の責務定義・`js/core/UnitSnapSettings.js` `UnitSnapSettings` クラスのJSDoc |  |  |
| A1-068 | 41「Altキーの単独押下・単独解放の抑止」 | Altキーの単独押下・単独解放の抑止（DOMの購読。状態なし） | 消す:ソース | `js/core/AltKeyGuard.js` 先頭の責務定義 |  |  |
| A1-069 | 42「ツールの一覧と押し込みにするツールの規則」 | ツールの一覧と押し込みにするツールの規則（状態なし）。使う側は `main.js` | 消す:ソース | `js/core/ToolRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード） |  |  |
| A1-070 | 43「スプライトの外枠を描画先の余白の内側へ収める倍率と」 | スプライトの外枠を描画先の余白の内側へ収める倍率と平行移動の規則（状態なし・importなし）。使う側の一覧 | 消す:ソース | `js/core/SpriteFitRules.js` 先頭の責務定義・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-071 | 44「頂点の選択モードで描く頂点のハンドルの一覧」 | 頂点の選択モードで描く頂点のハンドルの一覧・ハンドル名が頂点のハンドルかの規則・矩形に入る頂点を集める規則・選んでいる頂点の範囲を求める規則（状態なし）。使う側の一覧 | 消す:ソース | `js/core/VertexHandleRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード） |  |  |
| A1-072 | 45「矢印キーの微調整で動かす対象を決める規則」 | 矢印キーの微調整で動かす対象を決める規則とまとめの鍵の組み立て（状態なし。importは `InputModes` のみ）。使う側の一覧 | 消す:ソース | `js/core/NudgeTargetRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード） |  |  |
| A1-073 | 46「頂点の選択から、点を対象にする編集操作へ渡す図形と頂点の番号の組」 | 頂点の選択から、点を対象にする編集操作へ渡す図形と頂点の番号の組 `{ shape, vertexIndex }` を集める規則（`collectVertexTargets`。状態なし。importは `NudgeTargetRules` のみ）。使う側の一覧 | 消す:ソース | `js/core/VertexTargetRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード） | 67_VertexTargetRules.md:2 |  |
| A1-074 | 46「（Phase 12-02。3章30.）」 | `collectVertexTargets` を足したのはPhase 12-02（3章30.への参照） | 消す:経緯 |  |  |  |
| A1-075 | 47「頂点のまとめ移動（頂点のハンドルのドラッグ）の座標の組み立て」 | 頂点のまとめ移動（頂点のハンドルのドラッグ）の座標の組み立て（押した頂点＝アンカーには行き先をそのまま渡し、ほかの頂点はアンカーの移動量だけ動く）の規則（状態なし・importなし）。使う側は `InputTracker` | 消す:ソース | `js/core/VertexDragRules.js` 先頭の責務定義・`js/core/VertexDragRules.js` `buildVertexDragUpdates` のJSDoc・使う側は各ファイルのimport（コード） | 68_VertexDragRules.md:2 |  |
| A1-076 | 47「から使う。Phase 12-03」 | 頂点のまとめ移動の規則を足したのはPhase 12-03 | 消す:経緯 |  |  |  |
| A1-077 | 48「頂点の選択でダブルクリックして点を足す相手の決め方と、」 | 頂点の選択でダブルクリックして点を足す相手の決め方と、削除の入口（`Delete`・`Backspace`・メニューの「削除」）を点の削除と図形の削除のどちらへ振り分けるかの規則（状態なし。importは `InputModes` のみ）。使う側は `InputTracker` | 消す:ソース | `js/core/VertexEditRules.js` 先頭の責務定義（削除の入口は「削除ボタン」と書いてある）・使う側は各ファイルのimport（コード） |  |  |
| A1-078 | 48「（Phase 12-01。3章29.）」 | 頂点の選択の削除の振り分けを足したのはPhase 12-01（3章29.への参照） | 消す:経緯 |  |  |  |
| A1-079 | 49「選択（`V`）の外枠と外枠のハンドルの出し方・位置・当たり・」 | 選択（`V`）の外枠と外枠のハンドルの出し方・位置・当たり・カーソルの向きと、引いたときの倍率と動かない点・スナップの当て方の規則（状態なし。importは `InputModes`・`UnitSnapRules` のみ。`AffineTransform` はJSDocの `import()` 型参照だけ）。使う側の一覧と、`collectFrameCorners`（`RotationRules`）・`computeFrameCenter`（`ReferencePointRules`）・`toScaleTransform`（`edit/TransformInputRules`）の使い手 | 消す:ソース | `js/core/ScaleHandleRules.js` 先頭の責務定義・`js/core/ScaleHandleRules.js` 型参照のJSDoc（317行）・import（コード）・使う側は各ファイルのimport（コード） | 06_InputTracker.md:39 |  |
| A1-080 | 49「（Phase 10-01。3章25.）」 | 外枠と外枠のハンドルを足したのはPhase 10-01（3章25.への参照） | 消す:経緯 |  |  |  |
| A1-081 | 50「選択（`V`）の外枠の角の外側の回転の範囲の当たり・」 | 選択（`V`）の外枠の角の外側の回転の範囲の当たり・回転のカーソルの絵と向き・回した角度・回転の変換・回している間の外枠の位置の規則（状態なし。importは `ScaleHandleRules`・`ReferencePointRules` と `shapes/ShapeGeometry` の `applyAffineTransformToPoint` のみ）。回転の中心 `computeRotationCenter(frame, referencePoint)` は引き始めの外枠の上の基準点で、省くと外枠の中心。使う側の一覧 | 消す:ソース | `js/core/RotationRules.js` 先頭の責務定義・`js/core/RotationRules.js` `computeRotationCenter` のJSDoc・import（コード）・使う側は各ファイルのimport（コード） | 43_RotationRules.md:2・43_RotationRules.md:11 |  |
| A1-082 | 50「（Phase 10-02。3章26.）」 | 回転の規則を足したのはPhase 10-02（3章26.への参照） | 消す:経緯 |  |  |  |
| A1-083 | 50「Phase 10-03。省くと外枠の中心）」 | `computeRotationCenter` の基準点はPhase 10-03 | 消す:経緯 |  |  |  |
| A1-084 | 51「基準点（外枠の四隅・辺の中央・中心の9か所）の名前の唯一の定義と、」 | 線を含まない外枠の上の基準点の位置の求め方の規則（状態なし。importは `ScaleHandleRules` のみ）。使う側の一覧 | 消す:ソース | `js/core/ReferencePointRules.js` 先頭の責務定義・`js/core/ReferencePointRules.js` import（コード）・使う側は各ファイルのimport（コード） | 44_ReferencePointRules.md:6 |  |
| A1-231 | 51「基準点（外枠の四隅・辺の中央・中心の9か所）の名前の唯一の定義と、」 | 基準点（外枠の四隅・辺の中央・中心の9か所）の名前の唯一の定義 | 残す:2章 | `js/core/ReferencePointRules.js` `REFERENCE_POINT`（`index.html` の `data-reference-point` が同じ文字列を二重に持つ） | 44_ReferencePointRules.md:6 |  |
| A1-085 | 51「（Phase 10-03。3章27.）」 | 基準点の規則を足したのはPhase 10-03（3章27.への参照） | 消す:経緯 |  |  |  |
| A1-086 | 52「基準点・幅と高さの比率の鍵の持ち主」 | 基準点・幅と高さの比率の鍵の持ち主（保持・切り替え・変更通知のみ。importは `ReferencePointRules` のみ）。保存しない・履歴の対象外・アプリ全体で1つ | 消す:ソース | `js/core/TransformInputSettings.js` 先頭の責務定義・`js/core/TransformInputSettings.js` `TransformInputSettings` クラスのJSDoc（14-15行）・import（コード） |  |  |
| A1-087 | 52「（Phase 10-03。3章27.）」 | 変形の数値入力の設定を足したのはPhase 10-03（3章27.への参照） | 消す:経緯 |  |  |  |
| A1-088 | 53「表示の状態（アウトライン・背景の白/黒・グリッド・」 | 表示の状態（アウトライン・背景の白/黒・グリッド・左右のパネルと `?dev` の確認用ウィンドウの表示。名前は旧来の `floatWindows` のまま）の持ち主。表示専用 | 消す:ソース | `js/core/DisplayState.js` 先頭の責務定義 |  |  |
| A1-089 | 53「名前は旧来の`floatWindows`のまま」 | 名前は旧来の `floatWindows` のまま（旧称） | 消す:経緯 |  | 20_DisplayState.md:2 |  |
| A1-090 | 54「グリッドの間隔の規則（状態なし）」 | グリッドの間隔の規則（状態なし）。使う側の一覧 | 消す:ソース | `js/core/GridSpacingRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード） |  |  |
| A1-091 | 55「定規の目盛りの規則（状態なし）」 | 定規の目盛りの規則（状態なし）。使う側は `RulerRenderer` | 消す:ソース | `js/core/RulerTickRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード） |  |  |
| A1-092 | 56「定規のレンダラー」 | 定規のレンダラー | 消す:ソース | `js/core/RulerRenderer.js` 先頭の責務定義 |  |  |
| A1-093 | 57「キャンバス上のカーソル位置」 | キャンバス上のカーソル位置 | 消す:ソース | `js/core/CanvasCursorTracker.js` 先頭の責務定義 |  |  |
| A1-094 | 58「全体を画面に収める計算（状態なし）」 | 全体を画面に収める計算（状態なし）。使う側は `wiring/DisplayWiring` | 消す:ソース | `js/core/ViewFitRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード） |  |  |
| A1-095 | 59「右のパネルの列の高さの配分・最小の高さ・境目のドラッグ・」 | 右のパネルの列の高さの配分・最小の高さ・境目のドラッグ・折りたたみの規則（状態なし・DOMなし・importなし。パネルの並びを配列で受け、何枚でも同じ規則）。`wiring/SidePanelWiring` だけが使う | 消す:ソース | `js/core/SidePanelLayoutRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード）（head には「パネルの種類を知らず」の語は無いが「何枚でも同じ規則」とある） |  |  |
| A1-096 | 59「Phase 13-01。3章32.」 | 右のパネルの列の規則を足したのはPhase 13-01（3章32.への参照） | 消す:経緯 |  |  |  |
| A1-097 | 60「メニューバーの開閉（名前の押下・ホバー・外の押下・項目の押下）と」 | メニューバーの開閉（名前の押下・ホバー・外の押下・項目の押下）と、開いている間のキーの扱いの規則（状態なし・DOMなし・importなし）。使う側は `wiring/MenuBarWiring`・`KeyboardShortcuts` | 消す:ソース | `js/core/MenuBarRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード） |  |  |
| A1-098 | 61「メニューの項目の定義`MENU_DEFINITIONS`（唯一の定義）」 | 項目ごとの押せる/押せない・✓の規則 `resolveMenuItemStates`。キャンバスの管理のロック `isCanvasManageLocked` も持つ（状態なし・DOMなし。importは `ItemListRules` の `isListLocked` のみ）。使う側は `wiring/MenuBarWiring`・`main.js` | 消す:ソース | `js/core/MenuItemRules.js` 先頭の責務定義・`js/core/MenuItemRules.js` import（コード）・使う側は各ファイルのimport（コード） | 74_MenuItemRules.md:2・74_MenuItemRules.md:9 |  |
| A1-232 | 61「メニューの項目の定義`MENU_DEFINITIONS`（唯一の定義）」 | メニューの項目の定義 `MENU_DEFINITIONS`（唯一の定義） | 消す:重なる | A3-6109 | 74_MenuItemRules.md:2・74_MenuItemRules.md:9 |  |
| A1-099 | 62「ステータスバーの表示の文字列の規則と数字の形（小数第1位）の規則」 | ステータスバーの表示の文字列の規則と数字の形（小数第1位）の規則（状態なし）。使う側の一覧 | 消す:ソース | `js/core/StatusReadoutRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード） |  |  |
| A1-100 | 63「キー→操作の対応表と`keydown`の受理判定。」 | キー→操作の対応表と `keydown` の受理判定。拡大縮小・回転のドラッグ中の `Esc` だけを修飾キーを問わず通す例外の判定 `findCancelableDragBinding`（export）。一覧の行のドラッグ中も `main.js` の注入の照会 `isCancelableDrag` が真になり同じ例外で `Esc` が通る。対応表の末尾に反転のキー `Shift`+`H`・`Shift`+`V` の2エントリ、`invertSelection`（`Ctrl`+`I`）の直後（表示の切り替えの前）にフォルダのキー `Ctrl`+`G`（`group`）・`Ctrl`+`Shift`+`G`（`ungroup`）の2エントリ。第2引数 `menuKeyGate`（`{ isMenuOpen, closeMenu }`。省略可）を受け、手順2b（メニューを開いている間は一致したキーを `MenuBarRules.resolveMenuOpenKey` に通し、`Esc` ならメニューを閉じ、ほかは働かせない）を持ち、`core/MenuBarRules` をimportする | 消す:ソース | `js/core/KeyboardShortcuts.js` 先頭の責務定義・`js/core/KeyboardShortcuts.js` `findCancelableDragBinding`・`isCancelableDrag`・`menuKeyGate`・手順2bのJSDoc／コメント（40-54・235-255・287・315-317行）・対応表のエントリの並び（コード。196-231行）・import（コード） | 07_KeyboardShortcuts.md:14・07_KeyboardShortcuts.md:16・PROJECT_ARCHITECTURE.md:565・PROJECT_ARCHITECTURE.md:998 |  |
| A1-101 | 63「（export。Phase 10-01。回転はPhase 10-02）」 | `findCancelableDragBinding` を足したのはPhase 10-01、回転はPhase 10-02 | 消す:経緯 |  |  |  |
| A1-102 | 63「Phase 11-03で、一覧の行のドラッグ中も」 | 一覧の行のドラッグ中も同じ例外を通すようにしたのはPhase 11-03 | 消す:経緯 |  |  |  |
| A1-103 | 63「判定の関数・対応表は変えていない」 | Phase 11-03で判定の関数・対応表は変えていない | 消す:経緯 |  |  |  |
| A1-104 | 63「（Phase 10-03。3章27.）」 | 反転のキーを足したのはPhase 10-03（3章27.への参照） | 消す:経緯 |  |  |  |
| A1-105 | 63「（Phase 11-04a。3章3.・14.）」 | フォルダのキーを足したのはPhase 11-04a（3章3.・14.への参照） | 消す:経緯 |  |  |  |
| A1-106 | 64「左ドラッグ・パンの押下から解放まで。」 | 左ドラッグ・パンの押下から解放まで。`cancel` は省ける引数 `suppressClick` で中断の後のclickを1回抑止できる。座標の取得関数は注入で受け取り、使う側は `InputTracker`（キャンバスのドラッグ・パン）と `wiring/ItemListRowDrag`（一覧の行のドラッグ）の2つ | 消す:ソース | `js/core/DragTracker.js` 先頭の責務定義・`js/core/DragTracker.js` `DragTracker` クラスのJSDoc（51-56行）・`suppressClick` のJSDoc（69行・`cancel` の省ける引数は144行）・実際の使う側はimport（コード。`wiring/SidePanelWiring` も使う） | 09_DragTracker.md:3・09_DragTracker.md:4 | 相違 |
| A1-107 | 64「（Phase 10-01）」 | `suppressClick` を足したのはPhase 10-01 | 消す:経緯 |  |  |  |
| A1-108 | 64「（一覧の行のドラッグ。Phase 11-03）」 | 一覧の行のドラッグで使うようになったのはPhase 11-03 | 消す:経緯 |  |  |  |
| A1-109 | 65 | 構成図の `HistoryManager.js`（説明なし。ファイルの存在） | 消す:ソース | `js/core/HistoryManager.js` の存在（コード） |  |  |
| A1-110 | 66「図形とフォルダのアイテム（入れ子の並び）を平らにする・」 | 図形とフォルダのアイテム（入れ子の並び）を平らにする・図形だけ取り出す・図形の位置へ置き直す・図形を除く計算の規則（状態なし・importなし）。使う側の一覧 | 消す:ソース | `js/core/ItemTreeRules.js` 先頭の責務定義・`js/core/ItemTreeRules.js` `listItems`・`listShapeItems`・`listShapes`・`placeShapeItems`・`filterShapes` のJSDoc・使う側は各ファイルのimport（コード） |  |  |
| A1-111 | 66「Phase 11-01。Phase 11-03の」 | Phase 11-01に作った。Phase 11-03の `insertItemsAbove` はPhase 11-04bで `ItemPlaceRules.insertItemsAt` へ置き換えて消した | 消す:経緯 |  |  |  |
| A1-112 | 66「フォルダのアイテムのtypedef`GroupItem`に`compound`」 | フォルダのアイテムのtypedef `GroupItem` に `compound` がある | 消す:ソース | `js/core/ItemTreeRules.js` `GroupItem` のtypedef（25行） |  |  |
| A1-113 | 66「Phase 12-04：フォルダのアイテムのtypedef」 | Phase 12-04で `GroupItem` に `compound` を足した（JSDocのみ。コードは変えていない） | 消す:経緯 |  |  |  |
| A1-114 | 67「アイテムの名前・表示・ロックの規則（名前の整え方・」 | アイテムの名前・表示・ロックの規則（名前の整え方・自動の名前の番号・不備の補い）。`resolveItems` はフォルダの `collapsed`・`compound` が `true` 以外ならキーを消す整えをする。名前の変更の規則 `applyItemRename`。状態なし。importは `ItemTreeRules`・`ShapeFactory` のみ。表示・ロックの値の判定・変更の計算は `ItemStateRules` が持ち、ここは不備を補うだけ。使う側の一覧 | 消す:ソース | `js/core/ItemAttributeRules.js` 先頭の責務定義・`js/core/ItemAttributeRules.js` `resolveItems` のJSDoc（72行）・`applyItemRename` のJSDoc・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-115 | 67「Phase 11-04aで、フォルダの`collapsed`が」 | Phase 11-04aで `collapsed` が `true` 以外ならキーを消す整えを `resolveItems` へ足した | 消す:経緯 |  |  |  |
| A1-116 | 67「Phase 11-01。名前の変更の規則`applyItemRename`はPhase 11-02」 | Phase 11-01に作り、名前の変更の規則 `applyItemRename` はPhase 11-02 | 消す:経緯 |  |  |  |
| A1-117 | 67「Phase 11-05：表示・ロックの値の判定・変更の計算は」 | Phase 11-05で表示・ロックの値の判定・変更の計算を `ItemStateRules` へ移した | 消す:経緯 |  |  |  |
| A1-118 | 67「Phase 12-04：フォルダの`compound`が`true`以外なら」 | Phase 12-04で `compound` が `true` 以外ならキーを消す整えを `resolveItems` へ足した（3章31.への参照） | 消す:経緯 |  |  |  |
| A1-119 | 68「図形の一覧の行の操作（押す・カーソルを置く・」 | 図形の一覧の行の操作（押す・カーソルを置く・名前の編集の開始・名前の欄のキー）の判定の規則（状態なし。importは `InputModes` のみ）。描くツールで行を押したときの判定 `canSetInsertTargetByRow`・行のドラッグを始めてよいか `canStartRowDrag`（フォルダのある絵でも行のドラッグを始める。目・鍵のアイコンの上では始めない `isOnStateIcon`）・始まったときに行を選ぶか `shouldSelectPressedRow`・三角を押してよいか `canToggleGroup`・目・鍵のアイコンを押したときの動作 `resolveStateIconAction`（値 `STATE_ICON`・`STATE_ICON_ACTION`）。使う側は `wiring/ItemListWiring` と `core/MenuItemRules`（`isListLocked` を `isCanvasManageLocked` とインポート・出力（JS）の判定に使う） | 消す:ソース | `js/core/ItemListRules.js` 先頭の責務定義・`js/core/ItemListRules.js` 各関数のJSDoc（27・53・69・108・129・142・153行）・import（コード）・使う側は各ファイルのimport（コード） | 48_ItemListRules.md:5・48_ItemListRules.md:17 |  |
| A1-120 | 68「Phase 11-02。3章28.）。」 | 行の操作の規則を作ったのはPhase 11-02（3章28.への参照） | 消す:経緯 |  |  |  |
| A1-121 | 68「（Phase 11-03）」 | `canSetInsertTargetByRow`・`canStartRowDrag`・`shouldSelectPressedRow` を足したのはPhase 11-03 | 消す:経緯 |  |  |  |
| A1-122 | 68「Phase 11-04aで、行の並び`buildItemRows`を」 | Phase 11-04aで `buildItemRows` を `ItemRowRules` へ移し（importの `ItemTreeRules` をやめた）、`canToggleGroup` を足した | 消す:経緯 |  |  |  |
| A1-123 | 68「Phase 11-04bで、`canStartRowDrag`の引数」 | Phase 11-04bで `canStartRowDrag` の引数 `hasGroups` を消した | 消す:経緯 |  |  |  |
| A1-124 | 68「Phase 11-05で、目・鍵のアイコンを押したときの動作」 | Phase 11-05で `resolveStateIconAction`・引数 `isOnStateIcon` を足した（importは変えていない） | 消す:経緯 |  |  |  |
| A1-125 | 69「一覧の行の並び`buildItemRows`（フォルダの行・」 | 一覧の行の並び `buildItemRows`（フォルダの行・折りたたんだフォルダの中身は行にしない）・字下げの量・行の見た目 `resolveRowViews`・スクロールと印の対象 `resolveRowHighlight` の規則（状態なし。importは `ItemTreeRules`・`GroupTreeRules`（`itemIdOf`）・`ItemPlaceRules`（`PLACE_KIND`）・`ItemStateRules`（`collectItemStates`）・`CompoundPathRules`（`isCompoundGroup`）のみ。`CompoundPathRules` の1つ後の段）。行に表示・ロックの項目（`visible`・`locked`・`hiddenByAncestor`・`lockedByAncestor`・`hidden`）と `compound` がある。行の見た目 `RowView.insertLine`（行の上・フォルダの一番下の線。印の割り当ては内部関数の1か所）。使う側は `wiring/ItemListWiring` | 消す:ソース | `js/core/ItemRowRules.js` 先頭の責務定義・`js/core/ItemRowRules.js` `ItemRow`・`RowView` のtypedef（13・44行）・各関数のJSDoc・import（コード）・使う側は各ファイルのimport（コード）（`core/ListDragRules` も `ItemRowRules` をimportする） |  | 相違 |
| A1-126 | 69「Phase 11-04a。3章28.）。」 | 一覧の行の並びの規則を作ったのはPhase 11-04a（3章28.への参照） | 消す:経緯 |  |  |  |
| A1-127 | 69「Phase 11-04bで、`resolveRowViews`の引数を」 | Phase 11-04bで `resolveRowViews` の引数を描き込む先の場所 `insertMark` へ変え、`RowView.insertLine` を足した | 消す:経緯 |  |  |  |
| A1-128 | 69「Phase 11-05で、行に表示・ロックの項目」 | Phase 11-05で行に表示・ロックの項目を足した | 消す:経緯 |  |  |  |
| A1-129 | 69「Phase 12-04：importに`CompoundPathRules`」 | Phase 12-04で `CompoundPathRules` のimportと、`ItemRow`・`RowView` の `compound` を足した（3章28.・31.への参照） | 消す:経緯 |  |  |  |
| A1-130 | 70「入れ子を動かす計算（まとめる・解除・除く・」 | 入れ子を動かす計算（まとめる・解除・除く・兄弟の並びごとの並べ替え・構造の比較）とアイテムのidの求め方 `itemIdOf`、まとまりのアイテムを前順で取り出す `pickItems`・フォルダのidの一覧 `listGroupIds`（状態なし。importは `ItemTreeRules` のみ）。使う側の一覧 | 消す:ソース | `js/core/GroupTreeRules.js` 先頭の責務定義・`js/core/GroupTreeRules.js` `itemIdOf`・`pickItems` ほかのJSDoc・使う側は各ファイルのimport（コード） |  |  |
| A1-131 | 70「Phase 11-04a。3章14.）。Phase 11-04bで、」 | 入れ子を動かす計算を作ったのはPhase 11-04a（3章14.への参照） | 消す:経緯 |  |  |  |
| A1-132 | 70「Phase 11-04bで、まとまりのアイテムを前順で取り出す」 | Phase 11-04bで `pickItems`・`listGroupIds` を足し、`hasGroupItem` を消した | 消す:経緯 |  |  |  |
| A1-133 | 71「アイテムの入る場所（行のすぐ上`above`・すぐ下`below`・」 | アイテムの入る場所（行のすぐ上 `above`・すぐ下 `below`・フォルダの中の一番上 `inside`・フォルダの一番下 `bottom`。値 `PLACE_KIND`・typedef `ItemPlace`）と、アイテムの位置の照会 `findItemLocation`・場所へ入れる `insertItemsAt`・動かせるかの判定 `canMoveItems`・動かす `moveItems` の規則（状態なし。importは `ItemTreeRules`・`GroupTreeRules` のみ）。使う側の一覧 | 消す:ソース | `js/core/ItemPlaceRules.js` 先頭の責務定義・`js/core/ItemPlaceRules.js` `PLACE_KIND`・各関数のJSDoc（16・45・93・134・169行）・使う側は各ファイルのimport（コード） |  |  |
| A1-134 | 71「Phase 11-04b。2章・3章14.・28.）」 | アイテムの入る場所の規則を作ったのはPhase 11-04b（2章・3章への参照） | 消す:経緯 |  |  |  |
| A1-135 | 72「アイテムの表示・ロックの規則（自分の値・」 | アイテムの表示・ロックの規則（自分の値・上のフォルダから受け継ぐ計算・変えられるかの判定 `listItemStates`、見えている図形 `listVisibleShapes`・変えられる図形 `listEditableShapes`・変えられるidの集合 `collectEditableIds`・行ごとの状態 `collectItemStates`・切り替えの値 `resolveVisibleToggle`／`resolveLockToggle`・値を変えた入れ子 `applyItemStates`。状態なし。importは `ItemTreeRules`・`GroupTreeRules`（`itemIdOf`）のみ）。使う側の一覧 | 消す:ソース | `js/core/ItemStateRules.js` 先頭の責務定義・`js/core/ItemStateRules.js` 各関数のJSDoc（37・69・80・91・104・118・129・142行）・import（コード）・使う側は各ファイルのimport（コード）（実際は `CompoundPathRules`・`wiring/ItemListWiring` もimportする） |  | 相違 |
| A1-136 | 72「`visible`・`locked`の値を見るのはここだけ」 | `visible`・`locked` の値を見るのはここだけ（不備を補う `ItemAttributeRules` と、読み書きする `DocumentSerializer` を除く） | 消す:重なる | A2-079 |  |  |
| A1-137 | 72「Phase 11-05。2章「表示・ロック」」 | 表示・ロックの規則を作ったのはPhase 11-05（2章・3章への参照） | 消す:経緯 |  |  |  |
| A1-138 | 73「選んでいるまとまりのうち消えるもの・残すもの・」 | 選んでいるまとまりのうち消えるもの・残すもの・写すものを求める規則 `resolveRemoval`（削除・切り取り・`Alt`+ドラッグの複製の共通。変えられないものは残し、写さない。状態なし。importは `ItemTreeRules`・`GroupTreeRules`（`itemIdOf`）・`ItemStateRules`（`collectEditableIds`）のみ）。使う側は `VectorModel`（`hasRemovableSelection`）・`edit/GroupEditor`・`edit/ClipboardController` | 消す:ソース | `js/core/RemovalRules.js` 先頭の責務定義・`js/core/RemovalRules.js` `resolveRemoval` のJSDoc・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-139 | 73「Phase 11-05。3章6.・7.）」 | 削除の規則を作ったのはPhase 11-05（3章への参照） | 消す:経緯 |  |  |  |
| A1-140 | 74「その行だけの表示（目の`Alt`+クリック）の見分け・」 | その行だけの表示（目の `Alt`+クリック）の見分け・次の表示・覚える内容の規則 `resolveSoloToggle`（状態なし。importは `GroupTreeRules`（`itemIdOf`）・`ItemPlaceRules`（`findItemLocation`）・`ItemStateRules`（`listItemStates`）のみ）。使う側は `edit/ItemStateEditor` | 消す:ソース | `js/core/SoloVisibilityRules.js` 先頭の責務定義・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-141 | 74「Phase 11-05。3章28.）」 | その行だけの表示の規則を作ったのはPhase 11-05（3章への参照） | 消す:経緯 |  |  |  |
| A1-142 | 75「フォルダを選んでいる状態の規則（候補の決め方・」 | フォルダを選んでいる状態の規則（候補の決め方・不変条件・選んでいるまとまり・折りたたみを開くべき図形。状態なし。importは `ItemTreeRules`・`GroupTreeRules` のみ）。使う側の一覧 | 消す:ソース | `js/core/GroupSelectionRules.js` 先頭の責務定義・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-143 | 75「Phase 11-04a。2章・3章28.）」 | フォルダを選んでいる状態の規則を作ったのはPhase 11-04a（2章・3章への参照） | 消す:経緯 |  |  |  |
| A1-144 | 76「フォルダの折りたたみの規則（閉じる/開く・」 | フォルダの折りたたみの規則（閉じる/開く・図形の上のフォルダを開く・履歴の写しから外す・今の状態の引き継ぎ。状態なし。importは `ItemTreeRules`・`GroupTreeRules`（`itemIdOf`）のみ）。使う側は `VectorModel`・`edit/SnapshotAdapter` | 消す:ソース | `js/core/GroupCollapseRules.js` 先頭の責務定義・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-145 | 76「Phase 11-04a。2章・3章6.）」 | フォルダの折りたたみの規則を作ったのはPhase 11-04a（2章・3章への参照） | 消す:経緯 |  |  |  |
| A1-146 | 77「`Ctrl`+`G`等を受け付ける操作モードと、」 | `Ctrl`+`G` 等を受け付ける操作モードと、フォルダを作るボタンの動作の判定の規則（状態なし。importは `InputModes` のみ）。複合パスのボタンの状態 `resolveCompoundButtonState` と、切り替えてよいかの判定 `canToggleCompound`（importは `InputModes` のまま）。使う側は `edit/GroupEditor`・`wiring/ItemListWiring` | 消す:ソース | `js/core/GroupCommandRules.js` 先頭の責務定義・`js/core/GroupCommandRules.js` `resolveCompoundButtonState`・`canToggleCompound` のJSDoc（68・86行）・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-147 | 77「Phase 11-04a。3章28.）。」 | フォルダのコマンドの規則を作ったのはPhase 11-04a（3章28.への参照） | 消す:経緯 |  |  |  |
| A1-148 | 77「Phase 12-04：複合パスのボタンの状態」 | Phase 12-04で複合パスのボタンの状態と判定を足した（3章31.への参照） | 消す:経緯 |  |  |  |
| A1-149 | 78「一覧の行のクリック・`Ctrl`・`Shift`での次の選択と」 | 一覧の行のクリック・`Ctrl`・`Shift` での次の選択と `Shift` の起点の規則（状態なし。importは `SelectionRules` のみ）。フォルダの行を含む次の選択 `resolveRowClickSelection` は既存の `resolveListClickSelection` を呼ぶ。使う側は `wiring/ItemListWiring` | 消す:ソース | `js/core/ListSelectionRules.js` 先頭の責務定義・`js/core/ListSelectionRules.js` `resolveRowClickSelection` のJSDoc（70行）・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-150 | 78「（状態なし。importは`SelectionRules`のみ。Phase 11-02）」 | 一覧の行の選択の規則を作ったのはPhase 11-02 | 消す:経緯 |  |  |  |
| A1-151 | 78「Phase 11-04aで、フォルダの行を含む次の選択」 | Phase 11-04aで `resolveRowClickSelection` を足した | 消す:経緯 |  |  |  |
| A1-152 | 79「一覧の見えている行の範囲・選択が変わったかの判定・」 | 一覧の見えている行の範囲・選択が変わったかの判定・選択または描き込む先の印が変わったかの判定 `hasHighlightChanged`・選択へのスクロール位置の規則（状態なし・importなし）。使う側は `wiring/ItemListWiring` | 消す:ソース | `js/core/ListScrollRules.js` 先頭の責務定義・`js/core/ListScrollRules.js` `hasHighlightChanged` のJSDoc（58行）・使う側は各ファイルのimport（コード） |  |  |
| A1-153 | 79「（Phase 11-03）」 | `hasHighlightChanged` を足したのはPhase 11-03 | 消す:経緯 |  |  |  |
| A1-154 | 79「・importなし。Phase 11-02）」 | 一覧のスクロールの規則を作ったのはPhase 11-02 | 消す:経緯 |  |  |  |
| A1-155 | 80「描き込む先（新しい図形・フォルダが入る場所。」 | 描き込む先（新しい図形・フォルダが入る場所。行の上・フォルダの中・フォルダの一番下の3つの形）の決まり方の規則 `resolveNextInsertTarget`・行を押したときの描き込む先 `resolveRowInsertTarget`・同じ内容かの比較 `isSameInsertTarget`・貼り付けと複製の入る場所 `resolvePastePlace`・`resolveDuplicatePlace`・一覧に印を出す描き込む先の規則 `resolveInsertMark`（状態なし。importは `ItemTreeRules`・`GroupTreeRules`・`GroupSelectionRules`・`ItemPlaceRules` のみ）。使う側は `VectorModel`・`edit/ClipboardController`・`wiring/ItemListWiring` | 消す:ソース | `js/core/InsertTargetRules.js` 先頭の責務定義・`js/core/InsertTargetRules.js` 各関数のJSDoc（87・111・128・142・155・169行）・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-156 | 80「Phase 11-03で作り、Phase 11-04bで3つの形へ。2章・3章28.」 | 描き込む先の規則を作ったのはPhase 11-03で、Phase 11-04bで3つの形へ変えた（2章・3章への参照） | 消す:経緯 |  |  |  |
| A1-157 | 81「一覧の行のドラッグの規則（動かすまとまり・」 | 一覧の行のドラッグの規則（動かすまとまり・うすく見せる行・ドロップ位置（場所）・線と目立たせる行・自動スクロールの量。状態なし。importは `ItemTreeRules`・`ItemRowRules`・`ItemPlaceRules` のみ）。使う側は `wiring/ItemListRowDrag` | 消す:ソース | `js/core/ListDragRules.js` 先頭の責務定義・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-158 | 81「Phase 11-03で作り、Phase 11-04bで場所を返して」 | 行のドラッグの規則を作ったのはPhase 11-03で、Phase 11-04bで場所を返してフォルダの出し入れを扱う形へ変えた（3章28.への参照） | 消す:経緯 |  |  |  |
| A1-159 | 82「一覧のサムネイルの収め方・線の太さの下限・」 | 一覧のサムネイルの収め方・線の太さの下限・描き直すかの判定の規則（状態なし。importは `SpriteFitRules` のみ）。使う側は `ThumbnailRenderer`・`wiring/ItemListWiring` | 消す:ソース | `js/core/ThumbnailRules.js` 先頭の責務定義・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-160 | 82「のみ。Phase 11-02）」 | サムネイルの規則を作ったのはPhase 11-02 | 消す:経緯 |  |  |  |
| A1-161 | 83「1つの`<canvas>`へ図形1つのサムネイルを描くレンダラー」 | 1つの `<canvas>` へ図形1つのサムネイルを描くレンダラー（状態なし。importは `ThumbnailRules` のみ）。使う側は `wiring/ItemListWiring` | 消す:ソース | `js/core/ThumbnailRenderer.js` 先頭の責務定義・`js/core/ThumbnailRenderer.js` `drawThumbnail`（19行）・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-162 | 83「のみ。Phase 11-02）」 | サムネイルのレンダラーを作ったのはPhase 11-02 | 消す:経緯 |  |  |  |
| A1-163 | 84「複合パスのフォルダの規則（属性`compound`の読み書き・」 | 複合パスのフォルダの規則（属性 `compound` の読み書き・効いている複合パスの中身と一番下の図形・描く単位・塗られた所の判定・スタイルの反映先への読み替え。状態なし・DOMなし。importは `ItemTreeRules`・`ItemStateRules` のみ）。使う側の一覧 | 消す:ソース | `js/core/CompoundPathRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード） |  |  |
| A1-164 | 84「Phase 12-04。3章31.）」 | 複合パスの規則を作ったのはPhase 12-04（3章31.への参照） | 消す:経緯 |  |  |  |
| A1-165 | 85「複合パス1つを`evenodd`で描くレンダラー」 | 複合パス1つを `evenodd` で描くレンダラー（`drawCompoundPath`。状態なし・importなし。命令の順は書き出したJSの `compoundPath` の描き方と同じ）。使う側は `CanvasManager` | 消す:ソース | `js/core/CompoundPathRenderer.js` 先頭の責務定義・`js/core/CompoundPathRenderer.js` `drawCompoundPath`（14行）・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-166 | 85「`node --test`のために`CanvasManager`から分けた」 | `CanvasManager` から分けてあるのは `node --test` で読み込めるようにするため（分けた理由） | 移す:先頭 | `js/core/CompoundPathRenderer.js`（先頭の責務定義のあとの説明。ファイル内に `node --test` の記述は無い） |  |  |
| A1-167 | 85「Phase 12-04。3章31.）。」 | 複合パスのレンダラーを作ったのはPhase 12-04（3章31.への参照） | 消す:経緯 |  |  |  |
| A1-168 | 86 | 構成図の `ShapeFactory.js`（説明なし。ファイルの存在） | 消す:ソース | `js/core/ShapeFactory.js` の存在（コード） |  |  |
| A1-169 | 87 | 構成図の `WindowManager.js`（説明なし。ファイルの存在） | 消す:ソース | `js/core/WindowManager.js` の存在（コード） |  |  |
| A1-170 | 88 | 構成図の `shapes/` フォルダ | 残す:1章 |  |  |  |
| A1-171 | 89 | 構成図の `Line.js`（説明なし。ファイルの存在） | 消す:ソース | `js/shapes/Line.js` の存在（コード） |  |  |
| A1-172 | 90 | 構成図の `Curve.js`（説明なし。ファイルの存在） | 消す:ソース | `js/shapes/Curve.js` の存在（コード） |  |  |
| A1-173 | 91 | 構成図の `Rect.js`（説明なし。ファイルの存在） | 消す:ソース | `js/shapes/Rect.js` の存在（コード） |  |  |
| A1-174 | 92 | 構成図の `Ellipse.js`（説明なし。ファイルの存在） | 消す:ソース | `js/shapes/Ellipse.js` の存在（コード） |  |  |
| A1-175 | 93「図形クラスは種別ごとに1ファイル」 | 図形クラスは種別ごとに1ファイルにする（shapes/ の構成の約束） | 残す:1章 |  |  |  |
| A1-176 | 93「`resolveSegmentControls`（区間の制御点の分岐の唯一の箇所。」 | `resolveSegmentControls`（区間の制御点の分岐の唯一の箇所。`Path` 自身と `PathVertexRules` が使う） | 消す:ソース | `js/shapes/Path.js` `resolveSegmentControls`（JSDoc：「区間の種類による制御点の分岐の唯一の箇所」） | 12_shapes.md:50・12_shapes.md:53・PROJECT_ARCHITECTURE.md:379 |  |
| A1-177 | 93「と`SMOOTH_SEGMENT_SAMPLE_COUNT`をexportする」 | `SMOOTH_SEGMENT_SAMPLE_COUNT` をexportする | 消す:ソース | `js/shapes/Path.js` 53行（export。コード） |  |  |
| A1-178 | 93「が使う。Phase 12-01）と」 | `resolveSegmentControls` を足したのはPhase 12-01 | 消す:経緯 |  |  |  |
| A1-179 | 94「以下2つは図形クラスではない。」 | `ShapeGeometry` は図形クラスだけが使う共通の関数（幾何の計算）。`cubicBezierPoint`・`isPointInPolygonEvenOdd`（多角形の内外の `evenodd` 版。境界の上・頂点3未満は偽。図形クラスの `isInsideOutline` だけが使う）ほか。`shapes/PathVertexRules` も `cubicBezierPoint` を使う | 消す:ソース | `js/shapes/ShapeGeometry.js` 先頭の責務定義・`js/shapes/ShapeGeometry.js` `cubicBezierPoint`・`isPointInPolygonEvenOdd` のJSDoc（107・232行）・使う側は各ファイルのimport（コード） | 12_shapes.md:3・12_shapes.md:78 |  |
| A1-233 | 94「以下2つは図形クラスではない。」 | `ShapeGeometry`・`ShapeDataValidation` の2つは図形クラスではない（`shapes/` には図形クラスではないファイルも置く） | 残す:1章 |  | PROJECT_ARCHITECTURE.md:95 |  |
| A1-180 | 94「`applyAffineTransformToPoint`＝点へのアフィン変換で、」 | `applyAffineTransformToPoint`＝点へのアフィン変換は変形の式の唯一の箇所（`core/RotationRules` も回している間の外枠の点の変換に使う） | 残す:2章 | `js/shapes/ShapeGeometry.js` `applyAffineTransformToPoint` | 12_shapes.md:3・12_shapes.md:76・PROJECT_ARCHITECTURE.md:379 |  |
| A1-181 | 94「`core/RotationRules`も回している間の外枠の点の変換に使う」 | `core/RotationRules` は `shapes/ShapeGeometry` の `applyAffineTransformToPoint` をimportする（依存方向の例外） | 残す:1章 | js/core/RotationRules.js → js/shapes/ShapeGeometry.js（例外のファイル名だけ） |  |  |
| A1-182 | 94「Phase 10-01。`core/RotationRules`も」 | 変形の式の唯一の箇所はPhase 10-01、`core/RotationRules` が使うのはPhase 10-02、`cubicBezierPoint` の使用はPhase 12-01、`isPointInPolygonEvenOdd` を足したのはPhase 12-04 | 消す:経緯 |  |  |  |
| A1-183 | 95 | 構成図の `ShapeDataValidation.js`（説明なし。ファイルの存在） | 消す:ソース | `js/shapes/ShapeDataValidation.js` の存在（コード） | PROJECT_ARCHITECTURE.md:94「以下2つは図形クラスではない。」 |  |
| A1-184 | 96「図形クラスではない。図形をまたぐ規則（結合と、」 | 規則（結合と、直線・曲線のツールで続けて引く線の点の並び）。今の曲線・弧を区間として読む `chainSourceOf` は `PathVertexRules` からも、結合できる線の端の点の番号 `endpointVertexIndexOf` は `PathSplitRules` からも、端点の座標 `lineEndpointOf` は `VertexSnapRules` からも使う。1本の結合は開いたパス（頂点3つ以上）に加え弧も閉じる。`shapes/` の外から使う | 消す:ソース | `js/shapes/PathJoinRules.js` 先頭の責務定義・`js/shapes/PathJoinRules.js` `chainSourceOf`・`lineEndpointOf`・`endpointVertexIndexOf` のJSDoc（130・208・224行）・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-234 | 96「図形クラスではない。図形をまたぐ規則（結合と、」 | 図形クラスではない、図形をまたぐ規則 | 残す:1章 |  |  |  |
| A1-185 | 96「Phase 12-02。端点の座標`lineEndpointOf`は」 | 結合の規則はPhase 12-02、`lineEndpointOf` の `VertexSnapRules` からの使用はPhase 12-03 | 消す:経緯 |  |  |  |
| A1-186 | 97「図形クラスではない。図形をまたぐ規則（結合する吸い付き＝端点への吸い付き。」 | 規則（結合する吸い付き＝端点への吸い付き。吸い付く先の点の走査 `findNearestSnapPoint` と距離の測り方 `snapDistance` は `VertexSnapRules` と共有）。`shapes/` の外から使う | 消す:ソース | `js/shapes/EndpointSnapRules.js` 先頭の責務定義・`js/shapes/EndpointSnapRules.js` `snapDistance`・`findNearestSnapPoint` のJSDoc（98・113行）・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-235 | 97「図形クラスではない。図形をまたぐ規則（結合する吸い付き＝端点への吸い付き。」 | 図形クラスではない、図形をまたぐ規則 | 残す:1章 |  |  |  |
| A1-187 | 97「共有。Phase 12-03）」 | 共有の規則を足したのはPhase 12-03 | 消す:経緯 |  |  |  |
| A1-188 | 98「図形クラスではない。図形をまたぐ規則（吸い付くだけ＝」 | 規則（吸い付くだけ＝ほかの図形の頂点への吸い付き。結合しない。吸い付く先の頂点の読み方・いちばん近い頂点・結合する吸い付きとの選び方・ツールごとに働く点。状態なし。`EndpointSnapRules`・`PathJoinRules`・`PathVertexRules` をimportする）。`shapes/` の外から使う。`edit/EndpointSnapper` から使う | 消す:ソース | `js/shapes/VertexSnapRules.js` 先頭の責務定義・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-236 | 98「図形クラスではない。図形をまたぐ規則（吸い付くだけ＝」 | 図形クラスではない、図形をまたぐ規則 | 残す:1章 |  |  |  |
| A1-189 | 98「から使う。Phase 12-03」 | 頂点への吸い付きを足したのはPhase 12-03 | 消す:経緯 |  |  |  |
| A1-190 | 99「図形クラスではない。図形をまたぐ規則（パスの点の角・」 | 規則（パスの点の角・なめらかの判定と、切り替えの組み立て）。`shapes/` の外から使う | 消す:ソース | `js/shapes/PathCornerRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード） |  |  |
| A1-237 | 99「図形クラスではない。図形をまたぐ規則（パスの点の角・」 | 図形クラスではない、図形をまたぐ規則 | 残す:1章 |  |  |  |
| A1-191 | 100「図形クラスではない。図形をまたぐ規則（区間の直線⇔曲線の」 | 規則（区間の直線⇔曲線の切り替えの判定と組み立て。切り替える区間の判定は `PathVertexRules.selectedSegmentIndexesOf` を使う）。`shapes/` の外から使う | 消す:ソース | `js/shapes/PathSegmentKindRules.js` 先頭の責務定義・`js/shapes/PathSegmentKindRules.js` 69行のJSDoc・import（コード）・使う側は各ファイルのimport（コード） |  |  |
| A1-238 | 100「図形クラスではない。図形をまたぐ規則（区間の直線⇔曲線の」 | 図形クラスではない、図形をまたぐ規則 | 残す:1章 |  |  |  |
| A1-192 | 100「を使う。Phase 12-02）」 | 区間の直線⇔曲線の切り替えの規則を足したのはPhase 12-02 | 消す:経緯 |  |  |  |
| A1-193 | 101「図形クラスではない。図形をまたぐ規則（頂点の追加・削除：」 | 規則（頂点の追加・削除：輪郭の元・区間の上の最も近い位置・ベジェの分割・足した／消した図形の組み立て）。選んだ点の輪郭の番号への読み替え `outlineVertexIndexOf`・両端の点が選ばれている区間の判定 `selectedSegmentIndexesOf` も持ち、`PathSegmentKindRules`・`PathSplitRules` からも使う。輪郭の元 `outlineSourceOf` は `VertexSnapRules` からも使う。`shapes/` の外から使う | 消す:ソース | `js/shapes/PathVertexRules.js` 先頭の責務定義・`js/shapes/PathVertexRules.js` `outlineSourceOf`・`outlineVertexIndexOf`・`selectedSegmentIndexesOf` のJSDoc（88・132・159行）・使う側は各ファイルのimport（コード） |  |  |
| A1-239 | 101「図形クラスではない。図形をまたぐ規則（頂点の追加・削除：」 | 図形クラスではない、図形をまたぐ規則 | 残す:1章 |  |  |  |
| A1-194 | 101「Phase 12-01。3章29.。選んだ点の輪郭の番号」 | 頂点の追加・削除の規則はPhase 12-01、`outlineVertexIndexOf`・`selectedSegmentIndexesOf` はPhase 12-02、`outlineSourceOf` の `VertexSnapRules` からの使用はPhase 12-03（3章29.への参照） | 消す:経緯 |  |  |  |
| A1-195 | 102「図形クラスではない。図形をまたぐ規則（分割と区間の削除：」 | 規則（分割と区間の削除：切れる点・選んでいる区間・ピースの組み立て（唯一の箇所）・元の行を引き継ぐ1本の決め方・押せるかの判定）。`shapes/` の外から使う | 消す:ソース | `js/shapes/PathSplitRules.js` 先頭の責務定義・使う側は各ファイルのimport（コード） |  |  |
| A1-240 | 102「図形クラスではない。図形をまたぐ規則（分割と区間の削除：」 | 図形クラスではない、図形をまたぐ規則 | 残す:1章 |  |  |  |
| A1-196 | 102「Phase 12-02。3章30.）」 | 分割と区間の削除の規則を足したのはPhase 12-02（3章30.への参照） | 消す:経緯 |  |  |  |
| A1-197 | 103 | 構成図の `palette/` フォルダ | 残す:1章 |  |  |  |
| A1-198 | 104 | 構成図の `ToolPalette.js`（説明なし。ファイルの存在） | 消す:ソース | `js/palette/ToolPalette.js` の存在（コード） |  |  |
| A1-199 | 105 | 構成図の `DevPanel.js`（説明なし。ファイルの存在） | 消す:ソース | `js/palette/DevPanel.js` の存在（コード） |  |  |
| A1-200 | 106「キャンバスの一覧のパネルのDOM（行のボタンだけ）」 | キャンバスの一覧のパネルのDOM（行のボタンだけ）。行のロックは注入の `actions.isManageLocked`（`main.js` が `core/MenuItemRules.isCanvasManageLocked` を渡す）で求める。メニューの「開く」「インポート」は公開の `openFilePicker()`・`openImportPicker()` を呼ぶ | 消す:ソース | `js/palette/CanvasPalette.js` 先頭の責務定義・`js/palette/CanvasPalette.js` `CanvasPalette` クラスのJSDoc（36・71・91・95行）・`main.js` の注入（コード） | 13_palette.md:78 |  |
| A1-201 | 107「メニューバーのDOM（`#menu-bar`の中の名前・」 | メニューバーのDOM（`#menu-bar` の中の名前・プルダウン・項目・区切りを項目の定義から作り、開いているメニュー・項目の押せる/押せない・✓を書く。表示とコールバックの通知のみ。importなし） | 消す:ソース | `js/palette/MenuBar.js` 先頭の責務定義・import（コード） | 13_palette.md:82 |  |
| A1-202 | 108「ツールバーのオプションバーの「スタイル」のまとまり。」 | ツールバーのオプションバーの「スタイル」のまとまり | 消す:ソース | `js/palette/OptionBarStyleGroup.js` 先頭の責務定義 |  |  |
| A1-203 | 108「まとまりごとに1ファイル」 | オプションバーのまとまりごとに1ファイルにする（palette/ の構成の約束） | 残す:1章 |  |  |  |
| A1-204 | 109「オプションバーの「位置」のまとまり（X・Yの数値の欄）」 | オプションバーの「位置」のまとまり（X・Yの数値の欄） | 消す:ソース | `js/palette/OptionBarPositionGroup.js` 先頭の責務定義 |  |  |
| A1-205 | 110「オプションバーの「大きさ」のまとまり（幅・高さの数値の欄と比率の鍵。」 | オプションバーの「大きさ」のまとまり（幅・高さの数値の欄と比率の鍵。表示と通知のみ） | 消す:ソース | `js/palette/OptionBarSizeGroup.js` 先頭の責務定義 |  |  |
| A1-206 | 111「オプションバーの「変形」のまとまり（角度の数値の欄・」 | オプションバーの「変形」のまとまり（角度の数値の欄・基準点の3×3のボタン・反転の2つのボタン。表示と通知のみ） | 消す:ソース | `js/palette/OptionBarTransformGroup.js` 先頭の責務定義 |  |  |
| A1-207 | 112「オプションバーの「整列・分布」のまとまり（8つのボタン。」 | オプションバーの「整列・分布」のまとまり（8つのボタン。押せる・押せないの表示と押されたときの操作の通知のみ） | 消す:ソース | `js/palette/OptionBarAlignGroup.js` 先頭の責務定義 |  |  |
| A1-208 | 113「オプションバーの「角」のまとまり（区間の切り替えの2つのボタンと」 | オプションバーの「角」のまとまり（区間の切り替えの2つのボタンとチェックボックス1つ。表示と操作の通知のみ） | 消す:ソース | `js/palette/OptionBarCornerGroup.js` 先頭の責務定義 |  |  |
| A1-209 | 114「オプションバーの「分割」のまとまり（「分割」「区間を消す」の2つのボタン。」 | オプションバーの「分割」のまとまり（「分割」「区間を消す」の2つのボタン。押せる・押せないの表示と操作の通知のみ） | 消す:ソース | `js/palette/OptionBarSplitGroup.js` 先頭の責務定義 |  |  |
| A1-210 | 114「Phase 12-02。3章30.）」 | 「分割」のまとまりを足したのはPhase 12-02（3章30.への参照） | 消す:経緯 |  |  |  |
| A1-211 | 115「ステータスバーの表示の切り替えのまとまり」 | ステータスバーの表示の切り替えのまとまり | 消す:ソース | `js/palette/ViewToggleGroup.js` 先頭の責務定義 |  |  |
| A1-212 | 116「ステータスバーのスナップのまとまり（ON/OFFのボタンと単位のボタン）」 | ステータスバーのスナップのまとまり（ON/OFFのボタンと単位のボタン） | 消す:ソース | `js/palette/UnitSnapGroup.js` 先頭の責務定義 |  |  |
| A1-213 | 117「右のパネルの列の下のパネル（図形の一覧）のDOM（行・」 | 右のパネルの列の下のパネル（図形の一覧）のDOM（行・サムネイルの `<canvas>`・名前の欄・行のドラッグの表示（動かす行・入る場所の線）・描き込む先の印。表示とコールバックの通知のみ。importなし） | 消す:ソース | `js/palette/ItemListPanel.js` 先頭の責務定義・import（コード） |  |  |
| A1-214 | 117「Phase 11-02・11-03。3章28.）。」 | 図形の一覧のDOMを作ったのはPhase 11-02・11-03（3章28.への参照） | 消す:経緯 |  |  |  |
| A1-215 | 117「フォルダの行（三角・フォルダの絵・字下げ・選ばれている/」 | フォルダの行（三角・フォルダの絵・字下げ・選ばれている/中が選ばれている/見えない行の印の見た目）と、パネル下端の「フォルダを作る」ボタン `#item-list-add-group` への配線（`onGroupToggle`・`onAddGroup`）がある | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel` クラスのJSDoc（96・97・110・112行） |  |  |
| A1-216 | 117「Phase 11-04aで、フォルダの行（三角・」 | Phase 11-04aでフォルダの行とボタンの配線を足した | 消す:経緯 |  |  |  |
| A1-217 | 117「Phase 11-04bで、行のドラッグの線を行の字下げに合わせて出し」 | 行のドラッグの線を行の字下げに合わせて出し（`showDropMark` の `edge`＝`before`／`after`／`inside` と `indent`。クラス `drop-before`・`drop-after`・`drop-inside`・`--drop-indent`）、描き込む先の線（`RowView.insertLine`。クラス `insert-line-before`／`insert-line-after`・`--insert-line-indent`）を出す | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel` クラスのJSDoc（19・105・106・160行） |  |  |
| A1-218 | 117「を足した（子要素は足していない）」 | Phase 11-04bで行のドラッグの線・描き込む先の線を足した（子要素は足していない） | 消す:経緯 |  |  |  |
| A1-219 | 117「すべての行の末尾に目と鍵のアイコン（」 | すべての行の末尾に目と鍵のアイコン（`.item-row-states` の中の `data-state-icon="visible"`・`"lock"` の2つの要素）があり、`item-hidden`・`is-off`・`is-on`・`is-inherited` のクラスを書き、通知 `onStateIconClick` がある（`.item-list` の子には足していない） | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel` クラスのJSDoc（90・113・114行） |  |  |
| A1-220 | 117「Phase 11-05で、すべての行の末尾に目と鍵」 | Phase 11-05で目と鍵のアイコンと `onStateIconClick` を足した（`.item-list` の子には足していない。importなしのまま） | 消す:経緯 |  |  |  |
| A1-221 | 117「Phase 12-04：複合パスのボタン`#item-list-compound`」 | 複合パスのボタン `#item-list-compound`（`onCompoundToggle`・`renderCompoundButton({ enabled, pressed })`）と、フォルダの行の絵への `is-compound` の付け外しがある | 消す:ソース | `js/palette/ItemListPanel.js` 先頭の責務定義・`ItemListPanel` クラスのJSDoc（25・62・98・112行） |  |  |
| A1-222 | 117「を足した。importなしのまま。Phase 13-01：」 | Phase 12-04で複合パスのボタンと `is-compound` を足した（importなしのまま） | 消す:経緯 |  |  |  |
| A1-223 | 117「Phase 13-01：コードは変えず、ルートの」 | Phase 13-01でコードは変えず、ルートの `#item-list-panel` が右のパネルの列の下のパネルになった（3章32.への参照） | 消す:経緯 |  |  |  |
| A1-224 | 118「右のパネルの列`#side-panel-column`のDOM（パネル・」 | 右のパネルの列 `#side-panel-column` のDOM（パネル・境目の並びの確認・見出しの `click` と境目の `mousedown` の通知・`is-collapsed`/`is-disabled` のクラスと高さの書き込み・生の実測値だけを返す `measure()`。パネルの中身・高さの規則・状態を知らない。importなし）。`wiring/SidePanelWiring` だけが使う | 消す:ソース | `js/palette/SidePanelColumn.js` 先頭の責務定義・`js/palette/SidePanelColumn.js` `measure`（191行）のJSDoc・import（コード）・使う側は各ファイルのimport（コード） | 13_palette.md:99・13_palette.md:101 |  |
| A1-225 | 118「Phase 13-01。3章32.）。」 | 右のパネルの列のDOMを作ったのはPhase 13-01（3章32.への参照） | 消す:経緯 |  |  |  |
| A1-226 | 118「自己完結するUI部品をここに追加する」 | palette/ には自己完結するUI部品を追加する（palette/ の構成の約束） | 残す:1章 |  |  |  |
| A1-227 | 118「（`PaletteLauncher.js`はPhase 13-01で消した）」 | `PaletteLauncher.js` をPhase 13-01で消した | 消す:経緯 |  | 02_main.md:20・PROJECT_ARCHITECTURE.md:1096 |  |
