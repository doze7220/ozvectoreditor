# RES: 作業計画・作業レポート (Phase 19-03) : パーツを選ぶ・動かす・組み立ての一覧
* 参照元REQ: `./_log/req/261217_1152_REQ_Phase19-03_Select_Move_Assemble.md`

## 1. 作業目的
キャラクターエディタに置いたパーツを、ベクターエディタの選択のツールと同じ選び方・スナップ・キーで選んで動かし、複製・削除・重なり順・表示・名前を決めて1体のキャラクターに組めるようにする。右の列の一番下に「パーツ」のパネル（組み立ての一覧）を足し、画面の選択と一覧の選択をいつも同じにする。どの変更も1回が取り消しの1件で、自動で保存される（選択だけの変化は取り消しにも保存にも入らない）。ステータスバーに選んでいるパーツ全体の `W:`・`H:` を出す。

## 2. アーキテクチャ設計

### 設計の前提A：ベクターエディタの選択のツールの操作の表（`InputTracker`・`PressActionRules`・`SelectionRules`・`ClipboardController` から）
「パーツ」の列：同じ＝ベクターエディタと同じ規則の関数を呼ぶ／違う＝REQ の要件で変える／無し＝パーツに当てはまらない。

| 操作 | ベクターエディタ（今のソース） | パーツ |
|---|---|---|
| 押す・選んでいる図形の本体 | `resolvePressAction` → `moveSelection`（本体ドラッグの待ち。閾値3pxまでは何もしない） | 同じ（`moveSelection`） |
| 押す・選んでいない図形の本体 | `resolvePressAction` → `null`（何も始めない。離した後の click で選ぶ。JSDoc「選択集合外の図形を押してそのままドラッグして動かすことはできず、先にクリックで選ぶ」） | **違う**：要件2「選んでいないパーツを引くと、それを選んで動く」。`Shift` なしなら押した時点でそれだけを選んで `moveSelection`。`Shift` ありは `null`（離した後の click で足す） |
| 押す・空いている所 | `marquee` | 同じ |
| 押す・外枠のハンドル／回転の範囲 | 拡大縮小・回転 | 無し（次の作業） |
| 引く（閾値超え） | 本体：`#resolveMoveDelta`（`constrainMoveDirection` → `roundMoveDeltaAtReferenceToUnit`。基準点は押下時の外枠の基準点）／範囲：選択矩形を出す | 同じ規則の関数。基準点は**押したパーツの位置**（元のキャンバスの原点を置いた座標。要件2） |
| 引く間の `Shift` | 横・縦・斜め45°（追従のたびのイベントで読む） | 同じ |
| 引く間の `Ctrl` | 丸めを止める（持ち替えに使った `Ctrl` を押し続けている間を除く＝`isSnapSuppressed`） | 丸めを止める（持ち替えが無いので `Ctrl` の有無そのもの。`resolveUnitSnapStep(step, ctrl)`） |
| `Alt`（押した時点） | 閾値を超えた時点で選択を同じ位置に複製し、複製だけを選んで動かす（`duplicateInPlaceWithinEdit`。移動とあわせて1件） | 同じ。入る所は Ctrl+D と同じ「元のパーツのすぐ手前」（要件3） |
| 離す・本体 | 1件として確定（動かなければ記録しない） | 同じ |
| 離す・範囲 | 輪郭が矩形に掛かった図形で置き換え（離した時点の `Shift` で足す。`resolveMarqueeSelection`） | 同じ（当たりはパーツの変換を通す） |
| click（閾値以内で離した） | `resolveUserClickSelection`（`Shift` なし：その1つ／空白で全解除。`Shift`：足す・外す、空白は何もしない） | 同じ |
| 中断（`blur`・ツールの切り替え・`abortOngoingOperation`） | 本体ドラッグは反映済みを残して1件で確定、範囲は矩形を捨てて選択を変えない | 同じ |
| `Esc` | 本体・範囲のドラッグ中は受けない（`isDragging`。`CANCELABLE_DRAG_STATES` に無い）。待機中は作成途中の破棄／選択の解除。一覧の行のドラッグ中は取りやめ | 同じ（作成途中は無いので選択の解除。行を引いて置く・一覧の行のドラッグ中は取りやめ） |
| 矢印キー | `NudgeEditor`：1px・`Shift` で10px。続けた分はまとめの鍵（対象を含む）で1件 | 同じ。対象は選んでいて表示しているパーツ |
| `Ctrl`（押下時） | 選択⇔頂点の選択の持ち替え（`ModeSwapRules`） | 無し（REQ） |
| `Ctrl`＋`A`・`Ctrl`＋`I` | 変えられる図形を全部／その中で反転（`invertSelection`）。選択のツール以外では先に選択へ | 同じ（表示しているパーツの中で。キャンバス移動のツールでは先に選択へ） |
| `Ctrl`＋`D` | 選んだまとまりを右下へ `PASTE_OFFSET_STEP`（20）ずらして、最後のまとまりのすぐ上へまとめて入れる | **違う**：要件3「元のパーツのすぐ手前に入る」（パーツごとに自分のすぐ手前）。ずらす量は同じ値を使う |
| `Delete`・`Backspace` | 選択の削除 | 同じ（隠したパーツも。元のキャンバスは消さない） |
| `Home`・`PageUp`・`PageDown`・`End` | `ShapeOrderRules.reorderSelected` | 同じ関数（隠したパーツも対象） |
| ホバー | 当たった本体の `drawHover` | 同じ（パーツの変換を通して描く。印は印の四角） |
| カーソルの形 | `resolveCursorScene`（選択のモードの場面） | 同じ規則へ、パーツの押下の結果を同じ形で渡す |
| 頂点・ハンドル・フォルダ・描き込む先 | 頂点の選択・ヒゲ・フォルダの行・描き込む先の印 | 無し |

図形の一覧（`ItemListWiring`）からの表：押す→`resolveRowPressAction`、`Ctrl`＋クリック→足す・外す、`Shift`＋クリック→`resolveListClickSelection` の続いた範囲、名前のダブルクリック→`canStartNameEdit`・`resolveNameEditKey`、行のドラッグ→`canStartRowDrag`・`ItemListRowDrag`・`ListDragRules`、目→`resolveStateIconAction`、選択が変わったら `resolveSelectionScrollTop`。パーツの一覧も同じ関数を呼ぶ（フォルダ・鍵・三角・描き込む先・サムネイルは無し。目の `Alt`（その行だけの表示）は今回やらないので `hasAlt: false` を渡して切り替えだけにする）。

### 設計の前提B：使い回す規則と、新しく作る部品
**そのまま使い回す（識別子の配列・値だけを扱うもの）**
*   `SelectionRules`：`resolveUserClickSelection`・`resolveMarqueeSelection`・`invertSelection`（引数は識別子の配列だけ。選び方の式を書き写さない）。
*   `ListSelectionRules.resolveListClickSelection`（行の識別子の並びだけ）。`resolveRowClickSelection` はフォルダの行が要るので使わない。
*   `MoveDirectionRules.constrainMoveDirection`・`UnitSnapRules.resolveUnitSnapStep`・`roundMoveDeltaAtReferenceToUnit`（向きの限定・丸めの式）。
*   `ListDragRules`（`resolveDropPlace`・`resolvePlaceMark`・`resolveDraggedUnitIds`・`resolveDraggedRowIds`・`isSameRows`・`resolveAutoScrollTop`）と進行の `wiring/ItemListRowDrag`：行が `id`・`kind`・`depth`・`ancestorIds`・`collapsed`・`isEmpty` を持てば、フォルダでない行は「上・下・一番下」になる。パーツの行はこの項目だけを持つ形で作る（`CharacterPartListRules.buildPartRows`）。
*   `ListScrollRules`（`hasSelectionChanged`・`resolveSelectionScrollTop`）、`ItemListRules`（`resolveRowPressAction`・`canStartRowDrag`・`shouldSelectPressedRow`・`resolveStateIconAction`・`canStartNameEdit`・`resolveNameEditKey`）。
*   `ShapeOrderRules.reorderSelected`・`canReorderSelected`（要素を不透明に扱う。パーツの並びをそのまま渡す）。
*   `ItemAttributeRules.normalizeItemName`（名前の整え方。前後の空白・100文字）。
*   `CursorSceneRules.resolveCursorScene`・`CursorShapeRules.resolveSceneCursor`（`moveSelection`・`bodyId`・`duplicates` の形で渡せば、選択のモードの場面になる）。
*   `CanvasManager.render` の `selectionRect`（範囲選択の矩形の描き方。描き方を書き写さない）。
*   `StatusReadoutRules.formatSizeReadout`、`CharacterPartRules.computePartsBounds`（線を含む外枠の和）。
*   `ClipboardController` の `PASTE_OFFSET_STEP`（ずらし量の唯一の定義。export して `main.js` が注入する）。

**使い回さない（理由）**
*   `PressActionRules.resolvePressAction`：選んでいない本体で `null` を返す（要件2と違う）・外枠のハンドルを扱う。→ 新しい `resolvePartPressAction`（結果の形は同じ `{type: 'moveSelection'}`・`{type: 'marquee'}`・`null` にして、カーソルの規則へそのまま渡せるようにする）。
*   `NudgeTargetRules`：対象が図形・頂点と操作モードで決まる。`edit/CharacterPartEditor` は import の表で `core/` を import できない（`edit/ -> core/` の「出元だけ」に無い）。→ 鍵は `edit/CharacterPartEditRules.buildPartNudgeGroupKey`（手本は `buildNudgeGroupKey`：対象を `JSON.stringify` する。対象＝パーツの識別子の並びを必ず含める）。
*   `ItemListPanel`：`#item-list`・サムネイル・鍵・フォルダの要素を前提にしている。→ 新しい `palette/CharacterPartListPanel`（CSS のクラスは図形の一覧と同じ `.item-list`・`.item-row`… を使い、見た目をそろえる）。
*   `ItemListWiring`：`VectorModel` の配線。→ 新しい `wiring/CharacterPartListWiring`。
*   `InputTracker`・`VectorModel`：パーツの処理を書き足さない（自己監査の観点）。

**import の表に収める（各タスクの終わりで `node tools/check-rules.js` が通るため、表は最後まで変えない）**
*   `edit/CharacterPartEditor` は `core/` を import しない。値の決まりは `edit/CharacterPartEditRules`（`edit/` 内。`ShapeOrderRules` を import）に置き、`core/` の関数・値（`normalizeItemName`・`PASTE_OFFSET_STEP`）は `main.js` が注入する（`createPart` と同じ形）。
*   `wiring/CharacterPartListWiring` は `wiring/ItemListRowDrag` を import しない（表の `wiring/ -> wiring/` は `ItemListWiring` だけ）。`main.js` が `createRowDrag: (deps) => new ItemListRowDrag(deps)` を注入する。
*   行のドラッグの落とし先から新しい並びを求める規則は `PLACE_KIND` を読むので `core/CharacterPartListRules`（`ItemPlaceRules` を import）に置き、`CharacterPartListWiring` が求めた識別子の並びを `CharacterPartEditor.setPartOrder` へ渡す（手順は並びの検証と1件の記録だけ）。

### 要件1・7: 当たり・範囲の当たり・外枠の角（設計1。`js/core/CharacterPartRules.js` 更新・`js/core/CanvasArtRules.js`・`js/core/CanvasArtCache.js` 更新）
*   絵の控え `CanvasArt` に `geometryBounds`（線を含まない外枠。キャンバスの座標。無ければ `null`）を足す。`buildCanvasArt(items, measureShapesBounds, measureShapesGeometryBounds)`（3つめは `shapeExtentReader.getShapesGeometryBounds`。`core/` は `io/` を import できないため注入）。`LOADING_ART`・`MISSING_ART`・`empty` の控えは `null`。`CanvasArtCache` の依存に `measureShapesGeometryBounds` を足す。
*   `findPartAt` に `isSelected`（省略時は何も選んでいない）を足す。判定は `PointHitRules.findBodyHit` と同じ2段：①選んでいて表示しているパーツを手前から、`ready` は `classifyPointHit(…, includeFill=false, includeHandles=false, …)`（輪郭だけ。切り抜き・複合パスの材料を渡す）、`empty`・`missing` は印の四角の内側、で当たる最初のもの。②今の判定（手前から輪郭または塗った内側／印の四角）。`PartHit` の形は変えない。
*   `findPartsInRect({ parts, resolveArt, rect, viewScale })`：`rect` は対角2点 `{x1, y1, x2, y2}`（正規化はこの関数だけで行う）。表示するパーツを並びの順に見て、`ready` は `art.shapes` のどれかを `shape.createTransformed(computePartTransform(part))`（キャラクターの座標へ写した写し）にして `intersectsRect(minX, minY, maxX, maxY)` が真なら当たり（輪郭だけ。塗った内側では当たらない。切り抜き・複合パスは見ず図形ごと＝`ClipGroupRules` の「範囲選択は図形全部の形のまま」と同じ）。`empty`・`missing` は `computePartMarkRect` の四角と矩形が重なれば当たり（縁を含む）。`loading` は当たらない。戻り値は識別子の配列（並びの順）。位置だけのずれを前提にせず変換を通す（次の作業の角度・倍率・反転でも同じ式のまま）。
*   `computePartFrameCorners(part, art, viewScale)`：選択の枠の4つの角（キャラクターの座標）。`ready` で `geometryBounds` があればその4隅（左上・右上・右下・左下）を変換で写した点、`empty`・`missing` は印の四角の4隅、それ以外は `null`。回したときも枠が形に沿うよう、縦横の外枠ではなく4つの角で返す。
*   `computePartTransform` の JSDoc の「結果を通す所」に、範囲の当たり・選択の枠を足す（変換を求める所は増やさない）。

### 要件1・2・5: 選択の表示の状態（設計2。`js/core/CharacterPartSelection.js` 新規）
*   状態のクラス：選んでいるパーツの識別子の並び・一覧の `Shift` の起点・ホバーのパーツ・範囲選択の矩形（`{x1, y1, x2, y2}`。`CanvasManager` の `selectionRect` と同じ形）を持ち、変わったときだけ `onChange` で通知する。保存・履歴の中身（キャラクターの中身）に入れない。履歴のスナップショットの `selectedIds` へ写す・戻すのは `CharacterPartEditor` の `capture`・`restore` だけ。
*   公開：`getSelectedIds()`（写し）・`isSelected(id)`・`setSelectedIds(ids)`（重なりを除き、変わったら通知。戻り値は変わったか）・`getAnchorId()`・`setAnchorId(id)`・`getHoveredId()`・`setHoveredId(id)`・`getMarqueeRect()`・`setMarqueeRect(rect)`・`reset()`（全部を空に）・`onChange(listener)`。何も import しない。`main.js` が1つ作り、入力・手順・描画・一覧の配線へ注入する（画面と一覧の選択はこの1つ）。

### 要件1・2: 押下と動かす量の規則（設計3。`js/core/CharacterPartSelectRules.js` 新規）
*   `resolvePartPressAction(hit, isSelected, additive)`：`hit` が `null` → `{type: 'marquee'}`／選んでいる → `{type: 'moveSelection', selects: false}`／選んでいない・`additive`（`Shift`）が偽 → `{type: 'moveSelection', selects: true}`（押した時点でそれだけを選ぶ）／選んでいない・`additive` が真 → `null`（離した後の click で足す）。設計の前提Aの表と、ベクターエディタとの違い（要件2）を JSDoc に書く。
*   `resolvePartMoveDelta({ delta, constrained, reference, step })`：押した位置からの移動量 → `constrained` なら `constrainMoveDirection` → `roundMoveDeltaAtReferenceToUnit(reference, d, constrained, step)`（押した位置からの移動量を加工する唯一の所。式は書き写さず呼ぶだけ）。`reference` は押したパーツの位置。まとめて動かすときもこの1つの移動量を全部に足すので、位置関係は変わらない。
*   `listCanvasSelectablePartIds(parts)`：画面で選べるパーツ（表示している物）の識別子（並びの順）。すべて選択・選択の反転が使う。
*   `pickSelectedParts(parts, isSelected)`：選んでいるパーツ（並びの順。隠した物も含む。描く側・外枠の和が表示しない物を飛ばす）。
*   import は `MoveDirectionRules`・`UnitSnapRules` だけ。

### 要件2・3・4: パーツの並び・値の変更の規則（設計4。`js/edit/CharacterPartEditRules.js` 新規）
*   状態を持たず DOM・`core/`・`io/` を知らない（import は `ShapeOrderRules` だけ）。引数を書き換えず、変わらないときは `null`（手順の「何もしない」はこの結果だけで決める）。
*   `listMovablePartIds(parts, selectedIds)`：動かす対象（選んでいて表示しているパーツ。並びの順）。画面で引く・矢印キーの両方がこれだけを使う（隠したパーツは動かない＝要件4）。
*   `applyPartOffsets(parts, origins, delta)`：`origins`（識別子 → 始めの `{x, y}`）にあるパーツを `{...part, x: origin.x + dx, y: origin.y + dy}` にした並び（ほかは同じ要素）。
*   `insertPartDuplicates(parts, ids, issueId, offset)`：`ids` のパーツごとに、写し（`structuredClone` した値に新しい `id`（`issueId()`）・`x + offset.dx`・`y + offset.dy`）を**元のすぐ手前**（並びで元の直後）へ入れた `{ parts, duplicateIds }`。名前（`null` は `null` のまま＝元のキャンバスの名前で出る）・表示・知らないキーは元の値のまま（次の作業で足す角度・倍率も写る）。
*   `removeParts(parts, ids)`・`reorderParts(parts, ids, operation)`（`reorderSelected` を呼ぶ）・`canReorderParts(parts, ids, operation)`（`canReorderSelected`）・`applyPartOrder(parts, orderedIds)`（同じ識別子の組の並べ替えだけ受ける。違う組・同じ並びは `null`）・`togglePartVisible(parts, id)`・`renamePart(parts, id, name)`（`name` は整えた後の文字列。空 → `null`（元のキャンバスの名前で出る形へ戻す）／今の名前と同じ → `null`／名前が `null` で `name` が今の `canvasName` と同じ → `null`（欄を開いてそのまま確定しても、元のキャンバスの名前に付いていく形のまま）。同じ名前のパーツがあってもよい）。
*   `buildPartNudgeGroupKey(partIds)`：`JSON.stringify({ type: 'parts', partIds })`。対象（パーツの識別子の並び）を必ず含め、対象が違えば鍵も違う（手本は `NudgeTargetRules.buildNudgeGroupKey`。使い回さない理由は設計の前提B）。
*   `io/CharacterSerializer` の `CharacterPart` の JSDoc「パーツを作る所は `createPart` だけ」と、`createPart` の JSDoc「パーツを作る所はここだけ」に「複製は元のパーツの写しに新しい `id`・位置を当てる（`insertPartDuplicates`）」を足す（形・版は変えない）。

### 要件3・4・5: 手順（設計5。`js/edit/CharacterPartEditor.js` 更新）
*   依存に `selection`（`CharacterPartSelection`）・`normalizeName`（`ItemAttributeRules.normalizeItemName`）・`duplicateOffset`（`PASTE_OFFSET_STEP`）を足す（`main.js` が注入）。先頭の責務定義の import の記述を「`CharacterCanvasRules`・`CharacterPartEditRules` だけ」にし、手順の列挙と、クラスの JSDoc の「■ パーツの値」の「並びの付け足しだけを行う」の文を、足す手順を含む今の形に直す（タスク6・7）。
*   どの変更も、受け付けない（`canPlace()` が `null`・動かしている途中）なら何もせず `false`。受け付けたら `beginEdit` → 中身の更新（`updateOpenDocument`）と選択の更新 → `commitEdit` → 通知。変わらないときは中身を書かず記録しない。
*   `capture()` の `selectedIds` を `selection.getSelectedIds()` にする。`restore()` は中身を戻した後、スナップショットの `selectedIds` のうち今あるパーツだけを選ぶ（ベクターエディタと同じく、その時点で選んでいたパーツが選ばれる）。
*   `placeParts`：置いたパーツを選ぶ（`beginEdit` と `commitEdit` の間で選ぶので、やり直しでも置いたパーツが選ばれる）。
*   `handleLibraryChange`：開いているキャラクターが替わったら、動かしている途中を捨て（書かない）、`selection.reset()` してから今のとおり履歴を空にする。
*   `duplicateSelected()`（選んでいる全部。隠したパーツも。写しを選ぶ）・`deleteSelected()`（選択を空に）・`reorderSelected(operation)`・`canReorderSelected(operation)`・`setPartOrder(orderedIds)`・`togglePartVisible(id)`・`renamePart(id, text)`（`normalizeName` で整えてから規則へ）・`describeEditState()`（`{ hasSelection, canReorder: { bringToFront, bringForward, sendBackward, sendToBack } }`。受け付けないときは全部偽。メニューの押せる/押せないの材料）。
*   動かす手順（タスク7）：`beginPartMove({ duplicate })`（`listMovablePartIds` が空なら `false`。`beginEdit`。`duplicate` なら写しを作って並びに入れ、写しを選び、写しを動かす対象にする。対象の始めの位置を控える）・`previewPartMove(delta)`（控えから引く間の並びを作り直して通知。**中身は書かない**＝保存も履歴も出ない）・`endPartMove()`（引く間の並びを中身へ書き、`commitEdit`。動かず複製もしなければ書かず記録もしない）・`isMoving()`。引いている間の `getParts()` は引く間の並びを返す（描く・当たり・一覧・全体表示が同じ物を見る）。始めた時点の before（中身と選択）は `beginEdit` で取れているので、取り消すと引く前の選択に戻る。
*   矢印キー（タスク7）：`nudgeSelected(delta)`：`listMovablePartIds` が空なら `false`。`beginEdit` → 動かした並び → `commitEdit(buildPartNudgeGroupKey(ids))`。

### 要件1・6: 選択の枠・ホバー・範囲の矩形・大きさの表示（設計6。`js/core/CharacterPartOverlayRenderer.js` 新規・`js/wiring/CharacterViewWiring.js` 更新）
*   レンダラー（状態を持たない）：`drawPartSelectionFrames(ctx, parts, options)`（表示するパーツごとに `computePartFrameCorners` の4点を閉じた線で、画面上1pxの太さ・枠の色で描く）・`drawPartHover(ctx, part, options)`（`ready` は `computePartTransform` の結果を `ctx.transform` で当て、`art.shapes` の `drawHover(ctx, viewScale)` を呼ぶ＝ベクターエディタのホバーと同じ見た目。`empty`・`missing` は印の四角をホバーの色・画面上一定の太さで縁取る。隠した・`loading` は描かない）。`save`/`restore` を対にする。import は `CharacterPartRules`・`CanvasArtRules` の値だけ。
*   色は `index.html` の配色の定義に `--color-part-selection-frame`（`var(--color-accent)`）・`--color-part-mark-hover`（`color-mix(in srgb, var(--color-accent) 40%, transparent)`）を足し、`main.js` が起動時に1回読んで渡す（今の印の色と同じ）。
*   `CharacterViewWiring`：依存に `selection`・`partOverlayColors` を足す。`#renderCanvas` の `drawContent` で、パーツ → 薄い絵 → ホバー（`selection.getHoveredId()` のパーツ）→ 選んでいるパーツの枠（`pickSelectedParts`）の順に描き、`canvasManager.render` に `selectionRect: selection.getMarqueeRect()` を渡す（矩形は最前面に `CanvasManager` が描く）。`selection.onChange` で描き直す。
*   ステータスバー：`index.html` のキャラクターの側に `#character-selection-size-readout` を足し（CSS の `min-width` はベクターエディタの `#selection-size-readout` と同じ規則に並べる）、`formatSizeReadout(computePartsBounds({ parts: pickSelectedParts(...), resolveArt }))` で同期する（線を含む外枠。隠したパーツは入らない。無ければ `W: —  H: —`）。きっかけは選択・パーツ・絵の控えの変化。
*   座標の表示の `isLeftDragging` を `inputTracker.isLeftDragging()` にする（引いている間の `Ctrl` で丸めを止める表示。`isReadoutSnapSuppressed` へ渡すだけ）。

### 要件1・2: キャンバスの入力（設計7。`js/core/CharacterInputTracker.js` 更新）
*   先頭の責務定義を「選ぶ・範囲選択・引いて動かす（`Alt` で複製）・ホバー・カーソルの形・画面の移動・ズーム」にし、「パーツの選択・変形は持たない（後の作業でここへ足す）」を「変形（回転・拡大縮小）は持たない」に直す。
*   依存（注入）に `selection`・`getUnitSnapStep`・`readCtrlModifier`・`beginPartMove`・`previewPartMove`・`endPartMove` を足す。`hasCtrlModifier` は `InputTracker`（状態を持つクラス）にあるので import せず注入で受ける。
*   左の押下（画面の移動でない・選択のツール）：①`findPartAt`（`isSelected` を渡す）で当てる。②今のダブルクリックの判定（真なら開いて終わる）。③`resolvePartPressAction`。`moveSelection` で `selects` なら `selection.setSelectedIds([hit.partId])`。`DragTracker` を閾値3px（`InputTracker` の `DRAG_START_THRESHOLD` と同じ値。定数を置き、JSDoc に同じ値であることを書く）・`suppressClick: 'whenMoved'` で始める。押した位置（キャラクターの座標）・押したパーツの位置（基準点）・押した時点の `Alt` を控える。`marquee` は押した位置を控える。`null` は何もしない。
*   閾値を超えた：ホバーを消す。動かす：`beginPartMove({ duplicate: 押した時点の Alt })`（偽なら以後の移動で何もしない）。範囲：矩形を出す。
*   追従：動かす：`resolvePartMoveDelta({ delta, constrained: event.shiftKey, reference, step: resolveUnitSnapStep(getUnitSnapStep(), readCtrlModifier(event)) })` を `previewPartMove` へ。範囲：`selection.setMarqueeRect({x1, y1, x2, y2})`。ドラッグ中のホイールのズームの後は、最後の追従のイベントで求め直す（ベクターエディタと同じ）。
*   離す：動かした範囲は `findPartsInRect` → 矩形を消す → `resolveMarqueeSelection(今の選択, 当たり, event.shiftKey)` を選択へ当てる。動かしたなら `endPartMove()`。閾値以内なら何もしない（続く click で決まる）。
*   中断（`blur`・`setMode`）：動かしているなら `endPartMove()`（反映済みを残して1件。ベクターエディタの本体のドラッグと同じ）、範囲は矩形を消すだけ。
*   `click`（`consumeSuppressedClick` で抑止の分を除く・選択のツール）：`findPartAt` の当たりで `resolveUserClickSelection(今の選択, 当たり, event.shiftKey)` を当てる。`SelectionChange` の当て方（`set` → `setSelectedIds(ids)`、`clear` → `setSelectedIds([])`、`null` → 何もしない）は1つの内部の関数に置く。
*   ホバー：ドラッグ中でない `mousemove`（選択のツール・`Space` を押していない）で `findPartAt` の当たりを `setHoveredId`。`mouseleave`・キャンバス移動のツールへの切り替え・`Space`・ドラッグの開始で消す。
*   カーソルの形：`resolveCursorScene` へ、待機中は `press: { action: resolvePartPressAction(...), bodyId, duplicates: event.altKey, converts: false, extendsLine: false }`、ドラッグ中は `state`（`MOVING_SELECTION`・`MARQUEE_SELECTING`）・`isLeftDragState`・`drag: { duplicates, … }` を渡す（場面・形の表は書かない）。`Alt` だけを押した・離したときは次の `mousemove` で替わる。
*   公開を足す：`selectAll()`（`listCanvasSelectablePartIds`）・`invertSelection()`（`invertSelection(表示しているパーツ, 今の選択)`）・`clearSelection()`（選んでいれば空にして `true`、無ければ `false`）・`isLeftDragging()`。選択の変化は履歴にも保存にも入れない（`selection` を変えるだけ）。

### 要件4: 組み立ての一覧（設計8）
*   `js/core/CharacterPartListRules.js`（新規・規則）：`resolvePartDisplayName(part)`（`name` が `null` なら `canvasName`）・`buildPartRows(parts)`（手前のものほど上＝並びの逆。行は `{id, kind: 'part', depth: 0, ancestorIds: [], collapsed: false, isEmpty: false}`＝`ListDragRules` が読む項目だけ。`kind` がフォルダでないので上・下・一番下だけになる）・`resolvePartRowViews({ parts, isSelected, resolveArt })`（`{id, name, selected, visible, missing}`。`missing` は絵の控えが `missing`）・`resolvePartRowHighlight(views)`（選ばれている行の識別子と添字）・`resolvePartDropOrder({ parts, draggedIds, place })`（場所 `above`＝その行のすぐ手前・`below`＝すぐ後ろ・`bottom`（`id: null`）＝一番後ろへ、動かすものを元の順のまま入れた新しい識別子の並び（後ろほど手前）。場所の行が動かすものの中・無い行・ほかの場所は `null`）。import は `ItemPlaceRules`（`PLACE_KIND`）・`CanvasArtRules`（`CANVAS_ART_STATUS`）だけ。
*   `js/palette/CharacterPartListPanel.js`（新規・UI部品。import なし）：`#character-part-panel` の中の `#character-part-list` に行を差分で描く。行は `div.item-row[data-part-id]` に、元のキャンバスが無い印 `span.part-row-missing-mark`（`missing` のときだけ出す。`title` で知らせる）・名前 `span.item-row-name`・目 `span.item-row-states > span.item-row-state.item-row-eye[data-state-icon="visible"]`。クラスは図形の一覧と同じ（`selected`・`item-hidden`・目の `is-off`・`dragging`・`drop-before`/`drop-after`・一覧の `row-dragging`）。通知：`onScroll`・`onRowPress(id, event, isEditingRow, isOnStateIcon)`・`onStateIconClick(id, icon, event)`・`onRowClick(id, event)`・`onNameEditRequest(id, event)`・`onNameCommit(id, text)`。口：`render(views)`・`getSelectedRowIds()`・`setDraggedRows(ids)`・`showDropMark(mark)`・`getListArea()`・`getViewport()`・`setScrollTop(top)`・`startNameEdit(id, name)`・`cancelNameEdit()`（`ItemListRowDrag` が使う4つは `ItemListPanel` と同じ意味）。名前の欄のキーは注入の `resolveNameEditKey`。
*   `js/wiring/CharacterPartListWiring.js`（新規・配線）：パネルを作り、`createRowDrag`（注入）で `ItemListRowDrag` を作る（`panel`＝`CharacterPartListPanel`、`getRows`＝`buildPartRows`、`getUnitIds`＝選んでいる行の識別子（行の順）、`shouldSelectPressedRow`、`selectRow`、`onDragStart`＝何もしない関数（パーツの一覧にはホバーが無い。`ItemListRowDrag` は条件なしで呼ぶので必ず渡す）、`canDrop`＝`resolvePartDropOrder` が `null` でない、`applyDrop`＝`partEditor.setPartOrder(求めた並び)`）。行の押下 → `canStartRowDrag`、行の click → `resolveRowPressAction`（キャンバス移動のツールでは選択のツールへ替えてからふつうのクリック）→ `resolveListClickSelection` → `selection.setSelectedIds`・`setAnchorId`、目 → `resolveStateIconAction`（`hasAlt: false`）→ `togglePartVisible`、名前のダブルクリック → `canStartNameEdit` → `startNameEdit(id, 表示の名前)`、確定 → `renamePart`（ドラッグ中・ロックを見ない＝図形の一覧と同じ）。同期は `partEditor.onChange`・`selection.onChange`・`artCache.onChange`・`resize` を1フレームにまとめ、選択が変わったとき（一覧のクリック以外）だけ `resolveSelectionScrollTop` で見える所まで動かす。ロック中＝`partEditor.canPlace() === null`。開いているキャラクターが替わったら名前の欄と行のドラッグを取りやめる。パネルを隠したら行のドラッグを取りやめる。公開：`sync()`・`isRowDragging()`・`cancelRowDrag()`。
*   `index.html`：右の列の一番下に境目と `section#character-part-panel`（見出し「パーツ」・`div#character-part-list.item-list.character-part-list.side-panel-scroll`）を足す。列の HTML のコメント（パネルの枚数・中身）を今の形に直し、当たらなくなる一番下のパネルの一覧の上書き（`.side-panel:last-child :is(.character-list, .character-canvas-list)` とその CSS のコメント）を消す（新しい一覧は `.item-list` で上書きなしにパネルの余りを使う。タスク11）。`.part-row-missing-mark` の CSS（`--color-part-missing-mark`）を足す。

### 要件1〜3: キーとメニュー（設計9）
*   `KeyboardShortcuts`：`selectAll`・`invertSelection`・`deleteSelection`・`duplicate`・`bringToFront`・`bringForward`・`sendBackward`・`sendToBack`・`nudgeSelection`（矢印8つ）のエントリに `modes: BOTH_MODES`。`ShortcutActions` の該当の項に「キャラクターエディタでは…」を書く。
*   `CharacterMenuItemRules`：編集＝取り消し・やり直し・（区切り）・複製・削除・（区切り）・すべて選択・選択の反転・（区切り）・最前面へ・前へ・後ろへ・最背面へ。重なり順の4つはベクターエディタの「パス」のメニューの定義から `id` で取り出す（名前・キーを書き写さない。取り出す関数を、メニューごとに項目を取り出して並べる形に直す）。押せる/押せない：`facts.parts`（`describeEditState()` の結果）で、複製・削除は `hasSelection`、重なり順は `canReorder` の各値、すべて選択・選択の反転は常に押せる（ベクターエディタと同じ）。
*   `main.js` の `characterShortcutActions`：`selectAll`・`invertSelection`（先にツールを選択へ→`characterInputTracker` の口。常に `true`）・`deleteSelection`・`duplicate`（常に `true`）・重なり順の4つ（`ShapeOrderOperation`）・`nudgeSelection`・`cancel`（`characterPartDrag.cancel() || characterPartListWiring.cancelRowDrag() || characterInputTracker.clearSelection()`）・`isCancelableDrag`／`isDragging` に一覧の行のドラッグ。メニューの `commands.deleteSelectionOrVertices`（定義の `command` の名前）＝`characterPartEditor.deleteSelected()`、照会に `parts: characterPartEditor.describeEditState()`、購読に `characterPartSelection.onChange`・`characterPartEditor.onChange`。

### 要件7: 自動テスト（設計10）
| 確かめること | テスト |
|---|---|
| 線を含まない外枠の控え | `test/core/CanvasArtRules.test.js`・`test/core/CanvasArtCache.test.js`（直す） |
| 選んでいるパーツの輪郭が先・位置をずらしたパーツ | `test/core/CharacterPartRules.hit.test.js`（追記） |
| 範囲の当たり（位置をずらした・切り抜き・印だけ・隠した・`loading`・逆向きの矩形） | `test/core/CharacterPartRules.rect.test.js`（新規） |
| 選択の枠の角（位置・印・`loading`） | `test/core/CharacterPartRules.test.js`（追記） |
| 選択の状態の通知と重なりの除き方 | `test/core/CharacterPartSelection.test.js`（新規） |
| 押下の表・動かす量の丸め（まとめて動かしたときの位置関係・`Shift`・`Ctrl`）・選べるパーツ | `test/core/CharacterPartSelectRules.test.js`（新規） |
| 複製の入る場所と名前・削除・並べ替え（飛び飛びの選択）・並びの適用・表示・名前の決まり・隠したパーツが動かない・まとめの鍵に対象 | `test/edit/CharacterPartEditRules.test.js`（新規） |
| 一覧の行・表示の名前・落とし先の並び | `test/core/CharacterPartListRules.test.js`（新規） |
| 一覧の選び方（`buildPartRows` の行の順（手前が上）を `resolveListClickSelection` へ渡したときの `Ctrl`＋クリックの足す・外す、`Shift`＋クリックの続いた範囲と起点） | `test/core/CharacterPartListRules.test.js`（新規） |
| 取り消し・やり直しで中身と選択が戻る・選択だけでは記録も保存もしない・置いたパーツが選ばれる・各操作が1件 | `test/edit/CharacterPartEditor.test.js`（直す）・`test/edit/CharacterPartEditor.commands.test.js`（新規） |
| 引く間は書かない・離して1件・動かなければ記録しない・`Alt` の複製と取り消し・矢印キーのまとめ | `test/edit/CharacterPartEditor.move.test.js`（新規） |
| 枠・ホバーの描き方 | `test/core/CharacterPartOverlayRenderer.test.js`（新規。偽の `ctx`） |
| キー・メニュー | `test/core/KeyboardShortcuts.keydown.test.js`・`test/core/CharacterMenuItemRules.test.js`・`test/core/MenuItemRules.test.js`（直す） |

入力（`CharacterInputTracker`）・配線（`wiring/`）の操作と見た目は、開発資料の「テストを置かないもの」のとおり発注者のテストプレイで確かめる。UI部品（`CharacterPartListPanel`）は、その一覧に `js/palette/` は無いが、図形の一覧のUI部品 `ItemListPanel` にテストが無い（`test/palette/` は `CanvasPalette.test.js` だけ）のと同じ扱いで、テストを置かずテストプレイで確かめる（一覧の行・選び方・落とし先の規則は `CharacterPartListRules` のテストで確かめる）。

### main.js に足す行と理由（大きいファイルに積み増さないため、生成・注入・つなぎだけ）
*   import：`CharacterPartSelection`・`CharacterPartListWiring`・`ItemListRowDrag`・`normalizeItemName`、`ClipboardController` の import に `PASTE_OFFSET_STEP`。
*   `canvasArtCache` の依存に `measureShapesGeometryBounds`（1行）。
*   `const characterPartSelection = new CharacterPartSelection();`、`characterPartEditor` の依存に `selection`・`normalizeName`・`duplicateOffset`。
*   印の色の読み取りの隣に、枠・ホバーの色の読み取り（2行）と、`CharacterViewWiring` へ `selection`・`partOverlayColors`。
*   `CharacterInputTracker` の注入に `selection`・`getUnitSnapStep`・`readCtrlModifier`・`beginPartMove`・`previewPartMove`・`endPartMove`。
*   `characterPartListWiring` の生成（`createRowDrag` を含む注入）と、`characterPartDrag.isOtherDragging`・`characterShortcutActions` の `isDragging`・`isCancelableDrag`・`cancel` への一覧の行のドラッグ。
*   `characterShortcutActions` の操作（設計9）と、キャラクターのメニューの照会・購読・`commands`。
*   `js/core/InputTracker.js`・`js/edit/CanvasLibrary.js`・`js/palette/CanvasPalette.js` には何も足さない。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`（規則・状態のクラス・レンダラー・入力・キーとメニューの表）、`./js/edit/`（パーツの手順と値の規則・複製のずらし量）、`./js/io/`（JSDocのみ）、`./js/palette/`（パーツの一覧のUI部品）、`./js/wiring/`（描画の配線・一覧の配線）、`./index.html`、`./js/main.js`、`./test/`。
*   **新しい論理クラス・規則**: `CharacterPartSelection`（選択の表示の状態）、`CharacterPartSelectRules`（押下・動かす量・選べるパーツ）、`CharacterPartOverlayRenderer`（枠・ホバー）、`CharacterPartListRules`（一覧の行・表示の名前・落とし先）、`CharacterPartEditRules`（並び・値の変更）、`CharacterPartListPanel`（パーツの一覧のUI部品）、`CharacterPartListWiring`（パーツの一覧の配線）。
*   **変える論理クラス**: `CanvasArtRules`・`CanvasArtCache`・`CharacterPartRules`・`CharacterPartEditor`・`CharacterInputTracker`・`CharacterViewWiring`・`CharacterMenuItemRules`・`KeyboardShortcuts`・`ClipboardController`（export と JSDoc）・`HistoryManager`（JSDocのみ）・`DragTracker`（JSDocのみ）・`ItemListRowDrag`（JSDocのみ）・`CharacterPartDrag`（JSDocのみ）・`CharacterSerializer`（JSDocのみ）・`ShapeExtentReader`（JSDocのみ）・`SelectionRules`（JSDocのみ）・`UnitSnapRules`（JSDocのみ）。

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：`core/`＝状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・DOMの購読を含む小さな部品／`edit/`＝手順。DOM を知らず、状態を持つ依存（`HistoryManager` など）と状態は注入で受ける。`core/` から import するのは表の「出元だけ」のファイルだけ（`CharacterPartEditor` は無い）／`palette/`＝自己完結するUI部品（何も import しない）／`wiring/`＝DOMの取得・購読・同期の配線。判定・計算は規則へ渡すだけ／`io/`＝形式・保存先。
*   **import の向き**：表（`import-rules`）は変えない。`edit/ -> core/` は「出元だけ」の列挙のみ／`wiring/ -> wiring/` は `ItemListWiring -> ItemListRowDrag` だけ／`palette/ -> なし`／`core/ -> shapes/` は `ShapeFactory`・`RotationRules` だけ（図形のメソッドを呼ぶのは import ではない）。表で照らせない向き：`edit/` 内は手順が規則を import する形と決まった規則どうし／`core/` 内はレンダラー・状態を持つクラス・入力が規則を import する向き、規則どうしは一方向／`wiring/` が `core/` の状態を持つ部品を生成して持つのは `ItemListRowDrag`・`CanvasListRowDrag`・`SidePanelWiring`・`CharacterPartDrag` の `DragTracker` だけ。
*   **責務の持ち主（2章）から**：パーツの値から変換を求める式と点・外枠へ当てる計算 → `CharacterPartRules.computePartTransform` と同じファイルの内部の関数だけ／キャラクターの中身の形式・パーツの値の形と既定の値 → `CharacterSerializer` だけ／キャンバスの絵の控え → `CanvasArtCache` だけ（組み立ては `buildCanvasArt`）／履歴の積み方 → `HistoryManager` の `beginEdit`・`commitEdit` だけ／キャラクターの一覧・開いている中身と保存の手順 → `CharacterLibrary` だけ／再描画・UI同期のきっかけ（キャラクターの側）→ `CharacterViewWiring`（表示を同期する配線は担当の購読を持つ）／画面の配色 → `index.html` の配色の定義だけ／線を含む外枠の求め方 → `SpriteSerializer` の `#computeBounds` だけ（`ShapeExtentReader` 経由）／効いている切り抜き → `ClipGroupRules` だけ／キャンバス要素の大きさを使う計算 → `CharacterViewWiring` の `resetView`・`zoomStep`・`fitView` だけ／今働くツールの決め方と、その `Ctrl` がドラッグ・ステータスバーの座標のスナップを止めるかの決め方 → `ModeSwapRules` だけ（設計6で `isReadoutSnapSuppressed` へ渡す `isLeftDragging` を変える。キャラクターエディタは持ち替えが無いので決め方は書き写さず呼ぶだけ）／キャンバスの上のカーソルの場面の判定 → `CursorSceneRules` の `resolveCursorScene` だけ／場面からカーソルの形への表 → `CursorShapeRules` の `resolveSceneCursor` だけ（設計7。パーツの押下の結果を同じ形で渡し、場面・形の表は書かない）。
*   **複数のファイルに書き足す手順（3章）から**：キャラクターエディタのメニューの項目 → `CharacterMenuItemRules` の `CHARACTER_MENU_DEFINITIONS` の直前／モードごとのキー → `KeyboardShortcuts` の `SHORTCUT_BINDINGS` の JSDoc（`modes`）／右のパネルの列のパネルの追加 → `index.html` の `<aside id="side-panel-column">` の直前の HTML のコメント／画面の色の追加・変更 → `index.html` の配色の定義の `:root` の直前の CSS のコメント（タスク8で2色を足す。パーツの印の色の箇条は描く部品を `core/CharacterPartRenderer` としているので、新しい2色を描く `core/CharacterPartOverlayRenderer` を書き分ける）。
*   **関係するファイルの先頭の責務定義（要約）**：`CharacterPartRules`＝パーツの変換とそれを通した点・外枠・落とす位置・点の当たり・印の範囲（DOM・VectorModel を知らない）／`CanvasArtRules`＝絵の控えの形と組み立て／`CanvasArtCache`＝キャンバスごとの絵の控え（保存・履歴に入れない）／`CharacterPartEditor`＝パーツの照会と変更の手順（保存は `CharacterLibrary`、履歴は注入の `HistoryManager`）／`CharacterInputTracker`＝キャラクターエディタのキャンバスの入力（`VectorModel` を知らない）／`CharacterViewWiring`＝キャラクターエディタの描画と表示の同期／`CharacterPartRenderer`＝パーツと印を描く（選択・ホバーは描かない）／`CharacterMenuItemRules`＝キャラクターエディタのメニューの定義と状態（共通の項目は書き写さない）／`KeyboardShortcuts`＝キーの対応表と受理判定／`SelectionRules`・`ListSelectionRules`・`MoveDirectionRules`・`UnitSnapRules`・`ListDragRules`・`ListScrollRules`・`ItemListRules`・`ItemAttributeRules`・`ShapeOrderRules`＝状態を持たない規則／`ItemListRowDrag`＝一覧の行のドラッグの進行（図形・選択・履歴を知らない）／`ClipboardController`＝クリップボードと複製の手順（ずらし量の唯一の定義）／`HistoryManager`＝履歴の保持／`DragTracker`＝1回のドラッグのライフサイクル。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章「表で照らせない、判断の要る向き」：
    *   `edit/` 内の import の項に「キャラクターの中身の手順 `CharacterPartEditor` が規則 `CharacterPartEditRules` を、`CharacterPartEditRules` が `ShapeOrderRules` を import する形」を足す。
    *   `wiring/` の項に「パーツの一覧の配線 `CharacterPartListWiring` は、`main.js` が注入する生成の関数で `ItemListRowDrag` を持つ」を足す（`wiring/ -> wiring/` の向きは `import-rules` の表にあるので書かない）。
    *   `import-rules` の表は変えない。
    *   （タスク11）`palette/` に新しい UI 部品 `CharacterPartListPanel`、`wiring/` に `CharacterPartListWiring` が増えた。資料に `palette/`・`wiring/` のファイルの一覧や、右の列のパネルの枚数（キャラクターエディタは3枚）を書いている箇所があれば直す。
*   2章「責務の持ち主」：
    *   新しい行：キャラクターエディタのパーツの選択（選択集合・一覧の `Shift` の起点・ホバー・範囲選択の矩形。保存・キャラクターの中身に入れない）→ `js/core/CharacterPartSelection.js` だけ（履歴のスナップショットの `selectedIds` へ写す・戻すのは `js/edit/CharacterPartEditor.js` の `capture`・`restore` だけ）。
    *   新しい行：パーツを引いている間の並び（保存・履歴に出さない控え。`getParts` が返す）→ `js/edit/CharacterPartEditor.js` の動かす手順だけ（中身へ書くのは離したとき・中断したときの1回）。
    *   「パーツの値からパーツの変換を求める式…」の行の括弧を「描く・当たり・範囲の当たり・外枠・選択の枠・印の位置はその結果を使う」にする。
*   3章：特になし（足す種類の手順は各ファイルの JSDoc に書く）。

## 3. タスクリスト
共通：どのタスクも、終わりに `node --test`（`fail 0`）と `node tools/check-rules.js`（終了コード0）を通し、画面が起動時にエラーにならない形で終える。作る・変える関数・クラス・typedef に JSDoc を書き（新しい `.js` の先頭行は「責務:」で始まる3行以内の責務定義）、REQ・RES・Phase の番号をソースに書かない。`core/`・`edit/` の引数のパーツの型は `io/CharacterSerializer` の `CharacterPart` を型参照せず、読む項目だけを書いて「形の持ち主は `io/CharacterSerializer` の `CharacterPart`。表の都合で型参照しない」と添える。開発資料に影響が出るときは2章の「更新予定」へ追記する（資料本体は直さない）。終わったら4章の自分の欄を書き、3章の自分のタスクを [x] にする。

*   [x] タスク1: 絵の控えに線を含まない外枠を足す（`CanvasArtRules`・`CanvasArtCache`）
    *   **監査** : あり（控えの値の形の変更・ファイルをまたぐ注入）
    *   **対象ファイル** :
        *   `./js/core/CanvasArtRules.js` : 更新
        *   `./js/core/CanvasArtCache.js` : 更新
        *   `./js/main.js` : 更新（`canvasArtCache` の依存1行と、その直前のコメント）
        *   `./js/edit/ShapeExtentReader.js` : 更新（JSDocのみ。`getShapesGeometryBounds` の呼び出し元）
        *   `./test/core/CanvasArtRules.test.js` : 更新
        *   `./test/core/CanvasArtCache.test.js` : 更新
    *   **作業内容** :
        *   2章「設計1」のとおり、typedef `CanvasArt` に `geometryBounds` を足し、`buildCanvasArt(items, measureShapesBounds, measureShapesGeometryBounds)` にする（`empty` と `LOADING_ART`・`MISSING_ART` は `null`）。JSDoc に「選択の枠（`CharacterPartRules.computePartFrameCorners`）の元。線を含む `bounds` とは別」と書く。
        *   `CanvasArtCache` の依存に `measureShapesGeometryBounds` を足し、`buildCanvasArt` へ渡す（JSDoc を直す）。`main.js` は `(shapes) => shapeExtentReader.getShapesGeometryBounds(shapes)` を渡し、`canvasArtCache` の生成の直前のコメント「外枠はshapeExtentReader.getShapesBounds」を、線を含む外枠は `getShapesBounds`・線を含まない外枠は `getShapesGeometryBounds` の形に直す。
        *   `ShapeExtentReader.getShapesGeometryBounds` の JSDoc の「呼び出し元は`main.js`が`ShapeStyleEditor`へ注入する`measureGeometryBounds`」に、`main.js` が `CanvasArtCache` へ注入する `measureShapesGeometryBounds`（パーツの選択の枠の元）を足す（処理は変えない）。
        *   テスト：`geometryBounds` が注入の結果・`empty`/読み込み中/無いで `null`。今のテストの生成の引数を直す。

*   [x] タスク2: パーツの当たり（選んでいるパーツの輪郭が先）・範囲の当たり・選択の枠の角（`CharacterPartRules`）
    *   **監査** : あり（新しい計算の規則）
    *   **対象ファイル** :
        *   `./js/core/CharacterPartRules.js` : 更新
        *   `./test/core/CharacterPartRules.hit.test.js` : 更新
        *   `./test/core/CharacterPartRules.rect.test.js` : 新規
        *   `./test/core/CharacterPartRules.test.js` : 更新
    *   **作業内容** :
        *   2章「設計1」のとおり、`findPartAt` に `isSelected` を足し（省略時は今と同じ結果）、2段の判定にする。JSDoc に `PointHitRules.findBodyHit` と同じ順であることを書く。
        *   `findPartsInRect`・`computePartFrameCorners` を書く。`findPartsInRect` の JSDoc に「矩形の正規化はここだけ」「切り抜き・複合パスは見ず図形ごと（`ClipGroupRules` の決まり）」「変換は `computePartTransform` の結果を `createTransformed` に渡す（位置だけのずれを前提にしない）」を書く。図形は `createTransformed`・`intersectsRect` を呼ぶだけで、`shapes/` を import しない。
        *   `computePartTransform` の JSDoc の「結果を通す所」に範囲の当たり・選択の枠を足す。先頭の責務定義に「範囲の当たり・選択の枠の角」を足す。
        *   テスト（hit）：重なった2つのうち奥のパーツを選んでいると、その輪郭の上では奥が当たる・塗った内側では手前が当たる・選んでいる印のパーツ・位置をずらしたパーツ。
        *   テスト（rect、新規）：位置をずらしたパーツ（ずらした先の輪郭で当たり、元の位置では当たらない）・内側に収まる矩形は当たらない（輪郭だけ）・切り抜き（見えていない所の図形の輪郭でも当たる＝図形ごと）・印だけのパーツ（倍率で印の大きさが変わる）・隠したパーツ・`loading`・対角2点が逆向き・並びの順で返す。図形は `js/shapes/` の図形クラスを直接 import して作る（今の hit のテストと同じ作り方）。
        *   テスト（枠）：位置をずらした4隅・印の4隅・`loading`・`geometryBounds` が無いと `null`。

*   [x] タスク3: 選択の表示の状態（`CharacterPartSelection`）と、押下・動かす量の規則（`CharacterPartSelectRules`）
    *   **監査** : あり（新しい状態のクラスと規則）
    *   **対象ファイル** :
        *   `./js/core/CharacterPartSelection.js` : 新規
        *   `./js/core/CharacterPartSelectRules.js` : 新規
        *   `./test/core/CharacterPartSelection.test.js` : 新規
        *   `./test/core/CharacterPartSelectRules.test.js` : 新規
        *   `./js/core/UnitSnapRules.js` : 更新（JSDocのみ。`roundMoveDeltaAtReferenceToUnit` の使う側）
    *   **作業内容** :
        *   2章「設計2」「設計3」のとおり書く。`CharacterPartSelection` のクラスの JSDoc に「保存・キャラクターの中身に入れない」「履歴へ写す・戻すのは `CharacterPartEditor` の `capture`・`restore` だけ」「画面と一覧の選択はこの1つ」を書く。リスナーの例外は `console.warn` して残りを続ける（ほかの状態のクラスと同じ）。
        *   `resolvePartPressAction` の JSDoc に設計の前提Aの押下の行（ベクターエディタとの違いと理由）を書く。`resolvePartMoveDelta` の JSDoc に「押した位置からの移動量を加工する唯一の所」「基準点は押したパーツの位置」を書く。
        *   `UnitSnapRules.roundMoveDeltaAtReferenceToUnit` の JSDoc の「使う側：`InputTracker`の本体ドラッグ（`Alt`＋ドラッグの複製も同じ）」に、`CharacterPartSelectRules.resolvePartMoveDelta`（キャラクターエディタのパーツを引いて動かす。`Alt` の複製も同じ。基準点は押したパーツの位置）を足す（処理は変えない）。
        *   テスト：状態（重なりの除き方・同じ値では通知しない・`reset`・写しを返す）。規則（押下の4通り・丸めで基準点が目に乗る・まとめて動かしても同じ移動量（位置関係が変わらない）・`Shift` の横・縦・斜め・`Ctrl`（`step` が `null`）で丸めない・スナップOFF・選べるパーツは表示している物だけ・`pickSelectedParts` の順）。

*   [x] タスク4: パーツの並び・値の変更の規則（`CharacterPartEditRules`）
    *   **監査** : あり（新しい規則）
    *   **対象ファイル** :
        *   `./js/edit/CharacterPartEditRules.js` : 新規
        *   `./js/io/CharacterSerializer.js` : 更新（JSDocのみ）
        *   `./test/edit/CharacterPartEditRules.test.js` : 新規
    *   **作業内容** :
        *   2章「設計4」のとおり書く。`insertPartDuplicates` の JSDoc に「元のすぐ手前」「ずらし量は呼び出し側が渡す（`ClipboardController` の `PASTE_OFFSET_STEP`）」「名前・表示・知らないキーは元の値のまま」を、`buildPartNudgeGroupKey` の JSDoc に「対象を必ず含める理由（含めないと関係の無い操作が1件に畳まれる）」と `NudgeTargetRules` を使い回さない理由を書く。
        *   `CharacterSerializer` の typedef `CharacterPart` の「パーツを作る所は`createPart`だけ」に、複製は写しに新しい `id`・位置を当てる旨を足す。`createPart` の JSDoc の「パーツを作る（パーツを作る所はここだけ…）」も同じ形に直す（新しいパーツを作るのはここだけ。複製は元のパーツの写しに新しい `id`・位置を当てる（`edit/CharacterPartEditRules` の `insertPartDuplicates`）ので、キーと既定の値は元のパーツのまま）。
        *   テスト：複製の入る場所（1つ・続いた2つ＝[A, A', B, B']・飛び飛び）と名前（`null` のまま・付けた名前のまま）・表示・知らないキーが写る・引数を書き換えない／削除／並べ替え（飛び飛びの選択の前へ・後ろへ・最前面へ・最背面へ。`reorderSelected` と同じ結果）／`applyPartOrder`（違う組・同じ並びで `null`）／表示の切り替え／名前の決まり（空で `null`・同じで `null`・`null` で元の名前と同じなら `null`・同じ名前のパーツがあってもよい）／`listMovablePartIds`（隠したパーツが入らない・並びの順）／`applyPartOffsets`／鍵（対象が違えば違う・同じなら同じ）。

*   [x] タスク5: 一覧の行の規則（`CharacterPartListRules`）
    *   **監査** : あり（新しい規則）
    *   **対象ファイル** :
        *   `./js/core/CharacterPartListRules.js` : 新規
        *   `./test/core/CharacterPartListRules.test.js` : 新規
    *   **作業内容** :
        *   2章「設計8」の `CharacterPartListRules` を書く。`buildPartRows` の JSDoc に「`ListDragRules`・`ItemListRowDrag` が読む項目だけを `ItemRowRules` の `ItemRow` と同じ名前で持つ（フォルダの行は無い）」を書く。
        *   テスト：手前が上の順・表示の名前（名前なし→元のキャンバスの名前、`canvasName` が変わると変わる）・行の見た目（選択・表示・`missing`）・選ばれている行の添字・落とし先（すぐ手前・すぐ後ろ・一番後ろ・飛び飛びに選んだ複数・動かすものの行の上は `null`・`resolveDropPlace` の結果をそのまま渡して期待の並びになること）・一覧の選び方（`buildPartRows` の行の識別子の並び（手前が上）を `rowIds` として `ListSelectionRules.resolveListClickSelection` へ渡し、`Ctrl`＋クリックで足す・外す（起点は押した行）、`Shift`＋クリックで起点から押した行までの続いた範囲（範囲はパーツの並びではなく行の順（手前が上）で決まる）・`Shift` では返す起点が渡したままであること・起点が無いときは上から最初の選ばれている行が起点になること）。

*   [x] タスク6: パーツの変更の手順に選択・複製・削除・重なり順・表示・名前を足す（`CharacterPartEditor`）
    *   **監査** : あり（履歴と選択・ファイルをまたぐ注入）
    *   **対象ファイル** :
        *   `./js/edit/CharacterPartEditor.js` : 更新
        *   `./js/edit/ClipboardController.js` : 更新（`PASTE_OFFSET_STEP` の export と JSDoc）
        *   `./js/main.js` : 更新（`CharacterPartSelection` の生成と注入）
        *   `./test/edit/CharacterPartEditor.test.js` : 更新
        *   `./test/edit/CharacterPartEditor.commands.test.js` : 新規
    *   **作業内容** :
        *   2章「設計5」のうち、動かす手順・矢印キー以外（依存・`capture`・`restore`・`placeParts`・`handleLibraryChange`・`duplicateSelected`・`deleteSelected`・`reorderSelected`・`canReorderSelected`・`setPartOrder`・`togglePartVisible`・`renamePart`・`describeEditState`）を書く。クラスの JSDoc の「■ 履歴」に選択の写し方・戻し方を、「■ 通知」に選択の変化はこのクラスの `onChange` ではなく `CharacterPartSelection` の `onChange` であることを書く。
        *   先頭の責務定義（3行以内のまま）：手順の列挙「置く・取り消し・やり直し・履歴の取得と適用・キャンバスの名前の控えの合わせ」を、このタスクで足す手順を含む今の形（置く・複製・削除・重なり順・並びの適用・表示・名前・取り消し・やり直し・履歴の取得と適用（選択の写しと戻し）・キャンバスの名前の控えの合わせ）に直し、import の記述を「`CharacterCanvasRules`・`CharacterPartEditRules` だけ」に直す。
        *   クラスの JSDoc の「■ パーツの値」の「このクラスは並びの付け足し（`{...doc, parts}`）だけを行う」を、「このクラスは `CharacterPartEditRules` が返した並びを中身へ当てる（`{...doc, parts}`）だけを行う（並び・値の変え方は持たない）。複製は元のパーツの写しに新しい `id`・位置を当てる（`insertPartDuplicates`。キーと既定の値は元のパーツのまま）」の形に直す。
        *   `ClipboardController` の `PASTE_OFFSET_STEP` を export し、JSDoc の「唯一の定義箇所（exportしない）」を「唯一の定義箇所。キャラクターエディタのパーツの複製も `main.js` がこの値を注入して使う」にする。
        *   `main.js`：`characterPartSelection` を `characterPartEditor` より前に作り、`selection`・`normalizeName: normalizeItemName`・`duplicateOffset: PASTE_OFFSET_STEP` を注入する（2章「main.js に足す行」）。
        *   テスト（今のファイル）：新しい依存を渡す形に直す。置いたパーツが選ばれる・取り消すと置く前の選択・やり直すと置いたパーツが選ばれる。
        *   テスト（commands、新規。実物の `CharacterLibrary`（偽の保存先）・`HistoryManager`・`CharacterPartSelection`）：複製（写しが選ばれる・元のすぐ手前・20ずれる・隠したパーツも）・削除（元のキャンバスは残る＝`canvasLibrary` に触れない）・重なり順・並びの適用・表示・名前がそれぞれ1件で取り消し・やり直しで中身と選択が戻る、自動保存の予約が入る、変わらないときは記録も保存もしない、選択だけを変えても記録も保存も起きない（`canUndo` が偽・保存先へ書かない）、キャラクターを替えると選択が空、受け付けないとき（読み込み中・キャラクターなし）は何もしない、`describeEditState`。

*   [x] タスク7: 動かす手順（引く間は書かない・1件の確定）と矢印キーの手順（`CharacterPartEditor`）
    *   **監査** : あり（ドラッグと履歴・保存の境目）
    *   **対象ファイル** :
        *   `./js/edit/CharacterPartEditor.js` : 更新
        *   `./js/core/HistoryManager.js` : 更新（JSDocのみ）
        *   `./test/edit/CharacterPartEditor.move.test.js` : 新規
    *   **作業内容** :
        *   2章「設計5」の動かす手順（`beginPartMove`・`previewPartMove`・`endPartMove`・`isMoving`・引く間の `getParts`）と `nudgeSelected` を書く。クラスの JSDoc に「引いている間は中身を書かない（保存も履歴も出ない）。書くのは離したとき・中断したときの1回」「始めた時点で `beginEdit` するので、取り消すと引く前の中身と選択に戻る」「動かしている間はほかの変更を受け付けない」を書く。`getParts` の JSDoc を直す。
        *   先頭の責務定義（3行以内のまま）の手順の列挙に、動かす（引く間の並び・1件の確定）・矢印キーを足す。クラスの JSDoc の「■ パーツの値」の「並びを中身へ当てる」の文に、引いている間の並びは中身へ書かず控えに持つこと（書くのは離したとき・中断したときの1回）を合わせる。
        *   `HistoryManager.commitEdit` の JSDoc の「渡す呼び出し元は`NudgeEditor`だけ」に `CharacterPartEditor` の矢印キーを足す。
        *   テスト（新規）：引く間は `updateOpenDocument` が呼ばれず保存の予約も無い（偽の保存先・`t.mock.timers`）・`getParts` は動いた位置・離すと1件で取り消すと元の位置と選択・動かなければ記録しない・隠したパーツは動かない・`Alt` の複製（写しだけが動く・写しが選ばれる・元のすぐ手前・取り消すと写しが消えて元の選択）・キャラクターを替えると引いている途中を捨てる・矢印キー（続けて同じ対象なら1件・対象を替えると別の1件・隠したパーツだけなら `false`）。

*   [x] タスク8: 選択の枠・ホバー・範囲の矩形・大きさの表示（`CharacterPartOverlayRenderer`・`CharacterViewWiring`）
    *   **監査** : あり（新しいレンダラーと描画の配線）
    *   **対象ファイル** :
        *   `./js/core/CharacterPartOverlayRenderer.js` : 新規
        *   `./test/core/CharacterPartOverlayRenderer.test.js` : 新規
        *   `./js/wiring/CharacterViewWiring.js` : 更新
        *   `./index.html` : 更新（配色の2色・ステータスバーの欄と CSS）
        *   `./js/main.js` : 更新（色の読み取りと注入）
    *   **作業内容** :
        *   2章「設計6」のとおり書く。レンダラーの JSDoc に「変換は `computePartTransform` の結果を当てるだけ（求め直さない）」「枠は `computePartFrameCorners`、印の四角は `computePartMarkRect` の結果だけを使う」「次の作業で変換に倍率が入ったら、`drawHover` へ渡す倍率に変換の倍率を掛ける」を書く。
        *   `CharacterViewWiring`：依存・描く順・`selectionRect`・`selection.onChange`・大きさの表示を足し、クラスの JSDoc（描き直すきっかけ・描く順）を直す。先頭の責務定義（3行以内のまま）の描画の列挙「キャンバス・パーツ・定規」に選択の枠・ホバー・範囲選択の矩形を、表示の同期の列挙「座標・グリッドの間隔・倍率・名前・案内・ツールの押し込み」に選んでいるパーツの大きさを足す。座標の表示の `isLeftDragging` はタスク9で入力の口ができてから替える（このタスクでは今のまま）。
        *   `index.html`：配色の定義に2色を足し、次の2か所のコメントを書く。①`:root` の直前の CSS のコメントのうち、パーツの印の色の箇条（「キャラクターエディタのパーツの印の色（--color-part-missing-mark・--color-part-empty-mark）も同じく、js/main.jsが起動時に1回読んでwiring/CharacterViewWiringへ渡す（core/CharacterPartRendererが描く。…）」）の後に、同じ形の箇条を1つ足す：パーツの選択の枠・印のホバーの色（--color-part-selection-frame・--color-part-mark-hover）も同じく、js/main.jsが起動時に1回読んでwiring/CharacterViewWiringへ渡す（core/CharacterPartOverlayRendererが描く。名前を変えるときはmain.jsも直す。読み直さない）。今の箇条は変えない。②新しい2色の行の末尾のコメント：使い道（選んでいるパーツの選択の枠の線／印だけのパーツのホバーの縁取り）と「main.jsが読む」。キャラクターの側のステータスバーに `#character-selection-size-readout`、CSS の `min-width` の行に並べる。
        *   テスト：偽の `ctx` で、枠が4点の閉じた線・画面上1px・隠したパーツは描かない、ホバーが `ready` で変換を当てて `drawHover` を呼ぶ・印は四角・`loading` は何も描かない、`save`/`restore` が対。
        *   この時点では、置いた直後のパーツに枠が出ることを確かめられる（選ぶ操作はタスク9）。

*   [x] タスク9: キャンバスの入力に選ぶ・範囲選択・動かす・ホバー・カーソルを足す（`CharacterInputTracker`）
    *   **監査** : あり（入力の状態遷移とファイルをまたぐ注入）
    *   **対象ファイル** :
        *   `./js/core/CharacterInputTracker.js` : 更新
        *   `./js/core/DragTracker.js` : 更新（JSDocのみ。使う側の説明）
        *   `./js/core/SelectionRules.js` : 更新（JSDocのみ。先頭の「使う側」）
        *   `./js/wiring/CharacterViewWiring.js` : 更新（座標の表示の `isLeftDragging`）
        *   `./js/main.js` : 更新（注入）
    *   **作業内容** :
        *   2章「設計7」のとおり書く。`#handleMouseDown` の JSDoc に判定の順（中ボタン → ドラッグ中 → 画面の移動 → 左：当たり → ダブルクリック → 押下の表）を、`click` のハンドラ・追従・離す・中断のそれぞれの JSDoc にベクターエディタと同じ扱い（設計の前提Aの表の行）を書く。閾値の定数の JSDoc に `InputTracker` の `DRAG_START_THRESHOLD` と同じ値であることを書く。
        *   `selectAll`・`invertSelection`・`clearSelection`・`isLeftDragging` を足す（キーの配線はタスク10）。
        *   先頭の責務定義と `#handleMouseDown` のほかに、次の4か所の JSDoc・コメントを今の形に直す：クラスの JSDoc の「ドラッグ（画面の移動）は`DragTracker`（閾値0）」（画面の移動は閾値0、パーツを引く・範囲選択は閾値3px）と「後の作業でパーツの選択・変形を足すときの入口：…（今はダブルクリックの判定だけ）」（選ぶ・動かすは持ち、変形（回転・拡大縮小）は持たない形）、`isDragging()` の JSDoc の「ドラッグ（画面の移動）中か」（画面の移動に加えて、パーツを引く・範囲選択も含む）、`#handleMouseDown` の本文のコメント「パーツの選択・変形は後の作業でここへ足す。」（当たり → ダブルクリック → 押下の表の入口。変形は持たない）、`setMode` の JSDoc の「ドラッグ（画面の移動）中なら中断してから替える。」（「画面の移動・パーツを引く・範囲選択の途中なら中断してから替える（パーツを引いているなら反映済みを残して1件、範囲は矩形を消すだけ）。」の形。設計7の中断と同じ扱い）。
        *   `DragTracker` のクラスの JSDoc の使う側の説明を「`CharacterInputTracker`（画面の移動は閾値0、パーツを引く・範囲選択は閾値3px）」に直す。
        *   `SelectionRules` の先頭の責務定義の2行目（使う側の列挙「`InputTracker`（…）・`main.js`（選択の反転）・`ListSelectionRules`（一覧のクリック）」）に `CharacterInputTracker`（パーツのクリック・範囲選択・選択の反転）を足す（3行以内のまま。関数は変えない）。
        *   `CharacterViewWiring` の `#syncCursorReadout` で `isLeftDragging: this.#inputTracker.isLeftDragging()` を渡す（JSDoc を直す）。
        *   `main.js`：`CharacterInputTracker` の注入に `selection: characterPartSelection`・`getUnitSnapStep: () => unitSnapSettings.getActiveStep()`・`readCtrlModifier: hasCtrlModifier`・`beginPartMove`・`previewPartMove`・`endPartMove`（`characterPartEditor` の口）を足す。
        *   自動テストは置かない（開発資料の「テストを置かないもの」）。テストプレイで確かめること：クリック・`Shift`・空白・範囲選択（`Shift` で足す・印・隠したパーツ）・選んでいないパーツを引く・まとめて動かす・整数px／グリッドへの丸め・`Shift`・`Ctrl`・`Alt` の複製・ドラッグ中のフォーカスの外れ・ホバーの強調・カーソルの形・ダブルクリックで開く。

*   [x] タスク10: キーとメニュー（`KeyboardShortcuts`・`CharacterMenuItemRules`）
    *   **監査** : あり（キーの対応表とメニューの定義・状態の規則）
    *   **対象ファイル** :
        *   `./js/core/KeyboardShortcuts.js` : 更新
        *   `./js/core/CharacterMenuItemRules.js` : 更新
        *   `./js/main.js` : 更新（`characterShortcutActions`・メニューの照会・購読・`commands`・`characterShortcutActions` の直前のコメント・キャラクターのメニューの直前のコメント）
        *   `./test/core/KeyboardShortcuts.keydown.test.js` : 更新
        *   `./test/core/CharacterMenuItemRules.test.js` : 更新
        *   `./test/core/MenuItemRules.test.js` : 更新（「キャラクターのメニューのキーのある項目」の件数 `assert.equal(checked, 8)` を16に）
    *   **作業内容** :
        *   2章「設計9」のとおり書く。`CharacterMenuItemRules` の「項目を足す手順」に、ほかのメニューの項目を取り出して並べる書き方を足す。`resolveCharacterMenuItemStates` の `facts` の typedef に `parts` を足す。
        *   `main.js`：`characterShortcutActions` に設計9の操作を足し（`cancel`・`isCancelableDrag`・`isDragging` の一覧の行のドラッグはタスク11で足す）、キャラクターのメニューに `commands.deleteSelectionOrVertices`・照会の `parts`・購読を足す。`characterShortcutActions` の直前のコメントのうち、「キーの実体」の説明に足した操作（選択・複製・削除・重なり順・矢印キーは `characterInputTracker`・`characterPartEditor` の口）を足し、「cancelとisCancelableDragは、引いて置く進行（characterPartDrag）の取りやめだけを受ける（ほかに取りやめる操作は無い。…）」を、`cancel` は引いて置く進行の取りやめ、無ければパーツの選択の解除（`isCancelableDrag` は引いて置く進行だけ）の形に直す。キャラクターのメニューの直前のコメント「項目の状態は、ファイル操作の側（保存データをすべて消去する）・表示の状態（✓）・キャラクターの一覧の状態（新規キャラクター）の値を規則へ渡して求める」に、パーツの手順の状態（`characterPartEditor.describeEditState()`。複製・削除・重なり順の押せる/押せない）を足し、購読にパーツの選択と中身の変化があることを書く。
        *   テスト：キャラクターのキーの表に足したキー（`Ctrl`＋`A`・`Ctrl`＋`I`・`Delete`・`Backspace`・`Ctrl`＋`D`・`Home`・`PageUp`・`PageDown`・`End`・矢印8つ）を足し、キャラクターだけの注入の名前の一覧と「何も呼ばない」の件数の下限を直す。メニューの項目の並び・共通の項目が同じ定義・押せる/押せない（選択なし・あり・重なり順の各値・すべて選択と選択の反転は常に）を直す・足す。`MenuItemRules.test.js` は、キャラクターのメニューのキーのある項目が今の8つにキー付きの8項目（複製・削除・すべて選択・選択の反転・重なり順4つ）を足して16になるので、件数を16に直す（ほかは変えない）。キーのテストのうち `KeyboardShortcuts.test.js`・`KeyboardShortcuts.menu.test.js`・`KeyboardShortcuts.group.test.js`・`KeyboardShortcuts.focus.test.js` はモードを渡さない（ベクターエディタの）形だけを見るので直さない。

*   [x] タスク11: 「パーツ」のパネル（`CharacterPartListPanel`・`CharacterPartListWiring`）
    *   **監査** : あり（新しいUI部品と配線・ファイルをまたぐ）
    *   **対象ファイル** :
        *   `./js/palette/CharacterPartListPanel.js` : 新規
        *   `./js/wiring/CharacterPartListWiring.js` : 新規
        *   `./js/wiring/ItemListRowDrag.js` : 更新（JSDocのみ。パネルの型の説明にパーツの一覧を足す）
        *   `./js/wiring/CharacterPartDrag.js` : 更新（JSDocのみ。isOtherDragging の説明）
        *   `./index.html` : 更新（パネル・コメント・CSS）
        *   `./js/main.js` : 更新（生成・注入・ドラッグ中の照会と取りやめ・`characterShortcutActions` の直前のコメント・右のパネルの列の直前のコメント）
    *   **作業内容** :
        *   2章「設計8」のとおり書く。パネルのクラスの JSDoc に構成（行の要素とクラス）・差分の反映・名前の欄の出口が1つ・`mousedown` を `preventDefault()` しないこと（図形の一覧と同じ）を書く。配線のクラスの JSDoc に、起点・選択の変化を履歴に記録しないこと・一覧のクリックではスクロールしないこと・目の `Alt` を見ないこと（その行だけの表示は無い）を書く。
        *   `index.html`：設計8のパネルと `.part-row-missing-mark` の CSS。右の列の HTML のコメント（パネルは3枚・「パーツ」の中身）を今の形に直す（「キャンバス」のパネルの説明の末尾「一番下のパネルなので、一覧の高さはパネルの余りを使う」は、一番下でなくなり一覧の高さは初期の5行（`.canvas-list`）になる形に直す）。一番下のパネルの一覧の上書き `.side-panel:last-child :is(.character-list, .character-canvas-list) { flex: 1 1 0; height: auto; }` は、その直前の CSS のコメント（「キャラクターエディタの列の一番下のパネルの一覧（今は「キャンバス」のパネルの.character-canvas-list）：…」の2行）ごと消す（「パーツ」のパネルを一番下に足すとどの要素にも当たらなくなる。新しい一覧 `#character-part-list` は `.item-list`（`flex: 1 1 0`・固定の高さなし）なので、上書きなしでパネルの余りを使う＝ベクターエディタの一番下の「図形」のパネルの `#item-list` と同じ。セレクタに `.character-part-list` を足して残すことはしない）。`.side-panel:last-child { flex: 1 1 0; }` とその直前の `.side-panel` のコメントは変えない。配色の定義の `--color-part-missing-mark` の行の末尾のコメントの使い道「元のキャンバスが無いパーツの破線の四角と名前」に、「パーツ」のパネルの元のキャンバスが無い印（`.part-row-missing-mark`）を足す。
        *   `main.js`：`characterPartListWiring` を `characterPartEditor`・`characterPartSelection`・`canvasArtCache`・`characterLibrary`・`displayState` と、`createRowDrag: (deps) => new ItemListRowDrag(deps)`・`getMode`・`selectSelectTool`・`isDragging`・`readCtrlModifier: hasCtrlModifier` を注入して作る。`characterPartDrag.isOtherDragging`・`characterShortcutActions` の `isDragging`・`isCancelableDrag`・`cancel` に一覧の行のドラッグを足す（後で宣言する物を遅れて参照するときはコメントを書く。今のブロックと同じ形）。`characterShortcutActions` の直前のコメントの `cancel`・`isCancelableDrag`（タスク10で直した形に、一覧の行のドラッグの取りやめを足す）と `isDragging`（「キャラクターのキャンバスの画面の移動と、キャラクターの列の境目のドラッグ、行を引いて置く進行」の「画面の移動」を、タスク9の後の `characterInputTracker.isDragging()` が返すドラッグの今の形に合わせ、一覧の行のドラッグを足す）の説明を今の形に直す。右のパネルの列の生成の直前のコメント「右のパネルの列（「キャラクター」「キャンバス」の2枚）」を、「パーツ」を足した3枚の形に直す。
        *   `CharacterPartDrag` のコンストラクタの JSDoc の「`deps.isOtherDragging` ほかのドラッグ（画面の移動・列の境目）の最中かの照会」を、「ほかのドラッグ（キャンバスのドラッグ（画面の移動・パーツを引く・範囲選択）・列の境目・パーツの一覧の行のドラッグ）の最中かの照会」の形に直す（処理は変えない。タスク9の後の `characterInputTracker.isDragging()` と、このタスクで `main.js` の `isOtherDragging` に足す一覧の行のドラッグに合わせる）。
        *   自動テストは置かない（UI部品・配線。規則はタスク5）。テストプレイで確かめること：手前が上・目・名前・無い印・押す・`Ctrl`・`Shift`・画面と一覧の選択が同じ・画面で選んだ行へスクロール・行を引いて並べ替え（選んでいる全部・線・`Esc`）・目で隠すと画面で選べない・名前の変更と空にして戻す・元のキャンバスの名前を変えると出る名前が変わる。

*   [x] タスク12: JSDocの記載漏れの確認と作業レポートの完成
    *   **監査** : なし（確認と文書）
    *   **対象ファイル** :
        *   タスク1〜11で作った・変えた `.js`（JSDocの不足があれば足すだけ）
        *   `./_log/res/261217_1539_RES_Phase19-03_Select_Move_Assemble.md` : 更新
    *   **作業内容** :
        *   タスク1〜11で作った・変えた関数・クラス・メソッド・typedef の JSDoc と、新しい `.js` の先頭の責務定義を確かめ、足りなければ足す（処理は変えない）。`node tools/check-rules.js` の jsdoc・header が通ることを確かめる。
        *   4章の各タスクの欄がそろっているかを確かめ、テストプレイで確かめることの一覧を4章の末尾にまとめる。2章の「更新予定」に、各タスクで分かった影響を足し漏れていないか確かめる。

*   [x] タスク13: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新
    *   **作業内容** :
        *   2章「開発資料の更新予定」を、資料冒頭の記載基準に従って反映する（今の形だけを書き、Phase の番号・経緯は書かない。ファイルの責務・決まり・手順はソースにあるので書かない）。`import-rules` の表は変えない。反映の後に `node tools/check-rules.js` が通ることを確かめる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 絵の控えに線を含まない外枠を足す（`CanvasArtRules`・`CanvasArtCache`）
*   `CanvasArtRules`：typedef `CanvasArt` に `geometryBounds` を足し、`buildCanvasArt(items, measureShapesBounds, measureShapesGeometryBounds)` にした。`empty`・`LOADING_ART`・`MISSING_ART` は `null`。
*   `CanvasArtCache`：依存に `measureShapesGeometryBounds` を足し `buildCanvasArt` へ渡す。`main.js` は `(shapes) => shapeExtentReader.getShapesGeometryBounds(shapes)` を注入し、直前のコメントを直した。`ShapeExtentReader.getShapesGeometryBounds` の JSDoc に呼び出し元を足した（処理は不変）。
*   テスト：`CanvasArtRules.test.js`（生成の引数を直し、注入の結果・`empty` で `null` を追加）、`CanvasArtCache.test.js`（注入の追加と、`ready`・`loading`・`missing` の `geometryBounds` を追加）。`node --test` 全件合格、`check-rules` 合格。

### タスク2: パーツの当たり（選んでいるパーツの輪郭が先）・範囲の当たり・選択の枠の角（`CharacterPartRules`）
*   `CharacterPartRules`：`findPartAt` に `isSelected`（省略時は何も選ばない）を足し、2段（①選んでいて表示しているパーツを手前から輪郭だけ・印は四角、②全パーツを塗った内側も含めて）にした。1パーツの判定は内側の関数 `isPartHitAt` に分けた。`findPartsInRect`（矩形の正規化はここだけ・`createTransformed(computePartTransform(part))`＋`intersectsRect`・印は四角と重なり・`loading` と隠したパーツは当たらない）と `computePartFrameCorners`（`geometryBounds` の4隅を写す／印の4隅／それ以外 `null`）を足した。先頭の責務定義と `computePartTransform` の JSDoc を直した。
*   テスト：`CharacterPartRules.hit.test.js`（選んでいるパーツの輪郭が先・印・隠した・位置ずらしを追記）、`CharacterPartRules.rect.test.js`（新規）、`CharacterPartRules.test.js`（枠の角を追記）。`node --test` 全件合格、`check-rules` 合格。

### タスク3: 選択の表示の状態（`CharacterPartSelection`）と、押下・動かす量の規則（`CharacterPartSelectRules`）
*   `CharacterPartSelection`（新規・何も import しない）：選んでいる識別子（重なりを除く）・一覧の `Shift` の起点・ホバー・範囲選択の矩形を持ち、値が変わったときだけ `onChange` へ通知する。`getSelectedIds`・`getMarqueeRect` は写しを返す。`reset()` は何か変わったときだけ1回通知。リスナーの例外は `console.warn` して残りを続ける。クラスの JSDoc に「保存・中身に入れない」「履歴へ写す・戻すのは `capture`・`restore` だけ」「画面と一覧の選択はこの1つ」を書いた。
*   `CharacterPartSelectRules`（新規・import は `MoveDirectionRules`・`UnitSnapRules` だけ）：`resolvePartPressAction`（ベクターエディタとの違いを JSDoc に記載）・`resolvePartMoveDelta`（移動量を加工する唯一の所・基準点は押したパーツの位置）・`listCanvasSelectablePartIds`・`pickSelectedParts`。
*   `UnitSnapRules.roundMoveDeltaAtReferenceToUnit` の JSDoc「使う側」に `resolvePartMoveDelta` を足した（処理は不変）。
*   テスト：`CharacterPartSelection.test.js`・`CharacterPartSelectRules.test.js`（新規）。`node --test` 全件合格（fail 0）、`check-rules` 合格。

### タスク4: パーツの並び・値の変更の規則（`CharacterPartEditRules`）
*   `js/edit/CharacterPartEditRules.js` を新規作成（import は `ShapeOrderRules` だけ）。`listMovablePartIds`・`applyPartOffsets`・`insertPartDuplicates`（元の直後へ入れる・名前/表示/知らないキーは写す・ずらし量は引数）・`removeParts`・`reorderParts`・`canReorderParts`・`applyPartOrder`・`togglePartVisible`・`renamePart`・`buildPartNudgeGroupKey`。変わらないときは `null`（`canReorderParts` は真偽）。JSDoc に指定の理由を記載。
*   `CharacterSerializer` の `CharacterPart` typedef と `createPart` の JSDoc に、複製は写しに新しい `id`・位置を当てる旨を足した（処理は不変）。
*   テスト：`test/edit/CharacterPartEditRules.test.js`（新規・19件）。`node --test` 全件合格、`check-rules` 合格。

### タスク5: 一覧の行の規則（`CharacterPartListRules`）
*   `js/core/CharacterPartListRules.js` を新規作成（import は `ItemPlaceRules`・`CanvasArtRules` だけ）。`resolvePartDisplayName`・`buildPartRows`（手前が上＝並びの逆。`ItemRow` と同じ名前の項目だけ・`kind: 'part'`。JSDoc に記載）・`resolvePartRowViews`（`{id, name, selected, visible, missing}`）・`resolvePartRowHighlight`（`{selectedIds, indexes}`）・`resolvePartDropOrder`（`above`＝並びで後ろ・`below`＝前・`bottom`（`id: null`）＝先頭。動かすものは元の順のまま。場所の行が動かすものの中・無い行・ほかの場所・動かすものなしは `null`）。
*   テスト：`test/core/CharacterPartListRules.test.js`（新規。行の順・表示の名前・見た目・添字・落とし先（`resolveDropPlace` の結果を渡す場合を含む）・`resolveListClickSelection` での `Ctrl`・`Shift`・起点）。`node --test` 全件合格、`check-rules` 合格。

### タスク6: パーツの変更の手順に選択・複製・削除・重なり順・表示・名前を足す（`CharacterPartEditor`）
*   `CharacterPartEditor`：依存に `selection`・`normalizeName`・`duplicateOffset` を足し、`capture` の `selectedIds` を選択の写しに、`restore` は中身を戻した後に今あるパーツだけを選ぶようにした。`placeParts` は置いたパーツを選ぶ（`beginEdit`〜`commitEdit` の間）。`handleLibraryChange` はキャラクターが替わったら `selection.reset()`（動かしている途中を捨てる所はタスク7で足す）。`duplicateSelected`・`deleteSelected`・`reorderSelected`・`canReorderSelected`・`setPartOrder`・`togglePartVisible`・`renamePart`・`describeEditState` を足した。変更の共通の手順は内側の `#commitParts`（受け付けない・規則が `null` なら何も書かず `false`。受け付けたら `beginEdit` → 中身と選択の更新 → `commitEdit` → 通知）。先頭の責務定義・import の記述・クラスの JSDoc（「■ 履歴」「■ 通知」「■ パーツの値」）を直した。
*   `ClipboardController`：`PASTE_OFFSET_STEP` を export し、JSDoc を直した（処理は不変）。`main.js`：`CharacterPartSelection` を `characterPartEditor` の前に作り、`selection`・`normalizeName: normalizeItemName`・`duplicateOffset: PASTE_OFFSET_STEP` を注入。
*   テスト：`CharacterPartEditor.test.js`（新しい依存・置いたパーツが選ばれる・取り消し／やり直しの選択を追記）、`CharacterPartEditor.commands.test.js`（新規）。`node --test` 全件合格（fail 0）、`check-rules` 合格。

### タスク7: 動かす手順（引く間は書かない・1件の確定）と矢印キーの手順（`CharacterPartEditor`）
*   `CharacterPartEditor`：`beginPartMove({ duplicate })`（動かす対象は `listMovablePartIds`。`beginEdit`。`duplicate` は同じ位置（ずれ0）の写しを元の直後へ入れて写しを選び、写しを動かす対象にする）・`previewPartMove(delta)`（控え `#move` の並びを作り直して通知。中身は書かない）・`endPartMove()`（引く間の並びを `updateOpenDocument` へ1回書き `commitEdit`。動かず複製もしなければ書かず `commitEdit` で前の状態を捨てるだけ）・`isMoving()`・`nudgeSelected(delta)`（`commitEdit(buildPartNudgeGroupKey(ids))`）を足した。動かしている間は `getParts` が引く間の並びを返し、`canPlace()` が `null`（＝変更・置く・並び替え可否が全部受け付けない）、`undo`・`redo` は何もしない。`handleLibraryChange` はキャラクターが替わったら控えを捨てる（書かない）。先頭の責務定義・import・クラスの JSDoc（「■ 履歴」「■ パーツの値」）・`getParts`・`canPlace` の JSDoc を直した。
*   `HistoryManager.commitEdit` の JSDoc の「渡す呼び出し元」に `CharacterPartEditor` の矢印キーを足した（JSDocのみ）。
*   テスト：`test/edit/CharacterPartEditor.move.test.js`（新規。引く間は書かず保存の予約も無い・離すと1件・動かなければ記録しない・隠したパーツは動かない・動かす間はほかを受け付けない・`Alt` の複製・キャラクターを替えると捨てる・矢印キーのまとめ／別の1件／`false`）。`node --test` 全件合格（fail 0）、`check-rules` 合格。

### タスク8: 選択の枠・ホバー・範囲の矩形・大きさの表示（`CharacterPartOverlayRenderer`・`CharacterViewWiring`）
*   `js/core/CharacterPartOverlayRenderer.js`（新規。import は `CharacterPartRules`・`CanvasArtRules` だけ）：`drawPartSelectionFrames`（`computePartFrameCorners` の4点を閉じた線・画面上1px・枠の色。隠した・角が `null` は描かない）・`drawPartHover`（`ready` は `computePartTransform` を当てて `art.shapes` の `drawHover(ctx, viewScale)`、`empty`・`missing` は `computePartMarkRect` をホバーの色で縁取る、隠した・`loading` は描かない）。JSDoc に「変換は求め直さない」「次の作業で変換に倍率が入ったら `drawHover` へ渡す倍率に掛ける」を記載。
*   `CharacterViewWiring`：依存に `selection`・`partOverlayColors`。`drawContent` の順をパーツ → 薄い絵 → ホバー → 選んでいるパーツの枠（`pickSelectedParts`）にし、`render` に `selectionRect: selection.getMarqueeRect()` を渡す。`selection.onChange` で描き直し。`#syncSelectionSizeReadout`（`computePartsBounds` → `formatSizeReadout`。きっかけは選択・パーツ・絵の控えの変化）を足した。先頭の責務定義・クラスの JSDoc を直した。座標の表示の `isLeftDragging` は指示どおり今のまま（タスク9）。
*   `index.html`：配色の定義に `--color-part-selection-frame`・`--color-part-mark-hover` を足し、`:root` 直前のコメントに箇条を足した。キャラクターの側のステータスバーに `#character-selection-size-readout` を足し、`min-width` の行に並べた。`main.js`：2色を起動時に1回読み、`selection: characterPartSelection`・`partOverlayColors` を `CharacterViewWiring` へ注入。
*   テスト：`test/core/CharacterPartOverlayRenderer.test.js`（新規・7件）。`node --test` 全件合格（fail 0）、`check-rules` 合格。

### タスク9: キャンバスの入力に選ぶ・範囲選択・動かす・ホバー・カーソルを足す（`CharacterInputTracker`）
*   `CharacterInputTracker`：先頭の責務定義・クラスの JSDoc・`isDragging`・`setMode`・`#handleMouseDown` の JSDoc を直した。依存に `selection`・`getUnitSnapStep`・`readCtrlModifier`・`beginPartMove`・`previewPartMove`・`endPartMove` を足した。閾値 `PART_DRAG_THRESHOLD`（3。`InputTracker` の値と同じと JSDoc に明記）。左の押下は当たり（`isSelected` を渡す）→ダブルクリック→`resolvePartPressAction`。`moveSelection` は `selects` なら押した時点で選んで引く準備、`marquee` は範囲の準備（`DragTracker` を閾値3・`'whenMoved'`。押した位置・基準点＝押したパーツの位置・押した時点の `Alt` を控える）。閾値超えでホバーを消して `beginPartMove({duplicate})`、追従は `resolvePartMoveDelta`（`Shift`・`Ctrl` は追従のイベントで読む）→`previewPartMove`／範囲は `setMarqueeRect`。離すと範囲は `findPartsInRect`→`resolveMarqueeSelection`、動かしたものは `endPartMove`。中断は `endPartMove`／矩形を消すだけ。ドラッグ中のホイールは最後の追従を求め直す。`click` は `resolveUserClickSelection`（当て方は `#applySelectionChange` の1つ）。ホバー・カーソルの形（`resolveCursorScene` へ押下の表の結果・ドラッグの状態を渡す）は `mousemove`・`mouseleave`・`Space`・ツール切り替えで更新。公開に `selectAll`・`invertSelection`・`clearSelection`・`isLeftDragging` を足した。
*   `DragTracker`・`SelectionRules` は JSDoc のみ。`CharacterViewWiring` は `isLeftDragging: this.#inputTracker.isLeftDragging()`（JSDoc も直した）。`main.js` は注入6つ。
*   自動テストは置かない。`node --test` 全件合格（fail 0）、`check-rules` 合格。

### タスク10: キーとメニュー（`KeyboardShortcuts`・`CharacterMenuItemRules`）
*   `KeyboardShortcuts`：`selectAll`・`invertSelection`・`deleteSelection`・`duplicate`・重なり順の4つ・矢印キー8つ（`nudgeSelection`）のエントリに `modes: BOTH_MODES` を足し、`ShortcutActions` の該当の項に「キャラクターエディタでは…」を足した。
*   `CharacterMenuItemRules`：`pickMenu(menuId, picks)` を、項目の指定に `null`（区切り）・文字列（同じメニュー）・`fromMenu(menuId, ...ids)`（別のメニュー）を受ける形に直した。編集＝取り消し・やり直し・複製・削除・すべて選択・選択の反転・重なり順の4つ（「パス」のメニューから取り出す）。押せる/押せないは `facts.parts`（`describeEditState()`）を `resolveMenuItemStates` の `canCopy`・`canDelete`・`canReorder` へ渡して求める（判定の式は書き写さない）。「項目を足す手順」・`facts` の typedef を直した。
*   `main.js`：`characterShortcutActions` に `selectAll`・`invertSelection`（先に選択のツールへ。常に `true`）・`deleteSelection`・`duplicate`（常に `true`）・重なり順4つ・`nudgeSelection`・`cancel`（引いて置く進行の取りやめ、無ければ選択の解除）を足した。メニューに `commands.deleteSelectionOrVertices`・照会 `parts`・購読（選択・パーツの中身）を足し、直前の2つのコメントを直した（一覧の行のドラッグはタスク11）。
*   テスト：`KeyboardShortcuts.keydown.test.js`（キャラクターの表・注入の名前の一覧・下限）、`CharacterMenuItemRules.test.js`（並び・共通の定義・押せる/押せない）、`MenuItemRules.test.js`（件数16）。`node --test` 全件合格（fail 0）、`check-rules` 合格。

### タスク11: 「パーツ」のパネル（`CharacterPartListPanel`・`CharacterPartListWiring`）
*   `js/palette/CharacterPartListPanel.js`（新規・import なし）：`#character-part-panel` の `#character-part-list` に行 `div.item-row[data-part-id]`（元のキャンバスが無い印 `span.part-row-missing-mark`・名前 `span.item-row-name`・目 `span.item-row-states > span.item-row-eye`）を差分で描く。`render`・`getSelectedRowIds`・`setDraggedRows`・`showDropMark`（`before`／`after`）・`getListArea`・`getViewport`・`setScrollTop`・`startNameEdit`・`cancelNameEdit`。名前の欄の出口は `#finishNameEdit` の1つ、`mousedown` を `preventDefault()` しない。構成を JSDoc に記載。
*   `js/wiring/CharacterPartListWiring.js`（新規）：パネルと、注入された `createRowDrag` による行のドラッグの進行を作る。行の押下は `canStartRowDrag`、行のクリックは `resolveRowPressAction`（キャンバス移動のツールでは選択のツールへ替えてからふつうのクリック）→ `resolveListClickSelection` → `selection.setSelectedIds`・`setAnchorId`、目は `resolveStateIconAction`（`hasAlt: false`）→ `togglePartVisible`、名前は `canStartNameEdit` → `startNameEdit`（表示の名前）・確定は `renamePart`。落とし先は `resolvePartDropOrder` → `setPartOrder`。同期は `partEditor`・`selection`・`artCache`・`characterLibrary` の通知と `resize` を1フレームにまとめ、選択が変わったとき（一覧のクリック以外）だけ `resolveSelectionScrollTop` でスクロール。ロック中＝`partEditor.canPlace() === null`。キャラクターが替わったら名前の欄と行のドラッグを取りやめ、パネルを隠したら行のドラッグを取りやめる。公開は `sync()`・`isRowDragging()`・`cancelRowDrag()`。JSDoc に起点・選択を記録しないこと・一覧のクリックでスクロールしないこと・目の `Alt` を見ないことを記載。
*   `ItemListRowDrag`・`CharacterPartDrag` は JSDoc のみ（パネルの型にパーツの一覧を足す・`isOtherDragging` の説明を直す）。
*   `index.html`：右の列の一番下に境目と `section#character-part-panel`（見出し「パーツ」・`div#character-part-list.item-list.character-part-list.side-panel-scroll`）を足した。HTML のコメント（3枚・「パーツ」の中身・「キャンバス」の一覧の高さは初期の5行）を直し、一番下のパネルの一覧の上書き `.side-panel:last-child :is(.character-list, .character-canvas-list)` とその前のコメントを消した。`.part-row-missing-mark` の CSS（`--color-part-missing-mark`）を足し、配色の定義の `--color-part-missing-mark` のコメントに使い道を足した。
*   `main.js`：`CharacterPartListWiring`・`ItemListRowDrag` を import し、`characterPartListWiring` を注入（`createRowDrag`・`getMode`＝`characterInputTracker.getMode()`・`selectSelectTool`・`isDragging`・`readCtrlModifier`）して作った。`characterPartDrag.isOtherDragging`・`characterShortcutActions` の `isDragging`・`isCancelableDrag`・`cancel` に一覧の行のドラッグを足し、直前のコメントと右の列の生成の直前のコメントを今の形に直した。
*   自動テストは置かない。`node --test` 全件合格（fail 0）、`check-rules` 合格。

### タスク12: JSDocの記載漏れの確認と作業レポートの完成
*   新しい `.js` 7本（`CharacterPartSelection`・`CharacterPartSelectRules`・`CharacterPartEditRules`・`CharacterPartListRules`・`CharacterPartListPanel`・`CharacterPartListWiring`・`CharacterPartOverlayRenderer`）の先頭の責務定義を確かめた。`node tools/check-rules.js`（jsdoc・header を含む）は違反 0 件、`node --test` は 7432 件合格（fail 0）。JSDoc の不足は見つからず、ソースは変えていない。
*   4章のタスク1〜11の欄がそろっていること、2章「開発資料の更新予定」にタスク1〜11で分かった影響（`edit/` 内の import・`wiring/` の生成の注入・責務の持ち主の新しい2行と変換の行の括弧・タスク11の `palette/`・`wiring/` の一覧と右の列のパネルの枚数）が入っていて、足し漏れが無いことを確かめた。追記は無し。
*   テストプレイで確かめることの一覧（まとめ）：
    *   選ぶ：クリック・`Shift`＋クリック・空白で全解除・範囲選択（`Shift` で足す。印だけのパーツにも当たる・切り抜きで見えない所の図形にも当たる）・選んでいないパーツを引くと押した時点で選んで動く・`Shift` で押した未選択パーツは離した後のクリックで足す。
    *   動かす：`Shift`（横・縦・斜め45°）・`Ctrl`（丸めを止める）・3px までは動かない・まとめて動かしたとき位置関係が変わらない・`Alt` の複製とカーソルの形・離して1件で取り消せる・矢印キー（1px・`Shift` で10px・続けて1件）・隠したパーツは動かない。
    *   キー・メニュー：`Ctrl`＋`A`・`Ctrl`＋`I`・`Ctrl`＋`D`（元のすぐ手前）・`Delete`・`Backspace`・`Home`・`PageUp`・`PageDown`・`End`・`Esc`・編集メニューの押せる/押せない。
    *   表示：選択の枠・ホバーの強調（印だけのパーツの薄い青の縁取りの色が出ること）・ステータスバーの `W:`・`H:`（印だけのパーツは大きさ0で入る）・取り消しで選択も戻る。
    *   「パーツ」のパネル：手前が上・目・名前・元のキャンバスが無い印・押す・`Ctrl`・`Shift`・画面と一覧の選択が同じ・画面で選んだ行へスクロール・行を引いて並べ替え（選んでいる全部・線・`Esc`）・目で隠すと画面で選べない・名前の変更と空にして戻す・元のキャンバスの名前を変えると出る名前が変わる・一番下のパネルの余りの高さと「キャンバス」のパネルの5行。

### タスク13: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   1章「表で照らせない、判断の要る向き」：`edit/` 内の import の項に「`CharacterPartEditor` が `CharacterPartEditRules` を、`CharacterPartEditRules` が `ShapeOrderRules` を import する形」を足した。`wiring/` の生成の項に「`CharacterPartListWiring` は `main.js` が注入する生成の関数で `ItemListRowDrag` を持つ」を足した。`import-rules` の表は変えていない。`palette/`・`wiring/` のファイルの一覧や右の列のパネルの枚数を書いた箇所は資料に無く、直す所は無かった。
*   2章「責務の持ち主」：パーツの選択（`CharacterPartSelection`）と、パーツを引いている間の並び（`CharacterPartEditor` の動かす手順）の2行を足し、パーツの変換の行の括弧を「描く・当たり・範囲の当たり・外枠・選択の枠・印の位置はその結果を使う」にした。3章は変更なし。
*   `node tools/check-rules.js` の結果は最終報告に記載。

### 通しの監査の修正
*   `PROJECT_ARCHITECTURE.md` 2章の「パーツを引いている間の並び」の行の末尾の括弧「（中身へ書くのは離したとき・中断したときの1回）」を消した（`CharacterPartEditor` の JSDoc と重複のため）。
*   `js/edit/CharacterPartEditor.js`：識別子を発行する処理（使用済みの `Set` を作り `#issuePartId` を呼んで `used.add`）を private の `#createIdIssuer(parts)`（JSDoc付き）にまとめ、`duplicateSelected` と `beginPartMove` から呼ぶ形にした。動きは変えていない。

### テストプレイ
*   2026-12-17、発注者がテストプレイを行い、OKの回答（テストプレイ後の修正なし）。

## 5. 懸念事項・要確認ポイント
* **REQ の前提とソースの食い違い（要確認・設計は要件2に従った）**：REQ【前提】は「選んでいないもの（図形）を引くとそれを選んで動く」とするが、今の `PressActionRules.resolvePressAction` は選択集合外の本体で `null` を返し、JSDoc にも「選択集合外の図形を押してそのままドラッグして動かすことはできず、先にクリックで選ぶ」とある（テスト `PressActionRules.test.js`「本体が選択集合外ならnull」）。パーツは要件2の明記に従い「`Shift` なしで押した時点でそれだけを選んで動かす」にし、ベクターエディタは変えない（「ベクターエディタを変えない」）。ベクターエディタも同じにしたいなら、別の作業で決めてほしい。
* **`Ctrl`＋`D` の入る所**：ベクターエディタは選んだまとまりを最後のまとまりのすぐ上へまとめて入れるが、要件3の「元のパーツのすぐ手前に入る」に従い、パーツは1つずつ元のすぐ手前に入れる（`Alt`＋ドラッグも同じ）。
* **閾値の値の写し**：引く・範囲選択の閾値 3px は `InputTracker` の `DRAG_START_THRESHOLD`（export していない・状態を持つクラスの中）と同じ値を `CharacterInputTracker` に定数で置く（JSDoc に同じ値と書く）。1か所にしたいなら、別の作業で規則のファイルへ移す。
* **範囲選択と切り抜き**：ベクターエディタの範囲選択は図形ごとの輪郭で、切り抜きで見えていない所の図形の輪郭でも当たる（`ClipGroupRules` の「範囲選択・選択の外枠・`bounds`は図形全部の形のまま」）。パーツも同じにした（見えていない所に矩形を掛けても選ばれる）。テストプレイで違和感があれば知らせてほしい。
* **カーソルの形の `Alt`**：ベクターエディタはキーだけの変化でもカーソルを当て直す（`ModifierKeyTracker`）が、パーツは次の `mousemove` で替わる（キャラクターエディタの入力にキーの購読を足さない）。
* **ホバーの線の太さ**：ホバーは図形の `drawHover`（ベクターエディタと同じ見た目）をパーツの変換の中で描く。次の作業で変換に倍率が入ると線の太さも倍率を受けるので、そのときに `drawHover` へ渡す倍率を直す（レンダラーの JSDoc に書く）。
* **大きさの表示と印だけのパーツ**：`computePartsBounds` は印だけのパーツ（`empty`・`missing`）を原点の点（大きさ0）として和に入れるので、ステータスバーの `W:`・`H:` もその値になる（印の四角の大きさは入らない）。設計は変えない。テストプレイで確かめてもらう候補。
* **一覧のホバー**：図形の一覧は行にカーソルを置くとキャンバスの図形を強調するが、REQ に無いのでパーツの一覧には置かない。
* **目の `Alt`**：その行だけの表示は今回やらないので、目の `Alt`＋クリックも表示の切り替えにする。
* **名前の欄をそのまま確定**：名前を付けていないパーツの欄を開いて変えずに確定したとき、名前を固定せず元のキャンバスの名前に付いていく形のままにする（`renamePart` の決まり）。元のキャンバスと同じ名前を固定したいときはできない。
* **選択とツール**：すべて選択・選択の反転は、キャンバス移動のツールでは先に選択のツールへ替える（ベクターエディタの `ensureSelectMode` と同じ）。
* **関係する範囲の外で読んだもの（読んだ範囲と理由）**：`js/core/PointHitRules.js`（全体。`findPartAt` が使う `classifyPointHit` と、選んでいる物の輪郭を先にする順を合わせるため）、`js/core/CursorSceneRules.js`（場面の一覧と選択のモードの場面の決め方。カーソルの規則へ渡す形を決めるため）、`js/core/InputModes.js`（`InputState` の値の確認）、`js/core/ItemPlaceRules.js`（先頭と `PLACE_KIND`。行のドラッグの場所の値）、`js/core/ClipGroupRules.js`（先頭の決まりのコメント。範囲選択と切り抜きの決まり）、`js/edit/ShapeExtentReader.js`（線を含まない外枠の照会があるか）、`js/shapes/Rect.js`（`intersectsRect`・`createTransformed`・`drawHover` の契約）、`js/core/CanvasArtRules.js`・`js/core/CanvasArtCache.js`・`js/edit/CharacterLibrary.js`（前の作業のファイル。控えの形と自動保存の予約の仕方）、`js/wiring/MenuBarWiring.js`（`commands` の検査の箇所だけ）、`tools/check-rules.js`（先頭。import の表を各タスクで通すため）、`test/core/KeyboardShortcuts.keydown.test.js`・`test/core/MenuItemRules.test.js`・`test/core/CharacterMenuItemRules.test.js`・`test/edit/CharacterPartEditor.test.js`（直すテストの範囲）。
* **（タスク6）`describeEditState` の操作名**：`edit/CharacterPartEditor` は import の表の都合で `ShapeOrderOperation` を import できないため、`canReorder` のキー・`describeEditState` 内の操作名は値の文字列（`bringToFront` など）を直に書いている。`ShapeOrderOperation` の値を変えるときはここも直す。
* **（タスク6）隠したパーツの扱い**：複製・削除・重なり順は選んでいる全部（隠した物も）が対象。表示の切り替え・名前・並びの適用は選択を変えない。削除だけ選択を空にする。
* **タスク7：動かしている間の undo/redo・他の変更**：動かしている間は `canPlace()` を `null` にして変更を受け付けず、`undo`・`redo` は `true` を返して何もしない（引く途中の `beginEdit` を壊さないため）。呼び出し側（タスク9の入力）は、中断（`blur`・ツール切り替え）で必ず `endPartMove()` を呼ぶこと。
* **タスク7：複製は動かせるパーツだけ**：`Alt` の複製は選んでいて表示しているパーツだけを写し、隠したパーツは写さない（複製後は写しだけが選ばれる）。`Ctrl`＋`D` は隠したパーツも写す（設計どおり）。
* **タスク7：引く間に名前の控えが変わった場合**：`endPartMove` は引く間の並びを書く直前に `#withSyncedNames` を通すので、引く間にキャンバスの名前が変わっても控えは最新に合う。
* **（タスク8）`--color-part-mark-hover` の値**：`color-mix(...)` の文字列のまま `getPropertyValue` で読んで canvas の `strokeStyle` に渡す（ブラウザが解釈する前提。ブラウザで色が出ること＝印だけのパーツ（`empty`・`missing`）にカーソルを置いたときの縁取りが薄い青で出ることを、タスク9の後に目視で確かめてほしい）。選ぶ操作が無いこのタスクの時点では、置いた直後のパーツの枠と、ステータスバーの `W:`・`H:` で確かめられる。
* **（タスク9）ドラッグの種類は押した時点で決まる**：ベクターエディタの `#beginLeftDrag` と同じく、押した時点で `#dragKind`（`move`・`marquee`）が決まり、閾値までは何も動かさない（`isLeftDragging()` は押した時点から真）。`beginPartMove` が偽（動かせるパーツが無い・受け付けない）のときは、以後の移動で何もしない。
* **（タスク9）離したあとのホバー**：ドラッグを終えたとき、離した位置がキャンバス上なら当たりを求め直してホバーとカーソルの形を当てる（次の `mousemove` を待たない）。キャンバスの外なら控えを捨てるだけ。
* **（タスク9）目視で確かめてほしい箇所**：選んでいないパーツを引く（押した時点で選ばれる）・`Shift` で押した未選択パーツは動かさず離した後のclickで足す・`Alt` の複製とカーソルの形・範囲選択で印だけのパーツ（`empty`・`missing`）に当たること・`Ctrl`・`Shift` の丸め／向きの限定・ホバーの強調（印だけは薄い青の縁取り。タスク8の確認もここ）。
* **キーの `Backspace`**：`Delete` と同じエントリ（`deleteSelection`）なのでキャラクターエディタでも `Backspace` で消える。選択が無いと `deleteSelected()` は `false`＝受理せず、ブラウザ標準の動きを妨げない。目視確認：キャラクター名の欄などの入力欄にフォーカスがあるときは `KeyboardShortcuts` が受けない（既存の扱い）。
* **（タスク11）一覧の見た目は目視で確かめる**：「パーツ」のパネルは一番下のパネルで一覧が `.item-list`（`flex: 1 1 0`）。上の「キャンバス」のパネルは初期の5行（`.canvas-list`）になった。元のキャンバスが無い印は赤い `!`（`::before` の文字）。
* **（タスク11）`isDragging` の渡し方**：`CharacterPartListWiring` へ渡す `isDragging` は一覧の行のドラッグ自身を含めない（`characterInputTracker.isDragging() || characterSidePanelWiring.isDragging() || characterPartDrag.isActive()`）。含めるとドラッグ中の自分の押下判定が詰まるため。メニュー・キーの `characterShortcutActions.isDragging` は行のドラッグを含める。
* **（タスク11）`resolveRowPressAction` の `isPicking`**：キャラクターエディタにスポイトは無いので常に `false`。
* **（タスク11）パネルを開いた直後の表示**：生成の直後に `sync()` は呼ばず、`partEditor`・`selection`・`artCache`・`characterLibrary` の通知で描く（図形の一覧と同じ）。起動時にパーツが無ければ空のまま。
* **テストプレイで確かめること（タスク11）**：手前が上・目・名前・無い印・押す・`Ctrl`・`Shift`・画面と一覧の選択が同じ・画面で選んだ行へスクロール・行を引いて並べ替え（選んでいる全部・線・`Esc`）・目で隠すと画面で選べない・名前の変更と空にして戻す・元のキャンバスの名前を変えると出る名前が変わる。
