# 行き先の表：`30_UnitSnapRules.md`
* 元の資料：`./_doc/arch/30_UnitSnapRules.md`
* 表が覆う行の範囲：1〜14行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`30-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 30-001 | 1「**UnitSnapRules.js**」 | UnitSnapRules.js はスナップ（座標・移動量を刻みの倍数へ丸めること。結合する吸い付き・吸い付くだけとは別）の規則を、状態を持たない関数として提供する | 消す:ソース | `js/core/UnitSnapRules.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:39 |  |
| 30-002 | 1「（Phase 07-05で新設。」 | UnitSnapRules.js を新設したPhase番号と、MoveDirectionRules と同じ形という比較 | 消す:経緯 |  |  |  |
| 30-003 | 2「**公開**」 | 公開は resolveUnitSnapStep(activeStep, suppressed) → number\|null、roundPointToUnit・roundDeltaToUnit・roundConstrainedDeltaToUnit・roundPointFromOriginToUnit・roundConstrainedPointFromOriginToUnit（いずれも新しいオブジェクト。引数を書き換えない）。有限の数値を前提とし NaN・Infinity は扱わない | 消す:ソース | `js/core/UnitSnapRules.js` `resolveUnitSnapStep`・`roundPointToUnit`・`roundDeltaToUnit`・`roundConstrainedDeltaToUnit`・`roundPointFromOriginToUnit`・`roundConstrainedPointFromOriginToUnit` のJSDoc |  |  |
| 30-004 | 3「**契約**」 | 契約の見出し（中身は4〜10行の各項目に分けて載せた） | 消す:ソース | `js/core/UnitSnapRules.js` 各関数のJSDoc |  |  |
| 30-005 | 4「**刻み（`step`）の約束**」 | 刻みが正の有限の数値なら丸め、それ以外（null＝スナップOFF・Ctrl を押している間・ほかの値）は丸めず、入力と同じ値（-0 の入力もそのまま）を新しいオブジェクトで返す | 消す:ソース | `js/core/UnitSnapRules.js` `isRoundingStep`・`roundPointToUnit` のJSDoc |  |  |
| 30-006 | 4「単位の値（1・10）はこのファイルに書かない」 | 単位の値（1・10）は UnitSnapRules に書かず、唯一の定義箇所は UnitSnapSettings.js の UNIT_SNAP_STEPS | 残す:2章 | `js/core/UnitSnapSettings.js` `UNIT_SNAP_STEPS`（スナップの単位の値の持ち主） | 31_UnitSnapSettings.md:4 |  |
| 30-007 | 5「**1つの値の丸め**」 | ちょうど中間の値は0から遠い側へ丸める（2.5→3、-2.5→-3。符号について対称で、同じ入力には常に同じ結果）。丸めた結果が0のときは 0（-0 を返さない） | 消す:ソース | `js/core/UnitSnapRules.js` `roundScalarToUnit` のJSDoc |  |  |
| 30-008 | 6「`resolveUnitSnapStep`：今効いている刻み」 | resolveUnitSnapStep は今効いている刻み（UnitSnapSettings.getActiveStep()）と「一時無効か」（呼び出し側が読んだ Ctrl の有無）を組み合わせる唯一の箇所。suppressed が真なら null、偽なら activeStep をそのまま返す | 残す:2章 | `js/core/UnitSnapRules.js` `resolveUnitSnapStep`（丸めに使う刻みを決める持ち主） |  |  |
| 30-009 | 7「`roundPointToUnit`・`roundDeltaToUnit`：軸ごとに」 | roundPointToUnit・roundDeltaToUnit は軸ごとに独立に丸める | 消す:ソース | `js/core/UnitSnapRules.js` `roundPointToUnit`・`roundDeltaToUnit` のJSDoc |  |  |
| 30-010 | 8「`roundConstrainedDeltaToUnit`：」 | roundConstrainedDeltaToUnit は constrainMoveDirection の結果を、限定した直線の上に保ったまま丸める（横は dx だけ・縦は dy だけ・斜めは s = round((\|dx\| + \|dy\|) / 2)。両方0なら { 0, 0 }）。\|dx\| === \|dy\| の入力なら roundDeltaToUnit でも同じ結果になる。別に持つ理由は、\|dx\| と \|dy\| が厳密には等しくない斜めの入力でも結果を必ず45°にするため（刻み1で { dx: 2.4, dy: 2.6 } → roundDeltaToUnit は { dx: 2, dy: 3 }、本関数は { dx: 3, dy: 3 }）。MoveDirectionRules を import しない | 消す:ソース | `js/core/UnitSnapRules.js` `roundConstrainedDeltaToUnit` のJSDoc | 28_MoveDirectionRules.md:6 |  |
| 30-011 | 9「`roundPointFromOriginToUnit`：基準点」 | roundPointFromOriginToUnit は基準点 origin から目標 target への移動量を丸めた位置 origin + 丸めた移動量を返す（頂点のハンドルのドラッグ。基準点が小数の座標でも小数の部分が保たれる）。丸めないときは { x: target.x, y: target.y } をそのまま返し、origin + (target − origin) は計算しない（浮動小数の誤差で今の値と変わらないため） | 消す:ソース | `js/core/UnitSnapRules.js` `roundPointFromOriginToUnit` のJSDoc |  |  |
| 30-012 | 10「`roundConstrainedPointFromOriginToUnit`：」 | roundConstrainedPointFromOriginToUnit は基準点 origin に、constrainMoveDirection で限定した移動量 delta を roundConstrainedDeltaToUnit で丸めた移動量を足した位置を返す（Shift で限定した向きを保つ）。基準点が刻みの倍数なら結果も倍数で、小数の座標でも小数の部分は保たれる。刻みが無効なら丸めず origin + delta（target ではなく限定した移動量を受け取るため、丸めないときも足し算を行う）。結果に -0 を含めない | 消す:ソース | `js/core/UnitSnapRules.js` `roundConstrainedPointFromOriginToUnit` のJSDoc・コード |  |  |
| 30-013 | 11「**読むもの・知らないこと**」 | 何も import しない。DOM・図形・VectorModel・表示倍率・修飾キー・スナップの設定・Shift キーを知らない | 消す:ソース | `js/core/UnitSnapRules.js` 先頭の責務定義（importなし・DOMなし。図形・VectorModel・表示倍率・修飾キーを知らない） |  |  |
| 30-014 | 12「**使う側**」 | 使う側は core/InputTracker（6つの関数すべてを、点を打つ・図形を動かす・頂点を動かす入力の丸めに使う。roundConstrainedPointFromOriginToUnit は直線・曲線のツールで線を引いている途中の Shift だけ）と wiring/DisplayWiring（resolveUnitSnapStep・roundPointToUnit をステータスバーの座標の表示に使う） | 消す:ソース | `js/core/InputTracker.js` の import（6つの関数。コード）・`InputTracker.#resolveDrawnLineEnd`・`#resolveMoveDelta` のJSDoc・`js/wiring/DisplayWiring.js` の import（コード）・`DisplayWiring.#syncCursorReadout` のJSDoc | 36_DisplayWiring.md:5・7 |  |
| 30-015 | 12「Phase 08-01で`main.js`から移った」 | ステータスバーの座標の表示が main.js から wiring/DisplayWiring へ移ったPhase番号 | 消す:経緯 |  |  |  |
| 30-016 | 12「`core/ScaleHandleRules`（」 | core/ScaleHandleRules は roundPointToUnit だけを使い、外枠のハンドルを引いたときの目標位置の丸めに使う（丸め方は写さない） | 消す:ソース | `js/core/ScaleHandleRules.js` 先頭の責務定義（丸めは UnitSnapRules を呼ぶだけ）・`computeBoundsScale` のJSDoc（手順5。目標の位置 `roundPointToUnit(pointer, step)`） | 42_ScaleHandleRules.md:6 |  |
| 30-017 | 12「Phase 10-01。規則の関数どうしの」 | ScaleHandleRules が roundPointToUnit を使い始めたPhase番号 | 消す:経緯 |  |  |  |
| 30-018 | 12「規則の関数どうしのimportで」 | 規則の関数どうしの import で、UnitSnapRules は何も import しないため循環しない | 消す:ソース | `js/core/UnitSnapRules.js` 先頭の責務定義（importなし）・`js/core/ScaleHandleRules.js` の import（`roundPointToUnit`。コード） |  |  |
| 30-019 | 12「`SelectionRules`と同じく両方が使う位置づけ」 | UnitSnapRules は SelectionRules と同じく、InputTracker と DisplayWiring の両方が使う位置づけ | 消す:ソース | `js/core/InputTracker.js`・`js/wiring/DisplayWiring.js` の import（コード） | 27_SelectionRules.md:8 |  |
| 30-020 | 12「座標の表示は点を打つ位置と同じ規則の関数を通る」 | 座標の表示は点を打つ位置と同じ規則の関数を通る（丸めるか＝getActiveStep と resolveUnitSnapStep、丸め＝roundPointToUnit） | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring.#syncCursorReadout` のJSDoc |  |  |
| 30-021 | 13「**注意**」 | 丸める箇所の一覧・Ctrl を見る時点・吸い付き（結合する・だけ）との優先は別の節にある。規則を変えると点を打つ位置・移動量・座標の表示が同時に変わる | 移す:先頭 | `js/core/UnitSnapRules.js`（先頭の責務定義に、規則を変えると点を打つ位置・移動量・座標の表示が同時に変わることは無い） |  |  |
| 30-022 | 14「**テスト**」 | UnitSnapRules のテストは test/core/UnitSnapRules.test.js にある | 消す:ソース | `test/core/UnitSnapRules.test.js` 先頭の責務定義 |  |  |
