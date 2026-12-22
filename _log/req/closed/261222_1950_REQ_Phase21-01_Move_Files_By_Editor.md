# 作業指示書 REQ: Phase 21-01 : ファイルをエディタごとに移す
* ルール: `./PROJECT_CONSTITUTION.md`
* 開発資料: `./PROJECT_ARCHITECTURE.md`

## 【作業手順（厳守事項）】
本プロンプトは「計画立案」のみを目的とする。**絶対にコードの修正（ファイルの書き換え）を行わないこと。** 計画立案のみに留めること。
1. ルール（`PROJECT_CONSTITUTION.md`）と開発資料（`PROJECT_ARCHITECTURE.md`。入口の地図）を読むこと。そのうえで、開発資料の「ソースの引き方」に従って各ファイルの先頭の責務定義を見て、本REQの【関係する範囲】に当たるファイルを探し、そのソースだけを読む。関係しない層・概念のソースは読まない。挙げた項目の外に関係しそうなものが見つかったときは、読んでよいが、読んだ範囲と理由を作業計画書の懸念事項に書く。
2. 以下の【実装要件】を満たす作業計画を立案し、AIがハルシネーションを起こさない適切なスコープを持つタスクリストを構築すること。開発資料に更新・追加すべき設計や責務の変更がある場合は、作成する作業計画書（RES）内の『関連フォルダと論理クラス』『開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定』項目にリストアップしておくこと。
   * **最初に、【ファイルの分類】を実コードの import で確かめ、合わないファイルがあれば計画書に書くこと**（着手までにファイルが増減していることがあるため）。
   * タスクの分け方は、【要件5】の順（切り離し → 移動 → パスの言及 → 開発資料）に従う。
3. 計画を出力する前に内部で自己監査を行い、ルール・開発資料の責務違反がないか確認して計画を純化すること。（※監査プロセスのテキスト出力は不要）次に当たる計画は直すこと。
   * 画面・操作・保存・書き出しの動きが変わること。
   * 移動のついでに、名前の変更・整形・使われていないコードの削除・ファイルの中身の分割を行うこと。
   * 各タスクの終わりで、`node --test` が全件合格しない、または `node tools/check-rules.js` が通らない分け方。
4. 監査を通過した計画を、作業計画書テンプレート（`./_log/TEMPLATE_RES_ImpretonPlan.md`）に完全に準拠したフォーマットで、作業計画書（`./_log/res/YYMMDD_HHMM_RES_Phase21-01_Move_Files_By_Editor.md`）として新規作成し出力すること。RES冒頭に、参照元REQのファイル名（`261222_1950_REQ_Phase21-01_Move_Files_By_Editor.md`）を必ず記載すること。
5. チャットにて「計画書の作成が完了しました。タスクを実行するための新しいチャットへ移行してください」と報告すること。

## 【関係する範囲】
* 関係する:
  * `js/` の全ファイルの置き場所と import（中身の処理は読まなくてよい。先頭の責務定義と import だけ）。例外は、処理も読む次のファイル：`js/io/FileContentReader.js`・`js/edit/CanvasFileOperations.js`（ファイルの読み取りの所）・`js/wiring/MenuBarWiring.js`・`js/wiring/ItemListRowDrag.js`・`js/main.js`（上の部品の生成と注入の所と、先頭の import）・`js/io/CodeExporter.js` の `DRAW_SOURCE` のコメント。
  * `test/` の全ファイルの置き場所と import。
  * `tools/check-rules.js`（読むだけ。変えない前提）、`tools/check-ozve.js`（import のパスと、コメントのパス）。
  * `js/check/`・`sprite-check.html`（import のパスの直しだけ）、`index.html`・`asset/sprite/CURSORS.md`・`asset/sprite/ICONS.md`（コメント・本文の中のパスの直しだけ）。
  * `PROJECT_ARCHITECTURE.md` の1章（層の地図・`import-rules` の表・表で照らせない向き）、2章・3章のパス。
* 関係しない: 図形・選択・描画・履歴・保存の手順の中身、画面の見た目、`js/main.js` のつなぎの分け方（今回は import の行と、要件2の注入だけを変える）、`README.md`、`_doc/`、OZ Engine。

## 【前提（今の実装）】
* `js/` は261本（`js/main.js` と `js/check/` の3本を含む）、`test/` は387本（2026-12-22）。`js/` の中に、フォルダが違って名前が同じファイルは無い。
* `tools/check-rules.js` は、開発資料の `import-rules` の表を読んで照らす。フォルダの指定は前方一致、`出元だけ:`・`先だけ:` は**そのフォルダの直下**のファイル名。JSDoc の `import('…')` の型参照もフォルダの向きを照らす。表と実際の置き場所は、同じコミットで合っていないと検査が落ちる。
* 下の【ファイルの分類】のとおりに移した写しをリポジトリの外で作り、確かめた結果（2026-12-22、現場設計）：`node --test` は8161件すべて合格。向きに反したのは、共通に入る次の3ファイルだけ。
  * `FileContentReader.js` → `CharacterModuleExporter.js`（実行時の import と型参照）
  * `ItemListRowDrag.js` → `ItemListPanel.js`・`CharacterPartListPanel.js`（型参照だけ）
  * `MenuBarWiring.js` → `InputTracker.js`・`ClipboardController.js`・`PathJoiner.js`・`PathSplitEditor.js`・`PathConvertEditor.js`・`GroupEditor.js`・`ShapeOrderEditor.js`・`TransformInputEditor.js`（型参照だけ。中身も、ベクターエディタのメニューの項目の状態を集める処理を持つ）
* 移動で import の行だけを直したとき、元のファイルとの一致率は最も低いもので約87%で、git は移動として追える。

## 【実装要件】
`js/` のファイルを `js/common/`・`js/vector/`・`js/character/` に移し、依存の向きを検査できるようにする。利用者から見た機能・画面・保存・書き出しは変えない。

*   **要件1: 置き場所と依存の向き**
    *  `js/common/`（2つ以上のエディタが実際に使うもの）・`js/vector/`（ベクターエディタだけ）・`js/character/`（キャラクターエディタだけ）に分ける。各フォルダの中の役割の分け方（`core/`・`edit/`・`io/`・`palette/`・`shapes/`・`wiring/`）と、その責務・間の import の向きは、今のものを引き継ぐ。中身の無いフォルダは作らない。
    *  エディタは `js/common/` だけを使い、エディタどうしは互いに import しない。`js/common/` はどのエディタも import しない（JSDoc の型参照も同じ）。エディタをまたぐ組み立ては `js/main.js` が注入で行う。
    *  分類は【ファイルの分類】のとおり。`js/main.js` と `js/check/` は動かさない。ファイル名は変えない。
*   **要件2: 共通に入る3つのファイルから、エディタの知識を切り離す**（移動の前に、今の置き場所のまま行う）
    *  **ファイルの見分け（`FileContentReader`）**：キャラクターファイルの読み取りを import せず、注入で受ける。
        *  `readFileText` は、スプライトのJSのデータの行が無いテキストを、渡された「ファイルの種類の読み取り」の並びに順に通す形にする。1件は、種類の名前（`'character'`）・警告の文に使う呼び名（「キャラクターファイル」）・テキストを読む関数（今の `CharacterModuleExporter.readModuleText` と同じ `status` を持つ結果を返す）を持つ。
        *  並びは `CanvasFileOperations` が注入で受けて渡し、`main.js` がキャラクターファイルの1件を登録する。省いたときは空（スプライトのJSだけを読む）。
        *  判別の順（スプライトのJSが先）、`'ok'`・`'unsupportedVersion'`・`'notCharacter'` の扱い、返す値の形（`kind`・`result`）、警告の回数と文は、今と同じ。
        *  1件の形の typedef の JSDoc に、種類を足すときの書き足す所を書く（この並びへの登録と、読んだ後の受け口：`CanvasFileOperations`・`CanvasDropImporter`）。
        *  `tools/check-ozve.js` が使う `deserializeFromText` の動きは変えない。
    *  **メニューの配線（`MenuBarWiring`）**：ベクターエディタの項目の状態を集める処理（`itemSource` が無いときの `#collectFacts` と、既定の `MENU_DEFINITIONS`）を、ベクターエディタの側の新しいファイル1つ（`wiring/` に置く。名前は計画で決める）へ移し、`MenuBarWiring` は `itemSource` を必ず受ける形にする。`main.js` は、キャラクターエディタと同じ形で `itemSource` を渡す。項目・押せる/押せない・✓・描き直しのきっかけ（`canvasFileOperations.onChange`）は今と同じ。
    *  **一覧の行のドラッグ（`ItemListRowDrag`）**：パネルの型を、使う4つのメソッド（`setDraggedRows`・`showDropMark`・`getListArea`・`setScrollTop`）だけの typedef にする（コメントだけの変更）。
    *  ここで挙げた3つのほかに切り離しが要るファイルが見つかったら、懸念事項に書いて止める。
*   **要件3: 移動**
    *  `git mv` にあたる形で、`js/` と `test/` を1つのタスク・1つのコミットでまとめて移す。このタスクで変える中身は、import（実行時・JSDoc の型参照・テストの `import(…)` と `new URL('…', import.meta.url)`）のパスと、検査の表だけにする（ほかのコメント・処理は変えず、履歴を追えるようにする）。
        *  一度に移すのは、分けて移すと途中の置き場所のための表をそのつど作ることになり、対応が機械的に決まるため。
        *  移動と書き換えは、分類の一覧を読む使い捨てのスクリプトで行ってよい（リポジトリの外に置き、コミットしない）。行末（CRLF・LF）と文字コードは、ファイルごとに今のまま保つ。
    *  `test/` も同じ分け方にする（`test/common/core/…` など）。`<対象モジュール名>[.<観点>].test.js` は対象モジュールと同じ所、対象のファイルが無い「機能の名前」のテストは【ファイルの分類】のとおり。複数のエディタのファイルを import するテストは、対象モジュールの所に置いたままでよい。`test/check/` は動かさない。
    *  `js/check/`・`tools/check-ozve.js` の import のパスを直す。`tools/check-ozve.js` の置き場所・使い方・出力は変えない。
    *  **検査の表（`PROJECT_ARCHITECTURE.md` の `import-rules` のブロック）は、このタスクで一緒に書き換える**（検査が読む表なので、個別のタスクで開発資料を書き換えない決まりの例外とする。ブロックの外は最終タスクで直す）。案は【検査の表の案】。
*   **要件4: パスの言及を直す**（移動とは別のタスク・別のコミット）
    *  `js/<役割>/…`・`test/<役割>/…` の形で書いたパス（ソースのコメント・`index.html`・`sprite-check.html`・`tools/`・`asset/sprite/CURSORS.md`・`asset/sprite/ICONS.md`）を、新しい置き場所に直す（import の行を除いて `js/` が約24行、`test/` が約35行）。フォルダ全体を指す書き方（`js/palette/ に足す` など）は、どのエディタのフォルダかが分かる形にする。
    *  `core/X` のように役割のフォルダとファイル名だけで書いた略記（約3,000か所）は、直さない（ファイル名がリポジトリの中で1つに決まるため）。略記の読み方は、開発資料の「ソースの引き方」に1行書く。ただし、「`core/` にある」のように置き場所そのものを説明していて、今と合わなくなる文は直す。
    *  書き出したJSの説明のコメントに入る `js/core/OpacityLayerRenderer.js`（`CodeExporter` の `DRAW_SOURCE`）を、新しいパスに直す。変えてよいのはこのコメントのパスだけで、描画のコード・データ・版は変えない。**書き出し済みのファイル（`asset/sprite/tool-select.js`・`asset/sprite/tool-vertex.js`）は書き直さない。**
*   **要件5: タスクの順**
    *  (1) 要件2の切り離し（ファイルごとに分け、テストを直す）→ (2) 要件3の移動 → (3) 要件4のパスの言及 → (4) 固定タスク（開発資料への反映）。
    *  どのタスクの終わりでも、アプリが動き、`node --test` が全件合格し、`node tools/check-rules.js` が通る。
*   **要件6: 検査**
    *  共通からエディタへ、またはエディタから別のエディタへの import を1行書くと、`node tools/check-rules.js` が違反として出す。計画に、4通り（共通→ベクター、共通→キャラクター、ベクター→キャラクター、キャラクター→ベクター）を、リポジトリの外の写しで確かめる作業を入れ、結果をRESに書く。
    *  移動の前後で、テストの件数が減っていないことを件数で確かめる。
*   **要件7: 開発資料（最終タスク）**
    *  層の地図を、`common/`・`vector/`・`character/` と、その中の役割の2段で書き直す（役割の責務の説明は1か所にまとめ、3回書かない）。`js/common/` に入れるのは2つ以上のエディタが実際に使うものだけ、という決まりと、依存の向きを書く。
    *  「表で照らせない、判断の要る向き」「責務の持ち主」「ソースの引き方」のパスを、新しい置き場所に直す。置き場所のほかの中身は変えない。
*   **テストプレイで確かめること**（いつもと同じアドレスで開き、最初に強制再読み込み〔`Ctrl`+`F5`〕をする。保存データはアドレスごとに別のため）
    *  ベクターエディタとキャラクターエディタが今までどおり開き、コンソールにエラーが出ない。
    *  移す前に保存したプロジェクト・キャンバス・キャラクター・下絵・画面の設定（PNGの大きさ・フリーハンドの精度・最後に使ったモード）が、そのまま残っている。
    *  ベクターエディタで、図形を描く・直す・取り消す・JSを開く・書き出す、が今までどおりできる。
    *  キャラクターエディタで、パーツを置く・動かす・アンカーを置く・書き出す・開き直す、が今までどおりできる。ベクターエディタの「開く」でキャラクターファイルを選んでも、今までどおりキャラクターとして開く。ファイルのドロップも同じ。
    *  両方のメニューの全項目が、今までどおり押せる/押せない・✓になり、働く。図形の一覧とパーツの一覧の行を引いて並べ替えられる。
    *  スプライト確認用ページ（`sprite-check.html`）で書き出したJSを確かめられ、`node tools/check-ozve.js <ファイル>` が今までどおり動く。

## 【ファイルの分類】
`js/<役割>/X.js` → `js/<分類>/<役割>/X.js`。名前に `Character` が付かないのにキャラクターだけのものは、`CanvasArtCache`・`CanvasArtRules` の2本。名前に `Character` が付いて共通に入るものは無い。`VectorModel` は、`main.js` がキャラクターエディタの側にも渡していて、共通のキャンバスの一覧（`CanvasLibrary`）が読み書きする相手なので共通に置く。要件2で新しく作るベクターエディタのメニューのファイルは `js/vector/wiring/` に入る。

**`js/common/`（共通。119本）**
* `core/`（66）：AltKeyGuard・CanvasCursorTracker・CanvasInputRules・CanvasManager・ClipGroupRules・CompoundPathRenderer・CompoundPathRules・CursorSceneRules・CursorShapeRules・CursorSpriteImageRules・CursorSpriteRules・DimUnselectedRules・DisplayState・DoublePressRules・DragTracker・DrawUnitRenderer・EditorModeRules・EditorModeState・FileDropRules・FocusKeyYieldRules・FolderRoleRules・GridSpacingRules・GroupCollapseRules・GroupSelectionRules・GroupTreeRules・HistoryManager・InputModes・InsertTargetRules・ItemAttributeRules・ItemListRules・ItemPlaceRules・ItemRowRules・ItemStateRules・ItemTreeRules・KeyboardShortcuts・ListDragRules・ListIconRules・ListScrollRules・ListSelectionRules・MenuBarRules・MenuItemRules・ModeSwapRules・MoveDirectionRules・OpacityLayerRenderer・PointHitRules・ReferencePointRules・RemovalRules・RotationRules・RulerRenderer・RulerTickRules・ScaleHandleRules・SelectionRules・ShapeFactory・ShapeOpacityRules・SidePanelLayoutRules・SpriteIconRules・StatusReadoutRules・UnderlayDragRules・UnderlayToolRules・UnderlayTransferRules・UnitSnapRules・UnitSnapSettings・VectorModel・VertexHandleRules・ViewFitRules・ViewTransform
* `edit/`（12）：CanvasDropImporter・CanvasDropRules・CanvasFileOperations・CanvasLibrary・CanvasNameRules・CanvasTreeRules・CanvasZipExporter・CanvasZipRules・SavedDataEraser・ShapeExtentReader・ShapeOrderRules・UnexportedMarkRules
* `io/`（11）：CanvasStorage・CodeExporter・DocumentFileIO・DocumentSerializer・DrawElementReader・DroppedItemReader・EditorModeStorage・FileContentReader・SpriteSerializer・StrokeTipGeometry・ZipArchive
* `palette/`（6）：CanvasNameConflictDialog・DropReportDialog・FileDropBand・MenuBar・SidePanelColumn・ToolPalette
* `shapes/`（15）：BezierHandle・CurveFitRules・DrawnLinePressRules・Ellipse・EllipseBezier・FillGradient・FreehandRules・Line・Path・PathJoinRules・Rect・ShapeDataValidation・ShapeGeometry・StrokeCapJoin・StrokePosition
* `wiring/`（9）：CursorSpriteWiring・EditorModeWiring・FileDropWiring・ItemListRowDrag・ListIconWiring・MenuBarWiring・SidePanelWiring・SpriteModuleWiring・ToolIconWiring

**`js/vector/`（ベクターエディタ。88本）**
* `core/`（25）：BezierHandleRules・FillToolRules・FreehandToleranceRules・FreehandToleranceSettings・GradientToolRules・GroupCommandRules・InputTracker・ModifierKeyTracker・NudgeTargetRules・OptionBarGroupRules・PenHandleRules・PngExportRules・PointerRefreshScheduler・PressActionRules・SelectionKeepRules・SoloVisibilityRules・SpriteFitRules・ThumbnailRenderer・ThumbnailRules・ToolRules・TransformInputSettings・VertexDragRules・VertexEditRules・VertexTargetRules・WindowManager
* `edit/`（29）：ClipboardController・ColorRules・CompoundPathEditor・EndpointSnapper・FillGradientRules・GroupEditor・ItemRenameEditor・ItemStateEditor・NudgeEditor・OpacityFieldRules・PathConvertEditor・PathJoiner・PathSplitEditor・PathVertexEditor・PositionInputEditor・PositionInputRules・ShapeAlignEditor・ShapeAlignRules・ShapeInserter・ShapeOpacityEditor・ShapeOrderEditor・ShapeStyleEditor・SnapshotAdapter・StyleEyedropper・StylePanelRules・TransformInputEditor・TransformInputRules・UnderlayController・UnderlayRules
* `io/`（4）：FreehandToleranceStorage・PngSizeStorage・SpriteRasterizer・UnderlayStorage
* `palette/`（18）：CanvasPalette・ColorPickerDialog・DevPanel・FillSettingsPanel・ItemListPanel・OptionBarAlignGroup・OptionBarFreehandGroup・OptionBarPositionGroup・OptionBarSizeGroup・OptionBarSplitGroup・OptionBarStyleGroup・OptionBarTransformGroup・OptionBarUnderlayGroup・PngExportDialog・ShapeOpacityField・StrokeSettingsPanel・UnitSnapGroup・ViewToggleGroup
* `shapes/`（6）：AnchorConvertRules・EndpointSnapRules・PathConvertRules・PathSplitRules・PathVertexRules・VertexSnapRules
* `wiring/`（6）：CanvasListRowDrag・ColorPickerWiring・DisplayWiring・ItemListWiring・PngExportWiring・UnderlayWiring

**`js/character/`（キャラクターエディタ。50本）**
* `core/`（23）：CanvasArtCache・CanvasArtRules・CharacterAnchorFieldRules・CharacterAnchorHitRules・CharacterAnchorNameRules・CharacterAnchorRenderer・CharacterAnchorRules・CharacterAnchorSelectTool・CharacterAnchorTool・CharacterAnchorTransformRules・CharacterInputTracker・CharacterMenuItemRules・CharacterPartFieldRules・CharacterPartFieldSettings・CharacterPartListRules・CharacterPartOverlayRenderer・CharacterPartRenderer・CharacterPartRules・CharacterPartSelectRules・CharacterPartSelection・CharacterPartTransformRules・CharacterPartValueRules・CharacterToolRules
* `edit/`（14）：CharacterAnchorEditRules・CharacterAnchorEditor・CharacterCanvasLink・CharacterCanvasRules・CharacterExportMarks・CharacterExportRules・CharacterExporter・CharacterFileOperations・CharacterImporter・CharacterLibrary・CharacterListRules・CharacterMarkRules・CharacterPartEditRules・CharacterPartEditor
* `io/`（3）：CharacterModuleExporter・CharacterSerializer・CharacterStorage
* `palette/`（5）：CharacterAnchorFieldGroup・CharacterCanvasPalette・CharacterPalette・CharacterPartListPanel・CharacterPartTransformGroup
* `wiring/`（5）：CharacterAnchorFieldWiring・CharacterPartDrag・CharacterPartFieldWiring・CharacterPartListWiring・CharacterViewWiring

対象のファイルが無い「機能の名前」のテスト：
* `test/common/`：`core/EditableHit`・`io/SpriteRoundTrip`（4本）・`shapes/OutlineMethods`
* `test/vector/edit/`：`Clipping.items.flow`・`CompoundPath.flow`・`CompoundStyle`・`EditableTargets`（3本）・`FolderDragTargetCopy.flow`・`FolderOpacity.items.flow`・`InsertTarget.flow`・`ShapeOpacity.items.flow`・`ShapeOpacity.rebuild.flow`・`VisibilityAndLock.flow`

## 【検査の表の案】
リポジトリの外の写しで、要件2の3ファイルの分を除いて違反0件になることを確かめた表。要件2の後の実際の import に合わせて、使わなくなった向きは落とす（例：`js/common/wiring/ -> js/common/edit/`）。足りない向きを足すときは、今の表で許していた役割の間の向きの範囲に限る。

```text
js/main.js             -> js/common/core/ js/common/edit/ js/common/io/ js/common/palette/ js/common/wiring/
js/main.js             -> js/vector/core/ js/vector/edit/ js/vector/io/ js/vector/palette/ js/vector/wiring/
js/main.js             -> js/character/core/ js/character/edit/ js/character/io/ js/character/palette/ js/character/wiring/
js/common/edit/        -> js/common/edit/
js/common/edit/        -> js/common/io/      出元だけ: CanvasFileOperations CanvasLibrary ShapeExtentReader
js/common/edit/        -> js/common/core/    (型参照)  出元だけ: CanvasLibrary
js/common/io/          -> js/common/io/ js/common/core/
js/common/core/        -> js/common/core/
js/common/core/        -> js/common/shapes/  出元だけ: ShapeFactory
js/common/core/        -> js/common/shapes/  出元だけ: RotationRules  先だけ: ShapeGeometry
js/common/core/        -> js/common/shapes/  (型参照)  出元だけ: ScaleHandleRules RotationRules  先だけ: ShapeGeometry
js/common/shapes/      -> js/common/shapes/
js/common/wiring/      -> js/common/core/ js/common/edit/ js/common/palette/
js/common/palette/     -> なし
js/vector/edit/        -> js/vector/edit/
js/vector/edit/        -> js/vector/core/    出元だけ: GroupEditor ItemStateEditor NudgeEditor PathSplitEditor PathVertexEditor PositionInputEditor TransformInputEditor
js/vector/edit/        -> js/vector/shapes/  出元だけ: EndpointSnapper PathConvertEditor PathSplitEditor PathVertexEditor
js/vector/edit/        -> js/common/edit/    出元だけ: ShapeOrderEditor
js/vector/edit/        -> js/common/io/      出元だけ: ClipboardController ShapeInserter SnapshotAdapter
js/vector/edit/        -> js/common/core/    出元だけ: ClipboardController CompoundPathEditor GroupEditor ItemRenameEditor ItemStateEditor PathSplitEditor PositionInputEditor PositionInputRules ShapeOrderEditor ShapeStyleEditor SnapshotAdapter StyleEyedropper TransformInputEditor TransformInputRules
js/vector/edit/        -> js/common/shapes/  出元だけ: PathJoiner EndpointSnapper
js/vector/edit/        -> js/vector/io/      (型参照)  出元だけ: UnderlayRules
js/vector/io/          -> js/vector/core/
js/vector/core/        -> js/vector/core/ js/common/core/
js/vector/shapes/      -> js/vector/shapes/ js/common/shapes/
js/vector/wiring/      -> js/vector/core/ js/vector/edit/ js/vector/palette/ js/common/core/ js/common/edit/
js/vector/wiring/      -> js/common/wiring/  出元だけ: ItemListWiring  先だけ: ItemListRowDrag
js/vector/palette/     -> なし
js/character/edit/     -> js/character/edit/ js/common/edit/
js/character/edit/     -> js/character/io/   (型参照)  出元だけ: CharacterPartEditRules
js/character/io/       -> js/character/core/
js/character/core/     -> js/character/core/ js/common/core/
js/character/wiring/   -> js/character/core/ js/character/palette/ js/common/core/ js/common/palette/
js/character/wiring/   -> js/character/edit/ (型参照)  出元だけ: CharacterPartListWiring CharacterViewWiring
js/character/wiring/   -> js/common/wiring/  (型参照)  出元だけ: CharacterPartListWiring  先だけ: ItemListRowDrag
js/character/palette/  -> なし
js/check/              -> js/check/
js/check/              -> js/common/io/      先だけ: SpriteSerializer
asset/sprite/          -> なし
test/                  -> js/ node:
tools/                 -> node:
tools/                 -> js/common/io/      出元だけ: check-ozve  先だけ: FileContentReader
```

## 【今回やらないこと】
* `js/main.js` のつなぎ（生成・購読の登録）をエディタごとのファイルに分けること（次の作業で行う。今回の `main.js` の変更は import のパスと、要件2の注入だけ）。
* 新しいエディタを足す手順の資料、`README.md` の構成図、OZ Engine とリポジトリの外のスキルへの知らせ（後の作業で行う）。
* サウンド・アニメーションなど、次のエディタのための空のフォルダ・仕組み。
* 大きいファイルの中身の分割、使われていないコード・同じ式の写しの片付け。見つけた不具合・掃除の候補は直さず、懸念事項に書く。
* 機能・画面・ショートカット・保存の形と名前・書き出しの形と版の変更。
* `tools/check-ozve.js` の名前と置き場所の変更、`index.html` の分割、`asset/` の置き場所の変更、スプライト確認用ページの作り直し。

## 【計画書に必ず含めるべきタスクごとの作業】
AIが作成する計画書（RES）のタスクリストには、個別の実装タスクの後に、以下の作業を必ず含めること。
*   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
*   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
*   開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する（例外は、移動のタスクの `import-rules` のブロックだけ）。

## 【計画書に必ず含めるべき固定タスク】
AIが作成する計画書（RES）のタスクリストには、全実装タスクの後に、以下のタスクを必ず含めること。
*   各タスクで記録した『開発資料の更新予定』を確認し、開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する（【要件7】）。反映は資料冒頭の記載基準に従い、今の形だけを書く（ファイルの責務・決まり・手順はソースのコメントに書き、Phaseの番号・経緯は書かない）。
    *   ※ 実装AIによる開発資料の書き換えは、本ワークフローにおいて原則禁止であるが、**この最終タスクと、移動のタスクの `import-rules` のブロックだけを明示的な例外とする**。それ以外の個別の実装タスク内で資料を書き換えてはならない。

## 【計画立案時の絶対遵守ルール (Constraints)】
*   **機能を変えない** : 行うのは、ファイルの移動、import の書き直し、要件2の切り離し、パスの言及の直しだけ。
*   **タスクごとの監査のあり／なし** : 各タスクに「監査: あり／なし」を付ける（RES テンプレートのタスクの欄）。要件2の切り離しと、要件3の移動は「あり」。移動のタスクの監査で見るのは、差分が移動と import のパスと表だけであること（`git diff -M` で、中身の変わった行が import 以外に無いこと）。
*   **責務の持ち主を守る** : 開発資料の「責務の持ち主」に挙げた概念の持ち主のファイルは、置き場所だけが変わり、持ち主であることは変わらない。
*   **ソースのコメント** : REQ・RES・Phaseの番号と、「移した」「以前は」のような経緯をソースに書かない。
*   **テストのためにソースを変えない** : `export` の追加・private の公開・処理の切り出しを、テストのためだけに行わない。要件2で注入に変わる分のテストは、注入する形に直す（確かめる内容は減らさない）。
*   **アーキテクチャの維持** : 外部フレームワーク・外部ライブラリ・ビルドツールを導入しない Vanilla JS の原則を維持すること。
