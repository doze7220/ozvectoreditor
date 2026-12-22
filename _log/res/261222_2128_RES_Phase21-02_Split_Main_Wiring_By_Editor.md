# RES: 作業計画・作業レポート (Phase 21-02) : つなぎをエディタごとに分ける
* 参照元REQ: `./_log/req/261222_1955_REQ_Phase21-02_Split_Main_Wiring_By_Editor.md`

## 1. 作業目的
`js/main.js`（2,344行）の生成・注入・購読を、ベクターエディタの組み立て（`js/vector/VectorEditorSetup.js` と `js/vector/wiring/` のファイル）、キャラクターエディタの組み立て（`js/character/CharacterEditorSetup.js`）、共通の部品とエディタをまたぐつなぎ（`js/main.js`）に分ける。機能・画面・操作・保存・書き出しは変えない。

## 2. アーキテクチャ設計

### 着手前の確認（2026-12-22、`main.js` 全文と、部品のコンストラクタ・購読の口を読んだ結果）
*   REQの【前提】は実コードと合う。着手前の `node --test` は8,165件すべて合格、`check-rules.js` は違反0件。
*   購読の順（要件5）は、REQの一覧と実コードで一致した。違ったのは次だけで、計画は実コードに従う。
    *   **キーの受け取り**：`MenuBarWiring` と `EditorModeWiring` は `window`・`document` に何も登録しない。実際に `keydown` を登録するのは `InputTracker`・`KeyboardShortcuts`（2つ）・`AltKeyGuard`・`CharacterInputTracker`・小窓と小パネル・`ModifierKeyTracker`（下の表2-2）。
*   前方参照（後で `const` 宣言される物を関数の中で読む形）のほとんどは、呼ばれるのが起動後の操作のときだけ。分けた後も同じ条件を保つ。
*   検査の表の行（下の「検査の表」）は、リポジトリの外の写しで、通ることと、エディタどうしの import が違反になることを確かめた。

### 要件1・2: 分け方
*   **ファイル**
    | ファイル | 持つもの |
    |---|---|
    | `js/main.js` | 共通の部品の生成、エディタをまたぐつなぎ、起動の順 |
    | `js/character/CharacterEditorSetup.js`（新規） | キャラクターエディタの部品の生成・注入・購読 |
    | `js/vector/VectorEditorSetup.js`（新規） | ベクターエディタの部品の生成・注入と、下の `wiring/` の関数を決まった順に呼ぶこと |
    | `js/vector/wiring/VectorViewWiring.js`（新規） | 描画・定規・倍率の表示・大きさの合わせ直し・表示のリセットと、判定し直しのきっかけの購読 |
    | `js/vector/wiring/ToolSwitchWiring.js`（新規） | ツールの切り替えの経路（`applyMode` など）と、押し込みの同期 |
    | `js/vector/wiring/OptionBarStyleWiring.js`（新規） | スタイルのまとまりと、線・塗りの設定の小パネル・色の小窓のつなぎ |
    | `js/vector/wiring/OptionBarGroupWiring.js`（新規） | 位置・整列・大きさ・変形・分割・下絵・フリーハンドのまとまりと不透明度の欄のつなぎ（**1つのまとまりに1つの関数**） |
    | `js/vector/wiring/VectorShortcutActions.js`（新規） | キーの対応表へ渡す操作の実体（`shortcutActions`） |
*   **部品（`core/`・`edit/`・`io/`）の生成は組み立てのファイルが行い、`wiring/` のファイルは受け取った部品を使って UI部品の生成・購読・同期だけを行う。** `wiring/` から `io/`・`common/palette/`・`wiring/` への import は増やさない（`ToolPalette`・`ColorPickerWiring` などは組み立てのファイルが作って渡す）。
*   開発資料3章の「オプションバー全体を配線するクラスは無い」を守る。まとまりごとの関数を組み立てのファイルが順に呼ぶ形にし、まとめて持つクラスは作らない。
*   **ベクターエディタの組み立ては2段に分けて呼ぶ。** `CanvasLibrary` のコンストラクタは `historyManager`（実物）を要り、オプションバーの後ろの部品（図形の一覧・メニュー）のコンストラクタは `canvasLibrary`・`canvasFileOperations`（実物）を要る。さらに `canvasLibrary` の購読は「下絵 → ファイル操作」の順。1段にすると、どれかの順が変わる。
    1.  `createVectorEditor(deps)`：入力・描画・表示まで。戻り値が `vectorEditorBase`。
    2.  `vectorEditorBase.connectCanvasLibrary(canvasLibrary)`：下絵の購読1つ。`main.js` が `CanvasLibrary` の直後・`CanvasFileOperations` の前に呼ぶ。
    3.  `vectorEditorBase.connectCanvasFiles(deps)`：ツール・一覧・オプションバー・メニュー・キーまで。戻り値が `vectorEditor`。中身は同じファイルの `connectVectorEditor(parts, deps)` で、`parts`（内部の部品）は `createVectorEditor` のクロージャの中だけにあり、`main.js` へは出さない。
*   **組み立てのファイルの中の関数の分け方**
    *   `CharacterEditorSetup.js`：`createCharacterStore`（一覧・保存・書き出し）→ `createCharacterContents`（絵の控え・中身・つなぎ・読み込み）→ `createCharacterCanvas`（キャンバス・入力・表示）→ `createCharacterPanels`（右の列・一覧・欄）→ `connectCharacterCommands`（キー・メニュー）。`createCharacterEditor(deps)` が、この順に呼ぶ。前の関数が後の関数の部品を使う所（読み込みの手順・名前の入力欄）は、`createCharacterEditor` が関数にくるんで渡す。
    *   `VectorEditorSetup.js`：`createVectorEditor`・`connectVectorEditor`・`createCanvasListPanel`（キャンバスの一覧・PNGの小窓・名前の表示・覆い）・`openDevPanel`（`?dev`）。
*   **共用のキーの実体**：キャラクターエディタは、背景・グリッド・パネルを隠すの3つでベクターエディタの `shortcutActions` の関数を使っている。`main.js` に `displayShortcutActions = { toggleBackground, toggleGrid, toggleFloatWindows }` を置き、両方へ渡す（中身は `displayState` を切り替えて `true` を返す今の文のまま）。
*   **1つのエディタだけに関わるのに `main.js` に残すもの**
    *   `#editor-canvas` の有無の確認と `return`：無いとき、両方のエディタと共通の部品のすべてを作らずに終える決まりなので、入口に置く。
    *   `connectCanvasLibrary` の呼び出し1行：購読の順（下絵 → ファイル操作）を守れるのは、両方を作る `main.js` だけ。
    *   `leaveHandlers` のキャラクターの側の `() => {}`：`EditorModeWiring` が両方のモードの関数を求める。

### 表1: `main.js` の行き先（行番号は着手前の `main.js`）
凡例：V＝`VectorEditorSetup`、VV＝`VectorViewWiring`、TS＝`ToolSwitchWiring`、OS＝`OptionBarStyleWiring`、OG＝`OptionBarGroupWiring`、SA＝`VectorShortcutActions`、C＝`CharacterEditorSetup`、M＝`main.js`。

| 行 | 中身 | 行き先 | タスク |
|---|---|---|---|
| 145–157 | 先頭のコメント・`editor-canvas` の確認 | M | 10（文を今の形へ） |
| 159–160 | `model` | M | — |
| 163、173 | `canvasManager`・`rulerRenderer` | V（1段目） | 10 |
| 166–172 | `rootStyle`・`rulerColors` | M（両方へ渡す） | — |
| 174–184 | 下絵の枠・ヒゲ・頂点・印の色 | V（1段目。`rootStyle` を受けて読む） | 10 |
| 187 | `viewTransform` | V（1段目） | 10 |
| 189–199 | `displayState`・`editorModeStorage`・`editorModeState` と保存の購読 | M | — |
| 201–204 | `unitSnapSettings` | M | — |
| 206–209 | `transformInputSettings` | V（1段目） | 10 |
| 211–223 | 下絵の部品（`underlayImageReader`・`underlayStorage`・`underlayController`） | V（1段目） | 10 |
| 225–246 | `snapshotAdapter`・`historyManager` | V（1段目） | 10 |
| 248–297 | `performUndo`・`performRedo` | SA | 5 |
| 299–335 | フリーハンドの精度・`endpointSnapper`・`styleEyedropper`・`modifierKeys`・`pointerRefreshScheduler` | V（1段目） | 10 |
| 336–348 | `cursorSpriteWiring` | M（`createVectorEditor` の前） | 10 |
| 349–352 | `shapeExtentReader` | M（`createVectorEditor` の前。両方のエディタとファイル操作が使う） | 10 |
| 353–423 | `inputTracker` | V（1段目） | 10 |
| 425–542 | 下絵の描く内容・`renderCurrentState`・描画と判定し直しの購読 | VV | 7 |
| 544–550 | `cursorTracker` | V（1段目） | 10 |
| 552–587 | `renderRulers`・`resizeAndRenderViews`・`resize` | VV | 7 |
| 589–590 | `WindowManager` | V（1段目） | 10 |
| 592–633 | 倍率の表示・`resetViewToCenter`・`getCanvasCenterWorld`・リセットのボタン | VV | 7 |
| 635–641 | `pathJoiner` | V（1段目） | 10 |
| 643–655 | `performJoin` | SA | 5 |
| 657–662 | `displayWiring`・`displayState` → `resizeAndRenderViews` | V（1段目） | 10 |
| 664–666 | `toolPalette` | V（2段目） | 9 |
| 667–672 | ボタン・カーソル・一覧の絵の読み込み | M | — |
| 674–813 | ツールの切り替えの経路 | TS | 6 |
| 815–827 | `shapeInserter`・`clipboardController` | V（1段目） | 10 |
| 829–844 | `performPaste` | SA | 5 |
| 846–867 | `canvasStorage`・`canvasLibrary`・折りたたみの保存の予約 | M | — |
| 869–870 | `canvasLibrary` → 下絵 | V（`connectCanvasLibrary`） | 10 |
| 872–928 | 小窓2つ・`documentFileIO`・ドロップ・zip・`canvasFileOperations` | M | — |
| 916 | `new SpriteRasterizer()` | V（1段目が `pngRenderer` として返す） | 10 |
| 930–983 | PNGの小窓・`canvasPalette`・`canvasListRowDrag` | V（`createCanvasListPanel`） | 8 |
| 985–1030 | キャンバスの名前の表示・覆い・パレットの描き直し | V（`createCanvasListPanel`） | 8 |
| 1032–1050 | ページを離れるとき | M | — |
| 1052–1061 | `UnderlayWiring`（貼り付け） | V（2段目） | 9 |
| 1062–1068 | `FileDropWiring` | M | — |
| 1070–1077 | `shapeStyleEditor` | V（1段目。入力の部品が使う） | 9・10 |
| 1078–1079 | `colorPickerWiring` | V（2段目） | 9 |
| 1081–1145 | スタイルのまとまり・小パネル | OS | 4 |
| 1147–1150 | `shapeOrderEditor` | V（2段目） | 9 |
| 1152–1153 | `groupEditor` | V（1段目。入力の部品が使う） | 9・10 |
| 1155–1169 | `performShapeOrder` | SA | 5 |
| 1171–1188 | `nudgeEditor`・`positionInputEditor` | V（2段目） | 9 |
| 1190–1206 | 位置のまとまり | OG | 4 |
| 1208–1213 | `shapeAlignEditor` | V（2段目） | 9 |
| 1215–1246 | 整列のまとまり | OG | 4 |
| 1248–1251 | `shapeOpacityEditor` | V（2段目） | 9 |
| 1252–1267 | 不透明度の欄 | OG | 4 |
| 1269–1281 | `transformInputEditor` | V（2段目） | 9 |
| 1283–1302 | 大きさのまとまり | OG | 4 |
| 1304–1339 | 変形のまとまり・`performFlip` | OG | 4 |
| 1341–1369 | 図形の一覧と編集の部品 | V（2段目） | 9 |
| 1371–1374 | `pathVertexEditor` | V（1段目。入力の部品だけが使う） | 9・10 |
| 1376–1381 | `pathSplitEditor` | V（2段目） | 9 |
| 1383–1413 | 分割のまとまり・`performPathSplit` | OG | 4 |
| 1415–1432 | `pathConvertEditor`・`performPathConvert` | V（2段目） | 9 |
| 1434–1455 | 下絵のまとまり | OG | 4 |
| 1457–1485 | フリーハンドのまとまり | OG | 4 |
| 1487–1511 | `syncOptionBarGroupVisibility` | V（2段目） | 9 |
| 1513–1517 | 右の列 `sidePanelWiring` | V（2段目） | 9 |
| 1519–1528 | `zoomAtCanvasCenter` | VV | 7 |
| 1530–1690 | `performInvertSelection`・`performGroupCommand`・`shortcutActions` | SA（表示の3つは M の `displayShortcutActions`） | 2・5 |
| 1692–1744 | メニュー・`KeyboardShortcuts` | V（2段目） | 9 |
| 1746–1749 | `AltKeyGuard` | M（両方のモードで働く） | — |
| 1751–1762 | キャラクターエディタの節の説明 | C の先頭とコメントへ | 3 |
| 1763–1799 | 保存先・一覧・印・書き出し・ファイル操作 | C（`createCharacterStore`） | 3 |
| 1801–1818 | `savedDataEraser` | M（`createCharacterEditor` の後） | 3 |
| 1820–1900 | 絵の控え・履歴・中身・アンカー・つなぎ・読み込み | C（`createCharacterContents`） | 3 |
| 1902–1993 | 色・キャンバス・入力・表示 | C（`createCharacterCanvas`） | 3 |
| 1995–2087 | 右の列・一覧2つ・引いて置く・パーツの一覧・欄2つ | C（`createCharacterPanels`） | 3 |
| 2089–2199 | キー・メニュー | C（`connectCharacterCommands`） | 2 |
| 2201–2237 | `editorModeWiring` | M | — |
| 2239–2274 | `?dev` のウィンドウ | V（`openDevPanel`） | 8 |
| 2276–2334 | 起動時の同期 | V（`vectorEditor.start()`） | 9 |
| 2336–2343 | 読み込みの開始 | M（キャラクターの2つは `characterEditor.start()`） | 3 |

### 表2: 購読と登録の順
**2-1. 同じ通知元への購読（先に呼ばれる順）。分けた後も、どれも今と同じ順になる。** 「｜」は組み立ての呼び出しの境目。

| 通知元 | 今の順＝分けた後の順 |
|---|---|
| `model.onChange` | 描画 → 判定し直し → `DisplayWiring`（大きさ）｜スタイル → 位置 → 整列 → 不透明度 → 大きさ → 変形 → 図形の一覧 → 分割 |
| `model.onCollapsedChange` | `canvasLibrary.requestSave` のみ（M） |
| `viewTransform`（ベクター） | 描画 → 判定し直し → 定規 → 倍率 → `DisplayWiring`（座標 → 間隔） |
| `displayState` | 描画 → 判定し直し → `DisplayWiring`（切り替えのボタン → `body` のクラス）→ `resizeAndRenderViews`｜図形の一覧｜`CharacterViewWiring` → パーツの一覧 |
| `underlayController` | 描画 → 判定し直し｜下絵のまとまり |
| `styleEyedropper` | 判定し直し｜押し込みの同期（`syncToolPalette`） |
| `modifierKeys` | `observeModifiers` → 判定し直し |
| `cursorTracker`（ベクター） | 定規 → `DisplayWiring`（座標） |
| `unitSnapSettings` | `DisplayWiring`（座標 → スナップのまとまり）｜`CharacterViewWiring` |
| `transformInputSettings` | 位置 → 大きさ → 変形 |
| `freehandToleranceSettings` | 保存と欄の同期（1つの関数）のみ |
| `historyManager`（ベクター） | `CanvasLibrary` のみ |
| `canvasLibrary` | 下絵｜`CanvasFileOperations`｜名前の表示 → 覆い → 図形の一覧｜`characterLibrary.handleCanvasLibraryChange` → 絵の控え → パーツの名前 → つなぎ直し → キャラクターのパネル → キャンバスのパネル｜`EditorModeWiring`（題名） |
| `canvasFileOperations` | パレットの描き直し → 右の列の並べ直し → メニュー｜`CharacterFileOperations` → キャラクターのメニュー |
| `editorModeState` | 保存｜絵の控え → つなぎ直し｜`EditorModeWiring` |
| `characterLibrary` | `CharacterFileOperations` → `handleLibraryChange` → つなぎ直し → `CharacterViewWiring` → パーツの一覧｜`EditorModeWiring`（題名） |
| `characterExportMarks` | `CharacterFileOperations` → つなぎ直し |
| `characterFileOperations` | パネルの描き直し → 右の列の並べ直し → メニュー |
| `characterPartEditor` | つなぎ直し → `CharacterViewWiring` → パネルの描き直し → パーツの一覧 → パーツの欄 → アンカーの欄 → メニュー |
| `characterPartSelection` | `CharacterViewWiring` → パーツの一覧 → パーツの欄 → アンカーの欄 → メニュー |
| `characterAnchorEditor` | `CharacterViewWiring` → パーツの一覧 → アンカーの欄 |
| `canvasArtCache` | `CharacterViewWiring` → パーツの一覧 |
| `characterInputTracker.onModeChange` | `CharacterViewWiring` → パーツの欄 → アンカーの欄 |
| `characterCanvasLink`／`characterHistoryManager` | キャンバスのパネルのみ／メニューのみ |

**2-2. `window`・`document` への登録（分けた後も同じ順）**

| 対象 | 順 |
|---|---|
| `window` `keydown`・`keyup`（capture） | `ModifierKeyTracker` のみ |
| `document` `keydown`（capture） | `CanvasNameConflictDialog` → `DropReportDialog`｜`PngExportDialog` → `ColorPickerDialog` → `StrokeSettingsPanel` → `FillSettingsPanel`（`CanvasPalette`・`CharacterPalette` は一覧を開いている間だけ登録する） |
| `document` `keydown`（bubble） | `InputTracker`｜ベクターの `KeyboardShortcuts`｜`AltKeyGuard`｜`CharacterInputTracker` → キャラクターの `KeyboardShortcuts` |
| `document` `keyup` | `InputTracker`｜`AltKeyGuard`｜`CharacterInputTracker` |
| `window` `mousemove`・`mouseup`（capture）・`blur` | `ModifierKeyTracker` → `InputTracker` の `DragTracker` → `InputTracker` 自身（`mouseup`・`blur`）→ `WindowManager`｜`CanvasListRowDrag` → 図形の一覧の `ItemListRowDrag` → `SidePanelWiring`｜`CharacterInputTracker` → キャラクターの `SidePanelWiring` → `CharacterPartDrag` → パーツの一覧の `ItemListRowDrag` |
| `window` `mousedown` | `ModifierKeyTracker` → `CanvasListRowDrag` → 図形の一覧｜`CharacterPartDrag` → パーツの一覧 |
| `window` `resize` | `resizeAndRenderViews`｜図形の一覧 → `SidePanelWiring`｜`CharacterViewWiring` → キャラクターの `SidePanelWiring` → パーツの一覧 |
| `document` `paste`／`dragenter` ほか／`visibilitychange`・`window` `pagehide`・`beforeunload` | `UnderlayWiring` のみ／`FileDropWiring` のみ／`main.js` のみ |

**2-3. 購読・登録の順ではないが、実行の前後が変わる所と、結果が同じ理由**

| # | 変わる所 | 結果が同じ理由 |
|---|---|---|
| a | `cursorSpriteWiring`・`shapeExtentReader` の生成が、`viewTransform` などより前になる | コンストラクタは受け取った物を控えるだけ（購読・DOMの変更なし）。`InputTracker` より前という条件は守る |
| b | `shapeStyleEditor`・`groupEditor`・`pathVertexEditor` の生成が、`inputTracker` の近くへ上がる | コンストラクタは依存を控えるだけ。`ShapeStyleEditor` は `model.getNewShapeStyle()` を読むが、起動の途中で値は変わらない |
| c | `toolPalette` の生成と `styleEyedropper` → `syncToolPalette` の登録が、絵の読み込みの開始・`CanvasLibrary`・`CanvasFileOperations` の生成より後になる | `ToolPalette` はボタンの `click` を登録するだけで、絵の読み込みはボタンの中身を後で（非同期に）替えるだけ。`styleEyedropper` への登録の順は変わらない |
| d | `cursorTracker` の生成が、描画の購読の登録より前になる | 通知元が違う。`editor-canvas` の `mousemove` は、今と同じく `InputTracker` → `cursorTracker` の順 |
| e | `FileDropWiring` とページを離れるときの登録が、PNGの小窓・`canvasPalette`・行のドラッグ・名前の表示より前になる | 登録するイベントの種類が重ならず、`canvasLibrary`・`canvasFileOperations` の購読もしない |
| f | `savedDataEraser` の生成が、キャラクターエディタの組み立ての後になる | コンストラクタは依存の有無を確かめて控えるだけ。使うのは起動後のメニューの操作だけ |
| g | `pngSizeStorage` の生成が2段目になる | コンストラクタは保存先を控えるだけ |
| h | `UnderlayWiring` の生成が、`FileDropWiring` より後になる（今は 1057行 → 1062行。タスク9で逆になる） | どちらもコンストラクタで `document` に登録するだけで、登録するイベントが別（`UnderlayWiring` は `paste`、`FileDropWiring` は `dragenter`・`dragover`・`dragleave`・`drop`）。互いを参照しない |
| i | `WindowManager` の生成が、倍率の表示（`viewTransform` → `syncZoomDisplay`。608行）とリセットのボタンの `click`（633行）の登録より後になる（今は 590行。タスク7で逆になる） | 登録先が別（`WindowManager` は `window` の `mousemove`・`mouseup`・`blur` と `.float-window` の要素、ほかは `viewTransform` とリセットのボタン）。`window` の登録の順（表2-2の `ModifierKeyTracker` → `InputTracker` → `WindowManager`）は変わらない |

*   絵の読み込みの順（ボタン → カーソル → 一覧）と、起動の終わりの順（`?dev` → 選択のモード → 描画 → 定規 → 倍率 → `displayWiring.syncAll` → スタイル → 位置 → 整列 → 不透明度 → 分割 → 大きさ → 変形 → 下絵 → フリーハンド → 図形の一覧 → 名前 → 覆い → パレット → `canvasLibrary.start()` → `characterLibrary.start()` → `characterExportMarks.start()`）は変えない。

### 表3: 組み立てのファイルが受け取るもの・返すもの
渡す関数のうち「後で作る物を読む」と書いたものは、起動後の操作でだけ呼ばれる（コンストラクタの中では呼ばれない）。

**`createVectorEditor(deps)`（1段目）が受けるもの**

| 名前 | 型 | 使う所 |
|---|---|---|
| `canvas` | `HTMLCanvasElement` | 入力・描画・表示 |
| `rootStyle` | `CSSStyleDeclaration` | 4つの色を1回だけ読む |
| `rulerColors` | `{tick, label, cursorMark}`（文字列） | 定規 |
| `model`・`displayState`・`unitSnapSettings`・`editorModeState`・`shapeExtentReader` | 各クラス | 入力・描画・一覧・メニュー |
| `resolveCursorValue` | `(scene, baseCursor) => string` | `InputTracker`。**コンストラクタの中で呼ばれる**ので、`cursorSpriteWiring` を先に作る |
| `getOpenCanvasId` | `() => string\|null` | `ClipboardController`（後で作る物を読む） |
| `reportUnderlayNotice` | `(kind) => void` | `UnderlayController`（後で作る物を読む） |

**返すもの（`vectorEditorBase`。使うのは `main.js`）**

| 名前 | 型 | 誰が使うか |
|---|---|---|
| `historyManager` | `HistoryManager` | `CanvasLibrary` |
| `shapeInserter`・`pngRenderer` | `ShapeInserter`・`SpriteRasterizer` | `CanvasFileOperations`（`inserter`・`pngRenderer`） |
| `underlayStorage`・`freehandToleranceStorage` | 各クラス | `SavedDataEraser` |
| `resetView` | `() => void` | `CanvasLibrary` の `resetView` |
| `loadUnderlay` | `(file) => *`（`underlayController.loadImage` の戻り値をそのまま返す） | `CanvasDropImporter` の `loadUnderlay` |
| `requestPointerRefresh` | `() => void` | `cursorSpriteWiring` の `requestCursorRefresh` |
| `connectCanvasLibrary` | `(canvasLibrary) => void` | `main.js` |
| `connectCanvasFiles` | `(deps) => VectorEditor` | `main.js` |

**`connectCanvasFiles(deps)`（2段目）が受けるもの**

| 名前 | 型 | 使う所 |
|---|---|---|
| `canvasLibrary`・`canvasFileOperations` | 各クラス | 一覧・メニュー・図形の一覧・`?dev` |
| `displayShortcutActions` | `{toggleBackground, toggleGrid, toggleFloatWindows}`（`() => boolean`） | キー |
| `deleteNodeWithCharacters` | `(id, deleteNode) => *`（`CharacterLibrary` の戻り値をそのまま返す） | キャンバスの一覧の削除（後で作る物を読む） |
| `countProjectCharacters`・`describeCanvasUsage` | `(projectId) => number`・`(canvasId) => string` | 削除の確認の文（後で作る物を読む） |
| `eraseSavedData` | `() => *` | メニュー（後で作る物を読む） |

**返すもの（`vectorEditor`。使うのは `main.js`）**

| 名前 | 型 | 誰が使うか |
|---|---|---|
| `switchToSelectMode` | `() => void`（`applyMode(OperationMode.SELECT)`） | `CanvasLibrary` の `prepareSwitch`・`CanvasFileOperations` の `prepareInsert` |
| `confirmOpenUnsaved`・`confirmDropFiles`・`promptCanvasName`・`confirmEraseSavedData` | `canvasPalette` の同じ名前のメソッドを、引数・戻り値ともそのまま渡す関数 | `CanvasLibrary`・`CanvasDropImporter`・`CanvasFileOperations`・`SavedDataEraser` |
| `pngSizeStorage` | `PngSizeStorage` | `SavedDataEraser` |
| `isDragging` | `() => boolean`（`shortcutActions.isDragging`） | `canSwitchEditorMode` |
| `leave` | `() => void`（線を引いている途中を残して終える → 打ち切る → スポイトをやめる） | `EditorModeWiring` の `leaveHandlers` |
| `start` | `() => void`（`?dev` → 起動時の同期） | `main.js` の起動の終わり |

**`createCharacterEditor(deps)` が受けるもの**

| 名前 | 型 | 使う所 |
|---|---|---|
| `rootStyle`・`rulerColors` | 上と同じ | 印・枠・アンカーの色、定規 |
| `model`・`canvasLibrary`・`canvasFileOperations`・`shapeExtentReader`・`displayState`・`unitSnapSettings`・`editorModeState` | 各クラス | 一覧・書き出し・絵の控え・表示・入力 |
| `fileIO` | `DocumentFileIO` | 書き出し・読み込み |
| `askNameConflict` | `(info) => Promise` | `CharacterFileOperations` |
| `resolveCursorValue` | `(scene, baseCursor) => string` | `CharacterInputTracker`（コンストラクタの中で呼ばれる） |
| `displayShortcutActions` | 上と同じ | キー |
| `switchToVector`・`switchToCharacter` | `() => boolean`（`editorModeWiring.switchTo(…)`） | つなぎ・読み込み（後で作る物を読む） |
| `eraseSavedData` | `() => *` | メニュー（後で作る物を読む） |

**返すもの（`characterEditor`。使うのは `main.js`）**

| 名前 | 型 | 誰が使うか |
|---|---|---|
| `characterLibrary` | `CharacterLibrary` | `SavedDataEraser`・ページを離れるとき・`EditorModeWiring`（題名・受理）・プロジェクトの削除と数 |
| `characterStorage` | `CharacterStorage` | `SavedDataEraser` |
| `projectFiles` | `{planProject, buildProjectFiles}` | `CanvasZipExporter` の `characterFiles` |
| `exportMarks` | `{markExported, listUnexportedCharacters}` | `CanvasFileOperations` の `characterMarks`・消去の確認 |
| `importCharacter`・`openImported` | `CharacterImporter` の同じ名前のメソッドを渡す関数 | `CanvasDropImporter` の `characterImporter` |
| `openCharacterFile`・`showOpenedCharacter` | `CharacterFileOperations`・`CharacterImporter` のメソッドを渡す関数 | `CanvasFileOperations` の `characterReader` |
| `readCharacterFileText` | `(text) => FileKindReadResult` | `CanvasFileOperations` の `fileKinds` の `readText` |
| `promptCharacterName` | `(name) => *` | `CanvasDropImporter` |
| `describeCanvasUsage` | `(canvasId) => string` | ベクターエディタのキャンバスの一覧 |
| `isDragging` | `() => boolean` | `canSwitchEditorMode` |
| `refreshCursor` | `() => void` | `cursorSpriteWiring` の `requestCursorRefresh` |
| `start` | `() => void`（`characterLibrary.start()` → `characterExportMarks.start()`） | `main.js` の起動の終わり |

**`js/vector/wiring/` の新しいファイルの口**

| 関数 | 受けるもの | 返すもの |
|---|---|---|
| `wireVectorView` | `canvas`・`canvasManager`・`rulerRenderer`・`viewTransform`・`model`・`displayState`・`inputTracker`・`underlayController`・`shapeExtentReader`・`styleEyedropper`・`modifierKeys`・`pointerRefreshScheduler`・`cursorTracker`・`colors`（4つの色）・`getGradientHandleView` | `renderCurrentState`・`renderRulers`・`resizeAndRenderViews`・`syncZoomDisplay`・`resetViewToCenter`・`zoomAtCanvasCenter`・`getCanvasCenterWorld`・`resolveCurrentUnderlayView` |
| `wireToolSwitch` | `toolPalette`・`inputTracker`・`styleEyedropper`・`displayState`・`syncOptionBarGroupVisibility` | `resolveCurrentTool`・`applyMode`・`ensureSelectMode`・`selectModeTool`・`selectShapeTool`・`startEyedropper`・`startUnderlayTool`・`selectTool` |
| `wireOptionBarStyleGroup` | `model`・`shapeStyleEditor`・`colorPickerWiring` | `optionBarStyleGroup`・`strokeSettingsPanel`・`fillSettingsPanel`・`syncOptionBarStyleGroup` |
| `wireOptionBarPositionGroup` | `model`・`positionInputEditor`・`transformInputSettings` | まとまり・同期の関数（今の名前のまま。以下同じ） |
| `wireOptionBarAlignGroup` | `model`・`inputTracker`・`shapeAlignEditor` | まとまり・同期の関数 |
| `wireShapeOpacityField` | `model`・`shapeOpacityEditor` | 同期の関数 |
| `wireOptionBarSizeGroup` | `model`・`transformInputEditor`・`transformInputSettings` | まとまり・同期の関数 |
| `wireOptionBarTransformGroup` | `model`・`inputTracker`・`transformInputEditor`・`transformInputSettings` | まとまり・同期の関数・`performFlip` |
| `wireOptionBarSplitGroup` | `model`・`inputTracker`・`pathSplitEditor` | まとまり・同期の関数・`performPathSplit` |
| `wireOptionBarUnderlayGroup` | `underlayController` | まとまり・同期の関数 |
| `wireOptionBarFreehandGroup` | `freehandToleranceSettings`・`freehandToleranceStorage` | まとまり・同期の関数 |
| `createVectorShortcutActions` | `model`・`inputTracker`・`historyManager`・`pathJoiner`・`clipboardController`・`shapeOrderEditor`・`groupEditor`・`nudgeEditor`・`shapeStyleEditor`・`styleEyedropper`・`displayState`・`displayShortcutActions`・ツールの経路の7つ（`resolveCurrentTool`・`ensureSelectMode`・`selectModeTool`・`selectShapeTool`・`startEyedropper`・`startUnderlayTool`・`selectTool`）・`resetViewToCenter`・`zoomAtCanvasCenter`・`performFlip`・`itemListWiring`・`canvasListRowDrag`・`sidePanelWiring` | `shortcutActions` |

### 要件3: 両方のエディタが使う値
*   `js/common/core/CanvasInputRules.js` に3つを置く。
    *   `hasCtrlModifier(event)`：`InputTracker.js` の関数を、JSDoc ごと移す。
    *   `HIT_TOLERANCE_SCREEN_PX = 5`：`InputTracker` の `this.hitTolerance` はこの定数を入れる（プロパティは残す。クラスの中の読み方は変えない）。`main.js` がキャラクターエディタへ渡す3か所は `inputTracker.hitTolerance` でなくこの定数にする。
    *   `PASTE_OFFSET_STEP = 20`：`ClipboardController.js` から移す。`CharacterPartEditor`・`CharacterAnchorEditor` へは今と同じく注入で渡す（`js/character/edit/` は `core/` を import できない）。
*   先頭の責務定義に、`Ctrl` の読み取り・当たりの許容誤差・複製と貼り付けのずらし量を足す（3行以内）。
*   `InputTracker`・`ClipboardController` から再 export しない（定義の場所を1つに見せるため）。
*   `SNAP_TOLERANCE_SCREEN_PX`・`JOIN_TOLERANCE_SCREEN_PX` はまとめない。コメントの「別の定義」の相手の名前だけ、新しい定数の名前にする。

### 要件6: 検査の表
*   終わりの形（`js/main.js` の3行と、足す4行。ほかの行は変えない）。
    ```text
    js/main.js             -> js/common/core/ js/common/edit/ js/common/io/ js/common/palette/ js/common/wiring/
    js/main.js             -> js/vector/         先だけ: VectorEditorSetup
    js/main.js             -> js/character/      先だけ: CharacterEditorSetup
    js/vector/             -> js/vector/core/ js/vector/edit/ js/vector/io/ js/vector/palette/ js/vector/wiring/  出元だけ: VectorEditorSetup
    js/vector/             -> js/common/core/ js/common/edit/ js/common/io/ js/common/palette/ js/common/wiring/  出元だけ: VectorEditorSetup
    js/character/          -> js/character/core/ js/character/edit/ js/character/io/ js/character/palette/ js/character/wiring/  出元だけ: CharacterEditorSetup
    js/character/          -> js/common/core/ js/common/edit/ js/common/io/ js/common/wiring/  出元だけ: CharacterEditorSetup
    ```
*   要件4のつなぎは、すべて組み立てのファイルの戻り値と注入で行えるので、`main.js` からエディタのフォルダへの行は2行だけになる。
*   途中のタスクでは、`js/main.js` から各エディタの役割のフォルダへの行を、`main.js` がまだ使う間だけ残す（タスク3でキャラクター、タスク10でベクターの行を消す）。

### `main.js` を名指しするコメントの直し（タスク11〜14で共通）
*   発注者が、ソースのコメントの直しを今回の作業に含めることと、`index.html` のコメントだけの直しを REQ の「`index.html` の変更をしない」の例外とすることを認めた（2026-12-22）。
*   `grep -n "main\.js"` で当たる行を1行ずつ表1・表3と照らし、**分けた後に事実と違うようになった名指しだけ**を、今その仕事をするファイル名に替える。文のほかの部分は変えない。
*   直さないもの：`main.js` が今も行うこと（`DisplayState`・`UnitSnapSettings`・`CanvasLibrary`・`CanvasFileOperations` の生成、ページを離れるときの保存、`EditorModeWiring`・ドロップ・絵の読み込みへの注入、定規の色の読み取り）と、「`main.js` は判定を持たない」という理由の文。
*   「`main.js → edit → io → core → shapes`」の矢印の列は、`main.js` の次に「組み立て（`VectorEditorSetup`）」を足す。
*   **オプションバーのまとまりを足す手順の正本は、`index.html` の `.toolbar-group` の直前の CSS のコメント1か所のまま**とする（開発資料3章が指す場所を変えない）。ほかのファイルは、手順の全体を書き写さず、次だけを書く。
    *   `OptionBarGroupWiring.js` の先頭：本ファイルに足すもの（1つのまとまりに関数を1つ。既存の関数は変えない）と、「ほかに足す所は `index.html` の `.toolbar-group` の直前の CSS のコメント」の1文。
    *   `syncOptionBarGroupVisibility` の JSDoc：「まとまりを足すときはここへ1行足す」（今の文のまま）。
    *   `OptionBarGroupRules.js`：表の足し方（今の文のまま）と、`index.html` のコメントを指す1文（`main.js` の名指しだけを直す）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `js/`（`main.js`）・`js/common/core/`・`js/vector/`（直下・`core/`・`edit/`・`wiring/`）・`js/character/`（直下）・`test/`・`index.html`（コメントだけ）。コメントだけの直しは `js/common/`・`js/vector/`・`js/character/` のほかのフォルダにも及ぶ（タスク11〜13）
*   **関連する論理クラス**: 新規 `VectorEditorSetup`・`CharacterEditorSetup`・`VectorViewWiring`・`ToolSwitchWiring`・`OptionBarStyleWiring`・`OptionBarGroupWiring`・`VectorShortcutActions`。変更 `CanvasInputRules`・`InputTracker`・`ClipboardController`

### 参照する責務
*   `main.js`：各モジュールの生成・注入・イベントの登録と、既存のAPIを決められた順に呼ぶ連携。判定ロジック・作業データの中身の解釈は持たない。組み立てのファイルも同じ決まりに従う。
*   `js/common/`：2つ以上のエディタが実際に使うものだけ。どのエディタも import しない（型参照も）。`js/vector/`・`js/character/`：使ってよいのは自分の中と `common/` だけ。エディタをまたぐ組み立ては `main.js` が注入で行う。
*   `wiring/`：DOMの取得・購読の登録・同期の配線。判定・計算の規則は持たない。`core/` の状態を持つ部品を生成して持つのは `ItemListRowDrag`・`CanvasListRowDrag`・`SidePanelWiring`・`CharacterPartDrag` の `DragTracker` だけ。
*   `edit/`：操作モード・状態を持つ依存は注入で受け取る。
*   `CanvasInputRules`：キャンバスの入力のうち、両方のエディタで共用する決まりを、状態を持たない関数として提供する。
*   責務の持ち主（開発資料2章）のうち、置き場所が変わるもの：再描画・UI同期のきっかけ（`renderCurrentState`・`sync*`・`applyMode`・`applyShapeType`）、キャンバス要素の大きさを使う計算（`resetViewToCenter`・`zoomAtCanvasCenter`・`getCanvasCenterWorld`）。オプションバーのまとまりの出す・隠すの判定は `OptionBarGroupRules` のまま。

### 全タスク共通の決まり
*   動かす文は変えない。直すのは、注入に変わる参照（例：`canvasPalette.promptCanvasName(…)` → `vectorEditor.promptCanvasName(…)`）と、import の相対パスだけ。受ける側の引数を同じ名前で分割代入し、中の文をそのまま使えるようにする。判定・計算・状態を新しく書かない。
*   コメントは処理と一緒に移す。順の理由・注意は失わない。「後の `// 7.7.` で const 宣言」のような節の番号・宣言の位置の説明は、移した先の形に合わせて書き直す。REQ・RES・Phase の番号と経緯は書かない。
*   新しいファイルの先頭に3行以内の責務定義を書き、その直後のコメントに、持たないもの・守る順とその理由を書く。export する関数と、受けるもの・返すものの typedef に JSDoc を書く。`js/common/` に、エディタの型参照を書かない。
*   `js/vector/wiring/` のファイルどうしは、import も型参照もしない。`js/vector/io/`・`js/common/palette/` への型参照もしない（検査の表に `js/vector/wiring/` からの行が無く、違反になる。通すために表へ行を足さない）。渡された部品のうち次のものの型は、`import('…')` で書かず、使うメソッドだけの形で書く。
    *   配線の部品：`colorPickerWiring`・`itemListWiring`・`canvasListRowDrag`・`sidePanelWiring`。
    *   `io/` の部品：`freehandToleranceStorage`（例：`{save: (value: number) => void}`。タスク4）。
    *   `common/palette/` の部品：`toolPalette`（例：`{setActiveTool: (toolId: string|null) => void}`。タスク6）。
*   使わなくなった import を `main.js` から消す。
*   既存のファイルの行末（`main.js` は CRLF）を保つ。
*   タスクの終わりに `node --test` の全件合格と `node tools/check-rules.js` の違反0を確かめ、動かした範囲の購読・登録を表2と見比べた結果を「4. 詳細作業内容」に書く。
*   行番号は着手前の `main.js` のもの。タスクが進むとずれるので、関数名・節の見出しで探す。
*   開発資料は `import-rules` のブロックだけを、タスク2・3・8・10で書き換える（資料の全体への反映は固定タスクのタスク15）。ほかの影響は次の欄に追記する。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章の構成図：`js/main.js`（共通の部品の生成・エディタをまたぐつなぎ・起動の順）、`js/vector/`・`js/character/` の直下の組み立てのファイル。
*   1章の `edit/` の行「実体は main.js が与える」→ 各エディタの組み立てのファイルと `main.js`。
*   1章の本線 `main.js → edit/ → io/ → core/ → shapes/` → `main.js` と `edit/` の間に、各エディタの組み立てが入る形。
*   1章の `import-rules`：上の「検査の表」（タスク2・3・8・10で反映する）。
*   1章の `wiring/` の決まり：`CharacterPartListWiring` へ `ItemListRowDrag` の生成を注入するのは `CharacterEditorSetup`。
*   2章「再描画・UI同期のきっかけ」：`js/vector/wiring/` の `VectorViewWiring`・`ToolSwitchWiring`・`OptionBarStyleWiring`・`OptionBarGroupWiring` と、起動時の1回の同期の `VectorEditorSetup`。
*   2章「ベクターエディタのオプションバーのまとまりの出す・隠す」の「`main.js`…は照会の結果を当てるだけ」→ `VectorEditorSetup`。
*   2章「キャンバス要素の大きさを使う計算」：`js/main.js` → `js/vector/wiring/VectorViewWiring.js`。
*   3章「テストを置かないもの」：`js/vector/VectorEditorSetup.js`・`js/character/CharacterEditorSetup.js` を足す。
*   3章「複数のファイルに書き足す手順」：手順の置き場所（`index.html` の `.toolbar-group`・`#stroke-settings-panel` の欄・`#character-option-row` の直前のコメントなど）は変わらないので、直さない。
*   2章に、要件3の3つの値の行は足さない（資料の基準の「迷ったら挙げず」に従う。定義の場所はソースの JSDoc にある）。

## 3. タスクリスト
*   [x] タスク1: 両方のエディタが使う3つの値を共通へ移す（要件3）
    *   **監査** : あり（値の使い手を取り違えると、当たり・ずらし量が変わる）
    *   **対象ファイル** :
        *   `./js/common/core/CanvasInputRules.js` :（更新）
        *   `./js/vector/core/InputTracker.js`・`./js/vector/edit/ClipboardController.js`・`./js/main.js` :（更新）
        *   コメントだけ：`./js/common/core/AltKeyGuard.js`（14行）・`./js/common/shapes/PathJoinRules.js`（33行）・`./js/vector/shapes/EndpointSnapRules.js`（12行）・`./js/character/core/CharacterInputTracker.js`（201行）・`./js/character/edit/CharacterPartEditor.js`（99・143行）・`./js/character/edit/CharacterPartEditRules.js`（73行） :（更新）
        *   `./test/common/core/CanvasInputRules.test.js` :（更新）
        *   `./test/character/edit/` の `CharacterAnchorEditor.test.js`・`CharacterImporter.marks.test.js`・`CharacterPartEditor.test.js`・`CharacterPartEditor.characterAnchors.test.js`・`CharacterPartEditor.commands.test.js`・`CharacterPartEditor.link.test.js`・`CharacterPartEditor.move.test.js`・`CharacterPartEditor.transform.test.js` :（更新。`PASTE_OFFSET_STEP` の import だけ）
    *   **作業内容** :
        *   2章の要件3のとおりに移す。`grep` で `hasCtrlModifier`・`PASTE_OFFSET_STEP` の import が古い場所を指していないことを確かめる。
        *   `CanvasInputRules.test.js` に、`hasCtrlModifier`（`ctrlKey`・`metaKey`・どちらも無し）と、2つの定数の値のテストを足す。
        *   コメントは、定義の場所の名前だけを直す（`CharacterInputTracker` の「状態を持つクラスにあるので注入で受ける」は、注入で受けている事実だけに直す）。
        *   JSDoc の漏れを確かめ、「4. 詳細作業内容」を書く。
*   [x] タスク2: キャラクターエディタのキーとメニューを組み立てのファイルへ移す
    *   **監査** : あり（`main.js` から動かす。自動テストが無い）
    *   **対象ファイル** :
        *   `./js/character/CharacterEditorSetup.js` :（新規）
        *   `./js/main.js` :（更新）
        *   `./PROJECT_ARCHITECTURE.md` :（`import-rules` のブロックだけ）
    *   **作業内容** :
        *   `main.js` の `shortcutActions` の直前に `displayShortcutActions`（`toggleBackground`・`toggleGrid`・`toggleFloatWindows`）を置き、3つの文とコメントを移す。`shortcutActions` の同じ3つのキーは、その関数を指す。
        *   2089–2199行を `connectCharacterCommands(deps)`（この段階では export する）へ移す。戻り値は `{ isDragging }`。`savedDataEraser.eraseAll()` は `eraseSavedData` で受ける。
        *   `main.js` は、今の場所（`EditorModeWiring` の前）で呼び、`canSwitch` の `isCharacterDragging` に戻り値を使う。
        *   表に、`js/main.js -> js/character/ 先だけ: CharacterEditorSetup` と、`js/character/ ->` の2行（終わりの形）を足す。
        *   JSDoc の漏れを確かめ、「4. 詳細作業内容」を書く。
*   [x] タスク3: キャラクターエディタの残りを組み立てのファイルへ移す
    *   **監査** : あり（`main.js` から動かす。購読の数が最も多い）
    *   **対象ファイル** :
        *   `./js/character/CharacterEditorSetup.js` :（更新）
        *   `./js/main.js` :（更新）
        *   `./PROJECT_ARCHITECTURE.md` :（`import-rules` のブロックだけ）
    *   **作業内容** :
        *   1751–1799・1820–2087行を、2章の5つの関数の分け方で移し、`createCharacterEditor(deps)` だけを export する（`connectCharacterCommands` の export は外す）。生成の順・購読の順・生成の直後の1回の呼び出し（`handleCanvasLibraryChange`・`syncCanvases`・`renderCharacterPalette`・`characterCanvasPalette.render`）の位置を変えない。
        *   `main.js` は `AltKeyGuard` の直後に `const characterEditor = createCharacterEditor({ … })` を呼び、続けて `savedDataEraser`・`editorModeWiring` を作る。
        *   `main.js` の前方参照（`characterImporter`・`characterPalette`・`characterExporter`・`characterExportMarks`・`characterFileOperations`・`characterLibrary`・`characterCanvasLink`・`characterInputTracker`・`CharacterModuleExporter`）を、表3の `characterEditor.…` にする。`fileKinds` の `readText` は `(text) => characterEditor.readCharacterFileText(text)`。
        *   起動の終わりは `canvasLibrary.start(); characterEditor.start();` にする。
        *   表の `js/main.js -> js/character/core/ …` の行を消す。
        *   `grep` で、`main.js` の import に `./character/` が `CharacterEditorSetup` 以外に無いことを確かめる。
        *   JSDoc の漏れを確かめ、「4. 詳細作業内容」を書く。
*   [x] タスク4: オプションバーの各まとまりのつなぎを `wiring/` へ移す
    *   **監査** : あり（`main.js` から動かす）
    *   **対象ファイル** :
        *   `./js/vector/wiring/OptionBarStyleWiring.js`・`./js/vector/wiring/OptionBarGroupWiring.js` :（新規）
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   表1の OS・OG の行を、表3の関数へ移す。編集の部品（`shapeStyleEditor`・`positionInputEditor` など）の生成は `main.js` に残す。
        *   `main.js` は、今それぞれの節がある場所で関数を呼び、戻り値を今と同じ名前で受ける（購読の順 スタイル → 位置 → 整列 → 不透明度 → 大きさ → 変形 → 図形の一覧 → 分割 を守るため、呼び出しを1か所にまとめない）。`colorPickerWiring` は `wireOptionBarStyleGroup` の直前に作る（`keydown` の順）。
        *   `syncOptionBarGroupVisibility` と起動時の同期は `main.js` に残し、文を変えない。
        *   `OptionBarGroupWiring.js` の先頭に、「まとまりを足すときは、本ファイルに1つのまとまりの関数を1つ足す（既存の関数は変えない）。ほかに足す所は `index.html` の `.toolbar-group` の直前の CSS のコメントにある」と書く。手順の全体は書かない（正本は `index.html`。中身はタスク14で直す）。1074行の「まとまりを足すときは…」の1文は、この指し方に置き換えて消す（二重に書かない）。
        *   JSDoc の漏れを確かめ、「4. 詳細作業内容」を書く。
*   [x] タスク5: キーの操作の実体を `wiring/` へ移す
    *   **監査** : あり（`main.js` から動かす）
    *   **対象ファイル** :
        *   `./js/vector/wiring/VectorShortcutActions.js` :（新規）
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   表1の SA の行（`performUndo`・`performRedo`・`performJoin`・`performPaste`・`performShapeOrder`・`performInvertSelection`・`performGroupCommand`・`shortcutActions`）を `createVectorShortcutActions(deps)` へ移す。`perform*` は export しない。
        *   `main.js` は、今の `shortcutActions` の場所で呼び、戻り値を `shortcutActions` で受ける。`itemListWiring`・`canvasListRowDrag`・`sidePanelWiring` の型は、使うメソッドだけの形（例：`{isRowDragging: () => boolean, cancelRowDrag: () => boolean}`）で JSDoc に書く（`wiring/` どうしの型参照を作らない）。
        *   移した後、`perform*` を直接呼ぶ所が `main.js` に残っていないことを確かめる。
        *   JSDoc の漏れを確かめ、「4. 詳細作業内容」を書く。
*   [x] タスク6: ツールの切り替えの経路を `wiring/` へ移す
    *   **監査** : あり（`main.js` から動かす）
    *   **対象ファイル** :
        *   `./js/vector/wiring/ToolSwitchWiring.js` :（新規）
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   674–813行を `wireToolSwitch(deps)` へ移す。`toolPalette` の生成は `main.js` に残し、`(toolId) => selectTool(toolId)` で後から受ける関数を読む形のままにする。`syncOptionBarGroupVisibility` は注入で受ける（`(activeTool) => syncOptionBarGroupVisibility(activeTool)`）。
        *   先頭のコメントに、オプションバーの全部のまとまりを作る前に `applyMode`・`applyShapeType`・`syncToolPalette` を呼ばない決まりと理由を書く。
        *   JSDoc の漏れを確かめ、「4. 詳細作業内容」を書く。
*   [x] タスク7: 描画・定規・表示のリセットのつなぎを `wiring/` へ移す
    *   **監査** : あり（再描画のきっかけを動かす）
    *   **対象ファイル** :
        *   `./js/vector/wiring/VectorViewWiring.js` :（新規）
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   表1の VV の行を `wireVectorView(deps)` へ移す。中の登録の順は、描画（`model`・`viewTransform`・`displayState`・`underlayController`）→ 判定し直し（`model`・`viewTransform`・`displayState`・`underlayController`・`styleEyedropper`）→ `modifierKeys`（`observeModifiers` → 判定し直し）→ 定規（`viewTransform`・`cursorTracker`）→ `window` の `resize` → 倍率の表示 → リセットのボタン。
        *   `main.js` は `inputTracker` → `cursorTracker` → `wireVectorView` → `WindowManager` → `displayWiring` → `displayState.onChange(resizeAndRenderViews)` の順にする。
        *   `inputTracker`・`underlayController` へ渡している関数（`renderCurrentState`・`resolveCurrentUnderlayView`・`getCanvasCenterWorld`）は、呼ばれたときに `wireVectorView` の戻り値を読む形にする。グラデーションのハンドルの照会は `getGradientHandleView: () => shapeStyleEditor.getGradientHandleView()` で渡し、グラデーションのモードのときだけ呼ぶ今の形を保つ。
        *   JSDoc の漏れを確かめ、「4. 詳細作業内容」を書く。
*   [x] タスク8: キャンバスの一覧と `?dev` のウィンドウを組み立てのファイルへ移す
    *   **監査** : あり（`main.js` から動かす）
    *   **対象ファイル** :
        *   `./js/vector/VectorEditorSetup.js` :（新規）
        *   `./js/main.js` :（更新）
        *   `./PROJECT_ARCHITECTURE.md` :（`import-rules` のブロックだけ）
    *   **作業内容** :
        *   930–1030行を `createCanvasListPanel(deps)` へ移す。受けるもの：`canvasLibrary`・`canvasFileOperations`・`underlayController`・`isOtherDragging`・`deleteNodeWithCharacters`・`countProjectCharacters`・`describeCanvasUsage`。返すもの：`pngSizeStorage`・`pngExportWiring`・`canvasPalette`・`canvasListRowDrag`・`syncCanvasNameDisplay`・`syncLoadingCover`。`main.js` は今の場所で呼び、同じ名前で受ける。
        *   2239–2274行を `openDevPanel(deps)` へ移す。受けるもの：`model`・`canvasLibrary`・`inputTracker`・`styleEyedropper`・`historyManager`。`?dev` の有無の判定も中に置く。復元の手順の順（打ち切り → スポイトをやめる → `beginEdit` → 入れ替え → `commitEdit`）を変えない。
        *   この段階では2つとも export する。
        *   表に、`js/main.js -> js/vector/ 先だけ: VectorEditorSetup` と、`js/vector/ ->` の2行（終わりの形）を足す。
        *   JSDoc の漏れを確かめ、「4. 詳細作業内容」を書く。
*   [x] タスク9: ベクターエディタの2段目（一覧・オプションバー・メニュー・キー・起動時の同期）を移す
    *   **監査** : あり（`main.js` から動かす。生成と購読の順が最も込み入る）
    *   **対象ファイル** :
        *   `./js/vector/VectorEditorSetup.js` :（更新）
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   表1の「V（2段目）」の行を `connectVectorEditor(parts, deps)`（この段階では export する）へ移す。`parts` は1段目の部品（`model`・`displayState`・`shapeExtentReader`・`editorModeState`・`inputTracker`・`historyManager`・`styleEyedropper`・`transformInputSettings`・`freehandToleranceSettings`・`freehandToleranceStorage`・`underlayController`・`clipboardController`・`pathJoiner`・`shapeStyleEditor`・`groupEditor`・`displayWiring` と、`wireVectorView` の戻り値）。`deps`・戻り値は表3のとおり。
        *   中の順：`createCanvasListPanel` → `UnderlayWiring` → `toolPalette` と `wireToolSwitch` → `colorPickerWiring` とスタイル → 位置 → 整列 → 不透明度 → 大きさ → 変形 → 図形の一覧 → 分割 → 下絵 → フリーハンド → 右の列と `canvasFileOperations.onChange(relayout)` → キーの操作の実体 → メニュー → `KeyboardShortcuts`。
        *   `shapeStyleEditor`・`groupEditor`・`pathVertexEditor` の生成は、`main.js` の `clipboardController` の直後へ上げて残す（表2-3のb）。
        *   2276–2334行と `openDevPanel` の呼び出しを `start` に、`editorModeWiring` のベクターの側の離れる処理を `leave` に入れる。`createCanvasListPanel`・`openDevPanel` の export を外す。
        *   `main.js` は、ページを離れるときの登録と `FileDropWiring` の後・`AltKeyGuard` の前で `const vectorEditor = connectVectorEditor(…)` を呼ぶ。`CanvasLibrary`・`CanvasDropImporter`・`CanvasFileOperations`・`SavedDataEraser` へ渡す関数を `vectorEditor.…` にする。起動の終わりは `vectorEditor.start(); canvasLibrary.start(); characterEditor.start();`。
        *   JSDoc の漏れを確かめ、「4. 詳細作業内容」を書く。
*   [x] タスク10: ベクターエディタの1段目（入力・描画・表示）を移し、`main.js` を整える
    *   **監査** : あり（`main.js` から動かす。起動時の例外に直結する生成の順を含む）
    *   **対象ファイル** :
        *   `./js/vector/VectorEditorSetup.js` :（更新）
        *   `./js/main.js` :（更新）
        *   `./PROJECT_ARCHITECTURE.md` :（`import-rules` のブロックだけ）
    *   **作業内容** :
        *   表1の「V（1段目）」の行を `createVectorEditor(deps)` へ移し、これだけを export する。`connectVectorEditor` は `connectCanvasFiles` の中から呼ぶ。
        *   先頭のコメントに、`InputTracker` より前に作る物（`transformInputSettings`・`historyManager`・`endpointSnapper`・`styleEyedropper`・`pointerRefreshScheduler`。注入で受ける `editorModeState`・`unitSnapSettings`・`shapeExtentReader`・`resolveCursorValue` も）と理由、`underlayController` を描画の購読より前に作ること、2段に分ける理由、`connectCanvasLibrary` を呼ぶ時機を書く。
        *   `main.js` の並びを、`canvas` の確認・`rootStyle`・`rulerColors` → `model`・`displayState`・`editorModeStorage`・`editorModeState`・`unitSnapSettings`・`shapeExtentReader` → `cursorSpriteWiring` → `displayShortcutActions` → `createVectorEditor` → 絵の読み込み → `canvasStorage`・`canvasLibrary`・折りたたみの保存 → `connectCanvasLibrary` → 小窓・ファイル操作 → ページを離れるとき → `FileDropWiring` → `connectCanvasFiles` → `AltKeyGuard` → `createCharacterEditor` → `savedDataEraser` → `editorModeWiring` → 起動、にする。
        *   `main.js` の先頭の責務定義と `DOMContentLoaded` の直前のコメントを、今の形（共通の部品の生成・エディタをまたぐつなぎ・起動の順。持たないものの例は、持つファイルへ移す）に直す。
        *   表の `js/main.js -> js/vector/core/ …` の行を消し、表が2章の終わりの形と一致することを確かめる。
        *   表2の全部の行を、分けた後のコードで上から追って見比べ、結果を「4. 詳細作業内容」に書く。二重の登録・移し漏れが無いことを、着手前の `main.js`（`git show b4ce294b:js/main.js`）の `new `・`onChange(`・`addEventListener(` の数と、分けた後のファイルの合計で確かめる。
        *   JSDoc の漏れを確かめ、「4. 詳細作業内容」を書く。
*   [x] タスク11: `main.js` を名指しするコメントを今の形に直す（共通・キャラクター）
    *   **監査** : あり（誤った名指しは後の作業を誤らせる。コメントの外に変更が無いことも見る）
    *   **対象ファイル**（コメントだけ） :
        *   `./js/common/core/` の `CanvasInputRules`・`CanvasManager`・`DimUnselectedRules`・`DisplayState`・`DoublePressRules`・`ItemListRules`・`KeyboardShortcuts`・`MenuItemRules`・`ScaleHandleRules`・`SelectionRules`・`ShapeFactory`・`UnderlayDragRules`・`UnderlayToolRules`・`VertexHandleRules`（`.js`） :（更新）
        *   `./js/common/edit/CanvasLibrary.js`・`./js/common/edit/ShapeExtentReader.js`・`./js/common/wiring/MenuBarWiring.js`・`./js/common/wiring/SidePanelWiring.js` :（更新）
        *   `./js/character/core/` の `CharacterAnchorNameRules`・`CharacterInputTracker`・`CharacterMenuItemRules`・`CharacterPartFieldSettings`・`CharacterPartSelection`（`.js`） :（更新）
        *   `./js/character/edit/` の `CharacterAnchorEditor`・`CharacterCanvasLink`・`CharacterExportMarks`・`CharacterFileOperations`・`CharacterImporter`・`CharacterLibrary`・`CharacterPartEditor`（`.js`） :（更新）
        *   `./js/character/io/CharacterModuleExporter.js`・`./js/character/palette/CharacterCanvasPalette.js`・`./js/character/palette/CharacterPalette.js`・`./js/character/wiring/CharacterPartListWiring.js`・`./js/character/wiring/CharacterViewWiring.js` :（更新）
        *   `./test/character/edit/CharacterExporter.engine.test.js` :（更新）
    *   **作業内容** :
        *   2章の「`main.js` を名指しするコメントの直し」の決まりで直す。
        *   `git diff` で、コメントの外に変更が無いことを確かめ、「4. 詳細作業内容」を書く。
*   [x] タスク12: `main.js` を名指しするコメントを今の形に直す（ベクターの `core/`）
    *   **監査** : あり（タスク11と同じ）
    *   **対象ファイル**（コメントだけ。9ファイル・約60行。うち `InputTracker` が42行） :
        *   `./js/vector/core/` の `BezierHandleRules`・`FreehandToleranceSettings`・`GradientToolRules`・`InputTracker`・`ModifierKeyTracker`・`OptionBarGroupRules`・`ToolRules`・`TransformInputSettings`・`WindowManager`（`.js`） :（更新）
    *   **作業内容** :
        *   2章の「`main.js` を名指しするコメントの直し」の決まりで直す。
        *   `ToolRules.js` の「新しいツールの足し方」の `main.js` の `toolActions` は、`js/vector/wiring/ToolSwitchWiring.js` の `toolActions` にする。`OptionBarGroupRules.js` の手順は、`index.html` のコメントを指す形のまま、`main.js` の名指しだけを直す。
        *   `git diff` で、コメントの外に変更が無いことを確かめ、「4. 詳細作業内容」を書く。
*   [x] タスク13: `main.js` を名指しするコメントを今の形に直す（ベクターの `edit/`・`palette/`・`wiring/`・テスト）
    *   **監査** : あり（タスク11と同じ）
    *   **対象ファイル**（コメントだけ。31ファイル・約80行） :
        *   `./js/vector/edit/` の `ClipboardController`・`CompoundPathEditor`・`EndpointSnapper`・`FillGradientRules`・`GroupEditor`・`ItemRenameEditor`・`ItemStateEditor`・`NudgeEditor`・`PathConvertEditor`・`PathJoiner`・`PathSplitEditor`・`PathVertexEditor`・`PositionInputEditor`・`ShapeAlignEditor`・`ShapeInserter`・`ShapeOrderEditor`・`ShapeStyleEditor`・`SnapshotAdapter`・`StyleEyedropper`・`TransformInputEditor`・`UnderlayController`（`.js`） :（更新）
        *   `./js/vector/palette/` の `CanvasPalette`・`DevPanel`・`OptionBarFreehandGroup`（`.js`） :（更新）
        *   `./js/vector/wiring/` の `ColorPickerWiring`・`DisplayWiring`・`ItemListWiring`・`PngExportWiring`・`VectorMenuItemSource`（`.js`） :（更新）
        *   `./test/vector/edit/ShapeStyleEditor.test.js`・`./test/vector/edit/VisibilityAndLock.flow.test.js` :（更新）
    *   **作業内容** :
        *   2章の「`main.js` を名指しするコメントの直し」の決まりで直す。
        *   `git diff` で、コメントの外に変更が無いことを確かめ、「4. 詳細作業内容」を書く。
*   [x] タスク14: `index.html` の `main.js` を名指しするコメントを今の形に直す
    *   **監査** : あり（コメントの外に変更が無いことを `git diff` で確かめる。手順の書き足し先が、分けた後のコードと合うことも見る）
    *   **対象ファイル** :
        *   `./index.html` :（更新。HTML と CSS のコメントの中だけ。要素・属性・CSS の宣言には触れない）
    *   **作業内容** :
        *   2章の「`main.js` を名指しするコメントの直し」の決まりで、次の行を直す（行番号は着手前の `index.html`）。
            | 行 | 今の名指し | 直した後 |
            |---|---|---|
            | 78・677 | 定規の3色を読んで `RulerRenderer` へ渡す | 読むのは `js/main.js` のまま。`core/RulerRenderer` へ渡すのは各エディタの組み立てのファイル（`VectorEditorSetup`・`CharacterEditorSetup`） |
            | 79〜81・123〜126 | 下絵の枠・ヒゲ・頂点・点が入る位置の印の色を読む | 読むのは `js/vector/VectorEditorSetup.js`。描画のたびに `CanvasManager` の `render` へ渡すのは `js/vector/wiring/VectorViewWiring.js`。「名前を変えるときは…も直す」の相手は `VectorEditorSetup.js` |
            | 82〜84・111〜119 | キャラクターエディタの色を読む | `js/character/CharacterEditorSetup.js` |
            | 728〜729 | オプションバーのまとまりを足す手順 | 下の文 |
            | 736・1966 | まとまりの出す・隠すを切り替える（`syncOptionBarGroupVisibility`） | `js/vector/VectorEditorSetup.js` |
            | 1124・1466（`syncLoadingCover()` の側だけ） | キャンバスの名前の `title`・読み込み中の覆い | `js/vector/VectorEditorSetup.js` |
            | 1969 | 起動時に1回描画する | `js/vector/VectorEditorSetup.js` |
            | 1982・1983・2008・2013 | 塗りの設定・線の設定の小パネルの `onTypeSelect`・`onColorOpen`・`onOptionSelect` | `js/vector/wiring/OptionBarStyleWiring.js` |
            | 2105 | キャラクターエディタのオプションバーの配線の生成を足す | `js/character/CharacterEditorSetup.js` の `createCharacterPanels` |
        *   728〜729行の手順（正本）は、足す所を次の5か所にする：①`index.html` の2行目の `<div class="toolbar-group">`、②`js/vector/palette/` のUI部品（`render` と `setVisible` を持つ）、③`js/vector/wiring/OptionBarGroupWiring.js` に、そのまとまりのつなぎの関数を1つ、④`js/vector/VectorEditorSetup.js` に、その関数の呼び出し・`syncOptionBarGroupVisibility` への `setVisible` の1行・起動時の同期（`start`）の1行、⑤`core/OptionBarGroupRules.js` の `OPTION_BAR_GROUP_KEYS` とツールごとの表。「4か所」は「5か所」にし、幅の見積もりのコメントを直す文は残す。
        *   直さない行：3（入口の説明）、109・121・122（定規の色を読むのは `main.js` のまま）、1466 の「`main.js` の実行前から遮る」、2369（`<script>` の要素）、1118（スナップの単位の文字。今回の移動の前から事実と違うので、懸念事項の掃除の候補に入れてある）。
        *   `OptionBarGroupWiring.js` の先頭・`syncOptionBarGroupVisibility` の JSDoc・`OptionBarGroupRules.js` の手順を読み、728行の手順と食い違わず、手順の全体が二重に書かれていないことを確かめる。
        *   `git diff index.html` で、変わった行がすべてコメントの中で、行末（CRLF）が変わっていないことを確かめ、「4. 詳細作業内容」を書く。
*   [x] タスク15: 開発資料へ反映する（固定タスク）
    *   **監査** : あり（資料の誤りは後の作業を誤らせる）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   2章の「開発資料の更新予定」と、各タスクで追記した分を確かめ、反映する。資料冒頭の記載基準に従い、今の形だけを書く（ファイルの責務・決まり・手順はソースのコメントに書き、Phaseの番号・経緯は書かない）。
        *   `import-rules` のブロックが終わりの形のままで、`node tools/check-rules.js` が違反0件であることを確かめる。
        *   作業レポート（本RES）の「4. 詳細作業内容」と「5. 懸念事項」を仕上げる。
*   [x] タスク16: 通しの監査の指摘を直す
    *   **監査** : あり
    *   **対象ファイル** :
        *   `./js/vector/VectorEditorSetup.js` :（更新・コメントのみ）
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   `zoomAtCanvasCenter`・`countProjectCharacters` の型の記述を実体に合わせる。
        *   開発資料の重複した記述を1か所にし、「再描画・UI同期のきっかけ」のキャラクターエディタの側に起動時の描画を足す。

## 4. 詳細作業内容
※ タスク実行時にそれぞれ記入する。

### タスク1: 両方のエディタが使う3つの値を共通へ移す
*   **作業内容** :
    *   `js/common/core/CanvasInputRules.js` へ `hasCtrlModifier`（JSDocごと）・`HIT_TOLERANCE_SCREEN_PX = 5`（新規）・`PASTE_OFFSET_STEP = 20` を置き、先頭の責務定義に3つを足した。`InputTracker`・`ClipboardController` は定義を消して import する（再 export はしない）。
    *   `InputTracker` の `this.hitTolerance` は定数を入れる形にした。`main.js` がキャラクターエディタへ渡す3か所は `HIT_TOLERANCE_SCREEN_PX` にし、`hasCtrlModifier`・`PASTE_OFFSET_STEP` は `CanvasInputRules.js` から import する。
    *   コメントは定義の場所の名前を直した（作業内容に挙げた各ファイル）。`hasCtrlModifier` の JSDoc の「main.jsが…へ注入するためexportする」は「InputTrackerが使うほか、main.jsが…へ注入する」にした。`InputTracker` の `hitTolerance` の「別の定義」の注記は、定数の JSDoc へ移した。
    *   テストは、`CanvasInputRules.test.js` に `hasCtrlModifier` と2つの定数の確認を足し、`test/character/edit/` の8ファイルは `PASTE_OFFSET_STEP` の import 先だけを直した。
    *   確認：`node --test` は8,167件すべて合格、`node tools/check-rules.js` は違反0件。古い import 元を指す所は `grep` で無し。購読・登録は動かしていない（表2に変化なし）。

### タスク2: キャラクターエディタのキーとメニューを組み立てのファイルへ移す
*   **作業内容** :
    *   `js/character/CharacterEditorSetup.js` を新規に作り、`main.js` のキャラクターエディタのキー・メニュー・`KeyboardShortcuts` を `connectCharacterCommands(deps)`（export。戻り値は `{ isDragging }`）へ移した。`savedDataEraser.eraseAll()` は `eraseSavedData` で受ける。
    *   `main.js` は、移した所（`EditorModeWiring` の前）で呼び、`canSwitch` の `isCharacterDragging` に戻り値を使う。`PART_FLIP_AXIS`・`CharacterMenuItemRules` の import を消した。
    *   `main.js` の `shortcutActions` の直前に `displayShortcutActions` を置き、背景・グリッド・パネルを隠すの3つの文とコメントを移した。`shortcutActions` の同じ3つのキーはその関数を指す。
    *   移したコメントは、移した先の形に直した（共用の3つの出どころ、`isDragging` の渡し先、ベクターエディタの側の指し方）。
    *   `PROJECT_ARCHITECTURE.md` の `import-rules` に、`js/main.js -> js/character/` の行と `js/character/ ->` の2行を足した。
    *   確認：`node --test` は8,167件すべて合格、`node tools/check-rules.js` は違反0件、`node --check` は両ファイルとも通る。
    *   表2との見比べ：呼ぶ位置が同じで中の順も変えていないので、2-1の `canvasFileOperations`・`characterFileOperations`・`characterPartEditor`・`characterPartSelection`・`characterHistoryManager` の購読のうちメニューの分、2-2の `document` の `keydown`（ベクターの `KeyboardShortcuts` → `AltKeyGuard` → `CharacterInputTracker` → キャラクターの `KeyboardShortcuts`）は今と同じ。

### タスク3: キャラクターエディタの残りを組み立てのファイルへ移す
*   **作業内容** :
    *   `js/character/CharacterEditorSetup.js` に `createCharacterStore` → `createCharacterContents` → `createCharacterCanvas` → `createCharacterPanels` → `connectCharacterCommands` を置き、export は `createCharacterEditor(deps)` だけにした。前の段が後の段の部品を使う所（`importer`・`promptCharacterName`）は、`createCharacterEditor` が関数にくるんで渡す。返り値は表3のとおり。
    *   `main.js` は `AltKeyGuard` の直後で `createCharacterEditor` を呼び、続けて `savedDataEraser`・`editorModeWiring` を作る。前方参照は `characterEditor.…` にし、起動の終わりは `canvasLibrary.start(); characterEditor.start();` にした。使わなくなった import を消した（`main.js` の `./character/` の import は `CharacterEditorSetup` だけ）。
    *   コメントは処理と一緒に移し、部品の持ち主と生成の順は新ファイルの先頭のコメントへまとめた。宣言の位置の説明（`editorModeWiring`・定規の色・カーソルの絵）は移した先の形に直した。
    *   `PROJECT_ARCHITECTURE.md` の `import-rules` から、`js/main.js -> js/character/core/ …` の行を消した。
    *   確認：`node --test` は8,167件すべて合格、`node tools/check-rules.js` は違反0件、`node --check` は両ファイルとも通る。DOMを代わりの物に置き換えて `main.js` の起動の処理を Node で流し（`?dev` の有無の両方）、例外が出ないことを確かめた。移した関数の中の未定義の名前が無いことも、簡易な照合で確かめた。
    *   表2との見比べ：呼ぶ位置と関数の中の順を変えていないので、2-1の `canvasLibrary`（`handleCanvasLibraryChange` → 絵の控え → パーツの名前 → つなぎ直し → 2つのパネル）・`canvasFileOperations`・`editorModeState`・`displayState` とキャラクターの通知元の順、2-2の `document`・`window` の登録の順は今と同じ。`savedDataEraser` の生成は表2-3の f のとおり後ろになった。

### タスク4: オプションバーの各まとまりのつなぎを `wiring/` へ移す
*   **作業内容** :
    *   `js/vector/wiring/OptionBarStyleWiring.js`（`wireOptionBarStyleGroup`）と `OptionBarGroupWiring.js`（位置・整列・不透明度の欄・大きさ・変形・分割・下絵・フリーハンドの8関数）を新規に作り、表1の OS・OG の行を移した。`performShapeAlign` は整列の関数の中に置き、`performFlip`・`performPathSplit` は戻り値で `main.js` へ返す。口は表3のとおり。
    *   `main.js` は各節のあった場所で関数を呼び、戻り値を同じ名前で受ける。編集の部品と `colorPickerWiring` の生成、`performPathConvert`、`syncOptionBarGroupVisibility`、起動時の同期は `main.js` に残し、文は変えていない。移した物の import を消した。
    *   コメントは処理と一緒に移し、節の番号・宣言の位置の説明（「3.4.の」「4.で生成した」「7.9.」「7.13.」「performShapeOrderと同じ」）を移した先の形に直した。まとまりを足す手順の文は、`OptionBarGroupWiring.js` の先頭へ「足すもの」と `index.html` のCSSのコメントを指す1文だけを書いた。移したコメントに `main.js` の名指しは無かった。
    *   確認：`node --test` は8,167件すべて合格、`node tools/check-rules.js` は違反0件、`node --check` は3ファイルとも通る。DOMを代わりの物に置き換えて `main.js` の起動の処理を Node で流し（`?dev` の有無の両方）、例外が出ないことを確かめた。
    *   表2との見比べ：呼ぶ位置と関数の中の順を変えていないので、2-1の `model.onChange`（スタイル → 位置 → 整列 → 不透明度 → 大きさ → 変形 → 図形の一覧 → 分割）・`transformInputSettings`（位置 → 大きさ → 変形）・`underlayController`・`freehandToleranceSettings`、2-2の `document` の `keydown`（`ColorPickerDialog` → `StrokeSettingsPanel` → `FillSettingsPanel`）は今と同じ。

### タスク5: キーの操作の実体を `wiring/` へ移す
*   **作業内容** :
    *   `js/vector/wiring/VectorShortcutActions.js` を新規に作り、`performUndo`・`performRedo`・`performJoin`・`performPaste`・`performShapeOrder`・`performInvertSelection`・`performGroupCommand`・`shortcutActions` を `createVectorShortcutActions(deps)` へ移した（export はこの関数だけ）。受けるものは表3のとおり。`itemListWiring`・`canvasListRowDrag`・`sidePanelWiring` の型は、使うメソッドだけの形で書いた。
    *   `main.js` は `shortcutActions` のあった場所で呼び、戻り値を同じ名前で受ける。`displayShortcutActions`・`zoomAtCanvasCenter`・部品の生成は `main.js` に残した。使わなくなった import を消した。
    *   コメントは処理と一緒に移した。`performUndo`・`performRedo` の「後で `const` 宣言される `inputTracker`」の説明は移した先では当たらないので外し、起動処理の中で取り消し・やり直しを呼ぶときの注意は、`main.js` の `snapshotAdapter`（`inputTracker` を前方参照する所）のコメントへ移した。`main.js` の 3.5 の節と `displayShortcutActions` のコメントは、移した先の形に直した。移したコメントに `main.js` の名指しは無かった。
    *   確認：`node --test` は8,167件すべて合格、`node tools/check-rules.js` は違反0件、`node --check` は両ファイルとも通る。`perform*` を呼ぶ所は `main.js` に残っていない。DOMを代わりの物に置き換えて `main.js` の起動の処理を Node で流し（`?dev` の有無の両方）、例外が出ないことを確かめた。代わりの依存を渡して、対応表の36個の関数をすべて1回ずつ呼び、未定義の名前が無いことを確かめた。
    *   表2との見比べ：移した範囲は購読・登録を持たない。呼ぶ位置（メニューバーと `KeyboardShortcuts` の前）は変えていない。
    *   監査の指摘の直し：`VectorShortcutActions.js` の先頭の責務定義と続きのコメント2か所を、操作ごとの受理条件を持つ中身に合わせた（「受理判定」は「キー入力の受理判定」にした。コメントだけの変更）。

### タスク6: ツールの切り替えの経路を `wiring/` へ移す
*   **作業内容** :
    *   `js/vector/wiring/ToolSwitchWiring.js`（`wireToolSwitch`）を新規に作り、`resolveCurrentTool`・`syncToolPalette`・`styleEyedropper.onChange` の登録・`applyMode`・`ensureSelectMode`・`applyShapeType`・`selectModeTool`・`selectShapeTool`・`startEyedropper`・`startUnderlayTool`・`toolActions`・`selectTool` を、文とコメントを変えずに移した。口は表3のとおり。`toolPalette` の型は使うメソッドだけの形で書いた。
    *   先頭のコメントに、持たないものと、オプションバーの全部のまとまりを作る前に `applyMode`・`applyShapeType`・`syncToolPalette` を呼ばない決まりと理由を書いた。
    *   `main.js` は元の位置で `wireToolSwitch` を呼び、戻り値を同じ名前で受ける。`toolPalette` の生成、絵の読み込み3つ、`syncOptionBarGroupVisibility` は `main.js` に残した（`syncOptionBarGroupVisibility` の JSDoc の「呼ぶのは」に、移した先のファイル名を足した）。使わなくなった import を消した。移したコメントに `main.js` の名指しは無かった。
    *   確認：`node --test` は8,167件すべて合格、`node tools/check-rules.js` は違反0件、`node --check` は両ファイルとも通る。DOMを代わりの物に置き換えた起動の処理（`?dev` の有無の両方）で、購読・登録・描画の記録が着手前のコミットと一致し、例外は無かった。代わりの依存を渡して、`TOOL_IDS` の全ツールを `selectTool` で呼び、例外が出ないことを確かめた。
    *   表2との見比べ：呼ぶ位置を変えていないので、`styleEyedropper` の購読（判定し直し → 押し込みの同期）は今と同じ。移した範囲は `window`・`document` への登録を持たない。

### タスク7: 描画・定規・表示のリセットのつなぎを `wiring/` へ移す
*   **作業内容** :
    *   `js/vector/wiring/VectorViewWiring.js`（`wireVectorView`）を新規に作り、`resolveCurrentUnderlayView`・`renderCurrentState`・描画と判定し直しと`modifierKeys`の購読・`renderRulers`・`resizeAndRenderViews`・`window`の`resize`・`syncZoomDisplay`・`resetViewToCenter`・`getCanvasCenterWorld`・リセットのボタン・`zoomAtCanvasCenter`を移した。口は表3のとおり。4つの色は`colors`で受けて中で同じ名前に分割代入する。
    *   `main.js` は `inputTracker` → `cursorTracker` → `wireVectorView` → `WindowManager` → `pathJoiner` → `displayWiring` → `displayState.onChange(resizeAndRenderViews)` の順。`inputTracker`・`underlayController` へ渡している関数は、呼ばれたときに戻り値の`const`を読む。`getGradientHandleView`は`() => shapeStyleEditor.getGradientHandleView()`で渡した。色の読み取りと部品の生成は`main.js`に残した。使わなくなった import を消した。
    *   コメントは処理と一緒に移した。`syncZoomDisplay`の JSDoc の「表示要素のDOM更新はmain.jsが担い」は「本ファイルが担い」にした。`resolveCurrentUnderlayView`の前方参照の説明は移した先では当たらないので外し、`shapeStyleEditor`の前方参照と登録の位置の説明は今の形に直した。`main.js`の「関数宣言（巻き上げ）」などの説明は「`wireVectorView`の戻り値」に直し、「6.の後」は「wireVectorViewの後」にした。
    *   確認：`node --test` は8,167件すべて合格、`node tools/check-rules.js` は違反0件、`node --check` は両ファイルとも通る。DOMを代わりの物に置き換えた起動と操作の記録（`?dev` の有無の両方）を着手前のコミットと比べ、違いは下の登録の順の2点だけで、例外は無かった。
    *   表2との見比べ：同じ通知元の購読の順と`window`の登録の順は今と同じ。変わったのは表2-3の d（`cursorTracker`の`editor-canvas`の登録が描画の購読より前）と i（倍率の表示とリセットのボタンの登録が`WindowManager`の生成より前）だけ。

### タスク8: キャンバスの一覧と `?dev` のウィンドウを組み立てのファイルへ移す
*   **作業内容** :
    *   `js/vector/VectorEditorSetup.js` を新規に作り、PNGの小窓・`canvasPalette`・`canvasListRowDrag`・キャンバス名の表示・読み込み中の覆い・パレットの描き直しを `createCanvasListPanel(deps)` へ、`?dev` のウィンドウを `openDevPanel(deps)` へ移した（2つとも export）。受けるもの・返すものは作業内容のとおりで、`main.js` は同じ場所で呼び、同じ名前で受ける。起動時の1回の同期は `main.js` に残した。
    *   動かした文で直したのは、注入に変わる参照（`deleteNodeWithCharacters`・`countProjectCharacters`・`describeCanvasUsage`・`isOtherDragging`）だけ。コメントは処理と一緒に移し、「`characterEditor`は後で宣言される」「`itemListWiring`・`sidePanelWiring`は後で宣言される」「上のCanvasFileOperationsへ注入」は今の形に直した。新しいファイルの責務定義は、今持っている中身（キャンバスの一覧のパネルと`?dev`のウィンドウ）だけを書いた。`main.js` の使わなくなった import（9件）を消した。
    *   `PROJECT_ARCHITECTURE.md` の `import-rules` に、`js/main.js -> js/vector/ 先だけ: VectorEditorSetup` と `js/vector/ ->` の2行を足した。
    *   確認：`node --test` は8,167件すべて合格、`node tools/check-rules.js` は違反0件、`node --check` は両ファイルとも通る。DOMを代わりの物に置き換えた起動の呼び出しの記録（`?dev` の有無の両方。起動だけで、操作はしていない）を直前のコミットと比べ、違いと例外は無かった。
    *   表2との見比べ：`canvasLibrary`（下絵 → `CanvasFileOperations` → 名前の表示 → 覆い → 図形の一覧）と`canvasFileOperations`（パレットの描き直し → 右の列の並べ直し → メニュー）の購読の順、`window`・`document` の登録の順は今と同じ。

### タスク9: ベクターエディタの2段目を移す
*   **作業内容** :
    *   表1の「V（2段目）」の行を `js/vector/VectorEditorSetup.js` の `connectVectorEditor(parts, deps)`（export）へ移した。`parts`・`deps`・戻り値は作業内容と表3のとおりで、中の順も作業内容のとおり。起動時の同期と `openDevPanel` は `start`、ベクターエディタを離れる処理は `leave` に入れた。`createCanvasListPanel`・`openDevPanel` の export を外し、先頭の責務定義と「守る順」を今の中身に書き直した。
    *   `main.js` は、`shapeStyleEditor`・`groupEditor`・`pathVertexEditor` の生成を `clipboardController` の直後へ上げ、`FileDropWiring` の後・`AltKeyGuard` の前で `connectVectorEditor` を呼ぶ。使わなくなった import を消した。
    *   コメントは処理と一緒に移し、節の番号と宣言の位置の説明を今の形に直した（`main.js` に残るコメントの、移した節を指す番号も直した）。`SavedDataEraser` の確認の説明の「CanvasPalette」は「キャンバスの一覧のパネル（CanvasPalette）」にした。
    *   確認：`node --test` は8,167件すべて合格、`node tools/check-rules.js` は違反0件、`node --check` は両ファイルとも通る。DOMを代わりの物に置き換えた起動の記録（`?dev` の有無の両方。起動だけで、操作はしていない）を直前のコミットと比べ、例外は無く、違いは下の順の変化だけだった。
    *   表2との見比べ：同じ通知元の購読の順と、`window`・`document` の同じイベントへの登録の順は今と同じ。前後が変わったのは、表2-3の c（`styleEyedropper` → `syncToolPalette` の登録が後になる）・e（`FileDropWiring` とページを離れるときの登録が前になる）・h（`UnderlayWiring` が `FileDropWiring` の後になる）だけ。

### タスク10: ベクターエディタの1段目を移し、`main.js` を整える
*   **作業内容** :
    *   表1の「V（1段目）」の行を `js/vector/VectorEditorSetup.js` の `createVectorEditor(deps)` へ移し、これだけを export にした（`connectVectorEditor` は `connectCanvasFiles` から呼ぶ）。受けるもの・返すものは表3のとおりで、`VectorEditorBaseDeps`・`VectorEditorBase` の typedef を足した。
    *   `main.js` は作業内容の並びにした。先頭の責務定義と `DOMContentLoaded` の直前のコメントを今の形に直し、持たないものの例（削除・項目の押せる/押せない）は `VectorEditorSetup.js` の先頭へ移した。同じ所に、`InputTracker` より前に作る物と理由、`underlayController` の位置、2段に分ける理由、`connectCanvasLibrary` を呼ぶ時機を書いた。節の番号は両ファイルから外した。移した文の直しは、注入に変わる参照だけ。
    *   `PROJECT_ARCHITECTURE.md` の `import-rules` から `js/main.js -> js/vector/core/ …` の行を消した。`js/main.js` と `js/vector/`・`js/character/` の直下の行は、2章の終わりの形と一致する。
    *   確認：`node --test` は8,167件すべて合格、`node tools/check-rules.js` は違反0件、`node --check` は両ファイルとも通る。DOMを代わりの物に置き換えた起動の記録（`?dev` の有無の両方。起動だけで、操作はしていない）を直前のコミットと比べ、どちらも起動でき、購読（`on…` の口）と `addEventListener` の記録は同じ順だった。違いは、色の値が取れないときの `RulerRenderer` の警告が出る順（定規の生成が後になったため）だけ。
    *   表2との見比べ：2-1・2-2の購読と登録の順は上の起動の記録で一致した（`ColorPickerDialog` などを含め、起動時に登録するもの。一覧を開いている間だけ登録するものは対象外）。2-3は a・b・d・g を含め表のとおりで、表に無い前後の変化は、定規・キャンバス・色の読み取りが `cursorSpriteWiring` より後になることと、`SpriteRasterizer` の生成が1段目になること（コンストラクタは何もしない）。起動の終わりの順は変えていない。
    *   監査の指摘の直し：`createVectorEditor` の履歴の配線のコメントの「下のconnectVectorEditor」は位置が逆（`connectVectorEditor` は上で定義）だったので「下の」を消した。同じ関数の中の「下の」「上の」「後の」などのほかの位置の記述には誤りは無かった。
    *   移し漏れ・二重の登録：着手前の `main.js`（`b4ce294b`）と、分けた後の8ファイルの合計を、コメントの行を除いて数えた。`new ` は112＝112、`onChange(` は57＝57、`addEventListener(` は6＝6、`onCollapsedChange(` は1＝1、`onModeChange(` は2＝2。

### タスク11: `main.js` を名指しするコメントを今の形に直す（共通・キャラクター）
*   **作業内容** :
    *   対象の36ファイル（`js/common/` 18、`js/character/` 17、`test/` 1）の80行で、今その仕事をするファイル名に名指しを替えた。替え先は `main.js`・`CharacterEditorSetup`・`VectorEditorSetup`・`js/vector/wiring/` のソースで確かめた（`VectorViewWiring`・`ToolSwitchWiring`・`VectorShortcutActions`。両方のエディタにまたがるものは「各エディタの組み立て」）。
    *   名指しに合わせて直した文：`DoublePressRules`・`ItemListRules` は注入先ごとに組み立てを分けて書いた。`CharacterModuleExporter` の呼び出し元は、`CharacterEditorSetup` が `readCharacterFileText` を返し、`main.js` が `fileKinds` へ渡す形にした。`UnderlayToolRules` の使い手は、今 import しているファイルにした。`ShapeExtentReader` の生成の所は、無くなった節の番号（`// 4.`）を消した。
    *   残した名指しは、`main.js` が今も行うこと（`DisplayState`・`CanvasLibrary`・`ShapeExtentReader` の生成、折りたたみの購読、ページを離れるときの保存）と、「`main.js` は判定を持たない」の理由の文だけ。
    *   `git diff` で、変わった行がすべてコメントの中（削除80行・追加80行）であることを確かめた。行末は元のまま。`node --test` は8,167件すべて合格、`check-rules.js` は違反0件。

### タスク12: `main.js` を名指しするコメントを今の形に直す（ベクターの `core/`）
*   **作業内容** :
    *   ベクターの `core/` の9ファイルの53行で、今その仕事をするファイル名に名指しを替えた（`InputTracker` は40行）。替え先は `main.js`・`VectorEditorSetup`・`js/vector/wiring/` のソースで確かめた（`VectorViewWiring`・`ToolSwitchWiring`・`OptionBarGroupWiring`・`VectorShortcutActions`）。
    *   名指しに合わせて直した文：`OptionBarGroupRules` の「今のツールを求めて」は、求めるのが `wiring/ToolSwitchWiring`、照会するのが `VectorEditorSetup` と分けて書いた。`InputTracker.finishLineDrawing` の呼び出し元は、ツールの切り替えの経路と `VectorEditorSetup` の `leave` の2つにした。`InputTracker` の「本クラスはmain.jsの関数を呼ばない」は「`wiring/` の関数」にした。
    *   残した名指し（7行）：「`main.js` は判定を持たない」の理由の文（`BezierHandleRules`・`FillToolRules`・`GradientToolRules`・`OptionBarGroupRules`・`SelectionKeepRules`・`ToolRules`）と、`InputTracker` の `resolveCursorValue` の実体（`CursorSpriteWiring` を生成して渡すのは今も `main.js`）。
    *   `git diff` で、変わった行がすべてコメントの中（削除53行・追加53行）であることを確かめた。行末は元のまま。`node --test` は8,167件すべて合格、`check-rules.js` は違反0件。

### タスク13: `main.js` を名指しするコメントを今の形に直す（ベクターの `edit/`・`palette/`・`wiring/`・テスト）
*   **作業内容** :
    *   対象の31ファイルの77行で、今その仕事をするファイル名に名指しを替えた。替え先は `main.js`・`VectorEditorSetup`・`js/vector/wiring/` のソースで確かめた（`VectorShortcutActions`・`ToolSwitchWiring`・`OptionBarGroupWiring`・`OptionBarStyleWiring`・`VectorViewWiring`）。
    *   名指しに合わせて直した文：`StyleEyedropper` の呼び出し元の一覧は、`wiring/ToolSwitchWiring`（`startEyedropper`・`applyMode`・`syncToolPalette`）と `wiring/VectorShortcutActions`（`cancel`）の2つに分けた。`ColorPickerWiring` の「`main.js`（または配線）」は `wiring/OptionBarStyleWiring`（配線）にした。`ItemListWiring` が指す位置の欄のコメントは、今の置き場所の `wiring/OptionBarGroupWiring` にした。依存の向きの矢印の列は、`main.js` の次に「組み立て（VectorEditorSetup）」を足した。
    *   残した名指し：矢印の列の先頭の `main.js`、「`main.js` は判定を持たない」の理由の文（`ItemListWiring`・`StyleEyedropper.cancelPicking`）、`CanvasPalette` の `countProjectCharacters`・`describeCanvasUsage` の説明の `main.js`（渡しているのは今も `main.js`。`VectorEditorSetup` は中継）。残したのは `main.js` の名指しで、`describeCanvasUsage` の後ろの呼び先は `characterCanvasLink.describeCanvasUsage` から今の `characterEditor.describeCanvasUsage` に直した。
    *   `git diff` で、変わった行がすべてコメントの中（削除77行・追加77行）であることを確かめた。行末は元のまま。`node --test` は8,167件すべて合格、`check-rules.js` は違反0件。

### タスク14: `index.html` の `main.js` を名指しするコメントを今の形に直す
*   **作業内容** :
    *   作業内容の表のとおり、HTMLとCSSのコメントの名指しを替えた。替え先は `main.js`・`VectorEditorSetup`・`CharacterEditorSetup`・`wiring/OptionBarStyleWiring`・`wiring/VectorViewWiring` のソースで確かめた。
    *   オプションバーのまとまりを足す手順（`.toolbar-group` の直前の CSS のコメント）は、足す所を①〜⑤の5か所にした（コメントが1行増えた）。`OptionBarGroupWiring.js` の先頭・`syncOptionBarGroupVisibility` の JSDoc・`OptionBarGroupRules.js` の手順と食い違いは無く、手順の全体はほかに書かれていない。
    *   残した名指しは、定規の色を読む所（コメント5か所）、「`main.js` の実行前から遮る」、入口の説明、`<script>` の要素、スナップの単位の文字の説明（懸念事項の掃除の候補）。
    *   確認：`HTML`・`CSS` のコメントを取り除いた中身は直前のコミットと一致し、行末はすべて CRLF のまま。`node --test` は8,167件すべて合格、`check-rules.js` は違反0件。

### タスク15: 開発資料へ反映する
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` へ「開発資料の更新予定」の全項目を反映した（`import-rules` のブロックは変えていない。「3章の手順の置き場所」「3つの値の行」は予定どおり変えていない）。
    *   実ファイルに合わせた所：2章「再描画・UI同期のきっかけ」は、予定の4つの `wiring/` と `VectorEditorSetup` に加え、キャラクターエディタの側にも `CharacterEditorSetup`（右の列の2つのパネルの描き直し・測り直しの購読を登録している）を足した。`VectorEditorSetup` は起動時の1回の同期だけでなく表示の同期の購読も登録しているので、その両方を書いた。
    *   `main.js` の記述を `grep` で1つずつ見て、残る行（1章の構成図・`edit/` の行・本線・`import-rules`・3章のテストを置かないもの）が今の `main.js` と合うことを確かめた。行末は元のまま（開発資料はCRLF、本RESはLF）。

### タスク16: 通しの監査の指摘を直す
*   **作業内容** :
    *   `VectorEditorSetup.js`：`zoomAtCanvasCenter` の型を向き `1|-1` を受ける `(direction: 1|-1) => void` にした。`countProjectCharacters` の型（2か所）を `(number|null)` にし、`null` の意味を添えた。
    *   `PROJECT_ARCHITECTURE.md`：注入で組み立てることは構成図の `main.js` の行だけに書き、`character/` の行の同じ文を消した。「再描画・UI同期のきっかけ」の `CharacterEditorSetup.js` の括弧書きに、起動時の1回の描画を足した。
    *   コードの動きと `import-rules` のブロックは変えていない。

## 5. 懸念事項・要確認ポイント
*   **タスク1（コメント）**：`js/common/core/CanvasInputRules.js` の `hasCtrlModifier`・`PASTE_OFFSET_STEP`・`WHEEL_ZOOM_STEP` の JSDoc は `main.js` を名指ししている。分けた後の呼び出し元に合わせる直しは、タスク11で見る。ブラウザでは、`Ctrl` での吸い付きの一時無効、当たり判定、複製・貼り付けのずれ（両方のエディタ）を見るのがよい。
*   **`index.html` のコメントの直し（発注者が例外として認めた。2026-12-22）**：REQは `index.html` の変更を「今回やらないこと」にしているが、`main.js` を名指しするコメント（37行）のうち、分けた後に事実と違うようになるもの（色を読む所、オプションバーのまとまり・線の設定の欄を足す手順など）だけは、例外として直す（タスク14）。直すのはコメントの行だけで、要素・属性・CSS の宣言には触れない。タスク4〜13の間は、`index.html` の手順の書き足し先が古いまま残る。
*   **型参照の検査がゆるむ**：表に `js/vector/ -> js/vector/core/ …`（`出元だけ:` 付き）の行を足すと、JSDoc の型参照には `出元だけ:` が当たらないため、`js/vector/` の中のどのファイルからの型参照も通るようになる（例：`palette/` → `core/`。写しで確かめた。`js/character/` も同じ）。実行時の import は今までどおり違反になる。REQの案の形どおりで、`tools/check-rules.js` は対象外なので変えない。監査で、新しい型参照の向きを目で見る。
*   **REQに無い作業を足した（発注者が認めた。2026-12-22）**：`main.js` を名指しするソースのコメントの直し（タスク11〜13）を、今回の作業に含める。`js/` に250行あり、その多くが今回の移動で事実と違うようになる。コードは変えない。
*   **タスク3・9の大きさ**：タスク3は約310行、タスク9は約300行（コメントを含む）を動かす。目安の400行以内だが、購読の数が多い。
*   **自動テストで確かめられない**：動かす物はどれも `node --test` を通らない。`node --check` と `check-rules.js` では、未定義の名前・起動時の例外（宣言の前の参照）を見つけられない。タスク2〜10の後は、可能ならブラウザで1回開き、コンソールにエラーが無いことを確かめるのがよい。通しのテストプレイはREQの一覧のとおり。特に見る所：`?dev` の復元、スポイトの待ち受け中の押し込み、下絵の付いたキャンバスへの切り替え、色の小窓と小パネルを開いているときの `Esc`、書き出していない変更があるときの全消去の確認。
*   **タスク2（目視確認）**：ブラウザでは、コンソールにエラーが無いこと、両方のエディタの背景・グリッド・パネルを隠すのキー、キャラクターエディタのキー（`Esc`・複製・削除・重なり順・矢印）とメニュー（保存データをすべて消去するを含む）、ドラッグ中にモードを切り替えられないことを見るのがよい。
*   **タスク2（今後の注意）**：`connectCharacterCommands` の `export` はこの段階のもの（タスク3で `createCharacterEditor` が内から呼ぶ形になる）。`js/common/core/KeyboardShortcuts.js` の「`main.js` から注入する」などの名指しは、タスク11で見る。
*   **タスク3（目視確認）**：ブラウザでは、コンソールにエラーが無いこと、キャラクターエディタの一覧・キャンバスのパネル・パーツの一覧・欄、キャラクターファイルの開く・ドロップ・書き出し・zipで保存、キャンバスとプロジェクトの削除の確認の文、保存データをすべて消去する確認、モードの切り替えと題名、キャラクターエディタのキャンバスのカーソルを見るのがよい。
*   **タスク3（今後の注意）**：`createCharacterStore` などの4つの関数は、`deps` と前の段の戻り値をまとめた1つのオブジェクトから分割代入で受ける。後の段の部品を前の段で使うときは、`createCharacterEditor` で関数にくるんで渡す（引数の展開の時点では後の段の部品はまだ無い）。
*   **タスク4（目視確認）**：ブラウザでは、コンソールにエラーが無いこと、オプションバーの各まとまりの表示と出し分け（ツールの切り替え）、色の小窓と線・塗りの設定の小パネル（`Esc` を含む）、位置・大きさ・変形の欄と基準点のボタン、整列、反転（ボタンとキー）、分割（ボタンとメニュー）、下絵の欄、フリーハンドの精度の保存、不透明度の欄を見るのがよい。
*   **タスク4（今後の注意）**：`OptionBarGroupWiring.js` の関数は、呼ぶ位置が購読の順を決める。呼び出しを1か所にまとめないこと。
*   **読んだ範囲**：【関係する範囲】のほかに、表2-2のため `window`・`document` に登録する全ファイルの登録の行（小窓・小パネル・`DragTracker`・行のドラッグ・`SidePanelWiring`・`FileDropWiring` など）、表2-3のため生成の時機が変わる部品のコンストラクタ、`tools/check-rules.js`（表の照らし方）、`ToolIconWiring`・`CursorSpriteWiring` の読み込みの関数、`index.html` は `main.js` を名指しするコメントの行と要素の属するモードの確認だけを読んだ。
*   **見つけた掃除の候補（直さない）**：`js/common/palette/ToolPalette.js` の16行は、隠す仕組みを「`index.html` のCSSと `main.js`」と書いているが、`body` のクラスを付けるのは `DisplayWiring`。`ShapeExtentReader` は `DisplayWiring` の中でも別に1つ生成している。`index.html` の1118行は、スナップの単位のボタンの文字を「`main.js` が付ける」と書いているが、付けるのは `js/vector/palette/UnitSnapGroup.js`。
*   **タスク5（目視確認）**：ブラウザでは、コンソールにエラーが無いこと、ベクターエディタのキー（取り消し・やり直し、線を引いている途中の `Ctrl`+`Z`、`J`、貼り付け・同じ位置に貼り付け、重なり順、選択の反転、まとめる・解除、反転、`Esc` の取りやめ、ツールと図形の切り替え、拡大縮小・表示のリセット）と、同じ関数を呼ぶメニューの項目を見るのがよい。
*   **タスク5（今後の注意）**：`createVectorShortcutActions` は受け取るものを呼んだ時点で取り出すので、呼び出しは部品の生成（`itemListWiring`・`sidePanelWiring`・`performFlip` を含む）より後に置くこと。`js/common/core/KeyboardShortcuts.js` などの「`main.js` から注入する」という名指しは、タスク11〜13で見る。
*   **タスク6（目視確認）**：ブラウザでは、コンソールにエラーが無いこと、左のツールバーの全ボタンとキー（`V`・`A`・`P`・`H`・`F`・`G`・`I`・`U`・数字キー）の押し込みとオプションバーの出し分け、線を引いている途中のツールの切り替え（描いた線が残る）、スポイトの待ち受けの開始・取りやめ・取り込みの押し込み、キャンバスの切り替えとインポートで選択モードに戻ることを見るのがよい。
*   **タスク6（今後の注意）**：`js/vector/core/InputTracker.js` の `finishLineDrawing` の JSDoc（「呼び出し元はmain.jsのツールの切り替えの経路だけ」）と、`js/vector/core/ToolRules.js` の「`main.js` の `toolActions`」は、`wiring/ToolSwitchWiring` を指す形にタスク11〜13で直す。
*   **タスク7（目視確認）**：ブラウザでは、コンソールにエラーが無いこと、起動直後の描画・定規・倍率の表示、パン・ズーム（ホイール・キー）・表示のリセット（ボタンとキー）、ウィンドウの大きさ変更と`Tab`の出し入れ、下絵の表示と置く位置、グラデーションのハンドル、フリーハンドの跡、点が入る位置の印、`Ctrl`の持ち替えの表示を見るのがよい。
*   **タスク7（今後の注意）**：`wireVectorView`の戻り値は`const`なので、起動の処理の中で`wireVectorView`より前に呼ばれる経路（`InputTracker`・`UnderlayController`のコンストラクタなど）から読むとエラーになる（以前の関数宣言の巻き上げは無くなった）。`main.js`以外の`renderCurrentState`・`resetViewToCenter`などを「`main.js`の」と名指しするコメントは、タスク11〜13で直す。
*   **タスク8（目視確認）**：ブラウザでは、コンソールにエラーが無いこと、キャンバスの一覧（開く・名前の変更・削除の確認の文・フォルダとプロジェクトの操作・行のドラッグ・行の書き出し）、PNGの出力の小窓、キャンバス名の表示と読み込み中の覆い、`?dev` のウィンドウの書き出し・復元を見るのがよい。
*   **タスク8（今後の注意）**：`js/vector/VectorEditorSetup.js` の先頭の責務定義と「守る順」は、今の中身（`createCanvasListPanel`・`openDevPanel`）だけを書いている。タスク9・10で中身を足すときに書き直し、`export` も必要なものだけにする。
*   **タスク9（目視確認）**：ブラウザでは、コンソールにエラーが無いこと、起動直後の表示（左のツールバー・オプションバー・ステータスバー・図形の一覧・キャンバス名）、ツールの切り替え、オプションバーの各まとまり、右の列の折りたたみと境目、ベクターエディタのキーとメニューの全項目（出力（PNG）・保存データをすべて消去する を含む）、下絵の貼り付け、キャンバスの切り替え・インポートで選択モードに戻ること、名前の衝突・ドロップの確認の小窓、モードの切り替え（線を引いている途中・スポイトの待ち受け中を含む）を見るのがよい。
*   **タスク9（今後の注意）**：`connectVectorEditor` の `export` はこの段階のもの（タスク10で `createVectorEditor` の戻り値の `connectCanvasFiles` から呼ぶ形になる）。`main.js` の `DOMContentLoaded` の直前のコメントにあるメニューの削除・項目の押せる/押せないの説明は、配線が `VectorEditorSetup` へ移ったので、タスク10で先頭のコメントを整えるときに直す。`vectorEditor` は `const` なので、`main.js` で `connectVectorEditor` より前に呼ばれる経路から読むとエラーになる（今渡している関数は、呼ばれるのが起動後だけ）。
*   **タスク10（目視確認）**：DOMを代わりの物にした起動は通るが、実際のブラウザでは確かめていない。コンソールにエラーが無いこと、起動直後の描画・定規・カーソルの絵、図形の作成・選択・ドラッグ（`Alt`の複製・スナップ・グラデーション・塗りつぶし・下絵の角を含む）、取り消し・やり直し、下絵の読み込み・キャンバスの切り替えでの読み直し・ドロップ、出力（PNG）、インポート、保存データをすべて消去する を見るのがよい。
*   **タスク10（今後の注意）**：`main.js` から2段目や下絵の部品を直接読むことはできない。`main.js` のつなぎに要るものは `createVectorEditor`・`connectCanvasFiles` の戻り値に口を足す。`vectorEditorBase`・`vectorEditor` は `const` なので、宣言より前に呼ばれる経路から読むとエラーになる（今渡している関数は、呼ばれるのが起動後だけ）。
*   **タスク11（今後の注意）**：対象外のファイルの `main.js` の名指しは見直していない範囲がある。`js/common/core/RulerRenderer.js` の38行（定規の色を読むのは `main.js`。渡すのは各エディタの組み立て）と、`js/common/edit/CanvasFileOperations.js` の432行（下絵の知らせの口は、`main.js` の関数を `VectorEditorSetup` が `UnderlayController` へ注入する）は、事実と違わないと読めるため残る。部品の置き場所を次に動かすときは、`grep -rn "main\.js\|EditorSetup" js test` で名指しを合わせる。目視確認は不要（コメントだけ）。
*   **タスク12（判断した点）**：`GradientToolRules.resolveGradientHandleView` の JSDoc の「出すモードの判定を`main.js`に書かないため」は、「判定を持たない」の理由の文として残した。今の呼び出し元は `wiring/VectorViewWiring` なので、呼び出し元を指す形に改めるならここを直す。
*   **タスク13（判断した点）**：`StyleEyedropper.cancelPicking` の「待ち受けかどうかの判定を`main.js`に置かないため」は、理由の文として残した。今の呼び出し元は `wiring/VectorShortcutActions` なので、呼び出し元を指す形に改めるならここを直す。`CanvasPalette` のコールバックの説明の `countProjectCharacters`・`describeCanvasUsage` は、`main.js` → `VectorEditorSetup` → `CanvasPalette` の順に渡るため、`main.js` の名指しを残した。`describeCanvasUsage` の後ろの呼び先は、今 `main.js` が渡す `characterEditor.describeCanvasUsage` に直した。目視確認は不要（コメントだけ）。
*   **タスク14（今後の注意）**：`index.html` の1118行（着手前）のスナップの単位の文字の説明は `main.js` の名指しのまま（上の掃除の候補）。オプションバーのまとまりを足すときは、`VectorEditorSetup.js` の `syncOptionBarGroupVisibility` の JSDoc にある「上の9つのまとまり」の数も合わせる。目視確認は不要（コメントだけ）。開発資料の更新予定への追記は無い。
*   **タスク15（見つけた掃除の候補（直さない）。実ファイルで確かめた）**：
    *   `js/vector/wiring/OptionBarGroupWiring.js` の `wireOptionBarPositionGroup` 内のコメント「表示の同期はmodel.onChangeのみで行う」は、同じ関数の `transformInputSettings.onChange` の登録と食い違う。
    *   `js/vector/VectorEditorSetup.js` の `syncOptionBarGroupVisibility` の JSDoc の「9つのまとまり」は、実際の数と合わない（`setVisible` の呼び出しは10個で、うちまとまりは8個、残り2個は線・塗りの設定の小パネル）。
    *   `js/vector/edit/StyleEyedropper.js` の呼び出し元の一覧に、`VectorEditorSetup` のモードを離れるとき（`leave`）の `stop()` が無い。
    *   `index.html` の `.toolbar-group[hidden]` の直前のコメントは、出し分けを `VectorEditorSetup` だけとしているが、キャラクターエディタのまとまりは `js/character/wiring/` が部品の `setVisible` で出し分ける。
*   **タスク15（今後の注意）**：開発資料の「再描画・UI同期のきっかけ」はファイル名と関数名を挙げているので、配線を別のファイルへ移すときは合わせる。目視確認は不要（資料だけ）。
*   **テストプレイ**：発注者が確認し、OK（2026-12-22）。
