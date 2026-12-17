# RES: 作業レポート Interrupt : 一覧の行のアイコンをそろえる
* 参照元REQ: `./_log/req/261215_2342_REQ_Interrupt_List_Row_Icons.md`

## 1. 作業目的
右のパネルの列の上下の一覧で、行の右のアイコン（キャンバスの📤・🗑、図形の目・鍵）の幅・間隔・右端からの位置をそろえ、2本の縦の列に並べる。

## 2. 実装内容
* 幅20px・右の余白8pxを `:root` の `--list-row-icon-width`・`--list-row-padding-right` に置き、図形の一覧（`.item-row` の右の余白・`.item-row-state` の幅）とキャンバスの一覧（📤・🗑・行の右の余白）が同じ変数を使う。
* 📤・🗑（`.canvas-row-btn`）を幅20px・左右の余白0・枠なし・中央寄せ（flex）にし、`.tool-btn` のルールそのものは変えない。文字の大きさは `:root` の `--canvas-row-export-icon-size`(12px)・`--canvas-row-delete-icon-size`(16px) で別々に決め、📤・🗑を見分けるクラス `canvas-row-export`・`canvas-row-delete` を行（CanvasPalette）とプロジェクトの行（index.html）の両方に付けた。
* `.canvas-row`・`.canvas-project-bar` の gap を0にし、間は各部品の右の余白で決めた（名前・名前の欄・プロジェクトの名前の右8px、三角の右4px、フォルダの絵の右8px。三角・絵・名前の見え方は従来どおり）。
* `.canvas-list`・`.item-list` に `scrollbar-gutter: stable`。`.canvas-project-bar` に `overflow: hidden` と `scrollbar-gutter: stable`。
* コメントを新しい値に直した（index.html の各説明、`ItemRowRules.js` の `resolveRowIndent` の JSDoc：約15・58px・44px）。

## 3. 対象ファイル
* `./index.html` : 更新
* `./js/palette/CanvasPalette.js` : 更新（📤・🗑のクラスの追加のみ）
* `./js/core/ItemRowRules.js` : 更新（JSDocのみ）

## 4. 詳細作業内容
* **作業内容**: 
  * `node --test` 全件合格（6935）、`node tools/check-rules.js` 終了コード0。
  * ブラウザでの実測は行っていない。

### テストプレイ
* 2026-12-15、発注者がテストプレイを行い、OKの回答（テストプレイ後の修正なし）。

## 5. 開発資料の更新予定
* 該当なし

## 6. 懸念事項・要確認ポイント
* 実測は未実施。次の点を目視してほしい：
  * 【テストプレイで確かめること】1. 上の一覧の📤・🗑と下の目・鍵が2本の縦の列に並ぶ（プロジェクトの行・フォルダの行・キャンバスの行）。2. 下の一覧だけ・上の一覧だけにスクロールバーを出しても列がずれない。3. 📤(12px)・🗑(16px)の大きさが目・鍵と同じくらいか、絵が切れていないか（違えば`:root`の2つの変数を直す）。4. 右端の何も無い帯が気にならないか。5. 📤・🗑の働きと押し間違い。6. 名前のダブルクリックの欄（キャンバス・フォルダ・プロジェクト）。7. フォルダ・プロジェクトへのドラッグ移動と青い印。
  * `.canvas-project-bar` の `overflow: hidden` で、ドラッグ時の青い枠（outline、内側2px）が欠けないかも見てほしい。
  * `.canvas-row-btn` に `line-height: 1` と `display: flex` を足した（絵を真ん中に出すため）。
