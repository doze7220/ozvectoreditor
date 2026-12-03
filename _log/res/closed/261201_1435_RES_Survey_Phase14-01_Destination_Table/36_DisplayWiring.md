# 表: 36_DisplayWiring.md

* 元の資料: `./_doc/arch/36_DisplayWiring.md`
* 表が覆う行: 1〜12行（全行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 36-001 | 1「**wiring/DisplayWiring.js**」 | ステータスバー・表示の切り替え・スナップ・左右のパネルの表示（Tab）・全体表示の各ボタンと表示の配線（DOMの取得・購読の登録・同期）のみを担い、判定・計算の規則は持たず各規則のモジュールへ渡すだけ。 | 消す:ソース | `js/wiring/DisplayWiring.js`（先頭の責務定義・`#syncFloatWindowVisibility`のJSDoc） | 02_main.md:17 |  |
| 36-002 | 1「（Phase 08-01で`main.js`の」 | main.jsの`// 6.5.`から切り出して新設した記録。 | 消す:経緯 |  |  |  |
| 36-003 | 2「**公開**：コンストラクタ」 | 公開はコンストラクタ（model・viewTransform・displayState・unitSnapSettings・cursorTracker・canvas）とsyncAll()・fitView()のみ。同期関数6つと#fitViewToShapesは非公開。 | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring`（クラスJSDoc・constructorのJSDoc・コード） |  |  |
| 36-004 | 2「（移動前は`main.js`の関数）」 | 移動前の所在の記録。 | 消す:経緯 |  |  |  |
| 36-005 | 2「`fitView()`は`#fitViewToShapes()`を呼ぶだけ」 | fitView()は#fitViewToShapes()を呼ぶだけで、呼ぶのはmain.jsのcommands.fitView（メニューの項目）だけ。⛶のclickの登録はこのクラスの中。 | 消す:ソース | `js/wiring/DisplayWiring.js` `fitView`（JSDoc）・`#fitViewToShapes`（JSDoc） |  |  |
| 36-006 | 3「購読の登録順が通知の呼ばれる順に効く」 | 購読の登録順が通知の呼ばれる順に効くため、コンストラクタ内の登録の順序を変えない。 | 消す:ソース | `js/wiring/DisplayWiring.js` `constructor`（JSDoc） |  |  |
| 36-007 | 3「`main.js`の`// 6.5.`と同じ順」 | 移動前のmain.jsの`// 6.5.`と同じ順という比較。 | 消す:経緯 |  |  |  |
| 36-008 | 3「(1)`ShapeExtentReader`の生成」 | コンストラクタの手順(1)〜(6)：外枠の照会と表示要素の取得、購読5つ、ViewToggleGroupの生成と購読、UnitSnapGroupの生成と購読、表示の購読、⛶のclick。 | 消す:ソース | `js/wiring/DisplayWiring.js` `constructor`（コード・コメント） |  |  |
| 36-009 | 3「（Phase 13-01で🧰`#float-windows-toggle`」 | 🧰のclickの登録をなくしたPhaseの記録。 | 消す:経緯 |  |  |  |
| 36-010 | 3「`Tab`の切り替えは`KeyboardShortcuts`の」 | Tabの切り替えはKeyboardShortcutsのtoggleFloatWindowsだけが呼ぶ。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `toggleFloatWindows`（JSDoc）・`Tab`の割り当て（コード） |  |  |
| 36-011 | 3「`onChange`への登録は、同期関数を直接渡す形から」 | 登録を直接渡す形からアロー関数経由に変えた記録。 | 消す:経緯 |  |  |  |
| 36-012 | 4「**`syncAll()`**：起動時の同期を1回で行う」 | syncAll()は起動時の同期を1回、座標→大きさ→グリッド→表示の切り替え→スナップ→左右のパネルの表示の順に実値で明示的に行う。 | 消す:ソース | `js/wiring/DisplayWiring.js` `syncAll`（JSDoc） |  |  |
| 36-013 | 4「`main.js`が`syncZoomDisplay()`の後」 | main.jsがsyncZoomDisplay()の後・syncOptionBarStyleGroup()の前でsyncAll()を呼ぶ。 | 消す:ソース | `js/main.js`（`displayWiring.syncAll()`の呼び出し位置・コード） |  |  |
| 36-014 | 5「**import**：`edit/ShapeExtentReader`」 | importはShapeExtentReader・StatusReadoutRules・GridSpacingRules・ViewFitRules・UnitSnapRules・ViewTransform・ViewToggleGroup・UnitSnapGroup。ViewTransformからMIN_SCALE・MAX_SCALEをimportする。 | 消す:ソース | `js/wiring/DisplayWiring.js` 先頭のimport文（コード） |  | 相違 |
| 36-015 | 5「`wiring/`は`palette/`・`edit/`・`core/`をimportし」 | wiring/はpalette/・edit/・core/をimportし（ToolIconWiringはasset/sprite/*.jsも）、io/はimportしない。 | 残す:1章 | ¦ PROJECT_ARCHITECTURE.md:385 |  |  |
| 36-016 | 6「**使う側**：`main.js`だけ」 | 使うのはmain.jsだけ（`// 6.5.`でnew DisplayWiring、インスタンスはsyncAll()とcommands.fitViewのfitView()のために保持する。MenuBarWiringへはインスタンスを渡さない）。 | 消す:ソース | `js/main.js`（`// 6.5.`・`// 8.1.`のコメントとコード） | 02_main.md:17 |  |
| 36-017 | 6「`js/`の他のフォルダは`wiring/`をimportしない」 | js/の他のフォルダはwiring/をimportしない。 | 残す:1章 | ¦ PROJECT_ARCHITECTURE.md:385 |  |  |
| 36-018 | 6「`DisplayState`・`UnitSnapSettings`の生成」 | DisplayState・UnitSnapSettingsの生成、renderCurrentState・renderRulers・syncZoomDisplay・🎯と倍率の配線はmain.jsが持つ。 | 消す:ソース | `js/main.js`（コード） |  |  |
| 36-019 | 6「の配線は`main.js`に残る」 | 切り出した後もmain.jsに残るという比較。 | 消す:経緯 |  |  |  |
| 36-020 | 7「**知らないこと**：判定・計算」 | 判定・計算（表示の文字列・グリッドの間隔・全体表示・スナップの丸め・DOMの更新の中身）は各規則・部品に任せ、InputTracker・InputState・操作モード・図形・履歴・DisplayState・UnitSnapSettingsの生成を知らない。 | 消す:ソース | `js/wiring/DisplayWiring.js` 先頭の責務定義・各同期関数のJSDoc（コード：import文） |  |  |
| 36-021 | 8「**置き場所の理由**：`main.js`の`// 6.5.`は」 | DOMの取得と購読の登録は、状態もDOMも持たないcore/の規則にも、importを持たないpalette/にも、DOMを知らないedit/にも、判定を持たないmain.jsにも置けないため、配線だけを持つフォルダwiring/が持つ。 | 残す:1章 | ¦ PROJECT_ARCHITECTURE.md:378・383・385 |  |  |
| 36-022 | 8「そのため配線だけを持つ新しいフォルダ」 | wiring/へ切り出した記録。 | 消す:経緯 |  |  |  |
| 36-023 | 8「（`main.js`の行数は1018行から888行へ」 | main.jsの行数の増減の記録。 | 消す:経緯 |  |  |  |
| 36-024 | 9「（Phase 11-02・13-01）」 | 左右のパネルとの関係を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 36-025 | 9「`#syncFloatWindowVisibility`は`displayState.isFloatWindowsVisible()`に合わせて」 | #syncFloatWindowVisibilityはisFloatWindowsVisible()に合わせてbodyのクラスfloat-windows-hiddenを付け外しするだけ。 | 消す:ソース | `js/wiring/DisplayWiring.js` `#syncFloatWindowVisibility`（JSDoc） |  |  |
| 36-026 | 9「（Phase 13-01で、🧰の`.active`」 | 🧰の.activeの付け外しをなくしたPhaseの記録。 | 消す:経緯 |  |  |  |
| 36-027 | 9「このクラスで、左のツールバー」 | このクラスで、左のツールバー・右のパネルの列がvisibility: hidden、?devの確認用ウィンドウ（.float-window）がdisplay: noneで隠れ、キャンバスの領域の左端・右端（--vertical-ruler-left・--canvas-area-rightが0px）が変わる（CSSはindex.html）。 | 消す:ソース | `js/wiring/DisplayWiring.js` `#syncFloatWindowVisibility`（JSDoc）・`index.html`（`body.float-windows-hidden`のCSS） |  |  |
| 36-028 | 9「Phase 11-02では`#item-list-panel`だけが隠れた」 | Phase 11-02では一覧のパネルだけが隠れたという記録。 | 消す:経緯 |  |  |  |
| 36-029 | 9「同じクラスでキャンバスの領域の左端・右端」 | main.jsはnew DisplayWiringの直後にdisplayState.onChange(resizeAndRenderViews)を登録する（クラスを付け外しした後に大きさを読むため。登録位置を動かさない）。 | 消す:ソース | `js/main.js`（`// 6.5.`の直後のコメントとコード） |  |  |
| 36-030 | 9「新しい表示の状態・同期関数は足していない」 | 新しい状態・同期関数を足していない、JSDocの文言だけ直した記録。 | 消す:経緯 |  |  |  |
| 36-031 | 10「（Phase 11-05）」 | 表示・ロックとの関係を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 36-032 | 10「ステータスバーの「大きさ」」 | 「大きさ」はShapeExtentReader.getSelectedBounds()（選んでいる変えられる図形だけ。変えられないものだけなら空）、⛶はgetAllBounds()（ロックされた図形を含み、隠れた図形を含まない。すべて隠れていればnull）を使う。対象の絞り込みはShapeExtentReaderが持つ。 | 消す:ソース | `js/edit/ShapeExtentReader.js` `getSelectedBounds`・`getAllBounds`（JSDoc）、`js/wiring/DisplayWiring.js` `#syncSelectionSizeReadout`・`#fitViewToShapes`（コード） |  |  |
| 36-033 | 10「このファイルは変えていない」 | このファイルは変えていないという記録。 | 消す:経緯 |  |  |  |
| 36-034 | 11「**生成の位置（`main.js`の`// 6.`の後」 | 生成の位置（main.jsの`// 6.`の後・`// 7.`の前）とsyncAll()の位置を動かさない。 | 消す:ソース | `js/main.js`（`// 6.5.`のコメント・syncAll()の呼び出し位置） |  |  |
| 36-035 | 11「`model.onChange`には`// 6.5.`より前と後の両方に」 | model.onChangeには`// 6.5.`より前と後の両方に、viewTransform.onChange・displayState.onChangeには`// 6.5.`より前とDisplayWiringの中に登録があり、通知の呼ばれる順が登録順に依存する。 | 消す:ソース | `js/main.js`（`// 6.5.`のコメント・登録のコード）、`js/wiring/DisplayWiring.js` `constructor`（JSDoc） |  |  |
| 36-036 | 11「再描画・同期の回数は移動前と変えていない」 | 回数を移動前と変えていないという比較。 | 消す:経緯 |  |  |  |
| 36-037 | 12「**テスト**：なし（DOMの取得と購読の配線。」 | 今このファイルのテストが無いという確認の状況の記録。 | 消す:経緯 |  |  |  |
| 36-038 | 12「テストプレイで、起動時の各表示」 | テストプレイの確認項目と結果の記録。 | 消す:経緯 |  |  |  |
| 36-039 | 1「名前は旧来のフロートウィンドウのまま」 | 表示の切り替えの名前が旧来のフロートウィンドウのままという旧称の記録。 | 消す:経緯 |  |  |  |
