# 行き先の表：`33_FocusKeyYieldRules.md`
* 元の資料：`./_doc/arch/33_FocusKeyYieldRules.md`
* 表が覆う行の範囲：1〜9行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`33-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 33-001 | 1「**FocusKeyYieldRules.js**」 | FocusKeyYieldRules.js はフォーカスしている要素が、キー（Space・ショートカット）をその部品に譲るべきかの判定を、状態を持たない関数として提供する | 消す:ソース | `js/core/FocusKeyYieldRules.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:33 |  |
| 33-002 | 1「（Phase 08-01で`InputTracker.js`」 | FocusKeyYieldRules.js を InputTracker.js から切り出して新設したPhase番号と、判定の条件・中身は移動前と同じという過去との比較 | 消す:経緯 |  |  |  |
| 33-003 | 2「**公開**」 | 公開は isTextInputElement(element)（input は type が text・search・email・url・tel・password・number・日付時刻系のとき、textarea・contenteditable は真、select 等は偽）・isSpaceOperatedInputElement(element)（type が checkbox・color の input。部品の id に結びつけず type 全般に当てる）・isSpaceYieldedElement(element)（isSpaceOperatedInputElement ＋ isToggleButtonElement）。非公開は TEXT_INPUT_TYPES・SPACE_OPERATED_INPUT_TYPES・isToggleButtonElement（aria-pressed 属性を持つ button） | 消す:ソース | `js/core/FocusKeyYieldRules.js` `isTextInputElement`・`isSpaceOperatedInputElement`・`isSpaceYieldedElement`・`TEXT_INPUT_TYPES`・`SPACE_OPERATED_INPUT_TYPES`・`isToggleButtonElement` のJSDoc |  |  |
| 33-004 | 2「**`isSpaceYieldedElement`は移動に伴い」 | isSpaceYieldedElement が移動に伴い非公開から export に変わった（InputTracker が呼ぶため。関数の中身・判定の条件は変えていない）という過去との比較 | 消す:経緯 |  |  |  |
| 33-005 | 3「**`checkbox`の実在（Phase 09-02a）**」 | checkbox の実在についての説明の見出しにあるPhase番号 | 消す:経緯 |  |  |  |
| 33-006 | 3「`SPACE_OPERATED_INPUT_TYPES`の`checkbox`に当たる要素は」 | SPACE_OPERATED_INPUT_TYPES の checkbox に当たる要素は、オプションバーの「角」のまとまりのチェックボックス #option-corner-toggle（type="checkbox"）。color の欄とこのチェックボックスだけ | 消す:ソース | `js/core/FocusKeyYieldRules.js` `SPACE_OPERATED_INPUT_TYPES` のJSDoc（現在、これらの type の input 要素は色の欄と角のまとまりのチェックボックスだけ） |  |  |
| 33-007 | 3「が最初の実例（それまでは`color`の欄だけだった）」 | checkbox が最初の実例で、それまでは color の欄だけだったという過去との比較 | 消す:経緯 |  |  |  |
| 33-008 | 3「判定・コードは変えず」 | 判定・コードは変えず、SPACE_OPERATED_INPUT_TYPES の JSDoc の1文だけを実態に合わせたという経緯 | 消す:経緯 |  |  |  |
| 33-009 | 3「フォーカスがある間は`Space`をパンに使わず」 | フォーカスがある間は Space をパンに使わず部品に譲り、Ctrl なしのショートカットが止まるため、palette/OptionBarCornerGroup が change の後に blur() する | 消す:ソース | `js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup` のJSDoc（`change` のあとの処理：`blur()` する理由） |  |  |
| 33-010 | 4「**読むもの**」 | 引数の要素のみを読む（通常は document.activeElement）。何も import せず、HTMLInputElement 等は関数の中でだけ参照し、モジュールの最上位で DOM に触れない | 消す:ソース | `js/core/FocusKeyYieldRules.js` 先頭の責務定義（判定対象の要素は引数で受け、DOMの型は関数の中でだけ参照する）・各関数の `@param`・import の無さ（コード） |  |  |
| 33-011 | 5「**使う側**」 | 使う側は core/InputTracker（isTextInputElement・isSpaceYieldedElement。スペースパンの入力欄の規則）・core/KeyboardShortcuts（isTextInputElement・isSpaceOperatedInputElement。判定順序の手順2・4）・core/AltKeyGuard（isTextInputElement） | 消す:ソース | `js/core/InputTracker.js`・`js/core/KeyboardShortcuts.js`・`js/core/AltKeyGuard.js` の import（コード）・`js/core/KeyboardShortcuts.js` の受理判定の手順2・4のJSDoc |  |  |
| 33-012 | 5「`KeyboardShortcuts`の手順4は」 | KeyboardShortcuts の手順4は isSpaceYieldedElement ではなく isSpaceOperatedInputElement を使う（ON/OFF のボタンではショートカットを働かせるため） | 消す:ソース | `js/core/FocusKeyYieldRules.js` `isSpaceYieldedElement` のJSDoc・`js/core/KeyboardShortcuts.js` の受理判定の手順4のJSDoc |  |  |
| 33-013 | 6「**知らないこと**」 | どのキー・どの操作が譲られるか（呼び出し側の規則）・DOM の id・クラス名・InputTracker・KeyboardShortcuts のインスタンスを知らない | 消す:ソース | `js/core/FocusKeyYieldRules.js` 先頭の責務定義・`isToggleButtonElement` のJSDoc（DOMのid・クラス名は見ない） |  |  |
| 33-014 | 6「2026-11-13 発注者の決定」 | 入力欄の規則の内容を決めた日付と、それが発注者の決定であるという経緯 | 消す:経緯 |  |  |  |
| 33-015 | 7「**一覧の名前の欄（Phase 11-02）**」 | 一覧の名前の欄についての説明の見出しにあるPhase番号 | 消す:経緯 |  |  |  |
| 33-016 | 7「図形の一覧の名前の欄」 | 図形の一覧の名前の欄（type="text" の input）は isTextInputElement が真になるため、編集中は KeyboardShortcuts のすべてのショートカット・スペースパンが働かない | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel.startNameEdit`（`input.type = 'text'`。コード）・`js/core/FocusKeyYieldRules.js` `isTextInputElement` のJSDoc・`js/core/KeyboardShortcuts.js` の受理判定の手順2のJSDoc |  |  |
| 33-017 | 7「（本ファイル・`KeyboardShortcuts`は変えていない）」 | 本ファイル・KeyboardShortcuts は変えていないという過去との比較 | 消す:経緯 |  |  |  |
| 33-018 | 7「欄の`Enter`・`Esc`は`ItemListPanel`が」 | 欄の Enter・Esc は ItemListPanel が stopPropagation() して終える。欄を消すとフォーカスが body へ移り、同じ keydown が document の KeyboardShortcuts へ届いた時点ではテキスト入力中でなくなるため | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel.startNameEdit`（keydown のハンドラのコメント） |  |  |
| 33-019 | 7「`Esc`が選択の解除（今の働き）を起こしてしまうため」 | 伝播を止めないと、Esc が選択の解除を起こしてしまう | 移す:JSDoc | `js/palette/ItemListPanel.js` `ItemListPanel.startNameEdit`（コメントに Esc が選択の解除を起こすことは無い） |  |  |
| 33-020 | 8「**置き場所の理由**」 | InputTracker・KeyboardShortcuts・AltKeyGuard が共有する判定を、InputTracker.js を import しなくても使えるよう、DOM の型を関数の中でだけ参照する状態のない関数として core/ の別ファイルに置く | 移す:先頭 | `js/core/FocusKeyYieldRules.js`（先頭の責務定義に3ファイルが共有する判定であることと置き場所の理由は無い） | 32_InputModes.md:6 |  |
| 33-021 | 8「`InputTracker.js`が持っていたため」 | 共有する判定を InputTracker.js が持っていたため、AltKeyGuard が判定の関数だけのために、KeyboardShortcuts が値と判定の関数の両方のために InputTracker.js を import していたという過去の形 | 消す:経緯 |  |  |  |
| 33-022 | 8「値の分は`core/InputModes`」 | 値の分（OperationMode）は core/InputModes が持ち、SHAPE_TYPES は正本の ShapeFactory.js から直接 import する | 消す:ソース | `js/core/InputModes.js` 先頭の責務定義・`js/core/ToolRules.js` の import（`SHAPE_TYPES`。コード） | 32_InputModes.md:6 |  |
| 33-023 | 8「依存を整理するため、」 | 依存を整理するため判定を core/ に切り出したという経緯 | 消す:経緯 |  |  |  |
| 33-024 | 8「`InputTracker`の再分離ではない」 | InputTracker の再分離ではないという過去との比較 | 消す:経緯 |  |  |  |
| 33-025 | 9「**テスト**：なし」 | FocusKeyYieldRules にはテストが無い（HTMLInputElement 等に依存し node --test で確かめられない。import はできるが関数を呼ぶと Node.js に無い型を参照する）という確認の状況 | 消す:経緯 |  |  |  |
| 33-026 | 9「テストのためにソースを書き換えない」 | テストのためにソースを書き換えない | 消す:重なる | 16-695 | 16_test.md:72・230・233 |  |
| 33-027 | 9「実ブラウザで入力欄・色の欄・」 | 実ブラウザで入力欄・色の欄・ON/OFF のボタンにフォーカスがあるときの Space・ショートカット・Alt の扱いを確かめるという確認の状況 | 消す:経緯 |  |  |  |
