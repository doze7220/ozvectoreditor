# 行き先の表: PROJECT_ARCHITECTURE_2_a

* 元の資料: `./PROJECT_ARCHITECTURE.md`
* 表が覆う行の範囲: 389〜418行（本体2章 図形・アイテム・図形データ）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| A2-001 | 389 | 見出し「データ構造（Model）の概要」。旧2章の章題 | 保留 | 見出しのみで、新2章は『責務の持ち主』に置き換わるため旧題は残さない。どの章にも当たらないので設計側で扱いを決める |  |  |
| A2-002 | 390 | 図形（Shape）は`shapes/`の図形クラスのインスタンス | 消す:ソース | `js/core/ItemTreeRules.js` `ShapeItem`（`shape`＝図形クラスのインスタンス） |  |  |
| A2-003 | 391 | 図形の共通プロパティは`type`（`ShapeFactory`が受理する文字列と一致）・`id`（`VectorModel`が採番）・`strokeColor`（`null`＝線なし）・`strokeWidth`・`fillColor`（`null`＝塗りなし） | 消す:ソース | `js/shapes/Rect.js` `Rect`（コンストラクタのプロパティJSDoc。`Line`・`Curve`・`Ellipse`・`Path`も同じ） |  |  |
| A2-004 | 392「**スタイル3つ（`strokeColor`・`strokeWidth`・`fillColor`）の読み書き**」 | スタイル3つは図形固有でなく共通プロパティなので、書くのは`VectorModel`（`updateShapeStyles`・`startDraft`・`updateNewShapeStyle`の作成途中の図形）、読むのは`edit/StylePanelRules`・`edit/ShapeStyleEditor` | 残す:2章 | 書く＝`js/core/VectorModel.js` `updateShapeStyles`／読む＝`js/edit/StylePanelRules.js`・`js/edit/ShapeStyleEditor.js` |  |  |
| A2-005 | 392「（Phase 12-04から`core/CompoundPathRules`も」 | `core/CompoundPathRules`も、複合パスのスタイルとして一番下の図形のスタイル3つを写すために読む | 消す:ソース | `js/core/CompoundPathRules.js` `CompoundStyle` |  |  |
| A2-006 | 392「（Phase 12-04から」「書くのは今までどおり」 | 複合パスが読むようになった時期・書くのは変わらないという比較 | 消す:経緯 |  |  |  |
| A2-007 | 392「各モジュールの「図形固有のプロパティ名を知らない」約束の例外」 | スタイル3つは共通プロパティなので、各モジュールの「図形固有のプロパティ名を知らない」約束の例外として扱う | 消す:ソース | `js/core/VectorModel.js` `VectorModel`（クラスJSDoc「共通プロパティの…3つだけを書く」）、`js/edit/ShapeStyleEditor.js` 先頭の責務定義 |  |  |
| A2-008 | 392「`ShapeStyleEditor`は書き換えを」 | `ShapeStyleEditor`は書き換えを`model.updateShapeStyles`へ渡すだけで、図形へ直接代入しない | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（クラスJSDoc41行「書き換えは`model.updateShapeStyles`へ渡すだけ」） |  |  |
| A2-009 | 392「図形クラスにメソッドは足さない」 | スタイルの読み書きのための図形クラスのメソッドは無い（共通メソッド契約に入っていない） | 移す:JSDoc | `js/shapes/Rect.js` `Rect`（共通メソッド契約の段落） |  |  |
| A2-010 | 392「共通メソッド契約は、Phase 06-03で」 | 共通メソッド契約のメソッド数が15→16→17→18→19→18→20と増減した記録、`drawHandles`を消した記録 | 消す:経緯 |  |  |  |
| A2-011 | 392「第19メソッド`appendOutline(ctx)`」 | 共通メソッド契約は20メソッド。`hitTestFill`・`drawOutline`・`getHandlePosition`・`getVertexHandleNames`・`createTransformed`・`appendOutline`（`Ellipse`は前のサブパスとつながる直線を作らないよう`moveTo`する）・`isInsideOutline`（スタイル・`isFillable()`を読まない。境界の上は偽。多角形の計算は`ShapeGeometry.isPointInPolygonEvenOdd`）の意味 | 消す:ソース | `js/shapes/Rect.js` `Rect`（20メソッド）・各メソッドのJSDoc（`appendOutline`・`isInsideOutline`・`hitTestFill`・`drawOutline`・`getHandlePosition`・`getVertexHandleNames`・`createTransformed`）、`js/shapes/Ellipse.js` `appendOutline`、多角形の計算は`Rect.isInsideOutline`のコード |  |  |
| A2-012 | 392「ハンドルの位置の照会。スナップが」 | 各メソッドを足した目的（呼ぶ側の用途）：`getHandlePosition`はスナップが頂点のハンドルの移動量を丸めるため、`getVertexHandleNames`は頂点の選択の表示と当たりの絞り込みのため、`createTransformed`は拡大縮小のため、`appendOutline`は複合パスの描画のため、`isInsideOutline`は複合パスの塗られた所の判定のため | 移す:JSDoc | `js/shapes/Rect.js` `Rect`（共通メソッド契約の段落） |  |  |
| A2-013 | 392「Phase 11-02：一覧のサムネイル」 | 「Phase 11-02：」という時期の見出し | 消す:経緯 |  |  |  |
| A2-014 | 392「一覧のサムネイル（`core/ThumbnailRenderer`）は」 | サムネイルは`strokeWidth`を読み、`createTransformed`（恒等変換）で作った写しの`strokeWidth`にだけ下限を当てた値を書く（本物の図形は書き換えない） | 消す:ソース | `js/core/ThumbnailRenderer.js` `drawThumbnail` | 52_ThumbnailRenderer.md:7 |  |
| A2-015 | 392「本物の図形は書き換えない」 | 写しに書く理由は`draw`が自身の`strokeWidth`を`lineWidth`に使うため。図形種別の分岐・図形固有のプロパティ名は持たない | 移す:JSDoc | `js/core/ThumbnailRenderer.js` `drawThumbnail` |  |  |
| A2-016 | 393 | 頂点の保持形式は図形クラスごとに違う（`Line`は`x1, y1, x2, y2`、`Curve`/`Rect`/`Ellipse`/`Path`は`points`配列、`Path`は頂点数が可変で`closed`・`segments`も持つ） | 消す:ソース | `js/shapes/Line.js` `Line`（コンストラクタ）、`js/shapes/Path.js` `Path`（クラスJSDoc）、`js/shapes/Rect.js`・`js/shapes/Curve.js`・`js/shapes/Ellipse.js`の各クラスJSDoc |  |  |
| A2-017 | 394「**`Ellipse`（円・弧）の点の読み方と、変形での表し方**」 | 見出し：`Ellipse`の点の読み方と変形での表し方 | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse`（クラスJSDoc） | PROJECT_ARCHITECTURE.md:447・478、12_shapes.md:108 |  |
| A2-018 | 394「（Phase 10-02で書き換え。Phase 10-01は回転・傾きを`Error`にしていた」 | 書き換えの時期・以前の形との比較、他章への参照（3章25.・26.） | 消す:経緯 |  |  |  |
| A2-019 | 394「`points`の並びと数（`[0]`＝中心」 | `points`の並びと数（`[0]`中心・`[1]`右端・`[2]`上端・`[3]`開始角・`[4]`終了角）・`type`・`toJSON`/`fromJSON`の形 | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse`（クラスJSDoc・`points`プロパティJSDoc） |  |  |
| A2-020 | 394「は変えない。**読み方を広げた**」 | 並び・数・`type`・`toJSON`/`fromJSON`は変えず読み方を広げたという比較 | 消す:経緯 |  |  |  |
| A2-021 | 394「`u = points[1] − points[0]`」 | `u`・`w`を共役な半径として読み、輪郭`P(t) = 中心 + u·cos t − w·sin t`（円は0〜2π、弧はπ〜2π。開始角・終了角は`type`から決まり保存しない）。回した・伸ばした・裏返した形も5つの点だけで表せる。`points[3]`・`[4]`は読まない | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse`（クラスJSDoc）・`#readGeometry` |  |  |
| A2-186 | 394「）では今までと同じ形で」 | 約束の位置では今までと同じ形であるという過去との比較 | 消す:経緯 |  |  |  |
| A2-022 | 394「**読み方の唯一の箇所は`Ellipse`の非公開`#readGeometry()`**」 | 読み方の唯一の箇所は`#readGeometry()`で、`{ x, y, radiusX, radiusY, rotation, startAngle, endAngle, axisAligned }`を返し、描画・当たり・範囲選択・書き出しはここから読む | 消す:ソース | `js/shapes/Ellipse.js` `#readGeometry`・`EllipseGeometry` | PROJECT_ARCHITECTURE.md:478、12_shapes.md:112 |  |
| A2-023 | 394「(1)**縦横に沿った枝**」 | 縦横に沿った枝（`uy === 0 && wx === 0`）は`axisAligned: true`、誤差を入れない）。弧は`u`が左向き・`w`が下向きのとき開始角・終了角を取り直して裏返った弧を表す | 消す:ソース | `js/shapes/Ellipse.js` `#readGeometry`（JSDoc 1.）・`EllipseGeometry` |  |  |
| A2-189 | 394「今の約束の位置を含む）は今の式（」 | 縦横に沿った枝は今の式のままという過去との比較 | 消す:経緯 |  |  |  |
| A2-024 | 394「(2)**一般の枝**は2×2行列の特異値分解」 | 一般の枝は2×2行列の特異値分解の閉じた式で`radiusX`・`radiusY`・`rotation`・弧の開始角・終了角を求める。等価な別の値になることがある。弧の開始角は`[0, 2π)`へ正規化する | 消す:ソース | `js/shapes/Ellipse.js` `#readGeometry`（JSDoc 2.） |  |  |
| A2-025 | 394「**当たり判定**は点を楕円の局所座標」 | 当たり判定は点を楕円の局所座標へ写して判定し、弧の角度は縦横に沿った枝で`atan2(ly, lx)`・一般の枝で媒介変数の角度を`(endAngle − 2π, endAngle]`へ写して除外する。輪郭の折れ線近似は`#pointOnOutline` | 消す:ソース | `js/shapes/Ellipse.js` `hitTest`・`#toLocalPoint`・`#pointOnOutline` |  |  |
| A2-026 | 394「**変形（`createTransformed`）は5つの点を」 | 変形は5つの点を`applyAffineTransformToPoint`で写すだけ（`Rect`と同じ形）。拡大縮小・回転・その組み合わせ・弧の上下の裏返しを同じ入口で表し、`type`は変わらず、点は約束の位置へそろえ直さない | 消す:ソース | `js/shapes/Ellipse.js` `createTransformed` |  |  |
| A2-027 | 394「Phase 10-01にあった`b`・`c`が0でない変換の`Error`」 | Phase 10-01にあった`Error`と中心の`y`を足す処理が今は無いという比較 | 消す:経緯 |  |  |  |
| A2-028 | 394「**弧は上下に裏返る**」 | 弧は上下に裏返る（下半分の弧になる） | 消す:ソース | `js/shapes/Ellipse.js` `createTransformed` |  |  |
| A2-029 | 394「（Phase 10-01では上半分のまま」 | Phase 10-01では上半分のまま裏返した外枠に収めていたという比較 | 消す:経緯 |  |  |  |
| A2-030 | 394「作業データの版は4（Phase 11-01で3→4」 | 作業データの版は4、書き出し形式の版も4と述べる | 消す:ソース | `js/io/DocumentSerializer.js` `CURRENT_DOCUMENT_VERSION`（コード）、`js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION`（コード） |  | 相違 |
| A2-031 | 394「Phase 11-01で3→4。円・弧の読み方は版3から変わらない」 | 版が3→4になった時期、円・弧の読み方が版3から変わらないという比較 | 消す:経緯 |  |  |  |
| A2-032 | 394「**ハンドルの式**」 | `Ellipse`の`hitTestHandle`・`getHandlePosition`・`getVertexIndexForHandle`は常に`null`を返す（円・弧は頂点のハンドルを持たない） | 消す:ソース | `js/shapes/Ellipse.js` `hitTestHandle`・`getHandlePosition`・`getVertexIndexForHandle`・`getVertexHandleNames` |  |  |
| A2-033 | 394「（Interrupt `261123_1213`で決着）」「`drawHandles`は消した」 | Interruptで決着したこと、`drawHandles`を消した記録 | 消す:経緯 |  |  |  |
| A2-034 | 394「`setVertex`は今の約束の位置を前提にした式」 | `setVertex`は今の約束の位置を前提にした式で、回した・裏返した円・弧では正しくない。本番の経路は無く、テストが図形の組み立てに使う | 消す:ソース | `js/shapes/Ellipse.js` `setVertex`（JSDocの注意） |  |  |
| A2-035 | 394「JSDocに注意を書いた」 | `setVertex`を「まま残す」「JSDocに注意を書いた」という変更の記録 | 消す:経緯 |  |  |  |
| A2-036 | 395「**塗れる形**：`rect`・`circle`・閉じた`path`」 | 塗れる形は`rect`・`circle`・閉じた`path`。`isFillable()`が返し（`Line`・`Curve`・弧は常に偽、`Rect`は常に真、`Ellipse`は`type === 'circle'`、`Path`は`closed === true`）、データには保存しない | 消す:ソース | `js/shapes/Rect.js` `isFillable`、`js/shapes/Ellipse.js` `isFillable`、`js/shapes/Path.js` `isFillable`、`js/shapes/Line.js`・`js/shapes/Curve.js` `isFillable` | PROJECT_ARCHITECTURE.md:743、12_shapes.md:69 |  |
| A2-037 | 395「オプションバーのスタイルの表示と変更」 | `isFillable()`を使うのはオプションバーのスタイルの表示と変更（`StylePanelRules`・`ShapeStyleEditor`）と、各図形クラスの`hitTestFill` | 消す:ソース | `js/edit/StylePanelRules.js`（手本から取り込む関数のJSDoc「`isFillable()`だけ読む」）、`js/shapes/Rect.js` `hitTestFill` |  |  |
| A2-038 | 395「Phase 06-02で追加」 | 追加した時期 | 消す:経緯 |  |  |  |
| A2-039 | 395「Phase 12-04：複合パスの中では」「図形自身の`draw`の規則は変わらない」 | 「Phase 12-04：」という時期の見出し、図形自身の`draw`の規則は変わらないという比較 | 消す:経緯 |  |  |  |
| A2-040 | 395「複合パスの中では`isFillable()`を問わず」 | 複合パスの中では`isFillable()`を問わず、一番下の図形の`fillColor`が文字列なら複合パス全体が塗られる（`fill('evenodd')`） | 消す:ソース | `js/core/CompoundPathRules.js` `CompoundStyle`、`js/core/CompoundPathRenderer.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:1082 |  |
| A2-041 | 396「**`fillColor`は塗れない形でも保持し、塗れる形のときだけ描く**」 | `fillColor`は塗れない形でも保持し、塗れる形のときだけ描く。`toJSON`は保持している値をそのまま出力する | 消す:ソース | `js/shapes/Path.js` `Path`（`fillColor`プロパティJSDoc）・`toJSON`、`js/shapes/Line.js` コンストラクタの`fillColor` | PROJECT_ARCHITECTURE.md:535、12_shapes.md:71 |  |
| A2-042 | 396「（DIR Phase 06の決定。」 | DIRで決めた経緯 | 消す:経緯 |  |  |  |
| A2-043 | 396「後続のPhaseでパスを開く・閉じる等をしても」 | 塗れない形でも保持する理由は、パスを開く・閉じる等をしても塗りが壊れないため | 移す:JSDoc | `js/shapes/Path.js` `Path`（`fillColor`プロパティ） |  |  |
| A2-044 | 396「線なし（`strokeColor: null`）で塗れない形」 | 線なしで塗れない形（または塗りなし）の図形は何も描かれないが、データとして受理し、選べる | 移す:JSDoc | `js/shapes/ShapeDataValidation.js` `validateShapeData` |  |  |
| A2-045 | 396「従来どおり選べる」 | 「従来どおり」という過去との比較 | 消す:経緯 |  |  |  |
| A2-046 | 397「**アイテム（item）**（Phase 11-01。図形の一覧のためのデータの土台）」 | 「アイテム」を導入した時期と、図形の一覧のためのデータの土台という位置づけ | 消す:経緯 |  |  |  |
| A2-047 | 397「図形の並びの1つ分。書き出しの描画要素」 | 用語：アイテムは図形の並びの1つ分。書き出しの描画要素（`elements`）と区別するためコード上でこう呼ぶ | 移す:JSDoc | `js/core/ItemTreeRules.js` `Item` |  |  |
| A2-048 | 397「プレーンオブジェクトで、図形のアイテム」 | アイテムはプレーンオブジェクトで、図形のアイテム`{ kind: 'shape', shape, name, visible, locked }`とフォルダのアイテム`{ kind: 'group', id, name, visible, locked, (collapsed), (compound), children }`の2種類。`collapsed`・`compound`は`true`のときだけ持つキー | 消す:ソース | `js/core/ItemTreeRules.js` `ShapeItem`・`GroupItem`・`Item` | PROJECT_ARCHITECTURE.md:419 |  |
| A2-049 | 397「Phase 11-04a。`compound: true`は」 | `collapsed`・`compound`のキーを足した時期（Phase 11-04a・Phase 12-04） | 消す:経緯 |  |  |  |
| A2-050 | 397「`kind`はエディタの中だけの値で作業データには出ない」 | `kind`はエディタの中だけの値で作業データには出ず、作業データのフォルダは`type: 'group'`で、知るのは`DocumentSerializer`だけ | 消す:ソース | `js/io/DocumentSerializer.js`（フォルダ要素の`type`の値の定数JSDoc「エディタの中のアイテムの`kind`とは別」） |  |  |
| A2-051 | 397「図形の`id`は今までどおり`item.shape.id`」 | 図形の`id`は`item.shape.id`（アイテムへ写さない＝二重に持たない）、フォルダの`id`は`item.id` | 消す:ソース | `js/core/ItemTreeRules.js` `ShapeItem`（`id`は`shape.id`）・`GroupItem` |  |  |
| A2-052 | 397「今までどおり`item.shape.id`」 | 「今までどおり」という過去との比較 | 消す:経緯 |  |  |  |
| A2-053 | 397「**`VectorModel`は図形の並びの状態を入れ子のアイテムの配列`#items`だけに持ち**」 | 図形の並びの状態は`VectorModel`の`#items`だけが持ち、平らな図形の配列（`getShapes()`）は毎回`#items`から求める（キャッシュしない） | 残す:2章 | `js/core/VectorModel.js` `#items`・`getShapes` | 03_VectorModel.md:2 |  |
| A2-054 | 397「「描画順」＝入れ子を深さ優先」 | 「描画順」は入れ子を深さ優先・前順（フォルダ自身→その中身）で平らにした並びで、図形だけを取り出した並びが重なり順 | 消す:ソース | `js/core/ItemTreeRules.js` `listItems`・`listShapes` |  |  |
| A2-055 | 397「公開の照会は`getShapes()`」 | 公開の照会は`getShapes()`（平らな図形。全部）・`getItems()`（入れ子のアイテム）・`getVisibleShapes()`・`getEditableShapes()`ほか | 消す:ソース | `js/core/VectorModel.js` `getShapes`・`getItems`・`getVisibleShapes`・`getEditableShapes` |  |  |
| A2-056 | 397「Phase 11-05の`getVisibleShapes()`」 | `getVisibleShapes()`などを足した時期 | 消す:経緯 |  |  |  |
| A2-057 | 397「入れ子ごと入れ替えるのは`replaceAllShapes`」 | 入れ子ごと入れ替えるのは`replaceAllShapes`、入れ子ごと作業データへ書くのは`DocumentSerializer.serialize(model.getItems())` | 消す:ソース | `js/core/VectorModel.js` `replaceAllShapes`・`getItems` |  |  |
| A2-058 | 397「入れ子の計算は`core/ItemTreeRules`」 | 入れ子の計算は`core/ItemTreeRules`、名前・表示・ロックの規則は`core/ItemAttributeRules`（どちらも状態なし） | 消す:ソース | `js/core/ItemTreeRules.js`・`js/core/ItemAttributeRules.js` 先頭の責務定義 |  |  |
| A2-059 | 397「画面のための公開操作は名前を変える」 | `renameItem(id, name)`は`applyItemRename`が`null`なら何も変えず通知せず`false`、そうでなければ入れ替えて通知1回・`true`。選択・頂点の選択・ホバー・作成途中の図形・図形インスタンス・並びに触れない | 消す:ソース | `js/core/VectorModel.js` `renameItem` |  |  |
| A2-060 | 397「（Phase 11-02。`ItemAttributeRules.applyItemRename`が」 | `renameItem`を足した時期 | 消す:経緯 |  |  |  |
| A2-061 | 397「Phase 11-04aで入れ子を動かす唯一の公開操作」 | `rearrangeItems`・`setGroupCollapsed`・`onCollapsedChange`を足した時期 | 消す:経緯 |  |  |  |
| A2-062 | 397「`rearrangeItems`と、折りたたみの`setGroupCollapsed`」 | 入れ子を動かす公開操作`rearrangeItems`と、折りたたみの`setGroupCollapsed`・`onCollapsedChange`がある | 消す:ソース | `js/core/VectorModel.js` `rearrangeItems`・`setGroupCollapsed`・`onCollapsedChange` |  |  |
| A2-063 | 397「まとめる・解除等の操作の手順は」 | まとめる・解除等の操作の手順は`VectorModel`ではなく`edit/GroupEditor`が持つ | 消す:ソース | `js/edit/GroupEditor.js` 先頭の責務定義 |  |  |
| A2-064 | 398「**素の図形インスタンスも受ける入口**」 | 図形の配列を受ける入口（`replaceAllShapes`・`addShapesWithNewIds`・`addShape`・`DocumentSerializer.serialize`・`serializeToString`・`SpriteSerializer.serialize`）は、アイテムまたは素の図形を受け、素の図形は名前の無い図形のアイテムとして自動の名前が付く。製品コードは必ずアイテム（`model.getItems()`・`result.items`）を渡し、`getShapes()`を渡すと名前が振り直されフォルダが失われる | 消す:ソース | `js/core/VectorModel.js` `replaceAllShapes`・`addShapesWithNewIds`・`addShape`、`js/io/DocumentSerializer.js` `serialize`、`js/io/SpriteSerializer.js` `serialize` | 15_io.md:8 |  |
| A2-065 | 398「既存の呼び方を保つため」 | 素の図形も受けるのは既存の呼び方を保つため | 移す:JSDoc | `js/core/ItemTreeRules.js` `toItems` |  |  |
| A2-066 | 399「**名前**：文字列で、前後の空白を除き」 | 名前は文字列で、前後の空白を除き先頭100文字（サロゲートペアを分断しない）へ切り、空なら「名前なし」 | 消す:ソース | `js/core/ItemAttributeRules.js` `normalizeItemName` | 47_ItemAttributeRules.md:2 |  |
| A2-067 | 399「名前なしのアイテムには自動の名前」 | 名前なしには自動の名前`<種類の呼び名><半角空白><番号>`が付く。呼び名は`SHAPE_REGISTRY`の`label`（`ShapeFactory.getTypeLabel(type)`。未知の`type`は`図形`）、フォルダは`フォルダ` | 消す:ソース | `js/core/ShapeFactory.js` `ShapeRegistryEntry`・`getTypeLabel`、`js/core/ItemAttributeRules.js` `resolveItems` | PROJECT_ARCHITECTURE.md:425・477、47_ItemAttributeRules.md:4 |  |
| A2-068 | 399「番号は呼び名ごとの最大番号＋1で」 | 番号は図形の`type`ではなく名前の文字列から数える（種別が変わった「直線 2」も直線の番号に数える。フォルダの名前も数える）。重複は許す | 移す:JSDoc | `js/core/ItemAttributeRules.js` `resolveItems` |  |  |
| A2-069 | 399「付ける規則は`ItemAttributeRules.resolveItems(values, existingItems)`の1か所」 | 自動の名前を付ける規則は`ItemAttributeRules.resolveItems`の1か所 | 残す:2章 | `js/core/ItemAttributeRules.js` `resolveItems` | PROJECT_ARCHITECTURE.md:477 |  |
| A2-070 | 399「新しく描いた図形（`commitDraft`）は」 | 新しく描いた図形（`commitDraft`）は今のキャンバスの名前から数え、読み込み（`deserialize`）は読めた要素だけでファイルの中の名前から数える（キャンバスに「パス 1」があってもファイルの図形に付くことがある） | 消す:ソース | `js/core/VectorModel.js` `commitDraft`、`js/io/DocumentSerializer.js` `deserialize` |  |  |
| A2-071 | 399「名前はデータ上の種類で決まるため」 | 名前はデータ上の種類で決まるため、曲線のツールで点を2つだけ打って終えた線（データ上`line`）は「直線 n」、直線のツールで点を3つ以上打った線は「パス n」 | 移す:JSDoc | `js/shapes/PathJoinRules.js` `buildFinishedDrawnLine` |  |  |
| A2-072 | 399「図形を作り直す操作（`replaceShape`・」 | 図形を作り直す操作（結合・端点の吸い付き・角の切り替え・区間の切り替え・数値入力・反転）は`shape`だけを差し替えるので、名前・表示・ロック・所属は位置ごと引き継がれる（`id`が変わる結合でも基準の線の位置のもの） | 消す:ソース | `js/core/VectorModel.js` `replaceShape`・`replaceShapesKeepingIds` |  |  |
| A2-073 | 399「コピー・貼り付け・複製・インポートの図形は元の名前のまま」 | コピー・貼り付け・複製・インポートの図形は元の名前のまま（他章への参照つき） | 消す:ソース | `js/core/VectorModel.js` `addShapesWithNewIds`（JSDoc(4)「名前のあるアイテムはそのまま」） |  |  |
| A2-074 | 399「並べ替えは3章14.」 | 並べ替えは別章を参照（参照のみの文） | 消す:ソース | `js/edit/ShapeOrderEditor.js` 先頭の責務定義 |  |  |
| A2-075 | 399「利用者が名前を変えるのは一覧の名前の編集だけ」 | 利用者が名前を変えるのは一覧の名前の編集だけ | 移す:JSDoc | `js/edit/ItemRenameEditor.js` `ItemRenameEditor`（クラスJSDoc。名前を変える操作を担うとあるが、利用者が名前を変えるのは一覧の名前の編集だけという限定は無い） |  |  |
| A2-076 | 400「**表示・ロック**：`visible`（真偽値」 | `visible`（補う値は`true`。`false`だけが「切」）・`locked`（補う値は`false`。`true`だけが「入」）。真偽値でなければ`ItemAttributeRules`が補う | 消す:ソース | `js/core/ItemStateRules.js` `ItemState`、`js/core/ItemAttributeRules.js` `resolveItems` |  |  |
| A2-077 | 400「**Phase 11-05で、描画・当たり判定」 | Phase 11-05で効くようになった（それまでは値を持つだけ）という記録 | 消す:経緯 |  |  |  |
| A2-078 | 400「書き出し（`elements`・`bounds`）に効く」 | 表示・ロックは描画・当たり判定・選択・変更・端点への吸い付き・書き出し（`elements`・`bounds`）に効く | 移す:JSDoc | `js/core/VectorModel.js` `getVisibleShapes`・`getEditableShapes` |  |  |
| A2-079 | 400「値を見るのは`core/ItemStateRules`だけ」 | 表示・ロックの値を見るのは`core/ItemStateRules`だけ（補う`ItemAttributeRules`と読み書きする`DocumentSerializer`を除く） | 残す:2章 | `js/core/ItemStateRules.js` `listItemStates` | 63_ItemStateRules.md:7、PROJECT_ARCHITECTURE.md:400「受け継ぐ計算と「変えられるか」の判定は」 |  |
| A2-080 | 400「用語：**隠れている**＝自分の表示が切」 | 用語：隠れている（自分か上のフォルダの表示が切）・ロックされている・変えられる（隠れてもロックされてもいない）。フォルダの値は中に受け継がれるが中の自分の値は書き換えない | 消す:ソース | `js/core/ItemStateRules.js` `ItemState`・`listItemStates`・`applyItemStates` |  |  |
| A2-081 | 400「受け継ぐ計算と「変えられるか」の判定は」 | 受け継ぐ計算と「変えられるか」の判定は`ItemStateRules.listItemStates`の1か所 | 残す:2章 | `js/core/ItemStateRules.js` `listItemStates` | 63_ItemStateRules.md:7、PROJECT_ARCHITECTURE.md:400「値を見るのは」 |  |
| A2-082 | 400「値を変えた入れ子の計算は`applyItemStates`」 | 値を変えた入れ子の計算は`applyItemStates`（変わらなければ引数と同じ参照）、反対の値は`resolveVisibleToggle`・`resolveLockToggle` | 消す:ソース | `js/core/ItemStateRules.js` `applyItemStates`・`resolveVisibleToggle`・`resolveLockToggle` |  |  |
| A2-083 | 400「**持ち主は`VectorModel`**で、照会は」 | 表示・ロックの照会は`VectorModel`の`getVisibleShapes`・`getEditableShapes`・`getEditableSelectedShapes`／`getEditableSelectedIds`・`hasRemovableSelection`で、どれも`#items`から毎回求める | 消す:ソース | `js/core/VectorModel.js` `getVisibleShapes`・`getEditableShapes`・`getEditableSelectedShapes`・`getEditableSelectedIds`・`hasRemovableSelection` |  |  |
| A2-084 | 400「（見えている図形。描く・書き出し・⛶）」 | 各照会の用途：見えている図形は描く・書き出し・⛶、変えられる図形は当たり・範囲選択・端点への吸い付き・スポイト・全選択、選んでいる中の変えられる図形は動かす・変形・色・結合・外枠・数値入力、`hasRemovableSelection`はメニューの「削除」・削除の受理 | 移す:JSDoc | `js/core/VectorModel.js` `getVisibleShapes`・`getEditableShapes`・`getEditableSelectedShapes`・`hasRemovableSelection` |  |  |
| A2-085 | 400「`getShapes()`・`getSelectedIds()`・`isSelected()`」 | `getShapes`・`getSelectedIds`・`isSelected`・`getSelectedGroupIds`・`getItems`は表示・ロックを問わず全部を返す | 消す:ソース | `js/core/VectorModel.js` `getShapes`・`getItems`・`getSelectedIds` |  |  |
| A2-086 | 400「意味を変えず」 | 意味を変えていないという過去との比較 | 消す:経緯 |  |  |  |
| A2-087 | 400「（並べ替え・フォルダの操作・コピー・名前の変更」 | 全部を返す照会の用途：並べ替え・フォルダの操作・コピー・名前の変更・一覧の表示・履歴の記録が使う | 移す:JSDoc | `js/core/VectorModel.js` `getShapes`・`getItems` |  |  |
| A2-088 | 400「**値を変える公開操作は`setItemStates(changes)`の1つだけ**」 | 表示・ロックの値を変える公開操作は`VectorModel.setItemStates`の1つだけ | 残す:2章 | `js/core/VectorModel.js` `setItemStates` | 03_VectorModel.md:22 |  |
| A2-089 | 400「（`changes`＝`Array<{ id, visible?」 | `changes`の形、変わらなければ何もせず通知せず`false`、変われば頂点の選択を落として通知1回・`true`。選択・描き込む先・作成途中の図形・折りたたみに触れず履歴の記録もしない。記録は`edit/ItemStateEditor`が挟む | 消す:ソース | `js/core/VectorModel.js` `setItemStates`、`js/edit/ItemStateEditor.js` 先頭の責務定義 |  |  |
| A2-090 | 400「**隠れている図形・ロックされている図形も、一覧の行からは選べる**」 | 隠れている・ロックされている図形も一覧の行からは選べる（選択集合に入る）が、動かす・変形・色・結合・削除・外枠・数値入力・頂点の選択の対象にならない。許される操作は並べ替え・まとめる/解除・名前の変更・コピー・複製 | 移す:JSDoc | `js/core/VectorModel.js` `getEditableSelectedShapes` |  |  |
| A2-091 | 400「**描き込む先**（下の「描き込む先」）は隠した」 | 描き込む先は隠した・ロックしたフォルダの中でも変えず、描いた・貼り付けた図形は入ったとたんに隠れる・ロックされる | 移す:JSDoc | `js/core/InsertTargetRules.js` `resolveNextInsertTarget` |  |  |
| A2-092 | 400「表示・ロックの切り替えの手順は3章6.・28.」 | 表示・ロックの切り替えの手順・各操作の対象は別章を参照（参照のみの文） | 消す:ソース | `js/edit/ItemStateEditor.js` 先頭の責務定義 |  |  |
| A2-093 | 401「**フォルダ**：作業データを読むか`replaceAllShapes`で入れる」 | フォルダは作業データを読むか`replaceAllShapes`で入れるほか画面（`Ctrl`+`G`・一覧下端のボタン）で作れる。まとめる・解除・空のフォルダ・フォルダごとの削除は`edit/GroupEditor`。空のフォルダも持てる | 消す:ソース | `js/edit/GroupEditor.js` 先頭の責務定義、`js/core/VectorModel.js` `replaceAllShapes`・`rearrangeItems` |  |  |
| A2-094 | 401「Phase 11-04aから画面（`Ctrl`+`G`」 | 画面で作れるようになった時期 | 消す:経緯 |  |  |  |
| A2-095 | 401「**入れ子を動かす公開操作は`VectorModel.rearrangeItems(」 | 入れ子を動かす公開操作は`VectorModel.rearrangeItems`の1つだけ（まとめる・解除・フォルダの削除・フォルダの中での並べ替え・空のフォルダの追加・行のドラッグでの出し入れ＝`ShapeOrderEditor.moveTo`） | 残す:2章 | `js/core/VectorModel.js` `rearrangeItems` | PROJECT_ARCHITECTURE.md:1041・1052、03_VectorModel.md:11 |  |
| A2-096 | 401「Phase 11-04b」 | `rearrangeItems`の用途に行のドラッグでの出し入れを足した時期 | 消す:経緯 |  |  |  |
| A2-097 | 401「(1)検証＝図形のアイテムはすべて」 | `rearrangeItems`の手順：(1)検証（外れたら`console.warn`して`false`）(2)構造が同じなら`false`(3)`resolveItems`で整える(4)新しいフォルダに`group-<連番>`を採番(5)`#applyState`で反映し、消えた図形のホバーと頂点の選択を落とし通知1回・`true` | 消す:ソース | `js/core/VectorModel.js` `rearrangeItems` |  |  |
| A2-098 | 401「入れ子の計算は`core/GroupTreeRules`」 | 入れ子の計算は`core/GroupTreeRules`（`wrapUnits`・`unwrapGroups`・`removeItems`・`listSiblingLists`・`mapSiblingLists`・`isSameTree`）で、`VectorModel`は結果を当てるだけ | 消す:ソース | `js/core/GroupTreeRules.js` 先頭の責務定義・export（コード） |  |  |
| A2-099 | 401「折りたたみは入れたアイテムの値のまま保ち」 | 折りたたみは入れたアイテムの値のまま保ち、`onCollapsedChange`は呼ばない | 消す:ソース | `js/core/VectorModel.js` `rearrangeItems` |  |  |
| A2-100 | 401「`deleteShapes`は図形のアイテムだけを除き」 | `deleteShapes`は図形のアイテムだけを除き、フォルダは空になっても残る | 消す:ソース | `js/core/VectorModel.js` `deleteShapes` |  |  |
| A2-101 | 401「（Phase 11-04aから製品コードの削除は」 | 製品コードの削除の経路がPhase 11-04aから`rearrangeItems`になった記録、`deleteShapes`が呼ばれなかった時期、Phase 12-01から呼ぶようになった記録 | 消す:経緯 |  |  |  |
| A2-102 | 401「頂点の選択で点を消して図形ごと消えるとき」 | `deleteShapes`は頂点の選択で点を消して図形ごと消えるとき`edit/PathVertexEditor.removeSelectedVertices`が呼ぶ | 消す:ソース | `js/edit/PathVertexEditor.js` 先頭のJSDoc（削除の手順）、`js/edit/PathSplitEditor.js` 先頭のJSDoc |  |  |
| A2-103 | 401「`RemovalRules`は空になったフォルダを消す」 | 点の削除に`rearrangeItems`＋`RemovalRules`を使わない理由は、`RemovalRules`が空になったフォルダを消すため | 移す:JSDoc | `js/core/VectorModel.js` `deleteShapes` |  |  |
| A2-104 | 401「`id`は`group-<連番>`で、図形の`shape-<連番>`」 | フォルダの`id`は`group-<連番>`で、図形の`shape-<連番>`と同じ1つのカウンタ（`VectorModel`の`#issueId`に閉じる）から採番し、合わせて一意 | 残す:2章 | `js/core/VectorModel.js` `#issueId` | PROJECT_ARCHITECTURE.md:626、03_VectorModel.md:19 |  |
| A2-105 | 401「新規・貼り付け・複製・インポートの追加は」 | 追加は入る場所が決まっていれば`#placeAdded`が`ItemPlaceRules.insertItemsAt`でその場所（行の上・フォルダの中・フォルダの一番下）へ入れ、描き込む先が無い・`atInsertTarget`を省いたときは`#items`のいちばん外側の末尾 | 消す:ソース | `js/core/VectorModel.js` `commitDraft`・`addShapesWithNewIds`・`#placeAdded`、`js/core/ItemPlaceRules.js` `insertItemsAt` |  |  |
| A2-106 | 401「Phase 11-03で作り、Phase 11-04bで場所の3つの形へ」 | 場所の仕組みを作った時期・3つの形に変えた時期、他章への参照（2章「描き込む先」） | 消す:経緯 |  |  |  |
| A2-107 | 401「入れ子の深さの制限は設けない」 | 入れ子の深さの制限は設けない | 移す:JSDoc | `js/core/ItemTreeRules.js` `Item` |  |  |
| A2-108 | 402「**フォルダの複合パスの属性`compound`**（Phase 12-04。」 | 属性`compound`を足した時期（Phase 12-04）、他章への参照（3章31.） | 消す:経緯 |  |  |  |
| A2-109 | 402「フォルダのアイテムが`compound: true`を持つと」 | フォルダのアイテムが`compound: true`を持つと複合パスのフォルダ（持つのは複合パスのときだけ。`resolveItems`が`true`以外ならキーを消す） | 消す:ソース | `js/core/ItemTreeRules.js` `GroupItem`、`js/core/ItemAttributeRules.js` `resolveItems` |  |  |
| A2-110 | 402「外側の複合パスの中にあっても値は残る」 | 外側の複合パスの中にあっても`compound`の値は残る（効かないだけ） | 消す:ソース | `js/core/VectorModel.js` `getCompoundPaths`（効いている複合パス＝上のフォルダのどれも複合パスでないもの） |  |  |
| A2-111 | 402「**値を変える公開操作は`VectorModel.setGroupCompound」 | `setGroupCompound(id, compound)`は`CompoundPathRules.setCompound`の結果を当て、同じ値・無いid・図形のidなら何も変えず通知せず`false`、変われば通知1回・`true`。選択・描き込む先・頂点の選択・折りたたみに触れず、履歴は`edit/CompoundPathEditor`が挟む | 消す:ソース | `js/core/VectorModel.js` `setGroupCompound`、`js/edit/CompoundPathEditor.js` 先頭の責務定義 | 03_VectorModel.md:9 |  |
| A2-112 | 402「**`compound`の値を意味として読むのは」 | `compound`の値を意味として読むのも、キーを書くのも`core/CompoundPathRules`だけ（`setCompound`。作業データの読み書き`DocumentSerializer`と不備を補う`ItemAttributeRules`を除く） | 残す:2章 | `js/core/CompoundPathRules.js` `isCompoundGroup`・`setCompound` | 69_CompoundPathRules.md:3・4 |  |
| A2-113 | 402「照会は`getCompoundPaths()`」 | 照会は`getCompoundPaths()`で、毎回`#items`から`listCompoundPaths`で求める（キャッシュしない） | 消す:ソース | `js/core/VectorModel.js` `getCompoundPaths` |  |  |
| A2-114 | 402「`replaceAllShapes`・`addShapesWithNewIds`（`asUnits`）・」 | `replaceAllShapes`・`addShapesWithNewIds`（`asUnits`）・`GroupCollapseRules.withoutCollapsed`は`compound`を保つ | 消す:ソース | `js/core/ItemAttributeRules.js` `resolveItems`（`compound`は`true`のときだけ残す）、`js/core/GroupCollapseRules.js` `withoutCollapsed`（`collapsed`だけ取り除く。コード） |  |  |
| A2-115 | 403 | 図形データの共通項目は`{ type, id, points: [{ x, y }, ...], strokeColor, strokeWidth, fillColor }`（`fillColor`は最後のキー）で、`path`が項目を足す | 消す:ソース | `js/shapes/Line.js` `toJSON`、`js/shapes/Path.js` `toJSON`（キー順） |  |  |
| A2-116 | 404「**色・太さの読み込み**：`strokeColor`は文字列または」 | `strokeColor`は文字列または`null`、`fillColor`は文字列または`null`（キーが無ければ`null`）、それ以外は不正。`strokeWidth`は正の有限の数値でキーが無ければ2px | 消す:ソース | `js/shapes/ShapeDataValidation.js` `validateShapeData` | 12_shapes.md:3 |  |
| A2-117 | 404「（既定値の`shapes/`内の定義は」 | 既定値の`shapes/`内の定義は`ShapeDataValidation.js`の`DEFAULT_STROKE_WIDTH`。`SpriteSerializer`の同名の定数と同じ値であるべき別の定義（`shapes/`が`io/`をimportできないため）で、図形クラスのコンストラクタの`strokeWidth = 2`とも別の定義 | 消す:ソース | `js/shapes/ShapeDataValidation.js` `DEFAULT_STROKE_WIDTH`、`js/io/SpriteSerializer.js` `DEFAULT_STROKE_WIDTH` | PROJECT_ARCHITECTURE.md:453・484、15_io.md:31・32 |  |
| A2-118 | 404「色の文字列の中身はCSSの色として正しいかを検証しない」 | 色の文字列の中身はCSSの色として正しいかを検証しない | 移す:JSDoc | `js/shapes/ShapeDataValidation.js` `validateShapeData` |  |  |
| A2-119 | 405 | 線の太さ2pxの4つの定義（`VectorModel`の`DEFAULT_NEW_SHAPE_STYLE`・各図形クラスのコンストラクタの既定値・`ShapeDataValidation`の`DEFAULT_STROKE_WIDTH`・`SpriteSerializer`の`DEFAULT_STROKE_WIDTH`）とそれぞれの位置づけ | 消す:ソース | `js/core/VectorModel.js` `DEFAULT_NEW_SHAPE_STYLE`（JSDocに4つの定義の整理） | PROJECT_ARCHITECTURE.md:453・484、12_shapes.md:3 |  |
| A2-120 | 406「**`path`**：`{ type: 'path', id, points, closed,」 | `path`の図形データの形（キー順。`corners`は角の点が1つ以上あるときだけ出る）。`closed`は真偽値のみ | 消す:ソース | `js/shapes/Path.js` `toJSON`・`fromJSON` |  |  |
| A2-121 | 406「(1) 結合・描き足し・閉じる」 | `Path`が作られる場合(1)：結合・描き足し・閉じる（弧1本は閉じた半月形、結果は元の各区間の種類を保つ、Bを逆順にするときは区間の種類も逆順、端点をまとめるときは除いた端点につながっていた区間の種類を保つ、曲線の区間どうしのつなぎ目はなめらか）。今の曲線の部分は曲がり方を持つ区間に、弧の部分は頂点3つと曲がり方を持つ区間2つになる（ずれは半径の約0.03%以内） | 消す:ソース | `js/shapes/PathJoinRules.js` 先頭の責務定義・`buildClosedPath`・`buildJoinedPath`・`chainSourceOf`・`arcChainSourceOf` | PROJECT_ARCHITECTURE.md:379 |  |
| A2-122 | 406「Phase 12-02。結果は元の各区間の種類を保つ」 | 弧1本を閉じる処理を足した時期（Phase 12-02）、他章への参照（11.） | 消す:経緯 |  |  |  |
| A2-123 | 406「(2) 直線・曲線のツールで点を3つ以上打って終えたとき」 | (2)直線・曲線のツールで点を3つ以上打って終えたとき（開いた／閉じた。区間は直線のツールですべて`'line'`、曲線のツールですべて`'smooth'`） | 消す:ソース | `js/shapes/PathJoinRules.js` `buildFinishedDrawnLine`・`drawnSegmentKind` |  |  |
| A2-124 | 406「(3) 作成途中の線：曲線のツールの描き始め」 | (3)作成途中の線：曲線のツールの描き始め（頂点2つ・区間1つ`'smooth'`の開いたパス。`ShapeFactory.create('curve')`）と、点を打って頂点が3つ以上になった線（`buildDrawnDraft`・`buildLineOrPath`） | 消す:ソース | `js/core/ShapeFactory.js` `SHAPE_REGISTRY`（`curve`の`create`）、`js/shapes/PathJoinRules.js` 先頭の責務定義 |  |  |
| A2-125 | 406「(4) 角の切り替え（`PathCornerRules`の」 | (4)角の切り替え（`PathCornerRules`の`planCornerToggle`） | 消す:ソース | `js/shapes/PathCornerRules.js` 先頭の責務定義・`planCornerToggle` |  |  |
| A2-126 | 406「(5) 区間の切り替え（`PathSegmentKindRules`」 | (5)区間の切り替え（`PathSegmentKindRules`。単独の直線の「曲線に」は点を3つ持つ開いたパス） | 消す:ソース | `js/shapes/PathSegmentKindRules.js` 先頭の責務定義・`planSegmentKindSwitch` |  |  |
| A2-127 | 406「(6) 点の追加・削除（`PathVertexRules`」 | (6)点の追加・削除（`PathVertexRules`。直線・矩形・今の曲線に点を足すとパスになる） | 消す:ソース | `js/shapes/PathVertexRules.js` `planVertexInsertion`・`planVertexRemoval` |  |  |
| A2-128 | 406「(7) 分割・区間の削除（`PathSplitRules`」 | (7)分割・区間の削除（`PathSplitRules`。分かれた線は開いたパス。直線・今の曲線は切れる点が無く、区間を消すと図形ごと消える） | 消す:ソース | `js/shapes/PathSplitRules.js` 先頭の責務定義・`planSplitAtVertices`・`planSegmentDeletion` |  |  |
| A2-129 | 406「Phase 12-02。3章30.」 | (7)を足した時期（Phase 12-02）、他章への参照（3章30.） | 消す:経緯 |  |  |  |
| A2-130 | 407「**区間の切り替えでの変化（Phase 09-02b。24.）**」 | 見出しの時期（Phase 09-02b）と他章への参照（24.） | 消す:経緯 |  |  |  |
| A2-131 | 407「「曲線に」はまっすぐな区間の中点に点を足して」 | 「曲線に」は直線の区間の中点に点を足して2つの曲線の区間に分け（足した点はなめらかな点）、`points`・`segments`・`corners`が同じ並びで増える。「直線に」は区間の種類だけが変わり点は増減しない。曲がり方を持つ区間は「曲線に」で変わらず、今の曲線の「直線に」は`line`になる | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`・`buildStraightenedPath`・`buildLineFromCurve`・`SegmentSwitchOperation` |  |  |
| A2-132 | 408「**頂点の追加・削除（Phase 12-01。」 | 見出しの時期（Phase 12-01）、他章への参照（3章29.）、作業データ・書き出し形式の版は当時の4のまま・今は5という記録 | 消す:経緯 |  |  |  |
| A2-133 | 408「`Path`のメソッドではなく図形をまたぐ規則で」 | 点の追加・削除は`Path`のメソッドではなく図形をまたぐ規則で、`line`・`rect`・`curve`・`path`を「輪郭の元」に読み替えて計算する（円・弧は対象外） | 消す:ソース | `js/shapes/PathVertexRules.js` 先頭の責務定義・`outlineSourceOf`・`OutlineSource` |  |  |
| A2-134 | 408「**足す**（区間`i`の上の割合`t`が」 | 足す規則：`0 < t < 1`のときだけ足し、足した点の角は`false`・ほかは元のまま。`line`の区間は`line`×2、`bezier`の区間はde Casteljauで`bezier`×2、`smooth`の区間は`smooth`×2。直線は点3つの開いたパス、矩形は点5つの閉じたパス、今の曲線は点3つの開いたパスになる。`t`が0か1・許容幅の外・円・弧は足さない | 消す:ソース | `js/shapes/PathVertexRules.js` `planVertexInsertion`・`splitCubicBezier`・`findNearestSegmentLocation` |  |  |
| A2-135 | 408「**消す**：つなぐ区間の種類は」 | 消す規則：つなぐ区間の種類は消した点にかかる区間すべて（`run`）で決める（すべて`line`→`line`、すべて`bezier`→`bezier`、それ以外→`smooth`。`connectRun`の1か所）。開いたパス・閉じたパス（残り3点以上は閉じたまま、残り2点は開いた線、残り1点以下は`null`）の扱い | 消す:ソース | `js/shapes/PathVertexRules.js` `connectRun`・`buildRemovedPath`・`planVertexRemoval` | 12_shapes.md:47・52 |  |
| A2-136 | 408「直線はどちらか1点で`null`。矩形は1点＝」 | 直線はどちらか1点で`null`。矩形は1点＝閉じた3点の三角形（塗りは描かれる）、隣り合う2点＝残る2点の間の辺を残した開いた線、向かい合う2点＝直線の区間2つをつないだ1つの開いた線、3点以上で`null` | 移す:JSDoc | `js/shapes/PathVertexRules.js` `planVertexRemoval` |  |  |
| A2-137 | 408「今の曲線は1点（始点・制御点・終点のどれか）で」 | 今の曲線は1点で残った2点の`Line`、2点以上で`null`（`fillColor`は値を保つ） | 消す:ソース | `js/shapes/PathVertexRules.js` `buildRemovedCurve` |  |  |
| A2-138 | 408「点が2つの開いた線は`path`のまま表す」 | 点が2つの開いた線は`path`のまま表す（`line`にしない。残す区間が`bezier`・`smooth`でも形を保つため。`J`で閉じるには点が3つ以上要る） | 移す:JSDoc | `js/shapes/PathVertexRules.js` `buildRemovedPath` |  |  |
| A2-139 | 408「残った点の角・ほかの区間の種類・スタイルは元のまま」 | 残った点の角・ほかの区間の種類・スタイルは元のまま | 消す:ソース | `js/shapes/PathVertexRules.js` `buildRemovedPath`（コード） | PROJECT_ARCHITECTURE.md:408「新しい図形の`id`は`null`」 |  |
| A2-190 | 408「新しい図形の`id`は`null`」 | 新しい図形の`id`は`null` | 消す:ソース | `js/shapes/PathVertexRules.js` `planVertexRemoval`（JSDoc「新しい図形の`id`は`null`」） | PROJECT_ARCHITECTURE.md:408「残った点の角」 |  |
| A2-191 | 408「呼び出し側が`replaceShape`の`keepId`で元の`id`を保つ」 | 呼び出し側が`replaceShape`の`keepId`で元の`id`を保つ | 消す:ソース | `js/edit/PathVertexEditor.js` `PathVertexEditor`（クラスJSDoc17行「置き換えは`keepId: true`なので、図形の`id`…は変わらない」） | PROJECT_ARCHITECTURE.md:408「新しい図形の`id`は`null`」 |  |
| A2-192 | 408「結果は今の`Path.fromJSON`」 | `planVertexRemoval`の結果は`Path.fromJSON`の受理範囲に入る | 移す:JSDoc | `js/shapes/PathVertexRules.js` `planVertexRemoval` |  |  |
| A2-140 | 408「区間の上の最も近い位置`findNearestSegmentLocation`は」 | `findNearestSegmentLocation`は許容幅の判定を`Path.hitTest`と同じ折れ線の近似（`SMOOTH_SEGMENT_SAMPLE_COUNT`＝100。`Path`が`export`）で測り、点そのものは真の曲線の上に置く | 消す:ソース | `js/shapes/PathVertexRules.js` `findNearestSegmentLocation`、`js/shapes/Path.js` `SMOOTH_SEGMENT_SAMPLE_COUNT` |  |  |
| A2-141 | 409「**分割・区間の削除（Phase 12-02。」 | 見出しの時期（Phase 12-02）、他章への参照（3章30.）、作業データ・書き出し形式の版は当時の4のまま・今は5という記録 | 消す:経緯 |  |  |  |
| A2-142 | 409「`Path`のメソッドではなく図形をまたぐ規則で」 | 分割・区間の削除は`Path`のメソッドではなく図形をまたぐ規則で、`line`・`rect`・`curve`・`path`を「輪郭の元」に読み替える（円・弧は対象外）。分かれた線はすべて点2つ以上の開いたパス（点2つでも`path`）で、区間の種類・`bezier`の引っ張る点・角・線の色・太さ・塗りは元のまま | 消す:ソース | `js/shapes/PathSplitRules.js` 先頭の責務定義・`planSplitAtVertices`・`planSegmentDeletion`・`pieceToPath` |  |  |
| A2-143 | 409「**切れる点**：輪郭の元が閉じている」 | 切れる点は、輪郭の元が閉じていれば選んだ点すべて、開いた線なら両端を除いた選んだ点。今の曲線の制御点は輪郭の番号を持たず、始点・終点は端のため切れる点が無い | 消す:ソース | `js/shapes/PathSplitRules.js` `cutPointsOf`・`planSplitAtVertices` |  |  |
| A2-144 | 409「**ピースを作る唯一の箇所は`buildPieces`**」 | ピースを作る唯一の箇所は`buildPieces`（分割と区間の削除が共有。点が1つだけのピースは捨てる） | 消す:ソース | `js/shapes/PathSplitRules.js` `buildPieces` | PROJECT_ARCHITECTURE.md:1071、12_shapes.md:59 |  |
| A2-145 | 409「**元の行を引き継ぐ1本**」 | 元の行を引き継ぐ1本は`start`が0のもの、無ければ点0を含むもの、無ければ`start`が最小のもの。残りは新しくできた線で`start`の小さい順（後のものほど上） | 消す:ソース | `js/shapes/PathSplitRules.js` `orderPieces`・`SplitPlanItem` |  |  |
| A2-146 | 409「閉じた形を1点で切ると、始点と終点が重なる点」 | 閉じた形を1点で切ると、始点と終点が重なる点`n + 1`個の1本になる（新しい線は無い）。矩形の1点は点5つ・`line`×4の開いたパスになる | 移す:JSDoc | `js/shapes/PathSplitRules.js` `buildPieces` |  |  |
| A2-147 | 409「直線・今の曲線・点2つのパスは区間を消すと」 | 直線・今の曲線・点2つのパスは区間を消すと図形ごと消える（`pieces`が空）。結果の`id`は`null`（呼び出し側が`replaceShape`の`keepId`で元の`id`を保つ） | 消す:ソース | `js/shapes/PathSplitRules.js` `planSegmentDeletion`・`SplitPlanItem` |  |  |
| A2-148 | 410「区間の約束：`segments[i]`＝`points[i]`」 | 区間の約束：`segments[i]`は`points[i]`→`points[i+1]`、閉じたパスの最後は`points[n-1]`→`points[0]`。要素数は開いた`n - 1`・閉じた`n` | 消す:ソース | `js/shapes/Path.js` `Path`（クラスJSDoc） |  |  |
| A2-149 | 410「`kind`は`'line'`（直線の区間）と`'smooth'`」 | 区間の`kind`は`'line'`（直線の区間）・`'smooth'`（曲線の区間）・`'bezier'`（曲がり方を持つ区間） | 消す:ソース | `js/shapes/Path.js` `SEGMENT_KIND_LINE`・`SEGMENT_KIND_SMOOTH`・`SEGMENT_KIND_BEZIER` |  |  |
| A2-150 | 410「Phase 09-01a」 | `'smooth'`・`'bezier'`を足した時期（Phase 09-01a・Phase 09-03a） | 消す:経緯 |  |  |  |
| A2-151 | 410「区間の要素の余分なキーは無視する」 | 区間の要素の余分なキーは無視する（`'line'`・`'smooth'`の区間の`control1`等も無視） | 消す:ソース | `js/shapes/Path.js` `copySegment` |  |  |
| A2-152 | 410「`'smooth'`は制御点を作業データに持たず」 | `'smooth'`は制御点を作業データに持たず、頂点から式で求める | 消す:ソース | `js/shapes/Path.js` `Path`（クラスJSDoc） |  |  |
| A2-153 | 411「**曲がり方を持つ区間`'bezier'`**（Phase 09-03a。」 | 見出しの時期（Phase 09-03a） | 消す:経緯 |  |  |  |
| A2-154 | 411「定数`SEGMENT_KIND_BEZIER`。作業データの語彙で」 | 曲がり方を持つ区間は定数`SEGMENT_KIND_BEZIER`で、作業データの語彙（書き出しの`'cubic'`とは別）。形は`{ kind: 'bezier', control1, control2 }`（`control1`＝始点側、`control2`＝終点側） | 消す:ソース | `js/shapes/Path.js` `SEGMENT_KIND_BEZIER`・`Path`（クラスJSDoc） |  |  |
| A2-155 | 411「**引っ張る点はワールド座標の絶対座標で作業データに持ち」 | 引っ張る点は絶対座標で作業データに持ち、頂点ではない（ハンドルにならない。`getVertexHandleNames`・`hitTestHandle`は`points`だけを扱う） | 消す:ソース | `js/shapes/Path.js` `Path`（クラスJSDoc） |  |  |
| A2-156 | 411「形は両端の頂点と引っ張る点の3次ベジェ」 | 形は両端の頂点と引っ張る点の3次ベジェで、描画・当たり判定・範囲選択・塗りの内側・書き出しは`Path.#segmentControls`の結果を共有する（分岐はこの1か所）。隣の区間とのつなぎ目は常に角 | 消す:ソース | `js/shapes/Path.js` `resolveSegmentControls`・`#segmentControls` |  |  |
| A2-157 | 411「**頂点を動かしたときのふるまい**」 | `setVertex`はその頂点につながる区間の引っ張る点を同じ差だけ動かし（反対側は動かない）、`translate`はすべての引っ張る点を動かす | 消す:ソース | `js/shapes/Path.js` `Path`（クラスJSDoc）・`setVertex`・`translate` |  |  |
| A2-158 | 411「絶対座標で持つ理由：書き出しの`cubic`」 | 絶対座標で持つ理由：書き出しの`cubic`の制御点と同じ値で読みやすい・変形で頂点と同じ変換を当てれば形も追従する・動かす経路が`setVertex`と`translate`だけで`core/`・`edit/`に分岐を持ち込まない | 移す:JSDoc | `js/shapes/Path.js` `Path`（クラスJSDoc） |  |  |
| A2-159 | 411「作られるのは今の曲線の結合と弧の結合だけ」 | 曲がり方を持つ区間が作られるのは今の曲線の結合と弧の結合だけ。今の曲線を「頂点2つ・曲がり方を持つ区間1つ」に、弧を「頂点3つ・曲がり方を持つ区間2つ」に読み替える（2次→3次の式は`chainSourceOf`の1か所） | 消す:ソース | `js/shapes/PathJoinRules.js` `chainSourceOf` | PROJECT_ARCHITECTURE.md:379 |  |
| A2-160 | 411「**弧の近似**（Phase 09-03b。読み方は」 | 弧の近似を足した時期（Phase 09-03b）、読み方を`u`・`w`へ広げた時期（Phase 10-02） | 消す:経緯 |  |  |  |
| A2-161 | 411「弧の`points`の中心・右端・上端の制御点から」 | 弧の近似：`u`・`w`から始点・頂上・終点の3頂点を取り、頂上で2つに分けた楕円の4分の1ずつを3次ベジェ1つで表す（`k = 4(√2 − 1)/3`）。約束の位置での値、回した・裏返した弧の読み方、ずれは最大で半径の約0.027%、半径0の弧は縮んだ形（唯一の箇所は`arcChainSourceOf`と`QUARTER_ELLIPSE_BEZIER_K`） | 消す:ソース | `js/shapes/PathJoinRules.js` `arcChainSourceOf`・`QUARTER_ELLIPSE_BEZIER_K` | PROJECT_ARCHITECTURE.md:694・696、12_shapes.md:13 |  |
| A2-187 | 411「今までと同じ値（左端」 | 約束の位置の値が今までと同じ値であるという過去との比較 | 消す:経緯 |  |  |  |
| A2-162 | 411「結合・描き足し・閉じるは引っ張る点ごと保つ」 | 結合・描き足し・閉じるは引っ張る点ごと保ち、Bを逆順にするときは`control1`と`control2`を入れ替える | 消す:ソース | `js/shapes/PathJoinRules.js` `reverseSegmentSpec`・`buildJoinedPath` |  |  |
| A2-163 | 411「端点をまとめるときは、除いた」 | 端点をまとめるとき、除いたBの端点の側の引っ張る点は動かさない（端点が5px以内で離れていた場合だけ、その差の分Bの区間の端が動く） | 移す:JSDoc | `js/shapes/PathJoinRules.js` `buildJoinedPathAt` |  |  |
| A2-164 | 411「`fromJSON`は`control1`・`control2`が」 | `fromJSON`は`control1`・`control2`が`x`・`y`を有限の数値で持つオブジェクトかを検証する。未知の区間の種類のエラー文は既存の文面で、受理する区間の種類の並び`ACCEPTED_SEGMENT_KINDS`から`'bezier'`を除いて作る | 消す:ソース | `js/shapes/Path.js` `fromJSON`・`ACCEPTED_SEGMENT_KINDS` |  |  |
| A2-165 | 411「**古いエディタ**では未知の区間の種類」 | 古いエディタでは未知の区間の種類としてそのパスだけがスキップされる（Phase 09-03aの時点で作業データの版は2のまま。今は5） | 消す:経緯 |  |  |  |
| A2-166 | 412「**曲線の区間の形の決め方**（式の唯一の箇所は」 | 曲線の区間の制御点の式の唯一の箇所は `shapes/ShapeGeometry.computeSmoothSegmentControls` | 消す:重なる | 12-016 | 12_shapes.md:119 |  |
| A2-193 | 412「**曲線の区間の形の決め方**（式の唯一の箇所は」 | 制御点の式は一様な Catmull-Rom を3次ベジェに直したもの。描画・当たり判定・範囲選択・塗りの内側・書き出しはこの式の結果を使い、式を二重に持たない | 移す:JSDoc | `js/shapes/ShapeGeometry.js` `computeSmoothSegmentControls` | 12_shapes.md:119 |  |
| A2-167 | 412「区間`i`（頂点`a`→`b`）の制御点は」 | 区間`i`の制御点は`control1 = a + (b − Q0)/6`・`control2 = b − (Q3 − a)/6`。`Q0`・`Q3`は前後の区間が曲線の区間ならその頂点、そうでなければ折り返した仮の点 | 消す:ソース | `js/shapes/ShapeGeometry.js` `computeSmoothSegmentControls` |  |  |
| A2-168 | 412「**曲線の連なり**（曲線の区間が途切れず続く部分」 | 曲線の連なり（前後が直線の区間・開いたパスの端で区切られ、閉じたパスで全区間が曲線なら1周がひとつの連なり）で決まる。制御点は頂点の座標の1次式。連なりの区間が1つだけなら直線と同じ形。直線の区間とのつなぎ目は常に角が立つ。連なりの途中の点は`corners`で角を立てられる | 消す:ソース | `js/shapes/ShapeGeometry.js` `computeSmoothSegmentControls` |  |  |
| A2-169 | 412「打った点の間隔が大きく違うと膨らむ」 | 打った点の間隔が大きく違うと膨らむ・小さな輪ができることがある（式の性質。許容） | 消す:ソース | `js/shapes/ShapeGeometry.js` `computeSmoothSegmentControls` |  |  |
| A2-170 | 412「分割数は`Path`の`SMOOTH_SEGMENT_SAMPLE_COUNT」 | 分割数は`Path`の`SMOOTH_SEGMENT_SAMPLE_COUNT`（100。当たり判定・範囲選択・塗りの内側の折れ線近似の唯一の定義） | 消す:ソース | `js/shapes/Path.js` `SMOOTH_SEGMENT_SAMPLE_COUNT` |  |  |
| A2-171 | 413「**角の点`corners`**（Phase 09-02a）」 | 見出しの時期（Phase 09-02a） | 消す:経緯 |  |  |  |
| A2-172 | 413「頂点と同じ並びの真偽値の配列」 | `corners`は頂点と同じ並びの真偽値の配列（`corners[i]`＝`points[i]`が角の点か）。角の点が1つ以上あるときだけ`segments`の直後に出し | 消す:ソース | `js/shapes/Path.js` `Path`（クラスJSDoc・`corners`プロパティ）・`toJSON` |  |  |
| A2-188 | 413「1つも無いパスの`toJSON()`」 | 角の点が1つも無いパスの`toJSON()`は今までと同じという過去との比較 | 消す:経緯 |  |  |  |
| A2-173 | 413「形の決め方の式の`Q0`・`Q3`に効く」 | 角の点は`Q0`・`Q3`に効く（始点が角の点なら`Q0`は仮の点、終点が角の点なら`Q3`は仮の点）。効くのは両側とも曲線の区間の点だけで、形が変わるのはその点の両隣の区間だけ。閉じたパスで全区間が曲線・全点が角なら各区間は直線と同じ形 | 消す:ソース | `js/shapes/ShapeGeometry.js` `computeSmoothSegmentControls`（`cornerFlags`） |  |  |
| A2-174 | 413「**持ち方の理由**：頂点の側（`points[i].corner`）に」 | `corners`を頂点の並びと同じ配列で持つ理由：頂点側に持つと`setVertex`・頂点の写しで失われる、区間側は前後2つの区間のどちらに属すかの約束とBの逆順の付け替えが要る、頂点の番号の並びは逆順・連結のたびに付け替えが要る | 移す:JSDoc | `js/shapes/Path.js` `Path`（`corners`プロパティ） |  |  |
| A2-175 | 413「**読み方の唯一の箇所は`shapes/Path.readCornerFlags(data)`**」 | `corners`の読み方の唯一の箇所は`readCornerFlags(data)`（キーが無ければすべて`false`） | 消す:ソース | `js/shapes/Path.js` `readCornerFlags` | 12_shapes.md:14・35 |  |
| A2-176 | 413「`fromJSON`は`segments`の検査の後に」 | `fromJSON`は`segments`の検査の後に`corners`を検証し（`null`・配列でない・要素数が違う・真偽値でない要素は`Error`）、すべて`false`の`corners`は受理するが`toJSON()`では出さない。`corners`のキーは`DocumentSerializer`の図形単位のスキップの仕組みに乗る | 消す:ソース | `js/shapes/Path.js` `fromJSON` |  |  |
| A2-177 | 413「頂点の追加・削除（Phase 12-01。`PathVertexRules`。」 | 頂点の追加・削除を足した時期（Phase 12-01）、他章への参照（3章29.） | 消す:経緯 |  |  |  |
| A2-178 | 413「は`corners`も`points`・`segments`と同じ並びで保つ」 | 点の追加・削除は`corners`も`points`・`segments`と同じ並びで保つ（足した点の角は`false`・消した点の角は一緒に消える。ほかの点の角は元のまま） | 消す:ソース | `js/shapes/PathVertexRules.js` `planVertexInsertion`・`buildRemovedPath` |  |  |
| A2-179 | 413「**古いエディタ（Phase 09-02aより前）**」 | 古いエディタ（Phase 09-02aより前）で角の点がなめらかに描かれるだけという記録、作業データの版は2のまま・今は5 | 消す:経緯 |  |  |  |
| A2-180 | 414「頂点数の下限は開いた2・閉じた3、上限なし」 | 頂点数の下限は開いた2・閉じた3、上限なし | 消す:ソース | `js/shapes/Path.js` `OPEN_MIN_POINT_COUNT`・`CLOSED_MIN_POINT_COUNT`（コード） |  |  |
| A2-181 | 414「長さ0の区間は可」 | 長さ0の区間は可 | 移す:JSDoc | `js/shapes/Path.js` `Path`（クラスJSDoc） |  |  |
| A2-182 | 415 | パスの追加で作業データの版を上げなかった・古いエディタで図形単位でスキップされる・発注者の決定、区間の種類の追加でも版は2のまま（今は5）という記録 | 消す:経緯 |  |  |  |
| A2-183 | 416 | 各図形クラスの`toJSON()`/`static fromJSON(data)`で相互変換する | 消す:ソース | `js/shapes/Rect.js` `toJSON`・`fromJSON`（`Line`・`Curve`・`Ellipse`・`Path`も同じ） |  |  |
| A2-184 | 417 | `Line`も`points`2点＝[始点, 終点]で表す。`points`の並びは各図形クラスの頂点の並びと同じ | 消す:ソース | `js/shapes/Line.js` `toJSON` |  |  |
| A2-185 | 418 | `fromJSON`直後の`id`は未検証・未正規化（欠落なら`undefined`、任意の型を取り得る）。`replaceAllShapes`の正規化を経て初めて一意な文字列になり、フォルダの`id`も同じ扱いで、図形とフォルダの`id`をまとめて正規化する（形式は`shape-<連番>`・`group-<連番>`で1つのカウンタ） | 消す:ソース | `js/shapes/Line.js` `fromJSON`・`id`プロパティJSDoc、`js/core/VectorModel.js` `replaceAllShapes` | 03_VectorModel.md:19 |  |
