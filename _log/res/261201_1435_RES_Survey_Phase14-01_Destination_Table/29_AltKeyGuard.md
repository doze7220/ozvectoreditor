# 行き先の表：`29_AltKeyGuard.md`
* 元の資料：`./_doc/arch/29_AltKeyGuard.md`
* 表が覆う行の範囲：1〜7行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`29-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 29-001 | 1「**AltKeyGuard.js**」 | AltKeyGuard.js は Alt キーの単独押下・単独解放でブラウザのメニューへフォーカスが移る標準動作を、Alt キー自身の keydown・keyup の preventDefault() で抑止することのみを担う（クラス AltKeyGuard） | 消す:ソース | `js/core/AltKeyGuard.js` 先頭の責務定義・`AltKeyGuard` のJSDoc | PROJECT_ARCHITECTURE.md:41 |  |
| 29-002 | 1「（Phase 07-04で新設」 | AltKeyGuard.js を新設したPhase番号 | 消す:経緯 |  |  |  |
| 29-003 | 2「**公開**」 | 公開はコンストラクタのみ（引数なし・公開メソッドなし）。コンストラクタで document の keydown・keyup を購読し、解除しない（アプリの存続中は有効） | 消す:ソース | `js/core/AltKeyGuard.js` `AltKeyGuard`（クラスのJSDoc・constructor のJSDoc） |  |  |
| 29-004 | 2「`new AltKeyGuard()`を呼び」 | main.js が new KeyboardShortcuts(…) の後に new AltKeyGuard() を呼び、インスタンスを保持しない | 消す:ソース | `js/main.js` の `new AltKeyGuard()` の直前のコメント・コード |  |  |
| 29-005 | 3「**契約**」 | event.key === 'Alt' かつ event.ctrlKey が偽かつ document.activeElement が isTextInputElement でないときだけ preventDefault() する。対象外は AltGr（event.key が 'AltGraph'）・Ctrl と同時・テキスト入力扱いの欄にフォーカスがあるとき・Alt+ほかのキー。状態を持たない | 消す:ソース | `js/core/AltKeyGuard.js` `AltKeyGuard` のJSDoc（対象・対象外）・コード |  |  |
| 29-006 | 3「`InputTracker`の`hasCtrlModifier`と違い」 | Ctrl は event.ctrlKey だけを見て InputTracker の hasCtrlModifier と違い metaKey は見ないため、macOS の ⌘ と同時は対象外にならない | 移す:JSDoc | `js/core/AltKeyGuard.js` `AltKeyGuard`（クラスのJSDocに metaKey を見ないこと・⌘ と同時は対象外にならないことは無い） |  |  |
| 29-007 | 4「**import**」 | core/FocusKeyYieldRules の isTextInputElement のみを import し、InputTracker は AltKeyGuard を import しない。モジュールの最上位で DOM に触れず、document の参照はコンストラクタの中だけ | 消す:ソース | `js/core/AltKeyGuard.js` の import（コード）・`AltKeyGuard` constructor のJSDoc（最上位ではDOMに触れず、documentの参照はコンストラクタの中だけ） |  |  |
| 29-008 | 5「**置き場所の理由**」 | InputTracker へ入れない（Alt+ドラッグの Alt の読み取りとは別の関心事）、KeyboardShortcuts へも入れない（keyup を購読せず、「Alt 押下中は常に不一致」の規則も変えないため） | 消す:ソース | `js/core/AltKeyGuard.js` `AltKeyGuard` のJSDoc・`js/main.js` の `new AltKeyGuard()` の直前のコメント |  |  |
| 29-009 | 5「DOMの購読を含む小さな部品として`core/`に分けた」 | DOM の購読を含む小さな部品として core/ に分けた（CanvasCursorTracker と同じ理由） | 移す:JSDoc | `js/core/AltKeyGuard.js` `AltKeyGuard`（クラスのJSDocに core/ に置く理由は無い） | 24_CanvasCursorTracker.md:1 |  |
| 29-010 | 6「**知らないこと**」 | Alt+ドラッグ（InputTracker の event.altKey）・ショートカットの対応表・操作モード・VectorModel を知らない | 消す:ソース | `js/core/AltKeyGuard.js` 先頭の責務定義（状態を持たず、Alt+ドラッグ等の操作の実体は持たない）・import（コード） |  |  |
| 29-011 | 7「**テスト**：なし」 | AltKeyGuard にはテストが無い（document を購読するため Node.js では確かめられない）という確認の状況 | 消す:経緯 |  |  |  |
| 29-012 | 7「実ブラウザで`Alt`の単独押下で」 | 実ブラウザで Alt の単独押下でメニューへフォーカスが移らないこと・Alt+ほかのキー・AltGr を奪わないことを確かめるという確認の状況 | 消す:経緯 |  |  |  |
