# RES: 作業計画・作業レポート (Phase 15-03) : 線の端と角の形
* 参照元REQ: `./_log/req/261205_1314_REQ_Phase15-03_Stroke_Cap_Join.md`

## 1. 作業目的
線の端（切り落とし・丸・四角）と角（とがった角・丸い角・面取り）を図形ごとに選べるようにする。線の設定の小パネルの「線の位置」の欄の下に「線の端」「線の角」の欄（3つずつのボタン）を足し、選んでいる図形（選んでいなければ直前に使った値）の端・角を変える。

端・角は図形の公開プロパティ`strokeCap`（`'butt'`・`'round'`・`'square'`）・`strokeJoin`（`'miter'`・`'round'`・`'bevel'`）で持ち、値はCanvasの`lineCap`・`lineJoin`と同じ文字列にする。線の位置と違い、すべての図形が値を持つ（効かない形——閉じた図形の端、円・弧・直線・曲線の角——でも値を保つ。塗りの色と同じ扱い）。図形を作り直す操作はすべて元の図形の値を受け継ぎ、新しく描く図形と作成途中の置き換えは直前に使った値（初期は切り落とし・とがった角）になる。

描き方はエディタの図形の`draw`・複合パスの描画（`core/CompoundPathRenderer.js`）・書き出したJSの`draw`（`io/CodeExporter.js`の`DRAW_SOURCE`）の3か所で命令をそろえ、一致テストで確かめる。図形の`draw`の後に`ctx`の`lineCap`・`lineJoin`を残さない。線を含む外枠（`SpriteSerializer`の`#computeBounds`）には、とがった角の先と四角の端の点を正確に入れる（点の計算は新しい`io/StrokeTipGeometry.js`に置き、使うのは`#computeBounds`だけ）。作業データ・書き出し形式の版は6のまま上げず、初期値のときはキーを書かない（今までの絵のデータがそのまま保たれる）。

## 2. アーキテクチャ設計

### 線の端・角の値が通る道筋の表（最初に決める表）
「受け継ぐ」＝元の図形（または元のデータ）の値のまま／「直前に使った値」＝`VectorModel`の`NewShapeStyle.strokeCap`・`strokeJoin`／「初期値」＝切り落とし（`'butt'`）・とがった角（`'miter'`）。3つのどれにも当てはまらない行（値を変えない・発注者が選んだ値にする・表示するだけ）は、「扱い」の欄に理由を書く。右端の欄は、線の位置（Phase 15-02）の同じ行と扱いが違うときの違いと理由（同じなら「同じ」）。

| 道筋 | ファイル・関数 | 扱い | 中身 | 線の位置の表との違い（理由） |
|---|---|---|---|---|
| 値・受理する値の決まり | `shapes/StrokeCapJoin.js`（新規）`STROKE_CAP`・`STROKE_JOIN`・`isStrokeCap`・`isStrokeJoin`・`resolveStrokeCap`・`resolveStrokeJoin` | 受け継ぐ（渡された値。受理しない値・未指定は初期値） | 全図形が値を持つ（`null`にしない） | 位置は開いた線を`null`にする。端・角は効かない形でも値を保つ（要件3の発注者の決定） |
| 端・角が効くかの判定 | `StrokeCapJoin.resolveStrokeCapJoinUse(shape)`←各図形の共通メソッド`getStrokeCapJoinUse()`（新しい契約の第21メソッド） | 表示だけ（値を変えない） | 端＝`isFillable()`が偽（開いた線）、角＝`toDrawElement()`が`polyline`・`bezierPath`で`closed`が真か頂点3つ以上（四角・パス） | 位置は「選べるか」を値の`null`に表した。端・角は値を保つので値に表せず、判定を別の口（共通メソッド）にする |
| 図形のコンストラクタ | 5クラス（最後の引数`strokeCapJoin`） | 受け継ぐ | `{strokeCap, strokeJoin}`を`resolveStrokeCap`・`resolveStrokeJoin`で決めて`this.strokeCap`・`this.strokeJoin`へ | 位置は第8・9引数の文字列。端・角はまとめた1つの引数（下の「コンストラクタの引数」） |
| 描き始めの図形 | `ShapeFactory.create` | 初期値（コンストラクタの既定）→直後に`startDraft`が直前に使った値 | 変えない | 同じ |
| 図形データ`toJSON` | 5クラス | 受け継ぐ | `strokeCapJoinEntry(this)`を`strokePosition`の後・`fillColor`の前に展開（初期値のときはキーなし） | 位置は閉じた図形だけ書く。端・角は全図形（値を保つため） |
| 図形データ`fromJSON`・検証 | 5クラス・`ShapeDataValidation` | 受け継ぐ（キーなしは初期値） | 受理しない値（`null`を含む）はエラー（その図形の読み飛ばし） | 位置は開いた線で読んでも`null`。端・角は全図形がそのまま持つ |
| 図形の`draw` | 5クラス→`StrokePosition.strokeCurrentPath` | 受け継ぐ | `lineCap`・`lineJoin`を設定して線を描き、描いた後に既定値へ戻す（内側・外側は`restore`で戻る）。直線・曲線も`strokeCurrentPath`を通す | 位置は直線・曲線の`draw`を変えなかった。端は直線・曲線に効くので通す |
| `toDrawElement` | 5クラス | 受け継ぐ | `toJSON`と同じ規則でキーを書く | 位置は閉じた要素だけ。端・角は全要素 |
| 変形`createTransformed`（移動・拡大縮小・回転・反転・位置と大きさの欄・整列・サムネイルの写し） | 5クラス | 受け継ぐ | `strokeCapJoinEntry(this)`をコンストラクタへ | 同じ |
| 平行移動`translate`・頂点の移動`setVertex` | 5クラス | 受け継ぐ | 同じインスタンス（変えない） | 同じ |
| 複製・コピーと貼り付け・取り消しとやり直し・キャンバスの切り替え | `toJSON`・`fromJSON`を通る | 受け継ぐ | 変更なし（往復で保たれる） | 同じ |
| 結合（2本）`buildJoinedPath`・`buildJoinedPathAt`→`assembleOpenPath` | `PathJoinRules` | 受け継ぐ（基準の線A＝色・太さを受け継ぐ図形の値） | `strokeCapJoinEntry(dataA)` | 位置は中央（結果が開いた線）。端・角は結果でも効くので元を受け継ぐ |
| 閉じる（開いたパス1本・弧1本）`buildClosedPath` | `PathJoinRules` | 受け継ぐ | `strokeCapJoinEntry(data)` | 位置は中央（開いた線を閉じても見た目を変えない）。端・角は元の線の値のまま（角は閉じた結果でも効く） |
| 描き足し・つながり・既存の線を閉じること（`plan*`・`extendWithPoints`→`buildExtendedPath`→`assembleOpenPath`、`planCloseWithPoints`→`buildClosedPath`） | `PathJoinRules` | 受け継ぐ（基準の線Aの値） | 上の2行を通る | 位置は中央。端・角は基準の線の値 |
| 今の曲線・弧を区間として読む`chainSourceOf`・`arcChainSourceOf` | `PathJoinRules` | 受け継ぐ（キーを写す） | `...strokeCapJoinEntry(data)`を足す（頂点の追加・分割の輪郭の元が使う） | 位置は写さない（曲線・弧は開いた線）。端・角は写さないと頂点の追加・分割で初期値に戻る |
| 作成途中の線の点を打つ・消す（`addDrawnPoint`・`removeLastDrawnPoint`→`buildDrawnDraft`・`buildLineOrPath`） | `PathJoinRules`→`VectorModel.replaceDraft` | 受け継ぐ（作成途中の線の値＝直前に使った値）→置き換えで直前に使った値 | `strokeCapJoinEntry(data)`を渡す。`replaceDraft`が直前に使った値を当て直す | 位置は渡さない（作成途中は開いた線）。端・角は作成途中の線の値（どちらにしても`replaceDraft`が当て直す） |
| 終えた線・始点に戻って閉じた線（`buildFinishedDrawnLine`→`replaceDraft`） | `PathJoinRules`→`VectorModel.replaceDraft` | 直前に使った値 | 組み立ては作成途中の線の値、`replaceDraft`が直前に使った値を当てる | 同じ（位置は選べる図形だけ、端・角は全図形に当たる） |
| 分割・区間の削除`pieceToPath` | `PathSplitRules` | 受け継ぐ | `strokeCapJoinEntry(source)` | 位置は中央（結果が開いた線）。端・角は元の値 |
| 頂点の追加`planVertexInsertion`（`outlineSourceOf`の`line`・`rect`・`curve`・`path`） | `PathVertexRules` | 受け継ぐ | `outlineSourceOf`の`line`・`rect`にキーを写し（`curve`は`chainSourceOf`、`path`は展開で写る）、組み立てに`strokeCapJoinEntry(source)` | 同じ（受け継ぐ） |
| 頂点の削除`buildRemovedPath` | `PathVertexRules` | 受け継ぐ | `strokeCapJoinEntry(source)` | 位置は開いた線になると中央。端・角は常に受け継ぐ |
| 今の曲線の点の削除`buildRemovedCurve`（→直線） | `PathVertexRules` | 受け継ぐ | `strokeCapJoinEntry(data)` | 位置は中央（直線）。端・角は直線でも効く |
| 四角からパスへの作り直し（頂点の追加・削除・分割での`outlineSourceOf`の`'rect'`） | `PathVertexRules`・`PathSplitRules` | 受け継ぐ | 上の3行のとおり | 同じ |
| 角の切り替え`planCornerToggle` | `PathCornerRules` | 受け継ぐ | `strokeCapJoinEntry(data)` | 同じ |
| 区間の種類の切り替え`buildCurvedPath`・`buildStraightenedPath` | `PathSegmentKindRules` | 受け継ぐ | `strokeCapJoinEntry(data)` | 同じ |
| 今の曲線→直線`buildLineFromCurve` | `PathSegmentKindRules` | 受け継ぐ | `strokeCapJoinEntry(data)` | 位置は中央（直線）。端・角は直線でも効く |
| 新しく描く図形`startDraft`・作成途中の置き換え`replaceDraft`・直前に使った値の変更中の作成途中の図形`updateNewShapeStyle` | `VectorModel.#assignShapeStyle` | 直前に使った値 | 全図形へ代入する | 位置は選べる図形（値が文字列）だけに代入。端・角は全図形が持つので全図形 |
| 複合パスのスタイル | `CompoundPathRules`（`style.strokeCap`・`strokeJoin`） | 一番下の図形の値 | `listCompoundPaths`の`style`に足す | 同じ |
| 複合パスの描画 | `CompoundPathRenderer.drawCompoundPath` | 一番下の図形の値 | 下の「描き方」の並び | 同じ |
| 作業データの変換 | `DocumentSerializer` | 受け継ぐ（キーなしは初期値） | 図形の要素は`toJSON()`のまま。版6のまま、`MIGRATIONS`は変えない | 位置は版を5→6に上げ、移行で除いた。端・角は版6の中身に加える（版6はエンジンへまだ伝えていない。要件4の発注者の決定） |
| 書き出しの描画要素 | `SpriteSerializer` | 受け継ぐ／`compoundPath`は一番下の図形の値 | 全要素に`strokeCap`・`strokeJoin`（初期値のときはキーなし）。`compoundPath`の`outlines`からは除き、要素に複合パスのスタイルの値を書く | 位置は閉じた要素と`compoundPath`だけ |
| 書き出しの`bounds`（線を含む外枠）・ステータスバーの大きさ・整列と分布 | `SpriteSerializer.#computeBounds`＋`io/StrokeTipGeometry.js`（新規） | 受け継ぐ（要素の値で求める） | とがった角の先・四角の端の点を外枠に入れる（下の「線を含む外枠」） | 位置は広げ幅だけを変えた |
| 書き出したJSの`draw` | `CodeExporter.DRAW_SOURCE`の`strokeOutline` | 受け継ぐ（要素ごとに設定。受理しない値・キーなしは初期値） | 下の「描き方」の並び | 同じ（要素の値で描き分ける） |
| 描画要素からの組み立て | `DrawElementReader`（`readStyle`・`toCompoundPathShapeData`） | 受け継ぐ（受理しない値・キーなしは初期値）／`compoundPath`は全輪郭へ要素の値 | 初期値でないときだけ図形データへ写す | 位置は開いた要素では図形が`null`にする。端・角は全図形がそのまま持つ |
| 直前に使った値 | `VectorModel`（持ち主）・`ShapeStyleEditor`（更新はここだけ） | 直前に使った値（値の持ち主。初期は切り落とし・とがった角） | 保存しない | 位置の初期は内側。端・角の初期は今の見た目と同じ値 |
| オプションバーでの変更`setStrokeCap`・`setStrokeJoin` | `ShapeStyleEditor` | 選んだ値にする（直前に使った値も同じ値にする） | 欄が押せるとき（端：反映先に開いた線がある／角：角のある図形がある）、反映先すべてへ1件の取り消しで。選んでいなければ直前に使った値だけ | 位置は選べる図形だけへ当てる。端・角は効かない図形にも値を保つため全部へ当てる（要件1） |
| スポイト | `StylePanelRules.sampleStyleFromShape`・`StyleEyedropper`・`ShapeStyleEditor.applyStyle` | 手本の値にする（直前に使った値も） | 手本の種類によらず取り込み、反映先すべてと直前に使った値へ。複合パスは`compound.style`の値 | 位置は閉じた手本だけ取り込み、選べる図形だけへ当てる |
| `D`（線を黒・塗りを白） | `RESET_COLORS_STYLE` | 変えない（要件6） | キーを持たない（今のまま） | 同じ |
| オプションバーの小パネルの表示 | `StylePanelRules.buildStylePanelView`→`palette/StrokeSettingsPanel` | 表示だけ（値を変えない） | `strokeOptions.cap`・`strokeOptions.join`＝`{value, disabled}` | 判定の読み方が違う（位置は値が文字列か、端・角は`getStrokeCapJoinUse()`） |
| サムネイル | `ThumbnailRenderer`（`createTransformed`の写しの`draw`） | 受け継ぐ | 変えない | 同じ |
| 当たり判定・ホバー・アウトライン・線を含まない外枠・PNG出力の範囲 | 各図形・`computeShapesGeometryBounds` | 変えない（要件5） | 輪郭（中心線）で働く | 同じ |

### データでの持ち方（要件4。`DocumentSerializer`・`SpriteSerializer`のJSDocに書く）
*   キーの名前は`strokeCap`・`strokeJoin`。値は`strokeCap`が`'round'`・`'square'`、`strokeJoin`が`'round'`・`'bevel'`のときだけ書き、初期値（`'butt'`・`'miter'`）はキーを書かない（今までの絵のデータ・テストの期待値がそのまま）。読むときキーが無ければ初期値。
*   作業データ（図形の要素）：`{ type, id, points, …, strokeColor, strokeWidth, (strokePosition), (strokeCap), (strokeJoin), fillColor, name, visible, locked }`。全図形が持つ。`fromJSON`は`'butt'`・`'miter'`も受け、受理しない値（`null`を含む）はその図形をエラー（読み飛ばし）にする。
*   描画要素：共通のキーの並びを`kind, …, strokeColor, strokeWidth, (strokePosition), (strokeCap), (strokeJoin), fillColor`にする（`fillColor`は最後のまま。`quadratic`は`strokePosition`を持たない）。全`kind`の要素と`compoundPath`が持つ。読む側（外枠・書き出したJSの`draw`・`DrawElementReader`）は受理しない値・キーなしを初期値として扱う（`resolveElementStrokeCap`・`resolveElementStrokeJoin`。書き出したJSの`draw`は同じ読み方を文字列で持つ）。
*   版：作業データ6のまま（`MIGRATIONS`は変えない。版5以前の作業データには端・角のキーが無く、初期値で開く）、書き出し形式6のまま（`checkFormat`は今のまま1〜6）。Phase 15-02の時点の版6のデータ（端・角のキーなし）も初期値で開く。

### 図形のコンストラクタの引数（足し方と呼び出しの一覧）
*   **足し方**：各図形クラスのコンストラクタの最後に、引数を1つだけ足す：`strokeCapJoin = {}`（`{ strokeCap?: *, strokeJoin?: * }`。読むのはこの2つのキーだけで、オブジェクトを保持しない）。`Rect`は第9引数、`Ellipse`は第10引数、`Path`は第9引数、`Line`・`Curve`は第8引数。コンストラクタは`resolveStrokeCap(strokeCapJoin.strokeCap)`・`resolveStrokeJoin(strokeCapJoin.strokeJoin)`で決める。
*   **理由**：位置の引数を2つ足すと`Path`は10個になり、線の位置を渡さない呼び出し（結合・分割など）で`undefined`が2つ並ぶ。まとめた1つにすれば、呼び出し側は`strokeCapJoinEntry(元)`を最後に1つ足すだけで、2つの片方だけを渡し忘れることが無い。線の位置の引数（文字列）はPhase 15-02の形のまま変えない（範囲の外の作り直しをしない）。
*   **呼び出し側の約束**：作り直しの呼び出しはすべて、最後の引数に`strokeCapJoinEntry(<元の図形・図形データ・輪郭の元>)`を渡す（`StrokeCapJoin.js`の先頭のJSDocに書く）。`grep "new \(Path\|Rect\|Ellipse\|Line\|Curve\)(" js/shapes/`の全件が対象（`ShapeFactory.create`だけは渡さない＝初期値。直後に`startDraft`が直前に使った値を当てる）。
*   **呼び出しの一覧**（漏れると値が初期値に戻る。各タスクの受け継ぎのテストで1件ずつ確かめる）：

| 箇所 | 今の呼び出し | 足すもの | タスク |
|---|---|---|---|
| `Rect.fromJSON`・`Rect.createTransformed` | `new Rect(…, strokePosition)` | 第9引数`strokeCapJoinEntry(style)`／`strokeCapJoinEntry(this)` | 2 |
| `Ellipse.fromJSON`・`Ellipse.createTransformed` | `new Ellipse(…, strokePosition)` | 第10引数（同上） | 3 |
| `Path.fromJSON`・`Path.createTransformed` | `new Path(…, corners, strokePosition)` | 第9引数（同上） | 4 |
| `Line.fromJSON`・`Line.createTransformed` | `new Line(…, fillColor)` | 第8引数（同上） | 5 |
| `Curve.fromJSON`・`Curve.createTransformed` | `new Curve(…, fillColor)` | 第8引数（同上） | 5 |
| `PathCornerRules.planCornerToggle` | `new Path(…, newCorners, data.strokePosition)` | 第9引数`strokeCapJoinEntry(data)` | 9 |
| `PathSegmentKindRules.buildCurvedPath`（`make`）・`buildStraightenedPath` | `new Path(…, data.strokePosition)` | 第9引数`strokeCapJoinEntry(data)` | 9 |
| `PathSegmentKindRules.buildLineFromCurve` | `new Line(…, data.fillColor)` | 第8引数`strokeCapJoinEntry(data)` | 9 |
| `PathVertexRules.planVertexInsertion` | `new Path(…, corners, source.strokePosition)` | 第9引数`strokeCapJoinEntry(source)` | 7 |
| `PathVertexRules.buildRemovedPath`（`build`） | `new Path(…, source.strokePosition)` | 第9引数`strokeCapJoinEntry(source)` | 7 |
| `PathVertexRules.buildRemovedCurve` | `new Line(…, data.fillColor)` | 第8引数`strokeCapJoinEntry(data)` | 7 |
| `PathVertexRules.outlineSourceOf`の`'line'`・`'rect'` | スタイル3つ（と`strokePosition`）を写す | `...strokeCapJoinEntry(data)`（`'curve'`は`chainSourceOf`、`'path'`は`...data`で写る） | 7 |
| `PathJoinRules.chainSourceOf`（`'curve'`）・`arcChainSourceOf` | スタイル3つを写す | `...strokeCapJoinEntry(data)` | 6 |
| `PathJoinRules.buildClosedPath` | `new Path(points, true, …, kinds, corners)` | 第8引数`undefined`（線の位置は渡さない）・第9引数`strokeCapJoinEntry(data)` | 6 |
| `PathJoinRules.assembleOpenPath` | `new Path(points, false, …, kinds, corners)` | 第8引数`undefined`・第9引数`strokeCapJoinEntry(dataA)` | 6 |
| `PathJoinRules.buildLineOrPath` | `new Line(…)`／`new Path(points, closed, …, segmentKind)` | `Line`は第8引数、`Path`は第7・第8引数`undefined`・第9引数に`strokeCapJoinEntry(data)` | 6 |
| `PathJoinRules.buildDrawnDraft` | `new Path(points, false, …, segmentKind)` | 第7・第8引数`undefined`・第9引数`strokeCapJoinEntry(data)` | 6 |
| `PathSplitRules.pieceToPath` | `new Path(…, segments, corners)` | 第8引数`undefined`・第9引数`strokeCapJoinEntry(source)` | 8 |
| `ShapeFactory.create`（5種類） | 変えない | なし（初期値。`startDraft`が直前に使った値を当てる） | — |

### 「端が効くか」「角が効くか」の置き場（自己監査の項目）
*   決めるのは`shapes/StrokeCapJoin.js`の`resolveStrokeCapJoinUse(shape)`だけ。端＝`shape.isFillable() !== true`（開いた線）。角＝`shape.toDrawElement()`の`kind`が`'polyline'`・`'bezierPath'`で、`closed === true`か`points.length >= 3`（区間と区間のつなぎ目がある＝四角・頂点3つ以上または閉じたパス）。図形の種別名では分岐しない（図形種別を足しても、`isFillable()`と`toDrawElement()`だけで決まる）。
*   `shapes/`の外へは、図形の共通メソッド`getStrokeCapJoinUse()`（契約の第21メソッド。5クラスとも本体は`return resolveStrokeCapJoinUse(this);`の1行）で出す。`edit/`は`shapes/`をimportできないため。`edit/`で読むのは`StylePanelRules`の`selectStrokeCapShapes`・`selectStrokeJoinShapes`の2つだけ（`ShapeStyleEditor`はこれを使う）。`core/`は判定を使わない（`VectorModel`は端・角を全図形へ代入する）。
*   線を含む外枠（`io/StrokeTipGeometry.js`）は「効く図形か」を判定せず、描画要素の形から、Canvasが端を付ける所（開いたサブパスの両端）・角を付ける所（区間と区間のつなぎ目）を点ごとに数える（幾何の計算）。上の判定と同じ規則（端＝閉じていないサブパス、角＝`polyline`・`bezierPath`のつなぎ目）なので、両方のJSDocに互いを参照して書き、`test/io/SpriteSerializer.strokeTips.test.js`の「効く判定と外枠の一致」のテスト（図形ごとに、`getStrokeCapJoinUse()`が真のときだけ`square`・`miter`で外枠が広がる）で一致を確かめる。

### 受理する値の一覧の置き場（自己監査の項目）
*   正本は`shapes/StrokeCapJoin.js`の`STROKE_CAP`・`STROKE_JOIN`（と非公開の値の一覧）。
*   `shapes/`をimportできないため別に持つもの（どれも正本に合わせる側。JSDocに「`shapes/StrokeCapJoin.js`の値に合わせる」と書く）：`io/SpriteSerializer.js`の`resolveElementStrokeCap`・`resolveElementStrokeJoin`（描画要素の読み方。`DrawElementReader`と外枠が使う）、`io/CodeExporter.js`の`DRAW_SOURCE`の`strokeOutline`（書き出したJSは何もimportできない）、`edit/StylePanelRules.js`の非公開の値の一覧と`isStrokeCap`・`isStrokeJoin`。
*   一致は`test/shapes/StrokeCapJoin.agreement.test.js`（タスク19で新規）で確かめる：正本の各値を3か所が受理し同じ値で描き・読むこと、受理しない値を3か所とも初期値（`edit/`は不受理）にすること。
*   `core/CompoundPathRenderer.js`は値の一覧を持たず、`style`の値（一番下の図形の値＝コンストラクタが受理した値）をそのまま当てる。`core/VectorModel.js`は値を検証しない（今の約束。値を検証するのは`ShapeStyleEditor`が使う`StylePanelRules`）。

### 描き方（要件2。3か所でそろえる）
図形1つ（`shapes/StrokePosition.js`の`strokeCurrentPath(ctx, strokeColor, strokeWidth, strokePosition, strokeCap, strokeJoin, retrace)`。引数の並びを変え、端・角を`retrace`の前に足す）：
*   中央：`lineCap = 端` → `lineJoin = 角` → `strokeStyle` → `lineWidth`＝太さ → `stroke()` → `lineCap = 'butt'` → `lineJoin = 'miter'`。
*   内側：`save()` → `clip()` → `lineCap = 端` → `lineJoin = 角` → `strokeStyle` → `lineWidth`＝太さ×2 → `stroke()` → `restore()`。
*   外側：`save()` → `rect(-E, -E, E*2, E*2)` → `clip('evenodd')` → `beginPath()` → `retrace()` → `lineCap = 端` → `lineJoin = 角` → `strokeStyle` → `lineWidth`＝太さ×2 → `stroke()` → `restore()`。
*   中央の後に`'butt'`・`'miter'`へ戻すのは、エディタのほかの描画（ハンドル・ホバーの強調・選択の枠・アウトラインなど）がどれも`lineCap`・`lineJoin`を設定せず、Canvasの既定値（`butt`・`miter`）を前提にしているため（計画時に`js/`・`index.html`に`lineCap`・`lineJoin`・`miterLimit`の代入が`DRAW_SOURCE`の先頭の3行しか無いことを確かめた）。内側・外側は`restore`で戻る。`save`・`restore`で中央も囲まないのは、偽のctxに`save`を持たない既存のテスト（直線・曲線などの`draw`のテスト）を壊さないため・命令を増やさないため。
*   `miterLimit`は設定しない（エディタの`ctx`は既定の10のまま。`DRAW_SOURCE`は先頭で10を設定する今のまま）。
*   直線・曲線の`draw`も線の部分を`strokeCurrentPath(ctx, …, this.strokePosition（null）, this.strokeCap, this.strokeJoin, () => this.appendOutline(ctx))`にする（中央の命令が今の`strokeStyle`→`lineWidth`→`stroke`に端・角の設定と戻しを足したものになる）。

複合パス（`CompoundPathRenderer.drawCompoundPath`）：上と同じ並びで、端・角は`style.strokeCap`・`style.strokeJoin`（内側の`clip`が`'evenodd'`、外側の組み立て直しは中の図形の`appendOutline`をもう一度。今のまま）。

書き出したJSの`draw`（`DRAW_SOURCE`の`strokeOutline`）：太さを求めた後に`const cap = element.strokeCap === 'round' || element.strokeCap === 'square' ? element.strokeCap : 'butt';`・`const join = element.strokeJoin === 'round' || element.strokeJoin === 'bevel' ? element.strokeJoin : 'miter';`を求め、上と同じ並びで`ctx.lineCap = cap`・`ctx.lineJoin = join`を設定し、中央の後に`'butt'`・`'miter'`へ戻す。要素ごとに設定するので、ゲーム側の`ctx`の値に左右されない（`draw`の先頭の設定は今のまま）。

内側では出っ張った角の外側が`clip`で切れるので角の違いは見えず、外側では出っ張った角の形が見える（描き方どおり。要件2）。

### 線を含む外枠（要件5。`SpriteSerializer.#computeBounds`の1か所のまま）
*   `#computeBounds`は今のとおり要素ごとに形の範囲を`strokeOutset`（内側0・中央は太さの半分・外側は太さの全部）だけ広げ、続けて、線を描く要素（`strokeColor`が文字列）で`strokeOutset`が0より大きいとき、`listStrokeTipPoints(element, strokeOutset(element), resolveElementStrokeCap(element.strokeCap), resolveElementStrokeJoin(element.strokeJoin))`の点を外枠に入れる。`includeStroke`が偽（線を含まない外枠）では呼ばない（変えない）。
*   新規`js/io/StrokeTipGeometry.js`の`listStrokeTipPoints(element, halfWidth, strokeCap, strokeJoin)`（`io/`の中。使うのは`SpriteSerializer`の`#computeBounds`だけ、と先頭とJSDocに書く）：
    *   描画要素をサブパスの並びにし（`polyline`・`bezierPath`・`quadratic`・`ellipse`は1つ、`compoundPath`は輪郭ごとに1つ）、サブパスを区間（始点・終点・始点での向き・終点での向き）の並びにする。`polyline`は頂点の間の直線（閉じていれば終点→始点の直線も）、`bezierPath`は`segments`のとおり（`cubic`は3次ベジェ）、`quadratic`は2次ベジェ1つ、`ellipse`は弧1つ（向きは`ctx.ellipse`の媒介変数の微分。閉じていれば弧の終点→始点の直線も）。形の項目が足りない要素・輪郭（書き出したJSの`draw`の`canTrace`が偽になるもの）は点を出さない。
    *   向き：直線は`終点 − 始点`。3次ベジェの始点は`制御点1 − 始点`→`制御点2 − 始点`→`終点 − 始点`の最初の0でないもの、終点は`終点 − 制御点2`→`終点 − 制御点1`→`終点 − 始点`。2次ベジェは始点`制御点 − 始点`→`終点 − 始点`、終点`終点 − 制御点`→`終点 − 始点`。弧は始点・終点の角度での微分（`R(rotation)·(−rx sin t, ry cos t)`）。どれも長さがちょうど0なら決まらない。
    *   長さ0の区間（始点での向きが決まらない区間。点がすべて同じ）はサブパスから除き、残った区間で次を求める。残りが0なら点を出さない（長さ0の線の四角の端は、今の広げ方（太さの半分ずつ四方）の範囲に収まる軸に沿った四角として扱う。5章）。
    *   とがった角（`strokeJoin`が`'miter'`のとき）：残った区間の隣どうし（閉じたサブパスは最後→最初も）のつなぎ目ごとに、前の区間の終点での向き`d1`・次の区間の始点での向き`d2`（単位ベクトル）から`sinHalf = sqrt((1 + d1·d2) / 2)`（内側の角度の半分の正弦）を求める。`1 / sinHalf`が`MITER_LIMIT`（10）より大きい（`sinHalf < 1 / 10`）なら面取りになり点を出さない。`|d1 − d2|`がほぼ0（まっすぐ続く）も出さない。それ以外は、つなぎ目の点`P`から`d1 − d2`の向き（外側）へ`halfWidth / sinHalf`だけ進んだ点を出す。
    *   四角の端（`strokeCap`が`'square'`のとき）：閉じていないサブパスの最初の区間の始点（外向き＝始点での向きの逆）と最後の区間の終点（外向き＝終点での向き）で、外向きの単位ベクトル`t`と法線`n`から`P + halfWidth·t ± halfWidth·n`の2点を出す。
    *   丸い端・丸い角・面取り・切り落としは点を出さない（今の広げ方に収まる）。`halfWidth`が0以下なら何も出さない（内側の線は`#computeBounds`が呼ばない）。
    *   `MITER_LIMIT = 10`は非公開の定数（JSDoc：書き出したJSの`draw`の`ctx.miterLimit = 10`（`DRAW_SOURCE`）とエディタの`ctx`の既定値（10。エディタは設定しない）に合わせる。Canvasの規則は「とがった先までの長さ÷太さの半分」が`miterLimit`を超えたら面取り）。
*   外側の線の、へこんだ角のとがった先は`clip`で切れて見えないが、外枠には入れる（保守的な値。5章）。
*   外枠の計算以外からは呼ばない（`SpriteSerializer`の`SHAPE_RANGE_BY_KIND`のJSDocの「描画要素の`kind`を足す手順」に`StrokeTipGeometry`の区間の読み方を足す）。

### 要件1: 線の設定の小パネル
*   **欄を足す（`index.html`の今の手順どおり。`palette/StrokeSettingsPanel.js`のコードは変えない）**：小パネルの「線の位置」の欄の後に、`data-stroke-option="cap"`（見出し「線の端」。`data-value`＝`butt`・`round`・`square`、`title`＝「切り落とし」「丸」「四角」、仮のアイコン`切`・`丸`・`四`）と`data-stroke-option="join"`（見出し「線の角」。`data-value`＝`miter`・`round`・`bevel`、`title`＝「とがった角」「丸い角」「面取り」、仮のアイコン`尖`・`丸`・`面`）の欄を、「線の位置」の欄と同じ形（`stroke-settings-section`・`stroke-settings-heading`・`stroke-settings-buttons`・`button type="button" class="tool-btn icon-btn" … aria-pressed="false"`）で足す。小パネルは縦に並ぶので幅は今のまま（1280px幅でオプションバーは1行のまま、小パネルは画面の中に収まる）。
*   **押せる/押し込みの判定**は`StylePanelRules.buildStylePanelView`が`strokeOptions.cap`・`strokeOptions.join`＝`{value, disabled}`で返す：選んでいない→`{value: 直前に使った値（受理できなければnull）, disabled: false}`／反映先に効く図形（端＝`selectStrokeCapShapes`・角＝`selectStrokeJoinShapes`）がある→その図形の値がそろっていればその値・そろっていなければ`null`、`disabled: false`／効く図形が1つも無い→`{value: null, disabled: true}`。反映先は`ShapeStyleEditor`の`#styleTargets().shapes`（ロック・非表示を除き、複合パスの中の図形は一番下の図形へ読み替えたもの。色・線の位置と同じ）。
*   **配線（`main.js`の7.7.）**：`onOptionSelect`に`cap: (value) => shapeStyleEditor.setStrokeCap(value)`・`join: (value) => shapeStyleEditor.setStrokeJoin(value)`の2行を足す。表示の同期（`syncOptionBarStyleGroup`の`strokeSettingsPanel.render(view.strokeOptions)`）は今のまま。
*   **`isOpen()`を消す**：`StrokeSettingsPanel`の`isOpen()`メソッドと、コンストラクタのJSDocの「`isOpen()`・`close()`は`false`」を「`close()`は`false`」に直す（どこからも呼ばれていないことを計画時に確かめた）。
*   開閉・`Esc`・外の押下の扱いは変えない。

### 要件2: 描き方
*   上の「描き方」のとおり。描き方の決まり（端・角を設定する位置、`save`・`restore`との関係、中央の後の戻し）は`StrokePosition.strokeCurrentPath`のJSDocを正本にし、`drawCompoundPath`・`DRAW_SOURCE`のJSDocには「`strokeCurrentPath`とそろえる」と並びを書く。
*   サムネイル（`createTransformed`の写しの`draw`）・PNG出力（書き出したJSの`draw`）・開き直し（`source`があれば`toJSON`の往復、無ければ`DrawElementReader`）は、上の表のとおり同じに見える。

### 要件3: 端・角を持つ図形と、作り直しでの扱い
*   上の「道筋の表」と「コンストラクタの引数」のとおり。作り直しはすべて受け継ぐ。この決まりを`StrokeCapJoin.js`の先頭のJSDocに書き、各規則の関数のJSDocにもその関数での扱いを1行書く。

### 要件4: 今までの絵とデータの持ち方
*   上の「データでの持ち方」のとおり。`MIGRATIONS`は変えない。

### 要件5: 外枠・当たり判定
*   上の「線を含む外枠」のとおり。線を含まない外枠・当たり判定・ホバー・アウトラインは変えない。斜めのとがった角がある今までの絵は、線を含む外枠が少し大きくなる（見た目は変えない）。

### 要件6: スポイトとスタイルの反映
*   `ShapeStyleEditor.setStrokeCap(cap)`・`setStrokeJoin(join)`：冒頭で`#finishColorEdit()`。受理しない値なら`false`。反映先（`#styleTargets().shapes`）があれば、効く図形（`selectStrokeCapShapes`／`selectStrokeJoinShapes`）が0なら`false`（何も変えない＝押せない欄）、あれば反映先すべてへ`#recordEdit`で1件。続けて`updateNewShapeStyle({ strokeCap: cap })`（角は`strokeJoin`）して`true`。2つは非公開の共通の処理にまとめてよい。
*   `applyStyle(style)`：`isStrokeCap(style.strokeCap)`・`isStrokeJoin(style.strokeJoin)`のときだけ、反映先すべてと直前に使った値へ当てる（色・太さ・線の位置とまとめて1件）。どの項目も無ければ`false`。
*   `sampleStyleFromShape`：手本の`strokeCap`・`strokeJoin`を常に入れる。`StyleEyedropper`はコードを変えない（複合パスは`{ ...compound.style }`で端・角も入る）。
*   `D`は`RESET_COLORS_STYLE`に端・角が無いので変えない。

### 要件7: 今までどおり
*   ON/OFF・色の欄・太さ・線の位置の欄・スポイト・取り消し／やり直し・まとまりの出す・隠すの経路は変えない。`createTransformed`は線の太さを変えない（今のまま）。

### 要件8: 自動テスト
*   各タスクの4章に書く。DOMの部品・配線（`StrokeSettingsPanel`・`main.js`）と見た目にはテストを置かない。

### タスクの分け方（各タスクの終わりで`node --test`が全件合格し、画面が起動時にエラーにならない）
*   タスク1：端・角の共通の関数（新規ファイル。どこからも使わない）。
*   タスク2〜5：図形クラスが値を持ち、データへ出し入れし、効く判定の共通メソッドを持つ（`draw`はまだ変えない。既定は初期値なので、アプリの中で初期値でない図形はまだ生まれない）。クラスごとに分ける。`ShapeDataValidation`がタスク2で戻り値に端・角を足しても、まだ直していないクラスは読まないだけなので、各タスクの終わりで`node --test`は全件合格する。描画要素にキーが加わっても、書き出したJSの`draw`は未知のキーとして無視するので一致テストは落ちない（初期値ではキーが無い）。
*   タスク6〜9：図形を作り直す規則（タスク2〜5の後）。ファイルごとに分ける。順は実コードのimportで決める：タスク6`PathJoinRules`（`chainSourceOf`を含む）→タスク7`PathVertexRules`（`js/shapes/PathVertexRules.js:16`で`PathJoinRules`の`chainSourceOf`を使う。今の曲線の頂点の追加は`chainSourceOf`が写したキーで受け継ぐ）→タスク8`PathSplitRules`（`js/shapes/PathSplitRules.js:6`で`PathVertexRules`の`outlineSourceOf`を使う。四角・今の曲線の分割は`outlineSourceOf`が写したキーで受け継ぐ）→タスク9`PathCornerRules`・`PathSegmentKindRules`（受け継ぎでほかの規則に頼らない）。各タスクは受け継ぎを足すだけで、まだ受け継がない規則のテストは初期値の図形のまま（初期値では`strokeCapJoinEntry`が`{}`を返し結果が今と同じ）なので、各タスクの終わりで`node --test`は全件合格する。
*   タスク10：作業データのJSDocと往復のテスト。
*   タスク11〜13：書き出しの側（複合パスのスタイル→描画要素のキー→描画要素からの組み立て）。
*   タスク14：描き方を3か所で同時にそろえる（図形の`draw`だけ先に変えると、`lineCap`・`lineJoin`を記録する`test/io/CodeExporter.test.js`の一致テストが落ちるため、`strokeCurrentPath`・5クラスの`draw`・`drawCompoundPath`・`DRAW_SOURCE`を同じタスクで変える。複合パスのスタイル（タスク11）と描画要素のキー（タスク12）が先に要る）。
*   タスク15：線を含む外枠（とがった先・四角の端）。今までの絵の外枠が変わるため、落ちるテストの期待値をここで直す。
*   タスク16：直前に使った値（初期値は今と同じなので、新しく描く図形の見た目・データは変わらない）。
*   タスク17〜19：スタイルの反映・スポイト・表示内容と、値の一覧の一致テスト（`getPanelView`に`strokeOptions.cap`・`join`が加わるが、まだ画面に欄が無い。`StrokeSettingsPanel.render`は小パネルにある欄の名前だけを読むので、起動時にエラーにならない）。3つに分ける：
    *   タスク17：`StylePanelRules`（値の受理・効く図形の選び出し・欄の表示内容・`sampleStyleFromShape`）とそのテスト（タスク2〜5の`getStrokeCapJoinUse`・タスク16の直前に使った値の後）。`sampleStyleFromShape`が`strokeCap`・`strokeJoin`を返しても、`ShapeStyleEditor.applyStyle`はタスク18までそのキーを読まず無視するので、スポイトは今のまま働き壊れない。
    *   タスク18：`ShapeStyleEditor`（`setStrokeCap`・`setStrokeJoin`・`applyStyle`）・`StyleEyedropper`（JSDoc）とそのテスト・複合パスのテスト（タスク17の`isStrokeCap`・`selectStrokeCapShapes`などをimportするので、タスク17の後）。
    *   タスク19：値の一覧の一致テスト`StrokeCapJoin.agreement.test.js`と`StrokeCapJoin.js`のコメント（3か所の別の定義がそろった後：タスク12の`resolveElementStrokeCap`・`resolveElementStrokeJoin`、タスク14の`DRAW_SOURCE`の`strokeOutline`、タスク17の`StylePanelRules.isStrokeCap`・`isStrokeJoin`）。
*   タスク20：画面（`index.html`の欄・`main.js`の`onOptionSelect`・`isOpen()`を消す。欄と`onOptionSelect`の関数を同じタスクで足す。片方だけだと`StrokeSettingsPanel`が欄の名前の関数が無いとして配線しないため。タスク18の`setStrokeCap`・`setStrokeJoin`の後）。
*   タスク21：開発資料の反映。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/shapes/` - 端・角の共通の関数（`StrokeCapJoin`。新規）、`StrokePosition`（`strokeCurrentPath`）、図形クラス5つ、`ShapeDataValidation`、図形を作り直す規則（`PathCornerRules`・`PathSegmentKindRules`・`PathVertexRules`・`PathJoinRules`・`PathSplitRules`）
    *   `./js/core/` - `VectorModel`（直前に使った値）、`CompoundPathRules`（複合パスのスタイル）、`CompoundPathRenderer`（複合パスの描画）、`ShapeFactory`（追加手順のコメント）
    *   `./js/io/` - `DocumentSerializer`（JSDoc）、`SpriteSerializer`（描画要素・外枠）、`StrokeTipGeometry`（新規。とがった先・四角の端の点）、`CodeExporter`（`DRAW_SOURCE`）、`DrawElementReader`
    *   `./js/edit/` - `StylePanelRules`・`ShapeStyleEditor`・`StyleEyedropper`（JSDoc）
    *   `./js/palette/` - `StrokeSettingsPanel`（`isOpen()`を消す）
    *   `./js/main.js`・`./index.html`
    *   `./test/shapes/`・`./test/core/`・`./test/io/`・`./test/edit/`
*   **関連する論理クラス**: `StrokeCapJoin`（新規。関数群）、`StrokePosition`（関数群）、`Rect`・`Ellipse`・`Path`・`Line`・`Curve`、`ShapeDataValidation`（関数群）、`PathCornerRules`・`PathSegmentKindRules`・`PathVertexRules`・`PathJoinRules`・`PathSplitRules`（関数群）、`VectorModel`、`CompoundPathRules`（関数群）、`CompoundPathRenderer`（関数）、`ShapeFactory`、`DocumentSerializer`・`SpriteSerializer`・`StrokeTipGeometry`（新規。関数）・`CodeExporter`・`DrawElementReader`、`StylePanelRules`（関数群）・`ShapeStyleEditor`・`StyleEyedropper`、`StrokeSettingsPanel`、`HistoryManager`（`beginEdit`・`commitEdit`を注入で使うだけ）

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `shapes/`：図形種別ごとのデータ保持・描画・当たり判定・図形データとの相互変換。図形クラス（種別ごとに1ファイル）／図形クラスなどが使う共通の関数（`ShapeGeometry`・`ShapeDataValidation`・`StrokePosition`。本計画で`StrokeCapJoin`が加わる）／図形をまたぐ規則（`shapes/`の外から使う）の3種類。図形クラスが扱う座標はすべてワールド座標。基底クラスは無く、共通部分は関数の切り出しで共有する。import表`js/shapes/ -> js/shapes/`。規則のファイルが図形クラス・ほかの規則のファイルを import する。
    *   `core/`：横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・小さな部品。import表`js/core/ -> js/core/`、`js/core/ -> js/shapes/`は`ShapeFactory`（と`RotationRules`→`ShapeGeometry`）だけ。`CanvasManager`が`CompoundPathRenderer`を import する向きがある。逆向き（規則が状態を持つクラスを import する）は無い。
    *   `io/`：作業データ形式の変換・スプライト（書き出し形式）の組み立て・書き出したJSのPNG用の描き出し・ファイルの判別と読み書き。import表`js/io/ -> js/io/ js/core/`。
    *   `edit/`：io/・core/ の機能を組み合わせて図形一式を扱う手順。DOM・図形種別の分岐・図形固有のプロパティ名（例外は`StylePanelRules`・`ShapeStyleEditor`。共通プロパティのスタイル4つ（線の色・太さ・線の位置・塗りの色）を読む。本計画で6つ（線の端・線の角を加える）になる。共通メソッド`getStrokeCapJoinUse`を読むことは、この括弧（図形固有のプロパティ名の例外）には当たらない）・図形のid形式・操作モードを知らない。状態を持つ依存は注入。import表`js/edit/ -> js/edit/`、`js/edit/ -> js/core/`は列挙のファイルだけ（`ShapeStyleEditor`・`StyleEyedropper`を含み、`StylePanelRules`は含まない）。`edit/`内のimportは手順がその規則をimportする形と`StylePanelRules`→`ColorRules`の形だけ。
    *   `palette/`：自己完結するUI部品（DOM操作専任）。受け取るのは注入された値とコールバックのみ。import表`js/palette/ -> なし`。
    *   `main.js`：`js/edit/ js/io/ js/core/ js/palette/ js/wiring/`をimportしてよい。
    *   **import表は変えない**：本計画の新しいimportは`shapes/`内（図形クラス・`ShapeDataValidation`・`StrokePosition`・図形を作り直す規則→`StrokeCapJoin`）、`io/`内（`SpriteSerializer`→`StrokeTipGeometry`）だけで、すべて表に収まる。
*   **責務の持ち主（同 2章）**：
    *   作業データの形式とその版 → `js/io/DocumentSerializer.js`だけ。スプライトデータ形式の識別子とその版 → `js/io/SpriteSerializer.js`だけ。
    *   履歴の積み方 → `js/core/HistoryManager.js`の`beginEdit`・`commitEdit`だけ（`ShapeStyleEditor.#recordEdit`が挟む）。
    *   再描画・UI同期のきっかけ → `js/main.js`の`renderCurrentState`と各`sync*`関数（本計画は新しい同期経路を足さない）。
    *   線の位置を選べるか（閉じた図形か）を図形の線の位置の値（選べない形は`null`）に表すこと → `js/shapes/StrokePosition.js`の`resolveStrokePosition`だけ（変えない）。
    *   オプションバーのまとまりの出す・隠す → `js/core/OptionBarGroupRules.js`の`resolveOptionBarGroupVisibility`だけ（変えない）。
    *   画面の配置の値 → `index.html`の`:root`・`body`、画面の配色 → `index.html`の配色の定義だけ（本計画はCSSを足さない）。
*   **関連ファイルの先頭の責務定義（今）**：
    *   `shapes/Rect.js`ほか図形クラス：その図形のデータ保持・Canvasへの描画・当たり判定・図形データとの相互変換・描画要素への変換・変形を当てた新しい図形の生成。
    *   `shapes/StrokePosition.js`：線の位置の値と、図形が線の位置を選べるかによる値の決め方、図形データ・描画要素での持ち方、線の位置に従って今のパスに線を描く命令を、図形クラスが共通に使う状態を持たない関数と定数として提供する（本計画で「線の位置と線の端・角に従って今のパスに線を描く命令」に直す）。
    *   `shapes/ShapeDataValidation.js`：図形クラスの`fromJSON`が共通に使う、図形データの共通項目の検証と、キーが無い項目の既定値の解決（線の色・太さ・塗りの色・線の位置。本計画で線の端・角を加える）。
    *   `shapes/PathJoinRules.js`・`PathSplitRules.js`・`PathVertexRules.js`・`PathCornerRules.js`・`PathSegmentKindRules.js`：結合・分割・頂点の追加と削除・角・区間の種類の切り替えの規則（状態を持たない関数）。
    *   `core/VectorModel.js`：アイテムの入れ子・選択集合などの単一の真実。新しく描く図形のスタイル（直前に使った値）も保持。図形のスタイルは共通プロパティだけを書く。
    *   `core/CompoundPathRules.js`：複合パスのフォルダの規則。図形は`isInsideOutline`・`isFillable`と共通プロパティのスタイル（線の色・太さ・線の位置・塗りの色。本計画で線の端・角を加える）だけを読む。
    *   `core/CompoundPathRenderer.js`：複合パスのCanvas描画のみ。命令の順は書き出したJSの`compoundPath`と同じ。線の位置の描き分けを含む（本計画で端・角の設定を加える）。状態を持たない。
    *   `core/ShapeFactory.js`：図形種別一覧の正本と生成・復元の振り分け（先頭に図形種別の追加手順）。
    *   `io/DocumentSerializer.js`：作業データ形式のシリアライズ・デシリアライズと旧版からのマイグレーション。
    *   `io/SpriteSerializer.js`：スプライトデータ形式の定義と判別（識別子・版）、描画要素・外枠・`source`の組み立て、外枠（線を含む・含まない）の照会。
    *   `io/CodeExporter.js`：スプライトJSのテキストの組み立てと取り出し。書き出したJSは`draw(ctx)`で描ける。
    *   `io/DrawElementReader.js`：描画要素1つを図形データへ変換する規則（描画要素→図形データの知識はここだけ）。
    *   `edit/StylePanelRules.js`：オプションバーのスタイルのまとまりに出す値の算出・入力の受理・スタイルをまとめて当てるときの値の規則と、線の位置の値の受理・線の設定の小パネルの選択の欄に出す値の算出。状態を持たずDOMに触れない。importは`./ColorRules.js`だけ（本計画で線の端・角の値の受理と欄の値の算出を加える）。
    *   `edit/ShapeStyleEditor.js`：オプションバーでの変更とまとめて当てる入口（`D`・スポイト）を、選択中で変えられる図形と直前に使った値へ反映する編集操作。直前に使った値を更新するのは本クラスだけ。
    *   `edit/StyleEyedropper.js`：スポイトの待ち受けと、手本の図形（複合パスなら複合パスのスタイル）からスタイルを取り込んで反映する手順。
    *   `palette/StrokeSettingsPanel.js`：「線の設定」のボタン・小パネル・覆いの開閉と、選択の欄のボタンの表示と押下の通知、開いている間の`Esc`。DOM操作専任でimportを持たない。
    *   新規`shapes/StrokeCapJoin.js`（予定の責務定義）：線の端（切り落とし・丸・四角）と線の角（とがった角・丸い角・面取り）の値と受理・既定値の解決、図形データ・描画要素での持ち方（初期値は書かない）、端・角が効く図形かの判定を、図形クラスなどが共通に使う状態を持たない関数と定数として提供する。
    *   新規`io/StrokeTipGeometry.js`（予定の責務定義）：線を含む外枠に足す点（とがった角の先・四角の端の角）を描画要素の形から求める、状態を持たない関数。使うのは`SpriteSerializer`の線を含む外枠の計算だけ。DOMに依存しない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   **1章 層の地図**の`shapes/`の行：「図形クラスなどが使う共通の関数（ShapeGeometry・ShapeDataValidation・StrokePosition）」を「（ShapeGeometry・ShapeDataValidation・StrokePosition・StrokeCapJoin）」にする。
*   **1章 層の地図**の`edit/`の行：「共通プロパティのスタイル4つ（線の色・太さ・線の位置・塗りの色）を読む」を「共通プロパティのスタイル6つ（線の色・太さ・線の位置・線の端・線の角・塗りの色）を読む」にする（この括弧は図形固有のプロパティ名の例外を挙げる所なので、共通メソッド`getStrokeCapJoinUse`はここに書かない。`shapes/`の外がその結果を読むことは、下の2章の行だけに書く）。
*   **2章 責務の持ち主**に2行足す：
    *   「線の端・角が効くか（開いた線か・角のある図形か）の判定 → `js/shapes/StrokeCapJoin.js`の`resolveStrokeCapJoinUse`だけ（`shapes/`の外は図形の共通メソッド`getStrokeCapJoinUse()`の結果を読むだけ）」。
    *   「線を含む外枠の求め方 → `js/io/SpriteSerializer.js`の`#computeBounds`だけ（とがった角の先・四角の端の点を求める`js/io/StrokeTipGeometry.js`を使うのも`#computeBounds`だけ）」。
*   `import-rules`の表は変えない。3章の「無い機能・やらないこと」に線の端・角の選択の行は無いので直さない。
*   （各タスクの実行時に影響が判明した場合は、この欄へ追記する）

## 3. タスクリスト
*   [x] タスク1: 線の端・角の共通の関数`shapes/StrokeCapJoin.js`とそのテストを作る
    *   **監査** : あり（新しい規則・値の正本・効く判定の唯一の箇所）
    *   **対象ファイル** :
        *   `./js/shapes/StrokeCapJoin.js` :（新規）
        *   `./test/shapes/StrokeCapJoin.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、値の定数・`isStrokeCap`・`isStrokeJoin`・`resolveStrokeCap`・`resolveStrokeJoin`・`strokeCapJoinEntry`・`resolveStrokeCapJoinUse`を作る。先頭の責務定義（3行以内）と端・角の決まり（持つ図形・効く図形・作り直しでの扱い・データの持ち方の置き場・描き方と外枠の置き場・別に持つ値の一覧）を先頭のJSDocに、各関数・typedefにJSDocを書く。まだどこからも使わない。
        *   テストを書く（4章）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク2: 検証と四角（`Rect`）に端・角を持たせる（値・図形データ・描画要素・変形・効く判定）と、図形種別の追加手順のコメント
    *   **監査** : あり（図形データの形の変更・共通メソッドの追加・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/shapes/ShapeDataValidation.js` :（更新）
        *   `./js/shapes/Rect.js` :（更新）
        *   `./js/core/ShapeFactory.js` :（更新：先頭の図形種別の追加手順と`fromJSON`のJSDocだけ）
        *   `./test/shapes/Rect.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり。`Rect`のJSDoc（クラス・プロパティ・コンストラクタ・`toJSON`・`fromJSON`・`toDrawElement`・`createTransformed`・`getStrokeCapJoinUse`）を直す。`draw`はこのタスクでは変えない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク3: 円・弧（`Ellipse`）に端・角を持たせる
    *   **監査** : あり（図形データの形の変更・共通メソッドの追加）
    *   **対象ファイル** :
        *   `./js/shapes/Ellipse.js` :（更新）
        *   `./test/shapes/Ellipse.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり。JSDocはタスク2の`Rect`と同じ箇所を直す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク4: パス（`Path`）に端・角を持たせる
    *   **監査** : あり（図形データの形の変更・共通メソッドの追加）
    *   **対象ファイル** :
        *   `./js/shapes/Path.js` :（更新）
        *   `./test/shapes/Path.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり。JSDocはタスク2の`Rect`と同じ箇所を直す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク5: 直線・曲線（`Line`・`Curve`）に端・角を持たせる
    *   **監査** : あり（図形データの形の変更・共通メソッドの追加）
    *   **対象ファイル** :
        *   `./js/shapes/Line.js`・`./js/shapes/Curve.js` :（更新）
        *   `./test/shapes/Line.test.js`・`./test/shapes/Curve.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり。JSDocはタスク2の`Rect`と同じ箇所を直す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク6: 結合・閉じる・描き足し・作成途中の線の規則（`PathJoinRules`）で端・角を受け継ぐ
    *   **監査** : あり（作り直しの規則の変更・呼び出しの漏れが値を失う・`chainSourceOf`はほかの規則が使う）
    *   **対象ファイル** :
        *   `./js/shapes/PathJoinRules.js` :（更新）
        *   `./test/shapes/PathJoinRules.test.js`・`./test/shapes/PathJoinRules.close.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   2章「コンストラクタの引数」の一覧のタスク6の行のとおり（4章）。各関数のJSDocに端・角の扱いを1行書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク7: 頂点の追加と削除の規則（`PathVertexRules`）で端・角を受け継ぐ
    *   **監査** : あり（作り直しの規則の変更・呼び出しの漏れが値を失う・`outlineSourceOf`はほかの規則が使う）
    *   **対象ファイル** :
        *   `./js/shapes/PathVertexRules.js` :（更新）
        *   `./test/shapes/PathVertexRules.insert.test.js`・`./test/shapes/PathVertexRules.remove.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   2章「コンストラクタの引数」の一覧のタスク7の行のとおり（4章）。各関数のJSDocに端・角の扱いを1行書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク8: 分割・区間の削除の規則（`PathSplitRules`）で端・角を受け継ぐ
    *   **監査** : あり（作り直しの規則の変更・呼び出しの漏れが値を失う）
    *   **対象ファイル** :
        *   `./js/shapes/PathSplitRules.js` :（更新）
        *   `./test/shapes/PathSplitRules.split.test.js`・`./test/shapes/PathSplitRules.segments.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   2章「コンストラクタの引数」の一覧のタスク8の行のとおり（4章）。関数のJSDocに端・角の扱いを1行書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク9: 角と区間の種類の切り替えの規則（`PathCornerRules`・`PathSegmentKindRules`）で端・角を受け継ぐ
    *   **監査** : あり（作り直しの規則の変更・呼び出しの漏れが値を失う）
    *   **対象ファイル** :
        *   `./js/shapes/PathCornerRules.js`・`./js/shapes/PathSegmentKindRules.js` :（更新）
        *   `./test/shapes/PathCornerRules.test.js`・`./test/shapes/PathSegmentKindRules.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   2章「コンストラクタの引数」の一覧のタスク9の行のとおり（4章）。各関数のJSDocに端・角の扱いを1行書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク10: 作業データ（版6のまま）の端・角の持ち方のJSDocと往復のテスト
    *   **監査** : あり（保存の形の説明・版を上げない判断の確認）
    *   **対象ファイル** :
        *   `./js/io/DocumentSerializer.js` :（更新：JSDocだけ）
        *   `./test/io/DocumentSerializer.roundtrip.test.js`・`./test/io/DocumentSerializer.migration.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり。`CURRENT_DOCUMENT_VERSION`・`MIGRATIONS`・typedef`DocumentData`のJSDocに、端・角のデータでの持ち方を書く。コードは変えない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク11: 複合パスのスタイルに端・角を足す（`CompoundPathRules`）
    *   **監査** : あり（複合パスのスタイルの形の変更・ファイルをまたぐ期待値の直し）
    *   **対象ファイル** :
        *   `./js/core/CompoundPathRules.js` :（更新）
        *   `./test/core/CompoundPathRules.test.js` :（更新）
        *   このタスクの変更で落ちる`./test/`のファイル（複合パスの`style`を丸ごと比べる期待値に`strokeCap`・`strokeJoin`を足す直しだけ。直したファイルを詳細作業内容に列挙する）
    *   **作業内容** :
        *   4章のとおり。typedef`CompoundStyle`・先頭の責務定義を直す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク12: 書き出しの描画要素の端・角（`SpriteSerializer`。版6のまま）
    *   **監査** : あり（書き出し形式の形の変更）
    *   **対象ファイル** :
        *   `./js/io/SpriteSerializer.js` :（更新）
        *   `./test/io/SpriteSerializer.test.js`・`./test/io/SpriteSerializer.compound.test.js` :（更新）
        *   このタスクの変更で落ちる`./test/`のファイル（複合パスの輪郭・要素を丸ごと比べる期待値の直しだけ。直したファイルを詳細作業内容に列挙する）
    *   **作業内容** :
        *   4章のとおり。`SPRITE_FORMAT_VERSION`・typedef`DrawElement`・`resolveElementStrokeCap`・`resolveElementStrokeJoin`・`buildCompoundPathElement`・クラスのJSDocに端・角の持ち方を書く。外枠の計算はこのタスクでは変えない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク13: 描画要素からの組み立てで端・角を読む（`DrawElementReader`）と書き出しの往復のテスト
    *   **監査** : あり（描画要素→図形データの規則の変更）
    *   **対象ファイル** :
        *   `./js/io/DrawElementReader.js` :（更新）
        *   `./test/io/DrawElementReader.test.js`・`./test/io/DrawElementReader.compound.test.js`・`./test/io/SpriteRoundTrip.test.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。タスク12の`resolveElementStrokeCap`・`resolveElementStrokeJoin`をimportして使う。`readStyle`・`toCompoundPathShapeData`のJSDocを直す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク14: 端・角で描く（図形の`draw`・複合パスの描画・書き出したJSの`draw`を同時にそろえる）
    *   **監査** : あり（描き方を3か所でそろえる・ctxの状態を残さない）
    *   **対象ファイル** :
        *   `./js/shapes/StrokePosition.js` :（更新：`strokeCurrentPath`と先頭の責務定義・JSDoc）
        *   `./js/shapes/Rect.js`・`Ellipse.js`・`Path.js`・`Line.js`・`Curve.js` :（更新：`draw`とそのJSDoc・クラスのJSDocの描き方の記述）
        *   `./js/core/CompoundPathRenderer.js` :（更新）
        *   `./js/io/CodeExporter.js` :（更新：`DRAW_SOURCE`とJSDoc）
        *   `./js/core/ShapeFactory.js` :（更新：先頭の図形種別の追加手順の端・角の項目に`draw`の記述を足すだけ）
        *   `./test/shapes/StrokePosition.test.js`・`Rect.test.js`・`Ellipse.test.js`・`Path.test.js`・`Line.test.js`・`Curve.test.js`・`./test/core/CompoundPathRenderer.test.js`・`./test/io/CodeExporter.test.js`・`./test/io/CodeExporter.compound.test.js` :（更新）
        *   このタスクの変更で落ちる`./test/`のファイル（描画の命令の並びを丸ごと比べる期待値に`lineCap`・`lineJoin`の設定を足す直しだけ。直したファイルを詳細作業内容に列挙する）
    *   **作業内容** :
        *   2章「描き方」と4章のとおり。描き方の決まりは`strokeCurrentPath`のJSDocを正本にし、`drawCompoundPath`・`DRAW_SOURCE`には並びとそろえることを書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク15: 線を含む外枠にとがった角の先と四角の端を入れる（`StrokeTipGeometry`・`SpriteSerializer.#computeBounds`）
    *   **監査** : あり（外枠の計算の変更・新しい計算のファイル）
    *   **対象ファイル** :
        *   `./js/io/StrokeTipGeometry.js` :（新規）
        *   `./js/io/SpriteSerializer.js` :（更新：`#computeBounds`・外枠のJSDoc・`SHAPE_RANGE_BY_KIND`の手順のJSDoc）
        *   `./test/io/SpriteSerializer.strokeTips.test.js` :（新規）
        *   このタスクの変更で落ちる`./test/`のファイル（とがった角の先が外枠に入ることで値が変わる期待値の直しだけ。新しい期待値は手で求めた値にし、直したファイルと理由を詳細作業内容に列挙する）
    *   **作業内容** :
        *   2章「線を含む外枠」と4章のとおり。`StrokeTipGeometry.js`の先頭の責務定義・JSDocに、使うのは外枠の計算だけであること・Canvasの規則・長さ0の区間と向きの決まらない所の扱いを書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク16: 直前に使った値に端・角（初期は切り落とし・とがった角）を足し、新しく描く図形へ当てる
    *   **監査** : あり（モデルの状態とスタイルを当てる規則の変更）
    *   **対象ファイル** :
        *   `./js/core/VectorModel.js` :（更新）
        *   `./test/core/VectorModel.style.test.js`・`./test/core/VectorModel.replaceDraft.test.js` :（更新：ケースを足す・期待値を直す）
        *   このタスクの変更で落ちる`./test/`のファイル（直前に使った値の全体を丸ごと比べる期待値に`strokeCap`・`strokeJoin`を足す直しだけ。例：`test/edit/ShapeStyleEditor.test.js`の`getNewShapeStyle()`の期待値。直したファイルを詳細作業内容に列挙する）
    *   **作業内容** :
        *   4章のとおり。`NewShapeStyle`・`DEFAULT_NEW_SHAPE_STYLE`・`ShapeStyleChange`・`startDraft`・`updateNewShapeStyle`・`updateShapeStyles`・`replaceDraft`・`#toShapeStyle`・`#assignShapeStyle`・クラスのJSDocを直す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク17: オプションバーの表示内容・値の受理・スポイトの取り込みに端・角を足す（`StylePanelRules`）
    *   **監査** : あり（表示内容の規則の追加・効く図形の読み方・値の一覧の別の定義）
    *   **対象ファイル** :
        *   `./js/edit/StylePanelRules.js` :（更新）
        *   `./test/edit/StylePanelRules.test.js` :（更新）
        *   このタスクの変更で落ちる`./test/`のファイル（表示内容を丸ごと比べる期待値に`strokeOptions.cap`・`join`を、スポイトの取り込み値の期待値に`strokeCap`・`strokeJoin`を足す直しと、偽の図形に`getStrokeCapJoinUse`を足す直しだけ。直したファイルを詳細作業内容に列挙する）
    *   **作業内容** :
        *   2章「要件1」「要件6」と4章のとおり。各関数・typedefのJSDocと先頭の責務定義を書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク18: オプションバーでの変更とスポイトの反映に端・角を足す（`ShapeStyleEditor`・`StyleEyedropper`）
    *   **監査** : あり（編集操作の追加・直前に使った値の更新・履歴の積み方）
    *   **対象ファイル** :
        *   `./js/edit/ShapeStyleEditor.js` :（更新）
        *   `./js/edit/StyleEyedropper.js` :（更新：JSDocだけ）
        *   `./test/edit/ShapeStyleEditor.test.js`・`./test/edit/StyleEyedropper.test.js`・`./test/edit/CompoundStyle.test.js`・`./test/edit/EditableTargets.style.test.js` :（更新）
        *   このタスクの変更で落ちる`./test/`のファイル（スポイト・まとめて当てた結果を丸ごと比べる期待値に`strokeCap`・`strokeJoin`を足す直しだけ。直したファイルを詳細作業内容に列挙する）
    *   **作業内容** :
        *   2章「要件1」「要件6」と4章のとおり。各メソッド・クラスのJSDocを書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク19: 受理する値の一覧の一致テストを置く（`StrokeCapJoin.agreement.test.js`）
    *   **監査** : あり（値の一覧の正本と3か所の別の定義の一致の確かめ方・書き出したJSを読み込むテスト）
    *   **対象ファイル** :
        *   `./test/shapes/StrokeCapJoin.agreement.test.js` :（新規）
        *   `./js/shapes/StrokeCapJoin.js` :（更新：先頭のJSDocに一致テストの場所を書き足すだけ）
    *   **作業内容** :
        *   2章「受理する値の一覧の置き場」と4章のとおり。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク20: 線の設定の小パネルに「線の端」「線の角」の欄を足す（画面・配線）と`isOpen()`を消す
    *   **監査** : あり（ファイルをまたぐUIの変更）
    *   **対象ファイル** :
        *   `./index.html` :（更新：小パネルの欄2つ）
        *   `./js/main.js` :（更新：7.7.の`onOptionSelect`の2行）
        *   `./js/palette/StrokeSettingsPanel.js` :（更新：`isOpen()`を消す・JSDoc）
    *   **作業内容** :
        *   2章「要件1」と4章のとおり。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク21: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確認し、資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方が変わる所だけ、今の形を書く。ファイルの責務・決まり・手順・Phaseの番号・経緯は書かない）。「無い機能・やらないこと」に線の端・角の選択の行があれば今の事実に合わせて直す（今は無い）。`import-rules`の表は変えない。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、この最終タスクのみ明示的な例外とする。
        *   作業レポート（本RES）の詳細作業内容を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。各見出しの「指示」は計画時の詳細な指示で、「作業内容」は実行時に記入する。

### タスク1: 線の端・角の共通の関数`shapes/StrokeCapJoin.js`とそのテストを作る
*   **指示** :
    *   先頭の責務定義（「責務:」で始まる3行以内）：2章「参照する責務」の予定の責務定義のとおり。続く先頭のJSDocに次を書く：
        *   値：端`'butt'`（切り落とし。線の端で切る）・`'round'`（丸）・`'square'`（四角。端から太さの半分だけ伸ばす）、角`'miter'`（とがった角。`miterLimit`は10で固定）・`'round'`（丸い角）・`'bevel'`（面取り）。Canvasの`lineCap`・`lineJoin`と同じ文字列。初期値は`'butt'`・`'miter'`（今までの描き方と同じ）。
        *   持つ図形：すべての図形が持つ（効かない形でも値を保つ。塗りの色と同じ扱い）。`null`にしない。
        *   効く図形：端は開いた線（`isFillable()`が偽）、角は区間と区間のつなぎ目がある図形（描画要素が`polyline`・`bezierPath`で閉じているか頂点3つ以上＝四角・パス）。判定は`resolveStrokeCapJoinUse`だけで、`shapes/`の外は図形の共通メソッド`getStrokeCapJoinUse()`を読み、種別・`isFillable()`から決め直さない。線を含む外枠（`io/StrokeTipGeometry.js`）は描画要素の形から端・角の付く所を同じ規則で数える（効く図形かは判定しない）。
        *   作り直しでの扱い：図形を作り直す所（変形・結合・閉じる・分割・区間の削除・頂点の追加と削除・角や区間の種類の切り替え・四角からパスへの作り直し・描き足し）は、すべて元の図形の値をコンストラクタの最後の引数（`strokeCapJoin`）へ`strokeCapJoinEntry(元)`で渡す（漏れると初期値に戻る）。新しく描く図形と作成途中の置き換えは`VectorModel`が直前に使った値を当てる。
        *   データの持ち方は`io/DocumentSerializer.js`・`io/SpriteSerializer.js`（キーは`strokeCap`・`strokeJoin`。初期値のときは書かない。並びは`strokePosition`の後・`fillColor`の前）。線を含む外枠は`SpriteSerializer`の外枠の計算（とがった先・四角の端の点は`io/StrokeTipGeometry.js`）。描き方は`StrokePosition.strokeCurrentPath`・`core/CompoundPathRenderer.js`・`io/CodeExporter.js`の`DRAW_SOURCE`（命令をそろえる）。
        *   受理する値の一覧の正本はこのファイル。`shapes/`をimportできないため別に持つのは`io/SpriteSerializer.js`の`resolveElementStrokeCap`・`resolveElementStrokeJoin`、`io/CodeExporter.js`の`DRAW_SOURCE`の`strokeOutline`、`edit/StylePanelRules.js`の値の一覧（どれもこのファイルの値に合わせる側）。
    *   定数・関数（importなし）：
        *   `export const STROKE_CAP = Object.freeze({ BUTT: 'butt', ROUND: 'round', SQUARE: 'square' })`、`export const STROKE_JOIN = Object.freeze({ MITER: 'miter', ROUND: 'round', BEVEL: 'bevel' })`。
        *   非公開`STROKE_CAP_VALUES`・`STROKE_JOIN_VALUES`（凍結した配列。並びは上の順）。
        *   `export function isStrokeCap(value)`・`isStrokeJoin(value)` → `boolean`。
        *   `export function resolveStrokeCap(value)` → 受理する値ならそのまま、それ以外（`undefined`を含む）は`'butt'`。`resolveStrokeJoin`は同じく`'miter'`。
        *   typedef `StrokeCapJoinSource`（`{strokeCap?: *, strokeJoin?: *}`。図形・図形データ・検証済みのスタイル・輪郭の元など、2つのキーを持ちうるもの）。
        *   `export function strokeCapJoinEntry(source)` → `Object`：`resolveStrokeCap(source.strokeCap)`が`'butt'`でなければ`strokeCap`、`resolveStrokeJoin(source.strokeJoin)`が`'miter'`でなければ`strokeJoin`を、この順で持つ新しいオブジェクト（初期値・受理しない値はキーなし。`toJSON`・`toDrawElement`・輪郭の元が展開し、作り直しの呼び出しがコンストラクタの最後の引数に渡す）。
        *   typedef `StrokeCapJoinUse`（`{cap: boolean, join: boolean}`）。`export function resolveStrokeCapJoinUse(shape)` → `StrokeCapJoinUse`：`cap = shape.isFillable() !== true`、`join`は`shape.toDrawElement()`の`kind`が`'polyline'`・`'bezierPath'`で`closed === true`または`Array.isArray(points) && points.length >= 3`のとき真、それ以外の`kind`は偽。JSDocに、読むのは`isFillable()`と`toDrawElement()`の`kind`・`closed`・`points`だけで図形の種別名を読まないこと、呼ぶたびに`toDrawElement()`を作ること、外枠の計算と同じ規則であることを書く。
    *   テスト`test/shapes/StrokeCapJoin.test.js`（`node:test`・`node:assert/strict`。図形クラスは`../../js/shapes/`からimport）：
        *   `isStrokeCap`・`isStrokeJoin`：3つずつは真、`'Round'`・`''`・`null`・`undefined`・数値・相手の値（`'miter'`を端に、`'square'`を角に）は偽。
        *   `resolveStrokeCap`・`resolveStrokeJoin`：受理する値はそのまま、不正な値・`undefined`は初期値。
        *   `strokeCapJoinEntry`：初期値・不正な値・キーなしは`{}`、非初期値はキーあり、両方のときのキーの並びが`['strokeCap', 'strokeJoin']`、呼ぶたびに新しいオブジェクト。
        *   `resolveStrokeCapJoinUse`：四角`{cap: false, join: true}`、円`{false, false}`、弧`{true, false}`、直線`{true, false}`、今の曲線（`new Curve(…)`）`{true, false}`、頂点2つの開いたパス（直線の区間・曲線の区間の両方）`{true, false}`、頂点3つの開いたパス（直線の区間・曲線の区間の両方）`{true, true}`、頂点3つの閉じたパス`{false, true}`。
*   **作業内容** :
    *   `js/shapes/StrokeCapJoin.js`を新規作成（責務定義3行、先頭JSDocに値・持つ図形・効く図形・作り直し・データの持ち方・値の一覧の置き場を記載）。`STROKE_CAP`・`STROKE_JOIN`・非公開の値の一覧・`isStrokeCap`・`isStrokeJoin`・`resolveStrokeCap`・`resolveStrokeJoin`・`strokeCapJoinEntry`・`resolveStrokeCapJoinUse`・typedef 2つ。importなし、どこからも未使用。
    *   `test/shapes/StrokeCapJoin.test.js`を新規作成（指示の項目すべて。7件合格）。`node tools/check-rules.js`の要求でテストにも先頭の責務定義コメントを付けた。

### タスク2: 検証と四角（`Rect`）に端・角を持たせる（値・図形データ・描画要素・変形・効く判定）と、図形種別の追加手順のコメント
*   **指示** :
    *   `ShapeDataValidation.js`：`import { isStrokeCap, isStrokeJoin, STROKE_CAP, STROKE_JOIN } from './StrokeCapJoin.js';`。`strokePosition`の検査の後に`strokeCap`（`undefined`なら`STROKE_CAP.BUTT`、ほかは`isStrokeCap`でなければ`fail("strokeCapが'butt'・'round'・'square'のいずれでもありません")`）、続けて`strokeJoin`（同じく`STROKE_JOIN.MITER`、`fail("strokeJoinが'miter'・'round'・'bevel'のいずれでもありません")`）を足す。戻り値`ShapeStyle`に`strokeCap`・`strokeJoin`を足す。typedef・検査の順序・`@throws`・先頭の責務定義（既定値の解決に線の端・角を加える）を直す。
    *   `Rect`：`import { STROKE_CAP, STROKE_JOIN, resolveStrokeCap, resolveStrokeJoin, strokeCapJoinEntry, resolveStrokeCapJoinUse } from './StrokeCapJoin.js';`（使わない名前はimportしない）。
        *   コンストラクタの第9引数`strokeCapJoin = {}`（JSDoc：`{strokeCap?: *, strokeJoin?: *}`。読むのはこの2つのキーだけで保持しない。受理しない値・未指定は初期値）。`strokePosition`の代入の後に`this.strokeCap = resolveStrokeCap(strokeCapJoin.strokeCap)`・`this.strokeJoin = resolveStrokeJoin(strokeCapJoin.strokeJoin)`（JSDoc：`'butt'|'round'|'square'`／`'miter'|'round'|'bevel'`。効かない形でも値を保つ。決め方は`StrokeCapJoin`）。
        *   `toJSON`・`toDrawElement`は`...strokePositionEntry(this.strokePosition)`の直後に`...strokeCapJoinEntry(this)`（キー順のJSDoc・戻り値の型を直す）。
        *   `fromJSON`は第9引数`strokeCapJoinEntry(style)`、`createTransformed`は第9引数`strokeCapJoinEntry(this)`。
        *   共通メソッド`getStrokeCapJoinUse()`を足す（共通メソッド契約の第21メソッド。`return resolveStrokeCapJoinUse(this);`。JSDoc：線の端・角が効くかを返す。判定の唯一の箇所は`StrokeCapJoin.resolveStrokeCapJoinUse`。呼ぶ側は`edit/StylePanelRules`（線の設定の小パネルの欄の押せる/押し込みと`ShapeStyleEditor`の反映の可否））。
        *   クラスのJSDoc：「共通メソッド契約（20メソッド：…isInsideOutline）」を「（21メソッド：…isInsideOutline・getStrokeCapJoinUse）」に、「スタイルは共通プロパティ`strokeColor`・`strokeWidth`・`strokePosition`・`fillColor`として読まれ…」に`strokeCap`・`strokeJoin`を足す。契約のメソッドの用途の文に`getStrokeCapJoinUse`（線の設定の小パネルの端・角の欄のため）を足す。
        *   `draw`はこのタスクでは変えない（タスク14）。
    *   `ShapeFactory.js`（コメントだけ）：先頭の「図形種別の追加手順」の1.の「20メソッドの契約」を「21メソッドの契約」に、項目に「線の端・角：コンストラクタの最後の引数`strokeCapJoin`を`StrokeCapJoin.resolveStrokeCap`・`resolveStrokeJoin`で`strokeCap`・`strokeJoin`へ入れる（全図形）。`toJSON`・`toDrawElement`で`strokeCapJoinEntry(this)`を展開し、`fromJSON`（検証済みのスタイル）・`createTransformed`で`strokeCapJoinEntry(…)`を最後の引数に渡す。共通メソッド`getStrokeCapJoinUse`は`resolveStrokeCapJoinUse(this)`を返す」を足す。`fromJSON`の`@param data`の説明に`strokeCap`・`strokeJoin`（初期値でないときだけ）を足す。
    *   `Ellipse`・`Path`・`Line`・`Curve`はこのタスクでは変えない。
    *   テスト（`test/shapes/Rect.test.js`に足す）：既定は`'butt'`・`'miter'`でtoJSON・toDrawElementにキーが無い／`'round'`・`'bevel'`などでキーが`strokePosition`の後（内側の四角では`strokePosition`の直後）・`fillColor`の前に出る（`Object.keys`の並び）／往復（`fromJSON(toJSON())`）で保つ（端は効かない形でも保つ）／`createTransformed`で保つ／`fromJSON`で`'butt'`・`'miter'`を受ける・キーなしは初期値・`'Round'`・`null`・`1`はエラー文`Rect.fromJSON: strokeCapが'butt'・'round'・'square'のいずれでもありません`（角は`strokeJoinが'miter'・'round'・'bevel'のいずれでもありません`）／コンストラクタに不正な値を渡すと初期値／`getStrokeCapJoinUse()`が`{cap: false, join: true}`。
*   **作業内容** :
    *   `ShapeDataValidation.js`：`strokePosition`の検査の後に`strokeCap`・`strokeJoin`の検査（キーなしは`'butt'`・`'miter'`、受理しない値は指定のエラー文）を足し、戻り値`ShapeStyle`に両方を足した。typedef・検査順・`@throws`・先頭の責務定義を直した。
    *   `Rect.js`：第9引数`strokeCapJoin = {}`、`strokeCap`・`strokeJoin`の代入、`toJSON`・`toDrawElement`の`...strokeCapJoinEntry(this)`、`fromJSON`・`createTransformed`の最後の引数、`getStrokeCapJoinUse()`（第21メソッド）を足し、クラス・コンストラクタ・各メソッドのJSDocを直した。`draw`は変えていない。
    *   `ShapeFactory.js`：コメントだけ（追加手順を21メソッド・線の端・角の項目に、`fromJSON`の`@param data`にキーを追記）。
    *   `test/shapes/Rect.test.js`：「Rect の線の端・角」のdescribeを足した（既定・不正値・キー順・往復・変形・受理とエラー文・`getStrokeCapJoinUse`）。`node --test`は4700件全合格、`node tools/check-rules.js`は違反0件。

### タスク3: 円・弧（`Ellipse`）に端・角を持たせる
*   **指示** :
    *   `Ellipse`：第10引数`strokeCapJoin = {}`、`strokePosition`の代入の後にタスク2と同じ2つの代入。`toJSON`・`toDrawElement`・`fromJSON`（第10引数`strokeCapJoinEntry(style)`）・`createTransformed`（第10引数`strokeCapJoinEntry(this)`）・`getStrokeCapJoinUse()`はタスク2の`Rect`と同じ。クラスのJSDocもタスク2と同じ箇所を直す。`draw`は変えない。
    *   テスト（`test/shapes/Ellipse.test.js`に足す）：円と弧の両方で、タスク2の`Rect`のテストと同じ観点（エラー文は`Ellipse.fromJSON: …`）。`getStrokeCapJoinUse()`は円`{false, false}`・弧`{true, false}`。円が端の値を、弧が角の値を保つ（効かない形でも値を保つ）。
*   **作業内容** :
    *   `js/shapes/Ellipse.js`：第10引数`strokeCapJoin = {}`、`strokeCap`・`strokeJoin`の代入、`toJSON`・`toDrawElement`の`...strokeCapJoinEntry(this)`、`fromJSON`・`createTransformed`の第10引数、`getStrokeCapJoinUse()`（第21メソッド）を足し、クラス・コンストラクタ・各メソッドのJSDocを直した。`draw`は変えていない。
    *   `test/shapes/Ellipse.test.js`：「Ellipse（円・弧）の線の端・角」のdescribeを足した（既定・不正値・キー順・往復・変形・受理とエラー文・`getStrokeCapJoinUse`）。`node --test`は4709件全合格、`node tools/check-rules.js`は違反0件。

### タスク4: パス（`Path`）に端・角を持たせる
*   **指示** :
    *   `Path`：第9引数`strokeCapJoin = {}`（`strokePosition`の後）、`strokePosition`の代入の後に同じ2つの代入。`toJSON`は`strokePositionEntry`の直後（`corners`は今のまま`segments`の直後）、`toDrawElement`の`polyline`・`bezierPath`の両方に同じ。`fromJSON`は第9引数`strokeCapJoinEntry(style)`、`createTransformed`は第9引数`strokeCapJoinEntry(this)`。`getStrokeCapJoinUse()`はタスク2と同じ。クラスのJSDoc・コンストラクタのJSDocを直す。`draw`は変えない。
    *   テスト（`test/shapes/Path.test.js`に足す）：開いたパス・閉じたパスで、タスク2の観点（エラー文は`Path.fromJSON: …`。`toDrawElement`は`polyline`・`bezierPath`の両方。閉じた内側のパスでのキーの並び）。`getStrokeCapJoinUse()`は頂点2つの開いたパス`{true, false}`・頂点3つの開いたパス`{true, true}`・閉じたパス`{false, true}`。
*   **作業内容** :
    *   `js/shapes/Path.js`：第9引数`strokeCapJoin = {}`、`strokeCap`・`strokeJoin`の代入、`toJSON`・`toDrawElement`（`polyline`・`bezierPath`の両方）の`...strokeCapJoinEntry(this)`、`fromJSON`・`createTransformed`の第9引数、`getStrokeCapJoinUse()`（第21メソッド）を足し、クラス・コンストラクタ・各メソッドのJSDocを直した。`draw`は変えていない。
    *   `test/shapes/Path.test.js`：「Path の線の端・角」のdescribeを足した（既定・不正値・開いた／閉じた内側のキー順・往復・変形・受理とエラー文・`getStrokeCapJoinUse`）。`node --test`は4718件全合格、`node tools/check-rules.js`は違反0件。

### タスク5: 直線・曲線（`Line`・`Curve`）に端・角を持たせる
*   **指示** :
    *   `Line`・`Curve`：第8引数`strokeCapJoin = {}`、`strokePosition`の代入の後に同じ2つの代入。`toJSON`・`toDrawElement`は`strokeWidth`の直後・`fillColor`の前に`...strokeCapJoinEntry(this)`。`fromJSON`は第8引数`strokeCapJoinEntry(style)`、`createTransformed`は第8引数`strokeCapJoinEntry(this)`。`getStrokeCapJoinUse()`はタスク2と同じ。クラスのJSDoc（契約・スタイルの共通プロパティ・「`draw`・`toJSON`・`toDrawElement`・`createTransformed`はキーを扱わない」の文は線の位置のことと分かるように直す）・各メソッドのJSDoc（キー順・戻り値の型・`@throws`）を直す。`draw`は変えない。
    *   テスト（`test/shapes/Line.test.js`・`Curve.test.js`に足す）：タスク2の観点（エラー文は`Line.fromJSON: …`・`Curve.fromJSON: …`。キーは`strokeWidth`の直後）。`getStrokeCapJoinUse()`は`{true, false}`。角の値を保つ（効かない形でも値を保つ）。
*   **作業内容** :
    *   `js/shapes/Line.js`・`js/shapes/Curve.js`：第8引数`strokeCapJoin = {}`、`strokeCap`・`strokeJoin`の代入、`toJSON`・`toDrawElement`の`strokeWidth`直後・`fillColor`前の`...strokeCapJoinEntry(this)`、`fromJSON`・`createTransformed`の第8引数、`getStrokeCapJoinUse()`（第21メソッド）を足し、クラス・コンストラクタ・各メソッドのJSDoc（契約21メソッド・スタイルの共通プロパティ・`strokePosition`のキーだけ扱わない旨・キー順・戻り値の型・`@throws`）を直した。`draw`は変えていない。
    *   `test/shapes/Line.test.js`・`Curve.test.js`：「線の端・角」のdescribeを足した（既定・不正値・キー順・往復・変形・受理とエラー文・`getStrokeCapJoinUse`が`{cap: true, join: false}`）。`node --test`は4736件全合格、`node tools/check-rules.js`は違反0件。

### タスク6: 結合・閉じる・描き足し・作成途中の線の規則（`PathJoinRules`）で端・角を受け継ぐ
*   **指示** :
    *   `PathJoinRules.js`に`import { strokeCapJoinEntry } from './StrokeCapJoin.js';`を足し、2章「コンストラクタの引数」の一覧のタスク6の行（`chainSourceOf`・`arcChainSourceOf`・`buildClosedPath`・`assembleOpenPath`・`buildLineOrPath`・`buildDrawnDraft`）のとおり、最後の引数に`strokeCapJoinEntry(…)`を渡す（線の位置を渡していない`Path`の呼び出しは、間の引数に`undefined`を置く）。`chainSourceOf`の`'curve'`の戻り値・`arcChainSourceOf`の戻り値には、スタイル3つの後に`...strokeCapJoinEntry(data)`を足す（`chainSourceOf`はタスク7の頂点の追加・タスク8の分割の輪郭の元が使う）。
    *   各関数のJSDocに1行：「線の端・角は元の図形の値を受け継ぐ（`strokeCapJoinEntry`）」（結合・描き足しは「基準の線Aの値」、作成途中の線は「作成途中の線の値。置き換えで`VectorModel.replaceDraft`が直前に使った値を当て直す」）。`chainSourceOf`・`arcChainSourceOf`の「スタイル3つは元の値」を「スタイル3つと線の端・角は元の値」に直す。線の位置の今の記述は変えない。
    *   ほかの規則のファイル（`PathVertexRules`・`PathSplitRules`・`PathCornerRules`・`PathSegmentKindRules`）はこのタスクでは変えない（タスク7〜9）。
    *   テスト（`PathJoinRules.test.js`・`PathJoinRules.close.test.js`の末尾に足す。端・角を初期値でない値（例：`round`と`bevel`、`square`と`round`）にした元を使い、結果の`strokeCap`・`strokeJoin`を確かめる）：
        *   閉じる：開いたパス1本・弧1本。
        *   結合（2本。端点を指定する・しない）の結果が基準の線A（奥の線）の値になり、もう一方の値にならない。
        *   描き足し（`planDrawnLineJoin`の始点側のみ吸い付き）の結果が基準の線の値。
        *   作成途中の線の点を打つ・消す・終える（`addDrawnPoint`・`removeLastDrawnPoint`・`buildFinishedDrawnLine`）の結果が作成途中の線の値。
        *   `chainSourceOf`：今の曲線・弧の結果に端・角のキーが写る（初期値ならキーなし）。
*   **作業内容** :
    *   `js/shapes/PathJoinRules.js`：`strokeCapJoinEntry`をimportし、`chainSourceOf`（`'curve'`）・`arcChainSourceOf`の戻り値に`...strokeCapJoinEntry(data)`、`buildClosedPath`・`assembleOpenPath`・`buildLineOrPath`（`Line`は第8引数、`Path`は第7・8引数`undefined`・第9引数）・`buildDrawnDraft`の`new Path`／`new Line`の最後の引数に`strokeCapJoinEntry(…)`を渡した。関連関数のJSDocに端・角の扱いを1行ずつ書き、`chainSourceOf`・`arcChainSourceOf`の「スタイル3つ」を「スタイル3つと線の端・角」に直した。
    *   `test/shapes/PathJoinRules.test.js`（結合・描き足し・作成途中の線・`chainSourceOf`）・`PathJoinRules.close.test.js`（開いたパス・弧を閉じる）に「線の端・角」のテストを足した。`node --test`は4744件全合格、`node tools/check-rules.js`は違反0件。

### タスク7: 頂点の追加と削除の規則（`PathVertexRules`）で端・角を受け継ぐ
*   **指示** :
    *   `PathVertexRules.js`に`import { strokeCapJoinEntry } from './StrokeCapJoin.js';`を足し、2章「コンストラクタの引数」の一覧のタスク7の行（`planVertexInsertion`・`buildRemovedPath`・`buildRemovedCurve`・`outlineSourceOf`）のとおり、最後の引数に`strokeCapJoinEntry(…)`を渡す。`outlineSourceOf`の`'line'`・`'rect'`の戻り値には、スタイル3つ（と`strokePosition`）の後に`...strokeCapJoinEntry(data)`を足す（`'curve'`はタスク6の`chainSourceOf`、`'path'`は`...data`で写る）。typedef`OutlineSource`に`@property {string} [strokeCap]`・`[strokeJoin]`（初期値でないときだけ）を足す（`outlineSourceOf`はタスク8の分割が使う）。
    *   各関数のJSDocに1行：「線の端・角は元の図形の値を受け継ぐ（`strokeCapJoinEntry`）」。線の位置の今の記述は変えない。
    *   ほかの規則のファイルはこのタスクでは変えない。
    *   テスト（`PathVertexRules.insert.test.js`・`PathVertexRules.remove.test.js`の末尾に足す。端・角を初期値でない値にした元を使い、結果の`strokeCap`・`strokeJoin`を確かめる）：
        *   頂点の追加：直線・矩形・今の曲線・パス（開いた・閉じた）。
        *   頂点の削除：閉じたまま／開いた線になる（閉じたパス・矩形）／今の曲線の点の削除（直線になる）。
*   **作業内容** :
    *   `js/shapes/PathVertexRules.js`：`strokeCapJoinEntry`をimportし、`planVertexInsertion`・`buildRemovedPath`（`build`）・`buildRemovedCurve`の`new Path`／`new Line`の最後の引数に`strokeCapJoinEntry(…)`を渡し、`outlineSourceOf`の`'line'`・`'rect'`の戻り値に`...strokeCapJoinEntry(data)`を足した。typedef`OutlineSource`に`strokeCap`・`strokeJoin`を足し、関連関数のJSDocに端・角の扱いを1行ずつ書いた。
    *   `test/shapes/PathVertexRules.insert.test.js`・`remove.test.js`の末尾に「線の端・角」のテストを足した（追加：直線・矩形・今の曲線・開いた/閉じたパス・初期値／削除：閉じたまま・開いた線になる・開いたパス・矩形・今の曲線→直線）。`node --test`は4755件全合格、`node tools/check-rules.js`は違反0件。

### タスク8: 分割・区間の削除の規則（`PathSplitRules`）で端・角を受け継ぐ
*   **指示** :
    *   `PathSplitRules.js`に`import { strokeCapJoinEntry } from './StrokeCapJoin.js';`を足し、2章「コンストラクタの引数」の一覧のタスク8の行（`pieceToPath`）のとおり、第8引数`undefined`・第9引数`strokeCapJoinEntry(source)`を渡す（四角・今の曲線の輪郭の元は、タスク7の`outlineSourceOf`・タスク6の`chainSourceOf`がキーを写している）。
    *   `pieceToPath`のJSDocに1行：「線の端・角は元の図形の値を受け継ぐ（`strokeCapJoinEntry`）」。線の位置の今の記述は変えない。
    *   ほかの規則のファイルはこのタスクでは変えない。
    *   テスト（`PathSplitRules.split.test.js`・`PathSplitRules.segments.test.js`の末尾に足す。端・角を初期値でない値にした元を使う）：分割・区間の削除で、パス・矩形・今の曲線の結果がすべて受け継ぐ。
*   **作業内容** :
    *   `js/shapes/PathSplitRules.js`：`strokeCapJoinEntry`をimportし、`pieceToPath`の`new Path`に第8引数`undefined`・第9引数`strokeCapJoinEntry(source)`を足し、JSDocに端・角の扱いを1行書いた。
    *   `test/shapes/PathSplitRules.split.test.js`・`segments.test.js`の末尾に「線の端・角」のテストを足した（開いた/閉じたパス・矩形の結果が受け継ぐ、初期値は初期値のまま）。今の曲線は分割・区間の削除とも計画が空（図形ごと消える）で結果を作らないため、テスト対象外。`node --test`は4758件全合格、`node tools/check-rules.js`は違反0件。

### タスク9: 角と区間の種類の切り替えの規則（`PathCornerRules`・`PathSegmentKindRules`）で端・角を受け継ぐ
*   **指示** :
    *   `PathCornerRules.js`・`PathSegmentKindRules.js`に`import { strokeCapJoinEntry } from './StrokeCapJoin.js';`を足し、2章「コンストラクタの引数」の一覧のタスク9の行（`planCornerToggle`・`buildCurvedPath`（`make`）・`buildStraightenedPath`・`buildLineFromCurve`）のとおり、最後の引数に`strokeCapJoinEntry(data)`を渡す。
    *   各関数のJSDocに1行：「線の端・角は元の図形の値を受け継ぐ（`strokeCapJoinEntry`）」。線の位置の今の記述は変えない。
    *   ほかの規則のファイルはこのタスクでは変えない。
    *   テスト（`PathCornerRules.test.js`・`PathSegmentKindRules.test.js`の末尾に足す。端・角を初期値でない値にした元を使い、結果の`strokeCap`・`strokeJoin`を確かめる）：
        *   角の切り替え（閉じたパス・開いたパス）。
        *   区間の種類の切り替え：パスを曲線に・直線に、単独の直線を曲線に、今の曲線を直線に（結果の直線も受け継ぐ）。
*   **作業内容** :
    *   `js/shapes/PathCornerRules.js`・`PathSegmentKindRules.js`：`strokeCapJoinEntry`をimportし、`planCornerToggle`の`new Path`・`buildCurvedPath`の`make`・`buildStraightenedPath`の`new Path`・`buildLineFromCurve`の`new Line`の最後の引数に`strokeCapJoinEntry(data)`を渡した。4関数のJSDocに端・角の扱いを1行ずつ書いた。
    *   `test/shapes/PathCornerRules.test.js`・`PathSegmentKindRules.test.js`の末尾に「線の端・角」のテストを足した（角の切り替え：閉じた/開いたパス・初期値／区間の種類：パスを曲線に・直線に、単独の直線を曲線に、今の曲線を直線に、初期値）。`node --test`は4764件全合格、`node tools/check-rules.js`は違反0件。

### タスク10: 作業データ（版6のまま）の端・角の持ち方のJSDocと往復のテスト
*   **指示** :
    *   `DocumentSerializer.js`（JSDocだけ。コードは変えない）：
        *   typedef`DocumentData`：図形の要素を`{ type, id, points, strokeColor, strokeWidth, (strokePosition), (strokeCap), (strokeJoin), fillColor, name, visible, locked }`にし、端・角の持ち方（2章「データでの持ち方」の作業データの項：全図形が持つ・`'round'`・`'square'`／`'round'`・`'bevel'`のときだけ書く・キーが無ければ切り落とし・とがった角・初期値も受理・ほかは図形のエラー（読み飛ばし））を書く。
        *   `CURRENT_DOCUMENT_VERSION`のJSDocに「版6の図形の要素は線の位置と線の端・角を持つ（端・角は版を上げずに版6の中身に含めた。キーが無い版6のデータは切り落とし・とがった角）」を足す。
        *   `MIGRATIONS`のJSDocの「現時点の登録」の後に「線の端・角は移行を持たない（版5以前の作業データにはキーが無く、読むと初期値になる）」を足す。
    *   テスト：
        *   `DocumentSerializer.roundtrip.test.js`：初期値でない端・角の5種類の図形（閉じた図形の端・開いた線の角も）とフォルダの中の図形の往復（`serialize`の出力にキーがあり`deserialize`で保つ）／初期値の図形の要素にキーが無い／キーの並び（`strokePosition`の後・`fillColor`の前）／版6で端・角のキーを持たない作業データを読むと初期値／受理しない値（`'Round'`）の図形は読み飛ばしの記録に入る。
        *   `DocumentSerializer.migration.test.js`：版5の作業データ（端・角のキーなし）を読むと初期値。
*   **作業内容** :
    *   `js/io/DocumentSerializer.js`（JSDocだけ）：`CURRENT_DOCUMENT_VERSION`・`MIGRATIONS`・typedef`DocumentData`に端・角の持ち方を書いた（コードは変えない）。
    *   `test/io/DocumentSerializer.roundtrip.test.js`の末尾に「線の端・角の往復」（5種類の往復・丸／フォルダの中・初期値はキーなし・キーの並び・キーなしの版6は初期値・`'Round'`と`null`は読み飛ばし）、`migration.test.js`の末尾に版5が初期値で読めるテストを足した。`node --test`は4772件全合格、`node tools/check-rules.js`は違反0件。

### タスク11: 複合パスのスタイルに端・角を足す（`CompoundPathRules`）
*   **指示** :
    *   `CompoundPathRules`：typedef`CompoundStyle`に`@property {*} strokeCap - 線の端（一番下の図形の値をそのまま）`・`@property {*} strokeJoin - 線の角（同）`、`listCompoundPaths`の`style`に`strokeCap: base.strokeCap, strokeJoin: base.strokeJoin`を足す（`strokePosition`の後・`fillColor`の前）。先頭の責務定義の「共通プロパティのスタイル（線の色・太さ・線の位置・塗りの色）」を「（線の色・太さ・線の位置・線の端・線の角・塗りの色）」にする。
    *   ほかのファイルのコードは変えない（`SpriteSerializer.buildCompoundPathElement`・`CompoundPathRenderer`・`ShapeStyleEditor.applyStyle`は`style`の項目を名前で読む）。
    *   テスト：`CompoundPathRules.test.js`に、`style`に一番下の図形の端・角が入る（中の別の図形の値ではない）ケースを足し、`style`を丸ごと比べる期待値に`strokeCap: 'butt'`・`strokeJoin: 'miter'`を足す。ほかのテストで落ちたものも同じ直しだけ（観点は変えない）。
*   **作業内容** :
    *   `js/core/CompoundPathRules.js`：typedef`CompoundStyle`に`strokeCap`・`strokeJoin`、`listCompoundPaths`の`style`に`base.strokeCap`・`base.strokeJoin`（`strokePosition`の後・`fillColor`の前）、先頭の責務定義の共通プロパティのスタイルに線の端・角を足した。
    *   `test/core/CompoundPathRules.test.js`：`style`の丸ごと比べの期待値に`strokeCap: 'butt'`・`strokeJoin: 'miter'`を足し、一番下の図形の端・角が入るテストを1件足した。ほかに落ちたテストは無かった。`node --test`は4773件全合格、`node tools/check-rules.js`は違反0件。

### タスク12: 書き出しの描画要素の端・角（`SpriteSerializer`。版6のまま）
*   **指示** :
    *   `SpriteSerializer`：
        *   `SPRITE_FORMAT_VERSION`のJSDocの版6の行を「版6以降は、閉じた要素と`compoundPath`に線の位置`strokePosition`（`'inside'`・`'outside'`）を、全要素に線の端`strokeCap`（`'round'`・`'square'`）・線の角`strokeJoin`（`'round'`・`'bevel'`）を持つ（古い読み手は未知のキーとして無視すると線を中央・切り落とし・とがった角で描き、見た目と外枠が変わるため、版を分けている。`checkFormat`は版1〜6を受理する）」に直す。値は6のまま。
        *   typedef`DrawElement`：共通のキーに`strokeCap`・`strokeJoin`（任意）を足し、各`kind`のキー列を`…, strokeColor, strokeWidth, (strokePosition), (strokeCap), (strokeJoin), fillColor`（`quadratic`は`…, strokeWidth, (strokeCap), (strokeJoin), fillColor`）にする。2章「データでの持ち方」の描画要素の項（全要素が持つ・初期値は書かない・読む側は受理しない値・キーなしを初期値として扱う＝`resolveElementStrokeCap`・`resolveElementStrokeJoin`）を段落で書く。`compoundPath`の説明に「輪郭からは`strokeCap`・`strokeJoin`も除き、要素に複合パスのスタイル（一番下の図形の値）を持つ」を足す。`@property {string} [strokeCap]`・`[strokeJoin]`を足す。
        *   `export function resolveElementStrokeCap(strokeCap)` → `'butt'|'round'|'square'`（`'round'`・`'square'`ならそのまま、ほかは`'butt'`）、`export function resolveElementStrokeJoin(strokeJoin)` → `'miter'|'round'|'bevel'`（`'round'`・`'bevel'`ならそのまま、ほかは`'miter'`）。JSDoc：描画要素の端・角の読み方の唯一の箇所。使う側は外枠の計算と`DrawElementReader`。書き出したJSの`draw`の読み方と同じ。受理する値は`shapes/StrokeCapJoin.js`の値に合わせる（`io/`は`shapes/`をimportできない）。
        *   `buildCompoundPathElement`：輪郭から`strokeCap`・`strokeJoin`も除き（分割代入に足す）、要素の`strokePosition`の後に、`resolveElementStrokeCap(unit.style.strokeCap) !== 'butt'`なら`strokeCap: unit.style.strokeCap`、`resolveElementStrokeJoin(unit.style.strokeJoin) !== 'miter'`なら`strokeJoin: unit.style.strokeJoin`を書く。JSDoc（キー順・`@param unit`の`style`の型）を直す。
        *   クラスのJSDocの「知っているのは描画要素の`kind`の語彙と形の項目名（外枠の計算で`strokeColor`が文字列か・線の位置を見る）」に「線の端・角」を足す。
        *   `#computeBounds`はこのタスクでは変えない（タスク15）。
    *   テスト：
        *   `SpriteSerializer.test.js`：初期値でない端・角の5種類の図形の要素にキーがあり、キーが`strokeWidth`（閉じた内側の図形では`strokePosition`）の直後・`fillColor`の前／初期値の要素にキーが無い／`resolveElementStrokeCap`・`resolveElementStrokeJoin`（受理する値はそのまま、初期値・未知の値・`undefined`・相手の値は初期値）。
        *   `SpriteSerializer.compound.test.js`：一番下の図形が初期値でない端・角の複合パスの要素にキーがあり、輪郭にキーが無い（中の別の図形が別の値でも）／一番下が初期値ならキーなし。
        *   ほかのテストで落ちた期待値は同じ直しだけ。
*   **作業内容** :
    *   `js/io/SpriteSerializer.js`：`SPRITE_FORMAT_VERSION`・typedef`DrawElement`（キー列・`strokeCap`・`strokeJoin`の段落・`@property`・`compoundPath`の説明）・クラスのJSDocを直した。`resolveElementStrokeCap`・`resolveElementStrokeJoin`を新規export。`buildCompoundPathElement`は輪郭から端・角も除き、複合パスのスタイルが初期値でないときだけ`strokePosition`の後・`fillColor`の前に書く。`#computeBounds`は変えていない。版は6のまま。
    *   テスト：`test/io/SpriteSerializer.test.js`に「線の端・角（版6）」を足した（5種類のキー・並び、初期値はキーなし、2つのresolve関数）。`test/io/SpriteSerializer.compound.test.js`は`outlineOf`が端・角も除くよう直し、複合パスの端・角の2件を足した。ほかに落ちた期待値は無かった。`node --test`は4779件全合格、`node tools/check-rules.js`は違反0件。

### タスク13: 描画要素からの組み立てで端・角を読む（`DrawElementReader`）と書き出しの往復のテスト
*   **指示** :
    *   `DrawElementReader`：`import { resolveStrokeWidth, resolveElementStrokePosition, resolveElementStrokeCap, resolveElementStrokeJoin } from './SpriteSerializer.js';`。`readStyle`の戻り値で、`strokePosition`の後に、`resolveElementStrokeCap(element.strokeCap)`が`'butt'`でなければ`strokeCap`、`resolveElementStrokeJoin(element.strokeJoin)`が`'miter'`でなければ`strokeJoin`を足す（`fillable`に関わらず写す。全図形が値を持つ）。戻り値の型・JSDocを直す。`toCompoundPathShapeData`の変換関数へ渡すオブジェクトに`strokeCap: element.strokeCap`・`strokeJoin: element.strokeJoin`を足す（全輪郭へ写す）。JSDocを直す。
    *   テスト：
        *   `DrawElementReader.test.js`：5種類の要素で、初期値でない端・角が図形データのキーとして写りキーの並びが図形の`toJSON`と同じ／初期値・未知の値・キーなしはキーなし。
        *   `DrawElementReader.compound.test.js`：`compoundPath`の要素の端・角が各輪郭の図形データへ写る／初期値等はキーなし。
        *   `SpriteRoundTrip.test.js`：初期値でない端・角の5種類の図形（閉じた図形の端・開いた線の角を含む）が、要素→図形データ→図形（`ShapeFactory.fromJSON`）で同じ値に戻る。
*   **作業内容** :
    *   `js/io/DrawElementReader.js`：`resolveElementStrokeCap`・`resolveElementStrokeJoin`をimportし、`readStyle`が初期値でないときだけ`strokePosition`の後・`fillColor`の前に`strokeCap`・`strokeJoin`を足す（`fillable`に関わらず写す）。`toCompoundPathShapeData`は変換関数へ渡すオブジェクトに`strokeCap`・`strokeJoin`を足し全輪郭へ写す。`readStyle`・`toCompoundPathShapeData`のJSDocを直した。
    *   テスト：`DrawElementReader.test.js`・`DrawElementReader.compound.test.js`・`SpriteRoundTrip.test.js`の末尾に端・角のテストを足した（5種類の写り・キーの並び・初期値等はキーなし・複合パス・往復で同じ値）。落ちた既存テストは無かった。`node --test`は4786件全合格、`node tools/check-rules.js`は違反0件。

### タスク14: 端・角で描く（図形の`draw`・複合パスの描画・書き出したJSの`draw`を同時にそろえる）
*   **指示** :
    *   `StrokePosition.js`：
        *   `import { STROKE_CAP, STROKE_JOIN } from './StrokeCapJoin.js';`。`strokeCurrentPath(ctx, strokeColor, strokeWidth, strokePosition, strokeCap, strokeJoin, retrace)`に引数を変え、2章「描き方」の図形1つの並びのとおり、内側・外側は`save`の後（外側は`retrace()`の後）・`strokeStyle`の前に`ctx.lineCap = strokeCap`・`ctx.lineJoin = strokeJoin`、中央は`strokeStyle`の前に同じ2つ、`stroke()`の後に`ctx.lineCap = STROKE_CAP.BUTT`・`ctx.lineJoin = STROKE_JOIN.MITER`。値は検証せずそのまま当てる（図形の値はコンストラクタが受理した値）。
        *   JSDoc（正本）：並びに端・角を足し、中央の後の戻しの理由（2章「描き方」の3つ目の項）、内側・外側は`restore`で戻ること、`miterLimit`を設定しないこと、命令を`CompoundPathRenderer.drawCompoundPath`・`DRAW_SOURCE`の`strokeOutline`とそろえることを書く。`@param`を直す。
        *   先頭の責務定義の「線の位置に従って今のパスに線を描く命令」を「線の位置と線の端・角（値の決まりは`StrokeCapJoin.js`）に従って今のパスに線を描く命令」にし、先頭の決まりのJSDocの描き方の置き場の文も合わせる（3行以内を保つ）。
    *   図形の`draw`：
        *   `Rect`・`Ellipse`・`Path`：`strokeCurrentPath(ctx, this.strokeColor, this.strokeWidth, this.strokePosition, this.strokeCap, this.strokeJoin, <今のretrace>)`にする。
        *   `Line`・`Curve`：線の部分（`strokeStyle`・`lineWidth`・`stroke`の3行）を`strokeCurrentPath(ctx, this.strokeColor, this.strokeWidth, this.strokePosition, this.strokeCap, this.strokeJoin, () => this.appendOutline(ctx))`にする（`StrokePosition.js`から`strokeCurrentPath`をimportに足す。`strokePosition`は`null`なので中央。`retrace`は呼ばれない）。
        *   各`draw`のJSDocに、端・角を`strokeCurrentPath`で設定し描いた後に`ctx`に残さないことを書く（`Line`・`Curve`のクラスJSDocの「`draw`は線の位置のキーを扱わない」趣旨の文も矛盾しないよう直す）。
    *   `CompoundPathRenderer.drawCompoundPath`：内側・外側・中央それぞれ`strokeCurrentPath`と同じ位置で`ctx.lineCap = style.strokeCap`・`ctx.lineJoin = style.strokeJoin`を設定し、中央の後は`'butt'`・`'miter'`へ戻す。JSDoc（並び・`style`の型・先頭の責務定義に端・角の設定を含むこと）を直す。
    *   `CodeExporter.DRAW_SOURCE`の`strokeOutline`：2章「描き方」の書き出したJSの項のとおり（`cap`・`join`を求め、同じ位置で設定し、中央の後に`'butt'`・`'miter'`へ戻す）。`strokeOutline`のコメントに端・角の読み方（受理しない値・キーなしは切り落とし・とがった角。`SpriteSerializer.resolveElementStrokeCap`・`resolveElementStrokeJoin`と同じ読み方で、値は`shapes/StrokeCapJoin.js`に合わせる）と、要素ごとに設定するのでゲーム側の`ctx`の値に左右されないことを書く。`DRAW_SOURCE`のJSDoc（「`draw(ctx)`の最初に明示して設定するのは…」の段落）に、要素ごとの端・角は`strokeOutline`が設定し中央の線の後は`butt`・`miter`へ戻すこと、`strokeCurrentPath`・`drawCompoundPath`と命令をそろえることを足す。テキストの中で`import`・テンプレート文字列・外部の名前を使わない（今の決まり）。
    *   `ShapeFactory.js`（コメントだけ）：タスク2で足した線の端・角の項目に「`draw`の線を`strokeCurrentPath`（端・角を渡す）で描く」を足す。
    *   テスト：
        *   `StrokePosition.test.js`：既存の呼び出しを新しい引数の並びに直し、記録する偽のctxに`lineCap`・`lineJoin`の代入の記録を足す。3つの位置それぞれで端・角（例：`'round'`・`'bevel'`）を設定する位置と、中央の後の戻し（`lineCap`＝`'butt'`・`lineJoin`＝`'miter'`）の並びを確かめる。
        *   `Rect.test.js`・`Ellipse.test.js`・`Path.test.js`・`Line.test.js`・`Curve.test.js`：端・角を初期値でない値にした図形の`draw`で`lineCap`・`lineJoin`が`strokeStyle`の前に設定され、中央なら`stroke`の後に既定値へ戻る（`lineCap`・`lineJoin`を記録する偽のctxをファイル内に書く。既存の偽のctxを使うテストの期待値は変えない）。線なしの図形では設定しない。
        *   `CompoundPathRenderer.test.js`：内側・外側・中央で`style.strokeCap`・`strokeJoin`を設定する位置と戻し（偽のctxの記録するプロパティに`lineCap`・`lineJoin`を足す）。
        *   `CodeExporter.test.js`の見た目の一致：初期値でない端・角の5種類の図形と、内側・外側の閉じた図形との組み合わせ、初期値の図形との混在。手で組み立てた要素：`strokeCap`が未知の値・キーなしは`'butt'`、`strokeJoin`が未知の値・キーなしは`'miter'`を設定し、中央の後に戻す。
        *   `CodeExporter.compound.test.js`：一番下の図形が初期値でない端・角（内側・外側・中央）の複合パスで、`drawCompoundPath`（エディタ）と書き出しの`draw`の命令が一致。輪郭の期待値を作る関数（`outlineOf`）は輪郭から`strokeCap`・`strokeJoin`も除く。
        *   描画の命令の並びを丸ごと比べて落ちた期待値（手で組み立てた要素の命令列など）に`lineCap`・`lineJoin`の設定を足す。
*   **作業内容** :
    *   `js/shapes/StrokePosition.js`：`StrokeCapJoin.js`から`STROKE_CAP`・`STROKE_JOIN`をimportし、`strokeCurrentPath(ctx, strokeColor, strokeWidth, strokePosition, strokeCap, strokeJoin, retrace)`にした。内側は`clip`の後、外側は`retrace()`の後、中央は先頭で`lineCap`・`lineJoin`を`strokeStyle`の前に設定し、中央だけ`stroke()`の後に`'butt'`・`'miter'`へ戻す。JSDoc（並び・戻しの理由・`miterLimit`を設定しないこと・3か所をそろえること・`@param`）と先頭の責務定義・決まりのJSDocを直した。
    *   `Rect`・`Ellipse`・`Path`の`draw`は`strokeCurrentPath`へ`this.strokeCap`・`this.strokeJoin`を渡す。`Line`・`Curve`の`draw`は線の部分を`strokeCurrentPath(…, this.strokePosition, this.strokeCap, this.strokeJoin, () => this.appendOutline(ctx))`にし、`strokeCurrentPath`をimportに足した。5クラスの`draw`のJSDocに端・角を残さないことを書いた。
    *   `js/core/CompoundPathRenderer.js`：中央・内側・外側とも`style.strokeCap`・`style.strokeJoin`を`strokeStyle`の前に設定し、中央の後に戻す。JSDocと型を直した。`js/io/CodeExporter.js`：`strokeOutline`に`cap`・`join`を求めて同じ位置で設定し、中央の後に戻す。`strokeOutline`のコメントと`DRAW_SOURCE`のJSDocを直した。`js/core/ShapeFactory.js`：端・角の項目に`draw`の記述を足した（コメントだけ）。
    *   テスト：`StrokePosition.test.js`（新しい引数の並び・端・角の設定位置と戻し）、5つの図形のテスト（`lineCap`・`lineJoin`を記録する偽のctxをファイル内に書き、設定位置・戻し・初期値・線なし・内側）、`CompoundPathRenderer.test.js`（端・角を記録するctxで3つの位置）、`CodeExporter.test.js`（初期値でない端・角の見た目の一致・混在・手で組み立てた要素）、`CodeExporter.compound.test.js`（複合パスの端・角。`STYLE`に`strokeCap`・`strokeJoin`を足し、`outlineOf`が端・角も除くよう直した）を足した。手で組み立てた命令列の期待値（`CodeExporter.test.js`の線の順・中央・内側・外側、`compound`の楕円・内側・外側）に`lineCap`・`lineJoin`の設定を足した。`node --test`は4816件全合格、`node tools/check-rules.js`は違反0件。

### タスク15: 線を含む外枠にとがった角の先と四角の端を入れる（`StrokeTipGeometry`・`SpriteSerializer.#computeBounds`）
*   **指示** :
    *   `io/StrokeTipGeometry.js`（新規。importなし）：
        *   先頭の責務定義：2章「参照する責務」の予定のとおり。先頭のJSDocに、使うのは`SpriteSerializer`の`#computeBounds`だけ（ほかから呼ばない。外枠の求め方を増やさない）、Canvasの規則（端＝開いたサブパスの両端、角＝区間と区間のつなぎ目。とがった先の長さ÷太さの半分が`miterLimit`を超えると面取り）、`shapes/StrokeCapJoin.js`の`resolveStrokeCapJoinUse`（効く図形かの判定）と同じ規則で数えること、長さ0の区間・向きの決まらない所の扱い、外側の線のへこんだ角の先も入れる（保守的）ことを書く。
        *   非公開`MITER_LIMIT = 10`（JSDocは2章「線を含む外枠」のとおり）。
        *   `export function listStrokeTipPoints(element, halfWidth, strokeCap, strokeJoin)` → `Array<{x: number, y: number}>`（新しい配列）：2章「線を含む外枠」の手順のとおり。`halfWidth`が0以下、または`strokeCap !== 'square'`かつ`strokeJoin !== 'miter'`なら空。非公開の関数（サブパスと区間を作る・向きを求める・とがった先・四角の端）に分けてよく、それぞれにJSDocを書く。形の項目が足りない要素・輪郭（書き出したJSの`canTrace`の条件）は点を出さない（例外を投げない）。
    *   `SpriteSerializer`：`import { listStrokeTipPoints } from './StrokeTipGeometry.js';`。`#computeBounds`で、`outset`を求めて広げた後、`includeStroke`が真で`strokeColor`が文字列かつ`outset > 0`なら、`listStrokeTipPoints(element, outset, resolveElementStrokeCap(element.strokeCap), resolveElementStrokeJoin(element.strokeJoin))`の各点で`minX`…`maxY`を広げる。JSDoc：「外枠は近似: 鋭い角の継ぎ目（`miter`）の尖りは考慮しない…」を、とがった角の先・四角の端を正確に入れること（丸い端・丸い角・面取り・切り落としは太さの半分の広げ方に収まる）、内側の線は足さないこと、外側の線は太さの全部を半分の幅として求めること、残る近似（長さ0の線・向きの決まらない所は軸に沿った太さの半分、外側のへこんだ角の先は見えなくても入る、弧の両端の三角関数の誤差）に直す。`computeShapesBounds`のJSDocの複合パスの違いの文に端・角を足す。`SHAPE_RANGE_BY_KIND`のJSDocの「描画要素の`kind`を足す手順」の②の後に「②' `StrokeTipGeometry`の区間の読み方（とがった先・四角の端）」を足す。
    *   テスト`test/io/SpriteSerializer.strokeTips.test.js`（新規。公開API`SpriteSerializer.serialize(…).bounds`・`computeShapesBounds`・`computeShapesGeometryBounds`だけを通す。値は手で求めた式で比べ、浮動小数は1e-9の誤差で比べる）：
        *   とがった角の先が入る：開いたパス(0,0)→(10,0)→(0,10)・太さ2・とがった角 → `{minX: -1, minY: -1, maxX: 10 + 1 + Math.SQRT2, maxY: 11}`（つなぎ目(10,0)の内側の角度45°。先は(10 + 1 / tan 22.5°, −1)）。面取り・丸い角では`{-1, -1, 11, 11}`。
        *   `miterLimit`：(0,0)→(100,0)→つなぎ目の内側の角度が12°になる点（入る）と11°になる点（入らない＝`maxX: 101`）。
        *   四角の端が入る：直線(0,0)→(10,10)・太さ2・四角の端 → `{minX: -Math.SQRT2, minY: -Math.SQRT2, maxX: 10 + Math.SQRT2, maxY: 10 + Math.SQRT2}`。切り落とし・丸では`{-1, -1, 11, 11}`。今の曲線・回した弧の四角の端も入る。
        *   内側は足さない：閉じたパス(0,0)→(10,0)→(0,10)・内側・太さ2 → 形の範囲そのもの。
        *   外側は倍の幅で求める：同じ閉じたパス・外側・太さ2 → `{minX: -2, minY: -2, maxX: 12 + 2 * Math.SQRT2, maxY: 12 + 2 * Math.SQRT2}`。中央なら`{-1, -1, 11 + Math.SQRT2, 11 + Math.SQRT2}`。
        *   縦横に沿った四角は今と同じ値（90°の角の先は太さの半分の広げ方の角に一致する）。
        *   複合パス：一番下の図形の端・角で求める（`serialize`の`bounds`）。中の別の図形の値は効かない。
        *   線なしの要素・線を含まない外枠（`computeShapesGeometryBounds`）は変わらない。
        *   長さ0の区間を含むパス（同じ点が続く）でも、残った区間のつなぎ目で先が入る。すべて同じ点の線は四角の端でも今の広げ方のまま。
        *   効く判定と外枠の一致：四角（45°回したもの）・円・弧（回したもの）・直線・今の曲線・頂点2つの開いたパス・頂点3つの開いたパス（直角でない）・閉じたパスのそれぞれで、`getStrokeCapJoinUse().cap`が真のときだけ端を`square`にすると切り落としより外枠が広がり、`join`が真のときだけ角を`miter`にすると`bevel`より外枠が広がる（偽のときは同じ値）。
    *   このタスクの変更で落ちるテストの期待値（斜めのとがった角がある図形の線を含む外枠・整列・分布・ステータスバーの大きさなど）は、手で求めた新しい値に直し、直したファイルと理由を詳細作業内容に列挙する（観点は変えない）。
*   **作業内容** :
    *   `js/io/StrokeTipGeometry.js`（新規）：`listStrokeTipPoints(element, halfWidth, strokeCap, strokeJoin)`と非公開の関数（`unitOf`・`lineSegmentOf`・`cubicSegmentOf`・`quadraticSegmentOf`・`arcSegmentOf`・`hasTraceableShape`＝`canTrace`と同じ条件・`subpathOfElement`・`buildSubpaths`・`miterTipOf`・`squareCapCornersOf`）、非公開定数`MITER_LIMIT = 10`。2章のとおり、サブパス→区間（長さ0・向きが決まらない区間は除く）→とがった角の先（`sinHalf`・`miterLimit`超えは面取り・まっすぐ続くのは出さない）・四角の端の2点。形の項目が足りない要素・輪郭（`compoundPath`は1つでもあれば全体）・有限でない座標は点を出さず例外も投げない。先頭の責務定義とJSDocに、使うのは外枠の計算だけ・Canvasの規則・`resolveStrokeCapJoinUse`と同じ規則・長さ0と向きの扱い・外側のへこんだ角の先も入れることを書いた。
    *   `js/io/SpriteSerializer.js`：`StrokeTipGeometry`をimportし、`#computeBounds`で`outset > 0`（内側は0なので足さない。`includeStroke`が偽・線なしも`outset`が0）のとき`listStrokeTipPoints(element, outset, resolveElementStrokeCap(..), resolveElementStrokeJoin(..))`の点で外枠を広げる。`#computeBounds`・`computeShapesBounds`のJSDoc（残る近似に直す・複合パスの違いの文に端・角を足す）、`SHAPE_RANGE_BY_KIND`の手順に②'を足した。
    *   テスト：`test/io/SpriteSerializer.strokeTips.test.js`（新規。23件。とがった角の先・面取り／丸い角・`miterLimit`（12°入る・11°入らない）・閉じたパスの最後→最初のつなぎ目・内側は足さない・外側（倍の幅）と中央・縦横の四角は今と同じ・長さ0の区間・四角の端（直線・今の曲線・回した弧・同じ点の線）・複合パスは一番下の図形の値・線なし・線を含まない外枠・`computeShapesBounds`＝`serialize`の`bounds`・8種類の図形で`getStrokeCapJoinUse()`と外枠の一致）。
    *   期待値を手で直した既存テスト（`test/io/SpriteSerializer.test.js`。観点は変えず新しい外枠の値に直した）：①「閉じたパスの「曲線に」…外枠が形を囲む」：閉じたパスは始点(0,0)の継ぎ目（内側45°）の先が左へ`2√2`、終点(120,120)の継ぎ目（内側45°）の先が下へ`2√2`出る（開いたパスは変わらない）。②「線を含む外枠は、回した楕円の形の範囲を線の太さの半分だけ広げる」：closed:trueの偽の弧（半楕円＋弦）の両端の継ぎ目（内側90°）の先`始点−(2√2,0)`・`終点+(0,2√2)`が左・下に出る。`node --test`は4839件全合格、`node tools/check-rules.js`は違反0件。

### タスク16: 直前に使った値に端・角（初期は切り落とし・とがった角）を足し、新しく描く図形へ当てる
*   **指示** :
    *   typedef`NewShapeStyle`に`@property {string} strokeCap 線の端（'butt'|'round'|'square'。全図形に当たる）`・`@property {string} strokeJoin 線の角（'miter'|'round'|'bevel'。全図形に当たる）`。`DEFAULT_NEW_SHAPE_STYLE`に`strokeCap: 'butt'`・`strokeJoin: 'miter'`（JSDocに「線の端・角の初期は切り落とし・とがった角（今までの描き方と同じ。保存しない。ページを開き直すと初期値）」を番号付きの太さの定義の一覧の外に書く）。`NEW_SHAPE_STYLE_KEYS`（8つ）・`SHAPE_STYLE_KEYS`（6つ）に`'strokeCap'`・`'strokeJoin'`を足す。`#toShapeStyle`の戻り値に`strokeCap`・`strokeJoin`。
    *   `#assignShapeStyle`：`strokeCap`・`strokeJoin`は条件なしで代入する（全図形が持つ。線の位置だけが選べる図形に限られる）。JSDocに書く。
    *   typedef`ShapeStyleChange`の`style`の型、`startDraft`・`replaceDraft`・`updateNewShapeStyle`（受理するキーが8つ）・`updateShapeStyles`・`#toShapeStyle`・クラスのJSDoc（共通プロパティのスタイル6つ。線の位置は選べる図形だけ、端・角は全図形）を直す。値は検証しない（今のまま）。
    *   テスト（`VectorModel.style.test.js`・`VectorModel.replaceDraft.test.js`に足す）：既定の直前に使った値に`strokeCap: 'butt'`・`strokeJoin: 'miter'`／`updateNewShapeStyle({ strokeCap, strokeJoin })`で変わり、作成途中の直線・四角へも当たる／`startDraft`の5種類すべてに直前に使った値の端・角が当たる／`replaceDraft`に開いたパス・閉じたパスを渡すと直前に使った値になる（元の値ではない）／`updateShapeStyles`で四角・直線へ端・角が入る。
    *   直前に使った値の全体（`getNewShapeStyle()`の期待値の文字通りのオブジェクト）を丸ごと比べて落ちた期待値に`strokeCap`・`strokeJoin`を足す（観点は変えない）。
*   **作業内容** :
    *   `js/core/VectorModel.js`：`NewShapeStyle`に`strokeCap`・`strokeJoin`、`DEFAULT_NEW_SHAPE_STYLE`に`'butt'`・`'miter'`（JSDocに初期値・保存しないことを番号付き一覧の外に記載）、`NEW_SHAPE_STYLE_KEYS`（8つ）・`SHAPE_STYLE_KEYS`（6つ）に追加、`#toShapeStyle`の戻り値に追加、`#assignShapeStyle`は端・角を条件なしで代入（JSDoc記載）。`ShapeStyleChange`・`startDraft`・`replaceDraft`・`updateNewShapeStyle`・`updateShapeStyles`・`#toShapeStyle`・クラスのJSDocを直した。
    *   テスト：`test/core/VectorModel.style.test.js`（既定値の期待値を直し、`updateNewShapeStyle`の端・角と作成途中の直線・四角、`startDraft`の5種類、`updateShapeStyles`の3件を追加）、`test/core/VectorModel.replaceDraft.test.js`（開いた・閉じたパスが直前に使った値になる1件を追加）。
    *   期待値を直した既存テスト：`test/edit/ShapeStyleEditor.test.js`（`getNewShapeStyle()`の丸ごと比較13か所に`strokeCap: 'butt', strokeJoin: 'miter'`を足しただけ）。`node --test`は4843件全合格、`node tools/check-rules.js`は違反0件。

### タスク17: オプションバーの表示内容・値の受理・スポイトの取り込みに端・角を足す（`StylePanelRules`）
*   **指示** :
    *   `StylePanelRules`：
        *   非公開`STROKE_CAP_VALUES = Object.freeze(['butt', 'round', 'square'])`・`STROKE_JOIN_VALUES = Object.freeze(['miter', 'round', 'bevel'])`（JSDoc：`shapes/StrokeCapJoin.js`の値に合わせる別の定義。`edit/`は`shapes/`をimportできない。一致は`test/shapes/StrokeCapJoin.agreement.test.js`（タスク19））。`export function isStrokeCap(value)`・`isStrokeJoin(value)`。
        *   `export function selectStrokeCapShapes(shapes)`・`selectStrokeJoinShapes(shapes)` → 新しい配列：`shape.getStrokeCapJoinUse().cap`／`.join`が真の図形だけ（JSDoc：`edit/`で「端が効く図形」「角が効く図形」を読む唯一の箇所。判定は`shapes/StrokeCapJoin.js`の`resolveStrokeCapJoinUse`が図形の共通メソッドで出す結果を読むだけで、種別・`isFillable()`から決め直さない）。
        *   typedef：`StrokeOptionsView`に`@property {StrokeOptionView} cap - 線の端の欄`・`join - 線の角の欄`。`PanelNewShapeStyle`に`strokeCap`・`strokeJoin`。`StyleApplication`に`@property {string} [strokeCap]`・`[strokeJoin]`（`isStrokeCap`・`isStrokeJoin`が真のときだけ当てる。当てる処理はタスク18の`ShapeStyleEditor.applyStyle`）。
        *   非公開の関数（例：`buildEffectiveOptionView(targetShapes, effectiveShapes, key, newShapeValue, accepts)`）で、2章「要件1」の押せる/押し込みの判定を求め、`buildStylePanelView`の両方の分岐の`strokeOptions`に`cap`（`selectStrokeCapShapes`・`'strokeCap'`）・`join`（`selectStrokeJoinShapes`・`'strokeJoin'`）を足す。`position`（`buildPositionOptionView`）は変えない。JSDocに判定を書く。
        *   `sampleStyleFromShape`：`style.strokeCap = shape.strokeCap`・`style.strokeJoin = shape.strokeJoin`を常に入れる。JSDocの「読むのは…」を直す（`ShapeStyleEditor.applyStyle`はタスク18までこの2つのキーを読まず無視するので、スポイトは今のまま働く）。
        *   先頭の責務定義に「線の端・角の値の受理」と欄の値の算出（線の位置・端・角）を足す（3行以内）。`buildStylePanelView`のJSDocの「読むのは…」に`strokeCap`・`strokeJoin`・`getStrokeCapJoinUse()`を足す。
    *   `ShapeStyleEditor`・`StyleEyedropper`のコードはこのタスクでは変えない（タスク18。`getPanelView`は今のまま`buildStylePanelView`を呼ぶので、表示内容に`strokeOptions.cap`・`join`が加わる）。
    *   テスト：
        *   `StylePanelRules.test.js`：`isStrokeCap`・`isStrokeJoin`、`selectStrokeCapShapes`・`selectStrokeJoinShapes`（5種類の図形・頂点2つ・3つのパス）、`buildStylePanelView`の`strokeOptions.cap`・`join`（選んでいない＝直前に使った値／四角だけ＝端は`{null, true}`・角は四角の値／直線だけ＝端は直線の値・角は`{null, true}`／四角と直線の混在＝端は直線・角は四角の値で決める／効く図形の値がそろわない＝`null`／円だけ＝両方`{null, true}`／弧だけ＝端だけ押せる／頂点3つの開いたパス＝両方押せる）、`sampleStyleFromShape`（閉じた図形・開いた線とも端・角あり）。表示内容を丸ごと比べる期待値に`cap`・`join`を足す。
        *   ほかのテスト（例：`ShapeStyleEditor.test.js`の`getPanelView`の期待値、スポイトの取り込み値の期待値）で表示内容・取り込み値を丸ごと比べて落ちたものは、`cap`・`join`／`strokeCap`・`strokeJoin`を足す直しだけ（観点は変えない）。
        *   偽の図形を`buildStylePanelView`・`getPanelView`へ渡して落ちるテストがあれば、偽の図形に`getStrokeCapJoinUse`を足す直しだけをし、詳細作業内容に列挙する。
*   **作業内容** :
    *   `js/edit/StylePanelRules.js`：非公開`STROKE_CAP_VALUES`・`STROKE_JOIN_VALUES`（`shapes/StrokeCapJoin.js`に合わせる別の定義のJSDoc付き）、`isStrokeCap`・`isStrokeJoin`、`selectStrokeCapShapes`・`selectStrokeJoinShapes`（`getStrokeCapJoinUse().cap`／`.join`が真の図形）、非公開`buildEffectiveOptionView`・`buildStrokeOptionsView`を足し、`buildStylePanelView`の両分岐の`strokeOptions`に`cap`・`join`を足した（`position`は変えていない）。`sampleStyleFromShape`は`strokeCap`・`strokeJoin`を常に入れる。typedef（`StrokeOptionsView`・`PanelNewShapeStyle`・`StyleApplication`）・先頭の責務定義・関連JSDocを直した。`ShapeStyleEditor`・`StyleEyedropper`は変えていない。
    *   テスト：`test/edit/StylePanelRules.test.js`に`isStrokeCap`・`isStrokeJoin`、`selectStrokeCapShapes`・`selectStrokeJoinShapes`（8種類の図形）、`strokeOptions.cap`・`join`の8観点、`sampleStyleFromShape`の端・角を足し、`NEW_STYLE`等の期待値を直した。期待値だけ直した既存テスト：`test/edit/ShapeStyleEditor.test.js`（`getPanelView`の`strokeOptions`に`cap`（四角のため`{null, true}`）・`join`を足した1か所）。偽の図形を使うテストは無かった。`node --test`は4856件全合格、`node tools/check-rules.js`は違反0件。

### タスク18: オプションバーでの変更とスポイトの反映に端・角を足す（`ShapeStyleEditor`・`StyleEyedropper`）
*   **指示** :
    *   `ShapeStyleEditor`：タスク17の`isStrokeCap`・`isStrokeJoin`・`selectStrokeCapShapes`・`selectStrokeJoinShapes`をimportに足す。
        *   `setStrokeCap(cap)`・`setStrokeJoin(join)` → `boolean`：2章「要件6」のとおり（非公開の共通の処理にまとめてよい）。JSDocに、押せる欄なら反映先すべてへ当てること（効かない図形にも値を保つ）を書く。
        *   `applyStyle`：`hasCap = isStrokeCap(style.strokeCap)`・`hasJoin = isStrokeJoin(style.strokeJoin)`。どの項目も無ければ`false`。反映先があれば反映先すべての`styleById`へ端・角を足し（色・太さ・線の位置と同じ1件）、直前に使った値へも写す。JSDocを直す。
        *   先頭の責務定義は変えない（3行以内を保つ）。クラスのJSDocの「図形の共通プロパティのスタイル4つ」を6つにし、「端・角の反映先は反映先すべて（`setStrokeCap`・`setStrokeJoin`は欄が押せるときだけ）」を書く。`getPanelView`は今のまま。
    *   `StyleEyedropper`：コードは変えない。クラスのJSDocの「取り込む項目」に、線の端・角は手本の種類によらず取り込むこと（`sampleStyleFromShape`）、複合パスは`compound.style`の端・角を書く。
    *   テスト：
        *   `ShapeStyleEditor.test.js`：`setStrokeCap`（直線を選んで1件の取り消しで戻る・直前に使った値も変わる／四角と直線の混在は両方に入る（四角も値を保つ）／四角だけは`false`で何も変えない／選んでいないと直前に使った値だけ（記録しない）／不正な値は`false`）、`setStrokeJoin`（同じ観点。円だけ・直線だけは`false`、四角は入る）、`applyStyle`の端・角（閉じた図形にも開いた線にも当たる・キーなし・不正な値は変えない）、`resetColors`（`D`）で端・角が変わらない。
        *   `StyleEyedropper.test.js`：四角（端`round`・角`bevel`）の手本で、選んでいる直線と直前に使った値へ両方当たる／直線の手本で選んでいる四角に当たる／複合パスの手本は一番下の図形の値。
        *   `CompoundStyle.test.js`・`EditableTargets.style.test.js`：複合パスの中の図形を選んで`setStrokeCap`・`setStrokeJoin`すると一番下の図形へ入る（押せるかは一番下の図形で決まる）、ロック・非表示の図形は変わらない。
        *   このタスクの変更で落ちたテストの期待値は、`strokeCap`・`strokeJoin`を足す直しだけ（観点は変えない）。
*   **作業内容** :
    *   `js/edit/ShapeStyleEditor.js`：`isStrokeCap`・`isStrokeJoin`・`selectStrokeCapShapes`・`selectStrokeJoinShapes`をimport。`setStrokeCap`・`setStrokeJoin`を足し、非公開`#setCapOrJoin(key, value, accepts, selectEffective)`にまとめた（冒頭`#finishColorEdit`→受理しない値は`false`→反映先があれば効く図形が0なら`false`、あれば反映先すべてへ`#recordEdit`1件→`updateNewShapeStyle`）。`applyStyle`は`hasCap`・`hasJoin`（`isStrokeCap`・`isStrokeJoin`）を足し、反映先すべて（効く・効かないによらず）の`styleById`へ入れ、直前に使った値へも写す（どの項目も無ければ`false`）。クラスのJSDocを「共通プロパティのスタイル6つ」にし、端・角の反映先の決まりを書いた。先頭の責務定義は変えていない。`getPanelView`は変えていない。
    *   `js/edit/StyleEyedropper.js`：JSDocだけ（取り込む項目に端・角と複合パスの`compound.style`の端・角を足した）。
    *   `js/edit/StylePanelRules.js`（指示の注意2）：`sampleStyleFromShape`のJSDocの一時的な括弧書き「（`ShapeStyleEditor.applyStyle`はタスク18までこの2つのキーを読まず無視する）」を「（`ShapeStyleEditor.applyStyle`が反映先すべてと直前に使った値へ当てる）」に直した。ほかの箇所は変えていない。
    *   テスト：`test/edit/ShapeStyleEditor.test.js`（`setStrokeCap`5件・`setStrokeJoin`4件・`applyStyle`の端・角2件・`resetColors`1件を追加）、`test/edit/StyleEyedropper.test.js`（四角の手本→直線・直前に使った値／直線の手本→四角の2件）、`test/edit/CompoundStyle.test.js`（複合パスの端・角3件）、`test/edit/EditableTargets.style.test.js`（ロック・非表示の図形は変わらない3件）。既存テストの期待値の直しは無かった。`node --test`は4876件全合格、`node tools/check-rules.js`は違反0件。

### タスク19: 受理する値の一覧の一致テストを置く（`StrokeCapJoin.agreement.test.js`）
*   **指示** :
    *   `StrokeCapJoin.js`（コメントだけ）：先頭のJSDocの「受理する値の一覧の正本」の文に「一致は`test/shapes/StrokeCapJoin.agreement.test.js`で確かめる」を足す。
    *   テスト`test/shapes/StrokeCapJoin.agreement.test.js`（新規）：`STROKE_CAP`・`STROKE_JOIN`の各値について、`StylePanelRules.isStrokeCap`・`isStrokeJoin`（タスク17）が真／`SpriteSerializer.resolveElementStrokeCap`・`resolveElementStrokeJoin`（タスク12）が同じ値／書き出したJSの`draw`（タスク14の`DRAW_SOURCE`の`strokeOutline`。`CodeExporter.toModuleText`の結果を`data:`のURLでimportし、記録する偽のctxで描く。補助関数はファイル内に書く）がその要素でその値を`lineCap`・`lineJoin`に設定する。受理しない値（`'Round'`・`null`・`undefined`・相手の値）は`resolveStrokeCap`・`resolveStrokeJoin`・`resolveElementStroke*`が初期値、`isStroke*`が偽、書き出したJSの`draw`が初期値を設定する。
    *   ソースのコードは変えない（テストのためにソースを変えない）。
*   **作業内容** :
    *   `js/shapes/StrokeCapJoin.js`：先頭のJSDocの「受理する値の一覧の正本」の段落の末尾に「一致は`test/shapes/StrokeCapJoin.agreement.test.js`で確かめる。」を足しただけ（コードは変えていない）。
    *   `test/shapes/StrokeCapJoin.agreement.test.js`（新規）：端・角それぞれ、(1)正本の各値を`StylePanelRules.isStroke*`が真・`resolveElementStroke*`が同じ値・書き出したJSの`draw`が線を描く前に同じ値を`lineCap`／`lineJoin`へ設定、(2)受理しない値（`'Round'`・`''`・`null`・`undefined`・`0`・`true`・`{}`・相手の値）は正本の`resolveStroke*`・`resolveElementStroke*`・書き出したJSが初期値、`isStroke*`が偽。書き出したJSは`CodeExporter.toModuleText`の結果を`data:`のURLでimportし、記録する偽のctx（補助関数`exportedCapJoin`、ファイル内）で`Line`の描画要素1つを描いて確かめる。4件。`node --test`全合格、`node tools/check-rules.js`違反0件。

### タスク20: 線の設定の小パネルに「線の端」「線の角」の欄を足す（画面・配線）と`isOpen()`を消す
*   **指示** :
    *   `index.html`：小パネルの`data-stroke-option="position"`の欄の後に、2章「要件1」のとおり`cap`・`join`の欄を足す（欄の直前の手順のHTMLコメントは変えない。CSSは足さない）。
    *   `main.js`：7.7.の`onOptionSelect`に`cap`・`join`の2行を足す（2章「要件1」の配線）。
    *   `palette/StrokeSettingsPanel.js`：`isOpen()`メソッドを消し、コンストラクタのJSDocの「`isOpen()`・`close()`は`false`」を「`close()`は`false`」に直す（ほかに`isOpen`の記述があれば同じく直す）。
    *   テストは置かない（DOMの部品・配線）。`node --test`・`node tools/check-rules.js`が通ること。
*   **作業内容** :
    *   `index.html`：小パネルの`position`の欄の後に`data-stroke-option="cap"`（線の端。`butt`・`round`・`square`、アイコン`切`・`丸`・`四`）と`join`（線の角。`miter`・`round`・`bevel`、アイコン`尖`・`丸`・`面`）の欄を、位置の欄と同じ形で足した（手順のコメント・CSSは変えていない）。
    *   `js/main.js`：7.7.の`onOptionSelect`に`cap`・`join`の2行（`setStrokeCap`・`setStrokeJoin`）を足した。
    *   `js/palette/StrokeSettingsPanel.js`：`isOpen()`を消し、コンストラクタのJSDocを「`close()`は`false`」に直した（ほかに`isOpen`の記述は無い）。
    *   テストは置いていない。`node --test`・`node tools/check-rules.js`の結果は下記の実行のとおり。

### タスク21: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **指示** :
    *   2章「開発資料の更新予定」の各項目（と各タスクで追記された項目）を、資料冒頭の記載基準に従って反映する。`import-rules`の表は変えない。
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`：1章`shapes/`の行に`StrokeCapJoin`、`edit/`の行を「スタイル6つ（線の色・太さ・線の位置・線の端・線の角・塗りの色）」に直した。2章「責務の持ち主」に2行（端・角が効くかの判定→`resolveStrokeCapJoinUse`だけ、線を含む外枠の求め方→`#computeBounds`だけ）を足した。`import-rules`の表・3章の「無い機能・やらないこと」は変えていない（端・角の選択の行は無かった）。各タスクで追記された更新予定は無かった。

## 5. 懸念事項・要確認ポイント
*   **共通メソッドの追加**：端・角が効くかを`edit/`へ出すため、図形クラスの共通メソッド契約に`getStrokeCapJoinUse`（第21メソッド）を足す。本体は5クラスとも`resolveStrokeCapJoinUse(this)`の1行で、判定は`StrokeCapJoin.js`の1か所。呼ぶたびに`toDrawElement()`を作るので、表示の同期（`model.onChange`のたび）で選んでいる図形の数だけ描画要素を作る。多数の図形を選んでドラッグするときの重さは目視で確かめてほしい。
*   **複合パスの端の欄**：要件3のとおり、端・角の欄の押せる/押し込みは一番下の図形で決める。一番下が閉じた図形で、上に開いた線がある複合パスでは、開いた輪郭の端は描画に効く（一番下の図形の端で描く）が、端の欄は押せない（一番下の図形が開いた線でないため）。線の位置の今の扱い（一番下が開いた線なら中央）と同じ読み替えの結果として扱う。
*   **外枠の残る近似（要件5）**：
    *   長さ0の区間（点がすべて同じ区間）は除いて、残った区間のつなぎ目・両端で求める。向きはベクトルの長さがちょうど0のときだけ「決まらない」とし（ごく短い区間・ほぼ重なる制御点でも向きを使う）、Canvasの実装の細部と違うことがある。
    *   すべて同じ点の線（長さ0のサブパス）の四角の端は、今の広げ方（太さの半分ずつ四方）に収まる軸に沿った四角として扱い、点を足さない（Canvasが回った四角を描く実装では、わずかにはみ出し得る）。
    *   外側の線のへこんだ角のとがった先は`clip`で切れて見えないが、外枠には入れる（実際より大きくなることがある。保守的な値）。
    *   複合パスの`ellipse`の輪郭の前の`moveTo`（始点と同じ点）は長さ0の区間として扱う。
    *   `computeShapesBounds`（ステータスバーの大きさ・整列と分布）は図形ごとの描画要素から求めるため、複合パスの中で端・角が一番下の図形と違う図形があると、書き出しの`bounds`とわずかに違い得る（線の太さ・線の位置の今の扱いと同じ）。
    *   `miterLimit`の境目（ちょうど10）は「超えたら面取り」として入れる。Canvasの実装の丸めで境目の近くの見え方が違い得る。
*   **タスク15で気づいたこと**：①`Ellipse`の弧は`closed:false`（`toDrawElement`）で、弦を描かないため弧の角は無い（`resolveStrokeCapJoinUse`の角＝偽と一致）。偽の弧（`closed:true`）を使う既存テストでは弦との継ぎ目の先が外枠に入る。②`compoundPath`は要素の`strokeCap`・`strokeJoin`をすべての輪郭へ当てる（一番下の図形の値）。③`listStrokeTipPoints`の`halfWidth`は外側の線では太さの全部（`strokeOutset`の値そのまま）。
*   **今までの絵の外枠が変わる**：斜めのとがった角がある図形は、線を含む外枠（書き出しの`bounds`・ステータスバーの大きさ・整列と分布・表示を図形に合わせる）が少し大きくなる（要件5の発注者の決定どおり）。`asset/sprite/`のアイコンのJSは書き出し直さない（`bounds`は書き出した時の値のまま）。
*   **`MIGRATIONS`は変えない**：版5以前の作業データに手で`strokeCap`・`strokeJoin`のキーを書いた場合は、そのまま読む（受理しない値ならその図形は読み飛ばし）。エディタが版5以前にキーを書くことは無い。
*   **受理する値の一覧の写し**：正本（`shapes/StrokeCapJoin.js`）のほかに、`io/SpriteSerializer.js`・`io/CodeExporter.js`の`DRAW_SOURCE`・`edit/StylePanelRules.js`の3か所に別の定義がある（importできないため）。`test/shapes/StrokeCapJoin.agreement.test.js`で一致を確かめる。
*   **`core/CompoundPathRenderer.js`は端・角を検証しない**：`style`の値（一番下の図形の値）をそのまま`ctx`へ当てる。`style`を手で組み立てた場合に受理しない値があると、Canvasは代入を無視して直前の値（中央の後は`butt`・`miter`）のまま描く。
*   **描画の目視の確認**：丸い端・丸い角・四角の端・面取りの見た目、内側では出っ張った角の違いが見えないこと・外側では見えること（要件2）、拡大してもなめらかなこと、端・角を変えた図形のサムネイル・書き出したJSの`draw`・PNG出力・開き直しの見た目、ハンドル・ホバーの強調・選択の枠の見た目が変わらないこと、小パネルの欄の仮のアイコン（`切`・`丸`・`四`・`尖`・`丸`・`面`）と押せない見た目・小パネルが画面に収まること（1280px幅）は、テストプレイで見る。
*   **PNG出力の範囲**：線を含まない外枠のままなので、とがった先・四角の端が範囲の端で切れることがある（要件5の発注者の決定どおり）。
*   **計画時に【関係する範囲】の外で読んだもの**：`_log/res/261204_2210_RES_Phase15-02_Stroke_Position.md`（REQの指示「線の位置（Phase 15-02）の同じ表と比べる」ため、道筋の表・設計・各タスクの記録を読んだ）、`tools/check-rules.js`の先頭（新しいファイル・importが検査を通るかの確認）、`js/wiring/DisplayWiring.js`の`computeShapesBounds`の使い道（grepのみ。外枠の変更の影響の確認）、`js/edit/CanvasLibrary.js`・`js/palette/CanvasPalette.js`・`js/palette/ColorPickerDialog.js`の`isOpen`（grepのみ。`StrokeSettingsPanel.isOpen()`の呼び出しが無いことの確認）、`js/`・`index.html`の`lineCap`・`lineJoin`・`miterLimit`の代入（grepのみ。戻す値を決めるため）、`test/`の該当ファイルの記録する偽のctxの書き方（grep。既存のテストが`lineCap`・`lineJoin`を記録するかの確認）。
*   **タスク18で気づいたこと**：`applyStyle`は端・角を効く図形かの判定をせず反映先すべてへ当てる（`setStrokeCap`・`setStrokeJoin`は欄が押せるとき＝効く図形が1つ以上のときだけ）。スポイトで開いた線の手本の端を、閉じた図形だけの選択に当てても入る（値を保つ設計どおり）。

*   **テストプレイ**：発注者が確認し OK（2026-12-05）。
