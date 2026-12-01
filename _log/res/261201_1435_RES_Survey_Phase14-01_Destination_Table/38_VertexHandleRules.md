# 表: 38_VertexHandleRules.md

* 元の資料: `./_doc/arch/38_VertexHandleRules.md`
* 表が覆う行: 1〜12行（全行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 38-001 | 1「**VertexHandleRules.js**」 | 頂点の選択モードで描く頂点のハンドルの一覧の組み立て、ハンドル名が頂点のハンドルかの判定、矩形に入る頂点の収集、選んでいる頂点の範囲の算出を、図形の共通メソッドだけを使う状態を持たない関数として提供する。 | 消す:ソース | `js/core/VertexHandleRules.js`（先頭の責務定義） |  |  |
| 38-002 | 1「収集（Phase 08-02b）」 | 矩形に入る頂点の収集を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 38-003 | 1「算出（Phase 08-04）」 | 選んでいる頂点の範囲の算出を足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 38-004 | 1「（Phase 08-02aで新設）」 | 新設したPhaseの記録。 | 消す:経緯 |  |  |  |
| 38-005 | 2「**公開**：`collectVertexHandles(mode」 | 公開する4関数（collectVertexHandles・isVertexHandle・collectVertexHandlesInRect・computeVertexHandlesBounds）の名前・引数・戻り値の型。 | 消す:ソース | `js/core/VertexHandleRules.js` 各関数のJSDoc・export（コード） |  |  |
| 38-006 | 2「（Phase 08-02b）と、`compute」 | collectVertexHandlesInRectを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 38-007 | 2「（Phase 08-04）。」 | computeVertexHandlesBoundsを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 38-008 | 3「**`collectVertexHandles`**：」 | collectVertexHandlesの規則（VERTEX以外は空配列、selectedIdsの図形について描画順・getVertexHandleNames順に位置を求めnullは飛ばす、selected付与、ハンドル0個の図形は含めない、毎回新しい配列で引数を書き換えない）。 | 消す:ソース | `js/core/VertexHandleRules.js` `collectVertexHandles`（JSDoc） |  |  |
| 38-009 | 4「**`isVertexHandle`**：」 | isVertexHandleはshapeがgetVertexHandleNamesを持ちその一覧にhandleNameが含まれるときだけ真。shapeがnull・undefinedでも例外を投げない。 | 消す:ソース | `js/core/VertexHandleRules.js` `isVertexHandle`（JSDoc） |  |  |
| 38-010 | 5「（Phase 08-02b。頂点の選択モード」 | collectVertexHandlesInRectを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 38-011 | 5「頂点の選択モードの範囲選択が使う」 | collectVertexHandlesInRectは頂点の選択モードの範囲選択が使う。 | 消す:ソース | `js/core/InputTracker.js` `#commitMarquee`（JSDoc・コード） | 06_InputTracker.md:27 |  |
| 38-012 | 5「`shapes`の並び（描画順）のうち**」 | selectedIdsに含まれる図形だけを対象に、描画順・getVertexHandleNames順に位置を求め（nullは飛ばす）、境界の上を含めて矩形に入る頂点を集める。並びは図形の並び→ハンドル名の順で、毎回新しい配列を返し引数を書き換えない。 | 消す:ソース | `js/core/VertexHandleRules.js` `collectVertexHandlesInRect`（JSDoc） |  |  |
| 38-013 | 5「**矩形は正規化済み（`min」 | 矩形は正規化済み（min <= max）の値を受け取る前提で、正規化はInputTrackerの確定処理が1か所で行う。 | 消す:ソース | `js/core/VertexHandleRules.js` `collectVertexHandlesInRect`（JSDoc） |  |  |
| 38-014 | 5「図形の当たり（`intersectsRect`）は使わない」 | intersectsRectは線が矩形にかかれば真になり、頂点が矩形の外でも選ばれてしまうため使わない。 | 移す:JSDoc | `js/core/VertexHandleRules.js` `collectVertexHandlesInRect` |  |  |
| 38-015 | 5「**`collectVertexHandles`と走査を共有しない**」 | collectVertexHandlesと走査を共有しない（集める条件と戻り値の形が違い、共通化すると既存の本体を書き換えることになるため）。 | 移す:JSDoc | `js/core/VertexHandleRules.js` `collectVertexHandlesInRect` |  |  |
| 38-016 | 5「将来、戻り値の形がそろう変更が入るなら」 | 将来括り直しを検討するという予定。 | 消す:経緯 |  |  |  |
| 38-017 | 6「（Phase 08-04。位置の数値入力」 | computeVertexHandlesBoundsを足したPhaseの記録。 | 消す:経緯 |  |  |  |
| 38-018 | 6「位置の数値入力が使う）」 | computeVertexHandlesBoundsは位置の数値入力（PositionInputEditor）が使う。 | 消す:ソース | `js/edit/PositionInputEditor.js` `#resolveTargetAndBounds`（コード） | 14_edit.md:27 |  |
| 38-019 | 6「選んでいる頂点（`{ shapeId, handle }`の組）の」 | 選んでいる頂点の位置だけを囲む範囲を求める（図形をidで引き、位置が求まった組だけから最小・最大。0件は null。頂点のハンドルかの判定はしない。引数を書き換えない）。 | 消す:ソース | `js/core/VertexHandleRules.js` `computeVertexHandlesBounds`（JSDoc） |  |  |
| 38-020 | 6「**線の太さを見ない**」 | 線の太さを見ず、図形の外枠（ShapeExtentReader）とは別の求め方で、使い分けはPositionInputEditorが行う。 | 消す:ソース | `js/core/VertexHandleRules.js` `computeVertexHandlesBounds`（JSDoc）、`js/edit/PositionInputEditor.js` `#resolveTargetAndBounds`（JSDoc） |  |  |
| 38-021 | 6「円・弧のハンドル名が渡されると」 | 円・弧のハンドル名が渡されるとgetHandlePositionが常にnullで位置が求まらず飛ばされる。種別の分岐は持たない。 | 消す:ソース | `js/shapes/Ellipse.js` `getHandlePosition`（JSDoc）、`js/core/VertexHandleRules.js` `computeVertexHandlesBounds`（JSDoc：nullは飛ばす） |  |  |
| 38-022 | 6「Interrupt `261123_1213`で円・弧」 | 円・弧のハンドルの位置の式を消した記録。 | 消す:経緯 |  |  |  |
| 38-023 | 6「**既存の2関数と走査を共有しない**」 | 既存の2関数と走査を共有しない。 | 消す:ソース | `js/core/VertexHandleRules.js` `computeVertexHandlesBounds`（JSDoc） |  |  |
| 38-024 | 7「**読むもの**：図形の共通メソッド」 | 読むのは図形の共通メソッドgetVertexHandleNames・getHandlePositionとidだけ（図形種別の分岐・図形固有のプロパティ名・vertexIndex規約を持たない）。importはInputModesのOperationModeのみ。 | 消す:ソース | `js/core/VertexHandleRules.js` 先頭の責務定義（コード：import文・呼ぶメソッド） |  |  |
| 38-025 | 8「**使う側**：`main.js`（`renderCurrentState」 | 使うのはmain.js（renderCurrentStateがcollectVertexHandlesの結果をcanvasManager.renderへ渡す）・core/PointHitRules（findHandleHitがisVertexHandleで頂点のハンドルだけを当たりにする）・core/InputTracker（#commitMarqueeがcollectVertexHandlesInRect）・edit/PositionInputEditor（computeVertexHandlesBounds）。 | 消す:ソース | `js/main.js`（`renderCurrentState`・コード）、`js/core/PointHitRules.js` `findHandleHit`（JSDoc）、`js/core/InputTracker.js` `#commitMarquee`（JSDoc）、`js/edit/PositionInputEditor.js`（コード） | 18_PointHitRules.md:3・14_edit.md:27 |  |
| 38-026 | 8「Interrupt `261123_1213`で`InputTracker`から移った」 | isVertexHandleがInputTrackerから移った記録。 | 消す:経緯 |  |  |  |
| 38-027 | 8「Phase 08-04で`edit/`から`core/`をimportする例が増えた」 | importの例が増えた記録。 | 消す:経緯 |  |  |  |
| 38-028 | 8「の両方が使う位置づけ」 | core/の処理とmain.jsの両方が使う位置づけ（SelectionRulesと同じ）。 | 消す:ソース | `js/main.js`・`js/core/InputTracker.js`（コード：import文） |  |  |
| 38-029 | 8「**Phase 11-05：渡す`shapes`は」 | 変えられる図形だけを渡す（隠れている・ロックされている図形はハンドルも出ず矩形にも入らない）。main.jsのcollectVertexHandlesとInputTrackerの頂点の範囲選択が使う。 | 消す:ソース | `js/main.js`（`collectVertexHandles`の呼び出し）、`js/core/InputTracker.js` `#commitMarquee`（JSDoc） |  |  |
| 38-030 | 8「Phase 11-05：」 | 変えられる図形だけを渡すようにしたPhaseの記録。 | 消す:経緯 |  |  |  |
| 38-031 | 8「この規則は渡された`shapes`を走査するだけで」 | この規則は渡されたshapesを走査するだけで変えられるかを知らない。selectedIdsにはgetSelectedIds()（変えられないものを含む選択）を渡す。 | 移す:JSDoc | `js/core/VertexHandleRules.js` `collectVertexHandles` |  |  |
| 38-032 | 8「`computeVertexHandlesBounds`の`shapes`（」 | computeVertexHandlesBoundsのshapesはPositionInputEditorがgetShapes()（全部）で渡し、選んだ頂点のidで図形を引くだけ（頂点の選択は変えられる図形だけのため結果は変わらない）。 | 移す:JSDoc | `js/core/VertexHandleRules.js` `computeVertexHandlesBounds` |  |  |
| 38-033 | 9「**知らないこと**：DOM・`CanvasManager`」 | DOM・CanvasManagerの描き方・VectorModel・表示倍率・履歴・入力の状態を知らない。 | 消す:ソース | `js/core/VertexHandleRules.js` 先頭の責務定義（DOMに触れない）・コード（import文） |  |  |
| 38-034 | 10「**置き場所の理由**：`CanvasManager`は状態」 | CanvasManagerは状態・図形を知らず、main.jsは判定・計算を持たず、InputTrackerは図形種別を知らない。この3つの制約を同時に満たす置き場所がcore/の状態を持たない規則だった。ハンドル名の一覧の読み取りを1か所にまとめる意味もある。 | 移す:先頭 | `js/core/VertexHandleRules.js` |  |  |
| 38-035 | 10「`InputTracker`の再分離ではない」 | InputTrackerの再分離ではないという過去の設計判断の記録。 | 消す:経緯 |  |  |  |
| 38-036 | 11「**注意**：importは`core/InputModes`のみで」 | importはInputModesのみで、PointHitRulesをimportしない（PointHitRules → VertexHandleRulesの一方向）。 | 消す:ソース | `js/core/VertexHandleRules.js`・`js/core/PointHitRules.js`（コード：import文） |  |  |
| 38-037 | 11「頂点として扱う名前の正本は図形の」 | 頂点として扱う名前の正本は図形のgetVertexHandleNamesとする（ソースの引き方の約束）。 | 残す:3章 | ¦ PROJECT_ARCHITECTURE.md:9 |  |  |
| 38-038 | 11「表示（`collectVertexHandles`）と当たりの絞り込み」 | 表示（collectVertexHandles）と当たりの絞り込み（isVertexHandle）が同じ一覧を読むため、食い違わない。 | 移す:JSDoc | `js/core/VertexHandleRules.js` `isVertexHandle` |  |  |
| 38-039 | 12「**テスト**：`test/core/VertexHandleRules」 | 頂点のハンドル規則のテストが`test/core/VertexHandleRules.test.js`にあり、実物の図形クラスで検証する。 | 消す:ソース | `test/core/VertexHandleRules.test.js` 先頭の責務定義 |  |  |
| 38-040 | 12「（26件。Phase 08-04」 | テストの件数と内訳・件数の増減の記録。 | 消す:経緯 |  |  |  |
