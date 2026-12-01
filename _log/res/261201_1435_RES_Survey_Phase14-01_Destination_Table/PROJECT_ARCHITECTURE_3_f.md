# PROJECT_ARCHITECTURE.md 表（3章 17.スナップ・18.頂点の選択）

* 元の資料：`./PROJECT_ARCHITECTURE.md`
* 表が覆う行の範囲：817〜865行（866行は空行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| A3-2501 | 817「17. **スナップ（点を打つとき」 | 節の見出しと、関係するモジュールの並び（⇄・→の向き） | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（コード。import・呼び出しの並び） |  |  |
| A3-2502 | 817「座標・移動量を単位（1pxまたはグリッド」 | スナップは座標・移動量を単位の倍数へ丸める機能で、吸い付き先は探さない（端点への吸い付きとは別） | 消す:ソース | `js/core/UnitSnapRules.js` ファイル先頭の責務定義 |  |  |
| A3-2503 | 817「作業データ形式・書き出し形式は変えない」 | 作業データ形式・書き出し形式は変えない・版は当時の2のまま・今は5、という変更の記録 | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:858 |  |
| A3-2504 | 817「スナップの設定は作業データ・履歴」 | スナップの設定は作業データ・履歴・ブラウザの保存先に入れず、取り消し/やり直しの対象にしない | 消す:ソース | `js/core/UnitSnapSettings.js` `UnitSnapSettings`（クラスのJSDoc） | PROJECT_ARCHITECTURE.md:833・838・842 |  |
| A3-2505 | 817「の結果は今までと同じ」 | スナップOFFでCtrlなしの結果は今までと同じ（VectorModelへ渡す座標・呼び出しの回数と順を含む）という過去との比較 | 消す:経緯 |  |  |  |
| A3-2506 | 817「ステータスバーにまとまりが1つ増えること」 | 変わるのはステータスバーにまとまりが1つ増えることだけ、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2507 | 817「ページを開いたときにスナップがON」 | ページを開いたときにスナップがON・1pxである | 消す:ソース | `js/core/UnitSnapSettings.js` `UnitSnapSettings`（クラスのJSDoc。初期値ON・1px。`#enabled`・`#unit`の初期値） | PROJECT_ARCHITECTURE.md:833・838 |  |
| A3-2508 | 817「端点への吸い付きが働かなくなること」 | Ctrlを押している間は端点への吸い付きが働かない | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc。Ctrlの間は吸い付きを照会せず表示も消す） | PROJECT_ARCHITECTURE.md:837・832 |  |
| A3-2509 | 818「**スナップ**＝本節の丸め」 | 用語：スナップ＝座標・移動量の丸め。スナップの識別子は`UnitSnap`・`unitSnap`・`unit-snap`を含み、丸めの関数は`round…ToUnit`で区別する | 残す:3章 |  |  |  |
| A3-2510 | 818「**結合する吸い付き**（端点」 | 用語：結合する吸い付き＝端点への吸い付き。既存の識別子の`snap`はすべて吸い付き（結合する吸い付き・吸い付くだけ）を指す | 残す:3章 |  | PROJECT_ARCHITECTURE.md:832 |  |
| A3-2511 | 818「＝Phase 05-04の機能」 | 結合する吸い付きがPhase 05-04の機能であるという出どころ | 消す:経緯 |  |  |  |
| A3-2512 | 818「`EndpointSnapper`」 | 結合する吸い付きの識別子の列挙（`EndpointSnapRules`・`EndpointSnapper`・`InputTracker`の`#snapAssist`ほか・`VectorModel`の`setSnapPoint`等） | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（コード。クラス名・メソッド名・フィールド名の並び） |  |  |
| A3-2513 | 818「吸い付くだけ**＝Phase 12-03」 | 吸い付くだけがPhase 12-03の機能であるという出どころ | 消す:経緯 |  |  |  |
| A3-2514 | 818「（ほかの図形の頂点への吸い付き。結合しない」 | 用語：吸い付くだけ＝ほかの図形の頂点への吸い付き（結合しない）。識別子は`Vertex`/`vertex`を含み、`UnitSnap`系とは名前で区別する | 残す:3章 |  | PROJECT_ARCHITECTURE.md:832 |  |
| A3-2515 | 818「`VertexSnapRules`」 | 吸い付くだけの識別子の列挙（`VertexSnap`・`VertexSnapRules`・`findVertexSnapTarget`・`isVertexSnap`・`findVertexDragSnap`等） | 消す:ソース | `js/shapes/VertexSnapRules.js` `isVertexSnap`（コード。名前の並び） |  |  |
| A3-2516 | 819「**モジュールの分担**：規則＝`core/UnitSnapRules`」 | 規則は`UnitSnapRules`（関数6つ。状態なし・DOMなし・importなし） | 消す:ソース | `js/core/UnitSnapRules.js` ファイル先頭の責務定義（関数名はコード） |  |  |
| A3-2517 | 819「設定の持ち主＝`core/UnitSnapSettings」 | 設定の持ち主は`UnitSnapSettings`（ON/OFF・単位の保持・切り替え・変更通知） | 消す:ソース | `js/core/UnitSnapSettings.js` ファイル先頭の責務定義 |  |  |
| A3-2518 | 819「入力への適用＝`InputTracker`」 | 入力への適用は`InputTracker`が、第7引数`inputAssist`の`getUnitSnapStep`を呼んで規則の関数へ渡すだけ（規則・設定を持たない） | 消す:ソース | `js/core/InputTracker.js` `InputAssist`の`getUnitSnapStep`（JSDoc）・`InputTracker`（クラスのJSDoc） |  |  |
| A3-2519 | 819「座標の表示＝`CanvasCursorTracker」 | 座標の表示はCtrlの記録を`CanvasCursorTracker`が、表示への反映を`DisplayWiring`の`#syncCursorReadout`が担う | 消す:ソース | `js/wiring/DisplayWiring.js` `#syncCursorReadout`（JSDoc）・`js/core/CanvasCursorTracker.js` ファイル先頭の責務定義 | PROJECT_ARCHITECTURE.md:836 |  |
| A3-2520 | 819「ステータスバーの部品＝`palette/UnitSnapGroup」 | ステータスバーの部品は`UnitSnapGroup`、その生成・注入・同期は`DisplayWiring` | 消す:ソース | `js/palette/UnitSnapGroup.js` ファイル先頭の責務定義・`js/wiring/DisplayWiring.js` ファイル先頭の責務定義 | PROJECT_ARCHITECTURE.md:835 |  |
| A3-2521 | 819「ハンドルの位置の照会＝図形クラス5つ」 | ハンドルの位置の照会は図形クラス5つの共通メソッド`getHandlePosition`（第16メソッド） | 消す:ソース | `js/shapes/Line.js` `Line.getHandlePosition`（JSDoc。第16メソッド。ほか4クラスも同じ） | PROJECT_ARCHITECTURE.md:829 |  |
| A3-2522 | 819「配線＝`wiring/DisplayWiring`」 | 配線は`DisplayWiring`・`main.js`・`index.html`で、いずれも判定・計算を持たない | 消す:ソース | `js/wiring/DisplayWiring.js` ファイル先頭の責務定義・`js/main.js`（「// 3.3.」のコメント） |  |  |
| A3-2523 | 820「**丸める箇所**」 | 丸めは座標・移動量の入口で行い、`VectorModel`・図形クラスは丸めを知らない | 残す:2章 | `js/core/UnitSnapRules.js`（丸めの規則の持ち主）・`js/core/InputTracker.js` `InputTracker`（丸めを当てる入口） |  |  |
| A3-2524 | 821「図形の作成で打つ点（描き始め」 | 図形の作成で打つ点（描き始め・描いている途中の終点）を`roundPointToUnit`で丸める。図形種別の分岐は持たない | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc）・`handleClick`・`handleMouseMove`（JSDoc） | PROJECT_ARCHITECTURE.md:839 |  |
| A3-2525 | 821「点を打つ位置は直前の`mousemove`」 | 直線・曲線のツールで点を打つ位置は、直前の`mousemove`で決めた付いてくる線の先 | 移す:JSDoc | `js/core/InputTracker.js` `handleClick`（線を引いている途中の枝に、打つ位置は直前の`mousemove`で決めた付いてくる線の先であることを足す） |  |  |
| A3-2526 | 821「結果として直線は両端」 | 結果として直線は両端・矩形は4隅・円弧は中心と半径・曲線のパスは打った点のそれぞれが単位の倍数になる | 移す:JSDoc | `js/core/InputTracker.js` `InputTracker.handleClick`（JSDocは「打つ点をroundPointToUnitで丸める」までで、結果の形（直線の両端・矩形の4隅・円と弧の中心と半径・曲線のパスの打った点）の帰結は無い。円・弧は`js/shapes/Ellipse.js`のコンストラクタで中心と半径（x2-x1・y2-y1の絶対値）から頂点が作られ、記述と矛盾しない） | PROJECT_ARCHITECTURE.md:839 |  |
| A3-2527 | 821「曲線のツールは作成時に`curve`を作らなくなったため」 | 曲線のツールは作成時に`curve`を作らなくなったため中点の制御点は無い、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2528 | 821「曲線のパスの制御点は作業データに持たず」 | 曲線のパスの制御点は作業データに持たず、頂点から式で求める | 消す:ソース | `js/shapes/Path.js` `Path`（クラスのJSDoc。制御点は作業データにも図形にも持たない） | PROJECT_ARCHITECTURE.md:445 |  |
| A3-2529 | 821「今の曲線（`curve`）は`fromJSON`」 | 今の曲線（`curve`）は`fromJSON`で読んだものだけ | 消す:ソース | `js/core/ShapeFactory.js`（`curve`のツールの説明コメント。今の曲線（Curve）はfromJSONでのみ作られる） |  |  |
| A3-2530 | 821「作成途中の図形は丸めた位置に表示される」 | 作成途中の図形は丸めた位置に表示される | 消す:ソース | `js/core/InputTracker.js` `handleMouseMove`（JSDoc。終点を丸めた位置に追従させる） | PROJECT_ARCHITECTURE.md:839 |  |
| A3-2531 | 821「確定（`DRAWING`の`click`）は」 | 確定は作成途中の図形をそのまま登録し、座標を取り直さない | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc。描き終えの端点はクリック位置で取り直さず確定登録） |  |  |
| A3-2532 | 822「本体の移動（`MOVING_SELECTION`）は」 | 本体の移動は`#resolveMoveDelta`で移動量を丸める。小数の座標の図形は小数の部分を保って動く | 消す:ソース | `js/core/InputTracker.js` `#resolveMoveDelta`（JSDoc）・`js/core/UnitSnapRules.js` `roundDeltaToUnit` |  |  |
| A3-2533 | 823「頂点のハンドルの移動（`DRAGGING_HANDLE`）」 | 頂点のハンドルの移動は`roundPointFromOriginToUnit`で「ドラッグ開始時のハンドルの位置＋丸めた移動量」を目標にする。位置が得られないときは丸めない。開始時に記憶し終了時に消す | 消す:ソース | `js/core/InputTracker.js` `#beginLeftDrag`・`#applyLeftDragUpdate`・`#unitSnapHandleOrigin`（JSDoc） | PROJECT_ARCHITECTURE.md:839 |  |
| A3-2534 | 824「外枠のハンドルでの拡大縮小（`SCALING_SELECTION`。Phase 10-01）は」 | 拡大縮小は、引いている辺・角の位置そのものを刻みの目へ丸める（移動量ではなく絶対位置の丸め）。`computeBoundsScale`が目標位置を丸め、倍率は割り算で求める。刻み`null`なら丸めず、Shiftの角は倍率を決める向きだけ・辺はその軸だけ丸める | 消す:ソース | `js/core/ScaleHandleRules.js` `computeBoundsScale`（JSDoc。手順5） |  |  |
| A3-2535 | 824「（`SCALING_SELECTION`。Phase 10-01）」 | 拡大縮小がPhase 10-01の機能であるという出どころ | 消す:経緯 |  |  |  |
| A3-2536 | 824「外枠の辺が半端な位置にある図形でも」 | 外枠の辺が半端な位置にある図形でも、引くとすぐ目にそろう | 移す:JSDoc | `js/core/ScaleHandleRules.js` `computeBoundsScale`（絶対位置の丸めのため、外枠の辺が半端な位置でも引くとすぐ目にそろうことを足す） |  |  |
| A3-2537 | 825「**回転（外枠の角の外側のドラッグ。Phase 10-02）には丸めを当てない**」 | 回転には丸めを当てず、回した角度・中心・図形の座標を目へ丸めず、端点への吸い付きもしない。Shiftの15°刻みだけで、スナップがONでも回転の角度・位置は目にそろわない | 消す:ソース | `js/core/RotationRules.js` ファイル先頭の責務定義・`js/core/InputTracker.js` `InputTracker`（クラスのJSDoc。回転はShiftだけを読みAlt・Ctrlは読まない） | PROJECT_ARCHITECTURE.md:830 |  |
| A3-2538 | 825「ドラッグ。Phase 10-02）」 | 回転がPhase 10-02の機能であるという出どころ | 消す:経緯 |  |  |  |
| A3-2539 | 825「刻みの値は`RotationRules`の定数`ROTATION_SNAP_STEP`で」 | Shiftの15°刻みの値は`ROTATION_SNAP_STEP`で、`UnitSnapSettings`とは無関係 | 消す:ソース | `js/core/RotationRules.js` `ROTATION_SNAP_STEP`（JSDoc。Shiftを押したときの回転の刻み15°） |  |  |
| A3-2540 | 826「ステータスバーのカーソル位置の座標の表示」 | ステータスバーのカーソル位置の座標の表示も丸める（`syncCursorReadout`） | 消す:ソース | `js/wiring/DisplayWiring.js` `#syncCursorReadout`（JSDoc） | PROJECT_ARCHITECTURE.md:836 |  |
| A3-2541 | 827「丸めないもの：既存の図形の座標」 | 丸めない：既存の図形の座標（開いただけ・スナップを切り替えただけでは変わらない）、読み込み・出力（JS）・貼り付け・複製のずらし量。丸めを当てるのは入力の入口だけ | 移す:JSDoc | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc。丸めを当てるのは図形の作成で打つ点・本体の移動・頂点のドラッグ・拡大縮小で、既存の図形・読み込み・出力・貼り付け・複製には当てないことを足す） | PROJECT_ARCHITECTURE.md:838・842 |  |
| A3-2542 | 827「（今の曲線の作成時の制御点。Phase 09-01a」 | 今の曲線の作成時の制御点は、Phase 09-01a以降は今の曲線を作らないため該当する操作が無い | 消す:経緯 |  |  |  |
| A3-2543 | 827「定規のカーソル位置の印」 | 丸めないもの：定規のカーソル位置の印（丸めないカーソル位置のまま） | 消す:ソース | `js/wiring/DisplayWiring.js` `#syncCursorReadout`（JSDoc。定規の印は丸めないカーソル位置のまま） | PROJECT_ARCHITECTURE.md:839・842 |  |
| A3-2544 | 827「**矢印キーでの微調整の移動量」 | 矢印キーでの微調整の移動量は、スナップがONでもグリッドの刻みでも1px／10pxのまま動かし、動かした後に刻みへ丸めない | 消す:ソース | `js/edit/NudgeEditor.js` ファイル先頭の責務定義（スナップを持たない）・`js/core/KeyboardShortcuts.js` `NUDGE_STEPS`（コード。1px・10px） |  |  |
| A3-2545 | 827「（Phase 08-03。発注者の決定。」 | 矢印キーでの微調整がPhase 08-03・発注者の決定であるという出どころ | 消す:経緯 |  |  |  |
| A3-2546 | 828「**丸め方**：正の有限の数値の刻みなら丸め」 | 正の有限の数値の刻みなら丸め、それ以外（`null`＝OFF・Ctrlの間を含む）は丸めず、入力と同じ値を新しいオブジェクトで返す | 消す:ソース | `js/core/UnitSnapRules.js` `roundPointToUnit`（JSDoc）・`isRoundingStep` |  |  |
| A3-2547 | 828「**ちょうど中間の値は0から遠い側へ丸める**」 | ちょうど中間の値は0から遠い側へ丸める（`2.5`→`3`・`-2.5`→`-3`。符号について対称にするため） | 消す:ソース | `js/core/UnitSnapRules.js` `roundScalarToUnit`（JSDoc） |  |  |
| A3-2548 | 828「移動は「`Shift`の方向の限定 → 丸め」の順で」 | 移動は「Shiftの方向の限定 → 丸め」の順で、45°では両軸が同じ量になる。`roundConstrainedDeltaToUnit`を別に持つのは、`\|dx\|`と`\|dy\|`が厳密に等しくない斜めの入力でも必ず45°にするため | 消す:ソース | `js/core/UnitSnapRules.js` `roundConstrainedDeltaToUnit`（JSDoc）・`js/core/InputTracker.js` `#resolveMoveDelta`（JSDoc） | PROJECT_ARCHITECTURE.md:839 |  |
| A3-2549 | 828「小数の座標に整数を足すため、`0.1`」 | 小数の座標に整数を足すため、`0.1`のような値は`1e-15`程度の誤差を含み得る | 移す:JSDoc | `js/core/UnitSnapRules.js` `roundPointFromOriginToUnit`（小数の座標の基準点に丸めた移動量を足すため`1e-15`程度の誤差を含み得ることを足す） |  |  |
| A3-2550 | 828「（今の移動と同じ性質）」 | 誤差を含み得るのは今の移動と同じ性質、という過去との比較 | 消す:経緯 |  |  |  |
| A3-2551 | 829「**ハンドルの位置の照会（第16メソッド」 | `getHandlePosition(handleName)`は`hitTestHandle`が返し得る名前に対してハンドルの位置を新しいオブジェクトで返し、ハンドル名でない値には例外を投げず`null`を返す。`Ellipse`は頂点のハンドルを持たず常に`null` | 消す:ソース | `js/shapes/Line.js` `Line.getHandlePosition`（JSDoc。`Curve`・`Rect`・`Path`・`Ellipse`の同名メソッドも同じ） | PROJECT_ARCHITECTURE.md:819・562・392 |  |
| A3-2552 | 829「`Line`・`Curve`は名前の厳密比較」 | `Line`・`Curve`は名前の厳密比較、`Rect`・`Path`は`getVertexIndexForHandle`の番号が範囲内の整数かを確かめてから`points[番号]`を写す（`Rect`は先に文字列かを確かめる） | 消す:ソース | `js/shapes/Rect.js` `Rect.getHandlePosition`（JSDoc）・`js/shapes/Path.js` `Path.getHandlePosition`（JSDoc） |  |  |
| A3-2553 | 829「**この形を採る理由**（Phase 07-05。円・弧のハンドルの位置は後に消し」 | ハンドルの位置を基準にする理由（円・弧の`setVertex`が半径だけを求めるため`points[頂点の番号]`だと左端・下端のドラッグで半径の変化が単位の倍数にならない）。円・弧のハンドルは後に消えたので今は当てはまらない | 消す:経緯 |  |  |  |
| A3-2554 | 829「図形種別の知識は各図形クラスに閉じ」 | 図形種別の知識は各図形クラスに閉じ、`InputTracker`はポリモーフィックに呼ぶだけ | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc。図形のgetHandlePositionを図形種別によらずポリモーフィックに呼ぶ） |  |  |
| A3-2555 | 829「`Rect`の隅は`setVertex`でその隅だけが動く」 | `Rect`の隅は`setVertex`でその隅だけが動く（矩形を保たない） | 消す:ソース | `js/shapes/Rect.js` `Rect.setVertex`（JSDoc。矩形維持のための連動再計算は行わない） |  |  |
| A3-2556 | 830「**`Ctrl`を見る時点**（`event.ctrlKey \|\| event.metaKey`。」 | マウスのイベントのCtrl（⌘を含む）の読み取りは`InputTracker.js`が`export`する`hasCtrlModifier`に寄せ、二重に書かない（`main.js`が`CanvasCursorTracker`へ注入する） | 残す:2章 | `js/core/InputTracker.js` `hasCtrlModifier` | PROJECT_ARCHITECTURE.md:559・783・1030 |  |
| A3-2557 | 830「キーボードの`Ctrl`は`hasCtrlModifier`を使わず」 | キーボードのCtrlは`hasCtrlModifier`を使わず別に読む（`KeyboardShortcuts`の`#findBinding`は同じ式、`AltKeyGuard`は`event.ctrlKey`だけを`Alt`の抑止を除く条件に） | 消す:ソース | `js/core/KeyboardShortcuts.js` `#findBinding`（コード。`ctrlKey \|\| metaKey`）・`js/core/AltKeyGuard.js`（JSDoc。`event.ctrlKey`が偽のときだけ抑止） |  |  |
| A3-2558 | 830「キーの購読は足さない）」 | Ctrlを見る時点にキーの購読は足さない（押した・離しただけでは反映せず、次の`mousemove`または`wheel`で切り替わる） | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc。キーの購読なし）・`#applyLeftDragUpdate`（JSDoc。`mousemove`または`wheel`） | PROJECT_ARCHITECTURE.md:840 |  |
| A3-2559 | 830「描き始め＝その`click`、描いている途中」 | Ctrlを見る時点：描き始め＝その`click`、描いている途中・図形作成モードのIDLEの表示＝その`mousemove`、ドラッグ＝追従のたびのイベント、座標の表示＝最後の`mousemove` | 消す:ソース | `js/core/InputTracker.js` `handleClick`・`handleMouseMove`・`#applyLeftDragUpdate`（JSDoc）・`js/core/CanvasCursorTracker.js` ファイル先頭の責務定義 | PROJECT_ARCHITECTURE.md:839 |  |
| A3-2560 | 830「`Shift`を見る時点は、線を引いている途中」 | Shiftを見る時点：線を引いている途中の付いてくる線の先＝その`mousemove`、拡大縮小のドラッグ＝追従のたびのイベント（比率を保つ。Alt＝外枠の中心を動かさない・Ctrl＝丸めないも同じイベントで読む） | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc）・`#applyLeftDragUpdate`（JSDoc）・`#applyScaleUpdate`（JSDoc） |  |  |
| A3-2561 | 830「拡大縮小のドラッグ（Phase 10-01）の」 | 拡大縮小がPhase 10-01の機能であるという出どころ | 消す:経緯 |  |  |  |
| A3-2562 | 830「**回転のドラッグ（Phase 10-02）は`Shift`だけを」 | 回転のドラッグはShiftだけを追従のたびのイベントで読み、Alt・Ctrlは読まない（スナップのCtrlの一時無効も関係しない） | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc。回転はShiftだけを読みAlt・Ctrlは読まない） | PROJECT_ARCHITECTURE.md:825 |  |
| A3-2563 | 830「回転のドラッグ（Phase 10-02）」 | 回転がPhase 10-02の機能であるという出どころ | 消す:経緯 |  |  |  |
| A3-2564 | 830「`handleKeyDown`・`handleKeyUp`は`Space`専用」 | `handleKeyDown`・`handleKeyUp`は`Space`専用で、ほかのキーはKeyboardShortcutsが担当する | 消す:ソース | `js/core/InputTracker.js` `handleKeyDown`（JSDoc。keydownはSpaceのみを解釈） |  |  |
| A3-2565 | 830「`KeyboardShortcuts`・`AltKeyGuard`は変えない」 | `KeyboardShortcuts`・`AltKeyGuard`は変えない、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2566 | 830「選択モードの押下時の分岐の表（`handleMouseDown`」 | 選択モードの押下時の分岐の表の正本は`PressActionRules.resolvePressAction` | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction`（JSDoc）・`js/core/InputTracker.js` `InputTracker`（クラスのJSDoc。押下時の分岐は規則へ渡すだけ） |  |  |
| A3-2567 | 830「と選択の`Ctrl`（3.）は変えない」 | 選択のCtrlは変えない、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2568 | 831「**`Shift`との組み合わせ（直線・曲線のツール」 | 直線・曲線のツールで線を引いている途中は、吸い付かなかったとき最後の点を基準に限定した移動量を`roundConstrainedPointFromOriginToUnit`で丸める。吸い付いたら端点の座標をそのまま使い、Ctrlの間は吸い付きもスナップも働かずShiftの限定だけ働く | 消す:ソース | `js/core/UnitSnapRules.js` `roundConstrainedPointFromOriginToUnit`（JSDoc）・`js/core/InputTracker.js` `handleMouseMove`（JSDoc）・`#resolveDrawnLineEnd` |  |  |
| A3-2569 | 832「**吸い付き（結合する吸い付き・吸い付くだけ）との優先**」 | Ctrlなしは丸めていないカーソル位置で吸い付きを照会し、吸い付けばその点の座標をそのまま使い、吸い付かなかったときだけ丸める。Ctrlありは照会せず丸めない（スナップOFFでもCtrlの間は照会しない） | 消す:ソース | `js/core/InputTracker.js` `handleMouseMove`・`handleClick`（JSDoc） | PROJECT_ARCHITECTURE.md:830 |  |
| A3-2570 | 832「丸めは座標の入口で行い、`commitDrawnLine`」 | 丸めは座標の入口で行い、`commitDrawnLine`・`joinDraggedEndpoint`へは吸い付きの結果だけが渡るため、丸めは結合として扱われない（吸い付くだけも`#toUsableSnap`が`null`にするため結合として扱われない） | 消す:ソース | `js/edit/EndpointSnapper.js` `#toUsableSnap`（JSDoc。ファイル先頭の責務定義）・`js/core/InputTracker.js` `handleClick`（JSDoc） |  |  |
| A3-2571 | 832「`EndpointSnapRules`・`EndpointSnapper`は、この Phase 07-05」 | `EndpointSnapRules`・`EndpointSnapper`はPhase 07-05の時点では変えていない、のちの連続引きで足した、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2572 | 833「**設定の持ち主と同期の経路**：`core/UnitSnapSettings`」 | `UnitSnapSettings`（ON/OFF・単位。初期値はON・1px）を`main.js`が1つだけ`// 3.3.`で`InputTracker`より前に生成する | 消す:ソース | `js/main.js`（「// 3.3. UnitSnapSettings」のコメント）・`js/core/UnitSnapSettings.js` `UnitSnapSettings`（クラスのJSDoc） | PROJECT_ARCHITECTURE.md:839 |  |
| A3-2573 | 833「キャンバスの切り替え・取り消し/やり直し・`?dev`の復元では」 | キャンバスの切り替え・取り消し/やり直し・`?dev`の復元では触れないため設定は保たれ、ページを開き直すと初期値に戻る | 消す:ソース | `js/main.js`（「// 3.3. UnitSnapSettings」のコメント）・`js/core/UnitSnapSettings.js` `UnitSnapSettings`（クラスのJSDoc） | PROJECT_ARCHITECTURE.md:839 |  |
| A3-2574 | 833「`VectorModel`・`CanvasManager`・`CanvasLibrary`」 | `VectorModel`・`CanvasManager`・`CanvasLibrary`・`SnapshotAdapter`・`HistoryManager`・`DocumentSerializer`・`DisplayState`・`InputTracker`は設定を知らず、`InputTracker`は注入された照会`getUnitSnapStep`で刻みだけを受け取る | 消す:ソース | `js/main.js`（`InputTracker`の生成のコメント。InputTrackerはスナップの設定を知らない）・`js/core/InputTracker.js` `InputAssist`の`getUnitSnapStep`（JSDoc）（コード。importに`UnitSnapSettings`が無い） | PROJECT_ARCHITECTURE.md:819 |  |
| A3-2575 | 833「通知は`unitSnapSettings.onChange`の**1つだけ**」 | 通知は`unitSnapSettings.onChange`の1つだけで、登録先は`syncUnitSnapGroup`と`syncCursorReadout`の2つ | 消す:ソース | `js/wiring/DisplayWiring.js` `#syncCursorReadout`・`#syncUnitSnapGroup`（JSDoc。unitSnapSettings.onChangeに登録） |  |  |
| A3-2576 | 833「キャンバスは再描画しない（作成途中・ドラッグ中」 | 設定の変更でキャンバスは再描画せず、作成途中・ドラッグ中の図形は次の入力で更新される | 移す:JSDoc | `js/core/UnitSnapSettings.js` `UnitSnapSettings.onChange`（変更でキャンバスを再描画せず、作成途中・ドラッグ中の図形は次の入力で更新されることを足す） |  |  |
| A3-2577 | 833「ボタンの表示は操作の中ではなく通知で同期し」 | ボタンの表示は操作の中ではなく通知で同期し、起動時にも`displayWiring.syncAll()`が`syncUnitSnapGroup`を1回呼ぶ | 消す:ソース | `js/wiring/DisplayWiring.js` `#syncUnitSnapGroup`（JSDoc。起動時にも`syncAll()`で1回呼び出す） | PROJECT_ARCHITECTURE.md:835 |  |
| A3-2578 | 833「`DisplayState`へ足さなかった理由は1章」 | `DisplayState`へ足さなかった理由は1章「フォルダ分割の方針」を参照、という過去の判断への参照 | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:378 |  |
| A3-2579 | 834「**単位の値の定義**：`UnitSnapSettings.js`の`UNIT_SNAP_STEPS」 | 単位の値（1px・グリッド10px）の唯一の定義箇所は`UNIT_SNAP_STEPS` | 残す:2章 | `js/core/UnitSnapSettings.js` `UNIT_SNAP_STEPS` |  |  |
| A3-2580 | 834「グリッドの10pxは表示倍率で変わらない固定値」 | グリッドの10pxは表示倍率で変わらない固定値で、画面のグリッドの線の間隔の規則（`computeGridSpacing`）とは別の定義（80%未満では画面の細線は100px間隔になり一致しない）。`GridSpacingRules`はimportしない | 消す:ソース | `js/core/UnitSnapSettings.js` `UNIT_SNAP_STEPS`（JSDoc） |  |  |
| A3-2581 | 834「単位のボタンの`title`の文言は」 | 単位のボタンの`title`の文言は`UNIT_TITLE_FORMATS`が唯一の定義箇所で、数値は`unitStep`から作り単位の値を二重に書かない | 消す:ソース | `js/palette/UnitSnapGroup.js` `UNIT_TITLE_FORMATS`（JSDoc） |  |  |
| A3-2582 | 835「**ステータスバーの部品**：`index.html`の`#unit-snap-group」 | ステータスバーの`#unit-snap-group`（`#view-toggle-group`の次・表示倍率のまとまりの前）にON/OFFのボタン`#unit-snap-toggle`（🧲。`title="スナップ"`）と単位のボタン`#unit-snap-unit-toggle`が入る | 消す:ソース | `index.html` `#unit-snap-group`（コード。マークアップ） |  |  |
| A3-2583 | 835「単位のボタン`#unit-snap-unit-toggle`（押すたびに」 | 単位のボタンは押すたびに1px⇄グリッド10pxが入れ替わり、文字は今の単位の数字、`title`は`スナップの単位: 1px`／`スナップの単位: グリッド (10px)`で、起動時に`syncAll()`が付け`index.html`には書かない | 消す:ソース | `js/palette/UnitSnapGroup.js` `UNIT_TITLE_FORMATS`・`render`（JSDoc）・`js/core/UnitSnapSettings.js` `toggleUnit`（JSDoc）・`js/wiring/DisplayWiring.js` `#syncUnitSnapGroup`（JSDoc） |  |  |
| A3-2584 | 835「表示（ON/OFFの押し込み`.active`・単位のボタンの文字と`title`）と押下の通知は」 | 表示（押し込み`.active`・単位のボタンの文字と`title`）と押下の通知は`UnitSnapGroup`が持つ | 消す:ソース | `js/palette/UnitSnapGroup.js` ファイル先頭の責務定義 |  |  |
| A3-2585 | 835「押し込みは`.active`で表し、**2つとも`aria-pressed`を付けない**」 | 押し込みは`.active`で表し、2つとも`aria-pressed`を付けない（付けるとフォーカス中の`Space`がパンにならない） | 移す:JSDoc | `js/palette/UnitSnapGroup.js` `UnitSnapGroup`（クラスのJSDoc。`aria-pressed`を付けない理由として、付けるとフォーカス中のSpaceがパンにならないことを足す） | PROJECT_ARCHITECTURE.md:838・565 |  |
| A3-2586 | 835「単位のボタンは押し込みにしない」 | 単位のボタンは押し込みにしない（文字で状態を表す） | 消す:ソース | `js/palette/UnitSnapGroup.js` `UnitSnapGroup`（クラスのJSDoc） |  |  |
| A3-2587 | 835「スナップがOFFの間も単位のボタンは押せて」 | スナップがOFFの間も単位のボタンは押せて、単位だけが変わる（ONにはならない） | 消す:ソース | `js/core/UnitSnapSettings.js` `toggleUnit`（JSDoc。ON/OFFは変えない） | PROJECT_ARCHITECTURE.md:839 |  |
| A3-2588 | 835「スナップにキーは割り当てない」 | スナップにキーは割り当てない | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（コード。スナップのエントリが無い） | PROJECT_ARCHITECTURE.md:839・842 |  |
| A3-2589 | 835「幅は`.status-bar .icon-btn`の24pxで固定され」 | 単位のボタンの幅は`.status-bar .icon-btn`の24pxで固定され、文字が`1`・`10`で変わっても隣の⛶は動かない（`font-variant-numeric: tabular-nums`） | 消す:ソース | `index.html` `#unit-snap-unit-toggle`（CSSのコメント） |  |  |
| A3-2590 | 835「`Tab`は左右のパネルの隠す/出す」 | `Tab`は左右のパネルの隠す/出す | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`のコメント（Tabは左のツールバー・右のパネルの列などをまとめて隠す/出す。ボタン・フォーカスなしでは実行される） |  |  |
| A3-2591 | 836「**座標の表示**：15.のとおり」 | `#syncCursorReadout`は`resolveUnitSnapStep`の刻みで`roundPointToUnit`した値を`formatCursorReadout`へ渡す（`world === null`は「位置なし」の受け渡し） | 消す:ソース | `js/wiring/DisplayWiring.js` `#syncCursorReadout`（JSDoc） | PROJECT_ARCHITECTURE.md:826・837 |  |
| A3-2592 | 836「`StatusReadoutRules`の表示の形式は変えない」 | `StatusReadoutRules`の表示の形式は変えない、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2593 | 836「ドラッグ中・吸い付いているときは、表示」 | ドラッグ中・吸い付いているときは、表示（カーソル位置を丸めた値）と実際の点が一致しないことがある | 移す:JSDoc | `js/wiring/DisplayWiring.js` `#syncCursorReadout`（ドラッグ中・吸い付いているときは表示と実際の点が一致しないことがあることを足す） |  |  |
| A3-2594 | 837「**発注者の決定（2026-11-14。本作業の指示書の作成時に」 | 発注者の決定の見出し（日付・指示書の作成時に決めた・実装側で変えない） | 消す:経緯 |  |  |  |
| A3-2595 | 837「(1) `Ctrl`を押している間は、スナップに加えて」 | Ctrlを押している間は、スナップに加えて端点への吸い付きも働かない | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc。Ctrlの間は吸い付きを照会せず表示も消す） | PROJECT_ARCHITECTURE.md:817・832 |  |
| A3-2596 | 837「(2) ステータスバーのカーソル位置の座標は」 | カーソル位置の座標は、スナップがONの間は丸めた値を表示し、OFFの間とCtrlを押しながら動かしている間は丸めない | 消す:ソース | `js/wiring/DisplayWiring.js` `#syncCursorReadout`（JSDoc） | PROJECT_ARCHITECTURE.md:836 |  |
| A3-2597 | 837「(3) スナップの操作部品は、ON/OFFのボタン」 | スナップの操作部品はON/OFFのボタンと単位のボタン1つで、プルダウン等の入力部品は使わない | 消す:ソース | `js/palette/UnitSnapGroup.js` ファイル先頭の責務定義（2つのボタン） | PROJECT_ARCHITECTURE.md:835 |  |
| A3-2598 | 838「**Phaseの設計指針（DIR）の決定（2026-11-13」 | 設計指針（DIR）の決定の見出し（日付・発注者の決定・実装側で変えない） | 消す:経緯 |  |  |  |
| A3-2599 | 838「単位は「1px」と「グリッド（10px」 | 単位は1pxとグリッド（10pxの固定値。表示倍率で変わらない）の2つ | 消す:ソース | `js/core/UnitSnapSettings.js` `UNIT_SNAP_STEPS`・`UnitSnapUnit`（コード。値と名前） | PROJECT_ARCHITECTURE.md:834 |  |
| A3-2600 | 838「ページを開いたときはON・1px／」 | ページを開いたときはON・1px | 消す:ソース | `js/core/UnitSnapSettings.js` `UnitSnapSettings`（クラスのJSDoc） | PROJECT_ARCHITECTURE.md:817・833 |  |
| A3-2601 | 838「図形・頂点を動かすときは移動量を丸め」 | 図形・頂点を動かすときは移動量を丸め、点を打つときは座標を丸める | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） | PROJECT_ARCHITECTURE.md:821・822・823 |  |
| A3-2602 | 838「端点への吸い付きを優先する／」 | 端点への吸い付きを優先する（吸い付かなかったときだけ丸める） | 消す:ソース | `js/core/InputTracker.js` `handleClick`・`handleMouseMove`（JSDoc） | PROJECT_ARCHITECTURE.md:832 |  |
| A3-2603 | 838「`Ctrl`を押しながらのドラッグ＝スナップを一時的に無効に」 | Ctrlを押しながらのドラッグ＝スナップを一時的に無効にする | 消す:ソース | `js/core/UnitSnapRules.js` `resolveUnitSnapStep`（JSDoc）・`js/core/InputTracker.js` `#resolveMoveDelta`（JSDoc） | PROJECT_ARCHITECTURE.md:830 |  |
| A3-2604 | 838「スナップの設定は作業データに入れず」 | スナップの設定は作業データに入れず、取り消し/やり直しの対象にせず、ブラウザにも保存しない | 消す:ソース | `js/core/UnitSnapSettings.js` `UnitSnapSettings`（クラスのJSDoc） | PROJECT_ARCHITECTURE.md:817 |  |
| A3-2605 | 838「スナップのON/OFFのボタンに`aria-pressed`を付けない」 | ON/OFFのボタンに`aria-pressed`を付けない（押した直後の`Space`はパン） | 移す:JSDoc | `js/palette/UnitSnapGroup.js` `UnitSnapGroup`（クラスのJSDoc。付けない理由として押した直後のSpaceがパンになることを足す） | PROJECT_ARCHITECTURE.md:835 |  |
| A3-2606 | 838「既存の図形の座標の丸め・書き出し時の丸めは行わない」 | 既存の図形の座標の丸め・書き出し時の丸めは行わない | 移す:JSDoc | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc。丸めを当てる範囲に既存の図形・書き出し時を含まないことを足す） | PROJECT_ARCHITECTURE.md:827・842 |  |
| A3-2607 | 838「端点への吸い付きの対象は広げない」 | 端点への吸い付きの対象は広げない、という当時の決定 | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:842 |  |
| A3-2608 | 839「**本作業の指示書（REQ）で決まっていた点」 | 指示書（REQ）で決まっていた点の見出し（発注者の承認済み・実装側で変えない） | 消す:経緯 |  |  |  |
| A3-2609 | 839「丸める点は図形の作成で打つ2点」 | 丸める点は図形の作成で打つ2点で図形種別によらず、作成途中の図形は丸めた位置に表示される | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc）・`handleMouseMove`（JSDoc） | PROJECT_ARCHITECTURE.md:821 |  |
| A3-2610 | 839「`Ctrl`を見る時点（描き始め＝その`click`」 | Ctrlを見る時点（描き始め＝その`click`、描いている途中＝その`mousemove`、ドラッグ＝追従のたびのイベント。キーの購読は足さない） | 消す:ソース | `js/core/InputTracker.js` `handleClick`・`handleMouseMove`・`#applyLeftDragUpdate`（JSDoc） | PROJECT_ARCHITECTURE.md:830 |  |
| A3-2611 | 839「移動は「`Shift`の方向の限定 → 丸め」の順で」 | 移動は「Shiftの方向の限定 → 丸め」の順で、45°では両軸が同じ量 | 消す:ソース | `js/core/InputTracker.js` `#resolveMoveDelta`（JSDoc） | PROJECT_ARCHITECTURE.md:828 |  |
| A3-2612 | 839「頂点のハンドルは「ドラッグを始めた時点のハンドルの位置＋丸めた移動量」」 | 頂点のハンドルは「ドラッグを始めた時点のハンドルの位置＋丸めた移動量」 | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate`（JSDoc） | PROJECT_ARCHITECTURE.md:823 |  |
| A3-2613 | 839「ハンドルの位置は図形クラスの共通メソッド（16番目）」 | ハンドルの位置は図形クラスの共通メソッド（16番目）で求める | 消す:ソース | `js/shapes/Line.js` `Line.getHandlePosition`（JSDoc） | PROJECT_ARCHITECTURE.md:829 |  |
| A3-2614 | 839「単位のボタンはスナップがOFFの間も押せて」 | 単位のボタンはスナップがOFFの間も押せて単位だけが変わる | 消す:ソース | `js/core/UnitSnapSettings.js` `toggleUnit`（JSDoc） | PROJECT_ARCHITECTURE.md:835 |  |
| A3-2615 | 839「スナップの設定はキャンバスを切り替えても保つ」 | スナップの設定はキャンバスを切り替えても保つ（ページを開き直すと初期値） | 消す:ソース | `js/main.js`（「// 3.3. UnitSnapSettings」のコメント） | PROJECT_ARCHITECTURE.md:833 |  |
| A3-2616 | 839「曲線の作成時の制御点（中点）は丸めない」 | 曲線の作成時の制御点（中点）は丸めない（当時の今の曲線の話。Phase 09-01aで曲線のパスを作るようになった） | 消す:経緯 |  |  |  |
| A3-2617 | 839「スナップにキーは割り当てない／定規」 | スナップにキーは割り当てない | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（コード。スナップのエントリが無い） | PROJECT_ARCHITECTURE.md:835 |  |
| A3-2618 | 839「定規のカーソル位置の印は丸めない」 | 定規のカーソル位置の印は丸めない | 消す:ソース | `js/wiring/DisplayWiring.js` `#syncCursorReadout`（JSDoc） | PROJECT_ARCHITECTURE.md:827 |  |
| A3-2619 | 839「`main.js`の配線ブロックの切り出しは行わない」 | `main.js`の配線ブロックの切り出しは行わない（当時の制約。今は`wiring/`へ切り出したものがある） | 消す:経緯 |  |  |  |
| A3-2620 | 840「**注意**：(a) トラックパッドのピンチは」 | トラックパッドのピンチは`ctrlKey`が真の`wheel`として届くため、ドラッグ中のピンチの直後の追従のし直しだけ丸められない位置・端点へ吸い付かない状態になり、次の`mousemove`で戻る（許容） | 移す:JSDoc | `js/core/InputTracker.js` `#applyLeftDragUpdate`（ピンチは`ctrlKey`が真の`wheel`で届き、追従のし直しだけ丸め・吸い付きが働かず次の`mousemove`で戻ることを足す） |  |  |
| A3-2621 | 840「(b) 描き終え・離したときは直前の照会結果」 | 描き終え・離したときは直前の照会結果で決まる | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc。描き終えの端点は直前の`mousemove`で照会した`#drawEndSnap`） | PROJECT_ARCHITECTURE.md:832 |  |
| A3-2622 | 840「(c) `Ctrl`を押した・離しただけでは」 | Ctrlを押した・離しただけでは作成途中の図形・ドラッグ中の図形・座標の表示は切り替わらない | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc。キーの購読なし） | PROJECT_ARCHITECTURE.md:830 |  |
| A3-2623 | 840「(d) `cursorTracker.onChange`は`Ctrl`の状態だけが」 | `cursorTracker.onChange`はCtrlの状態だけが変わったときも通知する | 消す:ソース | `js/core/CanvasCursorTracker.js` `CanvasCursorTracker`（クラスのJSDoc。通知は位置も Ctrl の状態も前と同じなら行わない） |  |  |
| A3-2624 | 841「**確認の状況**：実際のマウス・キーでの操作は」 | テストプレイと合成イベントでの確認の記録（ステータスバーのボタンの位置・幅の測定値を含む） | 消す:経緯 |  |  |  |
| A3-2625 | 842「**やらないこと**：スナップの設定の保存」 | やらないこと：スナップの設定の保存・履歴の対象化・キャンバスごとの設定 | 消す:ソース | `js/core/UnitSnapSettings.js` `UnitSnapSettings`（クラスのJSDoc） | PROJECT_ARCHITECTURE.md:817・838 |  |
| A3-2626 | 842「1px・グリッド10px以外の単位・単位の数値の入力欄」 | やらないこと：1px・グリッド10px以外の単位・単位の数値の入力欄・画面のグリッドの線の間隔に合わせる単位 | 消す:ソース | `js/core/UnitSnapSettings.js` `UNIT_SNAP_STEPS`（JSDoc。画面のグリッドの線の間隔の規則とは別の定義） | PROJECT_ARCHITECTURE.md:834 |  |
| A3-2627 | 842「スナップのキー、`Ctrl`以外の修飾キー」 | やらないこと：スナップのキー | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（コード。スナップのエントリが無い） | PROJECT_ARCHITECTURE.md:835 |  |
| A3-2628 | 842「`Ctrl`以外の修飾キーでの一時無効」 | やらないこと：Ctrl以外の修飾キーでの一時無効・キーの購読による即時の反映 | 消す:ソース | `js/core/InputTracker.js` `hasCtrlModifier`（JSDoc。Ctrlだけを読む）・`InputTracker`（クラスのJSDoc。キーの購読なし） | PROJECT_ARCHITECTURE.md:830 |  |
| A3-2629 | 842「丸めた位置を示す表示・定規の印を」 | やらないこと：丸めた位置を示す表示・定規の印を丸めた位置へ動かすこと | 消す:ソース | `js/wiring/DisplayWiring.js` `#syncCursorReadout`（JSDoc。定規の印は丸めないカーソル位置のまま） | PROJECT_ARCHITECTURE.md:827 |  |
| A3-2630 | 842「既存の図形・読み込み・出力・貼り付けのずらし量の丸め」 | やらないこと：既存の図形・読み込み・出力・貼り付けのずらし量の丸め | 移す:JSDoc | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc。丸めを当てる範囲に既存の図形・読み込み・出力・貼り付けを含まないことを足す） | PROJECT_ARCHITECTURE.md:827・838 |  |
| A3-2631 | 842「曲線の作成時の制御点の丸め。結合する吸い付きの対象」 | やらないこと：曲線の作成時の制御点の丸め（曲線のツールは作成時に`curve`を作らない） | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:821 |  |
| A3-2632 | 842「結合する吸い付きの対象は広げていない」 | 結合する吸い付きの対象は広げていない・Phase 12-03は別の種類の吸い付くだけを足した、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2633 | 843「18. **頂点の選択（ツールの分割・頂点のハンドルの表示と操作）」 | 節の見出しと、関係するモジュール・フォルダの並び | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（コード。import・呼び出しの並び） |  |  |
| A3-2634 | 843「図形を選ぶ「選択（`V`）」と、図形の頂点を選ぶ「頂点の選択（`A`）」を分ける」 | 図形を選ぶ「選択（V）」と、図形の頂点を選ぶ「頂点の選択（A）」を分ける | 消す:ソース | `js/core/InputModes.js` `OperationMode`（JSDoc。SELECT・VERTEXの説明） |  |  |
| A3-2635 | 843「Phase 08-02a＝前半：ツールの骨組み」 | 頂点の選択がPhase 08-02a（前半）・Phase 08-02b（後半）に分かれて作られた、という経緯 | 消す:経緯 |  |  |  |
| A3-2636 | 844「**ツール・操作モードの一覧**：操作モード`OperationMode」 | 操作モードは`SELECT`・`VERTEX`・`CREATE`・`PAN`の4つ | 消す:ソース | `js/core/InputModes.js` `OperationMode`（コード。値の定義） |  |  |
| A3-2637 | 844「`VERTEX: 'vertex'`を1つ足した」 | `OperationMode`に`VERTEX`を1つ足した、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2638 | 844「ツールの識別子は操作モードの値と同じ`'vertex'`」 | 頂点の選択のツールの識別子は操作モードの値と同じ`'vertex'` | 消す:ソース | `js/core/ToolRules.js` `TOOL_IDS`（JSDoc。識別子の約束） |  |  |
| A3-2639 | 844「（`ToolRules`に新しい定数を足さない）」 | `ToolRules`に新しい定数を足さない、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2640 | 844「`TOOL_IDS`の並び＝左のツールバーのボタンの並び」 | `TOOL_IDS`の並び＝左のツールバーのボタンの並び＝`[select, vertex, pan, eyedropper, ...SHAPE_TYPES]`（`#tool-select`の次が`#tool-vertex`） | 消す:ソース | `js/core/ToolRules.js` `TOOL_IDS`（JSDoc・コード） |  |  |
| A3-2641 | 844「スポイトは3番目から4番目になった」 | スポイトは3番目から4番目になった、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2642 | 844「ボタンもキーも`main.js`の`applyMode(OperationMode.VERTEX)」 | ボタンもキーも`main.js`の`applyMode(OperationMode.VERTEX)`を呼ぶ（同一経路） | 消す:ソース | `js/main.js` `applyMode`（JSDoc。ボタン・キーV・A・P・Hからの経路） |  |  |
| A3-2643 | 844「`ensureSelectMode`は今のまま」 | `ensureSelectMode`は今のまま、という過去との比較 | 消す:経緯 |  |  |  |
| A3-2644 | 844「（全選択・貼り付け・選択の反転・スポイトの開始は」 | 全選択・貼り付け・選択の反転・スポイトの開始は、頂点の選択モードからでも選択モードへ切り替わる | 消す:ソース | `js/main.js` `ensureSelectMode`（JSDoc） |  |  |
| A3-2645 | 844「`InputTracker.setMode`は切り替えのたびに無条件で」 | `setMode`は切り替えのたびに無条件で選択集合をクリアするため、`V`⇄`A`の切り替えで選択は解除される | 消す:ソース | `js/core/InputTracker.js` `setMode`（JSDoc。(3)選択集合・ホバー状態の無条件クリア） |  |  |
| A3-2646 | 844「（`setMode`の既存のふるまい）」 | `setMode`の既存のふるまい、という過去との比較 | 消す:経緯 |  |  |  |
| A3-2647 | 845「**選択（`V`）の変更**：ハンドルを描かず」 | 選択（V）では図形ごとのハンドルを描かず、当たりにも含めない（`includeHandles`が偽） | 消す:ソース | `js/core/InputTracker.js` `#classifyPoint`（JSDoc。ハンドルを当たりに含めるのは頂点の選択のモードだけ）・`js/main.js` `renderCurrentState`（JSDoc。頂点のハンドルは頂点の選択のモードのときだけ） | PROJECT_ARCHITECTURE.md:860 |  |
| A3-2648 | 845「（当時は`CanvasManager.render`の`showHandles`が偽。後に消した）」 | 当時は`showHandles`が偽で後に消した、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2649 | 845「図形の移動は本体のドラッグ」 | 図形の移動は本体のドラッグ | 消す:ソース | `js/core/InputModes.js` `OperationMode`（JSDoc。SELECTは本体ドラッグ）・`InputState`（JSDoc。MOVING_SELECTION） |  |  |
| A3-2650 | 845「この結果、選択モードでは図形の外枠のハンドルのドラッグ」 | 選択モードでは図形ごとのハンドルを動かす操作は無く、頂点を動かすのは頂点の選択モード | 消す:ソース | `js/core/InputModes.js` `OperationMode`（JSDoc。SELECT・VERTEXの説明） |  |  |
| A3-2651 | 845「ができなくなった（意図した変更。頂点を動かすのは頂点の選択モード）」 | 選択モードで図形のハンドルのドラッグができなくなったのは意図した変更、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2652 | 845「`PressActionRules`・`CursorShapeRules`の選択モードの判定表そのものは」 | 判定表そのものは変えていない・ハンドルの枝が通らなくなっただけ・その枝はInterruptで消した、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2653 | 845「Phase 10-01で選択（`V`）に出る」 | 外枠のハンドルがPhase 10-01で加わった、という出どころ | 消す:経緯 |  |  |  |
| A3-2654 | 845「図形ごとのハンドルとは別のもの（拡大縮小用」 | 選択（V）に出る外枠のハンドルは、図形ごとのハンドルとは別のもの（拡大縮小用） | 消す:ソース | `js/core/ScaleHandleRules.js` ファイル先頭の責務定義 | PROJECT_ARCHITECTURE.md:860 |  |
| A3-2655 | 846「**頂点の選択モード（`A`）の操作**：頂点のハンドルは」 | 頂点のハンドルは選択集合の図形のうち変えられるものだけ描き、当てる | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc。`getEditableShapes()`のうち選択中の図形）・`js/core/VertexHandleRules.js` `collectVertexHandles`（JSDoc） | PROJECT_ARCHITECTURE.md:865 |  |
| A3-2656 | 846「頂点のハンドルとは、図形が`getVertexHandleNames()」 | 頂点のハンドルとは`getVertexHandleNames()`が返す名前のハンドル（`Line`＝`start`・`end`、`Curve`＝`start`・`control`・`end`、`Rect`＝4隅、`Path`＝`vertex-<i>`すべて、`Ellipse`＝なし） | 消す:ソース | `js/shapes/Line.js` `Line.getVertexHandleNames`・`js/shapes/Ellipse.js` `Ellipse.getVertexHandleNames`（JSDoc。ほか3クラスも同じ） | PROJECT_ARCHITECTURE.md:860・863 |  |
| A3-2657 | 846「ハンドルが出ない**。発注者の決定」 | 円・弧にはハンドルが出ないのは発注者の決定、という出どころ | 消す:経緯 |  |  |  |
| A3-2658 | 847「クリック（Phase 08-02bで`Ctrl`の約束を足した」 | クリックのCtrlの約束がPhase 08-02bで足された、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2659 | 847「`Ctrl`は`⌘`を含み、見るのは`click`イベント」 | Ctrlは⌘を含み、見るのは`click`イベント | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc。Ctrlはclickイベント＝確定の時点で読む）・`hasCtrlModifier`（JSDoc） |  |  |
| A3-2660 | 847「頂点のハンドル → `SelectionRules.resolveVertexClickSelection」 | 頂点のハンドルのクリックは`resolveVertexClickSelection`の結果を`#applyVertexSelectionChange`で反映し、図形の選択は変えない。Ctrlなし＝その頂点だけの単一選択、Ctrlあり＝未選択なら末尾へ追加・選択中なら外す | 消す:ソース | `js/core/SelectionRules.js` `resolveVertexClickSelection`（JSDoc）・`js/core/InputTracker.js` `handleClick`（JSDoc） |  |  |
| A3-2661 | 847「頂点でなく`Ctrl`あり → `resolveUserClickSelection」 | 頂点でなくCtrlありは`resolveUserClickSelection(選択集合, bodyId, true)`の結果を反映する（本体＝図形の選択へ追加・解除、頂点の選択は空にしない、空白＝何もしない） | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc） |  |  |
| A3-2662 | 847「頂点でなく`Ctrl`なし → `clearSelectedVertices()」 | 頂点でなくCtrlなしは`clearSelectedVertices()`の後に`resolveUserClickSelection(…, false)`の結果を反映する（本体＝その図形だけを選ぶ、空白＝選択の有無によらず全解除、結果が空なら描き込む先も無し） | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc） |  |  |
| A3-2663 | 847「全解除。Phase 11-03。結果が空なら」 | 空白の全解除と描き込む先がPhase 11-03で決まった、という出どころ | 消す:経緯 |  |  |  |
| A3-2664 | 847「**`Ctrl`＋選ばれている頂点を押して閾値以内で離すと」 | Ctrl＋選ばれている頂点を押して閾値以内で離すと、その頂点は選択から外れる（押下の判定表がCtrlによらずドラッグを始めるため）。不整合に見えても直さず、ガード処理を足さない。閾値を超えて動かした場合は移動し、直後の`click`は抑止される | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc。Ctrlで押して閾値以内で離すと選択から外れる。ガード処理を足さない） |  |  |
| A3-2665 | 847「REQどおりの正しいふるまい」 | 選択から外れるふるまいがREQどおりである、という出どころ | 消す:経緯 |  |  |  |
| A3-2666 | 848「押下（Phase 08-02bで判定表を広げた。」 | 押下の判定表がPhase 08-02bで広げられた、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2667 | 848「**判定表の正本は`core/PressActionRules.resolveVertexPressAction」 | 判定表の正本は`resolveVertexPressAction(hit, isVertexSelected, additive)`で、①選ばれている頂点＝選んでいる頂点すべてのドラッグ、②選ばれていないCtrlなし＝その頂点だけ選び直してドラッグ、③選ばれていないCtrlあり＝`null`、④頂点でない（本体・空白）＝範囲選択（図形は動かない）の順に判定する | 消す:ソース | `js/core/PressActionRules.js` `resolveVertexPressAction`（JSDoc） |  |  |
| A3-2668 | 848「ドラッグは既存の`DRAGGING_HANDLE`、範囲選択は既存の」 | ドラッグは`DRAGGING_HANDLE`、範囲選択は`MARQUEE_SELECTING`で動く | 消す:ソース | `js/core/InputModes.js` `InputState`（JSDoc。DRAGGING_HANDLE・MARQUEE_SELECTING） |  |  |
| A3-2669 | 848「新しい入力状態は足していない」 | 新しい入力状態は足していない、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2670 | 848「頂点の移動は既存の`#beginLeftDrag」 | 頂点の移動は`#beginLeftDrag`・`#applyLeftDragUpdate`・`#finishLeftDrag`の経路に載り、スナップ・Ctrlでの一時無効・取り消し1件・閾値以内で離したときのクリック扱いが効く | 消す:ソース | `js/core/InputTracker.js` `#beginLeftDrag`・`#applyLeftDragUpdate`（JSDoc） | PROJECT_ARCHITECTURE.md:849 |  |
| A3-2671 | 849「まとめ移動（Phase 08-02b）」 | まとめ移動がPhase 08-02bで足された、という出どころ | 消す:経緯 |  |  |  |
| A3-2672 | 849「押した頂点が**アンカー**」 | 押した頂点がアンカー（スナップの丸めの基準）。`#beginLeftDrag`が押下時に1回だけ動かす頂点の位置と頂点インデックスを`#vertexDragOrigins`へ記憶し、追従でアンカーの行き先を求め、ほかの頂点にはアンカーの移動量を足して`updateVertices`へ1回で渡す（通知1回・取り消し1件）。アンカー自身には行き先そのものを渡す | 消す:ソース | `js/core/InputTracker.js` `#beginLeftDrag`・`#applyLeftDragUpdate`（JSDoc） |  |  |
| A3-2673 | 849「頂点を1つだけ選んだときの結果は前半と完全に同じ」 | 頂点を1つだけ選んだときの結果は前半と完全に同じ、という過去との比較 | 消す:経緯 |  |  |  |
| A3-2674 | 849「**結合する吸い付きは動かす点が1つで端点のハンドルのときだけ働く**」 | 結合する吸い付きは動かす点が1つで端点のハンドルのときだけ働く（2つ以上では働かない。スナップの丸めは働く） | 消す:ソース | `js/core/InputTracker.js` `#beginLeftDrag`・`#applyLeftDragUpdate`（JSDoc） | PROJECT_ARCHITECTURE.md:860・861 |  |
| A3-2675 | 849「Phase 08-02bの発注者の決定）」 | 結合する吸い付きの制限がPhase 08-02bの発注者の決定、という出どころ | 消す:経緯 |  |  |  |
| A3-2676 | 849「**吸い付くだけ（Phase 12-03）は点の数によらず」 | 吸い付くだけは点の数によらず押した点（アンカー）について働き（結合しない）、ほかの選んだ点はアンカーの移動量だけ動く | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate`（JSDoc）・`InputTracker`（クラスのJSDoc） | PROJECT_ARCHITECTURE.md:860・861 |  |
| A3-2677 | 849「（Phase 12-03）は点の数によらず」 | 吸い付くだけがPhase 12-03で足された、という出どころ | 消す:経緯 |  |  |  |
| A3-2678 | 849「（発注者の決定、2026-11-27）」 | 吸い付くだけの扱いが2026-11-27の発注者の決定、という出どころ | 消す:経緯 |  |  |  |
| A3-2679 | 849「座標の組み立ては`core/VertexDragRules.buildVertexDragUpdates」 | 座標の組み立ては`buildVertexDragUpdates`で、アンカーには行き先をそのまま渡す | 消す:ソース | `js/core/VertexDragRules.js` `buildVertexDragUpdates`（JSDoc） |  |  |
| A3-2680 | 849「`#applyLeftDragUpdate`から切り出した規則」 | `#applyLeftDragUpdate`から切り出した規則、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2681 | 850「範囲選択（Phase 08-02b）」 | 範囲選択がPhase 08-02bで足された、という出どころ | 消す:経緯 |  |  |  |
| A3-2682 | 850「空白からでも図形の本体の上からでも始められる」 | 範囲選択は空白からでも図形の本体の上からでも始められ、確定では図形の選択を変えず、選択集合の図形のうち変えられるものの頂点だけを`collectVertexHandlesInRect`で集め、`resolveVertexMarqueeSelection`の結果（Ctrlなし＝置き換え、Ctrlあり＝追加）を反映する。円・弧・選択集合に無い図形・変えられない図形の頂点は対象外 | 消す:ソース | `js/core/InputTracker.js` `#commitMarquee`（JSDoc）・`js/core/VertexHandleRules.js` `collectVertexHandlesInRect`（JSDoc）・`js/core/SelectionRules.js` `resolveVertexMarqueeSelection`（JSDoc）・`js/core/PressActionRules.js` `resolveVertexPressAction`（JSDoc） | PROJECT_ARCHITECTURE.md:860 |  |
| A3-2683 | 851「`Esc`（`cancelDraftOrClearSelection`）：」 | `Esc`は`cancelDraftOrClearSelection`で、頂点の選択が1つ以上あれば頂点の選択だけを解除し（図形の選択・頂点の表示は残す）、なければ図形の選択を解除する（選択モード・頂点の選択モードで共通）。選択も描き込む先も無ければ偽を返し`preventDefault()`しない | 消す:ソース | `js/core/InputTracker.js` `cancelDraftOrClearSelection`（JSDoc。(3)(4)）・`js/core/VectorModel.js` `setSelectionByUser`（JSDoc。何も変わらないときだけ偽） | PROJECT_ARCHITECTURE.md:860 |  |
| A3-2684 | 851「作成中・ドラッグ中の扱いは今のまま」 | 作成中・ドラッグ中の扱いは今のまま、という過去との比較 | 消す:経緯 |  |  |  |
| A3-2685 | 851「Phase 11-03：`model.setSelectionByUser([])`」 | `Esc`の図形の選択の解除と描き込む先がPhase 11-03・Phase 11-04aで決まった、という出どころ | 消す:経緯 |  |  |  |
| A3-2686 | 851「（Phase 11-04aで、選んでいるフォルダも無いときだけ偽。」 | 選んでいるフォルダも無いときだけ偽を返し、空のフォルダだけを選んでいるときの`Esc`でも外れる | 消す:ソース | `js/core/VectorModel.js` `setSelectionByUser`（JSDoc。図形の選択・フォルダの選択が今も結果も空で描き込む先も無いときだけ`false`） |  |  |
| A3-2687 | 851「頂点を選んでいるときは1回目で頂点の選択だけが外れ」 | 頂点を選んでいるときは1回目の`Esc`で頂点の選択だけが外れ、2回目で図形の選択と描き込む先が外れる | 消す:ソース | `js/core/InputTracker.js` `cancelDraftOrClearSelection`（JSDoc。(3)(4)） | PROJECT_ARCHITECTURE.md:860 |  |
| A3-2688 | 852「`Delete`・`Backspace`・メニューの「削除」：**選んでいる点を消す**」 | 頂点の選択モードでは`Delete`・`Backspace`・メニューの「削除」は選んでいる点を消し、入口の振り分けは`InputTracker.deleteSelectionOrVertices()`、点の削除は`PathVertexEditor` | 消す:ソース | `js/core/InputTracker.js` `deleteSelectionOrVertices`（JSDoc）・`js/edit/PathVertexEditor.js` ファイル先頭の責務定義 | PROJECT_ARCHITECTURE.md:860 |  |
| A3-2689 | 852「（Phase 12-01。以前は`deleteSelection`が」 | 選んでいる点を消すようになったのがPhase 12-01（2026-11-26）で、以前は何もしなかった、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2690 | 852「点を1つも選んでいなければ何も起きず」 | 点を1つも選んでいなければ何も起きず、メニューの「削除」も押せない見た目になる | 消す:ソース | `js/core/InputTracker.js` `canDeleteSelectionOrVertices`（JSDoc）・`deleteSelectionOrVertices`（JSDoc） |  |  |
| A3-2691 | 852「コピー・複製・結合・重なり順・スタイルの変更は」 | コピー・複製・結合・重なり順・スタイルの変更は、選択集合に対して働くため頂点の選択モードでも働く | 保留 | 複数の操作（クリップボード・結合・重なり順・スタイル）にまたがる帰結で、守る側の関数を1つに決められない。設計側で置き場を決める |  |  |
| A3-2692 | 852「切り取り（`Ctrl`+`X`）は今までどおり何もしない」 | 切り取りは今までどおり何もしない、という過去との比較 | 消す:経緯 |  |  |  |
| A3-2693 | 852「（切り取りが呼ぶ`deleteSelection()`は変えておらず」 | 切り取りが呼ぶ`deleteSelection()`は頂点の選択では受理されず、切り取りは頂点の選択モードで何もしない | 消す:ソース | `js/core/InputTracker.js` `deleteSelection`（JSDoc。頂点の選択では今までどおり何もしない） |  |  |
| A3-2694 | 853「「分割」・「区間を消す」（Phase 12-02。」 | 分割・区間を消すがPhase 12-02で足された、という出どころ | 消す:経緯 |  |  |  |
| A3-2695 | 853「頂点の選択（`A`）で選んでいる点を使い」 | 「分割」は選んだ切れる点で線を切り分け、「区間を消す」は両端の点を選んだ区間を消す。押せる・押せないは頂点の選択の内容から求め、選択（V）では頂点の選択が空のため押せない | 消す:ソース | `js/edit/PathSplitEditor.js` ファイル先頭の責務定義（`resolveSplitAvailability`を使う押せるかの照会） | PROJECT_ARCHITECTURE.md:860 |  |
| A3-2696 | 854「ホバー・カーソル：ホバーの強調（`drawHover`）」 | ホバーの強調は選択モードと同じで、図形の線の上で強調する（当たり分類の`bodyId`で決まる） | 消す:ソース | `js/core/InputTracker.js` `handleMouseMove`（JSDoc。ホバー更新はbodyIdがあればModelへホバー登録） | PROJECT_ARCHITECTURE.md:860 |  |
| A3-2697 | 854「カーソルの形は、頂点の上は`'move'`」 | カーソルの形は、頂点の上は`'move'`・図形の本体の上は`'pointer'`（選択中かで変えない）・空白は`'default'`・ハンドルのドラッグ中は`'move'`。範囲選択中は矢印のまま。ツールごとにカーソルの形を変えない | 消す:ソース | `js/core/CursorShapeRules.js` `resolveCursorShape`（JSDoc。(2a)(5)） | PROJECT_ARCHITECTURE.md:860 |  |
| A3-2698 | 854「パン中・`Space`押下中の優先は変えない」 | パン中・`Space`押下中の優先は変えない、という過去との比較 | 消す:経緯 |  |  |  |
| A3-2699 | 855「**モジュールの分担**：頂点の選択の状態は`VectorModel」 | 頂点の選択の状態は`VectorModel`が持つ（`setSelectedVertices`・`clearSelectedVertices`・`getSelectedVertices`・`isVertexSelected`） | 消す:ソース | `js/core/VectorModel.js` `setSelectedVertices`・`clearSelectedVertices`・`getSelectedVertices`・`isVertexSelected`（JSDoc）・ファイル先頭の責務定義 | PROJECT_ARCHITECTURE.md:865 |  |
| A3-2700 | 855「複数の頂点の座標のまとめ更新は`VectorModel.updateVertices」 | 複数の頂点の座標のまとめ更新は`VectorModel.updateVertices`（通知1回。`updateVertex`はこれへ委譲する） | 消す:ソース | `js/core/VectorModel.js` `updateVertices`・`updateVertex`（JSDoc） |  |  |
| A3-2701 | 855「頂点の選択の変更の規則は`SelectionRules`の2つの関数」 | 頂点の選択の変更の規則は`SelectionRules`の2つの関数（頂点の同一性は図形のidとハンドル名の両方の一致）、押下の判定表は`PressActionRules.resolveVertexPressAction` | 消す:ソース | `js/core/SelectionRules.js` `resolveVertexClickSelection`・`resolveVertexMarqueeSelection`・`isSameVertex`（JSDoc）・`js/core/PressActionRules.js` `resolveVertexPressAction`（JSDoc） |  |  |
| A3-2702 | 855「頂点のハンドルの一覧の組み立て・「頂点のハンドルか」の照会」 | 頂点のハンドルの一覧・「頂点のハンドルか」の照会・矩形に入る頂点の収集・頂点の範囲は`VertexHandleRules`（状態なし。図形種別の分岐を持たず共通メソッドを呼ぶだけ） | 消す:ソース | `js/core/VertexHandleRules.js` ファイル先頭の責務定義・`collectVertexHandles`・`isVertexHandle`・`collectVertexHandlesInRect`・`computeVertexHandlesBounds`（JSDoc） |  |  |
| A3-2703 | 855「（Phase 08-04。20.）」 | `computeVertexHandlesBounds`がPhase 08-04で足された、という出どころ | 消す:経緯 |  |  |  |
| A3-2704 | 855「`InputTracker`は`#classifyPoint`の結果」 | `InputTracker`は`#classifyPoint`の結果をそのまま、クリック・押下・ホバー・カーソルで共用する | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc。当たり分類はホバー・押下・クリック・カーソル形状の判定で共用する） |  |  |
| A3-2705 | 855「`main.js`の`renderCurrentState`は」 | `renderCurrentState`は`collectVertexHandles(…)`の結果を`CanvasManager.render`の`vertexHandles`として渡すだけで、判定・計算を持たない | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc） |  |  |
| A3-2706 | 855「`CanvasManager`は位置と選ばれているかを引数で」 | `CanvasManager`は位置と選ばれているかを引数で受け取って描くだけ（状態・図形種別を知らない） | 消す:ソース | `js/core/CanvasManager.js` `#drawVertexHandles`（JSDoc。描くハンドルを引数で受ける） |  |  |
| A3-2707 | 855「再描画は既存の`model.onChange`の経路のみ」 | 再描画は既存の`model.onChange`の経路のみ（機能専用の経路を足さない） | 消す:ソース | `js/main.js` `renderCurrentState`（コード。`model.onChange`の購読） |  |  |
| A3-2708 | 855「Phase 08-02bでは`js/main.js`・`CanvasManager`」 | Phase 08-02bでは`main.js`・`CanvasManager`・`CursorShapeRules`を変更していない、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2709 | 855「Phase 12-01で点の追加・削除（`core/VertexEditRules`」 | Phase 12-01で点の追加・削除のファイルを足した、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2710 | 856「**頂点のハンドルの表示**：`CanvasManager.render`の描画順」 | 頂点のハンドルの描画順は、見えている図形の描画の後・作成中の図形の前 | 消す:ソース | `js/core/CanvasManager.js` `render`（JSDoc。描画順(2)） |  |  |
| A3-2711 | 856「（以前の`drawHandles`の段と同じ位置）」 | 以前の`drawHandles`の段と同じ位置、という過去との比較 | 消す:経緯 |  |  |  |
| A3-2712 | 856「選ばれていない頂点は画面上8pxの白い四角」 | 選ばれていない頂点は画面上8pxの白い四角・青い枠`#4a90e2`・線幅1.5px、選ばれている頂点は塗りを青にして見分ける。大きさ・線幅は`÷ view.scale`で画面上一定。定数は`CanvasManager`内 | 消す:ソース | `js/core/CanvasManager.js` `VERTEX_HANDLE_SIZE`・`VERTEX_HANDLE_LINE_WIDTH`・`VERTEX_HANDLE_FILL_COLOR`・`VERTEX_HANDLE_SELECTED_FILL_COLOR`・`VERTEX_HANDLE_STROKE_COLOR`・`#drawVertexHandles`（JSDoc・コード） |  |  |
| A3-2713 | 857「**使われないハンドルの処理の整理（Interrupt `261123_1213`」 | 使われないハンドルの処理の整理の見出し（Interruptで決着） | 消す:経緯 |  |  |  |
| A3-2714 | 857「どこからも呼ばれなかった各図形の`drawHandles」 | どこからも呼ばれなかった各図形の`drawHandles`・`showHandles`ほかを消した、という変更の記録（共通メソッド契約は19→18） | 消す:経緯 |  |  |  |
| A3-2715 | 857「外枠のハンドルは`ScaleHandleRules`が位置を求め」 | 外枠のハンドルは`ScaleHandleRules`が位置を求め`CanvasManager.render`の`scaleFrame`で描き、頂点のハンドルは`VertexHandleRules`・`vertexHandles`で扱う | 消す:ソース | `js/core/ScaleHandleRules.js` ファイル先頭の責務定義・`js/core/CanvasManager.js` `render`（JSDoc。(2)(2-2)） | PROJECT_ARCHITECTURE.md:845 |  |
| A3-2716 | 857「残したのは`includeHandles`・`hitTestHandle`」 | `includeHandles`・`hitTestHandle`・`getHandlePosition`・`getVertexHandleNames`・`getVertexIndexForHandle`の契約と`InputState.DRAGGING_HANDLE`（頂点のドラッグが使う）が今もある | 消す:ソース | `js/shapes/Line.js` `Line`（クラスのJSDoc。共通メソッド契約）・`js/core/InputModes.js` `InputState`（JSDoc。DRAGGING_HANDLE）・`js/core/PointHitRules.js` `classifyPointHit`（JSDoc。includeHandles） |  |  |
| A3-2717 | 858「**履歴・保存**：頂点の選択は履歴・作業データ・書き出しの対象外」 | 頂点の選択は履歴・作業データ・書き出しの対象外 | 消す:ソース | `js/core/VectorModel.js` 頂点の選択のフィールドのコメント（表示専用で保存しない） |  |  |
| A3-2718 | 858「（Phase 08-02a・08-02bでは`io/DocumentSerializer」 | Phase 08-02a・08-02bでは保存まわりのファイルを変更せず、版も当時の2のまま、頂点の選択の状態の形・選択（V）のふるまいは変えていない、という変更の記録 | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:817 |  |
| A3-2719 | 858「取り消し・やり直しで図形の選択を戻す条件」 | 取り消し・やり直しで図形の選択を戻す条件（`shouldRestoreSelection`）は選択モード・頂点の選択モードのとき | 消す:ソース | `js/main.js`（`shouldRestoreSelection`の実体のコメント） |  |  |
| A3-2720 | 858「頂点の選択は、取り消し・やり直し・削除・キャンバスの切り替え」 | 頂点の選択は、取り消し・やり直し・削除・キャンバスの切り替え・結合・端点への吸い付きの確定・貼り付け・複製・`?dev`の復元・`setMode`で、選択集合から図形が消えたときに`VectorModel`が落とす | 消す:ソース | `js/core/VectorModel.js` `#pruneSelectedVertices`・`setSelection`・`setSelectionByUser`・`deleteShapes`・`replaceShapesKeepingIds`（JSDoc） | PROJECT_ARCHITECTURE.md:865 |  |
| A3-2721 | 859「**ツールのアイコン**：選択・頂点の選択のボタンのアイコンは」 | 選択・頂点の選択のボタンのアイコンは、スプライトJS（`asset/sprite/`）を`ToolIconWiring.drawToolIcons()`が起動時に1回だけ`<canvas>`へ描く（`main.js`が`ToolPalette`の生成の直後に呼ぶ） | 消す:ソース | `js/wiring/ToolIconWiring.js` ファイル先頭の責務定義・`drawToolIcons`（JSDoc）・`js/main.js`（コード。`drawToolIcons()`の呼び出し位置） |  |  |
| A3-2722 | 859「黒い矢印＝選択、白い矢印＝頂点の選択」 | アイコンの絵は黒い矢印＝選択、白い矢印＝頂点の選択（Photoshopと同じ色の約束） | 移す:JSDoc | `js/wiring/ToolIconWiring.js` `drawToolIcons`（黒い矢印＝選択・白い矢印＝頂点の選択の色の約束を足す。スプライトの色は監査で`asset/sprite/select-arrow.js`（fillColor `#000000`）・`vertex-arrow.js`（`#ffffff`）と合うことを確かめた） |  |  |
| A3-2723 | 859「外枠を余白の内側へ収める計算は」 | 外枠を余白の内側へ収める計算は`SpriteFitRules.computeSpriteFitTransform`（`ToolIconWiring`だけが使う） | 消す:ソース | `js/core/SpriteFitRules.js` `computeSpriteFitTransform`（JSDoc）・`js/wiring/ToolIconWiring.js` ファイル先頭の責務定義 |  |  |
| A3-2724 | 859「他のボタンのアイコンは今までの文字のまま」 | 他のボタンのアイコンは今までの文字のまま、という過去との比較 | 消す:経緯 |  |  |  |
| A3-2725 | 860「**発注者の決定（2026-11-16。実装側の判断で」 | 発注者の決定の見出し（日付・実装側で変えない） | 消す:経緯 |  |  |  |
| A3-2726 | 860「(1) 選択（`V`）では図形ごとのハンドルを出さない」 | 選択（V）では図形ごとのハンドルを出さない（外枠のハンドルは別） | 消す:ソース | `js/core/InputTracker.js` `#classifyPoint`（JSDoc。ハンドルを当たりに含めるのは頂点の選択のモードだけ） | PROJECT_ARCHITECTURE.md:845 |  |
| A3-2727 | 860「（Phase 10-01で加わった外枠のハンドルは別。25.）」 | 外枠のハンドルがPhase 10-01で加わった、という出どころ | 消す:経緯 |  |  |  |
| A3-2728 | 860「(2) 頂点の選択（`A`）で、本体の上・空白の押下は」 | 頂点の選択（A）で、本体の上・空白の押下は図形を動かさず範囲選択を始める | 消す:ソース | `js/core/PressActionRules.js` `resolveVertexPressAction`（JSDoc） | PROJECT_ARCHITECTURE.md:848 |  |
| A3-2729 | 860「（Phase 08-02bから範囲選択が始まる）」 | 範囲選択がPhase 08-02bから始まる、という出どころ | 消す:経緯 |  |  |  |
| A3-2730 | 860「(3) 円・弧はハンドルを出さず頂点の選択の対象にしない」 | 円・弧はハンドルを出さず頂点の選択の対象にせず、直線の中点のハンドルも頂点として扱わない | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse.getVertexHandleNames`・`js/shapes/Line.js` `Line.getVertexHandleNames`（JSDoc） | PROJECT_ARCHITECTURE.md:846 |  |
| A3-2731 | 860「（`move`。Interrupt `261123_1213`で消した）」 | 直線の中点のハンドル（`move`）をInterruptで消した、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2732 | 860「(4) `A`で`Delete`・`Backspace`は何もしない」 | 頂点の選択で`Delete`・`Backspace`は何もしない、という当時の決定。Phase 12-01で選んだ点を消すように変えた | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:852 |  |
| A3-2733 | 860「(5) ツールごとにカーソルの形を変えない」 | ツールごとにカーソルの形を変えない | 消す:ソース | `js/core/CursorShapeRules.js` `resolveCursorShape`（JSDoc。ツールごとにカーソルを変えない約束） | PROJECT_ARCHITECTURE.md:854 |  |
| A3-2734 | 860「(6) 複数の頂点の選択・まとめ移動は後半」 | 複数の頂点の選択・まとめ移動は後半（Phase 08-02bで行った）、という予定と実施の記録 | 消す:経緯 |  |  |  |
| A3-2735 | 860「**テストプレイの結果の確認で次の2点を発注者が承認した」 | テストプレイの結果の確認で次の2点を発注者が承認した、という記録 | 消す:経緯 |  |  |  |
| A3-2736 | 860「(7) 頂点の選択（`A`）でも、図形の線の上のホバーの強調表示」 | 頂点の選択（A）でも、図形の線の上のホバーの強調表示を選択（V）と同じに出す | 消す:ソース | `js/core/InputTracker.js` `handleMouseMove`（JSDoc。ホバー更新はbodyIdがあればModelへホバー登録） | PROJECT_ARCHITECTURE.md:854 |  |
| A3-2737 | 860「(8)「頂点の選択（`A`）のとき、ツールバーの削除ボタンは」 | 頂点の選択（A）のとき削除ボタンは押せる見た目のままとし押しても何も起きない、という当時の決定。今の削除の操作はメニューの「削除」で`syncDeleteButtonState`は無く、Phase 12-01で変えた | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:852 |  |
| A3-2738 | 860「頂点の選択では点を1つも選んでいなければ押せない見た目に」 | 頂点の選択では点を1つも選んでいなければ押せない見た目になり、選んだ点があれば押して点を消す。判定は`VertexEditRules`、照会は`InputTracker.canDeleteSelectionOrVertices()`で、`main.js`は操作モードを判定しない | 消す:ソース | `js/core/InputTracker.js` `canDeleteSelectionOrVertices`（JSDoc）・`js/core/VertexEditRules.js` `resolveDeleteRoute` | PROJECT_ARCHITECTURE.md:852 |  |
| A3-2739 | 860「**Phase 08-02bの決定**：(9) 頂点の範囲選択の枠は」 | Phase 08-02bの決定の見出し | 消す:経緯 |  |  |  |
| A3-2740 | 860「(9) 頂点の範囲選択の枠は、空白からでも」 | 頂点の範囲選択の枠は、空白からでも図形の本体（線の上）からでも引き始められる | 消す:ソース | `js/core/PressActionRules.js` `resolveVertexPressAction`（JSDoc） | PROJECT_ARCHITECTURE.md:850 |  |
| A3-2741 | 860「(10) 範囲選択で選べる頂点は、頂点が出ている図形」 | 範囲選択で選べる頂点は頂点が出ている図形（選択集合の図形）の頂点だけで、図形そのものの選択は変わらない | 消す:ソース | `js/core/VertexHandleRules.js` `collectVertexHandlesInRect`（JSDoc）・`js/core/InputTracker.js` `#commitMarquee`（JSDoc） | PROJECT_ARCHITECTURE.md:850 |  |
| A3-2742 | 860「(11) 端点への吸い付き（結合する吸い付き）は」 | 結合する吸い付きは頂点を1つだけ選んでいるときだけ働き、2つ以上では吸い付かない（スナップの丸めは働く）。吸い付くだけは押した点について2つ以上でも働く | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate`・`#beginLeftDrag`（JSDoc） | PROJECT_ARCHITECTURE.md:849 |  |
| A3-2743 | 860「**Phase 12-03で、結合しない吸い付くだけは」 | 吸い付くだけが2つ以上でも働くようにしたのがPhase 12-03・2026-11-27の発注者の決定、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2744 | 860「この決定の目的＝2つ以上をまとめて動かして」 | 2つ以上の頂点で結合する吸い付きを働かせない目的は、まとめて動かして意図せず結合しないこと（吸い付くだけは結合しないため保たれる） | 移す:JSDoc | `js/core/InputTracker.js` `#applyLeftDragUpdate`（結合する吸い付きを動かす点が1つのときに限る目的＝意図せず結合しないことを足す） |  |  |
| A3-2745 | 860「(12) `A`のまま`Ctrl`（`⌘`）＋クリックで図形そのものを」 | `A`のままCtrl（⌘）＋クリックで図形そのものを選択へ追加・解除できる | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc） | PROJECT_ARCHITECTURE.md:847 |  |
| A3-2746 | 860「(13) 頂点のドラッグに`Shift`での移動方向の限定は」 | 頂点のドラッグにShiftでの移動方向の限定は入れない | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate`（JSDoc。Shiftは頂点のハンドルには効かせない） | PROJECT_ARCHITECTURE.md:861 |  |
| A3-2747 | 860「(14) `Esc`はまず頂点の選択だけを解除し」 | `Esc`はまず頂点の選択だけを解除し、もう一度で図形の選択も解除する | 消す:ソース | `js/core/InputTracker.js` `cancelDraftOrClearSelection`（JSDoc。(3)(4)） | PROJECT_ARCHITECTURE.md:851 |  |
| A3-2748 | 861「**やらないこと**：頂点の追加・削除（Phase 12-01で入った」 | 頂点の追加・削除・線の分割・区間の削除は後のPhaseで入った、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2749 | 861「、矢印キーの微調整、ツールごとのカーソルの形」 | やらないこと：ツールごとのカーソルの形 | 消す:ソース | `js/core/CursorShapeRules.js` `resolveCursorShape`（JSDoc。ツールごとにカーソルを変えない約束） | PROJECT_ARCHITECTURE.md:854・860 |  |
| A3-2750 | 861「他のアイコンの差し替え、アイコンの`devicePixelRatio`」 | やらないこと：他のアイコンの差し替え、アイコンの`devicePixelRatio`の変化での描き直し | 消す:ソース | `js/wiring/ToolIconWiring.js` ファイル先頭の責務定義・`drawToolIcons`（JSDoc。選択・頂点の選択のボタンだけ・起動時に1回だけ） | PROJECT_ARCHITECTURE.md:859 |  |
| A3-2751 | 861「（Phase 08-03で「矢印キーの微調整」は入った。」 | 矢印キーの微調整がPhase 08-03で入った、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2752 | 861「頂点の微調整は`NudgeEditor`が`VectorModel.updateVertices」 | 頂点の微調整は`NudgeEditor`が`VectorModel.updateVertices`の既存の経路に載せて動かす（通知1回・取り消し1件） | 消す:ソース | `js/edit/NudgeEditor.js` ファイル先頭の責務定義・`js/core/VectorModel.js` `updateVertices`（JSDoc） |  |  |
| A3-2753 | 861「頂点の複数選択・まとめ移動では、頂点のドラッグでの」 | 頂点の複数選択・まとめ移動では、頂点のドラッグでのShiftによる方向の限定、2つ以上の頂点を選んでいるときの結合する吸い付き、範囲選択で図形そのもの・頂点が出ていない図形の頂点を選ぶことはしない | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate`・`#commitMarquee`（JSDoc） | PROJECT_ARCHITECTURE.md:849・860 |  |
| A3-2754 | 861「（吸い付くだけは働く。Phase 12-03）」 | 吸い付くだけが働くのがPhase 12-03、という出どころ | 消す:経緯 |  |  |  |
| A3-2755 | 861「（Phase 08-04で「位置の数値入力」は入った。20.）」 | 位置の数値入力がPhase 08-04で入った、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2756 | 862「**一覧での行の選択**（Phase 11-02。28.）」 | 一覧での行の選択がPhase 11-02で足された、という出どころ | 消す:経緯 |  |  |  |
| A3-2757 | 862「頂点の選択（`A`）でも行を押すとそのモードのまま」 | 頂点の選択（A）でも行を押すとそのモードのまま図形が選ばれ、頂点が出る | 移す:JSDoc | `js/core/ItemListRules.js` `resolveRowPressAction`（選択・頂点の選択のモードでは行を押すとモードを切り替えず図形を選ぶことを足す） | PROJECT_ARCHITECTURE.md:860 |  |
| A3-2758 | 862「円・弧は頂点のハンドルが無いため行だけが」 | 円・弧は頂点のハンドルが無いため行だけが選ばれた見た目になる | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse.getVertexHandleNames`（JSDoc。常に空配列） | PROJECT_ARCHITECTURE.md:846 |  |
| A3-2759 | 862「`clearSelectedVertices()`は呼ばず」 | `clearSelectedVertices()`は呼ばず、選択から外れた図形の頂点だけを`VectorModel`が落とす | 消す:ソース | `js/core/VectorModel.js` `setSelectionByUser`（JSDoc。頂点の選択から選択中でなくなった図形の組を落とす） | PROJECT_ARCHITECTURE.md:858 |  |
| A3-2760 | 863「**注意**：(a) 頂点の選択のモードのクリックで」 | 頂点の選択のモードのクリックで、Ctrlなしで図形の本体・空白を押すと、頂点の解除と選択集合の変更で変更通知が2回出て再描画も2回になる（Ctrlありの本体のクリックは通知1回） | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc。通知は頂点の選択の変更と図形の選択の変更で別々に起こり得る） |  |  |
| A3-2761 | 863「既存の経路だけを使う方を優先した結果」 | 通知が2回になるのは既存の経路だけを使う方を優先した結果で、見た目・結果に違いは無い。1回にまとめるには`VectorModel`へ専用のメソッドが要る | 移す:JSDoc | `js/core/InputTracker.js` `handleClick`（通知が2回になる理由と、1回にまとめるには`VectorModel`へ専用のメソッドが要ることを足す） |  |  |
| A3-2762 | 863「(b) 頂点のハンドルの一覧は図形のメソッド」 | 頂点のハンドルの一覧は`getVertexHandleNames`が正本で、一覧の名前は`hitTestHandle`が返しうる名前であり、`getVertexIndexForHandle`が番号を、`getHandlePosition`が位置を返すものに限る。図形を足すときはこの一覧も実装する | 消す:ソース | `js/shapes/Line.js` `Line.getVertexHandleNames`（JSDoc。ほか4クラスも同じ）・`Line`（クラスのJSDoc。共通メソッド契約） | PROJECT_ARCHITECTURE.md:846 |  |
| A3-2763 | 863「(c) 頂点の選択を足す・変えるときは」 | 頂点の選択を足す・変えるときは`PointHitRules`の`includeHandles`と`findHandleHit`の絞り込み・`VertexHandleRules`・`CursorShapeRules`の3か所の整合を保つ | 移す:JSDoc | `js/core/PointHitRules.js` `classifyPointHit`（頂点の選択を足す・変えるときに`findHandleHit`の絞り込み・`VertexHandleRules`・`CursorShapeRules`の3か所の整合を保つことを足す） |  |  |
| A3-2764 | 863「（ハンドルの優先順位は`CanvasManager`の描画順と一致させる）」 | ハンドルの優先順位は`CanvasManager`の描画順と一致させる | 消す:ソース | `js/core/PointHitRules.js` `findHandleHit`（JSDoc。手前の図形が優先されCanvasManagerの描画順と一致する） |  |  |
| A3-2765 | 864「**テストプレイの結果（2026-11-16 発注者の回答）**」 | テストプレイの結果と自動テストの件数の記録 | 消す:経緯 |  |  |  |
| A3-2766 | 865「**頂点の選択と変えられる図形**（Phase 11-05。2章「頂点の選択」）」 | 頂点の選択と変えられる図形の節がPhase 11-05で足された、という出どころ | 消す:経緯 |  |  |  |
| A3-2767 | 865「頂点のハンドルの表示（`main.js`の`collectVertexHandles`）」 | 頂点のハンドルの表示・当たり・範囲選択・頂点のドラッグが対象にする図形は`getEditableShapes()`のうち選択集合にあるもの | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc）・`js/core/InputTracker.js` `#commitMarquee`（JSDoc） | PROJECT_ARCHITECTURE.md:846 |  |
| A3-2768 | 865「`VectorModel.setSelectedVertices`が受理するのは」 | `setSelectedVertices`が受理するのは選択集合に含まれ変えられる図形の組だけで、選んだ頂点のある図形を隠す・ロックすると頂点の選択も外れる | 消す:ソース | `js/core/VectorModel.js` `setSelectedVertices`・`setItemStates`（JSDoc。変えられなくなった図形の組を落とす） |  |  |
| A3-2769 | 865「戻しても頂点の選択は戻らない」 | 隠す・ロックして外れた頂点の選択は、戻しても戻らない（ハンドルは出るが頂点は選ばれていない） | 移す:JSDoc | `js/core/VectorModel.js` `setItemStates`（外れた頂点の選択は表示・ロックを戻しても戻らないことを足す） |  |  |
| A3-2770 | 865「頂点のドラッグの始まりのid引き（`getShapes()`）」 | 頂点のドラッグの始まりのid引き（`getShapes()`）は全部のまま | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate`（コード。`model.getShapes()`で図形を引く） |  |  |
| A3-2771 | 865「`PathCornerEditor`（角・区間の切り替え）は」 | `PathCornerEditor`は選んだ頂点だけを見る（`SELECT`では図形の対象が空配列になり何もしない） | 消す:ソース | `js/core/VertexTargetRules.js` `collectVertexTargets`（JSDoc）・`js/edit/PathCornerEditor.js` ファイル先頭の責務定義 |  |  |
| A3-2772 | 865「は選んだ頂点だけを見るため変えていない」 | `PathCornerEditor`は変えていない、という変更の記録 | 消す:経緯 |  |  |  |
| A3-2773 | 835「押した直後の`Space`はパン」 | 押した直後の`Space`はパン | 移す:JSDoc | `js/palette/UnitSnapGroup.js` `UnitSnapGroup`（クラスのJSDoc。`aria-pressed`を付けないので押した直後のSpaceがパンになることを足す。`FocusKeyYieldRules.js`にあるのはaria-pressedを持つボタンだけがSpaceを譲られることまで） | PROJECT_ARCHITECTURE.md:838・565 |  |
| A3-2774 | 835「`Ctrl`なしのショートカットは働く」 | 押した直後でも`Ctrl`なしのショートカットは働く | 移す:JSDoc | `js/palette/UnitSnapGroup.js` `UnitSnapGroup`（クラスのJSDoc。スナップのボタンを押した直後もCtrlなしのショートカットが働くことを足す。`FocusKeyYieldRules.js` `isSpaceYieldedElement`のJSDocにあるのはON/OFFのボタン（aria-pressedを持つ）についてだけ） | PROJECT_ARCHITECTURE.md:835 |  |
| A3-2775 | 829「丸めはその隅の移動量に掛かる」 | 丸めはその隅の移動量に掛かる | 消す:ソース | `js/core/InputTracker.js` `InputTracker.#applyLeftDragUpdate`（JSDoc。ドラッグを始めた時点のハンドルの位置を基準に、そこからの移動量をスナップの刻みで丸める） | PROJECT_ARCHITECTURE.md:829「`Rect`の隅は`setVertex`でその隅だけが動く」 |  |
| A3-2776 | 840「`renderRulers`も呼ばれる」 | `cursorTracker.onChange`のときも`renderRulers`も呼ばれる | 消す:ソース | `js/main.js`（コード。`cursorTracker.onChange(renderRulers)`、281行） |  |  |
| A3-2777 | 840「定規の描画は位置から毎回描くため結果は同じ」 | 定規の描画は位置から毎回描くため結果は同じ | 消す:ソース | `js/core/RulerRenderer.js` `RulerRenderer`（クラスのJSDoc。render()の引数のみから毎回描画する） |  |  |
