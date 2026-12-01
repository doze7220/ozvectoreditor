# 表: 35_CursorShapeRules.md

* 元の資料: `./_doc/arch/35_CursorShapeRules.md`
* 表が覆う行: 1〜8行（全行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 35-001 | 1「**CursorShapeRules.js**」 | 操作モード・入力状態・当たり分類から、キャンバスに適用するCSSのcursor値を決める規則を、状態を持たない関数として提供する。 | 消す:ソース | `js/core/CursorShapeRules.js`（先頭の責務定義） |  |  |
| 35-002 | 1「Phase 08-01で`InputTracker」 | InputTrackerの#resolveCursorから切り出して新設した記録。判定の順序・比較条件・結果の文字列は移動前と同じ。 | 消す:経緯 |  |  |  |
| 35-003 | 2「**公開**：`resolveCursorS」 | 公開関数resolveCursorShape(input)と、返すcursor値の一覧（grabbing・grab・crosshair・cell・move・pointer・default・外枠の向きの4つ・回転のカーソルのurl値）。 | 消す:ソース | `js/core/CursorShapeRules.js` `resolveCursorShape`（JSDoc @returns） |  |  |
| 35-004 | 2「typedef`CursorShapeInput`」 | CursorShapeInputの10項目（isPanning・isSpacePressed・isLeftDragState・mode・state・isPickingShape・hit・isSelected・scaleHandle・rotationCorner）。 | 消す:ソース | `js/core/CursorShapeRules.js` `CursorShapeInput`（typedef） |  |  |
| 35-005 | 2「形。Phase 10-01）、または」 | 外枠のハンドルの向きの形を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 35-006 | 2「CSSの値。Phase 10-02）」 | 回転のカーソルを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 35-007 | 2「省略可。Phase 10-01）」 | scaleHandle項目を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 35-008 | 2「省略可。Phase 10-02）の10」 | rotationCorner項目を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 35-009 | 3「**判定の表**（この順に判定する。」 | カーソルの形をこの順に判定する。 | 消す:ソース | `js/core/CursorShapeRules.js` `resolveCursorShape`（JSDoc） |  |  |
| 35-010 | 3「正本はJSDoc」 | 判定の表の正本はJSDocとする（ソースの引き方の約束）。 | 残す:3章 | ¦ PROJECT_ARCHITECTURE.md:9 |  |  |
| 35-011 | 3「(0a)パンのドラッグ中」 | 判定の各枝（(0a)〜(10)）の条件・結果と、(3a)(3b)(3c)(2a)の優先順位（パン中・Space押下中・待ち受け中が先）、拡大縮小のドラッグ中はSpaceを押してもハンドルの向きの形のままであること。 | 消す:ソース | `js/core/CursorShapeRules.js` `resolveCursorShape`（JSDoc・コード） |  |  |
| 35-012 | 3「。Phase 08-02a）→」 | 頂点の選択モードの枝を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 35-013 | 3「（Phase 10-01。外枠のハンドルの向きの形）」 | (3b)を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 35-014 | 3「（Phase 10-02。回転の範囲・回している間」 | (3c)を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 35-015 | 3「Interrupt `261123_1213`で、選択モードの」 | (7)の枝を消して欠番にした記録。 | 消す:経緯 |  |  |  |
| 35-016 | 3「押した角（`#rotateDrag.corner`）」 | ROTATING_SELECTION中は呼び出し側（InputTracker#updateCursor）が押した角をrotationCornerへ必ず渡す前提（nullだと(4)以降の枝へ落ちる）。 | 消す:ソース | `js/core/InputTracker.js` `#updateCursor`（JSDoc） |  |  |
| 35-017 | 3「引いているハンドル名を必ず」 | SCALING_SELECTION中は呼び出し側（InputTracker#updateCursor）が引いているハンドル名をscaleHandleへ必ず渡す前提。 | 消す:ソース | `js/core/InputTracker.js` `#updateCursor`（JSDoc） |  |  |
| 35-018 | 3「は`resolveRotationCursor`を呼ぶだけ」 | (3c)はresolveRotationCursorを呼ぶだけで、絵と向きの表はRotationRulesだけが持つ。 | 消す:ソース | `js/core/RotationRules.js` `resolveRotationCursor`（JSDoc：絵と向きの表の唯一の箇所） | 43_RotationRules.md:11 |  |
| 35-019 | 3「は`resolveScaleHandleCursor`を呼ぶだけ」 | (3b)はresolveScaleHandleCursorを呼ぶだけで、向きの表はScaleHandleRulesだけが持つ。 | 消す:ソース | `js/core/ScaleHandleRules.js` `resolveScaleHandleCursor`（JSDoc：カーソルの向きの表の唯一の箇所） | 42_ScaleHandleRules.md:8 |  |
| 35-020 | 3「`rotationCorner`を省いた・`null`のとき」 | rotationCornerを省いた・nullのときは回転の範囲なしの扱い。 | 消す:ソース | `js/core/CursorShapeRules.js` `CursorShapeInput`（typedef rotationCorner） |  |  |
| 35-021 | 3「結果は今までと同じ」 | rotationCornerを省いたときの結果が今までと同じという比較。 | 消す:経緯 |  |  |  |
| 35-022 | 3「(2a)に渡される`hit.handle`は」 | (2a)に渡されるhit.handleは、PointHitRulesが頂点のハンドルだけに絞り込んだ結果で、本ファイルは絞り込みを持たない。 | 消す:ソース | `js/core/PointHitRules.js` `findHandleHit`・`classifyPointHit`（JSDoc） | 18_PointHitRules.md:9 |  |
| 35-023 | 3「選択モードでは`includeHandles`が偽のため」 | 選択モードではincludeHandlesが偽のためhit.handleは常にnull。 | 消す:ソース | `js/core/PointHitRules.js` `classifyPointHit`（JSDoc）、`js/core/InputTracker.js` `#classifyPoint`（JSDoc） | 18_PointHitRules.md:9 |  |
| 35-024 | 3「(4)の`DRAGGING_HANDLE`の`'move'`は」 | (4)のDRAGGING_HANDLE→'move'は、選択モードでは状態に入る経路が無い。 | 移す:JSDoc | `js/core/CursorShapeRules.js` `resolveCursorShape` |  |  |
| 35-025 | 3「経路が無くなったが、残している」 | 経路が無くなったが枝を残しているという変更の記録。 | 消す:経緯 |  |  |  |
| 35-026 | 3「**ツールごとにカーソルの形を変えることはしない**」 | ツールごとにカーソルの形を変えず、操作モードの分岐だけで決める。 | 移す:JSDoc | `js/core/CursorShapeRules.js` `resolveCursorShape` |  |  |
| 35-027 | 3「（発注者の決定。」 | 発注者の決定という記録。 | 消す:経緯 |  |  |  |
| 35-028 | 4「**読むもの**：引数の`input`のみ」 | 読むのは引数inputのみで書き換えない。 | 消す:ソース | `js/core/CursorShapeRules.js` 先頭の責務定義・`resolveCursorShape`（JSDoc） |  |  |
| 35-029 | 4「importは`core/InputModes`の」 | importはInputModes（InputState・OperationMode）・ScaleHandleRules（resolveScaleHandleCursor）・RotationRules（resolveRotationCursor）のみ。 | 消す:ソース | `js/core/CursorShapeRules.js` 先頭の責務定義（コード：import文） |  |  |
| 35-030 | 4「（Phase 10-01で足した）」 | resolveScaleHandleCursorのimportを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 35-031 | 4「（Phase 10-02で足した）」 | resolveRotationCursorのimportを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 35-032 | 4「（いずれも規則の関数どうしのimport」 | いずれも規則の関数どうしのimportで循環しない（RotationRulesはCursorShapeRulesをimportしない）。 | 消す:ソース | `js/core/RotationRules.js` 先頭の責務定義（コード：import文） |  |  |
| 35-033 | 4「`PointHit`は型参照（JSDocの`import()`）」 | PointHitは型参照（JSDocのimport()）のみでimport文は書かない。 | 消す:ソース | `js/core/CursorShapeRules.js` `PointHit`（typedef） |  |  |
| 35-034 | 4「ではなく関数で受ける」 | isPickingShape・isSelectedは値ではなく関数で受ける（呼び出し元の短絡評価を保つため）。 | 消す:ソース | `js/core/CursorShapeRules.js` `CursorShapeInput`（typedef） |  |  |
| 35-035 | 4「（値で受けると、今は呼ばれない場面でも」 | 値で受けると、今は呼ばれない場面でもisPicking()・isSelected()が呼ばれてしまう（副作用のない照会だが、main.jsの生成順の制約と食い違う）。 | 移す:JSDoc | `js/core/CursorShapeRules.js` `CursorShapeInput`（typedef） | 02_main.md:45・87 |  |
| 35-036 | 4「呼び出しの回数を移動前と変えないため」 | 移動前との比較の理由。 | 消す:経緯 |  |  |  |
| 35-037 | 5「**使う側**：`core/Inpu」 | 使うのはInputTrackerの#updateCursorのみ。現在の状態からCursorShapeInputを作り、戻り値をcanvas.style.cursorへ入れる（isPickingShape・isSelectedはアロー関数で渡す）。 | 消す:ソース | `js/core/InputTracker.js` `#updateCursor`（JSDoc・コード） | 06_InputTracker.md:14 |  |
| 35-038 | 5「`#updateCursor`の呼び出し箇所・引数は移動前と同じ」 | 移動前と同じという比較の記録。 | 消す:経緯 |  |  |  |
| 35-039 | 5「`#isLeftDragState()`は」 | #isLeftDragState()はInputTrackerが持つ。 | 消す:ソース | `js/core/InputTracker.js` `#isLeftDragState`（コード） |  |  |
| 35-040 | 5「は`InputTracker`に残る」 | 切り出した後もInputTrackerに残るという比較。 | 消す:経緯 |  |  |  |
| 35-041 | 6「**知らないこと**：DOM（`canvas.style」 | DOM・InputTrackerのインスタンス・当たり分類の計算（結果hitを受け取るだけ）・スポイト・VectorModelを知らない。canvas.styleへの適用はInputTrackerが担う。 | 消す:ソース | `js/core/CursorShapeRules.js` 先頭の責務定義（コード：importはInputModes・ScaleHandleRules・RotationRulesのみ）、`js/core/InputTracker.js` `#updateCursor`（JSDoc） |  |  |
| 35-042 | 6「ホバー・カーソルは`Ctrl`で変えない」 | ホバー・カーソルの形は修飾キー（Ctrl）で変えない。 | 移す:JSDoc | `js/core/CursorShapeRules.js` `resolveCursorShape` |  |  |
| 35-043 | 6「2026-11-14 発注者の決定」 | 決定の日付の記録。 | 消す:経緯 |  |  |  |
| 35-044 | 7「**置き場所の理由**：判定表を」 | 判定表をnode --testで確かめるため、InputTrackerだけが使う状態のない規則として置いた（PointHitRulesと同じ形）。 | 移す:先頭 | `js/core/CursorShapeRules.js` |  |  |
| 35-045 | 7「の再分離（状態の所有者設計）」 | InputTrackerの再分離ではないという過去の設計判断の記録。 | 消す:経緯 |  |  |  |
| 35-046 | 8「`test/core/CursorShape」 | カーソルの形の規則のテストが`test/core/CursorShapeRules.test.js`にある。 | 消す:ソース | `test/core/CursorShapeRules.test.js` 先頭の責務定義 |  |  |
| 35-047 | 8「49件。Interrupt」 | テストの件数と内訳・件数の増減の記録。 | 消す:経緯 |  |  |  |
