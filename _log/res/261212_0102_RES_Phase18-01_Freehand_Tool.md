# RES: 作業計画・作業レポート (Phase 18-01) : 描いた跡を曲線にする・ツール（フリーハンドの線のツール。ドラッグの跡を少ない点のヒゲの曲線＝ふつうのパスに置き換える）
* 参照元REQ: `./_log/req/261212_0050_REQ_Phase18-01_Freehand_Tool.md`

## 1. 作業目的
左のツールバーのペンのすぐ下に、Photoshop・Photopea のフリーフォームペンにあたる「フリーハンド」（`✎`・`title`「フリーハンド (P)」）を入れる。
*   キャンバスの上で押して引くと、引いている間はマウスの跡が1pxの補助の線（`--color-bezier-handle`）で見える。跡は図形ではない（図形の一覧・保存・履歴に入らない）。
*   離すと、跡に沿った開いたパス（区間`'bezier'`のふつうのパス）が、直前に使った値のスタイルでできる。点の数は跡の点の数よりずっと少ない。急に向きを変えた所は角の点、ゆるやかな所はなめらかな点になる。
*   1回のドラッグで1本・取り消し1件。描き終えるとできたパスを選んだまま点（白の四角）を出し、ツールはフリーハンドのまま。持ち替えで選んだままにする決まりはペン・曲線ツールと同じ。
*   クリックだけ・`Esc`・フォーカスが外れたときは何も作らない（記録しない）。スナップ・吸い付き・`Shift`・`Alt`・`Ctrl`は使わない。いつも開いた新しいパス。
*   `P`はペン → フリーハンド → 曲線ツール → 点の追加 → 点の削除 → 点の切り替え → ペン。数字キーは付けない。
*   当てはめの計算（間引き → 角の見分けで区切る → 区切りごとに Schneider の方法で当てはめ）は、画面・モデルから切り離した状態を持たない関数に置き、`node --test`で確かめる。
*   変えないこと：作業データ・書き出しの形式と版、ペン・曲線ツールの描き方、吸い付きの規則。

## 2. アーキテクチャ設計

### 最初に決めること：フリーハンドの線のツールをどう組み込むか
**結論：図形種別の一覧（`ShapeFactory`の`SHAPE_REGISTRY`）の項として足す**（種別の値`'freehand'`。`toolbar: true`・`digit: null`・`fromJSON: null`。並びはペンの次・曲線の前）。ただし、続けて引く線のツールの種類（`PathJoinRules`の`DRAWN_LINE_TOOL`・`isDrawnLineTool`）には**入れない**。

比べた結果（A＝`SHAPE_REGISTRY`の項、B＝図形種別でない新しいツールの識別子）：

| 比べる所 | A：`SHAPE_REGISTRY`の項 | B：新しいツールの識別子 |
|---|---|---|
| ツールの識別子・押し込み（`ToolRules`） | `TOOL_IDS`は`SHAPE_TYPES`から自動で入り、`resolveActiveTool`は作成モードの図形種別をそのまま返すので変えない | 操作モードに無いので、新しい操作モードか、点のツール（`AnchorTool`）のような作成モードの中の持ち分けを足し、`TOOL_IDS`・`resolveActiveTool`・`InputTracker.setMode`・`main.js`の`toolActions`を変える |
| `P`の仲間の順の表 | `PEN_FAMILY_TOOL_IDS`へ`FREEHAND_SHAPE_TYPE`を1つ足すだけ | 同じく足す（識別子の値を新しく定義する） |
| 数字キーを付けない項 | `getToolDigit`は`null`を返す。`KeyboardShortcuts`は`SHAPE_TYPES`から項を作るので、`digit`が`null`の種別を除く1か所の直しが要る（直さないと`Digitnull`の項ができる） | 数字キーの表に入らないので直し不要 |
| オプションバー（`OptionBarGroupRules`） | `SHAPE_TYPES`にあるのでスタイルのまとまりだけが自動で出る（変えない） | `GROUPS_BY_TOOL`へ1項足す |
| 持ち替えで選択を保つ（`SelectionKeepRules`） | 作成モードのまま。「ペン・曲線ツールか」の真偽値に並べて「フリーハンドか」の真偽値を受ける（規則を1か所直す） | 新しい操作モードからの切り替えを足す（規則の表が増える） |
| 描き終えたパスの点（`VertexHandleRules`） | 作成モードで選んだパスの点を出す今の決まりがそのまま効く（コードは変えない。先頭の責務定義・JSDocの「ペン・曲線ツール」にフリーハンドを足すだけ） | 新しい操作モードを点を出すモードに足す |
| カーソル（`CursorShapeRules`） | 作成モードは`'crosshair'`（ペンと同じ。変えない） | 新しい操作モードの行を足す |

A は今の仕組み（作成モード・図形種別・直前に使った値・描き込む先・選んだパスの点の表示）にそのまま乗り、直すのは`KeyboardShortcuts`の数字キーの1か所と`SelectionKeepRules`の引数1つで済む。B は操作モードを1つ増やすのと同じだけの変更が`InputTracker`・規則・`main.js`に散る。よって A にする。

`DRAWN_LINE_TOOL`・`isDrawnLineTool`に入れない理由：この判定は「点を打って続けて引く線」の見分けで、端点への吸い付き（`EndpointSnapRules.isSnapDrawShapeType`）・頂点への吸い付き（`VertexSnapRules.isVertexSnapDrawStartShapeType`）・続けて引く線の手順（`resolveDrawnToolMode`）・`InputTracker.setMode`/`setShapeType`の選択を保つ判定に使われている。入れると吸い付き・クリックで点を打つ流れが働いてしまう（要件3に反する）。フリーハンドの見分けは新しいファイル`js/shapes/FreehandRules.js`の`FREEHAND_TOOL`・`isFreehandTool`だけが持ち、`InputTracker`・`EndpointSnapper`は図形種別を不透明な値として渡す。

`SHAPE_REGISTRY`の`create`（`VectorModel.startDraft`だけが呼ぶ）：フリーハンドは引いている間に作成途中の図形を持たない（薄くしない・図形でない）。離して当てはめた結果を確定するときに、ペンの描き終え（`EndpointSnapper.#commitDrawnShape`。`replaceDraft`から始まり作成途中の図形が要る）を共有するため、`EndpointSnapper`が`model.startDraft(始点, 'freehand')`で仮の作成途中の図形（`FreehandRules.createFreehandDraft`：頂点2つ・`'line'`の区間1つの開いたパス）を作ってから、すぐ当てはめた結果で置き換えて確定する（同じイベントの中で続けて行うので画面には出ない）。

### 要件1: ツールバー・キー
*   `ShapeFactory`：`SHAPE_REGISTRY`のペンの次に`{ type: FREEHAND_TOOL, label: 'フリーハンド', toolbar: true, digit: null, create: (x1, y1, x2, y2) => createFreehandDraft(x1, y1, x2, y2), fromJSON: null }`。`FREEHAND_SHAPE_TYPE`（`= FREEHAND_TOOL`）を`PEN_SHAPE_TYPE`と同じ形で出す（`ToolRules`の`P`の表のため）。`SHAPE_TYPES`は`['pen', 'freehand', 'curve', 'arc', 'rect', 'circle']`になる。
*   `KeyboardShortcuts`：数字キーの項は`SHAPE_TYPES`のうち`ShapeFactory.getToolDigit(type) !== null`の種別だけから作る。
*   `ToolRules`：`PEN_FAMILY_TOOL_IDS = [PEN_SHAPE_TYPE, FREEHAND_SHAPE_TYPE, CURVE_SHAPE_TYPE, AnchorTool.ADD, AnchorTool.DELETE, AnchorTool.CONVERT]`。`TOOL_IDS`・`resolveActiveTool`は変えない（自動で入る）。
*   `index.html`：`#tool-pen`の次（`#tool-curve`の前）に`<button type="button" id="tool-freehand" class="tool-btn icon-btn" title="フリーハンド (P)">✎</button>`。
*   オプションバー：`SHAPE_TYPES`にあるので、スタイルのまとまりだけが出る（`OptionBarGroupRules`は変えない。テストで確かめる）。カーソル：作成モードは`'crosshair'`（`CursorShapeRules`は変えない）。

### 要件2: 描く（引いている間の跡・離したときの流れ）
*   跡（ワールド座標の点の並び）は`InputTracker`の作業用フィールド`#freehandTrace`だけが持つ（押下から離す・中断まで。`VectorModel`・作業データ・履歴に持たせない）。描画は`main.js`の`renderCurrentState`が`inputTracker.getFreehandTraceView()`を照会して`CanvasManager.render`の新しい引数`freehandTrace`へ渡し、`CanvasManager`が1px（`÷ view.scale`）の実線を`bezierHandleColor`（`--color-bezier-handle`。今ヒゲに渡している値）で描く（グラデーションの引き直しの線の後・作成中の図形の前）。
*   再描画のきっかけ：引いている間はモデルが変わらないので、`InputTracker`は跡が変わるたびに注入の補助（`InputAssist`の新しい項目`notifyFreehandTraceChange()`。既定は何もしない）を呼び、`main.js`がその実体として`renderCurrentState()`を渡す（再描画のきっかけは`main.js`の`renderCurrentState`のまま。`renderCurrentState`のJSDocの経路の一覧に足す）。
*   離したとき：`InputTracker`は跡を注入の補助`commitFreehandLine(trace, 図形種別)`（実体は`EndpointSnapper`）へ渡すだけ。`EndpointSnapper.commitFreehandLine`は：
    1.  `buildFreehandPath(trace, resolveFreehandFitLengths(screenLengthToWorld))`（`FreehandRules`）。`null`なら何もせず`false`（記録しない）。
    2.  `model.startDraft(結果の始点.x, 結果の始点.y, tool)`（仮の作成途中の図形）。
    3.  `#commitDrawnShape(結果)`（今の手順のまま：`replaceDraft` → `beginEdit` → `commitDraft({ atInsertTarget: true })` → `commitEdit` → `setSelection([id], { keepsCollapsed: true })`）。`true`を返す。
    *   これで直前に使った値（`replaceDraft`が当てる）・描き込む先・記録1件・確定した図形を選ぶ決まりはペンの描き終えと同じ1か所（`#commitDrawnShape`）を通り、書き写さない。
*   描き終えた後：選択集合が空でなく作成モードなので、`VertexHandleRules`の今の決まりで点（白の四角）が出る（コードは変えない。先頭の責務定義・`collectVertexHandles`のJSDocの「ペン・曲線ツール」をタスク4で「ペン・曲線ツール・フリーハンド」に直す）。「選択パス以外を半透明」も今の決まりどおり（引いている間は作成途中の図形も選択も無いので薄くしない）。

押す・引く・離す・`Esc`・中断の表（`InputTracker`。図形作成モードで図形種別がフリーハンド＝補助の`isFreehandTool(currentShapeType)`が真のとき）：

| きっかけ | 起きること |
|---|---|
| 左ボタンを押す（待機・`Space`もキャンバス移動モードでもない） | `DragTracker`のセッションを始める（閾値`DRAG_START_THRESHOLD`・click抑止`'always'`）。始められたら、選択（図形かフォルダ）があれば`model.clearSelection()`（描き込む先は残る）、`#freehandTrace = [押した所のワールド座標]`、状態を`InputState.DRAWING_FREEHAND`にする。吸い付きの照会・スナップ・修飾キーは見ない |
| 閾値以内の動き | 何もしない（`DragTracker`が閾値を見る） |
| 閾値を超えた後の動き（`onMove`） | カーソルのワールド座標（丸めない）を跡の末尾へ足し、`notifyFreehandTraceChange()`。`getFreehandTraceView()`が跡の写しを返す（閾値を超えた後だけ） |
| 閾値以内で離す（`onEnd`の`moved`が偽） | 跡を捨てて待機へ。何も作らない・記録しない。続くclickは`'always'`で抑止（描き始めない）。選択は押した時点で外れたまま |
| 閾値を超えて離す（`onEnd`の`moved`が真） | 離した所を跡の末尾へ足し、跡を控えから外して状態を待機へ戻してから、補助の`commitFreehandLine(跡, 図形種別)`。結果が作れなければ何も起きない（記録しない）。最後に`notifyFreehandTraceChange()`（跡を消す再描画） |
| 引いている途中の`Esc` | `DRAWING_FREEHAND`を`CANCELABLE_DRAG_STATES`に入れるので、`KeyboardShortcuts`の`isCancelableDrag`が真になり`cancel`が呼ばれる → `cancelDraftOrClearSelection`の(1)が`DragTracker.cancel({ suppressClick: true })` → `onCancel`で跡を捨てて待機へ、`notifyFreehandTraceChange()`。記録しない |
| ウィンドウのフォーカスが外れる | `DragTracker`の`blur`の中断 → 同じ`onCancel` |
| `setMode`・`abortOngoingOperation`（中断） | `#abortOngoingOperation`の`DragTracker.cancel()` → 同じ`onCancel` |
| 引いている途中のほかのキー | `KeyboardShortcuts`はドラッグ中（`isDragging`）は受けない（今のまま） |
| 引いている途中のホイール | 今のまま拡大縮小できる（跡はワールド座標なので崩れない。当てはめの長さは離した時点の倍率で直す） |
| 引いている途中の中ボタン | 今のまま（セッション中はパンを始めない） |
| 待機のclick（防御） | 図形種別がフリーハンドなら描き始めない（`#beginDrawing`を呼ばない）。押下の`'always'`で通常は来ない |

### 要件3: やめ方・修飾キー
*   上の表のとおり。押した位置・跡の点は`roundPointToUnit`を通さず、`findDrawStartSnap`・`findDrawnLinePointSnap`も呼ばない。`event.shiftKey`・`altKey`・`ctrlKey`は読まない。
*   いつも開いた新しいパス：`commitFreehandLine`は`#reflectDrawnJoin`・`planDrawnLineJoin`を通らない。
*   待機の`mousemove`の吸い付きの表示：今の`findDrawStartSnap('freehand')`は、`isSnapDrawShapeType`・`isVertexSnapDrawStartShapeType`がどちらも偽なので`null`を返す（表示は出ない。変えない）。

### 要件4: 当てはめの計算（新しい2つのファイル）
置き場：`js/shapes/`の「図形をまたぐ規則（`shapes/`の外から使う）」。計算だけのファイルと、ツールの値・画面上のpxの既定値・パスへの組み立てのファイルに分ける。
*   `js/shapes/CurveFitRules.js`（新規。何もimportしない）：跡の点の列から3次ベジェの区間の並びを求める計算だけ。
    *   `export function fitCurveToTrace(trace, lengths)` → `FittedCurve | null`。
        *   `trace`：`Array<{x, y}>`（ワールド座標。書き換えない）。
        *   `lengths`：`CurveFitLengths` = `{ tolerance, minDistance, cornerSpan }`（どれもワールド座標の長さ）。開いた跡だけを受ける。閉じた跡（始点へ戻る跡）は次の作業で`lengths`と別の引数（例：`{ closed: true }`）で足せるよう、引数をオブジェクトで受ける形にしておく（今回は足さない）。
        *   戻り値`FittedCurve` = `{ points: Array<{x, y}>, controls: Array<{control1: {x, y}, control2: {x, y}}> }`（`controls.length === points.length - 1`。新しいオブジェクトで、`trace`と共有しない）。点が2つ未満になるときは`null`。
        *   点の種類は判定しない（ヒゲの値を作るだけ）。例外を投げない。同じ入力なら同じ結果（乱数・時刻を使わない）。
    *   手順（非公開の関数に分ける。名前は実装で決めてよい）：
        1.  **間引き**：`x`・`y`が有限でない点を捨てる。先頭の点を残し、以後は「最後に残した点からの距離が`minDistance`以上」の点だけを残す（同じ位置の点・近すぎる点を捨てる。最後の点を特別扱いしない）。残りが2つ未満なら`null`。
        2.  **角の見分け**：残した点の`i`（両端を除く）ごとに、跡をたどって弧の長さが`cornerSpan`以上離れた前の点`b`と後の点`f`を探す（どちらかが端まで行っても`cornerSpan`に届かなければ、その点は調べない＝端から`cornerSpan`以内に角はできない）。弦`p[i] − p[b]`と`p[f] − p[i]`の向きの差（0°〜180°）が`CORNER_ANGLE_DEGREES`以上の点を候補にし、続けて並ぶ候補のまとまりごとに差が最も大きい点（同じなら先の点）を角にする。角で跡を区切る（角の点は前の区切りの終わりと後の区切りの始め）。
        3.  **区切りごとの当てはめ（Schneider の方法）**：区切り`[a..b]`ごとに、両端の接線（`tHat1`＝`p[a]`から、`a`から後ろへ弧の長さ`cornerSpan`以上の点（区切りの中で届かなければ`p[b]`）への向き、`tHat2`＝`p[b]`から、前へ同じく探した点への向き。長さ0なら隣の点への向き）を求め、
            *   点が2つ：Wu/Barsky の目安（両端から接線の向きへ弦の長さ/3）。
            *   3つ以上：弦の長さで媒介変数を割り当て → 最小二乗で両端の接線の上のヒゲの長さ`αL`・`αR`を求める（行列式が0に近い、または`α`が`弦の長さ × ALPHA_EPSILON_RATIO`以下なら目安の弦の長さ/3。弦の長さが0に近いときは区切りの弧の長さ/3）→ 各点`p[i]`と`B(u[i])`の距離の最大を求め、`tolerance`以下なら採用。最大が`tolerance × REPARAMETERIZE_ERROR_FACTOR`以下なら、ニュートン法で媒介変数を当て直す（`u`は0〜1に収める。分母が0・結果が有限でないときはその点の`u`を変えない）→ 当てはめ直すを最大`REPARAMETERIZE_ITERATIONS`回繰り返し、`tolerance`以下になれば採用。
            *   それでも超えるときは、誤差が最も大きい点`s`（区切りの内側の点）で分け、`s`の接線`c`（`s`から前へ弧の長さ`cornerSpan`以上の点と、後へ同じく探した点の差の向き＝前向き。長さ0なら`p[s−1] − p[s+1]`の向き、それも0なら`tHat2`）を、前の区切りの`tHat2 = c`、後の区切りの`tHat1 = −c`として当てはめ直す。区切りの点の数は毎回減るので必ず終わる（深い再帰を避けるため、作業の列（スタック）で書いてよい。結果の並びは跡の順）。
        4.  分けた所の点は、入る側のヒゲ`p + c·αR`と出る側のヒゲ`p − c·αL'`が同じ直線の上で反対向き・長さが正 → `isSmoothAnchor`で「なめらか」になる。角の点は両側の接線を別々に求めるので、向きの差が`CORNER_ANGLE_DEGREES`以上あれば「角」になる。
        5.  区切りの結果をつなぐ（角の点を重ねて入れない）。
    *   定数（このファイルの中。値と理由をJSDocに書く）：
        *   `CORNER_ANGLE_DEGREES = 60`：「L」の字（90°）・「V」の字の先（120°以上）より小さく、半径40px（画面上）の円を範囲10pxで見たときの向きの差（約14°。速く描いて点の間が16pxでも約23°）に、手の揺れ（範囲10pxで1〜2pxのぶれ＝最大約20°）を足してもまだ大きい値。
        *   `REPARAMETERIZE_ITERATIONS = 4`：Graphics Gems の実装（`maxIterations = 4`）と同じ。
        *   `REPARAMETERIZE_ERROR_FACTOR = 4`：誤差が許容誤差の4倍以内のときだけ当て直す（遠いときは当て直しても届かず、分けた方が早い。Graphics Gems の実装の「許容誤差の数倍以内なら当て直す」にならう）。
        *   `ALPHA_EPSILON_RATIO = 1e-6`：ヒゲの長さが弦の長さに比べて0とみなせるか（Graphics Gems 系の実装の目安）。
*   `js/shapes/FreehandRules.js`（新規。importは`./Path.js`（`Path`・`SEGMENT_KIND_LINE`・`SEGMENT_KIND_BEZIER`）と`./CurveFitRules.js`だけ）：
    *   `export const FREEHAND_TOOL = 'freehand'`（フリーハンドのツールの種類の値。唯一の定義箇所。`core/ShapeFactory`の対応表の種別と同じ値で、`shapes/`は`core/`をimportできないのでこちらを正本とする。`PathJoinRules.DRAWN_LINE_TOOL`と同じ形）。
    *   `export function isFreehandTool(tool)`：`tool === FREEHAND_TOOL`。図形種別を不透明な値として受ける。
    *   非公開の定数（画面上のpx。値と理由をJSDocに書く）：
        *   `FREEHAND_FIT_TOLERANCE_SCREEN_PX = 2`：許容誤差（Photoshop の「曲線の精度」の既定と同じ。発注者の決定。名前の付いた定数1か所。次の作業で描く人が変えられる値に置き換える）。
        *   `FREEHAND_MIN_POINT_DISTANCE_SCREEN_PX = 2`：間引きの距離（許容誤差と同じ。許容誤差より細かい点の間隔は形に効かず、1px刻みの階段状のぶれ・同じ位置の点を落とす。端は最大でこの距離だけ離した所とずれる）。
        *   `FREEHAND_CORNER_SPAN_SCREEN_PX = 10`：角の見分けの範囲と端・分けた所の接線を求める範囲（手の揺れ1〜2pxに対して向きのぶれを抑え、角の位置が範囲の分しかずれない長さ。半径40pxの円で向きの差が約14°にとどまる）。
    *   `export function resolveFreehandFitLengths(screenLengthToWorld, toleranceScreenPx = FREEHAND_FIT_TOLERANCE_SCREEN_PX)` → `CurveFitLengths`：3つの画面上のpxを`screenLengthToWorld`（呼び出しの時点の表示の倍率）でワールド座標の長さに直す。許容誤差だけ引数で差し替えられる（次の作業で描く人の値を渡す）。
    *   `export function buildFreehandPath(trace, lengths)` → `Path | null`：`fitCurveToTrace`の結果から、`new Path(points, false, undefined, undefined, undefined, controls.map((c) => ({ kind: SEGMENT_KIND_BEZIER, control1: c.control1, control2: c.control2 })))`（スタイルは`Path`の既定。確定のとき`VectorModel.replaceDraft`が直前に使った値を当てる）。結果が`null`なら`null`。
    *   `export function createFreehandDraft(x1, y1, x2, y2)` → `Path`：頂点2つ・`'line'`の区間1つの開いたパス（`ShapeFactory`の`'freehand'`の`create`だけが使う。離した直後に当てはめた結果へ置き換える仮の作成途中の図形）。
*   許容誤差の受け渡し：`EndpointSnapper`は注入の`screenLengthToWorld`を`resolveFreehandFitLengths`へ渡すだけ（`JOIN_TOLERANCE_SCREEN_PX`と同じ形）。`InputTracker`・`main.js`・`CanvasManager`は当てはめ・角・間引きを知らない。

### 要件5: できたパスの扱い
*   区間`'bezier'`の開いた`Path`（ペンで描いたパスと同じ形）。作業データ・書き出しの形式と版は変えない。頂点の選択・点のツール・変形・塗り・線・グラデーション・一覧・保存・書き出し・PNGは今のまま効く（どれも図形種別`'path'`として扱う。変えない）。

### 要件6: 自動テスト
*   `test/shapes/CurveFitRules.test.js`（新規）：「L」の字 → 点3つ・真ん中が角の点の座標・各区間は跡に沿う（距離の確かめ）／ゆるやかな弧・円に近い開いた跡 → 間の点がすべてなめらか（結果から`Path`を作って`isSmoothAnchor`）／数百の点の跡 → 結果の点がずっと少ない／跡の各点と結果の曲線の距離が許容誤差に収まる（求め方は下）／同じ入力なら同じ結果／端の場合（点2つ・同じ位置が続く・全部同じ位置・空・1点・有限でない座標）で例外を投げない（全部同じ・空・1点は`null`）／許容誤差を大きくすると点が減る。
    *   距離の求め方：`minDistance`を跡の点の間より小さくして間引かれない跡を渡し、各区間を十分細かく（例：200等分）区切った折れ線との点と線分の距離の最小を、跡の各点について求め、`tolerance × 1.01`以下を確かめる（Schneider の方法は採用した区切りの各点`p[i]`と`B(u[i])`の距離を`tolerance`以下にするので、最も近い所の距離はそれ以下）。補助関数はテストファイルの中に書く。
*   `test/shapes/FreehandRules.test.js`（新規）：`isFreehandTool`／`resolveFreehandFitLengths`（恒等の換算で`{ tolerance: 2, minDistance: 2, cornerSpan: 10 }`、倍率2倍（`(l) => l / 2`）で半分、許容誤差の引数で差し替え）／`buildFreehandPath`（開いたパス・区間がすべて`'bezier'`・「L」で真ん中が角（`isSmoothAnchor`が偽）・弧で間がなめらか・作れないとき`null`）／`createFreehandDraft`。
*   `test/core/ShapeFactory.test.js`・`test/core/KeyboardShortcuts.keydown.test.js`・`test/core/ToolRules.test.js`・`test/core/OptionBarGroupRules.test.js`・`test/core/SelectionKeepRules.test.js`・`test/core/InputModes.test.js`（更新）、`test/edit/EndpointSnapper.freehand.test.js`（新規）。`InputTracker`・`CanvasManager`・`main.js`・`index.html`にはテストを置かない（開発資料の「自動テスト」の項）。

### タスクの分け方（各タスクの終わりで `node --test` が `fail 0`、`node tools/check-rules.js` が終了コード0、画面が開ける）
*   下の層から：計算（タスク1）→ ツールの値と組み立て（タスク2）→ 図形種別の一覧と数字キー（タスク3）→ 入力の状態と持ち替えの規則（タスク4）→ 確定の手順（タスク5）→ 入力（タスク6）→ 描画とつなぐ所（タスク7）→ `P`の順とボタン（タスク8）→ 「作成モードで選択が残るのはペン・曲線ツールで描いたパスだけ」を述べたほかのファイルのJSDoc・コメントの文言（タスク9）→ 資料（タスク10）。
*   タスク3〜7の間は、`TOOL_IDS`に`'freehand'`があるのに`index.html`にボタンが無いので、起動時に`ToolPalette`の`console.warn`（「ツール "freehand" のボタン（#tool-freehand）が見つかりません」）が出る（エラーではなく、画面は開く。ボタンも`P`も無いのでフリーハンドは選べず、作りかけのふるまいに触れない）。タスク8でボタンを足すと消える。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/shapes/` - `CurveFitRules`（新規。当てはめの計算）、`FreehandRules`（新規。ツールの値・画面上のpxの既定値と直し方・パスへの組み立て・仮の作成途中の図形）、`Path`（JSDocのみ。区間の配列で作る呼び手・描き始めで作られる場面の列挙にフリーハンドを足す）
    *   `./js/core/` - `VectorModel`（JSDocのみ。`replaceDraft`の呼ばれる場面にフリーハンドの線の確定を足す。`addShapesWithNewIds`・`replaceShape`の前提の「ペン・曲線ツール」にフリーハンドを足す）、`VertexHandleRules`（JSDocのみ。先頭の責務定義・`collectVertexHandles`のJSDocの「ペン・曲線ツール」にフリーハンドを足し、経緯の書き方を今の形の言い方にする）、`VertexEditRules`・`PressActionRules`（JSDocのみ。作成モードで選んだパスの「ペン・曲線ツール」にフリーハンドを足す）、`ShapeFactory`（対応表に項・`FREEHAND_SHAPE_TYPE`）、`KeyboardShortcuts`（数字キーの無い種別を除く・ドラッグ中の`Esc`の説明）、`InputModes`（`DRAWING_FREEHAND`・`CANCELABLE_DRAG_STATES`）、`SelectionKeepRules`（フリーハンドの真偽値）、`InputTracker`（跡を集める・補助へ渡す・照会）、`CanvasManager`（跡の描画）、`ToolRules`（`P`の仲間の順の表）
    *   `./js/edit/` - `EndpointSnapper`（`isFreehandTool`・`commitFreehandLine`）、`ShapeInserter`・`PathVertexEditor`・`ShapeAlignEditor`・`StyleEyedropper`・`PathJoiner`・`ShapeOrderEditor`（JSDocのみ。前提の「ペン・曲線ツールで描いたパスを選んでいる」にフリーハンドを足す）
    *   `./js/wiring/` - `ItemListWiring`（JSDoc・コメントのみ。行のクリックの「ペン・曲線ツールで描いたパスを選んでいる」にフリーハンドを足す）
    *   `./js/main.js` - 補助の実体（`notifyFreehandTraceChange`）・`renderCurrentState`の`freehandTrace`
    *   `./index.html` - `#tool-freehand`のボタン
    *   `./test/` - `test/shapes/CurveFitRules.test.js`・`test/shapes/FreehandRules.test.js`・`test/edit/EndpointSnapper.freehand.test.js`（新規）、`test/core/ShapeFactory.test.js`・`test/core/KeyboardShortcuts.keydown.test.js`・`test/core/ToolRules.test.js`・`test/core/OptionBarGroupRules.test.js`・`test/core/SelectionKeepRules.test.js`・`test/core/InputModes.test.js`（更新）
*   **関連する論理クラス**: `InputTracker`、`EndpointSnapper`、`CanvasManager`、`VectorModel`（使うだけ。コードは変えず、`replaceDraft`のJSDocと`addShapesWithNewIds`・`replaceShape`の前提のJSDocだけ直す）、`HistoryManager`（使うだけ）、`DragTracker`（使うだけ）、`Path`（使うだけ。コードは変えず、クラス・コンストラクタのJSDocの列挙だけ直す）、規則のファイル `CurveFitRules`・`FreehandRules`・`ShapeFactory`・`ToolRules`・`SelectionKeepRules`・`InputModes`・`KeyboardShortcuts`・`OptionBarGroupRules`（変えない）・`VertexHandleRules`（JSDocのみ）・`VertexEditRules`（JSDocのみ）・`PressActionRules`（JSDocのみ）・`DimUnselectedRules`（変えない）・`CursorShapeRules`（変えない）・`PathJoinRules`（変えない）・`BezierHandle`（`isSmoothAnchor`をテストで使うだけ）、手順・配線のクラス `ShapeInserter`・`PathVertexEditor`・`ShapeAlignEditor`・`StyleEyedropper`・`PathJoiner`・`ShapeOrderEditor`・`ItemListWiring`（コードは変えず、JSDoc・コメントの文言だけ直す）

### 参照する責務
*   **層の地図・import の向き（`PROJECT_ARCHITECTURE.md` 1章から抜粋）**：
    *   本線は `main.js → edit/ → io/ → core/ → shapes/` の一方向。`js/` の実行時の import に循環は無い。
    *   表の行：`js/edit/ -> js/shapes/  出元だけ: PathJoiner EndpointSnapper PathVertexEditor PathSplitEditor PathConvertEditor`（`EndpointSnapper`は`shapes/`のどのファイルもimportできる＝`FreehandRules`をimportしてよい）／`js/core/ -> js/shapes/  出元だけ: ShapeFactory`（`ShapeFactory`は`FreehandRules`をimportしてよい。ほかの`core/`のファイルは`shapes/`をimportしない＝`InputTracker`・`ToolRules`・`KeyboardShortcuts`・`SelectionKeepRules`は`FreehandRules`をimportしない）／`js/shapes/ -> js/shapes/`／`js/core/ -> js/core/`／`js/main.js -> js/edit/ js/io/ js/core/ js/palette/ js/wiring/`／`test/ -> js/ node:`。**本計画では表の行を変えない。**
    *   `core/`：横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー。`core/`内のimportは、処理・レンダラー・状態を持つクラスが規則を、`ShapeFactory`を、`InputTracker`が`DragTracker`を、`InputModes`をimportする向きなど。`ShapeFactory`をimportする規則は`ToolRules`（`SHAPE_TYPES`・`PEN_SHAPE_TYPE`・`CURVE_SHAPE_TYPE`。本計画で`FREEHAND_SHAPE_TYPE`が増える）・`OptionBarGroupRules`・`ItemAttributeRules`。
    *   `shapes/`：図形クラス／図形クラスなどが使う共通の関数／図形をまたぐ規則（`shapes/`の外から使う）の3種類。座標はすべてワールド座標。`shapes/`内は、規則のファイルが図形クラス・ほかの規則のファイルをimportする。
    *   `edit/`：DOM・図形種別の分岐・図形固有のプロパティ名・図形のid形式・操作モードを知らず、`InputTracker`に依存しない。状態を持つ依存（`VectorModel`・`HistoryManager`）は注入で受け取る。
    *   テスト：`node --test`。`main.js`・`wiring/`・`InputTracker`・`CanvasManager`にはテストを置かない（偽の`ctx`で確かめられる範囲は置いてよい）。テストのためにソースを変えない（`export`の追加・private の公開・処理の切り出しをしない）。補助関数はテストファイルの中に書く。`node:test`・`node:assert/strict`だけ。
*   **責務の持ち主（2章から抜粋）**：
    *   履歴の積み方 → `js/core/HistoryManager.js` の `beginEdit`・`commitEdit` だけ（本計画の記録は`EndpointSnapper.#commitDrawnShape`の今の呼び方だけ）。
    *   再描画・UI同期のきっかけ → `js/main.js` の `renderCurrentState` と各 `sync*` 関数・`applyMode`・`applyShapeType`・`applyAnchorTool` だけ（`InputTracker`は注入の`notifyFreehandTraceChange`を呼ぶだけで、実体の`renderCurrentState`を渡すのは`main.js`）。
    *   作業データの形式とその版 → `DocumentSerializer` だけ。スプライトデータ形式 → `SpriteSerializer` だけ（どちらも変えない）。
    *   画面の配色 → `index.html` の配色の定義だけ（跡の色は`--color-bezier-handle`を`main.js`が起動時に読んだ`bezierHandleColor`を使い、新しい色を作らない）。
    *   パスの頂点が「なめらか」か「角」かの判定 → `js/shapes/BezierHandle.js` の `isSmoothAnchor` だけ（当てはめは判定しない。テストは`isSmoothAnchor`を呼んで確かめる）。
    *   続けて引く線のツールの種類（ペン・曲線のツール）の見分け → `js/shapes/PathJoinRules.js` のツールの種類の表だけ（フリーハンドは入れない。見分けは`FreehandRules.isFreehandTool`）。
    *   `P` で切り替えるツールの仲間の順 → `js/core/ToolRules.js` の仲間の順の表だけ。
    *   オプションバーのまとまりの出す・隠す → `js/core/OptionBarGroupRules.js` の `resolveOptionBarGroupVisibility` だけ（変えない）。
*   **各ファイルの先頭の責務定義（抜粋）**：
    *   `ShapeFactory.js`：図形種別一覧の正本（対応表）と、種別に応じたインスタンス生成・図形データからの復元の振り分けを一元的に担うFactory。`core/`層で図形種別の対応づけを許容する唯一の例外。依存の制約：`shapes/`のみをimport。図形種別の追加手順はファイル先頭のコメント。
    *   `ToolRules.js`：ツールの識別子と、操作モード・図形種別・スポイトの待ち受け・点のツールから押し込みの表示にするツールと、`P`で切り替えるツールの仲間の順を求める規則（状態を持たない関数）。仲間を足すときは`TOOL_IDS`に識別子があることを確かめて`PEN_FAMILY_TOOL_IDS`へ足すだけ。
    *   `KeyboardShortcuts.js`：キー→操作の対応表とkeydownの受理判定（ドラッグ中の`cancel`の例外を含む）だけ。操作の実体は注入のコールバック。
    *   `InputModes.js`：入力の状態・操作モード・点のツールの値の定義だけ。import・DOM・判定を持たない。中断できるドラッグの状態を足すときは`CANCELABLE_DRAG_STATES`へ1エントリ足す。
    *   `SelectionKeepRules.js`：ツールの持ち替えで選択集合を保つかを、状態を持たない関数として提供。ペン・曲線ツールかは真偽値で受け取り、図形種別・`VectorModel`・DOMを知らない。importは`InputModes`のみ。→ タスク4で「フリーハンドかも真偽値で受け取る」を足す（先頭・置き場所の理由・各関数のJSDocの「ペン・曲線ツール」の記述を、引数の追加に合う文面にする）。
    *   `InputTracker.js`：ユーザー入力（図形作成…）の解釈とModel・ビュー変換への反映…。図形種別の分岐・判定・計算を持たず、規則と注入の補助へ渡す。`edit/`をimportしない。→ タスク6で「フリーハンドでは押して引いた跡を集めて補助へ渡す」を責務の行に足す（3行以内）。typedef `EndpointSnapAssist`の説明とコンストラクタ第5引数の説明（「吸い付き…の照会と反映」）に「フリーハンドの跡を当てはめた線の確定」を足す。作成モードで選択が残るパスを述べた`setMode`・`setShapeType`・`canDeleteSelection`・`deleteSelection`・`cancelDraftOrClearSelection`の(4-2)・`deleteSelectionOrVertices`・`#beginDrawing`のJSDocの「ペン・曲線ツール」にフリーハンドを足す。
    *   `EndpointSnapper.js`：吸い付きの照会と、吸い付いた端点での描き足し・結合・閉じる操作、ペン・曲線のツールで続けて引く線の…終える操作、ペンの押したまま引く押下の手順のモデルへの反映と、終えた結果の線を選ぶことを、規則に従って行う手順。DOMに触れない。importは`shapes/`の4つの規則だけ。`model`の使うメソッドを列挙している。→ タスク5で「フリーハンドの跡を当てはめた線の確定」を責務の行とクラスJSDocの1行目に、`FreehandRules`をimportの列挙に、`startDraft`を使うメソッドの列挙に足す。「終えた結果の選択」の段落の「作成モードのペン・曲線のツールで描いたパスを選んだままにするため」にフリーハンドを足す。
    *   `CanvasManager.js`：Canvas要素への純粋な描画処理のみ。描画変換・配色は引数から毎フレーム設定し、状態を保持しない。→ タスク7で描く物の列挙に「フリーハンドの跡」を足す。
    *   `main.js`：エントリポイントとして各モジュールのインスタンス化・依存の注入・イベントバインドと連携。判定ロジックは持たない。
    *   `VertexHandleRules.js`（コードは変えない。タスク4でJSDoc・先頭の責務定義の文言だけ直す）：頂点の選択モードと作成モード（ペン・曲線ツールで選んだパス）で描く頂点のハンドルの一覧…を、状態を持たない関数として提供する。→ 「ペン・曲線ツール」を「ペン・曲線ツール・フリーハンド」にする（3行以内のまま）。`collectVertexHandles`のJSDocの「描き終えたパスの点を出すために広げた」（経緯の書き方）は、今の形の言い方にする。
    *   タスク9で文言だけ直すファイル（コードは変えない。先頭の責務定義は変えない）：`js/core/VertexEditRules.js`（`resolveDeleteRoute`のJSDoc）、`js/core/PressActionRules.js`（ペンの`Alt`の入口のJSDoc）、`js/edit/ShapeInserter.js`・`PathVertexEditor.js`・`ShapeAlignEditor.js`・`StyleEyedropper.js`・`PathJoiner.js`・`ShapeOrderEditor.js`（クラスJSDocの前提・理由）、`js/wiring/ItemListWiring.js`（`#handleRowClick`のJSDocと中のコメント）。どれも「作成モードで選択集合が空でない（持ち替えで選択を保つ）のはペン・曲線ツールで描いたパスを選んでいるときだけ」という同じ事実を述べているので、フリーハンドで描き終えたパスも選ばれたまま残ることが分かる文面にする。
    *   `VectorModel.js`（コードは変えない。タスク5で`replaceDraft`のJSDocの呼ばれる場面にフリーハンドを足し、`addShapesWithNewIds`・`replaceShape`の前提の「ペン・曲線ツール」にフリーハンドを足す）：`startDraft`（直前に使った値を当てる）・`replaceDraft`（直前に使った値を当て直す。作成途中の図形が無ければ何もしない）・`commitDraft({ atInsertTarget })`・`setSelection`。
    *   `PathJoinRules.js`（変えない）・`BezierHandle.js`（変えない）・`Path.js`（コードは変えない。タスク2・3でクラス・コンストラクタのJSDocの列挙にフリーハンドを足す。コンストラクタ`new Path(points, closed, strokeColor, strokeWidth, fillColor, segments, strokePosition, strokeCapJoin, fillGradient)`、区間の値`{ kind: 'bezier', control1, control2 }`は絶対座標）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章「表で照らせない、判断の要る向き」の規則どうしのimportの項：「`ShapeFactory` を import する規則は `ToolRules`（`SHAPE_TYPES`・`PEN_SHAPE_TYPE`・`CURVE_SHAPE_TYPE`）」を「`ToolRules`（`SHAPE_TYPES`・`PEN_SHAPE_TYPE`・`FREEHAND_SHAPE_TYPE`・`CURVE_SHAPE_TYPE`）」にする。`import-rules` の表は変えない。
*   2章の責務の持ち主に1行足す：「フリーハンドの跡から3次ベジェの区間の並びを求める当てはめ（間引き・角の見分け・区切りごとの当てはめ） → `js/shapes/CurveFitRules.js` の `fitCurveToTrace` だけ（フリーハンドのツールの見分け・画面上のpxの既定値とワールド座標の長さへの直し方・パスへの組み立ては `js/shapes/FreehandRules.js`）」。

## 3. タスクリスト
*   [x] タスク1: 当てはめの計算（`js/shapes/CurveFitRules.js` 新規）
    *   **監査** : あり（新しい計算の仕組み）
    *   **対象ファイル** :
        *   `./js/shapes/CurveFitRules.js` :（新規）
        *   `./test/shapes/CurveFitRules.test.js` :（新規）
    *   **作業内容** :
        *   2章「要件4」の`CurveFitRules`のとおり、`fitCurveToTrace(trace, lengths)`と、非公開の関数（間引き・弧の長さで範囲の点を探す・角の見分け・接線・弦の長さの媒介変数・最小二乗のヒゲの長さ・3次ベジェとその1・2階微分の値・最大誤差と位置・ニュートン法の当て直し・区切りの当てはめ）・非公開の定数（`CORNER_ANGLE_DEGREES`・`REPARAMETERIZE_ITERATIONS`・`REPARAMETERIZE_ERROR_FACTOR`・`ALPHA_EPSILON_RATIO`）を書く。何もimportしない。標準の`Math`だけ。
        *   ファイル先頭の責務定義（3行以内。例：「跡の点の列（ワールド座標）から、間引き・角の見分けで区切ること・区切りごとの3次ベジェの当てはめ（Schneider の方法）で、点の並びと区間ごとの引っ張る点を求める計算を、状態を持たない関数として提供する。点の種類を判定せず、表示倍率・図形クラス・モデル・DOMを知らない。何もimportしない。」）。先頭のコメントに、手順（間引き → 角の見分け → 区切りごとの当てはめ）・各段の値とその理由・角の見分けの決まり・分けた所の点はヒゲを一直線に作り角の点は両側の接線を別々に求めること・点の種類は`BezierHandle.isSmoothAnchor`が決めること・出典（Graphics Gems, 1990, "An Algorithm for Automatically Fitting Digitized Curves"）・閉じた跡は今は受けないこと（次の作業で引数を足す形）を書く。typedef `CurveFitLengths`・`FittedCurve`を書く。
        *   テストを書く（2章「要件6」の`CurveFitRules.test.js`の項目。`isSmoothAnchor`は`../../js/shapes/BezierHandle.js`から、結果からパスの形のデータ`{ points, closed: false, segments: controls.map(...) }`を作って渡す）。数百の点の跡は、半径の大きい弧・ゆるやかな波などを式で作る（乱数を使わない。揺れを入れるなら決まった式で）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク2: フリーハンドのツールの値・既定値・パスへの組み立て（`js/shapes/FreehandRules.js` 新規）
    *   **監査** : あり（新しい規則のファイル。ツールの見分けの正本）
    *   **対象ファイル** :
        *   `./js/shapes/FreehandRules.js` :（新規）
        *   `./js/shapes/Path.js` :（更新。JSDocのみ）
        *   `./test/shapes/FreehandRules.test.js` :（新規）
    *   **作業内容** :
        *   2章「要件4」の`FreehandRules`のとおり、`FREEHAND_TOOL`・`isFreehandTool`・非公開の3つの定数（画面上のpx）・`resolveFreehandFitLengths`・`buildFreehandPath`・`createFreehandDraft`を書く。importは`./Path.js`と`./CurveFitRules.js`だけ。
        *   `Path.js`（JSDocのみ。コードは変えない）：区間の配列で作る呼び手の列挙（クラスJSDoc「区間ごとに種類を指定して作るのは、コンストラクタへ区間の指定の配列を渡す場合（`PathJoinRules`の結合・描き足し・閉じる…）」と、コンストラクタのJSDoc「区間ごとに指定して作るのは、配列を渡す場合（`PathJoinRules`の結合・描き足し・閉じる）」）に「`FreehandRules.buildFreehandPath`（フリーハンドの跡を当てはめた線。区間はすべて`'bezier'`）」を足す。
        *   ファイル先頭の責務定義（3行以内。例：「フリーハンドの線のツールの種類の値と見分け、当てはめの許容誤差・間引きの距離・角の見分けの範囲の画面上のpxの既定値とワールド座標の長さへの直し方、当てはめた結果の開いたパスへの組み立てと仮の作成途中の図形を、状態を持たない関数と定数として提供する。表示倍率・`ViewTransform`・モデル・DOMを知らず、換算の関数を引数で受ける。」）。`FREEHAND_TOOL`のJSDocに「`core/ShapeFactory`の対応表の種別と同じ値で、こちらが正本。`PathJoinRules`の`DRAWN_LINE_TOOL`には入れない（吸い付き・続けて引く線の手順を使わないため）」と書く。定数のJSDocに値の理由（2章のとおり）と「許容誤差は次の作業で描く人が変えられる値に置き換える（`resolveFreehandFitLengths`の第2引数で差し替える）」を書く。
        *   テストを書く（2章「要件6」の`FreehandRules.test.js`の項目）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク3: 図形種別の一覧にフリーハンドを足し、数字キーの無い種別を数字キーの表から除く
    *   **監査** : あり（図形種別の一覧・キーの表の作り方の変更）
    *   **対象ファイル** :
        *   `./js/core/ShapeFactory.js` :（更新）
        *   `./js/core/KeyboardShortcuts.js` :（更新）
        *   `./js/shapes/Path.js` :（更新。JSDocのみ）
        *   `./test/core/ShapeFactory.test.js` :（更新）
        *   `./test/core/KeyboardShortcuts.keydown.test.js` :（更新）
        *   `./test/core/ToolRules.test.js` :（更新。`TOOL_IDS`の並びの期待だけ）
        *   `./test/core/OptionBarGroupRules.test.js` :（更新。フリーハンドの1件を足す）
    *   **作業内容** :
        *   `ShapeFactory`：`FreehandRules`から`FREEHAND_TOOL`・`createFreehandDraft`をimportし、`SHAPE_REGISTRY`のペンの次に2章「要件1」の項を足す。`export const FREEHAND_SHAPE_TYPE = FREEHAND_TOOL;`を`PEN_SHAPE_TYPE`と同じ形のJSDoc（`ToolRules`の`P`の表のために出す。ほかの場所に`'freehand'`の文字列を書かない）で足す。JSDocを直す：typedef`ShapeRegistryEntry`の`digit`（「数字キーを付けないツールも`null`」）・`create`（freehandは仮の作成途中の図形＝頂点2つ・`'line'`の区間1つの開いたパスを`FreehandRules.createFreehandDraft`が作り、確定のときに当てはめた結果へ置き換える）・`fromJSON`（作業データでは読めない種別に freehand を足す）、`SHAPE_REGISTRY`のJSDoc（'freehand'の項の説明）、`SHAPE_TYPES`のJSDoc、`getToolDigit`のJSDoc（数字キーを付けない種別も`null`）、先頭の「図形種別の追加手順」の2・3（数字キーを付けないなら`digit: null`・`title`に数字を書かない。`KeyboardShortcuts`は`digit`が`null`の種別の項を作らない）。`fromJSON`の例外の文面は変えない。
        *   `KeyboardShortcuts`：`SHORTCUT_BINDINGS`の図形種別の項を`SHAPE_TYPES.filter((type) => ShapeFactory.getToolDigit(type) !== null).map(...)`から作る。`SHORTCUT_BINDINGS`のJSDocの1行目（「数字キーの無い種別（`getToolDigit`が`null`。フリーハンド）は項を作らない」）を直す。
        *   `Path.js`（JSDocのみ。コードは変えない）：クラスJSDocの描き始めで作られる場面の列挙（「パスは`ShapeFactory.create`の曲線のツールの描き始めでも作られる（頂点2つ・区間1つの曲線）」）に、「フリーハンドの確定の前の仮の作成途中の図形（頂点2つ・`'line'`の区間1つの開いたパス。`FreehandRules.createFreehandDraft`）」を足す。
        *   テスト：`ShapeFactory.test.js`の`SHAPE_TYPES`の並び（`['pen', 'freehand', 'curve', 'arc', 'rect', 'circle']`）、`create`の「pen・curve以外」の繰り返しから freehand も除き、`create('freehand', …)`が頂点2つの開いた`'path'`を返すテストを足す、`getToolDigit('freehand')`が`null`、「各種別に数字が1つずつ」を「数字を持つ種別の数字が重ならず、数字を持たないのはフリーハンドだけ」に直す、`fromJSON({ type: 'freehand' })`が「作業データでは読めない図形種別です: freehand」の`Error`、`FREEHAND_SHAPE_TYPE`が`'freehand'`。`KeyboardShortcuts.keydown.test.js`の「SHAPE_TYPES の各種別に数字が1つずつ…」を数字を持つ種別だけで確かめるように直し、`Digitnull`・`Numpadnull`の`code`では何も呼ばれないテストを足す。`ToolRules.test.js`の`TOOL_IDS.slice(6, …)`の期待とテスト名を`['pen', 'freehand', 'curve', 'arc', 'rect', 'circle']`に直す（`resolvePenFamilyTool`のテストはタスク8まで変えない）。`OptionBarGroupRules.test.js`に「フリーハンドではスタイルのまとまりだけが出る」の1件を足す。
        *   このタスクの後、タスク8まで起動時に`ToolPalette`の`console.warn`（#tool-freehand が無い）が出る（2章「タスクの分け方」。エラーではない）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク4: 入力の状態`DRAWING_FREEHAND`と、持ち替えで選択を保つ規則のフリーハンド
    *   **監査** : あり（中断できるドラッグの一覧と、持ち替えの規則の変更）
    *   **対象ファイル** :
        *   `./js/core/InputModes.js` :（更新）
        *   `./js/core/SelectionKeepRules.js` :（更新）
        *   `./js/core/KeyboardShortcuts.js` :（更新。JSDoc・先頭の責務定義の文言だけ）
        *   `./js/core/VertexHandleRules.js` :（更新。JSDoc・先頭の責務定義の文言だけ）
        *   `./test/core/InputModes.test.js` :（更新）
        *   `./test/core/SelectionKeepRules.test.js` :（更新）
    *   **作業内容** :
        *   `InputModes`：`InputState.DRAWING_FREEHAND: 'DRAWING_FREEHAND'`を足し、`InputState`のJSDocに「図形作成モードのフリーハンドで押してから離す・中断するまで（閾値以前を含む）。跡は`InputTracker`の作業用フィールドだけが持つ。作成途中の図形を持たない（DRAWINGと分けたのはこのため）」を書く。`CANCELABLE_DRAG_STATES`の末尾に足し、JSDocを「`Esc`で中断して、引き始めの形に戻す／（フリーハンドは）跡を捨てるドラッグ」の意味に直す。
        *   `SelectionKeepRules`：`keepsSelectionOnModeChange({ fromMode, fromDrawnLineTool, fromFreehandTool = false, toMode })`（行1の条件を「`fromDrawnLineTool`が`true`または`fromFreehandTool`が`true`」にする）と`keepsSelectionOnShapeTypeChange(toDrawnLineTool, toFreehandTool = false)`（どちらかが`true`なら保つ）。どちらも`true`のときだけ真として扱う。先頭の責務定義（3行以内）・置き場所の理由・各関数のJSDocに「フリーハンドかも真偽値で受ける（見分けの持ち主は`shapes/FreehandRules`）。フリーハンドで描き終えたパスもペン・曲線ツールと同じく選んだまま持ち替える」を書く。既存の引数の意味・既定のふるまいは変えない（省いたら今と同じ）。
            *   「ペン・曲線ツール」の記述は、引数の追加に合わせて次の文面にする：先頭の責務定義（3行目）は「ペン・曲線ツールか・フリーハンドかは真偽値で受け取り」（3行以内のまま）／置き場所の理由（7行目）は「ペン・曲線ツールかの見分けは`shapes/PathJoinRules`、フリーハンドかの見分けは`shapes/FreehandRules`が持ち主で、ここは真偽値を受け取るだけ」／`keepsSelectionOnModeChange`の判定の行1（15行目）は「`fromDrawnLineTool`が`true`（ペン・曲線ツール）または`fromFreehandTool`が`true`（フリーハンド）」／`@param`（21行目）の型と説明に`fromFreehandTool`（省略可・既定は偽。切り替える前の図形種別がフリーハンドか。`true`のときだけ真として扱う）を足す／`keepsSelectionOnShapeTypeChange`の説明（31行目）は「切り替え先がペン・曲線ツール・フリーハンドのときだけ保つ（この3つの間は保ち、四角・円・弧などへは外す）」／`@param`（32行目）の`toDrawnLineTool`はそのままにし、`toFreehandTool`（省略可・既定は偽。切り替え先の図形種別がフリーハンドか。`true`のときだけ真として扱う）の`@param`を足す。
        *   `KeyboardShortcuts`：先頭の責務定義・typedef `ShortcutActions`の`isCancelableDrag`・`findCancelableDragBinding`などで「Escで中断できるドラッグ」を列挙している文言に「フリーハンドの線を引く」を足す（コードは変えない。責務定義は3行以内のまま）。typedef `ShortcutActions`の`invertSelection`の説明（「選択モード以外では選択モードへ切り替えた後（ペン・曲線ツールで描いたパスを選んでいるときは選択が保たれてその反転になり…）」）の「ペン・曲線ツール」を「ペン・曲線ツール・フリーハンド」にする。
        *   `VertexHandleRules`（JSDoc・先頭の責務定義の文言だけ。コードは変えない）：先頭の責務定義の「作成モード（ペン・曲線ツールで選んだパス）」と、`collectVertexHandles`のJSDocの「作成モードで選択集合が空でないのはペン・曲線ツールの間だけ（`InputTracker`が持ち替えの規則`SelectionKeepRules`で保つ）」の「ペン・曲線ツール」を「ペン・曲線ツール・フリーハンド」にする（責務定義は3行以内のまま）。同じ文の末尾「で、描き終えたパスの点を出すために広げた」は経緯の書き方なので、今の形の言い方（例：「作成モードを含めるのは、描き終えて選ばれたパスの点を出すため」）にする。
        *   テスト：`InputModes.test.js`の`CANCELABLE_DRAG_STATES`の期待に`DRAWING_FREEHAND`を足し（テスト名も）、`DRAWING_FREEHAND`の値のテストを足す。`SelectionKeepRules.test.js`に、フリーハンド（`fromFreehandTool: true`）から選択・頂点の選択・作成へは保つ／パン・グラデーション・下絵へは外す／作成モード以外からは外す／`true`のときだけ真／`keepsSelectionOnShapeTypeChange(false, true)`は真・`(false, false)`と省いたときは今のまま、を足す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク5: 確定の手順（`EndpointSnapper`の`isFreehandTool`・`commitFreehandLine`）
    *   **監査** : あり（記録・選択を伴う新しい手順）
    *   **対象ファイル** :
        *   `./js/edit/EndpointSnapper.js` :（更新）
        *   `./js/core/VectorModel.js` :（更新。JSDocのみ）
        *   `./test/edit/EndpointSnapper.freehand.test.js` :（新規）
    *   **作業内容** :
        *   `FreehandRules`から`isFreehandTool`・`resolveFreehandFitLengths`・`buildFreehandPath`をimportする。
        *   公開の照会`isFreehandTool(tool)`（`FreehandRules.isFreehandTool`の結果。モデル・記録先を変えない。`InputTracker`がフリーハンドの押下の振り分けと持ち替えの規則へ渡す真偽値に使う）を、`isDrawnLineTool`の次に足す。
        *   公開の`commitFreehandLine(trace, tool)`を足す（2章「要件2」の1〜3の順。`trace`は書き換えない。`tool`は解釈せず`startDraft`へ渡す。結果が作れたら`true`、作れなければ何も呼ばず`false`）。
        *   JSDocを直す：先頭の責務定義（3行以内のまま）に「フリーハンドの跡を当てはめた線の確定」を足す／クラスJSDocの1行目（「吸い付きの照会…と、吸い付いた端点での描き足し・結合・閉じる操作の反映を行うクラス」）に「フリーハンドの跡を当てはめた線の確定」を足す／クラスJSDocの依存の制約（importに`../shapes/FreehandRules.js`、`model`の使うメソッドに`startDraft`（フリーハンドの確定の前の仮の作成途中の図形だけ））／「線を引く手順は、ドラッグによるフリーハンドの線…を持たない」の行から「ドラッグによるフリーハンドの線」を外し、フリーハンドは`commitFreehandLine`が当てはめた結果を吸い付き・描き足し・結合なしで確定することを書く／前提（`commitFreehandLine`は作成途中の図形が無いときに呼ぶ）／通知の回数（照会`isFreehandTool`は通知しない。`commitFreehandLine`は作れたとき`startDraft`・`replaceDraft`・`commitDraft`・`setSelection`の各1回、作れないときは0回）／終えた結果の選択（`#commitDrawnShape`を使う手順に`commitFreehandLine`を足し、括弧「作成モードのペン・曲線のツールで描いたパスを選んだままにするため」を「作成モードのペン・曲線のツール・フリーハンドで描いたパスを選んだままにするため」にする）／`#commitDrawnShape`のJSDocの引数の説明（`buildFinishedDrawnLine`の結果か`buildFreehandPath`の結果）。
        *   `VectorModel.js`（JSDocのみ。コードは変えない）：`replaceDraft`のJSDocの呼ばれる場面（「ペン・曲線のツールで続けて引く線の、点を打つ・最後の点を消す・終えた線の組み立て直しで、edit/EndpointSnapperが呼ぶ」）に「フリーハンドの線の確定（`commitFreehandLine`。仮の作成途中の図形を当てはめた結果へ置き換える）」を足す。`addShapesWithNewIds`のJSDocの前提（「呼び出し側が選択モード・頂点の選択モード、または作成モードのペン・曲線ツールであることを保証すること（選択集合が空でないのは…作成モードのペン・曲線ツールで描いたパスを選んでいる間だけ。`Ctrl`+`D`の複製はペン・曲線ツールで選んでいるときも働く）」）と、`replaceShape`のJSDocの前提（「…または作成モードのペン・曲線ツールで描いたパスを選んでいるとき（`PathJoiner`の`J`）…（選択集合が空でないのは…作成モードのペン・曲線ツールで描いたパスを選んでいる間だけ）」）の「ペン・曲線ツール」を、どれも「ペン・曲線ツール・フリーハンド」にする。
        *   テスト（`test/edit/EndpointSnapper.freehand.test.js`。実物の`VectorModel`・偽の記録先（`beginEdit`・`commitEdit`の回数を数える）・`screenLengthToWorld`は恒等。既存の`test/edit/EndpointSnapper.*.test.js`の作り方にならう）：「L」の跡で`true`・図形1つ（`type`が`'path'`・開いた・区間がすべて`'bezier'`・点3つ）・記録1件（`beginEdit`・`commitEdit`各1回）・選択がその図形のidだけ・作成途中の図形が無い／直前に使った値（`updateNewShapeStyle`で変えた線の色・太さ・塗り）が当たる／描き込む先がある（行の上に置いた）とき、その位置へ入る／全部同じ位置の跡で`false`・図形0・記録0・選択は変わらない／`screenLengthToWorld`を`(l) => l * 10`にすると点が減る（許容誤差が大きくなる）／`isFreehandTool('freehand')`が真・`'pen'`・`'curve'`・`'rect'`が偽／`isDrawnLineTool('freehand')`が偽（ペン・曲線のツールの見分けに入れていない）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク6: 入力（`InputTracker`で跡を集めて補助へ渡す）
    *   **監査** : あり（入力の状態遷移の追加。テストを置けないファイル）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
    *   **作業内容** :
        *   typedef `EndpointSnapAssist`に`isFreehandTool(tool) => boolean`（フリーハンドのツールか。既定は常に偽）と`commitFreehandLine(trace, tool) => boolean`（跡を渡して確定させる。記録・選択は補助側。既定は何もせず偽）を足し、`NO_SNAP_ASSIST`に既定を足す（JSDocの既定の説明も）。typedef `EndpointSnapAssist`の説明（「吸い付き…の照会と反映を委ねる補助」）と、コンストラクタ第5引数`snapAssist`の説明（「吸い付き（結合する吸い付き・吸い付くだけ）の照会と反映を委ねる補助」）に「フリーハンドの跡を当てはめた線の確定」を足す。
        *   typedef `InputAssist`に`notifyFreehandTraceChange() => void`（フリーハンドの跡が変わった・消えたことを外へ伝える。跡そのものは`getFreehandTraceView`で照会させる。既定は何もしない）を足し、`NO_INPUT_ASSIST`・コンストラクタの写し・コンストラクタのJSDocの項目の列挙に足す。
        *   作業用フィールド`#freehandTrace`（`Array<{x, y}>|null`。押下から離す・中断までだけ値を持つ。作業データ・履歴・保存先・`VectorModel`に入れない）を足す。
        *   `handleMouseDown`：ペンの枝（5-1）の次に、「図形作成モード かつ IDLE かつ 補助の`isFreehandTool(currentShapeType)`が真」なら`#beginFreehand(event)`して終える枝を足す（JSDocの判定順に1項足す）。
        *   `#beginFreehand(event)`・`#onFreehandMove(event)`・`#onFreehandEnd(event, moved)`・`#onFreehandCancel()`を、2章「要件2」の表のとおりに書く（`DragTracker.begin`の`{ threshold: DRAG_START_THRESHOLD, suppressClick: 'always' }`。`onStart`は渡さなくてよい）。座標は`getWorldCoordinate(event)`をそのまま使い、`roundPointToUnit`・吸い付きの照会・修飾キーを使わない。離すときは、控えを`null`に・状態をIDLEに戻してから補助の`commitFreehandLine(跡, currentShapeType)`を呼び、最後に`notifyFreehandTraceChange()`と`#updateCursor()`。中断も控えを`null`・IDLE・`notifyFreehandTraceChange()`・`#updateCursor()`。
        *   公開の照会`getFreehandTraceView()`：状態が`DRAWING_FREEHAND`で控えがあり`DragTracker.hasMoved()`が真のときだけ跡の点の写しの配列、それ以外は`null`（読み取り専用。呼び出し元は`main.js`の`renderCurrentState`だけ。`getGradientDrawView`の形にならう）。
        *   `handleClick`：IDLE・図形作成モードで補助の`isFreehandTool(currentShapeType)`が真なら`#beginDrawing`を呼ばずに終える（防御。JSDocにも書く）。
        *   `setMode`の`keepsSelectionOnModeChange`に`fromFreehandTool: this.#snapAssist.isFreehandTool(this.currentShapeType)`を、`setShapeType`の`keepsSelectionOnShapeTypeChange`の第2引数に`this.#snapAssist.isFreehandTool(type)`を渡す。JSDocの「ペン・曲線ツール」の所を次のように直す：`setMode`の(3)の説明は「切り替える前の操作モード・図形種別がペン・曲線ツールか・フリーハンドかを渡す」「保つのはペン・曲線ツール・フリーハンドから選択・頂点の選択・作成のモードへ切り替えるときだけ」、`setShapeType`は「切り替え先がペン・曲線ツール・フリーハンドのとき（`SelectionKeepRules.keepsSelectionOnShapeTypeChange`）は保ち」。
        *   JSDocを直す：先頭の責務定義（3行以内のまま。「図形作成（ペンでは…・フリーハンドでは押して引いた跡を集めて補助へ渡す）」）、クラスJSDocにフリーハンドの段落（跡は作業用フィールドだけが持ち照会させる・当てはめと確定は補助・吸い付き・丸め・修飾キーを使わない・`Esc`・blur・中断で捨てる・状態`DRAWING_FREEHAND`）、クラスJSDocの「選択集合は、図形作成モードでもペン・曲線ツールで描き終えたパス（と持ち替えで保った選択）があるときは空でない」の「ペン・曲線ツール」を「ペン・曲線ツール・フリーハンド」にする、`state`の値の列挙、`isDragging`・`isScalingSelection`・`cancelDraftOrClearSelection`の(1)・`abortOngoingOperation`・`#abortOngoingOperation`・`setMode`の(1)の中断するものの列挙に「フリーハンドの線を引くドラッグ（跡を捨てる。記録しない）」を足す。
        *   JSDocを直す（作成モードで選択集合が空でないのはどのツールで描いたパスかを述べた所。「ペン・曲線ツール」を「ペン・曲線ツール・フリーハンド」にする）：`canDeleteSelection`の「図形作成モードで選択が空でないのはペン・曲線ツールで描いたパスを選んでいるときだけ」、`deleteSelection`の受理条件の括弧「図形作成モード（ペン・曲線ツールで描いたパスを選んでいるとき）」、`cancelDraftOrClearSelection`の(4-2)の括弧「ペン・曲線ツールで描いたパスの選択を外す」、`deleteSelectionOrVertices`（削除の入口の振り分け）の「作成モードで選択が空でないのはペン・曲線ツールで描いたパスを選んでいるときだけ」、`#beginDrawing`の「ペン・曲線ツールで描いたパスを選んだまま描き始めると、そのパスの選択は外れ、描いている線の点の表示に替わる」（フリーハンドの押下は`#beginDrawing`を通らず`#beginFreehand`が同じく選択を外すことを、ここか`#beginFreehand`のJSDocに書く）。
        *   変えないこと：ペン・曲線・弧・矩形・円の流れ、`#isLeftDragState`（フリーハンドは左ドラッグの状態に入れない。追従は専用の`onMove`）、カーソルの規則への渡し方。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク7: 跡の描画とつなぐ所（`CanvasManager`・`main.js`）
    *   **監査** : あり（新しい表示の経路と再描画のきっかけ）
    *   **対象ファイル** :
        *   `./js/core/CanvasManager.js` :（更新）
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   `CanvasManager`：`render`の引数に`freehandTrace = null`（`Array<{x, y}>|null`。ワールド座標）を足し、5-4（引き直しの線）の後・6（作成中の図形）の前に`#drawFreehandTrace(freehandTrace, view.scale, bezierHandleColor)`を呼ぶ。`#drawFreehandTrace`は、倍率が正の有限値でない・色が空文字（文字列でない）・点が2つ未満のときは描かず、それ以外は`FREEHAND_TRACE_LINE_WIDTH`（新しい定数。画面上1px）`÷ scale`の実線（破線なし・`lineJoin`/`lineCap`は`'round'`）で点を順に結ぶ。`save()`/`restore()`でスタイルを残さない。先頭の責務定義（描く物の列挙に「フリーハンドの跡」を足す。3行以内）・`render`のJSDoc（描画順・`state.freehandTrace`・`bezierHandleColor`は跡の線にも使う・薄くしない物の列挙）を直す。
        *   `main.js`：`InputTracker`の第7引数の補助に`notifyFreehandTraceChange: () => renderCurrentState()`を足す（コメント：引いている間はモデルが変わらないので、跡の変化で同じ`renderCurrentState`を呼ぶ。`renderCurrentState`は関数宣言で、呼ばれるのは入力の操作中だけ）。`renderCurrentState`の`canvasManager.render`の引数に`freehandTrace: inputTracker.getFreehandTraceView()`を足し、JSDoc（フリーハンドの跡を`freehandTrace`として渡す・色は`bezierHandleColor`・再描画の経路の一覧に「`InputTracker`の`notifyFreehandTraceChange`」を足す）を直す。`isCancelableDrag`の注入のコメントの列挙に「フリーハンドの線を引く」を足す。次の3か所の「ペン・曲線ツール」を「ペン・曲線ツール・フリーハンド」にする：`renderCurrentState`のJSDocの`vertexHandles`の説明（「作成モード（ペン・曲線ツールで選んだパスの点）のときだけ中身が入る」）、`ensureSelectMode`のJSDoc（「ペン・曲線ツールで選んでいるときは保ち、それ以外は全解除」）、`invertSelection`の注入のコメント（「ペン・曲線ツールで描いたパスを選んでいるときは選択が保たれてその反転になり…」）。`endpointSnapper`の生成の前のコメント（「端点への吸い付き…手順はedit/EndpointSnapperが担い、InputTrackerは注入されたものを呼ぶだけ」）と、`InputTracker`の注入のコメント（「吸い付きの照会と反映としてendpointSnapperを注入する」）に「フリーハンドの跡を当てはめた線の確定」を足す。ここに判定・計算は書かない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク8: `P`の仲間の順と左のツールバーのボタン
    *   **監査** : なし（表への1行の追加とボタンの追加）
    *   **対象ファイル** :
        *   `./js/core/ToolRules.js` :（更新）
        *   `./test/core/ToolRules.test.js` :（更新）
        *   `./index.html` :（更新）
    *   **作業内容** :
        *   `ToolRules`：`ShapeFactory`から`FREEHAND_SHAPE_TYPE`もimportし、`PEN_FAMILY_TOOL_IDS`を2章「要件1」の並びにする。`PEN_FAMILY_TOOL_IDS`・`resolvePenFamilyTool`のJSDocの順の文言（ペン → フリーハンド → 曲線ツール → 点の追加 → 点の削除 → 点の切り替え → ペン）と、`TOOL_IDS`のJSDocのボタンの並びの説明（必要なら）を直す。
        *   `ToolRules.test.js`の`resolvePenFamilyTool`：「ペンからはフリーハンドを返す」「フリーハンドからは曲線ツール」と一回りの順、「ペンの仲間でないどのツールからでもペン」の除く条件に`FREEHAND_SHAPE_TYPE`を足す。`resolveActiveTool(OperationMode.CREATE, 'freehand')`が`'freehand'`のテストを足す。
        *   `index.html`：`#tool-pen`の次（`#tool-curve`の前）に2章「要件1」のボタンを足す。これで起動時の`ToolPalette`の警告が消える。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク9: 作成モードで選択が残るパスを述べたほかのファイルのJSDoc・コメントにフリーハンドを足す
    *   **監査** : なし（JSDoc・コメントの文言だけ。コードは変えない）
    *   **対象ファイル** :
        *   `./js/core/VertexEditRules.js` :（更新。JSDocのみ）
        *   `./js/core/PressActionRules.js` :（更新。JSDocのみ）
        *   `./js/edit/ShapeInserter.js` :（更新。JSDocのみ）
        *   `./js/edit/PathVertexEditor.js` :（更新。JSDocのみ）
        *   `./js/edit/ShapeAlignEditor.js` :（更新。JSDocのみ）
        *   `./js/edit/StyleEyedropper.js` :（更新。JSDocのみ）
        *   `./js/edit/PathJoiner.js` :（更新。JSDocのみ）
        *   `./js/edit/ShapeOrderEditor.js` :（更新。JSDocのみ）
        *   `./js/wiring/ItemListWiring.js` :（更新。JSDoc・コメントのみ）
    *   **作業内容** :
        *   次の記述の「ペン・曲線ツール」を「ペン・曲線ツール・フリーハンド」にするなど、フリーハンドで描き終えたパスも選ばれたまま残ることが分かる文面にする（コード・先頭の責務定義は変えない。行番号は目安なので文面で探す）：
            *   `VertexEditRules.js`：`resolveDeleteRoute`のJSDocの「作成モード（ペン・曲線ツールで選んだパス）だけ受理する」。
            *   `PressActionRules.js`：ペンの`Alt`の入口のJSDocの「ペン・曲線ツールで描いたパスを選んでいるときも選択は変えない」。
            *   `ShapeInserter.js`：クラスJSDocの前提の「作成モードのペン・曲線ツールで描いたパスを選んでいるとき」「作成モードのペン・曲線ツールで描いたパスを選んでいる間だけ」（1行に2か所）。
            *   `PathVertexEditor.js`：`insertAt`の手順の「作成モードのペン・曲線ツールで描いたパスを選んでいる間だけ」。
            *   `ShapeAlignEditor.js`：前提の「作成モードのペン・曲線ツールで描いたパスを選んでいる間」と、「ペン・曲線ツールから選択モード・頂点の選択のモード・作成モードへの持ち替えを除き」。
            *   `StyleEyedropper.js`：待ち受けを操作モードにしない理由の「InputTracker.setModeが選択を保つのはペン・曲線ツールから…への持ち替えだけ」と「作成モードのペン・曲線ツールで描いたパスを選んでいるときだけ」。
            *   `PathJoiner.js`：前提の「ペン・曲線ツールで描いたパスを選んでいるときも選択集合は空でなく、結合が働く」。
            *   `ShapeOrderEditor.js`：前提の「ペン・曲線ツールで描いたパスを選んでいるときも選択集合は空でなく働く」。
            *   `ItemListWiring.js`：`#handleRowClick`のJSDocの「描くツールでペン・曲線ツールで描いたパスを選んでいるときは」と、同じメソッドの中のコメント「ペン・曲線ツールで描いたパスを選んでいると、描き込む先は…」。
        *   直さないもの：「ペン・曲線のツールで続けて引く線」「線を引いている途中」の意味の記述（フリーハンドに当たらない。5章）。
        *   直した後、`js/`で「ペン・曲線ツール」を grep し、残った記述に「作成モードで選択が残るのはどのツールで描いたパスか」の意味でフリーハンドが抜けたものが無いことを確かめる（`SelectionKeepRules`の`fromDrawnLineTool`・`toDrawnLineTool`と見分けの持ち主の説明のように、ペン・曲線ツールかの真偽値そのものを述べる所はそのまま）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク10: 開発資料の反映（固定タスク）
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確認し、開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する。反映は資料冒頭の記載基準に従い、層の地図・責務の持ち主・ソースの引き方が変わるときだけ今の形を書く（ファイルの責務・決まり・手順はソースのコメントに書き、Phaseの番号・経緯は書かない）。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、この最終タスクのみ明示的な例外とする。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 当てはめの計算（`js/shapes/CurveFitRules.js` 新規）
*   **作業内容** :
    *   `js/shapes/CurveFitRules.js`を新規作成（何もimportしない）。公開は`fitCurveToTrace(trace, lengths)`のみ。非公開に、間引き（`thinTrace`）・弧の長さで範囲の点を探す（`findBackward`/`findForward`）・角の見分け（`findCorners`）・端の接線（`estimateEndTangent`）・分けた所の接線（`estimateSplitTangent`）・点が2つの目安（`buildHeuristicBezier`）・弦の長さの媒介変数・最小二乗のヒゲの長さ（`generateBezier`）・3次ベジェと1・2階微分・最大誤差と位置（`measureError`）・ニュートン法（`reparameterize`）・区切りの当てはめ（`fitRange`。スタックで分ける）を書いた。定数は`CORNER_ANGLE_DEGREES=60`・`REPARAMETERIZE_ITERATIONS=4`・`REPARAMETERIZE_ERROR_FACTOR=4`・`ALPHA_EPSILON_RATIO=1e-6`（ほかに「ほぼ0」の下限`TINY`）。先頭の責務定義・手順の説明コメント・typedef`CurveFitLengths`・`FittedCurve`を書いた。
    *   `tolerance`が有限の正でないときは`null`（`minDistance`・`cornerSpan`が不正なら0として扱う）。間引きでは同じ位置の点（距離0）も`minDistance`が0のときに捨てる。
    *   `test/shapes/CurveFitRules.test.js`を新規作成（7件）：「L」の字（点3つ・真ん中が角・距離）／円に近い開いた跡（間がなめらか）／数百の点の波（点が1/10未満・距離が許容誤差×1.01以内）／決定性・引数を書き換えない／許容誤差を大きくすると点が減る／点2つ／端の場合。
    *   `node --test`は fail 0（6528件合格）、`node tools/check-rules.js`は違反0件・終了コード0。

### タスク2: フリーハンドのツールの値・既定値・パスへの組み立て（`js/shapes/FreehandRules.js` 新規）
*   **作業内容** :
    *   `js/shapes/FreehandRules.js`を新規作成（importは`./Path.js`・`./CurveFitRules.js`だけ）。`FREEHAND_TOOL`・`isFreehandTool`・非公開定数3つ（許容誤差2px・間引き2px・角の範囲10px）・`resolveFreehandFitLengths(screenLengthToWorld, toleranceScreenPx)`・`buildFreehandPath`（区間はすべて`'bezier'`・スタイルは`Path`の既定）・`createFreehandDraft`を書いた。
    *   `js/shapes/Path.js`はクラス・コンストラクタのJSDocの「区間の配列で作る呼び手」の列挙に`FreehandRules.buildFreehandPath`を足した（コードは変えていない）。
    *   `test/shapes/FreehandRules.test.js`を新規作成（6件）。弧のテストは半円だと1区間（点2つ）に収まるため、270°の弧にして間の点がなめらかなことを確かめる形にした。
    *   `node --test`は fail 0（6534件合格）、`node tools/check-rules.js`は違反0件。
    *   （未記入）

### タスク3: 図形種別の一覧にフリーハンドを足し、数字キーの無い種別を数字キーの表から除く
*   **作業内容** :
    *   `ShapeFactory`：`FreehandRules`から`FREEHAND_TOOL`・`createFreehandDraft`をimportし、`SHAPE_REGISTRY`のペンの次に`freehand`の項（`toolbar: true`・`digit: null`・`fromJSON: null`）を足した。`FREEHAND_SHAPE_TYPE`を出した。typedef・`SHAPE_REGISTRY`・`SHAPE_TYPES`・`create`・`fromJSON`・`getToolDigit`のJSDocと先頭の追加手順の2・3を直した。
    *   `KeyboardShortcuts`：数字キーの項を`SHAPE_TYPES.filter(getToolDigit !== null)`から作るようにし、`SHORTCUT_BINDINGS`のJSDocを直した。
    *   `Path.js`：クラスJSDocの描き始めで作られる場面にフリーハンドの仮の作成途中の図形を足した（JSDocのみ）。
    *   テスト：`ShapeFactory.test.js`（並び・`FREEHAND_SHAPE_TYPE`・`create('freehand')`・`getToolDigit`・`fromJSON`）、`KeyboardShortcuts.keydown.test.js`（数字を持つ種別だけで確認・`Digitnull`/`Numpadnull`は何も呼ばない）、`ToolRules.test.js`（`TOOL_IDS`の並びの期待）、`OptionBarGroupRules.test.js`（フリーハンドの1件）を直した・足した。
    *   `node --test`は fail 0（6541件合格）、`node tools/check-rules.js`は違反0件。

### タスク4: 入力の状態`DRAWING_FREEHAND`と、持ち替えで選択を保つ規則のフリーハンド
*   **作業内容** :
    *   `InputModes`：`InputState.DRAWING_FREEHAND`を足し、JSDocに説明を書いた。`CANCELABLE_DRAG_STATES`の末尾に足し、JSDocを「フリーハンドは跡を捨てる」を含む文言に直した。
    *   `SelectionKeepRules`：`keepsSelectionOnModeChange`に`fromFreehandTool = false`、`keepsSelectionOnShapeTypeChange(toDrawnLineTool, toFreehandTool = false)`を足した（どちらも`true`のときだけ真）。先頭の責務定義（3行）・置き場所の理由・各関数のJSDocを計画の文面に直した。
    *   `KeyboardShortcuts`（JSDocのみ）：先頭の責務定義・`isCancelableDrag`・`findCancelableDragBinding`の列挙に「フリーハンドの線を引く」を足し、`invertSelection`の説明の「ペン・曲線ツール」にフリーハンドを足した。`VertexHandleRules`（JSDocのみ）：先頭の責務定義と`collectVertexHandles`のJSDocにフリーハンドを足し、経緯の書き方を今の形の言い方にした。
    *   テスト：`InputModes.test.js`（`DRAWING_FREEHAND`の値・`CANCELABLE_DRAG_STATES`の期待）、`SelectionKeepRules.test.js`（フリーハンドの保つ・外す・`true`のときだけ・省略時・`keepsSelectionOnShapeTypeChange(false, true)`）を直した・足した。
    *   `node --test`は fail 0（6547件合格）、`node tools/check-rules.js`は違反0件。

### タスク5: 確定の手順（`EndpointSnapper`の`isFreehandTool`・`commitFreehandLine`）
*   **作業内容** :
    *   `EndpointSnapper`：`FreehandRules`をimportし、`isFreehandTool(tool)`（`isDrawnLineTool`の次）と`commitFreehandLine(trace, tool)`を足した。`commitFreehandLine`は`buildFreehandPath`が`null`なら`false`、作れたら`model.startDraft(始点, tool)`の後に`#commitDrawnShape`を通して`true`（記録1件・確定した図形を選ぶ）。先頭の責務定義（3行のまま）・クラスJSDoc・依存の制約・前提・通知の回数・終えた結果の選択・`#commitDrawnShape`の引数の説明を計画どおり直した。
    *   `VectorModel`（JSDocのみ）：`replaceDraft`の呼ばれる場面にフリーハンドの線の確定を足し、`addShapesWithNewIds`・`replaceShape`の前提の「ペン・曲線ツール」を「ペン・曲線ツール・フリーハンド」にした。
    *   `test/edit/EndpointSnapper.freehand.test.js`を新規作成（8件）：「L」の跡・直前に使った値・描き込む先・同じ位置の跡で`false`・許容誤差の換算で点が減る・`isFreehandTool`・`isDrawnLineTool('freehand')`が偽・跡を書き換えない。
    *   `node --test`は fail 0（6555件合格）、`node tools/check-rules.js`は違反0件。

### タスク6: 入力（`InputTracker`で跡を集めて補助へ渡す）
*   **作業内容** :
    *   `js/core/InputTracker.js`のみ変更。typedef `EndpointSnapAssist`に`isFreehandTool`・`commitFreehandLine`、`InputAssist`に`notifyFreehandTraceChange`を足し、`NO_SNAP_ASSIST`・`NO_INPUT_ASSIST`・コンストラクタの写しに既定を足した。作業用フィールド`#freehandTrace`を足した。
    *   `handleMouseDown`にペンの枝の次・「IDLEでなければ何もしない」の前へ、図形作成モードかつIDLEかつ`isFreehandTool`なら`#beginFreehand`して終える枝を足した。`#beginFreehand`（`DragTracker.begin`・閾値`DRAG_START_THRESHOLD`・`'always'`。始められたら選択を外し、跡を始め、状態`DRAWING_FREEHAND`）・`#onFreehandMove`（跡へ足して`notifyFreehandTraceChange`）・`#onFreehandEnd`（控えを外し状態をIDLEへ戻してから、`moved`なら離した所を足して`commitFreehandLine`、`notifyFreehandTraceChange`、カーソル再評価）・`#onFreehandCancel`（跡を捨てIDLE・通知・カーソル）を書いた。公開の照会`getFreehandTraceView()`（`DRAWING_FREEHAND`で控えがあり`hasMoved()`が真のときだけ写し）を足した。`handleClick`は図形作成モードでフリーハンドなら描き始めない。
    *   `setMode`に`fromFreehandTool`、`setShapeType`に`keepsSelectionOnShapeTypeChange`の第2引数を渡した。
    *   JSDoc：先頭の責務定義・クラスJSDoc（フリーハンドの段落・選択集合の「ペン・曲線ツール・フリーハンド」）・`state`の列挙・`isDragging`・`isScalingSelection`・`cancelDraftOrClearSelection`の(1)(4-2)・`abortOngoingOperation`・`#abortOngoingOperation`・`setMode`・`setShapeType`・`canDeleteSelection`・`deleteSelection`・`deleteSelectionOrVertices`・`#beginDrawing`・`handleMouseDown`の判定順(5-2)・`handleClick`・コンストラクタの引数説明を計画どおり直した。
    *   `node --test`は fail 0（6555件合格）、`node tools/check-rules.js`は違反0件。
    *   計画に無い防御：離したとき、図形種別が途中でフリーハンド以外に替わっていたら`commitFreehandLine`を呼ばず跡を捨てる（`isFreehandTool(currentShapeType)`で確かめる）。
    *   通しの監査の指摘で直した：`isScalingSelection`のJSDoc（対象のドラッグの列挙と`@returns`）にフリーハンドの線を引くドラッグを足した（コメントのみ）。

### タスク7: 跡の描画とつなぐ所（`CanvasManager`・`main.js`）
*   **作業内容** :
    *   `CanvasManager`：`render`の引数に`freehandTrace = null`を足し、引き直しの線（5-4）の後・作成中の図形（6）の前に`#drawFreehandTrace`を呼ぶ（コード内の番号は5-5）。`#drawFreehandTrace`は倍率が正の有限値でない・色が空（文字列でない）・点が2つ未満なら描かず、それ以外は`FREEHAND_TRACE_LINE_WIDTH`（1px）`÷ scale`の実線（`lineJoin`/`lineCap`は`'round'`、`save`/`restore`）で結ぶ。先頭の責務定義・`render`のJSDoc（描画順(2-5)・`freehandTrace`・`bezierHandleColor`が跡にも使われること・薄くしない物の列挙）を直した。
    *   `main.js`：`InputTracker`の第7引数に`notifyFreehandTraceChange: () => renderCurrentState()`を足し、`canvasManager.render`へ`freehandTrace: inputTracker.getFreehandTraceView()`を渡した。`renderCurrentState`のJSDoc（`freehandTrace`・再描画の経路）、「ペン・曲線ツール」にフリーハンドを足す3か所（`vertexHandles`の説明・`ensureSelectMode`・`invertSelection`の注入のコメント）、`endpointSnapper`生成前のコメントと`InputTracker`注入のコメント（跡を当てはめた線の確定）、`isCancelableDrag`の注入のコメントの列挙（フリーハンドの線を引くドラッグ。統括からの指示。コードは変えず）を直した。
    *   `node --test`は fail 0（6555件合格）、`node tools/check-rules.js`は違反0件。

### タスク8: `P`の仲間の順と左のツールバーのボタン
*   **作業内容** :
    *   `ToolRules`：`FREEHAND_SHAPE_TYPE`をimportし、`PEN_FAMILY_TOOL_IDS`を「ペン → フリーハンド → 曲線ツール → 点の追加 → 点の削除 → 点の切り替え」の並びにした。同表・`resolvePenFamilyTool`のJSDoc、`TOOL_IDS`のボタンの並びの説明（フリーハンドはペンの次・曲線ツールの前）を直した。
    *   `index.html`：`#tool-pen`の次に`#tool-freehand`（`✎`・`title`「フリーハンド (P)」）を足した。
    *   `ToolRules.test.js`：ペン→フリーハンド、フリーハンド→曲線ツール、一回りの順、「ペンの仲間でないツール」の除く条件に`FREEHAND_SHAPE_TYPE`、`resolveActiveTool(CREATE, 'freehand')`が`'freehand'`のテストを足した。
    *   `node --test`・`node tools/check-rules.js`は fail 0（6556件合格）、検査は違反0件。
    *   通しの監査の指摘で直した：`index.html`のCSSのコメント（左のツールバーのまとまりの列挙）を「ペン・フリーハンド・曲線ツール・…」にした（コメントのみ）。

### タスク9: 作成モードで選択が残るパスを述べたほかのファイルのJSDoc・コメントにフリーハンドを足す
*   **作業内容** :
    *   計画書の9ファイル（`VertexEditRules`・`PressActionRules`・`ShapeInserter`・`PathVertexEditor`・`ShapeAlignEditor`・`StyleEyedropper`・`PathJoiner`・`ShapeOrderEditor`・`ItemListWiring`）の該当文面の「ペン・曲線ツール」を「ペン・曲線ツール・フリーハンド」にした（JSDoc・コメントのみ。コード・責務定義は不変）。
    *   `js/`を「ペン・曲線ツールで描/選」で grep し、フリーハンドが抜けた記述が残らないことを確認。
    *   `node --test`は fail 0（6556件合格）、`node tools/check-rules.js`は違反0件。開発資料の更新予定への追加は無い。

### タスク10: 開発資料の反映（固定タスク）
*   **作業内容** :
    *   各タスクの『開発資料の更新予定』への追記は無かったため、本計画の変更から資料の記載基準に当たるものだけを反映した。
    *   `PROJECT_ARCHITECTURE.md` 1章の`ShapeFactory`をimportする規則の列挙に`FREEHAND_SHAPE_TYPE`を足した。
    *   2章（責務の持ち主）に「フリーハンドのツールの種類の見分けと当てはめの計算 → `FreehandRules`・`CurveFitRules`だけ」の1行を足した（続けて引く線のツールの行はそのまま）。
    *   層の地図・import の向きの表は変えていない。

## 5. 懸念事項・要確認ポイント
*   **押した時点で選択を外す**：要件2の「押した時点で選択があれば外してから描く」に合わせ、押下（セッションを始められたとき）で外す。このため、フリーハンドでクリックだけしたとき（何も作らない）も選択は外れる（ペンでクリックしたときに描き始めて選択が外れるのと同じ見え方）。テストプレイで確かめてほしい。
*   **離した直後の仮の作成途中の図形**：確定の手順を`#commitDrawnShape`と共有するため、`EndpointSnapper`が離した時点で`startDraft`（仮の図形）→`replaceDraft`（当てはめた結果）→確定を同じイベントの中で続けて行う。その間の再描画は画面に出ない想定。もし一瞬「選択パス以外を半透明」の表示がちらつくようなら目視で知らせてほしい。
*   **角の見分けのしきい値・範囲**：60°・画面上10px。とても速く描いた跡（点の間が大きい）や、角を丸く描いた「L」（丸めの半径が10px程度より大きい）は角にならず、なめらかな点で曲がることがある。逆に半径40pxより小さい円を速く描くと角ができることがある。テストプレイで「L」「V」・円・S字を描いて確かめてほしい。
*   **終点のずれ**：間引きで最後の点を特別扱いしないので、ゆっくり止めて離したとき、できたパスの終わりは離した所から最大で間引きの距離（画面上2px）ずれる。
*   **読んだ範囲と理由（【関係する範囲】の外）**：`js/core/DragTracker.js`（`begin`の引数・`hasMoved`・`blur`の中断・click抑止の確認）、`js/palette/ToolPalette.js`（ボタンが無いときに警告かエラーかの確認）、`js/shapes/EndpointSnapRules.js`・`js/shapes/VertexSnapRules.js`の`isSnapDrawShapeType`・`isVertexSnapDrawStartShapeType`（フリーハンドで吸い付きが働かないことの確認。grep の範囲だけ）、`test/core/` の上記テストと`test/core/VectorModel.style.test.js`・`VectorModel.fillGradient.test.js`（`SHAPE_TYPES`を繰り返すテストがフリーハンドを足しても通るかの確認）、`tools/check-rules.js`の先頭（検査の一覧の確認）。
*   **【関係する範囲】の外のファイルを直す理由（タスク9）**：`js/core/VertexEditRules.js`・`PressActionRules.js`、`js/edit/ShapeInserter.js`・`PathVertexEditor.js`・`ShapeAlignEditor.js`・`StyleEyedropper.js`・`PathJoiner.js`・`ShapeOrderEditor.js`、`js/wiring/ItemListWiring.js`は、「作成モードで選択集合が空でない（持ち替えで選択を保つ）のはペン・曲線ツールで描いたパスを選んでいるときだけ」という、フリーハンドで変わる事実をJSDoc・コメントに書いているため、該当の行だけを読み、文言だけを直す（コードは変えない）。`js/`全体を「ペン・曲線」で grep して洗い出した。
*   **直さない記述**：「ペン・曲線のツールで続けて引く線」「線を引いている途中」の意味の記述（例：`InputTracker.js`の補助の`isDrawingLine`・`isDrawnLineTool`の説明・クラスJSDocの線を引いている途中の段落・`cancelDraftOrClearSelection`の(2)・`isDrawingLine`、`KeyboardShortcuts.js`の`ShortcutActions`の線を引いている途中の説明、`EndpointSnapRules`・`PathJoinRules`など）は、点を打って続けて引く線の話でフリーハンドに当たらないので直さない。
*   **（タスク6）目視確認**：引いている間の跡の表示はタスク7（描画）まで出ない。ボタン・`P`はタスク8まで無い。押した位置は`DragTracker.begin`の後に控えるので、`begin`が偽（別のセッション中）のときは選択も外さない。ツール持ち替え（`setShapeType`）はドラッグ中でも通るため、引いている途中に別の図形種別へ替えて離すと跡は捨てる（作らない）。
*   **（タスク7）目視確認**：引いている間の跡（1pxの`--color-bezier-handle`の線）が出ること、離すと消えて曲線に置き換わること、`Esc`で消えることを確かめてほしい。ボタン・`P`はタスク8まで無い。開発資料の更新予定への追加は無い。
*   **（タスク8）目視確認**：左のツールバーのペンの下に`✎`が出ること、起動時の`#tool-freehand`の`console.warn`が消えること、`P`でペン→フリーハンド→曲線ツール→…と回ることを確かめてほしい。開発資料の更新予定への追加は無い。
*   **（タスク1）接線の向きの決め方**：分けた所の接線`c`は`p[前の点] − p[後の点]`（前へ向く）とし、前の区切りの`tHat2 = c`・後の区切りの`tHat1 = −c`にした（Graphics Gems の`centerTangent`と同じ向き。計画書の「前向き」の表記と同じ意味）。接線を探す範囲は区切り`[a..b]`の内側に限った。
*   **（タスク1）ヒゲの長さの採否**：最小二乗の解は、有限で両方とも`弦の長さ × ALPHA_EPSILON_RATIO`より大きいときだけ採る（片方でも負・0に近いなら両方とも弦の長さ/3）。行列式の「ほぼ0」は`|det| > 1e-12 × max(C00×C11, 1e-12)`で判断した。テストプレイで曲線が膨らむ・縮むときはこの2点を見る。
*   **（タスク1）テストの波の揺れ**：数百の点のテストの波は、揺れの振幅を1.5にすると許容誤差2に迫り点が多くなるので0.4にした（点は5つ）。
*   **（持ち越し）テスト名**：`test/core/VectorModel.style.test.js` のテスト名「5種類すべての作成途中の図形に…」は、フリーハンドを足して6種類になったため実態と合わない（テストは通る。どのタスクの対象にも入れていない）。
*   **テストプレイ**：発注者のテストプレイで OK（2026-12-12）。
