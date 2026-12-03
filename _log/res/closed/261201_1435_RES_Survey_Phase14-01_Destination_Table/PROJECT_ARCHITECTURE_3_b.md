# 行き先の表: PROJECT_ARCHITECTURE_3_b

* 元の資料: `./PROJECT_ARCHITECTURE.md`
* 表が覆う行の範囲: 567〜631行（本体3章 4.座標系〜7.コピー・貼り付け・複製）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| A3-501 | 567 | ワールド座標（図形データの座標）とスクリーン座標（キャンバス要素の左上が原点のCSSピクセル）の定義と、変換式 スクリーン＝ワールド×倍率＋オフセット | 消す:ソース | `js/core/ViewTransform.js` `ViewTransform`（クラスJSDoc） |  |  |
| A3-502 | 567「原点は画面の左上ではなく」 | 原点は画面の左上でなくキャンバス要素（キャンバスの領域）の左上 | 消す:ソース | `js/core/ViewTransform.js` `ViewTransform`（クラスJSDoc「スクリーン座標：キャンバス要素の左上を原点とする」） |  |  |
| A3-503 | 567「キャンバスの領域は定規（横は」 | 画面の領域の寸法の持ち主は index.html の `:root` の1か所 | 消す:重なる | A1-031 | PROJECT_ARCHITECTURE.md:23・1091 |  |
| A3-657 | 567「キャンバスの領域は定規（横は」 | キャンバスの領域は定規の分だけ狭い（`--toolbar-height`・`--ruler-size`・`--canvas-area-top`・`--canvas-area-left` の関係） | 消す:ソース | `index.html` `:root`（コード：`--canvas-area-top: calc(var(--toolbar-height) + var(--ruler-size))`・`--canvas-area-left`） | PROJECT_ARCHITECTURE.md:23・1091 |  |
| A3-504 | 567「定規の位置はキャンバスの」 | 定規の位置はキャンバスのスクリーン座標の同じ軸の値にそろえてある | 消す:ソース | `index.html` `#ruler-horizontal`（コード。`left`・`width`がキャンバスと同じ`--canvas-area-left`・`--canvas-area-width`） |  |  |
| A3-505 | 567「`ViewTransform.setVi」 | `setView`は倍率とオフセットの一括設定で、全体を画面に収めるが使う | 消す:ソース | `js/core/ViewTransform.js` `setView`、`js/wiring/DisplayWiring.js` `#fitViewToShapes` | PROJECT_ARCHITECTURE.md:785 |  |
| A3-506 | 567「`InputTracker.getScr」 | `getScreenCoordinate`が`getBoundingClientRect`で差し引くためキャンバスの領域が動いても入力の座標は変わらない。そのためキャンバスに枠線・内側の余白を付けない | 消す:ソース | `js/core/InputTracker.js` `getScreenCoordinate`、`index.html` `#editor-canvas`（枠線・余白を付けない旨のコメント） | PROJECT_ARCHITECTURE.md:753 |  |
| A3-507 | 567「キャンバスの領域は左のツールバー・縦の定」 | キャンバスの領域は左のツールバー・縦の定規と右のパネルの列の分だけ狭い。`--canvas-area-left`・`--canvas-area-width`・`--canvas-area-right`の式と、パネルを隠している間は`--vertical-ruler-left`・`--canvas-area-right`が`0px` | 消す:ソース | `index.html` `:root`（コード。変数の式と値）、`body.float-windows-hidden`の規則（コード） | PROJECT_ARCHITECTURE.md:23・1091 |  |
| A3-508 | 567「（Phase 11-02・13-01。」 | Phase 11-02・13-01で足したという時期の記録 | 消す:経緯 |  |  |  |
| A3-509 | 567「左のツールバーの出し入れでは」 | 左のツールバーの出し入れでキャンバスの左上が動いても、ビュー変換の値に触れないため、絵はキャンバスの左上からの位置を保ち画面の上で動いて見える | 移す:JSDoc | `js/wiring/DisplayWiring.js` `#syncFloatWindowVisibility` |  |  |
| A3-510 | 568 | `InputTracker`がスクリーン座標を取り、`ViewTransform.screenToWorld`でワールド座標へ逆変換して`VectorModel`・当たり判定へ渡す。パン量・ズーム中心はスクリーン座標のまま`ViewTransform`へ渡す | 消す:ソース | `js/core/InputTracker.js` `getWorldCoordinate`・`handleWheel` |  |  |
| A3-511 | 569 | `renderCurrentState()`が`viewTransform.getState()`を`CanvasManager.render()`へ渡し、`CanvasManager`がdprと合成した描画変換を毎回設定する | 消す:ソース | `js/core/CanvasManager.js`（先頭の責務定義・`render`）、`js/core/ViewTransform.js` `getState` |  |  |
| A3-512 | 570 | 5.の見出し（作業データの変換と`?dev`の復元の対象ファイル）のみ | 保留 | 見出しのみで、新しい資料の3つの章のどれにも当たらない。設計側で扱いを決める |  |  |
| A3-513 | 571「**複合パスの値（Phase 12-04」 | 複合パスの値に関する小見出しの時期（Phase 12-04。版5） | 消す:経緯 |  |  |  |
| A3-514 | 571「`DocumentSerializer`」 | `DocumentSerializer`はフォルダの要素に、複合パスのときだけ`compound: true`を`collapsed`の後・`children`の前に書く | 消す:ソース | `js/io/DocumentSerializer.js` `DocumentData`（フォルダの要素の形）・`serialize` | PROJECT_ARCHITECTURE.md:426 |  |
| A3-515 | 571「読む側は要素の値のまま持ち」 | 読む側は要素の値のまま持ち、`ItemAttributeRules.resolveItems`が`true`以外ならキーを消す | 消す:ソース | `js/core/ItemAttributeRules.js`（`resolveItems`の説明） |  |  |
| A3-516 | 571「現行版は5で」 | 現行版は5で、`migrateVersion4To5`が版4以前の作業データからフォルダの`compound`のキーを（入れ子ごと再帰で）消す | 消す:ソース | `js/io/DocumentSerializer.js` `migrateVersion4To5`・`MIGRATIONS` | PROJECT_ARCHITECTURE.md:426・15_io.md:16 |  |
| A3-517 | 572 | `DocumentSerializer`が各アイテムから作業データを組み立てる（図形の要素＝`toJSON()`に`name`・`visible`・`locked`を足したもの、フォルダの要素＝`type: 'group'`と`children`。呼び出し側は`model.getItems()`を渡す） | 消す:ソース | `js/io/DocumentSerializer.js` `DocumentData`・`serialize` |  |  |
| A3-518 | 573 | `DocumentSerializer`のデシリアライズ（`ShapeFactory.fromJSON`→各図形クラスの`fromJSON`）。`ItemAttributeRules.resolveItems`で名前等を補い、`result.items`（入れ子）と`result.shapes`（平らな図形）を返す | 消す:ソース | `js/io/DocumentSerializer.js` `deserialize`・`DeserializeResult` |  |  |
| A3-519 | 574「**`?dev`の「JSONから復元」の」 | `?dev`の復元の順序（成功時のみ中断→スポイトの待ち受けを止める→`beginEdit`→`replaceAllShapes`→`commitEdit`）と、中断を先に行う理由（ドラッグ中だった中断分を先に1件確定させるため）。失敗時はキャンバスも履歴も変えない | 消す:ソース | `js/main.js` `DevPanel` `onImport`（直前のコメント） |  |  |
| A3-520 | 574「（描き込む先は無しになる。Phase 1」 | `replaceAllShapes`で描き込む先は無しになる | 消す:ソース | `js/core/VectorModel.js` `replaceAllShapes`（`keepInsertTarget`が偽なら描き込む先を無しにする） |  |  |
| A3-521 | 574「（描き込む先は無しになる。Phase 1」 | 「Phase 11-03」という時期の記録 | 消す:経緯 |  |  |  |
| A3-522 | 575 | この順序は`?dev`の復元専用。キャンバスの切り替えは8.（履歴を消す）、貼り付け等は`ShapeInserter.insertDocument`（7.）を通る | 消す:ソース | `js/main.js` `DevPanel` `onImport`（コメント）、`js/edit/CanvasLibrary.js`（クラスJSDoc）、`js/edit/ShapeInserter.js` `insertDocument` |  |  |
| A3-523 | 576「**履歴（取り消し・やり直し）」 | 編集操作の前後の図形一式を丸ごと記録するスナップショット方式 | 消す:ソース | `js/core/HistoryManager.js` `HistoryManager`（クラスJSDoc「スナップショット方式」） | 08_HistoryManager.md:9 |  |
| A3-524 | 576「スナップショットは`{ document」 | スナップショットは`{ document, selectedIds, selectedGroupIds?, collapsedGroupIds? }` | 消す:ソース | `js/core/HistoryManager.js` `Snapshot` | 08_HistoryManager.md:9 |  |
| A3-525 | 576「（Phase 11-04aで後ろ2つを足」 | 後ろ2つを足した時期と、typedef`Snapshot`のJSDocだけが変わったという記録 | 消す:経緯 |  |  |  |
| A3-526 | 576「`HistoryManager`は中身を」 | `HistoryManager`はスナップショットの中身を解釈しない | 消す:ソース | `js/core/HistoryManager.js` `HistoryManager`（クラスJSDoc「作業データの中身を知らない」）・`Snapshot` |  |  |
| A3-527 | 576「取得・適用の実体は`edit/Snaps」 | 取得・適用の実体は`edit/SnapshotAdapter`（`HistoryManager`へ`capture`/`restore`として注入）。`capture`・`restore`が呼ぶ関数の並び（入れ子・名前・表示・ロックもスナップショットに入り、取り消し/やり直しで戻る） | 消す:ソース | `js/edit/SnapshotAdapter.js` `capture`・`restore` | PROJECT_ARCHITECTURE.md:613・08_HistoryManager.md:11 |  |
| A3-528 | 576「（Phase 11-03。描き込む先はス」 | `replaceAllShapes`の`keepInsertTarget: true`（描き込む先はスナップショットに入らず今の値を保つ） | 消す:ソース | `js/edit/SnapshotAdapter.js` `restore`（`keepInsertTarget: true`の説明） |  |  |
| A3-529 | 576「（Phase 11-03。描き込む先はス」 | 「Phase 11-03」という時期の記録 | 消す:経緯 |  |  |  |
| A3-530 | 576「**折りたたみは取り消し/やり直しの対象」 | 折りたたみは取り消し/やり直しの対象外。`document`は`withoutCollapsed`で`collapsed`を外してから`serialize`するため、前後の比較・まとめの鍵の結果は折りたたみで変わらず、開閉だけでは記録されない。復元では`restoreCollapsed`の1か所で、今あるフォルダは今の折りたたみを保ち、今無いフォルダは記録時に閉じていたかに従う | 消す:ソース | `js/edit/SnapshotAdapter.js` `capture`・`restore`、`js/core/GroupCollapseRules.js` `withoutCollapsed`・`restoreCollapsed` | PROJECT_ARCHITECTURE.md:402・615 |  |
| A3-531 | 576「（Phase 11-04a）：`docu」 | 「Phase 11-04a」という時期の記録 | 消す:経緯 |  |  |  |
| A3-532 | 576「復元の選択は`keepsCollapse」 | 復元の選択は`keepsCollapsed: true`で閉じたフォルダを開かない | 消す:ソース | `js/edit/SnapshotAdapter.js` `restore` |  |  |
| A3-533 | 576「折りたたんだフォルダの中の図形の選択が戻」 | 折りたたんだフォルダの中の図形の選択が戻ってもフォルダは開かず、一覧のフォルダの行に「見えない行の印」が出る | 消す:ソース | `js/core/ItemRowRules.js` `hiddenMark`（JSDoc。閉じているフォルダの行で中の図形・フォルダが選ばれていれば印を出す）、`js/edit/SnapshotAdapter.js` `restore`（JSDoc「復元は`keepsCollapsed: true`で行い、折りたたみを開かない」） | PROJECT_ARCHITECTURE.md:626 |  |
| A3-534 | 576「**吸い付き（結合する吸い付き・吸い付く」 | 吸い付きは座標を決めるだけで別の編集操作にならず、記録の時点（頂点のドラッグは閾値超過の`beginEdit`から`#finishLeftDrag`の`commitEdit`まで、線を引くのは終えるとき、弧・矩形・円は`commitDraft`の前後）は変わらない | 移す:JSDoc | `js/edit/EndpointSnapper.js` `EndpointSnapper`（クラスJSDoc。吸い付きは別の編集操作にならない旨） |  |  |
| A3-535 | 576「（Phase 12-03）」 | 「Phase 12-03」という時期の記録 | 消す:経緯 |  |  |  |
| A3-536 | 577「**記録の規則**」 | 変更処理を`beginEdit()`と`commitEdit()`で挟む。`model.onChange`ごとの記録はしない。後続の編集操作も挟むだけで履歴の対象になる | 残す:2章 | `js/core/HistoryManager.js` `HistoryManager` `beginEdit`・`commitEdit`（記録は呼び出し側が挟む） |  |  |
| A3-537 | 577「前後の作業データ部分の`JSON.str」 | 前後の作業データ部分の`JSON.stringify`が一致する場合は記録せず、やり直しの履歴も破棄しない（選択集合は比較しない） | 消す:ソース | `js/core/HistoryManager.js` `commitEdit` |  |  |
| A3-538 | 578「**複合パスの切り替え**」 | 複合パスの切り替えの小見出しの時期（Phase 12-04。31.） | 消す:経緯 |  |  |  |
| A3-539 | 578「1回の切り替えが1件の編集操作」 | `CompoundPathEditor.toggle`が`beginEdit`→`model.setGroupCompound`→`commitEdit`で1件の編集操作（取り消し1回で戻る）。`resolveCompoundToggle`が`null`なら`beginEdit`も呼ばず`false` | 消す:ソース | `js/edit/CompoundPathEditor.js` `toggle`（JSDocとコード） |  |  |
| A3-540 | 578「切り替え・戻し・中への出し入れで図形のス」 | 切り替え・戻し・中への出し入れで図形のスタイル（`strokeColor`・`strokeWidth`・`fillColor`）は書き換えない | 移す:JSDoc | `js/edit/CompoundPathEditor.js` `toggle` |  |  |
| A3-541 | 579 | 「記録する操作と時点」の見出しのみ | 保留 | 見出しのみで、新しい資料の3つの章のどれにも当たらない。設計側で扱いを決める |  |  |
| A3-542 | 580「図形の作成：`InputTracker.」 | `DRAWING`確定時の`model.commitDraft({ atInsertTarget: true })`の前後が1件。直線・曲線のツールの終え方ごとの1件（吸い付きなし・始点で閉じる、描き足し・つながり・既存の線を閉じる）。何も起きない場合・点を打つ・最後の点を消すは記録しない | 消す:ソース | `js/core/InputTracker.js` `handleClick`（`commitDraft`の前後の説明）、`js/edit/EndpointSnapper.js` `commitDrawnLine` |  |  |
| A3-543 | 580「（描き込む先の場所へ入る。Phase 1」 | 「Phase 11-03」「Phase 11-04bで3つの形へ」という時期の記録 | 消す:経緯 |  |  |  |
| A3-544 | 581「削除（メニューの「削除」 | 削除・切り取りは`InputTracker.deleteSelection()`の受理時（`hasRemovableSelection()`が真）に、注入された`GroupEditor.removeSelection()`が`resolveRemoval`で消えるものを求め`beginEdit`→`rearrangeItems`→`commitEdit`で挟む。`InputTracker`は記録先を呼ばない。まとまりが無い・消えるものが無ければ`beginEdit`も呼ばない | 消す:ソース | `js/core/InputTracker.js` `deleteSelection`、`js/edit/GroupEditor.js` `removeSelection`、`js/core/RemovalRules.js` `resolveRemoval` | PROJECT_ARCHITECTURE.md:621 |  |
| A3-545 | 581「頂点の選択のときの`Delete`」 | 頂点の選択のときの`Delete`/`Backspace`・メニューの「削除」はこの経路を通らず点の削除へ振り分けられる。`model.deleteShapes`は点の削除・分割・区間の削除で図形ごと消えるときだけ呼ぶ | 消す:ソース | `js/core/InputTracker.js` `deleteSelectionOrVertices`、`js/edit/PathVertexEditor.js` `removeSelectedVertices`、`js/edit/PathSplitEditor.js`（クラスJSDoc） |  |  |
| A3-546 | 581「Phase 11-05。3章3.」 | 「Phase 11-05」という時期の記録 | 消す:経緯 |  |  |  |
| A3-547 | 581「（Phase 12-01。`PathVe」 | 「Phase 12-01」「Phase 12-02」という時期の記録 | 消す:経緯 |  |  |  |
| A3-548 | 582「フォルダをまとめる・解除・空のフォルダを」 | `groupSelection`・`ungroupSelection`・`addEmptyGroup`がそれぞれ`beginEdit`→`model.rearrangeItems`→`commitEdit`の1件（鍵なし）。何も起きないときは`beginEdit`も呼ばず記録しない。構造が同じなら`rearrangeItems`が`false`を返し記録されない | 消す:ソース | `js/edit/GroupEditor.js` `groupSelection`・`ungroupSelection`・`addEmptyGroup` |  |  |
| A3-549 | 582「（Phase 11-04a。14.・28」 | 「Phase 11-04a」という時期の記録 | 消す:経緯 |  |  |  |
| A3-550 | 583「本体ドラッグによる移動、ハンドルによる変」 | 本体ドラッグによる移動・ハンドルによる変形は閾値超過時に開始し、ドラッグの終了・中断の共通後始末で確定する。中断で残った変化も1件として記録する（次の編集操作の前の状態に混ざり単独で取り消せなくなるため）。端点のハンドルを吸い付いた状態で離した場合の結合・閉じるは同じ1件の中で確定の前に行う | 消す:ソース | `js/core/InputTracker.js` `#finishLeftDrag`（JSDoc） |  |  |
| A3-551 | 584「外枠のハンドルでの拡大縮小」 | 拡大縮小は閾値超過時の`beginEdit`の後、追従のたびに`replaceShapesKeepingIds`で差し替え、離したときの`commitEdit`で1件。中断では引き始めのインスタンスへ戻してから`commitEdit`するため記録されない（ほかの左ドラッグと違う） | 消す:ソース | `js/core/InputTracker.js`（クラスJSDocの拡大縮小の段落）・`#onLeftDragCancel` |  |  |
| A3-552 | 584「（Phase 10-01。25.）」 | 「Phase 10-01」という時期の記録 | 消す:経緯 |  |  |  |
| A3-553 | 585「外枠の角の外側での回転」 | 回転で選択は回す前のまま。閾値以内で離したときは図形を変えず記録もしない | 移す:JSDoc | `js/core/InputTracker.js` `InputTracker`（クラスJSDocの回転の段落に、選択は回す前のままであること・閾値以内で離したときは図形を変えず記録もしないことを足す） |  |  |
| A3-554 | 585「（Phase 10-02。26.）」 | 「Phase 10-02」という時期の記録 | 消す:経緯 |  |  |  |
| A3-555 | 586「数値での幅・高さ・角度の確定と反転」 | `TransformInputEditor`の`replaceShapesKeepingIds`の前後。鍵なしの`commitEdit()`で、確定1回・反転1回が取り消し1件（選択は変わらない）。受理しない入力・押せない状態では`beginEdit`も呼ばない。前後が同じなら記録されない | 消す:ソース | `js/edit/TransformInputEditor.js`（クラスJSDoc） |  |  |
| A3-556 | 586「（Phase 10-03。27.）」 | 「Phase 10-03」という時期の記録 | 消す:経緯 |  |  |  |
| A3-557 | 587「名前の変更」 | 一覧の名前の編集の確定は`ItemRenameEditor.rename`の`beginEdit()`→`model.renameItem`→`commitEdit()`（鍵なし）。変わらないときは`beginEdit`も呼ばず記録しない。記録されるため自動保存（`historyManager.onChange`）にも乗る | 消す:ソース | `js/edit/ItemRenameEditor.js` `rename`、`js/edit/CanvasLibrary.js`（クラスJSDocの契機の説明） |  |  |
| A3-558 | 587「（Phase 11-02。一覧の名前の編」 | 「Phase 11-02」という時期の記録 | 消す:経緯 |  |  |  |
| A3-559 | 588 | `?dev`の「JSONから復元」の記録は5.の順序（574行） | 消す:ソース | `js/main.js` `DevPanel` `onImport`（コメント） | PROJECT_ARCHITECTURE.md:574 |  |
| A3-560 | 589「矢印キーでの微調整」 | 矢印キーの微調整は`NudgeEditor.nudge`で`moveShapes`または`updateVertices`の前後に挟む。動かす対象がないときは`beginEdit`も呼ばない。`commitEdit`へまとめの鍵を渡すのは`NudgeEditor.nudge`だけで、位置の数値入力は`nudgeWithoutGrouping`で鍵なし | 消す:ソース | `js/edit/NudgeEditor.js` `nudge`・`nudgeWithoutGrouping` | PROJECT_ARCHITECTURE.md:869・887 |  |
| A3-561 | 589「（Phase 08-03。19.）」 | 「Phase 08-03」「Phase 08-04」という時期の記録 | 消す:経緯 |  |  |  |
| A3-562 | 590 | 結合は`PathJoiner.join`で`model.replaceShape`の前後。結合できない選択では記録しない | 消す:ソース | `js/edit/PathJoiner.js` `join`（JSDocの処理順3.） |  |  |
| A3-563 | 591「貼り付け・複製（`Ctrl`+`V`」 | 貼り付け・複製・同じ位置に貼り付け・インポートは`ShapeInserter.insertDocument`で`addShapesWithNewIds`の前後。追加0件（`asUnits`が真ならアイテムが1つも残らないとき）では記録しない | 消す:ソース | `js/edit/ShapeInserter.js` `insertDocument` |  |  |
| A3-564 | 591「（Phase 11-04b）」 | 「Phase 11-04b」という時期の記録 | 消す:経緯 |  |  |  |
| A3-565 | 592 | `Alt`+ドラッグは閾値超過時の`beginEdit`の後に`insertDocumentWithinEdit`で複製し、移動・確定の1件になる | 消す:ソース | `js/edit/ShapeInserter.js` `insertDocumentWithinEdit`、`js/edit/ClipboardController.js` `duplicateInPlaceWithinEdit`、`js/core/InputTracker.js`（注入の補助のJSDoc） |  |  |
| A3-566 | 593 | `D`・スポイトの取り込み（`applyStyle`）は選択中の変えられる図形があるときだけ`updateShapeStyles`の前後で1件（変わらなければ記録しない） | 消す:ソース | `js/edit/ShapeStyleEditor.js` `applyStyle` |  |  |
| A3-567 | 594「整列・分布」 | 整列・分布は`ShapeAlignEditor.apply`で`moveShapesBy`の前後（鍵なし）。動く図形が無い操作では`beginEdit`も呼ばない | 消す:ソース | `js/edit/ShapeAlignEditor.js` `apply` |  |  |
| A3-568 | 594「（Phase 08-05。」 | 「Phase 08-05」という時期の記録 | 消す:経緯 |  |  |  |
| A3-569 | 595「角の切り替え」 | 角の切り替えは`PathCornerEditor.toggle`で`replaceShape`の前後（鍵なし）。変わる点が無いときは`beginEdit`も呼ばない。変わる図形が複数でも`beginEdit`／`commitEdit`の1組 | 消す:ソース | `js/edit/PathCornerEditor.js` `toggle` |  |  |
| A3-570 | 595「（Phase 09-02a。」 | 「Phase 09-02a」という時期の記録 | 消す:経緯 |  |  |  |
| A3-571 | 596「区間の切り替え」 | 区間の切り替えは`switchSegmentsToLine`／`switchSegmentsToCurve`で`replaceShape`と`setSelectedVertices`の前後（鍵なし）。変わる区間が無いときは`beginEdit`も呼ばない | 消す:ソース | `js/edit/PathCornerEditor.js` `switchSegmentsToLine`・`switchSegmentsToCurve` |  |  |
| A3-572 | 596「（Phase 09-02b。」 | 「Phase 09-02b」という時期の記録 | 消す:経緯 |  |  |  |
| A3-573 | 597「点の追加」 | 点の追加は`PathVertexEditor.insertAt`で`replaceShape`・`setSelectedVertices`の前後（鍵なし）。足せないときは`beginEdit`も呼ばない | 消す:ソース | `js/edit/PathVertexEditor.js` `insertAt` |  |  |
| A3-574 | 597「（Phase 12-01。頂点の選択での」 | 「Phase 12-01」という時期の記録 | 消す:経緯 |  |  |  |
| A3-575 | 598「点の削除」 | 点の削除は`PathVertexEditor.removeSelectedVertices`で`clearSelectedVertices`→図形ごとの`replaceShape`→図形ごと消える組があれば`deleteShapes`の前後（鍵なし。複数の図形でも1件）。計画が空なら`beginEdit`も呼ばない | 消す:ソース | `js/edit/PathVertexEditor.js` `removeSelectedVertices` |  |  |
| A3-576 | 598「取り消し・やり直しの後は頂点の選択が外れ」 | 取り消し・やり直しの後は頂点の選択が外れ、図形の選択だけが戻る（スナップショットは頂点の選択を含まない。角・区間の切り替えと同じ） | 移す:JSDoc | `js/edit/SnapshotAdapter.js` `restore`（頂点の選択を復元しない旨を足す） | PROJECT_ARCHITECTURE.md:599 |  |
| A3-577 | 598「（Phase 12-01。頂点の選択での」 | 「Phase 12-01」という時期の記録 | 消す:経緯 |  |  |  |
| A3-578 | 599「分割・区間の削除」 | 分割・区間の削除は`PathSplitEditor.splitAtSelectedVertices`／`deleteSelectedSegments`で`clearSelectedVertices`→`replaceShape`×k→`addShapesWithNewIds`×k'→`deleteShapes`→`setSelection`の前後（鍵なし・複数の図形でも1件）。計画が空なら`beginEdit`も呼ばない | 消す:ソース | `js/edit/PathSplitEditor.js`（クラスJSDoc）・`splitAtSelectedVertices`・`deleteSelectedSegments` |  |  |
| A3-579 | 599「取り消し・やり直しの後は頂点の選択が外れ」 | 取り消し・やり直しの後は頂点の選択が外れ、図形の選択だけが戻る | 消す:重なる | A3-576 | PROJECT_ARCHITECTURE.md:598 |  |
| A3-580 | 599「結合（11.）の閉じるも今の」 | 結合の閉じるも`PathJoiner.join`・`EndpointSnapper.commitDrawnLine`の1組で取り消し1回で戻る（弧1本を閉じるのも同じ） | 消す:ソース | `js/edit/PathJoiner.js` `join`、`js/edit/EndpointSnapper.js` `commitDrawnLine` |  |  |
| A3-581 | 599「結合（11.）の閉じるも今の」 | 「今の〜の1組のまま」「押せる条件は`planJoin`の結果になった」という過去の形との比較 | 消す:経緯 |  |  |  |
| A3-582 | 599「（Phase 12-02。オプションバー」 | 「Phase 12-02」という時期の記録 | 消す:経緯 |  |  |  |
| A3-583 | 600 | 重なり順の変更はキー`Home`/`PageUp`/`PageDown`/`End`で`ShapeOrderEditor.apply`が`rearrangeItems`の前後で挟む（選んでいるまとまりを単位に兄弟の並びごとに動かす）。並びが変わらない操作では`beginEdit`も呼ばず記録しない | 消す:ソース | `js/edit/ShapeOrderEditor.js` `apply` |  |  |
| A3-584 | 600「Phase 11-03でオプションバー」 | オプションバーのボタンをなくした記録と`reorderShapes`から変わった記録（Phase 11-03・11-04a） | 消す:経緯 |  |  |  |
| A3-585 | 601「一覧の行のドラッグでの出し入れ・並べ替え」 | 一覧の行のドラッグでの出し入れ・並べ替えは`ShapeOrderEditor.moveTo`で`beginEdit`→`rearrangeItems(moveItems(…))`→`commitEdit`。入れられない場所・動かすものが無い・今と同じ構造なら`beginEdit`も呼ばず記録しない。選択集合・選んでいるフォルダ・折りたたみは変えない | 消す:ソース | `js/edit/ShapeOrderEditor.js` `moveTo` |  |  |
| A3-586 | 601「（Phase 11-03。Phase 1」 | 「Phase 11-03」「Phase 11-04b」という時期の記録 | 消す:経緯 |  |  |  |
| A3-587 | 602 | オプションバーのスタイルの変更は`ShapeStyleEditor`で、ON/OFF・太さは`updateShapeStyles`の前後。色の欄はピッカー操作中は記録せず図形へ反映し、確定のときに開始時の色へ戻してから`beginEdit`→最後の色→`commitEdit`の1件（図形が入れ替わっていれば捨てる） | 消す:ソース | `js/edit/ShapeStyleEditor.js`（クラスJSDoc「ピッカー操作中の記録の方式」） |  |  |
| A3-588 | 603「**記録しない操作**」 | 記録しない操作の一覧（直前に使った値の変更・選択系・描き込む先・折りたたみ・ホバー・パン・ズーム・表示の切り替え・モード切替・コピー・出力・開く・キャンバスの切り替えなど）。折りたたみは履歴に記録せず自動保存は`onCollapsedChange`→`CanvasLibrary.requestSave()`で別に予約する | 移す:JSDoc | `js/core/HistoryManager.js` `HistoryManager`（クラスJSDoc。記録するのは`beginEdit`/`commitEdit`で挟んだ操作だけである旨に、記録しない操作の一覧を足す。折りたたみの自動保存は`js/edit/CanvasLibrary.js`クラスJSDocと`js/main.js`の`model.onCollapsedChange`が持つ） | PROJECT_ARCHITECTURE.md:576・578 |  |
| A3-589 | 603「（Phase 11-02・11-03。2」 | 「Phase 11-02・11-03」「Phase 11-04a」という時期の記録 | 消す:経緯 |  |  |  |
| A3-590 | 604「**まとめの鍵（Phase 08-03。」 | `commitEdit(groupKey)`の省略できる引数。同じ鍵で続けて記録された編集操作を新しいエントリを足さず直前の1件へ畳む（`before`は先頭のまま`after`だけ更新）。続けた矢印キーを取り消し1件にする入口で、`HistoryManager`は鍵の中身を解釈しない。位置の数値入力は渡さない | 消す:ソース | `js/core/HistoryManager.js` `commitEdit`・`HistoryManager`（クラスJSDoc）、`js/edit/NudgeEditor.js` `nudgeWithoutGrouping` | PROJECT_ARCHITECTURE.md:576・589・08_HistoryManager.md:12・13 |  |
| A3-591 | 604「（Phase 08-03。」 | 「Phase 08-03」という時期の記録 | 消す:経緯 |  |  |  |
| A3-592 | 604「まとめの区切りの判断は`HistoryM」 | まとめの区切りの判断は`HistoryManager`の中だけで完結し、呼び出し側は「まとまりが開いているか」を持たない（`beginEdit`と`commitEdit`の対を崩さないため） | 移す:JSDoc | `js/core/HistoryManager.js` `commitEdit`（呼び出し側がまとまりの状態を持たない旨を足す） |  |  |
| A3-593 | 605 | 畳む条件：鍵が空でない文字列で、直前に記録したエントリの鍵と同じで、位置＞0。覚えている鍵は直前のエントリの鍵1つだけ | 消す:ソース | `js/core/HistoryManager.js` `commitEdit` |  |  |
| A3-594 | 606 | 往復で消える：畳んだ結果`before`と`after`の作業データが同一ならエントリを取り除き位置を1つ戻して鍵を忘れる（鍵を残すと次が無関係な前のエントリへ畳まれ`after`が壊れるため） | 消す:ソース | `js/core/HistoryManager.js` `commitEdit`（コードと「鍵を残すと〜畳まれるため」のコメント） |  |  |
| A3-595 | 606「発注者の決定ではなく計画の設計判断」 | 「発注者の決定ではなく計画の設計判断」という決定の経緯の記録 | 消す:経緯 |  |  |  |
| A3-596 | 607 | 鍵を忘れる契機（`undo`・`redo`・`clear`・鍵なしまたは別の鍵での記録・往復で取り除いたとき）。不変条件：鍵を覚えている間は常に位置＝エントリ数で、畳む処理はこれに依存する。前後が同じで記録しなかった`commitEdit`は鍵を変えない | 消す:ソース | `js/core/HistoryManager.js` `#lastGroupKey`・`commitEdit`・`undo`・`redo`・`clear` |  |  |
| A3-597 | 608 | 畳んだとき・往復で取り除いたときも`onChange`を通知する（ボタンの可否と自動保存の契機のため）。戻り値は履歴に記録として残ったか | 消す:ソース | `js/core/HistoryManager.js` `commitEdit` |  |  |
| A3-598 | 608「既存の呼び出し元は戻り値を使っていない」 | 既存の呼び出し元は戻り値を使っていないという現状の記録 | 消す:経緯 |  |  |  |
| A3-599 | 609 | ショートカットとメニューの取り消し・やり直しはどちらも`main.js`の`performUndo()`／`performRedo()`を呼ぶ（`historyManager.undo()`/`redo()`を直接呼ばない）。押せる/押せないは`MenuItemRules`が`canUndo()`・`canRedo()`・作成途中の図形の有無から求める | 消す:ソース | `js/main.js` `performUndo`・`performRedo`、`js/core/MenuItemRules.js` | PROJECT_ARCHITECTURE.md:565・925・02_main.md:13 |  |
| A3-600 | 610 | 適用の流れ1.：ドラッグ中（`isDragging()`）なら不受理 | 消す:ソース | `js/main.js` `performUndo`・`performRedo`（JSDoc(1)） |  |  |
| A3-601 | 611 | 適用の流れ1b.：（取り消しのみ）`removeLastLinePoint()`が真ならそこで終了し履歴を変化させない | 消す:ソース | `js/main.js` `performUndo`（JSDoc(2)） |  |  |
| A3-602 | 612 | 適用の流れ2.：`abortOngoingOperation()`。取り消しは作成途中の図形を破棄したらそこで終了、やり直しは破棄したうえで続行（点は戻さず線を捨てる） | 消す:ソース | `js/main.js` `performUndo`・`performRedo`（JSDoc） |  |  |
| A3-603 | 613 | 適用の流れ3.：`HistoryManager.undo()`／`redo()`→注入された`restore`＝`SnapshotAdapter.restore` | 消す:ソース | `js/core/HistoryManager.js` `undo`・`redo`、`js/main.js` `historyManager`の生成（コード） |  |  |
| A3-604 | 614 | 適用の流れ4.：`deserialize`の失敗・スキップ1件以上なら`console.warn`してキャンバスを変更せず履歴の位置も動かさない | 消す:ソース | `js/edit/SnapshotAdapter.js` `restore`、`js/core/HistoryManager.js` `undo`（`restore`が`false`なら位置を動かさない） |  |  |
| A3-605 | 615 | 適用の流れ5.：`replaceAllShapes(restoreCollapsed(…), { keepInsertTarget: true })`（描き込む先は動かさず、折りたたみは今の状態を保つ） | 消す:ソース | `js/edit/SnapshotAdapter.js` `restore` |  |  |
| A3-606 | 615「（描き込む先は動かさない。Phase 1」 | 「Phase 11-03」「Phase 11-04a」という時期の記録 | 消す:経緯 |  |  |  |
| A3-607 | 616「6.  注入関数`shouldResto」 | 適用の流れ6.：`shouldRestoreSelection()`が真（実体は`main.js`の選択モード・頂点の選択モードのとき）のときのみ`setSelection(selectedIds, { groupIds, keepsCollapsed: true })`で選択を戻す。選んでいたフォルダも戻し閉じたフォルダを開かない。選んでいるまとまりが1つ以上戻れば描き込む先は規則により決まり、空なら描き込む先は残る | 消す:ソース | `js/edit/SnapshotAdapter.js` `restore`、`js/main.js` `snapshotAdapter`の生成（コメント） |  |  |
| A3-608 | 616「（Phase 11-04aで、選んでいた」 | 「Phase 08-02aで広げた」「Phase 11-04a」「Phase 11-03」「Phase 11-04b」という時期の記録 | 消す:経緯 |  |  |  |
| A3-609 | 617 | 戻り値：ドラッグ中でなければ、履歴がなくても受理（`true`）を返しブラウザ標準の動作を抑止する | 消す:ソース | `js/main.js` `performUndo`・`performRedo`（JSDocの戻り値の方針） |  |  |
| A3-610 | 618 | 適用後の選択集合は記録時点のもの（前の状態＝操作開始時、後の状態＝操作完了時。選択モード・頂点の選択モード以外では空） | 消す:ソース | `js/core/HistoryManager.js` `Snapshot`、`js/edit/SnapshotAdapter.js` `restore` |  |  |
| A3-611 | 619 | 適用時の通知：`model.onChange`（選択モードでは2回、それ以外では1回）→`historyManager.onChange`（1回） | 消す:ソース | `js/core/HistoryManager.js` `undo`・`redo`（コード。`onChange`の通知）、`js/edit/SnapshotAdapter.js` `restore`（コード。`replaceAllShapes`の通知と`setSelection`の通知） |  |  |
| A3-612 | 620 | `HistoryManager.clear()`の呼び出し元は`CanvasLibrary`の切り替え処理のみ（開く・開く（ファイル）・新規作成・削除後の切り替え・起動時の復元）。切り替えそのものは編集操作として記録しない | 消す:ソース | `js/core/HistoryManager.js` `clear`、`js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc135行・174行「切り替えは編集操作として記録しない」） | PROJECT_ARCHITECTURE.md:1014 |  |
| A3-613 | 621「**表示・ロックの切り替えと削除の記録*」 | 目・鍵・`Alt`+クリックの切り替えは`ItemStateEditor`が`beginEdit`→`setItemStates`→`commitEdit()`（鍵なし）の1件で記録する（変わらなければ記録先に触れない）。`document`は表示・ロックの値を含むため取り消し/やり直しで戻る。その行だけの表示にする前の記憶は履歴の対象外 | 消す:ソース | `js/edit/ItemStateEditor.js` `ItemStateEditor`（クラスJSDoc）・`#commit`（コード。`beginEdit`→`setItemStates`→鍵なしの`commitEdit()`）、`js/edit/SnapshotAdapter.js` `capture`（JSDoc。作業データが入れ子・名前・表示・ロックを含む） |  |  |
| A3-614 | 621「（Phase 11-05。2章「表示・ロ」 | 「Phase 11-05」という時期の記録 | 消す:経緯 |  |  |  |
| A3-615 | 621「削除（`GroupEditor.remo」 | 削除は`resolveRemoval`の結果（変えられないものは残る）に従い、消えるものが1つも無ければ`beginEdit`も呼ばず何もしない。選んでいるまとまりに変えられるものと変えられないものが混ざっていても、動かす・色・削除・切り取り・`Alt`+ドラッグの複製は変えられるものだけが働き、それぞれ1件で記録される | 消す:ソース | `js/edit/GroupEditor.js` `removeSelection`、`js/core/RemovalRules.js` `resolveRemoval` |  |  |
| A3-616 | 622「7.  **コピー・貼り付け・複製」 | `Ctrl`+`C`／`X`／`V`／`D`・`Ctrl`+`Shift`+`V`とメニューの「編集」の項目（キーと同じ注入を呼ぶ）で操作する。押せる/押せないの照会は`canCopy()`・`canCut()`・`isEmpty()`。段数・ずらし量の規則は`ClipboardController`のクラスJSDoc | 消す:ソース | `js/edit/ClipboardController.js` `canCopy`・`canCut`・`isEmpty`・`ClipboardController`（クラスJSDoc） |  |  |
| A3-617 | 623「**複合パス（Phase 12-04）*」 | 複合パスのフォルダごと写すと`compound: true`を保ったまま新しいidで入る（中のフォルダ・内側の値・空・1つも保つ）。中の図形だけを写すと普通の図形として入り、入る場所が複合パスの中ならその中で複合パスの一部になる | 移す:JSDoc | `js/edit/ClipboardController.js` `ClipboardController`（クラスJSDoc） |  |  |
| A3-618 | 623「`ClipboardController」 | 「Phase 12-04」「`ClipboardController`・`ShapeInserter`は変えていない」という時期・過去の形との比較の記録 | 消す:経緯 |  |  |  |
| A3-619 | 624 | クリップボードはアプリ内部（メモリ上）でOSのクリップボードは使わない。作業データ形式で保持し図形インスタンスを参照しない。履歴の対象外。`main.js`が1つだけ生成しキャンバスを切り替えても消えない（再読み込みで空） | 消す:ソース | `js/edit/ClipboardController.js` `ClipboardController`（クラスJSDoc「クリップボードの保持内容」） |  |  |
| A3-620 | 625「**コピー・切り取り**」 | コピー・切り取りは選んでいるまとまり（`resolveSelectedUnitIds`）を`pickItems`で入れ子のまま取り出し、`serialize`して記録する。フォルダは名前・表示・ロック・折りたたみ・入れ子・中の順番を保つ。切り取りは先に写すものを`serialize`したうえで`deleteSelection()`を呼び、受理された場合のみクリップボードを置き換える。まとまりが空なら何もせず`false`を返し`preventDefault()`しない | 消す:ソース | `js/edit/ClipboardController.js` `copy`・`cut`・`#pickSelection`（JSDoc）、`js/core/GroupSelectionRules.js` `resolveSelectedUnitIds`、`js/core/GroupTreeRules.js` `pickItems` | PROJECT_ARCHITECTURE.md:530 |  |
| A3-621 | 625「（Phase 11-04b。**フォルダ」 | 「Phase 11-04b」という時期の記録 | 消す:経緯 |  |  |  |
| A3-622 | 625「**空のフォルダだけを選んでいるとき**」 | 空のフォルダだけを選んでいるときも選んでいるまとまりがあるため、コピー・切り取り・貼り付けができる（空のフォルダが写る。切り取りはフォルダごと消える） | 移す:JSDoc | `js/edit/ClipboardController.js` `copy` |  |  |
| A3-623 | 625「Phase 11-04aでは何もしなかっ」 | 「Phase 11-04aでは何もしなかった」という過去の形との比較 | 消す:経緯 |  |  |  |
| A3-624 | 625「**自分のコピー**」 | コピー・切り取りで、写したまとまりの中のフォルダすべてのidを、その時点のキャンバスの識別値（`getCanvasId`。`main.js`が`openCanvasId`を渡す）へ作り直して`#copiedGroupIdsByCanvas`に覚える。識別値の中身は解釈せず、別のキャンバスでは自分のコピーとみなさない。クリップボードの形は変えない | 消す:ソース | `js/edit/ClipboardController.js` `ClipboardController`（クラスJSDoc「自分のコピーの見分け」）、`js/main.js` `clipboardController`の生成（コード） | PROJECT_ARCHITECTURE.md:1040・1054 |  |
| A3-625 | 626「**貼り付け・複製**」 | 貼り付けはクリップボードの内容、複製は選んでいるまとまりを`serialize`した作業データを（クリップボードを経由せず）`ShapeInserter.insertDocument(documentData, dx, dy, { place, asUnits: true })`へ渡す | 消す:ソース | `js/edit/ClipboardController.js` `paste`・`duplicate` |  |  |
| A3-626 | 626「（Phase 11-04b）」 | 「Phase 11-04b」という時期の記録 | 消す:経緯 |  |  |  |
| A3-627 | 626「追加したものは毎回新しいインスタンス」 | 追加したものは毎回新しいインスタンス・新しいid（フォルダも`group-<連番>`）で、フォルダの形のまま入り、入ったまとまりが選ばれる（選んでいるフォルダは入れた並びのいちばん外側のフォルダ。`asUnits`） | 消す:ソース | `js/core/VectorModel.js` `addShapesWithNewIds` |  |  |
| A3-628 | 626「`insertDocument`は`de」 | `insertDocument`は`result.items`を`addShapesWithNewIds`へ渡し、名前・表示・ロックは元のまま（番号を振り直さずコピー元と同じ名前になる。重複を許す） | 消す:ソース | `js/edit/ShapeInserter.js` `insertDocument`、`js/core/VectorModel.js` `addShapesWithNewIds`（(4)） |  |  |
| A3-629 | 626「**入る場所（`place`）**」 | 貼り付け・同じ位置に貼り付けは`resolvePastePlace`（描き込む先が自分のコピーのフォルダの中ならそのフォルダのすぐ上。それ以外は描き込む先。無ければ一番上）、複製・`Alt`+ドラッグは`resolveDuplicatePlace`（選んでいるまとまりの一番上のもののすぐ上） | 消す:ソース | `js/core/InsertTargetRules.js` `resolvePastePlace`・`resolveDuplicatePlace` | PROJECT_ARCHITECTURE.md:530・1040 |  |
| A3-630 | 626「**自分のコピーの判定は「描き込む先がそ」 | 自分のコピーの判定は描き込む先で行い、貼り付けの時点でフォルダが選ばれているかは見ない（フォルダをコピーして描くツールへ持ち替えて貼り付けると選択は外れているが描き込む先はフォルダの中のままで、このときも中ではなくすぐ上に入る） | 移す:JSDoc | `js/edit/ClipboardController.js` `#resolvePastePlace` |  |  |
| A3-631 | 626「**貼り付けで入ったフォルダ（入れ子の中」 | 貼り付けで入ったフォルダ（入れ子の中も）も自分のコピーに足す（続けて`Ctrl`+`V`しても貼り付けたコピーの中へ入り込まずすぐ上へ重なるため） | 消す:ソース | `js/edit/ClipboardController.js` `ClipboardController`（クラスJSDoc「自分のコピーの見分け」） |  |  |
| A3-632 | 626「**入る位置の配線**」 | `ShapeInserter`は省ける依存`insertsAtTarget`（既定偽）を持ち、`main.js`の`// 7.5.`だけが真で生成する。偽のときは`place`も無視する。真なら`addShapesWithNewIds(…, { atInsertTarget: true, place, asUnits })`で、`place`は`atInsertTarget`より優先し、無ければ描き込む先を使う。位置は選択・描き込む先を書き換える前の値で決まる | 消す:ソース | `js/edit/ShapeInserter.js` `ShapeInserter`（`insertsAtTarget`）・`insertDocument`、`js/core/VectorModel.js` `addShapesWithNewIds`、`js/main.js` `shapeInserter`の生成（コード） |  |  |
| A3-633 | 626「`insertDocument`・`in」 | `insertDocument`・`insertDocumentWithinEdit`は第4引数`{ place, asUnits }`を受け、戻り値`inserted`（追加できたか。`asUnits`が真ならアイテムが1つでも入れば真）を持ち、`ClipboardController`は成否をこれで見る | 消す:ソース | `js/edit/ShapeInserter.js` `InsertResult`・`insertDocument` |  |  |
| A3-634 | 626「貼り付け・インポートの前の`applyM」 | 貼り付け・インポートの前の`applyMode(SELECT)`は`clearSelection`を通るため描き込む先は残る | 消す:ソース | `js/core/VectorModel.js` `clearSelection`、`js/main.js` `prepareInsert`・`ensureSelectMode` |  |  |
| A3-635 | 626「名前・採番・記録の単位（1件の編集操作）」 | 「名前・採番・記録の単位・ずらし量は変えない」という過去の形との比較 | 消す:経緯 |  |  |  |
| A3-636 | 626「**インポートの後の選択は今までどおり図」 | インポートの後の選択は図形だけ（`asUnits`を使わない。入ったフォルダは選んでいる状態にならない） | 消す:ソース | `js/core/VectorModel.js` `addShapesWithNewIds`（(5)）、`js/edit/ShapeInserter.js` `insertDocument`（`asUnits`の説明） |  |  |
| A3-637 | 626「**インポートの後の選択は今までどおり図」 | 「今までどおり」という過去の形との比較 | 消す:経緯 |  |  |  |
| A3-638 | 626「折りたたんだフォルダの中へ図形が入ると」 | 折りたたんだフォルダの中へ図形が入ると、入った図形が選ばれるためフォルダは開く（一覧以外で選んだら開く規則） | 消す:ソース | `js/core/VectorModel.js` `addShapesWithNewIds`（(5)「閉じたフォルダは開く」） |  |  |
| A3-639 | 626「描く・行のドラッグ・空のフォルダだけの貼」 | 描く（作成中の図形の確定）では、描いた図形が閉じたフォルダの中に入ってもそのフォルダを開かない | 移す:JSDoc | `js/core/VectorModel.js` `commitDraft`（JSDocに、閉じたフォルダを開かないことを足す。開くのは`#applyState`の`revealIds`だけで、`commitDraft`は`revealIds`を渡さない（コード）。行のドラッグ・作るボタンは`rearrangeItems`のJSDoc「折りたたみは入れたアイテムの値のまま保ち」にある） | PROJECT_ARCHITECTURE.md:576 |  |
| A3-640 | 627 | `pasteInPlace`はクリップボードの内容をずらさず`insertDocument(documentData, 0, 0, { place, asUnits: true })`へ渡す（入る場所は貼り付けと同じ）。段数を読まず変えない。クリップボードが空なら何もしない。入ったフォルダは自分のコピーへ足す | 消す:ソース | `js/edit/ClipboardController.js` `pasteInPlace` |  |  |
| A3-641 | 628「**`Alt`+ドラッグの複製**」 | `duplicateInPlaceWithinEdit`が変えられるものを`#pickRemovable`で作業データにし、記録しない`insertDocumentWithinEdit`で同じ位置へフォルダの形のまま追加する。クリップボードの内容・段数を変えない | 消す:ソース | `js/edit/ClipboardController.js` `duplicateInPlaceWithinEdit` |  |  |
| A3-642 | 628「呼ぶのは`InputTracker`の注」 | `duplicateInPlaceWithinEdit`を呼ぶのは`InputTracker`の注入された補助だけ | 消す:ソース | `js/core/InputTracker.js`（注入の補助のJSDoc「Alt+ドラッグの閾値超過時、ドラッグの編集操作の中で呼ばれ、記録しない」）、`js/edit/ClipboardController.js` `ClipboardController`（クラスJSDoc） |  |  |
| A3-643 | 629 | `paste`・`pasteInPlace`のコールバックは共通の前処理`performPaste`を通る。クリップボードが空なら何もせずモードも切り替えない。空でなければ`ensureSelectMode()`で選択モードへ切り替えてから貼り付ける（作成途中の図形は`setMode`の強制中断で破棄。全選択・選択の反転・スポイトの開始も同じ前処理）。常に`true`を返す。選択の状態での貼り付けは`applyMode`を通らないためスポイトの待ち受けは続く | 消す:ソース | `js/main.js` `performPaste`・`ensureSelectMode`・`applyMode` | PROJECT_ARCHITECTURE.md:802・02_main.md:19 |  |
| A3-644 | 630 | `insertDocument`は進行中の入力操作の中断・モード切り替えを行わない（呼び出し側の責務） | 消す:ソース | `js/edit/ShapeInserter.js` `ShapeInserter`（クラスJSDoc「前提（呼び出し側の責務）」） |  |  |
| A3-645 | 631「**変えられるものだけを写す・消す**」 | 切り取りと`Alt`+ドラッグの複製だけが非公開の`#pickRemovable()`で`resolveRemoval`の結果（`copies`・`copyUnitIds`）を使い、`copy`・`duplicate`は`#pickSelection()`で選んでいるまとまり全部（隠れている・ロックされているものも写せ、値のまま） | 消す:ソース | `js/edit/ClipboardController.js` `#pickRemovable`・`#pickSelection`（JSDoc。`#pickSelection`が`resolveRemoval`を通さないのは（コード））・`cut`・`copy` |  |  |
| A3-646 | 631「（Phase 11-05。2章「表示・ロ」 | 「Phase 11-05」という時期の記録 | 消す:経緯 |  |  |  |
| A3-647 | 631「`resolveRemoval`は、図形」 | `resolveRemoval`は、図形は変えられれば消えて写され、変えられなければ残り写されない。フォルダは自分が変えられ残る中身が無ければ（空のフォルダを含む）フォルダごと消えて写され、それ以外は残る中身で残り、写すものがあるときだけ写す。写すものが1つも無ければ`null`で切り取りは何もしない | 消す:ソース | `js/core/RemovalRules.js` `resolveRemoval`（コード。`splitUnit`）、`js/edit/ClipboardController.js` `cut` |  |  |
| A3-648 | 631「切り取りの「自分のコピー」の見分けは」 | 切り取りの「自分のコピー」の見分けは、写した`copies`の中のフォルダ（元に残ったフォルダと同じidを含む） | 移す:JSDoc | `js/edit/ClipboardController.js` `cut` |  |  |
| A3-649 | 631「`Alt`+ドラッグの入る場所は」 | `Alt`+ドラッグの入る場所は`resolveDuplicatePlace(copyUnitIds)`（写すまとまりだけを渡す。変えられないまとまりがロックしたフォルダの中にあっても、複製がその中へ入って動かせなくなるのを防ぐ） | 移す:JSDoc | `js/edit/ClipboardController.js` `duplicateInPlaceWithinEdit` |  |  |
| A3-650 | 631「貼り付け・複製の入る場所（描き込む先）が」 | 貼り付け・複製の入る場所が隠した・ロックしたフォルダの中なら、貼り付けた図形は入ったとたんに隠れる・ロックされる（描き込む先は変えない） | 移す:JSDoc | `js/core/VectorModel.js` `addShapesWithNewIds`（JSDocに、入る場所が隠した・ロックしたフォルダの中なら入った図形も隠れる・ロックされることを足す。上から受け継ぐ計算は`js/core/ItemStateRules.js` `listItemStates`の`hiddenByAncestor`・`lockedByAncestor`） |  |  |
| A3-651 | 626「`Ctrl`+`D`で作ったフォルダは足さない」 | 複製（`Ctrl`+`D`）で作ったフォルダは自分のコピーに足さない。選んで貼り付けると、その中に入る | 移す:JSDoc | `js/edit/ClipboardController.js` `duplicate`（JSDocに、選んで貼り付けるとその中に入ることを足す） | PROJECT_ARCHITECTURE.md:626「貼り付けで入ったフォルダ（入れ子の中」 |  |
| A3-652 | 631「今までの`#pickSelection()`」 | 「今までの」という過去の形との比較 | 消す:経緯 |  |  |  |
| A3-653 | 578「選択・ホバー等）は変わらない」 | 「変わらない」という過去の形との比較 | 消す:経緯 |  |  |  |
| A3-656 | 578「記録しない操作（折りたたみ・選択・ホバー」 | 折りたたみ・選択・ホバーなどは記録しない | 消す:重なる | A3-588 | PROJECT_ARCHITECTURE.md:603 |  |
| A3-654 | 626「空のフォルダだけの貼り付け」 | 空のフォルダだけの貼り付けは、追加した図形が無いため閉じたフォルダを開かない | 消す:ソース | `js/core/VectorModel.js` `addShapesWithNewIds`（JSDoc(5)「追加した図形を含む、変わる前にあった閉じたフォルダは開く」） |  |  |
| A3-655 | 626「見えない行の印が出る」 | 閉じたフォルダの行に見えない行の印が出る | 消す:ソース | `js/core/ItemRowRules.js` `hiddenMark`（JSDoc） |  |  |
