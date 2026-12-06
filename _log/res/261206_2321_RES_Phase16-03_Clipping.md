# RES: 作業計画・作業レポート (Phase 16-03) : 切り抜き
* 参照元REQ: `./_log/req/261206_2246_REQ_Phase16-03_Clipping.md`

## 1. 作業目的
フォルダの役割に「切り抜き」を足し、切り抜きのフォルダでは、直下の一番下のアイテム（図形、または複合パスのフォルダ）の形（輪郭の内側。線の太さは含まない）の中だけに、その上のアイテム（図形・フォルダ）を出せるようにする（Photoshopのクリッピングマスクの形）。フォルダの役割は「ふつう・複合パス・切り抜き」のどれか1つで、図形の一覧の下の「切り抜き」ボタン・「複合パス」ボタンで切り替え・入れ替えができ（取り消し1件）、一覧ではフォルダの絵と、形を貸している一番下の行の名前の下線で見分けられる。効いている切り抜きの判定は1か所の規則に置き、エディタの描画・当たり判定（見えている所だけで選ぶ）・一覧の見せ方・書き出しが同じ規則を使う。描き方はエディタ側の1か所（`core/DrawUnitRenderer.js`）に置き、書き出したJSの`draw`（`DRAW_SOURCE`）はその写しとして一致テストで確かめる。作業データ・書き出し形式とも版7のまま、キー・要素の追加で表し、切り抜きを使わない絵の作業データ・描画要素・`bounds`・書き出したJSの`draw`の命令の並びは今と同じにする。

## 2. アーキテクチャ設計

### 最初に決めること1：フォルダの役割の持ち方
**今の`compound`のキーはそのまま残し、切り抜きのキー`clip`（`true`のときだけ持つ。ふつうはキーなし）を足す。役割のキーを意味として読み書きするのは、新しい規則のファイル`core/FolderRoleRules.js`だけにする（作業データの読み書きの`DocumentSerializer`を除く）。2つの役割が同時に立たない決まりも`FolderRoleRules`の1か所に置く。**

| 比べた案 | 採らなかった理由／採った理由 |
| --- | --- |
| ①役割を1つのキー（例：`role: 'compound'|'clip'`）にまとめる | 版7の作業データ（すでに`compound: true`で保存された絵）を読むには、版を上げて移行するか、版7の中で2通りの書き方を読み分けることになる。版7のまま足す要件（要件7）と、今の`compound`を読む作業データ・テスト・`deserializeShapeElements`の複合パスの組み立てをすべて書き換える量に見合わない。採らない |
| ②`CompoundPathRules`に`clip`の読み書きも足す | `setCompound(true)`が`clip`を消し、切り抜きの書き込みが`compound`を消す、という相手のキーへの書き込みが2つのファイル・2つの関数に分かれる（2つの役割が同時に立たない決まりが1か所にならない）。`CompoundPathRules`の責務（複合パスの規則）も越える。採らない |
| ③（採る）キーは`compound`・`clip`の2つ、読み書きは`FolderRoleRules`の1か所 | 作業データの互換（版7のまま。今の`compound: true`の絵はそのまま読める）を保ち、`clip`は`compound`と同じ書き方（`true`のときだけ書く）で足せる。役割は`readFolderRole(item)`が`'normal'|'compound'|'clip'`の1つの値で答え、書くのは`setFolderRole`だけなので、2つが同時に立たない決まりが1か所に収まる |

*   **`core/FolderRoleRules.js`（新規。importは`ItemTreeRules`だけ＝フォルダ・一覧の規則の2段目）**：
    *   `FOLDER_ROLE`＝`{ NORMAL: 'normal', COMPOUND: 'compound', CLIP: 'clip' }`。
    *   `readFolderRole(item)`：フォルダで`compound === true`かつ`clip !== true`なら`COMPOUND`、`clip === true`かつ`compound !== true`なら`CLIP`、それ以外（図形・キーなし・`true`でない値・両方`true`）は`NORMAL`。
    *   `normalizeFolderRoleKeys(group)`：フォルダの役割のキーを受理する形に書き換える（`readFolderRole`の結果のキーだけを`true`で残し、ほかのキーを消す）。呼ぶのは`ItemAttributeRules.resolveItems`の不備の補いだけ（写した新しいアイテムに対して呼ぶ）。
    *   `setFolderRole(items, id, role)`：idのフォルダの役割を変えた新しい入れ子（そのキーだけを`true`、ほかの役割のキーは消す。`NORMAL`なら両方消す）。変わらない（無いid・フォルダでない・同じ役割）なら引数と同じ参照。今の`setCompound`の形（通り道と変わるフォルダだけ写す・図形インスタンスは共有）をそのまま広げる。
    *   `resolveFolderRoleToggle(items, id, role)`：ボタン（役割`role`）を押したときの変更`{ id, role: 今がroleならNORMAL、ちがえばrole }`。無い・フォルダでないなら`null`。複合パスのフォルダで切り抜きを押すと`CLIP`、切り抜きのフォルダで複合パスを押すと`COMPOUND`（入れ替え）になる。
*   **`CompoundPathRules`の変更**：`isCompoundGroup(item)`は`readFolderRole(item) === FOLDER_ROLE.COMPOUND`に委ね、`compound`を直接読まない。`setCompound`・`resolveCompoundToggle`は`FolderRoleRules`の`setFolderRole`・`resolveFolderRoleToggle`に置き換えて消す（呼び出し元は`VectorModel.setGroupCompound`と`CompoundPathEditor.toggle`だけ）。`collectCompoundGroupIds`は今のまま（`isCompoundGroup`を使う）。
*   **`VectorModel`**：`setGroupCompound(id, compound)`を`setGroupRole(id, role)`（`setFolderRole`へ委ねる。変わらなければ通知せず`false`）に置き換える。
*   **受理しない値（要件7）**：今の`compound`の前例（`true`でない値はキーを消してふつうに補い、フォルダを読み飛ばさない）に合わせる。`clip`が`true`でない値はキーを消す。`compound: true`と`clip: true`が同時にあるものは、どちらとも決められないので両方を消してふつうのフォルダに補う（読み飛ばさない）。補うのは`resolveItems`（→`normalizeFolderRoleKeys`）。作業データの版6以前からの変換（`MIGRATIONS[6]`）は、フォルダの要素から`clip`も除く（版7で足したキー。今までの絵は切り抜きなしで開く）。

### 最初に決めること2：効いている切り抜きの決まりの置き場
**新しい規則のファイル`core/ClipGroupRules.js`に、効いている切り抜きの判定（一番下が形を貸せるか・形を貸す範囲・隠れたときの扱い）を1つの非公開の関数で置き、そこから材料（`listClipLayers`）・当たり（`isInsideClipShape`・`isShownThroughClips`）・下線（`collectClipBaseIds`）を答える。** 描画（`buildDrawUnits`→`DrawUnitRenderer`）・当たり判定（`PointHitRules`）・一覧の見せ方（`ItemRowRules`）・書き出し（`SpriteSerializer`）は、これらの答えだけを使い、数え直さない（今の`listCompoundPaths`と同じ形）。

*   **一番下の決め方**：切り抜きのフォルダの`children[0]`（直下のアイテムのうち描画順で一番下のもの）。中のフォルダの中までは下りない。
*   **効いている切り抜きのフォルダ**（非公開の関数`findEffectiveClips(items)`。前順にたどる）：次をすべて満たすフォルダ。
    1.  `readFolderRole(item) === CLIP`（`ClipGroupRules.isClipGroup`）。
    2.  上のフォルダのどれも複合パスでない（複合パスの中では内側の役割は効かない。今の複合パスの決まりどおり。複合パスの中の図形として描く）。
    3.  直下のアイテムが2つ以上（1つだけ・空ならふつうのフォルダと同じ）。
    4.  一番下が「形を貸せる種類」：図形で`shape.isFillable()`が真（四角・円・閉じたパス。塗りをOFFにした閉じた図形も含む）、または複合パスのフォルダ（`isCompoundGroup`）。
        *   **「塗りの範囲を持たない図形」は図形の公開メソッド`isFillable()`が偽のもの**（直線・曲線・弧・開いたパス）。これらとふつうのフォルダ・切り抜きのフォルダが一番下なら効かない（ふつうのフォルダと同じく中身を全部そのまま描く。切り抜きのフォルダが一番下なら、その内側の切り抜きは内側で効く）。
    *   表示（目）・ロックは`findEffectiveClips`の判定に入れない（一番下が隠れていても材料`listClipLayers`には形が無い層として入り、上のアイテムを見えなくする。下の「形が無い」）。ただし隠れた一番下は形を貸せない側なので、下線は引かない（下の「下線」）。
*   **形を貸す範囲（`ClipLayer.baseShapes`）**：
    *   一番下が図形：その図形1つ。範囲はその図形の輪郭（`appendOutline`のパス）の内側を`evenodd`で数えた所＝`isInsideOutline`が真の所。線の太さの分は含まない。
    *   一番下が複合パスのフォルダ：その複合パス（`listCompoundPaths`の結果）の中の見えている図形すべて。範囲は中の図形の輪郭を`evenodd`で数えた所（穴のあいた形。複合パスの塗られた所と同じ範囲）。複合パスの塗りの有無（`fillColor`）は問わない（塗りOFFの閉じた図形と同じく、形として貸す）。
    *   描き方の`clip('evenodd')`と当たりの`isInsideOutline`の偶奇が同じ規則になるよう、図形1つでも`evenodd`にそろえる（図形1つの塗りは`nonzero`なので、自己交差した閉じたパス（五芒星など）だけは真ん中が形に入らない。5章に書く）。
    *   一番下の形は毎回の描画・当たりで今の図形から求める（図形を動かす・変形する・頂点を編集すると上の図形の出る範囲も変わる）。
*   **形が無いとき（隠れたとき）**：一番下が隠れている（`ItemStateRules`の`hidden`）、または一番下の複合パスの中の見えている図形が無い（空・すべて隠れた）ときは、`baseShapes`が空＝形が無い。上のアイテムの図形は描かず、当たらず、書き出さない（Photoshopと同じく見えない）。
*   **材料`listClipLayers(items)` → `ClipLayer[]`**（前順。外の切り抜きが先）：効いている切り抜きのフォルダごとに`{ groupId, baseShapes, shapes }`。`shapes`は一番下より上のアイテムの中の見えている葉の図形（描画順。入れ子のフォルダ・複合パスの中を含む）。
    *   形があるもの：`shapes`から、形の無い層の`shapes`に入る図形すべて（見えなくなる図形。入れ子の内外を問わない）を除き、1つ以上残るときだけ入れる。
    *   後続タスク（描く単位）の前提：形のある層の`shapes`は、形の無い層の`shapes`と重ならない。
    *   形が無いもの：`baseShapes: []`で、`shapes`が1つ以上のときだけ入れる（描く単位・当たりが「この`shapes`は見えない」と知るため）。
    *   上のアイテムがすべて隠れている・切り抜きのフォルダ自身が隠れているときは入らない（描くものが無い）。
    *   typedef `ClipLayer`は描く単位の材料なので`CompoundPathRules`に置く（今の`GroupLayer`を`CompoundPathRules`に置き、`ShapeOpacityRules`が作る前例と同じ。`ClipGroupRules`は`CompoundPathRules`を import するので、逆向きの参照を作らないため）。
*   **当たり**：`mapClipLayersByShape(clipLayers)`（切り抜かれる図形→それを切り抜く`ClipLayer`の並び。外→内）、`isInsideClipShape(layer, x, y)`（`baseShapes`が空なら偽。`baseShapes`の`isInsideOutline`が真の数が奇数なら真）、`isShownThroughClips(layersByShape, shape, x, y)`（その図形を切り抜くすべての`ClipLayer`で`isInsideClipShape`が真。切り抜かれていない図形は常に真）。
*   **下線`collectClipBaseIds(items)` → `Set<string>`**：効いている切り抜きのフォルダのうち、一番下が形を貸せるもの（形を貸す図形が1つ以上あるもの）の一番下の行のid（`itemIdOf`。図形のid、または複合パスのフォルダのid）。REQ要件1「下線は、切り抜きが効いているとき（要件3で形を貸せるとき）だけ引く」と要件3「一番下を隠したときは、形が無いもの」により、次のときは入れない：一番下が隠れている、一番下の複合パスの中の見えている図形が無い（空・すべて隠れた）、切り抜きのフォルダ自身が隠れている。形を貸す図形の求め方（`ClipLayer.baseShapes`と同じ）は非公開の1つの関数にまとめ、`listClipLayers`と`collectClipBaseIds`の両方がそれを使う（数え直さない）。上のアイテムの見え方（すべて隠れている等）には依らない。
*   **`isClipGroup(item)`・`collectClipGroupIds(items)`**：役割が切り抜きか（`readFolderRole`に委ねる）と、切り抜きのフォルダのid（入れ子の中・隠れたもの・効かないものも）。一覧のフォルダの絵・ボタンの押された見た目が使う。
*   **置き場の理由**：`core/`の状態を持たない規則に置くのは、描画（`core/`）・当たり（`core/`）・一覧（`core/`の`ItemRowRules`）・書き出し（`io/`は`core/`をimportできる）の4か所が使うため（`CompoundPathRules`と同じ理由）。`CompoundPathRules`に足さないのは、その責務（複合パスの規則）を越えるため。`ClipGroupRules`は`ItemTreeRules`・`ItemStateRules`・`GroupTreeRules`・`FolderRoleRules`・`CompoundPathRules`を import し、どれも`ClipGroupRules`を import しない（一方向）。

### 最初に決めること3：描く単位への足し方
**`buildDrawUnits(shapes, compoundPaths, groupLayers = [], clipLayers = [])`に第4引数（`listClipLayers`の結果）を足し、新しい描く単位の種類`clip`を作る。** 単位は`{ kind: 'clip', groupId, shapes, base, clipShapes, units }`。

*   `base`：一番下の描く単位1つ（図形1つ／複合パス1つ／不透明度が100%未満の複合パスのフォルダなら`group`の中に複合パス1つ）。切り抜かずにそのまま描く。
*   `clipShapes`：形を貸す図形（`ClipLayer.baseShapes`。空にはならない）。
*   `units`：切り抜かれる描く単位（描画順。図形1つ・複合パス1つ・`group`・内側の`clip`。1つ以上）。
*   `shapes`：`[...baseShapes, ...ClipLayer.shapes]`（中の葉の図形すべて。ホバーの強調・アウトライン表示が使う）。
*   **形が無い`ClipLayer`（`baseShapes`が空）の`shapes`は、単位にしない（飛ばす）。** `group`の単位の`shapes`からも除く（除くものが無ければ今と同じ`GroupLayer.shapes`の参照を使う）。飛ばした結果、図形が1つも出ない`group`は作られない（今の「最初に出会った図形で開く」作りのため）。
*   **入れ子の作り方**：今の積み（スタック）の作りを、`group`と`clip`の両方を「入れ物」として扱うように広げる。
    *   入れ物の並び＝`groupLayers`と形のある`clipLayers`を合わせ、入れ物の図形の集まり（`group`は`GroupLayer.shapes`から見えなくなる図形を除いたもの、`clip`は`baseShapes`＋`shapes`）の数の多い順に安定に並べる（同じ数なら`groupLayers`が先、`groupLayers`どうしは今の順）。フォルダの入れ子は互いに含むか交わらないかのどちらかなので、図形ごとにその図形を含む入れ物をこの順に並べると外→内になる。同じ数になるのは「同じフォルダの不透明度と切り抜き」「中が切り抜きのフォルダ1つだけの不透明度のフォルダ」だけで、どちらも`group`が外でよい（JSDocに理由を書く）。
    *   図形（複合パスは今どおり最初の中の図形）ごとに、積みとの共通の先頭まで戻し、足りない入れ物を外から開く。入れ物の単位を置く先・図形の単位を置く先は「積みの一番上の入れ物」で、`group`なら`units`、`clip`なら、その図形（開く入れ物ならそれを開いた図形）が`clipShapes`に入っていれば`base`、そうでなければ`units`。
    *   `clipLayers`が空（省略）なら今と同じ単位（同じ形・同じ順）を返す。
*   **入れ子の順（要件で決めるもの）**：
    *   不透明度のある切り抜きのフォルダ：`group`（不透明度）の中に`clip`1つ（同じフォルダは`group`が外）。フォルダ全体（一番下と切り抜かれた上のアイテム）がまとめて薄くなる。
    *   切り抜きの中の切り抜き：外の`clip`の`units`に内側の`clip`（内側の一番下も外の形で切り抜かれる）。
    *   切り抜きの中の不透明度のあるフォルダ：`clip`の`units`に`group`（画面外のキャンバスにまとめて描いた絵を、切り抜いた所にだけ重ねる）。
    *   一番下が不透明度のある複合パスのフォルダ：`clip`の`base`が`group`（中に複合パス1つ）。一番下が不透明度のある図形：`base`は図形1つの単位（図形の不透明度は`drawUnit`がかける）。
    *   不透明度のフォルダの中の切り抜き：`group`の`units`に`clip`。
*   **描き方（`core/DrawUnitRenderer.js`の`drawUnit`に足す。エディタ側で切り抜きの描き方を書くのはここだけ）**：`clip`の単位は、`drawUnit(ctx, unit.base, 同じ引数)` → `ctx.save()` → `ctx.beginPath()` → `unit.clipShapes`の図形ごとに`shape.appendOutline(ctx)` → `ctx.clip('evenodd')` → `unit.units`を順に`drawUnit(ctx, 子, 同じ引数)` → `ctx.restore()`。`restore`で`clip`は残らない（後に描く図形・ホバーの強調・選択の外枠・ハンドルは切り抜かれない）。`clip`の範囲は今の変換（`dpr`×ビュー変換）の上のワールド座標のパスで作るので、拡大・回転・`devicePixelRatio`2でも縁がずれない。中の`group`の`drawWithOpacity`は、`clip`の効いた描き先へ`drawImage`するので切り抜かれる（`drawWithOpacity`は`clip`を触らない）。
*   **`CanvasManager.render`**：`state.clipLayers`（省略時は空）を受けて`buildDrawUnits`の第4引数に渡すだけ。いちばん外の単位ごとに`drawUnit`の後で`unit.shapes`のホバー中の図形の`drawHover`を描く今の流れのまま（`clip`の単位では`restore`の後に描くので、ホバーの強調は切り抜かれない）。アウトライン表示は今どおり`unit.shapes`の図形ごとに`drawOutline`（切り抜かない）。一番下が形を持たない（隠した）切り抜きの上の図形は描く単位から外れる（どの単位の`shapes`にも入らない）ので、アウトライン表示・一覧の行からのホバーの強調にも出ない（隠した図形と同じく出さない）。
*   **単位1つの外枠（`SpriteSerializer.computeDrawUnitBounds`の葉）**：`clip`の単位の葉は`base`の葉と`units`の葉（`clipShapes`は`base`の図形なので重ねて数えない）。切り抜かれて見えない部分も含めた、図形全部の範囲になる（`bounds`・PNGの範囲は今のまま）。

### 最初に決めること4：書き出し形式での表し方
**効いている切り抜きのフォルダ1つ（描く単位`clip`）を、新しい描画要素`kind: 'clip'`1つで表す。キー列は`kind, base, outlines, elements`。**

*   `base`：一番下の描画要素1つ（図形1つの要素（不透明度があれば`opacity`・`layerBounds`付き）・`compoundPath`・中に`compoundPath`1つを持つ`group`）。切り抜かずにそのまま描く。
*   `outlines`：形を貸す輪郭の配列（`compoundPath`の`outlines`と同じ形＝図形の`toDrawElement()`からスタイルの7キーを除いたもの）。読む側は`evenodd`で`clip`する。`base`から輪郭を掘り出す読み方を`draw`に持たせないため、明示して持つ（`base`が`group`でも同じ読み方で済む）。
*   `elements`：切り抜かれる描画要素（図形1つの要素・`compoundPath`・`group`・内側の`clip`。描画順。1つ以上）。
*   `opacity`・`layerBounds`は持たない（切り抜きのフォルダの不透明度は外の`group`で表す。`compoundPath`と同じく、読む側は`clip`の`opacity`を無視して100%）。
*   **入れ子**：描く単位の木をそのまま要素の木にする（`group`の`elements`・`clip`の`base`・`elements`に入れ子で入る）。
*   **最上位の`bounds`**：今どおり葉の描画要素だけから求める（`clip`は`base`の葉と`elements`の葉。`outlines`は数えない）。切り抜かれて見えない部分も含めた範囲で、切り抜きの役割が無いときと同じ値。`clip`は`SHAPE_RANGE_BY_KIND`に入れない（入れ物で形を持たない。`group`と同じ扱い）。
*   **形が無い切り抜き**の上のアイテムは描く単位にならないので要素も作らない（隠した図形と同じく`elements`・`bounds`に入らない）。効いていない切り抜きのフォルダ（一番下が形を貸せない・中が1つ・空・複合パスの中）は要素を作らない（ふつうのフォルダと同じ平らな要素）。このため切り抜きを使わない絵の`elements`・`bounds`は今と同じ。
*   **書き出したJSの`draw`（`DRAW_SOURCE`）**：`drawElement`の先頭で`kind === 'clip'`なら`drawClip(ctx, element)`：`base`がオブジェクトなら`drawElements(ctx, [element.base])`（不透明度・`group`は今の読み方のまま）→ `outlines`が空でない配列で全輪郭の`canTrace`が真のときだけ `ctx.save()` → `ctx.beginPath()` → `traceOutlines(ctx, outlines)` → `ctx.clip('evenodd')` → `drawElements(ctx, element.elements)`（配列でなければ何もしない）→ `ctx.restore()`（輪郭が読めないときは`base`だけ描いて終わる）。`resolveOpacity`は`clip`を100にする。エディタの`drawUnit`と同じ命令の並びになり、一致テストで確かめる。古い読み手は未知の`kind`として描かない（版7はエンジンへまだ渡していないので、版7の中で足す。版は上げない）。
*   **描画要素から組み立て直すとき**：新しい`DrawElementReader.toClipGroup(element)`が`clip`なら`{ base, elements }`（`base`がオブジェクトでない・`elements`が配列でないなら例外）、`clip`でなければ`null`。`outlines`は読まない（形は一番下から戻る）。`DocumentSerializer.deserializeShapeElements`の第6引数`toClipGroup`で受け、`DocumentSerializer`がフォルダ（`kind: 'group'`・`clip: true`）を組み立て、`[base, ...elements]`を中身として同じ変換関数で読む（フォルダの語彙を知るのは`DocumentSerializer`だけ）。
    *   `base`が「中に`compoundPath`1つだけを持つ`group`」なら、不透明度のある複合パスのフォルダ1つ（`compound: true`・`opacity`）として読む（2段のフォルダにすると一番下がふつうのフォルダになり形を貸せなくなるため。書き出しでこの形の`base`になるのは不透明度のある複合パスのフォルダだけ）。
    *   `base`が読み飛ばされたときは`clip`を付けない（ふつうのフォルダとして`elements`を読む。上のアイテムが一番下に繰り上がって形を貸すのを避けるため）。
    *   外の`group`（不透明度のある切り抜きのフォルダ）は、今の`group`の読み方どおり不透明度のフォルダの中に切り抜きのフォルダが入った2段で戻る（見た目は同じ。複合パスのフォルダの不透明度の前例と同じ）。
    *   `source`があるときは今どおり作業データから読む（`clip`のキーが作業データに入る）。

### 値が通る道筋の表

| 道筋 | 扱い | どこで・どうなるか |
| --- | --- | --- |
| 作業データの読み書き（変換・検証。`DocumentSerializer`・`ItemAttributeRules.resolveItems`） | 役割を受け継ぐ | フォルダの要素に`(clip)`（`true`のときだけ。`compound`と同時には書かない）を書き、読むときは要素の値を写して`resolveItems`→`normalizeFolderRoleKeys`が補う（`true`でない値・両方`true`はふつう。読み飛ばさない）。版6以前は`MIGRATIONS[6]`がフォルダの`clip`を除く（切り抜きなしで開く） |
| 切り抜きのボタン（`ItemListWiring`→`CompoundPathEditor.toggleClip`→`resolveFolderRoleToggle`→`VectorModel.setGroupRole`） | 切り抜きを効かせる | 押すと役割を変える（ふつう→切り抜き、切り抜き→ふつう、複合パス→切り抜きの入れ替え）。1件の編集（`beginEdit`・`commitEdit`）。押せる条件・押された見た目は`GroupCommandRules.resolveClipButtonState`・`canToggleClip` |
| 複合パスのボタン・メニューの「複合パス」（`CompoundPathEditor.toggle`） | 捨てる | 押すと役割を変える（ふつう⇔複合パス、切り抜き→複合パスの入れ替え）。切り抜きのフォルダでは切り抜きの役割を捨てて複合パスに入れ替わる（`clip`のキーは消える）。今の経路のまま、中身を`resolveFolderRoleToggle(items, id, COMPOUND)`・`setGroupRole`にする。1件の編集 |
| フォルダにまとめる（`GroupEditor.groupSelection`→`wrapUnits`） | ふつうにする | 新しいフォルダは役割のキーを持たない。中に入るフォルダは自分の役割を保つ。変更なし（テストで確認） |
| 空のフォルダを足す（`GroupEditor.addEmptyGroup`） | ふつうにする | 同上。変更なし（テストで確認） |
| フォルダの解除（`GroupEditor.ungroupSelection`→`unwrapGroups`） | 捨てる | 解除したフォルダの行が消えるので切り抜きも消え、中身はそのまま外へ出て切り抜かれずに描かれる。取り消しで戻る。変更なし（JSDocに書き、テストで確認） |
| フォルダに入れる・出す・並べ替え（`ShapeOrderEditor`→`rearrangeItems`／一覧の行のドラッグ） | 役割を受け継ぐ | 行の写し（`{...item}`）で`clip`を保つ。一番下が入れ替わると、毎回の判定（`findEffectiveClips`）が新しい一番下で形を貸す・貸せないを決め直し、新しい一番下で切り抜きが効く（下線も移る）。変更なし（テストで確認） |
| 複製・コピーと貼り付け（`ClipboardController`→`DocumentSerializer`→`ShapeInserter`） | 役割を受け継ぐ | 作業データ経由なので`clip`を保って新しいidで入る。変更なし（JSDocに書き、テストで確認） |
| 取り消しとやり直し（`SnapshotAdapter`→`DocumentSerializer`） | 役割を受け継ぐ | `clip`が作業データに入るので履歴の比較・記録の対象になる。切り替え・入れ替えは1件。変更なし（テストで確認） |
| フォルダの削除（`GroupEditor.removeSelection`→`resolveRemoval`） | 捨てる | 消えたフォルダの役割は消える（取り消しで戻る）。変えられない中身が残ってフォルダが残るときはその役割を受け継ぐ。変更なし |
| 名前の変更・表示/ロックの切り替え・折りたたみ・不透明度の欄 | 役割を受け継ぐ | 行の写しで保つ。変更なし。一番下を隠すと形が無くなり上のアイテムが見えない（一番下の行の下線も消える） |
| エディタのキャンバスの描画（`CanvasManager.render`→`buildDrawUnits`→`DrawUnitRenderer.drawUnit`） | 切り抜きを効かせる | `clip`の単位を`save`→`clip('evenodd')`→`restore`で描く。ホバーの強調・選択の外枠・ハンドル・アウトライン表示・作成中の図形は切り抜かない。一番下が形を持たない（隠した）切り抜きの上の図形は描く単位から外れるので、アウトライン表示・一覧の行からのホバーの強調にも出ない（隠した図形と同じく出さない。`render`は`unit.shapes`をなぞって`drawOutline`・`drawHover`を呼ぶため） |
| 図形の一覧の見せ方（`ItemRowRules`→`ItemListPanel`） | 切り抜きを効かせる | 切り抜きのフォルダの絵（`is-clip`。効かない所にあっても役割を持てば出す）、形を貸している一番下の行の名前の下線（`is-clip-base`。`collectClipBaseIds`。一番下・切り抜きのフォルダが隠れているとき、一番下の複合パスの中の見えている図形が無いときは引かない） |
| 図形の一覧のサムネイル（`ItemListWiring`→`ThumbnailRenderer`） | 今のまま（触れない） | 図形自身を切り抜かずに描く。フォルダの行にサムネイルは足さない（確認のみ） |
| 当たり判定（クリック・ホバー。`InputTracker`→`PointHitRules.classifyPointHit`） | 切り抜きを効かせる | 第9引数`clipLayers`を受け、切り抜かれる図形は`isShownThroughClips`が真の点でだけ輪郭・塗りに当たる（見えていない所は素通りして奥・一番下へ）。形が無い切り抜きの上のアイテムは当たらない。頂点のハンドルの当たりは今のまま |
| 範囲選択（ドラッグで囲む） | 今のまま（触れない） | 見えていない部分も含めた図形の形で判定する（形が無い切り抜きの上のアイテムも今どおり囲めば選ばれる）。変更なし |
| 選択の外枠・ステータスバー・整列・表示を合わせる | 今のまま（触れない） | 図形全部の範囲（`ShapeExtentReader`・`#computeBounds`）。変更なし |
| 書き出しの描画要素（`SpriteSerializer.serialize`） | 切り抜きを効かせる | `clip`の単位を`clip`要素（`kind, base, outlines, elements`）にする。効いていない切り抜き・切り抜きを使わない絵は今と同じ要素 |
| 書き出しの`bounds` | 今のまま（触れない） | 葉の要素（`clip`は`base`と`elements`の葉）から求めるので、切り抜かれて見えない部分も含む。形が無い切り抜きの上のアイテムは要素にならないので入らない（隠した図形と同じ） |
| 書き出したJSの`draw`（`CodeExporter`の`DRAW_SOURCE`） | 切り抜きを効かせる | `drawClip`で`base`→`save`→`clip('evenodd')`→`elements`→`restore`。エディタの`drawUnit`の写し（一致テスト） |
| 描画要素からの組み立て（`DrawElementReader.toClipGroup`・`DocumentSerializer.deserializeShapeElements`の第6引数・`FileContentReader`） | 役割を受け継ぐ | `clip`要素を切り抜きのフォルダに組み立てる（`base`の不透明度のある複合パスの特例・`base`が読めないときはふつう）。`source`があれば作業データから |
| PNG出力（`SpriteRasterizer`） | 今のまま（触れない） | 書き出したJSの`draw`で描くので、コードを変えずに切り抜きが効く（確認のみ）。範囲は`bounds`で今のまま |

### 要件1: 切り抜きへの切り替えと一覧での見分け方
*   **ボタン**：`index.html`の`.item-list-footer`の「複合パス」ボタンの右に「切り抜き」ボタン`#item-list-clip`（`class="item-list-clip"`・`aria-pressed`・`disabled`）を足す。押し方・押せる条件・押された見た目は複合パスと同じ（`GroupCommandRules.resolveClipButtonState({ unitIds, selectedGroupIds, isEditable, isClip })`・`canToggleClip({ state, isDragging, isRowDragging, isLocked })`。中身は複合パスのものと共有の非公開の関数）。ショートカット・メニューの項目は足さない。
*   **240pxに収める見せ方**：今の文字つきのボタンを3つ並べると約250px（`＋`とフォルダの絵のボタン約54px＋文字4つの役割のボタン約92px×2＋間）で、帯の中の幅（約223px）に収まらない。**複合パス・切り抜きの2つのボタンを、フォルダの絵だけのボタン（`title`に今の説明、`aria-label`に「複合パス」「切り抜き」）にする**（約36px×2。合わせて約140pxで収まる）。押された見た目（青の枠）・押せない見た目は今のまま。文字を小さく・余白を詰めて収める案は、フォントの差で溢れやすいので採らない。
*   **フォルダの絵**：切り抜きのフォルダの絵`.item-row-folder-icon.is-clip`は、地の色を変え（新しい配色の名前`--color-clip-folder-icon`）、真ん中に白の鉤（左と下の辺だけの小さな四角。Photoshopの切り抜きの矢印に見立てる）を描く。複合パスの絵（青・丸い穴）・ふつうの絵（黄）と見分けられる。
*   **下線**：形を貸している一番下の行の名前（`.item-row-name`）に`is-clip-base`を付け、CSSで`text-decoration: underline`。判定は`ClipGroupRules.collectClipBaseIds`（効いている切り抜きの、形を貸せる一番下だけ。一番下・切り抜きのフォルダが隠れているとき、一番下の複合パスの中の見えている図形が無いときは入らない）を`ItemRowRules`が`clipBase`として行に載せる。
*   **判定は規則のファイル**：ボタンの状態は`GroupCommandRules`、フォルダの絵（`clip`）・下線（`clipBase`）は`ItemRowRules`（→`ClipGroupRules`）。`ItemListPanel`は`RowView`の`clip`・`clipBase`と`renderClipButton({ enabled, pressed })`の値を当てるだけ（importなし）。`ItemListWiring`は規則を呼んで渡すだけ。

### 要件2: 切り抜いて描くこと
*   「最初に決めること2・3」のとおり。描いた後に`clip`を残さない（`save`/`restore`の対で囲み、ホバーの強調・外枠・ハンドルは`CanvasManager`が単位の`restore`の後に描く）。

### 要件3: 一番下が形を貸せないとき
*   「最初に決めること2」のとおり（隠れた一番下＝形が無い＝上のアイテムは見えない。ふつうのフォルダ・切り抜きのフォルダ・`isFillable()`が偽の図形が一番下＝効かない。中が1つ・空＝効かない。外の複合パスの中＝効かない）。

### 要件4: 当たり判定と選択
*   `PointHitRules.classifyPointHit(shapes, isSelected, x, y, tolerance, includeFill, includeHandles, compoundPaths, clipLayers = [])`。`findBodyHit`の2つの段（選択集合の輪郭の優先・手前からの輪郭または塗り）のどちらでも、`isShownThroughClips(mapClipLayersByShape(clipLayers), shape, x, y)`が偽の図形は飛ばす（見えている所だけで選ぶ）。`InputTracker.#classifyPoint`が`this.model.getClipLayers()`を渡す。範囲選択・外枠・ステータスバー・整列・`bounds`・PNGの範囲は変えない。

### 要件5: フォルダの操作での扱い
*   道筋の表のとおり。コードは変えず（役割は行の写しと作業データで受け継がれ、新しいフォルダは役割のキーを持たない）、`GroupEditor`・`ClipboardController`・`ShapeInserter`のJSDocに書き、通しのテストで確かめる。

### 要件6: 見え方がそろうこと
*   エディタ（`drawUnit`）と書き出したJSの`draw`（`drawClip`）が同じ単位の木から同じ命令の並びで描く（一致テスト）。PNG出力は書き出したJSの`draw`。開き直しは作業データ（`source`）・描画要素の両方で役割が戻る（往復テスト）。サムネイルは変えない。

### 要件7: データの持ち方
*   作業データ：フォルダの要素`{ type: 'group', id, name, visible, locked, (opacity), (collapsed), (compound), (clip), children }`。版7の説明（`CURRENT_DOCUMENT_VERSION`・`DocumentData`・`MIGRATIONS`のJSDoc）に書き足す。
*   書き出し形式：`clip`要素（「最初に決めること4」）。版7の説明（`SPRITE_FORMAT_VERSION`・`DrawElement`・`serialize`・`SHAPE_RANGE_BY_KIND`のJSDoc）に書き足す。

### 要件8: 今までどおり
*   `clipLayers`が空なら`buildDrawUnits`は今と同じ単位を返し、描画・当たり・書き出しは今と同じ。`compound`の読み書きは`FolderRoleRules`へ移るが、値と作業データの形は変わらない。既存のテストは、置き換えた関数（`setCompound`・`resolveCompoundToggle`・`setGroupCompound`）の呼び出しの直しだけで通る。

### 要件9: 自動テスト
*   各タスクの4章の「テスト」の項。DOMの部品・配線・画面の描画の見た目（`ItemListPanel`・`ItemListWiring`・`main.js`・`CanvasManager`・`InputTracker`・`index.html`）にはテストを置かない。`globalThis`・`window`へは代入しない。

### タスクの分け方（各タスクの終わりで`node --test`が全件合格し、画面が起動時にエラーにならない）
1.  T1：役割の持ち主`FolderRoleRules`と、役割の切り替えの経路（`CompoundPathRules`・`ItemTreeRules`・`ItemAttributeRules`・`VectorModel.setGroupRole`・`CompoundPathEditor`）。置き換える関数の呼び出し元を同じタスクで直す。まだ切り抜きにする入口は無い。
2.  T2：作業データの`clip`の読み書き（`DocumentSerializer`）。
3.  T3：効いている切り抜きの判定（`ClipGroupRules`新規・`VectorModel.getClipLayers`）。まだ誰も使わない。
4.  T4：描く単位の`clip`（`buildDrawUnits`の第4引数）と単位1つの外枠の葉（`SpriteSerializer.#collectLeafElements`）。まだ誰も第4引数を渡さない。
5.  T5：エディタの描画（`DrawUnitRenderer`・`CanvasManager`・`main.js`）。
6.  T6：当たり判定（`PointHitRules`・`InputTracker`）。
7.  T7：書き出したJSの`draw`に`clip`要素の描き方を足す（`DRAW_SOURCE`。まだ書き出さない）。
8.  T8：書き出しの描画要素に`clip`を書く（`SpriteSerializer.serialize`）と一致テスト。T7の後なので、`draw`が`clip`を描けない時期は無い。
9.  T9：描画要素から組み立てるとき切り抜きを戻す（`DrawElementReader`・`DocumentSerializer`・`FileContentReader`）。
10. T10：フォルダの操作での受け継ぎ・ふつうにする・捨てるの通しのテストとJSDoc（`GroupEditor`・`ClipboardController`・`ShapeInserter`）。
11. T11：一覧の規則（`GroupCommandRules`のボタンの状態・`ItemRowRules`の絵と下線）。
12. T12：一覧の部品と配線・画面（`ItemListPanel`・`ItemListWiring`・`index.html`）。ここで初めて利用者が切り抜きを作れるようになる（描画・当たり・書き出し・読み込みはそろった後）。
13. T13：開発資料の反映（固定タスク）。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/core/` - `FolderRoleRules`（新規。フォルダの役割の読み書き）、`ClipGroupRules`（新規。効いている切り抜きの判定・形の内側・下線）、`CompoundPathRules`（`isCompoundGroup`の委譲・`setCompound`/`resolveCompoundToggle`の削除・`ClipLayer`・描く単位`clip`）、`ItemTreeRules`（typedef・コメントだけ）、`ItemAttributeRules`（役割のキーの補い）、`VectorModel`（`setGroupRole`・`getClipLayers`）、`DrawUnitRenderer`（`clip`の単位の描き方）、`CanvasManager`（`clipLayers`の受け渡し）、`PointHitRules`（第9引数）、`InputTracker`（`#classifyPoint`の受け渡しだけ）、`GroupCommandRules`（切り抜きのボタンの状態）、`ItemRowRules`（`clip`・`clipBase`）
    *   `./js/io/` - `DocumentSerializer`（`clip`のキー・版6以前の変換・`deserializeShapeElements`の第6引数）、`SpriteSerializer`（`clip`要素・葉の集め方）、`CodeExporter`（`DRAW_SOURCE`の`drawClip`）、`DrawElementReader`（`toClipGroup`）、`FileContentReader`（第6引数を渡す）
    *   `./js/edit/` - `CompoundPathEditor`（役割の切り替え・入れ替え）、`GroupEditor`・`ClipboardController`・`ShapeInserter`（JSDocだけ）
    *   `./js/palette/ItemListPanel.js`（切り抜きのボタン・行の絵と下線）、`./js/wiring/ItemListWiring.js`（ボタンの状態と切り替えの配線）、`./js/main.js`（`renderCurrentState`だけ）、`./index.html`（ボタン・フォルダの絵・下線・配色）
    *   `./test/core/`・`./test/io/`・`./test/edit/`
*   **関連する論理クラス**: `FolderRoleRules`（新規）・`ClipGroupRules`（新規）・`CompoundPathRules`・`ItemTreeRules`・`ItemAttributeRules`・`ItemStateRules`（`collectItemStates`を使うだけ）・`GroupTreeRules`（`itemIdOf`を使うだけ）・`ShapeOpacityRules`（`listGroupOpacityLayers`を使うだけ）・`VectorModel`・`DrawUnitRenderer`・`OpacityLayerRenderer`（`drawWithOpacity`を使うだけ）・`CompoundPathRenderer`（`drawCompoundPath`を使うだけ）・`CanvasManager`・`PointHitRules`・`InputTracker`・`GroupCommandRules`・`ItemRowRules`・`DocumentSerializer`・`SpriteSerializer`・`CodeExporter`・`DrawElementReader`・`FileContentReader`・`CompoundPathEditor`・`GroupEditor`・`ClipboardController`・`ShapeInserter`・`ItemListPanel`・`ItemListWiring`・`HistoryManager`（`beginEdit`・`commitEdit`を注入で使うだけ）
*   **変えないもの（確認のみ）**: `js/shapes/`全部（公開メソッド`isFillable`・`appendOutline`・`isInsideOutline`を呼ぶだけ）、`ItemStateRules`、`GroupTreeRules`、`ShapeOpacityRules`、`OpacityLayerRenderer`、`CompoundPathRenderer`、`ThumbnailRenderer`、`ThumbnailRules`、`HistoryManager`、`SnapshotAdapter`、`ShapeOrderEditor`、`ShapeExtentReader`、`SpriteRasterizer`、`MenuItemRules`・`MenuBarWiring`（メニューの「複合パス」は今の経路のまま）、`js/check/`

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `core/`：横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・小さな部品。import表`js/core/ -> js/core/`。`core/`内の向きは「処理・レンダラー・小さな部品・状態を持つクラスが状態を持たない規則の関数を import する向き」「規則の関数が別の規則の関数を import する向き」「`CanvasManager`が`DrawUnitRenderer`を import する向き」「`DrawUnitRenderer`が`CompoundPathRenderer`・`OpacityLayerRenderer`を import する向き」など。逆向き（規則が状態を持つクラスを import する）は無い。規則どうしは使われる側が使う側を import しない一方向。フォルダ・一覧の規則は段に分かれ、自分より前の段だけを import する（最前段は何も import しない`ItemTreeRules`）。`ShapeFactory`を import する規則は`ToolRules`・`OptionBarGroupRules`・`ItemAttributeRules`で、`ItemAttributeRules`は`ItemTreeRules`も import する（本計画で`FolderRoleRules`も import する。T13で資料を直す）。
    *   `io/`：作業データ形式の変換・スプライトの組み立て・書き出したJSのPNG用の描き出し・ファイルの判別と読み書きのみ。import表`js/io/ -> js/io/ js/core/`。
    *   `edit/`：io/・core/ の機能を組み合わせて図形一式を扱う手順。DOM・図形種別の分岐・図形固有のプロパティ名・図形のid形式・操作モードを知らず、`InputTracker`に依存しない。状態を持つ依存（`VectorModel`・`HistoryManager`）は注入で受け取る。`js/edit/ -> js/core/`は列挙のファイルだけ（`CompoundPathEditor`・`GroupEditor`・`ClipboardController`を含む）。`edit/ → core/`で import するのは`core/`の状態を持たない規則のファイルのみ。
    *   `palette/`：自己完結するUI部品（DOM操作専任）。`VectorModel`・図形データ・選択状態に関与せず、受け取るのは注入された値とコールバックのみ。import表`js/palette/ -> なし`。
    *   `wiring/`：DOMの取得・購読の登録・同期の配線。判定・計算の規則は持たず、`core/`の規則と部品・`palette/`のUI部品・`edit/`の照会・注入された関数へ渡すだけ。import表`js/wiring/ -> js/core/ js/edit/ js/palette/`。
    *   `main.js`：各モジュールのインスタンス化・依存の注入・イベントバインドと連携だけ（判定・計算を書かない）。
    *   **import表は変えない**：新しいimportは`core/`内（`FolderRoleRules`→`ItemTreeRules`、`CompoundPathRules`→`FolderRoleRules`、`ItemAttributeRules`→`FolderRoleRules`、`ClipGroupRules`→`ItemTreeRules`・`ItemStateRules`・`GroupTreeRules`・`FolderRoleRules`・`CompoundPathRules`、`VectorModel`→`FolderRoleRules`・`ClipGroupRules`、`PointHitRules`→`ClipGroupRules`、`ItemRowRules`→`ClipGroupRules`）、`edit/ → core/`（`CompoundPathEditor`→`FolderRoleRules`。列挙済みの出元）、`io/ → core/`（`SpriteSerializer`→`ClipGroupRules`）、`wiring/ → core/`（`ItemListWiring`→`ClipGroupRules`）だけで、表に収まる。
*   **責務の持ち主（同 2章）**：
    *   作業データの形式とその版 → `js/io/DocumentSerializer.js`だけ。スプライトデータ形式の識別子とその版 → `js/io/SpriteSerializer.js`だけ（描画要素のキー列も）。
    *   履歴の積み方 → `js/core/HistoryManager.js`の`beginEdit`・`commitEdit`だけ。
    *   再描画・UI同期のきっかけ → `js/main.js`の`renderCurrentState`と各`sync*`関数（例外：`wiring/`の表示を同期する購読）。本計画では`renderCurrentState`に渡す値を足すだけ。ボタン・一覧の同期は`ItemListWiring.sync`の今の経路に乗る。
    *   画面の配置の値 → `index.html`の`:root`・`body`のカスタムプロパティだけ。画面の配色 → `index.html`の配色の定義（色だけを持つ`:root`）だけ。
    *   線を含む外枠の求め方 → `js/io/SpriteSerializer.js`の`#computeBounds`だけ。
    *   まとめて薄くする描き方 → `js/core/OpacityLayerRenderer.js`の`drawWithOpacity`だけ（書き出したJSの`draw`は`DRAW_SOURCE`に写し、一致テストで確かめる）。
    *   図形・フォルダの不透明度の効く値と欄の対象 → `js/core/ShapeOpacityRules.js`の`collectShapeOpacities`・`listGroupOpacityLayers`・`selectOpacityTargets`だけ。
    *   描く単位（図形1つ・複合パス1つ・不透明度が100%未満のフォルダの入れ子）の作り方 → `js/core/CompoundPathRules.js`の`buildDrawUnits`だけ（エディタの描画と書き出しが同じ単位を使う）。本計画で切り抜きのフォルダを加える。
*   **関連ファイルの先頭の責務定義（今）**：
    *   `core/CompoundPathRules.js`：複合パスのフォルダの規則（属性の読み書き・効いている複合パスの中身と一番下の図形・描く単位（フォルダの不透明度の入れ子を含む）・塗られた所の判定・スタイルの反映先への読み替え）。図形は`isInsideOutline`・`isFillable`と共通プロパティのスタイルだけを読む。状態を持たずDOMに触れない。importは ItemTreeRules・ItemStateRules のみ。（本計画で、属性の読み書きを`FolderRoleRules`へ移し、描く単位に切り抜きを加え、importに`FolderRoleRules`を足す）
    *   `core/ItemTreeRules.js`：図形とフォルダのアイテム（入れ子の並び）を扱う計算の規則。状態を持たず、DOMにも触れず、importもしない。（`ITEM_KIND`のJSDocの「切り抜き…は持たない」を直す）
    *   `core/ItemAttributeRules.js`：アイテムの名前・表示・ロック・不透明度・フォルダの折りたたみ・複合パスの値の規則（名前の整え方・自動の名前の番号・不備の補い・名前の変更）。状態を持たず、DOMにも触れない。（本計画で「複合パス」を「役割（複合パス・切り抜き）」にする）
    *   `core/ItemStateRules.js`：アイテムの表示・ロックの規則。importするのは ItemTreeRules・GroupTreeRules のみ。（変えない）
    *   `core/GroupTreeRules.js`：入れ子を、まとめる・解除する・除く・並びごとに置き換える計算と、アイテムのidの照会。（変えない）
    *   `core/ShapeOpacityRules.js`：図形・フォルダの不透明度の効く値（複合パスのフォルダの中は効かない）・欄の対象の選び方・値をアイテムへ当てる計算の規則。（変えない）
    *   `core/VectorModel.js`：図形とフォルダのアイテムの入れ子の並び・選択集合…の状態管理と更新通知。…フォルダの複合パスの値の変更と、効いている複合パスの照会も規則へ委ねる。（本計画で「フォルダの役割（複合パス・切り抜き）の値の変更と、効いている複合パス・切り抜きの照会」にする）
    *   `core/DrawUnitRenderer.js`：描く単位1つ（図形1つ・複合パス1つ・不透明度が100%未満のフォルダ1つ＝中の描く単位の入れ子）をCanvasへ描く。状態を持たず、ホバーの強調・アウトライン表示・ハンドルは描かない。命令の並びは書き出したJSの`draw`の`drawElements`・`drawElement`とそろえる。（本計画で切り抜きのフォルダ1つを加える）
    *   `core/CompoundPathRenderer.js`：複合パスのCanvas描画のみ。（変えない。`evenodd`の`clip`・`OUTSIDE_STROKE_CLIP_EXTENT`は前例として読むだけ）
    *   `core/OpacityLayerRenderer.js`：描く物をまとめて薄く描く描き方の正本。（変えない）
    *   `core/CanvasManager.js`：Canvas要素への純粋な描画処理（…複合パス・フォルダの不透明度の描画（描く単位ごとの呼び分け。描く単位1つの描き方は`DrawUnitRenderer`）を含む）のみ。状態は保持しない。（本計画で「切り抜き」を加える）
    *   `core/PointHitRules.js`：選択モード・頂点の選択のモードの当たり分類の規則を、図形の公開メソッドと選択中かの照会だけで判定する。複合パスの中の図形の塗った内側は複合パスの規則に委ねる。（本計画で「切り抜かれる図形の見えている所の判定は切り抜きの規則（`ClipGroupRules`）に委ねる」を加える）
    *   `core/InputTracker.js`：ユーザー入力の解釈とModel・ビュー変換への反映…。当たり分類は`PointHitRules.classifyPointHit`に委ねる。（`#classifyPoint`の受け渡しだけ変える）
    *   `core/GroupCommandRules.js`：フォルダを作る・解除する操作を受け付ける操作モードと、フォルダを作るボタン・複合パスのボタンの動作と状態を判定する。importするのは InputModes のみ。（本計画で切り抜きのボタンを加える）
    *   `core/ItemRowRules.js`：図形の一覧の行の並びと、字下げ・行の見た目・スクロールの対象を決める規則。importは`ItemTreeRules`・`GroupTreeRules`・`ItemPlaceRules`・`ItemStateRules`・`CompoundPathRules`だけ。（本計画で`ClipGroupRules`を足す）
    *   `core/ThumbnailRenderer.js`：1つの`<canvas>`へ図形1つをサムネイルとして描く。（変えない）
    *   `io/DocumentSerializer.js`：作業データ形式（…フォルダの入れ子・折りたたみ・複合パスの値を含む）のシリアライズ・デシリアライズと旧版からのマイグレーション、および変換関数つきの図形の並びの読み込み（複合パスの図形データの並びは複合パスのフォルダとして）。図形・フォルダの行の不透明度（版7）の読み書きと、描画要素`group`からのフォルダの組み立てもここで担う。（本計画で切り抜きの値と、描画要素`clip`からのフォルダの組み立てを加える）
    *   `io/SpriteSerializer.js`：スプライトデータ形式の定義と判別、図形一式からのスプライトデータ（描画要素・外枠・`source`。複合パスは`compoundPath`、不透明度が100%未満のフォルダは`group`）の組み立て・JSON文字列化、外枠の照会。（本計画で切り抜きのフォルダの`clip`を加える）
    *   `io/CodeExporter.js`：スプライトJSのテキストの形（組み立てと取り出し）。（変えない。`DRAW_SOURCE`の中身とJSDocを足す）
    *   `io/DrawElementReader.js`：描画要素1つを図形データへ変換する規則と、描画要素の不透明度の読み取り・`group`要素の読み取り。（本計画で`clip`要素の読み取りを加える）
    *   `io/FileContentReader.js`：開く・インポートで選ばれたファイルのテキストを中身で判別し、作業データをDocumentSerializerへ渡す読み込みの入口。
    *   `io/SpriteRasterizer.js`：書き出したスプライトJSの`draw(ctx)`を画面外の`<canvas>`へ描くことだけ。描画命令を持たない。（変えない）
    *   `edit/CompoundPathEditor.js`：フォルダの複合パスの切り替え（複合パス⇔普通のフォルダ）を1件の編集操作として行う手順。（本計画で「フォルダの役割（複合パス・切り抜き）の切り替え・入れ替え」にする）
    *   `edit/GroupEditor.js`：フォルダをまとめる・解除する・空のフォルダを足す・選んでいるまとまりを削除する、をそれぞれ1件の編集操作としてモデルへ反映する。（JSDocだけ）
    *   `edit/ClipboardController.js`・`edit/ShapeInserter.js`：コピー・貼り付け・複製の手順／作業データの図形を新しいidで追加する1件の編集。（JSDocだけ）
    *   `edit/SnapshotAdapter.js`：履歴のスナップショットの取得と適用（作業データ経由）。（変えない）
    *   `palette/ItemListPanel.js`：右端の図形の一覧のパネルの行の表示（目と鍵のアイコン・複合パスのフォルダの絵を含む）・複合パスのボタンの表示・スクロール・サムネイル用`<canvas>`の提供。図形・VectorModel・状態の持ち主には関与しない。（本計画で切り抜きのフォルダの絵・下線・切り抜きのボタンを加える）
    *   `wiring/ItemListWiring.js`：右端の図形の一覧の配線（…複合パスのボタンの見た目と切り替えを含む）。（本計画で切り抜きのボタンを加える）
    *   `main.js`：エントリポイント。判定ロジック・作業データの中身の解釈は持たない。
    *   新規`core/FolderRoleRules.js`（予定の責務定義）：フォルダの役割（ふつう・複合パス・切り抜きのどれか1つ）の読み書きの規則（役割のキー`compound`・`clip`を意味として読み書きするのはここだけ。作業データの読み書きの`DocumentSerializer`を除く）。状態を持たずDOMに触れない。importは ItemTreeRules のみ。
    *   新規`core/ClipGroupRules.js`（予定の責務定義）：切り抜きのフォルダの規則（効いている切り抜きの判定＝一番下が形を貸せるか・形を貸す範囲・隠れたときの扱い、形の内側の判定、下線を引く一番下の行）。図形は`isFillable`・`isInsideOutline`だけを読む。状態を持たずDOMに触れない。importは ItemTreeRules・ItemStateRules・GroupTreeRules・FolderRoleRules・CompoundPathRules のみ。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   **1章 表で照らせない向き**の規則どうしのimportの項：「`ItemAttributeRules` は `ItemTreeRules` も import する」を「`ItemAttributeRules` は `ItemTreeRules`・`FolderRoleRules` も import する」に直す（T1で`ItemAttributeRules`が`FolderRoleRules`をimportしたことを確かめてから）。
*   **2章 責務の持ち主**に足す（案）：
    *   「フォルダの役割（ふつう・複合パス・切り抜きのどれか1つ。2つが同時に立たない決まり）のキーの読み書き → `js/core/FolderRoleRules.js` だけ（作業データの読み書きの `DocumentSerializer` を除く）」
    *   「効いている切り抜き（一番下が形を貸せるか・形を貸す範囲・隠れたとき）と形の内側の判定 → `js/core/ClipGroupRules.js` だけ（描画・当たり判定・一覧・書き出しはその答えを使う）」
    *   「切り抜いて描く描き方（`clip`の範囲の作り方・`save`/`restore`の並び） → `js/core/DrawUnitRenderer.js` の `drawUnit` だけ（書き出したJSの `draw` は `DRAW_SOURCE` に写し、一致テストで確かめる）」を足すかを記載基準で判断する（`OpacityLayerRenderer`の行と同じ形。2か所に書くとエディタと書き出しの見た目がずれるため、足す方向で判断する）。
*   **2章**の描く単位の行を今の形に直す（案）：「描く単位（図形1つ・複合パス1つ・不透明度が100%未満のフォルダの入れ子・切り抜きのフォルダの入れ子）の作り方 → `js/core/CompoundPathRules.js` の `buildDrawUnits` だけ（エディタの描画と書き出しが同じ単位を使う）」。
*   `import-rules`の表は変えない。
*   （各タスクの実行時に影響が判明した場合は、この欄へ追記する）

## 3. タスクリスト
*   [x] タスク1: フォルダの役割の持ち主と切り替えの経路（`FolderRoleRules`新規・`CompoundPathRules`・`ItemTreeRules`・`ItemAttributeRules`・`VectorModel.setGroupRole`・`CompoundPathEditor`）
    *   **監査** : あり（新しい規則の持ち主・既存の関数の置き換え・ファイルをまたぐ変更・履歴の経路）
    *   **対象ファイル** :
        *   `./js/core/FolderRoleRules.js` :（新規）
        *   `./js/core/CompoundPathRules.js` :（更新）
        *   `./js/core/ItemTreeRules.js` :（更新。typedefとコメントだけ）
        *   `./js/core/ItemAttributeRules.js` :（更新）
        *   `./js/core/VectorModel.js` :（更新）
        *   `./js/edit/CompoundPathEditor.js` :（更新）
        *   `./test/core/FolderRoleRules.test.js` :（新規）
        *   `./test/core/ItemAttributeRules.clip.test.js` :（新規）
        *   `./test/core/CompoundPathRules.test.js` :（更新）
        *   `./test/core/VectorModel.compound.test.js` :（更新）
        *   `./test/edit/CompoundPathEditor.test.js` :（更新）
    *   **作業内容** :
        *   4章のとおり、`FolderRoleRules`（`FOLDER_ROLE`・`readFolderRole`・`normalizeFolderRoleKeys`・`setFolderRole`・`resolveFolderRoleToggle`）を作り、`isCompoundGroup`を委ね、`setCompound`・`resolveCompoundToggle`・`setGroupCompound`を置き換え、`CompoundPathEditor`に`toggleClip`を足す。役割の持ち方の決まりをソースのコメントとJSDocに書く。
        *   テストを書く・直す（4章）。`node --test`全件合格・`node tools/check-rules.js`が通ること、画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク2: 作業データの切り抜きの値の読み書き（`DocumentSerializer`）
    *   **監査** : あり（作業データの形の変更・版6以前の変換）
    *   **対象ファイル** :
        *   `./js/io/DocumentSerializer.js` :（更新）
        *   `./test/io/DocumentSerializer.clip.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、フォルダの要素の`clip`を読み書きし、`MIGRATIONS[6]`で`clip`を除き、版7の説明のJSDocを書き足す。
        *   テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク3: 効いている切り抜きの判定（`ClipGroupRules`新規・`VectorModel.getClipLayers`）
    *   **監査** : あり（新しい規則の持ち主。描画・当たり・一覧・書き出しが共有する判定）
    *   **対象ファイル** :
        *   `./js/core/ClipGroupRules.js` :（新規）
        *   `./js/core/CompoundPathRules.js` :（更新。typedef `ClipLayer`だけ）
        *   `./js/core/VectorModel.js` :（更新）
        *   `./test/core/ClipGroupRules.test.js` :（新規）
        *   `./test/core/VectorModel.clip.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、`isClipGroup`・`collectClipGroupIds`・`listClipLayers`・`collectClipBaseIds`・`mapClipLayersByShape`・`isInsideClipShape`・`isShownThroughClips`と、その元の非公開の判定を作り、`VectorModel.getClipLayers`を足す。切り抜きの決まりをソースのコメントに書く。まだ誰も使わない。
        *   テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク4: 描く単位の`clip`と単位1つの外枠（`CompoundPathRules.buildDrawUnits`の第4引数・`SpriteSerializer`の葉の集め方）
    *   **監査** : あり（描く単位の新しい仕組み。エディタと書き出しが共有する規則）
    *   **対象ファイル** :
        *   `./js/core/CompoundPathRules.js` :（更新）
        *   `./js/io/SpriteSerializer.js` :（更新。`#collectLeafElements`と`computeDrawUnitBounds`のJSDocだけ）
        *   `./test/core/CompoundPathRules.clipLayers.test.js` :（新規）
        *   `./test/io/SpriteSerializer.drawUnitBounds.test.js` :（更新。テストの追加）
    *   **作業内容** :
        *   4章のとおり、`DRAW_UNIT_KIND.CLIP`・`DrawUnit`の`clip`・`buildDrawUnits`の第4引数を作り、`#collectLeafElements`が`clip`の単位の葉を集めるようにする。まだ誰も第4引数を渡さない（描画・書き出しは今のまま）。
        *   テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク5: エディタのキャンバスで切り抜いて描く（`DrawUnitRenderer`・`CanvasManager`・`main.js`）
    *   **監査** : あり（描画の変更・ctxの状態の扱い・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/core/DrawUnitRenderer.js` :（更新）
        *   `./js/core/CanvasManager.js` :（更新）
        *   `./js/main.js` :（更新。`renderCurrentState`だけ）
        *   `./test/core/DrawUnitRenderer.clip.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、`drawUnit`に`clip`の単位の描き方を足し、`CanvasManager.render`が`clipLayers`を受けて`buildDrawUnits`へ渡し、`renderCurrentState`から`model.getClipLayers()`を渡す。切り抜きの描き方の決まりをJSDocに書く。
        *   テストを書く（4章。`CanvasManager`・`main.js`にはテストを置かない）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク6: 当たり判定を見えている所に限る（`PointHitRules`・`InputTracker`）
    *   **監査** : あり（当たり判定の規則の変更・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/core/PointHitRules.js` :（更新）
        *   `./js/core/InputTracker.js` :（更新。`#classifyPoint`の受け渡しとJSDocだけ）
        *   `./test/core/PointHitRules.clip.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、`classifyPointHit`の第9引数`clipLayers`と、`findBodyHit`の見えている所の判定を足し、`InputTracker.#classifyPoint`から`this.model.getClipLayers()`を渡す。
        *   テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク7: 書き出したJSの`draw`（`DRAW_SOURCE`）に`clip`要素の描き方を足す
    *   **監査** : あり（書き出したJSの命令の変更・エディタの描き方との一致）
    *   **対象ファイル** :
        *   `./js/io/CodeExporter.js` :（更新）
        *   `./test/io/CodeExporter.clip.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、`drawClip`を足し、`drawElement`で`clip`を描き、`resolveOpacity`で`clip`を100にし、`DRAW_SOURCE`のJSDocを直す。まだ`clip`は書き出さない。
        *   テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク8: 書き出しの描画要素に切り抜きのフォルダを`clip`で書き、エディタの描き方との一致を確かめる（`SpriteSerializer.serialize`）
    *   **監査** : あり（書き出し形式の形の変更・エディタとの一致）
    *   **対象ファイル** :
        *   `./js/io/SpriteSerializer.js` :（更新）
        *   `./test/io/SpriteSerializer.clip.test.js` :（新規）
        *   `./test/io/CodeExporter.clip.test.js` :（更新。一致テストの追加）
    *   **作業内容** :
        *   4章のとおり、`serialize`で`buildDrawUnits`に`listClipLayers(items)`を渡し、`clip`の単位を`clip`要素にする。版7の説明・`DrawElement`のキー列・`SHAPE_RANGE_BY_KIND`のJSDocを書き足す。
        *   テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク9: 描画要素から組み立てるとき切り抜きを戻す（`DrawElementReader.toClipGroup`・`DocumentSerializer.deserializeShapeElements`・`FileContentReader`）
    *   **監査** : あり（読み取りの形の変更・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/io/DrawElementReader.js` :（更新）
        *   `./js/io/DocumentSerializer.js` :（更新）
        *   `./js/io/FileContentReader.js` :（更新）
        *   `./test/io/DrawElementReader.clip.test.js` :（新規）
        *   `./test/io/DocumentSerializer.shapeElements.clip.test.js` :（新規）
        *   `./test/io/SpriteRoundTrip.clip.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、`toClipGroup`、`deserializeShapeElements`の第6引数と切り抜きのフォルダの組み立て（一番下の特例・一番下が読めないとき）、`FileContentReader`からの受け渡しを足し、JSDocを直す。
        *   テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク10: フォルダの操作での受け継ぎ・ふつうにする・捨てるを通しで確かめる（`GroupEditor`・`ClipboardController`・`ShapeInserter`のJSDocと通しのテスト）
    *   **監査** : あり（道筋の表どおりかの確認。要件5）
    *   **対象ファイル** :
        *   `./js/edit/GroupEditor.js` :（更新。JSDocだけ）
        *   `./js/edit/ClipboardController.js` :（更新。JSDocだけ）
        *   `./js/edit/ShapeInserter.js` :（更新。JSDocだけ）
        *   `./test/edit/Clipping.items.flow.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、JSDocに切り抜きの扱いを書き、通しのテストを書く。コードは変えない。テストが落ちたら、対象ファイル以外は直さず、道筋の表と食い違う箇所を4章と5章に書いて止める。
        *   `node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク11: 一覧の規則（`GroupCommandRules`の切り抜きのボタンの状態・`ItemRowRules`のフォルダの絵と下線）
    *   **監査** : あり（ボタンの状態・行の見た目の判定の規則）
    *   **対象ファイル** :
        *   `./js/core/GroupCommandRules.js` :（更新）
        *   `./js/core/ItemRowRules.js` :（更新）
        *   `./test/core/GroupCommandRules.clip.test.js` :（新規）
        *   `./test/core/ItemRowRules.clip.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり、`resolveClipButtonState`・`canToggleClip`（複合パスと共有の非公開の関数）と、行の`clip`・`clipBase`を足す。
        *   テストを書く（4章）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク12: 一覧の切り抜きのボタン・フォルダの絵・下線（`ItemListPanel`・`ItemListWiring`・`index.html`）
    *   **監査** : あり（UI部品・配線・画面の変更。ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/palette/ItemListPanel.js` :（更新）
        *   `./js/wiring/ItemListWiring.js` :（更新）
        *   `./index.html` :（更新）
    *   **作業内容** :
        *   4章のとおり、切り抜きのボタン（絵だけのボタン。複合パスのボタンも絵だけにする）・切り抜きのフォルダの絵・下線を足し、`ItemListWiring`がボタンの状態と切り替えを配線する。
        *   テストは置かない（DOMの部品・配線・画面）。`node --test`全件合格・`node tools/check-rules.js`・画面が開けること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク13: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確認し、資料冒頭の記載基準に従って、層の地図・責務の持ち主・ソースの引き方が変わる所だけ今の形で書く（ファイルの責務・決まり・手順・Phaseの番号・経緯は書かない）。効いている切り抜きの判定（`ClipGroupRules`）・フォルダの役割の持ち主（`FolderRoleRules`）を「責務の持ち主」に1行ずつ足すか、切り抜きの描き方（`DrawUnitRenderer`）の行を足すかを記載基準に照らして判断し、描く単位の行（`buildDrawUnits`）が今の形と食い違うなら直す。判断の結果を4章に書く。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、この最終タスクのみ明示的な例外とする。
        *   `node tools/check-rules.js`が通ること（importの表を変えないので結果は変わらない）。
        *   作業レポート（本RES）の詳細作業内容を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。各見出しの「指示」は計画時の詳細な指示で、「作業内容」は実行時に記入する。

### タスク1: フォルダの役割の持ち主と切り替えの経路（`FolderRoleRules`新規・`CompoundPathRules`・`ItemTreeRules`・`ItemAttributeRules`・`VectorModel.setGroupRole`・`CompoundPathEditor`）
*   **指示** :
    *   新規`core/FolderRoleRules.js`（importは`ItemTreeRules`の`ITEM_KIND`だけ）。先頭の責務定義は2章の予定のとおり（3行以内）。
        *   先頭の決まりのコメント（`/* … */`）に：役割は「ふつう・複合パス・切り抜き」のどれか1つで、フォルダの行のキー`compound: true`・`clip: true`で表す（ふつうはキーなし。同時には持たない）／1つのキーにまとめない理由（版7の作業データの互換。2章「最初に決めること1」の要点）／キーを意味として読み書きするのはここだけ（`DocumentSerializer`の読み書きを除く。補いの`ItemAttributeRules`は`normalizeFolderRoleKeys`を呼ぶ）／受理しない値（`true`でない値・両方`true`）はふつう／効き方は`CompoundPathRules`（複合パス）・`ClipGroupRules`（切り抜き）が決める。（`ClipGroupRules`はタスク3で作る。このタスクのコメントにはファイル名だけを書き、タスク番号は書かない）
        *   `export const FOLDER_ROLE = Object.freeze({ NORMAL: 'normal', COMPOUND: 'compound', CLIP: 'clip' })`（JSDocの型も）。
        *   `export function readFolderRole(item)`：2章の判定（図形・キーなし・`true`でない値・両方`true`は`NORMAL`）。
        *   `export function normalizeFolderRoleKeys(group)`：引数のフォルダを書き換え、`readFolderRole`の結果のキーだけを`true`で残し、ほかの役割のキーを消す（`NORMAL`なら両方消す）。戻り値なし。JSDocに「写した新しいアイテムに対して呼ぶ（`resolveItems`が呼ぶ）」。
        *   `export function setFolderRole(items, id, role)`：今の`CompoundPathRules.setCompound`と同じ作り（`map`で通り道と変わるフォルダだけ写す・変わらなければ同じ参照）で、変わるフォルダは`{...item}`を写して`compound`・`clip`を消してから`role`のキーを`true`で置く。受理しない`role`（`FOLDER_ROLE`の値でない）は変えない（同じ参照）。
        *   `export function resolveFolderRoleToggle(items, id, role)`：今の`resolveCompoundToggle`と同じたどり方で、見つかったフォルダについて`{ id, role: readFolderRole(item) === role ? FOLDER_ROLE.NORMAL : role }`。無い・フォルダでないなら`null`。JSDocに入れ替え（複合パスで切り抜き→切り抜き、切り抜きで複合パス→複合パス）。
    *   `core/CompoundPathRules.js`：
        *   `isCompoundGroup(item)`を`readFolderRole(item) === FOLDER_ROLE.COMPOUND`にする（JSDoc：「役割の読み取りは`FolderRoleRules.readFolderRole`に委ねる。`compound`を直接読まない」。今の「`compound`の値を意味として読むのはここだけ」の文を直す）。
        *   `setCompound`・`resolveCompoundToggle`を消す（`FolderRoleRules`の`setFolderRole`・`resolveFolderRoleToggle`に置き換え）。
        *   先頭の責務定義：「属性の読み書き」を「複合パスかの判定（役割の読み書きは`FolderRoleRules`）」に、importの文に`FolderRoleRules`を足す（3行以内）。
    *   `core/ItemTreeRules.js`（コードは変えない）：typedef `GroupItem`に`@property {true} [clip] - 切り抜きのときだけ true（普通のフォルダ・複合パスのフォルダはキー自体が無い。compound と同時には持たない。読み書きは FolderRoleRules）`を足し、`compound`の説明に「clip と同時には持たない。読み書きは FolderRoleRules」を足す。`ITEM_KIND`のJSDocの「切り抜き・縁取り・…は持たない」から切り抜きを外し、役割（複合パス・切り抜き）は`FolderRoleRules`にあることを書く。
    *   `core/ItemAttributeRules.js`（importに`FolderRoleRules`の`normalizeFolderRoleKeys`を足す）：`resolveItems`の`item.compound !== true`なら消す処理を、フォルダについて`normalizeFolderRoleKeys(item)`を呼ぶ形にする。`resolveItems`のJSDoc（「フォルダの collapsed・compound は true のときだけ残し…」）を「フォルダの collapsed は true のときだけ残し、役割のキー（compound・clip）は`normalizeFolderRoleKeys`で補う（true でない値・両方 true はふつう）」に直す。先頭の責務定義の「複合パスの値」を「役割（複合パス・切り抜き）の値」に（3行以内）。
    *   `core/VectorModel.js`：import の`setCompound`を外し、`FolderRoleRules`の`setFolderRole`を足す。`setGroupCompound(id, compound)`を`setGroupRole(id, role)`に置き換える（中身は`setFolderRole(this.#items, id, role)`。変わらなければ通知せず`false`。JSDocは今の`setGroupCompound`のものを役割に読み替え、「記録は`CompoundPathEditor`が`beginEdit`・`commitEdit`で挟む」を保つ）。先頭の責務定義の「フォルダの複合パスの値の変更」を「フォルダの役割（複合パス・切り抜き）の値の変更」に。クラスのJSDocに`setGroupCompound`の記述があれば直す。
    *   `edit/CompoundPathEditor.js`（importを`core/FolderRoleRules.js`の`FOLDER_ROLE`・`resolveFolderRoleToggle`に替える）：
        *   非公開`#toggleRole(groupId, role)`：`resolveFolderRoleToggle(this.#model.getItems(), groupId, role)`が`null`なら`beginEdit`も呼ばずに`false`、そうでなければ`beginEdit` → `this.#model.setGroupRole(change.id, change.role)` → `commitEdit`、戻り値は変わったか。
        *   `toggle(groupId)`は`#toggleRole(groupId, FOLDER_ROLE.COMPOUND)`（名前・呼び出し元は今のまま）。新しい`toggleClip(groupId)`は`#toggleRole(groupId, FOLDER_ROLE.CLIP)`。
        *   先頭の責務定義を「フォルダの役割（ふつう・複合パス・切り抜き）の切り替え（複合パス⇔ふつう・切り抜き⇔ふつう、複合パス⇔切り抜きの入れ替え）を1件の編集操作として行う手順」に（3行以内）。クラスのJSDocの「依存の制約」（importは`FolderRoleRules`のみ、`model`は`getItems`・`setGroupRole`だけ）・使う側（`toggleClip`は`ItemListWiring`の切り抜きのボタンが使う）・取り消し1回で戻る理由（作業データに`compound`・`clip`が入るため）を直す。ファイル名は変えない。（`ItemListWiring`の配線はタスク12、作業データの`clip`はタスク2で足すが、コメントにはタスク番号を書かない）
    *   テスト：
        *   新規`test/core/FolderRoleRules.test.js`（先頭行に単一責務のJSDoc）：`readFolderRole`（ふつう・複合パス・切り抜き・両方`true`・`true`でない値・図形のアイテム）、`normalizeFolderRoleKeys`（各場合でキーがどう残るか）、`setFolderRole`（ふつう→複合パス・ふつう→切り抜き・複合パス→切り抜き（`compound`が消える）・切り抜き→ふつう（キーが消える）・同じ役割・無いid・図形のidは同じ参照・入れ子の中・図形インスタンスの共有・引数を書き換えない）、`resolveFolderRoleToggle`（ふつうで押す→その役割、同じ役割で押す→ふつう、複合パスで切り抜き→切り抜き、切り抜きで複合パス→複合パス、無い・図形→`null`）。
        *   新規`test/core/ItemAttributeRules.clip.test.js`：`resolveItems`で`clip: true`が残る、`true`でない`clip`が消える、`compound: true`と`clip: true`が両方あると両方消える、`compound: true`だけは今どおり残る、図形のアイテムに役割のキーを付けない。
        *   `test/core/CompoundPathRules.test.js`：`setCompound`・`resolveCompoundToggle`のテストを消し（`FolderRoleRules.test.js`へ移した観点が欠けないこと）、`isCompoundGroup`が切り抜きのフォルダ・両方`true`で偽になるケースを足す。
        *   `test/core/VectorModel.compound.test.js`：`setGroupCompound`のテストを`setGroupRole`（複合パス・切り抜き・ふつうへ戻す・入れ替え・変わらなければ通知なし`false`）に直す（先頭のJSDocも）。
        *   `test/edit/CompoundPathEditor.test.js`：偽の`model`を`getItems`・`setGroupRole`にし、`toggleClip`（ふつう→切り抜き・切り抜き→ふつう・複合パス→切り抜き・無いidは`beginEdit`なしで`false`・1件の記録）と、切り抜きのフォルダで`toggle`→複合パスを足す。
    *   確認：`setCompound`・`resolveCompoundToggle`・`setGroupCompound`を呼ぶ所が`js/`・`test/`に残っていないこと（`grep`）。画面が開けること（`main.js`の`new CompoundPathEditor({ model, editRecorder })`は変わらない）。
*   **作業内容** :
    *   新規`js/core/FolderRoleRules.js`（`FOLDER_ROLE`・`readFolderRole`・`normalizeFolderRoleKeys`・`setFolderRole`・`resolveFolderRoleToggle`。importは`ItemTreeRules`のみ）。
    *   `CompoundPathRules`：`isCompoundGroup`を`readFolderRole`へ委譲、`setCompound`・`resolveCompoundToggle`を削除、責務定義・importを更新。
    *   `ItemTreeRules`（typedef・コメントのみ）・`ItemAttributeRules`（`resolveItems`が`normalizeFolderRoleKeys`を呼ぶ）・`VectorModel`（`setGroupCompound`→`setGroupRole`）・`CompoundPathEditor`（`#toggleRole`・`toggle`・`toggleClip`）を更新。
    *   テスト：新規`FolderRoleRules.test.js`・`ItemAttributeRules.clip.test.js`、`CompoundPathRules.test.js`・`VectorModel.compound.test.js`・`CompoundPathEditor.test.js`を更新。`node --test`全件合格、`check-rules`合格、旧関数名の残りなし。

### タスク2: 作業データの切り抜きの値の読み書き（`DocumentSerializer`）
*   **指示** :
    *   `io/DocumentSerializer.js`：
        *   `#itemToElement`：フォルダで`item.clip === true`なら`compound`の後（`children`の前）に`element.clip = true`を書く（`resolveItems`を通した後なので`compound`と同時にはならない）。
        *   `#readElement`：フォルダの要素から`clip: element.clip`を写す（補いは`resolveItems`）。
        *   `migrateVersion6To7`：フォルダの要素から`opacity`と同じく`clip`も除く（キーが無ければ今と同じ値。JSDocの説明と「版6以前に切り抜きの意味は無い」を足す）。`MIGRATIONS`のJSDocの「版6→版7」の説明にも`clip`を足す。
        *   版7の説明に書き足す：`CURRENT_DOCUMENT_VERSION`のJSDoc（版7のフォルダの要素は切り抜き`clip`（`true`のときだけ。`compound`と同時には書かない）を持つ。版を上げずに足した。受理しない値・両方`true`はふつうに補い読み飛ばさない）、`DocumentData`のJSDocのフォルダの要素の形（`(compound), (clip), children`）、`#itemToElement`・`#readElement`のJSDoc、先頭の責務定義の「複合パスの値」に「切り抜き」を足す（3行以内）。
        *   役割の意味（効き方）は`FolderRoleRules`・`ClipGroupRules`にあることを1文で書く（ここに決まりを書き写さない）。
    *   テスト：新規`test/io/DocumentSerializer.clip.test.js`（先頭行に単一責務のJSDoc）：切り抜きのフォルダの往復（`clip: true`が書かれ、読むと戻る。入れ子の中も）、キーの位置（`collapsed`の後・`children`の前）、ふつうのフォルダ・複合パスのフォルダは`clip`を書かない、版7で`clip`が`true`でない値・`compound`と両方`true`はふつうに読まれる（読み飛ばさない）、版6の作業データの`clip: true`は除かれる（ふつうで開く。入力を書き換えない）、版4以前からの変換を通っても`clip`が残らない。
*   **作業内容** :
    *   `DocumentSerializer`：`#itemToElement`が`clip === true`のとき`compound`の後・`children`の前に`clip: true`を書く。`#readElement`がフォルダの要素の`clip`を写す（補いは`resolveItems`）。`migrateVersion6To7`がフォルダの要素から`clip`も除く（`children`が配列でない場合も除く）。先頭の責務定義・`CURRENT_DOCUMENT_VERSION`・`MIGRATIONS`・`DocumentData`・`migrateVersion6To7`・`#itemToElement`・`#readElements`のJSDocに切り抜きを書き足した（役割の意味は`FolderRoleRules`・`ClipGroupRules`にあると1文で記載）。
    *   新規`test/io/DocumentSerializer.clip.test.js`：書き出し（キー順・ふつう／複合パスは書かない）、入れ子の往復、`true`でない値・両方`true`はふつうに補う、版6の`clip`除去（入力不変・`children`不正でも例外なし）、版4からの変換でも残らない。`node --test`全件合格（5524件）、`check-rules`合格。

### タスク3: 効いている切り抜きの判定（`ClipGroupRules`新規・`VectorModel.getClipLayers`）
*   **指示** :
    *   `core/CompoundPathRules.js`（typedefだけ足す。importは増やさない）：typedef `ClipLayer`：`{ groupId: string, baseShapes: Object[], shapes: Object[] }`（2章「最初に決めること2」の説明：形を貸す図形・空なら形が無い（`shapes`は描かず当たらない）・切り抜かれる見えている図形（1つ以上。形があるときは形の無い層の`shapes`に入る図形すべてを除く。形のある層の`shapes`は形の無い層の`shapes`と重ならない））。説明に「描く単位を入れ子にする材料・当たり判定の材料。作るのは`ClipGroupRules.listClipLayers`」。
    *   新規`core/ClipGroupRules.js`（import：`ItemTreeRules`の`ITEM_KIND`・`listShapeItems`、`ItemStateRules`の`collectItemStates`、`GroupTreeRules`の`itemIdOf`、`FolderRoleRules`の`FOLDER_ROLE`・`readFolderRole`、`CompoundPathRules`の`isCompoundGroup`・`listCompoundPaths`）。先頭の責務定義は2章の予定のとおり（3行以内）。
        *   先頭の決まりのコメントに、切り抜きの決まりを書く：一番下の決め方（`children[0]`）、効いている条件（役割・外の複合パス・2つ以上・形を貸せる種類＝`isFillable()`が真の図形か複合パスのフォルダ。「塗りの範囲を持たない図形」は`isFillable()`が偽のもの）、形を貸す範囲（輪郭の内側を`evenodd`。線の太さは含まない。複合パスは中の見えている図形すべて・塗りの有無を問わない。自己交差した閉じたパスの注意）、形が無いとき（隠れた・複合パスの中が空/すべて隠れた→上は描かない・当たらない・書き出さない。形を貸せないので一番下の行に下線も引かない）、効かないとき（ふつうのフォルダと同じ）、入れ子（不透明度・切り抜きの中の切り抜き。描く単位の作り方は`CompoundPathRules.buildDrawUnits`）、当たり判定（`isShownThroughClips`。範囲選択・外枠・`bounds`は今のまま）、データの持ち方（キーは`FolderRoleRules`・`DocumentSerializer`、描画要素`clip`は`SpriteSerializer`）、描き方（`DrawUnitRenderer`）。決まりの正本はここで、ほかでは数え直さないこと。
        *   非公開`findEffectiveClips(items)` → `Array<{ group, base, uppers }>`（前順。2章の条件。上のフォルダが複合パスかはたどりながら持つ）。一番下が形を貸せる種類かの判定は、ここ（または非公開の`lendsShape(baseItem)`）だけに書く。
        *   非公開の、一番下の形を貸す図形を求める関数（例：`resolveBaseShapes(base, states, compoundPathsByGroupId)`）：一番下が隠れていれば空、図形ならその図形1つ、複合パスのフォルダならその複合パスの中の見えている図形すべて（無ければ空）。`listClipLayers`の`baseShapes`と`collectClipBaseIds`の判定の両方がこれを使う（形を貸せるかを2か所で数え直さない）。
        *   `export function isClipGroup(item)`：`readFolderRole(item) === FOLDER_ROLE.CLIP`。
        *   `export function collectClipGroupIds(items)` → `Set<string>`：切り抜きのフォルダのid（入れ子の中・隠れたもの・効かないものも。`collectCompoundGroupIds`と同じ形）。
        *   `export function listClipLayers(items)` → `ClipLayer[]`：2章「材料」のとおり（状態は`collectItemStates(items)`を1回求めて`itemIdOf`で引く。複合パスの一番下の図形は`listCompoundPaths(items)`の`groupId`で引く。形の無い層の`shapes`に入る図形すべてを集めて、形のある層の`shapes`から除く（入れ子の内外を問わない）。入る条件）。引数は書き換えない。
        *   `export function collectClipBaseIds(items)` → `Set<string>`：効いている切り抜きのうち、一番下が形を貸せるもの（上の非公開の関数で求めた形を貸す図形が1つ以上あるもの）の一番下の行のid。一番下が隠れているとき・一番下の複合パスの中の見えている図形が無いとき・切り抜きのフォルダ自身が隠れているときは入れない（状態は`collectItemStates(items)`を1回求めて`itemIdOf`で引く）。上のアイテムの見え方には依らない。JSDocに、一覧の下線の判定の正本であることと、下線は形を貸せるときだけ引く（隠した一番下は形が無いものとして下線を引かない）ことを書く。
        *   `export function mapClipLayersByShape(clipLayers)` → `Map<Object, ClipLayer[]>`：`shapes`の図形→それを切り抜く層の並び（`clipLayers`の順＝外→内）。
        *   `export function isInsideClipShape(layer, x, y)`：`baseShapes`が空なら`false`、そうでなければ`isInsideOutline`が真の数が奇数なら`true`（境界の上は`isInsideOutline`のとおり偽）。
        *   `export function isShownThroughClips(layersByShape, shape, x, y)`：その図形の層の並びのすべてで`isInsideClipShape`が真なら`true`（並びが無ければ`true`）。JSDocに、当たり判定（`PointHitRules`）が使い、描き方の`clip('evenodd')`と同じ範囲であること。
    *   `core/VectorModel.js`（importに`ClipGroupRules`の`listClipLayers`を足す）：`getClipLayers()` → `listClipLayers(this.#items)`（毎回求める照会。`getCompoundPaths`と同じ形）。JSDoc。先頭の責務定義に「効いている切り抜きの照会」を足す（3行以内に収める）。
    *   テスト：
        *   新規`test/core/ClipGroupRules.test.js`（先頭行に単一責務のJSDoc。図形は`js/shapes/`の実物（`Rect`・`Ellipse`・`Line`・`Path`）を使い、`id`は公開プロパティへ直接代入）：
            *   効く：一番下が四角（`baseShapes`がその四角1つ・`shapes`が上の見えている図形を描画順）、塗りOFFの四角、閉じたパス、複合パスのフォルダ（`baseShapes`が中の見えている図形すべて）、上にふつうのフォルダ・不透明度のフォルダ・切り抜きのフォルダがあるとき（`shapes`に中の葉の図形が入る）、ロックした一番下。
            *   効かない（`listClipLayers`に入らず`collectClipBaseIds`にも入らない）：一番下が直線・曲線・弧・開いたパス・ふつうのフォルダ・切り抜きのフォルダ、中が1つだけ・空、外の複合パスの中の切り抜きのフォルダ、役割がふつう・複合パス。切り抜きのフォルダが一番下のとき、内側の切り抜きは効く。
            *   形が無い：一番下を隠した（`baseShapes`が空・`shapes`は上の見えている図形）、一番下の複合パスの中がすべて隠れた・空。どれも`collectClipBaseIds`には入らない（一番下を表示に戻すと入る）。形が無い内側の切り抜きの`shapes`が外の形のある層の`shapes`から除かれ、残りが0なら外の層は入らない。一番下を隠した外の中の形のある内側の切り抜きは、内側の層が入らず外の層だけが入る（`baseShapes: []`・`shapes`に内側の一番下と上のアイテムを含む）。
            *   上のアイテムがすべて隠れているときは`listClipLayers`に入らないが、`collectClipBaseIds`には一番下のidが入る。切り抜きのフォルダが隠れているときは`listClipLayers`にも`collectClipBaseIds`にも入らない。一番下が複合パスのフォルダならそのフォルダのidが入る。
            *   前順（外の切り抜きが先）・入れ子の切り抜き。`isClipGroup`・`collectClipGroupIds`（効かないもの・隠れたものも入る）。
            *   `mapClipLayersByShape`の並び（外→内）。`isInsideClipShape`：四角の内側・外側・境界、複合パスの穴の中は偽、`baseShapes`が空なら偽。`isShownThroughClips`：入れ子で外の形の外は偽、切り抜かれていない図形は真。
        *   新規`test/core/VectorModel.clip.test.js`：`getClipLayers`が`listClipLayers(getItems())`と同じ中身を返し、役割を変えると変わる。
*   **作業内容** :
    *   `CompoundPathRules`にtypedef `ClipLayer`だけ足した（importは増やさず）。新規`js/core/ClipGroupRules.js`：非公開`lendsShape`・`findEffectiveClips`・`resolveBaseShapes`と、`isClipGroup`・`collectClipGroupIds`・`listClipLayers`・`collectClipBaseIds`・`mapClipLayersByShape`・`isInsideClipShape`・`isShownThroughClips`。先頭に切り抜きの決まりのコメントを書いた。`VectorModel`に`getClipLayers`と責務定義の追記。
    *   diff監査の修正：形の無い層の`shapes`に入る図形すべてを形のある層の`shapes`から除く処理のテスト（一番下を隠した外の中の形のある内側）を`ClipGroupRules.test.js`に足し、RESの2章・指示本文を実装の挙動に合わせた。
    *   テスト：新規`test/core/ClipGroupRules.test.js`・`test/core/VectorModel.clip.test.js`。`node --test`全件合格（5548件）、`check-rules`合格。

### タスク4: 描く単位の`clip`と単位1つの外枠（`CompoundPathRules.buildDrawUnits`の第4引数・`SpriteSerializer`の葉の集め方）
*   **指示** :
    *   `core/CompoundPathRules.js`（importは増やさない）：
        *   `DRAW_UNIT_KIND`に`CLIP: 'clip'`を足す（JSDocの型も）。typedef `DrawUnit`に`{kind: 'clip', groupId: string, shapes: Object[], base: DrawUnit, clipShapes: Object[], units: DrawUnit[]}`を足し、説明に各キー（2章「最初に決めること3」）を書く。
        *   `buildDrawUnits(shapes, compoundPaths, groupLayers = [], clipLayers = [])`：2章「最初に決めること3」の作り方（形の無い層の`shapes`を飛ばす・`group`の`shapes`から除く（除くものが無ければ今の参照）・入れ物を集まりの数の多い順に安定に並べる・積みの一番上の入れ物への置き方（`clip`は`clipShapes`に入る図形なら`base`、ほかは`units`）・`clip`の`shapes`は`[...baseShapes, ...shapes]`）。`clipLayers`が空なら今と同じ単位（同じ形・同じ順）。
        *   JSDocに：第4引数の前提（`listClipLayers`の結果。形のある層の`baseShapes`＋`shapes`は見えている図形の並びの中で連続し、外の入れ物に含まれる。複合パスの中の図形は1つの層の`baseShapes`か`shapes`にすべて入るか1つも入らない）、入れ物の並べ方と同じ数のときの順の理由、入れ子の順（2章の箇条）、形の無い層の扱い、エディタの描画と書き出しが同じ4つの値で呼ぶこと。先頭の責務定義の「描く単位（フォルダの不透明度の入れ子を含む）」を「描く単位（フォルダの不透明度・切り抜きの入れ子を含む）」に（3行以内）。
    *   `io/SpriteSerializer.js`（このタスクでは`serialize`を変えない）：`#collectLeafElements`で`clip`の単位は`[unit.base]`の葉と`unit.units`の葉を描画順に集める（`clipShapes`は数えない）。`computeDrawUnitBounds`・`#collectLeafElements`のJSDocに`clip`の葉を書く（切り抜かれて見えない部分も含めた範囲）。
    *   テスト：
        *   新規`test/core/CompoundPathRules.clipLayers.test.js`（先頭行に単一責務のJSDoc。材料は`listVisibleShapes`・`listCompoundPaths`・`listGroupOpacityLayers`・`listClipLayers`で実物から作ってよい）：第4引数なし・空は今と同じ（`deepEqual`）、切り抜きのフォルダ1つが`clip`の単位1つ（`base`・`clipShapes`・`units`・`shapes`）で前後の図形は外に並ぶ、効かない切り抜きはふつうと同じ平らな単位、不透明度のある切り抜きのフォルダ（`group`の中に`clip`）、切り抜きの中の切り抜き、切り抜きの中の不透明度のフォルダ（`clip`の`units`に`group`）、一番下が複合パス（`base`が複合パスの単位）、一番下が不透明度のある複合パス（`base`が`group`の中に複合パス）、不透明度のフォルダの中の切り抜き、中が切り抜きのフォルダ1つだけの不透明度のフォルダ（`group`が外）、形が無い切り抜きの上の図形が単位にならず`group`の`shapes`からも除かれる・図形が残らない`group`は作られない。
        *   `test/io/SpriteSerializer.drawUnitBounds.test.js`に：`clip`の単位の外枠が一番下と切り抜かれる図形の葉の外枠の和（切り抜かれて見えない部分を含む）、`clip`を含む`group`の単位の外枠。
*   **作業内容** :
    *   `CompoundPathRules`：`DRAW_UNIT_KIND.CLIP`・`DrawUnit`の`clip`の型と各キーの説明・`buildDrawUnits`の第4引数を実装。形の無い層の`shapes`は`skipped`の集合にして図形ごと飛ばし、`group`の`shapes`から除く（除くものが無ければ`GroupLayer.shapes`の参照のまま。図形が残らない`group`は作らない）。入れ物（`group`・形のある`clip`）を集まりの数の多い順に安定に並べ（同数は`groupLayers`が先）、図形ごとの入れ物の並び（外→内）を作り、積みの一番上へ置く（`clip`は`clipShapes`に入る図形なら`base`、ほかは`units`）。JSDoc（前提・並べ方・入れ子の順・形の無い層）・先頭の責務定義を直した。importは増やしていない。
    *   `SpriteSerializer`：`#collectLeafElements`が`clip`の単位の葉（`base`の葉＋`units`の葉）を集める。`serialize`は変えていない。JSDoc（`computeDrawUnitBounds`・`#collectLeafElements`）に追記。
    *   テスト：新規`test/core/CompoundPathRules.clipLayers.test.js`、`test/io/SpriteSerializer.drawUnitBounds.test.js`に`clip`の外枠2件を追加。`node --test`全件合格（5562件）、`check-rules`合格。

### タスク5: エディタのキャンバスで切り抜いて描く（`DrawUnitRenderer`・`CanvasManager`・`main.js`）
*   **指示** :
    *   `core/DrawUnitRenderer.js`（importは今のまま）：`drawUnit`に`clip`の単位を足す：`drawUnit(ctx, unit.base, options)` → `ctx.save()` → `ctx.beginPath()` → `unit.clipShapes`の図形ごとに`shape.appendOutline(ctx)` → `ctx.clip('evenodd')` → `unit.units`を順に`drawUnit(ctx, child, options)` → `ctx.restore()`。JSDocに：エディタ側で切り抜きの描き方を書くのはここだけであること、範囲（輪郭の内側を`evenodd`・線の太さは含まない・範囲の決まりは`ClipGroupRules`）、`restore`で`clip`を残さないこと、ワールド座標のパスで作るので変換に合わせて縁がずれないこと、中の`group`の`drawWithOpacity`は`clip`の効いた描き先へ重ねられること、命令の並びは`DRAW_SOURCE`の`drawClip`とそろえる（変えるときは一致テスト`test/io/CodeExporter.clip.test.js`を確かめる）。（`drawClip`と一致テストはタスク7・8で作るが、コメントにはタスク番号を書かない）先頭の責務定義に「切り抜きのフォルダ1つ（一番下の形の中だけに上の単位を描く）」を足す（3行以内）。
    *   `core/CanvasManager.js`：`render`の引数に`clipLayers = []`（`ClipLayer[]`。`buildDrawUnits`の第4引数）を足し、`buildDrawUnits(shapes, compoundPaths, groupLayers, clipLayers)`にする。ほかの流れは変えない。`render`のJSDoc（描画順の(1)に`clip`の単位、`state.clipLayers`の説明、ホバーの強調・アウトライン表示・ハンドル・外枠は切り抜かないこと（単位の`restore`の後に描く）、一番下が形を持たない（隠した）切り抜きの上の図形は描く単位から外れるので、アウトライン表示・一覧の行からのホバーの強調にも出ないこと（隠した図形と同じく出さない。`unit.shapes`をなぞって`drawOutline`・`drawHover`を呼ぶ今の流れのままでそうなるので、外れた図形を別に描き足さない）、値は引数で受け取りモデルを持たないこと）と先頭の責務定義（「複合パス・フォルダの不透明度の描画」に「切り抜き」を足す。3行以内）を直す。
    *   `main.js`の`renderCurrentState`：`clipLayers: model.getClipLayers()`を渡す。JSDocに切り抜きの受け渡しを書く（効いている切り抜きの判定は`ClipGroupRules`、描く単位の作り方は`CompoundPathRules.buildDrawUnits`、描き方は`DrawUnitRenderer`が持ち、ここに判定・計算は書かない）。ほかは変えない。
    *   テスト：新規`test/core/DrawUnitRenderer.clip.test.js`（偽の`ctx`の作り方は`test/core/DrawUnitRenderer.test.js`にならう。`clip`・`save`・`restore`・`beginPath`を記録する。画面外のキャンバスの偽物は既存のテストと同じく`ownerDocument`を持たせる。`globalThis`には代入しない）：`clip`の単位の記録が「一番下の`drawUnit`の記録 → `save` → `beginPath` → `clipShapes`の`appendOutline`の命令 → `clip('evenodd')` → 子の記録 → `restore`」になる、一番下が複合パス（`drawCompoundPath`の記録の後に、中の図形すべての輪郭で`clip`）、一番下が50%の図形（一番下だけ画面外のキャンバス）、`clip`の中の`group`（`clip`の後・`restore`の前に`drawImage`）、`group`の中の`clip`（画面外のキャンバスの`ctx`の上で`save`〜`restore`）、切り抜きの中の切り抜き、`save`と`restore`の数がそろう（描いた後に`clip`が残らない）。
    *   確認：`ThumbnailRenderer`は変えない（サムネイルは切り抜かない）。
*   **作業内容** :
    *   `DrawUnitRenderer.drawUnit`に`clip`の単位を足した（base → save → beginPath → clipShapesのappendOutline → clip('evenodd') → units → restore）。JSDoc・先頭の責務定義を更新。
    *   `CanvasManager.render`に`clipLayers = []`を足し`buildDrawUnits`の第4引数へ渡した。JSDoc・責務定義を更新。`main.js`の`renderCurrentState`が`clipLayers: model.getClipLayers()`を渡す。
    *   テスト：新規`test/core/DrawUnitRenderer.clip.test.js`（9件）。`node --test`全件合格（5571件）、`check-rules`合格。

### タスク6: 当たり判定を見えている所に限る（`PointHitRules`・`InputTracker`）
*   **指示** :
    *   `core/PointHitRules.js`（importに`ClipGroupRules`の`mapClipLayersByShape`・`isShownThroughClips`を足す）：
        *   `classifyPointHit(shapes, isSelected, x, y, tolerance, includeFill = true, includeHandles = true, compoundPaths = [], clipLayers = [])`。`findBodyHit`に`clipsByShape`（`mapClipLayersByShape(clipLayers)`）を渡し、2つの段のどちらでも、`isShownThroughClips(clipsByShape, shape, x, y)`が偽の図形は飛ばす（輪郭・塗りのどちらも当たりにしない）。`findHandleHit`は変えない。
        *   JSDoc：`findBodyHit`の規則に「切り抜かれる図形は、その点が見えている（切り抜く形の内側）ときだけ当たる。見えていない所は素通りして奥・一番下の図形へ進む。形が無い切り抜きの上の図形は当たらない。判定は`ClipGroupRules`に委ねる」、`classifyPointHit`の`@param clipLayers`（`model.getClipLayers()`の戻り値。省略時は切り抜きなし）、使う図形のメンバーに`isInsideOutline`（切り抜く図形。`ClipGroupRules`が呼ぶ）を足す、範囲選択は変えないこと。先頭の責務定義・importの文に「切り抜かれる図形の見えている所の判定は切り抜きの規則（`ClipGroupRules`）に委ねる」を足す（3行以内）。循環しないこと（`ClipGroupRules`はこのファイルを import しない）。
    *   `core/InputTracker.js`：`#classifyPoint`の`classifyPointHit`の呼び出しに第9引数`this.model.getClipLayers()`を足し、JSDocの規則の要約に「切り抜かれる図形は見えている所だけで当たる（第9引数）」を足す。ほかは変えない。
    *   テスト：新規`test/core/PointHitRules.clip.test.js`（先頭行に単一責務のJSDoc。実物の`VectorModel`か素の図形と`listClipLayers`で材料を作る。`test/core/PointHitRules.compound.test.js`の作りにならう）：上の図形の一番下の形の外の部分をクリック→上の図形は選ばれず、その点で見えている一番下・奥の図形が選ばれる／何も無ければ空白、内側→上の図形が選ばれる、選択中の上の図形の輪郭でも形の外なら当たらない、一番下を隠すと上の図形は当たらない、入れ子の切り抜き（外の形の外は当たらない）、一番下が複合パスで穴の中は上の図形が当たらない、効かない切り抜き（一番下が直線）は今と同じ当たり、第9引数なしは今と同じ結果。
*   **作業内容** :
    *   `PointHitRules`：`classifyPointHit`に第9引数`clipLayers = []`を足し、`mapClipLayersByShape`の結果を`findBodyHit`へ渡した。2つの段（選択集合の輪郭・手前からの輪郭または塗り）とも`isShownThroughClips`が偽の図形は飛ばす。`findHandleHit`は変えず。先頭の責務定義（3行）・import・`findBodyHit`/`classifyPointHit`のJSDoc（規則・`@param`・使う図形のメンバーに`isInsideOutline`・範囲選択は変えないこと・循環しないこと）を直した。
    *   `InputTracker.#classifyPoint`：第9引数`this.model.getClipLayers()`を渡し、JSDocの規則の要約に1行足した。
    *   新規`test/core/PointHitRules.clip.test.js`（11件）：内側→上、外→奥・空白、一番下の内側、選択中の輪郭でも外は当たらない、一番下を隠す、入れ子、一番下が複合パスの穴、効かない切り抜き（直線）、第9引数なし、`includeFill`偽。`node --test`全件合格・`node tools/check-rules.js`合格。

### タスク7: 書き出したJSの`draw`（`DRAW_SOURCE`）に`clip`要素の描き方を足す
*   **指示** :
    *   `io/CodeExporter.js`の`DRAW_SOURCE`：
        *   `drawClip(ctx, element)`を足す（2章「最初に決めること4」の命令の並び。JSDoc：`base`がオブジェクトなら`drawElements(ctx, [element.base])`で描き（不透明度・`group`は今の読み方）、`outlines`が空でない配列で全輪郭の`canTrace`が真のときだけ`save`→`beginPath`→`traceOutlines`→`clip('evenodd')`→`drawElements(ctx, element.elements)`→`restore`、輪郭が読めなければ`base`だけ描く。エディタの`core/DrawUnitRenderer.js`の`drawUnit`の`clip`の単位と命令をそろえる）。
        *   `drawElement`の先頭で`kind === 'clip'`なら`drawClip(ctx, element)`して戻る（JSDocに足す）。`resolveOpacity`で`kind`が`clip`なら100（JSDoc：`compoundPath`と同じく持たない）。
        *   `DRAW_SOURCE`のJSDocに`clip`要素の描き方（一致テスト`test/io/CodeExporter.clip.test.js`、`clip`は`save`/`restore`の間だけ掛けて残さないこと）を書き足す。テキストの中で`import`・テンプレート文字列・外部の名前を使わない（今の注意のまま）。
    *   まだ`clip`は書き出さない（`SpriteSerializer`は変えない）。切り抜きを使わない絵の`draw`の命令の並びは今と同じ（既存のテストで確かめる）。
    *   テスト：新規`test/io/CodeExporter.clip.test.js`（先頭行に単一責務のJSDoc。偽の`ctx`と書き出したJSのdata URLの動的importは`test/io/CodeExporter.folderOpacity.test.js`にならう。`globalThis`には代入しない）：手で組んだ`clip`要素（`base`＝四角の`toDrawElement()`、`outlines`＝四角の輪郭、`elements`＝円の要素）を`draw`で描いた記録が、同じ図形で組んだ`clip`の描く単位を`drawUnit`で描いた記録と一致する（`clip('evenodd')`と`save`/`restore`の並びを含む）、一番下が複合パス・50%の図形・`group`（中に`compoundPath`）、`elements`に`group`・内側の`clip`、`outlines`が配列でない・空・読めない輪郭を含むときは`base`だけ描く、`elements`が配列でないときは`save`〜`restore`だけで例外を出さない、`clip`の`opacity`は無視される、`save`と`restore`の数がそろう。
*   **作業内容** :
    *   `io/CodeExporter.js`の`DRAW_SOURCE`：`drawClip(ctx, element)`を足した（`base`がオブジェクトなら`drawElements(ctx, [element.base])`→`outlines`が空でない配列で全輪郭がオブジェクトかつ`canTrace`真のときだけ`save`→`beginPath`→`traceOutlines`→`clip('evenodd')`→`drawElements(ctx, element.elements)`→`restore`。読めなければ`base`だけ）。`drawElement`の先頭で`kind === 'clip'`なら`drawClip`、`resolveOpacity`は`clip`も100。`drawElement`・`resolveOpacity`・`DRAW_SOURCE`のJSDocに`clip`の描き方と一致テストを書き足した。`SpriteSerializer`は変えず、まだ`clip`は書き出さない。
    *   新規`test/io/CodeExporter.clip.test.js`（25件）：手で組んだ`clip`要素の記録がエディタの`drawUnit`と一致（3つの変換×一番下が四角／50%の図形／複合パス／50%の複合パス／`elements`に`group`・内側の`clip`／不透明度のある切り抜き）、`clip`の後の図形が切り抜かれない、`outlines`が読めない時は`base`だけ、`elements`が配列でない時は`save`〜`restore`だけ、`opacity`無視、`save`/`restore`の数。`node --test`全件（5606）合格・`node tools/check-rules.js`合格。

### タスク8: 書き出しの描画要素に切り抜きのフォルダを`clip`で書き、エディタの描き方との一致を確かめる（`SpriteSerializer.serialize`）
*   **指示** :
    *   `io/SpriteSerializer.js`（importに`ClipGroupRules`の`listClipLayers`を足す）：
        *   `serialize`：`buildDrawUnits(listVisibleShapes(items), listCompoundPaths(items), listGroupOpacityLayers(items), listClipLayers(items))`にする。`bounds`は今どおり`#collectLeafElements(units)`から（T4で`clip`に対応済み）。
        *   `#buildElement`：`clip`の単位を`{ kind: 'clip', base: #buildElement(unit.base, opacities), outlines: unit.clipShapes.map(輪郭), elements: unit.units.map((child) => #buildElement(child, opacities)) }`（キー順`kind, base, outlines, elements`）にする。輪郭（`toDrawElement()`からスタイルの7キーを除いたもの）は`buildCompoundPathElement`と共有の非公開の関数（例：`toOutline(shape)`）にする。
        *   JSDocに書き足す：`SPRITE_FORMAT_VERSION`（版7は切り抜きのフォルダを描画要素`clip`で表す。版7をエンジンへ渡す前に足したため版は分けない。古い読み手は未知の`kind`として描かない）、`DrawElement`（`kind`に`'clip'`、`clip`のキー列`kind, base, outlines, elements`と各キーの意味・読む側の決まり（`outlines`が読めなければ`base`だけ描く、`opacity`は無視）、`base`・`outlines`・`elements`の`@property`）、`serialize`（効いている切り抜きのフォルダは`clip`要素、形の無い切り抜きの上のアイテムは要素にしない、`bounds`は葉から求めるので切り抜かれて見えない部分も含む、切り抜きを使わない絵の`elements`・`bounds`は今と同じ）、`SHAPE_RANGE_BY_KIND`（`clip`も`group`と同じく表に入れない。読み取りは`DrawElementReader.toClipGroup`）。先頭の責務定義に「切り抜きのフォルダは`clip`」を足す（3行以内）。
    *   テスト：
        *   新規`test/io/SpriteSerializer.clip.test.js`（先頭行に単一責務のJSDoc）：切り抜きを使わない絵・効かない切り抜き（一番下が直線・中が1つ・外の複合パスの中）の`elements`・`bounds`が役割をふつうにした絵と同じ（`deepEqual`）、切り抜きのフォルダが`clip`要素（キー順・`base`・`outlines`・`elements`）、入れ子（不透明度のある切り抜き＝`group`の中に`clip`、切り抜きの中の切り抜き・不透明度のフォルダ、一番下が不透明度のある複合パス＝`base`が`group`の中に`compoundPath`、一番下が50%の図形＝`base`が`opacity`・`layerBounds`付き）、`bounds`が役割をふつうにした絵と同じ（切り抜かれて見えない部分を含む）、一番下を隠すと一番下も上のアイテムも要素に無い。
        *   `test/io/CodeExporter.clip.test.js`に：実物の図形の入れ子を`serialize`→`toModuleText`→`draw`で描いた記録が、同じ`items`から`buildDrawUnits`（4つの値）で作った単位を`drawUnit`で描いた記録と一致する（切り抜き・入れ子・不透明度との組み合わせ）。
    *   確認：`SpriteRasterizer`は変えない（PNG出力は書き出したJSの`draw`で描く）。
*   **作業内容** :
    *   `io/SpriteSerializer.js`：importに`listClipLayers`を足し、`serialize`で`buildDrawUnits`の第4引数に`listClipLayers(items)`を渡した。`#buildElement`に`clip`の単位の分岐（キー順`kind, base, outlines, elements`）を足し、輪郭（`toDrawElement()`からスタイルの7キーを除いたもの）を非公開の`toOutline(shape)`にして`buildCompoundPathElement`と共有した。`bounds`は今どおり`#collectLeafElements`から。JSDoc（先頭の責務定義・`SPRITE_FORMAT_VERSION`・`DrawElement`の`clip`の項と`@property`・`serialize`・`#buildElement`・`SHAPE_RANGE_BY_KIND`）に`clip`を書き足した。
    *   新規`test/io/SpriteSerializer.clip.test.js`（12件）：`clip`要素の形・キー順、切り抜きを使わない絵・効かない切り抜き（直線・中が1つ・空・外の複合パスの中）が役割をふつうにした絵と同じ、`bounds`が同じ、不透明度のある切り抜き＝`group`の中に`clip`、入れ子、一番下が不透明度のある複合パス・複合パス・50%の図形、一番下・切り抜きのフォルダを隠したとき、上のアイテムをすべて隠したとき。
    *   `test/io/CodeExporter.clip.test.js`に`serialize`した実物の`clip`要素を`draw`で描いた記録とエディタの`drawUnit`の記録の一致（3つの変換×切り抜き・入れ子・不透明度/複合パスとの組み合わせ、一番下を隠したとき）を足した。`node --test`全件（5628）合格・`node tools/check-rules.js`合格。

### タスク9: 描画要素から組み立てるとき切り抜きを戻す（`DrawElementReader.toClipGroup`・`DocumentSerializer.deserializeShapeElements`・`FileContentReader`）
*   **指示** :
    *   `io/DrawElementReader.js`：`static toClipGroup(element)` → `{ base, elements }|null`（2章「最初に決めること4」。`clip`でない要素は`null`、`base`がプレーンなオブジェクトでない・`elements`が配列でないときは例外。`outlines`は読まない。引数を書き換えず、配列は写さない）。JSDoc・先頭の責務定義（「`clip`要素の読み取り」を足す。3行以内）。
    *   `io/DocumentSerializer.js`：
        *   `deserializeShapeElements(elements, toShapeData, toCompoundShapeData = null, toOpacity = null, toGroupLayer = null, toClipGroup = null)`。`#readShapeElements`で要素ごとに`toGroupLayer`→`toClipGroup`→`toCompoundShapeData`→図形の順に試す（`toClipGroup`の例外・不正な戻り値は今の`toGroupLayer`と同じくその要素の1件の読み飛ばし）。
        *   `toClipGroup`が`{ base, elements }`を返した要素は、`[base, ...elements]`を中身とするフォルダ（`kind: 'group'`・`clip: true`・id・名前・表示・ロックなし）として読む。一番下（`base`）は、`toGroupLayer(base)`が中に要素1つだけを持ち、その要素の`toCompoundShapeData`が配列を返すとき、不透明度のある複合パスのフォルダ1つ（`type: 'group'`・`compound: true`・`opacity`を持つ要素を`#readElement`で読む）にする。そうでなければ同じ変換関数で読む。一番下が読み飛ばされた（アイテムにならなかった）ときは`clip`を付けない（ふつうのフォルダ）。読み飛ばしの`path`は`[base, ...elements]`を1つの並びとみなした位置（`base`が`[…, 0]`、`elements[j]`が`[…, j + 1]`）。
        *   JSDoc（クラス・`deserializeShapeElements`・`#readShapeElements`）に第6引数と組み立て方（一番下の特例の理由、一番下が読めないときの扱い、外の`group`は2段のフォルダで戻ること）を書く。先頭の責務定義に「描画要素`clip`からのフォルダの組み立て」を足す（3行以内）。
    *   `io/FileContentReader.js`：`deserializeShapeElements`に第6引数`(element) => DrawElementReader.toClipGroup(element)`を渡し、先頭のコメントの手順の説明に`clip`の要素を足す。
    *   テスト：
        *   新規`test/io/DrawElementReader.clip.test.js`：`clip`の要素から`{ base, elements }`が返る（配列は同じ参照・引数を書き換えない）、`clip`でない要素・オブジェクトでない値は`null`、`base`が無い・オブジェクトでない、`elements`が配列でないときは例外。
        *   新規`test/io/DocumentSerializer.shapeElements.clip.test.js`：第6引数で切り抜きのフォルダが組み立てられる（中身の順・`clip: true`）、一番下が`compoundPath`→複合パスのフォルダ、一番下が`group`の中に`compoundPath`1つ→不透明度のある複合パスのフォルダ1つ、一番下が読み飛ばされるとふつうのフォルダ、`toClipGroup`の例外・不正な戻り値はその要素の1件の読み飛ばし、読み飛ばしの`path`、`elements`の中の入れ子の`group`・`clip`、第6引数を省くと今と同じ。
        *   新規`test/io/SpriteRoundTrip.clip.test.js`：切り抜きを使った絵を`serialize`→`source`を外した要素だけを`FileContentReader`（または`deserializeShapeElements`に`DrawElementReader`の変換を渡したもの）で読む→もう一度`serialize`した`elements`・`bounds`が元と同じ（一番下が図形・複合パス・不透明度のある複合パス、入れ子）。不透明度のある切り抜きのフォルダは不透明度のフォルダの中に切り抜きのフォルダが入った2段で戻り、書き出し直した要素は元と同じ。`source`のあるJSは作業データから役割が戻る。
*   **作業内容** :
    *   `DrawElementReader.toClipGroup`を足した（指示どおり。先頭の責務定義・JSDocも更新）。
    *   `DocumentSerializer`：`deserializeShapeElements`に第6引数`toClipGroup`を足し、`#readShapeElements`の1要素ぶんを新しい非公開の`#readShapeElement`に切り出した（フォルダ→切り抜き→複合パス→図形の順）。一番下の特例は非公開の`#readClipBase`（`group`の中に`compoundPath`1つ→不透明度のある複合パスのフォルダ。当てはまらない・投げたときはふつうの読み方に戻す）。一番下が読み飛ばされたときは`clip`を付けない。読み飛ばしの`path`は`base`が`[…, 0]`、`elements[j]`が`[…, j + 1]`。責務定義・クラス・メソッドのJSDocを更新。
    *   `FileContentReader`：第6引数を渡し、先頭のコメントに`clip`を足した。
    *   テスト：新規`test/io/DrawElementReader.clip.test.js`（4件）・`test/io/DocumentSerializer.shapeElements.clip.test.js`（9件）・`test/io/SpriteRoundTrip.clip.test.js`（7件）。`node --test`全件（5648）合格・`node tools/check-rules.js`合格。

### タスク10: フォルダの操作での受け継ぎ・ふつうにする・捨てるを通しで確かめる（`GroupEditor`・`ClipboardController`・`ShapeInserter`のJSDocと通しのテスト）
*   **指示** :
    *   `edit/GroupEditor.js`（コードは変えない）：`groupSelection`・`addEmptyGroup`のJSDocに「新しいフォルダは役割を持たない（ふつう）」、`ungroupSelection`に「解除したフォルダの役割（複合パス・切り抜き）は捨てる。中身はそのまま外へ出て切り抜かれずに描かれる」、`removeSelection`に「消えたフォルダの役割は消え、残るフォルダは受け継ぐ」を足す（既に複合パスの記述があればそれに並べる）。
    *   `edit/ClipboardController.js`のクラスのJSDocの「複合パス:」の項に、切り抜きのフォルダごと写すと`clip: true`を保って新しいidで入ることを足す。`edit/ShapeInserter.js`の「複合パス: フォルダのcompoundの値も保って追加する」に`clip`を足す。
    *   テスト：新規`test/edit/Clipping.items.flow.test.js`（先頭行に単一責務のJSDoc。実物の`VectorModel`・`HistoryManager`・`SnapshotAdapter`・`GroupEditor`・`ClipboardController`・`ShapeInserter`・`ShapeOrderEditor`・`CompoundPathEditor`を組む。組み方は`test/edit/FolderOpacity.items.flow.test.js`・`test/edit/CompoundPath.flow.test.js`にならう）：切り抜きの切り替え・入れ替えが1件で取り消し・やり直しで戻る、解除すると役割が消え`getClipLayers()`が空になる、まとめる・空のフォルダを足すとふつう、複製・コピーと貼り付けで`clip: true`が受け継がれ新しいフォルダも効く、並べ替えで一番下が入れ替わると新しい一番下が形を貸す（`collectClipBaseIds`・`getClipLayers()`が変わる。直線が一番下になると効かなくなる）、フォルダへ入れる・出すで役割を保つ、フォルダを削除して取り消すと戻る。
*   **作業内容** :
    *   `GroupEditor`のJSDoc：`groupSelection`・`addEmptyGroup`に「新しいフォルダは役割を持たない・中に入るフォルダは役割を保つ」、`ungroupSelection`に「解除したフォルダの役割は捨て、中身は切り抜かれずに描かれる」、`removeSelection`に「消えたフォルダの役割は消え、残るフォルダは受け継ぐ」を足した。`ClipboardController`のクラスのJSDocの「複合パス:」の項に切り抜きのフォルダの写しを、`ShapeInserter`の「複合パス」の行に`clip`を足した。コードは変えていない。
    *   新規`test/edit/Clipping.items.flow.test.js`（13件）：切り替え・入れ替え（1件・取り消し/やり直し）、まとめる・空のフォルダ（ふつう）、解除（役割が消え`getClipLayers()`が空）、削除と取り消し、変えられない中身が残るときの受け継ぎ、コピー・貼り付け・複製（`clip: true`・新しいid・新しいフォルダも効く）、並べ替えで一番下が入れ替わる（下線・形が移る）・直線が一番下で効かなくなる、フォルダへの出し入れ、一番下を隠す。`node --test`全件（5661）合格・`node tools/check-rules.js`合格。道筋の表と食い違う箇所は無かった。

### タスク11: 一覧の規則（`GroupCommandRules`の切り抜きのボタンの状態・`ItemRowRules`のフォルダの絵と下線）
*   **指示** :
    *   `core/GroupCommandRules.js`（importは今のまま）：
        *   非公開の`resolveRoleButtonState({ unitIds, selectedGroupIds, isEditable }, hasRole)`と`canToggleRole({ state, isDragging, isRowDragging, isLocked })`に今の`resolveCompoundButtonState`・`canToggleCompound`の中身を移し、両者はそれを呼ぶ（引数・戻り値・挙動は今のまま）。
        *   `export function resolveClipButtonState({ unitIds, selectedGroupIds, isEditable, isClip })`・`export function canToggleClip({ state, isDragging, isRowDragging, isLocked })`を足す（複合パスと同じ条件。JSDocに、押された見た目は切り抜きのフォルダのとき・押せる条件・ドラッグ中・ロック中を見た目に含めない理由は複合パスと同じであること）。先頭の責務定義に「切り抜きのボタン」を足す（3行以内）。
    *   `core/ItemRowRules.js`（importに`ClipGroupRules`の`isClipGroup`・`collectClipBaseIds`を足す）：
        *   `ItemRow`・`RowView`に`clip`（切り抜きのフォルダか。`isClipGroup(item)`。図形は false。効かない所にあっても値を持てば true）と`clipBase`（形を貸している一番下の行か。`collectClipBaseIds(items)`に入るか。図形・フォルダとも）を足す。`buildItemRows`は`collectClipBaseIds(items)`を1回求めて渡す。`resolveRowViews`はそのまま渡す。
        *   JSDoc（typedef・`buildItemRows`の読むもの・`resolveRowViews`の渡す値）と先頭の責務定義のimportの文を直す（3行以内）。
    *   テスト：
        *   新規`test/core/GroupCommandRules.clip.test.js`：`resolveClipButtonState`（フォルダ1つ選択で押せる・切り抜きなら押された見た目・複合パスのフォルダでは押されていない・変えられないフォルダは押せないが押された見た目は出る・図形やフォルダ2つ・何も選んでいないと押せない）、`canToggleClip`（押せるときだけ・ロック中・ドラッグ中・行のドラッグ中は偽）。既存の`GroupCommandRules.compound.test.js`がそのまま通ること。
        *   新規`test/core/ItemRowRules.clip.test.js`：切り抜きのフォルダの行の`clip`が真（複合パスの中・空・閉じたものも）、ふつう・複合パスの行は偽、効いている切り抜きの一番下の行（図形・複合パスのフォルダ）の`clipBase`が真で、ほかの行は偽、一番下を隠すと偽（表示に戻すと真）、一番下の複合パスの中をすべて隠すと偽、切り抜きのフォルダを隠すと偽、上のアイテムをすべて隠しても真、効かない（一番下が直線・中が1つ・外の複合パスの中）なら偽、並べ替えで一番下が変わると移る、`resolveRowViews`が`clip`・`clipBase`を渡す。
*   **作業内容** :
    *   `GroupCommandRules`：非公開の`resolveRoleButtonState`・`canToggleRole`に複合パスの中身を移し、`resolveCompoundButtonState`・`canToggleCompound`はそれを呼ぶ形にした（挙動は同じ）。`resolveClipButtonState`・`canToggleClip`を足し、先頭の責務定義・JSDocを更新。
    *   `ItemRowRules`：`ClipGroupRules`の`isClipGroup`・`collectClipBaseIds`をimport。`ItemRow`・`RowView`に`clip`・`clipBase`を足し、`buildItemRows`が`collectClipBaseIds(items)`を1回求めて`visitList`へ渡す。`resolveRowViews`は値をそのまま渡す。責務定義・JSDocを更新。
    *   テスト：新規`test/core/GroupCommandRules.clip.test.js`・`test/core/ItemRowRules.clip.test.js`。`node --test`全件（5680）合格・`node tools/check-rules.js`合格。

### タスク12: 一覧の切り抜きのボタン・フォルダの絵・下線（`ItemListPanel`・`ItemListWiring`・`index.html`）
*   **指示** :
    *   `index.html`：
        *   配色の定義の`:root`に`--color-clip-folder-icon`（切り抜きのフォルダの絵の地。ふつうの黄・複合パスの青と見分けられる色。例：緑系）と、鉤の色の名前（例：`--color-clip-folder-mark: var(--color-white);`。白は既にある名前を指す）を足す（配色の定義の直前のコメントの手順に従い、値を直接書くのはここだけ）。
        *   `.item-list-footer`の「複合パス」ボタンの後に`<button type="button" id="item-list-clip" class="item-list-clip" title="切り抜き（選んだフォルダを切り抜き⇔普通のフォルダに切り替える。一番下の形の中だけに上を出す）" aria-label="切り抜き" aria-pressed="false" disabled><span class="item-row-folder-icon is-clip"></span></button>`を足す。複合パスのボタンの中の`<span>複合パス</span>`を外し、`aria-label="複合パス"`を足す（絵だけのボタンにする。2章「240pxに収める見せ方」）。
        *   CSS：`.item-list-clip`を`.item-list-compound`と同じ並べ方・見た目にする（共通のセレクタに足す：ふつう・ホバー・押された見た目・押されたときのホバー・押せない見た目）。ボタンの帯のコメントを「下端の3つのボタン」に直し、役割の2つのボタンは絵だけで`title`・`aria-label`に名前があることを書く。`.item-row-folder-icon.is-clip`（地の色）・`::before`（タブの色）・`::after`（白の鉤：左と下の辺だけの小さな四角）を足す。`.item-row-name.is-clip-base { text-decoration: underline; }`を足す（形を貸している一番下の行の名前の下線）。
        *   幅が240pxの列に収まることを、寸法の見積もり（2章）でコメントに書く（実測はテストプレイ）。
    *   `palette/ItemListPanel.js`（importを持たないまま）：
        *   `options.onClipToggle`（関数でなければ例外。今の`onCompoundToggle`と同じ）、`#clipButton`（`#item-list-clip`。クリックで`blur()`してから`onClipToggle()`）、`renderClipButton({ enabled, pressed })`（`disabled`・`aria-pressed`を書くのはここだけ）。
        *   行の見た目：`RowView`（パネルのtypedef）に`clip`・`clipBase`を足し、フォルダの行は`clip`でフォルダの絵に`is-clip`、全行で`clipBase`で名前の要素に`is-clip-base`を差分で付け外しする（控え`ItemListRowEntry`に`clip`（フォルダの行。`null`は未描画）・`clipBase`を足し、作る所の初期値も足す）。
        *   先頭の責務定義・クラスのJSDocの部品の説明（下端のボタン・フォルダの絵・下線）を直す（3行以内）。
    *   `wiring/ItemListWiring.js`（importに`ClipGroupRules`の`collectClipGroupIds`、`GroupCommandRules`の`resolveClipButtonState`・`canToggleClip`を足す）：
        *   `#resolveClipButtonState()`（`#resolveCompoundButtonState`と同じ形で`isClip: (id) => clipIds.has(id)`）、`#canToggleClipNow(state)`（`canToggleClip`に任せる受理の式の1か所）、`#toggleClip()`（受理なら`this.#compoundPathEditor.toggleClip(state.groupId)`、その後`this.sync({ allowScroll: false })`）。
        *   パネルに`onClipToggle: () => this.#toggleClip()`を渡し、`sync()`で`this.#panel.renderClipButton(this.#resolveClipButtonState())`を呼ぶ。メニュー・ショートカットの入口は足さない（公開メソッドは増やさない）。
        *   先頭の責務定義・クラスのJSDoc・コンストラクタの`compoundPathEditor`の説明（切り抜きのボタンも使う）を直す（3行以内）。
    *   `main.js`は変えない（`ItemListWiring`の生成の引数は今のまま。一覧の同期は`model.onChange`→`sync`の今の経路）。
    *   テストは置かない。`node --test`全件合格・`node tools/check-rules.js`が通り、画面が開けること（`onClipToggle`を渡し忘れると起動時に例外になるので、同じタスクで配線する）。
*   **作業内容** :
    *   `index.html`：配色に`--color-clip-folder-icon`（#5aa469）・`--color-clip-folder-mark`（白を指す。白の説明を「下の6つ」に直した）を足した。フッターに`#item-list-clip`ボタン（絵だけ・`aria-label`・`aria-pressed`・`disabled`）を足し、複合パスのボタンは文字を外して`aria-label="複合パス"`にした。CSSは`.item-list-clip`を`.item-list-compound`と共通のセレクタに足し（ふつう・ホバー・押された・押されたホバー・押せない）、帯のコメントを3つのボタンに直し幅の見積もり（約138px）を書いた。`.item-row-folder-icon.is-clip`（地・タブ・白の鉤の`::after`）と`.item-row-name.is-clip-base`（下線）を足した。
    *   `ItemListPanel`：`options.onClipToggle`（関数でなければ例外）・`#clipButton`・`renderClipButton`、`RowView`・控えに`clip`・`clipBase`を足し、差分で`is-clip`（フォルダの絵）・`is-clip-base`（名前。全行）を付け外しする。責務定義・JSDocを更新。importは無いまま。
    *   `ItemListWiring`：`collectClipGroupIds`・`resolveClipButtonState`・`canToggleClip`をimport。`#resolveClipButtonState`・`#canToggleClipNow`・`#toggleClip`を足し、パネルへ`onClipToggle`を渡し、`sync()`で`renderClipButton`を呼ぶ。責務定義・JSDocを更新。`main.js`は変えていない。
    *   `node --test`全件（5680）合格・`node tools/check-rules.js`合格。画面の実機確認は行っていない（ボタンの配置・フォルダの絵・下線はテストプレイで確認してほしい）。

### タスク13: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
*   **指示** :
    *   2章『開発資料の更新予定』の各項（各タスクで追記されたものを含む）を、資料冒頭の記載基準に照らして反映する。書くのは層の地図・責務の持ち主・ソースの引き方だけで、今の形だけを書く（Phaseの番号・経緯・決まりの中身は書かない）。
    *   「責務の持ち主」：`FolderRoleRules`（フォルダの役割のキーの読み書き）・`ClipGroupRules`（効いている切り抜きの判定）の行を足すか、`DrawUnitRenderer`（切り抜いて描く描き方）の行を足すかを判断し、描く単位の行（`buildDrawUnits`）を今の形に直す。判断の結果と理由を本欄に書く。
    *   1章の`ItemAttributeRules`のimportの記述を今の形に直す。`import-rules`の表は変えない。
    *   `node tools/check-rules.js`が通ること。
*   **作業内容** :
    *   1章の規則どうしのimportの項：`ItemAttributeRules` は `ItemTreeRules`・`FolderRoleRules` も import する、に直した（`ItemAttributeRules.js`の import で確認）。`import-rules`の表は変えていない。
    *   2章「責務の持ち主」：判断の結果、4行を足す／直す。(1)`FolderRoleRules`（役割のキーの読み書き）・(2)`ClipGroupRules`（効いている切り抜きの判定）を1行ずつ足した。どのファイルにも書けてしまい、2つの役割が同時に立たない決まりや判定が散らばると描画・当たり・一覧・書き出しがずれて壊れるため。(3)`DrawUnitRenderer`の`drawUnit`（切り抜いて描く描き方）の行を足した。`OpacityLayerRenderer`の行と同じ形で、エディタと書き出しの2か所に描き方があり、1か所に置かないと見た目がずれるため。(4)描く単位の行（`buildDrawUnits`）に「切り抜きのフォルダの入れ子」を足して今の形にした（`buildDrawUnits`は`CompoundPathRules`にある）。
    *   経緯・Phaseの番号・決まりの中身は書いていない。`node tools/check-rules.js`の結果は下の報告のとおり。

## 5. 懸念事項・要確認ポイント
*   **関係する範囲の外で読んだもの**（REQの作業手順1）：
    *   `js/core/InputTracker.js`の`#classifyPoint`（2310〜2342行付近）と、`InputTracker`をimportするテストの有無：当たりの規則に新しい引数を渡す所を確かめるため。REQの「関係しない」の`InputTracker`の入力の状態には触れず、T6で`#classifyPoint`の受け渡しの1引数とJSDocだけを変える。
    *   `js/shapes/`の`Rect.js`・`Path.js`・`Line.js`・`Curve.js`・`Ellipse.js`の`isFillable`・`appendOutline`・`isInsideOutline`・`hitTestFill`の部分：形を貸せるかと形の範囲を公開メソッドで決めるため（変えない）。
    *   `js/core/MenuItemRules.js`・`js/wiring/MenuBarWiring.js`の「複合パス」の項目：メニューから複合パスを切り替える経路が切り抜きのフォルダでどうなるかを確かめるため（変えない。切り抜きのフォルダでメニューの「複合パス」を選ぶと複合パスに入れ替わる）。
    *   `js/core/GroupTreeRules.js`・`js/core/ItemPlaceRules.js`の入れ子の写し方（`{...item}`）、`js/edit/SnapshotAdapter.js`の先頭：役割が並べ替え・取り消しで受け継がれることを確かめるため（変えない）。
    *   `tools/check-rules.js`の先頭と`findImportCycles`：JSDocの型参照が循環の検査に入らないことを確かめるため（`ClipLayer`のtypedefは前例どおり`CompoundPathRules`に置くので型参照の向きも増やさない）。
    *   `_log/res/261206_2130_RES_Phase16-02_Folder_Opacity.md`：計画書の書き方（詳細作業内容の「指示」の書き方）をそろえるため。
*   **自己交差した閉じたパスの一番下**：図形1つの塗りは`nonzero`、切り抜きの範囲は当たり（`isInsideOutline`）とそろえるため`evenodd`なので、五芒星のような自己交差した閉じたパスが一番下のときは、真ん中（塗られて見える所）に上の図形が出ない。図形クラスに`nonzero`で塗りに依らない内側の判定が無く（`hitTestFill`は塗りありのときだけ）、`shapes/`は今回変えないため。テストプレイで気になれば、図形の公開メソッドを足す別の作業になる。
*   **一番下を隠したときの下線**：REQの要件1「下線は、切り抜きが効いているとき（要件3で形を貸せるとき）だけ引く」と要件3「一番下を隠したときは、形が無いもの」（発注者の決定）により、隠した一番下は形を貸せない側として**下線を引かない**。一番下の複合パスの中の見えている図形が無いとき・切り抜きのフォルダ自身が隠れているときも引かない（`collectClipBaseIds`。形を貸す図形の求め方は`listClipLayers`の`baseShapes`と同じ非公開の関数）。
*   **形が無い切り抜きの上のアイテムの範囲**：一番下を隠すと、上のアイテムは描かず・当たらず・書き出さない（隠した図形と同じく`elements`・`bounds`にも入らない）。一方、範囲選択（REQで今のまま）では今どおり囲めば選ばれ、表示を合わせる（`ShapeExtentReader.getAllBounds`の見えている図形）にも入る。見え方と範囲が少しずれるが、要件の「今のまま」に合わせた。
*   **ボタンの見せ方の変更**：240pxに収めるため、複合パスのボタンも文字を外して絵だけ（`title`・`aria-label`に名前）にする。今までの「複合パス」の文字が見えなくなるので、見分けやすさをテストプレイで確かめてほしい（収まらない見積もりは`index.html`の今の寸法からの計算で、実測ではない）。
*   **描画要素から開き直したときのフォルダの形**：不透明度のある切り抜きのフォルダは、描画要素から組み立て直すと「不透明度のフォルダの中に切り抜きのフォルダ」の2段で戻る（見た目・書き出し直した要素は同じ。複合パスのフォルダの不透明度の今の前例と同じ）。一番下の不透明度のある複合パスのフォルダだけは、形を貸せなくなるのを避けるため1つのフォルダに戻す特例を`DocumentSerializer`に置く。
*   **目視で確かめてほしい所**：切り抜きの縁のアンチエイリアス（一番下の塗りの縁と切り抜きの縁が重なる所で、上の図形の色がごく薄くにじんで見えることがある）、拡大・回転・`devicePixelRatio`2での縁のずれ、不透明度のある切り抜きのフォルダ（全体がまとめて薄くなるか）、ホバーの強調・選択の外枠・ハンドルが切り抜かれないこと、書き出したJS・PNGとエディタの見た目の一致。描画の見た目は`node --test`で確かめられない（命令の並びの一致だけを確かめる）。
*   **当たり判定の計算量**：切り抜かれる図形の当たりのたびに、切り抜く図形すべての`isInsideOutline`（曲線は100分割の多角形）を調べる。今の複合パスの塗りの当たりと同じ程度で、性能の改善は今回やらない。

### タスク1実行時の追記
*   `ItemAttributeRules`が`FolderRoleRules`を import することを確かめた（開発資料「1章 表で照らせない向き」の直しの前提が成立）。『開発資料の更新予定』の記載のとおりで追加の影響なし。
*   `CompoundPathEditor`の実物の履歴（undo/redo）での切り抜きの確認は、作業データに`clip`が入る（タスク2）後でないと履歴の比較で変化を拾えないため、このタスクでは偽の依存の呼び出し順のテストだけにした。タスク2以降で通しのテストを足すこと。

### タスク3実行時の追記
*   `listClipLayers`の「形の無い切り抜きで見えなくなる図形」の除き方：指示の「内側の形の無い切り抜き」を、入れ子の内外を問わず「形の無い層の`shapes`に入る図形すべて」に広げた（形の無い外の切り抜きの中にある形のある内側の層も、見えない図形を持たないので入らない）。T4の`buildDrawUnits`は、形のある層の`shapes`が形の無い層の`shapes`と重ならない前提でよい。形の無い層（`baseShapes: []`）は`shapes`をそのまま持つ。
*   開発資料への新しい影響なし（『開発資料の更新予定』のとおり。`ClipGroupRules`のimportは`core/`内で収まる）。

### タスク4実行時の追記
*   開発資料への新しい影響なし（『開発資料の更新予定』のとおり。描く単位の行の直しはT13）。
*   `buildDrawUnits`の入れ物の並べ替えは`groupLayers`だけのときも数の多い順に並べ直すが、図形ごとの入れ物の並びは外→内のまま変わらず、返す単位は今と同じ（既存テストで確認）。

### タスク5実行時の追記
*   開発資料への新しい影響なし（『開発資料の更新予定』のとおり。「切り抜いて描く描き方 → `DrawUnitRenderer`の`drawUnit`だけ」の行の判断はT13）。
*   目視推奨：実際のCanvasでの切り抜きの縁・拡大・`devicePixelRatio`2・ホバー/外枠が切り抜かれないこと（偽ctxでは命令の並びだけを確認）。

### タスク6実行時の追記
*   開発資料への新しい影響なし（`PointHitRules`→`ClipGroupRules`は`core/`内で表に収まる）。
*   選択中の図形の輪郭の段でも`isShownThroughClips`を先に判定する（見えていない所の輪郭は選択中でも当たらない）。ハンドルの当たりは切り抜かれない（指示どおり）。
*   目視推奨：実画面で、切り抜きの外をクリックしたとき奥の図形が選ばれること、ホバーのカーソル・強調が見えている所だけで反応すること。

### タスク9実行時の追記
*   開発資料への新しい影響なし（『開発資料の更新予定』のとおり。`io/`内の変更のみでimportも増えていない）。
*   `#readShapeElements`の本体を`#readShapeElement`（1要素）に分けたが、挙動（読み飛ばしの`path`・順序）は変えていない（既存テスト全件合格）。
*   一番下の特例で`toGroupLayer`・`toCompoundShapeData`が投げたときは、記録せずふつうの読み方に戻す（ふつうの読み方の側で同じ失敗が読み飛ばしとして1回記録される）。

### タスク8実行時の追記
*   開発資料への新しい影響なし（『開発資料の更新予定』のとおり。`SpriteSerializer`→`ClipGroupRules`は`io/ → core/`で表に収まる）。
*   上のアイテムをすべて隠した切り抜きのフォルダは、`listClipLayers`が入れず`clip`の単位にならないため、一番下の要素だけが平らに出る（テストで確認）。

### タスク10実行時の追記
*   開発資料への新しい影響なし（JSDocとテストのみ）。

### タスク12実行時の追記
*   開発資料への新しい影響なし（『開発資料の更新予定』のとおり）。
*   目視推奨：下端の3つのボタン（＋フォルダ・複合パス・切り抜き）が240pxの列に収まること、切り抜きのフォルダの絵（緑地・白の鉤）が複合パス（青）・ふつう（黄）と見分けられること、形を貸している一番下の行の名前の下線、切り抜きボタンの押された見た目・押せない見た目。鉤の大きさ（5px角・1px線）と緑の色（#5aa469）は見積もりで、実機で調整の余地がある。

### 通しの監査の後の修正
*   `VectorModel`のクラスのJSDoc・`CanvasManager.render`の行コメント・`ItemTreeRules`の`ITEM_KIND`のJSDocのコメントだけを直した（役割の変更・切り抜きの照会の追記、`clip`の単位の追記、フォルダの説明の整理。動作は変えない）。
