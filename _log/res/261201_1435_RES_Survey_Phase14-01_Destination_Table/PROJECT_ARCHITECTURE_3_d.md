# PROJECT_ARCHITECTURE_3_d（本体3章 12.端点への吸い付きと描き足し・13.オプションバー）の行き先の表
* 元の資料: `./PROJECT_ARCHITECTURE.md`
* 表が覆う行: 706〜757行（739・757行は空行で表に載せない）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| A3-1501 | 706「端点への吸い付きと描き足し」 | 見出しと担当ファイルの流れ（入力→照会と反映の手順→規則→モデル・履歴、表示は表示の点→renderCurrentState→描画） | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（先頭の責務定義・クラスのJSDoc）。表示側は `js/main.js` `renderCurrentState`・`js/core/VectorModel.js` 先頭・`js/core/CanvasManager.js` 先頭 | 14_edit.md:53・06_InputTracker.md:59 |  |
| A3-1502 | 706「直線・曲線のツールで描くとき、および」 | 直線・曲線のツールの描き始め・頂点の選択モードの端点のハンドルのドラッグで、結合できる線の端点へ吸い付き、描き足し・結合・閉じる操作を行う | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（先頭の責務定義） |  |  |
| A3-1503 | 706「中を青で塗った正方形（■）を表示する」 | 吸い付いている端点には中を青で塗った正方形を表示する | 消す:ソース | `js/core/CanvasManager.js` `SNAP_INDICATOR_FILL_COLOR`・`#drawSnapIndicator`（コード） | PROJECT_ARCHITECTURE.md:717 |  |
| A3-1504 | 706「Phase 12-03で、結合しない」 | 吸い付くだけを足したPhase | 消す:経緯 |  |  |  |
| A3-1505 | 706「頂点への吸い付き。中が白の正方形□」 | 吸い付くだけ＝ほかの図形の頂点への吸い付き（結合しない）・中が白の正方形□ | 消す:ソース | `js/shapes/VertexSnapRules.js`（先頭の責務定義・`VertexSnap`）・`js/core/CanvasManager.js` `SNAP_INDICATOR_VERTEX_FILL_COLOR` | PROJECT_ARCHITECTURE.md:729 |  |
| A3-1506 | 706「以下で単に「吸い付き」「端点への」 | 資料の書き方の約束：以下で単に「吸い付き」と書いた箇所は断りがなければ結合する吸い付きのこと | 保留 | 資料自身の用語の約束で、冒頭の記載基準に当たるか未定（729行の用語の定義と同じ扱いにそろえる） | PROJECT_ARCHITECTURE.md:729 |  |
| A3-1507 | 706「は別の機能として混ぜない」 | 結合する吸い付き・吸い付くだけ・スナップ（丸め）は別の機能 | 消す:ソース | `js/edit/EndpointSnapper.js`（先頭の責務定義）・`js/core/UnitSnapRules.js`（先頭の責務定義。スナップは端点への吸い付きとは別） | PROJECT_ARCHITECTURE.md:729 |  |
| A3-1508 | 707 | モジュールの分担（規則＝EndpointSnapRules・PathJoinRules、手順＝EndpointSnapper、配線＝InputTracker、表示の状態＝VectorModel、描画＝CanvasManager。InputTrackerは候補の探索・距離・結果の組み立て・図形種別とハンドルの判定を持たない） | 消す:ソース | `js/edit/EndpointSnapper.js` 先頭、`js/shapes/EndpointSnapRules.js`・`js/shapes/PathJoinRules.js`・`js/shapes/VertexSnapRules.js` 先頭、`js/core/InputTracker.js` 先頭（吸い付きの規則・結果の組み立て・描く図形種別の判定は持たない）、`js/core/VectorModel.js` 先頭、`js/core/CanvasManager.js` 先頭 | 14_edit.md:53・12_shapes.md:16・06_InputTracker.md:59 |  |
| A3-1509 | 708 | 描き始めの流れ（mousemoveで照会して表示、クリックで保持して表示しstartDraft。吸い付かなければ丸めた位置。弧・矩形・円は吸い付くだけだけが返る） | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc）・`handleMouseMove`（JSDoc）、`js/edit/EndpointSnapper.js` `findDrawStartSnap`（JSDoc）、`js/shapes/VertexSnapRules.js` `isVertexSnapDrawStartShapeType` | 06_InputTracker.md:61 |  |
| A3-1510 | 709 | 直線・曲線のツールで線を引いている途中の流れ（照会は結合する吸い付きと吸い付くだけ。自分の始点は打った点が3つ以上で描き始めが端点でないときだけ対象。始点の結果はkindで区別し、clickDrawnLineが先に扱う） | 消す:ソース | `js/edit/EndpointSnapper.js` `findDrawnLinePointSnap`・`clickDrawnLine`（JSDoc）、`js/shapes/EndpointSnapRules.js` `findDrawnLineSnapTarget`・`DrawnStartSnap`、`js/core/InputTracker.js` `handleMouseMove`（JSDoc） | 06_InputTracker.md:60 |  |
| A3-1511 | 710「直線・曲線のツール以外＝弧・矩形・円」 | 弧・矩形・円のツールで描いている途中の流れ（mousemoveで照会・保持・表示し、終点を吸い付いた点か丸めた位置に追従） | 消す:ソース | `js/core/InputTracker.js` `handleMouseMove`（JSDoc）、`js/edit/EndpointSnapper.js` `findDrawEndSnap`（JSDoc） | 06_InputTracker.md:61 |  |
| A3-1512 | 710「矩形のときだけ吸い付くだけ（□）を返し」 | findDrawEndSnapは矩形のときだけ吸い付くだけを返し、円・弧はnull（理由：外接する四角の角に当たり、頂点に合わせても円がその頂点を通らない） | 消す:ソース | `js/shapes/VertexSnapRules.js` `isVertexSnapDrawEndShapeType`（JSDoc） |  |  |
| A3-1513 | 710「発注者の決定、2026-11-27」 | 決定の日付 | 消す:経緯 |  |  |  |
| A3-1514 | 710「結合する吸い付きはこの場面では返さない」 | この場面では結合する吸い付きは返さない（isSnapDrawShapeTypeが偽）。線を引いている途中は別の経路でfindDrawnLinePointSnapを呼ぶ | 消す:ソース | `js/edit/EndpointSnapper.js` `findDrawEndSnap`（JSDoc）、`js/shapes/EndpointSnapRules.js` `isSnapDrawShapeType`（JSDoc） |  |  |
| A3-1515 | 711「直線・曲線のツールの線は、22.」 | 描き終えは、描き終えの端点へ吸い付いているときだけEndpointSnapper.commitDrawnLineを呼ぶ。点が複数なら途中の点も含めた計画 | 消す:ソース | `js/edit/EndpointSnapper.js` `clickDrawnLine`・`commitDrawnLine`（JSDoc） |  |  |
| A3-1516 | 711「点が1つなら従来の2クリックの直線」 | 点が1つなら従来の描き終えと入力も結果も同じという比較 | 消す:経緯 |  |  |  |
| A3-1517 | 711「直前のmousemoveの照会結果」 | 描き終えの端点は直前のmousemoveの照会結果を使う（クリック位置で取り直さない） | 消す:ソース | `js/core/InputTracker.js` `#drawEndSnap`（フィールドのJSDoc） |  |  |
| A3-1518 | 711「取り直すと吸い付きなしの直線の終点」 | クリック位置で取り直さない理由：取り直すと吸い付きなしの直線の終点が変わるため（作成途中の終点は直前のmousemoveの位置で確定している） | 移す:JSDoc | `js/core/InputTracker.js` `#drawEndSnap`（フィールド） |  |  |
| A3-1519 | 711「従来も終点は直前のmousemove」 | 従来との比較（従来も終点は直前のmousemoveの位置で確定） | 消す:経緯 |  |  |  |
| A3-1520 | 711「の中で両方`null`なら何もしない」 | commitDrawnLineは両方nullなら何もしない。吸い付くだけは#toUsableSnapでnullにされるため□での確定も同じ | 消す:ソース | `js/edit/EndpointSnapper.js` `commitDrawnLine`（JSDoc）・`#toUsableSnap`、`js/core/InputTracker.js` `handleClick`（JSDoc） | PROJECT_ARCHITECTURE.md:735 |  |
| A3-1521 | 711「それ以外は作成途中の直線を捨て、」 | 作成途中の線を捨て、beginEdit→replaceShape→commitEditで描き足し・結合・閉じる | 消す:ソース | `js/edit/EndpointSnapper.js` `#reflectDrawnJoin`・`commitDrawnLine`（JSDoc） |  |  |
| A3-1522 | 711「計画が何も起こさない場合」 | 計画が何も起こさない場合（同じ端点・頂点2つの線の閉じる・足す頂点が端点と重なる。弧は頂点3つとして閉じる）は記録せず作成途中の線を捨てるだけ | 消す:ソース | `js/shapes/PathJoinRules.js` `planDrawnLineJoin`・`buildClosedPath`（JSDoc）、`js/edit/EndpointSnapper.js` `#reflectDrawnJoin` |  |  |
| A3-1523 | 711「含めない。Phase 12-02」 | 弧を頂点3つとして閉じる扱いを足したPhase | 消す:経緯 |  |  |  |
| A3-1524 | 711「弧の自分の端点どうしは閉じたパスの計画」 | planEndpointDragJoinは弧の自分の端点どうしでも閉じたパスの計画を返すが、弧は頂点のハンドルを持たずresolveEndpointHandleがnullのため実際の操作では起きない | 移す:JSDoc | `js/shapes/PathJoinRules.js` `planEndpointDragJoin` |  |  |
| A3-1525 | 711「（分岐は足していない）」 | 分岐を足していないという記録 | 消す:経緯 |  |  |  |
| A3-1526 | 711「描き込む先（Phase 11-03）」 | 確定した線の位置と描き込む先を足したPhase | 消す:経緯 |  |  |  |
| A3-1527 | 711「吸い付きなし・始点で閉じた線は」 | 吸い付きなし・始点で閉じた線はcommitDraft({atInsertTarget:true})で描き込む先の場所へ入り、描き込む先はその線になる（弧・矩形・円の確定も同じ） | 消す:ソース | `js/edit/EndpointSnapper.js` `#commitDrawnShape`（JSDoc）、`js/core/VectorModel.js` `commitDraft`（JSDoc）、`js/core/InputTracker.js` `handleClick` |  |  |
| A3-1528 | 711「Phase 11-04bで行の上」 | 描き込む先の3つの形を足したPhase | 消す:経緯 |  |  |  |
| A3-1529 | 711「元の位置を保ち、作成モード」 | 描き足し・結合・閉じるはreplaceShapeで元の位置を保ち、作成モードなので描き込む先は結果の線になる | 消す:ソース | `js/core/VectorModel.js` `replaceShape`（JSDoc (5)）、`js/edit/EndpointSnapper.js` `#reflectDrawnJoin` |  |  |
| A3-1530 | 712 | 端点のハンドルのドラッグの流れ（開始時にresolveDragEndpointで解決、更新ごとにfindVertexDragSnapで照会・表示、アンカーを吸い付いた点か丸めた位置にしbuildVertexDragUpdatesで動かす、離したときjoinDraggedEndpointで結合・閉じる、結果だけが選択される） | 消す:ソース | `js/core/InputTracker.js` `#beginLeftDrag`・`#applyLeftDragUpdate`・`#onLeftDragEnd`（JSDoc）、`js/edit/EndpointSnapper.js` `resolveDragEndpoint`・`findVertexDragSnap`・`joinDraggedEndpoint`（JSDoc） | 06_InputTracker.md:59・PROJECT_ARCHITECTURE.md:734 |  |
| A3-1531 | 713 | 見出しの語（発注者の決定） | 消す:経緯 |  |  |  |
| A3-1532 | 714 | 吸い付く距離は画面上8px（ちょうどを含む）。表示倍率に応じたワールドの長さへの換算はmain.jsが注入するscreenLengthToWorld | 消す:ソース | `js/shapes/EndpointSnapRules.js` `SNAP_TOLERANCE_SCREEN_PX`（値はコード）・`findNearestSnapPoint`、`js/edit/EndpointSnapper.js` クラスJSDoc（`screenLengthToWorld`の注入） | 12_shapes.md:17・14_edit.md:54 |  |
| A3-1533 | 715 | 結合する吸い付きの対象（結合できる線の端点だけ。曲線の制御点・弧の中心・頂上は対象外、制御点のハンドルのドラッグでも結合しない）と端点のハンドルの頂点番号の決め方（弧はnull） | 消す:ソース | `js/shapes/EndpointSnapRules.js` `findSnapTarget`・`resolveEndpointHandle`（JSDoc）、`js/shapes/PathJoinRules.js` `endpointVertexIndexOf`・`lineEndpointOf`（JSDoc） | 12_shapes.md:21 |  |
| A3-1534 | 716「曲線のツールも吸い付く」 | 曲線のツールも吸い付く（描き始めはisSnapDrawShapeTypeが真、引いている途中は既存の端点を候補にし、開いたまま終えるときは区間の種類を作成途中の線から読む） | 消す:ソース | `js/shapes/EndpointSnapRules.js` `isSnapDrawShapeType`・`findDrawnLineSnapTarget`（JSDoc）、`js/edit/EndpointSnapper.js` `finishDrawnLine`（JSDoc） |  |  |
| A3-1535 | 716「（Phase 09-01b）」 | 曲線のツールが吸い付くようにしたPhase | 消す:経緯 |  |  |  |
| A3-1536 | 717 | 表示は中を青で塗った8pxの正方形（画面上で一定）、吸い付くだけは中が白の同じ大きさ（枠の色・大きさ・線幅は同じ） | 消す:ソース | `js/core/CanvasManager.js` `SNAP_INDICATOR_SIZE`・`SNAP_INDICATOR_FILL_COLOR`・`SNAP_INDICATOR_VERTEX_FILL_COLOR`・`SNAP_INDICATOR_STROKE_COLOR`・`SNAP_INDICATOR_LINE_WIDTH`（値はコード） | PROJECT_ARCHITECTURE.md:706 |  |
| A3-1537 | 718 | ハンドルのドラッグで吸い付いて離すと結合・閉じる。閉じられない場合は自身のもう一方の端点に吸い付かない。頂点2つの線は閉じない | 消す:ソース | `js/shapes/EndpointSnapRules.js` `findSnapTarget`（dragged）、`js/shapes/PathJoinRules.js` `canCloseByMergingEnds`・`buildClosedPath`、`js/edit/EndpointSnapper.js` `joinDraggedEndpoint`（JSDoc） |  |  |
| A3-1538 | 719「選択集合：作成モードでは」 | 選択集合：作成モードではreplaceShapeのselect:falseにより空のまま、描き込む先は置き換えた図形になる。ドラッグでは結果だけを選択する | 消す:ソース | `js/core/VectorModel.js` `replaceShape`（JSDoc (5)）、`js/edit/EndpointSnapper.js` `#reflectDrawnJoin`・`joinDraggedEndpoint`（JSDoc） |  |  |
| A3-1539 | 719「2章。Phase 11-03）」 | 描き込む先を足したPhase | 消す:経緯 |  |  |  |
| A3-1540 | 720「（Phase 09-02a）」 | 角の点の見出しのPhase | 消す:経緯 |  |  |  |
| A3-1541 | 720「元の途中の角の点は角の点のまま残り」 | 描き足し・つながる・閉じる・端点のドラッグでの結合では元の途中の角の点は角の点のまま残り、つながってできた点はなめらかな点になる | 消す:ソース | `js/shapes/PathJoinRules.js` `chainOf`（JSDoc「つながってできた点はなめらかな点」の唯一の箇所）・先頭の責務定義 |  |  |
| A3-1542 | 721「**表示を消す箇所**：」 | 吸い付きの表示と作業用フィールドを消す箇所（描き終え・Esc等の破棄・図形種別の切り替え・中断・左ドラッグの後始末・終える・最後の点を消して始点だけでやめたとき・点を打った直後・パンの開始・IDLEのmousemoveでnull・Ctrlの間） | 消す:ソース | `js/core/InputTracker.js` `#resetSnapState`・`setShapeType`・`#abortOngoingOperation`・`#finishDrawnLine`・`removeLastLinePoint`・`#finishLeftDrag`・`handleClick`・`handleMouseMove`・`#beginPan`（各JSDoc） |  |  |
| A3-1543 | 721「も表示の点を消す（呼ばれるのは」 | VectorModel.replaceAllShapesも表示の点を消す。呼び出し元は取り消し/やり直し・キャンバスの切り替え・?devの復元 | 消す:ソース | `js/core/VectorModel.js` `replaceAllShapes`（JSDoc (5)）。呼び出し元は `js/edit/CanvasLibrary.js`・`js/edit/SnapshotAdapter.js`・`js/main.js` の`replaceAllShapes`の呼び出し（コード） |  |  |
| A3-1544 | 721「インポートは`replace」 | インポートはprepareInsert→applyMode→#abortOngoingOperation→#resetSnapState()で消える | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（JSDoc 手順4の`prepareInsert`）、`js/core/InputTracker.js` `#abortOngoingOperation`（JSDoc (3)） |  |  |
| A3-1545 | 721「吸い付きの作業用フィールドは入力状態」 | 表示を消す責任はInputTrackerにあり、作業用フィールドは入力状態（DRAWING・DRAGGING_HANDLE）と寿命が同じ。状態の所有者を分けるときは遷移のたびに消す対応を崩さない | 移す:JSDoc | `js/core/InputTracker.js` `#resetSnapState` |  |  |
| A3-1546 | 722「（Phase 07-05。発注者の決定」 | Ctrlの間の照会についての決定のPhaseと決定の引用 | 消す:経緯 |  |  |  |
| A3-1547 | 722「押している間は、吸い付き（結合する」 | Ctrl（⌘を含む）の間は吸い付き（結合する吸い付き・吸い付くだけ）もスナップも働かない。照会しない場面は描き始めのclick・描いている途中のmousemove・IDLEのmousemove・頂点のハンドルのドラッグの更新（mousemove・wheel）で、照会結果がnullのときと同じ経路を通る | 消す:ソース | `js/core/InputTracker.js` 先頭の責務定義・`hasCtrlModifier`・`handleMouseMove`・`handleClick`・`#applyLeftDragUpdate`（JSDoc） | PROJECT_ARCHITECTURE.md:736 |  |
| A3-1548 | 722「吸い付いたときはその点の座標をそのまま」 | 吸い付かなかったときの座標はCtrlなしならスナップで丸める・Ctrlありなら丸めない。吸い付いたときはその点の座標をそのまま使い丸めない（照会はいつも丸めていないカーソル位置） | 消す:ソース | `js/core/InputTracker.js` 先頭の責務定義・`handleMouseMove`（JSDoc）、`js/edit/EndpointSnapper.js` `findDrawStartSnap`（丸めていないカーソル位置） | PROJECT_ARCHITECTURE.md:736 |  |
| A3-1549 | 722「本作業の指示書（REQ）で決まっていた点」 | Ctrlを見る時点が指示書（REQ）で決まっていたという経緯 | 消す:経緯 |  |  |  |
| A3-1550 | 722「描き始め＝その`click`、描いている」 | Ctrlを見る時点：描き始め＝そのclick、描いている途中・IDLEの表示＝そのmousemove、ハンドルのドラッグ＝追従のたびのイベント（キーの購読は足さない） | 消す:ソース | `js/core/InputTracker.js` `handleClick`・`handleMouseMove`・`#applyLeftDragUpdate`（JSDoc） |  |  |
| A3-1551 | 723「吸い付いた状態で止めてから」 | 吸い付いた状態で止めてからCtrlを押してクリックする（離す）と、直前の照会結果で結合・描き足し（ドラッグでは結合・閉じる）になる。マウスを動かせば外れる | 移す:JSDoc | `js/core/InputTracker.js` `#drawEndSnap`・`#dragSnap`（フィールド） | PROJECT_ARCHITECTURE.md:711 |  |
| A3-1552 | 723「この動きは変えていない」 | 動きを変えていないという記録 | 消す:経緯 |  |  |  |
| A3-1553 | 724「制御点・矩形・円・閉じたパスの点・」 | 結合する吸い付きの対象にしないもの（今の曲線の制御点・矩形・円・閉じたパスの点・弧の中心と頂上・途中の頂点）。今の曲線の制御点・弧の頂上を除く頂点は吸い付くだけの対象になる | 消す:ソース | `js/shapes/EndpointSnapRules.js` `findSnapTarget`（JSDoc）・`isJoinableLine`の使用（コード）、`js/shapes/VertexSnapRules.js` `snapVerticesOf`（JSDoc） | PROJECT_ARCHITECTURE.md:715・730 |  |
| A3-1554 | 724「Phase 12-03でも対象にして」 | Phase 12-03でも対象にしていないという記録 | 消す:経緯 |  |  |  |
| A3-1555 | 724「弧自身のハンドルのドラッグでの」 | 弧自身のハンドルのドラッグでは結合する吸い付きが働かない（弧は頂点のハンドルを持たない） | 消す:ソース | `js/shapes/EndpointSnapRules.js` `resolveEndpointHandle`（JSDoc） | PROJECT_ARCHITECTURE.md:715 |  |
| A3-1556 | 724「本体のドラッグでの端点への吸い付き」 | 本体のドラッグでは端点への吸い付き（吸い付くだけも）を照会しない | 移す:JSDoc | `js/core/InputTracker.js` `#beginMoveSelection`（本体ドラッグ MOVING_SELECTION の追従） |  |  |
| A3-1557 | 724「自動で閉じる。以前の」 | やらないこと：自動で閉じる | 保留 | 「自動で閉じる」が何を指すか（吸い付いただけで閉じない、始点近くで自動確定しない等）が資料だけでは決められず、担う関数を特定できない |  |  |
| A3-1558 | 724「以前の「やらないこと」にあった修飾キー」 | 以前の「やらないこと」にあった修飾キーでの一時無効がPhase 07-05でCtrlで行うようになったという経緯 | 消す:経緯 |  |  |  |
| A3-1559 | 724「整数px・グリッドへの丸めは」 | 整数px・グリッドへの丸めは吸い付きではなくスナップとして座標の入口で行い、端点への吸い付きとは別の機能 | 消す:ソース | `js/core/UnitSnapRules.js`（先頭の責務定義。スナップは端点への吸い付きとは別）、`js/core/InputTracker.js` 先頭の責務定義（丸めの適用） | PROJECT_ARCHITECTURE.md:706 |  |
| A3-1560 | 725「（2026-11-18。連続引き）」 | 決定の日付と名前 | 消す:経緯 |  |  |  |
| A3-1561 | 725「既存の線の端点から引き始めたときは」 | 既存の線の端点から引き始めたときは自分の始点（描き始めの端点）に吸い付かない（同じ線のもう一方の端点には吸い付く）。始点への吸い付きは打った点が3つ以上のときだけ | 消す:ソース | `js/shapes/EndpointSnapRules.js` `findDrawnLineSnapTarget`（JSDoc）、`js/shapes/PathJoinRules.js` `canCloseDrawnLine`（JSDoc） |  |  |
| A3-1562 | 726「端点が重なっているとみなす距離」 | SNAP_TOLERANCE_SCREEN_PX（8px）・JOIN_TOLERANCE_SCREEN_PX（5px）・InputTrackerのhitTolerance（5px）・CanvasManagerの表示の大きさの定数は互いに別の定義で、どれを変えても他は変わらない | 移す:JSDoc | `js/shapes/EndpointSnapRules.js` `SNAP_TOLERANCE_SCREEN_PX`（JOINとの別定義はJSDocにあるが、hitTolerance・表示の大きさの定数との別定義はソースに無い） |  |  |
| A3-1563 | 727「パンの開始で表示は消すが」 | パンの開始で表示は消すが描き終えの端点の保持は残すため、パンの後にカーソルを動かさずに描き終えると、表示の無いまま直前の照会結果で結合・描き足しになり得る | 消す:ソース | `js/core/InputTracker.js` `#beginPan`（JSDoc「DRAWINGの#drawEndSnapは…残す（表示だけを消す）」） |  |  |
| A3-1564 | 727「ズーム（`handleWheel`）は」 | ズームは、描いている途中・図形作成モードのIDLEでは吸い付きを照会し直さず表示も消さない。端点のハンドルを閾値を超えてドラッグしている最中は#applyLeftDragUpdateで照会し直す（距離を表示倍率で換算し直すため吸い付きが外れて表示が消えることがある） | 移す:JSDoc | `js/core/InputTracker.js` `handleWheel` |  |  |
| A3-1565 | 728「（Phase 11-05）：吸い付きの照会」 | 変えられる図形だけが対象とするPhase | 消す:経緯 |  |  |  |
| A3-1566 | 728「吸い付きの照会・計画（線を引くときの」 | 吸い付きの照会・計画は変えられる図形（getEditableShapes）だけが対象で、隠れている・ロックされている線の端点には吸い付かずつながらない。変えられなくなったときは#toUsableSnapで吸い付きを絞り、端点につながらず新しい線として残す。modelが使う照会にgetShapes（この判定だけ）とgetEditableShapesが並ぶ | 消す:ソース | `js/edit/EndpointSnapper.js` クラスJSDoc（依存の制約）・`#toUsableSnap`（JSDoc） |  |  |
| A3-1567 | 728「（Phase 12-03で足した）」 | #toUsableSnapの絞りを足したPhase | 消す:経緯 |  |  |  |
| A3-1568 | 729「吸い付き。Phase 12-03）」 | 吸い付くだけの項のPhase | 消す:経緯 |  |  |  |
| A3-1569 | 729「ほかの図形の頂点へ点をぴったり合わせる」 | 吸い付くだけ＝ほかの図形の頂点へ点を合わせる吸い付き。結合しない（離しても・クリックしても描き足し・結合・閉じるにならない） | 消す:ソース | `js/shapes/VertexSnapRules.js`（先頭の責務定義・`VertexSnap`のJSDoc）、`js/edit/EndpointSnapper.js` クラスJSDoc（`#toUsableSnap`） | PROJECT_ARCHITECTURE.md:706 |  |
| A3-1570 | 729「目的は隣り合う塗りのすき間を防ぐこと」 | 吸い付くだけの目的は隣り合う塗りのすき間を防ぐこと | 移す:先頭 | `js/shapes/VertexSnapRules.js` |  |  |
| A3-1571 | 729「結果は`VertexSnap`＝」 | 結果はVertexSnap＝{kind:'vertex',x,y}（shapeId・endを持たない）。表示は中が白の8pxの正方形（結合する吸い付きは青） | 消す:ソース | `js/shapes/VertexSnapRules.js` `VertexSnap`（typedef）・`VERTEX_SNAP_KIND`、`js/core/CanvasManager.js` `SNAP_INDICATOR_VERTEX_FILL_COLOR` |  |  |
| A3-1572 | 729「用語は、**結合する吸い付き**＝」 | 用語の約束：結合する吸い付き＝端点・描き始めの点への吸い付き（SnapTarget・DrawnStartSnap）、吸い付くだけ＝ほかの図形の頂点への吸い付き（VertexSnap） | 消す:ソース | `js/edit/EndpointSnapper.js`（先頭の責務定義）・`js/shapes/VertexSnapRules.js` `VertexSnap`（先頭の責務定義・JSDoc） | PROJECT_ARCHITECTURE.md:706 |  |
| A3-1573 | 730「パス＝`points`のすべて」 | 吸い付く先の頂点（変えられる図形のパス＝pointsのすべて、矩形＝4つの角、直線＝両端、今の曲線＝始点・終点、弧＝両端と中心、円＝中心。引っ張る点・弧の頂上は含めない） | 消す:ソース | `js/shapes/VertexSnapRules.js` `snapVerticesOf`（JSDoc）・`findVertexSnapTarget`（JSDocの`getEditableShapes`の並び） | 12_shapes.md:22 |  |
| A3-1574 | 730「の1か所（図形の種類の分岐はここだけ」 | 読み方はsnapVerticesOfの1か所で、図形の種類の分岐はここだけ | 消す:ソース | `js/shapes/VertexSnapRules.js` `snapVerticesOf`（JSDoc） |  |  |
| A3-1575 | 730「図形クラスへ共通メソッドは足していない」 | 図形クラスに頂点を返す共通メソッドは無い | 移す:JSDoc | `js/shapes/VertexSnapRules.js` `snapVerticesOf` |  |  |
| A3-1576 | 731 | 選び方：結合する吸い付きの候補と吸い付くだけの候補のうち、丸めていないカーソル位置に近い方（同じ距離なら結合する吸い付き）。距離は画面上8px以下。同距離の頂点は前面の図形・点の並びの前の方。走査と距離の測り方は結合する吸い付きと共有 | 消す:ソース | `js/shapes/VertexSnapRules.js` `chooseSnapTarget`・`findVertexSnapTarget`、`js/shapes/EndpointSnapRules.js` `findNearestSnapPoint`・`snapDistance`（JSDoc）・`SNAP_TOLERANCE_SCREEN_PX`（8。コード）、`js/edit/EndpointSnapper.js`（JSDoc の`SNAP_TOLERANCE_SCREEN_PX`） |  |  |
| A3-1577 | 732「吸い付くだけの候補にしない**：頂点」 | 頂点のドラッグでは動かしている点を持つ図形すべて（#vertexDragOriginsのid列をfindVertexDragSnapへ渡す）を吸い付くだけの候補にしない | 消す:ソース | `js/edit/EndpointSnapper.js` `findVertexDragSnap`（JSDoc movingShapeIds）、`js/shapes/VertexSnapRules.js` `findVertexSnapTarget`（excludedShapeIds） |  |  |
| A3-1578 | 732「線を引いている途中で描き始めが結合する」 | 線を引いている途中で描き始めが結合する吸い付きのときは、その線（描き足しで結果がその線になるため）を吸い付くだけの候補にしない | 消す:ソース | `js/edit/EndpointSnapper.js` `findDrawnLinePointSnap`（JSDoc 3.） |  |  |
| A3-1579 | 732「と食い違う□を出さないため」 | 描き始めの線を除く理由：自分の始点に吸い付かない決定と食い違う□を出さないため | 移す:JSDoc | `js/edit/EndpointSnapper.js` `findDrawnLinePointSnap` |  |  |
| A3-1580 | 732「計画で決めたこと：発注者の決定」 | 計画で決めたこと・決定の日付 | 消す:経緯 |  |  |  |
| A3-1581 | 732「結合する吸い付きの候補は今のまま」 | 結合する吸い付きの候補は今のまま（今までどおり）という比較 | 消す:経緯 |  |  |  |
| A3-1582 | 732「に入っていないため、もともと候補にならない」 | 作成途中の図形はgetEditableShapes()に入っていないため、もともと吸い付くだけの候補にならない | 消す:ソース | `js/shapes/EndpointSnapRules.js` `findDrawnLineSnapTarget`（JSDoc shapesは作成途中の図形を含まない） |  |  |
| A3-1583 | 733「は名前・結果を変えず」 | 結合する吸い付きだけの照会の名前・結果を変えていないという記録 | 消す:経緯 |  |  |  |
| A3-1584 | 733「描き始め＝`findDrawStart」 | 働く場面と使う照会（描き始め＝findDrawStartSnap、弧・矩形・円の2つ目の点＝findDrawEndSnap（矩形だけ）、線を引いている途中＝findDrawnLinePointSnap、頂点のハンドルのドラッグ＝findVertexDragSnap、表示の別の照会＝isVertexSnap）。照会だけでモデル・記録先を変えず通知しない | 消す:ソース | `js/edit/EndpointSnapper.js` `findDrawStartSnap`・`findDrawEndSnap`・`findDrawnLinePointSnap`・`findVertexDragSnap`・`isVertexSnap`（JSDoc。クラスJSDocの「通知の回数（照会）」）、`js/shapes/VertexSnapRules.js` `isVertexSnapDrawStartShapeType`・`isVertexSnapDrawEndShapeType` | 06_InputTracker.md:61 |  |
| A3-1585 | 734「押した点（アンカー）だけが吸い付き」 | 頂点を2つ以上まとめて動かすとき：押した点（アンカー）だけが吸い付き（□。結合しない。押した点が端点でも）、ほかの点はアンカーの移動量だけ動く | 消す:ソース | `js/core/InputTracker.js` 先頭の責務定義（頂点のまとめ移動）・`#applyLeftDragUpdate`（JSDoc）、`js/core/VertexDragRules.js` `buildVertexDragUpdates`（JSDoc） | 06_InputTracker.md:25・PROJECT_ARCHITECTURE.md:849 |  |
| A3-1586 | 734「発注者の決定、2026-11-27。18.」 | 決定の日付 | 消す:経緯 |  |  |  |
| A3-1587 | 734「座標の組み立ては`core/Ver」 | 座標の組み立てはVertexDragRules.buildVertexDragUpdates。アンカーの行き先をそのまま渡す | 消す:ソース | `js/core/VertexDragRules.js` `buildVertexDragUpdates`（JSDoc） |  |  |
| A3-1588 | 734「テストで確かめるために切り出した」 | 計算をテストで確かめるために切り出したという記録（設計は変えず） | 消す:経緯 |  |  |  |
| A3-1589 | 735「結合として扱わない唯一の関門」 | 結合として扱わない唯一の関門はEndpointSnapperの#toUsableSnap（5つのメソッドの冒頭で通す）。吸い付くだけはnullと同じに扱われる（commitDrawnLineは両方nullなら何もせずfalse、clickDrawnLineは点を打つ、描き始めが□の線は吸い付きの無い新しい線、joinDraggedEndpointはfalse）。PathJoinRulesの計画はVertexSnapを知らない | 消す:ソース | `js/edit/EndpointSnapper.js` `#toUsableSnap`・`commitDrawnLine`・`clickDrawnLine`・`finishDrawnLine`・`joinDraggedEndpoint`（JSDoc）、`js/shapes/VertexSnapRules.js` `VertexSnap`（typedef） | PROJECT_ARCHITECTURE.md:711・728 |  |
| A3-1590 | 735「弧・矩形・円の描き終えは今までどおり」 | 弧・矩形・円の描き終えは今までどおりという過去との比較 | 消す:経緯 |  |  |  |
| A3-1591 | 736「`#showSnap`が`model.s」 | InputTrackerの#showSnapがsetSnapPoint(x,y,isVertexSnap)で別を渡し、VectorModelの吸い付きの表示の点が別を持ち（isSnapPointVertex）、main.jsのrenderCurrentStateがsnapPointVertexとしてCanvasManager.renderへ渡し、中の色を切り替える | 消す:ソース | `js/core/InputTracker.js` `#showSnap`、`js/core/VectorModel.js` `setSnapPoint`・`isSnapPointVertex`、`js/main.js` `renderCurrentState`（JSDoc）、`js/core/CanvasManager.js` `render`・`#drawSnapIndicator` | 03_VectorModel.md:21・04_CanvasManager.md:4 |  |
| A3-1592 | 736「の間は照会せず`null`と同じ経路」 | Ctrlの間は照会せずnullと同じ経路。吸い付いたらその点の座標をそのまま使い丸めない・吸い付かなかったときだけスナップで丸める | 消す:ソース | `js/core/InputTracker.js` 先頭の責務定義・`handleMouseMove`（JSDoc） | PROJECT_ARCHITECTURE.md:722 |  |
| A3-1593 | 736「取り消しは操作と一緒に1件で」 | 取り消しは操作と一緒に1件 | 消す:ソース | `js/edit/EndpointSnapper.js` `joinDraggedEndpoint`・`#reflectDrawnJoin`（JSDoc。ドラッグでは移動とあわせて1件） |  |  |
| A3-1594 | 736「作業データ・書き出し形式の版は上げない」 | 版を上げていないという記録 | 消す:経緯 |  |  |  |
| A3-1595 | 737「**注意・計画で決めたこと**」 | 見出しの語（計画で決めたこと） | 消す:経緯 |  |  |  |
| A3-1596 | 737「描き始めが吸い付くだけの線は新しい線で」 | (a) 描き始めが吸い付くだけの線は新しい線で、作成途中の線はgetEditableShapes()に入らないため自分の打った点は吸い付くだけの候補にならない。描き始めた位置の頂点には8px以内の間□が出る（そこでクリックすると「最後の点と重なる」で終える・やめる） | 移す:JSDoc | `js/edit/EndpointSnapper.js` `findDrawnLinePointSnap` |  |  |
| A3-1597 | 737「今までどおり終える・やめる」 | 今までどおりという過去との比較 | 消す:経緯 |  |  |  |
| A3-1598 | 737「吸い付くだけで2つの図形の点を重ねた後」 | (b) 吸い付くだけで2つの図形の点を重ねた後その点を少しだけドラッグすると、重なっているもう一方の図形の点（距離0）に吸い付いたまま動かない（8pxより遠くへ動かすと離れる。両方が結合できる線の端点なら離すと結合する。離したまま少し動かすにはCtrl） | 移す:JSDoc | `js/edit/EndpointSnapper.js` `findVertexDragSnap` |  |  |
| A3-1599 | 737「ドラッグの更新のたびに変えられる図形」 | (c) 照会はmousemove・ドラッグの更新のたびに変えられる図形すべての点を調べる | 移す:JSDoc | `js/shapes/VertexSnapRules.js` `findVertexSnapTarget` |  |  |
| A3-1600 | 737「点の極端に多い図形が多数ある絵での」 | 点の極端に多い図形が多数ある絵での重さは確かめていないという記録 | 消す:経緯 |  |  |  |
| A3-1601 | 737「座標をぴったり合わせても、線なしの塗り」 | (d) 座標をぴったり合わせても、線なしの塗りどうしが辺を共有するとアンチエイリアスで境目にごく薄い線が見える（ズームしても幅は画面上1px程度。座標がずれていた場合のすき間はズームするほど広がる） | 保留 | 描画の既知の制約で、持ち主の候補が塗りの描画側（`js/core/CanvasManager.js` `render`）か座標を合わせる側（`js/core/VertexDragRules.js` `buildVertexDragUpdates`）か決められない |  |  |
| A3-1602 | 737「□の枠の色は結合する吸い付きと同じ」 | (e) □の枠の色は結合する吸い付きと同じ（#1f4e8c）で、頂点の選択の選ばれていない頂点のハンドル（白・枠#4a90e2）と大きさ・形が同じ。吸い付く先の図形も選んでハンドルが出ていると□と重なって見分けにくい | 移す:JSDoc | `js/core/CanvasManager.js` `SNAP_INDICATOR_VERTEX_FILL_COLOR` |  |  |
| A3-1603 | 738 | 確認の状況（Phase 12-03のテスト一覧・自動テストの対象外・テストプレイで確かめる） | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:738 |  |
| A3-1604 | 740「オプションバー（スタイルのまとまり）」 | 見出しと担当ファイルの流れ（OptionBarStyleGroup⇄main.js→ShapeStyleEditor→StylePanelRules・VectorModel・HistoryManager） | 消す:ソース | `js/palette/OptionBarStyleGroup.js`・`js/edit/ShapeStyleEditor.js`・`js/edit/StylePanelRules.js` 先頭の責務定義、`js/edit/ShapeStyleEditor.js` クラスJSDoc（依存の制約） | 13_palette.md:11・14_edit.md:64 |  |
| A3-1605 | 740「ツールバーのオプションバーの「スタイル」」 | スタイルのまとまり（#option-style-group）で、選択中の変えられる図形のスタイル（線の有無・色・太さ、塗りの有無・色）を変える | 消す:ソース | `js/palette/OptionBarStyleGroup.js`（先頭の責務定義）、`js/edit/ShapeStyleEditor.js`（先頭の責務定義） |  |  |
| A3-1606 | 740「変えられる図形を選んでいないときは」 | 変えられる図形を選んでいないときは新しく描く図形のスタイル（直前に使った値）を表示・変更する | 消す:ソース | `js/edit/StylePanelRules.js` `buildStylePanelView`（JSDoc）、`js/edit/ShapeStyleEditor.js` クラスJSDoc | PROJECT_ARCHITECTURE.md:745 |  |
| A3-1607 | 741「モジュールの分担**：DOM＝」 | モジュールの分担（DOM＝OptionBarStyleGroup（importなし・図形データ等を知らない）、配線＝main.js（コールバックをShapeStyleEditorへつなぐだけ）、手順＝ShapeStyleEditor（DOMなし）、規則＝StylePanelRules（状態なし・DOMなし・importなし）。識別子の「Panel」・以下の「パネル」の意味） | 消す:ソース | `js/palette/OptionBarStyleGroup.js` 先頭・クラスJSDoc、`js/main.js`（`// 7.7.`コメント）、`js/edit/ShapeStyleEditor.js` クラスJSDoc、`js/edit/StylePanelRules.js` 先頭（識別子の「Panel」） | 13_palette.md:14・14_edit.md:58・14_edit.md:64 |  |
| A3-1608 | 741「形を変えるときは両方を揃える」 | typedef StylePanelViewはStylePanelRules.jsとOptionBarStyleGroup.jsの二重定義で、形を変えるときは両方を揃える | 消す:ソース | `js/edit/StylePanelRules.js` `StylePanelView`（typedef）、`js/palette/OptionBarStyleGroup.js` `StylePanelView`（typedef） |  |  |
| A3-1609 | 741「規則と手順を変えない方針・テスト」 | 識別子の「Panel」を改名しなかった理由（方針・テストを書き換えないため） | 消す:経緯 |  |  |  |
| A3-1610 | 742「表示の流れ**：`model.onCha」 | 表示の流れ（model.onChange→syncOptionBarStyleGroup→getPanelView→render。起動時にも1回呼ぶ。変更は既存のmodel.onChangeの経路だけで追従する） | 消す:ソース | `js/main.js` `syncOptionBarStyleGroup`（JSDoc）・`// 7.7.`コメント（表示の同期はmodel.onChangeのみ） | 02_main.md:90 |  |
| A3-1611 | 743「変えられる図形を選んでいるときは、」 | 変えられる図形を選んでいるときは、線・塗りの有無・色・太さを選択中の変えられる図形から決める | 消す:ソース | `js/edit/StylePanelRules.js` `buildStylePanelView`（JSDoc） |  |  |
| A3-1612 | 743「ON/OFFはアイコンのボタンの3つ」 | 線・塗りのON/OFFはアイコンのボタンの3つの表示（OFF＝通常、ON＝押し込み（.tool-btn.activeと同じルール）、そろっていない＝破線の枠） | 消す:ソース | `index.html` CSS `.tool-btn[aria-pressed="mixed"]`・`.tool-btn.active, .tool-btn[aria-pressed="true"]`（コード・CSSコメント）、`js/palette/OptionBarStyleGroup.js` クラスJSDoc（表示の規則） |  |  |
| A3-1613 | 743「が状態の唯一の持ち方で」 | aria-pressed（"true"／"false"／"mixed"）が状態の唯一の持ち方で、見た目のCSSはその値で決める | 消す:ソース | `js/palette/OptionBarStyleGroup.js` クラスJSDoc（表示の規則）・`#renderToggle` |  |  |
| A3-1614 | 743「色がそろっていない・表示できない色のとき」 | 色がそろっていない・表示できない色のときは、色の欄の上にグレーの地に赤の斜線を重ね、2つの状態は見た目で区別せずtitleで区別し、文字は置かない | 消す:ソース | `index.html` CSS `.option-color-frame[data-color-note]`（コメント「2つは見た目を区別せずtitleで区別する」）、`js/palette/OptionBarStyleGroup.js` `COLOR_TITLE_TEXT`・`#renderColor` | PROJECT_ARCHITECTURE.md:751 |  |
| A3-1615 | 743「太さが違えば欄を空にして」 | 太さが違えば欄を空にしてplaceholder（混在） | 消す:ソース | `js/palette/OptionBarStyleGroup.js` `STROKE_WIDTH_MIXED_PLACEHOLDER`・`#writeBackStrokeWidth`、`js/edit/StylePanelRules.js` `buildStylePanelView`（strokeWidthのnullは混在） | PROJECT_ARCHITECTURE.md:751 |  |
| A3-1616 | 743「塗りは塗れる形（`isFilla」 | 塗りは塗れる形（isFillable()が真）だけで決め、塗れる形が無ければ塗りのON/OFFのボタンと色の欄をdisabledにする（ボタンの表示はOFFと同じ。fillColorは消さない） | 消す:ソース | `js/edit/StylePanelRules.js` `buildStylePanelView`（JSDoc）、`js/palette/OptionBarStyleGroup.js` `#renderToggle`・`#renderColor`（disabled） | PROJECT_ARCHITECTURE.md:751 |  |
| A3-1617 | 743「「選択中：n個」「次に描く図形」」 | 「選択中：n個」「次に描く図形」の表示を無くし、StylePanelViewのsource・selectedCountも削除した | 消す:経緯 |  |  |  |
| A3-1618 | 743「複数の図形の色は重なり順で最も手前の」 | 複数の図形の色は重なり順で最も手前の図形の色を表示する | 消す:ソース | `js/edit/StylePanelRules.js` `resolveColorView`（JSDoc） |  |  |
| A3-1619 | 743「は表示用に変換し、変換できない色」 | color入力は#rrggbbしか表示できないため#rrggbb・#rgbは表示用に変換し、変換できない色は覚えている色を表示して斜線の覆いを重ね、titleに添える。表示のために図形の値は書き換えない | 消す:ソース | `js/edit/StylePanelRules.js` `toColorInputValue`・`resolveColorView`（JSDoc） |  |  |
| A3-1620 | 743「混在は文字列の完全一致で判定する」 | 混在は文字列の完全一致で判定する（#fffと#ffffffは混在） | 消す:ソース | `js/edit/StylePanelRules.js` `resolveColorView`（JSDoc） |  |  |
| A3-1621 | 744「パネルが覚えている色**：」 | ShapeStyleEditorが保持する「色の欄に最後に表示した色」（線・塗り） | 消す:ソース | `js/edit/ShapeStyleEditor.js` クラスJSDoc・`#rememberedColors`・`getPanelView` | 14_edit.md:65 |  |
| A3-1622 | 744「は純粋な照会ではない」 | getPanelView()は内容を求めるたびに覚えている色を更新するため純粋な照会ではない（表示の同期とShapeStyleEditorの内部以外から呼ばない） | 消す:ソース | `js/edit/ShapeStyleEditor.js` `getPanelView`（JSDoc） | PROJECT_ARCHITECTURE.md:536・14_edit.md:65 |  |
| A3-1623 | 744「同じ状態なら何度呼んでも結果は同じ」 | 同じ状態なら何度呼んでも結果は同じ（冪等） | 移す:JSDoc | `js/edit/ShapeStyleEditor.js` `getPanelView` |  |  |
| A3-1624 | 744「色が決まらない項目（すべて線なし」 | 色が決まらない項目（すべて線なし・塗れる形なし・変換できない色）は直前の表示を保つ | 消す:ソース | `js/edit/StylePanelRules.js` `resolveColorView`・`buildStylePanelView`（覚えている色を返す。JSDoc） |  |  |
| A3-1625 | 744「選択を変えずに「あり」で元の色に戻る」 | 線を「なし」→選択を変えずに「あり」で元の色に戻る（覚えている色が使われるため） | 移す:JSDoc | `js/edit/ShapeStyleEditor.js` `#setEnabled` |  |  |
| A3-1626 | 745「変えた項目だけを反映する（線の有無」 | 選択中の変えられる図形があるとき、変えた項目だけを反映する（線の有無・色・太さは全図形、塗りの有無・色は塗れる形だけ。塗れない形のfillColorは変えない） | 消す:ソース | `js/edit/ShapeStyleEditor.js` クラスJSDoc・`applyStyle`・`setFillEnabled`・`setStrokeWidth`（JSDoc） |  |  |
| A3-1627 | 745「あわせて直前に使った値の同じ項目を更新する」 | あわせて直前に使った値の同じ項目を更新する | 消す:ソース | `js/edit/ShapeStyleEditor.js` `setStrokeWidth`・`#setEnabled`・`applyStyle`（コード・JSDoc） |  |  |
| A3-1628 | 745「選択中の変えられる図形が無いときは」 | 選択中の変えられる図形が無いときは直前に使った値だけを変える（履歴に記録しない） | 消す:ソース | `js/edit/ShapeStyleEditor.js` クラスJSDoc・`applyStyle`・`previewColor`（JSDoc） |  |  |
| A3-1629 | 745「。読み込み中もこちら」 | 読み込み中もこちら（直前に使った値だけ） | 保留 | 読み込み中に操作が直前に使った値だけに向く根拠が、ShapeStyleEditor・OptionBarStyleGroupのソースに見つからない（読み込み中の扱いは`js/edit/CanvasLibrary.js`側の可能性） |  |  |
| A3-1630 | 745「線の「あり」は表示中の色を入れ」 | 線の「あり」は表示中の色を入れ、色を選ぶと選んだ色が入って線なしの図形にも線が付く（「あり」になる） | 消す:ソース | `js/edit/ShapeStyleEditor.js` `#setEnabled`・`previewColor`（コード） |  |  |
| A3-1631 | 745「塗れる形が無い選択での塗りの変更は」 | 塗れる形が無い選択での塗りの変更は受理しない（false） | 消す:ソース | `js/edit/ShapeStyleEditor.js` `setFillEnabled`・`toggleFillEnabled`（JSDoc） |  |  |
| A3-1632 | 745「ON/OFFのボタンを押したときの規則」 | ON/OFFのボタンを押したときの規則：ONならOFF、OFFまたはそろっていないならON | 消す:ソース | `js/edit/StylePanelRules.js` `nextEnabledOnToggle`（JSDoc） |  |  |
| A3-1633 | 745「がピッカー操作中の記録を確定してから」 | toggleStrokeEnabled・toggleFillEnabledがピッカー操作中の記録を確定してからgetPanelView()の有無に規則を当て、setStrokeEnabled・setFillEnabledと同じ#setEnabledで反映する | 消す:ソース | `js/edit/ShapeStyleEditor.js` `#toggleEnabled`（JSDoc） |  |  |
| A3-1634 | 745「は公開のまま残す（Phase 07-04の」 | setStrokeEnabled・setFillEnabledを公開のまま残すというPhase 07-04の記録 | 消す:経緯 |  |  |  |
| A3-1635 | 745「スポイトは使わず、次の`app」 | D・スポイトはsetStrokeEnabled・setFillEnabledを使わず、applyStyleを使う | 消す:ソース | `js/edit/ShapeStyleEditor.js` `applyStyle`（JSDoc「既存の変更メソッドを続けて呼ばない」） |  |  |
| A3-1636 | 746「当てる入口（Phase 07-04）」 | スタイルをまとめて当てる入口のPhase | 消す:経緯 |  |  |  |
| A3-1637 | 746「自身のプロパティとして持つ項目だけ」 | applyStyle(style)はStyleApplication（strokeColor・fillColor・strokeWidth）のうち自身のプロパティとして持つ項目だけを当てる（nullは線なし・塗りなし） | 消す:ソース | `js/edit/ShapeStyleEditor.js` `applyStyle`（JSDoc）、`js/edit/StylePanelRules.js` `StyleApplication`（typedef） |  |  |
| A3-1638 | 746「`D`用の`resetColors()`」 | D用のresetColors()はapplyStyle(RESET_COLORS_STYLE)を呼び、main.jsが値を知らずに済む | 消す:ソース | `js/edit/ShapeStyleEditor.js` `resetColors`（JSDoc） |  |  |
| A3-1639 | 746「の1回で1件の編集操作として反映する」 | 選択中の変えられる図形があれば、updateShapeStylesの1回で1件の編集操作として反映する（線の色・太さは全図形、塗りの色は塗れる形だけ。変わらなければ記録しない） | 消す:ソース | `js/edit/ShapeStyleEditor.js` `applyStyle`（JSDoc） |  |  |
| A3-1640 | 746「選択の有無によらず、直前に使った値へ」 | 選択の有無によらず、直前に使った値へupdateNewShapeStyleの1回で写す（色がnullなら有無を偽にして色は保つ、文字列なら有無を真にして色、太さはその値） | 消す:ソース | `js/edit/ShapeStyleEditor.js` `applyStyle`（JSDoc） |  |  |
| A3-1641 | 746「変えられる図形の選択が無ければ」 | 変えられる図形の選択が無ければ直前に使った値だけ（記録しない） | 消す:ソース | `js/edit/ShapeStyleEditor.js` `applyStyle`（コード・JSDoc） |  |  |
| A3-1642 | 746「値の検証・変換はしない」 | 値の検証・変換はしない（スポイトの「そのまま写す」ため） | 消す:ソース | `js/edit/ShapeStyleEditor.js` `applyStyle`（JSDoc） |  |  |
| A3-1643 | 746「既存の公開メソッドの働きは変えず」 | 既存の公開メソッドの働きは変えていないという記録 | 消す:経緯 |  |  |  |
| A3-1644 | 746「既存のメソッドを続けて呼ぶ形にもしない」 | applyStyleは既存のメソッドを続けて呼ぶ形にしない | 消す:ソース | `js/edit/ShapeStyleEditor.js` `applyStyle`（JSDoc「既存の変更メソッドを続けて呼ばない」） |  |  |
| A3-1645 | 746「線あり黒・塗りあり白・太さは含めない」 | RESET_COLORS_STYLE（Dの値＝線あり黒・塗りあり白・太さは含めない）はStylePanelRulesにあり、DEFAULT_NEW_SHAPE_STYLE（線あり黒・塗りなし）とは色の値が重なるだけの別の定義で、両方のコメントに互いの存在を書いてある | 消す:ソース | `js/edit/StylePanelRules.js` `RESET_COLORS_STYLE`（JSDoc）、`js/core/VectorModel.js` `DEFAULT_NEW_SHAPE_STYLE`（JSDoc） | 03_VectorModel.md:29・14_edit.md:61 |  |
| A3-1646 | 746「は選択の有無・操作モードによらず働き」 | Dは選択の有無・操作モードによらず働き、操作モードを切り替えない。作成途中の図形はupdateNewShapeStyleの規則で追従する | 消す:ソース | `js/main.js` `shortcutActions`の`resetColors`（コメント）、`js/core/VectorModel.js` `updateNewShapeStyle`（JSDoc） |  |  |
| A3-1647 | 746「スポイトの取り込み（16.）の値は」 | スポイトの取り込みの値はStylePanelRules.sampleStyleFromShape（線の色・太さ、塗れる形だけ塗りの色。検証・変換をしない） | 消す:ソース | `js/edit/StylePanelRules.js` `sampleStyleFromShape`（JSDoc） |  |  |
| A3-1648 | 746「選択なしで変換できない色」 | 選択なしで変換できない色を取り込むと、オプションバーは覚えている色を斜線なしで表示し、次に描く図形には取り込んだ色がそのまま入る（選択ありでは斜線の覆い） | 消す:ソース | `js/edit/StylePanelRules.js` `newShapeColorView`・`buildStylePanelView`（JSDoc）、`js/edit/ShapeStyleEditor.js` `applyStyle`（JSDoc） |  |  |
| A3-1649 | 747「太さの確定1回で1件」 | 履歴の単位：ON/OFFのボタン1回・太さの確定1回で1件、色の欄はピッカーを開いてから閉じるまでを1件にする | 消す:ソース | `js/edit/ShapeStyleEditor.js` クラスJSDoc（ピッカー操作中の記録の方式）・`setStrokeWidth`・`commitColor` |  |  |
| A3-1650 | 747「の間は履歴を開かずに図形へ反映し」 | inputの間は履歴を開かずに図形へ反映し、確定の契機（change・色の欄のblur・keydown・他の変更メソッドの冒頭）で、開始時の色へ戻してからbeginEdit→最後の色→commitEditとして記録する | 消す:ソース | `js/edit/ShapeStyleEditor.js` クラスJSDoc・`#finishPreview`（JSDoc）、`js/palette/OptionBarStyleGroup.js` `OptionBarStyleGroupActions`（typedef） |  |  |
| A3-1651 | 747「開いたままにしないため、他の操作と」 | 編集操作をinputからchangeまで開いたままにしないため、他の操作とbeginEdit/commitEditの対が崩れることが構造上ない | 消す:ソース | `js/edit/ShapeStyleEditor.js` クラスJSDoc |  |  |
| A3-1652 | 747「記録した図形が入れ替わっていた」 | 記録した図形が入れ替わっていた場合は記録せず捨てる。入れ替わる場面は取り消し/やり直し・キャンバスの切り替え・?devの復元・削除 | 移す:JSDoc | `js/edit/ShapeStyleEditor.js` `#finishPreview`（場面の列挙がJSDocに無い） |  |  |
| A3-1653 | 748「`blur`・`keydown`の来ない操作」 | 確定前に他の操作が起きた場合：blur・keydownの来ない操作（ボタンの押下・非同期の読み込みによるキャンバスの切り替え）が確定の前に起きると、ピッカーの色が他の操作のスナップショットに含まれる、または図形が入れ替わって履歴に残らないことがある（console.warnは出ず停止しない）。ブラウザによって1回のピッカー操作が複数件に分かれる | 移す:JSDoc | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（クラスJSDoc） |  |  |
| A3-1654 | 749「1以上100以下の整数のみ」 | 太さの受理：1以上100以下の整数のみ（空・0・負・小数・100超・数値でない入力は受理しない）。受理しなければ図形を変えず欄を元の値へ書き戻す | 消す:ソース | `js/edit/StylePanelRules.js` `parseStrokeWidthInput`・`STROKE_WIDTH_MIN`・`STROKE_WIDTH_MAX`（JSDoc）、`js/palette/OptionBarStyleGroup.js` `OptionBarStyleGroupActions` `onStrokeWidthChange`（JSDoc）、`js/edit/ShapeStyleEditor.js` `setStrokeWidth` |  |  |
| A3-1655 | 749「太さの欄はフォーカスがある間は」 | 太さの欄はフォーカスがある間は表示を書き換えず（打ち込み途中の値がmodel.onChangeで消えないため）、フォーカスが外れたとき最後の表示へ書き戻す | 移す:JSDoc | `js/palette/OptionBarStyleGroup.js` `render`（理由がJSDocに無い） |  |  |
| A3-1656 | 750「REQ要件3の「受け付けない、」 | REQ要件3への参照 | 消す:経緯 |  |  |  |
| A3-1657 | 750「を見ない。理由：`isDragging()」 | ShapeStyleEditorもmain.jsのコールバックもinputTracker.isDragging()を見ない。理由：isDragging()は閾値以前を含むドラッグのセッション中に真になり、拒むと太さの欄に打ち込んで押した値が失われる | 消す:ソース | `js/edit/ShapeStyleEditor.js` クラスJSDoc（前提）、`js/main.js`（`// 7.7.`コメント） |  |  |
| A3-1658 | 750「閾値以前・パンの間は他の編集操作が」 | 閾値以前・パンの間は他の編集操作が開いていないため、受け付けても履歴の対は崩れない | 消す:ソース | `js/edit/ShapeStyleEditor.js` クラスJSDoc（前提） |  |  |
| A3-1659 | 750「残る経路**：閾値を超えた左ドラッグ中」 | 残る経路：閾値超過の左ドラッグ中にTabでフォーカスを移して値を変えると、beginEditがドラッグの「前の状態」を上書きし（console.warn）、その後のドラッグのcommitEditは対を失って記録されず、ドラッグ前の位置へは取り消しで戻れなくなる。アプリは停止せず対処していない | 移す:JSDoc | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（クラスJSDoc。取り消しで戻れなくなる点がJSDocに無い） |  |  |
| A3-1660 | 750「**将来防ぐ場合の案**：」 | 将来防ぐ場合の案（予定） | 消す:経緯 |  |  |  |
| A3-1661 | 751「**発注者の決定**：」 | 見出しの語（発注者の決定） | 消す:経緯 |  |  |  |
| A3-1662 | 751「混在は、太さの欄では欄を空にして」 | 混在は太さの欄では欄を空にしてplaceholderの「混在」で示し、色の欄は文字を置かず混在・表示できない色ともグレーの地に赤の斜線を重ね、titleで区別する | 消す:ソース | `js/palette/OptionBarStyleGroup.js` `COLOR_TITLE_TEXT`・`STROKE_WIDTH_MIXED_PLACEHOLDER`・`#renderColor`、`index.html` CSS `.option-color-frame[data-color-note]` | PROJECT_ARCHITECTURE.md:743 |  |
| A3-1663 | 751「、2026-11-13の決定）」 | 決定のPhaseと日付 | 消す:経緯 |  |  |  |
| A3-1664 | 751「塗りは塗れる形だけで決め、」 | 塗りは塗れる形だけで決め、塗れる形だけへ反映する。「あり」にしたときは表示中の色を入れる | 消す:ソース | `js/edit/StylePanelRules.js` `buildStylePanelView`、`js/edit/ShapeStyleEditor.js` `#setEnabled`（JSDoc） | PROJECT_ARCHITECTURE.md:743・745 |  |
| A3-1665 | 751「太さは1〜100の整数。」 | 太さは1〜100の整数 | 消す:ソース | `js/edit/StylePanelRules.js` `parseStrokeWidthInput`・`STROKE_WIDTH_MIN`・`STROKE_WIDTH_MAX` | PROJECT_ARCHITECTURE.md:749 |  |
| A3-1666 | 751「線を「なし」にした結果の見えない図形」 | 線を「なし」にした結果の見えない図形（何も描かれない図形）も受け付ける | 移す:JSDoc | `js/edit/ShapeStyleEditor.js` `setStrokeEnabled` |  |  |
| A3-1667 | 751「選び方は06-01のまま」 | 選び方は06-01のまま・扱いの見直しは06-03という経緯と予定 | 消す:経緯 |  |  |  |
| A3-1668 | 751「直前に使った値は、オプションバーで」 | 直前に使った値（新しく描く図形のスタイル）を更新するのはオプションバーでの変更とD・スポイト（いずれもShapeStyleEditor）だけで、保存しない | 残す:2章 | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（更新するのはここだけ）。値の持ち主は `js/core/VectorModel.js` `updateNewShapeStyle` | 03_VectorModel.md:29・14_edit.md:67 |  |
| A3-1669 | 751「2026-11-13（Phase 07-02」 | 決定の日付とPhase | 消す:経緯 |  |  |  |
| A3-1670 | 751「（仮。後で差し替える）」 | アイコンは仮で後で差し替えるという予定 | 消す:経緯 |  |  |  |
| A3-1671 | 751「3つの表示（そろっていない＝破線の枠）」 | ON/OFFのボタンの3つの表示（そろっていない＝破線の枠） | 消す:ソース | `index.html` CSS `.tool-btn[aria-pressed="mixed"]`（コメント） | PROJECT_ARCHITECTURE.md:743 |  |
| A3-1672 | 751「混在・表示できない色はグレーの地に赤の」 | 混在・表示できない色はグレーの地に赤の斜線にする | 消す:ソース | `index.html` CSS `.option-color-frame[data-color-note]`（コメント） | PROJECT_ARCHITECTURE.md:743 |  |
| A3-1673 | 751「選択の対象（「選択中：n個」」 | 選択の対象（「選択中：n個」「次に描く図形」）の表示をなくしたという記録 | 消す:経緯 |  |  |  |
| A3-1674 | 752「オプションバーはまとまり（」 | オプションバーはまとまり（.toolbar-group）ごとにpalette/のUI部品1つとmain.jsの配線ブロック1つを持つ | 消す:ソース | `js/palette/OptionBarStyleGroup.js` クラスJSDoc（■まとまりの構成）、`js/main.js` `// 7.7.`コメント |  |  |
| A3-1675 | 752「現在は「スタイル」（`#option-」 | 現在のまとまりの一覧（スタイル・位置・整列・分布・大きさ・変形・角。要素idはoption-の接頭辞、対応するpalette/のUI部品とmain.jsの`// 7.xx.`ブロック） | 消す:ソース | `index.html`（toolbar-groupのid・コード）、`js/palette/OptionBar*Group.js`（ファイル名・コード）、`js/main.js` の`// 7.7.`・`// 7.10.`〜`// 7.14.`・`// 7.17.`コメント |  | 相違 |
| A3-1676 | 752「はPhase 11-03でなくした」 | 重なり順のまとまり#option-order-groupをなくしたPhase | 消す:経緯 |  |  |  |
| A3-1677 | 752「足した＝Phase 08-04。20.」 | 位置の欄を足したPhase | 消す:経緯 |  |  |  |
| A3-1678 | 752「Phase 08-05。21.」 | 整列・分布のまとまりを足したPhase | 消す:経緯 |  |  |  |
| A3-1679 | 752「Phase 10-03。27.。`pal」 | 大きさ・変形のまとまりを足したPhase | 消す:経緯 |  |  |  |
| A3-1680 | 752「Phase 09-02a。23.・24.」 | 角のまとまりを足したPhase | 消す:経緯 |  |  |  |
| A3-1681 | 752「Phase 09-02bで区間の切り替え」 | 区間の切り替えの2つのボタンを同じまとまりに置いたPhase・発注者の決定という経緯 | 消す:経緯 |  |  |  |
| A3-1682 | 752「まとまりの一部だけを別のUI部品にすると」 | 角のまとまりは区間の切り替えの2つのボタンも同じUI部品に置く。理由：まとまりの一部だけを別のUI部品にするとルート要素を2つの部品が分け合うことになり分け方が崩れるため | 移す:先頭 | `js/palette/OptionBarCornerGroup.js`（先頭の責務定義は区間のボタンを持つとあるが、理由が無い） |  |  |
| A3-1683 | 752「分け方は変えていない」 | UI部品の責務を広げ、分け方は変えていないという記録 | 消す:経緯 |  |  |  |
| A3-1684 | 752「各UI部品は自分のまとまりの要素を」 | 各UI部品は自分のまとまりの要素をルート要素として受け取り、要素idは接頭辞option- | 消す:ソース | `js/palette/OptionBarStyleGroup.js` クラスJSDoc（■まとまりの構成）・`constructor`、`index.html`（要素id・コード） |  |  |
| A3-1685 | 752「数値の欄を足すときは、まとまり」 | 数値の欄を足すときは、まとまり・UI部品・ブロックを足すだけで既存のものを変えない | 消す:ソース | `js/main.js` `// 7.7.`コメント（まとまりを足すときはブロックを足す）、`js/palette/OptionBarStyleGroup.js` クラスJSDoc |  |  |
| A3-1686 | 752「Phase 10-03でこの分け方どおり」 | 大きさ・角度の欄を足したPhase | 消す:経緯 |  |  |  |
| A3-1687 | 753「2行（Phase 10-03。27.）」 | オプションバーが2行になったPhase | 消す:経緯 |  |  |  |
| A3-1688 | 753「行`.toolbar-row`を2つ置き」 | header#toolbarの中に.toolbar-rowを2つ置き、.toolbar-groupを入れる。.toolbarは縦並びで、行は高さを等分し、収まらない右側は切れる | 消す:ソース | `index.html`（header#toolbarのマークアップ・CSS`.toolbar`・`.toolbar-row`のコメント） | 01_index_html.md:16 |  |
| A3-1689 | 753「1行目＝メニューバー・スタイル。」 | 1行目＝メニューバー・スタイル、2行目＝位置・大きさ・変形・整列・分布・角・分割（X: Y: │ W: 🔒 H: px │ ∠ ° 基準点 反転 │ 整列・分布 │ 角 │ 分割） | 消す:ソース | `index.html`（toolbar-rowのマークアップ・コード） |  |  |
| A3-1690 | 753「が唯一の定義で、定規・キャンバスの領域」 | ツールバーの高さは:rootの--toolbar-height（80px）が唯一の定義で、定規・キャンバスの領域・?devのウィンドウの既定の位置・読み込み中の覆いはvar()の式のまま追従する（画面の配置の値の持ち主） | 残す:2章 | `index.html` `:root` `--toolbar-height`（画面の領域の寸法の唯一の定義） | PROJECT_ARCHITECTURE.md:1090・1091・01_index_html.md:16 |  |
| A3-1691 | 753「JSは高さを持たない。」 | JSは高さを持たない。InputTracker.getScreenCoordinateはgetBoundingClientRectで読むため、マウスの座標はずれない | 消す:ソース | `js/core/InputTracker.js` `getScreenCoordinate`（コード） |  |  |
| A3-1692 | 753「1280px幅での見積もりは1行目」 | 1280px幅での見積もりは1行目約481px（左右の余白16px＋メニューバー約230px＋スタイル約218px＋区切り17px） | 消す:ソース | `index.html` CSSコメント「ツールバーの各行の幅の見積もり（1280px幅）」 | 01_index_html.md:16 |  |
| A3-1693 | 753「2行目約1026px（Phase 12-02で」 | 2行目約1026px（Phase 12-02で分割を足す前の値）という記録 | 消す:経緯 |  |  |  |
| A3-1694 | 753「約1111px。1280px幅に収まる」 | 分割のまとまり約68px＋区切り17pxを足して2行目約1111px。1280px幅に収まる | 消す:ソース | `index.html` CSSコメント「ツールバーの各行の幅の見積もり（1280px幅）」 |  |  |
| A3-1695 | 753「メニューバーの幅は`.menu-name」 | メニューバーの幅は.menu-nameのCSSから見積もった値で、内訳はindex.htmlのCSSコメントにある | 消す:ソース | `index.html` CSSコメント「ツールバーの各行の幅の見積もり（1280px幅）」 |  |  |
| A3-1696 | 753「発注者の決定（2026-11-22）」 | 位置のまとまりのpxのspanを消したという決定の日付 | 消す:経緯 |  |  |  |
| A3-1697 | 753「単位は大きさのまとまりの`px`1つ」 | 単位は大きさのまとまりのpx1つ（位置のまとまりにはpxを置かない） | 消す:ソース | `index.html`（#option-position-group・#option-size-groupのマークアップ・コード） |  |  |
| A3-1698 | 753「ブロックの分け方は変えていない」 | まとまり・UI部品・ブロックの分け方は変えていないという記録 | 消す:経緯 |  |  |  |
| A3-1699 | 753「**Phase 13-01**：」 | Phase 13-01で呼び名を決めたという経緯 | 消す:経緯 |  |  |  |
| A3-1700 | 753「1行目を「メニューバーの行」」 | 1行目を「メニューバーの行」、2行目を「オプションバーの行」と呼ぶ | 消す:ソース | `index.html` CSSコメント（ツールバー：1行目＝メニューバーの行、2行目＝オプションバーの行） |  |  |
| A3-1701 | 753「中身・高さは変えていない」 | 中身・高さは変えていない・中身の入れ替えは後のサブフェイズという記録と予定 | 消す:経緯 |  |  |  |
| A3-1702 | 754「Phase 10-03で実装済み」 | 大きさ・角度の数値の欄を実装済みという記録 | 消す:経緯 |  |  |  |
| A3-1703 | 754「透明度、独自のカラーピッカー」 | やらないこと：透明度・独自のカラーピッカー・直前に使った値の保存・スポイトの取り込む項目を選ぶUIは無い | 移す:JSDoc | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（クラスJSDoc） |  |  |
| A3-1704 | 754「そのものはPhase 07-04で入れた」 | スポイトそのものを入れたPhase | 消す:経緯 |  |  |  |
| A3-1705 | 755「対象と記録**（Phase 11-05）」 | 対象と記録を決めたPhase | 消す:経緯 |  |  |  |
| A3-1706 | 755「オプションバーでの色・太さ・有無の変更・」 | オプションバーでの色・太さ・有無の変更・D・スポイトの取り込みは、選択中のうち変えられる図形だけに当てる（資料の`#selectedShapes`は実コードに無く、反映先は`#styleTargets()`） | 消す:ソース | `js/edit/ShapeStyleEditor.js` クラスJSDoc・`#styleTargets` |  | 相違 |
| A3-1707 | 755「変えられないものだけを選んでいるときは」 | 変えられないものだけを選んでいるときは選択なしと同じ扱い（図形は変わらず直前に使った値だけが変わる。記録先にも触れない） | 消す:ソース | `js/edit/ShapeStyleEditor.js` クラスJSDoc |  |  |
| A3-1708 | 755「スポイトの手本（`StyleEye」 | スポイトの手本（StyleEyedropper.pickFrom）はgetEditableShapes()（隠れている・ロックされている図形は手本にならず、待ち受けは続く） | 消す:ソース | `js/edit/StyleEyedropper.js` `pickFrom`（JSDoc） |  |  |
| A3-1709 | 755「カラーピッカーを開いたまま一覧で」 | カラーピッカーを開いたまま一覧で図形をロックしても、変えられる間に付けた色を1件として記録し終えるため、#finishPreviewだけはgetShapes()（全部）を見る（getEditableShapes()へ寄せるとプレビュー中にロックした図形の色が戻らなくなる） | 消す:ソース | `js/edit/ShapeStyleEditor.js` `#finishPreview`（JSDoc） |  |  |
| A3-1710 | 756「（Phase 12-04。31.）」 | 複合パスの読み替えのPhase | 消す:経緯 |  |  |  |
| A3-1711 | 756「選択中の変えられる図形のうち複合パスの」 | 選択中の変えられる図形のうち複合パスの中の図形は、#styleTargets()でその複合パスの一番下の図形へ読み替えられる（同じ複合パスは1つにまとめる。一番下がロックされている複合パスの分は外す） | 消す:ソース | `js/core/CompoundPathRules.js` `resolveStyleTargets`（JSDoc）、`js/edit/ShapeStyleEditor.js` クラスJSDoc・`#styleTargets` | PROJECT_ARCHITECTURE.md:1087・14_edit.md:69 |  |
| A3-1712 | 756「は読み替えた図形に対して行い」 | 表示・色・太さ・有無の変更は読み替えた図形に対して行い、一番下の図形はisFillable()を問わず塗りの対象になる（getPanelViewがbuildStylePanelViewへfillableShapesを渡す） | 消す:ソース | `js/core/CompoundPathRules.js` `resolveStyleTargets`（JSDoc）、`js/edit/StylePanelRules.js` `buildStylePanelView`（JSDoc fillableShapes）、`js/edit/ShapeStyleEditor.js` `getPanelView` | 14_edit.md:63・14_edit.md:69 |  |
| A3-1713 | 756「finishPreview`は変わらない」 | #finishPreviewは変わらないという記録 | 消す:経緯 |  |  |  |
| A3-1714 | 756「読み替えた対象が空なら選択なしと同じ」 | 読み替えた対象が空なら選択なしと同じ（直前に使った値だけ） | 消す:ソース | `js/edit/ShapeStyleEditor.js` `applyStyle`・`previewColor`（コード） |  |  |
| A3-1715 | 711「従来の確定`commitDraft`は」 | 従来の確定commitDraftは弧・矩形・円のhandleClickで行われる（過去の形との比較） | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:711「の中で両方`null`なら何もしない」 |  |
| A3-1716 | 721「を通らず、`prepareInsert`」 | インポートはreplaceAllShapesを通らない（表示の点は別の経路で消える） | 移す:JSDoc | `js/core/VectorModel.js` `replaceAllShapes`（JSDoc (5)に、インポートは通らず`InputTracker`の`#abortOngoingOperation`経由で消すことを追記） | PROJECT_ARCHITECTURE.md:721「インポートは`replace」 |  |
| A3-1717 | 729「＝17.で、混ぜない。」 | 資料の書き方の約束：結合する吸い付き・吸い付くだけ・スナップ（丸め）は混ぜない | 保留 | 資料自身の用語の約束で、冒頭の記載基準に当たるか未定（706行の「以下で単に」と同じ扱いにそろえる） | PROJECT_ARCHITECTURE.md:706「以下で単に「吸い付き」「端点への」 |  |
