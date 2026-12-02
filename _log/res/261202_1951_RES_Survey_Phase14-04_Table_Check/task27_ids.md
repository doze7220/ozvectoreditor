# タスク27 の番号の一覧：main.js

* 列：番号／要件／表の行き先／表の要旨／相手（要件2：番号・相手の行き先・相手の要旨）／記録の書いた先（要件2は相手の記録。`RES略号 タスク L行 → 書いた先` をすべて。` ／ ` で区切る。番号が行頭に来ない記録・補足の記録は、書いた先の代わりに `（補足）` とその行の全文）／書いた先のファイル（タスク分けに使った、最初の記録の書いた先）／相違の印／表のほかの場所
* RES略号：`02a`＝`./_log/res/261201_2107_RES_Phase14-02a_Core_Comments.md`・`02b`＝`./_log/res/261201_2254_RES_Phase14-02b_Shapes_IO_Comments.md`・`02c`＝`./_log/res/261202_1013_RES_Phase14-02c_Edit_Comments.md`・`02d`＝`./_log/res/261202_1327_RES_Phase14-02d_UI_Test_Comments.md`・`03`＝`./_log/res/261202_1727_RES_Phase14-03_Doc_Rewrite.md`
* 番号の数：24

| 番号 | 要件 | 表の行き先 | 表の要旨 | 相手 | 記録の書いた先 | 書いた先のファイル | 相違 | ほかの場所 |
| ---- | ---- | ---------- | -------- | ---- | -------------- | ------------------ | ---- | ---------- |
| `02-001` | 要件1 | 移す:先頭 | main.js はアプリのエントリポイントで、インスタンス化・依存の注入・イベントバインドと、既存モジュールのAPIを決められた順に呼ぶ連携を担う（先頭の責務定義には、イベントバインドと呼ぶ順の連携が無い） |  | 02d タスク2 L366 → `js/main.js` 先頭の責務定義 | js/main.js |  |  |
| `02-002` | 要件1 | 移す:先頭 | main.js は判定ロジック・作業データの中身の解釈を持たず、持たせる必要が生じたら別モジュールへ分離する |  | 02d タスク2 L367 → `js/main.js` 先頭の責務定義（個別の例は `DOMContentLoaded` の直前のコメント） | js/main.js |  |  |
| `02-703` | 要件1 | 移す:先頭 | main.js に操作モードの判定は無い |  | 02d タスク2 L368 → `js/main.js` `DOMContentLoaded` の直前のコメント（表の移し先：`js/main.js` 先頭（持たないもの）。範囲は「削除のための操作モードの判定は無い」に限った。`main.js` には `applyMode`・`ensureSelectMode`・`shouldRestoreSelection` など別の目的の `getMode()` の比較があり、一般に「操作モードの判定は無い」とは書けないため） | js/main.js |  |  |
| `02-704` | 要件1 | 移す:先頭 | main.js は model.deleteShapes を直接呼ばない |  | 02d タスク2 L369 → `js/main.js` `DOMContentLoaded` の直前のコメント（表の移し先：`js/main.js` 先頭（持たないもの）） | js/main.js |  |  |
| `02-749` | 要件1 | 移す:先頭 | main.js に、取り消し・やり直し・削除・結合の押せる/押せないの同期関数は無い |  | 02d タスク2 L370 → `js/main.js` `DOMContentLoaded` の直前のコメント（表の移し先：`js/main.js` 先頭（持たないもの）） | js/main.js |  |  |
| `01-040` | 要件1 | 移す:JSDoc | 絵はキャンバスの左上からの位置を保つため、領域の端が変わると画面の上では絵が左右へ動いて見える |  | 02d タスク2 L371 → `js/main.js` `resizeAndRenderViews` | js/main.js |  |  |
| `02-797` | 要件1 | 移す:JSDoc | Z・X・C でも resizeAndRenderViews が呼ばれてキー1回につき描き直しが1回増える（切り替え前の値を覚える状態は足さない） |  | 02d タスク2 L372 → `js/main.js` `resizeAndRenderViews` | js/main.js |  |  |
| `02-799` | 要件1 | 移す:JSDoc | キャンバスの左上は、右端の出し入れでは変わらない。左のツールバーの出し入れではキャンバスの左上が左のツールバーの幅44pxだけ動き、絵は画面の上で44px左右へ動いて見える |  | 02d タスク2 L373 → `js/main.js` `resizeAndRenderViews`（幅は数値でなく `index.html` の `--left-toolbar-width` を指す形） | js/main.js |  |  |
| `A3-4611` | 要件1 | 移す:JSDoc | Z・X・Cでも呼ばれて再描画が1回余分に走る（キー1回につき1回。切り替え前の値を覚える状態を足さない方を選んだ）。 |  | 02d タスク2 L374 → 書かなかった（理由：`02-797` と同じ事実。`02-797` に書いた（`js/main.js` `resizeAndRenderViews`）） | js/main.js |  |  |
| `A3-4614` | 要件1 | 移す:JSDoc | 隠す/出すでキャンバスの左上が動くため、絵は画面の上で動いて見える（32.）。 |  | 02d タスク2 L375 → 書かなかった（理由：`01-040` と同じ事実。`01-040` に書いた（`js/main.js` `resizeAndRenderViews`）） | js/main.js |  |  |
| `01-146` | 要件1 | 移す:JSDoc | `main.js` の初期化が途中で失敗すると覆いが消えない（その場合はコンソールのエラーを確認する） |  | 02d タスク2 L376 → `js/main.js` `syncLoadingCover`（「コンソールのエラーを確認する」は手順の指示なので書かず、覆いが消えない事実だけ） | js/main.js |  |  |
| `A3-023` | 要件1 | 移す:JSDoc | キーボードショートカットは読み込み中も働く |  | 02d タスク2 L377 → `js/main.js` `syncLoadingCover` | js/main.js |  |  |
| `02-691` | 要件1 | 移す:JSDoc | 起動処理中に undo()/redo() を呼ぶ変更をする場合は注意が要る |  | 02d タスク2 L379 → `js/main.js` `performUndo`（`performRedo` の既存の注意には足さず、`performUndo` に「`performRedo` を含む起動処理で呼ぶ変更をするとき」の1文） | js/main.js |  |  |
| `A3-3297` | 要件1 | 移す:JSDoc | (e) `Ctrl`+`Z`を押し続けると点が1つずつ消え、始点だけで引くのをやめた後は続くリピートで履歴の取り消しが進む |  | 02d タスク2 L380 → `js/main.js` `performUndo` | js/main.js |  |  |
| `24-022` | 要件1 | 移す:JSDoc | Ctrl の状態だけが変わった通知でも renderRulers は呼ばれるが、定規は位置から毎回描くため結果は同じ |  | 02d タスク2 L381 → `js/main.js` `renderRulers` | js/main.js |  |  |
| `A2-1027` | 要件1 | 移す:JSDoc | キャンバスのクリック・範囲選択・全選択（`Ctrl`+`A`）・選択の反転（`Ctrl`+`I`。選んでいる変えられないものは外れる）は、変えられる図形だけを対象にする。 |  | 02d タスク2 L382 → 書かなかった（理由：すでに書いてあった（`js/main.js` `performInvertSelection` の「一覧から選んだ変えられない図形は外れる」、全選択は `js/core/InputTracker.js` `selectAll`、クリックは `InputTracker` のヒット判定の JSDoc）。範囲選択は `InputTracker` のコードが `getEditableShapes()` を使うが、その JSDoc に言葉では無い。5章へ） | js/main.js |  |  |
| `A3-034` | 要件1 | 移す:JSDoc | 常時ループ（rAF）は持たない（再描画は変化の通知で同期的に行う） |  | 02d タスク2 L383 → `js/main.js` `renderCurrentState`（表の移し先どおり。`js/core/CanvasManager.js` には「常時ループを持たない」の言葉が無いことを `Grep` で確かめた） | js/main.js |  |  |
| `A3-3166` | 要件1 | 移す:JSDoc | 重なり順と同じ。ドラッグが開いている編集操作と`beginEdit`／`commitEdit`の対を崩さないため。位置の欄・スタイルのように拒まない方針とは異なる |  | 02d タスク2 L384 → `js/main.js` `performShapeAlign` | js/main.js |  |  |
| `A3-3510` | 要件1 | 移す:JSDoc | 選択・頂点の選択・頂点の移動・取り消し／やり直し・キャンバスの切り替え・モードの切り替えの追従は既存の model.onChange で行い、専用の再描画経路は無い |  | 02d タスク2 L385 → `js/main.js` `syncOptionBarCornerGroup` | js/main.js |  | PROJECT_ARCHITECTURE.md:543「機能専用の再描画・同期処理を足さない」 |
| `A3-4140` | 要件1 | 移す:JSDoc | unitSnapSettings.onChange と同じ形。キャンバスは再描画しない（基準点の印はキャンバスに出さない）。 |  | 02d タスク2 L386 → `js/main.js` `syncOptionBarSizeGroup`（「`unitSnapSettings.onChange` と同じ形」は今の形で書き、`transformInputSettings.onChange` に同期関数を登録することを述べた） | js/main.js |  |  |
| `A3-4212` | 要件1 | 移す:JSDoc | 同期はコールバックから同期関数を直接呼ばず、設定の持ち主の onChange に同期関数を登録する（設定に依存する表示が増えても配線を直さずに済む）。 |  | 02d タスク2 L387 → `js/main.js` `syncOptionBarSizeGroup`（`A3-4140` と同じ JSDoc の節に別の事実として書いた） | js/main.js |  |  |
| `A3-5064` | 要件1 | 保留 | `?dev`の復元で、違いが折りたたみだけのときは履歴に記録されず自動保存の契機にもならない（次の編集で保存される） |  | 02d タスク2 L390 → `js/main.js` `?dev` の `onImport` のコメント（表の移し先：保留。確かめ：`replaceAllShapes` は `onCollapsedChange` を通知せず、`commitEdit` は `document` が同じなら記録しないので、成り立つ） | js/main.js |  |  |
| `A3-509` | 要件1 | 移す:JSDoc | 左のツールバーの出し入れでキャンバスの左上が動いても、ビュー変換の値に触れないため、絵はキャンバスの左上からの位置を保ち画面の上で動いて見える |  | 02d タスク6 L498 → 書かなかった（理由：`01-040` と同じ事実。タスク2で `js/main.js` `resizeAndRenderViews` に書いた） | js/main.js |  |  |
| `A3-2163` | 要件1 | 移す:JSDoc | ビュー変換の値に触れないため、絵はキャンバスの左上からの位置を保ち、画面の上では左のツールバーの幅の分だけ動いて見える。 |  | 02d タスク6 L500 → 書かなかった（理由：`A3-509` と同じ事実で、`01-040` に書いた（`js/main.js` `resizeAndRenderViews`。タスク2で書いた）） | js/main.js |  |  |
