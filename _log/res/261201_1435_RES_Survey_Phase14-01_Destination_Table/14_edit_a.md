# 14_edit.md 前半（edit/の責務〜ShapeInserter.js）の行き先の表

* 元の資料: `./_doc/arch/14_edit.md`
* 表が覆う行の範囲: 1〜48行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 14-001 | 1「`io/`・`core/`の機能を組み合わせて」 | edit/ フォルダの責務：io/・core/ の機能を組み合わせて図形一式を扱う手順 | 残す:1章 |  |  |  |
| 14-002 | 2「**知らないこと（全クラス共通）**」 | edit/ 全体は DOM・図形種別の分岐・図形固有のプロパティ名・図形のid形式・操作モードを知らず、InputTracker に依存しない | 残す:1章 |  |  |  |
| 14-003 | 2「例外：`StylePanelRules`・`ShapeStyleEditor`は」 | 知らないことの例外のファイル名：StylePanelRules・ShapeStyleEditor | 残す:1章 |  |  |  |
| 14-004 | 2「共通プロパティのスタイル3つ」 | スタイル3つ（strokeColor・strokeWidth・fillColor）は図形固有のプロパティではなく共通のもので、この2つが読む | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（クラスのJSDoc）・`js/edit/StylePanelRules.js` `buildStylePanelView`（JSDoc） |  |  |
| 14-005 | 2「Phase 12-04から」 | Phase 12-04 から（複合パスの読み替え）の記録 | 消す:経緯 |  |  |  |
| 14-006 | 2「複合パスの中の図形は`core/Compound」 | 複合パスの中の図形は規則で一番下の図形へ読み替える。読み替えの計算は規則が持ち、edit/ は種別の分岐を持たない | 消す:ソース | `js/core/CompoundPathRules.js` `resolveStyleTargets`（JSDoc）・`js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（クラスのJSDoc） |  |  |
| 14-007 | 2「塗れるかは`isFillable()`を呼んで決め」 | 塗れるかは isFillable() を呼んで決め、図形種別の分岐は持たない | 消す:ソース | `js/edit/StylePanelRules.js` `buildStylePanelView`（JSDoc）・`sampleStyleFromShape`（JSDoc） |  |  |
| 14-008 | 3「**`ShapeInserter`と`ClipboardController`の」 | ShapeInserter と ClipboardController の paste・pasteInPlace・duplicate・duplicateInPlaceWithinEdit の前提は呼び出し側の責務（見出し） | 消す:ソース | `js/edit/ShapeInserter.js` `ShapeInserter`（クラスのJSDoc）・`js/edit/ClipboardController.js` `ClipboardController`（クラスのJSDoc） |  |  |
| 14-009 | 3「選択モードであること（例外：」 | 前提：選択モードであること・ドラッグ中でないこと・作成途中の図形がないこと | 消す:ソース | `js/edit/ShapeInserter.js` `ShapeInserter`（クラスのJSDoc）・`js/edit/ClipboardController.js` `ClipboardController`（クラスのJSDoc）（`ShapeInserter` のクラスJSDoc（`js/edit/ShapeInserter.js:38`）は「選択モード以外では常に空」で、`VectorModel.addShapesWithNewIds`（`js/core/VectorModel.js:1034`）の「選択モード・頂点の選択モード以外では常に空」より狭い） |  |  |
| 14-010 | 3「`duplicate`（`Ctrl`+`D`）の呼び出しは」 | duplicate（Ctrl+D）は ensureSelectMode() を通らず操作モードを見ないため、頂点の選択モードでも選択集合が空でなければ実行され図形を追加する | 移す:JSDoc | `js/edit/ClipboardController.js` `ClipboardController.duplicate` | PROJECT_ARCHITECTURE.md:629 |  |
| 14-011 | 3「`paste`・`pasteInPlace`は`main.js`の`performPaste`が」 | paste・pasteInPlace は main.js の performPaste が ensureSelectMode() で選択モードにして満たす | 消す:ソース | `js/main.js` `performPaste`（JSDoc） | PROJECT_ARCHITECTURE.md:629 |  |
| 14-012 | 3「ただし`duplicateInPlaceWithinEdit`（と、」 | duplicateInPlaceWithinEdit（と ShapeInserter.insertDocumentWithinEdit）は「ドラッグ中でないこと」の例外で、閾値超過後の左ドラッグ中にドラッグの編集操作の中で呼ばれる（Alt+ドラッグの複製。ほかの前提は当てはまる） | 消す:ソース | `js/edit/ShapeInserter.js` `ShapeInserter`（クラスのJSDoc）・`js/edit/ClipboardController.js` `ClipboardController`（クラスのJSDoc） | PROJECT_ARCHITECTURE.md:628 |  |
| 14-013 | 3「呼び出し側は`main.js`。」 | 呼び出し側は main.js。インポートでは CanvasFileOperations が insertDocument の前に prepareInsert() を呼んで満たす | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスのJSDoc）・`js/main.js` `prepareInsert` の注入（コード） |  |  |
| 14-014 | 3「選択モード・頂点の選択モード以外で呼ぶと」 | 選択モード・頂点の選択モード以外で呼ぶと「選択集合は選択モード・頂点の選択モード以外では空」の不変条件が崩れる | 消す:ソース | `js/core/VectorModel.js` `addShapesWithNewIds`（JSDoc） |  |  |
| 14-015 | 3「（Phase 08-02aで「選択モード以外では」 | Phase 08-02a で「選択モード以外では空」から広げた | 消す:経緯 |  |  |  |
| 14-016 | 3「`SnapshotAdapter`は選択モード以外でも動き」 | SnapshotAdapter は選択集合を復元するかを注入された shouldRestoreSelection の戻り値にのみ従い、操作モードを知らない | 消す:ソース | `js/edit/SnapshotAdapter.js` `SnapshotAdapter`（クラスのJSDoc） |  |  |
| 14-017 | 3「`CanvasLibrary`は自分で`prepareSwitch()`を」 | CanvasLibrary は自分で prepareSwitch() を呼ぶ | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスのJSDoc） |  |  |
| 14-018 | 4「importは`Documen」 | edit/ の import は DocumentSerializer のみで、例外は CanvasFileOperations だけ（例外はファイル名のみ） | 残す:1章 |  |  |  |
| 14-019 | 4「読み込みは`FileContent」 | CanvasFileOperations の読み込みは FileContentReader.deserializeFromText を通し、スプライト形式を知らない | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスのJSDoc） |  |  |
| 14-020 | 4「他の依存（`VectorModel`・」 | VectorModel・HistoryManager・CanvasStorage 等の他の依存は注入で受け取る | 残す:1章 |  |  |  |
| 14-021 | 4「操作モードに依存する判定・処理は」 | 操作モードに依存する判定・処理は中立な注入関数で受け取り、実体は main.js が与える | 残す:1章 |  |  |  |
| 14-022 | 4「**例外（`edit/`から`core/`を」 | edit/ から core/ を import する例外の見出し | 残す:1章 |  |  |  |
| 14-023 | 4「`NudgeEditor`は`core/NudgeTargetRules`、」 | NudgeEditor は core/NudgeTargetRules の2関数だけを import する | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor`（クラスのJSDoc「依存の制約」） |  |  |
| 14-024 | 4「`PositionInputRules`は`core/StatusReadoutRules`、」 | PositionInputRules は core/StatusReadoutRules の formatReadoutNumber だけを import する | 消す:ソース | `js/edit/PositionInputRules.js` import（コード） |  |  |
| 14-025 | 4「`PositionInputEditor`は`core/NudgeTargetRules`・」 | PositionInputEditor は core/NudgeTargetRules・core/VertexHandleRules と edit/PositionInputRules を import する（いずれも core/ の状態を持たない規則の関数。edit → core の下向き） | 消す:ソース | `js/edit/PositionInputEditor.js` import（コード。ReferencePointRules も import している） |  | 相違 |
| 14-026 | 4「`PathJoiner`も例外で、`shapes/PathJoinRules`のみ」 | PathJoiner は shapes/PathJoinRules のみを import する | 消す:ソース | `js/edit/PathJoiner.js` import（コード） |  |  |
| 14-027 | 4「`PathCornerEditor`も例外で、`core/VertexTargetRules`」 | PathCornerEditor は core/VertexTargetRules・shapes/PathCornerRules・shapes/PathSegmentKindRules を import する（edit/ → shapes/ の下向き） | 消す:ソース | `js/edit/PathCornerEditor.js` import（コード） |  |  |
| 14-028 | 4「（Phase 12-02で`core/NudgeTargetRules`から替えた。」 | Phase 12-02 で core/NudgeTargetRules から替えた | 消す:経緯 |  |  |  |
| 14-029 | 4「`NudgeTargetRules`は`VertexTargetRules`が使う）」 | NudgeTargetRules は VertexTargetRules が使う | 消す:ソース | `js/core/VertexTargetRules.js` 先頭の責務（「importは`NudgeTargetRules`のみ」） |  |  |
| 14-030 | 4「`PathVertexEditor`も例外で、`core/VertexTargetRules`・」 | PathVertexEditor は core/VertexTargetRules・shapes/PathVertexRules を import する | 消す:ソース | `js/edit/PathVertexEditor.js` import（コード） |  |  |
| 14-031 | 4「`PathSplitEditor`も例外で、`core/VertexTargetRules`・」 | PathSplitEditor は core/VertexTargetRules・core/ItemTreeRules・core/ItemPlaceRules・shapes/PathSplitRules を import する（いずれも下向き） | 消す:ソース | `js/edit/PathSplitEditor.js` import（コード） |  |  |
| 14-032 | 4「をimportする（Phase 12-02。いずれも下向き）」 | Phase 12-02 の記録 | 消す:経緯 |  |  |  |
| 14-033 | 4「`EndpointSnapper`も例外で、`shapes/EndpointSnapRules`・」 | EndpointSnapper は shapes/EndpointSnapRules・shapes/PathJoinRules・shapes/VertexSnapRules のみを import する（いずれも下向き） | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（先頭の責務）・import（コード） |  |  |
| 14-034 | 4「（`VertexSnapRules`はPhase 12-03で足した。」 | VertexSnapRules は Phase 12-03 で足した | 消す:経緯 |  |  |  |
| 14-035 | 4「`edit/`で`shapes/`をimportするのは」 | edit/ → shapes/ は状態を持たない規則の関数だけを import する（例外はファイル名のみ） | 残す:1章 |  |  |  |
| 14-036 | 4「`ShapeStyleEditor`も例外で、`edit/`内の」 | ShapeStyleEditor は edit/ 内の StylePanelRules.js と core/CompoundPathRules の resolveStyleTargets のみを import する | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（クラスのJSDoc「依存の制約」） |  |  |
| 14-037 | 4「Phase 12-04で足した`core」 | resolveStyleTargets の import は Phase 12-04 で足した | 消す:経緯 |  |  |  |
| 14-038 | 4「（`StylePanelRules`はimportを持たない）」 | StylePanelRules は import を持たない | 消す:ソース | `js/edit/StylePanelRules.js` 先頭の責務（「importを持たない」） |  |  |
| 14-039 | 4「`StyleEyedropper`も例外で、`edit/`内の」 | StyleEyedropper は edit/ 内の StylePanelRules.js の sampleStyleFromShape と core/CompoundPathRules の findCompoundOf のみを import する | 消す:ソース | `js/edit/StyleEyedropper.js` import（コード） |  |  |
| 14-040 | 4「`sampleStyleFromShape`（Phase 07-04）」 | sampleStyleFromShape の import は Phase 07-04 のもの | 消す:経緯 |  |  |  |
| 14-041 | 4「と、Phase 12-04で足した`core/CompoundPathRules`の`findCompoundOf`」 | findCompoundOf の import は Phase 12-04 で足した | 消す:経緯 |  |  |  |
| 14-042 | 4「`CompoundPathEditor`（Phase 12-04）も例外で」 | CompoundPathEditor は core/CompoundPathRules の resolveCompoundToggle のみを import する（状態を持たない規則の関数。edit → core の下向き） | 消す:ソース | `js/edit/CompoundPathEditor.js` 先頭の責務・import（コード） |  |  |
| 14-043 | 4「`CompoundPathEditor`（Phase 12-04）」 | CompoundPathEditor は Phase 12-04 で足した | 消す:経緯 |  |  |  |
| 14-044 | 4「`ShapeOrderEditor`も例外で、`edit/`内の」 | ShapeOrderEditor は edit/ 内の ShapeOrderRules.js のみを import する | 消す:ソース | `js/edit/ShapeOrderEditor.js` import（コード） |  | 相違 |
| 14-045 | 4「（`ShapeOrderRules`はimportを持たない）」 | ShapeOrderRules は import を持たない | 消す:ソース | `js/edit/ShapeOrderRules.js` 先頭の責務（「importなし」） |  |  |
| 14-046 | 4「`ShapeAlignEditor`も例外で、`edit/`内の」 | ShapeAlignEditor は edit/ 内の ShapeAlignRules.js のみを import する | 消す:ソース | `js/edit/ShapeAlignEditor.js` import（コード） |  |  |
| 14-047 | 4「（`ShapeAlignRules`はimportを持たない。」 | ShapeAlignRules は import を持たない | 消す:ソース | `js/edit/ShapeAlignRules.js` 先頭の責務（「importなし」） |  |  |
| 14-048 | 4「。Phase 08-05）」 | ShapeAlignEditor の記述に付く Phase 08-05 | 消す:経緯 |  |  |  |
| 14-049 | 4「`ShapeExtentReader`も例外で、`io/SpriteSerializer`のみ」 | ShapeExtentReader は io/SpriteSerializer のみを import する（下向き） | 消す:ソース | `js/edit/ShapeExtentReader.js` import（コード） |  |  |
| 14-050 | 4「`NudgeEditor`の`core/NudgeTargetRules`の`resolveNudgeTarget`」 | NudgeEditor の core/NudgeTargetRules の resolveNudgeTarget・buildNudgeGroupKey の import | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor`（クラスのJSDoc「依存の制約」） |  |  |
| 14-051 | 4「のimportはPhase 08-03で入った」 | NudgeEditor の import は Phase 08-03 で入った edit/ から core/ を import する最初の例 | 消す:経緯 |  |  |  |
| 14-052 | 4「（`NudgeTargetRules`は`core/InputModes`しかimportせず」 | NudgeTargetRules は core/InputModes しか import せず循環しない | 消す:ソース | `js/edit/NudgeEditor.js` 先頭のコメント（「依存の向き」）・`js/core/NudgeTargetRules.js` import（コード） |  |  |
| 14-053 | 4「`ClipboardController`も例外で、`core/GroupTreeRules`」 | ClipboardController は core/GroupTreeRules の pickItems・listGroupIds、GroupSelectionRules の resolveSelectedUnitIds、InsertTargetRules の resolvePastePlace・resolveDuplicatePlace、RemovalRules の resolveRemoval を import する（状態を持たない規則の関数。edit → core の下向き） | 消す:ソース | `js/edit/ClipboardController.js` import（コード） |  |  |
| 14-054 | 4「Phase 11-05から`core/RemovalRules`の」 | ClipboardController の RemovalRules の import は Phase 11-05 から | 消す:経緯 |  |  |  |
| 14-055 | 4「（Phase 11-04b。Phase 11-01の」 | Phase 11-04b・Phase 11-01 の listShapeItems の import をやめた記録 | 消す:経緯 |  |  |  |
| 14-056 | 4「`TransformInputEditor`も例外で、`core/NudgeTargetRules`・」 | TransformInputEditor は core/NudgeTargetRules・core/ReferencePointRules を import する | 消す:ソース | `js/edit/TransformInputEditor.js` import（コード） |  |  |
| 14-057 | 4「`TransformInputRules`も例外で、`core/StatusReadoutRules`・」 | TransformInputRules は core/StatusReadoutRules・core/ScaleHandleRules・core/RotationRules を import する（いずれも下向き） | 消す:ソース | `js/edit/TransformInputRules.js` import（コード） |  |  |
| 14-058 | 4「`ItemStateEditor`も例外で、`core/ItemStateRules`」 | ItemStateEditor は core/ItemStateRules の resolveVisibleToggle・resolveLockToggle と core/SoloVisibilityRules の resolveSoloToggle のみを import する（状態を持たない規則の関数。edit → core の下向き） | 消す:ソース | `js/edit/ItemStateEditor.js` import（コード） |  |  |
| 14-059 | 4「のみをimportする（Phase 11-05。状態」 | ItemStateEditor の記述に付く Phase 11-05 | 消す:経緯 |  |  |  |
| 14-060 | 4「`ItemRenameEditor`も例外で、`core/ItemAttributeRules`」 | ItemRenameEditor は core/ItemAttributeRules の applyItemRename のみを import する（状態を持たない規則の関数。edit → core の下向き） | 消す:ソース | `js/edit/ItemRenameEditor.js` import（コード） |  |  |
| 14-061 | 4「のみをimportする（Phase 11-02。状態」 | ItemRenameEditor の記述に付く Phase 11-02 | 消す:経緯 |  |  |  |
| 14-062 | 4「`GroupEditor`も例外で、`core/GroupTreeRules`（」 | GroupEditor は core/GroupTreeRules（wrapUnits・unwrapGroups）・GroupSelectionRules・GroupCommandRules・ItemTreeRules・ItemPlaceRules の insertItemsAt・RemovalRules の resolveRemoval を import する | 消す:ソース | `js/edit/GroupEditor.js` import（コード） |  |  |
| 14-063 | 4「Phase 11-04bから`core/ItemPlaceRules`の」 | GroupEditor の ItemPlaceRules の import は Phase 11-04b から | 消す:経緯 |  |  |  |
| 14-064 | 4「Phase 11-05から`core/RemovalRules`の`resolveRemoval`もimportする（Phase 11-04a」 | GroupEditor の RemovalRules の import は Phase 11-05 から。Phase 11-04a・removeItems の import をやめた・insertItemsAbove を消した記録 | 消す:経緯 |  |  |  |
| 14-065 | 4「`ShapeOrderEditor`は`./ShapeOrderRules.js`に加えて」 | ShapeOrderEditor は ShapeOrderRules.js に加えて core/GroupTreeRules・GroupSelectionRules・ItemPlaceRules の moveItems を import する | 消す:ソース | `js/edit/ShapeOrderEditor.js` import（コード） |  |  |
| 14-066 | 4「Phase 11-04bから`core/ItemPlaceRules`の`moveItems`」 | ShapeOrderEditor の ItemPlaceRules の import は Phase 11-04b から | 消す:経緯 |  |  |  |
| 14-067 | 4「`SnapshotAdapter`は`DocumentSerializer`に加えて」 | SnapshotAdapter は DocumentSerializer に加えて core/GroupCollapseRules を import する（状態を持たない規則の関数。edit → core の下向き） | 消す:ソース | `js/edit/SnapshotAdapter.js` import（コード） |  |  |
| 14-068 | 4「（Phase 11-04a。いずれも状態を」 | SnapshotAdapter の記述に付く Phase 11-04a | 消す:経緯 |  |  |  |
| 14-069 | 4「`edit/`から`core/`をimportするのは`NudgeEditor`・」 | edit/ → core/ は状態を持たない規則の関数だけを import する（例外はファイル名のみ）。他のクラスは core/ を import しない | 残す:1章 |  |  |  |
| 14-070 | 4「`core/`は`edit/`をimportしない」 | core/ は edit/ を import しない（VectorModel は StylePanelRules を知らない） | 残す:1章 |  |  |  |
| 14-071 | 5「**ShapeExtentReader.js**：選んでいる中の」 | ShapeExtentReader：選んでいる中の変えられる図形・見えている図形の外枠（書き出しの外枠 bounds と同じ求め方）の照会 | 消す:ソース | `js/edit/ShapeExtentReader.js` 先頭の責務 |  |  |
| 14-072 | 5「（Phase 07-03で新設。」 | Phase 07-03 で新設 | 消す:経緯 |  |  |  |
| 14-073 | 5「Phase 11-05で、対象を絞り込んだ：」 | Phase 11-05 で対象を絞り込んだ | 消す:経緯 |  |  |  |
| 14-074 | 5「選択の外枠は選んでいる中の変えられる図形だけ＝」 | 選択の外枠は選んでいる中の変えられる図形だけ（getEditableSelectedShapes）、全体の外枠は見えている図形だけ（getVisibleShapes） | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader.getSelectedBounds`・`ShapeExtentReader.getAllBounds`（JSDoc） |  |  |
| 14-075 | 5「Phase 10-01で、選択中の図形全体の」 | Phase 10-01 で getSelectedGeometryBounds を足した | 消す:経緯 |  |  |  |
| 14-076 | 5「（外枠のハンドルの位置の元）」 | getSelectedGeometryBounds は外枠のハンドルの位置の元 | 消す:ソース | `js/main.js` `shapeExtentReader` の生成と `getSelectionFrameBounds` の注入（コメント） |  |  |
| 14-077 | 6「**公開メソッド**：`getSelectedBounds`（」 | getSelectedBounds：選んでいる中の変えられる図形の外枠。描画順。変えられる図形が無ければ null | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader.getSelectedBounds`（JSDoc） |  |  |
| 14-078 | 6「`getAllBounds`（見えている図形の外枠。」 | getAllBounds：見えている図形の外枠。ロックされた図形を含み隠れた図形を含まない。見えている図形が0個で null | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader.getAllBounds`（JSDoc） |  |  |
| 14-079 | 6「`getSelectedGeometryBounds`（Phase 10-01。」 | getSelectedGeometryBounds：選んでいる中の変えられる図形全体の線の太さを含まない外枠（線の中心を囲む外接矩形）。描画順で、変えられる図形が無ければ null | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader.getSelectedGeometryBounds`（JSDoc） |  |  |
| 14-080 | 6「`getSelectedGeometryBounds`（Phase 10-01。」 | getSelectedGeometryBounds の説明に付く Phase 10-01 | 消す:経緯 |  |  |  |
| 14-081 | 6「`SpriteSerializer.computeShapesGeometryBounds`へ渡すだけ」 | getSelectedGeometryBounds は SpriteSerializer.computeShapesGeometryBounds へ渡すだけ | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader`（クラスのJSDoc） |  |  |
| 14-082 | 6「外枠のハンドルの位置の元で、呼び出し元は」 | 外枠のハンドルの位置の元で、呼び出し元は main.js の renderCurrentState（collectScaleFrame へ渡す）と InputTracker の注入 getSelectionFrameBounds | 消す:ソース | `js/main.js` `renderCurrentState`・`getSelectionFrameBounds` の注入（コード・コメント） |  |  |
| 14-083 | 6「位置の欄（Phase 10-03から。基準点の位置の元）」 | 位置の欄（基準点の位置の元）・幅・高さ・角度・反転（TransformInputEditor）も getSelectedGeometryBounds を使う | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor`（クラスのJSDoc）・`js/edit/TransformInputEditor.js` `TransformInputEditor`（クラスのJSDoc） |  |  |
| 14-084 | 6「位置の欄（Phase 10-03から。」 | 位置の欄・幅・高さ・角度・反転の使用に付く Phase 10-03 | 消す:経緯 |  |  |  |
| 14-085 | 6「ステータスバーの`W:`・`H:`・整列・分布は」 | ステータスバーの W:・H:・整列・分布は線を含む外枠を使う | 消す:ソース | `js/wiring/DisplayWiring.js` `#syncSelectionSizeReadout`（コード）・`js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（コード） |  |  |
| 14-086 | 6「今までどおり線を含む外枠を使い、値は変えていない」 | 線を含む外枠の値は変えていない（過去との比較） | 消す:経緯 |  |  |  |
| 14-087 | 6「呼び出し元は、`getSelectedBounds`が」 | getSelectedBounds の呼び出し元は DisplayWiring の #syncSelectionSizeReadout、getAllBounds の呼び出し元は DisplayWiring の #fitViewToShapes | 消す:ソース | `js/wiring/DisplayWiring.js` `#syncSelectionSizeReadout`・`#fitViewToShapes`（コード） |  |  |
| 14-088 | 6「`edit/PositionInputEditor`（図形の位置の外枠。」 | PositionInputEditor は以前 getSelectedBounds を使っていたが今は使わない（Phase 08-04・Phase 10-03） | 消す:経緯 |  |  |  |
| 14-089 | 6「生成も`DisplayWiring`が行う（Phase 08-01）」 | ShapeExtentReader は DisplayWiring の内部と main.js の // 4. の2か所で生成する | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader`（クラスのJSDoc）・`js/main.js` `shapeExtentReader` の生成（コメント） |  |  |
| 14-090 | 6「生成も`DisplayWiring`が行う（Phase 08-01）」 | DisplayWiring の生成に付く Phase 08-01 | 消す:経緯 |  |  |  |
| 14-091 | 6「（Phase 10-01で`// 7.10.`から移した。」 | main.js の生成を Phase 10-01 で // 7.10. から移した | 消す:経緯 |  |  |  |
| 14-092 | 6「`renderCurrentState`・`InputTracker`の注入・」 | main.js の // 4. のインスタンスは renderCurrentState・InputTracker の注入・PositionInputEditor・ShapeAlignEditor・TransformInputEditor が使う | 消す:ソース | `js/main.js` `shapeExtentReader` の生成（コメント） |  |  |
| 14-093 | 6「状態を持たない照会で値は同じ」 | 2か所で生成しても状態を持たない照会で値は同じ | 消す:ソース | `js/main.js` `shapeExtentReader` の生成（コメント） |  |  |
| 14-094 | 6「将来1つにまとめるなら」 | 将来1つにまとめるなら DisplayWiring の構成を触る Phase で行う（予定） | 消す:経緯 |  |  |  |
| 14-095 | 6「Phase 08-05で、`getSelectedBoundsPerShape`」 | getSelectedBoundsPerShape は Phase 08-05 で加わった | 消す:経緯 |  |  |  |
| 14-096 | 6「描画順に走査し、図形ごとに」 | getSelectedBoundsPerShape：描画順に走査し、図形ごとに computeShapesBounds([shape]) で求めた { id, bounds } の配列を新しいオブジェクトで返す（外枠が求まらない図形は除く。変えられる図形が無ければ空配列） | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader.getSelectedBoundsPerShape`（JSDoc） | PROJECT_ARCHITECTURE.md:898 |  |
| 14-097 | 6「呼び出し元は`ShapeAlignEditor`（`apply`と」 | getSelectedBoundsPerShape の呼び出し元は ShapeAlignEditor（apply と getAvailability）のみ | 消す:ソース | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor.apply`・`ShapeAlignEditor.getAvailability`（コード） |  |  |
| 14-098 | 6「`main.js`の`// 4.`のインスタンスを`PositionInputEditor`と」 | main.js の // 4. のインスタンスを PositionInputEditor と ShapeAlignEditor も使う | 消す:ソース | `js/main.js` `shapeExtentReader` の注入（コード・コメント） |  |  |
| 14-099 | 6「（生成は2か所のまま）。」 | 生成は2か所のまま（過去との比較） | 消す:経緯 |  |  |  |
| 14-100 | 6「各図形の外枠の和は`getSelectedBounds()`と同じ値になるため」 | 各図形の外枠の和は getSelectedBounds() と同じ値になるため、整列の全体の範囲は ShapeAlignRules が items から求める（外枠を求め直さない） | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader.getSelectedBoundsPerShape`（JSDoc）・`js/edit/ShapeAlignRules.js` `computeAxisMoves`（コメント） |  |  |
| 14-101 | 6「typedef`ShapeBoundsEntry`は」 | typedef ShapeBoundsEntry は ShapeAlignRules の AlignItem と同じ形の二重定義 | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeBoundsEntry`（typedef） |  |  |
| 14-102 | 6「Phase 11-02で、`getShapeBounds(shape)`」 | getShapeBounds は Phase 11-02 で加わった | 消す:経緯 |  |  |  |
| 14-103 | 6「渡された図形1つの外枠。線の太さの半分を含み」 | getShapeBounds(shape)：渡された図形1つの外枠。線の太さの半分を含み、選択に依らない。SpriteSerializer.computeShapesBounds([shape]) へ渡すだけ | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader.getShapeBounds`（JSDoc） |  |  |
| 14-104 | 6「呼び出し元は`wiring/ItemListWiring`のみ」 | getShapeBounds の呼び出し元は wiring/ItemListWiring のみ（一覧のサムネイルの収め方の元） | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader.getShapeBounds`（JSDoc）・`js/wiring/ItemListWiring.js`（コード） |  |  |
| 14-105 | 6「`core/`の`ThumbnailRenderer`は`io/`をimportできないため」 | core/ の ThumbnailRenderer は io/ を import できないため、サムネイルの外枠は edit/ のこの照会で求めて wiring が渡す | 移す:JSDoc | `js/edit/ShapeExtentReader.js` `ShapeExtentReader.getShapeBounds` | PROJECT_ARCHITECTURE.md:1029 |  |
| 14-106 | 6「`main.js`の`// 4.`のインスタンスを`ItemListWiring`も使う」 | main.js の // 4. のインスタンスを ItemListWiring も使う | 消す:ソース | `js/main.js` `shapeExtentReader` の注入（コード） |  |  |
| 14-107 | 6「（生成は2か所のまま）。テスト：」 | 生成は2か所のまま（過去との比較） | 消す:経緯 |  |  |  |
| 14-108 | 6「`test/edit/ShapeExtentReader.test.js`の`getShapeBounds`の3件」 | ShapeExtentReader.test.js の getShapeBounds のテスト3件という件数の記録 | 消す:経緯 |  |  |  |
| 14-109 | 7「**契約**：どちらも`SpriteSerializer.computeShapesBounds`を使う」 | 外枠の求め方は SpriteSerializer.computeShapesBounds を使い、二重に書かない | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader`（クラスのJSDoc） |  |  |
| 14-110 | 7「コンストラクタは`{ model }`」 | コンストラクタは { model } で、他の edit/ のクラスと同じく検証しない | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader` のコンストラクタ（コード） |  |  |
| 14-111 | 7「図形・選択集合・履歴に触れず」 | 図形・選択集合・履歴に触れない | 消す:ソース | `js/edit/ShapeExtentReader.js` 先頭の責務 |  |  |
| 14-112 | 7「作成途中の図形は照会（」 | 作成途中の図形は照会（getEditableSelectedShapes・getVisibleShapes）に含まれないため対象外 | 移す:JSDoc | `js/edit/ShapeExtentReader.js` `ShapeExtentReader` |  |  |
| 14-113 | 7「`model`は`getEditableSelectedShapes`・」 | model は getEditableSelectedShapes・getVisibleShapes だけを使う | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader`（`#model` の型と `@param deps.model`） |  |  |
| 14-114 | 7「（Phase 11-05。整列・分布の対象（」 | 整列・分布の対象・ステータスバーの大きさ・⛶・位置・大きさ・変形の基準の外枠は、この絞り込みに従う | 消す:ソース | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor.apply`・`ShapeAlignEditor.getAvailability`（コード。87・106行の `getSelectedBoundsPerShape`）・`js/wiring/DisplayWiring.js` `#syncSelectionSizeReadout`・`#fitViewToShapes`（コード。141・193行）・`js/edit/PositionInputEditor.js`・`js/edit/TransformInputEditor.js`（コード。`getSelectedGeometryBounds`） |  |  |
| 14-115 | 7「（Phase 11-05。整列・分布の対象（」 | 絞り込みの記述に付く Phase 11-05 | 消す:経緯 |  |  |  |
| 14-116 | 7「`@throws`は`computeShapesBounds`と同じ」 | @throws は computeShapesBounds と同じ | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader.getSelectedBounds`（JSDoc `@throws`） |  |  |
| 14-117 | 8「**置き場所の理由**：`core/`は`io/`をimportできない」 | core/ は io/ を import できないため edit/ に置く（SpriteSerializer の import が要る） | 移す:JSDoc | `js/edit/ShapeExtentReader.js` `ShapeExtentReader` |  |  |
| 14-118 | 8「`main.js`に選択の絞り込みの判定を書かないため」 | main.js に選択の絞り込みの判定を書かないためでもある | 移す:JSDoc | `js/edit/ShapeExtentReader.js` `ShapeExtentReader` |  |  |
| 14-119 | 9「**NudgeEditor.js**：矢印キーの微調整として」 | NudgeEditor：矢印キーの微調整として、選んでいる図形または頂点を指定の移動量だけ動かす1件の編集操作の手順 | 消す:ソース | `js/edit/NudgeEditor.js` 先頭の責務 |  |  |
| 14-120 | 9「（Phase 08-03で新設。」 | Phase 08-03 で新設 | 消す:経緯 |  |  |  |
| 14-121 | 9「呼び出し元は矢印キーの微調整と、」 | NudgeEditor の呼び出し元は矢印キーの微調整と位置の数値入力の2つ | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor`（クラスのJSDoc） |  |  |
| 14-122 | 9「、Phase 08-04の位置の数値入力の2つ」 | 位置の数値入力は Phase 08-04 の呼び出し元 | 消す:経緯 |  |  |  |
| 14-123 | 10「**公開メソッド**：`nudge(dx, dy)`（矢印キー用。」 | nudge(dx, dy)：矢印キー用、まとめの鍵を渡す。nudgeWithoutGrouping(dx, dy)：位置の数値入力用、鍵を渡さない | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor.nudge`・`NudgeEditor.nudgeWithoutGrouping`（JSDoc） |  |  |
| 14-124 | 10「（Phase 08-04。位置の数値入力用。」 | nudgeWithoutGrouping は Phase 08-04 で足した | 消す:経緯 |  |  |  |
| 14-125 | 10「どちらも動かしたら`true`、動かさなかったら`false`」 | どちらも動かしたら true、動かさなかったら false。nudge の戻り値はキーを受理したかの判定に使う | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor.nudge`（JSDoc `@returns`） |  |  |
| 14-126 | 10「呼び出し元は、`nudge`が`main.js`の」 | nudge は main.js の KeyboardShortcuts コールバック nudgeSelection、nudgeWithoutGrouping は PositionInputEditor が呼ぶ（どちらも // 7.9. で生成した同じインスタンス） | 消す:ソース | `js/main.js` `nudgeSelection`（コード）・`js/edit/PositionInputEditor.js` `PositionInputEditor.setPosition`（コード） |  |  |
| 14-127 | 11「**依存**：コンストラクタ`{ model, editRecorder, getMode }`」 | コンストラクタは { model, editRecorder, getMode } | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor` のコンストラクタ（JSDoc `@param deps`） |  |  |
| 14-128 | 11「`model`は`getEditableSelectedIds`（Phase 11-05で」 | model は getEditableSelectedIds・getSelectedVertices・getShapes・moveShapes・updateVertices のみ使う | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor`（クラスのJSDoc「依存の制約」） |  |  |
| 14-129 | 11「（Phase 11-05で`getSelectedIds`から変えた＝」 | getEditableSelectedIds は Phase 11-05 で getSelectedIds から変えた | 消す:経緯 |  |  |  |
| 14-130 | 11「（頂点のid引き。全部のまま）」 | getShapes は頂点のid引き。全部のまま（過去との比較） | 消す:経緯 |  |  |  |
| 14-131 | 11「`editRecorder`（実体`historyManager`）は注入で」 | editRecorder（実体 historyManager）は注入で受け取り、getMode は () => inputTracker.getMode() | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor`（`#editRecorder`・`#getMode`のJSDoc）・`js/main.js` `new NudgeEditor`（コード） |  |  |
| 14-132 | 11「importは`core/NudgeTargetRules`の`resolveNudgeTarget`・」 | import は core/NudgeTargetRules の resolveNudgeTarget・buildNudgeGroupKey のみ。DOM・try/catch なし | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor`（クラスのJSDoc「依存の制約」） |  |  |
| 14-133 | 12「**契約**：`nudge`は`resolveNudgeTarget`で対象を決め」 | nudge は resolveNudgeTarget で対象を決め、対象が null なら false で記録先に一切触れない | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor.nudge`・`NudgeEditor.#applyMove`（JSDoc） |  |  |
| 14-134 | 12「図形は`beginEdit` → `moveShapes`（通知1回）→」 | 図形は beginEdit → moveShapes（通知1回）→ commitEdit(まとめの鍵)、頂点は各組の今の位置に移動量を足した絶対座標を updateVertices へ渡す（通知1回） | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor.nudge`・`NudgeEditor.#applyMove`・`NudgeEditor.#buildVertexUpdates`（JSDoc） |  |  |
| 14-135 | 12「図形が見つからない・頂点インデックスか位置が求まらない組は飛ばし」 | 図形が見つからない・頂点インデックスか位置が求まらない組は飛ばし、1件も残らなければ false（beginEdit も呼ばない） | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor.#buildVertexUpdates`（JSDoc）・`NudgeEditor.#applyMove`（コード） |  |  |
| 14-136 | 12「取り消しは1件で、続けて同じ対象を」 | 取り消しは1件で、続けて同じ対象を動かした分は HistoryManager が直前の1件へ畳む | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor`（クラスのJSDoc） | PROJECT_ARCHITECTURE.md:589 |  |
| 14-137 | 13「**`nudgeWithoutGrouping`**（Phase 08-04）」 | nudgeWithoutGrouping は Phase 08-04 で足した | 消す:経緯 |  |  |  |
| 14-138 | 13「対象の解決・動かし方・対象なしで`false`」 | nudgeWithoutGrouping は対象の解決・動かし方・対象なしで false を nudge と同じにし、違いは commitEdit() を引数なしで呼ぶことだけ | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor.nudgeWithoutGrouping`（JSDoc） |  |  |
| 14-139 | 13「続けて呼んでも直前の1件へ畳まれず」 | 続けて呼んでも直前の1件へ畳まれず、1回ごとに取り消し1件になる（位置の数値入力の確定1回＝取り消し1件） | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor.nudgeWithoutGrouping`（JSDoc） | PROJECT_ARCHITECTURE.md:882 |  |
| 14-140 | 14「**移動量**：ワールド座標のpx」 | 移動量はワールド座標の px。表示倍率・スクロール・スナップの設定を読まず、スナップ・端点への吸い付きを通さない（小数の座標は小数のまま動く） | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor`（クラスのJSDoc） |  |  |
| 14-141 | 15「**知らないこと**：操作モードの値の意味」 | 操作モードの値の意味を知らず、getMode の戻り値は OperationMode を import せず比較も分岐もせずに規則へ渡すだけ | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor`（クラスのJSDoc「依存の制約」） |  |  |
| 14-142 | 15「図形種別・図形固有のプロパティ名・ビュー変換・DOM」 | 図形種別・図形固有のプロパティ名・ビュー変換・DOM を知らず、再描画・UI同期は呼ばない（model.onChange の経路のみ） | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor`（クラスのJSDoc「依存の制約」） |  |  |
| 14-143 | 16「**呼び出し側の責務**：ドラッグ中の判定」 | ドラッグ中の判定（KeyboardShortcuts の受理判定の手順5）・入力欄との競合（手順2・4）・進行中の入力操作の中断は呼び出し側にあり、NudgeEditor は行わない | 移す:JSDoc | `js/edit/NudgeEditor.js` `NudgeEditor` |  |  |
| 14-144 | 17「**テスト**：`test/edit/NudgeEditor.test.js`」 | テストは test/edit/NudgeEditor.test.js | 消す:ソース | `test/edit/NudgeEditor.test.js` 先頭の責務 |  |  |
| 14-145 | 18「**PositionInputRules.js**：オプションバーの位置の欄」 | PositionInputRules：オプションバーの位置の欄（X・Y）に出す内容と、入力された値から動かす量を求める規則 | 消す:ソース | `js/edit/PositionInputRules.js` 先頭の責務 |  |  |
| 14-146 | 18「（Phase 08-04で新設。」 | Phase 08-04 で新設 | 消す:経緯 |  |  |  |
| 14-147 | 18「`NudgeTargetRules`と同じく手順と分けた」 | NudgeTargetRules と同じく手順と分けた、状態を持たない規則 | 消す:ソース | `js/edit/PositionInputRules.js` 先頭の責務・`js/edit/PositionInputEditor.js` 先頭の責務 |  |  |
| 14-148 | 19「**公開**：`POSITION_AXIS`（軸」 | POSITION_AXIS：軸 'x'・'y' の唯一の定義箇所 | 消す:ソース | `js/edit/PositionInputRules.js` `POSITION_AXIS`（JSDoc） |  |  |
| 14-149 | 19「`buildPositionInputView(target, bounds)`（欄の内容」 | buildPositionInputView(target, bounds)：欄の内容 { x, y, disabled }。対象なし・範囲なし・範囲が有限でないときは空文字＋disabled: true、それ以外は範囲の左上を formatReadoutNumber で小数第1位の文字列にして disabled: false。対象の種類では分岐しない | 消す:ソース | `js/edit/PositionInputRules.js` `buildPositionInputView`（JSDoc） |  |  |
| 14-150 | 19「`resolvePositionDelta(axis, text, bounds)`（範囲の左上」 | resolvePositionDelta(axis, text, bounds)：範囲の左上を入力値へ動かす移動量 { dx, dy }。指定した軸だけ動かし他方は0。空・数値でない・未知の軸・範囲なし・移動量が両方0のとき null | 消す:ソース | `js/edit/PositionInputRules.js` `resolvePositionDelta`（JSDoc） |  |  |
| 14-151 | 19「、typedef`PositionInputView`。」 | typedef PositionInputView | 消す:ソース | `js/edit/PositionInputRules.js` `PositionInputView`（typedef） |  |  |
| 14-152 | 20「**依存**：importは`core/StatusReadoutRules`の」 | import は core/StatusReadoutRules の formatReadoutNumber のみ（edit/ から core/ への下向き） | 消す:ソース | `js/edit/PositionInputRules.js` import（コード）・先頭のコメント（「依存の向き」） |  |  |
| 14-153 | 20「DOM・`VectorModel`・図形・履歴・イベントを知らない」 | DOM・VectorModel・図形・履歴・イベントを知らない | 消す:ソース | `js/edit/PositionInputRules.js` 先頭の責務 |  |  |
| 14-154 | 21「**契約**：`formatReadoutNumber`は有限でない数に」 | formatReadoutNumber は有限でない数に — を返すが数値の欄に入れられないため、buildPositionInputView が先に弾く | 消す:ソース | `js/edit/PositionInputRules.js` `buildPositionInputView`（JSDoc） |  |  |
| 14-155 | 21「移動量は丸めない（欄の表示は」 | 移動量は丸めない（欄の表示は小数第1位だが、入れた値そのものへ動かす）。スナップ・端点への吸い付きを通さない | 消す:ソース | `js/edit/PositionInputRules.js` `resolvePositionDelta`（JSDoc） |  |  |
| 14-156 | 21「引数を書き換えない。」 | 引数を書き換えない | 消す:ソース | `js/edit/PositionInputRules.js` `buildPositionInputView`・`resolvePositionDelta`（コード） |  |  |
| 14-157 | 22「**二重定義**：typedef`PositionInputView`は」 | typedef PositionInputView は palette/OptionBarPositionGroup.js と同じ内容を持ち、形を変える場合は両方を揃える | 消す:ソース | `js/edit/PositionInputRules.js` `PositionInputView`（typedef） |  |  |
| 14-158 | 23「**使う側**：`PositionInputEditor`だけ。」 | PositionInputRules を使うのは PositionInputEditor だけ | 消す:ソース | `js/edit/PositionInputEditor.js` import（コード） |  |  |
| 14-159 | 23「入力の数値の判定3行（」 | 入力の数値の判定3行は resolvePositionDelta の中にあり、TransformInputRules の parseInputNumber にも同じ3行がある。PositionInputRules を変えないため共通の関数にまとめなかった | 消す:ソース | `js/edit/TransformInputRules.js` `parseInputNumber`（JSDoc） | 14_edit.md:35・PROJECT_ARCHITECTURE.md:1018 |  |
| 14-160 | 23「（Phase 10-03。`PositionInputRules`を変えないため」 | parseInputNumber の記述に付く Phase 10-03 | 消す:経緯 |  |  |  |
| 14-161 | 23「受理の条件は欄ごとに違う。まとめるときは本クラスを変える」 | 入力の数値の判定は resolvePositionDelta と TransformInputRules の parseInputNumber に同じものがあり、受理の条件は欄ごとに違う。まとめるときは PositionInputRules を変える | 移す:JSDoc | `js/edit/PositionInputRules.js` `resolvePositionDelta` | 14_edit.md:35 |  |
| 14-162 | 24「**テスト**：`test/edit/PositionInputRules.test.js`」 | テストは test/edit/PositionInputRules.test.js | 消す:ソース | `test/edit/PositionInputRules.test.js` 先頭の責務 |  |  |
| 14-163 | 25「**PositionInputEditor.js**：位置の数値入力」 | PositionInputEditor：位置の数値入力（オプションバーの X・Y の欄）の表示内容の照会と、入力された値への移動の手順 | 消す:ソース | `js/edit/PositionInputEditor.js` 先頭の責務 |  |  |
| 14-164 | 25「（Phase 08-04で新設。」 | Phase 08-04 で新設 | 消す:経緯 |  |  |  |
| 14-165 | 26「**公開メソッド**：`getPositionView()`」 | getPositionView()：欄に出す内容。純粋な照会で、図形・選択集合・履歴を変えない | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor.getPositionView`（JSDoc） |  |  |
| 14-166 | 26「`setPosition(axis, text)`（動かしたら`true`。」 | setPosition(axis, text)：動かしたら true。受理しない入力・対象なし・移動量0のときは記録先に一切触れず false | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor.setPosition`（JSDoc） |  |  |
| 14-167 | 26「呼び出し元は`main.js`の`// 7.10.`」 | 呼び出し元は main.js の // 7.10.（syncOptionBarPositionGroup と OptionBarPositionGroup のコールバック）だけ | 消す:ソース | `js/main.js` `positionInputEditor` の生成と `syncOptionBarPositionGroup`（コード） | PROJECT_ARCHITECTURE.md:882 |  |
| 14-168 | 27「**依存**：コンストラクタ`{ model, getMode,」 | コンストラクタは { model, getMode, shapeExtentReader, nudgeEditor, getReferencePoint } | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor` のコンストラクタ（JSDoc `@param deps`） |  |  |
| 14-169 | 27「`model`は`getEditableSelectedIds`（Phase 11-05で」 | model は getEditableSelectedIds・getSelectedVertices・getShapes のみ使い、読むだけ | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor`（クラスのJSDoc「依存の制約」） |  |  |
| 14-170 | 27「（Phase 11-05で`getSelectedIds`から変えた＝」 | getEditableSelectedIds は Phase 11-05 で getSelectedIds から変えた | 消す:経緯 |  |  |  |
| 14-171 | 27「（頂点の範囲のid引き。全部のまま）」 | getShapes は頂点の範囲のid引き。全部のまま（過去との比較） | 消す:経緯 |  |  |  |
| 14-172 | 27「変えられない図形だけを選んでいるときは対象なしで」 | 変えられない図形だけを選んでいるときは対象なしで、欄は空（選択なしと同じ） | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor`（クラスのJSDoc「図形の対象は変えられる図形に限る」）・`#resolveTargetAndBounds`（コード） |  |  |
| 14-173 | 27「`shapeExtentReader`は`getSelectedGeometryBounds`」 | shapeExtentReader は getSelectedGeometryBounds、nudgeEditor は nudgeWithoutGrouping のみ使い、NudgeEditor は // 7.9. の同じインスタンス | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor` のコンストラクタ（JSDoc `@param deps`）・`js/main.js` `new PositionInputEditor`（コード） |  |  |
| 14-174 | 27「（Phase 10-03で`getSelectedBounds`から変えた）」 | shapeExtentReader の使用は Phase 10-03 で getSelectedBounds から変えた | 消す:経緯 |  |  |  |
| 14-175 | 27「`getReferencePoint`（Phase 10-03。」 | getReferencePoint は () => string\|null の基準点の名前の照会で、関数でなければ中心。実体は main.js が注入する () => transformInputSettings.getReferencePoint() | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor` のコンストラクタ（JSDoc）・`js/main.js` `new PositionInputEditor`（コード） |  |  |
| 14-176 | 27「`getReferencePoint`（Phase 10-03。」 | getReferencePoint は Phase 10-03 で足した | 消す:経緯 |  |  |  |
| 14-177 | 27「importは`core/NudgeTargetRules`の`resolveNudgeTarget`・」 | import は core/NudgeTargetRules・core/VertexHandleRules・core/ReferencePointRules・./PositionInputRules.js | 消す:ソース | `js/edit/PositionInputEditor.js` import（コード） |  |  |
| 14-178 | 27「`resolveReferencePointPosition`（Phase 10-03）」 | ReferencePointRules の import は Phase 10-03 で足した | 消す:経緯 |  |  |  |
| 14-179 | 27「`HistoryManager`は受け取らず」 | HistoryManager は受け取らず（記録は NudgeEditor が行う）、DOM・try/catch なし | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor`（クラスのJSDoc） |  |  |
| 14-180 | 28「**契約**：対象は`resolveNudgeTarget`」 | 対象は resolveNudgeTarget（矢印キーの微調整と同じ決め方）で決める | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor.#resolveTargetAndBounds`（コード） |  |  |
| 14-181 | 28「範囲は、図形なら`shapeExtentReader.getSelectedGeometryBounds()`」 | 範囲は、図形なら getSelectedGeometryBounds（線の太さを含まない外枠。null なら範囲なし）の上の基準点の位置の0×0の範囲（左上＝基準点）、頂点なら computeVertexHandlesBounds（選んだ頂点全体の範囲。線の太さは無関係） | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor.#resolveTargetAndBounds`（JSDoc） |  |  |
| 14-182 | 28「Phase 10-03で線を含む外枠の左上から変えた」 | 基準点の位置の範囲は Phase 10-03 で線を含む外枠の左上から変えた | 消す:経緯 |  |  |  |
| 14-183 | 28「規則`PositionInputRules`は変えずに」 | 規則 PositionInputRules は変えずに | 消す:経緯 |  |  |  |
| 14-184 | 28「「基準点を入力値へ動かす量」になる」 | 範囲を0×0にして渡すことで、規則 PositionInputRules が「基準点を入力値へ動かす量」を求める | 移す:JSDoc | `js/edit/PositionInputEditor.js` `PositionInputEditor.#resolveTargetAndBounds` |  |  |
| 14-185 | 28「線の太さを変えても図形の位置の表示は変わらない」 | 線の太さを変えても図形の位置の表示は変わらない（線を含まない外枠を使うため） | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader.getSelectedGeometryBounds`（JSDoc） |  |  |
| 14-186 | 28「対象と範囲の解決は1か所の非公開の処理に括り」 | 対象と範囲の解決は1か所の非公開の処理に括り、getPositionView と setPosition が共有する | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor.#resolveTargetAndBounds`（コード） |  |  |
| 14-187 | 28「移動量は`resolvePositionDelta`で求め」 | 移動量は resolvePositionDelta で求め、NudgeEditor.nudgeWithoutGrouping へ渡す（確定1回＝取り消し1件） | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor.setPosition`（JSDoc・コード） |  |  |
| 14-188 | 28「`getSelectedGeometryBounds`が`null`のとき」 | getSelectedGeometryBounds が null のとき（図形が選択集合にあってもモデルに無い等）は規則側が「範囲なし」として扱う | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor.#resolveTargetAndBounds`（コード）・`js/edit/PositionInputRules.js` `buildPositionInputView`（JSDoc） |  |  |
| 14-189 | 29「**知らないこと**：操作モードの値の意味」 | 操作モードの値の意味・図形種別・図形固有のプロパティ名・ビュー変換・DOM を知らず、スナップ・端点への吸い付きを通さない。再描画・UI同期は呼ばない（model.onChange の経路のみ） | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor`（クラスのJSDoc「依存の制約」） |  |  |
| 14-190 | 30「**呼び出し側の責務**：ドラッグ中かの判定は」 | ドラッグ中かの判定は PositionInputEditor も main.js も行わない（打ち込んだ値を失わないため） | 消す:ソース | `js/main.js` `positionInputEditor` の注入のコメント（「isDragging()は見ない。見ると打ち込んだ値が失われる」） |  |  |
| 14-191 | 31「**テスト**：`test/edit/PositionInputEditor.test.js`」 | テストは test/edit/PositionInputEditor.test.js | 消す:ソース | `test/edit/PositionInputEditor.test.js` 先頭の責務 |  |  |
| 14-192 | 32「**TransformInputRules.js**：幅・高さ・角度・反転の」 | TransformInputRules：幅・高さ・角度・反転の数値入力の規則（押せる条件・表示内容・入力から求める変換） | 消す:ソース | `js/edit/TransformInputRules.js` 先頭の責務 |  |  |
| 14-193 | 32「（Phase 10-03で新設。」 | Phase 10-03 で新設 | 消す:経緯 |  |  |  |
| 14-194 | 32「`PositionInputRules`と同じく手順の」 | PositionInputRules と同じく手順の TransformInputEditor と分けた、状態を持たない規則 | 消す:ソース | `js/edit/TransformInputRules.js` 先頭の責務・`js/edit/TransformInputEditor.js` 先頭の責務 |  |  |
| 14-195 | 33「**公開**：`SIZE_AXIS`（`'width'`・`'height'`）」 | SIZE_AXIS（'width'・'height'）・FLIP_AXIS（'horizontal'・'vertical'）。軸の文字列の唯一の定義で、palette/ の2つの部品が非公開の定数で持つ二重定義 | 消す:ソース | `js/edit/TransformInputRules.js` `SIZE_AXIS`・`FLIP_AXIS`（JSDoc） |  |  |
| 14-196 | 33「`ANGLE_INPUT_IDLE_TEXT`（`'0'`。」 | ANGLE_INPUT_IDLE_TEXT：'0'。押せるときの角度の欄 | 消す:ソース | `js/edit/TransformInputRules.js` `ANGLE_INPUT_IDLE_TEXT`（JSDoc） |  |  |
| 14-197 | 33「typedef`SizeInputView`・`TransformInputView`」 | typedef SizeInputView・TransformInputView（palette/ の部品の typedef と二重定義） | 消す:ソース | `js/edit/TransformInputRules.js` `SizeInputView`・`TransformInputView`（typedef） |  |  |
| 14-198 | 33「`canTransformSelection(target, bounds)`（押せる条件」 | canTransformSelection(target, bounds)：押せる条件の唯一の判定（target.type === 'shapes' かつ外枠の4つの値が有限） | 消す:ソース | `js/edit/TransformInputRules.js` `canTransformSelection`（JSDoc） |  |  |
| 14-199 | 33「`buildSizeInputView(enabled, bounds, aspectLocked)`」 | buildSizeInputView(enabled, bounds, aspectLocked)：幅・高さの欄と鍵の内容。押せないとき空・disabled、押せるとき formatReadoutNumber の文字列で、長さ0の向きは '0.0' を出したままその欄だけ押せない | 消す:ソース | `js/edit/TransformInputRules.js` `buildSizeInputView`（JSDoc） |  |  |
| 14-200 | 33「`buildTransformInputView(enabled, referencePoint)`」 | buildTransformInputView(enabled, referencePoint)：変形のまとまり（角度・基準点・反転）の表示内容 | 消す:ソース | `js/edit/TransformInputRules.js` `buildTransformInputView`（JSDoc） |  |  |
| 14-201 | 33「`resolveSizeTransform(axis, text, bounds, origin, aspectLocked)`」 | resolveSizeTransform：入れた値÷丸める前の長さを倍率にした toScaleTransform。空・数値でない・0以下・今と同じ値・長さ0の軸・未知の軸は null。鍵ありはもう一方の軸も同じ倍率（その軸の長さが0なら1） | 消す:ソース | `js/edit/TransformInputRules.js` `resolveSizeTransform`（JSDoc） |  |  |
| 14-202 | 33「`resolveRotationTransform(text, origin)`」 | resolveRotationTransform(text, origin)：toRotationTransform(origin, −(度 × π / 180))。空・数値でない・0は null。プラスが反時計回り | 消す:ソース | `js/edit/TransformInputRules.js` `resolveRotationTransform`（JSDoc） |  |  |
| 14-203 | 33「`resolveFlipTransform(axis, origin)`」 | resolveFlipTransform(axis, origin)：倍率−1の toScaleTransform。未知の軸は null | 消す:ソース | `js/edit/TransformInputRules.js` `resolveFlipTransform`（JSDoc） |  |  |
| 14-204 | 33「非公開の`parseInputNumber(text)`・」 | 非公開の parseInputNumber・hasFiniteBounds があり、すべて引数を書き換えず新しいオブジェクトを返す | 消す:ソース | `js/edit/TransformInputRules.js` `parseInputNumber`・`hasFiniteBounds`（JSDoc） |  |  |
| 14-205 | 34「**依存**：importは`core/StatusReadoutRules`の」 | import は core/StatusReadoutRules の formatReadoutNumber・core/ScaleHandleRules の toScaleTransform・core/RotationRules の toRotationTransform のみ（edit/ から core/ への下向き） | 消す:ソース | `js/edit/TransformInputRules.js` import（コード）・先頭のコメント（「依存の向き」） |  |  |
| 14-206 | 34「拡大縮小・回転の変換の式を写さない」 | 拡大縮小・回転の変換の式を写さない | 消す:ソース | `js/edit/TransformInputRules.js` 先頭の責務 |  |  |
| 14-207 | 34「DOM・`VectorModel`・図形・履歴・操作モードの値・イベントを知らない」 | DOM・VectorModel・図形・履歴・操作モードの値・イベントを知らない | 消す:ソース | `js/edit/TransformInputRules.js` 先頭の責務 |  |  |
| 14-208 | 35「**二重定義**：入力の数値の判定3行」 | 入力の数値の判定3行は PositionInputRules.resolvePositionDelta と同じ内容を非公開の parseInputNumber に持つ（PositionInputRules を変えないため） | 消す:ソース | `js/edit/TransformInputRules.js` `parseInputNumber`（JSDoc） | 14_edit.md:23 |  |
| 14-209 | 35「受理の条件は欄ごとに違う。まとめるときは」 | 入力の数値の判定は resolvePositionDelta と TransformInputRules の parseInputNumber に同じものがあり、受理の条件は欄ごとに違う。まとめるときは PositionInputRules を変える | 移す:JSDoc | `js/edit/PositionInputRules.js` `resolvePositionDelta` | 14_edit.md:23 |  |
| 14-210 | 35「typedef`SizeInputView`は`palette/OptionBarSizeGroup.js`」 | typedef SizeInputView は palette/OptionBarSizeGroup.js、TransformInputView は palette/OptionBarTransformGroup.js と同じ内容 | 消す:ソース | `js/edit/TransformInputRules.js` `SizeInputView`・`TransformInputView`（typedef） |  |  |
| 14-211 | 36「**使う側**：`TransformInputEditor`と`main.js`」 | TransformInputRules を使うのは TransformInputEditor と main.js（FLIP_AXIS のみ。// 8. の反転の2コールバック） | 消す:ソース | `js/edit/TransformInputEditor.js` import（コード）・`js/main.js` `FLIP_AXIS` の import と `flipHorizontal`・`flipVertical`（コード） |  |  |
| 14-212 | 37「**テスト**：`test/edit/TransformInputRules.test.js`」 | テストは test/edit/TransformInputRules.test.js | 消す:ソース | `test/edit/TransformInputRules.test.js` 先頭の責務 |  |  |
| 14-213 | 37「（23件。」 | テストの件数の記録（23件） | 消す:経緯 |  |  |  |
| 14-214 | 37「手計算の固定値。」 | 期待値は手計算の固定値 | 移す:先頭 | `test/edit/TransformInputRules.test.js` |  |  |
| 14-215 | 38「**TransformInputEditor.js**：選んでいる図形を」 | TransformInputEditor：選んでいる図形を基準点を動かさずに幅・高さの変更・回転・反転する1件の編集操作の手順と、大きさ・変形のまとまりの表示内容の照会 | 消す:ソース | `js/edit/TransformInputEditor.js` 先頭の責務 |  |  |
| 14-216 | 38「（Phase 10-03で新設。」 | Phase 10-03 で新設 | 消す:経緯 |  |  |  |
| 14-217 | 39「**公開メソッド**：`getSizeView()`・」 | getSizeView()・getTransformView()：表示内容。純粋な照会で、図形・選択集合・履歴を変えない。setSize・rotateBy・flip：変形したら true、押せない・受理しない入力のときは記録先に一切触れず false | 消す:ソース | `js/edit/TransformInputEditor.js` `TransformInputEditor.getSizeView`・`getTransformView`・`setSize`・`rotateBy`・`flip`（JSDoc） |  |  |
| 14-218 | 39「前後が同じ変形は`true`のまま`HistoryManager`が記録しない」 | 前後が同じ変形は true のまま HistoryManager が記録しない | 消す:ソース | `js/edit/TransformInputEditor.js` `TransformInputEditor.#apply`（JSDoc） |  |  |
| 14-219 | 39「呼び出し元は`main.js`の`// 7.13.`・`// 7.14.`」 | 呼び出し元は main.js の // 7.13.・// 7.14.（同期関数と OptionBar…Group のコールバック。flip は performFlip 経由）だけ | 消す:ソース | `js/main.js` `transformInputEditor` の生成と `performFlip`（コード） |  |  |
| 14-220 | 40「**依存**：コンストラクタ`{ model, getMode, shapeExtentReader, editRecorder」 | コンストラクタは { model, getMode, shapeExtentReader, editRecorder, getReferencePoint, isAspectLocked } | 消す:ソース | `js/edit/TransformInputEditor.js` `TransformInputEditor` のコンストラクタ（JSDoc `@param deps`） |  |  |
| 14-221 | 40「`model`は`getEditableSelectedIds`（Phase 11-05で」 | model は getEditableSelectedIds・getSelectedVertices・getShapes（絞り込み済みのidで引くだけ）・replaceShapesKeepingIds だけ、shapeExtentReader は getSelectedGeometryBounds だけ、editRecorder は beginEdit・commitEdit | 消す:ソース | `js/edit/TransformInputEditor.js` `TransformInputEditor`（クラスのJSDoc「依存の制約」） |  |  |
| 14-222 | 40「（Phase 11-05で`getSelectedIds`から変えた＝」 | getEditableSelectedIds は Phase 11-05 で getSelectedIds から変えた | 消す:経緯 |  |  |  |
| 14-223 | 40「`getReferencePoint`・`isAspectLocked`は関数でなければ既定」 | getReferencePoint・isAspectLocked は関数でなければ既定（DEFAULT_REFERENCE_POINT を返す・false を返す） | 消す:ソース | `js/edit/TransformInputEditor.js` `TransformInputEditor` のコンストラクタ（JSDoc `@param deps`・コード） |  |  |
| 14-224 | 40「importは`core/NudgeTargetRules`の`resolveNudgeTarget`・」 | import は core/NudgeTargetRules の resolveNudgeTarget・core/ReferencePointRules・./TransformInputRules.js のみ。DOM・try/catch なし | 消す:ソース | `js/edit/TransformInputEditor.js` import（コード）・`TransformInputEditor`（クラスのJSDoc「依存の制約」） |  |  |
| 14-225 | 41「**契約**：非公開の`#resolveFrame()`が」 | #resolveFrame() が resolveNudgeTarget で対象を決め、図形なら getSelectedGeometryBounds の外枠を求めて canTransformSelection で押せるかを決める（表示と受理が共有） | 消す:ソース | `js/edit/TransformInputEditor.js` `TransformInputEditor.#resolveFrame`（JSDoc・コード） |  |  |
| 14-226 | 41「`setSize`・`rotateBy`・`flip`は押せなければ`false`」 | setSize・rotateBy・flip は押せなければ false、押せれば基準点の位置を求めて TransformInputRules の resolve…Transform で変換を作り（null なら false）、#apply が選んでいる図形（描画順）を beginEdit → replaceShapesKeepingIds（createTransformed(変換)・通知1回）→ commitEdit() で差し替える | 消す:ソース | `js/edit/TransformInputEditor.js` `TransformInputEditor.setSize`・`rotateBy`・`flip`・`#apply`（JSDoc・コード） |  |  |
| 14-227 | 41「（まとめの鍵なし＝確定1回・反転1回が取り消し1件。」 | まとめの鍵なし＝確定1回・反転1回が取り消し1件。選択・id・並び・線の太さは変わらない | 消す:ソース | `js/edit/TransformInputEditor.js` `TransformInputEditor`（クラスのJSDoc）・`js/shapes/Rect.js` `Rect.createTransformed`（JSDoc「線の太さは変えない」） |  |  |
| 14-228 | 42「**知らないこと**：操作モードの値の意味」 | 操作モードの値の意味・図形種別・図形固有のプロパティ名・基準点の設定の持ち主（照会関数だけ）・スナップ・端点への吸い付き・ビュー変換・DOM を知らず、再描画・UI同期は呼ばない（model.onChange の経路のみ） | 消す:ソース | `js/edit/TransformInputEditor.js` `TransformInputEditor`（クラスのJSDoc「依存の制約」） |  |  |
| 14-229 | 43「**呼び出し側の責務**：ドラッグ中の判定は」 | ドラッグ中の判定は、反転だけ main.js の performFlip が行う（幅・高さ・角度は位置の欄と同じく拒まない） | 消す:ソース | `js/edit/TransformInputEditor.js` `TransformInputEditor`（クラスのJSDoc「依存の制約」） |  |  |
| 14-230 | 44「**テスト**：`test/edit/TransformInputEditor.test.js`」 | テストは test/edit/TransformInputEditor.test.js | 消す:ソース | `test/edit/TransformInputEditor.test.js` 先頭の責務 |  |  |
| 14-231 | 44「（23件。実物の`VectorModel`・図形」 | テストの件数の記録（23件） | 消す:経緯 |  |  |  |
| 14-232 | 44「実物の`VectorModel`・図形・」 | 実物の VectorModel・図形・ShapeExtentReader・偽の editRecorder（または実物の HistoryManager＋SnapshotAdapter での取り消し1件）で確かめ、保存・書き出しの往復も確かめる | 消す:ソース | `test/edit/TransformInputEditor.test.js` 先頭の責務 |  |  |
| 14-233 | 44「`SpriteSerializer.serialize`の形（」 | SpriteSerializer.serialize の形（formatVersion 5・キーは format・formatVersion・bounds・elements・source の5つ）と、作業データの version 5・キーが format・shapes・version であること（基準点/鍵のキー無し）をテストが確かめる | 消す:ソース | `test/edit/TransformInputEditor.test.js`（378〜384行のassert・コード） |  |  |
| 14-234 | 44「Phase 11-06aで外し、Interrupt 261129_1347で戻した」 | source キーを Phase 11-06a で外し、Interrupt 261129_1347 で戻した記録 | 消す:経緯 |  |  |  |
| 14-235 | 45「**ShapeInserter.js**：作業データの図形を平行移動した」 | ShapeInserter：作業データの図形を平行移動したうえで新しいidで追加し、追加した図形だけを選択する1件の編集操作（貼り付け・複製・インポートの共通処理） | 消す:ソース | `js/edit/ShapeInserter.js` 先頭の責務 |  |  |
| 14-236 | 45「（`insertsAtTarget`が真なら呼び出し側が指定した」 | insertsAtTarget が真なら呼び出し側が指定した入る場所、無ければ描き込む先の場所（行の上・フォルダの中・一番下）、偽・描き込む先なしなら最前面（いちばん外側の末尾）へ追加する | 消す:ソース | `js/edit/ShapeInserter.js` 先頭の責務・`ShapeInserter.insertDocument`（JSDoc） | PROJECT_ARCHITECTURE.md:626 |  |
| 14-237 | 45「Phase 11-03。Phase 11-04bで場所の指定と」 | 入る場所の記述に付く Phase 11-03・Phase 11-04b（場所の指定と「まとまりとして入れる」を足した） | 消す:経緯 |  |  |  |
| 14-238 | 46「**公開メソッド**：`insertDocument(documentData, dx, dy」 | insertDocument(documentData, dx, dy, { place, asUnits })・insertDocumentWithinEdit（同じ引数。記録しない入口） | 消す:ソース | `js/edit/ShapeInserter.js` `ShapeInserter.insertDocument`・`ShapeInserter.insertDocumentWithinEdit`（JSDoc） |  |  |
| 14-239 | 46「（Phase 07-04。記録しない入口。」 | insertDocumentWithinEdit は Phase 07-04 で足し、第4引数は Phase 11-04b で足した | 消す:経緯 |  |  |  |
| 14-240 | 46「呼び出し元は`insertDocument`が`ClipboardController`・」 | insertDocument の呼び出し元は ClipboardController・CanvasFileOperations、insertDocumentWithinEdit の呼び出し元は ClipboardController.duplicateInPlaceWithinEdit のみ | 消す:ソース | `js/edit/ShapeInserter.js` `ShapeInserter`（クラスのJSDoc）・`js/edit/ClipboardController.js` `ClipboardController.duplicateInPlaceWithinEdit`（コード） |  |  |
| 14-241 | 47「**アイテムを保つ（Phase 11-01）**」 | アイテムを保つ：addShapesWithNewIds へ渡し、入れ子（フォルダ）・名前・表示・ロックを保ったまま追加する（フォルダのidも新しく採番される） | 消す:ソース | `js/edit/ShapeInserter.js` `ShapeInserter.insertDocument`（JSDoc「処理順」4.）・`js/core/VectorModel.js` `addShapesWithNewIds`（JSDoc） |  |  |
| 14-242 | 47「**アイテムを保つ（Phase 11-01）**」 | アイテムを保つに付く Phase 11-01 | 消す:経緯 |  |  |  |
| 14-243 | 47「**入る位置（Phase 11-03で「すぐ上」、」 | 入る位置の見出しに付く Phase 11-03・Phase 11-04b の記録 | 消す:経緯 |  |  |  |
| 14-244 | 47「コンストラクタの省ける依存`insertsAtTarget`（既定`false`）が真なら」 | insertsAtTarget（既定 false）が真なら、第4引数 place（省けば null）、無ければ描き込む先の場所へ ItemPlaceRules.insertItemsAt で入る（above＝その行のすぐ上、inside＝フォルダの中の一番上、bottom＝フォルダの中の一番下・いちばん外側の一番下。無ければいちばん外側の末尾） | 消す:ソース | `js/edit/ShapeInserter.js` `ShapeInserter`（`#insertsAtTarget` と `insertDocument` のJSDoc）・`js/core/VectorModel.js` `addShapesWithNewIds`（JSDoc） | PROJECT_ARCHITECTURE.md:626 |  |
| 14-245 | 47「**`insertsAtTarget`が偽なら`place`も使わず常に末尾**」 | insertsAtTarget が偽なら place も使わず常に末尾（いちばん外側の末尾＝最前面） | 消す:ソース | `js/edit/ShapeInserter.js` `ShapeInserter`（`#insertsAtTarget` のJSDoc） |  |  |
| 14-246 | 47「（既存のテスト`ClipboardController.test.js`・」 | insertsAtTarget の既定が偽の理由：既存の ClipboardController のテストが「下の図形を選んで貼り付け・複製すると末尾に入る」値を確かめているため | 移す:JSDoc | `js/edit/ShapeInserter.js` `ShapeInserter`（`#insertsAtTarget` のJSDoc） |  |  |
| 14-247 | 47「**`main.js`だけが`insertsAtTarget: true`で生成する**」 | main.js だけが insertsAtTarget: true で生成する | 消す:ソース | `js/main.js` `new ShapeInserter`（コード） |  |  |
| 14-248 | 47「貼り付け・複製・`Alt`＋ドラッグ・インポートはすべてここを通る。」 | 貼り付け・複製・Alt＋ドラッグ・インポートはすべて ShapeInserter を通る | 消す:ソース | `js/edit/ShapeInserter.js` 先頭の責務 |  |  |
| 14-249 | 47「貼り付け・複製は`ClipboardController`が`place`」 | 貼り付け・複製は ClipboardController が place（resolvePastePlace・resolveDuplicatePlace）と asUnits: true を渡す | 消す:ソース | `js/edit/ClipboardController.js` `ClipboardController`（クラスのJSDoc）・`paste`・`duplicate`（コード） |  |  |
| 14-250 | 47「インポート（`CanvasFileOperations`）は引数なし」 | インポート（CanvasFileOperations）は引数なし（place・asUnits を使わない）で、描き込む先の3つの形へ入り、図形が1つも無いファイルは何もしない（noShapes） | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスのJSDoc 手順5・`#classifyRead`） |  |  |
| 14-251 | 47「**`asUnits`**：偽（既定）なら図形が0個」 | asUnits：偽（既定）なら図形が0個（フォルダだけ）で何もしない。真ならフォルダだけ（空のフォルダを含む）でも入れ、0件の判定は result.items.length === 0、入れたいちばん外側のフォルダも選ばれる | 消す:ソース | `js/edit/ShapeInserter.js` `ShapeInserter.insertDocument`（JSDoc）・`js/core/VectorModel.js` `addShapesWithNewIds`（JSDoc） |  |  |
| 14-252 | 47「貼り付け・複製の前の`applyMode(SELECT)`は」 | 貼り付け・複製の前の applyMode(SELECT) は clearSelection を通るため描き込む先は残る | 消す:ソース | `js/core/VectorModel.js` `clearSelection`（JSDoc「描き込む先は残る」）・`js/main.js` `ensureSelectMode`（JSDoc） |  |  |
| 14-253 | 47「`translate`は平らな図形`result.shapes`」 | translate は平らな図形 result.shapes（result.items の図形と同じインスタンス）に対して行う | 消す:ソース | `js/edit/ShapeInserter.js` `ShapeInserter.insertDocument`（JSDoc「処理順」4.） |  |  |
| 14-254 | 47「`InsertResult`に`inserted: boolean`（」 | InsertResult に inserted: boolean（図形かフォルダを1つ以上入れたか。どの経路でも必ず持つ）がある | 消す:ソース | `js/edit/ShapeInserter.js` `InsertResult`（typedef） |  |  |
| 14-255 | 47「を足した（`ok`・`insertedIds`・`skipped`・`error`は今までどおり）」 | inserted を足した・ok・insertedIds・skipped・error は今までどおり（過去との比較） | 消す:経緯 |  |  |  |
| 14-256 | 47「`ClipboardController`は成否を`inserted`で見る。」 | ClipboardController は成否を inserted で見る | 消す:ソース | `js/edit/ClipboardController.js` `ClipboardController.paste`・`duplicate`（コード） |  |  |
| 14-257 | 48「**契約**：履歴へは1件以上追加した場合のみ1件記録する。」 | 履歴へは1件以上追加した場合のみ1件記録する。documentData を書き換えない。進行中の入力操作の中断・モード切り替えは行わない | 消す:ソース | `js/edit/ShapeInserter.js` `ShapeInserter`（クラスのJSDoc）・`ShapeInserter.insertDocument`（JSDoc） |  |  |
| 14-258 | 48「`insertDocumentWithinEdit`は本体を`insertDocument`と共有し」 | insertDocumentWithinEdit は本体を insertDocument と共有し（非公開の #insert）、beginEdit()/commitEdit() を呼ばない（呼び出し側が開いている編集操作の中で呼ぶ。Alt+ドラッグでは InputTracker のドラッグの編集操作の中。入れ子にしない）。戻り値は同じ InsertResult | 消す:ソース | `js/edit/ShapeInserter.js` `ShapeInserter.insertDocumentWithinEdit`（JSDoc） |  |  |
| 14-259 | 48「テスト：`test/edit/ShapeInserter.insertTarget.test.js`」 | テストは test/edit/ShapeInserter.insertTarget.test.js | 消す:ソース | `test/edit/ShapeInserter.insertTarget.test.js` 先頭の責務 |  |  |
| 14-260 | 48「（17件。Phase 11-04bで7件を足した＝」 | テストの件数の記録（17件）と Phase 11-04b で7件を足した記録 | 消す:経緯 |  |  |  |
| 14-261 | 48「`place`の優先・`insertsAtTarget`偽で`place`無視」 | place の優先・insertsAtTarget 偽で place 無視・asUnits でフォルダだけが入り記録1件・asUnits 偽は何も起きない・inserted の真偽・記録しない入口をテストが確かめる | 消す:ソース | `test/edit/ShapeInserter.insertTarget.test.js`（234〜292行のテスト名） |  |  |
| 14-262 | 3「`SnapshotAdapter`は選択モード以外でも動き」 | SnapshotAdapter は選択モード以外でも動く | 移す:JSDoc | `js/edit/SnapshotAdapter.js` `SnapshotAdapter` |  |  |
| 14-263 | 4「`SpriteSerializer`・`CodeExporter`」 | CanvasFileOperations は SpriteSerializer・CodeExporter・FileContentReader も import する | 消す:ソース | `js/edit/CanvasFileOperations.js` import（コード） |  |  |
| 14-264 | 4「`shouldRestoreSelection`・`prepareSwitch`」 | 注入関数の名前：shouldRestoreSelection（SnapshotAdapter）・prepareSwitch（CanvasLibrary）・prepareInsert（CanvasFileOperations） | 消す:ソース | `js/edit/SnapshotAdapter.js` `SnapshotAdapter`（クラスのJSDoc）・`js/edit/CanvasLibrary.js` `CanvasLibrary.constructor`（`@param deps.prepareSwitch`）・`js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスのJSDoc 手順4） |  |  |
| 14-265 | 4「`PathJoiner`・`PathCornerEditor`・`PathVertexEditor`」 | edit/ で shapes/ を import するのは PathJoiner・PathCornerEditor・PathVertexEditor・PathSplitEditor・EndpointSnapper の5つだけ（件数と一覧） | 消す:ソース | `js/edit/*.js` import（コード） |  |  |
| 14-266 | 4「の17個だけで、他のクラスは」 | edit/ から core/ を import するのは NudgeEditor ほか17個のクラスだけ（件数と一覧） | 消す:ソース | `js/edit/*.js` import（コード） |  |  |
