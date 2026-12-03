# 16_test.md (b) 行き先の表

元の資料: `./_doc/arch/16_test.md`
覆う行の範囲: 69〜165行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 16-501 | 69「**Phase 08-01の新設分**」 | Phase 08-01の新設ファイル数・件数と既存のケースを変えていない旨、ToolRulesのimport元変更の記録 | 消す:経緯 |  |  |  |
| 16-502 | 70「`resolvePressAction`（moveハンドル」 | resolvePressActionのテストの検証範囲（ハンドル優先・本体の選択内外・空白・引数を書き換えない） | 消す:ソース | `test/core/PressActionRules.test.js`（各ケース名・コード） |  |  |
| 16-503 | 70「（12件。Phase 08-02bで」 | 件数と08-02bでの追加の記録 | 消す:経緯 |  |  |  |
| 16-504 | 70「`hit`は素のオブジェクト、」 | テストの補助（hitは素のオブジェクト、isSelectedはSetによる関数で呼び出し引数を記録） | 消す:ソース | `test/core/PressActionRules.test.js` の補助関数（コード） |  |  |
| 16-505 | 71「`resolveCursorShape`（パン中が」 | resolveCursorShapeのテストの検証範囲（パン中・作成/描画中・選択モードの各カーソル・短絡評価） | 消す:ソース | `test/core/CursorShapeRules.test.js`（各ケース名・コード） |  |  |
| 16-506 | 71「（28件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-507 | 71「`InputState`・`OperationMode`は」 | テストはInputState・OperationModeをInputModes.jsからimportする | 消す:ソース | `test/core/CursorShapeRules.test.js` のimport行（コード） |  |  |
| 16-508 | 72「**テストできない箇所（08-01の追加）**」 | 08-01で追加したテストできない箇所の見出し | 消す:経緯 |  |  |  |
| 16-509 | 72「①`FocusKeyYieldRules`」 | FocusKeyYieldRulesはDOMの型に依存しNode.jsでは関数を呼べない | 移す:先頭 | `js/core/FocusKeyYieldRules.js`（DOMの型を関数の中でだけ参照する点はあるが、node --test では関数を呼べない点がまだ無い） |  |  |
| 16-510 | 72「②`wiring/DisplayWiring`」 | DisplayWiringはテストが無い（配線の記述の移動の記録） | 消す:経緯 |  |  |  |
| 16-511 | 72「③`InputTracker`の`handleMouseDown`」 | InputTrackerの一部はテストが無い（確認の状況の記録） | 消す:経緯 |  |  |  |
| 16-512 | 72「いずれもテストプレイで確かめる」 | テストプレイで確かめた旨の記録 | 消す:経緯 |  |  |  |
| 16-513 | 73 | Phase 08-01完了時のテスト件数の記録 | 消す:経緯 |  |  |  |
| 16-514 | 74「**Phase 08-02aの新設・追加分**」 | Phase 08-02aの新設・追加の件数の記録 | 消す:経緯 |  |  |  |
| 16-515 | 75「`computeSpriteFitTransform`（横長」 | computeSpriteFitTransformのテストの検証範囲 | 消す:ソース | `test/core/SpriteFitRules.test.js`（各ケース名・コード） |  |  |
| 16-516 | 75「（16件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-517 | 76「`collectVertexHandles`・`isVertexHandle`。」 | VertexHandleRulesのテストの検証範囲（実物の図形クラスで一覧・判定を確かめる） | 消す:ソース | `test/core/VertexHandleRules.test.js`（各ケース名・コード） |  |  |
| 16-518 | 76「（8件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-519 | 77「頂点の選択。初期値が空」 | VectorModelの頂点の選択のテストの検証範囲 | 消す:ソース | `test/core/VectorModel.selectedVertices.test.js`（各ケース名・コード） |  |  |
| 16-520 | 77「（15件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-521 | 78「既存への追加：」 | 既存8ファイルへの追加件数・計の記録 | 消す:経緯 |  |  |  |
| 16-522 | 78「頂点の選択モードの5通り」 | CursorShapeRulesの頂点の選択モードのテストの検証範囲 | 消す:ソース | `test/core/CursorShapeRules.test.js`（各ケース名・コード） |  |  |
| 16-523 | 78「`includeHandles`が偽のとき」 | PointHitRulesのincludeHandlesのテストの検証範囲 | 消す:ソース | `test/core/PointHitRules.test.js`（各ケース名・コード） |  |  |
| 16-524 | 78「頂点の選択モードは図形種別によらず」 | ToolRulesで頂点の選択モードは図形種別によらず頂点ツール | 消す:ソース | `test/core/ToolRules.test.js`（各ケース名・コード） |  |  |
| 16-525 | 78「`getVertexHandleNames`＝一覧の内容」 | 各図形クラスのgetVertexHandleNamesのテストの検証範囲 | 消す:ソース | `test/shapes/Line.test.js`・`test/shapes/Curve.test.js`・`test/shapes/Rect.test.js`・`test/shapes/Ellipse.test.js`・`test/shapes/Path.test.js` の各ケース名・先頭の責務定義（コード） |  |  |
| 16-526 | 78「`Path`は開いた・閉じた」 | PathのgetVertexHandleNamesは開いた・閉じた・頂点数を変えた後も確かめる | 消す:ソース | `test/shapes/Path.test.js`（各ケース名・コード） |  |  |
| 16-527 | 79 | Phase 08-02aで書き換えた既存のテストの記録 | 消す:経緯 |  |  |  |
| 16-528 | 80 | Phase 08-02aで追加したテストできない箇所の記録 | 消す:経緯 |  |  |  |
| 16-529 | 81 | Phase 08-02a完了時のテスト件数の記録 | 消す:経緯 |  |  |  |
| 16-530 | 82「**Phase 08-02bの新設・追加分**」 | Phase 08-02bの新設・追加の件数の記録 | 消す:経緯 |  |  |  |
| 16-531 | 83「複数の図形にまたがる頂点を更新し」 | VectorModel.updateVerticesのテストの検証範囲 | 消す:ソース | `test/core/VectorModel.updateVertices.test.js`（各ケース名・コード） |  |  |
| 16-532 | 83「（8件。新設）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-533 | 84「`resolveVertexPressAction`（選ばれている頂点」 | resolveVertexPressActionのテストの検証範囲 | 消す:ソース | `test/core/PressActionRules.test.js`（各ケース名・コード） |  |  |
| 16-534 | 84「（+8件。計20件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-535 | 85「`resolveVertexClickSelection`（`Ctrl`なし」 | resolveVertexClickSelection・resolveVertexMarqueeSelectionのテストの検証範囲 | 消す:ソース | `test/core/SelectionRules.test.js`（各ケース名・コード） |  |  |
| 16-536 | 85「（+16件。計36件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-537 | 86「`collectVertexHandlesInRect`（全部入る」 | collectVertexHandlesInRectのテストの検証範囲 | 消す:ソース | `test/core/VertexHandleRules.test.js`（各ケース名・コード） |  |  |
| 16-538 | 86「（+10件。計18件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-539 | 87「3つ以上の組の置き換えで並びが保たれ」 | 頂点の選択の追加ケース（並び・重複・選択集合から外れたときの落ち方） | 消す:ソース | `test/core/VectorModel.selectedVertices.test.js`（各ケース名・コード） |  |  |
| 16-540 | 87「（+4件。計19件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-541 | 88 | Phase 08-02bで書き換えた既存のテストが無い旨の記録 | 消す:経緯 |  |  |  |
| 16-542 | 89 | Phase 08-02bで追加したテストできない箇所と確認の記録 | 消す:経緯 |  |  |  |
| 16-543 | 90 | Phase 08-02b完了時のテスト件数の記録 | 消す:経緯 |  |  |  |
| 16-544 | 91「**Phase 08-03の新設分**」 | Phase 08-03の新設の件数の記録 | 消す:経緯 |  |  |  |
| 16-545 | 92「`resolveNudgeTarget`（`SELECT`で図形を」 | resolveNudgeTarget・buildNudgeGroupKeyのテストの検証範囲 | 消す:ソース | `test/core/NudgeTargetRules.test.js`（各ケース名・コード） |  |  |
| 16-546 | 92「（16件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-547 | 92「`OperationMode`の実物を使う。」 | テストはOperationModeの実物を使う | 消す:ソース | `test/core/NudgeTargetRules.test.js` のimport行（コード） |  |  |
| 16-548 | 93「（17件。それまで」 | 件数と、それまで直接のテストが無かった記録 | 消す:経緯 |  |  |  |
| 16-549 | 93「まとめの鍵（続けた記録が1件に畳まれ」 | HistoryManagerのまとめの鍵と引数なしの既存のふるまいのテストの検証範囲 | 消す:ソース | `test/core/HistoryManager.test.js`（各ケース名・コード） |  |  |
| 16-550 | 93「`capture`・`restore`は素の偽物。」 | テストのcapture・restoreは素の偽物 | 消す:ソース | `test/core/HistoryManager.test.js` の補助（コード） |  |  |
| 16-551 | 94「（2件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-552 | 94「コンストラクタの配線検証だけ」 | KeyboardShortcutsのコンストラクタの配線検証のテストの検証範囲 | 消す:ソース | `test/core/KeyboardShortcuts.test.js` の先頭の責務定義・各ケース名 |  |  |
| 16-553 | 94「`document`を触らない範囲に限る。」 | テストはdocumentを触らない範囲に限る | 消す:ソース | `test/core/KeyboardShortcuts.test.js` の先頭の責務定義（document非依存） |  |  |
| 16-554 | 94「`Proxy`で「除外名以外は関数を返す」」 | テストのコールバック群をProxyで作る補助 | 消す:ソース | `test/core/KeyboardShortcuts.test.js` の補助関数のJSDoc |  |  |
| 16-555 | 95「実物の`VectorModel`・図形クラスと偽の」 | NudgeEditorのテストの検証範囲 | 消す:ソース | `test/edit/NudgeEditor.test.js`（各ケース名・コード） |  |  |
| 16-556 | 95「（11件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-557 | 96 | Phase 08-03で書き換えた既存のテストが無い旨の記録 | 消す:経緯 |  |  |  |
| 16-558 | 97 | Phase 08-03で追加したテストできない箇所と確認の記録 | 消す:経緯 |  |  |  |
| 16-559 | 98 | Phase 08-03完了時のテスト件数の記録 | 消す:経緯 |  |  |  |
| 16-560 | 99「**Phase 08-04の新設分と既存への追加**」 | Phase 08-04の新設・追加の件数の記録 | 消す:経緯 |  |  |  |
| 16-561 | 100「`POSITION_AXIS`（`x`・`y`・凍結）」 | PositionInputRulesのテストの検証範囲 | 消す:ソース | `test/edit/PositionInputRules.test.js`（各ケース名・コード） |  |  |
| 16-562 | 100「（新設。15件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-563 | 100「`StatusReadoutRules`は実物を使う。」 | テストはStatusReadoutRulesの実物を使う | 消す:ソース | `js/edit/PositionInputRules.js` 5-6行（コード。`StatusReadoutRules`のimport。このテストの対象が実物を使う） |  |  |
| 16-564 | 101「テスト名の先頭の`A:`／`B:`で組み方が分かる。」 | PositionInputEditorのテスト名の先頭A:/B:で組み方が分かる | 消す:ソース | `test/edit/PositionInputEditor.test.js` の各ケース名（コード） |  |  |
| 16-565 | 101「（新設。11件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-566 | 101「**A（実物の`NudgeEditor`＋素の偽の記録先）**」 | 組み方Aのテストの検証範囲 | 消す:ソース | `test/edit/PositionInputEditor.test.js`（各ケース名・コード） |  |  |
| 16-567 | 101「**B（偽の`nudgeEditor`）**」 | 組み方Bのテストの検証範囲 | 消す:ソース | `test/edit/PositionInputEditor.test.js`（各ケース名・コード） |  |  |
| 16-568 | 102「`computeVertexHandlesBounds`（頂点1つ」 | computeVertexHandlesBoundsのテストの検証範囲 | 消す:ソース | `test/core/VertexHandleRules.test.js`（各ケース名・コード） |  |  |
| 16-569 | 102「（既存へ+8件。計26件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-570 | 102「実物の図形クラスを使う。」 | テストは実物の図形クラスを使う | 消す:ソース | `test/core/VertexHandleRules.test.js` の先頭の責務定義 |  |  |
| 16-571 | 103「`nudgeWithoutGrouping`（図形が動いて」 | NudgeEditor.nudgeWithoutGroupingのテストの検証範囲 | 消す:ソース | `test/edit/NudgeEditor.test.js`（各ケース名・コード） |  |  |
| 16-572 | 103「（既存へ+5件。計16件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-573 | 104 | Phase 08-04で書き換えた既存のテストの記録 | 消す:経緯 |  |  |  |
| 16-574 | 105 | Phase 08-04で追加したテストできない箇所と確認の記録 | 消す:経緯 |  |  |  |
| 16-575 | 106 | Phase 08-04完了時のテスト件数の記録 | 消す:経緯 |  |  |  |
| 16-576 | 107「**Phase 08-05の新設分と既存への追加**」 | Phase 08-05の新設・追加の件数の記録 | 消す:経緯 |  |  |  |
| 16-577 | 108「素のオブジェクトの`items`（図形クラスを使わない）で」 | ShapeAlignRulesのテストの検証範囲（素の外枠の数値で8操作・件数不足・分布・誤差・未知の操作） | 消す:ソース | `test/edit/ShapeAlignRules.test.js`（各ケース名・コード） |  |  |
| 16-578 | 108「（新設。20件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-579 | 109「実物の`VectorModel`・図形クラス・`ShapeExtentReader`と偽の」 | ShapeAlignEditorのテストの検証範囲（整列・分布の実際・押せないとき・履歴の呼び出し・getAvailability） | 消す:ソース | `test/edit/ShapeAlignEditor.test.js`（各ケース名・コード） |  |  |
| 16-580 | 109「（新設。11件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-581 | 110「図形ごとに違う移動量、存在しないid」 | VectorModel.moveShapesByのテストの検証範囲 | 消す:ソース | `test/core/VectorModel.moveShapesBy.test.js`（各ケース名・コード） |  |  |
| 16-582 | 110「（新設。10件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-583 | 111「選択なしで空配列・1つ」 | ShapeExtentReader.getSelectedBoundsPerShapeのテストの検証範囲 | 消す:ソース | `test/edit/ShapeExtentReader.test.js`（各ケース名・コード） |  |  |
| 16-584 | 111「（既存へ+6件。」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-585 | 112 | Phase 08-05で書き換えた既存のテストが無い旨の記録 | 消す:経緯 |  |  |  |
| 16-586 | 113 | Phase 08-05で追加したテストできない箇所と確認の記録 | 消す:経緯 |  |  |  |
| 16-587 | 114 | Phase 08-05完了時のテスト件数の記録 | 消す:経緯 |  |  |  |
| 16-588 | 115「**直線のツールで線を続けて引く作業（Interrupt。」 | 直線のツールで線を続けて引く作業のテストの新設・追加の記録（Interrupt・3章22.への参照） | 消す:経緯 |  |  |  |
| 16-589 | 116「`replaceDraft`。作成途中の図形が無い」 | VectorModel.replaceDraftのテストの検証範囲 | 消す:ソース | `test/core/VectorModel.replaceDraft.test.js`（各ケース名・コード） |  |  |
| 16-590 | 116「（新設。11件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-591 | 117「作成途中の線の点の並びの6関数」 | PathJoinRulesの作成途中の線の6関数・planDrawnLineJoinのテストの検証範囲 | 消す:ソース | `test/shapes/PathJoinRules.test.js`（各ケース名・コード） |  |  |
| 16-592 | 117「（+32件・`describe` +15）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-593 | 118「`DRAWN_START_SNAP_KIND`・`isDrawnStartSnap`」 | EndpointSnapRulesの描き始めの端点・findDrawnLineSnapTargetのテストの検証範囲 | 消す:ソース | `test/shapes/EndpointSnapRules.test.js`（各ケース名・コード） |  |  |
| 16-594 | 118「（+14件・`describe` +4）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-595 | 119「`roundConstrainedPointFromOriginToUnit`（横」 | roundConstrainedPointFromOriginToUnitのテストの検証範囲 | 消す:ソース | `test/core/UnitSnapRules.test.js`（各ケース名・コード） |  |  |
| 16-596 | 119「（+9件・`describe` +1）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-597 | 120「線を引く手順。偽物の`model`」 | EndpointSnapperの線を引く手順のテストの検証範囲 | 消す:ソース | `test/edit/EndpointSnapper.test.js`（各ケース名・コード） |  |  |
| 16-598 | 120「（+25件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-599 | 121 | 直線のツールで線を続けて引く作業で書き換えた既存のテストが無い旨の記録 | 消す:経緯 |  |  |  |
| 16-600 | 122 | 直線のツールで線を続けて引く作業で追加したテストできない箇所と確認の記録 | 消す:経緯 |  |  |  |
| 16-601 | 123 | 直線のツールで線を続けて引く作業の完了時のテスト件数の記録 | 消す:経緯 |  |  |  |
| 16-602 | 124「**Phase 09-01a（曲線のツール。」 | Phase 09-01aの追加・書き換えの件数の記録 | 消す:経緯 |  |  |  |
| 16-603 | 125「`cubicBezierPoint`（t=0・1で端点」 | cubicBezierPoint・computeSmoothSegmentControlsのテストの検証範囲 | 消す:ソース | `test/shapes/ShapeGeometry.test.js`（各ケース名・コード） |  |  |
| 16-604 | 125「（+10件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-605 | 125「先頭の責務定義のコメントも更新。」 | 先頭のコメントを更新した記録 | 消す:経緯 |  |  |  |
| 16-606 | 126「曲線の区間のコンストラクタ・定数・描画命令」 | Pathの曲線の区間（コンストラクタ・描画・当たり判定・toDrawElement・toJSON・fromJSON）のテストの検証範囲 | 消す:ソース | `test/shapes/Path.test.js`（各ケース名・コード） |  |  |
| 16-607 | 126「（+14件・`describe`+5）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-608 | 126「**書き換え**：区間の種類のエラー文」 | 区間の種類のエラー文の期待値を書き換えた記録 | 消す:経緯 |  |  |  |
| 16-609 | 126「先頭の責務定義のコメントは未更新。」 | 先頭のコメントを更新していない記録 | 消す:経緯 |  |  |  |
| 16-610 | 127「`isDrawnLineShape`、曲線のパス」 | isDrawnLineShapeと曲線のツールの作成途中の線のテストの検証範囲 | 消す:ソース | `test/shapes/PathJoinRules.test.js`（各ケース名・コード） |  |  |
| 16-611 | 127「（+16件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-612 | 127「結合の対象外（`isJoinableLine`が」 | 曲線のパスを結合の対象外とした当時の期待値（09-01bで逆に書き換え） | 消す:経緯 |  |  |  |
| 16-613 | 127「既存のケースは変えていない。」 | 既存のケースを変えていない記録 | 消す:経緯 |  |  |  |
| 16-614 | 128 | Phase 09-01aで足したEndpointSnapRulesのテストの当時の期待値（09-01bで一部書き換え）と件数 | 消す:経緯 |  |  |  |
| 16-615 | 129「曲線のツールの作成途中の線（`isDrawingLine`」 | EndpointSnapperの曲線のツールの作成途中の線のテストの検証範囲 | 消す:ソース | `test/edit/EndpointSnapper.test.js`（各ケース名・コード） |  |  |
| 16-616 | 129「`findDrawnLineSnap`が端点を返さない」 | 曲線のツールの線が端点を返さない当時の期待値（09-01bで書き換え） | 消す:経緯 |  |  |  |
| 16-617 | 129「（+7件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-618 | 129「`test/edit/PathJoiner.test.js`（+1件）：」 | PathJoinerの曲線のパスを含む選択の当時の期待値と件数、PathJoiner.jsは不変の記録 | 消す:経緯 |  |  |  |
| 16-619 | 130「`bezierPath`（描画要素のキー順」 | SpriteSerializerのbezierPathのテストの検証範囲 | 消す:ソース | `test/io/SpriteSerializer.test.js`（各ケース名・コード） |  |  |
| 16-620 | 130「（+7件）：当時の版3・」 | 件数と当時の版3の記録 | 消す:経緯 |  |  |  |
| 16-621 | 130「`checkFormat`が版1〜4を受理」 | 当時の版の範囲の記録 | 消す:経緯 |  |  |  |
| 16-622 | 130「**書き換え**（当時）：`formatVersion`の期待値2→3」 | formatVersionの期待値を書き換えた記録 | 消す:経緯 |  |  |  |
| 16-623 | 131「曲線のパスの見た目の一致（エディタの`draw`と」 | CodeExporterの曲線のパスの見た目の一致のテストの検証範囲 | 消す:ソース | `test/io/CodeExporter.test.js`（各ケース名・コード） |  |  |
| 16-624 | 131「（+11件・`describe`+2）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-625 | 131「手で組み立てた`bezierPath`の読む側の規則」 | CodeExporterの読む側の規則のテストの検証範囲 | 消す:ソース | `test/io/CodeExporter.test.js`（各ケース名・コード） |  |  |
| 16-626 | 131「当時の版4（今は5）の曲線のパスを含むJS」 | FileContentReaderの曲線のパスを含むJSが読めるテストの検証範囲 | 消す:ソース | `test/io/FileContentReader.test.js`（各ケース名・コード） |  |  |
| 16-627 | 131「（+2件・`describe`1つ）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-628 | 132「`curve`の`create`が開いた`Path`」 | ShapeFactoryのcurveのcreate・fromJSONのテストの検証範囲 | 消す:ソース | `test/core/ShapeFactory.test.js`（各ケース名・コード） |  |  |
| 16-629 | 132「（+2件・書き換え1件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-630 | 132「**書き換え**：「`SHAPE_TYPES`の各種別で」 | ケースを書き換えた記録 | 消す:経緯 |  |  |  |
| 16-631 | 133「曲線のパスの往復（開いた・閉じた・直線と曲線の混在」 | DocumentSerializerの曲線のパスの往復のテストの検証範囲 | 消す:ソース | `test/io/DocumentSerializer.roundtrip.test.js`（各ケース名・コード） |  |  |
| 16-632 | 133「（+10件・`describe`+1）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-633 | 133「**置き換え**（期待値は変えない）：」 | 図形の作り方を置き換えた記録 | 消す:経緯 |  |  |  |
| 16-634 | 134 | Phase 09-01aで書き換えた既存のテストの記録 | 消す:経緯 |  |  |  |
| 16-635 | 135 | Phase 09-01aで追加したテストできない箇所と確認の記録 | 消す:経緯 |  |  |  |
| 16-636 | 136 | Phase 09-01a完了時のテスト件数の記録 | 消す:経緯 |  |  |  |
| 16-637 | 137「**Phase 09-01b（曲線のパスと既存の線のつながり）」 | Phase 09-01bの追加・書き換えの件数の記録 | 消す:経緯 |  |  |  |
| 16-638 | 138「コンストラクタの区間ごとの種類の配列（混在」 | Pathのコンストラクタの区間の種類の配列のテストの検証範囲 | 消す:ソース | `test/shapes/Path.test.js`（各ケース名・コード） |  |  |
| 16-639 | 138「（+4件・`describe`+1）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-640 | 139「区間の種類を保つ組み立て（`buildJoinedPath`」 | PathJoinRulesの区間の種類を保つ組み立て・planDrawnLineJoin・planEndpointDragJoinのテストの検証範囲 | 消す:ソース | `test/shapes/PathJoinRules.test.js`（各ケース名・コード） |  |  |
| 16-641 | 139「（+36件・`describe`+10）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-642 | 140「`computeSmoothSegmentControls`は頂点と区間の種類を逆順」 | computeSmoothSegmentControlsの逆順のテストの検証範囲 | 消す:ソース | `test/shapes/ShapeGeometry.test.js`（各ケース名・コード） |  |  |
| 16-643 | 140「（+1件・`describe`+1）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-644 | 141「曲線のパスの吸い付き（`dragged`の閉じられる条件」 | EndpointSnapRulesの曲線のパスの吸い付きのテストの検証範囲 | 消す:ソース | `test/shapes/EndpointSnapRules.test.js`（各ケース名・コード） |  |  |
| 16-645 | 141「（+5件・`describe`+1）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-646 | 142「`findDrawSnap('curve')`」 | EndpointSnapperのfindDrawSnap・finishDrawnLine・実物の組み合わせのテストの検証範囲 | 消す:ソース | `test/edit/EndpointSnapper.test.js`（各ケース名・コード） |  |  |
| 16-647 | 142「（+9件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-648 | 143「結合（ボタン・`J`）で区間の種類を保つ」 | PathJoinerの結合で区間の種類を保つテストの検証範囲 | 消す:ソース | `test/edit/PathJoiner.test.js`（各ケース名・コード） |  |  |
| 16-649 | 143「（+3件）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-650 | 143「コードは変えていない。」 | コードを変えていない記録 | 消す:経緯 |  |  |  |
| 16-651 | 144「直線と曲線が混ざった開いたパスの書き出し・外枠」 | SpriteSerializer・CodeExporterの直線と曲線が混ざった開いたパスのテストの検証範囲 | 消す:ソース | `test/io/SpriteSerializer.test.js`・`test/io/CodeExporter.test.js` の各ケース名（コード） |  |  |
| 16-652 | 144「`test/io/SpriteSerializer.test.js`（+1件）」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-653 | 144「`io/`のコードは変えていない）」 | io/のコードを変えていない記録 | 消す:経緯 |  |  |  |
| 16-654 | 145 | Phase 09-01bで書き換えた既存のテストの記録 | 消す:経緯 |  |  |  |
| 16-655 | 146 | Phase 09-01bで追加したテストできない箇所と確認の記録 | 消す:経緯 |  |  |  |
| 16-656 | 147 | Phase 09-01b完了時のテスト件数の記録 | 消す:経緯 |  |  |  |
| 16-657 | 148「**Phase 09-02a（点の滑らかさ。角）の追加分**」 | Phase 09-02aの新設・追加の件数の記録 | 消す:経緯 |  |  |  |
| 16-658 | 149「`computeSmoothSegmentControls`の第4引数`cornerFlags`」 | computeSmoothSegmentControlsのcornerFlagsのテストの検証範囲 | 消す:ソース | `test/shapes/ShapeGeometry.test.js`（各ケース名・コード） |  |  |
| 16-659 | 149「（+8件・`describe`+1）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-660 | 150「`corners`（既定・第7引数の写し」 | Pathのcornersのテストの検証範囲 | 消す:ソース | `test/shapes/Path.test.js`（各ケース名・コード） |  |  |
| 16-661 | 150「（+14件・`describe`+1）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-662 | 151「`resolveCornerState`（4つの状態」 | PathCornerRulesのテストの検証範囲 | 消す:ソース | `test/shapes/PathCornerRules.test.js`（各ケース名・コード） |  |  |
| 16-663 | 151「（新規。+19件・`describe`+3）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-664 | 152「で途中の角の点が残り」 | PathJoinRulesの結合・閉じるで途中の角の点が残るテストの検証範囲 | 消す:ソース | `test/shapes/PathJoinRules.test.js`（各ケース名・コード） |  |  |
| 16-665 | 152「（+13件・`describe`+1。」 | 件数と補助の追加の記録 | 消す:経緯 |  |  |  |
| 16-666 | 153「対象の集め方・`getView`・`toggle`」 | PathCornerEditorのテストの検証範囲 | 消す:ソース | `test/edit/PathCornerEditor.test.js`（各ケース名・コード） |  |  |
| 16-667 | 153「（新規。+12件・`describe`+3）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-668 | 154「角の点を含むパス（開いた・閉じた）の往復」 | DocumentSerializerの角の点を含むパスの往復のテストの検証範囲 | 消す:ソース | `test/io/DocumentSerializer.roundtrip.test.js`（各ケース名・コード） |  |  |
| 16-669 | 154「（+5件・`describe`+1）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-670 | 154「不正な`corners`（配列でない」 | DocumentSerializerの不正なcornersのスキップのテストの検証範囲 | 消す:ソース | `test/io/DocumentSerializer.errors.test.js`（各ケース名・コード） |  |  |
| 16-671 | 154「（+4件・`describe`+1）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-672 | 154「角の点を含むパス（開いた・閉じた）の`bezierPath`」 | SpriteSerializerの角の点を含むパスのbezierPathのテストの検証範囲 | 消す:ソース | `test/io/SpriteSerializer.test.js`（各ケース名・コード） |  |  |
| 16-673 | 154「（+2件・`describe`+1）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-674 | 154「角の点を含むパス（開いた・閉じた・塗りあり）で」 | CodeExporterの角の点を含むパスの描画命令一致のテストの検証範囲 | 消す:ソース | `test/io/CodeExporter.test.js`（各ケース名・コード） |  |  |
| 16-675 | 154「`io/`のコードは変えていない。」 | io/のコードを変えていない記録 | 消す:経緯 |  |  |  |
| 16-676 | 155 | Phase 09-02aで書き換えた既存のテストが無い旨の記録 | 消す:経緯 |  |  |  |
| 16-677 | 156 | Phase 09-02aで追加したテストできない箇所と確認の記録 | 消す:経緯 |  |  |  |
| 16-678 | 157 | Phase 09-02a完了時のテスト件数の記録 | 消す:経緯 |  |  |  |
| 16-679 | 158「**Phase 09-02b（区間の直線⇔曲線の切り替え）」 | Phase 09-02bの追加の件数の記録 | 消す:経緯 |  |  |  |
| 16-680 | 159「公開になった`segmentKindsOf`」 | PathJoinRules.segmentKindsOfのテストの検証範囲 | 消す:ソース | `test/shapes/PathJoinRules.test.js`（各ケース名・コード） |  |  |
| 16-681 | 159「（+3件・`describe`+1）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-682 | 160「`SegmentKindSwitch`・`resolveSegmentSwitchAvailability`」 | PathSegmentKindRulesのテストの検証範囲 | 消す:ソース | `test/shapes/PathSegmentKindRules.test.js`（各ケース名・コード） |  |  |
| 16-683 | 160「（新規。+34件・`describe`+5）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-684 | 160「補助`makeCurve`は`Curve`のコンストラクタが」 | テストの補助makeCurveはsetVertexで制御点を置く | 消す:ソース | `test/shapes/PathSegmentKindRules.test.js` `makeCurve` のJSDoc・本体（コード） |  |  |
| 16-685 | 161「押せるかの照会・「曲線に」・「直線に」」 | PathCornerEditorの区間の切り替えのテストの検証範囲 | 消す:ソース | `test/edit/PathCornerEditor.segmentSwitch.test.js`（各ケース名・コード） |  |  |
| 16-686 | 161「（新規。+15件・`describe`+4）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-687 | 162「切り替えた図形（開いたパス・閉じた塗りありのパス」 | 切り替えた図形の往復と書き出しのテストの検証範囲 | 消す:ソース | `test/io/DocumentSerializer.roundtrip.test.js`・`test/io/SpriteSerializer.test.js` の各ケース名（コード） |  |  |
| 16-688 | 162「（合計+14件・`describe`+1ずつ）：」 | 件数の記録 | 消す:経緯 |  |  |  |
| 16-689 | 162「当時の版4（今は5）・キー順」 | 当時の版の記録 | 消す:経緯 |  |  |  |
| 16-690 | 162「書き出し形式の当時の版4」 | 当時の版の記録 | 消す:経緯 |  |  |  |
| 16-691 | 162「`io/`のコードは変えていない。」 | io/のコードを変えていない記録 | 消す:経緯 |  |  |  |
| 16-692 | 163 | Phase 09-02bで書き換えた既存のテストが無い旨の記録 | 消す:経緯 |  |  |  |
| 16-693 | 164 | Phase 09-02bで追加したテストできない箇所と確認の記録 | 消す:経緯 |  |  |  |
| 16-694 | 165 | Phase 09-02b完了時のテスト件数の記録 | 消す:経緯 |  |  |  |
| 16-695 | 72「テストのためにソースを書き換えない」 | テストのためにソースを書き換えない（テスト全体の約束） | 残す:3章 | `_doc/arch/16_test.md` 3章（テストの置き方・書き方の約束） | 16_test.md:8 |  |
| 16-696 | 97「対応表そのものは非公開で、テストのために`export`していない」 | KeyboardShortcutsの対応表は非公開でテストのためにexportしていない | 消す:ソース | `js/core/KeyboardShortcuts.js` のコメント「exportしない」（13・118・125・236行） |  |  |
| 16-697 | 109「`moveShapesBy`がその間に呼ばれることは観測しない」 | ShapeAlignEditorのテストは`beginEdit`と`commitEdit`の間で`moveShapesBy`が呼ばれることを観測しない（テストの範囲） | 移す:先頭 | `test/edit/ShapeAlignEditor.test.js`（先頭に範囲の記述が無い。手順は`js/edit/ShapeAlignEditor.js`の`apply`のJSDocにある） |  |  |
| 16-698 | 128「線が直線のパスなら今までどおり」 | 作成途中の線が直線のパスなら既存の端点を返す | 消す:ソース | `test/shapes/EndpointSnapRules.test.js`（ケース名「作成途中の線が直線のパスなら今までどおり既存の端点を返す」） |  |  |
