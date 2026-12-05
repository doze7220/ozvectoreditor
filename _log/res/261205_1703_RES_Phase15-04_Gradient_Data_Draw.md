# RES: 作業計画・作業レポート (Phase 15-04) : グラデーション（データと描画）
* 参照元REQ: `./_log/req/261205_1640_REQ_Phase15-04_Gradient_Data_Draw.md`

## 1. 作業目的
塗れる図形（四角・円・閉じたパス）の塗りを、単色・線形のグラデーション・円形のグラデーション（2色）から選べるようにする。オプションバーの塗りの色の欄の右に「塗りの設定」のボタンと小パネル（塗りの種類の3つのボタンと、始まり・終わりの色の欄）を置き、反映先の図形の種類と2色を変える。

グラデーションは図形の公開プロパティ`fillGradient`（`null`＝単色）で持ち、向き・範囲は絵の上の位置（ワールド座標）の3つの点（グラデーションの空間の原点と2つの軸の先）で持つ。変形（移動・拡大縮小・回転・反転）では3つの点に形と同じアフィン変換を当てるので、縦横の比を変えた後の円形は傾いた楕円に、線形の色の等しい線は形と一緒に傾く。描くときは、パスを組み立てた後に`save`→`transform`（3つの点から作る行列）→単位の空間のグラデーション（線形`(0,0)→(1,0)`・円形は原点中心の半径1）で`fill`→`restore`とし、`ctx`の変換・`fillStyle`を残さない。エディタの図形の`draw`・複合パスの描画（`core/CompoundPathRenderer.js`）・書き出したJSの`draw`（`io/CodeExporter.js`の`DRAW_SOURCE`）の3か所で命令をそろえ、一致テストで確かめる。

作業データ・書き出し形式の版は6のまま上げず、単色の図形ではキーを書かない（今までの絵のデータ・見た目はそのまま）。新しく描く図形と直前に使った値は単色だけを扱う。

## 2. アーキテクチャ設計

### 塗りのグラデーションが通る道筋の表（最初に決める表）
扱いの欄：「受け継ぐ（動かす）」＝元の図形の値を、形に当てたのと同じ変換を当てて受け継ぐ／「受け継ぐ（動かさない）」＝元の値をそのまま（絵の上の位置も同じ）受け継ぐ／「置き直す」＝初めの向き・範囲（その図形の線を含まない外枠から求める）で置き直す／「単色にする」＝`fillGradient`を`null`にする。どれにも当てはまらない行（変えない・表示だけ）は理由を書く。右端の欄は線の端・角（Phase 15-03の表）の同じ行との違いと理由（同じなら「同じ」）。

| 道筋 | ファイル・関数 | 扱い | 中身 | 線の端・角の表との違い（理由） |
|---|---|---|---|---|
| 値・受理・写し・変形の決まり | `shapes/FillGradient.js`（新規）非公開の種類の一覧・`isFillGradient`・`resolveFillGradient`・`fillGradientEntry`・`fillGradientElementEntry`・`transformFillGradient`・`translateFillGradient` | 受け継ぐ（受理しない値・未指定は`null`＝単色） | 値はオブジェクト（下の「データの持ち方」）。図形のコンストラクタは受理した値の写しを持つ（`updateShapeStyles`は写しを作らずそのまま代入する）。図形は値を書き換えない（変えるときは新しいオブジェクトに置き換えるので、同じオブジェクトを複数の図形が共有しても壊れない） | 端・角は初期値の文字列を持ち`null`にしない。グラデーションは無いこと（`null`＝単色）が初期値 |
| 効くか（描くか）の判定 | 各図形の`draw`（`isFillable()`が真で`fillColor`が文字列のとき塗る。今のまま） | 表示だけ（値を変えない） | 塗る条件は今の単色と同じ。塗るときに`fillGradient`が`null`でなければグラデーションで塗る。新しい共通メソッドは足さない（`edit/`は`isFillable()`の結果の`fillShapes`と`fillGradient`の値を読む） | 端・角は効く判定を共通メソッド`getStrokeCapJoinUse`で出した。塗りは今の塗れる判定（`isFillable()`）がそのまま使えるので足さない |
| 図形のコンストラクタ | 5クラス（最後の引数`fillGradient = null`） | 受け継ぐ（渡された値の写し） | `this.fillGradient = resolveFillGradient(fillGradient)` | 端・角はまとめた1つの引数`strokeCapJoin`。グラデーションは1つの値なので、そのまま最後に1つ足す（下の「コンストラクタの引数」） |
| 描き始めの図形 | `ShapeFactory.create` | 単色にする（コンストラクタの既定`null`）→直後に`startDraft`も`null`を当てる | 変えない | 端・角は直前に使った値が当たる。直前に使った値はグラデーションを持たない（要件4） |
| 図形データ`toJSON` | 5クラス | 受け継ぐ | `...fillGradientEntry(this)`を`fillColor`の後に展開（`null`のときはキーなし。塗りなし・塗れない形でも値があれば書く） | 端・角は`fillColor`の前。グラデーションは塗りの色を詳しくする値なので`fillColor`の後 |
| 図形データ`fromJSON`・検証 | 5クラス・`ShapeDataValidation` | 受け継ぐ（キーなし・`null`は単色） | 受理しない形はエラー（その図形の読み飛ばし）。色の文字列の中身は検証しない | 同じ（端・角も受理しない値はエラー）。`null`を受ける点だけ違う（`fillColor`と同じく「無い」を表す） |
| 図形の`draw` | 5クラス→`FillGradient.fillCurrentPath` | 受け継ぐ | 下の「描き方」。直線・曲線（塗れない形）の塗りの分岐も同じ関数を通す（今の分岐の形のまま） | 端・角は線の命令（`strokeCurrentPath`）。グラデーションは塗りの命令（新しい`fillCurrentPath`） |
| `toDrawElement` | 5クラス | 受け継ぐ（塗るときだけ書く） | `...fillGradientElementEntry(要素の fillColor, this)`を`fillColor`の後に展開（要素の`fillColor`が文字列＝塗る要素で、`fillGradient`が`null`でないときだけ） | 端・角は全要素に書く。描画要素は描く内容を表すので、塗らない要素（塗れない形・塗りなし）にはグラデーションを書かない（`source`には残る） |
| 変形`createTransformed`（移動・拡大縮小・回転・反転・位置と大きさの欄・整列・外枠のハンドル・サムネイルの写し） | 5クラス | 受け継ぐ（動かす） | `transformFillGradient(this.fillGradient, transform)`をコンストラクタへ | 端・角は値を変えずに受け継ぐ。グラデーションは位置を持つので形と同じ変換を当てる（要件3） |
| 平行移動`translate`（ドラッグ・矢印キー・貼り付けのずらし・整列と分布） | 5クラス | 受け継ぐ（動かす） | `this.fillGradient = translateFillGradient(this.fillGradient, dx, dy)`（新しいオブジェクトに置き換える） | 端・角は変えない。グラデーションは形と一緒に動かす |
| 頂点の移動`setVertex` | 5クラス | 受け継ぐ（動かさない） | 変えない（絵の上の位置に残る。要件3） | 同じ |
| 当たり判定`hitTestFill` | 5クラス・`CompoundPathRules` | 変えない（要件5） | 塗られている条件（`fillColor`が文字列）は今のまま。グラデーションの塗られた所も選べる | 同じ（端・角も当たり判定を変えない） |
| 複製・コピーと貼り付け・取り消しとやり直し・キャンバスの切り替え | `toJSON`・`fromJSON`を通る | 受け継ぐ（動かさない）。貼り付け・複製のずらしは`translate`で動かす | 変更なし（往復で保たれる） | ずらしで動く点だけ違う（位置を持つため） |
| 結合（2本）`buildJoinedPath`・`buildJoinedPathAt`→`assembleOpenPath` | `PathJoinRules` | 受け継ぐ（動かさない。基準の線A＝塗りの色を受け継ぐ図形の値） | 最後の引数に`dataA.fillGradient` | 同じ（基準の線Aの値） |
| 閉じる（開いたパス1本・弧1本）`buildClosedPath` | `PathJoinRules` | 受け継ぐ（動かさない） | 最後の引数に`data.fillGradient` | 同じ |
| 描き足し・つながり・既存の線を閉じること | `PathJoinRules`（上の2行を通る） | 受け継ぐ（動かさない。基準の線Aの値） | 上の2行を通る | 同じ |
| 今の曲線・弧を区間として読む`chainSourceOf`・`arcChainSourceOf` | `PathJoinRules` | 受け継ぐ（キーを写す） | `...fillGradientEntry(data)`を足す（頂点の追加・分割の輪郭の元が使う） | 同じ（写さないと頂点の追加・分割で単色に戻る） |
| 作成途中の線の点を打つ・消す（`buildDrawnDraft`・`buildLineOrPath`）→`replaceDraft` | `PathJoinRules`→`VectorModel.replaceDraft` | 受け継ぐ（作成途中の線の値＝`null`）→置き換えで単色にする | 最後の引数に`data.fillGradient`。`replaceDraft`が`fillGradient: null`を当てる | 端・角は置き換えで直前に使った値。グラデーションは直前に使った値に無いので`null`を当てる |
| 終えた線・始点に戻って閉じた線（`buildFinishedDrawnLine`→`replaceDraft`） | `PathJoinRules`→`VectorModel.replaceDraft` | 単色にする | 同上 | 同上 |
| 分割・区間の削除`pieceToPath` | `PathSplitRules` | 受け継ぐ（動かさない） | 最後の引数に`source.fillGradient` | 同じ |
| 頂点の追加`planVertexInsertion`（`outlineSourceOf`の`line`・`rect`・`curve`・`path`） | `PathVertexRules` | 受け継ぐ（動かさない） | `outlineSourceOf`の`line`・`rect`に`...fillGradientEntry(data)`（`curve`は`chainSourceOf`、`path`は`...data`で写る）、組み立てに`source.fillGradient` | 同じ |
| 頂点の削除`buildRemovedPath`・今の曲線の点の削除`buildRemovedCurve` | `PathVertexRules` | 受け継ぐ（動かさない。直線になっても値を保つ） | 最後の引数に`source.fillGradient`／`data.fillGradient` | 同じ |
| 四角からパスへの作り直し（頂点の追加・削除・分割の`outlineSourceOf`の`'rect'`） | `PathVertexRules`・`PathSplitRules` | 受け継ぐ（動かさない） | 上の行のとおり | 同じ |
| 角の切り替え`planCornerToggle`・区間の種類の切り替え`buildCurvedPath`・`buildStraightenedPath`・今の曲線→直線`buildLineFromCurve` | `PathCornerRules`・`PathSegmentKindRules` | 受け継ぐ（動かさない） | 最後の引数に`data.fillGradient` | 同じ |
| 新しく描く図形`startDraft`・作成途中の置き換え`replaceDraft`・直前に使った値の変更中の作成途中の図形`updateNewShapeStyle` | `VectorModel.#toShapeStyle`・`#assignShapeStyle` | 単色にする | `#toShapeStyle()`が`fillGradient: null`を返し、全図形へ代入する | 端・角は直前に使った値。グラデーションは直前に使った値に無い（要件4） |
| スタイルの書き換え`updateShapeStyles` | `VectorModel`（`SHAPE_STYLE_KEYS`に`fillGradient`） | 渡された値にする（検証しない。今の約束） | 全図形へ代入する。値の写しは作らない（図形は値を書き換えないため、同じオブジェクトを共有しても壊れない） | 同じ（全図形へ代入） |
| 複合パスのスタイル | `CompoundPathRules`（`style.fillGradient`） | 一番下の図形の値 | `listCompoundPaths`の`style`に足す | 同じ |
| 複合パスの描画 | `CompoundPathRenderer.drawCompoundPath` | 一番下の図形の値 | `fill('evenodd')`で下の「描き方」の並び | 同じ（一番下の図形の値で描く） |
| 作業データの変換 | `DocumentSerializer` | 受け継ぐ（キーなしは単色） | 図形の要素は`toJSON()`のまま。版6のまま、`MIGRATIONS`は変えない | 同じ（版6の中身に加える） |
| 書き出しの描画要素 | `SpriteSerializer`（図形の`toDrawElement`・`buildCompoundPathElement`） | 受け継ぐ（塗る要素だけ）／`compoundPath`は一番下の図形の値 | `fillColor`の後に`fillGradient`。`compoundPath`の`outlines`からは除き、要素に複合パスのスタイルの値を書く（`fillColor`が文字列のときだけ） | 端・角は全要素に書く（上の`toDrawElement`の行と同じ理由で違う） |
| 書き出しの`bounds`（線を含む外枠）・線を含まない外枠・PNG出力の範囲 | `SpriteSerializer.#computeBounds` | 変えない（要件6） | グラデーションを読まない | 端・角は線を含む外枠を変えた。塗りは外枠を変えない |
| 書き出したJSの`draw` | `CodeExporter.DRAW_SOURCE`の`fillOutline`（新規） | 受け継ぐ（受理しない形は`fillColor`の単色） | 下の「描き方」の並び。要素ごとにグラデーションを作るので、ゲーム側の`ctx`の変換・`fillStyle`に左右されない | 同じ（要素の値で描き分ける） |
| 描画要素からの組み立て | `DrawElementReader`（`readStyle`・`toCompoundPathShapeData`） | 受け継ぐ（塗る要素で受理できるときだけ）／`compoundPath`は全輪郭へ要素の値 | `fillGradient`を図形データへ写す（受理しない形・塗らない要素は写さない＝単色） | 端・角は塗れるかに関わらず写す。描画要素に塗らない要素のグラデーションは無いので写せない |
| 図形の一覧のサムネイル | `ThumbnailRenderer`（`createTransformed`の写しの`draw`） | 受け継ぐ（写しの変換は恒等変換。描くときの`setTransform`の上に`transform`を掛ける） | 変えない | 同じ |
| PNG出力 | `SpriteRasterizer`（書き出したJSの`draw`） | 受け継ぐ | 変えない | 同じ |
| 直前に使った値 | `VectorModel`の`NewShapeStyle` | 持たない（単色だけ。要件4） | `NEW_SHAPE_STYLE_KEYS`は変えない | 端・角は直前に使った値に加えた |
| 塗りのON/OFF | `ShapeStyleEditor.setFillEnabled`・`toggleFillEnabled` | 変えない（`fillColor`だけを変え、`fillGradient`を保つ） | OFFの間もグラデーションを覚え、ONに戻すとグラデーションで塗る（要件4） | 端・角は関係しない |
| 塗りの色の欄（単色の色） | `ShapeStyleEditor`の`'fill'`の開いた記録 | 変えない（`fillColor`だけ） | 反映先にグラデーションの図形があるときは、色の欄を押すと塗りの設定の小パネルが開く（カラーピッカーは開かない） | 関係しない |
| `D`（線を黒・塗りを白） | `RESET_COLORS_STYLE`に`fillGradient: null`→`applyStyle` | 単色にする（要件4） | 塗りの反映先の`fillGradient`を`null`にし、`fillColor`を白にする | 端・角は`D`で変えない。グラデーションは`D`でやめる（要件4の発注者の決定） |
| スポイト | `StylePanelRules.sampleStyleFromShape`（`fillGradient`を取り込む）・`StyleEyedropper`（複合パスは`compound.style`）・`ShapeStyleEditor.applyStyle` | 置き直す（手本の種類と2色を、当てる図形ごとの初めの向き・範囲で）／手本が単色なら単色にする | 直前に使った値の塗りの色は手本の始まりの色（手本の塗りがあるとき） | 端・角は値をそのまま写す。グラデーションは位置を写さず置き直す（要件4） |
| 塗りの種類の切り替え | `ShapeStyleEditor.setFillType`→`FillGradientRules.planFillTypeChange` | 置き直す（単色→グラデーション・線形↔円形）／単色にする（グラデーション→単色。始まりの色の単色）／同じ種類なら変えない | 下の「切り替えの規則」。規則は図形のキーを知らず、図形のキーへの詰め替えは`ShapeStyleEditor` | 新しい道筋（端・角に無い） |
| 始まり・終わりの色の欄（カラーピッカー） | `ShapeStyleEditor`の`'gradientStart'`・`'gradientEnd'`の開いた記録→`FillGradientRules.replaceGradientStopColor` | 受け継ぐ（動かさない。色だけを差し替える） | 開く→映す→［OK］で1件／［キャンセル］で戻す（今の線・塗りの色と同じ方式）。直前に使った値は変えない | 新しい道筋 |
| オプションバーの塗りの色の欄の見本 | `StylePanelRules.buildStylePanelView`の`fillSettings.swatchGradient`→`OptionBarStyleGroup` | 表示だけ | 反映先にグラデーションの図形があれば、一番手前のグラデーションの図形の2色の見本。単色と混ざる・グラデーションがそろわないときは混在の表示 | 関係しない |
| 塗りの設定の小パネル | `StylePanelRules`の`fillSettings`→`palette/FillSettingsPanel.js`（新規） | 表示だけ | 種類のボタンの押し込み・押せない、2つの色の欄の色・混在・押せない | 端・角の欄は線の設定の小パネル。塗りの設定は別の部品 |

### データでの持ち方（要件6。`DocumentSerializer`・`SpriteSerializer`のJSDocに書く。正本の形は`shapes/FillGradient.js`）
*   **キー**：図形の公開プロパティ・図形データ・描画要素とも`fillGradient`。値は次の形のオブジェクト（キー順もこの順で書く）：
    ```
    fillGradient: {
      type: 'linear' | 'radial',
      stops: [ { offset: 0, color: '#ff0000' }, { offset: 1, color: '#ff000000' } ],
      origin: { x, y },   // グラデーションの空間の (0, 0) が写る絵の上の点
      unitX:  { x, y },   // (1, 0) が写る点
      unitY:  { x, y }    // (0, 1) が写る点
    }
    ```
*   **グラデーションの空間**：点`(u, v)`は絵の上の`origin + u·(unitX − origin) + v·(unitY − origin)`へ写る（アフィン写像）。線形は`u`で色が決まる（`u = 0`が始まりの色、`u = 1`が終わりの色。外は端の色のまま）。円形は`√(u² + v²)`で色が決まる（中心0が始まりの色、1が終わりの色。外は終わりの色）。3つの点に形と同じアフィン変換を当てると、グラデーションも形と同じ変換を受けたものになる（縦横の比を変えた拡大縮小・回転・反転を含む）。
*   **色の並び**：`stops`は「位置と色」の並び（後から3色以上に増やせる形）。今は要素がちょうど2つで、`stops[0].offset === 0`・`stops[1].offset === 1`のものだけ受理する（3つ以上・位置の違うものは受理しない。UIが2色しか扱えないため。増やすときは`isFillGradient`と写しを直す）。`color`は文字列（中身は`fillColor`と同じく検証しない）。
*   **受理の判定**（`isFillGradient`）：プレーンなオブジェクトで、`type`が`'linear'`・`'radial'`、`stops`が上の形、`origin`・`unitX`・`unitY`がプレーンなオブジェクトで`x`・`y`が有限の数値。余分なキーは見ない。2つの軸が平行・長さ0（潰れた向き・範囲）も受理する（変形で生まれ得るため。描くときに単色にする。下の「描き方」）。
*   **`fillColor`との関係**：塗りの有無は今までどおり`fillColor`（文字列＝塗りあり・`null`＝塗りなし）だけで表す。`fillGradient`が`null`でなければ、塗りありのときグラデーションで塗る（`fillColor`の色は描かない）。塗りOFFの間も`fillGradient`を保つ（作業データにも書く）。グラデーションから単色に戻すときは始まりの色を`fillColor`へ入れる。グラデーションの間の`fillColor`の色はグラデーションの色と結び付けない（そろえる決まりは持たない。古い読み手はこの色の単色で描く）。
*   **作業データ（図形の要素）**：`{ type, id, points, …, strokeColor, strokeWidth, (strokePosition), (strokeCap), (strokeJoin), fillColor, (fillGradient), name, visible, locked }`。`fillGradient`は値が`null`でないときだけ書く（塗りなし・塗れない形でも値があれば書く）。読むときはキーなし・`null`を単色とし、受理しない形はその図形をエラー（読み飛ばし）にする。
*   **描画要素**：共通のキーの並びを`kind, …, strokeColor, strokeWidth, (strokePosition), (strokeCap), (strokeJoin), fillColor, (fillGradient)`にする（`fillGradient`は`fillColor`の直後で最後）。書くのは要素の`fillColor`が文字列（塗る要素）で、図形の`fillGradient`が`null`でないときだけ。`compoundPath`は複合パスのスタイル（一番下の図形の値）で同じ規則（`fillColor`が文字列なら塗れない形でも書く）。読む側（書き出したJSの`draw`・`DrawElementReader`）は受理しない形・キーなしを`fillColor`の単色として扱う（`SpriteSerializer.readElementFillGradient`。書き出したJSの`draw`は同じ判定を文字列で持つ）。
*   **版**：作業データ6のまま（`MIGRATIONS`は変えない。版5以前の作業データ・Phase 15-03の時点の版6のデータにはキーが無く単色で開く）、書き出し形式6のまま（`checkFormat`は今のまま1〜6）。

### 描き方（要件3・5。3か所でそろえる）
図形1つ（`shapes/FillGradient.js`の新しい`fillCurrentPath(ctx, fillColor, fillGradient)`。図形の`draw`の塗りの分岐で呼ぶ。呼ぶ前提：パスの組み立てが済み、`fillColor`が文字列）：
*   単色（`fillGradient`が`null`）：`fillStyle = fillColor` → `fill()`（今と同じ命令。今までのテストの記録は変わらない）。
*   潰れた向き・範囲（`a = unitX.x − origin.x`・`b = unitX.y − origin.y`・`c = unitY.x − origin.x`・`d = unitY.y − origin.y`の`a·d − b·c`が0、または有限でない）：`fillStyle = stops[0].color` → `fill()`（始まりの色の単色。Canvasは逆行列の無い変換では塗らないため、見えなくなるのを避ける）。
*   グラデーション：`save()` → `transform(a, b, c, d, origin.x, origin.y)` → 線形は`createLinearGradient(0, 0, 1, 0)`・円形は`createRadialGradient(0, 0, 0, 0, 0, 1)` → `stops`の順に`addColorStop(offset, color)`（1つずつ`try`で囲み、Canvasが読めない色で例外を投げたらその色を飛ばす。`fillStyle`への読めない色の代入が無視されるのと同じ扱い） → `fillStyle =`作ったグラデーション → `fill()` → `restore()`。
*   `transform`は今の変換（ビュー・サムネイルの`setTransform`・ゲーム側の配置）に掛けるので、絵の上の位置が正しく写る。パスは組み立てたときの変換で入っているので形は変わらない。`restore()`で変換・`fillStyle`が元に戻り、続く線（`strokeCurrentPath`）とエディタのほかの描画に残らない（単色・潰れたときは今と同じく`fillStyle`が色のまま残る。今の単色の塗りと同じ）。

複合パス（`CompoundPathRenderer.drawCompoundPath`）：上と同じ並びで、`style.fillColor`・`style.fillGradient`を使い、`fill()`の代わりに`fill('evenodd')`。`core/`は`shapes/`をimportできないので命令は別に書く（`fillCurrentPath`に合わせる側。JSDocに書く）。

書き出したJSの`draw`（`DRAW_SOURCE`）：新しい関数`isFillGradient(value)`（受理の判定の写し）と`fillOutline(ctx, element, evenOdd)`を足し、`drawElement`・`drawCompoundPath`の`ctx.fillStyle = element.fillColor; ctx.fill(…)`の2行を`fillOutline(ctx, element, false)`／`fillOutline(ctx, element, true)`にする。`fillOutline`は、`isFillGradient(element.fillGradient)`が偽なら今の単色の2行、真なら上の並び（`evenOdd`なら`fill('evenodd')`、偽なら`fill()`）。

### 図形のコンストラクタの引数（足し方と呼び出しの一覧）
*   **足し方**：各図形クラスのコンストラクタの最後に、引数を1つだけ足す：`fillGradient = null`（`Rect`は第10引数、`Ellipse`は第11引数、`Path`は第10引数、`Line`・`Curve`は第9引数）。コンストラクタは`resolveFillGradient(fillGradient)`（受理できれば新しい写し、それ以外は`null`）を`this.fillGradient`へ入れる。
*   **理由**：グラデーションは1つの値（オブジェクト）なので、端・角のように片方だけを渡し忘れることが無い。端・角の引数（`strokeCapJoin`）へ含めると、Phase 15-03の`strokeCapJoinEntry`の全呼び出し・名前・JSDocを直すことになり範囲が広がる。
*   **呼び出し側の約束**：作り直しの呼び出しはすべて、最後の引数に元の図形・図形データ・輪郭の元の`fillGradient`を渡す（変形は`transformFillGradient(this.fillGradient, transform)`）。`FillGradient.js`の先頭のJSDocに書く。`grep "new \(Path\|Rect\|Ellipse\|Line\|Curve\)(" js/shapes/`の全件が対象（`ShapeFactory.create`だけは渡さない＝`null`）。
*   **呼び出しの一覧**（漏れると単色に戻る。各タスクの受け継ぎのテストで1件ずつ確かめる）：

| 箇所 | 今の呼び出しの最後 | 足すもの | タスク |
|---|---|---|---|
| `Rect.fromJSON`・`Rect.createTransformed` | `…, strokeCapJoinEntry(style))`／`strokeCapJoinEntry(this))` | 第10引数`style.fillGradient`／`transformFillGradient(this.fillGradient, transform)` | 2 |
| `Ellipse.fromJSON`・`Ellipse.createTransformed` | 同上 | 第11引数（同上） | 3 |
| `Path.fromJSON`・`Path.createTransformed` | 同上 | 第10引数（同上） | 4 |
| `Line.fromJSON`・`Line.createTransformed` | 同上 | 第9引数（同上） | 5 |
| `Curve.fromJSON`・`Curve.createTransformed` | 同上 | 第9引数（同上） | 5 |
| `PathJoinRules.chainSourceOf`（`'curve'`）・`arcChainSourceOf` | `...strokeCapJoinEntry(data)` | `...fillGradientEntry(data)`（`'path'`は`data`そのもので写る） | 6 |
| `PathJoinRules.buildClosedPath` | `…, undefined, strokeCapJoinEntry(data))` | 第10引数`data.fillGradient` | 6 |
| `PathJoinRules.assembleOpenPath` | `…, undefined, strokeCapJoinEntry(dataA))` | 第10引数`dataA.fillGradient` | 6 |
| `PathJoinRules.buildLineOrPath` | `new Line(…, strokeCapJoinEntry(data))`／`new Path(…, undefined, undefined, strokeCapJoinEntry(data))` | `Line`は第9引数・`Path`は第10引数に`data.fillGradient` | 6 |
| `PathJoinRules.buildDrawnDraft` | `new Path(…, undefined, undefined, strokeCapJoinEntry(data))` | 第10引数`data.fillGradient` | 6 |
| `PathVertexRules.outlineSourceOf`の`'line'`・`'rect'` | `...strokeCapJoinEntry(data)` | `...fillGradientEntry(data)` | 7 |
| `PathVertexRules.planVertexInsertion` | `new Path(…, source.strokePosition, strokeCapJoinEntry(source))` | 第10引数`source.fillGradient` | 7 |
| `PathVertexRules.buildRemovedPath`（`build`） | `new Path(…, strokeCapJoinEntry(source))` | 第10引数`source.fillGradient` | 7 |
| `PathVertexRules.buildRemovedCurve` | `new Line(…, strokeCapJoinEntry(data))` | 第9引数`data.fillGradient` | 7 |
| `PathSplitRules.pieceToPath` | `new Path(…, strokeCapJoinEntry(source))` | 第10引数`source.fillGradient` | 8 |
| `PathCornerRules.planCornerToggle` | `new Path(…, strokeCapJoinEntry(data))` | 第10引数`data.fillGradient` | 9 |
| `PathSegmentKindRules.buildCurvedPath`（`make`）・`buildStraightenedPath` | `new Path(…, data.strokePosition, strokeCapJoinEntry(data))` | 第10引数`data.fillGradient` | 9 |
| `PathSegmentKindRules.buildLineFromCurve` | `new Line(…, strokeCapJoinEntry(data))` | 第9引数`data.fillGradient` | 9 |
| `ShapeFactory.create`（5種類） | 変えない | なし（`null`。`startDraft`も`null`を当てる） | — |

### グラデーションの決まりの置き場（正本と写し。自己監査の項目）
*   **正本**：
    *   `shapes/FillGradient.js`（新規）：種類の一覧（非公開の`FILL_GRADIENT_TYPES`。ソースに使い手が無いので`export`しない）・色の並びの決まり・座標の持ち方（3つの点）・受理の判定（`isFillGradient`）・写し方（`resolveFillGradient`・`fillGradientEntry`・`fillGradientElementEntry`）・変形の当て方（`transformFillGradient`。点の式は`ShapeGeometry.applyAffineTransformToPoint`を使い、式を持たない。`translateFillGradient`は平行移動の変換を`transformFillGradient`へ渡すだけ）・描き方（`fillCurrentPath`）。グラデーションを変形に合わせて動かす計算はここだけ。
    *   `edit/FillGradientRules.js`（新規）：初めの向き・範囲の求め方（非公開の`createInitialFillGradient`。`planFillTypeChange`・`placeSampledFillGradient`だけが使う。使うのは`edit/`だけで、`shapes/`は求めない）と、切り替え・色の差し替え・スポイトの置き直しで値を作る規則。図形のプロパティ名（`fillColor`・`fillGradient`）を知らない（今の色・今のグラデーションを別々の引数で受け、規則の側の名前で返す。図形のキーへの詰め替えは`ShapeStyleEditor`）。
*   **写し**（どれも`shapes/FillGradient.js`に合わせる側。JSDocに「`shapes/FillGradient.js`に合わせる」と書く）：
    *   `io/SpriteSerializer.js`の`readElementFillGradient`（描画要素の受理の判定と写し。`DrawElementReader`・`buildCompoundPathElement`が使う。`io/`は`shapes/`をimportできない）。
    *   `io/CodeExporter.js`の`DRAW_SOURCE`の`isFillGradient`・`fillOutline`（書き出したJSは何もimportできない）。
    *   `core/CompoundPathRenderer.js`の`drawCompoundPath`の塗りの命令（`core/`は`shapes/`をimportできない。値は一番下の図形が受理した値なので判定は写さず、潰れたときの単色と命令だけを写す）。
    *   `edit/FillGradientRules.js`の種類の一覧（`'linear'`・`'radial'`。UIの`'solid'`を加えた非公開の`FILL_TYPES`。受理は`isFillType`）と値の組み立て（作る値が`isFillGradient`を通る形であること）、色の読み出し（`stops`の最初・最後）。
*   **一致の確かめ**：`test/shapes/FillGradient.agreement.test.js`（タスク24で新規。公開の口だけから書く）で、①受理する形・しない形の表を`isFillGradient`・`readElementFillGradient`・書き出したJSの`draw`（グラデーションを作るか単色か）が同じに判定すること、②種類の候補の表の各値（`'solid'`を除く）について`isFillType`と`isFillGradient`（正しい値の`type`をその値に替えたもの）が同じに判定し、`isFillType('solid')`が真であること、③`edit/FillGradientRules.js`が作る値（`planFillTypeChange`の`gradient`・`replaceGradientStopColor`・`placeSampledFillGradient`の結果）をすべて`isFillGradient`が受理すること、を確かめる。描き方の一致（潰れたときの単色・読めない色を飛ばす分岐を含む）は`test/io/CodeExporter.gradient.test.js`（タスク15）で確かめる。

### 初めの向き・範囲（要件2。正本は`edit/FillGradientRules.js`の非公開の`createInitialFillGradient`）
外枠`bounds = {minX, minY, maxX, maxY}`（その図形の線を含まない外枠。複合パスは中の図形すべての外枠）から、`w = maxX − minX`・`h = maxY − minY`・`cx = (minX + maxX) / 2`・`cy = (minY + maxY) / 2`として：
*   **線形**：`span = w > 0 ? w : 1`、`origin = (minX, cy)`、`unitX = (minX + span, cy)`、`unitY = (minX, cy + span)`（左端の縦の真ん中から右端の縦の真ん中へ。`unitY`は直角で同じ長さ）。
*   **円形**：`r = √(w² + h²) / 2`（外枠の対角線の半分。角でちょうど終わりの色）、`r`が0なら1、`origin = (cx, cy)`、`unitX = (cx + r, cy)`、`unitY = (cx, cy + r)`（真円）。
*   **幅・高さが0の図形**：線を含まない外枠の幅か高さが0の塗れる図形は面積が0で塗りが見えない（縦横に沿った外枠の幅が0なら全部の点が縦の1本の上にある）。そのため値を潰さないことだけを決める：線形の幅0は長さ1、円形の半径0は1にする（向き・範囲が潰れたグラデーションを作らない）。頂点を動かして形が広がっても、グラデーションはこの値のまま残る（5章）。
*   外枠は`ShapeStyleEditor`へ注入する`measureGeometryBounds(shapes)`（実体は`ShapeExtentReader.getShapesGeometryBounds`→`SpriteSerializer.computeShapesGeometryBounds`）で求める。回した図形でも縦横に沿った外枠になる。

### 切り替えの規則（要件2。`FillGradientRules.planFillTypeChange`）
`planFillTypeChange(currentColor, currentGradient, nextType, bounds, fallbackColor)`：今の色（図形の塗りの色。`null`＝塗りなし）・今のグラデーション（`null`＝単色）・次の種類（`'solid'`・`'linear'`・`'radial'`）・外枠・控えの色（オプションバーの塗りの色の欄に出ている色`view.fill.color`。必ず正規の形）を別々の引数で受け（図形のプロパティ名に依らない）、当てる値`{gradient, color?}`か`null`（変えない）を返す。`gradient`は新しいグラデーションの値か`null`（単色）で必ず持ち、`color`は塗りの色を変えるときだけ持つ。図形のキーへの詰め替え（`gradient`→`fillGradient`、`color`→`fillColor`）は`ShapeStyleEditor.setFillType`が行う：
*   今の種類（`currentGradient`が`null`なら`'solid'`、それ以外は`currentGradient.type`）と次の種類が同じ → `null`（塗りOFFでも変えない）。
*   単色 → 線形・円形：始まりの色＝`normalizeHexColor(currentColor)`（読めない・`null`なら控えの色）、終わりの色＝`toTransparentHexColor(始まりの色)`（同じ色のアルファ0）。`{gradient: createInitialFillGradient(次, 始まり, 終わり, 外枠)}`。
*   線形 ↔ 円形：2色はそのまま（`stops`の最初・最後の色）、`{gradient: createInitialFillGradient(次, 始まり, 終わり, 外枠)}`（向き・範囲は置き直す）。
*   線形・円形 → 単色：`{gradient: null, color: 始まりの色}`（単色→グラデーション→単色で色がずれない）。
*   種類を変えるときは塗りをONにする：上の結果に`color`が無く、`currentColor`が`null`なら、`color: 始まりの色`を足す（塗りOFFの図形で種類を選んでも見えない、を避ける。計画で決めたこと。5章）。

### オプションバーの表示（要件1。`StylePanelRules.buildStylePanelView`）
`StylePanelView`に`fillSettings`（新規。typedef`FillSettingsView`）を足す。`fill`の形は変えない（グラデーションの図形があるときだけ`fill.colorNote`の値を下のとおりにする）。
*   `fillSettings.type`＝`{value: 'solid'|'linear'|'radial'|null, disabled: {solid: boolean, linear: boolean, radial: boolean}}`：
    *   選んでいない（`selectedShapes`が空）→`{value: 'solid', disabled: {solid: false, linear: true, radial: true}}`。
    *   選んでいて塗りの反映先（`fillShapes`）が0個 →`{value: null, disabled: すべてtrue}`。
    *   それ以外 → 塗りの反映先の種類（`readFillType`）がそろっていればその値、そろっていなければ`null`。`disabled`はすべて`false`。
*   `fillSettings.startColor`・`endColor`＝`{color, colorNote, disabled}`（今の色の欄の表示と同じ意味）：塗りの反映先のうちグラデーションの図形（`selectFillGradientShapes`）が0個（選んでいないときを含む）→`{color: fill.color, colorNote: '', disabled: true}`。あれば、色は一番手前（配列の最後）のグラデーションの図形の色の`toColorInputValue`（読めなければ`fill.color`）、`colorNote`は色の文字列の種類が2つ以上なら`'mixed'`・1つで読めなければ`'unsupported'`・それ以外`''`、`disabled: false`。
*   `fillSettings.swatchGradient`＝オプションバーの塗りの色の欄の見本：グラデーションの図形が無ければ`null`（今の単色の見本）、あれば一番手前のグラデーションの図形の`{type, startColor, endColor}`（色は上の読み方）。
*   `fillSettings.opensPanel`＝オプションバーの塗りの色の欄を押したとき塗りの設定の小パネルを開くか：グラデーションの図形が1つ以上あれば`true`（それ以外は`false`＝今のとおりカラーピッカー）。
*   **混ざったときの見本**（計画で決めたこと）：グラデーションの図形が1つ以上あるとき、`fill.colorNote`は、塗りの反映先がすべてグラデーションの図形で、種類・始まりの色・終わりの色がすべて同じなら`''`、それ以外（単色の図形が混ざる・グラデーションがそろわない）は`'mixed'`（見本は一番手前のグラデーションの図形の2色の上に今の混在の覆いと斜線）。塗りの有無はON/OFFのボタンが表す（今のまま）。

### 編集の操作（要件1・2・4。`ShapeStyleEditor`）
*   **新しい依存**：コンストラクタの`deps.measureGeometryBounds`（`(shapes: object[]) => {minX, minY, maxX, maxY}|null`。図形の線を含まない外枠）。グラデーションを置くとき（`setFillType`・`applyStyle`の`fillGradient`がオブジェクトのとき）だけ呼ぶ。`main.js`が`(shapes) => shapeExtentReader.getShapesGeometryBounds(shapes)`を渡す。図形ごとの外枠の対象は、複合パスの一番下の図形なら複合パスの中の図形すべて（`mapCompoundsByShape(model.getCompoundPaths())`で引く）、それ以外はその図形1つ。
*   **`setFillType(type)`**：冒頭で`#finishColorEdit()`。`isFillType`が偽なら`false`。選んでいない（反映先が0）なら`false`（直前に使った値は単色だけなので何もしない）。塗りの反映先（`fillShapes`）が0なら`false`。控えの色＝`getPanelView().fill.color`。図形ごとに`planFillTypeChange(shape.fillColor, shape.fillGradient, type, this.#fillExtentBounds(shape), 控えの色)`を求め、`null`でない結果を図形のキーへ詰め替えて（`gradient`→`fillGradient`、`color`を持つときだけ→`fillColor`）、1件の`#recordEdit`で`updateShapeStyles`する（前後が同じなら`HistoryManager`が記録しない）。直前に使った値は変えない。`true`を返す。
*   **カラーピッカーの開いた記録**：`COLOR_ITEMS`に`gradientStart`・`gradientEnd`を足し、表の各項目を関数で持つ形にする（項目による分岐は表引きのまま）：`original(shape)`（戻すための元の値。線は`strokeColor`、塗りは`fillColor`、グラデーションは`fillGradient`のオブジェクト）、`readColor(original)`（色の欄の色。グラデーションは`readGradientStartColor`・`readGradientEndColor`）、`styleOf(original, color)`（映す・確定の部分のスタイル。グラデーションは`{fillGradient: replaceGradientStopColor(original, 'start'|'end', color)}`。元の値から作るので重ねて映しても崩れない）、`restoreStyleOf(original)`、`selectTargets(targets)`（グラデーションは`selectFillGradientShapes(targets.fillShapes)`）、`viewOf(view)`（`view.stroke`／`view.fill`／`view.fillSettings.startColor`／`endColor`）、`newShapeStyle`（線・塗りは`{colorKey, enabledKey}`、グラデーションは`null`＝直前に使った値を変えない）、`rememberKey`（`'stroke'`・`'fill'`・`null`＝覚えている色を持たない）、`shapeKey`（`applyStyle`が読む色のキー。線・塗りだけ、グラデーションは`null`）、`requiresTargets`（グラデーションは`true`＝反映先が0なら開けない。選んでいないときも開けない）。開く→映す→［OK］で1件／［キャンセル］で戻す・混在のときの［OK］の揃え方・入れ替わりの扱いは今のまま。
*   **`applyStyle(style)`**：`style`が`fillGradient`のキーを持つとき（`Object.hasOwn`）、塗りの反映先（`fillShapes`）へ：`null`なら`fillGradient: null`、オブジェクトなら図形ごとに`placeSampledFillGradient(style.fillGradient, 外枠)`（手本の種類と2色を初めの向き・範囲で置く。位置は写さない）。オブジェクトで`style.fillColor`が文字列なら、図形の`fillColor`と直前に使った値の`fillColor`を始まりの色（`readGradientStartColor`）にする（要件4。手本の塗りOFFなら今のとおり塗りなし）。受理の判定（何も当てる項目が無ければ`false`）に`fillGradient`を加える。ほかの項目は今のまま、1件の編集操作・`updateNewShapeStyle`の1回にまとめる。
*   **`D`**：`RESET_COLORS_STYLE`を`{ strokeColor: '#000000', fillColor: '#ffffff', fillGradient: null }`にする（`applyStyle`で単色の白になる）。
*   **塗りのON/OFF**：変えない（`fillColor`だけを変えるので`fillGradient`は保たれる）。
*   **スポイト**：`sampleStyleFromShape`は塗れる形のとき`fillColor`と一緒に`fillGradient`（`null`かオブジェクト）を入れる。`StyleEyedropper`はコードを変えない（複合パスは`{ ...compound.style }`で`fillGradient`も入る）。

### 要件1: 選び方（塗りの設定の小パネル）
*   **部品**：新規`palette/FillSettingsPanel.js`（importなし）。`StrokeSettingsPanel`と同じ形の開閉（ボタン・小パネル・覆い・`Esc`・外の押下）を持ち、中身は塗りの種類の3つのボタン（`button[data-fill-type]`）と2つの色の欄（今の色の欄と同じHTML・CSSの`option-color-frame`・`option-color-button`・`option-color-checker color-checker`・`option-color-swatch`）。`StrokeSettingsPanel`は変えない（中身・知らせの形が違うので共通にしない）。
*   **`Esc`の扱い**：カラーピッカーの小窓（`<dialog>`の`showModal()`）が開いている間の`Esc`は小パネルを閉じない（`keydown`の`target`が`<dialog>`の中、または`event.defaultPrevented`なら何もしない）。カラーピッカーの部品も`document`のcaptureで`Esc`を受けるため、同じ`document`の購読どうしでは`stopPropagation()`が効かず、見ないと1回の`Esc`で両方が閉じる。カラーピッカーはモーダルなので、開いている間の押下は覆いへ届かない。**カラーピッカーを閉じた後も小パネルは開いたまま**。
*   **2つの小パネルは同時に開かない**：開いている小パネルの覆いが画面全体を覆うので、もう一方のボタンを押すと覆いの押下として閉じるだけ（今の線の設定の小パネルと同じ）。塗りの色の欄から開くとき（`opensPanel`）は、`main.js`が先に`strokeSettingsPanel.close()`を呼ぶ。
*   **オプションバーの塗りの色の欄**（`OptionBarStyleGroup`）：最後に表示した内容の`fillSettings.opensPanel`が`true`なら、押したとき新しいコールバック`onFillSettingsOpen()`を、そうでなければ今のとおり`onColorOpen('fill', 押した要素)`を呼ぶ（判定は規則の結果を当てるだけ）。見本は`fillSettings.swatchGradient`があれば`backgroundColor`を`transparent`・`backgroundImage`を線形は`linear-gradient(to right, 始まり, 終わり)`・円形は`radial-gradient(circle, 始まり, 終わり)`、無ければ今のとおり`backgroundColor`だけ（`backgroundImage`は空）。
*   **HTML**（`index.html`）：塗りの色の欄（`#option-fill-color-frame`）の直後に`<span class="fill-settings">`（「塗りの設定」のボタン`#option-fill-settings`・小パネル`#fill-settings-panel`）、覆い`#fill-settings-backdrop`を`#stroke-settings-backdrop`の隣に足す。種類のボタンは`title`＝「単色」「線形のグラデーション」「円形のグラデーション」、仮のアイコン`■`・`線`・`円`。色の欄は`title`＝「始まりの色」「終わりの色」（混在・表示できない色の`title`は部品が付ける）。CSSは線の設定の小パネルの規則に`.fill-settings…`のセレクタを並べて共有し、`.toolbar.is-fill-settings-open`を足す（色の値・寸法の値は足さない）。
*   1280px幅でオプションバーが1行に収まること・小パネルが画面に収まることは、テストプレイで確かめる（ボタンが1つ増える。5章）。

### 要件2〜6
*   要件2：上の「初めの向き・範囲」「切り替えの規則」。
*   要件3：上の「道筋の表」「描き方」「コンストラクタの引数」。作り直しの決まりを`FillGradient.js`の先頭のJSDocに書き、各規則の関数のJSDocにもその関数での扱いを1行書く。
*   要件4：上の「編集の操作」。
*   要件5：上の「描き方」。サムネイル（`createTransformed`の写しの`draw`）・PNG出力（書き出したJSの`draw`）・開き直し（`source`があれば`toJSON`の往復、無ければ`DrawElementReader`）は同じに見える。`hitTestFill`は変えない。線は変えない。
*   要件6：上の「データでの持ち方」。

### 要件7: 今までどおり
*   単色の塗りの命令（`fillStyle`→`fill`）・線の命令・ON/OFF・線と塗りの色の欄（グラデーションの図形が無いとき）・太さの欄・線の設定の小パネル・スポイト（単色の手本）・`D`・取り消しとやり直し・まとまりの出す・隠すの経路は変えない。`COLOR_ITEMS`の形を変えても線・塗りの記録の振る舞いは変えない（今の`test/edit/ShapeStyleEditor.test.js`が全件合格すること）。

### 要件8: 自動テスト
*   各タスクの4章に書く。DOMの部品・配線（`FillSettingsPanel`・`OptionBarStyleGroup`・`main.js`・`index.html`）と見た目にはテストを置かない。

### タスクの分け方（各タスクの終わりで`node --test`が全件合格し、画面が起動時にエラーにならない）
*   タスク1：グラデーションの共通の関数（新規ファイル。どこからも使わない）。
*   タスク2〜5：図形クラスが値を持ち、データへ出し入れし、変形・平行移動で動かす（`draw`はまだ変えない）。クラスごと。`ShapeDataValidation`がタスク2で戻り値に`fillGradient`を足しても、まだ直していないクラスは読まないだけ。描画要素に`fillGradient`が入っても、書き出したJSの`draw`は未知のキーとして無視する（今のテストにグラデーションの図形は無いので一致テストは落ちない）。アプリの中でグラデーションの図形はまだ生まれない（データを手で書いたときだけ）。
*   タスク6〜9：図形を作り直す規則（タスク2〜5の後）。順はimportで決める（Phase 15-03と同じ）：6`PathJoinRules`→7`PathVertexRules`（`chainSourceOf`を使う）→8`PathSplitRules`（`outlineSourceOf`を使う）→9`PathCornerRules`・`PathSegmentKindRules`。
*   タスク10：作業データのJSDocと往復のテスト。
*   タスク11〜13：複合パスのスタイル→描画要素（`compoundPath`と読み方）→描画要素からの組み立て。
*   タスク14：描き方の共通の関数`fillCurrentPath`とその単体テスト（`FillGradient.js`への追加。どこからも使わない。タスク1と同じ形）。
*   タスク15：描き方を3か所で同時にそろえる（図形5つの`draw`の塗りの1行の置き換え・`drawCompoundPath`・`DRAW_SOURCE`・一致テスト。片方だけ変えると一致テストの意味が崩れるため。タスク11・12・14の後）。
*   タスク16〜18：`edit/`の下ごしらえ（色の規則→グラデーションの規則→外枠の照会）。
*   タスク19：`VectorModel`（`fillGradient`を書き換えられるように・新しく描く図形は単色）。
*   タスク20：`StylePanelRules`（表示内容・スポイトの取り込み・`D`の値）。`getPanelView`に`fillSettings`が加わっても、画面の部品はまだ読まない。`RESET_COLORS_STYLE`・`sampleStyleFromShape`に`fillGradient`が加わっても、`applyStyle`はタスク22までそのキーを読まず無視するので、`D`・スポイトは今のまま働く。
*   タスク21〜23：`ShapeStyleEditor`を3段に分ける。どの段の終わりでも`node --test`が全件合格し、画面が開ける（増えた口は画面からまだ呼ばれない）。
    *   タスク21：`measureGeometryBounds`の依存・`#fillExtentBounds`・`setFillType`と、`main.js`の依存の注入（外枠を求める最初の使い手と同じタスクで注入する）。
    *   タスク22：`applyStyle`の`fillGradient`（`D`・スポイト）と`StyleEyedropper`のJSDoc・テスト（タスク21の`#fillExtentBounds`と注入を使う）。
    *   タスク23：`COLOR_ITEMS`の作り替えとグラデーションの色の開いた記録（線・塗りの記録の振る舞いは今のテストで確かめる）。
*   タスク24：決まりの一致テスト（写しがそろった後：タスク12・15・17）。
*   タスク25：小パネルの部品（新規ファイル。どこからも使わない）。
*   タスク26：画面（`index.html`・`OptionBarStyleGroup`・`main.js`の配線を同時に。片方だけだと欄があって配線が無い・配線があって欄が無い状態になるため）。
*   タスク27：開発資料の反映。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/shapes/` - グラデーションの共通の関数（`FillGradient`。新規）、図形クラス5つ、`ShapeDataValidation`、図形を作り直す規則（`PathJoinRules`・`PathVertexRules`・`PathSplitRules`・`PathCornerRules`・`PathSegmentKindRules`）
    *   `./js/core/` - `VectorModel`（スタイルのキー・新しく描く図形）、`CompoundPathRules`（複合パスのスタイル）、`CompoundPathRenderer`（複合パスの塗り）、`ShapeFactory`（追加手順のコメント）
    *   `./js/io/` - `DocumentSerializer`（JSDoc）、`SpriteSerializer`（描画要素の読み方・`compoundPath`）、`CodeExporter`（`DRAW_SOURCE`）、`DrawElementReader`
    *   `./js/edit/` - `ColorRules`（同じ色のアルファ0）、`FillGradientRules`（新規）、`ShapeExtentReader`（外枠の照会）、`StylePanelRules`・`ShapeStyleEditor`・`StyleEyedropper`（JSDoc）
    *   `./js/palette/` - `FillSettingsPanel`（新規）、`OptionBarStyleGroup`
    *   `./js/main.js`・`./index.html`
    *   `./test/shapes/`・`./test/core/`・`./test/io/`・`./test/edit/`
*   **関連する論理クラス**: `FillGradient`（新規。関数群）、`Rect`・`Ellipse`・`Path`・`Line`・`Curve`、`ShapeDataValidation`（関数群）、`PathJoinRules`・`PathVertexRules`・`PathSplitRules`・`PathCornerRules`・`PathSegmentKindRules`（関数群）、`VectorModel`、`CompoundPathRules`（関数群）、`CompoundPathRenderer`（関数）、`ShapeFactory`、`DocumentSerializer`・`SpriteSerializer`・`CodeExporter`・`DrawElementReader`、`ColorRules`（関数群）、`FillGradientRules`（新規。関数群）、`ShapeExtentReader`、`StylePanelRules`（関数群）・`ShapeStyleEditor`・`StyleEyedropper`、`FillSettingsPanel`（新規）・`OptionBarStyleGroup`、`ColorPickerWiring`（`open`を使うだけ。変えない）、`HistoryManager`（`beginEdit`・`commitEdit`を注入で使うだけ）

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `shapes/`：図形種別ごとのデータ保持・描画・当たり判定・図形データとの相互変換。図形クラス（種別ごとに1ファイル）／図形クラスなどが使う共通の関数（`ShapeGeometry`・`ShapeDataValidation`・`StrokePosition`・`StrokeCapJoin`。本計画で`FillGradient`が加わる）／図形をまたぐ規則（`shapes/`の外から使う）の3種類。図形クラスが扱う座標はすべてワールド座標。基底クラスは無く、共通部分は関数の切り出しで共有する。import表`js/shapes/ -> js/shapes/`。規則のファイルが図形クラス・ほかの規則のファイルを import する。
    *   `core/`：横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・小さな部品。import表`js/core/ -> js/core/`、`js/core/ -> js/shapes/`は`ShapeFactory`（と`RotationRules`→`ShapeGeometry`）だけ。
    *   `io/`：作業データ形式の変換・スプライトの組み立て・書き出したJSのPNG用の描き出し・ファイルの判別と読み書き。import表`js/io/ -> js/io/ js/core/`。
    *   `edit/`：io/・core/ の機能を組み合わせて図形一式を扱う手順。DOM・図形種別の分岐・図形固有のプロパティ名（例外は`StylePanelRules`・`ShapeStyleEditor`。共通プロパティのスタイル6つ（線の色・太さ・線の位置・線の端・線の角・塗りの色）を読む。本計画で塗りのグラデーションを加えて7つになる。例外は2つのまま増やさない：`FillGradientRules`は図形のプロパティ名を知らず、今の色・今のグラデーションを別々の引数で受けて規則の側の名前で返し、図形のキーへの詰め替えは`ShapeStyleEditor`が行う）・図形のid形式・操作モードを知らない。状態を持つ依存は注入。import表`js/edit/ -> js/edit/`、`js/edit/ -> js/io/`は列挙のファイルだけ（`ShapeExtentReader`を含み、`ShapeStyleEditor`・`StylePanelRules`・`FillGradientRules`は含まない）、`js/edit/ -> js/core/`は列挙のファイルだけ（`ShapeStyleEditor`・`StyleEyedropper`を含む）。`edit/`内のimportは手順がその規則をimportする形と`StylePanelRules`→`ColorRules`の形だけ（本計画で`FillGradientRules`→`ColorRules`・`StylePanelRules`→`FillGradientRules`の形が加わる）。
    *   `palette/`：自己完結するUI部品（DOM操作専任）。受け取るのは注入された値とコールバックのみ。import表`js/palette/ -> なし`。
    *   `wiring/`：DOMの取得・購読の登録・同期の配線（本計画は変えない。`ColorPickerWiring`は線・塗り・グラデーションを知らないまま）。
    *   `main.js`：`js/edit/ js/io/ js/core/ js/palette/ js/wiring/`をimportしてよい。
    *   **import表は変えない**：本計画の新しいimportは`shapes/`内（図形クラス・`ShapeDataValidation`・図形を作り直す規則→`FillGradient`、`FillGradient`→`ShapeGeometry`）、`edit/`内（`FillGradientRules`→`ColorRules`、`StylePanelRules`・`ShapeStyleEditor`→`FillGradientRules`）、`edit/ → core/`（`ShapeStyleEditor`が`CompoundPathRules`の`mapCompoundsByShape`を足す。出元は列挙済み）、`main.js → palette/`（`FillSettingsPanel`）だけで、すべて表に収まる。
*   **責務の持ち主（同 2章）**：
    *   作業データの形式とその版 → `js/io/DocumentSerializer.js`だけ。スプライトデータ形式の識別子とその版 → `js/io/SpriteSerializer.js`だけ。
    *   履歴の積み方 → `js/core/HistoryManager.js`の`beginEdit`・`commitEdit`だけ（`ShapeStyleEditor.#recordEdit`が挟む）。
    *   色の文字列の読み書きと受理（16進の形） → `js/edit/ColorRules.js`だけ（同じ色のアルファ0の文字列を作るのもここ）。
    *   再描画・UI同期のきっかけ → `js/main.js`の`renderCurrentState`と各`sync*`関数（本計画は新しい同期経路を足さない。`syncOptionBarStyleGroup`が小パネルも描く）。
    *   オプションバーのまとまりの出す・隠す → `js/core/OptionBarGroupRules.js`の`resolveOptionBarGroupVisibility`だけ（変えない。塗りの設定の小パネルはまとまりではなく、スタイルのまとまりが隠れるときに閉じるだけ）。
    *   線を含む外枠の求め方 → `js/io/SpriteSerializer.js`の`#computeBounds`だけ（変えない）。
    *   画面の配置の値 → `index.html`の`:root`・`body`、画面の配色 → `index.html`の配色の定義だけ（本計画は値を足さない）。
*   **関連ファイルの先頭の責務定義（今）**：
    *   `shapes/Rect.js`ほか図形クラス：その図形のデータ保持・Canvasへの描画・当たり判定・図形データとの相互変換・描画要素への変換・変形を当てた新しい図形の生成。
    *   `shapes/ShapeDataValidation.js`：図形クラスの`fromJSON`が共通に使う、図形データの共通項目の検証と、キーが無い項目の既定値の解決（線の色・太さ・塗りの色・線の位置・線の端・線の角。本計画で塗りのグラデーションを加える）。
    *   `shapes/StrokeCapJoin.js`：線の端・角の値と受理・既定値の解決、図形データ・描画要素での持ち方、効く図形かの判定（コンストラクタの引数をまとめた1つで受ける前例・受理の一覧の写しの前例。変えない）。
    *   `shapes/ShapeGeometry.js`：幾何の計算・点へのアフィン変換（変形の式の唯一の箇所）。変えない。
    *   `shapes/PathJoinRules.js`・`PathSplitRules.js`・`PathVertexRules.js`・`PathCornerRules.js`・`PathSegmentKindRules.js`：結合・分割・頂点の追加と削除・角・区間の種類の切り替えの規則（状態を持たない関数）。
    *   `core/VectorModel.js`：アイテムの入れ子・選択集合などの単一の真実。新しく描く図形のスタイル（直前に使った値）も保持。図形のスタイルは共通プロパティだけを書く。
    *   `core/CompoundPathRules.js`：複合パスのフォルダの規則。図形は`isInsideOutline`・`isFillable`と共通プロパティのスタイル（本計画で塗りのグラデーションを加える）だけを読む。
    *   `core/CompoundPathRenderer.js`：複合パスのCanvas描画のみ。命令の順は書き出したJSの`compoundPath`と同じ（本計画でグラデーションの塗りを加える）。状態を持たない。
    *   `core/ShapeFactory.js`：図形種別一覧の正本と生成・復元の振り分け（先頭に図形種別の追加手順）。
    *   `core/ThumbnailRenderer.js`：図形1つをサムネイルとして描く（`createTransformed`の写しの`draw`。変えない）。
    *   `io/DocumentSerializer.js`：作業データ形式のシリアライズ・デシリアライズと旧版からのマイグレーション。
    *   `io/SpriteSerializer.js`：スプライトデータ形式の定義と判別（識別子・版）、描画要素・外枠・`source`の組み立て、外枠の照会。
    *   `io/CodeExporter.js`：スプライトJSのテキストの組み立てと取り出し。書き出したJSは`draw(ctx)`で描ける。
    *   `io/DrawElementReader.js`：描画要素1つを図形データへ変換する規則（描画要素→図形データの知識はここだけ）。
    *   `io/SpriteRasterizer.js`：書き出したJSの`draw`でPNG用の`<canvas>`へ描く（変えない）。
    *   `edit/ColorRules.js`：色の文字列の読み書きと受理・色相/彩度/明度との変換・アルファと不透明度の%の換算・カラーピッカーの状態の規則。importなし。線・塗りを知らない。
    *   `edit/ShapeExtentReader.js`：選択中の図形・見えている図形全部・図形1つずつの外枠と、線を含まない外枠の照会のみ（本計画で渡された図形の線を含まない外枠の照会を加える）。
    *   `edit/StylePanelRules.js`：オプションバーのスタイルのまとまりに出す値の算出・入力の受理・スタイルをまとめて当てるときの値の規則と、線の設定の小パネルの選択の欄の値の算出。状態を持たずDOMに触れない。importは`./ColorRules.js`だけ（本計画で塗りの設定の小パネルの値の算出と`./FillGradientRules.js`のimportを加える）。
    *   `edit/ShapeStyleEditor.js`：オプションバーでの変更とまとめて当てる入口（`D`・スポイト）を、選択中で変えられる図形と直前に使った値へ反映する編集操作と、カラーピッカーの開いた記録。直前に使った値を更新するのは本クラスだけ（本計画で塗りの種類の切り替えとグラデーションの色の開いた記録を加える）。
    *   `edit/StyleEyedropper.js`：スポイトの待ち受けと、手本の図形（複合パスなら複合パスのスタイル）からスタイルを取り込んで反映する手順（コードは変えない）。
    *   `palette/OptionBarStyleGroup.js`：オプションバーのスタイルのまとまりの表示と操作の通知（本計画で塗りの色の欄の見本のグラデーションと押下の振り分けを加える）。importなし。
    *   `palette/StrokeSettingsPanel.js`：線の設定の小パネルの開閉と選択の欄（変えない。開閉・覆い・`Esc`の前例）。
    *   `wiring/ColorPickerWiring.js`：カラーピッカーの小窓の配線。色の持ち主を知らない（変えない）。
    *   新規`shapes/FillGradient.js`（予定の責務定義）：塗りのグラデーション（線形・円形）の値の形と受理・写し方、図形データ・描画要素での持ち方、変形に合わせて動かす計算、グラデーションで今のパスを塗る命令を、図形クラスなどが共通に使う状態を持たない関数と定数として提供する。
    *   新規`edit/FillGradientRules.js`（予定の責務定義）：塗りの種類（単色・線形・円形）の受理、グラデーションの値からの種類・色の読み出し、初めの向き・範囲の求め方、種類の切り替え・色の差し替え・スポイトの置き直しで当てる値の規則を、手順を持つ`ShapeStyleEditor`と分けて担う。状態を持たずDOMに触れない。importは`./ColorRules.js`だけ。
    *   新規`palette/FillSettingsPanel.js`（予定の責務定義）：オプションバーの「塗りの設定」のボタン・小パネル・覆いの開閉と、塗りの種類のボタン・グラデーションの2つの色の欄の表示と押下の通知、開いている間の`Esc`を担う。DOM操作専任でimportを持たない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   **1章 層の地図**の`shapes/`の行：「図形クラスなどが使う共通の関数（ShapeGeometry・ShapeDataValidation・StrokePosition・StrokeCapJoin）」を「（ShapeGeometry・ShapeDataValidation・StrokePosition・StrokeCapJoin・FillGradient）」にする。
*   **1章 層の地図**の`edit/`の行：「共通プロパティのスタイル6つ（線の色・太さ・線の位置・線の端・線の角・塗りの色）を読む」を「共通プロパティのスタイル7つ（線の色・太さ・線の位置・線の端・線の角・塗りの色・塗りのグラデーション）を読む」にする。例外の2つ（`StylePanelRules`・`ShapeStyleEditor`）は変えない（`FillGradientRules`は図形のプロパティ名を知らない）。
*   **1章 表で照らせない、判断の要る向き**の`edit/`内のimportの項：「規則の`StylePanelRules`が色の規則`ColorRules`を import する形だけ」を「規則の`StylePanelRules`・`FillGradientRules`が色の規則`ColorRules`を、`StylePanelRules`がグラデーションの規則`FillGradientRules`を import する形だけ」にする。
*   **2章 責務の持ち主**に2行足す：
    *   「グラデーションの値の決まり（種類・色の並び・座標の持ち方・受理）と変形に合わせて動かす計算 → `js/shapes/FillGradient.js`だけ」。
    *   「グラデーションの初めの向き・範囲の求め方 → `js/edit/FillGradientRules.js`だけ」。
*   **3章 無い機能・やらないこと**の「グラデーション。」の行を、今の事実に合わせて「グラデーションの向き・範囲をキャンバスの上で引いて変えること・数値で入れること（種類を選んだときの初めの向き・範囲に置かれ、形と一緒に動くだけ）、3色以上のグラデーション、線のグラデーション。」にする。
*   `import-rules`の表は変えない。
*   （各タスクの実行時に影響が判明した場合は、この欄へ追記する）

## 3. タスクリスト
*   [x] タスク1: グラデーションの共通の関数`shapes/FillGradient.js`とそのテストを作る
    *   **監査** : あり（新しい規則・値の正本・変形の計算の唯一の箇所）
    *   **対象ファイル** :
        *   `./js/shapes/FillGradient.js` :（新規）
        *   `./test/shapes/FillGradient.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、非公開の種類の一覧・`isFillGradient`・`resolveFillGradient`・`fillGradientEntry`・`fillGradientElementEntry`・`transformFillGradient`・`translateFillGradient`を作る。先頭の責務定義（3行以内）とグラデーションの決まり（値の形・空間・持つ図形と塗る条件・変形と頂点の編集での扱い・作り直しでの扱い・データの持ち方の置き場・描き方の置き場・初めの向き・範囲の置き場・写しの置き場）を先頭のJSDocに、各関数・typedefにJSDocを書く。まだどこからも使わない。
        *   テストを書く（4章）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク2: 検証と四角（`Rect`）にグラデーションを持たせる（値・図形データ・描画要素・変形・平行移動）と、図形種別の追加手順のコメント
    *   **監査** : あり（図形データの形の変更・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/shapes/ShapeDataValidation.js` :（更新）
        *   `./js/shapes/Rect.js` :（更新）
        *   `./js/core/ShapeFactory.js` :（更新：先頭の図形種別の追加手順のコメントだけ）
        *   `./test/shapes/FillGradient.shapes.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり。`Rect`のJSDoc（クラス・プロパティ・コンストラクタ・`translate`・`toJSON`・`fromJSON`・`toDrawElement`・`createTransformed`）を直す。`draw`はこのタスクでは変えない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク3: 円・弧（`Ellipse`）にグラデーションを持たせる
    *   **監査** : あり（図形データの形の変更）
    *   **対象ファイル** :
        *   `./js/shapes/Ellipse.js` :（更新）
        *   `./test/shapes/FillGradient.shapes.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり（タスク2の`Rect`と同じ変更を`Ellipse`へ）。`draw`は変えない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク4: パス（`Path`）にグラデーションを持たせる
    *   **監査** : あり（図形データの形の変更）
    *   **対象ファイル** :
        *   `./js/shapes/Path.js` :（更新）
        *   `./test/shapes/FillGradient.shapes.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり（`toDrawElement`の2つの戻り値の両方）。`draw`は変えない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク5: 直線・曲線（`Line`・`Curve`）にグラデーションを持たせる
    *   **監査** : あり（図形データの形の変更）
    *   **対象ファイル** :
        *   `./js/shapes/Line.js` :（更新）
        *   `./js/shapes/Curve.js` :（更新）
        *   `./test/shapes/FillGradient.shapes.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり（塗れない形でも値を保つ）。`draw`は変えない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク6: 結合・閉じる・描き足し・作成途中の線の規則（`PathJoinRules`）でグラデーションを受け継ぐ
    *   **監査** : あり（作り直しの規則の変更）
    *   **対象ファイル** :
        *   `./js/shapes/PathJoinRules.js` :（更新）
        *   `./test/shapes/FillGradient.inheritance.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり。各関数のJSDocに受け継ぎ方を1行書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク7: 頂点の追加と削除の規則（`PathVertexRules`）でグラデーションを受け継ぐ
    *   **監査** : あり（作り直しの規則の変更）
    *   **対象ファイル** :
        *   `./js/shapes/PathVertexRules.js` :（更新）
        *   `./test/shapes/FillGradient.inheritance.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり。各関数のJSDocに受け継ぎ方を1行書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク8: 分割・区間の削除の規則（`PathSplitRules`）でグラデーションを受け継ぐ
    *   **監査** : あり（作り直しの規則の変更）
    *   **対象ファイル** :
        *   `./js/shapes/PathSplitRules.js` :（更新）
        *   `./test/shapes/FillGradient.inheritance.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり。関数のJSDocに受け継ぎ方を1行書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク9: 角と区間の種類の切り替えの規則（`PathCornerRules`・`PathSegmentKindRules`）でグラデーションを受け継ぐ
    *   **監査** : あり（作り直しの規則の変更）
    *   **対象ファイル** :
        *   `./js/shapes/PathCornerRules.js` :（更新）
        *   `./js/shapes/PathSegmentKindRules.js` :（更新）
        *   `./test/shapes/FillGradient.inheritance.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり。各関数のJSDocに受け継ぎ方を1行書く。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク10: 作業データ（版6のまま）のグラデーションの持ち方のJSDocと往復のテスト
    *   **監査** : あり（作業データ形式の中身の追加）
    *   **対象ファイル** :
        *   `./js/io/DocumentSerializer.js` :（更新：JSDocだけ）
        *   `./test/io/DocumentSerializer.fillGradient.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり。`MIGRATIONS`・版の値は変えない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク11: 複合パスのスタイルにグラデーションを足す（`CompoundPathRules`）
    *   **監査** : あり（複合パスのスタイルの形の変更・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/core/CompoundPathRules.js` :（更新）
        *   `./test/core/CompoundPathRules.test.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク12: 書き出しの描画要素のグラデーション（`SpriteSerializer`。版6のまま）
    *   **監査** : あり（書き出し形式の中身の追加・読み方の写し）
    *   **対象ファイル** :
        *   `./js/io/SpriteSerializer.js` :（更新）
        *   `./test/io/SpriteSerializer.fillGradient.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり（`readElementFillGradient`・`buildCompoundPathElement`・`DrawElement`と版のJSDoc）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク13: 描画要素からの組み立てでグラデーションを読む（`DrawElementReader`）と書き出しの往復のテスト
    *   **監査** : あり（読み方の規則の変更）
    *   **対象ファイル** :
        *   `./js/io/DrawElementReader.js` :（更新）
        *   `./test/io/DrawElementReader.fillGradient.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク14: グラデーションで今のパスを塗る関数`fillCurrentPath`を共通の関数に足す（`shapes/FillGradient.js`）
    *   **監査** : あり（描き方の決まりの正本）
    *   **対象ファイル** :
        *   `./js/shapes/FillGradient.js` :（更新：`fillCurrentPath`を足し、先頭のJSDocの描き方の置き場の文を直す）
        *   `./test/shapes/FillGradient.test.js` :（更新：`fillCurrentPath`のケース）
    *   **作業内容** :
        *   4章のとおり。描き方の決まり（グラデーションを作る位置・変換を当てる位置・`save`・`restore`との関係・潰れたとき・読めない色）は`fillCurrentPath`のJSDocを正本にする。まだどこからも使わない（タスク1と同じ形）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク15: グラデーションで描く（図形の`draw`・複合パスの描画・書き出したJSの`draw`を同時にそろえる）
    *   **監査** : あり（描き方の変更・3か所の一致）
    *   **対象ファイル** :
        *   `./js/shapes/Rect.js`・`./js/shapes/Ellipse.js`・`./js/shapes/Path.js`・`./js/shapes/Line.js`・`./js/shapes/Curve.js` :（更新：`draw`の塗りの1行の置き換え・importとJSDocの1行だけ）
        *   `./js/core/CompoundPathRenderer.js` :（更新）
        *   `./js/io/CodeExporter.js` :（更新：`DRAW_SOURCE`とそのJSDoc）
        *   `./js/core/ShapeFactory.js` :（更新：先頭の図形種別の追加手順のコメントだけ）
        *   `./test/core/CompoundPathRenderer.test.js` :（更新：ケースを足す）
        *   `./test/io/CodeExporter.gradient.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり。`drawCompoundPath`・`DRAW_SOURCE`のJSDocには「`fillCurrentPath`とそろえる」と並びを書く。潰れたときの単色の分岐と読めない色を飛ばす分岐も、図形1つと複合パスのそれぞれで一致テストに含める。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク16: 同じ色のアルファ0の色を作る関数を色の規則に足す（`ColorRules`）
    *   **監査** : あり（色の文字列の規則の持ち主への追加）
    *   **対象ファイル** :
        *   `./js/edit/ColorRules.js` :（更新）
        *   `./test/edit/ColorRules.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク17: グラデーションの規則`edit/FillGradientRules.js`（初めの向き・範囲・切り替え・色の差し替え・スポイトの置き直し）とそのテストを作る
    *   **監査** : あり（新しい規則・初めの向き・範囲の正本）
    *   **対象ファイル** :
        *   `./js/edit/FillGradientRules.js` :（新規）
        *   `./test/edit/FillGradientRules.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり。まだどこからも使わない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク18: 渡された図形の線を含まない外枠の照会を足す（`ShapeExtentReader`）
    *   **監査** : あり（公開の照会の追加・ファイルをまたぐ変更の入口）
    *   **対象ファイル** :
        *   `./js/edit/ShapeExtentReader.js` :（更新）
        *   `./test/edit/ShapeExtentReader.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク19: 図形のスタイルにグラデーションを足し、新しく描く図形は単色にする（`VectorModel`）
    *   **監査** : あり（状態の持ち主の変更）
    *   **対象ファイル** :
        *   `./js/core/VectorModel.js` :（更新）
        *   `./test/core/VectorModel.fillGradient.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク20: オプションバーの表示内容・スポイトの取り込み・`D`の値にグラデーションを足す（`StylePanelRules`）
    *   **監査** : あり（表示の判定の規則の追加）
    *   **対象ファイル** :
        *   `./js/edit/StylePanelRules.js` :（更新）
        *   `./test/edit/StylePanelRules.test.js` :（更新：期待値の追加とケース）
    *   **作業内容** :
        *   4章のとおり。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク21: 塗りの種類の切り替え（`ShapeStyleEditor.setFillType`）と外枠の依存の注入
    *   **監査** : あり（編集操作の追加・新しい依存・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/edit/ShapeStyleEditor.js` :（更新：`measureGeometryBounds`の依存・`#fillExtentBounds`・`setFillType`とそのJSDoc）
        *   `./js/main.js` :（更新：`new ShapeStyleEditor`の引数に`measureGeometryBounds`を足す1か所だけ）
        *   `./test/edit/ShapeStyleEditor.fillGradient.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり。`COLOR_ITEMS`・`applyStyle`はこのタスクでは変えない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク22: `D`・スポイトでグラデーションを当てる（`ShapeStyleEditor.applyStyle`）と`StyleEyedropper`のJSDoc
    *   **監査** : あり（編集操作の変更）
    *   **対象ファイル** :
        *   `./js/edit/ShapeStyleEditor.js` :（更新：`applyStyle`の`fillGradient`とそのJSDoc）
        *   `./js/edit/StyleEyedropper.js` :（更新：JSDocだけ）
        *   `./test/edit/ShapeStyleEditor.fillGradient.test.js` :（更新：ケースを足す）
        *   `./test/edit/StyleEyedropper.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク23: グラデーションの色の開いた記録（`ShapeStyleEditor`の`COLOR_ITEMS`の作り替え）
    *   **監査** : あり（開いた記録の形の変更）
    *   **対象ファイル** :
        *   `./js/edit/ShapeStyleEditor.js` :（更新：`COLOR_ITEMS`と開いた記録のメソッド・JSDoc）
        *   `./test/edit/ShapeStyleEditor.fillGradient.test.js` :（更新：ケースを足す）
    *   **作業内容** :
        *   4章のとおり。線・塗りの開いた記録の振る舞いは変えない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク24: グラデーションの決まりの一致テストを置く（`FillGradient.agreement.test.js`）
    *   **監査** : あり（写しの一致の確かめ方）
    *   **対象ファイル** :
        *   `./test/shapes/FillGradient.agreement.test.js` :（新規）
        *   `./js/shapes/FillGradient.js` :（更新：先頭のJSDocの写しの一覧と一致テストの名前だけ）
    *   **作業内容** :
        *   4章のとおり。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク25: 塗りの設定の小パネルの部品`palette/FillSettingsPanel.js`を作る
    *   **監査** : あり（新しいUI部品・`Esc`の扱い）
    *   **対象ファイル** :
        *   `./js/palette/FillSettingsPanel.js` :（新規）
    *   **作業内容** :
        *   4章のとおり。まだどこからも使わない（テストは置かない）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク26: 画面に塗りの設定の小パネルを出し、塗りの色の欄の見本と押下をグラデーションに合わせる（`index.html`・`OptionBarStyleGroup`・`main.js`）
    *   **監査** : あり（画面・配線・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./index.html` :（更新）
        *   `./js/palette/OptionBarStyleGroup.js` :（更新）
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク27: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   2章「開発資料の更新予定」（と各タスクで追記された項目）を、資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方が変わる所だけ。Phaseの番号・経緯は書かない）。3章「無い機能・やらないこと」のグラデーションの行を今の事実に合わせて直す（キャンバスの上の調整はまだ無い）。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、この最終タスクのみ明示的な例外とする。
        *   作業レポート（本RES）の詳細作業内容を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。各見出しの「指示」は計画時の詳細な指示で、「作業内容」は実行時に記入する。テストはどれも`node:test`・`node:assert/strict`だけを使い、先頭行に単一責務のJSDoc（3行以内）、補助関数にもJSDocを書く。テストのためにソースを変えない。既存のテストが、加えたキー（`fillGradient`・`fillSettings`）で期待値と合わなくなったときは、そのタスクの中で期待値にキーを足して直す（振る舞いの期待は変えない）。

### タスク1: グラデーションの共通の関数`shapes/FillGradient.js`とそのテストを作る
*   **指示** :
    *   先頭の責務定義：2章「参照する責務」の予定の責務定義のとおり（3行以内）。続く先頭のJSDocに次を書く：
        *   値の形（2章「データでの持ち方」のオブジェクト。キー順）と、グラデーションの空間（`(u, v)`→`origin + u·(unitX − origin) + v·(unitY − origin)`。線形は`u`、円形は`√(u² + v²)`で色が決まる）。色の並びは今は2つ（位置0と1）だけ受理すること。
        *   持つ図形と塗る条件：すべての図形が値を持てる（`null`＝単色。塗れない形・塗りOFFでも値を保つ）。塗るのは今の単色と同じ条件（`isFillable()`が真で`fillColor`が文字列）で、そのとき`fillGradient`が`null`でなければグラデーションで塗る。図形は値を書き換えない（変えるときは新しいオブジェクトに置き換える。同じオブジェクトを複数の図形が持っても壊れない）。
        *   変形と頂点の編集：`createTransformed`は`transformFillGradient`で形と同じ変換を当て、`translate`は`translateFillGradient`で動かす。`setVertex`では動かさない（絵の上の位置に残る）。グラデーションを変形に合わせて動かす計算はこのファイルだけ。
        *   作り直しでの扱い：図形を作り直す所（結合・閉じる・分割・区間の削除・頂点の追加と削除・角や区間の種類の切り替え・四角からパスへの作り直し・描き足し）は、元の図形の値をコンストラクタの最後の引数（`fillGradient`）へ渡す（漏れると単色に戻る）。輪郭の元（図形データの形）へは`fillGradientEntry`で写す。新しく描く図形と作成途中の置き換えは`VectorModel`が`null`を当てる。
        *   置き場：データの持ち方は`io/DocumentSerializer.js`・`io/SpriteSerializer.js`、描き方は本ファイルの`fillCurrentPath`（タスク14で足す）・`core/CompoundPathRenderer.js`・`io/CodeExporter.js`の`DRAW_SOURCE`（命令をそろえる）、初めの向き・範囲は`edit/FillGradientRules.js`。
        *   写しの一覧：`io/SpriteSerializer.js`の`readElementFillGradient`、`io/CodeExporter.js`の`DRAW_SOURCE`の`isFillGradient`・`fillOutline`、`core/CompoundPathRenderer.js`の塗りの命令、`edit/FillGradientRules.js`の種類の一覧と値の組み立て（どれも本ファイルに合わせる側。一致テストの名前はタスク24で書き足すので、このタスクでは一致テストに触れない）。
    *   定数・関数（importは`./ShapeGeometry.js`の`applyAffineTransformToPoint`だけ）：
        *   非公開の`const FILL_GRADIENT_TYPES = Object.freeze(['linear', 'radial'])`（種類の一覧の正本。`isFillGradient`だけが使う。ソースに使い手が無いので`export`しない。テストは`isFillGradient`に種類の候補を当てて確かめる）。
        *   typedef `FillGradientStop`（`{offset: number, color: string}`）、typedef `FillGradient`（`{type, stops, origin, unitX, unitY}`）。
        *   `export function isFillGradient(value)` → `boolean`：2章「受理の判定」のとおり（`stops`は長さ2、`stops[0].offset === 0`・`stops[1].offset === 1`、各`color`が文字列、点は有限の`x`・`y`）。
        *   `export function resolveFillGradient(value)` → `FillGradient|null`：受理できれば新しい写し（キー順`type, stops, origin, unitX, unitY`。`stops`の要素は`{offset, color}`、点は`{x, y}`の新しいオブジェクト。余分なキーは写さない）、それ以外（`undefined`・`null`を含む）は`null`。
        *   `export function fillGradientEntry(source)` → `{fillGradient?: FillGradient}`：`resolveFillGradient(source.fillGradient)`が`null`でなければ`{ fillGradient: 写し }`、それ以外は`{}`（`toJSON`・輪郭の元が展開する）。
        *   `export function fillGradientElementEntry(elementFillColor, source)` → 同上：`elementFillColor`が文字列（描画要素で塗る）のときだけ`fillGradientEntry(source)`、それ以外は`{}`（`toDrawElement`が`fillColor`の後に展開する）。
        *   `export function transformFillGradient(gradient, transform)` → `FillGradient|null`：`gradient`が`null`（受理できない値を含む）なら`null`、それ以外は`origin`・`unitX`・`unitY`へ`applyAffineTransformToPoint(transform, 点)`を当てた新しい値（`type`・`stops`は写す）。引数を書き換えない。
        *   `export function translateFillGradient(gradient, dx, dy)` → `transformFillGradient(gradient, { a: 1, b: 0, c: 0, d: 1, e: dx, f: dy })`。
    *   テスト`test/shapes/FillGradient.test.js`：
        *   `isFillGradient`：線形・円形の正しい値は真。種類の候補の表（`'linear'`・`'radial'`は真、`'solid'`・`'conic'`・`'Linear'`・`''`・`null`・無しは偽）を正しい値の`type`に当てて確かめる（種類の一覧は公開の口から確かめる）。偽になる値：`null`・配列・文字列、`stops`が配列でない・長さ1・長さ3・`offset`が`0`と`1`以外（`0.5`・逆順）・`color`が文字列でない、点が無い・`x`が`NaN`・`Infinity`・文字列。2つの軸が平行（潰れた）値・余分なキーを持つ値は真。
        *   `resolveFillGradient`：受理できる値は深い写し（元を書き換えても写しは変わらない・余分なキーを落とす・キー順`['type', 'stops', 'origin', 'unitX', 'unitY']`）、受理できない値・`undefined`は`null`。
        *   `fillGradientEntry`・`fillGradientElementEntry`：`null`・受理できない値は`{}`、値があれば`{fillGradient}`（写し）、`fillGradientElementEntry`は第1引数が`null`・文字列でなければ`{}`。
        *   `transformFillGradient`：拡大縮小（縦横別）・回転・反転・平行移動の各変換で、3つの点が`applyAffineTransformToPoint`の結果と一致し、`type`・`stops`が同じ。`null`は`null`。引数を書き換えない。
        *   `translateFillGradient`：3つの点が`(dx, dy)`だけ動く（整数で厳密に一致）。
*   **作業内容（実行時記入）** :
    *   `js/shapes/FillGradient.js`を新規作成（非公開`FILL_GRADIENT_TYPES`・typedef 2つ・`isFillGradient`・`resolveFillGradient`・`fillGradientEntry`・`fillGradientElementEntry`・`transformFillGradient`・`translateFillGradient`）。まだどこからも使わない。
    *   `test/shapes/FillGradient.test.js`を新規作成（15件）。`node --test`全件合格・`node tools/check-rules.js`合格。
    *   検査の[header]規則が「先頭のコメントは5行目までに閉じる」ため、先頭のJSDocは責務3行だけで閉じ、グラデーションの決まり（値の形・持つ図形・変形・作り直し・置き場・写しの一覧）は直後の2つ目のJSDocブロックに置いた。

### タスク2: 検証と四角（`Rect`）にグラデーションを持たせる（値・図形データ・描画要素・変形・平行移動）と、図形種別の追加手順のコメント
*   **指示** :
    *   `ShapeDataValidation.validateShapeData`：`strokeJoin`の検査の後に`fillGradient`を検査する（`undefined`・`null`は`null`として読む。それ以外で`isFillGradient`が偽なら`fail('fillGradientがグラデーションの形（type・stops・origin・unitX・unitY）ではありません')`）。戻り値に`fillGradient`（受理した値そのもの。写しはコンストラクタが作る）を足す。typedef`ShapeStyle`・JSDocの検査の順序・`@throws`・責務定義（既定値の解決に塗りのグラデーションを加える）を直す。色の文字列の中身は検証しないことを書く。importに`./FillGradient.js`の`isFillGradient`。
    *   `Rect`：
        *   コンストラクタの第10引数`fillGradient = null`（JSDoc）→`this.fillGradient = resolveFillGradient(fillGradient)`（プロパティのJSDoc：`{FillGradient|null}`、`null`は単色、塗れない形でも保持、書き換えず置き換える）。
        *   `translate`：頂点を動かした後に`this.fillGradient = translateFillGradient(this.fillGradient, dx, dy)`。
        *   `setVertex`：変えない（JSDocに「グラデーションは動かさない」を1行）。
        *   `toJSON`：`fillColor`の後に`...fillGradientEntry(this)`（JSDocの形・キー順・戻り値の型）。
        *   `toDrawElement`：`fillColor`を変数にしてから、その後に`...fillGradientElementEntry(fillColor, this)`（JSDocの形）。
        *   `fromJSON`：`new Rect(…, strokeCapJoinEntry(style), style.fillGradient)`（JSDocの`@throws`に`fillGradient`を足す）。
        *   `createTransformed`：`new Rect(…, strokeCapJoinEntry(this), transformFillGradient(this.fillGradient, transform))`（JSDoc：グラデーションは同じ変換を当てる）。
        *   クラスのJSDocの「スタイルは共通プロパティ…として読まれ」に`fillGradient`を加える。`draw`は変えない。
    *   `ShapeFactory.js`の先頭の図形種別の追加手順に1項目足す：「塗りのグラデーション：コンストラクタの最後の引数`fillGradient`を`FillGradient.resolveFillGradient`で`fillGradient`へ入れる（全図形）。`toJSON`で`fillGradientEntry(this)`、`toDrawElement`で`fillGradientElementEntry(要素のfillColor, this)`を`fillColor`の後に展開し、`fromJSON`（検証済みのスタイル）で`style.fillGradient`、`createTransformed`で`transformFillGradient(this.fillGradient, transform)`を最後の引数に渡す。`translate`で`translateFillGradient`。」（`draw`の項目は、`draw`を変えるタスク15で書き足す。このタスクでは書かない）
    *   テスト`test/shapes/FillGradient.shapes.test.js`（新規。クラスごとに`describe`。`Rect`の分）：
        *   既定は`null`で、`toJSON`・`toDrawElement`に`fillGradient`のキーが無い（今までのデータのまま）。
        *   値を渡すと写しを持つ（渡した値を書き換えても図形は変わらない）。受理しない値は`null`。
        *   `toJSON`→`fromJSON`の往復で同じ値。キー順が`…, 'fillColor', 'fillGradient'`。塗りなし（`fillColor: null`）でも`toJSON`に書く。
        *   `toDrawElement`：塗りありで`fillColor`の直後に`fillGradient`、塗りなしでは書かない。
        *   `fromJSON`：受理しない`fillGradient`（`type: 'conic'`・`stops`の長さ3など）はエラー文`Rect.fromJSON: fillGradientが…`。`null`は単色として読む。
        *   `createTransformed`：移動・縦横の比を変えた拡大縮小・回転・反転の各変換で、3つの点が`applyAffineTransformToPoint`の結果になり、元の図形の値は変わらない。形と同じ変換を受けたこと：図形の頂点`p`のグラデーションの空間の座標`(u, v)`（テストの補助関数で2×2の逆行列から求める）が、変換後の図形の対応する頂点でも同じになる。
        *   `translate`：3つの点が同じだけ動く。`setVertex`：グラデーションは変わらない。

*   **作業内容（実行時記入）** :
    *   `ShapeDataValidation.validateShapeData`に`fillGradient`の検査（`strokeJoin`の後）と戻り値・typedef・JSDocを追加（`isFillGradient`をimport）。
    *   `Rect`：第10引数`fillGradient`・プロパティ・`translate`・`toJSON`・`toDrawElement`（`fillColor`を変数化）・`fromJSON`・`createTransformed`・JSDocを更新。`draw`・`setVertex`の処理は変更なし（`setVertex`のJSDocに1行）。
    *   `ShapeFactory.js`の先頭の追加手順に「塗りのグラデーション」の項目を追加（`draw`の項目はタスク15）。
    *   `test/shapes/FillGradient.shapes.test.js`を新規作成（`Rect`の`describe`、7件）。`node --test`全件合格（4902件）・`node tools/check-rules.js`合格。

### タスク3: 円・弧（`Ellipse`）にグラデーションを持たせる
*   **指示** :
    *   タスク2の`Rect`と同じ変更（コンストラクタの第11引数・`translate`・`toJSON`・`toDrawElement`（円は塗るときだけ、弧は塗らないので書かない）・`fromJSON`・`createTransformed`・JSDoc）。`draw`は変えない。
    *   テスト（`test/shapes/FillGradient.shapes.test.js`に`Ellipse`の`describe`を足す）：円と弧のそれぞれで、タスク2と同じ項目（弧は`toDrawElement`に書かないが`toJSON`に書く）。回転・縦横の比を変えた拡大縮小の後の円で、中心と`points[1]`・`points[2]`のグラデーションの空間の座標が変換の前後で同じ。

*   **作業内容（実行時記入）** :
    *   `Ellipse`：第11引数`fillGradient`・プロパティ・`translate`・`toJSON`・`toDrawElement`（`fillColor`を変数化。円だけ書く・弧は`fillColor`が`null`なので書かない）・`fromJSON`・`createTransformed`・JSDocを更新。`draw`は変更なし、`setVertex`はJSDocに1行のみ。
    *   `test/shapes/FillGradient.shapes.test.js`に`Ellipse`の`describe`を円・弧それぞれで追加（各7件）。`node --test`全件合格（4916件）・`node tools/check-rules.js`合格。
    *   回転・縦横の比を変えた拡大縮小の後の「中心と`points[1]`・`points[2]`のグラデーションの空間の座標が変換前後で同じ」ことを、移動・拡大縮小・回転・反転の4変換で確かめた。

### タスク4: パス（`Path`）にグラデーションを持たせる
*   **指示** :
    *   タスク2の`Rect`と同じ変更（コンストラクタの第10引数・`translate`・`toJSON`・`toDrawElement`の`polyline`・`bezierPath`の両方（今の`const fillColor`の後に展開）・`fromJSON`・`createTransformed`・JSDoc）。`setVertex`（制御点も動かす今の処理を含む）は変えない。`draw`は変えない。
    *   テスト（`Path`の`describe`）：閉じたパス・開いたパス（`toDrawElement`に書かない・`toJSON`に書く）・曲線の区間を持つ閉じたパス（`bezierPath`にも書く）でタスク2と同じ項目。
*   **作業内容（実行時記入）** :
    *   `Path`：第10引数`fillGradient`・プロパティ・`translate`・`toJSON`・`toDrawElement`（`polyline`・`bezierPath`の両方で`fillColor`の後）・`fromJSON`・`createTransformed`・JSDocを更新。`draw`は変更なし、`setVertex`（制御点の処理）は変更なしでJSDocに1行のみ。
    *   `test/shapes/FillGradient.shapes.test.js`に`Path`の`describe`を追加（閉じた直線のパス・開いたパス・曲線（smooth）の閉じたパスの各7件と、`bezier`区間を含む閉じたパスの1件）。`node --test`全件合格（4938件）・`node tools/check-rules.js`合格。

### タスク5: 直線・曲線（`Line`・`Curve`）にグラデーションを持たせる
*   **指示** :
    *   `Line`・`Curve`のコンストラクタの第9引数・`translate`・`toJSON`・`toDrawElement`（塗れない形なので`fillColor`は`null`で、`fillGradientElementEntry`は何も足さない。形を5クラスでそろえるために展開は書く）・`fromJSON`・`createTransformed`・JSDoc。`draw`は変えない。
    *   テスト（`Line`・`Curve`の`describe`）：値を保つ（`toJSON`の往復・変形で動く・`translate`で動く・`setVertex`で動かない）、`toDrawElement`に書かない。

*   **作業内容（実行時記入）** :
    *   `Line`・`Curve`：第9引数`fillGradient`・プロパティ・`translate`・`toJSON`・`toDrawElement`（`fillColor`を変数化し`fillGradientElementEntry`を展開。塗れない形なので何も足さない）・`fromJSON`・`createTransformed`・JSDocを更新。`draw`は変更なし、`setVertex`はJSDocに1行のみ。
    *   `test/shapes/FillGradient.shapes.test.js`に`Line`・`Curve`の`describe`を追加（各7件）。`node --test`全件合格（4952件）・`node tools/check-rules.js`合格。

### タスク6: 結合・閉じる・描き足し・作成途中の線の規則（`PathJoinRules`）でグラデーションを受け継ぐ
*   **指示** :
    *   2章「呼び出しの一覧」のタスク6の行のとおり：`chainSourceOf`（`'curve'`）・`arcChainSourceOf`に`...fillGradientEntry(data)`、`buildClosedPath`・`assembleOpenPath`・`buildLineOrPath`・`buildDrawnDraft`の`new`の最後に`fillGradient`。import`./FillGradient.js`の`fillGradientEntry`。各関数のJSDocに「グラデーションは元（基準の線A）の値を受け継ぐ（絵の上の位置のまま）」（作成途中の線の関数は「作成途中の線の値。置き換えで`VectorModel.replaceDraft`が`null`を当てる」）を1行。
    *   テスト`test/shapes/FillGradient.inheritance.test.js`（新規。規則ごとに`describe`。この分は`PathJoinRules`）：グラデーションを持つ開いたパス・今の曲線・弧・直線で、閉じる（`buildClosedPath`。開いたパス・弧）・2本の結合（基準の線Aの値を受け継ぎ、Bの値を使わない）・描き足し（`extendWithPoints`などタスクの実コードの入口）・`chainSourceOf`（曲線・弧）の結果が元と同じ`fillGradient`（`deepEqual`）を持つこと。作成途中の線の組み立て（`buildDrawnDraft`・`buildLineOrPath`）が渡した図形データの値を受け継ぐこと。入口の関数名・引数は実コードで確かめる。

*   **作業内容（実行時記入）** :
    *   `js/shapes/PathJoinRules.js`：`fillGradientEntry`をimport。`chainSourceOf`（`'curve'`）・`arcChainSourceOf`に`...fillGradientEntry(data)`、`buildClosedPath`・`assembleOpenPath`・`buildLineOrPath`（`Line`第9・`Path`第10引数）・`buildDrawnDraft`の`new`の最後に`fillGradient`。各関数・`chainSourceOf`・`arcChainSourceOf`のJSDocに受け継ぎの1行（作成途中の線の関数は「`VectorModel.replaceDraft`が`null`を当てる」）。
    *   `test/shapes/FillGradient.inheritance.test.js`（新規）に`PathJoinRules`の`describe`（8件）。`node --test`全件合格（4960件）・`node tools/check-rules.js`合格。

### タスク7: 頂点の追加と削除の規則（`PathVertexRules`）でグラデーションを受け継ぐ
*   **指示** :
    *   呼び出しの一覧のタスク7の行のとおり（`outlineSourceOf`の`'line'`・`'rect'`、`planVertexInsertion`、`buildRemovedPath`、`buildRemovedCurve`）。各関数のJSDocに1行。
    *   テスト（`PathVertexRules`の`describe`）：グラデーションを持つ四角（パスへの作り直し）・直線・今の曲線・開いたパス・閉じたパスへの頂点の追加、頂点の削除（パスのまま・直線になる・今の曲線の点の削除で直線になる）で、結果が元と同じ`fillGradient`を持つこと。

*   **作業内容（実行時記入）** :
    *   `js/shapes/PathVertexRules.js`：`fillGradientEntry`をimport。`outlineSourceOf`の`'line'`・`'rect'`に`...fillGradientEntry(data)`（`curve`は`chainSourceOf`、`path`は`...data`で写る）、`planVertexInsertion`・`buildRemovedPath`の`build`の`new Path`に第10引数`source.fillGradient`、`buildRemovedCurve`の`new Line`に第9引数`data.fillGradient`。typedef`OutlineSource`に`fillGradient`を足し、各関数のJSDocに受け継ぎの1行。
    *   `test/shapes/FillGradient.inheritance.test.js`に`PathVertexRules`の`describe`（3件）を追加。`node --test`全件合格（4963件）・`node tools/check-rules.js`合格。

### タスク8: 分割・区間の削除の規則（`PathSplitRules`）でグラデーションを受け継ぐ
*   **指示** :
    *   `pieceToPath`の`new Path`の最後に`source.fillGradient`。JSDocに1行。
    *   テスト（`PathSplitRules`の`describe`）：グラデーションを持つ閉じたパス・四角・今の曲線の分割と区間の削除で、できたすべての線が元と同じ`fillGradient`を持つこと。

*   **作業内容（実行時記入）** :
    *   `js/shapes/PathSplitRules.js`：`pieceToPath`の`new Path`の最後に`source.fillGradient`（第10引数）。JSDocに受け継ぎの1行。`outlineSourceOf`はタスク7で`fillGradient`を写すので追加のimport不要。
    *   `test/shapes/FillGradient.inheritance.test.js`に`PathSplitRules`の`describe`（3件：分割（閉じたパス・四角・開いたパス）、区間の削除（閉じたパス・四角）、値なしは`null`）を追加。今の曲線は切れる点・消せる区間で結果が出ない（2点で分割対象外、両端選択は`pieces: []`）ため、できた線の検証対象から外した。`node --test`全件合格（4966件）・`node tools/check-rules.js`合格。

### タスク9: 角と区間の種類の切り替えの規則（`PathCornerRules`・`PathSegmentKindRules`）でグラデーションを受け継ぐ
*   **指示** :
    *   呼び出しの一覧のタスク9の行のとおり（`planCornerToggle`、`buildCurvedPath`の`make`・`buildStraightenedPath`・`buildLineFromCurve`）。各関数のJSDocに1行。
    *   テスト（`PathCornerRules`・`PathSegmentKindRules`の`describe`）：角の切り替え・区間を曲線に・直線に・今の曲線を直線にしたとき、結果が元と同じ`fillGradient`を持つこと。

*   **作業内容（実行時記入）** :
    *   `js/shapes/PathCornerRules.js`：`planCornerToggle`の`new Path`の第10引数に`data.fillGradient`、JSDocに受け継ぎの1行。
    *   `js/shapes/PathSegmentKindRules.js`：`buildCurvedPath`の`make`・`buildStraightenedPath`の`new Path`に第10引数`data.fillGradient`、`buildLineFromCurve`の`new Line`に第9引数`data.fillGradient`。各JSDocに1行。
    *   `test/shapes/FillGradient.inheritance.test.js`に`PathCornerRules・PathSegmentKindRules`の`describe`（3件）を追加。`node --test`全件合格（4969件）・`node tools/check-rules.js`合格。

### タスク10: 作業データ（版6のまま）のグラデーションの持ち方のJSDocと往復のテスト
*   **指示** :
    *   `DocumentSerializer.js`：`CURRENT_DOCUMENT_VERSION`のJSDocに「版6の図形の要素は塗りのグラデーション`fillGradient`も持つ（版を上げずに版6の中身に含めた。キーが無い版6のデータは単色）」、typedef`DocumentData`のJSDocの図形の要素の形に`(fillGradient)`（`fillColor`の後）と、2章「データでの持ち方」の作業データの説明（値の形・`fillColor`との関係・塗りOFFでも書く・受理しない形は読み飛ばし・版は6のまま）を書く。正本の形は`shapes/FillGradient.js`と書く。コードは変えない。
    *   テスト`test/io/DocumentSerializer.fillGradient.test.js`：グラデーションを持つ四角・円・閉じたパス（線形・円形・塗りOFF）の`serialize`→`deserialize`の往復で同じ値、キー順`…, fillColor, fillGradient, name, visible, locked`。グラデーションのキーが無い版6の作業データ・版5の作業データ（手で組み立てた最小のもの）が単色（`fillGradient === null`）で開く。受理しない`fillGradient`の図形は`skipped`に入り、ほかの図形は読める。

*   **作業内容（実行時記入）** :
    *   `js/io/DocumentSerializer.js`：`CURRENT_DOCUMENT_VERSION`のJSDocに版6の`fillGradient`（版を上げない）、typedef`DocumentData`に`(fillGradient)`（`fillColor`の後）と値の形・`fillColor`との関係・塗りOFFでも書く・受理しない形は読み飛ばし・版6のままを記載。コードは変更なし。
    *   `test/io/DocumentSerializer.fillGradient.test.js`（新規、14件）：四角・円・閉じたパス×（線形・円形・塗りOFF）の往復、キー順、単色でキーを書かない、版5・版6（キーなし・`null`）が単色、受理しない値が`skipped`で他は読める。`node --test`全件合格（4983件）・`node tools/check-rules.js`合格。

### タスク11: 複合パスのスタイルにグラデーションを足す（`CompoundPathRules`）
*   **指示** :
    *   typedef`CompoundStyle`に`fillGradient`（一番下の図形の値をそのまま。`fillColor`が文字列なら塗るときに使う）、`listCompoundPaths`の`style`に`fillGradient: base.fillGradient`を足す（`fillColor`の後）。先頭の責務定義の「共通プロパティのスタイル（…）」に塗りのグラデーションを加える。`isInsideCompoundFill`・`hitTestCompoundFill`は変えない（塗りの有無は`fillColor`）。
    *   テスト：`test/core/CompoundPathRules.test.js`の`style`の期待値（98行目）に`fillGradient: null`を足し、一番下の図形がグラデーションを持つ複合パスの`style.fillGradient`がその値（同じオブジェクト）になるケースを足す。

*   **作業内容（実行時記入）** :
    *   `js/core/CompoundPathRules.js`：typedef`CompoundStyle`に`fillGradient`、`listCompoundPaths`の`style`に`fillGradient: base.fillGradient`（`fillColor`の後）、先頭の責務定義にグラデーションを追加。`isInsideCompoundFill`・`hitTestCompoundFill`は変更なし。
    *   `test/core/CompoundPathRules.test.js`：`style`の期待値に`fillGradient: null`、一番下の図形の値（同じオブジェクト）になるケースを追加。`node --test`全件合格（4984件）・`node tools/check-rules.js`合格。

### タスク12: 書き出しの描画要素のグラデーション（`SpriteSerializer`。版6のまま）
*   **指示** :
    *   `export function readElementFillGradient(value)`（新規）：描画要素の`fillGradient`の読み方の唯一の箇所。`shapes/FillGradient.js`の`isFillGradient`と同じ判定で、受理できれば新しい写し（キー順`type, stops, origin, unitX, unitY`）、それ以外は`null`。JSDocに「受理の判定は`shapes/FillGradient.js`に合わせる（`io/`は`shapes/`をimportできない）。一致は`test/shapes/FillGradient.agreement.test.js`」。
    *   `buildCompoundPathElement`：輪郭から除くキーに`fillGradient`を足し、要素の最後に、`unit.style.fillColor`が文字列で`readElementFillGradient(unit.style.fillGradient)`が`null`でないときだけ`fillGradient`（写し）を足す。JSDocのキー順を直す。
    *   JSDoc：`SPRITE_FORMAT_VERSION`の版6の説明に「塗る要素（`fillColor`が文字列）は塗りのグラデーション`fillGradient`を持てる（版は上げない。古い読み手は未知のキーとして無視し`fillColor`の単色で描く）」、typedef`DrawElement`の共通のキー・キー列（`fillColor, (fillGradient)`。`fillGradient`が最後）・`fillGradient`の説明（2章「データでの持ち方」の描画要素の項）と`@property {Object} [fillGradient]`、`compoundPath`の説明。`#computeBounds`・`computeShapesBounds`・`computeShapesGeometryBounds`は変えない（グラデーションは外枠を変えないことを`#computeBounds`のJSDocに1行）。
    *   テスト`test/io/SpriteSerializer.fillGradient.test.js`：グラデーションを持つ四角・円・閉じたパスの`serialize`の要素に`fillGradient`があり（キー順が`fillColor`の後）、塗りなし・塗れない形（弧・開いたパス）の要素には無い。複合パス（一番下の図形がグラデーション）の`compoundPath`要素に`fillGradient`があり、`outlines`に無い。一番下の図形の塗りなしでは無い。グラデーションの有無で`bounds`が変わらない。`readElementFillGradient`：受理できる値は写し、受理できない値（タスク1の偽の表の代表）は`null`。
*   **実施内容（完了）** :
    *   `js/io/SpriteSerializer.js`：`readElementFillGradient`を新規export（`isFillGradient`と同じ判定・写しのキー順は`type, stops, origin, unitX, unitY`）。`buildCompoundPathElement`は輪郭から`fillGradient`を除き、`fillColor`が文字列で読めた値があるときだけ最後に`fillGradient`を足す。版6の説明・`DrawElement`（共通キー・キー列・`fillGradient`の説明・`@property`・`compoundPath`の説明）・`#computeBounds`（外枠を変えない1行）のJSDocを更新。`#computeBounds`等のコードは変えていない。
    *   `test/io/SpriteSerializer.fillGradient.test.js`を新規作成（要素のキー順・塗りなし/弧/開いたパスに無い・複合パス・bounds不変・`readElementFillGradient`の受理と偽の表）。`node --test`全件合格・`check-rules`違反0。

### タスク13: 描画要素からの組み立てでグラデーションを読む（`DrawElementReader`）と書き出しの往復のテスト
*   **指示** :
    *   `readStyle(element, fillable)`：返す`fillColor`が文字列で、`readElementFillGradient(element.fillGradient)`が`null`でないとき、`fillColor`の後に`fillGradient`（写し）を足す。JSDocを直す。
    *   `toCompoundPathShapeData`：輪郭へ渡すスタイルに`fillGradient: element.fillGradient`を足し、戻り値の上書きを`{ ...data, fillColor, ...(fillColor が文字列で読めた fillGradient があれば { fillGradient }) }`にする（全輪郭へ写す。塗れない形でも保つ）。グラデーションが無い・読めないときは輪郭の`data`に`fillGradient`のキーを残さない。JSDocを直す。
    *   テスト`test/io/DrawElementReader.fillGradient.test.js`：`polyline`（閉じた）・`bezierPath`（閉じた）・`ellipse`（円）の要素の`fillGradient`が図形データへ写り、`ShapeFactory.fromJSON`で同じ値の図形になる。開いた要素・`fillColor`が`null`の要素・受理しない`fillGradient`の要素では写らない。`compoundPath`で全輪郭に写る。書き出し→`source`を除いた要素からの組み立て（`SpriteSerializer.serialize`の`elements`を`toShapeData`で読む）でグラデーションの値が元と同じ。
*   **実施内容（完了）** :
    *   `js/io/DrawElementReader.js`：`SpriteSerializer`から`readElementFillGradient`をimport。`readStyle`は返す`fillColor`が文字列で読めたときだけ`fillColor`の後に`fillGradient`（写し）を足す。`toCompoundPathShapeData`は輪郭へ渡す要素に`fillGradient`を足し、戻り値の上書きに、`fillColor`が文字列で読めた`fillGradient`があるときだけ`fillGradient`を足す（塗れない輪郭にも写す。無い・読めないときはキーを残さない）。JSDoc更新。
    *   `test/io/DrawElementReader.fillGradient.test.js`を新規作成（6件：閉じたpolyline・bezierPath・円の写しと`ShapeFactory.fromJSON`、開いた・塗りnull・受理しない値・弧で写らない、複合パスの全輪郭、複合パスで残らない場合、`serialize`→`source`除去→`toShapeData`の往復）。`node --test`全件合格（4998件）・`node tools/check-rules.js`合格。

### タスク14: グラデーションで今のパスを塗る関数`fillCurrentPath`を共通の関数に足す（`shapes/FillGradient.js`）
*   **指示** :
    *   `FillGradient.js`に`export function fillCurrentPath(ctx, fillColor, fillGradient)`を足す。命令の並びは2章「描き方」の図形1つの3通り（単色・潰れた・グラデーション）。JSDocを描き方の決まりの正本にする（呼ぶ前提、並び、`transform`を今の変換に掛ける理由、`restore`で変換・`fillStyle`が戻ること、潰れたときの単色の理由、`addColorStop`を`try`で囲む理由、`core/CompoundPathRenderer.js`・`DRAW_SOURCE`の`fillOutline`とそろえること）。先頭のJSDocの描き方の置き場の文（「タスク14で足す」）を直す。
    *   まだどこからも使わない（図形の`draw`・`CompoundPathRenderer`・`DRAW_SOURCE`はタスク15で同時にそろえる）。
    *   テスト`test/shapes/FillGradient.test.js`（更新：`fillCurrentPath`のケース。記録する偽のctx。`createLinearGradient`・`createRadialGradient`は引数を記録して偽のグラデーションを返し、`addColorStop`を記録する）：単色は`set:fillStyle`→`fill`だけ。線形・円形は`save`→`transform(a, b, c, d, e, f)`→`createLinearGradient(0, 0, 1, 0)`／`createRadialGradient(0, 0, 0, 0, 0, 1)`→`addColorStop`×2→`set:fillStyle`（作ったグラデーション）→`fill()`→`restore`。潰れた値（2つの軸が平行・長さ0）は`set:fillStyle`＝始まりの色→`fill`。`addColorStop`が例外を投げる色は飛ばして続ける（始まりの色で投げる場合・終わりの色で投げる場合）。

*   **実施結果** :
    *   `js/shapes/FillGradient.js`に`fillCurrentPath(ctx, fillColor, fillGradient)`を追加（単色・潰れた・グラデーションの3通り。JSDocを描き方の決まりの正本にした）。先頭JSDocの責務定義と置き場の文を直した。まだどこからも使わない。`fillGradient`が`null`・`undefined`なら単色、それ以外は検証せず受理済みの値として扱う。
    *   `test/shapes/FillGradient.test.js`に`fillCurrentPath`の5件を追加（単色、線形、円形、潰れた3種、`addColorStop`の例外を始まり・終わりの色それぞれで飛ばす）。当該ファイル20件合格、`node tools/check-rules.js`合格（全件の`node --test`は未実行）。
    *   懸念・注意：潰れ判定は`a·d−b·c`が0または非有限。テストの偽ctxは`fillStyle`のsetterだけ記録する。

### タスク15: グラデーションで描く（図形の`draw`・複合パスの描画・書き出したJSの`draw`を同時にそろえる）
*   **指示** :
    *   5クラスの`draw`の`ctx.fillStyle = this.fillColor; ctx.fill();`を`fillCurrentPath(ctx, this.fillColor, this.fillGradient);`にする（`Line`・`Curve`の塗らない分岐も同じ。importに`fillCurrentPath`を足す）。各`draw`のJSDocに「塗りは`FillGradient.fillCurrentPath`で描き、グラデーションのときは描いた後に`ctx`の変換・`fillStyle`を残さない」を1行。ほかは変えない。
    *   `CompoundPathRenderer.drawCompoundPath`：塗りを`fillCurrentPath`と同じ並びで書く（`style.fillGradient`が`null`・`undefined`なら今の2行、潰れていれば`stops[0].color`の単色、それ以外は`save`→`transform`→グラデーション→`addColorStop`（`try`）→`fillStyle`→`fill('evenodd')`→`restore`）。値は検証しない（一番下の図形が受理した値）。JSDoc（先頭の責務定義・関数のJSDoc・引数の型）に並びと「`shapes/FillGradient.js`の`fillCurrentPath`に合わせる」を書く。
    *   `DRAW_SOURCE`：`isFillGradient(value)`（受理の判定の写し。テキストのJSDocに「`shapes/FillGradient.js`に合わせる」）と`fillOutline(ctx, element, evenOdd)`（2章「描き方」の書き出したJSの`draw`）を`strokeOutline`の前に足し、`drawElement`・`drawCompoundPath`の塗りの2行を`fillOutline`の呼び出しにする。`drawElement`・`drawCompoundPath`のJSDocの塗りの説明を直す。`DRAW_SOURCE`の定数のJSDocの「変換は明示しない」に「グラデーションの塗りの間だけ`save`→`transform`→`restore`で掛ける」を足す。テキストの中でテンプレート文字列・`import`を使わない（今の決まり）。
    *   `ShapeFactory.js`の先頭の図形種別の追加手順の「塗りのグラデーション」の項目（タスク2で足したもの）の最後に、「`draw`の塗りを`fillCurrentPath`で描く。」を書き足す（ほかは変えない）。
    *   テスト：
        *   `test/core/CompoundPathRenderer.test.js`：一番下の図形がグラデーションの複合パスの記録（線形・円形で`fill('evenodd')`を`save`・`restore`で囲む）。潰れたグラデーションでは`save`・`transform`なしで`set:fillStyle`＝始まりの色→`fill('evenodd')`。偽のctxの`addColorStop`が特定の色（始まりの色・終わりの色のそれぞれ）で例外を投げる場合は、その色を飛ばして残りの`addColorStop`→`set:fillStyle`→`fill('evenodd')`→`restore`まで続く。
        *   `test/io/CodeExporter.gradient.test.js`（新規）：`CodeExporter.test.js`と同じ方法（動的import・記録する偽のctx。偽のctxに`transform`・`createLinearGradient`・`createRadialGradient`を足し、グラデーションの記録は`deepStrictEqual`で比べられる値（例：`['set:fillStyle', 'gradient']`と、作成・`addColorStop`の記録）にする。補助関数はこのファイルの中に書く）で、エディタの`draw`と書き出したJSの`draw`の記録が一致すること：線形・円形の四角・円・閉じたパス・閉じた曲線のパス、アルファ付きの色、変形（縦横の比を変えた拡大縮小・回転・反転）した図形、線の位置（内側・中央・外側）との組み合わせ、複合パス（`drawCompoundPath`の記録と書き出したJSの記録）。
        *   同じファイルで、潰れたときの単色の分岐と読めない色を飛ばす分岐の一致：図形1つ（四角）と複合パスのそれぞれで、①潰れたグラデーション（2つの軸が平行・長さ0）、②偽のctxの`addColorStop`が特定の色で例外を投げる場合（始まりの色で投げる・終わりの色で投げるの2通り。偽のctxはエディタ側と書き出したJS側で同じ設定にする）について、エディタ側（図形の`draw`・`drawCompoundPath`）と書き出したJSの`draw`の記録が一致すること。
        *   手で組み立てた要素：受理しない`fillGradient`は`fillColor`の単色で描く、`fillColor`が`null`ならグラデーションがあっても塗らない。

*   **実施結果** :
    *   図形5クラスの`draw`の塗りを`fillCurrentPath(ctx, this.fillColor, this.fillGradient)`に置き換え（`Line`・`Curve`の分岐も同じ）、importとJSDoc1行を足した。`CompoundPathRenderer.js`に非公開の`fillCompoundPath`を足し`drawCompoundPath`から呼ぶ（並びは`fillCurrentPath`と同じで`fill('evenodd')`）。`DRAW_SOURCE`に`isFillGradient`・`fillOutline`を足し、`drawElement`・`drawCompoundPath`の塗りを`fillOutline`の呼び出しにした。JSDoc・`ShapeFactory.js`先頭の手順を更新。
    *   `test/core/CompoundPathRenderer.test.js`に5件、`test/io/CodeExporter.gradient.test.js`（新規）に12件。`node --test`全件合格（5020件）・`node tools/check-rules.js`合格。
    *   注意：`fillOutline`は`isFillGradient`が偽なら`fillColor`の単色。エディタ側の`drawCompoundPath`は値を検証しない（一番下の図形が受理済みの前提）。3か所の並びを変えるときは同時に直す。

### タスク16: 同じ色のアルファ0の色を作る関数を色の規則に足す（`ColorRules`）
*   **指示** :
    *   `export function toTransparentHexColor(color)`：図形の色の文字列（読む形）を読み、同じRGBでアルファ0の`#rrggbb00`（小文字）を返す。読めなければ`null`。例：`#ff0000`→`#ff000000`、`#FF000080`→`#ff000000`、`#f00`→`#ff000000`、`'red'`→`null`。先頭のJSDocの「公開する口は export の10個だけ」を11個に直す。
    *   テスト`test/edit/ColorRules.test.js`に上の例と、`normalizeHexColor`で読み直すと同じ値になることを足す。

*   **実施結果** :
    *   `js/edit/ColorRules.js`に`toTransparentHexColor(color)`を追加（`parseHexColor`で読み、`formatHexColor`でa=0にして書く。読めなければ`null`）。先頭JSDocの公開の口を11個に直した。
    *   `test/edit/ColorRules.test.js`に3件（例の4通り、`normalizeHexColor`での読み直し、読めない値は`null`）。当該ファイル26件合格、`node tools/check-rules.js`合格（全件の`node --test`は未実行）。

### タスク17: グラデーションの規則`edit/FillGradientRules.js`（初めの向き・範囲・切り替え・色の差し替え・スポイトの置き直し）とそのテストを作る
*   **指示** :
    *   先頭の責務定義：2章「参照する責務」の予定の責務定義のとおり。続く先頭のJSDocに：値の形は`shapes/FillGradient.js`に合わせる写しであること（`edit/`は`shapes/`をimportできない。一致は`test/shapes/FillGradient.agreement.test.js`）、初めの向き・範囲の正本は本ファイルの非公開の`createInitialFillGradient`であること、作る値は毎回新しいオブジェクトで引数を書き換えないこと、図形のプロパティ名（`fillColor`・`fillGradient`など）を知らないこと（今の色・今のグラデーションは別々の引数で受け、規則の側の名前`{gradient, color}`で返す。図形のキーへの詰め替えは`ShapeStyleEditor`が行う）。importは`./ColorRules.js`の`normalizeHexColor`・`toTransparentHexColor`だけ。
    *   定数・関数（`export`するのは`ShapeStyleEditor`・`StylePanelRules`が使うものだけ。テストのためだけの`export`は作らない）：
        *   非公開の`const FILL_TYPES = Object.freeze(['solid', 'linear', 'radial'])`（`'linear'`・`'radial'`は`shapes/FillGradient.js`の種類の一覧の写し）、`export function isFillType(value)`（`ShapeStyleEditor.setFillType`が使う）。
        *   `export function readFillType(gradient)` → `'solid'`（`null`・`undefined`）か`gradient.type`（`StylePanelRules`が使う）。
        *   `export function readGradientStartColor(gradient)`・`readGradientEndColor(gradient)` → `stops`の最初・最後の`color`（`null`なら`null`。`StylePanelRules`・`ShapeStyleEditor`が使う）。
        *   非公開の`function createInitialFillGradient(type, startColor, endColor, bounds)` → 2章「初めの向き・範囲」の値（`stops`は`[{offset: 0, color: startColor}, {offset: 1, color: endColor}]`）。JSDocに求め方・幅高さ0の扱い・回した図形でも縦横に沿った外枠であることを書く。使うのは本ファイルの`planFillTypeChange`・`placeSampledFillGradient`だけ。
        *   `export function planFillTypeChange(currentColor, currentGradient, nextType, bounds, fallbackColor)` → 2章「切り替えの規則」のとおり（`currentColor`は今の塗りの色（`null`＝塗りなし）、`currentGradient`は今のグラデーション（`null`＝単色）。戻り値は`{gradient, color?}`か`null`）。
        *   `export function replaceGradientStopColor(gradient, which, color)` → `which`が`'start'`なら`stops`の最初、`'end'`なら最後の`color`を差し替えた新しいグラデーションの値（ほかは写す）。
        *   `export function placeSampledFillGradient(sample, bounds)` → 手本のグラデーションの`type`・始まり・終わりの色を`createInitialFillGradient`で置いたグラデーションの値（手本の位置は写さない）。
    *   テスト`test/edit/FillGradientRules.test.js`（公開の口だけから書く）：
        *   初めの向き・範囲（`planFillTypeChange`の`gradient`と`placeSampledFillGradient`の結果で確かめる）：線形（外枠`{0, 0, 100, 40}`→`origin (0, 20)`・`unitX (100, 20)`・`unitY (0, 120)`）、円形（同じ外枠→中心`(50, 20)`・半径`√(100² + 40²) / 2`）、幅0の線形は長さ1、幅・高さ0の円形は半径1、`stops`の形。
        *   `isFillType`：`'solid'`・`'linear'`・`'radial'`は真、`'conic'`・`'Linear'`・`''`・`null`・`undefined`は偽。
        *   `planFillTypeChange`：単色→線形（`#ff0000`→終わり`#ff000000`、`#ff000080`→`#ff000000`）、単色→円形、読めない今の色（`'red'`）と`null`は控えの色、線形→円形で2色を保ち向きを置き直す、グラデーション→単色で`{gradient: null, color: 始まりの色}`、同じ種類は`null`（塗りOFFでも）、塗りOFF（今の色が`null`）で種類を変えると`color`に始まりの色が入る、塗りONで単色→グラデーションの結果は`color`のキーを持たない、単色→グラデーション→単色で元の色に戻る。戻り値に`fillColor`・`fillGradient`のキーが無いこと。
        *   `replaceGradientStopColor`・`placeSampledFillGradient`・`readFillType`・色の読み出し：引数を書き換えない・新しいオブジェクト。
*   **実施結果（タスク17）** :
    *   `js/edit/FillGradientRules.js`を新規作成（指示どおりの公開6関数＋非公開`FILL_TYPES`・`createInitialFillGradient`。importは`./ColorRules.js`だけ）。`test/edit/FillGradientRules.test.js`を新規作成（13件）。`node --test`全件合格（5042件）、`node tools/check-rules.js`合格。
    *   補足：`planFillTypeChange`は`nextType`が種類の一覧に無い場合も`null`を返す（指示に明記は無いが安全側）。グラデーション→グラデーションの始まり・終わりの色は`currentGradient`の`stops`から読み、単色→グラデーションの始まりの色だけ`normalizeHexColor`と控えの色で求める。

### タスク18: 渡された図形の線を含まない外枠の照会を足す（`ShapeExtentReader`）
*   **指示** :
    *   `getShapesGeometryBounds(shapes)`：`SpriteSerializer.computeShapesGeometryBounds(shapes)`を返す（選択に依らない。グラデーションの初めの向き・範囲の元。呼び出し元は`main.js`が`ShapeStyleEditor`へ注入する関数）。先頭の責務定義とクラスのJSDocの照会の列挙に「渡された図形の線を含まない外枠」を足す。
    *   テスト`test/edit/ShapeExtentReader.test.js`：渡した図形（回した四角を含む）の値が`SpriteSerializer.computeShapesGeometryBounds`と同じ、空の配列は`null`。
*   **実施結果（タスク18）** :
    *   `js/edit/ShapeExtentReader.js`に`getShapesGeometryBounds(shapes)`を追加（`SpriteSerializer.computeShapesGeometryBounds`を返すだけ）。先頭の責務定義・クラスのJSDocの列挙に「渡された図形の線を含まない外枠」を追記。`test/edit/ShapeExtentReader.test.js`に2件追加（回した四角を含む一致・空配列は`null`）。`node --test`全件合格（5044件）、`node tools/check-rules.js`合格。

### タスク19: 図形のスタイルにグラデーションを足し、新しく描く図形は単色にする（`VectorModel`）
*   **指示** :
    *   `SHAPE_STYLE_KEYS`に`'fillGradient'`を足し（「図形の共通プロパティのスタイル7つ」）、`#toShapeStyle()`の戻り値に`fillGradient: null`を足す（直前に使った値はグラデーションを持たないので、新しく描く図形・作成途中の置き換え・作成途中の図形は単色）。`#assignShapeStyle`は条件なしで代入する（値の写しは作らない。図形は値を書き換えないため）。typedef`ShapeStyleChange`・`updateShapeStyles`・`startDraft`・`replaceDraft`・`#toShapeStyle`・`#assignShapeStyle`・`DEFAULT_NEW_SHAPE_STYLE`のJSDocに書き足す。`NEW_SHAPE_STYLE_KEYS`・`NewShapeStyle`は変えない（「グラデーションは持たない」を1行）。
    *   テスト`test/core/VectorModel.fillGradient.test.js`：`updateShapeStyles`で`fillGradient`を代入・`null`に戻せる。`startDraft`の図形・`replaceDraft`で置き換えた図形（グラデーションを持つ図形を渡しても）の`fillGradient`が`null`。`updateNewShapeStyle`で作成途中の図形が`null`のまま。`getNewShapeStyle()`に`fillGradient`のキーが無い。

*   **実施結果（タスク19）** :
    *   `js/core/VectorModel.js`：`SHAPE_STYLE_KEYS`に`'fillGradient'`を足し（7つ）、`#toShapeStyle()`に`fillGradient: null`、`#assignShapeStyle`は条件なしで代入（写しは作らない）。typedef`ShapeStyleChange`・`NewShapeStyle`（グラデーションを持たない旨）・`DEFAULT_NEW_SHAPE_STYLE`・`updateShapeStyles`・`startDraft`・`replaceDraft`・`#toShapeStyle`・`#assignShapeStyle`のJSDocを更新。`NEW_SHAPE_STYLE_KEYS`は変更なし。`test/core/VectorModel.fillGradient.test.js`を新規作成（6件）。`node --test`全件合格（5050件）、`node tools/check-rules.js`合格。

### タスク20: オプションバーの表示内容・スポイトの取り込み・`D`の値にグラデーションを足す（`StylePanelRules`）
*   **指示** :
    *   import`./FillGradientRules.js`の`readFillType`・`readGradientStartColor`・`readGradientEndColor`を足す（先頭の責務定義・JSDocのimportの説明を直す）。
    *   `export function selectFillGradientShapes(shapes)`：`fillGradient`が`null`でない（かつ`undefined`でない）図形（新しい配列）。`edit/`で「グラデーションの図形」を読む唯一の述語とJSDocに書く。
    *   typedef`FillTypeOptionView`・`GradientColorView`・`FillSettingsView`（2章「オプションバーの表示」の形）を足し、`StylePanelView`に`fillSettings`を足す（`palette/OptionBarStyleGroup.js`・`palette/FillSettingsPanel.js`の同名・同じ内容の二重定義とそろえる旨）。
    *   `buildStylePanelView`：2章「オプションバーの表示」のとおり`fillSettings`を求め（非公開の関数に分けてよい）、グラデーションの図形があるときだけ`fill.colorNote`を混ざったときの規則で決める。JSDocの「読むのは…」に`fillGradient`を加える。
    *   `sampleStyleFromShape`：塗れる形のとき`fillColor`の後に`fillGradient: shape.fillGradient ?? null`を入れる。typedef`StyleApplication`に`fillGradient`（`null`＝単色にする、オブジェクト＝種類と2色を当てる図形ごとの初めの向き・範囲で置く。当てる処理は`ShapeStyleEditor.applyStyle`）を足す。
    *   `RESET_COLORS_STYLE`を`Object.freeze({ strokeColor: '#000000', fillColor: '#ffffff', fillGradient: null })`にする（JSDocに「塗りを単色の白にする（グラデーションをやめる）」）。
    *   テスト`test/edit/StylePanelRules.test.js`：今の期待値（`view`全体・`sampleStyleFromShape`）に新しいキーを足す。足すケース：選んでいない（単色が押し込み・線形と円形と色の欄が押せない）、開いた線だけ（全部押せない）、単色だけ（`'solid'`・色の欄は押せない・`swatchGradient: null`・`opensPanel: false`）、線形だけ（`'linear'`・色・`opensPanel: true`）、線形と円形（`value: null`）、色がそろわない（`'mixed'`）、読めない色（`'unsupported'`）、単色とグラデーションが混ざる（`fill.colorNote: 'mixed'`・見本は一番手前のグラデーション）、複合パスの一番下の図形（`fillableShapes`を渡す）。`selectFillGradientShapes`。`sampleStyleFromShape`がグラデーションの手本で`fillGradient`を入れ、塗れない形では入れない。`RESET_COLORS_STYLE`の値。

*   **実施結果（タスク20）** :
    *   `js/edit/StylePanelRules.js`：`FillGradientRules`の`readFillType`・`readGradientStartColor`・`readGradientEndColor`をimport（責務定義更新）。`selectFillGradientShapes`（公開）、typedef`FillTypeOptionView`・`GradientColorView`・`FillSettingsView`と`StylePanelView.fillSettings`、非公開の`buildGradientColorView`・`buildFillSettingsView`・`resolveGradientFillNote`を追加し、`buildStylePanelView`が`fillSettings`を返し、グラデーションの図形があるときだけ`fill.colorNote`を混ざったときの規則で上書き。`sampleStyleFromShape`は塗れる形で`fillGradient`（`?? null`）を入れ、`StyleApplication`に`fillGradient`を追加。`RESET_COLORS_STYLE`に`fillGradient: null`。`test/edit/StylePanelRules.test.js`を更新（既存期待値にキー追加・新ケース追加）。`node --test`全件合格（5062件）、`node tools/check-rules.js`合格。
    *   補足：選んでいないときの`fillSettings`の色の欄の控えの色は`fill.color`（直前に使った値の塗りの色の変換結果）。

### タスク21: 塗りの種類の切り替え（`ShapeStyleEditor.setFillType`）と外枠の依存の注入
*   **指示** :
    *   `ShapeStyleEditor`：2章「編集の操作」のとおり、コンストラクタの`deps.measureGeometryBounds`、非公開の`#fillExtentBounds(shape)`（複合パスの一番下の図形なら複合パスの中の図形すべて、それ以外はその図形1つの外枠。`mapCompoundsByShape(model.getCompoundPaths())`で引く）、`setFillType(type)`を足す。`setFillType`は図形ごとに`planFillTypeChange(shape.fillColor, shape.fillGradient, type, this.#fillExtentBounds(shape), 控えの色)`を求め、`null`でない結果を図形のキーへ詰め替える（`gradient`→`fillGradient`、`color`を持つときだけ→`fillColor`）。図形のプロパティ名を知るのは本クラスで、`FillGradientRules`には図形のキーを渡さない。`COLOR_ITEMS`・`applyStyle`はこのタスクでは変えない。
    *   JSDoc：先頭の責務定義に塗りの種類の切り替えを加える。クラスのJSDocの依存の制約のimportに`mapCompoundsByShape`・`./FillGradientRules.js`、読むスタイル7つ（塗りのグラデーションを加える）、塗りの種類の反映先は塗りの反映先、`setFillType`は直前に使った値を変えないことを書く。`deps.measureGeometryBounds`の型と、呼ぶのはグラデーションを置くときだけであることを書く。
    *   importに`../core/CompoundPathRules.js`の`mapCompoundsByShape`、`./FillGradientRules.js`の`isFillType`・`planFillTypeChange`。
    *   `main.js`の7.7.：`new ShapeStyleEditor({ model, editRecorder: historyManager, measureGeometryBounds: (shapes) => shapeExtentReader.getShapesGeometryBounds(shapes) })`（ほかは変えない）。
    *   テスト`test/edit/ShapeStyleEditor.fillGradient.test.js`（新規。実物の`VectorModel`・`HistoryManager`・`SnapshotAdapter`の組み合わせは今の`test/edit/ShapeStyleEditor.test.js`の作り方に合わせる。`measureGeometryBounds`は`SpriteSerializer.computeShapesGeometryBounds`を渡す）：
        *   `setFillType`：単色の四角→線形（初めの向き・範囲・2色）、→円形、線形↔円形（2色を保ち置き直す）、グラデーション→単色（始まりの色）、同じ種類は記録しない、塗りOFFの図形で種類を変えると塗りがONになる、ロック・非表示の図形を除く、開いた線だけは`false`、選んでいないときは`false`で直前に使った値が変わらない、複合パスの中の図形を選ぶと一番下の図形へ複合パス全体の外枠で置く、1回の取り消しで戻る。
        *   塗りのON/OFF：グラデーションの図形をOFF→ONでグラデーションのまま（`fillGradient`が同じ値）。
        *   今の`test/edit/ShapeStyleEditor.test.js`が変えずに全件合格すること。

*   **実施結果（タスク21）** :
    *   `js/edit/ShapeStyleEditor.js`：責務定義・クラスのJSDoc更新、import（`mapCompoundsByShape`・`isFillType`・`planFillTypeChange`）、`deps.measureGeometryBounds`、非公開`#fillExtentBounds`、`setFillType`を追加（`COLOR_ITEMS`・`applyStyle`は未変更）。`js/main.js`の`new ShapeStyleEditor`に`measureGeometryBounds`を注入。`test/edit/ShapeStyleEditor.fillGradient.test.js`を新規。`node --test`全件合格（5075件）、`node tools/check-rules.js`合格。
    *   補足：選んでいない・塗りの反映先が0のときは`false`。同じ種類は記録せず`true`。テストの`Rect`は(x1,y1,x2,y2)の引数。
    *   diff監査の修正：`ShapeStyleEditor.js`のJSDoc（クラス・`deps.measureGeometryBounds`）の「呼ぶのはグラデーションを置くときだけ」を実装どおり（種類の切り替え時は単色・同じ種類でも呼ぶ。スポイトの置き直しでも呼ぶ。`null`は図形0個のときだけ）に直した（コード不変）。

### タスク22: `D`・スポイトでグラデーションを当てる（`ShapeStyleEditor.applyStyle`）と`StyleEyedropper`のJSDoc
*   **指示** :
    *   `ShapeStyleEditor.applyStyle`：2章「編集の操作」の`applyStyle(style)`のとおり、`style`が`fillGradient`のキーを持つときの反映（`null`なら単色、オブジェクトなら図形ごとに`placeSampledFillGradient(style.fillGradient, this.#fillExtentBounds(shape))`、`style.fillColor`が文字列なら図形と直前に使った値の`fillColor`を`readGradientStartColor(style.fillGradient)`にする）と、受理の判定に`fillGradient`を加える。ほかの項目は今のまま、1件の編集操作・`updateNewShapeStyle`の1回にまとめる。`applyStyle`・`resetColors`のJSDoc（`D`で単色の白になる・グラデーションの手本は位置を写さず置き直す）を直す。importに`./FillGradientRules.js`の`placeSampledFillGradient`・`readGradientStartColor`を足す。
    *   `StyleEyedropper.js`：クラスのJSDocの「取り込む項目」に「塗れる手本のグラデーション（`fillGradient`）。手本の種類と2色を当てる図形ごとの初めの向き・範囲で置く（位置は写さない。`applyStyle`）。複合パスは`compound.style`の`fillGradient`」を1行。コードは変えない。
    *   テスト`test/edit/ShapeStyleEditor.fillGradient.test.js`（更新：ケースを足す）：
        *   `resetColors`：グラデーションの図形が単色の白になる。
        *   `applyStyle`：グラデーションの手本の値（`sampleStyleFromShape`の結果）を大きさの違う2つの図形へ当てると、種類と2色が同じでそれぞれの外枠の初めの向き・範囲になり、図形と直前に使った値の`fillColor`が始まりの色になる。単色の手本で単色になる。塗りOFFのグラデーションの手本では塗りOFF。
        *   今の`test/edit/ShapeStyleEditor.test.js`が変えずに全件合格すること。
    *   `test/edit/StyleEyedropper.test.js`：グラデーションの図形と、グラデーションの一番下の図形を持つ複合パスの中の図形を手本にしたスポイトのケース（実物の`ShapeStyleEditor`を使うケースでは`measureGeometryBounds`を渡す）。

*   **実施結果（タスク22）** :
    *   `js/edit/ShapeStyleEditor.js`：`applyStyle`が`fillGradient`のキーを受理（`null`＝塗りの反映先を単色に、オブジェクト＝図形ごとに`placeSampledFillGradient(手本, #fillExtentBounds(shape))`。`fillColor`が文字列なら図形と直前に使った値の`fillColor`を`readGradientStartColor`に）。受理の判定に加え、`applyStyle`・`resetColors`のJSDocを更新。importに`placeSampledFillGradient`・`readGradientStartColor`。`js/edit/StyleEyedropper.js`のクラスJSDocに1行追記（コード不変）。
    *   `measureGeometryBounds`のJSDoc（クラス・`deps`）の「塗りの種類を切り替えるときと、スポイトでグラデーションを置き直すときだけ」は、実装（`applyStyle`はオブジェクトのときだけ呼ぶ。`null`の`D`は呼ばない）と合っているため変更なし。
    *   テスト：`test/edit/ShapeStyleEditor.fillGradient.test.js`に4件、`test/edit/StyleEyedropper.test.js`に3件を追加（`setupReal`に`measureGeometryBounds`・`getCompoundPaths`を注入）。`node --test`全件合格（5082件）、`node tools/check-rules.js`合格。

### タスク23: グラデーションの色の開いた記録（`ShapeStyleEditor`の`COLOR_ITEMS`の作り替え）
*   **指示** :
    *   `ShapeStyleEditor`：2章「編集の操作」の「カラーピッカーの開いた記録」のとおり、`COLOR_ITEMS`を表の各項目を関数で持つ形に作り替えて`gradientStart`・`gradientEnd`を足し、`beginColorEdit`・`previewColorEdit`・`commitColorEdit`・`cancelColorEdit`・`#restoreColorEdit`・`#finishColorEdit`を表の関数で書き直す（線・塗りの振る舞いは変えない）。`COLOR_ITEMS`のグラデーションの項目の`styleOf`・`restoreStyleOf`が図形のキー（`fillGradient`）へ詰め替える（`replaceGradientStopColor`の戻り値はグラデーションの値だけ）。
    *   JSDoc：先頭の責務定義にグラデーションの色の開いた記録を加える。typedef`ColorEditSession`（`entries`の`original`の型・`originalNewStyle`と`originalRemembered`が`null`になりうること）、`COLOR_ITEMS`の表の各関数、クラスのJSDocのグラデーションの色の欄の反映先と、直前に使った値を変えないもの（グラデーションの色）を書く。
    *   importに`./StylePanelRules.js`の`selectFillGradientShapes`、`./FillGradientRules.js`の`readGradientEndColor`・`replaceGradientStopColor`を足す（`readGradientStartColor`はタスク22で足したもの）。
    *   テスト`test/edit/ShapeStyleEditor.fillGradient.test.js`（更新：ケースを足す）：
        *   グラデーションの色：`beginColorEdit('gradientStart')`が始まりの色を返し、`previewColorEdit`で図形の始まりの色だけが変わり（終わりの色・向き・範囲はそのまま）、`commitColorEdit`で1件・取り消しで戻る、`cancelColorEdit`で元に戻り記録しない、直前に使った値は変わらない、グラデーションの図形が無い・選んでいないときは`null`で開けない、色がそろわないときの［OK］で揃う。`'gradientEnd'`も同じ。
        *   今の`test/edit/ShapeStyleEditor.test.js`が変えずに全件合格すること（線・塗りの開いた記録の振る舞いが変わらない）。

*   **実施結果（タスク23）** :
    *   `js/edit/ShapeStyleEditor.js`：`COLOR_ITEMS`を各項目が関数（`original`・`readColor`・`styleOf`・`restoreStyleOf`・`selectTargets`・`viewOf`）と値（`newShapeStyle`・`rememberKey`・`shapeKey`・`requiresTargets`）を持つ形に作り替え、`gradientStart`・`gradientEnd`を追加。`beginColorEdit`・`previewColorEdit`・`#restoreColorEdit`・`#finishColorEdit`を表の関数で書き直し、`applyStyle`・`#setEnabled`は`shapeKey`・`newShapeStyle.enabledKey`を読む形に直した。責務定義・typedef`ColorEditSession`・表・クラスのJSDocを更新、importに`selectFillGradientShapes`・`readGradientEndColor`・`replaceGradientStopColor`。
    *   `test/edit/ShapeStyleEditor.fillGradient.test.js`：始まり／終わりの色それぞれで4件（開く→映す→［OK］1件・取り消し・直前に使った値不変、［キャンセル］、開けない場合、混在の［OK］で揃う）を追加。`node --test`全件合格（5090件、既存の線・塗りのテストは無変更）、`node tools/check-rules.js`合格。
    *   補足：開けない条件は`requiresTargets`が真なら反映先0個、偽なら従来どおり（選んでいて反映先が0個）。混在の揃えは`readColor(original)`が文字列の図形だけに`styleOf`を当てる。

### タスク24: グラデーションの決まりの一致テストを置く（`FillGradient.agreement.test.js`）
*   **指示** :
    *   `test/shapes/FillGradient.agreement.test.js`（新規）：2章「グラデーションの決まりの置き場」の「一致の確かめ」の①②。テストは公開の口だけから書く（テストのための`export`は足さない）。
        *   ①受理する形・しない形の表（タスク1のテストと同じ代表）を1か所に置き、各値について`isFillGradient(value)`と`readElementFillGradient(value) !== null`が同じ、書き出したJSの`draw`（四角1つの描画要素の`fillGradient`に値を入れ、`createLinearGradient`・`createRadialGradient`が呼ばれるか）が同じであること。
        *   ②種類の候補の表（`'solid'`・`'linear'`・`'radial'`・`'conic'`・`'Linear'`・`''`・`null`・`undefined`・`1`）を1か所に置き、`'solid'`以外の各候補`v`について、`isFillType(v)`と`isFillGradient(正しい線形の値の type を v に替えた値)`が同じであること、`isFillType('solid')`が真であること（`edit/FillGradientRules.js`の種類の一覧が`shapes/FillGradient.js`の種類の一覧に`'solid'`を加えたものであることを、公開の口で確かめる）。
        *   ③`edit/FillGradientRules.js`が作る値をすべて`isFillGradient`が受理すること：`planFillTypeChange`で単色→線形・単色→円形・線形→円形・円形→線形（幅・高さ0の外枠を含む）とした結果の`gradient`、`replaceGradientStopColor`（`'start'`・`'end'`）、`placeSampledFillGradient`（線形・円形の手本）の結果。
    *   `FillGradient.js`の先頭のJSDocの写しの一覧に一致テストの名前を書き足す（`StrokeCapJoin.js`と同じ形）。

    *   実施内容（完了）：`test/shapes/FillGradient.agreement.test.js`（新規）に①受理表（`isFillGradient`・`readElementFillGradient`・書き出したJSの`draw`が`createLinearGradient`／`createRadialGradient`を呼ぶか）、②種類の候補表（`isFillType`と`isFillGradient`の種類の一致、`'solid'`）、③`planFillTypeChange`・`replaceGradientStopColor`・`placeSampledFillGradient`の結果を`isFillGradient`が受理することを置いた。`js/shapes/FillGradient.js`の先頭JSDocの写しの一覧に一致テストの名前を1行足した。`node --test`全件合格（5095件）、`node tools/check-rules.js`合格。
    *   注意：「平行な軸」は`isFillGradient`・`readElementFillGradient`は受理するが、書き出したJSの`draw`は行列式0で始まりの色の単色に落とす（設計どおり）ので、描きの確認ではグラデーションを作らないことを期待値にしている。

### タスク25: 塗りの設定の小パネルの部品`palette/FillSettingsPanel.js`を作る
*   **指示** :
    *   先頭の責務定義：2章「参照する責務」の予定の責務定義のとおり。クラスのJSDocに構成・開閉の状態・押下と覆い・`Esc`・キーの扱いを`StrokeSettingsPanel`と同じ形で書き、違う所を書く：
        *   要素：`hostElement`（`header#toolbar`）の中の`#option-fill-settings`（開閉のボタン）・`#fill-settings-panel`（小パネル）・`#fill-settings-backdrop`（覆い）・小パネルの中の`button[data-fill-type]`（3つ）・`#fill-gradient-start`／`#fill-gradient-start-swatch`／`#fill-gradient-start-frame`・`#fill-gradient-end`／`-swatch`／`-frame`。欠ければ`console.warn`して配線しない。
        *   開閉：開くと小パネルと覆いの`hidden`を外し、`hostElement`へ`is-fill-settings-open`、ボタンの`aria-expanded="true"`。閉じるとき小パネルの中のフォーカスを`blur()`。種類のボタン・色の欄を押しても閉じない。公開メソッド`open()`（塗りの色の欄から開くため）・`close()`（開いていたか）・`setVisible(visible)`（`true`以外で閉じる）。
        *   `Esc`：`document`のcaptureの`keydown`。開いていない・`event.defaultPrevented`・`event.target`が`<dialog>`の中（`closest('dialog')`）・`isComposing`・`Escape`以外は何もしない。それ以外は`preventDefault()`・`stopPropagation()`して閉じる（カラーピッカーが開いている間は閉じない理由を書く）。
        *   `render(view)`（`FillSettingsView`。`palette/`の同名typedefを`edit/StylePanelRules.js`の二重定義として書く）：種類のボタンの`aria-pressed`（`view.type.value`と`data-fill-type`が同じなら`"true"`）と`disabled`（`view.type.disabled[種類] === true`）、色の欄は見本の`style.backgroundColor`・ボタンの`disabled`・包む要素の`data-color-note`・ボタンの`title`（「始まりの色」「終わりの色」に、混在は「（混在）」、表示できない色は「（表示できない色）」。文言の表はこのファイルの1か所）。配線されていなければ何もしない。
        *   コールバック`actions`：`onTypeSelect(type)`（種類のボタンの`click`で`data-fill-type`）・`onColorOpen(target, anchorElement)`（`target`は`'gradientStart'`・`'gradientEnd'`）。どちらかが関数でなければ`Error`。
    *   importを持たない。まだどこからも使わない（テストは置かない。開発資料の「自動テスト」の項）。

*   **実施結果（タスク25）** :
    *   `js/palette/FillSettingsPanel.js`（新規）：責務定義・typedef（`FillTypeOptionView`・`GradientColorView`・`FillSettingsView`・`FillSettingsPanelActions`）・クラスのJSDoc（構成・開閉・押下と覆い・`Esc`・キー・色の欄の表示）。`open()`・`close()`・`setVisible()`・`render(view)`。`Esc`は開いていない・`defaultPrevented`・`<dialog>`内・`isComposing`・`Escape`以外は何もしない。`title`の文言表は`COLOR_TITLE_TEXT`の1か所。importなし。
    *   `node --test`全件合格、`node tools/check-rules.js`合格（下記の実行結果を参照）。
    *   補足：`render`は`view.startColor`／`endColor`の`color`が文字列のときだけ見本の色を当てる。色の欄の`view`が無ければボタンは`disabled`。`FillSettingsColorNote`の型名は本ファイル内の補助（`OptionBarStyleGroup`の`OptionBarColorNote`と同じ内容）。

### タスク26: 画面に塗りの設定の小パネルを出し、塗りの色の欄の見本と押下をグラデーションに合わせる（`index.html`・`OptionBarStyleGroup`・`main.js`）
*   **指示** :
    *   `index.html`：
        *   `#stroke-settings-backdrop`の隣に`<div id="fill-settings-backdrop" class="fill-settings-backdrop" hidden></div>`。
        *   `#option-fill-color-frame`の直後に`<span class="fill-settings">`：ボタン`<button type="button" id="option-fill-settings" class="tool-btn icon-btn" title="塗りの設定" aria-expanded="false" aria-haspopup="true">▦</button>`と小パネル`<div id="fill-settings-panel" class="fill-settings-panel" hidden>`（中身の構成・部品と`main.js`の役割を書いたHTMLコメント、「塗りの種類」の見出しと3つのボタン`data-fill-type="solid|linear|radial"`（`class="tool-btn icon-btn"`・`aria-pressed="false"`・`title`と仮のアイコンは2章のとおり）、「グラデーションの色」の見出しと2つの色の欄（今の色の欄と同じ構造で`id`は`fill-gradient-start-frame`／`fill-gradient-start`／`fill-gradient-start-swatch`と`end`））。
        *   CSS：線の設定の小パネルの規則（`.stroke-settings`・`.stroke-settings-panel`・`[hidden]`・`.stroke-settings-buttons`・`.stroke-settings-backdrop`・`[hidden]`・`.toolbar.is-stroke-settings-open`・`#option-stroke-settings[aria-expanded="true"]`）のセレクタに`.fill-settings…`の対応するセレクタを並べ（見出し・欄の並びのクラスは`stroke-settings-section`・`stroke-settings-heading`・`stroke-settings-buttons`を使い回してよい）、直前のCSSコメントに塗りの設定の小パネルも同じ規則であることを書く。色の値・寸法の値は足さない。
    *   `OptionBarStyleGroup`：
        *   コンストラクタの必須コールバックに`onFillSettingsOpen`（引数なし）を足す（typedef`OptionBarStyleGroupActions`）。
        *   塗りの色の欄の`click`：最後に表示した内容（`#lastView`）の`fillSettings?.opensPanel === true`なら`actions.onFillSettingsOpen()`、それ以外は今のとおり`actions.onColorOpen('fill', element)`。
        *   `render`：塗りの色の欄の見本を2章「要件1」のとおり（`swatchGradient`があれば`backgroundColor = 'transparent'`・`backgroundImage`、無ければ`backgroundImage = ''`・今のとおり`backgroundColor`）。線の色の欄は今のまま。
        *   typedef`StylePanelView`に`fillSettings`（本部品が読むのは`swatchGradient`・`opensPanel`だけ）を足し、クラスのJSDocの表示の規則に塗りの色の欄の見本と押下の振り分けを書く。
    *   `main.js`：
        *   import`FillSettingsPanel`。
        *   7.7.：`fillSettingsPanel = new FillSettingsPanel(document.getElementById('toolbar'), { onTypeSelect: (type) => shapeStyleEditor.setFillType(type), onColorOpen: (target, anchorElement) => openStyleColorPicker(target, anchorElement) })`。`OptionBarStyleGroup`のコールバックに`onFillSettingsOpen: () => { strokeSettingsPanel.close(); fillSettingsPanel.open(); }`（生成の順に合わせて関数の中で参照する）。`openStyleColorPicker`のJSDocの`target`に`'gradientStart'`・`'gradientEnd'`を加える。`syncOptionBarStyleGroup`に`fillSettingsPanel.render(view.fillSettings)`、`syncOptionBarGroupVisibility`に`fillSettingsPanel.setVisible(visibility.style)`を足し、それぞれのJSDoc・ブロックのコメントを直す。
    *   テストは置かない。`node --test`の全件合格と`node tools/check-rules.js`を確かめる。

*   **実施結果（タスク26）** :
    *   `index.html`：`#fill-settings-backdrop`、`#option-fill-color-frame`直後の`<span class="fill-settings">`（`#option-fill-settings`・`#fill-settings-panel`・種類の3ボタン・グラデーションの色の2欄）を追加。CSSは線の設定の小パネルの各規則のセレクタに`.fill-settings…`・`.toolbar.is-fill-settings-open`・`#option-fill-settings[aria-expanded="true"]`を並べ、CSSコメント・HTMLコメントに塗りの設定の小パネルも同じ規則であることを追記（色・寸法の値は足していない）。
    *   `js/palette/OptionBarStyleGroup.js`：必須コールバックに`onFillSettingsOpen`、塗りの色の欄の`click`を`#lastView.fillSettings?.opensPanel === true`で振り分け、`render`で`swatchGradient`を見本へ（`#renderFillSwatchGradient`）。typedef・クラスのJSDocを更新。
    *   `js/main.js`：import`FillSettingsPanel`、7.7.に生成（`onTypeSelect`→`setFillType`、`onColorOpen`→`openStyleColorPicker`）、`onFillSettingsOpen`（線の小パネルを閉じて開く）、`syncOptionBarStyleGroup`に`render`、`syncOptionBarGroupVisibility`に`setVisible`、`openStyleColorPicker`のJSDocの`target`を更新。
    *   読み合わせ：`FillSettingsPanel`が探すid（`#option-fill-settings`・`#fill-settings-panel`・`#fill-settings-backdrop`・`#fill-gradient-start|end`・`-swatch`・`-frame`・`button[data-fill-type]`）はHTMLに実在。`node --test`全件合格（5095件）、`node tools/check-rules.js`合格。
    *   補足：`fillSettings`が無い`view`でも例外にならないよう`?.`で読む。押下の振り分けは`target === 'fill'`のときだけ。

### タスク27: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **指示** :
    *   2章「開発資料の更新予定」の各項目（と各タスクで追記された項目）を、資料冒頭の記載基準に従って反映する。`import-rules`の表は変えない。

*   **実施結果（タスク27）** :
    *   `PROJECT_ARCHITECTURE.md`：1章`shapes/`の行に`FillGradient`、`edit/`の行のスタイルを7つ（塗りのグラデーションを追加）、`edit/`内のimportの項に`FillGradientRules`→`ColorRules`・`StylePanelRules`→`FillGradientRules`、2章に`FillGradient.js`・`FillGradientRules.js`の持ち主の2行、3章「無い機能・やらないこと」のグラデーションの行を今の事実に直した。`import-rules`の表は変えていない。各タスクで追記された更新予定は無し。

## 5. 懸念事項・要確認ポイント
*   **幅・高さが0の図形の初めの向き・範囲（要件2で計画に任された点）**：線を含まない外枠の幅か高さが0の塗れる図形は面積が0で塗りが見えないため、値が潰れないことだけを決めた（線形の幅0は長さ1、円形の半径0は1）。その後に頂点を動かして形を広げても、グラデーションはこの小さな値のまま残る（頂点の編集でグラデーションは動かない、の要件どおり）。種類のボタンを押し直す（単色→線形）と今の外枠で置き直せる。
*   **潰れたグラデーションの描き方**：拡大縮小の倍率0などで2つの軸が平行・長さ0になった値は受理し（変形で生まれ得るため）、描くときは始まりの色の単色で塗る（Canvasは逆行列の無い変換では塗らず、見えなくなるため）。3か所で同じ判定（`a·d − b·c`が0か有限でない）にする。
*   **読めない色の`addColorStop`**：Canvasの`addColorStop`は読めない色で例外を投げる（`fillStyle`への代入は無視される）。色の文字列の中身は検証しない約束なので、3か所とも1つずつ`try`で囲んで飛ばす（全部飛ぶと透明になる）。エディタの描画が止まらないことを優先した。
*   **種類を選ぶと塗りがONになる（計画で決めたこと）**：塗りOFFの図形で塗りの設定の種類のボタンを（今と違う種類に）押すと、`fillColor`に始まりの色が入り塗りONになる。押しても見た目が変わらない、を避けるため。同じ種類のボタンは塗りOFFでも何もしない。この振る舞いはテストプレイで発注者に確認してほしい。
*   **混ざったときの見本（計画で決めたこと）**：反映先にグラデーションの図形が1つでもあれば、オプションバーの塗りの色の欄は一番手前のグラデーションの図形の2色の見本を出し、単色が混ざる・グラデーションがそろわないときは今の混在の覆いと斜線を重ねる。押すと塗りの設定の小パネルが開く（単色の図形の色を変えるには、グラデーションの図形を選びから外すか、小パネルで単色にする）。
*   **グラデーションの色は直前に使った値を変えない**：始まり・終わりの色の欄の変更は直前に使った値に入れない（直前に使った値は単色だけ。要件4）。スポイトだけは要件どおり手本の始まりの色を直前に使った値の塗りの色にする。
*   **`fillColor`の色とグラデーション**：グラデーションの間の`fillColor`の色は描かず、グラデーションの色とそろえない（そろえる決まりを持つと、読み込んだデータでも崩れ得るため）。単色に戻すときは始まりの色を入れる。書き出したJSを古い読み手（エンジン）が読むと`fillColor`の単色で描く。エンジンへの連絡はPhase 15-06でまとめて行う（REQのとおり）。
*   **複合パスのグラデーションの置き場**：複合パスのグラデーションは一番下の図形の`fillGradient`に、複合パス全体の外枠で置く。複合パスをやめると、一番下の図形はその値（複合パス全体に合わせた位置）のまま単独で描かれる（置き直さない）。
*   **色の並びは2つだけ受理**：3色以上・位置の違う並びは読み飛ばし（作業データ）・単色（描画要素）になる。増やすときは`isFillGradient`と写し（`readElementFillGradient`・`DRAW_SOURCE`）・UIを直す。
*   **カラーピッカーと小パネルの`Esc`**：カラーピッカーの部品も`document`のcaptureで`Esc`を受ける。小パネルの部品は`event.target`が`<dialog>`の中・`defaultPrevented`なら何もしないので、カラーピッカーの`Esc`では小パネルは閉じない（開いたまま）。テストプレイで、カラーピッカーの［OK］・［キャンセル］・`Esc`・`Enter`の後に小パネルが開いたままで、もう一度`Esc`で小パネルが閉じることを確かめてほしい。
*   **1280px幅**：オプションバーのスタイルのまとまりにボタンが1つ（32px）増える。1280px幅でオプションバーが1行に収まること、小パネルが画面の中に収まることは自動テストで確かめられず、テストプレイで見る（収まらないときは別のInterruptで寸法を相談する）。
*   **描画の目視の確認**：線形・円形の見た目（左が始まりの色、円形は外枠の角で終わりの色）、アルファ付きの色で後ろが透けること、縦横の比を変えた拡大縮小・回転・反転の後に円形が傾いた楕円になり線形の色の等しい線が形と一緒に傾くこと、頂点を動かしてもグラデーションが動かないこと、サムネイル・書き出したJSの`draw`・PNG出力・保存して開き直し・書き出したJSを開き直したときに同じに見えること、線の見た目が変わらないこと、ハンドル・ホバーの強調・選択の枠の見た目が変わらないこと（グラデーションの塗りの後に変換・`fillStyle`が残らないこと）、仮のアイコン（`▦`・`■`・`線`・`円`）と押せない見た目は、テストプレイで見る。
*   **計画時に【関係する範囲】の外で読んだもの**：`_log/res/261205_1338_RES_Phase15-03_Stroke_Cap_Join.md`の1〜3章と4章のタスク1・21と5章（REQの指示「線の端と角の表と比べる」ため・4章の書き方をそろえるため）、`js/palette/ColorPickerDialog.js`のクラスのJSDocの「キーの扱い」と`#handleKeyDown`（関係しないとされた部品だが、小パネルの`Esc`とカラーピッカーの`Esc`がぶつかるかの確認のため。変えない）、`js/edit/SnapshotAdapter.js`・`js/core/HistoryManager.js`の`serialize`・`JSON.stringify`の使い方（grep。取り消しのスナップショットにグラデーションが入るかの確認）、`js/core/VectorModel.js`の`moveShapes`・`moveShapesBy`と`js/edit/ShapeInserter.js`の`translate`（grep。平行移動の経路の確認）、`tools/check-rules.js`の先頭（新しいファイル・importが検査を通るかの確認）、`index.html`の`.icon-btn`・`.option-color-swatch`のCSS（ボタンの幅・見本の作りの確認）、`test/`の該当ファイルの期待値の書き方（grep。加えるキーで直す必要のある期待値の確認）。
*   **（タスク26）画面の目視確認**：塗りの設定の小パネルの位置・重なり（線の設定の小パネルと同じ規則）、塗りの色の欄の見本（グラデーションの図形で2色の見本、混在で覆いと斜線）、グラデーションの図形を選んだときに塗りの色の欄を押すと線の設定の小パネルが閉じて塗りの設定の小パネルが開くこと、仮のアイコン`▦`・`■`・`線`・`円`を、テストプレイで見る。開発資料への追加の更新予定は無し（`index.html`・`main.js`の配線は2章の更新予定のとおり）。
*   **`CompoundPathRenderer`は値を検証しない**：`style.fillGradient`（一番下の図形が受理した値）をそのまま描く。`style`を手で組み立てた場合に形の崩れた値があると例外になり得る（今の`strokeCap`の扱いと同じく、受理は図形のコンストラクタが受け持つ）。
*   **（通しの監査の指摘による修正）**：塗りの設定の表示の型（`fillSettings`）の「二重定義」の注記が実態（palette/側は読むキーだけの部分型）と食い違っていたため、`js/edit/StylePanelRules.js`・`js/palette/FillSettingsPanel.js`・`js/palette/OptionBarStyleGroup.js`のコメントを直し、`StylePanelRules.js`の`swatchGradient.type`の型を`'linear'|'radial'`にそろえた（コメントのみ。コードの動きは変えていない）。

*   **テストプレイ**：発注者が確認し OK（2026-12-05）。塗りOFFの図形で種類のボタンを押すと塗りがONになる振る舞いも、このままでよい。
