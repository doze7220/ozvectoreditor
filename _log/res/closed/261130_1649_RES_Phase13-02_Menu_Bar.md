# RES: 作業計画・作業レポート (Phase 13-02) : メニューバー
* 参照元REQ: `./_log/req/261130_1612_REQ_Phase13-02_Menu_Bar.md`

## 1. 作業目的
上端の1行目（メニューバーの行）の左端にメニューバー（「ファイル」「編集」「パス」「表示」）を置き、1行目のボタン（↶↷🗑🔗）とキャンバスの一覧のパネルのファイルの操作のボタン（新規作成・出力（JS）・開く・インポート）をメニューへまとめる。操作の働き・キーの割り当ては変えない（置き場所が増え・移るだけ）。
* 項目を押すと、今のキー・ボタンと同じ経路（同じ関数）で同じ操作が働き、メニューが閉じる。押したときの処理をメニュー用に書き写さない。
* 今使えない項目は押せない見た目（うすい）になり、押しても何も起きずメニューは開いたまま。押せる/押せないの判定は、今あるボタンの判定・キーの受け付けと同じ1か所を使う（新しく作る判定は、キーの経路の関数もそれを使う形にし、テストで確かめる）。表示の切り替えの4項目は今ONかを✓で示す。
* メニューを開いている間は`Esc`（メニューを閉じるだけ）以外のキーは働かない。外のクリックはメニューを閉じるだけで、ほかの働きをしない。
* 開閉の規則・項目の定義と押せる/押せないの規則は状態を持たない`core/`の規則のファイル、DOMは`palette/MenuBar.js`、配線と開閉の状態は`wiring/MenuBarWiring.js`。`main.js`は生成と注入だけ。
* 作業データ・書き出し形式の版、`io/`・`CanvasManager.js`・`sprite-check.html`・`js/check/`・`shapes/`は変えない。既存のテストの値は変えない（消すボタンを確かめているテストだけを、下の一覧のとおり消す）。最後に開発資料へ反映する。

## 2. アーキテクチャ設計

### 用語（全タスク共通）
* **メニューバー**：1行目の左端の`nav#menu-bar.toolbar-group.menu-bar`。中身（メニューの名前・プルダウン・項目）は`palette/MenuBar`が項目の定義から作る（`index.html`には空の`nav`だけを置く）。
* **メニューの名前**：`button.menu-name`（`data-menu-id`）。「ファイル」「編集」「パス」「表示」。メニューの名前1つとそのプルダウンを`div.menu`（`data-menu-id`）で包む。
* **プルダウン**：`div.menu-dropdown`（`hidden`で隠す）。中は項目`button.menu-item`（`data-item-id`。子は印`span.menu-item-check`・名前`span.menu-item-label`・キー`span.menu-item-key`）と区切り`div.menu-separator`。
* **覆い**：`div#menu-backdrop.menu-backdrop`（`header#toolbar`の子。`hidden`で隠す）。メニューを開いている間だけ画面全体（メニューの名前とプルダウンを除く）を覆い、外のクリックを受けて閉じる。
* **開いているメニュー**：`wiring/MenuBarWiring`が持つ`#openMenuId`（メニューのid、閉じていれば`null`）。保存しない・作業データ・`VectorModel`・`HistoryManager`・`DisplayState`に入れない・取り消し/やり直しの対象外。
* **項目の状態**：項目ごとの`{ enabled, checked }`（押せるか・✓を出すか）。プルダウンを開くとき・押したときに`core/MenuItemRules.resolveMenuItemStates(facts)`で求める。
* **照会の値（facts）**：項目の状態を求めるために`MenuBarWiring`が各部品の照会（今ある`canJoin()`等と、本作業で足す`canCopy()`等）を呼んで集めた値の組（typedef`MenuItemFacts`）。集めるだけで判定はしない。

### 全タスク共通の作業の決まり（各タスクの実行AIは必ず守る）
1. 対象ファイルに挙げたファイル以外は変えない。`io/`・`shapes/`・`js/check/`・`CanvasManager.js`・`sprite-check.html`・`WindowManager.js`・`DragTracker.js`・`FocusKeyYieldRules.js`・`AltKeyGuard.js`・`SidePanelWiring.js`・`SidePanelColumn.js`・`SidePanelLayoutRules.js`・`DisplayState.js`・`ItemListPanel.js`は変えない。
2. タスクの終わりに、リポジトリのルートで`node --test`を実行し、全件合格（`fail 0`）を確かめる（計画時は tests 4263 / suites 709・全件合格）。
3. 各タスクの終わりで、`index.html`を開いたときに起動時のエラーにならない状態にする（DOMの要素を消すタスクは、その要素を参照するJSを同じタスクで直す。消したidを`js/`・`index.html`で検索して参照が残っていないことを確かめる）。
4. コードを直したら、足した・変えたクラス・関数・メソッド・typedef・定数・テストの補助関数のJSDocに漏れが無いことを確かめる（新しい`.js`の先頭の責務定義は3行以内）。触ったファイルに残る、今回の組み替えで食い違うコメント（なくなるボタン・キャンバスの一覧のパネルのボタン・1行目の並び）は直す。触らないファイルのコメントは直さない。
5. 完了したら本RESの「4. 詳細作業内容」の該当タスクの欄を記入し、「3. タスクリスト」の該当タスクを`[x]`にする。
6. 開発資料の記載に影響が出る点に気づいたら、資料本体は直さず「開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定」の末尾へ追記する（資料の反映はタスク11〜13だけで行う）。
7. `KeyboardShortcuts.js`の対応表`SHORTCUT_BINDINGS`のエントリ（キー・修飾キー・リピート・アクション名・引数）は変えない・足さない・消さない。
8. 新しいファイル（`js/`・`test/`・`_doc/arch/`）の行末はCRLFにする（計画時の実測で、`js/`・`test/`・`_doc/arch/`・`index.html`・`PROJECT_ARCHITECTURE.md`はCRLF。`_log/res/`のRESはLF）。既存のファイルは行末を保つ。
9. メニューの名前・項目のボタンに`aria-pressed`（・`aria-checked`）を付けない（`FocusKeyYieldRules`の`isToggleButtonElement`が真になり、フォーカス中の`Space`がパンにならなくなるため）。開いている名前の見た目・✓はクラスと文字で表す。
10. `DisplayWiring`の生成位置（`// 6.5.`）と`displayState.onChange(resizeAndRenderViews)`の登録位置（`new DisplayWiring`の直後）、`SidePanelWiring`の高さの配分の仕組み、`AltKeyGuard`の抑止、`FocusKeyYieldRules`の規則は変えない。

### メニューの全項目の表（REQ手順2）
* 「経路」の`shortcut X`は`KeyboardShortcuts`へ渡しているのと同じ注入の関数`shortcutActions.X(arg)`を呼ぶこと（`main.js`の`// 8.`の対応をそのまま使う）。`command X`は`main.js`が`MenuBarWiring`へ注入する関数`commands.X()`（中身は今のボタンが呼んでいるのと同じ関数）。
* 「判定」の「新設」は本作業で足す照会。キーの経路の関数（`copy()`・`cut()`・`groupSelection()`・`apply()`等）も同じ非公開の関数・同じ照会で受理を決める形にする（判定は1か所）。
* 表示するキーは対応表の1エントリの代表の1つ（`Ctrl`表記。ボタンの`title`と同じ書き方）。キーの無い項目は空。

| メニュー | 項目id | 表示する名前 | 表示するキー | 押したときの経路 | 押せる/押せないの判定 | キーの受け付けと同じになる根拠 |
| --- | --- | --- | --- | --- | --- | --- |
| ファイル | `newCanvas` | 新規 | — | `command createCanvas` → `canvasLibrary.createCanvas()`（今の「＋ 新規作成」の`onCreate`の中身と同じ） | `!isCanvasManageLocked(fileState)`（`fileState`＝`canvasFileOperations.getState()`の3つ。`isCanvasManageLocked`は`MenuItemRules`が公開する（export）ロックの関数で、中は`isListLocked(fileState) \|\| fileState.canManage !== true`。`isListLocked`は既存の規則`core/ItemListRules.isListLocked`（`loading \|\| busy`）を`MenuItemRules`がimportして使い、`loading \|\| busy`を書き写さない。今の`CanvasPalette.render`の変数`isLocked`（`busy \|\| !canManage \|\| loading`）をこの関数へ移す） | キーは無い。今のボタンの判定を移したもの（ボタンは消える）。キャンバスの一覧の行のボタン（開く・✎・🗑）の`disabled`も、`main.js`が`CanvasPalette`へ注入する同じ`isCanvasManageLocked`で求め（`ItemListPanel`が`resolveNameEditKey`を注入で受けて呼ぶのと同じ形。タスク9。要件5）、`CanvasPalette`に式を残さない（判定は`isCanvasManageLocked`の1か所）。`CanvasLibrary`も同じ間は受理しない |
| ファイル | `openFile` | 開く | — | `command openFile` → `canvasPalette.openFilePicker()`（隠した`#canvas-open-file-input`の`click()`。選ばれたら今の`onOpenFile`→`canvasFileOperations.openFile(file)`） | 新規と同じ`!isCanvasManageLocked(fileState)` | 今の「開く」のボタンの判定を移したもの（行のボタンも同じ関数。新規と同じ） |
| ファイル | `importFile` | インポート | — | `command importFile` → `canvasPalette.openImportPicker()`（`#canvas-import-file-input`。今の`onImportFile`→`importFile(file)`） | `!isListLocked(fileState)`（既存の規則をそのまま使う） | 今の「インポート」のボタンの判定（`busy \|\| loading`）を移したもの（`'unavailable'`でも押せる）。式は`ItemListRules.isListLocked`の1か所 |
| ファイル | `exportSprite` | 出力（JS） | — | `command exportSprite` → `canvasFileOperations.exportSprite()`（今の`onExportSprite`の中身と同じ） | `!isListLocked(fileState)` | 今の「出力（JS）」のボタンの判定を移したもの。式は同上 |
| 編集 | `undo` | 取り消し | `Ctrl+Z` | `shortcut undo` → `performUndo()` | `canUndo \|\| hasDraftShape`（`historyManager.canUndo()`・`model.getDraftShape() !== null`。今の`syncHistoryButtonState`の取り消しの式を`MenuItemRules`へ移す） | 今の↶と同じ判定（REQ要件4「ボタンと同じ判定」）。偽のとき、キーは受理する（`true`）が履歴も作成途中の図形も無く何も変わらない（「受け付けるが何も変わらない」） |
| 編集 | `redo` | やり直し | `Ctrl+Y` | `shortcut redo` → `performRedo()` | `historyManager.canRedo()` | 今の↷と同じ判定。偽のとき、キーは作成途中の図形があれば捨てるだけ（今の↷も押せない。ボタンと同じ判定を優先） |
| 編集 | `cut` | 切り取り | `Ctrl+X` | `shortcut cut` → `clipboardController.cut()` | `clipboardController.canCut()`（新設：写すものがある`#pickRemovable() !== null`かつ、注入の`canDeleteSelection()`＝`inputTracker.canDeleteSelection()`（新設。今の`deleteSelection()`の受理条件をそのまま切り出したもの）） | `cut()`の受理は「写すものがある」かつ「`deleteSelection()`が受理する」で、`deleteSelection()`は`canDeleteSelection()`を使う形にする。テストで`canCut()`と`cut()`の結果の一致を確かめる |
| 編集 | `copy` | コピー | `Ctrl+C` | `shortcut copy` → `clipboardController.copy()` | `clipboardController.canCopy()`（新設：`#pickSelection() !== null`） | `copy()`は同じ`#pickSelection()`で受理を決める。テストで一致を確かめる |
| 編集 | `paste` | 貼り付け | `Ctrl+V` | `shortcut paste` → `performPaste(() => clipboardController.paste())` | `!clipboardController.isEmpty()` | `performPaste`は`isEmpty()`なら何もしない（今の照会そのもの） |
| 編集 | `pasteInPlace` | 同じ位置に貼り付け | `Ctrl+Shift+V` | `shortcut pasteInPlace` | 貼り付けと同じ | 同上 |
| 編集 | `duplicate` | 複製 | `Ctrl+D` | `shortcut duplicate` → `clipboardController.duplicate()` | `clipboardController.canCopy()` | `duplicate()`は同じ`#pickSelection()`が空なら何もしない（空でなければ`asUnits`で1つ以上入る）。テストで一致を確かめる |
| 編集 | `delete` | 削除 | `Delete` | `command deleteSelectionOrVertices` → `inputTracker.deleteSelectionOrVertices()`（今の🗑と同じ経路） | `inputTracker.canDeleteSelectionOrVertices()`（今の`syncDeleteButtonState`と同じ照会） | 今の🗑と同じ判定・経路（REQ要件4）。キー（`deleteLastLinePointOrSelection`）は線を引いている途中だけ最後の点を消す点が違う（そのとき🗑と同じく押せない） |
| 編集 | `selectAll` | すべて選択 | `Ctrl+A` | `shortcut selectAll` | 常に押せる | キーは常に受理し、選択モード以外では選択モードへ切り替える（図形0個でも何かが起き得る）ため、常に押せるにそろえる |
| 編集 | `invertSelection` | 選択の反転 | `Ctrl+I` | `shortcut invertSelection` → `performInvertSelection()` | 常に押せる | 同上（`ensureSelectMode()`を通る） |
| 編集 | `flipHorizontal` | 横に反転 | `Shift+H` | `shortcut flipHorizontal` → `performFlip(FLIP_AXIS.HORIZONTAL)` | `!transformInputEditor.getTransformView().disabled`（オプションバーの⇆と同じ照会） | `flip()`は同じ`#resolveFrame().enabled`（`canTransformSelection`）で受理を決める（今の照会） |
| 編集 | `flipVertical` | 縦に反転 | `Shift+V` | `shortcut flipVertical` | 横に反転と同じ | 同上 |
| パス | `join` | 結合 | `J` | `shortcut join` → `performJoin()` | `pathJoiner.canJoin()`（今の`syncJoinButtonState`と同じ照会） | 今の🔗と同じ。`canJoin()`は`join()`と同じ`planJoin`の入口 |
| パス | `splitAtVertices` | 分割 | — | `command splitAtVertices` → `performPathSplit(() => pathSplitEditor.splitAtSelectedVertices())`（オプションバーの✂と同じ） | `pathSplitEditor.getAvailability().split`（✂と同じ照会） | キーは無い。✂と同じ |
| パス | `deleteSegments` | 区間を消す | — | `command deleteSegments` → `performPathSplit(() => pathSplitEditor.deleteSelectedSegments())`（✕と同じ） | `pathSplitEditor.getAvailability().deleteSegments` | キーは無い。✕と同じ |
| パス | `group` | フォルダにまとめる | `Ctrl+G` | `shortcut group` → `performGroupCommand(() => groupEditor.groupSelection())` | `groupEditor.canGroupSelection()`（新設：`canEditGroups(getMode())`かつ選んでいるまとまりが1つ以上） | `groupSelection()`は同じ判定で何もしないかを決める形にする。偽のとき、キーは`true`を返すが何も変わらない。テストで一致を確かめる |
| パス | `ungroup` | フォルダの解除 | `Ctrl+Shift+G` | `shortcut ungroup` | `groupEditor.canUngroupSelection()`（新設：`canEditGroups(getMode())`かつ選んでいるまとまりの中にフォルダがある） | 同上 |
| パス | `compound` | 複合パス | — | `command toggleCompound` → `itemListWiring.toggleCompound()`（図形の一覧の下端の複合パスのボタンの`click`の処理そのもの。`main.js`の`commands`の関数の中で呼ぶ） | 注入の照会`canToggleCompound()`＝`main.js`の`() => itemListWiring.isCompoundToggleAvailable()`（新設：今のボタンの`click`の受理`canToggleCompound({ state, isDragging, isRowDragging, isLocked })`を返すだけ。`MenuBarWiring`は`itemListWiring`のインスタンスを受けない） | キーは無い。ボタンの`click`の受理と同じ関数（下の注） |
| パス | `bringToFront` | 最前面へ | `Home` | `shortcut bringToFront` → `performShapeOrder(BRING_TO_FRONT)` | `shapeOrderEditor.canApply(BRING_TO_FRONT)`（新設：`apply()`の「どの兄弟の並びでも`canReorderSelected`が偽なら何もしない」の判定） | `apply()`は同じ判定を使う形にする。テストで一致を確かめる |
| パス | `bringForward` | 前へ | `PageUp` | `shortcut bringForward` | `canApply(BRING_FORWARD)` | 同上 |
| パス | `sendBackward` | 後ろへ | `PageDown` | `shortcut sendBackward` | `canApply(SEND_BACKWARD)` | 同上 |
| パス | `sendToBack` | 最背面へ | `End` | `shortcut sendToBack` | `canApply(SEND_TO_BACK)` | 同上 |
| 表示 | `outline` | アウトライン | `Z` | `shortcut toggleOutline` | 常に押せる。✓＝`displayState.getState().outline` | キーは常に受理（▢と同じ） |
| 表示 | `background` | 背景（黒） | `X` | `shortcut toggleBackground` | 常に。✓＝`darkBackground` | 同上（◐） |
| 表示 | `grid` | グリッド | `C` | `shortcut toggleGrid` | 常に。✓＝`gridVisible` | 同上（▦） |
| 表示 | `zoomIn` | 拡大 | `Ctrl++` | `shortcut zoomStep`（引数`1`） | 常に押せる | キーは常に受理（倍率の上限では変わらないが、押せる見た目のままにする） |
| 表示 | `zoomOut` | 縮小 | `Ctrl+-` | `shortcut zoomStep`（引数`-1`） | 常に押せる | 同上 |
| 表示 | `resetView` | 表示のリセット | `Ctrl+0` | `shortcut resetView` | 常に押せる | キーは常に受理（🎯と同じ） |
| 表示 | `fitView` | 全体を画面に収める | — | `command fitView` → `displayWiring.fitView()`（新設の公開メソッド。⛶の`click`と同じ`#fitViewToShapes()`を呼ぶだけ。`main.js`の`commands`の関数の中で呼び、`MenuBarWiring`は`displayWiring`のインスタンスを受けない） | 常に押せる | キーは無い。⛶は押せない状態を持たない |
| 表示 | `hidePanels` | パネルを隠す | `Tab` | `shortcut toggleFloatWindows` | 常に。✓＝`!floatWindowsVisible`（隠しているとき） | キーは常に受理 |

* **区切りの線**：ファイル＝インポートの後。編集＝やり直しの後・同じ位置に貼り付けの後・削除の後・選択の反転の後。パス＝区間を消すの後・複合パスの後。表示＝グリッドの後・全体を画面に収めるの後。
* **ドラッグ中**：メニューはドラッグ中（`isDragging`の照会。キャンバスのドラッグ・パン、一覧の行のドラッグ、境目のドラッグ）には開かない（要件7の「どちらにするか」：開かないにする）。開いている間は覆いがキャンバス・一覧・境目の押下を遮るため、新しいドラッグは始まらない。よって表の判定にドラッグ中の条件を足さない（キーの経路の`performX`がドラッグ中を拒むのは今のまま）。
* **読み込み中・キャンバスの切り替え中**：ファイルの4項目は今のボタンと同じ式（`busy`・`loading`・`canManage`）で押せない。ほかの項目は今のキーと同じ（読み込み中は図形0個・クリップボード空・履歴空のため、多くは自然に押せない）。
* **複合パスの注**：今のボタンの見た目（`resolveCompoundButtonState`の`enabled`）は、読み込み中・切り替え中も押せる見た目のまま押しても何も起きない（見た目の同期が`model.onChange`だけのため。`GroupCommandRules`のJSDoc）。メニューは押したときに何かが起きるか（`click`の受理`canToggleCompound`）を使うため、その間は押せない見た目になる。ボタンの見た目は変えない。
* **✓を付けない項目**：複合パス（今のボタンの押された見た目）には✓を付けない（REQの✓は表示の切り替えの4項目）。

### 要件1: メニューの分け方と項目（タスク2・6・7）
* **項目の定義**は`core/MenuItemRules.js`の定数`MENU_DEFINITIONS`（凍結した配列）の1か所。メニュー`{ id, label, entries }`（`id`＝`'file'`・`'edit'`・`'path'`・`'view'`、`label`＝「ファイル」「編集」「パス」「表示」）、`entries`は上の表の順の項目`{ kind: 'item', id, label, keyLabel, keyAction, keyArg, command, checkable, title }`と区切り`{ kind: 'separator' }`。
    *   `keyLabel`：表示するキーの文字列（表の値。キーの無い項目は`null`）。
    *   `keyAction`・`keyArg`：`keyLabel`のキーで`KeyboardShortcuts`が呼ぶ注入の関数の名前と引数（キーの無い項目は`null`・`undefined`）。テストで対応表と突き合わせる。
    *   `command`：`null`なら押したときに`keyAction`（`keyArg`）の注入の関数を呼ぶ。文字列なら`main.js`が注入する`commands`のその名前の関数を呼ぶ（表の`command X`の9項目＝`createCanvas`・`openFile`・`importFile`・`exportSprite`・`deleteSelectionOrVertices`・`splitAtVertices`・`deleteSegments`・`toggleCompound`・`fitView`）。
    *   `checkable`：✓を出す項目（`outline`・`background`・`grid`・`hidePanels`）だけ`true`。
    *   `title`：項目の`title`。開く・インポート・出力（JS）は今のボタンの`title`の文字列をそのまま移す（`index.html`の`#canvas-open-file`・`#canvas-import`・`#canvas-export-sprite`の`title`）。ほかは`null`（`title`を付けない）。
* **表示するキーと対応表の突き合わせ**（要件4）：対応表`SHORTCUT_BINDINGS`は非公開のため、規則のファイルは対応表をimportしない（規則が`KeyboardShortcuts`（DOMを購読するクラス）をimportする逆向きを作らない）。代わりにテスト（`test/core/MenuItemRules.test.js`）が、各項目の`keyLabel`を文字列から押すキー（`code`・`ctrlKey`・`shiftKey`）に読み直し（`Ctrl+`・`Shift+`の接頭辞、英字`X`→`KeyX`、数字`0`→`Digit0`、`+`→`NumpadAdd`、`-`→`NumpadSubtract`、`Delete`・`Home`・`End`・`PageUp`・`PageDown`・`Tab`はそのまま。`Ctrl++`は末尾の`+`をキーとして読む）、偽の`document`で生成した`KeyboardShortcuts`の`keydown`へ送り、呼ばれた注入の関数の名前と引数が`keyAction`・`keyArg`と一致することを確かめる（ボタンの`title`の手動同期と同じ書き写しを、テストで突き合わせる形。REQ要件4の「書き写してテストで突き合わせる」）。
* **キャンバスの管理のロック**：公開の`isCanvasManageLocked(fileState)`（`fileState`＝`{ loading, busy, canManage }`。`CanvasPaletteState`のようにほかの項目を持つ値を渡してもよく、読むのはこの3つだけ）→ `isListLocked(fileState) || fileState.canManage !== true`（真偽値）。新規・開くの項目の判定と、キャンバスの一覧の行のボタン（開く・✎・🗑）の`disabled`（`main.js`が`CanvasPalette`の`actions`の`isManageLocked`へこの関数を注入する。タスク9）の1か所。`canManage`は`getState()`では真偽値のため、今の`CanvasPalette`の`!canManage`と同じ結果になる。
* **項目の状態の規則**：`resolveMenuItemStates(facts)`（状態なし・DOMなし。importは`./ItemListRules.js`の`isListLocked`だけ＝規則が別の規則をimportする向き。`ItemListRules`は`InputModes`だけをimportし、`MenuItemRules`をimportしないため循環しない）。引数の`MenuItemFacts`（下）から、全項目のidをキーにした`{ enabled, checked }`の新しいオブジェクトを返す。式は表の「判定」列のとおり（`true`以外の値は偽として扱う。ただし`fileState`の`loading`・`busy`は`isListLocked`に渡すため、その扱い（`Boolean`で真偽を決める）に従う。`canManage`は`true`以外は偽）。`checked`は`checkable`の項目だけ値を持ち、ほかは`false`。typedef`MenuItemFacts`：
    *   `fileState`：`{ loading, busy, canManage }`（`canvasFileOperations.getState()`の3つ）。
    *   `canUndo`・`hasDraftShape`・`canRedo`・`canCut`・`canCopy`・`isClipboardEmpty`・`canDelete`・`canTransform`・`canJoin`・`canSplit`・`canDeleteSegments`・`canGroup`・`canUngroup`・`canToggleCompound`（真偽値）。
    *   `canReorder`：`{ bringToFront, bringForward, sendBackward, sendToBack }`（真偽値）。
    *   `display`：`{ outline, darkBackground, gridVisible, floatWindowsVisible }`（`displayState.getState()`の4つ）。
* **項目を押したときの処理**は`MenuBarWiring`が項目の定義の`command`／`keyAction`に従って注入の関数を呼ぶだけ（処理を書き写さない）。整列・分布、ツールの切り替え、`D`、`I`、矢印キーの微調整は項目に入れない。

### 要件2: メニューの開閉（タスク1・6・7）
* **開閉の規則**は`core/MenuBarRules.js`（状態なし・DOMなし・importなし）：
    *   `resolveMenuNamePress({ openMenuId, menuId, isDragging })` → 次の開いているメニュー（`string|null`）：開いているのが`menuId`なら`null`（閉じる）、ほかが開いていれば`menuId`（切り替え）、閉じていて`isDragging`が真なら`null`（開かない）、それ以外は`menuId`。
    *   `resolveMenuNameHover({ openMenuId, menuId })` → 開いていなければ`null`（開かない）、開いていれば`menuId`（同じなら同じ値）。
    *   `resolveOutsidePress({ openMenuId })` → 常に`null`（閉じる。閉じているときも`null`）。
    *   `resolveItemPress({ openMenuId, enabled })` → `{ run, openMenuId }`：閉じていれば`{ run: false, openMenuId: null }`、押せる項目なら`{ run: true, openMenuId: null }`（働かせて閉じる）、押せない項目なら`{ run: false, openMenuId }`（何も起きず開いたまま）。
    *   `MENU_KEY_ACTION`（`CLOSE: 'close'`・`BLOCK: 'block'`）と`resolveMenuOpenKey({ isCancel })`（メニューを開いている間に対応表に一致したキーの扱い。`Esc`（対応表の`cancel`のエントリ）なら`CLOSE`、ほかは`BLOCK`）。`KeyboardShortcuts`が使う（要件3）。
* **DOM**（`palette/MenuBar.js`。importなし。`VectorModel`・`InputTracker`・`HistoryManager`・規則を知らない）：
    *   コンストラクタ`(hostElement, { menus, onMenuNamePress, onMenuNameHover, onItemPress, onOutsidePress })`。`hostElement`は`header#toolbar`。その中の`#menu-bar`・`#menu-backdrop`を`querySelector`で解決する。コールバックが関数でなければ`Error`。要素が欠ければ`console.warn`して配線しない（`render`は何もしない）。
    *   `menus`（`MENU_DEFINITIONS`と同じ形。`MenuBarWiring`が渡す）から、`#menu-bar`の中に「用語」の構成のDOMを`document.createElement`・`textContent`で作る（`innerHTML`を使わない）。項目の`keyLabel`は`span.menu-item-key`の文字、`title`が文字列なら項目の`title`。
    *   メニューの名前の`click`：そのボタンの`blur()`のうえ`onMenuNamePress(menuId)`。`mouseenter`：`onMenuNameHover(menuId)`。項目の`click`：ボタンの`blur()`のうえ`onItemPress(itemId)`（`disabled`の項目はブラウザが`click`を出さない）。覆いの`mousedown`（どのボタンでも）：`preventDefault()`のうえ`onOutsidePress()`。区切り・プルダウンの余白の押下は何もしない（プルダウンの中はメニューの中として扱う）。
    *   **メニューバーの中の、名前でもプルダウンでもない所の押下**（名前と名前の間のすき間＝`.toolbar-group`の`gap: 4px`、`div.menu`のうち名前のボタンの外の部分）：`.menu-bar`は`z-index: 2`で覆い（`z-index: 1`）より手前にあるため、そこの押下は覆いに届かない。そこで**メニューを開いている間は、`nav`の余白の押下も外の押下として扱う**（すき間を0にする案は取らない。`div.menu`の行の高さの余りなど、CSSの寸法だけでは塞ぎきれない所が残り得るため）：`#menu-bar`の`mousedown`（どのボタンでも）を1つ購読する。`MenuBar`は直近の`render`で受けた`openMenuId`を非公開のフィールド（例`#renderedOpenMenuId`。表示に使った値の控えで、開閉の状態の持ち主は`MenuBarWiring`）に控えており、それが`null`（閉じている）なら何もしない（`preventDefault()`も`onOutsidePress()`も呼ばない＝ブラウザの既定のまま。テキストの欄（太さなど）にフォーカスがある状態ですき間を押すとフォーカスが外れるのは今のまま。要件7）。開いているときは、`event.target`が`closest('.menu-name, .menu-dropdown')`で名前・プルダウンの中と分かるときは何もしない。それ以外（`nav`自身・`div.menu`の余白）なら覆いと同じく`preventDefault()`のうえ`onOutsidePress()`を呼ぶ。`click`は購読しない（閉じた後の`click`は何もしない）。
    *   `render({ openMenuId, itemStates })`：`openMenuId`を上の控えのフィールドへ書いたうえ、`openMenuId`のメニューのプルダウンだけ`hidden = false`・その名前に`active`のクラス、ほかは`hidden = true`・`active`を外す。`openMenuId`が`null`でなければ覆いの`hidden = false`と`hostElement`の`is-menu-open`のクラス、`null`なら逆。`itemStates`（`null`可）があれば各項目の`disabled = !enabled`と✓の`span`の文字（`checked`なら`✓`、ほかは空）を書く。
    *   押されたボタンの`blur()`は、フォーカスが残ると`Enter`で再び押されるため（`CanvasPalette`と同じ扱い）。メニューの名前・項目はフォーカスを残さないため、`Space`のパン・`Tab`の受け付け（`FocusKeyYieldRules`）は今のまま。
* **配線と状態**（`wiring/MenuBarWiring.js`。import：`palette/MenuBar`・`core/MenuBarRules`・`core/MenuItemRules`・`edit/ShapeOrderRules`（`ShapeOrderOperation`））：
    *   コンストラクタ`({ hostElement, model, historyManager, inputTracker, clipboardController, pathJoiner, pathSplitEditor, groupEditor, shapeOrderEditor, transformInputEditor, displayState, canvasFileOperations, isDragging, canToggleCompound, runShortcutAction, commands })`。ほかの`wiring/`のインスタンス（`itemListWiring`・`displayWiring`）は受けない：複合パスの照会は`main.js`が関数`canToggleCompound: () => itemListWiring.isCompoundToggleAvailable()`で注入し、複合パスの切り替え・全体を画面に収めるは`commands`の`toggleCompound`・`fitView`（`main.js`の中で`itemListWiring.toggleCompound()`・`displayWiring.fitView()`を呼ぶ関数）を通る。`isDragging`・`canToggleCompound`・`runShortcutAction`が関数でない、または`MENU_DEFINITIONS`の`command`の名前に当たる関数が`commands`に無ければ`Error`（配線漏れを起動時に出す）。`MenuBar`を生成し、初期の`render({ openMenuId: null, itemStates: null })`を呼ぶ。
    *   持つ状態は`#openMenuId`だけ。公開は`isOpen()`（`#openMenuId !== null`）・`close()`（閉じる。閉じていれば何もしない）。
    *   名前の押下：`resolveMenuNamePress({ openMenuId, menuId, isDragging: isDragging() })`の結果へ`#setOpen`。ホバー：`resolveMenuNameHover`の結果が今と違えば`#setOpen`。外の押下：`resolveOutsidePress`の結果へ`#setOpen`。
    *   項目の押下：その時点の項目の状態を求め直し（`resolveMenuItemStates(#collectFacts())`）、`resolveItemPress({ openMenuId, enabled })`。`run`が偽なら状態を描き直すだけ（開いたまま）。真なら先に`#setOpen(null)`で閉じてから項目を働かせる（`command`があれば`commands[command]()`、無ければ`runShortcutAction(keyAction, keyArg)`。戻り値は使わない）。閉じてから働かせるのは、働いた先の`window.confirm`（新しいキャンバスを保存できないときの確認）やファイルの選択の窓がメニューの上に出ないため。同期的に呼ぶ（ファイルの選択の窓はブラウザの利用者操作の中で開く必要がある）。
    *   `#setOpen(id)`：`#openMenuId = id`のうえ、開いていれば項目の状態を求めて`menuBar.render({ openMenuId, itemStates })`、閉じていれば`render({ openMenuId: null, itemStates: null })`。
    *   `#collectFacts()`：表の「判定」列の照会を呼んで`MenuItemFacts`を組み立てるだけ（`model.getDraftShape() !== null`・`!transformInputEditor.getTransformView().disabled`の読み替えを除き、式を書かない）。
    *   開いている間の非同期の変化：`canvasFileOperations.onChange`を購読し、開いていれば項目の状態を求め直して描き直す（読み込みの完了・ファイルの読み取りの終わりでファイルの項目が変わるため。今ある通知への登録で、新しい同期の経路は作らない）。ほかの照会は開いている間に変わらない（キー・キャンバス・一覧・境目の操作が止まっているため。REQ要件4）。
* **外のクリック**：覆い`#menu-backdrop`は`position: fixed; inset: 0`で、開いている間だけ出る。キャンバス・定規・左のツールバー・右のパネルの列・ステータスバー・2行目・1行目のスタイルのまとまり・`?dev`のウィンドウの押下はすべて覆いが受けるため、外のクリックはメニューを閉じるだけでほかの働きをしない（キャンバスに描く・選ぶ、一覧の行を選ぶ、境目のドラッグ等が始まらない）。覆いは`mousedown`で閉じる（`preventDefault()`でフォーカスの移動・文字の選択もしない）。覆いより手前にあるメニューバーの中の、名前・プルダウンでない所（名前の間のすき間）の押下も、開いている間だけ「DOM」の項のとおり外の押下として閉じる（閉じている間は何もしない）。閉じた後の`mouseup`・`click`は下の要素の上で起きるが、`click`は`mousedown`と`mouseup`の共通の祖先（`body`）に出るためキャンバス・一覧の`click`は動かず、キャンバス・一覧は`mouseup`を直接購読していない（計画時に`addEventListener`を検索して確かめた）。
* **`Alt`で開く・矢印キーでの移動は入れない**（`AltKeyGuard`は変えない）。

### 要件3: メニューを開いている間のキー（タスク3・7）
* `KeyboardShortcuts`のコンストラクタに省ける第2引数`menuKeyGate = { isMenuOpen, closeMenu }`（typedef`MenuKeyGate`。どちらも省ける。省いたら`isMenuOpen`は常に偽、`closeMenu`は何もしない。値があって関数でなければ`Error`）を足す。第1引数の`ShortcutActions`には足さない（今のテストは第1引数を「どの名前でも関数を返す`Proxy`」で作っており、そこへ照会を足すと今のテストのふるまいが変わるため）。`main.js`は`menuBarWiring.isOpen()`・`menuBarWiring.close()`を渡す（`isDragging`の注入と同じ照会の注入）。
* `#handleKeyDown`の手順に、手順2（テキスト入力中）の後・手順3の前へ**手順2b**を足す：`isMenuOpen()`が真なら、対応表から一致エントリを探し（`#findBinding`。拡大縮小・回転のドラッグ中の例外は見ない）、無ければ何もしない（`preventDefault()`もしない＝ブラウザ・OSの操作（`Ctrl`+`F5`など今も対応表に無いキー）は今のまま）。あれば`resolveMenuOpenKey({ isCancel: binding === CANCEL_BINDING })`が`CLOSE`なら`closeMenu()`、`BLOCK`なら何も呼ばず、どちらも`preventDefault()`して終わる（手順3以降へ進まない）。これで開いている間の`Delete`・`Ctrl`+`Z`・`V`・`Tab`・矢印キーは働かず、`Tab`のフォーカスの移動・`Ctrl`+`D`のブックマークなどブラウザの動作も起きない。`Esc`はメニューを閉じるだけで`cancel`（作成途中の図形の破棄・選択の解除）を呼ばない。閉じていれば手順は今のまま。
* **`Space`のパン**：`Space`は対応表に無く`InputTracker`が受ける（`KeyboardShortcuts`は触れない）。パンはキャンバスの`mousedown`で始まり、開いている間はキャンバスの上を覆いが覆うため始まらない（`InputTracker`のパンの処理は変えない）。`Space`の`preventDefault()`は今のまま`InputTracker`が行う（フォーカスはメニューのボタンに残らない）。
* 対応表のエントリ・`#findBinding`・「`Alt`押下中は常に不一致」・`findCancelableDragBinding`は変えない。

### 要件4: 表示するキーと押せる/押せないの見た目（タスク2・4・5・6・7）
* キーの表示・判定は上の表と「要件1」のとおり。新しく作る判定（照会）は次の6つの部品に足す。どれも、キーの経路の関数が同じ非公開の関数（または同じ照会）で受理を決める形に直し、判定を2か所に書かない：
    *   `edit/ClipboardController`：`canCopy()`（`#pickSelection() !== null`。`copy()`・`duplicate()`も`#pickSelection()`のまま）、`canCut()`（`#pickRemovable() !== null && this.#canDeleteSelection()`）。コンストラクタに省ける依存`canDeleteSelection`（既定は`() => true`。`main.js`は`() => inputTracker.canDeleteSelection()`を渡す）を足す。`cut()`は今のまま（`deleteSelection()`の受理で決まる）。操作モードは知らないまま。
    *   `core/InputTracker`：公開の照会`canDeleteSelection()`（今の`deleteSelection()`の受理条件＝選択モード・`IDLE`・ドラッグ中でない・`model.hasRemovableSelection()`）を足し、`deleteSelection()`は`if (!this.canDeleteSelection()) return false;`の形にする（条件の写しを残さない）。
    *   `edit/GroupEditor`：`canGroupSelection()`（`canEditGroups(getMode())`かつ`#resolveUnitIds()`が1つ以上）・`canUngroupSelection()`（`canEditGroups(getMode())`かつ解除するフォルダが1つ以上）。解除するフォルダの集め方（今の`ungroupSelection()`の中の`collect`）は非公開の`#collectUngroupTargets()`へ出し、`ungroupSelection()`と`canUngroupSelection()`の両方が使う。`groupSelection()`・`ungroupSelection()`の冒頭は新しい照会を使う形にする（処理・戻り値は変えない）。
    *   `edit/ShapeOrderEditor`：`canApply(operation)`（今の`apply()`の「どの兄弟の並びでも`canReorderSelected`が偽」の否定）。まとまり・`isUnit`・兄弟の並びの求め方は非公開の`#resolveOrderPlan(operation)`（`{ items, isUnit, canApply }`）へ出し、`apply()`と`canApply()`の両方が使う。未知の操作の`Error`の位置（`beginEdit`より前）は今のまま。
    *   `wiring/ItemListWiring`：公開の`isCompoundToggleAvailable()`（今の`#handleCompoundToggle`の`canToggleCompound({ state: this.#resolveCompoundButtonState(), isDragging, isRowDragging, isLocked })`の結果）と`toggleCompound()`（今の`#handleCompoundToggle`の処理そのもの。ボタンの`onCompoundToggle`も`toggleCompound()`を呼ぶ）。受理の式は非公開の1か所（例`#canToggleCompoundNow(state)`）に置き、2つの公開メソッドが使う。2つの公開メソッドを呼ぶのは`main.js`だけ（`MenuBarWiring`へは`main.js`が`canToggleCompound`の照会・`commands.toggleCompound`の関数として注入し、`itemListWiring`のインスタンスは渡さない。`ItemListWiring`は今のまま`main.js`だけが使う）。
    *   `wiring/DisplayWiring`：公開の`fitView()`（`#fitViewToShapes()`を呼ぶだけ。⛶の`click`の登録は今のまま）。呼ぶのは`main.js`の`commands.fitView`の関数だけ。
* `palette/CanvasPalette`：公開の`openFilePicker()`・`openImportPicker()`（配線していなければ何もしない。隠した`input type="file"`の`click()`を同期的に呼ぶだけ）。選ばれたファイルの扱い（`change`で取り出し・`value`を空に・`blur()`・`onOpenFile`／`onImportFile`）は今の`#bindFilePicker`の`input`の側のまま。
* **見た目**（`index.html`の`<style>`。色・大きさは今の画面に合わせた仮のもの）：メニューの名前はツールバーの地に文字（`.tool-btn`と同じ13px・枠なし。開いている名前は`.tool-btn.active`と同じ配色）。プルダウンは白地・`#ccc`の枠・影、項目は横に「✓の欄・名前・キー（右寄せ・灰色）」。押せない項目は`.tool-btn:disabled`と同じ`opacity: 0.4; cursor: default;`でホバーの色を変えない。区切りは1pxの線。

### 要件5: 画面から移るもの・残るもの（タスク8・9）
* `index.html`の1行目の取り消し/やり直しのまとまり（`#history-undo`・`#history-redo`）と削除/結合のまとまり（`#selection-delete`・`#selection-join`）を消す。`main.js`の`// 6.`の`deleteSelectionBtn`・`historyUndoBtn`・`historyRedoBtn`・`joinSelectionBtn`・`syncDeleteButtonState`・`syncJoinButtonState`・`syncHistoryButtonState`とその`onChange`の登録（`viewTransform.onChange(syncJoinButtonState)`を含む）・`click`の登録・起動時の呼び出しを消す。`performUndo`・`performRedo`・`performJoin`・`pathJoiner`の生成は残す（キーとメニューが使う）。
* キャンバスの一覧のパネルの`#canvas-create`・`#canvas-export-sprite`・`.canvas-file-row`（`#canvas-open-file`・`#canvas-import`）を消し、CSSの`.canvas-file-row`の2つの規則を消す。隠した`input type="file"`2つ・`#canvas-list`・`#canvas-notice`・`#canvas-file-notice`・行の✎🗑は今のまま。`CanvasPalette`から4つのボタンのフィールド・`#handleCreate`・`#handleExportSprite`・`render`のボタンの`disabled`の行・コールバック`onCreate`・`onExportSprite`（typedef・コンストラクタの検査）を消す。`#bindFilePicker`はボタンの`click`を除き、`input`の`change`だけを配線する形（名前は`#bindFileInput`）にする。`CanvasPalette`の新規作成・開く・出力・インポートのボタンの判定（`isFileBusy`を含む）は残らない。**行のロックの判定は1か所（`core/MenuItemRules.isCanvasManageLocked`）**：`palette/`は何もimportしない（1章）が、`core/`の規則の関数を注入で受けて呼ぶ前例がある（`ItemListPanel`がoptionsの`resolveNameEditKey`を受けて呼び、`wiring/ItemListWiring`が`core/ItemListRules`の関数をそのまま渡す）。これにならい、`CanvasPalette`の`actions`（typedef`CanvasPaletteActions`）に規則の関数`isManageLocked: (state: CanvasPaletteState) => boolean`を足し、`main.js`が`isCanvasManageLocked`（`core/MenuItemRules`からimport）をそのまま渡す。`CanvasPalette`のコンストラクタは、ほかのコールバックと同じ検査で`isManageLocked`が関数でなければ`Error`を投げる（エラーの文言に`isManageLocked`を足す）。`render`の行の`isLocked`は、行を作るときに`this.#actions.isManageLocked(state)`の戻り値（`Boolean`で真偽値にする）で求め、各行のボタン（開く・✎・🗑）の`disabled`に使う。`CanvasPalette`から式`busy || !canManage || loading`（と`loading`・`busy`・`canManage`を読んでロックを決める式）をなくす（`state.loading`で一覧の代わりに「読み込み中…」を出す分岐は今のまま）。メニューの新規・開くも同じ`isCanvasManageLocked`を使うため、判定は2か所に書かれない。
* キャンバスの一覧の初期の高さ：`#canvas-list`の高さはCSS（`--canvas-list-initial-rows`×`--canvas-row-height`＋行の間隔）で決まり、パネルの高さは見出し以外の固定の高さ＋一覧の高さ（3章32.）のため、ボタンの段を消すとパネルだけが低くなり、キャンバスの行は5行見えるまま（CSSの変数・`SidePanelWiring`は変えない）。
* ステータスバーの▢◐▦・🧲・⛶・🎯、オプションバーの✂✕、図形の一覧の下端のボタンは今のまま。

### 要件6: 1行目の並び（タスク7・8）
* 1行目＝`nav#menu-bar.toolbar-group.menu-bar`（左端）→ スタイルのまとまり`#option-style-group`（今のまま）。まとまりの区切りは今の`.toolbar-group + .toolbar-group`の罫線で付く。上端の2行の高さ（`--toolbar-height` 80px）は変えない。
* **重なり**（CSS）：`header#toolbar`は`position: fixed; z-index: 8; overflow: hidden`で、`.toolbar-row`も`overflow: hidden`のため、プルダウンを`position: absolute`にすると切れる。そこでプルダウン`.menu-dropdown`と覆い`.menu-backdrop`は`position: fixed`にする（包む要素は`viewport`のため祖先の`overflow`で切れない）。
    *   `.menu-dropdown`：`position: fixed; top: calc(var(--toolbar-height) / 2);`、`left`は書かない（静的な位置＝そのメニューの`div.menu`の左端に出る）。`z-index`は付けない（`nav`の重なりの中で描く）。`.menu-dropdown[hidden] { display: none; }`を書く（`display`を指定すると`hidden`属性が効かなくなるため）。
    *   `.menu-backdrop`：`position: fixed; inset: 0; z-index: 1;`（`header`の重なりの中）。背景は透明。
    *   `.menu-bar`：`z-index: 2;`（`.toolbar-row`のflexの子のため、`position`を付けずに`z-index`が効く。`position`を付けると`.menu-dropdown`の静的な位置の計算は変わらないが、不要なため付けない）。これでメニューの名前とプルダウンは覆いより手前、1行目のスタイルのまとまり・2行目は覆いより奥になる。
    *   `.toolbar.is-menu-open { z-index: 1000000; }`：開いている間だけ上端の2行の重なりを上げ、プルダウン・覆いを定規・左のツールバー・右のパネルの列・ステータスバー（8）・`?dev`の確認用ウィンドウ（10から押すたびに1ずつ上がる。`WindowManager`の`#currentMaxZIndex`）より手前に出す（`?dev`の確認用ウィンドウとの重なりの順の決定：メニューを開いている間はメニューが手前、閉じている間は今のまま上端の2行（8）がウィンドウより奥）。読み込み中の覆い（5）より手前なのは今のまま。
* JSに寸法の数値（px）を書かない（`MenuBar`は位置を書かない）。

### 要件7: 今までどおり働くこと
* メニューを閉じている間、`KeyboardShortcuts`の手順・対応表・`InputTracker`のキーの扱いは今のまま（手順2bは`isMenuOpen()`が偽なら何もしない）。閉じている間の`#menu-bar`の余白（名前の間のすき間）の押下は`MenuBar`が何もしない（`preventDefault()`しない）ため、テキストの欄（太さなど）にフォーカスがある状態でそこを押すとフォーカスが外れるのは今のまま。`Tab`の受け付け・フォーカス中の`Space`のパン（メニューの名前のボタンは`aria-pressed`を持たず、押したら`blur()`する）を保つ。
* ドラッグ中はメニューを開かない（要件2）。ドラッグの扱い（`isDragging`・`isCancelableDrag`の注入）は今のまま。
* 作業データ・書き出し形式の版は変えない（`io/`は変更しない）。メニューの開閉の状態は保存しない・取り消し/やり直しの対象外。

### 要件8: 自動テスト
* **足すテスト**（ファイルは`test/`の`js/`に合わせた場所）：
    *   `test/core/MenuBarRules.test.js`（タスク1）：`resolveMenuNamePress`（閉じている→開く／同じ名前→閉じる／ほかの名前→切り替え／閉じていてドラッグ中→開かない／開いていてドラッグ中にほかの名前→切り替え）・`resolveMenuNameHover`（閉じている→`null`／開いている→そのid／同じid→同じ）・`resolveOutsidePress`・`resolveItemPress`（押せる→`run`真・閉じる／押せない→`run`偽・開いたまま／閉じている→`run`偽）・`resolveMenuOpenKey`（`isCancel`真→`CLOSE`、偽→`BLOCK`）・引数を書き換えないこと。
    *   `test/core/MenuItemRules.test.js`（タスク2）：メニュー4つのid・名前・順、全34項目のid・名前・順と区切りの位置が表と一致・idの重複が無い・`checkable`は4項目だけ・`command`の名前が9つ・`command`が`null`の項目は`keyAction`を持つ、表示するキーの突き合わせ（「要件1」の方法。全`keyLabel`について、`keydown`で呼ばれた注入の関数の名前と引数が`keyAction`・`keyArg`と一致し`preventDefault()`されること。`keyLabel`が`null`の項目は`keyAction`も`null`）、`resolveMenuItemStates`（全項目のidがそろう・項目ごとに判定の式どおり：`fileState`の`loading`・`busy`・`canManage`の8通りの組み合わせ（`busy`で4つとも押せない、`canManage`偽で新規・開くだけ押せない、`loading`で4つとも押せない）、インポート・出力（JS）の`enabled`が全8通りで`!isListLocked(fileState)`（`ItemListRules`からimportした既存の規則）と一致すること、`isCanvasManageLocked`が全8通り（`loading`・`busy`・`canManage`は真偽値）で今の`CanvasPalette`の式`busy || !canManage || loading`と同じ値になり、`newCanvas`・`openFile`の`enabled`が全8通りで`!isCanvasManageLocked(fileState)`と一致すること、`isCanvasManageLocked`へ`fileState`の3つ以外の項目を持つ値（`canvases`等）を渡しても結果が変わらないこと、取り消しは`canUndo`か`hasDraftShape`の一方で押せる、貼り付けは`isClipboardEmpty`で押せない、常に押せる項目、✓の4項目と`floatWindowsVisible`の反転、`true`以外の値は偽）。
    *   `test/core/KeyboardShortcuts.menu.test.js`（タスク3）：開いている間（`isMenuOpen`真）、`Esc`で`closeMenu`だけが呼ばれ`cancel`は呼ばれず`preventDefault()`される、`Delete`・`Ctrl`+`Z`・`V`・`Tab`・`ArrowLeft`・`Shift`+`ArrowLeft`・`Ctrl`+`G`はどの注入も呼ばれず`preventDefault()`される、対応表に無いキー（`F5`・`Ctrl`+`F5`・`Shift`+`Tab`・`Alt`+`V`）はどれも呼ばれず`preventDefault()`もされない、IME変換中・テキスト入力の欄にフォーカスがあるときは何もしない、閉じている間（`isMenuOpen`偽・第2引数を省いたとき）は今までどおり（`Esc`で`cancel`・`Delete`で`deleteSelection`）、第2引数に関数でない値を渡すと`Error`。
    *   `test/edit/ClipboardController.availability.test.js`（タスク4）：選択なし・図形・フォルダ・空のフォルダ・ロックした図形だけ・隠した図形と変えられる図形の混ざり、について、`canCopy()`と`copy()`の結果・`canCopy()`と`duplicate()`の結果・`canCut()`と`cut()`の結果（`deleteSelection`・`canDeleteSelection`の偽物を同じ値で受理・不受理にした2通り）が一致すること（同じ状態の作り直しで比べる）、`canDeleteSelection`を省いたときの既定。照会が図形・選択・クリップボードを変えないこと。
    *   `test/edit/GroupEditor.availability.test.js`（タスク4）：操作モード（選択・頂点の選択・図形作成）×選択（なし・図形・フォルダ・フォルダと図形・入れ子のフォルダ）で、`canGroupSelection()`と`groupSelection()`の結果、`canUngroupSelection()`と`ungroupSelection()`の結果が一致すること。照会が記録先・入れ子を変えないこと。
    *   `test/edit/ShapeOrderEditor.availability.test.js`（タスク4）：4操作×（選択なし・最前面の図形・最背面の図形・途中の図形・全部・フォルダの中の図形・フォルダ）で、`canApply(op)`と`apply(op)`の結果が一致すること、未知の操作で`Error`、照会が記録先を呼ばないこと。
    *   `test/palette/CanvasPalette.test.js`へ足す（タスク5・9）：`openFilePicker()`・`openImportPicker()`がそれぞれの`input`の`click()`を1回呼ぶ、`input`の`change`で`onOpenFile`／`onImportFile`へファイルを渡し`value`を空に・`blur()`する、配線していないとき例外にならない（タスク5）。タスク9で、消した4つのボタンのidを照会しないこと、`onOpenFile`が欠けると`Error`、`isManageLocked`が関数でないと`Error`、**注入の`isManageLocked`が行のボタンの`disabled`に使われること**（呼ばれた引数を記録し、戻り値を切り替えられる偽の`isManageLocked`を注入し、`loading`偽でキャンバスを1件含む状態で`render`したとき、`isManageLocked`が`render`に渡した同じ状態のオブジェクトで呼ばれ、行のボタン（開く・✎・🗑）の`disabled`が戻り値`true`のときは3つとも`true`、`false`のときは3つとも`false`になること。`busy`・`canManage`の値によらず戻り値に従うこと（例：`busy: true`でも戻り値`false`なら押せる）で、`CanvasPalette`が式を持たないことを確かめる。`loading`真のときは行が作られず読み込み中の文言が出る（今のまま）。`isCanvasManageLocked`の値そのものは`MenuItemRules.test.js`で確かめる）。行を作る`render`のため、この`describe`だけ`createElement`（`className`・`classList.toggle`・`dataset`・`append`・`disabled`を持つ偽の要素を返す）と、`appendChild`で受けた行を記録する`createDocumentFragment`を持つ偽の`document`を置く。既存の`describe`の偽の`document`は変えない）。
* **消すテスト**（`test/palette/CanvasPalette.test.js`。タスク9。理由はどれも「確かめていたボタン（`#canvas-export-sprite`・`#canvas-import`等）とコールバック`onExportSprite`が画面と`CanvasPalette`から無くなるため」。働きと判定は移った先のテストで確かめる）：
    | 消すテスト（`it`の名前） | 確かめていたもの | 移った先 |
    | --- | --- | --- |
    | `onExportを渡さずに作っても例外にならず、console.warnは呼ばれず配線される` | `#canvas-export-sprite`の`click`の配線 | 配線の確かめは新しい「必要な要素がそろえば`console.warn`なしで配線される」（隠した`input`の`change`の配線）へ |
    | `#canvas-exportを照会せず、#canvas-export-spriteを照会する` | 出力のボタンのid | 新しい「消した4つのボタンのidを照会しない」へ |
    | `出力（JS）のボタンのclickでonExportSpriteが1回呼ばれ、ボタンのフォーカスを外す` | 出力（JS）のボタンの経路 | メニューの`exportSprite`は`canvasFileOperations.exportSprite()`を直接呼ぶ（`main.js`の配線。テスト対象外） |
    | `render：busyのとき出力（JS）・インポートは押せず、そうでなければ押せる（unavailableでも押せる）` | 出力・インポートのボタンの`disabled` | `test/core/MenuItemRules.test.js`の`fileState`の組み合わせ（同じ値：`busy`で押せない・`unavailable`（`canManage`偽）でも押せる） |
    | `必須のコールバック（onExportSprite）が欠けるとErrorを投げる` | `onExportSprite`の必須 | 新しい「`onOpenFile`が欠けると`Error`」へ |
    *   残すテスト（`render：kindがexportFailedの通知は表示しない`・`render：spriteExportFailedとreadFailedの文言`・`render：issueのwriteFailedの文言は…`）の確かめる値は変えない（偽のルート要素の`SELECTORS`と`createActions`から消したボタン・コールバックを除き、`createActions`に`isManageLocked`（`() => false`）を足す補助関数の直しだけ）。`describe`の名前は中身に合わせて直してよい。
* ほかの既存のテスト（`KeyboardShortcuts.*.test.js`・`ClipboardController.*`・`GroupEditor.*`・`ShapeOrderEditor.*`等）は変えない。DOMに触れる`MenuBar`・`MenuBarWiring`・`main.js`の配線・CSSはテストの対象外（判定・規則は`core/`の規則のファイルにある）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`（規則・`KeyboardShortcuts`・`InputTracker`）、`./js/palette/`（UI部品）、`./js/wiring/`（配線）、`./js/edit/`（照会を足す手順のクラス）、`./js/main.js`、`./index.html`、`./test/`
*   **関連する論理クラス**:
    *   新規：`core/MenuBarRules.js`（メニューの開閉の規則と、開いている間のキーの扱いの規則。状態なし・DOMなし・importなし）、`core/MenuItemRules.js`（メニューの項目の定義と、項目ごとの押せる/押せない・✓の規則。状態なし・DOMなし・importは`core/ItemListRules`の`isListLocked`だけ。公開のロックの関数`isCanvasManageLocked`は、新規・開くの項目と、`main.js`が`CanvasPalette`へ注入する行のロックが共有する）、`palette/MenuBar.js`（メニューバーのDOM。importなし）、`wiring/MenuBarWiring.js`（メニューバーの配線と開閉の状態。`main.js`だけが使う。ほかの`wiring/`のimport・インスタンスを持たない）。
    *   変更：`core/KeyboardShortcuts.js`（第2引数`menuKeyGate`・手順2b。`MenuBarRules`をimport）、`core/InputTracker.js`（`canDeleteSelection()`）、`edit/ClipboardController.js`（`canCopy()`・`canCut()`・依存`canDeleteSelection`）、`edit/GroupEditor.js`（`canGroupSelection()`・`canUngroupSelection()`）、`edit/ShapeOrderEditor.js`（`canApply()`）、`wiring/ItemListWiring.js`（`isCompoundToggleAvailable()`・`toggleCompound()`）、`wiring/DisplayWiring.js`（`fitView()`）、`palette/CanvasPalette.js`（4つのボタンの削除・`openFilePicker()`・`openImportPicker()`・行のロックの注入`isManageLocked`）、`main.js`、`index.html`。
    *   使う（変えない）：`core/ItemListRules.js`の`isListLocked`（`MenuItemRules`の`isCanvasManageLocked`とインポート・出力（JS）の判定がimportして使う既存の規則。渡すのは`canvasFileOperations.getState()`の`loading`・`busy`で、`busy`はファイル操作の処理中も真）。

### 参照する責務
*   **プロジェクト憲法**：`main.js`は生成と注入だけ。各`.js`の先頭に3行以内の責務定義、すべてのクラス・関数・メソッド・データ構造にJSDoc。責務を外れるものは別ファイルに分ける。フレームワーク・ビルド・外部ライブラリを入れない。グローバルを汚さない。
*   **依存方向**（1章）：`main.js → edit → io → core → shapes`の一方向。`main.js`は`wiring/`もimportし、`wiring/`は`palette/`・`edit/`・`core/`・`asset/sprite/`をimportする（`js/`の他のフォルダは`wiring/`をimportしない）。`core/`は`io/`・`edit/`・`palette/`・`wiring/`・`asset/`をimportしない。**`palette/`は何もimportしない**。`core/`内は、処理・状態を持つクラスが状態を持たない規則をimportする向きと、規則が別の規則をimportする向きだけ（規則が状態を持つクラスをimportする逆向きは無い）。循環importは無い。`edit/`から使う`core/`は状態を持たない規則の関数だけ（`VectorModel`・`HistoryManager`は注入）。
*   **`core/`の規則**（1章フォルダ分割の方針）：状態・DOMを持たない関数で、`node --test`で確かめられる形にするために切り出す。`main.js`・`wiring/`から使うUI・表示の規則も`core/`に置く（`palette/`はimportを持たず、`main.js`と`wiring/`は判定・計算を持たないため。`SidePanelLayoutRules`・`ItemListRules`と同じ置き方）。
*   **`palette/`**：1つのUI部品。表示とコールバックの通知だけで、図形・`VectorModel`・`InputTracker`・`HistoryManager`を知らない。`core/`の規則が要るときはimportせず、関数を注入で受けて呼ぶ（`ItemListPanel`がoptionsの`resolveNameEditKey`を受け、`ItemListWiring`が`core/ItemListRules`の関数をそのまま渡す。関数でなければコンストラクタが`Error`）。`CanvasPalette`のルートはキャンバスの一覧のパネル`#canvas-list-panel`。
*   **`wiring/`**：`main.js`から切り出した、DOMの取得・購読の登録・同期の配線。判定・計算の規則は持たない。呼ぶのは`core/`の規則・`palette/`の部品・`edit/`の照会と、注入で受け取った`core/`の状態の照会・購読のメソッド。資料（1章「フォルダ分割の方針」の`wiring/`の項）が挙げる注入で受け取る`core/`の状態は`DisplayState`・`UnitSnapSettings`・`ViewTransform`・`CanvasCursorTracker`・`VectorModel`（の切り替え・照会・購読のメソッド）。**本作業でこれを`HistoryManager`・`InputTracker`の照会へ広げる**：`MenuBarWiring`は`historyManager`の`canUndo()`・`canRedo()`と`inputTracker`の`canDeleteSelectionOrVertices()`を注入で受け取って呼ぶ（どちらも照会だけ。`historyManager.undo()`/`redo()`・`inputTracker`の削除の手順は呼ばない。押したときは注入の`shortcutActions`・`commands`を呼ぶ）。ほかに使う`core/`の状態は資料の一覧にある`VectorModel`（`getDraftShape()`）・`DisplayState`（`getState()`）だけ。**ほかの`wiring/`のインスタンスは受けない**（今の`wiring/`に別のwiringのインスタンスを受けるものは無く、`ItemListWiring`・`DisplayWiring`は`main.js`だけが使う）：`ItemListWiring`の`isCompoundToggleAvailable()`・`toggleCompound()`と`DisplayWiring`の`fitView()`は、`main.js`が関数（照会`canToggleCompound`と`commands`の`toggleCompound`・`fitView`）にくるんで注入し、`MenuBarWiring`はその関数を呼ぶだけ。`main.js`だけが使う。`DisplayWiring`＝ステータスバー・表示の切り替え・⛶（非公開`#fitViewToShapes`。`ShapeExtentReader.getAllBounds()`→`ViewFitRules.computeFitView`→`ViewTransform.setView`）・左右のパネルの`body`のクラス。`ItemListWiring`＝図形の一覧の配線（複合パスのボタンの見た目`resolveCompoundButtonState`と切り替えの受理`canToggleCompound`は`core/GroupCommandRules`）。`SidePanelWiring`＝右のパネルの列の配線（変えない）。
*   **`edit/`**：操作モードを知らない（操作モードに依存する判定は注入関数・`core/`の規則へ渡すだけ）。`ClipboardController`＝コピー・切り取り・貼り付け・複製の手順（切り取りは唯一の削除経路`InputTracker.deleteSelection()`を注入で受けて呼ぶ）。`GroupEditor`＝まとめる・解除（`canEditGroups(getMode())`へ渡すだけ）。`ShapeOrderEditor`＝重なり順のキーの`apply`（判定は`ShapeOrderRules.canReorderSelected`の1か所）。
*   **キーボード操作**（3章3.）：`KeyboardShortcuts`が`document`の`keydown`で対応表を引き、手順1（IME）・2（テキスト入力扱いの欄）・3（一致エントリ。拡大縮小・回転・一覧の行のドラッグ中の`Esc`の例外を先に）・4（色の欄）・5（`isDragging`の間は実行しない。`Ctrl`付きは`preventDefault()`だけ）・6（リピート）・7（注入の関数が`true`なら`preventDefault()`）。`Space`は`InputTracker`（スペースパン）、それ以外は`KeyboardShortcuts`が排他的に担当。`Alt`の単独押下は`AltKeyGuard`が抑止。フォーカス中の部品へのキーの譲り方は`FocusKeyYieldRules`（テキスト入力扱いの欄ではすべて働かない、`checkbox`・`color`の`input`では`Ctrl`なしが働かない、`aria-pressed`を持つボタンでは`Space`をパンにしない）。▢◐▦・左のツールバーのボタンは押し込みを`.active`で表し`aria-pressed`を付けない（フォーカス中の`Space`をパンにするため）。ボタンの`title`のキーの表記は対応表と手で合わせている。`Tab`はボタン・フォーカスなしでは左右のパネルを隠す/出す。
*   **削除の受理**（3章3.）：図形・フォルダの削除の受理は`InputTracker.deleteSelection()`の1か所（選択モード・`IDLE`・ドラッグ中でない・`model.hasRemovableSelection()`）。削除ボタン（本作業でメニューの「削除」へ）と`Delete`/`Backspace`の入口は`deleteSelectionOrVertices()`（頂点の選択では点の削除へ振り分ける）、押せる・押せないの唯一の照会は`canDeleteSelectionOrVertices()`。切り取りは`deleteSelection()`を呼ぶ。
*   **履歴**（3章6.）：ショートカットとボタン（本作業でメニュー）は`performUndo()`／`performRedo()`を呼ぶ（`historyManager.undo()`/`redo()`を直接呼ばない）。ドラッグ中は不受理、取り消しは線を引いている途中なら最後の点を消し、作成途中の図形があれば破棄して終わる。
*   **表示**（3章15.）：表示の状態の持ち主は`core/DisplayState`（`getState()`＝`outline`・`darkBackground`・`gridVisible`・`floatWindowsVisible`）。ボタンとキーは同じ`displayState`のメソッドを呼ぶ。`displayState.onChange`の登録順（`DisplayWiring`の後に`resizeAndRenderViews`）を保つ。
*   **キャンバス管理・ファイル入出力**（3章8.・9.）：キャンバスの一覧のパネルは`canvasFileOperations.onChange`で`getState()`（`loading`・`busy`（ファイル操作の処理中も真）・`canManage`・`canvases`・`issue`・`fileNotice`）から同期する。受理の判定は`CanvasLibrary`・`CanvasFileOperations`も行う。開く・インポートは非表示の`input type="file"`の`click()`を利用者の操作の中で同期的に呼んで小窓を開く。
*   **右のパネルの列**（3章32.）：パネルの高さは見出し以外の固定の高さ＋スクロールする部分の高さで、キャンバスの一覧の初期の高さは5行（CSSの変数）。知らせの欄の出し入れは`canvasFileOperations.onChange`で`sidePanelWiring.relayout()`。
*   **画面の重なり**（3章32.）：`z-index`はキャンバス1・読み込み中の覆い5・上端の2行／ステータスバー／定規／左のツールバー／右のパネルの列8・`?dev`のウィンドウ10以上（`WindowManager`が押すたびに上げる）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   **`PROJECT_ARCHITECTURE.md`（タスク11）**：
    *   1章の構成図：`index.html`の項（1行目＝メニューバー`nav#menu-bar`と覆い`#menu-backdrop`・スタイルのまとまり、↶↷🗑🔗をなくしたこと、キャンバスの一覧のパネルの新規作成・出力（JS）・開く・インポートのボタンをなくしたこと、`.menu-*`のCSSと`.toolbar.is-menu-open`の重なり）。`core/`に`MenuBarRules.js`・`MenuItemRules.js`、`palette/`に`MenuBar.js`、`wiring/`に`MenuBarWiring.js`、`test/core/`に`MenuBarRules.test.js`・`MenuItemRules.test.js`・`KeyboardShortcuts.menu.test.js`、`test/edit/`に3つの`*.availability.test.js`を足す。`KeyboardShortcuts.js`の項に第2引数`menuKeyGate`と`MenuBarRules`のimport、`GroupCommandRules`の項の使う側はそのまま。`ItemListRules.js`の項の「wiring/ItemListWiringから使う」に、`core/MenuItemRules`（`isListLocked`を`isCanvasManageLocked`とインポート・出力（JS）の判定に使う）を足す。`palette/CanvasPalette.js`の項に、ファイルの4つのボタンをなくしたことと、行のロックを注入の`isManageLocked`（`main.js`が`MenuItemRules.isCanvasManageLocked`を渡す）で求めること。
    *   1章の「フォルダ分割の方針」：`core/`にPhase 13-02の段落（`MenuBarRules`・`MenuItemRules`の置く理由＝`SidePanelLayoutRules`と同じ。`MenuItemRules`が対応表をimportせずテストで突き合わせる理由。`MenuItemRules`がファイルの項目の判定に既存の`ItemListRules.isListLocked`をimportして使うこと（渡すのは`canvasFileOperations.getState()`）、キャンバスの管理のロック`isCanvasManageLocked`を公開し、新規・開くの項目と、キャンバスの一覧の行のボタンのロック（`main.js`が`CanvasPalette`へ注入。`ItemListPanel`の`resolveNameEditKey`と同じ形）の1か所にしていること）、`palette/`に`MenuBar`と、`CanvasPalette`が規則の関数`isManageLocked`を注入で受けること、`wiring/`に`MenuBarWiring`（import：`palette/MenuBar`・`core/MenuBarRules`・`core/MenuItemRules`・`edit/ShapeOrderRules`）。`wiring/`の項の「注入で受け取った`core/`の状態（`DisplayState`・`UnitSnapSettings`・`ViewTransform`・`CanvasCursorTracker`・`VectorModel`）」に、`MenuBarWiring`が照会だけに使う`HistoryManager`（`canUndo()`・`canRedo()`）・`InputTracker`（`canDeleteSelectionOrVertices()`）を足す。依存方向に`KeyboardShortcuts → MenuBarRules`（処理が規則をimportする向き。`MenuBarRules`は何もimportしない）と`MenuItemRules → ItemListRules`（規則が別の規則をimportする向き）、`main.js → core/MenuItemRules`（`isCanvasManageLocked`を`CanvasPalette`へ渡すためのimport）、`wiring/`内のimportは変わらない（`MenuBarWiring`はほかの`wiring/`をimportせず、インスタンスも受けない。`ItemListWiring`の`isCompoundToggleAvailable()`・`toggleCompound()`と`DisplayWiring`の`fitView()`は、`main.js`が照会`canToggleCompound`と`commands`の`toggleCompound`・`fitView`の関数にくるんで注入する）。
    *   1章「存在しないもの」：Phase 13-02でやらないこと（`Alt`でメニューを開くこと・矢印キーでの項目の移動・右クリックのメニュー・メニューの開閉の状態の保存・複合パスの項目の✓・メニューを開いている間のホイールの抑止（覆いの上のホイールは何もしない。`Ctrl`+ホイールはブラウザの拡大縮小のまま）・ドラッグ中にメニューを開くこと）。
    *   3章の冒頭「同期の経路」：結合のボタンの`syncJoinButtonState`（`viewTransform.onChange`への登録を含む）の記述を、メニューを開くとき・押したときに求める形（`MenuBarWiring`。`canvasFileOperations.onChange`だけ購読）に直す。
    *   3章1.（読み込み中の操作）：メニューは読み込み中も開け、ファイルの項目は今のボタンと同じ条件で押せない。
    *   3章3.のキーボード操作：メニューを開いている間の扱い（手順2b・`Esc`はメニューを閉じるだけ・`Space`のパンは覆いで始まらない）。削除の受理の段落の「削除ボタン」をメニューの「削除」に、`canDeleteSelection()`を足す。
    *   3章6.の適用の流れ：ボタン（`#history-undo`／`#history-redo`）→メニューの「取り消し」「やり直し」。押せる/押せないは`MenuItemRules`。
    *   3章7.：「ボタンはない」→メニューの項目。`canCopy()`・`canCut()`（依存`canDeleteSelection`）。
    *   3章8.・9.：呼び出し元を`CanvasPalette`のボタンから「ファイル」メニュー（`MenuBarWiring`→`canvasLibrary.createCanvas`・`canvasPalette.openFilePicker()`／`openImportPicker()`・`canvasFileOperations.exportSprite`）に直す。`CanvasPalette`の押せる/押せないの規則（行だけになり、行のロックは注入の`isManageLocked`＝`MenuItemRules.isCanvasManageLocked`。メニューの新規・開くと同じ関数）。
    *   3章11.：`#selection-join`をメニューの「結合」に、押せる/押せないの同期の段落を直す。
    *   3章13.：1行目の並び（メニューバー・スタイル）と1行目の幅の見積もり。
    *   3章14.：重なり順の呼び出し元にメニューの4項目、`canApply()`、「押せる/押せないの同期：無い」をメニューの判定に直す。
    *   3章15.：表示の4項目と✓・拡大・縮小・表示のリセット・⛶（`DisplayWiring.fitView()`）。
    *   3章27.・28.・30.・31.：反転・フォルダ（`canGroupSelection()`・`canUngroupSelection()`）・複合パス（`ItemListWiring.isCompoundToggleAvailable()`・`toggleCompound()`）・分割の呼び出し元にメニューの項目を足す。
    *   3章32.：キャンバスの一覧のパネルからボタンの段をなくした（5行のまま）。
    *   3章に新しい節33.「メニューバー」：用語・項目の表（要約）・開閉の規則・キー・覆いと重なり・モジュールの分担・やらないこと・確認の状況。
    *   4章の表に`MenuBarRules.js`・`MenuItemRules.js`・`wiring/MenuBarWiring.js`の行を足す（`palette/MenuBar.js`は`13_palette.md`）。
*   **`_doc/arch/`（タスク12）**：`01_index_html.md`（1行目・覆い・CSS・キャンバスの一覧のパネル）、`02_main.md`（`main.js`の行数（`wc -l`で実測）・`// 6.`のボタンの配線の削除・`// 8.`の`shortcutActions`と`menuKeyGate`・新しいブロック・`ClipboardController`への`canDeleteSelection`・`CanvasPalette`のコールバックと`isManageLocked`（`core/MenuItemRules`の`isCanvasManageLocked`のimport）・`MenuBarWiring`へ渡す`canToggleCompound`と`commands`の`toggleCompound`・`fitView`（`itemListWiring`・`displayWiring`のインスタンスは渡さない））、`06_InputTracker.md`（`canDeleteSelection()`）、`07_KeyboardShortcuts.md`（第2引数・手順2b）、`13_palette.md`（`MenuBar`の節を足す（開いている間だけ`#menu-bar`の余白の押下を外の押下にすること）・`CanvasPalette`（ボタンの削除・`openFilePicker()`／`openImportPicker()`・注入の`isManageLocked`で行のロックを求めること））、`14_edit.md`（`ClipboardController`・`GroupEditor`・`ShapeOrderEditor`の照会）、`36_DisplayWiring.md`（`fitView()`。呼ぶのは`main.js`の`commands.fitView`）、`48_ItemListRules.md`（`isListLocked`の項の渡す状態に、`core/MenuItemRules`は`canvasFileOperations.getState()`の`loading`・`busy`を渡し、その`busy`はファイル操作の処理中も真になることを足す。「使う側：`wiring/ItemListWiring`だけ」に`core/MenuItemRules`（`isCanvasManageLocked`とインポート・出力（JS）の判定）を足す）、`53_ItemListWiring.md`（公開の2メソッド。呼ぶのは`main.js`だけ）、新規`73_MenuBarRules.md`・`74_MenuItemRules.md`（`isCanvasManageLocked`の公開と、`CanvasPalette`への注入）・`75_MenuBarWiring.md`（注入の形。ほかの`wiring/`のインスタンスを受けないこと）。
*   **`_doc/arch/16_test.md`（タスク13）**：新しいテストファイル6つと`CanvasPalette.test.js`の足した・消したテスト（消した5件と理由。足したものに、注入の`isManageLocked`が行のボタンの`disabled`に使われることの確かめ。`isCanvasManageLocked`の値と新規・開くの判定は`MenuItemRules.test.js`）、件数（`node --test`の結果）、テストできない箇所（`MenuBar`・`MenuBarWiring`・CSS）。
*   **`index.html`（タスク11）**：CSSコメントの寸法の見積もり（1行目の幅＝メニューバー＋スタイル、キャンバスの一覧のパネルの高さの記述）を組み替えた後の値に直す。

## 3. タスクリスト
※ 各タスクは「2. アーキテクチャ設計」の「全タスク共通の作業の決まり」に従う（JSDocの漏れの確認・本RESの4章の記入と`[x]`・開発資料の更新予定への追記・`node --test`の全件合格・画面が開ける状態）。

*   [x] タスク1: メニューの開閉の規則（`core/MenuBarRules`）とテスト
    *   **対象ファイル** :
        *   `./js/core/MenuBarRules.js` :（新規）
        *   `./test/core/MenuBarRules.test.js` :（新規）
    *   **作業内容** :
        *   「要件2」の「開閉の規則」のとおりに、`resolveMenuNamePress`・`resolveMenuNameHover`・`resolveOutsidePress`・`resolveItemPress`・`MENU_KEY_ACTION`・`resolveMenuOpenKey`を書く。状態なし・DOMなし・importなし。引数を書き換えない。先頭に責務定義（3行以内）、すべての関数・定数・引数の形にJSDoc（`@param`・`@returns`）。
        *   「要件8」の`MenuBarRules.test.js`の観点のとおりにテストを書く。製品コードの使う側はまだ無い（タスク3・7で使う）。
*   [x] タスク2: メニューの項目の定義と押せる/押せないの規則（`core/MenuItemRules`）とテスト
    *   **対象ファイル** :
        *   `./js/core/MenuItemRules.js` :（新規）
        *   `./test/core/MenuItemRules.test.js` :（新規）
    *   **作業内容** :
        *   「メニューの全項目の表」と「要件1」のとおりに、`MENU_DEFINITIONS`（凍結。項目・区切りの並びは表と区切りの線の決めのとおり）・typedef（`MenuDefinition`・`MenuItemDefinition`・`MenuSeparatorDefinition`・`MenuItemFacts`・`MenuItemState`）・`isCanvasManageLocked(fileState)`・`resolveMenuItemStates(facts)`を書く。状態なし・DOMなし。importは`import { isListLocked } from './ItemListRules.js';`の1つだけ（ファイルの4項目の判定に使う。対応表・`ShapeOrderOperation`・`OperationMode`をimportしない）。キャンバスの管理のロック（`isListLocked(fileState) || fileState.canManage !== true`）は公開（export）の`isCanvasManageLocked`の1か所に置き、新規・開くの2項目は`!isCanvasManageLocked(fileState)`で使う（`CanvasPalette`の行のロックもタスク9でこの関数を注入で使う。JSDocにその旨を書く）。インポート・出力（JS）は`!isListLocked(fileState)`（`loading || busy`を書き写さない）。`ItemListRules.js`は変えない。`title`の3つは`index.html`の今のボタンの`title`の文字列をそのまま写す。先頭に責務定義（3行以内）とJSDoc。
        *   「要件8」の`MenuItemRules.test.js`の観点のとおりにテストを書く。表示するキーの突き合わせは、偽の`document`（`addEventListener`で受けた`keydown`の関数を控え、`activeElement`は`null`）を`globalThis`に置いて`KeyboardShortcuts`を生成し、名前と引数を記録する注入の関数（`isDragging`・`isCancelableDrag`は偽）へ、`keyLabel`から読み直したキーの`keydown`（`code`・`ctrlKey`・`shiftKey`・`altKey: false`・`metaKey: false`・`repeat: false`・`isComposing: false`・`preventDefault`）を送って確かめる（`test/core/KeyboardShortcuts.keydown.test.js`の偽の`document`の置き方・戻し方にならう）。
*   [x] タスク3: メニューを開いている間のキー（`KeyboardShortcuts`の第2引数）とテスト
    *   **対象ファイル** :
        *   `./js/core/KeyboardShortcuts.js` :（更新）
        *   `./test/core/KeyboardShortcuts.menu.test.js` :（新規）
    *   **作業内容** :
        *   「要件3」のとおり。`import { MENU_KEY_ACTION, resolveMenuOpenKey } from './MenuBarRules.js';`を足し、コンストラクタに省ける第2引数`menuKeyGate`（typedef`MenuKeyGate`）を足して非公開のフィールドに控え、`#handleKeyDown`に手順2bを足す（手順の番号のJSDocにも足す）。対応表・`#findBinding`・`findCancelableDragBinding`・第1引数の検査（必須の名前）は変えない。責務定義（3行以内）に「メニューを開いている間のキーの扱い（注入の照会）」の趣旨を足す。対応表のJSDocの「`index.html`の各ボタンの`title`…手動で一致させている」に、メニューの項目の表示するキー（`core/MenuItemRules`）はテストで突き合わせることを足す。
        *   「要件8」の`KeyboardShortcuts.menu.test.js`の観点のとおりにテストを書く（偽の`document`は`KeyboardShortcuts.keydown.test.js`にならう）。`main.js`はまだ第2引数を渡さない（閉じているのと同じ）。
*   [x] タスク4: 新しい押せる/押せないの照会（`ClipboardController`・`GroupEditor`・`ShapeOrderEditor`）とテスト
    *   **対象ファイル** :
        *   `./js/edit/ClipboardController.js` :（更新）
        *   `./js/edit/GroupEditor.js` :（更新）
        *   `./js/edit/ShapeOrderEditor.js` :（更新）
        *   `./test/edit/ClipboardController.availability.test.js` :（新規）
        *   `./test/edit/GroupEditor.availability.test.js` :（新規）
        *   `./test/edit/ShapeOrderEditor.availability.test.js` :（新規）
    *   **作業内容** :
        *   「要件4」の`ClipboardController`・`GroupEditor`・`ShapeOrderEditor`の項のとおり。照会は図形・選択・クリップボード・記録先を変えない純粋な照会にする。既存の`copy`・`cut`・`duplicate`・`groupSelection`・`ungroupSelection`・`apply`の処理・戻り値・`beginEdit`／`commitEdit`の呼び方は変えない（判定の部分を共有の非公開の関数へ出すだけ）。クラスJSDoc・メソッドのJSDocに照会と「キーの経路と同じ判定」を書く。
        *   「要件8」の3つの`*.availability.test.js`の観点のとおりにテストを書く。偽の`model`・記録先・`deleteSelection`は既存のテスト（`ClipboardController.test.js`・`GroupEditor.test.js`・`ShapeOrderEditor.test.js`等）の作り方を読んでならう（既存のテストファイルは変えない）。`main.js`はまだ照会を使わない（`ClipboardController`の`canDeleteSelection`は既定のまま）。
*   [x] タスク5: メニューから呼ぶ公開の照会・入口（`InputTracker`・`ItemListWiring`・`DisplayWiring`・`CanvasPalette`）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新。`canDeleteSelection()`の追加と`deleteSelection()`の冒頭の書き換え、そのJSDocのみ）
        *   `./js/wiring/ItemListWiring.js` :（更新。`isCompoundToggleAvailable()`・`toggleCompound()`の追加と`#handleCompoundToggle`の置き換え、そのJSDocのみ）
        *   `./js/wiring/DisplayWiring.js` :（更新。`fitView()`の追加とJSDocのみ）
        *   `./js/palette/CanvasPalette.js` :（更新。`openFilePicker()`・`openImportPicker()`と、そのための`input`のフィールドの控え）
        *   `./js/main.js` :（更新。`// 7.5.`の`ClipboardController`の生成へ`canDeleteSelection: () => inputTracker.canDeleteSelection()`を足すのみ）
        *   `./test/palette/CanvasPalette.test.js` :（更新。テストの追加のみ。既存の`it`は変えない）
    *   **作業内容** :
        *   「要件4」の`InputTracker`・`ItemListWiring`・`DisplayWiring`・`CanvasPalette`の項のとおり。`InputTracker.deleteSelection()`の受理条件は`canDeleteSelection()`だけに置く（`deleteSelection()`のJSDocの「受理条件…はこのメソッド内でのみ判定する」を「`canDeleteSelection()`でのみ判定する」の趣旨に直す）。`ItemListWiring`の複合パスのボタンの`onCompoundToggle`は`toggleCompound()`を呼ぶ（働きは今と同じ）。`CanvasPalette`の4つのボタンと`render`の`isLocked`の式はこのタスクでは残す（ボタンを消し、行のロックを注入の`isManageLocked`へ替えるのはタスク9）。
        *   `CanvasPalette.test.js`へ「要件8」のタスク5の分のテストを足す（偽のルート要素の補助関数は今のまま使う）。
*   [x] タスク6: メニューバーのDOM（`palette/MenuBar`）
    *   **対象ファイル** :
        *   `./js/palette/MenuBar.js` :（新規）
    *   **作業内容** :
        *   `MenuBar.js`：「要件2」の「DOM」のとおり（覆いの`mousedown`と、開いている間だけ`#menu-bar`の名前・プルダウンでない所の`mousedown`を外の押下として扱うこと（閉じている間は`preventDefault()`も`onOutsidePress()`もしない。開閉は直近の`render`の`openMenuId`の控えで知る）を含む）。importなし。先頭に責務定義（3行以内）、クラスJSDoc（■ 構成・■ 操作・■ 表示）・コンストラクタ・`render`・非公開のフィールドとメソッド・typedef（`MenuBarOptions`・`MenuBarRenderState`。`menus`の形は`MenuItemRules`の`MenuDefinition`と同じで、形を変えるときは両方をそろえる旨を書く）にJSDoc。
        *   このタスクでは`MenuBar.js`をどこからもimportしない（配線はタスク7）。`index.html`・`main.js`・テストは変えないため、画面は今のまま開け、`node --test`は今の全件が合格する。`MenuBar.js`に寸法のpxの数値を書いていないこと、`aria-pressed`・`aria-checked`を付けていないことを確かめる。DOMの部品のためテストは足さない（要件8）。
*   [x] タスク7: メニューバーの配線と画面（`wiring/MenuBarWiring`・`index.html`・`main.js`）
    *   **対象ファイル** :
        *   `./js/wiring/MenuBarWiring.js` :（新規）
        *   `./index.html` :（更新。1行目の先頭に`nav#menu-bar`、`header#toolbar`の中に`#menu-backdrop`、`<style>`にメニューのCSSを足すのみ。今のボタンはこのタスクでは消さない）
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   `MenuBarWiring.js`：「要件2」の「配線と状態」のとおり。判定・計算を書かず、規則の結果を`MenuBar`へ渡す・注入の関数を呼ぶだけ。先頭に責務定義（3行以内）、クラスJSDoc（公開は`isOpen()`・`close()`のみ、開閉の状態は保存しない・履歴に入れない、項目の状態は開くとき・押したとき・`canvasFileOperations.onChange`で求める）とJSDoc。
        *   `index.html`：「用語」「要件6」のとおりに`<nav id="menu-bar" class="toolbar-group menu-bar"></nav>`を1行目の最初の子に、`<div id="menu-backdrop" class="menu-backdrop" hidden></div>`を`header#toolbar`の子（行の外）に置き、「要件4」の見た目・「要件6」の重なりのCSSをコメント付きで足す。
        *   `main.js`：`MenuBarWiring`のimport（1行）。`// 8.`の`new KeyboardShortcuts({ … })`の中身を`const shortcutActions = { … };`へそのまま移し（中身・コメント・順は一字も変えない）、新しいブロック`// 8.1. メニューバー配線`で`const menuBarWiring = new MenuBarWiring({ hostElement: document.getElementById('toolbar'), model, historyManager, inputTracker, clipboardController, pathJoiner, pathSplitEditor, groupEditor, shapeOrderEditor, transformInputEditor, displayState, canvasFileOperations, isDragging: () => shortcutActions.isDragging(), canToggleCompound: () => itemListWiring.isCompoundToggleAvailable(), runShortcutAction: (action, arg) => shortcutActions[action](arg), commands: { … } })`（`commands`の9つは「メニューの全項目の表」の経路のとおり。`toggleCompound: () => itemListWiring.toggleCompound()`・`fitView: () => displayWiring.fitView()`を含む。`itemListWiring`・`displayWiring`のインスタンスそのものは渡さない）を生成し、その後で`new KeyboardShortcuts(shortcutActions, { isMenuOpen: () => menuBarWiring.isOpen(), closeMenu: () => menuBarWiring.close() })`とする。説明コメントを付ける（判定・計算を書かない）。
        *   このタスクの終わりでは今のボタン（↶↷🗑🔗・キャンバスの一覧のパネルの4つ）とメニューの両方が働く状態。`MenuBarWiring.js`・`main.js`に寸法のpxの数値を書いていないこと、`aria-pressed`・`aria-checked`を付けていないことを確かめる（`MenuBar.js`はタスク6で確かめたものを変えない）。
*   [x] タスク8: 1行目の↶↷🗑🔗をなくす（`index.html`・`main.js`）
    *   **対象ファイル** :
        *   `./index.html` :（更新）
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   「要件5」の1つ目のとおり。`index.html`の2つのまとまりを消す（1行目は`nav#menu-bar`→`#option-style-group`）。`main.js`の`// 6.`のボタンの取得・3つの同期関数とその登録・`click`の登録・起動時の3つの呼び出し（とその前のコメント）を消す。`performUndo`・`performRedo`・`performJoin`・`pathJoiner`・`resetViewToCenter`・`viewResetBtn`・`syncZoomDisplay`は残す。
        *   コメントの直し：`// 3.5.`の「取り消し・やり直しボタンの配線は「// 6.」」、`performUndo`・`performRedo`・`performJoin`のJSDocの「ツールバーの取り消しボタン」「結合ボタン」等をメニューの項目に、`// 6.`の見出し、`// 8.`の`deleteSelection`・`join`・`undo`の注入のコメントの「削除ボタン」「結合ボタン」「取り消し・やり直しボタン」を今の画面の意味に直す。
        *   終わりに`js/`・`index.html`で`history-undo`・`history-redo`・`selection-delete`・`selection-join`・`historyUndoBtn`・`historyRedoBtn`・`deleteSelectionBtn`・`joinSelectionBtn`・`syncHistoryButtonState`・`syncDeleteButtonState`・`syncJoinButtonState`を検索し、残っていないことを確かめる。
*   [x] タスク9: キャンバスの一覧のパネルのボタン4つをなくす（`index.html`・`CanvasPalette`・`main.js`・テスト）
    *   **対象ファイル** :
        *   `./index.html` :（更新）
        *   `./js/palette/CanvasPalette.js` :（更新）
        *   `./js/main.js` :（更新。`// 7.6.`の`new CanvasPalette(…)`の引数（`onCreate`・`onExportSprite`を除き、`isManageLocked: isCanvasManageLocked`を足す）とその前後のコメント、`import { isCanvasManageLocked } from './core/MenuItemRules.js';`の1行の追加のみ）
        *   `./test/palette/CanvasPalette.test.js` :（更新）
    *   **作業内容** :
        *   「要件5」の2つ目のとおり。`index.html`の4つのボタンと`.canvas-file-row`（DOM・CSS2規則とそのコメント）を消す。`CanvasPalette`の責務定義・クラスJSDoc（■ 操作・■ 表示の規則）・typedef`CanvasPaletteActions`・コンストラクタのJSDocと検査・`render`のJSDocを、行・通知・隠したファイルの入力欄・`openFilePicker()`／`openImportPicker()`・注入の`isManageLocked`の形に直す（`ISSUE_MESSAGES`・`FILE_NOTICE_MESSAGES`の文言は変えない）。typedef`CanvasPaletteActions`に`isManageLocked`（`(state: CanvasPaletteState) => boolean`。行のボタンを押せない状態にするかを決める規則。`main.js`が`core/MenuItemRules.isCanvasManageLocked`を渡す）を足し、コンストラクタはほかのコールバックと同じ検査で関数でなければ`Error`（文言に`isManageLocked`を足す）。`render`の行の`isLocked`は`this.#actions.isManageLocked(state)`（`Boolean`で真偽値にする）で求め、式`busy || !canManage || loading`をなくす（`isFileBusy`はボタンとともに消す）。クラスJSDocの「表示の規則」の行のロックは「注入の`isManageLocked(state)`が真なら各行のボタンを`disabled`にする（判定は`core/MenuItemRules.isCanvasManageLocked`の1か所で、メニューの新規・開くと同じ関数）」の趣旨にする（要件5。`ItemListPanel`の`resolveNameEditKey`と同じ注入の形で、`CanvasPalette`は今のままimportを持たない）。`main.js`は`onCreate`・`onExportSprite`を渡さず、`isManageLocked: isCanvasManageLocked`を渡す（`core/MenuItemRules`のimportを1行足す）。
        *   `CanvasPalette.test.js`：「要件8」の「消すテスト」の表の5件を消し、補助関数（`SELECTORS`・`createActions`）から消したボタン・コールバックを除き、`createActions`に`isManageLocked`を足し、「要件8」のタスク9の分のテスト（注入の`isManageLocked`が行のボタンの`disabled`に使われることを含む）を足す。残す3件の確かめる値は変えない。
        *   終わりに`js/`・`index.html`・`test/`で`canvas-create`・`canvas-export-sprite`・`canvas-open-file"`（ボタンのid。`canvas-open-file-input`は残る）・`canvas-import"`（同。`canvas-import-file-input`は残る）・`canvas-file-row`・`onCreate`・`onExportSprite`・`#handleCreate`・`#handleExportSprite`を検索し、残っていないことを確かめる。`js/palette/CanvasPalette.js`で`canManage`・`state.busy`を検索し、ロックを決める式が残っていないこと（JSDocのtypedefの項目の説明だけであること）を確かめる。
*   [x] タスク10: JSDoc・コメントの確かめと全体の確かめ
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新。JSDoc・コメントのみ）
        *   `./js/core/KeyboardShortcuts.js` :（更新。JSDoc・コメントのみ）
        *   タスク1〜9で足した・変えた`.js`（必要な場合だけ。JSDoc・コメントのみ）
        *   `./_log/res/261130_1649_RES_Phase13-02_Menu_Bar.md` :（4章の記入のみ）
    *   **作業内容** :
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する：タスク1〜9で足した・変えた`.js`の先頭の責務定義（3行以内）、クラス・関数・メソッド・typedef・定数・テストの補助関数のJSDocに漏れが無いこと。
        *   `InputTracker.js`のJSDoc（クラスJSDocの「削除ボタン・ショートカット…」、`deleteSelection`・`deleteSelectionOrVertices`・`canDeleteSelectionOrVertices`の「削除ボタン」）と`KeyboardShortcuts.js`の`ShortcutActions`の説明で、なくなったボタンを今の画面（メニューの「削除」等）の意味に直す（識別子・処理は変えない）。触っていないファイル（`VertexEditRules.js`等）のコメントは直さない。
        *   全体の確かめ（コードは変えない）：REQのコミット`570859e`との差分で、`io/`・`shapes/`・`js/check/`・`CanvasManager.js`・`sprite-check.html`・`WindowManager.js`・`DragTracker.js`・`FocusKeyYieldRules.js`・`AltKeyGuard.js`・`SidePanelWiring.js`・`SidePanelColumn.js`・`SidePanelLayoutRules.js`・`DisplayState.js`・`ItemListPanel.js`が変わっていないこと（例：`git diff 570859e --stat -- js/io js/shapes js/check js/core/CanvasManager.js sprite-check.html js/core/WindowManager.js js/core/DragTracker.js js/core/FocusKeyYieldRules.js js/core/AltKeyGuard.js js/wiring/SidePanelWiring.js js/palette/SidePanelColumn.js js/core/SidePanelLayoutRules.js js/core/DisplayState.js js/palette/ItemListPanel.js`が何も出さないこと）、`git diff 570859e --name-status -- test`が足した6ファイルの`A`と`test/palette/CanvasPalette.test.js`の`M`だけであること、`KeyboardShortcuts.js`の`SHORTCUT_BINDINGS`の中身が変わっていないこと（`git diff 570859e -- js/core/KeyboardShortcuts.js`で対応表の行に差分が無いこと）、`js/`に`aria-pressed`・`aria-checked`をメニューへ付ける箇所が無いこと、`MenuBar.js`・`MenuBarWiring.js`・`main.js`に寸法のpxの数値が無いことを確かめ、結果を4章に書く（食い違いがあれば直さずに書き、懸念事項へも書く）。`node --test`の全件合格を確かめる。
*   [x] タスク11: 開発資料の反映（`PROJECT_ARCHITECTURE.md`と`index.html`の寸法の見積もり）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
        *   `./index.html` :（更新。CSSコメントの寸法の見積もりの直しのみ）
    *   **作業内容** :
        *   本作業の最終固定タスクの1つ目（実装AIによる開発資料の書き換えの明示的な例外）。「開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定」の`PROJECT_ARCHITECTURE.md`の項と、各タスクで追記された項を反映する。REQの【計画書に必ず含めるべき固定タスク】に挙げられた箇所（1章の構成図・依存方向の列挙、3章のキーボード操作の受け付けにメニューを開いている間の扱い、6.・7.・8.・9.・11.・14.・15.などの呼び出し元にメニューの項目を足し、なくなったボタンの記述を直す、メニューバーの節）を漏らさない。直した後、`PROJECT_ARCHITECTURE.md`の中を「`#history-undo`」「`#history-redo`」「`#selection-delete`」「`#selection-join`」「`syncJoinButtonState`」「`syncDeleteButtonState`」「`syncHistoryButtonState`」「削除ボタン」「結合ボタン」「取り消しボタン」「`#canvas-create`」「`#canvas-export-sprite`」「`#canvas-open-file`」「`#canvas-import`」「新規作成」で検索し、本作業の後の実際と食い違う記述が残っていないことを確かめる（過去のPhaseの経緯として正しい記述は残してよい）。
        *   `index.html`のCSSコメントの1行目の幅の見積もり（「左右の余白16px＋取り消し/やり直し68px＋削除/結合68px＋…」）を、メニューバー（4つの名前）＋区切り＋スタイルの値に直す（名前の幅は実際の`.menu-name`のCSSから見積もる）。キャンバスの一覧のパネルの高さに触れるコメントがあれば、ボタンの段が無い形に直す。
        *   書き換える前に行末（CRLF／LF）を実測し、保つ。
*   [x] タスク12: 開発資料の反映（`_doc/arch/`のモジュールのファイル）
    *   **対象ファイル** :
        *   `./_doc/arch/01_index_html.md` :（更新）
        *   `./_doc/arch/02_main.md` :（更新）
        *   `./_doc/arch/06_InputTracker.md` :（更新）
        *   `./_doc/arch/07_KeyboardShortcuts.md` :（更新）
        *   `./_doc/arch/13_palette.md` :（更新）
        *   `./_doc/arch/14_edit.md` :（更新）
        *   `./_doc/arch/36_DisplayWiring.md` :（更新）
        *   `./_doc/arch/48_ItemListRules.md` :（更新）
        *   `./_doc/arch/53_ItemListWiring.md` :（更新）
        *   `./_doc/arch/73_MenuBarRules.md` :（新規）
        *   `./_doc/arch/74_MenuItemRules.md` :（新規）
        *   `./_doc/arch/75_MenuBarWiring.md` :（新規）
    *   **作業内容** :
        *   「開発資料の更新予定」の`_doc/arch/`（タスク12）の各項と、各タスクで追記された項のうちこれらのファイルに当たるものを反映する。書き換える前に各ファイルの行末を実測し、保つ（計画時は`48_ItemListRules.md`だけLFで、ほかはどれもCRLF。新しいファイルはCRLF）。`02_main.md`の`main.js`の行数は`wc -l`で実測して直す。新しいファイルは`71_SidePanelLayoutRules.md`・`72_SidePanelWiring.md`の書き方にならう。
        *   このタスクでは`16_test.md`（タスク13）には触れない。
*   [x] タスク13: 開発資料の反映（`_doc/arch/16_test.md`）
    *   **対象ファイル** :
        *   `./_doc/arch/16_test.md` :（更新）
    *   **作業内容** :
        *   「開発資料の更新予定」の`16_test.md`の項を反映する（新しいテストファイルの件数・観点、`CanvasPalette.test.js`の消した5件と理由・足したテスト（注入の`isManageLocked`が行のボタンの`disabled`に使われることを含む）、テストできない箇所）。件数は`node --test`の実行結果で数える。書き換える前に行末を実測し、保つ。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: メニューの開閉の規則（`core/MenuBarRules`）とテスト
*   **作業内容** :
    *   `js/core/MenuBarRules.js`（新規・CRLF）：`MENU_KEY_ACTION`・`resolveMenuNamePress`・`resolveMenuNameHover`・`resolveOutsidePress`・`resolveItemPress`・`resolveMenuOpenKey`。状態なし・DOMなし・importなし。
    *   `test/core/MenuBarRules.test.js`（新規・CRLF）：要件8の観点（開閉の各場合・引数を書き換えない・キーの扱い）。
    *   `node --test`：tests 4283 / suites 714 / fail 0。
    *   判断：`resolveMenuNamePress`は開いているのが同じidなら閉じる、ほかが開いていれば（ドラッグ中でも）切り替え、閉じていてドラッグ中なら`null`の順で判定。`resolveOutsidePress`は未使用の引数`openMenuId`を分割代入で受けるだけ。

### タスク2: メニューの項目の定義と押せる/押せないの規則（`core/MenuItemRules`）とテスト
*   **作業内容** :
    *   `js/core/MenuItemRules.js`（新規・CRLF）：`MENU_DEFINITIONS`（凍結。4メニュー・34項目・区切りは表のとおり）・typedef 5つ・`isCanvasManageLocked(fileState)`・`resolveMenuItemStates(facts)`。importは`ItemListRules`の`isListLocked`だけ。先頭の責務定義に、キャンバスの管理のロックの共有を明記。`title`3つは`index.html`の今のボタンからそのまま写した。
    *   `test/core/MenuItemRules.test.js`（新規・CRLF）：定義の並び・件数・`checkable`・`command`・`title`・凍結、26個の`keyLabel`を読み直して偽の`document`の`KeyboardShortcuts`へ送る突き合わせ、`isCanvasManageLocked`（8通り・余分な項目）、`resolveMenuItemStates`（8通り・各判定・✓・`true`以外は偽・引数を書き換えない）。
    *   `node --test`：tests 4307 / suites 718 / fail 0。
    *   判断：`delete`の`keyAction`は対応表の`deleteSelection`（`command`は`deleteSelectionOrVertices`）。ズームの`keyLabel`の突き合わせは`Ctrl++`→`NumpadAdd`・`Ctrl+-`→`NumpadSubtract`。`hidePanels`の✓は`floatWindowsVisible === false`。貼り付けは`isClipboardEmpty === false`のときだけ押せる（`true`以外が偽の扱いのため）。

### タスク3: メニューを開いている間のキー（`KeyboardShortcuts`の第2引数）とテスト
*   **作業内容** :
    *   `js/core/KeyboardShortcuts.js`（更新・LF）：`MenuBarRules`をimport、typedef`MenuKeyGate`、コンストラクタの第2引数`menuKeyGate`（省略可。非公開`#isMenuOpen`・`#closeMenu`）、`#handleKeyDown`の手順2b（JSDocの手順にも追記）。責務定義・対応表のJSDocにメニューの表示するキーとの突き合わせを追記。対応表・`#findBinding`・`findCancelableDragBinding`・第1引数の検査は変えていない。
    *   `test/core/KeyboardShortcuts.menu.test.js`（新規・CRLF）：要件8の観点（Esc・ほかの対応表のキー・対応表に無いキー・IME/テキスト入力・閉じている間・第2引数の省略・関数でない値）。
    *   `node --test`：tests 4315 / suites 719 / fail 0。
    *   判断：第2引数がオブジェクトでない値（文字列等）でも`Error`にした。`main.js`はまだ第2引数を渡さない。

### タスク4: 新しい押せる/押せないの照会（`ClipboardController`・`GroupEditor`・`ShapeOrderEditor`）とテスト
*   **作業内容** :
    *   `js/edit/ClipboardController.js`（更新・CRLF）：省ける依存`canDeleteSelection`（既定`() => true`）、`canCopy()`（`#pickSelection() !== null`）、`canCut()`（`#pickRemovable() !== null && canDeleteSelection()`）。`copy`・`cut`・`duplicate`は変えていない。
    *   `js/edit/GroupEditor.js`（更新・CRLF）：`canGroupSelection()`・`canUngroupSelection()`、非公開`#collectUngroupTargets()`（今の`collect`を出した）。`groupSelection()`・`ungroupSelection()`の冒頭は新しい照会を使う形（処理・戻り値は同じ）。
    *   `js/edit/ShapeOrderEditor.js`（更新・CRLF）：`canApply(operation)`、非公開`#resolveOrderPlan(operation)`（`{ items, isUnit, canApply }`）。`apply()`はこれを使う（未知の操作の`Error`の位置は`beginEdit`より前のまま）。
    *   `test/edit/ClipboardController.availability.test.js`・`GroupEditor.availability.test.js`・`ShapeOrderEditor.availability.test.js`（新規・CRLF）：要件8の観点（照会と実行の結果の一致、状態・記録先を変えない、既定・未知の操作）。
    *   `node --test`：tests 4448 / suites 726 / fail 0。
    *   判断：`canUngroupSelection()`は`canEditGroups`が偽なら`#collectUngroupTargets()`を呼ばない（短絡）。`main.js`は照会をまだ使わない。

### タスク5: メニューから呼ぶ公開の照会・入口（`InputTracker`・`ItemListWiring`・`DisplayWiring`・`CanvasPalette`）
*   **作業内容** :
    *   `js/core/InputTracker.js`（更新）：公開`canDeleteSelection()`（選択モード・`IDLE`・ドラッグ中でない・`model.hasRemovableSelection()`）を追加。`deleteSelection()`の冒頭は`if (!this.canDeleteSelection()) return false;`。`deleteSelection()`のJSDocの受理条件を「`canDeleteSelection()`でのみ判定する」へ直した。
    *   `js/wiring/ItemListWiring.js`（更新）：非公開`#canToggleCompoundNow(state)`（受理の式の1か所）、公開`isCompoundToggleAvailable()`・`toggleCompound()`。`#handleCompoundToggle`は`toggleCompound()`へ置き換え、`onCompoundToggle`は`toggleCompound()`を呼ぶ（働きは同じ）。クラスJSDocの公開の一覧を更新。
    *   `js/wiring/DisplayWiring.js`（更新）：公開`fitView()`（`#fitViewToShapes()`を呼ぶだけ）。⛶の`click`の登録は今のまま。クラスJSDocを更新。
    *   `js/palette/CanvasPalette.js`（更新）：非公開フィールド`#openFileInput`・`#importFileInput`、公開`openFilePicker()`・`openImportPicker()`（配線していなければ何もしない）。4つのボタンと`render`の`isLocked`は残した（タスク9）。
    *   `js/main.js`（更新）：`ClipboardController`の生成へ`canDeleteSelection: () => inputTracker.canDeleteSelection()`を追加のみ。
    *   `test/palette/CanvasPalette.test.js`（更新・追加のみ）：新しい`describe`に6件（2つのメソッドが各`input`の`click()`を1回・ボタンを経由しない・`change`で`onOpenFile`／`onImportFile`へ渡し`value`を空に・`blur()`・ファイル無しで呼ばない・配線なしで例外にならない）。
    *   `node --test`：tests 4454 / suites 727 / fail 0。
    *   判断：`InputTracker.canDeleteSelection()`と`ItemListWiring`の2つの公開メソッドの単体テストは要件8に無いため足していない（既存のテストが`deleteSelection()`・複合パスのボタンの経路を通る）。

### タスク6: メニューバーのDOM（`palette/MenuBar`）
*   **作業内容** :
    *   `js/palette/MenuBar.js`（新規・CRLF）：importなし。コンストラクタ`(hostElement, { menus, onMenuNamePress, onMenuNameHover, onItemPress, onOutsidePress })`（コールバックが関数でなければ`Error`、`#menu-bar`・`#menu-backdrop`が欠ければ`console.warn`して配線しない）、`render({ openMenuId, itemStates })`。DOMは`createElement`・`textContent`で作成。覆いの`mousedown`と、開いている間（直近の`render`の`openMenuId`の控え`#renderedOpenMenuId`）だけ`#menu-bar`の名前・プルダウン外の`mousedown`を外の押下として`preventDefault()`＋`onOutsidePress()`。typedef`MenuBarItem`・`MenuBarSeparator`・`MenuBarMenu`（`MenuDefinition`と形を揃える旨を記載）・`MenuBarOptions`・`MenuBarRenderState`。
    *   どこからもimportしていない。`aria-pressed`・`aria-checked`・px値は書いていない（コメントの言及のみ）。`node --test`：tests 4454 / suites 727 / fail 0。
    *   判断：`render`の`itemStates`に無い項目idは触らない。`openMenuId`が未知のidなら全プルダウンを隠すが覆いは出る（呼び出し側が規則から求めた値だけを渡す前提）。

### タスク7: メニューバーの配線と画面（`wiring/MenuBarWiring`・`index.html`・`main.js`）
*   **作業内容** :
    *   `js/wiring/MenuBarWiring.js`（新規・CRLF）：`MenuBar`を生成し、名前の押下・ホバー・外の押下・項目の押下を`core/MenuBarRules`の規則に通して`#openMenuId`へ反映。公開は`isOpen()`・`close()`のみ。項目の状態は`#collectFacts()`（照会を集めるだけ）→`resolveMenuItemStates`で、開くとき・押したとき・開いている間の`canvasFileOperations.onChange`で求める。押せる項目は先に閉じてから`commands[command]()`または`runShortcutAction(keyAction, keyArg)`を同期的に呼ぶ。`isDragging`・`canToggleCompound`・`runShortcutAction`が関数でない／`command`に当たる関数が`commands`に無ければ`Error`。
    *   `index.html`：`header#toolbar`の先頭に`#menu-backdrop`、1行目の最初の子に`nav#menu-bar.toolbar-group.menu-bar`を足し、`.menu-*`・`.toolbar.is-menu-open`のCSSを`.status-bar`の規則の直前へ追加（既存のボタンは残している）。
    *   `js/main.js`：`MenuBarWiring`のimport、`// 8.`の`new KeyboardShortcuts({…})`の中身を`const shortcutActions = {…};`へ移し（中身は不変）、`// 8.1.`で`menuBarWiring`を生成（`commands`の9つ。`itemListWiring`・`displayWiring`は渡さない）、その後`new KeyboardShortcuts(shortcutActions, { isMenuOpen, closeMenu })`。
    *   `node --test`：tests 4454 / pass 4454 / fail 0。`MenuBarWiring.js`にpx数値・`aria-pressed`・`aria-checked`なし。

### タスク8: 1行目の↶↷🗑🔗をなくす（`index.html`・`main.js`）
*   **作業内容** :
    *   `index.html`：取り消し/やり直しのまとまり・削除/結合のまとまり（`#history-undo`・`#history-redo`・`#selection-delete`・`#selection-join`）を削除（1行目は`nav#menu-bar`→`#option-style-group`）。
    *   `js/main.js`：`// 6.`のボタン取得4つ・`syncDeleteButtonState`・`syncJoinButtonState`・`syncHistoryButtonState`とその`onChange`登録（`viewTransform.onChange(syncJoinButtonState)`含む）・`click`登録・起動時の3つの呼び出しを削除。`performUndo`・`performRedo`・`performJoin`・`pathJoiner`・`resetViewToCenter`・`viewResetBtn`・`syncZoomDisplay`は残した。
    *   コメント：`// 3.5.`、`performUndo`・`performRedo`・`performJoin`のJSDoc、`// 6.`の見出し（「ステータスバー配線」）、`// 8.`の注入のコメント等のボタン表現をメニューの項目に直した。
    *   検索：`js/`・`index.html`に旧id・変数名・同期関数名の残りなし。`node --test`：tests 4454 / pass 4454 / fail 0。

### タスク9: キャンバスの一覧のパネルのボタン4つをなくす（`index.html`・`CanvasPalette`・`main.js`・テスト）
*   **作業内容** :
    *   `index.html`：`#canvas-create`・`#canvas-export-sprite`・`.canvas-file-row`（`#canvas-open-file`・`#canvas-import`）のDOMと、`.canvas-file-row`のCSS2規則・そのコメントを削除（隠した`input`2つ・一覧・知らせは残した）。
    *   `js/palette/CanvasPalette.js`：責務定義・typedef`CanvasPaletteActions`（`onCreate`・`onExportSprite`を除き`isManageLocked`を追加）・クラスJSDoc・コンストラクタの検査（`isManageLocked`が関数でなければ`Error`）・`render`のJSDocを直した。ボタンのフィールド・`#handleCreate`・`#handleExportSprite`・`isFileBusy`を削除。`#bindFilePicker`を`#bindFileInput`（`input`の`change`だけ）にした。`render`の行の`isLocked`は`Boolean(this.#actions.isManageLocked(state))`で、式`busy || !canManage || loading`はなくした。
    *   `js/main.js`：`import { isCanvasManageLocked } from './core/MenuItemRules.js';`を足し、`new CanvasPalette(…)`から`onCreate`・`onExportSprite`を除き`isManageLocked: isCanvasManageLocked`を渡す。前のコメントを直した。
    *   `test/palette/CanvasPalette.test.js`：消すテスト5件を消し、`SELECTORS`・`createActions`を直し、「配線される」「消した4つのボタンのidを照会しない」「`onOpenFile`欠けで`Error`」「`isManageLocked`が関数でないと`Error`」と、注入の`isManageLocked`が行の3ボタンの`disabled`に使われる`describe`（戻り値の真偽・`busy`/`canManage`によらないこと・`loading`で読み込み中）を足した。
    *   検索：`js/`・`index.html`に旧id・`canvas-file-row`・`onCreate`・`onExportSprite`の残りなし（`test/`は「照会しない」テストの文字列だけ）。`CanvasPalette.js`の`canManage`・`busy`はJSDocのtypedef・説明のみ。`node --test`：tests 4457 / pass 4457 / fail 0。

### タスク10: JSDoc・コメントの確かめと全体の確かめ
*   **作業内容** :
    *   `js/core/InputTracker.js`のコメント6か所（167・241・709・857・874・875行付近）で、なくなった「削除ボタン」をメニューの「削除」に直した（875行の「今の削除ボタンの式そのまま」は「以前の削除ボタンの式そのまま」）。識別子・処理は変えていない。`KeyboardShortcuts.js`の`ShortcutActions`の説明にはなくなったボタンの表現が無く、変更なし。`VertexEditRules.js`は触っていないので直していない。
    *   `test/core/MenuItemRules.test.js`の偽の`document`の`addEventListener`と偽のイベントの`preventDefault()`にJSDocを足した。
    *   全体の確かめ：`570859e`との差分で変更不可のファイル群の差分は無し、`test`は6ファイルの`A`と`CanvasPalette.test.js`の`M`だけ、`KeyboardShortcuts.js`は`SHORTCUT_BINDINGS`の行の差分無し、`aria-pressed`・`aria-checked`をメニューへ付ける箇所は無し（`MenuBar.js`の「付けない」というコメントだけ）、`MenuBar.js`・`MenuBarWiring.js`・`main.js`に寸法のpxの数値は無し（`main.js`の「1px」は`UnitSnapSettings`のコメントで寸法ではない）。食い違いは無し。
    *   `node --test`：tests 4457 / pass 4457 / fail 0。

### タスク11: 開発資料の反映（`PROJECT_ARCHITECTURE.md`と`index.html`の寸法の見積もり）
*   **作業内容** :
    *   行末を実測した：`PROJECT_ARCHITECTURE.md`・`index.html`はどちらもCRLF（書き換え後も全行CRLFで、LFだけの行は無い）。
    *   `PROJECT_ARCHITECTURE.md`を反映した。1章：構成図（`index.html`の項・`core/`に`MenuBarRules.js`・`MenuItemRules.js`・`KeyboardShortcuts.js`の項に第2引数と手順2b・`ItemListRules.js`の項の使う側・`VertexEditRules.js`の項の「削除ボタン」→メニューの「削除」・`palette/`に`MenuBar.js`と`CanvasPalette.js`の説明・`wiring/`に`MenuBarWiring.js`・`edit/`の3ファイルの照会・`test/`に6ファイル）、「存在しないもの」にPhase 13-02の項、「フォルダ分割の方針」の`core/`・`palette/`・`wiring/`の項、依存方向。3章：冒頭の同期の経路、1.（読み込み中）、3.（キーボード操作に手順2b・削除の受理に`canDeleteSelection()`）、6.（適用の流れ・記録の項の「ボタン」）、7.、8.・9.（呼び出し元）、11.（結合の流れ・押せる/押せないの求め方）、13.（1行目の並びと幅の見積もり約481px）、14.、15.（メニューの「表示」の項）、22.（取り消しボタン）、27.・28.・30.・31.（メニューの項目の項）、29.（削除ボタンの記述）、32.（ボタンの段をなくしたこと）、新しい節33.「メニューバー」（用語・項目の表・押したとき・押せる/押せない・開閉の規則・覆いと重なり・開いている間のキー・`aria-pressed`・モジュールの分担・画面から移るもの・やらないこと・計画で決めたこと・確認の状況）。4章の表に73〜75の3行。
    *   確かめ：RESの検索語（`#history-undo`・`#history-redo`・`#selection-delete`・`#selection-join`・`syncJoinButtonState`・`syncDeleteButtonState`・`syncHistoryButtonState`・削除ボタン・結合ボタン・取り消しボタン・`#canvas-create`・`#canvas-export-sprite`・`#canvas-open-file`・`#canvas-import`・新規作成）で検索し、現在形で本作業の後の実際と食い違う記述が無いことを確かめた。残るのは、今回の作業でなくなったものを説明する記述（21行・33.）、過去のPhaseの発注者の決定・経緯としての記述（29.の「削除ボタン（🗑。…メニューの「削除」へ移った）」・3章18.の発注者の決定(8)の「（当時。今はメニューの「削除」）」・1章29.のPhase 12-01で変えないもの「`index.html`（削除ボタンの`title`も変えない）」）、および`CanvasLibrary`の操作としての「新規作成」（メニューの「新規」の先の`createCanvas`。切り替え処理の順序・保存失敗・表示の状態の記述）。
    *   `index.html`のCSSコメントの1行目の幅の見積もりを、約404pxから約481pxへ直した（左右の余白16px＋メニューバー約230px＋区切り17px＋スタイル約218px。メニューバーは`.menu-name`のCSS（左右の余白10px×2・枠1px×2・13pxの文字）から、名前4つ約218px（「ファイル」約52px・「編集」「パス」「表示」各約26px）＋名前の間のgap4px×3）。キャンバスの一覧のパネルの高さに触れるコメントは`.canvas-list`のコメントだけで、ボタンの段に触れておらず直していない。CSS・HTMLの本体は変えていない。
    *   再監査の指摘（2回目）で`PROJECT_ARCHITECTURE.md`だけを直した：今回足した・書き換えた行の経緯の記述（「Phase 13-02で…足した／なくした／移った」「当時」「以前のボタンの…はなくした」等）を現在形の事実に直し、出典タグ「（Phase 13-02。33.）」等はPhase番号を外して章番号だけにした（1章21行・61行・構成図・2章の方針と依存方向・3章3.・6.・8.・9.・11.・13.・14.・15.・18.(8)・28.〜32.・33.の書き出しと「ボタンの無いもの・ボタンのあるもの」「やらないこと」）。
    *   3章18.(8)と29.の発注者の決定(3)は決定の文言のまま引用と分かる形にし、今の削除の操作（メニューの「削除」）を添えた。1行目の幅の見積もりは13.だけに書き14.は「13.を参照」に、メニューの「複合パス」の押せる/押せないは33.(d)を参照にした。32.のキャンバスの一覧のパネルは「中身はキャンバスの行の一覧と知らせの欄だけ」とした。
    *   1098行の行末の余分なCR（`\r\r\n`）を除いた（全1195行CRLF、`\r\r\n`は0）。
    *   再監査の指摘（3回目）で`PROJECT_ARCHITECTURE.md`だけを直した：3章14.末尾の経緯の1文（`syncOptionBarOrderGroup`・`getAvailability`はPhase 11-03で消えたまま）を削除、3章33.の「今までどおり」2か所を現在形に直し、RESのファイル名への参照を外して「発注者のテストプレイで確かめる」にした。行末はCRLFのまま（`\r\r`=0、`\r\n`の数＝`\n`の数＝1195）。

### タスク12: 開発資料の反映（`_doc/arch/`のモジュールのファイル）
*   **作業内容** :
    *   行末を実測した：`01`〜`53`の8ファイルはCRLF（全行CRLF・`\r\r`は0）、`48_ItemListRules.md`だけLF。書き換えは該当の文字列だけの置き換えと行の挿入で行い、書き換え後も各ファイルの行末は元のまま（`\r\r`は0、`git diff --stat`は変えた行だけの差分）。新規の73〜75はCRLF。
    *   `01_index_html.md`：保っているidの項（`#menu-backdrop`・`#menu-bar`）・ボタンの見た目（メニューの名前・項目は文字）・ショートカットの表記（結合ボタンの記述を削除し、`keyLabel`の持ち主を記載）・キャンバスの一覧のパネルの中身（ボタンの段が無い）・ファイル選択`input`・オプションバー・1行目の並びと幅の見積もり（約481px）・右のパネルの列の中身と高さの記述を直し、新しい項「メニューバー」（DOM・CSS・重なり・`aria-pressed`を付けないこと）を足した。
    *   `02_main.md`：行数（`wc -l`で実測1254行）・主な関数（同期関数3つを除く）・`// 6.`の行・`// 7.6.`・`// 8.`の行・新しい行`// 8.1.`・注入の一覧（`ClipboardController`の`canDeleteSelection`・`CanvasPalette`の注入の変更と`isManageLocked`・`KeyboardShortcuts`の第2引数・新しい行`MenuBarWiring`）・生成順の制約・同一経路の原則・押せる/押せない状態・キャンバス管理の表示同期・ショートカットのコールバックを直した。
    *   `06_InputTracker.md`：公開メソッド・削除の受理（`canDeleteSelection()`）・`canDeleteSelectionOrVertices()`の記述・行数（`wc -l`で実測2135行）・「削除ボタン」の言及をメニューの「削除」に。`07_KeyboardShortcuts.md`：第2引数・import・新しい項「メニューを開いている間のキー（手順2b）」・知らないこと。`13_palette.md`：1項の分け方・`CanvasPalette`（ボタンの削除・`openFilePicker()`／`openImportPicker()`・注入の`isManageLocked`）・新しい節`MenuBar`（開いている間だけ`#menu-bar`の余白の押下を外の押下にすること）。`14_edit.md`：`ClipboardController`（`canCopy()`・`canCut()`・依存`canDeleteSelection`）・`GroupEditor`・`ShapeOrderEditor`・`PathJoiner`・`PathVertexEditor`の記述。`36_DisplayWiring.md`：`fitView()`・使う側。`48_ItemListRules.md`：`isListLocked`の項の渡す状態（`busy`はファイル操作の処理中も真）と使う側に`core/MenuItemRules`。`53_ItemListWiring.md`：公開の2メソッド・`#canToggleCompoundNow`・メニューからの呼び出し。
    *   新規：`73_MenuBarRules.md`・`74_MenuItemRules.md`（`isCanvasManageLocked`の公開と`CanvasPalette`への注入を含む）・`75_MenuBarWiring.md`（注入の形・ほかの`wiring/`のインスタンスを受けないこと）。書き方は`71_SidePanelLayoutRules.md`・`72_SidePanelWiring.md`にならった。
    *   書き方：足す・書き換えた行は現在の事実だけを書き、Phase番号の出典タグ・「足した」「当時」「今は」等の経緯を書いていない（参照は章番号）。行数の項と、元から経緯の形の記述（Phase付きの段落）は、差分の外の記述を直していない。`16_test.md`には触れていない。
    *   （監査後の直し）`73`〜`75`の33.と重なる段落を「`PROJECT_ARCHITECTURE.md`3章33.を参照」に置き換え、各ファイル固有の事実だけにした。`02_main.md`の行数の新しい側から「切り出しはしていない」を除き、`14_edit.md`の`PathJoiner`の公開メソッドの「Phase 12-02」の出典タグを消した。

### タスク13: 開発資料の反映（`_doc/arch/16_test.md`）
*   **作業内容** :
    *   行末を実測した：`16_test.md`は全行CRLF（356行・`\r\r`は0）。`やらないと決めたこと`の行の直前へ新しい項（新設6ファイルの件数・観点、`CanvasPalette.test.js`の確かめる範囲と無い5件の理由、書き換えた既存の補助関数、テストできない箇所、件数）の8行をCRLFで挿入した（書き換え後364行・`\r\r`は0・`git diff --stat`は8行の追加だけ）。
    *   件数は`node --test`の実測：tests 4457 / suites 728 / pass 4457 / fail 0（作業前は4263 / 709）。ファイル別は`MenuBarRules`20・`MenuItemRules`24・`KeyboardShortcuts.menu`8・`ClipboardController.availability`39・`GroupEditor.availability`56・`ShapeOrderEditor.availability`38の計185件・17 suites、`CanvasPalette.test.js`は17件・3 suites（8件・1 suiteから）。`test/`の実ファイルは184。
    *   （監査後の直し）`16_test.md`だけを直した：書き方の決まりの`globalThis`の例外を実ファイルどおりの5ファイル（`CodeExporter.test.js`は読むだけで例外ではないと明記）に、元の`CanvasPalette.test.js`の項を今の17件・3 suitesの項（359行付近）へ統合して346行を消し、テストできない箇所（349・362行付近）を今のパネルとメニューの「ファイル」に合わせ、「5件」の項と見出しの件数の重複を消した。行末はCRLFのまま（`\r\r`=0、`\r\n`＝`\n`＝362）。
    *   （再監査後の2回目の直し）`16_test.md`だけを直した：Interrupt `261129_1347`の項の見出しから内訳の数字（新設3ファイル20件等・新設の`describe`が5つ等）を外して合計（tests 4199 → 4214等）だけを残し、`MenuItemRules.test.js`・`KeyboardShortcuts.menu.test.js`の項の`globalThis`の手順を「上の書き方の決まりを参照」へ縮め、メニューバーの項の見出しの`CanvasPalette.test.js`の件数（17件・3 suites）を消して下の項に寄せた。行末はCRLFのまま（CRCR=0・CRLF数＝LF数＝362）。

### 追記: 完了後のコメントの直し
*   `js/wiring/DisplayWiring.js`の188行目、非公開`#fitViewToShapes()`のJSDocの「⛶（`#view-fit`）のclickからのみ呼ぶ」が、公開の`fitView()`（メニューの「全体を画面に収める」から`main.js`の`commands.fitView`経由）からも呼ばれる事実と食い違っていた。
*   「⛶（`#view-fit`）のclickと公開の`fitView()`から呼ぶ（キーは割り当てない）。」に直した。JSDocの文言だけで、処理・識別子は変えていない。行末はLFのまま。

## 5. 懸念事項・要確認ポイント
1. **「すべて選択」「選択の反転」は常に押せる**：キーは常に受理し、選択モード以外では選択モードへ切り替える（図形が0個でもツールが変わる）ため、キーの受け付けにそろえて常に押せるにした。図形が0個・選択モードのときは押しても何も変わらない。図形が0個のときに押せない見た目にしたい場合は、キーとの食い違い（キーではツールが変わる）を受け入れるかの決定が要る。
2. **「拡大」「縮小」は倍率の上限・下限でも押せる**：キーは常に受理し、上限・下限では倍率が変わらない（「受け付けるが何も変わらない」）。押せる見た目のままにした。
3. **「削除」は🗑と同じ判定・経路**：線を引いている途中は、キー（`Delete`）は最後の点を消すが、メニューの「削除」は今の🗑と同じく押せない（REQ要件4の「今ボタンのあるものはそのボタンと同じ判定」を優先）。「やり直し」も同じく、作成途中の図形があり履歴が無いとき、キーは図形を捨てるがメニューは↷と同じく押せない。
4. **「複合パス」の見た目の違い**：図形の一覧の下端のボタンは読み込み中・キャンバスの切り替え中も押せる見た目のまま押しても何も起きない（今のまま）。メニューは押したときの受理を判定に使うため、その間は押せない見た目になる（上の表の注）。
5. **覆いの上のホイール・右クリック**：開いている間、キャンバスの上のホイールは覆いが受けるため拡大縮小は起きず、`Ctrl`+ホイールはブラウザの拡大縮小になる（定規の上と同じ。抑止しない）。覆いの右ボタンの`mousedown`でもメニューは閉じ、その後にブラウザの右クリックのメニューが出ることがある（今のキャンバスの上の右クリックと同じ）。
6. **`Safari`等のボタンのフォーカス**：ボタンを押してもフォーカスが移らないブラウザでは、テキスト入力の欄（太さ・位置等）にフォーカスを残したままメニューを開けることがあり、そのときは`KeyboardShortcuts`の手順2が先に効いて`Esc`でメニューが閉じない（欄の外をクリックすれば閉じる）。Windowsの`Chrome`・`Edge`・`Firefox`ではボタンの押下でフォーカスが移るため起きない。
7. **プルダウンの位置**：`.menu-dropdown`の`left`を書かず静的な位置（メニューの名前の左端）に置く。ブラウザで名前の真下に出ることを目視で確かめてほしい（タスク7）。プルダウンが画面の右端・下端からはみ出る場合の折り返しは入れていない（4つのメニューは左端にあり、項目は最大12行）。
8. **`?dev`の確認用ウィンドウとの重なり**：メニューを開いている間は上端の2行の`z-index`を1000000に上げ、プルダウン・覆いをウィンドウより手前にする。ウィンドウを押すたびに`WindowManager`の採番が1ずつ上がるが、実用上この値には届かない。
9. **`canvasFileOperations.onChange`の購読**：開いている間に読み込みが終わる・ファイルの読み取りが終わると、ファイルの項目の押せる/押せないが描き直される。ほかの項目は開いている間に変わらない前提（キー・キャンバス・一覧の操作が止まるため）。押したときは必ずその時点の状態で求め直す。
10. **（タスク7で追記）タスク7で足した`index.html`のCSSの値は仮**：`.menu-bar`は`.toolbar-group`の`gap: 4px`のまま（すき間の押下は`MenuBar`が外の押下として扱う）。項目の`min-width: 220px`・余白等はブラウザで目視確認してほしい。`#menu-backdrop`は`.toolbar-row`の外（`header`の直下）に置いたが、`header`は`flex-direction: column`のため`position: fixed`で流れから外れ行の高さには影響しない想定（目視で1行目・2行目の高さが変わっていないことを確認）。

11. **（タスク9で追記）`CanvasPalette.test.js`の既存テスト1件の直し**：「2つのメソッドはボタンのフォーカスを外さず、ボタンのclickも呼ばない」はボタンの偽の要素が無くなるため、「隠したinputのフォーカスを外さない」へ直した（消す一覧の5件には無いが、消したボタンを参照していたため）。残す3件の値は変えていない。

12. **（タスク11で追記）開発資料の数値・書き方の判断**：(a) 1行目の幅の見積もり約481pxはCSSから計算した値で、実ブラウザでの実測ではない（名前の文字幅を13pxの全角として見積もっている）。(b) `PROJECT_ARCHITECTURE.md`の3章32.の「キャンバスの一覧が見出し以外の固定の高さ＋行1つ（約197px）」は、ボタンの段をなくした分だけ小さくなると書き、新しい実測値は書いていない（実測していないため。ブラウザで実測する場合は`SidePanelColumn.measure()`の値で直す）。(c) 3章33.の項目の表は`MENU_DEFINITIONS`の並びを要約したもので、正本は`MenuItemRules.js`。項目を足す・変えるときは、`KeyboardShortcuts`の対応表のキーの表記と手で合わせ（`KeyboardShortcuts.menu.test.js`が突き合わせる）、33.の表も直す。(d) タスク12の`02_main.md`・`13_palette.md`等と、`PROJECT_ARCHITECTURE.md`の1章構成図の文言（例：`MenuItemRules`の使う側）が食い違わないよう、タスク12ではこの文言（1章の構成図・フォルダ分割の方針）を正にする。

13. **（タスク12で追記）`_doc/arch/`の書き方の判断**：(a) 新規の73〜75と`01_index_html.md`の新しい項は、`PROJECT_ARCHITECTURE.md`3章33.と1章の構成図の文言を正にした（タスク11の懸念12(d)）。(b) `02_main.md`の行数の項は、元の形（直前の値の記述を後ろへ残す形）に1254行を前置した。この項は元から経緯の記述を含み、差分の外は直していない。(c) `01_index_html.md`・`13_palette.md`の「ボタンの並び」等に残る、以前の画面の説明（Phase 13-01以前のフロートウィンドウの記述）は差分の外のため直していない。(d) キャンバスの一覧のパネルの高さの数値（見出し以外の固定の高さ・1280×800でのy座標）は実測していないため書かず、構成（見出し24px＋上下の余白16px＋一覧186px）だけを書いた。実測する場合は`SidePanelColumn.measure()`の値で直す。(e) `DisplayWiring.js`の`#fitViewToShapes()`のJSDocに「⛶のclickからのみ呼ぶ」が残る（コードのコメントでタスク12の対象外のため直していない）。

14. **（タスク13で追記）`16_test.md`の書き方の判断**：(a) 元の`CanvasPalette.test.js`の項と`globalThis`の例外の列挙は、監査の指摘で今の事実に直した（解消済み）。新しい項に、`MenuItemRules.test.js`・`KeyboardShortcuts.menu.test.js`が`globalThis`へ仮の値を置くことと`CanvasPalette.test.js`の偽の`document`の変更を書いた。(b) 新しい項の見出しはPhase番号で始めず「メニューバーの新設・追加分」とした。(c) 件数のうち`MenuItemRules`のファイル別の観点は、実ファイルのテスト名と照合せず作業計画書の記述を要約している。(d) 3回目の修正：件数の項の経緯の括弧（作業前の件数・178 → 184）を消して現在値だけにし、`CanvasPalette.test.js`の項の`fileState`の8通りの重複を縮めた。

### テストプレイの確認項目（発注者がブラウザで確かめる手順）
0. **準備**：画面を開き、`Ctrl`+`F5`（強制再読み込み）で最新の状態にする。図形をいくつか描き、フォルダを1つ作る（選択（`V`）で図形を選び`Ctrl`+`G`）。
1. **並び**：1行目の左にメニューの名前（ファイル・編集・パス・表示）、その右に区切りの線と線・塗りのボタンと色・太さの欄が並ぶ。↶↷🗑🔗のボタンは無い。キャンバスの一覧のパネルに「＋ 新規作成」「出力（JS）」「開く」「インポート」のボタンは無く、見出しのすぐ下からキャンバスの行が並び、初期にキャンバスが5行見える高さ（キャンバスが5つ以下なら空きが残る）。
2. **開閉**：名前を押すと名前の下にプルダウンが開き、名前が押し込みの色になる。もう一度押すと閉じる。開いたまま、ほかの名前にカーソルを動かすだけでそのメニューに切り替わる。`Esc`で閉じる。外（キャンバス・図形の一覧の行・左のツールバー・ステータスバー・線と塗りのボタン）をクリックすると閉じ、キャンバスに描かれたり、図形・行が選ばれたり、ボタンが押されたりはしない（閉じた後にもう一度クリックすると今までどおり働く）。開いたまま、メニューの名前と名前の間のすき間を押しても閉じる（ほかのメニューは開かない）。プルダウンの中の区切りの線・余白を押しても閉じない。プルダウンはキャンバス・定規・左のツールバー・右のパネルの列の上に重なって出る。
3. **項目の働き**：各項目を押すとメニューが閉じ、キーやボタンと同じ操作が働く。ファイル：新規（新しいキャンバスが一覧に増えて開く）・開く／インポート（ファイルを選ぶ窓が開き、選ぶと今までどおり開く／追加される）・出力（JS）（JSがダウンロードされる）。編集：取り消し・やり直し・切り取り・コピー・貼り付け・同じ位置に貼り付け・複製・削除・すべて選択・選択の反転・横に反転・縦に反転。パス：結合（線2本を選んで）・分割と区間を消す（頂点の選択（`A`）で点・区間を選んで）・フォルダにまとめる・フォルダの解除・複合パス（フォルダの行を選んで）・最前面へ・前へ・後ろへ・最背面へ。表示：アウトライン・背景（黒）・グリッド・拡大・縮小・表示のリセット・全体を画面に収める・パネルを隠す（左のツールバーと右のパネルの列が隠れ、もう一度で出る）。
4. **キーの表示と押せない項目**：項目の右にキー（`Ctrl+Z`・`Ctrl+Y`・`Delete`・`J`・`Home`・`Ctrl++`・`Tab`など）が出ている（新規・開く・インポート・出力（JS）・分割・区間を消す・複合パス・全体を画面に収めるには出ない）。何も選んでいないとき、「切り取り」「コピー」「複製」「削除」「横に反転」「縦に反転」「結合」「フォルダにまとめる」「最前面へ」等がうすく、押しても何も起きずメニューは開いたまま。コピー・切り取りをする前は「貼り付け」「同じ位置に貼り付け」がうすい。取り消す履歴が無いとき「取り消し」、やり直す履歴が無いとき「やり直し」がうすい。頂点の選択（`A`）で点を選んでいないとき「分割」「区間を消す」がうすい。フォルダの行を1つだけ選んでいないとき「複合パス」がうすい。すでに最前面の図形だけを選んでいるとき「最前面へ」「前へ」がうすい。表示の切り替えの4項目には、今ONのとき✓が付く（アウトライン・背景（黒）・グリッドはステータスバーの▢◐▦の押し込みと同じ。パネルを隠すは隠している間）。「すべて選択」「選択の反転」「拡大」「縮小」「表示のリセット」「全体を画面に収める」は常に押せる。
5. **開いている間のキー**：図形を選んだまま開き、`Delete`・`Ctrl`+`Z`・`V`・`Tab`・矢印キー・`Space`を押しても何も起きない（図形は消えず・動かず、ツールも変わらず、パネルも隠れず、メニューは開いたまま）。`Space`を押したままキャンバスの上でドラッグしても、最初の押下でメニューが閉じるだけでパンしない。`Esc`で閉じた後は今までどおり働く。直線のツールで線を引いている途中（点を2つ打った状態）に開いて`Esc`で閉じても、線は消えず続けて引ける。開いている間も`Ctrl`+`F5`などブラウザの操作は今までどおり。
6. **ほかが今までどおり**：メニューを閉じている間、すべてのショートカット、ステータスバーのボタン（▢◐▦・🧲・⛶・🎯）、オプションバーの欄とボタン（✂✕・反転を含む）、図形の一覧の操作（フォルダを作るボタン・複合パスのボタンを含む）、キャンバスの一覧の切り替え・✎（名前の変更）・🗑（削除。確認の小窓）、右のパネルの境目と折りたたみ、`Tab`での隠す・出す（メニューの名前を押して開き、もう一度押して閉じた直後も。名前のボタンにフォーカスが残らないため。開いている間の`Tab`は項目5のとおり働かない）が今までどおり働く。メニューを閉じている間に太さの欄をクリックしてから、メニューの名前と名前の間のすき間を押すと、今までどおり欄のフォーカスが外れ、その後`Delete`・`V`などのキーが働く（メニューは開かない）。読み込み中（起動直後の一瞬）・ファイルを読んでいる間は「ファイル」の4項目がうすい。
