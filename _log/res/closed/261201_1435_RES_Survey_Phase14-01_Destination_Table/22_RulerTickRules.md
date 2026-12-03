# 行き先の表：`22_RulerTickRules.md`
* 元の資料：`./_doc/arch/22_RulerTickRules.md`
* 表が覆う行の範囲：1〜7行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`22-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 22-001 | 1「RulerTickRules.js」 | RulerTickRules.js は定規の目盛りの位置（ワールド座標と太線か）と数字の文字列の規則を、状態を持たない関数として提供する | 消す:ソース | `js/core/RulerTickRules.js` 先頭の責務定義 |  |  |
| 22-002 | 1「（Phase 07-03で新設）」 | RulerTickRules.js を新設したPhase番号 | 消す:経緯 |  |  |  |
| 22-003 | 2「**公開**」 | 公開は computeRulerTicks(minValue, maxValue, minorSpacing, majorSpacing) → Array<{ value, major }>（value の昇順。typedef RulerTick）と、formatRulerLabel(value) → 整数の文字列 | 消す:ソース | `js/core/RulerTickRules.js` `computeRulerTicks`・`js/core/RulerTickRules.js` `formatRulerLabel`・`js/core/RulerTickRules.js` `RulerTick` のJSDoc |  |  |
| 22-004 | 3「**契約**」 | minValue〜maxValue（両端を含む）の細線の位置を「整数インデックス × minorSpacing」で求める（加算の誤差を累積させない）。major は majorSpacing / minorSpacing を Math.round で丸めた比の倍数のインデックス。value の -0 は 0 へ正規化する。引数が有限の数でない・間隔が正でない・丸めた比が1未満・minValue > maxValue のときは空配列を返し例外を投げない。formatRulerLabel は Math.round した整数で、-0 は '0' | 消す:ソース | `js/core/RulerTickRules.js` `computeRulerTicks`・`js/core/RulerTickRules.js` `formatRulerLabel` のJSDoc |  |  |
| 22-005 | 3「（実際の呼び出しは比が整数の10）」 | 実際の呼び出しは比が整数の10 | 消す:ソース | `js/core/GridSpacingRules.js` `computeGridSpacing`（`major: minor * 10`＝コード）・`js/core/RulerRenderer.js` の呼び出し（コード） |  |  |
| 22-006 | 4「**読むもの**」 | RulerTickRules は何も import しない。DOM・ctx に触れない | 消す:ソース | `js/core/RulerTickRules.js` 先頭の責務定義・import の無さ（コード） |  |  |
| 22-007 | 5「**使う側**」 | 使う側は core/RulerRenderer のみ | 消す:ソース | `js/core/RulerRenderer.js` の import・呼び出し（コード） |  |  |
| 22-008 | 6「**知らないこと**」 | RulerTickRules は描画・ビュー変換・表示倍率を知らない（間隔は呼び出し側が GridSpacingRules で求めて渡す） | 消す:ソース | `js/core/RulerTickRules.js` 先頭の責務定義・`js/core/RulerRenderer.js` の `computeGridSpacing` の呼び出し（コード） |  |  |
| 22-009 | 7「**テスト**」 | RulerTickRules のテストは test/core/RulerTickRules.test.js にある | 消す:ソース | `test/core/RulerTickRules.test.js` 先頭の責務定義 |  |  |
