# RES: 作業計画・作業レポート (Interrupt) : パスを描くときの点の表示（描いている間と描き終えた後に点を出し、吸い付く先の点に色を付ける）
* 参照元REQ: `./_log/req/261210_2009_REQ_Interrupt_Path_Drawing_Anchor_Display.md`

## 1. 作業目的
ペン・曲線ツールで線を描いている間、打った点（アンカー）は画面に出ず、描き終えると何も選ばれていない状態に戻る（作成モードでは選択集合がいつも空のため）。また、つながらない吸い付き（ほかの図形の頂点に合わせるだけ）の印は中が白の四角で、選ばれていない点の四角と見分けにくい。
本作業では次を行う。
*   描いている間：作成途中の線の打った点（付いてくる線の先を除く）と、端点から描き足しているときの元の線の点を、選ばれていない頂点のハンドルと同じ白の四角で出す。
*   描き終えた後：終えた結果のパス（つながった・描き足したときは結果の1本）を選んだ状態にし、ペン・曲線ツールのまま点だけを白の四角で出す（外枠は出さない）。選んでいる間のオプションバー・一覧・`Delete`・`Esc` は選択ツールで選んでいるときと同じにする。
*   持ち替えたとき：ペン・曲線ツールから、頂点の選択・点のツール・選択ツール・スポイト・ペン↔曲線ツールへは選んだまま、それ以外のツールへは選択を外す。頂点の選択・点のツールからペン・曲線ツールへ持ち替えたとき（`P` の仲間の順で点のツールから一回りしてペンへ戻るときを含む）は今のまま選択を外す（発注者の決定）。
*   吸い付く先の印：つながる吸い付きは青（`#4a90e2`）の塗りつぶし・同じ青の枠、つながらない吸い付きは同じ青の太い枠（目安3px）で中に白い点が残る形にする。
*   変えないこと：四角・円・弧の描き終えの選択（何も選ばない）、吸い付き・つながる・閉じるの判定、打つ点の位置、ペンの押したまま引く操作のヒゲ、ペン＋`Alt` の点の切り替え（描いたパスを選んでいても、当たりの分類は選んでいないときと同じに扱う）、描き込む先、取り消し/やり直しの積み方と後の選択、作業データの形式・書き出し・PNG出力。

## 2. アーキテクチャ設計
### 要件1: 描いている間に点を出す
*   **出す点の見分け（`shapes/PathJoinRules`）**：作成途中の線の最後の頂点は付いてくる線の先（`getDrawnTip`）で、打った点ではない。「打った点の頂点のハンドル名の一覧」を返す関数 `listDrawnPointHandleNames(drawn)` を `PathJoinRules` に足す。
    *   中身：`isDrawnLineShape(drawn)` が偽なら `[]`。真なら `drawn.getVertexHandleNames()` の末尾（付いてくる線の先）を除いた並び（頂点が2つ未満なら `[]`）。頂点のハンドル名の並びは頂点の番号の昇順（図形の共通メソッド契約）で、末尾が付いてくる線の先になる（作成途中の線の約束 `toJSON().points` の末尾＝付いてくる線の先と同じ）。
    *   「打った点・付いてくる線の先」の見分けをここ1か所に置き、ほかに書かない（REQ の決定）。位置は呼び出し側が図形の `getHandlePosition` で求める。
*   **描き足す元の線と打った点の受け渡し（`edit/EndpointSnapper`）**：補助に照会 `getDrawnLineAnchorSource(startSnap)` を足す。
    *   戻り値 `{ sourceShapeId, placedHandleNames }`。`sourceShapeId` は、`#toUsableSnap(startSnap)` が `null`・`undefined` でも始点への吸い付き（`isDrawnStartSnap`）でもないとき（描き始めが端点＝描き足し）だけその `shapeId`、それ以外（吸い付くだけ・吸い付きなし）は `null`。`placedHandleNames` は作成途中の図形があれば `listDrawnPointHandleNames(作成途中の図形)`、無ければ `[]`。モデル・記録先を変えない。
    *   描き足しかの見分けは今の `findDrawnLinePointSnap` の「除く図形」と同じ条件（`#toUsableSnap`・`isDrawnStartSnap`）で、`EndpointSnapper` の中にある。
*   **位置の一覧の組み立て（`core/VertexHandleRules`）**：`collectDrawnLineHandles(shapes, draft, sourceShapeId, placedHandleNames)` を足す。
    *   戻り値は `vertexHandles` と同じ形 `Array<{shapeId: (string|null), handles: Array<{x, y, selected}>}>`。描き足す元の線（`shapes` の中で `id` が `sourceShapeId` の図形。無ければ飛ばす）の `getVertexHandleNames()` の全部の点を先に、作成途中の線（`draft`。`null` なら飛ばす）の `placedHandleNames` の点を後に（`shapeId: null`）並べる。位置は `getHandlePosition(name)`（`null` は飛ばす）、`selected` はすべて `false`。ハンドルが0個の項目は含めない。
    *   `collectVertexHandles` と同じ「名前の並び → 位置 → 表示の1項目」の組み立ては、非公開の補助関数に切り出して両方から使ってよい（`collectVertexHandles` の結果は変えない）。
*   **照会の入口（`core/InputTracker`）**：公開の照会 `getDrawnLineAnchorView()` を足す（`getDrawnLineHandleView` と同じ形の読み取り専用の照会。呼び出し元は `main.js` の `renderCurrentState` だけ）。線を引いている途中（`#isDrawingLine()`）でなければ `[]`。そうなら補助の `getDrawnLineAnchorSource(#drawStartSnap)` の結果を `collectDrawnLineHandles(model.getEditableShapes(), model.getDraftShape(), …)` へ渡した結果を返す。`InputTracker` は打った点の並び・描き足しかを判定しない（補助と規則へ渡すだけ）。
    *   照会を `InputTracker` に置くのは、描き始めの吸い付き `#drawStartSnap` を持つのが `InputTracker` だからである（層の地図の向き：`InputTracker`（core の処理）→ `VertexHandleRules`（core の規則）、補助は注入。`core/` から `edit/`・`shapes/` を import しない）。
*   **描画（`core/CanvasManager`）**：`render` に引数 `draftVertexHandles`（形は `vertexHandles` と同じ。`shapeId` は読まない）を足し、(3)作成中の図形の後・(3-2)吸い付きの表示の前に「(3-1)線を引いている途中の点」として、今の `#drawVertexHandles` で描く（選ばれていない頂点のハンドルと同じ白の四角・青の枠）。
    *   作成中の図形の後に描くのは、作成途中の線の線が点の四角の上に重ならないようにするため（頂点の選択で図形の線の上に四角が出るのと同じ見た目）、また描き足す元の線の端点の四角が作成途中の線の下に隠れないようにするため。吸い付きの印はその上（要件4）。
*   **描き足し中の元の線の点は表示だけ**：選択集合に入れない（REQ の決定）。描いている途中の選択集合は空のまま（下の要件2の「描き始めで選択を外す」）。
*   **ヒゲ**：ペンで押したまま引いている間のヒゲ（`getDrawnLineHandleView`）は今のまま。押したまま引いている間は、押した所（打った点）に四角が出て、ヒゲの先（付いてくる線の先）には出ない（`applyDrawnLinePress` の今の組み立てのまま）。
*   **`main.js`**：`renderCurrentState` で `draftVertexHandles: inputTracker.getDrawnLineAnchorView()` を渡すだけ（判定・計算を書かない）。

### 要件2: 描き終えた後もパスを選んだままにする
*   **終えた結果を選ぶ（`edit/EndpointSnapper`）**：線を終える2つの共通の手順の末尾で、記録の確定（`editRecorder.commitEdit()`）の後に、結果の図形だけを `model.setSelection([id], { keepsCollapsed: true })` で選ぶ。
    *   `#commitDrawnShape(shape)`（吸い付きなしで終える・始点で閉じる）：`commitDraft` の後の `shape.id`（`commitDraft` が採番して同じインスタンスに代入する。`replaceDraft` は渡したインスタンスをそのまま作成途中の図形にする）を選ぶ。
    *   `#reflectDrawnJoin(…)`（つながる・描き足す・描き足して終える）：`replaceShape` の戻り値の id を選ぶ（計画が `null` のときは何も選ばない）。
    *   記録の確定の後に選ぶ理由：履歴のスナップショットは選択集合を含み、後の状態は `commitEdit()` の時点で取られる（`HistoryManager` の typedef `Snapshot`）。確定の後に選べば、描き終えの記録（1件）の中身は今と変わらない（REQ の制約）。
    *   `setSelection` を使う理由：描き込む先は、選択が1つ以上なら選んでいる一番上のまとまりの行の上（`InsertTargetRules.resolveNextInsertTarget` の手順1）になる。`commitDraft` も `replaceShape`（`select: false` で選択が空のとき）も描き込む先を結果の図形の行の上にするので、選んでも描き込む先は今と同じ場所のままになる（`setSelectionByUser([])` のような描き込む先を無しにする入口は使わない）。`keepsCollapsed: true` は、確定した図形が閉じたフォルダの中に入ってもフォルダを開かない今のふるまい（`commitDraft` の JSDoc）を保つため。
    *   四角・円・弧は `InputTracker.handleClick` が `model.commitDraft` を直接呼ぶ経路で、この2つの手順を通らないため、今どおり何も選ばない（直線の図形の枝も触らない）。
*   **何も残らなかったとき**：点を全部消した（`removeDrawnLinePoint` → `cancelDraft`）・始点だけで終えた（`finishDrawnLine` の `finished === null` → `cancelDraft`）・押したまま引く操作の中断（`InputTracker.#onPenPressCancel` → `cancelDraft`）は、上の2つの手順を通らないので何も選ばない。描き始めで選択を外している（下）ので、描き足しの元の線も選ばれていない。
*   **描き始めで前の選択を外す（`core/InputTracker`）**：`#beginDrawing` の先頭で、選択（図形の選択か選んでいるフォルダ）があれば `model.clearSelection()`（描き込む先は残る）。クリックの描き始めとペンの押したまま引く操作の描き始め（`#onPenPressStart`）の両方がここを通る。四角・円・弧の描き始めでも同じ（その時は選択が空なので何もしない）。
    *   これで「描いている途中の選択集合は空」「描き終える時点の選択集合は空」が保たれ、`VectorModel.replaceShape` の「`select` が偽で置き換えた後の選択集合が空なら描き込む先は結果の図形の上」の見分けも今のまま働く。
*   **点の表示（`core/VertexHandleRules`）**：`collectVertexHandles` の操作モードの条件を「頂点の選択（`VERTEX`）または図形作成（`CREATE`）」に広げる。作成モードで選択集合が空でないのはペン・曲線ツールの間だけ（要件3で `InputTracker` が保つ）で、作成モードでは頂点の選択は空（`selected` はすべて偽）。外枠（`collectScaleFrame`）は選択モードだけ、ヒゲ（`collectBezierHandles`）は頂点の選択のモードだけのまま（変えない）なので、ペン・曲線ツールでは点だけが出る。
*   **`Esc`（`core/InputTracker.cancelDraftOrClearSelection`）**：(2) 描いている途中は今どおり開いたまま終える（結果は `EndpointSnapper` が選ぶ）。(4) の後に「(4-2) 図形作成モード かつ IDLE 状態 かつ 選択（図形の選択か選んでいるフォルダ）があれば `model.clearSelection()` で外して `true`」を足す。描き込む先を変えない入口を使う（`setSelectionByUser([])` は描き込む先を無しにするため使わない）。選択が無ければ今どおり `false`（`preventDefault` しない）。
*   **`Delete`・`Backspace`（`core/InputTracker.canDeleteSelection`）**：受理の操作モードに図形作成モードを足す（「選択モード・グラデーションのモード・図形作成モード かつ IDLE 状態 かつ ドラッグ中でない かつ 消えるものが1つ以上」）。削除の振り分け（`VertexEditRules.resolveDeleteRoute`）は作成モードで今どおり `ITEMS`（図形の削除）。四角・円・弧の間は選択が空なので消えるものが無く、今と変わらない。線を引いている途中の `Backspace`・`Delete` は今どおり最後の点を消す（`deleteLastLinePointOrSelection` の順は変えない）。
*   **矢印キー**：`NudgeTargetRules.resolveNudgeTarget` は作成モードで `null` のまま（変えない。REQ の決定）。
*   **オプションバー**：`ShapeStyleEditor` は操作モードを見ず、選択中で変えられる図形に効く（読むだけで確認済み）。描いたパスを選べば、表示・反映・直前に使った値への効き方は選択ツールと同じになる（コードは変えない）。
*   **一覧**：`ItemListWiring.sync` は `model.isSelected` で選ばれた行を出す（操作モードを見ない）ので、描いたパスの行が選ばれた表示になる（コードは変えない）。行のクリックは要件3の下の「一覧の行のクリック」を参照。
*   **取り消し・やり直し**：`shouldRestoreSelection` は変えない（作成モードでは取り消し・やり直しの後に何も選ばない）。

### 要件3: 選んだまま続けて描く・持ち替える
*   **続けて描く**：選んだままペンで押すと、`#beginDrawing` が前の選択を外して描き始める（端点なら今どおり描き足し、それ以外は新しい線。判定は変えない）。描き足し中は要件1の表示で元の線の点も出る。
*   **持ち替えの規則（新しい規則のファイル `core/SelectionKeepRules.js`）**：ツールを持ち替えたとき選択集合を保つかを、状態を持たない関数で決める（`InputTracker` は判定を持たず、結果に従って外す・保つだけ）。
    *   `keepsSelectionOnModeChange({ fromMode, fromDrawnLineTool, toMode })`：上から順に
        1.  `fromMode` が `CREATE` かつ `fromDrawnLineTool` が真（ペン・曲線ツール）かつ `toMode` が `SELECT`・`VERTEX`・`CREATE` のどれか → `true`（選択ツール・スポイト（選択モード）・頂点の選択・点のツール（頂点の選択のモード）・作成モードへ。作成モードの中の種類は続く `setShapeType` が決める）
        2.  それ以外 → `false`（今のまま外す。パン・グラデーション・下絵へ、選択モード・頂点の選択のモード・グラデーションのモードからの切り替えなど）
    *   頂点の選択のモード（頂点の選択（`A`）・点のツール）から作成モードへの切り替えは行2で `false`（今のまま外す。発注者の決定。5章の「持ち替え（決着）」）。このため `P` の仲間の順では、ペン → 曲線ツール → 点のツールまでは選んだまま（行1と `keepsSelectionOnShapeTypeChange`）で、点のツールから一回りしてペンへ戻るときに外れる。
    *   `keepsSelectionOnShapeTypeChange(toDrawnLineTool)`：`toDrawnLineTool === true` のときだけ `true`（ペン↔曲線ツールは保ち、四角・円・弧などへは外す）。
    *   ペン・曲線ツールかの見分けは、`PathJoinRules` のツールの種類の表が持ち主（開発資料2章）。規則の関数は真偽値を受け取るだけで図形種別を見ない。`InputTracker` は補助の新しい照会 `isDrawnLineTool(tool)`（`EndpointSnapper` が `PathJoinRules.isDrawnLineTool` を呼ぶ）で求めて渡す（`core/` は `shapes/PathJoinRules` を import できない）。
    *   `import` は `./InputModes.js` の `OperationMode` だけ（規則が `InputModes` の値を import する向き。開発資料1章の範囲内）。
*   **`InputTracker.setMode`**：切り替える前の操作モード・図形種別から `keepsSelectionOnModeChange` を求め、真なら選択集合を保つ（頂点の選択があれば `model.clearSelectedVertices()` で空にする。保つのはペン・曲線ツールからの切り替えだけで、作成モードでは頂点の選択は空のはずだが、保つ選択に頂点の選択を持ち込まないための守り。頂点の選択・点のツールへ移ったときは点をどれも選んでいない状態で始まる）。偽なら今どおり `model.clearSelection()`。進行中操作の中断・`#anchorTool` の初期化・ホバーの解除・カーソルの再評価は今のまま。
    *   `main.js` のツールの切り替えの経路は、先に `finishLineDrawing()` で描いた分を終える（`EndpointSnapper` が結果を選ぶ）ので、描いている途中に `V`・`A`・点のツール・スポイトを押しても、終えた線を選んだまま持ち替わる。
    *   `ensureSelectMode` の経路（全選択・貼り付け・同じ位置に貼り付け・選択の反転・スポイト）・`prepareSwitch`・`prepareInsert` も `setMode(SELECT)` を通るので、ペン・曲線ツールで選んでいるときは選択が保たれる（5章の「操作モードを見ない操作が描いたパスに効く（方針）」）。
*   **`InputTracker.setShapeType`**：今の処理の後、`keepsSelectionOnShapeTypeChange(isDrawnLineTool(type))` が偽で選択（図形の選択か選んでいるフォルダ）があれば `model.clearSelection()`。
*   **一覧の行のクリック（`wiring/ItemListWiring`）**：描くツールでは行のクリックは描き込む先の指定（`model.setInsertTarget`）だが、選択が1つ以上あると描き込む先は選んでいるまとまりで決まり（`InsertTargetRules`）、行のクリックが効かなくなる。今と同じく行のクリックで描き込む先を指定できるよう、`canSetTarget` の枝で `model.setInsertTarget(id)` の前に `model.clearSelection()` を呼ぶ（判定は足さない。選択が空なら選択は変わらない）。REQ の「描き込む先は今と変えない」に合わせた方針（5章の「一覧の行のクリック（方針）」）。

### 要件4: 吸い付く先の点の印
*   `CanvasManager` の定数と `#drawSnapIndicator` だけを変える（出る場面・出る位置・一辺・`snapPointVertex` の受け渡しは変えない）。
    *   `SNAP_INDICATOR_SIZE`：8 のまま（一辺は今と同じ）。
    *   `SNAP_INDICATOR_FILL_COLOR`：`#4a90e2` のまま（つながる吸い付きの塗り）。
    *   `SNAP_INDICATOR_STROKE_COLOR`：`#1f4e8c` → `#4a90e2`（頂点のハンドルの枠と同じ青。両方の印の枠）。
    *   `SNAP_INDICATOR_LINE_WIDTH`：1.5 のまま（つながる吸い付きの枠）。
    *   新しい定数 `SNAP_INDICATOR_VERTEX_LINE_WIDTH = 3`（つながらない吸い付きの枠の太さ。画面上のpx。目安でテストプレイで変えてよいことを JSDoc に書く）。
    *   `SNAP_INDICATOR_VERTEX_FILL_COLOR`：`#ffffff` のまま。JSDoc の「枠の色（#1f4e8c）は結合する吸い付きと同じで、大きさ・形は選ばれていない頂点のハンドルと同じ」「見分けにくい」の記述を今の形（同じ青の太い枠で、中に白い点が残る）に直す。
    *   `#drawSnapIndicator`：線幅を `vertex` なら `SNAP_INDICATOR_VERTEX_LINE_WIDTH / scale`、そうでなければ `SNAP_INDICATOR_LINE_WIDTH / scale` にする。塗り・枠の色の選び方は定数のまま。四角の一辺 `SNAP_INDICATOR_SIZE / scale` の位置・大きさは変えない（枠は四角の辺の上に描くので、太い枠の外側は四角の一辺より 1.5px ずつ外へ出る。中の白は一辺から枠の太さを引いた大きさ（約5px）。見え方はテストプレイで確かめる。5章の「吸い付くだけの印の太さ（テストプレイで確かめる）」）。
*   描画順は今のまま（作成中の図形の後・選択矩形の前）。要件1の (3-1) の点の四角の後に描くので、吸い付く先が打った点・描き足す元の線の点でも、点の四角の上に重なる（点に色が付いて見える）。頂点の選択で点を引くときも同じ定数・描き方を通る。

### 要件5: 変えないこと（確認）と「作成モードでは選択集合が空」の洗い出し
*   変えない：吸い付き・つながる・閉じるの判定（`DrawnLinePressRules`・`clickDrawnLine` の判定の表）、`EndpointSnapRules`・`VertexSnapRules`、打つ点の位置（スナップ・`Shift`）、`resolvePenHandles`、ペン＋`Alt`（`resolvePenPressAction`）、`PressActionRules`、`HistoryManager`・`DocumentSerializer`・`SnapshotAdapter`、図形クラス、`shouldRestoreSelection`、描き込む先の決まり方（`InsertTargetRules`）。`VectorModel` の公開メソッドの形は変えない（JSDoc の前提の記述だけ直す）。
*   **ペン＋`Alt`（点の切り替え）のふるまいを変えないための対処（`core/InputTracker`）**：ペン＋`Alt` の入口（`handleMouseDown` の (5-1)。`acceptsDrawnLinePress` が真＝ペンだけが通り、曲線ツールはこの入口を通らない）は、押下点の当たりを `#classifyAnchorToolPoint` → `PointHitRules.classifyAnchorToolPointHit` で分類し、その規則は選んでいる図形の頂点・輪郭を先に探す（`js/core/PointHitRules.js:142`。`InputTracker` は `(id) => this.model.isSelected(id)` を渡している）。今は作成モードの選択集合がいつも空なので、選択を見ない分類と同じ結果になっている。本作業で描いたパスを選んだままペンに残るため、そのままでは、選んだパスの点が手前の選んでいない図形の点より先に当たるようになり、ふるまいが変わる。
    *   対処：`#classifyAnchorToolPoint(point, treatsAsUnselected = false)` と引数を1つ足し、真のときは選択中かの照会に `() => false`（何も選んでいない）を渡す。ペン＋`Alt` の入口（`handleMouseDown` の `resolvePenPressAction` へ渡す当たり）だけ `true` で呼ぶ。点のツールの入口（頂点の選択のモード）は今のまま選んでいる図形を先にする。
    *   根拠：規則 `classifyAnchorToolPointHit` は変えず（当たり分類の正本は `PointHitRules` のまま。判定を二重にしない）、`InputTracker` は渡す照会を選ぶだけ（判定を持たない）。`() => false` を渡した結果は、今の作成モード（選択集合が空）で得ている結果と同じになるので、ペン＋`Alt` の当たり・切り替える点・`selects: false`（図形も点も選ばない）は今と変わらない（要件5「ペン＋`Alt` の点の切り替えのふるまいは変わらない」）。選んでいないときの分類は `test/core/PointHitRules.anchorTool.test.js` の今のテスト（選んでいない図形の点にも当たる・選んでいない図形どうしでは手前が先 など）で確かめられているので、規則のテストは足さない。`InputTracker` にはテストを置かない決まりのため、入口の渡し方はテストプレイで確かめる（5章）。タスク7で行う。
*   **洗い出しの結果**（「作成モード（選択モード・頂点の選択モード以外）では選択集合が空」を前提にしている所と扱い）：
    | 所 | 前提の使い方 | 本作業での扱い |
    |---|---|---|
    | `VectorModel.replaceShape` の JSDoc（`select` の前提・描き込む先の見分けの理由・「作成モードでは空のまま」） | `select: false` の描き足しは作成モードで選択集合が必ず空 | ふるまいは変わらない（描き始めで外すので終える時点は空）。JSDoc を今の形に直す（タスク9） |
    | `VectorModel.addShapesWithNewIds` の JSDoc の前提 | 選択集合は選択モード・頂点の選択モード以外では常に空 | JSDoc を直す（タスク9） |
    | `EndpointSnapper` の `#reflectDrawnJoin`・`commitDrawnLine` の `select: false` の説明 | 作成モードは選択集合が空 | 確定の後に結果を選ぶ形にする（タスク5） |
    | `InputTracker.setMode`（無条件クリア）・`setShapeType`（選択に触れない）・`cancelDraftOrClearSelection`（作成モードは何もしない）・`canDeleteSelection`（選択モード・グラデーションだけ） | 作成モードの選択は空 | 要件2・3のとおり変える（タスク6・7） |
    | `main.js` の `SnapshotAdapter` の `shouldRestoreSelection` | 作成モードでは復元しない | 変えない（REQ の決定）。コメント「それ以外のモードでは選択集合は空のまま」は取り消し・やり直しの直後の話として正しいので直さない |
    | `main.js` の `ensureSelectMode` の JSDoc（`applyMode` の経路＝選択の全解除）・選択の反転のコメント（選択は空になるため結果は全選択） | 選択モードへの切り替えで選択が空になる | ペン・曲線ツールで選んでいるときは保たれるので、コメントを直す（タスク8） |
    | `ShapeStyleEditor`（オプションバー） | 操作モードを見ない | 変えない。描いたパスに効く（要件2のとおり） |
    | `ItemListWiring`（一覧の表示・行のクリック） | 描くツールでは選択が空 | 表示は変えない。行のクリックは要件3のとおり選択を外してから描き込む先を指定する（タスク8） |
    | `VertexEditRules.resolveDeleteRoute` の JSDoc（切り取りの削除は選択モードだけ受理） | `canDeleteSelection` の受理のモード | 振り分けは変えない。JSDoc を直す（タスク9） |
    | `NudgeTargetRules.resolveNudgeTarget` | 作成モードは `null` | 変えない（矢印キーは効かないまま） |
    | `GroupCommandRules.canEditGroups`（`GroupEditor` のまとめる・解除） | 作成モードは不可 | 変えない |
    | `ClipboardController`（コピー・複製は操作モードを見ない。切り取りは `canDeleteSelection`） | 作成モードは選択が空なので何もしない | ペン・曲線ツールで選んでいるとき、コピー・切り取り・複製が描いたパスに効くようになる。コードは変えない（5章の「操作モードを見ない操作が描いたパスに効く（方針）」） |
    | `PathJoiner`（`J`）・`ShapeOrderEditor`（重なり順のキー）・`ShapeAlignEditor`・`ShapeInserter`（複製）の前提のコメント | 選択モード以外では選択集合が空 | `J`・重なり順のキー・`Ctrl`+`D` は操作モードを見ないので、描いたパスに効くようになる。コードは変えず、前提のコメントを今の形に直す（タスク9。5章の「操作モードを見ない操作が描いたパスに効く（方針）」） |
    | `StyleEyedropper` の前提のコメント（`js/edit/StyleEyedropper.js:30-31`「`InputTracker.setMode` は無条件にクリアする」「選択を保ったまま別の操作モードにすると、不変条件『選択集合は選択モード・頂点の選択モード以外では空』が崩れる」） | `setMode` が選択集合を無条件に空にし、選択モード・頂点の選択モード以外では選択集合が空 | コードは変えない。`setMode` はペン・曲線ツールから選択モード・頂点の選択のモード・作成モードへの持ち替えで選択を保つこと、作成モードでもペン・曲線ツールで描いたパスを選んでいるときは選択集合が空でないことの形にコメントを直す（タスク9） |
    | `KeyboardShortcuts` の typedef の `invertSelection` の説明（`js/core/KeyboardShortcuts.js:89-90`「選択モード以外では選択モードへ切り替えた後（選択が空になるため結果は全選択）」） | 選択モードへの切り替えで選択が空になる | コードは変えない。`main.js` の選択の反転のコメント（タスク8）とそろえ、ペン・曲線ツールで描いたパスを選んでいるときはその反転になり、ほかのモードからは選択が空になって全選択になる形に直す（タスク9） |
    | `PressActionRules.resolvePenPressAction` の JSDoc（`js/core/PressActionRules.js:190`「作成モードは選択集合がいつも空という決まりで、図形も点も選ばない」） | 作成モードの選択集合は空 | 判定は変えない（`selects: false` のまま）。図形も点も選ばない理由を、選択集合が空という前提に頼らない形（ペン＋`Alt` の入口は点を切り替えるだけで選択を変えない。当たりは `InputTracker` が選んでいないとみなして分類する）に直す（タスク9） |
    | `collectScaleFrame`（選択モードだけ）・`collectBezierHandles`（頂点の選択のモードだけ） | — | 変えない（ペン・曲線ツールでは外枠・ヒゲは出ない） |

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/core/` - 横断的な処理（`InputTracker`）・描画（`CanvasManager`）・状態を持たない規則（`VertexHandleRules`、新規 `SelectionKeepRules`、`VertexEditRules`・`PressActionRules`（コメントだけ））・状態管理（`VectorModel`（コメントだけ））・キーボードの割り当て（`KeyboardShortcuts`（typedef のコメントだけ））
    *   `./js/shapes/` - 図形をまたぐ規則 `PathJoinRules`（関数1つを足す）
    *   `./js/edit/` - 線を引く手順 `EndpointSnapper`、前提のコメントだけ `PathJoiner`・`ShapeOrderEditor`・`ShapeAlignEditor`・`ShapeInserter`・`StyleEyedropper`
    *   `./js/wiring/` - `ItemListWiring`（行のクリックの1行）
    *   `./js/main.js` - 入口スクリプト（描画の引数1つとコメント）
    *   `./test/core/`・`./test/shapes/`・`./test/edit/` - 上の規則と手順のテスト
*   **関連する論理クラス**: `InputTracker`（持ち替え・描き始め・`Esc`・削除の受理・点の照会・ペン＋`Alt` の当たりの渡し方）、`CanvasManager`（描くだけ）、`VertexHandleRules`（点の表示の一覧）、`SelectionKeepRules`（新規。持ち替えで選択を保つか）、`PathJoinRules`（打った点の見分け）、`EndpointSnapper`（終えた結果を選ぶ・描き足しの元の線の照会・ツールの種類の照会）、`VectorModel`（`setSelection`・`clearSelection`・`clearSelectedVertices` を呼ぶだけ）、`InsertTargetRules`（読むだけ）、`ShapeStyleEditor`・`SnapshotAdapter`・`HistoryManager`・`NudgeTargetRules`・`GroupCommandRules`・`ClipboardController`・`PointHitRules`（読むだけ）、`StyleEyedropper`・`KeyboardShortcuts`・`PressActionRules`（前提のコメントだけ）。

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**
    *   `core/`：横断的な処理（入力→状態→描画の複数層にまたがるもの）・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・DOMの購読を含む小さな部品。
    *   `shapes/`：図形種別ごとのデータ保持・描画・当たり判定・図形データとの相互変換。図形クラス／図形クラスなどが使う共通の関数／図形をまたぐ規則（shapes/ の外から使う）の3種類を置く。
    *   `edit/`：io/・core/ の機能を組み合わせて図形一式を扱う手順。DOM・図形種別の分岐・図形固有のプロパティ名・図形のid形式・操作モードを知らず、InputTracker に依存しない。状態を持つ依存（VectorModel・HistoryManager など）と操作モードに依存する判定・処理は注入で受け取る。
    *   `wiring/`：DOMの取得・購読の登録・同期の配線。判定・計算の規則は持たず、core/ の規則と部品・palette/ のUI部品・edit/ の照会…へ渡すだけ。
    *   import してよい向き（表）：`js/main.js -> js/edit/ js/io/ js/core/ js/palette/ js/wiring/`、`js/edit/ -> js/shapes/  出元だけ: PathJoiner EndpointSnapper PathVertexEditor PathSplitEditor PathConvertEditor`、`js/core/ -> js/core/`、`js/core/ -> js/shapes/` は `ShapeFactory`・`RotationRules` の行だけ、`test/ -> js/ node:`。
    *   判断の要る向き：「`core/` 内の import の向きは次だけ。処理・レンダラー・小さな部品・状態を持つクラスが状態を持たない規則の関数を import する向き／…／規則の関数が別の規則の関数を import する向き／…／`InputModes` を import する向き」。「フォルダ・一覧の規則以外の規則が import するのは、`InputModes` の値・`ShapeFactory` か、ほかの規則のファイルだけ」。
    *   → 本作業の新しい import：`InputTracker` → `SelectionKeepRules`・`VertexHandleRules`（`collectDrawnLineHandles`）、`SelectionKeepRules` → `InputModes`、`EndpointSnapper` → `PathJoinRules`（`isDrawnLineTool`・`listDrawnPointHandleNames`）。どれも表と文の範囲内。
*   **責務の持ち主（同2章）**
    *   続けて引く線のツールの種類（ペン・曲線のツール）の見分けと、曲線のツールの引っ張る点の求め直し → `js/shapes/PathJoinRules.js` のツールの種類の表だけ（`InputTracker`・`EndpointSnapper` は図形種別を不透明に渡すだけ）。→ ペン・曲線ツールかは `PathJoinRules.isDrawnLineTool` を補助経由で使い、`SelectionKeepRules` は真偽値だけを受け取る。
    *   履歴の積み方 → `js/core/HistoryManager.js` の `beginEdit`・`commitEdit` だけ。→ 触れない。`EndpointSnapper` の `beginEdit`／`commitEdit` の位置も変えない（選ぶのは `commitEdit` の後）。
    *   再描画・UI同期のきっかけ → `js/main.js` の `renderCurrentState` と各 `sync*` 関数・`applyMode`・`applyShapeType`・`applyAnchorTool` だけ。→ 新しい描画の引数は `renderCurrentState` で渡す。機能専用の再描画は足さない。
    *   `P` で切り替えるツールの仲間の順 → `js/core/ToolRules.js` の仲間の順の表だけ。→ 触れない（読むだけ）。
*   **ソースの引き方（同3章）**
    *   用語の使い分け：「結合する吸い付き：端点への吸い付き」「吸い付くだけ：ほかの図形の頂点への吸い付き（結合しない）。識別子は `Vertex`・`vertex` を含み…`UnitSnap` 系とは名前で区別する」「`snap` を含む識別子は…吸い付きを指す」。→ 新しい定数 `SNAP_INDICATOR_VERTEX_LINE_WIDTH` は吸い付くだけの印（`Vertex` を含む）。REQ の「つながる吸い付き／つながらない吸い付き」はソースの「結合する吸い付き／吸い付くだけ」と同じもので、ソースの呼び方を使う。
    *   自動テスト：`test/` の中は `js/` の構成に合わせる。命名は `<対象モジュール名>[.<観点>].test.js`。先頭行に単一責務の JSDoc（3行以内）、補助関数にも JSDoc。`node:test`・`node:assert/strict` だけ。対象は相対パスで import し、公開 API だけを通す。図形の `id` は公開プロパティへ文字列を直接代入。テストのためにソースを変えない。判定・規則を変えたらテストも直す。`js/core/InputTracker.js`・`js/core/CanvasManager.js`・`js/main.js`・`js/wiring/` にはテストを置かない（発注者のテストプレイで確かめる）。
*   **関連するファイルの先頭の責務定義（要約。原文は各ファイルの先頭）**
    *   `js/core/InputTracker.js`：ユーザー入力（図形作成・選択・…・パン・ズーム）の解釈と Model・ビュー変換への反映、状態依存の操作（一括削除・取消・全選択・進行中操作の中断・線を引いている途中の最後の点の削除と終える）の公開、編集操作の開始・確定の通知、カーソル形状の適用。クラスの JSDoc：打った点の並び・終える／閉じる／最後の点かの判定は持たない（点の並びは VectorModel の作成途中の図形だけが持つ）。吸い付きの照会と反映は注入された補助（EndpointSnapAssist）へ委ね、本クラスは呼ぶ場面の配線と吸い付きの表示の設定・消去のみ。
    *   `js/core/CanvasManager.js`：Canvas要素への純粋な描画処理（…吸い付きの表示・頂点のハンドル・曲線のヒゲ・選択全体の外枠…）のみ。描画変換・配色は引数から毎フレーム設定し、状態は保持しない。`render` の JSDoc：状態・図形種別…を判定せず、渡された位置を描くだけ。
    *   `js/core/VertexHandleRules.js`：頂点の選択モードで描く頂点のハンドルの一覧、ハンドル名が頂点のハンドルかの判定、範囲に入る頂点を集めること、選んでいる頂点の範囲を求めることを、図形の共通メソッドだけを使う状態を持たない関数として提供する。DOMに触れない。（本作業で「線を引いている途中に出す点の一覧」「作成モードの選択の点」を足すので、責務定義を3行以内で直す）
    *   `js/shapes/PathJoinRules.js`：線の結合の規則と、ペン・曲線のツールで続けて引く作成途中の線の点の並びの規則（ツールの種類の表で見分ける）と、…続けて引く線のツールの種類の値の定義を、状態を持たない関数と定数として提供する。表示倍率・ViewTransform・モデル・履歴・DOM・操作モードを知らない。
    *   `js/edit/EndpointSnapper.js`：吸い付きの照会と、吸い付いた端点での描き足し・結合・閉じる操作、ペン・曲線のツールで続けて引く線の付いてくる先を動かす・点を打つ・最後の点を消す・終える操作、ペンの押したまま引く押下の手順のモデルへの反映を、規則に従って行う手順。クラスの JSDoc：import は `EndpointSnapRules`・`PathJoinRules`・`VertexSnapRules`・`DrawnLinePressRules` のみ、`model` は列挙したメソッドだけを使う、操作モードの知識を持たない、通知の回数の一覧。
    *   `js/core/VectorModel.js`：アイテムの入れ子・選択集合・ホバー・作成中図形・選択矩形・吸い付きの表示の点・直前に使った値の状態管理（SSOT）と更新通知。描き込む先（保存しない）も保持。`setSelection`：描き込む先は結果の選択が1つ以上ならその一番上のまとまり、空になっても残る。`clearSelection`：描き込む先は残る。`setSelectionByUser`：結果が空なら描き込む先も無し。
    *   `js/main.js`：エントリポイントとして、インスタンス化・依存の注入・イベントバインドと、既存モジュールのAPIを決められた順に呼ぶ連携。判定ロジックは持たない。
    *   `js/wiring/ItemListWiring.js`：右端の図形の一覧の配線（購読・生成・注入と、規則の結果を model・パネル…へ渡す橋渡し）。判定・計算の規則は持たない。
    *   新規 `js/core/SelectionKeepRules.js`：ツールの持ち替え（操作モード・図形種別の切り替え）で選択集合を保つかを、状態を持たない関数として提供する。import は `InputModes` のみ。DOM・VectorModel・図形種別を知らない（ペン・曲線ツールかは真偽値で受け取る）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし。
    *   フォルダの追加は無い。新しいファイル `js/core/SelectionKeepRules.js` は `core/` の状態を持たない規則で、import は `InputModes` だけ（1章の表の `js/core/ -> js/core/` と「規則が import するのは `InputModes` の値・`ShapeFactory` か、ほかの規則のファイルだけ」の範囲内）。新しい import（`InputTracker` → `SelectionKeepRules`・`VertexHandleRules`、`EndpointSnapper` → `PathJoinRules`）も表と文の範囲内で、表も文も変わらない。
    *   責務の持ち主の追加・移動は無い（ペン・曲線ツールの見分けは今の持ち主 `PathJoinRules` を使う）。
    *   3章の用語は変えない（吸い付きの印の呼び方は「吸い付きの表示」のまま。REQ の「つながる・つながらない吸い付き」はソースの「結合する吸い付き・吸い付くだけ」と同じ）。
    *   このため、REQ の固定タスク（開発資料への反映）は不要とする。各タスクの実行時に影響が判明した場合はこの欄へ追記し、そのときは最終タスクを足す判断を発注者に仰ぐ（懸念事項に書く）。

## 3. タスクリスト
各タスクの終わりで、リポジトリのルートで `node --test` が全件合格（`fail 0`）し、`node tools/check-rules.js` が終了コード0になること（憲法1章）。各タスクの完了時に、そのタスクの詳細作業内容（4章）を記入し、該当タスクを `[x]` にする。コードを直したタスクでは、足した・直した関数・フィールド・定数・typedef・先頭の責務定義の JSDoc に漏れが無いことを確かめる。開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が出ると分かったときは、資料本体は直さず『開発資料の更新予定』欄に追記する。

*   [x] タスク1: `PathJoinRules` に打った点の頂点のハンドル名の一覧を足す（テストつき）
    *   **監査** : あり（新しい規則の関数。打った点と付いてくる線の先の見分けの置き場）
    *   **対象ファイル** :
        *   `./js/shapes/PathJoinRules.js` :（更新）
        *   `./test/shapes/PathJoinRules.drawnPoints.test.js` :（新規）
    *   **作業内容** :
        *   `listDrawnPointHandleNames(drawn)` を `getDrawnTip` の近く（`getLastDrawnPoint` の後など、作成途中の線の照会の並び）に足す。中身は2章の要件1のとおり（`isDrawnLineShape` が偽・頂点のハンドルが2つ未満なら `[]`、それ以外は `drawn.getVertexHandleNames()` の末尾を除いた新しい配列）。`drawn` を書き換えない。
        *   JSDoc：作成途中の線の約束（頂点の末尾は付いてくる線の先）により末尾を除くこと、頂点のハンドル名の並びは頂点の番号の昇順（図形の共通メソッド契約）であること、「打った点・付いてくる線の先」の見分けの唯一の箇所の1つであること（`getDrawnTip`・`getLastDrawnPoint` と同じ約束）、使う側（`EndpointSnapper.getDrawnLineAnchorSource`。位置は呼び出し側が図形の `getHandlePosition` で求める）、`@param`・`@returns`。
        *   テスト（新しいファイル。先頭行に単一責務の JSDoc）：
            *   ペンの描き始め（`createPenDraft`。頂点2つ）→ 始点の名前1つ（`['vertex-0']`）。
            *   点を2回打った線（`addDrawnPoint` を2回。頂点4つ）→ 先頭から3つの名前（末尾の付いてくる線の先を含まない）。
            *   曲線のツールの描き始め（`createDrawnCurve`）→ 始点の名前1つ。
            *   閉じたパス・四角（`Rect`）など続けて引く線の形でない図形 → `[]`。
            *   引数を書き換えない（呼ぶ前後で `toJSON()` が同じ）・毎回新しい配列。

*   [x] タスク2: `VertexHandleRules` に作成モードの点と線を引いている途中の点の一覧を足す（テストつき）
    *   **監査** : あり（表示の判定の条件の変更と新しい規則の関数）
    *   **対象ファイル** :
        *   `./js/core/VertexHandleRules.js` :（更新）
        *   `./test/core/VertexHandleRules.test.js` :（更新）
    *   **作業内容** :
        *   `collectVertexHandles`：操作モードの条件を `mode !== OperationMode.VERTEX && mode !== OperationMode.CREATE` なら空配列に直す。JSDoc に、作成モードで選択集合が空でないのはペン・曲線ツールの間だけ（`InputTracker` が持ち替えの規則 `SelectionKeepRules` で保つ）で、描き終えたパスの点を出すため、作成モードでは頂点の選択は空（`selected` はすべて偽）であることを書く。
        *   `collectDrawnLineHandles(shapes, draft, sourceShapeId, placedHandleNames)` を足す（2章の要件1のとおり。元の線を先・作成途中の線（`shapeId: null`）を後、`selected` はすべて偽、0個の項目は含めない、`sourceShapeId` が `null`・`undefined`・見つからないなら元の線は飛ばす、`draft` が `null`・`undefined` なら作成途中の線は飛ばす）。引数を書き換えない。JSDoc：何を出すか、打った点の見分けは `PathJoinRules.listDrawnPointHandleNames` が済ませた名前を受け取るだけであること、使う側（`InputTracker.getDrawnLineAnchorView` → `main.js` → `CanvasManager.render` の `draftVertexHandles`）、`@param`・`@returns`（戻り値の型の `shapeId` は `string|null`）。
        *   「名前の並び → 位置 → 表示の1項目」の組み立てを非公開の補助関数（JSDoc つき）にして `collectVertexHandles` と新しい関数から使ってよい（`collectVertexHandles` の結果は変えない）。`collectVertexHandlesInRect` の JSDoc の「`collectVertexHandles` とは…走査を共有しない」の記述と食い違わないか確かめ、食い違えば今の形に直す。
        *   先頭の責務定義を3行以内のまま直す（頂点の選択のモードと作成モード（ペン・曲線ツールで選んだパス）で描く頂点のハンドルの一覧、線を引いている途中に出す点の一覧…の趣旨）。
        *   テスト：
            *   「頂点の選択モード以外は空配列」の `CREATE` の行を直し、`SELECT`・`PAN`・`GRADIENT` は空、`CREATE` は `VERTEX` と同じ一覧になる（`selectedVertices` を渡さなければ `selected` は偽）ことを確かめる。
            *   `collectDrawnLineHandles`：元の線あり（`Path` の id を `sourceShapeId`）＋作成途中の線（`createPenDraft` から点を打った線などの頂点3つの `Path` と、名前2つ）→ 元の線の全部の点の後に作成途中の線の2点（`shapeId: null`・`selected: false`）。元の線なし（`null`）→ 作成途中の線だけ。`sourceShapeId` が `shapes` に無い → 作成途中の線だけ。`draft` が `null` → 元の線だけ。名前が空・`draft` も `null` → `[]`。位置が `null` になる名前（範囲外の番号）は飛ばす。引数を書き換えない。

*   [x] タスク3: 持ち替えで選択を保つかの規則 `SelectionKeepRules` を作る（テストつき）
    *   **監査** : あり（新しい規則のファイル）
    *   **対象ファイル** :
        *   `./js/core/SelectionKeepRules.js` :（新規）
        *   `./test/core/SelectionKeepRules.test.js` :（新規）
    *   **作業内容** :
        *   先頭の責務定義（3行以内）：2章の「参照する責務」の新規ファイルの要約のとおり。置き場所の理由のコメント（`InputTracker` は判定を持たず `node --test` で確かめられない・`main.js` は判定を持たない・`edit/` は操作モードを知らないため、`core/` の状態を持たない規則に置く。ペン・曲線ツールかの見分けは `PathJoinRules` が持ち主で、ここは真偽値を受け取るだけ）を、既存の規則のファイル（`ToolRules` など）にならって書く。
        *   `import { OperationMode } from './InputModes.js';` だけ。
        *   `keepsSelectionOnModeChange({ fromMode, fromDrawnLineTool, toMode })`・`keepsSelectionOnShapeTypeChange(toDrawnLineTool)` を2章の要件3の判定の順のとおりに足す。JSDoc に判定の表・それぞれの行の理由（スポイトは選択モード、点のツールは頂点の選択のモード、作成モードへの切り替えは続く `setShapeType` が種類で決めること、頂点の選択のモード（頂点の選択・点のツール）から作成モードへは今のまま外すこと（発注者の決定。`P` の仲間の順で点のツールから一回りしてペンへ戻るときも外れる））・呼ぶ側（`InputTracker.setMode`・`setShapeType`）・引数を書き換えないことを書く。`fromDrawnLineTool`・`toDrawnLineTool` は `true` のときだけ真として扱う（`=== true`）。
        *   テスト：`keepsSelectionOnModeChange` は、作成（ペン・曲線＝真）→選択・頂点の選択・作成は真、作成（真）→パン・グラデーション・下絵は偽、作成（偽＝四角など）→選択・頂点の選択は偽、頂点の選択→作成・選択・パンは偽（点のツールから一回りしてペンへ戻るときは外れる）、選択→頂点の選択・作成は偽、グラデーション→作成は偽、選択→選択（同じモードの再指定）は偽。`fromDrawnLineTool` に `'pen'`・`1` など真偽値以外を渡すと偽の扱い。`keepsSelectionOnShapeTypeChange(true)` は真、`false`・`undefined` は偽。

*   [x] タスク4: `CanvasManager` の吸い付きの印の見た目と、線を引いている途中の点の描画
    *   **監査** : あり（描画順の追加と描き方の変更）
    *   **対象ファイル** :
        *   `./js/core/CanvasManager.js` :（更新）
    *   **作業内容** :
        *   吸い付きの印の定数と `#drawSnapIndicator` を2章の要件4のとおりに直す（`SNAP_INDICATOR_STROKE_COLOR` を `#4a90e2` に、`SNAP_INDICATOR_VERTEX_LINE_WIDTH = 3` を足し、線幅を `vertex` で選ぶ）。定数の JSDoc（`SNAP_INDICATOR_FILL_COLOR`・`SNAP_INDICATOR_VERTEX_FILL_COLOR`・`SNAP_INDICATOR_STROKE_COLOR`・`SNAP_INDICATOR_LINE_WIDTH`・新しい定数）を今の形に直す：結合する吸い付きは青の塗り・同じ青の枠で、頂点の選択で選んだ点と同じ見た目（見分けは問わない）。吸い付くだけは同じ青の太い枠で中に白い点が残り、選ばれていない点の白の四角と見分けられる。新しい定数は画面上のpxで `÷ scale` すること、目安でテストプレイで変えてよいこと。
        *   `#drawSnapIndicator` の JSDoc（「結合する吸い付き＝中を塗った正方形、吸い付くだけ＝中が白の正方形」「線幅は…`SNAP_INDICATOR_LINE_WIDTH`px」）を今の形に直す。`render` の `@param state.snapPointVertex` の説明（「中が白の正方形」「中を塗った正方形」）も今の形に直す。
        *   `render` に引数 `draftVertexHandles = []` を足し、`// 6.` の作成中の図形の描画の後・`// 6-2.` の吸い付きの表示の前に `// 6-1.` として `this.#drawVertexHandles(draftVertexHandles, view.scale);` を足す。
        *   `render` の JSDoc：描画順の行に「(3)作成中の図形 → (3-1)線を引いている途中の点（draftVertexHandles。作成中の図形の後・吸い付きの表示の前）→ (3-2)吸い付きの表示 → (4)選択矩形」を書き、`@param state.draftVertexHandles` を足す（形は `vertexHandles` と同じで `shapeId` は読まない（`null` でもよい）、選ばれていない頂点のハンドルと同じ見た目で描く（`selected` を読む）、作成中の図形の後に描く理由（作成途中の線の線が四角に重ならない・描き足す元の線の端点の四角が隠れない）、省略時は空配列）。`@param state.vertexHandles` の「全図形の描画後・作成中の図形の前」はそのまま。状態・図形種別を判定せず渡された位置を描くだけ、の記述を保つ。
        *   `#drawVertexHandles` の JSDoc の引数の型の `shapeId` を `string|null` を受ける形に直す（読まないこと）。
        *   先頭の責務定義は、今の列挙（吸い付きの表示・頂点のハンドル）で足りるか確かめ、足りなければ3行以内のまま直す。

*   [x] タスク5: `EndpointSnapper` で終えた線を選び、描き足しの元の線とツールの種類の照会を足す（テストつき）
    *   **監査** : あり（モデルへの反映の手順の変更・ファイルをまたぐ注入の口の追加）
    *   **対象ファイル** :
        *   `./js/edit/EndpointSnapper.js` :（更新）
        *   `./test/edit/EndpointSnapper.selection.test.js` :（新規）
        *   `./test/edit/EndpointSnapper.test.js` ほか、`node --test` で落ちる `./test/edit/EndpointSnapper*.test.js` :（更新。終えた後の選択の期待値だけ）
    *   **作業内容** :
        *   import に `PathJoinRules` の `isDrawnLineTool`・`listDrawnPointHandleNames` を足す。
        *   `#commitDrawnShape(shape)`：`editRecorder.commitEdit()` の後に `this.#model.setSelection([shape.id], { keepsCollapsed: true })`。`#reflectDrawnJoin(…)`：`replaceShape` の戻り値の id を受け取り、`commitEdit()` の後に、id が `null` でなければ同じく選ぶ（「`replaceShape` の戻り値は見ない」の記述は今の形に直す）。それぞれの JSDoc の処理順に「記録の確定の後に、結果の図形だけを選ぶ（記録の中身を変えないため確定の後。描き込む先は結果の図形の行の上のまま。閉じたフォルダは開かない）」を書く。
        *   `isDrawnLineTool(tool)` を足す（`PathJoinRules.isDrawnLineTool` の結果。モデル・記録先を変えない。`InputTracker` が持ち替えの規則へ渡す真偽値を求めるために呼ぶ）。
        *   `getDrawnLineAnchorSource(startSnap)` を2章の要件1のとおりに足す（モデル・記録先を変えない。`InputTracker.getDrawnLineAnchorView` が呼ぶ）。
        *   クラスの JSDoc を今の形に直す：`model` が使うメソッドの列挙に `setSelection` を足す。「通知の回数」の各行（`clickDrawnLine` の閉じる・つながる、`finishDrawnLine`、`commitDrawnLine`、`finishDrawnLinePress` の `close`・`join`・`finish`）に、確定したときは `setSelection`（1回）が加わることを書く（`finishDrawnLine` の始点だけ・計画が `null` のときは加わらない）。「前提」に新しい照会（`isDrawnLineTool`・`getDrawnLineAnchorSource`）は `InputTracker` が呼ぶことを足す。`commitDrawnLine`・`finishDrawnLine`・`clickDrawnLine`・`finishDrawnLinePress` の JSDoc で `select: false` を説明している箇所が「作成モードは選択が空」を前提にしていれば、確定の後に結果を選ぶ形に直す。先頭の責務定義に「終えた結果の線を選ぶ」が読み取れるか確かめ、必要なら3行以内のまま直す。
        *   テスト（新しいファイル。実物の `VectorModel` と、`beginEdit`／`commitEdit` の呼ばれた時点の選択を控える偽の記録先を使う）：
            *   吸い付きなしで開いたまま終える（`finishDrawnLine(null, 'pen')`）→ 確定した図形だけが選ばれる。`commitEdit` の時点の選択は空（記録の中身が今と同じ）。描き込む先は確定した図形の行の上（`getInsertTarget()`）。
            *   始点で閉じる（`clickDrawnLine` の閉じる）・ほかの線の端点でつながる（`clickDrawnLine` の `JOIN`）・端点から描き足して開いたまま終える（`finishDrawnLine(端点の吸い付き, …)`）→ 結果の1本だけが選ばれる。描き込む先は結果の図形の行の上。
            *   打った点が始点だけで終える → 何も選ばれない（作成途中の線が無くなる）。`removeDrawnLinePoint` でやめる → 何も選ばれない。
            *   閉じたフォルダの中に描き込む先があるとき、終えてもフォルダが閉じたまま。
            *   `getDrawnLineAnchorSource`：描き始めが端点（`SnapTarget`）→ その `shapeId`、吸い付くだけ・始点への吸い付き・`null` → `null`、`placedHandleNames` は作成途中の線の打った点の名前（無ければ `[]`）。モデルが変わらない（通知しない）。
            *   `isDrawnLineTool`：`'pen'`・`'curve'` は真、`'rect'` などは偽。
        *   既存のテストで、線を終えた後の `model.getSelectedIds()` を `[]` と期待している箇所（`EndpointSnapper.test.js` の描き足し・結合などの流れ）を、結果の図形が選ばれる期待に直す（ほかの期待値は変えない）。偽のモデルを使うテストで `setSelection` が無いために落ちるものがあれば、偽のモデルに `setSelection` を足す。直した箇所を4章に記録する。

*   [x] タスク6: `InputTracker` の持ち替えでの選択（`setMode`・`setShapeType`）と補助の口
    *   **監査** : あり（モード切り替えの選択のふるまいの変更・注入の口の追加）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
    *   **作業内容** :
        *   import に `./SelectionKeepRules.js` の `keepsSelectionOnModeChange`・`keepsSelectionOnShapeTypeChange` を足す。
        *   typedef `EndpointSnapAssist` に `isDrawnLineTool`（`(tool: string) => boolean`。ペン・曲線ツールか。持ち替えの規則へ渡す真偽値。既定は常に偽）と `getDrawnLineAnchorSource`（`(startSnap: Object|null) => {sourceShapeId: (*|null), placedHandleNames: string[]}`。線を引いている途中に出す点の元。既定は `{ sourceShapeId: null, placedHandleNames: [] }`）を足し、`NO_SNAP_ASSIST` に既定の実装を足す（`NO_SNAP_ASSIST` の JSDoc の列挙も直す）。
        *   非公開の `#hasSelection()`（図形の選択か選んでいるフォルダが1つ以上か。`model.getSelectedIds()`・`model.getSelectedGroupIds()` を読むだけ。JSDoc つき）を足す。
        *   `setMode`：切り替える前の `currentMode` と `#snapAssist.isDrawnLineTool(currentShapeType)` で `keepsSelectionOnModeChange` を求め（`#abortOngoingOperation` の前に求めてよい）、真なら頂点の選択があれば `model.clearSelectedVertices()`、偽なら今どおり `model.clearSelection()`（2章の要件3）。JSDoc の処理の順の「(3)選択集合・ホバー状態の無条件クリア」を「(3)選択集合（持ち替えの規則が保つときは頂点の選択だけを空にする）・ホバー状態のクリア」の趣旨に直し、保つ場合（ペン・曲線ツールから選択・頂点の選択・作成へだけ。頂点の選択・点のツールから作成へは今のまま外す）と、`main.js` のツールの切り替えでは先に `finishLineDrawing()` が終えた線を選ぶことを書く。「選択集合のクリアより前のため、記録される選択集合は操作中のもの」の記述が保つ場合と食い違わないか確かめる。
        *   `setShapeType`：今の処理の後に、`keepsSelectionOnShapeTypeChange(#snapAssist.isDrawnLineTool(type))` が偽で `#hasSelection()` なら `model.clearSelection()`。JSDoc の「操作モード・選択集合・ホバー状態・カーソル形状は変更しない」を、ペン・曲線ツール以外へ切り替えると選択集合を外す（描き込む先は残る）形に直す。
        *   `getAnchorTool`・`getShapeType` などほかの公開 API は変えない。

*   [x] タスク7: `InputTracker` の描き始め・`Esc`・削除の受理・点の照会・ペン＋`Alt` の当たり
    *   **監査** : あり（入力の解釈のロジックの変更・新しい照会）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
    *   **作業内容** :
        *   import の `./VertexHandleRules.js` に `collectDrawnLineHandles` を足す。
        *   `#beginDrawing`：先頭で `#hasSelection()` なら `model.clearSelection()`（2章の要件2）。JSDoc に「前の選択を外してから描き始める（描き込む先は残る。描いている途中・終える時点の選択集合を空に保つため。ペン・曲線ツールで描いたパスを選んだまま描き始めると、そのパスの選択は外れ、描いている線の点の表示に替わる）」を書く。
        *   `cancelDraftOrClearSelection`：(4) の後に (4-2) を足す（図形作成モード かつ IDLE 状態 かつ `#hasSelection()` なら `model.clearSelection()` で `true`）。JSDoc の判定の順に (4-2) を足し、(2) に「線を引いている途中は開いたまま終え、終えた結果のパスは補助が選ぶ」を足し、`@returns` を直す。描き込む先を変えない入口を使う理由（`setSelectionByUser([])` は描き込む先を無しにする）を書く。
        *   `canDeleteSelection`：受理の操作モードに `OperationMode.CREATE` を足す。`canDeleteSelection`・`deleteSelection`・`deleteSelectionOrVertices`・`deleteLastLinePointOrSelection` の JSDoc の受理の条件（「選択モードまたはグラデーションのモード」）を直す（作成モードで選択集合が空でないのはペン・曲線ツールで描いたパスを選んでいるときだけ、四角・円・弧の間は空なので受理しない）。
        *   `getDrawnLineAnchorView()` を `getDrawnLineHandleView` の後に足す（2章の要件1。線を引いている途中でなければ `[]`、そうなら `collectDrawnLineHandles(model.getEditableShapes(), model.getDraftShape(), source.sourceShapeId, source.placedHandleNames)`。`source` は補助の `getDrawnLineAnchorSource(#drawStartSnap)`）。JSDoc：読み取り専用の照会、呼び出し元は `main.js` の `renderCurrentState` だけ、判定はせず補助と規則へ渡すだけ、`@returns`。
        *   ペン＋`Alt` の当たり（2章の要件5の「ペン＋`Alt`（点の切り替え）のふるまいを変えないための対処」）：`#classifyAnchorToolPoint(point)` に引数 `treatsAsUnselected = false` を足し、真のときは `classifyAnchorToolPointHit` の第2引数に `() => false` を、偽のときは今どおり `(id) => this.model.isSelected(id)` を渡す（ほかの引数は変えない）。`handleMouseDown` の (5-1) のペンの入口で `resolvePenPressAction` へ渡す当たりだけ `this.#classifyAnchorToolPoint(penPoint, true)` にする。点のツールの入口（頂点の選択のモード）の呼び出しは変えない。`#classifyAnchorToolPoint` の JSDoc に新しい引数（`@param`。ペン＋`Alt` の入口は作成モードの選択集合の有無で当たりを変えないため選んでいないとみなす、点のツールの入口は選んでいる図形を先にする）を、`handleMouseDown` の JSDoc の (5-1) に「押下点の当たり（`#classifyAnchorToolPoint`。選んでいないとみなして分類する。描いたパスを選んでいても当たりは今と同じ）」の趣旨を足す。`PressActionRules`・`PointHitRules` は変えない。
        *   `#finishDrawnLine`・`finishLineDrawing`・`handleClick` の線を引いている途中の枝・`#onPenPressEnd` の JSDoc に、終えた結果のパスは補助が選ぶことが読み取れるか確かめ、必要な所だけ短く足す。
        *   クラスの JSDoc（冒頭の長いコメント）に、選択集合はペン・曲線ツールで描き終えたパス（と持ち替えで保った選択）だけが作成モードでも空でないこと、描き始めで外すこと、持ち替えで保つかは `SelectionKeepRules` へ渡すだけであること、線を引いている途中の点の照会（`getDrawnLineAnchorView`）を書く。「作成モードでは選択集合が空」を前提にした記述が残っていないか Grep（`選択集合`・`作成モード`・`図形作成モード`）で確かめ、残っていれば今の形に直す。

*   [x] タスク8: `main.js` の描画の引数とコメント、一覧の行のクリック
    *   **監査** : あり（配線の追加・一覧のふるまいの変更）
    *   **対象ファイル** :
        *   `./js/main.js` :（更新）
        *   `./js/wiring/ItemListWiring.js` :（更新）
    *   **作業内容** :
        *   `main.js` の `renderCurrentState`：`canvasManager.render` の引数に `draftVertexHandles: inputTracker.getDrawnLineAnchorView()` を足す（`vertexHandles` の次）。JSDoc に、頂点のハンドルは頂点の選択のモードと作成モード（ペン・曲線ツールで選んだパスの点）で中身が入ること、線を引いている途中の点（`inputTracker.getDrawnLineAnchorView()`。作成途中の線の打った点と描き足す元の線の点）を `draftVertexHandles` として渡すこと（ここに判定・計算は書かない）を書く。
        *   `main.js` のコメントを直す（コードは変えない）：`ensureSelectMode` の JSDoc の「`applyMode` の経路（作成途中の図形の破棄・選択の全解除・押し込みの同期）」を、選択の扱いは `InputTracker.setMode`（ペン・曲線ツールで選んでいるときは保つ）の形に。`shortcutActions` の選択の反転のコメント「（選択は空になるため結果は全選択）」を、ペン・曲線ツールで描いたパスを選んでいるときはその反転になり、ほかのモードからは選択が空になって全選択になる形に。`applyMode`・`selectModeTool`・`selectShapeTool`・`selectAnchorTool`・`startEyedropper` の JSDoc に「選択の全解除」など今の前提と食い違う記述があれば直す。`EndpointSnapper` を注入する所のコメントに新しい照会の役割を書き足すかは、今のコメントの粒度に合わせて判断する。
        *   `ItemListWiring` の `#handleRowClick`：描くツールの枝（`canSetTarget` が真）で `this.#model.setInsertTarget(id)` の前に `this.#model.clearSelection()` を足す（2章の要件3）。直前のコメントと `#handleRowClick` の JSDoc に、ペン・曲線ツールで描いたパスを選んでいるときは選択を外してから描き込む先を指定すること（選択があると描き込む先は選んでいるまとまりで決まり、行のクリックが効かないため）を書く。

*   [x] タスク9: 「作成モードでは選択集合が空」を前提にしたコメントの直し
    *   **監査** : なし（コメント・JSDoc の文言だけ。コードを変えない）
    *   **対象ファイル** :
        *   `./js/core/VectorModel.js` :（更新。JSDoc だけ）
        *   `./js/core/VertexEditRules.js` :（更新。JSDoc だけ）
        *   `./js/edit/PathJoiner.js` :（更新。コメントだけ）
        *   `./js/edit/ShapeOrderEditor.js` :（更新。コメントだけ）
        *   `./js/edit/ShapeAlignEditor.js` :（更新。コメントだけ）
        *   `./js/edit/ShapeInserter.js` :（更新。コメントだけ）
        *   `./js/edit/StyleEyedropper.js` :（更新。コメントだけ）
        *   `./js/core/KeyboardShortcuts.js` :（更新。typedef のコメントだけ）
        *   `./js/core/PressActionRules.js` :（更新。JSDoc だけ）
        *   `./js/edit/PathVertexEditor.js` :（更新。コメントだけ。通しの監査の指摘による追加）
    *   **作業内容** :
        *   `VectorModel.replaceShape` の JSDoc：(5) の「（作成モードでは空のまま）」、描き込む先の見分けの理由の「`EndpointSnapper` の描き足し（`select: false`）は作成モードで選択集合が必ず空」、末尾の前提「`select` が真のときは…選択モードまたは頂点の選択モード…（選択集合は選択モード・頂点の選択モード以外では常に空という不変条件…）。作成モードでは `select: false` で呼ぶ」を、今の形（選択集合が空でないのは選択モード・頂点の選択モード・グラデーションのモードと、作成モードのペン・曲線ツールの間（描き終えたパス・持ち替えで保った選択）。線を描き終える時点は描き始めで選択を外しているので必ず空。`EndpointSnapper` は `select: false` で置き換え、記録の確定の後に `setSelection` で結果を選ぶ）に直す。
        *   `VectorModel.addShapesWithNewIds` の JSDoc の前提「呼び出し側が選択モードまたは頂点の選択モードであることを保証すること（…常に空という不変条件…）」を同じ趣旨に直す（`Ctrl`+`D` の複製はペン・曲線ツールで選んでいるときも働く）。
        *   `VertexEditRules.resolveDeleteRoute` の JSDoc の「切り取りの削除は選択モードだけ受理する `InputTracker.canDeleteSelection()`」を、受理のモード（選択モード・グラデーションのモード・作成モード（ペン・曲線ツールで選んだパス））の形に直す。
        *   `PathJoiner`・`ShapeOrderEditor` のクラスの JSDoc の前提「選択モード以外では選択集合が空のため何もしない」「（選択モードで選択集合が空でない状態では作成途中の図形が無い）」、`ShapeAlignEditor` の「選択モード・頂点の選択モード以外…は選択集合が空のため何もしない」「モードを切り替えた直後は `InputTracker.setMode` が選択集合を空にするため押せない」、`ShapeInserter` の前提「選択モードであること（…選択集合は選択モード以外では常に空という不変条件を呼び出し側が守る）」を、今の形（ペン・曲線ツールで描いたパスを選んでいるときも選択集合は空でなく、操作モードを見ないので働く。選択集合が空でない状態では作成途中の図形が無い（描き始めで選択を外すため）。持ち替えで選択を保つ場合がある）に直す。
        *   `StyleEyedropper` のクラスの JSDoc の「待ち受けを操作モードにしない理由」の2行（30-31行目付近の「`InputTracker.setMode` は無条件にクリアする」「選択を保ったまま別の操作モードにすると、不変条件『選択集合は選択モード・頂点の選択モード以外では空』が崩れる」）を、今の形（`setMode` が選択を保つのはペン・曲線ツールから選択モード・頂点の選択のモード・作成モードへの持ち替えだけで、ほかのモードへは選択集合を空にする。選択集合が空でないのは選択モード・頂点の選択モード・グラデーションのモードと、作成モードのペン・曲線ツールで描いたパスを選んでいるときだけ）に直す。待ち受けを操作モードにしない結論と、その下の行は変えない。
        *   `KeyboardShortcuts` の typedef の `invertSelection` の説明（89-90行目付近の「選択モード以外では選択モードへ切り替えた後（選択が空になるため結果は全選択）」）を、`main.js` の選択の反転のコメント（タスク8で直したもの）とそろえて、ペン・曲線ツールで描いたパスを選んでいるときは選択が保たれてその反転になり、ほかのモードからは選択が空になって全選択になる形に直す。
        *   `PressActionRules.resolvePenPressAction` の JSDoc（190行目付近の「`selects: false`。作成モードは選択集合がいつも空という決まりで、図形も点も選ばない」）を、選択集合が空という前提に頼らない形（ペン＋`Alt` の入口は点を切り替えるだけで選択を変えないので、図形も点も選ばない。ペン・曲線ツールで描いたパスを選んでいるときも選択は変えない。当たりは `InputTracker` が選んでいないとみなして `classifyAnchorToolPointHit` で分類する）に直す。判定・戻り値は変えない。
        *   直した後、`js/` を「常に空」「いつも空」「選択集合が空」「選択が空」「選択モード以外では」「無条件に」で Grep し、本作業の前提と食い違う記述が残っていないか確かめる（残っていれば、対象ファイルの範囲内なら直し、範囲外なら懸念事項に書く）。

*   [x] タスク10: JSDoc の記載漏れの確認と作業レポートの完成
    *   **監査** : なし（確認と記録だけ）
    *   **対象ファイル** :
        *   `./_log/res/261210_2023_RES_Interrupt_Path_Drawing_Anchor_Display.md` :（更新）
    *   **作業内容** :
        *   タスク1〜9で足した・直した関数・フィールド・定数・typedef・先頭の責務定義の JSDoc に漏れ・食い違いが無いことを確かめる（`node tools/check-rules.js` と目視）。見つけたときは、そのタスクの対象ファイルの範囲で直し、直したことを記録する。
        *   各タスクの詳細作業内容（4章）がそろっていることを確かめ、『開発資料の更新予定』に追記が要るか確かめる（資料本体は直さない。追記が要るときは懸念事項にも書き、最終タスクを足す判断を発注者に仰ぐ）。
        *   `node --test`（`fail 0`）と `node tools/check-rules.js`（終了コード0）を確かめ、件数を記録する。
        *   発注者のテストプレイで確かめること（REQ の「テストプレイで確かめること」1〜10 と、5章の「テストプレイで確かめること」に足した確認点）と、5章の方針として確定した懸念事項を懸念事項に残す。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: `PathJoinRules` に打った点の頂点のハンドル名の一覧を足す（テストつき）
*   **作業内容** :
    *   `js/shapes/PathJoinRules.js` の `getLastDrawnPoint` の後に `listDrawnPointHandleNames(drawn)` を追加（続けて引く線でない・頂点2つ未満は `[]`、それ以外は `getVertexHandleNames()` の末尾を除いた新しい配列）。JSDoc に約束・唯一の箇所・使う側・`@param`/`@returns` を記載。
    *   `test/shapes/PathJoinRules.drawnPoints.test.js` を新規作成（ペン描き始め・点を2回打つ・曲線の描き始め・閉じたパスと四角・非破壊と新しい配列）。
    *   `node --test` 全件合格（fail 0）、`node tools/check-rules.js` 合格。

### タスク2: `VertexHandleRules` に作成モードの点と線を引いている途中の点の一覧を足す（テストつき）
*   **作業内容** :
    *   `js/core/VertexHandleRules.js`：非公開の補助 `buildHandleEntry(shape, shapeId, names, isSelected)`（名前の並び→位置→表示の1項目。0個なら `null`）を切り出し、`collectVertexHandles`（結果は変えず、操作モードの条件を `VERTEX`・`CREATE` に広げ、JSDoc に作成モードの点の理由を追記）と新しい `collectDrawnLineHandles(shapes, draft, sourceShapeId, placedHandleNames)`（元の線の全点→作成途中の線の打った点（`shapeId: null`）、`selected` はすべて偽、0個の項目なし、`sourceShapeId` が `null`/`undefined`/見つからない・`draft` が `null`/`undefined` は飛ばす）から使う形にした。先頭の責務定義を3行のまま直した。`collectVertexHandlesInRect` の JSDoc は走査を共有しない記述のまま正しいので、表示の操作モードの記述だけ `VERTEX`・`CREATE` に直した。
    *   `test/core/VertexHandleRules.test.js`：`CREATE` の行を直し（`SELECT`・`PAN`・`GRADIENT` は空、`CREATE` は `VERTEX` と同じ一覧で `selected` は偽）、`collectDrawnLineHandles` のテスト（元の線＋作成途中、元の線なし、見つからない id、draft null、空、位置 null の飛ばし、非破壊）を足した。
    *   `node --test` 全件合格（5903 件、fail 0）、`node tools/check-rules.js` 合格。

### タスク3: 持ち替えで選択を保つかの規則 `SelectionKeepRules` を作る（テストつき）
*   **作業内容** :
    *   `js/core/SelectionKeepRules.js` を新規作成（先頭に責務定義3行・置き場所の理由のコメント、import は `InputModes` の `OperationMode` のみ）。`keepsSelectionOnModeChange({ fromMode, fromDrawnLineTool, toMode })`（作成モード かつ `fromDrawnLineTool === true` かつ 切り替え先が選択・頂点の選択・作成なら真、それ以外は偽）と `keepsSelectionOnShapeTypeChange(toDrawnLineTool)`（`=== true` のときだけ真）。JSDoc に判定の表・理由・呼ぶ側・決定事項を記載。
    *   `test/core/SelectionKeepRules.test.js` を新規作成（2章・タスク欄のとおりの組み合わせ、真偽値以外は偽）。
    *   `node --test` 全件合格（5910 件、fail 0）、`node tools/check-rules.js` 合格。

### タスク4: `CanvasManager` の吸い付きの印の見た目と、線を引いている途中の点の描画
*   **作業内容** :
    *   `js/core/CanvasManager.js`：`SNAP_INDICATOR_STROKE_COLOR` を `#4a90e2` に、新しい定数 `SNAP_INDICATOR_VERTEX_LINE_WIDTH = 3` を足し、`#drawSnapIndicator` の線幅を `vertex` で選ぶ形にした（位置・一辺は変更なし）。吸い付き関連の定数・`#drawSnapIndicator`・`render` の `snapPointVertex` の JSDoc を今の形（結合＝青の塗り・同じ青の枠、吸い付くだけ＝同じ青の太い枠で中に白い点）に直した。
    *   `render` に `draftVertexHandles = []` を足し、作成中の図形の描画（6.）の後・吸い付きの表示（6-2.）の前に `// 6-1.` として `#drawVertexHandles` で描く。`render` の JSDoc に描画順 (3-1) と `@param state.draftVertexHandles` を追記。`#drawVertexHandles` の引数型を `shapeId: (string|null)`（読まない）に直した。先頭の責務定義は今の列挙で足りるため変更なし。
    *   `node --test` 全件合格（5910 件、fail 0）、`node tools/check-rules.js` 合格。

### タスク5: `EndpointSnapper` で終えた線を選び、描き足しの元の線とツールの種類の照会を足す（テストつき）
*   **作業内容** :
    *   `js/edit/EndpointSnapper.js`：import に `isDrawnLineTool`・`listDrawnPointHandleNames` を足した。`#commitDrawnShape` は `commitEdit()` の後に `model.setSelection([shape.id], { keepsCollapsed: true })`、`#reflectDrawnJoin` は `replaceShape` の戻り値の id を受け、`commitEdit()` の後に `null`/`undefined` でなければ同じく選ぶ。公開の照会 `isDrawnLineTool(tool)` と `getDrawnLineAnchorSource(startSnap)`（`#toUsableSnap` が `null`・`undefined`・始点への吸い付きでないときだけ `sourceShapeId`、`placedHandleNames` は作成途中の図形があれば `listDrawnPointHandleNames`、無ければ `[]`）を足した。
    *   JSDoc：クラスの JSDoc の `model` の使うメソッドに `setSelection`、前提に新しい照会、通知の回数に `setSelection`（確定時1回。始点だけ・計画 `null` では加わらない）、「終えた結果の選択」の段落を追記。`commitDrawnLine`・`finishDrawnLine`・`#commitDrawnShape`・`#reflectDrawnJoin` の処理順と「`replaceShape` の戻り値は見ない」の記述を今の形に直した。先頭の責務定義に「終えた結果の線を選ぶこと」を足した（3行のまま）。
    *   `test/edit/EndpointSnapper.selection.test.js` を新規作成（開いたまま終える（`commitEdit` の時点の選択は空・描き込む先は確定した行）・始点で閉じる・端点でつながる・端点から描き足して終える・始点だけで終える／`removeDrawnLinePoint` でやめる→何も選ばない・閉じたフォルダの中でも閉じたまま・`getDrawnLineAnchorSource`・照会が通知しない・`isDrawnLineTool`）。
    *   既存テストの直し：`EndpointSnapper.test.js` の実物の組み合わせ3か所（直線からの描き足し→`['a']`、結合→`[joined[0].id]`、閉じた/開いたパス→`[shapes[0].id]`。`getSelectedIds()` の期待値だけ）と、偽のモデルの `setupFake`・`setupFakeDrawing`（`EndpointSnapper.test.js`）・`setupFake`（`EndpointSnapper.vertexSnap.test.js`）・`EndpointSnapper.pen.test.js` の偽のモデルに、呼び出しの順の記録に含めない `setSelection: () => {}` を足した。
    *   `node --test` 全件合格（5919 件、fail 0）、`node tools/check-rules.js` 合格。

### タスク6: `InputTracker` の持ち替えでの選択（`setMode`・`setShapeType`）と補助の口
*   **作業内容** :
    *   `js/core/InputTracker.js`：import に `SelectionKeepRules` の2関数を足した。typedef `EndpointSnapAssist` に `isDrawnLineTool`・`getDrawnLineAnchorSource` を足し、`NO_SNAP_ASSIST` に既定（偽・`{ sourceShapeId: null, placedHandleNames: [] }`）と JSDoc の列挙を足した。非公開 `#hasSelection()` を `#isDrawingLine` の前に足した。
    *   `setMode`：切り替える前の `currentMode` と `isDrawnLineTool(currentShapeType)` で `keepsSelectionOnModeChange` を求め（`#abortOngoingOperation` の前）、真なら頂点の選択があるときだけ `clearSelectedVertices()`、偽なら `clearSelection()`。JSDoc の処理の順を直した（保つ場合・`main.js` が先に `finishLineDrawing()` で終えること。「記録される選択集合は操作中のもの」の記述は選択のクリアより前に記録される点で保つ場合とも食い違わないので残した）。
    *   `setShapeType`：今の処理の後に `!keepsSelectionOnShapeTypeChange(isDrawnLineTool(type)) && #hasSelection()` なら `clearSelection()`。JSDoc を直した。
    *   `node --test` 全件合格（5919 件、fail 0）、`node tools/check-rules.js` 合格。`InputTracker` のテストは置かない決まり。

### タスク7: `InputTracker` の描き始め・`Esc`・削除の受理・点の照会・ペン＋`Alt` の当たり
*   **作業内容** :
    *   `js/core/InputTracker.js`：import に `collectDrawnLineHandles` を足した。`#beginDrawing` の先頭で `#hasSelection()` なら `model.clearSelection()`。`cancelDraftOrClearSelection` に (4-2)（作成モード・IDLE・選択あり → `clearSelection()` で `true`）を足し JSDoc を直した。`canDeleteSelection` の受理に `OperationMode.CREATE` を足し、`canDeleteSelection`・`deleteSelection`・`deleteSelectionOrVertices` の JSDoc を直した。
    *   公開の `getDrawnLineAnchorView()` を `getDrawnLineHandleView` の後に足した（線を引いている途中でなければ `[]`、そうなら補助の `getDrawnLineAnchorSource(#drawStartSnap)` を `collectDrawnLineHandles` へ渡す）。
    *   `#classifyAnchorToolPoint(point, treatsAsUnselected = false)`：真なら選択照会に `() => false`。`handleMouseDown` (5-1) のペンの入口だけ `true`、点のツールの入口は変えず。JSDoc（`@param`・(5-1)）を直した。
    *   クラスの JSDoc に、作成モードでも選択集合が空でない場合・描き始めで外すこと・持ち替えは `SelectionKeepRules` へ渡すだけ・`getDrawnLineAnchorView` を追記。Grep で「作成モードでは選択集合が空」の前提の記述が残っていないことを確認。`#finishDrawnLine` 等の JSDoc は追記不要と判断（`cancelDraftOrClearSelection` の (2) に追記済み）。
    *   `node --test` 全件合格（5919 件、fail 0）、`node tools/check-rules.js` 合格。`InputTracker` のテストは置かない決まり（ペン＋`Alt` の当たりの渡し方はテストプレイで確かめる）。

### タスク8: `main.js` の描画の引数とコメント、一覧の行のクリック
*   **作業内容** :
    *   `js/main.js`：`renderCurrentState` の `canvasManager.render` に `draftVertexHandles: inputTracker.getDrawnLineAnchorView()` を `vertexHandles` の次に足した。JSDoc に、頂点のハンドルは頂点の選択のモードと作成モードで中身が入ること、`draftVertexHandles` の渡し方を追記。`ensureSelectMode` の JSDoc（選択の扱いは `InputTracker.setMode` が決める）と選択の反転のコメントを今の形に直した（コードは変えず）。`applyMode`・`selectModeTool`・`selectShapeTool`・`selectAnchorTool`・`startEyedropper` の JSDoc に食い違う記述は無く、`EndpointSnapper` 注入のコメントも粒度的に足さなかった。
    *   `js/wiring/ItemListWiring.js`：`#handleRowClick` の `canSetTarget` の枝で `setInsertTarget(id)` の前に `clearSelection()` を足し、コメントと JSDoc に理由を追記。
    *   `node --test` 全件合格、`node tools/check-rules.js` 合格。`main.js`・`wiring/` にはテストを置かない決まり。

### タスク9: 「作成モードでは選択集合が空」を前提にしたコメントの直し
*   **作業内容** :
    *   コメント・JSDoc だけを直した（コードは変えず）。`VectorModel`（`addShapesWithNewIds` の前提、`replaceShape` の (5)・描き込む先の見分けの理由・末尾の前提）、`VertexEditRules.resolveDeleteRoute`（切り取りの削除の受理のモード）、`PathJoiner`・`ShapeOrderEditor`・`ShapeAlignEditor`・`ShapeInserter`（前提）、`StyleEyedropper`（待ち受けを操作モードにしない理由の2行。結論と下の行は不変）、`KeyboardShortcuts` の `invertSelection`、`PressActionRules`（`convertAnchor` の `selects` の説明と `resolvePenPressAction` の JSDoc）。
    *   `js/` を指定の語で Grep し、対象ファイル内に前提と食い違う記述が残っていないことを確かめた（残りは範囲外、下の懸念事項）。
    *   `node --test` 全件合格（5919 件、fail 0）、`node tools/check-rules.js` 終了コード0。
    *   **通しの監査の指摘による追加（コメントだけ。コードは変えず）**：
        *   `js/edit/PathVertexEditor.js:28` の「選択集合の不変条件（…以外では空）を崩さない」を、ほかのファイルと同じ言い回し（選択集合が空でないのは選択モード・頂点の選択モード・グラデーションのモードと、作成モードのペン・曲線ツールで描いたパスを選んでいる間だけ。`insertAt` は頂点の選択のモードから呼ぶので、この形を崩さない）に直した（対象ファイルに `./js/edit/PathVertexEditor.js`（更新。コメントだけ）を足す）。`CanvasLibrary.js:167` は読み込み中の話で今も正しいので直していない。
        *   `VectorModel.replaceShape` の末尾の前提（1222行）に「、または作成モードのペン・曲線ツールで描いたパスを選んでいるとき（`PathJoiner` の `J`）」を足し、`addShapesWithNewIds` の前提とそろえた。

### タスク10: JSDoc の記載漏れの確認と作業レポートの完成
*   **作業内容** :
    *   `node tools/check-rules.js` は終了コード0。タスク1〜9で足した・直した JSDoc・先頭の責務定義を、各タスクの記録と照らして確認し、追加の直しは不要だった（このタスクではソースを変えていない）。
    *   4章のタスク1〜9の詳細作業内容は記入済みでそろっている。『開発資料の更新予定』は「特になし」のまま（追記は不要。最終タスクの追加も不要）。
    *   `node --test`：5919 件合格、fail 0。
    *   タスク9の Grep で見つけた範囲外の2か所は、このタスクの対象ファイルが RES だけのため未修正のまま懸念事項に残した（下の5章）。
    *   発注者のテストプレイで確かめることは5章の「テストプレイで確かめること」に集約済み（REQ の1〜10と追加の確認点）。

## 5. 懸念事項・要確認ポイント
*   **持ち替え（決着。頂点の選択・点のツールからペン・曲線ツールへ持ち替えたときの選択）**：発注者の決定：今のまま外す。頂点の選択（`A`）・点のツールからペン・曲線ツールへ持ち替えたときは選択を外す。`SelectionKeepRules.keepsSelectionOnModeChange` は「ペン・曲線ツールから選択・頂点の選択・作成モードへは保つ」と「それ以外は外す」の2行だけにし、頂点の選択のモードから作成モードへ保つ行は置かない（そのテストも置かず、頂点の選択 → 作成は偽を確かめる）。このため `P` の仲間の順では、ペン → 曲線ツール → 点のツールまでは選んだまま、点のツールから一回りしてペンへ戻るときに外れる。REQ のテストプレイ7の「`P` でペン・曲線ツール・点のツールを順に持ち替えても選んだまま」は、この範囲（ペン → 曲線ツール → 点のツールまで）で確かめる（下の「テストプレイで確かめること」）。
*   **ペン＋`Alt`（点の切り替え。発注者の決定：ふるまいを今のまま変えない）**：描いたパスを選んだままペンに残るため、そのままでは `classifyAnchorToolPointHit` が選んだパスの点・輪郭を先に探し、ペン＋`Alt` の当たりが今と変わる。ペン＋`Alt` の入口だけ `InputTracker` が「選んでいない」とみなした照会（`() => false`）を渡す（2章の要件5、タスク7）。規則（`PointHitRules`・`PressActionRules`）の判定は変えない。曲線ツールはこの入口を通らない（`acceptsDrawnLinePress` はペンだけ真）。
*   **操作モードを見ない操作が描いたパスに効く（方針）**：作成モードの選択集合が空でなくなるため、操作モードを見ない次の操作が描いたパスに効くようになる。REQ の「描き終えた後の選択でのふるまい」は「選択ツールで図形を選んでいるときと同じにする」（例外は矢印キーの微調整だけ）なので、REQ どおりの結果として扱い、コードは変えず前提のコメントだけ直す（発注者の判断は要らない）。
    *   `Ctrl`+`C`（コピー）・`Ctrl`+`X`（切り取り。`canDeleteSelection` に作成モードを足すため）・`Ctrl`+`D`（複製。複製したものが選ばれ、ペン・曲線ツールのまま）・`J`（結合。開いたパス1本なら閉じる）・重なり順のキー（`Home`・`PageUp`・`PageDown`・`End`）・`D`（線を黒・塗りを白）。
    *   ペン・曲線ツールで選んだまま、全選択（`Ctrl`+`A`）・貼り付け・選択の反転（`Ctrl`+`I`）・スポイト・キャンバスの切り替え・インポートは選択モードへの切り替え（`setMode(SELECT)`）で選択が保たれる。選択の反転は「描いたパス以外を選ぶ」になる（選択ツールで選んでいるときの反転と同じ。今は作成モードからの反転は選択が空なので全選択）。全選択・貼り付けは選択を置き換えるので結果は今と同じ。
*   **一覧の行のクリック（方針）**：ペン・曲線ツールで描いたパスを選んでいるとき、一覧の行のクリックは選択を外してから描き込む先を指定する（`ItemListWiring` に1行。選択があると描き込む先は選んでいるまとまりで決まり、行のクリックが効かなくなるため）。REQ の「描き込む先は今と変えない」（描くツールでの行のクリックは描き込む先の指定のまま）に合う形として確定する。
*   **吸い付くだけの印の太さ（テストプレイで確かめる）**：枠は四角の辺の上に描くため、3px の枠の外側は一辺8pxの四角より 1.5px ずつ外へ出る（外形は約11px。結合する吸い付きの印・点の四角は約9.5px）。中の白は約5px の四角になる。REQ の目安（画面上3px。テストプレイで見て変えてよい）どおり 3 で置き、見え方はテストプレイで確かめる（変えるときは `SNAP_INDICATOR_VERTEX_LINE_WIDTH` だけ）。
*   **描き込む先がロックしたフォルダの中のとき**：描いた図形はロックされ（今のふるまい）、`setSelection` で選ばれるが、変えられない図形なので点は出ず、オプションバーも効かない（一覧の行から変えられない図形を選んだときと同じ）。
*   **読んだ範囲（REQ の【関係する範囲】の外）と理由**：
    *   `js/core/InsertTargetRules.js` の `resolveNextInsertTarget`・`resolveRowInsertTarget`：描いたパスを選んでも描き込む先が変わらないことを確かめるため。
    *   `js/edit/SnapshotAdapter.js`・`js/core/HistoryManager.js` の typedef と冒頭：スナップショットに選択集合が入り、後の状態が `commitEdit` の時点で取られることを確かめるため（記録の中身を変えないため確定の後に選ぶ根拠）。
    *   `js/edit/GroupEditor.js` の `removeSelection` と冒頭・`js/edit/ClipboardController.js` の `canCut` まわり・`js/edit/PathJoiner.js`・`js/edit/ShapeOrderEditor.js`・`js/edit/ShapeAlignEditor.js`・`js/edit/ShapeInserter.js` の冒頭、`js/main.js` の `performJoin`・`performShapeAlign`・`performFlip`・`shortcutActions` の一部、`js/core/KeyboardShortcuts.js`・`js/core/GroupCommandRules.js`・`js/core/ItemListRules.js`・`js/core/CursorShapeRules.js` の Grep：「作成モードでは選択集合が空」の前提の洗い出しのため。
    *   `js/core/InputModes.js`：操作モードの値と `InputState` を確かめるため。
    *   `js/core/PointHitRules.js` の `classifyAnchorToolPointHit`・`js/core/PressActionRules.js` の `resolvePenPressAction`・`js/core/InputTracker.js` の `handleMouseDown` の (5-1)・`#classifyAnchorToolPoint`・`#beginAnchorConvert`・`test/core/PointHitRules.anchorTool.test.js` のテスト名：ペン＋`Alt` の当たりが選択の有無で変わらないようにする対処の置き場所を決めるため（発注者の決定：ペン＋`Alt` のふるまいを今のまま変えない）。
    *   `js/edit/StyleEyedropper.js` のクラスの JSDoc・`js/core/KeyboardShortcuts.js` の typedef の `invertSelection`：監査で指摘された「作成モードでは選択集合が空」の前提のコメントを確かめるため。
    *   `js/shapes/Path.js` の `getVertexHandleNames`・`getHandlePosition`・`getVertexIndexForHandle`：頂点のハンドル名の並び（番号の昇順）を確かめるため。
    *   `js/edit/ShapeStyleEditor.js` の冒頭と選択の読み方の Grep：オプションバーが操作モードを見ないことを確かめるため（REQ の範囲内）。
    *   `_log/res/261210_1809_RES_Interrupt_Snap_To_Grid_Position.md` の2〜3章：RES の書き方を前例に合わせるため。
*   **テストプレイで確かめること**：REQ の「テストプレイで確かめること」1〜10（描画・入力・配線は `node --test` で確かめられない）と、次の確認点。
    *   REQ の7の `P` は、ペン → 曲線ツール → 点のツールまでは選んだまま、点のツールから一回りしてペンへ戻ると選択が外れる（発注者の決定）。頂点の選択（`A`）で図形を選んでからペン・曲線ツールへ持ち替えても選択が外れる（今のまま）。
    *   描き終えてパスを選んだまま、ペン＋`Alt` で、そのパスの点と、手前に重なる選んでいない別のパスの点がある所を押すと、今どおり手前のパスの点が切り替わる。ペン＋`Alt` で点を切り替えても選択は変わらない。
    *   吸い付くだけの印（太い青の枠と中の白い点）が、白の四角の点と見分けられる太さか（目安3px。見にくければ `SNAP_INDICATOR_VERTEX_LINE_WIDTH` を変える）。
    *   描いたパスを選んだまま、コピー・切り取り・複製・`J`・重なり順のキー・選択の反転が、選択ツールで選んでいるときと同じに効く（REQ の「選択ツールで図形を選んでいるときと同じ」。矢印キーだけは効かない）。一覧の行をクリックすると選択が外れ、その行が描き込む先になる。
*   **（直した。通しの監査の指摘で `PathVertexEditor.js:28` をタスク9の追加として直した。`CanvasLibrary.js:167` は直さなくてよい）タスク9の Grep で見つけた範囲外の古い前提のコメント（以下は当時の記録）**：タスク10の確認の結果、`PathVertexEditor.js:28` は `select: true` が頂点の選択から呼ばれる説明で、「選択モード・頂点の選択モード以外では空」の言い回しが今の形（作成モードのペン・曲線ツールでも空でない場合がある）と食い違うため、直すなら「頂点の選択から呼ぶ。選択集合を作成モードで描いたパスの選択と食い違わせない」等の趣旨に直す軽微なコメント修正になる。`CanvasLibrary.js:167` は読み込み中（図形0個）の記述で、読み込み中は選択集合が空であることは今も正しいため直さなくてよい。元の記述：`js/edit/PathVertexEditor.js:28`（「選択集合の不変条件（選択モード・頂点の選択モード以外では空）を崩さない」）、`js/edit/CanvasLibrary.js:167`（「…選択集合が空のため…」の読み込み中の記述。読み込み中の話として正しい可能性が高く、確認が要る）。`js/core/RotationRules.js:125` の「選択モード以外では `collectScaleFrame` が `null`」は外枠の話で正しい。
