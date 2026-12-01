# 行き先の表：`20_DisplayState.md`
* 元の資料：`./_doc/arch/20_DisplayState.md`
* 表が覆う行の範囲：1〜9行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`20-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 20-001 | 1「DisplayState.js」 | DisplayState.js は表示の状態（アウトライン表示・背景の白/黒・グリッドの表示・フロートウィンドウの表示）の保持・切り替え・変更通知のみを担う表示専用の状態で、ViewTransform と同じ位置づけ。floatWindows は左のツールバー・右のパネルの列・?dev の確認用ウィンドウの表示を指す | 消す:ソース | `js/core/DisplayState.js` 先頭の責務定義・`js/core/DisplayState.js` `DisplayStateSnapshot` のtypedef |  |  |
| 20-002 | 1「Phase 13-01から意味は」 | floatWindows の意味が Phase 13-01 から変わったという記録と、名前は旧来のままという旧称の記録 | 消す:経緯 |  |  |  |
| 20-003 | 1「Phase 07-03で新設」 | DisplayState.js を新設したPhase番号 | 消す:経緯 |  |  |  |
| 20-004 | 2「**公開**」 | 公開は getState()（呼ぶたびに新しいプレーンオブジェクト DisplayStateSnapshot＝outline・darkBackground・gridVisible・floatWindowsVisible を返す。書き換えても内部は変わらない）・isOutline()・isFloatWindowsVisible()・set…（Outline・DarkBackground・GridVisible・FloatWindowsVisible）・toggle…（Outline・Background・Grid・FloatWindows）・onChange。初期値はアウトライン OFF・背景は白・グリッド表示・ウィンドウ表示 | 消す:ソース | `js/core/DisplayState.js` `DisplayState` のJSDoc・フィールドの初期値（コード）・`js/core/DisplayState.js` `DisplayStateSnapshot` のtypedef |  |  |
| 20-005 | 2「`isOutline()`・`isFloatWindowsVisible()`（`InputTracker`へ注入する照会に使い」 | isOutline()・isFloatWindowsVisible() は InputTracker へ注入する照会に使い、main.js で否定を書かないために持つ | 移す:JSDoc | `js/core/DisplayState.js` `DisplayState.isOutline`（InputTracker へ注入する照会として持つ理由を足す） |  |  |
| 20-006 | 2「`PaletteLauncher`はPhase 13-01でなくした」 | PaletteLauncher を Phase 13-01 でなくしたという記録 | 消す:経緯 |  |  |  |
| 20-007 | 3「**契約**」 | set… は真偽値でない値なら console.warn して何もしない。値が変わらなければ通知せず、変われば1回通知する。toggle… は反転して1回通知する（中身は set… を !現在値 で呼ぶ）。onChange は関数以外を無視する | 消す:ソース | `js/core/DisplayState.js` `DisplayState.setOutline` ほか `set…`・`toggle…`・`onChange` のJSDoc |  |  |
| 20-008 | 4「**読むもの**」 | DisplayState は何も import しない。DOM・VectorModel・CanvasManager・図形を知らない | 消す:ソース | `js/core/DisplayState.js` 先頭の責務定義・import の無さ（コード） |  |  |
| 20-009 | 5「**使う側**」 | main.js だけが1つ生成して持ち、wiring/DisplayWiring へ渡す。通知 displayState.onChange → renderCurrentState（main.js）・syncViewToggleGroup・syncFloatWindowVisibility（この2つの登録は wiring/DisplayWiring）。InputTracker には isOutline() が注入される | 消す:ソース | `js/main.js` の `displayState`・`renderCurrentState` の登録（コード）・`js/wiring/DisplayWiring.js` の登録コード | PROJECT_ARCHITECTURE.md:786 |  |
| 20-010 | 5「Phase 11-02から、`resizeAndRenderViews`」 | Phase 11-02 から resizeAndRenderViews（main.js）と wiring/ItemListWiring も onChange を登録する | 消す:ソース | `js/main.js` `resizeAndRenderViews`（コード）・`js/wiring/ItemListWiring.js` の `displayState.onChange` の登録（コード） |  |  |
| 20-011 | 5「Phase 11-02から」 | resizeAndRenderViews と ItemListWiring の登録を足したPhase番号 | 消す:経緯 |  |  |  |
| 20-012 | 5「`floatWindowsVisible`が偽のとき」 | floatWindowsVisible が偽のとき、左のツールバー・右のパネルの列・?dev のウィンドウが隠れる（同じ body のクラス float-windows-hidden。DisplayState は一覧を知らない） | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring` の `syncFloatWindowVisibility` のJSDoc | PROJECT_ARCHITECTURE.md:786 |  |
| 20-013 | 5「ボタン（▢◐▦。」 | ボタン（▢◐▦）とキー（Z・X・C・Tab）は同じ toggle… を呼び、InputTracker には isOutline() が注入される | 消す:ソース | `js/core/KeyboardShortcuts.js` のJSDoc・`js/wiring/DisplayWiring.js`（コード）・`js/main.js` の `new InputTracker(…)`（コード） |  |  |
| 20-014 | 5「Phase 13-01で🧰をなくした」 | 🧰のボタンを Phase 13-01 でなくしたという記録 | 消す:経緯 |  |  |  |
| 20-015 | 5「（`setFloatWindowsVisible`は製品コードの呼び出し元が無い）」 | setFloatWindowsVisible は製品コードの呼び出し元が無い | 移す:JSDoc | `js/core/DisplayState.js` `DisplayState.setFloatWindowsVisible`（製品コードの呼び出し元が無いことを足す） |  |  |
| 20-016 | 6「**知らないこと／知られないこと**」 | VectorModel・InputTracker・CanvasManager・CanvasLibrary・SnapshotAdapter・HistoryManager・DocumentSerializer は表示の状態を知らない。作業データ・スナップショット・書き出し・保存先に含まれず、履歴の対象でもない | 消す:ソース | `js/core/DisplayState.js` `DisplayState` クラスのJSDoc・各ファイルの import の無さ（コード） |  |  |
| 20-017 | 7「**置き場所の理由**」 | 表示専用の状態で、ViewTransform と同じく core/ に置く | 消す:ソース | `js/core/DisplayState.js` 先頭の責務定義 |  |  |
| 20-018 | 7「キャンバスの切り替え（開く・新規作成」 | キャンバスの切り替え（開く・新規作成・開く（ファイル）・削除後・取り消し/やり直し・?dev の復元）では触れないため保たれ、ページを開き直すと初期値に戻る | 移す:JSDoc | `js/core/DisplayState.js` `DisplayState`（クラスのJSDocに、キャンバスの切り替えでは触れず保たれることを足す。「ページを開き直すと初期値に戻る」は既にある） |  |  |
| 20-019 | 8「**注意**」 | 項目を足すときは DisplayStateSnapshot と palette/ViewToggleGroup.js の typedef ViewToggleView（一部の写し）を揃える | 移す:JSDoc | `js/core/DisplayState.js` `DisplayStateSnapshot`（項目を足すときに `ViewToggleView` を揃えることを足す） |  |  |
| 20-020 | 9「**テスト**」 | DisplayState のテストは test/core/DisplayState.test.js にある | 消す:ソース | `test/core/DisplayState.test.js` 先頭の責務定義 |  |  |
