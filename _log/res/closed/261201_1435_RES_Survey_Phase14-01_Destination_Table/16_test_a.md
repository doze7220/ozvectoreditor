# 16_test_a 行き先の表

元の資料: `./_doc/arch/16_test.md`
覆う行の範囲: 1〜68行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 16-001 | 1「*   **test/**：自動テスト」 | test/ はプロジェクトの自動テストを置くフォルダ。依存は test/ → js/ の一方向。 | 残す:1章 |  |  |  |
| 16-002 | 1「Node.jsの`node:test`」 | テストは node:test・node:assert/strict のみで書き、ルートで node --test により実行する。 | 残す:3章 |  | 16_test.md:6 |  |
| 16-003 | 1「`index.html`・`js/`は`test/`を参照しない」 | `index.html`・`js/` は `test/` を参照しない（依存は test/ → js/ の一方向）。 | 残す:1章 |  |  |  |
| 16-004 | 2「**実行方法**」 | ルートで node --test（引数なし）で実行し、結果は tests・pass・fail の件数で見て fail 0 を確かめる。Node.js はテストの実行にのみ使う。 | 残す:3章 |  |  |  |
| 16-005 | 2「確認したNode.jsの版はv24.15.0」 | 確認した Node.js の版は v24.15.0。 | 残す:3章 |  |  |  |
| 16-006 | 2「`package.json`は作らない」 | package.json は作らず、ES モジュールとして読み込まれる。古い Node.js で動かないときは Node.js の版を上げる。 | 残す:3章 |  |  |  |
| 16-007 | 3 | テストの置き場所と命名（test/<js/からの相対フォルダ>/<対象モジュール名>[.<観点>].test.js）。test/ 以下の .js は全部実行されるので補助モジュール・テスト以外の .js・test.js 等の名前のファイルを置かない。 | 残す:3章 |  | 16_test.md:6 |  |
| 16-008 | 4 | 見出し「書き方の決まり」（下の箇条への導入）。 | 保留 | 資料の構成についての行で、見出しの下の箇条は 3章に残るが、見出し自体が書き直した資料の冒頭の記載基準に当たるか決められない（16-036 と同じ扱い） |  |  |
| 16-009 | 5 | テストファイルの先頭行に単一責務の JSDoc（3行以内）、補助関数にも JSDoc（@param・@returns）を書く。 | 残す:3章 |  |  |  |
| 16-010 | 6「`node:test`・`node:assert/strict`のみ使う」 | node:test・node:assert/strict のみ使い、外部ライブラリ・DOM の模擬ライブラリを使わない。テスト以外の .js を test/ に作らない。 | 残す:3章 |  | 16_test.md:1・3 |  |
| 16-011 | 6「例外は`test/io/CodeExporter.assembly.test.js`のみ」 | CodeExporter.assembly.test.js は一時フォルダの JS を import するため node:fs・node:os・node:path・node:url を使い、一時フォルダを OS の一時フォルダに作りテスト終了時に必ず削除する。 | 消す:ソース | `test/io/CodeExporter.assembly.test.js` import・`t.after`の`rmSync`（コード） |  |  |
| 16-012 | 7 | 対象は相対パスで import し、公開 API のみを通す。テストのためにソースへ export 追加・private 公開・処理の切り出しをしない。 | 残す:3章 |  |  |  |
| 16-013 | 8「`globalThis`・`window`へ代入しない」 | globalThis・window へ代入しないのが原則。 | 残す:3章 |  |  |  |
| 16-014 | 8「例外は`test/core/KeyboardShortcuts.keydown」 | 5ファイルは仮の document 等を globalThis へ before で置き after で必ず元の記述子に戻す（MenuItemRules は表示するキーと対応表の突き合わせの describe だけが置く）。 | 消す:ソース | `test/core/KeyboardShortcuts.keydown.test.js`・`test/core/KeyboardShortcuts.group.test.js`・`test/core/KeyboardShortcuts.menu.test.js`・`test/core/MenuItemRules.test.js`・`test/palette/CanvasPalette.test.js` 先頭のコメント（globalThisへ置き、afterで元に戻す） |  |  |
| 16-015 | 8「`CanvasPalette.test.js`は`render`のために」 | CanvasPalette.test.js は render のために globalThis.document だけを describe ごとに置き、window・DOM の型には触れない。既定の document の中身と、行を作る describe の createElement・createDocumentFragment。 | 消す:ソース | `test/palette/CanvasPalette.test.js` 先頭のコメント・仮の値を置く補助関数の JSDoc・各`describe`（コード） |  |  |
| 16-016 | 8「`node --test`はファイルごとに別のプロセスで動く」 | node --test はファイルごとに別のプロセスで動くため、globalThis への仮の値は他のテストに影響しない。 | 残す:3章 |  |  |  |
| 16-017 | 8「`test/io/CodeExporter.test.js`の`globalThis`」 | CodeExporter.test.js の globalThis は、悪意のある文字列が globalThis.__pwned を作らないことを読んで確かめるだけで代入せず、例外ではない。 | 消す:ソース | `test/io/CodeExporter.test.js` 先頭のコメント・特殊文字のテスト（コード） |  |  |
| 16-018 | 9 | console.warn は各テストで t.mock.method(console, 'warn', () => {}) により抑止する（テスト終了時に自動で戻る）。 | 残す:3章 |  |  |  |
| 16-019 | 10「注入される依存はテストファイル内の素のオブジェクト」 | 注入される依存はテストファイル内の素のオブジェクトの偽物で置き換える。 | 残す:3章 |  |  |  |
| 16-020 | 10「例外（実物の`VectorModel`等を組み合わせる」 | 実物の VectorModel 等を組み合わせる test/edit/ のテストなどは、上の原則の例外である。 | 残す:3章 |  |  |  |
| 16-021 | 10「Phase 11-05でさらに」 | Phase 11-05 で追加されたテストファイルの記録と、「下の Phase 11-05 の新設・追加分」への参照。 | 消す:経緯 |  |  |  |
| 16-022 | 10「`ItemStateEditor.test.js`・`EditableTargets.move」 | 実物の VectorModel を組み合わせる test/edit/ の ItemStateEditor・EditableTargets.*・EndpointSnapper.itemStates・VisibilityAndLock.flow と、test/core/ の EditableHit・PointHitRules.compound・SelectionRules・VertexDragRules も実物の VectorModel と規則の関数を組み合わせる。 | 消す:ソース | `test/edit/ItemStateEditor.test.js`・`test/edit/EditableTargets.move.test.js`・`test/edit/EditableTargets.removal.test.js`・`test/edit/EditableTargets.style.test.js`・`test/edit/EndpointSnapper.itemStates.test.js`・`test/edit/VisibilityAndLock.flow.test.js`・`test/core/EditableHit.test.js`・`test/core/PointHitRules.compound.test.js`・`test/core/SelectionRules.test.js`・`test/core/VertexDragRules.test.js` 先頭のコメント |  |  |
| 16-023 | 10「計55ファイル（数え方」 | 実物の VectorModel を組み合わせるテストの計ファイル数と数え方（test/edit/*.test.js の51ファイルと test/core/ の4ファイル。VectorModel.*.test.js は数えない）の記録。 | 消す:経緯 |  |  | 相違 |
| 16-024 | 10「まずPhase 11-03より前の12ファイル」 | Phase 11-03 より前の12ファイルという件数・Phase の区分。 | 消す:経緯 |  |  |  |
| 16-025 | 10「`PathCornerEditor.segmentSwitch`（実物の」 | PathCornerEditor.segmentSwitch・PathCornerEditor・ClipboardController・StyleEyedropper・ShapeExtentReader・ShapeAlignEditor・PositionInputEditor の各テストの実物と偽物の組み合わせ方。 | 消す:ソース | `test/edit/PathCornerEditor.segmentSwitch.test.js`・`test/edit/PathCornerEditor.test.js`・`test/edit/ClipboardController.test.js`・`test/edit/StyleEyedropper.test.js`・`test/edit/ShapeExtentReader.test.js`・`test/edit/ShapeAlignEditor.test.js`・`test/edit/PositionInputEditor.test.js` 先頭のコメント |  |  |
| 16-026 | 10「Phase 09-02b）、下の`PathJoiner`」 | PathCornerEditor.segmentSwitch・PathCornerEditor に付いた Phase 09-02a・09-02b の記録。 | 消す:経緯 |  |  |  |
| 16-027 | 10「Phase 11-03でさらに、`test/edit/ShapeInserter」 | Phase 11-03 でテストが加わったという記録。 | 消す:経緯 |  |  |  |
| 16-028 | 10「`test/edit/ShapeInserter.insertTarget.test.js`（実物の」 | ShapeInserter.insertTarget・EndpointSnapper.insertTarget・InsertTarget.flow の各テストが組み合わせる実物（VectorModel・SnapshotAdapter・HistoryManager・ShapeInserter・ClipboardController・PathJoiner・PathCornerEditor・ShapeOrderEditor・CanvasLibrary の偽の保存先・シリアライザ）。 | 消す:ソース | `test/edit/ShapeInserter.insertTarget.test.js`・`test/edit/EndpointSnapper.insertTarget.test.js`・`test/edit/InsertTarget.flow.test.js` 先頭のコメント・`InsertTarget.flow.test.js` の偽の保存先・シリアライザ（コード） |  |  |
| 16-029 | 10「`test/edit/PathJoiner.test.js`と`test/edit/EndpointSnapper.test.js`の組み合わせのケース」 | PathJoiner.test.js と EndpointSnapper.test.js が、偽の依存での手順に加えて実物の VectorModel・SnapshotAdapter・HistoryManager を組み合わせ Undo/Redo の往復を確かめること（EndpointSnapper.test.js は PathJoiner を import しない）。 | 消す:ソース | `test/edit/PathJoiner.test.js`・`test/edit/EndpointSnapper.test.js` 先頭のコメント・import（コード） |  |  |
| 16-030 | 10「同じく例外として`test/edit/ShapeStyleEditor.test.js`は」 | ShapeStyleEditor.test.js は実物の VectorModel・SnapshotAdapter・HistoryManager・ShapeStyleEditor を組み合わせ、表示の同期を model.onChange で main.js と同じ呼び方にする。 | 消す:ソース | `test/edit/ShapeStyleEditor.test.js` 先頭のコメント |  |  |
| 16-031 | 10「例外としてさらに`test/edit/ShapeOrderEditor.test.js`は」 | ShapeOrderEditor.test.js は実物の VectorModel・SnapshotAdapter・HistoryManager・ShapeOrderEditor を組み合わせ、保存の往復に DocumentSerializer・SpriteSerializer も使う。 | 消す:ソース | `test/edit/ShapeOrderEditor.test.js` 先頭のコメント |  |  |
| 16-032 | 10「同じく`test/edit/NudgeEditor.test.js`は」 | NudgeEditor.test.js は実物の VectorModel と図形クラス（Rect・Line）を使い、選択・移動・通知の回数を実物で確かめる。 | 消す:ソース | `test/edit/NudgeEditor.test.js` 先頭のコメント |  |  |
| 16-033 | 10「`editRecorder`・`getMode`は素のオブジェクトの偽物」 | NudgeEditor.test.js の editRecorder・getMode は素のオブジェクトの偽物で、実物の HistoryManager・SnapshotAdapter は組み合わせない。 | 消す:ソース | `test/edit/NudgeEditor.test.js` 先頭のコメント（偽のeditRecorder・getMode） |  |  |
| 16-034 | 10「（畳みの検証は`test/core/HistoryManager.test.js」 | 畳みの検証は HistoryManager.test.js、取り消し1件の結合は発注者のテストプレイで確かめるという確認の状況の記録。 | 消す:経緯 |  |  |  |
| 16-035 | 11 | 図形の id は VectorModel を使わず、公開プロパティ id へ文字列を直接代入して設定する。 | 残す:3章 |  |  |  |
| 16-036 | 12 | 見出し「既存のテストファイルと検証範囲」（下の箇条への導入）。 | 保留 | 資料の構成についての行で、見出しの下の箇条が全てソースへ移る・消えるため、見出し自体が書き直した資料の冒頭の記載基準に当たるか決められない（16-008 と同じ扱い） |  |  |
| 16-037 | 13 | ShapeOrderRules の検証範囲（4操作×選択の各場合、規則の例、相対順の保持、canReorderSelected との一致、非破壊、未知の操作の Error、ShapeOrderOperation の値と凍結）。 | 消す:ソース | `test/edit/ShapeOrderRules.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-038 | 14「`test/edit/ShapeOrderEditor.test.js`：偽物の依存での手順」 | ShapeOrderEditor.test.js の検証範囲（偽の依存での手順、実物の組み合わせでの4操作の履歴1件・Undo/Redo・選択集合、保存の往復）。 | 消す:ソース | `test/edit/ShapeOrderEditor.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-039 | 14「Phase 11-03で`getAvailability`のテスト1件を消し」 | Phase 11-03・11-04a・11-04b でテストの件数・偽の依存が変わったという記録と、各 Phase の項への参照。 | 消す:経緯 |  |  |  |
| 16-040 | 15「`test/shapes/Line.test.js`・`Curve.test.js`」 | Line・Curve・Rect・Ellipse のテストの検証範囲（drawOutline、hitTest・intersectsRect、isFillable、hitTestFill、偽の ctx の描画命令、fromJSON のエラー文の全文と検査の順序、toJSON/toDrawElement のキー順）。 | 消す:ソース | `test/shapes/Line.test.js`・`test/shapes/Curve.test.js`・`test/shapes/Rect.test.js`・`test/shapes/Ellipse.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-041 | 15「（Phase 07-03。下の「Phase 07-03の新設・追加分」）」 | drawOutline のテストが Phase 07-03 で入ったという記録と、07-03 の項への参照。 | 消す:経緯 |  |  |  |
| 16-042 | 15「共通モジュールの関数そのもののテストは」 | 共通モジュール ShapeGeometry の関数のうち直接テストするのは isPointInPolygonNonzero・cubicBezierPoint・computeSmoothSegmentControls だけで、他の関数は図形クラスのテストを通して確かめるという記述。実際には applyAffineTransformToPoint と isPointInPolygonEvenOdd も ShapeGeometry の別のテストで直接確かめている。 | 消す:ソース | `test/shapes/ShapeGeometry.test.js`・`test/shapes/ShapeGeometry.evenodd.test.js` 先頭のコメント |  | 相違 |
| 16-043 | 15「後の2つはPhase 09-01aの追加」 | cubicBezierPoint・computeSmoothSegmentControls のテストが Phase 09-01a の追加であるという記録。 | 消す:経緯 |  |  |  |
| 16-044 | 15「他の関数（`ShapeGeometry`の既存の関数」 | `ShapeGeometry` の既存の関数・ShapeDataValidation には直接のテストが無く図形クラスのテストを通して確かめているという現状の記録。 | 消す:経緯 |  |  |  |
| 16-045 | 16「`test/shapes/Path.test.js`：」 | Path.test.js の検証範囲（hitTest、頂点のハンドル、fromJSON のエラー文、toJSON・fromJSON・toDrawElement、描画命令、isFillable・hitTestFill、fillColor・strokeColor: null・strokeWidth のキーなし→2）。 | 消す:ソース | `test/shapes/Path.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-046 | 16「`drawOutline`（Phase 07-03）」 | Path の drawOutline のテストが Phase 07-03 で入ったという記録。 | 消す:経緯 |  |  |  |
| 16-047 | 17「`test/shapes/ShapeGeometry.test.js`：」 | ShapeGeometry.test.js の検証範囲（isPointInPolygonNonzero の凸・凹・境界・五芒星・巻き数0・頂点0〜2個・面積0・頂点の向き・非破壊）。 | 消す:ソース | `test/shapes/ShapeGeometry.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-048 | 17「既存の関数のテストは足さない」 | 既存の関数のテストは足さず、Phase 09-01a で cubicBezierPoint・computeSmoothSegmentControls を追加したという記録。 | 消す:経緯 |  |  |  |
| 16-049 | 18「`test/core/PointHitRules.test.js`：」 | PointHitRules.test.js の検証範囲（ハンドル・本体・空白・見えない図形の当たり分類、図形配列の非破壊、図形は実物の図形クラス、isSelected は Set による素の関数）。 | 消す:ソース | `test/core/PointHitRules.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-050 | 18「Phase 07-03で第6引数`includeFill`の6件を追加」 | includeFill の6件・Interrupt の9件を追加したという記録と、下の項への参照。 | 消す:経緯 |  |  |  |
| 16-051 | 19「`test/shapes/PathJoinRules.test.js`：」 | PathJoinRules.test.js の検証範囲（受理条件、閉じる、2本の結合、planJoin、往復と独立性）。 | 消す:ソース | `test/shapes/PathJoinRules.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-052 | 19「（Phase 09-01aで曲線のパスの規則を追加」 | Phase 09-01a・09-01b で曲線のパスが対象になったという記録と、下の項への参照。 | 消す:経緯 |  |  |  |
| 16-053 | 19「`buildJoinedPathAt`・`buildExtendedPath`」 | buildJoinedPathAt・buildExtendedPath・canCloseByMergingEnds・planDrawnLineJoin・planEndpointDragJoin のテスト。 | 消す:ソース | `test/shapes/PathJoinRules.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-054 | 19「Phase 05-04の追加分：」 | Phase 05-04 の追加分という記録。 | 消す:経緯 |  |  |  |
| 16-055 | 20「`test/shapes/EndpointSnapRules.test.js`：」 | EndpointSnapRules.test.js の検証範囲（定数、isSnapDrawShapeType、resolveEndpointHandle、対象（曲線のパス・曲線の始点・終点・弧の左端・右端を含み、制御点・弧の中心と頂上・円は含まない）、距離の境界、候補の選び方、dragged の除外、図形0個、非破壊）。 | 消す:ソース | `test/shapes/EndpointSnapRules.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-056 | 20「曲線のパス＝Phase 09-01b」 | 曲線のパス・曲線の始点終点・弧の端が対象になった Phase（09-01b・09-03a・09-03b）の記録。 | 消す:経緯 |  |  |  |
| 16-057 | 21 | VectorModel.snapPoint.test.js の検証範囲（吸い付きの表示の点の初期値・設定と通知・同座標は通知なし・コピーを返す・消去・replaceAllShapes で消える・他の状態に触れない）。 | 消す:ソース | `test/core/VectorModel.snapPoint.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-058 | 22 | VectorModel.style.test.js の検証範囲（直前に使った値、新しく描いた図形への適用、updateShapeStyles）。 | 消す:ソース | `test/core/VectorModel.style.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-059 | 23 | StylePanelRules.test.js の検証範囲（buildStylePanelView・toColorInputValue・parseStrokeWidthInput・nextEnabledOnToggle。図形は実物の図形クラス）。 | 消す:ソース | `test/edit/StylePanelRules.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-060 | 24 | ShapeStyleEditor.test.js の検証範囲（実物を組み合わせた一括反映・履歴1件・ピッカー操作中の扱い・切り替えのメソッド）。 | 消す:ソース | `test/edit/ShapeStyleEditor.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-061 | 25「`test/edit/EndpointSnapper.test.js`：偽物」 | EndpointSnapper.test.js の検証範囲（偽の model・editRecorder での手順と、実物を組み合わせた手順の Undo/Redo・何も起きない場合）。 | 消す:ソース | `test/edit/EndpointSnapper.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-062 | 25「redoと履歴1件は確かめていない」 | 閉じる操作のうちハンドルのドラッグで閉じる場合は redo と履歴1件を確かめていないという現状の記録。 | 消す:経緯 |  |  |  |
| 16-063 | 26 | VectorModel.replaceShape.test.js の検証範囲（差し替え・keepId・removeIds・選択集合・ホバー・通知・targetId 不在、select: false）。 | 消す:ソース | `test/core/VectorModel.replaceShape.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-064 | 27 | PathJoiner.test.js の検証範囲（canJoin・join、呼び出し順、許容距離の換算、選択されていない図形は対象外、実物の Undo/Redo の往復）。 | 消す:ソース | `test/edit/PathJoiner.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-065 | 28「`test/core/ToolRules.test.js`：`TOOL_IDS`」 | ToolRules.test.js の検証範囲（TOOL_IDS の凍結・並び・重複なし、resolveActiveTool、全組み合わせで1回、未知は null）。 | 消す:ソース | `test/core/ToolRules.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-066 | 28「（Phase 07-04で`'eyedropper'`が」 | TOOL_IDS の要素が Phase 07-04・08-02a で加わったという記録と、下の項への参照。 | 消す:経緯 |  |  |  |
| 16-067 | 29「`test/core/ShapeFactory.test.js`：」 | ShapeFactory.test.js の検証範囲（SHAPE_TYPES、create、fromJSON）。 | 消す:ソース | `test/core/ShapeFactory.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-068 | 29「`SHAPE_TYPES`（5種・従来の並び」 | SHAPE_TYPES の並びが従来と同じという過去との比較。 | 消す:経緯 |  |  |  |
| 16-069 | 29「Phase 09-01a）」 | create(curve) が Phase 09-01a の追加であるという記録。 | 消す:経緯 |  |  |  |
| 16-070 | 29「従来のエラー文」 | fromJSON のエラー文が従来と同じという過去との比較。 | 消す:経緯 |  |  |  |
| 16-071 | 30 | DocumentSerializer.roundtrip.test.js の検証範囲（5種の図形とパスがオブジェクト層・文字列層の往復で元に戻る、版は5、独立性）。 | 消す:ソース | `test/io/DocumentSerializer.roundtrip.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-072 | 31 | DocumentSerializer.errors.test.js の検証範囲（デシリアライズの契約：全体の読み込み失敗・版の範囲・図形単位のスキップ・非破壊）。 | 消す:ソース | `test/io/DocumentSerializer.errors.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-073 | 32 | DocumentSerializer.migration.test.js の検証範囲（版1→2の移行ほか）。 | 消す:ソース | `test/io/DocumentSerializer.migration.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-074 | 33「`test/io/SpriteSerializer.test.js`：」 | SpriteSerializer.test.js の検証範囲（描画要素・外枠・図形0個・source・stringify・checkFormat・独立性・未知の kind は throw）。現行の書き出し形式は版5。 | 消す:ソース | `test/io/SpriteSerializer.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-075 | 33「版4はPhase 10-02」 | 書き出し形式の版が Phase 12-04（版5）・Phase 10-02（版4）で上がったという記録。 | 消す:経緯 |  |  |  |
| 16-076 | 33「Phase 07-03で`computeShapesBounds`の3件を追加」 | computeShapesBounds の3件を Phase 07-03 で追加したという記録。 | 消す:経緯 |  |  |  |
| 16-077 | 33「＝Phase 11-06a）」 | 描画要素に id のキーが無いのは Phase 11-06a からという記録。 | 消す:経緯 |  |  |  |
| 16-078 | 33「Interrupt `261129_1347`。Phase 11-06aから前は」 | キーの並びに source が加わった経緯（Interrupt と Phase 11-06a）の記録。 | 消す:経緯 |  |  |  |
| 16-079 | 34「`test/io/CodeExporter.test.js`：スプライトJS」 | CodeExporter.test.js の検証範囲（動的 import、既定の export のみ、import 文なし、読む側の規則、restore を呼ぶこと、this を使わない、図形0個、特殊文字、extractSpriteDataText）。 | 消す:ソース | `test/io/CodeExporter.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-080 | 34「**エディタの描画との一致**」 | エディタの描画との一致は、描画命令を記録する偽の ctx で各図形の draw の記録と書き出した draw の記録を deepStrictEqual で比べる。命令の並びと引数の一致の確認であり、ピクセルの一致ではない。 | 移す:先頭 | `test/io/CodeExporter.test.js` |  |  |
| 16-081 | 35 | CodeExporter.assembly.test.js の検証範囲（組み立て用の JS が現在の書き出しの形のまま動く、一時フォルダへ書いて動的 import、描画命令の記録、終了時に削除）。 | 消す:ソース | `test/io/CodeExporter.assembly.test.js` 先頭のコメント・テストの記述（コード） | 16_test.md:6 |  |
| 16-082 | 36「`test/io/FileContentReader.test.js`：」 | FileContentReader.test.js の検証範囲（deserializeFromText：書き出した JS・CRLF の JS・版1/2 の JS・作業データファイル・読み込み不可の各場合と警告1回・JS を実行しないこと。withSource は各テストファイル内の補助関数）。 | 消す:ソース | `test/io/FileContentReader.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-083 | 36「Phase 11-06aからInterrupt `261129_1347`の前までは」 | withSource の説明にある Phase 11-06a・Interrupt の経緯と、今の書き出しは source 入りだが withSource は同じ値で上書きするだけなので残しているという過去との比較。 | 消す:経緯 |  |  |  |
| 16-084 | 37「`download*`はテストしない」 | download* はテストしない（DOM に依存するため）という DocumentFileIO.test.js の範囲。 | 移す:先頭 | `test/io/DocumentFileIO.test.js` |  |  |
| 16-085 | 37「`test/io/DocumentFileIO.test.js`：ファイル名」 | DocumentFileIO.test.js の検証範囲（toSpriteModuleFileName・toCanvasName・往復、使えない文字・制御文字・末尾のピリオドと空白等の観点）。 | 消す:ソース | `test/io/DocumentFileIO.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-086 | 37「Interrupt `261129_1347`で`toFileName`」 | toFileName・downloadText を消し観点を移したという Interrupt の記録。 | 消す:経緯 |  |  |  |
| 16-087 | 38「`test/check/SpriteCheckInspector.test.js`：」 | SpriteCheckInspector.test.js の検証範囲（JSON かの見分け、JS の既定の export の判定、情報欄の要約）。 | 消す:ソース | `test/check/SpriteCheckInspector.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-088 | 38「`SpriteCheckPage`・`SpriteCheckCanvas`は対象外」 | SpriteCheckPage・SpriteCheckCanvas（DOM・描画）は SpriteCheckInspector.test.js の対象外。 | 移す:先頭 | `test/check/SpriteCheckInspector.test.js` |  |  |
| 16-089 | 39「`test/edit/CanvasFileOperations.export.test.js`：」 | CanvasFileOperations.export.test.js の検証範囲（exportSprite の手順、exportCanvas が無いこと、依存の偽物、ダウンロードの引数と1回だけ、受理条件、空のキャンバス、失敗の通知）。 | 消す:ソース | `test/edit/CanvasFileOperations.export.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-090 | 39「Interrupt `261129_1347`で`exportCanvas`の5件を消し」 | exportCanvas の5件を消したという Interrupt の記録。 | 消す:経緯 |  |  |  |
| 16-091 | 40 | CanvasFileOperations.test.js の検証範囲（開く・インポートでの読み込み結果の分類と fileNotice、依存の偽物を注入）。 | 消す:ソース | `test/edit/CanvasFileOperations.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-092 | 41 | 見出し「Phase 07-03の新設・追加分」と件数の記録。 | 消す:経緯 |  |  |  |
| 16-093 | 42「`test/core/DisplayState.test.js`」 | DisplayState.test.js の検証範囲（初期値、toggle・set の通知、不正な値の warn、getState の独立性、onChange に関数以外）。 | 消す:ソース | `test/core/DisplayState.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-094 | 42「State.test.js`（20件）」 | 新設テストの件数の記録。 | 消す:経緯 |  |  |  |
| 16-095 | 43「`test/core/GridSpacingRules.test.js`」 | GridSpacingRules.test.js の検証範囲（倍率ごとの間隔、不正な倍率で例外を投げない、切り出し前の式との一致）。 | 消す:ソース | `test/core/GridSpacingRules.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-096 | 43「Rules.test.js`（6件）」 | 新設テストの件数の記録。 | 消す:経緯 |  |  |  |
| 16-097 | 44「`test/core/RulerTickRules.test.js`」 | RulerTickRules.test.js の検証範囲（computeRulerTicks・formatRulerLabel）。 | 消す:ソース | `test/core/RulerTickRules.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-098 | 44「Rules.test.js`（14件）」 | 新設テストの件数の記録。 | 消す:経緯 |  |  |  |
| 16-099 | 45「`test/core/StatusReadoutRules.test.js`」 | StatusReadoutRules.test.js の検証範囲（formatReadoutNumber・formatCursorReadout・formatSizeReadout・formatGridReadout）。 | 消す:ソース | `test/core/StatusReadoutRules.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-100 | 45「Rules.test.js`（13件）」 | 新設テストの件数の記録。 | 消す:経緯 |  |  |  |
| 16-101 | 46「`test/core/ViewFitRules.test.js`」 | ViewFitRules.test.js の検証範囲（収める倍率とオフセット、実物の ViewTransform の setView との整合）。 | 消す:ソース | `test/core/ViewFitRules.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-102 | 46「Rules.test.js`（13件）」 | 新設テストの件数の記録。 | 消す:経緯 |  |  |  |
| 16-103 | 47「`test/core/ViewTransform.setView.test.js`」 | ViewTransform.setView.test.js の検証範囲（設定と通知、上限・下限、不正値で warn、同じ値は通知しない）。 | 消す:ソース | `test/core/ViewTransform.setView.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-104 | 47「etView.test.js`（6件）」 | 新設テストの件数の記録。 | 消す:経緯 |  |  |  |
| 16-105 | 48「`test/edit/ShapeExtentReader.test.js`」 | ShapeExtentReader.test.js の検証範囲（getSelectedBounds・getAllBounds、SpriteSerializer の bounds と同じ値、状態を変えない）。 | 消す:ソース | `test/edit/ShapeExtentReader.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-106 | 48「Reader.test.js`（7件）」 | 新設テストの件数の記録。 | 消す:経緯 |  |  |  |
| 16-107 | 49「既存への追加：`test/io/SpriteSerializer.test.js`」 | 既存のテストファイルへの追加であること、件数の記録。 | 消す:経緯 |  |  |  |
| 16-108 | 49「`computeShapesBounds`が`serialize(shapes).bounds`」 | SpriteSerializer.test.js の computeShapesBounds のテスト。 | 消す:ソース | `test/io/SpriteSerializer.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-109 | 49「`test/core/PointHitRules.test.js`（6件。」 | PointHitRules.test.js の includeFill のテスト（偽のとき塗った内側は空白、輪郭・ハンドルの優先は変わらない、真を明示すると省略時と同じ）。 | 消す:ソース | `test/core/PointHitRules.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-110 | 49「`test/shapes/`の5ファイル（`Line`」 | `test/shapes/` の5ファイルの drawOutline のテスト（命令・引数・順序、strokeStyle・lineWidth、fill を呼ばない、closePath の有無、偽の ctx は各ファイルの記録用の補助関数）。 | 消す:ソース | `test/shapes/Line.test.js`・`test/shapes/Curve.test.js`・`test/shapes/Rect.test.js`・`test/shapes/Ellipse.test.js`・`test/shapes/Path.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-111 | 50 | 見出し「テストできない箇所（07-03の追加）」と、テストの無い箇所の一覧、テストプレイで確かめるという記録。 | 消す:経緯 |  |  |  |
| 16-112 | 51 | 書き換えた既存のテスト（07-03）は無いという記録。 | 消す:経緯 |  |  |  |
| 16-113 | 52 | Phase 07-03 完了時の件数の記録。 | 消す:経緯 |  |  |  |
| 16-114 | 53 | 見出し「Phase 07-04の新設・追加分」と件数の記録。 | 消す:経緯 |  |  |  |
| 16-115 | 54「`test/core/SelectionRules.test.js`」 | SelectionRules.test.js の検証範囲（resolveClickSelection・resolveMarqueeSelection・invertSelection、非破壊）。 | 消す:ソース | `test/core/SelectionRules.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-116 | 54「Rules.test.js`（20件。」 | 新設テストの件数の記録。 | 消す:経緯 |  |  |  |
| 16-117 | 54「Phase 08-02bで頂点用の16件を追加し計36件」 | 頂点用の16件を Phase 08-02b で追加したという記録と、下の項への参照。 | 消す:経緯 |  |  |  |
| 16-118 | 55「`test/core/MoveDirectionRules.test.js`」 | MoveDirectionRules.test.js の検証範囲（constrainMoveDirection）。 | 消す:ソース | `test/core/MoveDirectionRules.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-119 | 55「Rules.test.js`（12件）」 | 新設テストの件数の記録。 | 消す:経緯 |  |  |  |
| 16-120 | 56「`test/edit/ClipboardController.test.js`」 | ClipboardController.test.js の検証範囲（pasteInPlace・duplicateInPlaceWithinEdit。実物を組み合わせ deleteSelection だけ素の関数の偽物）。 | 消す:ソース | `test/edit/ClipboardController.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-121 | 56「oller.test.js`（10件）」 | 新設テストの件数の記録。 | 消す:経緯 |  |  |  |
| 16-122 | 57「`test/edit/StyleEyedropper.test.js`」 | StyleEyedropper.test.js の検証範囲（コンストラクタ、isPicking・start・stop、pickFrom、cancelPicking、onChange、実物との組み合わせ）。 | 消す:ソース | `test/edit/StyleEyedropper.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-123 | 57「ropper.test.js`（13件）」 | 新設テストの件数の記録。 | 消す:経緯 |  |  |  |
| 16-124 | 58「既存への追加：`test/core/ToolRules.test.js`」 | 既存のテストファイルへの追加であること、件数の記録。 | 消す:経緯 |  |  |  |
| 16-125 | 58「`EYEDROPPER_TOOL_ID`が`TOOL_IDS`の3番目」 | ToolRules.test.js のスポイトのテスト（EYEDROPPER_TOOL_ID が TOOL_IDS の3番目、picking）。 | 消す:ソース | `test/core/ToolRules.test.js` テスト名「EYEDROPPER_TOOL_ID が TOOL_IDS の4番目に含まれる」・テストの記述（コード） |  | 相違 |
| 16-126 | 58「`RESET_COLORS_STYLE`が黒・白・太さを持たず」 | StylePanelRules.test.js の RESET_COLORS_STYLE・sampleStyleFromShape のテスト。 | 消す:ソース | `test/edit/StylePanelRules.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-127 | 58「`applyStyle`＝3項目の1件の反映」 | ShapeStyleEditor.test.js の applyStyle・resetColors のテスト。 | 消す:ソース | `test/edit/ShapeStyleEditor.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-128 | 59 | 書き換えた既存のテスト（07-04）の記録（ToolRules の1ケースの期待値と責務定義のコメントの更新）。 | 消す:経緯 |  |  |  |
| 16-129 | 60 | テストできない箇所（07-04の追加）の一覧と、テストプレイで確かめるという記録。 | 消す:経緯 |  |  |  |
| 16-130 | 61 | Phase 07-04 完了時の件数の記録。 | 消す:経緯 |  |  |  |
| 16-131 | 62 | 見出し「Phase 07-05の新設・追加分」と件数の記録。 | 消す:経緯 |  |  |  |
| 16-132 | 63「`test/core/UnitSnapRules.test.js`」 | UnitSnapRules.test.js の検証範囲（roundPointToUnit・roundDeltaToUnit・丸めない刻み・roundConstrainedDeltaToUnit・roundPointFromOriginToUnit・resolveUnitSnapStep）。 | 消す:ソース | `test/core/UnitSnapRules.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-133 | 63「Rules.test.js`（35件）」 | 新設テストの件数の記録。 | 消す:経緯 |  |  |  |
| 16-134 | 64「`test/core/UnitSnapSettings.test.js`」 | UnitSnapSettings.test.js の検証範囲（UnitSnapUnit・UNIT_SNAP_STEPS、初期値、getActiveStep、setEnabled・setUnit・toggle、onChange、インスタンスの独立）。 | 消す:ソース | `test/core/UnitSnapSettings.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-135 | 64「ttings.test.js`（13件）」 | 新設テストの件数の記録。 | 消す:経緯 |  |  |  |
| 16-136 | 65「既存への追加（`getHandlePosition`。30件）」 | 既存のテストファイルへの追加であること、件数の記録。 | 消す:経緯 |  |  |  |
| 16-137 | 65「`test/shapes/Line.test.js`・`Curve.test.js`・`Rect.test.js`・`Ellipse.test.js`は5件ずつ」 | 図形クラス5つの getHandlePosition のテスト（各ハンドルの位置、ハンドル名でない値で null、Object.prototype のキー名で例外なし、独立したオブジェクト、hitTestHandle との整合、Path は開いた・閉じた各5件）。 | 消す:ソース | `test/shapes/Line.test.js`・`test/shapes/Curve.test.js`・`test/shapes/Rect.test.js`・`test/shapes/Ellipse.test.js`・`test/shapes/Path.test.js` 先頭のコメント・テストの記述（コード） |  |  |
| 16-138 | 65「先頭の責務定義のコメントに`getHandlePosition`を足した」 | 先頭の責務定義のコメントに getHandlePosition を足したという記録。 | 消す:経緯 |  |  |  |
| 16-139 | 66 | 書き換えた既存のテスト（07-05）の記録。 | 消す:経緯 |  |  |  |
| 16-140 | 67 | テストできない箇所（07-05の追加）の一覧と、テストプレイで確かめるという記録。 | 消す:経緯 |  |  |  |
| 16-141 | 67「**合成イベントでの確認の限界**」 | 合成イベントでの確認の限界と、発注者のテストプレイの結果の記録。 | 消す:経緯 |  |  |  |
| 16-142 | 68 | Phase 07-05 完了時の件数の記録。 | 消す:経緯 |  |  |  |
| 16-143 | 15「境界ちょうどで浮動小数の誤差が出る」 | Ellipse の比率の式は境界ちょうどで浮動小数の誤差が出るため、境界付近は余裕を持たせた値で確かめる。 | 移す:先頭 | `test/shapes/Ellipse.test.js` |  |  |
| 16-144 | 6「例外は`test/io/CodeExporter.assembly.test.js`のみ」 | node:test・node:assert/strict 以外の import を許す例外は CodeExporter.assembly.test.js の1ファイルだけ。 | 残す:3章 |  | 16_test.md:1・8 |  |
| 16-145 | 8「の5ファイル：前の4つは」 | globalThis への代入を許す例外は KeyboardShortcuts の keydown・group・menu、MenuItemRules、CanvasPalette の5ファイルだけ。 | 残す:3章 |  | 16_test.md:1・6 |  |
| 16-146 | 36「`FileContentReader.elements.test.js`」 | source の無い JS の組み立ては FileContentReader.elements.test.js が受け持つ。 | 消す:ソース | `test/io/FileContentReader.elements.test.js` 先頭のコメント |  |  |
| 16-147 | 36「`withSource(values)`＝`source`を足したJSの形」 | withSource は書き出しのキーに source を足したスプライトデータを作る各テストファイル内の補助関数。 | 消す:ソース | `test/io/FileContentReader.test.js` `withSource`（JSDoc） |  |  |
