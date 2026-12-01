# 本体1章 フォルダ構成図（後半：wiring/〜_log/）と「存在しないもの」の段落の行き先の表

* 元の資料: `./PROJECT_ARCHITECTURE.md`
* 表が覆う行の範囲: 119〜375行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| A1-501 | 119 | wiring/ フォルダの行（構成図） | 残す:1章 |  |  |  |
| A1-502 | 120「表示の配線（ステータスバーの座標」 | DisplayWiringの責務（ステータスバー・表示切り替え・スナップ・⛶・Tabでの左右パネルと?devウィンドウの表示のbodyクラス同期） | 消す:ソース | `js/wiring/DisplayWiring.js` 先頭・クラスのJSDoc・本文のJSDoc（body のクラス float-windows-hidden） |  |  |
| A1-503 | 120「main.jsから切り出した」 | main.jsから切り出したという経緯 | 消す:経緯 |  |  |  |
| A1-504 | 120「main.jsだけが使う」 | 使うのはmain.jsだけ（importの向き） | 消す:ソース | `js/main.js` のimport（コード） |  |  |
| A1-505 | 121「図形の一覧の配線（`model.on」 | ItemListWiringの責務（購読・1フレーム1回の同期・行の押下・ホバー・名前編集・サムネイル・行のドラッグ・描き込む先の印の橋渡し） | 消す:ソース | `js/wiring/ItemListWiring.js` 先頭・コンストラクタのJSDoc |  |  |
| A1-506 | 121「Phase 11-02・11-03。」 | 足したPhaseと章の参照 | 消す:経緯 |  |  |  |
| A1-507 | 121「Phase 11-04aで、フォルダ」 | フォルダの行・三角・フォルダを作るボタン・フォルダの行を含む選択の橋渡し（GroupEditorを注入）という今の中身 | 消す:ソース | `js/wiring/ItemListWiring.js` コンストラクタの@param groupEditor・三角のクリックを処理するメソッドのJSDoc |  |  |
| A1-508 | 121「Phase 11-04aで、」 | Phase 11-04aで足したという経緯 | 消す:経緯 |  |  |  |
| A1-509 | 121「Phase 11-04bで、行のドラ」 | 行のドラッグの注入の名前（getRows等）・resolveInsertMarkの結果をresolveRowViewsへ渡す形・applyRowDropの注入という今の中身 | 消す:ソース | `js/wiring/ItemListWiring.js` コンストラクタのJSDoc・本文（コード） |  |  |
| A1-510 | 121「Phase 11-04bで、」 | Phase 11-04bで変えたという経緯 | 消す:経緯 |  |  |  |
| A1-511 | 121「Phase 11-05で、目・鍵のア」 | 目・鍵のクリックの橋渡し（ItemStateEditorを注入）とキャンバス切り替えでその行だけの表示の記憶を消す今の中身 | 消す:ソース | `js/wiring/ItemListWiring.js` コンストラクタの@param itemStateEditor・キャンバス切り替えのコメント |  |  |
| A1-512 | 121「Phase 11-05で、」 | Phase 11-05で足したという経緯 | 消す:経緯 |  |  |  |
| A1-513 | 121「Phase 12-04：依存`com」 | compoundPathEditorを注入で受け、sync内のrenderCompoundButtonでボタンの状態を反映し切り替えを橋渡しする今の中身 | 消す:ソース | `js/wiring/ItemListWiring.js` 先頭・@param compoundPathEditor・sync（コード） |  |  |
| A1-514 | 121「Phase 12-04：」 | Phase 12-04で足したという経緯 | 消す:経緯 |  |  |  |
| A1-515 | 121「Phase 13-01：`Resiz」 | ResizeObserverが使えるときだけパネルの大きさの変化で同期を予約する今の中身（サムネイルを描く理由を含む） | 消す:ソース | `js/wiring/ItemListWiring.js` コンストラクタ内のコメントとコード |  |  |
| A1-516 | 121「Phase 13-01：」 | Phase 13-01で足した経緯と3章32.の参照 | 消す:経緯 |  |  |  |
| A1-517 | 121「main.jsだけが使う」 | 使うのはmain.jsだけ（importの向き） | 消す:ソース | `js/main.js` のimport（コード） |  |  |
| A1-518 | 122「一覧の行のドラッグの進行（`Drag」 | ItemListRowDragの責務（DragTracker・自動スクロールのrequestAnimationFrame・取りやめ。判定・計算はListDragRules・ItemListRules） | 消す:ソース | `js/wiring/ItemListRowDrag.js` 先頭・クラスのJSDoc |  |  |
| A1-519 | 122「Phase 11-03。3章28.」 | 足したPhaseと章の参照 | 消す:経緯 |  |  |  |
| A1-520 | 122「wiring/ItemListWir」 | 使うのはItemListWiringだけ（importの向き） | 消す:ソース | `js/wiring/ItemListWiring.js` のimport（コード） |  |  |
| A1-521 | 122「Phase 11-04bで、動かすま」 | 動かすまとまり・ドロップ位置・線の判定をListDragRulesの新しい関数へ替え、フォルダの出し入れに対応したという変更の記録 | 消す:経緯 |  |  |  |
| A1-522 | 123「右のパネルの列の配線（見出しの`cl」 | SidePanelWiringの責務（見出しの折りたたみ・境目のドラッグ・高さの配分と、保存しない一時的な状態。判定はSidePanelLayoutRules、DOMはSidePanelColumn。DragTrackerを自分で生成して持つ。公開はrelayout()・isDragging()） | 消す:ソース | `js/wiring/SidePanelWiring.js` 先頭・クラスのJSDoc（公開は…のみ・DragTrackerは自分で生成） |  |  |
| A1-523 | 123「Phase 13-01。3章32.」 | 足したPhaseと章の参照 | 消す:経緯 |  |  |  |
| A1-524 | 123「main.jsだけが使う」 | 使うのはmain.jsだけ（importの向き） | 消す:ソース | `js/main.js` のimport（コード） |  |  |
| A1-525 | 124「メニューバーの配線と開閉の状態」 | MenuBarWiringの責務（配線と開いているメニューの保持。判定はMenuBarRules・MenuItemRules、DOMはMenuBar、項目の処理は注入された関数。ほかのwiringのインスタンスを受けない） | 消す:ソース | `js/wiring/MenuBarWiring.js` 先頭・クラスのJSDoc |  |  |
| A1-526 | 124「main.jsだけが使う」 | 使うのはmain.jsだけ（importの向き） | 消す:ソース | `js/main.js` のimport（コード） |  |  |
| A1-527 | 124「3章33.」 | 章の参照 | 消す:経緯 |  |  |  |
| A1-528 | 125「左のツールバーの選択・頂点の選択のボ」 | ToolIconWiringの責務（選択・頂点の選択のボタンへスプライトJSを描いた<canvas>を入れる。起動時に1回） | 消す:ソース | `js/wiring/ToolIconWiring.js` 先頭・クラスのJSDoc（起動時に1回だけ呼ぶ） |  |  |
| A1-529 | 125「main.jsだけが使う」 | 使うのはmain.jsだけ（importの向き） | 消す:ソース | `js/main.js` のimport（コード） |  |  |
| A1-530 | 126 | edit/ フォルダの行（構成図） | 残す:1章 |  |  |  |
| A1-531 | 127「図形一式の追加の手順」 | ShapeInserterの責務（図形一式の追加の手順） | 消す:ソース | `js/edit/ShapeInserter.js` 先頭 |  |  |
| A1-532 | 127「Phase 11-04bで、入る場所」 | 入る場所の引数place・まとまりとして入れるasUnits・戻り値InsertResult.insertedという今の中身 | 消す:ソース | `js/edit/ShapeInserter.js` InsertResult・insertのJSDoc（place・asUnits） |  |  |
| A1-533 | 127「Phase 11-04bで、」 | Phase 11-04bで足したという経緯と3章7.の参照 | 消す:経緯 |  |  |  |
| A1-534 | 128 | PathJoiner.js のファイル名だけの行 | 消す:ソース | `js/edit/PathJoiner.js`（コード） |  |  |
| A1-535 | 129「吸い付きの手順（結合する吸い付きの照」 | EndpointSnapperの責務（吸い付きの照会・反映、吸い付くだけを結合として扱わない関門#toUsableSnap） | 消す:ソース | `js/edit/EndpointSnapper.js` 先頭・クラスのJSDoc |  |  |
| A1-536 | 129「Phase 12-03」 | 足したPhaseの参照 | 消す:経緯 |  |  |  |
| A1-537 | 130「コピー・切り取り・貼り付け・複製（`」 | ClipboardControllerの責務（コピー・切り取り・貼り付け・複製の手順）とフォルダの形を保つこと・自分のコピーの見分けgetCanvasId | 消す:ソース | `js/edit/ClipboardController.js` 先頭・コンストラクタの@param getCanvasId・クラスのJSDoc |  |  |
| A1-538 | 130「メニューの押せる/押せない用の照会`」 | canCopy()・canCut()の照会（キーの経路と同じ判定。依存canDeleteSelection） | 消す:ソース | `js/edit/ClipboardController.js` canCopy・canCut・@param canDeleteSelection |  |  |
| A1-539 | 130「切り取りと`Alt`+ドラッグの複製」 | 切り取りとAlt+ドラッグの複製は変えられるものだけを写す（RemovalRules）という今の中身 | 消す:ソース | `js/edit/ClipboardController.js` クラスのJSDoc（resolveRemoval） |  |  |
| A1-540 | 130「Phase 11-04bで、」 | Phase 11-04bで変えた・足した経緯と3章7.の参照 | 消す:経緯 |  |  |  |
| A1-541 | 130「Phase 11-05で、」 | Phase 11-05で変えた経緯と3章7.の参照 | 消す:経緯 |  |  |  |
| A1-542 | 131 | StylePanelRules.js のファイル名だけの行 | 消す:ソース | `js/edit/StylePanelRules.js`（コード） |  |  |
| A1-543 | 132「オプションバーでの色・太さ・有無の変」 | ShapeStyleEditorの責務（オプションバーでの色・太さ・有無の変更の手順） | 消す:ソース | `js/edit/ShapeStyleEditor.js` 先頭 |  |  |
| A1-544 | 132「選択中の変えられる図形を`Compo」 | 選択中の変えられる図形をresolveStyleTargetsで複合パスの一番下の図形へ読み替えて表示・反映する今の中身 | 消す:ソース | `js/edit/ShapeStyleEditor.js` 先頭（複合パスの中の図形は一番下の図形へ）・resolveStyleTargetsのimport（コード） |  |  |
| A1-545 | 132「Phase 12-04：」 | Phase 12-04と3章13.・31.の参照 | 消す:経緯 |  |  |  |
| A1-546 | 133「スポイトの待ち受けの状態と、手本の図」 | StyleEyedropperの責務（待ち受けの状態と手本の図形からの取り込みの手順） | 消す:ソース | `js/edit/StyleEyedropper.js` 先頭 |  |  |
| A1-547 | 133「省ける依存`getCompoundP」 | 省ける依存getCompoundPathsを受け、複合パスの中の図形は複合パスのスタイルを拾う今の中身 | 消す:ソース | `js/edit/StyleEyedropper.js` 先頭・コンストラクタのJSDoc（getCompoundPaths） |  |  |
| A1-548 | 133「Phase 12-04：」 | Phase 12-04と3章16.・31.の参照 | 消す:経緯 |  |  |  |
| A1-549 | 134 | ShapeOrderRules.js のファイル名だけの行 | 消す:ソース | `js/edit/ShapeOrderRules.js`（コード） |  |  |
| A1-550 | 135「重なり順のキー（`apply`。メニ」 | ShapeOrderEditorの責務（apply・canApply(operation)・moveTo(ids, place)の1件の編集操作の手順）。選んでいるまとまりを単位に兄弟の並びごとに動かす | 消す:ソース | `js/edit/ShapeOrderEditor.js` 先頭・クラスのJSDoc・canApply |  |  |
| A1-551 | 135「Phase 11-04aで、選んでい」 | 選んでいるまとまりを単位に兄弟の並びごとに動かす形へ変えたという経緯と3章14.の参照 | 消す:経緯 |  |  |  |
| A1-552 | 135「Phase 11-04b。`appl」 | Phase 11-04bで追加・applyOrderを消したという経緯 | 消す:経緯 |  |  |  |
| A1-553 | 136「フォルダをまとめる・解除・空のフォル」 | GroupEditorの責務（まとめる・解除・空のフォルダ・選んでいるまとまりの削除。beginEdit／commitEditを自分で挟む。入れ子の変更はVectorModel.rearrangeItemsだけ。削除はRemovalRulesに従い変えられないものを残す。canGroupSelection・canUngroupSelection） | 消す:ソース | `js/edit/GroupEditor.js` 先頭・クラスのJSDoc・canGroupSelection・canUngroupSelection |  |  |
| A1-554 | 136「Phase 11-04a。3章14.」 | 足したPhaseと章の参照 | 消す:経緯 |  |  |  |
| A1-555 | 136「Phase 11-05。3章6.」 | 足したPhaseと章の参照 | 消す:経緯 |  |  |  |
| A1-556 | 137「フォルダの複合パスの切り替え（複合パ」 | CompoundPathEditorの責務（beginEdit → setGroupCompound → commitEditの1件の編集操作。受理の判定は呼び出し側） | 消す:ソース | `js/edit/CompoundPathEditor.js` 先頭・クラスのJSDoc |  |  |
| A1-557 | 137「Phase 12-04。3章31.」 | 足したPhaseと章の参照 | 消す:経緯 |  |  |  |
| A1-558 | 138「図形の一覧での名前の変更（1件の編集」 | ItemRenameEditorの責務（beginEdit → renameItem → commitEdit） | 消す:ソース | `js/edit/ItemRenameEditor.js` 先頭 |  |  |
| A1-559 | 138「Phase 11-02。3章28.」 | 足したPhaseと章の参照 | 消す:経緯 |  |  |  |
| A1-560 | 139「アイテムの表示・ロックの切り替え（目」 | ItemStateEditorの責務（表示・ロックの切り替えの手順、その行だけの表示にする前の表示の一時的な記憶、modelはgetItems・setItemStatesだけを使う） | 消す:ソース | `js/edit/ItemStateEditor.js` 先頭・クラスのJSDoc |  |  |
| A1-561 | 139「Phase 11-05。3章28.」 | 足したPhaseと章の参照 | 消す:経緯 |  |  |  |
| A1-562 | 140「矢印キーでの微調整と位置の数値入力の」 | NudgeEditorの責務（選択中の変えられる図形・選んだ頂点を指定量だけ動かす1件の編集操作。微調整と位置の数値入力の両方が使う） | 消す:ソース | `js/edit/NudgeEditor.js` 先頭 |  |  |
| A1-563 | 141「オプションバーの位置の欄（X・Y）に」 | PositionInputRulesの責務（位置の欄に出す内容と入力値から動かす量を求める規則。状態なし。importはStatusReadoutRulesのみ。PositionInputEditorから使う） | 消す:ソース | `js/edit/PositionInputRules.js` 先頭・import（コード） |  |  |
| A1-564 | 141「入力の数値の判定3行は`Transf」 | 入力の数値の判定3行が、TransformInputRulesの非公開parseInputNumberにもあるという重複の注意 | 移す:JSDoc | `js/edit/PositionInputRules.js` `resolvePositionDelta`（`js/edit/TransformInputRules.js`の非公開`parseInputNumber`との重複を書く） |  |  |
| A1-565 | 141「（3章27.）」 | 章の参照 | 消す:経緯 |  |  |  |
| A1-566 | 142「位置の数値入力（選択中の変えられる図」 | PositionInputEditorの責務（欄の値の位置へ動かす1件の編集操作。移動と記録はNudgeEditorへ。図形は線を含まない外枠の上の基準点、頂点は選んだ頂点全体の範囲の左上） | 消す:ソース | `js/edit/PositionInputEditor.js` 先頭・ReferencePointRulesのimport（コード） |  |  |
| A1-567 | 142「Phase 10-03」 | 足したPhaseの参照 | 消す:経緯 |  |  |  |
| A1-568 | 143「幅・高さ・角度・反転の数値入力の規則」 | TransformInputRulesの責務（押せる条件・表示内容・入力から求める変換。状態なし。importはStatusReadoutRules・toScaleTransform・toRotationTransformのみ。TransformInputEditor・main.js（FLIP_AXIS）から使う） | 消す:ソース | `js/edit/TransformInputRules.js` 先頭・import（コード）・main.js のimport FLIP_AXIS（コード） |  |  |
| A1-569 | 143「Phase 10-03。3章27.」 | 足したPhaseと章の参照 | 消す:経緯 |  |  |  |
| A1-570 | 144「幅・高さ・角度・反転の数値入力（選択」 | TransformInputEditorの責務（基準点を動かさず変形する1件の編集操作の手順と、大きさ・変形のまとまりの表示内容の照会） | 消す:ソース | `js/edit/TransformInputEditor.js` 先頭 |  |  |
| A1-571 | 144「Phase 10-03。3章27.」 | 足したPhaseと章の参照 | 消す:経緯 |  |  |  |
| A1-572 | 145「整列・分布の操作の値（8操作）と、操」 | ShapeAlignRulesの責務（8操作の値と図形ごとの移動量・押せるかの規則。状態なし・importなし。ShapeAlignEditorから使う） | 消す:ソース | `js/edit/ShapeAlignRules.js` 先頭・import（コード） |  |  |
| A1-573 | 146「整列・分布（選択中の変えられる図形の」 | ShapeAlignEditorの責務（1件の編集操作の手順と8操作の可否の照会。移動と記録はVectorModel.moveShapesByとbeginEdit／commitEditの対） | 消す:ソース | `js/edit/ShapeAlignEditor.js` 先頭・クラスのJSDoc（modelはmoveShapesByだけ） |  |  |
| A1-574 | 147「角の切り替えと区間の切り替え（頂点の」 | PathCornerEditorの責務（角・区間の切り替えの1件の編集操作と角のまとまりの表示内容の照会。規則はPathCornerRules・PathSegmentKindRules、対象の集め方はVertexTargetRules） | 消す:ソース | `js/edit/PathCornerEditor.js` 先頭・importの記述 |  |  |
| A1-575 | 148「点の追加（ダブルクリックした区間の上」 | PathVertexEditorの責務（点の追加・削除の1件の編集操作と削除できるかの照会。規則はPathVertexRules、対象の集め方はVertexTargetRules） | 消す:ソース | `js/edit/PathVertexEditor.js` 先頭・canRemoveSelectedVertices |  |  |
| A1-576 | 148「Phase 12-01。3章29.」 | 足したPhaseと章の参照 | 消す:経緯 |  |  |  |
| A1-577 | 149「分割（選んだ切れる点で線を切り分ける」 | PathSplitEditorの責務（分割・区間の削除の1件の編集操作と押せるかの照会。規則はPathSplitRules、対象の集め方はVertexTargetRules） | 消す:ソース | `js/edit/PathSplitEditor.js` 先頭・クラスのJSDoc |  |  |
| A1-578 | 149「Phase 12-02。3章30.」 | 足したPhaseと章の参照 | 消す:経緯 |  |  |  |
| A1-579 | 150「選択中の変えられる図形・見えている全」 | ShapeExtentReaderの責務（選択中・見えている全図形・選択中の1つずつ・渡された図形1つの外枠と、選択中の線を含まない外枠の照会。getShapeBounds(shape)。選択の外枠は変えられる図形だけから、全図形の外枠は見えている図形だけから） | 消す:ソース | `js/edit/ShapeExtentReader.js` 先頭・getShapeBounds |  |  |
| A1-580 | 150「この外枠の上の基準点が位置の欄・幅・」 | 線を含まない外枠の上の基準点が位置の欄・幅・高さ・角度・反転の基準になる（基準点の持ち主の説明） | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor`（クラスのJSDoc「図形は線を含まない外枠の上の基準点…を位置とする」）・`js/edit/TransformInputEditor.js` `TransformInputEditor`（クラスのJSDoc「変換の動かない点は、外枠の上の基準点」（幅・高さ・角度・反転）） |  |  |
| A1-581 | 150「Phase 10-01。」 | Phase 10-01・10-03・11-02・11-05で足した・変えた経緯 | 消す:経緯 |  |  |  |
| A1-582 | 151 | SnapshotAdapter.js のファイル名だけの行 | 消す:ソース | `js/edit/SnapshotAdapter.js`（コード） |  |  |
| A1-583 | 152 | CanvasLibrary.js のファイル名だけの行 | 消す:ソース | `js/edit/CanvasLibrary.js`（コード） |  |  |
| A1-584 | 153 | CanvasFileOperations.js のファイル名だけの行 | 消す:ソース | `js/edit/CanvasFileOperations.js`（コード） |  |  |
| A1-585 | 154 | io/ フォルダの行（構成図） | 残す:1章 |  |  |  |
| A1-586 | 155 | DocumentSerializer.js のファイル名だけの行 | 消す:ソース | `js/io/DocumentSerializer.js`（コード） |  |  |
| A1-587 | 156 | CanvasStorage.js のファイル名だけの行 | 消す:ソース | `js/io/CanvasStorage.js`（コード） |  |  |
| A1-588 | 157 | DocumentFileIO.js のファイル名だけの行 | 消す:ソース | `js/io/DocumentFileIO.js`（コード） |  |  |
| A1-589 | 158 | SpriteSerializer.js のファイル名だけの行 | 消す:ソース | `js/io/SpriteSerializer.js`（コード） |  |  |
| A1-590 | 159 | CodeExporter.js のファイル名だけの行 | 消す:ソース | `js/io/CodeExporter.js`（コード） |  |  |
| A1-591 | 160 | FileContentReader.js のファイル名だけの行 | 消す:ソース | `js/io/FileContentReader.js`（コード） |  |  |
| A1-592 | 161 | DrawElementReader.js のファイル名だけの行 | 消す:ソース | `js/io/DrawElementReader.js`（コード） |  |  |
| A1-593 | 162 | check/ フォルダの行（構成図） | 残す:1章 |  |  |  |
| A1-594 | 163 | SpriteCheckPage.js のファイル名だけの行 | 消す:ソース | `js/check/SpriteCheckPage.js`（コード） |  |  |
| A1-595 | 164 | SpriteCheckCanvas.js のファイル名だけの行 | 消す:ソース | `js/check/SpriteCheckCanvas.js`（コード） |  |  |
| A1-596 | 165 | SpriteCheckInspector.js のファイル名だけの行 | 消す:ソース | `js/check/SpriteCheckInspector.js`（コード） |  |  |
| A1-597 | 166 | asset/ フォルダの行（構成図） | 残す:1章 |  |  |  |
| A1-598 | 167「WEBアイコン（ブラウザのタブなどに」 | asset/icon/ の責務（WEBアイコンの置き場。4つのPNG）。フォルダ単位の責務 | 残す:1章 |  |  |  |
| A1-599 | 167「OZ Engine の土台の ass」 | OZ Engine の土台のassets/icon/の4つのPNGを中身を変えずにコピーしたという出どころ | 消す:経緯 |  |  |  |
| A1-600 | 167「index.html・sprite-」 | asset/icon/ を使うのはindex.html・sprite-check.htmlの<link>だけ。JSからはimportしない | 消す:ソース | `index.html`・`sprite-check.html` の<link>（コード） |  |  |
| A1-601 | 168「ツールのアイコンの仮のスプライトJS」 | asset/sprite/ の責務（ツールのアイコンのスプライトJSの置き場。select-arrow.js・vertex-arrow.js）。フォルダ単位の責務 | 残す:1章 |  |  |  |
| A1-602 | 168「本アプリの書き出し（CodeExpo」 | 本アプリの書き出しが作った生成物なので手で書き換えない・何もimportしない | 消す:ソース | `asset/sprite/select-arrow.js` 先頭のコメント（OZ Vector Editor が出力したスプライト・他のファイルに依存しない） |  |  |
| A1-603 | 168「wiring/ToolIconWir」 | asset/sprite/ を使うのはToolIconWiringだけ（importの向き） | 消す:ソース | `js/wiring/ToolIconWiring.js` のimport（コード） |  |  |
| A1-604 | 169「自動テスト（node --test 」 | test/ の責務（自動テストの置き場。node --testでのみ実行。index.html・js/からは参照しない。中はjs/の構成に合わせる） | 残す:1章 |  |  |  |
| A1-605 | 170 | test/core/ フォルダの行（構成図。中はjs/の構成に合わせる） | 消す:ソース | `test/core/`（コード） |  |  |
| A1-606 | 171 | test/core/CursorShapeRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/CursorShapeRules.test.js`（コード） |  |  |
| A1-607 | 172 | test/core/DisplayState.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/DisplayState.test.js`（コード） |  |  |
| A1-608 | 173 | test/core/EditableHit.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/EditableHit.test.js`（コード） |  |  |
| A1-609 | 174 | test/core/CompoundPathRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/CompoundPathRules.test.js`（コード） |  |  |
| A1-610 | 175 | test/core/CompoundPathRenderer.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/CompoundPathRenderer.test.js`（コード） |  |  |
| A1-611 | 176 | test/core/GridSpacingRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/GridSpacingRules.test.js`（コード） |  |  |
| A1-612 | 177 | test/core/GroupCollapseRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/GroupCollapseRules.test.js`（コード） |  |  |
| A1-613 | 178 | test/core/GroupCommandRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/GroupCommandRules.test.js`（コード） |  |  |
| A1-614 | 179 | test/core/GroupCommandRules.compound.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/GroupCommandRules.compound.test.js`（コード） |  |  |
| A1-615 | 180 | test/core/GroupSelectionRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/GroupSelectionRules.test.js`（コード） |  |  |
| A1-616 | 181 | test/core/GroupTreeRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/GroupTreeRules.test.js`（コード） |  |  |
| A1-617 | 182 | test/core/HistoryManager.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/HistoryManager.test.js`（コード） |  |  |
| A1-618 | 183 | test/core/InputModes.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/InputModes.test.js`（コード） |  |  |
| A1-619 | 184 | test/core/InsertTargetRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/InsertTargetRules.test.js`（コード） |  |  |
| A1-620 | 185 | test/core/ItemListRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ItemListRules.test.js`（コード） |  |  |
| A1-621 | 186 | test/core/ItemAttributeRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ItemAttributeRules.test.js`（コード） |  |  |
| A1-622 | 187 | test/core/ItemAttributeRules.compound.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ItemAttributeRules.compound.test.js`（コード） |  |  |
| A1-623 | 188 | test/core/ItemPlaceRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ItemPlaceRules.test.js`（コード） |  |  |
| A1-624 | 189 | test/core/ItemRowRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ItemRowRules.test.js`（コード） |  |  |
| A1-625 | 190 | test/core/ItemRowRules.compound.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ItemRowRules.compound.test.js`（コード） |  |  |
| A1-626 | 191 | test/core/ItemStateRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ItemStateRules.test.js`（コード） |  |  |
| A1-627 | 192 | test/core/ItemTreeRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ItemTreeRules.test.js`（コード） |  |  |
| A1-628 | 193 | test/core/KeyboardShortcuts.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/KeyboardShortcuts.test.js`（コード） |  |  |
| A1-629 | 194 | test/core/KeyboardShortcuts.keydown.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/KeyboardShortcuts.keydown.test.js`（コード） |  |  |
| A1-630 | 195 | test/core/KeyboardShortcuts.group.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/KeyboardShortcuts.group.test.js`（コード） |  |  |
| A1-631 | 196 | test/core/KeyboardShortcuts.menu.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/KeyboardShortcuts.menu.test.js`（コード） |  |  |
| A1-632 | 197 | test/core/ListDragRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ListDragRules.test.js`（コード） |  |  |
| A1-633 | 198 | test/core/ListScrollRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ListScrollRules.test.js`（コード） |  |  |
| A1-634 | 199 | test/core/ListSelectionRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ListSelectionRules.test.js`（コード） |  |  |
| A1-635 | 200 | test/core/MenuBarRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/MenuBarRules.test.js`（コード） |  |  |
| A1-636 | 201 | test/core/MenuItemRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/MenuItemRules.test.js`（コード） |  |  |
| A1-637 | 202 | test/core/MoveDirectionRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/MoveDirectionRules.test.js`（コード） |  |  |
| A1-638 | 203 | test/core/NudgeTargetRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/NudgeTargetRules.test.js`（コード） |  |  |
| A1-639 | 204 | test/core/PointHitRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/PointHitRules.test.js`（コード） |  |  |
| A1-640 | 205 | test/core/PointHitRules.compound.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/PointHitRules.compound.test.js`（コード） |  |  |
| A1-641 | 206 | test/core/PressActionRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/PressActionRules.test.js`（コード） |  |  |
| A1-642 | 207 | test/core/RemovalRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/RemovalRules.test.js`（コード） |  |  |
| A1-643 | 208 | test/core/ReferencePointRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ReferencePointRules.test.js`（コード） |  |  |
| A1-644 | 209 | test/core/RotationRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/RotationRules.test.js`（コード） |  |  |
| A1-645 | 210 | test/core/RulerTickRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/RulerTickRules.test.js`（コード） |  |  |
| A1-646 | 211 | test/core/ScaleHandleRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ScaleHandleRules.test.js`（コード） |  |  |
| A1-647 | 212 | test/core/SelectionRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/SelectionRules.test.js`（コード） |  |  |
| A1-648 | 213 | test/core/ShapeFactory.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ShapeFactory.test.js`（コード） |  |  |
| A1-649 | 214 | test/core/SidePanelLayoutRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/SidePanelLayoutRules.test.js`（コード） |  |  |
| A1-650 | 215 | test/core/SoloVisibilityRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/SoloVisibilityRules.test.js`（コード） |  |  |
| A1-651 | 216 | test/core/SpriteFitRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/SpriteFitRules.test.js`（コード） |  |  |
| A1-652 | 217 | test/core/StatusReadoutRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/StatusReadoutRules.test.js`（コード） |  |  |
| A1-653 | 218 | test/core/ThumbnailRenderer.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ThumbnailRenderer.test.js`（コード） |  |  |
| A1-654 | 219 | test/core/ThumbnailRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ThumbnailRules.test.js`（コード） |  |  |
| A1-655 | 220 | test/core/ToolRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ToolRules.test.js`（コード） |  |  |
| A1-656 | 221 | test/core/TransformInputSettings.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/TransformInputSettings.test.js`（コード） |  |  |
| A1-657 | 222 | test/core/UnitSnapRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/UnitSnapRules.test.js`（コード） |  |  |
| A1-658 | 223 | test/core/UnitSnapSettings.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/UnitSnapSettings.test.js`（コード） |  |  |
| A1-659 | 224 | test/core/VectorModel.items.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.items.test.js`（コード） |  |  |
| A1-660 | 225 | test/core/VectorModel.itemStates.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.itemStates.test.js`（コード） |  |  |
| A1-661 | 226 | test/core/VectorModel.collapse.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.collapse.test.js`（コード） |  |  |
| A1-662 | 227 | test/core/VectorModel.addPlace.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.addPlace.test.js`（コード） |  |  |
| A1-663 | 228 | test/core/VectorModel.groupSelection.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.groupSelection.test.js`（コード） |  |  |
| A1-664 | 229 | test/core/VectorModel.insertTarget.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.insertTarget.test.js`（コード） |  |  |
| A1-665 | 230 | test/core/VectorModel.rearrangeItems.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.rearrangeItems.test.js`（コード） |  |  |
| A1-666 | 231 | test/core/VectorModel.renameItem.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.renameItem.test.js`（コード） |  |  |
| A1-667 | 232 | test/core/VectorModel.replaceDraft.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.replaceDraft.test.js`（コード） |  |  |
| A1-668 | 233 | test/core/VectorModel.replaceShape.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.replaceShape.test.js`（コード） |  |  |
| A1-669 | 234 | test/core/VectorModel.replaceShapesKeepingIds.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.replaceShapesKeepingIds.test.js`（コード） |  |  |
| A1-670 | 235 | test/core/VectorModel.selectedVertices.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.selectedVertices.test.js`（コード） |  |  |
| A1-671 | 236 | test/core/VectorModel.snapPoint.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.snapPoint.test.js`（コード） |  |  |
| A1-672 | 237 | test/core/VectorModel.snapPointVertex.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.snapPointVertex.test.js`（コード） |  |  |
| A1-673 | 238 | test/core/VectorModel.style.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.style.test.js`（コード） |  |  |
| A1-674 | 239 | test/core/VectorModel.compound.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.compound.test.js`（コード） |  |  |
| A1-675 | 240 | test/core/VectorModel.moveShapesBy.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.moveShapesBy.test.js`（コード） |  |  |
| A1-676 | 241 | test/core/VectorModel.updateVertices.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VectorModel.updateVertices.test.js`（コード） |  |  |
| A1-677 | 242 | test/core/VertexDragRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VertexDragRules.test.js`（コード） |  |  |
| A1-678 | 243 | test/core/VertexEditRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VertexEditRules.test.js`（コード） |  |  |
| A1-679 | 244 | test/core/VertexHandleRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VertexHandleRules.test.js`（コード） |  |  |
| A1-680 | 245 | test/core/VertexTargetRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/VertexTargetRules.test.js`（コード） |  |  |
| A1-681 | 246 | test/core/ViewFitRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ViewFitRules.test.js`（コード） |  |  |
| A1-682 | 247 | test/core/ViewTransform.setView.test.js のテストファイル名だけの行 | 消す:ソース | `test/core/ViewTransform.setView.test.js`（コード） |  |  |
| A1-683 | 248 | test/shapes/ フォルダの行（構成図。中はjs/の構成に合わせる） | 消す:ソース | `test/shapes/`（コード） |  |  |
| A1-684 | 249 | test/shapes/Line.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/Line.test.js`（コード） |  |  |
| A1-685 | 250 | test/shapes/Curve.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/Curve.test.js`（コード） |  |  |
| A1-686 | 251 | test/shapes/Rect.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/Rect.test.js`（コード） |  |  |
| A1-687 | 252 | test/shapes/Ellipse.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/Ellipse.test.js`（コード） |  |  |
| A1-688 | 253 | test/shapes/Path.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/Path.test.js`（コード） |  |  |
| A1-689 | 254 | test/shapes/PathJoinRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/PathJoinRules.test.js`（コード） |  |  |
| A1-690 | 255 | test/shapes/PathJoinRules.close.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/PathJoinRules.close.test.js`（コード） |  |  |
| A1-691 | 256 | test/shapes/PathCornerRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/PathCornerRules.test.js`（コード） |  |  |
| A1-692 | 257 | test/shapes/PathSegmentKindRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/PathSegmentKindRules.test.js`（コード） |  |  |
| A1-693 | 258 | test/shapes/PathSplitRules.split.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/PathSplitRules.split.test.js`（コード） |  |  |
| A1-694 | 259 | test/shapes/PathSplitRules.segments.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/PathSplitRules.segments.test.js`（コード） |  |  |
| A1-695 | 260 | test/shapes/PathVertexRules.locate.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/PathVertexRules.locate.test.js`（コード） |  |  |
| A1-696 | 261 | test/shapes/PathVertexRules.insert.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/PathVertexRules.insert.test.js`（コード） |  |  |
| A1-697 | 262 | test/shapes/PathVertexRules.remove.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/PathVertexRules.remove.test.js`（コード） |  |  |
| A1-698 | 263 | test/shapes/PathVertexRules.select.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/PathVertexRules.select.test.js`（コード） |  |  |
| A1-699 | 264 | test/shapes/ShapeGeometry.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/ShapeGeometry.test.js`（コード） |  |  |
| A1-700 | 265 | test/shapes/ShapeGeometry.evenodd.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/ShapeGeometry.evenodd.test.js`（コード） |  |  |
| A1-701 | 266 | test/shapes/OutlineMethods.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/OutlineMethods.test.js`（コード） |  |  |
| A1-702 | 267 | test/shapes/EndpointSnapRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/EndpointSnapRules.test.js`（コード） |  |  |
| A1-703 | 268 | test/shapes/EndpointSnapRules.scan.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/EndpointSnapRules.scan.test.js`（コード） |  |  |
| A1-704 | 269 | test/shapes/VertexSnapRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/shapes/VertexSnapRules.test.js`（コード） |  |  |
| A1-705 | 270 | test/io/ フォルダの行（構成図。中はjs/の構成に合わせる） | 消す:ソース | `test/io/`（コード） |  |  |
| A1-706 | 271 | test/io/DocumentSerializer.roundtrip.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/DocumentSerializer.roundtrip.test.js`（コード） |  |  |
| A1-707 | 272 | test/io/DocumentSerializer.errors.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/DocumentSerializer.errors.test.js`（コード） |  |  |
| A1-708 | 273 | test/io/DocumentSerializer.migration.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/DocumentSerializer.migration.test.js`（コード） |  |  |
| A1-709 | 274 | test/io/DocumentSerializer.items.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/DocumentSerializer.items.test.js`（コード） |  |  |
| A1-710 | 275 | test/io/DocumentSerializer.collapsed.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/DocumentSerializer.collapsed.test.js`（コード） |  |  |
| A1-711 | 276 | test/io/DocumentSerializer.shapeElements.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/DocumentSerializer.shapeElements.test.js`（コード） |  |  |
| A1-712 | 277 | test/io/DocumentSerializer.compound.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/DocumentSerializer.compound.test.js`（コード） |  |  |
| A1-713 | 278 | test/io/SpriteSerializer.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/SpriteSerializer.test.js`（コード） |  |  |
| A1-714 | 279 | test/io/SpriteSerializer.items.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/SpriteSerializer.items.test.js`（コード） |  |  |
| A1-715 | 280 | test/io/SpriteSerializer.visibility.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/SpriteSerializer.visibility.test.js`（コード） |  |  |
| A1-716 | 281 | test/io/SpriteSerializer.compound.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/SpriteSerializer.compound.test.js`（コード） |  |  |
| A1-717 | 282 | test/io/SpriteSerializer.source.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/SpriteSerializer.source.test.js`（コード） |  |  |
| A1-718 | 283 | test/io/SpriteRoundTrip.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/SpriteRoundTrip.test.js`（コード） |  |  |
| A1-719 | 284 | test/io/CodeExporter.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/CodeExporter.test.js`（コード） |  |  |
| A1-720 | 285 | test/io/CodeExporter.assembly.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/CodeExporter.assembly.test.js`（コード） |  |  |
| A1-721 | 286 | test/io/CodeExporter.compound.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/CodeExporter.compound.test.js`（コード） |  |  |
| A1-722 | 287 | test/io/FileContentReader.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/FileContentReader.test.js`（コード） |  |  |
| A1-723 | 288 | test/io/FileContentReader.elements.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/FileContentReader.elements.test.js`（コード） |  |  |
| A1-724 | 289 | test/io/DrawElementReader.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/DrawElementReader.test.js`（コード） |  |  |
| A1-725 | 290 | test/io/DrawElementReader.compound.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/DrawElementReader.compound.test.js`（コード） |  |  |
| A1-726 | 291 | test/io/DocumentFileIO.test.js のテストファイル名だけの行 | 消す:ソース | `test/io/DocumentFileIO.test.js`（コード） |  |  |
| A1-727 | 292 | test/edit/ フォルダの行（構成図。中はjs/の構成に合わせる） | 消す:ソース | `test/edit/`（コード） |  |  |
| A1-728 | 293 | test/edit/CanvasFileOperations.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/CanvasFileOperations.test.js`（コード） |  |  |
| A1-729 | 294 | test/edit/CanvasFileOperations.export.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/CanvasFileOperations.export.test.js`（コード） |  |  |
| A1-730 | 295 | test/edit/CanvasFileOperations.items.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/CanvasFileOperations.items.test.js`（コード） |  |  |
| A1-731 | 296 | test/edit/CanvasFileOperations.elements.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/CanvasFileOperations.elements.test.js`（コード） |  |  |
| A1-732 | 297 | test/edit/CanvasFileOperations.source.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/CanvasFileOperations.source.test.js`（コード） |  |  |
| A1-733 | 298 | test/edit/CanvasLibrary.items.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/CanvasLibrary.items.test.js`（コード） |  |  |
| A1-734 | 299 | test/edit/CanvasLibrary.collapse.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/CanvasLibrary.collapse.test.js`（コード） |  |  |
| A1-735 | 300 | test/edit/ClipboardController.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ClipboardController.test.js`（コード） |  |  |
| A1-736 | 301 | test/edit/ClipboardController.items.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ClipboardController.items.test.js`（コード） |  |  |
| A1-737 | 302 | test/edit/ClipboardController.groups.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ClipboardController.groups.test.js`（コード） |  |  |
| A1-738 | 303 | test/edit/ClipboardController.availability.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ClipboardController.availability.test.js`（コード） |  |  |
| A1-739 | 304 | test/edit/EditableTargets.move.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/EditableTargets.move.test.js`（コード） |  |  |
| A1-740 | 305 | test/edit/EditableTargets.removal.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/EditableTargets.removal.test.js`（コード） |  |  |
| A1-741 | 306 | test/edit/EditableTargets.style.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/EditableTargets.style.test.js`（コード） |  |  |
| A1-742 | 307 | test/edit/GroupEditor.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/GroupEditor.test.js`（コード） |  |  |
| A1-743 | 308 | test/edit/GroupEditor.flow.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/GroupEditor.flow.test.js`（コード） |  |  |
| A1-744 | 309 | test/edit/GroupEditor.availability.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/GroupEditor.availability.test.js`（コード） |  |  |
| A1-745 | 310 | test/edit/CompoundPath.flow.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/CompoundPath.flow.test.js`（コード） |  |  |
| A1-746 | 311 | test/edit/CompoundPathEditor.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/CompoundPathEditor.test.js`（コード） |  |  |
| A1-747 | 312 | test/edit/InsertTarget.flow.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/InsertTarget.flow.test.js`（コード） |  |  |
| A1-748 | 313 | test/edit/FolderDragTargetCopy.flow.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/FolderDragTargetCopy.flow.test.js`（コード） |  |  |
| A1-749 | 314 | test/edit/VisibilityAndLock.flow.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/VisibilityAndLock.flow.test.js`（コード） |  |  |
| A1-750 | 315 | test/edit/ItemRenameEditor.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ItemRenameEditor.test.js`（コード） |  |  |
| A1-751 | 316 | test/edit/ItemStateEditor.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ItemStateEditor.test.js`（コード） |  |  |
| A1-752 | 317 | test/edit/ShapeInserter.items.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ShapeInserter.items.test.js`（コード） |  |  |
| A1-753 | 318 | test/edit/ShapeInserter.insertTarget.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ShapeInserter.insertTarget.test.js`（コード） |  |  |
| A1-754 | 319 | test/edit/SnapshotAdapter.items.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/SnapshotAdapter.items.test.js`（コード） |  |  |
| A1-755 | 320 | test/edit/SnapshotAdapter.groups.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/SnapshotAdapter.groups.test.js`（コード） |  |  |
| A1-756 | 321 | test/edit/PathJoiner.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/PathJoiner.test.js`（コード） |  |  |
| A1-757 | 322 | test/edit/PathJoiner.items.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/PathJoiner.items.test.js`（コード） |  |  |
| A1-758 | 323 | test/edit/PathJoiner.close.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/PathJoiner.close.test.js`（コード） |  |  |
| A1-759 | 324 | test/edit/PathCornerEditor.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/PathCornerEditor.test.js`（コード） |  |  |
| A1-760 | 325 | test/edit/PathCornerEditor.items.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/PathCornerEditor.items.test.js`（コード） |  |  |
| A1-761 | 326 | test/edit/PathCornerEditor.segmentSwitch.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/PathCornerEditor.segmentSwitch.test.js`（コード） |  |  |
| A1-762 | 327 | test/edit/PathVertexEditor.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/PathVertexEditor.test.js`（コード） |  |  |
| A1-763 | 328 | test/edit/PathVertexEditor.items.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/PathVertexEditor.items.test.js`（コード） |  |  |
| A1-764 | 329 | test/edit/PathSplitEditor.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/PathSplitEditor.test.js`（コード） |  |  |
| A1-765 | 330 | test/edit/PathSplitEditor.items.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/PathSplitEditor.items.test.js`（コード） |  |  |
| A1-766 | 331 | test/edit/EndpointSnapper.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/EndpointSnapper.test.js`（コード） |  |  |
| A1-767 | 332 | test/edit/EndpointSnapper.items.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/EndpointSnapper.items.test.js`（コード） |  |  |
| A1-768 | 333 | test/edit/EndpointSnapper.itemStates.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/EndpointSnapper.itemStates.test.js`（コード） |  |  |
| A1-769 | 334 | test/edit/EndpointSnapper.insertTarget.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/EndpointSnapper.insertTarget.test.js`（コード） |  |  |
| A1-770 | 335 | test/edit/EndpointSnapper.vertexSnap.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/EndpointSnapper.vertexSnap.test.js`（コード） |  |  |
| A1-771 | 336 | test/edit/EndpointSnapper.vertexSnap.flow.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/EndpointSnapper.vertexSnap.flow.test.js`（コード） |  |  |
| A1-772 | 337 | test/edit/NudgeEditor.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/NudgeEditor.test.js`（コード） |  |  |
| A1-773 | 338 | test/edit/PositionInputRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/PositionInputRules.test.js`（コード） |  |  |
| A1-774 | 339 | test/edit/PositionInputEditor.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/PositionInputEditor.test.js`（コード） |  |  |
| A1-775 | 340 | test/edit/StylePanelRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/StylePanelRules.test.js`（コード） |  |  |
| A1-776 | 341 | test/edit/ShapeStyleEditor.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ShapeStyleEditor.test.js`（コード） |  |  |
| A1-777 | 342 | test/edit/StyleEyedropper.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/StyleEyedropper.test.js`（コード） |  |  |
| A1-778 | 343 | test/edit/CompoundStyle.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/CompoundStyle.test.js`（コード） |  |  |
| A1-779 | 344 | test/edit/ShapeOrderRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ShapeOrderRules.test.js`（コード） |  |  |
| A1-780 | 345 | test/edit/ShapeOrderEditor.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ShapeOrderEditor.test.js`（コード） |  |  |
| A1-781 | 346 | test/edit/ShapeOrderEditor.items.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ShapeOrderEditor.items.test.js`（コード） |  |  |
| A1-782 | 347 | test/edit/ShapeOrderEditor.groups.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ShapeOrderEditor.groups.test.js`（コード） |  |  |
| A1-783 | 348 | test/edit/ShapeOrderEditor.move.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ShapeOrderEditor.move.test.js`（コード） |  |  |
| A1-784 | 349 | test/edit/ShapeOrderEditor.availability.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ShapeOrderEditor.availability.test.js`（コード） |  |  |
| A1-785 | 350 | test/edit/ShapeAlignRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ShapeAlignRules.test.js`（コード） |  |  |
| A1-786 | 351 | test/edit/ShapeAlignEditor.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ShapeAlignEditor.test.js`（コード） |  |  |
| A1-787 | 352 | test/edit/ShapeExtentReader.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/ShapeExtentReader.test.js`（コード） |  |  |
| A1-788 | 353 | test/edit/TransformInputRules.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/TransformInputRules.test.js`（コード） |  |  |
| A1-789 | 354 | test/edit/TransformInputEditor.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/TransformInputEditor.test.js`（コード） |  |  |
| A1-790 | 355 | test/edit/TransformInputEditor.items.test.js のテストファイル名だけの行 | 消す:ソース | `test/edit/TransformInputEditor.items.test.js`（コード） |  |  |
| A1-791 | 356 | test/palette/ フォルダの行（構成図。中はjs/の構成に合わせる） | 消す:ソース | `test/palette/`（コード） |  |  |
| A1-792 | 357 | test/palette/CanvasPalette.test.js のテストファイル名だけの行 | 消す:ソース | `test/palette/CanvasPalette.test.js`（コード） |  |  |
| A1-793 | 358 | test/check/ フォルダの行（構成図。中はjs/の構成に合わせる） | 消す:ソース | `test/check/`（コード） |  |  |
| A1-794 | 359 | test/check/SpriteCheckInspector.test.js のテストファイル名だけの行 | 消す:ソース | `test/check/SpriteCheckInspector.test.js`（コード） |  |  |
| A1-795 | 360 | 構成図の区切りの縦線（空の行） | 残す:1章 |  |  |  |
| A1-796 | 361 | PROJECT_CONSTITUTION.md（リポジトリ直下のファイル） | 残す:1章 |  |  |  |
| A1-797 | 362 | PROJECT_ARCHITECTURE.md（リポジトリ直下のファイル） | 残す:1章 |  |  |  |
| A1-798 | 363 | 構成図の区切りの縦線（空の行） | 残す:1章 |  |  |  |
| A1-799 | 364 | _doc/ フォルダの行（構成図） | 残す:1章 |  |  |  |
| A1-800 | 365「# 本資料4章の本文。本資料を読む許」 | _doc/arch/ の責務（本資料の分冊の置き場）と、読む許可があるときは一覧をパス指定として該当ファイルを読むという約束 | 残す:3章 |  |  |  |
| A1-801 | 366「# arch/以外は人間・設計AI用」 | arch/以外は人間・設計AI用の資料で、明示的な指示がない限り読んで行動してはならないという約束 | 残す:3章 |  |  |  |
| A1-802 | 367 | 構成図の区切りの縦線（空の行） | 残す:1章 |  |  |  |
| A1-803 | 368 | _log/ フォルダの行（構成図） | 残す:1章 |  |  |  |
| A1-804 | 369 | _log/req/ フォルダの行（構成図） | 残す:1章 |  |  |  |
| A1-805 | 370「# フェイズ大番号移行時にアーカイブ」 | _log/req/closed/ の責務（アーカイブ済みREQの退避先） | 残す:1章 |  |  |  |
| A1-806 | 371 | _log/res/ フォルダの行（構成図） | 残す:1章 |  |  |  |
| A1-807 | 372「# フェイズ大番号移行時にアーカイブ」 | _log/res/closed/ の責務（アーカイブ済みRESの退避先） | 残す:1章 |  |  |  |
| A1-808 | 375「**存在しないもの**」 | 段落の見出し「存在しないもの」（中身の置き場が決まれば不要） | 保留 | 段落全体の置き場（ソースの各ファイルへ分ける・3章に残す）が下の各行で分かれるため、見出しの行き先は設計側が決める |  |  |
| A1-809 | 375「エディタでのJSの実行（スプライトの」 | エディタでJSを実行しない（スプライトのJSはテキストから取り出すだけ） | 消す:ソース | `js/io/FileContentReader.js` 先頭（JSは実行しない）・`js/io/CodeExporter.js` 先頭（実行せずにテキストから取り出す） |  |  |
| A1-810 | 375「本アプリが書き出した形から外れたJS」 | 本アプリが書き出した形から外れたJS（手で整形し直したJS等）は読み込まない | 移す:JSDoc | `js/io/FileContentReader.js` `deserializeFromText` |  |  |
| A1-811 | 375「`CodeImporter`は作らな」 | CodeImporterは作らないという予定・方針と、PROJECT_MILESTONEの将来の野望への参照 | 消す:経緯 |  |  |  |
| A1-812 | 375「`source`の無いJSの`ele」 | sourceの無いJSのelementsから組み立てるときに、四角い閉じたパスを矩形に戻すこと・曲線の通る点や角・フォルダ・名前を推し量ること・半周でない弧や1周でない円を図形として表すことはしない（2章「エディタで開くときの規則」と同じ事実） | 移す:JSDoc | `js/io/DrawElementReader.js` `toShapeData` | PROJECT_ARCHITECTURE.md:463 |  |
| A1-813 | 375「確認用ページでの拡大縮小・移動・編集」 | 確認用ページでは拡大縮小・移動・編集・複数ファイルの同時表示・組み立て用のJSの表示をしない。エディタから確認用ページへのリンクも無い | 移す:先頭 | `js/check/SpriteCheckPage.js`（先頭の責務定義へ。3行に収まらなければクラスのJSDoc） |  |  |
| A1-814 | 375「組み立て用のJSの書き出し（アニメー」 | 組み立て用のJSの書き出しをしないこと（アニメーションエディタモードのPhaseで扱うという予定） | 消す:経緯 |  |  |  |
| A1-815 | 375「スプライトのJSON（`<名前>.j」 | スプライトのJSON（<名前>.json）の出力・読み込み・確認用ページでのJSONの表示をしない。スプライトはJSだけで、.jsonは作業データファイル | 移す:JSDoc | `js/io/SpriteSerializer.js` `stringify` |  |  |
| A1-816 | 375「（Phase 04-04でやめた。」 | Phase 04-04でやめたという経緯 | 消す:経緯 |  |  |  |
| A1-817 | 375「複数キャンバスの一括出力、PNG・S」 | 複数キャンバスの一括出力・PNG・SVG等の形式で出力しない | 移す:JSDoc | `js/edit/CanvasFileOperations.js` `exportSprite` |  |  |
| A1-818 | 375「独自のカラーピッカー（色はブラウザ標」 | 独自のカラーピッカーを持たない（色はブラウザ標準の<input type="color">） | 移す:先頭 | `js/palette/OptionBarStyleGroup.js` |  |  |
| A1-819 | 375「プロパティパネル（Phase 07-」 | プロパティパネルをPhase 07-02でオプションバーへ移してなくしたという経緯 | 消す:経緯 |  |  |  |
| A1-820 | 375「オプションバーの「選択中：n個」「次」 | オプションバーに「選択中：n個」「次に描く図形」の表示は無い | 移す:先頭 | `js/palette/OptionBarStyleGroup.js` |  |  |
| A1-821 | 375「（07-02でなくした。」 | 07-02でなくしたという経緯 | 消す:経緯 |  |  |  |
| A1-822 | 375「選択の有無はキャンバス上のハンドルで」 | 選択の有無はキャンバス上のハンドルで見分ける | 保留 | 置き場が複数考えられる（選択のハンドルを描く側のどのファイルか）。設計側が決める |  |  |
| A1-823 | 375「重なっている図形だけを数える前へ・後」 | 重なっている図形だけを数える前へ・後ろへ、離れた選択図形をまとめる重なり順の変更は無い。キー（Home/PageUp/PageDown/End）は選んでいるまとまり1つずつに兄弟の並びごとに働く | 消す:ソース | `js/edit/ShapeOrderRules.js` `reorderSelected`（JSDoc「重なっているかは見ない」「離れた選択中の要素はまとまらず」）・`js/edit/ShapeOrderEditor.js` `apply`（JSDoc「兄弟の並びごと」） |  |  |
| A1-824 | 375「重なり順のオプションバーのボタンはP」 | 重なり順のボタンをPhase 11-03でなくした・並べ替えがPhase 11-03で入ったという経緯 | 消す:経緯 |  |  |  |
| A1-825 | 375「一覧の行のドラッグでの並べ替えはPh」 | 一覧の行のドラッグでの並べ替えはPhase 11-03で入ったという経緯 | 消す:経緯 |  |  |  |
| A1-826 | 375「直前に使った値（新しく描く図形のスタ」 | 直前に使った値（新しく描く図形のスタイル）の保存・キャンバスごとの既定の色は持たない | 移す:JSDoc | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor` |  |  |
| A1-827 | 375「塗った内側による範囲選択（範囲選択は」 | 塗った内側による範囲選択は無い（範囲選択は輪郭のみ） | 移す:JSDoc | `js/core/SelectionRules.js` `resolveMarqueeSelection` |  |  |
| A1-828 | 375「弧・曲線（今の曲線`curve`）・」 | 弧・曲線・直線・開いたパス（開いた曲線のパスを含む）は塗れない。塗れるのはrect・circle・閉じたpathのみ（閉じた曲線のパスは塗れる） | 消す:ソース | `js/shapes/Curve.js` isFillable・`js/shapes/Ellipse.js` isFillable（JSDocとコード） |  |  |
| A1-829 | 375「Phase 12-04から複合パスの」 | 複合パスの中では一番下の図形のfillColorで塗られる。図形のdrawは変わらない | 消す:ソース | `js/core/CompoundPathRenderer.js` 先頭（一番下の図形のスタイルで描く） |  |  |
| A1-830 | 375「Phase 12-04から」 | Phase 12-04からという経緯 | 消す:経緯 |  |  |  |
| A1-831 | 375「透明度・グラデーション」 | 透明度・グラデーションは扱わない | 残す:3章 |  |  |  |
| A1-832 | 375「ツールバー・ステータスバーの折り返し」 | ツールバー・ステータスバーの折り返し・横スクロール・項目の省略メニューは無い（ツールバーは2行・ステータスバーは1行で固定し、収まらない右側は切れる） | 保留 | 置き場の候補がindex.htmlのCSSとpalette/の複数にまたがり、先頭の責務定義への置き方を決められない |  |  |
| A1-833 | 375「フロートウィンドウ（Phase 13」 | フロートウィンドウ（?devの確認用ウィンドウだけ）の位置・表示状態の保存、動かせる範囲の制限は無い | 移す:JSDoc | `js/core/WindowManager.js` `WindowManager` |  |  |
| A1-834 | 375「（Phase 13-01から」 | Phase 13-01からという経緯 | 消す:経緯 |  |  |  |
| A1-835 | 375「レイヤー、`package.json」 | レイヤー、package.json・node_modules・ビルド手順は無い（プロジェクト全体） | 残す:3章 |  |  |  |
| A1-836 | 375「テストの自動実行（保存時・コミット時」 | テストの自動実行（保存時・コミット時のフック・CI）、画面の操作や描画のテストは無い（プロジェクト全体） | 残す:3章 |  |  |  |
| A1-837 | 375「表示の状態（アウトライン・背景・グリ」 | 表示の状態（アウトライン・背景・グリッド・左右のパネルの表示）は保存せず履歴の対象にしない | 消す:ソース | `js/core/DisplayState.js` `DisplayState`（クラスのJSDoc「作業データ・履歴・保存先には含まれない」） |  |  |
| A1-838 | 375「定規の表示・非表示の切り替え・ガイド」 | 定規の表示・非表示の切り替え・ガイド・定規からのドラッグ・原点の変更・単位の切り替えは無い | 移す:JSDoc | `js/core/RulerRenderer.js` `RulerRenderer` |  |  |
| A1-839 | 375「全体を画面に収めるキー・100%で表」 | 全体を画面に収めるキー・100%で表示する専用のキー（Ctrl+1）・選択中の図形だけを画面に収める操作は無い。表示のリセットのCtrl+0は表示倍率を100%へ戻す | 移す:JSDoc | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS` |  |  |
| A1-840 | 375「白・黒以外の背景・図形の色を背景に合」 | 白・黒以外の背景・図形の色を背景に合わせて変えること・ダークモード（定規・バー・ウィンドウの配色の切り替え）は無い | 移す:JSDoc | `js/core/DisplayState.js` `DisplayState` |  |  |
| A1-841 | 375「カーソルがキャンバスの外へ出たときの」 | カーソルがキャンバスの外へ出たときのホバーの強調の解除は行わない | 移す:JSDoc | `js/core/CanvasCursorTracker.js` `CanvasCursorTracker` |  |  |
| A1-842 | 375「`Shift`+クリックでの選択の追」 | Shift+クリックでの選択の追加は無い | 移す:JSDoc | `js/core/SelectionRules.js` `resolveClickSelection`（Ctrl+範囲選択が追加だけなのは`resolveMarqueeSelection`のJSDocにある） |  |  |
| A1-843 | 375「選択集合外の図形の押してそのままのド」 | 選択集合外の図形の押してそのままのドラッグ・Alt+ドラッグ（1回クリックで選んでから）、Shiftでの正方形・正円の作成、ドラッグの途中でのAltの切り替え（押した時点のAltで決まる）は無い | 移す:JSDoc | `js/core/PressActionRules.js` `resolvePressAction` |  |  |
| A1-844 | 375「スポイトの連続の取り込み（1回取り込」 | スポイトの連続の取り込み（1回取り込むと待ち受けがやむ）・取り込む項目を選ぶUI・画面の色からの取り込み・押している間だけ働く一時的なスポイトは無い | 移す:JSDoc | `js/edit/StyleEyedropper.js` `StyleEyedropper` |  |  |
| A1-845 | 375「`D`での太さの変更（`D`は色だけ」 | Dでの太さの変更は無い（Dは色だけ） | 消す:ソース | `js/edit/StylePanelRules.js` `RESET_COLORS_STYLE`（JSDoc「`D`キーの値：…太さは含めない＝変えない」） |  |  |
| A1-846 | 375「スナップの設定（ON/OFF・単位）」 | スナップの設定（ON/OFF・単位）の保存・履歴の対象化・キャンバスごとの設定は無い | 消す:ソース | `js/core/UnitSnapSettings.js` UnitSnapSettings（作業データ・履歴・ブラウザの保存先に含まれず、取り消し/やり直しの対象でもない） |  |  |
| A1-847 | 375「1px・グリッド10px以外の単位・」 | 1px・グリッド10px以外の単位・単位の数値の入力欄・画面のグリッドの線の間隔に合わせる単位は無い | 移す:JSDoc | `js/core/UnitSnapSettings.js` `UNIT_SNAP_STEPS` |  |  |
| A1-848 | 375「スナップのキー、`Ctrl`以外の修」 | スナップのキー、Ctrl以外の修飾キーでの一時無効、キーの購読による即時の反映は無い（Ctrlを押した・離しただけでは反映せず、次のマウスの移動・wheelで切り替わる） | 移す:JSDoc | `js/core/UnitSnapRules.js` `resolveUnitSnapStep`（`suppressed`が`Ctrl`の有無であることは既にある） |  |  |
| A1-849 | 375「丸めた位置を示す表示・定規の印を丸め」 | 丸めた位置を示す表示・定規の印を丸めた位置へ動かすことは無い | 移す:JSDoc | `js/core/UnitSnapRules.js` `roundPointToUnit` |  |  |
| A1-850 | 375「既存の図形・読み込み・出力・貼り付け」 | 既存の図形・読み込み・出力・貼り付けのずらし量の丸め、曲線の作成時の制御点の丸めは行わない。今の曲線curveは曲線のツールで作られなくなったので該当する操作が無い | 移す:JSDoc | `js/core/UnitSnapRules.js` `roundDeltaToUnit` |  |  |
| A1-851 | 375「Phase 09-01a）、ツールご」 | Phase 09-01aという経緯の参照（直前の項目の末尾） | 消す:経緯 |  |  |  |
| A1-852 | 375「ツールごとのカーソルの形の切り替え（」 | ツールごとのカーソルの形の切り替えは無い（カーソルの形の規則は操作モードの分岐だけ） | 消す:ソース | `js/core/CursorShapeRules.js` 先頭（操作モード・入力状態・当たり分類から決める） |  |  |
| A1-853 | 375「選択・頂点の選択以外のツールのアイコ」 | スポイト・キャンバス移動・図形のボタンはアイコンを描かず文字のアイコン。アイコンはdevicePixelRatioの変化・ウィンドウの移動で描き直さない | 移す:JSDoc | `js/wiring/ToolIconWiring.js` `drawToolIcons`（「選択・頂点の選択のボタンへアイコンを描く。起動時に1回だけ呼ぶ」は既にある） |  |  |
| A1-965 | 375「図形のボタンは今までの文字のアイコン」 | 「今までの」という過去の形との比較 | 消す:経緯 |  |  |  |
| A1-854 | 375「`main.js`への操作モードの判」 | main.jsに操作モードの判定を足さない。削除の押せる/押せないの判定はcore/VertexEditRules、照会はInputTracker.canDeleteSelectionOrVertices()で、メニューの「削除」の見た目の判定はmain.jsに無い | 移す:JSDoc | `js/core/VertexEditRules.js` `resolveDeleteRoute` |  |  |
| A1-855 | 375「Phase 12-01。」 | Phase 12-01・3章29.の参照 | 消す:経緯 |  |  |  |
| A1-856 | 375「区間の切り替えのハイライト表示、区間」 | 区間の切り替えのハイライト表示は無い。区間の切り替えのキーは無い（「直線に」「曲線に」のボタンだけ） | 移す:JSDoc | `js/edit/PathCornerEditor.js` `getSegmentSwitchAvailability` |  |  |
| A1-857 | 375「Phase 09-02b）、「曲線に」 | Phase 09-02bという経緯の参照 | 消す:経緯 |  |  |  |
| A1-858 | 375「「曲線に」「直線に」で点の数を変える」 | 「曲線に」で点の数を変えることは無い | 消す:ソース | `js/edit/PathCornerEditor.js` `switchSegmentsToCurve`（JSDoc「直線の区間の中点に点を足す」）・`js/shapes/PathSegmentKindRules.js` `SegmentKindSwitch`（`TO_CURVE`のJSDoc） |  | 相違 |
| A1-963 | 375「「直線に」で点の数を変えること」 | 「直線に」で点の数を変えることは無い | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildStraightenedPath`（JSDoc「点は足さない・消さない」）・`buildLineFromCurve`（JSDoc「制御点は捨てる」） |  | 相違 |
| A1-964 | 375「点の追加はダブルクリック、削除は」 | 点の追加はダブルクリック、削除はDelete | 消す:ソース | `js/core/VertexEditRules.js` 先頭の責務定義（「頂点の選択のダブルクリックで点を足す」「削除の入口（`Delete`・`Backspace`・削除ボタン）」）・`js/edit/PathVertexEditor.js` 先頭の責務定義 |  |  |
| A1-859 | 375「Phase 12-01）、今の曲線の」 | Phase 12-01の参照 | 消す:経緯 |  |  |  |
| A1-860 | 375「今の曲線の「曲線に」（今の曲線をパス」 | 今の曲線の「曲線に」は無い（今の曲線をパスにするには結合する） | 移す:JSDoc | `js/shapes/PathSegmentKindRules.js` `planSegmentKindSwitch` |  |  |
| A1-861 | 375「Phase 09-03aの発注者の決」 | Phase 09-03aの発注者の決定という経緯の参照 | 消す:経緯 |  |  |  |
| A1-862 | 375「曲がり方を持つ区間と隣の区間のつなぎ」 | 曲がり方を持つ区間と隣の区間のつなぎ目をなめらかにすることは無い | 消す:ソース | `js/shapes/PathCornerRules.js` `CornerState`（`LINE_CORNER`のJSDoc「曲がり方を持つ区間」）・`js/shapes/PathCornerRules.js` `resolveCornerState`（JSDoc「どちらかが打った点の曲線の区間でない…なら`LINE_CORNER`」） |  |  |
| A1-863 | 375「今の曲線への制御点の追加・削除」 | 今の曲線への制御点の追加・削除は無い | 移す:JSDoc | `js/shapes/Curve.js` `Curve` |  |  |
| A1-864 | 375「結合でまとめた端点の側の引っ張る点を」 | 結合でまとめた端点の側の引っ張る点を動かすことは無い | 移す:JSDoc | `js/shapes/PathJoinRules.js` `buildJoinedPath` |  |  |
| A1-865 | 375「頂点2つの閉じた形（今の曲線1本と直」 | 頂点2つの閉じた形（今の曲線1本と直線1本の半月形・今の曲線2本のレンズ形）は作らない | 移す:JSDoc | `js/shapes/PathJoinRules.js` `canCloseByMergingEnds`（頂点が3つ以上残る条件は既にある）（重なる行の名前：`canCloseDrawnLine`・`CLOSED_MIN_POINTS`） | PROJECT_ARCHITECTURE.md:375 |  |
| A1-866 | 375「描いている間に元の線を含めた結合後の」 | 描いている間に元の線を含めた結合後の形を見せる仕組みは無い | 移す:JSDoc | `js/edit/EndpointSnapper.js` `EndpointSnapper` |  |  |
| A1-867 | 375「（Phase 09-01b）、角の点」 | Phase 09-01bの参照 | 消す:経緯 |  |  |  |
| A1-868 | 375「角の点をキャンバス上で見分ける表示・」 | 角の点をキャンバス上で見分ける表示・角の点の方向線（ハンドル）・角の切り替えのキーは無い（「角」のチェックボックスだけ） | 移す:JSDoc | `js/edit/PathCornerEditor.js` `getView` |  |  |
| A1-869 | 375「Phase 09-02a）、直線の区」 | Phase 09-02aの参照 | 消す:経緯 |  |  |  |
| A1-870 | 375「直線の区間と曲線の区間のつなぎ目をな」 | 直線の区間と曲線の区間のつなぎ目をなめらかにすることは無い（つなぎ目は常に角） | 消す:ソース | `js/shapes/PathCornerRules.js` `CornerState`（`LINE_CORNER`のJSDoc「直線の角の点…実際に角が立っていて操作できない」） |  |  |
| A1-871 | 375「Phase 09-02a）、弧自身の」 | Phase 09-02aの参照 | 消す:経緯 |  |  |  |
| A1-872 | 375「弧自身の端のハンドルのドラッグでの吸」 | 弧自身の端のハンドルのドラッグでの吸い付き・結合は無い（弧は頂点のハンドルを持たず、半径のハンドルも無い） | 移す:JSDoc | `js/shapes/Ellipse.js` `Ellipse` |  |  |
| A1-873 | 375「Phase 09-03bで決定）、頂」 | Phase 09-03bで決定したという経緯 | 消す:経緯 |  |  |  |
| A1-874 | 375「頂点の選択で弧に点を出すこと、結合で」 | 頂点の選択で弧に点を出すこと・弧の角度の変更は無い | 移す:JSDoc | `js/shapes/PathJoinRules.js` `arcChainSourceOf`（約0.03%のずれはJSDocに既にある） |  |  |
| A1-875 | 375「弧のツールで描くときの結合する吸い付」 | 弧のツールで描くときの結合する吸い付きは無い（吸い付くだけは弧のツールの中心に働く） | 消す:ソース | `js/edit/EndpointSnapper.js` `findDrawSnap`（JSDoc「直線・曲線のツール以外なら`null`」）・`js/edit/EndpointSnapper.js` `findDrawStartSnap`（JSDoc）・`js/shapes/VertexSnapRules.js` `isVertexSnapDrawStartShapeType`（JSDoc） |  |  |
| A1-876 | 375「Phase 12-03）、曲線の方向」 | Phase 12-03の参照 | 消す:経緯 |  |  |  |
| A1-877 | 375「曲線の方向のハンドル（曲がり方を持つ」 | 曲線の方向のハンドル（引っ張る点の表示・ドラッグでの直接の操作を含む）・区間をクリックして選ぶ仕組み・引きながらの直線と曲線の切り替えは無い | 移す:JSDoc | `js/shapes/PathSegmentKindRules.js` `planSegmentKindSwitch` |  |  |
| A1-878 | 375「パスを開く／閉じる専用のボタン・キー」 | パスを開く／閉じる専用のボタン・キーは無い（閉じるは結合J・🔗、開くは「分割」・「区間を消す」で兼ねる） | 移す:JSDoc | `js/edit/PathSplitEditor.js` `PathSplitEditor` |  |  |
| A1-879 | 375「Phase 12-02。」 | Phase 12-02の参照 | 消す:経緯 |  |  |  |
| A1-880 | 375「3章30.）、」 | 3章30.の参照 | 消す:経緯 |  |  |  |
| A1-881 | 375「**変形のPhase 10-01（外」 | 「変形のPhase 10-01…でやらないと決めたこと」という小見出し（どのPhaseで決めたかの記録） | 消す:経緯 |  |  |  |
| A1-882 | 375「変形の状態に入る操作・回転用のハンド」 | 変形の状態に入る操作・回転用のハンドル・傾き（シアー）・遠近・線の太さを拡大縮小に合わせること・頂点の選択で選んだ頂点だけの拡大縮小・外枠のハンドルの端点への吸い付きは無い | 移す:JSDoc | `js/core/ScaleHandleRules.js` `collectScaleFrame` |  |  |
| A1-883 | 375「（回転・円と弧の回転・弧の上下の裏返」 | 回転・円と弧の回転・弧の上下の裏返し・円と弧のデータの持ち方の変更はPhase 10-02で、基準点の選択・数値の欄・反転・位置の欄の外枠のそろえはPhase 10-03で実装した、拡大縮小等は実装済みという経緯 | 消す:経緯 |  |  |  |
| A1-884 | 375「**変形のPhase 10-02（外」 | 「変形のPhase 10-02…でやらないと決めたこと」という小見出し | 消す:経緯 |  |  |  |
| A1-885 | 375「回した角度・図形ごとの今の角度の表示」 | 回した角度・図形ごとの今の角度の表示は無い。回した後も外枠を傾いたまま残さない（離すと縦横の外枠に戻る）。回転用の専用のハンドルは無い（回転の範囲は外枠の角の外側） | 移す:JSDoc | `js/core/RotationRules.js` `resolveDisplayedScaleFrame` |  |  |
| A1-886 | 375「（回転の基準点の選択・回転の中心を外」 | 回転の基準点の選択・回転の中心・角度・幅・高さの数値の欄・反転のボタンとキーはPhase 10-03で実装したという経緯と3章27.の参照 | 消す:経緯 |  |  |  |
| A1-887 | 375「変形の状態に入る操作、回転への1px」 | 変形の状態に入る操作、回転への端点吸い付き・スマートガイド（Shiftの15°刻みだけ）、Shift以外の刻み、傾き（シアー）・遠近、線の太さを変形に合わせること、頂点の選択で選んだ頂点だけを回すこと、頂点の選択で円・弧に点を出すこと、弧の角度（開始角・終了角）の編集は無い | 移す:JSDoc | `js/core/RotationRules.js` `computeRotationAngle`（回転にスナップを当てないことは既にある） |  |  |
| A1-888 | 375「**変形のPhase 10-03（基」 | 「変形のPhase 10-03…でやらないと決めたこと」という小見出し | 消す:経緯 |  |  |  |
| A1-889 | 375「外枠のハンドルの拡大縮小の動かない点」 | 外枠のハンドルの拡大縮小の動かない点を基準点にすること・基準点の印をキャンバスに出すこと・9か所以外の基準点・図形ごとの今の角度の表示と保存・基準点と比率の鍵の保存は無い | 移す:JSDoc | `js/core/ReferencePointRules.js` `REFERENCE_POINT` |  |  |
| A1-890 | 375「回した後も外枠を傾いたまま残すこと・」 | 回した後も外枠を傾いたまま残すこと・頂点の選択で選んだ頂点だけの拡大縮小・回転・反転・傾きの数値入力・線の太さを変形に合わせることは無い | 移す:JSDoc | `js/edit/TransformInputEditor.js` `TransformInputEditor`（刻みへの丸め・端点への吸い付きを通さないことは既にある） |  |  |
| A1-891 | 375「ステータスバーの「大きさ」・整列・分」 | ステータスバーの「大きさ」・整列・分布・書き出しのboundsを線を含まない外枠にそろえることはしない | 移す:JSDoc | `js/edit/ShapeExtentReader.js` `getSelectedGeometryBounds` |  |  |
| A1-892 | 375「`Shift`+`H`・`Shift」 | Shift+H・Shift+V以外の新しいキー、オプションバーの出し分けと折りたたみは無い | 移す:JSDoc | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS` |  |  |
| A1-893 | 375「頂点の選択の保存・履歴の対象化・書き」 | 頂点の選択の保存・履歴の対象化・書き出しは無い | 移す:JSDoc | `js/core/VectorModel.js` `setSelectedVertices` |  |  |
| A1-894 | 375「頂点のハンドルのドラッグでの`Shi」 | 頂点のハンドルのドラッグでのShiftの限定は無い。Shiftで向きを限定するのは本体の移動と、直線・曲線のツールで線を引いている途中の付いてくる線の先だけ。頂点のドラッグでのShiftによる方向の限定は無い | 移す:JSDoc | `js/core/MoveDirectionRules.js` `constrainMoveDirection` |  |  |
| A1-895 | 375「3章3.・16.・22.）、頂点のド」 | 3章3.・16.・22.の参照 | 消す:経緯 |  |  |  |
| A1-896 | 375「複数の頂点（2つ以上）を選んでいると」 | 複数の頂点（2つ以上）を選んでいるときの結合する吸い付きは無い（動かす点が1つで端点のハンドルのときだけ働く。吸い付くだけは押した点について2つ以上でも働く） | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate`（JSDoc「動かす点の数・端点かによらず」「結合する吸い付き（端点への吸い付き）は動かす点が1つで端点のハンドルのとき（#dragEndpointがあるとき）だけで、吸い付くだけは押した点（アンカー）について常に照会する」）・`js/edit/EndpointSnapper.js` `findVertexDragSnap`（JSDoc「動かす点が2つ以上・端点でない点では結合する吸い付きを照会しない」） |  |  |
| A1-897 | 375「Phase 12-03）、範囲選択で」 | Phase 12-03の参照 | 消す:経緯 |  |  |  |
| A1-898 | 375「範囲選択で図形そのものを選ぶこと・頂」 | 範囲選択で図形そのものを選ぶこと（頂点の選択のとき）・頂点が出ていない図形の頂点を範囲選択で選ぶことは無い | 移す:JSDoc | `js/core/SelectionRules.js` `resolveVertexMarqueeSelection` |  |  |
| A1-899 | 375「`Ctrl`＋矢印・`Alt`＋矢印」 | Ctrl＋矢印・Alt＋矢印への割り当ては無い（ブラウザ・OSの操作を通すため一致させない）。Shift＋矢印は「10px動かす」で占めたため、方向の限定など別の操作は割り当てられない | 移す:JSDoc | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS` |  |  |
| A1-900 | 375「左のツールバー等への微調整のボタンの」 | 左のツールバー等への微調整のボタンの追加、整列・分布へのキーの割り当て（ボタンだけ）は無い | 移す:JSDoc | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor` |  |  |
| A1-901 | 375「頂点の選択（`A`）で選んだ頂点をそ」 | 頂点の選択で選んだ頂点をそろえる機能は無い（整列・分布の対象は図形だけ） | 移す:JSDoc | `js/edit/ShapeAlignEditor.js` `apply` |  |  |
| A1-902 | 375「後のPhaseで足せる作り）」 | 後のPhaseで足せる作りという予定 | 消す:経緯 |  |  |  |
| A1-903 | 375「基準にする図形（キーオブジェクト）・」 | 基準にする図形（キーオブジェクト）・キャンバスを基準にした整列、指定した間隔の分布、中心の間隔をそろえる分布は無い（そろえるのは外枠どうしのすき間） | 移す:JSDoc | `js/edit/ShapeAlignRules.js` `computeAlignMoves` |  |  |
| A1-904 | 375「微調整・位置の欄・整列・分布の結果で」 | 整列・分布の結果での端点への吸い付きは無い | 移す:JSDoc | `js/edit/ShapeAlignEditor.js` `apply`（スナップの設定を読まないことは既にある。微調整・位置の欄は`js/edit/NudgeEditor.js`の先頭にある） |  |  |
| A1-905 | 375「位置の欄の値の保存、書き出しの際の座」 | 位置の欄の値の保存、書き出しの際の座標の丸めは無い | 移す:JSDoc | `js/io/SpriteSerializer.js` `serialize` |  |  |
| A1-906 | 375「性能の改善を目的とした変更」 | 性能の改善を目的とした変更は行わない | 保留 | プロジェクト全体の方針（3章）か、設計の判断のどちらか決められない |  |  |
| A1-907 | 375「ドラッグによるフリーハンドの線・`E」 | ドラッグによるフリーハンドの線・EnterやCtrl＋クリックでの線の終了・線を引いている途中の「やり直し」で点を戻す仕組みは無い（取り消しは点を戻す。やり直しは捨てる） | 移す:JSDoc | `js/edit/EndpointSnapper.js` `clickDrawnLine` |  |  |
| A1-908 | 375「作業ファイル（`.ozve.json」 | 作業ファイル（.ozve.json）の出力は無い（開く・インポートは残る） | 移す:JSDoc | `js/edit/CanvasFileOperations.js` `exportSprite` |  |  |
| A1-909 | 375「Interrupt 261129_1」 | Interrupt 261129_1347でなくしたという経緯 | 消す:経緯 |  |  |  |
| A1-910 | 375「`source`を外した軽量版の書き」 | source を外した軽量版の書き出しは無い（書き出したJSはsourceを持つ） | 消す:ソース | `js/io/SpriteSerializer.js` `serialize`（JSDoc「戻り値は`format`・`formatVersion`・`bounds`・`elements`・`source`」`source`は隠した図形も含む全部） |  |  |
| A1-911 | 375「Interrupt 261129_1」 | Interrupt 261129_1347の参照 | 消す:経緯 |  |  |  |
| A1-912 | 375「どのサブフェイズで「今回やらないこと」 | どのサブフェイズで「今回やらないこと」と決めたかは_log/とgitが正本という注記（同じ項目を1つにまとめた経緯を含む） | 消す:経緯 |  |  |  |
| A1-913 | 375「作業データ・書き出し・履歴のエントリ」 | 作業データ・書き出し・履歴のエントリの形・版はPhase 8のどのサブフェイズでも変えていないという記録 | 消す:経緯 |  |  |  |
| A1-914 | 375「**図形の一覧のPhase（Phas」 | 「図形の一覧のPhase（Phase 11）でやらないと決めたこと」という小見出し（2章・3章14.・28.の参照を含む） | 消す:経緯 |  |  |  |
| A1-915 | 375「フォルダの役割のうち切り抜き・縁取り」 | フォルダの役割のうち切り抜き・縁取り・フォルダの不透明度・フォルダのサムネイル・点の共有・入れ子の深さの制限は持たない | 移す:JSDoc | `js/core/ItemTreeRules.js` `ITEM_KIND` |  |  |
| A1-916 | 375「（穴は複合パスとして入った。」 | 穴は複合パスとして入ったという経緯と3章31.の参照 | 消す:経緯 |  |  |  |
| A1-917 | 375「キャンバスのクリックでフォルダごと選」 | キャンバスのクリックでフォルダごと選ぶことは無い | 移す:JSDoc | `js/core/GroupSelectionRules.js` `resolveGroupCandidates` |  |  |
| A1-918 | 375「整列・分布・基準点などでフォルダを1」 | 整列・分布・基準点などでフォルダを1つのまとまりとして扱うことは無い（図形ごとに扱う） | 移す:JSDoc | `js/edit/ShapeAlignEditor.js` `apply` |  |  |
| A1-919 | 375「一覧の幅の変更・検索・絞り込み・行を」 | 一覧の幅の変更・検索・絞り込み・行を右クリックしたメニュー・すべて折りたたむ/開くボタンは無い | 移す:先頭 | `js/palette/ItemListPanel.js` |  |  |
| A1-920 | 375「名前の編集から`Tab`で次の行の名」 | 名前の編集からTabで次の行の名前へ移ること・名前の欄のmaxlength（長さはItemAttributeRulesが整える）・Ctrl/Shiftを押したままのダブルクリックでの名前の編集は無い | 移す:JSDoc | `js/edit/ItemRenameEditor.js` `rename` |  |  |
| A1-921 | 375「一覧の選択の履歴への記録・一覧の表示」 | 一覧の選択の履歴への記録・一覧のスクロール位置の保存は無い | 移す:JSDoc | `js/wiring/ItemListWiring.js` `ItemListWiring`（保存しない一時的な値だけを持つことは既にある） |  |  |
| A1-922 | 375「描き込む先の保存（作業データ・書き出」 | 描き込む先は書き出し・スナップショットに入れない。ページを開き直す・キャンバスの切り替えで無しになる | 移す:JSDoc | `js/core/VectorModel.js` `getInsertTarget`（保存せず履歴の対象外は`#insertTarget`のJSDocに既にある） |  |  |
| A1-923 | 375「一覧の空いている所のクリックで選択や」 | 一覧の空いている所のクリックで選択や描き込む先を外すことは無い | 移す:JSDoc | `js/wiring/ItemListWiring.js` `ItemListWiring` |  |  |
| A1-924 | 375「重なり順のボタンの復活・一覧のドラッ」 | 重なり順のボタンの復活・一覧のドラッグとキー以外の並べ替えの入口は無い | 移す:JSDoc | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor` |  |  |
| A1-925 | 375「ドラッグで重ねている間に折りたたんだ」 | ドラッグで重ねている間に折りたたんだフォルダが自動で開くこと・横の位置で深さを変えること・キャンバスの上での重なり順のドラッグ・一覧から別のキャンバスへのドラッグは無い | 移す:JSDoc | `js/core/ListDragRules.js` `resolveDropPlace` |  |  |
| A1-926 | 375「目・鍵のドラッグでの連続の切り替え・」 | 目・鍵のドラッグでの連続の切り替え・複数の行の一括の切り替え・目・鍵のキーボードショートカット・すべて表示／すべてロック解除のボタンは無い | 移す:JSDoc | `js/edit/ItemStateEditor.js` `ItemStateEditor` |  |  |
| A1-927 | 375「描き込む先を隠したフォルダ・ロックし」 | 描き込む先を隠したフォルダ・ロックしたフォルダの外へずらすこと・描けないことの知らせは無い | 移す:JSDoc | `js/core/InsertTargetRules.js` `resolveNextInsertTarget` |  |  |
| A1-928 | 375「ロックした図形を選んだときにキャンバ」 | ロックした図形を選んだときにキャンバスに外枠や印を出すこと、位置だけ／色だけのロックは無い | 移す:JSDoc | `js/core/ItemStateRules.js` `resolveLockToggle` |  |  |
| A1-929 | 375「`source`のキーがある今までの」 | sourceのキーがある今までのJSをelementsから読むことは無い（sourceから読む） | 消す:ソース | `js/io/FileContentReader.js` `FileContentReader`（クラスのJSDoc「`source`のキーがあれば`source`だけを使い…`elements`から組み立てない」） |  |  |
| A1-930 | 375「エンジン側の資料の更新。」 | エンジン側の資料の更新をしない | 保留 | このアプリのソースに置き場が無く、プロジェクト全体の約束（3章）か予定（経緯）かを決められない |  |  |
| A1-931 | 375「**パスの編集のPhase（Phas」 | 「パスの編集のPhase（Phase 12）でやらないと決めたこと」という小見出し（3章12.・29.〜31.の参照を含む） | 消す:経緯 |  |  |  |
| A1-932 | 375「点の本当の共有・1つの図形に輪郭を複」 | 点の本当の共有・1つの図形に輪郭を複数持たせることは無い（穴は複合パスのフォルダで作る） | 移す:JSDoc | `js/shapes/Path.js` `Path` |  |  |
| A1-933 | 375「頂点2つの閉じたパス（半月形・レンズ」 | 頂点2つの閉じたパス（半月形・レンズ形を点2つで作ること）は作らない | 消す:重なる | A1-865 | PROJECT_ARCHITECTURE.md:375 |  |
| A1-934 | 375「円・弧への点の追加・削除・分割・区間」 | 円・弧への点の追加・削除・分割・区間の削除と円を開く・切ることは無い | 消す:ソース | `js/shapes/PathVertexRules.js` `planVertexInsertion`（JSDoc「円・弧などの対象外の図形は`null`」）・`js/shapes/PathVertexRules.js` `outlineSourceOf`（JSDoc「円・弧など上記以外は`null`」） |  |  |
| A1-935 | 375「今の曲線・直線の分割（切れる点を持た」 | 今の曲線・直線の分割は無い（切れる点を持たない。今の曲線の制御点は線の上に無い） | 移す:JSDoc | `js/shapes/PathSplitRules.js` `planSplitAtVertices` |  |  |
| A1-936 | 375「ハサミのツール・点を足す専用のツール」 | ハサミのツール・点を足す専用のツール・点を足す・消すキーの新設・分割・区間を消す・開くのキーは無い（足すのは頂点の選択でのダブルクリック、消すのはDelete・Backspace・メニューの「削除」、分割等はボタンだけ） | 移す:JSDoc | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS` |  |  |
| A1-937 | 375「分かれた線を自動でまとめる（フォルダ」 | 分かれた線を自動でまとめる（フォルダに入れる）こと・切った点の位置をずらすこと・分かれた線の端になった点の角の値をそろえ直すことは無い | 移す:JSDoc | `js/shapes/PathSplitRules.js` `planSplitAtVertices` |  |  |
| A1-938 | 375「点を足した直後のカーソルの形の再評価」 | 点を足した直後のカーソルの形の再評価・修飾キーでダブルクリックのふるまいを変えること・頂点の選択での切り取りは無い | 移す:JSDoc | `js/core/VertexEditRules.js` `resolveDoubleClickInsertTarget` |  |  |
| A1-939 | 375「結合する吸い付き（端点への吸い付き）」 | 結合する吸い付き（端点への吸い付き）の対象を広げること、選択（V）の本体のドラッグ・外枠のハンドルの拡大縮小・回転・矢印キー・位置の数値入力での吸い付き、区間の上・図形の中心・外枠の角・グリッドの交点への吸い付き、吸い付く先を示す線（ガイド）の表示、吸い付きのオン・オフの切り替え・吸い付く距離の設定、分割した直後の重なった端の点を結合させずに動かす特別な扱い、描き始めが端点のときの頂点への吸い付くだけは無い | 移す:JSDoc | `js/edit/EndpointSnapper.js` `EndpointSnapper` |  |  |
| A1-940 | 375「円・弧のツールの2つ目の点の吸い付き」 | 円・弧のツールの2つ目の点の吸い付きは無い（2つ目の点は外接する四角の角に当たり、頂点に合わせても円がその頂点を通らないため） | 消す:ソース | `js/shapes/VertexSnapRules.js` `isVertexSnapDrawEndShapeType`（JSDoc「`rect`だけ真。円・弧の2つ目の点は…吸い付かせない」）・`js/edit/EndpointSnapper.js` `findDrawEndSnap`（JSDoc「結合する吸い付きは返さない」） |  |  |
| A1-941 | 375「発注者の決定、2026-11-27）」 | 発注者の決定、2026-11-27という経緯 | 消す:経緯 |  |  |  |
| A1-942 | 375「塗り方の規則の切り替え（`nonze」 | 塗り方の規則の切り替え（nonzero等）は無い（複合パスはevenoddのみ） | 消す:ソース | `js/core/CompoundPathRenderer.js` 先頭（evenoddの塗り） |  |  |
| A1-943 | 375「図形どうしの合体・型抜きなどの形の計」 | 図形どうしの合体・型抜きなどの形の計算は無い | 移す:JSDoc | `js/core/CompoundPathRules.js` `buildDrawUnits` |  |  |
| A1-944 | 375「図形を選んだ状態から1回の操作で複合」 | 図形を選んだ状態から1回の操作で複合パスを作ること・Ctrl+8などのキーの割り当て・右クリックのメニューは無い | 移す:JSDoc | `js/edit/CompoundPathEditor.js` `CompoundPathEditor` |  |  |
| A1-945 | 375「中の図形の行のサムネイルを複合パスの」 | 中の図形の行のサムネイルを複合パスの色で描くこと・フォルダの行のサムネイル・複合パス専用のホバーの強調は無い | 移す:JSDoc | `js/core/ThumbnailRenderer.js` `drawThumbnail` |  |  |
| A1-946 | 375「線の位置（内側・外側。」 | 線の位置（内側・外側）は選べない（線は輪郭の中央に引く） | 保留 | 線を引く描画は図形クラスごと（Line・Rect・Ellipse・Path・Curve）に分かれ、置き場が1つに決められない |  |  |
| A1-947 | 375「複合パスで計画で決めたふるまい（ボタ」 | 複合パスで計画で決めたふるまいは3章31.の「計画で決めたこと」にあるという参照 | 消す:経緯 |  |  |  |
| A1-948 | 375「**画面の骨組みのPhase（Pha」 | 「画面の骨組みのPhase（Phase 13-01）でやらないと決めたこと」という小見出し（3章32.の参照を含む） | 消す:経緯 |  |  |  |
| A1-949 | 375「右のパネルの列の高さの配分・折りたた」 | 右のパネルの列の高さの配分・折りたたみの保存は無い（ページを開き直すと両方開いた・キャンバスの一覧5行に戻る） | 消す:ソース | `js/wiring/SidePanelWiring.js` 先頭（状態は保存せず履歴にも入れない） |  |  |
| A1-950 | 375「パネルのドラッグでの移動・つなぎ替え」 | パネルのドラッグでの移動・つなぎ替え、列の幅の変更は無い | 保留 | 重なりの組（相手：A3-6085）で行き先が食い違う（移し先のファイルが違う）。この行の元の行き先：移す:JSDoc `js/palette/SidePanelColumn.js` `SidePanelColumn` |  |  |
| A1-951 | 375「パネルの追加（塗りの表現のPhase」 | パネルの追加は予定（塗りの表現のPhaseなどで足す） | 消す:経緯 |  |  |  |
| A1-952 | 375「足し方は3章32.）」 | パネルの足し方の手順（3章32.） | 移す:先頭 | `js/palette/SidePanelColumn.js`（複数のファイルに書き足す手順は種類の一覧を持つファイルの先頭のコメントへ） |  |  |
| A1-953 | 375「左のツールバーのドラッグ・見出し」 | 左のツールバーのドラッグ・見出しは無い | 移す:JSDoc | `js/palette/ToolPalette.js` `ToolPalette` |  |  |
| A1-954 | 375「隠す/出すでの絵の位置の補正」 | 隠す/出すでの絵の位置の補正は無い（キャンバスの左上が動く分、絵が画面の上で動いて見える。補正にはビュー変換を動かす処理が要る） | 消す:ソース | `js/wiring/DisplayWiring.js` 表示の切り替えのJSDoc（広がった領域の大きさへの追従はmain.jsのresizeAndRenderViewsが行う） |  |  |
| A1-955 | 375「`floatWindows`系の名前」 | floatWindows系の名前（DisplayState・KeyboardShortcutsのアクション名・CSSのクラス）は旧来のまま変えないという旧称の記録 | 消す:経緯 |  |  |  |
| A1-956 | 375「上端の2行（メニューバーの行・オプシ」 | 上端の2行（メニューバーの行・オプションバーの行）の中身の入れ替えは無い | 移す:先頭 | `js/palette/MenuBar.js` |  |  |
| A1-957 | 375「**メニューバー（3章33.）でやら」 | 「メニューバー（3章33.）でやらないと決めたこと」という小見出し（章の参照を含む） | 保留 | 見出しにPhaseの語は無いが章の参照を含む。直下の各行の行き先が決まれば不要になるか設計側が決める |  |  |
| A1-958 | 375「`Alt`でメニューを開くこと・矢印」 | Altでメニューを開くこと・矢印キーでの項目の移動・右クリックのメニュー・複合パスの項目の✓は無い | 保留 | 重なりの組（相手：A3-6153）で行き先が食い違う（移し先のファイルが違う）。この行の元の行き先：移す:JSDoc `js/wiring/MenuBarWiring.js` `MenuBarWiring`（保存しない・履歴に入れないは既にある） |  |  |
| A1-959 | 375「メニューを開いている間のホイールの抑」 | メニューを開いている間のホイールの抑止は無い（覆いの上のホイールは何もしない。Ctrl+ホイールはブラウザの拡大縮小が働く） | 移す:JSDoc | `js/palette/MenuBar.js` `MenuBar` |  |  |
| A1-960 | 375「ドラッグ中にメニューを開くこと」 | ドラッグ中にメニューを開くことは無い | 消す:ソース | `js/core/MenuBarRules.js` `resolveMenuNamePress`（JSDoc「閉じていてドラッグ中なら開かない」） |  |  |
| A1-961 | 375「ステータスバー・オプションバー・左の」 | ステータスバー・オプションバー・左のツールバーのボタンの移動・項目の追加（キーの割り当ての追加・変更を含む）は無い | 移す:JSDoc | `js/core/MenuItemRules.js` `MENU_DEFINITIONS` |  |  |
| A1-962 | 375「プルダウンが画面の端からはみ出るとき」 | プルダウンが画面の端からはみ出るときの折り返しは無い | 移す:JSDoc | `js/palette/MenuBar.js` `MenuBar` |  |  |
