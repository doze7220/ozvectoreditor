# 表: 37_SpriteFitRules.md

* 元の資料: `./_doc/arch/37_SpriteFitRules.md`
* 表が覆う行: 1〜8行（全行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 37-001 | 1「**SpriteFitRules.js**」 | スプライトの外枠と描画先の大きさ・余白から、外枠を余白の内側へ収めて中央に置く倍率と平行移動を、状態を持たない関数として提供する。 | 消す:ソース | `js/core/SpriteFitRules.js`（先頭の責務定義） |  |  |
| 37-002 | 1「（Phase 08-02aで新設）」 | 新設したPhaseの記録。 | 消す:経緯 |  |  |  |
| 37-003 | 2「**公開**：`computeSpriteFitTra」 | 公開関数computeSpriteFitTransform(bounds, width, height, padding = 0)の引数と戻り値、定義は スクリーン = ワールド × scale + offset。 | 消す:ソース | `js/core/SpriteFitRules.js` `computeSpriteFitTransform`（JSDoc） |  |  |
| 37-004 | 3「（正本はJSDoc）」 | 規則の正本はJSDocとする（ソースの引き方の約束）。 | 残す:3章 | ¦ PROJECT_ARCHITECTURE.md:9 |  |  |
| 37-005 | 3「`bounds`が`null`・オブジェクトでない」 | 規則の要約：boundsや引数が不正ならnull、外枠の幅・高さが0の軸は倍率の制約にしない、min(使える幅/外枠の幅, 使える高さ/外枠の高さ)、拡大も行い上限・下限を設けない、引数を書き換えず戻り値は毎回新しいオブジェクト。 | 消す:ソース | `js/core/SpriteFitRules.js` `computeSpriteFitTransform`（JSDoc・コード） |  |  |
| 37-006 | 4「何もimportしない（」 | 何もimportしない（asset/のファイルもimportしない）。 | 消す:ソース | `js/core/SpriteFitRules.js` 先頭の責務定義（コード：import文なし） |  |  |
| 37-007 | 4「DOM・`<canvas>`・スプライトJSの中身」 | DOM・canvas・スプライトJSの中身・図形・ViewTransformを知らない。 | 消す:ソース | `js/core/SpriteFitRules.js` 先頭の責務定義（状態・DOMを持たない規則）・コード |  |  |
| 37-008 | 4「`bounds`はスプライトデータ」 | boundsはスプライトデータ（書き出し形式）のboundsの形（SpriteSerializerが作るワールド座標の外枠）を受け取るだけ。 | 移す:JSDoc | `js/core/SpriteFitRules.js` `computeSpriteFitTransform` |  |  |
| 37-009 | 5「**使う側**：`wiring/ToolIconWiring`」 | 使うのはwiring/ToolIconWiringと、core/ThumbnailRulesのcomputeThumbnailFit（図形の一覧のサムネイルの収め方）。 | 消す:ソース | `js/wiring/ToolIconWiring.js`（コード：import）、`js/core/ThumbnailRules.js` `computeThumbnailFit`（コード・JSDoc） | 51_ThumbnailRules.md:3・6 |  |
| 37-010 | 5「Phase 11-02。`core/`の規則」 | ThumbnailRulesが使い始めたPhaseの記録。 | 消す:経緯 |  |  |  |
| 37-011 | 5「`core/`の中では`ThumbnailRules`以外から使われない」 | core/の中ではThumbnailRules以外から使われない。 | 消す:ソース | `js/core/ThumbnailRules.js`（コード：import文） |  |  |
| 37-012 | 6「**置き場所の理由**：収める計算を」 | 収める計算をnode --testで確かめるため（ToolIconWiringはDOM・Canvasに依存して確かめられない）。wiring/は判定・計算の規則を持たない方針のため、core/に状態を持たない関数として置いた。 | 移す:先頭 | `js/core/SpriteFitRules.js` |  |  |
| 37-013 | 6「`core/`は`asset/`をimportしないため」 | core/はasset/をimportしないため、ここは何もimportしない。 | 残す:1章 | ¦ PROJECT_ARCHITECTURE.md:385 |  |  |
| 37-014 | 7「**注意**：`ViewFitRules.computeFitView`とは別の定義」 | ViewFitRules.computeFitViewとは別の定義。あちらは表示倍率の上限・下限があり、ViewTransformのオフセットを返す。こちらは上限・下限がなく拡大もする。 | 移す:JSDoc | `js/core/SpriteFitRules.js` `computeSpriteFitTransform` |  |  |
| 37-015 | 8「`test/core/SpriteFitR」 | 収める計算のテストが`test/core/SpriteFitRules.test.js`にある。 | 消す:ソース | `test/core/SpriteFitRules.test.js` 先頭の責務定義 |  |  |
| 37-016 | 8「（16件。」 | テストの件数の記録。 | 消す:経緯 |  |  |  |
