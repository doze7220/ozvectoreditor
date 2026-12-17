# RES: 作業計画・作業レポート (Interrupt) : `Ctrl`で選択と頂点の選択を一時的に入れ替える（選択に足す・外すは`Shift`へ移す）
* 参照元REQ: `./_log/req/261216_2030_REQ_Interrupt_Ctrl_Swap_Select_Vertex.md`

## 1. 作業目的
選択（`V`）と頂点の選択（`A`）を、`Ctrl`（`⌘`を含む）を押している間だけもう一方のツールとして働かせ、離すと元に戻す。ぶつかる今の`Ctrl`＋クリック・`Ctrl`＋範囲選択（足す・外す）は`Shift`へ移す。

用語：**元のツール**＝`InputTracker.currentMode`（`getMode()`。`Ctrl`では変わらない）／**今働くツール**＝新設の`#effectiveMode`（`getEffectiveMode()`）／**入れ替え**＝2つが違うこと。

## 2. アーキテクチャ設計
### 要件1: `Ctrl`の間の入れ替え
**(a) 決め方の規則**：新しいファイル`js/core/ModeSwapRules.js`（状態なし。importは`InputModes`のみ）に、次の6つの関数を置く。`InputTracker`は控えを持って渡すだけ、`main.js`・`wiring/`は判定を持たない。名前は、左のツールバーの押し込みを決める`ToolRules.resolveActiveTool`と取り違えないよう`Effective`・`Swap`を使う。

| 関数 | 結果 |
| --- | --- |
| `resolveEffectiveMode({ baseMode, ctrl, isInsideCanvas, isPickingShape })` | `baseMode`が`SELECT`・`VERTEX`で、`ctrl`・`isInsideCanvas`が真、`isPickingShape`が偽のときだけもう一方。ほかは`baseMode`のまま |
| `dropsVertexSelection(baseMode, effectiveMode)` | どちらも`SELECT`のときだけ真（点の選択を残さない） |
| `startsWithSwapCtrl(baseMode, effectiveMode)` | 押した時点で入れ替わっていたか（`baseMode !== effectiveMode`） |
| `keepsSwapCtrl(isSwapCtrlHeld, ctrl)` | 持ち替えに使った`Ctrl`を押し続けているか（`isSwapCtrlHeld && ctrl`。一度偽になったら戻らない） |
| `isSnapSuppressed(ctrl, isSwapCtrlHeld)` | ドラッグの`Ctrl`がスナップ・吸い付きを止めるか（`ctrl && !isSwapCtrlHeld`） |
| `isReadoutSnapSuppressed({ baseMode, isPickingShape, isLeftDragging, ctrl, isSwapCtrlHeld })` | 元のツールが選択・頂点の選択以外、または待ち受け中なら`ctrl`。それ以外は、左ドラッグ中なら`isSnapSuppressed(...)`、左ドラッグ中でなければ偽（丸めたまま） |

**(b) `InputTracker`の控え**
*   `#effectiveMode`（初期値`OperationMode.SELECT`）：今働くツールの唯一の値。当たり・押下・表示・カーソルはすべてこれを読む。書くのは`#applyEffectiveMode`と`setMode`だけ。
*   `#pressMode`（`{ mode, isDown } | null`）：最後の左ボタンの押下で決めた今働くツールと、そのボタンがまだ押されているか。続く`click`・`dblclick`が同じツールで処理されるための控え。
*   `#isSwapCtrlHeld`（真偽値）：持ち替えに使った`Ctrl`を押し続けているか。押下で決め、修飾キーの変化で更新する。
*   どれも作業データ・履歴・保存先・`VectorModel`に入れない。

**(c) メソッド**（名前・役目を固定する）
```js
/** 今働くツールを置き換える唯一の道筋（setModeを除く） */
#applyEffectiveMode(next) {
    const changed = next !== this.#effectiveMode;
    this.#effectiveMode = next;
    if (changed) this.#setInsertionMarker(null);   // 選択の待機中の枝は印を消さないため、ここで必ず消す
    if (dropsVertexSelection(this.currentMode, next)) this.model.clearSelectedVertices(); // 空なら通知しない
    if (changed) this.#inputAssist.notifyEffectiveModeChange();
}
/** 待機中の求め直し。押している間・ドラッグ中は変えない */
#syncEffectiveMode(ctrl, isInsideCanvas) {
    if (this.#drag.isActive() || this.#pressMode?.isDown) return;
    this.#applyEffectiveMode(resolveEffectiveMode({ baseMode: this.currentMode, ctrl, isInsideCanvas, isPickingShape: this.#inputAssist.isPickingShape() }));
}
/** 左ボタンの押下で決める（パンの判定の後・ほかの枝の前） */
#beginPress(ctrl) {
    const mode = resolveEffectiveMode({ baseMode: this.currentMode, ctrl, isInsideCanvas: true, isPickingShape: this.#inputAssist.isPickingShape() });
    this.#pressMode = { mode, isDown: true };
    this.#isSwapCtrlHeld = startsWithSwapCtrl(this.currentMode, mode);
    this.#applyEffectiveMode(mode);
}
/** click・dblclickの先頭。間に描画フレームが挟まって戻っていても、押したツールに合わせ直す */
#resumePressMode() {
    if (this.#pressMode === null || this.#pressMode.mode === this.#effectiveMode) return;
    this.#applyEffectiveMode(this.#pressMode.mode);
    this.#requestPointerRefresh();
}
/** ボタンが離れた（mouseup・blur・mousemoveのbuttons） */
#releasePress() {
    if (!this.#pressMode?.isDown) return;
    this.#pressMode.isDown = false;
    this.#requestPointerRefresh();
}
```
公開するのは`getEffectiveMode()`（読むのは`main.js`の`renderCurrentState`だけ）・`observeModifiers(modifiers)`・`isReadoutSnapSuppressed(ctrl)`（要件3）。

**(d) 点の選択の後始末**：「入れ替えが終わった」の遷移ではなく、「元のツールも今働くツールも選択なら点の選択は空」という状態で決める（`dropsVertexSelection`）。遷移で決めると、`click`・`dblclick`が後から点を選んだときに外し漏れるため。選択の間はもともと点の選択が空なので、ふだんは何も起きない。元のツールが頂点の選択のときは、始まり・終わりのどちらでも偽なので消えない。図形の選択から外れた図形の点は、今の`setSelectionByUser`の決まりで落ちる。

**(e) `setMode`**：進行中の操作の中断（`#abortOngoingOperation`）の後、`#pressMode = null`・`currentMode = mode`・`#effectiveMode = mode`の順に直接置く（続く`clearSelection`・`clearHovered`の通知で再描画される）。末尾の既存の`#requestPointerRefresh()`から次の描画フレームで、押したままの`Ctrl`による入れ替えを新しい元のツールから求め直す。描画フレームは画面が描かれる前に走るので、間の表示は見えない。

#### 元のツール・今働くツールのどちらを読むか（行番号は着手前の`InputTracker.js`）
| 所 | 読む値 | 理由 |
| --- | --- | --- |
| `setMode`（1082・1092）・`getMode`（1146） | 元 | 元のツールそのもの |
| `canDeleteSelection`（1278）・`deleteSelectionOrVertices`（1462）・`canDeleteSelectionOrVertices`（1478） | 元 | 削除・切り取りは元のツールのまま |
| `cancelDraftOrClearSelection`（1349・1355） | 元 | `Esc` |
| `selectAll`（1372） | 元 | 全選択 |
| `#updateIdlePointer`（1802〜1853の全部） | 今働く | ホバー・印・カーソル |
| `handleMouseDown`（1940のパン・1949〜2020の全部） | 今働く | 押下。作る・塗りつぶし・下絵・グラデーション・パンでは元と同じ値 |
| `handleClick`（2153〜2223の全部） | 今働く | `#resumePressMode()`の後に読む |
| `handleDoubleClick`（2545） | 今働く | 同上 |
| `#collectCurrentScaleFrame`（2700） | 今働く | 外枠のハンドル・回転の範囲の当たり |
| `#findBezierHandle`（3016） | 今働く | ヒゲの当たり |
| `#commitMarquee`（3631） | 今働く | 範囲選択の確定（離した時点ではまだ押した時点のまま） |
| `#classifyPoint`（3819） | 今働く | 点を当たりに含めるか |
| `#resolveCursorScene`（3989・3995） | 今働く | カーソルの場面 |
| `main.js`の`renderCurrentState`の`collectVertexHandles`（422）・`collectBezierHandles`（425）・`collectScaleFrame`（430） | 今働く（`getEffectiveMode()`） | 点・ヒゲ・外枠の表示 |
| `main.js`の`resolveGradientHandleView`（433）・`resolveCurrentUnderlayView`（374） | 元 | 入れ替えの対象外のツールの表示 |
| `main.js`の`shouldRestoreSelection`（188〜191）・`resolveCurrentTool`（620）・`ensureSelectMode`（664）・`selectShapeTool`（700）・`paste`・`pasteInPlace`（1547・1551）、`getMode`の注入すべて（980・1071・1092・1102・1194・1273・1292・1299） | 元 | 押し込み・オプションバー・ショートカット・位置の欄・微調整・一覧・下絵の貼り付け |
| `edit/`（`GroupEditor`・`NudgeEditor`・`PathSplitEditor`・`PathVertexEditor`の`removeSelectedVertices`系・`PositionInputEditor`・`TransformInputEditor`）・`wiring/`（`ItemListWiring`・`MenuBarWiring`・`UnderlayWiring`） | 元 | 注入された`getMode()`のまま。変更しない |

`PathVertexEditor`の`insertAt`・`toggleAnchorAt`・`retractAnchorAt`・`beginAnchorPull`は操作モードを読まないため、元のツールが選択でもそのまま働く（読んで確認済み）。

### 要件2: 表示
*   `Ctrl`を押した・離した → `ModifierKeyTracker.onChange` → 今ある予約 → 次の描画フレームの`refreshPointer`で`#syncEffectiveMode(ctrl, screenPoint !== null)` → 変わったときだけ`notifyEffectiveModeChange` → `renderCurrentState`。続けて今の`#updateIdlePointer`がホバー・印・カーソルをそろえる。
*   待機中のmousemoveは、そのイベントの`Ctrl`で`#syncEffectiveMode(ctrl, true)`。`handleMouseLeave`は`#syncEffectiveMode(false, false)`（出たら元へ）。押している間は中で返るので、外へ出ても始めたツールのまま。
*   当たりと表示が同じ`#effectiveMode`を読むので食い違わない。ほかのツールでは`resolveEffectiveMode`が元のツールを返し、値が変わらないので再描画は増えない。

### 要件3: 操作の途中の`Ctrl`
#### イベントの順と、いつまで保つか
| 時点 | すること |
| --- | --- |
| mousedown（左。パンにならないもの） | `#beginPress`：そのイベントの`Ctrl`で決め、`isDown`を真にする |
| 引いている間のmousemove・wheel・修飾キーの変化・mouseleave | 今働くツールは変えない（`#drag.isActive()`か`isDown`で返る）。`#isSwapCtrlHeld`だけ更新する |
| mouseup（windowのcapture） | 先に`DragTracker`の購読（生成が先）が`#onLeftDragEnd`→範囲選択の確定・記録→`#finishLeftDrag`。続いて新しい購読が`#releasePress`：`isDown`を偽にし判定し直しを予約する。**今働くツールはここでは戻さない** |
| click | mouseupに続けて届く。`#resumePressMode()`の後、押したツールで確定する |
| dblclick | 2回目のclickに続けて届く。同じく`#resumePressMode()`の後に判定する |
| 次の描画フレーム（`refreshPointer`） | 今の`Ctrl`・カーソル位置で今働くツールを求め直し、点の選択の後始末をする |

*   **clickが来ない終わり方**：戻すのは描画フレームで、clickを待たないので必ず戻る。キャンバスの外で離す＝windowのmouseup、blur＝`#handleWindowBlur`で`#releasePress`（`ModifierKeyTracker`も偽に戻っている）、mouseupの取りこぼし＝待機中のmousemoveの`event.buttons`に左ボタンが無いことで`#releasePress`、`setMode`＝`#pressMode`をnull。`Esc`での中断は、ボタンを離すまで押したツールの表示を保つ。
*   **clickより先に描画フレームが走った場合**（ふつうは無い）：`#resumePressMode`が押したツールへ合わせ直し、次のフレームで戻る。点を選んでいても(d)の状態の規則で外れる。
*   ドラッグのセッションを始めない押下（選んでいない図形の上・`Shift`＋選んでいない点・待ち受け中）もあるため、`DragTracker`だけでは離したことが分からず、`InputTracker`がwindowのmouseupを購読する（`this.#drag`の生成より後に登録する）。
*   **ダブルクリック**：切り替わるのは2回とも「引かずに点のドラッグを始めた押下」（`#vertexPresses`の`vertex`あり）のときだけで、これは今働くツールが頂点の選択の押下でしか付かない。よって1回目と2回目のツールが違えば今の規則のまま切り替わらず、`VertexEditRules`の判定は変えない。

#### スナップ・吸い付き・ステータスバー
*   `#isSwapCtrlHeld`の更新は`observeModifiers(modifiers)`（`this.#isSwapCtrlHeld = keepsSwapCtrl(this.#isSwapCtrlHeld, modifiers.ctrl)`だけ）。`main.js`が`modifierKeys.onChange`から**同期に**呼ぶ。描画フレームへまとめると、1フレームの間に離して押し直したのを見落とすため。マウスを止めたままの離し・押し直しも、キーのイベントで届く。`ModifierKeyTracker`のwindowの購読は`InputTracker`より先に登録されているので、mousemoveでも先に更新される。
*   wheelからは更新しない（ピンチの`ctrlKey`を`Ctrl`と誤認しないため）。
*   ドラッグの追従の`hasCtrlModifier(event)`のうち、選択・頂点の選択のドラッグの5か所（`#applyLeftDragUpdate`3250・`#resolveMoveDelta`3280・`#applyScaleUpdate`3307・`#applyBezierHandleUpdate`3360・`#applyAnchorPullUpdate`3388）を、新しい非公開の`#isDragSnapSuppressed(event)`（`isSnapSuppressed(hasCtrlModifier(event), this.#isSwapCtrlHeld)`を返すだけ）に替える。入れ替えなしで始めたドラッグとペンの`Alt`は`#isSwapCtrlHeld`が偽なので今と同じ。グラデーション（3419）・作る・ペン・フリーハンドは変えない。
*   ステータスバー：`DisplayWiring`へ関数`isReadoutSnapSuppressed(ctrl)`を注入し、`#syncCursorReadout`は`cursorTracker.isCtrlPressed()`をそれに通してから`resolveUnitSnapStep`へ渡す。`InputTracker.isReadoutSnapSuppressed(ctrl)`は、元のツール・待ち受け・`#isLeftDragState()`・`#isSwapCtrlHeld`を規則へ渡すだけ。座標が変わるのが次のmousemoveなのは今のまま。

### 要件4: 足す・外すを`Shift`へ
*   `handleClick`の選択（2183・2184）・グラデーション（2195・2196）・頂点の選択（2203）と`#commitMarquee`（3642・3654・3655）の`hasCtrlModifier(event)`を`Boolean(event.shiftKey)`に替える（読む時点は今と同じ。clickのイベント・終わりのイベント）。
*   `#queryVertexPress`の第4引数を`ctrl`から`additive`へ改名し、`handleMouseDown`（1995）は`Boolean(event.shiftKey)`、`#updateIdlePointer`（1848）は`modifiers.shift`を渡す。印・カーソルは同じ表の結果なので自動でそろう。
*   規則の関数の引数・判定は変えない（JSDocだけ直す）。`setSelectionByUser`の形も変えない。閾値・clickの抑止も変えない。

### 要件5: 変えないこと
`getMode()`の意味を変えないので、ショートカット・一覧・メニュー・位置の欄・微調整はそのまま。記録の開始・確定（`beginEdit`・`commitEdit`）の道筋に触れないので、1回のドラッグは取り消し1件のまま（点の選択の後始末は履歴に積まれない）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`・`./js/wiring/`・`./js/main.js`・`./test/core/`
*   **関連する論理クラス**: 新規 `ModeSwapRules`／コードの変更 `InputTracker`・`DisplayWiring`・`main.js`／JSDocだけ `SelectionRules`・`PressActionRules`・`CursorSceneRules`・`VertexEditRules`・`VectorModel`・`GroupSelectionRules`・`UnitSnapRules`・`BezierHandleRules`・`PointerRefreshScheduler`・`CanvasCursorTracker`／読むだけ `ModifierKeyTracker`・`DragTracker`・`PathVertexEditor`

### 参照する責務
*   `js/core/`：横断的な処理・状態を持たない規則の関数・状態を持つ設定など。規則が規則以外で import するのは`InputModes`の値・`ShapeFactory`だけ。規則は状態を持つクラスをimportしない。
*   `InputTracker`：ユーザー入力の解釈とModel・ビュー変換への反映。判定は規則の関数へ渡すだけで持たない。テストを置かない。
*   `main.js`：入口。生成・注入・購読だけで、判定・計算を書かない。再描画のきっかけは`renderCurrentState`に集める（開発資料2章）。
*   `js/wiring/`：DOMの取得・購読・同期の配線。判定を持たず、規則と注入された関数へ渡すだけ。
*   `js/edit/`：操作モードを解釈しない（今回変更しない）。`CanvasManager`に状態を持たせない（今回変更しない）。
*   `ModifierKeyTracker`：修飾キーの今の状態の保持と、変わったときの通知だけ。wheelは読まない。
*   `PointerRefreshScheduler`：判定し直しの要求を次の描画フレームの1回にまとめる。実行中の要求は無視する。
*   カーソルの場面の判定は`CursorSceneRules.resolveCursorScene`だけが持つ（開発資料2章）。
*   すべての`.js`は先頭に3行以内の責務定義、関数・クラス・メソッドにJSDocが要る。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   2章「責務の持ち主」の「キャンバスの上のカーソルの場面…」の行の前に、次の1行を足す：
    *   「今働くツール（`Ctrl`の間だけ選択と頂点の選択を入れ替えたもの）の決め方と、その`Ctrl`がドラッグ・ステータスバーの座標のスナップを止めるかの決め方 → `js/core/ModeSwapRules.js`だけ（今の値は`js/core/InputTracker.js`の`getEffectiveMode()`。元のツールは`getMode()`）」
*   1章（層の地図・importの向き）・3章は変更なし（`ModeSwapRules`→`InputModes`は今の決まりの範囲内）。

## 3. タスクリスト
*   [x] タスク1: 今働くツールと`Ctrl`のスナップの規則を作る
    *   **監査** : あり（新しい規則）
    *   **対象ファイル** :
        *   `./js/core/ModeSwapRules.js` : 新規
        *   `./test/core/ModeSwapRules.test.js` : 新規
    *   **作業内容** :
        *   2章 要件1(a)の表の6つの関数を作る。先頭に責務定義（3行以内）、各関数にJSDoc。入れ替えの組（`SELECT`⇔`VERTEX`）はファイル内の定数1つに置く。
        *   JSDocに書く決まり：「今働くツールはここだけで決める。今の値は`InputTracker`が1つだけ控え、当たり・押下・表示がそれを読む」「元のツールは`getMode()`、今働くツールは`getEffectiveMode()`。削除・全選択・`Esc`・ショートカット・一覧・位置の欄は元のツールを読む」「`ToolRules.resolveActiveTool`（押し込みのツール）とは別」。
        *   テスト：全操作モード×`ctrl`×`isInsideCanvas`×`isPickingShape`の`resolveEffectiveMode`（選択・頂点の選択以外は常にそのまま）、`dropsVertexSelection`の4組（真は選択・選択だけ）、`startsWithSwapCtrl`、`keepsSwapCtrl`で離して押し直すと偽のまま、`isSnapSuppressed`の4組、`isReadoutSnapSuppressed`（待機中は偽・左ドラッグ中は`isSnapSuppressed`と同じ・ほかのツールと待ち受け中は`ctrl`のまま）。
        *   JSDocの記載漏れの確認、4章の記入、開発資料への影響の確認。
*   [x] タスク2: 選択に足す・外すを`Ctrl`から`Shift`へ移す（`InputTracker`）
    *   **監査** : あり（ロジックの変更）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` : 更新
    *   **作業内容** :
        *   2章 要件4の置き換え（`handleClick`の3つの枝・`#commitMarquee`の2つの枝・`#queryVertexPress`の引数と2つの呼び出し側）。ほかの`hasCtrlModifier`・塗りつぶし・追従の`shiftKey`は変えない。
        *   同じファイルのJSDocのうち、足す・外すを`Ctrl`と書いた所を`Shift`に直す：`hasCtrlModifier`（用途・⌘＋クリックの行）・クラスのJSDoc（434行付近の修飾キー、458〜459行の「Shiftが効くのは…だけ」に足す・外すを加える、461行、491行）・`#queryVertexPress`・`handleMouseMove`・`#updateIdlePointer`（「Shiftは使わない」）・`handleMouseDown`（1887・1892・1914行）・`handleClick`（2073〜2102・2112行）・`handleDoubleClick`（2535行）・`#startGradientDrag`・`#onLeftDragEnd`・`#commitMarquee`・`#applySelectionChange`。スナップの`Ctrl`の記述はこのタスクでは触らない。
        *   JSDocの記載漏れの確認、4章の記入、開発資料への影響の確認。
*   [x] タスク3: 足す・外すの修飾キーのJSDoc・テストの名前を直す（規則とモデル）
    *   **監査** : なし（コメントとテストの名前だけ）
    *   **対象ファイル** :
        *   `./js/core/SelectionRules.js`・`./js/core/PressActionRules.js`・`./js/core/CursorSceneRules.js`・`./js/core/VertexEditRules.js`・`./js/core/VectorModel.js`・`./js/core/GroupSelectionRules.js` : 更新（JSDocだけ。コードは1行も変えない）
        *   `./test/core/SelectionRules.test.js`・`./test/core/PressActionRules.test.js`・`./test/core/CursorSceneRules.test.js` : 更新（`describe`・`it`の名前だけ）
    *   **作業内容** :
        *   `SelectionRules`：一覧（`ListSelectionRules`）も使う`resolveClickSelection`の`additive`は「キャンバスは`Shift`、一覧は`Ctrl`」と書き、「追加・解除は`Ctrl`だけで、`Shift`+クリックでの選択の追加は無い」の行を今の形に直す。ほかの関数の`additive`は`Shift`。`resolveGradientPlaceSelection`の「`Ctrl`で足し引きしない」は`Shift`に直す。
        *   `PressActionRules`：`resolveVertexPressAction`の`additive`の`@param`と「それ以外（…`Ctrl`…）」の行を`Shift`に。
        *   `CursorSceneRules`：`resolveVertexScene`の「`action`が`null`になるのは`Ctrl`＋選んでいない点だけ」を`Shift`に。
        *   `VertexEditRules`：`resolveDoubleClickToggleTarget`の「`Ctrl`・`Alt`の押下は`vertex`が`null`になる」を`Shift`＋選んでいない点・`Alt`の形に直し、「今働くツールが選択の押下も`vertex`が`null`なので、1回目と2回目で今働くツールが違えば切り替わらない」を足す。`mode`の`@param`（`resolveInsertionMarker`も）は「今働くツール」と書く。`resolveDeleteRoute`の`mode`は元のツール。
        *   `VectorModel`：464・483・491・492・617・1507行付近の足す操作の`Ctrl`。`setSelectionByUser`・`#resolveReveal`の`additive`は一覧も呼ぶので「キャンバスは`Shift`、一覧は`Ctrl`」。`Ctrl`+`A`・`Ctrl`+`I`・`Ctrl`+`D`の記述は変えない。
        *   `GroupSelectionRules`：`additive`の2か所を同じ書き方に。
        *   テストの名前の`Ctrl`（足す・外すの意味のもの）を`additive`か`Shift`に直す。中身・件数は変えない。
        *   JSDocの記載漏れの確認、4章の記入、開発資料への影響の確認。
*   [x] タスク4: `Ctrl`の間の入れ替えと表示をつなぐ
    *   **監査** : あり（新しい仕組み・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` : 更新
        *   `./js/main.js` : 更新
        *   `./js/core/PointerRefreshScheduler.js` : 更新（JSDocだけ）
    *   **作業内容** :
        *   `InputTracker`：2章 要件1(b)(c)の控え・メソッドと`getEffectiveMode()`を足す。`#isSwapCtrlHeld`とその更新・利用はタスク5で足す（このタスクの`#beginPress`には入れない）。
        *   `InputTracker`：2章の表のとおり「今働く」の所の`this.currentMode`を`this.#effectiveMode`に替える。「元」の所は変えない。
        *   `InputTracker`：呼び出しを置く。`setMode`＝要件1(e)／`handleMouseMove`＝`#pointerModifiers`の控えの直後に、`event.buttons`に左ボタン（1）が無ければ`#releasePress()`、続けて`#syncEffectiveMode(ctrl, true)`／`refreshPointer`＝`#pointerModifiers`の控えの直後（`state`の判定より前）に`#syncEffectiveMode(ctrl, screenPointがあるか)`／`handleMouseLeave`＝印を消した後に`#syncEffectiveMode(false, false)`／`handleMouseDown`＝パンの判定と「左ボタン以外は返る」の後、作るツールの枝の前に`#beginPress(this.#pointerModifiers.ctrl)`／`handleClick`＝抑止の判定の直後と`handleDoubleClick`の先頭に`#resumePressMode()`／`#handleWindowBlur`＝`#releasePress()`（既存の要求は残す）／コンストラクタ＝`this.#drag`の生成より後に`window`のmouseupをcaptureで購読し、`event.button === 0`なら`#releasePress()`。
        *   `InputTracker`：補助`InputAssist`に`notifyEffectiveModeChange`（今働くツールが変わったことを外へ伝える。既定は何もしない）を足す。直す所は、typedef・`NO_INPUT_ASSIST`・コンストラクタの組み立て・項目の一覧を書いた2つのJSDoc（クラス・コンストラクタ）。
        *   `main.js`：注入に`notifyEffectiveModeChange: () => renderCurrentState()`を足し、`renderCurrentState`の`collectVertexHandles`・`collectBezierHandles`・`collectScaleFrame`の3か所だけ`inputTracker.getEffectiveMode()`に替える。`renderCurrentState`のJSDoc（呼ばれるきっかけ・操作モードの記述）を直す。
        *   `PointerRefreshScheduler`：「実行中の`request()`を無視してよい理由」に、判定し直しは今働くツールと点の選択も変えるが、当たり・場面の判定より前に変え終えるので結果は古くならないことを足す。
        *   JSDoc：先頭の責務定義（3行以内のまま、修飾キーの読み取りに「`Ctrl`を`ModeSwapRules`へ渡すこと」を足す）・クラス・`currentMode`（元のツール）・`getMode`・`setMode`・`handleMouseLeave`・`handleMouseMove`（1690行「Ctrlで変えない」）・`refreshPointer`（「図形・選択に触れない」→点の選択の後始末がある）・`#updateIdlePointer`・`handleMouseDown`（1914行）・`handleClick`・`handleDoubleClick`・`#handleWindowBlur`・`#collectCurrentScaleFrame`・`#findBezierHandle`・`#commitMarquee`・`#classifyPoint`・`#vertexPresses`。`#applyEffectiveMode`のJSDocに要件1(d)の理由、`#pressMode`のJSDocに要件3のイベントの順を書く。コンストラクタ内のコメント（1034行「mouseleaveは点が入る位置の印を消すためだけに購読する」）も、印を消すことと、待機中に今働くツールを元のツールへ戻すことの2つのために購読する形に直す（「ホバーの強調は解除しない」は残す）。
        *   JSDocの記載漏れの確認、4章の記入、開発資料への影響の確認。
*   [x] タスク5: 持ち替えの`Ctrl`の間はスナップ・吸い付きを効かせる（ステータスバーの座標も）
    *   **監査** : あり（ロジックの変更・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` : 更新
        *   `./js/main.js` : 更新
        *   `./js/wiring/DisplayWiring.js` : 更新
        *   `./js/core/UnitSnapRules.js`・`./js/core/BezierHandleRules.js`・`./js/core/CanvasCursorTracker.js` : 更新（JSDocだけ。コードは1行も変えない）
    *   **作業内容** :
        *   `InputTracker`：`#isSwapCtrlHeld`・公開の`observeModifiers(modifiers)`・公開の`isReadoutSnapSuppressed(ctrl)`・非公開の`#isDragSnapSuppressed(event)`を足し、`#beginPress`に`this.#isSwapCtrlHeld = startsWithSwapCtrl(this.currentMode, mode)`を足す。2章 要件3の5か所を`#isDragSnapSuppressed(event)`に替える。
        *   `main.js`：`modifierKeys.onChange(requestPointerRefresh)`の前の行に`modifierKeys.onChange(() => inputTracker.observeModifiers(modifierKeys.getState()))`を足し、同期に呼ぶ理由をコメントに書く。`DisplayWiring`の生成に`isReadoutSnapSuppressed: (ctrl) => inputTracker.isReadoutSnapSuppressed(ctrl)`を渡す。
        *   `DisplayWiring`：依存に足し（`@param`・フィールドのJSDoc）、`#syncCursorReadout`で使う。JSDocの「Ctrlが押されていなかったとき」を今の形に直す。
        *   JSDoc：`InputTracker`の「Ctrlの間は丸めない・照会しない」のうち、選択・頂点の選択のドラッグの記述（先頭の責務定義・`hasCtrlModifier`・クラスの438・473〜474・482行・`handleWheel`・`#applyLeftDragUpdate`・`#resolveMoveDelta`・`#applyScaleUpdate`・`#applyBezierHandleUpdate`・`#applyAnchorPullUpdate`）を「持ち替えに使った`Ctrl`を押し続けている間を除く（`ModeSwapRules.isSnapSuppressed`）」の形に。`UnitSnapRules.resolveUnitSnapStep`の`suppressed`・`CanvasCursorTracker`の`Ctrl`の使い道（丸めるかは使う側が`ModeSwapRules`で決める）。
        *   JSDoc（刻みが`null`になるときの説明）：持ち替えの`Ctrl`を押し続けている間は`step`が`null`にならないので、次の4か所の「`null`（スナップOFF・`Ctrl`の間）」（9行は「`Ctrl`を押している間」）を「`null`（スナップOFF・`Ctrl`でスナップを止めている間）」の形に直す：`UnitSnapRules`の`isRoundingStep`（9行）・`roundConstrainedPointFromOriginToUnit`（116行）・`roundMoveDeltaAtReferenceToUnit`（135行）、`BezierHandleRules.resolveBezierHandleDragPoint`（89行）。`GradientToolRules`の同じ記述は、グラデーションの`Ctrl`が今のままなので変えない。
        *   JSDocの記載漏れの確認、4章の記入、開発資料への影響の確認。
*   [x] タスク6: 開発資料へ反映する（最終の固定タスク）
    *   **監査** : なし（資料の反映だけ）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新（このタスクだけの例外）
    *   **作業内容** :
        *   各タスクで記録した2章『開発資料の更新予定』を確認し、資料の冒頭の記載基準に従って反映する（今の形だけを書き、Phaseの番号・経緯は書かない）。
        *   4章の記入。

全タスク共通：各タスクの後に`node --test`（`fail 0`）と`node tools/check-rules.js`（終了コード0）が通ること。対象ファイル以外は変えない。

## 4. 詳細作業内容
※ タスク実行時にそれぞれ記入する。

### タスク1: 今働くツールと`Ctrl`のスナップの規則を作る
*   **作業内容** :
    *   `js/core/ModeSwapRules.js`を新規作成。6つの関数（`resolveEffectiveMode`・`dropsVertexSelection`・`startsWithSwapCtrl`・`keepsSwapCtrl`・`isSnapSuppressed`・`isReadoutSnapSuppressed`）。入れ替えの組は定数`SWAP_PARTNER`1つ。importは`InputModes`のみ。JSDocに元のツール／今働くツール／`ToolRules.resolveActiveTool`との別を記載。
    *   `test/core/ModeSwapRules.test.js`を新規作成（全モード×ctrl×inside×picking、各関数の組、離して押し直しで偽のまま、readoutの各場合）。
    *   `node --test`：7021件 pass・fail 0。`node tools/check-rules.js`：違反0件。
    *   開発資料への影響：2章『開発資料の更新予定』のとおり（追加なし）。

### タスク2: 選択に足す・外すを`Ctrl`から`Shift`へ移す（`InputTracker`）
*   **作業内容** :
    *   `InputTracker.js`のみ変更。`handleClick`の選択・グラデーション・頂点の選択の3枝と`#commitMarquee`の2枝（頂点の選択・図形）の`hasCtrlModifier(event)`を`Boolean(event.shiftKey)`へ。`#queryVertexPress`の第4引数を`ctrl`→`additive`に改名し、`handleMouseDown`は`Boolean(event.shiftKey)`、`#updateIdlePointer`は`modifiers.shift`を渡す。
    *   JSDoc：`hasCtrlModifier`（用途から足す・外すを除き、足す・外すはShiftと明記）・クラス（修飾キー・Shiftが効く範囲に確定時の足す・外すを追記・Shift+クリック・頂点のクリック）・`#queryVertexPress`・`handleMouseMove`・`#updateIdlePointer`・`handleMouseDown`・`handleClick`・`handleDoubleClick`・`#startGradientDrag`・`#onLeftDragEnd`・`#commitMarquee`・`#applySelectionChange`の足す・外すの`Ctrl`を`Shift`に。スナップ・吸い付き・複製の`Ctrl`の記述は触っていない。
    *   `node --test`：7021件 pass・fail 0。`node tools/check-rules.js`：終了コード0。
    *   開発資料への影響：なし（2章『開発資料の更新予定』のとおり）。

### タスク3: 足す・外すの修飾キーのJSDoc・テストの名前を直す（規則とモデル）
*   **作業内容** :
    *   JSDocだけ変更（コード変更なし）：`SelectionRules`（`resolveClickSelection`はキャンバス`Shift`・一覧`Ctrl`、他の`additive`・グラデーションは`Shift`）・`PressActionRules`（`additive`の`@param`と「それ以外」の行）・`CursorSceneRules`（`action`が`null`になる条件）・`VertexEditRules`（ダブルクリックの`vertex`が`null`になる条件と今働くツールの違いの記述、`mode`の`@param`は今働くツール、`resolveDeleteRoute`は元のツール）・`VectorModel`（足す操作の`Ctrl`を`Shift`、`setSelectionByUser`・`#resolveReveal`はキャンバス`Shift`・一覧`Ctrl`。`Ctrl`+`A`・`I`・`D`は不変）・`GroupSelectionRules`の`additive`。
    *   テスト名のみ変更：`SelectionRules.test.js`・`PressActionRules.test.js`・`CursorSceneRules.test.js`の足す・外すの`Ctrl`を`additive`に（中身・件数は不変）。
    *   `node --test`：7021件 pass・fail 0。`node tools/check-rules.js`：終了コード0。
    *   開発資料への影響：なし。

### タスク4: `Ctrl`の間の入れ替えと表示をつなぐ
*   **作業内容** :
    *   `InputTracker.js`：`ModeSwapRules`をimport。控え`#effectiveMode`・`#pressMode`、メソッド`#applyEffectiveMode`・`#syncEffectiveMode`・`#beginPress`・`#resumePressMode`・`#releasePress`、公開`getEffectiveMode()`を足した。`InputAssist`に`notifyEffectiveModeChange`（typedef・`NO_INPUT_ASSIST`・組み立て・2つのJSDocの項目の一覧）。2章の表の「今働く」の所（`#updateIdlePointer`・`handleMouseDown`・`handleClick`・`handleDoubleClick`・`#collectCurrentScaleFrame`・`#findBezierHandle`・`#commitMarquee`・`#classifyPoint`・`#resolveCursorScene`）を`#effectiveMode`に替え、「元」の所は`currentMode`のまま。呼び出し：`setMode`（`#pressMode = null`・`currentMode`・`#effectiveMode`を直接置く）／`handleMouseMove`（buttonsに左ボタンが無ければ`#releasePress`→`#syncEffectiveMode(ctrl, true)`）／`refreshPointer`／`handleMouseLeave`／`handleMouseDown`（パン・左ボタン以外の判定の後に`#beginPress`）／`handleClick`（抑止の判定の直後）・`handleDoubleClick`の先頭に`#resumePressMode`／`#handleWindowBlur`に`#releasePress`／コンストラクタで`this.#drag`生成の後にwindowのmouseupをcaptureで購読（`button === 0`で`#releasePress`）。`#applyEffectiveMode`の点の選択の後始末は、`getSelectedVertices().length > 0`のときだけ`clearSelectedVertices`を呼ぶ（`setMode`と同じ書き方）。
    *   `main.js`：注入に`notifyEffectiveModeChange: () => renderCurrentState()`、`renderCurrentState`の`collectVertexHandles`・`collectBezierHandles`・`collectScaleFrame`を`getEffectiveMode()`に。`renderCurrentState`のJSDocを直した。
    *   `PointerRefreshScheduler.js`：JSDocだけ（実行中のrequestを無視してよい理由に、今働くツール・点の選択の後始末は当たり・場面の判定より前に変え終えることを追記）。
    *   JSDoc：先頭の責務定義・クラス（元のツール／今働くツールの段落を追加、mouseleaveの購読の理由）・`currentMode`・`getMode`・`getEffectiveMode`・`setMode`・`handleMouseLeave`・`handleMouseMove`・`refreshPointer`・`#updateIdlePointer`・`handleMouseDown`・`handleClick`・`handleDoubleClick`・`#handleWindowBlur`・`#collectCurrentScaleFrame`・`#findScaleHandle`・`#findBezierHandle`・`#commitMarquee`・`#classifyPoint`・`#vertexPresses`。`#applyEffectiveMode`に要件1(d)の理由、`#pressMode`にイベントの順を書いた。
    *   `node --test`：7021件 pass・fail 0。`node tools/check-rules.js`：違反0件。
    *   開発資料への影響：なし（2章『開発資料の更新予定』のとおり。タスク6で反映）。

### タスク5: 持ち替えの`Ctrl`の間はスナップ・吸い付きを効かせる（ステータスバーの座標も）
*   **作業内容** :
    *   `InputTracker.js`：`ModeSwapRules`の4関数をimport。控え`#isSwapCtrlHeld`、公開`observeModifiers(modifiers)`・`isReadoutSnapSuppressed(ctrl)`、非公開`#isDragSnapSuppressed(event)`を足し、`#beginPress`に`this.#isSwapCtrlHeld = startsWithSwapCtrl(this.currentMode, mode)`を足した。`hasCtrlModifier(event)`を`#isDragSnapSuppressed(event)`に替えた5か所：`#applyLeftDragUpdate`（頂点のドラッグの`suppressed`）・`#resolveMoveDelta`・`#applyScaleUpdate`・`#applyBezierHandleUpdate`・`#applyAnchorPullUpdate`。グラデーション・作る・ペン・フリーハンドは変えていない。
    *   `main.js`：`modifierKeys.onChange(requestPointerRefresh)`の前の行に`observeModifiers`を同期に呼ぶ購読（理由をコメント）、`DisplayWiring`の生成に`isReadoutSnapSuppressed`を渡した。
    *   `DisplayWiring.js`：依存`isReadoutSnapSuppressed`（`@param`・フィールドのJSDoc）を足し、`#syncCursorReadout`で`cursorTracker.isCtrlPressed()`を通してから`resolveUnitSnapStep`へ渡す。JSDocを今の形に直した。
    *   JSDocだけ：`InputTracker`（先頭の責務定義・`hasCtrlModifier`・クラス（本体ドラッグ・吸い付き・頂点のドラッグの丸め）・`handleWheel`・`#applyLeftDragUpdate`・`#resolveMoveDelta`・`#applyScaleUpdate`・`#applyBezierHandleUpdate`・`#applyAnchorPullUpdate`）、`UnitSnapRules`（`isRoundingStep`・`resolveUnitSnapStep`の`suppressed`・`roundConstrainedPointFromOriginToUnit`・`roundMoveDeltaAtReferenceToUnit`）、`BezierHandleRules.resolveBezierHandleDragPoint`、`CanvasCursorTracker`（クラス）。`GradientToolRules`は変えていない。
    *   `node --test`：7021件 pass・fail 0。`node tools/check-rules.js`：違反0件。
    *   開発資料への影響：なし（2章『開発資料の更新予定』のとおり。タスク6で反映）。

### タスク6: 開発資料へ反映する（最終の固定タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`のみ変更。2章「責務の持ち主」の「キャンバスの上のカーソルの場面…」の行の前に、`ModeSwapRules.js`を持ち主とする1行（今働くツールの決め方と`Ctrl`のスナップを止めるかの決め方。今の値は`getEffectiveMode()`、元のツールは`getMode()`）を足した。1章・3章は変更なし。
    *   開発資料への影響：このタスクで反映済み。

### テストプレイ
*   2026-12-16、発注者がテストプレイを行い、OKの回答（テストプレイ後の修正なし）。

## 5. 懸念事項・要確認ポイント
*   **【関係する範囲】の外で読んだもの**：`js/core/DragTracker.js`（mouseup・blurの順とclickの抑止の確認）、`js/edit/PathVertexEditor.js`の一部（点を入れる・切り替える口が操作モードを読まないかの確認）、`js/core/AltKeyGuard.js`（`Ctrl`＋`Alt`の扱いの確認）、`js/edit/EndpointSnapper.js`・`SnapshotAdapter.js`・`js/core/SelectionKeepRules.js`の一部。どれも変更しない。
*   **読むだけの見込みから外れるもの**：`PointerRefreshScheduler.js`は、判定し直しが変えるものが増えて今のJSDocの理由の説明が合わなくなるため、JSDocだけ直す（タスク4）。コードは変えない。
*   **`VectorModel`の公開メソッドの形**は変えない。今ある`clearSelectedVertices`だけを使う。
*   **カーソルがキャンバスの外へ出たとき**：REQの「出たら元に戻る」と「入れ替えが終わった時に点の選択を外す」を合わせると、元のツールが選択で`Ctrl`を押したまま点を選び、ボタンを押さずにキャンバスの外へ出ると、その時点で点の選択が外れる（戻っても外れたまま）。
*   **待機中のパン**：`Ctrl`を押したまま`Space`・中ボタンでパンしている間は、`Ctrl`を離しても表示はパンが終わるまで変わらない（ドラッグ中は判定し直さない今の作りのまま）。パンの間のステータスバーの座標は、選択・頂点の選択では待機中と同じく丸めたまま。
*   **自動テストで確かめられない範囲**：`InputTracker`・`main.js`・`DisplayWiring`（イベントの順・表示の切り替わり・配線）。REQの「テストプレイで確かめること」の1〜12で確かめる。加えて次も見てほしい：
    *   `Ctrl`＋クリックで点を選んだ直後に、点の選択が消えない（`Ctrl`を押している間）。
    *   キャンバスの外で離す・`Esc`で拡大縮小を中断する・選んでいない図形の上を押したまま`Ctrl`を離す、のどの後も、ボタンを離せば表示が元のツールに戻る。
    *   `Shift`＋クリックで、画面の文字が青く選ばれない。
    *   `Ctrl`＋`Alt`の操作の後、ブラウザのメニューへフォーカスが移らない（`AltKeyGuard`は`Ctrl`と同時の`Alt`を止めないため）。
*   **タスク2の補足**：`handleMouseMove`の「このホバー・カーソルの形はCtrlで変えない」・`handleMouseDown`の「Alt・Ctrlは見ない（複製）」は足す・外すではないため残した（タスク4・5で直す）。`readPointerModifiers`の`ctrl`は入れ替え用に残している。
*   **タスク5の補足**：(1) `ModeSwapRules`の関数名と同名の公開メソッド`isReadoutSnapSuppressed`を`InputTracker`に置いたが、メソッド内の呼び出しはimportの関数を指す（メソッドはスコープに入らない）ので衝突しない。(2) `#applyLeftDragUpdate`の`@param event`の説明（1行）は、`Ctrl`の有無の使い道の記述のままにした。(3) `handleWheel`の追従し直しは`#isSwapCtrlHeld`を更新しない（ピンチの`ctrlKey`は押下中の値のまま）。(4) 目視：選択で`Ctrl`を押したまま点をドラッグ・ヒゲ・外枠を引くとスナップ・吸い付きが効き、持ち替えに使った`Ctrl`をドラッグの途中で離して押し直すと`#isSwapCtrlHeld`は偽のままなので、押し直した`Ctrl`の間はスナップ・吸い付きが止まる（離している間は効く）／ステータスバーの座標も、`Ctrl`を押したままのドラッグでは丸まり、押し直した間は丸めない。
*   **タスク4の補足**：(1) `handleMouseDown`のパンの枝（Space・パンのモードの左押下）では`#pressMode = null`にした（計画書に無い1行）。パンの押下は今働くツールを決めないので、前の押下の控えが残ると続くclickの`#resumePressMode`が古いツールへ合わせ直すため。(2) `handleMouseMove`の`buttons`の判定は、数値でないとき（テスト用の疑似イベントなど）は見ない。(3) `#isSwapCtrlHeld`・`observeModifiers`・`isReadoutSnapSuppressed`・`#isDragSnapSuppressed`はタスク5。このタスクの間は、入れ替えで始めたドラッグの`Ctrl`もスナップを止める（今のまま）。(4) 目視：`Ctrl`を押しただけで点・ヒゲ・外枠の表示が切り替わるか、`Ctrl`＋クリックで点を選んだ直後に点の選択が消えないか、`Ctrl`を離すと元の表示へ戻るか。
*   **通しの監査のメモ（動作に影響なし・未修正）**：(1) `GroupSelectionRules.js`の13行目「その図形を 足す・外すの修飾キーなしで」に余分な半角空白がある。(2) `VertexHandleRules`・`BezierHandleRules`・`ScaleHandleRules`の`collect…`の`@param mode`は「操作モード」のままだが、渡る値は今働くツール（`getEffectiveMode()`）。
