# 本体3章 26.回転・27.基準点・大きさと角度の数値入力・反転の行き先の表

* 元の資料: `./PROJECT_ARCHITECTURE.md`
* 表が覆う行の範囲: 986〜1024行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| A3-4001 | 986「外枠の角の外側を引いての回転」 | 26.の見出し。回転に関わるモジュールの一覧（RotationRules ⇄ InputTracker・CursorShapeRules・PressActionRules・ScaleHandleRules・InputModes・KeyboardShortcuts・CanvasManager・VectorModel・main.js と、図形の createTransformed・Ellipse の読み方・io/ の版）。 | 消す:ソース | `js/core/RotationRules.js` `hitTestRotationZone`・`js/core/InputTracker.js` `InputTracker` | PROJECT_ARCHITECTURE.md:989 |  |
| A3-4002 | 986「Phase 10-02」 | 回転を足したPhase番号。 | 消す:経緯 |  |  |  |
| A3-4003 | 986「選んだ図形をまとめて回転する」 | 選択（V）で図形を1つ以上選んでいるとき、外枠の角の少し外側（角から画面上20px以内の外枠の外側）を引くと、選んだ図形をまとめて回転する。 | 消す:ソース | `js/core/RotationRules.js` `hitTestRotationZone`・`js/core/RotationRules.js` `ROTATION_ZONE_SCREEN_PX`・`js/core/InputTracker.js` `InputTracker` | PROJECT_ARCHITECTURE.md:990 |  |
| A3-4004 | 986「回転の中心は引き始めの外枠の上の基準点」 | 回転の中心は引き始めの外枠の上の基準点（既定は中心）。 | 消す:ソース | `js/core/RotationRules.js` `computeRotationCenter` | PROJECT_ARCHITECTURE.md:991・1016 |  |
| A3-4005 | 986「Phase 10-03で基準点を選べる」 | 基準点を選べるようにしたPhase番号と、足した記録。 | 消す:経緯 |  |  |  |
| A3-4006 | 986「外枠は線を含まない。25」 | 回転の外枠は線を含まない外枠。 | 消す:ソース | `js/edit/ShapeExtentReader.js` `getSelectedGeometryBounds` | PROJECT_ARCHITECTURE.md:1008 |  |
| A3-4007 | 986「カーソルを時計回りに動かすと」 | カーソルを時計回りに動かすと時計回りに回り、何周でも回せる。 | 消す:ソース | `js/core/RotationRules.js` `computeRotationAngle` | PROJECT_ARCHITECTURE.md:992 |  |
| A3-4008 | 986「15°刻み（スナップは当てない）」 | Shiftで15°刻み。座標のスナップは当てない。 | 消す:ソース | `js/core/RotationRules.js` `computeRotationAngle`・`js/core/RotationRules.js` `ROTATION_SNAP_STEP` | PROJECT_ARCHITECTURE.md:992・998 |  |
| A3-4009 | 986「引いている間は図形と外枠」 | 引いている間は図形と外枠（線と8つのハンドル）が一緒に傾いて回り、離すと確定して取り消し1件、外枠は回した後の形を囲む縦横の枠に戻る。 | 消す:ソース | `js/core/RotationRules.js` `resolveDisplayedScaleFrame`・`js/core/RotationRules.js` `rotateScaleFrame`・`js/core/InputTracker.js` `InputTracker`・`js/core/InputTracker.js` `#onLeftDragEnd` | PROJECT_ARCHITECTURE.md:993・998 |  |
| A3-4010 | 986「中断で引き始めの形に戻る」 | Esc（Shift・Alt・Ctrlを押したままでも）・中断で引き始めの形に戻る。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`・`js/core/InputTracker.js` `cancelDraftOrClearSelection`・`js/core/InputTracker.js` `#onLeftDragCancel` | PROJECT_ARCHITECTURE.md:994・998 |  |
| A3-4011 | 986「回転の範囲の上と回している間は」 | 回転の範囲の上と回している間は、押した角の向きに傾けた回転のカーソル（曲がった両向きの矢印）を出す。 | 消す:ソース | `js/core/RotationRules.js` `resolveRotationCursor`・`js/core/CursorShapeRules.js` `resolveCursorShape`・`js/core/InputTracker.js` `#updateCursor` | PROJECT_ARCHITECTURE.md:995 |  |
| A3-4012 | 986「対象は直線・パス（曲線の区間」 | 対象は直線・パス・矩形・円・弧・今の曲線のすべて。円・弧は傾いた楕円・楕円の弧になる。 | 消す:ソース | `js/shapes/Ellipse.js` `createTransformed`・`js/shapes/Path.js` `createTransformed` | PROJECT_ARCHITECTURE.md:996 |  |
| A3-4013 | 986「結果は図形の座標そのものに入り」 | 結果は図形の座標そのものに入り、図形の種別・id・重なり順・線の太さ・色は変わらない（回した角度は図形に残らない）。 | 消す:ソース | `js/shapes/Ellipse.js` `createTransformed`・`js/core/VectorModel.js` `replaceShapesKeepingIds` | PROJECT_ARCHITECTURE.md:1010 |  |
| A3-4014 | 987「**流れ（表示）**」 | 表示の流れ：main.js の renderCurrentState が resolveDisplayedScaleFrame(collectScaleFrame(…), inputTracker.getRotationDragView()) を canvasManager.render の scaleFrame へ渡すだけ。 | 消す:ソース | `js/main.js` `renderCurrentState` |  |  |
| A3-4015 | 987「新しい再描画の経路は足していない」 | 判定・計算・新しい再描画の経路は足していない（足したか否かの記録）。 | 消す:経緯 |  |  |  |
| A3-4016 | 987「`null`（回していない）なら」 | getRotationDragView() が null なら collectScaleFrame の結果がそのまま渡り、回している間は引き始めの外枠を今の角度で回した形 {bounds, corners, handles} が渡る（図形から外枠を求め直さない）。 | 消す:ソース | `js/core/InputTracker.js` `getRotationDragView`・`js/core/RotationRules.js` `resolveDisplayedScaleFrame` | PROJECT_ARCHITECTURE.md:993 |  |
| A3-4017 | 987「`#drawScaleFrame`は」 | CanvasManager の #drawScaleFrame は corners があれば傾いた四角形（moveTo・lineTo・closePath）、無ければ strokeRect を描く。ハンドルの四角は傾かず回した位置に描く。 | 消す:ソース | `js/core/CanvasManager.js` `#drawScaleFrame` | PROJECT_ARCHITECTURE.md:989 |  |
| A3-4018 | 987「図形の差し替えの通知で再描画される」 | 再描画は既存の model.onChange の経路だけで、回している間は図形の差し替えの通知で再描画される。 | 消す:ソース | `js/core/InputTracker.js` `InputTracker` | PROJECT_ARCHITECTURE.md:993 |  |
| A3-4019 | 988「**流れ（入力）**」 | ホバー：handleMouseMove が外枠のハンドルに当たっていないときだけ #findRotationZone の角を #updateCursor の第3引数 rotationCorner へ渡し、CursorShapeRules の(3c)が回転のカーソルにする。 | 消す:ソース | `js/core/InputTracker.js` `handleMouseMove`（コード）・`js/core/CursorShapeRules.js` `resolveCursorShape` | PROJECT_ARCHITECTURE.md:995 |  |
| A3-4020 | 988「ホバーの強調は回転の範囲の上でも」 | ホバーの強調は回転の範囲の上でも出る（回転の範囲の上でも図形の本体のホバーは解除されない）。 | 移す:JSDoc | `js/core/InputTracker.js` `handleMouseMove` | PROJECT_ARCHITECTURE.md:999 |  |
| A3-4021 | 988「押下＝`handleMouseDown`」 | 押下：handleMouseDown（選択モード・IDLE。スポイトの待ち受けの早期returnの後）が scaleHit が無ければ rotationHit を求め、resolvePressAction の第4引数へ渡し、rotateSelection（外枠のハンドルの次。図形の本体より優先。hit・isSelectedは見ない）なら回転を始める。 | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown`・`js/core/PressActionRules.js` `resolvePressAction` |  |  |
| A3-4022 | 988「が`#rotateDrag`（押した角」 | #beginRotateSelection が #rotateDrag（押した角・押下時の外枠・回転の中心・押した位置・押下時の選択中の変えられる図形のインスタンス・直前の角度）を控えて #beginLeftDrag(ROTATING_SELECTION) を呼ぶ（Alt・Ctrlは見ない＝複製しない）。 | 消す:ソース | `js/core/InputTracker.js` `#beginRotateSelection`・`js/core/InputTracker.js` `#rotateDrag` |  |  |
| A3-4023 | 988「閾値超過で`beginEdit`」 | 閾値を超えた時点で beginEdit する。 | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragStart` |  |  |
| A3-4024 | 988「追従＝`#applyRotate」 | 追従：#applyRotateUpdate が computeRotationAngle（Shift＝snapToStep。追従のたびのイベントの shiftKey）→ toRotationTransform → 控えた図形それぞれの createTransformed → #replaceWithTransformed（replaceShapesKeepingIds で同じ id の位置へ1回で差し替え。通知1回。引き始めの図形から毎回求めるため誤差がたまらない。拡大縮小も同じメソッド）。 | 消す:ソース | `js/core/InputTracker.js` `#applyRotateUpdate`・`js/core/InputTracker.js` `#replaceWithTransformed`・`js/core/VectorModel.js` `replaceShapesKeepingIds` |  |  |
| A3-4025 | 988「離す＝`#onLeftDragEnd`と」 | 離す：#onLeftDragEnd と #finishLeftDrag の commitEdit で取り消し1件。 | 消す:ソース | `js/core/InputTracker.js` `#finishLeftDrag`・`js/core/InputTracker.js` `#onLeftDragEnd` | PROJECT_ARCHITECTURE.md:993 |  |
| A3-4026 | 988「クリック＝押して動かさず離したとき」 | 押して動かさず離したときは通常のクリックと同じ（回転は始まらず記録されない）。 | 消す:ソース | `js/core/InputTracker.js` `handleClick`・`js/core/InputTracker.js` `#onLeftDragStart` |  |  |
| A3-4027 | 989「**モジュールの分担**」 | 規則＝core/RotationRules（回転の範囲の当たり・回転のカーソルの絵と向き・回転の中心・回した角度・回転の変換・回した外枠・表示する外枠の選び方。状態なし）。 | 消す:ソース | `js/core/RotationRules.js` `先頭の責務定義` |  |  |
| A3-4028 | 989「外枠の角の位置・中心の式は」 | 外枠の角の位置・中心の式は ScaleHandleRules の collectFrameCorners・computeFrameCenter の唯一の箇所。collectScaleFrame・computeBoundsScale・resolveReferencePointPosition がこれを使い、式を写さない。 | 残す:2章 | `js/core/ScaleHandleRules.js` `collectFrameCorners`・`js/core/ScaleHandleRules.js` `computeFrameCenter` | PROJECT_ARCHITECTURE.md:1008 |  |
| A3-4029 | 989「Phase 10-03）がこれを」 | resolveReferencePointPosition を足したPhase番号の注記。 | 消す:経緯 |  |  |  |
| A3-4030 | 989「点への変換は`shapes/Shape」 | 点への変換は shapes/ShapeGeometry.applyAffineTransformToPoint（RotationRules が import する。1章の依存方向の例外）。 | 消す:ソース | `js/core/RotationRules.js` `先頭の責務定義（import）` |  |  |
| A3-4031 | 989「入力の状態＝`InputState.RO」 | 回転の入力の状態は InputState.ROTATING_SELECTION。SCALING_SELECTION の控えを広げると、カーソルの判定・倍率の計算と混ざるため分けた（理由）。 | 移す:JSDoc | `js/core/InputModes.js` `InputState` |  |  |
| A3-4032 | 989「で中断できるドラッグの状態の一覧」 | Esc で中断できるドラッグの状態の一覧 CANCELABLE_DRAG_STATES（SCALING_SELECTION・ROTATING_SELECTION の凍結配列）。 | 消す:ソース | `js/core/InputModes.js` `CANCELABLE_DRAG_STATES` | PROJECT_ARCHITECTURE.md:565・994 |  |
| A3-4033 | 989「配線＝`InputTracker`（`#」 | 配線：InputTracker（#rotateDrag・isScalingSelection()＝Escで中断できるドラッグかの判定の1か所・読み取り専用の照会 getRotationDragView()）。 | 消す:ソース | `js/core/InputTracker.js` `isScalingSelection`・`js/core/InputTracker.js` `getRotationDragView`・`js/core/InputTracker.js` `#rotateDrag` | PROJECT_ARCHITECTURE.md:994 |  |
| A3-4034 | 989「名前は変えず、意味を拡大縮小」 | isScalingSelection の名前は変えず意味を拡大縮小・回転のドラッグ中に広げた。 | 消す:経緯 |  |  |  |
| A3-4035 | 989「判定・計算を持たず、規則の呼び出し」 | InputTracker は判定・計算を持たず、規則の呼び出し・控えの保持・replaceShapesKeepingIds への受け渡し・確定と中断の後始末だけを行う。 | 消す:ソース | `js/core/InputTracker.js` `InputTracker` |  |  |
| A3-4036 | 989「・`PressActionRules`（」 | PressActionRules（第4引数 rotationCorner・rotateSelection）・CursorShapeRules（(3c)と入力 rotationCorner）・CanvasManager（scaleFrame の corners）・main.js（resolveDisplayedScaleFrame 経由と getRotationDragView の受け渡し）。 | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction`・`js/core/CursorShapeRules.js` `resolveCursorShape`・`js/core/CanvasManager.js` `#drawScaleFrame`・`js/main.js` `renderCurrentState` |  |  |
| A3-4037 | 990「**回転の範囲**（`hit」 | 回転の範囲 hitTestRotationZone(frame, point, viewScale)：frame が null・viewScale が正の有限でない→なし。外枠のハンドルの当たりの上は常になし。外枠の矩形の内側・境界上は無し（幅か高さが0なら線分の上）。それ以外は角から20÷表示倍率以内（境界を含む）のうち最も近い角（同じ距離なら並びの先）。表示倍率を変えても画面上20px。 | 消す:ソース | `js/core/RotationRules.js` `hitTestRotationZone`・`js/core/RotationRules.js` `ROTATION_ZONE_SCREEN_PX` |  |  |
| A3-4038 | 990「外枠は選択モードでのみ出るため」 | 外枠は選択モードでのみ出るため、頂点の選択（A）・ほかのツールでは出ない。 | 消す:ソース | `js/core/ScaleHandleRules.js` `collectScaleFrame` |  |  |
| A3-4039 | 990「スポイトの待ち受け中は押下が何も始めず」 | スポイトの待ち受け中は押下が何も始めず、カーソルは cell（(3a)が(3c)より前）。 | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown`・`js/core/CursorShapeRules.js` `resolveCursorShape` | PROJECT_ARCHITECTURE.md:999 |  |
| A3-4040 | 991「回転の中心（Phase 10-03）」 | 回転の中心の節の見出しに付いたPhase番号。 | 消す:経緯 |  |  |  |
| A3-4041 | 991「**：`computeRotationC」 | computeRotationCenter(frame, referencePoint) は ReferencePointRules.resolveReferencePointPosition(frame.bounds, referencePoint) を返す（第2引数を省く・名前でない値は外枠の中心）。 | 消す:ソース | `js/core/RotationRules.js` `computeRotationCenter` | PROJECT_ARCHITECTURE.md:1016 |  |
| A3-4042 | 991「外枠の中心＝今までの値」 | 基準点を省いたときの値が今までの値と同じ、という過去との比較。 | 消す:経緯 |  |  |  |
| A3-4043 | 991「`getReferencePoint`（」 | InputTracker の第7引数 inputAssist の6項目目 getReferencePoint（基準点の名前の照会。既定は常に null）を、回転の押下 #beginRotateSelection が1回だけ呼び、戻り値を検証せず computeRotationCenter へ渡して #rotateDrag.center に控える。main.js の注入は transformInputSettings.getReferencePoint()。 | 消す:ソース | `js/core/InputTracker.js` `InputAssist`・`js/core/InputTracker.js` `#beginRotateSelection`・`js/main.js`（コード） | PROJECT_ARCHITECTURE.md:1015 |  |
| A3-4044 | 991「回している間の外枠は控えた中心の周りに回」 | 回している間の外枠は控えた中心の周りに回るため、自動的に基準点の周りに回る。 | 消す:ソース | `js/core/RotationRules.js` `RotationDragView`・`js/core/RotationRules.js` `resolveDisplayedScaleFrame` |  |  |
| A3-4045 | 991「拡大縮小（25.）は基準点を使わない」 | 外枠のハンドルの拡大縮小は基準点を使わない（動かない点は反対側の辺か中心）。 | 移す:JSDoc | `js/core/ScaleHandleRules.js` `computeBoundsScale` | PROJECT_ARCHITECTURE.md:1003・1016 |  |
| A3-4046 | 992「`toRotationTransform」 | 変換を組み立てる唯一の箇所は toRotationTransform（拡大縮小・数値入力の TransformInputRules も呼び、式を写さない）。 | 残す:2章 | `js/core/RotationRules.js` `toRotationTransform`（持ち主。ほかで回転の変換の式を書かない） | PROJECT_ARCHITECTURE.md:1006 |  |
| A3-4047 | 992「画面は`y`が下向きのため」 | 画面は y が下向きのため atan2 が増える向き＝時計回りで角度が正。target = atan2(カーソル − 中心) − atan2(押した位置 − 中心) を直前の丸めない角度 previousRaw の±180°以内へ寄せて足す（境目で跳ねず何周でも追従）。カーソルが中心に重なるときは直前のまま。 | 消す:ソース | `js/core/RotationRules.js` `computeRotationAngle` |  |  |
| A3-4048 | 992「`Shift`なら最も近い15°の倍数」 | Shift なら最も近い15°の倍数（ROTATION_SNAP_STEP。ちょうど中間は0から遠い側・-0は0）。座標のスナップは使わない。 | 消す:ソース | `js/core/RotationRules.js` `computeRotationAngle`・`js/core/RotationRules.js` `ROTATION_SNAP_STEP` | PROJECT_ARCHITECTURE.md:986 |  |
| A3-4049 | 992「変換は中心の周りの回転」 | 変換は中心の周りの回転 { a: cos, b: sin, c: −sin, d: cos, e, f }（Canvas の setTransform と同じ並び）。角度が90°の倍数から1e-9ラジアン以内ならちょうどの cos・sin（0・±1）を使う（Shift の90°・180°で座標に誤差を入れないため）。 | 消す:ソース | `js/core/RotationRules.js` `toRotationTransform` |  |  |
| A3-4050 | 992「。見た目に影響しない」 | 1e-9ラジアン以内でちょうどの cos・sin を使っても見た目に影響しない。 | 移す:JSDoc | `js/core/RotationRules.js` `toRotationTransform` |  |  |
| A3-4051 | 993「**回している間の外枠と離したとき」 | 外枠の控え（getRotationDragView()。ROTATING_SELECTION かつ編集操作が開いている（閾値超過後）かつ控えありのときだけ { frame, center（写し）, angle }、他は null）から resolveDisplayedScaleFrame が回した外枠を作る（rotateScaleFrame は bounds を写し、corners＝4つの角を写した点、handles＝位置だけを写す）。 | 消す:ソース | `js/core/InputTracker.js` `getRotationDragView`・`js/core/RotationRules.js` `resolveDisplayedScaleFrame`・`js/core/RotationRules.js` `rotateScaleFrame` | PROJECT_ARCHITECTURE.md:987 |  |
| A3-4052 | 993「離したとき・中断したときの再描画」 | 離した・中断した瞬間に図形の変更通知が無いと傾いた外枠が残るため、離したときは控え（#rotateDrag）を null にした後に今の図形のうち控えと同じ id のインスタンスそのものを replaceShapesKeepingIds へ渡して1回通知する（図形・作業データは変わらず取り消しは1件のまま）。中断は控えのインスタンスへ戻す差し替えが通知になる（控えを消してから戻す）。 | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragEnd`・`js/core/InputTracker.js` `#onLeftDragCancel` | PROJECT_ARCHITECTURE.md:998 |  |
| A3-4053 | 993「新しい通知は足していない」 | 機能専用の再描画の経路・新しい通知は足していない（足したか否かの記録）。 | 消す:経緯 |  |  |  |
| A3-4054 | 994「**`Esc`・確定・中断**」 | 回転のドラッグ中の Esc は拡大縮小と同じ経路。isCancelableDrag の実体は isScalingSelection() で、対象の状態の一覧は CANCELABLE_DRAG_STATES。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`・`js/core/InputTracker.js` `isScalingSelection`・`js/core/InputModes.js` `CANCELABLE_DRAG_STATES` | PROJECT_ARCHITECTURE.md:565・989 |  |
| A3-4055 | 994「Phase 11-03で`main.js」 | main.js の注入に isRowDragging() が並んだPhase番号と、isScalingSelection() 自体は変えていないという記録。 | 消す:経緯 |  |  |  |
| A3-4056 | 994「`cancelDraftOrClearS」 | cancelDraftOrClearSelection の(1)が DragTracker.cancel({ suppressClick: true }) で中断する。 | 消す:ソース | `js/core/InputTracker.js` `cancelDraftOrClearSelection` |  |  |
| A3-4057 | 994「`#onLeftDragCancel`が」 | #onLeftDragCancel が閾値超過で編集操作が開いていれば控えを消してから #restoreOriginals で引き始めのインスタンスへ戻す（commitEdit は前後が同じで記録されない）。 | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragCancel`・`js/core/InputTracker.js` `#restoreOriginals` |  |  |
| A3-4058 | 994「の後に左ボタンを離したときの`click」 | Esc の後に左ボタンを離したときの click は1回抑止され、離した位置で選択が変わらない。 | 消す:ソース | `js/core/InputTracker.js` `handleClick` |  |  |
| A3-4059 | 994「blur・モード切替・`abortOng」 | blur・モード切替・abortOngoingOperation() の中断も同じく引き始めの形へ戻る。 | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragCancel` |  |  |
| A3-4060 | 994「`Shift`・`Alt`・`Ctrl`」 | Shift・Alt・Ctrl を押したままの Esc も同じく中断する。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions` | PROJECT_ARCHITECTURE.md:986 |  |
| A3-4061 | 994「OSが先に使う組み合わせは」 | OSが先に使う組み合わせはフォーカスが外れた中断として同じく戻る（keydown が届かない場合）。 | 移す:JSDoc | `js/core/KeyboardShortcuts.js` `findCancelableDragBinding` | PROJECT_ARCHITECTURE.md:999 |  |
| A3-4062 | 995「**カーソル**（`CursorShap」 | カーソルは CursorShapeRules の(3c)（(3b)の後）：state が IDLE か ROTATING_SELECTION で rotationCorner が文字列、かつ resolveRotationCursor が null でなければその値。 | 消す:ソース | `js/core/CursorShapeRules.js` `resolveCursorShape` |  |  |
| A3-4063 | 995「の形のCSSの`cursor`値」 | url("data:image/svg+xml,…") 12 12, auto の形の CSS の cursor 値。角ごとに基準の絵（右上 ne の向き）を0°・90°・180°・270°傾けた4種。白い縁取りの上に黒の線。 | 消す:ソース | `js/core/RotationRules.js` `resolveRotationCursor`・`js/core/RotationRules.js` `ROTATION_CURSOR_SVG`・`js/core/RotationRules.js` `ROTATION_CURSOR_DEGREES` |  |  |
| A3-4064 | 995「回している間は`InputTracker」 | 回している間は InputTracker の #updateCursor が押した角（#rotateDrag.corner）を渡すため向きが変わらない。 | 消す:ソース | `js/core/InputTracker.js` `#updateCursor` |  |  |
| A3-4065 | 995「パン中・`Space`押下中」 | パン中・Space 押下中（回転のドラッグ中を除く）・選択モード以外・スポイトの待ち受け中が優先される。 | 消す:ソース | `js/core/CursorShapeRules.js` `resolveCursorShape` |  |  |
| A3-4066 | 995「絵と向きの表の唯一の箇所は`Rotati」 | 絵と向きの表の唯一の箇所は RotationRules（CursorShapeRules は表を持たず呼ぶだけ）。 | 消す:ソース | `js/core/RotationRules.js` `resolveRotationCursor`・`js/core/CursorShapeRules.js` `resolveCursorShape` |  |  |
| A3-4067 | 996「**図形ごとの扱い**」 | Line・Curve・Rect・Path の createTransformed は点（Path は bezier の引っ張る点も）を写すだけで回転でも正しく働く（smooth の制御点は頂点の1次式のため追従する）。 | 消す:ソース | `js/shapes/Line.js` `createTransformed`・`js/shapes/Curve.js` `createTransformed`・`js/shapes/Rect.js` `createTransformed`・`js/shapes/Path.js` `createTransformed` |  |  |
| A3-4068 | 996「`Ellipse`は2章のとおり5つの点」 | Ellipse は5つの点を写すだけで、#readGeometry が回した円・弧を傾いた楕円・楕円の弧として読む（描画・当たり判定・範囲選択・書き出し）。 | 消す:ソース | `js/shapes/Ellipse.js` `createTransformed`・`js/shapes/Ellipse.js` `#readGeometry` |  |  |
| A3-4069 | 996「回した円・弧の外枠（線を含まない・含む）」 | 回した円・弧の外枠（線を含まない・含む）は io/SpriteSerializer の ellipseRange の回した楕円の極値で求める。 | 消す:ソース | `js/io/SpriteSerializer.js` `ellipseRange` |  |  |
| A3-4070 | 996「回した後も外枠のハンドルでの拡大縮小」 | 回した後も外枠のハンドルでの拡大縮小・範囲選択・クリックの選択・頂点の選択・位置の欄・整列・分布は、回した形を囲む縦横の外枠で働く。 | 移す:JSDoc | `js/edit/ShapeExtentReader.js` `getSelectedGeometryBounds` |  |  |
| A3-4071 | 996「円・弧は今までどおり頂点が出ない」 | 円・弧は頂点のハンドルを出さない（今までどおり、という過去との比較）。 | 消す:経緯 |  |  |  |
| A3-4072 | 996「結合：回した・裏返した弧も」 | 回した・裏返した弧も PathJoinRules が点のとおりに読む。 | 消す:ソース | `js/shapes/PathJoinRules.js` `PathJoinRules` |  |  |
| A3-4073 | 997「**保存・書き出し・版**」 | 保存・書き出し・版の節の見出し。 | 消す:経緯 |  |  |  |
| A3-4074 | 997「作業データの版は3（この時点」 | 作業データの版は3（この時点）。 | 消す:経緯 |  |  |  |
| A3-4075 | 997「2To3`。円・弧の5つの点を」 | migrateVersion2To3 は円・弧の5つの点を今の約束の位置へそろえる。 | 消す:ソース | `js/io/DocumentSerializer.js` `migrateVersion2To3` |  |  |
| A3-4076 | 997「今の現行版は5＝Phase」 | 作業データの現行版は5。 | 消す:ソース | `js/io/DocumentSerializer.js` `CURRENT_DOCUMENT_VERSION`（コード） |  |  |
| A3-4077 | 997「＝Phase 12-04）、書き出し」 | 現行版が5になったPhase番号。 | 消す:経緯 |  |  |  |
| A3-4078 | 997「書き出し形式の版は5＝Phase」 | 書き出し形式の現行版は5。 | 消す:ソース | `js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION`（コード） |  |  |
| A3-4079 | 997「＝Phase 12-04（版4が」 | 書き出し形式が版5になったPhase番号と、版4が ellipse の rotation だったという履歴。 | 消す:経緯 |  |  |  |
| A3-4080 | 997「回した図形の保存・読み込み・コピー」 | 回した図形の保存・読み込み・コピー＆ペースト・複製・キャンバスの切り替えは、図形の座標そのものが変わるだけで特別な経路を持たない。 | 消す:ソース | `js/shapes/Ellipse.js` `createTransformed` | PROJECT_ARCHITECTURE.md:986 |  |
| A3-4081 | 997「今までの経路をそのまま通る」 | 今までの経路をそのまま通る（過去との比較）。 | 消す:経緯 |  |  |  |
| A3-4082 | 998「**発注者の決定**：**本作業」 | 節の見出しとREQ・RESで決めた点の見出し。 | 消す:経緯 |  |  |  |
| A3-4083 | 998「本作業のREQ・RESで決まっていた点」 | 本作業のREQ・RESで決まっていた点（REQ・RESへの参照）。 | 消す:経緯 |  |  |  |
| A3-4084 | 998「回転の範囲は外枠の角の外側」 | 回転の範囲は外枠の角の外側（画面上20px）・中心は引き始めの外枠の中心・時計回りが正で何周でも・Shiftで15°刻みでスナップは当てない・引いている間は外枠が傾いて回る・離すと取り消し1件で縦横の外枠に戻る・Escで引き始めの形・回転のカーソルは押した角の向き。 | 消す:ソース | `js/core/RotationRules.js` `hitTestRotationZone`・`js/core/RotationRules.js` `computeRotationAngle`・`js/core/RotationRules.js` `resolveDisplayedScaleFrame`・`js/core/RotationRules.js` `resolveRotationCursor` | PROJECT_ARCHITECTURE.md:986 |  |
| A3-4085 | 998「Phase 10-03で基準点になった」 | 中心が基準点になったPhase番号。 | 消す:経緯 |  |  |  |
| A3-4086 | 998「円と弧を傾いた楕円・楕円の弧にするため」 | 円と弧を傾いた楕円・楕円の弧にするため、u・w を共役な半径として読み、弧が上下に裏返れる。 | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse` |  |  |
| A3-4087 | 998「（`u`・`w`の読み方）を広げ」 | データの持ち方を広げた（変えた）という記録。 | 消す:経緯 |  |  |  |
| A3-4088 | 998「作業データの版を2→3・書き出し形式」 | 作業データの版を2→3・書き出し形式の版を3→4にした。 | 消す:経緯 |  |  |  |
| A3-4089 | 998「10-02の分は決定済みでやらない」 | 1章「存在しないもの」のPhase 10-02の分は決定済みでやらない。 | 消す:経緯 |  |  |  |
| A3-4090 | 998「**現場設計の決定**」 | 現場設計の決定の見出し。 | 消す:経緯 |  |  |  |
| A3-4091 | 998「版2→3の変換は`points[3]`・」 | 版2→3の変換は points[3]・[4] も今の約束の位置へそろえる（約束の位置にあるものは値を変えない）。 | 消す:ソース | `js/io/DocumentSerializer.js` `alignEllipsePointsForVersion3` |  |  |
| A3-4092 | 998「**計画の設計判断**：回転」 | 計画の設計判断の見出し。 | 消す:経緯 |  |  |  |
| A3-4093 | 998「回転の規則を新しい`core/Rotat」 | 回転の規則を core/RotationRules に置く（ScaleHandleRules の責務は拡大縮小のため）。 | 消す:ソース | `js/core/RotationRules.js` `先頭の責務定義`・`js/core/ScaleHandleRules.js` `先頭の責務定義` |  |  |
| A3-4094 | 998「外枠の中心の式を`computeFram」 | 外枠の中心の式を computeFrameCenter の1か所にする。 | 残す:2章 | `js/core/ScaleHandleRules.js` `computeFrameCenter`（持ち主） | PROJECT_ARCHITECTURE.md:989 |  |
| A3-4095 | 998「「`Esc`で中断できるドラッグ」の状態」 | 「Escで中断できるドラッグ」の状態の一覧を InputModes の CANCELABLE_DRAG_STATES にする。 | 消す:ソース | `js/core/InputModes.js` `CANCELABLE_DRAG_STATES` | PROJECT_ARCHITECTURE.md:989 |  |
| A3-4096 | 998「は今はテストが無い。テストは」 | isScalingSelection() は今はテストが無い（テスト状況の記録）。 | 消す:経緯 |  |  |  |
| A3-4097 | 998「離したときに今の図形のインスタンスそのも」 | 離したときに今の図形のインスタンスそのものを replaceShapesKeepingIds へ渡して1回通知する。 | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragEnd` | PROJECT_ARCHITECTURE.md:993 |  |
| A3-4098 | 998「外接矩形の式は`io/`にだけ持つ」 | 回した楕円の外接矩形の式は io/ の ellipseRange だけが持つ（shapes/ は持たない）。 | 移す:JSDoc | `js/io/SpriteSerializer.js` `ellipseRange` |  |  |
| A3-4099 | 998「早期棄却は保守的な`max(」 | Ellipse.intersectsRect の早期棄却は保守的な max(rx, ry)。 | 消す:ソース | `js/shapes/Ellipse.js` `intersectsRect` |  |  |
| A3-4100 | 998「回した後の円・弧の`points`は約束」 | 回した後の円・弧の points は約束の位置へそろえ直さない。 | 消す:ソース | `js/shapes/Ellipse.js` `createTransformed` | PROJECT_ARCHITECTURE.md:999 |  |
| A3-4101 | 999「**ふるまいの注意**：(a)」 | (a) 回転の範囲の上でも、下にある図形の本体のホバーの強調は出る。 | 移す:JSDoc | `js/core/InputTracker.js` `handleMouseMove` | PROJECT_ARCHITECTURE.md:988 |  |
| A3-4102 | 999「（押せば回転が優先され、カーソルは回転の」 | 押せば回転が優先され、カーソルは回転のカーソルになる。 | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction`・`js/core/CursorShapeRules.js` `resolveCursorShape` |  |  |
| A3-4103 | 999「(b) スポイトの待ち受け中は外枠は出た」 | (b) スポイトの待ち受け中は外枠は出たままだが押下は何も始めず、カーソルは cell。 | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown`・`js/core/CursorShapeRules.js` `resolveCursorShape` | PROJECT_ARCHITECTURE.md:990 |  |
| A3-4104 | 999「(c) 水平・垂直な直線では同じ位置の角」 | (c) 水平・垂直な直線では同じ位置の角が2つずつ重なり、並びの先（上端・左端は nw、下端・右端は se。高さ0の外枠では左端 nw・右端 ne）の向きのカーソルになる。 | 移す:JSDoc | `js/core/RotationRules.js` `hitTestRotationZone` |  |  |
| A3-4105 | 999「(d) 色の欄のピッカーを開いたまま」 | 回転（ドラッグ）で選んだ図形が入れ替わるため、色の欄のピッカーを開いたまま（確定前に）回すと、「反映した図形が入れ替わっていれば記録せず捨てる」場面になり、その色の変化は記録されない。 | 移す:JSDoc | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor` |  |  |
| A3-4106 | 999「色の欄にフォーカスがある間は、回転のドラ」 | 色の欄にフォーカスがある間は、回転のドラッグ中でも Esc で中断しない。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `#handleKeyDown` |  |  |
| A3-4107 | 999「(e) Windowsでは`Ctrl`+」 | (e) Windows では Ctrl+Esc・Alt+Esc 等を OS が先に使いページに keydown が届かないことがある。 | 移す:JSDoc | `js/core/KeyboardShortcuts.js` `findCancelableDragBinding` | PROJECT_ARCHITECTURE.md:994 |  |
| A3-4108 | 999「(f) 回した円・弧の`#readGeo」 | (f) 回した円・弧の #readGeometry の分解の取り方で、同じ形でも rotation・半径の並び・開始角が等価な別の値になることがある。 | 消す:ソース | `js/shapes/Ellipse.js` `#readGeometry` |  |  |
| A3-4109 | 999「テストは輪郭の点と半径の組で比べる」 | テストは輪郭の点と半径の組で比べる。 | 移す:先頭 | `test/shapes/Ellipse.test.js` |  |  |
| A3-4110 | 999「(g) 回した弧（一般の枝）の範囲の端」 | (g) 回した弧（一般の枝）の範囲の端（開始・終了角ちょうどの点）は媒介変数の角度の丸めにより当たりが不定。縦横に沿った枝は atan2(dy, dx) で軸上の端点が厳密な値になり当たりは不定にならない。 | 移す:JSDoc | `js/shapes/Ellipse.js` `hitTest` |  |  |
| A3-4111 | 999「(h) 左右に裏返した弧・裏返した円は」 | (h) 左右に裏返した弧・裏返した円は points[1]〜[4] が約束の位置にそろわず写した位置のままで、結合したときの始点は右側（弧の描く向きの始点）になる。 | 消す:ソース | `js/shapes/Ellipse.js` `createTransformed`・`js/shapes/PathJoinRules.js` `PathJoinRules` |  |  |
| A3-4112 | 999「エディタはこの形を作らず」 | エディタはこの形を作らない（正しい事実：反転（Shift+H・縦横の反転ボタン）が円・弧に当たると points[1]〜[4] が写した位置のままの形ができる）。 | 消す:ソース | `js/shapes/Ellipse.js` `createTransformed`・`js/edit/TransformInputEditor.js` `flip` | PROJECT_ARCHITECTURE.md:1011 | 相違 |
| A3-4113 | 999「版2のファイルは版2→3の変換で」 | 版2のファイルは版2→3の変換で約束の位置にそろうため、今あるデータの見た目は変わらない。 | 消す:ソース | `js/io/DocumentSerializer.js` `migrateVersion2To3` |  |  |
| A3-4114 | 999「(i) `Ellipse.setVert」 | (i) Ellipse.setVertex は今の約束の位置を前提にした式で、回した・裏返した円・弧では正しくない（本番の経路は無い）。 | 消す:ソース | `js/shapes/Ellipse.js` `setVertex` |  |  |
| A3-4115 | 999「版4のJSを版3までのエディタで開くと」 | (j) 版4のJSを版3までのエディタで開くと「対応していない版」になり、作業データの版3も古いエディタでは全体が断られる（古い版との互換の履歴）。 | 消す:経緯 |  |  |  |
| A3-4116 | 1000「Phase 10-02の分のとおり」 | やらないこと：1章「存在しないもの」のPhase 10-02の分のとおり（参照）。 | 消す:経緯 |  |  |  |
| A3-4117 | 1001「規則（`RotationRules`・」 | 規則・押下の判定表・カーソルの判定表・円と弧の読み方・当たり判定・変形・弧の結合・外枠・版2→3の変換・書き出しの rotation・保存の往復・findCancelableDragBinding への受け渡しは自動テストで確かめている。 | 消す:ソース | `test/core/RotationRules.test.js` `hitTestRotationZone`・`test/core/ScaleHandleRules.test.js` `collectFrameCorners：外枠の角の位置`・`test/core/InputModes.test.js` `CANCELABLE_DRAG_STATES`・`test/core/PressActionRules.test.js` `resolvePressAction：回転の範囲（第4引数）`・`test/core/CursorShapeRules.test.js` `resolveCursorShape：回転のカーソル(3c)`・`test/shapes/Ellipse.test.js` `Ellipse の形の読み方（回転・裏返し）と描画・描画要素`・`test/shapes/Ellipse.test.js` `Ellipse の当たり判定（回した・裏返した円・弧）`・`test/shapes/Ellipse.test.js` `Ellipse.createTransformed（回転・傾き・Phase 10-02）`・`test/shapes/PathJoinRules.test.js` `端点の読み方`・`test/io/SpriteSerializer.test.js` `SpriteSerializer: 回した楕円の外枠と版4（Phase 10-02）`・`test/io/DocumentSerializer.migration.test.js` `DocumentSerializer: 版2→版3のマイグレーション（円・弧の点を約束の位置へそろえる）`・`test/io/DocumentSerializer.roundtrip.test.js` `回した図形の往復（Phase 10-02）`・`test/core/KeyboardShortcuts.test.js` `findCancelableDragBinding 拡大縮小のドラッグ中のcancelの例外` |  |  |
| A3-4118 | 1001「`InputTracker`の回転の配線」 | InputTracker の回転の配線・CanvasManager の傾いた外枠の描画・main.js の配線・回転のカーソルの実際の絵と向き・ピッカーを開いたままの回転・離した瞬間の再描画は node --test で確かめられず、発注者のテストプレイで確かめる範囲。 | 残す:3章 |  |  |  |
| A3-4119 | 1001「発注者のテストプレイで確かめる範囲」 | いずれも発注者のテストプレイで確かめる範囲。 | 消す:経緯 |  |  |  |
| A3-4120 | 1001「確認項目は`_log/res/26112」 | 確認項目の RES への参照。 | 消す:経緯 |  |  |  |
| A3-4121 | 1001「に発注者のテストプレイで合格」 | 2026-11-22に発注者のテストプレイで合格したという記録。 | 消す:経緯 |  |  |  |
| A3-4122 | 1002「Phase 11-05」 | 対象の節に付いたPhase番号。 | 消す:経緯 |  |  |  |
| A3-4123 | 1002「回転の控え（押下時の図形）も」 | 回転の控え（押下時の図形）は選択中の変えられる図形（getEditableSelectedShapes()）。 | 消す:ソース | `js/core/InputTracker.js` `#beginRotateSelection`・`js/core/VectorModel.js` `getEditableSelectedShapes` | PROJECT_ARCHITECTURE.md:1022 |  |
| A3-4124 | 1003「基準点・大きさと角度の数値入力・反転」 | 27.の見出し。基準点・大きさと角度の数値入力・反転に関わるモジュールの一覧（OptionBarSizeGroup・OptionBarTransformGroup ⇄ main.js → TransformInputEditor → TransformInputRules・ReferencePointRules・TransformInputSettings・NudgeTargetRules・ShapeExtentReader、KeyboardShortcuts・RotationRules・InputTracker）。 | 消す:ソース | `js/edit/TransformInputEditor.js` `TransformInputEditor`・`js/palette/OptionBarSizeGroup.js` `OptionBarSizeGroup`・`js/palette/OptionBarTransformGroup.js` `OptionBarTransformGroup` | PROJECT_ARCHITECTURE.md:1006 |  |
| A3-4125 | 1003「Phase 10-03）：選択」 | 基準点・数値入力・反転を足したPhase番号。 | 消す:経緯 |  |  |  |
| A3-4126 | 1003「幅・高さ・角度を数値で指定し」 | 選択（V）で図形を1つ以上選んでいるとき、基準点（外枠の四隅・辺の中央・中心の9か所から1つ）を選び、幅・高さ・角度を数値で指定し、縦横に反転できる。 | 消す:ソース | `js/edit/TransformInputEditor.js` `TransformInputEditor`・`js/core/ReferencePointRules.js` `REFERENCE_POINT` |  |  |
| A3-4127 | 1003「幅・高さの変更・回転（ドラッグ・数値）」 | 幅・高さの変更・回転（ドラッグ・数値）・反転は基準点を動かさずに行い、位置の欄は線を含まない外枠の上の基準点の位置を表す。 | 消す:ソース | `js/edit/TransformInputEditor.js` `TransformInputEditor`・`js/edit/PositionInputEditor.js` `PositionInputEditor` | PROJECT_ARCHITECTURE.md:1016・1017 |  |
| A3-4128 | 1003「オプションバーは2行」 | オプションバーは2行。 | 消す:ソース | `index.html`（コード） | PROJECT_ARCHITECTURE.md:1017 |  |
| A3-4129 | 1003「2行になった（13.）」 | オプションバーが2行になったという変更の記録。 | 消す:経緯 |  |  |  |
| A3-4130 | 1003「作業データ形式（当時の版3」 | 作業データ形式の当時の版の記録。 | 消す:経緯 |  |  |  |
| A3-4131 | 1003「今は5）・書き出し形式」 | 作業データ形式・書き出し形式の今の版は5。 | 消す:ソース | `js/io/DocumentSerializer.js` `CURRENT_DOCUMENT_VERSION`・`js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION`（コード） | PROJECT_ARCHITECTURE.md:997 |  |
| A3-4132 | 1003「当時の版4。今は5）」 | 書き出し形式の当時の版の記録。 | 消す:経緯 |  |  |  |
| A3-4133 | 1003「履歴のエントリの形は変えない」 | 履歴のエントリの形は変えない（過去との比較）。 | 消す:経緯 |  |  |  |
| A3-4134 | 1003「基準点・比率の鍵は保存しない」 | 基準点・比率の鍵は保存しない。 | 消す:ソース | `js/core/TransformInputSettings.js` `TransformInputSettings` | PROJECT_ARCHITECTURE.md:1015 |  |
| A3-4135 | 1003「外枠のハンドルの拡大縮小（25.）は」 | 外枠のハンドルの拡大縮小は基準点を使わない。 | 移す:JSDoc | `js/core/ScaleHandleRules.js` `computeBoundsScale` | PROJECT_ARCHITECTURE.md:991・1016 |  |
| A3-4136 | 1003「基準点を使わず今のまま」 | 基準点を使わず今のまま（過去との比較）。 | 消す:経緯 |  |  |  |
| A3-4137 | 1004「**流れ（表示）**」 | model.onChange・transformInputSettings.onChange → syncOptionBarSizeGroup()（main.js の // 7.13.）→ getSizeView() → OptionBarSizeGroup.render(view)、syncOptionBarTransformGroup()（// 7.14.）→ getTransformView() → render(view)。位置の欄は syncOptionBarPositionGroup()（// 7.10.）。どれも起動時にも1回呼ぶ。 | 消す:ソース | `js/main.js` `syncOptionBarSizeGroup`・`js/main.js` `syncOptionBarTransformGroup` |  |  |
| A3-4138 | 1004「選択・モード・取り消し/やり直し」 | 選択・モード・取り消し/やり直し・図形の変更は既存の model.onChange で追従する。 | 消す:ソース | `js/main.js` `syncOptionBarSizeGroup` |  |  |
| A3-4139 | 1004「基準点・比率の鍵のボタンは図形を変えず」 | 基準点・比率の鍵のボタンは図形を変えず model.onChange が来ないため、transformInputSettings.onChange に3つの同期関数を登録する。 | 消す:ソース | `js/main.js` `syncOptionBarSizeGroup` |  |  |
| A3-4140 | 1004「キャンバスは再描画しない＝基準点の印」 | unitSnapSettings.onChange と同じ形。キャンバスは再描画しない（基準点の印はキャンバスに出さない）。 | 移す:JSDoc | `js/main.js` `syncOptionBarSizeGroup` |  |  |
| A3-4141 | 1005「**流れ（入力）**」 | 幅・高さの欄の change → OptionBarSizeGroup が onSizeChange(軸, 欄の文字列) → main.js のコールバックが TransformInputEditor.setSize(軸, 文字列) の戻り値をそのまま返す。 | 消す:ソース | `js/palette/OptionBarSizeGroup.js` `OptionBarSizeGroup`・`js/edit/TransformInputEditor.js` `setSize` |  |  |
| A3-4142 | 1005「角度の欄の`change` → `Opt」 | 角度の欄の change → OptionBarTransformGroup の onAngleChange(文字列) → rotateBy(文字列)。 | 消す:ソース | `js/palette/OptionBarTransformGroup.js` `OptionBarTransformGroup`・`js/edit/TransformInputEditor.js` `rotateBy` |  |  |
| A3-4143 | 1005「反転のボタンの`click`・`Shif」 | 反転のボタンの click・Shift+H・Shift+V → どちらも main.js の performFlip(軸)（isDragging() なら false、ほかは TransformInputEditor.flip(軸) の戻り値）。 | 消す:ソース | `js/main.js` `performFlip`・`js/core/KeyboardShortcuts.js` `ShortcutActions` | PROJECT_ARCHITECTURE.md:1011 |  |
| A3-4144 | 1005「基準点のボタンの`click` → `o」 | 基準点のボタンの click → onReferencePointSelect(名前) → transformInputSettings.setReferencePoint(名前)、🔒の click → onAspectLockToggle() → toggleAspectLock()（どちらも通知で表示が追従する）。 | 消す:ソース | `js/palette/OptionBarTransformGroup.js` `OptionBarTransformGroupActions`・`js/palette/OptionBarSizeGroup.js` `OptionBarSizeGroupActions`・`js/core/TransformInputSettings.js` `setReferencePoint` |  |  |
| A3-4145 | 1005「`setSize`・`rotateBy`」 | setSize・rotateBy・flip は①resolveNudgeTarget で対象を決め②ShapeExtentReader.getSelectedGeometryBounds() の外枠から resolveReferencePointPosition で基準点の位置を求め③TransformInputRules の変換を求め（押せない・受理しないなら null＝false で記録先に触れない）④beginEdit → replaceShapesKeepingIds → commitEdit() の順に進める。 | 消す:ソース | `js/edit/TransformInputEditor.js` `TransformInputEditor`・`js/edit/TransformInputEditor.js` `#apply`・`js/edit/TransformInputEditor.js` `#resolveFrame` |  |  |
| A3-4146 | 1006「**モジュールの分担**」 | DOM＝palette/OptionBarSizeGroup・OptionBarTransformGroup（表示と通知のみ。import なし。基準点の名前は持たずボタンの data-reference-point を渡すだけ）。 | 消す:ソース | `js/palette/OptionBarSizeGroup.js` `OptionBarSizeGroup`・`js/palette/OptionBarTransformGroup.js` `OptionBarTransformGroup` |  |  |
| A3-4147 | 1006「規則＝`edit/TransformIn」 | 規則＝edit/TransformInputRules（押せる条件・表示内容・幅と高さと回転と反転の変換。状態なし・DOMなし）。 | 消す:ソース | `js/edit/TransformInputRules.js` `先頭の責務定義` |  |  |
| A3-4148 | 1006「手順＝`edit/Transform」 | 手順＝edit/TransformInputEditor（1件の編集操作と表示内容の照会）。 | 消す:ソース | `js/edit/TransformInputEditor.js` `先頭の責務定義` |  |  |
| A3-4149 | 1006「基準点＝`core/ReferenceP」 | 基準点＝core/ReferencePointRules（名前の唯一の定義と位置の求め方。状態なし）・core/TransformInputSettings（基準点・比率の鍵の持ち主）。 | 消す:ソース | `js/core/ReferencePointRules.js` `先頭の責務定義`・`js/core/TransformInputSettings.js` `先頭の責務定義` | PROJECT_ARCHITECTURE.md:1008・1015 |  |
| A3-4150 | 1006「配線＝`main.js`（`// 3.4」 | 配線＝main.js（// 3.4. で設定の持ち主を生成、// 4. で InputTracker の第7引数へ getReferencePoint、// 7.10.・// 7.13.・// 7.14.、// 8. の flipHorizontal・flipVertical。判定・計算を持たず、performFlip のドラッグ中の受理判定だけ）。 | 消す:ソース | `js/main.js` `performFlip`・`js/main.js` `syncOptionBarSizeGroup` |  |  |
| A3-4151 | 1006「変換の式は新しく書かず」 | 変換の式は新しく書かず、幅・高さ・反転＝ScaleHandleRules.toScaleTransform、角度＝RotationRules.toRotationTransform を呼ぶ（TransformInputRules が import）。 | 残す:2章 | `js/core/ScaleHandleRules.js` `toScaleTransform`・`js/core/RotationRules.js` `toRotationTransform`（持ち主。ほかで変換の式を書かない） | PROJECT_ARCHITECTURE.md:992 |  |
| A3-4152 | 1006「`InputTracker`には計算・判」 | InputTracker には計算・判定表を足していない（照会 getReferencePoint の受け渡しだけ）。 | 消す:ソース | `js/core/InputTracker.js` `InputTracker` | PROJECT_ARCHITECTURE.md:991 |  |
| A3-4153 | 1007「**押せる条件**：`Transform」 | 押せる条件は TransformInputRules.canTransformSelection(target, bounds) の1か所（target＝resolveNudgeTarget の結果が type: shapes、かつ線を含まない外枠の4つの値が有限）。表示と手順が同じ判定を共有する。 | 消す:ソース | `js/edit/TransformInputRules.js` `canTransformSelection` |  |  |
| A3-4154 | 1007「操作モードの値は`edit/`で解釈しな」 | 操作モードの値は edit/ で解釈しない。 | 消す:ソース | `js/edit/TransformInputRules.js` `先頭の責務定義` |  |  |
| A3-4155 | 1007「押せないとき、幅・高さ・角度の欄は空で」 | 押せないとき、幅・高さ・角度の欄は空で disabled、基準点の9つのボタン・🔒・反転も disabled（基準点・🔒の押された見た目は外れるが設定の値は保たれる）。 | 消す:ソース | `js/edit/TransformInputRules.js` `buildSizeInputView`・`js/edit/TransformInputRules.js` `buildTransformInputView` |  |  |
| A3-4156 | 1007「頂点の選択（`A`）・図形作成」 | 頂点の選択（A）・図形作成・キャンバス移動では押せない（頂点だけの拡大縮小・回転・反転はしない）。 | 消す:ソース | `js/edit/TransformInputEditor.js` `TransformInputEditor`・`js/edit/TransformInputRules.js` `canTransformSelection`・`js/core/NudgeTargetRules.js` `resolveNudgeTarget` |  |  |
| A3-4157 | 1007「幅0の向き（垂直な直線の幅など）」 | 幅0の向き（垂直な直線の幅など）はその欄だけ押せない（0.0 を出す）。 | 消す:ソース | `js/edit/TransformInputRules.js` `buildSizeInputView` |  |  |
| A3-4158 | 1008「**基準点の位置の求め方**」 | 基準点の位置の求め方は ReferencePointRules.resolveReferencePointPosition(bounds, referencePoint) の1か所（位置の欄・TransformInputEditor・ドラッグの回転の中心の3つが使う）。 | 残す:2章 | `js/core/ReferencePointRules.js` `resolveReferencePointPosition` | PROJECT_ARCHITECTURE.md:989・991 |  |
| A3-4159 | 1008「外枠は常に`ShapeExtent」 | 外枠は常に ShapeExtentReader.getSelectedGeometryBounds()（線を含まない外枠）。 | 消す:ソース | `js/edit/ShapeExtentReader.js` `getSelectedGeometryBounds` |  |  |
| A3-4160 | 1008「基準点は9つの名前（」 | 基準点は9つの名前（nw・n・ne・w・center・e・sw・s・se。四隅・辺の中央は外枠のハンドルと同じ文字列、中心は center。既定は中心）だけを TransformInputSettings が覚え、位置は覚えず毎回今の外枠から求める。 | 消す:ソース | `js/core/ReferencePointRules.js` `REFERENCE_POINT`・`js/core/ReferencePointRules.js` `DEFAULT_REFERENCE_POINT`・`js/core/TransformInputSettings.js` `TransformInputSettings` |  |  |
| A3-4161 | 1008「名前の文字を`includes`で読まず」 | 名前の文字を includes で読まず表で引く（center が e・n を含むため）。 | 移す:JSDoc | `js/core/ReferencePointRules.js` `REFERENCE_POINT_AXES` |  |  |
| A3-4162 | 1008「名前でない値は中心として扱う」 | 名前でない値は中心として扱う。 | 消す:ソース | `js/core/ReferencePointRules.js` `resolveReferencePointPosition` |  |  |
| A3-4163 | 1008「中心の式は`ScaleHandl」 | 中心の式は ScaleHandleRules.computeFrameCenter を呼ぶ（写さない）。 | 消す:ソース | `js/core/ReferencePointRules.js` `resolveReferencePointPosition`・`js/core/RotationRules.js` `computeRotationCenter` | PROJECT_ARCHITECTURE.md:989 |  |
| A3-4164 | 1008「`index.html`の`data-」 | index.html の data-reference-point は REFERENCE_POINT の値と同じ文字列（二重定義。変えるときはそろえる）。 | 消す:ソース | `js/core/ReferencePointRules.js` `REFERENCE_POINT` |  |  |
| A3-4165 | 1009「**幅と高さ**（`resolveS」 | 幅と高さ resolveSizeTransform：入れた値÷丸める前の実際の長さを倍率にして、基準点を動かさない拡大縮小を選んだ図形全体に当てる（複数選択は選択全体の外枠の比率）。空・数値でない・0以下・今と同じ値・その軸の長さが0は受理しない（null）。比率の鍵が ON ならもう一方の軸も同じ倍率（その軸の長さが0なら1）、OFF ならもう一方は1。 | 消す:ソース | `js/edit/TransformInputRules.js` `resolveSizeTransform` |  |  |
| A3-4166 | 1009「欄に出す幅・高さは線を含まない外枠」 | 欄に出す幅・高さは線を含まない外枠。 | 消す:ソース | `js/edit/TransformInputRules.js` `buildSizeInputView`・`js/edit/ShapeExtentReader.js` `getSelectedGeometryBounds` | PROJECT_ARCHITECTURE.md:1019 |  |
| A3-4167 | 1009「ステータスバーの`W:`・`H:`は線を」 | ステータスバーの W:・H: は線を含む外枠で、線の太さの分だけ値が違う。 | 消す:ソース | `js/edit/ShapeExtentReader.js` `getSelectedBounds` | PROJECT_ARCHITECTURE.md:1019 |  |
| A3-4168 | 1009「線の太さは変えない。表示」 | 線の太さは変えない。表示の丸め（小数第1位）を倍率へ持ち込まない。 | 消す:ソース | `js/edit/TransformInputRules.js` `resolveSizeTransform`・`js/shapes/Ellipse.js` `createTransformed` |  |  |
| A3-4169 | 1010「**角度**（`resolveRot」 | 角度 resolveRotationTransform：欄はプラス＝反時計回り（ドラッグの回転は時計回りが正のため、手前で符号を変えて toRotationTransform(基準点, −(度 × π / 180)) へ渡す）。空・数値でない・0は受理しない。360°以上・−360°以下もそのまま（刻みは当てない）。 | 消す:ソース | `js/edit/TransformInputRules.js` `resolveRotationTransform` |  |  |
| A3-4170 | 1010「確定（`change`）すると、その角度」 | 確定（change）すると、その角度だけ基準点の周りに回し、欄は0へ戻る（受理しなくても戻る）。 | 消す:ソース | `js/palette/OptionBarTransformGroup.js` `OptionBarTransformGroup`・`js/edit/TransformInputRules.js` `ANGLE_INPUT_IDLE_TEXT` |  |  |
| A3-4171 | 1010「90°の倍数のちょうどの値の扱いは」 | 90°の倍数のちょうどの値の扱いは toRotationTransform の規則が効く。 | 消す:ソース | `js/core/RotationRules.js` `toRotationTransform` | PROJECT_ARCHITECTURE.md:992 |  |
| A3-4172 | 1010「回した結果は図形の座標そのものに入り」 | 回した結果は図形の座標そのものに入り、回した角度は図形に残らない。 | 消す:ソース | `js/shapes/Ellipse.js` `createTransformed` | PROJECT_ARCHITECTURE.md:986 |  |
| A3-4173 | 1011「**反転**（`resolveFlipT」 | 反転 resolveFlipTransform：拡大縮小の倍率−1として作る（横＝scaleX: −1、縦＝scaleY: −1、動かない点は基準点）。 | 消す:ソース | `js/edit/TransformInputRules.js` `resolveFlipTransform` |  |  |
| A3-4174 | 1011「ボタン（`#option-flip-ho」 | ボタン（#option-flip-horizontal・#option-flip-vertical。title は「横に反転 (Shift+H)」「縦に反転 (Shift+V)」）。 | 消す:ソース | `index.html`（コード） |  |  |
| A3-4175 | 1011「と`Shift`+`H`・`Shift`」 | ボタンと Shift+H・Shift+V は同じ performFlip を呼ぶ。ドラッグ中は受理しない（main.js が isDragging() を見る）。 | 消す:ソース | `js/main.js` `performFlip` | PROJECT_ARCHITECTURE.md:1005 |  |
| A3-4176 | 1011「キーは選択（`V`）で図形を選んでいると」 | キーは選択（V）で図形を選んでいるときだけ受理（preventDefault()）し、ほかでは一致しても false で何もしない。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions` |  |  |
| A3-4177 | 1011「円・弧も反転できる（弧の」 | 円・弧も反転できる（弧の縦の反転で下半分の弧になる）。 | 消す:ソース | `js/shapes/Ellipse.js` `createTransformed` |  |  |
| A3-4178 | 1011「前後が同じになる反転（幅0の向きなど）」 | 前後が同じになる反転（幅0の向きなど）は図形が変わらず記録されない（true は返る）。 | 消す:ソース | `js/edit/TransformInputEditor.js` `#apply`・`js/edit/TransformInputEditor.js` `flip` |  |  |
| A3-4179 | 1012「**数字の形・確定の契機とフォ」 | 欄に出す数字は StatusReadoutRules.formatReadoutNumber（小数第1位）。 | 消す:ソース | `js/core/StatusReadoutRules.js` `formatReadoutNumber` |  |  |
| A3-4180 | 1012「`<input type="number」 | <input type="number"> で change だけで確定し input は購読しない。 | 消す:ソース | `js/palette/OptionBarSizeGroup.js` `OptionBarSizeGroup`・`index.html`（コード） |  |  |
| A3-4181 | 1012「幅・高さの欄は位置の欄と同じく」 | 幅・高さの欄は、受理しなかったときと blur のときに最後の表示へ書き戻す（フォーカスがある間は書き換えない）。 | 消す:ソース | `js/palette/OptionBarSizeGroup.js` `OptionBarSizeGroup` |  |  |
| A3-4182 | 1012「角度の欄は`change`のたび戻り値に」 | 角度の欄は change のたび戻り値によらず最後の表示（0）へ書き戻す（フォーカスが残っていても）。 | 消す:ソース | `js/palette/OptionBarTransformGroup.js` `OptionBarTransformGroup` |  |  |
| A3-4183 | 1012「欄にフォーカスがある間はショートカットが」 | 欄にフォーカスがある間はショートカットが働かない。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `#handleKeyDown` |  |  |
| A3-4184 | 1013「**ドラッグ中・スナップ**」 | 幅・高さ・角度はドラッグ中も拒まない（isDragging() を見ない）。反転だけ拒む。 | 消す:ソース | `js/edit/TransformInputEditor.js` `TransformInputEditor`・`js/main.js` `performFlip` |  |  |
| A3-4185 | 1013「Phase 11-03で、一覧の行」 | 一覧の行のドラッグ中を足したPhase番号。 | 消す:経緯 |  |  |  |
| A3-4186 | 1013「一覧の行のドラッグ中〔閾値以前を含む〕は」 | 一覧の行のドラッグ中（閾値以前を含む）は KeyboardShortcuts の isDragging が真になり、Shift+H・Shift+V のキーも受理されない。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions` |  |  |
| A3-4187 | 1013「欄・ボタンの経路は変わらない」 | 欄・ボタンの経路は変わらない（過去との比較）。 | 消す:経緯 |  |  |  |
| A3-4188 | 1013「スナップ（`UnitSnapSettin」 | スナップ・端点への吸い付きは数値の入力に当てない（TransformInputEditor は UnitSnapSettings を知らない）。 | 消す:ソース | `js/edit/TransformInputEditor.js` `TransformInputEditor` |  |  |
| A3-4189 | 1014「**確定1回が取り消し1件**」 | TransformInputEditor の #apply は beginEdit() → replaceShapesKeepingIds → commitEdit()（まとめの鍵なし）。 | 消す:ソース | `js/edit/TransformInputEditor.js` `#apply` |  |  |
| A3-4190 | 1014「取り消し・やり直しでも選択・`id`・並」 | 取り消し・やり直しでも選択・id・並びは変わらない（replaceShapesKeepingIds は選択に触れない）。 | 消す:ソース | `js/core/VectorModel.js` `replaceShapesKeepingIds` |  |  |
| A3-4191 | 1015「**保存しないもの**」 | 基準点・比率の鍵は core/TransformInputSettings だけが持ち、作業データ・書き出し・スナップショット（履歴）・保存先・VectorModel に入れない。 | 残す:2章 | `js/core/TransformInputSettings.js` `TransformInputSettings` | PROJECT_ARCHITECTURE.md:1003 |  |
| A3-4192 | 1015「キャンバスの切り替え・選択の変更・」 | キャンバスの切り替え・選択の変更・取り消し/やり直しでは触れず、ページを開き直すと初期値（基準点＝中心・鍵＝外れている）に戻る。 | 消す:ソース | `js/core/TransformInputSettings.js` `TransformInputSettings` |  |  |
| A3-4193 | 1015「不正な値は`console.warn`し」 | 不正な値は console.warn して何もしない、変わらなければ通知しない。 | 消す:ソース | `js/core/TransformInputSettings.js` `setReferencePoint`・`js/core/TransformInputSettings.js` `setAspectLocked` |  |  |
| A3-4194 | 1015「`InputTracker`・`edit」 | InputTracker・edit/ は main.js が注入する照会関数（getReferencePoint・isAspectLocked）だけで読む（クラスを知らない）。 | 消す:ソース | `js/core/InputTracker.js` `InputAssist`・`js/edit/TransformInputEditor.js` `TransformInputEditor` |  |  |
| A3-4195 | 1016「**位置の欄・ドラッグの回転との関係**」 | 位置の欄は基準点の位置の0×0の範囲を PositionInputRules へ渡して「基準点を入力値へ動かす量」にする。 | 消す:ソース | `js/edit/PositionInputEditor.js` `#resolveTargetAndBounds` |  |  |
| A3-4196 | 1016「（規則は変えていない）」 | 規則は変えていない（過去との比較）。 | 消す:経緯 |  |  |  |
| A3-4197 | 1016「ドラッグの回転（26.）の中心は引き始め」 | ドラッグの回転の中心は引き始めの外枠の上の基準点（基準点が中心なら中心の値）。 | 消す:ソース | `js/core/RotationRules.js` `computeRotationCenter` | PROJECT_ARCHITECTURE.md:991 |  |
| A3-4198 | 1016「外枠のハンドルの拡大縮小（25.）は基準」 | 外枠のハンドルの拡大縮小は基準点を使わない。 | 移す:JSDoc | `js/core/ScaleHandleRules.js` `computeBoundsScale` | PROJECT_ARCHITECTURE.md:991・1003 |  |
| A3-4199 | 1017「**発注者の決定**：基準点は外枠の9か」 | 基準点は外枠の9か所（初期は中心）。 | 消す:ソース | `js/core/ReferencePointRules.js` `REFERENCE_POINT`・`js/core/ReferencePointRules.js` `DEFAULT_REFERENCE_POINT` |  |  |
| A3-4200 | 1017「位置の欄は線を含まない外枠の上の基準点」 | 位置の欄は線を含まない外枠の上の基準点。 | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor` | PROJECT_ARCHITECTURE.md:1003 |  |
| A3-4201 | 1017「Phase 08-04の発注者の決定」 | Phase 08-04の決定（図形の位置は線を含む外枠の左上）を本作業の決定で置き換えた記録。 | 消す:経緯 |  |  |  |
| A3-4202 | 1017「頂点（`A`）は今のまま」 | 頂点（A）は今のまま（過去との比較）。 | 消す:経緯 |  |  |  |
| A3-4203 | 1017「幅と高さは基準点を動かさず比率の鍵つき」 | 幅と高さは基準点を動かさず比率の鍵つき・角度は反時計回りが正で確定すると0に戻る・反転は縦横2ボタンと Shift+H・Shift+V。 | 消す:ソース | `js/edit/TransformInputRules.js` `resolveSizeTransform`・`js/edit/TransformInputRules.js` `resolveRotationTransform`・`js/edit/TransformInputRules.js` `ANGLE_INPUT_IDLE_TEXT`・`js/main.js` `performFlip` |  |  |
| A3-4204 | 1017「オプションバーは2行（高さ80px）」 | オプションバーは2行（高さ80px）。 | 消す:ソース | `index.html`（コード） | PROJECT_ARCHITECTURE.md:1003 |  |
| A3-4205 | 1017「**2026-11-22**」 | 日付の記録。 | 消す:経緯 |  |  |  |
| A3-4206 | 1017「2行目の位置〜大きさの並びは」 | 2行目の位置〜大きさの並びは X: Y: │ W: 🔒 H: px で、単位は大きさのまとまりの px 1つ。 | 消す:ソース | `index.html`（コード） |  |  |
| A3-4207 | 1017「px</span>`を消して」 | 位置のまとまりの単位の span を消した変更の記録。 | 消す:経緯 |  |  |  |
| A3-4208 | 1018「**計画の設計判断**：(1) 新しい」 | 計画の設計判断の見出し。 | 消す:経緯 |  |  |  |
| A3-4209 | 1018「新しいまとまりを2つ（大きさ・変形）」 | 新しいまとまりを2つ（大きさ・変形）に分ける。 | 消す:ソース | `js/palette/OptionBarSizeGroup.js` `先頭の責務定義`・`js/palette/OptionBarTransformGroup.js` `先頭の責務定義` |  |  |
| A3-4210 | 1018「UI部品・ブロックは変えない」 | 位置のまとまり・UI部品・ブロックは変えない（13.の「足すだけで既存のものを変えない」に従う）。 | 消す:経緯 |  |  |  |
| A3-4211 | 1018「基準点・鍵を`UnitSnapSet」 | 基準点・鍵を UnitSnapSettings へ足さず TransformInputSettings にした（スナップは入力の座標の丸めで別の設定。InputTracker と edit/ の両方が使うため core/）。 | 移す:JSDoc | `js/core/TransformInputSettings.js` `TransformInputSettings` |  |  |
| A3-4212 | 1018「同期はコールバックから同期関数を直接呼ば」 | 同期はコールバックから同期関数を直接呼ばず、設定の持ち主の onChange に同期関数を登録する（設定に依存する表示が増えても配線を直さずに済む）。 | 移す:JSDoc | `js/main.js` `syncOptionBarSizeGroup` |  |  |
| A3-4213 | 1018「反転は新しい変換の式を作らず」 | 反転は新しい変換の式を作らず拡大縮小の倍率−1とした。 | 消す:ソース | `js/edit/TransformInputRules.js` `resolveFlipTransform` | PROJECT_ARCHITECTURE.md:1011 |  |
| A3-4214 | 1018「入力の数値の判定3行（」 | 入力の数値の判定3行（typeof text が文字列でない・text.trim() が空・Number(text)・Number.isFinite）が PositionInputRules.resolvePositionDelta と TransformInputRules の非公開 parseInputNumber の2か所にある。 | 消す:ソース | `js/edit/TransformInputRules.js` `parseInputNumber`（コード） |  |  |
| A3-4215 | 1018「本作業では共通の関数にまとめなかった」 | PositionInputRules を変えないため本作業では共通の関数にまとめなかった（過去・作業の記録）。 | 消す:経緯 |  |  |  |
| A3-4216 | 1018「受理の条件は欄ごとに違う」 | 受理の条件は欄ごとに違う（共通の関数にまとめない理由）。 | 移す:JSDoc | `js/edit/TransformInputRules.js` `parseInputNumber` |  |  |
| A3-4217 | 1018「まとめるときは`PositionInp」 | まとめるときは PositionInputRules を変えることになる（今後の予定・注意）。 | 消す:経緯 |  |  |  |
| A3-4218 | 1018「`KeyboardShortcuts`の」 | KeyboardShortcuts の action を flipHorizontal・flipVertical の2つに分けた（core/ が edit/ の FLIP_AXIS を知らないため）。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS` |  |  |
| A3-4219 | 1019「**ふるまいの注意**：(a) ページを」 | (a) ページを開いた直後から位置の欄は「線を含まない外枠の中心」を出す。 | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor`・`js/core/ReferencePointRules.js` `DEFAULT_REFERENCE_POINT` |  |  |
| A3-4220 | 1019「線の太さを変えても図形の位置の表示は変わ」 | (b) 線の太さを変えても図形の位置の表示は変わらない（位置は線を含まない外枠）。 | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor` | PROJECT_ARCHITECTURE.md:1009 |  |
| A3-4221 | 1019「ステータスバーの`W:`・`H:`・整列」 | ステータスバーの W:・H:・整列・分布・書き出しの bounds は線を含む外枠。 | 消す:ソース | `js/edit/ShapeExtentReader.js` `getSelectedBounds` | PROJECT_ARCHITECTURE.md:1009 |  |
| A3-4222 | 1019「は今のまま線を含む外枠」 | 線を含む外枠は今のまま（過去との比較）。 | 消す:経緯 |  |  |  |
| A3-4223 | 1019「(c) 基準点・🔒のボタンは図形を変えな」 | (c) 基準点・🔒のボタンは図形を変えないため取り消しの対象外。 | 消す:ソース | `js/core/TransformInputSettings.js` `TransformInputSettings` |  |  |
| A3-4224 | 1019「（反転の前から）に三角関数由来」 | 弧の外枠の値の誤差が反転の前からあったという過去との比較。 | 消す:経緯 |  |  |  |
| A3-4225 | 1019「回した円・弧の座標と、弧の外枠の値」 | (d) 回した円・弧の座標と弧の外枠の値に三角関数由来の約1e-14の誤差が出る（裏返した円・弧の座標には出ない）。 | 移す:JSDoc | `js/shapes/Ellipse.js` `createTransformed` |  |  |
| A3-4226 | 1019「テストは許容誤差で比べる」 | テストは許容誤差で比べる。 | 移す:先頭 | `test/shapes/Ellipse.test.js` |  |  |
| A3-4227 | 1020「Phase 10-03の分のとおり」 | やらないこと：1章「存在しないもの」のPhase 10-03の分のとおり（参照）。 | 消す:経緯 |  |  |  |
| A3-4228 | 1021「規則（`ReferencePointR」 | 規則（ReferencePointRules・TransformInputRules）・設定の持ち主・位置の欄の基準点・RotationRules.computeRotationCenter の基準点・手順（TransformInputEditor。取り消し1件・保存・書き出しの往復を含む）・キーの対応表は自動テストで確かめている。 | 消す:ソース | `test/core/ReferencePointRules.test.js` `resolveReferencePointPosition`・`test/edit/TransformInputRules.test.js` `先頭の責務定義`・`test/core/TransformInputSettings.test.js` `TransformInputSettings 基準点`・`test/edit/PositionInputEditor.test.js` `先頭の責務定義`・`test/core/RotationRules.test.js` `computeRotationCenter`・`test/edit/TransformInputEditor.test.js` `先頭の責務定義`・`test/core/KeyboardShortcuts.keydown.test.js` `先頭の責務定義` |  |  |
| A3-4229 | 1021「（件数は`_doc/arch/16」 | テスト件数の参照先。 | 消す:経緯 |  |  |  |
| A3-4230 | 1021「tests 2467 / suites」 | Phase 10-03の完了時はtests 2467 / suites 400。 | 消す:経緯 |  |  |  |
| A3-4231 | 1021「2行の見た目と1280px幅での収まり」 | index.html の2行の見た目と1280px幅での収まり・定規・パレットの位置・キャンバスの座標、DOM、配線、type="number" の change・blur は node --test で確かめられず、発注者のテストプレイで確かめる範囲。 | 消す:経緯 |  |  |  |
| A3-4232 | 1021「確認項目は`_log/res/26112」 | 確認項目の RES への参照。 | 消す:経緯 |  |  |  |
| A3-4233 | 1021「に発注者のテストプレイで合格」 | 2026-11-22に発注者のテストプレイで合格したという記録。 | 消す:経緯 |  |  |  |
| A3-4234 | 1022「Phase 11-05」 | 対象の節に付いたPhase番号。 | 消す:経緯 |  |  |  |
| A3-4235 | 1022「幅・高さ・角度・反転の数値入力の対象は」 | 幅・高さ・角度・反転の数値入力の対象は getEditableSelectedIds()（押せる条件・表示内容も変えられる図形だけから求める。外枠は線を含まない外枠）。 | 消す:ソース | `js/edit/TransformInputEditor.js` `#resolveFrame`・`js/edit/TransformInputEditor.js` `TransformInputEditor` | PROJECT_ARCHITECTURE.md:1002 |  |
| A3-4236 | 1022「基準点・比率の鍵は変わらない」 | 基準点・比率の鍵は変わらない（過去との比較）。 | 消す:経緯 |  |  |  |
| A3-4237 | 1024「**メニューの「横に反転」「縦に反転」 | メニューの「横に反転」「縦に反転」は Shift+H・Shift+V と同じ注入の flipHorizontal・flipVertical（performFlip）を呼ぶ。 | 消す:ソース | `js/core/MenuItemRules.js` `MENU_DEFINITIONS`・`js/main.js` `performFlip` | PROJECT_ARCHITECTURE.md:1011 |  |
| A3-4238 | 1024「押せる/押せないはオプションバー」 | 押せる/押せないはオプションバーの反転のボタンと同じ transformInputEditor.getTransformView().disabled（MenuBarWiring が集めて MenuItemRules が求める）。 | 消す:ソース | `js/wiring/MenuBarWiring.js` `MenuBarWiring`・`js/core/MenuItemRules.js` `resolveMenuItemStates` |  |  |
| A3-4241 | 992「`computeRotationAn」 | 回した角度を求める唯一の箇所は computeRotationAngle。 | 消す:ソース | `js/core/RotationRules.js` `computeRotationAngle` |  |  |
| A3-4239 | 1001「`Esc`は今はテストが無い」 | 修飾キー付きの Esc は今はテストが無い（テスト状況の記録）。 | 消す:経緯 |  |  |  |
| A3-4240 | 998「テストは一覧の中身と`find」 | Esc で中断できるドラッグの一覧の中身と findCancelableDragBinding への受け渡しはテストで確かめる。 | 消す:ソース | `test/core/InputModes.test.js` `CANCELABLE_DRAG_STATES`・`test/core/KeyboardShortcuts.test.js` `findCancelableDragBinding 拡大縮小のドラッグ中のcancelの例外` | PROJECT_ARCHITECTURE.md:1001 |  |
| A3-4243 | 987「(…今のまま…), input」 | collectScaleFrame の引数が今のまま、という過去との比較。 | 消す:経緯 |  |  |  |
| A3-4242 | 988「範囲の上でも今のまま）」 | ホバーの強調が回転の範囲の上でも今のまま、という過去との比較。 | 消す:経緯 |  |  |  |
