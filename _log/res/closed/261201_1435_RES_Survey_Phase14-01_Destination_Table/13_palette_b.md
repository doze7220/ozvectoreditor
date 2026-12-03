# 13_palette.md 後半（ツールバーの位置づけ〜SidePanelColumn.js）の行き先の表

* 元の資料: `./_doc/arch/13_palette.md`
* 表が覆う行の範囲: 74〜105行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 13-501 | 74「**ツールバーの位置づけ**：頻繁に使う操作」 | ツールバーは頻繁に使う操作（削除・結合・取り消し/やり直し等）を置く場所である。 | 移す:先頭 | `index.html`（ツールバーのCSSコメント`.toolbar`の箇所。456行付近） |  |  |
| 13-502 | 74「（Phase 13-01で、開閉式パレットの呼び出し口」 | 開閉式パレットの呼び出し口（🧰・📁）をなくした経緯。 | 消す:経緯 |  |  |  |
| 13-503 | 74「続けてオプションバー（選択中で変えられる図形・新しく描く図形のスタイル」 | ツールバーの後にオプションバーを置き、スタイル・位置・大きさ・変形・整列・分布の入力を並べる。 | 消す:ソース | `index.html`（コード。`#option-style-group`〜`#option-split-group`の並び） |  |  |
| 13-504 | 74「大きさ・角度・基準点・反転（Phase 10-03）」 | 大きさ・角度・基準点・反転を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-505 | 74「ツールバーは2行（1行目＝メニューバーの行」 | ツールバーは2行で、1行目はメニューバーの行（操作のボタン・スタイル）、2行目はオプションバーの行（位置・大きさ・変形・整列・分布・角・分割）。 | 消す:ソース | `index.html`（`.toolbar`のCSSコメント。456行。各行の中身はコード。978・989行の`.toolbar-row`の中） |  |  |
| 13-506 | 74「Phase 10-03。分割はPhase 12-02」 | 2行にしたPhase・分割を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-507 | 74「（ビューのリセット・倍率・キャンバス名はステータスバー）」 | ビューのリセット・倍率・キャンバス名はステータスバーにある。 | 消す:ソース | `index.html`（コード。`#status-bar`の中の`#canvas-name-display`・`#view-zoom-display`ほか。1075〜1095行） |  |  |
| 13-508 | 74「頻繁には使わない機能は、右のパネルの列へパネルを足して置く」 | 頻繁には使わない機能は、右のパネルの列へパネルを足して置く（`SidePanelColumn`・`01_index_html.md`の「右のパネルの列」を参照）。 | 移す:先頭 | `index.html`（右のパネルの列のCSSコメント`.side-panel-column`の箇所。52行付近） |  |  |
| 13-509 | 74「（本サブフェイズでは足していない」 | 本サブフェイズではパネルを足していないという記録。 | 消す:経緯 |  |  |  |
| 13-510 | 74「項目は`<div class="toolbar-group">`のまとまりごとに足し」 | 項目はまとまり（`.toolbar-group`）ごとに足す。 | 消す:ソース | `index.html`（`.toolbar`のCSSコメント「項目は行（.toolbar-row）の中にまとまり（.toolbar-group）ごとに足す」。456行） |  |  |
| 13-511 | 74「既存のまとまりは変えない」 | 既存のまとまりは変えないという記録。 | 消す:経緯 |  |  |  |
| 13-512 | 75「**CanvasPalette.js**：キャンバスパレット（ルート要素は」 | ルート要素は`#canvas-list-panel`（右のパネルの列のキャンバスの一覧のパネル）。 | 消す:ソース | `js/palette/CanvasPalette.js` `CanvasPalette`（クラスJSDocと`constructor`の`rootElement`） |  |  |
| 13-513 | 75「Phase 13-01で、フロートウィンドウの」 | ルート要素をフロートウィンドウから移した経緯と、名前を変えていないこと。 | 消す:経緯 |  |  |  |
| 13-514 | 75「（一覧・名前の変更・削除・ファイルを開く／インポートの選択の小窓」 | キャンバスパレットの責務（一覧・名前の変更・削除・選択の小窓を開く入口・保存状態とファイル操作の通知の表示）。 | 消す:ソース | `js/palette/CanvasPalette.js`（先頭の責務定義） |  |  |
| 13-515 | 75「新規作成・出力（JS）・開く・インポートのボタンは持たず」 | 新規作成・出力（JS）・開く・インポートのボタンは持たず、メニューの項目が呼ぶ。作業ファイルの出力は無い。 | 移す:先頭 | `js/palette/CanvasPalette.js` |  |  |
| 13-516 | 75「Interrupt 261129_1347」 | Interruptへの参照。 | 消す:経緯 |  |  |  |
| 13-517 | 75「操作と表示の規則はクラスJSDocを正とする」 | 操作と表示の規則はクラスJSDocを正とする。 | 残す:3章 |  | PROJECT_ARCHITECTURE.md:9 |  |
| 13-518 | 76「**公開メソッド**：`render`（引数は」 | `render`の引数は`CanvasFileOperations.getState()`の戻り値。 | 消す:ソース | `js/palette/CanvasPalette.js` `CanvasPalette.render`（`@param`） |  |  |
| 13-519 | 76「`confirmOpenUnsaved`（新しい記録を書けないとき」 | `confirmOpenUnsaved`は新しい記録を書けないときの確認の小窓で、`main.js`が`CanvasLibrary`へ注入する。 | 消す:ソース | `js/palette/CanvasPalette.js` `CanvasPalette.confirmOpenUnsaved`（注入は`js/main.js`:535のコード） |  |  |
| 13-520 | 76「`openFilePicker()`／`openImportPicker()`（」 | `openFilePicker()`・`openImportPicker()`は非表示のfile入力の`click()`を同期的に呼び、利用者の操作の中で呼ぶ。選ばれたファイルは`change`で取り出して`value`を空にし`blur()`して渡す。 | 消す:ソース | `js/palette/CanvasPalette.js` `CanvasPalette.openFilePicker`・`CanvasPalette.openImportPicker`（クラスJSDoc「操作」） |  |  |
| 13-521 | 77「**知らないこと**：`CanvasLibrary`・`VectorModel`・図形データ・IndexedDB。importを持たない」 | `CanvasLibrary`・`VectorModel`・図形データ・IndexedDBを参照せず、importを持たない。 | 消す:ソース | `js/palette/CanvasPalette.js` `CanvasPalette`（クラスJSDoc） |  |  |
| 13-522 | 77「`File`は不透明に渡し、中身・名前を読まない」 | `File`は不透明に渡し、中身・名前を読まない。 | 消す:ソース | `js/palette/CanvasPalette.js` `CanvasPaletteActions`（`onOpenFile`）・`CanvasPalette`（クラスJSDoc「操作」） |  |  |
| 13-523 | 77「読み込みの判定・空の名前等の受理判定を持たない」 | 読み込みの判定・空の名前等の受理判定は`CanvasFileOperations`・`CanvasLibrary`側にあり、本クラスは持たない。 | 移す:JSDoc | `js/palette/CanvasPalette.js` `CanvasPalette`（クラスJSDoc。空文字等の判定が`CanvasLibrary`側にあることは`CanvasPaletteActions`の`onRename`にあるが、読み込みの判定が`CanvasFileOperations`側にあることは無い） |  |  |
| 13-524 | 77「パネルの開閉・高さ・`×`は持たない」 | パネルの開閉・高さ・`×`は持たない（見出しの折りたたみ・境目は`SidePanelColumn`・`SidePanelWiring`、一覧の初期の高さ＝5行と最小の高さ＝1行は`index.html`のCSSの変数、決めた後の高さは`SidePanelColumn.setScrollHeights`が書く）。 | 移す:JSDoc | `js/palette/CanvasPalette.js` `CanvasPalette`（クラスJSDoc） |  |  |
| 13-525 | 78「**契約**：一覧の並びは`CanvasLibrary`が決め」 | 一覧の並びは`CanvasLibrary`が決め、パレットは受け取った順に表示する。 | 消す:ソース | `js/palette/CanvasPalette.js` `CanvasLibraryState`（`canvases`） |  |  |
| 13-526 | 78「文言の対応表`ISSUE_MESSAGES`」 | 文言の対応表`ISSUE_MESSAGES`・`FILE_NOTICE_MESSAGES`はこのファイルが唯一の定義箇所。 | 消す:ソース | `js/palette/CanvasPalette.js` `ISSUE_MESSAGES`・`FILE_NOTICE_MESSAGES`（JSDoc「対応表はこのファイルにのみ持つ」。2章には当たらない：文言を表示するのはこのパネルだけで、置き場が1つしか考えられない） | PROJECT_ARCHITECTURE.md:660 |  |
| 13-527 | 78「名前は`textContent`のみで設定し`innerHTML`は使わない」 | 名前は`textContent`のみで設定し`innerHTML`は使わない（利用者の入力をHTMLとして解釈しないため）。 | 消す:ソース | `js/palette/CanvasPalette.js` `CanvasPalette`（クラスJSDoc「表示の規則」） |  |  |
| 13-528 | 78「行のボタン（開く・✎・🗑）を`disabled`にするかは」 | 行のボタンを`disabled`にするかは注入の`isManageLocked(state)`だけで決め、`main.js`が`core/MenuItemRules.isCanvasManageLocked`を渡す。本クラスはロックの式を持たない。 | 消す:ソース | `js/palette/CanvasPalette.js` `CanvasPaletteActions`（`isManageLocked`）・`CanvasPalette`（クラスJSDoc「表示の規則」） |  |  |
| 13-529 | 78「コンストラクタの注入は`{ onOpen, onRename」 | コンストラクタの注入は`{ onOpen, onRename, onDelete, onOpenFile, onImportFile, isManageLocked }`で、関数でなければ`Error`。 | 消す:ソース | `js/palette/CanvasPalette.js` `CanvasPalette.constructor`（`@throws`）・`CanvasPaletteActions` |  |  |
| 13-530 | 79「**二重定義**：typedef`CanvasLibraryState`は」 | typedef`CanvasLibraryState`・`FileNotice`は`CanvasLibrary.js`・`CanvasFileOperations.js`と同じ内容を持ち、形を変えるときは両方を揃える。 | 消す:ソース | `js/palette/CanvasPalette.js` `CanvasLibraryState`・`FileNotice` |  |  |
| 13-531 | 80「**MenuBar.js**：メニューバー（`#menu-bar`の中の」 | メニューバーのDOMの生成と、開閉・項目の状態の表示、押下・ホバーのコールバックへの通知を担い、開閉の判断と項目の処理は注入されたコールバックへ委ねる（流れは`PROJECT_ARCHITECTURE.md`3章33.）。 | 消す:ソース | `js/palette/MenuBar.js`（先頭の責務定義） |  |  |
| 13-532 | 80「`VectorModel`・図形データ・選択状態・`InputTracker`」 | `VectorModel`・図形データ・選択状態・`InputTracker`・`HistoryManager`を知らない。 | 移す:JSDoc | `js/palette/MenuBar.js` `MenuBar`（クラスJSDoc） |  |  |
| 13-533 | 81「**公開メソッド**：`render({ openMenuId, itemStates })`のみ」 | 公開メソッドは`render`のみ。`openMenuId`で開いているプルダウン・名前の`active`・覆い・`is-menu-open`を切り替え、`itemStates`があれば項目の`disabled`と✓を書く。無い項目idは触らず、配線されていなければ何もしない。 | 消す:ソース | `js/palette/MenuBar.js` `MenuBar.render`・`MenuBarRenderState` |  |  |
| 13-534 | 82「**注入**：コンストラクタ`(hostElement, {」 | コンストラクタは`hostElement`（`header#toolbar`）と4つのコールバックを受け取り、`#menu-bar`・`#menu-backdrop`が無ければ`console.warn`して配線せず、コールバックが関数でなければ`Error`。 | 消す:ソース | `js/palette/MenuBar.js` `MenuBar.constructor`・`MenuBarOptions` |  |  |
| 13-535 | 82「`menus`は`core/MenuItemRules.MENU_DEFINITIONS`と同じ形」 | `menus`は`MENU_DEFINITIONS`と同じ形で、`palette/`はimportを持たないため形を二重に定義し、形を変えるときは両方を揃える。 | 消す:ソース | `js/palette/MenuBar.js` `MenuBarMenu`・`MenuBarItem`・`MenuBarSeparator` |  |  |
| 13-536 | 83「**構成と操作**：メニューごとに`div.menu`」 | メニューごとに`div.menu`（名前`button.menu-name`・`div.menu-dropdown`）を作り、項目は`button.menu-item`・区切りは`div.menu-separator`で、`innerHTML`は使わない。名前の`click`・`mouseenter`、項目の`click`で各コールバックへ通知する。 | 消す:ソース | `js/palette/MenuBar.js` `MenuBar`（クラスJSDoc「構成」「操作」）・`MenuBar.#buildMenus` |  |  |
| 13-537 | 83「名前・項目は押したら`blur()`する」 | 名前・項目は押したら`blur()`する（フォーカスが残って`Tab`・`Space`を奪わないため）。 | 移す:JSDoc | `js/palette/MenuBar.js` `MenuBar`（クラスJSDoc「操作」。`blur()`はあるが理由が無い） |  |  |
| 13-538 | 83「覆いの`mousedown`は常に外の押下」 | 覆いの`mousedown`は常に外の押下、`#menu-bar`の`mousedown`は開いている間だけ名前・プルダウンの外なら外の押下として扱い、どちらも`preventDefault()`して`onOutsidePress()`を呼ぶ。 | 消す:ソース | `js/palette/MenuBar.js` `MenuBar`（クラスJSDoc「操作」）・`MenuBar.#bindOutsidePress` |  |  |
| 13-539 | 83「名前・項目に`aria-pressed`・`aria-checked`は付けない」 | 名前・項目に`aria-pressed`・`aria-checked`は付けない（`FocusKeyYieldRules`の`isToggleButtonElement`が真になり、フォーカス中の`Space`がパンにならなくなるため）。 | 移す:JSDoc | `js/palette/MenuBar.js` `MenuBar`（クラスJSDoc「構成」。「`Space`のパンを保つため」はあるが`isToggleButtonElement`の理由が無い） |  |  |
| 13-540 | 83「位置・寸法は`index.html`のCSS」 | 位置・寸法は`index.html`のCSSが決め、本クラスは書かない。 | 消す:ソース | `js/palette/MenuBar.js` `MenuBar`（クラスJSDoc「表示」） |  |  |
| 13-541 | 84「**知らないこと**：開閉の規則（`core/MenuBarRules`）」 | 開閉の規則は`core/MenuBarRules`、項目の押せる/押せない・✓の判定と項目の定義は`core/MenuItemRules`、開いているメニューの状態の持ち主は`wiring/MenuBarWiring`で、ここは直近の`render`の`openMenuId`の控えだけを持つ。 | 移す:JSDoc | `js/palette/MenuBar.js` `MenuBar`（クラスJSDoc。「開閉の状態は持たない」はあるが、各規則・持ち主のファイル名が無い） |  |  |
| 13-542 | 84「importを持たない。」 | importを持たない。 | 消す:ソース | `js/palette/MenuBar.js`（コード。importが無い） |  |  |
| 13-543 | 85「**使う側**：`wiring/MenuBarWiring`だけ」 | 使う側は`wiring/MenuBarWiring`だけ（生成して持つ）。 | 消す:ソース | `js/wiring/MenuBarWiring.js`（コード。77行の`new MenuBar`。`MenuBar`を生成するのはここだけ） |  |  |
| 13-544 | 86「**テスト**：なし（DOM。」 | `MenuBar`にはDOMのため自動テストが無いという確認の状況。 | 消す:経緯 |  |  |  |
| 13-545 | 86「判定・計算は`core/MenuBarRules`・`core/MenuItemRules`にあり」 | 判定・計算は`core/MenuBarRules`・`core/MenuItemRules`にあり、そちらにテストがある。 | 消す:ソース | `test/core/MenuBarRules.test.js`・`test/core/MenuItemRules.test.js`（コード。テストのファイルが存在する） |  |  |
| 13-546 | 87「**ItemListPanel.js**：右のパネルの列の下の図形の一覧」 | 右のパネルの列の下の図形の一覧のパネル（`#item-list-panel`内の`#item-list`）の行の表示（差分の反映）・スクロール・サムネイル用`<canvas>`の提供・名前の欄の出し入れを担う（流れは`PROJECT_ARCHITECTURE.md`3章28.）。 | 消す:ソース | `js/palette/ItemListPanel.js`（先頭の責務定義）・`ItemListPanel`（クラスJSDoc「構成」の名前の編集） |  |  |
| 13-547 | 87「Phase 13-01で右端のパネルから」 | 右端のパネルから列のパネルになった経緯と、コードを変えていないこと。 | 消す:経緯 |  |  |  |
| 13-548 | 87「（Phase 11-02で新設。Phase 11-04aでフォルダの行」 | 新設・フォルダの行・描き込む先の線・目と鍵のアイコンを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-549 | 88「`render(rows)`（`rows`＝」 | `render(rows)`の引数`rows`の各項目（`id`・`name`・`selected`・`insertTarget`・省ける項目の既定値と、`item-hidden`・`is-off`・`is-inherited`・`is-on`のクラスの書き分け、`insertLine`のクラスとカスタムプロパティ）。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListRowView`・`ItemListPanel.render` |  |  |
| 13-550 | 88「`insertTarget`は描き込む先の印を出す行か＝Phase 11-03」 | `insertTarget`を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-551 | 88「Phase 11-04aで足した後ろの6項目と」 | 後ろの6項目・`insertLine`を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-552 | 88「Phase 11-05で足した最後の5項目」 | 最後の5項目を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-553 | 88「`getSelectedRowIds()`（表示中の」 | `getSelectedRowIds()`は表示中の`selected`か`selected-in-group`の行のidを上から返す。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel.getSelectedRowIds` |  |  |
| 13-554 | 88「`wiring/`が「選択が変わったか」を決める比較に使う」 | `getSelectedRowIds`は`wiring/`が「選択が変わったか」を決める比較に使う。 | 移す:JSDoc | `js/palette/ItemListPanel.js` `ItemListPanel.getSelectedRowIds`（使う側は`js/wiring/ItemListWiring.js`:201。JSDocには使い道が無い） |  |  |
| 13-555 | 88「`getMarkedRowId()`（今の表示で」 | `getMarkedRowId()`は描き込む先の印・見えない行の印・描き込む先の線のどれかを出している最初の行のidを返す（無ければ`null`）。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel.getMarkedRowId` |  |  |
| 13-556 | 88「Phase 11-04aで`getInsertMarkId()`から置き換えた」 | `getInsertMarkId()`から置き換えたPhaseの記録（旧称）。 | 消す:経緯 |  |  |  |
| 13-557 | 88「`setDraggedRows(ids)`（その行へ」 | `setDraggedRows(ids)`は行へ`dragging`、一覧へ`row-dragging`のクラスを書き、空なら消す。一覧に無い行のidは飛ばす。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel.setDraggedRows` |  |  |
| 13-558 | 88「`showDropMark(mark)`（`{ id, edge:」 | `showDropMark(mark)`は`drop-before`／`drop-after`／`drop-inside`のクラスと`--drop-indent`を書き、`null`・一覧に無い行なら今までの表示を消す。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel.showDropMark`・`ItemListPanel`（クラスJSDoc「行のドラッグの表示」） |  |  |
| 13-559 | 88「Phase 11-04bで`inside`・`indent`を足した」 | `inside`・`indent`を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-560 | 88「`getListArea()`（`{ left, right」 | `getListArea()`は一覧の箱の位置と寸法（クライアント座標px）を返し、`ListDragRules`の`area`に使う。配線されていなければ全て0。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel.getListArea`・`ItemListArea`（`js/wiring/ItemListRowDrag.js`:201の`area`） |  |  |
| 13-561 | 88「`getViewport()`（`{ scrollTop, height」 | `getViewport()`は`{ scrollTop, height, rowHeight }`を返し、`rowHeight`は最初の行の`offsetHeight`で0行なら0。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel.getViewport`・`ItemListViewport` |  |  |
| 13-562 | 88「`setScrollTop(top)`・`getThumbnailCanvas(id)`」 | `setScrollTop(top)`・`getThumbnailCanvas(id)`（行が無い・フォルダの行なら`null`）・`startNameEdit(id, name)`・`cancelNameEdit()`の存在。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel.setScrollTop`・`getThumbnailCanvas`・`startNameEdit`・`cancelNameEdit` |  |  |
| 13-563 | 89「**複合パスのボタンと絵（Phase 12-04。」 | 複合パスのボタンと絵を足したPhaseの記録の見出し（`PROJECT_ARCHITECTURE.md`3章28.・31.を参照）。 | 消す:経緯 |  |  |  |
| 13-564 | 89「(1) `rows`の`compound`（フォルダの行だけ使う。省けば偽」 | `rows`の`compound`は複合パスのフォルダか（フォルダの行だけ使う。省けば偽。値は`core/ItemRowRules`が決める）。真ならフォルダの絵に`is-compound`を付ける（絵の見た目はCSS）。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListRowView`（`compound`）・`js/core/ItemRowRules.js`（`compound`のtypedef。24・51行） |  |  |
| 13-565 | 89「行の控えに絵の要素`iconElement`と書いた`compound`」 | 行の控えに絵の要素`iconElement`と`compound`（初めは`null`＝未描画）を持ち、値が変われば付け外しし、変わらなければDOMに触れない。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListRowEntry`（`iconElement`・`compound`）・`ItemListPanel.render` |  |  |
| 13-566 | 89「(2) 注入された必須のコールバック`onCompoundToggle()`」 | 必須のコールバック`onCompoundToggle()`は、複合パスのボタン`#item-list-compound`のクリックで`blur()`してから呼ぶ。ボタンが無ければ配線しない。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanelOptions`（`onCompoundToggle`）・`ItemListPanel.constructor`（コード） |  |  |
| 13-567 | 89「(3) 公開メソッド`renderCompoundButton({ enabled, pressed })`」 | `renderCompoundButton`はボタンの`disabled`と`aria-pressed`を書くだけで、押せるかの判断は持たない（`wiring/ItemListWiring`が`core/GroupCommandRules.resolveCompoundButtonState`の結果を渡す）。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel.renderCompoundButton`・`js/wiring/ItemListWiring.js`（`resolveCompoundButtonState`のimport。27行と先頭の責務定義） |  |  |
| 13-568 | 89「importなしのまま。」 | importなしのままという比較と、DOMのためテストを置かずテストプレイで確かめるという確認の状況。 | 消す:経緯 |  |  |  |
| 13-569 | 90「**注入**：第1引数はルート要素、第2引数は`{ thumbnailSize」 | 第1引数はルート要素、第2引数は`{ thumbnailSize, onScroll, onRowPress, … onCompoundToggle }`。各コールバック（`onStateIconClick(id, icon, event)`の`icon`は`'visible'`・`'lock'`、`onGroupToggle(id)`は三角のクリック、`onAddGroup()`はフォルダを作るボタンのクリック）が関数でなければ`Error`、`#item-list`が見つからなければ`console.warn`して配線せず、以後の公開メソッドは何もしない。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanelOptions`・`ItemListPanel.constructor`（`@throws`） |  |  |
| 13-570 | 90「はPhase 11-05で足した必須のコールバック」 | `onStateIconClick`・`onRowPress`・`onGroupToggle`・`onAddGroup`を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-571 | 90「`onCompoundToggle`（Phase 12-04。」 | `onCompoundToggle`を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-572 | 91「**構成**：図形の行は`<div class="item-row" data-item-id>`」 | 図形の行は`div.item-row[data-item-id]`の中に`canvas.item-row-thumbnail`（CSS上の大きさは`thumbnailSize`）と`span.item-row-name`（名前は`textContent`・`title`だけで書き、`innerHTML`を使わない）。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDoc「構成」） |  |  |
| 13-573 | 91「（Phase 11-05）`<span class=」 | すべての行の末尾に目と鍵のアイコンを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-574 | 91「その中に目`<span class="item-row-state item-row-eye"」 | すべての行の末尾に`span.item-row-states`があり、目（`data-state-icon="visible"`）・鍵（`data-state-icon="lock"`）を作る。`.item-list`の子には足さず、`tabindex`なし、`title`は目＝「表示/非表示（Alt+クリックでこの行だけ表示）」・鍵＝「ロック」。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDoc「構成」）・`ItemListPanel.#createRow`（コード。`title`の文言と`tabindex`の無いこと） |  |  |
| 13-575 | 91「名前の欄は行の末尾ではなく名前の`<span>`の直後へ入れる」 | 名前の欄は名前の`<span>`の直後へ入れる（`nameElement.after(input)`）。アイコンが右端のまま崩れないため。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDoc「構成」の名前の編集）・`ItemListPanel.startNameEdit` |  |  |
| 13-576 | 91「`<div class="item-row item-row-group" data-item-id>`」 | フォルダの行は`div.item-row.item-row-group`の中に三角`span.item-row-toggle`（`▸`閉じている／`▾`開いている。空のフォルダは`visibility: hidden`）・絵`span.item-row-folder-icon`・名前`span.item-row-name`を持ち、サムネイルの`canvas`は無い。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDoc「構成」） |  |  |
| 13-577 | 91「**フォルダの行**（Phase 11-04a）」 | フォルダの行を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-578 | 91「字下げはカスタムプロパティ`--row-indent`（px）を行へ書き」 | 字下げはカスタムプロパティ`--row-indent`（px）を行へ書き、CSSが左の余白に足す。弱い選択は`.selected-in-group`、見えない行の印は`.has-hidden-mark`。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDoc「構成」） |  |  |
| 13-579 | 91「行の要素は、同じidで`kind`が変わったときだけ作り直す」 | 行の要素は、同じidで`kind`が変わったときだけ作り直す（編集中なら控えを先に捨てる）。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDoc「構成」）・`ItemListPanel.render` |  |  |
| 13-580 | 91「三角のクリック（`.item-row-toggle`の中）は`onGroupToggle(id)`だけを呼び」 | 三角のクリックは`onGroupToggle(id)`だけを呼び`onRowClick`を呼ばない。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanelOptions`（`onGroupToggle`） |  |  |
| 13-581 | 91「三角・アイコンは`.item-row-name`の外なので」 | 三角・アイコンは`.item-row-name`の外なのでダブルクリックでも名前の編集に入らない。 | 消す:ソース | `js/palette/ItemListPanel.js`（コード。`dblclick`は`.item-row-name`の中だけで`onNameEditRequest`を呼ぶ。258〜263行） |  |  |
| 13-582 | 91「三角の描画内容（`collapsed`・`canToggle`）は控えの初期値を`null`」 | 三角の描画内容（`collapsed`・`canToggle`）は控えの初期値を`null`（未描画）にし、最初の`render`で必ず書く。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListRowEntry`（`collapsed`・`canToggle`） |  |  |
| 13-583 | 91「選ばれた行は`.selected`、描き込む先の印の行は」 | 選ばれた行は`.selected`、描き込む先の印の行は`.insert-target`、動かしている行は`.dragging`、入る場所の線を出す行は`.drop-before`／`.drop-after`（疑似要素で描く。線は`left: var(--drop-indent, 0px)`）、フォルダの中へ入れる行は`.drop-inside`、描き込む先の線を出す行は`.insert-line-before`／`.insert-line-after`（青の破線。ドラッグ中は出さない）。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDoc「行のドラッグの表示」）・`ItemListPanel.render`（コード）・`index.html`（CSSのコメント。268行の`left: var(--drop-indent, 0px)`・280行の描き込む先の線のコメント） |  |  |
| 13-584 | 91「（Phase 11-03）、動かしている行は」 | 描き込む先の印を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-585 | 91「線の字下げで入る深さが分かる。Phase 11-04b）」 | ドラッグの線の字下げを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-586 | 91「疑似要素を取り合わないため。Phase 11-04b）」 | 描き込む先の線を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-587 | 91「（**`.item-list`の子に要素を足さない**（フォルダを作るボタンは」 | `.item-list`の子に要素を足さない。フォルダを作るボタンは`.item-list`の外の`.item-list-footer`に置き、`#item-list-add-group`は`rootElement`内で解決し、無ければ配線せず、`click`で`blur()`してから`onAddGroup()`を呼ぶ。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDoc「構成」）・`ItemListPanel.constructor`（コード） |  |  |
| 13-588 | 91「＝`render`の並べ替え・`getSelectedRowIds`が子＝行を前提にしているため」 | `.item-list`の子に要素を足さない理由は、`render`の並べ替え・`getSelectedRowIds`が子＝行を前提にしているため。 | 移す:JSDoc | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDoc「構成」。禁止はあるが理由が無い） |  |  |
| 13-589 | 91「**`render`は差分だけをDOMへ反映する**」 | `render`は差分だけをDOMへ反映する。idごとの行の要素を持ち回り、名前・選択の見た目は変わった行だけ書き、並びが同じならDOMの並びに触れない。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel.render`・`ItemListPanel`（クラスJSDoc「構成」） |  |  |
| 13-590 | 91「図形を変えない通知（ホバー等）ではDOMへの書き込みが0」 | 図形を変えない通知（ホバー等）ではDOMへの書き込みが0になる。 | 移す:JSDoc | `js/palette/ItemListPanel.js` `ItemListPanel.render`（差分だけ書くことはあるが、通知で書き込みが0になる記述が無い） |  |  |
| 13-591 | 91「行の要素を作り直さないことは、ダブルクリック」 | 行の要素を作り直さないことは、ダブルクリック（2回のクリックの間に同期が走る）が成り立つ前提でもある。 | 移す:JSDoc | `js/palette/ItemListPanel.js` `ItemListPanel.render` |  |  |
| 13-592 | 92「**イベント**：`#item-list`への委譲。`mousedown`→`onRowPress」 | `mousedown`で`onRowPress(id, MouseEvent, isEditingRow, isOnStateIcon)`を呼び、第4引数は押したのが目・鍵のアイコンの上か。名前の欄の中・修飾キー付き・左以外のボタンでも呼び、`preventDefault()`しない。押したアイコンの要素は控える。行の無い所では呼ばない。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanelOptions`（`onRowPress`）・`ItemListPanel.constructor`（コード。`mousedown`の控え） |  |  |
| 13-593 | 92「押下のたびにclick抑止の残りを消せるようにするため」 | 行の上の押下のたびに呼ぶのは、押下のたびにclick抑止の残りを消せるようにするため。 | 移す:JSDoc | `js/palette/ItemListPanel.js` `ItemListPanelOptions`（`onRowPress`。呼ぶ条件はあるが理由が無い） |  |  |
| 13-594 | 92「行のドラッグの規則`canStartRowDrag`へ渡るだけ」 | `isOnStateIcon`は行のドラッグの規則`canStartRowDrag`へ渡るだけ。 | 消す:ソース | `js/wiring/ItemListWiring.js`（行の押下を処理するメソッドのJSDoc。229行）・`js/core/ItemListRules.js` `canStartRowDrag`（69行。`isOnStateIcon`） |  |  |
| 13-595 | 92「通知自体は今までどおり行う」 | 通知自体は今までどおり行うという過去の形との比較。 | 消す:経緯 |  |  |  |
| 13-596 | 92「（Phase 11-05：まず控えを」 | `click`の扱いを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-597 | 92「**控えがある（押したのがアイコン）か`event.target`」 | `click`では、まず控えを`null`へ戻し、控えがあるか`event.target`がアイコンの中なら行のクリックにしない。控えと`event.target`のアイコンが同じ要素のときだけ`preventDefault()`して`onStateIconClick`を呼び、アイコンから引いて名前の上で離しても選択は変わらない。名前の欄の中・欄の中で始まった`click`・行の無い所は呼ばない。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanelOptions`（`onStateIconClick`・`onRowClick`）・`ItemListPanel.constructor`（コード。`click`の処理とそのコメント） |  |  |
| 13-598 | 92「`dblclick`（`.item-row-name`の上）→`onNameEditRequest」 | `.item-row-name`の上の`dblclick`で`onNameEditRequest(id, MouseEvent)`を呼ぶ。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanelOptions`（`onNameEditRequest`） |  |  |
| 13-599 | 92「`mousemove`→`onRowHover(id)`（行の無い所では`null`）」 | `mousemove`で`onRowHover(id)`（行の無い所は`null`）、`mouseleave`で`onRowHover(null)`を呼ぶ。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanelOptions`（`onRowHover`） |  |  |
| 13-600 | 92「`scroll`→`onScroll()`」 | `scroll`で`onScroll()`を呼ぶ。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanelOptions`（`onScroll`） |  |  |
| 13-601 | 92「`mouseover`ではなく`mousemove`を使うのは」 | `mouseover`ではなく`mousemove`を使うのは、キーでのモード切り替え・取り消し等でホバーが消えた後も、カーソルが動けば当て直されるため。 | 移す:JSDoc | `js/palette/ItemListPanel.js` `ItemListPanelOptions`（`onRowHover`。`mousemove`の理由が無い） |  |  |
| 13-602 | 92「**フォーカス**：パネル・行に`tabindex`を付けず」 | パネル・行に`tabindex`を付けず、`mousedown`を`preventDefault()`しない（数値の欄などの確定を妨げない）。`#item-list`が`focus`を受けたら自分で`blur()`する。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel.constructor`（コード。225〜227行のコメント） |  |  |
| 13-603 | 93「**名前の編集**：`startNameEdit`は行に`<input type="text"」 | `startNameEdit`は行に`input.item-row-name-input`を足して`<span>`を`hidden`にし、`value`に今の名前を入れて`focus()`→`select()`する。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel.startNameEdit` |  |  |
| 13-604 | 93「（`spellcheck`・`autocomplete`は切り、`maxlength`は付けない」 | `spellcheck`・`autocomplete`は切り、`maxlength`は付けない。長さは規則`normalizeItemName`が切る。 | 移す:JSDoc | `js/palette/ItemListPanel.js` `ItemListPanel.startNameEdit`（`normalizeItemName`は`js/core/ItemAttributeRules.js`:33。`maxlength`を付けない理由の記述が無い） |  |  |
| 13-605 | 93「`isTextInputElement`が真になるため、編集中はすべてのショートカット」 | 欄は`isTextInputElement`が真になるため、編集中はすべてのショートカット・スペースパンが働かない。 | 移す:JSDoc | `js/palette/ItemListPanel.js` `ItemListPanel.startNameEdit` |  |  |
| 13-606 | 93「（`KeyboardShortcuts`・`FocusKeyYieldRules`は変えていない」 | `KeyboardShortcuts`・`FocusKeyYieldRules`は変えていないという比較（`33_FocusKeyYieldRules.md`を参照）。 | 消す:経緯 |  |  |  |
| 13-607 | 93「`keydown`は注入された`resolveNameEditKey(key, isComposing)`に従い」 | `keydown`は注入された`resolveNameEditKey`に従い、`null`でなければ`preventDefault()`と`stopPropagation()`を呼んでから終える（欄を消すとフォーカスが`body`へ移り、同じ`keydown`が`document`へ届いて`Esc`が選択の解除を起こすため）。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel.startNameEdit`（コード。`keydown`のコメント）・`ItemListPanelOptions`（`resolveNameEditKey`） |  |  |
| 13-608 | 93「**出口は`#finishNameEdit(shouldCommit)`の1つ**」 | 出口は`#finishNameEdit(shouldCommit)`の1つで、控えを先に`null`にし、欄の値を読み、欄を除き、`<span>`を戻し、確定なら`onNameCommit`を呼ぶ。`blur`のハンドラは控えが自分の欄でなければ何もしない。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel.#finishNameEdit`・`ItemListPanel.startNameEdit`（`blur`のハンドラ） |  |  |
| 13-609 | 93「`blur`で確定する。確定は`isDragging()`もロック中も見ない」 | `blur`で確定する。確定は`isDragging()`もロック中も見ない（打った名前を失わないため）。 | 移す:JSDoc | `js/palette/ItemListPanel.js` `ItemListPanel.startNameEdit`（`blur`で確定することはコード。`isDragging()`・ロック中を見ない理由が無い） |  |  |
| 13-610 | 93「**編集中の行の要素はDOMの中で動かさない**」 | 編集中の行の要素はDOMの中で動かさない（動かすと`blur`が起きて確定してしまう）。`render`は並べ替えのとき編集中の行を固定し、ほかの行を動かし、編集中の欄の`value`に触れない。編集中の図形が行に無くなったときは、行の要素を除く前に控えを`null`にして確定せずに捨てる。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel.render`（コード。コメント）・`ItemListPanel`（クラスJSDoc「構成」） |  |  |
| 13-611 | 93「`cancelNameEdit()`（キャンバスの切り替え。」 | `cancelNameEdit()`は確定せずに捨てる。呼ぶのはキャンバスの切り替えのときで、同じidの図形があり得るため。 | 移す:JSDoc | `js/palette/ItemListPanel.js` `ItemListPanel.cancelNameEdit`（確定せずに捨てることはあるが、キャンバスの切り替えで呼ぶ理由が無い） |  |  |
| 13-612 | 94「**知らないこと**：図形・`VectorModel`・`InputTracker`・`HistoryManager`」 | 図形・`VectorModel`・`InputTracker`・`HistoryManager`を知らず、importを持たない。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDoc） |  |  |
| 13-613 | 94「操作モード・ロック中かどうか・選択の規則（受け取るのは」 | 操作モード・ロック中かどうか・選択の規則を知らない（受け取るのは`rows`の`selected`だけで、選択集合の写しを持たない）。 | 移す:JSDoc | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDoc。先頭の責務定義に「表示・ロックの規則は持たない」があるが、操作モード・選択の規則・写しを持たないことは無い） |  |  |
| 13-614 | 95「**使う側**：生成・購読・同期は`wiring/ItemListWiring`だけ」 | 生成・購読・同期は`wiring/ItemListWiring`だけが行う。 | 消す:ソース | `js/wiring/ItemListWiring.js`（先頭の責務定義。コード。115行の`new ItemListPanel`） |  |  |
| 13-615 | 95「`wiring/ItemListRowDrag`も、`ItemListWiring`から注入された」 | `wiring/ItemListRowDrag`も、`ItemListWiring`から注入された`panel`のメソッドを呼ぶ。 | 消す:ソース | `js/wiring/ItemListRowDrag.js`（`constructor`の`deps.panel`。56・65行） |  |  |
| 13-616 | 96「**注意**：`#finishNameEdit`以外から欄を除かない」 | `#finishNameEdit`以外から欄を除かない。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel.#finishNameEdit`（「名前の編集の唯一の出口」） |  |  |
| 13-617 | 96「並べ替えで編集中の行の要素を動かさない」 | 並べ替えで編集中の行の要素を動かさない。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDoc「構成」）・`ItemListPanel.render`（コード。コメント） |  |  |
| 13-618 | 96「`showDropMark`・`render`の線は行のクラスと」 | `showDropMark`・`render`の線は行のクラスとカスタムプロパティだけを書き、`.item-list`の子に要素を足さない。 | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDoc「行のドラッグの表示」） |  |  |
| 13-619 | 97「**テスト**：なし（DOM。`_doc/arch/16_test.md`の」 | `ItemListPanel`にはDOMのため自動テストが無いという確認の状況（`16_test.md`の「テストできない箇所（11-02の追加）」を参照）。 | 消す:経緯 |  |  |  |
| 13-620 | 98「**SidePanelColumn.js**：右のパネルの列（`#side-panel-column`。」 | 右のパネルの列のDOMの取得・見出しと境目のイベントの通知・開閉と境目の可否のクラスの書き込み・スクロールする部分の高さの書き込み・生の実測値の読み取りを担う。 | 消す:ソース | `js/palette/SidePanelColumn.js`（先頭の責務定義） |  |  |
| 13-621 | 98「Phase 13-01で新設」 | 新設したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-622 | 98「パネルの中身・高さの規則・折りたたみの状態は知らない（`ItemListPanel`と同じ」 | パネルの中身・高さの規則・折りたたみの状態は知らず、表示とコールバックの通知のみの部品（`ItemListPanel`と同じ）。 | 消す:ソース | `js/palette/SidePanelColumn.js`（先頭の責務定義） |  |  |
| 13-623 | 99「**公開メソッド**：`getPanelCount()`」 | 公開メソッドは`getPanelCount()`・`setOpenStates(openFlags)`（`is-collapsed`）・`setSplitterStates(enabledFlags)`（`is-disabled`）・`measure()`・`setScrollHeights(heights)`。 | 消す:ソース | `js/palette/SidePanelColumn.js` `SidePanelColumn`（クラスJSDocの末尾）・`SidePanelColumn.getPanelCount`・`setOpenStates`・`setSplitterStates` |  |  |
| 13-624 | 100「**注入**：コンストラクタ`(columnElement, { onHeaderClick」 | コンストラクタは`columnElement`と`{ onHeaderClick, onSplitterPress }`を受け取り、関数でなければ`Error`。見出しの`click`・境目の`mousedown`で通知するだけで`preventDefault()`は呼ばず、importは持たない。 | 消す:ソース | `js/palette/SidePanelColumn.js` `SidePanelColumnOptions`・`SidePanelColumn.constructor`（`@throws`） |  |  |
| 13-625 | 101「**構成の検査**：列の直接の子を順に見て」 | 列の直接の子が「パネル・境目・パネル…」と交互に並び、各パネルが見出し・中身・`.side-panel-scroll`を持つことを確かめ、欠けていれば`console.warn`して配線せず、`measure()`は`{ columnHeight: 0, splitterHeights: [], panels: [] }`を返す。 | 消す:ソース | `js/palette/SidePanelColumn.js` `SidePanelColumn`（クラスJSDoc「構成」）・`SidePanelColumn.#resolveElements`・`SidePanelColumn.measure` |  |  |
| 13-626 | 102「**契約**：`measure()`は生の実測値だけを返す」 | `measure()`は生の実測値だけを返す（読むだけで書かない。足し引き・判定・`NaN`の置き換えをしない）。たたんでいるパネルも同じ4つを返す。 | 消す:ソース | `js/palette/SidePanelColumn.js` `SidePanelColumn.measure`・`SidePanelMeasure`・`SidePanelMeasureEntry` |  |  |
| 13-627 | 102「`availableHeight`・`chromeHeight`は配線が規則の」 | `availableHeight`・`chromeHeight`は配線が規則の`resolveAvailableHeight`・`resolveChromeHeight`で求める。 | 消す:ソース | `js/core/SidePanelLayoutRules.js` `resolveAvailableHeight`・`resolveChromeHeight`（`js/wiring/SidePanelWiring.js`:107。7・8行のimport） |  |  |
| 13-628 | 102「`setScrollHeights(heights)`は各パネルの`style.flex`を」 | `setScrollHeights(heights)`は各パネルの`style.flex`を`'none'`にし、数のパネルはスクロールする部分の`style.flex`を`'none'`・`style.height`を`${heights[i]}px`にし、`null`のパネルは触れない。 | 消す:ソース | `js/palette/SidePanelColumn.js` `SidePanelColumn.setScrollHeights` |  |  |
| 13-629 | 102「**JSはパネルの高さを直接書かず」 | JSはパネルの高さを直接書かず、スクロールする部分の高さだけを書く（見出し以外の固定の高さが実測の差でいつも正しく求まり、図形の一覧のスクロール位置が計算の外で失われない）。 | 消す:ソース | `js/palette/SidePanelColumn.js` `SidePanelColumn`（クラスJSDoc「高さの決め方」） |  |  |
| 13-630 | 103「**知らないこと**：パネルの中身（`CanvasPalette`・`ItemListPanel`）」 | パネルの中身（`CanvasPalette`・`ItemListPanel`）・高さの規則（`core/SidePanelLayoutRules`）・開閉と覚えている高さの状態（`wiring/SidePanelWiring`）・`VectorModel`・図形データ・操作モードを知らない。 | 移す:JSDoc | `js/palette/SidePanelColumn.js` `SidePanelColumn`（クラスJSDoc。先頭の責務定義に「パネルの中身・高さの規則・折りたたみの状態は知らない」があるが、持ち主のファイル名・`VectorModel`・図形データ・操作モードが無い） |  |  |
| 13-631 | 104「**使う側**：`wiring/SidePanelWiring`だけ」 | 使う側は`wiring/SidePanelWiring`だけ（生成して持つ）。 | 消す:ソース | `js/wiring/SidePanelWiring.js`（コード。66行の`new SidePanelColumn`。`SidePanelColumn`を生成するのはここだけ） |  |  |
| 13-632 | 105「**テスト**：なし（DOMと`getComputedStyle`。」 | `SidePanelColumn`にはDOMと`getComputedStyle`のため自動テストが無いという確認の状況。 | 消す:経緯 |  |  |  |
| 13-633 | 105「判定・計算は規則のファイル`core/SidePanelLayoutRules`にあり」 | 判定・計算は規則のファイル`core/SidePanelLayoutRules`にあり、そちらにテストがある。 | 消す:ソース | `test/core/SidePanelLayoutRules.test.js`（コード。テストのファイルが存在する） |  |  |
| 13-634 | 88「。Phase 11-04b）のどれかを出している」 | 描き込む先の線を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-635 | 88「は飛ばす。Phase 11-03）」 | `setDraggedRows`を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-636 | 88「を除く。Phase 11-03。Phase」 | `showDropMark`を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-637 | 88「全て0。Phase 11-03）」 | `getListArea`を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-638 | 92「（Phase 11-03。第4引数」 | `onRowPress`を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 13-639 | 92「の上か＝Phase 11-05。」 | 第4引数`isOnStateIcon`を足したPhaseの記録。 | 消す:経緯 |  |  |  |
