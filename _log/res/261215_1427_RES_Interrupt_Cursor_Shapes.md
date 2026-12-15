# RES: 作業計画・作業レポート (Interrupt) : マウスカーソルの整備（その1：形の仕組み。場面ごとに形を決め、マウスを動かさなくても今の場面の形にする）
* 参照元REQ: `./_log/req/261215_1250_REQ_Interrupt_Cursor_Shapes.md`

## 1. 作業目的
カーソルの形を見れば「ここで押したら何が起きるか」が分かるようにする土台を作る。形を直接決めている今の判定を「どの場面か」の判定と「場面 → `cursor` の値」の表に分け、それぞれ `core/` の状態を持たない規則1か所に置く。あわせて、図形・選択・表示・ツール・修飾キーなどが変わったら、マウスを動かさなくてもカーソルの下の今の場面の形・ホバーの強調・点が入る位置の印・描き始めの吸い付きの表示にそろえる。見た目が変わる形は、選択の `Alt` の複製（`copy`）・塗りつぶしの `Alt` の拾う（`cell`）・回している間の回転の絵（外枠と一緒に回る）だけ。押下・クリック・ドラッグ・キーの結果、作業データ、書き出しは変えない。場面ごとに自前の絵を置く仕組み（次の Interrupt）は作らない。

## 2. アーキテクチャ設計

### 全体の形（決めたこと）
```text
変更の通知（model / viewTransform / displayState / underlayController / styleEyedropper / 修飾キー）、InputTracker の操作の終わり
  → PointerRefreshScheduler.request()   … 次の描画フレームで1回にまとめる
    → InputTracker.refreshPointer(最後のカーソル位置, 今の修飾キー)
mousemove → InputTracker.handleMouseMove(event)
      どちらも、待機中は #updateIdlePointer(ワールド座標, 修飾キー)（道筋は1つ）
        → 当たり・吸い付きの照会 → ホバー・印・吸い付きの表示を更新
        → #updateCursor(照会の結果) → resolveCursorScene（場面） → resolveSceneCursor（形） → canvas.style.cursor
```
*   **場面の判定** ＝ 新しいファイル `js/core/CursorSceneRules.js`（状態・DOMを持たない。import は `InputModes` だけ）。
*   **場面 → 形の表** ＝ `js/core/CursorShapeRules.js`（import は `CursorSceneRules` の場面の名前・`ScaleHandleRules`・`RotationRules`。規則から規則への一方向）。
*   **修飾キーの今の状態** ＝ 新しいファイル `js/core/ModifierKeyTracker.js`。**判定し直しのまとめ役** ＝ 新しいファイル `js/core/PointerRefreshScheduler.js`。どちらも `InputTracker` の責務（入力の解釈）に合わないので分ける。どちらも何も import しない。
*   **カーソル位置** ＝ `CanvasCursorTracker` のまま（変えない。控えをほかに作らない）。`main.js` が `getScreenPosition()` を読んで渡す。
*   `VectorModel`・`HistoryManager`・`CanvasCursorTracker`・`StyleEyedropper`・`AltKeyGuard`・`PressActionRules`・`FillToolRules`・`DrawnLinePressRules`・`VertexEditRules`・`js/io/` の動きは変えない。

### 要件1: 場面と形を分ける

#### 場面の名前と形（`CURSOR_SCENE` の値と `resolveSceneCursor` の表）
| ツール | 場面の名前 | 形 |
| --- | --- | --- |
| 共通 | `panning` ／ `pannable` | `grabbing` ／ `grab` |
| 選択 | `selectPick` | `cell` |
| 選択 | `selectScale`（`handle`） | `resolveScaleHandleCursor(handle)`（知らない名前は `default`） |
| 選択 | `selectRotate`（`corner`） | `resolveRotationCursor(corner)`（知らない名前は `default`） |
| 選択 | `selectRotating`（`corner`・`angle`） | `resolveRotationCursor(corner, angle)`（同上） |
| 選択 | `selectDuplicate` | **`copy`** |
| 選択 | `selectMove` ／ `selectSelectable` ／ `selectEmpty` | `move` ／ `pointer` ／ `default` |
| 頂点の選択 | `vertexBezierTip` ／ `vertexConvert` ／ `vertexJoin` ／ `vertexPoint` | すべて `move` |
| 頂点の選択 | `vertexInsert` ／ `vertexBody` ／ `vertexEmpty` | `pointer` ／ `pointer` ／ `default` |
| 作るツール | `drawConvert` ／ `drawExtend` ／ `drawClose` ／ `drawJoin` ／ `drawFinish` ／ `draw`（どれも `tool` つき） | すべて `crosshair` |
| 塗りつぶし | `fillPickFill` ／ `fillPickStroke` | **`cell`** |
| 塗りつぶし | `fillPaintStroke` ／ `fillPaint` | `crosshair` |
| グラデーション | `gradientHandle` ／ `gradientPlace` | `move` ／ `crosshair` |
| 下絵 | `underlayScale`（`handle`） ／ `underlayMove` ／ `underlayEmpty` | 向きの矢印（知らない名前は `default`） ／ `move` ／ `default` |
| （知らない操作モード） | `unknown` | `default`（今と同じ） |

*   場面は新しいオブジェクト `{ name, tool, handle, corner, angle }`。`tool` は作るツールの場面だけ今の図形種別の文字列（規則は中身を解釈せずそのまま入れる＝ツールの別を見分ける）。`handle`・`corner`・`angle` は表のとおりの場面だけ。該当しない項目は `null`。
*   表はすべての `CURSOR_SCENE` の値を持つ（抜けをテストで確かめる）。表に無い名前は `default`。

#### `resolveCursorScene(input)` の入力
呼び出し側（`InputTracker`）は照会の結果を渡すだけで、場面を決めない。
*   `isPanning`・`isSpacePressed`・`isLeftDragState`・`mode`・`state`・`tool`・`isPickingShape`（関数。選択のモードの待機中だけ呼ぶ）。
*   `press`：カーソル位置で押したら始まること。位置・当たりが不明なら `null`。`{ action, bodyId, duplicates, converts, extendsLine }`。
    *   `action`：今の押下の表（`resolvePressAction`・`resolveVertexPressAction`・`resolveGradientPressAction`・`resolvePenPressAction`）の戻り値をそのまま。`bodyId`：当たりの本体。
    *   `duplicates`：`Alt` を押しているか。`converts`：`convertAnchor` のとき `canConvertAnchorAt` の結果。`extendsLine`：描き始めの吸い付きが描き足しになるか。
*   `underlayTarget`（`hitTestUnderlay` の結果か `null`）、`fillAction`（`resolveFillClickAction` の結果）、`lineClick`（`'close'`・`'join'`・`'finish'`・`'addPoint'`・`null`）。
*   `drag`：ドラッグ中の控え `{ handle, corner, angle, underlayTarget, duplicates, converts, joins }`。
*   `heldScene`：ペンの押したまま引く操作の、押した時点の場面（その間だけ。ほかは `null`）。

#### 判定の順（上ほど優先）
1.  `isPanning` → `panning`。
2.  `isSpacePressed` で `isLeftDragState` でない → `pannable`。`mode` が PAN → `pannable`（Space の優先順位は今のまま。ペン・フリーハンドで引いている間の `Space` も今と同じく `grab`）。
3.  `heldScene` があればそれ。
4.  `mode` ごと：
    *   **CREATE**：`PULLING_ANCHOR_HANDLES` → `drawConvert`。`DRAWING`・`DRAWING_FREEHAND` は `lineClick` が close/join/finish なら `drawClose`/`drawJoin`/`drawFinish`、それ以外 → `draw`。`IDLE` は `press.action` が `convertAnchor` → `drawConvert`、`press.extendsLine` → `drawExtend`、それ以外 → `draw`。
    *   **FILL**：`fillAction` の `pickFill`/`pickStroke`/`paintStroke`/`paintFill` → 対応する場面。
    *   **GRADIENT**：`DRAGGING_GRADIENT_HANDLE`、または `IDLE` で `press.action` が `dragGradientHandle` → `gradientHandle`。それ以外 → `gradientPlace`。
    *   **UNDERLAY**：`DRAGGING_UNDERLAY` は `drag.underlayTarget`、`IDLE` は `underlayTarget` の角 → `underlayScale`、本体 → `underlayMove`、`null` → `underlayEmpty`。
    *   **VERTEX**：`DRAGGING_BEZIER_HANDLE` → `vertexBezierTip`。`PULLING_ANCHOR_HANDLES` → `drag.converts` なら `vertexConvert`、偽なら `vertexPoint`。`DRAGGING_HANDLE` → `drag.joins` なら `vertexJoin`、偽なら `vertexPoint`。`MARQUEE_SELECTING` → `vertexEmpty`。`IDLE` は `press.action` の `dragBezierHandle` → `vertexBezierTip`、`convertAnchor` → `converts` なら `vertexConvert`・偽なら `vertexPoint`、`dragSelectedVertices`・`selectVertexAndDrag` → `vertexPoint`、`insertVertex` → `vertexInsert`、`marquee` で `bodyId` あり → `vertexBody`・無し → `vertexEmpty`、`action` が `null` → `vertexPoint`（`Ctrl`＋選んでいない点だけが `null` になる）。`press` が `null` → `vertexEmpty`。
    *   **SELECT**：ドラッグ中は `SCALING_SELECTION` → `selectScale`、`ROTATING_SELECTION` → `selectRotating`、`MOVING_SELECTION` → `drag.duplicates` なら `selectDuplicate`・偽なら `selectMove`、`MARQUEE_SELECTING` → `selectEmpty`。`IDLE` は `isPickingShape()` → `selectPick`。続けて `press.action` の `scaleSelection` → `selectScale`、`rotateSelection` → `selectRotate`、`moveSelection` → `duplicates` なら `selectDuplicate`・偽なら `selectMove`、`null` で `bodyId` あり → `selectSelectable`、それ以外 → `selectEmpty`。
*   一覧に無い（起きない）`mode` と `state` の組は、今の `resolveCursorShape` と同じ形になる場面へ落とす（今のテストのうちその組を見ているものを残して確かめる）。
*   **今と変わる組が1つだけある**：選択のモードで「ドラッグ中」と「スポイトの待ち受け中」が重なったとき。今の `resolveCursorShape` は待ち受けを先に見て `cell` を返すが、上の順ではドラッグ中が先なので、ドラッグの種類の形（`MOVING_SELECTION` なら `move`）になる。REQ の「ドラッグ中の形はドラッグの種類で決まる」に従い、上の順を正とする。待ち受け中は押してもドラッグが始まらず、ドラッグ中は `I` を受け付けないので、ふつうの操作では重ならない。今のテスト「待ち受け中は状態・当たり分類より優先される」（`MOVING_SELECTION`＋待ち受け中で `cell`）は、期待値を `move` に変える。期待値を変えるのはこの1件だけ（`IDLE` の待ち受け中は、外枠のハンドル・回転の範囲・図形の上でも今のとおり `cell`）。
*   **`vertexInsert` は「印が出る条件と同じ」**：`resolveInsertionMarker` は、頂点の選択・待機中・ドラッグ中でない・`Space` なしで `insertVertex` のとき印を返すので、上の順と一致する（接線の向きが求まらない形だけ、押すと点は入るが印は描かれない。押したら起きることに合わせて `vertexInsert` とする）。

#### 押したら起きることとの一致（`InputTracker`・`EndpointSnapper`）
*   `handleMouseDown` の中の照会と表の呼び出しを、非公開メソッドへ切り出して待機中の更新と共用する：`#querySelectPress(point)`・`#queryVertexPress(point, modifiers)`・`#queryGradientPress(point)`・`#queryPenPress(point, modifiers)`（照会と表の結果を返すだけ。表・当たりは写さない）。
*   `EndpointSnapper` に、モデル・記録先を変えない照会の口を足す。どれも今の確定の手順と同じ非公開メソッドを使い、条件を2か所に書かない。
    *   `resolveDrawnLineClickAction(endSnap)`：`clickDrawnLine` と `beginDrawnLinePress` が各自で求めている3つの真偽（閉じる相手か・最後の点の上か・つながる相手か）を非公開メソッド1つに切り出し、3者で共用する。結果を `resolveDrawnLinePress`（`starting: false`・`dragged: false`）へ渡した値を返す。作成途中の線が無ければ `null`。
    *   `isExtendingSnap(snap)`：`#toUsableSnap` の後、吸い付きがあり始点への吸い付きでないか。`findDrawnLinePointSnap`・`getDrawnLineAnchorSource` の同じ条件もこれを使う。
    *   `resolveFreehandEndAction(startSnap, endSnap)` → `'close'`・`'join'`・`null`。`commitFreehandLine` の「閉じるか・つなぐか」の分岐と条件を共用する（跡から当てはめが作れるかまでは見ない）。`'join'` は描き終えに相手の端点があるときだけ（描き始めだけがつながっているときは `null`）。
    *   `canJoinDraggedEndpoint(dragged, snap)`：`joinDraggedEndpoint` の計画作り（`planEndpointDragJoin` まで）を非公開メソッドに切り出して共用し、計画ができるかを返す。`dragged`・`snap` が `null` なら偽。
    *   `lineClick` の文字列は `DRAWN_LINE_PRESS_ACTION` の値。`core/` は `shapes/` の値を import できないので `CursorSceneRules` は文字列で受け、一致は `test/` で両方を import して確かめる。
*   線を引いている途中の場面は控え `#drawEndSnap` と付いてくる線の先から決める（`Ctrl` を押しただけでは変わらない）。点を打った直後は控えが空で線の先が最後の点の上なので `drawFinish` になる（もう一度クリックすると終える所。形は `crosshair` のまま）。

### 要件2: 前の形が残らない
*   **`PointerRefreshScheduler`**：`new PointerRefreshScheduler(refresh, { requestFrame })`。`request()` は、予約済みでも実行中でもなければ、次の描画フレームに `refresh` を1回だけ呼ぶ予約をする。`requestFrame` の既定は `(callback) => requestAnimationFrame(callback)`（テストでは偽物を渡す）。`requestAnimationFrame` そのものを既定にしない：非公開フィールドに入れて `this.#requestFrame(…)` と呼ぶと `this` が `window` でなくなり、ブラウザで `Illegal invocation` の例外になる。偽の `requestFrame` を渡すテストでは見つからない。実行中の印は `try/finally` で必ず下ろす。
    *   **マイクロタスクにしない理由**：マイクロタスクは、同じイベントの購読と購読の間でも走る。キャンバスの `mousemove` は `InputTracker` の購読が先、`CanvasCursorTracker` の購読が後なので、ホバーの通知で予約したものが位置の記録より前に走り、1つ前の位置で判定してホバーを戻してしまう。描画フレームなら、すべての購読が終わってから、画面が描かれる前に走る（古い形が画面に出ない）。
    *   **終わらない繰り返しにならない**：判定し直しの中で出た変更の通知の `request()` は無視する。判定し直しが変えるのはホバー・印・吸い付きの表示だけで、どれも当たり・場面の判定の材料ではないので、無視しても結果は古くならない。
    *   **操作の途中の状態で判定しない**：1つの操作は同期の処理なので、描画フレームの時点では終わっている。**重くならない**：1つの操作・1フレームの中で何度通知が来ても当たりの判定は1回。ドラッグ中は `refreshPointer` がすぐ返る。`renderCurrentState` の常時ループにはならない（変化の通知があったときだけ1回）。
*   **`InputTracker.refreshPointer(screenPoint, modifiers)`**（公開。`main.js` の予約の中からだけ呼ぶ）：
    1.  `#drag.isActive()`（パン・閾値以前を含む）なら何もしない。
    2.  修飾キーの控えを更新する（下の要件3）。
    3.  `DRAWING` なら `#updateCursor()` だけ（付いてくる線の先・`#drawEndSnap`・吸い付きの表示に触れない）。
    4.  `screenPoint` が `null`（キャンバスの外・未取得）なら、当たり不明の場面の形だけ当てる（ホバー・印・吸い付きの表示に触れない）。
    5.  それ以外は、今のビュー変換でワールド座標にして `#updateIdlePointer` を呼ぶ。
*   **`#updateIdlePointer(point, modifiers)`**：今の `handleMouseMove` の待機中の枝（CREATE・FILL・UNDERLAY・GRADIENT・VERTEX・SELECT）をそのまま移したもの。`handleMouseMove` は、ドラッグ中は何もしない・`DRAWING` は今の追従＋`#updateCursor()`・待機中はこれを呼ぶ。
*   **変わらないときに描き直さない**：ホバーは非公開の `#showHover(id)` にまとめ、`model.getHoveredId()` と違うときだけ `setHovered`／`clearHovered` を呼ぶ（`VectorModel` は変えない）。使ってよい範囲は下の項目。吸い付きの表示と印は今も変わったときだけ通知する。`canvas.style.cursor` は、最後に当てた値と違うときだけ代入する（ブラウザが値の書き方を変えるので、要素から読まずに `InputTracker` が控える）。
    *   **`#showHover` を使うのは `#updateIdlePointer` の中だけ**。`setMode`・`#onLeftDragStart`・`#beginPan` の `clearHovered()` は無条件のまま残す（`#showHover` に替えない・条件を付けない）。`setMode` の `clearHovered()` の通知は、再描画・同期のきっかけでもある：選択を保つ切り替え（`SelectionKeepRules.keepsSelectionOnModeChange`）で頂点の選択が空のとき、`setMode` が必ず出す `model.onChange` の通知はこれだけで、操作モードを読む `renderCurrentState`（頂点のハンドル・外枠など）とオプションバーの同期がこの通知に頼っている（`main.js` の `applyMode` は再描画を呼ばない）。
*   **一瞬の矢印を出さない**：引数なしの `#updateCursor()`（当たり不明）を呼んでいる次の所は、形を当てずに非公開の `#requestPointerRefresh()`（注入 `requestPointerRefresh` を呼ぶだけ）に替える：`setMode`・`abortOngoingOperation`・`#onFreehandEnd`・`#onFreehandCancel`・`handleKeyUp`・`#handleWindowBlur`・`#finishLeftDrag`・`#finishPan`・`#handleSpaceKeyDown`。あわせて、今は更新していない `setShapeType`・`#onPenPressEnd`・`#onPenPressCancel`・`#beginFillPress` の `onEnd`/`onCancel` からも呼ぶ。フレームが来るまでは前の形のまま。ドラッグの途中で呼ばれる所（ペン・フリーハンドの途中の `Space`）は `refreshPointer` が返るので、`#drag.isActive()` のときは従来どおり `#updateCursor()` も呼ぶ（`#requestPointerRefresh` の中で分ける）。
    *   ドラッグ・パンを**始める**所（`#beginLeftDrag`・`#onLeftDragStart`・`#beginPan`）とコンストラクタは、今のとおりその場で `#updateCursor()`。
*   **`main.js` の登録**：`model`・`viewTransform`・`displayState`・`underlayController`・`styleEyedropper`・`modifierKeys` の `onChange` に `request` を登録する。クリック・`Delete`・ズーム・取り消し・`Ctrl`+`A`・`Esc`・微調整・貼り付け・ツールの切り替え・スポイトは、どれもこの通知か `InputTracker` の上の呼び出しに乗るので、操作ごとに書き並べない。判定は書かない。

### 要件3: 修飾キーで変わる
*   **`ModifierKeyTracker`**：`new ModifierKeyTracker(target, { readCtrlModifier })`。`target`（`main.js` は `window`）へ `capture` で `keydown`・`keyup`・`mousemove`・`mousedown`・`mouseup` を購読し、イベントの `shiftKey`・`altKey`・`readCtrlModifier(event)`（`main.js` は今の `hasCtrlModifier`。`⌘` を含む）を読んで、変わったときだけ通知する。`blur` で全部偽に戻す。`getState()` は `{ shift, alt, ctrl }` の新しいオブジェクト、`onChange(callback)`。
    *   `preventDefault` しない・伝わりを止めない。`window` の `capture` なので、入力欄のフォーカスや、途中で伝わりを止める部品によらず届く。
    *   `wheel` は読まない（トラックパッドのピンチが `ctrlKey` 真で届くため）。
    *   `CanvasCursorTracker` の `Ctrl`（ステータスバーの座標の丸めに使う。`mousemove` でだけ変わる決まり）とは役目が違うので分ける。そちらは変えない。
*   `InputTracker` は、場面に使う修飾キーを控え `#pointerModifiers`（`{ shift, alt, ctrl }`）に持つ。書くのは `mousemove`（ドラッグ中でないとき）・`refreshPointer`・`handleMouseDown` の先頭（ドラッグ中でないとき）だけ。ドラッグ中は書かないので、ドラッグ中の修飾キーで形は変わらない（塗りつぶしの押下の間も同じ）。
*   押す・引く・離す・クリックの判定は今のとおり、それぞれのイベントの値を使う（控えを使わない＝結果は変わらない）。
*   **複製のドラッグ**：`#duplicateOnMove` は今 `#beginLeftDrag`（中で `#updateCursor()`）の後に立つので、押した直後の形に間に合わない。`#beginMoveSelection` で前に立て、`#beginLeftDrag` が始められなければ偽へ戻す（拡大縮小の `#scaleDrag` と同じ形。下ろすのは今と同じ `#finishLeftDrag` の1か所で、`#beginLeftDrag` の中では下ろしていないことを確かめた）。
*   **`Ctrl`**：頂点の選択の `insertVertex`・描き始めの吸い付きは、`#updateIdlePointer` が修飾キーを見て照会するので、`Ctrl` を押す・離すだけで場面・印・吸い付きの表示が変わる。

### 要件4: 回している間の形
*   `RotationRules.resolveRotationCursor(corner, angle = 0)` に広げる。角の向き＋`angle`（ラジアン。画面の時計回りが正。SVG の `rotate` と同じ向き）を度にし、**3°刻み**に丸めて 0〜357 にそろえ、その絵の `cursor` の値を返す。知らない角は `null`（今のまま）、有限でない `angle` は 0 とみなす。
    *   3°にする理由：角の90°と `Shift` の15°を割り切る（丸めで食い違わない）。絵の縁（中心から約12px）で1刻みは約0.6px で、見た目に分からない。
    *   120個の文字列は読み込み時に1回だけ作る（呼ぶたびに作らない・状態を持たない）。`angle` が 0 のときの4つの値は今と1文字も変わらない。押す点は (12, 12) のまま。
*   今当てている角度は `InputTracker` の `#rotateDrag.angle`（外枠を傾ける `getRotationDragView()` と同じ控え。`Shift` の丸めを含む）を `drag.angle` として渡す。角度の計算を写さない。
*   追従のたびに形を当てる：`#beginLeftDrag` の `onMove` と `handleWheel` の追従の2か所を、`#applyLeftDragUpdate(event)` の後に `#updateCursor()` を呼ぶ非公開メソッド1つにまとめる（つながるの判定もこれで追従する）。離した後は `#finishLeftDrag` の予約で、離した所の場面になる。

### 要件5: 変えないこと
*   `handleMouseDown`・`handleClick`・ドラッグの追従と確定・キーの処理の分岐と順は変えない。押下の照会は、切り出しても同じ引数・同じ順で呼ぶ。
*   `DRAWING` の間、`refreshPointer` は `model`・控えに触れない。ズーム・修飾キーで線の先・吸い付きの表示は動かない。
*   判定し直しで変わるのは、ホバー・印・待機中の吸い付きの表示・カーソルの形だけ。描き始めの吸い付きは、今も押す・クリックの時点で照会し直しているので、表示が先に変わっても結果は変わらない。
*   取り消しの件数・作業データ・書き出しに触れる呼び出しは足さない。

### コメントの直し
*   `CursorShapeRules.resolveCursorShape` の「点のツール」「修飾キーで変えない」は、関数ごと新しい JSDoc に替わって消える（タスク5）。
*   `#applyLeftDragUpdate`：「いなければカーソル位置を頂点の座標にする」を「いなければ、スナップの刻みで丸めたカーソル位置（丸めない条件は下）を頂点の座標にする」の意味に直す。
*   吸い付くだけの印：「中が白の正方形」を、今の描き方（枠が太く、中に白い点が残る四角。`CanvasManager` の定数の JSDoc と同じ言い方）に直す。`InputTracker` の2か所と `EndpointSnapper` の `isVertexSnap` の1か所。
*   ふるまいの変更で古くなるもの：`InputTracker` の `InputAssist.isPickingShape`・コンストラクタの引数の説明の「次にマウスを動かすまで前のまま」、`handleMouseMove`・`handleWheel`・`handleDoubleClick`・`#handleWindowBlur`・`#finishPan`・`#updateCursor`・`setMode`・`setShapeType`（「カーソル形状は変更しない」）・`abortOngoingOperation`・`finishLineDrawing`（「カーソルは再評価しない」）・`handleKeyUp`・`#finishLeftDrag`・`#handleSpaceKeyDown`・クラスの JSDoc のカーソルの記述、`main.js` の `StyleEyedropper` の生成順の注記（`resolveCursorShape` の名前）、`ScaleHandleRules` の「`CursorShapeRules` の(3b)」、`PointHitRules`・`InputModes`・`UnderlayDragRules` の `CursorShapeRules` の言及（場面の判定は `CursorSceneRules`）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`（規則・入力・小さな部品）、`./js/edit/`（吸い付きの補助）、`./js/`（`main.js`）、`./test/core/`・`./test/edit/`
*   **関連する論理クラス**:
    *   新規：`CursorSceneRules`（規則）・`ModifierKeyTracker`・`PointerRefreshScheduler`
    *   更新：`CursorShapeRules`・`RotationRules`・`EndpointSnapper`・`InputTracker`・`main.js`
    *   コメントだけ：`ScaleHandleRules`・`PointHitRules`・`InputModes`・`UnderlayDragRules`・`FillToolRules`
    *   読むだけ：`PressActionRules`・`VertexEditRules`・`DrawnLinePressRules`・`EndpointSnapRules`・`CanvasCursorTracker`・`StyleEyedropper`・`VectorModel`

### 参照する責務
*   **層の向き**：`core/` の規則が import してよいのは `InputModes`・`ShapeFactory`・ほかの規則（一方向。使われる側が使う側を import しない。状態を持つクラスは不可）。`core/` から `shapes/` へは `RotationRules`（`ShapeGeometry` の `applyAffineTransformToPoint` だけ）と `ShapeFactory` だけ。`edit/` は `core/` の規則と `shapes/` の規則を import し、操作モード・図形種別・DOM を知らない。
*   **`CursorSceneRules`（新規）**：キャンバスの上のカーソルの場面を、渡された照会の結果から1つ決める。形・当たりの計算・図形種別の解釈を持たない。
*   **`CursorShapeRules`**：場面から `cursor` の値への表だけを持つ。場面の条件を持たない。
*   **`RotationRules`**：回転の範囲の当たり・角度の計算・回転の絵の `cursor` の値・傾けた外枠。**`ScaleHandleRules`**：外枠とハンドル、ハンドル名から向きの矢印。
*   **`ModifierKeyTracker`（新規）**：`Shift`・`Alt`・`Ctrl` が今押されているかを覚えて知らせる。何に使うかを知らない。標準動作を止めない。
*   **`PointerRefreshScheduler`（新規）**：判定し直しの要求を次の描画フレームの1回にまとめる。何を判定し直すかを知らない。
*   **`InputTracker`**：入力イベントの解釈と操作の開始・追従・終了。判定は規則へ任せ、照会の結果を渡して結果を当てる。キャンバスのカーソルの形を当てるのはここの `#updateCursor` だけ。
*   **`EndpointSnapper`**：端点・頂点への吸い付きの照会と、線を引く・つなぐ・閉じる手順。
*   **`CanvasCursorTracker`**：キャンバスの上の最後のカーソル位置（外では `null`）の唯一の持ち主。
*   **`main.js`**：生成・注入・通知の登録だけ。判定を持たない。再描画・UI同期のきっかけの持ち主（判定し直しのきっかけの登録もここに集める）。
*   **テスト**：`InputTracker`・`main.js` にはテストを置かない。テストは `globalThis`・`window` へ代入せず、DOM の模擬ライブラリを使わない（偽の依存は素のオブジェクト）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   2章「責務の持ち主」に2行足す：
    *   キャンバスの上のカーソルの場面（ツールと、ここで押したら起きることの組）の判定 → `js/core/CursorSceneRules.js` の `resolveCursorScene` だけ
    *   場面からカーソルの形（CSS の `cursor` の値）への表 → `js/core/CursorShapeRules.js` の `resolveSceneCursor` だけ（ハンドルの向きの矢印は `ScaleHandleRules`、回転の絵は `RotationRules` が作る）
*   import してよい向き・フォルダは変わらない見込み（`tools/check-rules.js` で確かめる）。

## 3. タスクリスト
※ どのタスクも、終わりに `node --test`（`fail 0`）と `node tools/check-rules.js`（終了コード0）を通し、変えた・足した関数の JSDoc の記載漏れが無いことを確かめ、本RESの「4. 詳細作業内容」の担当欄を書く。開発資料に影響が出たら、資料本体は直さず『開発資料の更新予定』へ追記する。着手前の `node --test` は 6794件 `fail 0`、`check-rules` は違反0件。

*   [x] タスク1: 回転の絵を任意の角度で組み立てる
    *   **監査** : あり（絵の角度の計算の追加）
    *   **対象ファイル** :
        *   `./js/core/RotationRules.js` :（更新）
        *   `./test/core/RotationRules.test.js` :（更新）
    *   **作業内容** :
        *   `resolveRotationCursor(corner, angle = 0)` に広げる（要件4の節のとおり。刻みの定数・読み込み時に作る120個の表）。JSDoc に角度の単位・向き・刻みとその理由を書く。
        *   テスト：今の `corners.map(resolveRotationCursor)` は `map` の添字が角度として渡るので `(corner) => resolveRotationCursor(corner)` に直す。`angle` 0 の4つの値が今と同じ・15°刻みと90°で正確な角度・負の角度と1周を超える角度・刻みの境目・有限でない角度・知らない角を確かめる。
*   [x] タスク2: 場面の判定と、場面から形への表を作る（まだつながない）
    *   **監査** : あり（新しい判定の規則）
    *   **対象ファイル** :
        *   `./js/core/CursorSceneRules.js` :（新規）
        *   `./js/core/CursorShapeRules.js` :（更新。`resolveSceneCursor` を足す。今の `resolveCursorShape` は残す）
        *   `./test/core/CursorSceneRules.test.js` :（新規）
        *   `./test/core/CursorShapeRules.test.js` :（更新。表のテストを足す）
    *   **作業内容** :
        *   要件1の節のとおりに `CURSOR_SCENE`・`resolveCursorScene`・`resolveSceneCursor` を書く。先頭の責務定義（3行以内）、入力と場面の `@typedef`、判定の順と理由を JSDoc に書く。
        *   テスト：REQ の場面の一覧の全行（場面の名前と形の両方）・優先の順（選択のモードでは、`IDLE` の待ち受け中は当たりより先に `selectPick`。ドラッグ中は待ち受け中でもドラッグの種類の場面で、`MOVING_SELECTION`＋待ち受け中は `selectMove`＝`move`。理由は「判定の順」の節）・`press` が `null` のとき・該当しない項目が `null`・表に抜けが無いこと・`lineClick` の文字列が `DRAWN_LINE_PRESS_ACTION` と同じこと。押下の表は偽物を作らず、本物の `PressActionRules`・`FillToolRules` の戻り値を渡して確かめる。
*   [x] タスク3: `EndpointSnapper` に「押したら・離したらどうなるか」の照会の口を足す
    *   **監査** : あり（確定の手順の条件の切り出し）
    *   **対象ファイル** :
        *   `./js/edit/EndpointSnapper.js` :（更新）
        *   `./test/edit/EndpointSnapper.sceneQuery.test.js` :（新規）
    *   **作業内容** :
        *   `resolveDrawnLineClickAction`・`isExtendingSnap`・`resolveFreehandEndAction`・`canJoinDraggedEndpoint` を足し、今の手順と条件を共用する（要件1の節）。手順の結果・記録の呼び出しは変えない。JSDoc に「モデル・記録先を変えない」「条件の持ち主は共用の非公開メソッド」を書く。
        *   テスト：実物の `VectorModel`・`HistoryManager` で、照会の結果と実際の確定の結果（`clickDrawnLine`・`commitFreehandLine`・`joinDraggedEndpoint`）が一致すること、吸い付くだけ・消えた図形の端点・ロックされた図形・作成途中なしの扱い、照会で図形・履歴・通知が変わらないこと。今ある `EndpointSnapper` のテストは直さずに通ること。
*   [x] タスク4: `InputTracker` の下ごしらえ（押下の照会の切り出しと、待機中の更新の1本化。見た目は変えない）
    *   **監査** : あり（入力の道筋の組み替え）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
    *   **作業内容** :
        *   `#querySelectPress`・`#queryVertexPress`・`#queryGradientPress`・`#queryPenPress` を切り出し、`handleMouseDown` から使う。
        *   `handleMouseMove` の待機中の枝を `#updateIdlePointer(point, modifiers)` へ移し、`#pointerModifiers` の控えを足す。移した枝のホバーを `#showHover` にまとめ、変わるときだけ通知する。
        *   `#showHover` を使うのは `#updateIdlePointer` の中だけ。`setMode`・`#onLeftDragStart`・`#beginPan` の `clearHovered()` は無条件のまま残す（`setMode` の通知は再描画・同期のきっかけ。要件2の節）。`setMode` のその行に、無条件で呼ぶ理由のコメントを添える。
        *   ホバーの通知が減ることで、`mousemove` のたびの通知に頼っていた表示が無いか（`model.onChange` の購読のうち、モデル以外の値を読むもの）を確かめ、結果を詳細作業内容に書く。あれば止めて懸念事項に書く。
        *   この段階では `#updateCursor` の引数と形は今のまま。JSDoc を合わせる。
*   [x] タスク5: カーソルの適用を場面へ切り替える（待機中と線を引いている途中）
    *   **監査** : あり（形の決め方の切り替え・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
        *   `./js/core/CursorShapeRules.js` :（更新。`resolveCursorShape` とその型を消す）
        *   `./test/core/CursorShapeRules.test.js` :（更新）
        *   `./test/core/CursorSceneRules.test.js` :（更新）
    *   **作業内容** :
        *   `#updateCursor` を「`resolveCursorScene` に照会の結果を渡し、`resolveSceneCursor` の値を、変わったときだけ要素へ当てる」形にする。`EndpointSnapAssist` の型と既定の補助（`NO_SNAP_ASSIST`）にタスク3の4つを足す。
        *   待機中は CREATE を含む全モードで `press` などを渡す。`DRAWING` の `mousemove` の追従の後にも `#updateCursor()` を呼ぶ（`lineClick` は控えから）。
        *   ドラッグ中の `drag` は、今ある控えの `handle`・`corner`・`underlayTarget` だけを渡す（`angle` は 0、`duplicates`・`joins` は偽、`converts` は真）。残りはタスク6。
        *   今の `resolveCursorShape` のテストは、同じ状況を「場面 → 形」の合成で確かめる形に移し、太字以外の形が変わらないことを確かめ続ける（減らさない。移したケースの対応を詳細作業内容に書く）。
        *   例外は1件だけ：「待ち受け中は状態・当たり分類より優先される」（`MOVING_SELECTION`＋待ち受け中）は、テストを残したまま期待値を `cell` から `move` に変え、テスト名も「ドラッグ中は待ち受け中より優先される」の意味に合わせる。理由は、REQ の「ドラッグ中の形はドラッグの種類で決まる」に従い、ドラッグ中を待ち受けより先に見るため（「判定の順」の節）。ほかのテストの期待値は変えない。
*   [x] タスク6: ドラッグ中の場面（回している角度・複製・つながる・点の切り替え・ペンの押した時点・フリーハンド）
    *   **監査** : あり（ドラッグの開始・追従の手順に触れる）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
    *   **作業内容** :
        *   追従（`onMove`・`handleWheel`）の後に `#updateCursor()` を呼ぶ道筋を1つにまとめ、`#rotateDrag.angle` と `canJoinDraggedEndpoint(#dragEndpoint, #dragSnap)` の結果を渡す。
        *   `#duplicateOnMove` を立てる時点を直す（要件3の節）。`#anchorPull` に、始めた時点の `canConvertAnchorAt` の結果を控える。`#penPress` に、押した時点の場面を控えて `heldScene` として渡す。
        *   `#onFreehandMove` の後にも `#updateCursor()` を呼び、`resolveFreehandEndAction` の結果を `lineClick` として渡す。
        *   離した・中断したときに控えが残らないことを確かめる。JSDoc を合わせる。
*   [x] タスク7: 修飾キーの状態と、判定し直しのまとめ役を作る（まだつながない）
    *   **監査** : あり（新しい仕組み）
    *   **対象ファイル** :
        *   `./js/core/ModifierKeyTracker.js` :（新規）
        *   `./js/core/PointerRefreshScheduler.js` :（新規）
        *   `./test/core/ModifierKeyTracker.test.js` :（新規）
        *   `./test/core/PointerRefreshScheduler.test.js` :（新規）
    *   **作業内容** :
        *   要件2・3の節のとおりに書く。`requestFrame` の既定は `(callback) => requestAnimationFrame(callback)` とし、`requestAnimationFrame` そのものを入れない（`Illegal invocation` になる。偽の `requestFrame` のテストでは見つからないので、書いたコードで確かめる）。先頭の責務定義と、既定を関数で包む理由・マイクロタスクにしない理由・実行中の要求を無視してよい理由・`wheel` を読まない理由を JSDoc に書く。
        *   テスト（偽の `target`・偽の `requestFrame`）：キーとマウスのイベントでの変化・変わらないときは通知しない・`blur` で全部偽・`preventDefault` を呼ばない・`Ctrl` の読み取りの注入。何度要求しても1回・実行後はまた予約できる・実行中の要求は無視・実行が例外を投げても次の要求が効く。
*   [x] タスク8: 判定し直しをつなぐ
    *   **監査** : あり（ファイルをまたぐ変更・通知の登録）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   `InputTracker`：`refreshPointer` を足し、`InputAssist` に `requestPointerRefresh`（既定は何もしない関数）を足す。要件2の節に挙げた所を `#requestPointerRefresh()` に替える・足す。ほかに引数なしの `#updateCursor()` が残る所が、開始・追従・`DRAWING`・コンストラクタだけであることを確かめる。
        *   `main.js`：`ModifierKeyTracker(window, …)` と `PointerRefreshScheduler` を `InputTracker` の前に生成し、`refresh` は `inputTracker.refreshPointer(cursorTracker.getScreenPosition(), modifierKeys.getState())` とする（呼ばれるのは起動の処理が終わった後のフレームなので、後で宣言する `cursorTracker` を参照してよい。その旨を注記する）。6つの `onChange` に `request` を登録する。
        *   終わらない繰り返しが無いこと（静止中に予約が続かないこと）を、コードの道筋をたどって確かめ、詳細作業内容に書く。
*   [x] タスク9: 古くなったコメントを直し、JSDoc の漏れを確かめる
    *   **監査** : なし（コメントだけ。コードの動きは変えない）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js`・`./js/edit/EndpointSnapper.js`・`./js/core/ScaleHandleRules.js`・`./js/core/PointHitRules.js`・`./js/core/InputModes.js`・`./js/core/UnderlayDragRules.js`・`./js/main.js` :（更新。コメントのみ）
        *   `./js/core/RotationRules.js`・`./js/core/CursorSceneRules.js` :（更新。コメントのみ）
    *   **作業内容** :
        *   「コメントの直し」の節の全項目を直す。`resolveCursorShape`・「次の mousemove」・「次のmousemove」（空白なし。`InputTracker` の記述はこちら）・「次にマウスを動かすまで」・「再評価」・「中が白」で `js/` を検索し、古い記述が残らないことを確かめる。検索で当たった記述は、一覧に無くても、今回のふるまいと食い違うものは直す。今も正しいもの（線を引いている途中の控え・線の先についての「次のmousemoveで照会し直す」など、ドラッグ中の追従の「次のmousemoveで戻る」、`DragTracker` の `mouseup` の取りこぼし、`CanvasCursorTracker` の座標の表示）は残す。
        *   タスク1〜8で足した・変えた全ファイルの先頭の責務定義と JSDoc の記載漏れを確かめる。
*   [x] タスク10: 開発資料へ反映する（固定の最終タスク）
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新。このタスクだけの例外）
    *   **作業内容** :
        *   『開発資料の更新予定』を確かめ、資料の冒頭の記載基準に従って今の形だけを書く（Phase の番号・経緯は書かない）。`node tools/check-rules.js` を通す。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 回転の絵を任意の角度で組み立てる
*   **作業内容** :
    *   `RotationRules.js`：`ROTATION_CURSORS` を「角ごとに120個の配列」に組み替え（読み込み時に1回。刻み `ROTATION_CURSOR_STEP_DEGREES`=3・`ROTATION_CURSOR_STEP_COUNT`=120 を非公開定数で追加）。`resolveRotationCursor(corner, angle = 0)` は、有限でない `angle` を0とし、度にして3°刻みに `Math.round`、`((n % 120) + 120) % 120` で添字にして返す。知らない角は `null`。JSDoc に単位・向き・刻みの理由を記載。
    *   `RotationRules.test.js`：`corners.map` を `(corner) => …` に直し、angle 0・省略の同値と基準の向き、15°刻み・90°、負・1周超、3°の境目、120種類、有限でない角度、知らない角（angleつき）を追加。
    *   `node --test` 6801件 fail 0、`check-rules` 違反0件。

### タスク2: 場面の判定と、場面から形への表を作る（まだつながない）
*   **作業内容** :
    *   `CursorSceneRules.js`（新規）：`CURSOR_SCENE`（33個）・`resolveCursorScene`・内部のモード別の関数。import は `InputModes` のみ。場面は `{ name, tool, handle, corner, angle }`（該当なしは `null`）。`heldScene` はそのまま返す（Space のパンより後）。一覧に無い状態は待機中と同じ判定へ落とす（選択の `DRAGGING_HANDLE` だけ `selectMove`）。`isPickingShape` は選択の待機中だけ呼ぶ。
    *   `CursorShapeRules.js`：`SCENE_CURSORS`（非公開の表）と `resolveSceneCursor` を足した。`resolveCursorShape` は残した。先頭の責務定義は3行のまま。
    *   テスト：`CursorSceneRules.test.js`（新規34件。全場面の名前と形・優先の順・`MOVING_SELECTION`＋待ち受け中は `selectMove`・`press` が `null`・該当しない項目 `null`・`lineClick` が `DRAWN_LINE_PRESS_ACTION` と同じ・押下の表は本物の `PressActionRules`・`FillToolRules` の戻り値）、`CursorShapeRules.test.js` に表のテスト3件を追加。
    *   `node --test` 6838件 fail 0、`check-rules` 違反0件。

### タスク3: `EndpointSnapper` に「押したら・離したらどうなるか」の照会の口を足す
*   **作業内容** :
    *   `EndpointSnapper.js`：公開の照会 `resolveDrawnLineClickAction(endSnap)`（`{action, withHandles}`か `null`）・`isExtendingSnap(snap)`・`resolveFreehandEndAction(startSnap, endSnap)`（`'close'`・`'join'`・`null`）・`canJoinDraggedEndpoint(dragged, snap)` を足した。条件は非公開メソッドへ切り出して共用：`#resolveLinePressFlags`（3つの真偽。`clickDrawnLine`・`beginDrawnLinePress`・照会）、`#resolveClickPress`（`clickDrawnLine`と照会）、`#toExtendingSnap`（`isExtendingSnap`・`findDrawnLinePointSnap`・`getDrawnLineAnchorSource`）、`#closesFreehand`・`#toFreehandJoints`（`commitFreehandLine`と照会）、`#planDraggedEndpointJoin`（`joinDraggedEndpoint`と照会）。確定の手順の結果・記録の呼び出し・`screenLengthToWorld` の呼び出し順は変えていない。クラスの JSDoc の「通知の回数（照会）」に4つを追記。
    *   `EndpointSnapper.sceneQuery.test.js`（新規18件）：実物の `VectorModel` で、照会の結果と実際の `clickDrawnLine`・`commitFreehandLine`・`joinDraggedEndpoint` の結果の一致、吸い付くだけ・ロック・消えた図形・作成途中なし・`null` の扱い、フリーハンドの `'join'` が描き終えに端点があるときだけ（描き始めだけなら `null`）であること、照会で図形・選択・作成途中・通知・記録先が変わらないことを確かめた。既存の `EndpointSnapper` のテストは無修正で通る。
    *   `node --test` 6856件 fail 0、`check-rules` 違反0件。

### タスク4: `InputTracker` の下ごしらえ（押下の照会の切り出しと、待機中の更新の1本化。見た目は変えない）
*   **作業内容** :
    *   `InputTracker.js`：押下の照会を非公開メソッドへ切り出し、`handleMouseDown` から同じ引数・同じ順で呼ぶ：`#querySelectPress(hit, scaleHandle, rotationCorner)`・`#queryVertexPress(point, hit, bezierHandle, ctrl, alt)`・`#queryGradientPress(point, handles, bodyId)`（ハンドルの当たりと、呼び出し側が1回だけ求めて渡す本体の当たりbodyIdから決める）・`#queryPenPress(altKey, point)`。`#queryVertexPress` は点が入る位置の印の判定（`#updateIdlePointer`）とも共用。
    *   `handleMouseMove` の待機中の枝（CREATE・FILL・UNDERLAY・GRADIENT・VERTEX・SELECT）を `#updateIdlePointer(point, modifiers)` へ移した（`handleMouseMove` は、ドラッグ中は何もしない→修飾キーを控える→`DRAWING` は今の追従のまま→IDLE なら `#updateIdlePointer`）。修飾キーの控え `#pointerModifiers`（`{shift, alt, ctrl}`）を足し、書くのは `handleMouseMove`（ドラッグ中でないとき）と `handleMouseDown` の先頭（ドラッグ中でないとき）だけ。読み取りは非公開の関数 `readPointerModifiers(event)`（`hasCtrlModifier` を使う）。押す・引く・離す・クリックの判定は従来どおりイベントの値を使い、控えは使っていない。
    *   ホバーは `#showHover(id)` にまとめ（`getHoveredId()` と違うときだけ `setHovered`／`clearHovered`）、`#updateIdlePointer` の中だけで使う。`setMode`・`#onLeftDragStart`・`#beginPan` の `clearHovered()` は無条件のまま。`setMode` のその行に、無条件で呼ぶ理由のコメントを添えた。
    *   `#updateCursor` の引数・形の決め方は変えていない。`handleMouseMove` の JSDoc の先頭に `#updateIdlePointer`・`#pointerModifiers` の説明を足した（ほかの古くなる記述はタスク5以降・9で直す）。
    *   **通知が減ることの確認（`model.onChange` の購読のうち、モデル以外の値を読むもの）**：`main.js` の購読を全部たどった。`renderCurrentState`（`inputTracker` の `getMode`・各 View、`viewTransform`、`displayState`、`underlayController` を読む）、`syncOptionBar*`・`ItemListWiring`・`DisplayWiring` の選択サイズ（`inputTracker.getMode()` を読むものがある）。ホバー・吸い付き・印だけが変わる mousemove で、モード・各 View（ドラッグ・回転・グラデーション・フリーハンドの跡）が変わることは無い（待機中のため）。印は `notifyInsertionMarkerChange`、吸い付きは `model.setSnapPoint`/`clearSnapPoint` が別に通知する。モードが変わる経路は `setMode` だけで、その通知は無条件のまま残した。ホバーの表示そのものは `model.getHoveredId()` を読む `renderCurrentState`・`ItemListWiring` で、ホバーが変わるときは通知が出る。モデル以外の値を読んで mousemove ごとの通知に頼る表示は見つからなかった（止めた箇所なし）。
    *   `node --test` 6856件 fail 0、`check-rules` 違反0件。

### タスク5: カーソルの適用を場面へ切り替える（待機中と線を引いている途中）
*   **作業内容** :
    *   `InputTracker.js`：`#updateCursor(probe = null)` に作り替えた。`resolveCursorScene` に照会の結果を渡し、`resolveSceneCursor` の値を、最後に当てた値（非公開の `#appliedCursor`）と違うときだけ `canvas.style.cursor` へ代入する。`probe`＝`{ press, underlayTarget }`（`#updateIdlePointer` だけが渡す。引数なしは当たり不明）。`fillAction` は `probe` から外し、`currentMode` が FILL のときいつも `resolveFillClickAction(#pointerModifiers.shift, #pointerModifiers.alt)` を `#updateCursor` の中で求める（位置・当たりによらない。押している間は押した時点の控えのまま）。`lineClick` は `#isDrawingLine()` のとき `snapAssist.resolveDrawnLineClickAction(#drawEndSnap)?.action`。`drag` は `#scaleDrag.handle`・`#rotateDrag.corner`・`#underlayDrag.target` だけ（`angle` 0・`duplicates`/`joins` 偽・`converts` 真）。`heldScene` は `null`。`EndpointSnapAssist` の型と `NO_SNAP_ASSIST` にタスク3の4つ（`resolveDrawnLineClickAction`・`isExtendingSnap`・`resolveFreehandEndAction`・`canJoinDraggedEndpoint`）を足した（既定は起きない）。import を `resolveCursorShape` から `resolveCursorScene`・`resolveSceneCursor` に替えた。
    *   `#updateIdlePointer`：CREATE は描き始めの吸い付き（Ctrl で照会しない）を表示したうえで、`acceptsDrawnLinePress` が真（ペン）なら `#queryPenPress(alt, point)` を `press.action`、`isExtendingSnap(吸い付き)` を `extendsLine` にして渡す。FILL はホバーを更新して `#updateCursor()` を呼ぶだけ（`fillAction` は `#updateCursor` が `#pointerModifiers` から決める）。UNDERLAY は `underlayTarget`。GRADIENT は自分の `#classifyPoint` の `bodyId` を渡して `#queryGradientPress` を呼ぶ。VERTEX は先に `#queryVertexPress`（印と共用）を求めて `press` に渡し、`convertAnchor` なら `canConvertAnchorAt` を `converts` に。SELECT は `#querySelectPress`、`duplicates` は `modifiers.alt`。
    *   `handleMouseMove` の `DRAWING`（線を引いている途中・それ以外の2点で引くツールの両方）は、追従の後に `#updateCursor()` を呼ぶ。
    *   `CursorShapeRules.js`：`resolveCursorShape`・`CursorShapeInput`・`PointHit` の型・不要になった `InputModes` の import を消した。先頭の責務定義（3行）を書き直した。
    *   テスト `CursorShapeRules.test.js`：`resolveCursorShape` を、同じファイルの中の補助関数（旧入力→ `resolveCursorScene`→`resolveSceneCursor`）に替えて、既存の全ケース（約90件）をそのまま残した。補助関数は本物の `resolvePressAction`・`resolveVertexPressAction`・`resolveGradientPressAction` を呼び、`InputTracker` と同じく `press` を待機中でパン中でないときだけ求める（`isSelected` の呼ばれ方のテストも前のまま通る）。対応：選択の当たり→`press.action`、頂点の `hit.handle`→`selectVertexAndDrag`（`vertexPoint`）・`bezierHandle`→`dragBezierHandle`・本体→`marquee`（`bodyId` あり＝`vertexBody`）、グラデーションの `gradientHandle`→`dragGradientHandle`、`scaleHandle`・`rotationCorner`→ドラッグ中は `drag.handle`・`drag.corner`、下絵→`underlayTarget`（ドラッグ中は `drag.underlayTarget` にも同じ値）。期待値を変えたのは1件だけ：「待ち受け中は状態・当たり分類より優先される」→「ドラッグ中は待ち受け中より優先される」（`MOVING_SELECTION`＋待ち受け中は `cell`→`move`。`IDLE` のときは `cell` のままも同じテストで確かめた）。`CursorSceneRules.test.js` は直す所が無く、変えていない。
    *   `node --test` 6856件 fail 0、`check-rules` 違反0件。`InputTracker` を素のオブジェクトの偽物で生成し、`mousemove` が例外なく動くこと（選択のモードで `default`）だけ手元で確かめた（テストには残していない）。

### タスク6: ドラッグ中の場面（回している角度・複製・つながる・点の切り替え・ペンの押した時点・フリーハンド）
*   **作業内容** :
    *   `InputTracker.js`：追従の道筋を非公開メソッド `#followLeftDrag(event)`（`#applyLeftDragUpdate` の後に `#updateCursor()`）に1つにまとめ、`#beginLeftDrag` の `onMove` と `handleWheel`（`hasMoved && #isLeftDragState` の条件はそのまま）から呼ぶ。
    *   `#updateCursor` を、場面を決める非公開メソッド `#resolveCursorScene(probe)`（DOMに触れない）と適用に分けた。`drag.angle` は `#rotateDrag.angle`、`duplicates` は `#duplicateOnMove`、`converts` は `#anchorPull.converts`（控えが無ければ真）、`joins` は `DRAGGING_HANDLE` のとき `canJoinDraggedEndpoint(#dragEndpoint, #dragSnap)`、`heldScene` は `#penPress.scene`（無ければ `null`）。`lineClick` は `DRAWING_FREEHAND` のとき `resolveFreehandEndAction(#drawStartSnap, #drawEndSnap)`、それ以外は今までどおり（線を引いている途中）。
    *   `#beginMoveSelection`：`#duplicateOnMove` を `#beginLeftDrag` の前に立て、始められなければ偽へ戻す（`handleMouseDown` はドラッグ中は先に返るので、動いているドラッグの値を壊さない）。
    *   `#anchorPull` に `converts`（`#beginAnchorConvert` で `canConvertAnchorAt` を1回）を足した。`#penPress` に `scene` を足し、`#beginPenPress` で押下の直前に `#resolveCursorScene` で決める（待機からは `#queryPenPress`・描き始めの吸い付きの照会で `press` を作る＝`#updateIdlePointer` の CREATE の枝と同じ。線を引いている途中は控えから）。
    *   `#onFreehandMove` の最後に `#updateCursor()` を足した。
    *   控えが残らないこと：`#duplicateOnMove`・`#anchorPull`・`#rotateDrag` は `#finishLeftDrag`（`#updateCursor` の前）で下ろす。`#penPress` は `#onPenPressEnd`・`#onPenPressCancel` で先に `null` にする（`scene` も一緒に消える）。`#drawStartSnap`・`#drawEndSnap` は `#resetSnapState` で消える（フリーハンドの終了・中断も呼ぶ）。
    *   `node --test` 6856件 fail 0、`check-rules` 違反0件（`InputTracker` にテストは置かない決まり）。

### タスク7: 修飾キーの状態と、判定し直しのまとめ役を作る（まだつながない）
*   **作業内容** :
    *   `ModifierKeyTracker.js`（新規）：`new ModifierKeyTracker(target, { readCtrlModifier })`。`keydown`・`keyup`・`mousemove`・`mousedown`・`mouseup` を `{ capture: true }` で購読し、`shiftKey`・`altKey`・`readCtrlModifier(event)` を読んで変わったときだけ通知。`blur` は capture なしで購読（window 自身の blur だけ受ける）して全部偽に戻す。`getState()` は新しいオブジェクト、`onChange(callback)`。`preventDefault`・伝わりの停止はしない。`wheel` は読まない理由を JSDoc に記載。`readCtrlModifier` が関数でなければ例外。
    *   `PointerRefreshScheduler.js`（新規）：`new PointerRefreshScheduler(refresh, { requestFrame })`、`request()`。`requestFrame` の既定は `(callback) => requestAnimationFrame(callback)`。予約済み・実行中は無視、実行中の印は `try/finally` で下ろす。既定を関数で包む理由・マイクロタスクにしない理由・実行中の要求を無視してよい理由を JSDoc に記載。どちらも import なし。
    *   テスト：`ModifierKeyTracker.test.js`（7件）、`PointerRefreshScheduler.test.js`（5件）。偽の `target`・偽の `requestFrame`。`globalThis` へ代入しない決まりのため、既定の `requestAnimationFrame` 経路はテストに置かず、一時スクリプト（リポジトリ外）で `requestAnimationFrame` を `this` が `undefined`/`globalThis` 以外なら例外を出す偽物に差し替えて、既定で `request()` が例外なく動くことを手元で確かめた。
    *   `node --test` 6868件 fail 0、`check-rules` 違反0件。

### タスク8: 判定し直しをつなぐ
*   **作業内容** :
    *   `InputTracker.js`：公開の `refreshPointer(screenPoint, modifiers)` を足した（ドラッグ・パン・押したまま引く操作中は何もしない→修飾キーの控えを更新→`IDLE` でなければ `#updateCursor()` だけ→`screenPoint` が `null` なら当たり不明の形だけ→それ以外はワールド座標にして `#updateIdlePointer`）。`InputAssist` に `requestPointerRefresh`（既定は何もしない）を足し、非公開の `#requestPointerRefresh()`（`#drag.isActive()` のときは従来どおり `#updateCursor()` も呼んでから注入の要求を呼ぶ）を作った。引数なしの `#updateCursor()` を `#requestPointerRefresh()` に替えた所：`setMode`・`abortOngoingOperation`・`#onFreehandEnd`・`#onFreehandCancel`・`handleKeyUp`・`#handleWindowBlur`・`#finishLeftDrag`・`#finishPan`・`#handleSpaceKeyDown`。足した所：`setShapeType`（末尾）・`#onPenPressEnd`・`#onPenPressCancel`（全ての出口）・`#beginFillPress` の `onEnd`/`onCancel`。引数なしの `#updateCursor()` が残るのは、コンストラクタ・`handleMouseMove` の `DRAWING`（2か所）・`refreshPointer`（`DRAWING` と位置なし）・`#updateIdlePointer`（FILL と「位置で決まる照会のないモード」）・`#onFreehandMove`・`#beginLeftDrag`・`#onLeftDragStart`・`#followLeftDrag`・`#beginPan`・`#requestPointerRefresh` の中だけ。
    *   `#updateIdlePointer` の「SELECT・VERTEX・GRADIENT・CREATE・FILL・UNDERLAY 以外のモード（パン）」の枝は、これまで何もせず返していたが、`#updateCursor()` を呼んで返すようにした（パンのモードへ切り替えた後の判定し直しで `grab` を当てるため。同じ値なら代入しない）。
    *   `main.js`：`ModifierKeyTracker(window, { readCtrlModifier: hasCtrlModifier })` と `PointerRefreshScheduler`（`refresh` は `inputTracker.refreshPointer(cursorTracker.getScreenPosition(), modifierKeys.getState())`）を `InputTracker` の前に生成（`inputTracker`・`cursorTracker` は後の宣言だが、呼ばれるのは起動後のフレームである旨を注記）。`InputTracker` へ `requestPointerRefresh` を注入。`model`・`viewTransform`・`displayState`・`underlayController`・`styleEyedropper`・`modifierKeys` の `onChange` に `request` を登録（`underlayController.onChange(renderCurrentState)` の直後）。
    *   **終わらない繰り返しが無いこと（道筋）**：`request()` は予約済み・実行中なら無視する。静止中は、通知が来ない限り予約されない（`modifierKeys` は変わったときだけ通知）。フレームで走る `refreshPointer` は `#updateIdlePointer` 経由で `#showHover`（変わるときだけ `setHovered`/`clearHovered`）・`#showSnap`・印の更新・`canvas.style.cursor`（変わるときだけ）を触るだけで、通知が出てもそれは実行中の `request()` なので無視される。実行後に変わったものは無く、次の予約は作られない。`DRAWING` では `refreshPointer` は `#updateCursor()` だけでモデルに触れない。
    *   `node --test` 6868件 fail 0、`check-rules` 違反0件。

### タスク9: 古くなったコメントを直し、JSDoc の漏れを確かめる
*   **作業内容** :
    *   コメントだけを変更（`git diff js` でコメント以外の行が変わっていないことを確認）。
    *   **追加仕様の3点**：`RotationRules.js` の `ROTATION_CURSORS` の JSDoc を「角の向き（`ROTATION_CURSOR_DEGREES`）＋`i * 3`°」に直し、`resolveRotationCursor` の「角度を持たなかった頃と同じ」を削除。`CursorSceneRules.js` の `resolveCursorScene` の「前の`resolveCursorShape`と同じ形」の括弧を削除。タスク6の注記(4)を `#closesFreehand` の実際の条件（`'close'`＝描き終えが始点への吸い付きで描き始めにほかの線へ吸い付いていない、`'join'`＝描き終えに相手の端点があるときだけ）に直した。
    *   **直した記述（`InputTracker.js`）**：`EndpointSnapAssist.isVertexSnap` の項目と `#showSnap` の「中が白の正方形」を「枠が太く中に白い点が残る四角」へ。`InputAssist.isPickingShape` と、コンストラクタの `isFillHitExcluded` の「次にマウスを動かすまで前のまま」を、「変更の通知→main.jsの判定し直しの予約→次の描画フレームの `refreshPointer` で決まる」へ（`styleEyedropper.onChange`・`displayState.onChange` が予約を呼ぶことをコードで確認）。`setMode`（再評価→判定し直しの要求）・`setShapeType`（「カーソル形状は変更しない」→直接当てず要求する）・`abortOngoingOperation`・`#abortOngoingOperation`・`finishLineDrawing`・`handleKeyUp`・`#handleWindowBlur`・`#finishPan`・`#handleSpaceKeyDown`・`#finishLeftDrag`・`#onFreehandEnd`・`#onFreehandCancel` は、実際に `#requestPointerRefresh` を呼ぶ形に合わせた。`handleWheel` は `viewTransform.onChange` が予約を呼ぶので「次のmousemoveで再評価」を直した。`#applyLeftDragUpdate` は「いなければ、スナップの刻みで丸めたカーソル位置（Ctrlの間・スナップOFFでは丸めない）を頂点の座標にする」へ。塗りつぶしの `#updateIdlePointer`・`handleMouseMove` の「カーソルを再評価」は `#updateCursor` を直接呼ぶので「カーソルの形を当てる」へ。
    *   **直した記述（そのほか）**：`EndpointSnapper.isVertexSnap` の「中が白の正方形」。`main.js` の `StyleEyedropper` の生成順の注記（`resolveCursorShape`→`resolveCursorScene`）。`ScaleHandleRules`（`CursorShapeRules`の(3b)→`CursorSceneRules`の外枠のハンドルの場面）・`PointHitRules`・`InputModes`（`CursorShapeRules`→`CursorSceneRules`。`InputModes` を import するのは `CursorSceneRules`）・`UnderlayDragRules`（`CursorSceneRules`は`underlayTarget`の形を読むだけでimportしないと明記）。
    *   **残した記述と理由**：線を引いている途中・点を消した後の「次のmousemoveで照会し直す」（`removeLastLinePoint`・`#drawEndSnap`の控え。今も `#updateIdlePointer` を通らず、mousemoveで照会し直す）。`#applyLeftDragUpdate` の「次のmousemoveで戻る」（ピンチ直後。ドラッグ中は `refreshPointer` が何もしないため今も正しい）。`handleMouseMove` のパン終了後の「次のmousemoveから終点が追従」。`DragTracker` の `mouseup` の取りこぼし、`CanvasCursorTracker` の座標の表示。`handleDoubleClick` の「`#updateCursor`は呼ばない」（形は点の上のままで変わらず、今も正しい）。`CursorShapeRules.resolveCursorShape` の記述はタスク5で消えている（`js/` に残りなし）。
    *   **JSDoc の確認**：新しい `CursorSceneRules`・`ModifierKeyTracker`・`PointerRefreshScheduler` と更新した `CursorShapeRules`・`RotationRules`・`EndpointSnapper`・`InputTracker` の先頭の責務定義（3行以内）と、関数・メソッドの JSDoc に漏れが無いことを確認した（`InputTracker.js` の `NO_SNAP_ASSIST` などの既定の空実装は既存の形のまま）。`resolveCursorShape`・「次の mousemove」・「次にマウスを動かすまで」・「再評価」・「中が白」で `js/` を再検索し、残りは上の「残した記述」だけ。
    *   `node --test` 6868件 fail 0、`check-rules` 違反0件。

### タスク10: 開発資料へ反映する（固定の最終タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` 2章「責務の持ち主」に2行足した（`CursorSceneRules.resolveCursorScene`＝カーソルの場面の判定、`CursorShapeRules.resolveSceneCursor`＝場面から形への表。ハンドルの矢印は `ScaleHandleRules`、回転の絵は `RotationRules`）。今の形だけを書き、経緯は書いていない。1章の import の表・向きの記述は、新しい `core/` 内の import だけなので変更なし。`node tools/check-rules.js` 違反0件。

### 通しの監査の後の修正
*   コメントだけを変更（`FillToolRules.js` もコメントだけを対象に加えた）。コードの動きは変えていない。
    *   `InputTracker.js`：`#pointerModifiers` の書き手に `refreshPointer` を足した。`readPointerModifiers` は、イベントから読む所（mousemove・mousedown）だけが使うと直した。`hasCtrlModifier` は、`CanvasCursorTracker`・`ModifierKeyTracker`（keydown・keyupでも呼ぶ）へ注入すること、ショートカットのCtrlは `KeyboardShortcuts` が別に読むことへ直した。
    *   待機中のパンなどのモードは「何もしない」でなく `#updateCursor()` で形だけを当てると、`#updateIdlePointer`・`handleMouseMove` を直した（後者は、そのほかのモードは形だけを当てると書いた。図形作成モードは、吸い付きの表示に加えて押したら起きること（ペンの点の切り替え・描き足し）を `#updateCursor` へ渡して場面も更新すると、`handleMouseMove`・`#updateIdlePointer` の両方で「だけ」を外して直した。`DRAWING` の追従の後に `#updateCursor()` で場面を当てることも1文足した）。グラデーションの当たりは `#queryGradientPress` を通ると直した。
    *   `InputAssist` の項目の一覧（クラス・コンストラクタ）に `requestPointerRefresh` を足し、`NO_INPUT_ASSIST` とコンストラクタの省略時の説明に「判定し直しを要求しない」を足した。
    *   `FillToolRules.js`：`resolveFillClickAction` を呼ぶのは `handleClick` と `#resolveCursorScene` と書いた。

### テストプレイ
*   2026-12-15、発注者がテストプレイを行い、OKの回答（テストプレイ後の修正なし）。

## 5. 懸念事項・要確認ポイント
*   **【関係する範囲】の外で読んだもの（読んだだけ）**：
    *   `js/core/DragTracker.js`：`onEnd`・`onCancel` が呼ばれる時点でドラッグが終わった扱いか、`blur` の購読の順を確かめるため。
    *   `js/core/VectorModel.js`（ホバー・吸い付きの表示・作成途中の図形・通知の部分）：どの変更が毎回通知するかを確かめるため。
    *   `js/wiring/ItemListWiring.js`（ホバーと同期の部分）：一覧の行のホバーと取り合わないか、`mousemove` のたびの通知に頼っていないかを確かめるため。
    *   `js/wiring/DisplayWiring.js`（座標の表示の部分）：ステータスバーの座標の表示が変わらないことを確かめるため。
    *   `js/core/WindowManager.js`：フロートウィンドウが `mousemove` などの伝わりを止めるため、修飾キーの購読を `window` の `capture` にする根拠として。
    *   `js/edit/PathVertexEditor.js`（`canConvertAnchorAt`）：照会がモデルを変えないことを確かめるため。
    *   `js/core/CanvasManager.js`（吸い付きの表示の定数だけ）：「中が白の正方形」の直しの言い方を、実際の描き方に合わせるため。
*   **自動テストで確かめられない範囲**：`InputTracker`・`main.js` にはテストを置かない決まりなので、判定し直しのつながり・複製・回転の追従は、REQ の「テストプレイで確かめること」の10項目で確かめる。
*   **目視で確かめてほしいこと**：
    *   回している間、回転の絵が切り替わる瞬間にちらつかないか（`cursor` の絵を次々に替えるため。ちらつく場合は刻みを粗くする）。
    *   ドラッグ・`Space` のパンを終えた直後と、ツールを切り替えた直後に、一瞬だけ矢印にならないか。
*   **フリーハンドの「閉じる」**：跡がごく短いなどで閉じた形の当てはめが作れないときは、離すと開いた線になる。場面はそこまで見分けず「閉じる」になる（形は `crosshair` のままなので今は見えない。次の Interrupt で絵を置くと見えうる）。
*   **変えないと決めた今のふるまい**：右ボタンを押すと点が入る位置の印が消え、次に図形・修飾キーなどが変わるか動かすまで戻らない。パンを終えた後、線を引いている途中の吸い付きの表示は、動かすまで消えたまま。
*   **既知の制限：`Tab`（左のツールバーの出し入れ）の後の判定し直しは、44pxずれた位置で決まる**。`CanvasCursorTracker` の控えはキャンバスの左上からの座標で、キャンバスの `mousemove` でしか更新されない（`mouseleave` で「なし」になるだけ）。左のツールバーを出し入れするとキャンバスの左上が画面の上で44px（`index.html` の `--left-toolbar-width`）動くので、`displayState.onChange` からの判定し直しは、次にマウスを動かすまで、実際のカーソルの下から44pxずれた所の場面・ホバーになる。動かせば正しくなり、押す・クリックの結果はイベントの位置で決まるので変わらない。`Tab` は REQ の要件2の操作の列挙に無いので、設計は変えない。
*   **タスク1の注記**：丸めの境目（ちょうど1.5°など）は `Math.round`（正の側へ丸める）に従う。浮動小数のため、境目ちょうどの値はテストに使わず ±0.1° ずらして確かめた。開発資料への影響は無い。
*   **`VectorModel`・`HistoryManager` の公開メソッドの形を変える必要は、今のところ無い**。タスクの途中で必要になったら、作業を止めてここに書き、発注者の判断を待つ。
*   **タスク3の注記**：`resolveDrawnLineClickAction` は呼び出し側が渡した `endSnap` を内部で `#toUsableSnap` に通す（吸い付くだけ・ロックされた図形は `null` と同じ）。戻り値は `resolveDrawnLinePress` の値そのまま（`{ action, withHandles }`）なので、タスク5以降で `lineClick` へ渡すときは `.action` を読む。`resolveFreehandEndAction` の `'join'` は、描き終えのつなぐ端があるとき（相手が `getEditableShapes()` にあるとき）だけ（描き始めだけがつながっているとき・消えた図形・ロックされた図形の端点は `null`）。`#closesFreehand` と `#toFreehandJoints` は `commitFreehandLine` と共用なので、条件を変えるときは両方に効く。開発資料への影響は無い。
*   **タスク4の注記**：`#updateIdlePointer` は先頭で `IDLE` でなければ何もしない守りを持つ（`handleMouseMove` も先に `IDLE` でなければ返す）。`#queryGradientPress` は本体の当たり（bodyId）を引数で受け、押下と待機中の更新がそれぞれ1回だけ求めた `#classifyPoint` の結果を渡す。`#queryVertexPress` の `bezierHandle` は呼び出し側が先に求める（押下と待機中の更新の両方で純粋な照会なので順は結果に影響しない）。FILL の待機中は、これまで毎回 `clearHovered()`／`setHovered()` で通知していたが、ホバーが変わるときだけの通知になった（上の確認のとおり、止める表示は無かった）。目視：塗りつぶしツールで図形の上を動かしたとき、ホバーの強調が今までどおり出入りすること。開発資料への影響は無い。
*   **タスク5の注記**：(1) 塗りつぶしツールは位置・当たりによらず、`#updateCursor` が `#pointerModifiers` から `resolveFillClickAction` を毎回求めて `fillAction` に渡す。図形の上でなくても `Alt` で `cell`、`Shift` で `crosshair`（REQ の場面の一覧どおり）。(2) `#queryGradientPress(point, handles, bodyId)` は本体の当たりを引数で受け、`handleMouseDown` と `#updateIdlePointer` がそれぞれ自分の `#classifyPoint` の結果を渡す。1回の操作で当たり分類は1回だけ（押下の結果は変わらない）。(3) `#appliedCursor` は `InputTracker` の外で `canvas.style.cursor` を書き換える所が無い前提（`js/` に他の書き込みは無いことを確認済み）。(4) `resolveCursorShape` を消したので、`main.js` の `StyleEyedropper` の生成順の注記・`ScaleHandleRules`・`PointHitRules`・`InputModes`・`UnderlayDragRules`・`CursorSceneRules` の中の `resolveCursorShape`／`CursorShapeRules` の言及は古くなったまま（タスク9で直す）。`InputTracker` の `handleMouseMove`・`#updateIdlePointer` などの JSDoc の「カーソルを当てる」書き方もタスク9。(5) 目視：選択・頂点の選択・グラデーション・下絵・塗りつぶし・作るツールの各モードで、今までと同じ形になること（`Alt` の複製の `copy`・塗りつぶしの `Alt` の `cell` だけが変わる）。ペンで線を引いている途中で、点の上・始点の上・最後の点の上に動かしても形は `crosshair` のまま。開発資料への影響は無い（更新予定は2章の2行のままで、タスク10で反映）。
*   **タスク6の注記**：(1) ペンの押した時点の場面は `#beginPenPress` で決めて `#penPress.scene` に持つ。待機からの押下では、押下の直前に `findDrawStartSnap` を呼び直す（照会のみ・Ctrl なら呼ばない）。`#drawStartSnap` は待機中は更新されない（押して引き始めるときに `#beginDrawing` が決める）ためで、押す前の mousemove の形と同じになる。(2) `heldScene` はペンの押したまま引く間だけ（`#penPress` がある間）渡す。その間は mousemove が返るので、`#updateCursor` が呼ばれるのは `Space` の押す・離すなど。`Space` の優先は規則の側で `heldScene` より上。(3) `#onPenPressEnd`・`#onPenPressCancel`・`#onFreehandEnd`・`#onFreehandCancel` の後の形の当て直しはタスク8（`#requestPointerRefresh`）。今は `#penPress` が消えた直後に形が当たり直されない（ペン押下の終了は元から `#updateCursor` を呼んでいなかった）。(4) フリーハンドは `resolveFreehandEndAction` に `#drawStartSnap`・`#drawEndSnap` を渡す。`Ctrl` で `#drawEndSnap` が `null` になったときの `'join'`・`'close'` の判定は補助の側（`'close'` は描き終えが始点への吸い付きで描き始めにほかの線へ吸い付いていないとき、`'join'` は描き終えに相手の端点があるときだけ）。(5) 目視：選択のモードで `Alt` を押して本体を押した直後から `copy`、回している間に絵が回ること、頂点のモードで端点を相手の端点まで引くと `move` のまま（`vertexJoin` も `move`）、`Alt` で点の切り替えを引く間の形、ペンで押したまま引いている間は押した時点の形のまま。開発資料への影響は無い。
*   **タスク8の注記**：(1) `#onPenPressEnd`・`#onPenPressCancel` は途中の `return` が多いので、全ての出口で `#requestPointerRefresh()` を呼ぶ（呼び出しの時点でドラッグのセッションは終了済みなので `#drag.isActive()` は偽）。(2) `#beginFillPress` は今まで空のコールバックだったが、押している間の修飾キーの控えのまま残る形を離した後に当て直すため、`onEnd`/`onCancel` から要求する。(3) `setShapeType` はドラッグ中にも呼ばれうるが、その場合は `#requestPointerRefresh` が `#updateCursor()` も呼ぶ。(4) 目視：ツール・修飾キー（`Alt` の `copy`/`cell`・`Ctrl` の点が入る位置の印）・ズーム・取り消しの直後に、マウスを動かさなくても形・ホバーが今の場面にそろうこと。ブラウザで `requestAnimationFrame` の既定が `Illegal invocation` にならないこと（タスク7で確認済みの経路が `main.js` から動くか）。(5) `PointerRefreshScheduler` の `refresh` が例外を投げても次の要求が効く（`try/finally`）。開発資料への影響は無い。
