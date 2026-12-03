# 行き先の表：`59_GroupCollapseRules.md`
* 元の資料：`./_doc/arch/59_GroupCollapseRules.md`
* 表が覆う行の範囲：1〜13行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`59-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 59-001 | 1「GroupCollapseRules.js」 | GroupCollapseRules.js は、フォルダの折りたたみの規則（閉じる/開く・図形を含む閉じたフォルダを開く・取り除く・今の状態を引き継ぐ）を、状態を持たない関数として提供する | 消す:ソース | `js/core/GroupCollapseRules.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:76 |  |
| 59-002 | 1「Phase 11-04aで新設」 | GroupCollapseRules.js を新設したPhase番号 | 消す:経緯 |  |  |  |
| 59-003 | 2「**持ち方**」 | 持ち方は、フォルダのアイテムの属性 collapsed で、閉じているときだけ collapsed: true のキーを持つ（開いているときはキー自体が無い）。図形のアイテムには付けない。整えるのは ItemAttributeRules.resolveItems | 消す:ソース | `js/core/GroupCollapseRules.js` 先頭の責務定義・`withCollapsed`（コード）・`js/core/ItemAttributeRules.js` `resolveItems` のJSDoc | 46_ItemTreeRules.md:2・47_ItemAttributeRules.md:5 |  |
| 59-004 | 2「既存の作業データ・テストの形を変えないため」 | 開いているときはキー自体を持たないのは、既存の作業データ・テストの形を変えないため | 移す:先頭 | `js/core/GroupCollapseRules.js` |  |  |
| 59-005 | 3「**公開**」 | 公開は setCollapsed・expandGroupsContaining・withoutCollapsed・listCollapsedIds・restoreCollapsed（引数の並び付き） | 消す:ソース | `js/core/GroupCollapseRules.js` export の並び・引数の並び（コード） |  |  |
| 59-006 | 4「**`setCollapsed(items, id, collapsed)`**」 | id のフォルダを閉じる（collapsed: true）／開く（キーを消す）。変わらない（id のフォルダが無い・すでにその状態）ときは同じ参照を返す | 消す:ソース | `js/core/GroupCollapseRules.js` `setCollapsed` のJSDoc |  |  |
| 59-007 | 4「`VectorModel.setGroupCollapsed`が」 | 同じ参照を返すことを VectorModel.setGroupCollapsed が「変わらない」の判定に使う | 消す:ソース | `js/core/VectorModel.js` `setGroupCollapsed`（`setCollapsed` の呼び出し＝コード）・`js/core/GroupCollapseRules.js` `setCollapsed` のJSDoc | 03_VectorModel.md:18 |  |
| 59-008 | 5「**`expandGroupsContaining(items, shapeIds, canExpand)`**」 | shapeIds の図形を含む閉じたフォルダ（入れ子の上のすべて）のうち、canExpand(id) が真のものを開く。canExpand が偽のフォルダの上のフォルダも、対象の図形を含んでいれば開く。変わらなければ同じ参照 | 消す:ソース | `js/core/GroupCollapseRules.js` `expandGroupsContaining` のJSDoc・本文のコード |  |  |
| 59-009 | 5「`VectorModel.#applyState`が」 | VectorModel.#applyState が「変わる前の #items にあったフォルダだけ」を canExpand で渡す（インポートしたフォルダの折りたたみを保つため） | 消す:ソース | `js/core/VectorModel.js` `#applyState` のJSDoc（「変わる前の`#items`にあったものだけ」） | 03_VectorModel.md:18 |  |
| 59-010 | 6「**`withoutCollapsed(items)`・`listCollapsedIds(items)`**」 | すべてのフォルダから collapsed のキーを取り除いた新しい入れ子（図形のアイテムも写す）と、閉じているフォルダのidを前順で返す | 消す:ソース | `js/core/GroupCollapseRules.js` `withoutCollapsed`・`listCollapsedIds` のJSDoc |  |  |
| 59-011 | 6「`SnapshotAdapter.capture`が」 | SnapshotAdapter.capture が、履歴の記録から折りたたみを外して別に collapsedGroupIds として持つために使う（折りたたみは取り消しの対象外） | 消す:ソース | `js/edit/SnapshotAdapter.js` `capture` のJSDoc | 14_edit.md:130 |  |
| 59-012 | 7「（今の状態を保つ判定の1か所）」 | 折りたたみについて今の状態を保つ判定は restoreCollapsed の1か所 | 残す:2章 | `js/core/GroupCollapseRules.js` `restoreCollapsed`（取り消し/やり直し時に今の折りたたみを保つ判定の持ち主。ほかで書かない） | 14_edit.md:130 |  |
| 59-013 | 7「**`restoreCollapsed(items, currentItems, recordedIds)`**」 | items のフォルダ（入れ子の中も含む）ごとに、currentItems に同じidのフォルダがあればその今の折りたたみ、無ければ recordedIds に含まれるときだけ閉じる。items 側の collapsed は使わない | 消す:ソース | `js/core/GroupCollapseRules.js` `restoreCollapsed` のJSDoc |  |  |
| 59-014 | 7「`SnapshotAdapter.restore`が」 | SnapshotAdapter.restore が replaceAllShapes へ渡す前に通す（取り消し/やり直しをしても今の折りたたみが保たれ、取り消しで復活したフォルダだけ記録のとおりになる） | 消す:ソース | `js/edit/SnapshotAdapter.js` `restore`（`restoreCollapsed` の呼び出し＝コード）・`capture` のJSDoc | 14_edit.md:130 |  |
| 59-015 | 8「**複合パスの属性`compound`との関係（Phase 12-04）**」 | 複合パスの属性 compound との関係の見出しに付いたPhase番号 | 消す:経緯 |  |  |  |
| 59-016 | 8「`withoutCollapsed`は`collapsed`のキーだけを取り除き」 | withoutCollapsed は collapsed のキーだけを取り除き、compound は保つ（写すときのスプレッドで値が残る）。そのため SnapshotAdapter.capture の document（serialize(withoutCollapsed(...))）は compound を含み、複合パスの切り替えは履歴の前後比較・取り消しの対象になる（折りたたみが対象外なのと逆） | 移す:JSDoc | `js/core/GroupCollapseRules.js` `withoutCollapsed` | 14_edit.md:130 |  |
| 59-017 | 8「コードは変えていない」 | compound を保つ点でコードは変えていないという過去との比較 | 消す:経緯 |  |  |  |
| 59-018 | 8「`setCollapsed`・`expandGroupsContaining`・`restoreCollapsed`も`compound`に触れず」 | setCollapsed・expandGroupsContaining・restoreCollapsed も compound に触れず、collapsed と compound は互いに独立 | 消す:ソース | `js/core/GroupCollapseRules.js` `setCollapsed`・`expandGroupsContaining`・`restoreCollapsed`（`collapsed` だけを扱う＝コード） |  |  |
| 59-019 | 8「テスト：`test/edit/CompoundPath.flow.test.js`」 | 複合パスの切り替えの取り消し／やり直しを test/edit/CompoundPath.flow.test.js で確かめている | 消す:ソース | `test/edit/CompoundPath.flow.test.js` 先頭の責務定義（複合パスの切り替えを実物を組み合わせて検証） |  |  |
| 59-020 | 9「**契約**」 | 引数を書き換えず、新しい入れ子を返す（変わらない関数は同じ参照を返すことがある）。図形のアイテムは共有または写し | 消す:ソース | `js/core/GroupCollapseRules.js` 各関数のJSDoc（引数は書き換えない・同じ参照を返す）・`mapGroups`（コード） |  |  |
| 59-021 | 10「**読むもの**」 | 読むものは渡された入れ子の kind・フォルダの id・collapsed・children と図形の shape.id（itemIdOf）だけ | 消す:ソース | `js/core/GroupCollapseRules.js` import の並び（コード） |  |  |
| 59-022 | 11「**知らないこと**」 | DOM・VectorModel・選択・図形種別・作業データ形式・履歴を知らない。import は core/ItemTreeRules（ITEM_KIND）・core/GroupTreeRules（itemIdOf）のみ | 消す:ソース | `js/core/GroupCollapseRules.js` 先頭の責務定義・import の並び（コード） |  |  |
| 59-023 | 12「**使う側**」 | 使う側は core/VectorModel（setCollapsed・expandGroupsContaining）・edit/SnapshotAdapter（withoutCollapsed・listCollapsedIds・restoreCollapsed） | 消す:ソース | `js/core/VectorModel.js`・`js/edit/SnapshotAdapter.js` の import・呼び出し（コード） |  |  |
| 59-024 | 13「（16件。」 | テストの件数の記録（16件） | 消す:経緯 |  |  |  |
| 59-025 | 13「**テスト**」 | test/core/GroupCollapseRules.test.js が確かめている内容（setCollapsed・expandGroupsContaining・withoutCollapsed／listCollapsedIds・restoreCollapsed） | 消す:ソース | `test/core/GroupCollapseRules.test.js` の describe・it の名前 | 16_test.md:272 |  |
