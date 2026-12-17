# RES: 作業計画・作業レポート (Phase 19-02) : パーツを置く・元の絵とのつながり
* 参照元REQ: `./_log/req/261217_1151_REQ_Phase19-02_Place_Parts.md`

## 1. 作業目的
キャンバス（スプライト）をパーツとしてキャラクターエディタの画面に置けるようにし、元のキャンバスとのつながり（絵の直し・名前の変更・フォルダの移動・削除）を保つ。
パーツの値（元のキャンバスの識別子と名前・パーツの名前・表示・位置）を決め、値からパーツの変換を求める所を1か所の関数にし、描く・当たり・外枠をすべてその変換で通す（後の作業で角度・倍率・反転を足すため）。
右の列に「キャンバス」のパネルを足して行を画面へ引いて置けるようにし（スナップ・原点に合わせる・`Ctrl`・フォルダ）、取り消し・やり直し（キャラクター専用の履歴）・全体表示を足す。
パーツのダブルクリックでベクターエディタへ移り、キャラクターで使っているキャンバスを消すときは確認の文に使っているキャラクターの名前を出し、消したキャンバスのパーツには「絵が無い」印を出す。

## 2. アーキテクチャ設計

### 設計の前提：import の表に収める
*   `tools/check-rules.js` は `PROJECT_ARCHITECTURE.md` の `import-rules` の表で照らし、表は最終タスクでしか変えられない。表にない向きを途中のタスクで足すと、各タスクの後の検査が通らない（前例：`261211_1232_RES_Interrupt_Zip_Export.md` の「表に収まる形にする」）。**本計画では `import-rules` の表を変えない。**
*   使う表の行：`js/core/ -> js/core/`（自由）／`js/core/ -> js/shapes/` は `ShapeFactory` と `RotationRules`（→`ShapeGeometry`）だけ（型参照も `ScaleHandleRules`・`RotationRules` だけ）／`js/edit/ -> js/edit/`（自由）／`js/edit/ -> js/core/`・`js/edit/ -> js/io/` は「出元だけ」の列挙だけ（**新しい `edit/` のファイルは `core/`・`io/` を import しない**。要る関数は注入で受ける）／`js/wiring/ -> js/core/ js/edit/ js/palette/`／`js/palette/ -> なし`／`js/main.js -> …`／`js/io/ -> js/io/ js/core/`。
*   そのため、状態を持つ絵の控えは `core/`（表示専用の状態のクラス。1章の `core/` の説明「状態を持つ設定と表示専用の状態のクラス」）に置き、`core/` の規則を直接 import する。パーツの変換の規則も `core/` に置き、`shapes/ShapeGeometry` を import しない（理由と代わりは「設計B」と5章）。
*   **`io/` の型を型参照しない**：表に `js/core/ -> js/io/`・`js/wiring/ -> js/io/` は無く、`tools/check-rules.js` は JSDoc の型参照（`import('…')`）も照らす。そのため **`core/`・`wiring/` の新しいファイル・足す口では、`io/` の型（`CharacterSerializer` の `CharacterPart`、`DocumentSerializer` の `deserialize` の結果）を型参照しない**。読む項目だけを `{x: number, y: number, visible: boolean, …}` のようにその場で書き、「形の持ち主は `io/CharacterSerializer` の `CharacterPart`（または `DocumentSerializer` の結果）。表の都合で型参照しない」と添える。typedef を `core/`・`wiring/` に写して置かない（形の持ち主が2か所になるため）。当たる所は「設計B」「設計C」「設計D」「設計G」「設計H」の各項に書く。
*   表で照らせない向き（監査で見る文章の項）は変わる。最終タスクで反映する（下の「開発資料の更新予定」）。

### 要件1: パーツの値（設計A）
*   **形（持ち主は `js/io/CharacterSerializer.js`。typedef `CharacterPart` を足す）**：
    *   `id`：文字列（空でない。`part-<Date.now()の36進>-<乱数8文字>`。採番は `CharacterPartEditor`。1つのキャラクターの中で重ならない）
    *   `canvasId`：元のキャンバスの識別子（空でない文字列）
    *   `canvasName`：元のキャンバスの名前の控え（文字列。既定 `''`）。元が見つからないときに出す。見つかる間は今の名前に合わせる（「設計E」の `syncPartCanvasNames`）
    *   `name`：パーツの名前（文字列か `null`。既定 `null`＝元のキャンバスの名前で出す。空文字列・文字列でない値は `null` として読む）。この作業では出す所が無い（次の作業の一覧で使う）
    *   `visible`：表示するか（真偽値。既定 `true`）
    *   `x`・`y`：元のキャンバスの原点(0, 0)を置く、キャラクターの座標（有限の数。既定 0）
    *   並び（`document.parts`）が重なり順（後ろほど手前）。
*   **読み取り（`readRecord` の中の、新しい内部の関数 `readPart`）**：`parts` が配列でない→記録ごと `null`（今のまま）。要素がプレーンなオブジェクトでない・`id` か `canvasId` が空でない文字列でない→その要素だけ捨てる。前の要素と同じ `id`→後の要素を捨てる。知っているキーは上の既定の値で補い、**知らないキーはそのまま残す**（後の作業が版を上げずに足したキーを、この版のエディタが書き戻して消さないため）。引数を書き換えず、元と構造を共有しない（今の `cloneParts` の後で読む）。
*   **作る（新しい export `createPart({ id, canvasId, canvasName, x, y })`）**：`{ id, canvasId, canvasName, name: null, visible: true, x, y }` を返す。キーと既定の値の持ち主をここ1か所にするため、パーツを作る所（`CharacterPartEditor`）は注入でこれを受ける（`edit/` は `io/` を import できない）。
*   **版**：1のまま（無いキーを既定の値で読むだけで、古い記録はそのまま開ける）。`CHARACTER_FORMAT_VERSION` の JSDoc の「なお現時点の`parts`の要素は、中身を解釈せず並びのまま持つ」を、`CharacterPart` の決まり（捨てる要素・既定の値・知らないキーを残す）へ書き換える。
*   **理由**：持つのは元のキャンバスの識別子と名前の控えだけで、図形のデータは写さない（REQの自己監査の1つめ）。識別子は名前の変更・フォルダの移動・ファイルからの上書きで変わらないので、つながりが切れない（要件4）。

### 要件1・5: パーツの変換（設計B。`js/core/CharacterPartRules.js` 新規）
*   状態を持たない規則。import は `PointHitRules`（`classifyPointHit`）・`UnitSnapRules`（`resolveUnitSnapStep`・`roundPointToUnit`）・`CanvasArtRules`（`CANVAS_ART_STATUS`）だけ。DOM・`VectorModel`・図形種別・保存先を知らない。パーツの並びと絵の控えの引き方（`resolveArt`）を渡せば答えが出る（次の作業の選択・移動・一覧がそのまま使う）。
*   **パーツの型の書き方**：`io/CharacterSerializer` の `CharacterPart` を型参照しない（「設計の前提」）。各関数の引数 `part`・`parts` は、その関数が読む項目だけをその場で書く（例：`computePartTransform(part)`・`toPartWorldPoint`・`toPartLocalPoint`・`transformPartBounds`・`computePartMarkRect` の `part` は `{x: number, y: number}`、`findPartAt` の `parts` は `Array<{id: string, canvasId: string, canvasName: string, visible: boolean, x: number, y: number}>`、`computePartsBounds` の `parts` は `Array<{canvasId: string, visible: boolean, x: number, y: number}>`）。どの JSDoc にも「形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない」と添える。typedef をこのファイルに写さない。
*   **変換の形**：typedef `PartTransform`（`{a, b, c, d, e, f}`。点`(x, y)`→`(a·x + c·y + e, b·x + d·y + f)`。Canvas の `transform(a, b, c, d, e, f)` と同じ並び）。`shapes/ShapeGeometry` の `AffineTransform` は型参照できない（表の型参照の行が `ScaleHandleRules`・`RotationRules` だけ）ので、パーツの変換として別の名前の typedef を置き、JSDoc に「形は `ShapeGeometry` の `AffineTransform` と同じ並び。表の都合で型参照しない」と書く。
*   **値から変換を求める唯一の関数** `computePartTransform(part)`：今は `{a: 1, b: 0, c: 0, d: 1, e: part.x, f: part.y}`。後の作業の角度・横と縦の倍率・反転は、この関数だけに足す（JSDoc に足す手順を書く）。描く（`CharacterPartRenderer`）・当たり（`findPartAt`）・外枠（`transformPartBounds`・`computePartsBounds`）・印の四角の範囲（`computePartMarkRect`。中で `toPartWorldPoint` を使う）は、すべてこの関数の結果を通す。
*   **変換を点へ当てる所**：`toPartWorldPoint(part, point)`（キャンバスの座標→キャラクターの座標）・`toPartLocalPoint(part, point)`（逆。逆にできない変換なら `null`）・`transformPartBounds(part, bounds)`（外枠の4つの角を写した縦横の外枠）。点へ当てる式と逆の変換の式は、このファイルの中の内部の関数（`applyPartTransform`・`invertPartTransform`。export しない）だけに書く。`ShapeGeometry.applyAffineTransformToPoint` は `core/` から使えない（表の `js/core/ -> js/shapes/` は `RotationRules` だけ）ため、パーツの側の当て方はここ1か所に置く（5章の決定のとおり。表へ行を足して使い替えるのは別の割り込みの作業）。
*   **定数**：`PART_MARK_SIZE_PX = 32`（印の四角の一辺。画面上px）・`PART_ORIGIN_SNAP_PX = 8`（落とす位置が原点へ合う距離。画面上px）。
*   **印の四角の範囲を求める唯一の関数** `computePartMarkRect(part, viewScale)`（export）：`center = toPartWorldPoint(part, {x: 0, y: 0})`、`size = PART_MARK_SIZE_PX / viewScale` として `{x: center.x - size / 2, y: center.y - size / 2, width: size, height: size}`（左上と大きさ。キャラクターの座標）を返す。`empty`・`missing` の印を描く側（`CharacterPartRenderer`）と当たり（`findPartAt`）の両方がこれを使い、印の四角の位置・大きさをほかで求めない（JSDoc に書く）。
*   **落とす位置** `resolvePartDropPoint({ world, viewScale, activeStep, ctrl })`：`ctrl` が真→`world` のまま（新しいオブジェクト）。そうでなく、原点からの距離×`viewScale` が `PART_ORIGIN_SNAP_PX` 以下→`{x: 0, y: 0}`。それ以外→`roundPointToUnit(world, resolveUnitSnapStep(activeStep, false))`（スナップがOFFなら丸めない）。
*   **点の当たり** `findPartAt({ parts, resolveArt, point, viewScale, tolerancePx })` → `PartHit|null`（typedef：`partId`・`canvasId`・`canvasName`・`kind`（`'art'`・`'empty'`・`'missing'`）・`openable`）。並びの後ろ（手前）から、表示するパーツだけを見る。絵の控えが：
    *   `ready`：`toPartLocalPoint` で点をキャンバスの座標へ戻し、`classifyPointHit(art.shapes, () => false, x, y, tolerancePx / viewScale, true, false, art.compoundPaths, art.clipLayers).bodyId` が `null` でなければ当たり（`kind: 'art'`・`openable: true`）。輪郭の線の近く・塗った内側・複合パスの穴・切り抜かれて見えない所はベクターエディタの選択のツールと同じ規則（`PointHitRules`）。外れたら奥のパーツへ進む。許容誤差のキャンバスの座標への換算は今は `÷ viewScale` だけで、後の作業で倍率を足すときはここで変換の倍率も通す（JSDoc に書く）。
    *   `empty`・`missing`：`computePartMarkRect(part, viewScale)` の四角の内側（縁を含む）なら当たり（`kind` は状態のまま。`openable` は `empty` だけ真）。
    *   `loading`：当たらない（印も出さないため）。
*   **パーツの外枠の和** `computePartsBounds({ parts, resolveArt })`：表示するパーツごとに、`ready` で `art.bounds` があれば `transformPartBounds(part, art.bounds)`、ほかは原点の点（`toPartWorldPoint(part, {x: 0, y: 0})` の大きさ0の外枠）。表示するパーツが無ければ `null`。

### 要件4・6: 絵の控え（設計C。`js/core/CanvasArtRules.js`・`js/core/CanvasArtCache.js` 新規）
*   **`CanvasArtRules`（状態を持たない規則）**：
    *   `CANVAS_ART_STATUS = { LOADING: 'loading', READY: 'ready', EMPTY: 'empty', MISSING: 'missing' }`（凍結）。
    *   typedef `CanvasArt`：`status`・`shapes`（見えている図形）・`units`（描く単位）・`shapeOpacities`・`compoundPaths`・`clipLayers`・`bounds`（線を含む外枠。キャンバスの座標。無ければ `null`）。`LOADING_ART`・`MISSING_ART`（凍結。配列は空・`Map` は空・`bounds` は `null`）を export。
    *   `buildCanvasArt(items, measureShapesBounds)`：`shapes = listVisibleShapes(items)`。0個なら `status: 'empty'`（ほかは空）。そうでなければ `units = buildDrawUnits(shapes, listCompoundPaths(items), listGroupOpacityLayers(items), listClipLayers(items))`、`shapeOpacities = collectShapeOpacities(items)`、`compoundPaths = listCompoundPaths(items)`、`clipLayers = listClipLayers(items)`、`bounds = measureShapesBounds(shapes)` で `status: 'ready'`。組み立ての順は `SpriteSerializer.serialize` と同じ（JSDoc に「手本は `SpriteSerializer.serialize`。描く単位の作り方は `buildDrawUnits` に任せ、ここで数え直さない」と書く）。import は `ItemStateRules`・`CompoundPathRules`・`ShapeOpacityRules`・`ClipGroupRules` だけ。
*   **`CanvasArtCache`（表示専用の状態のクラス。保存・履歴に入れない）**：キャンバスの識別子 → `CanvasArt` の控えを1つだけ持つ（同じキャンバスを何回置いても1つ）。
    *   `constructor({ readCanvasDocument, getOpenItems, measureShapesBounds })`：`readCanvasDocument(id)` は `canvasLibrary.readCanvasDocument`（非同期。`DeserializeResult|null`）、`getOpenItems()` は `model.getItems()`、`measureShapesBounds(shapes)` は `shapeExtentReader.getShapesBounds`（`main.js` が注入）。`readCanvasDocument` の戻り値の型は `io/DocumentSerializer` の `deserialize` の結果を型参照せず（「設計の前提」）、読む項目だけを `Promise<{ok: boolean, items: Array<Object>}|null>` のように書いて「形の持ち主は `io/DocumentSerializer` の `deserialize` の結果。表の都合で型参照しない」と添える（typedef を `core/` に写さない）。
    *   `syncCanvases(canvasState)`：`canvasLibrary.getState()` の `loading`・`openCanvasId`・`canvases[].id` を控える。控えにある識別子が一覧から消えたら、その控えを捨てる（次の `resolve` で `missing`）。読み込み中かどうか・控えが変わったら通知する。
    *   `resolve(canvasId)`（同期）：一覧が読み込み中→`LOADING_ART`（控えない）。一覧に無い→`MISSING_ART`。控えがあればそれ。開いているキャンバス→`buildCanvasArt(getOpenItems(), …)` を控えて返す（**開いているキャンバスには `readCanvasDocument` を使わない**。同メソッドの JSDoc の決まり）。ほか→`LOADING_ART` を控えて `readCanvasDocument` を始め、終わったら（`null`・`ok` が偽→`MISSING_ART`、ほか→`buildCanvasArt(result.items, …)`）控えを替えて通知する。読み始めたときの世代と今の世代が違えば結果を捨てる。
    *   `handleModeChange(isCharacterMode)`：真なら控えを全部捨て、世代を1つ進めて通知する。
    *   `onChange(listener)`：控えが替わったときの通知（リスナーの例外は1件ずつ捕まえて `console.warn`）。
*   **作り直すきっかけ**：①キャラクターエディタへ入ったとき（全部）。②キャンバスの一覧が変わったとき（無くなった物・読み込み中）。③初めて引いたとき。
    *   ①で足りる理由：キャンバスの絵が変わるのはベクターエディタにいる間だけ（キャラクターエディタの間は、ドロップ・貼り付け（`isActive`）・キー（モードごと）が止まり、保存データの消去はページを読み込み直す）。直してから戻ると①で読み直すので、保存の500ミリ秒を待たずに戻っても、開いているキャンバスは `model.getItems()`、ほかは切り替えの手順で保存済みの記録から、直した絵で出る（要件4）。
    *   名前の変更・フォルダの移動は識別子を変えないので、控えはそのまま使える。
*   **置き場所の理由**：`core/` の規則（`buildDrawUnits` など）を import する状態のクラスで、DOM・保存先に触れず（読み出しは注入）、表示のためだけの一時的な値を持つ。`edit/` に置くと `edit/ -> js/core/` の「出元だけ」の表を変える必要がある。

### 要件4・6・3: 描き方（設計D。`js/core/CharacterPartRenderer.js` 新規・`js/core/CanvasManager.js` 更新）
*   **`CharacterPartRenderer`（状態を持たないレンダラー）**：import は `DrawUnitRenderer`（`drawUnit`）・`OpacityLayerRenderer`（`drawWithOpacity`）・`CharacterPartRules`（`computePartTransform`・`computePartMarkRect`）・`CanvasArtRules`（`CANVAS_ART_STATUS`）だけ。
    *   `parts` の型は `io/CharacterSerializer` の `CharacterPart` を型参照せず（「設計の前提」）、読む項目だけを `Array<{canvasId: string, canvasName: string, visible: boolean, x: number, y: number}>` のように書いて「形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない」と添える（typedef を写さない）。
    *   `drawCharacterParts(ctx, parts, options)`：`options = { resolveArt, viewScale, measureShapeBounds, measureGroupBounds, markColors: { missing, empty } }`。並びの順（後ろほど手前）に、表示するパーツだけを描く。絵の控えが：
        *   `ready`：`ctx.save()` → `t = computePartTransform(part)` → `ctx.transform(t.a, t.b, t.c, t.d, t.e, t.f)` → `art.units` の順に `drawUnit(ctx, unit, { shapeOpacities: art.shapeOpacities, measureShapeBounds, measureGroupBounds })` → `ctx.restore()`。描く単位の作り方・不透明度・切り抜き・複合パスの描き方は書かない（`drawUnit` を使い回す）。不透明度の画面外のキャンバスは `ctx.getTransform()`（変換を当てた後）から範囲を求めるので、外枠はキャンバスの座標のまま渡せばよい。
        *   `missing`：「絵が無い」印。`rect = computePartMarkRect(part, viewScale)` の四角を、破線（`[4, 3]` を `÷ viewScale`）・`markColors.missing` の線（太さ `1 / viewScale`）で描き、四角の下（`rect` の下端の下・横の中央）に `part.canvasName` を同じ色の文字（`MARK_FONT_PX = 11` を `÷ viewScale` した大きさ・中央寄せ）で描く。`save`/`restore` で挟む。印の四角の位置・大きさはここで求め直さない（当たりと同じ `computePartMarkRect` だけを使う）。
        *   `empty`：控えめな印。同じ `computePartMarkRect` の四角を、細かい点線（`[1, 3]` を `÷ viewScale`）で `markColors.empty` の色で描く（文字は無い）。
        *   `loading`：何も描かない。
    *   `drawPlacementPreview(ctx, parts, options)`：引いている間の薄い絵。パーツごとに `ctx.save()` → 変換を当てる → `drawWithOpacity(ctx, PLACEMENT_PREVIEW_OPACITY, () => art.bounds, (target) => 描く単位を描く)` → `ctx.restore()`（`PLACEMENT_PREVIEW_OPACITY = 50`。%）。`empty` の印はそのまま描き、`loading`・`missing` は描かない。
    *   ホバーの強調・選択の枠・ハンドル・アウトライン表示・選んでいない物を薄くする表示・下絵は描かない。
*   **`CanvasManager.render` の口**：引数 `state.drawContent`（`(ctx) => void`。省略時は何もしない）を足す。軸線・原点マークの後・描く単位の前に、`ctx.save()` → `drawContent(this.ctx)` → `ctx.restore()` で呼ぶ（このときの描画変換は「dpr × ビュー変換」＝ワールド座標）。呼ぶのは `CharacterViewWiring` だけで、パーツを知らない名前にする（`CanvasManager` は状態を持たないまま）。
*   **色**：`index.html` の配色の定義に `--color-part-missing-mark: var(--color-red)`・`--color-part-empty-mark: var(--color-text-muted)` を足し（白・黒どちらの背景でも見える色）、`main.js` が起動時に1回読んで `CharacterViewWiring` へ渡す（配色の定義の直前のコメントに読む側を書く）。

### 要件3・6・1: 置くキャンバスの並び・使っているキャラクター・名前の控え（設計E。`js/edit/CharacterCanvasRules.js` 新規）
*   状態を持たない規則。import は `CanvasTreeRules`（`NODE_KIND`・`compareNodeNames`）だけ。DOM・保存先を知らない。
*   行（`rows`）は `canvasLibrary.describeContainer(開いているプロジェクトの識別子).rows`（閉じた印によらない全部の行。名前順・各段でフォルダが上）を渡す（重なり順に一覧の行の並びが要るため。`CanvasTreeRules.listSubtree` は並びを持たない）。
*   `listNodeCanvases(rows, nodeId)` → `[{id, name}]`（行の並びの順）：`nodeId` の行がキャンバスならその1つ、フォルダなら、`ancestorIds` に `nodeId` を含むキャンバスの行全部（中のフォルダの分も・閉じていても）、無い行なら空。
*   `listPlacementCanvases(rows, nodeId)` → 置く順（`listNodeCanvases` の逆順。後に足すほど手前なので、一覧で上にある行ほど手前になる）。
*   `listCharacterNamesUsingCanvases(characters, canvasIds)`：`characters` は `[{id, name, document}]`。`document.parts` のどれかの `canvasId` が `canvasIds` にあるキャラクターの名前を、`compareNodeNames` の順で返す（全プロジェクトのキャラクターを見る）。
*   `buildCanvasUsageNote(names)`：0件→`''`。ほか→`キャラクター「a」「b」で使っています。`。4つ以上は3つまで名前を出して `キャラクター「a」「b」「c」ほか n件で使っています。`（`n` は残りの数。3つまでの上限は定数 `USAGE_NOTE_NAME_LIMIT = 3`）。
*   `syncPartCanvasNames(parts, canvases)`：`canvases`（`canvasLibrary.getState().canvases`。`[{id, name, …}]`）にある `canvasId` のパーツの `canvasName` を今の名前に合わせる。1つも変わらなければ**同じ配列**を返し、変わったら新しい配列（変わったパーツは新しいオブジェクト。ほかは同じオブジェクト）を返す。一覧に無い `canvasId` は控えのまま（元が無いときに出すため）。引数を書き換えない。

### 要件3・7: 中身の変更と履歴（設計F。`js/edit/CharacterPartEditor.js` 新規・`js/edit/CharacterLibrary.js` 更新・`HistoryManager` の2つめのインスタンス）
*   **`CharacterLibrary` に足す口**（記録の持ち主のまま。中身を解釈しない）：
    *   `listDocuments()`：消している途中でない記録全部（全プロジェクト）の `[{id, name, document}]`。読み込み中は空。`document` はメモリの物（読み取り用。書き換えない）。
    *   `reviseDocuments(revise)`：読み込み中・消去中は何もせず `false`。消している途中でない記録ごとに `next = revise(record.document)`。`next === record.document` なら何もしない。違えばメモリの `document` を替え、`#canWrite()` なら `#dirtyIds` に入れる。1つでも入れたら `#scheduleSave()` を1回。通知しない（呼ぶ側が自分の通知で描き直す）。`revise` の例外はその記録だけ捕まえて `console.warn`。戻り値は「開いているキャラクターの中身を替えたか」。
*   **`CharacterPartEditor`**（開いているキャラクターのパーツの照会と変更の手順。DOM・`core/`・`io/` を import しない。import は `CharacterCanvasRules` だけ）：
    *   `constructor({ characterLibrary, historyManager, createPart, readCanvasState })`：`createPart` は `CharacterSerializer.createPart`、`readCanvasState()` は `canvasLibrary.getState()`。
    *   `getParts()`：開いているキャラクターの `parts`（無ければ空の配列。読み取り用）。
    *   `canPlace()`：`characterLibrary.getState()` の `loading`・`busy` が偽で `openCharacterId` があればその識別子、ほかは `null`（案内が出ているときは引けない）。
    *   `createPlacementParts(canvases, point)`：`canvases`（置く順）ごとに `createPart({ id: 新しい識別子, canvasId, canvasName: name, x: point.x, y: point.y })` の並びを返す（保存しない。引いている間の薄い絵にも同じ値を使う）。識別子は今の `parts` と、この並びの中で重ならないものにする。
    *   `placeParts(characterId, parts)`：`canPlace() !== characterId`・空・今の `parts` と識別子が重なる → `false`。ほかは `historyManager.beginEdit()` → `updateOpenDocument({ ...doc, parts: [...doc.parts, ...parts] })`（今あるパーツの一番手前） → `historyManager.commitEdit()` → 通知 → `true`（フォルダの分も含めて1件の取り消し）。
    *   `undo()`・`redo()`：`historyManager.undo()`／`redo()` を呼び、常に `true`（ブラウザ標準の `Ctrl`＋`Z` などを起こさない。ドラッグ中のキーは `KeyboardShortcuts`・メニューが止める）。
    *   `capture()`：`{ document: 開いている中身の structuredClone（無ければ null）, selectedIds: [] }`（`HistoryManager` が凍結するので、メモリの中身そのものを渡さない）。`restore(snapshot)`：開いているキャラクターが無い・`document` が `null` → `false`。ほかは複製し、`syncPartCanvasNames` で名前の控えを今に合わせて `updateOpenDocument` → 通知 → `true`。
    *   `handleLibraryChange()`（`characterLibrary.onChange` のたびに `main.js` が呼ぶ）：開いているキャラクターの識別子が前と違えば `historyManager.clear()` して通知（キャラクターを切り替えると履歴は空。モードの切り替えでは残る）。続けて `syncCanvasNames()`。
    *   `syncCanvasNames()`（`canvasLibrary.onChange` のたびにも呼ぶ）：`readCanvasState()` が読み込み中なら何もしない。ほかは `characterLibrary.reviseDocuments((doc) => 名前を合わせた中身（変わらなければ同じ doc）)`。開いている中身が替わったら通知（履歴には積まない）。
    *   `onChange(listener)`：開いているキャラクターの中身が替わった・履歴が空になったときの通知（`CharacterLibrary.updateOpenDocument` は通知しないため、描き直しのきっかけをここに置く）。
*   **履歴**：`main.js` が `new HistoryManager({ capture: () => characterPartEditor.capture(), restore: (s) => characterPartEditor.restore(s) })` を作って注入する（ベクターエディタの `historyManager` とは別のインスタンス。積み方は `beginEdit`・`commitEdit` のまま）。`HistoryManager` のコードは変えず、JSDoc（`Snapshot.document` の意味・`clear()` の呼び出し元）だけ直す。
*   **中身の形の扱い**：パーツの値のキーと既定の値は `createPart`（`CharacterSerializer`）だけが作り、`CharacterPartEditor` は並びの付け足し（`{...doc, parts}`）だけを行う。

### 要件2・3: キャンバスのパネルと引いて置く（設計G）
*   **パネル（`index.html`）**：キャラクターエディタの右の列 `#character-side-panel-column` の「キャラクター」のパネルの下に、境目 `div.side-panel-splitter` と `section#character-canvas-panel.side-panel`（見出し「キャンバス」・中身に `#character-canvas-list.canvas-list.character-canvas-list.side-panel-scroll` と知らせ `p#character-canvas-notice.canvas-notice`）を足す。一番下のパネルが余りを使うよう、`.side-panel:last-child .character-list` の上書きを `.side-panel:last-child :is(.character-list, .character-canvas-list)` にし、その直前のコメントを直す。列の直前のコメント（「パネルは今は1枚」）も2枚に直す。
*   **一覧の中身**：開いているプロジェクトのフォルダとキャンバス＝`canvasLibrary.getState().rows`（入れ子・名前順）。**開閉の状態はベクターエディタの一覧と共通**（三角・フォルダの名前で `canvasLibrary.toggleNodeCollapsed(id)`）。理由：新しい状態を持たずに済み、同じ木の同じ開閉が保存される（どちらの一覧で開いても同じ）。名前の変更・削除・書き出し・新規作成・フォルダの移動のボタン・操作は置かない。
*   **`js/palette/CharacterCanvasPalette.js`（新規。自己完結UI部品。import なし）**：`constructor(rootElement, { onToggle, onRowPress, consumeSuppressedClick })`（関数でなければ `Error`。要素が欠ければ `console.warn` して配線しない）、`render({ loading, rows, notice })`、`setDraggedRow(id|null)`。行の見た目は `CanvasPalette` と同じクラス（`.canvas-row`・`--canvas-row-depth`・`.canvas-row-toggle`（`▸`/`▾`・`.is-empty`・`.is-collapsed`）・`.item-row-folder-icon`・`button.tool-btn.canvas-row-open`）で、フォルダ＝［三角］［絵］［名前］、キャンバス＝［名前］（📤・🗑は無い）。フォルダの三角と名前は `data-action="toggle"`、キャンバスの名前は `data-action` を持たない（押しても何も起きない）。一覧の `mousedown`（左ボタン・行の上）で `onRowPress(id, event)`（`preventDefault()` しない）、`click` は最初に `consumeSuppressedClick()` を聞き、真なら何もしない。読み込み中は「読み込み中…」（`.canvas-list-loading`）。知らせ `notice`（`{kind: 'canvasOpenFailed', name}`）は `キャンバス「name」を開けませんでした。` を `#character-canvas-notice` に出し、`null` なら隠す。名前は `textContent` だけで書く。
*   **`js/edit/CharacterCanvasLink.js`（新規。「設計H」と共通のクラス）**：キャラクターエディタとキャンバスの一覧をつなぐ照会と手順（置くキャンバスの並び・削除の確認に足す文・パーツのキャンバスを開く手順とその知らせ）。import は `CharacterCanvasRules` だけ。
    *   `constructor({ canvasLibrary, characterLibrary, switchToVector })`。
    *   `getPaletteState()` → `{ loading, rows, notice }`（`canvasLibrary.getState()` の `loading`・`rows` と自分の知らせ）。
    *   `listPlacementCanvases(nodeId)` → `listPlacementCanvases(全部の行, nodeId)`（全部の行は `getState().project` が無ければ空、ほかは `describeContainer(project.id)?.rows ?? []`）。
    *   `describeCanvasUsage(nodeId)`・`openFromPart(hit)`・`onChange(listener)`：「設計H」「設計I」。
*   **`js/wiring/CharacterPartDrag.js`（新規）**：一覧の行を画面へ引いて置く進行。`DragTracker`（クライアント座標・しきい値 `ROW_DRAG_THRESHOLD_PX`・`suppressClick: 'whenMoved'`）を1つ生成して持つ。判定・計算は規則（`resolvePartDropPoint`・`toCanvasScreenPoint`）と注入された照会へ渡すだけ。
    *   `constructor({ palette, canvas, viewTransform, unitSnapSettings, link, editor, view, isOtherDragging, readCtrlModifier })`。ドラッグ中は `window` の capture の `mousedown` を `preventDefault()`・`stopPropagation()` で止める（`CanvasListRowDrag` と同じ。ほかのドラッグを始めさせない）。
    *   公開：`press(nodeId, event)`・`cancel()`（取りやめる物があれば真。`suppressClick: true` で中断）・`isActive()`・`consumeSuppressedClick()`。
    *   画面の上か：`document.elementFromPoint(clientX, clientY) === canvas`。落とす位置：`toCanvasScreenPoint(canvas, event)` → `viewTransform.screenToWorld` → `resolvePartDropPoint({ world, viewScale: viewTransform.getScale(), activeStep: unitSnapSettings.getActiveStep(), ctrl: readCtrlModifier(event) })`。
*   **`CharacterViewWiring` の薄い絵**：`setPlacementPreview(parts|null)` を足し、控えて描き直す（`drawContent` の中で、パーツの後に `drawPlacementPreview`）。
*   **パーツの型の書き方（`wiring/`）**：`CharacterPartDrag`（置くパーツの並び・`view.setPlacementPreview` へ渡す値）と `CharacterViewWiring.setPlacementPreview(parts)`、タスク9で足す `CharacterViewWiring` の依存（`partEditor.getParts()` の戻り値）は、`io/CharacterSerializer` の `CharacterPart` を型参照しない（「設計の前提」）。読む項目だけを `Array<{canvasId: string, visible: boolean, x: number, y: number, …}>` のように書き（中を読まずに渡すだけの所は `Array<Object>`）、「形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない」と添える。typedef を `wiring/` に写さない。

**引いて置く操作の流れの表**（`CharacterPartDrag`）

| 場面 | 起きること |
|---|---|
| 一覧の行の押下（`mousedown`） | `clearSuppressedClick()` の後、始めてよいか：左ボタン・修飾キーなし・ほかのドラッグ中でない（`isOtherDragging()`＝画面の移動・列の境目）・`editor.canPlace()` が `null` でない（キャラクターを開いている・読み込み中/処理中でない）・`link.listPlacementCanvases(nodeId)` が1つ以上（キャンバスが無いフォルダは引けない）。満たせば置くキャンバスの並びと `characterId` を控えて `DragTracker.begin`。満たさなければ何もしない（`click` は今どおり届き、フォルダなら開閉する）。 |
| しきい値以内で離す | 何も置かない（始まっていない。`click` が届き、フォルダなら開閉）。 |
| しきい値を超えた | `palette.setDraggedRow(nodeId)`（行を薄く）。続けて「画面の上／外」の処理。 |
| 動かす・画面の上 | 落とす位置を求め、`view.setPlacementPreview(editor.createPlacementParts(並び, 位置))`（置かれる位置に絵が薄く出る）。`Ctrl` は動かしたときのイベントで読む。 |
| 動かす・画面の外（一覧のパネルの上・ツールバーなど） | `view.setPlacementPreview(null)`（薄い絵を出さない）。 |
| 離す・画面の上 | 後始末（行・薄い絵を戻す）の後、離したイベントで位置を求め直し、`editor.placeParts(characterId, editor.createPlacementParts(並び, 位置))`（1件の取り消し。押したときと開いているキャラクターが違えば置かない）。続く `click` は抑止。 |
| 離す・画面の外 | 後始末だけ（取りやめ。何も置かない）。続く `click` は抑止。 |
| 引いている途中の `Esc` | `characterShortcutActions.isCancelableDrag()` が真なので `cancel` が呼ばれ、`characterPartDrag.cancel()`（取りやめ。離したときの `click` は1回無視）。 |
| 中断（ウィンドウのフォーカスが外れる等） | `DragTracker` の `blur` の購読が `cancel()` → `onCancel` で後始末だけ（取りやめ）。 |
| 引いている間のほかの押下・キー・モードの切り替え | `mousedown` は capture で止める。キーは `isDragging()` が真で止まる（`Esc` だけ通る）。モードの切り替えは `isCharacterDragging` が真で受理しない。 |

### 要件5: パーツからベクターエディタへ（設計H）
*   **`CharacterInputTracker`**：注入の補助に `getParts`・`resolveArt`・`hitTolerancePx`・`onPartDoublePress` を足す。`#handleMouseDown` の「画面の移動でない左の押下」（選択のツール）で、`world = viewTransform.screenToWorld(screen)`、`hit = findPartAt({ parts: getParts(), resolveArt, point: world, viewScale: viewTransform.getScale(), tolerancePx: hitTolerancePx })`。押下の記録 `{ id: hit.partId, time: event.timeStamp, x: event.clientX, y: event.clientY }` を前の記録と `isDoublePress`（`DoublePressRules`）で比べ、真なら記録を捨てて `onPartDoublePress(hit)`、偽なら記録を控える（当たらなければ記録を捨てる）。ブラウザの `dblclick` は使わない（名前のダブルクリックと同じ規則・同じ間と距離）。`hitTolerancePx` は `main.js` が `inputTracker.hitTolerance`（ベクターエディタの選択のツールの許容誤差5px）を渡す（値を2か所に書かない）。`getParts` の戻り値の型は `io/CharacterSerializer` の `CharacterPart` を型参照せず（`CharacterInputTracker` は `core/`。「設計の前提」）、`findPartAt` が読む項目だけを書いて「形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない」と添える。
*   **`CharacterCanvasLink.openFromPart(hit)`**：`hit` が無い・`openable` が偽（元が無い）・開く途中 → 何もせず `false`。知らせを消す。`hit.canvasId` が開いているキャンバス → `switchToVector()` だけ（画面の位置・履歴はそのまま）。ほか → `await canvasLibrary.openCanvas(hit.canvasId)`（一覧で開いたときと同じ手順）。開けたら `switchToVector()`、開けなかったら知らせ `{kind: 'canvasOpenFailed', name: hit.canvasName}` を出して通知（キャラクターエディタのまま）。
*   **`EditorModeWiring.switchTo(mode)`**（公開メソッドを足す）：今のモードと同じ・知らないモード・`canSwitch()` が偽 → `false`。ほかはボタンと同じ順（残るフォーカスを外す → `leaveHandlers[今のモード]()` → `setMode(mode)`）で `true`。ボタンの `click` も、`blur()` の後これを呼ぶ形にする（手順を2か所に書かない）。`main.js` が `switchToVector: () => editorModeWiring.switchTo(EDITOR_MODE.VECTOR)` を注入する。

### 要件6: キャンバスを消すとき（設計I）
*   `CanvasPalette` に注入の照会 `describeCanvasUsage(id)`（`string`。使っていなければ `''`）を足す。`#requestDelete` で、キャンバスは「キャンバス「名前」を削除しますか？」の後、フォルダは「…を中身ごと削除しますか？」の後に、その文を入れてから「この操作は取り消せません。」（プロジェクトは今のまま）。文の組み立て・判定は `CanvasPalette` に書かない。
*   `main.js` は `describeCanvasUsage: (id) => characterCanvasLink.describeCanvasUsage(id)` を注入する。`CharacterCanvasLink.describeCanvasUsage(nodeId)` = `buildCanvasUsageNote(listCharacterNamesUsingCanvases(characterLibrary.listDocuments(), listNodeCanvases(全部の行, nodeId).map((c) => c.id)))`。
*   消した後：キャラクターエディタへ入ると控えが捨てられ、一覧に無いキャンバスは `MISSING_ART` → 「絵が無い」印（パーツは残る）。空・全部隠したキャンバスは `empty` の印。読み込めなかった記録は `missing`、読み込んでいる間は `loading` で印を出さない。

### 要件7: 取り消し・全体表示（設計J）
*   **キー**：`KeyboardShortcuts` の `SHORTCUT_BINDINGS` の取り消し（`Ctrl`＋`Z`）・やり直し（`Ctrl`＋`Y`／`Ctrl`＋`Shift`＋`Z`）の3つに `modes: BOTH_MODES` を足す。`main.js` の `characterShortcutActions` に `undo: () => characterPartEditor.undo()`・`redo: () => characterPartEditor.redo()` を足す（同じタスクで足さないと `KeyboardShortcuts` の生成が例外で止まる）。
*   **メニュー**：`CHARACTER_MENU_DEFINITIONS` を「ファイル・編集・表示」にし、編集は `pickMenu('edit', ['undo', 'redo'])`、表示の「表示のリセット」の後に `fitView` を足す。`resolveCharacterMenuItemStates` の引数に `history: { canUndo, canRedo }` を足し、`resolveMenuItemStates` へ `canUndo`・`canRedo` として渡す（取り消し・やり直しの押せる/押せないは共通の規則のまま）。`main.js` は `itemSource.resolveItemStates` に `characterHistoryManager.canUndo()`・`canRedo()` を渡し、`itemSource.onChange` に `characterHistoryManager.onChange(callback)` を足し、`commands` に `fitView: () => characterViewWiring.fitView()` を足す。
*   **全体表示**：`CharacterViewWiring.fitView()`：`bounds = computePartsBounds({ parts: editor.getParts(), resolveArt })` が `null`（パーツが無い）なら何もしない。ほかは `computeFitView(bounds, canvas.clientWidth, canvas.clientHeight, { minScale: ViewTransform.MIN_SCALE, maxScale: ViewTransform.MAX_SCALE })` を `setView`（余白などはベクターエディタと同じ `ViewFitRules`）。キャンバス要素の大きさを使う計算に `fitView` が加わる（責務の持ち主の行の更新予定）。ステータスバーのキャラクターの側に `button#character-view-fit`（`data-sprite-icon-from="view-fit"`・`title="全体を画面に収める"`・`⛶`）を「表示をリセット」の前に足し、`click` で `fitView()`。

### 要件8: 自動テスト（設計K）
| 確かめること | テストのファイル |
|---|---|
| パーツの値の読み書き（無いキー・壊れた値・知らないキー・同じ識別子・`createPart`） | `test/io/CharacterSerializer.parts.test.js`（新規）・`test/io/CharacterSerializer.test.js`（今の「中身を解釈しない」テストを直す） |
| 値から変換を求める関数・点の行き来・外枠・外枠の和・印の四角の範囲（`computePartMarkRect`） | `test/core/CharacterPartRules.test.js`（新規） |
| 落とす位置（丸め・原点に合わせる・`Ctrl`・スナップOFF） | `test/core/CharacterPartRules.test.js` |
| 点の当たり（手前・位置をずらしたパーツ・切り抜き・複合パス・隠したパーツ・印・読み込み中） | `test/core/CharacterPartRules.hit.test.js`（新規。実物の図形・`VectorModel` は使わず、規則の材料は `ClipGroupRules`・`CompoundPathRules` で作る） |
| 絵の控えの組み立て・状態（読み込み中→ready/empty/missing、開いているキャンバス、作り直し、古い結果を捨てる、1つだけ） | `test/core/CanvasArtRules.test.js`・`test/core/CanvasArtCache.test.js`（新規） |
| 描く手順（偽の `ctx` で `save` → `transform` → 描く単位 → `restore`、印、隠したパーツ、薄い絵） | `test/core/CharacterPartRenderer.test.js`（新規） |
| フォルダの中のキャンバスの並びと重なり順・使っているキャラクター・確認の文・名前の控えの合わせ方 | `test/edit/CharacterCanvasRules.test.js`（新規） |
| `listDocuments`・`reviseDocuments`（書き直しの予約） | `test/edit/CharacterLibrary.documents.test.js`（新規） |
| 置く・取り消し・やり直し・キャラクターを替えると履歴が空・自動保存の予約 | `test/edit/CharacterPartEditor.test.js`（新規。実物の `CharacterLibrary`（偽の保存先）・`HistoryManager`・`t.mock.timers`） |
| 置くキャンバスの照会・削除の文・開く手順と知らせ | `test/edit/CharacterCanvasLink.test.js`（新規） |
| 外枠の照会 `getShapesBounds` | `test/edit/ShapeExtentReader.test.js`（追記） |
| メニュー・キー | `test/core/CharacterMenuItemRules.test.js`・`test/core/MenuItemRules.test.js`・`test/core/KeyboardShortcuts.keydown.test.js` ほか（直す） |
| 削除の確認の文 | `test/palette/CanvasPalette.test.js`（追記・直す） |

### main.js に足す行と理由（大きいファイルに積み増さないため、生成・注入・つなぎだけ）
*   起動時の色の読み取り（2行）：`--color-part-missing-mark`・`--color-part-empty-mark`（配色の持ち主は `index.html`。ほかの色と同じ読み方）。
*   `// 8.2.` の中：`canvasArtCache` の生成と、`canvasLibrary.onChange` → `syncCanvases`・`editorModeState.onChange` → `handleModeChange(editorModeState.isCharacter())`・初めの `syncCanvases`（絵の控えの作り直しのきっかけ）。
*   `characterHistoryManager`・`characterPartEditor` の生成と、`characterLibrary.onChange` → `handleLibraryChange`・`canvasLibrary.onChange` → `syncCanvasNames`（履歴を空にする・名前の控え）。
*   `characterCanvasLink` の生成（`switchToVector` は後で宣言する `editorModeWiring` を遅れて参照）。`new EditorModeWiring(...)` を `const editorModeWiring` に受ける。
*   `CharacterViewWiring`・`CharacterInputTracker` へ渡す依存を足す（描く・当たりの材料）。
*   `characterCanvasPalette`・`characterPartDrag` の生成と描き直しの購読（`characterPalette` と同じ形）。
*   `characterShortcutActions`：`isDragging` に `characterPartDrag.isActive()`、`isCancelableDrag`・`cancel` を `characterPartDrag` へ、`undo`・`redo`。キャラクターのメニューの照会・購読・`commands.fitView`。
*   `CanvasPalette` の注入に `describeCanvasUsage`。
*   `js/edit/CanvasLibrary.js`・`js/core/InputTracker.js` には足さない。`js/palette/CanvasPalette.js` には照会1つの注入と、確認の文へ入れる数行だけ（「設計I」）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`（規則・レンダラー・表示専用の状態・入力・メニューとキーの表）、`./js/edit/`（キャラクターの中身の手順・つなぎの照会と手順・規則）、`./js/io/`（キャラクターの中身の形式）、`./js/palette/`（キャンバスのパネルのUI部品・削除の確認）、`./js/wiring/`（引いて置く進行・描画の配線・モードの切り替え）、`./index.html`、`./js/main.js`、`./test/`。
*   **新しい論理クラス・規則**: `CharacterPartRules`（パーツの変換・落とす位置・当たり・外枠）、`CanvasArtRules`（絵の控えの組み立て）、`CanvasArtCache`（絵の控え）、`CharacterPartRenderer`（パーツを描く）、`CharacterCanvasRules`（置くキャンバスの並び・使っているキャラクター・確認の文・名前の控え）、`CharacterPartEditor`（パーツの変更と履歴）、`CharacterCanvasLink`（一覧とのつなぎの照会・開く手順）、`CharacterCanvasPalette`（キャンバスのパネル）、`CharacterPartDrag`（引いて置く進行）。
*   **変える論理クラス**: `CharacterSerializer`・`CharacterLibrary`・`ShapeExtentReader`・`CanvasManager`・`HistoryManager`（JSDocのみ）・`DragTracker`（JSDocのみ）・`DoublePressRules`（JSDocのみ）・`OpacityLayerRenderer`（JSDocのみ）・`CanvasTreeRules`（JSDocのみ）・`CharacterInputTracker`・`CharacterViewWiring`・`CharacterMenuItemRules`・`KeyboardShortcuts`・`EditorModeWiring`・`CanvasPalette`。

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：`core/`＝横断的な処理・状態を持たない規則・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・DOMの購読を含む小さな部品／`edit/`＝io/・core/ を組み合わせた手順。DOM・図形種別を知らず、状態を持つ依存（`HistoryManager` など）は注入。`core/` から使うのは規則のファイルだけ／`io/`＝作業データ形式の変換・保存先／`palette/`＝自己完結するUI部品（DOM操作専任。何も import しない）／`wiring/`＝DOMの取得・購読・同期の配線。判定・計算は規則へ渡すだけ。
*   **import の向き**：表は「設計の前提」のとおり変えない。表で照らせない向き：`edit/ → core/` は規則だけ（`HistoryManager` は注入）。`wiring/` が `core/` の状態を持つ部品を生成して持つのは決まった物だけ（`CharacterPartDrag` の `DragTracker` が加わる）。`core/` 内は、レンダラー・状態を持つクラスが規則を import する向き・決まったレンダラーどうしの向き（`CharacterPartRenderer` → `DrawUnitRenderer`・`OpacityLayerRenderer` が加わる）。規則どうしは一方向。
*   **責務の持ち主（2章）から**：キャラクターの中身の形式とその版・記録の読み取り → `CharacterSerializer` だけ／履歴の積み方 → `HistoryManager` の `beginEdit`・`commitEdit` だけ／描く単位の作り方 → `CompoundPathRules.buildDrawUnits` だけ／切り抜いて描く描き方 → `DrawUnitRenderer.drawUnit` だけ／まとめて薄くする描き方 → `OpacityLayerRenderer.drawWithOpacity` だけ／効いている切り抜き → `ClipGroupRules` だけ／不透明度の効く値 → `ShapeOpacityRules` だけ／線を含む外枠の求め方 → `SpriteSerializer` の `#computeBounds` だけ（`ShapeExtentReader` 経由）／キャンバスの一覧の木の規則 → `CanvasTreeRules`、構成の状態 → `CanvasLibrary`／キャラクターの一覧・開いているキャラクター・保存の手順 → `CharacterLibrary` だけ／今のモード → `EditorModeState`、画面の出し分け → `EditorModeWiring`／再描画・UI同期のきっかけ（キャラクターエディタの側）→ `CharacterViewWiring`／キャンバス要素の大きさを使う計算 → `CharacterViewWiring` の `resetView`・`zoomStep`（ここへ `fitView` が加わる）／画面の配色 → `index.html` の配色の定義だけ／キャラクターエディタのメニューの項目 → `CharacterMenuItemRules` の `CHARACTER_MENU_DEFINITIONS`（直前に書き足す手順）／モードごとのキー → `KeyboardShortcuts` の `SHORTCUT_BINDINGS`（`modes`）／右のパネルの列のパネルの追加 → `index.html` の `<aside id="side-panel-column">` の直前のコメント。
*   **関係するファイルの先頭の責務定義（要約）**：`CharacterSerializer`＝キャラクターの記録と中身の形・識別子・版の定義と読み取り（何も import しない）／`CharacterLibrary`＝キャラクターの一覧と開いている中身の自動保存（中身を解釈しない）／`CharacterInputTracker`＝キャラクターエディタのキャンバスの入力（選択・変形は持たない）／`CharacterViewWiring`＝キャラクターエディタの描画と表示の同期・大きさを使う計算／`CharacterMenuItemRules`＝キャラクターエディタのメニューの定義と状態の規則／`DrawUnitRenderer`＝描く単位1つを描く（状態を持たない）／`OpacityLayerRenderer`＝まとめて薄く描く描き方の正本／`PointHitRules`＝点の当たり分類の規則／`HistoryManager`＝履歴の保持（取得・適用は注入）／`DragTracker`＝1回のドラッグのライフサイクル／`DoublePressRules`＝2回の押下がダブルクリックか／`ViewFitRules`＝範囲を収める倍率とオフセット／`UnitSnapRules`＝スナップの丸め／`CanvasPalette`＝キャンバスパレット（操作は注入）／`CanvasTreeRules`＝一覧の木の規則（何も import しない）／`ShapeExtentReader`＝図形の外枠の照会（`SpriteSerializer` に任せる）／`EditorModeWiring`＝モードの切り替えのボタンと画面への出し方。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章「表で照らせない、判断の要る向き」：
    *   `wiring/` が `core/` の状態を持つ部品を生成して持つ項：`ItemListRowDrag`・`CanvasListRowDrag`・`SidePanelWiring` に `CharacterPartDrag` を足し「4つだけ」にする。
    *   `core/` 内の import の向きの項：「`CharacterPartRenderer` が `DrawUnitRenderer`・`OpacityLayerRenderer` を import する向き」を足す（`CharacterInputTracker` が規則を import する向き・`CanvasArtCache` が規則を import する向きは「状態を持つクラスが状態を持たない規則の関数を import する向き」に含まれる）。
    *   `edit/` 内の import の項：「キャラクターの中身の手順 `CharacterPartEditor` と、一覧とのつなぎ `CharacterCanvasLink` が規則 `CharacterCanvasRules` を、`CharacterCanvasRules` が `CanvasTreeRules` を import する形」を足す。
    *   `import-rules` の表は変えない。
*   2章「責務の持ち主」：
    *   新しい行：パーツの値からパーツの変換を求める式と、その変換を点・外枠へ当てる計算 → `js/core/CharacterPartRules.js` の `computePartTransform` と同じファイルの内部の関数だけ（描く・当たり・外枠・印の位置はその結果を使う）。
    *   新しい行：キャンバスの絵の控え（パーツを描くためのキャンバスごとの描く単位と読み込みの状態。保存・履歴に入れない）→ `js/core/CanvasArtCache.js` だけ（組み立ては `js/core/CanvasArtRules.js` の `buildCanvasArt`）。
    *   「キャラクターの中身の形式とその版・記録の読み取り」の行に「パーツの値の形と既定の値（`createPart`）」を足す。
    *   「キャンバス要素の大きさを使う計算」の行の `CharacterViewWiring` に `fitView` を足す。
*   3章「ソースの引き方」の「複数のファイルに書き足す手順」：パーツの値のキーの追加 → `js/io/CharacterSerializer.js` の `CHARACTER_FORMAT_VERSION` の JSDoc、パーツの変換（角度・倍率・反転）の追加 → `js/core/CharacterPartRules.js` の `computePartTransform` の JSDoc、を足す。

## 3. タスクリスト
共通：どのタスクも、終わりに `node --test`（`fail 0`）と `node tools/check-rules.js`（終了コード0）を通し、画面が起動時にエラーにならない形で終える。作る・変える関数・クラス・typedef に JSDoc を書き（新しい `.js` の先頭行は「責務:」で始まる3行以内の責務定義）、REQ・RES・Phase の番号をソースに書かない。開発資料に影響が出るときは2章の「更新予定」へ追記する（資料本体は直さない）。終わったら4章の自分の欄を書き、3章の自分のタスクを [x] にする。

*   [x] タスク1: パーツの値の形・読み取り・作る関数（`CharacterSerializer`）
    *   **監査** : あり（保存の形の変更）
    *   **対象ファイル** :
        *   `./js/io/CharacterSerializer.js` : 更新
        *   `./test/io/CharacterSerializer.parts.test.js` : 新規
        *   `./test/io/CharacterSerializer.test.js` : 更新
    *   **作業内容** :
        *   2章「設計A」のとおり、typedef `CharacterPart` を足し、`CharacterDocument.parts` の型を `Array<CharacterPart>` にする。`readRecord` の中で、複製の後に内部の関数 `readPart`（export しない）で要素を読み、捨てる要素・既定の値・知らないキーを残す決まりにする。`readRecord` の JSDoc の「読み取りの決まり」にパーツの決まりを足す。
        *   `createPart({ id, canvasId, canvasName, x, y })` を export する（JSDoc に「パーツを作る所はここだけ。`edit/` は注入で受ける」）。
        *   `CHARACTER_FORMAT_VERSION` の JSDoc の「なお現時点の`parts`の要素は、中身を解釈せず並びのまま持つ」を、パーツの決まりに書き換える（版は1のまま）。
        *   テスト：無いキーの既定の値・壊れた値（`visible` が真偽値でない・`x` が `NaN`・`name` が空文字列）・捨てる要素（オブジェクトでない・`id`/`canvasId` が無い・同じ `id`）・知らないキーが残る・引数を書き換えない・`createPart` の形。今の `CharacterSerializer.test.js` の「`parts` の要素は中身を解釈せず並びのまま持つ」「構造を共有しない」のテストを、パーツの形の値で書き直す。

*   [x] タスク2: パーツの変換・落とす位置・当たり・外枠の規則（`CharacterPartRules`）と絵の控えの状態の値（`CanvasArtRules` の定数）
    *   **監査** : あり（新しい計算の規則）
    *   **対象ファイル** :
        *   `./js/core/CanvasArtRules.js` : 新規（このタスクでは `CANVAS_ART_STATUS`・typedef `CanvasArt`・`LOADING_ART`・`MISSING_ART` まで。`buildCanvasArt` はタスク3）
        *   `./js/core/CharacterPartRules.js` : 新規
        *   `./test/core/CharacterPartRules.test.js` : 新規
        *   `./test/core/CharacterPartRules.hit.test.js` : 新規
    *   **作業内容** :
        *   2章「設計B」のとおり、`PartTransform`・`computePartTransform`・`toPartWorldPoint`・`toPartLocalPoint`・`transformPartBounds`・`computePartMarkRect`・`resolvePartDropPoint`・`findPartAt`（typedef `PartHit`）・`computePartsBounds`・`PART_MARK_SIZE_PX`・`PART_ORIGIN_SNAP_PX` を書く。点へ当てる式・逆の変換は内部の関数だけに置き、JSDoc に「パーツの変換を点へ当てる所はここだけ。`ShapeGeometry.applyAffineTransformToPoint` は import の表で `core/` から使えないため」と書く。`computePartTransform` の JSDoc に、角度・倍率・反転を足す手順（この関数だけを変え、当たりの許容誤差の換算も変換の倍率を通す）を書く。
        *   `findPartAt` の `empty`・`missing` の当たりは `computePartMarkRect` の四角で判定し、ほかで印の四角の位置・大きさを求めない（`computePartMarkRect` の JSDoc に「印の四角の範囲を求める所はここだけ。描く側（`CharacterPartRenderer`）と当たり（`findPartAt`）が使う」と書く）。
        *   引数 `part`・`parts` の型は `io/CharacterSerializer` の `CharacterPart` を型参照せず、読む項目だけをその場で書いて「形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない」と添える（2章「設計の前提」「設計B」。typedef を写さない）。
        *   `CanvasArtRules.js` の先頭の責務定義は、組み立て（タスク3）も含めた形で書く。
        *   テスト（`CharacterPartRules.test.js`）：変換の値・点の行き来（往復で元へ戻る）・外枠の写し・外枠の和（`ready`・印・隠したパーツ・パーツ無しで `null`）・印の四角の範囲（`computePartMarkRect`。パーツの位置が中心・一辺が `PART_MARK_SIZE_PX / viewScale` で倍率を変えると大きさが変わる）・落とす位置（整数px・グリッドの丸め、原点から8px以内（倍率を変えて画面上の距離で判定）で(0, 0)、`Ctrl` で丸めない・合わせない、スナップOFF）。
        *   テスト（`CharacterPartRules.hit.test.js`）：手前のパーツが当たる・位置をずらしたパーツ（キャンバスの座標へ戻して当たる）・切り抜かれて見えない所は当たらず奥へ・複合パスの穴は当たらず奥へ・隠したパーツは当たらない・`empty`/`missing` の印（`openable`）・`loading` は当たらない・許容誤差が倍率で変わる。図形は `js/shapes/` の図形クラスを直接 import して作り、`resolveArt` は偽の関数で `CanvasArt` の形の値を返す（切り抜き・複合パスの材料は `listClipLayers`・`listCompoundPaths` で作る）。

*   [x] タスク3: 絵の控えの組み立てと控え（`CanvasArtRules.buildCanvasArt`・`CanvasArtCache`）と外枠の照会（`ShapeExtentReader.getShapesBounds`）
    *   **監査** : あり（新しい仕組み）
    *   **対象ファイル** :
        *   `./js/core/CanvasArtRules.js` : 更新
        *   `./js/core/CanvasArtCache.js` : 新規
        *   `./js/edit/ShapeExtentReader.js` : 更新
        *   `./test/core/CanvasArtRules.test.js` : 新規
        *   `./test/core/CanvasArtCache.test.js` : 新規
        *   `./test/edit/ShapeExtentReader.test.js` : 更新
    *   **作業内容** :
        *   2章「設計C」のとおり `buildCanvasArt(items, measureShapesBounds)` を書く。
        *   `CanvasArtCache` を書く（`constructor`・`syncCanvases`・`resolve`・`handleModeChange`・`onChange`）。`readCanvasDocument` の戻り値の型は `io/DocumentSerializer` の結果を型参照せず、読む項目（`ok`・`items`）だけを書いて「形の持ち主は `io/DocumentSerializer` の `deserialize` の結果。表の都合で型参照しない」と添える（2章「設計の前提」「設計C」。typedef を写さない）。クラスの JSDoc に、作り直すきっかけ・開いているキャンバスは `getOpenItems` を使う決まり（理由：`readCanvasDocument` の JSDoc）・世代で古い結果を捨てること・保存と履歴に入れないこと・1つのキャンバスにつき控えは1つを書く。
        *   `ShapeExtentReader.getShapesBounds(shapes)`（`SpriteSerializer.computeShapesBounds(shapes)`。線を含む。空なら `null`）を足し、先頭の責務定義とクラスの JSDoc に「渡された図形の外枠」を足す。
        *   テスト：`buildCanvasArt`（見えている図形だけ・隠しただけ→`empty`・切り抜き・複合パス・不透明度のフォルダの材料が `buildDrawUnits` と同じ・外枠は注入の結果）。`CanvasArtCache`（一覧が読み込み中→`loading` で控えない、一覧に無い→`missing`、開いているキャンバスは `readCanvasDocument` を呼ばず `getOpenItems` から、ほかは `loading` → 読めたら `ready`・`null`/`ok` が偽で `missing`・見える図形0個で `empty` と通知、同じ識別子を何回引いても読み出しは1回、`handleModeChange(true)` で読み直す・偽では何もしない、作り直しの前に始めた読み出しの結果を捨てる、一覧から消えたら `missing`）。`getShapesBounds` の値が `computeShapesBounds` と同じ。

*   [x] タスク4: パーツを描く（`CharacterPartRenderer`）と `CanvasManager.render` の描く物の口
    *   **監査** : あり（新しいレンダラーと描画層の口）
    *   **対象ファイル** :
        *   `./js/core/CharacterPartRenderer.js` : 新規
        *   `./js/core/CanvasManager.js` : 更新
        *   `./js/core/OpacityLayerRenderer.js` : 更新（JSDocの「使う所」に `CharacterPartRenderer` を足すだけ）
        *   `./test/core/CharacterPartRenderer.test.js` : 新規
    *   **作業内容** :
        *   2章「設計D」のとおり `drawCharacterParts`・`drawPlacementPreview`・`PLACEMENT_PREVIEW_OPACITY`・印の描き方を書く。JSDoc に、描く単位の描き方は `drawUnit` に任せること・変換は `computePartTransform` の結果だけを当てること・印の四角の範囲は `computePartMarkRect` の結果だけを使うこと（ここで位置・大きさを求め直さない）・描かない物を書く。`parts` の型は `io/CharacterSerializer` の `CharacterPart` を型参照せず、読む項目だけを書いて「形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない」と添える（2章「設計の前提」「設計D」。typedef を写さない）。
        *   `CanvasManager.render` に `state.drawContent` を足す（原点の後・描く単位の前に `save` → `drawContent(this.ctx)` → `restore`）。`render` の JSDoc の描画順と引数の説明に足す。
        *   テスト（記録する偽の `ctx`。図形は `draw(ctx)` で記録する偽の物、描く単位は `DRAW_UNIT_KIND.SHAPE` の単位）：`save` → `transform(1, 0, 0, 1, x, y)` → 描く単位の順に描く → `restore` の並び・終わりに `ctx` の変換が戻る（`save`/`restore` が対）・隠したパーツは描かない・`loading` は何も描かない・`missing` の破線の四角と名前の文字（倍率で大きさが変わる。四角は `computePartMarkRect` と同じ範囲）・`empty` の印（文字なし）・パーツの並びの順・薄い絵は `globalAlpha` の落とし方で描く（偽の `ctx` に `getTransform` を持たせない）。

*   [x] タスク5: 置くキャンバスの並び・使っているキャラクター・確認の文・名前の控えの規則（`CharacterCanvasRules`）
    *   **監査** : あり（新しい規則）
    *   **対象ファイル** :
        *   `./js/edit/CharacterCanvasRules.js` : 新規
        *   `./test/edit/CharacterCanvasRules.test.js` : 新規
    *   **作業内容** :
        *   2章「設計E」のとおり `listNodeCanvases`・`listPlacementCanvases`・`listCharacterNamesUsingCanvases`・`buildCanvasUsageNote`・`syncPartCanvasNames`・`USAGE_NOTE_NAME_LIMIT` を書く。JSDoc に、行は `describeContainer` の全部の行を渡すこと（理由：閉じたフォルダの中も・重なり順に並びが要る）と、置く順と重なり順の関係を書く。
        *   テスト：キャンバスの行・フォルダ（入れ子のフォルダの中も・閉じていても行にあれば）・キャンバスが無いフォルダは空・無い識別子は空・置く順が逆で一覧の上ほど手前・使っているキャラクターの名前の並び（名前順。数字は数として）と、使っていない・`parts` に同じキャンバスが何回あっても1回・確認の文（0件・1件・3件・4件で「ほか 1件」・5件）・名前の控え（変わらなければ同じ配列・変わったパーツだけ新しい・一覧に無いキャンバスは控えのまま・引数を書き換えない）。

*   [x] タスク6: キャラクターの中身を全部読む・直す口（`CharacterLibrary`）
    *   **監査** : あり（状態の持ち主の口）
    *   **対象ファイル** :
        *   `./js/edit/CharacterLibrary.js` : 更新
        *   `./test/edit/CharacterLibrary.documents.test.js` : 新規
    *   **作業内容** :
        *   2章「設計F」のとおり `listDocuments()`・`reviseDocuments(revise)` を足す。クラスの JSDoc の「■ 手順の順序」に `reviseDocuments` の手順（通知しない・予約は1回・消している途中を飛ばす・書けないときはメモリだけ）を足す。
        *   テスト（今の `CharacterLibrary*.test.js` の偽の保存先と同じ形を、テストファイルの中に書く）：`listDocuments` が全プロジェクト・消している途中を除く・読み込み中は空、`reviseDocuments` で変わった記録だけ `AUTOSAVE_DELAY_MS`（500ミリ秒）後に書かれる（`t.mock.timers`）・同じ物を返すと書かない・戻り値（開いている中身を替えたか）・通知しない・消去中・保存先が使えないときは書かない・`revise` の例外でほかの記録は続ける。

*   [x] タスク7: パーツの変更と履歴の手順（`CharacterPartEditor`）
    *   **監査** : あり（履歴・保存にかかわる新しい手順）
    *   **対象ファイル** :
        *   `./js/edit/CharacterPartEditor.js` : 新規
        *   `./js/core/HistoryManager.js` : 更新（JSDocのみ。`Snapshot.document`・`HistoryCallbacks.restore` の説明をキャラクターの中身にも当たる言い方にし、`clear()` の呼び出し元に `CharacterPartEditor` を足す）
        *   `./test/edit/CharacterPartEditor.test.js` : 新規
    *   **作業内容** :
        *   2章「設計F」のとおり `CharacterPartEditor` を書く（`getParts`・`canPlace`・`createPlacementParts`・`placeParts`・`undo`・`redo`・`capture`・`restore`・`handleLibraryChange`・`syncCanvasNames`・`onChange`）。パーツの識別子の採番（`part-<36進の時刻>-<乱数8文字>`）はこのクラスの中に閉じる。JSDoc に、履歴の積み方は `beginEdit`・`commitEdit` だけ・ベクターエディタの履歴とは別のインスタンスを注入で受けること・`capture` が複製を返す理由（凍結）を書く。
        *   テスト（実物の `CharacterLibrary`（テストの中の偽の保存先・`CharacterSerializer` の実物）・実物の `HistoryManager`）：置くと末尾（一番手前）に入り取り消し1件・フォルダの分（複数）も1件・同じキャンバスを何回でも置ける・取り消し・やり直しで中身が戻る/進む・置く・取り消しのたびに自動保存が予約される（500ミリ秒後に `putRecord`）・開いているキャラクターを替えると履歴が空・同じキャラクターのままの通知では空にしない・押したときと違うキャラクターには置かない・キャラクターが無いときは置けない（`canPlace` が `null`）・名前の控えが一覧の名前に合う（取り消しで戻した中身も合わせる）・`createPlacementParts` の識別子が重ならない。

*   [x] タスク8: 一覧とのつなぎの照会と開く手順（`CharacterCanvasLink`）
    *   **監査** : あり（ファイルをまたぐ手順）
    *   **対象ファイル** :
        *   `./js/edit/CharacterCanvasLink.js` : 新規
        *   `./js/edit/CanvasTreeRules.js` : 更新（JSDocのみ。先頭の3行目と `listSubtree` の JSDoc の「後のキャラクターエディタ…`listSubtree`を使う／使える」を、今の形「キャラクターエディタの置く並び・削除の確認は、重なり順のため `describeContainer` の行を `CharacterCanvasRules` で読む」へ直す）
        *   `./test/edit/CharacterCanvasLink.test.js` : 新規
    *   **作業内容** :
        *   2章「設計G」「設計H」「設計I」のとおり `getPaletteState`・`listPlacementCanvases`・`describeCanvasUsage`・`openFromPart`・`onChange` を書く。知らせは最後の1つだけを持ち、次に開くときに消す。
        *   テスト（偽の `canvasLibrary`・`characterLibrary`）：置く並び（キャンバス・フォルダ・プロジェクトが無いと空）・削除の文（使っていれば名前、使っていなければ `''`）・開く手順（開いているキャンバスなら `openCanvas` を呼ばず切り替えるだけ、ほかは `openCanvas` の後に切り替える、開けなければ切り替えず知らせと通知、`openable` が偽なら何もしない、開く途中の2回目は何もしない）。

*   [x] タスク9: パーツを画面に描く配線と全体表示のボタン
    *   **監査** : あり（ファイルをまたぐ配線）
    *   **対象ファイル** :
        *   `./js/wiring/CharacterViewWiring.js` : 更新
        *   `./js/main.js` : 更新
        *   `./index.html` : 更新（配色の定義に2色と、その直前のコメントに読む側・`--color-red` の行のコメント・ステータスバーのキャラクターの側に `#character-view-fit`）
        *   `./asset/sprite/ICONS.md` : 更新（15行目の、`data-sprite-icon-from` で同じ絵を使うキャラクターエディタのボタンの写しに `character-view-fit`（`view-fit` と同じ絵）を足すだけ）
    *   **作業内容** :
        *   `CharacterViewWiring` の依存に `partEditor`・`artCache`・`measureShapeBounds`・`measureGroupBounds`・`partMarkColors` を足し、`#renderCanvas` で `canvasManager.render([], { …, drawContent: (ctx) => drawCharacterParts(ctx, partEditor.getParts(), …) })` にする。`partEditor.onChange`・`artCache.onChange` と、キャラクターの一覧の変化で描き直す。`fitView()` を足し（2章「設計J」）、`#character-view-fit` の `click` で呼ぶ。クラスの JSDoc（公開するもの・大きさを使う計算は `resetView`・`zoomStep`・`fitView`）と先頭の責務定義（描くものにパーツ・全体表示）を直す。依存の `partEditor.getParts()` の戻り値などパーツの型は `io/CharacterSerializer` の `CharacterPart` を型参照せず、読む項目だけを書いて「形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない」と添える（2章「設計の前提」「設計G」）。
        *   `index.html`：`--color-part-missing-mark: var(--color-red)` を足すと、`--color-red` の行のコメント「下の2つの名前が指す赤」の数が合わなくなる。このコメントを今の形（`--color-part-missing-mark` も指す）に直す（新しい色を `--color-red` を指す行の並びの外に置くなら「下の2つ」の言い方もやめ、指す名前が分かる形にする）。
        *   `main.js`（2章「main.js に足す行と理由」のうち、色・`canvasArtCache`・`characterHistoryManager`・`characterPartEditor`・`characterCanvasLink`・`const editorModeWiring`・`CharacterViewWiring` への依存）を足す。`characterCanvasLink` はこのタスクで生成だけし（パネル・ダブルクリック・削除の確認はタスク11・13・14）、`switchToVector` は `editorModeWiring` を遅れて参照する。生成の順は、`characterViewWiring` の生成のときに描くので、`canvasArtCache`・`characterPartEditor` を先に作る。`// 8.2.` の先頭のコメントの持ち主と生成の順を直す。
        *   テストは置かない（`wiring/`・`main.js`。開発資料3章）。画面が開け、既存のキャラクターの見た目が変わらない（パーツ0個）ことを確かめる。

*   [x] タスク10: 引いて置く進行（`CharacterPartDrag`）と薄い絵の口（`CharacterViewWiring.setPlacementPreview`）
    *   **監査** : あり（ドラッグの進行・ファイルをまたぐ配線）
    *   **対象ファイル** :
        *   `./js/wiring/CharacterPartDrag.js` : 新規（このタスクでは生成も配線もしない）
        *   `./js/wiring/CharacterViewWiring.js` : 更新（`setPlacementPreview`）
        *   `./js/core/DragTracker.js` : 更新（JSDocの「使う側」に `wiring/CharacterPartDrag` を足すだけ）
    *   **作業内容** :
        *   2章「設計G」と「引いて置く操作の流れの表」のとおり、`CharacterPartDrag`（`constructor`・`press`・`cancel`・`isActive`・`consumeSuppressedClick`）を書く。クラスの JSDoc に流れの表の各場面を書く。注入の `palette` は `setDraggedRow(id|null)` を持つ物として受け（パネルの部品はタスク11で作る）。このタスクでは `main.js` で生成しない（仮の実装・仮の配線を置かない）。
        *   `CharacterViewWiring.setPlacementPreview(parts|null)` を足し（控えて描き直す。`drawContent` の中でパーツの後に `drawPlacementPreview`）、クラスの JSDoc の公開するものに足す。このタスクでは呼ぶ所が無い（`null` の間は今の描き方のまま）。
        *   `CharacterPartDrag` の置くパーツの並び・`setPlacementPreview(parts)` の型は `io/CharacterSerializer` の `CharacterPart` を型参照せず、読む項目だけを書いて「形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない」と添える（2章「設計の前提」「設計G」。typedef を写さない）。
        *   テストは置かない（`wiring/`）。`node --test`（`fail 0`）・`node tools/check-rules.js`（終了コード0）を通し、画面が開けて既存の見た目が変わらないことを確かめる。

*   [x] タスク11: 「キャンバス」のパネルと引いて置く配線
    *   **監査** : あり（新しいUI部品・ファイルをまたぐ配線）
    *   **対象ファイル** :
        *   `./index.html` : 更新（パネル・CSS・コメント。2章「設計G」）
        *   `./js/palette/CharacterCanvasPalette.js` : 新規
        *   `./js/main.js` : 更新
    *   **作業内容** :
        *   2章「設計G」のとおり、パネルの HTML・CSS・コメントと `CharacterCanvasPalette`（`constructor`・`render`・`setDraggedRow`）を書く。
        *   `main.js`：`characterSidePanelWiring` の後に `characterCanvasPalette`（`onToggle: (id) => canvasLibrary.toggleNodeCollapsed(id)`・`onRowPress: (id, event) => characterPartDrag.press(id, event)`・`consumeSuppressedClick`）と `characterPartDrag`（`isOtherDragging: () => characterInputTracker.isDragging() || characterSidePanelWiring.isDragging()`・`readCtrlModifier: hasCtrlModifier`）を作る。描き直しは `canvasLibrary.onChange`・`characterCanvasLink.onChange` で `characterCanvasPalette.render(characterCanvasLink.getPaletteState())` と `characterSidePanelWiring.relayout()`、起動時に1回 `render`。`characterShortcutActions` の `isDragging` に `characterPartDrag.isActive()`、`isCancelableDrag: () => characterPartDrag.isActive()`、`cancel: () => characterPartDrag.cancel()`。周りのコメント（「cancelとisCancelableDragは今は常に偽」）を直す。
        *   テストは置かない（`palette/` の DOM 部品・`main.js`）。`node --test`（`fail 0`）・`node tools/check-rules.js`（終了コード0）を通し、画面が開けることを確かめる。

*   [x] タスク12: 取り消し・やり直しのキーとメニュー、全体表示のメニュー
    *   **監査** : あり（キーとメニューの表の変更・ファイルをまたぐ）
    *   **対象ファイル** :
        *   `./js/core/KeyboardShortcuts.js` : 更新
        *   `./js/core/CharacterMenuItemRules.js` : 更新
        *   `./js/main.js` : 更新
        *   `./test/core/CharacterMenuItemRules.test.js` : 更新
        *   `./test/core/KeyboardShortcuts.keydown.test.js` : 更新
        *   `./test/core/MenuItemRules.test.js` ほか、キャラクターエディタのキーの一覧・注入の名前を確かめているテスト : 必要なら更新（`test/` を `EDITOR_MODE.CHARACTER` で探して確かめる）
    *   **作業内容** :
        *   2章「設計J」のとおり、取り消し・やり直しの3つのエントリに `modes: BOTH_MODES`、`ShortcutActions` の `undo`・`redo` の JSDoc にキャラクターエディタの側を足す。
        *   `CHARACTER_MENU_DEFINITIONS` を「ファイル・編集・表示」にし（編集：取り消し・やり直し。表示：表示のリセットの後に全体を画面に収める）、`resolveCharacterMenuItemStates` に `history` を足す。直前の JSDoc（並びの説明）と関数の JSDoc を直す。
        *   `main.js`：`characterShortcutActions` に `undo`・`redo`（同じタスクで足す）、キャラクターのメニューの `resolveItemStates` に `history`、`onChange` に `characterHistoryManager.onChange`、`commands` に `fitView`。
        *   テスト：メニューは3つで並びが「ファイル・編集・表示」、編集の項目と表示の全体を画面に収める、取り消し・やり直しの押せる/押せないが `history` に従う（ベクターエディタの状態に左右されない）、キャラクターエディタで `Ctrl`＋`Z`・`Ctrl`＋`Y`・`Ctrl`＋`Shift`＋`Z` が `undo`・`redo` を呼ぶ、キャラクターエディタの `KeyboardShortcuts` が `undo`・`redo` の注入を求める。

*   [x] タスク13: パーツのダブルクリックでベクターエディタへ
    *   **監査** : あり（入力の判定の経路・モードの切り替えの口）
    *   **対象ファイル** :
        *   `./js/core/CharacterInputTracker.js` : 更新
        *   `./js/wiring/EditorModeWiring.js` : 更新
        *   `./js/core/DoublePressRules.js` : 更新（JSDocの先頭2行目の「使い手」に `CharacterInputTracker`（パーツのダブルクリック）を足すだけ）
        *   `./js/main.js` : 更新
    *   **作業内容** :
        *   2章「設計H」のとおり、`CharacterInputTracker` に注入の補助と押下の記録を足し（先頭の責務定義・クラスの JSDoc・`#handleMouseDown` の JSDoc に「パーツのダブルクリックを注入へ渡す。選択・変形は持たない」）、`EditorModeWiring.switchTo(mode)` を足す（ボタンの `click` はこれを呼ぶ。クラスの JSDoc の「公開メソッドは無い」を直す）。注入の `getParts` の戻り値の型は `io/CharacterSerializer` の `CharacterPart` を型参照せず、読む項目だけを書いて「形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない」と添える（2章「設計の前提」「設計H」）。
        *   `main.js`：`CharacterInputTracker` の補助に `getParts: () => characterPartEditor.getParts()`・`resolveArt: (id) => canvasArtCache.resolve(id)`・`hitTolerancePx: inputTracker.hitTolerance`・`onPartDoublePress: (hit) => { void characterCanvasLink.openFromPart(hit); }`。
        *   テストは置かない（`CharacterInputTracker`・`wiring/`。当たりの規則はタスク2、開く手順はタスク8で確かめた）。画面が開けることを確かめる。

*   [x] タスク14: キャンバス・フォルダを消すときの確認の文
    *   **監査** : あり（ベクターエディタの確認の文の変更）
    *   **対象ファイル** :
        *   `./js/palette/CanvasPalette.js` : 更新
        *   `./js/main.js` : 更新
        *   `./test/palette/CanvasPalette.test.js` : 更新
    *   **作業内容** :
        *   2章「設計I」のとおり、`CanvasPaletteActions` に `describeCanvasUsage` を足し（必須の関数。`constructor` の検査と `Error` の文言・JSDoc）、`#requestDelete` のキャンバス・フォルダの文へ入れる。クラスの JSDoc の「削除」の項を直す。
        *   `main.js`：`describeCanvasUsage: (id) => characterCanvasLink.describeCanvasUsage(id)`（`characterCanvasLink` は後で宣言されるが、呼ばれるのは起動後の利用者の操作だけ、とコメントに書く）。
        *   テスト：`createActions` に `describeCanvasUsage` を足し、関数でないと `Error`、キャンバス・フォルダの確認の文に照会の文が入る（空なら今の文のまま）、照会に渡す識別子、プロジェクトの文は変わらない。

*   [x] タスク15: JSDocの記載漏れの確認と作業レポートの完成
    *   **監査** : なし（確認と記入）
    *   **対象ファイル** :
        *   本RES : 更新
    *   **作業内容** :
        *   タスク1〜14で作った・変えた `.js` の先頭の責務定義と JSDoc に漏れが無いこと、`node --test`（`fail 0`）・`node tools/check-rules.js`（終了コード0）を確かめる。
        *   4章の各タスクの欄がそろっていることを確かめ、5章の懸念事項を最新にする。2章の「開発資料の更新予定」に、各タスクで分かった追記があれば足す。

*   [x] タスク16: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新
    *   **作業内容** :
        *   2章の「開発資料の更新予定」と各タスクで追記した分を確かめ、資料冒頭の記載基準（層の地図・責務の持ち主・ソースの引き方だけ。今の形を書き、ファイルの責務・決まり・手順・Phaseの番号・経緯は書かない）に従って反映する。`import-rules` の表は変えない。
        *   反映の後に `node tools/check-rules.js`（終了コード0）と `node --test`（`fail 0`）を確かめる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: パーツの値の形・読み取り・作る関数（`CharacterSerializer`）
*   **作業内容** :
    *   `js/io/CharacterSerializer.js`：typedef `CharacterPart` を足し、`CharacterDocument.parts` を `Array<CharacterPart>` にした。内部関数 `readFiniteNumber`・`readPart`・`readParts` を足し、`readRecord` で複製の後に `readParts` を通す（捨てる要素・同じ `id` の後の要素を捨てる・既定の値で補う・知らないキーを残す）。`createPart` を export。`CHARACTER_FORMAT_VERSION` の JSDoc の「中身を解釈せず」の文をパーツの決まりと足す手順に書き換え（版は1のまま）。`readRecord` の JSDoc にパーツの決まりを追記。
    *   `test/io/CharacterSerializer.parts.test.js` 新規（既定の値・壊れた値・捨てる要素・知らないキー・引数不変・`createPart`）。`test/io/CharacterSerializer.test.js` の2件をパーツの形の値で書き直した。
    *   `node --test` fail 0、`node tools/check-rules.js` 終了コード0。

### タスク2: パーツの変換・落とす位置・当たり・外枠の規則（`CharacterPartRules`）と絵の控えの状態の値（`CanvasArtRules` の定数）
*   **作業内容** :
    *   `js/core/CanvasArtRules.js` 新規：`CANVAS_ART_STATUS`（凍結）・typedef `CanvasArtBounds`・`CanvasArt`・凍結の `LOADING_ART`・`MISSING_ART`。先頭の責務定義は組み立て（タスク3の `buildCanvasArt`）も含めた形。`buildCanvasArt` はタスク3で足す。
    *   `js/core/CharacterPartRules.js` 新規：`PART_MARK_SIZE_PX`・`PART_ORIGIN_SNAP_PX`・typedef `PartTransform`・`PartHit`・`computePartTransform`・`toPartWorldPoint`・`toPartLocalPoint`・`transformPartBounds`・`computePartMarkRect`・`resolvePartDropPoint`・`findPartAt`・`computePartsBounds`。点へ当てる式・逆の変換は内部の関数 `applyPartTransform`・`invertPartTransform` だけ。パーツの型は `io/CharacterSerializer` を型参照せず、読む項目だけをその場で書いた。import は `PointHitRules`・`UnitSnapRules`・`CanvasArtRules` だけ。
    *   テスト：`test/core/CharacterPartRules.test.js`（状態の値・変換・往復・外枠・外枠の和・印の四角・落とす位置）・`test/core/CharacterPartRules.hit.test.js`（手前・ずらし・切り抜き・複合パスの穴・隠した・印・loading・倍率）新規。
    *   `node --test` fail 0（7226件）、`node tools/check-rules.js` 終了コード0。

### タスク3: 絵の控えの組み立てと控え（`CanvasArtRules.buildCanvasArt`・`CanvasArtCache`）と外枠の照会（`ShapeExtentReader.getShapesBounds`）
*   **作業内容** :
    *   `js/core/CanvasArtRules.js`：`buildCanvasArt(items, measureShapesBounds)` を追加（`ItemStateRules`・`CompoundPathRules`・`ShapeOpacityRules`・`ClipGroupRules` を import。0個は `empty`）。
    *   `js/core/CanvasArtCache.js` 新規：`constructor`・`syncCanvases`・`resolve`・`handleModeChange`・`onChange`。世代に加え、識別子ごとの読み出しの札（`#pending`）で、一覧から消えた・作り直し前の読み出しの結果を捨てる。一覧が読み込み中の間は控えを捨てない。外枠・読み出しの失敗（reject・例外）は `MISSING_ART`。
    *   `js/edit/ShapeExtentReader.js`：`getShapesBounds(shapes)` と先頭・クラスの JSDoc を追加。
    *   テスト：`test/core/CanvasArtRules.test.js`・`test/core/CanvasArtCache.test.js` 新規、`test/edit/ShapeExtentReader.test.js` 追記。
    *   `node --test` fail 0（7248件）、`node tools/check-rules.js` 終了コード0。

### タスク4: パーツを描く（`CharacterPartRenderer`）と `CanvasManager.render` の描く物の口
*   **作業内容** :
    *   `js/core/CharacterPartRenderer.js` 新規：`drawCharacterParts`・`drawPlacementPreview`・`PLACEMENT_PREVIEW_OPACITY`（50）・内部の印の描き方（`drawMissingMark`・`drawEmptyMark`）。import は `DrawUnitRenderer`・`OpacityLayerRenderer`・`CharacterPartRules`（`computePartTransform`・`computePartMarkRect`）・`CanvasArtRules`（`CANVAS_ART_STATUS`）だけ。パーツの型は `io/CharacterSerializer` を型参照せず読む項目だけを書いた。
    *   `js/core/CanvasManager.js`：`render` に `drawContent`（省略時・関数でなければ何もしない）を足し、軸線・原点マークの後・描く単位の前に `save` → `drawContent(this.ctx)` → `restore`。JSDoc の描画順・引数に追記。
    *   `js/core/OpacityLayerRenderer.js`：JSDoc の「使う所」に `CharacterPartRenderer` を足した。
    *   `test/core/CharacterPartRenderer.test.js` 新規（手順・save/restore の対・隠した・loading・並び・missing・empty・薄い絵）。
    *   `node --test` fail 0（7257件）、`node tools/check-rules.js` 終了コード0。

### タスク5: 置くキャンバスの並び・使っているキャラクター・確認の文・名前の控えの規則（`CharacterCanvasRules`）
*   **作業内容** :
    *   `js/edit/CharacterCanvasRules.js` 新規：`USAGE_NOTE_NAME_LIMIT`（3）・`listNodeCanvases`・`listPlacementCanvases`・`listCharacterNamesUsingCanvases`・`buildCanvasUsageNote`・`syncPartCanvasNames`。import は `CanvasTreeRules`（`NODE_KIND`・`compareNodeNames`）だけ。JSDoc に、行は全部の行を渡すこと（閉じたフォルダの中・重なり順に並びが要る）と置く順＝逆順の関係を書いた。パーツの型は `io/` を型参照せず読む項目だけを書いた。
    *   `test/edit/CharacterCanvasRules.test.js` 新規（入れ子・閉じたフォルダ・空のフォルダ・無い識別子・逆順・名前順で数字は数・重複1回・文の0/1/3/4/5件・名前の控えの同一配列・変わったパーツだけ新規・一覧に無い物は控えのまま・引数不変）。
    *   `node --test` fail 0（7266件）、`node tools/check-rules.js` 終了コード0。

### タスク6: キャラクターの中身を全部読む・直す口（`CharacterLibrary`）
*   **作業内容** :
    *   `js/edit/CharacterLibrary.js`：`listDocuments()`（消している途中でない記録全部の `[{id, name, document}]`。自分の読み込み中は空）・`reviseDocuments(revise)`（読み込み中・消去中は `false`。変わった記録だけメモリを替え、`#canWrite()` なら `#dirtyIds` に入れ、1つでも入れたら `#scheduleSave()` を1回。通知しない。`revise` の例外は記録ごとに `console.warn`。戻り値は開いているキャラクターの中身を替えたか）を追加。クラスの JSDoc「手順の順序」に手順を追記。
    *   `test/edit/CharacterLibrary.documents.test.js` 新規（全プロジェクト・消している途中を除く・読み込み中は空・変わった記録だけ500ミリ秒後に書く・同じ物なら書かない・通知しない・消去中・保存先が使えないとき・例外で続行）。
    *   `node --test` fail 0（7278件）、`node tools/check-rules.js` 終了コード0。

### タスク7: パーツの変更と履歴の手順（`CharacterPartEditor`）
*   **作業内容** :
    *   `js/edit/CharacterPartEditor.js` 新規：`getParts`・`canPlace`・`createPlacementParts`・`placeParts`・`undo`・`redo`・`capture`・`restore`・`handleLibraryChange`・`syncCanvasNames`・`onChange`。import は `CharacterCanvasRules`（`syncPartCanvasNames`）だけ。識別子の採番（`part-<36進の時刻>-<乱数8文字>`）は内部の `#issuePartId` に閉じる。JSDoc に、履歴の積み方は `beginEdit`・`commitEdit` だけ・別インスタンスを注入で受けること・`capture` が複製を返す理由（凍結）・パーツの型を `io/` から型参照しないことを書いた。
    *   `js/core/HistoryManager.js`（JSDocのみ）：`Snapshot.document`（`null` あり・キャラクターエディタでは中身の複製）・`HistoryCallbacks.restore` の説明・`clear()` の呼び出し元に `CharacterPartEditor` を足した。
    *   `test/edit/CharacterPartEditor.test.js` 新規（21件。実物の `CharacterLibrary`・`HistoryManager`・`CharacterSerializer`・偽の保存先・`t.mock.timers`）。
    *   `node --test` fail 0（7299件）、`node tools/check-rules.js` 終了コード0。

### タスク8: 一覧とのつなぎの照会と開く手順（`CharacterCanvasLink`）
*   **作業内容** :
    *   `js/edit/CharacterCanvasLink.js` 新規：`getPaletteState`・`listPlacementCanvases`・`describeCanvasUsage`・`openFromPart`・`onChange`。import は `CharacterCanvasRules` だけ。全部の行は `getState().project` が無ければ空、ほかは `describeContainer(project.id)?.rows ?? []`。知らせは最後の1つだけ（変わったときだけ通知。次に開くときに消す）。開く途中は内部の旗で2回目を無視。`openCanvas` の例外は `console.warn` して開けなかった扱い。パーツの型は `io/`・`core/` を型参照せず読む項目だけを書いた。
    *   `js/edit/CanvasTreeRules.js`（JSDocのみ）：先頭の3行目と `listSubtree` の JSDoc を「置く並び・削除の確認は `describeContainer` の行を `CharacterCanvasRules` で読む」形へ直した。
    *   `test/edit/CharacterCanvasLink.test.js` 新規（置く並び・削除の文・開く手順・知らせ・開く途中・例外）。
    *   `node --test` fail 0（7311件）、`node tools/check-rules.js` 終了コード0。

### タスク9: パーツを画面に描く配線と全体表示のボタン
*   **作業内容** :
    *   `js/wiring/CharacterViewWiring.js`：依存に `partEditor`・`artCache`・`measureShapeBounds`・`measureGroupBounds`・`partMarkColors` を追加。`#renderCanvas` が `canvasManager.render` の `drawContent` で `drawCharacterParts` を呼ぶ。`partEditor.onChange`・`artCache.onChange` で描き直す（キャラクターの一覧の変化・表示の変換は既存の購読）。`fitView()` を追加（`computePartsBounds` → `computeFitView` → `setView`。範囲が `null` なら何もしない）し、`#character-view-fit` の `click` に配線（無ければ `console.warn`）。クラスと先頭の JSDoc を直した（責務に「パーツ」「全体表示」、大きさを使う計算は `resetView`・`zoomStep`・`fitView`）。パーツの型は `CharacterPart` を型参照せず「形の持ち主は〜。表の都合で型参照しない」と添えた。
    *   `index.html`：配色の定義に `--color-part-missing-mark: var(--color-red)`・`--color-part-empty-mark: var(--color-text-muted)` を追加。`--color-red` の行のコメントを「下の3つの名前（…）が指す赤」に直し、読む側（`main.js` が起動時に1回読んで `CharacterViewWiring` へ渡す）を配色の定義の直前のコメントに足した。ステータスバーのキャラクターの側に `button#character-view-fit`（`data-sprite-icon-from="view-fit"`・`title="全体を画面に収める"`・`⛶`）を「表示をリセット」の前に追加。
    *   `asset/sprite/ICONS.md`：15行目に `character-view-fit`（`view-fit` と同じ絵）を足した。
    *   `js/main.js`：`CanvasArtCache`（`canvasLibrary.onChange` → `syncCanvases`・生成直後に1回・`editorModeState.onChange` → `handleModeChange`）・`characterHistoryManager`・`characterPartEditor`（`characterLibrary.onChange` → `handleLibraryChange`・`canvasLibrary.onChange` → `syncCanvasNames`）・`characterCanvasLink`（生成のみ。`switchToVector` は `editorModeWiring` を遅れて参照）・`partMarkColors`（`rootStyle` から読む）を足し、`CharacterViewWiring` へ渡した。`new EditorModeWiring(...)` を `const editorModeWiring` に受けた。`// 8.2.` の先頭のコメントに持ち主と生成の順を足した。
    *   テストは置かない。`node --test` fail 0（7311件）、`node tools/check-rules.js` 終了コード0。画面での目視（ブラウザ）は行っていない。

### タスク10: 引いて置く進行（`CharacterPartDrag`）と薄い絵の口（`CharacterViewWiring.setPlacementPreview`）
*   **作業内容** :
    *   `js/wiring/CharacterPartDrag.js` 新規：`constructor`（`window` の capture の `mousedown` 止め）・`press`・`cancel`・`isActive`・`consumeSuppressedClick`。`DragTracker` を1つ持ち（クライアント座標・`ROW_DRAG_THRESHOLD_PX`・`suppressClick: 'whenMoved'`）、落とす位置は `toCanvasScreenPoint` → `viewTransform.screenToWorld(x, y)` → `resolvePartDropPoint`。クラスの JSDoc に流れの表の各場面を書いた。パーツの並びは中を読まずに渡すだけで、`CharacterPart` を型参照しない旨を添えた。`main.js` では生成していない。
    *   `js/wiring/CharacterViewWiring.js`：`setPlacementPreview(parts|null)` を追加（控えて `#renderCanvas`）。`drawContent` の中でパーツの後に `drawPlacementPreview`（控えが `null` のときは呼ばない）。JSDoc の公開するものに追記。
    *   `js/core/DragTracker.js`（JSDocのみ）：使う側に `wiring/CharacterPartDrag` を足し「6つ」にした。
    *   テストは置かない。`node --test` fail 0（7311件）、`node tools/check-rules.js` 終了コード0。画面での目視は行っていない。

### タスク11: 「キャンバス」のパネルと引いて置く配線
*   **作業内容** :
    *   `index.html`：キャラクターエディタの列に境目と `section#character-canvas-panel`（見出し「キャンバス」・`#character-canvas-list.canvas-list.character-canvas-list.side-panel-scroll`・`p#character-canvas-notice.canvas-notice`）を追加。`.side-panel:last-child .character-list` の上書きを `:is(.character-list, .character-canvas-list)` にし直前のコメントを直した。列の直前のコメントを「2枚」の形に直し、各パネルの中身を書いた。行の見た目・`.dragging`（薄く）は既存のCSSを使い、新しいCSSの規則は足していない。
    *   `js/palette/CharacterCanvasPalette.js` 新規：`constructor`（関数でなければ `Error`、要素が欠ければ `console.warn`）・`render({loading, rows, notice})`・`setDraggedRow(id|null)`。フォルダ＝三角・絵・名前（三角と名前は `data-action="toggle"`）、キャンバス＝名前（`data-action` 無し）。一覧の `mousedown`（左ボタン）で `onRowPress(id, event)`（`preventDefault` しない）、`click` は最初に `consumeSuppressedClick()`。知らせ `canvasOpenFailed` を `textContent` で出す。`setDraggedRow` の行は作り直しの後も付け直す。
    *   `js/main.js`：`CharacterCanvasPalette`・`CharacterPartDrag` を import し、`characterPalette` の後に `characterCanvasPalette`・`characterPartDrag`（`isOtherDragging` は `characterInputTracker.isDragging() || characterSidePanelWiring.isDragging()`、`readCtrlModifier: hasCtrlModifier`）を生成。描き直し（`canvasLibrary.onChange`・`characterCanvasLink.onChange` → `render`＋`relayout`）と起動時の1回の `render`。`characterShortcutActions` の `isDragging` に `characterPartDrag.isActive()`、`isCancelableDrag`・`cancel` を `characterPartDrag` へ。周りのコメント（パネル1枚・`isDragging` の中身・`cancel` の説明）を直した。
    *   テストは置かない。`node --test` fail 0（7311件）、`node tools/check-rules.js` 終了コード0。画面での目視は行っていない。

### タスク12: 取り消し・やり直しのキーとメニュー、全体表示のメニュー
*   **作業内容** :
    *   `js/core/KeyboardShortcuts.js`：取り消し（`Ctrl`＋`Z`）・やり直し（`Ctrl`＋`Shift`＋`Z`・`Ctrl`＋`Y`）の3エントリに `modes: BOTH_MODES` を足し、`ShortcutActions` の `undo`・`redo` の JSDoc にキャラクターエディタの側（パーツの履歴・常に true）を足した。
    *   `js/core/CharacterMenuItemRules.js`：`CHARACTER_MENU_DEFINITIONS` を「ファイル・編集（取り消し・やり直し）・表示（表示のリセットの後に全体を画面に収める）」にし、`resolveCharacterMenuItemStates` に `history: {canUndo, canRedo}` を足して `resolveMenuItemStates` へ `canUndo`・`canRedo` で渡す（`history` が無ければ押せない。`hasDraftShape` は渡さない）。定義と関数の JSDoc を直した。
    *   `js/main.js`：`characterShortcutActions` に `undo`・`redo`、キャラクターのメニューの `resolveItemStates` に `history`、`onChange` に `characterHistoryManager.onChange`、`commands` に `fitView`。
    *   テスト：`CharacterMenuItemRules.test.js`（3メニュー・並び・項目数・`history` に従い `fileState` に左右されない・全体表示は常に押せる）、`KeyboardShortcuts.keydown.test.js`（キャラクターの表に `Ctrl`＋`Z`・`Ctrl`＋`Shift`＋`Z`・`Ctrl`＋`Y`、`undo`・`redo` の注入を求める。表が3行減るため「何も呼ばない」テストの件数の下限を30から27へ）、`MenuItemRules.test.js`（キャラクターのメニューのキーのある項目 6→8）。
    *   `node --test` fail 0（7313件）、`node tools/check-rules.js` 終了コード0。画面での目視は行っていない。

### タスク13: パーツのダブルクリックでベクターエディタへ
*   **作業内容** :
    *   `js/core/CharacterInputTracker.js`：注入の補助に `getParts`・`resolveArt`・`hitTolerancePx`・`onPartDoublePress` を追加。`#handleMouseDown` の「画面の移動でない左の押下」で内部の `#handlePartPress` が `findPartAt` → `isDoublePress`（`DoublePressRules`）で前の押下の記録と比べ、真なら記録を捨てて `onPartDoublePress(hit)`、偽なら記録を控える（当たらなければ捨てる）。先頭の責務定義・クラスの JSDoc・`#handleMouseDown` の JSDoc を直した。`resolveArt` が無いときは何もしない。パーツの型は `io/CharacterSerializer` を型参照せず読む項目だけを書いた。
    *   `js/wiring/EditorModeWiring.js`：公開メソッド `switchTo(mode)` を追加（今のモードと同じ・知らないモード・`canSwitch()` 偽→`false`。ほかは残るフォーカスを外す→`leaveHandlers[今のモード]()`→`setMode(mode)`→`true`）。ボタンの `click` は `blur()` の後 `switchTo(次のモード)` を呼ぶ形にした。クラスの JSDoc の「公開メソッドは無い」を直した。
    *   `js/core/DoublePressRules.js`（JSDocのみ）：使い手に `CharacterInputTracker` のパーツのダブルクリックを足した。
    *   `js/main.js`：`CharacterInputTracker` の補助に `getParts`・`resolveArt`・`hitTolerancePx: inputTracker.hitTolerance`・`onPartDoublePress`（`characterCanvasLink.openFromPart`）を足し、`characterCanvasLink` の直前のコメントを直した。
    *   テストは置かない。`node --test` fail 0（7313件）、`node tools/check-rules.js` 終了コード0。画面での目視（ブラウザ）は行っていない。

### タスク14: キャンバス・フォルダを消すときの確認の文
*   **作業内容** :
    *   `js/palette/CanvasPalette.js`：`CanvasPaletteActions` に必須の関数 `describeCanvasUsage(id)`（`string`。使っていなければ `''`）を足し（typedef・`constructor` の検査・`Error` の文言・JSDoc）、`#requestDelete` のキャンバス・フォルダの文に「…削除しますか？」の後・「この操作は取り消せません。」の前へ入れた（フォルダは既存の `characterNote` の位置を使い、プロジェクトは今のまま `countProjectCharacters` だけで `describeCanvasUsage` は呼ばない）。クラスの JSDoc の「削除」の項も直した。文の組み立て・判定は書いていない。
    *   `js/main.js`：`describeCanvasUsage: (id) => characterCanvasLink.describeCanvasUsage(id)`（遅れて参照する旨のコメント付き）。
    *   `test/palette/CanvasPalette.test.js`：`createActions` に `describeCanvasUsage`、関数でないと `Error` の一覧に追加、キャンバス・フォルダの確認の文に照会の文が入る（空なら今の文）・照会に渡す識別子・プロジェクトでは呼ばず文が変わらないテストを追加。
    *   `node --test` fail 0（7315件）、`node tools/check-rules.js` 終了コード0。画面での目視（ブラウザ）は行っていない。

### タスク15: JSDocの記載漏れの確認と作業レポートの完成
*   **作業内容** :
    *   計画立案の後（`67c72802`）からタスク14までに変えた・作った `.js`（25ファイル）の先頭の責務定義（3行以内）と、新規9ファイル（`CanvasArtCache`・`CanvasArtRules`・`CharacterPartRenderer`・`CharacterPartRules`・`CharacterCanvasLink`・`CharacterCanvasRules`・`CharacterPartEditor`・`CharacterCanvasPalette`・`CharacterPartDrag`）の関数・メソッドの JSDoc を見て、漏れは無かった（ソースの変更なし）。
    *   `node --test` fail 0（7315件）、`node tools/check-rules.js` 終了コード0（違反 0 件）。
    *   4章のタスク1〜14の欄がそろっていること、5章の懸念事項が最新であることを確かめた。2章の「開発資料の更新予定」に足す追記は無い（各タスクの欄にも追加の記載は無かった）。

### タスク16: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` に2章の「開発資料の更新予定」を反映した。1章：`edit/` 内の import の項に `CharacterPartEditor`・`CharacterCanvasLink` → `CharacterCanvasRules` → `CanvasTreeRules` の形、`wiring/` の `DragTracker` を持つ部品に `CharacterPartDrag`（4つ）、`core/` 内の向きに `CharacterPartRenderer` → `DrawUnitRenderer`・`OpacityLayerRenderer`。2章：「キャラクターの中身の形式」の行に `createPart` を足し、パーツの変換の行・絵の控えの行を新設、キャンバス要素の大きさを使う計算に `fitView`。3章：書き足す手順にパーツの値のキー・パーツの変換の追加の行き先。`import-rules` の表は変えていない。
    *   `node tools/check-rules.js` 終了コード0（違反 0 件）、`node --test` fail 0（7315件）。

### テストプレイ
*   2026-12-17、発注者がテストプレイを行い、OKの回答（テストプレイ後の修正なし）。

## 5. 懸念事項・要確認ポイント
*   **パーツの変換を点へ当てる式の置き場所（決定）**：`shapes/ShapeGeometry.js` の `applyAffineTransformToPoint` は「変換の式の唯一の箇所」だが、`core/` から使えるのは import の表で `RotationRules` だけ（型参照も `ScaleHandleRules`・`RotationRules` だけ）。表は最終タスクでしか変えられず、途中のタスクで `node tools/check-rules.js` が通らなくなるため、パーツの変換を点へ当てる式と逆の変換は `CharacterPartRules` の内部の関数に置いた（パーツの側ではここ1か所。`OpacityLayerRenderer` も `ctx.getTransform()` の行列を自分で点へ当てている前例がある）。前例に従い計画どおり進める。表へ行（`js/core/ -> js/shapes/  出元だけ: RotationRules CharacterPartRules  先だけ: ShapeGeometry` と型参照の行）を足して `applyAffineTransformToPoint` に使い替えるのは、別の割り込みの作業で行う。
*   **前の作業の前提**：メニューバーの一番左のボタンでの切り替え（`EditorModeWiring`）・今のモードの持ち主（`EditorModeState`）・キャラクターエディタの画面と表示・右の列の「キャラクター」のパネル・別のデータベースへの保存と500ミリ秒の自動保存・確定の手順は、ソースで確かめたとおりできている。`CharacterLibrary.updateOpenDocument` は通知しないので、描き直しのきっかけは `CharacterPartEditor.onChange` に置いた。
*   **関係する範囲の外で読んだもの（範囲と理由）**：`js/core/CharacterInputTracker.js`・`js/wiring/CharacterViewWiring.js`・`js/core/CharacterMenuItemRules.js`・`js/core/EditorModeRules.js`・`js/wiring/EditorModeWiring.js`・`js/edit/CharacterLibrary.js`・`js/io/CharacterSerializer.js`（前の作業のキャラクターエディタのファイル。範囲内）。範囲の外：`js/core/CanvasManager.js` の `render`（描画順と描画変換の残り方。パーツを差し込む口のため）、`js/shapes/ShapeGeometry.js` の `AffineTransform`・`applyAffineTransformToPoint` と `js/core/RotationRules.js` の先頭・export（変換の式の置き場所の確認）、`js/core/InputTracker.js` の `hitTolerance` と `#classifyPoint`（選択のツールの当たりの材料と許容誤差。「関係しない」の各ツールの中身は読んでいない）、`js/wiring/DisplayWiring.js`（全体表示の手本）、`js/core/VectorModel.js` の `getItems` の JSDoc（図形のインスタンスを共有すること）、`js/wiring/FileDropWiring.js`・`js/wiring/UnderlayWiring.js` の `isActive`（キャラクターエディタの間にキャンバスが変わらないことの確認）、`tools/check-rules.js` の先頭と例外のコメントの決まり、`index.html` の配色の定義・右の列・キャンバスの一覧の CSS、`asset/sprite/ICONS.md` の15行目、閉じた RES 数件（import の表を途中で変えない前例）。
*   **`CanvasTreeRules` の先頭のコメント**：「後のキャラクターエディタが…`listSubtree` を使う」とあるが、置く重なり順に一覧の行の並びが要るので、`describeContainer` の全部の行を使う形にした（`listSubtree` は並びを持たない）。コメントはタスク8で今の形に直した。
*   **`openFromPart` の戻り値（タスク8）**：切り替えたか（`switchToVector()` の結果）を返す。開いているキャンバスのときの `switchToVector` の戻りもそのまま返す。知らせは、前に知らせが無く成功した場合は通知しない（変わらないため）。
*   **開閉の状態**：キャラクターエディタの「キャンバス」のパネルの開閉は、ベクターエディタの一覧と共通（同じ `toggleNodeCollapsed`。保存される）にした。片方で開くともう片方も開く。
*   **名前の控えの書き直し**：キャンバスの名前を変えると、そのキャンバスを使う全キャラクター（全プロジェクト）の `canvasName` を書き直して保存する（最終更新日時も変わる）。履歴には積まない。取り消しで戻した中身も、そのときの名前に合わせ直す。
*   **`Ctrl` の読み取り**：引いている間の `Ctrl` は動かしたとき・離したときのマウスのイベントで読む。マウスを止めたまま `Ctrl` を押しても、次に動かすまで薄い絵は変わらない。
*   **開いた後に切り替えられないとき**：ダブルクリックで別のキャンバスを開けた後、何かの理由でモードの切り替えが受理されないと、キャンバスは開いたままキャラクターエディタに残る（受理しない条件は処理中・ドラッグ中で、開く処理の終わりには解けている見込み）。
*   **全体表示の範囲**：絵が読めたパーツは絵の外枠、印・読み込み中のパーツは原点の点を範囲に入れる（印の四角は画面上の大きさなので範囲に入れない）。
*   **目視で確かめてほしい所**：薄い絵の濃さ（50%）、「絵が無い」印（赤の破線の四角と名前）と空の印（灰色の点線の四角）の見分け、白・黒の背景での見え方、右の列の2枚のパネルの初めの高さ（「キャラクター」は5行、「キャンバス」が余り）、引いている間の一覧の行の薄さ。
*   **当たりの許容誤差**：ベクターエディタの選択のツールの `inputTracker.hitTolerance`（5px）を注入で使う。輪郭の線の近く・塗った内側の判定は `PointHitRules.classifyPointHit` に見えている図形全部（ロックされた図形を含む。パーツの絵として見えるため）を渡す。
*   **外枠の形（タスク2）**：絵の控えの `bounds` と `computePartsBounds`・`transformPartBounds` の外枠は、`SpriteSerializer` の `SpriteBounds` と同じ `{minX, minY, maxX, maxY}`（`CanvasArtRules` の typedef `CanvasArtBounds`。`io/` を型参照しないため写して書いた）。`computePartMarkRect` だけは計画どおり `{x, y, width, height}`。後のタスク（`computeFitView`・`CharacterPartRenderer`）はこの形を使うこと。
*   **印の描き方（タスク4）**：`drawCharacterParts`・`drawPlacementPreview` の `options` は `{resolveArt, viewScale, measureShapeBounds, measureGroupBounds, markColors: {missing, empty}}`（typedef `PartDrawOptions`）。名前の文字は四角の下端の下に `2 / viewScale` のすき間を空け、`textBaseline = 'top'`・中央寄せ・`11 / viewScale` px の `sans-serif`（すき間と書体は計画に無い目安の値。目視で確かめてほしい）。`CanvasManager.render` の `drawContent` は `typeof === 'function'` のときだけ呼ぶ。
*   **`CharacterLibrary` の新しい口（タスク6）**：「読み込み中」は自分の読み込み（`#isLoading`）だけで判定した（`CanvasLibrary` の読み込み中は見ない。記録はもう読めているため。名前の控えの合わせは `CharacterPartEditor.syncCanvasNames` が `readCanvasState()` の読み込み中を見て止める）。保存先が使えない（`#canWrite()` 偽）ときの `reviseDocuments` は、メモリの中身は替えるが書き直しの印・予約は付けない（戻り値は開いているキャラクターを替えたかのまま）。
*   **`CharacterPartEditor` の扱い（タスク7）**：`handleLibraryChange` は前の識別子の控えの初めが `null` なので、起動後の最初の通知（開いたキャラクターが決まるとき）で1回 `historyManager.clear()` と通知が走る（履歴は空のまま。害は無い）。`restore` は一覧が読み込み中のとき名前を合わせずに中身を替える。`main.js`（タスク9以降）では `HistoryManager` の `capture`・`restore` が `characterPartEditor` を遅れて参照する形になる（テストは `holder` で同じ形にした）。`characterLibrary.onChange` → `handleLibraryChange`・`canvasLibrary.onChange` → `syncCanvasNames` の購読も `main.js` 側で足すこと。
*   **タスク9の注意**：`EditorModeWiring.switchTo` はまだ無い（タスク13で足す）。`main.js` の `characterCanvasLink` の `switchToVector` は遅れて参照する形で書いたので、今は呼ばれるまで害は無いが、タスク13までは `openFromPart` を呼ぶ配線を足さないこと。`characterCanvasLink` はこのタスクでは生成だけで、どこからも使っていない。`CharacterViewWiring` の生成のときの描き（`#syncAll`）で `artCache.resolve` が呼ばれるが、一覧が読み込み中の間は `loading`（何も描かない）で、読み込み後に `canvasLibrary.onChange` → `syncCanvases` の通知と各 `resolve` の完了の通知で描き直す。パーツの描き直しは `artCache.onChange` ごとに全体を描く（通知が多い起動直後に重ければ後で見直す）。目視：パーツ0個で見た目が変わらないこと・全体表示のボタンの絵（`view-fit` と同じ）。
*   **引いて置く進行（タスク10）**：`ViewTransform.screenToWorld` は `(sx, sy)` の2引数（計画の文は点を渡す書き方だが、実物に合わせた）。`readCtrlModifier(event)` は真偽値を返す関数として受ける（`main.js` の注入はタスク11）。押下の始めてよい条件のうち「修飾キーなし」は `CharacterPartDrag` の中で `ctrlKey`・`metaKey`・`shiftKey`・`altKey` を直接見る（`CanvasListRowDrag` の `canStartNodeDrag` は `edit/CanvasTreeRules` の一覧の移動用で、ここでは使わない）。`#handleStart` で押した行の存在確認はしない（パネルの描き直しで行が消える場合は、離したときの `placeParts` の `canPlace` 照合に任せる）。目視：引いている間に画面の上・外を行き来したときの薄い絵の出入り、Esc の取りやめ。
*   **「キャンバス」のパネル（タスク11）**：`CharacterCanvasPalette` の行の型は `edit/CanvasTreeRules` の `CanvasTreeRow` を `palette/` が import しないため読む項目だけを書いた。`setDraggedRow` はその行だけに `.dragging` を付ける（フォルダの中の行は薄くしない。ベクターエディタの行のドラッグは中の行も薄くするので見た目が違う）。`onRowPress` は押した行がキャンバスの名前のボタンの上でも呼ぶ。`characterPartDrag` は `characterCanvasPalette` より後に宣言されるが、`onRowPress`・`consumeSuppressedClick` は遅れて参照する。`KeyboardShortcuts` の `isDragging` の JSDoc（`core/`）は変えていない（このタスクの対象外）。目視：右の列の2枚のパネルの高さの配分（「キャラクター」5行・「キャンバス」が余り）、行を押して動かしたときの行の薄さ、フォルダの三角・名前の開閉（動かさず離したとき）、キャンバスの名前を押しても何も起きないこと。
*   **絵の控えの扱い（タスク3）**：`CanvasArtCache.syncCanvases` は一覧が読み込み中の間は控えを捨てない（`canvases` が空のため。`resolve` は `loading` を返す）。`resolve` の未読の読み出しは識別子ごとの札で重複を防ぐ（同じ識別子は1回）。組み立てで例外が出たときは `console.warn` して `MISSING_ART` にする。開いているキャンバスの控えは `handleModeChange(true)` まで作り直さない（キャラクターエディタの間は絵が変わらない前提）。`main.js` の配線（タスク9）では `syncCanvases` を初めに1回呼ぶこと（呼ぶまで `loading`）。
*   **取り消し・やり直しのキーとメニュー（タスク12）**：キャラクターエディタの取り消し・やり直しは、ドラッグ中（`isDragging`）は `KeyboardShortcuts` が止める。`CharacterPartEditor.undo/redo` は履歴が空でも常に true。メニューの取り消し・やり直しの押せる/押せないは `characterHistoryManager.canUndo()/canRedo()` だけに従う。目視：`Ctrl`＋`Z`／`Ctrl`＋`Y`／`Ctrl`＋`Shift`＋`Z` とメニューの「編集」、「全体を画面に収める」（パーツ0個で何も起きないこと）。開発資料の更新予定への追加は無い。
*   **ダブルクリックの配線（タスク13）**：ダブルクリックの押下は2回目も `findPartAt` に当たる必要がある（押下の間に絵が変わると記録の `id` が違い偽）。`CharacterInputTracker` は選択のツールの左ボタンだけで判定し、キャンバス移動のツール・`Space` 押下中・中ボタン・右ボタンでは判定しない。`EditorModeWiring.switchTo` の `canSwitch()` が偽（処理中・ドラッグ中）のときは `false` を返し、`openFromPart` はその戻りをそのまま返す（タスク9の注意の「開いた後に切り替えられないとき」と同じ）。目視：パーツのダブルクリックでベクターエディタへ移ること・開いているキャンバスのときの切り替え・「絵が無い」印のダブルクリックで何も起きないこと・モード切り替えボタンが今までどおり動くこと。
*   **削除の確認の文（タスク14）**：確認の文は「…削除しますか？{使っているキャラクターの文}この操作は取り消せません。」の形（使っていなければ今の文のまま）。`describeCanvasUsage` はキャンバス・フォルダの🗑だけで呼び、プロジェクトの🗑は今までどおり `countProjectCharacters` の「キャラクター n件も消えます。」だけ。目視：キャラクターで使っているキャンバス・フォルダの🗑の確認の文、消した後にキャラクターエディタへ入ると「絵が無い」印が出ること。開発資料の更新予定への追加は無い。
*   **確認（タスク15）**：JSDoc の漏れは無し。画面（ブラウザ）での目視は全タスクを通して行っていないので、上の「目視で確かめてほしい所」と各タスクの目視の項目を発注者が確かめること。
*   **開発資料への反映（タスク16）**：2章の更新予定のとおり反映した。3章の「テストを置かないもの」の項は、新しい `wiring/`・`palette/` の部品を個別に挙げず（`wiring/` 一括で含まれる）変えていない。
*   **通しの監査の修正**：`main.js` の `characterCanvasLink` 上のコメントの括弧を今の形に直した。`CanvasArtCache.test.js`・`CharacterCanvasLink.test.js` の `console.warn` の抑止を `t.mock.method` の形に直した。
