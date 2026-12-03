# 行き先の表: `./_doc/arch/02_main.md` 37〜100行

* 元の資料: `./_doc/arch/02_main.md`
* 覆う行: 37〜100行（番号は `02-501` から）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 02-501 | 37 | 注入の一覧という見出し（各クラスの生成と注入の見出し） | 消す:ソース | `js/main.js` `new SnapshotAdapter(...)` ほか各クラスの生成（コード） |  |  |
| 02-502 | 39 | 注入の一覧の表の見出し行（生成するクラス・注入するもの） | 消す:ソース | `js/main.js` 各クラスの生成と注入（コード） |  |  |
| 02-503 | 41「`SnapshotAdapter`」 | SnapshotAdapter には model と、選択モードまたは頂点の選択モードのときだけ選択を復元する shouldRestoreSelection を注入する | 消す:ソース | `js/main.js` `new SnapshotAdapter(...)`（コード）・`// 3.5.` コメント |  |  |
| 02-504 | 41「Phase 08-02aで頂点の選択」 | 頂点の選択モードを足した記録 | 消す:経緯 |  |  |  |
| 02-505 | 41「Phase 11-04aで、スナップ」 | スナップショットの中身が増えたが注入は変わらないという記録 | 消す:経緯 |  |  |  |
| 02-506 | 42「`HistoryManager`」 | HistoryManager には snapshotAdapter の capture・restore を注入する | 消す:ソース | `js/main.js` `new HistoryManager(...)`（コード） |  |  |
| 02-507 | 43「`EndpointSnapper`」 | EndpointSnapper には model・editRecorder＝historyManager・screenLengthToWorld（viewTransform の換算）を注入する | 消す:ソース | `js/main.js` `new EndpointSnapper(...)`（コード） |  |  |
| 02-508 | 44「`RulerRenderer`」 | RulerRenderer には #ruler-horizontal・#ruler-vertical の2要素を渡す | 消す:ソース | `js/main.js` `new RulerRenderer(...)`（コード） |  |  |
| 02-509 | 45「`InputTracker`」 | InputTracker には canvas・model・viewTransform・editRecorder・snapAssist・isFillHitExcluded・第7引数 inputAssist の順に注入し、inputAssist は10個のコールバックを持つ | 消す:ソース | `js/main.js` `new InputTracker(...)`（コード）・`js/core/InputTracker.js` `InputTracker`（inputAssist の既定値） | 02_main.md:30 |  |
| 02-510 | 45「`insertVertexAt`・`hasRemovableVertices`」 | insertVertexAt・hasRemovableVertices・removeSelectedVertices は、頂点の選択でのダブルクリックの点の追加・選んだ点の削除の実体で、記録の手順は PathVertexEditor が挟む。pathVertexEditor は後で宣言されるが呼ばれるのは起動完了後 | 消す:ソース | `js/main.js` `new InputTracker(...)` の第7引数のコメント（`// 4.`） | 02_main.md:30「頂点の追加・削除配線」 |  |
| 02-511 | 45「はPhase 12-01。頂点の」 | 頂点の選択の点の追加・削除の3項目を足した記録 | 消す:経緯 |  |  |  |
| 02-512 | 45「`deleteSelectedItems`はPhase 11-04a」 | deleteSelectedItems を足した記録 | 消す:経緯 |  |  |  |
| 02-513 | 45「選んでいる図形・フォルダの削除の実体で」 | deleteSelectedItems は選んでいる図形・フォルダの削除の実体で、InputTracker.deleteSelection() が受理した後に呼ぶ | 消す:ソース | `js/main.js` `new InputTracker(...)` の第7引数のコメント（`// 4.`。記録の手順は GroupEditor が挟み InputTracker は受理の判定だけ）・`js/core/InputTracker.js` `deleteSelection` |  |  |
| 02-514 | 45「`groupEditor`は後の`// 7.8.`」 | groupEditor は後の `// 7.8.` で宣言されるが、呼ばれるのは起動完了後の操作中だけ | 消す:ソース | `js/main.js` `new InputTracker(...)` の第7引数のコメント（`// 4.`） |  |  |
| 02-515 | 45「`getSelectionFrameBounds`はPhase 10-01」 | getSelectionFrameBounds を足した記録 | 消す:経緯 |  |  |  |
| 02-516 | 45「線を含まない外枠の照会」 | getSelectionFrameBounds は選択中で変えられる図形全体の、線を含まない外枠の照会 | 消す:ソース | `js/main.js` `new InputTracker(...)` の第7引数のコメント（`// 4.`） |  |  |
| 02-517 | 45「`getReferencePoint`はPhase 10-03」 | getReferencePoint を足した記録 | 消す:経緯 |  |  |  |
| 02-518 | 45「回転のドラッグの中心にする基準点」 | getReferencePoint は回転のドラッグの中心にする基準点の名前の照会 | 消す:ソース | `js/main.js` `new InputTracker(...)` の第7引数のコメント（`// 4.`） |  |  |
| 02-519 | 46「`StyleEyedropper`」 | StyleEyedropper には model・applyStyle（shapeStyleEditor.applyStyle）・getCompoundPaths（model.getCompoundPaths）を注入する | 消す:ソース | `js/main.js` `new StyleEyedropper(...)`（コード）・`js/edit/StyleEyedropper.js` `StyleEyedropper`（コンストラクタの deps） |  |  |
| 02-520 | 46「Phase 12-04。拾う手本」 | getCompoundPaths を足した記録 | 消す:経緯 |  |  |  |
| 02-521 | 46「拾う手本の図形が複合パスの中なら」 | 拾う手本の図形が複合パスの中なら複合パスのスタイルを拾うための照会 | 消す:ソース | `js/edit/StyleEyedropper.js` `StyleEyedropper`（クラス先頭のコメント・`deps.getCompoundPaths`） |  |  |
| 02-522 | 46「省くと`() => []`」 | getCompoundPaths を省くと `() => []`（複合パスなし）になる | 消す:ソース | `js/edit/StyleEyedropper.js` `StyleEyedropper`（`deps.getCompoundPaths` と既定値） |  |  |
| 02-523 | 47「`CanvasCursorTracker`」 | CanvasCursorTracker には canvas・getScreenPoint・screenToWorld・readCtrlModifier を注入する | 消す:ソース | `js/main.js` `new CanvasCursorTracker(...)`（コード） |  |  |
| 02-524 | 47「二重に定義しないため」 | Ctrl（⌘を含む）の読み取りを二重に定義しないため、readCtrlModifier には InputTracker.js が export する hasCtrlModifier を渡す | 消す:ソース | `js/core/InputTracker.js` `hasCtrlModifier` |  |  |
| 02-525 | 48「`UnitSnapSettings`」 | UnitSnapSettings のコンストラクタに引数はなく、main.js が1つだけ生成する | 消す:ソース | `js/main.js` `new UnitSnapSettings()`（コード） |  |  |
| 02-526 | 49「`TransformInputSettings`」 | TransformInputSettings のコンストラクタに引数はなく、main.js が `// 3.4.` で1つだけ生成する | 消す:ソース | `js/main.js` `new TransformInputSettings()`（コード）・`// 3.4.` コメント |  |  |
| 02-527 | 49「生成。Phase 10-03」 | TransformInputSettings を足した記録 | 消す:経緯 |  |  |  |
| 02-528 | 50「`UnitSnapGroup`」 | UnitSnapGroup には #unit-snap-group の要素と、onToggleEnabled・onToggleUnit（unitSnapSettings のメソッド呼び出しのみ）を DisplayWiring が注入する | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring`（コンストラクタの `new UnitSnapGroup(...)`。コード） |  |  |
| 02-529 | 51「`ToolPalette`」 | ToolPalette には #left-toolbar の要素・TOOL_IDS（ToolRules）・onToolSelected＝selectTool を渡す | 消す:ソース | `js/main.js` `new ToolPalette(...)`（コード） |  |  |
| 02-530 | 51「Phase 13-01で`#window-」 | ToolPalette の要素を #window-tool-palette から替えた記録 | 消す:経緯 |  |  |  |
| 02-531 | 52「`ShapeInserter`」 | ShapeInserter には model・editRecorder・insertsAtTarget:true を注入する。insertsAtTarget を省くと false（末尾）で、true で生成するのは main.js だけ | 消す:ソース | `js/main.js` `new ShapeInserter(...)`（コード）・`js/edit/ShapeInserter.js` `ShapeInserter`（`deps.insertsAtTarget`） |  |  |
| 02-532 | 52「Phase 11-03。省くと」 | insertsAtTarget を足した記録 | 消す:経緯 |  |  |  |
| 02-533 | 53「`PathJoiner`」 | PathJoiner には model・editRecorder・screenLengthToWorld を注入する | 消す:ソース | `js/main.js` `new PathJoiner(...)`（コード） |  |  |
| 02-534 | 54「`ClipboardController`」 | ClipboardController には model・inserter＝shapeInserter・deleteSelection・getCanvasId・canDeleteSelection を注入する | 消す:ソース | `js/main.js` `new ClipboardController(...)`（コード） |  |  |
| 02-535 | 54「Phase 12-01で変えていない」 | deleteSelection の注入を Phase 12-01 で変えていないという記録 | 消す:経緯 |  |  |  |
| 02-536 | 54「頂点の選択での切り取りは今までどおり何もしない」 | 切り取りの削除は deleteSelection() を注入するため、頂点の選択での切り取りは何もしない | 消す:ソース | `js/main.js` `new ClipboardController(...)` の前のコメント（`// 7.5.`） |  |  |
| 02-537 | 54「Phase 11-04b。省ける依存」 | getCanvasId を足した記録 | 消す:経緯 |  |  |  |
| 02-538 | 54「`canvasLibrary`は`// 7.5.`より後で宣言される」 | getCanvasId は省ける依存で、canvasLibrary は `// 7.5.` より後で宣言されるが、呼ばれるのは操作のとき＝起動完了後だけ | 消す:ソース | `js/main.js` `new ClipboardController(...)` の前のコメント（`// 7.5.`）・`js/edit/ClipboardController.js` `ClipboardController`（`deps.getCanvasId`） |  |  |
| 02-539 | 54「`canDeleteSelection`＝`() => inputTracker」 | canDeleteSelection は省ける依存で、canCut() が切り取りの受理と同じ判定で押せるかを返すために使う | 消す:ソース | `js/edit/ClipboardController.js` `ClipboardController`（`deps.canDeleteSelection`）・`canCut` |  |  |
| 02-540 | 55「`ShapeStyleEditor`」 | ShapeStyleEditor には model・editRecorder を注入する | 消す:ソース | `js/main.js` `new ShapeStyleEditor(...)`（コード） |  |  |
| 02-541 | 56「`OptionBarStyleGroup`」 | OptionBarStyleGroup には #option-style-group の要素と6つのコールバックを渡し、各コールバックは shapeStyleEditor のメソッド呼び出しのみ | 消す:ソース | `js/main.js` `new OptionBarStyleGroup(...)`（コード）・`// 7.7.` コメント |  |  |
| 02-542 | 57「`ShapeOrderEditor`」 | ShapeOrderEditor には model・editRecorder を注入する | 消す:ソース | `js/main.js` `new ShapeOrderEditor(...)`（コード） |  |  |
| 02-543 | 58「`GroupEditor`」 | GroupEditor には model・editRecorder・getMode を注入する | 消す:ソース | `js/main.js` `new GroupEditor(...)`（コード） |  |  |
| 02-544 | 58「（Phase 11-04a。`// 7.8.`で生成」 | GroupEditor を足した記録 | 消す:経緯 |  |  |  |
| 02-545 | 58「まとめる・解除・空のフォルダ・削除の編集操作」 | GroupEditor はまとめる・解除・空のフォルダ・削除の編集操作を持つ | 消す:ソース | `js/main.js` `new GroupEditor(...)` の前のコメント（`// 7.8.`） |  |  |
| 02-546 | 58「`ItemListWiring`・`inputTracker`の第7引数」 | GroupEditor は ItemListWiring・inputTracker の第7引数・KeyboardShortcuts の注入から呼ばれる | 消す:ソース | `js/main.js` `new ItemListWiring(...)`・`new InputTracker(...)`・`shortcutActions` の group・ungroup（コード） |  |  |
| 02-547 | 59「`NudgeEditor`」 | NudgeEditor には model・editRecorder・getMode を注入する | 消す:ソース | `js/main.js` `new NudgeEditor(...)`（コード） |  |  |
| 02-548 | 59「（Phase 08-03。`// 7.9.`で生成」 | NudgeEditor を足した記録 | 消す:経緯 |  |  |  |
| 02-549 | 59「`inputTracker`は`// 7.9.`より前に生成済み」 | inputTracker は `// 7.9.` より前に生成済み | 消す:ソース | `js/main.js` `new InputTracker(...)` と `new NudgeEditor(...)` の並び（コード） |  |  |
| 02-550 | 60「`PositionInputEditor`」 | PositionInputEditor には model・getMode・shapeExtentReader・nudgeEditor・getReferencePoint を注入する | 消す:ソース | `js/main.js` `new PositionInputEditor(...)`（コード） |  |  |
| 02-551 | 60「`shapeExtentReader`（`// 4.`で`main.js`が生成」 | shapeExtentReader は `// 4.` で main.js が生成した同じインスタンス | 消す:ソース | `js/main.js` `// 7.10.` コメント（生成済みの同じインスタンスを使う） |  |  |
| 02-552 | 60「Phase 10-01で`// 7.10.`から移した」 | shapeExtentReader の生成位置を移した記録 | 消す:経緯 |  |  |  |
| 02-553 | 60「`nudgeEditor`（`// 7.9.`の同じインスタンス）」 | nudgeEditor は `// 7.9.` で生成した同じインスタンス | 消す:ソース | `js/main.js` `// 7.10.` コメント（NudgeEditor は 7.9. で生成した同じインスタンス） |  |  |
| 02-554 | 60「（Phase 08-04）」 | nudgeEditor の注入を足した記録 | 消す:経緯 |  |  |  |
| 02-555 | 60「（Phase 10-03）」 | getReferencePoint を足した記録 | 消す:経緯 |  |  |  |
| 02-556 | 61「`OptionBarPositionGroup`」 | OptionBarPositionGroup には #option-position-group の要素と onPositionChange を渡す | 消す:ソース | `js/main.js` `new OptionBarPositionGroup(...)`（コード） |  |  |
| 02-557 | 61「戻り値をそのまま返すのみ。`isDragging()`は見ない」 | onPositionChange は戻り値をそのまま返すのみで、isDragging() は見ない | 消す:ソース | `js/main.js` `new OptionBarPositionGroup(...)` の前のコメント（`// 7.10.`。見ると打ち込んだ値が失われる） |  |  |
| 02-558 | 61「Phase 08-04）」 | onPositionChange を足した記録 | 消す:経緯 |  |  |  |
| 02-559 | 62「`TransformInputEditor`」 | TransformInputEditor には model・getMode・shapeExtentReader・editRecorder・getReferencePoint・isAspectLocked を注入する | 消す:ソース | `js/main.js` `new TransformInputEditor(...)`（コード） |  |  |
| 02-560 | 62「（Phase 10-03。`// 7.13.`」 | isAspectLocked の注入を足した記録 | 消す:経緯 |  |  |  |
| 02-561 | 63「`OptionBarSizeGroup`」 | OptionBarSizeGroup には #option-size-group の要素と onSizeChange・onAspectLockToggle を渡す | 消す:ソース | `js/main.js` `new OptionBarSizeGroup(...)`（コード） |  |  |
| 02-562 | 63「戻り値をそのまま返すのみ。`isDragging()`は見ない」 | onSizeChange は戻り値をそのまま返すのみで、isDragging() は見ない | 消す:ソース | `js/main.js` `new OptionBarSizeGroup(...)` の前のコメント（`// 7.13.`。位置の欄と同じ） |  |  |
| 02-563 | 63「（Phase 10-03）」 | onAspectLockToggle を足した記録 | 消す:経緯 |  |  |  |
| 02-564 | 64「`OptionBarTransformGroup`」 | OptionBarTransformGroup には #option-transform-group の要素と onAngleChange・onReferencePointSelect・onFlip の3つのコールバックを渡す | 消す:ソース | `js/main.js` `new OptionBarTransformGroup(...)`（コード） |  |  |
| 02-565 | 64「基準点の名前はimportせずボタンの」 | 基準点の名前は import せず、ボタンの data-reference-point の値を受け取って渡す | 消す:ソース | `js/palette/OptionBarTransformGroup.js` `OptionBarTransformGroupActions`（`onReferencePointSelect`）・`js/main.js` の import の並び（コード） |  |  |
| 02-566 | 64「Phase 10-03。コールバック3つ」 | 変形のコールバック3つを足した記録 | 消す:経緯 |  |  |  |
| 02-567 | 65「`ItemRenameEditor`」 | ItemRenameEditor には model・editRecorder を注入する | 消す:ソース | `js/main.js` `new ItemRenameEditor(...)`（コード） |  |  |
| 02-568 | 65「Phase 11-02。`// 7.15.`で生成」 | ItemRenameEditor を足した記録 | 消す:経緯 |  |  |  |
| 02-569 | 66「`ItemStateEditor`」 | ItemStateEditor には model・editRecorder を注入する | 消す:ソース | `js/main.js` `new ItemStateEditor(...)`（コード） |  |  |
| 02-570 | 66「Phase 11-05。`// 7.15.`で生成」 | ItemStateEditor を足した記録 | 消す:経緯 |  |  |  |
| 02-571 | 66「目・鍵・その行だけの表示の切り替え」 | ItemStateEditor は目・鍵・その行だけの表示の切り替えの編集操作で、ItemListWiring へ渡す | 消す:ソース | `js/main.js` `new ItemStateEditor(...)` の前のコメント（`// 7.15.`） |  |  |
| 02-572 | 67「`CompoundPathEditor`」 | CompoundPathEditor には model・editRecorder を注入し、itemStateEditor の次に生成して ItemListWiring へ compoundPathEditor として渡す | 消す:ソース | `js/main.js` `new CompoundPathEditor(...)`（コード）・`// 7.15.` コメント |  |  |
| 02-573 | 67「Phase 12-04。`// 7.15.`で」 | CompoundPathEditor を足した記録 | 消す:経緯 |  |  |  |
| 02-574 | 67「フォルダの複合パスの切り替えの1件の編集操作」 | CompoundPathEditor はフォルダの複合パスの切り替えの1件の編集操作を持つ | 消す:ソース | `js/main.js` `new CompoundPathEditor(...)` の前のコメント（`// 7.15.`） |  |  |
| 02-575 | 68「`ItemListWiring`」 | ItemListWiring には model・shapeExtentReader・displayState・canvasLibrary と、getMode・isDragging・isPicking・selectSelectTool・readCtrlModifier・itemRenameEditor・applyRowDrop・groupEditor・itemStateEditor・compoundPathEditor を注入する | 消す:ソース | `js/main.js` `new ItemListWiring(...)`（コード） |  |  |
| 02-576 | 68「Phase 11-02。`// 7.15.`で生成」 | itemRenameEditor の注入を足した記録 | 消す:経緯 |  |  |  |
| 02-577 | 68「`ItemListPanel`は`ItemListWiring`が生成する」 | ItemListPanel は ItemListWiring が生成する | 消す:ソース | `js/wiring/ItemListWiring.js` `ItemListWiring`（コンストラクタの `new ItemListPanel(...)`。コード） |  |  |
| 02-578 | 68「（Phase 11-03で`applyRowOrder`」 | applyRowDrop の前身（applyRowOrder）と改めた記録 | 消す:経緯 |  |  |  |
| 02-579 | 68「行のドラッグで決まった」 | applyRowDrop は行のドラッグで決まった「動かすもののidと場所」の適用で、shapeOrderEditor.moveTo を呼ぶ | 消す:ソース | `js/main.js` `new ItemListWiring(...)` の `applyRowDrop` のコメント（`// 7.15.`） |  |  |
| 02-580 | 68「（Phase 11-04a。フォルダ」 | groupEditor の注入を足した記録 | 消す:経緯 |  |  |  |
| 02-581 | 68「フォルダを作るボタンの動作」 | groupEditor はフォルダを作るボタンの動作に使う | 消す:ソース | `js/main.js` `new ItemListWiring(...)` の `groupEditor` のコメント（`// 7.15.`） |  |  |
| 02-582 | 68「（Phase 11-05。目・鍵」 | itemStateEditor の注入を足した記録 | 消す:経緯 |  |  |  |
| 02-583 | 68「その行だけの表示の切り替え）・`compoundPathEditor`」 | itemStateEditor は目・鍵・その行だけの表示の切り替えに使う | 消す:ソース | `js/main.js` `new ItemListWiring(...)` の `itemStateEditor` のコメント（`// 7.15.`） |  |  |
| 02-584 | 68「（Phase 12-04。「複合パス」」 | compoundPathEditor の注入を足した記録 | 消す:経緯 |  |  |  |
| 02-585 | 68「ボタンの切り替え）。`ItemListRowDrag`」 | compoundPathEditor は「複合パス」ボタンの切り替えに使う | 消す:ソース | `js/main.js` `new ItemListWiring(...)` の `compoundPathEditor` のコメント（`// 7.15.`） |  |  |
| 02-586 | 68「`ItemListRowDrag`は`ItemListWiring`が生成する」 | ItemListRowDrag は ItemListWiring が生成する | 消す:ソース | `js/wiring/ItemListWiring.js` `ItemListWiring`（コンストラクタの `new ItemListRowDrag(...)`。コード） |  |  |
| 02-587 | 69「`ShapeAlignEditor`」 | ShapeAlignEditor には model・editRecorder・shapeExtentReader を注入する | 消す:ソース | `js/main.js` `new ShapeAlignEditor(...)`（コード） |  |  |
| 02-588 | 69「（`// 4.`で生成した同じインスタンス。3つ目は生成しない）」 | shapeExtentReader は `// 4.` で生成した同じインスタンスで、新しいインスタンスは作らない | 消す:ソース | `js/main.js` `// 7.11.` コメント（4.で生成した同じ shapeExtentReader） |  |  |
| 02-589 | 69「Phase 08-05。`// 7.11.`」 | ShapeAlignEditor を足した記録 | 消す:経緯 |  |  |  |
| 02-590 | 70「`OptionBarAlignGroup`」 | OptionBarAlignGroup には #option-align-group の要素と onAlign＝performShapeAlign を渡し、ShapeAlignOperation は import しない | 消す:ソース | `js/main.js` `new OptionBarAlignGroup(...)`・`js/main.js` の import の並び（コード） |  |  |
| 02-591 | 70「Phase 08-05）」 | onAlign を足した記録 | 消す:経緯 |  |  |  |
| 02-592 | 71「`PathCornerEditor`」 | PathCornerEditor には model・editRecorder・getMode を注入する | 消す:ソース | `js/main.js` `new PathCornerEditor(...)`（コード） |  |  |
| 02-593 | 71「Phase 09-02a。`// 7.12.`」 | PathCornerEditor を足した記録 | 消す:経緯 |  |  |  |
| 02-594 | 72「`OptionBarCornerGroup`」 | OptionBarCornerGroup には #option-corner-group の要素と onCornerToggle・onSegmentToLine・onSegmentToCurve の3つのコールバックを渡す | 消す:ソース | `js/main.js` `new OptionBarCornerGroup(...)`（コード） |  |  |
| 02-595 | 72「（いずれも戻り値をそのまま返すのみ」 | 3つのコールバックはいずれも戻り値をそのまま返すのみ | 消す:ソース | `js/main.js` `new OptionBarCornerGroup(...)` の前のコメント（`// 7.12.`。戻り値をそのまま返すだけ） |  |  |
| 02-596 | 72「Phase 09-02a・09-02b」 | 角・区間の切り替えのコールバックを足した記録 | 消す:経緯 |  |  |  |
| 02-597 | 73「`PathVertexEditor`」 | PathVertexEditor には model・editRecorder・getMode を注入する | 消す:ソース | `js/main.js` `new PathVertexEditor(...)`（コード） |  |  |
| 02-598 | 73「（Phase 12-01。`// 7.16.`で生成」 | PathVertexEditor を足した記録 | 消す:経緯 |  |  |  |
| 02-599 | 73「点の追加・削除の編集操作。`inputTracker`の第7引数の3項目から呼ばれる」 | PathVertexEditor は点の追加・削除の編集操作で、inputTracker の第7引数の3項目から呼ばれる | 消す:ソース | `js/main.js` `// 7.16.` コメント（InputTracker への受け渡しは `// 4.` の第7引数） | 02_main.md:30「頂点の追加・削除配線」 |  |
| 02-600 | 73「`getMode`の値は解釈せず」 | getMode の値は解釈せず core/VertexTargetRules へ渡すだけ | 消す:ソース | `js/edit/PathVertexEditor.js` `PathVertexEditor`（クラス先頭のコメント）・`js/main.js` `// 7.16.` コメント |  |  |
| 02-601 | 74「`PathSplitEditor`」 | PathSplitEditor には model・editRecorder・getMode を注入する | 消す:ソース | `js/main.js` `new PathSplitEditor(...)`（コード） |  |  |
| 02-602 | 74「（Phase 12-02。`// 7.17.`で生成」 | PathSplitEditor を足した記録 | 消す:経緯 |  |  |  |
| 02-603 | 74「分割・区間の削除の編集操作と押せるかの照会」 | PathSplitEditor は分割・区間の削除の編集操作と押せるかの照会を持つ | 消す:ソース | `js/main.js` `// 7.17.` コメント（変更の手順は PathSplitEditor が持つ） | 02_main.md:31 |  |
| 02-604 | 74「`getMode`の値は解釈せず」 | getMode の値は解釈せず core/VertexTargetRules へ渡すだけ | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（クラス先頭のコメント） |  |  |
| 02-605 | 75「`OptionBarSplitGroup`」 | OptionBarSplitGroup には #option-split-group の要素と onSplit・onDeleteSegments（performPathSplit 経由）を渡す | 消す:ソース | `js/main.js` `new OptionBarSplitGroup(...)`（コード） |  |  |
| 02-606 | 75「（戻り値は使わない」 | OptionBarSplitGroup は2つのコールバックの戻り値を使わない | 消す:ソース | `js/palette/OptionBarSplitGroup.js` `OptionBarSplitGroupActions` |  |  |
| 02-607 | 75「Phase 12-02。`// 7.17.`で生成」 | OptionBarSplitGroup を足した記録 | 消す:経緯 |  |  |  |
| 02-608 | 76「`DisplayWiring`」 | DisplayWiring には model・viewTransform・displayState・unitSnapSettings・cursorTracker・canvas を注入し、ShapeExtentReader・ViewToggleGroup・UnitSnapGroup は DisplayWiring が生成して注入する | 消す:ソース | `js/main.js` `new DisplayWiring(...)`・`js/wiring/DisplayWiring.js` `DisplayWiring`（コンストラクタ。コード） |  |  |
| 02-609 | 77「`ShapeExtentReader`」 | ShapeExtentReader は2か所で生成する（DisplayWiring が内部で1つと、main.js の `// 4.` で別に1つ） | 消す:ソース | `js/main.js` `// 4.` コメント（ShapeExtentReader の生成は DisplayWiring の内部とここの2か所） |  |  |
| 02-610 | 77「`renderCurrentState`の`scaleFrame`」 | main.js の `// 4.` の shapeExtentReader を使うのは renderCurrentState の scaleFrame・InputTracker の getSelectionFrameBounds・PositionInputEditor・ShapeAlignEditor・TransformInputEditor・ItemListWiring（getShapeBounds）で、同じインスタンス | 消す:ソース | `js/main.js` `new ShapeExtentReader(...)`・`// 4.` コメント・`// 7.10.` `// 7.11.` `// 7.13.` `// 7.14.` コメント（コード） |  |  |
| 02-611 | 77「（Phase 10-01で`// 7.10.`から移した」 | shapeExtentReader の生成位置を移した記録 | 消す:経緯 |  |  |  |
| 02-612 | 77「（Phase 10-03）」 | TransformInputEditor の記録 | 消す:経緯 |  |  |  |
| 02-613 | 77「（Phase 11-02。`getShapeBounds`）」 | ItemListWiring の記録 | 消す:経緯 |  |  |  |
| 02-614 | 77「生成は2か所のまま」 | 生成は2か所のままという比較 | 消す:経緯 |  |  |  |
| 02-615 | 77「状態を持たない照会で値は同じ」 | ShapeExtentReader は状態を持たない照会で、2つのインスタンスの値は同じ | 消す:ソース | `js/main.js` `// 4.` コメント（状態を持たない照会） |  |  |
| 02-616 | 77「将来一本化する候補」 | 将来一本化する候補という予定 | 消す:経緯 |  |  |  |
| 02-617 | 78「`ViewToggleGroup`」 | ViewToggleGroup には #view-toggle-group の要素と3つのコールバックを渡し、DisplayWiring が注入する | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring`（コンストラクタの `new ViewToggleGroup(...)`。コード） |  |  |
| 02-618 | 79「`CanvasLibrary`」 | CanvasLibrary には storage・model・historyManager・prepareSwitch・resetView・confirmOpenUnsaved を注入する | 消す:ソース | `js/main.js` `new CanvasLibrary(...)`（コード） |  |  |
| 02-619 | 79「（Phase 11-04a。折りたたみは」 | model.onCollapsedChange の登録を足した記録 | 消す:経緯 |  |  |  |
| 02-620 | 79「生成の直後に`model.onCollapsedChange」 | 生成の直後に model.onCollapsedChange で canvasLibrary.requestSave() を予約する。折りたたみは履歴に入らず、保存の可否・保留は CanvasLibrary が判断する | 消す:ソース | `js/main.js` `model.onCollapsedChange(...)` とその前のコメント（コード） |  |  |
| 02-621 | 80「`CanvasFileOperations`」 | CanvasFileOperations には fileIO・canvasLibrary・inserter・model・prepareInsert を注入する | 消す:ソース | `js/main.js` `new CanvasFileOperations(...)`（コード） |  |  |
| 02-622 | 81「`CanvasPalette`」 | CanvasPalette には #canvas-list-panel の要素と、onOpen・onRename・onDelete・onOpenFile・onImportFile・isManageLocked を渡し、isManageLocked は core/MenuItemRules の isCanvasManageLocked | 消す:ソース | `js/main.js` `new CanvasPalette(...)`（コード）・`// 7.6.` コメント |  |  |
| 02-623 | 81「（Phase 13-01。以前は」 | ルート要素の旧称の記録 | 消す:経緯 |  |  |  |
| 02-624 | 81「新規作成・出力（JS）・開く・インポートはメニューの項目が呼ぶ」 | 新規作成・出力（JS）・開く・インポートは、メニューの項目が commands の createCanvas・exportSprite・openFile・importFile を呼ぶ | 消す:ソース | `js/main.js` `new MenuBarWiring(...)` の `commands`（コード）・`// 7.6.` コメント | 02_main.md:34 |  |
| 02-625 | 81「（Interrupt 261129_1347で`onExport`」 | onExport から exportCanvas をなくした記録 | 消す:経緯 |  |  |  |
| 02-626 | 81「`DevPanel`の`onExport`は別物で残る」 | DevPanel の onExport は別のコールバックとして残っている | 消す:ソース | `js/palette/DevPanel.js` `DevPanelActions`（`onExport`） |  |  |
| 02-627 | 82「`SidePanelWiring`」 | SidePanelWiring には #side-panel-column の要素のみを `{ columnElement }` で渡す | 消す:ソース | `js/main.js` `new SidePanelWiring(...)`（コード）・`js/wiring/SidePanelWiring.js` `SidePanelWiring`（コンストラクタ） | 02_main.md:32・97 |  |
| 02-628 | 82「（Phase 13-01。`// 7.18.`で生成」 | SidePanelWiring を足した記録 | 消す:経緯 |  |  |  |
| 02-629 | 82「`DragTracker`は注入せず自分で生成する」 | DragTracker は注入せず SidePanelWiring が自分で生成する | 消す:ソース | `js/wiring/SidePanelWiring.js` `SidePanelWiring`（クラス先頭のコメント） |  |  |
| 02-630 | 82「`ItemListWiring`・`CanvasPalette`・`DisplayWiring`と互いに参照しない」 | SidePanelWiring は ItemListWiring・CanvasPalette・DisplayWiring と互いに参照しない | 消す:ソース | `js/wiring/SidePanelWiring.js` `SidePanelWiring`（import の並び。コード） |  |  |
| 02-631 | 82「`canvasFileOperations.onChange`への`relayout`」 | canvasFileOperations.onChange への relayout の登録は main.js が行う | 消す:ソース | `js/main.js` `canvasFileOperations.onChange(() => sidePanelWiring.relayout())`（コード）・`// 7.18.` コメント | 02_main.md:32・97 |  |
| 02-632 | 83「`MenuBarWiring`」 | MenuBarWiring には hostElement＝#toolbar・照会用の部品（model・historyManager・inputTracker・clipboardController・pathJoiner・pathSplitEditor・groupEditor・shapeOrderEditor・transformInputEditor・displayState・canvasFileOperations）と isDragging・canToggleCompound・runShortcutAction・commands を注入する | 消す:ソース | `js/wiring/MenuBarWiring.js` `MenuBarWiringOptions`・`js/main.js` `new MenuBarWiring(...)`（コード） | 02_main.md:34 |  |
| 02-633 | 83「`// 8.1.`で生成。ほかの`wiring/`のインスタンスは渡さない」 | MenuBarWiring は `// 8.1.` で生成し、ほかの wiring のインスタンスは渡さず関数にくるんで渡す | 消す:ソース | `js/main.js` `// 8.1.` コメント（itemListWiring・displayWiring のインスタンスを渡さず関数にくるんで渡す） | 02_main.md:34 |  |
| 02-634 | 84「`KeyboardShortcuts`」 | KeyboardShortcuts は shortcutActions と menuKeyGate を渡して生成する | 消す:ソース | `js/main.js` `new KeyboardShortcuts(...)`（コード）・`js/core/KeyboardShortcuts.js` `KeyboardShortcuts`（コンストラクタ） | 02_main.md:33・99 |  |
| 02-635 | 84「第1引数`shortcutActions`（`// 8.`の対応表のコールバックの組）」 | 第1引数は shortcutActions（対応表のコールバックの組） | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts`（コンストラクタの `@param actions`）・`js/main.js` `new KeyboardShortcuts(...)`（コード） |  |  |
| 02-636 | 84「第2引数`menuKeyGate`＝」 | 第2引数 menuKeyGate は isMenuOpen・closeMenu（menuBarWiring の isOpen・close）で、`// 8.1.` の後で生成し省略可 | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts`（コンストラクタの `@param menuKeyGate`）・`js/main.js` `new KeyboardShortcuts(...)`（コード） |  |  |
| 02-637 | 84「`shortcutActions`の`isDragging`（実体は」 | isDragging の実体は inputTracker のドラッグ中・一覧の行のドラッグ中・右のパネルの列の境目のドラッグ中のいずれかで、押下から離すまで真。isCancelableDrag には加えない | 消す:ソース | `js/main.js` `shortcutActions.isDragging`（コード）・`js/core/KeyboardShortcuts.js` `ShortcutActions`（`isDragging`） |  |  |
| 02-638 | 84「Phase 11-03で一覧」「Phase 13-01で右のパネル」 | 一覧の行のドラッグ中・右のパネルの列の境目のドラッグ中も真にした記録 | 消す:経緯 |  |  |  |
| 02-639 | 84「`isCancelableDrag`（実体は」 | isCancelableDrag の実体は拡大縮小・回転のドラッグ中または一覧の行のドラッグ中の照会で、Esc で中断できるドラッグ | 消す:ソース | `js/main.js` `shortcutActions.isCancelableDrag`（コード）・`js/core/KeyboardShortcuts.js` `ShortcutActions`（`isCancelableDrag`） |  |  |
| 02-640 | 84「（Phase 10-01・10-02）」「（Phase 11-03）の照会」 | 拡大縮小・回転のドラッグと一覧の行のドラッグを足した記録 | 消す:経緯 |  |  |  |
| 02-641 | 84「`setMode`（実体は`selectModeTool`）」 | setMode の実体は selectModeTool、setShapeType の実体は selectShapeTool | 消す:ソース | `js/main.js` `shortcutActions.setMode`・`setShapeType`（コード）・`js/core/KeyboardShortcuts.js` `ShortcutActions` |  |  |
| 02-642 | 84「/`zoomStep`/`resetView`/`cancel`/`selectAll`/」 | 対応表のコールバック名 zoomStep・resetView・cancel・selectAll の列挙 | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`（プロパティの並び）・`js/main.js` `shortcutActions`（コード） |  |  |
| 02-643 | 84「`deleteSelection`（実体は`inputTracker」 | deleteSelection の実体は inputTracker.deleteLastLinePointOrSelection() | 消す:ソース | `js/main.js` `shortcutActions.deleteSelection`（コード） |  |  |
| 02-644 | 84「Phase 12-01から、線を引いている」 | deleteSelection の振り分けを足した記録 | 消す:経緯 |  |  |  |
| 02-645 | 84「線を引いている途中でなければ`deleteSelectionOrVertices()`を通り」 | 線を引いている途中でなければ deleteSelectionOrVertices() を通り、頂点の選択では選んだ点を消す | 消す:ソース | `js/core/InputTracker.js` `deleteLastLinePointOrSelection` |  |  |
| 02-646 | 84「/`join`/`bringToFront`/`bringForward`」 | 対応表のコールバック名 join・bringToFront・bringForward・sendBackward・sendToBack・undo・redo・copy・cut・paste・duplicate・toggleOutline・toggleBackground・toggleGrid の列挙 | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`（プロパティの並び）・`js/main.js` `shortcutActions`（コード） |  |  |
| 02-647 | 84「`toggleFloatWindows`（左のツールバー・右のパネルの列」 | toggleFloatWindows は左のツールバー・右のパネルの列・?dev のウィンドウをまとめて隠す/出し、キーは Tab だけ | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`（`toggleFloatWindows`）・対応表の `Tab`（コード） |  |  |
| 02-648 | 84「名前は旧来のまま）に加えて」 | toggleFloatWindows の名前が旧来のままという旧称の記録 | 消す:経緯 |  |  |  |
| 02-649 | 84「に加えて`invertSelection`/`pasteInPlace`」 | invertSelection・pasteInPlace・resetColors・startEyedropper・nudgeSelection・flipHorizontal・flipVertical のコールバック | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`・`js/main.js` `shortcutActions`（コード） |  |  |
| 02-650 | 84「（Phase 10-03。どちらも」 | flipHorizontal・flipVertical を足した記録 | 消す:経緯 |  |  |  |
| 02-651 | 84「どちらも`performFlip`を呼ぶ」 | flipHorizontal・flipVertical はどちらも performFlip を呼ぶ | 消す:ソース | `js/main.js` `shortcutActions.flipHorizontal`・`flipVertical`・`performFlip`（コード） |  |  |
| 02-652 | 84「（表示の切り替えの4つは`displayState`の」 | 表示の切り替えの4つは displayState の toggleOutline 等を呼んで true を返す | 消す:ソース | `js/main.js` `shortcutActions.toggleOutline`・`toggleBackground`・`toggleGrid`・`toggleFloatWindows`（コード） |  |  |
| 02-653 | 84「`cancel`は`itemListWiring.cancelRowDrag()」 | cancel は行のドラッグの取りやめを先にし、押している間でなければ偽が返り従来の経路（スポイトの待ち受け・cancelDraftOrClearSelection）へ進む | 消す:ソース | `js/main.js` `shortcutActions.cancel` とそのコメント |  |  |
| 02-654 | 84「`cancelDraftOrClearSelection`の(4)」 | cancelDraftOrClearSelection の(4)は setSelectionByUser([]) で、描き込む先も外す | 消す:ソース | `js/core/InputTracker.js` `cancelDraftOrClearSelection` |  |  |
| 02-655 | 84「`paste`・`pasteInPlace`は`performPaste(…)`」 | paste・pasteInPlace は performPaste、selectAll は ensureSelectMode() の後に inputTracker.selectAll()、invertSelection は performInvertSelection()、resetColors は shapeStyleEditor.resetColors()、startEyedropper は startEyedropper() を呼び、cancel を除きいずれも true を返す | 消す:ソース | `js/main.js` `shortcutActions`（コード） |  |  |
| 02-656 | 84「`nudgeSelection`は`(delta) => nudgeEditor」 | nudgeSelection は nudgeEditor.nudge の戻り値（動かしたか）をそのまま返し、true のときだけ preventDefault() される | 消す:ソース | `js/main.js` `shortcutActions.nudgeSelection` とそのコメント・`js/core/KeyboardShortcuts.js` `ShortcutActions` |  |  |
| 02-657 | 84「Phase 08-03）」 | nudgeSelection を足した記録 | 消す:経緯 |  |  |  |
| 02-658 | 84「Phase 11-04aで`group`・`ungroup`」「の2つを足した」 | group・ungroup の2コールバックを足した記録 | 消す:経緯 |  |  |  |
| 02-659 | 84「（`Ctrl`+`G`・`Ctrl`+`Shift`+`G`。」 | group・ungroup は Ctrl+G・Ctrl+Shift+G で performGroupCommand を呼び、結果によらず常に true でブラウザの標準の動作を起こさない | 消す:ソース | `js/main.js` `shortcutActions.group`・`ungroup`・`performGroupCommand`・`js/core/KeyboardShortcuts.js` `ShortcutActions`（`group`・`ungroup`） |  |  |
| 02-660 | 85「`DevPanel`」 | DevPanel には onExport・onImport を渡す | 消す:ソース | `js/main.js` `new DevPanel(...)`・`js/palette/DevPanel.js` `DevPanelActions` |  |  |
| 02-661 | 87「**生成順の制約**：」 | HistoryManager は InputTracker へ注入するため InputTracker より先に生成する | 消す:ソース | `js/main.js` `// 3.5.` コメント |  |  |
| 02-662 | 87「`UnitSnapSettings`（`// 3.3.`）も」 | UnitSnapSettings（`// 3.3.`）も InputTracker より前に生成する（第7引数の getUnitSnapStep が参照する） | 消す:ソース | `js/main.js` `// 3.3.` コメント |  |  |
| 02-663 | 87「`TransformInputSettings`（`// 3.4.`」 | TransformInputSettings（`// 3.4.`）も InputTracker より前に生成する（第7引数の getReferencePoint が参照する） | 消す:ソース | `js/main.js` `// 3.4.` コメント |  |  |
| 02-664 | 87「Phase 10-03）も`InputTr」 | TransformInputSettings を足した記録 | 消す:経緯 |  |  |  |
| 02-665 | 87「`StyleEyedropper`も」 | StyleEyedropper も InputTracker より先（EndpointSnapper の後）に生成する。InputTracker のコンストラクタが isPickingShape() を呼ぶため、後に宣言すると ReferenceError になる | 消す:ソース | `js/main.js` `new StyleEyedropper(...)` の前のコメント（`// 4.`）・`new EndpointSnapper(...)` の並び（コード） |  |  |
| 02-666 | 87「`styleEyedropper`の」 | styleEyedropper の applyStyle が参照する shapeStyleEditor と、inputTracker の duplicateSelection が参照する clipboardController は後で宣言されるが、呼ばれるのは取り込み・Alt+ドラッグの閾値超過（起動完了後）だけで、どちらのコンストラクタも呼ばない | 消す:ソース | `js/main.js` `new StyleEyedropper(...)` と `new InputTracker(...)` のコメント（`// 4.`） |  |  |
| 02-667 | 87「`EndpointSnapper`も」 | EndpointSnapper も InputTracker へ注入するため InputTracker より先（HistoryManager の後）に生成する | 消す:ソース | `js/main.js` `// 4.` コメント・`new HistoryManager(...)` と `new EndpointSnapper(...)` の並び（コード） |  |  |
| 02-668 | 87「`renderCurrentState`は`model.getSnapPoint()」 | renderCurrentState は model.getSnapPoint() を snapPoint として、model.isSnapPointVertex() を snapPointVertex（吸い付くだけの表示かの別）として canvasManager.render へ渡す | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc と引数） |  |  |
| 02-669 | 87「Phase 12-03）として渡す」 | snapPointVertex を足した記録 | 消す:経緯 |  |  |  |
| 02-670 | 87「（吸い付きの表示は既存の再描画の経路のみで描かれる」 | 吸い付きの表示は既存の再描画の経路のみで描かれ、種類の判定・計算は書かない | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc。呼び出しの経路）・`renderCurrentState`（コード。`model.getSnapPoint()`・`model.isSnapPointVertex()` をそのまま `canvasManager.render` へ渡すだけで、種類の判定・計算は無い） |  |  |
| 02-671 | 87「Phase 08-02aで、`vertexHandles」 | vertexHandles を足した記録 | 消す:経緯 |  |  |  |
| 02-672 | 87「`vertexHandles: collectVertexHandles(」 | vertexHandles は collectVertexHandles(操作モード, 変えられる図形, 選択中の図形のid, 選択中の頂点) の結果を canvasManager.render へ渡し、頂点の選択モードのときだけ中身が入る | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc）・`js/core/VertexHandleRules.js` `collectVertexHandles` |  |  |
| 02-673 | 87「Phase 11-05から、描く図形は」 | 描く図形を見えている図形にした記録 | 消す:経緯 |  |  |  |
| 02-674 | 87「を1度だけ取った見えている図形」 | 描く図形は model.getVisibleShapes() を1度だけ取った見えている図形（隠れた図形は描かない）で、頂点のハンドルの図形は model.getEditableShapes()（変えられる図形） | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc と `const shapes = model.getVisibleShapes()`） |  |  |
| 02-675 | 87「`selectedIds`は`getSelectedIds()`のまま」 | selectedIds は getSelectedIds() のままという比較 | 消す:経緯 |  |  |  |
| 02-676 | 87「判定・計算は`core/VertexHandleRules`が持ち」 | 頂点のハンドルの位置の判定・計算は core/VertexHandleRules が持ち、main.js は受け渡しだけ | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc。`collectVertexHandles` の結果を `vertexHandles` として渡す。受け渡しだけであることはコード）・`js/core/VertexHandleRules.js` `collectVertexHandles`（コード） |  |  |
| 02-677 | 87「（`selectedIds`・`showHandles`は渡さない」 | selectedIds・showHandles は canvasManager.render へ渡さない | 消す:ソース | `js/main.js` `renderCurrentState`（引数。コード） |  |  |
| 02-678 | 87「図形ごとのハンドルは描かず」 | 図形ごとのハンドルは描かない | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc） |  |  |
| 02-679 | 87「`drawHandles`は消した＝Interrupt」 | drawHandles を消した記録（Interrupt への参照） | 消す:経緯 |  |  |  |
| 02-680 | 87「Phase 10-01の外枠のハンドル」 | 外枠のハンドルを足した記録 | 消す:経緯 |  |  |  |
| 02-681 | 87「は下の`scaleFrame`で描く」 | 外枠のハンドルは scaleFrame で描く | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc） |  |  |
| 02-682 | 87「頂点の選択の変更は既存の`model.onChange`」 | 頂点の選択の変更は既存の model.onChange の経路で再描画される | 消す:ソース | `js/main.js` `// 依存性の注入と連携セットアップ` のコメント（Model が変更されたら View に描画を要求する） |  |  |
| 02-683 | 87「機能専用の再描画・同期の経路は足していない」 | 機能専用の再描画・同期の経路は足していないという記録 | 消す:経緯 |  |  |  |
| 02-684 | 87「Phase 10-01で`scaleFrame:」「Phase 10-02から」 | scaleFrame と回転の控えを足した記録 | 消す:経緯 |  |  |  |
| 02-685 | 87「`scaleFrame: collectScaleFrame(」 | scaleFrame は collectScaleFrame(操作モード, 線を含まない外枠, 表示倍率) の結果を渡す | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc） |  |  |
| 02-686 | 87「`resolveDisplayedScaleFrame`は`core/RotationRules`からimportする」 | resolveDisplayedScaleFrame は core/RotationRules から import し、getRotationDragView() が null なら collectScaleFrame の結果がそのまま渡り、回転のドラッグ中だけ傾いた外枠（corners 付き）になる | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc）・import の並び（コード） |  |  |
| 02-687 | 87「新しい再描画・同期の経路は足していない」 | main.js に新しい再描画・同期の経路は足していないという記録 | 消す:経緯 |  |  |  |
| 02-688 | 87「判定・計算は`core/ScaleHandleRules`が持ち」 | 外枠とハンドルの位置の判定・計算は core/ScaleHandleRules が持ち、main.js は受け渡しだけ。再描画は model.onChange・viewTransform.onChange の既存の経路のみ | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc）・`// 依存性の注入と連携セットアップ` のコメント |  |  |
| 02-689 | 87「`shapeExtentReader`は`renderCurrentState`と`InputTracker`の注入」 | shapeExtentReader は renderCurrentState と InputTracker の注入が使うため `// 4.` の InputTracker の生成の前で生成する。後に宣言すると一時的デッドゾーンで ReferenceError になり、`// 7.10.` `// 7.11.` は同じインスタンスを使う | 消す:ソース | `js/main.js` `new ShapeExtentReader(...)` の前のコメント（`// 4.`） |  |  |
| 02-690 | 87「`shouldRestoreSelection`の実体・`performUndo`」 | shouldRestoreSelection の実体・performUndo・performRedo は後で宣言される inputTracker を参照するが、呼ばれるのは起動完了後のみ | 消す:ソース | `js/main.js` `// 3.5.` コメント・`performUndo`・`performRedo`（JSDoc） |  |  |
| 02-691 | 87「（起動処理中に`undo()`/`redo()`を呼ぶ変更をする場合は注意）」 | 起動処理中に undo()/redo() を呼ぶ変更をする場合は注意が要る | 移す:JSDoc | `js/main.js` `performUndo`（performRedo と同じ注意） |  |  |
| 02-692 | 87「`confirmOpenUnsaved`の実体も後で宣言される」 | confirmOpenUnsaved の実体は後で宣言される canvasPalette を参照するが、呼ばれるのは利用者の操作による新規作成・開く（ファイル）のみで、起動時の start() からは呼ばれない | 消す:ソース | `js/main.js` `new CanvasLibrary(...)` の前のコメント（`// 7.6.`） |  |  |
| 02-693 | 87「`CanvasFileOperations`は`canvasLibrary`の生成の直後」 | CanvasFileOperations は canvasLibrary の生成の直後、CanvasPalette の生成の前に生成する | 消す:ソース | `js/main.js` `new CanvasLibrary(...)`・`new CanvasFileOperations(...)`・`new CanvasPalette(...)` の並び（コード） |  |  |
| 02-694 | 87「`SidePanelWiring`（`// 7.18.`。Phase 13-01）は」 | SidePanelWiring は canvasFileOperations・itemListWiring の後、KeyboardShortcuts の前、canvasLibrary.start() の前に生成する。コンストラクタの最後に1回 relayout() で配分するため、index.html の DOM がそろった後に生成する | 消す:ソース | `js/main.js` `new SidePanelWiring(...)` の並び（コード）・`js/wiring/SidePanelWiring.js` `SidePanelWiring`（コンストラクタ） | 02_main.md:32・97 |  |
| 02-695 | 87「（`// 7.18.`。Phase 13-01）」 | SidePanelWiring を足した記録 | 消す:経緯 |  |  |  |
| 02-696 | 87「`canvasFileOperations.onChange`へ`relayout`を登録するのは」 | canvasFileOperations.onChange へ relayout を登録するのは canvasPalette.render の登録（`// 7.6.`）より後で、表示を書いた後に測るため | 消す:ソース | `js/main.js` `canvasFileOperations.onChange(() => sidePanelWiring.relayout())` の前のコメント（`// 7.18.`） | 02_main.md:32・95・97 |  |
| 02-697 | 87「`isDragging`の照会の中の`sidePanelWiring.isDragging()`」 | isDragging の照会の中の sidePanelWiring.isDragging() は矢印関数の中なので、キーが押されたときに読む | 消す:ソース | `js/main.js` `shortcutActions.isDragging`（コード） |  |  |
| 02-698 | 87「`MenuBarWiring`（`// 8.1.`）は、」 | MenuBarWiring（`// 8.1.`）は shortcutActions・canvasPalette・canvasFileOperations 等の生成の後、KeyboardShortcuts より前に生成する（第2引数へ isOpen()・close() を呼ぶ関数を渡すため）。shortcutActions の中の itemListWiring・sidePanelWiring・displayWiring は矢印関数の中で、呼ばれるのは項目が押されたときだけ | 消す:ソース | `js/main.js` `// 8.1.` コメント・`new MenuBarWiring(...)`・`new KeyboardShortcuts(...)`（コード） | 02_main.md:34 |  |
| 02-699 | 88「**同一経路の原則**：取り消し」 | 取り消し・やり直しのメニューの項目とショートカットは performUndo()/performRedo() を呼ぶのみで、historyManager.undo()/redo() を直接呼ばない | 消す:ソース | `js/main.js` `performUndo`・`performRedo`（JSDoc） |  |  |
| 02-700 | 88「メニューの「削除」は`commands.deleteSelectionOrVertices`」 | メニューの「削除」は commands.deleteSelectionOrVertices（inputTracker.deleteSelectionOrVertices()）を呼ぶのみ | 消す:ソース | `js/main.js` `new MenuBarWiring(...)` の `commands`（コード） |  |  |
| 02-701 | 88「（Phase 12-01から。頂点の選択のとき」 | 削除の振り分けを足した記録 | 消す:経緯 |  |  |  |
| 02-702 | 88「頂点の選択のときは選んだ点の削除へ」 | 頂点の選択のときは選んだ点の削除へ、それ以外のモードは deleteSelection() へ InputTracker が振り分け、振り分けの判定は core/VertexEditRules にある | 消す:ソース | `js/core/InputTracker.js` `deleteSelectionOrVertices` |  |  |
| 02-703 | 88「`main.js`に操作モードの判定は無い」 | main.js に操作モードの判定は無い | 移す:先頭 | `js/main.js`（持たないもの） |  |  |
| 02-704 | 88「（`model.deleteShapes`を直接呼ばない」 | main.js は model.deleteShapes を直接呼ばない | 移す:先頭 | `js/main.js`（持たないもの） |  |  |
| 02-705 | 88「受理判定は`InputTracker`側で」 | 削除の受理判定は InputTracker 側で、消えるものが1つ以上あるか＝model.hasRemovableSelection() | 消す:ソース | `js/core/InputTracker.js` `deleteSelection`・`js/core/VectorModel.js` `hasRemovableSelection` |  |  |
| 02-706 | 88「Phase 11-05から消えるものが1つ以上あるか」 | 受理判定を hasRemovableSelection にした記録 | 消す:経緯 |  |  |  |
| 02-707 | 88「Phase 11-04aで、受理後の削除」 | 受理後の削除を deleteSelectedItems にした記録 | 消す:経緯 |  |  |  |
| 02-708 | 88「の実体は注入された補助`deleteSelectedItems`」 | 受理後の削除の実体は注入された補助 deleteSelectedItems＝groupEditor.removeSelection() で、記録の手順（beginEdit／commitEdit）は GroupEditor が挟む | 消す:ソース | `js/main.js` `new InputTracker(...)` の `deleteSelectedItems` のコメント（`// 4.`）・`js/edit/GroupEditor.js` `removeSelection` |  |  |
| 02-709 | 88「Phase 11-05から、何を消すかは」 | 何を消すかを resolveRemoval にした記録 | 消す:経緯 |  |  |  |
| 02-710 | 88「`core/RemovalRules.resolveRemoval`の結果に従い」 | 何を消すかは core/RemovalRules.resolveRemoval の結果に従い、隠れている・ロックされているものは残る | 消す:ソース | `js/edit/GroupEditor.js` `removeSelection`（`resolveRemoval`） |  |  |
| 02-711 | 88「フォルダにまとめる・解除のキー」 | フォルダにまとめる・解除のキー（Ctrl+G・Ctrl+Shift+G）とメニューの同じ2項目は performGroupCommand() を呼ぶのみで、groupEditor を直接呼ばず、ドラッグ中の判定は performGroupCommand が行う | 消す:ソース | `js/main.js` `performGroupCommand`（JSDoc） |  |  |
| 02-712 | 88「Phase 11-04a）とメニュー」 | フォルダのキーを足した記録 | 消す:経緯 |  |  |  |
| 02-713 | 88「`Delete`/`Backspace`のショートカットは」 | Delete/Backspace は inputTracker.deleteLastLinePointOrSelection() を呼ぶのみで、線を引いている途中は最後の点を消し、そうでなければ deleteSelectionOrVertices() と同じ。メニューの「削除」と切り取りは線を引いている途中の点を消さない | 消す:ソース | `js/core/InputTracker.js` `deleteLastLinePointOrSelection`・`js/main.js` `new ClipboardController(...)` の前のコメント（`// 7.5.`） |  |  |
| 02-714 | 88「（Phase 12-01。頂点の選択では」 | deleteSelectionOrVertices と同じにした記録 | 消す:経緯 |  |  |  |
| 02-715 | 88「メニューの「結合」とショートカットは`performJoin()`」 | メニューの「結合」とショートカットは performJoin() を呼ぶのみで、pathJoiner.join() を直接呼ばず、ドラッグ中の判定は performJoin が行う | 消す:ソース | `js/main.js` `performJoin`（JSDoc） |  |  |
| 02-716 | 88「重なり順のショートカット（」 | 重なり順のショートカット（Home・PageUp・PageDown・End）とメニューの重なり順の4項目は performShapeOrder() を呼ぶのみで、shapeOrderEditor.apply() を直接呼ばず、ドラッグ中の判定は performShapeOrder が行う | 消す:ソース | `js/main.js` `performShapeOrder`（JSDoc） |  |  |
| 02-717 | 88「Phase 11-03でオプションバーのボタンをなくした」 | 重なり順のオプションバーのボタンをなくした記録 | 消す:経緯 |  |  |  |
| 02-718 | 88「一覧の行のドラッグでの出し入れ・並べ替えは」 | 一覧の行のドラッグでの出し入れ・並べ替えは itemListWiring の applyRowDrop（shapeOrderEditor.moveTo）を呼ぶ | 消す:ソース | `js/main.js` `new ItemListWiring(...)` の `applyRowDrop`（コード） |  |  |
| 02-719 | 88「（Phase 11-04bで`applyRowOrder`」 | applyRowOrder・applyOrder から改めた記録 | 消す:経緯 |  |  |  |
| 02-720 | 88「整列・分布のボタンは`performShapeAlign()`を呼ぶのみ」 | 整列・分布のボタンは performShapeAlign() を呼ぶのみで、shapeAlignEditor.apply() を直接呼ばず、ドラッグ中の判定は performShapeAlign が行い、キーは割り当てない | 消す:ソース | `js/main.js` `performShapeAlign`（JSDoc） |  |  |
| 02-721 | 88「ビューのリセットボタン・リセットのショートカット」 | ビューのリセットボタン・リセットのショートカット（メニューの「表示のリセット」も同じ）・CanvasLibrary へ注入する resetView は resetViewToCenter() のみを呼び、操作モード・選択集合に触れない | 消す:ソース | `js/main.js` `resetViewToCenter`（JSDoc）・`shortcutActions.resetView`（コード） |  |  |
| 02-722 | 88「キャンバス要素の大きさを使う計算は」 | キャンバス要素の大きさを使う計算は main.js の resetViewToCenter・zoomAtCanvasCenter と DisplayWiring の #fitViewToShapes に集め、例外は CanvasManager.resize と InputTracker.getScreenCoordinate の2つ（resetViewToCenter の JSDoc は main.js 側の2関数までしか述べていない） | 保留 | 複数ファイルにまたがる決まり（持ち主が main.js と DisplayWiring の複数）で、`残す:2章`（画面の配置の値）か `移す:JSDoc`（`js/main.js` `resetViewToCenter`）かを決められない |  |  |
| 02-723 | 88「中心はキャンバスの領域の中心。」 | 中心はキャンバスの領域の中心（上端の2行・定規・ステータスバーと、左のツールバー・右のパネルの列を除いた領域） | 消す:ソース | `js/main.js` `resetViewToCenter`（JSDoc） |  |  |
| 02-724 | 88「表示の切り替え（▢◐▦と」 | 表示の切り替え（▢◐▦と Z・X・C、Tab）とメニューの「表示」の4つの切り替えの項目は displayState の toggleOutline・toggleBackground・toggleGrid・toggleFloatWindows を呼ぶのみで、ボタンの表示は displayState.onChange で同期する | 消す:ソース | `js/main.js` `shortcutActions`（コード）・`js/wiring/DisplayWiring.js` `DisplayWiring`（`displayState.onChange` の購読。コード） |  |  |
| 02-725 | 88「Phase 13-01で🧰をなくした」 | 🧰をなくした記録 | 消す:経緯 |  |  |  |
| 02-726 | 88「全体を画面に収めるボタン⛶は」 | 全体を画面に収めるボタン⛶は DisplayWiring の #fitViewToShapes() を呼び、メニューの「全体を画面に収める」は公開の displayWiring.fitView()（commands.fitView）経由で同じ #fitViewToShapes() を呼ぶ。キーなし | 消す:ソース | `js/wiring/DisplayWiring.js` `fitView`（JSDoc） |  |  |
| 02-727 | 88「左のツールバーの図形のボタンと数字キーは`selectShapeTool`を呼ぶ」 | 左のツールバーの図形のボタンと数字キーは selectShapeTool を呼ぶ | 消す:ソース | `js/main.js` `selectShapeTool`（JSDoc） |  |  |
| 02-728 | 88「選択・頂点の選択・キャンバス移動のボタンと`V`」 | 選択・頂点の選択・キャンバス移動のボタンと V・A・H・P は selectModeTool を呼び、selectModeTool は inputTracker.finishLineDrawing() の後に applyMode を呼ぶ | 消す:ソース | `js/main.js` `selectModeTool`（JSDoc） |  |  |
| 02-729 | 88「スポイトのボタンと`I`は`startEyedropper()`を呼ぶ」 | スポイトのボタンと I は startEyedropper() を呼ぶ（同一経路） | 消す:ソース | `js/main.js` `startEyedropper`（JSDoc） |  |  |
| 02-730 | 88「**ツールの切り替えの経路（」 | ツールの切り替えの経路（selectModeTool・selectShapeTool・startEyedropper）だけが先に finishLineDrawing() を呼び、線を引いている途中の線を開いたまま確定して切り替える。ドラッグ中＝パン中のボタン押下でも終える | 消す:ソース | `js/core/InputTracker.js` `finishLineDrawing`・`js/main.js` `selectModeTool`・`selectShapeTool`・`startEyedropper`（JSDoc） |  |  |
| 02-731 | 88「`ensureSelectMode`の経路（全選択」 | ensureSelectMode の経路（全選択・貼り付け・同じ位置に貼り付け・選択の反転）・prepareSwitch・prepareInsert・performRedo・onImport は finishLineDrawing() を呼ばず、setMode・abortOngoingOperation が線を捨てる | 消す:ソース | `js/core/InputTracker.js` `finishLineDrawing`（呼び出し元は main.js のツールの切り替えの経路だけ。ほかは捨てる）・`js/main.js` `selectModeTool`（JSDoc） |  |  |
| 02-732 | 88「従来どおり`setMode`」 | 従来どおりという過去との比較 | 消す:経緯 |  |  |  |
| 02-733 | 88「`performUndo`は、ドラッグ中は不受理」 | performUndo は、ドラッグ中は不受理 → removeLastLinePoint() が真ならそこで終了 → abortOngoingOperation() が作成途中の図形を捨てたら終了 → historyManager.undo() の順 | 消す:ソース | `js/main.js` `performUndo`（JSDoc） |  |  |
| 02-734 | 88「`paste`と`pasteInPlace`は`performPaste`を呼ぶ」 | paste と pasteInPlace は performPaste を呼ぶ | 消す:ソース | `js/main.js` `performPaste`（JSDoc）・`shortcutActions.paste`（コード） |  |  |
| 02-735 | 89「**スナップの配線（Phase 07-05）**：」 | スナップの配線という小見出しとその Phase 番号 | 消す:経緯 |  |  |  |
| 02-736 | 89「ボタンのコールバック（`wiring/DisplayWiring`が注入）」 | スナップのボタンのコールバックは unitSnapSettings の toggleEnabled・toggleUnit を呼ぶのみで、判定を持たず、キーなし | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring`（コンストラクタの `new UnitSnapGroup(...)`。コード）・先頭の責務定義（判定を持たない）・`js/core/KeyboardShortcuts.js` `ShortcutActions`（スナップの切り替えのコールバックが無い。コード＝キーなし） |  |  |
| 02-737 | 89「表示は通知で同期する（`unitSnapSettings.onChange`」 | スナップの表示は unitSnapSettings.onChange → DisplayWiring の syncUnitSnapGroup・syncCursorReadout の2つだけで同期し、キャンバスは再描画しない | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring`（コンストラクタの購読。コード） |  |  |
| 02-738 | 89「`#syncCursorReadout`は`resolveUnitSnapStep(」 | #syncCursorReadout は resolveUnitSnapStep の刻みで roundPointToUnit した値を formatCursorReadout へ渡し、丸めるかの判定は規則の関数が持ち、world === null の分岐は「位置なし」の受け渡し | 消す:ソース | `js/wiring/DisplayWiring.js` `#syncCursorReadout`（コード）・先頭の責務定義 |  |  |
| 02-739 | 90「**オプションバー（スタイル）の同一経路**：」 | OptionBarStyleGroup のコールバックは shapeStyleEditor のメソッドを呼ぶのみで、判定を持たない | 消す:ソース | `js/main.js` `new OptionBarStyleGroup(...)` の前のコメント（`// 7.7.`） |  |  |
| 02-740 | 90「`inputTracker.isDragging()`は見ない」 | スタイルのコールバックは inputTracker.isDragging() を見ない（見ると太さの欄に打ち込んだ入力が失われる） | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（クラス先頭のコメント）・`js/main.js` `// 7.7.` コメント |  |  |
| 02-741 | 90「表示は`syncOptionBarStyleGroup()」 | 表示は syncOptionBarStyleGroup()（optionBarStyleGroup.render(shapeStyleEditor.getPanelView())）を model.onChange へ登録して同期し、専用の同期経路は足さない | 消す:ソース | `js/main.js` `syncOptionBarStyleGroup`（JSDoc）・`// 7.7.` コメント |  |  |
| 02-742 | 90「`getPanelView()`は覚えている色を更新するため」 | getPanelView() は覚えている色を更新するため、表示の同期とクラスの内部以外から呼ばない | 消す:ソース | `js/edit/ShapeStyleEditor.js` `getPanelView` |  |  |
| 02-743 | 91「**オプションバー（大きさ・変形）の同一経路（Phase 10-03）**：」 | 大きさ・変形の同一経路の小見出しとその Phase 番号 | 消す:経緯 |  |  |  |
| 02-744 | 91「反転のボタンと`Shift`+`H`・`Shift`+`V`は」 | 反転のボタンと Shift+H・Shift+V は performFlip(axis) を呼ぶのみで、transformInputEditor.flip を直接呼ばず、ドラッグ中の判定は performFlip が行う | 消す:ソース | `js/main.js` `performFlip`（JSDoc） |  |  |
| 02-745 | 91「幅・高さ・角度の欄のコールバックは」 | 幅・高さ・角度の欄のコールバックは transformInputEditor のメソッドの戻り値をそのまま返すのみで、isDragging() は見ない（位置の欄と同じ） | 消す:ソース | `js/main.js` `new OptionBarSizeGroup(...)` の前のコメント（`// 7.13.`。幅・高さの欄は isDragging() を見ない）・`new OptionBarTransformGroup(...)`（コード。角度の欄は `transformInputEditor.rotateBy` を呼ぶだけで isDragging() を見ない） |  |  |
| 02-746 | 91「基準点のボタンと🔒のコールバックは」 | 基準点のボタンと🔒のコールバックは transformInputSettings のメソッドを呼ぶのみで、表示は transformInputSettings.onChange が syncOptionBarPositionGroup・syncOptionBarSizeGroup・syncOptionBarTransformGroup だけを呼んで同期し、キャンバスは再描画せず、コールバックから同期関数を直接呼ばない | 消す:ソース | `js/main.js` `// 7.13.` `// 7.14.` コメント・`syncOptionBarSizeGroup`・`syncOptionBarTransformGroup`（JSDoc） |  |  |
| 02-747 | 92「**押せる/押せない状態**：」 | メニューの項目の押せる/押せない・✓は MenuBarWiring が各部品の照会から集め、core/MenuItemRules.resolveMenuItemStates で求める | 消す:ソース | `js/wiring/MenuBarWiring.js` `MenuBarWiring`（クラスの JSDoc「■ 項目の状態」）・`MenuBarWiringOptions` | 02_main.md:34 |  |
| 02-748 | 92「メニューを開くとき・項目を押したときに求め直し」 | メニューを開くとき・項目を押したときに求め直し、model.onChange・historyManager.onChange・viewTransform.onChange へは登録しない | 消す:ソース | `js/wiring/MenuBarWiring.js` `MenuBarWiring`（クラスの JSDoc「■ 項目の状態」。求め直す時点はここ。`model.onChange` などへ登録しないことは `main.js` の `new MenuBarWiring(...)` の周りに登録が無いこと＝コード） |  |  |
| 02-749 | 92「`main.js`に、取り消し・やり直し・削除・結合の」 | main.js に、取り消し・やり直し・削除・結合の押せる/押せないの同期関数は無い | 移す:先頭 | `js/main.js`（持たないもの） |  |  |
| 02-750 | 92「削除の判定`inputTracker.canDeleteSelectionOrVertices()`は」 | 削除の判定 canDeleteSelectionOrVertices() は、頂点の選択では選んだ点を消せるか（hasRemovableVertices()）、それ以外のモードでは model.hasRemovableSelection()（選択が空、または選んでいるのが隠れている・ロックされているものだけなら押せない） | 消す:ソース | `js/core/InputTracker.js` `canDeleteSelectionOrVertices`・`js/core/VectorModel.js` `hasRemovableSelection` |  |  |
| 02-751 | 92「取り消しは履歴がなく作成途中の図形もないとき押せない」 | 取り消しは履歴がなく作成途中の図形もないとき押せない | 消す:ソース | `js/core/MenuItemRules.js` `resolveMenuItemStates`（コード。undo は canUndo または hasDraftShape） |  |  |
| 02-752 | 92「結合は`pathJoiner.canJoin()`」 | 結合は pathJoiner.canJoin()（表示倍率で換算した許容距離で結合の計画を作れるか） | 消す:ソース | `js/edit/PathJoiner.js` `canJoin` |  |  |
| 02-753 | 92「（Phase 11-03で、オプションバーの重なり順の4ボタン」 | 重なり順の4ボタンと getAvailability()・syncOptionBarOrderGroup() をなくした記録 | 消す:経緯 |  |  |  |
| 02-754 | 92「キーは`apply`の結果で並びが変わったときだけ`true`を返す」 | 重なり順のキーは apply の結果で並びが変わったときだけ true を返す | 消す:ソース | `js/main.js` `performShapeOrder`（JSDoc） |  |  |
| 02-755 | 92「整列・分布の8ボタンは、その操作で動く図形が無いとき」 | 整列・分布の8ボタンは、その操作で動く図形が無いとき（図形の数が足りない場合を含む）disabled（shapeAlignEditor.getAvailability()）で、syncOptionBarAlignGroup() を model.onChange に登録する | 消す:ソース | `js/main.js` `syncOptionBarAlignGroup`（JSDoc） |  |  |
| 02-756 | 93「**操作モード・図形種別の切替**：」 | applyMode(mode)・applyShapeType(type) が操作モード・図形種別の切替を一元管理し、applyMode の引数は 'select'・'vertex'・'create'・'pan' | 残す:2章 | `js/main.js` `applyMode`・`applyShapeType`（操作モード・図形種別の切替の一元管理。引数の値の一覧は `applyMode` の JSDoc） |  |  |
| 02-757 | 93「Phase 08-02aで`'vertex'`を足した」 | 'vertex' を足した記録 | 消す:経緯 |  |  |  |
| 02-758 | 93「`ensureSelectMode`は変えていない」 | ensureSelectMode は変えていないという比較 | 消す:経緯 |  |  |  |
| 02-759 | 93「全選択・貼り付け・選択の反転・スポイトの開始は、頂点の選択モードからでも」 | 全選択・貼り付け・選択の反転・スポイトの開始は、頂点の選択モードからでも選択モードへ切り替わる | 消す:ソース | `js/main.js` `ensureSelectMode`（JSDoc） |  |  |
| 02-760 | 93「切替後に`inputTracker.getMode()`／`getShapeType()`で」 | 切替後に inputTracker.getMode()／getShapeType() で実状態を読み返して表示を同期する | 消す:ソース | `js/main.js` `applyMode`・`applyShapeType`（JSDoc） |  |  |
| 02-761 | 93「押し込みにするツールは`ToolRules.resolveActiveTool(」 | 押し込みにするツールは ToolRules.resolveActiveTool(getMode(), getShapeType(), styleEyedropper.isPicking()) で求め、syncToolPalette が toolPalette.setActiveTool へ渡す | 消す:ソース | `js/main.js` `syncToolPalette`（JSDoc）・`js/core/ToolRules.js` `resolveActiveTool` |  |  |
| 02-762 | 93「`syncToolPalette`が呼ばれる経路は」 | syncToolPalette が呼ばれる経路は、applyMode・applyShapeType の中と styleEyedropper.onChange の2系統だけで、待ち受け中だったときは applyMode の中で2回呼ばれ得るが同じ結果で害はない | 消す:ソース | `js/main.js` `syncToolPalette`・`applyMode`（JSDoc） |  |  |
| 02-763 | 93「（判定は`ToolRules`にあり、`main.js`は持たない。」 | 押し込みの判定は ToolRules にあり、main.js は持たない | 消す:ソース | `js/core/ToolRules.js` `resolveActiveTool`・先頭の責務定義 |  |  |
| 02-764 | 93「左のツールバーは常に押せ、活性・非活性の判断は無い」 | 左のツールバーは常に押せ、活性・非活性の判断は無い | 消す:ソース | `js/palette/ToolPalette.js` `ToolPalette`（クラスの JSDoc「全体を非活性にするクラスは無く、左のツールバーは常に押せる」） |  |  |
| 02-765 | 93「`toolActions`は識別子→操作の表引きで」 | toolActions は識別子→操作の表引きで判定ではなく、if (action) は一覧外の識別子を無視する防御のみ。並びは TOOL_IDS と同じで、選択・頂点の選択・キャンバス移動は selectModeTool、スポイトは startEyedropper、図形は selectShapeTool | 消す:ソース | `js/main.js` `toolActions`・`selectTool`（JSDoc） |  |  |
| 02-766 | 93「。Phase 08-02a）・キャンバス移動は」 | 頂点の選択を足した記録 | 消す:経緯 |  |  |  |
| 02-767 | 93「`ensureSelectMode()`は「選択モード以外なら先に」 | ensureSelectMode() は「選択モード以外なら先に applyMode(OperationMode.SELECT)」の前処理で、全選択・貼り付け・同じ位置に貼り付け・選択の反転・スポイトの開始が共通に使う | 消す:ソース | `js/main.js` `ensureSelectMode`（JSDoc） |  |  |
| 02-768 | 93「（`selectAll`のコールバックの同じ前処理もこれに替えた）」 | selectAll の前処理を ensureSelectMode に替えた記録 | 消す:経緯 |  |  |  |
| 02-769 | 93「`P`も`selectModeTool(CREATE)`」 | P も selectModeTool(CREATE) を通り、最後に選んだ図形（起動直後は先頭の図形）のボタンが押し込みになる | 消す:ソース | `js/main.js` `selectModeTool`（JSDoc）・`js/core/ToolRules.js` `resolveActiveTool`・`js/core/InputTracker.js`（currentShapeType の初期値は SHAPE_TYPES[0]。コード） |  |  |
| 02-770 | 93「新しいツールの足し方：」 | 新しいツールの足し方（識別子を ToolRules の TOOL_IDS へ、index.html へ #tool-id のボタン、main.js の toolActions へ操作。図形は SHAPE_TYPES から自動、スポイトは EYEDROPPER_TOOL_ID） | 移す:先頭 | `js/core/ToolRules.js`（TOOL_IDS を持つファイル） |  |  |
| 02-771 | 93「`SHAPE_TYPES`は正本の`ShapeFactory.js`から直接importする」 | SHAPE_TYPES は正本の ShapeFactory.js から直接 import する | 消す:ソース | `js/main.js` の import（`import { SHAPE_TYPES } from './core/ShapeFactory.js'`。コード） |  |  |
| 02-772 | 94「**起動時の同期**：」 | 初回の描画・表示を onChange 通知や index.html の初期記述に依存させないため、初期化の最後に applyMode(OperationMode.SELECT) と各表示の同期関数・キャンバスの一覧のパネルの render を明示的に1回ずつ呼ぶ | 消す:ソース | `js/main.js` 起動時初期化のコメントと呼び出しの並び（コード。`// 起動時初期化`）・`js/wiring/DisplayWiring.js` `syncAll` |  |  |
| 02-773 | 94「`syncOptionBarSplitGroup()`（Phase 12-02。」 | syncOptionBarSplitGroup を足した記録 | 消す:経緯 |  |  |  |
| 02-774 | 94「（後ろの2つはPhase 10-03）」 | syncOptionBarSizeGroup・syncOptionBarTransformGroup を足した記録 | 消す:経緯 |  |  |  |
| 02-775 | 94「`itemListWiring.sync()`（図形の一覧。Phase 11-02。」 | itemListWiring.sync() を足した記録 | 消す:経緯 |  |  |  |
| 02-776 | 94「（Phase 07-03で`renderRulers()`」 | renderRulers() ほかの同期を足した記録 | 消す:経緯 |  |  |  |
| 02-777 | 94「Phase 07-05で`syncUnitSnapGroup()`も加わった」 | syncUnitSnapGroup() を足した記録 | 消す:経緯 |  |  |  |
| 02-778 | 94「Phase 08-01で、このうち`renderRulers()`以外」 | 6つの同期を displayWiring.syncAll() に置き換えた記録 | 消す:経緯 |  |  |  |
| 02-779 | 94「`displayWiring.syncAll()`の1回（この順。」 | renderRulers() 以外の6つの同期は displayWiring.syncAll() の1回で行い、syncZoomDisplay() の後・syncOptionBarStyleGroup() の前に置く | 消す:ソース | `js/main.js` 起動時初期化の呼び出しの並び（コード）・`js/wiring/DisplayWiring.js` `syncAll`（JSDoc） |  |  |
| 02-780 | 94「押し込み（`.active`）と、スナップの単位のボタンの文字・」 | 押し込み（.active）とスナップの単位のボタンの文字・title は index.html に書かず（🧲の文字と title は index.html にある）、この明示的な1回が初期表示を決める | 移す:JSDoc | `js/wiring/DisplayWiring.js` `syncAll`（押し込み・単位のボタンの文字と title が `index.html` に無いため、この1回が初期表示を決める） |  |  |
| 02-781 | 94「右のパネルの列の高さの配分は」 | 右のパネルの列の高さの配分は、SidePanelWiring のコンストラクタが生成時に1回行い、初期＝CSS だけの高さを覚えている高さの初期値にして relayout() する | 消す:ソース | `js/wiring/SidePanelWiring.js` `SidePanelWiring`（コンストラクタ） |  |  |
| 02-782 | 94「（Phase 13-01。初期＝CSS」 | SidePanelWiring の配分を足した記録 | 消す:経緯 |  |  |  |
| 02-783 | 94「その後に`canvasLibrary.start()`を`await`せずに呼ぶ」 | その後に canvasLibrary.start() を await せずに呼び、start() 前の canvasLibrary.getState().loading は真 | 消す:ソース | `js/main.js` 起動時初期化の末尾のコメント（`canvasLibrary.start()`） |  |  |
| 02-784 | 95「**キャンバス管理の表示同期**：」 | syncCanvasNameDisplay()・syncLoadingCover() は canvasLibrary.onChange へ、CanvasPalette の render は canvasFileOperations.onChange へ登録する（表示同期を1経路にまとめるため） | 消す:ソース | `js/main.js` `// 7.6.` コメント（キャンバス一覧の状態の変化で表示を更新・パレットの表示同期は1経路）・`syncCanvasNameDisplay`・`syncLoadingCover`（JSDoc） |  |  |
| 02-785 | 95「`// 7.18.`の`sidePanelWiring.relayout()`も」 | sidePanelWiring.relayout() も同じ canvasFileOperations.onChange へ後から登録し、知らせの欄の出し入れで変わるパネルの固定の高さを、表示を書いた後に測り直す | 消す:ソース | `js/main.js` `canvasFileOperations.onChange(() => sidePanelWiring.relayout())` の前のコメント（`// 7.18.`） | 02_main.md:32・97 |  |
| 02-786 | 95「測り直す（Phase 13-01）」 | relayout の登録を足した記録 | 消す:経緯 |  |  |  |
| 02-787 | 95「メニューバー（`MenuBarWiring`）も同じ」 | MenuBarWiring も同じ canvasFileOperations.onChange を購読し、メニューを開いている間だけファイルの項目の押せる/押せないを描き直す | 消す:ソース | `js/wiring/MenuBarWiring.js` `MenuBarWiring`（クラスの JSDoc「■ 項目の状態」） |  |  |
| 02-788 | 96「**図形の一覧の配線（Phase 11-02）**：」 | 図形の一覧の配線の小見出しとその Phase 番号 | 消す:経緯 |  |  |  |
| 02-789 | 96「`// 7.15.`は`ItemRenameEditor`」 | `// 7.15.` は ItemRenameEditor・ItemStateEditor・CompoundPathEditor・ItemListWiring の生成と注入のみで、判定・計算を書かず、ItemListPanel の生成・購読・同期は ItemListWiring が持つ | 消す:ソース | `js/main.js` `// 7.15.` コメント・`js/wiring/ItemListWiring.js` `ItemListWiring`（先頭の責務定義） |  |  |
| 02-790 | 96「`CompoundPathEditor`（Phase 12-04）」 | CompoundPathEditor を足した記録 | 消す:経緯 |  |  |  |
| 02-791 | 96「Phase 13-01で、`ItemListWiring`は」 | ItemListWiring が ResizeObserver で大きさの変化を購読するようにした記録 | 消す:経緯 |  |  |  |
| 02-792 | 96「`ResizeObserver`で`#item-list-panel`の大きさの変化」 | ItemListWiring は ResizeObserver で #item-list-panel の大きさの変化（境目のドラッグ・折りたたみ・画面の高さ）を購読し、新しく見えた行のサムネイルを描く | 消す:ソース | `js/wiring/ItemListWiring.js` `ItemListWiring`（コンストラクタの `ResizeObserver` とそのコメント。コード） |  |  |
| 02-793 | 96「一覧の行を押したときの選択ツールへの切り替えは」 | 一覧の行を押したときの選択ツールへの切り替えは、左のツールバーの選択のボタンと同じ selectTool(OperationMode.SELECT) の経路 | 消す:ソース | `js/main.js` `new ItemListWiring(...)` の `selectSelectTool`（コード） |  |  |
| 02-794 | 96「**キャンバスの領域の大きさの同期**：」 | window の resize のハンドラの中身を関数 resizeAndRenderViews() に取り出し、window の resize と DisplayWiring の生成の直後の displayState.onChange の2か所へ登録する | 消す:ソース | `js/main.js` `resizeAndRenderViews`（JSDoc）・`displayState.onChange(resizeAndRenderViews)`（コード） |  |  |
| 02-795 | 96「のハンドラの中身を関数`resizeAndRenderViews()`に取り出し」 | ハンドラの中身を関数に取り出したという変更の記録 | 消す:経緯 |  |  |  |
| 02-796 | 96「（`DisplayWiring`が`body`のクラスを付け外しした後に」 | DisplayWiring が body のクラスを付け外しした後に大きさを読むため、displayState.onChange の登録位置を動かさない。onChange は登録順に呼ばれる | 消す:ソース | `js/main.js` `displayState.onChange(resizeAndRenderViews)` の前のコメント（`// 6.5.`） |  |  |
| 02-797 | 96「`Z`・`X`・`C`（アウトライン・背景・グリッドの切り替え）でも呼ばれ」 | Z・X・C でも resizeAndRenderViews が呼ばれてキー1回につき描き直しが1回増える（切り替え前の値を覚える状態は足さない） | 移す:JSDoc | `js/main.js` `resizeAndRenderViews`（JSDoc は Tab の出し入れだけを述べ、Z・X・C でも呼ばれて描き直しが1回増えることを述べていない） |  |  |
| 02-798 | 96「ビュー変換の値に触れないため絵の位置と倍率は動かない」 | resizeAndRenderViews はビュー変換の値に触れないため、絵の位置と倍率は動かない | 消す:ソース | `js/main.js` `resizeAndRenderViews`（JSDoc） |  |  |
| 02-799 | 96「キャンバスの左上は、右端の出し入れでは変わらない」 | キャンバスの左上は、右端の出し入れでは変わらない。左のツールバーの出し入れではキャンバスの左上が左のツールバーの幅44pxだけ動き、絵は画面の上で44px左右へ動いて見える | 移す:JSDoc | `js/main.js` `resizeAndRenderViews`（JSDoc は左端・右端が変わることまでで、44px の動きは述べていない） |  |  |
| 02-800 | 96「Phase 13-01から、左のツールバーの出し入れでは」 | 左のツールバーの出し入れでの動きを足した記録 | 消す:経緯 |  |  |  |
| 02-801 | 96「⛶・`Ctrl`+`0`・🎯・`Ctrl`+`+`/`-`・起動時の初期表示は」 | ⛶・Ctrl+0・🎯・Ctrl++/-・起動時の初期表示は canvas.clientWidth / 2 等で、せまくなった領域の中央になる | 消す:ソース | `js/main.js` `resetViewToCenter`・`zoomAtCanvasCenter`（JSDoc） |  |  |
| 02-802 | 96「等のまま、せまくなった領域の中央になる（変更不要）」 | canvas.clientWidth / 2 等のままで変更不要という比較 | 消す:経緯 |  |  |  |
| 02-803 | 97「**右のパネルの列の配線（Phase 13-01。」 | 右のパネルの列の配線の小見出しとその Phase 番号 | 消す:経緯 |  |  |  |
| 02-804 | 97「`// 7.18.`は`SidePanelWiring`の生成と」 | `// 7.18.` は SidePanelWiring の生成と、canvasFileOperations.onChange への relayout の登録だけで、判定・計算を書かず、高さの配分・折りたたみ・境目のドラッグの状態は SidePanelWiring の中だけにあり、規則は core/SidePanelLayoutRules、DOM は palette/SidePanelColumn が持つ | 消す:ソース | `js/main.js` `// 7.18.` コメント・`js/wiring/SidePanelWiring.js` `SidePanelWiring`（クラス先頭のコメント） | 02_main.md:32 |  |
| 02-805 | 97「`main.js`は`SidePanelWiring`の`relayout()`を」 | main.js は SidePanelWiring の relayout() を1か所でしか呼ばず、isDragging() を `// 8.` の KeyboardShortcuts の isDragging の照会へ加える | 消す:ソース | `js/main.js` `canvasFileOperations.onChange(() => sidePanelWiring.relayout())`・`shortcutActions.isDragging`（コード） |  |  |
| 02-806 | 97「`Tab`での隠す/出すでは`relayout()`を呼ばない」 | Tab での隠す/出すでは relayout() を呼ばない（visibility: hidden のため、高さ・折りたたみ・スクロール位置はそのまま残る） | 移す:JSDoc | `js/wiring/SidePanelWiring.js` `SidePanelWiring`（クラス JSDoc。Tab での隠す/出しで relayout を呼ばず状態が残ることは述べていない） |  |  |
| 02-807 | 98「**複合パスの受け渡し（Phase 12-04。」 | 複合パスの受け渡しの小見出しとその Phase 番号 | 消す:経緯 |  |  |  |
| 02-808 | 98「`renderCurrentState`は`canvasManager.render`の引数に」 | renderCurrentState は canvasManager.render の引数に compoundPaths: model.getCompoundPaths() を渡し、描く単位ごとの呼び分けは CanvasManager、描き方は CompoundPathRenderer、中身の集め方は CompoundPathRules が持つ | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc） |  |  |
| 02-809 | 98「を足しただけ」 | compoundPaths を足しただけという記録 | 消す:経緯 |  |  |  |
| 02-810 | 98「`// 4.`の`StyleEyedropper`へ依存」 | StyleEyedropper へ getCompoundPaths: () => model.getCompoundPaths() を渡し、スポイトが複合パスのスタイルを拾う | 消す:ソース | `js/main.js` `new StyleEyedropper(...)`（コード）・`js/edit/StyleEyedropper.js` `StyleEyedropper`（`deps.getCompoundPaths`） |  |  |
| 02-811 | 98「を足した（スポイトが」 | getCompoundPaths を足した記録 | 消す:経緯 |  |  |  |
| 02-812 | 98「`// 7.15.`は`new CompoundPathEditor(」 | `// 7.15.` は new CompoundPathEditor({ model, editRecorder: historyManager }) を itemStateEditor の次に作り、ItemListWiring へ compoundPathEditor として渡し、ボタンの状態・押したときの受理は ItemListWiring が GroupCommandRules の規則で行う | 消す:ソース | `js/main.js` `new CompoundPathEditor(...)`・`new ItemListWiring(...)`（コード）・`js/wiring/ItemListWiring.js` `ItemListWiring`（先頭の責務定義） |  |  |
| 02-813 | 98「`InputTracker`への受け渡しは足していない」 | InputTracker への受け渡しは足していないという記録 | 消す:経緯 |  |  |  |
| 02-814 | 98「当たり判定の`compoundPaths`は」 | 当たり判定の compoundPaths は InputTracker が model.getCompoundPaths() を自分で読む | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（`model.getCompoundPaths()` を第8引数へ渡す箇所のコメント） |  |  |
| 02-815 | 99「**キーボードショートカットのコールバック**：」 | 戻り値の意味は typedef ShortcutActions を正とする | 残す:3章 |  |  |  |
| 02-816 | 99「`setShapeType`は`selectShapeTool`を呼び」 | setShapeType は selectShapeTool を呼び、setMode は selectModeTool を呼ぶ | 消す:ソース | `js/main.js` `shortcutActions.setMode`・`setShapeType`（コード） |  |  |
| 02-817 | 99「`deleteSelection`は`inputTracker.deleteLastLinePointOrSelection()`を呼ぶ」 | deleteSelection は inputTracker.deleteLastLinePointOrSelection() を呼ぶ | 消す:ソース | `js/main.js` `shortcutActions.deleteSelection`（コード） |  |  |
| 02-818 | 99「（Phase 12-01から、線を引いている」 | deleteSelection の振り分けを足した記録 | 消す:経緯 |  |  |  |
| 02-819 | 99「線を引いている途中でなければ頂点の選択では選んだ点の削除へ振り分けられる」 | 線を引いている途中でなければ、頂点の選択では選んだ点の削除へ振り分けられる | 消す:ソース | `js/core/InputTracker.js` `deleteLastLinePointOrSelection` |  |  |
| 02-820 | 99「`KeyboardShortcuts`の対応表は変えていない」 | KeyboardShortcuts の対応表は変えていないという記録 | 消す:経緯 |  |  |  |
| 02-821 | 99「モード自動切替を伴う操作（」 | モード自動切替を伴う操作は、数字キーは selectShapeTool、全選択・貼り付け・同じ位置に貼り付け・選択の反転・スポイトの開始は ensureSelectMode() を経由して applyMode を呼ぶ | 消す:ソース | `js/main.js` `ensureSelectMode`・`selectShapeTool`（JSDoc） |  |  |
| 02-822 | 99「`D`（`resetColors`）は操作モードを切り替えない」 | D（resetColors）は操作モードを切り替えない | 消す:ソース | `js/main.js` `shortcutActions.resetColors` のコメント |  |  |
| 02-823 | 99「`paste`/`pasteInPlace`/`duplicate`はドラッグ中を」 | paste/pasteInPlace はドラッグ中を自ら判定せず、ドラッグ中は KeyboardShortcuts の受理判定で呼ばれないだけ | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`（`paste`・`pasteInPlace`） |  |  |
| 02-824 | 99「メニューの項目（`keyAction`を持つもの）は」 | メニューの項目（keyAction を持つもの）は MenuBarWiring が項目を押せるかを求めた後、runShortcutAction でこれらのコールバックを同じ引数で呼ぶ | 消す:ソース | `js/wiring/MenuBarWiring.js` `MenuBarWiringOptions`（`runShortcutAction`） | 02_main.md:34 |  |
| 02-825 | 99「**一覧の行のドラッグ（Phase 11-03）**：」 | 一覧の行のドラッグの小見出しとその Phase 番号 | 消す:経緯 |  |  |  |
| 02-826 | 99「`isDragging`・`isCancelableDrag`・`cancel`の3つの式は上のとおりで」 | 行のドラッグ中（押下から。閾値以前を含む）は Esc だけが修飾キーを問わず受理され、cancel が行のドラッグを取りやめる | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`（`isCancelableDrag`・`cancel`） | 02_main.md:84 |  |
| 02-827 | 99「（対応表・受理判定の関数は変えていない」 | 対応表・受理判定の関数は変えていないという記録 | 消す:経緯 |  |  |  |
| 02-828 | 100「**開発者向け確認用ウィンドウ**：」 | URLSearchParams(window.location.search).has('dev') が真のときのみ DevPanel を生成し、判定結果をグローバルへ公開しない | 消す:ソース | `js/main.js` `// 9.` コメント（判定結果はグローバルへ公開しない）・`isDevMode`（コード） |  |  |
| 02-829 | 100「`onImport(text)`は読み込み中」 | onImport(text) は読み込み中（canvasLibrary.getState().loading）なら図形一式・履歴に触れず失敗を返す（読み込み完了時の切り替えで復元内容が消されるため） | 消す:ソース | `js/main.js` `new DevPanel(...)` の `onImport` のコメントとコード（`// 9.`） |  |  |
| 02-830 | 100「それ以外は3章5.の順序で入れ替える」 | それ以外は abortOngoingOperation → styleEyedropper.stop → beginEdit → replaceAllShapes → commitEdit の順で入れ替え、復元は1件の編集操作として履歴に記録する | 消す:ソース | `js/main.js` `new DevPanel(...)` の `onImport` のコメントとコード（`// 9.`） |  |  |
| 02-831 | 100「（Phase 11-01から`onExport`は」 | onExport・onImport を DocumentSerializer へ替えた記録 | 消す:経緯 |  |  |  |
| 02-832 | 100「`onExport`は`DocumentSerializer.serializeToString(」 | onExport は DocumentSerializer.serializeToString(model.getItems())、onImport は DocumentSerializer の結果の result.items を model.replaceAllShapes へ渡して入れ子・名前・表示・ロックを保ち、restoredCount は result.shapes.length | 消す:ソース | `js/main.js` `new DevPanel(...)` の `onExport`・`onImport`（コード） |  |  |
| 02-833 | 100「`result.shapes.length`のまま）」 | restoredCount が result.shapes.length のままという比較 | 消す:経緯 |  |  |  |
| 02-834 | 100「（成功時は`abortOngoingOperation()`の直後に」 | 成功時は abortOngoingOperation() の直後に styleEyedropper.stop() を呼んでスポイトの待ち受けもやめ、applyMode は呼ばず操作モードは変えず、失敗時は呼ばない | 消す:ソース | `js/main.js` `new DevPanel(...)` の `onImport` のコメントとコード（`// 9.`） |  |  |
| 02-835 | 100「`DevPanel`はコールバックの例外を捕捉しないため」 | DevPanel はコールバックの例外を捕捉しないため、onImport から例外を漏らさない | 消す:ソース | `js/main.js` `new DevPanel(...)` の `onImport` のコメント（`// 9.`） |  |  |
| 02-836 | 99「`duplicate`はドラッグ中を」 | duplicate もドラッグ中を自ら判定せず、ドラッグ中は KeyboardShortcuts の受理判定で呼ばれないだけ | 移す:JSDoc | `js/core/KeyboardShortcuts.js` `ShortcutActions`（`duplicate`。現状の JSDoc は常に true までで、ドラッグ中の扱いは無い） | 02_main.md:99「`paste`/`pasteInPlace`」 |  |
| 02-837 | 99「がコールバック内で判定するのとは」 | undo/redo はドラッグ中の判定をコールバック内で行い、paste・pasteInPlace・duplicate は行わないという対比 | 移す:JSDoc | `js/core/KeyboardShortcuts.js` `ShortcutActions`（`paste`。undo・redo の JSDoc は「ドラッグ中でなければ常にtrue」までで対比は無い） | 02_main.md:99「`paste`/`pasteInPlace`」 |  |
| 02-838 | 99「ショートカット以外から呼ぶ場合は」 | ボタン等ショートカット以外から paste・pasteInPlace・duplicate を呼ぶ場合は、呼び出し側でドラッグ中の判定が必要 | 移す:JSDoc | `js/core/KeyboardShortcuts.js` `ShortcutActions`（`paste`。呼び出し側の注意は JSDoc に無い） | 02_main.md:99「`paste`/`pasteInPlace`」 |  |
| 02-839 | 100「関数・インスタンスを`window`へ公開しない」 | 関数・インスタンスを window へ公開しない | 消す:ソース | `js/main.js`（コード。`window` への代入・公開は無く、`window` は `location.search` の読み取りと `addEventListener` だけ） | 02_main.md:100「判定結果」 |  |
