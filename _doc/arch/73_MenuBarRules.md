*   **MenuBarRules.js**：メニューバーの開閉（名前の押下・ホバー・外の押下・項目の押下）と、メニューを開いている間のキーの扱いを、状態を持たずDOMに触れず何もimportしない関数として提供する（持ち方・流れは`PROJECT_ARCHITECTURE.md`3章33.）。
    *   **用語**：**開いているメニューのid**（`openMenuId`）＝今開いているメニューのid（`'file'`・`'edit'`・`'path'`・`'view'`）。閉じていれば`null`。持ち主は`wiring/MenuBarWiring`で、この規則は値を受けて次の値を返すだけ。
    *   **公開**（すべて引数を書き換えず、新しい値を返す）：`MENU_KEY_ACTION`（凍結。`CLOSE`＝`'close'`・`BLOCK`＝`'block'`）・`resolveMenuNamePress({ openMenuId, menuId, isDragging })`・`resolveMenuNameHover({ openMenuId, menuId })`・`resolveOutsidePress({ openMenuId })`・`resolveItemPress({ openMenuId, enabled })`・`resolveMenuOpenKey({ isCancel })`。
    *   **開閉・項目の押下**：`resolveMenuNamePress`・`resolveMenuNameHover`・`resolveOutsidePress`・`resolveItemPress`の分岐は`PROJECT_ARCHITECTURE.md`3章33.の「開閉の規則」「押したとき」を参照。`resolveItemPress`は`{ run, openMenuId }`を返し、`enabled`は`true`以外を偽として扱う。`resolveOutsidePress`は引数の`openMenuId`を使わない。
    *   **開いている間のキー**：`resolveMenuOpenKey`は、対応表に一致したキーの扱いを返す。`isCancel`が真（一致したエントリが`cancel`＝`Esc`）なら`MENU_KEY_ACTION.CLOSE`（メニューを閉じる）、それ以外は`MENU_KEY_ACTION.BLOCK`（何も働かせない）。`KeyboardShortcuts`の手順2b（`07_KeyboardShortcuts.md`）が呼ぶ。
    *   **読むもの**：引数だけ。DOM・状態・`VectorModel`・他のファイルを知らない。
    *   **使う側**：`wiring/MenuBarWiring`（開閉の4関数）と`core/KeyboardShortcuts`（`resolveMenuOpenKey`。処理を持つクラスが規則をimportする向き）。`main.js`・`palette/`は使わない。
    *   **知らないこと**：DOM・項目の定義と押せる/押せない（`core/MenuItemRules`）・開閉の状態の持ち主（`wiring/MenuBarWiring`）・メニューを開いている間の覆いと外のクリックの受け取り（`palette/MenuBar`）・保存。
    *   **置き場所の理由**：判定・計算を状態・DOMから切り離して`node --test`で確かめるため、`core/`の状態を持たない規則（`SidePanelLayoutRules`と同じ置き方）に置いた。`palette/`は何もimportせず判定を持たない部品、`main.js`・`wiring/`は判定・計算を持たないため、ここ以外に置き場所が無い。
    *   **テスト**：`test/core/MenuBarRules.test.js`（開閉の各場合・引数を書き換えないこと・開いている間のキーの扱い。件数は`16_test.md`）。`KeyboardShortcuts`を通した確かめは`test/core/KeyboardShortcuts.menu.test.js`。
