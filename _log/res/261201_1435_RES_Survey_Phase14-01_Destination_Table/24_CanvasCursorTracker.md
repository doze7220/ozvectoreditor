# 行き先の表：`24_CanvasCursorTracker.md`
* 元の資料：`./_doc/arch/24_CanvasCursorTracker.md`
* 表が覆う行の範囲：1〜9行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`24-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 24-001 | 1「**CanvasCursorTracker.js**」 | CanvasCursorTracker.js はキャンバス上の最後のカーソル位置（スクリーン座標。キャンバスの外なら「なし」）と、その mousemove で Ctrl が押されていたかの保持と変更通知のみを担う | 消す:ソース | `js/core/CanvasCursorTracker.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:57 |  |
| 24-002 | 1「（Phase 07-03で新設」 | CanvasCursorTracker.js を新設したPhase番号 | 消す:経緯 |  |  |  |
| 24-003 | 1「キャンバスの`mousemove`・`mouseleave`の購読を含むため」 | キャンバスの mousemove・mouseleave の購読を含むため、InputTracker へは入れず分けた（置き場所の理由） | 移す:JSDoc | `js/core/CanvasCursorTracker.js` `CanvasCursorTracker`（クラスのJSDocに InputTracker へ入れない理由は無い） |  |  |
| 24-004 | 1「`Ctrl`の保持はPhase 07-05で足した」 | Ctrl の保持を足したPhase番号 | 消す:経緯 |  |  |  |
| 24-005 | 2「**公開メソッド**」 | 公開メソッドは constructor(canvas, { getScreenPoint, screenToWorld, readCtrlModifier })・getScreenPosition()（コピーまたは null）・getWorldPosition()（呼んだ時点の screenToWorld の結果または null）・isCtrlPressed()・onChange(callback)（関数以外は無視） | 消す:ソース | `js/core/CanvasCursorTracker.js` `CanvasCursorTracker`（constructor・`getScreenPosition`・`getWorldPosition`・`isCtrlPressed`・`onChange` のJSDoc） |  |  |
| 24-006 | 2「位置が「なし」なら偽。Phase 07-05」 | isCtrlPressed を足したPhase番号 | 消す:経緯 |  |  |  |
| 24-007 | 2「定規の印に使う」 | getScreenPosition は定規の印に使い、getWorldPosition はステータスバーの座標に使う | 消す:ソース | `js/main.js` `renderRulers`（`getScreenPosition` を渡す。コード）・`js/wiring/DisplayWiring.js` `DisplayWiring.#syncCursorReadout`（`getWorldPosition` を使う。JSDoc） |  |  |
| 24-008 | 3「**注入**」 | getScreenPoint・screenToWorld が関数でなければ Error を投げる | 消す:ソース | `js/core/CanvasCursorTracker.js` `CanvasCursorTracker` constructor のJSDoc（`@throws`） |  |  |
| 24-009 | 3「`main.js`が`(event) => inputTracker.getScreenCoordinate(event)`」 | main.js が getScreenPoint・screenToWorld を注入する（スクリーン座標の求め方・変換を二重に書かない） | 消す:ソース | `js/core/CanvasCursorTracker.js` `CanvasCursorTracker` のJSDoc（注入された関数に任せ、二重に実装しない）・`js/main.js` の `new CanvasCursorTracker`（コード） |  |  |
| 24-010 | 3「**省略可の`readCtrlModifier`**」 | readCtrlModifier は省略可で、省略時（undefined）は常に偽。指定されていて関数でなければ既存の2つと同じく Error | 消す:ソース | `js/core/CanvasCursorTracker.js` `CanvasCursorTracker` constructor のJSDoc（`deps.readCtrlModifier`・`@throws`）・コード |  |  |
| 24-011 | 3「=> boolean`。Phase 07-05」 | readCtrlModifier を足したPhase番号 | 消す:経緯 |  |  |  |
| 24-012 | 3「実体は`main.js`が注入する`InputTracker.js`の`hasCtrlModifier`」 | マウスのイベントの Ctrl（⌘を含む）の読み取りは InputTracker.js の hasCtrlModifier に寄せ二重に書かない。実体は main.js が注入する | 消す:重なる | A3-2556 |  |  |
| 24-027 | 3「実体は`main.js`が注入する`InputTracker.js`の`hasCtrlModifier`」 | キーボードの Ctrl は KeyboardShortcuts が別に読む | 移す:JSDoc | `js/core/InputTracker.js` `hasCtrlModifier`（JSDoc にキーボードの Ctrl は別という点が無い） |  |  |
| 24-013 | 4「**契約**」 | mousemove で位置と Ctrl の状態を記録し、位置も Ctrl も前と同じなら通知しない（どちらかが違えば両方を記録して通知）。mouseleave で位置を「なし」・Ctrl を偽に戻し、前が「なし」でなければ通知する。ページを開いた直後は「なし」・Ctrl は偽 | 消す:ソース | `js/core/CanvasCursorTracker.js` `CanvasCursorTracker`（クラスのJSDoc・`_handleMouseMove`・`_handleMouseLeave` のJSDoc）・コード |  |  |
| 24-014 | 5「**動き（実コードで確認済み）**」 | 動きの説明の見出しにある「実コードで確認済み」という確認の状況 | 消す:経緯 |  |  |  |
| 24-015 | 5「ドラッグ中・パン中もキャンバス要素の」 | ドラッグ中・パン中もキャンバス要素の mousemove は発火するためカーソルがキャンバスの上にある間は追跡が続く。パン中は DragTracker の window の capture の mousemove が先、続いてキャンバスの mousemove が来るため、1回の移動の後の表示は正しい値になる | 消す:ソース | `js/core/CanvasCursorTracker.js` `CanvasCursorTracker` のJSDoc（ドラッグ中・パン中） |  |  |
| 24-016 | 5「ドラッグのままツールバー・定規・」 | ドラッグのままツールバー・定規・ステータスバー・左のツールバー・右のパネルの列・?dev のウィンドウの上へ出るとキャンバスの mouseleave で「なし」になり、ドラッグ自体は DragTracker が続ける。左のツールバー・右のパネルの列・?dev のウィンドウはキャンバスの祖先ではない兄弟要素のため、キャンバスから移ると mouseleave で「なし」になる | 消す:ソース | `js/core/CanvasCursorTracker.js` `CanvasCursorTracker` のJSDoc（ドラッグ中・フロートウィンドウの上。ウィンドウの呼び名は JSDoc では旧称のまま） |  |  |
| 24-017 | 5「読み込み中は覆い要素がキャンバスの上にあり」 | 読み込み中は覆い要素がキャンバスの上にあり mousemove が来ないため「なし」のまま | 消す:ソース | `js/core/CanvasCursorTracker.js` `CanvasCursorTracker` のJSDoc（読み込み中） |  |  |
| 24-018 | 5「**`Ctrl`は`mousemove`のイベントでだけ読む**」 | Ctrl は mousemove のイベントでだけ読む（キーの購読は足さない）ため、マウスを動かさずに Ctrl を押した・離しただけでは通知されず、座標の表示は次の mousemove で切り替わる | 移す:JSDoc | `js/core/CanvasCursorTracker.js` `CanvasCursorTracker`（クラスのJSDocに、キーを購読しないことと、マウスを動かさない Ctrl の変化が通知されないことは無い） |  |  |
| 24-019 | 6「**使う側**」 | main.js が renderRulers を cursorTracker.onChange へ登録し、wiring/DisplayWiring が syncCursorReadout を cursorTracker.onChange へ登録する（座標の表示は viewTransform.onChange・unitSnapSettings.onChange でも求め直す） | 消す:ソース | `js/main.js` の `cursorTracker.onChange(renderRulers)`（コード）・`js/wiring/DisplayWiring.js` `DisplayWiring.#syncCursorReadout` のJSDoc（`cursorTracker.onChange`・`viewTransform.onChange`・`unitSnapSettings.onChange` に登録） |  |  |
| 24-020 | 6「`syncCursorReadout`は`getWorldPosition()`と」 | syncCursorReadout は getWorldPosition() と isCtrlPressed() から、スナップがONで Ctrl が押されていなければ丸めた座標を表示する | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring.#syncCursorReadout` のJSDoc |  |  |
| 24-021 | 6「通知はキャンバス全体を再描画せず」 | 通知はキャンバス全体を再描画せず、更新するのは定規とステータスバーの座標の文字だけ | 消す:ソース | `js/main.js` `renderRulers` のJSDoc（キャンバスは再描画しない）・`js/wiring/DisplayWiring.js` `DisplayWiring.#syncCursorReadout` |  |  |
| 24-022 | 6「`Ctrl`の状態だけが変わった通知でも」 | Ctrl の状態だけが変わった通知でも renderRulers は呼ばれるが、定規は位置から毎回描くため結果は同じ | 移す:JSDoc | `js/main.js` `renderRulers`（JSDoc に Ctrl だけの変化でも呼ばれることは無い） |  |  |
| 24-023 | 7「**知らないこと**」 | VectorModel・ViewTransform・図形・InputTracker・スナップの設定・丸めの規則を import せず（必要な関数は注入）、Ctrl が何の意味を持つかを知らず、押されていたかの真偽値を保持して返すだけ | 消す:ソース | `js/core/CanvasCursorTracker.js` 先頭の責務定義（保持と変更通知のみ・VectorModel・ViewTransform・図形に依存しない）・import の無さ（コード） |  |  |
| 24-024 | 8「ホバーの強調がキャンバスの外で残る件」 | カーソルがキャンバスの外へ出ても InputTracker のホバーは解除されない（ホバーの強調がキャンバスの外で残る） | 移す:JSDoc | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc・コンストラクタに、キャンバスの mouseleave でホバーを解除しないことは無い） |  |  |
| 24-025 | 8「）は変えていない」 | ホバーの強調の件を変えていないという過去との比較 | 消す:経緯 |  |  |  |
| 24-026 | 9「**テスト**」 | CanvasCursorTracker はテスト対象外（canvas を購読するためテストプレイで確かめる）という確認の状況 | 消す:経緯 |  |  |  |
