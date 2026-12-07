# RES: 作業計画・作業レポート (Phase 16-02) : フォルダの不透明度
* 参照元REQ: `./_log/req/261206_2109_REQ_Phase16-02_Folder_Opacity.md`

## 1. 作業目的
フォルダごとに不透明度（0〜100%の整数）を持たせ、中の図形どうしの重なりを含めてフォルダ全体を1枚の絵としてまとめて薄く描けるようにする。値はアイテムの属性（図形の行と同じキー`opacity`）としてフォルダの行に持たせ、「図形」パネルの今の不透明度の欄で、選んでいるまとまり（選んでいるフォルダはフォルダの値、選んでいるフォルダの中に無い選ばれている図形は図形の値）を変えられるようにする。描き方は`core/OpacityLayerRenderer.js`の`drawWithOpacity`を入れ子で使い、エディタのキャンバス・書き出したJSの`draw`・PNG出力・開き直し（作業データ・描画要素から）のどれでも同じに見えるようにする。作業データ・書き出し形式とも版7のまま、キー・要素の追加で表す。不透明度100%のフォルダだけの絵は、描く命令の並び・描画要素とも今と同じにする。

## 2. アーキテクチャ設計

### 最初に決めること1：描く単位の入れ子の作り方
**`CompoundPathRules.buildDrawUnits(shapes, compoundPaths, groupLayers)`に第3引数（不透明度が100%未満で効いているフォルダの並び）を足し、描く単位を入れ子にする。** 新しい描く単位の種類`group`（`{kind: 'group', groupId, opacity, shapes, units}`）が、中の描く単位（図形1つ・複合パス1つ・内側の`group`）を`units`に入れ子で持つ。第3引数は`ShapeOpacityRules.listGroupOpacityLayers(items)`が作り、`VectorModel.getGroupOpacityLayers()`（照会）→`main.js`の`renderCurrentState`→`CanvasManager.render`の`state.groupLayers`で渡る（今の`compoundPaths`と同じ道）。`SpriteSerializer.serialize`も同じ3つの値で`buildDrawUnits`を呼ぶ。

| 比べた案 | 採らなかった理由／採った理由 |
| --- | --- |
| ①アイテムの入れ子（`items`）をそのまま`CanvasManager`に渡し、描くときにたどる | レンダラーが表示・複合パス・効く値の規則を読んで判定することになり（状態は持たなくても規則を持つ）、書き出し（`SpriteSerializer`）も同じたどり方を別に書くことになる。採らない |
| ②描く単位は平らなまま、各単位に「外のフォルダの並び」を付け、描く側で開く・閉じるを数える | 入れ子の開け閉めの計算がレンダラー（`CanvasManager`）と書き出したJSの`draw`の両方に入り、命令の並びをそろえるのが難しい。採らない |
| ③（採る）規則が入れ子の描く単位を作り、描く側は再帰で描くだけ | 入れ子を作るのは規則の1か所（`buildDrawUnits`）で、エディタと書き出しが同じ単位の木を使うので、命令の並びが作りからそろう。不透明度100%のフォルダ・空のフォルダ・中がすべて隠れたフォルダは`group`の単位にならないので、今の命令の並びのまま・画面外のキャンバスも作らない。レンダラーは`VectorModel`・アイテムを持たず、照会の結果（`groupLayers`）を引数で受けるだけ |

*   **`groupLayers`（`GroupLayer[]`。typedefは`CompoundPathRules`に置く）**：`{ groupId, opacity（0〜99）, shapes（中の見えている図形。描画順。1つ以上。内側のフォルダ・複合パスの中を含む） }`。前順（外のフォルダが先）。`listGroupOpacityLayers`の決まり：入れ子を前順にたどり、隠れているフォルダ（`ItemStateRules`の`hidden`）はその下ごと飛ばす。フォルダの`readItemOpacity`が100未満で、中の見えている図形が1つ以上なら1つ入れる。複合パスのフォルダ（`isCompoundGroup`）は、ほかのフォルダと同じ条件（`readItemOpacity`が100未満で中の見えている図形が1つ以上）で自分を入れる（その中へは進まない。複合パスのフォルダにも不透明度が効き、複合パス全体がまとめて薄くなる。複合パスの中のフォルダ・図形の不透明度は効かない。値は保つ）。表示のほかロックには依らない。
*   **入れ子（typedef `GroupLayer`・描く単位の種類`group`）を`CompoundPathRules`に置く理由**：描く単位（`DrawUnit`・`DRAW_UNIT_KIND`・`buildDrawUnits`）の持ち主がすでに`CompoundPathRules`で、`group`の単位はその種類の1つとして同じ`buildDrawUnits`が作るため。`ShapeOpacityRules`は`CompoundPathRules`を import している（`isCompoundGroup`）ので、`GroupLayer`を`ShapeOpacityRules`に置いて`CompoundPathRules`から参照すると規則どうしの一方向が逆になり置けない。描く単位を新しいファイル（例：`DrawUnitRules`）に分けることもしない：分けると`buildDrawUnits`・`DRAW_UNIT_KIND`・`DrawUnit`の移動と、呼び出し元（`CanvasManager`・`SpriteSerializer`・既存のテスト）のimportの書き換え・開発資料のimportの向きの変更が要り、フォルダの不透明度の追加とは関係の無い変更が増えるため（複合パスの単位も描く単位の一部なので、今の置き場のまま種類を足す）。`CompoundPathRules`の先頭の責務定義の「描く単位」に「（フォルダの不透明度の入れ子を含む）」を足して置き場を示す。
*   **`buildDrawUnits`の入れ子の作り方**：図形→その図形を含む`GroupLayer`の並び（外→内。`groupLayers`の順に足していけば外→内になる）を作る。単位の木の根の並びと、開いている`group`の積み（スタック）を持ち、描画順に図形をたどる（複合パスは今どおり最初の中の図形の位置に1つ、2回目以降は飛ばす）。図形（複合パスなら最初に出会った中の図形）ごとに、その図形の並びと積みの共通の先頭の長さまで積みを戻し、足りない`group`を外から順に開いて（今の積みの一番上の`units`に足して積む）、積みの一番上の`units`に図形・複合パスの単位を足す。前提（JSDocに書く）：`groupLayers`は`listGroupOpacityLayers`の結果（前順。1つの`GroupLayer`の`shapes`は`shapes`の並びの中で連続し、内側の`GroupLayer`の`shapes`は外側のものに含まれ、複合パスの中の図形は1つの`GroupLayer`にすべて入るか1つも入らない）。`groupLayers`が空（省略）なら今と同じ平らな単位を返す。
*   **`group`の単位の`shapes`**：その`GroupLayer`の`shapes`（中の葉の図形すべて。描画順）。ホバーの強調・アウトライン表示の描き方と外枠の求め方が使う（どの単位も`shapes`を持つ形にそろえる）。
*   **描き方（新規`core/DrawUnitRenderer.js`の`drawUnit(ctx, unit, { shapeOpacities, measureShapeBounds, measureGroupBounds })`）**：図形1つ→`drawWithOpacity(ctx, shapeOpacities.get(shape), () => measureShapeBounds(shape), (t) => shape.draw(t))`（今の`CanvasManager`のまま）、複合パス→`drawCompoundPath(ctx, unit)`（今のまま）、`group`→`drawWithOpacity(ctx, unit.opacity, () => measureGroupBounds(unit), (t) => { unit.unitsを順にdrawUnit(t, 子, 同じ引数) })`。決まりを書き写さず`drawWithOpacity`を入れ子で呼ぶだけ（中に100%未満のフォルダ・図形があれば、画面外のキャンバスの中でまた同じ描き方になる）。
    *   `CanvasManager`から分ける理由：入れ子を描く手順は、書き出したJSの`draw`の`drawElements`・`drawElement`（`group`）の対になる1つの手順で、`CanvasManager`のフレームの描画（背景・グリッド・ハンドル・外枠）とは関心が別のため。`CompoundPathRenderer`・`ThumbnailRenderer`の前例と同じく、偽の`ctx`で書き出したJSとの命令の一致を確かめられる（`CanvasManager`はDOMに依存しテストを置かない）。`CanvasManager`は`drawCompoundPath`・`drawWithOpacity`を直接呼ばなくなり、`drawUnit`だけを呼ぶ。
*   **`CanvasManager.render`の描く単位ごとの流れ**：いちばん外の単位ごとに、アウトライン表示なら`unit.shapes`の図形ごとに`drawOutline`（不透明度をかけない。今と同じ並び）＋ホバー中の図形の`drawHover`、そうでなければ`drawUnit(this.ctx, unit, …)`の後に`unit.shapes`のうちホバー中の図形の`drawHover`。`group`の単位が無いとき、命令の並びは今と同じ（図形1つの単位・複合パスの単位の描き方とホバーの位置が今と同じ）。`group`の単位では、中の図形のホバーの強調はまとめて重ねた後（その単位の上）に描く（ホバーの強調を薄くしないため）。
*   **`group`の単位の外枠（画面外のキャンバスの範囲）**：`measureGroupBounds(unit)`＝`main.js`が渡す`(unit) => shapeExtentReader.getDrawUnitBounds(unit)`→新しい`SpriteSerializer.computeDrawUnitBounds(unit)`（単位の葉の描画要素＝図形は`toDrawElement()`、複合パスは`buildCompoundPathElement(unit)`、`group`は中を再帰で集めたもの、の`#computeBounds`）。書き出しの`group`要素の`layerBounds`も同じ関数で求めるので、エディタと書き出しの範囲が一致する（複合パスの中の線の太さの違う図形も、複合パスのスタイルの線で囲む）。線を含む外枠の求め方は`#computeBounds`の1か所のまま。

### 最初に決めること2：書き出し形式でのフォルダの持ち方
**不透明度が100%未満で効いているフォルダ1つを、新しい描画要素`kind: 'group'`1つで表し、中の描画要素を`elements`に入れ子で持つ。** 描く単位の`group`と1対1（`SpriteSerializer.serialize`が単位の木をそのまま要素の木にする）。

*   **キー列**：`kind, elements, opacity, layerBounds`（この順）。`elements`＝中の描画要素（図形1つの要素・`compoundPath`・内側の`group`。描画順。1つ以上）。`opacity`＝フォルダの不透明度（0〜99の整数。常に書く）。`layerBounds`＝まとめて薄く描くときの画面外のキャンバスの範囲（`computeDrawUnitBounds(unit)`＝中の葉の描画要素（入れ子の`group`の中・`compoundPath`を含む。図形1つの要素は`opacity`・`layerBounds`を足す前の要素）の`#computeBounds`）。図形1つの要素の`opacity`・`layerBounds`を最後に置く今の形に合わせ、`opacity`・`layerBounds`を最後に置く。
*   **書かないとき**：フォルダの効く値が100（キーなし）のとき、空のフォルダ・中がすべて隠れたフォルダ・隠れたフォルダ、複合パスのフォルダの中のフォルダ（効かない）。このため不透明度100%のフォルダしか無い絵の`elements`・`bounds`は今と同じ（フォルダの要素・キーを足さない）。0%のフォルダは書く（描画要素から開き直したとき値を戻すため。`draw`は0%を描かない）。
*   **複合パスのフォルダに不透明度があるとき**：中に`compoundPath`1つを持つ`group`で表す（`compoundPath`には`opacity`・`layerBounds`を足さない）。理由：(1)フォルダの不透明度の表し方が`group`の1通りになり、描く単位（`group`の単位の中に複合パスの単位）・`draw`・読み取りが同じ手順で済む。(2)`compoundPath`の今の読み方の決まり（`opacity`は無視して100%）を変えずに済む。(3)開き直して書き出し直しても同じ要素になる（下記）。
*   **最上位の`bounds`**：入れ子を平らにした葉の描画要素（図形1つの要素・`compoundPath`）だけで`#computeBounds`を求める。葉の集まりと値は今と同じなので`bounds`・PNGの範囲は変わらない。`group`は`SHAPE_RANGE_BY_KIND`に入れない（入れ物で形を持たないため。`#computeBounds`には葉だけを渡す）。
*   **読む側の決まり（`draw`・`DrawElementReader`）**：`group`の`opacity`は0〜100の整数でなければ100%（中を直接描く）。`elements`が配列でなければ何も描かない（読み取りではその要素を1件の読み飛ばし）。`layerBounds`が読めなければ`globalAlpha`だけの落とし方。古い読み手は未知の`kind`として`group`を描かない（版7はエンジンへまだ渡していないので、版7の中で足す。版は上げない）。
*   **書き出したJSの`draw`（`DRAW_SOURCE`）**：今の要素の並びのループを`drawElements(ctx, elements)`（要素ごとに`drawWithOpacity(ctx, resolveOpacity(element), () => readLayerBounds(element.layerBounds), (target) => drawElement(target, element))`。今と同じ本文）にし、`draw`はこれを`spriteData.elements`で呼ぶ。`drawElement`の先頭で`kind === 'group'`なら`drawElements(ctx, element.elements)`（配列でなければ何もしない）。`resolveOpacity`は`group`の`opacity`を図形の要素と同じ規則で読む（`compoundPath`だけが100）。エディタの`drawUnit`と同じ入れ子の`drawWithOpacity`の並びになる。100%のフォルダしか無い絵では`group`が無いので、`draw`が呼ぶ命令の並びは今と同じ。
*   **描画要素から組み立てるとき（`DrawElementReader`・`FileContentReader`・`DocumentSerializer.deserializeShapeElements`）**：新しい`DrawElementReader.toGroupLayer(element)`が`group`なら`{ opacity: resolveElementOpacity(element.opacity), elements: element.elements }`（`elements`が配列でなければ例外）、`group`でなければ`null`を返す。`deserializeShapeElements`の第5引数`toGroupLayer`で受け、`DocumentSerializer`がフォルダ（`kind: 'group'`・`opacity`・id・名前・表示・ロックなし）を組み立て、中の`elements`を同じ変換関数で再帰に読む（フォルダの語彙を知るのは`DocumentSerializer`だけ。`compoundPath`と同じ分け方）。`group`の中の`compoundPath`は、そのフォルダの中の複合パスのフォルダとして戻る（見た目は同じ。もう一度書き出すと同じ`group`＞`compoundPath`の要素になる）。`source`があるときは今どおり作業データから読む（フォルダの不透明度は作業データに入る）。

### 値が通る道筋の表（各行：値を受け継ぐ／100%にする／捨てる／触れない）

| 道筋 | 扱い | どこで・どうなるか |
| --- | --- | --- |
| アイテムの値の検証（`ItemAttributeRules.resolveItems`） | 値を受け継ぐ | フォルダの行の`opacity`も図形の行と同じ規則にする：0〜99の整数だけ残し、100・受理しない値（範囲外・整数でない・数でない）はキーを消す（100%に補う）。今の「フォルダの行は常に消す」をやめる |
| 作業データの読み書き（変換・検証。`DocumentSerializer`） | 値を受け継ぐ | フォルダの要素の`locked`の直後（`collapsed`・`compound`の前）に`opacity`（0〜99のときだけ）を書く。読むときはフォルダの要素の`opacity`をそのまま行へ写し、`resolveItems`が補う（受理しない値は100%。フォルダを読み飛ばさない）。版7のまま。版6以前は今の`MIGRATIONS[6]`がフォルダの`opacity`も除く（変更なし＝100%） |
| フォルダにまとめる（`GroupEditor.groupSelection`→`wrapUnits`） | 100%にする | 新しいフォルダは`{ kind: 'group', children: [] }`から作られ`opacity`を持たない。中に入るまとまりは自分の値を保つ。変更なし（テストで確認） |
| 空のフォルダを足す（`GroupEditor.addEmptyGroup`） | 100%にする | 同上。変更なし（テストで確認） |
| フォルダの解除（`GroupEditor.ungroupSelection`→`unwrapGroups`） | 捨てる | 解除したフォルダの行が消えるので値も消える。中身へ写さない（中身は自分の値のまま外へ出て、濃く見えるようになる）。取り消しで戻る。変更なし（JSDocに書き、テストで確認） |
| フォルダに入れる・出す・並べ替え（`ShapeOrderEditor.apply`・`moveTo`→`rearrangeItems`） | 値を受け継ぐ | アイテムを写して並べ替え、`resolveItems`が値を保つ。図形をフォルダに入れる・出すと、図形の値は変えず、外のフォルダの値の分だけ薄く・濃く見える。変更なし（テストで確認） |
| 複合パスへの切り替え・戻し（`CompoundPathEditor.toggle`→`setCompound`） | 値を受け継ぐ | `{...item}`の写しで保つ。複合パスのフォルダ自身の値は効き（まとめて薄く描く）、その中のフォルダ・図形の値は効かない（保つ）。変更なし（テストで確認） |
| 複製・コピーと貼り付け（`ClipboardController`→`DocumentSerializer`→`ShapeInserter`→`addShapesWithNewIds`） | 値を受け継ぐ | 作業データ経由。作業データに書けば変更なしで受け継ぐ（テストで確認） |
| 取り消しとやり直し（`SnapshotAdapter`→`DocumentSerializer`） | 値を受け継ぐ | 作業データ経由。値の変更が作業データに入るので、履歴の比較・記録の対象になる（テストで確認） |
| フォルダの削除（`GroupEditor.removeSelection`→`resolveRemoval`） | 捨てる | 消えたフォルダの値は消える（取り消しで戻る）。変えられない中身が残ってフォルダが残るときは、そのフォルダの値を受け継ぐ。変更なし |
| 名前の変更・表示/ロックの切り替え・折りたたみ（`applyItemRename`・`applyItemStates`・`setCollapsed`） | 値を受け継ぐ | 行を写して保つ。変更なし |
| 不透明度の欄の操作（`ShapeOpacityEditor`→`VectorModel.setItemOpacities`→`applyItemOpacities`） | 値を受け継ぐ（変える） | 選んでいるまとまりのうち変えられるフォルダはフォルダの値、外の図形は図形の値を、同じ数字にそろえる。中の図形の値は変えない |
| エディタのキャンバスの描画（`CanvasManager.render`→`DrawUnitRenderer.drawUnit`） | 値を受け継ぐ | `group`の描く単位（アウトライン表示でないとき）を`drawWithOpacity`の入れ子で描く。アウトライン表示・ホバーの強調・ハンドル・外枠・作成中の図形はかけない |
| 図形の一覧のサムネイル（`ItemListWiring`→`ThumbnailRenderer`） | 触れない | 図形の行は今どおり図形自身の効く値（`getShapeOpacities`）だけで描き、外のフォルダの値を掛けない。フォルダの行にはサムネイルを足さない。変更なし（確認のみ） |
| 書き出しの描画要素（`SpriteSerializer.serialize`） | 値を受け継ぐ | 効く値が100未満のフォルダを`group`要素にする（上の「最初に決めること2」） |
| 書き出したJSの`draw`（`CodeExporter`の`DRAW_SOURCE`） | 値を受け継ぐ | `group`要素を`drawWithOpacity`の写しの入れ子で描く |
| 描画要素からの組み立て（`DrawElementReader`・`FileContentReader`） | 値を受け継ぐ | `toGroupLayer`で読み、`deserializeShapeElements`の第5引数でフォルダの行に入れる。`source`があれば作業データから |
| PNG出力（`SpriteRasterizer`） | 値を受け継ぐ | 書き出したJSの`draw`で描くので変更なし（確認のみ） |
| 線を含む外枠（書き出しの`bounds`）・PNGの範囲・当たり判定・表示（目） | 触れない | 0%のフォルダの中の図形も今までどおり範囲に入り、キャンバスのクリック・範囲選択で選べる |
| 図形の不透明度（16-01の決まり）・新しく描く図形・スポイト・`D` | 触れない | 図形の値の規則・効き方は今のまま（フォルダの値はその外から掛かるだけ） |

### 要件1: 不透明度の欄でフォルダを変える
*   **欄の対象の選び方（正本は`ShapeOpacityRules.selectOpacityTargets(items, unitIds)`）**：`unitIds`は選んでいるまとまり（`VectorModel.getOpacityTargets`が`resolveSelectedUnitIds`で求めて渡す。ほかで数え直さない）。`unitIds`の順（前順＝描画順）に、次を除いたものを`{ id, opacity, shape }`（`shape`は図形の行ならその図形、フォルダなら`null`。`opacity`は`readItemOpacity`の値0〜100）で返す：入れ子に無いid／変えられないもの（`ItemStateRules`の状態の`editable`が偽＝自分か外のフォルダの表示が切、または自分か外のフォルダのロックが入。図形と同じ判定）／複合パスのフォルダの中のもの（祖先に複合パスのフォルダがある図形・フォルダ。複合パスのフォルダ自身は対象になる）。選んでいるフォルダの中の図形は、まとまりがフォルダなので対象にならない（中の値は変えない）。
*   **値の反映（`applyItemOpacities(items, changes)`。今の`applyShapeOpacities`の名前を変えて広げる）**：`changes`の`id`が図形のid（`item.shape.id`）でもフォルダのid（`item.id`）でも当てる。写し・100でキーを消す・変わらなければ同じ参照、は今のまま。`VectorModel.setShapeOpacities`も`setItemOpacities`に名前を変える（中身は同じ形）。名前を変えるのは、フォルダのidも受けるのに「Shape」の名前のままだと読み違えるため。ファイル名`ShapeOpacityRules`・`ShapeOpacityEditor`・`ShapeOpacityField`は変えない（「図形」パネル（図形の一覧）の不透明度という意味で、フォルダも図形の一覧の行のため。各ファイルの先頭にフォルダを含むことを書く）。
*   **欄の判定（`OpacityFieldRules.buildOpacityFieldView({ targetOpacities })`）**：引数`hasSelectedGroup`をなくし、対象0なら押せない、そろえばその値、そろわなければ混在（今と同じ見せ方・つまみは右端）。押せないのは何も選んでいない／対象0（すべて変えられない、複合パスの中の図形だけを選んでいる、など）のときだけ。
*   **編集の手順（`ShapeOpacityEditor`）**：モデルから使うのは`getOpacityTargets`・`setItemOpacities`だけにする（`getSelectedGroupIds`・`getShapes`は使わなくなる）。スライダー・数字の欄の操作・取り消し1件の単位・受理の決まりは今と同じ（フォルダと図形を一緒に変えても1回の確定が1件）。セッションが壊れたかの判定は「今の`getOpacityTargets()`の並びが、控えた対象と同じ数で、各位置の`id`が同じで、図形の対象は`shape`が同じインスタンス」でないとき（図形が消えた・差し替わった、選択が変わった）とし、記録せず捨てる。
*   **欄の見出し**：「不透明度」のまま変えない（フォルダ・図形のどちらにも当たるため）。`palette/ShapeOpacityField.js`・`index.html`は変えない。

### 要件2: まとめて薄く描くこと
*   「最初に決めること1」のとおり。入れ子の掛け合わせは、内側から画面外のキャンバスにまとめて描いて重ねる`drawWithOpacity`の入れ子で自然に起きる（50%の図形を50%のフォルダに入れると25%に見える）。`drawWithOpacity`の決まりは書き写さない。
*   画面外のキャンバスは`drawWithOpacity`が描き先（入れ子では外の画面外のキャンバス）の`getTransform()`から作るので、拡大・回転・`devicePixelRatio`2でもくっきり描かれる（16-01と同じ）。描いた後に`ctx`の変換・`globalAlpha`は残らない（直接描く道筋は今と同じ、ほかは`save`・`restore`）ので、ホバーの強調・外枠・ハンドルの見た目は変わらない。
*   隠したもの・空のフォルダ・中がすべて隠れたフォルダは`group`の単位にならず、何も描かない（画面外のキャンバスも作らない）。

### 要件3: フォルダの操作での扱い
*   道筋の表のとおり。`GroupEditor`のコードは変えず、`groupSelection`・`addEmptyGroup`（新しいフォルダは100%）・`ungroupSelection`（解除したフォルダの不透明度は捨て、中身へ写さない）のJSDocに書き、通しのテストで確かめる。当たり判定は変えない。

### 要件4: 見え方がそろうこと
*   エディタ（`drawUnit`）と書き出したJSの`draw`が、同じ単位の木（`buildDrawUnits`）・同じ外枠（`computeDrawUnitBounds`）・同じ効く値から、同じ`drawWithOpacity`の入れ子で描く。一致テストで確かめる。PNG出力は書き出したJSの`draw`。開き直しは作業データ（`source`）・描画要素の両方で値が戻る。
*   サムネイルは変えない（図形自身の値だけ）。

### 要件5: データの持ち方
*   作業データ：フォルダの要素`{ type: 'group', id, name, visible, locked, (opacity), (collapsed), (compound), children }`。版7の説明（`CURRENT_DOCUMENT_VERSION`・`DocumentData`のJSDoc）に書き足す。
*   書き出し形式：`group`要素（「最初に決めること2」）。版7の説明（`SPRITE_FORMAT_VERSION`・`DrawElement`・`serialize`のJSDoc）に書き足す。
*   値の上限100の写しは増やさない（`SpriteSerializer`は今の`resolveElementOpacity`・`#computeBounds`を使い、`DRAW_SOURCE`は今の`resolveOpacity`を使う）。

### 要件6: 今までどおり
*   `groupLayers`が空なら`buildDrawUnits`は今と同じ単位を返し、`CanvasManager`の命令の並び・書き出しの要素・`draw`の命令の並びは今と同じ。既存のテスト（図形の不透明度・複合パス・往復）は名前の変わった関数の呼び出しの直しだけで通る。

### 要件7: 自動テスト
*   各タスクの4章の「テスト」の項。`globalThis`への代入は要らない（16-01と同じく`ctx.canvas.ownerDocument`から画面外のキャンバスを作る偽物で道筋を確かめる）。`CanvasManager`・`main.js`にはテストを置かない。

### タスクの分け方（各タスクの終わりで`node --test`が全件合格し、画面が起動時にエラーにならない）
1.  T1：フォルダの行の値の規則と作業データの読み書き（まだどこからも変えない・描かない）。
2.  T2：欄の対象・値の反映（`core/`）と欄の判定・編集（`edit/`）。名前の変わる`setItemOpacities`の呼び出し元（`ShapeOpacityEditor`）も同じタスクで直す。終わると欄でフォルダの値を変えられ保存されるが、まだ描かない。
3.  T3：フォルダの操作での受け継ぎ・100%・捨てるの通しのテストと`GroupEditor`のJSDoc。
4.  T4：入れ子の描く単位の材料（`listGroupOpacityLayers`・`getGroupOpacityLayers`）と`buildDrawUnits`の第3引数（まだ誰も第3引数を渡さない）。
5.  T5：描く単位1つの外枠の照会（`SpriteSerializer.computeDrawUnitBounds`・`ShapeExtentReader.getDrawUnitBounds`）。呼び出し元はまだ無い（照会を足すだけなので`node --test`は通り、画面も今のまま開ける）。
6.  T6：エディタのキャンバスでまとめて薄く描く（`DrawUnitRenderer`・`CanvasManager`・`main.js`。外枠はT5の照会を使う）。
7.  T7：書き出したJSの`draw`に`group`の描き方を足す（`DRAW_SOURCE`。まだ`group`を書き出さない）。
8.  T8：書き出しの描画要素に`group`を書く（`SpriteSerializer.serialize`）と、エディタとの一致テスト。T7の後なので、書き出したJSが`group`を描けない時期は無い。
9.  T9：描画要素から組み立てるときフォルダの不透明度を戻す（`DrawElementReader`・`DocumentSerializer`・`FileContentReader`）。
10. T10：開発資料の反映。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/core/` - `ItemAttributeRules`（フォルダの行の値の補い）、`ItemTreeRules`（typedefとコメントだけ）、`ShapeOpacityRules`（欄の対象・値の反映・フォルダの効く値の並び）、`CompoundPathRules`（描く単位の入れ子）、`VectorModel`（照会と変更の口）、`DrawUnitRenderer`（新規。描く単位1つの描画）、`CanvasManager`（描く単位ごとの呼び分け）、`CompoundPathRenderer`・`OpacityLayerRenderer`（呼び出し元の記述のコメントだけ）
    *   `./js/io/` - `DocumentSerializer`（フォルダの要素の`opacity`・描画要素の`group`の組み立て）、`SpriteSerializer`（`group`要素・`computeDrawUnitBounds`）、`CodeExporter`（`DRAW_SOURCE`）、`DrawElementReader`（`toGroupLayer`）、`FileContentReader`（第5引数を渡す）
    *   `./js/edit/` - `OpacityFieldRules`（フォルダを選んでいるときの押せない決まりをなくす）、`ShapeOpacityEditor`（対象の形・壊れた判定・`setItemOpacities`）、`GroupEditor`（JSDocだけ）、`ShapeExtentReader`（`getDrawUnitBounds`）
    *   `./js/main.js`（`renderCurrentState`だけ）
    *   `./test/core/`・`./test/io/`・`./test/edit/`
*   **関連する論理クラス**: `ItemAttributeRules`・`ItemTreeRules`・`ShapeOpacityRules`・`CompoundPathRules`・`ItemStateRules`（`listItemStates`・`collectItemStates`を使うだけ）・`GroupTreeRules`（`itemIdOf`・`unwrapGroups`・`wrapUnits`を使うだけ）・`GroupSelectionRules`（`resolveSelectedUnitIds`を使うだけ）・`VectorModel`・`DrawUnitRenderer`（新規）・`OpacityLayerRenderer`（`drawWithOpacity`を使うだけ）・`CompoundPathRenderer`（`drawCompoundPath`を使うだけ）・`CanvasManager`・`DocumentSerializer`・`SpriteSerializer`・`CodeExporter`・`DrawElementReader`・`FileContentReader`・`OpacityFieldRules`・`ShapeOpacityEditor`・`GroupEditor`・`ShapeExtentReader`・`HistoryManager`（`beginEdit`・`commitEdit`を注入で使うだけ）
*   **変えないもの（確認のみ）**: `js/shapes/`全部、`ItemStateRules`、`GroupTreeRules`、`GroupSelectionRules`、`GroupCommandRules`、`HistoryManager`、`ThumbnailRenderer`、`ThumbnailRules`、`ClipboardController`、`ShapeInserter`、`ShapeOrderEditor`、`CompoundPathEditor`、`SnapshotAdapter`、`SpriteRasterizer`、`palette/ShapeOpacityField.js`、`wiring/ItemListWiring.js`、`index.html`、`js/check/`

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `core/`：横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・小さな部品。import表`js/core/ -> js/core/`。`core/`内の向きは「処理・レンダラー・小さな部品・状態を持つクラスが状態を持たない規則の関数を import する向き」「規則の関数が別の規則の関数を import する向き」「`CanvasManager`が`CompoundPathRenderer`を import する向き」「`CanvasManager`・`ThumbnailRenderer`が`OpacityLayerRenderer`を import する向き」など（本計画で`CanvasManager`→`DrawUnitRenderer`、`DrawUnitRenderer`→`CompoundPathRenderer`・`OpacityLayerRenderer`・`CompoundPathRules`に変わる。T10で資料を直す）。規則どうしは使われる側が使う側をimportしない一方向。フォルダ・一覧の規則は段に分かれ、自分より前の段だけをimportする（本計画で`ShapeOpacityRules`が`ItemStateRules`・`GroupTreeRules`も import する。どちらも`CompoundPathRules`より前の段）。
    *   `io/`：作業データ形式の変換・スプライトの組み立て・書き出したJSのPNG用の描き出し・ファイルの判別と読み書き。import表`js/io/ -> js/io/ js/core/`。
    *   `edit/`：io/・core/ の機能を組み合わせて図形一式を扱う手順。DOM・図形種別の分岐・図形固有のプロパティ名・図形のid形式・操作モードを知らない。状態を持つ依存（`VectorModel`・`HistoryManager`）は注入で受け取る。`js/edit/ -> js/io/`は列挙のファイルだけ（`ShapeExtentReader`を含む）、`js/edit/ -> js/core/`は列挙のファイルだけ（`GroupEditor`を含む。`OpacityFieldRules`・`ShapeOpacityEditor`・`ShapeExtentReader`は`core/`をimportしない。型はJSDocの`import()`を使わず`Object`と文で書く）。
    *   `palette/`：自己完結するUI部品（DOM操作専任）。import表`js/palette/ -> なし`。本計画では変えない。
    *   `wiring/`：DOMの取得・購読の登録・同期の配線。本計画では変えない。
    *   `main.js`：`js/edit/ js/io/ js/core/ js/palette/ js/wiring/`をimportしてよい。生成・注入・連携だけ（判定・計算を書かない）。
    *   **import表は変えない**：新しいimportは`core/`内（`ShapeOpacityRules`→`ItemStateRules`・`GroupTreeRules`、`DrawUnitRenderer`→`CompoundPathRules`・`CompoundPathRenderer`・`OpacityLayerRenderer`、`CanvasManager`→`DrawUnitRenderer`）、`io/ → core/`（`SpriteSerializer`→`ShapeOpacityRules`の`listGroupOpacityLayers`。既存のimport行に足す）だけで、表に収まる。
*   **責務の持ち主（同 2章）**：
    *   作業データの形式とその版 → `js/io/DocumentSerializer.js`だけ。スプライトデータ形式の識別子とその版 → `js/io/SpriteSerializer.js`だけ（描画要素のキー列も）。
    *   履歴の積み方 → `js/core/HistoryManager.js`の`beginEdit`・`commitEdit`だけ。
    *   再描画・UI同期のきっかけ → `js/main.js`の`renderCurrentState`と各`sync*`関数（本計画では`renderCurrentState`に渡す値を足すだけ。欄の同期`syncShapeOpacityField`は今のまま）。
    *   線を含む外枠の求め方 → `js/io/SpriteSerializer.js`の`#computeBounds`だけ（`group`の`layerBounds`・エディタの`group`の単位の範囲も`computeDrawUnitBounds`→`#computeBounds`で求める）。
    *   まとめて薄くする描き方 → `js/core/OpacityLayerRenderer.js`の`drawWithOpacity`だけ（書き出したJSの`draw`は`DRAW_SOURCE`に写し、一致テストで確かめる）。入れ子は`drawWithOpacity`を入れ子で呼ぶだけで、決まりを書き写さない。
    *   図形の不透明度の効く値と欄の対象 → `js/core/ShapeOpacityRules.js`の`collectShapeOpacities`・`selectOpacityTargets`だけ（本計画でフォルダの効く値の並び`listGroupOpacityLayers`が加わり、`selectOpacityTargets`がフォルダも対象にする。T10で資料の行を直す）。
*   **関連ファイルの先頭の責務定義（今）**：
    *   `core/ItemAttributeRules.js`：アイテムの名前・表示・ロック・不透明度・フォルダの折りたたみ・複合パスの値の規則（名前の整え方・自動の名前の番号・不備の補い・名前の変更）。状態を持たず、DOMにも触れない。
    *   `core/ItemTreeRules.js`：図形とフォルダのアイテム（入れ子の並び）を扱う計算の規則。状態を持たず、DOMにも触れず、importもしない（visible・locked・opacity は値を読まず写して保つだけ）。
    *   `core/ShapeOpacityRules.js`：図形の不透明度の効く値（複合パスのフォルダの中は効かない）・欄の対象の選び方・値をアイテムへ当てる計算の規則。状態を持たずDOMに触れない。図形クラス・VectorModel・描き方・作業データ形式を知らない。（本計画でフォルダの不透明度を加える）
    *   `core/CompoundPathRules.js`：複合パスのフォルダの規則（属性の読み書き・効いている複合パスの中身と一番下の図形・描く単位・塗られた所の判定・スタイルの反映先への読み替え）。importは ItemTreeRules・ItemStateRules のみ。（本計画で描く単位にフォルダの入れ子を加える。importは増やさない）
    *   `core/ItemStateRules.js`：アイテムの表示・ロックの規則（自分の値・上のフォルダから受け継ぐ計算・変えられるかの判定・値を変えた入れ子の計算）。
    *   `core/GroupSelectionRules.js`：フォルダを選んでいる状態の規則（候補・不変条件・選んでいるまとまり・自動で開く図形）。`resolveSelectedUnitIds`は`GroupEditor`・`ShapeOrderEditor`・`ClipboardController`・`InsertTargetRules`・`VectorModel`・`ItemListWiring`が毎回ここで求める。
    *   `core/VectorModel.js`：図形とフォルダのアイテムの入れ子の並び・選択集合…の状態管理と更新通知。アイテムの名前・表示・ロック・不透明度の値の変更を受け付け、…不透明度の照会を規則へ渡して答える。
    *   `core/OpacityLayerRenderer.js`：描く物をまとめて薄く描く描き方の正本。状態を持たず、importもしない。書き出したJSの draw の写しはこれに合わせる。
    *   `core/CompoundPathRenderer.js`：複合パスのCanvas描画のみ。命令の順は書き出したJSの`compoundPath`の描き方と同じ。状態を持たない。
    *   `core/CanvasManager.js`：Canvas要素への純粋な描画処理（…複合パスの描画（描く単位ごとの呼び分け）を含む）のみ。描画変換は引数で受け取った値から毎フレーム設定し、状態は保持しない。
    *   `core/ThumbnailRenderer.js`：1つの`<canvas>`へ図形1つをサムネイルとして描く（引数だけから描き、状態を持たない）。
    *   `io/DocumentSerializer.js`：作業データ形式のシリアライズ・デシリアライズと旧版からのマイグレーション、および変換関数つきの図形の並びの読み込み（複合パスの図形データの並びは複合パスのフォルダとして）。図形の行の不透明度（版7）の読み書きもここで担う。（本計画でフォルダの行の不透明度と、描画要素`group`からのフォルダの組み立てを加える）
    *   `io/SpriteSerializer.js`：スプライトデータ形式の定義と判別（識別子・版）、図形一式からのスプライトデータ（描画要素・外枠・`source`）の組み立て・JSON文字列化、外枠の照会。（本計画でフォルダの`group`要素と描く単位の外枠の照会を加える）
    *   `io/CodeExporter.js`：スプライトJSのテキストの形（組み立てと取り出し）。書き出したJSは`draw(ctx)`で描ける。
    *   `io/DrawElementReader.js`：描画要素1つを図形データへ変換する規則（描画要素→図形データの知識はここだけ）と、描画要素の不透明度の読み取り。（本計画で`group`要素の読み取りを加える）
    *   `io/FileContentReader.js`：開く・インポートで選ばれたファイルのテキストを中身で判別し読む。
    *   `edit/OpacityFieldRules.js`：不透明度の欄の押せる/押せない・混在・出す値の判定と、数字の欄の入力の受理の規則。状態を持たずDOMに触れず、importしない。
    *   `edit/ShapeOpacityEditor.js`：不透明度の欄の操作（スライダーの途中の見た目・確定、数字の欄の確定）を、欄の対象の図形の行へ反映する編集操作（1回の確定を1件として記録）。（本計画で「図形・フォルダの行」にする）
    *   `edit/GroupEditor.js`：フォルダをまとめる・解除する・空のフォルダを足す・選んでいるまとまりを削除する、をそれぞれ1件の編集操作としてモデルへ反映する。
    *   `edit/ShapeExtentReader.js`：選択中で変えられる図形・見えている図形全部・…・渡された図形1つの外枠（書き出しの外枠`bounds`と同じ求め方）と、…線を含まない外枠の照会のみ。（本計画で「渡された描く単位1つの外枠」を加える）
    *   `palette/ShapeOpacityField.js`：図形のパネルの不透明度の欄の表示と、操作のコールバックへの通知。判定・選択状態・図形には関与しない。DOM操作専任でimportを持たない。（変えない）
    *   新規`core/DrawUnitRenderer.js`（予定の責務定義）：描く単位1つ（図形1つ・複合パス1つ・不透明度が100%未満のフォルダ1つ＝中の描く単位の入れ子）をCanvasへ描く。状態を持たず、ホバーの強調・アウトライン表示・ハンドルは描かない。命令の並びは書き出したJSの`draw`の`drawElements`・`drawElement`とそろえる。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   **1章 表で照らせない向き**の`core/`内のimportの向きの項：「`CanvasManager` が `CompoundPathRenderer` を import する向き／`CanvasManager`・`ThumbnailRenderer` が `OpacityLayerRenderer` を import する向き」を、「`CanvasManager` が `DrawUnitRenderer` を import する向き／`DrawUnitRenderer` が `CompoundPathRenderer`・`OpacityLayerRenderer` を import する向き／`ThumbnailRenderer` が `OpacityLayerRenderer` を import する向き」に直す（T6の実装で`CanvasManager`が`CompoundPathRenderer`・`OpacityLayerRenderer`をimportしなくなったことを確かめてから）。
*   **1章**の規則どうしのimportの項：`ShapeOpacityRules`が`ItemStateRules`・`GroupTreeRules`もimportすることが資料の記述（段・一方向）と食い違わないかT10で確かめ、食い違うときだけ直す。
*   **2章 責務の持ち主**の不透明度の行を今の形に直す（案）：「図形・フォルダの不透明度の効く値（複合パスのフォルダの中は効かない）と欄の対象 → `js/core/ShapeOpacityRules.js` の `collectShapeOpacities`・`listGroupOpacityLayers`・`selectOpacityTargets` だけ」。`OpacityLayerRenderer`の行は「入れ子は`drawWithOpacity`を入れ子で呼ぶ」ことを足すかを記載基準で判断する（足さなくても誤りでなければ変えない）。
*   **2章**に「描く単位（図形1つ・複合パス1つ・不透明度が100%未満のフォルダの入れ子）の作り方 → `js/core/CompoundPathRules.js` の `buildDrawUnits` だけ（エディタの描画と書き出しが同じ単位を使う）」を足すかを記載基準で判断する（どのレンダラーにも書けてしまい、2か所に書くとエディタと書き出しの見た目がずれるため、足す方向で判断する）。
*   `import-rules`の表は変えない。
*   T6の実装で`CanvasManager`が`CompoundPathRenderer`・`OpacityLayerRenderer`をimportしなくなり、`DrawUnitRenderer`が両方をimportすることを確かめた（上の1章の項の直し方のとおりでよい）。
*   （各タスクの実行時に影響が判明した場合は、この欄へ追記する）

## 3. タスクリスト
*   [x] タスク1: フォルダの行の不透明度の値の規則と、作業データの読み書き（`ItemAttributeRules`・`ItemTreeRules`・`DocumentSerializer`）
    *   **監査** : あり（アイテムの値の規則の変更・作業データの形の変更）
    *   **対象ファイル** :
        *   `./js/core/ItemAttributeRules.js` :（更新）
        *   `./js/core/ItemTreeRules.js` :（更新。typedefとコメントだけ）
        *   `./js/io/DocumentSerializer.js` :（更新）
        *   `./test/core/ItemAttributeRules.opacity.test.js` :（更新）
        *   `./test/io/DocumentSerializer.opacity.test.js` :（更新）
    *   **作業内容** :
        *   4章のとおり、`resolveItems`でフォルダの行の`opacity`を図形の行と同じ規則で補い、`DocumentSerializer`でフォルダの要素の`opacity`を読み書きする。フォルダの不透明度の決まり（持つもの・データの持ち方・解除で捨てること・新しいフォルダは100%）をソースのコメントとJSDocに書く。
        *   テストを直す・足す（4章）。`node --test`全件合格・`node tools/check-rules.js`が通ること、画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク2: 欄の対象と値の反映をフォルダへ広げ、欄の判定・編集を直す（`ShapeOpacityRules`・`VectorModel`・`OpacityFieldRules`・`ShapeOpacityEditor`）
    *   **監査** : あり（欄の対象の規則の変更・モデルの口の名前の変更・ファイルをまたぐ変更・履歴の積み方）
    *   **対象ファイル** :
        *   `./js/core/ShapeOpacityRules.js` :（更新）
        *   `./js/core/VectorModel.js` :（更新）
        *   `./js/edit/OpacityFieldRules.js` :（更新）
        *   `./js/edit/ShapeOpacityEditor.js` :（更新）
        *   `./test/core/ShapeOpacityRules.test.js` :（更新）
        *   `./test/core/VectorModel.opacity.test.js` :（更新）
        *   `./test/edit/OpacityFieldRules.test.js` :（更新）
        *   `./test/edit/ShapeOpacityEditor.test.js` :（更新）
        *   `./test/edit/ShapeOpacity.items.flow.test.js` :（更新。名前の変わった`setItemOpacities`の呼び出しだけ）
    *   **作業内容** :
        *   4章のとおり、`selectOpacityTargets(items, unitIds)`・`applyItemOpacities`、`VectorModel.getOpacityTargets`・`setItemOpacities`、`buildOpacityFieldView({ targetOpacities })`、`ShapeOpacityEditor`の対象の形・壊れた判定を作る。欄の対象の決まり（選んでいるまとまりごと・変えられないもの・複合パスの中）をJSDocに書く。
        *   テストを直す・足す（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク3: フォルダの操作での受け継ぎ・100%・捨てるを通しで確かめる（`GroupEditor`のJSDocと通しのテスト）
    *   **監査** : あり（道筋の表どおりかの確認。要件3）
    *   **対象ファイル** :
        *   `./js/edit/GroupEditor.js` :（更新。JSDocだけ）
        *   `./test/edit/FolderOpacity.items.flow.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、`groupSelection`・`addEmptyGroup`・`ungroupSelection`のJSDocにフォルダの不透明度の扱いを書き、通しのテストを書く。コードは変えない（テストが落ちたら道筋の表と食い違う箇所を4章に書き、指示の範囲で直す）。
        *   `node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク4: 入れ子の描く単位（`ShapeOpacityRules.listGroupOpacityLayers`・`CompoundPathRules.buildDrawUnits`の第3引数・`VectorModel.getGroupOpacityLayers`）
    *   **監査** : あり（描く単位の新しい仕組み。エディタと書き出しが共有する規則）
    *   **対象ファイル** :
        *   `./js/core/ShapeOpacityRules.js` :（更新）
        *   `./js/core/CompoundPathRules.js` :（更新）
        *   `./js/core/VectorModel.js` :（更新）
        *   `./test/core/ShapeOpacityRules.test.js` :（更新。テストの追加）
        *   `./test/core/CompoundPathRules.groupLayers.test.js` :（新規）
        *   `./test/core/VectorModel.opacity.test.js` :（更新。テストの追加）
    *   **作業内容** :
        *   4章のとおり、`GroupLayer`・`group`の描く単位のtypedef、`DRAW_UNIT_KIND.GROUP`、`listGroupOpacityLayers`、`buildDrawUnits`の第3引数、`getGroupOpacityLayers`を作る。まだ誰も第3引数を渡さない（描画・書き出しは今のまま）。
        *   テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク5: 描く単位1つの外枠の照会（`SpriteSerializer.computeDrawUnitBounds`・`ShapeExtentReader.getDrawUnitBounds`）
    *   **監査** : あり（線を含む外枠の求め方の持ち主に口を足す・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/io/SpriteSerializer.js` :（更新。`computeDrawUnitBounds`と葉を集める非公開の関数の追加だけ）
        *   `./js/edit/ShapeExtentReader.js` :（更新）
        *   `./test/io/SpriteSerializer.drawUnitBounds.test.js` :（新規）
        *   `./test/edit/ShapeExtentReader.test.js` :（更新。テストの追加）
    *   **作業内容** :
        *   4章のとおり、外枠の照会`computeDrawUnitBounds`・`getDrawUnitBounds`を足す。呼び出し元はまだ作らない（T6で`main.js`から使う。`serialize`はT8まで変えない）。
        *   テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク6: エディタのキャンバスでフォルダをまとめて薄く描く（`DrawUnitRenderer`・`CanvasManager`・`main.js`）
    *   **監査** : あり（新しいレンダラー・描画の変更・ファイルをまたぐ変更・ctxの状態の扱い）
    *   **対象ファイル** :
        *   `./js/core/DrawUnitRenderer.js` :（新規）
        *   `./js/core/CanvasManager.js` :（更新）
        *   `./js/core/CompoundPathRenderer.js` :（更新。呼び出し元を書いたコメントだけ）
        *   `./js/core/OpacityLayerRenderer.js` :（更新。使う所を書いたコメントだけ）
        *   `./js/main.js` :（更新。`renderCurrentState`だけ）
        *   `./test/core/DrawUnitRenderer.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、`drawUnit`を作り、`CanvasManager.render`の描く単位ごとの描画を`drawUnit`に替え、`groupLayers`・`measureGroupBounds`を受ける。`renderCurrentState`から`groupLayers`と、T5の`getDrawUnitBounds`を使う`measureGroupBounds`を渡す。
        *   テストを書く（4章。`CanvasManager`・`main.js`にはテストを置かない）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する（1章のimportの向き）。
*   [x] タスク7: 書き出したJSの`draw`（`DRAW_SOURCE`）に`group`要素の描き方を足す
    *   **監査** : あり（書き出したJSの命令の変更・エディタの描き方との一致）
    *   **対象ファイル** :
        *   `./js/io/CodeExporter.js` :（更新）
        *   `./test/io/CodeExporter.folderOpacity.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、`drawElements`を足し、`drawElement`で`group`を描き、`resolveOpacity`のJSDocと`DRAW_SOURCE`のJSDocを直す。まだ`group`は書き出さない。
        *   テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク8: 書き出しの描画要素に不透明度が100%未満のフォルダを`group`で書き、エディタの描き方との一致を確かめる（`SpriteSerializer.serialize`）
    *   **監査** : あり（書き出し形式の形の変更・エディタとの一致）
    *   **対象ファイル** :
        *   `./js/io/SpriteSerializer.js` :（更新）
        *   `./test/io/SpriteSerializer.folderOpacity.test.js` :（新規）
        *   `./test/io/CodeExporter.folderOpacity.test.js` :（更新。一致テストの追加）
    *   **作業内容** :
        *   4章のとおり、`serialize`で`buildDrawUnits`に`listGroupOpacityLayers(items)`を渡し、`group`の単位を`group`要素にし、`bounds`を葉の要素から求める。版7の説明・`DrawElement`のキー列・`SHAPE_RANGE_BY_KIND`のJSDocを書き足す。
        *   テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク9: 描画要素から組み立てるときフォルダの不透明度を戻す（`DrawElementReader.toGroupLayer`・`DocumentSerializer.deserializeShapeElements`・`FileContentReader`）
    *   **監査** : あり（読み取りの形の変更・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/io/DrawElementReader.js` :（更新）
        *   `./js/io/DocumentSerializer.js` :（更新）
        *   `./js/io/FileContentReader.js` :（更新）
        *   `./test/io/DrawElementReader.group.test.js` :（新規）
        *   `./test/io/DocumentSerializer.shapeElements.group.test.js` :（新規）
        *   `./test/io/SpriteRoundTrip.folderOpacity.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、`toGroupLayer`、`deserializeShapeElements`の第5引数と再帰の読み取り、`FileContentReader`からの受け渡しを足し、JSDocを直す。
        *   テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク10: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確認し、資料冒頭の記載基準に従って、層の地図・責務の持ち主・ソースの引き方が変わる所だけ今の形で書く（ファイルの責務・決まり・手順・Phaseの番号・経緯は書かない）。「責務の持ち主」の不透明度の2行（`OpacityLayerRenderer`・`ShapeOpacityRules`）が今の形と食い違うなら直す。描く単位の作り方の持ち主の1行を足すかを記載基準に照らして判断し、結果を4章に書く。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、この最終タスクのみ明示的な例外とする。
        *   `node tools/check-rules.js`が通ること（importの表を変えないので結果は変わらない）。
        *   作業レポート（本RES）の詳細作業内容を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。各見出しの「指示」は計画時の詳細な指示で、「作業内容」は実行時に記入する。

### タスク1: フォルダの行の不透明度の値の規則と、作業データの読み書き（`ItemAttributeRules`・`ItemTreeRules`・`DocumentSerializer`）
*   **指示** :
    *   `core/ItemAttributeRules.js`：
        *   `resolveItems`の補いを、図形の行・フォルダの行とも「`opacity`が`isItemOpacity`でない、または`OPACITY_FULL`なら`delete item.opacity`」にする（今の`item.kind === ITEM_KIND.GROUP ||`の条件と「フォルダは今回持たない（後で持たせるときはこの行を変える）」のコメントを除く）。
        *   先頭の「不透明度の値の決まり」のコメントを直す：値は図形の行とフォルダの行が同じキー`opacity`・同じ値の範囲で持つ（図形クラスは知らない）／100はキーを持たない・受理しない値は100%に補う（図形・フォルダとも）／効く値（図形の効く値・フォルダの効く値の並び）と欄の対象は`ShapeOpacityRules`／フォルダの値は中身をまとめて薄く描く（入れ子では掛け合わせる。描く単位の入れ子は`CompoundPathRules.buildDrawUnits`）／新しいフォルダ（まとめる・空のフォルダ）は属性なし＝100%、解除したフォルダの値は捨てる（中身へ写さない）／データの持ち方は`DocumentSerializer`・`SpriteSerializer`、描き方は`OpacityLayerRenderer`。`OPACITY_FULL`のJSDoc（「この値の図形の行は」→「この値の行は」）と`resolveItems`のJSDoc（「図形の行の opacity は…フォルダの行の opacity は常に消す」→図形・フォルダの行とも0〜99の整数のときだけ残す）を直す。
    *   `core/ItemTreeRules.js`：typedef `GroupItem`に`@property {number} [opacity] - 不透明度。0〜99の整数のときだけ持つ（100%はキー自体が無い）。値の規則は ItemAttributeRules`を`locked`の後に足す。`ITEM_KIND`のJSDocの「切り抜き・縁取り・フォルダの不透明度・フォルダのサムネイル・点の共有は持たない」から「フォルダの不透明度」を除く。コードは変えない。
    *   `io/DocumentSerializer.js`：
        *   `#itemToElement`のフォルダ：`locked`の直後（`collapsed`・`compound`の前）に、`isItemOpacity(item.opacity) && item.opacity < OPACITY_FULL`のときだけ`element.opacity = item.opacity`（図形の要素と同じ条件）。キー順は`type, id, name, visible, locked, (opacity), (collapsed), (compound), children`。
        *   `#readElement`のフォルダ：`opacity: element.opacity`を`locked`の後に足す（補いは`resolveItems`）。
        *   JSDocを直す：`CURRENT_DOCUMENT_VERSION`（版7のフォルダの要素も`opacity`を持つ。図形の要素と同じ形・範囲・補い）、`DocumentData`（フォルダの要素の形に`(opacity)`、`opacity`の段落の「フォルダの要素は書かず、読んでも無視する」をフォルダも同じ形で持つことに直す。効く値・欄の対象は`core/ShapeOpacityRules.js`）、`#itemToElement`の`@returns`、先頭の責務定義（「図形の行の不透明度（版7）」→「図形・フォルダの行の不透明度（版7）」。3行以内を保つ）。`MIGRATIONS[6]`はすでにフォルダの`opacity`を除くので変えない（JSDocの説明が今の形と合っていることだけ確かめる）。版は7のまま。
    *   テスト：
        *   `test/core/ItemAttributeRules.opacity.test.js`：「フォルダの行の opacity は入れ子の中も消える」を、フォルダの行も図形と同じ補い（0・99は残る、100・-1・101・50.5・`'50'`・`null`は消える、キーなしはキーなしのまま、入れ子の中のフォルダ・複合パスのフォルダも同じ）に直す。名前・表示・ロック・`collapsed`・`compound`の補いが今までどおりであることも確かめる。
        *   `test/io/DocumentSerializer.opacity.test.js`：「フォルダの行の opacity は書かない・読んでも無視する」を次に直す：50のフォルダは`locked`の直後に`opacity: 50`を書く（キー順を`Object.keys`で確かめる。`collapsed`・`compound`があるときもその前）、100・キーなしは書かない、読むと行に戻る（往復。入れ子の中のフォルダも）、受理しない値（`101`・`'50'`・`50.5`）はキーなし（100%）でフォルダを読み飛ばさない（`skipped`が空）。版6以前の図形・フォルダの`opacity`を無視するテストは今のまま通ることを確かめる。
*   **作業内容** :
    *   `ItemAttributeRules.js`：`resolveItems`の不透明度の補いを図形・フォルダの行とも同じ規則（0〜99の整数だけ残し、100・受理しない値はキーを消す）にし、先頭の決まりのコメント・`OPACITY_FULL`・`resolveItems`のJSDocを直した。
    *   `ItemTreeRules.js`：`GroupItem`に`opacity`を足し、`ITEM_KIND`のJSDocから「フォルダの不透明度」を除いた（コードは変更なし）。
    *   `DocumentSerializer.js`：`#itemToElement`のフォルダが`locked`の直後（`collapsed`・`compound`の前）に`opacity`（0〜99のときだけ）を書き、`#readElement`のフォルダが`opacity`を行へ写す。`CURRENT_DOCUMENT_VERSION`・`DocumentData`・`#itemToElement`の`@returns`・先頭の責務定義のJSDocを直した。`MIGRATIONS[6]`・版（7）は変更なし。
    *   テスト：`ItemAttributeRules.opacity.test.js`（フォルダの補い・補いの対象外の値・名前/表示/ロック/collapsed/compoundの補い）、`DocumentSerializer.opacity.test.js`（キー順・100/キーなしは書かない・入れ子の往復・受理しない値は読み飛ばさず100%）。
    *   `node --test`は5388件全件合格、`node tools/check-rules.js`は違反0件。画面の起動は未操作（ブラウザでの確認なし）。

### タスク2: 欄の対象と値の反映をフォルダへ広げ、欄の判定・編集を直す（`ShapeOpacityRules`・`VectorModel`・`OpacityFieldRules`・`ShapeOpacityEditor`）
*   **指示** :
    *   `core/ShapeOpacityRules.js`（import：今の3つに`ItemStateRules`の`collectItemStates`、`GroupTreeRules`の`itemIdOf`を足す）：
        *   先頭の責務定義を「図形・フォルダの不透明度の効く値（複合パスのフォルダの中は効かない）・欄の対象の選び方・値をアイテムへ当てる計算の規則」にし（3行以内）、名前の「Shape」は図形の一覧（「図形」パネル）の行の意味でフォルダを含むことを書く。先頭の決まりのコメントにフォルダの不透明度（フォルダの行も同じキーで持つ・欄の対象はまとまりごと・複合パスの中のフォルダの値は効かない）を足す。
        *   typedef `OpacityTarget`：`{ id: string, opacity: number, shape: Object|null }`（`id`＝アイテムのid、`opacity`＝今の値0〜100、`shape`＝図形の行ならその図形・フォルダなら`null`）。
        *   `readItemOpacity(item)`：コードは変えず、JSDocを「アイテム（図形・フォルダの行）」にする。
        *   `selectOpacityTargets(items, unitIds)`（引数を変える）：`unitIds`（`string[]`。選んでいるまとまり＝`resolveSelectedUnitIds`の結果）の順に、入れ子にあり、`collectItemStates(items)`の状態の`editable`が真で、祖先に複合パスのフォルダ（`isCompoundGroup`）を持たないアイテムだけを`OpacityTarget`で返す。入れ子を前順にたどって「id → アイテムと、祖先に複合パスのフォルダがあるか」の表を作って引く。JSDocに：選んでいるまとまりはここで数え直さず引数で受けること（求めるのは`GroupSelectionRules.resolveSelectedUnitIds`）、変えられないもの（自分か外のフォルダの表示が切・ロックが入。`ItemStateRules`の`editable`）と複合パスの中のもの（複合パスのフォルダ自身は対象）を除くこと、選んでいるフォルダの中の図形はまとまりに入らないので対象にならないこと。
        *   `applyShapeOpacities`→`applyItemOpacities(items, changes)`に名前を変え、`changes`の`id`を図形の行は`item.shape.id`、フォルダの行は`item.id`で当てる。フォルダの行に当てるときは`{...item}`の写しに値を置く（100ならキーを消す）。中も今どおり再帰で当て、中が変わったら`children`も新しい配列にする（フォルダ自身と中の両方が変わるときも1つの写しにまとめる）。変わる行が無ければ`items`と同じ参照、受理しない値・無いidは無視、引数は書き換えない、は今のまま。JSDocを直す。
    *   `core/VectorModel.js`：
        *   import を`applyShapeOpacities`→`applyItemOpacities`に直す。
        *   `getOpacityTargets()`：`resolveSelectedUnitIds({ items: this.#items, isSelected: (id) => this.#selectedIds.has(id), selectedGroupIds: this.#selectedGroupIds })`を`selectOpacityTargets(this.#items, unitIds)`へ渡す（`hasRemovableSelection`と同じ求め方）。JSDoc（戻り値`Array<{id, opacity, shape}>`、選んでいるまとまりごとで、選んでいるフォルダはフォルダの値・外の図形は図形の値、変えられないもの・複合パスの中は除く）。
        *   `setShapeOpacities`→`setItemOpacities(changes)`に名前を変える（中身は`applyItemOpacities`を呼ぶだけで今と同じ形）。JSDoc（図形・フォルダのid）。
        *   先頭の責務定義・クラスのJSDocの不透明度の記述を、照会`getShapeOpacities`・`getOpacityTargets`と変更`setItemOpacities`（図形・フォルダの行）に直す（3行以内を保つ）。
    *   `edit/OpacityFieldRules.js`：`buildOpacityFieldView({ targetOpacities })`にし、`hasSelectedGroup`の引数と判定を除く（対象0なら押せない）。typedef `OpacityFieldView`の`enabled`の説明（「対象があり、フォルダを選んでいない」→「対象がある」）と関数のJSDocを直す。
    *   `edit/ShapeOpacityEditor.js`：
        *   `#model`の型を`{ getOpacityTargets: function(): Array<{id: string, opacity: number, shape: (Object|null)}>, setItemOpacities: function(Array<{id: string, opacity: number}>): boolean }`にし、コンストラクタのJSDocも直す（`getSelectedGroupIds`・`getShapes`は使わない）。
        *   `getView()`は`buildOpacityFieldView({ targetOpacities: … })`だけ。
        *   セッションの対象は`getOpacityTargets()`の`{ id, shape, opacity }`をそのまま写す。`model.setShapeOpacities`の呼び出しをすべて`model.setItemOpacities`にする。`setOpacity`の`changes`は`target.id`を使う。
        *   `commitPreview`の壊れた判定：今の`getOpacityTargets()`がセッションの対象と同じ数で、各位置の`id`が同じで`shape`が同じ（フォルダは`null`どうし）でなければ、記録せず捨てる（今の「図形のインスタンスがモデルに無い」の判定を置き換える。図形が消えた・差し替わった・選択が変わったときに当たる）。
        *   先頭の責務定義（「欄の対象の図形の行」→「欄の対象の行（図形・フォルダ）」）とクラスのJSDoc（壊れた判定・フォルダと図形を一緒に変えても1回の確定が1件）を直す。
    *   `setShapeOpacities`・`applyShapeOpacities`の呼び出しを、すべて新しい名前に直す。計画時に`grep -rn "setShapeOpacities\|applyShapeOpacities" js test`で確かめた呼び出し元は、製品コードが`js/core/ShapeOpacityRules.js`（定義）・`js/core/VectorModel.js`・`js/edit/ShapeOpacityEditor.js`、テストが`test/core/ShapeOpacityRules.test.js`・`test/core/VectorModel.opacity.test.js`・`test/edit/ShapeOpacity.items.flow.test.js`だけで、どれも対象ファイルに挙げてある。`main.js`・`ItemListWiring`は今のまま（呼んでいない）。
    *   テスト：
        *   `test/core/ShapeOpacityRules.test.js`：`selectOpacityTargets`を新しい引数で書き直す：図形だけのまとまり（並びの順・複合パスの中の図形を除く・入れ子に無いidを除く）、フォルダだけ（`shape: null`・値）、フォルダと外の図形、変えられないフォルダ（自分のロック・自分の表示が切・外のフォルダのロック・外のフォルダの表示が切）と変えられない図形を除く、複合パスのフォルダ自身は対象、複合パスのフォルダの中のフォルダは除く。`applyItemOpacities`（名前の変更・フォルダのidに当たる・フォルダとその中の図形の両方に当てる・100で消える・変わらなければ同じ参照・元の入れ子を書き換えない）。
        *   `test/core/VectorModel.opacity.test.js`：`setItemOpacities`へ名前を直し、フォルダのidで値が変わり1回通知することを足す。`getOpacityTargets`：一覧でフォルダの行を選んだ状態（`setSelection(中の図形のid, { groupIds: [フォルダ] })`）でフォルダだけが対象（中の図形は対象でない）、フォルダと外の図形、ロックしたフォルダは対象0、複合パスのフォルダは対象。
        *   `test/edit/OpacityFieldRules.test.js`：「フォルダを選んでいると対象があっても押せない」を除き、全ケースの引数から`hasSelectedGroup`を除く（対象0は押せない・そろう・混在は今のまま）。
        *   `test/edit/ShapeOpacityEditor.test.js`：「フォルダを選ぶと押せない」を「フォルダを選ぶとフォルダの値を変え、中の図形の値は変えない（1件。取り消しで戻る）」に直す。足す：フォルダと外の図形を一緒に選んで数字の欄で確定すると両方がその値になり1件・取り消しで両方戻る、スライダーの途中の値はフォルダにも映り離すと1件、フォルダの値と図形の値がそろわないと混在、ロックしたフォルダだけを選ぶと押せない、途中で選択が変わったら確定しても記録しない。今の「確定の前に図形が消えたら記録しない」は今のまま通ること。
        *   `test/edit/ShapeOpacity.items.flow.test.js`：`setShapeOpacities`の呼び出しの名前だけ直す。
*   **作業内容** :
    *   `ShapeOpacityRules.js`：責務定義・先頭の決まり・`OpacityTarget`のtypedefを直し、`selectOpacityTargets(items, unitIds)`（`collectItemStates`の`editable`・祖先の複合パスで除く、`itemIdOf`でid）と`applyItemOpacities`（フォルダのidにも当てる。フォルダ自身と中の両方が変わるときは1つの写し）にした。`readItemOpacity`はコード不変でJSDocだけ直した。
    *   `VectorModel.js`：`getOpacityTargets`が`resolveSelectedUnitIds`の結果を規則へ渡す形にし、`setShapeOpacities`を`setItemOpacities`に改名。クラスのJSDocを直した。
    *   `OpacityFieldRules.js`：`hasSelectedGroup`を除いた。
    *   `ShapeOpacityEditor.js`：モデルの口を`getOpacityTargets`・`setItemOpacities`だけにし、対象は`{id, shape, opacity}`。壊れた判定は「数・各位置のid・図形のインスタンス」の一致で行う。
    *   テスト：`ShapeOpacityRules`・`VectorModel.opacity`・`OpacityFieldRules`・`ShapeOpacityEditor`を直し足した。`ShapeOpacity.items.flow`は改名だけ。
    *   `node --test`は5399件全件合格、`node tools/check-rules.js`は違反0件。画面の起動は未操作（ブラウザでの確認なし）。`js/`内に`getOpacityTargets`・`buildOpacityFieldView`の別の呼び出し元は無かった。

### タスク3: フォルダの操作での受け継ぎ・100%・捨てるを通しで確かめる（`GroupEditor`のJSDocと通しのテスト）
*   **指示** :
    *   `edit/GroupEditor.js`（コードは変えない）：`groupSelection`のJSDocに「新しいフォルダの不透明度は100%（属性なし）。中に入るまとまりは自分の値を保つ」、`addEmptyGroup`に「新しいフォルダの不透明度は100%」、`ungroupSelection`に「解除したフォルダの不透明度は捨てる（中身へ写さない。中身は自分の値のまま外へ出るので濃く見えるようになる。取り消しで戻る）」を書く。
    *   新規`test/edit/FolderOpacity.items.flow.test.js`（実物の`VectorModel`・`SnapshotAdapter`・`HistoryManager`・`GroupEditor`・`ShapeOrderEditor`・`CompoundPathEditor`・`ShapeInserter`・`ClipboardController`・`ItemRenameEditor`・`ItemStateEditor`を組み合わせる。組み方は`test/edit/ShapeOpacity.items.flow.test.js`の`setup`にならう。フォルダの値は`model.setItemOpacities`で置き、`model.getItems()`の行の`opacity`で確かめる）。確かめること：
        *   まとめる（`groupSelection`）・空のフォルダ（`addEmptyGroup`）の新しいフォルダは`opacity`を持たない。中に入れた図形・フォルダの値は保つ。
        *   解除（`ungroupSelection`）：解除したフォルダの値は残らず、中の図形・中のフォルダの値はそのまま。取り消しで解除したフォルダの値が戻り、やり直しでまた消える。
        *   複製（`duplicate`）・コピーと貼り付け（`copy`→`paste`）：新しいフォルダが同じ値（入れ子の中のフォルダも）。
        *   取り消しとやり直し：`setItemOpacities`を`beginEdit`・`commitEdit`で挟んだ変更が1件で、取り消しで戻りやり直しで戻る。
        *   複合パスへの切り替え・戻し（`CompoundPathEditor.toggle`）：フォルダの値を保つ。
        *   並べ替え・出し入れ（`ShapeOrderEditor.apply`・`moveTo`）：フォルダの値を保ち、出し入れした図形の値は変わらない。
        *   名前の変更・表示とロックの切り替え：フォルダの値を保つ。
        *   削除（`removeSelection`）と取り消し：取り消しでフォルダの値が戻る。
        *   作業データの往復（`DocumentSerializer.serialize`→`deserialize`）で値が戻る。
*   **作業内容** :
    *   `GroupEditor.js`：`groupSelection`・`addEmptyGroup`・`ungroupSelection`のJSDocにフォルダの不透明度の扱い（新しいフォルダは100%・中は値を保つ・解除したフォルダの値は捨てる）を書いた。コードは変更なし。
    *   新規`test/edit/FolderOpacity.items.flow.test.js`（11件）：まとめる（入れ子含む）・空のフォルダ・解除（取り消し/やり直し）・複製/コピー貼り付け（入れ子の中のフォルダも）・取り消しとやり直し・複合パス切り替え・並べ替えと出し入れ・名前/表示/ロック・削除と取り消し・作業データの往復。道筋の表と食い違う箇所は無く、製品コードの修正は不要だった。
    *   `node --test`は5410件全件合格、`node tools/check-rules.js`は違反0件。画面の起動は未操作。

### タスク4: 入れ子の描く単位（`ShapeOpacityRules.listGroupOpacityLayers`・`CompoundPathRules.buildDrawUnits`の第3引数・`VectorModel.getGroupOpacityLayers`）
*   **指示** :
    *   `core/CompoundPathRules.js`（importは増やさない）：
        *   typedef `GroupLayer`：`{ groupId: string, opacity: number（0〜99）, shapes: Object[]（中の見えている図形。描画順。1つ以上。内側のフォルダ・複合パスの中を含む） }`。説明に「描く単位を入れ子にする材料。作るのは`ShapeOpacityRules.listGroupOpacityLayers`」。
        *   typedef `DrawUnit`に`{kind: 'group', groupId: string, opacity: number, shapes: Object[], units: DrawUnit[]}`を足す（`shapes`は中の葉の図形すべて、`units`は中の描く単位の入れ子）。`DRAW_UNIT_KIND`に`GROUP: 'group'`を足す（JSDocの型も）。
        *   `buildDrawUnits(shapes, compoundPaths, groupLayers = [])`：2章「最初に決めること1」の作り方で入れ子の単位を作る。`groupLayers`が空なら今と同じ平らな単位（同じ形・同じ順）を返す。JSDocに：第3引数の前提（`listGroupOpacityLayers`の結果。前順・連続・内側は外側に含まれる・複合パスの中の図形は1つの`GroupLayer`にすべて入るか入らない）、`group`の単位の`shapes`・`units`、不透明度100%のフォルダ・空のフォルダ・隠れたフォルダは単位にならないこと（材料に入らないため）、エディタの描画（`DrawUnitRenderer`）と書き出し（`SpriteSerializer`）が同じ単位を使うこと。先頭の責務定義の「描く単位」に「（フォルダの不透明度の入れ子を含む）」を足す（3行以内）。
    *   `core/ShapeOpacityRules.js`（import に`ItemTreeRules`の`listShapeItems`、`ItemStateRules`の`listItemStates`を必要に応じて足す）：
        *   `listGroupOpacityLayers(items)` → `GroupLayer[]`（typedefは`import('./CompoundPathRules.js').GroupLayer`で参照）：2章の決まり（前順・隠れたフォルダはその下ごと飛ばす・`readItemOpacity`が100未満で中の見えている図形が1つ以上のフォルダ・複合パスのフォルダ自身も同じ条件で入れる（その中へは進まない）・ロックに依らない）。JSDocに、フォルダの効く値の正本はここで、描画・書き出しはこれだけを使うこと。先頭の決まりのコメントにも足す。
    *   `core/VectorModel.js`：`getGroupOpacityLayers()` → `listGroupOpacityLayers(this.#items)`（毎回求める照会。`getCompoundPaths`と同じ形）。JSDoc。
    *   テスト：
        *   `test/core/ShapeOpacityRules.test.js`に`listGroupOpacityLayers`：100のフォルダは入らない、50・0は入る、空のフォルダ・中がすべて隠れたフォルダ・隠れたフォルダ（外のフォルダが隠れているものも）は入らない、ロックしたフォルダは入る、前順（外→内）、`shapes`は見えている図形だけで描画順（内側のフォルダ・複合パスの中を含む）、複合パスのフォルダ自身は入りその中のフォルダは入らない。
        *   新規`test/core/CompoundPathRules.groupLayers.test.js`（先頭行に単一責務のJSDoc）：第3引数なし・空は今と同じ結果（`deepEqual`）、50%のフォルダが`group`の単位1つに中の図形の単位を持ち前後の図形は外に並ぶ、入れ子のフォルダ（`group`の中に`group`）、`group`の中の複合パス、複合パスのフォルダ自身が`group`のとき（`group`の中に複合パスの単位1つ）、兄弟の2つのフォルダ、フォルダの最後の図形の後で`group`が閉じる、`group`の単位の`shapes`が中の葉の図形すべて。材料は`listGroupOpacityLayers`・`listCompoundPaths`・`listVisibleShapes`で実物から作ってよい。
        *   `test/core/VectorModel.opacity.test.js`に`getGroupOpacityLayers`が`listGroupOpacityLayers(getItems())`と同じ中身を返すこと。
*   **作業内容** :
    *   `CompoundPathRules.js`：typedef `GroupLayer`、`DrawUnit`に`group`、`DRAW_UNIT_KIND.GROUP`を足し、`buildDrawUnits(shapes, compoundPaths, groupLayers = [])`を入れ子に対応させた（図形→外から内の`GroupLayer`の並びを引き、開いている`group`の積みとの共通の先頭まで戻して足りない分を開く。`groupLayers`が空なら今と同じ平らな単位）。JSDoc（前提・`group`の`shapes`/`units`・単位にならないもの）と先頭の責務定義の「描く単位」を直した。importは増やしていない。
    *   `ShapeOpacityRules.js`：`listGroupOpacityLayers(items)`を足し（`listShapeItems`をimport。隠れたフォルダは下ごと飛ばす・複合パスのフォルダ自身は入れてその中へ進まない・ロックに依らない）、先頭の決まりのコメントに足した。
    *   `VectorModel.js`：`getGroupOpacityLayers()`（毎回求める照会）とimportを足した。
    *   テスト：`ShapeOpacityRules.test.js`に`listGroupOpacityLayers`（6件）、新規`CompoundPathRules.groupLayers.test.js`（12件）、`VectorModel.opacity.test.js`に2件。
    *   `node --test`は5430件全件合格、`node tools/check-rules.js`は違反0件。画面の起動は未操作（第3引数を渡す所がまだ無く、描画・書き出しは今のまま）。

### タスク5: 描く単位1つの外枠の照会（`SpriteSerializer.computeDrawUnitBounds`・`ShapeExtentReader.getDrawUnitBounds`）
*   **指示** :
    *   `io/SpriteSerializer.js`（このタスクでは`serialize`を変えない）：
        *   `static computeDrawUnitBounds(unit)` → `SpriteBounds|null`：単位の葉の描画要素（図形1つの単位は`unit.shapes[0].toDrawElement()`、複合パスの単位は`buildCompoundPathElement(unit)`、`group`の単位は`unit.units`を再帰で集めたもの）を`#computeBounds`へ渡す。葉を集める非公開の関数（例：`#collectLeafElements(units)`）にしておき、T8の`serialize`でも使う。JSDocに：エディタの`group`の単位の画面外のキャンバスの範囲（`ShapeExtentReader.getDrawUnitBounds`経由）と書き出しの`group`要素の`layerBounds`が同じ値を使うこと、複合パスは複合パスのスタイルの線で囲むこと、`@throws`は`computeShapesBounds`と同じ。
    *   `edit/ShapeExtentReader.js`：`getDrawUnitBounds(unit)` → `SpriteSerializer.computeDrawUnitBounds(unit)`。JSDocに呼び出し元（`main.js`の`renderCurrentState`の`measureGroupBounds`。T6で足す）と、`core/`は`io/`をimportできないためここで求めて渡すこと。引数の型はJSDocの`import()`を使わず`Object`（`CompoundPathRules`の`DrawUnit`）と文で書く。先頭の責務定義の照会の並びに「渡された描く単位1つ（フォルダの入れ子を含む）の外枠」を足す（3行以内）。
    *   このタスクでは呼び出し元を作らない（`main.js`・`CanvasManager`・`serialize`は変えない）。照会を足すだけなので、`node --test`は全件合格し、画面も今のまま開ける。
    *   テスト：
        *   新規`test/io/SpriteSerializer.drawUnitBounds.test.js`（先頭行に単一責務のJSDoc）：図形1つの単位＝`computeShapesBounds([shape])`、複合パスの単位＝複合パスだけの絵の`serialize(items).bounds`、`group`の単位＝中の葉（入れ子の`group`・複合パスを含む）の外枠の和（`serialize`の`bounds`と比べてよい）。単位は`buildDrawUnits`・`listGroupOpacityLayers`（T4）で実物から作る。
        *   `test/edit/ShapeExtentReader.test.js`に`getDrawUnitBounds`が`SpriteSerializer.computeDrawUnitBounds`と同じ値を返すケースを足す。
*   **作業内容** :
    *   `SpriteSerializer.js`：`static computeDrawUnitBounds(unit)`と葉を集める`static #collectLeafElements(units)`（`group`は`units`を再帰・複合パスは`buildCompoundPathElement`・図形1つは`toDrawElement()`）を足した。`serialize`は変更なし。JSDocに範囲の共有・複合パスのスタイルの線・`@throws`を書いた。
    *   `ShapeExtentReader.js`：`getDrawUnitBounds(unit)`と先頭の責務定義の追記（3行以内）。型はJSDocの`import()`を使わず`Object`。
    *   テスト：新規`test/io/SpriteSerializer.drawUnitBounds.test.js`（4件）、`ShapeExtentReader.test.js`に1件。
    *   `node --test`は5435件全件合格、`node tools/check-rules.js`は違反0件。画面の起動は未操作（呼び出し元なし）。

### タスク6: エディタのキャンバスでフォルダをまとめて薄く描く（`DrawUnitRenderer`・`CanvasManager`・`main.js`）
*   **指示** :
    *   新規`core/DrawUnitRenderer.js`（import：`CompoundPathRules`の`DRAW_UNIT_KIND`、`CompoundPathRenderer`の`drawCompoundPath`、`OpacityLayerRenderer`の`drawWithOpacity`）。先頭の責務定義は2章の予定のとおり。
        *   `export function drawUnit(ctx, unit, { shapeOpacities = new Map(), measureShapeBounds = () => null, measureGroupBounds = () => null } = {})`：2章のとおり（図形1つ→`drawWithOpacity(ctx, shapeOpacities.get(shape), () => measureShapeBounds(shape), (target) => shape.draw(target))`、複合パス→`drawCompoundPath(ctx, unit)`、`group`→`drawWithOpacity(ctx, unit.opacity, () => measureGroupBounds(unit), (target) => { for (const child of unit.units) drawUnit(target, child, 同じ引数) })`）。知らない`kind`は何もしない。
        *   JSDocに：`drawWithOpacity`の決まりを書き写さず入れ子で呼ぶだけであること、入れ子の掛け合わせ（内側から画面外のキャンバスにまとめて描いて重ねる）、100%のフォルダは単位にならないので今の命令のまま、命令の並びは`io/CodeExporter.js`の`DRAW_SOURCE`の`drawElements`・`drawElement`とそろえること（変えるときは一致テスト`test/io/CodeExporter.folderOpacity.test.js`を確かめる）、ホバー・アウトライン・ハンドルは描かない（`CanvasManager`が描く）、状態・`VectorModel`を持たず引数だけから描くこと。
    *   `core/CanvasManager.js`：
        *   import を`drawCompoundPath`・`drawWithOpacity`から`DrawUnitRenderer`の`drawUnit`に替える（`buildDrawUnits`は今のまま。`DRAW_UNIT_KIND`が要らなくなれば外す）。
        *   `render`の引数に`groupLayers = []`（`GroupLayer[]`。`buildDrawUnits`の第3引数）と`measureGroupBounds = () => null`（`group`の単位→線を含む外枠）を足す。描く単位の流れは2章のとおり（アウトライン表示は`unit.shapes`の図形ごとに`drawOutline`＋ホバー、そうでなければ`drawUnit(this.ctx, unit, { shapeOpacities, measureShapeBounds, measureGroupBounds })`の後に`unit.shapes`のホバー中の図形の`drawHover`）。
        *   `render`のJSDoc（描画順の(1)、`state.groupLayers`・`state.measureGroupBounds`の説明、`state.shapeOpacities`の「図形1つの描く単位だけに」の説明、`group`の単位ではホバーの強調をまとめて重ねた後に描くこと、アウトライン表示では不透明度をかけないこと、値は引数で受け取りモデルを持たないこと）と先頭の責務定義（「複合パスの描画（描く単位ごとの呼び分け）」→「複合パス・フォルダの不透明度の描画（描く単位ごとの呼び分け。描く単位1つの描き方は`DrawUnitRenderer`）」。3行以内）を直す。
    *   `core/CompoundPathRenderer.js`：先頭の責務定義の3行目「`CanvasManager`から分けてあるのは…（`CanvasManager`が呼ぶ向き）」を、呼ぶのが`DrawUnitRenderer`であることに直す（コードは変えない）。
    *   `core/OpacityLayerRenderer.js`：`drawWithOpacity`のJSDocの「使う所は core/CanvasManager.js・core/ThumbnailRenderer.js」を「core/DrawUnitRenderer.js（入れ子で呼ぶ）・core/ThumbnailRenderer.js」に直す（コードは変えない）。
    *   `main.js`の`renderCurrentState`：`groupLayers: model.getGroupOpacityLayers()`と`measureGroupBounds: (unit) => shapeExtentReader.getDrawUnitBounds(unit)`（T5で足した照会）を渡す。JSDocにフォルダの不透明度の受け渡しを書く（まとめて薄く描く規則・描く単位の入れ子は`CanvasManager`・`DrawUnitRenderer`・`CompoundPathRules`が持ち、ここに判定・計算は書かない）。ほかは変えない。
    *   テスト：
        *   新規`test/core/DrawUnitRenderer.test.js`（偽の`ctx`の作り方は`test/io/CodeExporter.opacity.test.js`・`test/core/OpacityLayerRenderer.test.js`にならう。画面外のキャンバスは`ctx.canvas.ownerDocument.createElement`の偽物で記録する。`globalThis`には代入しない。**注意**：`drawWithOpacity`は画面外のキャンバスを描き先の`ctx.canvas.ownerDocument.createElement('canvas')`で作る（`js/core/OpacityLayerRenderer.js`の`createLayerCanvas`、206〜208行）。入れ子の`group`では、内側の`drawWithOpacity`の描き先が外の画面外のキャンバスの`ctx`になるので、偽の`createElement`が返す偽のキャンバス要素にも`ownerDocument`（同じ偽の`createElement`を持つもの）を持たせ、その`getContext('2d')`が返す偽の`ctx`の`canvas`がその要素を指すようにすること。持たせないと内側は`OffscreenCanvas`へ落ちるか作れず、入れ子の記録を確かめられない）：図形1つの単位の記録が`drawWithOpacity`＋`shape.draw`を直接呼んだ記録と同じ（100%・50%）、複合パスの単位が`drawCompoundPath`の記録と同じ、50%の`group`の単位が画面外のキャンバスに中を描いて`globalAlpha`0.5で`drawImage`する（`measureGroupBounds`に単位が渡る）、入れ子の`group`（内側も画面外のキャンバスの中で同じ描き方）、50%の図形を入れた50%の`group`、0%の`group`は何も描かない、描いた後に描き先の変換・`globalAlpha`が残らない（`save`と`restore`の数がそろう）。
    *   確認：`ThumbnailRenderer`・`ThumbnailRules`・`ItemListWiring`は変えない（図形の行のサムネイルは図形自身の値だけで描かれ、外のフォルダの値を掛けない）。
*   **作業内容** :
    *   `DrawUnitRenderer.js`（新規）：`drawUnit(ctx, unit, { shapeOpacities, measureShapeBounds, measureGroupBounds })`。図形1つ→`drawWithOpacity`＋`shape.draw`、複合パス→`drawCompoundPath`、`group`→`drawWithOpacity`の中で`unit.units`を再帰。知らない`kind`は何もしない。JSDocに入れ子・一致テストの場所・ホバー等は描かないことを書いた。
    *   `CanvasManager.js`：importを`buildDrawUnits`・`drawUnit`に替え（`DRAW_UNIT_KIND`・`drawCompoundPath`・`drawWithOpacity`は外した）、`render`に`groupLayers`・`measureGroupBounds`を足した。描く単位ごとの流れは、アウトライン表示なら`unit.shapes`の図形ごとに`drawOutline`＋ホバー、そうでなければ`drawUnit`の後に`unit.shapes`のホバー中の図形の`drawHover`。JSDoc・先頭の責務定義を直した。
    *   `CompoundPathRenderer.js`・`OpacityLayerRenderer.js`：コメントだけ直した（呼び出し元は`DrawUnitRenderer`）。
    *   `main.js`：`renderCurrentState`が`groupLayers: model.getGroupOpacityLayers()`・`measureGroupBounds: (unit) => shapeExtentReader.getDrawUnitBounds(unit)`を渡す。JSDocを書き足した。
    *   テスト：新規`test/core/DrawUnitRenderer.test.js`（8件。図形1つ・複合パス・50%のgroup・入れ子・50%の図形を入れた50%のgroup・0%・知らないkind・save/restoreの数）。偽のキャンバス要素にも`ownerDocument`を持たせ、入れ子の記録を確かめた。
    *   `node --test`は5443件全件合格、`node tools/check-rules.js`は違反0件。画面の起動は未操作（`CanvasManager`・`main.js`にテストは置かない）。`ThumbnailRenderer`・`ThumbnailRules`・`ItemListWiring`は変えていない。

### タスク7: 書き出したJSの`draw`（`DRAW_SOURCE`）に`group`要素の描き方を足す
*   **指示** :
    *   `io/CodeExporter.js`の`DRAW_SOURCE`：
        *   `function drawElements(ctx, elements)`を足す（JSDoc付き）：`Array.isArray(elements)`でなければ何もしない。そうなら要素ごとに今の`draw`のループと同じ`drawWithOpacity(ctx, resolveOpacity(element), () => readLayerBounds(element.layerBounds), (target) => drawElement(target, element));`。
        *   `draw`のループを`drawElements(ctx, spriteData.elements);`にする（`save`・線の設定・`try`/`finally`・`restore`は今のまま）。
        *   `drawElement`の先頭（`compoundPath`の判定の前）に`if (element.kind === 'group') { drawElements(ctx, element.elements); return; }`。`drawElement`のJSDocに`group`（中の要素を`drawElements`で描く。`elements`が配列でなければ何も描かない。不透明度は呼び出し側の`drawWithOpacity`がかける）を書く。
        *   `resolveOpacity`のJSDocに`group`も図形の要素と同じ読み方であること（`compoundPath`だけが100）を書く（コードは変えない）。
        *   `DRAW_SOURCE`の定数のJSDocに：`group`要素（不透明度が100%未満のフォルダ。中の要素を入れ子に持つ）を`drawWithOpacity`の写しの入れ子で描くこと、エディタ側は`core/DrawUnitRenderer.js`の`drawUnit`と命令の並びをそろえること、一致テスト`test/io/CodeExporter.folderOpacity.test.js`を書き足す。`globalAlpha`の記述（「不透明度を持つ要素（`opacity`が0〜99）以外では明示しない」）が`group`にも当てはまるように直す。
        *   テキストの中で`import`・テンプレート文字列・外部の名前を使わない今の決まりを守る（足すコードは配列とループだけ）。
    *   新規`test/io/CodeExporter.folderOpacity.test.js`（先頭行に単一責務のJSDoc。偽の`ctx`・data URLでの動的importは`test/io/CodeExporter.opacity.test.js`にならう。`globalThis`には代入しない。入れ子の`group`では`drawUnit`側も書き出したJSの`draw`の写し側も内側の画面外のキャンバスを外の画面外のキャンバスの`ctx.canvas.ownerDocument.createElement`で作るので、T6の`test/core/DrawUnitRenderer.test.js`の注意と同じく、偽の`createElement`が返す偽の要素にも`ownerDocument`を持たせる）。このタスクでは手で組んだ描画要素（`SpriteSerializer.serialize`の結果の`elements`を`group`で包んだもの。`layerBounds`は`SpriteSerializer.computeDrawUnitBounds`の値）を使う：
        *   50%の`group`（中に図形2つ）：書き出したJSの`draw`の記録（`draw`の先頭の`save`・線の設定と最後の`restore`を除いた部分）が、同じ図形から作った`group`の描く単位を`drawUnit`で描いた記録と同じ。
        *   入れ子の`group`、50%の図形の要素を入れた50%の`group`、中に`compoundPath`を持つ`group`でも同じ。
        *   0%の`group`は何も描かない、`opacity`が受理しない値の`group`は中を直接描く（100%と同じ記録）、`elements`が配列でない`group`は何も描かない、`layerBounds`が読めない`group`は落とし方（`globalAlpha`だけ）。
        *   `group`の無いデータの記録は今と同じ（今の`test/io/CodeExporter.opacity.test.js`ほかが通ることで確かめる）。
*   **作業内容** :
    *   `CodeExporter.js`の`DRAW_SOURCE`：`drawElements(ctx, elements)`を足し（配列でなければ何もしない。要素ごとに今と同じ`drawWithOpacity(ctx, resolveOpacity(element), …)`）、`draw`のループを`drawElements(ctx, spriteData.elements)`にした。`drawElement`の先頭に`group`なら`drawElements(ctx, element.elements)`を足した。`drawElement`・`resolveOpacity`・`DRAW_SOURCE`定数のJSDoc（`group`の描き方・エディタの`drawUnit`との対応・一致テストの場所・`globalAlpha`の記述）を直した。`resolveOpacity`のコードは変えていない。足したコードは配列とループだけ。
    *   新規`test/io/CodeExporter.folderOpacity.test.js`（17件）：偽のctx（入れ子の画面外のキャンバスにも`ownerDocument`を持たせ深さごとに記録）で、手で組んだ描画要素の書き出したJSの`draw`と、同じアイテムの描く単位を`drawUnit`で描いた記録が、50%のgroup・入れ子・50%の図形を入れた50%のgroup（恒等・倍率2・回転）、複合パスのフォルダ50%で一致すること。`group`の無い絵は直接描くこと、0%は描かない、受理しない`opacity`は100%と同じ、`elements`が配列でなければ中身を描かない、`layerBounds`が読めなければ`globalAlpha`だけ、を確かめた。
    *   `node --test`は5460件全件合格、`node tools/check-rules.js`は違反0件。

### タスク8: 書き出しの描画要素に不透明度が100%未満のフォルダを`group`で書き、エディタの描き方との一致を確かめる（`SpriteSerializer.serialize`）
*   **指示** :
    *   `io/SpriteSerializer.js`（import：`ShapeOpacityRules`の`listGroupOpacityLayers`を今のimport行に足す）：
        *   `serialize`：`buildDrawUnits(listVisibleShapes(items), listCompoundPaths(items), listGroupOpacityLayers(items))`の単位を、要素を作る非公開の関数（例：`#buildElement(unit, opacities)`）で要素にする：複合パス→`buildCompoundPathElement(unit)`（今のまま）、図形1つ→今のまま（効く値が100未満なら`opacity`・`layerBounds`）、`group`→`{ kind: 'group', elements: unit.unitsを再帰で要素にしたもの, opacity: unit.opacity, layerBounds: SpriteSerializer.computeDrawUnitBounds(unit) }`（キー順はこの順）。`bounds`は`#computeBounds(T5の葉を集める関数(units))`（入れ子を平らにした葉の要素だけ。値は今と同じ）。
        *   JSDocを書き足す：`SPRITE_FORMAT_VERSION`（版7は不透明度が100%未満のフォルダを描画要素`group`で表す。版7の中で足した理由（版7をエンジンへ渡す前に足したため版を分けない。古い読み手は未知の`kind`として描かない））、`DrawElement`（`kind`に`'group'`、キー列`group`＝`kind, elements, opacity, layerBounds`、`elements`・`opacity`・`layerBounds`の意味、書かないとき（100%・空・隠れた・複合パスの中のフォルダ）、複合パスのフォルダは中に`compoundPath`1つの`group`で表し`compoundPath`は`opacity`を持たないこと、読む側の決まり（受理しない`opacity`は100%で中を直接描く・`elements`が配列でなければ描かない・`layerBounds`が読めなければ落とし方）、`@property {Array<DrawElement>} [elements]`）、`serialize`（描く単位の入れ子、`bounds`は葉の要素から、100%のフォルダしか無い絵の要素は今と同じ）、`SHAPE_RANGE_BY_KIND`（`group`は入れ物で表に入れず、`#computeBounds`には葉だけを渡すこと。`kind`を足す手順の⑤に、`group`の読み取りは`DrawElementReader.toGroupLayer`であることを足す）、先頭の責務定義（描画要素の組み立てに「不透明度が100%未満のフォルダは`group`」を足す。3行以内）。値の上限100の写しを増やさない。
    *   新規`test/io/SpriteSerializer.folderOpacity.test.js`：
        *   100%のフォルダ（キーなし）だけの絵の`elements`・`bounds`が、同じ絵からフォルダを除いて平らにしたものと同じ（`deepEqual`）。
        *   50%のフォルダ：`group`要素1つ、キー順`kind, elements, opacity, layerBounds`（`Object.keys`）、`elements`が中の図形の要素、`layerBounds`が`computeDrawUnitBounds`と同じ、前後の図形は外に並ぶ。
        *   入れ子（`group`の中に`group`）、50%の図形を入れた50%のフォルダ（内側の図形の要素が`opacity`・`layerBounds`を持つ）、複合パスのフォルダが50%（`group`の中に`compoundPath`1つ・`compoundPath`は`opacity`を持たない）、複合パスのフォルダの中の50%のフォルダは`group`にならない、0%のフォルダは`opacity: 0`で書く。
        *   空のフォルダ・中がすべて隠れたフォルダ・隠れたフォルダは要素を作らない。
        *   最上位の`bounds`が、フォルダの`opacity`を除いた同じ絵の`bounds`と同じ。
    *   `test/io/CodeExporter.folderOpacity.test.js`に一致テストを足す：アイテムの入れ子から`SpriteSerializer.serialize`→`CodeExporter.toModuleText`→動的importした`draw`の記録（`draw`の先頭・最後の分を除く）と、同じアイテムから`buildDrawUnits(listVisibleShapes, listCompoundPaths, listGroupOpacityLayers)`の単位を`drawUnit`（`shapeOpacities: collectShapeOpacities(items)`、`measureShapeBounds: (s) => SpriteSerializer.computeShapesBounds([s])`、`measureGroupBounds: (u) => SpriteSerializer.computeDrawUnitBounds(u)`）で描いた記録が同じ。ケース：50%のフォルダ・入れ子のフォルダ・50%の図形を入れた50%のフォルダ・複合パスのフォルダ（50%）・空のフォルダ・中がすべて隠れたフォルダ（後の2つは画面外のキャンバスを作らない＝`createElement`が呼ばれないことも確かめる）。変換は恒等のほか拡大・回転も1つずつ。
*   **作業内容** :
    *   `SpriteSerializer.js`：`listGroupOpacityLayers`をimportし、`serialize`が3引数の`buildDrawUnits`の単位を非公開の`#buildElement(unit, opacities)`で要素にする（`group`→`{kind, elements, opacity, layerBounds}`、`layerBounds`は`computeDrawUnitBounds(unit)`）。`bounds`はT5の`#collectLeafElements(units)`の葉から求める（値は今と同じ）。`SPRITE_FORMAT_VERSION`・`DrawElement`（`group`のキー列・書かないとき・読む側の決まり・`elements`）・`serialize`・`SHAPE_RANGE_BY_KIND`のJSDoc・先頭の責務定義を書き足した。値の上限100の写しは増やしていない。
    *   新規`test/io/SpriteSerializer.folderOpacity.test.js`（9件）：100%フォルダだけの絵は平らな絵と同じ、50%のフォルダのキー順・elements・layerBounds・前後、入れ子、50%の図形入りの50%フォルダ、複合パスのフォルダ50%（group＞compoundPath）、複合パスの中のフォルダはgroupにならない、0%は書く、空・全部隠れ・隠れたフォルダは要素なし、boundsが不透明度を除いた絵と同じ。
    *   `test/io/CodeExporter.folderOpacity.test.js`に一致テスト（`serialize`→`toModuleText`→動的importの`draw`の記録とエディタの`drawUnit`の記録が同じ。50%・入れ子・50%の図形入り・複合パス50%を恒等・倍率2・回転で、空・全部隠れは画面外のキャンバスを作らない）を足した。
    *   `node --test`は5482件全件合格、`node tools/check-rules.js`は違反0件。

### タスク9: 描画要素から組み立てるときフォルダの不透明度を戻す（`DrawElementReader.toGroupLayer`・`DocumentSerializer.deserializeShapeElements`・`FileContentReader`）
*   **指示** :
    *   `io/DrawElementReader.js`：`static toGroupLayer(element)` → `{ opacity: number, elements: Array }|null`：プレーンなオブジェクトで`kind === 'group'`でなければ`null`（対象外）。`element.elements`が配列でなければ`Error`を投げる（1件の読み飛ばしになる）。そうなら`{ opacity: resolveElementOpacity(element.opacity), elements: element.elements }`（配列は書き換えない）。JSDoc。`toShapeData`の`CONVERTER_BY_KIND`には`group`を足さない（入れ物のため）。先頭の責務定義に「`group`要素（フォルダの不透明度）の読み取り」を足す（3行以内）。
    *   `io/DocumentSerializer.js`：
        *   `deserializeShapeElements(elements, toShapeData, toCompoundShapeData = null, toOpacity = null, toGroupLayer = null)`：要素の並びの読み取りを再帰の非公開の関数にし（例：`#readShapeElements(elements, parentPath, converters, skipped)`）、要素ごとに①`toGroupLayer`が関数なら呼び、オブジェクトを返したら`{ kind: ITEM_KIND.GROUP, opacity: その値, children: 中の elements を同じ関数で再帰に読んだもの }`（id・名前・表示・ロックなし）を入れる（`Error`を投げた・オブジェクトでも`null`でもない値を返したら、その要素の1件の読み飛ばし。`RangeError`は再送出）、②今の`toCompoundShapeData`、③今の`toShapeData`・`toOpacity`の順に試す。読み飛ばしの`path`は入れ子の位置の並び（`[index, j, …]`。`index`は最上位の位置）。中の要素が全部読み飛ばされても空のフォルダとして残す。
        *   JSDocを直す：`deserializeShapeElements`（第5引数、組み立てたフォルダの形、`path`）、クラスのJSDoc（第5引数がオブジェクトを返した要素はフォルダとして読むこと。フォルダの語彙を知るのは`DocumentSerializer`だけ）、先頭の責務定義（描画要素の`group`からのフォルダの組み立てを足す。3行以内）。
    *   `io/FileContentReader.js`：`deserializeShapeElements`の呼び出しに第5引数`(element) => DrawElementReader.toGroupLayer(element)`を足す。クラスのJSDocの規則・`deserializeFromText`のJSDocに、`group`要素は不透明度を持つフォルダ（自動の名前・表示・ロックなし）として戻り、中の`compoundPath`はその中の複合パスのフォルダとして戻ること（見た目は同じ）を書く。
    *   テスト：
        *   新規`test/io/DrawElementReader.group.test.js`：`group`でない要素・オブジェクトでない値は`null`、`opacity`の50・0はそのまま、受理しない値（`101`・`'50'`・`50.5`・キーなし）は100、`elements`が配列でなければ例外、引数を書き換えない。
        *   新規`test/io/DocumentSerializer.shapeElements.group.test.js`：`group`要素がフォルダ（`opacity`）になり中の図形が入る、入れ子の`group`、`group`の中の`compoundPath`が中の複合パスのフォルダになる、中の読めない要素の`path`が`[index, j]`、`elements`が配列でない`group`は1件の読み飛ばし、第5引数を省くと今の読み方（`group`は`toShapeData`で読めず読み飛ばし）。
        *   新規`test/io/SpriteRoundTrip.folderOpacity.test.js`：50%のフォルダ・入れ子・50%の図形を入れた50%のフォルダ・複合パスのフォルダ（50%）・0%のフォルダの絵を書き出し、`source`を除いたJSを`FileContentReader.deserializeFromText`で開き直してもう一度書き出した`elements`が元の`elements`と同じ。`source`入りのJSを開き直したときもフォルダの値が戻る。
*   **作業内容** :
    *   `DrawElementReader.js`：`toGroupLayer(element)`を足した（`group`でなければ`null`、`elements`が配列でなければ例外、そうでなければ`{ opacity: resolveElementOpacity(...), elements }`。`CONVERTER_BY_KIND`には足さない）。先頭の責務定義を直した。
    *   `DocumentSerializer.js`：`deserializeShapeElements`に第5引数`toGroupLayer`を足し、読み取りを非公開の再帰`#readShapeElements(elements, parentPath, converters, skipped)`にした（試す順はフォルダ→複合パス→図形。フォルダは`{ kind: GROUP, opacity, children }`で、id・名前・表示・ロックは`resolveItems`が補う。`path`は`[index, j, …]`。`toGroupLayer`が投げた・不正な値を返したら1件の読み飛ばし）。JSDoc・クラスのJSDoc・先頭の責務定義を直した。
    *   `FileContentReader.js`：第5引数`(element) => DrawElementReader.toGroupLayer(element)`を渡し、JSDoc（規則・`deserializeFromText`）を直した。
    *   新規テスト3本（`DrawElementReader.group.test.js`・`DocumentSerializer.shapeElements.group.test.js`・`SpriteRoundTrip.folderOpacity.test.js`）：指示のとおり。往復は50%・入れ子・50%の図形入り・複合パス50%・0%（`source`なしで開き直して書き出し直した`elements`が元と同じ）と、`source`入りの値の復元。
    *   `node --test`は5501件全件合格、`node tools/check-rules.js`は違反0件。開発資料への影響は無し。

### タスク10: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
*   **指示** :
    *   2章『開発資料の更新予定』と各タスクで追記された項目を、資料冒頭の記載基準に照らして反映する（層の地図・責務の持ち主・ソースの引き方が変わる所だけ。今の形で書き、Phaseの番号・経緯は書かない）。
    *   1章の`core/`内のimportの向きの項を、実装後の実際のimport（`CanvasManager`→`DrawUnitRenderer`、`DrawUnitRenderer`→`CompoundPathRenderer`・`OpacityLayerRenderer`、`ThumbnailRenderer`→`OpacityLayerRenderer`）に合わせる。規則どうしのimportの項が`ShapeOpacityRules`の今のimportと食い違わないか確かめる。
    *   2章の不透明度の2行（`OpacityLayerRenderer`・`ShapeOpacityRules`）を今の形に合わせる。描く単位の作り方の持ち主の1行を足すかを判断し、結果と理由を下に書く。
    *   `node tools/check-rules.js`が通ること。
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`を3か所直した。(1) 1章 `core/`内のimportの向きの項を「`CanvasManager`→`DrawUnitRenderer`／`DrawUnitRenderer`→`CompoundPathRenderer`・`OpacityLayerRenderer`／`ThumbnailRenderer`→`OpacityLayerRenderer`」に変更（実際のimport行をgrepで確認済み）。(2) 2章の不透明度の行を「図形・フォルダの不透明度の効く値…`collectShapeOpacities`・`listGroupOpacityLayers`・`selectOpacityTargets`だけ」に変更。(3) 2章に描く単位の作り方の持ち主の1行（`CompoundPathRules.buildDrawUnits`だけ）を追加。
    *   判断：描く単位の1行は、どのレンダラーにも書けてしまい2か所に書くとエディタと書き出しの見た目がずれるため「足す」。`OpacityLayerRenderer`の行は、入れ子が`drawWithOpacity`の呼び出しだけで誤りではないため変えない。1章の規則どうしのimportの項は、`ShapeOpacityRules`が`ItemTreeRules`・`CompoundPathRules`・`ItemStateRules`・`GroupTreeRules`・`ItemAttributeRules`をimportし、それらが`ShapeOpacityRules`をimportしない（importするのは`VectorModel`・`SpriteSerializer`のみ）ため、「規則の関数が別の規則の関数をimportする向き・一方向」と食い違わず変更なし。`import-rules`の表は変えていない。
    *   `node tools/check-rules.js`は違反0件。

## 5. 懸念事項・要確認ポイント
* **【関係する範囲】の外で読んだファイルと理由**：`js/edit/ShapeExtentReader.js`（エディタの`group`の単位の外枠を、書き出しの`layerBounds`と同じ`SpriteSerializer`の求め方でエディタへ渡す道筋が、今のサムネイル・図形1つの外枠と同じくこのクラスを通るため。`getDrawUnitBounds`を足す対象にした）、`js/core/RemovalRules.js`（フォルダの削除で値が捨てられるか・残るかの確認。先頭と`resolveRemoval`の冒頭だけ）、`js/edit/SnapshotAdapter.js`（取り消しで値が受け継がれるかの確認。`capture`の周りだけ）、`js/check/`（書き出しの要素の`kind`を読んでいないかの確認。grepだけ）、`tools/check-rules.js`（先頭の概要だけ）、`test/`の既存のテストの一部（直す対象の確認）。
* **「書き出したJSのテキストは今と同じ」の読み方（実装統括の判断で確定）**：要件5の「不透明度100%のフォルダしか無い絵の描画要素・書き出したJSのテキストは今と同じにする」は、REQの括弧書き「（フォルダの要素・キーを足さない）」のとおり、埋め込むデータ（`elements`・`bounds`）と`draw`が呼ぶ命令の並びが今と同じであればよい。共通の描画処理`DRAW_SOURCE`のテキストに`group`の描き方が増えること（どの絵の書き出しでもテキストが変わること。16-01で不透明度の写しを足したときと同じ）は許す。T7・T8はこの読み方で進める。
* **ホバーの強調の重なり順**：不透明度が100%未満のフォルダの中の図形のホバーの強調は、フォルダをまとめて重ねた後に描く（その単位の上）。今は図形を描いた直後に描くため、フォルダの中で後ろの図形が前の図形のホバーの強調を覆うことがあったが、100%未満のフォルダの中ではホバーの強調が覆われなくなる。100%のフォルダ・フォルダの外は今のまま。テストプレイで確かめてほしい。
* **描画要素から開き直したときの形**：`group`の中の`compoundPath`は、不透明度を持つフォルダの中の複合パスのフォルダとして戻る（元が「不透明度を持つ複合パスのフォルダ」1つでも、開き直すとフォルダが1段増える）。見た目と、もう一度書き出した要素は同じ。描画要素からの組み立ては今も名前・100%のフォルダ・隠した図形を戻さないので、その範囲の違いとした。
* **T6のテスト**：`DrawUnitRenderer.test.js`の偽の`ctx`は`getTransform`が恒等を返すだけで、画面外のキャンバスの大きさは外枠（`BOUNDS`）から決まる。実画面の見た目（入れ子の重なり・拡大・回転・dpr2でのくっきり）はテストプレイで確かめてほしい。
* **確認用ページ**：`js/check/SpriteCheckInspector.js`は最上位の`elements`の数を出しているので、100%未満のフォルダがある絵では数がフォルダの中身を数えない値になる（確認用ページは変えない範囲のため、そのままにする）。
* **アイコンの絵（`asset/sprite/`）**：古い`DRAW_SOURCE`のまま埋め込まれているが、`group`を含まないので描き直さなくてよい（変えない）。
* **性能**：100%未満のフォルダは描くたびに画面外のキャンバスを入れ子の数だけ作る（使い回す仕組みは今回やらない）。大きく入れ子にした絵での描画の重さはテストプレイで見てほしい。
* **目視で確かめてほしい所**：重なった図形を入れたフォルダを50%にして重なりが濃くならないこと、50%の図形を入れた50%のフォルダが25%に見えること、複合パスのフォルダ50%、拡大・回転・`devicePixelRatio`2でぼけずずれないこと、ホバーの強調・選択の外枠・ハンドル・アウトライン表示が薄くならないこと、書き出したJS・PNG・開き直しで同じに見えること。
* **タスク2の実行メモ**：欄の見出し・`palette/ShapeOpacityField.js`・`main.js`・`ItemListWiring`は変えていない（`getOpacityTargets`・`buildOpacityFieldView`の呼び出しは`ShapeOpacityEditor`だけ）。このタスクの終わりで欄はフォルダの値を変えられ保存されるが、まだ描かない（T6以降）。目視推奨：「図形」パネルでフォルダの行を選び、欄を操作して値が変わり、中の図形の値が変わらないこと。
* **タスク3の実行メモ**：テストでフォルダを入れ子にするには、`setSelection(ids, { groupIds: [内側のフォルダ] })`のように内側のフォルダも選ぶ必要がある（図形のidだけ選んで`groupSelection`すると、内側のフォルダから図形が出て新しいフォルダへ移り、内側のフォルダは空で残る）。一覧でフォルダの行を選んだ状態は、中の図形もすべて選んだうえで`groupIds`を渡す（テスト内の`selectGroup`）。
* **タスク7の実行メモ**：`elements`が配列でない50%の`group`は、中身を描かないが画面外のキャンバスは作って空のまま`drawImage`する（`drawWithOpacity`が内容を見ずに作るため。見た目は変わらない）。テストの`layerBounds`は`computeDrawUnitBounds`の値を使った。開発資料への影響は無し。
* **タスク8の実行メモ**：`SpriteSerializer.serialize`が`group`を書くようになったので、この時点から`DrawElementReader`・`FileContentReader`は`group`を未知の`kind`として読み飛ばす（`source`があれば作業データから読むので影響なし。`source`を除いたJSの開き直しはT9で対応）。開発資料への影響は無し。
* **タスク4の実行メモ**：`buildDrawUnits`は、`groupLayers`の各`shapes`が`shapes`の中で連続し、複合パスの中の図形は1つの`GroupLayer`にすべて入るか入らない前提で動く（`listGroupOpacityLayers`の結果なら満たす。手で組む材料では守ること）。複合パスのフォルダ自身が100%未満のときは、`group`の単位の中に複合パスの単位が1つ入る（`groupId`は同じ）。開発資料への影響は今のところ無し（既存の更新予定のとおり）。
* **タスク9の実行メモ**：`group`要素から戻したフォルダは名前を持たず自動の名前になる。往復テストは、複合パスのフォルダ50%が「フォルダ＞複合パスのフォルダ」として戻り、書き出し直すと同じ`group`＞`compoundPath`になることを確かめている。目視推奨：`source`を除いたJSを開き直して、フォルダの不透明度が戻ること。
* **通しの監査の指摘による修正**：(1) `js/core/VectorModel.js`のクラスのJSDocの不透明度の照会の列に`getGroupOpacityLayers`を足した。(2) `js/core/CanvasManager.js`の描画処理中のコメント「4. 描く単位ごとに描画する」に、不透明度が100%未満のフォルダの入れ子（`group`の単位）を書き足した。どちらもコメントのみで動きは変えていない。
