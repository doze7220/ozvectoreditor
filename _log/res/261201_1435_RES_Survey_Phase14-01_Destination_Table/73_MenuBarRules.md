# 行き先の表：`73_MenuBarRules.md`
* 元の資料：`./_doc/arch/73_MenuBarRules.md`
* 表が覆う行の範囲：1〜10行（全行。空行・区切り線なし。行き先の違う中身は分けた。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`73-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 73-001 | 1「**MenuBarRules.js**」 | MenuBarRules.js は、メニューバーの開閉（名前の押下・ホバー・外の押下・項目の押下）と、メニューを開いている間のキーの扱いを、状態を持たずDOMに触れず何もimportしない関数として提供する | 消す:ソース | `js/core/MenuBarRules.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:60 |  |
| 73-002 | 2「**開いているメニューのid**（`openMenuId`）」 | `openMenuId` は今開いているメニューのid（`'file'`・`'edit'`・`'path'`・`'view'`）で、閉じていれば `null` | 消す:ソース | `js/core/MenuBarRules.js` `resolveMenuNamePress`（`@param` の `openMenuId`）、`js/core/MenuItemRules.js` `MenuDefinition`（typedef の `id`） | PROJECT_ARCHITECTURE.md:1106 |  |
| 73-003 | 2「持ち主は`wiring/MenuBarWiring`で、」 | 開いているメニューのidの持ち主は `wiring/MenuBarWiring` で、この規則は値を受けて次の値を返すだけ | 消す:ソース | `js/wiring/MenuBarWiring.js` `MenuBarWiring`（クラスのJSDoc「■ 状態」）、`js/core/MenuBarRules.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:1110 |  |
| 73-004 | 3「**公開**（すべて引数を書き換えず、新しい値を返す）」 | 公開は `MENU_KEY_ACTION`（凍結。`CLOSE`＝`'close'`・`BLOCK`＝`'block'`）・`resolveMenuNamePress`・`resolveMenuNameHover`・`resolveOutsidePress`・`resolveItemPress`・`resolveMenuOpenKey`。すべて引数を書き換えず、新しい値を返す | 消す:ソース | `js/core/MenuBarRules.js` export の並び・`MENU_KEY_ACTION` の値と凍結（コード）・先頭の責務定義（引数を書き換えない） |  |  |
| 73-005 | 4「**開閉・項目の押下**：」 | `resolveMenuNamePress`・`resolveMenuNameHover`・`resolveOutsidePress`・`resolveItemPress` の分岐（開閉の規則・押したとき）。`resolveItemPress` は `{ run, openMenuId }` を返し、`enabled` は `true` 以外を偽として扱う。`resolveOutsidePress` は引数の `openMenuId` を使わない | 消す:ソース | `js/core/MenuBarRules.js` `resolveMenuNamePress`・`resolveMenuNameHover`・`resolveOutsidePress`・`resolveItemPress`（JSDoc・コード） | PROJECT_ARCHITECTURE.md:1104・1106 |  |
| 73-006 | 5「**開いている間のキー**：」 | `resolveMenuOpenKey` は、一致したエントリが `cancel`（`Esc`）なら `MENU_KEY_ACTION.CLOSE`、それ以外は `MENU_KEY_ACTION.BLOCK`。`KeyboardShortcuts` の手順2b が呼ぶ | 消す:ソース | `js/core/MenuBarRules.js` `resolveMenuOpenKey`、`js/core/KeyboardShortcuts.js` `KeyboardShortcuts`（手順2b の JSDoc・import） | PROJECT_ARCHITECTURE.md:1108 |  |
| 73-007 | 6「**読むもの**：引数だけ。」 | 引数だけを読み、DOM・状態・`VectorModel`・他のファイルを知らない | 消す:ソース | `js/core/MenuBarRules.js` 先頭の責務定義（状態を持たず・DOMに触れず・何もimportしない） |  |  |
| 73-008 | 7「**使う側**：`wiring/MenuBarWiring`」 | 使う側は `wiring/MenuBarWiring`（開閉の4関数）と `core/KeyboardShortcuts`（`resolveMenuOpenKey`）。`main.js`・`palette/` は使わない | 消す:ソース | `js/core/MenuBarRules.js` 先頭の責務定義（`wiring/MenuBarWiring`・`KeyboardShortcuts` から使う）、`js/wiring/MenuBarWiring.js`・`js/core/KeyboardShortcuts.js`（import・コード） | PROJECT_ARCHITECTURE.md:1110 |  |
| 73-009 | 8「**知らないこと**：DOM・」 | DOM・項目の定義と押せる/押せない（`core/MenuItemRules`）・開閉の状態の持ち主（`wiring/MenuBarWiring`）・メニューを開いている間の覆いと外のクリックの受け取り（`palette/MenuBar`）・保存を知らない | 消す:ソース | `js/core/MenuBarRules.js` 先頭の責務定義、`js/core/MenuItemRules.js` 先頭の責務定義、`js/wiring/MenuBarWiring.js` `MenuBarWiring`（クラスのJSDoc）、`js/palette/MenuBar.js` 先頭の責務定義（覆い） | PROJECT_ARCHITECTURE.md:1110 |  |
| 73-010 | 9「**置き場所の理由**：判定・計算を」 | 判定・計算を状態・DOMから切り離して `node --test` で確かめるため、`core/` の状態を持たない規則に置いた。`palette/` は何もimportせず判定を持たない部品、`main.js`・`wiring/` は判定・計算を持たないため、ここ以外に置き場所が無い | 移す:先頭 | `js/core/MenuBarRules.js` |  |  |
| 73-011 | 10「**テスト**：`test/core/MenuBarRules.test.js`」 | `test/core/MenuBarRules.test.js` が、開閉の各場合・引数を書き換えないこと・開いている間のキーの扱いを確かめる。`KeyboardShortcuts` を通した確かめは `test/core/KeyboardShortcuts.menu.test.js` | 消す:ソース | `test/core/MenuBarRules.test.js`・`test/core/KeyboardShortcuts.menu.test.js` 各ファイル先頭の責務定義 |  |  |
| 73-012 | 10「件数は`16_test.md`」 | テストの件数は `16_test.md` に記録がある | 消す:経緯 |  |  |  |
