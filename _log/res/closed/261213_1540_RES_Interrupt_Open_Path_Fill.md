# RES: 作業計画・作業レポート (Interrupt) : 開いたパスの塗り（閉じていないパス・弧・直線も塗れるようにし、始点と終点を直線で結んだ内側を塗る）
* 参照元REQ: `./_log/req/261213_0223_REQ_Interrupt_Open_Path_Fill.md`

## 1. 作業目的
Graphite のふるまいを手本に、閉じていないパス・弧・直線も塗れるようにする。この後の Interrupt で作る塗りつぶしツールが開いたパスにも効くよう、その前に入れる。
*   開いた線（開いたパス・弧・直線）の塗りは、始点と終点を直線で結んだ形の内側に描く（弧は弓形）。結んだ所には線を描かない（線は描いた区間だけ）。点が2つの直線は面積がないので塗っても見えない。
*   塗りのない開いた線は、今のまま線の上だけが当たる。塗りのある開いた線は、塗った範囲も当たる。
*   開いた線を選ぶと、塗りの欄・塗りの設定（単色・線形・円形）が使え、スポイト・グラデーションのツールも閉じた図形と同じに効く。線の位置は今のまま選べない。
*   ペン・フリーハンド・曲線ツール・弧のツールで開いたまま描き終えた線は塗りなし。新しく描き始めた線を始点で閉じたときだけ、直前に使った塗りになる。直前に使った塗りの値そのものは変えない。
*   切り抜きのフォルダの一番下が塗りのある開いた線なら、塗った範囲で上を切り抜く。
*   作業データの版を9へ上げ、移行で、今の作業データの開いた線の塗りを塗りなしにする（複合パスの一番下の図形を除く）。今の絵の見た目は変わらない。
*   書き出したJSの `draw` も開いた線を塗る。書き出し形式の版を8へ上げ、エンジンへの連絡票を書く。

## 2. アーキテクチャ設計

### 最初に決めること：「塗れる」の3つの意味の分け方
今は `isFillable()` 1つが「閉じた図形か」「塗りを描くか」「塗りの欄の対象か」の3つを兼ねている。開いた線を塗れるようにすると3つが別れるので、次のように分ける。

| 意味 | 答える所（持ち主） | 読む所 |
| --- | --- | --- |
| 閉じた輪郭か（四角・円・閉じたパスは真、開いたパス・弧・直線は偽） | 各図形クラスの新しい共通メソッド `isClosedOutline()`（共通メソッド契約の第24メソッド。データには保存しない） | `StrokePosition.resolveStrokePosition`（図形のコンストラクタが渡す。線の位置を選べるか）・`StrokeCapJoin.resolveStrokeCapJoinUse`（端が効くか）・`ClipGroupRules` の `lendsShape`（形を貸せるか）・`VectorModel` の作成途中の図形のスタイル（新しい開いた線を塗りなしにする） |
| 塗られているか（塗りを描く・塗った内側が当たる・書き出しの要素に塗りの色を書く） | 図形の値 `fillColor` が文字列か（図形クラスの `draw`・`hitTestFill`・`toDrawElement` の条件。複合パスの `CompoundPathRenderer`・書き出しの `DRAW_SOURCE` も同じ「`fillColor` が文字列なら塗る」） | 図形クラス・`ClipGroupRules`（開いた線が形を貸すか）・`CompoundPathRenderer`（今のまま）・`DRAW_SOURCE` |
| 塗りの欄の対象になる形か（塗りの付け外し・塗りの設定・スポイトの塗り・グラデーションのツール・`D`） | 各図形クラスの `isFillable()`（意味をこれに改める。今はすべての図形で真） | `StylePanelRules`・`CompoundPathRules.resolveStyleTargets`（コードは変えない） |

*   `isFillable()` は消さない（塗りの欄の対象を決める口として残す。今は全図形が真なので、`StylePanelRules`・`CompoundPathRules` の絞り込みは素通りになる）。消すと `edit/`・`core/` の多くのファイルとテストを書き換えることになり、本REQの範囲を越えるため。
*   「塗られているか」の条件は、図形クラス・`ClipGroupRules`・`CompoundPathRenderer`・`DRAW_SOURCE` のどれも「`fillColor` が文字列」の1つにそろえる（`isFillable()` を掛けない）。描画・当たり・切り抜き・書き出しが同じ条件になる。
*   `isClosedOutline()` は `shapes/` の図形クラスが答え、`shapes/` の外（`ClipGroupRules`・`VectorModel`）はメソッドを読むだけで、図形種別から決め直さない。
*   `Rect.js` は REQ では「比べるためだけに読む」だが、共通メソッド `isClosedOutline()` を全図形が持つ必要があるため、`Rect.js` にも足し、コンストラクタの `resolveStrokePosition` の引数をそれに替え、塗りの条件を他の図形とそろえる（見た目・当たり・書き出しは変わらない。理由は5章にも書く）。

### 要件1: 開いた線の塗りの描画（図形クラス・書き出し）
*   **図形クラス（`shapes/Path.js`・`Ellipse.js`・`Line.js`・`Rect.js`）**：
    *   `draw` の塗る条件を `typeof this.fillColor === 'string'` にする（`isFillable()` を掛けない）。輪郭の命令は今のまま（開いたパスは `closePath` しない・弧は閉じない・直線は `moveTo`→`lineTo`）。`fill()`（引数なし＝nonzero）は開いたサブパスを始点と終点を結んで塗るので、結んだ所に線は出ない（線は今の開いた輪郭に `strokeCurrentPath` で引く）。直線は面積0なので何も見えない。
    *   `toDrawElement` の `fillColor` を図形の値そのもの（`this.fillColor`）にする。`fillGradientElementEntry(fillColor, this)` は今のまま（塗る要素だけグラデーションを書く）。
    *   `hitTestFill`：`fillColor` が文字列でなければ偽（今の条件から `isFillable()` を外す）。
        *   `Path`：今の `#fillPolygon`（開いたパスは末尾に最後の頂点を足して始点と終点を結んだ多角形）を nonzero で判定する今の式のまま（Canvas の `fill()` と同じ規則）。
        *   `Ellipse`：円は今の楕円の式のまま。弧は `isInsideOutline(x, y)`（弦で閉じた101点の多角形の `evenodd`。弓形は自己交差しないので nonzero と同じ）を返す。同じ計算を別に書かない。
        *   `Line`：`isInsideOutline(x, y)`（常に偽。面積0）を返す。
        *   `Rect`：今の式のまま（条件だけ `fillColor` が文字列）。
    *   開いた線の塗りの範囲は線の外枠（中心線の範囲）の中に収まる（弦は両端の点を結ぶため）ので、書き出しの外枠（`SpriteSerializer.#computeBounds`）・選択の外枠は変わらない。
*   **書き出したJSの `draw`（`io/CodeExporter.js` の `DRAW_SOURCE`）**：`drawElement` の `shouldFill` を `typeof element.fillColor === 'string' && (kind が polyline・ellipse・bezierPath のどれか)` にする（`element.closed === true` を外す）。`quadratic`（版7以前の曲線。今の書き出しは作らない）は今のまま塗らない。輪郭の命令（`traceElement`）・`fillOutline`（evenOdd は false）は今のまま。今までに書き出したJSは自分の `draw` を埋め込んでおり、開いた要素の `fillColor` は `null` なので見た目は変わらない。
*   **`source` の無いJSを開くとき（`io/DrawElementReader.js`）**：`readStyle` の第2引数を「書き出しの `draw` が塗る種類の要素か」の意味に改め、`polyline`（直線になる2点を含む）・`bezierPath`・`ellipse` は閉じているかを問わず真（`fillColor` が文字列なら読む）、`quadratic` は偽（今のまま `null`）にする。書き出したJSと開いた結果の見た目がそろう。

### 要件2: 当たり判定
*   `core/PointHitRules.js` は変えない（図形の `hitTest`・`hitTestFill` を呼ぶだけ。塗られていない図形は `hitTestFill` が偽）。要件1の `hitTestFill` の変更で、塗りのある開いた線は塗った範囲も当たり、塗りのない開いた線は線の上だけが当たる。重なりは今の手前優先のまま。
*   複合パスの中の図形の当たりは今のまま（`hitTestCompoundFill`）。

### 要件3: 塗りの欄・スポイト・グラデーション
*   開いたパス・弧・直線の `isFillable()` を真にする（`Path`・`Ellipse`・`Line`）。`StylePanelRules.buildStylePanelView`（塗りの欄の対象）・`sampleStyleFromShape`（スポイトの手本の塗り）・`CompoundPathRules.resolveStyleTargets`（塗りの反映先）・`ShapeStyleEditor`（塗りの付け外し・塗りの設定・グラデーションを引く・`D`・カラーピッカー）・`StyleEyedropper` は `isFillable()` と塗りの反映先を読むだけなので、コードを変えずに開いた線へ効く（JSDoc の「開いた線は塗れない」の記述だけ直す）。
*   取り消し・やり直しは今の塗りの変更と同じ経路（`ShapeStyleEditor` の1件の編集操作）。
*   線の位置は今のまま選べない：コンストラクタが `resolveStrokePosition(this.isClosedOutline(), …)` で決めるので、開いた線の `strokePosition` は `null` のまま。線の設定の小パネルの線の位置の欄（`StylePanelRules` が `strokePosition` が文字列かを読む）は変わらない。線の端・角の効き方は `resolveStrokeCapJoinUse` の端の判定を `isClosedOutline()` に替えるだけで、結果は今と同じ。
*   `palette/OptionBarStyleGroup.js` は塗りの欄の `disabled` を当てるだけなので変えない。

### 要件4: これから描く線の塗り（`core/VectorModel.js`）
*   作成途中の図形へ直前に使った値を当てる所（`startDraft`・`replaceDraft`・`updateNewShapeStyle` の作成途中の図形の枝）で、非公開の新しいメソッド `#toDraftStyle(shape)` を使う：`#toShapeStyle()` の結果のうち、`shape.isClosedOutline()` が真でなければ `fillColor` を `null` にした新しいオブジェクトを返す。`updateShapeStyles`（塗りの欄からの変更）は今のまま `#assignShapeStyle` に渡された値を当てる（開いた線にも塗りが付く）。
*   結果：四角・円（閉じた作成途中）は今のまま直前の塗り。ペン・曲線ツール・弧・フリーハンドの作成途中（開いた線）は塗りなしで描かれ、開いたまま確定すると塗りなし。始点で閉じた線（`EndpointSnapper` が閉じたパスで `replaceDraft` する。フリーハンドの閉じた線も同じ）は直前の塗り。直前に使った値（`#newShapeStyle`）は変えない。公開メソッドの形は変えない。
*   既存の線への描き足し・結合・閉じる・分割・区間の削除・点の追加削除は、`PathJoinRules` などが元の図形の `fillColor`・`fillGradient` をそのまま渡しているので変えない（確認済み）。

### 要件5: 切り抜き（`core/ClipGroupRules.js`）
*   `lendsShape` の図形の枝を `shape.isClosedOutline() || typeof shape.fillColor === 'string'` にする（閉じた図形は今のまま塗りの有無を問わず形を貸し、開いた線は塗りがあるときだけ貸す）。判定はここだけに置く。
*   形を貸す範囲の内側の判定（`isInsideOutline`。開いた線は始点と終点を結んだ形）・描き方（`DrawUnitRenderer` の `appendOutline`＋`clip('evenodd')`。開いたサブパスは `clip` で結ばれる）・書き出し（`SpriteSerializer` の `clip` 要素の `outlines`・`DRAW_SOURCE` の `drawClip`）は今のまま答えを使うだけなので変えない。点が2つの直線は面積0なので、塗りのある直線が一番下なら上は何も見えない。

### 要件6: 今までの作業データ（`io/DocumentSerializer.js`）
*   `CURRENT_DOCUMENT_VERSION` を9にし、`MIGRATIONS` に `8: migrateVersion8To9` を足す（手順は `MIGRATIONS` の JSDoc のとおり）。
*   `migrateVersion8To9(doc)`：`shapes` の要素を再帰でたどり、引数を書き換えず新しいオブジェクトを返す（変わらない要素は元の値のまま）。
    *   開いた線の要素（`type` が `'path'` で `closed !== true`、`'arc'`、`'line'`）で `fillColor` が文字列のものは、`fillColor: null` にした新しいオブジェクトにする。`fillGradient` は残す（塗りの有無は `fillColor` だけで決まるので見た目は変わらない）。文字列でない値（`null`・受理しない値）はそのまま（受理しない値の要素は今までどおり読み飛ばされる）。閉じた図形は変えない。
    *   効いている複合パスのフォルダ（`type: 'group'` で `compound === true` かつ `clip !== true`、かつ上に効いている複合パスが無い。`FolderRoleRules.readFolderRole` の決まりと同じ）の中では、子孫の図形を描画順（`children` の順、フォルダは中を展開）に並べ、先頭から「複合パスのフォルダより下で隠れていない最初の図形」（その図形自身の `visible` と、その図形と複合パスのフォルダとの間のフォルダの `visible` がどれも `false` でない。図形自身の `visible: false` も隠れている扱い）までは変えない。それより後の開いた線は上の規則で `null` にする。複合パスの中の入れ子のフォルダ（内側の複合パス・切り抜きの役割は効かない）もこの並びに含める。
        *   理由：複合パスの塗りは、見えている最初の図形（一番下の図形。`CompoundPathRules.listCompoundPaths`）の `fillColor` で、開いた図形も結んだ形として今も塗っている。一番下の図形の値を消すと複合パスの塗りが消える。一番下より前の隠れた図形は、表示を戻すと一番下になるので残す。複合パスのフォルダ自身・その上の表示は中の図形すべてに同じく効くので見ない。
    *   移行は作業データを読むすべての経路（開く・インポート・ブラウザ内のキャンバスの記録・書き出したJSの `source`）で、今の `MIGRATIONS` の仕組みのまま効く。
*   `guide/OZVE_GUIDE.md` の例の `version`・本文の版の数を同じタスクで9へ直す（`test/io/FileContentReader.guide.test.js` が例の `version` を現行版と比べるため）。

### 要件7: 書き出し（`io/SpriteSerializer.js`・`guide/OZVE_GUIDE.md`）
*   **書き出し形式の版**：`SPRITE_FORMAT_VERSION` を7から8へ上げる。理由：`SpriteSerializer.js` の決まり「版を上げる基準：エンジンが読む部分（`elements` の形と意味など）が変わったとき（古い読み手が無視すると正しく描けなくなる場合を含む）」に当たる。今までは開いた要素（`closed` が `true` でない `polyline`・`bezierPath`・`ellipse`）の `fillColor` は常に `null` で、読む側は開いた要素を塗らなかった。版8からは開いた要素も `fillColor` が文字列なら塗る（意味が変わる）ため、古い読み手は版8のデータの開いた線の塗りを描けない。`checkFormat` は版1〜8を受理する（今までのJS・`asset/sprite/` の版7のアイコンはそのまま読める）。
*   描画要素の表（`DrawElement` の typedef など）の `fillColor`・`fillGradient` の説明を「開いた要素も、図形の `fillColor` が文字列なら書き、読む側は塗る（始点と終点を結んだ形）」に直す。
*   PNG出力（`SpriteRasterizer`）・確認用ページ（`sprite-check.html`）は書き出したJSの `draw` を使い、サムネイル（`ThumbnailRenderer`）は図形の `draw` を使うので、個別の作業は要らない（読んで確認済み）。
*   `guide/OZVE_GUIDE.md`：開いた線の塗りの約束（3章の各節・4.3〜4.5・5.7 切り抜き・7.1 版8以前の開いた線の塗りの扱い・9.4 開いたサブパスを塗る書き直し）を直す。
*   エンジンへの連絡票：5章の末尾に下書きを置き、最後のタスクで実装に合わせて確定する。

### 要件8: 変えないこと
*   閉じた図形の塗り・線の位置・当たり・切り抜き・書き出しは、条件が同じ値になる（閉じた図形の `isFillable()`・`isClosedOutline()` はどちらも真、塗りの条件は `fillColor` が文字列で今と同じ）ので変わらない。
*   複合パス（`CompoundPathRules`・`CompoundPathRenderer`・書き出しの `compoundPath`）は変えない。
*   直前に使った値（`#newShapeStyle`）は、開いた線を描いても変えない（作成途中の図形に当てる値だけを変える）。
*   `HistoryManager` は変えない。`VectorModel` の公開メソッドの形は変えない。新しい import は足さない。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/shapes/`（図形クラス・共通の関数）、`./js/core/`（`ShapeFactory` の先頭の説明・`VectorModel`・`ClipGroupRules`・`CompoundPathRules` の JSDoc）、`./js/edit/`（JSDoc のみ）、`./js/io/`（`DocumentSerializer`・`SpriteSerializer`・`CodeExporter`・`DrawElementReader`）、`./guide/`、`./test/`
*   **関連する論理クラス**: `Path`・`Ellipse`・`Line`・`Rect`（`isClosedOutline` を足す・塗りの条件）、`StrokePosition`・`StrokeCapJoin`・`FillGradient`（共通の関数・説明）、`VectorModel`（作成途中の図形のスタイル）、`ClipGroupRules`（形を貸せるか）、`DocumentSerializer`（版9と移行）、`SpriteSerializer`（書き出し形式の版8）、`CodeExporter`（`DRAW_SOURCE`）、`DrawElementReader`（`source` の無いJSの読み方）

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `shapes/`：図形種別ごとのデータ保持・描画・当たり判定・図形データとの相互変換。図形クラス（種別ごとに1ファイル）／図形クラスなどが使う共通の関数（`ShapeGeometry`・`ShapeDataValidation`・`StrokePosition`・`StrokeCapJoin`・`FillGradient`・`BezierHandle`・`EllipseBezier`）／図形をまたぐ規則の3種類。図形クラスに基底クラスは無く、共通部分は関数の切り出しで共有する。
    *   `core/`：横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー。`core/ → shapes/` の import は `ShapeFactory`（と `RotationRules` → `ShapeGeometry`）だけ。ほかの `core/` は図形のメソッド・値を読むだけ。
    *   `edit/`：図形種別の分岐・図形固有のプロパティ名を知らない（例外は `StylePanelRules`・`ShapeStyleEditor`。共通プロパティのスタイル7つを読む）。`edit/ → core/` は規則のファイルだけ。
    *   `io/`：作業データ形式の変換・スプライト（書き出し形式）の組み立てなど。`io/ → core/` の import は可。
    *   `palette/`：DOM操作専任。注入された値とコールバックのみ。
    *   `guide/`：外のAIが作業データを書くための資料。例は `test/` のテストが読み込んで確かめる。
*   **責務の持ち主（同2章）**：
    *   作業データの形式とその版 → `js/io/DocumentSerializer.js` だけ（旧版の知識は `MIGRATIONS` に閉じる）。
    *   スプライトデータ形式の識別子とその版 → `js/io/SpriteSerializer.js` だけ。
    *   履歴の積み方 → `js/core/HistoryManager.js` の `beginEdit`・`commitEdit` だけ（本REQでは変えない）。
    *   線の位置を選べるか（閉じた図形か）を図形の線の位置の値（選べない形は `null`）に表すこと → `js/shapes/StrokePosition.js` の `resolveStrokePosition` だけ（`shapes/` の外は図形の `strokePosition` の値を読むだけ）。
    *   線の端・角が効くか（開いた線か・角のある図形か）の判定 → `js/shapes/StrokeCapJoin.js` の `resolveStrokeCapJoinUse` だけ（`shapes/` の外は `getStrokeCapJoinUse()` の結果を読むだけ）。
    *   線を含む外枠の求め方 → `js/io/SpriteSerializer.js` の `#computeBounds` だけ。
    *   効いている切り抜き（一番下が形を貸せるか・形を貸す範囲・隠れたとき）と形の内側の判定 → `js/core/ClipGroupRules.js` だけ（描画・当たり判定・一覧・書き出しはその答えを使う）。
    *   描く単位の作り方 → `js/core/CompoundPathRules.js` の `buildDrawUnits` だけ。切り抜いて描く描き方 → `js/core/DrawUnitRenderer.js` の `drawUnit` だけ（書き出したJSの `draw` は `DRAW_SOURCE` に写し、一致テストで確かめる）。
    *   グラデーションの値の決まりと変形に合わせて動かす計算 → `js/shapes/FillGradient.js` だけ。
*   **ソースの引き方（同3章）**：細則の正本は関数・クラス・typedef の JSDoc。仕様を変えるときはクラスとメソッドの JSDoc を併せて直す。図形種別の追加・契約の手順 → `js/core/ShapeFactory.js` の先頭。作業データの版の追加 → `DocumentSerializer` の `MIGRATIONS` の JSDoc。書き出したJSの `draw` の約束の変更 → `CodeExporter` の `toModuleText` の JSDoc（資料 `guide/OZVE_GUIDE.md` を直す手順）。テストのためにソースを変えない。判定・規則を変えたらテストも直す。
*   **関係するファイルの先頭の責務定義（抜粋）**：
    *   `Path.js`：パスのデータ保持・Canvasへの描画処理・当たり判定、図形データとの相互変換・描画要素への変換・変形を当てた新しい図形の生成・ヒゲの一覧と引いた新しい図形の生成。
    *   `Ellipse.js`：円・楕円・弧のデータ保持・描画処理・当たり判定、図形データとの相互変換・描画要素への変換・変形を当てた新しい図形の生成。
    *   `Line.js`・`Rect.js`：直線・矩形のデータ保持・描画処理・当たり判定、相互変換、描画要素への変換、変形を当てた新しい図形の生成。
    *   `StrokePosition.js`：線の位置の値と、図形が線の位置を選べるか（閉じた図形か）による値の決め方、データでの持ち方、線を描く命令。
    *   `StrokeCapJoin.js`：線の端・角の値と受理、データでの持ち方、端・角が効く図形かの判定。
    *   `FillGradient.js`：グラデーションの値の形・受理・写し・変形の当て方と描き方（`fillCurrentPath`）。
    *   `ShapeFactory.js`：図形種別一覧の正本と、種別に応じた生成・復元の振り分け（先頭に図形種別の追加手順＝共通メソッド契約の説明）。
    *   `VectorModel.js`：図形・選択などの状態の持ち主（作成途中の図形の生成・置き換え・確定と、新しく描く図形のスタイル＝直前に使った値を当てる所）。
    *   `ClipGroupRules.js`：切り抜きのフォルダの規則（効いている切り抜きの判定＝一番下が形を貸せるか・形を貸す範囲・隠れたとき、形の内側の判定）。
    *   `CompoundPathRules.js`：複合パスの規則（中身と一番下の図形・描く単位・塗られた所の判定・スタイルの反映先への読み替え）。図形は `isInsideOutline`・`isFillable` と共通プロパティのスタイルだけを読む。
    *   `StylePanelRules.js`・`ShapeStyleEditor.js`・`StyleEyedropper.js`：オプションバーの線・塗りの欄の表示の規則、スタイルの反映の編集操作、スポイト。
    *   `DocumentSerializer.js`：作業データ形式のシリアライズ・デシリアライズと旧版からのマイグレーション。
    *   `SpriteSerializer.js`：スプライトデータ形式の定義と判別（識別子・版）、描画要素・外枠・`source` の組み立て。
    *   `CodeExporter.js`：スプライトJSのテキストの組み立て（共通の描画処理 `DRAW_SOURCE` の埋め込み）と取り出し。
    *   `DrawElementReader.js`：描画要素1つを図形データへ変換する規則（`source` の無いJSを開くとき）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし（計画時点）。
    *   2章「線の位置を選べるか（閉じた図形か）…→ `resolveStrokePosition` だけ」「線の端・角が効くか（開いた線か・角のある図形か）…→ `resolveStrokeCapJoinUse` だけ」は、受け取る値が `isFillable()` から `isClosedOutline()` に替わるだけで、行の文面（持ち主・読み方）は今のまま正しい。
    *   2章「効いている切り抜き…→ `ClipGroupRules.js` だけ」も文面のまま正しい（形を貸せるかの中身は `ClipGroupRules` の JSDoc に書く）。
    *   3章「無い機能・やらないこと」の「開いた線の線の位置の選択」は今のまま残る。
    *   フォルダの追加・import の向きの変更・新しい持ち主は無い（`isClosedOutline` の契約は `ShapeFactory` の先頭と各図形クラスの JSDoc に書く）。

## 3. タスクリスト
*   [x] タスク1: 閉じた輪郭かを答える共通メソッド `isClosedOutline()` を全図形に足し、線の位置・線の端の判定の受け取りをそれに替える（見た目・ふるまいは変えない）
    *   **監査** : あり（図形の共通メソッドの契約を変え、ファイルをまたぐ）
    *   **対象ファイル** :
        *   `./js/shapes/Path.js` : 更新
        *   `./js/shapes/Ellipse.js` : 更新
        *   `./js/shapes/Line.js` : 更新
        *   `./js/shapes/Rect.js` : 更新
        *   `./js/shapes/StrokePosition.js` : 更新
        *   `./js/shapes/StrokeCapJoin.js` : 更新
        *   `./js/core/ShapeFactory.js` : 更新（先頭のコメントのみ）
        *   `./test/shapes/Path.test.js`・`./test/shapes/Ellipse.test.js`・`./test/shapes/Line.test.js`・`./test/shapes/Rect.test.js` : 更新（`isClosedOutline` のテストを足す）
        *   `isFillable()` を「閉じているか」の意味で使っているテスト（`./test/edit/PathConvertEditor.items.test.js`・`./test/io/DocumentSerializer.roundtrip.test.js`・`./test/io/FileContentReader.test.js`・`./test/shapes/PathConvertRules.styles.test.js`・`./test/shapes/PathJoinRules.test.js`・`./test/shapes/PathJoinRules.close.test.js`）: 更新
    *   **作業内容** :
        *   4つの図形クラスに `isClosedOutline()` を足す（共通メソッド契約の第24メソッド。`Path` は `this.closed === true`、`Ellipse` は `this.type === 'circle'`、`Line` は常に `false`、`Rect` は常に `true`。データには保存しない）。メソッドの JSDoc に「閉じた輪郭か。線の位置を選べるか（`StrokePosition.resolveStrokePosition`）・線の端が効くか（`StrokeCapJoin.resolveStrokeCapJoinUse`）・切り抜きの形を貸せるか（`core/ClipGroupRules`）・新しく描く図形の塗り（`core/VectorModel`）が読む」と書く。`isFillable()` はこのタスクでは変えない。
        *   4つのコンストラクタの `resolveStrokePosition(this.isFillable(), …)` を `resolveStrokePosition(this.isClosedOutline(), …)` にする（`Path` は `this.closed` を入れた後に呼ぶ今の順のまま）。`strokePosition` のプロパティの JSDoc の「選べない形」の説明を合わせる。
        *   各クラスのクラス JSDoc の共通メソッド契約の列挙を24メソッドにし、`isClosedOutline` を末尾に足す（`Path`・`Ellipse`・`Line`・`Rect` の4つ。今の番号は変えない）。
        *   `Ellipse.js` の `ELLIPSE_TYPES` の JSDoc の「種別を増やす場合に揃える箇所」の分岐の一覧に `isClosedOutline` を足す（種別で分岐するため）。一覧のほかの項目（`isFillable` を含む）と「`hitTestFill` は種別の分岐を持たない」の注意はこのタスクでは変えない（`hitTestFill` はタスク4、`isFillable` はタスク6で直す）。
        *   `StrokePosition.js`：`resolveStrokePosition` の第1引数を `closed`（閉じた輪郭か。`isClosedOutline()` の結果）に改め（名前と JSDoc）、先頭の決まりのコメントの「選べる図形：塗れる形（`isFillable()` が真…）」を「閉じた図形（`isClosedOutline()` が真＝四角・円・閉じたパス）」に、「`isFillable()`・種別から決め直さない」を「`isClosedOutline()`・種別から決め直さない」に直す。
        *   `StrokeCapJoin.js`：`resolveStrokeCapJoinUse` の端を `shape.isClosedOutline() !== true` にし、JSDoc（引数の型 `{isClosedOutline: function(): boolean, toDrawElement: function(): Object}`・読むもの）と先頭の決まりのコメントの「端は開いた線（`isFillable()` が偽）」「`isFillable()` から決め直さない」を `isClosedOutline()` に直す。
        *   `ShapeFactory.js` の先頭の図形種別の追加手順：「23メソッドの契約」を24にし、「閉じた輪郭か（`isClosedOutline()`）は各図形クラスだけが答える。ほかのモジュールは種別から決めず、`isClosedOutline()` を通して読む（`StrokePosition`・`StrokeCapJoin`・`ClipGroupRules`・`VectorModel`）」の行を足し、線の位置の行を `resolveStrokePosition(this.isClosedOutline(), …)`・「閉じた形は `toJSON`・`toDrawElement` で…」に直す。
        *   テスト：4つの図形クラスのテストへ `isClosedOutline` の真偽（開いた／閉じたパス、円／弧、直線、四角。塗りの有無で変わらないこと）を足す。上に挙げたテストのうち、`isFillable()` を「閉じているか」を確かめる意味で使っている所を `isClosedOutline()` に置き換える（このタスクでは値は同じ。「塗れるか」の意味で使っている所はタスク6で直すので触れない）。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク1」に作業内容を記入する。開発資料に影響が出たら2章の『開発資料の更新予定』に追記する（資料本体は変えない）。
*   [x] タスク2: 作業データの版を9に上げ、移行で開いた線の塗りを塗りなしにする（複合パスの一番下の図形を除く）
    *   **監査** : あり（作業データの形と版・移行）
    *   **対象ファイル** :
        *   `./js/io/DocumentSerializer.js` : 更新
        *   `./guide/OZVE_GUIDE.md` : 更新（版の数だけ）
        *   `./test/io/DocumentSerializer.migration.test.js` : 更新（移行のテストを足す）
        *   出力の版を8と確かめているテスト（`./test/edit/ItemStateEditor.test.js`・`./test/edit/PathSplitEditor.items.test.js`・`./test/edit/PathVertexEditor.items.test.js`・`./test/edit/TransformInputEditor.test.js`・`./test/io/DocumentSerializer.collapsed.test.js`・`./test/io/DocumentSerializer.compound.test.js`・`./test/io/DocumentSerializer.items.test.js`・`./test/io/DocumentSerializer.opacity.test.js`・`./test/io/DocumentSerializer.roundtrip.test.js`・`./test/io/SpriteSerializer.items.test.js`・`./test/io/SpriteSerializer.source.test.js`・`./test/io/SpriteSerializer.test.js`・`./test/io/SpriteSerializer.visibility.test.js` ほか `node --test` で落ちるもの）: 更新
    *   **作業内容** :
        *   `migrateVersion8To9(doc)` を足す（2章の要件6の規則。再帰でたどり、引数を書き換えず、変わらない要素は元の値。極端に深い・循環する入れ子は今の移行と同じく再帰の限界の例外で全体の読み込み失敗）。複合パスの一番下を決める補助は非公開の関数としてこのファイルの中に置く（旧版の知識を `MIGRATIONS` の外へ出さない）。JSDoc に、何を変えるか・複合パスの一番下（と、それより前の隠れた図形）を残す理由・`fillGradient` を残す理由・版を上げた理由（古いエディタ（版8まで）が開いた線の塗りを描かずに開くと見た目が変わるため。版を上げれば全体が断られる）を書く。
        *   `MIGRATIONS` に `8: migrateVersion8To9` を足し、`MIGRATIONS` の JSDoc の「現時点の登録」に版8→版9の行を足す。`CURRENT_DOCUMENT_VERSION` を9にし、その JSDoc に「版9は開いた線（開いたパス・弧・直線）も `fillColor` が文字列なら塗る（始点と終点を結んだ形の内側）。版8以前の開いた線の `fillColor` は版8→9の変換で `null` にする（複合パスの一番下の図形は除く）」を足す。`DocumentData` の typedef の「現行版8」「シリアライズは常に現行版の8」を9にし、`fillColor` の説明に「開いた線も塗る」を足す。
        *   `guide/OZVE_GUIDE.md` の版の数を直す：2.1 の表の `version` の値（8→9）、2.6 の「現行版（8）」、例の `"version": 8`（3か所）、3.6 の「版8では書かない」と3.8 の「版8では読めない」を「版8以降では」に、7.1 の「保存すると版8になる」を「保存すると版9になる」に。開いた線の塗りの説明はタスク8で直すので、このタスクでは版の数だけを直す。
        *   テスト：移行のテストを足す（開いたパス・弧・直線の `fillColor` が `null` になる／閉じたパス・四角・円は変わらない／`fillGradient` は残る／`fillColor` が文字列でない値はそのまま／入れ子のフォルダの中もたどる／効いている複合パスの一番下は残り、一番下でない開いた線は `null`／一番下が隠れていれば次の見えている図形まで残る／複合パスの中の入れ子のフォルダも描画順に含める／`compound` と `clip` が両方 `true` のフォルダはふつうのフォルダ扱い／引数を書き換えない／版7以前の作業データも版9まで移る／版9の作業データは移行を通らない）。出力の版を8と確かめているテストを9に直す。ほかに `node --test` で落ちるテストがあれば、版の数の違い、または旧版の入力の開いた線の塗りが移行で `null` になることによるものだけを直す。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク2」に作業内容を記入する。開発資料に影響が出たら2章の『開発資料の更新予定』に追記する。
*   [x] タスク3: 新しく描く開いた線（作成途中の図形）を塗りなしにする
    *   **監査** : あり（モデルの新しい規則）
    *   **対象ファイル** :
        *   `./js/core/VectorModel.js` : 更新
        *   `./test/core/VectorModel.replaceDraft.test.js`・`./test/core/VectorModel.style.test.js` : 更新（テストを足す）
        *   作成途中・確定した開いた線の塗りを確かめているテスト（`./test/edit/EndpointSnapper*.test.js` など `node --test` で落ちるもの）: 更新
    *   **作業内容** :
        *   非公開のメソッド `#toDraftStyle(shape)` を足す：`#toShapeStyle()` の結果を写し、`shape.isClosedOutline()` が真でなければ `fillColor` を `null` にした新しいオブジェクトを返す（JSDoc に「新しく描く開いた線は塗りなし。閉じた形になった作成途中の図形だけ直前に使った塗り。直前に使った値そのものは変えない。閉じているかは図形の `isClosedOutline()` を読むだけで、種別から決め直さない」を書く）。
        *   `startDraft`・`replaceDraft`・`updateNewShapeStyle`（作成途中の図形があるときの枝）の `this.#assignShapeStyle(…, this.#toShapeStyle())` を `this.#assignShapeStyle(…, this.#toDraftStyle(…))` にする。`updateShapeStyles` は変えない。公開メソッドの形は変えない。
        *   JSDoc を直す：`startDraft`（「塗れない形も `fillColor` を持つ（描かれないが保持する）」を「開いた線（直線・曲線・弧・開いたパス）の作成途中は塗りなし」に）、`replaceDraft`（(3) に「開いた線は塗りなし、閉じた線は直前に使った塗り」）、`updateNewShapeStyle`、`#toShapeStyle`（作成途中の図形へは `#toDraftStyle` を通すこと）、`NewShapeStyle` の typedef の `fillEnabled`・`fillColor` の説明（開いた線を描いても値は変わらない）。
        *   テスト：塗りありの直前の値で、開いた線の作成途中（ペンの2点の開いたパス・弧・曲線ツール）の `fillColor` が `null`、四角・円は直前の塗り、閉じたパスで `replaceDraft` すると直前の塗り、開いたパスで `replaceDraft` すると `null`、作成途中が開いた線のときに `updateNewShapeStyle` で塗りを変えても `null` のまま、どれも `getNewShapeStyle()` の塗りの値が変わらないことを足す。今の作成途中・確定した開いた線が直前の塗りを持つことを確かめているテストは、新しい決まり（塗りなし）に直す。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク3」に作業内容を記入する。開発資料に影響が出たら追記する。
*   [x] タスク4: 塗りの値を持つ開いた線を描く・当てる・書き出す（塗られているか＝`fillColor` が文字列にそろえる）
    *   **監査** : あり（描画・当たり・書き出したJSの `draw` の変更、ファイルをまたぐ）
    *   **対象ファイル** :
        *   `./js/shapes/Path.js`・`./js/shapes/Ellipse.js`・`./js/shapes/Line.js`・`./js/shapes/Rect.js` : 更新
        *   `./js/shapes/FillGradient.js` : 更新（先頭の決まりのコメントのみ）
        *   `./js/core/ShapeFactory.js` : 更新（先頭のコメントのみ）
        *   `./js/io/CodeExporter.js` : 更新（`DRAW_SOURCE` の `drawElement`）
        *   `./js/io/DrawElementReader.js` : 更新（`readStyle` とその呼び出し）
        *   テスト（`./test/shapes/Path.test.js`・`Ellipse.test.js`・`Line.test.js`・`Rect.test.js`・`FillGradient.shapes.test.js`、`./test/io/CodeExporter.test.js`・`DrawElementReader.test.js`・`DrawElementReader.fillGradient.test.js`・`SpriteSerializer.test.js`・`SpriteSerializer.fillGradient.test.js`・`SpriteRoundTrip.test.js`・`FileContentReader.test.js`、`./test/core/PointHitRules.test.js` ほか `node --test` で落ちるもの）: 更新
    *   **作業内容** :
        *   4つの図形クラスの `draw`・`hitTestFill`・`toDrawElement` を2章の要件1のとおりにする（塗る条件は `typeof this.fillColor === 'string'`、`toDrawElement` の `fillColor` は図形の値、`Ellipse` の弧の `hitTestFill` は `isInsideOutline`、`Line` の `hitTestFill` は `isInsideOutline`）。`isFillable()` はこのタスクでは変えない（塗りの欄の対象はタスク6）。
        *   JSDoc を直す：各クラスのクラス JSDoc（`Ellipse` の `ELLIPSE_TYPES` の説明は、「種別を増やす場合に揃える箇所」の分岐の一覧に `hitTestFill` を足し（円と弧で分岐するため）、「`hitTestFill` は種別の分岐を持たない（塗れるかを`isFillable()`に通すだけ）…」の注意を今の形（塗られているかは `fillColor` が文字列か。弧は `isInsideOutline` の弓形。塗れる種別を増やすときは式の見直しが要る）に直す。一覧の `isFillable` はタスク6で外すので、このタスクでは残す。タスク1で足した `isClosedOutline` はそのまま）、コンストラクタの `fillColor`・`fillGradient` の引数とプロパティの説明（「塗れない形でも保持する（描かないだけ）」→「開いた線も塗る（始点と終点を結んだ形）」）、`draw`・`hitTestFill`・`toDrawElement`・`toJSON` の塗りの条件の説明、`Path` の `#fillPolygon` の「`hitTestFill` は開いたパスで先に偽を返す」の説明、`Ellipse.hitTestFill` の「弧の塗りを入れるときは見直すこと」の注意（入れた後の形に）。
        *   `FillGradient.js` の先頭の「持つ図形と塗る条件」を「塗るのは `fillColor` が文字列のとき（開いた線も始点と終点を結んだ形）」に直す。
        *   `ShapeFactory.js` の先頭の「`hitTestFill` は塗れない形なら常に偽を返す」を「塗られている（`fillColor` が文字列）ときだけ内側を判定し、そうでなければ偽を返す。`draw`・`toDrawElement` も同じ条件で塗る」に直す。
        *   `CodeExporter.js` の `DRAW_SOURCE`：`drawElement` の `shouldFill` から `element.closed === true` を外し、そのコメント（「ほかの要素で塗るのは…closed が true の要素だけ」）を「fillColor が文字列で kind が polyline・ellipse・bezierPath のいずれか（closed を問わない。開いた輪郭は始点と終点を結んだ形として塗り、線は開いたまま描く）」に直す。`DRAW_SOURCE` の定数の JSDoc の塗りの規則の説明も合わせる。
        *   `DrawElementReader.js` の `readStyle` の第2引数を2章の要件1のとおりの意味（書き出しの `draw` が塗る種類の要素か）に改め、`convertPolyline`（直線・パスとも）・`convertBezierPath`・`convertEllipse` は真、`convertQuadratic` は偽を渡す。JSDoc を合わせる。
        *   テスト：開いたパス（直線の区間・曲線の区間）・弧・直線・点2つのパスに塗りの色を付けたときの `draw` の命令（パス → 塗り → 線。`closePath` しない）・`hitTestFill`（結んだ形の内側は真、外は偽、塗りなしは偽、弧の弓形、直線は常に偽、3点の開いたパスは三角形の内側）・`toDrawElement` の `fillColor`・`fillGradient` を確かめる。`CodeExporter` の見た目の一致に塗りのある開いた図形（開いたパス・開いた曲線のパス・弧・直線、グラデーションの塗りを含む）を足し、「塗れない形に fillColor がある」「closed が true でない polyline/ellipse は塗らない」のテストを新しい決まりに直す（`quadratic` は塗らないまま）。`DrawElementReader` は開いた要素の塗りを読む（`quadratic` は読まない）ことに直す。`PointHitRules` の「塗れない形が fillColor を持っていても内側は空白」は、塗りのある開いた線の内側に当たる・塗りなしは空白に直す。ほかに落ちるテストは、開いた線の塗りを描く・当てる・書く決まりに合わせて直す。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク4」に作業内容を記入する。開発資料に影響が出たら追記する。
*   [x] タスク5: 切り抜きのフォルダの一番下が塗りのある開いた線なら形を貸す
    *   **監査** : あり（切り抜きの判定の変更）
    *   **対象ファイル** :
        *   `./js/core/ClipGroupRules.js` : 更新
        *   `./test/core/ClipGroupRules.test.js` : 更新（テストを足す）
        *   `./test/io/CodeExporter.clip.test.js` : 更新（一致テストを1つ足す）
    *   **作業内容** :
        *   `lendsShape` の図形の枝を `baseItem.shape.isClosedOutline() || typeof baseItem.shape.fillColor === 'string'` にし、JSDoc を「閉じた図形（`isClosedOutline()` が真）は塗りの有無を問わず、開いた線は塗りのある（`fillColor` が文字列）ときだけ形を貸せる種類」に直す。
        *   先頭の責務定義の「図形は `isFillable`・`isInsideOutline` だけを読む」を「図形は `isClosedOutline`・`fillColor`・`isInsideOutline` だけを読む」に、決まりのコメントの「一番下が『形を貸せる種類』（`isFillable()` が真の図形、または複合パスのフォルダ）。直線・曲線・弧・開いたパス（塗りの範囲を持たない図形）…が一番下なら効かない」を新しい決まり（閉じた図形・塗りのある開いた線・複合パスのフォルダが形を貸す。塗りのない開いた線・ふつうのフォルダ・切り抜きのフォルダは効かない。開いた線の形は始点と終点を結んだ形で、点が2つの直線は面積0のため上は見えない）に直す。
        *   テスト：一番下が塗りのある開いたパス・弧なら効き、結んだ形の内側だけが見える（`isInsideClipShape`）／塗りのない開いたパス・弧・直線なら効かない（今のテストはそのまま通ること）／塗りのある直線なら効くが内側は無い、を足す。`CodeExporter.clip.test.js` に一番下が塗りのある開いたパスの切り抜きの見た目の一致を1つ足す。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク5」に作業内容を記入する。開発資料に影響が出たら追記する。
*   [x] タスク6: 開いた線を塗りの欄・スポイト・グラデーションの対象にする（`isFillable()` を全図形で真にする）
    *   **監査** : あり（塗りの欄の対象の変更、ファイルをまたぐ）
    *   **対象ファイル** :
        *   `./js/shapes/Path.js`・`./js/shapes/Ellipse.js`・`./js/shapes/Line.js`・`./js/shapes/Rect.js` : 更新（`isFillable` とその JSDoc）
        *   `./js/core/ShapeFactory.js` : 更新（先頭のコメントのみ）
        *   `./js/core/CompoundPathRules.js` : 更新（JSDoc のみ）
        *   `./js/edit/StylePanelRules.js`・`./js/edit/ShapeStyleEditor.js`・`./js/edit/StyleEyedropper.js` : 更新（JSDoc のみ）
        *   テスト（`./test/shapes/Path.test.js`・`Ellipse.test.js`・`Line.test.js`・`OutlineMethods.test.js`、`./test/edit/StylePanelRules.test.js`・`ShapeStyleEditor.test.js`・`StyleEyedropper.test.js`・`CompoundStyle.test.js`・`PathConvertEditor.items.test.js`、`./test/core/CompoundPathRules.test.js` ほか `node --test` で落ちるもの）: 更新
    *   **作業内容** :
        *   `Path`・`Ellipse`・`Line` の `isFillable()` を常に `true` にする。4つの図形クラスの `isFillable()` の JSDoc を「塗りの欄（塗りの付け外し・塗りの設定・スポイトの塗り・グラデーションのツール・`D`）の対象になる形か。今はすべての図形で真。塗りを描くか（`fillColor` が文字列か）・閉じているか（`isClosedOutline`）とは別」に直す（`Rect` は文面だけ合わせる）。
        *   `Ellipse.js` の `ELLIPSE_TYPES` の JSDoc の「種別を増やす場合に揃える箇所」の分岐の一覧から `isFillable` を外す（種別の分岐が無くなるため。タスク1・4で足した `isClosedOutline`・`hitTestFill` は残す）。
        *   `ShapeFactory.js` の先頭の「塗れるかは各図形クラスの `isFillable()` だけが決める…（`CompoundPathRules`・`PointHitRules`・`StylePanelRules`）」を「塗りの欄の対象になるかは各図形クラスの `isFillable()` だけが決める。ほかのモジュールは種別から決めず `isFillable()` を通して読む（`CompoundPathRules`・`StylePanelRules`）」に直す。
        *   `CompoundPathRules.resolveStyleTargets`・`StylePanelRules`（`buildStylePanelView`・`sampleStyleFromShape` ほか）・`ShapeStyleEditor`（先頭の責務の「塗りは塗れる形だけ」、`setFillType` の「（開いた線だけなど）」ほか）・`StyleEyedropper`（先頭の説明）の JSDoc のうち、開いた線が塗れないことを前提にした記述を、今の決まり（塗りの対象は `isFillable()` が真の図形＝今はすべての図形。複合パスの中の図形は一番下の図形へ）に直す。コードは変えない。
        *   テスト：開いたパス・弧・直線の `isFillable()` が真であることに直す。塗りの欄（`buildStylePanelView`）が開いた線だけの選択でも有効で、塗りの値が開いた線の `fillColor` で決まること、`sampleStyleFromShape` が開いた線から `fillColor`・`fillGradient` を取り込み `strokePosition` を取り込まないこと、`ShapeStyleEditor` の塗りの付け外し・塗りの設定・`commitColor(fill)`・`applyStyle`・`resetColors`・グラデーションを引く記録が開いた線にも当たり取り消しで戻ること、`StyleEyedropper` で塗りのある開いた線から塗りを取れることを確かめる形に、「塗れない形」を前提にしたテストを直す（塗りの対象が無い選択の確かめは、反映先の無い選択（複合パスの一番下が変えられない等）や選んでいない状態で残せるものは残す）。`CompoundPathRules` の `fillShapes` のテストを、開いた線も入る形に直す。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク6」に作業内容を記入する。開発資料に影響が出たら追記する。
*   [x] タスク7: 書き出し形式の版を8に上げ、描画要素の説明を開いた線の塗りに合わせる
    *   **監査** : あり（書き出し形式の版）
    *   **対象ファイル** :
        *   `./js/io/SpriteSerializer.js` : 更新
        *   書き出し形式の版を7と確かめているテスト（`./test/edit/CompoundPath.flow.test.js`・`./test/edit/TransformInputEditor.test.js`・`./test/io/FileContentReader.test.js`・`./test/io/SpriteSerializer.compound.test.js`・`./test/io/SpriteSerializer.items.test.js`・`./test/io/SpriteSerializer.opacity.test.js`・`./test/io/SpriteSerializer.test.js`・`./test/io/SpriteSerializer.visibility.test.js` ほか `node --test` で落ちるもの）: 更新
    *   **作業内容** :
        *   `SPRITE_FORMAT_VERSION` を8にし、その JSDoc に「版8以降は、開いた要素（`closed` が `true` でない `polyline`・`bezierPath`・`ellipse`）も `fillColor` が文字列なら塗る（始点と終点を結んだ形の内側。結んだ所に線は描かない）。今までは開いた要素の `fillColor` は常に `null` で、古い読み手は開いた要素を塗らないため、版を分けている」を足し、版7の行の「`checkFormat` は版1〜7を受理する」を今の形（`checkFormat` は版1〜現行版を受理する）に直す。
        *   `DrawElement` の typedef の `fillColor`（「塗れない形の図形からは null…」→「図形の `fillColor` の値（開いた線も）」）・`fillGradient`（版6）の説明の「塗れない形の要素は持たない」・`quadratic` の行（今のまま `fillColor` は常に `null`）・`SpriteData` の typedef の「書き出し形式・版7」「現行は7」を直す。読む側の規則（書き出したJSの `draw`・`DrawElementReader` は開いた要素も塗る、`quadratic` は塗らない）を書く。
        *   テスト：`formatVersion` を7と確かめているテストを8に直す。`checkFormat` が版8を受理し版9を断ることを確かめるテストがあれば合わせる（無ければ足す）。
        *   JSDoc の記載漏れが無いことを確かめ、RES の4章「タスク7」に作業内容を記入する。開発資料に影響が出たら追記する。
*   [x] タスク8: 外のAIに渡す資料 `guide/OZVE_GUIDE.md` を開いた線の塗りの約束に合わせる
    *   **監査** : あり（外のAIが従う約束（5.7 切り抜きの条件・7.1 版8以前の開いた線の塗りの移行・9.4 開いたサブパスの手引きなど）を変え、中身の判断が要る）
    *   **対象ファイル** :
        *   `./guide/OZVE_GUIDE.md` : 更新
    *   **作業内容** :
        *   次の記述を、開いた線（`arc`・`line`・開いた `path`）も `fillColor` が文字列なら塗られる（始点と終点を直線で結んだ形の内側。弧は弓形。結んだ所に線は描かれない。点が2つの `line`・`path` は面積が無いので見えない）約束に直す：3.1 の共通のキーの表の `fillColor` の行とその下の段落、3.4 `arc`・3.5 `line`・3.6 `path` の「塗れない」の行、3.8 の「塗れない形の `fillColor` は `null` にしておく」、4.3 塗り、4.4 グラデーションの「塗れない形には書いても描かれない」、4.5 書き方のこつ（塗らない開いた線は `fillColor` を省く、に）、5.7 切り抜き（効くのは一番下が閉じた図形・塗りのある開いた線・複合パスのフォルダのとき。形だけを貸すときに `fillColor`・`strokeColor` を両方 `null` にできるのは閉じた図形だけで、開いた線は塗りが要る）。
        *   7.1 に「版8以前のファイルの開いた線（`arc`・`line`・開いた `path`）の `fillColor` は、開くと `null`（塗りなし）になる（版8までは描かれていなかったため。複合パスのフォルダの一番下の図形は除く）」を足す。7.3 に「開いた線の塗りも、書き出した JS でエディタと同じに描かれる」を足す。
        *   9.4 の「線を引いてから塗る、または開いたサブパスを塗りつつ開いたまま線を引くときは、2つの図形に分ける」（1070行付近の1か所）を、「開いたサブパスを `fill` してから同じパスを開いたまま `stroke` するときは、開いた `path` 1つ（`fillColor` と `strokeColor` を両方書く）にできる。線を引いてから塗るときは今までどおり2つに分ける」に直す。
        *   例（`ozve-document`・`ozve-shape`）は変えない（`test/io/FileContentReader.guide.test.js` が通ること）。
        *   RES の4章「タスク8」に作業内容を記入する。
*   [x] タスク9: JSDoc の記載漏れと、開いた線は塗れないという古い記述が残っていないことを確かめる
    *   **監査** : なし（コメントの確認と文言）
    *   **対象ファイル** :
        *   `./js/shapes/PathSplitRules.js` : 更新（JSDoc のみ。`pieceToPath` の「開いた線では塗りが描かれないが、結合で閉じ直すと塗りが戻る」）
        *   `./js/shapes/PathJoinRules.js` : 更新（JSDoc のみ。閉じるの説明の「開いたパスの塗りが閉じることで現れる」・半月形の「塗れる」など）
        *   `./js/shapes/ShapeDataValidation.js` : 更新（JSDoc のみ。`fillGradient` の検査の「塗りなし・塗れない形でも同じ検査をする」、「線なし（`strokeColor: null`）で塗れない形（または塗りなし）の図形は描画では何も描かれない」）
        *   タスク1〜7で変えたファイル : 必要なら更新（JSDoc のみ）
    *   **作業内容** :
        *   `js/` で「塗れない」「`isFillable`」「塗れる形」を検索し、開いた線は塗れない・描かれないことを前提にした古い記述を、今の決まり（開いた線も `fillColor` が文字列なら始点と終点を結んだ形で塗る。塗りの欄の対象は `isFillable()`。閉じているかは `isClosedOutline()`）に直す。対象は上に挙げたファイルと、タスク1〜7で変えたファイルに限る。ほかのファイルに古い記述が見つかったら直さずに5章に書く。
        *   全タスクで足した・変えた関数・メソッドに JSDoc（`@param`・`@returns`）があることを確かめる（`node tools/check-rules.js` の `jsdoc` が通ること）。
        *   RES の4章「タスク9」に作業内容を記入する。
*   [x] タスク10: 各タスクで記録した『開発資料の更新予定』を確認し、開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新（2章『開発資料の更新予定』に反映すべき追記があるときだけ）
    *   **作業内容** :
        *   2章の『開発資料の更新予定』を読み、反映すべき項目があれば、資料冒頭の記載基準に従い、層の地図・責務の持ち主・ソースの引き方が変わる所だけを今の形で書く（ファイルの責務・決まり・手順はソースに書き、Phase の番号・経緯は書かない）。計画時点の判断（特になし）のままなら資料を変えず、その旨と理由を4章に書く。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止であり、この最終タスクのみ明示的な例外とする。
        *   RES の4章「タスク10」に作業内容を記入する。
*   [x] タスク11: エンジンへの連絡票の文面を確定し、作業レポートを完成させる
    *   **監査** : なし（RES の文言）
    *   **対象ファイル** :
        *   `./_log/res/261213_1540_RES_Interrupt_Open_Path_Fill.md` : 更新（本RES）
    *   **作業内容** :
        *   5章の末尾の「エンジンへの連絡票（下書き）」を、実装の結果（書き出し形式の版・`DRAW_SOURCE` の塗る条件・確かめ方）に合わせて確定し、見出しを「エンジンへの連絡票」にする（そのまま貼れる形）。エンジンのリポジトリ・エンジン側の資料は変えない。
        *   4章の各タスクの記入が揃っていることを確かめ、無い所は git の差分から補わずに「未記入」と5章に書く。
        *   5章に、テストプレイで目で確かめてほしい箇所（REQ のテストプレイの項目のうち自動テストで確かめられないもの）をまとめる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 閉じた輪郭かを答える共通メソッド `isClosedOutline()` を全図形に足し、線の位置・線の端の判定の受け取りをそれに替える
*   **作業内容** :
    *   `Path`（`closed === true`）・`Ellipse`（`type === 'circle'`）・`Line`（常に false）・`Rect`（常に true）に `isClosedOutline()` を足し、クラス JSDoc の契約を24メソッドに更新（`isClosedOutline` を末尾へ）。4つのコンストラクタの `resolveStrokePosition` の第1引数を `isClosedOutline()` に替えた。`Ellipse` の `ELLIPSE_TYPES` JSDoc の分岐一覧に `isClosedOutline` を追記。
    *   `StrokePosition.resolveStrokePosition` の第1引数を `closed` に改名・JSDoc と先頭コメントを更新。`StrokeCapJoin.resolveStrokeCapJoinUse` は `shape.isClosedOutline() !== true` を読むように替え、JSDoc・先頭コメントも更新。
    *   `ShapeFactory.js` 先頭コメント：24メソッド、`isClosedOutline()` の行を追加、線の位置の行を更新。
    *   テスト：4図形のテストへ `isClosedOutline` を追加。`isFillable()` を「閉じているか」の意味で使っていた6テストファイルを `isClosedOutline()` に置換（`CompoundPathRules.test.js`・`OutlineMethods.test.js`・各図形テストの `isFillable` 自体のテストは「塗れるか」なので未変更）。
    *   `node --test` 6655件全合格、`node tools/check-rules.js` 合格。`isFillable()` は未変更。

### タスク2: 作業データの版を9に上げ、移行で開いた線の塗りを塗りなしにする
*   **作業内容** :
    *   `DocumentSerializer.js`：`migrateVersion8To9`（と補助 `isFilledOpenLineElement`）を足し、`MIGRATIONS` に `8` を登録、`CURRENT_DOCUMENT_VERSION` を9に、JSDoc（版9の説明・登録一覧・`DocumentData`）を更新。複合パスの一番下の決め方は関数内に閉じた（効いている複合パス＝`compound===true && clip!==true` で上に複合パス無し。子孫を描画順に並べ、隠れていない最初の図形（間のフォルダ・図形自身の `visible===false` でない）までを変えず、以降の開いた線を `fillColor: null` に）。
    *   `guide/OZVE_GUIDE.md`：版の数だけ直した（2.1表・2.6・例3か所・3.6/3.8の「版8以降では」・7.1の「版9になる」）。
    *   テスト：`DocumentSerializer.migration.test.js` に版8→9のテスト10件を追加、版の上限のテストを9/10に。出力の版を8と確かめていた14ファイルを9へ（`SpriteCheckInspector.test.js` の `sourceVersion` ほか。書き出し形式の版 `formatVersion` は変えていない）。`compound`・`items` テストの「版9以上は全体失敗」は版10以上に直した。
    *   `node --test` 6665件全合格、`node tools/check-rules.js` 合格。

### タスク3: 新しく描く開いた線（作成途中の図形）を塗りなしにする
*   **作業内容** :
    *   `VectorModel.js`：非公開の `#toDraftStyle(shape)` を足した（`#toShapeStyle()` の結果の `fillColor` を、`shape.isClosedOutline() !== true` のとき `null` にする）。`startDraft`・`replaceDraft`・`updateNewShapeStyle`（作成途中の図形の枝）がこれを通す。`updateShapeStyles`・公開メソッドの形・`#newShapeStyle` は変えていない。JSDoc（`startDraft`・`replaceDraft`・`updateNewShapeStyle`・`#toShapeStyle`・`NewShapeStyle` の `fillEnabled`/`fillColor`）を直した。
    *   テスト：`VectorModel.style.test.js`（開いた線は塗りなし・四角と円は直前の塗り・`updateNewShapeStyle` で開いた線は塗りなしのまま・閉じた形は変わる・直前の値が変わらない）、`VectorModel.replaceDraft.test.js`（閉じたパスは直前の塗り・開いたパスは `null`）を足し、`VectorModel.fillGradient.test.js`・`EndpointSnapper.freehand.test.js` の今の期待を新しい決まりに直した。
    *   `node --test` 6669件全合格、`node tools/check-rules.js` 合格。
    *   追記：RES 2章要件6の複合パスの一番下の決め方の文言を、図形自身の `visible: false` も隠れている扱いに直した。5章に壊れたデータの注記を足した。

### タスク4: 塗りの値を持つ開いた線を描く・当てる・書き出す
*   **作業内容** :
    *   `Path`・`Ellipse`・`Line`・`Rect` の `draw`・`hitTestFill`・`toDrawElement` を `fillColor` が文字列かの条件にそろえた（`isFillable()` は読まない。`isFillable()` 自体は未変更＝タスク6）。`Ellipse` の弧の `hitTestFill` と `Line` の `hitTestFill` は `isInsideOutline` を返す。`Path` は `#fillPolygon` のまま nonzero。`toDrawElement` の `fillColor` は図形の値そのもの。
    *   JSDoc を直した：各クラスのコンストラクタ・プロパティ・`draw`・`hitTestFill`・`toDrawElement`・`toJSON`、`ELLIPSE_TYPES`（一覧に `hitTestFill` を足し、注意を新しい形に）、`Path.#fillPolygon`、`FillGradient.js` 先頭の「持つ図形と塗る条件」、`ShapeFactory.js` 先頭の `hitTestFill` の行。
    *   `CodeExporter.js` の `DRAW_SOURCE`：`drawElement` の `shouldFill` から `closed === true` を外し、コメントを直した。`DrawElementReader.js`：`readStyle` の第2引数を `drawsFill`（書き出しの `draw` が塗る種類か）に改め、`polyline`・`bezierPath`・`ellipse` は真、`quadratic` は偽を渡す。
    *   テスト：`PointHitRules`・`CodeExporter`（開いた図形の見た目の一致を追加）・`CodeExporter.gradient`（開いた図形のグラデーションの一致を追加）・`DrawElementReader`・`DrawElementReader.fillGradient`・`SpriteSerializer`・`SpriteSerializer.fillGradient`・`Path`・`Ellipse`・`Line`・`FillGradient.shapes`・`OutlineMethods` の各テストを新しい決まりに直した。
    *   `node --test` 6674件全合格、`node tools/check-rules.js` 合格。

### タスク5: 切り抜きのフォルダの一番下が塗りのある開いた線なら形を貸す
*   **作業内容** :
    *   `ClipGroupRules.js`：`lendsShape` の図形の枝を `isClosedOutline() || typeof fillColor === 'string'` にした。`lendsShape` の JSDoc・先頭の責務定義（図形は `isClosedOutline`・`fillColor`・`isInsideOutline` だけを読む）・決まりのコメント（塗りのある開いた線が形を貸す。開いた線の形は始点と終点を結んだ形。点が2つの直線は面積0）を直した。
    *   テスト：`ClipGroupRules.test.js` に、塗りのある開いたパス・弧（弓形）・直線（効くが内側は無い）、塗りのない弧・直線（効かない）を足した。`CodeExporter.clip.test.js` に一番下が塗りのある開いたパスの切り抜きの見た目の一致を1つ足した。
    *   `node --test` 6679件全合格、`node tools/check-rules.js` 合格。開発資料への影響なし。

### タスク6: 開いた線を塗りの欄・スポイト・グラデーションの対象にする
*   **作業内容** :
    *   `Path`・`Ellipse`・`Line` の `isFillable()` を常に `true` にし、4図形クラスの `isFillable()` の JSDoc を「塗りの欄の対象になる形か。今はすべての図形で真。塗りを描くか・閉じているかとは別」に直した。`ELLIPSE_TYPES` の JSDoc の分岐一覧から `isFillable` を外した。
    *   JSDoc のみ：`ShapeFactory.js` 先頭、`CompoundPathRules.resolveStyleTargets`、`StylePanelRules`（`StylePanelColorView`・`sampleStyleFromShape`）、`ShapeStyleEditor`（先頭の責務・`setFillEnabled`・`setFillType`・`toggleFillEnabled`・`applyStyle`・反映先の表の説明）、`StyleEyedropper`（先頭の説明・`pickFrom`）の「開いた線は塗れない」前提の記述を直した。コードは変えていない。
    *   テスト：`Path`・`Ellipse`・`Line`・`OutlineMethods`（弧の `isFillable` は `isClosedOutline` の確認に替え）・`CompoundPathRules`（`fillShapes` に開いた線が入る）・`StylePanelRules`（開いた線だけで塗りの欄が有効、`sampleStyleFromShape` が開いた線から `fillColor`・`fillGradient` を取り `strokePosition` を取らない、塗りの種類が押せる）・`ShapeStyleEditor`・`ShapeStyleEditor.fillGradient`・`ShapeStyleEditor.gradientDrag`（開いた線にも塗りの付け外し・種類・色・`applyStyle`・`resetColors`・グラデーションを引く記録が効き、取り消しで戻る）・`CompoundStyle`・`StyleEyedropper`（開いた線から塗りを取れる）を新しい決まりに直した。`ShapeStyleEditor.test.js` の2件（「setFillEnabled: 塗れない形だけの選択ではfalse」「toggleFillEnabled（塗れる形が無い選択）：false」）は削った。理由：`isFillable()` が全図形で真になり、`shapes` が1つ以上あるのに `fillShapes` が0になる選択は作れなくなった（`resolveStyleTargets` は変えられない複合パスの一番下を `shapes` と `fillShapes` の両方から外す）ため、この2件は旧規則でしか作れない状態を確かめていた。`ShapeStyleEditor.js` のその枝（反映先が0なら `false`）は残るが到達しない。ほかの「塗れない形で false」のテストは、開いた線の動きを確かめる形に替えた。
    *   `node --test` 6677件全合格、`node tools/check-rules.js` 合格。開発資料への影響なし。

### タスク7: 書き出し形式の版を8に上げ、描画要素の説明を開いた線の塗りに合わせる
*   **作業内容** :
    *   `SpriteSerializer.js`：`SPRITE_FORMAT_VERSION` を8にし、JSDoc に版8（開いた要素も `fillColor` が文字列なら塗る・理由）を足し、`checkFormat` の範囲を「版1〜現行版」に直した。`DrawElement` の `fillColor`（図形の値そのもの・読む側は開いた要素も塗る・`quadratic` は塗らない・版7以前は開いた要素は常に null）・`fillGradient`・`compoundPath` の説明の「塗れない形」の記述・`SpriteData` の「版8」「現行は8」を直した。`quadratic` の行は今のまま。
    *   テスト：`formatVersion` を8と確かめる8ファイルを直し、`checkFormat` が版1〜8を受理し版9を断る形にした。
    *   `node --test` 6677件全合格、`node tools/check-rules.js` 合格。開発資料への影響なし（連絡票の確定はタスク11）。
    *   注：`SpriteSerializer.js` の `#computeBounds` の JSDoc にある「線なしで塗れない要素も和に含める」の「塗れない」はタスク9の確認対象として残した。

### タスク8: 外のAIに渡す資料 `guide/OZVE_GUIDE.md` を開いた線の塗りの約束に合わせる
*   **作業内容** :
    *   `guide/OZVE_GUIDE.md` のみ更新。3.1（`fillColor` の行・下の段落）、3.4 `arc`（弓形を塗る）、3.5 `line`（面積0で見えない）、3.6 `path`（開いたパスも塗る）、3.8、4.3（開いた線も始点と終点を結んだ形を塗る・結んだ所に線は描かれない）、4.4、4.5、5.7（効くのは一番下が閉じた図形・塗りのある開いた線・複合パス。形だけを貸すのは閉じた図形のみ）、7.1（版8以前の開いた線の `fillColor` は開くと `null`・複合パスの一番下は除く）、7.3（開いた線の塗りも書き出したJSで同じに描かれる）、9.4.3（開いたパス1つに塗りと線を両方書ける。線→塗りは2つに分ける）を直した。例は変えていない。
    *   `FileContentReader.guide.test.js` 15件合格、`node tools/check-rules.js` 合格。ガイド内に「塗れない」の記述は残っていない。
    *   監査指摘で修正：7.1 の除外の書き方を、実コード（`convertCompoundChildren`）に合わせ「効いている複合パスのフォルダの中では、一番下で見えている図形とそれより前の隠れた図形は除く」に直した。

### タスク9: JSDoc の記載漏れと古い記述の確認
*   **作業内容** :
    *   JSDoc・コメント・テスト題名の文言のみ変更（コードは変えていない）。`js/` と `test/` で「塗れない」「塗れる」「`isFillable`」を検索し、開いた線は塗れない前提の記述を今の決まりに直した。
    *   `PathSplitRules.js`（`pieceToPath`）・`PathJoinRules.js`（閉じる・半月形）・`ShapeDataValidation.js`（`fillGradient` の検査・線なしの図形）・`Ellipse.js`（`ELLIPSE_TYPES`・`isInsideOutline` の注意の「塗れる種別」を「円・弧以外の種別」に）・`SpriteSerializer.js`（`#computeBounds`「線なしで塗りもない要素」）・`DocumentSerializer.js`・`DrawElementReader.js`（「塗れない形でも保つ」を「塗りなし・塗らない種類の要素でも」に）。
    *   `VectorModel.js`（`#assignShapeStyle`）・`StylePanelRules.js`（線の位置・線の端の2か所）の「`isFillable()`・種別から決め直さない」を `isClosedOutline()` に直した。
    *   `test/edit/StylePanelRules.test.js` の題名「塗れる形の塗りの有無が混在」を「塗りの有無が混在」に直した（題名のみ）。
    *   JSDoc の抜けは `node tools/check-rules.js`（`jsdoc` 含む）合格で確認。`node --test` 6677件全合格。
    *   残した記述：`js/` の「`isFillable()`」の説明は現行（塗りの欄の対象）なので変えていない。`test/` の他の「塗れない形」は、テスト題名・コメントのみで、挙動は合っている（古い題名は5章に記載）。

### タスク10: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **作業内容** :
    *   2章『開発資料の更新予定』は「特になし（計画時点）」のままで、タスク1〜9で追記された項目も無かった（タスク5・6・7 の記録は「開発資料への影響なし」）。
    *   `PROJECT_ARCHITECTURE.md` を確認した。「線の位置を選べるか」（111行）・「線の端・角が効くか」（112行）・「効いている切り抜き」の行は、持ち主（`resolveStrokePosition`・`resolveStrokeCapJoinUse`・`ClipGroupRules`）と読み方が今のまま正しい。3章の「開いた線の線の位置の選択」も今のまま残る。フォルダ・import の向き・新しい持ち主の変更は無い。`isClosedOutline`・`isFillable` の語は資料に無く、契約は `ShapeFactory` 先頭と各図形クラスの JSDoc にある。
    *   よって `PROJECT_ARCHITECTURE.md` は変えなかった。

### タスク11: エンジンへの連絡票の確定と作業レポートの完成
*   **作業内容** :
    *   5章末尾の連絡票の見出しを「エンジンへの連絡票」にし、下書きの注記を外して確定した。内容は実装の結果（書き出し形式の版7→8、`DRAW_SOURCE` の `shouldFill` が `closed === true` を見ず `fillColor` が文字列かで決める、確かめ方2点）と合っていることを4章タスク4・7で確かめた。エンジンのリポジトリ・資料は変えていない。
    *   4章のタスク1〜10の記入は揃っている（未記入なし）。
    *   5章の「テストプレイで目で確かめてほしい箇所」に、REQ のテストプレイの項目のうち自動テストで確かめられないものをまとめてある（開いた線の塗りの見た目、グラデーション、切り抜き、PNG出力・確認用ページ、既存データの見た目、サムネイル）。
    *   5章の重複を整理した（壊れたデータの項目を「移行で一番下を決められないまれな場合」にまとめた）。4章タスク6の削ったテスト2件の理由を実際に合わせて直した。

### 通しの監査の指摘の修正
*   **作業内容** :（JSDoc・題名・RES の文言のみ。動作は変えていない）
    *   `Ellipse.hitTestFill` の `@returns` を「円なら楕円の内側（境界を除く）、弧なら弓形の内側（`isInsideOutline`）」に直した。
    *   `ShapeStyleEditor.setFillType` の JSDoc の「複合パスの一番下が変えられないなど」の例を、「今の規則では反映先が0のときに限られる」に直した（同ファイルに同じ例は他に無い）。5章のタスク6の補足も「到達しない（コードは残した）」の趣旨に直した。
    *   `PointHitRules.test.js:153` のテスト題名を「弧に円の式を使わない（弓形の外の点は塗りがあっても当たらない）」に直した（中身は不変）。5章の「直さなかった古い題名」の一覧から外した。
    *   `ShapeDataValidation.js` の「（または面積0の直線）」を「（または面積0の線：点が2つの直線・パス）」に直した。

## 5. 懸念事項・要確認ポイント
*   **REQ の【関係する範囲】の外を変える・読むもの**：
    *   `js/shapes/Rect.js` は REQ では「比べるためだけに読む」だが、共通メソッド `isClosedOutline()` を全図形が持たないと `ClipGroupRules`・`StrokeCapJoin`・`VectorModel` が四角で呼べないため、タスク1で足す。塗りの条件の書き方（タスク4）と `isFillable()` の JSDoc（タスク6）も他の図形にそろえる。四角の見た目・当たり・書き出しは変わらない。
    *   `js/edit/EndpointSnapper.js` の先頭の JSDoc と `replaceDraft` の呼び出しの一覧（grep の範囲）を、作成途中の図形の確定の流れ（閉じた線は閉じたパスで `replaceDraft` してから `commitDraft`）を確かめるために読んだ。変えない。
    *   `js/core/FolderRoleRules.js` の `readFolderRole`・`js/core/ItemStateRules.js` の `listItemStates`・`js/core/ItemAttributeRules.js` の `visible` の補いを、移行で複合パスの一番下を決める規則（役割・隠れているか）を `CompoundPathRules.listCompoundPaths` と同じにするために読んだ。変えない（移行は `DocumentSerializer` の中に同じ規則を旧版の知識として書く）。
    *   テストの版の数・`isFillable` の使い方を確かめるため、`test/` を grep で読んだ。
*   **`isFillable()` を残すこと**：全図形で真になり、`StylePanelRules`・`CompoundPathRules` の絞り込みは素通りになる。塗りの欄の対象を決める口として残す（消すのは本REQの範囲外）。消すかは後の判断に任せる。
*   **タスク6の補足**：`isFillable()` が全図形で真になったため、`ShapeStyleEditor` の「塗りの反映先が0なら `false`」の枝は、今の規則では「選んだ図形が0」のときのほかは到達しない（変えられない複合パスは反映先と塗る図形の両方から外れるため。コードは残した）。ブラウザで、開いた線を選んで塗りの欄・グラデーションのツール・スポイトが効くことを目視で確かめてほしい。
*   **複合パスの一番下の開いた線のサムネイル**：移行は複合パスの一番下の図形の `fillColor` を残すので、その図形（開いた線）のサムネイル（図形の一覧。図形自身の `draw` で描く）は、今までと違い塗りが見えるようになる（複合パスの塗りの色と同じ）。キャンバスの見た目は変わらない。発注者に確かめてほしい。
*   **移行で一番下を決められないまれな場合（壊れたデータ。タスク2の指摘）**：複合パスの中の一番下の図形の要素が壊れていて（受理しない値で）読み込み時に読み飛ばされるときは、移行はその要素を一番下とみなすため、実際の一番下（次の図形）の開いた線の塗りが `null` になり、複合パスの塗りが消える。エディタが書いたデータには現れない（壊れたデータのみの話で、対応はしない）。
*   **移行の後に操作で見た目が変わる場合**：複合パスの中の切り抜きのフォルダ（複合パスの中では効かない）の一番下が、複合パスの一番下として塗りを残した開いた線のとき、複合パスをふつうのフォルダに戻すと、その切り抜きが効くようになる。まれで、操作の結果として受け入れる。
    *   複合パスの一番下の開いた線は移行で塗りの値を残すため、その複合パスを「ふつうのフォルダに戻す」と、その開いた線が自分の塗り（始点と終点を結んだ形の内側）で描かれ、今まで見えなかった塗りが見えるようになる。操作の結果として受け入れ、発注者に知らせる事項とする。
*   **`D`（色の初期化）・スポイト**：タスク6の後、開いた線を選んで `D` を押すと塗りが白になる（閉じた図形と同じ）。閉じた図形から開いた線へスポイトすると、開いた線に塗りが付く。REQ の「閉じた図形と同じように塗りを付け外しできる」に従った結果。テストプレイで確かめてほしい。
*   **塗りのある直線を切り抜きの一番下にしたとき**：面積0の形を貸すので、上のアイテムは何も見えない（形が無いときと違い、一番下の行に下線は引かれる）。
*   **タスク4で足した注記**：`DrawElementReader.readStyle` の第2引数は名前も `fillable`→`drawsFill` に改めた（内部関数）。ブラウザで、塗りのある開いたパス・弧を描いた後に書き出したJSを開き、塗りが戻ることを目視で確かめてほしい（塗りはタスク6までツールで付けられないため、作業データを直接編集して確認する）。`Ellipse.hitTestFill` の円の式は `isInsideOutline` の円の枝と同じ式を持ち続けている（今までどおり。直すときは両方）。
*   **`quadratic`（版7以前の曲線の描画要素）**：今の書き出しは作らない。書き出したJSの `draw`・`DrawElementReader` とも今のまま塗らない（`fillColor` が文字列でも）。
*   **書き出し形式の版を上げること**：版8のJSは、版7までしか知らない古いエディタ・古い確認用ページでは「対応していない版」として断られる（作業データの版9と同じく、古いエディタでは開けない）。エンジンは既定の export の `draw(ctx)` と `bounds` だけを使うので影響しない（連絡票）。
*   **テストプレイで目で確かめてほしい箇所**（自動テストでは描いた絵を見られない）：開いたパス・弧の塗りが結んだ形で塗られ結んだ所に線が無いこと、グラデーションの塗りの見た目と、グラデーションのツールのハンドルの初めの位置（開いた線の外枠で決まる）、切り抜きの見た目、PNG出力・確認用ページの見た目、今までの作業データを開いたときの見た目、図形の一覧のサムネイル。

*   **タスク2の補足**：複合パスの一番下の判定で、図形自身の `visible: false` も「隠れている」に含めた（`listCompoundPaths` が `ItemStateRules` の `hidden`＝自分の表示切も含むのと同じにするため。RES 文面は間のフォルダだけを挙げていた）。

*   **タスク9の補足（直さなかった古い題名・コメント）**：`test/` の次はテスト題名・コメントの「塗れない形」が、開いた線も塗れる今の決まりと合わない言い方で残っている（タスク9の範囲外。挙動は正しい）：`CompoundPathRenderer.test.js:94`・`CompoundPathRules.test.js:184`・`PointHitRules.compound.test.js:157`・`CompoundStyle.test.js:159`・`PathConvertEditor.items.test.js:126`・`StyleEyedropper.test.js:32`・`StylePanelRules.test.js:54,65,278`・`DocumentSerializer.roundtrip.test.js:547`・`DrawElementReader.compound.test.js:99`・`FileContentReader.test.js:322,398`・`SpriteSerializer.compound.test.js:93`・`SpriteSerializer.test.js:356,435`・`CodeExporter.test.js:274`・`Path`/`Ellipse`/`Line`/`Rect` テストの責務行・`StrokePosition.test.js:45,54`（この2つは「塗れる形」＝閉じた形の意味で `isClosedOutline` と読み替える）。
*   **タスク9の補足（`PathJoinRules` の閉じる）**：`buildClosedPath` の JSDoc の「開いたパスの塗りが閉じることで現れる」は、閉じた輪郭になると結んだ辺にも線が引かれる、という意味に改めた。

### エンジンへの連絡票（そのまま貼れる）
```text
【OZ Vector Editor → OZ Engine 連絡票】開いた線の塗り（書き出し形式 版8）

■ 変わったこと
・エディタで、閉じていない線（開いたパス・弧・直線）にも塗りを付けられるようになりました。
  塗りは、線の始点と終点を直線で結んだ形の内側にかかります（弧は弓形）。結んだ辺には線を描きません（線は描いた区間だけ）。
・書き出したスプライトJS（formatVersion 8）の draw(ctx) は、開いた要素（closed が true でない polyline・bezierPath・ellipse）も、
  fillColor が文字列なら塗ります（今までは閉じた要素だけを塗っていました）。
・切り抜きのフォルダ（clip 要素）の一番下に、塗りのある開いた線を使えるようになりました（outlines に開いた輪郭が入ることがあります。clip('evenodd') で始点と終点を結んだ形になります）。
・書き出し形式の版（formatVersion）を 7 → 8 に上げました。

■ エンジン側のコードの変更
・不要の見込みです。エンジンは既定の export の draw(ctx) と bounds だけを使い、draw は各JSに埋め込まれているためです。
・formatVersion を見て分岐している所があれば、8 も受け付けるようにしてください（エディタの約束では、エンジンは format・formatVersion を読みません）。
・bounds の求め方は変わりません（塗りは線の外枠の中に収まります）。

■ 今までに書き出したJS
・見た目は変わりません（各JSが自分の draw を持ち、開いた要素の fillColor は null です）。assets/sprites/ship.js などを書き出し直す必要はありません。

■ 確かめ方
1. エディタで、塗りのある開いたパスと弧を含む絵を書き出し、エンジンで draw(ctx) を呼んで、エディタのキャンバスと同じに見えること
   （始点と終点を結んだ内側が塗られ、結んだ辺に線が無いこと。弧は弓形に塗られること）。
2. 今ある assets/sprites/ship.js の見た目が前と変わらないこと。
```
