# 行き先の表：`21_GridSpacingRules.md`
* 元の資料：`./_doc/arch/21_GridSpacingRules.md`
* 表が覆う行の範囲：1〜8行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`21-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 21-001 | 1「GridSpacingRules.js」 | GridSpacingRules.js は表示倍率からグリッドの細線・太線の間隔（ワールド座標の長さ）を求める規則を、状態を持たない関数として提供する | 消す:ソース | `js/core/GridSpacingRules.js` 先頭の責務定義 |  |  |
| 21-002 | 1「Phase 07-03で`CanvasManager`から切り出した」 | CanvasManager から切り出したPhase番号 | 消す:経緯 |  |  |  |
| 21-003 | 2「**公開**」 | 公開は computeGridSpacing(scale) → { minor, major }。定数（基準の間隔・画面上の最小の間隔・繰り上げの最大回数）は非公開。細線の間隔は10から始め、画面上の間隔が8px未満の間は10倍ずつ繰り上げ、太線は細線の10倍 | 消す:ソース | `js/core/GridSpacingRules.js` `computeGridSpacing` のJSDoc・定数 `GRID_BASE_SPACING`・`GRID_MIN_SCREEN_SPACING`・`GRID_MAX_SPACING_STEPS`（コード） | PROJECT_ARCHITECTURE.md:782 |  |
| 21-004 | 3「**契約**」 | 不正な倍率でも例外を投げず停止する（0・負の値は上限まで繰り上げて細線 1e11、NaN・Infinity は細線10）。呼び出し側は正の有限の倍率だけを描画に使う | 消す:ソース | `js/core/GridSpacingRules.js` `computeGridSpacing` のJSDoc |  |  |
| 21-005 | 3「（倍率の検査は`CanvasManager`に残る）」 | 倍率の検査は CanvasManager が行う | 消す:ソース | `js/core/CanvasManager.js` の `!(scale > 0) \|\| !Number.isFinite(scale)` の検査（コード） |  |  |
| 21-006 | 3「切り出し前の式と同じ結果で」 | 切り出し前の式と同じ結果で、グリッドの見た目は変わらないという過去との比較 | 消す:経緯 |  |  |  |
| 21-007 | 4「**読むもの**」 | GridSpacingRules は何も import しない | 消す:ソース | `js/core/GridSpacingRules.js` の import の無さ（コード） |  |  |
| 21-008 | 5「**使う側**」 | 使う側は core/CanvasManager（#drawGrid）・core/RulerRenderer（定規の目盛りの間隔）・wiring/DisplayWiring（#syncGridSizeReadout のグリッド1マスの表示） | 消す:ソース | `js/core/CanvasManager.js`・`js/core/RulerRenderer.js`・`js/wiring/DisplayWiring.js` の import・呼び出し（コード） | PROJECT_ARCHITECTURE.md:782 |  |
| 21-009 | 5「Phase 08-01で`main.js`から移った」 | #syncGridSizeReadout を Phase 08-01 で main.js から DisplayWiring へ移したという記録 | 消す:経緯 |  |  |  |
| 21-010 | 5「同じ関数を3か所が使う」 | 同じ関数を3か所（グリッド・定規・ステータスバー）が使う。間隔の規則を二重に書かない。ズームで繰り上がるとグリッド・定規・ステータスバーが同時に変わる | 残す:2章 | `js/core/GridSpacingRules.js` `computeGridSpacing`（持ち主。グリッド・定規・ステータスバーが同じ間隔の規則を共有し、二重に書くと食い違う） | PROJECT_ARCHITECTURE.md:782 |  |
| 21-011 | 6「**知らないこと**」 | GridSpacingRules は DOM・描画・ビュー変換の状態・表示の状態を知らない | 消す:ソース | `js/core/GridSpacingRules.js` `computeGridSpacing`（引数は scale のみ・状態なし＝コード）・`js/core/GridSpacingRules.js` 先頭の責務定義 |  |  |
| 21-012 | 7「**置き場所の理由**」 | 規則を CanvasManager の中の定数と繰り上げの処理から、RulerRenderer と main.js（現在は wiring/DisplayWiring）も使えるように切り出した。CanvasManager は RulerRenderer・DisplayWiring から規則だけを取り出せないため、状態を持たない規則として置く | 移す:先頭 | `js/core/GridSpacingRules.js` |  |  |
| 21-013 | 7「状態を持たない規則として切り出した」 | 切り出した（過去の経過）と、main.js（現在は wiring/DisplayWiring）という旧称 | 消す:経緯 |  |  |  |
| 21-014 | 8「**テスト**」 | GridSpacingRules のテストは test/core/GridSpacingRules.test.js にあり、切り出し前の式を参照用の補助関数として多数の倍率で比べる | 消す:ソース | `test/core/GridSpacingRules.test.js` 先頭の責務定義・コード |  |  |
