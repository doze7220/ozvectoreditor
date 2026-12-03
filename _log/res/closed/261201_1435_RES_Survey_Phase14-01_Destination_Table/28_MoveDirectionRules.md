# 行き先の表：`28_MoveDirectionRules.md`
* 元の資料：`./_doc/arch/28_MoveDirectionRules.md`
* 表が覆う行の範囲：1〜7行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`28-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 28-001 | 1「**MoveDirectionRules.js**」 | MoveDirectionRules.js は移動量を、原点を通る横・縦・斜め45°（右下がり・右上がり）の4本の直線のうち最も近いものへ限定する規則を、状態を持たない関数として提供する | 消す:ソース | `js/core/MoveDirectionRules.js` 先頭の責務定義・`constrainMoveDirection` のJSDoc | PROJECT_ARCHITECTURE.md:38 |  |
| 28-002 | 1「（Phase 07-04で新設）」 | MoveDirectionRules.js を新設したPhase番号 | 消す:経緯 |  |  |  |
| 28-003 | 2「**公開**」 | 公開は constrainMoveDirection(dx, dy) → { dx, dy }（新しいオブジェクト）。有限の数値を前提とし、NaN・Infinity は扱わない | 消す:ソース | `js/core/MoveDirectionRules.js` `constrainMoveDirection` のJSDoc |  |  |
| 28-004 | 3「**契約**」 | 移動量0はそのまま。横（\|dy\| <= \|dx\| * T、T = Math.SQRT2 - 1）は { dx, dy: 0 }、縦は { dx: 0, dy }、それ以外は斜めで s = (\|dx\| + \|dy\|) / 2 として { sign(dx) * s, sign(dy) * s }。三角関数を使わず場合分けするため浮動小数の誤差で直線から外れない。22.5°ちょうどの境界は <= により横・縦の側に決まり、同じ入力に常に同じ結果を返す。引数を書き換えない | 消す:ソース | `js/core/MoveDirectionRules.js` `constrainMoveDirection`・`TAN_HALF_DIAGONAL` のJSDoc |  |  |
| 28-005 | 4「**読むもの・知らないこと**」 | 何も import しない。DOM・Shift キー・移動の対象・図形を知らない | 消す:ソース | `js/core/MoveDirectionRules.js` 先頭の責務定義（importなし・DOMなし） |  |  |
| 28-006 | 5「**使う側**」 | 使う側は core/InputTracker の非公開の #resolveMoveDelta（event.shiftKey のとき、押した位置からの移動量へ適用する。Shift を見るのは追従のたびのイベント）と、直線・曲線のツールで線を引いている途中の付いてくる線の先（handleMouseMove の DRAWING。最後の点からカーソルまでの移動量へ Shift のときに適用し、続けて UnitSnapRules.roundConstrainedPointFromOriginToUnit で丸める） | 消す:ソース | `js/core/InputTracker.js` `InputTracker.#resolveMoveDelta`・`InputTracker.#resolveDrawnLineEnd` のJSDoc |  |  |
| 28-007 | 5「関数は変えていない」 | 線を引く途中で使うようにしたとき MoveDirectionRules の関数は変えていないという過去との比較 | 消す:経緯 |  |  |  |
| 28-008 | 5「は`InputTracker`だけが使う」 | MoveDirectionRules を使うのは InputTracker だけ（PointHitRules と同じ位置づけ） | 消す:ソース | `js/core/InputTracker.js` の import（`constrainMoveDirection`。コード。ほかのファイルは import しない） |  |  |
| 28-009 | 6「**注意**」 | 押した位置からの移動量を加工する箇所は #resolveMoveDelta の1か所だけ。順序は 移動量 → 本規則（Shift の限定）→ 丸め。Ctrl の間は丸めず、本規則の限定だけが効く | 消す:ソース | `js/core/InputTracker.js` `InputTracker.#resolveMoveDelta` のJSDoc（唯一の箇所・順序・Ctrl の間は丸めない） |  |  |
| 28-010 | 6「Phase 07-05でスナップの丸め」 | スナップの丸め（UnitSnapRules）を #resolveMoveDelta へ足したPhase番号 | 消す:経緯 |  |  |  |
| 28-011 | 6「`Shift`時は`UnitSnapRules」 | Shift 時は UnitSnapRules.roundConstrainedDeltaToUnit が本規則の結果を限定した直線の上に保ったまま丸める（横・縦は一方の軸だけ、斜めは両軸を同じ量 s に丸めるため45°が崩れない）。本規則の結果は \|dx\| === \|dy\| が厳密に成り立つため軸ごとに独立に丸める roundDeltaToUnit でも同じ結果になる。別の関数にしているのは、\|dx\| と \|dy\| が厳密には等しくない斜めの入力でも結果を必ず45°にするため | 消す:ソース | `js/core/UnitSnapRules.js` `roundConstrainedDeltaToUnit` のJSDoc | 30_UnitSnapRules.md:8 |  |
| 28-012 | 6「本規則は丸めを知らず」 | 本規則は丸めを知らず、UnitSnapRules も本規則を import しない（入力の形 { dx, dy } だけを前提にする） | 消す:ソース | `js/core/MoveDirectionRules.js` 先頭の責務定義（importなし）・`js/core/UnitSnapRules.js` `roundConstrainedDeltaToUnit` のJSDoc（`MoveDirectionRules`をimportしない） | 30_UnitSnapRules.md:8 |  |
| 28-013 | 7「**テスト**」 | MoveDirectionRules のテストは test/core/MoveDirectionRules.test.js にある | 消す:ソース | `test/core/MoveDirectionRules.test.js` 先頭の責務定義 |  |  |
