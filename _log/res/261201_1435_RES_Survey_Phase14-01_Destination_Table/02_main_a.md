# 行き先の表: `./_doc/arch/02_main.md` 1〜36行

* 元の資料: `./_doc/arch/02_main.md`
* 覆う行: 1〜36行（番号は `02-001` から）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 02-001 | 1 | main.js はアプリのエントリポイントで、インスタンス化・依存の注入・イベントバインドと、既存モジュールのAPIを決められた順に呼ぶ連携を担う（先頭の責務定義には、イベントバインドと呼ぶ順の連携が無い） | 移す:先頭 | `js/main.js` | | |
| 02-002 | 2「**持たないもの**」 | main.js は判定ロジック・作業データの中身の解釈を持たず、持たせる必要が生じたら別モジュールへ分離する | 移す:先頭 | `js/main.js` | | |
| 02-003 | 2「履歴のスナップショットは」 | 履歴のスナップショットは SnapshotAdapter、キャンバス管理は CanvasLibrary、ファイル操作は CanvasFileOperations が持つ | 消す:ソース | `js/main.js` `// 3.5.` コメント・`// 7.6.` コメント | | |
| 02-004 | 2「へ分離済み）。`core/`から」 | 分離済みという記録 | 消す:経緯 | | | |
| 02-005 | 2「`core/`から`io/`をimportしないため」 | core/ から io/ を import しない | 残す:1章 | | | |
| 02-006 | 2「`DocumentSerializer`を使う処理は」 | DocumentSerializer を使う処理は main.js と edit/ が持つ | 消す:ソース | `js/main.js` `// 3.5.` コメント（core/からio/をimportしないため、DocumentSerializerを使う処理はedit/に置く） | | |
| 02-007 | 3「**行数**：1254行（」 | 行数の実測値（件数の記録） | 消す:経緯 | | | |
| 02-008 | 3「メニューバーの配線は」 | メニューバーの配線は `// 8.1.` のブロックで、判定・計算を持たない（生成と注入だけ） | 消す:ソース | `js/main.js` `// 8.1.` コメント（コード） | | |
| 02-009 | 3「1296行はPhase 13-01完了時の値で」 | Phase 13-01〜08-05 までの行数の増減の記録（各Phaseで足した・消した内容） | 消す:経緯 | | | |
| 02-010 | 3「行数の推移は`_log/res/`の各RES」 | 行数の推移は RES と git の履歴が正本という参照 | 消す:経緯 | | | |
| 02-011 | 3「配線ブロックの切り出しはしていない（Phase 07-05での」 | 配線ブロックの切り出しはしていないこと、承認済みの指示、例外2つ | 消す:経緯 | | | |
| 02-012 | 3「配線を追加する場合は配線ブロック」 | 配線を追加する場合は `// 7.6.` の配線ブロックの切り出しを検討するという方針（予定） | 消す:経緯 | | | |
| 02-013 | 3「`// 7.7.`（オプションバーのスタイルのまとまり。約30行）」 | `// 7.7.`・`// 7.8.` を切り出さなかった理由と行数の記録 | 消す:経緯 | | | |
| 02-014 | 4「**主な関数**：`performUndo`」 | main.js の主な関数の一覧（performUndo から zoomAtCanvasCenter まで） | 消す:ソース | `js/main.js` `performUndo`（各関数のJSDoc・コード） | | |
| 02-015 | 4「表示の同期関数（座標・大きさ・グリッド」 | 座標・大きさ・グリッド・表示の切り替え・スナップ・左右のパネルの表示の同期と fitViewToShapes は DisplayWiring が持つ | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring`（先頭の責務定義・`fitView`） | | |
| 02-016 | 4「の非公開メソッドへ移した」 | DisplayWiring へ移したという記録 | 消す:経緯 | | | |
| 02-017 | 5「**配線ブロック**（コメント番号の順に置く）」 | 配線ブロックはコメント番号の順に置く | 消す:ソース | `js/main.js` `// 1.`〜`// 9.` コメント（コード） | | |
| 02-018 | 7 | 配線ブロックの表の見出し行（ブロック・内容） | 消す:ソース | `js/main.js` `// 1.`〜`// 9.` コメント（コード） | | |
| 02-019 | 9 | `// 1.`〜`// 3.` は VectorModel・CanvasManager・ViewTransform の生成で、`// 2.` では RulerRenderer も生成する | 消す:ソース | `js/main.js` `// 2.` コメント（コード） | | |
| 02-020 | 10 | `// 3.2.` は DisplayState の生成（`// 3.` の後・`// 3.5.` の前） | 消す:ソース | `js/main.js` `// 3.2.` コメント（コード） | `02_main.md:48` | |
| 02-021 | 11「`UnitSnapSettings`の生成（スナップの設定。」 | `// 3.3.` は UnitSnapSettings の生成で、InputTracker より前に生成する | 消す:ソース | `js/main.js` `// 3.3.` コメント | `02_main.md:48` | |
| 02-022 | 11「。Phase 07-05）」 | Phase 番号の記録 | 消す:経緯 | | | |
| 02-023 | 12「`TransformInputSettings`の生成（基準点・比率の鍵の持ち主。」 | `// 3.4.` は TransformInputSettings の生成で、保存せず履歴の対象外・アプリ全体で1つ。InputTracker の第7引数が参照するので InputTracker より前に生成する | 消す:ソース | `js/main.js` `// 3.4.` コメント | `02_main.md:49` | |
| 02-024 | 12「。Phase 10-03。流れは」 | Phase 番号の記録 | 消す:経緯 | | | |
| 02-025 | 13 | `// 3.5.` は SnapshotAdapter・HistoryManager の生成と performUndo/performRedo | 消す:ソース | `js/main.js` `// 3.5.` コメント・`performUndo` | `02_main.md:41・42` | |
| 02-026 | 14「`EndpointSnapper`（Phase 12-03」 | `// 4.` の EndpointSnapper は結合する吸い付きと頂点への吸い付き（吸い付くだけ）の照会を担い、InputTracker へそのまま注入する | 消す:ソース | `js/main.js` `// 4.` コメント | `02_main.md:43` | |
| 02-027 | 14「Phase 12-03から、結合する吸い付きに加えて」 | Phase 12-03 から変わったという記録 | 消す:経緯 | | | |
| 02-028 | 14「`StyleEyedropper`・`ShapeExtentReader`（いずれも」 | StyleEyedropper・ShapeExtentReader は InputTracker より前に生成する（生成順の制約） | 消す:ソース | `js/main.js` `// 4.` コメント | `02_main.md:46` | |
| 02-029 | 14「はPhase 10-01で`// 7.10.`から移した」 | ShapeExtentReader の生成を移したという記録 | 消す:経緯 | | | |
| 02-030 | 14「`InputTracker`の生成（第7引数`inputAssist`を含む。」 | InputTracker の生成は第7引数 inputAssist を含む | 消す:ソース | `js/main.js` `// 4.` コメント（コード） | `02_main.md:45` | |
| 02-031 | 14「項目`getUnitSnapStep`・`getSelectionFrameBounds`」 | inputAssist の項目 getUnitSnapStep・getSelectionFrameBounds・getReferencePoint（回転のドラッグの中心にする基準点の照会） | 消す:ソース | `js/main.js` `// 4.` コメント | `02_main.md:45` | |
| 02-032 | 14「（Phase 10-01）・`getReferenceP」 | 項目を足したという記録（Phase 10-01・10-03） | 消す:経緯 | | | |
| 02-033 | 14「`renderCurrentState`（Phase 10-01で」 | renderCurrentState は scaleFrame を resolveDisplayedScaleFrame 経由で渡し、回転のドラッグ中は inputTracker.getRotationDragView() を渡す | 消す:ソース | `js/main.js` `renderCurrentState` | | |
| 02-034 | 14「Phase 10-01で`scaleFrame`も」 | scaleFrame も渡すようにしたという記録 | 消す:経緯 | | | |
| 02-035 | 14「Phase 10-02で`scaleFrame`を」 | scaleFrame を経由にしたという記録 | 消す:経緯 | | | |
| 02-036 | 14「`CanvasCursorTracker`の生成（」 | CanvasCursorTracker の生成は readCtrlModifier を注入する | 消す:ソース | `js/main.js` `// 4.` コメント | `02_main.md:47` | |
| 02-037 | 14「（`readCtrlModifier`を足した）」 | readCtrlModifier を足したという記録 | 消す:経緯 | | | |
| 02-038 | 14「`renderRulers`、再描画の登録」 | renderRulers と、model・viewTransform・displayState の onChange→renderCurrentState、viewTransform・cursorTracker の onChange→renderRulers の登録 | 消す:ソース | `js/main.js` `renderRulers` | | |
| 02-039 | 14「関数`resizeAndRenderViews`（」 | resizeAndRenderViews は canvasManager.resize() → rulerRenderer.resize() → renderCurrentState() → renderRulers() の順で、window の resize へ登録する | 消す:ソース | `js/main.js` `resizeAndRenderViews` | | |
| 02-040 | 14「Phase 11-02で`window`の`resize`の」 | resize のハンドラの中身を取り出したという記録 | 消す:経緯 | | | |
| 02-041 | 15「`WindowManager`の生成（管理対象は」 | `// 5.` は WindowManager の生成で、管理対象は `?dev` の確認用ウィンドウだけ | 消す:ソース | `js/main.js` `// 5.` コメント | | |
| 02-042 | 15「だけ。Phase 13-01）」 | Phase 番号の記録 | 消す:経緯 | | | |
| 02-043 | 16 | `// 6.` はステータスバーの配線（倍率の表示 syncZoomDisplay とリセットのボタン、結合 PathJoiner の生成と performJoin。メニューの「結合」とキー J の共通経路） | 消す:ソース | `js/main.js` `// 6.` コメント・`syncZoomDisplay`・`performJoin` | `02_main.md:53` | |
| 02-044 | 17「`wiring/DisplayWiring`の生成と注入のみ（」 | `// 6.5.` は DisplayWiring の生成と注入のみ（注入の引数は model・viewTransform・displayState・unitSnapSettings・cursorTracker・canvas） | 消す:ソース | `js/main.js` `// 6.5.` コメント（コード） | | |
| 02-045 | 17「購読の登録順が通知の呼ばれる順に効くため位置を動かさない」 | 購読の登録順が通知の呼ばれる順に効くので、`// 6.` の後・`// 7.` の前の位置を動かさない | 消す:ソース | `js/main.js` `// 6.5.` コメント | | |
| 02-046 | 17「直後に`displayState.onChange(resizeAndRenderViews)`を登録する（」 | DisplayWiring が body のクラスを付け外しした後に領域の大きさを読むため、onChange の登録順で後ろに置く。Tab で領域の左端・右端が変わる | 消す:ソース | `js/main.js` `// 6.5.` コメント・`resizeAndRenderViews` | | |
| 02-047 | 17「（Phase 11-02。`DisplayWiring`が」 | Phase 11-02 の記録 | 消す:経緯 | | | |
| 02-048 | 17「Phase 13-01で、🧰の配線をなくした」 | 🧰の配線をなくしたという記録 | 消す:経緯 | | | |
| 02-049 | 17「ステータスバーの座標・大きさ・グリッドの表示、」 | ステータスバーの表示・表示の切り替え・スナップ・左右のパネルの表示のクラスの付け外しの中身は DisplayWiring が持つ | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring`（先頭の責務定義） | | |
| 02-050 | 18「左のツールバー（`ToolPalette`の生成。」 | `// 7.` は左のツールバーの配線（ToolPalette の生成。ルートは #left-toolbar。syncToolPalette・applyMode・ensureSelectMode・applyShapeType・selectModeTool・selectShapeTool・startEyedropper・toolActions・selectTool） | 消す:ソース | `js/main.js` `// 7.` コメント・`syncToolPalette`・`applyMode`・`selectTool`（コード） | `02_main.md:51` | |
| 02-051 | 18「Phase 13-01で`#window-tool-palette`から替えた」 | ルートを替えたという記録 | 消す:経緯 | | | |
| 02-052 | 18「`ToolPalette`の生成の直後で`drawToolIcons()`」 | ToolPalette の生成の直後で drawToolIcons() を呼ぶ（選択・頂点の選択のボタンのアイコンの canvas。起動時に1回だけ） | 消す:ソース | `js/wiring/ToolIconWiring.js` `drawToolIcons`（JSDoc）・`js/main.js` `// 7.`（コード） | | |
| 02-053 | 18「購読の登録は無い。Phase 08-02a）」 | drawToolIcons には購読の登録が無い | 移す:JSDoc | `js/wiring/ToolIconWiring.js` `drawToolIcons` | | |
| 02-054 | 18「Phase 08-02a）を呼ぶ」 | Phase 番号の記録 | 消す:経緯 | | | |
| 02-055 | 19「`ShapeInserter`・`ClipboardController`の生成と」 | `// 7.5.` は ShapeInserter・ClipboardController の生成と performPaste（paste・pasteInPlace の共通の前処理） | 消す:ソース | `js/main.js` `// 7.5.` コメント・`performPaste` | `02_main.md:54` | |
| 02-056 | 19「`ShapeInserter`は`insertsAtTarget: true`で生成する（」 | ShapeInserter は insertsAtTarget: true で生成する | 消す:ソース | `js/main.js` `// 7.5.`（コード）・`js/edit/ShapeInserter.js` `ShapeInserter` | `02_main.md:52` | |
| 02-057 | 19「（Phase 11-03。貼り付け・複製」 | Phase 11-03 の記録 | 消す:経緯 | | | |
| 02-058 | 19「貼り付け・複製・`Alt`＋ドラッグ・インポートが」 | 貼り付け・複製・Alt＋ドラッグ・インポートが描き込む先の場所（行の上・フォルダの中・一番下）へ入る | 消す:ソース | `js/edit/ShapeInserter.js` `ShapeInserter` constructor の `deps.insertsAtTarget` | `02_main.md:52` | |
| 02-059 | 19「Phase 11-04bで描き込む先が3つの形になった」 | 描き込む先が3つの形になったという記録 | 消す:経緯 | | | |
| 02-060 | 19「`ClipboardController`には省ける依存`getCanvasId`」 | ClipboardController には省ける依存 getCanvasId（`() => canvasLibrary.getState().openCanvasId`。自分のコピーの見分け用）を渡す | 消す:ソース | `js/edit/ClipboardController.js` `ClipboardController` constructor の `deps.getCanvasId`・`js/main.js` `// 7.5.` コメント | `02_main.md:54` | |
| 02-061 | 19「見分け用。Phase 11-04b）を渡す」 | Phase 番号の記録 | 消す:経緯 | | | |
| 02-062 | 20「キャンバス管理（`CanvasLibrary`・」 | `// 7.6.` はキャンバス管理（CanvasLibrary・CanvasFileOperations・CanvasPalette（ルートは #canvas-list-panel。行のボタンのロックは isCanvasManageLocked を isManageLocked として注入）と表示同期、キャンバス名の表示、ページ非表示時の確定、beforeunload の確認） | 消す:ソース | `js/main.js` `// 7.6.` コメント・`syncCanvasNameDisplay`（コード） | | |
| 02-063 | 20「Phase 13-01で`PaletteLauncher`と📁の呼び出し口を」 | PaletteLauncher と📁の呼び出し口をなくしたという記録 | 消す:経緯 | | | |
| 02-064 | 21 | `// 7.7.` はオプションバーのスタイルのまとまり（ShapeStyleEditor・OptionBarStyleGroup の生成、syncOptionBarStyleGroup と model.onChange への登録）。まとまりを足すときはこの後にまとまりごとのブロックを足す | 消す:ソース | `js/main.js` `// 7.7.` コメント・`syncOptionBarStyleGroup` | `02_main.md:55・56` | |
| 02-065 | 22「重なり順（キー）配線（`ShapeOrderEditor`・`GroupEditor`（」 | `// 7.8.` は重なり順（キー）配線（ShapeOrderEditor・GroupEditor の生成と performShapeOrder のみ） | 消す:ソース | `js/main.js` `// 7.8.` コメント・`performShapeOrder` | `02_main.md:57・58` | |
| 02-066 | 22「（Phase 11-04a。まとめる」 | Phase 11-04a の記録 | 消す:経緯 | | | |
| 02-067 | 22「Phase 11-03でオプションバーの重なり順のまとまり」 | OptionBarOrderGroup・syncOptionBarOrderGroup をなくしたという記録 | 消す:経緯 | | | |
| 02-068 | 22「`shapeOrderEditor`は`// 7.15.`の`applyRowDrop`」 | shapeOrderEditor は `// 7.15.` の applyRowDrop（moveTo）にも使う | 消す:ソース | `js/main.js` `// 7.15.`（コード） | `02_main.md:29` | |
| 02-069 | 23「微調整（矢印キー）の配線（`NudgeEditor`」 | `// 7.9.` は微調整（矢印キー）の配線（NudgeEditor の生成と注入のみ。判定・計算を持たない。`// 7.8.` の後・`// 8.` の前） | 消す:ソース | `js/main.js` `// 7.9.` コメント | `02_main.md:59` | |
| 02-070 | 23「。Phase 08-03。流れは」 | Phase 番号の記録 | 消す:経緯 | | | |
| 02-071 | 24「オプションバー（位置のまとまり。`PositionInputEditor`」 | `// 7.10.` は位置のまとまりの配線（PositionInputEditor・OptionBarPositionGroup の生成と注入。ShapeExtentReader は `// 4.` の同じインスタンス。syncOptionBarPositionGroup と model.onChange・transformInputSettings.onChange への登録のみ。判定・計算を持たない） | 消す:ソース | `js/main.js` `// 7.10.` コメント・`syncOptionBarPositionGroup` | `02_main.md:60・61` | |
| 02-072 | 24「Phase 10-01で生成を`// 4.`へ移した」 | 生成を移したという記録 | 消す:経緯 | | | |
| 02-073 | 24「Phase 10-03で`PositionInputEditor`の注入に」 | 注入・登録を足したという記録 | 消す:経緯 | | | |
| 02-074 | 24「基準点のボタンを押したとき図形が変わらなくても」 | 基準点のボタンを押したとき図形が変わらなくても位置の欄を基準点の位置に直す | 消す:ソース | `js/main.js` `// 7.10.` コメント | | |
| 02-075 | 24「。Phase 08-04。流れは」 | Phase 番号の記録 | 消す:経緯 | | | |
| 02-076 | 25「オプションバー（整列・分布のまとまり。」 | `// 7.11.` は整列・分布のまとまりの配線（ShapeAlignEditor・OptionBarAlignGroup の生成と注入、performShapeAlign（ドラッグ中は false）、syncOptionBarAlignGroup と model.onChange への登録。そのほかの判定・計算を持たない） | 消す:ソース | `js/main.js` `// 7.11.` コメント・`performShapeAlign` | | |
| 02-077 | 25「Phase 08-05。流れは」 | Phase 番号の記録 | 消す:経緯 | | | |
| 02-078 | 26「オプションバー（角のまとまり。`PathCornerEditor`」 | `// 7.12.` は角のまとまりの配線（PathCornerEditor・OptionBarCornerGroup の生成と注入、performCornerToggle・performSegmentKindSwitch（ドラッグ中は false。後者は applySwitch を受け取り戻り値をそのまま返す）、syncOptionBarCornerGroup と model.onChange への登録。キーは割り当てない） | 消す:ソース | `js/main.js` `// 7.12.` コメント・`performCornerToggle`・`performSegmentKindSwitch` | | |
| 02-079 | 26「Phase 09-02a・09-02b。流れは」 | Phase 番号の記録 | 消す:経緯 | | | |
| 02-080 | 27「オプションバー（大きさのまとまり。」 | `// 7.13.` は大きさのまとまりの配線（TransformInputEditor の注入、OptionBarSizeGroup の生成と注入、syncOptionBarSizeGroup と model.onChange・transformInputSettings.onChange への登録。isDragging() は見ない） | 消す:ソース | `js/main.js` `// 7.13.` コメント・`syncOptionBarSizeGroup` | `02_main.md:62・63` | |
| 02-081 | 27「。Phase 10-03。流れは3章27.）」 | Phase 番号の記録 | 消す:経緯 | | | |
| 02-082 | 28「オプションバー（変形のまとまり。」 | `// 7.14.` は変形のまとまりの配線（performFlip（ドラッグ中は false）、OptionBarTransformGroup の生成と注入、syncOptionBarTransformGroup と model.onChange・transformInputSettings.onChange への登録） | 消す:ソース | `js/main.js` `// 7.14.` コメント・`performFlip`・`syncOptionBarTransformGroup` | `02_main.md:64` | |
| 02-083 | 28「。Phase 10-03。流れは3章27.）」 | Phase 番号の記録 | 消す:経緯 | | | |
| 02-084 | 29「図形の一覧（`ItemRenameEditor`・」 | `// 7.15.` は図形の一覧の配線（ItemRenameEditor・ItemStateEditor・ItemListWiring の生成と注入のみ。ItemListWiring へ渡す依存の一覧。`// 7.14.` の後・`// 8.` の前。起動時の同期は itemListWiring.sync()） | 消す:ソース | `js/main.js` `// 7.15.` コメント（コード） | `02_main.md:65・66・67・68` | |
| 02-085 | 29「（Phase 11-05）と`wiring/ItemListWiring`」 | Phase 11-05 の記録 | 消す:経緯 | | | |
| 02-086 | 29「Phase 11-03で`applyRowOrder`。」 | applyRowOrder から替えたという記録 | 消す:経緯 | | | |
| 02-087 | 29「Phase 11-04a。フォルダを作る」 | Phase 11-04a の記録 | 消す:経緯 | | | |
| 02-088 | 29「`itemStateEditor`（Phase 11-05」 | Phase 11-05 の記録 | 消す:経緯 | | | |
| 02-089 | 29「（Phase 12-04。`itemStateEditor`の次に」 | Phase 12-04 の記録 | 消す:経緯 | | | |
| 02-090 | 29「。Phase 11-02。流れは3章28.」 | Phase 番号の記録 | 消す:経緯 | | | |
| 02-091 | 30「頂点の追加・削除配線（`edit/PathVertexEditor`の」 | `// 7.16.` は頂点の追加・削除配線（PathVertexEditor の生成と注入のみ。判定・計算・操作モードの判定を持たない。InputTracker への受け渡しは `// 4.` の第7引数の3項目） | 消す:ソース | `js/main.js` `// 7.16.` コメント | `02_main.md:45` | |
| 02-092 | 30「メニューの「削除」は`// 8.1.`の配線が」 | メニューの「削除」は MenuBarWiring が inputTracker の canDeleteSelectionOrVertices() と commands.deleteSelectionOrVertices を呼ぶ | 消す:ソース | `js/wiring/MenuBarWiring.js` `MenuBarWiring`（`inputTracker` のJSDoc）・`js/main.js` `// 8.1.`（コード） | | |
| 02-093 | 30「Phase 12-01。流れは」 | Phase 番号の記録 | 消す:経緯 | | | |
| 02-094 | 31「オプションバー（分割のまとまり。」 | `// 7.17.` は分割のまとまりの配線（PathSplitEditor・OptionBarSplitGroup の生成と注入、performPathSplit（ドラッグ中は false、それ以外は applySplit() の結果を返す）、syncOptionBarSplitGroup と model.onChange への登録。キーは割り当てない） | 消す:ソース | `js/main.js` `// 7.17.` コメント・`performPathSplit`・`syncOptionBarSplitGroup` | | |
| 02-095 | 31「Phase 12-02。流れは」 | Phase 番号の記録 | 消す:経緯 | | | |
| 02-096 | 32「右のパネルの列の配線（`wiring/SidePanelWiring`」 | `// 7.18.` は右のパネルの列の配線（SidePanelWiring の生成と注入のみ、canvasFileOperations.onChange への relayout の登録（`// 7.6.` の登録より後なので表示を書いた後に測る）。`// 8.` の isDragging の照会が sidePanelWiring.isDragging() を呼ぶ） | 消す:ソース | `js/main.js` `// 7.18.` コメント・`// 8.` コメント | | |
| 02-097 | 32「Phase 13-01。流れは3章32.」 | Phase 番号の記録 | 消す:経緯 | | | |
| 02-098 | 33「`zoomAtCanvasCenter`の関数宣言、」 | `// 8.` は zoomAtCanvasCenter・performInvertSelection・shortcutActions（KeyboardShortcuts へ渡すコールバックの組。メニューの項目も同じ関数を呼ぶ）の定義と、new AltKeyGuard()（インスタンスを保持しない） | 消す:ソース | `js/main.js` `// 8.` コメント・`zoomAtCanvasCenter`・`performInvertSelection` | | |
| 02-099 | 33「（Phase 10-03。どちらも」 | Phase 10-03 の記録 | 消す:経緯 | | | |
| 02-100 | 33「Phase 11-04aで、`performGroupCommand(run)」 | Phase 11-04a で足したという記録 | 消す:経緯 | | | |
| 02-101 | 33「`performGroupCommand(run)`（キャンバスの」 | performGroupCommand はキャンバスのドラッグ中は実行せず、結果によらず常に true を返す | 消す:ソース | `js/main.js` `performGroupCommand` | | |
| 02-102 | 33「`KeyboardShortcuts`への`group`（」 | KeyboardShortcuts への group・ungroup の2コールバック | 消す:ソース | `js/main.js` `// 8.` コメント（コード） | | |
| 02-103 | 33「の2コールバックを足した」 | 足したという記録 | 消す:経緯 | | | |
| 02-104 | 33「Phase 13-01で、`isDragging`の照会へ」 | 足したという記録 | 消す:経緯 | | | |
| 02-105 | 33「`sidePanelWiring.isDragging()`（右のパネルの列の境目」 | isDragging の照会は右のパネルの列の境目のドラッグを含み、isCancelableDrag には足さない | 消す:ソース | `js/main.js` `// 8.` コメント（コード） | | |
| 02-106 | 33「`toggleFloatWindows`のコールバックは、」 | toggleFloatWindows のコールバックは左のツールバー・右のパネルの列・?dev の確認用ウィンドウをまとめて隠す/出す | 消す:ソース | `js/main.js` `// 8.` コメント | | |
| 02-107 | 33「名前は旧来のfloatWindowsのまま」 | 名前が旧来のままという記録（旧称） | 消す:経緯 | | | |
| 02-108 | 34「メニューバーの配線（`wiring/MenuBarWiring`の」 | `// 8.1.` はメニューバーの配線（MenuBarWiring の生成と注入のみ。判定・計算を持たない） | 消す:ソース | `js/main.js` `// 8.1.` コメント | | |
| 02-109 | 34「項目を押したときに呼ぶのは、キーと同じ」 | 項目を押したときに呼ぶのは、キーと同じ shortcutActions の関数か、commands の9つの関数（createCanvas・openFile・importFile・exportSprite・deleteSelectionOrVertices・splitAtVertices・deleteSegments・toggleCompound・fitView）だけ | 消す:ソース | `js/main.js` `// 8.1.` コメント（コード） | | |
| 02-110 | 34「今のボタンが呼んでいた関数と同じもの」 | 今のボタンが呼んでいた関数と同じという過去との比較 | 消す:経緯 | | | |
| 02-111 | 34「`itemListWiring`・`displayWiring`のインスタンスは」 | itemListWiring・displayWiring のインスタンスは渡さず、複合パスの照会と切り替え・全体を画面に収めるは関数にくるんで渡す | 消す:ソース | `js/main.js` `// 8.1.` コメント | | |
| 02-112 | 34「`shortcutActions`の後・`KeyboardShortcuts`の前に」 | shortcutActions の後・KeyboardShortcuts の前に生成し、直後の KeyboardShortcuts の第2引数（isMenuOpen・closeMenu）へ渡す | 消す:ソース | `js/main.js` `// 8.1.` コメント | | |
| 02-113 | 35 | `// 9.` は `?dev` のときのみ DevPanel | 消す:ソース | `js/main.js` `// 9.` コメント | | |
| 02-114 | 3「のimport2行だけで」 | メニューバーの配線の import が2行という件数の記録 | 消す:経緯 | | | |
