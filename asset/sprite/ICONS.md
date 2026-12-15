# ボタンのアイコンのスプライトJS（ファイル名の一覧）

この表のファイル名で `asset/sprite/<ファイル名>.js` を置くと、ページを読み込み直すだけで、そのボタンのアイコンがそのスプライトになります（コード・`index.html` は直さなくてよい）。

## 描き方
*   絵は正方形 (0, 0)〜(20, 20) の中に描く（左上が原点、y は下向き）。
*   座標の 1 は画面の 1px。拡大・縮小はされず、正方形がそのままボタンの中の 20×20 に重なる。
*   色は描いたまま。ボタンの暗い地の上にそのまま出る（地は敷かない）。暗い地でも見える色で描く。
*   正方形の外に描いた所は出ない。隠した図形は書き出しに入らないので、正方形の下書きの枠に使える。
*   キャンバス名を表のファイル名にして「出力（JS）」し、`asset/sprite/` に置いてページを読み込み直す（出ないときは、ブラウザの再読み込みを強くする）。
*   同じプロジェクトにまとめて描けば、「開いているプロジェクトをzipで保存する」で一度に出せる。
*   置いていないボタンは、今のアイコンのまま。
*   描けないファイル（スプライトJSでない・`draw` が無い・描く途中で失敗する）のボタンも今のまま。開発者ツールのコンソールに警告が出る。

## ボタンの一覧
| ファイル名 | 場所 | 今のアイコン | ボタン（`title`） |
| --- | --- | --- | --- |
| `tool-select` | 左のツールバー | （中身は空。今は `tool-select.js` の黒い矢印） | 選択 (V) |
| `tool-vertex` | 左のツールバー | （中身は空。今は `tool-vertex.js` の白い矢印） | 頂点の選択 (A) |
| `tool-pan` | 左のツールバー | ✋ | キャンバス移動 (H) |
| `tool-eyedropper` | 左のツールバー | 💉 | スポイト (I) |
| `tool-fill` | 左のツールバー | 🪣 | 塗りつぶし (F) |
| `tool-gradient` | 左のツールバー | ◐ | グラデーション (G) |
| `tool-underlay` | 左のツールバー | 🖼 | 下絵 (U) |
| `tool-pen` | 左のツールバー | ✒ | ペン (P / 1) |
| `tool-freehand` | 左のツールバー | ✎ | フリーハンド (P) |
| `tool-curve` | 左のツールバー | ∿ | 曲線ツール (P / 2) |
| `tool-arc` | 左のツールバー | ◠ | 弧 (3) |
| `tool-rect` | 左のツールバー | ▭ | 矩形 (4) |
| `tool-circle` | 左のツールバー | ◯ | 円 (5) |
| `option-stroke-toggle` | オプションバー | 🖊 | 線のあり／なしを切り替え |
| `option-fill-toggle` | オプションバー | 🪣 | 塗りのあり／なしを切り替え |
| `option-fill-settings` | オプションバー | ▦ | 塗りの設定 |
| `option-stroke-settings` | オプションバー | ≡ | 線の設定 |
| `option-size-lock` | オプションバー | 🔒 | 幅と高さの比率を保つ |
| `option-flip-horizontal` | オプションバー | ⇆ | 横に反転 (Shift+H) |
| `option-flip-vertical` | オプションバー | ⇅ | 縦に反転 (Shift+V) |
| `option-align-left` | オプションバー | ⬅ | 左へそろえる |
| `option-align-horizontal-center` | オプションバー | ↔ | 左右中央へそろえる |
| `option-align-right` | オプションバー | ➡ | 右へそろえる |
| `option-align-top` | オプションバー | ⬆ | 上へそろえる |
| `option-align-vertical-center` | オプションバー | ↕ | 上下中央へそろえる |
| `option-align-bottom` | オプションバー | ⬇ | 下へそろえる |
| `option-distribute-horizontal` | オプションバー | ⋯ | 横方向に均等に並べる |
| `option-distribute-vertical` | オプションバー | ⋮ | 縦方向に均等に並べる |
| `option-split-at-vertices` | オプションバー | ✂ | 分割（頂点の選択で選んだ点で線を切り分ける） |
| `option-delete-segments` | オプションバー | ✕ | 区間を消す（頂点の選択で両端の点を選んだ区間を消す） |
| `fill-type-solid` | 塗りの設定の小パネル | ■ | 単色 |
| `fill-type-linear` | 塗りの設定の小パネル | 線 | 線形のグラデーション |
| `fill-type-radial` | 塗りの設定の小パネル | 円 | 円形のグラデーション |
| `stroke-position-inside` | 線の設定の小パネル | 内 | 内側 |
| `stroke-position-center` | 線の設定の小パネル | 中 | 中央 |
| `stroke-position-outside` | 線の設定の小パネル | 外 | 外側 |
| `stroke-cap-butt` | 線の設定の小パネル | 切 | 切り落とし |
| `stroke-cap-round` | 線の設定の小パネル | 丸 | 丸 |
| `stroke-cap-square` | 線の設定の小パネル | 四 | 四角 |
| `stroke-join-miter` | 線の設定の小パネル | 尖 | とがった角 |
| `stroke-join-round` | 線の設定の小パネル | 丸 | 丸い角 |
| `stroke-join-bevel` | 線の設定の小パネル | 面 | 面取り |
| `view-outline-toggle` | ステータスバー | ▢ | アウトライン表示 (Z) |
| `view-background-toggle` | ステータスバー | ◐ | 背景の白／黒を切り替え (X) |
| `view-grid-toggle` | ステータスバー | ▦ | グリッドの表示 (C) |
| `view-underlay-toggle` | ステータスバー | ▣ | 下絵の表示 (B) |
| `unit-snap-toggle` | ステータスバー | 🧲 | スナップ |
| `view-fit` | ステータスバー | ⛶ | 全体を画面に収める |
| `view-reset` | ステータスバー | 🎯 | 表示をリセット (Ctrl+0) |

ボタンを足す・名前を変えるときは、`index.html` のボタンの `data-sprite-icon` とこの表の両方を直す（テストが突き合わせる）。
