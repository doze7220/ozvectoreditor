# 作業指示書 REQ: Phase 18-02 : 忠実さの設定・閉じる・つなぐ
* ルール: `./PROJECT_CONSTITUTION.md`
* 開発資料: `./PROJECT_ARCHITECTURE.md`

## 【作業手順（厳守事項）】
本プロンプトは新規機能の「計画立案」のみを目的とする。**絶対にコードの修正（ファイルの書き換え）を行わないこと。** 計画立案のみに留めること。
1. ルール（`PROJECT_CONSTITUTION.md`）と開発資料（`PROJECT_ARCHITECTURE.md`。入口の地図）を読むこと。そのうえで、開発資料の「ソースの引き方」に従って各ファイルの先頭の責務定義を見て、本REQの【関係する範囲】に当たるファイルを探し、そのソースだけを読む。関係しない層・概念のソースは読まない。挙げた項目の外に関係しそうなものが見つかったときは、読んでよいが、読んだ範囲と理由を作業計画書の懸念事項に書く。
2. 以下の【実装要件】を満たすための高度なアーキテクチャ設計と作業計画を立案し、AIがハルシネーションを起こさない適切なスコープを持つ細かなタスクリストを構築すること。またその際に、開発資料に更新・追加すべき設計や責務の変更がある場合は、作成する作業計画書（RES）内の『関連フォルダと論理クラス』『開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定』項目にそれらをリストアップしておくこと。
   * **最初に、【着手の時点の前提】が今のコードと合っているかを確かめ、合っていなければ計画を立てずに相違点を報告して指示を待つこと。**
   * **次に、閉じる・描き足し・つなぐを、ペンの今の仕組みのどこを使って作るかを決め、理由を計画書に書くこと**：押した時点の吸い付きの照会、引いている間の吸い付きの照会と□の表示、離した時点の計画（`PathJoinRules.planDrawnLineJoin`。ツールの種類の表の行が区間の値をそのまま使う（`keepSpecs`）なら、描いた区間の値を求め直さずに使う）、確定（`EndpointSnapper`の`#reflectDrawnJoin`）。フリーハンドをツールの種類の表に入れるか、別の口から同じ計画の関数を呼ぶかを比べる。同じ決まりを2か所に書かない。
   * **押す・引く・離すときに、どの吸い付きで何が起きるかの表を計画書に書くこと**（要件2・3の各場合を行にする。`Ctrl`の有無を含む）。
   * **つなぎ目・閉じ目の点を角にするか、なめらかにするかの決め方と、当てはめの関数への渡し方を計画書に書くこと**（要件3）。
3. 計画を出力する前に内部で自己監査を行い、ルール・開発資料の責務違反がないか確認して計画を純化すること。（※監査プロセスのテキスト出力は不要）確認する違反は次のとおり。
   * 当てはめ・角の見分け・つなぎ目の向きの計算・閉じるかの判定を`InputTracker`・`main.js`・`CanvasManager`に書くこと（`node --test`で確かめられる状態を持たない関数に置く）。
   * 点の種類（なめらか・角）の判定を、`js/shapes/BezierHandle.js`の`isSmoothAnchor`の外に書くこと。
   * 描き足し・つなぐ相手の線の形（今ある点・区間の値）を変えること。
   * `localStorage`の API を、保存先のモジュール（`js/io/`）の外で呼ぶこと。忠実さの値を作業データ・キャンバスの記録（IndexedDB）に入れること。
   * 判定・値の受理を`palette/`（DOMの部品）に持たせること（`palette/`は注入された値とコールバックだけを受け、何も import しない）。
   * 作業データの形式と版、書き出しの形式と版を変えること。
   * 履歴の積み方を`HistoryManager`の`beginEdit`・`commitEdit`の外で作ること。
   * 各タスクの終わりで`node --test`が全件合格しない分け方。各タスクの終わりで画面が開けない（起動時にエラーになる）分け方。
4. 監査を通過した計画を、作業計画書テンプレート（`./_log/TEMPLATE_RES_ImpretonPlan.md`）に完全に準拠したフォーマットで、作業計画書（`./_log/res/YYMMDD_HHMM_RES_Phase18-02_Freehand_Fidelity_Close_Join.md`）として新規作成し出力すること。RES冒頭に、参照元REQのファイル名（`261212_0051_REQ_Phase18-02_Freehand_Fidelity_Close_Join.md`）を必ず記載すること。
5. チャットにて「計画書の作成が完了しました。タスクを実行するための新しいチャットへ移行してください」と報告すること。

## 【関係する範囲】
* 関係する:
  * フリーハンドの線のツール一式（【着手の時点の前提】のもの）：`js/shapes/FreehandRules.js`・`js/shapes/CurveFitRules.js`、`js/core/InputTracker.js`のフリーハンドの部分（`DRAWING_FREEHAND`・`#freehandTrace`・補助の`isFreehandTool`・`commitFreehandLine`・`notifyFreehandTraceChange`）、`js/edit/EndpointSnapper.js`の`commitFreehandLine`・`isFreehandTool`、`js/core/ShapeFactory.js`のフリーハンドの項、`js/core/SelectionKeepRules.js`（持ち替えで選択を保つ決まりの確認）、`js/core/DragTracker.js`（`onEnd`のイベントから`Ctrl`を読む確認）。
  * `js/core/`：`InputTracker.js`（フリーハンドの押下・引く・離す・中断、`Ctrl`の読み方、吸い付きの表示`#showSnap`の使い方）、`OptionBarGroupRules.js`、`PngExportRules.js`（値の範囲・入力の検証・保存の文字列の規則の前例）、`ViewTransform.js`、`HistoryManager.js`（使い方の確認）、`CanvasManager.js`（吸い付きの□の描画の確認）、`FocusKeyYieldRules.js`（数字の欄にフォーカスがある間のキーの扱いの確認）。
  * `js/shapes/`：`PathJoinRules.js`（ツールの種類の表`resolveDrawnToolMode`・`planDrawnLineJoin`・`isJoinableLine`・区間の向きの決まり）、`EndpointSnapRules.js`（`SNAP_TOLERANCE_SCREEN_PX`・`findSnapTarget`・`findDrawnLineSnapTarget`・`isDrawnStartSnap`）、`VertexSnapRules.js`（吸い付くだけが働く図形種別の判定。フリーハンドで働かせないことの確認）、`BezierHandle.js`（`isSmoothAnchor`・ヒゲの持ち方）、`Path.js`、`EllipseBezier.js`（弧の端点の接線の確認）。
  * `js/edit/EndpointSnapper.js`（吸い付きの照会・`#reflectDrawnJoin`・`#toUsableSnap`）、`js/edit/SavedDataEraser.js`（保存データをすべて消す手順）。
  * `js/io/PngSizeStorage.js`（`localStorage`の読み書きの前例。「`localStorage`の API を呼ぶ唯一のモジュール」の記述をどうするかを計画で決める）。新しい保存先を置くなら`js/io/`。
  * `js/palette/`：オプションバーのまとまりのUI部品（`OptionBarUnderlayGroup.js`・`OptionBarStyleGroup.js`の数字の欄が前例）。新しいまとまりのUI部品。`js/wiring/`（新しいまとまりの配線を置くなら。`PngExportWiring.js`が前例）。
  * `js/main.js`（オプションバーのまとまりの出す・隠す`syncOptionBarGroupVisibility`・注入・起動時の読み込み）、`index.html`（オプションバーの2行目のまとまり。`.toolbar-group`の直前の CSS のコメントに足す所が書いてある）。
  * 上の各ファイルのテストと、新しく作るファイルのテスト。import の向きが増えるなら`tools/check-rules.js`が読む開発資料の import の表。
* 関係しない: 作業データ・書き出しの形式と版（`DocumentSerializer`・`SpriteSerializer`・`CodeExporter`・`DrawElementReader`。変えない）、ペン・曲線ツールの描き方（変えない）、頂点の選択（`A`）・点のツールのヒゲの操作、図形のパネル・不透明度・フォルダ、グラデーションのツール、下絵、カラーピッカーの小窓、メニューバーの項目、キャンバスの一覧のパネル、定規、ステータスバー、`?dev`の確認用ウィンドウ、確認用ページ、`guide/OZVE_GUIDE.md`。

## 【着手の時点の前提】
次は、この作業の前の作業（REQ `./_log/req/261212_0050_REQ_Phase18-01_Freehand_Tool.md`、RES `./_log/res/261212_0102_RES_Phase18-01_Freehand_Tool.md`）で入ったもの。REQ見直しで実コードを確かめた事実（2026-12-12）。着手の時点で違っていれば、作業手順2のとおり報告して止まる。
* 左のツールバーのペンのすぐ下に、フリーハンドの線のツールのボタン（`index.html`の`#tool-freehand`・`✎`・`title`「フリーハンド (P)」・数字キーなし）があり、`P`はペン → フリーハンド → 曲線ツール → 点の追加 → 点の削除 → 点の切り替えの順に切り替える（`ToolRules`の`PEN_FAMILY_TOOL_IDS`）。
* 組み込み方：フリーハンドは図形種別の一覧（`core/ShapeFactory`の`SHAPE_REGISTRY`）の項（種別の値`'freehand'`・`toolbar: true`・`digit: null`・`fromJSON: null`。`FREEHAND_SHAPE_TYPE`）。作成モードのまま描く。オプションバーは`OptionBarGroupRules`の`GROUPS_BY_TOOL`に項が無く、`SHAPE_TYPES`にあるのでスタイルのまとまりだけが出る（`GROUPS_BY_TOOL`に`'freehand'`の項を足せば、そちらが先に効く）。
* フリーハンドの見分けは`js/shapes/FreehandRules.js`の`FREEHAND_TOOL`（`'freehand'`の正本）・`isFreehandTool`だけが持つ。続けて引く線のツールの種類（`PathJoinRules`の`DRAWN_LINE_TOOL`・`isDrawnLineTool`）には**入れていない**。
* 入力：`InputTracker`は図形作成モードで`isFreehandTool`（補助）が真のとき、押下で`DragTracker`のセッションを始め（閾値`DRAG_START_THRESHOLD`・click抑止`'always'`）、状態`InputState.DRAWING_FREEHAND`の間、跡（ワールド座標。丸めない）を作業用フィールド`#freehandTrace`に集める。跡は図形ではなく、**引いている間は作成途中の図形が無い**。描画は`main.js`の`renderCurrentState`が`getFreehandTraceView()`を照会して`CanvasManager`へ渡す（1px・`--color-bezier-handle`）。跡が変わるたびに補助`notifyFreehandTraceChange()`を呼ぶ。閾値を超えて離すと、補助`commitFreehandLine(跡, 図形種別)`へ渡すだけ。クリックだけ・`Esc`・フォーカスが外れたとき・中断は跡を捨てて何も作らない。押した位置・跡・離した位置に吸い付き・スナップを使わず、`Shift`・`Alt`・`Ctrl`も読まない。
* 当てはめ：`js/shapes/CurveFitRules.js`の`fitCurveToTrace(trace, lengths)`（何も import しない。`lengths`＝`{ tolerance, minDistance, cornerSpan }`、どれもワールド座標の長さ）→ `{ points, controls }`か`null`。手順は間引き → 角の見分けで区切る（`CORNER_ANGLE_DEGREES = 60`）→ 区切りごとに Schneider の方法。分けた所の点は両側のヒゲが一直線、角の点は両側の接線を別々に求める。**開いた跡だけを受け、閉じた跡（始点の前後をなめらかにつなぐ）を当てはめる口も、端の接線を外から決める口も無い**（両端の接線は跡から求める）。RES 18-01 は、閉じた跡を`lengths`と別の引数（例：`{ closed: true }`）で足せるよう引数をオブジェクトで受けた、としている。
* 値と組み立て：`FreehandRules.js`の`resolveFreehandFitLengths(screenLengthToWorld, toleranceScreenPx = FREEHAND_FIT_TOLERANCE_SCREEN_PX)`が画面上のpxをワールド座標の長さに直す。許容誤差は非公開の定数`FREEHAND_FIT_TOLERANCE_SCREEN_PX = 2`の1か所で、**第2引数で差し替える形**（間引きの距離`FREEHAND_MIN_POINT_DISTANCE_SCREEN_PX = 2`・角の見分けの範囲`FREEHAND_CORNER_SPAN_SCREEN_PX = 10`は差し替えない）。`buildFreehandPath(trace, lengths)`が区間がすべて`'bezier'`の開いた`Path`を作り、`createFreehandDraft`が仮の作成途中の図形を作る。
* 確定：`EndpointSnapper.commitFreehandLine(trace, tool)`が、`buildFreehandPath(trace, resolveFreehandFitLengths(screenLengthToWorld))`の結果について、`model.startDraft`（仮の作成途中の図形）→ `#commitDrawnShape`（ペンの描き終えと同じ手順：直前に使った値・描き込む先・記録1件・確定した図形を選ぶ）を通る。`#reflectDrawnJoin`・`planDrawnLineJoin`は通らない（いつも開いた新しいパス）。持ち替えで選んだままにする決まり（`SelectionKeepRules`）は、「続けて引く線のツールか」と並べて「フリーハンドか」の真偽値を受ける。
* テスト：`test/shapes/CurveFitRules.test.js`・`test/shapes/FreehandRules.test.js`・`test/edit/EndpointSnapper.freehand.test.js`がある。

### 着手の時点のコードから分かる、計画で気をつけること
* **吸い付きと計画の関数は、今はフリーハンドに何も返さない。** `isDrawnLineTool`が偽なので、`EndpointSnapRules.isSnapDrawShapeType`（＝`isDrawnLineTool`）・`VertexSnapRules.isVertexSnapDrawStartShapeType`が偽で、`EndpointSnapper.findDrawSnap`・`findDrawStartSnap`は`null`を返す。`PathJoinRules`の非公開のツールの種類の表`resolveDrawnToolMode`に行が無いので、`planDrawnLineJoin`・`buildFinishedDrawnLine`も`null`を返す。
* **フリーハンドを`DRAWN_LINE_TOOL`・`isDrawnLineTool`・ツールの種類の表に入れると、ほかの所まで働く。** `isDrawnLineTool`は、結合する吸い付き（`isSnapDrawShapeType`。要件3で使う）のほか、吸い付くだけ（`isVertexSnapDrawStartShapeType`。要件3で効かせない）と、持ち替えで選択を保つ判定（`InputTracker`の`setMode`・`setShapeType`が`isDrawnLineTool`と`isFreehandTool`を別々に`SelectionKeepRules`へ渡している所）にも使われている。ツールの種類の表`resolveDrawnToolMode`の行の`handleDrag`が真だと`acceptsDrawnLinePress`が真になり、`InputTracker`の押下でペンの押したまま引く手順（フリーハンドの押下の判定より先にある）が働く。作業手順2の比べ方では、入れる場合にこれらがどうなるか、入れない場合に吸い付きの照会と計画の関数へどの口から入るかを比べる。
* **引いている間は作成途中の図形が無い。** ペンの引いている途中の照会`findDrawnLinePointSnap`・`EndpointSnapRules.findDrawnLineSnapTarget`は作成途中の線`drawn`を受け、始点（`DrawnStartSnap`）を候補にするのは`canCloseDrawnLine(drawn)`（打った点が3つ以上）のときだけ。フリーハンドの閉じる条件（要件3：一度でも始点から8pxより遠くへ出たとき）はこれと違うので、そのまま使えない。「一度離れたか」の判定の置き場（`node --test`で確かめられる状態を持たない関数）と、引いている間の□の照会の口を計画で決める。
* **閉じ目・つなぎ目をなめらかにするには、当てはめの関数に口を足す必要がある**（要件4）。閉じた跡を当てはめる口（始点の前後の接線を1つに決める）と、端の接線を外から決める口（つなぐ相手の端のヒゲの向き）を、`fitCurveToTrace`の引数（`lengths`と別のオブジェクト）として足すかどうかを計画で決める。角の見分け（`CORNER_ANGLE_DEGREES`）を写さない。
* **精度の値の渡し方**：精度の値は`resolveFreehandFitLengths`の第2引数へ渡す。`EndpointSnapper.commitFreehandLine`（または計画で決める確定の口）が今の値をどう受けるか（引数で受けるか、注入の照会で受けるか）を計画で決める。名前の付いた定数`FREEHAND_FIT_TOLERANCE_SCREEN_PX`は、精度の初期値の正本をどこに置くか（`FreehandRules`か、精度の値の規則のファイルか）と合わせて計画で決め、初期値を2か所に書かない。

## 【前提（今の実装）】
現場設計で実コードを確かめた事実（前の作業の前の時点。REQ見直しで、前の作業の後も変わっていないことを確かめた）。計画の前に、触る箇所は自分でも確かめること。
* ペンの吸い付き：描き始め（図形作成モードのIDLEの`mousemove`の表示と押下）は`EndpointSnapper.findDrawStartSnap`（結合する吸い付き＝結合できる線の端点と、吸い付くだけ＝ほかの図形の頂点）。距離は画面上`SNAP_TOLERANCE_SCREEN_PX`（8px。`shapes/EndpointSnapRules`）。線を引いている途中は`findDrawnLinePointSnap`（端点・始点・吸い付くだけ）で、始点（`DrawnStartSnap`）は打った点が3つ以上のときだけ候補になる。吸い付いた所に□が出る。`Ctrl`を押している間は照会しない（`InputTracker`の`hasCtrlModifier`）。吸い付くだけは結合に使わない（`EndpointSnapper.#toUsableSnap`が`null`にする）。
* 結合できる線は直線・開いたパス・弧（`PathJoinRules.isJoinableLine`）。ロック・非表示などで変えられない図形は対象にしない（`model.getEditableShapes()`）。
* ペンの描き足し・つなぐ・閉じるは`PathJoinRules.planDrawnLineJoin(shapes, drawn, startSnap, endSnap, tolerance, tool, handles)`が計画を作る：始点だけ吸い付き＝描き足し（元のid・重なり順の位置を保つ）、終点だけ＝逆順に描き足し、同じ線の別の端点＝その線を閉じる、別の線の端点＝間に描いた点を入れて1本にする（基準＝重なり順で奥の線。新しいid）。描いた区間の値は、ツールの種類の表（非公開の`resolveDrawnToolMode`）の行の`keepSpecs`が真（ペン）ならそのまま使い、相手の線の区間は変えない。確定は`EndpointSnapper`の`#reflectDrawnJoin`（作成途中の図形を捨て、`beginEdit` → `model.replaceShape` → `commitEdit`、結果を選ぶ）。
* 自分の始点で閉じるペンの線は、`buildFinishedDrawnLine(drawn, true, tool)`が閉じたパス（点3つ以上）にする。
* `localStorage`を呼ぶのは`js/io/PngSizeStorage.js`だけ（PNG出力の幅・高さ。キー`oz-vector-editor.pngExportSize`。例外を投げない。取得自体も`try`の中）。値の範囲・検証・保存の文字列は`js/core/PngExportRules.js`（import なし）、配線は`js/wiring/PngExportWiring.js`。保存データをすべて消す手順`js/edit/SavedDataEraser.js`は、キャンバスの記録 → 下絵 → PNG出力の幅と高さ（`pngSizeStorage.clear()`）の順に消す。
* オプションバーのまとまりは`OptionBarGroupRules`の`OPTION_BAR_GROUP_KEYS`（左からの並び）・`GROUPS_BY_TOOL`で出す・隠すを決め、`index.html`の`#option-<キー>-group`・`palette/`のUI部品・`main.js`の`syncOptionBarGroupVisibility`の1行が対になる（足し方は`OptionBarGroupRules`の JSDoc と`index.html`の`.toolbar-group`の直前の CSS のコメント）。
* `type="number"`の欄にフォーカスがある間は、ショートカットがすべて働かない（`KeyboardShortcuts`が`isTextInputElement`で受けない）。欄を足すときに判定を足す必要はない。
* 点の種類の判定は`BezierHandle.isSmoothAnchor`だけ（両側のヒゲが長さ0でなく、なす角と180°の差が0.5°以下ならなめらか）。

## 【実装要件】
フリーハンドの線のツールに、元の線への忠実さを変える欄と、ペンと同じ決まりの閉じる・描き足し・つなぐを足す。

*   **要件1: 忠実さの欄**（発注者の決定、2026-12-12）
    *  フリーハンドの線のツールを選んでいる間だけ、オプションバーにスタイルのまとまりと並んで「精度」の数字の欄（単位px）が出る。ほかのツールでは出ない。
    *  値の範囲は0.5〜10、初期値は2（前の作業で固定した値）。欄の矢印・キーで0.5ずつ増減する。手で打った値は、範囲の中ならそのまま使い、範囲の外なら範囲の端に直し、数でなければ直前の値に戻す（直した値を欄に出す）。
    *  値は画面上のpxで、当てはめの許容誤差として使う。小さいほど跡を細かく追い（点が増えて跡に近い形）、大きいほどなめらかさを優先する（点が減る）。表示の倍率を変えて描いても、手の動きに対する細かさは同じ。
    *  変えた値は、次に描く線から効く（描いたパスは変わらない）。前の作業の固定の値（定数）は、この値に置き換える。
    *  角の見分け（向きの急な変わり）のしきい値は、精度で変えない。
*   **要件2: 値を覚える**
    *  精度の値はブラウザ（`localStorage`）に覚え、エディタを開き直しても残る。エディタ全体で1つ（キャンバスごとではない）。作業データ・キャンバスの記録には入れない。
    *  覚えた値が読めない・壊れている・範囲の外のときは初期値（2）で始める。書き込みに失敗しても画面は止めない（PNG出力の大きさと同じ扱い）。
    *  「保存データをすべて消す」で、精度の覚えも消える（次に開くと初期値）。
*   **要件3: 閉じる・描き足し・つなぐ**（ペンと同じ決まり。発注者の決定、2026-12-12）
    *  距離はペンと同じ画面上8px（`SNAP_TOLERANCE_SCREEN_PX`）。対象は結合できる線（直線・開いたパス・弧）のうち変えられる図形。
    *  **閉じる**：始点の近くで離すと、閉じた形（点3つ以上の閉じたパス）になる。ただし、引いている間にカーソルが一度でも始点から8pxより遠くへ出たときだけ（始点のまわりで小さく動かしただけでは閉じない）。
    *  **描き足し**：開いた線の端点の近くで押して描き始めると、その線への描き足しになる（描き始めの点はその端点に合わせる。1本のパスになり、元の線のid・重なり順の位置を保つ）。
    *  **つなぐ**：ほかの開いた線の端点の近くで離すと、その線とつながる（描き終えの点はその端点に合わせる）。端点から描き始めて、同じ線のもう一方の端点で離すと、その線が閉じる。別の線の端点から描き始めて別の線の端点で離すと、3つが1本になる。
    *  描き足し・つなぐときに、相手の線の今の点・区間の値は変えない。
    *  ほかの図形の頂点への吸い付き（吸い付くだけ）・スナップ（整数px・グリッド）は、押した位置・跡・離した位置のどこにも効かせない。
    *  `Ctrl`を押して押すと描き始めの吸い付きを、`Ctrl`を押して離すと描き終えの吸い付き（閉じる・つなぐ）をしない（ペンの、`Ctrl`の間は吸い付きを照会しない決まりと同じ）。
    *  吸い付きの表示はペンと同じ□：押す前にカーソルが端点の近くにあるとき、引いている間に始点（一度離れた後）・ほかの線の端点の近くにあるとき、その点に□が出る（離すと閉じる・つながる所が分かる）。
    *  閉じる・描き足し・つなぐのどれも、1回のドラッグが取り消し／やり直しの1件。描き終えると結果のパスを選んだまま点を出す（ペンと同じ）。
*   **要件4: つなぎ目・閉じ目の点の種類**
    *  閉じた形の閉じ目（始点）の点は、跡が始点で急に向きを変えていれば角の点、そうでなければなめらかな点（ほかの点と同じ角の見分け）。
    *  描き足し・つなぐときのつなぎ目（相手の線の端点）は、相手の線の端の区間がその端点にヒゲ（長さ0でない引っ張る点）を持ち、かつ跡がその向きのまま続いている（角の見分けで角にならない）ときは、跡の側のヒゲをそのヒゲと反対向きの一直線に作ってなめらかな点にする。相手の端の区間がその端点にヒゲを持たない（直線の区間など）とき、または跡が急に向きを変えているときは角の点にする（相手の線の形は変えないため）。
    *  どの点の種類も`isSmoothAnchor`で決まる（判定を写さない）。
*   **要件5: 自動テスト**
    *  精度の値の範囲・初期値・入力の直し方・保存の文字列の読み直し（壊れた値・範囲外は初期値）、保存先の読み書き（偽の`localStorage`）と消す口、保存データをすべて消す手順に精度の覚えが入ること、のテスト。
    *  精度（許容誤差）を大きくすると、同じ跡から点が減ること。
    *  押す・引く・離すときの吸い付きの表（作業手順2）の各行：閉じる（一度離れたときだけ）、描き足し、つなぐ、同じ線の両端で閉じる、2本と1本にする、`Ctrl`で吸い付かない、吸い付くだけが効かないこと。
    *  閉じ目・つなぎ目の点の種類（相手の端にヒゲがあり跡が続く → なめらか、相手の端が直線の区間 → 角、跡が急に向きを変える → 角）と、相手の線の点・区間の値が変わらないこと。
    *  オプションバーのまとまりの出す・隠す（フリーハンドだけで精度が出る）のテスト。
    *  `node --test`が全件合格し、`node tools/check-rules.js`が通る。DOMの部品・配線・画面の描画の見た目・マウスの操作にはテストを置かない（開発資料の「自動テスト」の項）。

## 【今回やらないこと】
* すでにあるパスの点をあとから減らす操作（精度が効くのはこれから描く線だけ）。
* 引いている途中の跡へのスナップ・`Shift`の向きの限定。ほかの図形の頂点への吸い付き。
* 筆圧・速さで線の太さを変えること、マグネット、左右対称の描画。
* ペン・曲線ツールの描き方・吸い付きの決まりの変更。作業データ・書き出しの形式と版の変更。

## 【計画書に必ず含めるべきタスクごとの作業】
AIが作成する計画書（RES）のタスクリストには、個別の実装タスクの後に、以下の作業を必ず含めること。
*   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
*   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
*   開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。

## 【計画書に必ず含めるべき固定タスク】
AIが作成する計画書（RES）のタスクリストには、全実装タスクの後に、以下のタスクを必ず含めること。
*   各タスクで記録した『開発資料の更新予定』を確認し、開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する。開発資料に影響を与えない場合は、このタスクは不要とする。反映は資料冒頭の記載基準に従い、層の地図・責務の持ち主・ソースの引き方が変わるとき（フォルダの追加、import の向きの変更、1か所に置く概念の持ち主の追加・移動など）だけ、今の形を書く（ファイルの責務・決まり・手順はソースのコメントに書き、Phaseの番号・経緯は書かない）。
    *   ※ 実装AIによる開発資料の書き換えは、本ワークフローにおいて原則禁止であるが、**この最終タスクのみ明示的な例外とする**。後続タスクが存在せず、資料の変更によって他タスクの前提が動く危険がないためである。個別の実装タスク内で資料を書き換えてはならない。

## 【計画立案時の絶対遵守ルール (Constraints)】
*   **タスクごとの監査のあり／なし** : 各タスクに「監査: あり／なし」を付ける（RES テンプレートのタスクの欄）。あり：ロジックの変更・データや保存の形の変更・新しい仕組み・ファイルをまたぐ変更・迷うもの。なし：設定の値・表への行の追加・文言・コメント・資料の反映など、判断の要らない変更。「なし」のタスクも、全タスクの後の通しの監査で見られる。
*   **アーキテクチャの維持** : CanvasManager（描画層）にVectorModel（データ・状態）を直接持たせるなどの責務違反を起こす設計をしてはならない。また、外部フレームワーク・外部ライブラリを導入しない Vanilla JS の原則を維持すること。
*   **ペンの仕組みを使う** : 吸い付きの照会・□の表示・描き足し／つなぐ／閉じるの計画と確定は、ペンの今の仕組みを使い、同じ決まりを2か所に書かない（作業手順2）。相手の線の区間を変えないこと・区間の向きの決まりは`planDrawnLineJoin`のものに従う。
*   **値の決まりは規則に置く** : 精度の範囲・初期値・入力の直し方・保存の文字列の形は、`node --test`で確かめられる状態を持たない関数に置く（`PngExportRules`の形にならう）。`localStorage`を呼ぶのは`js/io/`の保存先だけ。DOMの欄は`palette/`、つなぎは`wiring/`か`main.js`（置き場は計画で決める）。
*   **画面の配置・色** : 欄の幅などの寸法・色は`index.html`の`:root`のカスタムプロパティだけを使う（開発資料の責務の持ち主）。
*   **履歴** : 1回のドラッグを`HistoryManager`の`beginEdit`・`commitEdit`で1件として記録する。精度の値を変えることは記録しない。
*   **テストのためにソースを変えない** : `export`の追加・private の公開・処理の切り出しを、テストのためだけに行わない。
*   **ソースのコメント** : 吸い付きの表、閉じるときの「一度離れた」の決まり、つなぎ目の点の種類の決め方、精度の値の決まりは、ソースのコメントに書く。開発資料には書かない（開発資料の記載基準）。
