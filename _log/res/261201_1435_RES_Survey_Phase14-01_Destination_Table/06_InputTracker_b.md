# 06_InputTracker_b.md の行き先の表

* 元の資料: `./_doc/arch/06_InputTracker.md`
* 覆う行の範囲: 44〜66行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 06-501 | 44「**修飾キー**（Phase 07-04）」 | 修飾キーの項の見出しに付いたPhase番号 | 消す:経緯 | | | |
| 06-502 | 44「モジュール関数`hasCtrlModifier(event)`」 | `hasCtrlModifier(event)`はモジュール関数で、`ctrlKey`か`metaKey`が真ならtrueを返す | 消す:ソース | `js/core/InputTracker.js` `hasCtrlModifier` | | |
| 06-503 | 44「**Phase 07-05でexportした**」 | `hasCtrlModifier`をexportした時期 | 消す:経緯 | | | |
| 06-504 | 44「**マウスのイベントの`Ctrl`（`⌘`を含む）の読み取りはこの関数に寄せ」 | マウスのイベントのCtrl（⌘を含む）の読み取りは`hasCtrlModifier`に寄せ、二重に書かない。`main.js`が`CanvasCursorTracker`へ注入する | 残す:2章 | `js/core/InputTracker.js` `hasCtrlModifier` | PROJECT_ARCHITECTURE.md:830・02_main.md:47・24_CanvasCursorTracker.md:3 | |
| 06-505 | 44「キーボードの`Ctrl`は`hasCtrlModifier`を使わず別に読む」 | キーボードのCtrlは`hasCtrlModifier`を使わず別に読む。`KeyboardShortcuts`は同じ式、`AltKeyGuard`は`ctrlKey`だけを見る | 消す:ソース | `js/core/KeyboardShortcuts.js` `findBinding`（コード。`ctrlKey`か`metaKey`の式）・`js/core/AltKeyGuard.js` `AltKeyGuard`（JSDoc。`event.ctrlKey`だけを見る） | PROJECT_ARCHITECTURE.md:830 | |
| 06-506 | 44「修飾キーの読み取りは、規則の関数へ渡すこと」 | 修飾キーの読み取りは、規則の関数へ渡す・Altで複製を呼ぶか決める・Ctrlの間は吸い付きの照会を省く・Shiftで線の向きを限定するか決める・拡大縮小でShift/Alt/Ctrlを規則へ渡す・回転でShiftだけを規則へ渡すことにだけ使う | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（先頭の責務定義とクラスのJSDoc。`#applyRotateUpdate`のJSDocに`snapToStep`） | | |
| 06-507 | 44「Phase 10-02。`Alt`」 | 回転のShiftの読み取りを足したPhase | 消す:経緯 | | | |
| 06-508 | 44「`InputTracker.js`先頭の責務定義。「規則の関数へ渡すだけ」ではない」 | 修飾キーの読み取りは規則へ渡すだけではなく、Altと吸い付きの照会の省略とShiftによる向きの限定の有無の決定がある | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（先頭の責務定義） | | |
| 06-509 | 44「`Ctrl`＝`handleClick`の`click`イベントと範囲選択の終了のイベント」 | Ctrlは`click`イベントと範囲選択の終了のイベント（通常`mouseup`、取りこぼし時`mousemove`）で見る（確定の時点。選択の規則へ渡す） | 消す:ソース | `js/core/InputTracker.js` `handleClick`・`#commitMarquee`・`#onLeftDragEnd`（JSDoc） | | |
| 06-510 | 44「Phase 07-05でスナップの一時無効」 | Ctrlを見る時点が増えたPhase | 消す:経緯 | | | |
| 06-511 | 44「図形作成の描き始めの`click`、描いている途中」 | Ctrlを見る時点：図形作成の描き始めのclick、描いている途中・図形作成モードのIDLEのmousemove、ドラッグの追従のたびのイベント（mousemove・ドラッグ中のwheel） | 消す:ソース | `js/core/InputTracker.js` `handleClick`・`handleMouseMove`・`#applyLeftDragUpdate`・`handleWheel`（JSDoc） | | |
| 06-512 | 44「`Shift`＝本体ドラッグの追従のたびのイベント」 | Shiftは本体ドラッグの追従のたびのイベント（mousemove・ドラッグ中のwheelのshiftKey）で読み、キーの購読は足さない | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate`（JSDoc） | | |
| 06-513 | 44「拡大縮小のドラッグの追従のたびのイベント（比率を保つ」 | 拡大縮小のドラッグでは追従のたびのイベントで、Shift＝比率を保つ・Alt＝外枠の中心を動かさない・Ctrl＝丸めないを読む | 消す:ソース | `js/core/InputTracker.js` `#applyScaleUpdate`（JSDoc） | | |
| 06-514 | 44「いずれも押した・離しただけでは切り替わらず次の追従で変わる」 | 拡大縮小のShift・Alt・Ctrlは、押した・離しただけでは切り替わらず、次の追従のイベントで変わる | 移す:JSDoc | `js/core/InputTracker.js` `#applyScaleUpdate` | | |
| 06-515 | 44「Phase 10-01。3章25.」 | 拡大縮小の修飾キーを足したPhase | 消す:経緯 | | | |
| 06-516 | 44「回転のドラッグの追従のたびのイベント（15°刻み。」 | 回転のドラッグでは追従のたびのイベントでShiftを読み、15°刻みにする | 消す:ソース | `js/core/InputTracker.js` `#applyRotateUpdate`（JSDoc） | | |
| 06-517 | 44「Phase 10-02。3章26.」 | 回転の修飾キーを足したPhase | 消す:経緯 | | | |
| 06-518 | 44「直線・曲線のツールで線を引いている途中の付いてくる線の先を決める」 | 線を引いている途中の付いてくる線の先は、mousemoveのshiftKeyで最後の点を基準に限定して丸める。吸い付けば端点の座標が優先で、Ctrlの間は吸い付きもスナップも働かず限定だけ働く | 消す:ソース | `js/core/InputTracker.js` `#resolveDrawnLineEnd`・`handleMouseMove`（JSDoc） | | |
| 06-519 | 44「2026-11-18。3章22.」 | 線の向きの限定を足した日付 | 消す:経緯 | | | |
| 06-520 | 44「`InputTracker.js`先頭の責務定義・3章3.・16.・17.と揃えてある」 | この項の記述が先頭の責務定義と3章の各節と揃えてあるという資料内の注記 | 保留 | 資料そのものの整合の注記で、冒頭の記載基準に当たらない。経緯とも決めきれないため、重なりの解決後に設計側が決める | | |
| 06-521 | 44「`Alt`＝押した時点（`handleMouseDown`の`event.altKey`」 | Altは押した時点（`handleMouseDown`の`event.altKey`、`#beginMoveSelection`の1か所）で読み、本体ドラッグの複製の判定に使う。拡大縮小のAltは追従のたびに読む別の用途 | 消す:ソース | `js/core/InputTracker.js` `#beginMoveSelection`・`#duplicateOnMove`（JSDoc） | PROJECT_ARCHITECTURE.md:563 | |
| 06-522 | 44「選択モードの`handleMouseDown`の押下時の分岐の表は`Ctrl`で変えない」 | 選択モードの押下時の分岐の表はCtrlで変えない | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown`（JSDoc） | | |
| 06-523 | 44「**頂点の選択モードの押下は、選ばれていない頂点を押したときに」 | 頂点の選択モードの押下は、選ばれていない頂点を押したときに何も始めないかの判定にだけCtrlを使う | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown`（JSDoc (5a)） | | |
| 06-524 | 44「Phase 08-02b。」 | 頂点の選択モードのCtrlを足したPhase | 消す:経緯 | | | |
| 06-525 | 44「頂点の選択モードのクリックと範囲選択の確定でも`Ctrl`を見る」 | 頂点の選択モードのクリックと範囲選択の確定でもCtrlを見る | 消す:ソース | `js/core/InputTracker.js` `handleClick`・`#commitMarquee`（JSDoc） | | |
| 06-526 | 44「ホバー・カーソルも`Ctrl`で変えない」 | ホバー・カーソルの形はCtrlで変えない | 移す:JSDoc | `js/core/InputTracker.js` `handleMouseMove` | | |
| 06-527 | 45「**選択の規則の呼び出し**：`handleClick`（選択モード」 | `handleClick`（選択モード。ハンドルの上は何もしない）は`resolveUserClickSelection(選択中のid, hit.bodyId, hasCtrlModifier(event))`を呼ぶ | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc） | PROJECT_ARCHITECTURE.md:558 | |
| 06-528 | 45「（Phase 11-03で`resolveClickSelection`から替えた」 | `resolveClickSelection`から替えたPhaseと、もう呼ばれないこと | 消す:経緯 | | | |
| 06-529 | 45「`#commitMarquee`は」 | `#commitMarquee`は`intersectsRect`で求めたidを`resolveMarqueeSelection`へ渡し、結果を`#applySelectionChange`が`model.setSelectionByUser`へ受け渡すだけで判定を持たない | 消す:ソース | `js/core/InputTracker.js` `#commitMarquee`・`#applySelectionChange`（JSDoc） | PROJECT_ARCHITECTURE.md:557 | |
| 06-530 | 45「判定を持たない。Phase 11-03。」 | 入口を替えたPhase | 消す:経緯 | | | |
| 06-531 | 45「利用者が選ぶ・外す操作の入口で、空になれば描き込む先も外れる」 | `model.setSelectionByUser`は利用者が選ぶ・外す操作の入口で、空になれば描き込む先も外れる | 消す:ソース | `js/core/InputTracker.js` `#applySelectionChange`・`handleClick`（JSDoc）、`js/core/VectorModel.js` `setSelectionByUser`（JSDoc） | | |
| 06-532 | 45「**Phase 11-04aで第2引数`additive`を足した**」 | 第2引数`additive`を足したPhase | 消す:経緯 | | | |
| 06-533 | 45「4つの呼び出し（選択モードのクリック・範囲選択」 | `#applySelectionChange`の4つの呼び出しは、選択の規則へ渡しているCtrlの値をそのまま第2引数`additive`に渡す。フォルダを選んでいる状態の選び直し／足しただけの区別のためで、`InputTracker`は判定を持たない | 消す:ソース | `js/core/InputTracker.js` `#applySelectionChange`（JSDoc）、`js/core/VectorModel.js` `setSelectionByUser`（JSDoc。`resolveGroupCandidates`） | PROJECT_ARCHITECTURE.md:559 | |
| 06-534 | 45「`Esc`の(4)は引数なし（選び直し）」 | `Esc`の(4)は`setSelectionByUser([])`を引数なし（選び直し）で呼ぶ | 消す:ソース | `js/core/InputTracker.js` `cancelDraftOrClearSelection`（コード。JSDoc (4)） | | |
| 06-535 | 45「`handleClick`の作成モードの確定」 | 作成モードの確定（`commitDraft`）は`{ atInsertTarget: true }`を渡し、描き込む先（行の上・フォルダの中の一番上・一番下。無ければ末尾）へ入れる | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc） | | |
| 06-536 | 45「Phase 11-04bで描き込む先が3」 | 描き込む先が3つの形になったPhaseと、`InputTracker`のコードを変えていないこと | 消す:経緯 | | | |
| 06-537 | 45「`InputTracker`は`SelectionRules`・`MoveDirectionRules`をimportする」 | `InputTracker`は`SelectionRules`・`MoveDirectionRules`を`core/`内からimportする | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（コード。import の並び） | | |
| 06-538 | 46「**第7引数`inputAssist`**（typedef`InputAssist`」 | 第7引数`inputAssist`はtypedef`InputAssist`で、既定は`NO_INPUT_ASSIST`。実体は`main.js`が注入し、`InputTracker`は`edit/`をimportしない | 消す:ソース | `js/core/InputTracker.js` `InputAssist`・`NO_INPUT_ASSIST`（JSDoc） | | |
| 06-539 | 46「項目ごとに、関数でなければ既定へ置き換える」 | 項目ごとに、関数でなければ既定へ置き換える。省略は正当なため`console.warn`は出さない | 消す:ソース | `js/core/InputTracker.js` `InputAssist`（JSDoc）・`InputTracker`のコンストラクタ（JSDoc） | | |
| 06-540 | 46「既存の6つの引数の意味・省略時の動き」 | 既存の6つの引数の意味・省略時の動きは変えない | 消す:経緯 | | | |
| 06-541 | 46「項目は10つ（Phase 12」 | `InputAssist`の項目は10つ | 消す:ソース | `js/core/InputTracker.js` `InputAssist`（コード。項目の並び） | | |
| 06-542 | 46「（Phase 12-01で3つ足した）」 | 項目を3つ足したPhase | 消す:経緯 | | | |
| 06-543 | 46「`duplicateSelection(): void`」 | `duplicateSelection`は選択中の図形を同じ位置に複製して複製だけを選択する。開いている編集操作の中で呼ばれ、記録しない。既定は何もしない | 消す:ソース | `js/core/InputTracker.js` `InputAssist`（JSDoc `duplicateSelection`） | PROJECT_ARCHITECTURE.md:563 | |
| 06-544 | 46「`isPickingShape(): boolean`」 | `isPickingShape`はクリックした図形を外へ渡す待ち受け中かの照会。既定は常に偽 | 消す:ソース | `js/core/InputTracker.js` `InputAssist`（JSDoc `isPickingShape`） | PROJECT_ARCHITECTURE.md:564 | |
| 06-545 | 46「`pickShape(shapeId): void`」 | `pickShape`は待ち受け中にクリックした図形のidを渡す | 消す:ソース | `js/core/InputTracker.js` `InputAssist`（JSDoc `pickShape`） | PROJECT_ARCHITECTURE.md:564 | |
| 06-546 | 46「`getUnitSnapStep(): number\|null`」 | `getUnitSnapStep`はスナップの今効いている刻みの照会（`null`＝丸めない）。追従・クリックのたびに呼び、戻り値は検証せず`UnitSnapRules`の関数へ渡す（正の有限の数値以外は丸めない）。既定は常に`null`。実体は`main.js`が`unitSnapSettings.getActiveStep()`を注入する | 消す:ソース | `js/core/InputTracker.js` `InputAssist`（JSDoc `getUnitSnapStep`）・`js/main.js` `inputTracker`（コード。注入の式） | PROJECT_ARCHITECTURE.md:562 | |
| 06-547 | 46「（Phase 07-05。スナップの今」 | `getUnitSnapStep`を足したPhase | 消す:経緯 | | | |
| 06-548 | 46「（省略時は丸めない＝今と同じ動き）」 | 省略時の動きが今までと同じであるという比較 | 消す:経緯 | | | |
| 06-549 | 46「`getSelectionFrameBounds(): {minX」 | `getSelectionFrameBounds`は選択中で変えられる図形全体の線を含まない外枠の照会（`null`＝外枠のハンドルなし）。戻り値は検証せず規則へ渡す。既定は常に`null`。実体は`main.js`が`shapeExtentReader.getSelectedGeometryBounds()`を注入する | 消す:ソース | `js/core/InputTracker.js` `InputAssist`（JSDoc `getSelectionFrameBounds`）・`js/main.js` `inputTracker`（コード。注入の式） | | |
| 06-550 | 46「Phase 10-01。選択中で変え」 | `getSelectionFrameBounds`を足したPhase | 消す:経緯 | | | |
| 06-551 | 46「`getReferencePoint(): string\|null`」 | `getReferencePoint`は基準点の名前の照会。回転のドラッグの押下（`#beginRotateSelection`）で1回だけ呼び、戻り値は検証せず`computeRotationCenter`へ渡す。既定は常に`null`＝外枠の中心。実体は`main.js`が`transformInputSettings.getReferencePoint()`を注入する | 消す:ソース | `js/core/InputTracker.js` `InputAssist`（JSDoc `getReferencePoint`）・`#beginRotateSelection`・`js/main.js` `inputTracker`（コード。注入の式） | PROJECT_ARCHITECTURE.md:385 | |
| 06-552 | 46「Phase 10-03。基準点の名前」 | `getReferencePoint`を足したPhase | 消す:経緯 | | | |
| 06-553 | 46「`InputTracker`は`TransformInputSettings`・基準点の名前の意味を知らず」 | `InputTracker`は`TransformInputSettings`・基準点の名前の意味を知らず、位置の求め方を持たない | 消す:ソース | `js/main.js` `inputTracker`（注入のコメント。「InputTrackerは設定を知らない」）・`js/core/InputTracker.js` `#beginRotateSelection`（コード。`computeRotationCenter`へ渡すだけ） | | |
| 06-554 | 46「拡大縮小の経路は基準点を使わない」 | 拡大縮小の経路は基準点を使わない | 移す:JSDoc | `js/core/InputTracker.js` `InputAssist`（`getReferencePoint`の項目） | | |
| 06-555 | 46「`deleteSelectedItems(): void`」 | `deleteSelectedItems`は選んでいる図形・フォルダの削除の実体で、`deleteSelection()`が受理した後に1回だけ呼ぶ。既定は何もしない。実体は`main.js`が`groupEditor.removeSelection()`を注入し、履歴の記録・削除は`GroupEditor`が行い、`InputTracker`は記録先も`model.deleteShapes`も呼ばない | 消す:ソース | `js/core/InputTracker.js` `InputAssist`（JSDoc `deleteSelectedItems`）・`deleteSelection`（JSDoc）、`js/edit/GroupEditor.js` `removeSelection`（JSDoc） | PROJECT_ARCHITECTURE.md:559 | |
| 06-556 | 46「Phase 11-04a。選んでいる図形」 | `deleteSelectedItems`を足したPhase | 消す:経緯 | | | |
| 06-557 | 46「`insertVertexAt(shapeId, point, tolerance): boolean」 | `insertVertexAt`は図形の区間の上の`point`に点を足す実体で、`handleDoubleClick`が規則の許可を得た後に1回だけ呼ぶ。`tolerance`は`#getWorldHitTolerance()`。既定は`false`。実体は`main.js`が`pathVertexEditor.insertAt`を注入する | 消す:ソース | `js/core/InputTracker.js` `InputAssist`（JSDoc `insertVertexAt`）・`handleDoubleClick`（JSDoc）・`js/main.js` `inputTracker`（コード。注入の式） | PROJECT_ARCHITECTURE.md:560 | |
| 06-558 | 46「Phase 12-01。図形の区間の上の」 | `insertVertexAt`を足したPhase | 消す:経緯 | | | |
| 06-559 | 46「`hasRemovableVertices(): boolean」 | `hasRemovableVertices`は選んでいる点を消せるかの照会。既定は`false`。実体は`main.js`が`pathVertexEditor.canRemoveSelectedVertices()`を注入する | 消す:ソース | `js/core/InputTracker.js` `InputAssist`（JSDoc `hasRemovableVertices`）・`js/main.js` `inputTracker`（コード。注入の式） | PROJECT_ARCHITECTURE.md:560 | |
| 06-560 | 46「Phase 12-01。選んでいる点を消せるか」 | `hasRemovableVertices`を足したPhase | 消す:経緯 | | | |
| 06-561 | 46「`removeSelectedVertices(): boolean」 | `removeSelectedVertices`は選んでいる点を消す実体で、`deleteSelectionOrVertices()`が受理した後に1回だけ呼ぶ。既定は`false`。実体は`main.js`が`pathVertexEditor.removeSelectedVertices()`を注入し、履歴の記録は`PathVertexEditor`が挟み、`InputTracker`は記録先を呼ばない | 消す:ソース | `js/core/InputTracker.js` `InputAssist`（JSDoc `removeSelectedVertices`）・`js/main.js` `inputTracker`（コード。注入の式） | PROJECT_ARCHITECTURE.md:560 | |
| 06-562 | 46「Phase 12-01。選んでいる点を消す実体」 | `removeSelectedVertices`を足したPhase | 消す:経緯 | | | |
| 06-563 | 47「**削除の受理（Phase 11-04a）**」 | 削除の受理の項の見出しに付いたPhase番号 | 消す:経緯 | | | |
| 06-564 | 47「`deleteSelection()`は受理条件」 | `deleteSelection()`の受理条件は「選択モード かつ IDLE状態 かつ ドラッグ中でない かつ 消えるものが1つ以上（`model.hasRemovableSelection()`。選択が空、または隠れている・ロックされているものだけなら受理しない）」 | 消す:ソース | `js/core/InputTracker.js` `canDeleteSelection`（JSDoc）・`deleteSelection`（JSDoc） | PROJECT_ARCHITECTURE.md:559・06_InputTracker.md:47「公開の照会`canDeleteSelection()`」 | |
| 06-565 | 47「かつ 図形の選択かフォルダの選択」 | 以前の受理条件（図形の選択かフォルダの選択が1つ以上）で、後に置き換わったもの | 消す:経緯 | | | |
| 06-566 | 47「Phase 11-05から最後の条件は」 | 最後の条件を置き換えたPhase | 消す:経緯 | | | |
| 06-567 | 47「を内部でだけ判定し」 | 受理条件は内部でだけ判定し、呼び出し側で重複判定しない | 消す:ソース | `js/core/InputTracker.js` `deleteSelection`（JSDoc） | 06_InputTracker.md:47「公開の照会`canDeleteSelection()`」 | |
| 06-568 | 47「（ほかの条件は従来どおり。」 | ほかの条件は従来どおりという比較 | 消す:経緯 | | | |
| 06-569 | 47「受理したら補助`deleteSel」 | 受理したら補助`deleteSelectedItems()`を呼んで`true`を返すだけ | 消す:ソース | `js/core/InputTracker.js` `deleteSelection`（JSDoc） | PROJECT_ARCHITECTURE.md:559 | |
| 06-570 | 47「メニューの「削除」・`Delete`/`Backspace`・切り取りの唯一の削除経路である」 | メニューの「削除」・`Delete`/`Backspace`・切り取りの、図形・フォルダの唯一の削除経路は`deleteSelection()` | 消す:ソース | `js/core/InputTracker.js` `deleteSelection`（JSDoc） | PROJECT_ARCHITECTURE.md:559 | |
| 06-571 | 47「切り取りは、Phase 11-04aでは」 | 切り取りが以前は空のフォルダだけの選択で何もしなかったこと | 消す:経緯 | | | |
| 06-572 | 47「変えられる空のフォルダは写して消える」 | 変えられる空のフォルダは切り取りで写して消える。何を消す・写すかは`resolveRemoval`が決め、`ClipboardController`は切り取り・Alt+ドラッグの複製だけがその結果の写しを使う | 消す:ソース | `js/core/RemovalRules.js` `resolveRemoval`・`splitUnit`（JSDoc）、`js/edit/ClipboardController.js` `#pickRemovable`（JSDoc） | | |
| 06-573 | 47「受理条件の判定は公開の照会`canDeleteSelection()`の1か所」 | 受理条件の判定は公開の照会`canDeleteSelection()`の1か所だけで行う（状態・選択・記録先を変えない）。`deleteSelection()`はその結果で受理を決める | 残す:2章 | `js/core/InputTracker.js` `canDeleteSelection` | PROJECT_ARCHITECTURE.md:559・06_InputTracker.md:47「`deleteSelection()`は受理条件」・06_InputTracker.md:47「を内部でだけ判定し」 | |
| 06-574 | 47「`main.js`は`canDeleteSelection()`を`ClipboardController`へ注入し」 | `main.js`は`canDeleteSelection()`を`ClipboardController`へ注入し、切り取りの押せる/押せないに使う（`canCut()`） | 消す:ソース | `js/edit/ClipboardController.js` `canCut`（JSDoc）・`#canDeleteSelection`・`js/main.js`（コード。注入の式） | | |
| 06-575 | 48「**ダブルクリックと頂点の削除の入口（Phase 12-01。3章29.・3章3.）**」 | ダブルクリックと頂点の削除の入口の見出しに付いたPhase番号 | 消す:経緯 | | | |
| 06-576 | 48「`InputTracker`は計算・判定を持たず」 | ダブルクリックと頂点の削除の入口で、`InputTracker`は計算・判定を持たず、`VertexEditRules`の呼び出しと注入された補助への受け渡しだけを持つ | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc）・`handleDoubleClick`（JSDoc） | PROJECT_ARCHITECTURE.md:560 | |
| 06-577 | 49「**`dblclick`と`handleDoubleClick(event)`**」 | コンストラクタでキャンバスの`dblclick`を購読する。`handleDoubleClick`はワールド座標を求め、`#classifyPoint`の結果と状態を`resolveDoubleClickInsertTarget`へ渡し、図形のidが返ったときだけ`insertVertexAt`を呼ぶ。修飾キーは見ない | 消す:ソース | `js/core/InputTracker.js` `handleDoubleClick`（JSDoc）・`InputTracker`のコンストラクタ（コード。`dblclick`の購読） | PROJECT_ARCHITECTURE.md:560 | |
| 06-578 | 49「点を足した後に`#updateCursor」 | 点を足した後に`#updateCursor`を呼ばず、カーソルの形は次にマウスを動かすまで前のまま | 移す:JSDoc | `js/core/InputTracker.js` `handleDoubleClick` | | |
| 06-579 | 50「**`#lastClickSuppressed`**：非公開のフィールド」 | `#lastClickSuppressed`は非公開のフィールドで、`handleClick`冒頭の`consumeSuppressedClick()`の結果を覚え、`handleDoubleClick`が規則へ渡すだけに使う（2回目のクリックが抑止されたときは点を足さない） | 消す:ソース | `js/core/InputTracker.js` `#lastClickSuppressed`（JSDoc） | PROJECT_ARCHITECTURE.md:560 | |
| 06-580 | 50「（Phase 12-01で足した唯一の状態）」 | `#lastClickSuppressed`を足したPhaseと、`handleClick`のほかのふるまいは変えていないこと | 消す:経緯 | | | |
| 06-581 | 51「**`deleteSelectionOrVertices()`**（公開）」 | `deleteSelectionOrVertices()`は、`resolveDeleteRoute`が`VERTICES`なら、IDLE・ドラッグ中でない・`hasRemovableVertices()`が真のときだけ`removeSelectedVertices()`を呼んで`true`、`ITEMS`なら`deleteSelection()`の結果をそのまま返す | 消す:ソース | `js/core/InputTracker.js` `deleteSelectionOrVertices`（JSDoc） | PROJECT_ARCHITECTURE.md:560 | |
| 06-582 | 51「**`deleteSelection()`は変えていない**」 | `deleteSelection()`は変えていないという比較 | 消す:経緯 | | | |
| 06-583 | 51「（選択ツール・メニューの「削除」（選択モード）」 | `deleteSelection()`は選択ツール・メニューの「削除」（選択モード）・`Delete`・切り取りの削除経路で、切り取りは`deleteSelection()`を注入されるため頂点の選択では何もしない | 消す:ソース | `js/core/InputTracker.js` `deleteSelection`（JSDoc。頂点の選択では何もしない） | | |
| 06-584 | 52「**`canDeleteSelectionOrVertices()`**（公開の照会）」 | `canDeleteSelectionOrVertices()`は`VERTICES`なら`hasRemovableVertices()`、`ITEMS`なら`model.hasRemovableSelection()`を返す、メニューの「削除」の押せる/押せないの唯一の照会 | 消す:ソース | `js/core/InputTracker.js` `canDeleteSelectionOrVertices`（JSDoc） | | |
| 06-585 | 53「**`deleteLastLinePointOrSelection()`**（`Delete`・`Backspace`の実体）」 | `deleteLastLinePointOrSelection()`は`removeLastLinePoint()`か`deleteSelectionOrVertices()`で、線を引いている途中なら最後の点を消し、そうでなければ削除の入口へ進む | 消す:ソース | `js/core/InputTracker.js` `deleteLastLinePointOrSelection`（JSDoc） | | |
| 06-586 | 53「頂点の選択のときの振り分けだけを足した」 | 今の割り当てを保ち頂点の選択のときの振り分けだけを足した、`KeyboardShortcuts`の対応表は変えていないという比較 | 消す:経緯 | | | |
| 06-587 | 54「**テスト**：`dblclick`の購読・`handleDoubleClick`」 | `dblclick`の購読・`handleDoubleClick`・`deleteSelectionOrVertices`・`canDeleteSelectionOrVertices`は`InputTracker`の単体テストが無く、`node --test`で確かめられない。ブラウザのダブルクリックの判定（間隔・位置）・メニューの「削除」の押せない見た目はテストプレイで確かめる範囲 | 移す:JSDoc | `js/core/InputTracker.js` `handleDoubleClick` | | |
| 06-588 | 54「規則は`test/core/VertexEditRules.test.js`」 | ダブルクリック・削除の入口の規則は`test/core/VertexEditRules.test.js`、編集の手順は`test/edit/PathVertexEditor*.test.js`で確かめている | 消す:ソース | `test/core/VertexEditRules.test.js`（先頭の責務定義）・`test/edit/PathVertexEditor.test.js`（先頭の責務定義） | | |
| 06-589 | 55「**`Alt`+ドラッグ**：作業用フィールド`#duplicateOnMove`」 | Alt+ドラッグは作業用フィールド`#duplicateOnMove`で扱う。`handleMouseDown`は`moveSelection`の枝の1か所で`#beginMoveSelection`を呼び、`#beginLeftDrag`は開始できたかの`boolean`を返し、真のときだけ押した時点の`event.altKey`を記憶する。頂点のハンドル・範囲選択では立てない | 消す:ソース | `js/core/InputTracker.js` `#duplicateOnMove`・`#beginMoveSelection`・`#beginLeftDrag`（JSDoc） | PROJECT_ARCHITECTURE.md:563 | |
| 06-590 | 55「`#onLeftDragStart`で`beginEdit()`の後に」 | `#onLeftDragStart`で`beginEdit()`の後に、`MOVING_SELECTION`かつ`#duplicateOnMove`なら`duplicateSelection()`を呼ぶ | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragStart`（JSDoc） | PROJECT_ARCHITECTURE.md:563 | |
| 06-591 | 55「以後の追従は`model.getEditableSelectedIds()`＝複製を動かす」 | 以後の追従は`model.getEditableSelectedIds()`、つまり複製を動かす。写された複製は変えられるものだけで、元に変えられない図形が混ざっていても動かない | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate`（コード）、`js/edit/ClipboardController.js` `duplicateInPlaceWithinEdit`（JSDoc） | PROJECT_ARCHITECTURE.md:563 | |
| 06-592 | 55「（Phase 11-05から。」 | 複製を動かす対象を変えられるものにしたPhase | 消す:経緯 | | | |
| 06-593 | 55「Phase 11-04bから、`duplicateSelection`が呼ぶ」 | 複製をフォルダの形を保つようにしたPhase | 消す:経緯 | | | |
| 06-594 | 55「`ClipboardController.duplicateInPlaceWithinEdit`はフォルダの形を保って写し」 | `duplicateSelection`が呼ぶ`duplicateInPlaceWithinEdit`はフォルダの形を保って写し、選んでいるまとまりの一番上のもののすぐ上へ入れる。写しが選ばれた状態（写したフォルダは選んでいるフォルダ）になる | 消す:ソース | `js/edit/ClipboardController.js` `duplicateInPlaceWithinEdit`（JSDoc） | PROJECT_ARCHITECTURE.md:563 | |
| 06-595 | 55「`moveShapes`は選択に触れない」 | `moveShapes`は選択に触れない（複製の後に写しが選ばれたまま動かせる） | 移す:JSDoc | `js/core/VectorModel.js` `moveShapes` | | |
| 06-596 | 55「`#finishLeftDrag`で下ろす。閾値以内で離したときは複製しない」 | `#duplicateOnMove`は`#finishLeftDrag`で下ろし、閾値以内で離したときは複製しない | 消す:ソース | `js/core/InputTracker.js` `#duplicateOnMove`・`#onLeftDragStart`（JSDoc） | | |
| 06-597 | 56「**スポイトの待ち受け中**：`handleMouseDown`は選択モード・IDLEの分岐の先頭」 | `handleMouseDown`は選択モード・IDLEの分岐の先頭（`#classifyPoint`の前）で`isPickingShape()`なら何も始めず`return`する。中ボタン・`Space`・キャンバス移動モードのパンはそれより前の判定で働く | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown`（JSDoc (5c)） | PROJECT_ARCHITECTURE.md:564 | |
| 06-598 | 56「`handleClick`は選択モードで`#classifyPoint`の直後」 | `handleClick`は選択モードで当たり分類の直後・ハンドルの判定より前に、`isPickingShape()`なら`hit.bodyId`があれば`pickShape(hit.bodyId)`を呼んで`return`する（選択を変えない・Ctrlを見ない） | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc） | PROJECT_ARCHITECTURE.md:564 | |
| 06-599 | 56「カーソルの形の判定（`CursorShapeRules.resolveCursorShape`」 | カーソルの形の判定は、「選択モード以外 → `default`」の後・「`DRAGGING_HANDLE`・`MOVING_SELECTION`」の前に「待ち受け中 → `cell`」を置き、パン中・`Space`押下中の`grabbing`・`grab`は先に判定される | 消す:ソース | `js/core/CursorShapeRules.js` `resolveCursorShape`（JSDoc。判定表の(3a)） | PROJECT_ARCHITECTURE.md:564 | |
| 06-600 | 56「`handleMouseMove`は変えない」 | `handleMouseMove`は変えないという比較 | 消す:経緯 | | | |
| 06-601 | 56「コンストラクタが`#updateCursor()`で`isPickingShape()`を呼ぶため」 | コンストラクタが`#updateCursor()`で`isPickingShape()`を呼ぶため、注入する`styleEyedropper`は`inputTracker`より先に生成する必要がある | 消す:ソース | `js/main.js` `styleEyedropper`（生成順のコメント） | PROJECT_ARCHITECTURE.md:564 | |
| 06-602 | 57「**座標系**：コンストラクタで`ViewTransform`を受け取る」 | コンストラクタで`ViewTransform`を受け取り（`main.js`が注入。変換式は持たない）、`VectorModel`・当たり判定へ渡す座標はすべてワールド座標。当たり判定の許容誤差は画面上5px相当をワールド換算して渡す | 消す:ソース | `js/core/InputTracker.js` `getWorldCoordinate`・`#getWorldHitTolerance`（JSDoc）・`InputTracker`のコンストラクタ（コード。`hitTolerance = 5`） | | |
| 06-603 | 58「**DragTrackerの所有**：コンストラクタで`DragTracker`を生成・所有する」 | コンストラクタで`DragTracker`を生成・所有する。ドラッグセッションは同時に1つのみ。click抑止フラグの所有者は`DragTracker`。キャンバスの`mouseup`は購読しない（終了検知は`DragTracker`へ一元化） | 消す:ソース | `js/core/InputTracker.js` `#drag`（JSDoc）・`InputTracker`のコンストラクタ（コード。購読の並び） | | |
| 06-604 | 59「**吸い付き（結合する吸い付き・吸い付くだけ）**（3章12.）：コンストラクタの第5引数`snapAssist`」 | コンストラクタの第5引数`snapAssist`はtypedef`EndpointSnapAssist`で、実体は`main.js`が注入する`EndpointSnapper`。省略時は何もしない既定値で吸い付かない | 消す:ソース | `js/core/InputTracker.js` `EndpointSnapAssist`・`NO_SNAP_ASSIST`（JSDoc）・`InputTracker`のコンストラクタ（JSDoc） | PROJECT_ARCHITECTURE.md:553 | |
| 06-605 | 59「`InputTracker`は吸い付きの候補の探索・距離の判定・選び方」 | `InputTracker`は吸い付きの候補の探索・距離の判定・選び方・結果の組み立て・モデルへの反映を持たず、注入されたものを呼ぶ。描く図形種別・端点のハンドルの判定・動かしている点を持つ図形の除外も委ねる（図形種別・`vertexIndex`規約を知らないため） | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc）・`EndpointSnapAssist`（JSDoc）・`#beginLeftDrag`（JSDoc） | PROJECT_ARCHITECTURE.md:553 | |
| 06-606 | 59「結果（`SnapTarget`・`DrawnStartSnap`・`VertexSnap`）は`x`・`y`だけを読み」 | 吸い付きの結果は`x`・`y`だけを読み`kind`は解釈しない。表示の別だけは`#showSnap`が`isVertexSnap(snap)`へ問い合わせて`model.setSnapPoint`の3つ目の引数へ渡す | 消す:ソース | `js/core/InputTracker.js` `EndpointSnapAssist`・`#showSnap`（JSDoc） | | |
| 06-607 | 59「（Phase 12-03で置き換え）」 | `EndpointSnapAssist`の項目を置き換えたPhase | 消す:経緯 | | | |
| 06-608 | 59「描く・ドラッグの照会が`findDrawStartSnap(shapeType, point)`」 | `EndpointSnapAssist`の項目の名前・引数・用途：`findDrawStartSnap`・`findDrawEndSnap`・`findDrawnLinePointSnap`・`findVertexDragSnap`・`isVertexSnap`・`resolveDragEndpoint`・`commitDrawnLine`・`joinDraggedEndpoint`と、線を引く手順の5項目 | 消す:ソース | `js/core/InputTracker.js` `EndpointSnapAssist`（JSDoc。項目名・引数はコード） | | |
| 06-609 | 59「旧名の`findDrawSnap`」 | 旧名の`findDrawSnap`・`findDragSnap`・`findDrawnLineSnap`と、`EndpointSnapAssist`から外したこと | 消す:経緯 | | | |
| 06-610 | 59「は`EndpointSnapper`に「結合する吸い付きだけの照会」として残る」 | `EndpointSnapper`には今の照会`findDrawSnap`・`findDragSnap`・`findDrawnLineSnap`が結合する吸い付きだけの照会として残り、`InputTracker`は呼ばない | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（先頭のJSDoc。通知の回数の記述）・`findDrawSnap`（JSDoc） | | |
| 06-611 | 59「全項目が`EndpointSnapper`の公開メソッドと名前・引数でそろい」 | 全項目が`EndpointSnapper`の公開メソッドと名前・引数でそろい、`main.js`が`endpointSnapper`をそのまま注入する | 消す:ソース | `js/main.js` `inputTracker`（コード。第5引数に`endpointSnapper`） | | |
| 06-612 | 59「既定値`NO_SNAP_ASSIST`では`isDrawingLine`が常に偽」 | 既定値`NO_SNAP_ASSIST`では`isDrawingLine`が常に偽で、2クリックの直線のまま動く | 消す:ソース | `js/core/InputTracker.js` `NO_SNAP_ASSIST`（JSDoc） | | |
| 06-613 | 59「（従来の2クリックの直線のまま）」 | 2クリックの直線のままという過去との比較 | 消す:経緯 | | | |
| 06-614 | 59「持つのは呼ぶ場面の配線と、表示の点の設定・消去」 | `InputTracker`が持つのは、呼ぶ場面の配線と、表示の点の設定・消去と、吸い付きの作業用フィールドのみ | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） | | |
| 06-615 | 60「**線を引いている途中の配線（`DRAWING`。直線・曲線のツール」 | 線を引いている途中の配線は`DRAWING`の直線・曲線のツールで、曲線のツールの作成途中の線も`isDrawingLine()`が真になるため同じ流れを通る | 消す:ソース | `js/core/InputTracker.js` `EndpointSnapAssist`（JSDoc `isDrawingLine`）・`#isDrawingLine` | | |
| 06-616 | 60「`InputTracker`のコードは変えていない」 | 曲線のツールのために`InputTracker`のコードを変えていないという記録 | 消す:経緯 | | | |
| 06-617 | 60「`mousemove`＝`findDrawnLinePointSnap(#drawStartSnap」 | `mousemove`は`findDrawnLinePointSnap(#drawStartSnap, 丸めていないカーソル位置)`（Ctrlの間は`null`）の結果を`#drawEndSnap`へ保持・表示し、付いてくる線の先を（吸い付けばその座標、吸い付かずShiftなら最後の点を基準に限定して丸めた位置、それ以外は`roundPointToUnit`）として`updateDraft`する | 消す:ソース | `js/core/InputTracker.js` `handleMouseMove`・`#resolveDrawnLineEnd`（JSDoc） | | |
| 06-618 | 60「Phase 12-03から吸い付くだけも含む」 | 吸い付くだけも照会に含めるようにしたPhase | 消す:経緯 | | | |
| 06-619 | 60「`click`＝`clickDrawnLine(#drawStartSnap, #drawEndSnap)`」 | `click`は`clickDrawnLine`を呼び、戻り値が偽（終えた）なら`IDLE`・`#resetSnapState()`、真（点を打った）なら`#drawEndSnap`を`null`にして表示を消す | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc） | | |
| 06-620 | 60「`Esc`＝`finishDrawnLine`。`Backspace`/`Delete`・取り消し＝`removeDrawnLinePoint`」 | `Esc`は`finishDrawnLine`、`Backspace`/`Delete`・取り消しは`removeDrawnLinePoint`を呼ぶ | 消す:ソース | `js/core/InputTracker.js` `cancelDraftOrClearSelection`・`removeLastLinePoint`（JSDoc） | PROJECT_ARCHITECTURE.md:565 | |
| 06-621 | 60「パンの開始は表示だけを消し`#drawEndSnap`は残す」 | パンの開始は吸い付きの表示だけを消し`#drawEndSnap`は残す | 消す:ソース | `js/core/InputTracker.js` `#beginPan`（JSDoc） | | |
| 06-622 | 60「ズームでは照会し直さない」 | ズームでは吸い付きを照会し直さない | 移す:JSDoc | `js/core/InputTracker.js` `handleWheel` | | |
| 06-623 | 60「（従来どおり）」 | パンとズームの扱いが従来どおりという比較 | 消す:経緯 | | | |
| 06-624 | 61「**配線の場面（直線・曲線以外のツール・描き始め・端点のハンドルのドラッグ）**：mousemove」 | `DRAWING`のmousemoveは`findDrawEndSnap`で照会して`#drawEndSnap`へ保持・表示・終点の追従（矩形だけ吸い付くだけが働き、弧・円は`null`）。図形作成モードのIDLEは`findDrawStartSnap`で照会して表示のみ | 消す:ソース | `js/core/InputTracker.js` `handleMouseMove`（JSDoc）・`EndpointSnapAssist`（JSDoc `findDrawEndSnap`） | PROJECT_ARCHITECTURE.md:553 | |
| 06-625 | 61「描き始め（クリック位置で`findDrawStartSnap`」 | 描き始めはクリック位置で`findDrawStartSnap`を照会し、結果を`#drawStartSnap`へ保持・表示し、吸い付けばその座標で`startDraft`する | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc） | | |
| 06-626 | 61「描き終え（`commitDrawnLine`。描き終えの端点は直前のmousemoveの結果」 | 描き終えは`commitDrawnLine`で、端点は直前のmousemoveの結果。吸い付くだけは補助が`null`と同じに扱うため、弧・矩形・円は`commitDraft`で確定する | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc）・`EndpointSnapAssist`（JSDoc `commitDrawnLine`） | | |
| 06-627 | 61「ハンドルのドラッグの開始（`resolveDragEndpoint`）」 | 端点のハンドルのドラッグは、開始で`resolveDragEndpoint`、更新で`findVertexDragSnap`・表示・吸い付いた座標をアンカーの行き先にして`buildVertexDragUpdates`の結果を`updateVertices`へ1回で渡し、終了で`#dragEndpoint`と`#dragSnap`があれば`joinDraggedEndpoint`（吸い付くだけなら結合しない）してから`#finishLeftDrag`を呼ぶ | 消す:ソース | `js/core/InputTracker.js` `#beginLeftDrag`・`#applyLeftDragUpdate`・`#onLeftDragEnd`（JSDoc） | | |
| 06-628 | 62「**表示を消す箇所**：`#resetSnapState()`（描き終え」 | `#resetSnapState()`を呼ぶ箇所（描き終え、`cancelDraftOrClearSelection`のDRAWING分岐、`setShapeType`、`#abortOngoingOperation`、`#finishLeftDrag`、`finishLineDrawing`、`removeLastLinePoint`の始点だけでやめる枝）と、点を打った直後・最後の点を消して引き続けるとき・`#beginPan`で表示を消す | 消す:ソース | `js/core/InputTracker.js` `#resetSnapState`（コード。呼び出しの並び） | | |
| 06-629 | 62「作業用フィールドの寿命は入力状態（`DRAWING`・`DRAGGING_HANDLE`）と同じ」 | 吸い付きの作業用フィールドの寿命は入力状態（`DRAWING`・`DRAGGING_HANDLE`）と同じで、状態の所有者を分けるときは遷移のたびに消す対応を崩さない | 移す:JSDoc | `js/core/InputTracker.js` `#resetSnapState` | | |
| 06-630 | 63「**`Ctrl`の間は照会しない**」 | Ctrlの間は吸い付き（結合する吸い付きも吸い付くだけも）を照会しない。描き始めの`click`・描いている途中の`mousemove`・図形作成モードのIDLEの`mousemove`・頂点のハンドルのドラッグの更新で、照会結果が`null`のときと同じ経路を通る（保持の作業用フィールドを`null`・`#showSnap(null)`） | 消す:ソース | `js/core/InputTracker.js` `handleClick`・`handleMouseMove`・`#applyLeftDragUpdate`（JSDoc） | | |
| 06-631 | 63「（Phase 07-05。発注者の決定」 | Ctrlの間は照会しない規則を足したPhaseと発注者の決定という出典 | 消す:経緯 | | | |
| 06-632 | 63「（Phase 12-03で`findDrawSnap`」 | 照会の名前を替えたPhaseと旧名 | 消す:経緯 | | | |
| 06-633 | 63「`#resetSnapState()`を呼ぶ箇所・順と、作業用フィールドの対応は変えていない」 | `#resetSnapState()`を呼ぶ箇所・順と作業用フィールドの対応は変えていないという比較 | 消す:経緯 | | | |
| 06-634 | 63「描き終え・離したときは直前の照会結果で決まる」 | 描き終え・離したときは直前の照会結果で決まる。吸い付いた状態で止めてからCtrlを押してクリック・離すと結合になる | 移す:JSDoc | `js/core/InputTracker.js` `handleClick` | | |
| 06-635 | 64「**スナップ（座標・移動量の丸め。吸い付き（結合する・だけ）とは別。」 | スナップは座標・移動量の丸めで、吸い付きとは別 | 消す:ソース | `js/core/InputTracker.js` `InputAssist`（JSDoc `getUnitSnapStep`） | PROJECT_ARCHITECTURE.md:562 | |
| 06-636 | 64「Phase 07-05。3章17.」 | スナップを足したPhase | 消す:経緯 | | | |
| 06-637 | 64「`InputTracker`が持つのは、第7引数の`getUnitSnapStep`の呼び出し」 | `InputTracker`が持つのは、`getUnitSnapStep`の呼び出しと、`UnitSnapRules`の関数の呼び出しと、作業用フィールド`#unitSnapHandleOrigin`だけで、丸めの規則・設定は持たない | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc） | PROJECT_ARCHITECTURE.md:562 | |
| 06-638 | 64「丸める箇所：(a) `handleClick`の図形作成（描き始め）」 | 図形作成で打つ点（描き始め・描いている途中の終点）は、丸めていないカーソル位置で吸い付きを照会し、吸い付けばその座標、吸い付かなかったときだけ`roundPointToUnit`で丸める（`suppressed`はCtrl。図形種別の分岐なし）。線を引いている途中でShiftのときは`roundConstrainedPointFromOriginToUnit` | 消す:ソース | `js/core/InputTracker.js` `handleClick`・`handleMouseMove`・`#resolveDrawnLineEnd`（JSDoc） | | |
| 06-639 | 64「(b) `#resolveMoveDelta`（上の「本体ドラッグの移動量」）」 | 本体ドラッグの移動量は`#resolveMoveDelta`で丸める | 消す:ソース | `js/core/InputTracker.js` `#resolveMoveDelta`（JSDoc） | PROJECT_ARCHITECTURE.md:561 | |
| 06-640 | 64「(c) 頂点のハンドル：`#beginLeftDrag`が`DRAGGING_HANDLE`のとき」 | 頂点のハンドルは、`#beginLeftDrag`が`DRAGGING_HANDLE`のとき図形の`getHandlePosition`の結果を`#unitSnapHandleOrigin`へ記憶する（図形がまだ動いていない時点。`resolveDragEndpoint`は`#vertexDragOrigins`が1つだけのときに限り呼ぶ。`DRAGGING_HANDLE`以外では`null`） | 消す:ソース | `js/core/InputTracker.js` `#beginLeftDrag`・`#unitSnapHandleOrigin`・`#vertexDragOrigins`（JSDoc） | PROJECT_ARCHITECTURE.md:562 | |
| 06-641 | 64「`#applyLeftDragUpdate`の`DRAGGING_HANDLE`は、吸い付かず」 | `#applyLeftDragUpdate`の`DRAGGING_HANDLE`は、吸い付かず`#unitSnapHandleOrigin`があれば`roundPointFromOriginToUnit`をアンカーの行き先に使い（吸い付けばその座標をそのまま使い丸めない）、全頂点の更新を`buildVertexDragUpdates`で組み立てて`updateVertices`へ1回で渡す（なければカーソル位置。Shiftは効かない） | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate`（JSDoc） | | |
| 06-642 | 64「`#finishLeftDrag`で`#unitSnapHandleOrigin`を必ず`null`にする」 | `#finishLeftDrag`で`#unitSnapHandleOrigin`を必ず`null`にする（`#resetSnapState()`の直後） | 消す:ソース | `js/core/InputTracker.js` `#unitSnapHandleOrigin`・`#finishLeftDrag`（JSDoc） | | |
| 06-643 | 64「`#unitSnapHandleOrigin`は`DRAGGING_HANDLE`と寿命が同じ作業用フィールド」 | `#unitSnapHandleOrigin`は`DRAGGING_HANDLE`と寿命が同じ作業用フィールドで、状態の所有者を分けるときは遷移のたびに消す対応を崩さない | 移す:JSDoc | `js/core/InputTracker.js` `#unitSnapHandleOrigin` | | |
| 06-644 | 64「`getUnitSnapStep`はコンストラクタからは呼ばれない」 | `getUnitSnapStep`はコンストラクタからは呼ばれない | 移す:JSDoc | `js/core/InputTracker.js` `InputAssist`（`getUnitSnapStep`の項目） | | |
| 06-645 | 64「`handleKeyDown`・`handleKeyUp`は`Space`専用」 | `handleKeyDown`・`handleKeyUp`は`Space`専用で、Ctrlの読み取りのためにキーを購読しない | 消す:ソース | `js/core/InputTracker.js` `handleKeyDown`（JSDoc） | | |
| 06-646 | 64「専用のまま（`Ctrl`の読み取り」 | `Space`専用のままという比較 | 消す:経緯 | | | |
| 06-647 | 65「**塗った内側を当たりに含めないかの照会**：コンストラクタの第6引数`isFillHitExcluded`」 | コンストラクタの第6引数`isFillHitExcluded`（`() => boolean`）は塗った内側を当たりに含めないかの照会で、省略時は常に含める。関数でなければ`console.warn`して既定を使う。実体は`main.js`が`() => displayState.isOutline()`を注入する | 消す:ソース | `js/core/InputTracker.js` `InputTracker`のコンストラクタ（JSDoc）・`#isFillHitExcluded`（JSDoc）・`js/main.js` `inputTracker`（コード。注入の式） | PROJECT_ARCHITECTURE.md:554 | |
| 06-648 | 65「`InputTracker`は表示の状態・アウトライン表示という言葉を知らず」 | `InputTracker`は表示の状態・アウトライン表示という言葉を知らず、`#classifyPoint`で`classifyPointHit`の第6引数へ渡すだけ。ホバー・カーソル・押下・クリックは`#classifyPoint`の結果を共用するため、すべて同じ規則になる | 消す:ソース | `js/core/InputTracker.js` `#classifyPoint`（JSDoc）・`InputTracker`（クラスのJSDoc） | PROJECT_ARCHITECTURE.md:554 | |
| 06-649 | 65「切り替えた直後のホバーの強調・カーソルの形は、次にマウスを動かすまで前のまま」 | 塗った内側を当たりに含めるかを切り替えた直後のホバーの強調・カーソルの形は、次にマウスを動かすまで前のまま | 移す:JSDoc | `js/core/InputTracker.js` `InputTracker`のコンストラクタ（第6引数`isFillHitExcluded`） | | |
| 06-650 | 66「**行数**：2135行（`wc -l`で実測。」 | `InputTracker.js`の行数が2135行 | 消す:ソース | `js/core/InputTracker.js`（コード。ファイルの行数） | | |
| 06-651 | 66「`canDeleteSelection()`は`deleteSelection()`の受理条件の式をそのまま出した公開の照会」 | `canDeleteSelection()`は`deleteSelection()`の受理条件の式をそのまま出した公開の照会で、新しい判定を持たない | 消す:ソース | `js/core/InputTracker.js` `canDeleteSelection`（JSDoc） | | |
| 06-652 | 66「2126行はPhase 12-04完了時の値で」 | 以前の行数の推移と、各Phaseで足した・変えた内容と、再分離を行っていないという記録 | 消す:経緯 | | | |
| 06-653 | 66「行数の推移は`_log/res/`の各RESとgitの履歴が正本」 | 行数の推移の正本は各RESとgitの履歴という参照 | 消す:経緯 | | | |
| 06-654 | 66「再分離の候補は`_doc/COWORK_STATUS.md`2章A」 | 再分離の候補は設計側の資料にあるという予定の参照 | 消す:経緯 | | | |
| 06-655 | 46「外枠の中心（今と同じ値）」 | `getReferencePoint`の既定の動きが今までと同じ値であるという比較 | 消す:経緯 | | | |
| 06-656 | 47「Phase 11-05から、変えられる」 | 切り取りで変えられる空のフォルダを写して消すようにしたPhase | 消す:経緯 | | | |
| 06-657 | 61「弧・矩形・円は今までどおり」 | 弧・矩形・円の確定が`commitDraft`のままという比較 | 消す:経緯 | | | |
