# ボタンのアイコン（20×20）のスプライトJS（ファイル名の一覧）

この表のファイル名で `asset/sprite/<ファイル名>.js` を置くと、ページを読み込み直すだけで、そのボタンのアイコンがそのスプライトになります（コード・`index.html` は直さなくてよい）。

右の2つの一覧（キャンバス・図形）のアイコンは大きさが違うので、下の「一覧のアイコン（16×16）」の章を見る。

## ボタンのアイコンの描き方
*   絵は正方形 (0, 0)〜(20, 20) の中に描く（左上が原点、y は下向き）。
*   座標の 1 は画面の 1px。拡大・縮小はされず、正方形がそのままボタンの中の 20×20 に重なる。
*   色は描いたまま。ボタンの暗い地の上にそのまま出る（地は敷かない）。暗い地でも見える色で描く。
*   正方形の外に描いた所は出ない。隠した図形は書き出しに入らないので、正方形の下書きの枠に使える。
*   キャンバス名を表のファイル名にして「出力（JS）」し、`asset/sprite/` に置いてページを読み込み直す（出ないときは、ブラウザの再読み込みを強くする）。
*   同じプロジェクトにまとめて描けば、「開いているプロジェクトをzipで保存する」で一度に出せる。
*   置いていないボタンは、今のアイコンのまま。
*   キャラクターエディタの `tool-character-select`・`tool-character-pan`・`character-view-fit`・`character-view-reset` は、それぞれ `tool-select`・`tool-pan`・`view-fit`・`view-reset` と同じ絵（`index.html` の `data-sprite-icon-from` がファイル名を指す）。キャラクターエディタのパーツの欄の `character-part-aspect-lock`・`character-part-flip-horizontal`・`character-part-flip-vertical` も、それぞれ `option-size-lock`・`option-flip-horizontal`・`option-flip-vertical` と同じ絵。表には足さない。新しいファイルは要らない。
*   描けないファイル（スプライトJSでない・`draw` が無い・描く途中で失敗する）のボタンも今のまま。開発者ツールのコンソールに警告が出る。

## ボタンの一覧
| ファイル名 | 場所 | 今のアイコン | ボタン（`title`） |
| --- | --- | --- | --- |
| `tool-select` | 左のツールバー | （中身は空。今は `tool-select.js` の黒い矢印） | 選択 (V) |
| `tool-vertex` | 左のツールバー | （中身は空。今は `tool-vertex.js` の白い矢印） | 頂点の選択 (A) |
| `tool-pan` | 左のツールバー | ✋ | キャンバス移動 (H) |
| `tool-character-anchor` | 左のツールバー（キャラクターエディタ） | ⚓ | アンカー (A) |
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

# 一覧のアイコン（16×16）のスプライトJS

右の2つの一覧（キャンバス・図形）のアイコンも、この表のファイル名で `asset/sprite/<ファイル名>.js` を置くと、ページを読み込み直すだけでその絵になります（コード・`index.html` は直さなくてよい）。

## 一覧のアイコンの描き方
*   絵は正方形 (0, 0)〜(16, 16) の中に描く（左上が原点、y は下向き）。ボタンのアイコン（20×20）とは大きさが違う。
*   座標の 1 は画面の 1px。拡大・縮小はされず、正方形がそのままアイコンの場所の 16×16 に重なる。正方形の外に描いた所は出ない（隠した図形は書き出しに入らないので、正方形の下書きの枠に使える）。
*   色は描いたまま。地は敷かない（行・ボタンの地、カーソルを当てた地、押し込みの地が後ろに見える）。
*   キャンバス名を表のファイル名にして「出力（JS）」し、`asset/sprite/` に置いてページを読み込み直す（ボタンのアイコンと同じ手順）。
*   置いていないものは、今のアイコンのまま。描けないファイル（スプライトJSでない・`draw` が無い・描く途中で失敗する）も今のままで、開発者ツールのコンソールに警告が出る。
*   15個は1個ずつ独立に替わる。対になるものの片方だけ（例：`list-visible` だけ）を置くと、置いた状態だけが絵になり、もう片方は今の絵のまま。`list-folder` だけ置いても、複合パス・切り抜きのフォルダは今の絵のまま。
*   下のボタンの絵と行の頭の絵は別のファイル（`list-add-folder` などと `list-folder` など）。
*   `list-add-folder`・`list-add-canvas` は、今の「＋」と絵の両方に替わる1枚。「＋」が要るなら絵の中に描く。
*   目・鍵の4つは、描いたままの濃さで出る（今の開いた錠はうすく見せているが、置いた絵はうすくしない。うすく見せたければ絵をうすく描く）。上のフォルダから受け継いだ値のときは、エディタが半分の濃さにして下に点線を添える。
*   隠れている行の頭の絵・押せないボタンの絵も、エディタがうすくする。

## 一覧のアイコンの一覧
| ファイル名 | 出る所 | 今のアイコン |
| --- | --- | --- |
| `list-caret-open` | 開いているフォルダの行の三角（2つの一覧）・開いているパネルの見出しの三角・プロジェクトの行の名前の前の▾（いつもこの絵） | ▾ |
| `list-caret-closed` | 閉じているフォルダの行の三角（2つの一覧）・たたんだパネルの見出しの三角 | ▸ |
| `list-add-folder` | 下のボタン「フォルダを作る」（2つのパネル） | ＋とフォルダの絵 |
| `list-add-canvas` | 下のボタン「キャンバスを作る」 | ＋と紙の絵 |
| `list-compound-toggle` | 下のボタン「複合パス」 | 青いフォルダの絵（丸い穴） |
| `list-clip-toggle` | 下のボタン「切り抜き」 | 緑のフォルダの絵（鉤） |
| `list-export` | 保存（キャンバスの行・フォルダの行・プロジェクトの行） | 📤 |
| `list-delete` | 削除（同じ3種類の行） | 🗑 |
| `list-visible` | 図形の一覧の行：表示している | 開いた目 |
| `list-hidden` | 図形の一覧の行：非表示 | 閉じた目 |
| `list-unlocked` | 図形の一覧の行：ロックしていない | 開いた錠 |
| `list-locked` | 図形の一覧の行：ロックしている | 閉じた錠 |
| `list-folder` | 行の頭の絵：ふつうのフォルダ（2つの一覧） | 黄色いフォルダの絵 |
| `list-folder-compound` | 行の頭の絵：複合パスのフォルダ | 青いフォルダの絵 |
| `list-folder-clip` | 行の頭の絵：切り抜きのフォルダ | 緑のフォルダの絵 |

足す・名前を変えるときは、`js/common/core/ListIconRules.js` の `LIST_ICON_NAMES`・`index.html` の CSS の塊「一覧のアイコンの絵」・この表の3つを直す（テストが突き合わせる）。
