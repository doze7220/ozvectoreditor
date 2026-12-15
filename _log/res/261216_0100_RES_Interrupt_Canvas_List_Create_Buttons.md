# RES: 作業レポート Interrupt : キャンバスの一覧の作成ボタンの入れ替え
* 参照元REQ: `./_log/req/261216_0022_REQ_Interrupt_Canvas_List_Create_Buttons.md`

## 1. 作業目的
キャンバスの一覧の下端の「プロジェクトを作る」をなくして「キャンバスを作る」に替え、プロジェクトの作成はプロジェクトの一覧の最後の「プロジェクト新規作成」へ移す。

## 2. 実装内容
* `CanvasPalette` に注入コールバック `onCreateCanvas` を足し（typedef・受け取り・検査・エラー文言）、下端の左のボタンを `#canvas-list-add-canvas`（`#addCanvasButton`）にして `blur()` のあと `onCreateCanvas()` を呼ぶ。`main.js` は `canvasLibrary.createCanvas()`（メニューの「新規」と同じ口）を渡すだけ。
* プロジェクトの一覧の `#renderProjectMenuItems` の最後に、`.menu-separator` と「プロジェクト新規作成」（`button.menu-item[data-action="create-project"]`。✓の欄は空、`data-project-id`・`data-node-id` なし）を足した。`#handleProjectMenuClick` は、この項目なら `disabled` でないとき閉じてから `onCreateProject()` を呼ぶ（`disabled` なら何もせず閉じない）。ロックは既存の `#isLocked`（`isManageLocked` の結果）。
* `index.html`：帯のボタンを差し替え、キャンバスの絵 `.canvas-list-add-canvas-icon`（幅11px・高さ14px・1px 線 `--color-text`・中は透明）を追加。`.canvas-row-project-icon`（と `::before`）・`--color-project-icon` は他に使う所が無いことを検索で確かめて削除。コメントを今の形に直した。
* 「＋プロジェクト」を指すコメント・テストの題名を、今の形に直した。

## 3. 対象ファイル
* `./js/palette/CanvasPalette.js` : 更新
* `./js/main.js` : 更新（`onCreateCanvas` の注入・コメント）
* `./js/core/MenuItemRules.js` : 更新（コメントのみ）
* `./js/edit/CanvasLibrary.js` : 更新（コメントのみ）
* `./index.html` : 更新
* `./test/palette/CanvasPalette.test.js` : 更新
* `./test/edit/CanvasLibrary.mark.test.js`・`./test/edit/CanvasLibrary.treeNodes.test.js` : 更新（題名のみ）

## 4. 詳細作業内容
* **作業内容**:
  * `CanvasPalette.test.js`：要素の一覧・コールバックの欠け・要素の欠け・ロック時の `disabled`・帯の `click`・プロジェクトの一覧の項目の並びを直し、「プロジェクト新規作成が最後に出る（1つだけでも）・押すと閉じてから `onCreateProject`（`onSwitchProject` は呼ばない）」「ロック中は `disabled`・押しても閉じず何も呼ばない」を追加。偽の `closest` をセレクタに応じて返すようにした。
  * `node --test`：6937件すべて合格。`node tools/check-rules.js`：終了コード0。

### テストプレイ
* 2026-12-16、発注者がテストプレイを行い、OKの回答（テストプレイ後の修正なし）。

## 5. 開発資料の更新予定
* **該当なし**

## 6. 懸念事項・要確認ポイント
* テストプレイで確かめること：
  1. 一覧の下のボタンが、左から「キャンバスを作る」「フォルダを作る」の2つで、絵の意味が分かる。
  2. 「キャンバスを作る」で、開いているキャンバスと同じ場所（プロジェクト直下・フォルダの中の両方）に「無題 n」ができて開く。「ファイル」→「新規」と同じ結果。
  3. プロジェクトの行を押すと一覧の一番下に線で区切られた「プロジェクト新規作成」が出る。押すと一覧が閉じ、新しいプロジェクトへ切り替わって「無題 1」が開く。文字の左端がプロジェクト名とそろっている。
  4. 一覧の切り替え・`Esc`・外のクリックで閉じる・プロジェクト名のダブルクリックでの名前の変更が今までどおり。
  5. 「フォルダを作る」が今までどおり動く。
* 【関連する責務】の記述と実コードの相違は無かった。
