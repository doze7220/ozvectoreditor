# RES: 作業計画・作業レポート (Interrupt) : 下絵（その2）（「下絵」ツールで、下絵の本体を引いて移動し、角を引いて縦横の比を保ったまま拡大縮小する）
* 参照元REQ: `./_log/req/261207_1801_REQ_Interrupt_Underlay_Drag.md`

## 1. 作業目的
その1で入った下絵（なぞるための画像。図形の後ろに表示し、作業データには入らない）を、「下絵」ツール（`U`）中のキャンバスの上のドラッグで動かし・拡大縮小できるようにする。
下絵の四角の内側を引くとマウスの動きどおりに移動し（`Shift`の間は図形の本体ドラッグと同じく横・縦・斜め45°に限定）、四隅の角のハンドルを引くと縦横の比を保って拡大縮小する（引いた角の対角を動かさない。`Alt`の間は中心を動かさない。倍率は1〜10000%に収め、反転しない）。スナップは効かせない。
引いている間は表示とオプションバーの欄だけが追従し、離したときに1回だけブラウザ内に覚える。引いている途中の`Esc`（と、ツールの切り替え・ウィンドウのblurなどの中断）では引き始めの位置・倍率に戻し、覚え直さない。取り消し/やり直し・作業データ・自動保存・未保存の印・選択・図形の一覧には触れない。
「下絵」ツール中は四隅に角のハンドルを描き、カーソルは角の上で外枠のハンドルと同じ向きの拡大縮小、本体の上で`move`、外で`default`になる。

## 2. アーキテクチャ設計

### 最初に決めること1：値・判定・計算の置き場（層の地図に照らして）
*   **下絵の状態の持ち主は`edit/UnderlayController`のまま**。位置・倍率を変える口は`setPlacement`の1つのまま（ドラッグもここを通す）。`InputTracker`は下絵の位置・倍率を持たず、押下時の枠・押した位置・当たり（角か本体か）・閾値を超えたか、というドラッグの進行に要る一時的な控えだけを持つ。
*   **押下の当たりと、引いたときの「変化」の計算は新しい`js/core/UnderlayDragRules.js`（状態を持たない規則）**。`InputTracker`はDOM・`DragTracker`に依存し`node --test`で確かめられないため、判定・計算はここに出す。`core/`に置く理由：`InputTracker`（`core/`）が呼ぶため（`core/`は`edit/`をimportできない）。中身：
    *   `collectUnderlayCorners(rect)`：下絵の四角（`{x, y, width, height}`）の四隅の位置＝角のハンドル。`ScaleHandleRules.collectFrameCorners`を呼ぶだけ（角の式を写さない）。
    *   `hitTestUnderlay(view, point, viewScale)`：押下・カーソルの当たり。角のハンドル（当たりは`ScaleHandleRules.hitTestScaleHandle`をそのまま使う＝外枠のハンドルと同じ画面上6pxの正方形）→ 本体（四角の内側。境界を含む）→ 外（`null`）の順。`view.frame`が真（「下絵」ツール中で、下絵があって表示されている）のときだけ当たる。
    *   `resolveUnderlayDragChange(params)`：引いたときの変化。本体なら移動量（押した所からカーソルまで。`constrain`（`Shift`）なら`MoveDirectionRules.constrainMoveDirection`で限定）。角なら`ScaleHandleRules.computeBoundsScale`（`keepAspect: true`・`step: null`（スナップなし）・`fromCenter`＝`Alt`・`previous: {scaleX: 0, scaleY: 0}`）の結果から「引き始めの倍率に掛ける率（`factor`）」と動かない点（`originX`・`originY`）を返す。`scaleX`・`scaleY`のどちらかが0以下（図形なら裏返る位置・動かない点にちょうど重なる位置）なら`factor`は0（＝この後の範囲の収め方で下限1%になり、反転しない）。対角を固定する計算・中心を固定する計算・比を保つ倍率の決め方（`|raw−1|`の大きい向き）は`computeBoundsScale`の1か所のまま使い、同じ式を別に書かない。
*   **倍率を範囲に収めて位置・倍率に直すのは`edit/UnderlayRules.js`の新しい関数`resolveUnderlayDragPlacement(start, change)`**。範囲`UNDERLAY_SCALE_RANGE`の持ち主が`UnderlayRules`（`edit/`）で、`core/`からは読めないため。移動は`start`に移動量を足すだけ。拡大縮小は`新しい倍率 = 範囲に収める(start.scale × factor)`、`r = 新しい倍率 ÷ start.scale`、`x = originX + (start.x − originX) × r`（`y`も同じ）。範囲の端に達したらそれ以上大きく（小さく）ならず、動かない点は動かない。範囲に収める式は`resolveScaleInput`と共有する（ファイル内の非公開の関数に出して2か所から呼ぶ）。
*   **変化の形（`UnderlayDragChange`）の定義は`core/UnderlayDragRules`のtypedefが正本**。`edit/UnderlayRules`・`edit/UnderlayController`はJSDocの`import('../core/UnderlayDragRules.js').UnderlayDragChange`の型参照で受ける（型参照は`(型参照)`の行の無いフォルダの組ではフォルダの向き（`js/edit/ -> js/core/`は表にある）だけで照らされ、`出元だけ:`は当たらない。実行時のimportは増えない）。
*   **角のハンドルの位置は描画と当たりで同じものを使う**：`core/UnderlayToolRules.resolveUnderlayDrawView`の戻り値（`UnderlayDrawView`）に`handles`（枠を描くときは`collectUnderlayCorners(source)`の4つ、描かないときは空配列）を足す。`CanvasManager`はそれを描くだけ、`hitTestUnderlay`はそれを当たりに使うだけ（外枠のハンドルの`collectScaleFrame`→描画・当たりと同じ形）。`UnderlayToolRules`は`UnderlayDragRules`をimportする（規則→規則の一方向。`UnderlayDragRules`は`UnderlayToolRules`をimportせず、JSDocの型参照もしない。`hitTestUnderlay`の`view`は`UnderlayDragRules`内の typedef `UnderlayHitView`で受ける。4章タスク1）。
*   `import-rules`の表は変えない（新しいimportは`core/`内の規則→規則（`UnderlayDragRules`→`ScaleHandleRules`・`MoveDirectionRules`、`UnderlayToolRules`→`UnderlayDragRules`）と、処理（`InputTracker`）→規則（`UnderlayDragRules`）だけ。どれも資料1章の「`core/`内の import の向き」に収まる）。

### 最初に決めること2：保存は離したときに1回（`UnderlayController`の口）
*   `setPlacement(placement, { persist = true } = {})`：第2引数で「覚えるか」を渡す。省略時は今どおり覚える（欄の`setPosition`・`setScale`は今のまま確定のたびに覚える）。`persist: false`は表示（と欄）だけ変える（変更通知はする・保存先へ書かない）。
*   ドラッグの口を3つ足す（中で`setPlacement`を通す。別の位置・倍率の持ち方を作らない）：
    *   `beginPlacementDrag()`：下絵があれば引き始めの`{x, y, scale}`を控え（`#placementDrag`）て`true`、無ければ`false`。
    *   `previewPlacementDrag(change)`：控えが無ければ`false`。控えと`change`を`resolveUnderlayDragPlacement`へ渡し、結果を`setPlacement(結果, { persist: false })`で当てる。
    *   `endPlacementDrag(restore)`：控えが無ければ`false`。控えを消してから、`restore`が真なら`setPlacement(控え, { persist: false })`で引き始めに戻す（覚えない）。偽なら、今の位置・倍率が控えと違うときだけ`#persist()`で1回覚える。
*   **取り違えの防止**：下絵を置き換える・外す・キャンバスを切り替える・保存されていた下絵を読み直して当てる、のどれでも控え（`#placementDrag`）を`null`にする（`#underlay`を代入し直す所すべて）。以後のその回の`previewPlacementDrag`・`endPlacementDrag`は何もしない（消えた下絵・別のキャンバスの下絵へ書き込まない）。
*   作業データ・取り消し/やり直し・自動保存・未保存の印には触れない（`beginEdit`/`commitEdit`を呼ばない）。

### 最初に決めること3：入力の流れ（グラデーションのツールのドラッグにそろえる）
*   **入力状態を1つ足す**：`InputState.DRAGGING_UNDERLAY`（「下絵」ツールで下絵の本体・角を押下・ドラッグ中。閾値以前を含む）。移動と拡大縮小は控えの`target.kind`で分ける（1つの状態にするのは、追従・確定・中断・カーソルの流れが同じで、違いは規則の関数の中の分岐だけのため）。`CANCELABLE_DRAG_STATES`へ足す（`Esc`で中断できる。移動も中断できる）。
*   **注入（`InputAssist`）に4つ足す**（前例：`getGradientHandles`・`beginGradientDrag`・`previewGradientHandle`・`endGradientDrag(restore)`）：
    *   `getUnderlayView()`：今の下絵の描く内容（`resolveUnderlayDrawView`の結果。`UnderlayDrawView|null`）。既定は`null`。
    *   `beginUnderlayDrag()`：閾値を超えた時点で1回。引けるときだけ真。既定は`false`。
    *   `previewUnderlayDrag(change)`：追従のたびに`resolveUnderlayDragChange`の結果を渡す。既定は何もしない。
    *   `endUnderlayDrag(restore)`：離す（偽）・中断（真）で1回（`beginUnderlayDrag`が真だったときだけ）。既定は何もしない。
    *   実体は`main.js`：`getUnderlayView`は新しいローカル関数`resolveCurrentUnderlayView()`（`resolveUnderlayDrawView(underlayController.getDrawSource(), displayState.getState().underlayVisible, inputTracker.getMode())`）。`renderCurrentState`の`underlay`も同じ関数を使い、描くものと当たるものを1か所から作る。残り3つは`underlayController`の`beginPlacementDrag`・`previewPlacementDrag`・`endPlacementDrag`。
*   **押下**（`handleMouseDown`）：中ボタン・`Space`＋左・キャンバス移動のパンの判定が先（今のまま）。左ボタン・IDLE・下絵のモードのとき、`getUnderlayView()`と押した位置・表示倍率を`hitTestUnderlay`へ渡し、`null`なら何もしない（下絵が無い・非表示・外）。当たれば、当たり・押下時の四角・押した位置・`active=false`を`#underlayDrag`に控えて`#beginLeftDrag(event, DRAGGING_UNDERLAY, point)`（閾値`DRAG_START_THRESHOLD`・click抑止`'whenMoved'`。ほかの左ドラッグと同じ）。図形の当たり分類（`#classifyPoint`）は呼ばない＝図形は選ばれない・動かない。
*   **閾値を超えたとき**（`#onLeftDragStart`）：`#underlayDrag.active = beginUnderlayDrag()`。`beginEdit`は呼ばない（`#isEditOpen`を立てない＝`commitEdit`も走らない）。
*   **追従**（`#applyLeftDragUpdate`→新しい`#applyUnderlayUpdate`）：`active`のときだけ、`resolveUnderlayDragChange({ target, rect, pressPoint, pointer, constrain: event.shiftKey, fromCenter: event.altKey })`を`previewUnderlayDrag`へ渡す。Ctrlは読まない（スナップなし）。引き始めの四角から毎回求めるので誤差がたまらない。ドラッグ中のホイールのズームは今の`handleWheel`の`#applyLeftDragUpdate`の呼び直しでそのまま追従し直す（`#isLeftDragState`に新しい状態を足す）。
*   **離す・中断**：`#onLeftDragEnd`は`#endUnderlayDragIfActive(false)`、`#onLeftDragCancel`（`Esc`・blur・`setMode`・`abortOngoingOperation`）は`#endUnderlayDragIfActive(true)`。どちらも`#underlayDrag`を先に`null`にしてから注入の`endUnderlayDrag`を呼ぶ。`#finishLeftDrag`でも`null`に戻す。
*   **ドラッグ中に起きること（決定）**：
    *   ツールの切り替え：`setMode`の中断→`endUnderlayDrag(true)`で引き始めに戻し、覚えない。キー（`V`・`U`など）はドラッグ中は`KeyboardShortcuts`が受け付けない（今のまま）。
    *   キャンバスの切り替え：`prepareSwitch`が`applyMode(SELECT)`→`setMode`で先に中断（引き始めに戻し、覚えない）。順序が逆でも、`UnderlayController`の切り替えで控えが消えるので、その後の`endPlacementDrag`は何もしない。
    *   下絵の置き換え（引く前に始めた読み込みのデコードがドラッグ中に終わったとき）・外す：`UnderlayController`が控えを消し、以後のその回の追従・離す・中断は何もしない（新しい下絵は引き始めに戻さない・覚え直さない）。`InputTracker`のドラッグは離すまで続くが、何も起きない。
    *   ウィンドウのblur：`DragTracker`の中断→引き始めに戻し、覚えない（グラデーションのドラッグと同じ）。
    *   `Ctrl`+`Z`：ドラッグ中は`performUndo`が`isDragging()`で受け付けない（今のまま）。下絵の位置・倍率は履歴に入らないので、離した後の`Ctrl`+`Z`でも戻らない。

### 最初に決めること4：見た目
*   **角のハンドル**：`CanvasManager.#drawUnderlayFrame`で枠の後に`underlay.handles`の各点へ小さな四角を描く。見た目は外枠のハンドルにそろえる（大きさ`VERTEX_HANDLE_SIZE`・線幅`VERTEX_HANDLE_LINE_WIDTH`を`÷ viewScale`で画面上一定、塗り`VERTEX_HANDLE_FILL_COLOR`・枠`VERTEX_HANDLE_STROKE_COLOR`。今のハンドルの色＝`CanvasManager`の固定色の定数で、配色の組・配色の定義には足さない）。枠を描くとき（`underlay.frame`が真で枠の色が空でない）だけ描く。`CanvasManager`は状態を持たず、`render`の引数で受け取るだけ。
*   **カーソル**：`CursorShapeRules.resolveCursorShape`の入力に`underlayTarget`（`UnderlayDragTarget|null`）を足し、判定に「(2c)下絵のモード」を足す：IDLEか`DRAGGING_UNDERLAY`のとき、角なら`resolveScaleHandleCursor(handle)`（外枠のハンドルと同じ向きの表）、本体なら`'move'`、それ以外は`'default'`。パン中・`Space`押下中は(0a)(0b)が先（今のまま）。`InputTracker`は、IDLE・下絵のモードの`mousemove`で`hitTestUnderlay`の結果を、ドラッグ中は控えの`target`を渡す（拡大縮小のドラッグの`scaleHandle`と同じ形）。ホバー（`setHovered`）は下絵のモードでは今どおり触れない。

### 要件1: 本体のドラッグで移動
*   最初に決めること1・3。移動量は押した所からカーソルまで（スナップなし）。`Shift`は`constrainMoveDirection`（図形の本体ドラッグと同じ約束：横・縦・斜め45°の最も近い直線）。欄は`underlayController.onChange`→`syncOptionBarUnderlayGroup`で今のまま追従する。

### 要件2: 角のドラッグで拡大縮小
*   最初に決めること1。比は常に保つ（`keepAspect: true`）。対角を固定・`Alt`で中心を固定は`computeBoundsScale`の手順2のとおり。倍率は1〜10000%に収める。反対側へ越えると`factor`が0になり下限1%で止まる（反転しない）。

### 要件3: 確定と取りやめ
*   最初に決めること2・3。離したときに1回覚える。`Esc`・中断で引き始めに戻し、覚え直さない。取り消し/やり直しに入らない。

### 要件4: 見た目
*   最初に決めること4。ほかのツールでは`frame`が偽なので枠もハンドルも描かない。非表示なら`resolveUnderlayDrawView`が`null`（今どおり）。

### 要件5: 変えないこと
*   ほかのモードの押下・ホバー・クリック・カーソルの枝は変えない（下絵のモードの枝を足すだけ）。パン・ズームの判定順は変えない。オプションバーの欄（倍率を変えると左上を保つ`resolveScaleInput`）・読み込み・保存先の形（`UnderlayStorage`の記録）・表示の切り替えは変えない。作業データ・書き出し・PNG出力・`HistoryManager`・`CanvasStorage`・`DocumentSerializer`は変えない。

### タスクの分け方（各タスクの終わりで`node --test`が全件合格し、`node tools/check-rules.js`が通り、画面が起動時にエラーにならない）
1.  T1：`core/UnderlayDragRules`（新規）とテスト。`ScaleHandleRules`・`MoveDirectionRules`のJSDocの使い手の列挙。まだ誰も使わない。
2.  T2：`UnderlayRules.resolveUnderlayDragPlacement`（範囲に収める式の共有を含む）とテスト。T1の`UnderlayDragChange`をJSDocの型参照で受ける。まだ誰も使わない。
3.  T3：`UnderlayController`の`setPlacement`の`persist`とドラッグの3つの口・控えの消し方とテスト。T2の`resolveUnderlayDragPlacement`を使う。まだ誰も使わない。
4.  T4：`UnderlayToolRules.resolveUnderlayDrawView`に`handles`を足す（とテスト）・`CanvasManager`が角のハンドルを描く。ここで「下絵」ツール中にハンドルが見えるようになる（まだ引けない）。
5.  T5：`InputModes`の`DRAGGING_UNDERLAY`・`CANCELABLE_DRAG_STATES`（とテスト）、`CursorShapeRules`の(2c)（とテスト）、`KeyboardShortcuts`のJSDoc。まだ誰も新しい状態に入らない。
6.  T6：`InputTracker`の注入の4項目と、押下・閾値・追従・離す・中断・後始末・ドラッグ中のカーソル。まだ注入されないので（既定は`getUnderlayView`が`null`）押しても何も起きない。
7.  T7：`InputTracker`の「下絵」ツール中の`mousemove`のカーソル。
8.  T8：`main.js`のつなぐ所（`resolveCurrentUnderlayView`・注入の4項目・`renderCurrentState`）。ここで引けるようになる。
9.  T9：開発資料の反映（固定タスク。更新予定が「特になし」のままなら資料を変えない）。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/edit/` - 下絵の状態の持ち主（`UnderlayController`）・値の規則（`UnderlayRules`）
    *   `./js/core/` - 下絵を引く規則（`UnderlayDragRules` 新規）・「下絵」ツールの規則（`UnderlayToolRules`）・入力の状態の値（`InputModes`）・カーソルの規則（`CursorShapeRules`）・入力（`InputTracker`）・描画（`CanvasManager`）・キー（`KeyboardShortcuts` JSDocのみ）・外枠のハンドルの規則（`ScaleHandleRules` JSDocのみ）・移動の向きの限定（`MoveDirectionRules` JSDocのみ）
    *   `./js/main.js` - 注入と描画の引数
    *   `./test/` - 上記の規則・持ち主のテスト
*   **関連する論理クラス**: `UnderlayController`, `UnderlayRules`（関数群）, `UnderlayDragRules`（新規・関数群）, `UnderlayToolRules`（関数群）, `InputModes`, `CursorShapeRules`, `InputTracker`, `CanvasManager`, `KeyboardShortcuts`, `ScaleHandleRules`, `MoveDirectionRules`, `DragTracker`（変えない）

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `core/`：横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・DOMの購読を含む小さな部品。`core/`は`edit/`・`io/`をimportしない。`core/`内の import は、処理・レンダラー・小さな部品・状態を持つクラスが状態を持たない規則の関数を import する向き／規則の関数が別の規則の関数を import する向き／`InputModes`を import する向き など。逆向き（規則が状態を持つクラスを import する）は無い。規則どうしは使われる側が使う側を import しない一方向。フォルダ・一覧の規則以外の規則が import するのは`InputModes`の値・`ShapeFactory`か、ほかの規則のファイルだけ。
    *   `edit/`：`io/`・`core/`の機能を組み合わせて図形一式を扱う手順。DOM・操作モードを知らず、`InputTracker`に依存しない。状態を持つ依存は注入で受け取る。`edit/ → core/`の実行時の import は表の「出元だけ」の列挙のファイルだけ（`UnderlayRules`・`UnderlayController`は列挙に無い＝`core/`を実行時にimportできない）。JSDocの`import('…')`の型参照は、`(型参照)`の行の無いフォルダの組ではフォルダの向きだけで照らされる。`edit/`内の import は、手順が規則を import する形と、`UnderlayRules`→`PositionInputRules`・`OpacityFieldRules`などの決まった形だけ（本計画で増やさない）。
    *   `main.js`：インスタンス化・依存の注入・イベントバインドと、決められた順に呼ぶ連携。判定・計算は持たない。
    *   `test/`：`node --test`でのみ実行。`node:test`・`node:assert/strict`だけを使う。`globalThis`・`window`へ代入しない。テストのためにソースを変えない（`export`の追加・private の公開をしない）。`main.js`・`wiring/`・`InputTracker`・`CanvasManager`にはテストを置かない。注入される依存は素のオブジェクトの偽物で置き換える。
*   **責務の持ち主（同 2章）**：
    *   下絵の状態（どのキャンバスのものか・画像・位置・倍率・不透明度）とその保存先への読み書きの手順 → `js/edit/UnderlayController.js`だけ（`InputTracker`は位置・倍率を持たず注入の口を呼ぶだけ。`CanvasManager`は引数で受け取るだけ）。
    *   履歴の積み方 → `HistoryManager`の`beginEdit`・`commitEdit`だけ（本計画では呼ばない）。
    *   再描画・UI同期のきっかけ → `main.js`の`renderCurrentState`と各`sync*`関数だけ（下絵の変更は今の`underlayController.onChange`の登録で描画・欄が同期する。機能専用の再描画は足さない）。
    *   画面の配色 → `index.html`の配色の定義だけ（`CanvasManager`のハンドルの色は配色の組・配色の定義に含めない固定色の定数。本計画の角のハンドルは今のハンドルの定数を使い、新しい色を足さない）。
*   **関連ファイルの先頭の責務定義（抜粋）**：
    *   `edit/UnderlayController`：開いているキャンバスの下絵の状態の持ち主として、読み込み・合わせる・外す・キャンバスの切り替えでの読み直しと、ブラウザ内の保存先（注入）への読み書きの手順を担う。DOMに触れず、操作モードを知らない。importは`UnderlayRules`だけ。
    *   `edit/UnderlayRules`：下絵の位置・倍率・不透明度の値の決まり（初めの値・範囲・欄の受け付けと表示・画面の中心に置く位置・保存した記録の受理・描く大きさ）を、状態を持たない関数として提供する。DOM・操作モード・保存先を知らない（→本計画で「引いたときの位置・倍率」を足す）。
    *   `core/UnderlayToolRules`：「下絵」ツール（操作モード）に依る規則（図形の貼り付けのキーの受け付け・ブラウザの貼り付けを下絵にするか・下絵の描く内容）を、状態を持たない関数として提供する。DOMに触れない（→本計画で描く内容に角のハンドルの位置が入り、import に`UnderlayDragRules`が加わる）。
    *   `core/ScaleHandleRules`：選択（V）の外枠と外枠のハンドルの出し方・位置・当たり・カーソルの向きと、引いたときの倍率・動かない点・スナップの当て方・変換の組み立てを、状態を持たない関数として提供する（本計画では関数を使い回すだけで、中身を変えない。JSDocの使い手の列挙だけ直す）。
    *   `core/MoveDirectionRules`：移動量を横・縦・斜め45°の4本の直線のうち最も近いものへ限定する規則（JSDocの呼ぶ所の列挙だけ直す）。
    *   `core/InputModes`：入力の状態と操作モードの値の定義だけ。import・DOM・判定を持たない。
    *   `core/CursorShapeRules`：操作モード・入力状態・当たり分類から、CSS cursor値を決める規則。importは`InputModes`・`ScaleHandleRules`・`RotationRules`のみ（本計画で増やさない）。
    *   `core/InputTracker`：ユーザー入力の解釈とModel・ビュー変換への反映、カーソル形状の適用（形の判定は規則へ渡すだけ）。`edit/`をimportせず、外へ委ねるものは注入（`InputAssist`）で受け取る。`DragTracker`を生成して持つ。
    *   `core/DragTracker`：1回のドラッグのライフサイクル（開始ボタン・閾値・追従/終了・blur時の中断・click抑止）。ドラッグの意味は知らない（変えない）。
    *   `core/CanvasManager`：Canvas要素への純粋な描画処理（下絵の画像と枠を含む）。状態は保持しない。
    *   `core/KeyboardShortcuts`：キー→操作の対応表と keydown の受理判定（ドラッグ中の受理・`Esc`で中断できるドラッグの例外を含む）。操作の実体は注入されたコールバック。
    *   `main.js`：インスタンス化・注入・イベントバインドと連携。判定ロジックは持たない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし（計画時の判断）。新しいファイル`core/UnderlayDragRules`は`core/`の規則で、新しいimportは`core/`内の規則→規則・処理→規則だけ（資料1章の「`core/`内の import の向き」の文言に収まり、`import-rules`の表は変わらない）。下絵の状態の持ち主（2章）は`UnderlayController`のまま。フォルダの追加・持ち主の追加・移動は無い。
*   （各タスクの実行時に影響が判明した場合は、この欄へ追記する）

## 3. タスクリスト
*   [x] タスク1: 下絵を引く規則（`core/UnderlayDragRules`新規）
    *   **監査** : あり（新しい規則・既存の規則の使い回し方）
    *   **対象ファイル** :
        *   `./js/core/UnderlayDragRules.js` :（新規）
        *   `./test/core/UnderlayDragRules.test.js` :（新規）
        *   `./js/core/ScaleHandleRules.js` :（更新。JSDocの使い手の列挙だけ）
        *   `./js/core/MoveDirectionRules.js` :（更新。JSDocの呼ぶ所の列挙だけ）
    *   **作業内容** :
        *   4章のとおり typedef・関数を作り、テストを書く。使い回す2つの規則のJSDocに使い手を足す。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク2: 引いたときの位置・倍率の規則（`UnderlayRules.resolveUnderlayDragPlacement`）
    *   **監査** : あり（新しい計算・範囲に収める式の共有）
    *   **対象ファイル** :
        *   `./js/edit/UnderlayRules.js` :（更新）
        *   `./test/edit/UnderlayRules.test.js` :（更新）
    *   **作業内容** :
        *   4章のとおり関数を足し、範囲に収める式を非公開の関数にして`resolveScaleInput`と共有する。先頭の責務定義・JSDocを直し、テストを足す。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク3: 下絵の状態の持ち主のドラッグの口（`UnderlayController`）
    *   **監査** : あり（保存の手順の変更・新しい口・控えの消し方）
    *   **対象ファイル** :
        *   `./js/edit/UnderlayController.js` :（更新）
        *   `./test/edit/UnderlayController.test.js` :（更新）
    *   **作業内容** :
        *   4章のとおり`setPlacement`に`persist`を足し、`beginPlacementDrag`・`previewPlacementDrag`・`endPlacementDrag`を足し、`#underlay`を代入し直す所で控えを消す。クラス・メソッドのJSDocを直し、偽の依存でテストを足す。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク4: 角のハンドルの位置と描画（`UnderlayToolRules`・`CanvasManager`）
    *   **監査** : あり（ファイルをまたぐ描く内容の形の変更・描画の段の追加）
    *   **対象ファイル** :
        *   `./js/core/UnderlayToolRules.js` :（更新）
        *   `./test/core/UnderlayToolRules.test.js` :（更新）
        *   `./js/core/CanvasManager.js` :（更新）
    *   **作業内容** :
        *   4章のとおり`resolveUnderlayDrawView`の戻り値に`handles`を足し、`CanvasManager`が枠の後に角のハンドルを描く。JSDoc（typedef `UnderlayDrawView`・`render`の`state.underlay`・`#drawUnderlayFrame`）を直し、テストを直す。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク5: 下絵のドラッグの入力状態とカーソルの規則（`InputModes`・`CursorShapeRules`・`KeyboardShortcuts`のJSDoc）
    *   **監査** : あり（ファイルをまたぐ値の追加・判定表の変更）
    *   **対象ファイル** :
        *   `./js/core/InputModes.js` :（更新）
        *   `./test/core/InputModes.test.js` :（更新）
        *   `./js/core/CursorShapeRules.js` :（更新）
        *   `./test/core/CursorShapeRules.test.js` :（更新）
        *   `./js/core/KeyboardShortcuts.js` :（更新。JSDoc・コメントだけ）
    *   **作業内容** :
        *   4章のとおり。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク6: 入力の下絵のドラッグ（`InputTracker`の注入・押下・追従・離す・中断）
    *   **監査** : あり（入力の流れの追加・注入の口の追加）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク7: 「下絵」ツール中のカーソル（`InputTracker`の`mousemove`）
    *   **監査** : あり（入力のハンドラの枝の追加）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク8: つなぐ所（`main.js`の注入と描画の引数）
    *   **監査** : あり（ファイルをまたぐ配線）
    *   **対象ファイル** :
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク9: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新。更新予定が「特になし」のままなら変えない）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確認し、資料冒頭の記載基準に従って、層の地図・責務の持ち主・ソースの引き方が変わる所だけ今の形で書く（ファイルの責務・決まり・手順・Phaseの番号・経緯は書かない）。「特になし」のままなら資料を変えず、その旨を詳細作業内容に書く。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、この最終タスクのみ明示的な例外とする。
        *   `node tools/check-rules.js`が通ること（`import-rules`の表は変えない）。
        *   作業レポート（本RES）の詳細作業内容を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。各見出しの「指示」は計画時の詳細な指示で、「作業内容」は実行時に記入する。共通：新しい`.js`の先頭行は単一責務のJSDoc（`/**`から始め、中身3行以内）。既存ファイルの先頭の責務定義を直すときも3行以内に収める。クラス・関数・メソッド・typedefにJSDocを書く。テストは`node:test`・`node:assert/strict`だけを使い、先頭行に単一責務のJSDoc（3行以内）、補助関数にもJSDoc（`@param`・`@returns`）を書く。`globalThis`・`window`へ代入しない。テストのためにソースを変えない。コメント・JSDocにタスク番号・Phase・REQ/RESの名前を書かない。指示に無い整形・命名の変更・削除をしない。

### タスク1: 下絵を引く規則（`core/UnderlayDragRules`新規）
*   **指示** :
    *   新規`js/core/UnderlayDragRules.js`：
        *   先頭の責務定義（3行以内）：「下絵」ツールで下絵を引くときの、角のハンドルの位置・押下の当たり（角・本体・外）・引いたときの変化（移動量、倍率に掛ける率と動かない点）を、状態を持たない関数として提供する。importは`ScaleHandleRules`・`MoveDirectionRules`のみ。DOM・操作モード・下絵の状態・倍率の範囲を知らない（範囲に収めて位置・倍率に直すのは`edit/UnderlayRules`）。
        *   置き場所の理由のコメント（先頭の責務定義の後）：`InputTracker`はDOM・`DragTracker`に依存し`node --test`で確かめられないため／`core/`は`edit/`をimportできず、下絵の位置・倍率は`main.js`の注入で渡された描く内容（`UnderlayToolRules.resolveUnderlayDrawView`の結果）を、本ファイルの typedef `UnderlayHitView`の形で受けて読むだけ（`UnderlayToolRules`は本ファイルを使う側なので、import も JSDoc の型参照もしない）／対角・中心を固定する計算と比を保つ倍率の決め方は`ScaleHandleRules.computeBoundsScale`、向きの限定は`MoveDirectionRules.constrainMoveDirection`、角の位置は`ScaleHandleRules.collectFrameCorners`、角の当たりは`ScaleHandleRules.hitTestScaleHandle`を使い、同じ式を写さない。使い手は`InputTracker`・`UnderlayToolRules`。
        *   import：`collectFrameCorners`・`hitTestScaleHandle`・`computeBoundsScale`（`./ScaleHandleRules.js`）、`constrainMoveDirection`（`./MoveDirectionRules.js`）。
        *   typedef：
            *   `UnderlayRect`：`{x: number, y: number, width: number, height: number}`（下絵の左上のワールド座標と描く幅・高さ）。
            *   `UnderlayHitView`：`UnderlayRect`に`frame: boolean`と`handles?: Array<{name: string, x: number, y: number}>`を足した、`hitTestUnderlay`の受け取りに要る形だけの構造（`{x: number, y: number, width: number, height: number, frame: boolean, handles?: Array<{name: string, x: number, y: number}>}`）。JSDocに「`UnderlayToolRules.resolveUnderlayDrawView`の結果（画像・不透明度などのほかの欄を含む）をそのまま渡してよい。ほかの欄は読まない」を書く。`@typedef {UnderlayRect & {…}}`の交差の形か、全項目を`@property`で並べる形のどちらでもよい。**`import('./UnderlayToolRules.js').UnderlayDrawView`のような型参照は書かない**（使われる側（本ファイル）から使う側（`UnderlayToolRules`）への逆向きの参照になり、規則どうしの一方向の決まり（開発資料1章）に反するため。`tools/check-rules.js`の`findImportCycles`は型参照を数えないので検査では見つからない）。
            *   `UnderlayDragTarget`：`{kind: 'corner'|'body', handle: string|null}`（`'corner'`のとき`handle`は`ScaleHandleRules`の角のハンドル名`nw`・`ne`・`se`・`sw`、`'body'`のとき`null`）。
            *   `UnderlayDragChange`：`{kind: 'move', dx: number, dy: number}`または`{kind: 'scale', factor: number, originX: number, originY: number}`（`factor`は引き始めの倍率に掛ける率。ふつうは正で、反対側へ越えたとき・動かない点にちょうど重なったときは0。範囲には収めていない）。`edit/UnderlayRules.resolveUnderlayDragPlacement`がJSDocの型参照で受ける旨を書く。
        *   非公開の関数`toBounds(rect)`（exportしない）：`{minX: x, minY: y, maxX: x + width, maxY: y + height}`（下絵の四角から外枠の形への唯一の直し方）。
        *   `export function collectUnderlayCorners(rect)`：`collectFrameCorners(toBounds(rect))`をそのまま返す（並び`nw`・`ne`・`se`・`sw`）。JSDoc：描画（`UnderlayToolRules.resolveUnderlayDrawView`の`handles`→`CanvasManager`）と当たり（`hitTestUnderlay`）が同じ位置を使うための唯一の求め方。検証しない。
        *   `export function hitTestUnderlay(view, point, viewScale)`：
            *   JSDocの型：`@param {UnderlayHitView|null|undefined} view`（本ファイルの typedef。`UnderlayToolRules`の`UnderlayDrawView`を型参照しない）、`@param {{x: number, y: number}} point`（ワールド座標）、`@param {number} viewScale`、`@returns {UnderlayDragTarget|null}`。
            *   `view`が`null`・`undefined`、`view.frame !== true`、`x`・`y`・`width`・`height`のどれかが有限の数でない、`width`か`height`が0以下、`viewScale`が正の有限の数でない → `null`。
            *   角：`hitTestScaleHandle({ bounds: toBounds(view), handles: Array.isArray(view.handles) ? view.handles : [] }, point, viewScale)`が名前を返せば`{ kind: 'corner', handle: 名前 }`。
            *   本体：`minX <= point.x <= maxX`かつ`minY <= point.y <= maxY`なら`{ kind: 'body', handle: null }`。
            *   それ以外 → `null`。判定の順（角→本体→外）と、`view.frame`が真になるのは「下絵」ツール中で下絵があって表示されているときだけ（`resolveUnderlayDrawView`）であることをJSDocに書く。引数を書き換えない。
        *   `export function resolveUnderlayDragChange({ target, rect, pressPoint, pointer, constrain, fromCenter })`：
            *   `target.kind === 'body'`：`dx = pointer.x - pressPoint.x`、`dy = pointer.y - pressPoint.y`。`constrain`が真なら`constrainMoveDirection(dx, dy)`の結果。`{ kind: 'move', dx, dy }`。
            *   `target.kind === 'corner'`：`const s = computeBoundsScale({ handle: target.handle, bounds: toBounds(rect), pointer, keepAspect: true, fromCenter: Boolean(fromCenter), step: null, previous: { scaleX: 0, scaleY: 0 } })`。`factor = (s.scaleX > 0 && s.scaleY > 0) ? s.scaleX : 0`。`{ kind: 'scale', factor, originX: s.originX, originY: s.originY }`。
            *   JSDocに書くこと：`rect`・`pressPoint`は押下時の値（引き始めから毎回求める）／スナップを当てない（`step: null`）／比は常に保つ（`keepAspect: true`。`Shift`は角では読まない）・`fromCenter`（`Alt`）なら中心、偽なら引いた角の対角が動かない（`computeBoundsScale`の手順2）／`previous`を0にする理由（動かない点にちょうど重なったとき倍率0＝下限にするため。`computeBoundsScale`の手順6）／`scaleX`・`scaleY`のどちらかが0以下（図形なら裏返る位置）なら`factor`は0（下絵は反転せず、範囲の下限で止まる）／両方が正のとき`scaleX === scaleY`／移動の`constrain`（`Shift`）は図形の本体ドラッグと同じ約束（`constrainMoveDirection`）。引数を書き換えない。
    *   `js/core/ScaleHandleRules.js`（JSDocだけ）：`collectFrameCorners`の「使う側は`collectScaleFrame`と`RotationRules`の関数」に`UnderlayDragRules`の`collectUnderlayCorners`を足す。`hitTestScaleHandle`と`computeBoundsScale`のJSDocに「「下絵」ツールの角のハンドル（`UnderlayDragRules`）も使う（`computeBoundsScale`は`keepAspect`真・`step`が`null`で）」の1文を足す。関数の中身は変えない。
    *   `js/core/MoveDirectionRules.js`（JSDocだけ）：`constrainMoveDirection`の「呼ぶのは、…だけ」に「「下絵」ツールで下絵の本体を引く移動量（`UnderlayDragRules`）」を足す。
    *   新規`test/core/UnderlayDragRules.test.js`：
        *   `collectUnderlayCorners({x: 10, y: 20, width: 100, height: 50})` → `nw (10,20)`・`ne (110,20)`・`se (110,70)`・`sw (10,70)`。
        *   `hitTestUnderlay`：`view`が`null`・`frame`が偽・幅0・`viewScale`が0や`NaN` → `null`。角の上（中心ちょうど・`6 / viewScale`以内で四角の外側も）→ `corner`と名前。角が本体より優先（角の内側の点）。内側・境界の上 → `body`。外 → `null`。`viewScale: 2`で許容が`3`になること。`handles`が無い`view`は角に当たらず本体だけ当たる。`view`の`handles`は`collectUnderlayCorners`で作る。
        *   `resolveUnderlayDragChange`：本体（`constrain`偽でそのままの移動量／真で`dx: 10, dy: 2`→`dy: 0`、`dx: 2, dy: 10`→`dx: 0`）。角`se`を外へ引く（`rect {0,0,100,50}`・`pointer (200, 100)`→`factor 2`・`origin (0, 0)`）。角`nw`（動かない点が`se`の`(100, 50)`）。`fromCenter`真で動かない点が中心`(50, 25)`。比の決め方（横に大きく・縦に少しの`pointer`で、横の比が`factor`になる）。動かない点を越えた（`se`で`pointer (-10, -10)`）・動かない点ちょうど（`pointer (0, 0)`）・片方の軸だけ越えた（`se`で`pointer (300, -10)`）→ `factor 0`。引数を書き換えない。
*   **作業内容** :
    *   新規`js/core/UnderlayDragRules.js`：typedef 4つ（`UnderlayRect`・`UnderlayHitView`（全項目を`@property`で並べる形。`UnderlayToolRules`の型参照なし）・`UnderlayDragTarget`・`UnderlayDragChange`）、非公開`toBounds`・`isFiniteNumber`、公開`collectUnderlayCorners`・`hitTestUnderlay`・`resolveUnderlayDragChange`。置き場所の理由のコメントの使い手に`InputTracker`・`UnderlayToolRules`・`CursorShapeRules`（型参照のみ）・`edit/UnderlayRules`（型参照のみ）を記載。importは`ScaleHandleRules`・`MoveDirectionRules`のみ。
    *   新規`test/core/UnderlayDragRules.test.js`：指示のケース（角の位置・当たらない条件・角優先・許容・境界・`handles`なし・各変化・factor 0 の3種・引数不変）を記述。
    *   `ScaleHandleRules.js`（`collectFrameCorners`・`hitTestScaleHandle`・`computeBoundsScale`のJSDoc）と`MoveDirectionRules.js`（`constrainMoveDirection`のJSDoc）へ使い手を追記。コードは未変更。
    *   `node --test`全件合格（5766件）・`node tools/check-rules.js`合格。

### タスク2: 引いたときの位置・倍率の規則（`UnderlayRules.resolveUnderlayDragPlacement`）
*   **指示** :
    *   `js/edit/UnderlayRules.js`：
        *   先頭の責務定義の括弧の列挙に「キャンバスの上で引いたときの位置・倍率」を足す（3行以内のまま）。
        *   非公開の関数`clampScale(value)`（exportしない。JSDoc：倍率を`UNDERLAY_SCALE_RANGE`へ収める唯一の式。丸めない）を足し、`resolveScaleInput`の`Math.min(UNDERLAY_SCALE_RANGE.max, Math.max(UNDERLAY_SCALE_RANGE.min, value))`をこれの呼び出しに置き換える（ふるまいは変えない）。
        *   `export function resolveUnderlayDragPlacement(start, change)`：
            *   `start`：引き始めの位置と倍率（`UnderlayPlacement`）。`change`：`import('../core/UnderlayDragRules.js').UnderlayDragChange`（JSDocの型参照。実行時のimportは足さない）。
            *   `start`が`isValidPlacement`でない、`change`がオブジェクトでない → `null`。
            *   `change.kind === 'move'`：`dx`・`dy`が有限の数でなければ`null`。`{ x: start.x + dx, y: start.y + dy, scale: start.scale }`。
            *   `change.kind === 'scale'`：`factor`・`originX`・`originY`が有限の数でなければ`null`。`scale = clampScale(start.scale * factor)`（`factor`が0以下なら下限）、`r = scale / start.scale`、`x = originX + (start.x - originX) * r`、`y = originY + (start.y - originY) * r`。`{ x, y, scale }`。
            *   それ以外の`kind` → `null`。引数を書き換えず、新しいオブジェクトを返す。
            *   JSDocに書くこと：移動は移動量を足すだけ（スナップなし）／拡大縮小は「引き始めの倍率×`factor`」を範囲へ収め、収めた倍率の比で動かない点から左上を伸ばす（範囲の端に達したらそれ以上大きく・小さくならず、動かない点は動かない。`factor`が0以下なら下限で止まり、反転しない）／移動量・`factor`・動かない点の求め方は`core/UnderlayDragRules`の`resolveUnderlayDragChange`が持ち、本関数は範囲に収めて位置・倍率に直すだけ（範囲の持ち主が本ファイルのため）／引き始めから毎回求める（誤差がたまらない）。
        *   typedef `UnderlayPlacement`のJSDocの「位置・倍率を変える口（`UnderlayController.setPlacement`）の引数の形」はそのまま。
    *   `test/edit/UnderlayRules.test.js`に足す：
        *   移動：`{x: 10, y: 20, scale: 100}`＋`{kind:'move', dx: 5, dy: -3}` → `{x: 15, y: 17, scale: 100}`。
        *   拡大縮小：左上を動かない点（`originX: 0, originY: 0`、`start {x: 0, y: 0, scale: 100}`、`factor: 2`）→ `{0, 0, 200}`。右下を動かない点（`start {x: 10, y: 20, scale: 100}`、`originX: 110, originY: 70`、`factor: 0.5`）→ `{x: 60, y: 45, scale: 50}`。
        *   上限：`start.scale: 100`・`factor: 1000` → `scale: 10000`で、動かない点がそのまま（`r = 100`で求めた`x`・`y`）。
        *   下限：`factor: 0`・負の値・とても小さい正の値 → `scale: 1`で、動かない点がそのまま。
        *   受け付けない：`start`が無効（倍率が範囲外・`null`）、`change`が`null`・未知の`kind`・有限でない値 → `null`。
        *   引数を書き換えない（`Object.freeze`した引数で呼べる、または呼んだ後に同じ値）。
        *   `resolveScaleInput`の既存のテストが通ること（共有後もふるまいが同じ）。
*   **作業内容** :
    *   `js/edit/UnderlayRules.js`：先頭の責務定義に「キャンバスの上で引いたときの位置・倍率」を追記（3行以内）。非公開`clampScale`を足し`resolveScaleInput`をその呼び出しに置換（ふるまい不変）。公開`resolveUnderlayDragPlacement(start, change)`を追加（`UnderlayDragChange`はJSDocの型参照のみ、実行時importなし）。
    *   `test/edit/UnderlayRules.test.js`：移動・拡大縮小（左上/右下固定）・上限・下限（0・負・極小）・null条件・引数不変のテスト6件を追加。
    *   `node --test`全件合格（5772件）・`node tools/check-rules.js`合格。

### タスク3: 下絵の状態の持ち主のドラッグの口（`UnderlayController`）
*   **指示** :
    *   `js/edit/UnderlayController.js`：
        *   importに`resolveUnderlayDragPlacement`を足す（`UnderlayRules`から）。
        *   private フィールド`#placementDrag = null`（`@type {import('./UnderlayRules.js').UnderlayPlacement|null}`。キャンバスの上で引いている間の引き始めの位置・倍率の控え。引いていなければ`null`）。
        *   `setPlacement(placement, { persist = true } = {})`：今の判定（下絵が無い・受理できない・今と同じなら`false`）のまま、変えたら`#notifyChange()`し、`persist`が真のときだけ`#persist()`。JSDocに「`persist`が偽なら表示（と欄）だけ変え、保存先へ書かない（キャンバスの上で引いている途中）。欄の`setPosition`・`setScale`は省略（覚える）で呼ぶ」を書く。
        *   `beginPlacementDrag()`：`#underlay`が`null`なら`false`。そうでなければ`#placementDrag = { x, y, scale }`（今の値の写し）にして`true`。
        *   `previewPlacementDrag(change)`：`#placementDrag`か`#underlay`が`null`なら`false`。`resolveUnderlayDragPlacement(#placementDrag, change)`が`null`なら`false`。そうでなければ`this.setPlacement(結果, { persist: false })`の戻り値を返す。
        *   `endPlacementDrag(restore)`：`#placementDrag`が`null`なら`false`。控えを取り出して`#placementDrag = null`にしてから、`#underlay`が`null`なら`false`。`restore`が真なら`this.setPlacement(控え, { persist: false })`して`true`。偽なら、今の`x`・`y`・`scale`のどれかが控えと違うときだけ`#persist()`して`true`（同じなら書かずに`true`）。
        *   控えを消す所：`#underlay`を代入し直す所すべて（`loadImage`で置き換えた所・`remove`・`#switchTo`・`#loadStored`で当てた所）で`#placementDrag = null`にする。
        *   クラスのJSDocを直す：持ち主の段の「変更は公開メソッド（…）」に3つの口を足す／「位置・倍率を変える口は`setPlacement`の1つ。欄の`setPosition`・`setScale`も、キャンバスの上のドラッグ（`previewPlacementDrag`・`endPlacementDrag`）も、これを通す」に直す／新しい段「引いている間の保存：引いている途中は`persist: false`で表示だけ変え、離したとき（`endPlacementDrag(false)`）に変わっていれば1回だけ覚える。取りやめ（`endPlacementDrag(true)`）は引き始めに戻して覚えない。下絵を置き換える・外す・キャンバスを切り替える・保存されていた下絵を当てると控えを消し、その回の追従・離す・取りやめは何もしない（消えた下絵・別のキャンバスの下絵へ書き込まないため）」。
        *   3つの口のJSDocに、呼び出し元（`main.js`から`InputTracker`へ注入する`beginUnderlayDrag`・`previewUnderlayDrag`・`endUnderlayDrag`）と、取り消し/やり直しに入れないことを書く。
    *   `test/edit/UnderlayController.test.js`に足す（既存の偽の依存・下絵を読み込んだ状態を作る今の手順を使う）：
        *   `setPlacement(p, { persist: false })`は変更通知が起き、`putRecord`は呼ばれない。省略時は今どおり呼ばれる。
        *   下絵が無いとき`beginPlacementDrag()`は`false`。
        *   `begin`→`preview`（移動）で`getFieldView()`・`getDrawSource()`が追従し、`putRecord`は呼ばれない。続く`endPlacementDrag(false)`で`putRecord`が1回だけ呼ばれ、記録の`x`・`y`・`scale`が最後の値。
        *   `begin`→`preview`（拡大縮小の`factor`・動かない点）で倍率と左上が`resolveUnderlayDragPlacement`のとおりになる。
        *   `begin`→`end(false)`（動かさない）は`putRecord`を呼ばない。
        *   `begin`→`preview`→`end(true)`で引き始めの位置・倍率へ戻り、`putRecord`は呼ばれない。
        *   `begin`せずに`preview`・`end`は`false`で何も変えない。
        *   `begin`の後に`remove()`・別の画像の`loadImage`（成功）・キャンバスの切り替え（`handleCanvasLibraryChange`で`openCanvasId`を替える）をすると、その後の`preview`・`end(false)`・`end(true)`は`false`で、位置・倍率を変えず`putRecord`も呼ばない。
*   **作業内容** :
    *   `js/edit/UnderlayController.js`：`resolveUnderlayDragPlacement`をimport。private`#placementDrag`を追加。`setPlacement(placement, { persist = true } = {})`にし、`persist`が偽なら通知のみで保存しない。`beginPlacementDrag`・`previewPlacementDrag`・`endPlacementDrag(restore)`を追加。`#underlay`を代入し直す4か所（`loadImage`・`remove`・`#switchTo`・`#loadStored`）で`#placementDrag = null`。クラスのJSDocと各メソッドのJSDocを更新。
    *   `test/edit/UnderlayController.test.js`：persist・begin（下絵なし）・移動→離して1回保存・拡大縮小・動かさず離す・取りやめ・beginなしのpreview/end・無効な変化・外す/置き換え/キャンバス切り替え後の無動作のテスト9件を追加。
    *   `node --test`全件合格（5781件）・`node tools/check-rules.js`合格。

### タスク4: 角のハンドルの位置と描画（`UnderlayToolRules`・`CanvasManager`）
*   **指示** :
    *   `js/core/UnderlayToolRules.js`：
        *   先頭の責務定義の括弧の「下絵の描く内容」を「下絵の描く内容（枠と角のハンドルの位置を含む）」に直す（3行以内のまま）。置き場所の理由のコメントの「import は InputModes の値だけ」を「import は InputModes の値と`UnderlayDragRules`の`collectUnderlayCorners`（角の位置）だけ」に、使い手に`InputTracker`（`main.js`の注入`getUnderlayView`経由）を足す。
        *   import に`collectUnderlayCorners`（`./UnderlayDragRules.js`）を足す。
        *   typedef `UnderlayDrawView`に`@property {Array<{name: string, x: number, y: number}>} handles 角のハンドル（`frame`が真なら`collectUnderlayCorners`の4つ（nw・ne・se・sw）、偽なら空配列。描画と当たり（`UnderlayDragRules.hitTestUnderlay`）が同じ位置を使う）`を足す。「CanvasManager.render の `underlay` の形」に「`InputTracker`の注入`getUnderlayView`の戻り値の形」も足す。
        *   `resolveUnderlayDrawView`：`const frame = mode === OperationMode.UNDERLAY; return { ...source, frame, handles: frame ? collectUnderlayCorners(source) : [] };`。JSDocを直す（「下絵」ツール中だけ枠と角のハンドル）。
    *   `test/core/UnderlayToolRules.test.js`：`resolveUnderlayDrawView`のテストの期待を`{ ...source, frame: true, handles: [4つの角] }`に直し、ほかのモードでは`handles`が空配列であること、元の`source`に`handles`が足されないことを確かめる。
    *   `js/core/CanvasManager.js`：
        *   `#drawUnderlayFrame(underlay, viewScale, strokeColor)`：今の枠を描いた後（同じ`save`/`restore`の中）に、`Array.isArray(underlay.handles)`のときだけ各点へ外枠のハンドルと同じ見た目の四角を描く（`size = VERTEX_HANDLE_SIZE / viewScale`、`lineWidth = VERTEX_HANDLE_LINE_WIDTH / viewScale`、`strokeStyle = VERTEX_HANDLE_STROKE_COLOR`、`fillStyle = VERTEX_HANDLE_FILL_COLOR`、`rect(x − size/2, y − size/2, size, size)`→`fill`→`stroke`。`#drawScaleFrame`のハンドルの描き方と同じ）。新しい定数・色は足さない。
        *   JSDoc：`#drawUnderlayFrame`に角のハンドル（見た目は外枠のハンドルと同じ・位置は渡された`handles`をそのまま使い、判定しない）を足し、`@param`の型に`handles`を足す。`render`の`state.underlay`の型に`handles`を足し、描画順の「下絵の枠」を「下絵の枠と角のハンドル」に直す。先頭の責務定義の「下絵の画像と枠」を「下絵の画像と枠・角のハンドル」に直す（3行以内のまま）。クラスの`COLOR_SCHEMES`のJSDocの「ハンドル…の色はこの組に含めず」に下絵の角のハンドルも当たることは今の文で足りるので変えない。
*   **作業内容** :
    *   `js/core/UnderlayToolRules.js`：`collectUnderlayCorners`をimport。`resolveUnderlayDrawView`が`frame`と`handles`（`frame`が真なら4角、偽なら空配列）を返すようにし、先頭の責務定義・置き場所のコメント（importと使い手に`InputTracker`）・typedef `UnderlayDrawView`（`handles`と`getUnderlayView`の形）・関数のJSDocを更新。
    *   `test/core/UnderlayToolRules.test.js`：期待を`handles`付きに直し、ほかのモードで空配列・元の`source`に`handles`が足されないことを確認。
    *   `js/core/CanvasManager.js`：`#drawUnderlayFrame`が枠の後に`underlay.handles`の各点へ外枠のハンドルと同じ見た目（既存の定数）の四角を描く。先頭の責務定義・`render`のJSDoc（描画順・`state.underlay`の型）・`#drawUnderlayFrame`のJSDocを更新。新しい定数・色は無し。
    *   `node --test`全件合格（5781件）・`node tools/check-rules.js`合格。

### タスク5: 下絵のドラッグの入力状態とカーソルの規則（`InputModes`・`CursorShapeRules`・`KeyboardShortcuts`のJSDoc）
*   **指示** :
    *   `js/core/InputModes.js`：
        *   `InputState`に`DRAGGING_UNDERLAY: 'DRAGGING_UNDERLAY'`を末尾に足し、JSDocに「DRAGGING_UNDERLAY: 下絵のモードで下絵の本体・角のハンドルを押下・ドラッグ中（閾値以前を含む。移動か拡大縮小かは押下の当たりで決まり、状態は分けない）」と、拡大縮小・グラデーションの状態に載せない理由（図形の変形・編集操作の記録・端点への吸い付きと混ざるため）を1文足す。
        *   `CANCELABLE_DRAG_STATES`の末尾に`InputState.DRAGGING_UNDERLAY`を足す。
        *   `OperationMode`のJSDocの`UNDERLAY`を直す：「下絵のモード（下絵の本体を引いて移動・四隅の角を引いて縦横の比を保って拡大縮小する。図形を選ばない・動かさない・描かない。`Space`＋ドラッグ・中ボタンのパン・ホイールのズームは働く。下絵の数値の欄はオプションバーに出る）」。
    *   `test/core/InputModes.test.js`：`CANCELABLE_DRAG_STATES`のテストの名前と期待を5つ（末尾に`DRAGGING_UNDERLAY`）に直し、`DRAGGING_UNDERLAY`の値が同名の文字列であることを足す。
    *   `js/core/CursorShapeRules.js`：
        *   typedef `CursorShapeInput`に`@property {import('./UnderlayDragRules.js').UnderlayDragTarget|null} [underlayTarget]`（カーソル位置（下絵のドラッグ中は押した所）の下絵の当たり。省略・`undefined`・`null`は当たりなし。下絵のモードの(2c)だけが読む）を足す。`isLeftDragState`の説明の状態の列挙に`DRAGGING_UNDERLAY`を足す。
        *   `resolveCursorShape`：(2b)グラデーションの後・(2a)頂点の選択の前に(2c)を足す：`mode === OperationMode.UNDERLAY`なら、`state`がIDLEか`DRAGGING_UNDERLAY`でなければ`'default'`。`underlayTarget`がオブジェクトで`kind === 'corner'`なら`resolveScaleHandleCursor(underlayTarget.handle)`（`null`なら`'default'`）、`kind === 'body'`なら`'move'`、それ以外は`'default'`（`isPickingShape`・`isSelected`・`hit`は見ない）。
        *   JSDocの判定順に(2c)を足し、(0b)の左ドラッグ状態の列挙に`DRAGGING_UNDERLAY`を足し、(3)の「選択モード・頂点の選択モード・グラデーションのモード以外」に下絵のモードが(2c)で先に返ることを足す。末尾の「ツールごとにカーソルの形を変えない（例外：…）」に「(2c)の下絵のモードは、角で拡大縮小の向き・本体で`'move'`」を足す。先頭の責務定義のimportの列挙は変えない（`UnderlayDragTarget`はJSDocの`import()`型参照で受け、import文は書かない）。
    *   `test/core/CursorShapeRules.test.js`に`describe('resolveCursorShape：下絵のモード(2c)')`を足す：IDLE・当たりなし→`'default'`／角`nw`・`se`→`'nwse-resize'`、`ne`・`sw`→`'nesw-resize'`／本体→`'move'`／`DRAGGING_UNDERLAY`で角→向きの形・本体→`'move'`／ほかの状態（例：`MARQUEE_SELECTING`）→`'default'`／パン中→`'grabbing'`・`Space`押下中（左ドラッグ状態でない）→`'grab'`・`Space`押下中でも`DRAGGING_UNDERLAY`（`isLeftDragState`真）なら向きの形／`isPickingShape`・`isSelected`を呼ばない。
    *   `js/core/KeyboardShortcuts.js`（JSDoc・コメントだけ。コードは変えない）：`Esc`で中断できるドラッグの列挙（先頭の責務定義・typedef `ShortcutActions`の`isCancelableDrag`と`cancel`・`findCancelableDragBinding`・クラスのJSDoc・`#handleKeyDown`の手順3）に「下絵のドラッグ（移動・拡大縮小）」を足す（例：「拡大縮小・回転・グラデーションのハンドルを引く・引き直す・下絵を引くドラッグ」）。先頭の責務定義は3行以内のまま。
*   **作業内容** :
    *   `js/core/InputModes.js`：`InputState.DRAGGING_UNDERLAY`を末尾に追加（JSDocに状態の説明と拡大縮小・グラデーションに載せない理由）。`CANCELABLE_DRAG_STATES`の末尾に追加。`OperationMode`のJSDocの`UNDERLAY`を移動・拡大縮小の説明に直した。
    *   `test/core/InputModes.test.js`：`DRAGGING_UNDERLAY`の値のテストを追加、`CANCELABLE_DRAG_STATES`のテストを5つに直した。
    *   `js/core/CursorShapeRules.js`：`CursorShapeInput`に`underlayTarget`（型は`import()`の型参照のみ）。`resolveCursorShape`に(2c)を(2b)の後・(2a)の前へ追加（IDLE・`DRAGGING_UNDERLAY`以外は`default`、角は`resolveScaleHandleCursor`、本体は`move`）。JSDocの判定順・左ドラッグ状態の列挙・(3)・例外の文を更新。importは不変。
    *   `test/core/CursorShapeRules.test.js`：`describe('resolveCursorShape：下絵のモード(2c)')`を追加（8件）。
    *   `js/core/KeyboardShortcuts.js`：JSDoc・コメント5か所（先頭・`isCancelableDrag`・`findCancelableDragBinding`・クラスのJSDoc・`#handleKeyDown`手順3）に下絵のドラッグを追記。コード不変。
    *   `node --test`全件合格（5790件）・`node tools/check-rules.js`合格。

### タスク6: 入力の下絵のドラッグ（`InputTracker`の注入・押下・追従・離す・中断）
*   **指示** :
    *   `js/core/InputTracker.js`：
        *   import に`hitTestUnderlay`・`resolveUnderlayDragChange`（`./UnderlayDragRules.js`）を足す。
        *   typedef `InputAssist`に4項目を足す：
            *   `getUnderlayView`：`() => (import('./UnderlayToolRules.js').UnderlayDrawView|null)`。下絵の描く内容の照会（下絵のモードの押下・カーソルのたびに呼ぶ。コンストラクタからは呼ばない）。戻り値は検証せず`UnderlayDragRules`の関数へ渡す。既定は常に`null`（下絵なし）。
            *   `beginUnderlayDrag`：`() => boolean`。下絵のドラッグが閾値を超えた時点で1回呼ぶ。引き始めを控え、引けるときだけ真（偽なら以後の追従・離す・中断は何もしない）。編集操作は開かない。既定は常に`false`。
            *   `previewUnderlayDrag`：`(change: import('./UnderlayDragRules.js').UnderlayDragChange) => void`。追従のたびに変化を渡して映す（位置・倍率に直して範囲に収めるのは実体の側）。既定は何もしない。
            *   `endUnderlayDrag`：`(restore: boolean) => void`。放す（偽。覚える）・中断する（真。引き始めへ戻す）ときに1回（`beginUnderlayDrag`が真だったときだけ）。履歴の記録はしない。既定は何もしない。
        *   `NO_INPUT_ASSIST`に既定の4つ、コンストラクタの`this.#inputAssist`の正規化に4つ（今の項目と同じ形）を足す。`NO_INPUT_ASSIST`のJSDoc・コンストラクタの`@param inputAssist`・クラスのJSDocの項目の列挙と省略時の動作に足す（「下絵なし・下絵のドラッグを始めない」）。
        *   private フィールド`#underlayDrag = null`：JSDoc「下絵のドラッグ（DRAGGING_UNDERLAY）の控え。target＝押下の当たり（`hitTestUnderlay`の結果）、rect＝押下時の下絵の四角（`{x, y, width, height}`の写し）、pressPoint＝押した位置（ワールド座標）、active＝閾値を超えて注入の`beginUnderlayDrag`が真を返したか（偽の間は追従・確定・中断で何もしない）。#beginUnderlayDragで設定（それ以外の押下ではnull）し、#finishLeftDrag()で必ずnullに戻す（放す・中断では注入の`endUnderlayDrag`より前にnullにする）。下絵の位置・倍率は持たない（持ち主は注入の先）」。
        *   `handleMouseDown`：`if (this.state !== InputState.IDLE) return;`の後、グラデーションの枝の前に下絵の枝を足す：`currentMode === OperationMode.UNDERLAY`なら、`point = getWorldCoordinate(event)`、`view = this.#inputAssist.getUnderlayView()`、`target = hitTestUnderlay(view, point, this.viewTransform.getScale())`。`target`が`null`なら`return`。そうでなければ`this.#beginUnderlayDrag(event, point, target, view)`して`return`。JSDocの判定順に「(5a'')IDLE状態かつ下絵のモード中は、注入された下絵の描く内容と押下点を`UnderlayDragRules.hitTestUnderlay`へ渡し（角→本体→外。当たり分類・isPickingShapeは見ない＝図形は選ばない）、当たれば#beginUnderlayDragで下絵のドラッグ（DRAGGING_UNDERLAY）を開始し、外れ（下絵が無い・非表示・外）なら何もしない」を足し、(5b)の「下絵のモード等」を外す。
        *   新しい`#beginUnderlayDrag(event, point, target, view)`：`#underlayDrag = { target, rect: { x: view.x, y: view.y, width: view.width, height: view.height }, pressPoint: point, active: false }`を控えてから`#beginLeftDrag(event, InputState.DRAGGING_UNDERLAY, point)`。開始できなければ`#underlayDrag = null`。Alt・Ctrl・Shiftは押下では見ない（Shift・Altは追従のたびのイベントで読む）。JSDocを書く。
        *   `#isLeftDragState`に`InputState.DRAGGING_UNDERLAY`を足す（JSDocの列挙も）。これで`handleWheel`のドラッグ中のズームの追従し直しも働く（`handleWheel`のJSDocに「下絵のドラッグ中は、ホイールイベントのshiftKey・altKeyで変化を求め直して追従し直す」を足す）。
        *   `#beginLeftDrag`のJSDoc：`nextState`の型の列挙に`'DRAGGING_UNDERLAY'`を足し、「#underlayDragは呼び出し側の#beginUnderlayDragが先に設定する」を足す。
        *   `#onLeftDragStart`：グラデーションの枝の後に`if (this.#underlayDrag !== null && this.state === InputState.DRAGGING_UNDERLAY) { this.#underlayDrag.active = this.#inputAssist.beginUnderlayDrag(); }`（`beginEdit`は呼ばない）。JSDocに足す（編集操作として伝えない）。
        *   `#applyLeftDragUpdate`：グラデーションの枝の後に`if (this.state === InputState.DRAGGING_UNDERLAY) { this.#applyUnderlayUpdate(event, { x, y }); return; }`。JSDocの振り分けの列挙と`@param event`の説明（shiftKeyは下絵の本体の移動の向きの限定にも、altKeyは下絵の角の中心からの拡大縮小にも）に足す。
        *   新しい`#applyUnderlayUpdate(event, pointer)`：`#underlayDrag`が`null`・`active`が偽なら何もしない。`resolveUnderlayDragChange({ target, rect, pressPoint, pointer, constrain: Boolean(event.shiftKey), fromCenter: Boolean(event.altKey) })`を`this.#inputAssist.previewUnderlayDrag(change)`へ渡すだけ。Ctrlは読まない（スナップなし）。JSDocを書く。
        *   新しい`#endUnderlayDragIfActive(restore)`：`#underlayDrag`が`null`・`active`が偽なら何もしない。そうでなければ`#underlayDrag = null`にしてから`this.#inputAssist.endUnderlayDrag(restore)`。JSDocを書く。
        *   `#onLeftDragEnd`：`#endGradientDragIfActive(false)`の後に`#endUnderlayDragIfActive(false)`。`#onLeftDragCancel`：`#endGradientDragIfActive(true)`の後に`#endUnderlayDragIfActive(true)`。それぞれJSDocに足す（離すと注入の`endUnderlayDrag(false)`で覚える・中断は`endUnderlayDrag(true)`で引き始めに戻す。どちらも記録しない）。
        *   `#finishLeftDrag`：`this.#underlayDrag = null;`を足し、JSDocの作業用フィールドの列挙に足す。
        *   `#updateCursor`：第5引数`underlayTarget = null`を足し、`resolveCursorShape`へ`underlayTarget: this.#underlayDrag !== null ? this.#underlayDrag.target : underlayTarget`を渡す。JSDocに「下絵の当たり（underlayTarget）は、下絵のドラッグ中（#underlayDragあり）は押した所の当たりを必ず渡し、それ以外は引数を渡す（下絵のモードのmousemoveだけが渡す）」と`@param`を足す。
        *   `isScalingSelection`のJSDoc（対象のドラッグの列挙に下絵のドラッグ）、`cancelDraftOrClearSelection`の(1)・`setMode`・`abortOngoingOperation`・`#abortOngoingOperation`・`#onLeftDragCancel`のJSDocの「グラデーションのドラッグは引き始めの値へ戻す」の所に「下絵のドラッグは注入の`endUnderlayDrag(true)`で引き始めに戻す（記録しない）」を足す。`abortOngoingOperation`の「中断する対象を増やす場合は`performUndo`の判定を見直す」は、下絵のドラッグはドラッグのセッションで、`performUndo`はドラッグ中に`isDragging()`で先に返るため判定は変わらないことを確かめる（コードは変えない）。
        *   先頭の責務定義：入力の列挙に「「下絵」ツールでの下絵の移動・拡大縮小（位置・倍率は注入の口へ渡すだけ）」、修飾キーの読み取りの列挙に「下絵のドラッグでShift・Altを規則の関数へ渡すこと」を足す（3行以内のまま）。クラスのJSDocの状態の列挙・Shiftが効く所（下絵の本体の移動の向きの限定）・「Escで中断できるドラッグ」の段に下絵のドラッグを足し、下絵のモードの段落（「下絵のモードでは、押下の当たり（`UnderlayDragRules.hitTestUnderlay`）が角・本体のときだけ下絵のドラッグを始め、追従のたびに`resolveUnderlayDragChange`の変化を注入の`previewUnderlayDrag`へ渡すだけ。下絵の位置・倍率・範囲は知らず、編集操作として伝えない。図形の当たり分類・選択・ホバーには触れない」）を足す。`this.state`のJSDocの状態の列挙にも足す。
    *   テストは置かない（`InputTracker`はテストを置かないファイル）。`node --test`の全件合格と`node tools/check-rules.js`だけを確かめる。
*   **作業内容** :
    *   `js/core/InputTracker.js`：`hitTestUnderlay`・`resolveUnderlayDragChange`をimport。`InputAssist`に`getUnderlayView`・`beginUnderlayDrag`・`previewUnderlayDrag`・`endUnderlayDrag`を追加（`NO_INPUT_ASSIST`の既定・コンストラクタの正規化・各JSDocを更新）。private`#underlayDrag`を追加。`handleMouseDown`に下絵の枝（当たれば`#beginUnderlayDrag`、外れは何もしない。グラデーションの枝の前）。`#beginUnderlayDrag`・`#applyUnderlayUpdate`・`#endUnderlayDragIfActive`を新設。`#isLeftDragState`・`#onLeftDragStart`（`beginEdit`は呼ばない）・`#applyLeftDragUpdate`・`#onLeftDragEnd`・`#onLeftDragCancel`・`#finishLeftDrag`に下絵の分を追加。`#updateCursor`に第5引数`underlayTarget`（ドラッグ中は控えの`target`）。先頭の責務定義・クラスのJSDoc・`isScalingSelection`・`cancelDraftOrClearSelection`・`setMode`・`abortOngoingOperation`・`handleWheel`・`this.state`などのJSDocを更新。`performUndo`はドラッグ中`isDragging()`で先に返るため判定は変えず、コードも変えていない。
    *   `node --test`全件合格（5790件）・`node tools/check-rules.js`合格。

### タスク7: 「下絵」ツール中のカーソル（`InputTracker`の`mousemove`）
*   **指示** :
    *   `js/core/InputTracker.js`：
        *   新しい`#findUnderlayTarget(point)`：`hitTestUnderlay(this.#inputAssist.getUnderlayView(), point, this.viewTransform.getScale())`を返すだけ（受け渡しのみ）。JSDocを書く（`#findGradientHandle`と同じ形）。
        *   `handleMouseMove`：`if (this.state === InputState.IDLE && this.currentMode === OperationMode.CREATE) {…}`の後、IDLE・選択・頂点の選択・グラデーション以外で返す判定の前に、`if (this.state === InputState.IDLE && this.currentMode === OperationMode.UNDERLAY) { this.#updateCursor(null, null, null, null, this.#findUnderlayTarget(this.getWorldCoordinate(event))); return; }`を足す（ホバーには触れない）。JSDocに「IDLE状態かつ下絵のモード中は、カーソル位置の下絵の当たり（#findUnderlayTarget）だけをカーソル形状へ渡す（図形の当たり分類・ホバーは行わない）」を足す。
*   **作業内容** :
    *   `js/core/InputTracker.js`：`#findUnderlayTarget(point)`を`#findGradientHandle`の直後に新設（JSDoc付き。`hitTestUnderlay`へ受け渡すだけ）。`handleMouseMove`のCREATE枝の後に下絵のモードの枝（`#updateCursor(null, null, null, null, 下絵の当たり)`して`return`。ホバーには触れない）を追加し、JSDocに説明を追記。
    *   `node --test`全件合格・`node tools/check-rules.js`合格（実行結果は下記の最終確認のとおり）。

### タスク8: つなぐ所（`main.js`の注入と描画の引数）
*   **指示** :
    *   `js/main.js`：
        *   新しいローカル関数`resolveCurrentUnderlayView()`（関数宣言。`renderCurrentState`の近く）：`return resolveUnderlayDrawView(underlayController.getDrawSource(), displayState.getState().underlayVisible, inputTracker.getMode());`。JSDoc：今の下絵の描く内容（非表示なら`null`、「下絵」ツール中だけ枠と角のハンドル）を、描画（`renderCurrentState`）と入力（`InputTracker`の注入`getUnderlayView`）が同じ1か所から得るための照会。判定・計算は`resolveUnderlayDrawView`が持つ。`inputTracker`を参照するが、呼ばれるのは起動完了後・`renderCurrentState`の中だけである旨（既存の前方参照と同じ扱い）。
        *   `renderCurrentState`の`underlay:`を`resolveCurrentUnderlayView()`に置き換える（JSDocの下絵の段も直す）。
        *   `new InputTracker(…)`の第7引数に足す：`getUnderlayView: () => resolveCurrentUnderlayView()`、`beginUnderlayDrag: () => underlayController.beginPlacementDrag()`、`previewUnderlayDrag: (change) => { underlayController.previewPlacementDrag(change); }`、`endUnderlayDrag: (restore) => { underlayController.endPlacementDrag(restore); }`。直前のコメントの第7引数の列挙に「下絵の描く内容の照会と引く間の口（実体は`underlayController`。`InputTracker`は下絵の位置・倍率・範囲を知らない。保存は離したときに1回・取り消し/やり直しに入れない）」を足す。`underlayController`は`inputTracker`より前に生成済みであることを確かめる。
        *   `shortcutActions`の`isCancelableDrag`の直前のコメントの`Esc`で中断できるドラッグの列挙に下絵のドラッグを足す（コードは変えない）。
        *   再描画・欄の同期は今の`underlayController.onChange(renderCurrentState)`・`underlayController.onChange(syncOptionBarUnderlayGroup)`のまま（足さない）。
*   **作業内容** :
    *   `js/main.js`：`resolveCurrentUnderlayView()`を`InputTracker`生成の直後（`renderCurrentState`の前）に関数宣言で新設（JSDoc付き。`resolveUnderlayDrawView`へ渡すだけ）。`renderCurrentState`の`underlay:`をこれに置き換え、JSDocの下絵の段も直した。`new InputTracker`の第7引数に`getUnderlayView`・`beginUnderlayDrag`・`previewUnderlayDrag`・`endUnderlayDrag`を追加し、直前のコメントの列挙に下絵の項目を足した。`underlayController`は`inputTracker`より前（137行付近）で生成済みであることを確認。`shortcutActions.isCancelableDrag`直前のコメントに下絵のドラッグを足した（コードは変えない）。
    *   `node --test`全件合格（5790件）・`node tools/check-rules.js`合格。

### タスク9: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
*   **指示** :
    *   2章の『開発資料の更新予定』を読む。「特になし」のままなら資料を変えず、その旨を作業内容に書いて終える。追記があれば、資料冒頭の記載基準に従い、層の地図・責務の持ち主・ソースの引き方が変わる所だけを今の形で書く。
    *   `node tools/check-rules.js`が通ること。
*   **作業内容** :
    *   2章『開発資料の更新予定』は「特になし」のまま（タスク1〜8で追記なし）。`PROJECT_ARCHITECTURE.md`は変更していない。`import-rules`の表も変えていない。

### 通しの監査の指摘修正
*   コメント（JSDoc）だけの修正。コードの動きは変えていない。
    *   `js/core/UnderlayDragRules.js`の置き場所の理由のコメントの使い手に`edit/UnderlayController`（型参照だけ）を足した。2章の「`edit/UnderlayRules`は型参照で受ける」も、`edit/UnderlayController`も型参照で受ける旨に直した。
    *   `js/core/InputTracker.js`の`#updateCursor`のJSDocで、下絵の当たり（underlayTarget）の地の文を、`@param rotationCorner`と`@param gradientHandle`の間から、最初の`@param`より前（グラデーションのハンドル名の段落の後）へ移した。
    *   `js/core/ScaleHandleRules.js`の`hitTestScaleHandle`のJSDocで、要約の行を先頭に戻し、「「下絵」ツールの角のハンドル（`UnderlayDragRules`）も使う。」を2行目へ移した。

## 5. 懸念事項・要確認ポイント
*   **【関係する範囲】の外で読んだもの**：`js/core/DisplayState.js`（下絵の表示の照会の口の名前を確かめるため。`getState().underlayVisible`だけで、`isUnderlayVisible`は無い）・`js/core/UnitSnapRules.js`の`roundPointToUnit`（`step: null`で丸めないことの確認）・`js/core/DragTracker.js`と`js/core/PressActionRules.js`の先頭（責務の確認）・`main.js`の`prepareSwitch`（キャンバスの切り替えで`applyMode(SELECT)`→`setMode`が先にドラッグを中断することの確認）・`test/core/InputModes.test.js`・`test/core/CursorShapeRules.test.js`・`test/core/UnderlayToolRules.test.js`・`test/edit/UnderlayController.test.js`の一部（直すテストの形の確認）・前回のRES（`_log/res/261207_1438_RES_Interrupt_Underlay_Load.md`。書式の確認）。
*   **反対側へ越えたときの倍率（発注者の確認を推奨）**：角の比を保つ倍率は`computeBoundsScale`の決め方（横・縦のうち`|raw−1|`の大きい向き）のまま使う。結果の`scaleX`・`scaleY`のどちらかが0以下（図形なら縦か横に裏返る位置）になったら下限1%にする。そのため、例えば右下の角を右へ大きく引いたまま、カーソルを下絵の上端より上へ出すと、横の比が大きくても1%に縮む（図形ならそこで縦に裏返る位置）。「裏返る所では下限で止まる」で一貫させたが、テストプレイ3で違和感があれば相談したい。`computeBoundsScale`の戻り値からは比を決めた向きが分からないため、「比を決めた向きだけで判定する」形にするには`ScaleHandleRules`の戻り値を変える（図形の拡大縮小のテストに触れる）か、決め方の式を写す必要があり、どちらも避けた。
*   **動かない点を固定する式**：`edit/UnderlayRules.resolveUnderlayDragPlacement`の`x = originX + (start.x − originX) × r`は、`ScaleHandleRules.toScaleTransform`の変換を左上の1点に当てる式と同じ形になる。`edit/UnderlayRules`は`core/`を実行時にimportできず（表の「出元だけ」の列挙に無い）、範囲に収めた後の比`r`で当て直す必要がある（範囲に収める前の変換は使えない）ため、ここに書く。倍率と動かない点の求め方そのもの（対角・中心・比の決め方）は`computeBoundsScale`の1か所のまま。
*   **押下時の四角と、閾値を超えた時点の引き始め**：`InputTracker`は押下時の四角（`rect`）で変化を求め、`UnderlayController`は閾値を超えた時点の位置・倍率を引き始めとして控える。押下から閾値までの間に下絵が置き換わると両者が食い違うが、置き換えでは控えが消えるのは`beginPlacementDrag`より前のため防げない。押下から3pxの間にデコードが終わる場合だけで、結果は「新しい下絵が古い四角の基準で少し動く」程度のため、許容とした。
*   **ドラッグ中の欄の操作・表示の切り替え**：キャンバスの上を押している間は、欄の入力（押下でフォーカスが外れ、確定は押下の前に済む）・`B`・`U`・`V`などのキー（`KeyboardShortcuts`がドラッグ中は受け付けない）・ステータスバーのボタンは実際には使えないため、特別な扱いは足さない。仮に表示が非表示に切り替わっても、ドラッグはそのまま続き、離したときに覚える。
*   **押下の判定表を`PressActionRules`に置かない理由**：下絵のモードの押下は「当たったら引く・外れたら何もしない」だけで、当たりの種類による分岐が無い（移動か拡大縮小かは変化の計算の中で分かれる）ため、判定表を作らず`hitTestUnderlay`の結果で直接決める。
*   **`Shift`の向きの限定はREQの書き方と違う（斜め45°を含む）**：本体を引くときの`Shift`の限定は、図形の本体ドラッグと同じく横・縦・斜め45°の4本の直線のうち最も近いものへの限定になる（`MoveDirectionRules.constrainMoveDirection`を使い回すため。`js/core/MoveDirectionRules.js:1-21`）。REQの要件1（「横・縦に限定する」）・テストプレイ2の「横か縦にだけ動く」とは違う（REQの前提の「図形の本体ドラッグと同じく」「`MoveDirectionRules`を使う」に従った）。テストプレイ2では斜め45°にも動くことを承知してほしい。
*   **ドラッグ中に起きることの扱い（REQ【前提】の指示により計画で決めたもの。詳細は2章「最初に決めること3」の「ドラッグ中に起きること（決定）」）**：ツールの切り替え・ウィンドウのblur・`Esc`は中断として引き始めに戻し、覚えない。キャンバスの切り替えは`prepareSwitch`の`setMode`で先に中断する（引き始めに戻し、覚えない。順序が逆でも`UnderlayController`の切り替えで控えが消えるので、別のキャンバスの下絵へ書き込まない）。下絵の置き換え・外すでは`UnderlayController`が控えを消し、その回の追従・離す・取りやめは何もしない（新しい下絵を引き始めに戻さず、覚え直さない。消えた下絵へ書き込まない）。`Ctrl`+`Z`はドラッグ中は受け付けない（今のまま）。
*   **再描画の回数**：引いている間は追従のたびに`underlayController`の変更通知で描画と欄の同期が1回ずつ走る（図形の拡大縮小のドラッグと同じ程度）。目視で重さが気になれば知らせてほしい。
*   **目視で確かめてほしい所**：角のハンドルの見た目（外枠のハンドルと同じ白・青の四角。下絵の枠の色とは別）、角の上・内側・外のカーソルの形、拡大縮小で対角（`Alt`で中心）が動かないこと、1%・10000%で止まること、ズームしながら引いても下絵がカーソルから外れないこと、`Esc`・ツールの切り替えで引き始めに戻ること、離して再読み込みすると離したときの位置・大きさで戻ること。
