# タスク10 の番号の一覧：core InsertTarget〜ItemTree

* 列：番号／要件／表の行き先／表の要旨／相手（要件2：番号・相手の行き先・相手の要旨）／記録の書いた先（要件2は相手の記録。`RES略号 タスク L行 → 書いた先` をすべて。` ／ ` で区切る。番号が行頭に来ない記録・補足の記録は、書いた先の代わりに `（補足）` とその行の全文）／書いた先のファイル（タスク分けに使った、最初の記録の書いた先）／相違の印／表のほかの場所
* RES略号：`02a`＝`./_log/res/261201_2107_RES_Phase14-02a_Core_Comments.md`・`02b`＝`./_log/res/261201_2254_RES_Phase14-02b_Shapes_IO_Comments.md`・`02c`＝`./_log/res/261202_1013_RES_Phase14-02c_Edit_Comments.md`・`02d`＝`./_log/res/261202_1327_RES_Phase14-02d_UI_Test_Comments.md`・`03`＝`./_log/res/261202_1727_RES_Phase14-03_Doc_Rewrite.md`
* 番号の数：52

| 番号 | 要件 | 表の行き先 | 表の要旨 | 相手 | 記録の書いた先 | 書いた先のファイル | 相違 | ほかの場所 |
| ---- | ---- | ---------- | -------- | ---- | -------------- | ------------------ | ---- | ---------- |
| `54-009` | 要件1 | 移す:JSDoc | 選んでいるまとまりが1つ以上あれば描き込む先は必ず選んでいるまとまりの一番上の行になるので、選択と食い違う状態を作れない（この理由はソースに無い） |  | 02a タスク15 L914 → `js/core/InsertTargetRules.js` `resolveNextInsertTarget` | js/core/InsertTargetRules.js |  | 03_VectorModel.md:14 |
| `54-023` | 要件1 | 移す:先頭 | 貼り付け・複製の入る場所も、描き込む先の言葉（場所）で決まるためこのファイルに置いた |  | 02a タスク15 L915 → `js/core/InsertTargetRules.js` 先頭 | js/core/InsertTargetRules.js |  |  |
| `64-016` | 要件1 | 移す:JSDoc | Alt＋ドラッグの入る場所はresolveDuplicatePlace(copyUnitIds)。変えられないまとまりがロックしたフォルダの中にあるとき複製がその中へ入って動かせなくなるのを防ぐ（写すまとまりの上のフォルダはすべて変えられるので複製は必ず変えられる）。 |  | 02a タスク15 L919 → `js/core/InsertTargetRules.js` `resolveDuplicatePlace`（呼び出し元は `js/` 全体の検索で `ClipboardController` の `duplicate`・`duplicateInPlaceWithinEdit` を確認） | js/core/InsertTargetRules.js |  |  |
| `A1-927` | 要件1 | 移す:JSDoc | 描き込む先を隠したフォルダ・ロックしたフォルダの外へずらすこと・描けないことの知らせは無い |  | 02a タスク15 L924 → `js/core/InsertTargetRules.js` `resolveNextInsertTarget` | js/core/InsertTargetRules.js |  |  |
| `A2-091` | 要件1 | 移す:JSDoc | 描き込む先は隠した・ロックしたフォルダの中でも変えず、描いた・貼り付けた図形は入ったとたんに隠れる・ロックされる |  | 02a タスク15 L927 → `js/core/InsertTargetRules.js` `resolveNextInsertTarget` | js/core/InsertTargetRules.js |  |  |
| `A2-1082` | 要件1 | 移す:JSDoc | 選んでいるまとまりが1つ以上あれば描き込む先は必ず「選んでいる一番上のもの」で決まり、選択・図形一式と食い違う状態を作れない。 |  | 02a タスク15 L928 → `js/core/InsertTargetRules.js` `resolveNextInsertTarget`（`54-009` と同じ文） | js/core/InsertTargetRules.js |  |  |
| `A3-4693` | 要件1 | 移す:JSDoc | いちばん下の行を切り取って貼り付ける（いちばん下に描いた図形を取り消して描き直すのも同じ）と、描き込む先がいちばん外側の一番下（bottom・idがnull）になり、元のいちばん下へ入る。 |  | 02a タスク15 L929 → `js/core/InsertTargetRules.js` `resolveNextInsertTarget` | js/core/InsertTargetRules.js |  |  |
| `A3-4695` | 要件1 | 移す:JSDoc | やり直しでは、図形の選択が戻らない限り描き込む先は動かない（描いた図形をやり直しても、その図形にはならない）。 |  | 02a タスク15 L930 → `js/core/InsertTargetRules.js` `resolveNextInsertTarget` | js/core/InsertTargetRules.js |  |  |
| `10-008` | 要件1 | 移す:JSDoc | 名前は図形データの type で決まるため、曲線のツールで点を2つだけ打って終えた線（type は line）は「直線 n」になる（curve の create が path を返す件とは別） |  | 02a タスク15 L908 → `js/core/ItemAttributeRules.js` `labelOf` | js/core/ItemAttributeRules.js |  |  |
| `47-011` | 要件1 | 移す:JSDoc | 名前を整えるのを番号を数えるより先に行う理由：整えて初めて自動の名前の形になる名前も数えるため |  | 02a タスク15 L910 → `js/core/ItemAttributeRules.js` `resolveItems` | js/core/ItemAttributeRules.js |  |  |
| `47-032` | 要件1 | 移す:JSDoc | `ItemTreeRules` は図形のプロパティを読まない責務のため、図形の id で探す処理は `ItemAttributeRules` に置く |  | 02a タスク15 L911 → `js/core/ItemAttributeRules.js` `applyItemRename` | js/core/ItemAttributeRules.js |  |  |
| `47-044` | 要件1 | 移す:先頭 | `VectorModel`・作業データ形式・図形固有のプロパティ名を知らない |  | 02a タスク15 L913 → `js/core/ItemAttributeRules.js` 先頭 | js/core/ItemAttributeRules.js |  |  |
| `A2-068` | 要件1 | 移す:JSDoc | 番号は図形の`type`ではなく名前の文字列から数える（種別が変わった「直線 2」も直線の番号に数える。フォルダの名前も数える）。重複は許す |  | 02a タスク15 L926 → `js/core/ItemAttributeRules.js` `resolveItems` | js/core/ItemAttributeRules.js |  |  |
| `A3-2275` | 要件1 | 移す:JSDoc | none のとき、ツール・選択・引いている途中の線に触れない。 |  | 02d タスク3 L410 → 書かなかった（理由：すでに書いてあった（`js/core/ItemListRules.js` `ROW_PRESS_ACTION.NONE`「ツール・選択・引いている途中の線に触れない」）） | js/core/ItemListRules.js |  |  |
| `48-013` | 要件1 | 移す:JSDoc | noneはこの規則の結果として何もしない（ツール・選択・引いている途中の線に触れない） |  | 02a タスク16 L937 → `js/core/ItemListRules.js` `ROW_PRESS_ACTION` | js/core/ItemListRules.js |  |  |
| `48-015` | 要件1 | 移す:JSDoc | loadingは起動時だけ真・キャンバスの切り替え中はbusyが真・名前の変更や削除の間もbusyで操作を受け付けない・切り替えと区別する照会は無い |  | 02a タスク16 L938 → `js/core/ItemListRules.js` `isListLocked` | js/core/ItemListRules.js |  |  |
| `48-022` | 要件1 | 移す:JSDoc | recordがある理由（カーソルがキャンバスの外へ出てもホバーが消えないため、キャンバスで出たホバーの図形の行に最初に乗ることがあり、その行から外れたときにも消えるようにする） |  | 02a タスク16 L939 → `js/core/ItemListRules.js` `ROW_HOVER_ACTION` | js/core/ItemListRules.js |  |  |
| `48-026` | 要件1 | 移す:JSDoc | 修飾キー付きのダブルクリックで始めない理由（2回のクリックが追加・解除／範囲選択の操作であるため） |  | 02a タスク16 L940 → `js/core/ItemListRules.js` `canStartNameEdit` | js/core/ItemListRules.js |  |  |
| `48-042` | 要件1 | 移す:JSDoc | canStartRowDragはフォルダのある絵でも行のドラッグを始める |  | 02a タスク16 L941 → `js/core/ItemListRules.js` `canStartRowDrag` | js/core/ItemListRules.js |  |  |
| `48-051` | 要件1 | 移す:JSDoc | 選んでいるフォルダの中の行はまとまりの1つではないため真になり、その行だけが選ばれる |  | 02a タスク16 L942 → `js/core/ItemListRules.js` `shouldSelectPressedRow` | js/core/ItemListRules.js |  |  |
| `48-061` | 要件1 | 移す:JSDoc | isLocked（一覧のロック中）はアイテムのlockedとは別のもの |  | 02a タスク16 L943 → `js/core/ItemListRules.js` `isListLocked`（表の移し先：`resolveStateIconAction`。「ロック中」とアイテムの`locked`の区別は `63-025` と同じ事実のため `isListLocked` の1か所に書いた） | js/core/ItemListRules.js |  |  |
| `48-072` | 要件1 | 移す:先頭 | 行の操作の判定をwiring/にもpalette/にも置けず、node --testで確かめるため、状態を持たない関数としてcore/に置いた理由 |  | 02a タスク16 L944 → `js/core/ItemListRules.js` 先頭 | js/core/ItemListRules.js |  |  |
| `61-037` | 要件1 | 移す:JSDoc | フォルダの行のホバー：resolveRowHoverのqueryExistsは図形だけを見るのでフォルダのidでは偽になり、規則はclearを返す。 |  | 02a タスク16 L948 → `js/core/ItemListRules.js` `resolveRowHover` | js/core/ItemListRules.js |  |  |
| `63-025` | 要件1 | 移す:JSDoc | 「一覧のロック中」（isListLocked＝読み込み中・キャンバスの切り替え中の操作を止める）は表示・ロックの「ロック」とは別の言葉で、混同しない。 |  | 02a タスク16 L952 → `js/core/ItemListRules.js` `isListLocked` | js/core/ItemListRules.js |  | PROJECT_ARCHITECTURE.md:1056・48_ItemListRules.md:14 |
| `A3-5100` | 要件2 | 消す:重なる | 一覧のロック中（`isListLocked`）はキャンバスの切り替えなどの間の一覧の操作の停止で、アイテムの`locked`（鍵）とは別 | `63-025`（移す:JSDoc）「一覧のロック中」（isListLocked＝読み込み中・キャンバスの切り替え中の操作を止める）は表示・ロックの「ロック」とは別の言葉で、混同しない。 | 02a タスク16 L952 → `js/core/ItemListRules.js` `isListLocked` | js/core/ItemListRules.js |  |  |
| `A3-031` | 要件1 | 移す:JSDoc | 図形の一覧の行の操作（押す・カーソルを置く・名前の編集の開始・行のドラッグ・描くツールでの描き込む先の指定）がロックの対象で、覆いの要素は足さない |  | 02a タスク16 L953 → `js/core/ItemListRules.js` `isListLocked` | js/core/ItemListRules.js |  |  |
| `A3-2757` | 要件1 | 移す:JSDoc | 頂点の選択（A）でも行を押すとそのモードのまま図形が選ばれ、頂点が出る |  | 02a タスク16 L954 → `js/core/ItemListRules.js` `resolveRowPressAction` | js/core/ItemListRules.js |  | PROJECT_ARCHITECTURE.md:860 |
| `A3-4581` | 要件1 | 移す:JSDoc | 今のアプリはカーソルがキャンバスの外へ出てもホバーを消さないため、キャンバスで出たホバーの図形の行に最初に乗ることがあり、その行から外れたときにも消えるようrecordで記録する。 |  | 02a タスク16 L955 → `js/core/ItemListRules.js` `ROW_HOVER_ACTION`（表の移し先：`resolveRowHover`。`48-022` と同じ事実のため1か所） | js/core/ItemListRules.js |  |  |
| `A3-4625` | 要件1 | 移す:JSDoc | Ctrl・Shiftを押したままのダブルクリックでは名前の編集を始めない（2回のクリックが追加・解除／範囲選択であるため）。 |  | 02a タスク16 L956 → `js/core/ItemListRules.js` `canStartNameEdit`（`48-026` と同じ文） | js/core/ItemListRules.js |  |  |
| `A3-4627` | 要件1 | 移す:JSDoc | パン中を受け付けないのは、isDragging()が左ドラッグとパンを区別しないため。 |  | 02a タスク16 L957 → `js/core/ItemListRules.js` `resolveRowPressAction` | js/core/ItemListRules.js |  |  |
| `A3-4634` | 要件1 | 移す:JSDoc | switchAndSelectではスポイトの待ち受けは終わり、選択集合は空になってから選ぶ（色は取り込まれない）。 |  | 02a タスク16 L958 → `js/core/ItemListRules.js` `resolveRowPressAction` | js/core/ItemListRules.js |  |  |
| `62-018` | 要件1 | 移す:先頭 | DOM・VectorModel・図形クラス・図形種別・選択・折りたたみ・描き込む先の決まり方・操作モード・履歴を知らない。 |  | 02a タスク14 L891 → `js/core/ItemPlaceRules.js` 先頭 | js/core/ItemPlaceRules.js |  |  |
| `62-025` | 要件1 | 移す:先頭 | 入る場所の値と入れる・動かす計算を1か所に置く理由（描き込む先・行のドラッグ・作るボタン・貼り付けと複製が同じ「場所」で話す）。ItemTreeRulesは図形のプロパティを読まず、GroupTreeRulesは入れ子を動かす基本の計算を持つため、場所の計算を別のファイルに分けた。 |  | 02a タスク14 L892 → `js/core/ItemPlaceRules.js` 先頭 | js/core/ItemPlaceRules.js |  |  |
| `61-007` | 要件1 | 移す:JSDoc | buildItemRowsの計算量は図形の数×深さ。 |  | 02a タスク16 L945 → `js/core/ItemRowRules.js` `buildItemRows` | js/core/ItemRowRules.js |  |  |
| `61-012` | 要件1 | 移す:JSDoc | 名前の幅の見積もり（index.htmlのCSSの値からの計算で実測ではない。240−枠−スクロールバー−余白−サムネイル−間−字下げ72−目・鍵の帯40…≒50px、フォルダは約42px）。 |  | 02a タスク16 L946 → `js/core/ItemRowRules.js` `resolveRowIndent` | js/core/ItemRowRules.js |  |  |
| `61-030` | 要件1 | 移す:JSDoc | 内側の複合パス・閉じた／空のフォルダも、値を持てば複合パスの絵になる（効くかは絵では示さない）。 |  | 02a タスク16 L947 → `js/core/ItemRowRules.js` `ItemRow` | js/core/ItemRowRules.js |  |  |
| `61-039` | 要件1 | 移す:先頭 | 読むのは入れ子のkind・name・children・collapsed、図形のitem.shapeとitemIdOfの結果だけ。 |  | 02a タスク16 L949 → `js/core/ItemRowRules.js` `buildItemRows`（表の移し先：先頭。先頭の責務定義は3行以内のため、読むものの文は `buildItemRows` の JSDoc に書いた） | js/core/ItemRowRules.js |  |  |
| `61-044` | 要件1 | 移す:先頭 | ItemListPanel・図形のプロパティ・図形種別・操作モードを知らない。 |  | 02a タスク16 L950 → `js/core/ItemRowRules.js` `buildItemRows`（表の移し先：先頭。同上） | js/core/ItemRowRules.js |  |  |
| `61-047` | 要件1 | 移す:先頭 | 行の並び・見た目の判定をwiring/（判定を持たない）にもpalette/（何もimportしない）にも置けず、node --testで確かめるため、状態を持たない関数としてcore/に置いた。 |  | 02a タスク16 L951 → `js/core/ItemRowRules.js` 先頭 | js/core/ItemRowRules.js |  |  |
| `A3-5009` | 要件1 | 移す:JSDoc | 7段目以降も深さは行の並びだけで分かる（字下げの頭打ちで深さが隠れない） |  | 02a タスク16 L959 → `js/core/ItemRowRules.js` `resolveRowIndent` | js/core/ItemRowRules.js |  |  |
| `47-042` | 要件1 | 移す:先頭 | 表示・ロックの値は描画・当たり判定・選択・変更・端点への吸い付き・書き出し（`elements`・`bounds`）に効く |  | 02a タスク15 L912 → `js/core/ItemStateRules.js` `listItemStates`（表の移し先：`js/core/ItemStateRules.js` 先頭。効く先は置き場所の理由と同じ文にまとめ、先頭に収まらないため `listItemStates` の JSDoc へ。`ItemAttributeRules.js` 先頭には値の意味を持たないことを書いた） | js/core/ItemStateRules.js |  |  |
| `63-004` | 要件1 | 移す:JSDoc | 隠れているもの・ロックされているものの両方がキャンバスの当たり・変更の対象から外れる（一覧からは選べる）。 |  | 02a タスク15 L916 → `js/core/ItemStateRules.js` `listEditableShapes` | js/core/ItemStateRules.js |  |  |
| `63-015` | 要件1 | 移す:先頭 | DOM・VectorModel・図形クラス・図形種別・選択・折りたたみ・描き込む先・操作モード・履歴を知らない。状態を持たない。 |  | 02a タスク15 L917 → `js/core/ItemStateRules.js` 先頭 | js/core/ItemStateRules.js |  |  |
| `63-021` | 要件1 | 移す:先頭 | 表示・ロックの受け継ぎと「変えられるか」を1か所に置き、描画・当たり・変更・吸い付き・書き出し・一覧の見た目が同じ判定を使う（食い違いを作らない）。ItemTreeRules・GroupTreeRulesには値の意味を持つ計算を置けないので別のファイルに分けた。 |  | 02a タスク15 L918 → `js/core/ItemStateRules.js` `listItemStates`（表の移し先：`js/core/ItemStateRules.js` 先頭。先頭の3行に収まらないため） | js/core/ItemStateRules.js |  |  |
| `A1-928` | 要件1 | 移す:JSDoc | ロックした図形を選んだときにキャンバスに外枠や印を出すこと、位置だけ／色だけのロックは無い |  | 02a タスク15 L925 → `js/core/ItemStateRules.js` `resolveLockToggle` | js/core/ItemStateRules.js |  |  |
| `A1-1047` | 要件1 | 残す:1章 | フォルダ・一覧の規則はcore/に置く理由：判定をwiring/・palette/・main.jsへ持ち込まず、入れ子の計算・名前の規則をVectorModelとio/で二重に持たないため（io/はcore/をimportできる）。 |  | 03 タスク4 L347 → 書かなかった（理由：置く理由で、`js/core/ItemTreeRules.js:4` の先頭コメントにある） | js/core/ItemTreeRules.js |  | PROJECT_ARCHITECTURE.md:385「`io/`は`edit/`をimportしない」 |
| `46-031` | 要件1 | 移す:先頭 | `VectorModel`・図形クラス・図形種別・図形固有のプロパティ名・名前・表示・ロックの規則・作業データ形式を知らない |  | 02a タスク14 L882 → `js/core/ItemTreeRules.js` 先頭 | js/core/ItemTreeRules.js |  |  |
| `46-046` | 要件1 | 移す:先頭 | 入れ子の計算を `VectorModel` に持たせると状態を持つクラスが計算の規則まで抱え `io/`・`edit/` が同じ計算を使えないため、状態を持たない別のファイルに分け、`VectorModel` は図形の並びの状態を `#items` だけにでき、`io/` は `core/` の規則だけを import して入れ子を平らにできる |  | 02a タスク14 L883 → `js/core/ItemTreeRules.js` 先頭 | js/core/ItemTreeRules.js |  |  |
| `A1-915` | 要件1 | 移す:JSDoc | フォルダの役割のうち切り抜き・縁取り・フォルダの不透明度・フォルダのサムネイル・点の共有・入れ子の深さの制限は持たない |  | 02a タスク14 L895 → `js/core/ItemTreeRules.js` `ITEM_KIND`（入れ子の深さの制限が無いことは `A2-107` と同じ `Item` に書き、重複を避けた） | js/core/ItemTreeRules.js |  |  |
| `A2-047` | 要件1 | 移す:JSDoc | 用語：アイテムは図形の並びの1つ分。書き出しの描画要素（`elements`）と区別するためコード上でこう呼ぶ |  | 02a タスク14 L898 → `js/core/ItemTreeRules.js` `Item`（`@typedef` を複数行のコメントにした） | js/core/ItemTreeRules.js |  |  |
| `A2-065` | 要件1 | 移す:JSDoc | 素の図形も受けるのは既存の呼び方を保つため |  | 02a タスク14 L899 → `js/core/ItemTreeRules.js` `toItems`（素の図形を渡す呼び出し元：`VectorModel`・`SpriteSerializer` ほか） | js/core/ItemTreeRules.js |  |  |
| `A2-107` | 要件1 | 移す:JSDoc | 入れ子の深さの制限は設けない |  | 02a タスク14 L900 → `js/core/ItemTreeRules.js` `Item` | js/core/ItemTreeRules.js |  |  |
