# RES: 作業計画・作業レポート (Phase 15-05) : グラデーション（キャンバスの上での調整）
* 参照元REQ: `./_log/req/261205_2214_REQ_Phase15-05_Gradient_Canvas_Adjust.md`

## 1. 作業目的
キャンバスの上で、塗りのグラデーションの向き・範囲を引いて決められるようにする。左のツールバーのスポイトの次にグラデーションのツール（キー`G`）を置き、このツールの間は次ができる。

*   反映先（選択中で変えられる図形を、複合パスの中の図形は一番下の図形へ読み替えたもの。塗りの反映先と同じ）がグラデーションを持つ塗れる図形1つだけのとき、その図形のグラデーションのハンドル（線形は始点・終点と結ぶ線、円形は中心・半径と終わりの色の輪郭）を画面上一定の大きさで出し、引いて向き・範囲を変える。引いてもグラデーションの形（傾いた楕円・傾いた色の等しい線）は保つ。
*   ハンドル以外の所を押して引くと、押した所から今の所へグラデーションを引き直す（真円・傾きなし。反映先が複数なら同じ位置の1本を全部へ。単色の図形は線形になる）。
*   `Shift`で向きを横・縦・斜め45°に限定し、スナップは点を打つ位置と同じ規則で効く（`Ctrl`の間は丸めない）。引いている途中の`Esc`で引き始めの値へ戻す。1回のドラッグは取り消し1件。
*   閾値を超えずに放したときは、選択のツールのクリックと同じく図形を選ぶ。

作業データ・書き出し形式（版6）・グラデーションの描き方は変えない。直前に使った値は単色だけのまま変えない。

## 2. アーキテクチャ設計

### グラデーションのツールでの押下からの道筋の表（最初に決める表）
押下で何を始めるかは新しい判定表`PressActionRules.resolveGradientPressAction`（ハンドルの当たりだけを見る）で決め、閾値を超えずに放したときの選択は`InputTracker.handleClick`のグラデーションの枝（選択のツールの枝と同じく`SelectionRules.resolveUserClickSelection`）で決める。
入力の状態は新しく2つ足す：`DRAGGING_GRADIENT_HANDLE`（ハンドルを押下〜放す・中断。閾値以前を含む）と`REDRAWING_GRADIENT`（ハンドル以外を押下〜放す・中断。閾値以前を含む）。どちらも`CANCELABLE_DRAG_STATES`に入れる（`Esc`で中断できる）。
表の「取り消し」は、閾値を超えた時点で`beginEdit`、放す・中断で`commitEdit`（`InputTracker.#finishLeftDrag`。前後が同じなら`HistoryManager`は記録しない）。

| 押した所 | その後 | 始める操作 | 入力の状態 | カーソル | 取り消しの記録 | 表示（ハンドル・引いている途中の線） | 選択（`V`）・頂点の選択（`A`）の表との違い（理由） |
|---|---|---|---|---|---|---|---|
| グラデーションのハンドル（始点・終点） | 閾値を超えずに放す | 何もしない（押下で`DRAGGING_GRADIENT_HANDLE`に入り、放して`IDLE`へ。続くclickはハンドルの上なので選択を変えない） | `DRAGGING_GRADIENT_HANDLE`→`IDLE` | `move` | 増えない（`beginEdit`していない） | ハンドルは今のまま | 選択：外枠のハンドルの上のクリックも選択を変えない（同じ）。頂点の選択：頂点のハンドルのクリックは頂点を選ぶ（違う。グラデーションのハンドルには選ぶ対象が無いため） |
| ハンドル | 閾値を超えて引く | ハンドルを引く（線形の始点・終点：もう一方を止めて回転・拡大縮小。円形の中心：全体を平行移動。円形の半径：中心を止めて回転・拡大縮小） | `DRAGGING_GRADIENT_HANDLE` | `move` | 放して1件（値が変わらなければ0件） | ハンドル・線・輪郭と図形の見た目・サムネイルがその場で変わる | 選択：外枠のハンドル→拡大縮小（同じ流れ。押下時の値から毎回求める）。頂点の選択：頂点のハンドル→頂点を引く（同じ流れ） |
| ハンドル | 引いている途中の`Esc` | 中断して引き始めの値へ戻す（中断の後のclickを1回抑止） | →`IDLE` | 当たりで再評価 | 増えない | 引き始めのハンドル | 選択：外枠の拡大縮小・回転の`Esc`と同じ。頂点の選択：頂点のドラッグは`Esc`で中断しない（違う。要件2で`Esc`の中断を求められたため） |
| ハンドル | `Shift` | 向き（線形は止める点→引く点、円形の半径は中心→引く点）を横・縦・斜め45°に限定。円形の中心は押下時の中心からの移動の向きを限定 | 同上 | 同上 | 同上 | 同上 | 選択：本体の移動の`Shift`と同じ刻み（`MoveDirectionRules`）。頂点の選択：頂点のハンドルには`Shift`が効かない（違う。要件4） |
| ハンドル | `Ctrl` | 押下の判定は変えない。引いている点を丸めない | 同上 | 同上 | 同上 | 同上 | 選択・頂点の選択：移動・頂点のドラッグも`Ctrl`の間は丸めない（同じ）。端点・頂点への吸い付きはしない（違う。REQの「今回やらないこと」） |
| 図形の上（ハンドルでない） | 閾値を超えずに放す | 選ぶ（選択のツールのクリックと同じ：`Ctrl`なしならその図形だけ、`Ctrl`なら足す・外す） | `REDRAWING_GRADIENT`→`IDLE` | `crosshair` | 増えない | 新しい選択でハンドルを出し直す（1つのグラデーションの図形なら出る） | 選択：同じ（選択集合の中・外の図形とも、離した後のclickで選ぶ）。頂点の選択：頂点のハンドルでない所のクリックと同じ |
| 図形の上 | 閾値を超えて引く | 引き直す（反映先＝今の選択。押した図形ではない） | `REDRAWING_GRADIENT` | `crosshair` | 放して1件（反映先に塗れる図形が無い・長さ0のままなら0件） | 押した所→今の所の線、反映先の見た目・サムネイル（1つのグラデーションの図形ならハンドルも追従） | 選択：選択集合の中なら本体の移動、外なら何もしない（違う。要件1で移動しない・要件3でハンドル以外は引き直す）。頂点の選択：範囲選択（違う。範囲選択はしない） |
| 図形の上 | 引いている途中の`Esc` | 中断して引き始めの値へ戻す（中断の後のclickを1回抑止） | →`IDLE` | 当たりで再評価 | 増えない | 線を消す | 選択の本体の移動・頂点の選択の範囲選択は`Esc`で中断しない（違う。要件3） |
| 図形の上 | `Shift` | 引いている向き（押した所→今の所）を45°刻みに限定。閾値以内で放したclickでは何もしない | 同上 | 同上 | 同上 | 同上 | 選択：クリックの`Shift`は何もしない（同じ） |
| 図形の上 | `Ctrl` | 閾値以内で放す→選択に足す・外す。引く→押した所・今の所とも丸めない | 同上 | 同上 | 同上 | 同上 | 選択：同じ（`Ctrl`は離した後のclickで見る） |
| 何も無い所 | 閾値を超えずに放す | 選択の解除（`Ctrl`なし。`Ctrl`ありなら何もしない） | `REDRAWING_GRADIENT`→`IDLE` | `crosshair` | 増えない | ハンドルが消える | 選択：範囲選択を押して閾値以内で放す→clickで解除（結果は同じ） |
| 何も無い所 | 閾値を超えて引く | 引き直す（図形の上と同じ） | `REDRAWING_GRADIENT` | `crosshair` | 図形の上と同じ | 図形の上と同じ | 選択・頂点の選択：範囲選択（違う。要件1・3） |
| 何も無い所 | `Esc`・`Shift`・`Ctrl` | 図形の上と同じ | 同上 | 同上 | 同上 | 同上 | 図形の上と同じ |

表の外の決まり：
*   `Shift`・`Ctrl`は追従のたびのイベント（mousemove・ドラッグ中のwheel）で読み、押下の判定表を変えない（選択のツールと同じ）。`Alt`は読まない。
*   スペース＋左ドラッグ・中ボタンはパン（今のまま。判定表より先）。右ボタンは何もしない。
*   反映先に塗れる図形が1つも無い（選んでいない・開いた線だけ）ときに引き直しても、何も変えず、線も出さず、記録も増やさない（閾値を超えたとき`ShapeStyleEditor.beginGradientDrag()`が偽を返し、`InputTracker`は編集操作を開かずに追従を何もしない）。
*   ホバーの強調は選択のツールと同じく図形の本体に出す（離した後のclickで選ぶものが分かるように）。

### 要件1: グラデーションのツール
*   **操作モード**：`InputModes.OperationMode`に`GRADIENT: 'gradient'`を足す。ツールの識別子は選択・頂点の選択・キャンバス移動と同じく操作モードの値そのもの（`ToolRules.TOOL_IDS`の並びはスポイトの次：`select, vertex, pan, eyedropper, gradient, ...SHAPE_TYPES`）。`resolveActiveTool`は`GRADIENT`→`'gradient'`（スポイトの待ち受けが優先）。
*   **足す所（`ToolRules.js`の先頭の手順どおり）**：`TOOL_IDS`、`index.html`の`#tool-gradient`（スポイトの次。仮のアイコン`◐`、`title="グラデーション (G)"`）、`main.js`の`toolActions`（`selectModeTool(OperationMode.GRADIENT)`。線を引いている途中なら終えてから切り替える今の経路）、`OptionBarGroupRules.GROUPS_BY_TOOL`（`['style']`。塗りの設定の小パネルを含むスタイルのまとまり）。キーは`KeyboardShortcuts`の表に`G`単体（`ctrl: false`・`Shift`は`FORBIDDEN`・`setMode`・`OperationMode.GRADIENT`）を1行足す（`Ctrl`+`G`・`Ctrl`+`Shift`+`G`とは`ctrl`の値で分かれる）。
*   **ハンドルを出さない**：外枠（`ScaleHandleRules.collectScaleFrame`は選択モードだけ）・回転の範囲（同じ外枠から）・頂点のハンドル（`VertexHandleRules.collectVertexHandles`は頂点の選択のモードだけ）は、今の規則のままでグラデーションのモードでは出ない（変えない）。
*   **クリックで選ぶ**：`InputTracker.handleClick`にグラデーションの枝を足す。クリック位置がグラデーションのハンドルの上なら何もしない（選択のツールの外枠のハンドルの上と同じ）。それ以外は選択のツールと同じく`resolveUserClickSelection(選択集合, hit.bodyId, Ctrl)`を`#applySelectionChange`で反映する。範囲選択・本体のドラッグは始めない（押下の判定表に行が無い）。
*   **モードの切り替え**：`InputTracker.setMode`の今の決まり（切り替えのたびに選択の全解除）はそのまま（グラデーションのツールに切り替えると選択が外れ、このツールのクリックで選び直す）。発注者の確認により今のまま（2026-12-05）。5章の懸念に書く。

### 要件2: ハンドルを引く
*   **ハンドルを出す条件**（`ShapeStyleEditor.getGradientHandleView()`。反映先の判定は塗りの反映先の`#styleTargets()`と同じ）：反映先`shapes`がちょうど1つ・塗りの反映先`fillShapes`がちょうど1つ・その図形の`fillGradient`が`null`でない（`StylePanelRules.selectFillGradientShapes`と同じ判定。塗りOFFでグラデーションを保つ図形も出す）。それ以外（反映先が2つ以上・単色だけ・反映先なし）は`null`（出さない）。
*   **ハンドルの位置**（`FillGradientRules.readFillGradientHandleView(gradient)`。3つの点の意味は`shapes/FillGradient.js`の写し）：始点（線形の始点・円形の中心）＝`origin`、終点（線形の終点・円形の半径）＝`unitX`。線形は始点と終点を結ぶ線（`line: true`）、円形は終わりの色の輪郭（`ellipse: { center: origin, axisU: unitX − origin, axisV: unitY − origin }`。点`center + cosθ·axisU + sinθ·axisV`の輪郭で、傾いた楕円もそのまま）。`startMovesAll`は円形なら真（始点を引くと全体が平行に動く。`Shift`の基準点の決め方に使う）。
*   **引いたときの新しい値**（`FillGradientRules.planFillGradientHandleMove(currentColor, currentGradient, handle, point)`。形を保つ当て方の正本）：
    *   円形の始点（中心）：3つの点すべてを`point − origin`だけ平行移動する。
    *   線形の始点：止める点`F = unitX`、引く点`P = origin`。終点（線形・円形とも）：`F = origin`、`P = unitX`。
    *   相似の変換（回転・拡大縮小と、止める点を中心にした移動）：複素数として`k = (point − F) / (P − F)`、各点`q`を`F + k·(q − F)`へ写す（3つの点に同じ変換を当てるので、2つの軸の角度・長さの比は変わらない）。引いた点（`P`の行き先）は浮動小数の誤差を避けるため`point`の値そのものを入れる。止める点はそのまま写す。
    *   `point`が止める点`F`と同じ（相似が決まらない）ときは`null`（その追従では変えない＝引き始めの値を映す）。元の値で`P`と`F`が同じ（潰れた値）ときは、引き直しと同じ真円・傾きなしの値（下の要件3の組み立て）で置き直す。
    *   塗りOFF（`currentColor === null`）なら`color`に始まりの色を足す（塗りをONにする。小パネルで種類を選んだときと同じ扱い。5章）。2色・種類は変えない。
*   **映し方・確定・中断**（外枠の拡大縮小・回転のドラッグと同じ形）：押下時のハンドルの位置とハンドル名を`InputTracker`の作業用フィールド`#gradientDrag`に控え、閾値を超えたら`ShapeStyleEditor.beginGradientDrag()`（反映先の図形と元の`fillColor`・`fillGradient`を控える）→`beginEdit()`。追従のたびに引いている点を求めて`previewGradientHandle(handle, point)`（控えた元の値から毎回求めて`model.updateShapeStyles`で映す。誤差がたまらない）。放すと`endGradientDrag(false)`→`commitEdit()`で1件。`Esc`・blur・`setMode`・`abortOngoingOperation`の中断は`endGradientDrag(true)`（元の値へ戻す）→`commitEdit()`（前後が同じなので記録されない）。
*   **図形の外へ引き出せる**：引いている点は外枠に縛らない（どの規則も外枠を見ない）。

### 要件3: 引き直す
*   **引き直したときの値**（`FillGradientRules.planFillGradientRedraw(currentColor, currentGradient, start, end, bounds, fallbackColor)`）：
    *   `start`と`end`が同じ点（長さ0）なら`null`（その追従では変えない＝引き始めの値を映す。放したときも長さ0なら変わらず記録も増えない。5章）。
    *   真円・傾きなしの組み立て（非公開の`createRoundFillGradient(type, stops, origin, unitX, axis)`。正本）：`origin`・`unitX`は渡された点の写し、`axis`は`origin→unitX`の向きと長さで呼ぶ側が渡す（中で`unitX − origin`を求め直さない）、`unitY = { x: origin.x − axis.y, y: origin.y + axis.x }`（`axis`を画面の座標（yが下向き）で+90°回した同じ長さ。初めの向き・範囲の線形`(span, 0)`→`(0, span)`、円形`(r, 0)`→`(0, r)`と同じ作り方）。引き直しは`origin = start`・`unitX = end`・`axis = end − start`。今の`createInitialFillGradient`もこの関数で組み立て直し（線形は`axis = (span, 0)`、円形は`axis = (r, 0)`を直接渡す）、同じ作り方が1か所になるようにする。軸の長さを直接渡すので、端数のある外枠でも結果は今と正確に同じ値になる（`(minX + span) − minX`のように点から求め直すと、例えば`minX = 0.1`・幅`0.2`で`(0.1 + 0.2) − 0.1 ≠ 0.2`の誤差が出るため。今のテストと端数のある外枠のテストで確かめる）。
    *   線形は`start`が始点・`end`が終点、円形は`start`が中心・`end`までの距離が半径（どちらも同じ組み立て。種類は図形ごとの今の種類、2色も図形ごとのまま）。
    *   単色の図形（`currentGradient === null`。塗りOFFを含む）は`planFillTypeChange(currentColor, null, 'linear', bounds, fallbackColor)`の結果の2色（始まり＝今の塗りの色・終わり＝同じ色のアルファ0）と`color`（塗りOFFならONにする色）を使い、向き・範囲だけを上の組み立てに置き換える（同じ規則を別に書かない）。
    *   グラデーションの図形で塗りOFFなら`color`に始まりの色を足す（要件2と同じ扱い）。
*   **反映先**：塗りの反映先`fillShapes`の全部（複数なら、絵の上で同じ位置の1本を全部へ当てる）。`fillShapes`が0なら`beginGradientDrag()`が偽を返して何もしない。`bounds`は単色の図形だけに要り、`beginGradientDrag()`の時点で`#fillExtentBounds(shape)`（複合パスの一番下の図形なら複合パス全体）で求めて控える。
*   **映し方**：要件2と同じ（`previewGradientRedraw(start, end)`）。引いている途中の線（押した所→今の所。スナップ・`Shift`の後の位置）は`InputTracker.getGradientDrawView()`が`#gradientDrag.line`を返し、`main.js`が描画へ渡す。
*   **線を消す再描画**：放す・中断のとき、`InputTracker`は先に`#gradientDrag`を消してから`endGradientDrag(restore)`を呼ぶ。`endGradientDrag`は映していれば1回だけ`updateShapeStyles`を呼ぶ（確定なら最後に映した値をもう一度、中断なら元の値）。この通知の`renderCurrentState`で線が消える（回転の離す・中断で控えを消してから差し替えを通知する今の形と同じ考え方。値は変わらないので記録は増えない）。

### 要件4: 修飾キー
*   **規則の置き場**：`core/GradientToolRules.js`（新規・状態を持たない）。`InputTracker`はイベントから`Shift`（`event.shiftKey`）と刻み（`resolveUnitSnapStep(getUnitSnapStep(), hasCtrlModifier(event))`）を読んで渡すだけ。
*   **ハンドルを引く点**（`resolveGradientHandleDragPoint({ handles, handle, pressPoint, pointer, constrain, step })`）：目標＝押下時のハンドルの位置＋（カーソル−押した所）（つかんだずれを保つ）。基準点＝終点なら押下時の始点、始点なら`startMovesAll`が真（円形の中心）のとき押下時の始点そのもの・偽（線形）のとき押下時の終点。`constrain`が偽なら`roundPointToUnit(目標, step)`（図形の点を打つ位置と同じ）、真なら`roundConstrainedPointFromOriginToUnit(基準点, constrainMoveDirection(目標 − 基準点), step)`（線を引いている途中の付いてくる線の先`#resolveDrawnLineEnd`と同じ順：限定→丸め）。
*   **引き直しの線**（`resolveGradientRedrawLine({ pressPoint, pointer, constrain, step })`）：`start = roundPointToUnit(押した所, step)`、`end`は`constrain`が偽なら`roundPointToUnit(カーソル, step)`、真なら`roundConstrainedPointFromOriginToUnit(start, constrainMoveDirection(カーソル − start), step)`。押した所の丸めも追従のたびのイベントの`Ctrl`で決める。
*   `MoveDirectionRules.constrainMoveDirection`・`UnitSnapRules`の関数は変えない（呼ぶ側の一覧のJSDocだけ直す）。

### 要件5: 表示とカーソル
*   **描く内容を渡す**：`main.js`の`renderCurrentState`は`gradientHandles: resolveGradientHandleView(inputTracker.getMode(), () => shapeStyleEditor.getGradientHandleView())`（`GradientToolRules`。グラデーションのモードのときだけ照会を呼び、ほかのモードは`null`＝別のツールへ切り替えるとハンドルが消える。関数で渡すのは、起動の途中の再描画で後に宣言される`shapeStyleEditor`を参照しないため）と`gradientDrawLine: inputTracker.getGradientDrawView()`を`canvasManager.render`へ渡す。
*   **描き方**（`CanvasManager`。図形・グラデーションのデータの決まりを知らず、渡された位置を描くだけ）：外枠の後・作成中の図形の前に、(a)線（`line`が真なら始点→終点）または輪郭（`ellipse`があれば64分割の閉じた線）を、白の下地（画面上3px）の上に青（`#4a90e2`・画面上1px）で描く、(b)始点のハンドル＝青で塗った丸（直径9px・白の枠1.5px）、終点のハンドル＝白で塗った四角（一辺9px・青の枠1.5px）。(c)引き直しの線は同じ下地と青の破線（画面上`[4, 3]`）。大きさ・線幅は`÷ view.scale`で画面上一定。倍率が正の有限でなければ描かない。
*   **カーソル**（`CursorShapeRules`に`gradientHandle`の入力とグラデーションのモードの枝を足す）：パン中`grabbing`・スペース`grab`（左ドラッグ中を除く）が先。グラデーションのモードでは、`DRAGGING_GRADIENT_HANDLE`なら`move`、`REDRAWING_GRADIENT`なら`crosshair`、`gradientHandle`（カーソルの下のハンドル名）があれば`move`、それ以外は`crosshair`。`InputTracker`はmousemoveで`hitTestGradientHandle`の結果を渡す。
*   **当たり**（`hitTestGradientHandle(handles, point, tolerance)`）：`handles`が`null`なら`null`。始点・終点のうち距離が`tolerance`（`InputTracker.#getWorldHitTolerance()`＝画面上5px）以内のもの、両方なら近い方、同じ距離なら終点（重なっていても引き出せるように）。
*   **見た目とサムネイル**：映すのは`model.updateShapeStyles`（変更通知1回）なので、エディタの画面・図形の一覧のサムネイルは今の`model.onChange`の経路で毎回描き直る（新しい同期の経路は足さない）。

### 要件6: 今までどおり働くこと
*   ほかのツールの判定表・カーソル・ハンドルは変えない（グラデーションの枝・行を足すだけ）。
*   グラデーションのツールの間も選択集合に働く操作を働かせるため、操作モードで受け付けを決めている次の所にグラデーションのモードを加える：
    *   削除（`Delete`・`Backspace`・メニューの「削除」・切り取り）：`InputTracker.canDeleteSelection()`の受理条件を「選択モードまたはグラデーションのモード」にする（`resolveDeleteRoute`は頂点の選択以外を`ITEMS`にするので今のまま）。
    *   `Esc`の選択の解除：`InputTracker.cancelDraftOrClearSelection()`の(4)にグラデーションのモードを加える。
    *   矢印キーの微調整・反転（`Shift`+`H`・`Shift`+`V`）：`core/NudgeTargetRules.resolveNudgeTarget`で`GRADIENT`も`SELECT`と同じく選んでいる図形を対象にする（`TransformInputEditor`の反転・`PositionInputEditor`も同じ規則を読む。頂点の対象`collectVertexTargets`は`'vertices'`だけを使うので変わらない）。
    *   取り消し・やり直しの後の選択の復元：`main.js`の`SnapshotAdapter`の`shouldRestoreSelection`にグラデーションのモードを加える（加えないと、引いたグラデーションを取り消すと選択が外れてハンドルが消える）。
    *   `Ctrl`+`G`（フォルダにまとめる）・`Ctrl`+`Shift`+`G`（解除）：`core/GroupCommandRules.canEditGroups`の受理を「選択モードまたはグラデーションのモード」にする（発注者の決定、2026-12-05。`GroupEditor`のキー・メニューの受理はこの関数を読むので、ほかは変えない）。
    *   図形の一覧のフォルダを作るボタン：`core/GroupCommandRules.resolveFolderButtonAction`で、グラデーションのモードで選んでいるまとまりがあれば`group`（選択モードと同じ）を返す。まとまりが無ければ今のまま`add`（空のフォルダを足すだけ。`addAndSelect`は選択・頂点の選択モードだけのまま）。`Ctrl`+`G`と揃えるため（上と同じ発注者の決定）。図形の一覧の配線`js/wiring/ItemListWiring.js`はこの関数の結果に従うだけなので変えない。
*   変えないもの（5章の懸念に書く）：一覧の行の押下（`ItemListRules`は【関係しない】の図形の一覧のため変えない。グラデーションのモードでは何もしない）、全選択・貼り付け・スポイトの開始（今の`ensureSelectMode`で選択のツールへ切り替わる）。
*   作業データ・書き出し・描き方（`fillCurrentPath`・`CompoundPathRenderer`・`DRAW_SOURCE`）は変えない。直前に使った値（`updateNewShapeStyle`）はグラデーションのドラッグで呼ばない。

### 要件7: 自動テスト
*   `test/edit/FillGradientRules.handles.test.js`（新規）：ハンドルの位置（線形・円形・変形を受けた傾いた値）、ハンドルを引いた値（止める点が動かない・引いた点がカーソル・軸の角度と長さの比を保つ・円形の中心は平行移動・止める点と同じ点は`null`・潰れた値の置き直し・塗りOFFでON）、引き直しの値（真円・直交・押した所と放した所・長さ0は`null`・単色が線形で2色は`planFillTypeChange`と同じ・塗りOFFでON・種類と2色を保つ）、初めの向き・範囲が今と同じ。
*   `test/shapes/FillGradient.agreement.test.js`（更新）：新しい関数の結果を`isFillGradient`が受理すること、ハンドルの位置が正本の空間の`(0, 0)`・`(1, 0)`の写る点と一致すること、相似の当て方が正本の`transformFillGradient`に同じ行列を当てた結果と一致すること。
*   `test/edit/ShapeStyleEditor.gradientDrag.test.js`（新規）：ハンドルを出す条件、引き直しで複数の図形に同じ位置・単色が線形・塗りOFFがON、長さ0は元の値、ハンドルを引く、確定で1件・中断で0件（`HistoryManager`と組み合わせる）、直前に使った値が変わらない、終わりの通知。
*   `test/core/GradientToolRules.test.js`（新規）：当たり、引いている点（つかんだずれ・スナップ・`Ctrl`＝刻み`null`・`Shift`の45°・円形の中心の移動の限定・限定と丸めの順）、引き直しの線、ハンドルを描くか。
*   `test/core/PressActionRules.test.js`（更新）：グラデーションの押下の判定表（ハンドル・図形の上・何も無い所。クリックとドラッグの分かれは閾値の後のclickが受け持つため、判定表の結果は押下だけで決まることを確かめる）。
*   `test/core/CursorShapeRules.test.js`・`InputModes.test.js`・`ToolRules.test.js`・`OptionBarGroupRules.test.js`・`KeyboardShortcuts.group.test.js`（`G`単体）・`NudgeTargetRules.test.js`・`GroupCommandRules.test.js`（`canEditGroups`・`resolveFolderButtonAction`のグラデーションのモード）（更新）。
*   `InputTracker`・`CanvasManager`・`main.js`・`index.html`はテストを置かない（開発資料の「自動テスト」の項。テストプレイで確かめる）。

### 責務の置き場（全体の形）
| 計算・判定・状態 | 置き場 | 理由（importの向き） |
|---|---|---|
| グラデーションの値の形・受理・3つの点の意味（正本） | `shapes/FillGradient.js`（変えない。先頭の「置き場」「写しの一覧」のコメントだけ直す） | 正本は動かさない |
| ハンドルの位置・引いたときの値（形を保つ当て方）・引き直しの値（真円の作り方）・単色からの2色 | `edit/FillGradientRules.js`（足す） | 初めの向き・範囲（同じ作り方にそろえる）の正本と同じファイル。`planFillTypeChange`を同じファイルで呼べる。`core/`は`edit/`を、新しい`edit/`のファイルは`core/`・`shapes/`をimportできない（表を変えると途中のタスクで検査が通らない）ので`InputTracker`へは注入で渡す |
| 反映先の決め方・元の値の控え・映す・戻す（直前に使った値は変えない） | `edit/ShapeStyleEditor.js`（足す） | 塗りの反映先`#styleTargets()`と`#fillExtentBounds`の持ち主。`model.updateShapeStyles`の今の経路 |
| ハンドルの当たり・`Shift`とスナップの当て方・引き直しの線の両端・ハンドルを描くか | `core/GradientToolRules.js`（新規） | `InputModes`・`MoveDirectionRules`・`UnitSnapRules`を使う（`core/`内の規則→規則）。グラデーションの値は知らず、注入された位置（`GradientHandles`）だけを読む |
| 押下で何を始めるか | `core/PressActionRules.js`の`resolveGradientPressAction`（足す） | 押下の判定表の置き場 |
| カーソルの形 | `core/CursorShapeRules.js`（枝を足す） | カーソルの判定表の置き場 |
| 入力の状態の遷移・作業用フィールド・規則と注入の呼び出し・編集操作の開閉 | `core/InputTracker.js` | 計算は持たない（規則と注入へ渡すだけ） |
| ハンドル・引き直しの線を描く | `core/CanvasManager.js` | 渡された位置を描くだけ（データの決まりを知らない） |
| 注入と描く内容の受け渡し | `main.js` | 判定を持たない（モードでの出し分けは`resolveGradientHandleView`） |

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`（操作モード・状態の値、ツールの規則、押下・カーソルの判定表、グラデーションのツールの規則（新規）、微調整の対象の規則、入力の解釈、描画）、`./js/edit/`（グラデーションの規則、スタイルの編集操作）、`./js/shapes/`（グラデーションの正本のコメントのみ）、`./js/main.js`、`./index.html`、`./test/core/`・`./test/edit/`・`./test/shapes/`。
*   **関連する論理クラス**: `InputModes`（`OperationMode`・`InputState`・`CANCELABLE_DRAG_STATES`）、`ToolRules`、`OptionBarGroupRules`、`KeyboardShortcuts`、`PressActionRules`、`CursorShapeRules`、`GradientToolRules`（新規）、`NudgeTargetRules`、`GroupCommandRules`（`canEditGroups`・`resolveFolderButtonAction`と、複合パスのボタンの判定のJSDocの前提の文だけ）、`MoveDirectionRules`・`UnitSnapRules`（JSDocのみ）、`InputTracker`、`CanvasManager`、`FillGradientRules`、`ShapeStyleEditor`、`FillGradient`（コメントのみ）、`main.js`。変えない：`VectorModel`（`updateShapeStyles`を使うだけ）、`CompoundPathRules`（`resolveStyleTargets`を使うだけ）、`ScaleHandleRules`・`VertexHandleRules`・`RotationRules`（グラデーションのモードで出さない今の判定のまま）、`ToolPalette`（`TOOL_IDS`で照合するので変えない）、`ShapeExtentReader`（今の`measureGeometryBounds`の注入で足りる）。

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `core/`：横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー。`core/`内の規則は`InputModes`の値・`ShapeFactory`・ほかの規則のファイルだけをimportし、使われる側が使う側をimportしない。`core/`は`edit/`・`io/`をimportできず、`shapes/`は`ShapeFactory`・`RotationRules`（`ShapeGeometry`の`applyAffineTransformToPoint`）だけ。
    *   `edit/`：図形一式を扱う手順。DOM・図形種別の分岐・操作モードを知らず、`InputTracker`に依存しない。共通プロパティのスタイル7つを読むのは`StylePanelRules`・`ShapeStyleEditor`だけ（`FillGradientRules`は図形のプロパティ名を知らない）。`edit/ → core/`のimportは表の`出元だけ`のファイル（`ShapeStyleEditor`を含む。`FillGradientRules`は含まない）で、`core/`の状態を持たない規則だけ。`VectorModel`・履歴の口は注入で受け取る。`edit/`内のimportは、手順・UIの手順が規則をimportする形と、`StylePanelRules`・`FillGradientRules`→`ColorRules`、`StylePanelRules`→`FillGradientRules`だけ。
    *   `main.js`：インスタンス化・依存の注入・イベントバインド・決められた順の呼び出し。判定ロジックは持たない。
    *   `palette/`：importなしのDOM操作専任（本計画は触らない）。
    *   `shapes/`：`edit/`から`shapes/`をimportできるのは表の`出元だけ`のファイル（`PathJoiner`ほか4つ）だけ。
*   **責務の持ち主（同 2章）**：
    *   グラデーションの値の決まり（種類・色の並び・座標の持ち方・受理）と変形に合わせて動かす計算 → `js/shapes/FillGradient.js`だけ。
    *   グラデーションの初めの向き・範囲の求め方 → `js/edit/FillGradientRules.js`だけ（本計画でハンドルを引く・引き直すときの値を加える。開発資料の更新予定）。
    *   履歴の積み方 → `js/core/HistoryManager.js`の`beginEdit`・`commitEdit`だけ（グラデーションのドラッグは`InputTracker`が閾値の後に`beginEdit`、`#finishLeftDrag`で`commitEdit`）。
    *   再描画・UI同期のきっかけ → `js/main.js`の`renderCurrentState`と各`sync*`関数・`applyMode`・`applyShapeType`だけ（本計画は新しい経路を足さず、`model.onChange`の今の経路で描き直す）。
    *   オプションバーのまとまりの出す・隠す → `js/core/OptionBarGroupRules.js`の`resolveOptionBarGroupVisibility`だけ（`GROUPS_BY_TOOL`に1行足す）。
*   **ソースのコメントの決まり（`js/edit/ShapeStyleEditor.js`のクラスのJSDoc。開発資料には無い）**：直前に使った値（`model.updateNewShapeStyle`）を更新するのは`ShapeStyleEditor`だけ（グラデーションのドラッグでは呼ばない）。
*   **関連ファイルの先頭の責務定義（今）**：
    *   `core/InputModes.js`：入力の状態（InputState）と操作モード（OperationMode）の値の定義だけを持つ。import・DOM・判定を持たない。
    *   `core/ToolRules.js`：ツール（選択・頂点の選択・キャンバス移動・スポイト・図形の種別）の識別子と、操作モード・図形種別・スポイトの待ち受けから押し込みの表示にするツールを求める規則。DOMに触れない（本計画でグラデーションのツールを加える）。
    *   `core/OptionBarGroupRules.js`：オプションバーのまとまりの一覧と、今のツールから出すまとまりを求める規則。
    *   `core/KeyboardShortcuts.js`：キー→操作の対応表とkeydownの受理判定のみ。操作の実体は注入されたコールバックへ委ねる。
    *   `core/PressActionRules.js`：選択モードと頂点の選択のモードで、押下の当たりの結果から何を始めるかを決める判定表（状態を持たない。importなし・DOMなし。本計画でグラデーションのモードを加える）。
    *   `core/CursorShapeRules.js`：操作モード・入力状態・当たり分類からCSS cursor値を決める規則（importは`InputModes`・`ScaleHandleRules`・`RotationRules`のみ。本計画でグラデーションのハンドル名の入力を加える）。
    *   `core/MoveDirectionRules.js`：移動量を横・縦・斜め45°へ限定する規則（importなし）。
    *   `core/UnitSnapRules.js`：スナップ（座標・移動量を刻みの倍数へ丸めること）の規則（importなし。点を打つ位置・移動量・拡大縮小・座標の表示が同じ規則を使う）。
    *   `core/NudgeTargetRules.js`：矢印キーの微調整で動かす対象の決定と鍵の組み立て（importは`InputModes`のみ。本計画でグラデーションのモードを加える）。
    *   `core/GroupCommandRules.js`：フォルダを作る・解除する操作を受け付ける操作モードと、フォルダを作るボタン・複合パスのボタンの動作と状態を判定する。状態を持たず、DOMにも触れない。importするのは`InputModes`のみ（本計画は`canEditGroups`・`resolveFolderButtonAction`にグラデーションのモードを加え、複合パスのボタンの判定のJSDocの前提の文を直すだけ）。
    *   `core/InputTracker.js`：ユーザー入力の解釈とModel・ビュー変換への反映、修飾キーは規則の関数へ渡すことなどにだけ使う、状態依存の操作の公開、編集操作の開始・確定の通知、カーソル形状の適用（判定は規則の関数）。計算・判定表は状態を持たない規則のファイルへ出し、状態の持ち主は動かさない。
    *   `core/CanvasManager.js`：Canvas要素への純粋な描画処理（頂点のハンドル・選択全体の外枠とそのハンドル等を含む）のみ。状態は保持しない（本計画でグラデーションのハンドルと引き直しの線を加える）。
    *   `core/VertexHandleRules.js`：頂点のハンドルを集めて渡す規則（操作モードを引数に取り、出すモードでなければ空。前例として読むだけ）。
    *   `core/CompoundPathRules.js`：`resolveStyleTargets`（選択中の変えられる図形をスタイルの反映先へ読み替える。変えない）。
    *   `core/VectorModel.js`：状態管理と更新通知（`updateShapeStyles`は1回の通知で図形の共通プロパティのスタイルを書く。変えない）。
    *   `shapes/FillGradient.js`：グラデーションの値の形・受理・写し・変形の当て方と描き方の正本（本計画はコメントの「置き場」「写しの一覧」だけ直す）。
    *   `edit/FillGradientRules.js`：塗りの種類の受理・種類と色の読み出し・初めの向き・範囲・切り替え・色の差し替え・スポイトの置き直しの規則。状態を持たずDOMに触れない。importは`./ColorRules.js`だけ。図形のプロパティ名を知らず、規則の側の名前`{gradient, color}`で返す（本計画でハンドルの位置・引いたときの値・引き直しの値を加える）。
    *   `edit/ShapeStyleEditor.js`：オプションバーでの変更とまとめて当てる入口を、選択中で変えられる図形（塗りは塗れる形だけ。複合パスの中は一番下の図形）と直前に使った値へ反映する編集操作、カラーピッカーの開いた記録、覚えている色の保持。DOMに触れない（本計画でキャンバスの上でグラデーションを引く間の記録を加える）。
    *   `js/main.js`：エントリポイントとして生成・注入・イベントバインド・決められた順の呼び出し。判定ロジックは持たない。
    *   `palette/ToolPalette.js`：左のツールバーのボタンのclickと押し込みの表示（識別子の一覧で照合。変えない）。
    *   新規`core/GradientToolRules.js`（予定の責務定義）：グラデーションのツールのハンドルの当たり・引いている点の位置（`Shift`の向きの限定とスナップの当て方）・引き直しの線の両端・ハンドルを描くかを、状態を持たない関数として提供する。importは`InputModes`・`MoveDirectionRules`・`UnitSnapRules`のみ。DOMなし。グラデーションの値は知らず、渡された位置だけを読む。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   **2章 責務の持ち主**の「グラデーションの初めの向き・範囲の求め方 → `js/edit/FillGradientRules.js` だけ」を、「グラデーションの初めの向き・範囲の求め方と、キャンバスの上でハンドルを引く・引き直すときの値の求め方（ハンドルの位置・形を保つ当て方・真円の作り方） → `js/edit/FillGradientRules.js` だけ」にする。
*   **3章 無い機能・やらないこと**の「グラデーションの向き・範囲をキャンバスの上で引いて変えること・数値で入れること（種類を選んだときの初めの向き・範囲に置かれ、形と一緒に動くだけ）、3色以上のグラデーション、線のグラデーション。」を、今の事実に合わせて「グラデーションの向き・範囲を数値で入れること、楕円の縦横の比・傾き・円形の焦点をハンドルで直接変えること、3色以上のグラデーション、線のグラデーション。」にする。
*   1章（層の地図・`import-rules`の表・表で照らせない向き）は変えない（新しいimportは`core/`内の規則→規則と`main.js → core/`だけ）。
*   （各タスクの実行時に影響が判明した場合は、この欄へ追記する）

## 3. タスクリスト
*   [x] タスク1: グラデーションの規則に、ハンドルの位置・引いたときの値・引き直しの値を足す（`FillGradientRules`）
    *   **監査** : あり（新しい規則・形を保つ計算と真円の組み立ての正本）
    *   **対象ファイル** :
        *   `./js/edit/FillGradientRules.js` :（更新）
        *   `./js/shapes/FillGradient.js` :（更新：先頭のコメントの「置き場」「写しの一覧」だけ）
        *   `./test/edit/FillGradientRules.handles.test.js` :（新規）
        *   `./test/shapes/FillGradient.agreement.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり、非公開の`createRoundFillGradient`を作って`createInitialFillGradient`をそれで組み立て直し、`readFillGradientHandleView`・`planFillGradientHandleMove`・`planFillGradientRedraw`とtypedef`FillGradientHandleView`を足す。先頭の責務定義（3行以内）と規則のコメントを直す。まだどこからも使わない。
        *   テストを書く（4章）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク2: スタイルの編集操作に、ハンドルの照会とグラデーションを引く間の記録（映す・戻す）を足す（`ShapeStyleEditor`）
    *   **監査** : あり（新しい仕組み・図形のスタイルの書き換え）
    *   **対象ファイル** :
        *   `./js/edit/ShapeStyleEditor.js` :（更新）
        *   `./test/edit/ShapeStyleEditor.gradientDrag.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、`getGradientHandleView`・`beginGradientDrag`・`previewGradientHandle`・`previewGradientRedraw`・`endGradientDrag`と非公開の記録・反映の補助を足し、先頭の責務定義・クラスのJSDoc・`measureGeometryBounds`のJSDocを直す。まだどこからも使わない。
        *   テストを書く（4章）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク3: グラデーションの操作モード・入力の状態・ツールの識別子・ボタン・オプションバーのまとまりを足す
    *   **監査** : あり（ファイルをまたぐ変更・ツールの追加の手順）
    *   **対象ファイル** :
        *   `./js/core/InputModes.js` :（更新）
        *   `./js/core/ToolRules.js` :（更新）
        *   `./js/core/OptionBarGroupRules.js` :（更新）
        *   `./index.html` :（更新：`#tool-gradient`のボタンだけ）
        *   `./js/main.js` :（更新：`toolActions`と関係するJSDoc・コメントだけ）
        *   `./test/core/InputModes.test.js` :（更新）
        *   `./test/core/ToolRules.test.js` :（更新）
        *   `./test/core/OptionBarGroupRules.test.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。このタスクの後、ボタンでグラデーションのツールに切り替わり、オプションバーにスタイルのまとまりが出る（キャンバスの上ではまだ何も起きない）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク4: グラデーションのツールのキー`G`を足す（`KeyboardShortcuts`）
    *   **監査** : なし（対応表に1行足すだけ）
    *   **対象ファイル** :
        *   `./js/core/KeyboardShortcuts.js` :（更新）
        *   `./test/core/KeyboardShortcuts.group.test.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク5: グラデーションのツールの規則（当たり・引いている点・引き直しの線・描くか）と押下の判定表を足す（`GradientToolRules`・`PressActionRules`）
    *   **監査** : あり（新しい規則のファイル・修飾キーの限定とスナップの当て方）
    *   **対象ファイル** :
        *   `./js/core/GradientToolRules.js` :（新規）
        *   `./js/core/PressActionRules.js` :（更新）
        *   `./js/core/MoveDirectionRules.js` :（更新：`constrainMoveDirection`のJSDocの呼ぶ側だけ）
        *   `./js/core/UnitSnapRules.js` :（更新：`roundPointToUnit`・`roundConstrainedPointFromOriginToUnit`のJSDocの使う側だけ）
        *   `./test/core/GradientToolRules.test.js` :（新規）
        *   `./test/core/PressActionRules.test.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。まだどこからも使わない。
        *   テストを書く（4章）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク6: グラデーションのモードのカーソルを足す（`CursorShapeRules`）
    *   **監査** : あり（判定表の分岐の追加）
    *   **対象ファイル** :
        *   `./js/core/CursorShapeRules.js` :（更新）
        *   `./test/core/CursorShapeRules.test.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク7: グラデーションのモードでも矢印キーの微調整・反転と`Ctrl`+`G`・`Ctrl`+`Shift`+`G`・図形の一覧のフォルダを作るボタンが選んでいるものに働くようにする（`NudgeTargetRules`・`GroupCommandRules`）
    *   **監査** : あり（操作モードの判定の変更が微調整・反転・位置の入力・フォルダにまとめる・解除・フォルダを作るボタンに効く）
    *   **対象ファイル** :
        *   `./js/core/NudgeTargetRules.js` :（更新）
        *   `./js/core/GroupCommandRules.js` :（更新：`canEditGroups`・`resolveFolderButtonAction`とそれらのJSDoc、複合パスのボタンの判定`resolveCompoundButtonState`のJSDocの前提の文だけ）
        *   `./test/core/NudgeTargetRules.test.js` :（更新）
        *   `./test/core/GroupCommandRules.test.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク8: グラデーションのハンドルと引き直しの線を描く（`CanvasManager`）
    *   **監査** : あり（描画層への描く内容の追加。データの決まりを持たないことの確認）
    *   **対象ファイル** :
        *   `./js/core/CanvasManager.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。`render`の引数を省いたときは今と同じ描画になる（このタスクの後も画面は変わらない）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク9: グラデーションのモードのホバー・カーソル・クリックでの選択・削除・`Esc`の選択の解除（`InputTracker`。引く操作はタスク10）
    *   **監査** : あり（入力の解釈の変更）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク10: グラデーションのハンドルを引く・引き直すドラッグ（`InputTracker`）
    *   **監査** : あり（入力の状態の遷移・編集操作の開閉・中断）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。注入の既定は何もしないので、このタスクの後も`main.js`が配線するまで引いても何も変わらない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク11: `main.js`でグラデーションの操作を配線し、ハンドルと引き直しの線を描画へ渡す
    *   **監査** : あり（ファイルをまたぐ配線・取り消しの後の選択の復元）
    *   **対象ファイル** :
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク12: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   2章「開発資料の更新予定」（と各タスクで追記された項目）を確認し、資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方が変わる所だけ今の形を書く。ファイルの責務・決まり・手順はソースのコメントにあるので書かない。Phaseの番号・経緯は書かない）。3章「無い機能・やらないこと」のグラデーションの行を今の事実に合わせて直す。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、この最終タスクのみ明示的な例外とする。
        *   作業レポート（本RES）の詳細作業内容を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。各見出しの「指示」は計画時の詳細な指示で、「作業内容」は実行時に記入する。テストはどれも`node:test`・`node:assert/strict`だけを使い、先頭行に単一責務のJSDoc（3行以内）、補助関数にもJSDocを書く。テストのためにソースを変えない（`export`の追加・private の公開・処理の切り出しをしない）。各タスクの終わりで`node --test`が全件合格し、`node tools/check-rules.js`が通り、画面が起動時にエラーにならないこと。先頭の責務定義は1行目の`/**`から5行目までに閉じる（中身3行以内）。

### タスク1: グラデーションの規則に、ハンドルの位置・引いたときの値・引き直しの値を足す（`FillGradientRules`）
*   **指示** :
    *   `js/edit/FillGradientRules.js`：
        *   先頭の責務定義（3行以内）を次の趣旨に直す：「塗りの種類（単色・線形・円形）の受理、グラデーションの値からの種類・色の読み出し、初めの向き・範囲の求め方、種類の切り替え・色の差し替え・スポイトの置き直しと、キャンバスの上でハンドルを引く・引き直すときに当てる値（ハンドルの位置を含む）の規則を担う。状態を持たずDOMに触れない。」
        *   続く規則のコメントに足す：真円・傾きなしの値の組み立ての正本は非公開の`createRoundFillGradient`（使うのは`createInitialFillGradient`と`planFillGradientRedraw`・`planFillGradientHandleMove`の潰れた値の置き直しだけ）／ハンドルを引いたときの形を保つ当て方の正本は`planFillGradientHandleMove`／3つの点の意味（`origin`・`unitX`・`unitY`）は`shapes/FillGradient.js`の写しで、ハンドルの位置と相似の当て方の一致は`test/shapes/FillGradient.agreement.test.js`が確かめる／`InputTracker`（`core/`）へは`ShapeStyleEditor`と`main.js`の注入を通して渡す（`core/`は`edit/`をimportできない）。importは今のまま（`./ColorRules.js`の2つだけ）。
        *   非公開`createRoundFillGradient(type, stops, origin, unitX, axis)`：`{ type, stops: 各要素を{offset, color}で写した新しい配列, origin: originの写し, unitX: unitXの写し, unitY: { x: origin.x − axis.y, y: origin.y + axis.x } }`を返す（`axis`は`origin→unitX`の向きと長さで、呼ぶ側が渡す。`axis`を画面の座標（yが下向き）で+90°回した同じ長さの軸。中で`unitX − origin`を求め直さない（端数のある外枠で浮動小数の誤差を出さないため）。長さ0の判定はしない）。JSDocに「初めの向き・範囲と引き直しで同じ作り方にそろえる唯一の箇所」と、`axis`を点から求め直さない理由を書く。
        *   `createInitialFillGradient`を、線形は`createRoundFillGradient(type, stops, {x: minX, y: cy}, {x: minX + span, y: cy}, {x: span, y: 0})`、円形は`createRoundFillGradient(type, stops, {x: cx, y: cy}, {x: cx + r, y: cy}, {x: r, y: 0})`で組み立て直す（`unitY`は`{x: minX − 0, y: cy + span}`・`{x: cx − 0, y: cy + r}`になり、端数のある外枠でも今と正確に同じ値・同じキー順。今の`test/edit/FillGradientRules.test.js`・`ShapeStyleEditor.fillGradient.test.js`が通ること）。JSDocの「使うのは…だけ」はそのまま（使い手は変わらない）。
        *   typedef`FillGradientHandleView`：`start`（`{x, y}`。線形の始点・円形の中心＝`origin`）、`end`（`{x, y}`。線形の終点・円形の半径＝`unitX`）、`startMovesAll`（`boolean`。円形なら真＝始点を引くと全体が平行に動く）、`line`（`boolean`。線形なら真＝始点と終点を結ぶ線を描く）、`ellipse`（`{center: {x, y}, axisU: {x, y}, axisV: {x, y}}|null`。円形のとき終わりの色の輪郭＝`center + cosθ·axisU + sinθ·axisV`。`center = origin`、`axisU = unitX − origin`、`axisV = unitY − origin`。線形は`null`）。
        *   `export function readFillGradientHandleView(gradient)`：`null`・`undefined`なら`null`。それ以外は上のtypedefの新しいオブジェクト（点はすべて写し）。
        *   `export function planFillGradientHandleMove(currentColor, currentGradient, handle, point)` → `FillTypePlan|null`：
            *   `currentGradient`が`null`・`undefined`、`handle`が`'start'`・`'end'`以外なら`null`。
            *   円形の`'start'`：3つの点すべてに`point − origin`を足す（`origin`は`point`の写しをそのまま入れる）。
            *   それ以外：`'end'`は`F = origin`・`P = unitX`、線形の`'start'`は`F = unitX`・`P = origin`。`point`が`F`と同じ（`x`・`y`とも等しい）なら`null`。`P`が`F`と同じ（元の値が潰れている）なら、`'end'`は`createRoundFillGradient(type, stops, origin, point, point − origin)`、線形の`'start'`は`createRoundFillGradient(type, stops, point, unitX, unitX − point)`。そうでなければ`k = (point − F) / (P − F)`（複素数の割り算：`d = P − F`、`m = point − F`、`den = d.x² + d.y²`、`kr = (m.x·d.x + m.y·d.y) / den`、`ki = (m.y·d.x − m.x·d.y) / den`）、各点`q`を`F + (kr·(q.x − F.x) − ki·(q.y − F.y), ki·(q.x − F.x) + kr·(q.y − F.y))`へ写す。ただし引いた点`P`の行き先は`point`の写しそのもの、止める点`F`は写しそのものを入れる（浮動小数の誤差を避ける）。
            *   結果は`{ gradient: { type, stops（写し）, origin, unitX, unitY } }`（キー順は正本と同じ）。`currentColor === null`なら`color`に`readGradientStartColor(currentGradient)`を足す。引数を書き換えない。
            *   JSDocに、形（2つの軸の角度・長さの比）を保つこと・円形の中心は平行移動・`null`の意味（その追従では変えない）・塗りOFFでONにする理由（小パネルで種類を選んだときと同じく、変えても見えないのを避ける）を書く。
        *   `export function planFillGradientRedraw(currentColor, currentGradient, start, end, bounds, fallbackColor)` → `FillTypePlan|null`：
            *   `start`と`end`が同じ点なら`null`（長さ0。その追従では変えない）。
            *   `currentGradient`が`null`・`undefined`（単色）：`base = planFillTypeChange(currentColor, null, 'linear', bounds, fallbackColor)`、結果は`{ gradient: createRoundFillGradient('linear', base.gradient.stops, start, end, end − start) }`に、`base`が`color`を持てば`color`を足す（2色・塗りONの決め方を別に書かない）。
            *   グラデーション：`{ gradient: createRoundFillGradient(currentGradient.type, currentGradient.stops, start, end, end − start) }`、`currentColor === null`なら`color`に始まりの色を足す。
            *   JSDocに、真円・傾きなし（2つの軸が直交・同じ長さ）・線形は`start`が始点・`end`が終点・円形は`start`が中心で`end`までが半径・種類と2色は図形ごとのまま・単色は線形になる・`bounds`と`fallbackColor`は単色のときだけ使う、を書く。
    *   `js/shapes/FillGradient.js`：先頭の決まりのコメントの「■ 置き場」に「キャンバスの上でハンドルを引く・引き直すときの値は edit/FillGradientRules.js」を、「■ 写しの一覧」の`edit/FillGradientRules.js`の項に「ハンドルの位置（`origin`・`unitX`）・ハンドルを引いたときの相似の当て方・真円の組み立て」を足す（コードは変えない）。
    *   `test/edit/FillGradientRules.handles.test.js`（新規）：
        *   `readFillGradientHandleView`：`null`→`null`。線形→`start = origin`・`end = unitX`・`line: true`・`ellipse: null`・`startMovesAll: false`。円形→`line: false`・`ellipse`の`center`・`axisU`・`axisV`・`startMovesAll: true`。変形を受けた傾いた値（2つの軸が直交でない値）でも点をそのまま返す。戻り値の点が元の値と別のオブジェクト。
        *   `planFillGradientHandleMove`：線形の終点→`origin`が変わらず`unitX`が`point`と等しい、`unitY − origin`の`unitX − origin`に対する角度と長さの比が変わらない（傾いた値でも。誤差`1e-9`）。線形の始点→`unitX`が変わらず`origin`が`point`。円形の始点→3点が同じだけ動く。円形の終点→`origin`が変わらない。`point`が止める点と同じ→`null`。潰れた値（`origin`と`unitX`が同じ）の終点→真円（`unitY − origin`が`unitX − origin`を+90°回した値）。`currentColor === null`→`color`が始まりの色、文字列→`color`のキーなし。2色・種類が変わらない。`null`のグラデーション・不正な`handle`→`null`。引数を書き換えない。
        *   `planFillGradientRedraw`：線形・円形とも`origin = start`・`unitX = end`・`unitY − origin`が直交で同じ長さ。長さ0→`null`。単色→線形で、2色と`color`が`planFillTypeChange(…, 'linear', …)`の結果と同じ（塗りOFFなら`color`あり）。グラデーションの図形→種類と2色を保ち、塗りOFFなら`color`が始まりの色。同じ`start`・`end`を別の図形の値へ当てると`origin`・`unitX`・`unitY`が同じ。
        *   `planFillTypeChange`（単色→線形・円形）・`placeSampledFillGradient`の結果が今と同じ値（`createInitialFillGradient`の組み立て直しで変わらないこと。既存のテストに同じ確かめがあれば重ねない）。端数のある外枠（例：`{minX: 0.1, minY: 0.3, maxX: 0.3, maxY: 0.7}`）で、線形の`unitY`が`{x: minX, y: cy + span}`、円形の`unitY`が`{x: cx, y: cy + r}`と`assert.deepStrictEqual`で正確に等しい（今の式の値。`span`・`r`・`cx`・`cy`はテストの中で今と同じ式で求める）。
    *   `test/shapes/FillGradient.agreement.test.js`（更新）：先頭の責務の写しの一覧に新しい関数を足し、「edit/FillGradientRules.jsが作る値の受理」に`planFillGradientHandleMove`・`planFillGradientRedraw`の結果の`gradient`を`isFillGradient`が受理するケースを足す。新しい`describe`で、(a)`readFillGradientHandleView`の`start`・`end`が、正本の空間の`(0, 0)`・`(1, 0)`が写る点（`origin + u·(unitX − origin) + v·(unitY − origin)`）と一致する（`transformFillGradient`で傾けた値で）、(b)`planFillGradientHandleMove`の終点の結果が、同じ相似の行列（`a = kr, b = ki, c = −ki, d = kr, e = F.x − kr·F.x + ki·F.y, f = F.y − ki·F.x − kr·F.y`）を`transformFillGradient`に当てた結果と一致する（誤差`1e-9`）ことを確かめる。
*   **作業内容** :
    *   `js/edit/FillGradientRules.js`：先頭の責務定義（2行）と規則のコメントを直した。非公開`createRoundFillGradient(type, stops, origin, unitX, axis)`を作り、`createInitialFillGradient`をそれで組み立て直した（`axis`を直接渡すので端数のある外枠でも今と正確に同じ値・同じキー順）。typedef`FillGradientHandleView`と、`readFillGradientHandleView`・`planFillGradientHandleMove`・`planFillGradientRedraw`を足した（importは今のまま。まだどこからも使わない）。
    *   `js/shapes/FillGradient.js`：先頭のコメントの「置き場」「写しの一覧」だけ直した（コードは変えない）。
    *   `test/edit/FillGradientRules.handles.test.js`（新規・22件）と`test/shapes/FillGradient.agreement.test.js`（受理のケースと、ハンドルの位置・相似の当て方の一致の`describe`を足した）。
    *   `node --test`全件合格（5120件）、`node tools/check-rules.js`合格。

### タスク2: スタイルの編集操作に、ハンドルの照会とグラデーションを引く間の記録（映す・戻す）を足す（`ShapeStyleEditor`）
*   **指示** :
    *   importに`./FillGradientRules.js`の`readFillGradientHandleView`・`planFillGradientHandleMove`・`planFillGradientRedraw`を足す（`edit/`内の手順→規則の形。表は変わらない）。
    *   先頭の責務定義（3行以内に収める）に「キャンバスの上でグラデーションの向き・範囲を引く間の記録（ハンドルの照会・映す・戻す）」を足す。クラスのJSDocに次を書く：反映先はハンドルの照会も引き直しも`#styleTargets()`（塗りの反映先）で、ハンドルを出すのは反映先`shapes`・`fillShapes`がちょうど1つで`fillGradient`が`null`でないときだけ／引く間は編集操作を開かずに`model.updateShapeStyles`で映し、編集操作の開閉は呼び出し側（`InputTracker`。閾値を超えた後に`beginEdit`、放す・中断の後に`commitEdit`）が持つ／`beginGradientDrag`は呼び出し側の`beginEdit`より前に呼ぶ（冒頭のカラーピッカーの暗黙の確定が記録を作り得るため）／直前に使った値は変えない／値の規則は`FillGradientRules`。`measureGeometryBounds`のJSDoc（クラス・コンストラクタ・フィールド）の「呼ぶのは…だけ」に「グラデーションの引き直しを始めるとき（単色の塗りの反映先だけ）」を足す。
    *   typedef`GradientDragSession`：`entries`（`Array<{shape: object, color: (string|null), gradient: (object|null), bounds: (object|null)}>`。開始時の塗りの反映先の図形のインスタンスと元の`fillColor`・`fillGradient`、単色の図形だけ`#fillExtentBounds`の外枠、ほかは`null`）、`fallbackColor`（`getPanelView().fill.color`）、`applied`（`boolean`。一度でも映したか）。フィールド`#gradientDrag = null`。
    *   `getGradientHandleView()`：`#styleTargets()`の`shapes.length === 1`かつ`fillShapes.length === 1`かつ`selectFillGradientShapes(fillShapes).length === 1`のときだけ`readFillGradientHandleView(fillShapes[0].fillGradient)`、それ以外は`null`。図形・直前に使った値・覚えている色を変えない（`getPanelView`を呼ばない）。
    *   `beginGradientDrag()` → `boolean`：冒頭で`#finishColorEdit()`。`#styleTargets().fillShapes`が0なら`#gradientDrag = null`で`false`。そうでなければ`fallbackColor = this.getPanelView().fill.color`、`entries`を作って`#gradientDrag`に入れ（先に残っていた記録は捨てる）`true`。
    *   `previewGradientHandle(handle, point)` → `boolean`：記録が無い、`entries`がちょうど1つでない、その`gradient`が`null`なら`false`。記録の図形が`getShapes()`に1つでも無ければ記録を捨てて`false`（`#isSessionIntact`と同じ見方。共通の非公開の補助にしてよい）。そうでなければ`#applyGradientPlans((entry) => planFillGradientHandleMove(entry.color, entry.gradient, handle, point))`して`true`。
    *   `previewGradientRedraw(start, end)` → `boolean`：記録が無ければ`false`。入れ替わりの見方は上と同じ。`#applyGradientPlans((entry) => planFillGradientRedraw(entry.color, entry.gradient, start, end, entry.bounds, session.fallbackColor))`して`true`。
    *   非公開`#applyGradientPlans(planOf)`：各`entry`について`plan = planOf(entry)`、`style = plan === null ? { fillGradient: entry.gradient, fillColor: entry.color } : { fillGradient: plan.gradient, fillColor: Object.hasOwn(plan, 'color') ? plan.color : entry.color }`を作り、`model.updateShapeStyles`へ1回で渡し、`applied = true`。（元の値から毎回求めるので重ねて映しても崩れない。`null`の図形は元の値へ戻す。）
    *   `endGradientDrag(restore)` → `boolean`：記録が無ければ`false`。記録を外す。`applied`が真で入れ替わっていなければ、`restore`が真なら元の値（`{fillGradient: entry.gradient, fillColor: entry.color}`）を、偽なら今の図形の値（`{fillGradient: shape.fillGradient, fillColor: shape.fillColor}`）を`updateShapeStyles`へ1回で渡す。JSDocに「確定でも通知を1回起こすのは、呼び出し側が引き直しの線の控えを消してから呼び、この通知の描き直しで線を消すため（値は変わらないので記録は増えない）」と書く。`true`を返す。
    *   どのメソッドも`updateNewShapeStyle`を呼ばず、`#recordEdit`（`beginEdit`・`commitEdit`）も呼ばない（`beginGradientDrag`冒頭の`#finishColorEdit`を除く）。
    *   `test/edit/ShapeStyleEditor.gradientDrag.test.js`（新規。`ShapeStyleEditor.fillGradient.test.js`と同じく実物の`VectorModel`・`SnapshotAdapter`・`HistoryManager`・`SpriteSerializer.computeShapesGeometryBounds`を組み合わせる）：
        *   `getGradientHandleView`：グラデーションの四角1つ→`start`・`end`が`origin`・`unitX`。単色1つ・選択なし・グラデーション2つ・グラデーションの四角と開いた線→`null`。複合パスの中の図形を選ぶ→一番下の図形の値。
        *   `beginGradientDrag`：選択なし・開いた線だけ→`false`で、続く`previewGradientRedraw`も`false`。
        *   引き直し：線形・円形・単色・塗りOFFの単色の4つの四角を選び`previewGradientRedraw`→種類は線形・円形・線形・線形、2色はグラデーションの図形は元のまま・単色は始まり＝塗りの色と同じ色のアルファ0、塗りOFFの図形の`fillColor`が文字列、4つの`origin`・`unitX`・`unitY`が同じで直交・同じ長さ。続けて長さ0の`previewGradientRedraw`→全部が元の値（`fillColor`の`null`も戻る）。
        *   ハンドル：グラデーションの四角1つで`previewGradientHandle('end', point)`→`unitX`が`point`・`origin`は変わらない。2つ選んでいると`false`。
        *   記録：`beginGradientDrag`→`history.beginEdit()`→`previewGradientRedraw`2回→`endGradientDrag(false)`→`history.commitEdit()`で取り消しが1件（`canUndo()`が真、`undo()`で元の値、もう一度`canUndo()`が偽）。`endGradientDrag(true)`の後の`commitEdit()`は記録しない（`canUndo()`が偽）・値が元に戻る。
        *   直前に使った値（`model.getNewShapeStyle()`）が引き直しの前後で同じ。
        *   `endGradientDrag(false)`で`model.onChange`が1回呼ばれ値は変わらない。記録が無いときの`endGradientDrag`・`previewGradientHandle`は`false`。
*   **作業内容** :
    *   `js/edit/ShapeStyleEditor.js`：先頭の責務定義（3行以内）・クラスのJSDoc・`measureGeometryBounds`のJSDoc（クラス・コンストラクタ）を直した。importに`readFillGradientHandleView`・`planFillGradientHandleMove`・`planFillGradientRedraw`を足した。typedef`GradientDragSession`・フィールド`#gradientDrag`、`getGradientHandleView`・`beginGradientDrag`・`previewGradientHandle`・`previewGradientRedraw`・`endGradientDrag`と非公開`#applyGradientPlans`を足した（`#isSessionIntact`の引数のJSDocだけ両方の記録を受けるよう直した）。`updateNewShapeStyle`・`#recordEdit`は呼ばない。まだどこからも使わない。
    *   `test/edit/ShapeStyleEditor.gradientDrag.test.js`（新規・12件）。
    *   `node --test`全件合格（5132件）、`node tools/check-rules.js`合格。

### タスク3: グラデーションの操作モード・入力の状態・ツールの識別子・ボタン・オプションバーのまとまりを足す
*   **指示** :
    *   `js/core/InputModes.js`：
        *   `OperationMode`に`GRADIENT: 'gradient'`を足す。JSDocに「GRADIENT: グラデーションのモード（反映先のグラデーションのハンドルを引く・ハンドル以外を引いて引き直す・クリックで選ぶ。外枠・回転の範囲・頂点のハンドルは出さない）」と、ツールパレットの対応にグラデーションのボタンを足す。選択集合に働く操作が働く旨（頂点の選択モードの行と同じ形）を書く。
        *   `InputState`に`DRAGGING_GRADIENT_HANDLE: 'DRAGGING_GRADIENT_HANDLE'`（グラデーションのモードでハンドルを押下・ドラッグ中。閾値以前を含む）と`REDRAWING_GRADIENT: 'REDRAWING_GRADIENT'`（グラデーションのモードでハンドル以外を押下・ドラッグし、引き直している状態。閾値以前を含む）を足し、JSDocに「頂点のハンドルのDRAGGING_HANDLEに載せない理由：端点への吸い付き・頂点の位置の控えと混ざるため」を書く。
        *   `CANCELABLE_DRAG_STATES`へ2つを足す（並びは`SCALING_SELECTION, ROTATING_SELECTION, DRAGGING_GRADIENT_HANDLE, REDRAWING_GRADIENT`）。
    *   `js/core/ToolRules.js`：`TOOL_IDS`を`[SELECT, VERTEX, PAN, EYEDROPPER_TOOL_ID, GRADIENT, ...SHAPE_TYPES]`にする（スポイトの次）。`resolveActiveTool`に`GRADIENT`→`OperationMode.GRADIENT`を足す。先頭の責務定義・`TOOL_IDS`・`resolveActiveTool`のJSDocのツールの一覧・識別子の約束・`#tool-gradient`を直す（図形種別に`'gradient'`の名前を足さない旨も）。
    *   `js/core/OptionBarGroupRules.js`：`GROUPS_BY_TOOL`に`[OperationMode.GRADIENT]: Object.freeze(['style'])`を足し、直前のJSDocのツールの一覧を直す。
    *   `index.html`：`#tool-eyedropper`の次に`<button type="button" id="tool-gradient" class="tool-btn icon-btn" title="グラデーション (G)">◐</button>`を足す（仮のアイコン。ほかのボタンと同じ形）。
    *   `js/main.js`：`toolActions`に`[OperationMode.GRADIENT]: () => selectModeTool(OperationMode.GRADIENT)`を足す（スポイトの次の位置）。`toolActions`のJSDoc、`applyMode`・`selectModeTool`の`@param`の型（`'select'|'vertex'|'create'|'pan'|'gradient'`）、左のツールバーの配線のコメント（「選択・頂点の選択・キャンバス移動・スポイト・SHAPE_TYPES」）を直す。ほかは変えない。
    *   テスト：`test/core/InputModes.test.js`の`CANCELABLE_DRAG_STATES`の期待を4つにし、`OperationMode.GRADIENT`の値と2つの状態の値を確かめるケースを足す。`test/core/ToolRules.test.js`の`TOOL_IDS`の並び（`'gradient'`が5番目）・`TOOL_IDS[4] === OperationMode.GRADIENT`・`resolveActiveTool(OperationMode.GRADIENT, …)`が`'gradient'`のケースを足す（「全操作モード」のループは今のままで通ること）。`test/core/OptionBarGroupRules.test.js`の期待の表（ツールの識別子ごとと、全操作モードのループ）にグラデーション→`['style']`を足す。
*   **作業内容** :
    *   `js/core/InputModes.js`：`OperationMode.GRADIENT`、`InputState.DRAGGING_GRADIENT_HANDLE`・`REDRAWING_GRADIENT`を足し、`CANCELABLE_DRAG_STATES`を4つにした。JSDoc（ツールパレットの対応・選択集合に働く操作・DRAGGING_HANDLEに載せない理由）を直した。
    *   `js/core/ToolRules.js`：`TOOL_IDS`にスポイトの次で`OperationMode.GRADIENT`を足し、`resolveActiveTool`に`GRADIENT`→`'gradient'`を足した（スポイトの待ち受けが優先）。責務定義・JSDocを直した。
    *   `js/core/OptionBarGroupRules.js`：`GROUPS_BY_TOOL`に`GRADIENT`→`['style']`を足した。
    *   `index.html`：`#tool-gradient`（`◐`）をスポイトの次に足した。`js/main.js`：`toolActions`に1行と、関係するJSDoc・コメントの直し（コードはそれだけ）。
    *   テスト：`InputModes.test.js`・`ToolRules.test.js`・`OptionBarGroupRules.test.js`を更新。
    *   `node --test`全件合格（5136件）、`node tools/check-rules.js`合格。
    *   通しの監査の指摘で`index.html`の上の2つのコメント（左のツールバーのまとまりの一覧、2行目の幅の見積もりのスタイルだけのツールの一覧）にグラデーションを足して直した（コードは変えていない）。

### タスク4: グラデーションのツールのキー`G`を足す（`KeyboardShortcuts`）
*   **指示** :
    *   `js/core/KeyboardShortcuts.js`の対応表のモード切り替えの行（`KeyA`の次）に`{ codes: ['KeyG'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, action: 'setMode', arg: OperationMode.GRADIENT }`を足す。表の直前のJSDocの`KeyG`の行を「KeyGはctrlの値でG単体（ctrl: false・FORBIDDEN。グラデーションのモードへの切り替え）とCtrl付きに分かれ、Ctrl付きはShiftの有無でCtrl+G（FORBIDDEN。フォルダにまとめる）とCtrl+Shift+G（REQUIRED。フォルダの解除）に排他的に分かれる（Shift+Gは一致しない）」に直す。`main.js`の`setMode`の注入は`selectModeTool`を呼ぶので変えない。
    *   `test/core/KeyboardShortcuts.group.test.js`：「G 単体・Shift+G・Alt付きは一致せず…」から`{ code: 'KeyG' }`を外し、`G`単体は`setMode`だけを呼び`preventDefault`するケースを足す（引数の`OperationMode.GRADIENT`も確かめる）。今の記録の補助`createRecordingActions`・`press`は名前だけを控え引数を控えないが、これらは変えない。引数は、新しいケースの中だけで引数を控える注入（`isDragging`・`isCancelableDrag`は`false`を返し、ほかは呼んだ名前と引数を控えて`true`を返す）を作って`new KeyboardShortcuts(…)`に渡し、登録された`keydownHandler`へ`{ code: 'KeyG' }`のイベントを送って確かめる（注入の関数にもJSDocを書く。`OperationMode`のimportを足す）。先頭の責務の1行も直す。
*   **作業内容** :
    *   `js/core/KeyboardShortcuts.js`：対応表の`KeyA`の次に`G`単体（`ctrl: false`・`FORBIDDEN`・`setMode`・`OperationMode.GRADIENT`）を1行足し、表の直前のJSDocの`KeyG`の行を指示のとおり直した。追加仕様：`Esc`で中断できるドラッグの列挙（先頭の責務、`isCancelableDrag`のJSDoc、`cancel`のJSDoc、`findCancelableDragBinding`・クラスのJSDoc、`keydownHandler`の手順2b・3・5と手順3のコメント、`#findBinding`のJSDoc）を、グラデーションのハンドルを引く・引き直すドラッグを含む形（「Escで中断できるドラッグ（…＝`InputModes`の`CANCELABLE_DRAG_STATES`）・一覧の行のドラッグ」）に直した。コードの動きは変えていない。
    *   `test/core/KeyboardShortcuts.group.test.js`：先頭の責務を直し、`OperationMode`のimportと引数を控える注入`createArgRecordingActions`（JSDoc付き）を足した。`G`単体は`setMode`だけを`OperationMode.GRADIENT`で呼び`preventDefault`するケースを足し、不一致のケースから`{ code: 'KeyG' }`を外した（Shift+G・Alt付きは不一致のまま）。
    *   開発資料への影響：なし（キーの一覧は開発資料に無い。`index.html`のtitle・メニューのキー表示はタスク3以降の別作業）。

### タスク5: グラデーションのツールの規則（当たり・引いている点・引き直しの線・描くか）と押下の判定表を足す（`GradientToolRules`・`PressActionRules`）
*   **指示** :
    *   `js/core/GradientToolRules.js`（新規）：
        *   先頭の責務定義：2章「参照する責務」の予定のとおり（3行以内）。続くコメントに置き場所の理由（`InputTracker`はDOMに依存しテストできないので計算を出す／`core/`は`edit/`をimportできないので、グラデーションの値からハンドルの位置を求めるのは`edit/FillGradientRules.js`で、本ファイルは`main.js`の注入で渡された位置だけを読む）を書く。
        *   importは`./InputModes.js`の`OperationMode`、`./MoveDirectionRules.js`の`constrainMoveDirection`、`./UnitSnapRules.js`の`roundPointToUnit`・`roundConstrainedPointFromOriginToUnit`だけ。
        *   typedef`GradientHandles`：`start`・`end`（`{x, y}`）・`startMovesAll`（`boolean`）。「`edit/FillGradientRules.js`の`FillGradientHandleView`のうち本ファイルが読む部分（ほかのキーは読まない）」と書く。
        *   `export function hitTestGradientHandle(handles, point, tolerance)` → `'start'|'end'|null`：`handles`が`null`・`undefined`、`tolerance`が有限の0以上でなければ`null`。始点・終点への距離（`Math.hypot`）が`tolerance`以下のもの。両方なら近い方、同じ距離なら`'end'`（重なっていても終点を引き出せる）。
        *   `export function resolveGradientHandleDragPoint({ handles, handle, pressPoint, pointer, constrain, step })` → `{x, y}`：2章 要件4の式。`handles[handle]`を押下時のハンドルの位置として、目標＝それ＋（`pointer − pressPoint`）。基準点は`handle === 'end'`なら`handles.start`、`'start'`なら`handles.startMovesAll ? handles.start : handles.end`。`constrain`が偽なら`roundPointToUnit(目標, step)`、真なら`roundConstrainedPointFromOriginToUnit(基準点, constrainMoveDirection(目標.x − 基準点.x, 目標.y − 基準点.y), step)`。新しいオブジェクトを返し引数を書き換えない。JSDocに、限定→丸めの順が線を引いている途中の付いてくる線の先（`InputTracker.#resolveDrawnLineEnd`）と同じこと、`step`が`null`（スナップOFF・`Ctrl`の間）なら丸めないこと、円形の中心は押下時の中心からの移動の向きを限定することを書く。
        *   `export function resolveGradientRedrawLine({ pressPoint, pointer, constrain, step })` → `{start, end}`：`start = roundPointToUnit(pressPoint, step)`、`end`は`constrain`が偽なら`roundPointToUnit(pointer, step)`、真なら`roundConstrainedPointFromOriginToUnit(start, constrainMoveDirection(pointer.x − start.x, pointer.y − start.y), step)`。
        *   `export function resolveGradientHandleView(mode, readView)` → 照会の結果`|null`：`mode === OperationMode.GRADIENT`のときだけ`readView()`を呼んでその結果を返し、それ以外は呼ばずに`null`（`VertexHandleRules.collectVertexHandles`と同じく、出すモードの判定を`main.js`に書かないため。関数で受けるのは、ほかのモードで照会を呼ばないため）。
    *   `js/core/PressActionRules.js`：
        *   先頭の責務定義（3行以内）を「選択モード・頂点の選択のモード・グラデーションのモードのそれぞれで、押下の当たりの結果から何の操作を始めるかを決める判定表を、状態を持たない関数として提供する。選択モードの外枠のハンドルは第3引数、回転の範囲は第4引数で受け判定表の先頭の行として扱う。引数を書き換えない。importなし・DOMなし。」の趣旨に直す。
        *   typedef`GradientPressAction`：`{ type: 'dragGradientHandle', handle: 'start'|'end' }`／`{ type: 'redrawGradient' }`。
        *   `export function resolveGradientPressAction(gradientHandle)`：`'start'`・`'end'`なら`{ type: 'dragGradientHandle', handle }`、それ以外（`null`など＝図形の上・何も無い所）は`{ type: 'redrawGradient' }`（新しいオブジェクト。`null`は返さない）。JSDocに2章の道筋の表の要点（図形の上と何も無い所を分けない理由：反映先は押した図形ではなく今の選択で、閾値以内で離したときの選択は離した後のclickが受け持つ／範囲選択・本体の移動は始めない／`Shift`・`Ctrl`・`Alt`は見ない／選択・頂点の選択の表との違い）を書く。今の`resolvePressAction`のJSDocの「押下時の分岐の表を変えるときは本ファイルの…だけを変える」に新しい関数を足す。
    *   `js/core/MoveDirectionRules.js`：`constrainMoveDirection`のJSDocの「呼ぶのは…だけ」にグラデーションのツール（`GradientToolRules`の引いている点・引き直しの線）を足す。`js/core/UnitSnapRules.js`：(a)`roundPointToUnit`・(e)`roundConstrainedPointFromOriginToUnit`のJSDocの使う側に、グラデーションのツールの引いている点を足す（コードは変えない）。
    *   `test/core/GradientToolRules.test.js`（新規）：
        *   `hitTestGradientHandle`：`null`→`null`、始点だけ・終点だけ・外れ、両方当たり近い方、同じ距離で`'end'`、境界（ちょうど`tolerance`）は当たり、`tolerance`が負・`NaN`なら`null`。
        *   `resolveGradientHandleDragPoint`：つかんだずれを保つ（`pressPoint`とハンドルの位置が違う）、`step = 10`で丸め、`step = null`（`Ctrl`）で丸めない、線形の終点を`Shift`で斜めへ引くと`|dx| === |dy|`（基準点は始点）、線形の始点の`Shift`の基準点が終点、円形（`startMovesAll: true`）の始点の`Shift`は押下時の始点からの移動が横・縦・45°、`Shift`と丸めの同時（基準点が刻みの倍数なら結果も倍数で45°が崩れない）。引数を書き換えない。
        *   `resolveGradientRedrawLine`：`start`が丸めた押した所、`end`の丸め・`Shift`の45°・`step = null`で丸めない。
        *   `resolveGradientHandleView`：`GRADIENT`で`readView`の結果、ほかの全モード（`OperationMode`の値すべて）で`null`かつ`readView`を呼ばない。
    *   `test/core/PressActionRules.test.js`（更新）：`resolveGradientPressAction`の`'start'`・`'end'`・`null`・`undefined`の結果と、毎回新しいオブジェクトを返すこと。
*   **作業内容** :
    *   `js/core/GradientToolRules.js`を新規作成（`hitTestGradientHandle`・`resolveGradientHandleDragPoint`・`resolveGradientRedrawLine`・`resolveGradientHandleView`、typedef`GradientHandles`）。importは`InputModes`・`MoveDirectionRules`・`UnitSnapRules`のみ。置き場所の理由をコメントに記載。
    *   `PressActionRules.js`に`resolveGradientPressAction`とtypedef`GradientPressAction`を追加し、先頭の責務定義・`resolvePressAction`のJSDocの変更先の一覧を直した。
    *   `MoveDirectionRules.js`・`UnitSnapRules.js`はJSDocの使う側だけを追記（コード不変）。
    *   `test/core/GradientToolRules.test.js`（新規）・`test/core/PressActionRules.test.js`（更新）を追加。`node --test`全件合格（5159）、`node tools/check-rules.js`合格。まだどこからも使わない。

### タスク6: グラデーションのモードのカーソルを足す（`CursorShapeRules`）
*   **指示** :
    *   typedef`CursorShapeInput`に`gradientHandle`（`string|null`、省略可。カーソルの下のグラデーションのハンドル名）を足し、`isLeftDragState`の説明の状態の一覧に`DRAGGING_GRADIENT_HANDLE`・`REDRAWING_GRADIENT`を足す。
    *   `resolveCursorShape`の`(2)キャンバス移動モード`の次に「(2b)グラデーションのモード → `DRAGGING_GRADIENT_HANDLE`なら`'move'`、`REDRAWING_GRADIENT`なら`'crosshair'`、`gradientHandle`が文字列なら`'move'`、それ以外は`'crosshair'`（`isPickingShape`・`isSelected`・`hit`は見ない）」を足し、判定順のJSDoc・戻り値の型・`(3)`の説明（ここへ来るのは上の分岐に無いモード）を直す。「ツールごとにカーソルの形を変えない」の記述を、グラデーションのモードの枝が例外であることが分かる形に直す。
    *   `test/core/CursorShapeRules.test.js`（更新）：グラデーションのモードのIDLEで当たりなし・図形の上→`crosshair`、`gradientHandle: 'start'`→`move`、`DRAGGING_GRADIENT_HANDLE`→`move`、`REDRAWING_GRADIENT`→`crosshair`、パン中→`grabbing`、スペース押下で左ドラッグでない→`grab`、スペース押下でも`isLeftDragState: true`なら`move`／`crosshair`のまま。選択モードで`gradientHandle`を渡しても今の結果のまま。
*   **作業内容** :
    *   `CursorShapeRules.js`：`CursorShapeInput`に`gradientHandle`を足し、左ドラッグ状態の説明に2つの状態を足した。`resolveCursorShape`に、キャンバス移動の次（頂点の選択の前）へグラデーションのモードの枝(2b)（`DRAGGING_GRADIENT_HANDLE`→`move`、`REDRAWING_GRADIENT`→`crosshair`、`gradientHandle`が文字列→`move`、それ以外→`crosshair`）を足した。判定順・(3)の説明・「ツールごとに変えない」の例外をJSDocへ反映。
    *   `CursorShapeRules.test.js`にグラデーションのモードのテストを追加。`node --test`（当該ファイル54件）合格、`node tools/check-rules.js`合格。

### タスク7: グラデーションのモードでも矢印キーの微調整・反転と`Ctrl`+`G`・`Ctrl`+`Shift`+`G`・図形の一覧のフォルダを作るボタンが選んでいるものに働くようにする（`NudgeTargetRules`・`GroupCommandRules`）
*   **指示** :
    *   `resolveNudgeTarget`の最初の分岐を`(mode === OperationMode.SELECT || mode === OperationMode.GRADIENT) && selectedIds.length > 0`にする。JSDoc（「`SELECT`・`GRADIENT`では図形の選択だけを、`VERTEX`では頂点の選択だけを見る」）と、理由（グラデーションのツールの間も選択集合に働く操作を働かせる。反転・位置の入力・頂点の対象の規則も同じ関数を読む）を書く。
    *   `test/core/NudgeTargetRules.test.js`（更新）：`GRADIENT`で図形を選んでいれば`shapes`、図形0件（頂点の選択があっても）なら`null`。`CREATE`・`PAN`の今のケースは変えない。
    *   `js/core/GroupCommandRules.js`：`canEditGroups`を`mode === OperationMode.SELECT || mode === OperationMode.GRADIENT`にする。JSDocの「（選択モードだけ）」を「（選択モードとグラデーションのモード）」に直し、理由（グラデーションのツールの間も選択集合に働く操作を働かせる。キー・メニューの受理は`GroupEditor`がこの関数を読む）を書く。
    *   `js/core/GroupCommandRules.js`：`resolveFolderButtonAction`の`group`の分岐を`(mode === OperationMode.SELECT || mode === OperationMode.GRADIENT) && hasUnits`にする（`addAndSelect`の分岐（選択・頂点の選択モード）は変えない。グラデーションのモードでまとまりが無ければ今のまま`add`）。JSDocの「選択モードでまとまりがあれば group」を「選択モード・グラデーションのモードでまとまりがあれば group」に直し、理由（`Ctrl`+`G`と同じく、グラデーションのツールの間も選択集合に働く操作を働かせる）を書く。図形の一覧の配線`js/wiring/ItemListWiring.js`は結果に従うだけなので変えない。
    *   `js/core/GroupCommandRules.js`：複合パスのボタンの判定`resolveCompoundButtonState`のJSDocの前提の文「操作モードは見ない（フォルダを選べるのは選択・頂点の選択モードだけで、ほかのモードでは選択が空になり groupId が null になるため）」を、事実に合わせて直す：フォルダが選ばれ得るのは選択・頂点の選択モードと、グラデーションのモードで`Ctrl`+`G`（または上のフォルダを作るボタン）でまとめた直後（`js/edit/GroupEditor.js`の`groupSelection`が`selectsNewGroups: true`でできたフォルダを選ぶ）で、どのモードでも「選んでいるまとまりがちょうど1つで選んでいるフォルダに入っている」かだけで決めればよいので操作モードは見ない、の趣旨。判定（コード）は変えない。
    *   `test/core/GroupCommandRules.test.js`（更新）：`canEditGroups`の「選択モードだけ受け付ける」のケースを「選択モードとグラデーションのモードだけ受け付ける」にし、`canEditGroups(OperationMode.GRADIENT)`が`true`を足す（`VERTEX`・`CREATE`・`PAN`の`false`は変えない）。`resolveFolderButtonAction`に、グラデーションのモードでまとまりあり→`'group'`、まとまりなし→`'add'`のケースを足す（今のケースは変えない。「どのモードでも none」のループは`Object.values(OperationMode)`なのでそのまま通ること）。
*   **作業内容** :
    *   対象ファイル：`js/core/NudgeTargetRules.js`・`js/core/GroupCommandRules.js`・`test/core/NudgeTargetRules.test.js`・`test/core/GroupCommandRules.test.js`。
    *   `resolveNudgeTarget`の最初の分岐に`GRADIENT`を加え、JSDocに理由を追記。`canEditGroups`・`resolveFolderButtonAction`の`group`の分岐に`GRADIENT`を加え、JSDocを直して理由を追記。
    *   `resolveCompoundButtonState`のJSDocの前提を、REQの追加仕様に従い「グラデーションのモードでもフォルダを選んだ状態になり得る」として、`Ctrl`+`G`・フォルダを作るボタンでまとめた直後、`Ctrl`+`Shift`+`G`で解除した直後の直下のフォルダ、取り消し・やり直しでのフォルダの選択の復元を挙げる形に直した（判定のコードは変えていない）。
    *   テストを追加・更新（`GRADIENT`の微調整の対象、`canEditGroups`、`resolveFolderButtonAction`）。対象の2テストファイルは全件合格、`node tools/check-rules.js`は違反0件。
    *   開発資料への影響：なし。

### タスク8: グラデーションのハンドルと引き直しの線を描く（`CanvasManager`）
*   **指示** :
    *   先頭の責務定義（3行以内）の描く物の一覧に「グラデーションのハンドルと引き直しの線」を足す。
    *   定数（JSDoc付き）：ハンドルの大きさ`GRADIENT_HANDLE_SIZE = 9`（画面上px。丸の直径・四角の一辺）、枠の線幅`GRADIENT_HANDLE_LINE_WIDTH = 1.5`、線と輪郭の線幅`GRADIENT_GUIDE_LINE_WIDTH = 1`・下地の線幅`GRADIENT_GUIDE_UNDERLAY_WIDTH = 3`、色`GRADIENT_GUIDE_COLOR = '#4a90e2'`・`GRADIENT_GUIDE_UNDERLAY_COLOR = '#ffffff'`、引き直しの線の破線`GRADIENT_DRAW_LINE_DASH = Object.freeze([4, 3])`、輪郭の分割数`GRADIENT_ELLIPSE_SEGMENTS = 64`。配色の組（`COLOR_SCHEMES`）には入れない（ハンドルと同じく白黒どちらの背景でも同じ色）旨を、配色の組のJSDocの「この組に含めず…」の列挙にも足す。
    *   `render`の引数に`gradientHandles = null`（`{start, end, line, ellipse}`。`startMovesAll`は読まない）と`gradientDrawLine = null`（`{start, end}`）を足す。描く順は「5-2. 外枠」の後に「5-3. グラデーションのハンドル（渡されたときだけ）」「5-4. 引き直しの線（渡されたときだけ）」、その後に作成中の図形。`render`のJSDoc（描画順・`@param`）を直し、「状態・図形種別・グラデーションの値の決まりを判定せず、渡された位置を描くだけ」と書く。
    *   非公開`#drawGradientHandles(view, scale)`：倍率が正の有限でなければ描かない。`save()`/`restore()`で囲む。(1)`view.line`が真なら始点→終点の線、`view.ellipse`があれば`center + cosθ·axisU + sinθ·axisV`（θを`GRADIENT_ELLIPSE_SEGMENTS`等分）の閉じた線を、下地（白・`÷ scale`の3px）→青（`÷ scale`の1px）の順に2回描く。(2)始点：青で塗った丸（半径`GRADIENT_HANDLE_SIZE / 2 / scale`）に白の枠。(3)終点：白で塗った四角（一辺`GRADIENT_HANDLE_SIZE / scale`。傾けない）に青の枠。終点を後に描く（重なったとき終点が前面＝当たりの優先と同じ）。
    *   非公開`#drawGradientDrawLine(line, scale)`：同じ条件で、始点→終点の線を下地（実線）→青の破線（`GRADIENT_DRAW_LINE_DASH`の各値`÷ scale`）で描く。
    *   テストは置かない（`CanvasManager`はテストを置かないファイル）。
*   **作業内容** :
    *   対象ファイル：`js/core/CanvasManager.js`のみ。
    *   先頭の責務定義にグラデーションのハンドルと引き直しの線を追記。定数（`GRADIENT_HANDLE_SIZE`ほか8個、JSDoc付き）を追加し、配色の組のJSDocの「含めない」列挙にも足した。
    *   `render`に`gradientHandles = null`・`gradientDrawLine = null`を足し、外枠の後（5-3・5-4）・作成中の図形の前で描く。JSDoc（描画順・`@param`）を更新。
    *   非公開`#drawGradientHandles`（線・64分割の輪郭を白の下地→青、始点＝青の丸＋白の枠、終点＝白の四角＋青の枠を後に描く）・`#drawGradientDrawLine`（白の下地の実線→青の破線）を追加。倍率が正の有限でなければ描かず、`save()`/`restore()`で囲む。`÷ scale`で画面上一定。
    *   `node --test`全件合格（5167）、`node tools/check-rules.js`合格。まだ`main.js`から渡していないので画面には出ない（タスク11）。開発資料への影響：なし。

### タスク9: グラデーションのモードのホバー・カーソル・クリックでの選択・削除・`Esc`の選択の解除（`InputTracker`。引く操作はタスク10）
*   **指示** :
    *   importに`./GradientToolRules.js`の`hitTestGradientHandle`を足す。
    *   typedef`InputAssist`に`getGradientHandles`（`() => (GradientHandles|null)`。グラデーションのモードの当たり・押下・カーソル・クリックのたびに呼ぶ照会。反映先のハンドルの位置を出すときだけ値、出さないときは`null`。戻り値は検証せず規則の関数へ渡す。既定は常に`null`）を足し、既定値`NO_INPUT_ASSIST`・コンストラクタの包み・コンストラクタの`@param`の項目の一覧を直す。
    *   非公開`#findGradientHandle(point)`：`hitTestGradientHandle(this.#inputAssist.getGradientHandles(), point, this.#getWorldHitTolerance())`を返すだけ（受け渡しのみ）。
    *   `handleMouseMove`：IDLEのホバーの条件にグラデーションのモードを加える。グラデーションのモードでは、当たり分類（`#classifyPoint`）でホバーを今と同じく更新し、`#updateCursor(hit, null, null, this.#findGradientHandle(point))`で終える（外枠・回転の範囲は調べない）。JSDocを直す。
    *   `#updateCursor`に第4引数`gradientHandle = null`を足して`resolveCursorShape`へ渡す。JSDocを直す。
    *   `handleClick`：IDLEで選択モードの枝の次に、グラデーションのモードの枝を足す：当たり分類→`#findGradientHandle`が`null`でなければ何もしない→そうでなければ`#applySelectionChange(resolveUserClickSelection(this.model.getSelectedIds(), hit.bodyId, hasCtrlModifier(event)), hasCtrlModifier(event))`。スポイトの待ち受け（`isPickingShape`）は見ない（待ち受けは選択モードへ切り替えてから始まる）。JSDocを直す。
    *   `canDeleteSelection`：受理条件を「（選択モードまたはグラデーションのモード）かつIDLEかつドラッグ中でない かつ 消えるもの」にする。`deleteSelection`・`deleteSelectionOrVertices`のJSDocの受理条件も直す。
    *   `cancelDraftOrClearSelection`の(4)にグラデーションのモードを加える（JSDoc・コード）。
    *   `setMode`の`@param`・`currentMode`の`@type`・`getMode`の`@returns`の型に`'gradient'`を足す。先頭の責務定義（3行以内に収める）とクラスのJSDocに、グラデーションのモード（ホバー・クリックの選択は選択モードと同じ、ハンドルの上のクリックは選択を変えない、ハンドルの当たりは注入の位置を規則へ渡すだけ）を足す。
    *   押下（`handleMouseDown`）はこのタスクでは変えない（グラデーションのモードは今の「選択モード以外なら何もしない」に当たり、離した後のclickで選ぶ）。
*   **作業内容** :
    *   対象ファイル：`js/core/InputTracker.js`のみ。
    *   `hitTestGradientHandle`をimport。`InputAssist`に`getGradientHandles`（既定は常に`null`）を足し、`NO_INPUT_ASSIST`・コンストラクタの包み・`@param`の項目の一覧を直した。非公開`#findGradientHandle(point)`（注入の位置と`#getWorldHitTolerance()`を規則へ渡すだけ）を追加。
    *   `handleMouseMove`：IDLEのホバーの条件にグラデーションのモードを加え、当たり分類でホバー更新→`#updateCursor(hit, null, null, #findGradientHandle(point))`で終える。`#updateCursor`に第4引数`gradientHandle`を足して規則へ渡す。
    *   `handleClick`：グラデーションの枝（ハンドルの上なら何もしない、それ以外は`resolveUserClickSelection`→`#applySelectionChange`）を選択モードの枝の次に追加。
    *   `canDeleteSelection`の受理条件と`cancelDraftOrClearSelection`の(4)にグラデーションのモードを加えた。`setMode`・`currentMode`・`getMode`の型に`'gradient'`を足し、先頭の責務定義（3行以内）・クラスのJSDocを更新。
    *   `handleMouseDown`は変えていない（グラデーションのモードは今の「選択モード以外は何もしない」に当たる）。`node --test`全件合格（5167）、`node tools/check-rules.js`合格。まだ`main.js`から`getGradientHandles`を渡していないので画面では動かない（タスク11）。開発資料への影響：なし。

### タスク10: グラデーションのハンドルを引く・引き直すドラッグ（`InputTracker`）
*   **指示** :
    *   importに`./PressActionRules.js`の`resolveGradientPressAction`、`./GradientToolRules.js`の`resolveGradientHandleDragPoint`・`resolveGradientRedrawLine`を足す。
    *   typedef`InputAssist`に次を足し（既定値・包み・`@param`の一覧も）：`beginGradientDrag`（`() => boolean`。閾値を超えた時点で`beginEdit`より前に1回呼ぶ。反映先を控えて偽なら何もしない。既定は常に`false`）、`previewGradientHandle`（`(handle, point) => void`。追従のたびにハンドルの新しい位置を渡して映す。既定は何もしない）、`previewGradientRedraw`（`(start, end) => void`。追従のたびに引き直しの両端を渡して映す。既定は何もしない）、`endGradientDrag`（`(restore: boolean) => void`。放す（偽）・中断（真）で1回呼ぶ。既定は何もしない）。履歴の記録は本クラスが挟む（実体は挟まない）と書く。
    *   作業用フィールド`#gradientDrag = null`（`{kind: 'handle'|'redraw', handle: ('start'|'end'|null), handles: (GradientHandles|null), pressPoint: {x, y}, active: boolean, line: ({start, end}|null)}`）。JSDocに寿命（押下で設定、`#finishLeftDrag()`で`null`。放す・中断では注入の`endGradientDrag`より前に`null`にする）と、値は保存・履歴・`VectorModel`に持たせないことを書く。
    *   `handleMouseDown`：IDLEの判定の後・頂点の選択の枝の前に、グラデーションのモードの枝を足す：押下点（ワールド座標）、`handles = this.#inputAssist.getGradientHandles()`、`handle = hitTestGradientHandle(handles, point, this.#getWorldHitTolerance())`、`action = resolveGradientPressAction(handle)`→非公開`#beginGradientDrag(event, point, action, handles)`。JSDocの判定順に足す。
    *   非公開`#beginGradientDrag(event, point, action, handles)`：`#gradientDrag`に`kind`（`dragGradientHandle`→`'handle'`、`redrawGradient`→`'redraw'`）・`handle`・`handles`・`pressPoint`・`active: false`・`line: null`を控えてから`#beginLeftDrag(event, DRAGGING_GRADIENT_HANDLE か REDRAWING_GRADIENT, point)`。開始できなければ`#gradientDrag = null`（`#beginScaleSelection`と同じ形）。
    *   `#isLeftDragState`に2つの状態を足す（ホイールでの追従のし直し・スペースのカーソルが働く）。
    *   `#onLeftDragStart`：グラデーションの2つの状態なら、`#gradientDrag.active = this.#inputAssist.beginGradientDrag()`、真のときだけ`beginEdit()`して`#isEditOpen = true`（偽なら編集操作を開かず、以後の追従は何もしない）。JSDocを直す。
    *   `#applyLeftDragUpdate`：グラデーションの2つの状態を非公開`#applyGradientUpdate(event, point)`へ振り分ける。`#applyGradientUpdate`：`#gradientDrag`が無いか`active`が偽なら何もしない。`step = resolveUnitSnapStep(this.#inputAssist.getUnitSnapStep(), hasCtrlModifier(event))`、`constrain = Boolean(event.shiftKey)`。`'handle'`なら`resolveGradientHandleDragPoint({...})`の結果を`previewGradientHandle(handle, 点)`へ。`'redraw'`なら`line = resolveGradientRedrawLine({...})`を先に`#gradientDrag.line`へ入れてから（描画が`getGradientDrawView`で新しい線を読むため）`previewGradientRedraw(line.start, line.end)`。計算は規則に任せ、本メソッドは読むことと渡すことだけ。
    *   `#onLeftDragEnd`・`#onLeftDragCancel`：グラデーションの2つの状態で`#gradientDrag?.active`が真なら、`#gradientDrag = null`にしてから`endGradientDrag(false)`（放す）／`endGradientDrag(true)`（中断＝引き始めの値へ戻す）を呼び、その後`#finishLeftDrag()`（`commitEdit`）。JSDocを直す（中断で戻すドラッグに加える）。
    *   `#finishLeftDrag`：`#gradientDrag = null`を足し、JSDocの作業用フィールドの一覧に足す。
    *   公開`getGradientDrawView()` → `{start, end}|null`：`REDRAWING_GRADIENT`かつ`#isEditOpen`かつ`#gradientDrag?.line`があるときだけ線の両端の写し、ほかは`null`（読み取り専用の照会。呼び出し元は`main.js`の`renderCurrentState`だけ。`getRotationDragView`と同じ形）。
    *   `isScalingSelection`・`cancelDraftOrClearSelection`(1)・`setMode`・`abortOngoingOperation`・`#abortOngoingOperation`・`handleWheel`・`#beginLeftDrag`・クラスのJSDoc・先頭の責務定義（3行以内に収める。修飾キーの使い道に「グラデーションのドラッグでShift・Ctrlを規則の関数へ渡すこと」を足す）の記述に、グラデーションの2つのドラッグ（`Esc`で中断して引き始めの値へ戻す・中断は記録しない・離して1件・閾値以内では何も変えない・`Shift`が効く場面）を足す。`Shift`が効く場面の列挙にグラデーションのツールを足す。
*   **作業内容** :
    *   対象ファイル：`js/core/InputTracker.js`のみ。
    *   import（`resolveGradientPressAction`・`resolveGradientHandleDragPoint`・`resolveGradientRedrawLine`）、`InputAssist`に`beginGradientDrag`・`previewGradientHandle`・`previewGradientRedraw`・`endGradientDrag`（既定は偽・何もしない。履歴は本クラスが挟むと明記）、`NO_INPUT_ASSIST`・コンストラクタの包み・`@param`の一覧を追加。作業用フィールド`#gradientDrag`（寿命・保存しないことをJSDocに記載）を追加。
    *   `handleMouseDown`：IDLEの後・頂点の選択の枝の前にグラデーションのモードの枝（`getGradientHandles()`の結果`handles`と当たり→`resolveGradientPressAction`→`#beginGradientDrag`）。`#beginGradientDrag`を新設（開始できなければ`#gradientDrag = null`）。`#isLeftDragState`に2つの状態を追加。
    *   `#onLeftDragStart`：グラデーションの2つの状態で`beginGradientDrag()`の結果を`active`に入れ、真のときだけ`beginEdit()`・`#isEditOpen`。`#applyLeftDragUpdate`→新設`#applyGradientUpdate`（Shift・Ctrlの刻みを読んで規則へ渡し、`previewGradientHandle`／線を先に控えて`previewGradientRedraw`）。
    *   `#onLeftDragEnd`・`#onLeftDragCancel`：新設`#endGradientDragIfActive(restore)`（`#gradientDrag`を先にnullにしてから`endGradientDrag`。`active`が偽なら何もしない）を`#finishLeftDrag`の前に呼ぶ。`#finishLeftDrag`で`#gradientDrag = null`。
    *   公開`getGradientDrawView()`を追加（`REDRAWING_GRADIENT`かつ`#isEditOpen`かつ線があるときだけ写しを返す）。
    *   先頭の責務定義・クラスのJSDoc（Shiftが効く場面を含む）・`isScalingSelection`・`cancelDraftOrClearSelection`(1)・`abortOngoingOperation`・`handleMouseDown`の判定順・`#beginLeftDrag`・`#onLeftDragStart`・`#onLeftDragEnd`・`#onLeftDragCancel`・`#finishLeftDrag`等のJSDocを更新。
    *   `node --test`全件合格（5167）、`node tools/check-rules.js`合格。まだ`main.js`から注入していないので画面では何も変わらない（タスク11）。開発資料への影響：なし。

### タスク11: `main.js`でグラデーションの操作を配線し、ハンドルと引き直しの線を描画へ渡す
*   **指示** :
    *   importに`./core/GradientToolRules.js`の`resolveGradientHandleView`を足す。
    *   `InputTracker`の第7引数に足す（`shapeStyleEditor`は後の「// 7.7.」で宣言されるが、呼ばれるのはグラデーションのモードの入力の操作中（起動完了後）だけ、という前方参照の注記を今の`clipboardController`と同じ形で書く）：`getGradientHandles: () => shapeStyleEditor.getGradientHandleView()`、`beginGradientDrag: () => shapeStyleEditor.beginGradientDrag()`、`previewGradientHandle: (handle, point) => { shapeStyleEditor.previewGradientHandle(handle, point); }`、`previewGradientRedraw: (start, end) => { shapeStyleEditor.previewGradientRedraw(start, end); }`、`endGradientDrag: (restore) => { shapeStyleEditor.endGradientDrag(restore); }`。直前のコメントに「グラデーションの照会と引く間の記録（実体はshapeStyleEditor。InputTrackerはグラデーションの値を知らない）」を足す。
    *   `renderCurrentState`の`canvasManager.render`の引数に`gradientHandles: resolveGradientHandleView(inputTracker.getMode(), () => shapeStyleEditor.getGradientHandleView())`と`gradientDrawLine: inputTracker.getGradientDrawView()`を足す。JSDocに、ハンドルはグラデーションのモードのときだけ照会を呼ぶ（出すモードの判定は規則。起動の途中の再描画では選択モードなので後に宣言される`shapeStyleEditor`を参照しない）、引き直しの線は`InputTracker`の控えから描く、ことを書く。
    *   「// 3.5.」の`shouldRestoreSelection`にグラデーションのモードを加え、コメント（選択モード・頂点の選択モード・グラデーションのモードのときだけ記録時点の選択集合を復元する。グラデーションのモードで取り消してもハンドルが残るように）を直す。
    *   直すコメント（コードは変えない。行番号は計画時のもので、タスク3の変更でずれるため文言で探す）：
        *   `applyMode`のJSDoc（計画時419行付近）と`selectModeTool`のJSDoc（計画時459行付近）の「左のツールバーの選択・頂点の選択・キャンバス移動のボタン」にグラデーションのボタンを、「キー`V`・`A`・`P`・`H`」にキー`G`を足す。
        *   `shortcutActions`の`isCancelableDrag`の直前のコメント（計画時1124行付近）の「拡大縮小・回転のドラッグ中」を、グラデーションのハンドルを引く・引き直すドラッグ中も含む形（対象の一覧は`InputModes`の`CANCELABLE_DRAG_STATES`）に直す。
        *   `shortcutActions`の`setMode`の直前のコメント（計画時1126行付近）の「左のツールバーの選択・頂点の選択・キャンバス移動のボタンと同一経路」にグラデーションのボタンを足す。
        *   `shortcutActions`の`cancel`の直前のコメント（計画時1149行付近）の「拡大縮小・回転のドラッグ中ならその中断（引き始めの形へ戻す。cancelDraftOrClearSelectionの(1)）」を、グラデーションのハンドルを引く・引き直すドラッグ中の中断（引き始めの値へ戻す）も含む形に直す（タスク10で`cancelDraftOrClearSelection`の(1)にグラデーションの2つのドラッグが加わるため）。
    *   ほかは変えない（判定・計算を書かない）。
*   **作業内容** :
    *   対象ファイル：`js/main.js`のみ。
    *   `resolveGradientHandleView`をimport。`InputTracker`の第7引数に`getGradientHandles`・`beginGradientDrag`・`previewGradientHandle`・`previewGradientRedraw`・`endGradientDrag`を追加（`shapeStyleEditor`の前方参照の注記と、直前のコメントへの追記つき）。
    *   `renderCurrentState`の`canvasManager.render`に`gradientHandles`（`resolveGradientHandleView(inputTracker.getMode(), () => shapeStyleEditor.getGradientHandleView())`）・`gradientDrawLine`（`inputTracker.getGradientDrawView()`）を追加し、JSDocに理由を追記。
    *   `SnapshotAdapter`の`shouldRestoreSelection`にグラデーションのモードを加え、コメントを直した。
    *   コメント修正：`isCancelableDrag`・`setMode`・`cancel`の直前のコメントを直した。`applyMode`・`selectModeTool`・`selectModeTool`の呼び出しの列挙のJSDocは、すでにグラデーションのボタン・キー`G`が入っていたので変えていない。
    *   `node --test`全件合格、`node tools/check-rules.js`合格。開発資料への影響：なし。

### タスク12: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **指示** :
    *   2章「開発資料の更新予定」の各項と、各タスクで追記された項目を、資料冒頭の記載基準に従って反映する（2章 責務の持ち主の`FillGradientRules`の行、3章 無い機能・やらないことのグラデーションの行。押下の判定表`resolveGradientPressAction`は今の`PressActionRules.js`の先頭の責務定義で分かり、層の地図・責務の持ち主・ソースの引き方を変えないので、3章「細則の置き場」の例には足さない）。1章は変えない（新しいimportの向きが`core/`内の規則→規則と`main.js → core/`だけであることを、`node tools/check-rules.js`で確かめる）。Phaseの番号・経緯は書かない。
    *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、この最終タスクのみ明示的な例外とする。
*   **作業内容** :
    *   対象ファイル：`PROJECT_ARCHITECTURE.md`のみ。
    *   2章 責務の持ち主の`FillGradientRules`の行を、ハンドルを引く・引き直すときの値の求め方を含む形に直した。
    *   3章 無い機能・やらないことのグラデーションの行を、「数値で入れること、楕円の縦横の比・傾き・円形の焦点をハンドルで直接変えること、3色以上、線のグラデーション」に直した。
    *   1章・3章「細則の置き場」は変えていない。各タスクの追記項目は無かった。`node tools/check-rules.js`合格（違反0件）。

## 5. 懸念事項・要確認ポイント
*   **長さ0の扱い（要件3で計画に任された点）**：引き直しで押した所と今の所が同じ点（スナップ・`Shift`の後の位置で比べる）のときは、その追従では反映先を引き始めの値に戻して映す（変えない）。放したときも長さ0なら値は変わらず、取り消しの記録も増えない。閾値（画面上3px）を超えてもスナップの刻みが大きいと長さ0になり得る。
*   **ハンドルが止める点に重なったとき（計画で決めたこと）**：線形の始点・終点、円形の半径のハンドルを止める点と同じ位置へ引いたとき（相似の変換が決まらない）は、その追従では引き始めの値を映す。元の値が潰れている（始点と終点が同じ）グラデーションのハンドルを引くと、引き直しと同じ真円・傾きなしの値で置き直す（傾き・縦横の比は戻らない）。
*   **グラデーションのツールで変えると塗りがONになる（計画で決めたこと）**：塗りOFFの図形（単色・グラデーションを保つ図形とも）で引き直す・ハンドルを引くと、`fillColor`に始まりの色が入り塗りONになる（Phase 15-04の「種類を選ぶと塗りがONになる」と同じ扱い。変えても見えないのを避ける）。テストプレイで確認してほしい。
*   **ツールを切り替えると選択が外れる**：`InputTracker.setMode`の今の決まり（切り替えのたびに選択の全解除）のままなので、選択のツールで選んでから`G`を押すと選択が外れ、グラデーションのツールのクリックで選び直す必要がある。選択を保つには`setMode`の決まりを変える別の判断が要るため、本計画では変えない。発注者の確認により今のまま（2026-12-05）。
*   **押した図形ではなく今の選択に引き直す**：図形の上を押して引いても、引き直す対象は押した図形ではなく今の反映先（選んでいない図形を押して引いても、その図形は変わらない）。何も選んでいなければ何も起きない。
*   **選択の見え方**：このツールの間は外枠を出さないので、何を選んでいるかはハンドル（グラデーションの図形1つのとき）とホバーの強調でしか分からない（複数を選んでいるとき・単色だけのときは画面に出ない）。外枠の線だけを出すかは、テストプレイの後に相談したい。
*   **クリックでの選択の足し引きは`Ctrl`だけ**：REQの要件1は「`Ctrl`・`Shift`での選択の足し引き」とあるが、選択のツールのクリックは`Ctrl`（`⌘`）だけで足し引きし`Shift`は何もしないため、「選択のツールのクリックと同じ」に合わせて`Ctrl`だけにした。
*   **グラデーションのツールの間に働かないもの**：図形の一覧の行の押下（`ItemListRules.resolveRowPressAction`はグラデーションのモードで何もしない。図形の一覧は【関係しない】のため変えない）。全選択・貼り付け・同じ位置に貼り付け・選択の反転・スポイトの開始は、今の`ensureSelectMode`で選択のツールへ切り替わる。働かせるかは別の判断として相談したい。
*   **働くようにしたもの（要件6）**：削除（`Delete`・`Backspace`・メニュー・切り取り）、`Esc`の選択の解除、矢印キーの微調整・`Shift`+`H`・`Shift`+`V`の反転（`resolveNudgeTarget`）、取り消し・やり直しの後の選択の復元（`shouldRestoreSelection`）、`Ctrl`+`G`・`Ctrl`+`Shift`+`G`（`canEditGroups`。発注者の決定、2026-12-05）、図形の一覧のフォルダを作るボタンで選んでいるまとまりをまとめること（`resolveFolderButtonAction`が`group`を返す。`Ctrl`+`G`と揃えるため。まとまりが無ければ今のまま空のフォルダを足すだけで、選択・頂点の選択モードのように足したフォルダを選びはしない）。コピー・重なり順・スタイルの変更は今も操作モードを見ない。
*   **線を消す再描画の通知**：引き直しを放す・中断したとき、`ShapeStyleEditor.endGradientDrag`が値を変えずに`updateShapeStyles`を1回呼び、その通知で引き直しの線を消す（回転の離す・中断で同じインスタンスを差し替えて通知する今の形と同じ考え方）。確定の通知は記録を増やさない（`commitEdit`は前後の作業データで比べる）。
*   **`isScalingSelection`の名前**：`Esc`で中断できるドラッグの照会の名前は`isScalingSelection`のままで、拡大縮小・回転に加えてグラデーションの2つのドラッグも含む（一覧は`CANCELABLE_DRAG_STATES`。名前は変えずJSDocで示す）。
*   **3つの点の意味の写し**：ハンドルの位置（`origin`・`unitX`）・相似の当て方・真円の組み立ては`edit/FillGradientRules.js`に書く（`edit/`は`shapes/`をimportできず、`core/`は`edit/`をimportできないため）。正本`shapes/FillGradient.js`との一致は`FillGradient.agreement.test.js`で確かめる。
*   **目視の確認（テストプレイ）**：ハンドルの見た目（始点＝青い丸・終点＝白い四角）・線・楕円の輪郭（傾いた楕円もそのまま）・引き直しの破線、拡大縮小してもハンドルの大きさが変わらないこと、ハンドルの当たり（画面上5px）とカーソル（ハンドルの上で`move`・それ以外で`crosshair`）、引いている途中にエディタの画面・図形の一覧のサムネイルが変わること、`Esc`で戻ること、取り消し1回で引く前に戻ること、仮のアイコン`◐`と押し込みの見た目、1280px幅で左のツールバーにボタンが収まること。
*   **計画時に【関係する範囲】の外で読んだもの**：`js/core/NudgeTargetRules.js`全体・`js/core/VertexTargetRules.js`の`collectVertexTargets`・`js/edit/TransformInputEditor.js`の`flip`と`#resolveFrame`（グラデーションのモードで微調整・反転が働くかの確認）、`js/core/GroupCommandRules.js`全体・`js/core/ItemListRules.js`の`resolveRowPressAction`・`canSetInsertTargetByRow`・`shouldSelectPressedRow`（操作モードで受け付けを決めている所の確認。`GroupCommandRules.canEditGroups`と、それに揃える`resolveFolderButtonAction`だけ発注者の決定で変え、ほかは変えない。`js/wiring/ItemListWiring.js`のフォルダを作るボタンの処理と`js/edit/GroupEditor.js`の`groupSelection`（`selectsNewGroups: true`）も確認のため読んだ）、`js/main.js`の「// 3.5.」の`shouldRestoreSelection`（取り消しの後の選択の復元の確認）、`js/core/DragTracker.js`の`onStart`・`onMove`のJSDoc（閾値の後の呼ばれ方の確認）、`js/core/HistoryManager.js`のメソッド名（テストの照会の確認）、`js/shapes/ShapeGeometry.js`の`applyAffineTransformToPoint`（行列の並びの確認）、`js/edit/StylePanelRules.js`の`selectFillGradientShapes`（グラデーションの図形の判定の確認）、`js/core/ScaleHandleRules.js`の`collectScaleFrame`（グラデーションのモードで外枠が出ないことの確認）、`tools/check-rules.js`の先頭と`checkHeader`のJSDoc（新しいファイル・importが検査を通るかの確認）、`_log/res/261205_1703_RES_Phase15-04_Gradient_Data_Draw.md`の1〜3章の一部と5章（書き方をそろえるため）、`test/`の該当ファイルの期待値の書き方（grep。操作モード・ツールの一覧を足すと直す必要のある期待値の確認）。

*   **テストプレイ**：発注者が確認し OK（2026-12-06）。
*   **持ち越し（範囲外のコメント）**：`js/wiring/ToolIconWiring.js:47` の「スポイト・キャンバス移動・図形のボタンは文字のアイコンのまま」にグラデーションのボタンが挙がっていない（REQ の【関係する範囲】の外のため直していない。コメントのみ）。
