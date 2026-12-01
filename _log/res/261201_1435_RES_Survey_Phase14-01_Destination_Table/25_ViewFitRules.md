# 行き先の表：`25_ViewFitRules.md`
* 元の資料：`./_doc/arch/25_ViewFitRules.md`
* 表が覆う行の範囲：1〜8行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`25-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 25-001 | 1「**ViewFitRules.js**」 | ViewFitRules.js は全体を画面に収める表示倍率とオフセットの計算を、状態を持たない関数として提供する | 消す:ソース | `js/core/ViewFitRules.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:58 |  |
| 25-002 | 1「（Phase 07-03で新設）」 | ViewFitRules.js を新設したPhase番号 | 消す:経緯 |  |  |  |
| 25-003 | 2「**公開**」 | 公開は定数 FIT_VIEW_MARGIN_PX（40。画面上の余白。各辺）と computeFitView(bounds, viewportWidth, viewportHeight, { minScale, maxScale, margin }) → { scale, offsetX, offsetY } | 消す:ソース | `js/core/ViewFitRules.js` `FIT_VIEW_MARGIN_PX`・`computeFitView` のJSDoc（40 は定数の値＝コード） |  |  |
| 25-004 | 3「**契約**」 | bounds が null（図形0個）なら倍率1・原点が領域の中心。それ以外は範囲の幅・高さが正の軸だけで「使える大きさ ÷ 長さ」の最小を倍率とし（両方0なら1）、minScale〜maxScale に収める（領域が余白より小さくても例外を投げず倍率は下限）。範囲の中心が領域の中心に写るオフセットを返す | 消す:ソース | `js/core/ViewFitRules.js` `computeFitView` のJSDoc・コード |  |  |
| 25-005 | 4「**読むもの**」 | 何も import しない。DOM に触れない | 消す:ソース | `js/core/ViewFitRules.js` 先頭の責務定義（純粋な規則。DOM・状態を持たない）・import の無さ（コード） |  |  |
| 25-006 | 4「`ViewTransform`の変換の定義を」 | computeFitView は ViewTransform の変換の定義（スクリーン = ワールド × 倍率 + オフセット）を「範囲の中心を領域の中心に置く」向きに解いた配置の計算である | 移す:JSDoc | `js/core/ViewFitRules.js` `computeFitView`（JSDoc に ViewTransform の変換の定義を解いたものであることは無い） | 25_ViewFitRules.md:7「`ViewTransform`の変換の定義を変えると」 |  |
| 25-007 | 4「スクリーン⇔ワールドの変換の関数」 | スクリーン⇔ワールドの変換の関数（screenToWorld・worldToScreen）は ViewFitRules に書かず、変換は ViewTransform が持つ | 残す:2章 | `js/core/ViewTransform.js` `screenToWorld`・`worldToScreen`（座標変換の持ち主） |  |  |
| 25-008 | 5「**使う側**」 | 使う側は wiring/DisplayWiring の #fitViewToShapes() のみ（ShapeExtentReader.getAllBounds() の結果とキャンバス要素の大きさ、ViewTransform の下限・上限を渡し、結果を viewTransform.setView へ渡す） | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring.#fitViewToShapes` のJSDoc・コード | 36_DisplayWiring.md:5・7 |  |
| 25-009 | 6「**知らないこと**」 | DOM・ビュー変換の状態を知らない | 消す:ソース | `js/core/ViewFitRules.js` 先頭の責務定義（DOM・状態を持たない） |  |  |
| 25-010 | 6「左のツールバー・右のパネルの列・`?dev`のウィンドウ（隠れる」 | 左のツールバー・右のパネルの列・?dev のウィンドウの隠れる部分は考慮しない（キャンバスの領域は左のツールバー・右のパネルの列を除いた所）。ウィンドウの大きさの変化は追従せず押した時点の大きさで求める | 移す:JSDoc | `js/wiring/DisplayWiring.js` `DisplayWiring.#fitViewToShapes`（JSDoc に隠れる部分を考慮しないこと・押した時点の大きさで求めることは無い） |  |  |
| 25-011 | 7「`ViewTransform`の変換の定義を変えると」 | ViewTransform の変換の定義を変えると、computeFitView のオフセットの式と食い違う | 移す:JSDoc | `js/core/ViewFitRules.js` `computeFitView`（25-006 と同じ中身） | 25_ViewFitRules.md:4 |  |
| 25-012 | 7「テストは結果を実物の`ViewTransform`へ設定して」 | テストは結果を実物の ViewTransform へ設定して worldToScreen が領域の中心になることで確かめ、食い違いを検出する | 消す:ソース | `test/core/ViewFitRules.test.js` `applyToView`（JSDoc「結果を ViewTransform へ設定して返す」）・`worldToScreen` を使うテスト（コード） |  |  |
| 25-013 | 8「**テスト**」 | ViewFitRules のテストは test/core/ViewFitRules.test.js にある | 消す:ソース | `test/core/ViewFitRules.test.js` 先頭の責務定義 |  |  |
