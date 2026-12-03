# 行き先の表：`60_GroupCommandRules.md`
* 元の資料：`./_doc/arch/60_GroupCommandRules.md`
* 表が覆う行の範囲：1〜14行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`60-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 60-001 | 1「GroupCommandRules.js」 | GroupCommandRules.js は、フォルダを作る・解除する操作を受け付ける操作モードと、フォルダを作るボタンの動作・複合パスのボタンの状態と受け付けを、状態を持たない関数として提供する | 消す:ソース | `js/core/GroupCommandRules.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:77 |  |
| 60-002 | 1「Phase 12-04から、複合パスのボタンの状態と受け付けも」 | 複合パスのボタンの状態と受け付けをこのファイルに足したPhase番号 | 消す:経緯 |  |  |  |
| 60-003 | 1「Phase 11-04aで新設」 | GroupCommandRules.js を新設したPhase番号 | 消す:経緯 |  |  |  |
| 60-004 | 2「**公開**」 | 公開は FOLDER_BUTTON_ACTION（{ NONE: 'none', GROUP: 'group', ADD_AND_SELECT: 'addAndSelect', ADD: 'add' }。凍結）・canEditGroups(mode)・resolveFolderButtonAction({ mode, hasUnits, isDragging, isRowDragging, isLocked })・resolveCompoundButtonState({ unitIds, selectedGroupIds, isEditable, isCompound })・canToggleCompound({ state, isDragging, isRowDragging, isLocked }) | 消す:ソース | `js/core/GroupCommandRules.js` `FOLDER_BUTTON_ACTION` の値と凍結（コード）・export の並び・引数の並び（コード） |  |  |
| 60-005 | 2「（後ろ2つはPhase 12-04）」 | resolveCompoundButtonState・canToggleCompound を足したPhase番号 | 消す:経緯 |  |  |  |
| 60-006 | 3「**`canEditGroups(mode)`**」 | まとめる・解除する操作（Ctrl+G・Ctrl+Shift+G）を受け付ける操作モードか。選択モード（OperationMode.SELECT）だけ真で、頂点の選択モードでは受け付けない | 消す:ソース | `js/core/GroupCommandRules.js` `canEditGroups` のJSDoc |  |  |
| 60-007 | 3「`GroupEditor.groupSelection`・`ungroupSelection`が」 | GroupEditor.groupSelection・ungroupSelection が getMode() の結果を渡して使う（GroupEditor は操作モードを解釈しない）。削除（removeSelection）と空のフォルダの追加（addEmptyGroup）はこの規則を通らず、受理の判定は InputTracker.deleteSelection()・resolveFolderButtonAction が行う | 消す:ソース | `js/edit/GroupEditor.js` クラスのJSDoc（「操作モードは解釈せず`canEditGroups(getMode())`へ渡す」・「`removeSelection`・`addEmptyGroup`は操作モード・ドラッグ中を見ない」） |  |  |
| 60-008 | 4「**`resolveFolderButtonAction`**」 | フォルダを作るボタンを押したときの動作。ロック中・キャンバスのドラッグ中・行のドラッグ中なら none、選択モードでまとまりがあれば group、選択モード・頂点の選択モードなら addAndSelect、それ以外は add（空のフォルダを足すだけ。選択・ツール・引いている途中の線に触れない） | 消す:ソース | `js/core/GroupCommandRules.js` `resolveFolderButtonAction`・`FOLDER_BUTTON_ACTION` のJSDoc |  |  |
| 60-009 | 4「結果に従って`ItemListWiring.#handleAddGroup`が」 | 結果に従って ItemListWiring.#handleAddGroup が groupEditor を呼ぶ | 消す:ソース | `js/wiring/ItemListWiring.js` `#handleAddGroup`（コード） | 53_ItemListWiring.md:8 |  |
| 60-010 | 5「**複合パスのボタン（Phase 12-04。」 | 複合パスのボタンの節に付いたPhase番号と資料内の節の参照 | 消す:経緯 |  |  |  |
| 60-011 | 5「複合パスのボタン（Phase 12-04。」 | 複合パスのボタン（resolveCompoundButtonState・canToggleCompound）の見出し | 消す:ソース | `js/core/GroupCommandRules.js` `resolveCompoundButtonState`・`canToggleCompound` のJSDoc | 53_ItemListWiring.md:7 |  |
| 60-012 | 6「resolveCompoundButtonState({ unitIds」 | unitIds（選んでいるまとまり）がちょうど1つで、それが selectedGroupIds に入っている（フォルダの行を1つだけ選んでいる）ときだけ groupId がそのid、ほかは null。pressed＝groupId があり isCompound(groupId)、enabled＝groupId があり isEditable(groupId)（隠れている・ロックされている＝上から受け継いだものを含め変えられないなら偽）。判定に要る照会は関数で受ける | 消す:ソース | `js/core/GroupCommandRules.js` `resolveCompoundButtonState` のJSDoc |  |  |
| 60-013 | 6「importは`InputModes`のままで増やさない」 | import は InputModes のままで増やさないという過去との比較 | 消す:経緯 |  |  |  |
| 60-014 | 7「`canToggleCompound({ state, isDragging, isRowDragging, isLocked })`」 | state.enabled で、ロック中・キャンバスのドラッグ中・行のドラッグ中でないとき真（「フォルダを作る」ボタンの none の条件と揃える） | 消す:ソース | `js/core/GroupCommandRules.js` `canToggleCompound` のJSDoc |  |  |
| 60-015 | 8「**操作モードを見ない理由」 | 操作モードを見ない理由（フォルダを選べるのは選択・頂点の選択だけで、ほかのモードでは選択が空になり groupId が null になる）と、見た目にドラッグ中・ロック中を含めない理由（同期の契機が model.onChange だけでドラッグの終わりに描き直されない。ドラッグ中・ロック中は押しても何もしない）、選んでいるフォルダが複合パスなら押せないとき（ロック等）も押された見た目を出す | 消す:ソース | `js/core/GroupCommandRules.js` `resolveCompoundButtonState` のJSDoc |  |  |
| 60-016 | 8「（計画で決めたこと）」 | 操作モードを見ない理由が計画で決めたことだという記録 | 消す:経緯 |  |  |  |
| 60-017 | 9「**使う側**：」 | 使う側は wiring/ItemListWiring（#resolveCompoundButtonState・#handleCompoundToggle） | 消す:ソース | `js/wiring/ItemListWiring.js` `#resolveCompoundButtonState`・`#handleCompoundToggle` の呼び出し（コード） | 53_ItemListWiring.md:7 |  |
| 60-018 | 9「11件。」 | テストの件数の記録（11件） | 消す:経緯 |  |  |  |
| 60-019 | 9「**テスト**：」 | test/core/GroupCommandRules.compound.test.js が確かめている内容（resolveCompoundButtonState・canToggleCompound） | 消す:ソース | `test/core/GroupCommandRules.compound.test.js` 先頭の責務定義・describe の名前 | 16_test.md:337・341 |  |
| 60-020 | 10「**読むもの**」 | 読むものは渡された mode と真偽値だけで、import は core/InputModes（OperationMode）のみ | 消す:ソース | `js/core/GroupCommandRules.js` 先頭の責務定義・import の並び（コード） |  |  |
| 60-021 | 11「**知らないこと**」 | DOM・VectorModel・GroupEditor・図形・フォルダ・選択の中身を知らず（hasUnits は呼び出し側が求める）、状態を持たない | 消す:ソース | `js/core/GroupCommandRules.js` 先頭の責務定義・`resolveFolderButtonAction` の @param `hasUnits` |  |  |
| 60-022 | 12「**使う側**」 | 使う側は edit/GroupEditor（canEditGroups）・wiring/ItemListWiring（resolveFolderButtonAction・FOLDER_BUTTON_ACTION） | 消す:ソース | `js/edit/GroupEditor.js`・`js/wiring/ItemListWiring.js` の import・呼び出し（コード） |  |  |
| 60-023 | 13「**置き場所の理由**」 | 操作モードの解釈を edit/（解釈しない）にも wiring/（判定を持たない）にも置けないため、node --test で確かめられる状態を持たない規則として core/ に置いた | 消す:ソース | `js/core/GroupCommandRules.js` 先頭の責務定義・`js/edit/GroupEditor.js` クラスのJSDoc（操作モードは解釈しない） |  |  |
| 60-024 | 14「（8件。」 | テストの件数の記録（8件） | 消す:経緯 |  |  |  |
| 60-025 | 14「**テスト**」 | test/core/GroupCommandRules.test.js が確かめている内容（canEditGroups・FOLDER_BUTTON_ACTION・resolveFolderButtonAction） | 消す:ソース | `test/core/GroupCommandRules.test.js` の describe・it の名前 | 16_test.md:273 |  |
