# 表: 34_PressActionRules.md

* 元の資料: `./_doc/arch/34_PressActionRules.md`
* 表が覆う行: 1〜28行（全行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 34-001 | 1「**PressActionRules.js**」 | 選択モード・頂点の選択のモードで、押下時に何の操作を始めるかを決める規則を、状態を持たない関数として提供する。 | 消す:ソース | `js/core/PressActionRules.js`（先頭の責務定義） |  |  |
| 34-002 | 1「（Phase 08-02b）のそれぞれ」 | 頂点の選択のモードを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 34-003 | 1「Phase 08-01で`InputTracker」 | InputTrackerの分岐から切り出して新設した記録。判定の順序・条件は移動前と同じ。 | 消す:経緯 |  |  |  |
| 34-004 | 2「**公開**：`resolvePressAction」 | 公開する2関数（resolvePressAction・resolveVertexPressAction）の名前・引数・戻り値の型。 | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction`・`resolveVertexPressAction`（JSDoc・コード） |  |  |
| 34-005 | 2「typedef`PressAction`」 | PressActionの種類（scaleSelection・rotateSelection・moveSelection・marquee・null）と、nullは何もしない（離した後のclickで判定）こと。 | 消す:ソース | `js/core/PressActionRules.js` `PressAction`（typedef） |  |  |
| 34-006 | 2「第3引数`scaleHandle`」 | 第3引数・第4引数をPhase 10-01・10-02で足した記録。 | 消す:経緯 |  |  |  |
| 34-007 | 2「（Phase 10-01）・`{ ty」 | typedef PressActionの各種類を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 34-008 | 2「Interrupt `261123_1213`で」 | dragHandleの結果と非公開のMOVE_HANDLE_NAMEを消した記録。 | 消す:経緯 |  |  |  |
| 34-009 | 2「は`hit.handle`を読まない」 | resolvePressActionはhit.handleを読まない。 | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction`（JSDoc） |  |  |
| 34-010 | 3「**判定の表**（この順に判定する）」 | 選択モードの押下時の分岐を、この順に判定する。 | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction`（JSDoc） |  |  |
| 34-011 | 5 | 選択モードの判定の表の見出し行（順・条件・結果）。 | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction`（JSDoc） |  |  |
| 34-012 | 7 | 順0：scaleHandleが空でない文字列なら拡大縮小を始める。図形の本体より優先し、isSelectedは呼ばない。 | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction`（JSDoc） |  |  |
| 34-013 | 7「外枠のハンドル。Phase 10-01」 | 順0を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 34-014 | 8 | 順0b：rotationCornerが空でない文字列なら回転を始める（外枠のハンドルの次、図形の本体より優先。hit・isSelectedは見ない）。 | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction`（JSDoc） |  |  |
| 34-015 | 8「回転の範囲。Phase 10-02」 | 順0bを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 34-016 | 9 | 順1：本体が選択集合内ならmoveSelection（単一選択でも有効）。 | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction`（JSDoc） |  |  |
| 34-017 | 10 | 順2：hit.bodyIdがnull（空白）ならmarquee。 | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction`（JSDoc） |  |  |
| 34-018 | 11 | 順3：それ以外（本体が選択集合外）はnull（何も始めない）。 | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction`（JSDoc） |  |  |
| 34-019 | 13「**頂点の選択のモードの判定の表**」 | 頂点の選択のモードの押下時の分岐をこの順に判定する。 | 消す:ソース | `js/core/PressActionRules.js` `resolveVertexPressAction`（JSDoc） |  |  |
| 34-020 | 13「（Phase 08-02b。」 | 頂点の選択のモードの表を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 34-021 | 13「選択モードの表は変えていない」 | 選択モードの表を変えていない記録。 | 消す:経緯 |  |  |  |
| 34-022 | 13「**正本は`resolveVertexPressAction`**」 | 頂点の選択のモードの判定の表はresolveVertexPressActionを正とする（ソースの引き方の約束）。 | 残す:3章 | ¦ PROJECT_ARCHITECTURE.md:9 |  |  |
| 34-023 | 13「は`{ type: 'dragSelect」 | VertexPressActionの種類（dragSelectedVertices・selectVertexAndDrag・marquee・null）と、targetはhit.handleそのもの。 | 消す:ソース | `js/core/PressActionRules.js` `VertexPressAction`（typedef） |  |  |
| 34-024 | 15 | 頂点の選択のモードの判定の表の見出し行。 | 消す:ソース | `js/core/PressActionRules.js` `resolveVertexPressAction`（JSDoc） |  |  |
| 34-025 | 17 | 順1：ハンドルがあり選ばれていれば、選んでいる頂点すべてのドラッグ（additiveによらない）。 | 消す:ソース | `js/core/PressActionRules.js` `resolveVertexPressAction`（JSDoc・コード） |  |  |
| 34-026 | 18 | 順2：ハンドルがあり未選択でadditiveが偽なら、その頂点だけを選び直してドラッグ。 | 消す:ソース | `js/core/PressActionRules.js` `resolveVertexPressAction`（JSDoc） |  |  |
| 34-027 | 19 | 順3：ハンドルがあり未選択でadditiveが真ならnull（離した後のclickで追加）。 | 消す:ソース | `js/core/PressActionRules.js` `resolveVertexPressAction`（JSDoc） |  |  |
| 34-028 | 20 | 順4：ハンドルが無ければ（本体の上・空白とも）marquee。図形は動かない。 | 消す:ソース | `js/core/PressActionRules.js` `resolveVertexPressAction`（JSDoc） |  |  |
| 34-029 | 22「`isVertexSelected`を呼ぶのは」 | isVertexSelectedを呼ぶのはhit.handleがあるときだけで1回。 | 消す:ソース | `js/core/PressActionRules.js` `resolveVertexPressAction`（JSDoc） |  |  |
| 34-030 | 22「頂点のハンドルだけに絞り込むのは」 | 頂点のハンドルだけへの絞り込みはここでは行わず、PointHitRulesが行う。InputTrackerの#classifyPointは結果をそのまま渡す。 | 消す:ソース | `js/core/PointHitRules.js` `findHandleHit`・`classifyPointHit`（JSDoc）、`js/core/InputTracker.js` `#classifyPoint`（JSDoc） | 18_PointHitRules.md:9 |  |
| 34-031 | 22「`additive`は`Ctrl`（`⌘`を含む）」 | additiveはCtrl（⌘を含む）の真偽値として読むだけ。 | 消す:ソース | `js/core/PressActionRules.js` `resolveVertexPressAction`（JSDoc @param additive） |  |  |
| 34-032 | 22「**不整合に見える組み合わせ**」 | 順1はCtrlによらずドラッグを始めるため、Ctrl＋選ばれている頂点を押して閾値以内で離すと、直後のclickでその頂点が選択から外れる（図形側と同じ約束。ガード処理を足さない）。 | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc） |  |  |
| 34-033 | 22「REQどおりの正しいふるまい」 | REQへの参照。 | 消す:経緯 |  |  |  |
| 34-034 | 23「**読むもの**：引数の`hit`」 | 読むのは引数hit（型参照のみでimport文は書かない）・isSelected・isVertexSelected・additiveで、何もimportせず引数を書き換えない。 | 消す:ソース | `js/core/PressActionRules.js` 先頭の責務定義・`resolvePressAction`・`resolveVertexPressAction`（JSDoc・コード） |  |  |
| 34-035 | 23「**`isSelected`を呼ぶのは本体」 | isSelectedを呼ぶのは本体の判定のときだけで、引数はhit.bodyId（空白のときは呼ばない）。 | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction`（JSDoc） |  |  |
| 34-036 | 23「呼び出しの回数を移動前と変えないため」 | 移動前との比較の理由。 | 消す:経緯 |  |  |  |
| 34-037 | 23「結果の`moveSelection`・`marquee`は毎回」 | 結果のmoveSelection・marqueeは毎回新しいオブジェクト。 | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction`（JSDoc @returns） |  |  |
| 34-038 | 23「は空でない文字列かだけを見る」 | scaleHandleは空でない文字列かだけを見る（名前の意味は知らない）。null・省略・空文字は外枠のハンドルなし。 | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction`（JSDoc @param scaleHandle・コード） |  |  |
| 34-039 | 23「回数は今までと同じ）。」 | 順1以降の結果とisSelectedの呼び出しの回数が今までと同じという比較。 | 消す:経緯 |  |  |  |
| 34-040 | 23「も空でない文字列かだけを見る」 | rotationCornerも空でない文字列かだけを見る（角の名前の意味は知らない）。順0が順0bより先のため、両方渡されても拡大縮小。 | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction`（JSDoc @param rotationCorner・コード） |  |  |
| 34-041 | 23「回数は今までと同じ。順0が」 | 順0b以外の結果とisSelectedの呼び出しの回数が今までと同じという比較。 | 消す:経緯 |  |  |  |
| 34-042 | 24「**使う側**：`core/Inpu」 | 使うのはInputTracker.handleMouseDownのみ。頂点の選択のモードの結果をDRAGGING_HANDLE・MARQUEE_SELECTINGへ、選択モードの結果を#beginScaleSelection・#beginRotateSelection・#beginMoveSelection・MARQUEE_SELECTINGへ振り分け、nullは何もしない。 | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown`（JSDoc・コード） | 06_InputTracker.md:14・19 |  |
| 34-043 | 24「Phase 10-01で第3引数」 | 第3引数・第4引数を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 34-044 | 24「それ以前の判定（中ボタン」 | 中ボタン・Space・パン・スポイトの待ち受け・図形作成モード等の判定と、当たり分類・event.altKeyの記憶はInputTrackerが持つ。 | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown`（JSDoc） |  |  |
| 34-045 | 24「は`InputTracker`に残る」 | 分岐を切り出した後もInputTrackerに残るという比較。 | 消す:経緯 |  |  |  |
| 34-046 | 25「**知らないこと**：DOM・イベント」 | DOM・イベント・修飾キー・操作モード・入力状態・図形種別・VectorModelを知らない（頂点の選択のモードはadditiveの真偽値だけを受け取る）。 | 消す:ソース | `js/core/PressActionRules.js` 先頭の責務定義（コード：何もimportしない） |  |  |
| 34-047 | 25「は`Ctrl`で変えない」 | 選択モードの押下時の分岐の表はCtrlで変えない（Ctrlはclickと範囲選択の確定でのみ見る）。 | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown`（JSDoc） |  |  |
| 34-048 | 25「2026-11-14 発注者の決定」 | 決定の日付の記録。 | 消す:経緯 |  |  |  |
| 34-049 | 26「**置き場所の理由**：分岐の表を」 | InputTrackerはDragTracker・DOMに依存し、ソースを書き換えないテストの規則のもとでは非公開メソッドを確かめられないため、分岐の表をnode --testで確かめられる状態のない規則に置いた（PointHitRulesと同じ形）。 | 移す:先頭 | `js/core/PressActionRules.js` |  |  |
| 34-050 | 26「の再分離（状態の所有者設計）」 | InputTrackerの再分離ではないという過去の設計判断の記録。 | 消す:経緯 |  |  |  |
| 34-051 | 27「押下時の分岐の表を変えるときは」 | 押下時の分岐の表を変えるときはこのファイルだけを変える。 | 移す:JSDoc | `js/core/PressActionRules.js` `resolvePressAction` |  |  |
| 34-052 | 27「選択モードの当たり分類では`hit.handle`は常に」 | 選択モードの当たり分類ではhit.handleが常にnull（includeHandlesが偽）のため、図形ごとのハンドルの枝は持たない。 | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction`（JSDoc）、`js/core/PointHitRules.js` `classifyPointHit`（JSDoc） | 18_PointHitRules.md:9 |  |
| 34-053 | 28「`test/core/PressAct」 | 押下の判定の規則のテストが`test/core/PressActionRules.test.js`にある。 | 消す:ソース | `test/core/PressActionRules.test.js` 先頭の責務定義 |  |  |
| 34-054 | 28「27件。Interrupt」 | テストの件数と内訳・件数の増減の記録。 | 消す:経緯 |  |  |  |
