# `16_test_c.md`（`./_doc/arch/16_test.md` 166〜235行の項目の行き先）

元の資料: `./_doc/arch/16_test.md`
表が覆う行の範囲: 166〜235行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 16-1001 | 166 | Phase 09-03aの追加分の見出しと件数（新設ファイル無し・tests/suitesの増減・タスクごとの件数） | 消す:経緯 |  |  |  |
| 16-1002 | 167「（+17件・`describe`+1）」 | Path.test.jsの追加件数・describe数の記録 | 消す:経緯 |  |  |  |
| 16-1003 | 167「区間の指定（文字列と区間の値」 | Path.test.jsが確かめる内容（SEGMENT_KIND_BEZIER・区間の指定・形・塗り・setVertex・toJSON/fromJSON） | 消す:ソース | `test/shapes/Path.test.js` 各`describe`・`it`の中身（コード） |  |  |
| 16-1004 | 168「（+26件・`describe`+9）」 | PathJoinRules.test.jsの追加件数・describe数の記録 | 消す:経緯 |  |  |  |
| 16-1005 | 168「今の曲線の変換（`cubic」 | PathJoinRules.test.jsが確かめる内容と補助makeCurve・idOf・makeSpecPath・JOIN_REJECTED_KINDS | 消す:ソース | `test/shapes/PathJoinRules.test.js` 各`describe`・`it`と補助関数（コード） |  |  |
| 16-1006 | 169「（+4件・`describe`+1。」 | EndpointSnapRules.test.jsの追加件数・describe数と、describe名に付くPhase番号の記録 | 消す:経緯 |  |  |  |
| 16-1007 | 169「今の曲線の端点への吸い付き（」 | EndpointSnapRules.test.jsが今の曲線の端点への吸い付きを確かめること | 消す:ソース | `test/shapes/EndpointSnapRules.test.js` 各`describe`・`it`（コード） |  |  |
| 16-1008 | 170「（`describe`+1ずつ。合計+8件）」 | PathCornerRules.test.js・PathSegmentKindRules.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1009 | 170「曲がり方を持つ区間に接する点が」 | 両テストが確かめる内容（LINE_CORNER・planCornerToggle・「直線に」「曲線に」） | 消す:ソース | `test/shapes/PathCornerRules.test.js` `test/shapes/PathSegmentKindRules.test.js` 各`describe`・`it`（コード） |  |  |
| 16-1010 | 171「（合計+4件）」 | PathJoiner.test.js・EndpointSnapper.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1011 | 171「今の曲線と直線の`canJoin`」 | 両テストが確かめる内容（canJoin・join・Undo/Redo・joinDraggedEndpoint・commitDrawnLineのkeepId） | 消す:ソース | `test/edit/PathJoiner.test.js` `test/edit/EndpointSnapper.test.js` 各`it`（コード） |  |  |
| 16-1012 | 172「（合計+17件）」 | io/のテストの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1013 | 172「作業データの版は当時の4のまま」 | 作業データの版は当時は4だったという過去との比較 | 消す:経緯 |  |  |  |
| 16-1014 | 172「当時の4のまま。今は5」 | 作業データの版は今5 | 消す:ソース | `js/io/DocumentSerializer.js` `CURRENT_DOCUMENT_VERSION`（コード） |  |  |
| 16-1015 | 172「`io/`のコードは変えていない」 | io/のコードは変えていないという作業の記録 | 消す:経緯 |  |  |  |
| 16-1016 | 172「曲がり方を持つ区間を含むパスの作業データの往復」 | 3つのioテストが確かめる内容（往復・不正な引っ張る点のスキップ・bezierPathのcubic・外枠） | 消す:ソース | `test/io/DocumentSerializer.roundtrip.test.js` `test/io/DocumentSerializer.errors.test.js` `test/io/SpriteSerializer.test.js` 各`it`（コード） |  |  |
| 16-1017 | 173 | Phase 09-03aで書き換えた既存テストの記録（11ケースの一覧・補助の新設・それ以外は変えていない） | 消す:経緯 |  |  |  |
| 16-1018 | 174 | Phase 09-03aの追加で「テストできない箇所」とテストプレイで確かめることの記録 | 消す:経緯 |  |  |  |
| 16-1019 | 175 | Phase 09-03a完了時の件数の記録 | 消す:経緯 |  |  |  |
| 16-1020 | 176 | Phase 09-03bの追加分の見出しと件数の記録 | 消す:経緯 |  |  |  |
| 16-1021 | 177「（+36件・`describe`+10。」 | PathJoinRules.test.jsの弧の追加件数・describe数の記録 | 消す:経緯 |  |  |  |
| 16-1022 | 177「`classifyJoin`の弧・変換（頂点3つ」 | 弧の結合のテストの内容と補助ARC_K・makeArc・arcBeziers・assertSegmentsNear・assertArcPartOnEllipse・assertDegenerateArcPart | 消す:ソース | `test/shapes/PathJoinRules.test.js` 各`describe`・`it`と補助関数（コード） |  |  |
| 16-1023 | 178「（+7件・`describe`+1。」 | EndpointSnapRules.test.jsの弧の追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1024 | 178「弧の左端・右端が吸い付く・中心と頂上は対象外」 | EndpointSnapRules.test.jsの弧の吸い付きのテストの内容 | 消す:ソース | `test/shapes/EndpointSnapRules.test.js` 各`describe`・`it`（コード） |  |  |
| 16-1025 | 178「（+2件・`describe`+1）：頂上」 | PathCornerRules.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1026 | 178「頂上・弧の右端だった点が`LINE_CORNER`」 | PathCornerRules.test.jsの内容（弧の点がLINE_CORNERで「角」が押せない） | 消す:ソース | `test/shapes/PathCornerRules.test.js` 各`it`（コード） |  |  |
| 16-1027 | 178「（+3件・`describe`+1）：「直線に」」 | PathSegmentKindRules.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1028 | 178「「直線に」は区間0だけが直線になり」 | PathSegmentKindRules.test.jsの内容（弧を含むパスの「直線に」「曲線に」） | 消す:ソース | `test/shapes/PathSegmentKindRules.test.js` 各`it`（コード） |  |  |
| 16-1029 | 179「PathJoiner.test.js`（+2件）」 | PathJoiner.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1030 | 179「EndpointSnapper.test.js`（+6件）」 | EndpointSnapper.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1031 | 179「弧と直線の`canJoin`・`join`の区間」 | PathJoiner.test.js・EndpointSnapper.test.jsの弧のテストの内容 | 消す:ソース | `test/edit/PathJoiner.test.js` `test/edit/EndpointSnapper.test.js` 各`it`（コード） |  |  |
| 16-1032 | 180「（+6件・`describe`+1）」 | DocumentSerializer.roundtrip.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1033 | 180「（+3件・`describe`+1）」 | SpriteSerializer.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1034 | 180「作業データの版は当時の4のまま」 | 作業データの版は当時は4だったという過去との比較 | 消す:経緯 |  |  |  |
| 16-1035 | 180「当時の4のまま（今は5」 | 作業データの版は今5 | 消す:ソース | `js/io/DocumentSerializer.js` `CURRENT_DOCUMENT_VERSION`（コード） |  |  |
| 16-1036 | 180「`io/`のコードは変えていない」 | io/のコードは変えていないという作業の記録 | 消す:経緯 |  |  |  |
| 16-1037 | 180「弧と直線・半月形の閉じた塗りあり」 | DocumentSerializer.roundtrip.test.js・SpriteSerializer.test.jsの弧のテストの内容 | 消す:ソース | `test/io/DocumentSerializer.roundtrip.test.js` `test/io/SpriteSerializer.test.js` 各`it`（コード） |  |  |
| 16-1038 | 181 | Phase 09-03bで書き換えた既存テストの記録 | 消す:経緯 |  |  |  |
| 16-1039 | 182 | Phase 09-03bの追加で「テストできない箇所」とテストプレイで確かめることの記録 | 消す:経緯 |  |  |  |
| 16-1040 | 183 | Phase 09-03b完了時の件数の記録 | 消す:経緯 |  |  |  |
| 16-1041 | 184「（新設ファイル2：」 | Phase 10-01の追加分の見出し・新設ファイル・件数の記録 | 消す:経緯 |  |  |  |
| 16-1042 | 184「期待値はすべて手計算の固定値」 | Phase 10-01で足したテストの期待値はすべて手計算の固定値 | 消す:経緯 |  |  |  |
| 16-1043 | 185「ShapeGeometry.test.js`（+3件）」 | ShapeGeometry.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1044 | 185「（各+6件）・`Ellipse」 | Line・Curve・Rect・Ellipseの各テストの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1045 | 185「Path.test.js`（+9件）」 | Path.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1046 | 185「`applyAffineTransformToPoint`（拡大」 | ShapeGeometry.test.jsと図形5テストのcreateTransformedの確かめる内容 | 消す:ソース | `test/shapes/ShapeGeometry.test.js` `test/shapes/Line.test.js` `test/shapes/Curve.test.js` `test/shapes/Rect.test.js` `test/shapes/Ellipse.test.js` `test/shapes/Path.test.js` 各`it`（コード） |  |  |
| 16-1047 | 186「SpriteSerializer.test.js`（+9件）」 | SpriteSerializer.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1048 | 186「ShapeExtentReader.test.js`（+5件）」 | ShapeExtentReader.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1049 | 186「`computeShapesGeometryBounds`（線・矩形が」 | SpriteSerializer.test.js・ShapeExtentReader.test.jsの確かめる内容 | 消す:ソース | `test/io/SpriteSerializer.test.js` `test/edit/ShapeExtentReader.test.js` 各`it`（コード） |  |  |
| 16-1050 | 187「（新規・13件）」 | VectorModel.replaceShapesKeepingIds.test.jsの新設・件数の記録 | 消す:経緯 |  |  |  |
| 16-1051 | 187「複数の差し替えで通知1回」 | replaceShapesKeepingIds.test.jsの確かめる内容と、警告の数え方（console.warnの差し替えとfinallyでの復元） | 消す:ソース | `test/core/VectorModel.replaceShapesKeepingIds.test.js` 先頭の責務定義と各`it`（コード） |  |  |
| 16-1052 | 188「（新規・94件）」 | ScaleHandleRules.test.jsの新設・件数の記録 | 消す:経緯 |  |  |  |
| 16-1053 | 188「8つのハンドルの位置と並び」 | ScaleHandleRules.test.jsの確かめる内容 | 消す:ソース | `test/core/ScaleHandleRules.test.js` 先頭の責務定義と各`it`（コード） |  |  |
| 16-1054 | 189「（+7件。計27件）」 | PressActionRules.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1055 | 189「（+9件。計44件）」 | CursorShapeRules.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1056 | 189「順0（外枠のハンドルが空白」 | PressActionRules.test.js・CursorShapeRules.test.jsの確かめる内容 | 消す:ソース | `test/core/PressActionRules.test.js` `test/core/CursorShapeRules.test.js` 各`it`（コード） |  |  |
| 16-1057 | 190「（+6件・`describe`+1。計8件）」 | KeyboardShortcuts.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1058 | 190「`isCancelableDrag`だけを欠く配線検証」 | KeyboardShortcuts.test.jsの確かめる内容（findCancelableDragBindingの照会） | 消す:ソース | `test/core/KeyboardShortcuts.test.js` 先頭の責務定義と各`it`（コード） |  |  |
| 16-1059 | 191「SpriteSerializer.test.js`（+9件）」 | SpriteSerializer.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1060 | 191「roundtrip.test.js`（+7件）」 | DocumentSerializer.roundtrip.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1061 | 191「当時の版4（今は5）」 | 作業データの版は当時は4だったという過去との比較 | 消す:経緯 |  |  |  |
| 16-1062 | 191「（今は5）」 | 作業データの版は今5 | 消す:ソース | `js/io/DocumentSerializer.js` `CURRENT_DOCUMENT_VERSION`（コード） |  |  |
| 16-1063 | 191「`createTransformed`した6種（直線」 | 2つのioテストが確かめる内容（変形した6種の書き出しと往復） | 消す:ソース | `test/io/SpriteSerializer.test.js` `test/io/DocumentSerializer.roundtrip.test.js` 各`it`（コード） |  |  |
| 16-1064 | 192 | Phase 10-01で書き換えた既存のテストは無かったという記録 | 消す:経緯 |  |  |  |
| 16-1065 | 193 | Phase 10-01の追加で「テストできない箇所」とテストプレイで確かめることの記録 | 消す:経緯 |  |  |  |
| 16-1066 | 194 | Phase 10-01完了時の件数の記録 | 消す:経緯 |  |  |  |
| 16-1067 | 195「（新設ファイル2：」 | Phase 10-02の追加・書き換え分の見出し・新設ファイル・件数・InputTracker等のテストを置かなかった記録 | 消す:経緯 |  |  |  |
| 16-1068 | 195「期待値は手計算の固定値か、輪郭」 | Phase 10-02で足したテストの期待値は手計算の固定値か、輪郭の点と半径の組での比較 | 消す:経緯 |  |  |  |
| 16-1069 | 196「（新設・4件）」 | InputModes.test.jsの新設・件数の記録 | 消す:経緯 |  |  |  |
| 16-1070 | 196「`ROTATING_SELECTION`の値」 | InputModes.test.jsが確かめる内容（InputStateの値・CANCELABLE_DRAG_STATES） | 消す:ソース | `test/core/InputModes.test.js` 先頭の責務定義と各`it`（コード） |  |  |
| 16-1071 | 197「（+6件・`describe`+2。計100件）」 | ScaleHandleRules.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1072 | 197「`collectFrameCorners`（`nw`」 | ScaleHandleRules.test.jsの確かめる内容（collectFrameCorners・computeFrameCenter） | 消す:ソース | `test/core/ScaleHandleRules.test.js` 各`it`（コード） |  |  |
| 16-1073 | 198「（新設・34件）」 | RotationRules.test.jsの新設・件数の記録 | 消す:経緯 |  |  |  |
| 16-1074 | 198「`hitTestRotationZone`（4つの角の外側」 | RotationRules.test.jsの確かめる内容 | 消す:ソース | `test/core/RotationRules.test.js` 先頭の責務定義と各`it`（コード） |  |  |
| 16-1075 | 199「（+5件。計32件）」 | PressActionRules.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1076 | 199「（+6件。計50件）」 | CursorShapeRules.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1077 | 199「第4引数`rotationCorner`」 | PressActionRules.test.js・CursorShapeRules.test.jsの確かめる内容 | 消す:ソース | `test/core/PressActionRules.test.js` `test/core/CursorShapeRules.test.js` 各`it`（コード） |  |  |
| 16-1078 | 200「（計122件）」 | Ellipse.test.jsの件数の記録 | 消す:経緯 |  |  |  |
| 16-1079 | 200「回していない円・弧の`ctx.ellipse`引数」 | Ellipse.test.jsの確かめる内容（形の読み方・描画・当たり判定・createTransformed） | 消す:ソース | `test/shapes/Ellipse.test.js` 各`it`（コード） |  |  |
| 16-1080 | 200「90°の厳密な値と30°＋平行移動の許容量1e-9」 | Line・Curve・Rect・Pathの各テストのcreateTransformed（回転）のdescribeの内容 | 消す:ソース | `test/shapes/Line.test.js` `test/shapes/Curve.test.js` `test/shapes/Rect.test.js` `test/shapes/Path.test.js` 各`it`（コード） |  |  |
| 16-1081 | 201「（+2件）」 | PathJoinRules.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1082 | 201「回した弧（`u = (0, 60)`」 | PathJoinRules.test.jsの確かめる内容（回した弧・裏返した弧の端点・頂点・引っ張る点） | 消す:ソース | `test/shapes/PathJoinRules.test.js` 各`it`（コード） |  |  |
| 16-1083 | 202「（計81件）」 | SpriteSerializer.test.jsの件数の記録 | 消す:経緯 |  |  |  |
| 16-1084 | 202「（計64件）」 | CodeExporter.test.jsの件数の記録 | 消す:経緯 |  |  |  |
| 16-1085 | 202「当時の版4（今は5）」 | 作業データの版は当時は4だったという過去との比較 | 消す:経緯 |  |  |  |
| 16-1086 | 202「（今は5）」 | 作業データの版は今5 | 消す:ソース | `js/io/DocumentSerializer.js` `CURRENT_DOCUMENT_VERSION`（コード） |  |  |
| 16-1087 | 202「45°回した全周の外枠の閉じた式との一致」 | SpriteSerializer.test.jsの確かめる内容 | 消す:ソース | `test/io/SpriteSerializer.test.js` 各`it`（コード） |  |  |
| 16-1088 | 202「`ellipse`の`rotation`（有限値をそのまま」 | CodeExporter.test.jsの確かめる内容（ellipseのrotationの出力） | 消す:ソース | `test/io/CodeExporter.test.js` 各`it`（コード） |  |  |
| 16-1089 | 203「（計16件）」 | DocumentSerializer.migration.test.jsの件数の記録 | 消す:経緯 |  |  |  |
| 16-1090 | 203「（計132件）」 | DocumentSerializer.roundtrip.test.jsの件数の記録 | 消す:経緯 |  |  |  |
| 16-1091 | 203「今の約束の位置は不変（ulpずれ」 | 版2→3のマイグレーションのテストの内容 | 消す:ソース | `test/io/DocumentSerializer.migration.test.js` 版2→3の`describe`（コード） |  |  |
| 16-1092 | 203「回した図形の往復（90°・30°」 | DocumentSerializer.roundtrip.test.jsの確かめる内容 | 消す:ソース | `test/io/DocumentSerializer.roundtrip.test.js` 各`it`（コード） |  |  |
| 16-1093 | 204「（+1件。計9件）」 | KeyboardShortcuts.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1094 | 204「`CANCELABLE_DRAG_STATES`が`ROTATING_SELECTION`を含むか」 | KeyboardShortcuts.test.jsの確かめる内容（Escの例外の照会を渡したとき16通りの修飾キーでcancelが返る） | 消す:ソース | `test/core/KeyboardShortcuts.test.js` 各`it`（コード） |  |  |
| 16-1095 | 205 | Phase 10-02で書き換えた既存テスト（版の値・rotationのキー・弧の上下の裏返し・追加ケース）の記録 | 消す:経緯 |  |  |  |
| 16-1096 | 206「`isScalingSelection()`が`CANCELABLE_DRAG_STATES`を使うこと」 | isScalingSelectionがCANCELABLE_DRAG_STATESで判定すること | 消す:ソース | `js/core/InputTracker.js` `isScalingSelection`（JSDoc：Escで中断できるドラッグかの判定の対象の状態の一覧はCANCELABLE_DRAG_STATES。コード：`CANCELABLE_DRAG_STATES.includes(this.state)`） |  |  |
| 16-1097 | 206 | Phase 10-02の追加で「テストできない箇所」とテストプレイで確かめること・確認項目のRES参照の記録 | 消す:経緯 |  |  |  |
| 16-1098 | 207 | Phase 10-02完了時の件数の記録 | 消す:経緯 |  |  |  |
| 16-1099 | 208「（新設ファイル5：」 | Phase 10-03の追加・書き換え分の見出し・新設ファイル・件数・テストを置かなかった記録 | 消す:経緯 |  |  |  |
| 16-1100 | 208「期待値は手計算の固定値。回した」 | Phase 10-03で足したテストの期待値は手計算の固定値で、回した・裏返した円・弧の座標を比べる | 消す:経緯 |  |  |  |
| 16-1101 | 209「（新設・9件・`describe`+3）」 | ReferencePointRules.test.jsの新設・件数の記録 | 消す:経緯 |  |  |  |
| 16-1102 | 209「`REFERENCE_POINT`の9つの値と凍結」 | ReferencePointRules.test.jsが確かめる内容 | 消す:ソース | `test/core/ReferencePointRules.test.js` 先頭の責務定義と各`it`（コード） |  |  |
| 16-1103 | 210「（新設・12件・`describe`+4）」 | TransformInputSettings.test.jsの新設・件数の記録 | 消す:経緯 |  |  |  |
| 16-1104 | 210「初期値（中心・外れている）」 | TransformInputSettings.test.jsが確かめる内容 | 消す:ソース | `test/core/TransformInputSettings.test.js` 先頭の責務定義と各`it`（コード） |  |  |
| 16-1105 | 211「（+3件。既存のケースは変えていない）」 | RotationRules.test.jsの追加件数と既存ケースを変えていない記録 | 消す:経緯 |  |  |  |
| 16-1106 | 211「`computeRotationCenter(frame, 名前)`が9か所」 | RotationRules.test.jsの確かめる内容（基準点を渡した回転の中心） | 消す:ソース | `test/core/RotationRules.test.js` 各`it`（コード） |  |  |
| 16-1107 | 212「（+4件。組み立て補助A・B」 | PositionInputEditor.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1108 | 212「に省ける引数`referencePoint`を足し」 | PositionInputEditor.test.jsの補助A・Bが省ける引数referencePointを持ち、渡したらgetReferencePointを注入し省けば注入しないこと | 消す:ソース | `test/edit/PositionInputEditor.test.js` 補助関数と各`it`（コード） |  |  |
| 16-1109 | 212「既定（注入なし）は中心」 | PositionInputEditor.test.jsの確かめる内容（基準点ごとの表示と移動量・頂点は基準点によらない） | 消す:ソース | `test/edit/PositionInputEditor.test.js` 各`it`（コード） |  |  |
| 16-1110 | 213「（新設・23件）」 | TransformInputRules.test.jsの新設・件数の記録 | 消す:経緯 |  |  |  |
| 16-1111 | 213「`canTransformSelection`・`buildSizeInputView`」 | TransformInputRules.test.jsが確かめる内容 | 消す:ソース | `test/edit/TransformInputRules.test.js` 先頭の責務定義と各`it`（コード） |  |  |
| 16-1112 | 214「（新設・23件）」 | TransformInputEditor.test.jsの新設・件数の記録 | 消す:経緯 |  |  |  |
| 16-1113 | 214「Phase 11-06aで`source`が無くなった」 | スプライトの書き出しの最上位のキーからsourceが無くなった経緯 | 消す:経緯 |  |  |  |
| 16-1114 | 214「実物の`VectorModel`・図形（`Rect`」 | TransformInputEditor.test.jsの確かめる内容（押せる条件・幅・高さ・角度・反転・履歴の往復） | 消す:ソース | `test/edit/TransformInputEditor.test.js` 先頭の責務定義と各`it`（コード） |  |  |
| 16-1115 | 214「**保存・書き出し**：」 | TransformInputEditor.test.jsの保存・書き出しの確認（往復・SpriteSerializerの最上位のキー・作業データのversionが5・基準点と鍵のキーが無い） | 消す:ソース | `test/edit/TransformInputEditor.test.js` 保存・書き出しの各`it`（コード） |  | 相違 |
| 16-1116 | 215「（+2件。既存のケースは変えていない）」 | KeyboardShortcuts.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1117 | 215「（新設・9件・`describe`+1）」 | KeyboardShortcuts.keydown.test.jsの新設・件数の記録 | 消す:経緯 |  |  |  |
| 16-1118 | 215「`flipHorizontal`だけ・`flipVertical`だけを欠く配線検証」 | KeyboardShortcuts.test.jsの確かめる内容 | 消す:ソース | `test/core/KeyboardShortcuts.test.js` 各`it`（コード） |  |  |
| 16-1119 | 215「`#handleKeyDown`を通した照合（`Shift`」 | KeyboardShortcuts.keydown.test.jsの確かめる内容 | 消す:ソース | `test/core/KeyboardShortcuts.keydown.test.js` 先頭の責務定義と各`it`（コード） |  |  |
| 16-1120 | 215「`globalThis`へ仮の値を置く」 | KeyboardShortcuts.keydown.test.jsはglobalThisへ仮の値を置き、afterで戻す | 消す:ソース | `test/core/KeyboardShortcuts.keydown.test.js` 先頭の責務定義（documentとDOMの型の仮の値をglobalThisへ置き、afterで戻す） | 16_test.md:8 |  |
| 16-1121 | 216 | Phase 10-03で書き換えた既存テスト（PositionInputEditor.test.jsの6件ほか）の記録 | 消す:経緯 |  |  |  |
| 16-1122 | 217 | Phase 10-03の追加で「テストできない箇所」とテストプレイで確かめること・確認項目のRES参照の記録 | 消す:経緯 |  |  |  |
| 16-1123 | 218 | Phase 10-03完了時の件数の記録 | 消す:経緯 |  |  |  |
| 16-1124 | 219 | Interrupt（使われないハンドルの処理の整理）のテストの見出し・追加と削除の件数・日付・参照の記録 | 消す:経緯 |  |  |  |
| 16-1125 | 220「・`describe`+1・9件）」 | PointHitRules.test.jsの追加件数・describe数の記録 | 消す:経緯 |  |  |  |
| 16-1126 | 220「新しい`describe`「classifyPointHit: 頂点でないハンドル」」 | PointHitRules.test.jsの確かめる内容（頂点でないハンドルがあっても奥の頂点が当たる）と補助関数3つ | 消す:ソース | `test/core/PointHitRules.test.js` 該当の`describe`と補助関数（コード） |  |  |
| 16-1127 | 220「頂点どうしの重なりの1件以外は、直す前に」 | 直す前に失敗することを確かめたという確認の記録 | 消す:経緯 |  |  |  |
| 16-1128 | 220「`test/shapes/Line.test.js`（+1件）」 | Line.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1129 | 220「中点では`hitTestHandle`が`null`」 | Line.test.jsの確かめる内容（中点ではhitTestHandleがnull） | 消す:ソース | `test/shapes/Line.test.js` 該当の`it`（コード） |  |  |
| 16-1130 | 220「（+2件・`describe`+1）：`hitTestHandle`」 | Ellipse.test.jsの追加件数の記録 | 消す:経緯 |  |  |  |
| 16-1131 | 220「`hitTestHandle`は5か所（円・弧・回した円）」 | Ellipse.test.jsの確かめる内容（5か所でnull・getVertexIndexForHandleがnull） | 消す:ソース | `test/shapes/Ellipse.test.js` 該当の`describe`・`it`（コード） |  |  |
| 16-1132 | 221 | 消した処理のテストを削除した記録（削除したテストの一覧） | 消す:経緯 |  |  |  |
| 16-1133 | 222 | Interruptで書き換えた既存のテストの記録 | 消す:経緯 |  |  |  |
| 16-1134 | 223「`#classifyPoint`は`classifyPointHit`の結果をそのまま返す」 | InputTrackerの#classifyPointはclassifyPointHitの結果をそのまま返す | 消す:ソース | `js/core/InputTracker.js` `#classifyPoint`（コード） |  |  |
| 16-1135 | 223「頂点だけに絞る規則は`PointHitRules`のテスト」 | 頂点だけに絞る規則はPointHitRules.test.jsで確かめている | 消す:ソース | `test/core/PointHitRules.test.js` describe「classifyPointHit: 頂点でないハンドル」（コード） |  |  |
| 16-1136 | 223 | Interruptの追加で「テストできない箇所」とテストプレイで確かめること・確認項目のRES参照の記録 | 消す:経緯 |  |  |  |
| 16-1137 | 224 | Interrupt完了時の件数の記録 | 消す:経緯 |  |  |  |
| 16-1138 | 225 | Phase 06-04の追加で「テストできない箇所」とテストプレイで確かめることの記録（旧称を含む） | 消す:経緯 |  |  |  |
| 16-1139 | 226「**書き換えた既存のテスト（06-04）**：無し」 | Phase 06-04で書き換えた既存テストは無かったという記録 | 消す:経緯 |  |  |  |
| 16-1140 | 226「保存の往復を`io/`のテストに足さなかったのは」 | 保存の往復を足さなかった理由の記録（並べ替えはgetShapesの順を変えるだけでio/へ渡る形が変わらない） | 消す:経緯 |  |  |  |
| 16-1141 | 226「`DocumentSerializer.roundtrip.test.js`が混在の描画順」 | DocumentSerializer.roundtrip.test.jsが混在の描画順・idの往復を確かめていること | 消す:ソース | `test/io/DocumentSerializer.roundtrip.test.js` 各`it`（コード） |  |  |
| 16-1142 | 226「`SpriteSerializer.test.js`が描画要素の描画順」 | SpriteSerializer.test.jsが描画要素の描画順を確かめていること | 消す:ソース | `test/io/SpriteSerializer.test.js` 各`it`（コード） |  |  |
| 16-1143 | 226「並べ替え後の並びがそのまま渡ることは」 | 並べ替え後の並びがそのまま渡ることはShapeOrderEditor.test.jsで確かめている | 消す:ソース | `test/edit/ShapeOrderEditor.test.js` 先頭の責務定義（保存と書き出しへの追従） |  |  |
| 16-1144 | 227「**版を上げるとき**」 | 作業データ形式の版を上げるときはtest/io/へマイグレーションのテスト（旧版が現行版として読める・引数を書き換えない等）を足す | 移す:JSDoc | `js/io/DocumentSerializer.js` `MIGRATIONS`（手順3つにテストを足す手順が無い） |  |  |
| 16-1145 | 227「現在は版5で`MIGRATIONS`に版1→版2」 | 現在は版5でMIGRATIONSに版1→2・2→3・3→4・4→5がある | 消す:ソース | `js/io/DocumentSerializer.js` `MIGRATIONS`・`CURRENT_DOCUMENT_VERSION` |  |  |
| 16-1146 | 227「移行は`test/io/DocumentSerializer.migration.test.js`で確かめている」 | 移行のテストは版1→2・2→3がDocumentSerializer.migration.test.js、版4→5がDocumentSerializer.compound.test.jsにある | 移す:先頭 | `test/io/DocumentSerializer.migration.test.js`（版1→2・2→3だけを確かめる。版4→5の移行のテストの場所を足す） |  | 相違 |
| 16-1147 | 227「`MIGRATIONS`は非公開のため」 | MIGRATIONSは非公開（exportしない定数） | 消す:ソース | `js/io/DocumentSerializer.js` `MIGRATIONS`（コード） |  |  |
| 16-1148 | 227「全体失敗の経路は引き続きテストしていない」 | マイグレーションが未定義・throw・オブジェクト以外を返す場合の経路は今テストが無いという確認の記録 | 消す:経緯 |  |  |  |
| 16-1149 | 228「**テストできない箇所（07-01の追加）**」 | Phase 07-01の追加で「テストできない箇所」とテストプレイで確かめることの記録 | 消す:経緯 |  |  |  |
| 16-1150 | 228「規則そのものは`test/core/ToolRules.test.js`」 | ツールの規則そのものはToolRules.test.jsで確かめている | 消す:ソース | `test/core/ToolRules.test.js` 先頭の責務定義 |  |  |
| 16-1151 | 228「`ToolRules.test.js`は`ToolRules.js`・`InputModes.js`」 | ToolRules.test.jsはToolRules.js・InputModes.js・ShapeFactory.jsをimportし、InputTracker.jsはimportしない | 消す:ソース | `test/core/ToolRules.test.js` import（コード） |  |  |
| 16-1152 | 228「（Phase 08-01で`OperationMode`を」 | OperationModeをInputModes.jsへ移した結果という経緯 | 消す:経緯 |  |  |  |
| 16-1153 | 228「`InputModes.js`の最上位でDOMに触れる変更をすると壊れる」 | InputModes.jsの最上位でDOMに触れるとNode.jsのテストが壊れる | 消す:ソース | `js/core/InputModes.js` 先頭の責務定義（import・DOM・判定を持たない） |  |  |
| 16-1154 | 229 | Phase 07-01で書き換えた既存テストは無かったという記録 | 消す:経緯 |  |  |  |
| 16-1155 | 230「**テストできない箇所（06-02の追加）**」 | Phase 06-02の追加で「テストできない箇所」とテストプレイで確かめることの記録 | 消す:経緯 |  |  |  |
| 16-1156 | 230「（Phase 08-01で`InputTracker.js`から」 | isSpaceOperatedInputElementをInputTracker.jsから移動した経緯 | 消す:経緯 |  |  |  |
| 16-1157 | 230「`HTMLInputElement`に依存し、Node.jsには無い」 | isSpaceOperatedInputElementなどはHTMLInputElementに依存し、Node.jsには無い | 消す:ソース | `js/core/FocusKeyYieldRules.js` `isSpaceOperatedInputElement`（DOMの型は関数の中でだけ参照する） |  |  |
| 16-1158 | 230「テストのためにソースを書き換えない」 | テストのためにソースを書き換えない | 消す:重なる | 16-695 | 16_test.md:7・72・233 |  |
| 16-1159 | 230「`OptionBarStyleGroup`（DOM。旧`Pr」 | OptionBarStyleGroup・main.jsの配線・index.htmlがテストできない（旧称・テストプレイで確かめる）という記録 | 消す:経緯 |  |  |  |
| 16-1160 | 231「**テストできない箇所（06-03の追加）**」 | Phase 06-03の追加で「テストできない箇所」とテストプレイで確かめることの記録 | 消す:経緯 |  |  |  |
| 16-1161 | 231「（規則そのものは`test/core/PointH」 | 当たり分類の規則そのものはPointHitRules.test.jsで確かめている | 消す:ソース | `test/core/PointHitRules.test.js` 先頭の責務定義 |  |  |
| 16-1162 | 232 | Phase 06-03で書き換えた既存テストは無かったという記録 | 消す:経緯 |  |  |  |
| 16-1163 | 233「**テストできない箇所（07-02の追加）**」 | Phase 07-02の追加で「テストできない箇所」とテストプレイで確かめることの記録 | 消す:経緯 |  |  |  |
| 16-1164 | 233「`isToggleButtonElement`（非公開）」 | isToggleButtonElementは非公開、isSpaceYieldedElementはexportされている | 消す:ソース | `js/core/FocusKeyYieldRules.js` `isToggleButtonElement`・`isSpaceYieldedElement`（コード） |  |  |
| 16-1165 | 233「（Phase 08-01で`InputTracker.js`から」 | isSpaceYieldedElementをInputTracker.jsから移動しexportに変えた経緯 | 消す:経緯 |  |  |  |
| 16-1166 | 233「`HTMLButtonElement`に依存し」 | isSpaceYieldedElementはHTMLButtonElementに依存する | 消す:ソース | `js/core/FocusKeyYieldRules.js` `isSpaceYieldedElement`（コード） |  |  |
| 16-1167 | 233「テストのためにソースを書き換えない」 | テストのためにソースを書き換えない | 消す:重なる | 16-695 | 16_test.md:7・72・230 |  |
| 16-1168 | 234「**書き換えた既存のテスト（07-02）**」 | Phase 07-02で書き換えた既存テスト（StylePanelRules.test.jsの2ケース）と先頭のコメントの書き換えの記録 | 消す:経緯 |  |  |  |
| 16-1169 | 234「（`ShapeStyleEditor.test.js`のケース名に残る」 | ShapeStyleEditor.test.jsのケース名に残る「パネル」は識別子のPanelと同じ意味でオプションバーを指す | 移す:先頭 | `test/edit/ShapeStyleEditor.test.js` |  |  |
| 16-1170 | 235「**テストできない箇所**（Node.js v24.20.0で確認）」 | テストできない箇所の総論の見出しとNode.jsのバージョン（確認時のもの） | 消す:経緯 |  | 16_test.md:2 |  |
| 16-1171 | 235「`DocumentFileIO`の`downloadSpriteModule`（」 | DocumentFileIO・SpriteCheckPage・SpriteCheckCanvasのうちテストプレイで確かめるという記録 | 消す:経緯 |  |  |  |
| 16-1172 | 235「図形の`draw`・`drawHover`を本物の」 | 図形のdraw・drawHoverを本物のCanvasRenderingContext2Dで描くことはテストしていない | 消す:経緯 |  |  |  |
| 16-1173 | 235「DOMからの切り離しは行っていない」 | テストのためにDOMからの切り離しは行わない | 残す:3章 |  | 16_test.md:7・72 |  |
| 16-1174 | 235「`DocumentFileIO`のファイル名の変換は」 | DocumentFileIOのファイル名の変換はDocumentFileIO.test.jsでテストしている | 消す:ソース | `test/io/DocumentFileIO.test.js` 先頭の責務定義 |  |  |
| 16-1175 | 235「`DocumentFileIO`の`readText`・`getFileName`は」 | readText・getFileNameはテストしていないという確認の記録 | 消す:経緯 |  |  |  |
| 16-1176 | 235「`InputTracker`の吸い付きの配線（描き始め」 | 吸い付きの配線・表示の描画・結合の操作・描画・保存・スプライトの表示はテストプレイで確かめるという記録 | 消す:経緯 |  |  |  |
| 16-1177 | 235「（Undo/Redoの実体のうち、`HistoryManager`と」 | HistoryManagerとSnapshotAdapterを組み合わせたUndo/Redoの往復は、PathJoiner.test.js（結合・閉じる・2本）とEndpointSnapper.test.js（描き足し・結合・ハンドルのドラッグでの結合）が確かめている | 消す:ソース | `test/edit/PathJoiner.test.js` `test/edit/EndpointSnapper.test.js` 先頭の責務定義（実物のVectorModel・SnapshotAdapter・HistoryManagerを組み合わせたUndo/Redoの往復を含む） |  |  |
| 16-1178 | 235「（同ファイルの閉じる（描いて閉じる」 | EndpointSnapper.test.jsの閉じる操作はundoで戻ることだけ確かめ、redoと履歴1件は確かめていないという記録 | 消す:経緯 |  |  |  |
| 16-1179 | 235「同じ組み合わせのUndo/Redoは`ShapeStyleEditor`」 | 同じ組み合わせのUndo/RedoをShapeStyleEditor・ShapeOrderEditor・ClipboardController・PathCornerEditorのテストが、UndoだけをStyleEyedropper・TransformInputEditorのテストが確かめている | 消す:ソース | `test/edit/ShapeStyleEditor.test.js` `test/edit/ShapeOrderEditor.test.js` `test/edit/ClipboardController.test.js` `test/edit/PathCornerEditor.test.js` `test/edit/TransformInputEditor.test.js` 各`it`（コード） |  |  |
| 16-1180 | 235「これら以外の編集操作と`main.js`の」 | これ以外の編集操作とmain.jsのperformUndo・performRedoは自動テストにしていないという記録 | 消す:経緯 |  |  |  |
| 16-1181 | 235「`CanvasFileOperations`の出力の手順はテストしている」 | CanvasFileOperationsの出力の手順はテストしている | 消す:ソース | `test/edit/CanvasFileOperations.export.test.js` 先頭の責務定義 |  |  |
| 16-1182 | 235「開く（ファイル）・インポートの受理条件」 | 開く・インポートの受理条件・キャンバスの同一性の確認・通知の解除はテストしていないという記録 | 消す:経緯 |  |  |  |
| 16-1183 | 235「（出力の受理時の通知の解除は`exportSprite`で」 | 出力の受理時の通知の解除はexportSpriteで確認している | 消す:ソース | `test/edit/CanvasFileOperations.export.test.js` 先頭の責務定義（失敗時の通知を含む出力の手順） |  |  |
| 16-1184 | 235「`exportCanvas`はInterrupt `261129_1347`で消した」 | exportCanvasを消したという経緯 | 消す:経緯 |  |  |  |
| 16-1185 | 235「`CanvasStorage`（`indexedDB`に依存。Node.jsには無い）」 | CanvasStorageはindexedDBに依存し、Node.jsには無いのでそのまま動かない | 消す:ソース | `js/io/CanvasStorage.js`（`typeof indexedDB === 'undefined'` の判定、コード） |  |  |
| 16-1186 | 235「`draw`は描画命令を記録する偽の`ctx`で」 | drawは描画命令を記録する偽のctxで書き出しの描画処理と比べている | 消す:ソース | `test/shapes/Curve.test.js` 偽のctxを作る補助関数（JSDoc：呼び出し・代入を順に記録する偽のctx） |  |  |
| 16-1187 | 208「許容誤差1e-9で比べ」 | 回した・裏返した円・弧の座標は許容誤差1e-9で比べる | 消す:ソース | `test/shapes/Ellipse.test.js` 959行の比較・`test/core/RotationRules.test.js` 22行の `close`（`eps = 1e-9`）（コード） |  |  |
