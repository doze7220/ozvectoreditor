# 表: PROJECT_ARCHITECTURE.md 1章 フォルダ分割の方針・依存方向

* 元の資料: `./PROJECT_ARCHITECTURE.md`
* 表が覆う行の範囲: 376〜388行（空行・区切り線を除く内容の行は377〜385行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| A1-1001 | 377 | 節の見出し「フォルダ分割の方針」。 | 残す:1章 |  |  |  |
| A1-1002 | 378「`core/`：横断的な処理」 | core/の責務：横断的な処理、状態を持たない規則の関数、状態を持つ設定・表示専用の状態のクラス、状態を持たないレンダラー、DOMの購読を含む小さな部品を置く。 | 残す:1章 |  |  |  |
| A1-1003 | 378「規則の関数は使う側で3種類に分かれる」 | 規則の関数を使う側の3区分（core/の処理から・main.jsとwiring/の配線から・その両方から）。 | 消す:ソース | 各ファイルのimport（コード）：`js/core/InputTracker.js`・`js/core/CanvasManager.js`・`js/core/RulerRenderer.js`・`js/main.js`・`js/wiring/` の各ファイル |  |  |
| A1-1004 | 378「どれも状態・DOMを持たない関数で」 | core/の規則の関数は状態・DOMを持たず、`node --test`で確かめられる形にするために切り出している。 | 残す:1章 |  |  |  |
| A1-1005 | 378「`edit/`から使うのは状態を持たない規則の関数だけ」 | edit/からcore/で使うのは状態を持たない規則の関数だけ。 | 残す:1章 |  | PROJECT_ARCHITECTURE.md:385「(3)`edit/ → core/`」 |  |
| A1-1006 | 378「`ScaleHandleRules`（外枠のハンドルの規則」 | ScaleHandleRulesは外枠のハンドルの規則。 | 消す:ソース | `js/core/ScaleHandleRules.js` 先頭の責務定義 |  |  |
| A1-1007 | 378「。Phase 10-01）と」 | ScaleHandleRulesを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1008 | 378「`RotationRules`（外枠の角の外側の回転の規則」 | RotationRulesは外枠の角の外側の回転の規則。 | 消す:ソース | `js/core/RotationRules.js` 先頭の責務定義 |  |  |
| A1-1009 | 378「。Phase 10-02）は、どちらも」 | RotationRulesを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1010 | 378「どちらも`InputTracker`・`CursorShapeRules`」 | ScaleHandleRulesとRotationRulesは、InputTracker・CursorShapeRules（core/の処理）とmain.js（配線）の両方から使う。 | 消す:ソース | `js/core/InputTracker.js`・`js/core/CursorShapeRules.js`・`js/main.js` のimport（コード） |  |  |
| A1-1011 | 378「`RotationRules`は`ScaleHandleRules`の外枠の角」 | RotationRulesはScaleHandleRulesの外枠の角・当たりを使う側。 | 消す:ソース | `js/core/RotationRules.js` 先頭の責務定義（ScaleHandleRules・ReferencePointRules・shapes/ShapeGeometryだけをimport） |  |  |
| A1-1012 | 378「`RotationRules`を`ScaleHandleRules`へ足さず」 | RotationRulesを別ファイルにした理由：ScaleHandleRulesの責務は拡大縮小の規則で、回転の角度・カーソルの絵・回した外枠は別の責務のため。 | 移す:先頭 | `js/core/RotationRules.js` |  |  |
| A1-1013 | 378「`ReferencePointRules`（基準点の名前と外枠の上」 | ReferencePointRulesは基準点の名前と外枠の上の位置の求め方。 | 消す:ソース | `js/core/ReferencePointRules.js` 先頭の責務定義 |  |  |
| A1-1014 | 378「。Phase 10-03）は`RotationRules`」 | ReferencePointRulesを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1015 | 378「の注入（`core/`）と`edit/`の両方が使う」 | ReferencePointRulesはRotationRules・InputTrackerの注入（core/）とedit/の両方が使う基準点の規則。 | 消す:ソース | `js/core/RotationRules.js`・`js/edit/PositionInputEditor.js`・`js/edit/TransformInputEditor.js`・`js/core/TransformInputSettings.js`・`js/main.js`（InputTrackerのgetReferencePoint注入）のimport（コード） |  |  |
| A1-1016 | 378「中心の式は`ScaleHandleRules.computeFrameCenter`を呼ぶ」 | ReferencePointRulesの中心の式はScaleHandleRules.computeFrameCenterを呼ぶ。 | 消す:ソース | `js/core/ReferencePointRules.js` 先頭の責務定義（ScaleHandleRulesの名前と中心の式だけを使う）・import（コード） |  |  |
| A1-1017 | 378「置く理由：規則は操作モード」 | ReferencePointRulesをcore/に置く理由：edit/は操作モードを知らない・palette/はimportを持たない・main.jsは判定・計算を持たない・CanvasManagerは位置を引数で受け取るだけ・InputTrackerへは入れないため、ほかに置き場所が無い。 | 移す:先頭 | `js/core/ReferencePointRules.js` | PROJECT_ARCHITECTURE.md:382「**操作モードを知らない**」 | 相違 |
| A1-1018 | 378「（状態の所有者設計の再分離はしない）」 | 状態の所有者設計の再分離をしないという注記。 | 消す:経緯 |  |  |  |
| A1-1019 | 378「状態を持つものは、表示専用の`DisplayState`」 | DisplayStateは表示専用の状態（保持・切り替え・変更通知のみ）。 | 消す:ソース | `js/core/DisplayState.js` 先頭の責務定義 |  |  |
| A1-1020 | 378「入力の設定の`UnitSnapSettings`・`TransformInputSettings`」 | UnitSnapSettings・TransformInputSettingsは入力の設定の保持・切り替え・変更通知のみ（ViewTransformと同じ形）。 | 消す:ソース | `js/core/UnitSnapSettings.js`・`js/core/TransformInputSettings.js` 先頭の責務定義 |  |  |
| A1-1021 | 378「（Phase 10-03。基準点・比率の鍵」 | TransformInputSettingsを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1022 | 378「カーソル位置の`CanvasCursorTracker`」 | CanvasCursorTrackerはカーソル位置の状態。 | 消す:ソース | `js/core/CanvasCursorTracker.js` 先頭の責務定義 |  |  |
| A1-1023 | 378「`UnitSnapSettings`を`DisplayState`へ足さなかった理由」 | UnitSnapSettingsをDisplayStateへ足さない理由：DisplayStateは表示専用の状態で、スナップの設定は入力の座標を変える設定のため。 | 移す:先頭 | `js/core/UnitSnapSettings.js` |  |  |
| A1-1024 | 378「`TransformInputSettings`を`UnitSnapSettings`へ足さなかった」 | TransformInputSettingsをUnitSnapSettingsへ足さない理由：スナップは座標の丸めで、基準点・比率の鍵は変形の入力の設定という別の責務のため。InputTrackerとedit/の両方が照会で使うのでcore/に置く。 | 移す:先頭 | `js/core/TransformInputSettings.js` |  |  |
| A1-1025 | 378「`CanvasCursorTracker`・`AltKeyGuard`はDOMの購読」 | CanvasCursorTrackerはDOMの購読を含むため、InputTrackerへ入れず小さな部品として分けた。 | 移す:先頭 | `js/core/CanvasCursorTracker.js` |  |  |
| A1-1026 | 378「`InputTracker`から切り出した共有の定数」 | InputTrackerから切り出したInputModes・FocusKeyYieldRules・PressActionRules・CursorShapeRulesは、ふるまいを変えない切り出しで状態の所有者設計の再分離ではない。 | 消す:経緯 |  |  |  |
| A1-1027 | 378「用語は「スナップ」（丸め。」 | 用語の使い分け：「スナップ」（丸め）・「結合する吸い付き」（端点への吸い付き）・「吸い付くだけ」（ほかの図形の頂点への吸い付き）を使い分け、混ぜない。 | 保留 | 用語のプロジェクト全体の約束で、3章（ソースの引き方）に置くか、js/core/UnitSnapSettings.js・js/shapes/EndpointSnapRules.js・js/shapes/VertexSnapRules.js の先頭の定義で足りるか決められないため。 |  |  |
| A1-1028 | 378「（旧称・端点への吸い付き。」 | 「結合する吸い付き」の旧称は端点への吸い付き。 | 消す:経緯 |  |  |  |
| A1-1029 | 378「を使い分け、混ぜない」 | 「吸い付くだけ」を足したPhaseと参照先の章の記録（Phase 12-03。3章12.）。 | 消す:経緯 |  |  |  |
| A1-1030 | 378「`VertexDragRules`（頂点のまとめ移動の座標」 | VertexDragRulesは頂点のまとめ移動の座標の組み立てで、InputTrackerだけが使うcore/の規則。 | 消す:ソース | `js/core/VertexDragRules.js` 先頭の責務定義・`js/core/InputTracker.js` のimport（コード） |  |  |
| A1-1031 | 378「Phase 12-03）は`InputTracker`」 | VertexDragRulesを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1032 | 378「`VertexHandleRules`（ハンドルの一覧・判定・範囲）とは別」 | VertexDragRulesを別ファイルにした理由：VertexHandleRules（ハンドルの一覧・判定・範囲）とは別の責務のため。 | 移す:先頭 | `js/core/VertexDragRules.js` |  |  |
| A1-1033 | 378「（Phase 11。2章・3章14.」 | 図形の一覧・フォルダ・表示とロックの規則を足したPhaseと参照先の章の記録。 | 消す:経緯 |  |  |  |
| A1-1034 | 378「入れ子の並び（`ItemTreeRules`）」 | ItemTreeRulesは入れ子の並びの計算の規則。 | 消す:ソース | `js/core/ItemTreeRules.js` 先頭の責務定義 |  |  |
| A1-1035 | 378「名前と不備の補い（`ItemAttributeRules`）」 | ItemAttributeRulesは名前と不備の補いの規則。 | 消す:ソース | `js/core/ItemAttributeRules.js` 先頭の責務定義 |  |  |
| A1-1036 | 378「入れ子を動かす計算（`GroupTreeRules`。」 | GroupTreeRulesは入れ子を動かす計算の規則。 | 消す:ソース | `js/core/GroupTreeRules.js` 先頭の責務定義 |  |  |
| A1-1037 | 378「アイテムのidの求め方`itemIdOf`の唯一の定義」 | アイテムのidの求め方`itemIdOf`は、GroupTreeRulesだけが定義する。 | 残す:2章 | `js/core/GroupTreeRules.js` `itemIdOf` |  |  |
| A1-1038 | 378「入る場所（`ItemPlaceRules`）」 | ItemPlaceRulesはアイテムの入る場所の規則。 | 消す:ソース | `js/core/ItemPlaceRules.js` 先頭の責務定義 |  |  |
| A1-1039 | 378「表示とロックの判定（`ItemStateRules`。」 | ItemStateRulesは表示とロックの判定の規則。 | 消す:ソース | `js/core/ItemStateRules.js` 先頭の責務定義 |  |  |
| A1-1040 | 378「`visible`・`locked`の値を見るのは」 | `visible`・`locked`の値を見るのはItemStateRulesだけ（例外は不備を補うItemAttributeRulesと読み書きするDocumentSerializer）。 | 消す:重なる | A2-079 |  |  |
| A1-1041 | 378「フォルダの選択と折りたたみ（`GroupSelectionRules`」 | GroupSelectionRules・GroupCollapseRulesはフォルダの選択と折りたたみの規則。 | 消す:ソース | `js/core/GroupSelectionRules.js`・`js/core/GroupCollapseRules.js` 先頭の責務定義 |  |  |
| A1-1042 | 378「描き込む先（`InsertTargetRules`）」 | InsertTargetRulesは描き込む先の規則。 | 消す:ソース | `js/core/InsertTargetRules.js` 先頭の責務定義 |  |  |
| A1-1043 | 378「削除と目の`Alt`+クリック（`RemovalRules`」 | RemovalRules・SoloVisibilityRulesは削除と目のAlt+クリックの規則。 | 消す:ソース | `js/core/RemovalRules.js`・`js/core/SoloVisibilityRules.js` 先頭の責務定義 |  |  |
| A1-1044 | 378「フォルダの操作の受け付け（`GroupCommandRules`）」 | GroupCommandRulesはフォルダの操作の受け付けの規則。 | 消す:ソース | `js/core/GroupCommandRules.js` 先頭の責務定義 |  |  |
| A1-1045 | 378「一覧の行と操作（`ItemRowRules`・`ItemListRules`」 | ItemRowRules・ItemListRules・ListSelectionRules・ListScrollRules・ListDragRulesは一覧の行と操作の規則。 | 消す:ソース | `js/core/ItemRowRules.js`・`js/core/ItemListRules.js`・`js/core/ListSelectionRules.js`・`js/core/ListScrollRules.js`・`js/core/ListDragRules.js` 先頭の責務定義 |  |  |
| A1-1046 | 378「サムネイル（`ThumbnailRules`と、引数だけから描く」 | ThumbnailRules・ThumbnailRendererはサムネイルの規則と、引数だけから描くレンダラー。shapes/はimportせず、図形の共通メソッド`createTransformed`・`draw`・プロパティ`strokeWidth`だけを使う。 | 消す:ソース | `js/core/ThumbnailRules.js`・`js/core/ThumbnailRenderer.js` 先頭の責務定義・`drawThumbnail`のJSDoc（図形の共通メソッドを引数の型に書く）・import（コード） |  |  |
| A1-1047 | 378「どれも状態・DOMを持たない`core/`の関数。判定を」 | フォルダ・一覧の規則はcore/に置く理由：判定をwiring/・palette/・main.jsへ持ち込まず、入れ子の計算・名前の規則をVectorModelとio/で二重に持たないため（io/はcore/をimportできる）。 | 残す:1章 |  | PROJECT_ARCHITECTURE.md:385「`io/`は`edit/`をimportしない」 |  |
| A1-1048 | 378「状態（アイテムの入れ子・選択・選んでいるフォルダ」 | 状態（入れ子・選択・選んでいるフォルダ・折りたたみ・描き込む先）の持ち主はVectorModelだけで、計算は規則へ委ねる。入れ子を変える公開操作はVectorModel.rearrangeItemsの1つ。 | 残す:2章 | `js/core/VectorModel.js` `rearrangeItems` |  |  |
| A1-1049 | 378「手順は`edit/GroupEditor`（まとめる」 | 入れ子を変える手順は、edit/GroupEditor（まとめる・解除・空のフォルダ・削除）とedit/ShapeOrderEditor（重なり順のキー・行のドラッグのmoveTo）が持つ。 | 消す:ソース | `js/edit/GroupEditor.js`・`js/edit/ShapeOrderEditor.js` 先頭の責務定義 |  |  |
| A1-1050 | 378「ファイルを分けた理由：`ItemTreeRules`が`kind`のほかは」 | GroupTreeRulesを分けた理由：ItemTreeRulesがkindのほかは図形のプロパティを読まない約束を保つため、idを読む計算（itemIdOf・wrapUnits等）をGroupTreeRulesに置いた。 | 移す:先頭 | `js/core/GroupTreeRules.js` |  |  |
| A1-1051 | 378「`GroupTreeRules`は「まとめる・解除・除く」の入れ子の計算」 | GroupTreeRules（入れ子の計算）・ItemPlaceRules（場所の値と入れる・動かす）・ItemStateRules（表示・ロックの判定）は別の責務で、GroupTreeRules・ItemPlaceRulesはItemStateRulesをimportしない。 | 消す:ソース | `js/core/GroupTreeRules.js`・`js/core/ItemPlaceRules.js`・`js/core/ItemStateRules.js` 先頭の責務定義・import（コード） |  |  |
| A1-1052 | 378「`edit/`の編集操作は`VectorModel`の照会」 | edit/の編集操作はVectorModelの照会（getEditableShapes等）で対象を絞る。 | 消す:ソース | `js/core/VectorModel.js` `getEditableShapes`・`getEditableSelectedShapes`・`getEditableSelectedIds`のJSDoc | PROJECT_ARCHITECTURE.md:378「表示・ロックの規則を知らない」 |  |
| A1-1053 | 378「各ファイルの使う側は1章の構成図」 | ファイルの使う側は1章の構成図、importと契約の詳細は_doc/arch/の資料にあるという案内文。 | 保留 | 資料内の案内文。書き直し後の資料で分冊を残すかどうかで決まるため。 |  |  |
| A1-1054 | 378「**Phase 12-04（複合パス）**」 | 複合パスの規則を足したPhaseの見出し。 | 消す:経緯 |  |  |  |
| A1-1055 | 378「複合パスのフォルダの規則`CompoundPathRules`」 | CompoundPathRulesは複合パスのフォルダの規則（状態なし・DOMなし・importはItemTreeRules・ItemStateRulesのみ）。 | 消す:ソース | `js/core/CompoundPathRules.js` 先頭の責務定義 |  |  |
| A1-1056 | 378「は、描画（`CanvasManager`）・当たり判定」 | CompoundPathRulesの使う側は9ファイル（CanvasManager・PointHitRules・VectorModel・ItemRowRules・wiring/ItemListWiring・edit/の3ファイル・io/SpriteSerializer）。 | 消す:ソース | 各ファイルのimport（コード）：`js/core/CanvasManager.js`・`js/core/PointHitRules.js`・`js/core/VectorModel.js`・`js/core/ItemRowRules.js`・`js/wiring/ItemListWiring.js`・`js/edit/CompoundPathEditor.js`・`js/edit/ShapeStyleEditor.js`・`js/edit/StyleEyedropper.js`・`js/io/SpriteSerializer.js` |  |  |
| A1-1057 | 378「（`edit/`に置くと`io/`からimportできず」 | CompoundPathRulesをcore/に置く理由：edit/に置くとio/からimportできず、shapes/はアイテム＝フォルダ・表示を知らず、ItemStateRulesの結果を使える層がcore/だけのため。 | 移す:先頭 | `js/core/CompoundPathRules.js` |  |  |
| A1-1058 | 378「複合パス1つの描き方`CompoundPathRenderer`」 | CompoundPathRendererはThumbnailRendererと同じく、`node --test`のためにCanvasManagerから分けたレンダラー。 | 移す:先頭 | `js/core/CompoundPathRenderer.js` |  |  |
| A1-1059 | 378「`core/`内のimportは、`CanvasManager → CompoundPathRules`」 | core/内のCompoundPathRules関係のimport（CanvasManager・VectorModel・PointHitRules・ItemRowRules → CompoundPathRules、CanvasManager → CompoundPathRenderer）。 | 消す:ソース | 各ファイルのimport（コード）：`js/core/CanvasManager.js`・`js/core/VectorModel.js`・`js/core/PointHitRules.js`・`js/core/ItemRowRules.js` | PROJECT_ARCHITECTURE.md:385「`core/`内は`CanvasManager → CompoundPathRules`」 |  |
| A1-1060 | 378「フォルダ・一覧の規則の段は、`CompoundPathRules`が」 | フォルダ・一覧の規則の段：CompoundPathRulesがInsertTargetRules等と同じ段、ItemRowRulesが次、ListDragRulesがその次。 | 消す:ソース | 各ファイルのimport（コード）：`js/core/CompoundPathRules.js`・`js/core/ItemRowRules.js`・`js/core/ListDragRules.js` | PROJECT_ARCHITECTURE.md:385「フォルダ・一覧の規則は`ItemTreeRules`」 |  |
| A1-1061 | 378「**Phase 13-01（画面の骨組み）**」 | 画面の骨組みを足したPhaseの見出し。 | 消す:経緯 |  |  |  |
| A1-1062 | 378「右のパネルの列の高さの配分・最小の高さ」 | SidePanelLayoutRulesは右のパネルの列の高さの配分・最小の高さ・境目のドラッグ・折りたたみの規則で、パネルの種類を知らず何枚でも同じ規則。wiring/SidePanelWiringだけが使う。 | 消す:ソース | `js/core/SidePanelLayoutRules.js` 先頭の責務定義・`js/wiring/SidePanelWiring.js` のimport（コード） |  |  |
| A1-1063 | 378「置く理由：状態・DOMを持たない規則の関数を」 | SidePanelLayoutRulesをcore/に置く理由：規則の関数を`node --test`で確かめるため。palette/は何もimportせず、main.jsとwiring/は判定・計算を持たないので、ほかに置き場所が無い。 | 移す:先頭 | `js/core/SidePanelLayoutRules.js` |  |  |
| A1-1064 | 378「**メニューバー（3章33.）**：メニューの開閉の規則」 | MenuBarRulesはメニューの開閉の規則、MenuItemRulesは項目の定義・押せる/押せない・✓の規則（どちらも状態なし・DOMなし）。 | 消す:ソース | `js/core/MenuBarRules.js`・`js/core/MenuItemRules.js` 先頭の責務定義 |  |  |
| A1-1065 | 378「は、`SidePanelLayoutRules`と同じ理由で`core/`に置く」 | MenuBarRules・MenuItemRulesをcore/に置く理由：SidePanelLayoutRulesと同じ（wiring/MenuBarWiringとKeyboardShortcutsから使う判定・計算で、palette/はimportを持たず、main.js・wiring/は判定を持たないため）。 | 移す:先頭 | `js/core/MenuBarRules.js`・`js/core/MenuItemRules.js` |  |  |
| A1-1066 | 378「`MenuBarRules`は何もimportしない」 | MenuBarRulesは何もimportしない。 | 消す:ソース | `js/core/MenuBarRules.js` 先頭の責務定義 |  |  |
| A1-1067 | 378「`MenuItemRules`は`KeyboardShortcuts`の対応表をimportせず」 | MenuItemRulesはKeyboardShortcutsの対応表をimportしない。対応表と項目のキーの表記・呼ぶ注入の関数名はKeyboardShortcuts.menu.test.jsが突き合わせる。 | 移す:先頭 | `js/core/MenuItemRules.js` |  |  |
| A1-1068 | 378「ファイルの項目の判定に既存の`ItemListRules.isListLocked`」 | MenuItemRulesはファイルの項目の判定にItemListRules.isListLockedをimportして使い、渡すのはcanvasFileOperations.getState()。 | 消す:ソース | `js/core/MenuItemRules.js` 先頭の責務定義（importはItemListRulesのisListLockedだけ）・`fileState`のtypedef |  |  |
| A1-1069 | 378「`MenuItemRules`はキャンバスの管理のロック」 | MenuItemRules.isCanvasManageLockedをメニューの新規・開くの項目とキャンバスの一覧の行のボタンのロックで1か所にしている（mainが`isManageLocked`として注入）。 | 消す:ソース | `js/core/MenuItemRules.js` 先頭の責務定義・`js/palette/CanvasPalette.js` `isManageLocked`のJSDoc |  |  |
| A1-1070 | 379「`shapes/`：1種類の図形（図形クラス」 | shapes/の責務：1種類の図形（図形クラス。種別ごとに1ファイル）と、図形クラスだけが使う共通の関数、図形をまたぐ規則を置く。 | 残す:1章 |  |  |  |
| A1-1071 | 379「幾何の計算（`ShapeGeometry`。3次ベジェの点と」 | ShapeGeometry の点を通るなめらかな曲線の区間の制御点（形の決め方の式）は、この1か所だけ | 消す:重なる | 12-016 |  |  |
| A1-1259 | 379「幾何の計算（`ShapeGeometry`。3次ベジェの点と」 | ShapeGeometry の3次ベジェの点は、この1か所だけ | 移す:JSDoc | `js/shapes/ShapeGeometry.js` `cubicBezierPoint`（JSDoc に唯一の箇所である旨が無い） |  |  |
| A1-1072 | 379「点へのアフィン変換`applyAffineTransformToPoint`」 | 点へのアフィン変換`applyAffineTransformToPoint`は変形の式の唯一の箇所で、各図形クラスのcreateTransformedが使う。 | 消す:ソース | `js/shapes/ShapeGeometry.js` `applyAffineTransformToPoint`のJSDoc・先頭の責務定義 |  |  |
| A1-1073 | 379「（Phase 10-01。各図形クラスの」 | アフィン変換を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1074 | 379「・図形データの検証・」 | 図形データの検証は共通の関数に切り出す。 | 消す:ソース | `js/shapes/ShapeDataValidation.js` 先頭の責務定義 |  |  |
| A1-1075 | 379「`Path`の区間の制御点の分岐の唯一の箇所`resolveSegmentControls`」 | `Path`の区間の制御点の分岐の唯一の箇所は`resolveSegmentControls`で、Pathの非公開`#segmentControls`はこれを呼ぶだけ。PathVertexRulesも使う。 | 消す:ソース | `js/shapes/Path.js` `resolveSegmentControls`・`#segmentControls`のJSDoc |  |  |
| A1-1076 | 379「Phase 12-01）。継承ではなく」 | resolveSegmentControlsを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1077 | 379「継承ではなく関数の切り出し。」 | 図形クラスの共通部分は継承ではなく関数の切り出しで共有する（図形クラスに基底クラスは無い）。詳細は4章への案内を含む。 | 残す:1章 |  |  |  |
| A1-1078 | 379「図形をまたぐ規則（`PathJoinRules`（結合の規則と」 | PathJoinRulesは結合の規則と、直線・曲線のツールで続けて引く線の点の並びの規則（直線とパスの作り分け）。 | 消す:ソース | `js/shapes/PathJoinRules.js` 先頭の責務定義 |  |  |
| A1-1079 | 379「結合できる線（`isJoinableLine`）は続けて引く線の形」 | 結合できる線`isJoinableLine`は続けて引く線の形`isDrawnLineShape`に今の曲線・弧を足した条件で、名前は意味の違いのため分けて残す。 | 消す:ソース | `js/shapes/PathJoinRules.js` `isJoinableLine`・`isDrawnLineShape`のJSDoc |  |  |
| A1-1080 | 379「（Phase 09-03a。頂点2つと曲がり方」 | 今の曲線・弧を結合できる線に足したPhaseの記録（Phase 09-03a・09-03b）。 | 消す:経緯 |  |  |  |
| A1-1081 | 379「今の曲線（Phase 09-03a」 | 今の曲線は頂点2つと曲がり方を持つ区間1つ、弧は頂点3つ（左端・頂上・右端）と曲がり方を持つ区間2つとして読む（chainSourceOf→arcChainSourceOf）。 | 消す:ソース | `js/shapes/PathJoinRules.js` `chainSourceOf`・`arcChainSourceOf`のJSDoc |  |  |
| A1-1082 | 379「Phase 09-01bで広げた」 | 直線・開いたパスを区間の種類を問わないものに広げたPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1083 | 379「結合できる線の端点の読み方は`lineEndpointOf`」 | 結合できる線の端点の読み方は`lineEndpointOf`・`endpointVertexIndexOf`。 | 消す:ソース | `js/shapes/PathJoinRules.js` `lineEndpointOf`・`endpointVertexIndexOf`のJSDoc |  |  |
| A1-1084 | 379「結合・描き足し・閉じるの結果は元の区間の種類」 | 結合・描き足し・閉じるの結果は元の区間の種類と途中の角の点を保つ。 | 消す:ソース | `js/shapes/PathJoinRules.js` 先頭の責務定義 |  |  |
| A1-1085 | 379「`EndpointSnapRules`（結合する吸い付きの規則。」 | EndpointSnapRulesは結合する吸い付きの規則で、吸い付く先の点の走査と距離の測り方はVertexSnapRulesと共有する。 | 消す:ソース | `js/shapes/EndpointSnapRules.js` 先頭の責務定義 |  |  |
| A1-1086 | 379「`VertexSnapRules`（吸い付くだけ＝ほかの図形」 | VertexSnapRulesは吸い付くだけの規則（吸い付く先の頂点の読み方＝図形の種類の分岐はここだけ・いちばん近い頂点・描くツールごとに働く点・結合する吸い付きとの選び方）で、EndpointSnapRules・PathJoinRules・PathVertexRulesをimportする。 | 消す:ソース | `js/shapes/VertexSnapRules.js` 先頭の責務定義・JSDoc・import（コード） |  |  |
| A1-1087 | 379「Phase 12-03。3章12.）・`PathCornerRules`」 | VertexSnapRulesを足したPhaseと参照先の章の記録。 | 消す:経緯 |  |  |  |
| A1-1088 | 379「`PathCornerRules`（パスの点の角・なめらかの判定」 | PathCornerRulesはパスの点の角・なめらかの判定と、「角」のチェックボックスの表示内容・切り替えた新しいパスの組み立ての規則。 | 消す:ソース | `js/shapes/PathCornerRules.js` 先頭の責務定義 |  |  |
| A1-1089 | 379「`PathSegmentKindRules`（区間の直線⇔曲線の切り替え」 | PathSegmentKindRulesは区間の直線⇔曲線の切り替えで、切り替える区間・押せるか・切り替えた新しい図形と点の番号の対応を決める規則。 | 消す:ソース | `js/shapes/PathSegmentKindRules.js` 先頭の責務定義 |  |  |
| A1-1090 | 379「`PathJoinRules.segmentKindsOf`＝「直線は直線の区間1つ」」 | 「直線は直線の区間1つ」の唯一の定義箇所は`PathJoinRules.segmentKindsOf`で、`segmentSpecsOf`と合わせてPathSegmentKindRulesが公開して使う。 | 消す:ソース | `js/shapes/PathJoinRules.js` `segmentKindsOf`・`segmentSpecsOf`のJSDoc |  |  |
| A1-1091 | 379「`PathVertexRules`（頂点の追加・削除の規則。」 | PathVertexRulesは頂点の追加・削除の規則（区間の上の最も近い位置・ベジェの分割・点を足した／消した新しい図形の組み立て）。 | 消す:ソース | `js/shapes/PathVertexRules.js` 先頭の責務定義 |  |  |
| A1-1092 | 379「輪郭の元＝直線・矩形・今の曲線・パス」 | PathVertexRulesは輪郭の元（直線・矩形・今の曲線・パス）を「パスの図形データの形」に読む唯一の箇所で、矩形を閉じた4つの直線の区間として読む唯一の箇所。 | 消す:ソース | `js/shapes/PathVertexRules.js` `outlineSourceOf`のJSDoc |  |  |
| A1-1093 | 379「2次→3次は`chainSourceOf`、区間の制御点は」 | PathVertexRulesは2次→3次をchainSourceOf、区間の制御点をPath.resolveSegmentControls、「直線は直線の区間1つ」をsegmentSpecsOfに任せ、写さない。 | 消す:ソース | `js/shapes/PathVertexRules.js` のimport・呼び出し（コード） |  |  |
| A1-1094 | 379「Phase 12-01。3章29.。選んだ点の輪郭の番号」 | PathVertexRulesを足したPhaseと参照先の章の記録。 | 消す:経緯 |  |  |  |
| A1-1095 | 379「選んだ点の輪郭の番号への読み替え`outlineVertexIndexOf`」 | 選んだ点の輪郭の番号への読み替え`outlineVertexIndexOf`と、両端の点が選ばれている区間の判定`selectedSegmentIndexesOf`（判定の唯一の箇所。PathSegmentKindRules・PathSplitRulesも使う）もPathVertexRulesが持つ。 | 消す:ソース | `js/shapes/PathVertexRules.js` `outlineVertexIndexOf`・`selectedSegmentIndexesOf`のJSDoc |  |  |
| A1-1096 | 379「も持つ。Phase 12-02）」 | outlineVertexIndexOf・selectedSegmentIndexesOfを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1097 | 379「`PathSplitRules`（分割・区間の削除の規則。」 | PathSplitRulesは分割・区間の削除の規則（切れる点・選んでいる区間・ピースの組み立て＝唯一の箇所buildPieces・元の行を引き継ぐ1本の決め方・押せるかの判定）。輪郭の元・選んでいる区間はPathVertexRules、開いた線の端の判定はendpointVertexIndexOfに任せ写さない。 | 消す:ソース | `js/shapes/PathSplitRules.js` 先頭の責務定義・`buildPieces`のJSDoc・import（コード） |  |  |
| A1-1098 | 379「Phase 12-02。3章30.）。第3の種類で」 | PathSplitRulesを足したPhaseと参照先の章の記録。 | 消す:経緯 |  |  |  |
| A1-1099 | 379「第3の種類で、`shapes/`の外から使う」 | 図形をまたぐ規則は第3の種類で、shapes/の外から使う。 | 残す:1章 |  |  |  |
| A1-1100 | 379「`palette/`：1つのUI部品（ツールバーのオプションバー」 | palette/の責務：1つのUI部品（オプションバーはまとまりごとに1つのUI部品）を置く。 | 残す:1章 |  |  |  |
| A1-1101 | 379「ツールバー自体を配線するクラスは無い」 | ツールバー（オプションバー）自体を配線するクラスは無い。 | 保留 | 担うはずのファイルが無く、どのファイルの先頭にも書けない（まとまりごとの配線はmain.js）。1章に置くか決められないため。 |  |  |
| A1-1102 | 379「右のパネルの列の下のパネル（図形の一覧）は`ItemListPanel`」 | ItemListPanelは右のパネルの列の下のパネル（図形の一覧）。行・サムネイルの<canvas>・名前の欄のDOMで、表示とコールバックの通知だけ。図形・VectorModel・InputTracker・HistoryManagerを知らず、importなし。 | 消す:ソース | `js/palette/ItemListPanel.js` 先頭の責務定義・クラスのJSDoc |  |  |
| A1-1103 | 379「（Phase 11-02。行・サムネイル」 | ItemListPanelを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1104 | 379「Phase 11-03で、行の押下の通知」 | 行の押下の通知・動かす行と入る場所の線・描き込む先の印の表示を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1105 | 379「（`.item-list`の子には行以外の要素を足さない）」 | `.item-list`の子には行以外の要素を足さない。 | 移す:先頭 | `js/palette/ItemListPanel.js` |  |  |
| A1-1106 | 379「Phase 11-04bで、行のドラッグの線を」 | 行のドラッグの線・フォルダの中へ入る行の目立たせ・描き込む先の線を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1107 | 379「Phase 13-01で、右のパネルの列のDOM」 | 右のパネルの列のDOM`SidePanelColumn`を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1108 | 379「`SidePanelColumn`（パネルと境目の並びの確認」 | SidePanelColumnは右のパネルの列のDOM（並びの確認・見出しと境目のイベントの通知・クラスと高さの書き込み・生の実測値だけを返すmeasure()）で、パネルの中身・高さの規則・状態を知らず、importなし。 | 消す:ソース | `js/palette/SidePanelColumn.js` 先頭の責務定義・`measure`のJSDoc |  |  |
| A1-1109 | 379「`PaletteLauncher`を消した」 | PaletteLauncherを消したPhaseの記録（開閉するフロートウィンドウが無くなったため）。 | 消す:経緯 |  |  |  |
| A1-1110 | 379「`ToolPalette`のルートは左のツールバー`#left-toolbar`」 | ToolPaletteのルートは左のツールバー#left-toolbar、CanvasPaletteのルートはキャンバスの一覧のパネル#canvas-list-panel。 | 消す:ソース | `js/palette/ToolPalette.js` 先頭の責務定義・`js/palette/CanvasPalette.js` クラスのJSDoc |  |  |
| A1-1111 | 379「（クラス名・ファイル名は変えていない）」 | クラス名・ファイル名は変えていないという注記。 | 消す:経緯 |  |  |  |
| A1-1112 | 379「メニューバーのDOMは`MenuBar`」 | MenuBarはメニューバーのDOM（名前・プルダウン・項目・区切り・覆いの表示とコールバックの通知だけ）で、メニューの定義・押せる/押せない・開閉の規則を知らず、importなし。 | 消す:ソース | `js/palette/MenuBar.js` 先頭の責務定義 |  |  |
| A1-1113 | 379「`CanvasPalette`はファイルの操作（新規作成」 | CanvasPaletteはファイルの操作（新規作成・出力（JS）・開く・インポート）のボタンを持たない（メニューの「ファイル」から行う）。 | 移す:先頭 | `js/palette/CanvasPalette.js` |  |  |
| A1-1114 | 379「`CanvasPalette`は行のボタンのロックを規則の関数」 | CanvasPaletteは行のボタンのロックを規則の関数isManageLockedの注入で受ける（mainがMenuItemRules.isCanvasManageLockedを渡す。関数でなければコンストラクタがError）。 | 消す:ソース | `js/palette/CanvasPalette.js` `isManageLocked`のJSDoc・コンストラクタの`@throws` |  |  |
| A1-1115 | 380「`io/`：作業データ形式の変換」 | io/の責務：作業データ形式の変換・IndexedDBへの読み書き・ファイルの読み取りとダウンロード・スプライト（書き出し形式）の組み立て・読み込みの入口を置く。 | 残す:1章 |  |  |  |
| A1-1116 | 380「（`DocumentSerializer`。図形データの並びを受けて」 | DocumentSerializerは作業データ形式の変換で、図形データの並びを受けて図形の検証・読み飛ばしの記録をするdeserializeShapeElementsを含む。 | 消す:ソース | `js/io/DocumentSerializer.js` 先頭の責務定義・`deserializeShapeElements`のJSDoc |  |  |
| A1-1117 | 380「IndexedDBへの読み書き（`CanvasStorage`）」 | CanvasStorageはIndexedDBへの読み書き。 | 消す:ソース | `js/io/CanvasStorage.js` 先頭の責務定義 |  |  |
| A1-1118 | 380「作業データファイル・スプライトのJSの読み取り」 | DocumentFileIOは作業データファイル・スプライトのJSの読み取りとスプライトのJSのダウンロード。 | 消す:ソース | `js/io/DocumentFileIO.js` 先頭の責務定義 |  |  |
| A1-1119 | 380「スプライト（書き出し形式）の組み立てと外枠」 | SpriteSerializerはスプライト（書き出し形式）の組み立てと外枠（線を含む・含まない）の照会で、復元用のsourceとしてDocumentSerializer.serializeを呼ぶ。 | 消す:ソース | `js/io/SpriteSerializer.js` 先頭の責務定義 |  |  |
| A1-1120 | 380「＝Phase 10-01）の照会」 | 外枠（線を含まない）を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1121 | 380「スプライトJSのテキストの組み立てと実行しない取り出し」 | CodeExporterはスプライトJSのテキストの組み立てと、実行しない取り出し。 | 消す:ソース | `js/io/CodeExporter.js` 先頭の責務定義 |  |  |
| A1-1122 | 380「スプライトの描画要素1つから図形データへの変換」 | DrawElementReaderはスプライトの描画要素1つから図形データへの変換。 | 消す:ソース | `js/io/DrawElementReader.js` 先頭の責務定義 |  |  |
| A1-1123 | 380「。Phase 11-06a）」 | DrawElementReaderを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1124 | 380「開く・インポートで選ばれたファイルの中身の判別」 | FileContentReaderは開く・インポートで選ばれたファイルの中身の判別と図形の復元の入口（sourceがあれば作業データを、無ければelementsから組み立てた図形データをDocumentSerializerへ渡す）。 | 消す:ソース | `js/io/FileContentReader.js` 先頭の責務定義 |  |  |
| A1-1125 | 380「Phase 12-04：`DocumentSerializer`の」 | 複合パスの読み書きを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1126 | 380「`deserializeShapeElements`は、複合パスの図形データの並び」 | deserializeShapeElementsは複合パスの図形データの並びを受けて、複合パスのフォルダ（compound: true）の要素に組み立てて読む（第3引数）。 | 消す:ソース | `js/io/DocumentSerializer.js` `deserializeShapeElements`のJSDoc（`toCompoundShapeData`） |  |  |
| A1-1127 | 380「フォルダの語彙＝`type: 'group'`」 | フォルダの語彙（type: 'group'・compound）を知るのはDocumentSerializerだけ。 | 移す:JSDoc | `js/io/DocumentSerializer.js` `deserializeShapeElements` |  |  |
| A1-1128 | 380「`DrawElementReader`は`compoundPath`の描画要素を」 | DrawElementReaderはcompoundPathの描画要素を輪郭ごとの図形データの並びへ変換し、作業データの語彙は持たない。 | 消す:ソース | `js/io/DrawElementReader.js` 先頭の責務定義 |  |  |
| A1-1129 | 380「`SpriteSerializer`は`core/CompoundPathRules`をimportして」 | SpriteSerializerはcore/CompoundPathRulesをimportして複合パスの描画要素compoundPathを作る。 | 消す:ソース | `js/io/SpriteSerializer.js` 先頭の責務定義・import（コード） |  |  |
| A1-1130 | 381「`check/`：確認用ページ（`sprite-check.html`）専用」 | check/の責務：確認用ページ（sprite-check.html）専用で、DOM・選んだJSの実行・描画を含む。 | 残す:1章 |  |  |  |
| A1-1131 | 381「importは`check/`内と`io/`の`SpriteSerializer`のみ」 | check/のimportはcheck/内とio/のSpriteSerializerのみ。 | 残す:1章 |  | PROJECT_ARCHITECTURE.md:385「`check/ → io`」 |  |
| A1-1132 | 381「（`SpriteSerializer`のimportを通じて」 | SpriteSerializerのimportを通じてio/DocumentSerializer・core/ShapeFactory・core/ItemAttributeRules・shapes/の図形クラスなども読み込まれるが、確認用ページはそれらを呼ばない。 | 消す:ソース | `js/io/SpriteSerializer.js` のimport（コード）・`js/check/` の各ファイルのimport（コード） |  |  |
| A1-1133 | 381「`main.js`・`edit/`・`palette/`・`core/`の状態を持つ」 | check/はmain.js・edit/・palette/・core/の状態を持つモジュールをimportせず、js/の他のモジュール・index.htmlはcheck/をimportしない。 | 残す:1章 |  |  |  |
| A1-1134 | 382「`edit/`：`io/`・`core/`の機能（」 | edit/の責務：io/・core/の機能を組み合わせて図形一式を扱う手順を置く。 | 残す:1章 |  |  |  |
| A1-1135 | 382「のみ`shapes/`の規則も）」 | edit/のうちshapes/の規則もimportするのはPathJoiner・EndpointSnapper・PathCornerEditor・PathVertexEditor・PathSplitEditorだけ。 | 消す:重なる | A1-1209 | PROJECT_ARCHITECTURE.md:385「(1)`edit/ → shapes/`」 |  |
| A1-1136 | 382「貼り付け・複製、履歴のスナップショットの取得・適用」 | ShapeInserter（貼り付け・複製）・SnapshotAdapter（履歴のスナップショットの取得・適用）・CanvasLibrary（キャンバス一覧の管理）・CanvasFileOperations（ファイル操作の組み立て）の役割。 | 消す:ソース | `js/edit/ShapeInserter.js`・`js/edit/SnapshotAdapter.js`・`js/edit/CanvasLibrary.js`・`js/edit/CanvasFileOperations.js` 先頭の責務定義 |  |  |
| A1-1137 | 382「パスの結合、吸い付き（結合する吸い付きと描き足し」 | PathJoinerはパスの結合、EndpointSnapperは吸い付き（結合する吸い付きと描き足し・吸い付くだけの照会）。 | 消す:ソース | `js/edit/PathJoiner.js`・`js/edit/EndpointSnapper.js` 先頭の責務定義 |  |  |
| A1-1138 | 382「選択中の変えられる図形のスタイルの変更（オプションバー」 | ShapeStyleEditorは選択中の変えられる図形のスタイルの変更で、スタイルをまとめて当てる入口applyStyleとD用のresetColorsを含む。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` 先頭の責務定義・`applyStyle`・`resetColors`のJSDoc |  |  |
| A1-1139 | 382「スポイトの待ち受けと取り込み（`StyleEyedropper`）」 | StyleEyedropperはスポイトの待ち受けと取り込み。 | 消す:ソース | `js/edit/StyleEyedropper.js` 先頭の責務定義 |  |  |
| A1-1140 | 382「同じ位置に貼り付け・`Alt`+ドラッグの複製（`ClipboardController`）」 | ClipboardControllerは同じ位置に貼り付け・Alt+ドラッグの複製。 | 消す:ソース | `js/edit/ClipboardController.js` 先頭の責務定義 |  |  |
| A1-1141 | 382「選択中の図形の重なり順の変更（規則`ShapeOrderRules`」 | ShapeOrderRules（規則）とShapeOrderEditor（手順）は選択中の図形の重なり順の変更で、ShapeOrderEditorは行のドラッグが使う出し入れ・並べ替えmoveToも持つ。 | 消す:ソース | `js/edit/ShapeOrderRules.js`・`js/edit/ShapeOrderEditor.js` 先頭の責務定義 |  |  |
| A1-1142 | 382「Phase 11-03で、可否の照会`getAvailability`を消した」 | getAvailabilityを消したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1143 | 382「Phase 11-04bで、一覧の行のドラッグが使う」 | moveToを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1144 | 382「Phase 11-03で足した並び全体を指定する`applyOrder`は消した」 | applyOrderを足して消したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1145 | 382「角の切り替え・区間の切り替え（規則`shapes/PathCornerRules`」 | PathCornerEditorは角の切り替え・区間の切り替えの手順（規則はshapes/PathCornerRules・PathSegmentKindRules）で、対象の点の集め方はcore/VertexTargetRules.collectVertexTargets。 | 消す:ソース | `js/edit/PathCornerEditor.js` 先頭の責務定義・`js/core/VertexTargetRules.js` 先頭の責務定義・import（コード） |  |  |
| A1-1146 | 382「（Phase 12-02で`#collectTargets`の写しをここへ括った）」 | 対象の点の集め方を括ったPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1147 | 382「角の切り替えと区間の切り替えは同じ手順の対象を使うため」 | 角の切り替えと区間の切り替えは同じ手順の対象を使うため同じクラス（PathCornerEditor）にしている。 | 移す:先頭 | `js/edit/PathCornerEditor.js` |  |  |
| A1-1148 | 382「頂点の追加・削除（規則`shapes/PathVertexRules`＋手順」 | PathVertexEditorは頂点の追加・削除の手順（ダブルクリックで足す・選んだ点を消す）で、対象の集め方はcore/VertexTargetRules。 | 消す:ソース | `js/edit/PathVertexEditor.js` 先頭の責務定義 |  |  |
| A1-1149 | 382「Phase 12-01。3章29.）、分割・区間の削除」 | PathVertexEditorを足したPhaseと参照先の章の記録。 | 消す:経緯 |  |  |  |
| A1-1150 | 382「分割・区間の削除（規則`shapes/PathSplitRules`＋手順」 | PathSplitEditorは分割・区間の削除の手順（選んだ点で線を切り分ける・選んでいる区間を消す）で、対象の集め方はcore/VertexTargetRules。 | 消す:ソース | `js/edit/PathSplitEditor.js` 先頭の責務定義 |  |  |
| A1-1151 | 382「Phase 12-02。3章30.）、矢印キーと位置」 | PathSplitEditorを足したPhaseと参照先の章の記録。 | 消す:経緯 |  |  |  |
| A1-1152 | 382「矢印キーと位置の数値入力での移動（手順`NudgeEditor`」 | NudgeEditorは矢印キーと位置の数値入力での移動の手順で、対象の決定はcore/NudgeTargetRules。 | 消す:ソース | `js/edit/NudgeEditor.js` 先頭の責務定義 |  |  |
| A1-1153 | 382「位置の数値の欄の規則`PositionInputRules`と手順」 | PositionInputRules・PositionInputEditorは位置の数値の欄の規則と手順。 | 消す:ソース | `js/edit/PositionInputRules.js`・`js/edit/PositionInputEditor.js` 先頭の責務定義 |  |  |
| A1-1154 | 382「幅・高さ・角度・反転の数値入力の規則`TransformInputRules`」 | TransformInputRules・TransformInputEditorは幅・高さ・角度・反転の数値入力の規則と手順。 | 消す:ソース | `js/edit/TransformInputRules.js`・`js/edit/TransformInputEditor.js` 先頭の責務定義 |  |  |
| A1-1155 | 382「手順`TransformInputEditor`（Phase 10-03）」 | TransformInputEditorを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1156 | 382「整列・分布の規則`ShapeAlignRules`と手順」 | ShapeAlignRules・ShapeAlignEditorは整列・分布の規則と手順。 | 消す:ソース | `js/edit/ShapeAlignRules.js`・`js/edit/ShapeAlignEditor.js` 先頭の責務定義 |  |  |
| A1-1157 | 382「選択中の変えられる図形・見えている全図形の外枠の照会」 | ShapeExtentReaderは選択中の変えられる図形・見えている全図形の外枠の照会（線を含まない外枠・図形1つの外枠getShapeBounds）。 | 消す:ソース | `js/edit/ShapeExtentReader.js` 先頭の責務定義・`getShapeBounds`のJSDoc |  |  |
| A1-1158 | 382「外枠のハンドルの位置の元も（Phase 10-01）」 | 線を含まない外枠の照会を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1159 | 382「一覧のサムネイルの元も（Phase 11-02）」 | getShapeBoundsを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1160 | 382「`core/`は`io/`をimportできないため」 | ShapeExtentReaderをedit/に置く理由：core/はio/をimportできないため、SpriteSerializerの外枠の入口を使うこの照会はedit/に置く。 | 移す:先頭 | `js/edit/ShapeExtentReader.js` | PROJECT_ARCHITECTURE.md:385「`core/`は`io/`・`edit/`」 |  |
| A1-1161 | 382「**操作モードを知らない**：操作モードに依存する」 | edit/は操作モードを知らない。操作モードに依存する判定・処理は中立な注入関数で受け取る。 | 残す:1章 |  | PROJECT_ARCHITECTURE.md:378「`edit/`は操作モードを知らない」 |  |
| A1-1162 | 382「`shouldRestoreSelection`・`prepareSwitch`・`prepareInsert`」 | 中立な注入関数の例：shouldRestoreSelection（SnapshotAdapter）・prepareSwitch（CanvasLibrary）・prepareInsert（CanvasFileOperations）。 | 消す:ソース | `js/edit/SnapshotAdapter.js` `shouldRestoreSelection`・`js/edit/CanvasLibrary.js` `prepareSwitch`・`js/edit/CanvasFileOperations.js` `prepareInsert`のJSDoc |  |  |
| A1-1163 | 382「`getMode`の戻り値を解釈せず`core/NudgeTargetRules`」 | NudgeEditor・PositionInputEditor・TransformInputEditor・PathCornerEditor・PathVertexEditor・PathSplitEditorはgetModeの戻り値を解釈せず、core/NudgeTargetRules（頂点はVertexTargetRules経由）の規則へ渡すだけ。 | 消す:ソース | `js/edit/NudgeEditor.js`・`js/edit/PathCornerEditor.js`・`js/edit/PathVertexEditor.js`・`js/edit/PathSplitEditor.js`・`js/edit/TransformInputEditor.js` 先頭の責務定義・`js/edit/PositionInputEditor.js` クラスのJSDoc |  |  |
| A1-1164 | 382「1件の編集操作の手順（`ShapeOrderEditor`・`NudgeEditor`」 | 1件の編集操作の手順はVectorModel・HistoryManager（EditRecorder）を注入で受け取り、規則の関数だけをimportする。 | 消す:重なる | A1-1220 | PROJECT_ARCHITECTURE.md:385「importするのは`core/`の状態を持たない規則の関数のみ」 |  |
| A1-1165 | 382「`ItemRenameEditor`（Phase 11-02。名前の変更）」 | ItemRenameEditorは名前の変更の手順、ItemStateEditorは目・鍵・その行だけの表示の手順。 | 消す:ソース | `js/edit/ItemRenameEditor.js`・`js/edit/ItemStateEditor.js` 先頭の責務定義 |  |  |
| A1-1166 | 382「（Phase 11-02。名前の変更）」 | ItemRenameEditorを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1167 | 382「（Phase 11-05。目・鍵・その行だけの表示）」 | ItemStateEditorを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1168 | 382「`PositionInputEditor`は`HistoryManager`を持たず」 | PositionInputEditorはHistoryManagerを持たず、動かす操作と履歴の記録をNudgeEditorへ任せる。 | 消す:ソース | `js/edit/PositionInputEditor.js` 先頭の責務定義 |  |  |
| A1-1169 | 382「`ShapeExtentReader`は`wiring/DisplayWiring`が内部に1つ持ち」 | ShapeExtentReaderはDisplayWiringが内部に1つ持ち、main.jsの`// 4.`がもう1つ生成して、renderCurrentState・InputTrackerの注入・PositionInputEditor・ShapeAlignEditor・ItemListWiringが共有する（状態を持たない照会で値は同じ）。 | 消す:ソース | `js/main.js` `// 4.`の生成箇所のコメント・`js/wiring/DisplayWiring.js` のコンストラクタ（コード） |  |  |
| A1-1170 | 382「（Phase 11-02。`getShapeBounds`）」 | ItemListWiringがgetShapeBoundsを使い始めたPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1171 | 382「（2か所。Phase 10-01で生成を」 | 生成を`// 7.10.`から`// 4.`へ移したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1172 | 382「一本化するなら`DisplayWiring`の構成を触るPhaseで」 | ShapeExtentReaderを一本化する予定。 | 消す:経緯 |  |  |  |
| A1-1173 | 382「（Phase 12-04：複合パスの切り替えの1件の編集操作」 | CompoundPathEditorを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1174 | 382「複合パスの切り替えの1件の編集操作`CompoundPathEditor`」 | CompoundPathEditorは複合パスの切り替えの1件の編集操作。 | 消す:ソース | `js/edit/CompoundPathEditor.js` 先頭の責務定義 |  |  |
| A1-1175 | 382「`ShapeStyleEditor`・`StyleEyedropper`は複合パスのスタイルの読み替え」 | ShapeStyleEditor・StyleEyedropperは複合パスのスタイルの読み替えのためcore/CompoundPathRulesをimportする。 | 消す:ソース | `js/edit/ShapeStyleEditor.js`・`js/edit/StyleEyedropper.js` 先頭の責務定義・import（コード） |  |  |
| A1-1176 | 383「`wiring/`：`main.js`から切り出した、DOMの取得」 | wiring/の責務：DOMの取得・購読の登録・同期の配線を置く。 | 残す:1章 |  |  |  |
| A1-1177 | 383「`main.js`から切り出した」 | wiring/はmain.jsから切り出したものという来歴。 | 消す:経緯 |  |  |  |
| A1-1178 | 383「`DisplayWiring`＝ステータスバーの座標・大きさ」 | DisplayWiringはステータスバーの座標・大きさ・グリッドの表示、表示の切り替え・スナップのまとまり・⛶、左右のパネルと?devのウィンドウの表示のbodyのクラスの付け外し。 | 消す:ソース | `js/wiring/DisplayWiring.js` 先頭の責務定義・`float-windows-hidden`の切り替え（コード） |  |  |
| A1-1179 | 383「`ToolIconWiring`＝左のツールバーの選択」 | ToolIconWiringは左のツールバーの選択・頂点の選択のボタンへスプライトJSの絵を描く。 | 消す:ソース | `js/wiring/ToolIconWiring.js` 先頭の責務定義 |  |  |
| A1-1180 | 383「`ItemListWiring`＝図形の一覧の配線」 | ItemListWiringは図形の一覧の配線で、core/のレンダラーThumbnailRendererもimportして呼ぶ。 | 消す:ソース | `js/wiring/ItemListWiring.js` 先頭の責務定義・import（コード） |  |  |
| A1-1181 | 383「（Phase 11-02。3章28.。」 | ItemListWiringを足したPhaseと参照先の章の記録。 | 消す:経緯 |  |  |  |
| A1-1182 | 383「`ItemListRowDrag`＝一覧の行のドラッグの進行」 | ItemListRowDragは一覧の行のドラッグの進行で、DragTrackerを生成して持ち、ItemListWiringだけが使う。 | 消す:ソース | `js/wiring/ItemListRowDrag.js` 先頭の責務定義・import／`#drag`の生成（コード） |  |  |
| A1-1183 | 383「（Phase 11-03。3章28.。」 | ItemListRowDragを足したPhaseと参照先の章の記録。 | 消す:経緯 |  |  |  |
| A1-1184 | 383「`SidePanelWiring`＝右のパネルの列の配線」 | SidePanelWiringは右のパネルの列の配線で、境目専用のドラッグのセッションのためDragTrackerを自分で生成して持ち、ほかのドラッグとDragTrackerを共有しない。 | 消す:ソース | `js/wiring/SidePanelWiring.js` 先頭の責務定義・`#dragTracker`のJSDoc |  |  |
| A1-1185 | 383「（Phase 13-01。3章32.。」 | SidePanelWiringを足したPhaseと参照先の章の記録。 | 消す:経緯 |  |  |  |
| A1-1186 | 383「`MenuBarWiring`＝メニューバーの配線と開閉の状態」 | MenuBarWiringはメニューバーの配線と開閉の状態（#openMenuId。保存しない・履歴の対象外）。 | 消す:ソース | `js/wiring/MenuBarWiring.js` 先頭の責務定義・クラスのJSDoc |  |  |
| A1-1187 | 383「`palette/MenuBar`・`core/MenuBarRules`・`core/MenuItemRules`」 | MenuBarWiringがimportするのはpalette/MenuBar・core/MenuBarRules・core/MenuItemRules・edit/ShapeOrderRules。 | 消す:ソース | `js/wiring/MenuBarWiring.js` のimport（コード） |  |  |
| A1-1188 | 383「ほかの`wiring/`をimportせずインスタンスも受けない」 | MenuBarWiringはほかのwiring/をimportせず、インスタンスも受けない。main.jsだけが使う。 | 移す:先頭 | `js/wiring/MenuBarWiring.js` | PROJECT_ARCHITECTURE.md:385「`wiring/`どうしのimportは無い」 |  |
| A1-1189 | 383「判定・計算の規則は持たない。呼ぶのは」 | wiring/は判定・計算の規則を持たず、core/の規則・palette/の部品・edit/の照会・asset/sprite/のスプライトのdrawと、注入で受け取ったcore/の状態の切り替え・照会・購読のメソッドを呼ぶ。 | 残す:1章 |  |  |  |
| A1-1190 | 383「`MenuBarWiring`は照会だけに`HistoryManager`」 | MenuBarWiringは照会だけにHistoryManager（canUndo・canRedo）・InputTracker（canDeleteSelectionOrVertices）も使う。 | 消す:ソース | `js/wiring/MenuBarWiring.js` クラスのJSDoc（`historyManager`・`inputTracker`のプロパティ） |  |  |
| A1-1191 | 383「（`ItemListRowDrag`・`SidePanelWiring`は例外で」 | ItemListRowDrag・SidePanelWiringは例外で、どちらもcore/DragTrackerを自分で生成して持つ。 | 消す:重なる | A1-1243 | PROJECT_ARCHITECTURE.md:385「`wiring/`が`core/`の状態を持つ部品を生成して持つのは」 |  |
| A1-1192 | 383「`main.js`だけが使い、`js/`の他のフォルダは`wiring/`」 | wiring/はmain.jsだけが使い、js/の他のフォルダはwiring/をimportしない。 | 消す:重なる | A1-1198 | PROJECT_ARCHITECTURE.md:385「`js/`の他のフォルダは`wiring/`をimportしない」 |  |
| A1-1193 | 383「`main.js`の他の配線ブロックは切り出していない」 | main.jsの他の配線ブロックは切り出していないという現状の記録。 | 消す:経緯 |  |  |  |
| A1-1194 | 384「`test/`：自動テスト。」 | test/の責務：自動テストを置く。 | 残す:1章 |  |  |  |
| A1-1195 | 384「Node.jsはテストの実行（`node --test`）にのみ使い」 | Node.jsはテストの実行（`node --test`）にのみ使い、エディタのビルド・配信には使わない。 | 残す:3章 |  |  |  |
| A1-1196 | 384「依存は`test/ → js/`の一方向で」 | test/はjs/へ一方向に依存し、index.html・js/はtest/を参照しない。 | 残す:1章 |  |  |  |
| A1-1197 | 385「**依存方向**：`main.js → edit → io → core → shapes`」 | import方向の本線：main.js → edit → io → core → shapes の一方向。 | 残す:1章 |  |  |  |
| A1-1198 | 385「`main.js`は加えて`wiring/`をimportし」 | main.jsは加えてwiring/をimportし、wiring/はpalette/・edit/・core/・asset/sprite/をimportする。js/の他のフォルダはwiring/をimportしない。 | 残す:1章 |  |  |  |
| A1-1199 | 385「`core/`は`io/`・`edit/`・`palette/`・`wiring/`・`asset/`をimportしない」 | core/はio/・edit/・palette/・wiring/・asset/をimportしない。 | 残す:1章 |  |  |  |
| A1-1200 | 385「`io/`は`edit/`をimportしない（」 | io/はedit/をimportしない。 | 残す:1章 |  | PROJECT_ARCHITECTURE.md:378「（`io/`はcore/をimportできる）」 |  |
| A1-1201 | 385「`io/`のimportは`io/`内と`core/ShapeFactory`」 | io/がimportするのはio/内とcore/ShapeFactory・ItemTreeRules・ItemAttributeRules・ItemStateRules・CompoundPathRulesのみ。 | 消す:ソース | `js/io/DocumentSerializer.js`・`js/io/SpriteSerializer.js` のimport（コード） |  |  |
| A1-1202 | 385「Phase 12-04。`SpriteSerializer`」 | CompoundPathRulesのimportを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1203 | 385「`palette/`は何もimportしない」 | palette/は何もimportしない。 | 残す:1章 |  |  |  |
| A1-1204 | 385「`asset/sprite/`は何もimportしない葉のモジュール」 | asset/sprite/は何もimportしない葉のモジュール。 | 残す:1章 |  |  |  |
| A1-1205 | 385「`check/ → io`（確認用ページ専用」 | check/ → io は確認用ページ専用で、エディタ本体の依存の列とは独立。 | 残す:1章 |  | PROJECT_ARCHITECTURE.md:381「importは`check/`内と`io/`の`SpriteSerializer`のみ」 |  |
| A1-1206 | 385「**循環importは無い。**」 | 循環importは無い。 | 残す:1章 |  |  |  |
| A1-1207 | 385「各ファイルのimportの詳細は`_doc/arch/`」 | importの詳細は_doc/arch/の資料にあるという案内文。 | 保留 | 資料内の案内文。書き直し後の資料で分冊を残すかどうかで決まるため。 |  |  |
| A1-1208 | 385「**一方向の列から外れるimportは次の3種だけ**」 | 一方向の列から外れるimportは次の3種だけ：(1)edit/ → shapes/、(2)shapes/内、(3)edit/ → core/。 | 残す:1章 |  |  |  |
| A1-1209 | 385「(1)`edit/ → shapes/`：」 | edit/ → shapes/は下向きの例外で、PathJoiner・EndpointSnapper・PathCornerEditor・PathVertexEditor・PathSplitEditorだけ（edit/の他のクラスはshapes/をimportしない）。 | 残す:1章 |  | PROJECT_ARCHITECTURE.md:382「のみ`shapes/`の規則も）」 |  |
| A1-1210 | 385「`edit/PathJoiner → shapes/PathJoinRules`」 | edit/の5ファイルがshapes/のどの規則をimportするかの一覧。 | 消す:ソース | `js/edit/PathJoiner.js`・`js/edit/EndpointSnapper.js`・`js/edit/PathCornerEditor.js`・`js/edit/PathVertexEditor.js`・`js/edit/PathSplitEditor.js` のimport（コード） |  |  |
| A1-1211 | 385「`shapes/VertexSnapRules`（Phase 12-03）」 | VertexSnapRulesのimportを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1212 | 385「(2)`shapes/`内：規則のファイルが図形クラス」 | shapes/内：規則のファイルが図形クラス・ほかの規則のファイルをimportする。 | 残す:1章 |  |  |  |
| A1-1213 | 385「`EndpointSnapRules → PathJoinRules`、`VertexSnapRules →」 | shapes/内のimportの組の一覧（EndpointSnapRules・VertexSnapRules・PathCornerRules・PathSegmentKindRules・PathVertexRules・PathSplitRules）。 | 消す:ソース | `js/shapes/` の各規則のimport（コード） |  |  |
| A1-1214 | 385「Phase 12-03。3つともこのファイル」 | VertexSnapRulesのimportを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1215 | 385「`PathJoinRules`は`Line`・`Path`だけを、図形クラスは」 | PathJoinRulesはLine・Pathだけをimportし、図形クラスは規則のファイルをimportしないため循環しない。 | 消す:ソース | `js/shapes/PathJoinRules.js`・`js/shapes/Line.js`・`js/shapes/Curve.js`・`js/shapes/Ellipse.js`・`js/shapes/Rect.js`・`js/shapes/Path.js` のimport（コード） |  |  |
| A1-1216 | 385「(3)`edit/ → core/`：`NudgeEditor`・`PositionInputEditor`」 | edit/ → core/ を持つ17ファイルの一覧と、importするcore/の規則。 | 消す:ソース | `js/edit/` の各ファイルのimport（コード） |  |  |
| A1-1217 | 385「Phase 12-02で`NudgeTargetRules`から替えた」 | PathCornerEditor・PathVertexEditorのimport先を替えたPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1218 | 385「・`ItemPlaceRules`。Phase 12-02）と」 | PathSplitEditorのimportを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1219 | 385「（どれも`core/CompoundPathRules`。Phase 12-04）」 | CompoundPathRulesのimportを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1220 | 385「の17ファイルだけで、importするのは`core/`」 | edit/ → core/ は17ファイルだけで、importするのはcore/の状態を持たない規則の関数のみ（VectorModel・HistoryManager・ShapeExtentReaderは注入で受け取る）。 | 残す:1章 |  | PROJECT_ARCHITECTURE.md:382「1件の編集操作の手順（`ShapeOrderEditor`・`NudgeEditor`」 |  |
| A1-1221 | 385「`edit/`内のimportは、1件の編集操作の手順」 | edit/内のimportは、1件の編集操作の手順・UIの手順がその規則をimportする形だけ。 | 残す:1章 |  |  |  |
| A1-1222 | 385「（`ShapeStyleEditor`・`StyleEyedropper` → `StylePanelRules`」 | edit/内のimportの組の一覧（ShapeStyleEditor・StyleEyedropper → StylePanelRules ほか）。 | 消す:ソース | `js/edit/ShapeStyleEditor.js`・`js/edit/StyleEyedropper.js`・`js/edit/ShapeOrderEditor.js`・`js/edit/ShapeAlignEditor.js`・`js/edit/PositionInputEditor.js`・`js/edit/TransformInputEditor.js` のimport（コード） |  |  |
| A1-1223 | 385「**`core/`内のimportの向き**：処理・レンダラー」 | core/内のimportの向き：処理・レンダラー・小さな部品・状態を持つクラスが状態を持たない規則の関数をimportする向き、ShapeFactoryをimportする向き、InputTrackerが生成して持つDragTrackerをimportする向き、規則の関数が別の規則の関数をimportする向きだけ。 | 残す:1章 |  |  |  |
| A1-1224 | 385「Phase 12-03の`InputTracker → VertexDragRules`」 | InputTracker → VertexDragRulesを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1225 | 385「`VertexDragRules`は何もimportしない」 | VertexDragRulesは何もimportしない。 | 消す:ソース | `js/core/VertexDragRules.js` 先頭の責務定義 |  |  |
| A1-1226 | 385「（`VectorModel`は生成、`InputTracker`・」 | ShapeFactoryをimportするのは、VectorModel（生成）・InputTracker・KeyboardShortcuts・ToolRules（SHAPE_TYPES）・ItemAttributeRules（種類の呼び名）。 | 消す:ソース | `js/core/VectorModel.js`・`js/core/InputTracker.js`・`js/core/KeyboardShortcuts.js`・`js/core/ToolRules.js`・`js/core/ItemAttributeRules.js` のimport（コード） |  |  |
| A1-1227 | 385「`InputTracker`が生成して持つ状態を持つ部品`DragTracker`」 | InputTrackerが生成して持つ状態を持つ部品DragTrackerをimportする。 | 消す:ソース | `js/core/InputTracker.js` のimport・`new DragTracker`（コード） |  |  |
| A1-1228 | 385「逆向き（規則が状態を持つクラスをimportする）は無い」 | 逆向き（規則が状態を持つクラスをimportする）は無い。 | 消す:重なる | A1-1223 |  |  |
| A1-1229 | 385「規則どうしのimportは、式・表・定義を1か所に保ち」 | 規則どうしのimportは、式・表・定義を1か所に保ち写さないためのもので、使われる側が使う側をimportしない一方向に限る。 | 残す:1章 |  |  |  |
| A1-1230 | 385「（`VertexTargetRules → NudgeTargetRules`」 | 規則どうしのimportの組の一覧（VertexTargetRules・ScaleHandleRules・ReferencePointRules・RotationRules・CursorShapeRules・PointHitRules・ListSelectionRules・ThumbnailRenderer）。 | 消す:ソース | `js/core/` の各規則のimport（コード） |  |  |
| A1-1231 | 385「NudgeTargetRules`（Phase 12-02）」 | VertexTargetRules → NudgeTargetRulesを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1232 | 385「フォルダ・一覧の規則は`ItemTreeRules`（何もimportしない）」 | フォルダ・一覧の規則は段に分かれ、自分より前の段だけをimportする。 | 残す:1章 |  |  |  |
| A1-1233 | 385「`GroupTreeRules`、`ItemPlaceRules`・`ItemStateRules`」 | フォルダ・一覧の規則の段の並び（ItemTreeRules → GroupTreeRules → ItemPlaceRules・ItemStateRules・GroupSelectionRules・GroupCollapseRules → InsertTargetRules・RemovalRules・SoloVisibilityRules・CompoundPathRules → ItemRowRules → ListDragRules）。 | 消す:ソース | `js/core/` の各規則のimport（コード） |  |  |
| A1-1234 | 385「`ItemAttributeRules`は`ItemTreeRules`・`ShapeFactory`だけ」 | ItemAttributeRulesがimportするのはItemTreeRules・ShapeFactoryだけ。 | 消す:ソース | `js/core/ItemAttributeRules.js` のimport（コード） |  |  |
| A1-1235 | 385「ほかの規則は何もimportしないか、`InputModes`の値だけ」 | ほかの規則は何もimportしないか、InputModesの値だけをimportする。 | 残す:1章 |  |  |  |
| A1-1236 | 385「Phase 12-01の`VertexEditRules`も」 | VertexEditRulesを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1237 | 385「も`InputModes`の値だけ）」 | VertexEditRulesもInputModesの値だけをimportする。 | 消す:ソース | `js/core/VertexEditRules.js` のimport（コード） |  |  |
| A1-1238 | 385「**`core/ → shapes/`**：`import`文でimportするのは」 | core/ → shapes/ のimport文はcore/ShapeFactoryとcore/RotationRulesの2ファイルだけ。 | 残す:1章 |  |  |  |
| A1-1239 | 385「`shapes/ShapeGeometry`の`applyAffineTransformToPoint`」 | RotationRulesがShapeGeometry.applyAffineTransformToPointをimportするのは、変換の式の唯一の箇所を使い写しを作らないため。ShapeGeometryは何もimportしない。 | 消す:ソース | `js/shapes/ShapeGeometry.js` `applyAffineTransformToPoint`のJSDoc・`js/core/RotationRules.js` 先頭の責務定義・import（コード） |  |  |
| A1-1240 | 385「JSDocの`import()`型参照は、`core/ScaleHandleRules`」 | JSDocのimport()型参照（shapes/ShapeGeometryのAffineTransform）はcore/ScaleHandleRulesとcore/RotationRulesのみ。実行時の依存は無く、ほかのcore/のファイルはshapes/への型参照を足さない。 | 残す:1章 |  |  | 相違 |
| A1-1241 | 385「型参照を使わず同じtypedefを写す案は」 | 型参照を使わず同じtypedefを写す案を採らなかった理由：変換の形の定義が2か所になるため。 | 移す:JSDoc | `js/core/ScaleHandleRules.js` `toScaleTransform`・`js/core/RotationRules.js` `toRotationTransform` |  |  |
| A1-1242 | 385「**`wiring/`**：`wiring/`内のimportは」 | wiring/内のimportはItemListWiring → ItemListRowDragの1件だけ（ItemListRowDragはItemListWiringをimportしない）。 | 残す:1章 |  |  |  |
| A1-1243 | 385「`wiring/`が`core/`の状態を持つ部品を生成して持つのは」 | wiring/がcore/の状態を持つ部品を生成して持つのはItemListRowDragのDragTrackerとSidePanelWiringのDragTrackerの2つだけ（ほかは注入された部品のメソッドを呼ぶだけ。core/DragTrackerはwiring/をimportしない）。 | 残す:1章 |  | PROJECT_ARCHITECTURE.md:383「（`ItemListRowDrag`・`SidePanelWiring`は例外で」 |  |
| A1-1244 | 385「（Phase 13-01。境目専用のドラッグのセッション」 | SidePanelWiringのDragTrackerを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| A1-1245 | 385「境目専用のドラッグのセッションで、ほかのドラッグと」 | SidePanelWiringのDragTrackerは境目専用のドラッグのセッションで、ほかのドラッグとDragTrackerを共有しない。 | 消す:ソース | `js/wiring/SidePanelWiring.js` `#dragTracker`のJSDoc |  |  |
| A1-1246 | 385「**Phase 13-01**：`SidePanelWiring → core/DragTracker`」 | SidePanelWiringを足したPhaseの見出しの記録。 | 消す:経緯 |  |  |  |
| A1-1247 | 385「`SidePanelWiring → core/DragTracker`・`core/SidePanelLayoutRules`」 | SidePanelWiringのimport（core/DragTracker・core/SidePanelLayoutRules・palette/SidePanelColumn）と、SidePanelLayoutRules・SidePanelColumnは何もimportしない。 | 消す:ソース | `js/wiring/SidePanelWiring.js` のimport（コード）・`js/core/SidePanelLayoutRules.js` 先頭の責務定義・`js/palette/SidePanelColumn.js` クラスのJSDoc |  |  |
| A1-1248 | 385「`wiring/`内のimportは変わらず」 | wiring/内のimportは変わらないという注記。 | 消す:経緯 |  |  |  |
| A1-1249 | 385「`SidePanelWiring`は`ItemListWiring`・`DisplayWiring`とimportし合わない」 | SidePanelWiringはItemListWiring・DisplayWiringとimportし合わない。 | 消す:ソース | `js/wiring/SidePanelWiring.js` のimport（コード） |  |  |
| A1-1250 | 385「`core/InputTracker`は`edit/`をimportせず」 | InputTrackerはedit/をimportせず、main.jsが注入したEndpointSnapperのメソッドと第7引数の補助（duplicateSelection・isPickingShape・pickShape・getUnitSnapStep・getSelectionFrameBounds・getReferencePoint・deleteSelectedItems・insertVertexAt・hasRemovableVertices・removeSelectedVertices）を呼ぶだけ。 | 消す:ソース | `js/core/InputTracker.js` `InputAssist`・`EndpointSnapAssist`のtypedef |  |  |
| A1-1251 | 385「**Phase 12-04**：`edit/`内のimportの例外の記述」 | edit/内のimportの例外の記述（ShapeStyleEditor・StyleEyedropper → StylePanelRules）は変わらないという注記。 | 消す:経緯 |  |  |  |
| A1-1252 | 385「`core/`内は`CanvasManager → CompoundPathRules`」 | core/内のCompoundPathRules関係のimportと、CompoundPathRulesがimportするのはItemTreeRules・ItemStateRulesだけ（どちらもこのファイルをimportしない）。 | 消す:ソース | `js/core/CanvasManager.js`・`js/core/VectorModel.js`・`js/core/PointHitRules.js`・`js/core/ItemRowRules.js`・`js/core/CompoundPathRules.js` のimport（コード） | PROJECT_ARCHITECTURE.md:378「`core/`内のimportは、`CanvasManager → CompoundPathRules`」 |  |
| A1-1253 | 385「**メニューバー（3章33.）**：`KeyboardShortcuts → MenuBarRules`」 | メニューバー関係のimport（KeyboardShortcuts → MenuBarRules、MenuItemRules → ItemListRules、wiring/MenuBarWiring → palette/MenuBar・core/MenuBarRules・core/MenuItemRules・edit/ShapeOrderRules）。 | 消す:ソース | `js/core/KeyboardShortcuts.js`・`js/core/MenuItemRules.js`・`js/wiring/MenuBarWiring.js` のimport（コード） |  |  |
| A1-1254 | 385「`main.js → core/MenuItemRules`（`isCanvasManageLocked`を」 | main.jsがcore/MenuItemRules.isCanvasManageLockedをCanvasPaletteへ渡すためにimportする。 | 消す:ソース | `js/main.js` `isCanvasManageLocked`のimport・`js/palette/CanvasPalette.js` `isManageLocked`のJSDoc |  |  |
| A1-1255 | 385「`wiring/`どうしのimportは無い（`MenuBarWiring`は」 | MenuBarWiringはほかのwiring/をimportせず、インスタンスも受けない。 | 消す:重なる | A1-1188 | PROJECT_ARCHITECTURE.md:383「ほかの`wiring/`をimportせずインスタンスも受けない」・385「`wiring/`内のimportは」 | 相違 |
| A1-1256 | 385「`ItemListWiring`の`isCompoundToggleAvailable()`」 | ItemListWiringのisCompoundToggleAvailable()・toggleCompound()とDisplayWiringのfitView()は、main.jsが照会canToggleCompoundとcommandsのtoggleCompound・fitViewの関数にくるんで注入する。 | 消す:ソース | `js/main.js` `canToggleCompound`・`toggleCompound`・`fitView`の注入箇所（コード） |  |  |
| A1-1257 | 378「表示・ロックの規則を知らない」 | ItemStateEditor以外のedit/の編集操作は、表示・ロックの規則を知らない（edit/の編集操作は表示・ロックの規則を知らない）。 | 保留 | 守る側がedit/の多数のファイルにまたがり、1章（edit/の方針）に置くか決められないため。実コードではjs/edit/ItemStateEditor.js:5-6が`core/ItemStateRules.js`・`core/SoloVisibilityRules.js`をimportしており、資料の文は食い違う。 | PROJECT_ARCHITECTURE.md:378「`edit/`の編集操作は`VectorModel`の照会」 | 相違 |
| A1-1258 | 378「`CanvasCursorTracker`・`AltKeyGuard`はDOMの購読」 | AltKeyGuardはInputTracker・KeyboardShortcutsへ入れず小さな部品として分けた。 | 消す:ソース | `js/core/AltKeyGuard.js` `AltKeyGuard`のJSDoc | PROJECT_ARCHITECTURE.md:378「`CanvasCursorTracker`・`AltKeyGuard`はDOMの購読」 |  |
