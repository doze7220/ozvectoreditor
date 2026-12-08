# RES: 作業計画・作業レポート (Phase 17-01c) : 曲線をヒゲの曲線にそろえる（その3：頂点の選択でヒゲを出す・つかむ・引く）
* 参照元REQ: `./_log/req/261208_1821_REQ_Phase17-01_Bezier_Handles.md`

## 1. 作業目的
REQの要件を3本の計画書に分けた3本目（分け方の表は`./_log/res/261208_1952_RES_Phase17-01a_Bezier_Handles.md`の1章）。頂点の選択（`A`）で曲線の点を選ぶとヒゲが出て、ヒゲの先を引いて曲がり方を直せるようにする（REQ 要件3・9）。

*   **前の計画書（17-01a・17-01b）の完了の時点でできていること**：作業データは版8で、すべての曲線は`'bezier'`の区間（点`i`のヒゲ＝前の区間の`control2`・後の区間の`control1`）。`'smooth'`・`corners`・曲線の図形は無い（版7以前は移行で読める）。点の種類の判定は`js/shapes/BezierHandle.js`の`isSmoothAnchor`だけ。点の追加・削除・分割・閉じる・結合・変形はヒゲを保つ。曲線のツールの引き終えた線もヒゲの曲線。「角」のまとまりは無い。`Path`のコンストラクタは`(points, closed, strokeColor, strokeWidth, fillColor, segmentKind, strokePosition, strokeCapJoin, fillGradient)`。ヒゲは画面に出ず、引けない。
*   **本書（17-01c）の完了の時点でできていること**：要件3のとおり、選んだ点とその隣のこちら側のヒゲが出て、ヒゲの先を引くとその場で曲がり方が変わり、離すと1件の編集として確定する。なめらかな点は反対側が一直線を保って付いてくる。`Alt`で引いた側だけが動いて角になる。`Shift`で45°刻み、スナップで丸める。ヒゲの先は点より優先してつかむ。

## 2. アーキテクチャ設計

### 本書で扱うヒゲの値の道筋
表の正本は17-01aの2章。本書で足すのは次の行の「ヒゲを引く」部分。

| 道筋 | ヒゲ（引っ張る点）をどう扱うか | 点の種類が保たれるか | タスク |
| --- | --- | --- | --- |
| 描画 | 頂点の選択のモードで、選んだ点の両側のヒゲと、隣の点のこちら側のヒゲを、点からヒゲの先までの線と先の印で描く（長さ0は出さない） | 変えない（見せるだけ） | c-3 |
| 当たり・押下 | 頂点の選択のモードの押下で、出ているヒゲの先を点（ほかの図形の点を含む）より先に調べる。範囲選択はヒゲの先を選ばない | 変えない | c-2・c-4 |
| ヒゲを引く | 押した時点の図形から、引いたヒゲの先を新しい位置にした図形を作り直し、`replaceShapesKeepingIds`で差し替える。離すと確定（1件） | なめらかな点（押した時点の判定）は反対側が付いてきてなめらかのまま。角の点は引いた側だけ。`Alt`は引いた側だけで角になる | c-1・c-4 |
| 吸い付き・スナップ | ヒゲを引くときは吸い付きを照会しない。スナップ（丸め）と`Shift`（45°）だけが効く | — | c-2・c-4 |

### 要件3: ヒゲを出す・引く

#### 置き場の決め方（importの表に反しない形）
*   `core/`から`shapes/`をimportできるのは`ShapeFactory`だけなので、図形のデータを読む計算（どのヒゲがあるか・引いた結果の新しい図形）は`shapes/`に置き、`core/`は図形のメソッドを呼ぶ。
*   ヒゲを読む計算・引いた結果の計算は`js/shapes/BezierHandle.js`（17-01aで作った共通の関数のファイル）に足し、`Path`のメソッドはそれを呼ぶだけにする（`Path.js`が`BezierHandle.js`をimportする。`BezierHandle.js`は何もimportしないので循環しない）。
*   出すヒゲの一覧の組み立て（モード・選んだ点から）・ヒゲの先の当たり・引いた点の求め方（`Shift`の45°・丸め）は、`core/`の新しい規則のファイル`js/core/BezierHandleRules.js`に置く（`node --test`で確かめられる。`GradientToolRules`の`hitTestGradientHandle`・`resolveGradientHandleDragPoint`と同じ形）。
*   `InputTracker`は規則を呼んで結果を反映するだけ、`main.js`は規則の結果を`CanvasManager`へ渡すだけ、`CanvasManager`は渡された位置と色で描くだけ（状態・図形・モデルを持たない）。

#### 図形の契約に足すメソッド（c-1）
*   全図形クラス（`Line`・`Rect`・`Ellipse`・`Path`）に2つ足す（契約は21→23メソッド。`ShapeFactory`の先頭の手順の数と、4つの図形クラスのクラスJSDocの列挙を直す）：
    *   `getBezierHandles(vertexIndexes)`：出すヒゲの一覧`Array<{ name, anchor: {x, y}, tip: {x, y} }>`（新しい配列・新しい点）。`Path`は`BezierHandle.listBezierHandles`を呼ぶ。ほかの図形は常に空配列（四角・円・弧・直線にはヒゲを出さない）。
    *   `createWithBezierHandle(name, x, y, breakSmooth)`：ヒゲ`name`の先を`(x, y)`にした新しい図形（`id`・スタイル・点・閉じているかは同じ。自身は変えない）。`Path`は`BezierHandle.moveBezierHandle`の区間の並びで新しい`Path`を作る。名前が不正・ヒゲが無いときと、ほかの図形は`null`。
*   **ヒゲの名前**：`'bezier-in-<i>'`（点`i`の入る側＝前の区間の`control2`）・`'bezier-out-<i>'`（点`i`の出る側＝後の区間の`control1`）。名前の作り方・読み方は`BezierHandle.js`だけが持つ（`core/`は名前を解釈せず、受け取った名前をそのまま図形へ返す）。頂点のハンドルの名前（`'vertex-<i>'`）とは別で、`hitTestHandle`・`getVertexHandleNames`・`getHandlePosition`・`getVertexIndexForHandle`は今どおり点だけを扱う（範囲選択・頂点の選択・矢印キーはヒゲを対象にしない）。

#### `BezierHandle.js`に足す関数（c-1）
*   `listBezierHandles(data, vertexIndexes)`：**出すヒゲの範囲**（ソースのコメントに書く）＝選んだ点それぞれについて、その点につながる`'bezier'`の区間（前の区間・後の区間）の2つの引っ張る点（選んだ点の側のヒゲと、隣の点のこちら側のヒゲ）。同じ区間を2回挙げない。長さが`ZERO_HANDLE_LENGTH`以下のヒゲは出さない。並びは点の番号・区間の順（決まった順）。
*   `moveBezierHandle(data, name, point, breakSmooth)`：新しい区間の並び（引数を書き換えない）か、名前が不正・その区間が`'bezier'`でないとき`null`。
    *   引いたヒゲの引っ張る点を`point`にする。
    *   `breakSmooth`が偽で、その点が`isSmoothAnchor(data, i)`（押した時点の図形＝`data`で判定）で真なら、反対側のヒゲを「点から`point`への向きの逆向き・反対側の元の長さ」の位置へ回す（反対側の長さは変えない）。引いたヒゲの長さが`ZERO_HANDLE_LENGTH`以下になったときは反対側を動かさない（向きが決まらないため）。
    *   `breakSmooth`が真、または角の点なら、引いた側だけを動かす（`Alt`で引くと結果は一般に一直線でなくなり角になる）。
*   点の種類の判定は`isSmoothAnchor`だけを使う（写さない）。

#### `core/BezierHandleRules.js`（c-2。新規）
*   import：`InputModes.js`（`OperationMode`）・`MoveDirectionRules.js`（`constrainMoveDirection`）・`UnitSnapRules.js`（`roundPointToUnit`・`roundConstrainedPointFromOriginToUnit`）だけ。DOM・`VectorModel`・図形種別・ハンドル名の形式を知らない。
*   `collectBezierHandles(mode, shapes, selectedIds, selectedVertices)`：`mode`が`OperationMode.VERTEX`のときだけ、`shapes`のうち`selectedIds`にあり、頂点の選択に組がある図形について、`getVertexIndexForHandle(handle)`で番号を集め（`null`は飛ばす）、`shape.getBezierHandles(番号)`の結果を`{ shapeId, name, anchor, tip }`にして描画の順で並べる。それ以外は空配列。引数は`collectVertexHandles`と同じ（`main.js`・`InputTracker`が同じ値を渡す）。
*   `hitTestBezierHandle(handles, point, tolerance)`：ヒゲの先と`point`の距離が`tolerance`以下の、いちばん手前（並びの後ろ）のヒゲを返す。無ければ`null`。
*   `resolveBezierHandleDragPoint({ anchor, tip, pressPoint, pointer, constrain, step })`：引いている先＝`tip + (pointer − pressPoint)`。`constrain`が偽なら`roundPointToUnit(先, step)`、真なら`roundConstrainedPointFromOriginToUnit(anchor, constrainMoveDirection(先 − anchor), step)`（点からヒゲの先への向きを45°刻みにして丸める）。`step`が`null`（スナップOFF・`Ctrl`の間）なら丸めない。`GradientToolRules.resolveGradientHandleDragPoint`と同じ順（限定→丸め）。

#### 入力の状態・押下の表・カーソル（c-2）
*   `InputModes.InputState`に`DRAGGING_BEZIER_HANDLE`を足す。`CANCELABLE_DRAG_STATES`には入れない（頂点のドラッグ`DRAGGING_HANDLE`と同じく、`Esc`・中断で戻さず、変化が残れば記録する）。
*   `PressActionRules.resolveVertexPressAction(hit, isVertexSelected, additive, bezierHandle = null)`：`bezierHandle`（押した所のヒゲの先の当たり）があれば、表の先頭の行で`{ type: 'dragBezierHandle', target: bezierHandle }`（頂点の当たり・`Ctrl`によらない＝**ヒゲの先は点より優先**。頂点の選択は変えない）。無ければ今の表のまま。
*   `CursorShapeRules`（2a）：`DRAGGING_BEZIER_HANDLE`状態なら`'move'`、入力`bezierHandle`（カーソルの下のヒゲの先があるか）が真なら`'move'`（頂点のハンドルと同じ形）。`CursorShapeInput`に`bezierHandle`を足し、`isLeftDragState`の列挙に`DRAGGING_BEZIER_HANDLE`を足す。

#### 描画（c-3）
*   **色**：`index.html`の配色の定義に`--color-bezier-handle: var(--color-accent);`（ヒゲの線と先の印）を足し、配色の定義の先頭のコメントの「`main.js`が起動時に1回読む色」に足す（下絵の枠の色と同じ形）。`main.js`が起動時に1回読み、`renderCurrentState`で`CanvasManager.render`へ`bezierHandleColor`として渡す。
*   **大きさ**：`CanvasManager`の定数（画面上のpx。描くときに`÷ view.scale`）に、ヒゲの線の太さ`BEZIER_HANDLE_LINE_WIDTH = 1`、先の印の直径`BEZIER_HANDLE_TIP_SIZE = 7`（塗りつぶしの円。頂点のハンドル（8pxの四角）より小さくし、形で点と区別する）を置く。
*   `render`の引数に`bezierHandles = []`（`collectBezierHandles`の結果）と`bezierHandleColor = ''`を足す。描く順：ヒゲの線（点→先）を頂点のハンドルの前、先の印を頂点のハンドルの後（先が点に重なっても見えて、つかめることが分かる）。色が空ならヒゲを描かない。
*   `main.js`は`collectBezierHandles(inputTracker.getMode(), model.getEditableShapes(), model.getSelectedIds(), model.getSelectedVertices())`を渡すだけ（`collectVertexHandles`と同じ引数）。

#### ヒゲを引く操作（c-4。`InputTracker`）
*   **押下**（頂点の選択のモード）：`collectBezierHandles`（`main.js`と同じ引数をモデルから読む）と`hitTestBezierHandle(…, this.#getWorldHitTolerance())`で、押した所のヒゲの先を求め、`resolveVertexPressAction`の第4引数に渡す。`dragBezierHandle`なら`#beginLeftDrag(event, InputState.DRAGGING_BEZIER_HANDLE, point, target)`。頂点の選択は変えない。押した時点の図形のインスタンス（`target.shapeId`の図形）を控える（拡大縮小・回転のドラッグの控えと同じ形）。
*   **閾値を超えた時点**（`#onLeftDragStart`）：`beginEdit()`。
*   **追従**（`#applyLeftDragUpdate`）：`resolveBezierHandleDragPoint({ anchor, tip, pressPoint, pointer, constrain: event.shiftKey, step: resolveUnitSnapStep(今の刻み, Ctrl) })`で先を求め、控えの図形の`createWithBezierHandle(name, x, y, event.altKey)`を`model.replaceShapesKeepingIds`で差し替える（頂点の選択は保たれる）。吸い付きは照会しない。
*   **`Alt`・`Shift`を読む時点**：追従のたびのイベントで読む（引いている間に押した・離したときも次の動きから効く。今の`Shift`の読み方と同じ）。`Alt`の判定は毎回、押した時点の図形の点の種類から計算し直すので、`Alt`を離すと反対側は付いてくる形に戻る。キーだけを押し替えても、次に動かすまで見た目は変わらない。
*   **離す・中断**（`#finishLeftDrag`）：`beginEdit`済みなら`commitEdit()`（変化が無ければ記録されない）。控えを消す。動かさずに離したら（閾値以内）何もしない（頂点の選択も変えない）。
*   **カーソル**：頂点の選択のモードのホバーで、カーソルの下のヒゲの先を求めて`#updateCursor`へ渡す（`CursorShapeRules`の入力`bezierHandle`）。
*   **範囲選択**：今の`collectVertexHandlesInRect`（点だけ）のまま。

### 要件8: 持ち越し事項（本書で確かめるもの）
*   【Phase11-06a】JSから組み立てた曲線（`cubic`→`'bezier'`）も、ヒゲを出して引ける形になる（頂点を動かしても前後をなめらかにつなぎ直さないのはヒゲの曲線の決まり）。c-1のテストで、組み立てた曲線と同じ形の図形データのパスのヒゲの一覧・引いた結果を確かめる。結果は5章に書く。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/shapes/`（図形クラス・共通の関数）、`./js/core/`（規則・入力の状態・押下の表・カーソル・入力・描画）、`./js/main.js`、`./index.html`、`./test/`
*   **関連する論理クラス**:
    *   新規：`BezierHandleRules`（`core/`の規則。出すヒゲの一覧・当たり・引いた点）
    *   変更：`BezierHandle`（一覧・引いた結果）、`Path`・`Line`・`Rect`・`Ellipse`（契約の2メソッド）、`ShapeFactory`（契約の数の文だけ）、`InputModes`、`PressActionRules`、`CursorShapeRules`、`InputTracker`、`CanvasManager`、`main.js`、`index.html`

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `shapes/`：図形種別ごとのデータ保持・描画・当たり判定・図形データとの相互変換。図形クラス／共通の関数（`BezierHandle`を含む）／図形をまたぐ規則。図形クラスに基底クラスは無く、共通部分は関数の切り出しで共有する。
    *   `core/`：横断的な処理・状態を持たない規則の関数・状態を持たないレンダラー。
    *   importの表（変えない）：`js/core/ -> js/core/`、`js/core/ -> js/shapes/ 出元だけ: ShapeFactory`（ほか`RotationRules`の行）、`js/shapes/ -> js/shapes/`、`js/main.js -> js/edit/ js/io/ js/core/ js/palette/ js/wiring/`（`main.js`は`shapes/`をimportしない）。
    *   判断の要る向き：`core/`内は、処理・レンダラー・状態を持つクラスが規則の関数をimportする向き／規則が別の規則をimportする向き／`InputModes`をimportする向き。規則が状態を持つクラスをimportしない。規則どうしは一方向。
*   **責務の持ち主（同 2章）**：
    *   画面の配色（色の値） → `index.html`の配色の定義だけ（ヒゲの色はここに足し、`main.js`が読んで渡す）。
    *   履歴の積み方 → `js/core/HistoryManager.js`の`beginEdit`・`commitEdit`だけ（1回の引きを1件）。
    *   再描画・UI同期のきっかけ → `js/main.js`の`renderCurrentState`と各`sync*`関数だけ。
    *   点の種類（なめらか・角）の判定 → `js/shapes/BezierHandle.js`の`isSmoothAnchor`だけ。この1行を開発資料の責務の持ち主に足すかは17-01aのタスク9で判断する。足したならその行を参照し、足さなかったなら`js/shapes/BezierHandle.js`先頭の責務（点の種類の判定の唯一の箇所）を参照する。どちらでも、ほかで判定を写さずこの関数を呼ぶ決まりは同じ。
*   **各ファイルの先頭の責務定義（抜粋）**：
    *   `CanvasManager.js`：Canvas要素への純粋な描画処理。描画変換・配色は引数から毎フレーム設定し、状態は保持しない（下絵の枠の色は引数の色の値）。
    *   `InputTracker.js`：ユーザー入力のModel・ビュー変換への反映と、カーソルの適用（形の判定は規則の関数へ渡すだけ）。修飾キーの読み取りは規則の関数へ渡すこと。`edit/`をimportしない。
    *   `VertexHandleRules.js`：頂点の選択モードで描く頂点のハンドルの一覧・範囲。`CanvasManager`は状態・図形を知らず、`main.js`は判定・計算を持たず、`InputTracker`は図形種別を知らないため、`core/`に置く（ヒゲの一覧の`BezierHandleRules`も同じ理由で`core/`に置く）。
    *   `PointHitRules.js`：頂点のハンドル・本体・空白の当たり分類。頂点でないハンドルは当たりにしない（ヒゲの先は当たり分類に入れず、`BezierHandleRules`で別に調べる）。
    *   `PressActionRules.js`：押したときに始める操作の判定表。importなし・DOMなし。
    *   `CursorShapeRules.js`：カーソルの値を決める規則。importは`InputModes`・`ScaleHandleRules`・`RotationRules`のみ。
    *   `InputModes.js`：入力の状態と操作モードの値の定義だけ。
    *   `UnitSnapRules.js`・`MoveDirectionRules.js`：丸め・45°の限定の規則。importなし。
    *   `HistoryManager.js`：履歴の保持と記録・取り消し・やり直し（スナップショットの取得・適用は注入）。
    *   `main.js`：インスタンス化・注入・イベントバインドと決められた順の呼び出し。判定・作業データの中身の解釈は持たない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし（新しいファイル`core/BezierHandleRules.js`は`core/`内の規則で、importの向きは今の表と判断の要る向きの項に入る。`Path.js`→`BezierHandle.js`は`shapes/`内。点の種類の判定の責務の持ち主の1行は、足すかを17-01aのタスク9で判断済みで、本書では足さない）。

## 3. タスクリスト
各タスクの作業内容の最後の3項目（JSDocの確認・詳細作業内容の記入・開発資料の更新予定の追記）は、REQの「タスクごとの作業」で、どのタスクでも行う。

*   [x] タスク1: 出すヒゲの一覧と引いた結果を図形の側に足す（要件3・8・9）
    *   **監査** : あり（図形の契約の追加・新しい計算）
    *   **対象ファイル** :
        *   `./js/shapes/BezierHandle.js` :（更新）
        *   `./js/shapes/Path.js` :（更新）
        *   `./js/shapes/Line.js`・`./js/shapes/Rect.js`・`./js/shapes/Ellipse.js` :（更新）
        *   `./js/core/ShapeFactory.js` :（更新。先頭の手順の契約の数の文だけ）
        *   `./test/shapes/BezierHandle.test.js`・`./test/shapes/Path.test.js` :（更新）
        *   `./test/shapes/Line.test.js`・`./test/shapes/Rect.test.js`・`./test/shapes/Ellipse.test.js`・`./test/shapes/OutlineMethods.test.js` :（更新。契約のメソッドを確かめる所）
    *   **作業内容** :
        *   `BezierHandle.js`に`listBezierHandles`・`moveBezierHandle`と、ヒゲの名前を作る・読む非公開の関数を足す（2章）。先頭の責務とJSDocに、ヒゲの名前の形、出すヒゲの範囲、なめらかな点の反対側の回し方（長さを保つ・引いた側の長さ0では回さない）、`breakSmooth`の意味を書く。
        *   `Path.js`に`getBezierHandles(vertexIndexes)`・`createWithBezierHandle(name, x, y, breakSmooth)`を足し（`BezierHandle.js`を呼ぶだけ）、クラスJSDocの契約の列挙と先頭の責務（ヒゲを読む・引いた図形を作る）を直す。
        *   `Line`・`Rect`・`Ellipse`に、空配列・`null`を返す2メソッドを足し、クラスJSDocの契約の列挙を直す。
        *   `ShapeFactory`の先頭の「21メソッドの契約」を23にし、2つのメソッドの約束（ヒゲが無い図形は空配列・`null`）を足す。
        *   テスト：ヒゲの一覧（選んだ点の両側・隣のこちら側・同じ区間を2回挙げない・長さ0を出さない・直線の区間の側は出さない・閉じたパスの折り返し・パス以外は空）、引いた結果（なめらかな点で反対側が一直線・長さを保つ、角の点で引いた側だけ、`breakSmooth`で引いた側だけ・結果が角、引いた側の長さ0、不正な名前で`null`、`id`・スタイルが同じ・元の図形を変えない）、JSから組み立てた曲線と同じ形のデータで同じく働くこと（【Phase11-06a】）。点の種類は`isSmoothAnchor`で確かめる。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク1を記入し、5章の【Phase11-06a】の結果を書く。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定なし）。

*   [x] タスク2: ヒゲの一覧・当たり・引いた点の規則と、入力の状態・押下の表・カーソルの規則（要件3・9）
    *   **監査** : あり（新しい規則と押下の表の優先順位の変更）
    *   **対象ファイル** :
        *   `./js/core/BezierHandleRules.js` :（新規）
        *   `./test/core/BezierHandleRules.test.js` :（新規）
        *   `./js/core/InputModes.js` :（更新）
        *   `./js/core/PressActionRules.js`・`./test/core/PressActionRules.test.js` :（更新）
        *   `./js/core/CursorShapeRules.js`・`./test/core/CursorShapeRules.test.js` :（更新）
        *   `./test/core/InputModes.test.js`（入力の状態の一覧を確かめる所）:（更新）
    *   **作業内容** :
        *   `BezierHandleRules.js`を作る（先頭に責務とimportの限り、2章の3つの関数とJSDoc。ヒゲの先と点の当たりの優先は押下の表で決めること、範囲選択はヒゲを選ばないことを書く）。
        *   `InputModes`に`DRAGGING_BEZIER_HANDLE`を足す（`CANCELABLE_DRAG_STATES`に入れない理由をJSDocに書く）。
        *   `PressActionRules.resolveVertexPressAction`に第4引数`bezierHandle`と先頭の行を足し、`VertexPressAction`の型と表のJSDocを直す。先頭の責務の「第3引数・第4引数」の文に合わせて、頂点の選択の表のヒゲの先の引数も書く。
        *   `CursorShapeRules`の（2a）と`CursorShapeInput`・`isLeftDragState`の列挙を直す。
        *   テスト：`collectBezierHandles`（頂点の選択のモードだけ・選んだ図形だけ・頂点の選択が無い図形は出さない・描画の順）、`hitTestBezierHandle`（許容の内外・重なったときは手前）、`resolveBezierHandleDragPoint`（そのまま・スナップの丸め・`Shift`の45°（点からの向き）・`Shift`と丸め・`step`が`null`）、`resolveVertexPressAction`（ヒゲの先があれば頂点の当たり・選択・`Ctrl`によらず`dragBezierHandle`＝ヒゲの当たりの優先、無ければ今の表）、カーソル（ドラッグ中・ヒゲの先の上で`'move'`）、`InputState`の値。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク2を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定なし）。

*   [x] タスク3: ヒゲを描く（要件3）
    *   **監査** : あり（配色の定義・描画・配線の3つのファイルにまたがる）
    *   **対象ファイル** :
        *   `./index.html` :（更新。配色の定義だけ）
        *   `./js/main.js` :（更新）
        *   `./js/core/CanvasManager.js` :（更新）
    *   **作業内容** :
        *   `index.html`の配色の定義に`--color-bezier-handle: var(--color-accent);`（役割のコメント付き）を足し、先頭のコメントの`main.js`が読む色の項に足す。
        *   `main.js`：起動時に`--color-bezier-handle`を1回読み（下絵の枠の色の読み方の隣）、`renderCurrentState`で`bezierHandles: collectBezierHandles(…)`と`bezierHandleColor`を`render`へ渡す。`renderCurrentState`のJSDocに足す。
        *   `CanvasManager`：定数（線の太さ・先の印の直径。画面上のpx）と`render`の引数`bezierHandles`・`bezierHandleColor`、非公開の描画メソッドを足し、描く順（線は頂点のハンドルの前、先の印は後）と色が空なら描かないことをJSDocに書く。先頭の責務の描くものの列挙に「ヒゲ」を足す。状態・図形は持たない。
        *   DOM・Canvasの描画にはテストを置かない（開発資料の「自動テスト」の項）。`node --test`の全件合格を確かめる。
        *   JSDoc・CSSのコメントの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク3を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定なし）。

*   [x] タスク4: ヒゲの先を押して引く（要件3）
    *   **監査** : あり（入力の状態・履歴の積み方に関わる）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
    *   **作業内容** :
        *   2章「ヒゲを引く操作」のとおり、頂点の選択のモードの押下（ヒゲの先を先に調べて第4引数に渡す）、`DRAGGING_BEZIER_HANDLE`の開始・閾値での`beginEdit`・追従（規則で先を求め、控えの図形の`createWithBezierHandle`を`replaceShapesKeepingIds`で差し替える）・離す・中断（`commitEdit`・控えを消す）、ホバーのカーソルを足す。吸い付きは照会しない。
        *   押した時点の図形の控えの作業用フィールドを足し、寿命（`#beginLeftDrag`で設定・`#finishLeftDrag`でnull）をJSDocに書く。
        *   `#isLeftDragState`（今の1635行付近）の並びに`InputState.DRAGGING_BEZIER_HANDLE`を足し、そのJSDocの状態の列挙にも足す。足さないと、`#applyLeftDragUpdate`は先頭の`if (!this.#isLeftDragState()) { return; }`で返ってしまい、ヒゲの追従が動かない（本書の作成時にソースで確かめた）。この関数はほかに、`handleWheel`のドラッグ中のズームの直後の追従のし直し（今の1613行付近）と、`#updateCursor`がカーソルの規則へ渡す`isLeftDragState`（今の2560行付近）でも使われるので、ヒゲの引きでもズームの直後に追従し直し、カーソルの規則にも左ドラッグ中として渡る（c-2で`CursorShapeRules`側の`isLeftDragState`の列挙に足すのと合う）。
        *   クラスのJSDoc（入力の状態の列挙・頂点の選択のモードの説明）、`handleMouseDown`・`handleMouseMove`・中断のJSDocに、ヒゲの先の優先・`Alt`・`Shift`を読む時点・`Esc`で戻さないことを書く。先頭の責務の操作の列挙に「ヒゲを引く」を足す（3行以内を保つ）。
        *   先頭の責務の「修飾キーの読み取りは、…にだけ使う」の並び（`js/core/InputTracker.js`の3行目。今は「規則の関数へ渡すこと、Altで注入された複製を呼ぶかを決めること、…、下絵のドラッグでShift・Altを規則の関数へ渡すこと」）に、「ヒゲのドラッグでShift・Ctrlを規則の関数（`resolveBezierHandleDragPoint`・`resolveUnitSnapStep`）へ、Altを図形の`createWithBezierHandle`へ渡すこと」を足す（Altを渡す先は規則の関数ではなく図形のメソッドなので、並びの中で分けて書く。3行以内を保つ）。
        *   判定・計算（出すヒゲ・当たり・引いた点・反対側）を`InputTracker`に書かない（規則・図形のメソッドを呼ぶだけ）。
        *   `InputTracker`にはテストを置かない（開発資料の「自動テスト」の項）。`node --test`の全件合格を確かめる。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク4を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定なし）。

*   [x] タスク5: 開発資料への反映（固定タスク）
    *   **監査** : なし（資料の反映だけ）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新。『開発資料の更新予定』が「特になし」のままなら変えない）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確かめる。予定があれば資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方が変わるときだけ、今の形を書く）。「特になし」のままなら資料を変えず、その旨を詳細作業内容に書く。
        *   `node tools/check-rules.js`が終了コード0、`node --test`が全件合格であることを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク5を記入する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 出すヒゲの一覧と引いた結果を図形の側に足す
*   **作業内容** :
    *   `BezierHandle.js`に`listBezierHandles`・`moveBezierHandle`、非公開の`makeHandleName`・`parseHandleName`・`segmentIndexesOfAnchor`を足した。先頭の責務・JSDocにヒゲの名前の形・出すヒゲの範囲・反対側の回し方・`breakSmooth`の意味を記載。
    *   `Path`に`getBezierHandles`・`createWithBezierHandle`（`toJSON()`を渡して`BezierHandle`を呼ぶだけ。`fillGradient`・線の端角も写す）。`Line`・`Rect`・`Ellipse`には空配列・`null`を返す2メソッド。4つのクラスJSDocの契約を23メソッドに直し、`ShapeFactory`先頭の手順の数と約束を直した。
    *   テスト：`BezierHandle.test.js`（一覧・引いた結果・【Phase11-06a】）、`Path.test.js`、`OutlineMethods.test.js`（Line・Rect・Ellipse・弧の空配列・null。Line/Rect/Ellipse個別のテストファイルは変更せず、この共通の所にまとめた）。`node --test`（5604件）・`node tools/check-rules.js`とも合格。
    *   監査の修正：`Path.js`先頭の責務にヒゲの一覧・引いた図形の生成を追記、閉じたパスの折り返し（点0の`bezier-in-0`）のテストを1件追加、5章の【Phase11-06a】欄に結果を記入。
    *   開発資料への影響なし。

### タスク2: ヒゲの一覧・当たり・引いた点の規則と、入力の状態・押下の表・カーソルの規則
*   **作業内容** :
    *   `js/core/BezierHandleRules.js`を新規作成（`collectBezierHandles`・`hitTestBezierHandle`・`resolveBezierHandleDragPoint`。importは`InputModes`・`MoveDirectionRules`・`UnitSnapRules`のみ。ヒゲの先と点の当たりの優先は押下の表で決めること・範囲選択はヒゲを選ばないことをファイル内のコメントに記載）。`hitTestBezierHandle`は当たったヒゲのオブジェクトそのものを返す。
    *   `InputModes`に`InputState.DRAGGING_BEZIER_HANDLE`を足し、`CANCELABLE_DRAG_STATES`に入れない理由をJSDocに記載。
    *   `PressActionRules.resolveVertexPressAction`に第4引数`bezierHandle = null`と先頭の行（`dragBezierHandle`）を足し、型・表・先頭の責務のJSDocを直した。
    *   `CursorShapeRules`：`DRAGGING_BEZIER_HANDLE`状態と入力`bezierHandle`が真のとき`'move'`（(2a)。ヒゲの先は`hit`より先）。`CursorShapeInput`・(0b)・`isLeftDragState`の列挙のJSDocを直した。
    *   テスト：`test/core/BezierHandleRules.test.js`（新規）、`PressActionRules.test.js`・`CursorShapeRules.test.js`・`InputModes.test.js`に追記。`node --test`（5631件）・`node tools/check-rules.js`とも合格。
    *   開発資料への影響なし。

### タスク3: ヒゲを描く
*   **作業内容** :
    *   `index.html`の配色の定義に`--color-bezier-handle: var(--color-accent);`（役割のコメント付き）を足し、先頭のコメントの`main.js`が読む色の項にも足した。
    *   `main.js`：`collectBezierHandles`をimportし、起動時に`--color-bezier-handle`を1回読んで（下絵の枠の色の隣）、`renderCurrentState`で`bezierHandles`・`bezierHandleColor`を`render`へ渡す。`renderCurrentState`のJSDocに追記。
    *   `CanvasManager`：定数`BEZIER_HANDLE_LINE_WIDTH = 1`・`BEZIER_HANDLE_TIP_SIZE = 7`、`render`の引数`bezierHandles`・`bezierHandleColor`、非公開の`#drawBezierHandleLines`（頂点のハンドルの前）・`#drawBezierHandleTips`（後。塗りつぶしの円）を足した。色が空なら描かない。先頭の責務・描画順のJSDocに「ヒゲ」を追記。
    *   `node --test`（5631件）・`node tools/check-rules.js`とも合格。テストは置いていない（DOM・Canvas）。
    *   開発資料への影響なし。

### タスク4: ヒゲの先を押して引く
*   **作業内容** :
    *   `InputTracker.js`のみ変更。`BezierHandleRules`をimportし、非公開の`#findBezierHandle(point)`（`collectBezierHandles`＋`hitTestBezierHandle`を呼ぶだけ）・`#beginBezierHandleDrag`（押した時点の図形のインスタンス・ヒゲの名前・付け根と先の位置・押した位置を`#bezierHandleDrag`に控えて`#beginLeftDrag`）・`#applyBezierHandleUpdate`（`resolveBezierHandleDragPoint`で先を求め、控えの図形の`createWithBezierHandle(name, x, y, event.altKey)`を`replaceShapesKeepingIds`で差し替え。吸い付きは照会しない）を足した。
    *   `handleMouseDown`の頂点の選択の枝で`resolveVertexPressAction`の第4引数に`#findBezierHandle(point)`を渡し、`dragBezierHandle`なら`#beginBezierHandleDrag`（頂点の選択は変えない）。`#onLeftDragStart`の`beginEdit`の条件・`#applyLeftDragUpdate`の振り分け・`#isLeftDragState`に`DRAGGING_BEZIER_HANDLE`を足した。離す・中断は既存の`#finishLeftDrag`の`commitEdit`のまま（`Esc`で戻さない）、`#finishLeftDrag`で`#bezierHandleDrag`をnullに戻す。
    *   ホバー：頂点の選択のモードのmousemoveで`#findBezierHandle`の結果を`#updateCursor`の第6引数へ渡し、規則の入力`bezierHandle`（真偽）にした。
    *   JSDoc：先頭の責務（ヒゲを引く操作・修飾キーの読み取りの並び）、クラスJSDoc、各メソッドのJSDocを直した。`node --test`（5631件）・`node tools/check-rules.js`とも合格。テストは置いていない。
    *   開発資料への影響なし。

### タスク5: 開発資料への反映（固定タスク）
*   **作業内容** :
    *   タスク1〜4の『開発資料の更新予定』はすべて「特になし」で、2章の更新予定も「特になし」のため、`PROJECT_ARCHITECTURE.md`は変えなかった。
    *   `node tools/check-rules.js`は終了コード0、`node --test`は5631件すべて合格。

## 5. 懸念事項・要確認ポイント
*   **関係する範囲の外で読んだもの**：17-01aの5章のとおり（`InputModes.js`・`GradientToolRules.js`・`MoveDirectionRules.js`は本書の設計の手本として読んだ）。
*   **`Esc`でヒゲの引きを戻さない**：頂点のドラッグ（`DRAGGING_HANDLE`）と同じ扱いにした（`CANCELABLE_DRAG_STATES`に入れない）。拡大縮小・回転・グラデーションのドラッグのように`Esc`で戻したい場合は、`CANCELABLE_DRAG_STATES`に足し、中断で控えの図形へ戻す形にできる（本書ではやらない）。
*   **`Alt`のキー**：Windowsのブラウザで`Alt`を押して離すと、ブラウザの側がメニューへフォーカスを移すことがある。`Alt`を押しながら引いて離したあと、キーの操作がキャンバスへ届くかを目視で確かめてほしい（今の`Alt`＋ドラッグの複製と同じ条件）。
*   **長さ0のヒゲは出さない・引き出せない**：点の削除で直線の側にできた長さ0のヒゲや、直線の区間の側の点からは、ヒゲを引き出せない（REQの「今回やらないこと」の「点からヒゲを引き出す操作」）。
*   **ヒゲの先の当たりの優先**：ヒゲの先が点（ほかの図形の点を含む）と重なっている所を押すとヒゲをつかむため、ヒゲの先が点の真上にあるとその点を押してもつかめない（ヒゲを少しずらしてから点を押す）。REQの決定どおり。
*   **持ち越し事項の結果**（タスク1の完了時に記入）：
    *   【Phase11-06a】JSから組み立てた曲線と同じ形のデータでも、ヒゲの一覧・引いた結果が働く（`BezierHandle.test.js`で確認）。頂点を動かしても前後をなめらかにつなぎ直さない決まりのまま。詳細は「タスク1の記録」。
*   **目視で確かめてほしい所**：ヒゲの線と先の印の色・大きさ（`--color-bezier-handle`・直径7px）、選んだ点とその隣のこちら側のヒゲだけが出るか、ヒゲを引いている間の見た目（その場で曲がる・なめらかな点の反対側が付いてくる・`Alt`で引いた側だけ・`Shift`で45°）、取り消し・やり直しで1回の引きが1件か、カーソルの形。
*   『参照する責務』の記述と実コードの相違：特になし（本書の作成時点）。

### タスク4の記録（実装AI）
*   判断：頂点の選択のモードのmousemoveは、これまで外枠のハンドル・回転の範囲を調べて`#updateCursor`へ渡していたが、頂点の選択のモードでは外枠を出さないため、専用の分岐（`hit`とヒゲの先だけ渡す）にした。カーソルは頂点の選択のモードでは今まで同じ結果になるはず（目視で確認してほしい）。
*   注意：ヒゲの当たりは押下・ホバーのたびに`collectBezierHandles`で一覧を作り直す（キャッシュしない）。ホイールでズームした直後の追従のし直しでも`#applyBezierHandleUpdate`が走る。
*   注意：`#bezierHandleDrag.original`は`getEditableShapes()`から取った押下時のインスタンス。ドラッグ中に`replaceShapesKeepingIds`で図形は差し替わるが、控えは更新しない（毎回押した時点の図形から作り直す）。

### タスク1の記録（実装AI）
*   【Phase11-06a】の結果：JSから組み立てた曲線（`cubic`→`'bezier'`、点の折れ角あり）と同じ形のデータでも、ヒゲの一覧・引いた結果が働く（`BezierHandle.test.js`で確認）。頂点を動かしても前後をなめらかにつなぎ直さない決まりのままで、ヒゲは別に引ける。
*   判断：ヒゲの並びは「点の番号の小さい順→前の区間→後の区間→区間内は`control1`→`control2`」とし、`vertexIndexes`の渡された順は使わない（重複・範囲外は無視）。長さ0の判定は付け根の点からの距離（`ZERO_HANDLE_LENGTH`以下は出さない）。
*   注意：`moveBezierHandle`のなめらか判定は、引く前の図形（引数`data`）で毎回行う。呼び出し側（c-4）は押した時点の図形を渡すこと。

### 通しの監査の修正
*   コメントの文言のみ修正（コード・CSSの値・ふるまいは不変）。`MoveDirectionRules.js`の`constrainMoveDirection`のJSDocの呼び元の列挙に`BezierHandleRules`（ヒゲを引くときの向き）を追加。
*   `InputTracker.js`：`handleMouseMove`のJSDocを実際の分岐（選択モード＝外枠のハンドル・回転の範囲、頂点の選択のモード＝ヒゲの先）に合わせた。`#beginLeftDrag`・`#finishLeftDrag`のJSDocの列挙にヒゲを引くドラッグを追加（`#beginLeftDrag`には下絵を引くドラッグも追加。`#finishLeftDrag`には下絵は編集操作として伝えない旨を明記）。
*   `CanvasManager.js`先頭の責務定義と`index.html`の配色の定義のコメント2か所を「下絵の枠の色・ヒゲの色」にした。
*   `node --test`全件合格（5631件）、`node tools/check-rules.js`合格。
