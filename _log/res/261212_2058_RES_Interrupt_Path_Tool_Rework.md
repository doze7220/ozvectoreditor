# RES: 作業計画・作業レポート (Interrupt) : パスツールの仕立て直し（頂点の選択で、点の切り替え・区間を押して点を入れる・点を入れる位置の印を行い、点の3つのツールを外す）
* 参照元REQ: `./_log/req/261212_2047_REQ_Interrupt_Path_Tool_Rework.md`

## 1. 作業目的
Graphite の「パスツール」を手本に、点の編集を頂点の選択（`A`）1つで、ツールを持ち替えずに行えるようにする。
*   頂点の選択で、パスの点をダブルクリックすると角⇔なめらかが切り替わる（ヒゲのある点はヒゲをしまって角に、ヒゲの無い角の点は前後の点を結ぶ向きに平行な一直線のヒゲを出してなめらかに）。
*   選んでいる直線・四角・パスの区間を押すと、そこに点が入る（形は変わらない）。押したまま引けば、その新しい点をすぐ動かせる。点を入れて動かすまでが取り消し1件。
*   選んでいる図形の区間の上にマウスを置くと、押したときに点が入る位置に、区間と直角の短い薄い青の線（印）を出す。
*   点の枠・選んでいる点の塗り・吸い付きの印の青を、配色の強調の青（ヒゲと同じ青）にそろえる。
*   左のツールバーから、点の追加・点の削除・点の切り替えの3つのツールを外し、`P` の順をペン → フリーハンド → 曲線ツール → ペンにする。使われなくなった処理・値・テストを消す。
*   変えないもの：`Delete`・`Backspace`・矢印キー・点とヒゲの先のドラッグ・頂点の選択とヒゲの先の `Alt`＋クリック／ドラッグ・ペンの `Alt`＋クリック・オプションバー（位置・分割）・分割と区間の削除・ほかのツール・作業データ・書き出し・外枠と範囲選択の矩形とグラデーションのハンドルの色・マウスカーソルの形・アイコン。

## 2. アーキテクチャ設計

### 最初に決めること：判定・計算・状態をどこに置くか
| もの | 置き場所 | 理由 |
| --- | --- | --- |
| 区間を押して点を入れるか（押下の表の行） | `core/PressActionRules.resolveVertexPressAction`（第6引数 `insertion` を足す） | 頂点の選択の押下の表の正本。印を出す条件も「押したときに点が入る条件と同じ」なので、同じ関数の結果から決める（二重化しない） |
| 点が入る位置の印を出すか | `core/VertexEditRules.resolveInsertionMarker`（新規） | 状態を持たない規則で `node --test` で確かめる。押下の表の結果（`insertVertex`）と、操作モード・入力状態・ドラッグ中か・`Space` を受けて決める |
| ダブルクリックで切り替える点 | `core/VertexEditRules.resolveDoubleClickToggleTarget`（新規。`resolveDoubleClickInsertTarget` は消す） | 同上。「2回とも今ある同じ点を押して、引かずに離したときだけ」を押下の控えの並びから決める |
| 点が入る位置・接線の向きの計算 | `shapes/PathVertexRules.locateVertexInsertion`（新規。`planVertexInsertion` と同じ非公開の計算を共有） | 点を入れる計算と印の位置・向きを1か所で求める |
| 自動でなめらかにするヒゲの計算 | `shapes/BezierHandle.smoothAnchorHandles`（新規） | ヒゲをしまう・引き出す計算（`retractAnchorHandles`・`pullAnchorHandles`）と同じ置き場 |
| 角⇔なめらかのどちらにするか（しまう ?? なめらかに）と新しいパスの組み立て | `shapes/AnchorConvertRules.planAnchorSmoothing`・`planAnchorToggle`（新規） | 区間の結果を `Path` にする所・切り替えられる図形の判定（`canConvertAnchor`）がここ |
| 1件の編集操作の手順 | `edit/PathVertexEditor`（`insertAt` の記録の持ち方を変える・`locateInsertionAt`・`toggleAnchorAt` を足す） | `edit/` は図形種別・操作モードを知らずに規則を組み合わせる |
| 押下の控え・印の控え（表示専用の状態）・1件にまとめる記録の並べ方 | `core/InputTracker` | ホバー・ドラッグの作業用フィールドの持ち主。計算・判定は持たず、規則と補助へ渡すだけ |
| 色の値 | `index.html` の配色の定義（`--color-vertex-handle`・`--color-insertion-marker` を足す） | 画面の配色の持ち主。`main.js` が起動時に読み、`CanvasManager.render` へ渡す（`CanvasManager` は色を持たない） |

### 要件1: 点のダブルクリックで角⇔なめらか
*   **計算（`shapes/BezierHandle.js`）**：`export function smoothAnchorHandles(data, index, segmentKinds)` を足す。引数を書き換えず、結果は引数と何も共有しない新しい区間の並び（`toJSON()` の `segments` の形）か `null`。
    *   `isValidAnchorConvertInput` が偽 → `null`。
    *   点 `index` の入る側・出る側の区間（`segmentIndexesOfAnchor`）のどちらかが無い（開いた線の端） → `null`。
    *   前の点 `prev = points[入る側の区間の始点]`、次の点 `next = points[(出る側の区間 + 1) % 点の数]`。`next − prev` の長さが `ZERO_HANDLE_LENGTH` 以下（向きが決まらない） → `null`。
    *   向き `u = (next − prev) / |next − prev|`。出る側の長さ `|next − anchor| / 3`、入る側の長さ `|anchor − prev| / 3`。両方 `ZERO_HANDLE_LENGTH` 以下 → `null`。
    *   出る側（長さが `ZERO_HANDLE_LENGTH` より長いときだけ）：先 `anchor + u × 出る側の長さ`。区間がヒゲを持たなければ `{ kind: segmentKinds.bezier, control1: 先, control2: next の座標 }`（反対の端は長さ0。`pullAnchorHandles` と同じ形）、持っていれば `control1` だけを置き換える。
    *   入る側（同じく）：先 `anchor − u × 入る側の長さ`。ヒゲを持たなければ `{ kind: segmentKinds.bezier, control1: prev の座標, control2: 先 }`、持っていれば `control2` だけを置き換える。
    *   ヒゲの有無は見ない（ヒゲのある点に使うかは呼び出し側が決める）。結果の点は `isSmoothAnchor` が真になる（判定はしない。判定は `isSmoothAnchor` だけ）。
*   **組み立て（`shapes/AnchorConvertRules.js`）**：
    *   `export function planAnchorSmoothing(shape, vertexIndex)`：`canConvertAnchor` が偽なら `null`。`smoothAnchorHandles(data, vertexIndex, SEGMENT_KINDS)` が `null` なら `null`、そうでなければ `buildWithSegments` の新しいパス（点・閉じているか・スタイルは同じ、`id` は `null`）。
    *   `export function planAnchorToggle(shape, vertexIndex)`：`planAnchorRetraction(shape, vertexIndex) ?? planAnchorSmoothing(shape, vertexIndex)`。ヒゲのある点（しまうヒゲがある）はしまう、しまうものが無い点はなめらかにする。パスでない・開いた線の端のヒゲの無い点・前後の点が同じ位置なら `null`。
*   **手順（`edit/PathVertexEditor.js`）**：`toggleAnchorAt(shapeId, handle)` を足す。図形が無い・`planAnchorToggle` が `null` なら記録先・モデルに触れず `false`。そうでなければ `beginEdit` → `#replaceForConvert(shapeId, handle, next, true)`（その図形だけ・その点だけを選ぶ）→ `commitEdit` で `true`（取り消し1件）。
*   **ダブルクリックの規則（`core/VertexEditRules.js`）**：`export function resolveDoubleClickToggleTarget({ mode, state, isDragging, clickSuppressed, hit, presses })` を足す。次をすべて満たすときだけ `{ shapeId: hit.handle.shapeId, handle: hit.handle.handle }`（新しいオブジェクト）、それ以外は `null`：
    *   `mode === OperationMode.VERTEX`・`state === InputState.IDLE`・`isDragging` が偽・`clickSuppressed` が偽・`hit` と `hit.handle` がある。
    *   `presses`（押下の控えの並び。古い順。各要素は `{ vertex: {shapeId, handle}|null }`）が2件以上あり、最後の2件の `vertex` がどちらも `null` でなく、どちらも `hit.handle` と `shapeId`・`handle` が同じ。
    *   引数を書き換えない。修飾キーは見ない（`presses` の作り方で決まる）。
*   **入力（`core/InputTracker.js`）**：
    *   作業用フィールド `#vertexPresses`（`Array<{vertex: {shapeId, handle}|null}>`。最大2件。作業データ・履歴・保存先に入れない）を足す。
    *   `handleMouseDown` の冒頭（`clearSuppressedClick` の直後）で、ボタン・モードによらず `{ vertex: null }` を1件足し、2件を超えたら古いものを捨てる。頂点の選択の枝で `dragSelectedVertices`・`selectVertexAndDrag` を始められた（`#beginLeftDrag` が真）ときだけ、その最後の1件の `vertex` を押した点（`{shapeId, handle}` の写し）にする。ほかの押下（点を入れる・`Alt` の切り替え・ヒゲの先・範囲選択・`Ctrl` で何も始めない・パン・ほかのモード）は `null` のまま。
    *   `DRAGGING_HANDLE` を閾値を超えて動かして離した（`#onLeftDragEnd` の `moved`）・中断した（`#onLeftDragCancel`）ときは、最後の1件の `vertex` を `null` にする。`setMode` で空にする。
    *   `handleDoubleClick` は `resolveDoubleClickToggleTarget` に `presses: this.#vertexPresses` などを渡し、点が返ったときだけ補助の `toggleAnchorAt(shapeId, handle)` を呼ぶ。区間のダブルクリックで点を足す今の操作（`insertVertexAt` の呼び出し）は消す。
    *   この作り方で：区間のダブルクリックは1回目の押下で点が入り（`vertex: null`）、2回目は入れた点の押下になるので切り替わらない。どちらかの押下で閾値を超えて引いたときも切り替わらない。`Ctrl`・`Alt` でのダブルクリックは、どちらかの押下が `dragSelectedVertices`・`selectVertexAndDrag` にならないので切り替わらない（5章に書く）。
*   **補助（`InputAssist`）**：`toggleAnchorAt: (shapeId, handle) => boolean` を足す（既定は常に `false`）。`main.js` は `pathVertexEditor.toggleAnchorAt` へ渡すだけ。

### 要件2: 区間を押して点を入れる
*   **位置の計算（`shapes/PathVertexRules.js`）**：`planVertexInsertion` の中身（図形の種類の判定・輪郭の元・`findNearestSegmentLocation`・`t` が0か1なら入れない・直線の区間の点／曲線の区間の de Casteljau の分割）を、非公開の関数 `resolveInsertion(shape, point, tolerance)`（`{ source, index, newPoint, replacement, tangent }` か `null`）へ移し、`planVertexInsertion` はその結果からパスを組み立てるだけにする（結果は今と同じ）。
    *   `tangent`（その位置の区間の接線の向き。長さ1）：直線の区間は `b − a`。曲線の区間は分割の `second.control1 − first.control2`（分けた点の接線）、その長さが `TANGENT_ZERO_LENGTH`（新しい定数 `1e-9`）以下なら `b − a`。それも `TANGENT_ZERO_LENGTH` 以下なら `null`。
    *   `export function locateVertexInsertion(shape, point, tolerance)` を足す：`resolveInsertion` が `null` なら `null`、そうでなければ `{ point: 入る点の写し, tangent: 向きの写しか null }`。点を入れない所（円・弧・許容幅の外・区間の端）は `planVertexInsertion` と同じく `null`。
*   **手順（`edit/PathVertexEditor.js`）**：
    *   `insertAt(shapeId, point, tolerance)` の約束を変える：**記録先に触れない**（呼び出し側 `InputTracker` が開いた編集操作の中で呼ぶ）。足せたら `replaceShape(…, { keepId: true, select: true })` → `setSelectedVertices([足した点])` の後、足した点 `{ shapeId, handle }`（新しいオブジェクト）を返す。足せない（図形が無い・変えられない・`planVertexInsertion` が `null`）ときはモデルに触れず `null`。足した点のハンドル名が得られないとき（通らない退避）は置き換えた後で頂点の選択を空にして `null`。
    *   `locateInsertionAt(shapeId, point, tolerance)` を足す：変えられる図形から探し、無ければ `null`、あれば `locateVertexInsertion` の結果（純粋な照会。図形・選択・履歴を変えない）。
*   **押下の表（`core/PressActionRules.js`）**：
    *   typedef `InsertionLocation` を足す：`{ point: {x, y}, tangent: ({x, y}|null) }`（点が入る位置（ワールド座標）とその位置の区間の接線の向き（長さ1。決まらなければ `null`）。作るのは補助（実体は `PathVertexEditor.locateInsertionAt`）で、このファイルは計算しない）。
    *   typedef `VertexPressAction` に `{ type: 'insertVertex', shapeId: string, location: InsertionLocation }` を足す。
    *   `resolveVertexPressAction(hit, isVertexSelected, additive, bezierHandle = null, convert = false, insertion = null)`。`insertion` は `{ isSelected: (shapeId) => boolean, locate: (shapeId) => (InsertionLocation|null) }` か `null`。判定の順（上の行が優先）：
        1. ヒゲの先あり → `dragBezierHandle`（今のまま）
        2. 点あり・`convert` → `convertAnchor`（`selects: true`。今のまま）
        3. 点あり・その点が選ばれている → `dragSelectedVertices`（今のまま）
        4. 点あり・選ばれていない・`additive` 偽 → `selectVertexAndDrag`（今のまま）
        5. 点あり・選ばれていない・`additive` 真 → `null`（今のまま）
        6. **点なし・`insertion` あり・`additive` 偽・`hit.bodyId` あり・`insertion.isSelected(hit.bodyId)` 真・`insertion.locate(hit.bodyId)` が `null` でない → `{ type: 'insertVertex', shapeId: hit.bodyId, location: locate の結果そのもの }`**（`convert`＝`Alt` は見ない）
        7. それ以外（本体の上・空白・`Ctrl`・選んでいない図形の区間・塗りの内側・円と弧の輪郭・区間の端） → `marquee`（今のまま）
    *   `insertion.isSelected` を呼ぶのは行6の手前の条件（点なし・ヒゲの先なし・`insertion` あり・`additive` 偽・`bodyId` あり）がそろったときだけで1回、`locate` は `isSelected` が真のときだけで1回。`insertion` 省略・`null` は今のふるまい（行7）。
*   **入力（`core/InputTracker.js`）**：
    *   非公開メソッド `#vertexInsertionQuery(point)` を足す：`{ isSelected: (id) => this.model.isSelected(id), locate: (shapeId) => this.#inputAssist.locateVertexInsertion(shapeId, point, this.#getWorldHitTolerance()) }` を返すだけ（押下と mousemove で共有）。
    *   `handleMouseDown` の頂点の選択の枝で、`resolveVertexPressAction` の第6引数に `#vertexInsertionQuery(point)` を渡す。`insertVertex` なら非公開メソッド `#beginVertexInsertion(event, point, action)`：
        1. `this.#editRecorder.beginEdit()`
        2. `const inserted = this.#inputAssist.insertVertexAt(action.shapeId, point, this.#getWorldHitTolerance())`
        3. `inserted === null` なら `commitEdit()` して終える（何も変わらなければ記録されない）。
        4. `this.#isEditOpen = true` にしてから `#beginLeftDrag(event, InputState.DRAGGING_HANDLE, point, inserted, true)`（第5引数＝離した後の click を動かしたかによらず抑止する）。開始できなければ `commitEdit()`・`#isEditOpen = false`。
    *   `#beginLeftDrag(event, nextState, point, target = null, suppressClickAlways = false)`：`suppressClick` は `nextState === PULLING_ANCHOR_HANDLES || suppressClickAlways` なら `'always'`、それ以外は `'whenMoved'`。
    *   `#onLeftDragStart` の `beginEdit` を呼ぶ行（MOVING_SELECTION・DRAGGING_HANDLE・…）は、`#isEditOpen` が既に真なら `beginEdit` を呼ばない（点を入れる押下で開いた編集操作を続ける）。
    *   引く・離すは今の頂点のドラッグ（`DRAGGING_HANDLE`）のまま（スナップ・吸い付き・`Shift` も同じ）。離す・中断で `#finishLeftDrag` が `commitEdit` する → 点を入れてから離すまでが1件。引かずに離しても1件（点を入れただけ）。
*   **補助（`InputAssist`）**：
    *   `insertVertexAt: (shapeId, point, tolerance) => ({shapeId, handle}|null)` に約束を変える（記録しない。開いた編集操作の中で呼ぶ）。既定は常に `null`。
    *   `locateVertexInsertion: (shapeId, point, tolerance) => (InsertionLocation|null)` を足す（純粋な照会。既定は常に `null`）。
    *   `main.js` は `pathVertexEditor.insertAt`・`pathVertexEditor.locateInsertionAt` へ渡すだけ。

### 要件3: 点が入る位置の印
*   **規則（`core/VertexEditRules.js`）**：`export function resolveInsertionMarker({ mode, state, isDragging, isSpacePressed, action })`。`mode === VERTEX`・`state === IDLE`・`isDragging` 偽・`isSpacePressed` 偽・`action` が `{ type: 'insertVertex' }` で `action.location.tangent` が `null` でない → `{ point: {x, y}, tangent: {x, y} }`（新しいオブジェクト）。それ以外は `null`。引数を書き換えない。
*   **入力（`core/InputTracker.js`）**：
    *   表示専用の作業用フィールド `#insertionMarker`（`{point, tangent}|null`。作業データ・履歴・保存先・`VectorModel` に入れない）と、照会 `getInsertionMarkerView()`（写しか `null`。呼び出し元は `main.js` の `renderCurrentState` だけ）を足す。
    *   非公開メソッド `#setInsertionMarker(next)`：今の値と同じ（どちらも `null`、または `point`・`tangent` の x・y がすべて同じ）なら何もしない。違えば入れて、補助の `notifyInsertionMarkerChange()` を呼ぶ。
    *   `handleMouseMove` の頂点の選択の枝（IDLE・ドラッグのセッションなし）：今の `#findBezierHandle(point)` の結果を変数にしてカーソルへ渡し、同じ当たり・ヒゲの先・`hasCtrlModifier(event)`・`Boolean(event.altKey)`・`#vertexInsertionQuery(point)` で `resolveVertexPressAction` を呼び、その結果を `resolveInsertionMarker` に渡した値を `#setInsertionMarker` へ入れる（`Ctrl` はその mousemove で見る）。
    *   消す所（`#setInsertionMarker(null)`）：`handleMouseDown` の冒頭（押したら消える。ドラッグ・範囲選択・パン中は出ない）、`setMode`（モードの切り替え）、新しく購読するキャンバスの `mouseleave`（公開のハンドラ `handleMouseLeave`。キャンバスの外へ出たら消す。ホバーの強調は今どおり解除しない）、`#handleSpaceKeyDown` で押下状態にしたとき（押せばパンになるため）。
*   **補助（`InputAssist`）**：`notifyInsertionMarkerChange: () => void` を足す（既定は何もしない）。`main.js` は `renderCurrentState()` を呼ぶ（`notifyFreehandTraceChange` と同じ形）。
*   **描画（`core/CanvasManager.js`）**：`render` の引数に `insertionMarker = null`（`{point, tangent}`）・`insertionMarkerColor = ''` を足す。下絵の枠（4-2）の後・ヒゲの線（4-3）の前に、`point` を真ん中に、`tangent` に直角な向き `(−tangent.y, tangent.x)` の線を、長さ `INSERTION_MARKER_LENGTH`（12）/倍率・太さ `INSERTION_MARKER_LINE_WIDTH`（1）/倍率で描く（画面上一定）。倍率が正の有限値でない・色が空・`insertionMarker` か `tangent` が無いときは描かない。状態・図形種別は判定しない。
*   **色**：`index.html` の配色の定義に `--color-insertion-marker: color-mix(in srgb, var(--color-accent) 50%, transparent);`（強調の青 `--color-accent` を指し、それを不透明度50%にした薄い青。値を直に書かないので `--color-accent` を変えれば印の色も付いてくる。50% は目安でテストプレイで変えてよい）を足し、`main.js` が起動時に今のヒゲの色と同じく `getPropertyValue(...).trim()` で読んで `render` へ渡すだけにする（`main.js` で色を計算しない）。

### 要件4: 点の青を配色の青にそろえる
*   `index.html` の配色の定義に `--color-vertex-handle: var(--color-accent);`（頂点の選択の点の枠・選んだ点の塗り・吸い付きの印・下絵の角のハンドルの枠）を足す。配色の定義の直前のコメントの「main.js が読む色」の項と「キャンバスの中の色」の例外の項に、頂点のハンドルの色・点が入る位置の印の色を足す。
*   `main.js` が起動時に `--color-vertex-handle`・`--color-insertion-marker` を読み（`--color-bezier-handle` と同じ書き方）、`renderCurrentState` が `vertexHandleColor`・`insertionMarkerColor` として渡す。
*   `CanvasManager`：
    *   定数 `VERTEX_HANDLE_SELECTED_FILL_COLOR`・`VERTEX_HANDLE_STROKE_COLOR`・`SNAP_INDICATOR_FILL_COLOR`・`SNAP_INDICATOR_STROKE_COLOR` を消し、`render` の引数 `vertexHandleColor = ''` を足す。
    *   `#drawVertexHandles(vertexHandles, scale, color)`：枠と選んだ点の塗りを `color`、選んでいない点の塗りは `VERTEX_HANDLE_FILL_COLOR`（白）のまま。色が空なら描かない。`vertexHandles`・`draftVertexHandles` の両方に同じ色を渡す。
    *   `#drawSnapIndicator(point, scale, vertex, color)`：結合する吸い付きの塗りと枠・吸い付くだけの枠を `color`、吸い付くだけの中の白は `SNAP_INDICATOR_VERTEX_FILL_COLOR` のまま。色が空なら描かない。
    *   `#drawScaleFrame` のハンドルの枠は `SCALE_FRAME_STROKE_COLOR`（今と同じ `#4a90e2`）にする（外枠の色は変えない）。
    *   `#drawUnderlayFrame(underlay, viewScale, strokeColor, handleColor)`：角のハンドルの枠を `handleColor`（`vertexHandleColor`）にする（REQ で同じ青になってよいとされた所）。`handleColor` が空ならハンドルを描かない。
    *   `COLOR_SCHEMES` の JSDoc・先頭の責務定義の2行目・`render` の JSDoc を、色の受け取り方に合わせて直す。範囲選択の矩形・外枠・グラデーションの色は変えない。

### 要件5: 点の3つのツールを外す
**消すもの**
| ファイル | 消すもの |
| --- | --- |
| `index.html` | `#tool-add-anchor`・`#tool-delete-anchor`・`#tool-convert-anchor` のボタン。`.tool-palette-group` の直前のコメントの「点の追加・点の削除・点の切り替え」 |
| `js/main.js` | `AnchorTool` の import、`applyAnchorTool`・`selectAnchorTool`、`toolActions` の3行、`resolveCurrentTool` の `inputTracker.getAnchorTool()`、補助の `insertAnchorAt`・`removeAnchorAt` の行、それらに触れるコメント |
| `js/core/ToolRules.js` | `TOOL_IDS` の3つ、`resolveActiveTool` の第4引数 `anchorTool`、`PEN_FAMILY_TOOL_IDS` の3つ、`AnchorTool` の import |
| `js/core/OptionBarGroupRules.js` | `GROUPS_BY_TOOL` の3行、`AnchorTool` の import |
| `js/core/InputModes.js` | `AnchorTool` |
| `js/core/PressActionRules.js` | `resolveAnchorToolPressAction`、`VertexPressAction` の `insertAnchor`・`removeAnchor`・`breakSmooth`、`AnchorTool` の import |
| `js/core/InputTracker.js` | `#anchorTool`・`setAnchorTool`・`getAnchorTool`・`setMode` の戻し、押下・click の点のツールの枝、`resolveAnchorToolPressAction`・`AnchorTool` の import、補助の `insertAnchorAt`・`removeAnchorAt`（typedef・既定・包み）、`#bezierHandleDrag` の `breakSmooth` と `#beginBezierHandleDrag` の第4引数、区間のダブルクリックで点を足す処理 |
| `js/core/VertexEditRules.js` | `resolveDoubleClickInsertTarget`（`resolveDoubleClickToggleTarget` に置き換え） |
| `js/edit/PathVertexEditor.js` | `insertAnchorAt`・`removeAnchorAt`・`#insertInto`（`insertAt` へ戻す）・`#applyRemovalPlan` の `select` 引数（呼ぶのは `removeSelectedVertices` の `false` だけになる）、`isAnchorToolShape` の import |
| `js/shapes/PathVertexRules.js` | `isAnchorToolShape`、`outlineSourceOf` の JSDoc の「点のツールが効く図形（`isAnchorToolShape`）」 |
| テスト | `test/shapes/PathVertexRules.anchorTool.test.js`（削除）、`test/core/PressActionRules.test.js` の `resolveAnchorToolPressAction`、`test/core/InputModes.test.js` の `AnchorTool`、`test/core/ToolRules.test.js`・`test/core/OptionBarGroupRules.test.js` の点のツールの期待、`test/edit/PathVertexEditor.anchorTools.test.js` の `insertAnchorAt`・`removeAnchorAt`、`test/core/VertexEditRules.test.js` の `resolveDoubleClickInsertTarget` |

**残すもの（新しい操作・残す操作が使う）**：`PathVertexEditor.insertAt`（約束を変える）・`retractAnchorAt`（頂点の選択・ペンの `Alt`＋クリック）・`beginAnchorPull`〜`endAnchorPull`（`Alt`＋ドラッグ）・`canConvertAnchorAt`（ペンの `Alt` の入口）、`PathVertexRules.planVertexInsertion`・`findNearestSegmentLocation`・`outlineSourceOf`、`AnchorConvertRules` の3関数、`BezierHandle` の `isSmoothAnchor`・`retractAnchorHandles`・`pullAnchorHandles`、`PressActionRules.resolvePenPressAction`、`InputState.PULLING_ANCHOR_HANDLES`（説明を直す）、`InputTracker` の `#beginAnchorConvert`・`#anchorPull`・`#applyAnchorPullUpdate`・`#endAnchorPullIfPulling`。

**名前を変えるもの（理由：点のツールが無くなった後に、名前に無い概念が残ると読み手が点のツールを探してしまう。使い手はペンの `Alt` の入口だけになる）**
*   `PointHitRules.classifyAnchorToolPointHit` → `classifyPenAltPointHit`（先頭の責務定義・JSDoc も「ペンの `Alt` の入口の当たり分類」に直す）。
*   `InputTracker#classifyAnchorToolPoint(point, treatsAsUnselected = false)` → `#classifyPenAltPoint(point)`（呼ぶのはペンの `Alt` の入口だけになり、常に「何も選んでいない」とみなすので第2引数を消す）。
*   `test/core/PointHitRules.anchorTool.test.js` → `test/core/PointHitRules.penAlt.test.js`（中身は呼ぶ名前と先頭の責務定義だけ直す）。
*   `test/edit/PathVertexEditor.anchorTools.test.js` → `test/edit/PathVertexEditor.anchorConvert.test.js`（点の切り替えの手順・照会のテストの置き場。`toggleAnchorAt` のテストもここに足す）。
*   名前を変えないもの：`canConvertAnchorAt`・`AnchorConvertRules`・`PULLING_ANCHOR_HANDLES`・`retractAnchorAt`・`*AnchorPull`（どれも「点の切り替え」の語で、点のツールを指さない）。

**`P` の順**：`PEN_FAMILY_TOOL_IDS` を `[PEN_SHAPE_TYPE, FREEHAND_SHAPE_TYPE, CURVE_SHAPE_TYPE]`。表の外からはペン（`resolvePenFamilyTool` は変えない）。ボタンの `title` の `P` の表記は変えない。
**オプションバー**：`GROUPS_BY_TOOL` の `[OperationMode.VERTEX]: ['position', 'split']` は今のまま。

### 要件6: 変えないこと
*   `resolvePressAction`・`resolveGradientPressAction`・`resolvePenPressAction` の表、`resolveDeleteRoute`、`removeSelectedVertices` の手順、`CursorShapeRules`、アイコン、`HistoryManager`、`DocumentSerializer`、`VectorModel` の公開メソッド、作業データの形式、書き出し、外枠・範囲選択の矩形・グラデーションのハンドルの色（`#4a90e2` の定数のまま）。

### 自動テスト
*   `test/shapes/BezierHandle.test.js`：`smoothAnchorHandles`（直線どうしの点 → 両側が `bezier` になり、出る側・入る側の先が前後の点を結ぶ向きで長さが隣までの距離の1/3、反対の端の引っ張る点は端の点と同じ座標、`isSmoothAnchor` が真／片側が曲線の区間 → その区間の反対の端の引っ張る点を変えない／閉じたパスの点0・最後の点（折り返し）／開いた線の端 → `null`／前後の点が同じ位置 → `null`／不正な番号 → `null`／引数を書き換えない）。
*   `test/shapes/AnchorConvertRules.test.js`：`planAnchorSmoothing`（新しいパス・スタイルが同じ・`id` は `null`・区間は `smoothAnchorHandles` と同じ／直線の図形・四角・円・開いた線の端は `null`）、`planAnchorToggle`（ヒゲのある点 → `planAnchorRetraction` と同じ／ヒゲの無い点 → `planAnchorSmoothing` と同じ／直線どうしの点に2回当てると元の区間（すべて `line`）に戻る／パスでない・端のヒゲの無い点は `null`）。
*   `test/shapes/PathVertexRules.insert.test.js`：`locateVertexInsertion`（`point` が `planVertexInsertion` の足した点と同じ／直線の区間の `tangent` が `a → b` の向きで長さ1／四角の辺・直線の図形／曲線の区間の `tangent` が長さ1で分割の引っ張る点の向き／円・弧・許容幅の外・区間の端は `null`／引数を書き換えない）。`planVertexInsertion` の今のテストはそのまま通す。
*   `test/core/PressActionRules.test.js`：`resolveVertexPressAction` の第6引数（行6の条件ごと・`Ctrl` で `marquee`・選んでいない図形で `locate` を呼ばない・`locate` が `null` で `marquee`・点とヒゲの先の行が先で `isSelected`・`locate` を呼ばない・`convert` が真でも `insertVertex`・省略は今のまま・呼ぶ回数・`location` はそのもの）。
*   `test/core/VertexEditRules.test.js`：`resolveDoubleClickToggleTarget`（条件ごと）、`resolveInsertionMarker`（条件ごと・新しいオブジェクト・引数を書き換えない）。
*   `test/edit/PathVertexEditor.test.js`・`test/edit/PathVertexEditor.anchorConvert.test.js`・`test/edit/PathVertexEditor.items.test.js` ほか：2章要件2・1の手順のとおり（タスク7）。
*   `InputTracker`・`CanvasManager`・`main.js`・`index.html` にはテストを置かない（押下の振り分け・1件の記録の並べ方・印の見た目・色はテストプレイで確かめる）。

### タスクの分け方（各タスクの終わりで `node --test` が `fail 0`、`node tools/check-rules.js` が終了コード0、画面が開ける）
1 画面と切り替えの経路から3つのツールを外す（ボタン・`main.js`・`ToolRules`・`OptionBarGroupRules`。`InputTracker` の点のツールは呼ばれなくなるだけで残る）→ 2 入力・押下の表・値の定義から点のツールを外す → 3 編集の手順・形の計算の点のツール専用のものを外す → 4 ペンの `Alt` の入口の当たり分類の名前を直す → 5 なめらかにする計算と切り替えの組み立て → 6 点が入る位置と向きの照会 → 7 編集の手順の口（`insertAt` の記録の持ち方の変更を含む）→ 8 押下の表の行とダブルクリック・印の規則（`resolveDoubleClickInsertTarget` はまだ残す）→ 9 区間を押して点を入れる入力 → 10 印の控えと出し消し → 11 点の色と印の描画 → 12 点のダブルクリックで角⇔なめらか（古い規則を消す）→ 13 JSDoc の確認 → 14 開発資料の反映。
*   途中の状態（テストプレイはしない）：タスク7〜11の間、区間のダブルクリックの古い経路（`insertVertexAt`）は記録しない形で残る（タスク9以降は1回目の押下で点が入り、ダブルクリックの当たりが点になるので、古い経路は実際には点を足さない）。タスク12で消す。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`（押下の表・ダブルクリックと印の規則・値の定義・ツールの規則・オプションバーの規則・当たり分類・入力・描画）、`./js/edit/`（点の編集の手順）、`./js/shapes/`（なめらかにする計算・切り替えの組み立て・点が入る位置の計算）、`./js/main.js`・`./index.html`（配線・ボタン・配色）、`./test/`。
*   **関連する論理クラス**:
    *   更新：`PressActionRules`・`VertexEditRules`・`InputModes`・`ToolRules`・`OptionBarGroupRules`・`PointHitRules`・`InputTracker`・`CanvasManager`（core）、`PathVertexEditor`（edit）、`BezierHandle`・`AnchorConvertRules`・`PathVertexRules`（shapes）、`main.js`、`index.html`。
    *   新規のファイル：なし（テストのファイル名の変更が2つ）。
    *   読むだけ：`PenHandleRules`（点のツールの語は無い。変えない）、`Line`・`Rect`・`Ellipse`・`Path`（点のツールの語を含むコメントは無い。変えない）、`HistoryManager`（`beginEdit` は入れ子にできない＝呼び出し側の並べ方で1件にする根拠）、`CanvasCursorTracker`（`mouseleave` の購読の前例）、`DragTracker`（`suppressClick`）、`tools/check-rules.js`（import の向き）。

### 参照する責務
*   **層の地図・import の向き（`PROJECT_ARCHITECTURE.md` 1章から抜粋）**：
    *   本線は `main.js → edit/ → io/ → core/ → shapes/` の一方向。`js/` の実行時の import に循環は無い。
    *   表の行：`js/main.js -> js/edit/ js/io/ js/core/ js/palette/ js/wiring/`／`js/edit/ -> js/core/  出元だけ: … PathVertexEditor …`／`js/edit/ -> js/shapes/  出元だけ: … PathVertexEditor …`／`js/core/ -> js/core/`／`js/core/ -> js/shapes/  出元だけ: ShapeFactory`（と `RotationRules` の行）／`js/shapes/ -> js/shapes/`／`test/ -> js/ node:`。**本計画では表の行を変えない。** `core/` の JSDoc の型参照で `shapes/` を指さない（`InsertionLocation` は `core/PressActionRules` に typedef として書く）。
    *   `core/`：規則が import するのは `InputModes` の値・`ShapeFactory` か、ほかの規則のファイルだけ。規則が状態を持つクラスを import しない。`InputTracker` が生成して持つ `DragTracker` を import する向きは許される。
    *   `edit/`：DOM・図形種別の分岐・図形固有のプロパティ名・操作モードを知らず、`InputTracker` に依存しない。`core/` から使うのは規則のファイルだけ。`VectorModel`・履歴の口は注入で受け取る。
    *   `shapes/`：規則のファイルが図形クラス・ほかの規則のファイルを import する。`BezierHandle.js` は何も import しない（`Path.js` が import するため）。
    *   テスト：`main.js`・`InputTracker`・`CanvasManager` にはテストを置かない。テストのためにソースを変えない。`node:test`・`node:assert/strict` だけ。図形の `id` は公開プロパティへ直接代入。
*   **責務の持ち主（2章から抜粋）**：
    *   画面の配色（色の値） → `index.html` の配色の定義（色だけを持つ `:root` のカスタムプロパティ）だけ（`CanvasManager` は色の値を持たない。`main.js` が読んで渡す）。
    *   履歴の積み方 → `HistoryManager` の `beginEdit`・`commitEdit` だけ（変えない。呼び出し側の並べ方で1件にする）。
    *   再描画・UI同期のきっかけ → `main.js` の `renderCurrentState` と各 `sync*` 関数・`applyMode`・`applyShapeType`・`applyAnchorTool` だけ（本計画で `applyAnchorTool` が無くなる）。
    *   オプションバーのまとまりの出す・隠す → `OptionBarGroupRules.resolveOptionBarGroupVisibility` だけ。
    *   パスの頂点が「なめらか」か「角」かの判定 → `BezierHandle.isSmoothAnchor` だけ（なめらかにする計算・切り替えは判定を写さない）。
    *   四角・直線をパスの形に読み替える式 → `PathVertexRules.outlineSourceOf`（円・弧は `EllipseBezier`）。
    *   `P` で切り替えるツールの仲間の順 → `ToolRules` の仲間の順の表だけ。
    *   用語：吸い付き（結合する吸い付き・吸い付くだけ）とスナップ（丸め）を混ぜない。
*   **各ファイルの先頭の責務定義（抜粋）**：
    *   `PressActionRules.js`：選択・頂点の選択（点のツールを含む）・グラデーションのモードと、図形作成のモードのペンの押下で、何の操作を始めるかを当たり分類の結果から決める判定表。importは`InputModes`の値だけ。→ 点のツールの語を消し、頂点の選択の区間を押して点を入れる行を足す（import は無くなる）。
    *   `VertexEditRules.js`：頂点の選択のダブルクリックで点を足す相手の決め方と、削除の入口の振り分け。importは`InputModes`のみ。点の足し方・消し方・表示倍率・許容幅を知らない。→ ダブルクリックで切り替える点の決め方・点が入る位置の印を出すかと、削除の入口の振り分けにする。
    *   `PointHitRules.js`：選択・頂点の選択のモードと、点のツール・ペンの`Alt`の入口の当たり分類の規則。→ 点のツールの語を消す。
    *   `InputModes.js`：入力の状態・操作モード・点のツールの値の定義だけ。→ 点のツールを消す。
    *   `ToolRules.js`：ツールの識別子と、押し込みの表示にするツールと、`P`で切り替えるツールの仲間の順を求める規則。→ 点のツールを消す。
    *   `OptionBarGroupRules.js`：オプションバーのまとまりの一覧と、今のツールから出すまとまりを求める規則。DOMに触れない。
    *   `InputTracker.js`：ユーザー入力の解釈とModelへの反映、状態依存の操作の公開、編集操作の開始・確定の通知、カーソル形状の適用。判定・計算は規則と注入の補助へ渡す。`edit/`をimportしない。図形種別の分岐を持たない。
    *   `CanvasManager.js`：Canvas要素への純粋な描画処理のみ。描画変換・配色は引数から毎フレーム設定し、状態は保持しない（下絵の枠の色・ヒゲの色は引数の色の値）。→ 頂点のハンドルの色・印の色も引数の色の値にする。
    *   `PathVertexEditor.js`：点の追加・削除・切り替え（ヒゲをしまう・引き出す）を規則でそれぞれ1件の編集操作として行う手順と、削除・切り替えができるかの照会。DOM・操作モードの解釈・図形種別の判定・ハンドル名の形式を持たない。→ 点を入れる手順は記録を呼び出し側が挟む形にし、点が入る位置の照会・角⇔なめらかの切り替えを足す。
    *   `PathVertexRules.js`：輪郭の元への読み替えと、頂点の追加・削除の規則（区間の上の最も近い位置・曲がり方を持つ区間の分割・点を足した／消した新しい図形の組み立て）。モデル・履歴・選択・操作モード・表示倍率を知らない。→ 点が入る位置と接線の向きを足す。
    *   `AnchorConvertRules.js`：点の切り替え（ヒゲをしまう・一直線に引き出す）を当てた新しいパスの組み立てと、切り替えられる図形の判定。→ 自動でなめらかにする・角⇔なめらかの切り替えを足す。
    *   `BezierHandle.js`：ヒゲを読み・引いた結果と点の切り替え（しまう・引き出す）の区間の並び、点の種類の判定。何もimportしない。→ 自動でなめらかにする区間の並びを足す。
    *   `main.js`：エントリポイント。生成・注入・同期のみで判定を持たない。
    *   `index.html` の配色の定義：画面の色の唯一の定義箇所。色を足すときは役割の名前（`--color-` で始める）を足し、キャンバスの色は `main.js` が起動時に読んで `CanvasManager.render` へ渡す。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   2章「再描画・UI同期のきっかけ」の行：「`applyMode`・`applyShapeType`・`applyAnchorTool` だけ」から `applyAnchorTool` を消す（「`applyMode`・`applyShapeType` だけ」）。
*   3章「細則の置き場」：「点のツール・ペンの `Alt` の入口の押下の判定の表 → 同ファイルの `resolveAnchorToolPressAction`・`resolvePenPressAction`」を「ペンの `Alt` の入口の押下の判定の表 → 同ファイルの `resolvePenPressAction`」にする。
*   1章の表・層の地図は変えない（新しい import の向きは無い）。

## 3. タスクリスト
*   [x] タスク1: 点の3つのツールを画面と切り替えの経路から外す（`index.html`・`main.js`・`ToolRules`・`OptionBarGroupRules`）
    *   **監査** : あり（ファイルをまたぐ削除。ボタンと `TOOL_IDS` の食い違いは起動時の警告になる）
    *   **対象ファイル** :
        *   `./index.html` :（更新）
        *   `./js/main.js` :（更新）
        *   `./js/core/ToolRules.js` :（更新）
        *   `./js/core/OptionBarGroupRules.js` :（更新）
        *   `./test/core/ToolRules.test.js` :（更新）
        *   `./test/core/OptionBarGroupRules.test.js` :（更新）
    *   **作業内容** :
        *   `index.html`：`#tool-add-anchor`・`#tool-delete-anchor`・`#tool-convert-anchor` のボタンを消し、`.tool-palette-group` の直前のコメントのまとまりの説明を「ペン・フリーハンド・曲線ツール」にする。ペン・フリーハンド・曲線ツールのボタンの `title` は変えない。
        *   `ToolRules.js`：`TOOL_IDS` から `AnchorTool` の3つ、`resolveActiveTool` から第4引数 `anchorTool`（頂点の選択なら常に `'vertex'`）、`PEN_FAMILY_TOOL_IDS` から3つを消し、`AnchorTool` の import を消す。先頭の責務定義・置き場所の理由のコメント・`TOOL_IDS`・`resolveActiveTool`・`PEN_FAMILY_TOOL_IDS`・`resolvePenFamilyTool` の JSDoc から点のツールの語を消し、順を「ペン → フリーハンド → 曲線ツール → ペン」と書く。
        *   `OptionBarGroupRules.js`：`GROUPS_BY_TOOL` の点のツールの3行と `AnchorTool` の import を消し、`GROUPS_BY_TOOL` の JSDoc のツールの列挙から点のツールを消す。
        *   `main.js`：`AnchorTool` の import、`applyAnchorTool`・`selectAnchorTool`、`toolActions` の3行、`resolveCurrentTool` の `inputTracker.getAnchorTool()` を消す。補助（第7引数）の `insertAnchorAt`・`removeAnchorAt` の行を消し、その直前のコメントを「頂点の選択・ペンの `Alt` の入口（ヒゲをしまう・引き出す・切り替えられる点の照会）の実体」にする。`resolveCurrentTool`・`syncToolPalette`・`toolActions`・`// 7.16.` の受け渡しのコメントから点のツールの語を消す（`InputTracker` の `setAnchorTool`・`getAnchorTool` はこのタスクでは残る＝呼ばれなくなるだけ）。
        *   テスト：`ToolRules.test.js` の `TOOL_IDS` の並び・`resolveActiveTool（点のツール）`・`resolvePenFamilyTool` の順と「ペンの仲間でない」の判定を新しい表に合わせる（ペン → フリーハンド → 曲線ツール → ペン）。`OptionBarGroupRules.test.js` の期待の表から点のツールの行と「点の3つのツールで、位置・分割が出る」を消す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク2: 入力・押下の表・値の定義から点のツールを外す（`InputTracker`・`PressActionRules`・`InputModes`）
    *   **監査** : あり（入力の枝の削除とファイルをまたぐ値の削除）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
        *   `./js/core/PressActionRules.js` :（更新）
        *   `./js/core/InputModes.js` :（更新）
        *   `./test/core/PressActionRules.test.js` :（更新）
        *   `./test/core/InputModes.test.js` :（更新）
    *   **作業内容** :
        *   `InputTracker.js`：`AnchorTool`・`resolveAnchorToolPressAction` の import、`#anchorTool`・`setAnchorTool`・`getAnchorTool`、`setMode` の `this.#anchorTool = null`、`handleMouseDown` の点のツールの枝、`handleClick` の点のツールの `return`、`handleDoubleClick` の `anchorTool` の受け渡しを消す。補助の `insertAnchorAt`・`removeAnchorAt` を typedef `InputAssist`・`NO_INPUT_ASSIST`・コンストラクタの包み・項目の列挙（クラス JSDoc・コンストラクタの `@param`）から消す。`#bezierHandleDrag` の `breakSmooth`（typedef・設定）、`#beginBezierHandleDrag` の第4引数、`#applyBezierHandleUpdate` の `drag.breakSmooth ||` を消す（`Alt` は追従のたびのイベントだけで読む。今の頂点の選択のふるまいと同じ）。
        *   `InputTracker.js` の JSDoc：先頭の責務定義（「頂点の選択のモードの点のツールとAltの入口」→「Altの入口（頂点の選択・ペン）」）、クラス JSDoc の点のツールの段落、`setMode`（「頂点の選択・点のツールから作成モード」）、`handleMouseDown`（(5a) の点のツールの文）、`handleClick`（点のツールの文）、`handleDoubleClick`（点のツールの文）、`#beginAnchorConvert`・`#beginBezierHandleDrag`・`#bezierHandleDrag`・`#anchorPull`・補助の `retractAnchorAt` の説明を、今の使われ方（頂点の選択の `Alt`・ペンの `Alt` の入口）に直す。`#classifyAnchorToolPoint` はタスク4で直すのでこのタスクでは触れない。
        *   `PressActionRules.js`：`resolveAnchorToolPressAction` と `AnchorTool` の import を消し、`VertexPressAction` から `insertAnchor`・`removeAnchor`・`breakSmooth` を消す。先頭の責務定義（「（点のツールを含む）」を消し、import は無くなるので「import しない」）・`resolvePressAction` の JSDoc の「変えるときは…だけを変える」の列挙・`resolveVertexPressAction`・`resolvePenPressAction` の JSDoc から点のツールの語を消す。
        *   `InputModes.js`：`AnchorTool` を消す。先頭の責務定義・置き場所の理由のコメント（値だけを使う側の列挙から `PressActionRules` を消す）・`PULLING_ANCHOR_HANDLES` の説明（「頂点の選択の`Alt`・ペンの`Alt`の入口で点を押してから離すまで」）を直す。
        *   テスト：`PressActionRules.test.js` の `resolveAnchorToolPressAction` の describe と import を消し、「breakSmoothは付けない」の題名を今の形に直す。`InputModes.test.js` の `AnchorTool` の describe と import を消す。
        *   `VertexEditRules.js` の `anchorTool` 引数はタスク12で関数ごと消すので、このタスクでは触れない（`InputTracker` が渡さなくなり、既定の `null` で今のふるまい）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク3: 点の編集の手順・形の計算から点のツール専用のものを外す（`PathVertexEditor`・`PathVertexRules`）
    *   **監査** : あり（ファイルをまたぐ削除・非公開の手順の付け替え）
    *   **対象ファイル** :
        *   `./js/edit/PathVertexEditor.js` :（更新）
        *   `./js/shapes/PathVertexRules.js` :（更新）
        *   `./test/shapes/PathVertexRules.anchorTool.test.js` :（削除）
        *   `./test/edit/PathVertexEditor.anchorTools.test.js` :（リネーム → `./test/edit/PathVertexEditor.anchorConvert.test.js`、更新）
    *   **作業内容** :
        *   `PathVertexEditor.js`：`insertAnchorAt`・`removeAnchorAt` と `isAnchorToolShape` の import を消す。`#insertInto` の中身を `insertAt` に戻す（このタスクでは `insertAt` の記録の持ち方は変えない）。`#applyRemovalPlan(plan, select)` の `select` を消し、置き換えは常に `select: false`（呼ぶのは `removeSelectedVertices` だけ）。クラス JSDoc の点のツールの項・追加の手順（`insertAnchorAt`）・削除の手順の `removeAnchorAt` の文・依存の制約の import の列挙を今の形に直す。`retractAnchorAt` の JSDoc の「点のツール（点の切り替え）：」を「頂点の選択・ペンの`Alt`の入口：」にする。
        *   `PathVertexRules.js`：`isAnchorToolShape` を消し、`outlineSourceOf` の JSDoc の「点のツールが効く図形（`isAnchorToolShape`）」を消す。
        *   テスト：`test/shapes/PathVertexRules.anchorTool.test.js` を削除する。`test/edit/PathVertexEditor.anchorTools.test.js` を `PathVertexEditor.anchorConvert.test.js` へリネームし（`git mv` は使わずファイルを作り直して古いファイルを消す）、`insertAnchorAt`・`removeAnchorAt` の describe と使わなくなった補助関数・import を消し、先頭の責務定義を「PathVertexEditorの点の切り替え（ヒゲをしまう・引き出す）の手順と照会（履歴の単位）」にする。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク4: ペンの `Alt` の入口の当たり分類の名前を直す（`PointHitRules`・`InputTracker`）
    *   **監査** : あり（ファイルをまたぐ名前の変更と引数の削除）
    *   **対象ファイル** :
        *   `./js/core/PointHitRules.js` :（更新）
        *   `./js/core/InputTracker.js` :（更新）
        *   `./js/core/PressActionRules.js` :（更新。JSDoc のみ）
        *   `./test/core/PointHitRules.anchorTool.test.js` :（リネーム → `./test/core/PointHitRules.penAlt.test.js`、更新）
    *   **作業内容** :
        *   `PointHitRules.js`：`classifyAnchorToolPointHit` を `classifyPenAltPointHit` にする（中身は変えない）。先頭の責務定義（3行以内）と JSDoc の「点のツール（点の追加・削除・切り替え）と」「点のツールでは選んでいない図形の頂点も対象」を「ペンの`Alt`の入口では選んでいない図形の頂点も対象」などの今の形にする。
        *   `InputTracker.js`：import を `classifyPenAltPointHit` にし、`#classifyAnchorToolPoint(point, treatsAsUnselected = false)` を `#classifyPenAltPoint(point)` にする（選択中かの照会は常に `() => false`。呼ぶのはペンの `Alt` の入口だけ）。呼び出し（`handleMouseDown` の (5-1)）と JSDoc（(5-1)・クラス JSDoc）を直す。
        *   `PressActionRules.js`：`resolvePenPressAction` の JSDoc の `classifyAnchorToolPointHit` を `classifyPenAltPointHit` にする。
        *   テスト：`test/core/PointHitRules.anchorTool.test.js` を `PointHitRules.penAlt.test.js` へリネームし（作り直して古いファイルを消す）、呼ぶ名前・先頭の責務定義・describe 名を直す（検証の中身は変えない）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク5: 自動でなめらかにする計算と、角⇔なめらかの切り替えの組み立て（`BezierHandle`・`AnchorConvertRules`）
    *   **監査** : あり（ヒゲの新しい計算）
    *   **対象ファイル** :
        *   `./js/shapes/BezierHandle.js` :（更新）
        *   `./js/shapes/AnchorConvertRules.js` :（更新）
        *   `./test/shapes/BezierHandle.test.js` :（更新）
        *   `./test/shapes/AnchorConvertRules.test.js` :（更新）
    *   **作業内容** :
        *   `BezierHandle.js`：2章「要件1」のとおり `export function smoothAnchorHandles(data, index, segmentKinds)` を足す（`isValidAnchorConvertInput`・`segmentIndexesOfAnchor`・`cloneSegments`・`hasHandles`・`ZERO_HANDLE_LENGTH` を使い、同じ計算を写さない）。JSDoc に返す値・`null` の場合・ヒゲの有無を見ないこと・`segmentKinds` を引数で受ける理由（`retractAnchorHandles` と同じ）を書く。先頭の責務定義（3行以内）に「自動でなめらかにする」を足す。
        *   `AnchorConvertRules.js`：2章「要件1」のとおり `planAnchorSmoothing`・`planAnchorToggle` を足す。先頭の責務定義（3行以内）に「自動でなめらかにする・角⇔なめらかの切り替え（しまうものがあればしまい、無ければなめらかにする）」を足す。
        *   テストを書く（2章「自動テスト」の `BezierHandle.test.js`・`AnchorConvertRules.test.js` の項目）。先頭の責務定義に `smoothAnchorHandles`・`planAnchorSmoothing`・`planAnchorToggle` を足す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク6: 点が入る位置と向きの照会（`PathVertexRules.locateVertexInsertion`）
    *   **監査** : あり（点を入れる計算の切り出しと新しい照会）
    *   **対象ファイル** :
        *   `./js/shapes/PathVertexRules.js` :（更新）
        *   `./test/shapes/PathVertexRules.insert.test.js` :（更新）
    *   **作業内容** :
        *   2章「要件2」のとおり、`planVertexInsertion` の計算を非公開の `resolveInsertion` へ移し（`planVertexInsertion` の結果・JSDoc の約束は変えない）、`tangent` を求め、`export function locateVertexInsertion(shape, point, tolerance)` を足す。定数 `TANGENT_ZERO_LENGTH`（`1e-9`）に JSDoc（理由：分けた点の引っ張る点が重なると向きが決まらないため）を付ける。typedef（例 `VertexInsertionLocation`：`point`・`tangent`）を書く。`locateVertexInsertion` の JSDoc に「点を入れる位置と印の位置・向きを同じ計算から求めるための口（使う側は `edit/PathVertexEditor.locateInsertionAt`）」を書く。
        *   先頭の責務定義（3行以内）に「点が入る位置と接線の向き」を足す。
        *   テストを書く（2章「自動テスト」の `PathVertexRules.insert.test.js` の項目。先頭の責務定義に `locateVertexInsertion` を足す）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク7: 点の編集の手順の口（`PathVertexEditor` の `insertAt` の記録の持ち方・`locateInsertionAt`・`toggleAnchorAt`）
    *   **監査** : あり（手順の約束（記録の持ち方・戻り値）の変更とテストの付け替え）
    *   **対象ファイル** :
        *   `./js/edit/PathVertexEditor.js` :（更新）
        *   `./test/edit/PathVertexEditor.test.js` :（更新）
        *   `./test/edit/PathVertexEditor.anchorConvert.test.js` :（更新）
        *   `./test/edit/PathVertexEditor.items.test.js` :（更新）
        *   `./test/edit/PathSplitEditor.items.test.js` :（更新）
        *   `./test/edit/ShapeOpacity.rebuild.flow.test.js` :（更新）
    *   **作業内容** :
        *   2章「要件2」「要件1」のとおり、`insertAt` を記録しない形（戻り値は足した点 `{shapeId, handle}` か `null`）に変え、`locateInsertionAt(shapeId, point, tolerance)`・`toggleAnchorAt(shapeId, handle)` を足す。import に `locateVertexInsertion`（`PathVertexRules`）・`planAnchorToggle`（`AnchorConvertRules`）を足す。
        *   クラス JSDoc：先頭の責務定義（3行以内。点を入れる（記録は呼び出し側）・角⇔なめらかの切り替え・点が入る位置の照会）、各手順の項（`insertAt` は `beginEdit`・`commitEdit` で挟まず、呼び出し側 `InputTracker` が開いた編集操作の中で呼ぶ＝点を入れてから引いて離すまでを1件にするため。`toggleAnchorAt` は1件）、依存の制約の import の列挙を直す。`insertAt` の JSDoc の「ダブルクリック」の語を「区間を押した」にする。
        *   テストの付け替え：
            *   `PathVertexEditor.test.js`：`insertAt` の describe を新しい約束にする（記録先に触れない＝`calls` が空・戻り値が足した点で頂点の選択と同じ・足せないときは `null` でモデルに触れない）。`locateInsertionAt` の describe を足す（`locateVertexInsertion` と同じ値・隠れた／ロックされた／無いidは `null`・図形・選択・記録先に触れない）。先頭の責務定義を直す。
            *   `PathVertexEditor.anchorConvert.test.js`：`toggleAnchorAt` の describe を足す（ヒゲのある点 → しまう・記録1組・その図形とその点だけが選ばれる／ヒゲの無い角の点 → なめらか（`isSmoothAnchor` 真）・記録1組／開いた線の端のヒゲの無い点・四角の点・無いidは `false` で記録先・モデルに触れない）。
            *   `PathVertexEditor.items.test.js`：「点の追加…取り消し1回で戻り」は `history.beginEdit()` → `insertAt` → `history.commitEdit()` と並べて呼び（`InputTracker` と同じ並べ方）、取り消し1回で戻ることを確かめる。ほかの `insertAt` の `true`・`false` の確かめは `null` でない・`null` にする。
            *   `PathSplitEditor.items.test.js`・`ShapeOpacity.rebuild.flow.test.js`：`insertAt(…)` の `true` の確かめを `null` でないことにする（確かめる中身は変えない）。
        *   `main.js` の `insertVertexAt` は `pathVertexEditor.insertAt` のまま（戻り値は `InputTracker` が使わない。タスク9で使う）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク8: 押下の表の「区間を押して点を入れる」行と、ダブルクリック・印の規則（`PressActionRules`・`VertexEditRules`）
    *   **監査** : あり（押下の判定の表の変更と新しい規則）
    *   **対象ファイル** :
        *   `./js/core/PressActionRules.js` :（更新）
        *   `./js/core/VertexEditRules.js` :（更新）
        *   `./test/core/PressActionRules.test.js` :（更新）
        *   `./test/core/VertexEditRules.test.js` :（更新）
    *   **作業内容** :
        *   `PressActionRules.js`：2章「要件2」のとおり typedef `InsertionLocation` と `VertexPressAction` の `insertVertex` を足し、`resolveVertexPressAction` に第6引数 `insertion` と行6を足す。JSDoc の判定の表・呼ぶ回数・`Alt` を見ないこと・印を出す条件がこの表の結果から決まること（`VertexEditRules.resolveInsertionMarker`）を書く。先頭の責務定義（3行以内）に「頂点の選択で区間を押して点を入れる」を入れる。
        *   `VertexEditRules.js`：2章「要件1」「要件3」のとおり `resolveDoubleClickToggleTarget`・`resolveInsertionMarker` を足す（`resolveDoubleClickInsertTarget` はタスク12で消すので残す）。JSDoc に条件の表、置き場所の理由（`InputTracker` に判定を持ち込まず `node --test` で確かめる）、`presses` の作り方の約束（`InputTracker` が押下ごとに1件、引かずに点のドラッグを始めた押下だけ `vertex` を持つ）を書く。先頭の責務定義（3行以内）を、切り替える点の決め方・印を出すか・削除の入口の振り分けを含む形にする（`resolveDoubleClickInsertTarget` が残る間も読める文にする）。
        *   テストを書く（2章「自動テスト」の `PressActionRules.test.js`・`VertexEditRules.test.js` の項目）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク9: 区間を押して点を入れる入力（`InputTracker` の押下と1件の記録、`main.js` の受け渡し）
    *   **監査** : あり（入力の新しい枝と記録の並べ方）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   2章「要件2」の入力のとおり、`#vertexInsertionQuery`・`#beginVertexInsertion` を足し、`handleMouseDown` の頂点の選択の枝で `resolveVertexPressAction` に第6引数を渡して `insertVertex` を振り分ける。`#beginLeftDrag` に第5引数 `suppressClickAlways` を足し、`#onLeftDragStart` で `#isEditOpen` が既に真なら `beginEdit` を呼ばない。
        *   補助（`InputAssist`）：`insertVertexAt` の約束（戻り値 `{shapeId, handle}|null`・記録しない・`handleMouseDown` が `beginEdit` の後に呼ぶ）を typedef・`NO_INPUT_ASSIST`（`null` を返す）・包みで直し、`locateVertexInsertion` を足す（typedef・既定 `null`・包み・項目の列挙）。`handleDoubleClick` の `insertVertexAt` の呼び出しはタスク12で消すので残す。
        *   JSDoc：`handleMouseDown`（(5a) の判定の表の受け渡しと点を入れる手順）、`#beginLeftDrag`（第5引数）、`#onLeftDragStart`（開いていれば開き直さない）、`#isEditOpen`（点を入れる押下では押した時点で立てる）、`#finishLeftDrag`（点を入れてから離すまで1件）、クラス JSDoc（頂点の選択の段落に、区間を押して点を入れる・引けば動かす・1件の並べ方）を書く。
        *   `main.js`：補助に `locateVertexInsertion: (shapeId, point, tolerance) => pathVertexEditor.locateInsertionAt(shapeId, point, tolerance)` を足し、`insertVertexAt` の直前のコメントを「区間を押して点を入れる実体（記録は`InputTracker`が挟む）」にする。`// 7.16.` の受け渡しのコメントの列挙を直す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク10: 点が入る位置の印の控えと出し消し（`InputTracker`・`main.js`）
    *   **監査** : あり（表示専用の状態・新しいイベントの購読・再描画の通知）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   2章「要件3」の入力のとおり、`resolveInsertionMarker` の import、`#insertionMarker`・`getInsertionMarkerView`・`#setInsertionMarker`・`handleMouseLeave`（コンストラクタで `mouseleave` を購読）を足し、`handleMouseMove` の頂点の選択の枝で印を求め、`handleMouseDown` の冒頭・`setMode`・`handleMouseLeave`・`#handleSpaceKeyDown` で消す。補助に `notifyInsertionMarkerChange`（typedef・既定・包み・項目の列挙）を足す。
        *   JSDoc：`handleMouseMove`（頂点の選択で印を求めること・`Ctrl` はその mousemove で見る）、`handleMouseDown`（冒頭で印を消す）、`setMode`、`#handleSpaceKeyDown`、クラス JSDoc の「キャンバスのmouseleaveは購読しないため…」を「mouseleave は点が入る位置の印を消すためだけに購読し、ホバーの強調は今どおり解除しない」にする。
        *   `main.js`：補助に `notifyInsertionMarkerChange: () => renderCurrentState()` を足し（`notifyFreehandTraceChange` と同じ前方参照の扱いのコメント）、`renderCurrentState` で `insertionMarker: inputTracker.getInsertionMarkerView()` を渡す（描くのはタスク11から。それまでは `render` が読まない）。`renderCurrentState` の JSDoc に印の渡し方と再描画の経路（`notifyInsertionMarkerChange`）を足す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク11: 点の色と印の描画（`index.html`・`CanvasManager`・`main.js`）
    *   **監査** : あり（描画の引数の変更とファイルをまたぐ配色）
    *   **対象ファイル** :
        *   `./index.html` :（更新）
        *   `./js/core/CanvasManager.js` :（更新）
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   `index.html`：2章「要件3」「要件4」のとおり `--color-vertex-handle`（`var(--color-accent)`）・`--color-insertion-marker`（`color-mix(in srgb, var(--color-accent) 50%, transparent)`。値を直に書かず `--color-accent` を参照する）を、役割のコメント付きで配色の定義へ足す（`--color-bezier-handle` の近く）。配色の定義の直前のコメントの「main.js が起動時に1回読む色」の項と「キャンバスの中の色」の例外の項に2つを足す。
        *   `CanvasManager.js`：2章「要件3」「要件4」の描画のとおり、`render` の引数 `vertexHandleColor`・`insertionMarker`・`insertionMarkerColor`、定数 `INSERTION_MARKER_LENGTH`・`INSERTION_MARKER_LINE_WIDTH`（JSDoc 付き）、`#drawInsertionMarker` を足し、4つの色の定数を消して `#drawVertexHandles`・`#drawSnapIndicator`・`#drawUnderlayFrame` へ色を渡し、`#drawScaleFrame` のハンドルの枠を `SCALE_FRAME_STROKE_COLOR` にする。先頭の責務定義（描画するものに点が入る位置の印を足す。色の受け取り方）・`COLOR_SCHEMES` の JSDoc・`render` の JSDoc（描画順・各引数）・`SNAP_INDICATOR_VERTEX_FILL_COLOR` の JSDoc の「青」の語を直す。
        *   `main.js`：`bezierHandleColor` と同じ書き方で `vertexHandleColor`（`--color-vertex-handle`）・`insertionMarkerColor`（`--color-insertion-marker`）を起動時に `getPropertyValue(...).trim()` で読み、`renderCurrentState` で渡す（読んだ文字列をそのまま渡し、`main.js` で色を計算しない）。`renderCurrentState` の JSDoc を直す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク12: 点のダブルクリックで角⇔なめらか（`InputTracker`・`main.js`・`VertexEditRules` の古い規則の削除）
    *   **監査** : あり（入力の控えの新しい仕組みとダブルクリックの役目の変更）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
        *   `./js/main.js` :（更新）
        *   `./js/core/VertexEditRules.js` :（更新）
        *   `./test/core/VertexEditRules.test.js` :（更新）
    *   **作業内容** :
        *   `InputTracker.js`：2章「要件1」の入力のとおり `#vertexPresses` を足し、`handleMouseDown`（冒頭で1件足す・頂点の選択の枝で `dragSelectedVertices`・`selectVertexAndDrag` を始めたときだけ `vertex` を入れる）・`#onLeftDragEnd`（`DRAGGING_HANDLE` で `moved` なら最後の1件を `null` に）・`#onLeftDragCancel`（`DRAGGING_HANDLE` なら同じ）・`setMode`（空にする）を直す。`handleDoubleClick` を `resolveDoubleClickToggleTarget` → 補助の `toggleAnchorAt` にする（`insertVertexAt` の呼び出しと `resolveDoubleClickInsertTarget` の import を消す）。補助に `toggleAnchorAt`（typedef・既定 `false`・包み・項目の列挙）を足す。
        *   JSDoc：`handleDoubleClick`（切り替える条件と、区間のダブルクリックで入れた点が切り替わらない理由）、`#vertexPresses`（寿命・作業データに入れない）、`#lastClickSuppressed`（使う規則の名前）、`handleMouseDown`・`#onLeftDragEnd`・`#onLeftDragCancel`・`setMode`、クラス JSDoc のダブルクリックの段落、補助の `insertVertexAt` の説明（ダブルクリックの語を消す）を直す。
        *   `main.js`：補助に `toggleAnchorAt: (shapeId, handle) => pathVertexEditor.toggleAnchorAt(shapeId, handle)` を足し、直前のコメントと `// 7.16.` の受け渡しの列挙を直す。
        *   `VertexEditRules.js`：`resolveDoubleClickInsertTarget` を消し、先頭の責務定義（3行以内）を今の形にする。
        *   テスト：`VertexEditRules.test.js` の `resolveDoubleClickInsertTarget` の describe と import を消す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク13: JSDoc の記載漏れの確認と、作業レポートの仕上げ
    *   **監査** : なし（コメントの確かめとレポート）
    *   **対象ファイル** :
        *   タスク1〜12で変更・作成した `.js` ファイルと `index.html`（JSDoc・コメントの不足を足すときだけ更新）
        *   `./_log/res/261212_2058_RES_Interrupt_Path_Tool_Rework.md` :（更新）
    *   **作業内容** :
        *   タスク1〜12で変更・作成したファイルの、先頭の責務定義（3行以内）・クラス・関数・メソッド・typedef の JSDoc の漏れと、点のツールの語（`AnchorTool`・`点のツール`・`点の追加／削除／切り替えのツール`・`insertAnchorAt`・`removeAnchorAt`・`isAnchorToolShape`・`resolveAnchorToolPressAction`・`classifyAnchorToolPointHit`・`setAnchorTool`・`getAnchorTool`・`applyAnchorTool`・`resolveDoubleClickInsertTarget`）が対象ファイルに残っていないかを `Grep` で確かめ、残っていれば今の形に直す（コードは変えない。対象ファイルの外で見つかったものは直さず、5章に書く）。
        *   `node --test`・`node tools/check-rules.js` を流し、結果を詳細作業内容に書く。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク14: 開発資料の反映（固定タスク）
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   本RESの『開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定』に記録した項目を確認し、開発資料へ反映する。反映は資料冒頭の記載基準に従い、層の地図・責務の持ち主・ソースの引き方が変わるところだけ今の形を書く（ファイルの責務・決まり・手順はソースのコメントにあり、Phaseの番号・経緯は書かない）。
        *   反映後に `node tools/check-rules.js` が終了コード0であることを確かめる。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 点の3つのツールを画面と切り替えの経路から外す（`index.html`・`main.js`・`ToolRules`・`OptionBarGroupRules`）
*   **作業内容** :
    *   `index.html`：3つのボタン（`#tool-add-anchor`・`#tool-delete-anchor`・`#tool-convert-anchor`）を削除し、`.tool-palette-group` 直前のコメントのまとまりの説明を「ペン・フリーハンド・曲線ツール」にした。
    *   `ToolRules.js`：`AnchorTool` の import、`TOOL_IDS` の3つ、`resolveActiveTool` の第4引数 `anchorTool`、`PEN_FAMILY_TOOL_IDS` の3つを削除。責務定義・各 JSDoc から点のツールの語を消し、順を「ペン → フリーハンド → 曲線ツール → ペン」にした。
    *   `OptionBarGroupRules.js`：`GROUPS_BY_TOOL` の3行・`AnchorTool` の import・JSDoc の列挙を削除。
    *   `main.js`：`AnchorTool` の import、`applyAnchorTool`・`selectAnchorTool`、`toolActions` の3行、`resolveCurrentTool` の `getAnchorTool()`、補助の `insertAnchorAt`・`removeAnchorAt` の行を削除。関連コメントから点のツールの語を消し、補助の直前のコメントを「頂点の選択・ペンのAltの入口…の実体」にした。
    *   テスト：`ToolRules.test.js`（`TOOL_IDS` の並び・点のツールの describe 削除・`P` の順）、`OptionBarGroupRules.test.js`（点のツールの行・テストを削除）を更新。
    *   `node --test` は fail 0（6627件）、`node tools/check-rules.js` は終了コード0。

### タスク2: 入力・押下の表・値の定義から点のツールを外す（`InputTracker`・`PressActionRules`・`InputModes`）
*   **作業内容** :
    *   `InputTracker.js`：`AnchorTool`・`resolveAnchorToolPressAction` の import、`#anchorTool`・`setAnchorTool`・`getAnchorTool`、`setMode` の戻し、`handleMouseDown`・`handleClick` の点のツールの枝、`handleDoubleClick` の `anchorTool` の受け渡しを削除。補助の `insertAnchorAt`・`removeAnchorAt` を typedef・`NO_INPUT_ASSIST`・コンストラクタの包み・項目の列挙から削除。`#bezierHandleDrag` の `breakSmooth`・`#beginBezierHandleDrag` の第4引数・`#applyBezierHandleUpdate` の `drag.breakSmooth ||` を削除（`Alt` は追従のイベントだけで読む）。JSDoc（先頭の責務定義・クラス・`setMode`・`handleMouseDown`・`handleClick`・`handleDoubleClick`・`#beginAnchorConvert`・`#bezierHandleDrag`・`retractAnchorAt`）から点のツールの語を除いた。`#classifyAnchorToolPoint` とそれを指す JSDoc はタスク4で直すので触れていない。
    *   `PressActionRules.js`：`resolveAnchorToolPressAction`・`AnchorTool` の import を削除（import なしに）。`VertexPressAction` から `insertAnchor`・`removeAnchor`・`breakSmooth` を削除。責務定義・JSDoc から点のツールの語を除いた（`classifyAnchorToolPointHit` の語はタスク4で直す）。
    *   `InputModes.js`：`AnchorTool` を削除。責務定義・置き場所の理由（`PressActionRules` を除く）・`PULLING_ANCHOR_HANDLES` の説明を直した。
    *   テスト：`PressActionRules.test.js` の `resolveAnchorToolPressAction` の describe・import、`InputModes.test.js` の `AnchorTool` の describe・import を削除、題名から `breakSmooth` を除いた。
    *   `node --test` は fail 0（6619件）、`node tools/check-rules.js` は終了コード0。

### タスク3: 点の編集の手順・形の計算から点のツール専用のものを外す（`PathVertexEditor`・`PathVertexRules`）
*   **作業内容** :
    *   `PathVertexEditor.js`：`insertAnchorAt`・`removeAnchorAt`・`isAnchorToolShape` の import を削除。`#insertInto` の中身を `insertAt` に戻した（記録の持ち方は変えていない）。`#applyRemovalPlan(plan)` の `select` 引数を消し、置き換えは常に `select: false`。クラス JSDoc（点のツールの項・`insertAnchorAt` の手順・削除の手順・import の列挙）と `retractAnchorAt` の JSDoc を今の形に直した。
    *   `PathVertexRules.js`：`isAnchorToolShape` と、`outlineSourceOf` の JSDoc の該当の記述を削除。
    *   テスト：`PathVertexRules.anchorTool.test.js` を削除。`PathVertexEditor.anchorTools.test.js` を `PathVertexEditor.anchorConvert.test.js` に作り直し（`insertAnchorAt`・`removeAnchorAt` の describe を除き、責務定義を直した）、古いファイルを削除。
    *   `node --test` は fail 0（6610件）、`node tools/check-rules.js` は終了コード0。

### タスク4: ペンの `Alt` の入口の当たり分類の名前を直す（`PointHitRules`・`InputTracker`）
*   **作業内容** :
    *   `PointHitRules.js`：`classifyAnchorToolPointHit` を `classifyPenAltPointHit` にした（中身は同じ）。先頭の責務定義・JSDoc の点のツールの語を「ペンの`Alt`の入口」に直した。
    *   `InputTracker.js`：import・`#classifyAnchorToolPoint(point, treatsAsUnselected = false)` を `#classifyPenAltPoint(point)` にし、選択中かの照会は常に `() => false`。呼び出し（(5-1)）・クラス JSDoc・(5-1) の JSDoc・メソッドの JSDoc（前タスクの監査指摘の「点のツール」の語を含む）を今の使われ方に直した。
    *   `PressActionRules.js`：`resolvePenPressAction` の JSDoc の名前を `classifyPenAltPointHit` にした。
    *   テスト：`PointHitRules.anchorTool.test.js` を `PointHitRules.penAlt.test.js` に作り直し（呼ぶ名前・責務定義・補助関数の説明だけ直す）、古いファイルを消した。
    *   `node --test` は fail 0（6610件）、`node tools/check-rules.js` は終了コード0。

### タスク5: 自動でなめらかにする計算と、角⇔なめらかの切り替えの組み立て（`BezierHandle`・`AnchorConvertRules`）
*   **作業内容** :
    *   `BezierHandle.js`：`smoothAnchorHandles(data, index, segmentKinds)` を足した（`isValidAnchorConvertInput`・`segmentIndexesOfAnchor`・`cloneSegments`・`hasHandles`・`ZERO_HANDLE_LENGTH` を再利用）。先頭の責務定義に「自動でなめらかにする」を足した。
    *   `AnchorConvertRules.js`：`planAnchorSmoothing`・`planAnchorToggle`（`planAnchorRetraction ?? planAnchorSmoothing`）を足し、責務定義を直した。
    *   テスト：`BezierHandle.test.js` に `smoothAnchorHandles`、`AnchorConvertRules.test.js` に `planAnchorSmoothing`・`planAnchorToggle` の describe を足し、責務定義を直した。
    *   `node --test` は fail 0（6624件）、`node tools/check-rules.js` は終了コード0。

### タスク6: 点が入る位置と向きの照会（`PathVertexRules.locateVertexInsertion`）
*   **作業内容** :
    *   `PathVertexRules.js`：`planVertexInsertion` の計算を非公開の `resolveInsertion(shape, point, tolerance)`（`{ source, index, newPoint, replacement, tangent }` か `null`）へ移し、`planVertexInsertion` はその結果からパスを組み立てるだけにした（結果・JSDoc の約束は同じ）。`tangent` は直線の区間は `b − a`、曲線の区間は分割の `second.control1 − first.control2`（長さが `TANGENT_ZERO_LENGTH` 以下なら `b − a`、それも以下なら `null`）を長さ1にしたもの。定数 `TANGENT_ZERO_LENGTH`（`1e-9`）・typedef `VertexInsertionLocation`・`export function locateVertexInsertion` を足し、責務定義に「点が入る位置と接線の向き」を足した。
    *   テスト：`PathVertexRules.insert.test.js` に `locateVertexInsertion` の describe を足し、責務定義・import を直した。
    *   `node --test` は fail 0（6631件）、`node tools/check-rules.js` は終了コード0。

### タスク7: 点の編集の手順の口（`PathVertexEditor` の `insertAt` の記録の持ち方・`locateInsertionAt`・`toggleAnchorAt`）
*   **作業内容** :
    *   `PathVertexEditor.js`：`insertAt` を記録先に触れない形にし、戻り値を足した点 `{shapeId, handle}`（新しいオブジェクト）か `null` にした（足せないときはモデルに触れず `null`、ハンドル名が得られない退避は置き換え後に頂点の選択を空にして `null`）。`locateInsertionAt`（`locateVertexInsertion` の純粋な照会）・`toggleAnchorAt`（`planAnchorToggle` → `beginEdit` → `#replaceForConvert(…, true)` → `commitEdit`）を足し、import を足した。先頭の責務定義・クラス JSDoc（各手順の項・依存の制約）を直し、`insertAt` の「ダブルクリック」の語を「押した」にした。
    *   テスト：`PathVertexEditor.test.js`（`insertAt` の新しい約束・`locateInsertionAt` の describe・責務定義）、`PathVertexEditor.anchorConvert.test.js`（`toggleAnchorAt` の describe・責務定義）、`PathVertexEditor.items.test.js`（`history.beginEdit()`→`insertAt`→`commitEdit()` で取り消し1回・ほかは `null` の確かめ）、`PathSplitEditor.items.test.js`・`ShapeOpacity.rebuild.flow.test.js`（`null` でないことの確かめ）を更新。
    *   `main.js` は変えていない（`insertVertexAt` は `pathVertexEditor.insertAt` のまま。`InputTracker` の `insertVertexAt` の typedef は `boolean` と書かれたままで、タスク9で直す）。
    *   `node --test` は fail 0（6636件）、`node tools/check-rules.js` は終了コード0。

### タスク8: 押下の表の「区間を押して点を入れる」行と、ダブルクリック・印の規則（`PressActionRules`・`VertexEditRules`）
*   **作業内容** :
    *   `PressActionRules.js`：typedef `InsertionLocation`・`VertexInsertionQuery` を足し、`VertexPressAction` に `insertVertex` を足した。`resolveVertexPressAction` に第6引数 `insertion` と行6（点なし・`insertion` あり・`additive` 偽・`bodyId` あり・`isSelected` 真・`locate` が `null` でない → `insertVertex`。`Alt` は見ない）を足した。JSDoc に判定の表・呼ぶ回数・印の条件がこの表の結果から決まることを書き、先頭の責務定義を直した。
    *   `VertexEditRules.js`：`resolveDoubleClickToggleTarget`・`resolveInsertionMarker` を足した（`resolveDoubleClickInsertTarget` は残した）。JSDoc に条件・置き場所の理由・`presses` の作り方の約束を書き、先頭の責務定義を直した。
    *   テスト：`PressActionRules.test.js` に第6引数の describe、`VertexEditRules.test.js` に2つの規則の describe を足し、責務定義・import を直した。
    *   `node --test` は fail 0（6661件）、`node tools/check-rules.js` は終了コード0。

### タスク9: 区間を押して点を入れる入力（`InputTracker` の押下と1件の記録、`main.js` の受け渡し）
*   **作業内容** :
    *   `InputTracker.js`：`#vertexInsertionQuery(point)`・`#beginVertexInsertion(event, point, action)`（`beginEdit` → 補助の `insertVertexAt` → `null` なら `commitEdit` → `#isEditOpen` を立てて `#beginLeftDrag(…, inserted, true)`、始められなければ `commitEdit`・下ろす）を足した。`handleMouseDown` の頂点の選択の枝で `resolveVertexPressAction` の第6引数に `#vertexInsertionQuery(point)` を渡し、`insertVertex` を振り分けた。`#beginLeftDrag` に第5引数 `suppressClickAlways` を足し、`#onLeftDragStart` は `#isEditOpen` が既に真なら `beginEdit` を呼ばない。
    *   補助（`InputAssist`）：`insertVertexAt` の typedef を「足した点 `{shapeId, handle}` か `null`・記録しない」に直し、`NO_INPUT_ASSIST.insertVertexAt` を `null` を返す形に、`locateVertexInsertion` を typedef・既定（`null`）・コンストラクタの包み・項目の列挙・既定値の説明に足した（前タスクの監査の申し送りの typedef の件）。`handleDoubleClick` の JSDoc の「履歴の記録は補助の実体の側」を今の形（記録しない・古い経路はタスク12で消す）に直した。呼び出し自体は残した。
    *   JSDoc：クラス（頂点の選択の段落に、区間を押して点を入れる・引けば動かす・1件の並べ方）、`handleMouseDown`、`#beginLeftDrag`、`#onLeftDragStart`、`#isEditOpen`、`#finishLeftDrag` を直した。
    *   `main.js`：補助に `locateVertexInsertion`（`pathVertexEditor.locateInsertionAt`）を足し、直前のコメントと `// 7.16.` の列挙を直した。
    *   `node --test` は fail 0（6661件）、`node tools/check-rules.js` は終了コード0。

### タスク10: 点が入る位置の印の控えと出し消し（`InputTracker`・`main.js`）
*   **作業内容** :
    *   `InputTracker.js`：`resolveInsertionMarker` を import し、表示専用の控え `#insertionMarker`・照会 `getInsertionMarkerView()`（写しか `null`）・公開の `handleMouseLeave()`（コンストラクタで `mouseleave` を購読）・非公開の `#setInsertionMarker(next)`（同じ値なら何もしない・違えば入れて `notifyInsertionMarkerChange`）を足した。`handleMouseMove` の頂点の選択の枝で `#findBezierHandle` の結果を変数にしてカーソルへ渡し、同じ当たり・ヒゲの先・`Ctrl`・`Alt`・`#vertexInsertionQuery(point)` で `resolveVertexPressAction` を呼んで `resolveInsertionMarker` の結果を `#setInsertionMarker` へ入れる。消す所：`handleMouseDown` の冒頭（`clearSuppressedClick` の直後）・`setMode`（`#abortOngoingOperation` の後）・`handleMouseLeave`・`#handleSpaceKeyDown`（押下状態にしたとき）。
    *   補助（`InputAssist`）：`notifyInsertionMarkerChange` を typedef・`NO_INPUT_ASSIST`（何もしない）・コンストラクタの包み・項目の列挙・既定値の説明に足した。
    *   JSDoc：クラス（`mouseleave` は印を消すためだけに購読し、ホバーの強調は解除しない・印の控え）、`handleMouseMove`、`handleMouseDown`、`setMode`、`#handleSpaceKeyDown`、新しいメソッドと `#insertionMarker` を書いた。
    *   `main.js`：補助に `notifyInsertionMarkerChange: () => renderCurrentState()` を足し（`notifyFreehandTraceChange` と同じ前方参照のコメント）、`renderCurrentState` で `insertionMarker: inputTracker.getInsertionMarkerView()` を渡し、JSDoc に印の渡し方と再描画の経路を足した（`CanvasManager.render` が読むのはタスク11から）。
    *   `node --test` は fail 0（6661件）、`node tools/check-rules.js` は終了コード0。

### タスク11: 点の色と印の描画（`index.html`・`CanvasManager`・`main.js`）
*   **作業内容** :
    *   `index.html`：配色の定義に `--color-vertex-handle: var(--color-accent)`・`--color-insertion-marker: color-mix(in srgb, var(--color-accent) 50%, transparent)` を役割のコメント付きで足し（`--color-bezier-handle` の直後）、配色の定義の直前のコメントの「main.js が読む色」の項と「キャンバスの中の色」の例外の項に2つを足した。
    *   `CanvasManager.js`：`render` に `vertexHandleColor`・`insertionMarker`・`insertionMarkerColor` を足し、定数 `INSERTION_MARKER_LENGTH`（12）・`INSERTION_MARKER_LINE_WIDTH`（1）・`#drawInsertionMarker`（下絵の枠の後・ヒゲの線の前）を足した。定数 `VERTEX_HANDLE_SELECTED_FILL_COLOR`・`VERTEX_HANDLE_STROKE_COLOR`・`SNAP_INDICATOR_FILL_COLOR`・`SNAP_INDICATOR_STROKE_COLOR` を消し、`#drawVertexHandles`（`vertexHandles`・`draftVertexHandles` の両方）・`#drawSnapIndicator`・`#drawUnderlayFrame`（角のハンドル。空ならハンドルだけ描かない）へ色を渡した。`#drawScaleFrame` のハンドルの枠は `SCALE_FRAME_STROKE_COLOR`。先頭の責務定義・`COLOR_SCHEMES` の JSDoc・`render` の JSDoc・`SNAP_INDICATOR_VERTEX_FILL_COLOR` の JSDoc・各描画メソッドの JSDoc を直した。
    *   `main.js`：`vertexHandleColor`・`insertionMarkerColor` を `bezierHandleColor` と同じ書き方で起動時に読み、`renderCurrentState` で渡した。JSDoc を直した。
    *   `node --test` は fail 0（6661件）、`node tools/check-rules.js` は終了コード0。

### タスク12: 点のダブルクリックで角⇔なめらか（`InputTracker`・`main.js`・`VertexEditRules` の古い規則の削除）
*   **作業内容** :
    *   `InputTracker.js`：`#vertexPresses`（最大2件・作業データに入れない）を足し、`handleMouseDown` の冒頭（`clearSuppressedClick` の直後）で `{ vertex: null }` を1件足す。頂点の選択の枝で `dragSelectedVertices`・`selectVertexAndDrag` の `#beginLeftDrag` が真のときだけ `#recordVertexPress` で最後の1件に押した点を入れる。`#onLeftDragEnd`（`DRAGGING_HANDLE` で `moved`）・`#onLeftDragCancel`（`DRAGGING_HANDLE`）で `#clearLastVertexPress` により `null` に戻し、`setMode` で空にする。`handleDoubleClick` は `resolveDoubleClickToggleTarget`（`presses: #vertexPresses`）→ 補助の `toggleAnchorAt` にし、`insertVertexAt` の呼び出しと `resolveDoubleClickInsertTarget` の import を消した。補助に `toggleAnchorAt`（typedef・既定 `false`・包み・項目の列挙・既定値の説明）を足した。
    *   JSDoc：`handleDoubleClick`（古い経路の途中の説明を、点のダブルクリックで角⇔なめらか・区間のダブルクリックで入れた点が切り替わらない理由・タスク番号の語なしの形に直した）、`#vertexPresses`・`#lastClickSuppressed`・`handleMouseDown`・`#onLeftDragEnd`・`#onLeftDragCancel`・`setMode`・クラス JSDoc のダブルクリックの段落・補助の `insertVertexAt` の説明（ダブルクリックの語を消した）を直した。
    *   `main.js`：補助に `toggleAnchorAt`（`pathVertexEditor.toggleAnchorAt` へ渡すだけ）を足し、直前のコメントと `// 7.16.` の受け渡しの列挙を直した。
    *   `VertexEditRules.js`：`resolveDoubleClickInsertTarget` を消し、先頭の責務定義から「足す相手の決め方」を外した。`VertexEditRules.test.js`：`resolveDoubleClickInsertTarget` の describe・補助関数 `params`・import を消した。
    *   `node --test` は fail 0（6651件。古い規則のテスト10件分が減った）、`node tools/check-rules.js` は終了コード0。

### タスク13: JSDoc の記載漏れの確認と、作業レポートの仕上げ
*   **作業内容** :
    *   `Grep` で点のツールの語（`AnchorTool`・`点のツール`・`insertAnchorAt`・`removeAnchorAt`・`isAnchorToolShape`・`resolveAnchorToolPressAction`・`classifyAnchorToolPointHit`・`setAnchorTool`・`getAnchorTool`・`applyAnchorTool`・`resolveDoubleClickInsertTarget` など）を `js/`・`index.html`・`test/`・`tools/` から探した。対象ファイルの中には残っていない。残りは5章に書いた対象の外の3か所（`CursorShapeRules.js`・`SelectionKeepRules.js`・`SelectionKeepRules.test.js`）のみ。
    *   前のタスクの監査の軽微な指摘2点を直した（コードは変えていない）：`js/edit/PathVertexEditor.js` のクラス JSDoc「追加の手順（`insertAt`）」の「記録先に触れない」の行を見出しの括弧の中に入れ、手順1〜4と字下げがそろうようにした。`#replaceForConvert` の JSDoc の共通の手順に `toggleAnchorAt` を書き足した。
    *   先頭の責務定義・クラス・関数の JSDoc の漏れは、見つからなかった。
    *   `node --test` は fail 0（6651件）、`node tools/check-rules.js` は終了コード0。

### タスク14: 開発資料の反映（固定タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`：2章「再描画・UI同期のきっかけ」の行から `applyAnchorTool` を消し、3章「細則の置き場」の押下の表の行を「ペンの `Alt` の入口の押下の判定の表 → `resolvePenPressAction`」にした（更新予定のとおり。1章の表・層の地図は変えていない）。`AnchorTool` は資料に残っていない。`node tools/check-rules.js` は終了コード0。

## 5. 懸念事項・要確認ポイント
*   **【関係する範囲】の外で読んだもの（読んだ範囲と理由）**：
    *   `js/core/HistoryManager.js` の `beginEdit`・`commitEdit` の周り（【関係しない】の積み方。`beginEdit` が入れ子にできない（2回目で前の状態を上書きして警告する）ことを確かめ、点を入れる記録を `PathVertexEditor.insertAt` の中でなく `InputTracker` の並べ方で1件にする根拠にした。変えない）。
    *   `js/core/CanvasCursorTracker.js` の全体（キャンバスの `mouseleave` の購読の前例を確かめた。変えない）。
    *   `js/core/SelectionKeepRules.js`・`js/core/CursorShapeRules.js`・`js/core/KeyboardShortcuts.js`・`js/palette/ToolPalette.js`・`js/core/BezierHandleRules.js` の先頭と、点のツールの語を含む行（`Grep`。点のツールの語が残る所を探した）。
    *   テストのファイル（`test/core/`・`test/edit/`・`test/shapes/` の点のツール・`insertAt` を使う所。`Grep` と該当の箇所）。
*   **対象の外に残る点のツールの語（本REQでは直さない）**：`js/core/CursorShapeRules.js` の `resolveCursorShape` の JSDoc の「(2a)頂点の選択モード（点のツールの間も同じ。ツールごとに形を変えない）」（REQ で `CursorShapeRules` は触らないとされている）と、`js/core/SelectionKeepRules.js` の `keepsSelectionOnModeChange` の JSDoc の「頂点の選択・点のツール（頂点の選択のモード）」「`P`の仲間の順では、点のツールから一回りしてペンへ戻るときに選択が外れる」（【関係する範囲】に無い）、`test/core/SelectionKeepRules.test.js:38` のテストの題名「頂点の選択のモードからは外す（点のツールから一回りしてペンへ戻るときも外れる）」（【関係する範囲】に無い）。どれもふるまいには影響しないが、点のツールが無くなった後は古い記述になる。ほかに `js/core/KeyboardShortcuts.js:177-178` の `SHORTCUT_BINDINGS` の JSDoc の「（点を足すのは頂点の選択でのダブルクリック、消すのはDelete・…）」も、今は事実と違う古い記述（点を足すのは区間を押したとき。通しの監査で見つかった。コードは直さず、ここに残す）。カーソルの形・アイコンの Interrupt などで直すかの判断を設計AIに委ねる。
*   **ダブルクリックの修飾キー（計画で決めたこと。要確認）**：点の切り替えは「2回とも、引かずに点のドラッグを始めた押下（`dragSelectedVertices`・`selectVertexAndDrag`）で、同じ点」のときだけにした。このため `Ctrl`＋ダブルクリック（1回目のクリックで選択から外れ、2回目は何も始めない）と `Alt`＋ダブルクリック（押すたびに `Alt` の切り替えが働く）では角⇔なめらかの切り替えは起きない（`Alt` は1回ずつのクリックでヒゲをしまう今のふるまいのまま）。違うふるまいが望まれる場合は `resolveDoubleClickToggleTarget` と `#vertexPresses` の作り方を直す。
*   **印が古いまま残る場面（目視確認）**：印は mousemove のたびに求め直すので、マウスを動かさずにキーで図形が変わったとき（`Ctrl`+`Z`・矢印キー・`Delete`・`Ctrl`+`A` など）は、次にマウスを動かすまで前の位置に残る。押す・モードを切り替える・キャンバスの外へ出る・`Space` を押すと消える。気になる場合は、`InputTracker` がモデルの変化で印を消す形を別に考える（本計画では足さない）。
*   **色の見え方（目視確認）**：点の枠・選んだ点の塗り・吸い付きの印・下絵の角のハンドルの枠が `#4a90e2` から強調の青（`#3482f6`）に変わる。外枠・範囲選択の矩形・グラデーションのハンドルは `#4a90e2` のままなので、選択モードの外枠と頂点の選択の点の青がわずかに違って見える。印の薄い青（不透明度50%）は目安（`index.html` の `--color-insertion-marker` だけで変えられる）。
*   **印の色の書き方（目視確認）**：`--color-insertion-marker` は `color-mix(in srgb, var(--color-accent) 50%, transparent)` で強調の青を参照し、`main.js` はその文字列を `getPropertyValue(...).trim()` で読んでキャンバスの `strokeStyle` へそのまま渡す。キャンバスの `strokeStyle` が `color-mix` の文字列を受け付けるか（受け付けないと印が描かれないか別の色になる）は自動テストでは確かめられないので、テストプレイで「頂点の選択で区間にマウスを乗せたとき、印が薄い青で見えること」を確かめる。
*   **点を入れられる所の幅**：点が入るかは、区間からの距離が当たりの許容幅（画面上5px）以内かで決まる（`findNearestSegmentLocation`。線の太さは足さない。今の区間のダブルクリックと同じ）。太い線の縁を押したときは点が入らず範囲選択になる。
*   **途中の状態**：タスク7〜11の間は、区間のダブルクリックの古い経路が記録しない形で残る（2章「タスクの分け方」）。テストプレイは全タスクの後に行う。
*   **タスク9で判断したこと**：`#beginVertexInsertion` の `beginEdit` は `insertVertexAt` の前に呼ぶ（計画どおり）。`insertVertexAt` が `null`（点が入らない）のときは `marquee` に落とさず何も始めない（`locate` が非 `null` で押下の表が `insertVertex` にした後なので通常は起きない）。`handleDoubleClick` の古い経路は、タスク10以降もタスク12まで残る。
*   **タスク10で判断したこと**：印を求める `resolveVertexPressAction` は mousemove のたびに `insertion.isSelected`・`locate`（`locateInsertionAt`）を呼ぶ（頂点の選択の IDLE の mousemove のみ。純粋な照会）。`setMode` の消去は `#abortOngoingOperation` の後に置いた。`handleMouseMove` が頂点の選択の枝に入るのは IDLE かつドラッグのセッションなしのときだけなので、`resolveInsertionMarker` へ渡す `state`・`isDragging` は実質常に条件を満たす。開発資料への影響：なし（`InputTracker` の `mouseleave` 購読は1章の import の向きに影響しない）。
*   **タスク12で判断したこと**：押下の控えの更新は、計画どおり `#beginLeftDrag` が真のときだけ。`#onLeftDragEnd`・`#onLeftDragCancel` の `null` 戻しは `state === DRAGGING_HANDLE` で判定する（点を入れる押下の `DRAGGING_HANDLE` は元から `vertex: null` なので影響なし）。目視確認：点のダブルクリックで角⇔なめらか（取り消し1件）、区間のダブルクリックで点が1つだけ入って切り替わらないこと、点を少し引いてから離した後のダブルクリックで切り替わらないこと。開発資料への影響：なし（タスク12単独では新しい責務・import の向きの変更なし）。

### 通しの監査の指摘の修正
*   タスク13の欄から、削除済みの `PathVertexRules.anchorTool.test.js` に触れた記述を消した。`PathVertexRules.js` の `planVertexInsertion` の `@param point` を「押したワールド座標」に直した（同ファイルにほかのダブルクリックの記述は無い）。`main.js` の「// 7.16.」のコメントを「点を入れる記録は `InputTracker` が挟む」形に直した。`KeyboardShortcuts.js:177-178` の古い記述は5章の「対象の外に残る点のツールの語」の項に足した（コードは直していない）。コードのふるまいは変えていない。
