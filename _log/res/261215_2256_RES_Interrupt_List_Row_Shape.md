# RES: 作業レポート Interrupt : 一覧の行の形をそろえて詰める
* 参照元REQ: `./_log/req/261215_2252_REQ_Interrupt_List_Row_Shape.md`

## 1. 作業目的
右のパネルの列の2つの一覧（キャンバス・図形）の行の形をそろえ、行を低くして一度に見える行を増やす。

## 2. 実装内容
* `index.html` の `:root` に `--list-row-height: 27px`・`--list-row-font-size: 14px` を置き、2つの一覧が同じ変数を使う。`--canvas-row-height`・`--canvas-row-gap`・`--item-row-height` は削除。
* キャンバスの一覧を平らな行に：パネルの中身の余白・間・行間をなくし、`.canvas-row` を `box-sizing: border-box`・下に `--color-separator` の線・左の余白 8px＋字下げ・gap 4px（上のプロジェクトの行と📤・🗑の位置をそろえるため元のまま）に。名前のボタン（`.canvas-row-open`・`.canvas-project-name`）は枠・角丸・余白なし。図形の一覧（gap 8px）と間をそろえるため、三角は `margin-right: 0`（三角と絵の間4px）、フォルダの絵（`.canvas-row > .item-row-folder-icon`）は `margin-right: 4px`（絵と名前の間8px）。
* 図形の一覧の名前を変える欄（`.item-row-name-input`）に `height: 100%` を足し、キャンバスの側と同じく行の高さに収める。`resolveRowIndent` のJSDocの名前の幅の見積もりを直した（図形56px・フォルダ42px）。
* 行の中のボタン（`.canvas-row > .tool-btn`・`.canvas-project-bar > .tool-btn`）は上下の余白を 0 に（`.tool-btn` 自体は変えない）。
* プロジェクトの行を同じ高さ・左の余白 8px・下の線に。太字とカーソルの地は残す。
* 開いている行（`.canvas-row.current`）の行全体の地を `--color-selected-row-background` に。名前のボタンの青枠・太字・地・カーソルの地のルールは削除。`.current` は `.drop-target` より前に書き、落とし先の青を優先。名前のボタンのカーソルの地は透明に。
* 知らせ（`.canvas-notice`）に `padding: 4px 8px`、「読み込み中…」に新クラス `canvas-list-loading`（左 8px）を追加（`CanvasPalette.js`）。
* 名前の文字・名前を変える欄を `--list-row-font-size` に。`THUMBNAIL_SIZE_PX` を 22 に。
* コメントの直し：`:root` の説明、`--color-selected-row-background`、`.canvas-panel-body`（ルールごと削除し説明のみ）、`.canvas-list`、`.canvas-row.current` まわり、`resolvePanelMinHeight` の目安（キャンバス約108px・図形約114px。見積もり）、`resolveRowIndent` のサムネイル幅、`CanvasPalette.js` 先頭の変数名。

## 3. 対象ファイル
* `./index.html` : 更新
* `./js/palette/CanvasPalette.js` : 更新（先頭コメントの変数名、読み込み中の要素へクラス付与）
* `./js/core/ThumbnailRules.js` : 更新（28→22）
* `./js/core/ItemRowRules.js` : 更新（JSDoc。名前の幅の見積もり 図形56px・フォルダ42px）
* `./js/core/SidePanelLayoutRules.js` : 更新（JSDoc）
* `./test/core/ThumbnailRules.test.js`・`./test/core/ThumbnailRenderer.test.js` : 更新（期待値）

## 4. 詳細作業内容
* **作業内容**:
  * 上記のとおり。`node --test` 全件合格（6935）、`node tools/check-rules.js` 合格（終了コード0）。
  * テストの期待値：枠22・内側18（scale 1.5、バッファ22×pixelRatio、線の太さの下限 1/0.375 など）。

### テストプレイ
* 2026-12-15、発注者がテストプレイを行い、OKの回答（テストプレイ後の修正なし）。

## 5. 開発資料の更新予定
* 該当なし

## 6. 懸念事項・要確認ポイント
* 【関連する責務】と実コードの相違は気づかず。
* `.canvas-panel-body` のクラスはマークアップに残したまま、CSSのルールだけ削除した。
* 最小の高さの目安（約108px・約114px）は見積もり。
* 【テストプレイで確かめること】
  1. 2つの一覧の行が同じ高さ・文字・左端で並ぶか。Photopea と見比べて行27px・文字14px・縮小表示22pxがちょうどよいか（違えば数値を伝える）。
  2. キャンバスの行が列の幅いっぱいで、行間は細い線だけ。📤・🗑・名前の字が切れていないか。
  3. 開いているキャンバスの行と選んだ図形の行が同じ見え方で、開いているキャンバスが見分けられるか。
  4. 変更したキャンバスの`*`と斜体、長い名前の「…」。
  5. 名前のダブルクリックの欄（キャンバス・フォルダ・プロジェクト・図形）で行の高さが動かないか。
  6. フォルダ中の字下げ、行のドラッグでの移動と青い印（開いている行の上でも落とし先の青が見えるか）。
  7. 知らせの文言（読み込めないファイルを開く）が左端に張り付かないか。
  8. 縮小表示22pxで形と色が分かるか。
  9. パネルの境目のドラッグ・折りたたみ。
