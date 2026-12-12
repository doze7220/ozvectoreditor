# RES: 作業計画・作業レポート (Phase 18-02) : 忠実さの設定・閉じる・つなぐ（フリーハンドの線のツールに「精度」の欄と、ペンと同じ決まりの閉じる・描き足し・つなぐを足す）
* 参照元REQ: `./_log/req/261212_0051_REQ_Phase18-02_Freehand_Fidelity_Close_Join.md`

## 1. 作業目的
フリーハンドの線のツールに、元の線への忠実さを変える欄と、ペンと同じ決まりの閉じる・描き足し・つなぐを足す。
*   フリーハンドを選んでいる間だけ、オプションバーにスタイルのまとまりと並んで「精度」の数字の欄（単位px。0.5〜10・初期値2・0.5刻み）が出る。値は画面上のpxの当てはめの許容誤差で、次に描く線から効く。角の見分けのしきい値は精度で変えない。
*   精度はブラウザ（`localStorage`）にエディタ全体で1つ覚える。読めない・壊れている・範囲外は初期値。「保存データをすべて消す」で覚えも消える。作業データ・キャンバスの記録には入れない。
*   ペンと同じ8pxで、結合できる変えられる線（直線・開いたパス・弧）の端点に吸い付く。端点から描き始めると描き足し、ほかの端点で離すとつなぐ・閉じる、描き始めの近くで離すと（一度8pxより遠くへ出たときだけ）閉じた形。`Ctrl`で押す・離すとその側の吸い付きをしない。吸い付くだけ（ほかの図形の頂点）・スナップは使わない。吸い付く所に□が出る。1回のドラッグが取り消し1件。
*   閉じ目・つなぎ目の点は、跡が急に向きを変えていれば角、そうでなければなめらか（つなぎ目は相手の端にヒゲがあるときだけなめらか。相手の線の形は変えない）。点の種類は`isSmoothAnchor`で決まる。
*   変えないこと：作業データ・書き出しの形式と版、ペン・曲線ツールの描き方・吸い付きの決まり、相手の線の点・区間の値。

## 2. アーキテクチャ設計

### 着手の時点の前提の確かめ（結果）
REQ【着手の時点の前提】の各項を実コードで確かめ、すべて一致した（`#tool-freehand`・`PEN_FAMILY_TOOL_IDS`の順、`SHAPE_REGISTRY`の`'freehand'`の項、`GROUPS_BY_TOOL`に`'freehand'`の項が無いこと、`FreehandRules`の`FREEHAND_TOOL`・`isFreehandTool`・`FREEHAND_FIT_TOLERANCE_SCREEN_PX = 2`（`resolveFreehandFitLengths`の第2引数の既定）、`DRAWN_LINE_TOOL`に入っていないこと、`InputTracker`の`DRAWING_FREEHAND`・`#freehandTrace`・`#beginFreehand`（吸い付き・修飾キーを読まない）、`CurveFitRules.fitCurveToTrace(trace, lengths)`が開いた跡だけを受けること、`EndpointSnapper.commitFreehandLine(trace, tool)`が`#reflectDrawnJoin`を通らないこと、`localStorage`を呼ぶのは`js/io/PngSizeStorage.js`だけ、3つのテストファイルがあること）。

### 最初に決めること：閉じる・描き足し・つなぐを、ペンの仕組みのどこを使って作るか
比べたもの：
*   **案A：フリーハンドを`DRAWN_LINE_TOOL`・`isDrawnLineTool`（とツールの種類の表）に入れる。** `isDrawnLineTool`は結合する吸い付き（`isSnapDrawShapeType`）のほか、吸い付くだけ（`VertexSnapRules.isVertexSnapDrawStartShapeType`。要件3で効かせない）、持ち替えで選択を保つ判定へ渡す真偽値（`InputTracker.setMode`・`setShapeType`）、`ShapeFactory`の種別の正本の値にも使われている。入れると吸い付くだけが働き、`InputTracker`の続けて引く線の手順（`isDrawingLine`・作成途中の線の照会）の前提にも入ってしまう。打ち消す分岐を各所に足すことになり、同じ決まりが散らばる。**採らない。**
*   **案C：`PathJoinRules`に別の口（例：`planFreehandLineJoin`）を足し、中で同じ計画の関数を呼ぶ。** 「描いた区間の値をそのまま使う（`keepSpecs`）・ヒゲを当てない（`handleDrag`偽）」という行の値を表の外にもう1つ書くことになる（同じ決まりを2か所に書く）。**採らない。**
*   **案B（採る）：`DRAWN_LINE_TOOL`・`isDrawnLineTool`には入れず、ツールの種類の表`resolveDrawnToolMode`にだけフリーハンドの行（`keepSpecs: true`・`line: false`・`handleDrag: false`）を足す。** 見分けは`FreehandRules.isFreehandTool`（正本のまま）を`PathJoinRules`がimportして使う（`shapes/`内のimport。`FreehandRules`は`PathJoinRules`をimportしないので循環しない）。これで`planDrawnLineJoin(…, 'freehand')`は描いた区間（当てはめた区間）の値を求め直さずに使い、相手の線の区間を変えず、区間の向きの決まり（`extendWithPoints`・`toPathDirection`・`reverseSpecs`）も今のものに従う。`acceptsDrawnHandleDrag('freehand')`は偽のままなので、`InputTracker`のペンの押したまま引く手順は働かない。表を引くほかの関数（`moveDrawnTip`・`addDrawnPoint`・`removeLastDrawnPoint`・`buildFinishedDrawnLine`・`applyDrawnLinePress`）は、フリーハンドが作成途中の線を持たないので呼ばれない（表の JSDoc に書く）。

各段で使うペンの仕組み：
*   **押した時点の吸い付きの照会**：`EndpointSnapper.findDrawStartSnap(shapeType, point)`をそのまま使う。`EndpointSnapRules.isSnapDrawShapeType`を「続けて引く線のツールかフリーハンド」にする（1行。`EndpointSnapRules`が`FreehandRules.isFreehandTool`をimport）。`isVertexSnapDrawStartShapeType('freehand')`は偽のままなので、結合する吸い付きだけが返る。待機の`mousemove`の□（`InputTracker`の図形作成モードのIDLEの枝が`findDrawStartSnap`を呼んでいる）は、これだけで出る。
*   **引いている間の吸い付きの照会と□**：作成途中の線が無いので`findDrawnLinePointSnap`・`findDrawnLineSnapTarget`は使えない。`EndpointSnapRules`に`findFreehandSnapTarget(shapes, trace, point, tolerance, startSnap)`を足し、端点の候補は今の`findNearestEndpoint`（描き始めの端点を除く。同じ線のもう一方の端点は対象）を、始点の候補と端点の比べ方（同距離なら端点）は`findDrawnLineSnapTarget`と共有の非公開関数に切り出して使う（比べ方を2か所に書かない）。始点を候補にする条件だけが違い、「描き始めに吸い付いていない かつ `FreehandRules.canCloseFreehandTrace(trace, tolerance)`（一度でも始点から`tolerance`より遠くへ出た）」。照会の口は`EndpointSnapper.findFreehandSnap(startSnap, trace, point)`（吸い付くだけを混ぜない）。□は`InputTracker`の`#showSnap`をそのまま使う。
*   **離した時点の計画**：`PathJoinRules.planDrawnLineJoin(shapes, 当てはめたパス, startSnap, endSnap, tolerance, 'freehand')`（案Bの表の行）。当てはめたパスの先頭は描き始めの端点、末尾は描き終えの端点にちょうど合わせてから渡す（`planDrawnLineJoin`は描いた線の先頭・末尾を相手の端点と重なるものとして読むため）。
*   **確定**：`EndpointSnapper.#reflectDrawnJoin`（作成途中の図形を捨てる`cancelDraft`は、作成途中が無ければ何もしない・通知しない。`beginEdit` → `replaceShape` → `commitEdit` → 結果を選ぶ）。自分の始点で閉じるときと吸い付きなしのときは、今の`startDraft` → `#commitDrawnShape`（記録1件・結果を選ぶ）。

### 要件1・2: 精度の欄と値を覚える
*   **値の規則** `js/core/FreehandToleranceRules.js`（新規・何もimportしない。`PngExportRules`の形）：
    *   定数：`FREEHAND_TOLERANCE_MIN = 0.5`・`FREEHAND_TOLERANCE_MAX = 10`・`FREEHAND_TOLERANCE_STEP = 0.5`・`DEFAULT_FREEHAND_TOLERANCE = 2`（**初期値の正本はここ**。`FreehandRules`の`FREEHAND_FIT_TOLERANCE_SCREEN_PX`は消し、`index.html`にも値を書かない）。
    *   `isValidFreehandTolerance(value)`：有限の数で`MIN`以上`MAX`以下なら真。
    *   `resolveFreehandToleranceInput(text, previous)`：欄の文字列を読む。文字列で、前後の空白を除いて空でなく、`Number(…)`が有限なら、範囲の中はそのまま・範囲の外は近い端に直した値。そうでなければ（数でない・空・文字列でない）`previous`（`previous`が正しい値でなければ`DEFAULT_FREEHAND_TOLERANCE`）。0.5の倍数でない値も範囲の中ならそのまま使う（要件1「範囲の中ならそのまま」）。
    *   `resolveStoredFreehandTolerance(text)`：保存の文字列を読み直す。文字列で、空白を除いて空でなく、`Number(…)`が`isValidFreehandTolerance`を満たせばその値、それ以外（`null`・壊れている・範囲外）は`DEFAULT_FREEHAND_TOLERANCE`。例外を投げない。
    *   `formatStoredFreehandTolerance(value)`：`String(value)`（保存の文字列の形の唯一の箇所。`resolveStoredFreehandTolerance`と往復する）。
    *   JSDoc：値は画面上のpxで当てはめの許容誤差。小さいほど点が増えて跡に近く、大きいほど点が減ってなめらか。表示の倍率で変わらない（換算は`FreehandRules.resolveFreehandFitLengths`）。角の見分け（`CurveFitRules.CORNER_ANGLE_DEGREES`）・間引きの距離・角の見分けの範囲には効かない。
*   **今の値の持ち主** `js/core/FreehandToleranceSettings.js`（新規・状態を持つ設定のクラス。`TransformInputSettings`の形。importは`FreehandToleranceRules`だけ）：
    *   `constructor(initial)`：`isValidFreehandTolerance(initial)`ならその値、そうでなければ`DEFAULT_FREEHAND_TOLERANCE`。
    *   `getTolerance()`・`applyInput(text)`（`resolveFreehandToleranceInput(text, 今の値)`の結果にし、変わったときだけ通知。戻り値は結果の値）・`onChange(listener)`。
    *   JSDoc：エディタ全体で1つ（`main.js`だけが生成）。作業データ・履歴・`VectorModel`に入れない。取り消し/やり直しの対象でない。覚える（保存する）のは`main.js`が`onChange`で保存先へ渡す（このクラスは保存先を知らない）。
*   **保存先** `js/io/FreehandToleranceStorage.js`（新規。`PngSizeStorage`の形。importは`../core/FreehandToleranceRules.js`）：キー`FREEHAND_TOLERANCE_STORAGE_KEY = 'oz-vector-editor.freehandTolerance'`。`constructor({ getStorage })`（既定`() => globalThis.localStorage`。取得も`try`の中）、`load()`（読めなければ`null`を渡して`resolveStoredFreehandTolerance`）、`save(value)`（正しくない値は何もしない。失敗は`console.warn`のみ）、`clear()`（消せたら`true`、失敗は`console.warn`して`false`）。例外を投げない。
    *   `PngSizeStorage.js`の先頭と JSDoc の「localStorage のAPIを呼ぶ唯一のモジュール」を「localStorage のAPIを呼ぶのは`io/`の保存先（本ファイルと`FreehandToleranceStorage`）だけ」にする。
*   **欄のUI部品** `js/palette/OptionBarFreehandGroup.js`（新規・何もimportしない。`OptionBarUnderlayGroup`の形）：ルート`#option-freehand-group`、欄`#option-freehand-tolerance`（`type="number"`）。`render({ value, min, max, step })`で欄の`min`・`max`・`step`の属性と値を当てる（値はフォーカスがある間は書き換えない。範囲・刻みの数は`index.html`に書かず、`main.js`が規則の定数を渡す）。`change`で`onToleranceChange(text)`を呼ぶ。フォーカスが外れたら最後に表示した値で書き戻す。`setVisible(visible)`（隠すときフォーカスがあれば先に`blur()`）。判定・値の受理は持たない。
*   **出す・隠す** `OptionBarGroupRules`：`OPTION_BAR_GROUP_KEYS`の`'style'`の次に`'freehand'`を足す。`GROUPS_BY_TOOL`に`[FREEHAND_SHAPE_TYPE]: ['style', 'freehand']`を足す（`ShapeFactory`から`FREEHAND_SHAPE_TYPE`をimport。`GROUPS_BY_TOOL`が`SHAPE_TYPES`より先に効く）。
*   **`index.html`**：2行目の`#option-style-group`の直後に`<div id="option-freehand-group" class="toolbar-group">`（`精度:`の`option-unit`・欄・`px`の`option-unit`。`hidden`・`value`・`min`・`max`・`step`は書かない。`title`に範囲の数は書かない）。欄の幅は既存の`#option-stroke-width, …`の56pxの規則の列挙に`#option-freehand-tolerance`を足して共有する（新しい寸法を作らない）。各行の幅の見積もりのコメントにフリーハンドの行を足す。
*   **`main.js`**：
    *   起動の早い所（`EndpointSnapper`の生成より前）で`freehandToleranceStorage = new FreehandToleranceStorage()`・`freehandToleranceSettings = new FreehandToleranceSettings(freehandToleranceStorage.load())`を作る（起動時の読み込み）。`EndpointSnapper`へ`getFreehandTolerance: () => freehandToleranceSettings.getTolerance()`を注入する。
    *   オプションバーのまとまりの配線のブロックを1つ足す（下絵のまとまりの形）：`onToleranceChange: (text) => { freehandToleranceSettings.applyInput(text); syncOptionBarFreehandGroup(); }`（範囲外で直した値・数でないときの戻した値を欄に出すため、変わらなくても描き直す）、`syncOptionBarFreehandGroup()`は`render({ value: getTolerance(), min: FREEHAND_TOLERANCE_MIN, max: FREEHAND_TOLERANCE_MAX, step: FREEHAND_TOLERANCE_STEP })`。`freehandToleranceSettings.onChange`で`freehandToleranceStorage.save(…)`と`syncOptionBarFreehandGroup()`。起動時に1回`syncOptionBarFreehandGroup()`。`syncOptionBarGroupVisibility`へ`optionBarFreehandGroup.setVisible(visibility.freehand)`の1行。
    *   精度を変えても履歴に記録しない（`beginEdit`・`commitEdit`を呼ばない）。描いたパスは変わらない。
*   **確定で値を使う**：`EndpointSnapper.commitFreehandLine`が`resolveFreehandFitLengths(screenLengthToWorld, getFreehandTolerance())`。`resolveFreehandFitLengths`の第2引数は省けない引数にする（既定の値を`shapes/`に持たない）。`getFreehandTolerance`は省けるが、省くと許容誤差が数でなく当てはめが`null`になり線を作らない（既存のペン・曲線のテストは`commitFreehandLine`を呼ばないので注入を足さなくてよい）。
*   **「保存データをすべて消す」**：`SavedDataEraser`の依存に`freehandToleranceStorage`（`clear(): boolean`）を足し、消す順をキャンバスの記録 → 下絵 → PNG出力の幅と高さ → フリーハンドの精度にする（失敗の扱いは`pngSizeStorage`と同じ）。`main.js`が注入する。

### 要件3: 押す・引く・離すときの吸い付きの表
距離はどれも画面上`SNAP_TOLERANCE_SCREEN_PX`（8px）。対象は`model.getEditableShapes()`のうち結合できる線（`isJoinableLine`）の端点。吸い付くだけ（ほかの図形の頂点）・スナップ（整数px・グリッド）は、どの行でも効かない。`Ctrl`は`hasCtrlModifier`（⌘を含む）で、押す行は押下の`mousedown`、引く行は追従の`mousemove`、離す行は`DragTracker`の`onEnd`に渡る解放のイベントから読む。

| # | 場面 | 条件 | `Ctrl` | 起きること |
|---|---|---|---|---|
| 1 | 押す前（待機でカーソルを動かす） | 端点から8px以内 | なし | その端点に□（`findDrawStartSnap`） |
| 2 | 押す前 | ほかの図形の頂点だけが近い | なし | □は出ない（吸い付くだけは効かない） |
| 3 | 押す前 | 端点から8px以内 | あり | □は出ない（照会しない） |
| 4 | 押す | 端点から8px以内 | なし | 描き始めの吸い付き＝その端点（`#drawStartSnap`に控え、□を出す）。跡の先頭は押した所のまま控え、確定のとき端点に合わせる |
| 5 | 押す | 端点から8px以内 | あり | 描き始めの吸い付きなし（新しい線として描く） |
| 6 | 引く | 描き始めに吸い付いていない・跡が一度でも始点から8pxより遠くへ出た・カーソルが始点から8px以内 | なし | 始点に□（`DrawnStartSnap`） |
| 7 | 引く | 跡が一度も始点から8pxより遠くへ出ていない | なし | 始点に□は出ない |
| 8 | 引く | 端点から8px以内（描き始めの端点を除く。描き始めの線のもう一方の端点は含む） | なし | その端点に□（6と同距離なら端点） |
| 9 | 引く | どれか | あり | □は出ない（照会しない） |
| 10 | 離す | 6の条件（離した所で照会し直す） | なし | 閉じた形（点3つ以上の閉じたパス・新しい図形）。閉じた形が作れなければ開いた新しい線 |
| 11 | 離す | 描き始め＝線Aの端点・離した所は吸い付きなし | なし／あり | Aへの描き足し（1本のパス。Aのid・重なり順の位置を保つ） |
| 12 | 離す | 描き始めの吸い付きなし・離した所が線Aの端点 | なし | Aへ逆向きに描き足し（Aのid・位置を保つ） |
| 13 | 離す | 描き始め＝Aの端点・離した所＝Aのもう一方の端点 | なし | Aが閉じる（Aのid・位置を保つ） |
| 14 | 離す | 描き始め＝Aの端点・離した所＝Bの端点 | なし | A・跡・Bが1本（基準＝重なり順で奥の線・新しいid・もう一方を除く） |
| 15 | 離す | 吸い付く端点・始点の近く | あり | 描き終えの吸い付きなし（描き始めの吸い付きがあれば11、無ければ16） |
| 16 | 離す | 吸い付きなし | — | 開いた新しい線（今まで） |
| 17 | クリックだけ・`Esc`・フォーカスが外れた・中断 | — | — | 何も作らない・記録しない（今まで） |

*   描き足し・つなぐときの点の位置：描き始めの点は描き始めの端点、描き終えの点は描き終えの端点の座標にちょうど合わせる（`FreehandRules.buildFreehandPath`が跡の先頭・末尾を置き換えてから当てはめ、当てはめは合わせた端をそのまま結果の端にする）。
*   どの行も1回のドラッグが記録1件（`#commitDrawnShape`か`#reflectDrawnJoin`の1回）。描き終えると結果のパスを選び、点を出す（今の決まり）。計画が`null`（足せる点が無い等）のときは何も作らない（ペンと同じ）。
*   吸い付いた相手が、引いている間に消えた・変えられなくなったとき：変えられなくなった図形は`#toUsableSnap`が`null`にする（今の関門）。もう無い図形の吸い付きは、`commitFreehandLine`が相手を見つけられないので`null`と同じに扱う（ペンは計画が`null`になり何も残らないが、フリーハンドは跡を捨てないよう開いた線にする）。
*   この表は`InputTracker`の`#beginFreehand`・`#onFreehandMove`・`#onFreehandEnd`の JSDoc と、`EndpointSnapper`の`findFreehandSnap`・`commitFreehandLine`の JSDoc に分けて書く（照会の条件は`EndpointSnapRules.findFreehandSnapTarget`、閉じる条件の「一度離れた」は`FreehandRules.canCloseFreehandTrace`の JSDoc）。

### 要件4: つなぎ目・閉じ目の点の種類の決め方と、当てはめの関数への渡し方
*   **当てはめの口**：`fitCurveToTrace(trace, lengths, options = {})`。`options`は typedef `CurveFitOptions`：
    *   `closed`（真偽値・既定偽）：閉じた跡として当てはめる。
    *   `start`・`end`（typedef `CurveFitEnd`か`null`・既定`null`）：その端を相手の線へつなぐ。`CurveFitEnd = { tangent: {x, y}|null }`。`tangent`は相手の線から跡へ進む向きの候補（長さは問わない。0なら`null`と同じ）。
*   **つなぐ端（`start`・`end`）**：
    *   その端の点は跡の端の点そのものにする。先頭は今も残る。末尾は、間引きで落ちる場合でも跡の最後の有限の点を結果の終点にする（残した点が2つ以上なら最後に残した点を置き換え、先頭だけなら距離が0でないとき足す）。`end`が`null`の開いた跡は今のまま（最後の点を特別扱いしない）。
    *   その端の区切りの接線は、まず今の`estimateEndTangent`で跡から求め（自分の接線）、`tangent`があり、進む向きどうしのなす角（角の見分けと同じ`atan2(|外積|, 内積)`の度）が`CORNER_ANGLE_DEGREES`未満なら`tangent`の単位ベクトルを使い、そうでなければ自分の接線を使う。なす角の求め方は`findCorners`と共有の非公開関数にする（角の見分けの値・式を写さない）。始点の側は「相手の進む向き＝`tangent`」と「跡の進む向き＝自分の接線（`tHat1`）」、終点の側は「跡の進む向き＝`-tHat2`」と「相手の進む向き＝`-tangent`」で比べ、どちらも`tangent`と自分の接線のなす角になる。
*   **閉じた跡（`closed: true`）**：
    *   間引いた点が3つ未満なら`null`。最後に残した点が先頭と同じ座標なら除き、先頭の写しを末尾に足した輪`L[0..N]`（`L[N] = L[0]`）にする。
    *   閉じ目（`L[0]`）の角の見分け：`L[N]`から前へ弧の長さ`cornerSpan`以上の点と、`L[0]`から後ろへ同じく探した点の弦の向きのなす角が`CORNER_ANGLE_DEGREES`以上なら角（どちらかが届かなければなめらか）。間の点の角は今の`findCorners(L, …)`（閉じ目から`cornerSpan`以内の点は今の開いた跡の端と同じく調べない）。
    *   閉じ目がなめらかなら、`estimateSplitTangent`と同じ求め方（閉じ目の前の点 − 後の点の向き）で1つの接線`c`を求め、最後の区切りの`tHat2 = c`・最初の区切りの`tHat1 = -c`（入る側と出る側のヒゲが一直線・反対向きになる）。角なら両端を今の`estimateEndTangent`で別々に求める。
    *   区切りごとの当てはめ（今の`fitRange`）の結果の区間が3つ未満なら、弧の長さの1/3・2/3にいちばん近い点（両端・既にある区切りを除く）で分ける区切りを足し（分けた所の接線は`estimateSplitTangent`で前後に共有）、当てはめ直す。
    *   結果は`points`（閉じ目を1回だけ持つ。3つ以上）と`controls`（`controls.length === points.length`。最後が`points[末尾] → points[0]`の区間）。
*   **点の種類**：このファイルは判定しない。分けた所・なめらかな閉じ目・`tangent`を使ったつなぎ目は、ヒゲが一直線で反対向き・長さが正になるので`BezierHandle.isSmoothAnchor`がなめらかと判定し、角の見分けで角になった所は別々の接線なので角になる（`CurveFitRules`の先頭のコメントに書く）。
*   **相手の端のヒゲの読み方**：`PathJoinRules`に`lineEndpointHandleOf(data, end)`を足す（`chainOf`で読む＝弧も読める）。`'start'`なら最初の区間の`control1`、`'end'`なら最後の区間の`control2`の写し。区間が種類の文字列・`'bezier'`でない・引っ張る点が端点と同じ座標なら`null`。結合できる線の`toJSON()`の値を受け、書き換えない。
*   **つなぎ目の向きの計算**：`FreehandRules`（状態を持たない関数）が、つなぐ端`FreehandJoint = { point, handle }`（`point`＝相手の端点、`handle`＝`lineEndpointHandleOf`の結果か`null`）から、`tangent = point − handle`（`handle`が`null`・長さ0なら`null`）を求めて`CurveFitEnd`にする。相手の線は読むだけで変えない。
*   **まとめ**：相手の端にヒゲがあり跡がその向きのまま続く → なめらか。相手の端が直線の区間（ヒゲなし）→ 跡の側のヒゲだけ・相手の側は長さ0 → `isSmoothAnchor`が角。跡が急に向きを変える → 自分の接線（向きの差が60°以上）→ 角。閉じ目は跡の閉じ目での向きの変わり方だけで決まる。

### 確定の手順（`EndpointSnapper.commitFreehandLine(trace, tool, startSnap = null, endSnap = null)`）
1.  `startSnap`・`endSnap`を`#toUsableSnap`に通す。`lengths = resolveFreehandFitLengths(screenLengthToWorld, getFreehandTolerance())`。
2.  `endSnap`が始点への吸い付き（`isDrawnStartSnap`）で`startSnap`が`null`なら、`buildFreehandClosedPath(trace, lengths)`。作れたら`startDraft`（結果の始点）→ `#commitDrawnShape(閉じたパス)`で`true`。作れなければ`endSnap = null`として続ける。`startSnap`が`null`でないときの始点への吸い付きは`null`と同じに扱う（照会は出さない）。
3.  各吸い付きについて、相手の図形を`getEditableShapes()`から`shapeId`で探す。無ければその吸い付きを`null`にする。あれば`FreehandJoint = { point: { x: snap.x, y: snap.y }, handle: lineEndpointHandleOf(相手.toJSON(), snap.end) }`。
4.  両方`null`なら今の手順（`buildFreehandPath(trace, lengths)` → `startDraft` → `#commitDrawnShape`）。
5.  それ以外は`path = buildFreehandPath(trace, lengths, { start, end })`。`null`なら`false`。`#reflectDrawnJoin(path, startSnap, endSnap, tool)`（`planDrawnLineJoin`は案Bの行。許容距離は今の`JOIN_TOLERANCE_SCREEN_PX`）。`#reflectDrawnJoin`は結果を置き換えたかを真偽値で返すようにし（ほかの呼び手は戻り値を使わない）、それを返す。
*   新しい照会`findFreehandSnap(startSnap, trace, point)`：`findFreehandSnapTarget(getEditableShapes(), trace, point, screenLengthToWorld(SNAP_TOLERANCE_SCREEN_PX), #toUsableSnap(startSnap))`。モデル・記録先を変えない。

### 入力（`InputTracker`）
*   `#beginFreehand(event)`：始められたら、今どおり選択を外し、押した所`point`・`hasCtrlModifier(event)`を読み、`Ctrl`でなければ`#snapAssist.findDrawStartSnap(currentShapeType, point)`を`#drawStartSnap`に、`#drawEndSnap = null`、`#showSnap(#drawStartSnap)`。跡は`[point]`（押した所のまま）。
*   `#onFreehandMove(event)`：跡へ足した後、`Ctrl`でなければ`#snapAssist.findFreehandSnap(#drawStartSnap, 跡, point)`を`#drawEndSnap`に、`Ctrl`なら`null`。`#showSnap(#drawEndSnap)`。その後に今の`notifyFreehandTraceChange`。
*   `#onFreehandEnd(event, moved)`：動かして離したときは、離した所を跡へ足し、`Ctrl`でなければ離した所で`findFreehandSnap`を照会し直した結果、`Ctrl`なら`null`を描き終えの吸い付きにして、図形種別が今もフリーハンドなら`commitFreehandLine(跡, 図形種別, #drawStartSnap, 描き終えの吸い付き)`。どの場合も`#resetSnapState()`（吸い付きの控えと□を消す）。
*   `#onFreehandCancel()`：`#resetSnapState()`を足す。
*   吸い付きの作業用フィールド（`#drawStartSnap`・`#drawEndSnap`）の寿命に`DRAWING_FREEHAND`を足す（`#resetSnapState`の JSDoc）。当てはめ・閉じるかの判定・つなぎ目の向きは書かない（補助へ渡すだけ）。
*   typedef `EndpointSnapAssist`に`findFreehandSnap`を足し、`commitFreehandLine`の引数を足す。`NO_SNAP_ASSIST`に`findFreehandSnap() { return null; }`。

### 要件5: 自動テスト
*   `test/shapes/CurveFitRules.options.test.js`（新規）：閉じた円に近い跡 → 閉じた結果で点3つ以上・`controls.length === points.length`・閉じ目を含めすべて`isSmoothAnchor`が真／角から描き始めた三角形の跡 → 閉じ目が角（`isSmoothAnchor(data, 0)`が偽）／短い閉じた跡でも点3つ以上／`end`を渡すと終点が跡の最後の点になる（間引きで落ちる距離でも）／`start.tangent`が跡の向きに近いと最初の`control1 − points[0]`がその向き、90°ずれると使わない（自分の接線）／`options`を省いた結果は今と同じ（同じ跡で比べる）／引数を書き換えない。
*   `test/shapes/PathJoinRules.freehand.test.js`（新規）：`planDrawnLineJoin(…, 'freehand')`の描き足し（始点側・終点側）・同じ線の両端で閉じる・2本と1本にする・描いた区間の値が求め直されずに結果に入る・相手の線の点と区間の値が結果の中で変わらない／`acceptsDrawnHandleDrag('freehand')`が偽／`lineEndpointHandleOf`（曲線の区間の端・直線の区間・`Line`・弧・端点と同じ座標の引っ張る点）。
*   `test/shapes/EndpointSnapRules.freehand.test.js`（新規）と`EndpointSnapRules.test.js`の更新：`isSnapDrawShapeType('freehand')`が真／`findFreehandSnapTarget`の端点・描き始めの端点を除くこと・同じ線のもう一方の端点・一度離れたときだけの始点・同距離なら端点。`FreehandRules.test.js`に`canCloseFreehandTrace`（ちょうど8pxは偽・8pxより遠くは真・戻ってきても真）。
*   `test/edit/EndpointSnapper.freehandSnap.test.js`（新規）：`findDrawStartSnap('freehand', …)`が端点を返す・矩形の角だけが近いと`null`（吸い付くだけが効かない）・ロックした線の端点は`null`／`findFreehandSnap`が矩形の角に`null`・一度離れたときだけ`DrawnStartSnap`。
*   `test/edit/EndpointSnapper.freehandJoin.test.js`（新規）：表の10〜16の各行（閉じる・描き足し（始点側・終点側）・同じ線の両端で閉じる・2本と1本・吸い付き`null`（`Ctrl`の結果に当たる）で開いた新しい線・吸い付くだけを渡しても開いた新しい線）について、図形の数・id・記録1件・選択・相手の線の点と区間の値が変わらないこと・描き始め／描き終えの点が端点の座標。点の種類：相手の端が曲線の区間で跡がまっすぐ続く → つなぎ目が`isSmoothAnchor`真／相手の端が直線の区間 → 偽／相手にヒゲがあり跡が直角に曲がって始まる → 偽。
*   `test/edit/EndpointSnapper.freehand.test.js`の更新：依存に`getFreehandTolerance`を足す・精度（`getFreehandTolerance`）を大きくすると同じ跡から点が減る。
*   `test/core/FreehandToleranceRules.test.js`・`test/core/FreehandToleranceSettings.test.js`・`test/io/FreehandToleranceStorage.test.js`（新規）、`test/edit/SavedDataEraser.test.js`・`test/core/OptionBarGroupRules.test.js`の更新。
*   `InputTracker`・`main.js`・`palette/`・`index.html`にはテストを置かない（`Ctrl`の読み方・□の表示・欄の見た目は発注者のテストプレイで確かめる）。

### タスクの分け方（各タスクの終わりで `node --test` が `fail 0`、`node tools/check-rules.js` が終了コード0、画面が開ける）
1 当てはめの口 → 2 表の行と相手の端のヒゲ → 3 吸い付きの規則（閉じるかの判定・引いている間の照会の規則。待機の□がフリーハンドでも出るようになる。押下ではまだ使わない）→ 4 吸い付きの照会の口（`EndpointSnapper.findFreehandSnap`）→ 5 精度の規則・設定・保存先（まだつながない）→ 6 組み立ての追加（閉じたパス・つなぐ端。`resolveFreehandFitLengths`の既定値はまだ残す）→ 7 既定値を消して精度の注入（`main.js`で設定を作って注入し、`EndpointSnapper`の今の呼び方に精度を渡す。既定値を消すと今の呼び方が数でなくなるので同じタスク）→ 8 確定で吸い付きを使う（`commitFreehandLine`の閉じる・描き足し・つなぐ。`InputTracker`はまだ吸い付きを渡さないので今どおり開いた線）→ 9 入力（ここで閉じる・描き足し・つなぐが画面で働く）→ 10 出す・隠すの規則 → 11 オプションバーの欄（palette・`index.html`・`main.js`）→ 12 保存データをすべて消す → 13 JSDoc の確認 → 14 開発資料の反映。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/shapes/`（当てはめ・表の行・吸い付きの規則・フリーハンドの組み立て）、`./js/core/`（精度の規則・設定、出す・隠すの規則、入力）、`./js/io/`（精度の保存先）、`./js/edit/`（確定・照会の手順、保存データの消去）、`./js/palette/`（精度の欄）、`./js/main.js`・`./index.html`（つなぐ所・まとまり）、`./test/`。
*   **関連する論理クラス**:
    *   新規：`FreehandToleranceRules`（core・規則）、`FreehandToleranceSettings`（core・状態を持つ設定）、`FreehandToleranceStorage`（io・保存先）、`OptionBarFreehandGroup`（palette・UI部品）。
    *   更新：`CurveFitRules`・`FreehandRules`・`PathJoinRules`・`EndpointSnapRules`（shapes）、`EndpointSnapper`・`SavedDataEraser`（edit）、`InputTracker`・`OptionBarGroupRules`（core）、`PngSizeStorage`（io。JSDoc のみ）、`main.js`、`index.html`。
    *   読むだけ：`BezierHandle.isSmoothAnchor`（テストで呼ぶ）、`VertexSnapRules`（フリーハンドで偽のまま）、`SelectionKeepRules`（変えない）、`DragTracker`（`onEnd`のイベント）、`HistoryManager`（`beginEdit`・`commitEdit`の今の呼び方だけ）、`CanvasManager`（□の描画は今のまま）。

### 参照する責務
*   **層の地図・import の向き（`PROJECT_ARCHITECTURE.md` 1章から抜粋）**：
    *   本線は `main.js → edit/ → io/ → core/ → shapes/` の一方向。`js/` の実行時の import に循環は無い。
    *   表の行：`js/shapes/ -> js/shapes/`（`PathJoinRules`・`EndpointSnapRules`が`FreehandRules`をimportしてよい。`FreehandRules`は`Path`・`CurveFitRules`だけをimportし、`PathJoinRules`・`EndpointSnapRules`をimportしない＝循環しない）／`js/edit/ -> js/shapes/  出元だけ: … EndpointSnapper …`／`js/edit/ -> js/core/`は出元だけの列挙に`EndpointSnapper`・`SavedDataEraser`が無い（どちらも`core/`をimportしない。精度は注入で受ける）／`js/io/ -> js/io/ js/core/`（`FreehandToleranceStorage`が`core/FreehandToleranceRules`をimportしてよい）／`js/core/ -> js/core/`／`js/core/ -> js/shapes/  出元だけ: ShapeFactory`（`OptionBarGroupRules`は`shapes/`をimportせず、`ShapeFactory`の`FREEHAND_SHAPE_TYPE`を使う）／`js/main.js -> js/edit/ js/io/ js/core/ js/palette/ js/wiring/`／`js/palette/ -> なし`／`test/ -> js/ node:`。**本計画では表の行を変えない。**
    *   `core/`：状態を持たない規則の関数・状態を持つ設定のクラス。規則が import するのは`InputModes`の値・`ShapeFactory`か、ほかの規則のファイルだけ。`ShapeFactory`を import する規則は`ToolRules`・`OptionBarGroupRules`（`SHAPE_TYPES`。本計画で`FREEHAND_SHAPE_TYPE`が増える）・`ItemAttributeRules`。
    *   `io/`：保存先（IndexedDB・`localStorage`）の読み書きとすべて消す口。
    *   `palette/`：自己完結するUI部品（DOM操作専任）。受け取るのは注入された値とコールバックのみ。オプションバーのまとまりごとに1ファイル。何もimportしない。
    *   `edit/`：DOM・図形種別の分岐・図形固有のプロパティ名・操作モードを知らず、`InputTracker`に依存しない。状態を持つ依存は注入で受け取る。
    *   テスト：`main.js`・`wiring/`・`InputTracker`・`CanvasManager`にはテストを置かない。テストのためにソースを変えない。`node:test`・`node:assert/strict`だけ。`globalThis`へ代入しない（保存先は`getStorage`で偽物を渡す）。
*   **責務の持ち主（2章から抜粋）**：
    *   画面の配置の値 → `index.html`の`:root`・`body`のカスタムプロパティだけ（欄の幅は既存の56pxの規則を共有し、新しい値を作らない）。
    *   履歴の積み方 → `HistoryManager`の`beginEdit`・`commitEdit`だけ（確定は`#commitDrawnShape`・`#reflectDrawnJoin`の今の呼び方。精度の変更は記録しない）。
    *   再描画・UI同期のきっかけ → `main.js`の`renderCurrentState`と各`sync*`関数（`syncOptionBarFreehandGroup`を足す）。
    *   作業データの形式とその版・スプライトデータ形式 → 変えない。
    *   オプションバーのまとまりの出す・隠す → `OptionBarGroupRules.resolveOptionBarGroupVisibility`だけ。
    *   パスの頂点が「なめらか」か「角」かの判定 → `BezierHandle.isSmoothAnchor`だけ（当てはめ・`FreehandRules`は判定しない）。
    *   続けて引く線のツールの種類の見分けと、曲線のツールの引っ張る点の求め直し → `PathJoinRules`のツールの種類の表だけ（フリーハンドの計画の行もこの表）。
    *   フリーハンドのツールの種類の見分け（続けて引く線のツールには含めない）と当てはめ → 見分けとパスへの組み立ては`FreehandRules`、当てはめは`CurveFitRules`だけ（`InputTracker`は図形種別・跡・吸い付きの結果を渡すだけ）。
    *   保存データをすべて消す手順 → `SavedDataEraser`だけ。
    *   用語：結合する吸い付き＝端点への吸い付き、吸い付くだけ＝ほかの図形の頂点への吸い付き（`Vertex`を含む識別子）、スナップ＝丸め。
*   **各ファイルの先頭の責務定義（抜粋）**：
    *   `CurveFitRules.js`：跡の点の列から、間引き・角の見分けによる区切り・区切りごとの3次ベジェの当てはめで点の並びと引っ張る点を求める計算。点の種類は判定せず、何もimportしない。→ 閉じた跡・つなぐ端の口を足しても責務の範囲（責務定義に「開いた跡・閉じた跡」「つなぐ端の接線の候補」を足す。3行以内）。
    *   `FreehandRules.js`：フリーハンドのツールの種類の値と見分け、許容誤差・間引きの距離・角の見分けの範囲の画面上のpxの既定値とワールド座標の長さへの直し方、当てはめた結果の開いたパスへの組み立てと仮の作成途中の図形。→ 許容誤差の既定値を持たなくなり（受け取る）、閉じたパスの組み立て・つなぐ端の向き・閉じるかの判定（一度離れたか）を足す。
    *   `PathJoinRules.js`：線の結合の規則と、ペン・曲線のツールで続けて引く作成途中の線の点の並びの規則（ツールの種類の表で見分ける）…。→ 表にフリーハンドの計画の行、結合できる線の端のヒゲの読み方を足す。
    *   `EndpointSnapRules.js`：端点への吸い付きの規則（吸い付く対象の端点・候補の選び方・距離・描く図形種別の判定、線を引いている途中の吸い付き…）。→ フリーハンドの引いている間の吸い付きを足す。
    *   `EndpointSnapper.js`：吸い付きの照会と、吸い付いた端点での描き足し・結合・閉じる操作…、フリーハンドの跡を当てはめた線の確定のモデルへの反映。DOMに触れない。importは`shapes/`の5つの規則だけ。`model`の使うメソッドを列挙している（増えない）。
    *   `InputTracker.js`：ユーザー入力の解釈とModelへの反映。図形種別の分岐・判定・計算を持たず、規則と注入の補助へ渡す。`edit/`をimportしない。
    *   `OptionBarGroupRules.js`：オプションバーのまとまりの一覧と、今のツールから出すまとまりを求める規則。DOMに触れない。
    *   `PngExportRules.js`・`PngSizeStorage.js`・`PngExportWiring.js`：値の規則（importなし）・`localStorage`の保存先（例外を投げない）・配線の前例。
    *   `SavedDataEraser.js`：保存データをすべて消去する手順。DOMに触れず、何もimportしない（依存はすべて注入）。
    *   `TransformInputSettings.js`：状態を持つ設定のクラスの前例（`core/`。保持・切り替え・変更通知のみ）。
    *   `main.js`：エントリポイント。生成・注入・同期のみで判定を持たない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章「表で照らせない、判断の要る向き」の規則どうしのimportの項：「`OptionBarGroupRules`（`SHAPE_TYPES`。`ToolRules` も import する）」を「`OptionBarGroupRules`（`SHAPE_TYPES`・`FREEHAND_SHAPE_TYPE`。`ToolRules` も import する）」にする。`import-rules` の表は変えない。
*   2章の「続けて引く線のツールの種類（ペン・曲線のツール）の見分けと、曲線のツールの引っ張る点の求め直し → `js/shapes/PathJoinRules.js` のツールの種類の表だけ」の行に、表がフリーハンドの計画の行（描いた区間の値の使い方）も持つことを足す。
*   2章のフリーハンドの行の括弧「`InputTracker` は図形種別と跡を渡すだけで、当てはめ・見分けは知らない」を「`InputTracker` は図形種別・跡・吸い付きの結果を渡すだけで、当てはめ・見分け・閉じるかの判定は知らない」にする。
*   2章に1行足す：「フリーハンドの精度の値の決まり（範囲・刻み・初期値・入力の直し方・保存の文字列の形） → `js/core/FreehandToleranceRules.js` だけ（今の値は `js/core/FreehandToleranceSettings.js`、保存先は `js/io/FreehandToleranceStorage.js`。初期値を `FreehandRules`・`index.html` に書かない）」。

## 3. タスクリスト
*   [x] タスク1: 当てはめの口（閉じた跡・つなぐ端）（`js/shapes/CurveFitRules.js`）
    *   **監査** : あり（当てはめの計算の新しい口と閉じた跡の当てはめ）
    *   **対象ファイル** :
        *   `./js/shapes/CurveFitRules.js` :（更新）
        *   `./test/shapes/CurveFitRules.options.test.js` :（新規）
    *   **作業内容** :
        *   2章「要件4」のとおり、`fitCurveToTrace(trace, lengths, options = {})`に`closed`・`start`・`end`を足す。typedef `CurveFitOptions`・`CurveFitEnd`を書き、`FittedCurve`の JSDoc に閉じたときの`controls.length === points.length`を書く。`options`を省いた・`{}`のときの結果は今と同じにする（既存の`test/shapes/CurveFitRules.test.js`は変えずに通す）。
        *   進む向きのなす角（度）を求める非公開関数を作り、`findCorners`と、つなぐ端の候補の判定・閉じ目の角の見分けで共有する（`CORNER_ANGLE_DEGREES`との比べ方は今の`findCorners`と同じ`>=`で角）。閉じた跡の当てはめ・区切りの追加は非公開の関数に分ける。標準の`Math`だけ。何もimportしない。
        *   先頭の責務定義（3行以内）に「開いた跡・閉じた跡」「つなぐ端の接線の候補」を足す。先頭の手順のコメントの「閉じた跡は今は受けない」を消し、閉じた跡の手順（輪にする・閉じ目の角の見分け・なめらかな閉じ目の接線・点3つ以上にする区切りの追加・閉じ目の近くの`cornerSpan`以内は間の角として調べないこと）と、つなぐ端の決まり（端の点を合わせること・候補を使う条件）と、点の種類は`isSmoothAnchor`が決めることを書く。
        *   テストを書く（2章「要件5」の`CurveFitRules.options.test.js`の項目。`isSmoothAnchor`は`BezierHandle.js`から呼び、結果から`{ points, closed, segments: controls.map(c => ({ kind: 'bezier', ...c })) }`を作って渡す。跡は式で作り乱数を使わない）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク2: ツールの種類の表のフリーハンドの行と、相手の端のヒゲの読み方（`js/shapes/PathJoinRules.js`）
    *   **監査** : あり（計画の表への行の追加は、表を引くすべての関数の受け付けに及ぶ）
    *   **対象ファイル** :
        *   `./js/shapes/PathJoinRules.js` :（更新）
        *   `./test/shapes/PathJoinRules.freehand.test.js` :（新規）
    *   **作業内容** :
        *   `import { isFreehandTool } from './FreehandRules.js';`を足し、`resolveDrawnToolMode`に`isFreehandTool(tool)`のとき`{ keepSpecs: true, line: false, handleDrag: false }`の行を足す。`DRAWN_LINE_TOOL`・`isDrawnLineTool`は変えない。
        *   表の JSDoc に`'freehand'`の行を書く：描いた線＝当てはめたパス（区間の値をそのまま使う。求め直さない）、押したまま引かない、フリーハンドが通るのは`planDrawnLineJoin`だけ（フリーハンドは作成途中の線を持たないため`moveDrawnTip`ほかは呼ばれない）、見分けの正本は`FreehandRules.isFreehandTool`で`DRAWN_LINE_TOOL`には入れないこと（吸い付くだけ・持ち替えの判定・続けて引く線の手順に入れないため）。表の「ペンと曲線のツールを見分ける唯一の箇所」の文面と、先頭の責務定義（3行以内）・`planDrawnLineJoin`の`tool`の`@param`・`DrawnToolMode`の JSDoc を、フリーハンドの行に合う文面にする。`planDrawnLineJoin`の JSDoc に「フリーハンドの描いた線は、先頭・末尾を吸い付いた端点の座標に合わせて渡す（`EndpointSnapper.commitFreehandLine`）」を書く。
        *   `export function lineEndpointHandleOf(data, end)`を足す（2章「要件4」の相手の端のヒゲの読み方。`chainOf`で読み、引数を書き換えず、写しを返す。使う側は`EndpointSnapper`）。
        *   テストを書く（2章「要件5」の`PathJoinRules.freehand.test.js`の項目。描いた線は`new Path(points, false, …, segments)`の区間がすべて`'bezier'`の開いたパスで作る）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク3: 吸い付きの規則（描き始めの吸い付く図形種別・引いている間の照会の規則）と、閉じるかの判定
    *   **監査** : あり（吸い付きの規則の変更）
    *   **対象ファイル** :
        *   `./js/shapes/FreehandRules.js` :（更新。`canCloseFreehandTrace`の追加・`FREEHAND_TOOL`の JSDoc・先頭の責務定義に閉じるかの判定を足すことのみ）
        *   `./js/shapes/EndpointSnapRules.js` :（更新）
        *   `./test/shapes/FreehandRules.test.js` :（更新。`canCloseFreehandTrace`の追加のみ）
        *   `./test/shapes/EndpointSnapRules.test.js` :（更新）
        *   `./test/shapes/EndpointSnapRules.freehand.test.js` :（新規）
    *   **作業内容** :
        *   `FreehandRules`に`export function canCloseFreehandTrace(trace, distance)`を足す：跡の先頭の点から、ほかのどれかの有限の点までの距離が`distance`より大きい（ちょうどは含まない）なら真。JSDoc に「閉じるのは、引いている間に一度でも始点から吸い付く距離より遠くへ出たときだけ（始点のまわりで小さく動かしただけでは閉じない。発注者の決定）」「点3つ以上になるかは当てはめ（`buildFreehandClosedPath`）が決める」を書く。先頭の責務定義に閉じるかの判定（跡が一度でも始点から離れたか）を足し、全体を3行以内に収める（今の文面も詰める）。`FREEHAND_TOOL`の JSDoc の「吸い付き・続けて引く線の手順を使わないため」を「吸い付くだけ・持ち替えの判定・続けて引く線の作成途中の手順を使わないため。結合する吸い付きは`EndpointSnapRules.isSnapDrawShapeType`、計画は`PathJoinRules`のツールの種類の表の行で使う」にする。
        *   `EndpointSnapRules`：`import { isFreehandTool, canCloseFreehandTrace } from './FreehandRules.js';`。`isSnapDrawShapeType`を`isDrawnLineTool(shapeType) || isFreehandTool(shapeType)`にし、JSDoc を「ペン・曲線のツール・フリーハンドで描くときだけ吸い付く」にする。`export function findFreehandSnapTarget(shapes, trace, point, tolerance, startSnap)`を足す（2章「最初に決めること」の引いている間の照会。始点の候補は`trace[0]`、条件は`startSnap === null && canCloseFreehandTrace(trace, tolerance)`。結果の`DrawnStartSnap`は今の形）。始点の候補と端点の比べ方（距離が`tolerance`以下で、端点が無いか端点より厳密に近いときだけ始点）を非公開関数に切り出し、`findDrawnLineSnapTarget`と共有する（`findDrawnLineSnapTarget`のふるまいは変えない）。先頭の責務定義（3行以内）にフリーハンドの引いている間の吸い付きを足す。
        *   `isSnapDrawShapeType`の変更で、`EndpointSnapper.findDrawStartSnap('freehand', …)`（待機の□）が端点を返すようになる。`EndpointSnapper`のファイルと JSDoc はタスク4で直す（このタスクでは変えない）。
        *   既存のテストで`isSnapDrawShapeType('freehand')`が偽になることを期待しているものがあれば、新しい決まりに直す。テストを書く（2章「要件5」の`EndpointSnapRules.freehand.test.js`・`EndpointSnapRules.test.js`の更新・`FreehandRules.test.js`の`canCloseFreehandTrace`）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク4: 吸い付きの照会の口（`EndpointSnapper.findFreehandSnap`）
    *   **監査** : あり（新しい照会）
    *   **対象ファイル** :
        *   `./js/edit/EndpointSnapper.js` :（更新。`findFreehandSnap`の追加と JSDoc）
        *   `./test/edit/EndpointSnapper.freehandSnap.test.js` :（新規）
    *   **作業内容** :
        *   `EndpointSnapper`：`findFreehandSnap(startSnap, trace, point)`を足す（2章「確定の手順」の新しい照会。`EndpointSnapRules.findFreehandSnapTarget`をimportに足す。JSDoc に処理順・吸い付くだけを混ぜないこと・モデルを変えないこと・`trace`を書き換えないことを書く）。`findDrawSnap`・`findDrawStartSnap`の JSDoc の「ペン・曲線のツール」をフリーハンドを含む文面にする（フリーハンドは結合する吸い付きだけが返る）。クラス JSDoc の「新しい照会」の列挙・「通知の回数（照会）」・「吸い付きを使う場面」にフリーハンドの押した時点・引いている間・離した時点を足す（`commitFreehandLine`の「いつも開いた新しいパス」の記述はタスク8で直す）。
        *   既存のテストで`findDrawStartSnap('freehand', …)`が`null`になることを期待しているものがあれば、新しい決まりに直す。テストを書く（2章「要件5」の`EndpointSnapper.freehandSnap.test.js`）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク5: 精度の値の規則・今の値・保存先（まだつながない）
    *   **監査** : あり（新しい保存の仕組みと値の規則）
    *   **対象ファイル** :
        *   `./js/core/FreehandToleranceRules.js` :（新規）
        *   `./js/core/FreehandToleranceSettings.js` :（新規）
        *   `./js/io/FreehandToleranceStorage.js` :（新規）
        *   `./js/io/PngSizeStorage.js` :（更新。先頭の責務定義・JSDoc の文面のみ）
        *   `./test/core/FreehandToleranceRules.test.js` :（新規）
        *   `./test/core/FreehandToleranceSettings.test.js` :（新規）
        *   `./test/io/FreehandToleranceStorage.test.js` :（新規）
    *   **作業内容** :
        *   2章「要件1・2」のとおり3つのファイルを書く。先頭の責務定義（3行以内）：規則は「フリーハンドの精度（当てはめの許容誤差。画面上のpx）の範囲・刻み・初期値と、入力の文字列の直し方・保存の文字列の読み直しと形の規則（状態・DOMを持たない）。import なし。localStorage は呼ばない（呼ぶのは io/FreehandToleranceStorage）」、設定は「フリーハンドの精度の今の値の保持・入力の反映・変更通知のみ。DOM・VectorModel・保存先に依存しない（値の規則 FreehandToleranceRules だけを import）」、保存先は「フリーハンドの精度（エディタ全体で1つ）のブラウザ内の保存先（localStorage）への読み書きとすべて消す口。キャンバスの記録・作業データには入れない。DOMには触れない」の形。
        *   `FreehandToleranceRules`の JSDoc に、初期値の正本であること（`FreehandRules`・`index.html`に書かない）、値の意味（2章のとおり）、角の見分けには効かないことを書く。`FreehandToleranceSettings`のクラス JSDoc に、エディタ全体で1つ・作業データ・履歴・`VectorModel`に入れない・保存は`main.js`が`onChange`で保存先へ渡すことを書く。
        *   `PngSizeStorage.js`の先頭の責務定義の「localStorage のAPIを呼ぶ唯一のモジュール」を「localStorage のAPIを呼ぶのは io/ の保存先（本ファイルと FreehandToleranceStorage）だけ」の意味の文面にする（コードは変えない）。
        *   テストを書く（値の範囲・初期値・入力の直し方（範囲の中はそのまま・0.5の倍数でなくてもそのまま・範囲外は端・数でない・空・文字列でないときは直前の値・直前の値が不正なら初期値）・保存の文字列の往復と壊れた値・範囲外・`null`は初期値、設定の初期値の受け方・`applyInput`の結果と通知（変わらないときは通知しない）、保存先の読み書き（偽の`localStorage`を`getStorage`で渡す。`getItem`・`setItem`・`removeItem`・取得自体が投げるときも例外を投げない・`save`の不正な値は書かない・`clear`の真偽値）。`console.warn`は`t.mock.method`で抑える）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク6: 組み立ての追加（閉じたパス・つなぐ端）（`js/shapes/FreehandRules.js`）
    *   **監査** : あり（組み立ての新しい口とつなぎ目の向きの計算）
    *   **対象ファイル** :
        *   `./js/shapes/FreehandRules.js` :（更新。`FreehandJoint`・`buildFreehandPath`の`joints`・`buildFreehandClosedPath`・つなぎ目の向きの非公開関数と JSDoc。定数`FREEHAND_FIT_TOLERANCE_SCREEN_PX`と`resolveFreehandFitLengths`の既定値はまだ消さない）
        *   `./test/shapes/FreehandRules.test.js` :（更新）
    *   **作業内容** :
        *   `FreehandRules`：typedef `FreehandJoint`（`point`・`handle`）を書き、`buildFreehandPath(trace, lengths, joints = { start: null, end: null })`にする（跡を写し、`start`があれば先頭の点、`end`があれば末尾の点をその`point`に置き換え、2章「要件4」のつなぎ目の向きを求めて`fitCurveToTrace(写し, lengths, { start, end })`へ渡す。`joints`を省いたときは今と同じ結果）。`export function buildFreehandClosedPath(trace, lengths)`を足す（`fitCurveToTrace(trace, lengths, { closed: true })`の結果から区間がすべて`'bezier'`の閉じた`Path`。作れない・点3つ未満は`null`）。つなぎ目の向き（`FreehandJoint`から`CurveFitEnd`を求める）は非公開の関数。先頭の責務定義に、閉じたパスの組み立て・つなぐ端の向きを足し、全体を3行以内に収める（閉じるかの判定はタスク3で足してある。既定値を持たないことはタスク7で書く）。
        *   `EndpointSnapper`はこのタスクでは変えない（`buildFreehandPath(trace, lengths)`の今の呼び方は`joints`を省いた形のまま同じ結果）。
        *   テスト：`FreehandRules.test.js`に`buildFreehandPath`のつなぐ端（先頭・末尾が`point`になる・`handle`の向きに続く跡でなめらか）と`buildFreehandClosedPath`を足す。足すテストの当てはめの長さは、`lengths`をそのまま書くか、`resolveFreehandFitLengths`に第2引数を渡して作る（タスク7で既定値を消しても失敗しないため）。`resolveFreehandFitLengths`の既存のテストは変えない（タスク7で直す）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク7: 許容誤差の既定値を消して精度を注入する（`FreehandRules`・`EndpointSnapper`・`main.js`）
    *   **監査** : あり（ファイルをまたぐ変更・精度の注入）
    *   **対象ファイル** :
        *   `./js/shapes/FreehandRules.js` :（更新。`FREEHAND_FIT_TOLERANCE_SCREEN_PX`と`resolveFreehandFitLengths`の既定値を消すことと、その JSDoc・先頭の責務定義のみ）
        *   `./js/edit/EndpointSnapper.js` :（更新。依存の`getFreehandTolerance`と、`commitFreehandLine`の今の`resolveFreehandFitLengths`の呼び方とその JSDoc のみ）
        *   `./js/main.js` :（更新。精度の保存先・設定の生成と`EndpointSnapper`への注入）
        *   `./test/shapes/FreehandRules.test.js` :（更新。`resolveFreehandFitLengths`のテストに第2引数を渡すことのみ）
        *   `./test/edit/EndpointSnapper.freehand.test.js` :（更新）
    *   **作業内容** :
        *   `FreehandRules`：`FREEHAND_FIT_TOLERANCE_SCREEN_PX`を消し、`resolveFreehandFitLengths(screenLengthToWorld, toleranceScreenPx)`の第2引数を省けない引数にする（JSDoc に「精度の値（初期値・範囲の正本は`core/FreehandToleranceRules`）を受ける」）。定数の直前の「次の作業で描く人が変えられる値に置き換える」のコメントを消す。先頭の責務定義を、許容誤差の既定値を持たない（受け取る）文面にし、全体を3行以内に収める（今の文面も詰める）。既定値を消すと`EndpointSnapper`の今の呼び方（第2引数なし）が数でなくなるため、`EndpointSnapper`の呼び方の変更と同じこのタスクで行う。
        *   `EndpointSnapper`：依存に省ける`getFreehandTolerance`（`() => number`）を足す（依存の typedef・コンストラクタの JSDoc に、精度の値を画面上のpxで返すこと・省くと許容誤差が数でなく当てはめが`null`になり線を作らないことを書く）。`commitFreehandLine(trace, tool)`の引数と手順は変えず、今の`resolveFreehandFitLengths(screenLengthToWorld)`を`resolveFreehandFitLengths(screenLengthToWorld, getFreehandTolerance())`にし、その JSDoc の手順1の文面を合わせる。吸い付きの引数・`#reflectDrawnJoin`・クラス JSDoc の確定の記述はタスク8で直す（このタスクでは変えない）。
        *   `main.js`：`EndpointSnapper`の生成より前で`FreehandToleranceStorage`・`FreehandToleranceSettings`を生成し（`new FreehandToleranceSettings(freehandToleranceStorage.load())`）、`EndpointSnapper`へ`getFreehandTolerance: () => freehandToleranceSettings.getTolerance()`を渡す。生成の所のコメントに、精度の値の規則・今の値・保存先の持ち主を書く（判定・計算は書かない）。`InputTracker`はまだ吸い付きを渡さないので、この時点の画面は今どおり開いた線を作る。
        *   テスト：`FreehandRules.test.js`の`resolveFreehandFitLengths`に第2引数を渡す形に直す（既定値を消すと今の呼び方の期待が合わなくなるため。ほかの項目は変えない）。`EndpointSnapper.freehand.test.js`の依存に`getFreehandTolerance: () => 2`を足し、「精度（`getFreehandTolerance`）を大きくすると同じ跡から点が減る」を足す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク8: 確定で吸い付きを使う（`EndpointSnapper.commitFreehandLine`の閉じる・描き足し・つなぐ）
    *   **監査** : あり（確定の手順の変更）
    *   **対象ファイル** :
        *   `./js/edit/EndpointSnapper.js` :（更新）
        *   `./test/edit/EndpointSnapper.freehandJoin.test.js` :（新規）
    *   **作業内容** :
        *   `EndpointSnapper`：`commitFreehandLine(trace, tool, startSnap = null, endSnap = null)`に吸い付きの引数を足し、手順を2章「確定の手順」のとおりにする（`lineEndpointHandleOf`・`buildFreehandClosedPath`をimportに足す。許容誤差はタスク7の`resolveFreehandFitLengths(screenLengthToWorld, getFreehandTolerance())`のまま）。`#reflectDrawnJoin`が真偽値（結果を置き換えたか）を返すようにする（`commitDrawnLine`・`finishDrawnLine`・`finishDrawnLinePress`は戻り値を使わないまま）。クラス JSDoc の「線を引く手順は…いつも開いた新しいパス」・「前提」・「通知の回数」の`commitFreehandLine`の行（閉じる・吸い付きなしは`startDraft`・`replaceDraft`・`commitDraft`・`setSelection`の各1回、描き足し・つなぐは`replaceShape`・`setSelection`の各1回、作れないときは0回）・「終えた結果の選択」を直す。`commitFreehandLine`の JSDoc に2章「要件3」の表の10〜16の行の対応を書く。
        *   `InputTracker`はまだ吸い付きを渡さない（引数を省いた呼び方は吸い付きなしと同じ）ので、この時点の画面は今どおり開いた線を作る。
        *   テスト：`EndpointSnapper.freehandJoin.test.js`を書く（2章「要件5」の項目。依存に`getFreehandTolerance: () => 2`を渡す。実物の`VectorModel`・`HistoryManager`か今の`EndpointSnapper.freehand.test.js`と同じ組み立て）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク9: 入力（`InputTracker`で押す・引く・離すときに吸い付きを照会して補助へ渡す）
    *   **監査** : あり（入力の手順の変更）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新）
    *   **作業内容** :
        *   2章「入力（`InputTracker`）」のとおり、`#beginFreehand`・`#onFreehandMove`・`#onFreehandEnd`・`#onFreehandCancel`を直す。typedef `EndpointSnapAssist`に`findFreehandSnap`を足し、`commitFreehandLine`・`isFreehandTool`の説明を直し、`NO_SNAP_ASSIST`に`findFreehandSnap`を足す。
        *   JSDoc を直す：クラス JSDoc のフリーハンドの段落（吸い付き・`Ctrl`を使う。スナップの丸め・`Shift`・`Alt`は使わない。`Ctrl`を読むのは押下・追従・解放のイベント）と吸い付きの段落（`Ctrl`の間は照会しない場面にフリーハンドの押下・追従・解放を足す）、`handleMouseMove`の待機の枝の「ペン・曲線・矩形・円・弧のツールで働く」にフリーハンドを足す、`handleMouseDown`の(5-2)、`#beginFreehand`・`#onFreehandMove`・`#onFreehandEnd`・`#onFreehandCancel`（2章「要件3」の表の行の対応）、`#resetSnapState`（作業用フィールドの寿命に`DRAWING_FREEHAND`）。当てはめ・閉じるかの判定・つなぎ目の向きを書かない。
        *   テストは置かない（開発資料の「自動テスト」の項）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク10: オプションバーの「精度」のまとまりの出す・隠すの規則（`js/core/OptionBarGroupRules.js`）
    *   **監査** : あり（出す・隠すの規則の変更）
    *   **対象ファイル** :
        *   `./js/core/OptionBarGroupRules.js` :（更新）
        *   `./test/core/OptionBarGroupRules.test.js` :（更新）
    *   **作業内容** :
        *   `OptionBarGroupRules`：2章「要件1・2」の出す・隠すのとおり。typedef `OptionBarGroupVisibility`に`freehand`を足す。`GROUPS_BY_TOOL`の直前の JSDoc の「ツールの識別子（…）」の列挙にフリーハンドを足す。
        *   この時点では`main.js`は`visibility.freehand`を読まない（欄が無いので何も出ない。画面は今どおり開ける）。欄と配線はタスク11で足す。
        *   テスト：`OptionBarGroupRules.test.js`のフリーハンドの期待を`['style', 'freehand']`にし、ほかのツールで`freehand`が出ないこと・キーの並びを確かめる。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク11: オプションバーの「精度」の欄（欄・まとまりの`div`・つなぐ所）
    *   **監査** : あり（ファイルをまたぐ変更・新しいUI部品）
    *   **対象ファイル** :
        *   `./js/palette/OptionBarFreehandGroup.js` :（新規）
        *   `./index.html` :（更新）
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   `OptionBarFreehandGroup`：2章「要件1・2」の欄のUI部品のとおり。先頭の責務定義（3行以内）とクラス JSDoc（表示の規則・操作の通知・キーとの関係（`type="number"`は`isTextInputElement`でショートカットに取られない）・保存しないこと・出す・隠す）を`OptionBarUnderlayGroup`の形で書く。要素が欠ければ`console.warn`して配線しない。コールバックが関数でなければ`Error`。
        *   `index.html`：2章「要件1・2」の`index.html`のとおり（まとまりの`div`・56pxの規則の列挙と、その直前のコメントの欄の列挙・各行の幅の見積もりのコメントにフリーハンドの行「＝16＋スタイル約254＋17＋フリーハンド約102（精度:約30px＋欄56px＋px約16px＋gap4px×2）＝約389px」）。
        *   `main.js`：2章「要件1・2」の`main.js`のまとまりの配線のブロック・`syncOptionBarFreehandGroup`・`onChange`の登録・起動時の1回・`syncOptionBarGroupVisibility`への1行。`syncOptionBarGroupVisibility`の JSDoc の「上の8つのまとまり」の数を直す。規則の定数は`core/FreehandToleranceRules`からimportする（`main.js -> js/core/`）。`freehandToleranceSettings`はタスク7で作ったものを使う。
        *   テストは置かない（`main.js`・`palette/`・`index.html`。開発資料の「自動テスト」の項）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク12: 「保存データをすべて消す」に精度の覚えを入れる
    *   **監査** : あり（保存データの消去の手順の変更）
    *   **対象ファイル** :
        *   `./js/edit/SavedDataEraser.js` :（更新）
        *   `./js/main.js` :（更新。`freehandToleranceStorage`の注入の1行）
        *   `./test/edit/SavedDataEraser.test.js` :（更新）
    *   **作業内容** :
        *   依存の typedef に`freehandToleranceStorage`（`{clear: () => boolean}`。例外を投げず消せたかを返す）を足し、コンストラクタでオブジェクトかを確かめる。消す順の最後に`#attempt('freehandToleranceStorage', …)`（`clear()`が`true`でなければ失敗）を足す。クラス JSDoc の「消す範囲」「消す順」「失敗の扱い」「読み込み直したときの組み合わせ」に精度を足す。
        *   `main.js`の`new SavedDataEraser({ … })`に`freehandToleranceStorage`を渡す（同じタスクで直さないと起動時に`Error`になる）。
        *   テスト：依存に偽の`freehandToleranceStorage`を足し、呼ぶ順（…→`pngClear`→精度の消去）・精度の`clear()`が偽のとき全体の失敗・コンストラクタの検証を確かめる。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク13: JSDoc の記載漏れの確認と、作業レポートの仕上げ
    *   **監査** : なし（コメントの確かめとレポート）
    *   **対象ファイル** :
        *   タスク1〜12で変更・作成した`.js`ファイル（JSDoc・コメントの不足を足すときだけ更新）
        *   `./_log/res/261212_1522_RES_Phase18-02_Freehand_Fidelity_Close_Join.md` :（更新）
    *   **作業内容** :
        *   タスク1〜12で変更・作成したファイルの、先頭の責務定義（3行以内）・クラス・関数・メソッド・typedef の JSDoc の漏れと、ソースのコメントに書くと決めたこと（吸い付きの表・「一度離れた」の決まり・つなぎ目の点の種類の決め方・精度の値の決まり）が書かれているかを確かめ、足りなければ足す（コードは変えない）。
        *   `node --test`・`node tools/check-rules.js`を流し、結果を詳細作業内容に書く。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク14: 開発資料の反映（固定タスク）
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   本RESの『開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定』に記録した項目を確認し、開発資料へ反映する。反映は資料冒頭の記載基準に従い、層の地図・責務の持ち主・ソースの引き方が変わるところだけ今の形を書く（ファイルの責務・決まり・手順はソースのコメントにあり、Phaseの番号・経緯は書かない）。
        *   反映後に`node tools/check-rules.js`が終了コード0であることを確かめる。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 当てはめの口（閉じた跡・つなぐ端）（`js/shapes/CurveFitRules.js`）
*   **作業内容** :
    *   `fitCurveToTrace(trace, lengths, options = {})`に`closed`・`start`・`end`を足した（typedef `CurveFitEnd`・`CurveFitOptions`、`FittedCurve`の JSDoc に閉じたときの`controls.length === points.length`）。`options`を省く・`{}`のときは今と同じ（既存`CurveFitRules.test.js`は変更なしで合格）。
    *   非公開関数：`angleBetweenDegrees`（`findCorners`・閉じ目の角の見分け・つなぐ端の候補の判定で共有。`findCorners`はこれを使う形に置き換え、式・`>=`の比べ方は同じ）、`pickJoinTangent`、`anchorLastPoint`（`end`のときだけ末尾を跡の最後の有限の点にする。直前の点と同じ座標なら最後の点を除く）、`fitClosedTrace`・`resolveClosureTangent`・`fitClosedPieces`・`pickAddedBreak`（閉じた跡の当てはめ・区切りの追加）。
    *   閉じた跡：輪にして、閉じ目が角でなければ1つの接線`c`を最後の区切りの終わり（`c`）・最初の区切りの始め（`-c`）で共有し、角なら両端を別々に求める。区間が3つ未満なら弧の長さの1/3・2/3に近い点を足して（接線は`estimateSplitTangent`で前後共有）当てはめ直す。結果は閉じ目を1回だけ持つ。点が3つ未満（輪にする前、末尾を除いた後のどちらでも）は`null`。
    *   先頭の責務定義と手順のコメントを書き換えた（「閉じた跡は今は受けない」を消し、閉じた跡・つなぐ端・点の種類は`isSmoothAnchor`が決めることを記載）。
    *   `test/shapes/CurveFitRules.options.test.js`を新規に作成（10件）。`node --test`は全件合格（fail 0）、`node tools/check-rules.js`は終了コード0。

### タスク2: ツールの種類の表のフリーハンドの行と、相手の端のヒゲの読み方（`js/shapes/PathJoinRules.js`）
*   **作業内容** :
    *   `PathJoinRules.js`に`import { isFreehandTool } from './FreehandRules.js'`を足し、`resolveDrawnToolMode`に`isFreehandTool(tool)`のとき`{ keepSpecs: true, line: false, handleDrag: false }`の行を足した。`DRAWN_LINE_TOOL`・`isDrawnLineTool`は変えていない。
    *   表の JSDoc に`'freehand'`の行（描いた線＝当てはめたパス・区間の値をそのまま使う・押したまま引かない・通るのは`planDrawnLineJoin`だけ・見分けの正本は`FreehandRules.isFreehandTool`で`DRAWN_LINE_TOOL`に入れない理由）を書いた。表の見出しの文面、`DrawnToolMode.keepSpecs`、`planDrawnLineJoin`の`tool`の`@param`と区間の値の説明（フリーハンドの描いた線は先頭・末尾を吸い付いた端点の座標に合わせて渡すこと）、先頭の責務定義（3行のまま）を更新した。
    *   `lineEndpointHandleOf(data, end)`を新規にexport（`chainOf`で読む。`'start'`＝最初の区間の`control1`・`'end'`＝最後の区間の`control2`の写し。直線の区間・`'bezier'`でない・端点と同じ座標・引っ張る点なしは`null`。引数は書き換えない）。
    *   `test/shapes/PathJoinRules.freehand.test.js`を新規作成（10件。描き足し（終点側・始点側）・同じ線の両端で閉じる・2本と1本・描いた区間の値がそのまま入り相手の線が変わらないこと・`acceptsDrawnHandleDrag`偽・`lineEndpointHandleOf`の各場合）。`node --test`は全件合格（fail 0）、`node tools/check-rules.js`は終了コード0。

### タスク3: 吸い付きの規則（描き始めの吸い付く図形種別・引いている間の照会の規則）と、閉じるかの判定
*   **作業内容** :
    *   `FreehandRules`に`canCloseFreehandTrace(trace, distance)`（始点から`distance`より遠い有限の点が1つでもあれば真。ちょうどは偽）を足し、先頭の責務定義（3行）と`FREEHAND_TOOL`の JSDoc を指示の文面にした。
    *   `EndpointSnapRules`：`isSnapDrawShapeType`を`isDrawnLineTool || isFreehandTool`にし JSDoc 更新。始点と端点の比べ方を非公開の`pickDrawnStartOrEndpoint`に切り出して`findDrawnLineSnapTarget`と共有（ふるまい不変）。`findFreehandSnapTarget(shapes, trace, point, tolerance, startSnap)`を新規export。先頭の責務定義を更新（3行のまま）。
    *   テスト：`EndpointSnapRules.freehand.test.js`新規、`EndpointSnapRules.test.js`の`isSnapDrawShapeType`にfreehandの真を追加、`FreehandRules.test.js`に`canCloseFreehandTrace`を追加。`node --test`は全件合格（fail 0）、`node tools/check-rules.js`は終了コード0。`EndpointSnapper`は未変更（タスク4）。

### タスク4: 吸い付きの照会の口（`EndpointSnapper.findFreehandSnap`）
*   **作業内容** :
    *   `EndpointSnapper`に`findFreehandSnap(startSnap, trace, point)`を追加（`#toUsableSnap(startSnap)`を通し、`findFreehandSnapTarget(getEditableShapes(), trace, point, screenLengthToWorld(8), …)`を返す。吸い付くだけは混ぜない・モデル/跡を変えない）。`EndpointSnapRules`から`findFreehandSnapTarget`をimport。
    *   JSDoc：`findDrawSnap`・`findDrawStartSnap`の「ペン・曲線のツール」をフリーハンド含みの文面に、クラスJSDocの「新しい照会」の列挙・「通知の回数（照会）」・「吸い付きを使う場面」にフリーハンドを追記。`commitFreehandLine`の「いつも開いた新しいパス」の記述はタスク8のため未変更。
    *   既存テストに`findDrawStartSnap('freehand')`が`null`を期待するものは無かった。`test/edit/EndpointSnapper.freehandSnap.test.js`を新規作成（7件）。`node --test`は全件合格（fail 0）、`node tools/check-rules.js`は終了コード0。

### タスク5: 精度の値の規則・今の値・保存先（まだつながない）
*   **作業内容** :
    *   `js/core/FreehandToleranceRules.js`（定数 MIN 0.5・MAX 10・STEP 0.5・DEFAULT 2、`isValidFreehandTolerance`・`resolveFreehandToleranceInput`・`resolveStoredFreehandTolerance`・`formatStoredFreehandTolerance`。importなし）、`js/core/FreehandToleranceSettings.js`（`getTolerance`・`applyInput`・`onChange`。変わったときだけ通知）、`js/io/FreehandToleranceStorage.js`（キー`oz-vector-editor.freehandTolerance`・`load`・`save`・`clear`。例外を投げない）を新規作成。まだ`main.js`などにはつないでいない。
    *   `PngSizeStorage.js`の先頭の責務定義の「localStorage のAPIを呼ぶ唯一のモジュール」を「呼ぶのは io/ の保存先（本ファイルと FreehandToleranceStorage）だけ」に直した（コードは不変。JSDoc 本文に同趣旨の記述は他に無かった）。
    *   テスト3ファイル（`FreehandToleranceRules.test.js`・`FreehandToleranceSettings.test.js`・`FreehandToleranceStorage.test.js`）を新規作成。`node --test`は全件合格（fail 0）、`node tools/check-rules.js`は終了コード0。

### タスク6: 組み立ての追加（閉じたパス・つなぐ端）（`js/shapes/FreehandRules.js`）
*   **作業内容** :
    *   typedef `FreehandJoint`、非公開の`toCurveFitEnd`（`point − handle`を候補にし、`handle`が`null`・長さ0・有限でないときは`tangent: null`）・`toBezierPath`を足した。`buildFreehandPath(trace, lengths, joints = { start: null, end: null })`は、`joints`があれば跡の写しの先頭・末尾を`point`に置き換えて`fitCurveToTrace(写し, lengths, { start, end })`へ渡す（省くと今と同じ結果。引数は書き換えない）。`buildFreehandClosedPath(trace, lengths)`を新規export（閉じたパス・点3つ未満は`null`）。
    *   先頭の責務定義を、許容誤差の画面上のpxからワールド座標の長さへの直し方・閉じたパスの組み立て・つなぐ端の向き・閉じるかの判定を含む3行にした（タスク3で抜けた許容誤差の記述を戻した）。`FREEHAND_FIT_TOLERANCE_SCREEN_PX`・`resolveFreehandFitLengths`の既定値は残した。
    *   `FreehandRules.test.js`に7件追加（つなぐ端の先頭・末尾、ヒゲの向きに続く跡、向きが大きく違うときの自分の接線、`joints`省略の同一性、閉じたパス（円・作れないとき））。`node --test`は全件合格（fail 0）、`node tools/check-rules.js`は終了コード0。`EndpointSnapper`は未変更。

### タスク7: 許容誤差の既定値を消して精度を注入する（`FreehandRules`・`EndpointSnapper`・`main.js`）
*   **作業内容** :
    *   `FreehandRules`：`FREEHAND_FIT_TOLERANCE_SCREEN_PX`と「次の作業で…」のコメントを削除。`resolveFreehandFitLengths(screenLengthToWorld, toleranceScreenPx)`の第2引数を必須にし JSDoc を直した。先頭の責務定義を、許容誤差を受け取る（既定値を持たない）文面にして3行に収めた。
    *   `EndpointSnapper`：依存に省ける`getFreehandTolerance`を追加（JSDoc・非公開フィールド）。`commitFreehandLine`は`#getFreehandTolerance?.()`の結果を`resolveFreehandFitLengths`の第2引数へ渡す（省くと`undefined`→当てはめ`null`→`false`）。手順1のJSDocを合わせた。吸い付きの引数・`#reflectDrawnJoin`はタスク8のため未変更。
    *   `main.js`：`FreehandToleranceStorage`・`FreehandToleranceSettings`をimportし、`EndpointSnapper`の生成前に生成（`new FreehandToleranceSettings(freehandToleranceStorage.load())`）、`getFreehandTolerance`を注入。持ち主を書くコメントを追記。
    *   テスト：`FreehandRules.test.js`の`resolveFreehandFitLengths`に第2引数`2`を渡す形へ。`EndpointSnapper.freehand.test.js`の`setup`に`getFreehandTolerance`（引数`tolerance`既定2）を足し、精度を大きくすると点が減るテストを追加。`node --test`は6614件すべて合格（fail 0）、`node tools/check-rules.js`は終了コード0。

### タスク8: 確定で吸い付きを使う（`EndpointSnapper.commitFreehandLine`の閉じる・描き足し・つなぐ）
*   **作業内容** :
    *   `EndpointSnapper`：`commitFreehandLine(trace, tool, startSnap = null, endSnap = null)`を2章「確定の手順」のとおりに実装（始点への吸い付きで`buildFreehandClosedPath`→閉じられなければ開いた線へ。相手を`getEditableShapes()`から探し、無ければ`null`扱い。つなぐ端は非公開`#toFreehandJoint`（`lineEndpointHandleOf`）。両方`null`は今の手順で、非公開`#startAndCommitFreehand`に切り出し。それ以外は`buildFreehandPath(…, {start, end})`→`#reflectDrawnJoin`）。`#reflectDrawnJoin`は結果を置き換えたかの真偽値を返す（ほかの呼び手は戻り値を使わない）。importに`lineEndpointHandleOf`・`buildFreehandClosedPath`を追加。クラスJSDocの「いつも開いた新しいパス」・前提・通知の回数・終えた結果の選択、`commitFreehandLine`のJSDocに表10〜16の対応を書いた。
    *   `startSnap`が非`null`のときの始点への吸い付き（`endSnap`）は`null`と同じに扱う。
    *   テスト：`test/edit/EndpointSnapper.freehandJoin.test.js`（新規）。表10〜16・吸い付くだけ・ロック・相手が消えた・計画`null`・相手の点と区間の値が不変・点の種類3通り・跡を書き換えない。`node --test`は6630件すべて合格（fail 0）、`node tools/check-rules.js`は終了コード0。

### タスク9: 入力（`InputTracker`で押す・引く・離すときに吸い付きを照会して補助へ渡す）
*   **作業内容** :
    *   `InputTracker.js`のみ変更。`#beginFreehand`：`Ctrl`でなければ`findDrawStartSnap(図形種別, 押した所)`を`#drawStartSnap`に控え□を出し、`#drawEndSnap = null`。跡の先頭は押した所のまま。`#onFreehandMove`：跡へ足した後、`Ctrl`でなければ`findFreehandSnap(#drawStartSnap, 跡, 点)`を`#drawEndSnap`に控え□を出す（`Ctrl`ならnull）、その後`notifyFreehandTraceChange`。`#onFreehandEnd`：moved真のとき離した所を足し、`Ctrl`でなければ離した所で`findFreehandSnap`を照会し直して`commitFreehandLine(跡, 図形種別, #drawStartSnap, 描き終えの吸い付き)`へ渡す。どの場合も`#resetSnapState()`。`#onFreehandCancel`に`#resetSnapState()`を足した。
    *   typedef `EndpointSnapAssist`に`findFreehandSnap`を足し、`commitFreehandLine`の引数・`isFreehandTool`の説明を直し、`NO_SNAP_ASSIST`に`findFreehandSnap`（null）を足した。クラス JSDoc（フリーハンドの段落・吸い付きの`Ctrl`の段落）・`handleMouseMove`の待機の枝・`handleMouseDown`(5-2)・`#beginFreehand`・`#onFreehandMove`・`#onFreehandEnd`・`#onFreehandCancel`・`#resetSnapState`を直した（表の行4〜17との対応。当てはめ・閉じるかの判定・つなぎ目の向きは書いていない）。
    *   テストは置かない。`node --test`は6630件すべて合格（fail 0）、`node tools/check-rules.js`は終了コード0。

### タスク10: オプションバーの「精度」のまとまりの出す・隠すの規則（`js/core/OptionBarGroupRules.js`）
*   **作業内容** :
    *   `OptionBarGroupRules.js`：`ShapeFactory`から`FREEHAND_SHAPE_TYPE`をimport。`OPTION_BAR_GROUP_KEYS`の`'style'`の次に`'freehand'`を足し、typedef `OptionBarGroupVisibility`に`freehand`を足し、`GROUPS_BY_TOOL`に`[FREEHAND_SHAPE_TYPE]: ['style', 'freehand']`を足した（`SHAPE_TYPES`より先に効く）。`GROUPS_BY_TOOL`直前のJSDocの列挙にフリーハンドを足した。`main.js`は`visibility.freehand`をまだ読まない。
    *   `OptionBarGroupRules.test.js`：キーの並び・`expectedVisibleKeys`・「SHAPE_TYPES全要素でstyleだけ」（フリーハンドを除外）・フリーハンド単独の期待（`['style','freehand']`）・全操作モード×図形種別のCREATEの期待をフリーハンドで`['style','freehand']`にし、フリーハンド以外のツールで`freehand`が出ないテストを足した。
    *   `node --test`は6631件すべて合格（fail 0）、`node tools/check-rules.js`は終了コード0。

### タスク11: オプションバーの「精度」の欄（欄・まとまりの`div`・つなぐ所）
*   **作業内容** :
    *   `js/palette/OptionBarFreehandGroup.js`を新規作成（importなし。`render({value,min,max,step})`で`min`・`max`・`step`と値を当て、値はフォーカスがある間は書き換えない。`change`で`onToleranceChange(text)`、`blur`で書き戻し。`setVisible`は隠すときフォーカスがあれば先に`blur()`。要素が欠ければ`console.warn`して配線しない・コールバックが関数でなければ`Error`）。先頭の責務定義・クラス JSDoc（表示の規則・操作の通知・キーとの関係・保存しないこと・出す・隠す）を書いた。
    *   `index.html`：`#option-style-group`の直後に`#option-freehand-group`（`精度:`・`#option-freehand-tolerance`・`px`。`hidden`・`value`・`min`・`max`・`step`は書かない）、56pxの規則の列挙とその直前のコメントに欄を追加、幅の見積もりのコメントにフリーハンドの行（約389px）を追加。
    *   `main.js`：`OptionBarFreehandGroup`と規則の定数（`FREEHAND_TOLERANCE_MIN`・`MAX`・`STEP`）をimport。下絵のまとまりの直後に配線のブロック（`onToleranceChange`：`applyInput`→`syncOptionBarFreehandGroup()`）、`syncOptionBarFreehandGroup()`、`freehandToleranceSettings.onChange`で`save`＋同期、起動時の1回の同期、`syncOptionBarGroupVisibility`へ`optionBarFreehandGroup.setVisible(visibility.freehand)`の1行、JSDoc の「上の8つ」を「上の9つ」に直した。精度の変更は履歴に記録しない。
    *   **範囲外の値を`Enter`したときの直した値の出る時点（前例との比較）**：前例（`OptionBarStyleGroup`の線の太さの欄・`OptionBarUnderlayGroup`の各欄）は、`render`が欄のフォーカス中は値を書き換えず、`change`のコールバックが`false`を返したとき（受理されなかった入力）に`change`の中ですぐ書き戻し、受理した値は欄を出る（`blur`）まで打った文字のまま残る。前例の範囲外（線の太さ1〜100・倍率・不透明度）は「受理せず`false`」なので、`Enter`の時点で直前の値に戻る。精度の欄は範囲外を近い端に直して受理するため、前例と同じ形のままだと（`render`はフォーカス中は書かず、コールバックも`false`を返さない）直した値は欄を出るまで出ない。そこで`change`でコールバックを呼んだ直後に最後に表示した値を書き戻す形にし、直した値（範囲外）・戻した値（数でない・空）が`Enter`の時点で出る（前例の「受理されなかったときの書き戻し」と同じ時点）。範囲内の値は文字がそのまま（例：`2.0`は`2`に整う）。`blur`の書き戻しは前例と同じ。
    *   テストは置かない。`node --test`は6631件すべて合格（fail 0）、`node tools/check-rules.js`は終了コード0。`node --check js/main.js`は通る。

### タスク12: 「保存データをすべて消す」に精度の覚えを入れる
*   **作業内容** :
    *   `SavedDataEraser`：依存の typedef・コンストラクタの検証（オブジェクトか）・非公開フィールドに`freehandToleranceStorage`を追加。消す順の最後に`#attempt('freehandToleranceStorage', …)`（`clear()`が`true`でなければ失敗）。クラス JSDoc の「消す範囲」「消す順」「理由」「失敗の扱い」「読み込み直したときの組み合わせ」に精度を足した。
    *   `main.js`：`new SavedDataEraser({…})`に`freehandToleranceStorage`を1行注入。
    *   テスト：偽の`freehandToleranceStorage`を足し、呼ぶ順（…→`pngClear`→`freehandClear`）・精度の`clear()`が偽／例外のときの全体の失敗・コンストラクタの検証を追加・更新。`node --test`は6632件すべて合格（fail 0）、`node tools/check-rules.js`は終了コード0。

### タスク13: JSDoc の記載漏れの確認と、作業レポートの仕上げ
*   **作業内容** :
    *   `js/core/InputTracker.js`の`#beginFreehand`・`#onFreehandMove`・`#onFreehandEnd`の JSDoc にあった REQ の表の行番号の参照（「要件3の表の行4・5」「行6〜9」「行10〜16」）を消し、「描き始めの側」「引いている間の描き終えの側」の語に直し、`#onFreehandEnd`の側は参照を外して挙動だけにした。`js/shapes/DrawnLinePressRules.js`の表の前のコメントにあった「ペンの要件2〜4」も「ペン」に直した。ほかの`js`・`index.html`・`tools`に REQ・RES の要件番号・行番号・タスク番号の参照が残っていないことを grep で確かめた（`CodeExporter.js`の「要件」は一般語、`PathJoinRules.js`・`check-rules.js`の「表の1行」はソース内の表を指す）。
    *   タスク1〜12で変更・作成したファイルの先頭の責務定義・JSDoc・吸い付きの表・「一度離れた」の決まり・つなぎ目の点の種類の決め方・精度の値の決まりのコメントは、コードの変更なしで足りていると判断し、追加はしなかった（コードは変えていない）。
    *   `node --test`は6632件すべて合格（fail 0）、`node tools/check-rules.js`は終了コード0。

### タスク14: 開発資料の反映（固定タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`に更新予定の4項目を反映した。1章の`OptionBarGroupRules`の括弧に`FREEHAND_SHAPE_TYPE`を足した（ソースの import と一致を確認）。2章の続けて引く線のツールの行に、表がフリーハンドの計画の行も持つことを足した。2章のフリーハンドの行の括弧を「図形種別・跡・吸い付きの結果を渡すだけで、当てはめ・見分け・閉じるかの判定は知らない」に直した。2章に精度の値の決まりの行（`FreehandToleranceRules.js`・今の値`FreehandToleranceSettings.js`・保存先`FreehandToleranceStorage.js`）を足した。
    *   更新予定4の括弧書き「初期値を`FreehandRules`・`index.html`に書かない」は、ファイルをまたぐ決まりで資料の記載基準（決まりはソースのJSDoc）に当たるため、資料には書かなかった。
    *   `SavedDataEraser`の行に消す範囲の記述は無く、直す所は無かった。
    *   `node tools/check-rules.js`は終了コード0。

## 5. 懸念事項・要確認ポイント
*   **【関係する範囲】の外で読んだもの**：`js/core/VectorModel.js`の`cancelDraft`（作成途中の図形が無いとき何もせず通知しないことの確認。フリーハンドの描き足し・つなぐで`#reflectDrawnJoin`の`cancelDraft`を通るため）、`js/core/TransformInputSettings.js`の先頭（`core/`の状態を持つ設定のクラスの前例）、`tools/check-rules.js`の先頭（検査の範囲）、`index.html`の幅の見積もりのコメント・56pxの欄の規則、`_log/res/261212_0102_RES_Phase18-01_Freehand_Tool.md`の章立て（書式の確かめ）。どれも変えない。
*   **つなぎ目の近くの点が落ちることがある**：`planDrawnLineJoin`の描き足しは、足す点が直前の端点から`JOIN_TOLERANCE_SCREEN_PX`（5px）以内なら足さずにその区間の値を捨てる（ペンと同じ決まり）。当てはめた2つ目の点がつないだ端点から5px以内にあると（急な角が端のすぐ近くにある・ごく短い跡）、その点が落ちて最初の区間の形が少し変わり、なめらかになるはずのつなぎ目が角になることがある。ペンの決まりを変えないため、計画では直さない。テストプレイで気になるときは相談したい。
*   **閉じ目の近くの角**：閉じた跡では、閉じ目から弧の長さ`cornerSpan`（画面上10px）以内の点は間の角として調べない（開いた跡の端と同じ扱い）。閉じ目のすぐ近くの角は、閉じ目の角の見分け（閉じ目をまたぐ弦の向き）にまとめて現れるか、見落とされる。
*   **離した位置で照会し直す**：描き終えの吸い付きは、最後の`mousemove`の結果ではなく離したイベントの位置で照会し直す（`Ctrl`を離す瞬間の状態に合わせるため）。□の表示と結果は、最後の追従と離した位置がほぼ同じなので食い違わない想定。
*   **`Ctrl`の読み方・□・欄はテストで確かめられない**：`InputTracker`・`main.js`・`palette/`・`index.html`にはテストを置かないので、表の`Ctrl`の行（3・5・9・15）と□の出方、欄の矢印・キーの0.5刻み・範囲外の直し方の見た目は、発注者のテストプレイで確かめてほしい（`EndpointSnapper`の側は、吸い付き`null`を渡したときの結果をテストで確かめる）。
*   **引いている間の再描画が2回になる**：引いている間に□の表示（`model.setSnapPoint`・`clearSnapPoint`の通知）と跡の変化（`notifyFreehandTraceChange`）がそれぞれ再描画を呼ぶ。性能の改善だけを目的とした変更はしないので、まとめない。
*   **待機の□はタスク3から出る**：タスク3の後、フリーハンドを選んで端点の近くにカーソルを置くと□が出るが、押してもまだ描き足しにならない（タスク9でつながる）。タスクの途中の状態で、画面は開ける。また、タスク3の後から、□を出すタスク（`InputTracker`に表示の口を入れるタスク9）までの間は、フリーハンドで端点の近くから押すと、待機中に出た□が引いている間ずっと残る。引いている間は`handleMouseMove`が`#drag.isActive()`で早く返り、今の`#beginFreehand`も□を消さないためである（タスク9の`#beginFreehand`・`#onFreehandMove`・`#onFreehandEnd`で□を出し直し・消すようになり、解ける）。
*   **吸い付いた相手が引いている間に消えたとき（ペンと違う例外の場面）**：確定の手順3の「相手が`getEditableShapes()`に無ければその吸い付きを`null`として開いた新しい線にする」はREQに書かれていない振る舞いで、ペンとも違う（ペンは`#toUsableSnap`がもう無い図形の吸い付きをそのまま返し、`planDrawnLineJoin`が`null`になって何も残らない）。跡を捨てないためにこのまま残すが、テストプレイで気づいたら相談したい。
*   **タスク1で決めたこと**：閉じた跡で輪にした後に点が3つ未満（例：A,B,Aだけ）のときは`null`にした（区切りを足せないため）。`end`のとき間引きで末尾を置き換えた結果が直前の点と同じ座標になる場合は、最後の点を除いて直前の点を終点にした（長さ0の区間を作らないため）。
*   **タスク2で決めたこと**：`resolveDrawnToolMode`の表の行を足したため、`moveDrawnTip`・`addDrawnPoint`・`removeLastDrawnPoint`・`buildFinishedDrawnLine`・`applyDrawnLinePress`も`'freehand'`を表の行として受け付けるようになる（計画どおり。フリーハンドは作成途中の線を持たず呼ばれない。表の JSDoc に書いた）。`lineEndpointHandleOf`は計画のとおり、直線の区間（種類の文字列）を`null`とし、`Line`の`toJSON()`も`null`になる。
*   **精度の欄の0.5の倍数でない値**：要件1「範囲の中ならそのまま使う」のとおり、手で打った1.3なども受ける。欄の矢印は、ブラウザの`step`の決まりで0.5の倍数へ寄る。
*   **タスク5で決めたこと**：`resolveFreehandToleranceInput`は第2引数の`previous`が正しくなければ初期値。`FreehandToleranceSettings.onChange`の通知は引数なし（`TransformInputSettings`と同じ。`main.js`は`getTolerance()`で読む）。`Number('0x10')`のように`Number()`が読める16進などの文字列も数として受ける（計画の「`Number(…)`が有限なら」のとおり）。
*   **タスク9で決めたこと・目視確認**：閾値以内で離した（moved偽）ときも`#resetSnapState()`で押下時の□を消す（`notifyFreehandTraceChange`は今までどおりmoved真のときだけ）。□の出方・`Ctrl`の効きは自動テストが無いので、テストプレイで表の行1〜17を確かめてほしい。開発資料の更新予定は追加なし（タスク14の既定の項目のとおり）。
*   **タスク11で決めたこと・目視確認**：精度の欄は、範囲外を打って`Enter`を押すと`Enter`の時点で直した値（0.5〜10の近い端）が出る。前例の欄（線の太さなど）は範囲外を受理せず戻すので、受理した値が欄を出るまで残る前例とは、受理した値の見え方が少し違う（計画の「変わらなくても描き直す」を、フォーカス中でも効かせるための`change`直後の書き戻し）。テストプレイで、`Enter`・矢印・欄を出たときの見え方、フリーハンドを選んだときだけ欄が出ること、幅（約389px）が収まることを確かめてほしい。`main.js`の`freehandToleranceSettings`・`freehandToleranceStorage`はタスク7で作ったものをそのまま使った。
*   **タスク8で決めたこと**：描き足しの結果の最後の点は、描き終えの吸い付きがないとき当てはめの最後の点（間引き後）で、跡の最後の点とわずかに違うことがある（既存の当てはめの決まり。`end`を渡したときだけ終点を跡の最後の点にする）。短い直線の跡でも閉じる指定なら閉じたパスができる（点3つ以上なら作る）ので、「閉じた形が作れなければ開いた線」は当てはめが`null`のときだけ働く。
