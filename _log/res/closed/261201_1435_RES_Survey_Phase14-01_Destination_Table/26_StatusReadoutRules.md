# 行き先の表：`26_StatusReadoutRules.md`
* 元の資料：`./_doc/arch/26_StatusReadoutRules.md`
* 表が覆う行の範囲：1〜7行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`26-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 26-001 | 1「**StatusReadoutRules.js**」 | StatusReadoutRules.js はステータスバーの座標・大きさ・グリッドの表示の文字列の規則を、状態を持たない関数として提供する | 消す:ソース | `js/core/StatusReadoutRules.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:62 |  |
| 26-002 | 1「文言・記号（`X:`」 | ステータスバーの文言・記号（X:・Y:・W:・H:・グリッド:・—・項目の間の半角空白2つ）の唯一の定義箇所は StatusReadoutRules.js | 残す:2章 | `js/core/StatusReadoutRules.js` `READOUT_TEXT`（ステータスバーの文言・記号の持ち主） |  |  |
| 26-003 | 1「（Phase 07-03で新設）」 | StatusReadoutRules.js を新設したPhase番号 | 消す:経緯 |  |  |  |
| 26-004 | 1「数字の形`formatReadoutNumber`（小数第1位）は」 | 数字の形 formatReadoutNumber（小数第1位）は、ステータスバーに加えてオプションバーの位置の欄にも使う | 残す:2章 | `js/core/StatusReadoutRules.js` `formatReadoutNumber`（数字の形の持ち主） | 26_StatusReadoutRules.md:4 |  |
| 26-005 | 1「Phase 08-04。責務定義はこの旨に書き直した」 | 位置の欄でも使うことにしたPhase番号と、責務定義を書き直した・関数・文言は変えていないという経緯 | 消す:経緯 |  |  |  |
| 26-006 | 2「**公開**」 | 公開は formatReadoutNumber(value)（有限の数でなければ —。小数第1位に丸めて固定。-0・-0.04 は 0.0）・formatCursorReadout(point)（X: 120.5  Y: -40.0。null なら X: —  Y: —）・formatSizeReadout(bounds)（W: 120.0  H: 80.0。null なら W: —  H: —）・formatGridReadout(spacing)（グリッド: 10px。整数のまま。有限の数でなければ グリッド: —）。文言は非公開の Object.freeze した定数 | 消す:ソース | `js/core/StatusReadoutRules.js` `formatReadoutNumber`・`formatCursorReadout`・`formatSizeReadout`・`formatGridReadout` のJSDoc・`READOUT_TEXT` のJSDoc（`Object.freeze` はコード） |  |  |
| 26-007 | 3「**読むもの**」 | 何も import しない | 消す:ソース | `js/core/StatusReadoutRules.js` 先頭の責務定義（DOMに触れない）・import の無さ（コード） |  |  |
| 26-008 | 4「**使う側**」 | 使う側は wiring/DisplayWiring（#syncCursorReadout・#syncSelectionSizeReadout・#syncGridSizeReadout）。ToolRules と同じ、main.js 側の配線から使うUIの表示の規則という位置づけ | 消す:ソース | `js/wiring/DisplayWiring.js` の import（`formatCursorReadout`・`formatSizeReadout`・`formatGridReadout`。コード）・`DisplayWiring.#syncCursorReadout`・`#syncSelectionSizeReadout`・`#syncGridSizeReadout` のJSDoc | 36_DisplayWiring.md:5・7 |  |
| 26-009 | 4「`edit/PositionInputRule」 | edit/PositionInputRule が formatReadoutNumber だけを使う（オプションバーの位置の欄の数字の形。edit/ から core/ への下向きの依存） | 消す:ソース | `js/edit/PositionInputRules.js` の import・先頭のコメント（依存の向き）・`buildPositionInputView` のJSDoc |  |  |
| 26-010 | 4「Phase 08-04。`edit/`から」 | 位置の欄で使うことにしたPhase番号 | 消す:経緯 |  |  |  |
| 26-011 | 4「`edit/TransformInputRules`も」 | edit/TransformInputRules も formatReadoutNumber だけを使う（幅・高さの欄の数字の形。edit/ から core/ への下向きの依存） | 消す:ソース | `js/edit/TransformInputRules.js` の import・先頭のコメント（依存の向き） |  |  |
| 26-012 | 4「Phase 10-03。`edit/`から」 | 幅・高さの欄で使うことにしたPhase番号 | 消す:経緯 |  |  |  |
| 26-013 | 4「数字の形の正本が1か所のため」 | 数字の形の正本が1か所のため、位置・幅・高さの欄とステータスバーの座標・大きさは同じ形になる | 消す:重なる | 26-004 | 26_StatusReadoutRules.md:1 |  |
| 26-018 | 4「数字の形の正本が1か所のため」 | `-0`・丸めて0になる負の値（-0.04 など）は `0.0` になる（`-0.0` と表示しない） | 消す:ソース | `js/core/StatusReadoutRules.js` `formatReadoutNumber`（JSDoc） | 26_StatusReadoutRules.md:1 |  |
| 26-014 | 5「**知らないこと**」 | DOM・座標の求め方・外枠の求め方を知らない（値は引数で受け取る） | 消す:ソース | `js/core/StatusReadoutRules.js` 先頭の責務定義・各関数の引数（コード） |  |  |
| 26-015 | 6「`formatReadoutNumber`が有限でない数に返す」 | formatReadoutNumber が有限でない数に返す — は input type=number の欄に入れられないため、位置の欄では呼び出し側（PositionInputRules.buildPositionInputView）が先に弾いて空にする（formatReadoutNumber の戻り値は変えない） | 消す:ソース | `js/edit/PositionInputRules.js` `buildPositionInputView` のJSDoc（有限でない値は `formatReadoutNumber` が — を返すが、先に弾いて空にする） |  |  |
| 26-016 | 6「大きさを座標と同じ固定の小数第1位にしているのは」 | 大きさを座標と同じ固定の小数第1位にしているのは、桁が変わって右側の項目が揺れないため。整数だけで表示したい場合は formatSizeReadout の1か所を変える | 移す:JSDoc | `js/core/StatusReadoutRules.js` `formatSizeReadout`（JSDoc に固定の小数第1位にする理由・整数表示にするときの変更箇所は無い） |  |  |
| 26-017 | 7「**テスト**」 | StatusReadoutRules のテストは test/core/StatusReadoutRules.test.js にある | 消す:ソース | `test/core/StatusReadoutRules.test.js` 先頭の責務定義 |  |  |
