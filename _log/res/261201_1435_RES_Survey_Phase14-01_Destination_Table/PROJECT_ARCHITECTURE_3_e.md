# 表: `./PROJECT_ARCHITECTURE.md` 758〜816行（本体3章 14.重なり順の変更〜16.選択と移動の操作）
* 元の資料: `./PROJECT_ARCHITECTURE.md`
* 覆う行の範囲: 758〜816行（775行・800行は空行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| A3-2001 | 758「14. **重なり順の変更 (」 | 節の見出しと、キー→main.js→ShapeOrderEditor→ShapeOrderRules・VectorModel・HistoryManagerの呼び出しの並び。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（先頭・import の並び（コード）） | PROJECT_ARCHITECTURE.md:760 |  |
| A3-2002 | 758「選んでいる図形・フォルダのまとまりの重なり順（描画順）を」 | 選んでいるまとまりの重なり順を最前面へ・前へ・後ろへ・最背面へで変える機能。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（先頭） |  |  |
| A3-2003 | 758「（機体の絵で円を多角形より手前に描くため）」 | この機能の用途（機体の絵で円を多角形より手前に描くため）。 | 移す:JSDoc | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（クラスのJSDocに用途を足す） |  |  |
| A3-2004 | 758「操作はキー`Home`（最前面へ）」 | 操作のキーはHome（最前面へ）・PageUp（前へ）・PageDown（後ろへ）・End（最背面へ）。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（Home・PageUp・PageDown・End の行（コード）） |  |  |
| A3-2005 | 758「と、「パス」メニューの4項目」 | 「パス」メニューの4項目（最前面へ・前へ・後ろへ・最背面へ）がキーと同じ注入 performShapeOrder を呼ぶ。 | 消す:ソース | `js/core/MenuItemRules.js` `MENU_DEFINITIONS`（bringToFront・sendToBack の項目（コード））・`js/main.js` `performShapeOrder`（commands の注入（コード）） |  |  |
| A3-2006 | 758「Phase 11-03でオプションバーの重なり順のまとまり（4ボタン）をなくし」 | Phase 11-03でオプションバーの4ボタンをなくした経緯。 | 消す:経緯 |  |  |  |
| A3-2007 | 758「任意の並べ替えは一覧の行のドラッグで行う」 | 任意の並べ替えは一覧の行のドラッグで行う。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor.moveTo` | PROJECT_ARCHITECTURE.md:770 |  |
| A3-2008 | 759「規則＝`ShapeOrderRules`（選択の有無の並びから」 | 規則はShapeOrderRules。選択の有無の並びから新しい並びを求める。状態なし・DOMなし・importなしで要素を不透明に扱う。 | 消す:ソース | `js/edit/ShapeOrderRules.js` 先頭の責務定義 | 14_edit.md:71・72 |  |
| A3-2009 | 759「押せる/押せないと手順の「何もしない」の判定は`canReorderSelected`の1か所」 | 押せる/押せないの判定と手順の「何もしない」の判定は canReorderSelected の1か所。 | 消す:ソース | `js/edit/ShapeOrderRules.js` `canReorderSelected` | PROJECT_ARCHITECTURE.md:761・769 |  |
| A3-2010 | 759「手順＝`ShapeOrderEditor`（規則で求めた並びを」 | 手順はShapeOrderEditor。規則で求めた並びを履歴の記録で挟んでVectorModelへ渡す1件の編集操作。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor` 先頭の責務定義 |  |  |
| A3-2011 | 759「並びの正本と公開操作＝`VectorModel.rearrangeItems`（新しい入れ子を受け取る」 | 並びの正本と公開操作はVectorModel.rearrangeItems（新しい入れ子を受け取る）。 | 消す:ソース | `js/core/VectorModel.js` `rearrangeItems` | PROJECT_ARCHITECTURE.md:764・771 |  |
| A3-2012 | 759「Phase 11-04aで`reorderShapes`から変わり、`reorderShapes`はPhase 11-04bで消した」 | reorderShapesからrearrangeItemsへ変わり、reorderShapesを消した経緯。 | 消す:経緯 |  |  |  |
| A3-2013 | 759「配線＝`main.js`（キーの4つの注入と`performShapeOrder`」 | main.jsはキーの4つの注入と performShapeOrder、行のドラッグの applyRowDrop の ItemListWiring への注入だけを行う。 | 消す:ソース | `js/main.js` `performShapeOrder`（JSDoc・コード） |  |  |
| A3-2014 | 759「Phase 11-03で、表示の`OptionBarOrderGroup`」 | Phase 11-03でOptionBarOrderGroup・getAvailability・ShapeOrderAvailabilityを消した経緯。 | 消す:経緯 |  |  |  |
| A3-2015 | 759「一覧の行のドラッグは、Phase 11-03では並び全体を指定する」 | 行のドラッグが Phase 11-03 では applyOrder（reorderShapes）だった経緯。 | 消す:経緯 |  |  |  |
| A3-2016 | 759「動かすまとまりと入れる場所を指定する1件の編集操作」 | 行のドラッグは、動かすまとまりと入れる場所を指定する1件の編集操作 moveTo(ids, place)（rearrangeItems）で行う。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor.moveTo` | PROJECT_ARCHITECTURE.md:770 |  |
| A3-2017 | 759「`applyOrder`・`reorderShapes`・`ListDragRules`の平らな」 | applyOrder・reorderShapes・ListDragRules の平らな並べ替えの関数を消した経緯。 | 消す:経緯 |  |  |  |
| A3-2018 | 760「**流れ**：キー → `main.js`の`performShapeOrder(operation)`」 | キーは main.js の performShapeOrder を呼ぶのみで、ドラッグ中は不受理。shapeOrderEditor.apply を直接呼ばない。 | 消す:ソース | `js/main.js` `performShapeOrder` |  |  |
| A3-2019 | 760「→ `ShapeOrderEditor.apply` → 兄弟の並びのどれでも」 | apply は兄弟の並びのどれでも canReorderSelected が偽なら何もせず記録しない。真なら beginEdit → rearrangeItems → commitEdit。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor.apply` | 14_edit.md:72 |  |
| A3-2020 | 760「（Phase 11-04aで`reorderShapes`から変わった。下の「フォルダとまとまり」）」 | reorderShapes から rearrangeItems へ変わった経緯。 | 消す:経緯 |  |  |  |
| A3-2021 | 760「1回の操作は1件の編集操作で、Undo1回・Redo1回で往復する」 | 1回の操作は1件の編集操作で、Undo1回・Redo1回で往復する。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（クラスのJSDoc「1件の編集操作」・apply の beginEdit／commitEdit） |  |  |
| A3-2022 | 761「**押せる/押せないの求め方**：メニューの4項目は、`MenuBarWiring`が集める」 | メニューの4項目の押せる/押せないは、MenuBarWiring が集める ShapeOrderEditor.canApply(operation) から求める。 | 消す:ソース | `js/wiring/MenuBarWiring.js`（canReorder の組み立て（コード））・`js/edit/ShapeOrderEditor.js` `ShapeOrderEditor.canApply` |  |  |
| A3-2023 | 761「（`apply`と同じ`#resolveOrderPlan`で、どれかの兄弟の並びで」 | canApply は apply と同じ #resolveOrderPlan で、どれかの兄弟の並びで canReorderSelected が真なら真。記録先に触れない純粋な照会。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor.canApply` |  |  |
| A3-2024 | 761「から`MenuItemRules`が求める」 | 押せる/押せないの値を MenuItemRules が求める。 | 消す:ソース | `js/core/MenuItemRules.js` `resolveMenuItemStates`（facts.canReorder（コード）・JSDoc） |  |  |
| A3-2025 | 761「（購読で同期しない）」 | 押せる/押せないは購読で同期しない（メニューが状態を求めるときに照会する）。 | 移す:JSDoc | `js/wiring/MenuBarWiring.js` `MenuBarWiring` |  |  |
| A3-2026 | 761「キーは押せない状態を持たず、`apply`が同じ判定で何もしない」 | キーは押せない状態を持たず、apply が同じ判定で何もしない。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor.apply` |  |  |
| A3-2027 | 762「**規則（発注者の決定）**：選んでいるまとまり（フォルダは1つのものとして含む）は」 | 兄弟の並びごとに、選んでいるまとまり（フォルダは1つのもの）が隣の1つ分だけ動く。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor.apply`・`js/edit/ShapeOrderRules.js` `reorderSelected` |  |  |
| A3-2028 | 762「離れた選択中のまとまりはまとめず、それぞれ1つずつ動く」 | 離れた選択はまとめずそれぞれ1つ動く。連続は一緒に動く。相対順は保つ。最前面へ・最背面へは端へ寄せる。全要素が選択中・すでに端なら何もしない。 | 消す:ソース | `js/edit/ShapeOrderRules.js` `reorderSelected` |  |  |
| A3-2029 | 762「キーは修飾キーなし・`Shift`不可で、前へ・後ろへのみ」 | キーは修飾キーなし・Shift不可。前へ・後ろへのみキーリピートで繰り返す。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（ctrl:false・ShiftRule.FORBIDDEN・repeatable の値（コード）） |  |  |
| A3-2030 | 763「**並びが正本であること**：「重なり順」は`model.getShapes()`の並び」 | 重なり順は model.getShapes() の並び（先頭＝最も奥、末尾＝最も手前）で、作業データの shapes・書き出しの elements・描画順・当たり分類の手前優先の順と同じ。 | 移す:JSDoc | `js/core/VectorModel.js` `getShapes` | PROJECT_ARCHITECTURE.md:764 |  |
| A3-2031 | 763「並びを変えるだけで保存・書き出し・描画・クリックで選ばれる図形のすべてが追従する」 | 並びを変えるだけで保存・書き出し・描画・クリックで選ばれる図形のすべてが追従する。 | 移す:JSDoc | `js/core/VectorModel.js` `getShapes`（同上） |  |  |
| A3-2032 | 763「ため、`io/`・`shapes/`・`check/`・`PointHitRules`・`InputTracker`・`CanvasManager`は変えない」 | この変更で io/・shapes/・check/ などを変えない（変更の範囲の記録）。 | 消す:経緯 |  |  |  |
| A3-2033 | 763「図形データの形・版も変えない（この時点。」 | 図形データの形・版も変えない（この時点。Phase 11-01で版4）。 | 消す:経緯 |  |  |  |
| A3-2034 | 764「**入れ子を含む並び（Phase 11-01。」 | 見出しの Phase 番号と reorderShapes から rearrangeItems への経緯。 | 消す:経緯 |  |  |  |
| A3-2035 | 764「「重なり順」の並びの正本は`VectorModel`の`#items`（入れ子）で」 | 重なり順の並びの正本は VectorModel の #items（入れ子）で、getShapes() はそれを深さ優先・前順で平らにした図形の並び。 | 移す:JSDoc | `js/core/VectorModel.js` `getShapes`（763 の行と同じ移し先） | PROJECT_ARCHITECTURE.md:763 |  |
| A3-2036 | 764「Phase 11-01〜11-04aの`reorderShapes`（新しい並びを」 | reorderShapes の旧い動きと、Phase 11-04b で消したこと。 | 消す:経緯 |  |  |  |
| A3-2037 | 764「入れ子を動かす公開操作は`rearrangeItems`だけ」 | 入れ子を動かす公開操作は rearrangeItems だけ。 | 消す:ソース | `js/core/VectorModel.js` `rearrangeItems` | PROJECT_ARCHITECTURE.md:759・771 |  |
| A3-2038 | 765「（Phase 11-04a。2章「フォルダ」「選んでいるフォルダ」・28.）」 | 見出しの Phase 番号と節への参照。 | 消す:経緯 |  |  |  |
| A3-2039 | 765「**フォルダとまとまり」 | 以下の行（選んでいるまとまり・入れ子の計算・まとめる・解除など）をまとめる見出し。 | 消す:ソース | `js/core/GroupSelectionRules.js` 先頭の責務定義 |  |  |
| A3-2040 | 766「**選んでいるまとまり（units）**：選んでいるフォルダ（別の選んでいるフォルダの中のものは除く）と」 | 選んでいるまとまりは、選んでいるフォルダ（別の選んでいるフォルダの中のものは除く）と、選んでいるフォルダの中に無い選ばれている図形。 | 消す:ソース | `js/core/GroupSelectionRules.js` `resolveSelectedUnitIds` | PROJECT_ARCHITECTURE.md:530・625・628／58_GroupSelectionRules.md:5 |  |
| A3-2041 | 766「前順（描画順）のidの配列で、互いに含み合わない」 | 前順のidの配列で、互いに含み合わない。 | 消す:ソース | `js/core/GroupSelectionRules.js` `resolveSelectedUnitIds`（前順のid）・`js/core/GroupTreeRules.js` `wrapUnits`（互いに含み合わない） |  |  |
| A3-2042 | 766「求めるのは`GroupSelectionRules.resolveSelectedUnitIds({ items, isSelected, selectedGroupIds })`の1か所」 | 選んでいるまとまりを求めるのは resolveSelectedUnitIds の1か所で、GroupEditor・ShapeOrderEditor が毎回ここで求める。 | 移す:JSDoc | `js/core/GroupSelectionRules.js` `resolveSelectedUnitIds`（「ここだけで求める」を足す） | PROJECT_ARCHITECTURE.md:625・628 |  |
| A3-2043 | 766「アイテムのid（図形は`item.shape.id`、フォルダは`item.id`）を求めるのは`GroupTreeRules.itemIdOf`の1か所」 | アイテムのidを求めるのは itemIdOf の1か所（図形は item.shape.id、フォルダは item.id）。 | 消す:ソース | `js/core/GroupTreeRules.js` `itemIdOf` | 57_GroupTreeRules.md:2・3 |  |
| A3-2044 | 766「（今回の新しいコードは種類で分ける同じ式を書かない。」 | 今回の新しいコードは種類で分ける同じ式を書かなかったという記録。 | 消す:経緯 |  |  |  |
| A3-2045 | 766「既存の`ItemAttributeRules.applyItemRename`・`VectorModel.replaceAllShapes`の同じ式は変えていない」 | 既存の同じ式（applyItemRename・replaceAllShapes）は変えていないという記録。 | 消す:経緯 |  |  |  |
| A3-2046 | 767「**入れ子を動かす計算**は`core/GroupTreeRules`（引数を書き換えない。」 | 入れ子を動かす計算は core/GroupTreeRules が持つ。引数を書き換えず、図形は id だけ読む。 | 消す:ソース | `js/core/GroupTreeRules.js` 先頭の責務定義 | 57_GroupTreeRules.md:2・3 |  |
| A3-2047 | 767「`wrapUnits(items, unitIds, group)`（まとまりをすべて抜き」 | wrapUnits：まとまりを抜き、前順で最後のまとまりの位置へ group の children に入れて置く。 | 消す:ソース | `js/core/GroupTreeRules.js` `wrapUnits` |  |  |
| A3-2048 | 767「`unwrapGroups(items, groupIds)`（フォルダを`children`に置き換える」 | unwrapGroups：フォルダを children に置き換える。中のフォルダはそのまま。 | 消す:ソース | `js/core/GroupTreeRules.js` `unwrapGroups` |  |  |
| A3-2049 | 767「`removeItems(items, ids)`（フォルダは中身ごと）」 | removeItems：フォルダは中身ごと除く。 | 消す:ソース | `js/core/GroupTreeRules.js` `removeItems` |  |  |
| A3-2050 | 767「`listSiblingLists(items)`（いちばん外側と各フォルダの`children`）」 | listSiblingLists：いちばん外側と各フォルダの children を列挙する。 | 消す:ソース | `js/core/GroupTreeRules.js` `listSiblingLists` |  |  |
| A3-2051 | 767「`mapSiblingLists(items, fn)`（それぞれの並びを`fn`の結果にした」 | mapSiblingLists：それぞれの並びを fn の結果にした新しい入れ子。fn は新しい配列を返すこと。 | 消す:ソース | `js/core/GroupTreeRules.js` `mapSiblingLists` |  |  |
| A3-2052 | 767「`isSameTree(a, b)`」 | isSameTree：2つの入れ子の構造が同じか。 | 消す:ソース | `js/core/GroupTreeRules.js` `isSameTree` |  |  |
| A3-2053 | 767「`pickItems(items, ids)`（idのアイテムを前順で集める」 | pickItems：id のアイテムを前順で集める。当たったフォルダの中へは進まず、写しを作らない。 | 消す:ソース | `js/core/GroupTreeRules.js` `pickItems` |  |  |
| A3-2054 | 767「`listGroupIds(items)`（入れ子の中も含めたフォルダのid」 | listGroupIds：入れ子の中も含めたフォルダの id。 | 消す:ソース | `js/core/GroupTreeRules.js` `listGroupIds` |  |  |
| A3-2055 | 767「以上2つはPhase 11-04b。`hasGroupItem`は消した」 | pickItems・listGroupIds を足した Phase と、hasGroupItem を消したことの記録。 | 消す:経緯 |  |  |  |
| A3-2056 | 767「場所を指定した追加・動かす計算は`core/ItemPlaceRules`」 | 場所を指定した追加・動かす計算は core/ItemPlaceRules が持つ。 | 消す:ソース | `js/core/ItemPlaceRules.js` 先頭の責務定義 | 62_ItemPlaceRules.md:8・9 |  |
| A3-2057 | 768「**まとめる・解除・空のフォルダ・削除**は`edit/GroupEditor`（`{ model, editRecorder, getMode }`）が」 | まとめる・解除・空のフォルダ・削除は GroupEditor が、それぞれ1件の編集操作として beginEdit／commitEdit を自分で挟み、入れ子の変更は rearrangeItems だけで行う。 | 消す:ソース | `js/edit/GroupEditor.js` 先頭の責務定義・`js/edit/GroupEditor.js` `GroupEditor`（constructor の引数（コード）） |  |  |
| A3-2058 | 768「`groupSelection()`（`Ctrl`+`G`・ボタン）＝`canEditGroups(getMode())`が偽」 | groupSelection：選択モード以外・まとまりが無いなら beginEdit も呼ばず false。それ以外は wrapUnits の結果を rearrangeItems へ渡し、できたフォルダが選ばれる。離れた図形をまとめると前順で最後のまとまりの位置へ集まる。キーは Ctrl+G。 | 消す:ソース | `js/edit/GroupEditor.js` `GroupEditor.groupSelection`・`js/core/GroupTreeRules.js` `wrapUnits`・`js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（KeyG（コード）） |  |  |
| A3-2059 | 768「一番上の行が折りたたんだフォルダの中なら、できたフォルダはその中に隠れる」 | 一番上の行が折りたたんだフォルダの中なら、できたフォルダはその中に隠れる（選択が変わらないため開かず、閉じたフォルダに印が出る）。 | 移す:JSDoc | `js/edit/GroupEditor.js` `GroupEditor.groupSelection` |  |  |
| A3-2060 | 768「`ungroupSelection()`（`Ctrl`+`Shift`+`G`）＝`canEditGroups`が偽」 | ungroupSelection：選択モード以外・まとまりの中にフォルダが無いなら false。それ以外は unwrapGroups の結果を渡し、解除したフォルダの直下のフォルダが選ばれる。キーは Ctrl+Shift+G。 | 消す:ソース | `js/edit/GroupEditor.js` `GroupEditor.ungroupSelection`・`js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（KeyG（コード）） |  |  |
| A3-2061 | 768「`addEmptyGroup({ selects })`（一覧下端のボタン。位置は描き込む先の場所」 | addEmptyGroup：位置は描き込む先の場所（insertItemsAt）。selects が偽なら選択に触れず、できた空のフォルダを描き込む先にする。操作モードは見ない。 | 消す:ソース | `js/edit/GroupEditor.js` `GroupEditor.addEmptyGroup` |  |  |
| A3-2062 | 768「無ければいちばん外側の末尾。Phase 11-04b〕」 | 位置の規則を Phase 11-04b で決めた経緯の注記。 | 消す:経緯 |  |  |  |
| A3-2063 | 768「`removeSelection()`（まとまりが無い・何も消えない」 | removeSelection：まとまりが無い・何も消えないときは beginEdit も呼ばず false。削除の記録はここだけ。 | 消す:ソース | `js/edit/GroupEditor.js` `GroupEditor.removeSelection` | PROJECT_ARCHITECTURE.md:774 |  |
| A3-2064 | 768「`hasSelectedUnits()`」 | hasSelectedUnits：選んでいるまとまりが1つ以上あるか。 | 消す:ソース | `js/edit/GroupEditor.js` `GroupEditor.hasSelectedUnits` |  |  |
| A3-2065 | 768「`GroupEditor`は操作モードを解釈せず`GroupCommandRules.canEditGroups`へ渡す」 | GroupEditor は操作モードを解釈せず GroupCommandRules.canEditGroups へ渡す。 | 消す:ソース | `js/edit/GroupEditor.js` `GroupEditor`（クラスのJSDoc「依存の制約」） |  |  |
| A3-2066 | 769「**重なり順のキー（`ShapeOrderEditor.apply`）**：`model.getItems()`から`listSiblingLists`で」 | apply は兄弟の並びを求め、まとまりを「選択中」とした canReorderSelected がどの並びでも偽なら何も呼ばず false。未知の操作の Error は beginEdit より前。1つでも真なら beginEdit → rearrangeItems(mapSiblingLists(...)) → commitEdit。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor.apply` | PROJECT_ARCHITECTURE.md:760 |  |
| A3-2067 | 769「**フォルダは兄弟の並びの1要素**（選んでいるフォルダごと動く）で」 | フォルダは兄弟の並びの1要素で、選んでいるフォルダごと動く。選んでいるフォルダの中の並びには「選択中」が無いため動かない。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor.apply` |  |  |
| A3-2068 | 769「フォルダの無い絵では並びが1つで、結果は今までと同じ」 | フォルダの無い絵では並びが1つで、結果は今までと同じ（過去との比較）。 | 消す:経緯 |  |  |  |
| A3-2069 | 769「動くのは兄弟の並びごと（フォルダの外の図形と中の図形がまたがって動くことはない）」 | 動くのは兄弟の並びごとで、外の図形と中の図形がまたがって動くことはない。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor.apply`（隣のフォルダの中へは入らない） |  |  |
| A3-2070 | 769「`apply`は`rearrangeItems`へフォルダのアイテムを`{...item, children}`の写しで渡す」 | apply は rearrangeItems へフォルダのアイテムを {...item, children} の写しで渡す（id・collapsed は保たれる）。 | 消す:ソース | `js/core/GroupTreeRules.js` `mapSiblingLists`（コード） |  |  |
| A3-2071 | 770「**行のドラッグ（`moveTo`。Phase 11-04b）**」 | 見出しの Phase 番号。 | 消す:経緯 |  |  |  |
| A3-2072 | 770「`ShapeOrderEditor.moveTo(ids, place)`が`ItemPlaceRules.moveItems」 | moveTo は moveItems で新しい入れ子を求め、null か isSameTree なら beginEdit も呼ばず false。それ以外は beginEdit → rearrangeItems → commitEdit の1件。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor.moveTo` | PROJECT_ARCHITECTURE.md:759 |  |
| A3-2073 | 770「選択・選んでいるフォルダ・折りたたみは変えない」 | 選択・選んでいるフォルダ・折りたたみは変えない（選んでいるフォルダは rearrangeItems の不変条件で絞られる）。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor.moveTo` |  |  |
| A3-2074 | 770「`core/ItemPlaceRules`（状態なし。importは`ItemTreeRules`・`GroupTreeRules`のみ）」 | ItemPlaceRules は状態なしで、import は ItemTreeRules・GroupTreeRules のみ。 | 消す:ソース | `js/core/ItemPlaceRules.js` 先頭の責務定義 | 62_ItemPlaceRules.md:8 |  |
| A3-2075 | 770「場所`ItemPlace`＝`{ kind: PLACE_KIND, id }`」 | 場所 ItemPlace は { kind: PLACE_KIND, id }（above・below・inside・bottom）。 | 消す:ソース | `js/core/ItemPlaceRules.js` `ItemPlace`・`js/core/ItemPlaceRules.js` `PLACE_KIND` |  |  |
| A3-2076 | 770「`findItemLocation(items, id)`（`{ parentId, siblings, index, ancestorIds }`）」 | findItemLocation：アイテムの位置（parentId・siblings・index・ancestorIds）を返す。 | 消す:ソース | `js/core/ItemPlaceRules.js` `findItemLocation`・`js/core/ItemPlaceRules.js` `ItemLocation` |  |  |
| A3-2077 | 770「`insertItemsAt(items, place, addedItems)`（`above`＝その行と同じ並びのすぐ後ろ」 | insertItemsAt：場所ごとの入れ方（above＝すぐ後ろ、below＝すぐ前、inside＝children の末尾、bottom＝先頭）と、無効な場所はいちばん外側の末尾。 | 消す:ソース | `js/core/ItemPlaceRules.js` `insertItemsAt` |  |  |
| A3-2078 | 770「`canMoveItems(items, ids, place)`（「自分の中・自分の中のフォルダの中へは入れられない」の唯一の判定箇所）」 | canMoveItems：「自分の中・自分の中のフォルダの中へは入れられない」の唯一の判定箇所。 | 消す:ソース | `js/core/ItemPlaceRules.js` `canMoveItems` |  |  |
| A3-2079 | 770「`moveItems(items, ids, place)`（目印の一時のフォルダを先に置いてから抜くため」 | moveItems：目印の一時のフォルダを先に置いてから抜くため、自身の行の上下を指しても位置がずれない。動かせない・動かすものが無いときは null。 | 消す:ソース | `js/core/ItemPlaceRules.js` `moveItems` |  |  |
| A3-2080 | 770「動かすのは**選んでいるまとまり**（押した行が選んでいるまとまりにあればその写し」 | 動かすのは選んでいるまとまり（押した行が選んでいるまとまりにあればその写し、無ければ押した行だけ）で、前順のまま入る。 | 消す:ソース | `js/core/ListDragRules.js` `resolveDraggedUnitIds`・`js/core/ItemPlaceRules.js` `moveItems` |  |  |
| A3-2081 | 770「ドロップできない場所（自分の中）では線を出さず、離しても何も起きない」 | ドロップできない場所では線を出さず、離しても何も起きない。 | 消す:ソース | `js/wiring/ItemListRowDrag.js`（入れられないなら消す）・`js/edit/ShapeOrderEditor.js` `ShapeOrderEditor.moveTo`（null なら false） |  |  |
| A3-2082 | 770「折りたたんだフォルダへ入れても開かない」 | 折りたたんだフォルダへ入れても開かない。 | 消す:ソース | `js/core/VectorModel.js` `rearrangeItems`（折りたたみは入れたアイテムの値のまま保つ） |  |  |
| A3-2083 | 770「空のフォルダは出し入れしても残る」 | 空のフォルダは出し入れしても残る。 | 消す:ソース | `js/core/GroupTreeRules.js` `removeItems`（空になっても残す） |  |  |
| A3-2084 | 770「フォルダの無い絵での結果は今までと同じ」 | フォルダの無い絵での結果は今までと同じ（過去との比較）。 | 消す:経緯 |  |  |  |
| A3-2085 | 771「**`reorderShapes`を消した理由**（Phase 11-04b）：行のドラッグが入れ子を動かせるようになり」 | reorderShapes を Phase 11-04b で消した理由。 | 消す:経緯 |  |  |  |
| A3-2086 | 771「（入れ子を動かす公開操作を`rearrangeItems`の1か所に保つ）」 | 入れ子を動かす公開操作は rearrangeItems の1か所。 | 消す:ソース | `js/core/VectorModel.js` `rearrangeItems`（「入れ子を新しい形へ動かす唯一の公開操作」） | PROJECT_ARCHITECTURE.md:764 |  |
| A3-2087 | 771「並べ替えの後の描き込む先は規則により新しい並びでの選んでいるまとまりの一番上のもので決まる」 | 並べ替えの後の描き込む先は、新しい並びでの選んでいるまとまりの一番上のもので決まる。 | 消す:ソース | `js/core/InsertTargetRules.js` `resolveNextInsertTarget` | 54_InsertTargetRules.md:2 |  |
| A3-2088 | 772「**やらないこと（Non-goals）**：重なっている図形だけを数える前へ・後ろへ」 | 重なっている図形だけを数える前へ・後ろへ、離れた選択図形をまとめる重なり順の操作はしない。 | 消す:ソース | `js/edit/ShapeOrderRules.js` `reorderSelected`（重なっているかは見ない・離れた選択中の要素はまとまらない） |  |  |
| A3-2089 | 772「（Phase 11-04aのフォルダにまとめる操作は別。」 | Phase 11-04a のフォルダにまとめる操作は別という注記。 | 消す:経緯 |  |  |  |
| A3-2090 | 772「離れた図形をフォルダにまとめると結果として集まる」 | 離れた図形をフォルダにまとめると、結果として集まる。 | 消す:ソース | `js/core/GroupTreeRules.js` `wrapUnits`（前順で最後のまとまりの位置へ置く） | PROJECT_ARCHITECTURE.md:768 |  |
| A3-2091 | 772「、レイヤー（一覧の行のドラッグ」 | レイヤーを持たない（やらないこと）。 | 残す:3章 | プロジェクト全体の「存在しないもの」の約束で、担うファイル・関数が無い（ソースに `レイヤー` の記述は無い） | PROJECT_ARCHITECTURE.md:375 |  |
| A3-2092 | 772「並べ替えはPhase 11-03で入った」 | 一覧の行のドラッグでの並べ替えを Phase 11-03 で入れた経緯。 | 消す:経緯 |  |  |  |
| A3-2093 | 773「**ボタンをなくしたこと**（Phase 11-03。REQの要件）」 | ボタンをなくした Phase とREQの要件の記録。 | 消す:経緯 |  |  |  |
| A3-2094 | 773「`index.html`の`#option-order-group`・`palette/OptionBarOrderGroup.js`」 | index.html の #option-order-group などを消した記録。 | 消す:経緯 |  |  |  |
| A3-2095 | 773「残したもの：キー`Home`/`PageUp`/`PageDown`/`End`」 | ボタンをなくしたあとも「残したもの」という経緯の言い方と、1行目の幅の見積もりは13.を参照という注記。 | 消す:経緯 |  |  |  |
| A3-2096 | 773「やらないこと：ボタンの復活」 | 重なり順の変更のボタンを復活しない（キー・一覧の行のドラッグだけで行う）。 | 移す:JSDoc | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（クラスのJSDocは `apply` をキー、`moveTo` を行のドラッグの手順とするだけで、ボタンを持たない・復活しないことは無い） |  |  |
| A3-2097 | 774「**表示・ロックとの関係**（Phase 11-05）」 | 見出しの Phase 番号。 | 消す:経緯 |  |  |  |
| A3-2098 | 774「重なり順のキー・行のドラッグでの出し入れ・並べ替え・まとめる（`Ctrl`+`G`）」 | 重なり順のキー・行のドラッグ・まとめる・解除・名前の変更は、隠れている・ロックされているものにも働く（選んでいるまとまりは isSelected・getSelectedGroupIds＝全部から求める）。 | 移す:JSDoc | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（クラスのJSDocに足す。GroupEditor・ItemRenameEditor も同じ） |  |  |
| A3-2099 | 774「`ShapeOrderEditor`・`GroupEditor`のまとめる・解除は変えていない」 | ShapeOrderEditor・GroupEditor を変えていないという記録。 | 消す:経緯 |  |  |  |
| A3-2100 | 774「削除だけは変えられるものに限る（6.）」 | 削除だけは変えられるもの（隠れても、ロックされてもいないもの）に限る。 | 消す:ソース | `js/edit/GroupEditor.js` `GroupEditor.removeSelection` | PROJECT_ARCHITECTURE.md:768 |  |
| A3-2101 | 774「並べ替えの結果、頂点を選んでいる図形がロックしたフォルダの中へ動くと」 | 並べ替えの結果、頂点を選んでいる図形がロックしたフォルダの中へ動くと頂点の選択は外れる。 | 消す:ソース | `js/core/VectorModel.js` `#pruneSelectedVertices`（頂点の選択のフィールドのJSDoc「常に選択集合に含まれ、かつ変えられる図形の組だけ」） |  |  |
| A3-2102 | 776「15. **表示（アウトライン・背景・グリッド・定規・座標の表示」 | 節の見出しと、DisplayState ⇄ main.js・DisplayWiring → CanvasManager・RulerRenderer・ViewToggleGroup・メニューの呼び出しの並び。 | 消す:ソース | `js/core/DisplayState.js` `DisplayState`・`js/wiring/DisplayWiring.js` `DisplayWiring`（先頭の責務定義） | 20_DisplayState.md:1・2／36_DisplayWiring.md:5 |  |
| A3-2103 | 776「座標と見え方を画面で確かめるための表示の機能」 | 表示の機能は、座標と見え方を画面で確かめるためのもの。 | 消す:ソース | `js/core/DisplayState.js` 先頭の責務定義（表示専用の状態） |  |  |
| A3-2104 | 776「表示の状態は作業データ・書き出し・履歴・ブラウザの保存先のいずれにも入れない」 | 表示の状態は作業データ・書き出し・履歴・ブラウザの保存先のいずれにも入れない。 | 消す:ソース | `js/core/DisplayState.js` `DisplayState`（クラスのJSDoc「作業データ・履歴・保存先には含まれない」） |  |  |
| A3-2105 | 776「（作業データの版・書き出し形式の版は当時の2のまま。今は5）」 | 作業データの版・書き出し形式の版の記録。 | 消す:経緯 |  |  |  |
| A3-2106 | 777「**アウトライン表示と複合パス**（Phase 12-04）」 | 見出しの Phase 番号。 | 消す:経緯 |  |  |  |
| A3-2107 | 777「アウトライン表示（`Z`）の間は、複合パスの単位も図形ごとの`drawOutline`で描く」 | アウトライン表示の間は、複合パスの単位も図形ごとの drawOutline で描く（まとめない）。 | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc「outlineが真なら複合パスの単位も図形ごとのdrawOutline」） |  |  |
| A3-2108 | 777「ホバー・頂点のハンドル・外枠も今までどおり図形ごと」 | ホバー・頂点のハンドル・外枠も今までどおり図形ごと（過去との比較）。 | 消す:経緯 |  |  |  |
| A3-2109 | 778「**表示の状態の持ち主と通知**：`core/DisplayState`（アウトライン・背景の白/黒」 | 表示の状態（アウトライン・背景の白/黒・グリッドの表示・左右のパネルと?devの確認用ウィンドウの表示）の持ち主は core/DisplayState。 | 消す:ソース | `js/core/DisplayState.js` 先頭の責務定義 | 20_DisplayState.md:1・2 |  |
| A3-2110 | 778「表示の名前は旧来の`floatWindows`のまま」 | 表示の名前（floatWindows）は旧来のまま（旧称）。 | 消す:経緯 |  |  |  |
| A3-2111 | 778「`main.js`が1つだけ生成し、キャンバスの切り替え」 | main.js が DisplayState を1つだけ生成し、キャンバスの切り替え（開く・新規作成・開く（ファイル）・削除後・取り消し/やり直し・?dev の復元）では触れないため保たれる。 | 移す:JSDoc | `js/core/DisplayState.js` `DisplayState`（クラスのJSDocに足す） |  |  |
| A3-2112 | 778「ページを開き直すと初期値（アウトラインOFF・白・グリッド表示・左右のパネル表示）に戻る」 | ページを開き直すと初期値（アウトラインOFF・白・グリッド表示・左右のパネル表示）に戻る。 | 消す:ソース | `js/core/DisplayState.js` `DisplayState`（クラスのJSDoc・フィールドの初期値（コード）） |  |  |
| A3-2113 | 778「`VectorModel`・`InputTracker`・`CanvasManager`・`CanvasLibrary`」 | VectorModel・InputTracker・CanvasManager・CanvasLibrary・SnapshotAdapter・HistoryManager・DocumentSerializer は表示の状態を知らない。 | 移す:JSDoc | `js/core/DisplayState.js` `DisplayState`（クラスのJSDocに足す。先頭には VectorModel・CanvasManager・図形に依存しないとだけある） |  |  |
| A3-2114 | 778「通知`displayState.onChange` → `renderCurrentState`」 | 通知 displayState.onChange → renderCurrentState（main.js）・syncViewToggleGroup・syncFloatWindowVisibility（この2つの登録は DisplayWiring）。 | 消す:ソース | `js/main.js`（displayState.onChange(renderCurrentState)（コード））・`js/wiring/DisplayWiring.js` `DisplayWiring.#syncViewToggleGroup`・`js/wiring/DisplayWiring.js` `DisplayWiring.#syncFloatWindowVisibility` | 36_DisplayWiring.md:5 |  |
| A3-2115 | 778「加えて`resizeAndRenderViews`（キャンバスの領域の大きさの同期。」 | resizeAndRenderViews を main.js が new DisplayWiring の後に登録する（DisplayWiring が body のクラスを付け外しした後に大きさを読むため。onChange は登録順に呼ばれる）。 | 消す:ソース | `js/main.js`（new DisplayWiring の直後の登録のコメント） |  |  |
| A3-2116 | 778「ボタンとキーは同じ`displayState`のメソッドを呼び」 | ボタンとキーは同じ displayState のメソッドを呼ぶ（同一経路。メニューの「表示」の4項目もキーと同じ注入を呼ぶ）。 | 消す:ソース | `js/main.js`（commands の toggleOutline 等の注入（コード））・`js/core/MenuItemRules.js`（toggleOutline 等の項目（コード）） | PROJECT_ARCHITECTURE.md:786 |  |
| A3-2117 | 778「ボタンの表示は操作の中ではなく通知で同期する」 | ボタンの表示は操作の中ではなく通知で同期する（キーで切り替えてもボタンが追従する）。起動時にも各同期関数を明示的に1回呼ぶ（syncAll）。 | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring.#syncViewToggleGroup`・`js/wiring/DisplayWiring.js` `DisplayWiring.syncAll` |  |  |
| A3-2118 | 779「**配色の組**：白・黒の2組（`CanvasManager`内の`COLOR_SCHEMES`」 | 配色の組は白・黒の2組（COLOR_SCHEMES）で、背景・グリッドの細線/太線・軸線・原点マーク・アウトラインの線の色を持つ。 | 消す:ソース | `js/core/CanvasManager.js` `COLOR_SCHEMES`（JSDoc・値（コード）） | 04_CanvasManager.md:6 |  |
| A3-2119 | 779「`render`の`darkBackground`で選ぶ」 | 配色の組は render の darkBackground で選ぶ。 | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（state.darkBackground のJSDoc） |  |  |
| A3-2120 | 779「白の組は07-03前の見た目と同じ値」 | 白の組は 07-03 前の見た目と同じ値（過去との比較）。 | 消す:経緯 |  |  |  |
| A3-2121 | 779「背景の色はCSSに置かず配色の組が唯一の定義箇所」 | 背景の色は CSS に置かず、配色の組が唯一の定義箇所（index.html の #editor-canvas に背景色を付けない）。 | 移す:JSDoc | `js/core/CanvasManager.js` `COLOR_SCHEMES` |  |  |
| A3-2122 | 779「背景は内部バッファ全体を`fillRect`で塗る」 | 背景は内部バッファ全体を fillRect で塗る。 | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（fillRect(0, 0, canvas.width, canvas.height)（コード）） |  |  |
| A3-2123 | 779「図形の色は変えない（黒い線の図形は黒の背景で見えない。仕様）」 | 図形の色は配色の組で変えない（黒い線の図形は黒の背景で見えない。仕様）。 | 移す:JSDoc | `js/core/CanvasManager.js` `CanvasManager.render` |  |  |
| A3-2124 | 779「ハンドル・ホバーの強調・範囲選択の矩形・吸い付きの表示の色は変えない」 | ハンドル・ホバーの強調・範囲選択の矩形・吸い付きの表示の色は配色の組で変えない。 | 移す:JSDoc | `js/core/CanvasManager.js` `CanvasManager.render` |  |  |
| A3-2125 | 779「図形ごとのハンドルを描く`drawHandles`はInterrupt `261123_1213`で消した」 | drawHandles を Interrupt で消した記録。 | 消す:経緯 |  |  |  |
| A3-2126 | 779「頂点のハンドルは`vertexHandles`、外枠のハンドルは`scaleFrame`で描く」 | 頂点のハンドルは vertexHandles、外枠のハンドルは scaleFrame で描く。 | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（state.vertexHandles・state.scaleFrame のJSDoc） |  |  |
| A3-2127 | 780「**アウトライン表示**：`render`の`outline`が真なら各図形（作成途中の図形も）を」 | render の outline が真なら各図形（作成途中の図形も）を drawOutline(ctx, viewScale, color) で描き、偽なら draw。CanvasManager は図形種別を知らずポリモーフィックに呼ぶ。 | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc・outline 分岐（コード）） |  |  |
| A3-2128 | 780「輪郭のパスは`draw`・`drawHover`と同じで、塗らず」 | 輪郭のパスは draw と同じで、塗らず、図形のスタイルを読まず、線は画面上1pxで一定（1 / viewScale）。 | 消す:ソース | `js/shapes/Curve.js` `Curve.drawOutline`（各図形の drawOutline のJSDoc。Ellipse・Line なども同じ） |  |  |
| A3-2129 | 780「ホバー・ハンドル・範囲選択・吸い付きは今のまま描く」 | ホバー・ハンドル・範囲選択・吸い付きは今のまま描く（過去との比較）。 | 消す:経緯 |  |  |  |
| A3-2130 | 781「**グリッドの表示**：`showGrid`が偽のとき細線・太線だけを描かない」 | showGrid が偽のとき細線・太線だけを描かず、軸線・原点マークは常に描き、定規も消さない。 | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（state.showGrid のJSDoc「軸線・原点マークは常に描く」） |  |  |
| A3-2131 | 782「**定規**：常に表示（切り替えない）。」 | 定規は常に表示し、切り替えない。 | 移す:JSDoc | `js/core/RulerRenderer.js` `RulerRenderer` | 23_RulerRenderer.md:1 |  |
| A3-2132 | 782「ツールバーの下（横）と左のツールバーの右（縦。」 | 横の定規はツールバーの下、縦の定規は左のツールバーの右（左端は --vertical-ruler-left。左のツールバーを隠している間は画面の左端）の別の canvas（#ruler-horizontal・#ruler-vertical・角 #ruler-corner）で、フロートウィンドウではなく、z-index 8。 | 消す:ソース | `index.html`（#ruler-horizontal・#ruler-vertical・#ruler-corner・--vertical-ruler-left・z-index のCSSとコメント（コード）） |  |  |
| A3-2133 | 782「Phase 13-01」 | 左端が --vertical-ruler-left になった Phase の記録。 | 消す:経緯 |  |  |  |
| A3-2134 | 782「`core/RulerRenderer`が引数（ビュー変換値・カーソル位置）だけから毎回描く」 | RulerRenderer が引数（ビュー変換値・カーソル位置）だけから毎回描く。 | 消す:ソース | `js/core/RulerRenderer.js` 先頭の責務定義・`js/core/RulerRenderer.js` `RulerRenderer` | 23_RulerRenderer.md:1 |  |
| A3-2135 | 782「グリッドの太線の位置にワールド座標の数字」 | グリッドの太線の位置にワールド座標の数字、細線の位置に短い目盛り、カーソル位置の印を描く。 | 消す:ソース | `js/core/RulerRenderer.js` 先頭の責務定義（目盛り・数字・カーソル位置の印） |  |  |
| A3-2136 | 782「目盛りの間隔は`GridSpacingRules.computeGridSpacing`でグリッド」 | 目盛りの間隔は GridSpacingRules.computeGridSpacing でグリッド・ステータスバーのグリッド1マスの表示と共有する。 | 消す:ソース | `js/core/GridSpacingRules.js` 先頭の責務定義 | 21_GridSpacingRules.md:5 |  |
| A3-2137 | 782「目盛りの位置と数字の文字列は`RulerTickRules`」 | 目盛りの位置と数字の文字列は RulerTickRules が求める。 | 消す:ソース | `js/core/RulerTickRules.js` 先頭の責務定義 | 22_RulerTickRules.md:5 |  |
| A3-2138 | 782「配色（目盛り・数字・印）は背景の白/黒によらず一定で」 | 配色（目盛り・数字・印）は背景の白/黒によらず一定で、地は CSS の --frame-background-color（ツールバー・ステータスバー・角と共有）。 | 消す:ソース | `js/core/RulerRenderer.js` `TICK_COLOR`・`js/core/RulerRenderer.js` `RulerRenderer`（JSDoc「地の色は描かない」）・`index.html`（--frame-background-color（コード）） |  |  |
| A3-2139 | 782「再描画は`viewTransform.onChange`・`cursorTracker.onChange`・ウィンドウリサイズの`renderRulers()`のみ」 | 再描画は viewTransform.onChange・cursorTracker.onChange・ウィンドウリサイズの renderRulers() のみ（資料の記述の要約。実態は5章）。 | 消す:ソース | `js/main.js` `renderRulers`（JSDoc「viewTransform.onChange・cursorTracker.onChange・resizeAndRenderViewsから呼ぶ」）・`resizeAndRenderViews`（JSDoc「windowのresizeと、displayState.onChange…から呼ぶ」）。起動時の1回は :1203-1205 のコメント |  | 相違 |
| A3-2140 | 782「定規の位置はキャンバスのスクリーン座標の同じ軸の値で」 | 定規の位置はキャンバスのスクリーン座標の同じ軸の値で、ビュー変換値を行列として組みその逆行列で写す（変換式を手で書かない）。ビューに回転を足す場合は CanvasManager の可視範囲と同じく見直す。 | 移す:JSDoc | `js/core/RulerRenderer.js` `RulerRenderer.#drawTicks`（「行列とその逆行列で写す」は既にある。回転を足すときの見直しの注意を足す） |  |  |
| A3-2141 | 782「定規の上の押下・クリック・ホイールはキャンバスへ届かない（兄弟要素）」 | 定規の上の押下・クリック・ホイールはキャンバスへ届かない（兄弟要素）。 | 消す:ソース | `index.html`（.ruler のCSSコメント「定規の上の押下・ホイールはキャンバスへ届かない」） |  |  |
| A3-2142 | 782「定規の上の`Ctrl`+ホイールのブラウザの拡大縮小は抑止しない」 | 定規の上の Ctrl+ホイールのブラウザの拡大縮小は抑止しない。 | 移す:JSDoc | `js/core/RulerRenderer.js` `RulerRenderer` |  |  |
| A3-2143 | 783「**カーソル位置の座標・選択中の図形の大きさ・グリッド1マスの大きさ（ステータスバー）**：カーソル位置は`core/CanvasCursorTracker`」 | カーソル位置は CanvasCursorTracker が記録する（キャンバスの mousemove で記録、mouseleave で「なし」）。スクリーン座標の求め方とワールド座標への変換は main.js が注入する。 | 消す:ソース | `js/core/CanvasCursorTracker.js` 先頭の責務定義・`js/core/CanvasCursorTracker.js` `CanvasCursorTracker` | 24_CanvasCursorTracker.md:1 |  |
| A3-2144 | 783「ドラッグ・パン中もカーソルがキャンバスの上にある間は追跡が続き」 | ドラッグ・パン中もキャンバスの上にある間は追跡が続き、ツールバー・左のツールバー・定規・右のパネルの列・ステータスバー・?dev のウィンドウの上へ出ると「なし」になる。読み込み中は「なし」のまま。 | 消す:ソース | `js/core/CanvasCursorTracker.js` `CanvasCursorTracker`（クラスのJSDoc） |  |  |
| A3-2145 | 783「選択中の変えられる図形の大きさは`edit/ShapeExtentReader`」 | 選択中の変えられる図形の大きさは ShapeExtentReader → SpriteSerializer.computeShapesBounds（書き出しの外枠と同じ求め方）で求める。 | 消す:ソース | `js/edit/ShapeExtentReader.js` 先頭の責務定義・`js/edit/ShapeExtentReader.js` `ShapeExtentReader.getSelectedBounds` |  |  |
| A3-2146 | 783「表示の文字列（文言・記号の唯一の定義箇所）は`StatusReadoutRules`」 | 表示の文字列（文言・記号の唯一の定義箇所）は StatusReadoutRules。 | 消す:ソース | `js/core/StatusReadoutRules.js` 先頭の責務定義 | 26_StatusReadoutRules.md:1 |  |
| A3-2147 | 783「座標・大きさは小数第1位まで固定で」 | 座標・大きさは小数第1位まで固定で、対象が無い・有限でないときは「—」（座標：カーソルがキャンバスの外／まだ mousemove が無い、大きさ：選択が無い）。 | 消す:ソース | `js/core/StatusReadoutRules.js` `formatCursorReadout`・`js/core/StatusReadoutRules.js` `formatSizeReadout`・`js/core/CanvasCursorTracker.js` `CanvasCursorTracker` |  |  |
| A3-2148 | 783「グリッド1マスは整数の`px`で、グリッドを非表示にしている間も表示する」 | グリッド1マスは整数の px で、グリッドを非表示にしている間も表示する。 | 消す:ソース | `js/core/StatusReadoutRules.js` `formatGridReadout`・`js/wiring/DisplayWiring.js` `DisplayWiring.#syncGridSizeReadout` |  |  |
| A3-2149 | 783「更新するのはステータスバーの文字と定規だけで」 | 更新するのはステータスバーの文字と定規だけで、マウスの移動のたびに model.onChange を通知せず、キャンバス全体も再描画しない。 | 消す:ソース | `js/main.js` `renderRulers`（JSDoc「キャンバスは再描画しない」）・`js/wiring/DisplayWiring.js` `DisplayWiring.#syncCursorReadout` |  |  |
| A3-2150 | 783「**座標の丸め（Phase 07-05。発注者の決定）**：スナップがONで最後の`mousemove`で`Ctrl`が押されていなかったときは」 | スナップがONで最後の mousemove で Ctrl が押されていなかったときは丸めた値を表示する（OFF・Ctrl 押下中は丸めない）。丸めは点を打つ位置と同じ規則（UnitSnapRules）で行い、Ctrl の読み取りは CanvasCursorTracker が InputTracker の hasCtrlModifier（main.js が注入）で記録する。 | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring.#syncCursorReadout`・`js/core/InputTracker.js` `hasCtrlModifier`・`js/core/CanvasCursorTracker.js` `CanvasCursorTracker` | 24_CanvasCursorTracker.md:1 |  |
| A3-2151 | 783「**座標の丸め（Phase 07-05。発注者の決定）**」 | 座標の丸めを Phase 07-05 で決めた経緯の記載（Phase 番号・発注者の決定）。 | 消す:経緯 |  |  |  |
| A3-2152 | 783「端点への吸い付きの結果は反映せず、定規の赤い印はカーソルの位置のまま」 | 端点への吸い付きの結果は反映せず、定規の赤い印はカーソルの位置のまま（丸めない）。 | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring.#syncCursorReadout`（JSDoc「端点への吸い付きの結果は反映しない。定規の印は丸めないカーソル位置のまま」） |  |  |
| A3-2153 | 783「この2点は発注者の決定ではなく、本作業の指示書（REQ）で決まっていた点」 | この2点は発注者の決定ではなくREQで決まっていた点（決定の出どころ）。 | 消す:経緯 |  |  |  |
| A3-2154 | 784「`Tab`（Phase 13-01で🧰のボタンをなくした）」 | 左右のパネルをまとめて隠す/出すキーは Tab。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（Tab の行（コード）） |  |  |
| A3-2155 | 784「Phase 13-01で🧰のボタンをなくした」 | 🧰のボタンを Phase 13-01 でなくした経緯。 | 消す:経緯 |  |  |  |
| A3-2156 | 784「対象は左のツールバー（`#left-toolbar`）・右のパネルの列」 | 対象は左のツールバー・右のパネルの列・すべての .float-window（今は ?dev の確認用ウィンドウだけ）で、上端の2行・定規・ステータスバーは隠れない。 | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring.#syncFloatWindowVisibility`・`index.html`（body.float-windows-hidden のCSS（コード）） |  |  |
| A3-2157 | 784「隠し方は、`?dev`のウィンドウは`body.float-windows-hidden .float-window」 | ?dev のウィンドウは display: none のCSSで隠し、各ウィンドウの hidden 属性・位置・重なり順には触れないため、外すと隠す前の状態に戻る。 | 消す:ソース | `index.html`（body.float-windows-hidden .float-window のCSSコメント） |  |  |
| A3-2158 | 784「クラス名は`index.html`のCSSと`wiring/DisplayWiring`の」 | クラス名は index.html のCSSと DisplayWiring の #syncFloatWindowVisibility の2か所だけ（DOM のクラス名を core/ へ持ち込まない）。 | 消す:ソース | `js/core/DisplayState.js` 先頭の責務定義（DOMに依存しない）・`js/wiring/DisplayWiring.js` `DisplayWiring.#syncFloatWindowVisibility` |  |  |
| A3-2159 | 784「隠している間もツールのショートカットは働く」 | 隠している間もツールのショートカットは働く。 | 移す:JSDoc | `js/wiring/DisplayWiring.js` `DisplayWiring.#syncFloatWindowVisibility` |  |  |
| A3-2160 | 784「`WindowManager`は変えない」 | WindowManager は変えないという記録。 | 消す:経緯 |  |  |  |
| A3-2161 | 784「左のツールバーと右のパネルの列（`.float-window`ではなく」 | 左のツールバー・右のパネルの列は WindowManager の対象外で、同じ body.float-windows-hidden で一緒に隠れるが、display: none ではなく visibility: hidden にする（高さの配分・折りたたみ・スクロール位置を失うブラウザがあるため。マウスの操作も受けず下のキャンバス・定規が受ける）。 | 消す:ソース | `index.html`（body.float-windows-hidden .left-toolbar・.side-panel-column のCSSとコメント） |  |  |
| A3-2162 | 784「このとき`--vertical-ruler-left`と`--canvas-area-right`が`0px`になって」 | 隠している間は --vertical-ruler-left と --canvas-area-right が 0px になってキャンバスの領域が左右へ広がり、縦の定規が画面の左端に寄る（大きさは resizeAndRenderViews() が合わせる）。 | 消す:ソース | `index.html`（--vertical-ruler-left・--canvas-area-right のCSS（コード））・`js/main.js` `resizeAndRenderViews` |  |  |
| A3-2163 | 784「ビュー変換の値に触れないため、絵はキャンバスの左上からの位置を保ち」 | ビュー変換の値に触れないため、絵はキャンバスの左上からの位置を保ち、画面の上では左のツールバーの幅の分だけ動いて見える。 | 移す:JSDoc | `js/wiring/DisplayWiring.js` `DisplayWiring.#syncFloatWindowVisibility` |  |  |
| A3-2164 | 784「⛶・`Ctrl`+`0`・🎯・`Ctrl`+`+`/`-`は」 | ⛶・Ctrl+0・🎯・Ctrl++/- は、そのときの領域の中央を基準にする。 | 消す:ソース | `js/main.js` `zoomAtCanvasCenter`（canvas.clientWidth / 2 を使う（コード）） |  |  |
| A3-2165 | 784「今の`canvas.clientWidth / 2`等のまま」 | 基準の求め方は今の canvas.clientWidth / 2 等のまま（過去との比較）。 | 消す:経緯 |  |  |  |
| A3-2166 | 784「Phase 13-01で、ツールパレット・キャンバスパレットのフロートウィンドウ」 | ツールパレット・キャンバスパレットのフロートウィンドウ・PaletteLauncher などを Phase 13-01 でなくした経緯。 | 消す:経緯 |  |  |  |
| A3-2167 | 785「**全体を画面に収める**：ステータスバーの⛶（`#view-fit`。キーなし）」 | ⛶（#view-fit。キーなし）→ DisplayWiring.#fitViewToShapes → ShapeExtentReader.getAllBounds → computeFitView → ViewTransform.setView の流れ。 | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring.#fitViewToShapes`（JSDoc・コード） | 36_DisplayWiring.md:5 |  |
| A3-2168 | 785「`ShapeExtentReader.getAllBounds()`（見えている図形だけ。」 | getAllBounds は見えている図形だけを対象にし、隠れた図形は含まず、ロックされた図形は含む。 | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader.getAllBounds` |  |  |
| A3-2169 | 785「`ViewFitRules.computeFitView`（画面上の余白40px」 | computeFitView：画面上の余白40px、倍率は ViewTransform の下限・上限に収める。図形0個は表示のリセットと同じ結果。 | 消す:ソース | `js/core/ViewFitRules.js` `computeFitView`・`js/core/ViewFitRules.js` `FIT_VIEW_MARGIN_PX`（コード） | 25_ViewFitRules.md:2 |  |
| A3-2170 | 785「再描画・倍率表示・定規・座標の表示は既存の`viewTransform.onChange`が追従する」 | 再描画・倍率表示・定規・座標の表示は既存の viewTransform.onChange が追従する。 | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring.#fitViewToShapes` |  |  |
| A3-2171 | 785「操作モード・選択集合・図形一式・履歴に触れない」 | 全体を画面に収めるは操作モード・選択集合・図形一式・履歴に触れない。 | 移す:JSDoc | `js/wiring/DisplayWiring.js` `DisplayWiring.#fitViewToShapes` |  |  |
| A3-2172 | 785「`?dev`のウィンドウに隠れる部分は考慮せず」 | ?dev のウィンドウに隠れる部分は考慮せず、押した時点のキャンバスの大きさで求める。 | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring.#fitViewToShapes`（canvas.clientWidth・clientHeight を渡す（コード）） |  |  |
| A3-2173 | 785「（Phase 13-01で、左のツールバー・右のパネルの列はキャンバスの領域の外になった）」 | 左のツールバー・右のパネルの列がキャンバスの領域の外になった経緯。 | 消す:経緯 |  |  |  |
| A3-2174 | 786「**メニューの「表示」（33.）**：アウトライン・背景（黒）・グリッド・パネルを隠すの4項目は」 | 「表示」の4項目（アウトライン・背景（黒）・グリッド・パネルを隠す）はキー Z・X・C・Tab と同じ注入（toggleOutline・toggleBackground・toggleGrid・toggleFloatWindows）を呼ぶ。 | 消す:ソース | `js/main.js`（commands の注入（コード））・`js/core/MenuItemRules.js`（項目の action（コード）） | PROJECT_ARCHITECTURE.md:778 |  |
| A3-2175 | 786「✓は`displayState.getState()`から`MenuItemRules`が求める」 | ✓は displayState.getState() から MenuItemRules が求める（outline・darkBackground・gridVisible が真のとき、「パネルを隠す」は floatWindowsVisible が偽のとき）。 | 消す:ソース | `js/core/MenuItemRules.js`（display の組み立て（コード）） |  |  |
| A3-2176 | 786「拡大・縮小・表示のリセットは`Ctrl`+`+`／`-`／`0`と同じ注入」 | 拡大・縮小・表示のリセットは Ctrl++／-／0 と同じ注入（zoomStep・resetView）を呼ぶ。 | 消す:ソース | `js/main.js`（commands の注入（コード）） |  |  |
| A3-2177 | 786「「全体を画面に収める」は`main.js`の`commands.fitView`が呼ぶ`DisplayWiring.fitView()`」 | 「全体を画面に収める」は main.js の commands.fitView が呼ぶ DisplayWiring.fitView()（公開。⛶の click と同じ非公開 #fitViewToShapes() を呼ぶだけ）。 | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring.fitView` |  |  |
| A3-2178 | 786「4項目の✓・拡大・縮小・表示のリセット・全体を画面に収めるの押せる/押せないは」 | 「表示」の各項目は、すべて常に押せる（キーが常に受理するため）。 | 消す:ソース | `js/core/MenuItemRules.js`（canReorder 以外の項目に押せない条件が無い（コード）） |  |  |
| A3-2179 | 787「**ボタンに`aria-pressed`を付けない理由**：▢◐▦・」 | ▢◐▦・スナップの🧲は押し込みを .active で表し、aria-pressed は付けない（付けると isToggleButtonElement が真になり、フォーカス中の Space がパンにならなくなるため）。 | 消す:ソース | `js/palette/ViewToggleGroup.js` `ViewToggleGroup`（JSDoc「押し込みは.activeのみで表す（aria-pressedは付けない）」:40）・`js/palette/UnitSnapGroup.js` `UnitSnapGroup`（:39）。理由は `js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（:41）・`js/palette/OptionBarSplitGroup.js` `OptionBarSplitGroup`（:31）の JSDoc「core/FocusKeyYieldRulesがSpaceをパンに…」と `js/core/FocusKeyYieldRules.js` `isToggleButtonElement`（aria-pressed を持つ button を ON/OFF のボタンとする） | PROJECT_ARCHITECTURE.md:795 |  |
| A3-2180 | 787「（Phase 07-05の）スナップの🧲」 | スナップの🧲を足した Phase の注記。 | 消す:経緯 |  |  |  |
| A3-2181 | 787「左のツールバーのボタンも押し込みは`.active`で表し、`aria-pressed`は付けない（右のパネルの列の見出し」 | 左のツールバーのボタンには aria-pressed を付けない。右のパネルの列の見出し・境目はボタンにせず div にし、フォーカスを受けないため Space・Enter・Tab の扱いは変わらない。 | 移す:JSDoc | `js/palette/ToolPalette.js` `ToolPalette`（先頭の責務と `setActiveTool` に .active の記載はある（:2,79-80）が、aria-pressed を付けない点と、右のパネルの列の見出し・境目が div である点は無い） | PROJECT_ARCHITECTURE.md:795 |  |
| A3-2182 | 787「Phase 13-01の左のツールバーのボタンも」 | 左のツールバーのボタンの記載にある Phase 番号の注記。 | 消す:経緯 |  |  |  |
| A3-2183 | 788「**発注者の決定（2026-11-13。」 | 以下の箇条の見出し（決定の日付と「実装側の判断で変えてはならない」）。 | 消す:経緯 |  |  |  |
| A3-2184 | 789「**表示の状態はキャンバスを切り替えても保つ**」 | 別のキャンバスを開く・新規作成・開く（ファイル）・削除後・取り消し/やり直し・?dev の復元で、表示の状態は変わらない | 消す:重なる | A3-2111 | PROJECT_ARCHITECTURE.md:778 |  |
| A3-2297 | 789「**表示の状態はキャンバスを切り替えても保つ**」 | 表示の状態はページを開き直すと初期値に戻る（保存しない） | 消す:ソース | `js/core/DisplayState.js` `DisplayState`（クラスのJSDoc） | PROJECT_ARCHITECTURE.md:778 |  |
| A3-2185 | 790「**アウトライン表示の見え方**：ONの間、見えている図形」 | ONの間、見えている図形（線なし・塗りだけ・何も描かれない・ロックされた図形を含む。隠れている図形は描かれない）の輪郭を画面上で常に1pxの細い線で描く。塗りは描かず、図形の線の色・太さ・塗りの色は使わない。線の色は背景が白のとき黒・黒のとき白。作成途中の図形も同じ線で描く。 | 消す:ソース | `js/shapes/Curve.js` `Curve.drawOutline`・`js/core/CanvasManager.js` `COLOR_SCHEMES`・`js/main.js` `renderCurrentState`（JSDoc「描く図形は見えている図形」） | PROJECT_ARCHITECTURE.md:780 |  |
| A3-2186 | 791「**アウトライン表示の間は塗った内側を当たりに含めない**」 | アウトライン表示の間は塗った内側を当たりに含めず、輪郭の近くを押したときだけ選ばれる。OFF に戻すと元の規則。 | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc「塗った内側を当たりに含めるかは、コンストラクタ第6引数で注入された照会に従う」）・`js/core/PointHitRules.js` `classifyPointHit`（includeFill） | PROJECT_ARCHITECTURE.md:554 |  |
| A3-2187 | 792「**`C`（グリッドの表示）で消すのは細線・太線だけ**」 | C（グリッドの表示）で消すのは細線・太線だけで、軸線（x = 0・y = 0）と原点マークは残す。 | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（state.showGrid のJSDoc） | PROJECT_ARCHITECTURE.md:781 |  |
| A3-2188 | 792「（原点はスプライトの基準点のため。」 | 軸線・原点マークを残す理由は、原点がスプライトの基準点のため。 | 移す:JSDoc | `js/core/CanvasManager.js` `CanvasManager.render` |  |  |
| A3-2189 | 793「**`Tab`の扱い**：入力欄（テキスト入力扱いの欄・色の欄）にフォーカスがある間は」 | Tab は入力欄（テキスト入力扱いの欄・色の欄）にフォーカスがある間はフォーカスの移動。ボタン・フォーカスなしの間は左右のパネルを隠す/出す。Shift+Tab はブラウザのフォーカスの移動。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts`（クラスのJSDoc「Tab（左のツールバー・右のパネルの列・...）」） |  |  |
| A3-2190 | 794「**隠している間に📁を押したとき（Phase 13-01で📁をなくした）**」 | 📁・キャンバスパレットのフロートウィンドウ・PaletteLauncher があった時の規則と、Phase 13-01 でなくした経緯。 | 消す:経緯 |  |  |  |
| A3-2191 | 794「キャンバスの一覧は右のパネルの列のパネルで、隠している間は列ごと隠れ」 | キャンバスの一覧は右のパネルの列のパネルで、隠している間は列ごと隠れ、Tab で出す。 | 消す:ソース | `index.html`（body.float-windows-hidden .side-panel-column のCSS（コード）） | PROJECT_ARCHITECTURE.md:784 |  |
| A3-2192 | 795「**押し込みの表示は`.active`で行い、`aria-pressed`は付けない**」 | ▢◐▦にフォーカスがある間（マウスで押した直後）の Space はパンの扱い。左のツールバーのボタン・スナップのボタンも同じ（単位のボタンを押し込みの表示にしない点は別）。 | 消す:ソース | `js/palette/ViewToggleGroup.js` `ViewToggleGroup`（:40）・`js/palette/UnitSnapGroup.js` `UnitSnapGroup`（:39。単位のボタンは押し込みにしない）・`js/palette/ToolPalette.js` `ToolPalette`（.active、:2,79-80）。Space の理由は `js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（:41）・`js/palette/OptionBarSplitGroup.js` `OptionBarSplitGroup`（:31）の JSDoc | PROJECT_ARCHITECTURE.md:787 |  |
| A3-2193 | 795「（Phase 13-01で🧰・📁をなくした。」 | 🧰・📁を Phase 13-01 でなくした経緯。 | 消す:経緯 |  |  |  |
| A3-2194 | 795「Phase 07-05のスナップのボタン（🧲・単位のボタンとも`aria-pressed`なし）も同じ扱いにそろえた」 | Phase 07-05 のスナップのボタンを同じ扱いにそろえた経緯。 | 消す:経緯 |  |  |  |
| A3-2195 | 795「単位のボタンを押し込みの表示にしないことは、2026-11-13の発注者の決定ではなく」 | 単位のボタンを押し込みの表示にしないことは、Phase 07-05 のREQで決まっていた点（決定の出どころ）。 | 消す:経緯 |  |  |  |
| A3-2196 | 796「**全体を画面に収める（⛶）にキーは割り当てない**」 | 全体を画面に収める（⛶）にキーは割り当てない（ボタンのみ）。 | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring.#fitViewToShapes`（JSDoc「キーは割り当てない」） | PROJECT_ARCHITECTURE.md:785 |  |
| A3-2197 | 797「**配色をひと組にまとめて切り替える**」 | 背景の色・グリッド・軸線・原点マーク・アウトラインの線の色を、白の背景用・黒の背景用の2組として持つ。 | 消す:ソース | `js/core/CanvasManager.js` `COLOR_SCHEMES`（JSDoc） | PROJECT_ARCHITECTURE.md:779 |  |
| A3-2198 | 798「**やらないこと**：表示の状態の保存・履歴の対象化」 | 表示の状態の保存・履歴の対象化はしない。 | 消す:ソース | `js/core/DisplayState.js` `DisplayState`（クラスのJSDoc「作業データ・履歴・保存先には含まれない」） |  |  |
| A3-2199 | 798「定規の切り替え・ガイド・原点の変更・単位の切り替え」 | 定規の切り替え・ガイド・原点の変更・単位の切り替えはしない。 | 移す:JSDoc | `js/core/RulerRenderer.js` `RulerRenderer` |  |  |
| A3-2200 | 798「全体を画面に収めるキー」 | 全体を画面に収めるキーは作らない。 | 消す:ソース | `js/wiring/DisplayWiring.js` `DisplayWiring.#fitViewToShapes`（JSDoc「キーは割り当てない」） |  |  |
| A3-2201 | 798「白黒以外の背景・ダークモード」 | 白黒以外の背景・ダークモードは作らない。 | 移す:JSDoc | `js/core/CanvasManager.js` `COLOR_SCHEMES` |  |  |
| A3-2202 | 798「カーソルがキャンバスの外へ出たときのホバーの強調の解除」 | カーソルがキャンバスの外へ出たときのホバーの強調の解除はしない。 | 移す:JSDoc | `js/core/InputTracker.js` `InputTracker` |  |  |
| A3-2203 | 798「アウトライン表示の間も、範囲選択（輪郭のみ）・ハンドルの当たり・結合・吸い付きの規則は変えない」 | アウトライン表示の間も範囲選択・ハンドルの当たり・結合・吸い付きの規則は変えない（変わるのは塗った内側を当たりに含めるかだけ）という記録。 | 消す:経緯 |  |  |  |
| A3-2204 | 799「**外枠・大きさの表示・⛶の対象**（Phase 11-05）：`ShapeExtentReader`の選択の外枠3つ」 | ShapeExtentReader の選択の外枠3つ（選択中の図形全体の外枠・1つずつの外枠・線を含まない外枠）は getEditableSelectedShapes() から求める（変えられないものだけを選んでいるときは外枠もハンドルも出ない）。 | 消す:ソース | `js/edit/ShapeExtentReader.js` 先頭の責務定義・`js/edit/ShapeExtentReader.js` `ShapeExtentReader` |  |  |
| A3-2205 | 799「**外枠・大きさの表示・⛶の対象**（Phase 11-05）」 | 見出しの Phase 番号。 | 消す:経緯 |  |  |  |
| A3-2206 | 799「全体の外枠（⛶。`getAllBounds`）は`getVisibleShapes()`」 | 全体の外枠（⛶。getAllBounds）は getVisibleShapes()（ロックされた図形を含み、隠れた図形を含まない）から求める。 | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader.getAllBounds` | PROJECT_ARCHITECTURE.md:785 |  |
| A3-2207 | 799「`wiring/DisplayWiring`は照会の結果を使うだけで変えていない」 | DisplayWiring は照会の結果を使うだけで変えていないという記録。 | 消す:経緯 |  |  |  |
| A3-2208 | 799「（ステータスバーの「大きさ」は選んでいる中の変えられる図形、⛶は見えている図形）」 | ステータスバーの「大きさ」は選んでいる中の変えられる図形、⛶は見えている図形。 | 消す:ソース | `js/edit/ShapeExtentReader.js` `ShapeExtentReader.getSelectedBounds`・`js/edit/ShapeExtentReader.js` `ShapeExtentReader.getAllBounds` |  |  |
| A3-2209 | 801「16. **選択と移動の操作（`Ctrl`+クリック・」 | 節の見出しと、操作のキー・修飾キーと担うモジュールの並び。 | 消す:ソース | `js/core/InputTracker.js` `InputTracker`・`js/core/SelectionRules.js` ほか各ファイルの先頭の責務定義 |  |  |
| A3-2210 | 801「（Phase 07-04）：選択と移動を修飾キーで速くする操作」 | 見出しの Phase 番号。 | 消す:経緯 |  |  |  |
| A3-2211 | 801「選択と移動を修飾キーで速くする操作」 | 修飾キーで選択と移動を速くする操作の説明。 | 消す:ソース | `js/core/SelectionRules.js`・`js/core/MoveDirectionRules.js` 先頭の責務定義 |  |  |
| A3-2212 | 801「作業データ形式・書き出し形式は変えない（版は当時の2のまま。今は5）」 | 作業データ形式・書き出し形式を変えなかった記録（版の記録）。 | 消す:経緯 |  |  |  |
| A3-2213 | 801「足した状態（スポイトの待ち受け・ドラッグ中の`Alt`の記憶・移動量の作業用フィールド）は」 | スポイトの待ち受けは作業データ・履歴・ブラウザの保存先に入れない。 | 消す:ソース | `js/edit/StyleEyedropper.js` `StyleEyedropper`（クラスのJSDoc「状態は作業データ・履歴・VectorModelに入れない」） |  |  |
| A3-2214 | 801「ドラッグ中の`Alt`の記憶・移動量の作業用フィールド」 | ドラッグ中の Alt の記憶・移動量の作業用フィールドは作業データ・履歴・ブラウザの保存先に入れない。 | 移す:JSDoc | `js/core/InputTracker.js` `InputTracker.#duplicateOnMove`（既に「押した後のAltは見ない」とある。保存先に入れない旨を足す） |  |  |
| A3-2215 | 801「修飾キーを押さず・足したキーを使わず・スポイトの待ち受けでないときの結果は今までと同じ」 | 修飾キーを押さない等のときの結果は今までと同じで、変わるのはボタンが1つ増えることと Alt の単独押下でメニューへフォーカスが移らなくなることだけ（過去との比較）。 | 消す:経緯 |  |  |  |
| A3-2216 | 802「**モジュールの分担**：規則＝`SelectionRules`（クリック・範囲選択の次の選択の指示」 | SelectionRules は、クリック・範囲選択の次の選択の指示 SelectionChange（set／clear／null）と、選択の反転 invertSelection を求める。 | 消す:ソース | `js/core/SelectionRules.js` 先頭の責務定義・`js/core/SelectionRules.js` `SelectionChange` | 27_SelectionRules.md:7 |  |
| A3-2217 | 802「`MoveDirectionRules`（移動量を横・縦・斜め45°へ限定）」 | MoveDirectionRules は移動量を横・縦・斜め45°へ限定する。 | 消す:ソース | `js/core/MoveDirectionRules.js` 先頭の責務定義 | 28_MoveDirectionRules.md:1 |  |
| A3-2218 | 802「いずれも状態なし・DOMなし・importなし・引数を書き換えない」 | いずれも状態なし・DOMなし・importなし・引数を書き換えない。 | 消す:ソース | `js/core/SelectionRules.js`・`js/core/MoveDirectionRules.js` 先頭の責務定義 |  |  |
| A3-2219 | 802「配線＝`InputTracker`（修飾キーの読み取り・規則の呼び出し」 | InputTracker は修飾キーの読み取り・規則の呼び出し・注入された補助の呼び出し・作業用フィールドだけを行う。 | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc「修飾キーの読み取りは行うが...規則の関数へ渡すだけ」） |  |  |
| A3-2220 | 802「公開メソッドは足さない」 | InputTracker に公開メソッドを足さなかったという記録。 | 消す:経緯 |  |  |  |
| A3-2221 | 802「手順＝`ClipboardController`（`pasteInPlace`」 | 手順は ClipboardController（pasteInPlace・duplicateInPlaceWithinEdit）・ShapeInserter（記録しない入口 insertDocumentWithinEdit）・ShapeStyleEditor（applyStyle・resetColors）・StyleEyedropper（待ち受けの状態と取り込み）。 | 消す:ソース | `js/edit/ClipboardController.js`・`js/edit/ShapeInserter.js`・`js/edit/ShapeStyleEditor.js`・`js/edit/StyleEyedropper.js` 各先頭の責務定義 |  |  |
| A3-2222 | 802「抑止＝`AltKeyGuard`」 | 抑止は AltKeyGuard。 | 消す:ソース | `js/core/AltKeyGuard.js` 先頭の責務定義 | 29_AltKeyGuard.md:1 |  |
| A3-2223 | 802「配線＝`main.js`（`ensureSelectMode`・`performPaste`」 | main.js は ensureSelectMode・performPaste・performInvertSelection・startEyedropper と注入を行う。 | 消す:ソース | `js/main.js` `ensureSelectMode`・`js/main.js` `performPaste`・`js/main.js` `performInvertSelection`・`js/main.js` `startEyedropper`（各JSDoc） |  |  |
| A3-2224 | 803「**修飾キーを見る時点**：`Ctrl`（macOSは`⌘`。`event.ctrlKey \|\| event.metaKey`）」 | Ctrl は macOS の ⌘ を含み、event.ctrlKey \|\| event.metaKey で読む。 | 消す:ソース | `js/core/InputTracker.js` `hasCtrlModifier` |  |  |
| A3-2225 | 803「＝選択の確定は`click`・範囲選択の終了のイベント」 | Ctrl を見る時点：選択の確定は click・範囲選択の終了のイベント、頂点の選択モードの押下（選ばれていない頂点を押したときに何も始めないかの判定）は mousedown。 | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc「Ctrlの有無…見るのはclickイベント＝確定の時点」:1187,1193）・`#commitMarquee`（JSDoc「見るのは終了のイベント＝確定の時点」:1860）・`handleMouseDown`（JSDoc「Ctrlは頂点が選ばれていないときに何も始めないかの判定にだけ使う」:1069） | PROJECT_ARCHITECTURE.md:804 |  |
| A3-2226 | 803「スナップ・端点への吸い付きを止める読み取りは」 | スナップ・端点への吸い付きを止める Ctrl の読み取りは、描き始めの click・描いている途中と図形作成モードの IDLE の mousemove・ドラッグの追従のたびのイベント。 | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc「Ctrl（hasCtrlModifier）を押している間は、この吸い付きを照会せず」） |  |  |
| A3-2227 | 803「キーボードは`KeyboardShortcuts`の対応表を引く`keydown`と」 | キーボードは KeyboardShortcuts の対応表を引く keydown と、AltKeyGuard が Alt の抑止を除く条件として読む Alt 自身の keydown・keyup（event.ctrlKey だけ）。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts`・`js/core/AltKeyGuard.js` `AltKeyGuard`（クラスのJSDoc） | 29_AltKeyGuard.md:2 |  |
| A3-2228 | 803「`Shift`＝ドラッグ中の追従のたびのイベント（キーの購読なし）」 | Shift はドラッグ中の追従のたびのイベントと、直線・曲線のツールで線を引いている途中の付いてくる線の先（その mousemove）で読む。キーの購読はしない。 | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc「Shiftを見るのはそのmousemoveイベント（キーの購読なし）」） |  |  |
| A3-2229 | 803「矢印キーの`Shift`＝その`keydown`の`event.shiftKey`」 | 矢印キーの Shift はその keydown の event.shiftKey で、対応表のエントリが1px／10pxに決まる。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts`（クラスのJSDoc「矢印キーは Shift の有無で 1px（FORBIDDEN）と 10px（REQUIRED）に排他的に分かれる」） |  |  |
| A3-2230 | 803「`Alt`＝押した時点（`handleMouseDown`）」 | Alt は押した時点（handleMouseDown）で読む。 | 消す:ソース | `js/core/InputTracker.js` `InputTracker.#duplicateOnMove`（JSDoc「押した時点のAltキーの状態」） |  |  |
| A3-2231 | 803「**拡大縮小のドラッグ（Phase 10-01。25.）**では`Shift`（比率を保つ）」 | 拡大縮小のドラッグでは Shift（比率を保つ）・Alt（外枠の中心を動かさない）・Ctrl（丸めない）を追従のたびのイベント（mousemove・ドラッグ中の wheel）で読み、規則の関数 computeBoundsScale へ渡す。 | 消す:ソース | `js/core/InputTracker.js` `InputTracker.#applyScaleUpdate`（JSDoc「keepAspectはevent.shiftKey、fromCenterはevent.altKey」） |  |  |
| A3-2232 | 803「**拡大縮小のドラッグ（Phase 10-01。25.）**」 | 拡大縮小のドラッグの Phase 番号。 | 消す:経緯 |  |  |  |
| A3-2233 | 803「押した・離しただけでは切り替わらず、次の追従で変わる」 | 押した・離しただけでは切り替わらず、次の追従で変わる（拡大縮小・回転とも）。 | 移す:JSDoc | `js/core/InputTracker.js` `InputTracker.#applyScaleUpdate`・`js/core/InputTracker.js` `InputTracker.#applyRotateUpdate` |  |  |
| A3-2234 | 803「**回転のドラッグ（Phase 10-02。26.）**では`Shift`（15°刻み）だけを」 | 回転のドラッグでは Shift（15°刻み）だけを追従のたびのイベントで読み、Alt・Ctrl は読まない（押して引き始めても回転で、複製しない。回転にはスナップを当てない）。 | 消す:ソース | `js/core/InputTracker.js` `InputTracker.#applyRotateUpdate`（JSDoc「Alt・Ctrlは読まない＝スナップを当てない」） |  |  |
| A3-2235 | 803「**回転のドラッグ（Phase 10-02。26.）**」 | 回転のドラッグの Phase 番号。 | 消す:経緯 |  |  |  |
| A3-2236 | 804「**発注者の決定（2026-11-14。実装側の判断で変えてはならない）**」 | 決定の日付と、実装側の判断で変えてはならないという注記。 | 消す:経緯 |  |  |  |
| A3-2237 | 804「選択モードの押下時の分岐の表（`handleMouseDown`。正本は」 | 選択モードの押下時の分岐の表（正本は PressActionRules.resolvePressAction）を Ctrl で変えない。 | 消す:ソース | `js/core/InputTracker.js` `handleMouseDown`（JSDoc「この分岐の表はCtrlで変えない（Ctrlは閾値以内で離した後のclickと範囲選択の確定でのみ見る）」:1083,1085。分岐の表の正本は `js/core/PressActionRules.js` `resolvePressAction` の JSDoc） |  |  |
| A3-2238 | 804「`Shift`は移動だけ（頂点のハンドル・範囲選択・作成・パンには効かない。」 | Shift は範囲選択・作成（直線・曲線で線を引いている途中の付いてくる線の先を除く）・パンには効かない。 | 移す:JSDoc | `js/core/InputTracker.js` `InputTracker`（クラスのJSDocに、Shiftは頂点のハンドルには効かせない（:1645）・本体ドラッグの shiftKey（:231）はあるが、範囲選択・パンに Shift が効かない点は無い） |  |  |
| A3-2239 | 804「**2026-11-18の発注者の決定で、直線のツールで線を引いている途中の付いてくる線の先だけが加わり」 | 直線のツールの線を引いている途中の付いてくる線の先だけを加えた決定の日付・Phase 09-01a の記録。 | 消す:経緯 |  |  |  |
| A3-2240 | 804「直線のツールで線を引いている途中の付いてくる線の先だけが加わり」 | Shift は、直線・曲線のツールで線を引いている途中の付いてくる線の先にも効く（最後の点を基準に移動量を限定する）。 | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc「付いてくる線の先は、...Shiftなら最後の点を基準にMoveDirectionRulesで限定」） | PROJECT_ARCHITECTURE.md:803 |  |
| A3-2241 | 804「`Alt`+ドラッグは選択中の図形・フォルダだけ」 | Alt+ドラッグは選択中の図形・フォルダだけで、選択集合外の図形の Alt+ドラッグは何も起きない。 | 移す:JSDoc | `js/core/InputTracker.js` `InputTracker` |  |  |
| A3-2242 | 804「複製はフォルダの形のまま。Phase 11-04b。7.」 | Alt+ドラッグの複製はフォルダの形のまま。 | 消す:ソース | `js/edit/ClipboardController.js` `ClipboardController.duplicateInPlaceWithinEdit`（JSDoc「フォルダの形のまま」） |  |  |
| A3-2243 | 804「Phase 11-04b。7.」 | Alt+ドラッグの複製の記載にある Phase 番号。 | 消す:経緯 |  |  |  |
| A3-2244 | 804「／`D`とスポイトの動きは次のとおり。」 | 次の行以降（D とスポイト）を指す導入句。 | 保留 | 内容を持たない資料内の導入句で、冒頭の記載基準（残す:冒頭）に当たらず、消してよいかも決められないため |  |  |
| A3-2245 | 805「**発注者の承認済みで決まっていた点（2026-11-14の決定ではない。」 | 見出しの日付と「実装側の判断で変えてはならない」の注記。 | 消す:経緯 |  |  |  |
| A3-2246 | 805「`Ctrl`+範囲選択は追加のみで解除（反転）は行わない」 | Ctrl+範囲選択は追加のみで解除（反転）は行わない。 | 消す:ソース | `js/core/SelectionRules.js` `resolveMarqueeSelection`（additive が真のときは未選択を足す・0件なら何もしない） |  |  |
| A3-2247 | 805「（Phaseの設計指針（DIR）の「やらないこと」。2026-11-13 発注者の決定）」 | Ctrl+範囲選択の決定の出どころ（DIR・日付）。 | 消す:経緯 |  |  |  |
| A3-2248 | 805「`Ctrl`を押したまま空白をクリックしても選択を解除しない」 | Ctrl を押したまま空白をクリックしても選択を解除しない。 | 消す:ソース | `js/core/SelectionRules.js` `resolveClickSelection`（JSDoc「additiveが真のとき、空白は解除しない」） |  |  |
| A3-2249 | 805「（DIRのPhase 07-04の実装要件。発注者の承認済み）」 | Ctrl+空白クリックの決定の出どころ（DIR・Phase）。 | 消す:経緯 |  |  |  |
| A3-2250 | 805「`Ctrl`+範囲選択でかかった図形が0件なら選択を変えない」 | Ctrl+範囲選択でかかった図形が0件なら選択を変えない。 | 消す:ソース | `js/core/SelectionRules.js` `resolveMarqueeSelection`（JSDoc「0件なら何もしない」） |  |  |
| A3-2251 | 805「（本作業のREQ要件1。発注者の承認済みのREQ）」 | 0件のとき選択を変えない決定の出どころ（REQ）。 | 消す:経緯 |  |  |  |
| A3-2252 | 806「**`D`（線を黒・塗りを白にする）**：`KeyD`・`ctrl: false`・`Shift`不可・キーリピートなし」 | D キーは KeyD・ctrl:false・Shift不可・キーリピートなしで shapeStyleEditor.resetColors() を呼ぶ。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（KeyD の行（コード）） |  |  |
| A3-2253 | 806「選択中に変えられる図形があるときは、その全図形の線を黒・塗れる形の塗りを白にする」 | 変えられる図形があるときは線を黒・塗れる形の塗りを白にする1件の記録で、直前に使った値も更新する。変えられる図形の選択が無いときは直前に使った値だけ（記録しない）。太さは変えない。操作モードを切り替えない。常に true を返す。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor.resetColors`・`js/core/KeyboardShortcuts.js` `ShortcutActions.resetColors`（typedef のJSDoc） |  |  |
| A3-2254 | 807「**選択の反転（`Ctrl`+`I`）**：`main.js`の`performInvertSelection()`が」 | performInvertSelection は ensureSelectMode() の後、invertSelection(変えられる図形のid, 選択中のid) の結果を model.setSelection へ渡す（判定を持たない・記録しない・InputTracker へは入れない）。 | 消す:ソース | `js/main.js` `performInvertSelection`（JSDoc） |  |  |
| A3-2255 | 807「選択モード以外では先に選択モードへ切り替わるため結果は」 | 選択モード以外では先に選択モードへ切り替わるため、結果は（変えられる図形の）全選択で、作成途中の図形は破棄される。 | 消す:ソース | `js/main.js` `ensureSelectMode`・`js/main.js` `applyMode`（JSDoc） |  |  |
| A3-2256 | 808「**スポイト（`I`・左のツールバーの💉）**：待ち受けの持ち主は`edit/StyleEyedropper`」 | 待ち受けの持ち主は StyleEyedropper（待ち受けか否かの真偽値と変更の通知だけ。作業データ・履歴・VectorModel に入れない）。 | 消す:ソース | `js/edit/StyleEyedropper.js` `StyleEyedropper`（クラスのJSDoc「状態」） |  |  |
| A3-2257 | 808「経路：`I`・ボタン → `main.js`の`startEyedropper()`」 | I・ボタン → startEyedropper()（ensureSelectMode() → styleEyedropper.start()。同一経路。すでに待ち受けなら何も変わらない）。 | 消す:ソース | `js/main.js` `startEyedropper`（JSDoc） |  |  |
| A3-2258 | 808「クリック → `InputTracker`（3.）→ 注入された`pickShape`」 | クリック → InputTracker → 注入された pickShape → StyleEyedropper.pickFrom(shapeId) → 注入された applyStyle（shapeStyleEditor.applyStyle(sampleStyleFromShape(shape))）→ stop()。図形が無い id では何もせず続く。 | 消す:ソース | `js/edit/StyleEyedropper.js` `StyleEyedropper.pickFrom`・`js/main.js`（styleEyedropper 生成のコメント） |  |  |
| A3-2259 | 808「`Esc`は`styleEyedropper.cancelPicking(fallback)`」 | Esc は cancelPicking(fallback)：待ち受け中なら待ち受けだけをやめて true、でなければ fallback（inputTracker.cancelDraftOrClearSelection()）の結果。 | 消す:ソース | `js/edit/StyleEyedropper.js` `StyleEyedropper.cancelPicking` |  |  |
| A3-2260 | 808「`applyMode`は必ず`styleEyedropper.stop()`を呼ぶ」 | applyMode は必ず styleEyedropper.stop() を呼ぶ。 | 消す:ソース | `js/main.js` `applyMode`（JSDoc） |  |  |
| A3-2261 | 808「通知 → `syncToolPalette`（押し込みは`resolveActiveTool」 | 待ち受けの通知 → syncToolPalette。押し込みは resolveActiveTool(モード, 図形種別, 待ち受け中か) で、待ち受け中は操作モードによらずスポイトが押し込み。 | 消す:ソース | `js/core/ToolRules.js` `resolveActiveTool`・`js/main.js`（styleEyedropper.onChange(syncToolPalette) のコメント） | 19_ToolRules.md:7 |  |
| A3-2262 | 808「`applyMode`中の待ち受け終了では`stop()`の通知と`applyMode`末尾で」 | applyMode 中の待ち受け終了では syncToolPalette が2回呼ばれ得るが同じ結果で害はない。 | 消す:ソース | `js/main.js` `applyMode`（JSDoc） |  |  |
| A3-2263 | 808「**4つ目の操作モードにしない**：操作モードを切り替えると選択集合が解除され」 | スポイトを4つ目の操作モードにしない理由：操作モードを切り替えると選択集合が解除され（setMode は無条件にクリア）、取り込んだスタイルを反映できない。選択を保ったまま別のモードにすると、不変条件「選択集合は選択モード・頂点の選択モード以外では空」が崩れる。 | 移す:JSDoc | `js/edit/StyleEyedropper.js` `StyleEyedropper` |  |  |
| A3-2264 | 808「待ち受けは操作モード（`OperationMode`・`setMode`・不変条件」 | 待ち受けは操作モードに入れず選択モードのまま StyleEyedropper が持つ。InputTracker は照会 isPickingShape と pickShape の呼び出しで関わるだけ。選択集合・ホバーの強調は待ち受け中も保たれ、取り込み後は選択の状態のまま元の図形のツールへは戻らない。 | 移す:JSDoc | `js/edit/StyleEyedropper.js` `StyleEyedropper` |  |  |
| A3-2265 | 809「**複合パスのスタイルを拾う**（Phase 12-04。31.）」 | 見出しの Phase 番号。 | 消す:経緯 |  |  |  |
| A3-2266 | 809「`StyleEyedropper`の省ける依存`getCompoundPaths`（既定`() => []`）で」 | StyleEyedropper は省ける依存 getCompoundPaths（既定 () => []）で、pickFrom が手本を CompoundPathRules.findCompoundOf で引き、複合パスの中の図形なら { ...compound.style }（線の色・太さ・塗りの色の3つとも。塗りは isFillable を問わない）を取り込む。main.js が model.getCompoundPaths() を注入する。 | 消す:ソース | `js/edit/StyleEyedropper.js` `StyleEyedropper.pickFrom`・`js/edit/StyleEyedropper.js` `StyleEyedropper`（constructor の getCompoundPaths）・`js/main.js`（styleEyedropper の生成（コード）） | 69_CompoundPathRules.md:12 |  |
| A3-2267 | 809「入っていなければ今までどおり`sampleStyleFromShape(shape)`」 | 入っていなければ今までどおり sampleStyleFromShape(shape)（過去との比較）。 | 消す:経緯 |  |  |  |
| A3-2268 | 809「当てる側は13.の読み替えと同じ（`ShapeStyleEditor.applyStyle`）」 | 当てる側は ShapeStyleEditor.applyStyle（複合パスの中の図形は一番下の図形へ読み替える）。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` 先頭の責務定義 |  |  |
| A3-2269 | 810「**待ち受けが続く／やめる操作**：やめる＝`Esc`（待ち受けだけ。選択は残る）」 | 待ち受けをやめる操作（Esc・V・H・P・数字キー・左のツールバーのほかのボタン・applyMode を通る操作・取り込み・?dev の「JSONから復元」の成功）。復元に失敗したときは続く。 | 移す:JSDoc | `js/edit/StyleEyedropper.js` `StyleEyedropper` |  |  |
| A3-2270 | 810「続く＝取り消し・やり直し（`abortOngoingOperation`は`applyMode`ではない）」 | 待ち受けが続く操作（取り消し・やり直し・全選択・選択の反転・削除・D・表示の切り替え・複製・選択の状態での貼り付け）。 | 移す:JSDoc | `js/edit/StyleEyedropper.js` `StyleEyedropper` |  |  |
| A3-2271 | 811「**生成順の制約**：`styleEyedropper`は`inputTracker`より先に生成する」 | styleEyedropper は inputTracker より先に生成する（InputTracker のコンストラクタが #updateCursor() → isPickingShape() を呼ぶため。後に宣言すると ReferenceError）。shapeStyleEditor・clipboardController は後で宣言されるが、注入した関数が呼ばれるのは起動完了後だけ。 | 消す:ソース | `js/main.js`（styleEyedropper・inputTracker の生成のコメント） |  |  |
| A3-2272 | 812「**`Alt`の抑止**：`AltKeyGuard`（`main.js`が`KeyboardShortcuts`の後に」 | AltKeyGuard は main.js が KeyboardShortcuts の後に new AltKeyGuard() し、インスタンスを保持しない。対象・対象外はキーボード操作の節に書かれている。 | 消す:ソース | `js/main.js`（new AltKeyGuard()（コード））・`js/core/AltKeyGuard.js` `AltKeyGuard`（クラスのJSDoc） | PROJECT_ARCHITECTURE.md:565 |  |
| A3-2273 | 813「**一覧での選択**（Phase 11-02。28.）：行の押下は`ItemListRules.resolveRowPressAction`の結果で」 | 行の押下は resolveRowPressAction の結果で、選択・頂点の選択は select、キャンバス移動・スポイトの待ち受け中は switchAndSelect（selectTool(OperationMode.SELECT) の後、修飾キーによらずふつうのクリックとして選ぶ）、図形作成・ドラッグ中・ロック中は none。 | 消す:ソース | `js/core/ItemListRules.js` `resolveRowPressAction`（コード） |  |  |
| A3-2274 | 813「**一覧での選択**（Phase 11-02。28.）」 | 見出しの Phase 番号。 | 消す:経緯 |  |  |  |
| A3-2275 | 813「（ツール・選択・引いている途中の線に触れない」 | none のとき、ツール・選択・引いている途中の線に触れない。 | 移す:JSDoc | `js/wiring/ItemListWiring.js` `ItemListWiring` |  |  |
| A3-2276 | 813「図形作成のクリックだけは別の判定`canSetInsertTargetByRow`で描き込む先を変える」 | 図形作成のクリックだけは別の判定 canSetInsertTargetByRow で描き込む先を変える。 | 消す:ソース | `js/core/ItemListRules.js` `canSetInsertTargetByRow` |  |  |
| A3-2277 | 813「Phase 11-03。28.」 | 描き込む先の判定を足した Phase 番号。 | 消す:経緯 |  |  |  |
| A3-2278 | 813「次の選択は`ListSelectionRules`（`Ctrl`は`SelectionRules.resolveClickSelection`の追加・解除」 | 次の選択は ListSelectionRules（Ctrl は SelectionRules.resolveClickSelection の追加・解除、Shift は起点からの範囲）。 | 消す:ソース | `js/core/ListSelectionRules.js` 先頭の責務定義 | 49_ListSelectionRules.md:1 |  |
| A3-2279 | 813「選択の変化は記録しない」 | 一覧での選択の変化は記録しない。 | 消す:ソース | `js/wiring/ItemListWiring.js`（JSDoc「選択の変化は記録しない」） |  |  |
| A3-2280 | 813「Phase 11-04aで、フォルダの行を含む次の選択は」 | フォルダの行を含む次の選択は ListSelectionRules.resolveRowClickSelection が決め（Ctrl で足すときは押した行の中身の図形とフォルダを足し、外すときは押した行の中身の図形を外してフォルダの選択から押した行・中のフォルダ・上のフォルダも外す）、setSelectionByUser(ids, { groupIds, keepsCollapsed: true }) で渡す（閉じたフォルダを開かない）。 | 消す:ソース | `js/core/ListSelectionRules.js` `resolveRowClickSelection`・`js/core/VectorModel.js` `setSelection`（keepsCollapsed） |  |  |
| A3-2281 | 813「Phase 11-04aで」 | フォルダの行を含む選択を足した Phase 番号。 | 消す:経緯 |  |  |  |
| A3-2282 | 813「**フォルダを選ぶ・まとめる・解除するキー`Ctrl`+`G`・`Ctrl`+`Shift`+`G`と、削除の受理は3章3.・14.**」 | フォルダを選ぶ・まとめる・解除するキーと削除の受理は別の節に書かれている（キー Ctrl+G・Ctrl+Shift+G）。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（KeyG の行（コード）） | PROJECT_ARCHITECTURE.md:768 |  |
| A3-2283 | 813「フォルダの行を押しても、キャンバス移動・スポイトのときは`switchAndSelect`のまま」 | フォルダの行を押しても、キャンバス移動・スポイトのときは switchAndSelect（V へ切り替えてからふつうのクリック）、図形を描くツールではそのフォルダの中が描き込む先になる（canSetInsertTargetByRow → setInsertTarget(フォルダのid)＝inside）。 | 消す:ソース | `js/core/ItemListRules.js` `canSetInsertTargetByRow`・`js/wiring/ItemListWiring.js`（setInsertTarget（コード）） |  |  |
| A3-2284 | 813「Phase 11-04bで、それまでの「何も起きない」から変えた」 | フォルダの行を描き込む先にした Phase と、それまでの「何も起きない」との比較。 | 消す:経緯 |  |  |  |
| A3-2285 | 814「**やらないこと**：1章「存在しないもの」のとおり。」 | やらないことは1章「存在しないもの」を指す参照の文。 | 保留 | 資料の別の節を指すだけの文で、冒頭の記載基準（残す:冒頭）に当たらず、消してよいかも決められないため（参照先の1章は書き直し後の構成による） |  |  |
| A3-2286 | 815「**全選択・反転・スポイト・複製**（Phase 11-05）：`Ctrl`+`A`（`selectAll`）は」 | Ctrl+A（selectAll）は getEditableShapes() の id を選ぶ。 | 消す:ソース | `js/core/InputTracker.js` `InputTracker.selectAll`（getEditableShapes（コード）） |  |  |
| A3-2287 | 815「**全選択・反転・スポイト・複製**（Phase 11-05）」 | 見出しの Phase 番号。 | 消す:経緯 |  |  |  |
| A3-2288 | 815「`Ctrl`+`I`は変えられる図形のidを第1引数に渡す」 | Ctrl+I は変えられる図形の id を第1引数に渡す（隠れている・ロックされている図形は選ばれず、一覧で選んでいた変えられない図形は反転で選択から外れる）。 | 消す:ソース | `js/main.js` `performInvertSelection`（JSDoc） |  |  |
| A3-2289 | 815「スポイトは変えられる図形だけが手本になる（13.）」 | スポイトは変えられる図形だけが手本になる。 | 消す:ソース | `js/edit/StyleEyedropper.js` `StyleEyedropper`（クラスのJSDoc「隠れている図形・ロックされている図形は手本にならない」） |  |  |
| A3-2290 | 815「`Alt`+ドラッグの複製は変えられるものだけが写って動く（7.）」 | Alt+ドラッグの複製は変えられるものだけが写って動く。 | 消す:ソース | `js/edit/ClipboardController.js` `ClipboardController.duplicateInPlaceWithinEdit`（JSDoc「変えられるもの...だけ」） |  |  |
| A3-2291 | 815「`Ctrl`+クリックは、一覧から選んだ変えられない図形の選択を保ったまま」 | Ctrl+クリックは、一覧から選んだ変えられない図形の選択を保ったまま、当たった変えられる図形を足す・外す。 | 移す:JSDoc | `js/core/InputTracker.js` `InputTracker` |  |  |
| A3-2292 | 773「残したもの：キー`Home`/`PageUp`/`PageDown`/`End`」 | ボタンが無い今も、重なり順の変更はキー Home/PageUp/PageDown/End（KeyboardShortcuts の対応表・注入）→ main.js の performShapeOrder → ShapeOrderEditor.apply（規則 ShapeOrderRules・ShapeOrderOperation）で行う。 | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（コード。Home/PageUp/PageDown/End の行）・`js/main.js` `performShapeOrder`（JSDoc「キー（Home/PageUp/PageDown/End）の経路」）・`js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（`apply` はキーの手順）・`js/edit/ShapeOrderRules.js` `ShapeOrderOperation`（コード） | PROJECT_ARCHITECTURE.md:763 |  |
| A3-2293 | 804「`Shift`は移動だけ（頂点のハンドル・範囲選択・作成・パンには効かない。」 | Shift は移動（本体ドラッグ）に効き、頂点のハンドルには効かない。 | 消す:ソース | `js/core/InputTracker.js` `#applyLeftDragUpdate`（JSDoc「Shiftは頂点のハンドルには効かせない」:1645）・`InputTracker`（クラスのJSDoc「本体ドラッグ（MOVING_SELECTION）では、追従のたびのイベントのshiftKey…」:231） |  |  |
| A3-2294 | 787「左のツールバーのボタンも押し込みは`.active`で表し」 | 左のツールバーのボタンの押し込みは .active で表す。 | 消す:ソース | `js/palette/ToolPalette.js` `ToolPalette`（JSDoc「押し込み（.active）表示の排他制御」:2、`setActiveTool` :79-80） | PROJECT_ARCHITECTURE.md:795 |  |
| A3-2295 | 793「は従来どおりフォーカスの移動」 | 入力欄にフォーカスがある間の Tab の扱いが「従来どおり」という過去との比較。 | 消す:経緯 |  |  |  |
| A3-2296 | 793「は今までどおりブラウザのフォーカスの移動」 | Shift+Tab の扱いが「今までどおり」という過去との比較。 | 消す:経緯 |  |  |  |
