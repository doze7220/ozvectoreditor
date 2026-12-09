# RES: 作業計画・作業レポート (Phase 17-05) : パスに変換
* 参照元REQ: `./_log/req/261208_1825_REQ_Phase17-05_Convert_To_Path.md`

## 1. 作業目的
四角・円・弧・直線を、ヒゲで曲げられるパスに変えられるようにする（REQ 要件1〜4）。メニューバーの「パス」に「パスに変換」を足し（区間を消すの次。キーなし・オプションバーのボタンなし）、選択中で変えられる四角・円・弧・直線をまとめて同じ見た目のパスへ置き換える。1回の変換が取り消し／やり直しの1件。
読み替えの式は1か所に置く：四角・直線は今の`PathVertexRules.outlineSourceOf`、弧は今の結合の読み替え`PathJoinRules.chainSourceOf`をそのまま使う。円は新しく式が要るので、弧の式と係数`QUARTER_ELLIPSE_BEZIER_K`を新しい共通の関数のファイル`js/shapes/EllipseBezier.js`へ移し、円と弧が同じ係数・同じ輪郭の読み方を共有する。行の値（名前・表示・ロック・不透明度・並び・フォルダ・複合パス／切り抜きの中の位置）は、図形の一覧の行を保ったまま図形だけを差し替える`VectorModel.replaceShapesKeepingIds`で保つ。作業データ・書き出しの形式と版は変えない。

*   **着手の時点の前提の確かめ（本書の作成時にソースで確かめた。相違なし）**：
    *   区間は`'line'`・`'bezier'`だけ（`Path.js`の`SEGMENT_KIND_LINE`・`SEGMENT_KIND_BEZIER`）。作業データの版は8（`DocumentSerializer.js`の`CURRENT_DOCUMENT_VERSION = 8`）。曲線の図形クラス（`Curve`）は無く（`ShapeFactory`の先頭：curveのツールはパスを作る）、角の印`corners`は版7→8の移行の中にしか無い。点の種類の判定は`BezierHandle.isSmoothAnchor`だけ。
    *   頂点の選択でパスのヒゲを引ける（`Path.createWithBezierHandle`）。点の切り替え（しまう・引き出す）は`PathVertexEditor.retractAnchorAt`・`beginAnchorPull`ほか（`AnchorConvertRules`）。四角・円・弧・直線は`getBezierHandles`が空配列・`createWithBezierHandle`が`null`。
    *   ペン・曲線ツールで描いた線はパス（`ShapeFactory`で`'line'`は`create: null`の読み込み専用）。
    *   【前提（今の実装）】の各項（`Path`のコンストラクタの引数9個・共通メソッドの契約23・四角の4頂点と`outlineSourceOf`の読み替え・円／弧の`points`の約束と`arcChainSourceOf`・円の式が無いこと・線の位置の持ち方・メニュー「パス」の項目）も、ソースのとおり。

## 2. アーキテクチャ設計

### 要件1: 操作の置き場（メニュー「パス」の「パスに変換」）
*   **項目の定義**：`core/MenuItemRules.js`の`MENU_DEFINITIONS`の`path`メニューの`deleteSegments`の次に`item('convertToPath', 'パスに変換', null, null, undefined, { command: 'convertToPath' })`を足す（キーなし＝`keyLabel`・`keyAction`は`null`。区切りの位置は変えない）。
*   **押せるか**：照会の値の組`MenuItemFacts`に`canConvertToPath`（boolean）を足し、`resolveMenuItemStates`の`enabledById`に`convertToPath: facts.canConvertToPath === true`を足す。判定の中身は持たない（下の照会の結果を当てるだけ）。
*   **照会を集める**：`wiring/MenuBarWiring.js`のオプションに`pathConvertEditor`（`canConvert()`の照会）を足し、`#collectFacts`で`canConvertToPath: pathConvertEditor.canConvert()`を集める（集めるだけで判定しない）。
*   **押したときの処理**：`main.js`の`commands`に`convertToPath`を足す。中身は`performPathConvert()`（ドラッグ中なら何もせず`false`、それ以外は`pathConvertEditor.convertSelected()`の結果を返す。`performPathSplit`と同じ受理の形）。`main.js`は判定・計算を書かない。
*   **変える図形の判定（どの図形を変えるか・押せるか）**は`shapes/PathConvertRules.js`（規則）と`edit/PathConvertEditor.js`の照会`canConvert()`に置く。`main.js`・`palette/`・`MenuBarWiring`には書かない。
*   オプションバー・キーの対応表（`KeyboardShortcuts`）・`index.html`には何も足さない。

### 要件2: 変換（読み替えの式の置き場と、点の並び）
*   **楕円の4分の1の式の置き場（新規：`js/shapes/EllipseBezier.js`。共通の関数のファイル）**
    *   今`PathJoinRules.js`の非公開の`QUARTER_ELLIPSE_BEZIER_K`と`arcChainSourceOf`の中にある式（楕円の4分の1を3次ベジェ1つで表す係数と、頂点・引っ張る点の求め方）を、このファイルへ移す。円の式もここに足し、円と弧が同じ係数・同じ輪郭の読み方`P(t) = 中心 + u·cos t − w·sin t`（`u = points[1] − points[0]`・`w = points[2] − points[0]`）を共有する（REQ「読み替えの式は1か所」）。
    *   何もimportしない（`Path.js`の区間の種類の語も知らない。区間の値への組み立ては使う側が行う。`BezierHandle.js`と同じ扱い）。状態を持たない。引数を書き換えない。
    *   公開する関数（どちらも引数は円・弧の`toJSON()`の`points`（`[0]`中心・`[1]`・`[2]`だけを読む。`[3]`・`[4]`は読まない））：
        *   `arcBezierChain(points)` → `{ points: [P(π), P(3π/2), P(2π)], controls: [{control1, control2}, {control1, control2}] }`（開いた並び。区間2つ）。
        *   `circleBezierChain(points)` → `{ points: [P(0), P(π/2), P(π), P(3π/2)], controls: [4つ] }`（閉じた並び。`controls[3]`は`P(3π/2)`→`P(0)`の区間）。
    *   式（非公開の補助で1か所にする）：中心からのずれを`d0 = u`・`d1 = −w`・`d2 = −u`・`d3 = w`（符号を変えるだけ）、4つの点を`Qi = 中心 + di`（`Qi = P(i·π/2)`）とする。`Qi`→`Qj`（`j = (i + 1) % 4`）の区間の引っ張る点は`control1 = Qi + k·dj`・`control2 = Qj + k·di`（`k = QUARTER_ELLIPSE_BEZIER_K = 4(√2 − 1)/3`）。弧は`Q2→Q3→Q0`、円は`Q0→Q1→Q2→Q3→Q0`。
    *   **弧の結果は今の`arcChainSourceOf`と1ビットも変えない**：今の式は「点を先に求めてから`k`倍のずれを足す」順（`startX = xc − ux`、`control1.x = startX + k * wx`、`control2.x = apexX − k * ux`…）。上の式は`Q2 = xc + (−ux)`・`control2.x = apexX + k * (−ux)`で、IEEEの符号反転は正確なので同じ値になる。座標の計算は`x`・`y`ごとに今と同じ順で書く（`(apex − 中心)`のように点から中心を引き直して`w`を作らない。引き直すと丸めで値が変わる）。今の`PathJoinRules`のテストが変更なしで通ることで確かめる。
    *   係数のJSDoc（両端と中点がちょうど楕円に乗る・接線の向きが同じ・ずれは外側へ最大で半径の約0.027%・アフィン変換で保たれる）は今の文を移す。
*   **`PathJoinRules.js`の変更**：`QUARTER_ELLIPSE_BEZIER_K`を消し、`arcChainSourceOf`は`arcBezierChain(data.points)`の結果を`{ type: 'path', points, closed: false, segments: [{ kind: SEGMENT_KIND_BEZIER, control1, control2 } ×2], strokeColor, strokeWidth, fillColor, ...strokeCapJoinEntry(data), ...fillGradientEntry(data) }`へ組み立てるだけにする（キーの順・値は今と同じ）。JSDocの「楕円の4分の1の近似の式の唯一の箇所」「`QUARTER_ELLIPSE_BEZIER_K`」の記述は`EllipseBezier`を指すように直す。`chainSourceOf`の入口・ふるまいは変えない。
*   **変換の規則（新規：`js/shapes/PathConvertRules.js`。規則のファイル。`edit/`から使う）**
    *   `isPathConvertibleShape(shape)`：`shape.type`が`'rect'`・`'circle'`・`'arc'`・`'line'`のどれかなら真（`type`だけを読み、`toJSON()`を呼ばない。`PathVertexRules.isAnchorToolShape`と同じ形）。パス・ほかは偽。
    *   `buildConvertedPath(shape)`：変換できる図形なら同じ見た目の新しい`Path`（`id`は`null`）、それ以外は`null`。引数を書き換えない。中身は非公開の`convertedSourceOf(data)`（`data = shape.toJSON()`）で「パスの図形データの形」（`PathVertexRules`の`OutlineSource`と同じ形）を得て、`new Path(source.points, source.closed, source.strokeColor, source.strokeWidth, source.fillColor, source.segments, source.strokePosition, strokeCapJoinEntry(source), source.fillGradient)`で作る（`PathVertexRules.planVertexInsertion`の組み立てと同じ並び）。
    *   `convertedSourceOf(data)`の振り分け（式を写さない）：
        *   `'rect'`・`'line'` → `outlineSourceOf(data)`（四角＝閉じた4点・直線の区間4つ、直線＝開いた2点・直線の区間1つ。「四角は閉じた4つの直線の区間」の唯一の定義箇所をそのまま使う）。
        *   `'arc'` → `chainSourceOf(data)`（今の結合の読み替えと同じ：頂点3つ・曲線の区間2つの開いたパス）。
        *   `'circle'` → 非公開の`circleSourceOf(data)`：`circleBezierChain(data.points)`の結果を`{ type: 'path', points, closed: true, segments: 4つの{ kind: SEGMENT_KIND_BEZIER, control1, control2 }, strokeColor, strokeWidth, fillColor, ...strokePositionEntry(data.strokePosition), ...strokeCapJoinEntry(data), ...fillGradientEntry(data) }`へ組み立てる（式は`EllipseBezier`だけ。ここは組み立てだけ）。
    *   `planPathConversion(shapes)`：渡された図形の並びのうち`isPathConvertibleShape`が真のものごとに`{ targetId: shape.id, shape: buildConvertedPath(shape) }`を並びの順で返す（変換できない図形は入れない。空なら空配列）。
    *   変換できる図形・点の並び・引き継ぐ値（下の表の図形の側の行）は、このファイルの先頭とJSDocに書く（REQ「ソースのコメント」）。
*   **点の並び（REQ 要件2の決定のとおり）**：
    | 元 | 結果のパス | 点 | 区間 | 点の種類 |
    |---|---|---|---|---|
    | 四角 | 閉じた | 4点（四角の4頂点`points[0..3]`の順。回転・反転してもその4点） | 直線×4 | すべて角（ヒゲなし） |
    | 円 | 閉じた | 4点（`P(0)`・`P(π/2)`・`P(π)`・`P(3π/2)`） | 曲線×4 | 4点ともなめらか（`isSmoothAnchor`が真） |
    | 弧 | 開いた | 3点（始点`P(π)`・頂上`P(3π/2)`・終点`P(2π)`） | 曲線×2 | 頂上はなめらか（両端は開いた線の端） |
    | 直線 | 開いた | 2点（始点・終点） | 直線×1 | 端 |
*   円・弧のずれは今の弧の結合と同じ係数で、半径の約0.03%以内（係数のJSDoc）。回転・反転・縦横別に伸ばした（`u`・`w`が直交しない・長さが違う）円・弧も、点の約束から読むので見た目のまま（3次ベジェはアフィン変換で保たれる）。
*   変換の後は`Path`なので、頂点の選択でヒゲを引ける（円の点はヒゲを持つ）。四角の角は点の切り替えで引き出せる（`AnchorConvertRules`はパスだけを受ける）。四角・円・弧としての直し方は、図形が`Path`になるので働かなくなる（何も足さない）。
*   **1件の編集の手順（新規：`js/edit/PathConvertEditor.js`）**
    *   コンストラクタ：`{ model, editRecorder }`（`VectorModel`と`HistoryManager`の注入。`PathJoiner`と同じ形）。DOM・操作モード・図形種別・ハンドル名の形式・idの形式を知らない。`try/catch`を持たない。
    *   importは`../shapes/PathConvertRules.js`の`isPathConvertibleShape`・`planPathConversion`だけ。
    *   `canConvert()`：`model.getEditableSelectedShapes().some(isPathConvertibleShape)`（純粋な照会。選択中で変えられる図形＝隠れてもロックされてもいない図形のうち、四角・円・弧・直線が1つ以上あれば真。`planPathConversion`が空でないことと同じ）。
    *   `convertSelected()`の手順：
        1.  `shapes = model.getEditableSelectedShapes()`、`plan = planPathConversion(shapes)`。空なら記録先・モデルに触れず`false`。
        2.  頂点の選択の読み替えを先に求める（モデルに触れる前）：`model.getSelectedVertices()`の組のうち、`plan`の`targetId`の図形の組は、元の図形の`getVertexIndexForHandle(handle)`の番号を、新しいパスの`getVertexHandleNames()`のうち`getVertexIndexForHandle(名前)`がその番号になる名前へ読み替える（無ければ落とす）。ほかの図形の組はそのまま（元の並びの順を保つ）。ハンドル名の形式は解釈しない（`PathVertexEditor.#insertInto`と同じ求め方）。あわせて、`plan`の図形の組が1つ以上あったか（読み替えが要るか）を控える。
        3.  `editRecorder.beginEdit()` → 読み替えが要るときだけ`model.clearSelectedVertices()`（前例`PathVertexEditor`の削除の手順と同じく、先に空にして、置き換えの途中の通知でパスに四角・直線の古いハンドル名（`topLeft`・`start`など）の頂点の選択が残ったまま描かれないようにする） → `model.replaceShapesKeepingIds(plan.map(({ targetId, shape }) => ({ id: targetId, shape })))` → 読み替えが要るときだけ`model.setSelectedVertices(読み替えた組)`（置き換えの後に、点の番号で読み替えた組を当てる。ほかの図形の組もここで戻る） → `editRecorder.commitEdit()`。`true`を返す。
        *   読み替えが要らない（`plan`の図形の組が無い）ときは、`clearSelectedVertices`・`setSelectedVertices`を呼ばず、頂点の選択に触れない（ほかの図形の組はそのまま残る）。
    *   図形が複数でも`beginEdit`・`commitEdit`の1対（取り消し1件）。履歴の積み方は`HistoryManager`の外で作らない。
    *   `replaceShapesKeepingIds`は同じidのままアイテムの`shape`だけを差し替え、選択集合・ホバーに触れず、通知は1回（`VectorModel`のJSDoc）。頂点の選択のハンドル名は読み替えない（選択中でなくなった図形の組を落とすだけ）ので、読み替えは上の手順2・3で`PathConvertEditor`が行う。

### 要件3: 引き継ぐもの（変換で引き継ぐ値の表。REQ 作業手順2）
| 行 | 変換の後 | 保つ仕組み |
|---|---|---|
| 線の色 | そのまま | 図形データの`strokeColor`を読み替えの結果が写す（四角・直線＝`outlineSourceOf`、弧＝`chainSourceOf`→`arcChainSourceOf`、円＝`PathConvertRules`の`circleSourceOf`）→`Path`のコンストラクタの第3引数 |
| 線の太さ | そのまま | 同上の`strokeWidth`→第4引数 |
| 線の位置 | 四角・円（閉じた形）はそのまま（内側・中央・外側）。弧・直線は今も中央（`null`）で、結果の開いたパスも`null` | 四角＝`outlineSourceOf`が`data.strokePosition`を写す、円＝`circleSourceOf`が`strokePositionEntry(data.strokePosition)`を写す（中央は書かない）→第7引数→`StrokePosition.resolveStrokePosition(isFillable(), …)`（閉じたパスは値のまま、開いたパスは`null`）。弧・直線の読み替えは線の位置を持たない |
| 線の端 | そのまま | 読み替えの結果の`strokeCapJoinEntry(data)`→第8引数`strokeCapJoinEntry(source)`→`resolveStrokeCap` |
| 線の角 | そのまま | 同上→`resolveStrokeJoin` |
| 塗りの色 | そのまま（弧・直線も値を保つ。開いたパスは今の弧・直線と同じく塗らない） | 読み替えの結果の`fillColor`→第5引数 |
| グラデーション（向き・範囲） | そのまま（絵の上の位置のまま。動かさない） | 読み替えの結果の`fillGradientEntry(data)`→第9引数→`FillGradient.resolveFillGradient`（写しを持つ） |
| 不透明度 | そのまま | 図形の一覧の行の値。`replaceShapesKeepingIds`はアイテムの`shape`だけを差し替え、行の属性に触れない |
| 名前・表示・ロック | そのまま（名前は「四角 n」などのまま） | 同上（行の値） |
| 図形の一覧での並びと入っているフォルダ | そのまま | 同上（`replaceShapesKeepingIds`は同じ位置へ差し替え、並べ替えない） |
| 複合パス・切り抜きの中での位置 | そのまま。効き方も同じ（四角・円→閉じたパスで`isFillable()`が真のまま、弧・直線→開いたパスで偽のまま）。見た目も同じ（複合パスは`evenodd`なので輪郭の向き・始点に依らない） | 位置は同上。効き方は`CompoundPathRules`・`ClipGroupRules`が図形の`isFillable`・`isInsideOutline`だけを読むため、変えない |
| 選択の状態 | 図形の選択・選んでいるフォルダはそのまま（idが同じ）。頂点の選択は点の番号で読み替える（四角の4つの角→`vertex-0`〜`3`、直線の始点・終点→`vertex-0`・`1`。円・弧は頂点の選択を持たない） | `replaceShapesKeepingIds`は選択集合に触れない。頂点の選択は`PathConvertEditor`が置き換えの前に`getVertexIndexForHandle`・`getVertexHandleNames`で読み替えを求め、変える図形の組があるときは置き換えの前に`clearSelectedVertices`、置き換えの後に`setSelectedVertices`（読み替えた組） |
| 図形のid | そのまま | `replaceShapesKeepingIds`が`id`を引き継ぐ |
| 図形の種類・描画要素 | 変わる（`type`は`'path'`。四角・直線の描画要素は今と同じ`polyline`、円・弧は`ellipse`から`bezierPath`） | `Path.toDrawElement`（区間がすべて直線なら`polyline`） |

*   書き出したJS・PNG出力：四角・直線は描画要素が今と同じ（`polyline`・同じ点・同じスタイル）。円・弧は`bezierPath`になり、見た目のずれは半径の約0.03%以内。書き出しの形式・版・`SpriteSerializer`・`CodeExporter`は変えない。

### 要件4: 自動テスト
*   `test/shapes/EllipseBezier.test.js`（新規）：弧・円の頂点が輪郭の上（`P(t)`の値）にちょうど乗ること、各区間の中点（`t = 0.5`）が輪郭に乗ること、引っ張る点の向きが輪郭の接線の向きであること、輪郭とのずれ（下の測り方で`1`との差が`3e-4`以下）、回転・反転・縦横別に伸ばした（`Ellipse.createTransformed`）円・弧でも同じ。
    *   ずれの測り方：曲線の上の点`B`について`B − 中心 = a·u − b·w`を2×2で解き、`√(a² + b²)`（輪郭の上なら1）を見る（傾いた・裏返った・縦横別の楕円でも同じ式で測れる）。曲線の上の点は`ShapeGeometry.cubicBezierPoint`で求める。
*   `test/shapes/PathConvertRules.test.js`（新規）：四角・円・弧・直線それぞれの結果（`type`・点の並び・区間の種類・`closed`・`isSmoothAnchor`での点の種類）、回転・反転した図形、円・弧の輪郭とのずれ（上の測り方）、四角・直線の`toDrawElement()`が元と同じこと、`isPathConvertibleShape`（パス・閉じたパスは偽）、`planPathConversion`（変換できない図形を飛ばす・並びの順・`targetId`）、引数を書き換えないこと。
*   `test/shapes/PathConvertRules.styles.test.js`（新規）：引き継ぐ値の表の図形の側の行（線の色・太さ・線の位置（四角・円の内側／外側／中央、弧・直線の`null`）・線の端・線の角・塗りの色・グラデーション（線形・円形の`deepEqual`））を4種類それぞれで。
*   `test/edit/PathConvertEditor.test.js`（新規）：`canConvert`（何も選ばない・パスだけ・隠れた四角だけ・ロックされた円だけは偽、四角・円・弧・直線のどれか1つで真、パスと四角の混在で真）、`convertSelected`（四角と円とパスを選んで変えると四角・円だけがパスになりパスは同じインスタンスのまま・`beginEdit`/`commitEdit`が1回ずつ・変えられないときは記録先とモデルに触れず`false`・図形の選択がそのまま・頂点の選択の読み替え（四角の角・直線の端）とほかの図形の組がそのまま・変える図形の頂点を選んでいたとき、置き換えの通知の時点（モデルのリスナーで見る）で変えた図形の古いハンドル名の組が残っていないこと・変える図形の頂点を選んでいないときは頂点の選択に触れないこと）。
*   `test/edit/PathConvertEditor.items.test.js`（新規）：行の値（名前・表示・ロック・不透明度・並び・フォルダ）が変わらないこと、複合パスのフォルダの中の円・四角を変えても`getCompoundPaths()`の中身（id）と一番下の図形が同じこと、切り抜きのフォルダの一番下の四角・円を変えても`getClipLayers()`の効いている切り抜きと一番下が同じこと。実物の`VectorModel`と偽の記録先（`test/edit/PathVertexEditor.items.test.js`の形）を使う。
*   `test/core/MenuItemRules.test.js`（更新）：項目の並びの表に`['convertToPath', 'パスに変換']`（`deleteSegments`の次）、全項目の数（38→39）、`command`の名前の並び（`deleteSegments`の次に`convertToPath`。12→13個）、`createFacts`に`canConvertToPath: false`、照会の組の表に`['convertToPath', 'canConvertToPath']`。
*   DOMの部品・配線（`MenuBarWiring`・`main.js`）・画面の描画にはテストを置かない（開発資料の「自動テスト」の項）。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/shapes/` - 図形ドメイン（共通の関数`EllipseBezier`を新規、規則`PathConvertRules`を新規、規則`PathJoinRules`の弧の読み替えを`EllipseBezier`へ委ねる、規則`PathVertexRules`はJSDocだけ）
    *   `./js/edit/` - 1件の編集の手順（`PathConvertEditor`を新規）
    *   `./js/core/` - メニューの項目の規則（`MenuItemRules`）
    *   `./js/wiring/` - メニューバーの配線（`MenuBarWiring`）
    *   `./js/main.js` - 生成・注入・コマンドの配線
    *   `./test/shapes/`・`./test/edit/`・`./test/core/` - 自動テスト
*   **関連する論理クラス**:
    *   `EllipseBezier`（新規。共通の関数：楕円の4分の1を3次ベジェで表す係数と式。円・弧）
    *   `PathConvertRules`（新規。規則：変換できる図形の判定と、同じ見た目のパスの組み立て・変換の計画）
    *   `PathConvertEditor`（新規。1件の編集の手順：選択中の変換と押せるかの照会）
    *   `PathJoinRules`（弧の読み替えの組み立てだけを残す）、`PathVertexRules`（`outlineSourceOf`をそのまま使う）、`Path`（コンストラクタ）、`Rect`・`Ellipse`・`Line`（`toJSON`の点の約束。変えない）
    *   `VectorModel`（`getEditableSelectedShapes`・`replaceShapesKeepingIds`・`getSelectedVertices`・`clearSelectedVertices`・`setSelectedVertices`。変えない）、`HistoryManager`（`beginEdit`・`commitEdit`。変えない）
    *   `MenuItemRules`、`MenuBarWiring`

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `shapes/`：図形種別ごとのデータ保持・描画・当たり判定・図形データとの相互変換。図形クラス（種別ごとに1ファイル）／図形クラスなどが使う共通の関数（`ShapeGeometry`・`ShapeDataValidation`・`StrokePosition`・`StrokeCapJoin`・`FillGradient`・`BezierHandle`）／図形をまたぐ規則（`shapes/`の外から使う）の3種類を置く。図形クラスに基底クラスは無く、共通部分は関数の切り出しで共有する。`shapes/`内は、規則のファイルが図形クラス・ほかの規則のファイルをimportする（`EllipseBezier`は共通の関数で、何もimportしない）。
    *   `edit/`：`io/`・`core/`の機能を組み合わせて図形一式を扱う手順。DOM・図形種別の分岐・図形固有のプロパティ名・図形のid形式・操作モードを知らず、`InputTracker`に依存しない。状態を持つ依存（`VectorModel`・`HistoryManager`）は注入で受け取る（実体は`main.js`が与える）。
    *   `core/`：状態を持たない規則の関数（`MenuItemRules`）。`core/ → shapes/`は`ShapeFactory`（と`RotationRules`の行）だけ。
    *   `wiring/`：DOMの取得・購読の登録・同期の配線。判定・計算の規則は持たず、`core/`の規則・`edit/`の照会へ渡すだけ。
    *   `main.js`：入口。`edit/`・`io/`・`core/`・`palette/`・`wiring/`をimportできる（`shapes/`はimportしない）。
    *   importの表（今の行）：`js/main.js -> js/edit/ js/io/ js/core/ js/palette/ js/wiring/`、`js/edit/ -> js/shapes/ 出元だけ: PathJoiner EndpointSnapper PathVertexEditor PathSplitEditor`、`js/shapes/ -> js/shapes/`、`js/wiring/ -> js/core/ js/edit/ js/palette/`、`js/core/ -> js/core/`。**新しい`edit/PathConvertEditor → shapes/PathConvertRules`の向きは今の表に無い**。
    *   **表に無い間の扱い（発注者の決定、2026-12-09：例外のコメントで各タスクの後を0件に保つ）**：個別のタスクでは開発資料を書き換えられないので、タスク3で`js/edit/PathConvertEditor.js`の`shapes/PathConvertRules.js`のimport行の直前の行に`// check-rules-ignore import: <理由>`（理由の例：`edit/ → shapes/ の「出元だけ」への PathConvertEditor の追加は開発資料の反映（タスク5）で行う`）を書き、その1行の`[import]`の違反を打ち消して、各タスクの後の`node tools/check-rules.js`を終了コード0に保つ。書式と効き方は`tools/check-rules.js`の先頭（例外のコメント）と`applyIgnoreComments`のとおり：違反の行の直前の行に、行頭（空白は可）から`//`の行コメントで書き、理由は空にしない。直後の行に打ち消す違反が無いとコメントの行が`[ignore]`の違反になる。
    *   最終タスク5で、importの表の「出元だけ」に`PathConvertEditor`を足すのと同時に、このコメントの行を消す（表を直すとコメントの直後の行に打ち消す違反が無くなり、残すと`[ignore]`の違反になるため）。
*   **責務の持ち主（`PROJECT_ARCHITECTURE.md` 2章）**：
    *   履歴の積み方 → `js/core/HistoryManager.js`の`beginEdit`・`commitEdit`だけ（変換は1対で1件）。
    *   作業データの形式とその版 → `js/io/DocumentSerializer.js`だけ（変えない）。
    *   再描画・UI同期のきっかけ → `js/main.js`の`renderCurrentState`と各`sync*`ほか（変換は`model`の通知で今の同期が追従する。新しい同期の経路は足さない）。
    *   線の位置を選べるか（閉じた図形か）を値に表すこと → `js/shapes/StrokePosition.js`の`resolveStrokePosition`だけ（`Path`のコンストラクタが呼ぶ）。
    *   線の端・角が効くかの判定 → `js/shapes/StrokeCapJoin.js`の`resolveStrokeCapJoinUse`だけ。
    *   グラデーションの値の決まり → `js/shapes/FillGradient.js`だけ（`fillGradientEntry`・`resolveFillGradient`を使う）。
    *   パスの頂点がなめらかか角かの判定 → `js/shapes/BezierHandle.js`の`isSmoothAnchor`だけ（変換は点の種類を持たず、ヒゲの値の結果として決まる。テストはこれを呼ぶ）。
    *   図形・フォルダの不透明度の効く値 → `js/core/ShapeOpacityRules.js`（行の値。触れない）。
    *   効いている切り抜き → `js/core/ClipGroupRules.js`、描く単位・複合パス → `js/core/CompoundPathRules.js`（どちらも図形の`isFillable`・`isInsideOutline`だけを読む。変えない）。
*   **関連するファイルの先頭の責務定義（抜粋）**：
    *   `shapes/PathVertexRules.js`：線・パスの輪郭の元への読み替え（`outlineSourceOf`。「矩形は閉じた4つの直線の区間」の唯一の定義箇所）と、頂点の追加・削除の規則。
    *   `shapes/PathJoinRules.js`：線の結合の規則（結合できる線＝直線・開いたパス・弧）と、ペン・曲線のツールの作成途中の線の規則。`chainSourceOf`は「弧から区間への変換の唯一の箇所」。
    *   `shapes/Path.js`：パスのデータ保持・描画・当たり判定・図形データとの相互変換・描画要素への変換・ヒゲ。コンストラクタは引数を検証しない（呼び出し側が約束を満たす値を渡す）。
    *   `shapes/Ellipse.js`：円・楕円・弧。`points`は`[0]`中心・`[1]`右端の制御点・`[2]`上端の制御点・`[3]`・`[4]`（形に効かない）。輪郭＝中心＋`u`·cos t − `w`·sin t。
    *   `shapes/Rect.js`：矩形（4頂点独立構造）。`shapes/Line.js`：直線（`points`は始点・終点）。
    *   `shapes/AnchorConvertRules.js`：点の切り替えの組み立てと切り替えられる図形の判定（`edit/`は図形の種類を知らないので、種類の判定は規則が持つ）。
    *   `edit/PathVertexEditor.js`・`edit/PathJoiner.js`：規則で作った計画をモデルへ反映する1件の編集操作と照会。`beginEdit`と`commitEdit`で1回だけ挟む。変わらないときは記録先・モデルに触れない。
    *   `core/VectorModel.js`の`replaceShapesKeepingIds`：同じidのまま、それぞれの位置へ新しい図形で差し替える。名前・表示・ロック・所属は位置のまま。選択集合・ホバーに触れない。履歴の記録は呼び出し側。`setSelectedVertices`：選択集合にあり変えられる図形の組だけを受理する。
    *   `core/MenuItemRules.js`：メニューの項目の定義と押せる/押せない・✓の規則。状態を持たずDOMに触れない。importは`ItemListRules`の`isListLocked`と`UnderlayToolRules`の`acceptsShapePaste`だけ（変えない）。
    *   `wiring/MenuBarWiring.js`：メニューバーの配線。項目の押せる/押せないの判定は`core/`の規則へ、項目の処理は注入された関数へ委ねる。コンストラクタは`MENU_DEFINITIONS`の`command`の名前の関数が`commands`に無いと例外を投げる（項目を足すタスクで`main.js`の`commands`も足すこと）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   **1章 層の地図**：`shapes/`の共通の関数の列挙`（ShapeGeometry・ShapeDataValidation・StrokePosition・StrokeCapJoin・FillGradient・BezierHandle）`に`EllipseBezier`を足す。（タスク1）
*   **1章 importの表**：`js/edit/ -> js/shapes/  出元だけ: PathJoiner EndpointSnapper PathVertexEditor PathSplitEditor`の行の「出元だけ」に`PathConvertEditor`を足す。（タスク3。タスク5で反映するとき、`js/edit/PathConvertEditor.js`の例外のコメント`// check-rules-ignore import:`を同時に消す）
*   **2章 責務の持ち主**：「四角・円・弧・直線をパスの形に読み替える式 → 四角・直線は`js/shapes/PathVertexRules.js`の`outlineSourceOf`（直線の区間1つは`js/shapes/PathJoinRules.js`の`segmentKindsOf`）、円・弧（楕円の4分の1を3次ベジェで表す係数と式）は`js/shapes/EllipseBezier.js`だけ」の1行を足す（点の追加・結合・変換の3か所が使い、別々に書けてしまう概念のため）。（タスク2）

## 3. タスクリスト
**各タスクの共通の約束**：各タスクの作業内容の最後の3項目（JSDocの確認・詳細作業内容の記入・開発資料の更新予定の追記）は、REQの「計画書に必ず含めるべきタスクごとの作業」で、どのタスクでも行う。どのタスクも終わりで`node --test`が全件合格し、画面が開ける（起動時にエラーにならない）こと。`node tools/check-rules.js`は**どのタスクの後も終了コード0（違反0件）**（発注者の決定、2026-12-09）。importの表に無い`edit/PathConvertEditor → shapes/PathConvertRules`の向きは、タスク3でそのimport行の直前に`// check-rules-ignore import: <理由>`を書いて打ち消し、最終タスク5で表の「出元だけ」に`PathConvertEditor`を足すのと同時にそのコメントを消す（2章「参照する責務」のimportの表の項）。検査で違反が出たら、そのタスクの誤りとして直す。

*   [x] タスク1: 楕円の4分の1の式を`EllipseBezier`へ移し、円の式を足す
    *   **監査** : あり（式の置き場の移動と新しい計算。弧の結果を1ビットも変えないことの確認が要る）
    *   **対象ファイル** :
        *   `./js/shapes/EllipseBezier.js` :（新規）
        *   `./js/shapes/PathJoinRules.js` :（更新）
        *   `./test/shapes/EllipseBezier.test.js` :（新規）
    *   **作業内容** :
        *   `EllipseBezier.js`を作る。先頭に責務定義（3行以内：円・弧（`Ellipse`）の点の約束から、輪郭を楕円の4分の1ずつの3次ベジェで表す頂点と引っ張る点を求める式（係数`QUARTER_ELLIPSE_BEZIER_K`）の唯一の箇所。区間の種類の語・図形クラスを知らず、何もimportしない）。
        *   `QUARTER_ELLIPSE_BEZIER_K`（非公開。今のJSDocを移す）、非公開の補助（中心・`d0`〜`d3`の読み取り、`Qi`→`Qj`の引っ張る点）、公開の`arcBezierChain(points)`・`circleBezierChain(points)`を書く（2章 要件2の式。弧は今の`arcChainSourceOf`と同じ値になる計算の順）。すべてにJSDoc（`@param`・`@returns`・並びの約束・ずれ・`points[3]`・`[4]`を読まないこと・引数を書き換えないこと）。
        *   `PathJoinRules.js`：`QUARTER_ELLIPSE_BEZIER_K`を消し、`EllipseBezier.js`から`arcBezierChain`をimportする。`arcChainSourceOf`は`arcBezierChain(data.points)`の結果を今と同じキーの順の図形データへ組み立てるだけにする。JSDocの式の置き場の記述（「楕円の4分の1の近似の式の唯一の箇所」・`QUARTER_ELLIPSE_BEZIER_K`）を`EllipseBezier`を指すように直す。ほかの関数は変えない。
        *   テスト`test/shapes/EllipseBezier.test.js`（2章 要件4の1つめ）。今の`test/shapes/PathJoinRules*.test.js`・`FillGradient.inheritance.test.js`が変更なしで通ること（弧の結果が変わらない確かめ）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する（1章の共通の関数の列挙に`EllipseBezier`。記載済み）。

*   [x] タスク2: 変換の規則`PathConvertRules`
    *   **監査** : あり（新しい規則と、今の読み替えの入口の共有）
    *   **対象ファイル** :
        *   `./js/shapes/PathConvertRules.js` :（新規）
        *   `./js/shapes/PathVertexRules.js` :（更新。`outlineSourceOf`のJSDocだけ）
        *   `./js/shapes/PathJoinRules.js` :（更新。`chainSourceOf`のJSDocだけ）
        *   `./test/shapes/PathConvertRules.test.js` :（新規）
        *   `./test/shapes/PathConvertRules.styles.test.js` :（新規）
    *   **作業内容** :
        *   `PathConvertRules.js`を作る。先頭に責務定義（3行以内：四角・円・弧・直線を同じ見た目のパスへ変える規則（変換できる図形の判定・パスの組み立て・変換の計画）を、状態を持たない関数として提供する。読み替えの式は持たず、四角・直線は`PathVertexRules.outlineSourceOf`、弧は`PathJoinRules.chainSourceOf`、円は`EllipseBezier`を使う。モデル・履歴・選択・DOMを知らない）。
        *   importは`Path`・`SEGMENT_KIND_BEZIER`（`Path.js`）、`outlineSourceOf`（`PathVertexRules.js`）、`chainSourceOf`（`PathJoinRules.js`）、`circleBezierChain`（`EllipseBezier.js`）、`strokePositionEntry`（`StrokePosition.js`）、`strokeCapJoinEntry`（`StrokeCapJoin.js`）、`fillGradientEntry`（`FillGradient.js`）。循環しないこと（`EllipseBezier`は何もimportしない。`PathVertexRules`・`PathJoinRules`は`PathConvertRules`をimportしない）。
        *   `isPathConvertibleShape`・`buildConvertedPath`・`planPathConversion`（公開）と`convertedSourceOf`・`circleSourceOf`（非公開）を2章 要件2のとおり書く。JSDocに、変換できる図形・点の並び（2章の表）・引き継ぐ値（2章 要件3の表の図形の側の行：線の色・太さ・線の位置・線の端・線の角・塗りの色・グラデーション。行の値は手順の側で保つこと）を書く。
        *   `PathVertexRules.outlineSourceOf`と`PathJoinRules.chainSourceOf`のJSDocに、使う側として`PathConvertRules`（四角・直線／弧のパスへの変換）を書き足す（コードは変えない）。
        *   テスト2本（2章 要件4の2つめ・3つめ）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する（2章 責務の持ち主の1行。記載済み）。

*   [x] タスク3: 1件の編集の手順`PathConvertEditor`
    *   **監査** : あり（新しい編集操作・履歴の1件・行の値と選択の保ち方）
    *   **対象ファイル** :
        *   `./js/edit/PathConvertEditor.js` :（新規）
        *   `./test/edit/PathConvertEditor.test.js` :（新規）
        *   `./test/edit/PathConvertEditor.items.test.js` :（新規）
    *   **作業内容** :
        *   `PathConvertEditor.js`を作る。先頭に責務定義（3行以内：選択中で変えられる四角・円・弧・直線を、規則（`shapes/PathConvertRules`）で同じ見た目のパスへ置き換える1件の編集操作と、変えられるかの照会を担う。DOM・操作モード・図形種別の判定・ハンドル名の形式を持たない）。先頭の直後に`PathVertexEditor.js`と同じ形の「依存の向き」の1行コメント。
        *   `../shapes/PathConvertRules.js`のimport行の直前の行に、例外のコメント`// check-rules-ignore import: <理由>`を書く（理由は空にしない。例：`edit/ → shapes/ の「出元だけ」への PathConvertEditor の追加は開発資料の反映（タスク5）で行う`）。書式と効き方は`tools/check-rules.js`の先頭（例外のコメント）と`applyIgnoreComments`を読んで確かめる（2章「参照する責務」のimportの表の項。発注者の決定、2026-12-09）。
        *   クラスのJSDocに、手順（2章 要件2の`convertSelected`の1〜3。読み替えが要るときは置き換えの前に`clearSelectedVertices`、置き換えの後に`setSelectedVertices`で、途中の通知に古いハンドル名を残さないこと）、行の値を`replaceShapesKeepingIds`で保つこと（名前・表示・ロック・不透明度・並び・フォルダ・複合パス／切り抜きの中の位置）、頂点の選択の読み替え、依存の制約（importは`PathConvertRules`の2関数だけ・`model`で使うメソッド（`getEditableSelectedShapes`・`getSelectedVertices`・`clearSelectedVertices`・`replaceShapesKeepingIds`・`setSelectedVertices`）・`editRecorder`は`beginEdit`・`commitEdit`だけ・`try/catch`なし・再描画を呼ばない）、前提（ドラッグ中でないことは呼び出し側の`main.js`が見る）を書く。
        *   `canConvert()`・`convertSelected()`とprivateのフィールド・補助（頂点の選択の読み替え）にJSDoc。
        *   テスト2本（2章 要件4の4つめ・5つめ）。実物の`VectorModel`・図形クラスと、呼び出しを記録する偽の記録先を使う。
        *   `node tools/check-rules.js`が終了コード0（違反0件。例外のコメントで打ち消した1行のほかに違反が無く、`[ignore]`の違反も出ない）であることを確かめる（3章の共通の約束）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する（importの表の「出元だけ」に`PathConvertEditor`。記載済み）。

*   [x] タスク4: メニュー「パス」の「パスに変換」の項目と配線
    *   **監査** : あり（ファイルをまたぐ配線。起動時の`MenuBarWiring`の`commands`の確かめに関わる）
    *   **対象ファイル** :
        *   `./js/core/MenuItemRules.js` :（更新）
        *   `./js/wiring/MenuBarWiring.js` :（更新）
        *   `./js/main.js` :（更新）
        *   `./test/core/MenuItemRules.test.js` :（更新）
    *   **作業内容** :
        *   `MenuItemRules.js`：`path`メニューの`deleteSegments`の次に`item('convertToPath', 'パスに変換', null, null, undefined, { command: 'convertToPath' })`。typedef`MenuItemFacts`に`@property {boolean} canConvertToPath パスに変換できるか`、`enabledById`に`convertToPath: facts.canConvertToPath === true`。`resolveMenuItemStates`のJSDocは今の書き方に合わせて必要なら直す。
        *   `MenuBarWiring.js`：typedef`MenuBarWiringOptions`に`@property {import('../edit/PathConvertEditor.js').PathConvertEditor} pathConvertEditor`（`canConvert()`の照会）、`#collectFacts`の分割代入に`pathConvertEditor`、戻り値に`canConvertToPath: pathConvertEditor.canConvert()`（`canDeleteSegments`の次）。
        *   `main.js`：`PathConvertEditor`をimportし、`pathSplitEditor`の生成の後に`const pathConvertEditor = new PathConvertEditor({ model, editRecorder: historyManager })`と、その配線の説明の番号付きコメント（判定・計算は`PathConvertRules`・`PathConvertEditor`が持ち、ここは生成とドラッグ中の受理だけ。キー・オプションバーのボタンは無く、メニューの項目だけ）。JSDoc付きの`performPathConvert()`（ドラッグ中（`inputTracker.isDragging()`）なら何もせず`false`、それ以外は`pathConvertEditor.convertSelected()`の結果）。`MenuBarWiring`の生成に`pathConvertEditor`、`commands`に`convertToPath: () => performPathConvert()`（`deleteSegments`の次）。
        *   テスト`test/core/MenuItemRules.test.js`の更新（2章 要件4の6つめ）。
        *   `node --check js/main.js`で構文を確かめる。画面が開けること（`MenuBarWiring`の`commands`の確かめを通ること）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する（`main.js → edit/`・`wiring/ → edit/`は今の表にあり、増えない）。

*   [x] タスク5: 開発資料（`PROJECT_ARCHITECTURE.md`）へ更新予定を反映する
    *   **監査** : あり（資料の反映に加え、ソース`js/edit/PathConvertEditor.js`の例外のコメントを消す）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
        *   `./js/edit/PathConvertEditor.js` :（更新。タスク3で書いた`// check-rules-ignore import:`の例外のコメントの行を消すだけ）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確認し、開発資料へ反映する。反映は資料冒頭の記載基準に従い、層の地図・責務の持ち主・ソースの引き方が変わるところだけ、今の形を書く（ファイルの責務・決まり・手順はソースのコメントに書き、Phaseの番号・経緯は書かない）。
        *   importの表の`js/edit/ -> js/shapes/`の行の「出元だけ」に`PathConvertEditor`を足すのと同時に、`js/edit/PathConvertEditor.js`の`../shapes/PathConvertRules.js`のimport行の直前の例外のコメント`// check-rules-ignore import: …`の行を消す（表を直すとコメントの直後の行に打ち消す違反が無くなり、残すと`[ignore]`の違反になるため。2章「参照する責務」のimportの表の項）。ほかの行は変えない。
        *   反映の後、`node tools/check-rules.js`が違反0件、`node --test`が全件合格であることを確かめる。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、この最終タスクのみ明示的な例外とする。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 楕円の4分の1の式を`EllipseBezier`へ移し、円の式を足す
*   **作業内容** :
    *   `js/shapes/EllipseBezier.js`を新規作成（何もimportしない）。非公開の`QUARTER_ELLIPSE_BEZIER_K`・`readOffsets`・`quarterPoint`・`quarterControls`と、公開の`arcBezierChain(points)`・`circleBezierChain(points)`。全てにJSDoc。
    *   `PathJoinRules.js`：`QUARTER_ELLIPSE_BEZIER_K`を削除、`arcBezierChain`をimport。`arcChainSourceOf`は結果を同じキーの順の図形データへ組み立てるだけに変更。JSDocの式の置き場の記述を`EllipseBezier`へ修正。ほかは未変更。
    *   弧の結果は旧式と同じ計算の順（`Qi`を先に求め`k*dj`を足す。符号反転は正確なので`a - b`と`a + (-b)`は同値）。既存の`PathJoinRules*.test.js`・`FillGradient.inheritance.test.js`は変更なしで通過。
    *   `test/shapes/EllipseBezier.test.js`を新規作成（頂点・区間の曲線上の点・接線の向き・ずれ`3e-4`以下を、そのまま・回転・左右反転・縦横別拡大・回転+せん断の円・弧で検証。`points[3]`・`[4]`を読まないこと、引数を書き換えないこと）。
    *   `node --test`は5855件全合格、`node tools/check-rules.js`は違反0件。

### タスク2: 変換の規則`PathConvertRules`
*   **作業内容** :
    *   `js/shapes/PathConvertRules.js`を新規作成。公開：`isPathConvertibleShape`（`type`だけ読む）・`buildConvertedPath`・`planPathConversion`。非公開：`convertedSourceOf`（四角・直線＝`outlineSourceOf`、弧＝`chainSourceOf`、円＝`circleSourceOf`へ振り分け）・`circleSourceOf`（`circleBezierChain`の結果を閉じたパスの図形データへ組み立てるだけ）・`CONVERTIBLE_TYPES`。先頭の責務定義・点の並び・引き継ぐ値をJSDocに記載。
    *   `PathVertexRules.outlineSourceOf`・`PathJoinRules.chainSourceOf`のJSDocに、使う側として`PathConvertRules`を1行ずつ追記（コードは未変更）。
    *   テスト`test/shapes/PathConvertRules.test.js`（18件のうち13件。判定・4種類の結果・回転／反転／縦横別の伸ばし・輪郭とのずれ・描画要素・計画・引数不変）、`PathConvertRules.styles.test.js`（5件。色・太さ・線の位置・端・角・塗り・グラデーション線形／円形）を新規作成。
    *   `node --test`は5873件全合格、`node tools/check-rules.js`は違反0件。

### タスク3: 1件の編集の手順`PathConvertEditor`
*   **作業内容** :
    *   `js/edit/PathConvertEditor.js`を新規作成。先頭の責務定義・「依存の向き」の1行コメント・`../shapes/PathConvertRules.js`のimport行の直前の例外のコメント`// check-rules-ignore import: …`（理由入り）。公開：`canConvert()`（`getEditableSelectedShapes().some(isPathConvertibleShape)`）・`convertSelected()`（計画が空なら記録先・モデルに触れず`false`。それ以外は頂点の選択の読み替えを先に求め、`beginEdit` → 読み替えが要るときだけ`clearSelectedVertices` → `replaceShapesKeepingIds` → 読み替えが要るときだけ`setSelectedVertices` → `commitEdit`）。非公開：`#remapSelectedVertices`（番号で読み替え。ハンドル名の形式は解釈しない）。クラスのJSDocに手順・行の値の保ち方・依存の制約・前提を記載。
    *   テスト`test/edit/PathConvertEditor.test.js`（8件：照会・変換・変えられないとき・選択外／隠れた／ロックの除外・頂点の選択の読み替えと並び・置き換えの通知の時点で古いハンドル名が残らないこと・頂点を選んでいないとき触れないこと）、`PathConvertEditor.items.test.js`（4件：行の値・複合パス・切り抜き・塗れるかの保持）を新規作成。
    *   `node --test`は5885件全合格、`node tools/check-rules.js`は違反0件（例外のコメントの1行のみ。`[ignore]`の違反なし）。

### タスク4: メニュー「パス」の「パスに変換」の項目と配線
*   **作業内容** :
    *   `MenuItemRules.js`：`path`メニューの`deleteSegments`の次に`convertToPath`の項目（キーなし・`command: 'convertToPath'`）、typedef`MenuItemFacts`に`canConvertToPath`、`enabledById`に`convertToPath: facts.canConvertToPath === true`。
    *   `MenuBarWiring.js`：typedefに`pathConvertEditor`、`#collectFacts`で`canConvertToPath: pathConvertEditor.canConvert()`を集める（`canDeleteSegments`の次）。
    *   `main.js`：`PathConvertEditor`をimport、「7.17.1.」の番号付きコメントと`pathConvertEditor`の生成、JSDoc付き`performPathConvert()`（ドラッグ中は`false`、それ以外は`convertSelected()`の結果）、`MenuBarWiring`へ`pathConvertEditor`と`commands.convertToPath`（`deleteSegments`の次）を渡す。
    *   `test/core/MenuItemRules.test.js`：項目の並びの表・全39項目・`command`13個・`createFacts`の`canConvertToPath`・照会の組の表を更新。
    *   `node --check js/main.js`成功、`node --test`は5885件全合格、`node tools/check-rules.js`は違反0件。画面の実機確認は未実施。

### タスク5: 開発資料（`PROJECT_ARCHITECTURE.md`）へ更新予定を反映する
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`へ3点を反映：1章 層の地図の`shapes/`の共通の関数の列挙へ`EllipseBezier`、1章 importの表`js/edit/ -> js/shapes/`の「出元だけ」へ`PathConvertEditor`、2章 責務の持ち主へ「四角・円・弧・直線をパスの形に読み替える式」の1行（`PathJoinRules.js`の`segmentKindsOf`の前の行ではなく`BezierHandle`の行と`PathJoinRules`のツールの種類の行の間）。
    *   `js/edit/PathConvertEditor.js`の`// check-rules-ignore import:`の例外のコメントの1行を消した（ほかは未変更）。
    *   `node tools/check-rules.js`は違反0件（`[ignore]`の違反なし）、`node --test`は5885件全合格。

### 追加修正（通しの監査の観点外メモ）
*   コメントだけを直した（実行される部分は未変更）。
    *   `js/main.js`：タスク4で足した見出し「7.17.1.」（メニュー「パス」の「パスに変換」配線）が元からある「7.17.1.」と重なり「7.17.0.」より前でもあったため、「7.17.0.0.」に直した（位置は動かさず、元からある見出しの番号も変えず）。
    *   `js/shapes/PathJoinRules.js`：`arcChainSourceOf`のJSDocの「点を先に求めてから`k`倍のずれを足す計算の順」を、計算は`EllipseBezier`の`quarterControls`にある旨の書き方に直した。

## 5. 懸念事項・要確認ポイント
*   **【関係する範囲】の外で読んだもの（REQ 作業手順1）**：
    *   `js/shapes/BezierHandle.js`の`isSmoothAnchor`（着手の時点の前提の確かめと、テストで点の種類を見る入口の確認）。
    *   `js/io/DocumentSerializer.js`の版の定義の行（作業データの版8の確かめ）。
    *   `js/io/SpriteSerializer.js`の`bezierPath`の範囲の求め方の周り（変換した円・弧の書き出しの外枠が変わるかの確かめ。端点と各軸の極値で求め、制御点は含めない）。
    *   `js/core/CompoundPathRenderer.js`の先頭（複合パスの塗りが`evenodd`で、輪郭の向き・始点で見た目が変わらないことの確かめ）。
    *   `tools/check-rules.js`の先頭と、過去のRES（`261208_1952_RES_Phase17-01a_Bezier_Handles.md`・`261209_1422_RES_Phase17-04_Anchor_Tools.md`・`261207_1438_RES_Interrupt_Underlay_Load.md`）のimportの表の扱いの箇所（新しい`edit/`のファイルの`shapes/`へのimportを、個別のタスクでどう扱ったかの前例の確かめ）。
*   **importの表に無い向きの扱い**：発注者の決定（2026-12-09）により、`js/edit/PathConvertEditor.js`の`shapes/`へのimportは、タスク3で例外のコメント`// check-rules-ignore import:`で打ち消し、各タスクの後の検査を終了コード0に保つ。最終タスク5で表を直すのと同時にコメントを消す（2章「参照する責務」のimportの表の項）。代わりに既存の`PathVertexEditor`などへ手順を足せば表を変えずに済むが、責務定義（点の追加・削除・切り替え）を外れるため採らなかった。
*   **書き出しの外枠のわずかな差**：回した・傾いた円・弧を変えると、`bezierPath`の外枠（端点と各軸の極値）は`ellipse`の外枠より最大で半径の約0.027%外へ出ることがある（縦横に沿った円は4つの点が軸の端にちょうど乗るので同じ）。書き出しの`bounds`の切り上げの境目にかかると、まれにPNGの大きさが1px変わりうる。見た目の差は分からない程度。
*   **変換した図形の名前**：一覧の名前は行の値なので「四角 n」「円 n」のまま変わらない（REQ 要件3のとおり）。図形はパスになるが、名前で種類が分からなくなる点は目視で確かめてほしい。
*   **半径0の円・弧**：ヒゲの長さが0になるので、`isSmoothAnchor`では角になる（なめらかな点にならない）。形は今の縮んだ円・弧と同じ（点・線分）。テストは半径を持つ図形で行う。
*   **円・弧の`points[3]`・`[4]`**：形に効かない点なので変換で捨てる（取り消しで元に戻る）。
*   **頂点の選択の中でメニューから変えたとき**：四角・直線の選んでいた点は、同じ番号のパスの点の選択に読み替える。円・弧は頂点の選択を持たないので、変えた後は点を選び直してヒゲを引く。目視で確かめてほしい。
*   **画面での確かめ（`node --test`で確かめられない範囲）**：メニューの「パスに変換」の押せる／押せない見た目、変換の前後で画面・書き出したJS・PNGの見た目が変わらないこと、変換した円の点からヒゲを引いて形をゆがめられること、四角の角から点の切り替えでヒゲを引き出せること、取り消し1回で四角・円・弧・直線に戻ること。
*   **タスク1の記録**：開発資料の更新予定は「1章 層の地図の共通の関数の列挙へ`EllipseBezier`を足す」（既に記載済みの更新予定のとおり。資料本体は未変更）。`EllipseBezier`のテストで円・弧の見本を作るとき、`new Ellipse(x, y, x2, y)`のように中心と同じ高さへ指す引数は縦半径0の退化した楕円になるため、縦横が違う引数を使うこと。
*   **タスク2の記録**：開発資料の更新予定は「2章 責務の持ち主へ、パスの形への読み替えの式の1行を足す」（既に記載済みの更新予定のとおり。資料本体は未変更）。`PathConvertRules`の線の位置のテストは、四角の`'center'`・開いたパス（弧・直線）の`null`と、閉じた四角・円の`'inside'`・`'outside'`を見ている。`PathConvertRules.js`は`PathVertexRules`・`PathJoinRules`・`EllipseBezier`・`Path`をimportし、`shapes/ → shapes/`の向きだけなので検査の例外は不要。
*   **タスク4の記録**：開発資料の更新予定は無い（`main.js → edit/`・`wiring/ → edit/`は今の表にあり、増えない）。`main.js`の`pathConvertEditor`は`MenuBarWiring`の生成より前（7.17.1）に作っている。画面を開いて`MenuBarWiring`の`commands`の確かめを通ること（起動時にエラーが出ないこと）と、メニュー「パス」の「パスに変換」の押せる／押せない表示は目視で確かめてほしい。
*   **タスク3の記録**：開発資料の更新予定は「1章 importの表の`js/edit/ -> js/shapes/`の「出元だけ」へ`PathConvertEditor`を足す」（既に記載済み。資料本体は未変更）。タスク5で表を直すのと同時に`PathConvertEditor.js`の`// check-rules-ignore import:`の行を消すこと。円・弧は頂点の選択を持たないので、頂点の選択の読み替えのテストは四角・直線・パスで行った（円・弧の`getVertexIndexForHandle`の返す番号がnull・番号に対応する名前が無い場合は組を落とす）。モデルの変更通知の購読は`VectorModel.onChange`。
