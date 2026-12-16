# RES: 作業計画・作業レポート (Interrupt) : 一覧のアイコンを自前の絵にする（`asset/sprite/` のスプライトJSを、キャンバスの一覧・図形の一覧のアイコンとして描く）
* 参照元REQ: `./_log/req/261216_1358_REQ_Interrupt_List_Sprite_Icons.md`

## 1. 作業目的
発注者がこのエディタで描いたスプライトJSを、決まった名前（`list-*.js` の15個）で `asset/sprite/` に置くだけで、ページを読み込み直すと右の2つの一覧（キャンバス・図形）のアイコンがその絵になるようにする。
*   コード・`index.html` は直さなくてよい。置いていないものは今の絵文字・記号・CSSの絵のまま。15個は1個ずつ独立に替わる。
*   あわせて、2つのパネルの下の帯のボタン5つのアイコンを、行の目・鍵のアイコンと同じ大きさに見えるように小さくする（絵を置いていないときも）。
*   変えないこと：`title`・`aria-label`・押したときの働き・押せる条件・ドラッグ・名前の変更、行の高さ27px・見出しの高さ24px・右のアイコンの列（幅20px・右の余白8px）・帯の高さ、20×20のボタンのアイコンとカーソルの絵の仕組み。
*   `list-*.js` そのものは作らない・置かない（発注者が描く）。

## 2. アーキテクチャ設計

### 全体の仕組み（REQの「有力な案」を採る）
1.  起動時に、15個のファイルを並行して読む。描けたものだけ、DOMに入れない `<canvas>` へ16×16で描いてデータURL（PNG）にする。
2.  文書の根（`<html>`）の `style` へ絵の値 `--sprite-<ファイル名>`（`url("data:…")`）を書き、その後で根へ印のクラス `has-<ファイル名>` を付ける。
3.  今のアイコンを隠して絵を背景に出すのは、`index.html` の CSS の1つの塊「一覧のアイコンの絵」だけ。行が作り直される・増える・種類や開閉が変わる・後から絵が届く、のどれにもCSSだけで追従し、読み直し・描き直しは起きない。

**案と違う所（理由）**：REQの案は「`palette/` を変えずに追従できる」としているが、フォルダの行の三角は、開・閉の違いが文字（`▾`／`▸`）にしか無く、CSS から見分けられない。そこで `CanvasPalette` と `ItemListPanel` が、三角の要素へ閉じているときだけクラス `is-collapsed` を付ける（1行ずつ。文字・`title`・働きは変えない）。パネルの見出しは今の `.side-panel.is-collapsed` で見分けられる。

### 名前と対応の持ち主（1つの事実を1か所に）
| 事実 | 持ち主 | 使う側・写し |
| --- | --- | --- |
| 読みにいくファイル名の一覧（15個） | `js/core/ListIconRules.js` の `LIST_ICON_NAMES` | `ListIconWiring` が読む。CSS・`ICONS.md` の名前の集まりが同じことをテストが確かめる |
| ファイル名 → 出る所 の対応 | `index.html` の CSS の塊「一覧のアイコンの絵」 | `asset/sprite/ICONS.md` の表は写し |
| 一辺16の値 | `index.html` の `:root` の `--list-icon-size`（元） | `ListIconRules` の `LIST_ICON_SIZE` は写し。テストが突き合わせる |
| 印のクラス名・プロパティ名の作り方 | `ListIconRules` の `toListIconClassName`・`toListIconPropertyName` | CSS は、その形（`.has-list-…`・`--sprite-list-…`）で書く。テストが突き合わせる |

`LIST_ICON_NAMES` のコメントに「どこに出るか」を書き写さない（CSSの塊を指すだけ）。

### 要件1・2: 読む・描く
**`js/core/ListIconRules.js`**（新規。状態・DOMなし。import なし）
```js
export const LIST_ICON_SIZE = 16;                       // 元は index.html の --list-icon-size
export const LIST_ICON_NAMES = Object.freeze([ /* 下の15個をこの順で */ ]);
export function toListIconClassName(name)               // 'list-export' → 'has-list-export'
export function toListIconPropertyName(name)            // 'list-export' → '--sprite-list-export'
export function toListIconImageValue(dataUrl)           // → `url("${dataUrl}")`
```
15個：`list-caret-open`・`list-caret-closed`・`list-add-folder`・`list-add-canvas`・`list-compound-toggle`・`list-clip-toggle`・`list-export`・`list-delete`・`list-visible`・`list-hidden`・`list-unlocked`・`list-locked`・`list-folder`・`list-folder-compound`・`list-folder-clip`。

**`js/wiring/ListIconWiring.js`**（新規。import は `../core/ListIconRules.js` と `../core/SpriteIconRules.js`（`pickDrawableSprite`・`computeSpriteCanvasLayout`）だけ）
*   `export function loadListIcons({ loadSpriteModule, watchDevicePixelRatio })`：起動時に1回だけ呼ぶ。`LIST_ICON_NAMES` を全部並行して読み、最後に `watchDevicePixelRatio(描き直し)` を1回呼ぶ。
*   1つのファイル：`loadSpriteModule(name)` が `null` → 何もしない（知らせない）。`pickDrawableSprite` が `null` → `console.warn` を1行出して何もしない。描く途中で例外 → `console.warn` を1行出して何もしない（描き終えてデータURLができるまで根には何も書かないので、描きかけは出ない）。
*   描く：`computeSpriteCanvasLayout(LIST_ICON_SIZE, window.devicePixelRatio)` の `pixelSize` を `<canvas>` の幅・高さに、`scale` を `ctx.setTransform(scale, 0, 0, scale, 0, 0)` に使い、`sprite.draw(ctx)` → `canvas.toDataURL('image/png')`。`bounds` は見ない。正方形の外は `<canvas>` の外なので出ない。
*   根へ書く順：`document.documentElement.style.setProperty(プロパティ名, 値)` → `classList.add(クラス名)`（逆にすると、今のアイコンが隠れて絵が無い瞬間ができる）。
*   描けたものだけ `{ name, sprite }` をモジュールの中の一覧へ控える。`devicePixelRatio` が変わったら、控えた全部を描き直してプロパティだけを書き換える（ファイルは読み直さない）。描き直しに失敗したものは `console.warn` して前の絵のまま（`ToolIconWiring` の `redrawAllIcons` と同じふるまい）。
*   何も描かれない絵（透明のまま）は、20×20のアイコンと同じく、そのまま出す（警告しない）。

**`js/main.js`**：`cursorSpriteWiring.load();` の次の行で `loadListIcons({ loadSpriteModule, watchDevicePixelRatio });` を呼ぶ（`wiring/` どうしは import しないので、`main.js` が渡す）。

### 要件1・3: 見せ方（`index.html` の CSS の塊）
*   場所：一覧のCSSの最後。`.canvas-row.drop-target { … }` の後、「キャンバスの一覧のパネルの保存・読み込みの問題（#canvas-notice）…」のコメントの前に、下の塊を1つ置く（同じ強さのルールに後勝ちさせるため、一覧のほかのルールより後）。
*   `:root` の `--list-row-icon-width` の直前に `--list-icon-size: 16px;` を足す。
*   文字のアイコンは `font-size: 0` で隠す（文字はDOMに残る。絵文字は `color` の効き方がフォントで違いうるので `color: transparent` は使わない）。
*   `background` の一括指定は使わず、`background-image` などを個別に書く（一括指定は `background-color` を消し、ボタンのカーソルを当てた地が出なくなる）。
*   CSS は次のとおり（計画時に、`index.html` の写しへ入れて Chrome で確かめた形。コメントの文は整えてよい）：

```css
/* 一覧のアイコンの絵（asset/sprite/list-*.js）。ファイル名→出る所の対応は、この塊の1か所だけに書く（asset/sprite/ICONS.md の表はその写し）。
   wiring/ListIconWiring が、読めて描けた絵ごとに、文書の根へ絵の値--sprite-<ファイル名>と印のクラスhas-<ファイル名>を書く。
   ここは、印があるときだけ今のアイコン（文字はfont-size: 0、CSSの絵は地・枠・疑似要素を消す）を隠し、絵を背景に出す。印が無ければ今のアイコンのまま。
   backgroundの一括指定は使わない（ボタンのカーソルを当てた地が消える）。一覧のほかのルールより後に置く（後勝ち）。
   アイコンを足すときに直す所：core/ListIconRulesのLIST_ICON_NAMES・この塊・ICONS.mdの表（test/core/ListIconRules.list.test.jsが突き合わせる） */
.item-row-toggle, .canvas-row-toggle, .canvas-project-caret, .side-panel-header::before,
.item-row-folder-icon, .list-footer-folder-icon, .canvas-list-add-canvas-icon, .canvas-row-btn {
    background-repeat: no-repeat;
    background-position: center;
    background-size: var(--list-icon-size) var(--list-icon-size);
}
/* 三角 */
.has-list-caret-open .item-row-toggle:not(.is-collapsed),
.has-list-caret-open .canvas-row-toggle:not(.is-collapsed),
.has-list-caret-open .canvas-project-caret,
.has-list-caret-open .side-panel:not(.is-collapsed) > .side-panel-header::before {
    background-image: var(--sprite-list-caret-open);
    font-size: 0;
}
.has-list-caret-closed .item-row-toggle.is-collapsed,
.has-list-caret-closed .canvas-row-toggle.is-collapsed,
.has-list-caret-closed .side-panel.is-collapsed > .side-panel-header::before {
    background-image: var(--sprite-list-caret-closed);
    font-size: 0;
}
/* プロジェクトの行の▾と見出しの三角は、今の場所が16pxより狭いので広げる（行の三角は今の幅16pxのまま） */
.has-list-caret-open .canvas-project-caret,
.has-list-caret-open .side-panel:not(.is-collapsed) > .side-panel-header::before,
.has-list-caret-closed .side-panel.is-collapsed > .side-panel-header::before {
    width: var(--list-icon-size);
    height: var(--list-icon-size);
}
/* 見出しの中身の高さは23px（24−下の線1）で16pxの絵が半端な位置になるため、1px足して整数の位置にする */
.has-list-caret-open .side-panel:not(.is-collapsed) > .side-panel-header::before,
.has-list-caret-closed .side-panel.is-collapsed > .side-panel-header::before {
    margin-top: 1px;
}
/* 保存・削除 */
.has-list-export .canvas-row-export { background-image: var(--sprite-list-export); font-size: 0; }
.has-list-delete .canvas-row-delete { background-image: var(--sprite-list-delete); font-size: 0; }
/* 目・鍵。自分の値の絵は描いたままの濃さ、受け継いだ値は.5（下の点線は.item-row-state.is-inherited::afterのまま） */
.has-list-visible .item-row-eye:not(.is-off)::before { background-image: var(--sprite-list-visible); opacity: 1; }
.has-list-hidden .item-row-eye.is-off::before { background-image: var(--sprite-list-hidden); opacity: 1; }
.has-list-unlocked .item-row-lock:not(.is-on)::before { background-image: var(--sprite-list-unlocked); opacity: 1; }
.has-list-locked .item-row-lock.is-on::before { background-image: var(--sprite-list-locked); opacity: 1; }
.has-list-visible .item-row-eye:not(.is-off).is-inherited::before,
.has-list-hidden .item-row-eye.is-off.is-inherited::before,
.has-list-unlocked .item-row-lock:not(.is-on).is-inherited::before,
.has-list-locked .item-row-lock.is-on.is-inherited::before {
    opacity: .5;
}
/* 行の頭のフォルダの絵・下の帯のボタンの絵 */
.has-list-folder .item-row-folder-icon:not(.is-compound):not(.is-clip) { background-image: var(--sprite-list-folder); }
.has-list-folder-compound .item-row-folder-icon.is-compound { background-image: var(--sprite-list-folder-compound); }
.has-list-folder-clip .item-row-folder-icon.is-clip { background-image: var(--sprite-list-folder-clip); }
.has-list-add-folder .item-list-add-group > .list-footer-folder-icon { background-image: var(--sprite-list-add-folder); }
.has-list-add-canvas .item-list-add-group > .canvas-list-add-canvas-icon { background-image: var(--sprite-list-add-canvas); }
.has-list-compound-toggle .item-list-compound > .list-footer-folder-icon { background-image: var(--sprite-list-compound-toggle); }
.has-list-clip-toggle .item-list-clip > .list-footer-folder-icon { background-image: var(--sprite-list-clip-toggle); }
/* 上の7つの、CSSで描いた絵（地・枠・つまみ・穴・鉤）を消し、16×16の場所にする */
.has-list-folder .item-row-folder-icon:not(.is-compound):not(.is-clip),
.has-list-folder-compound .item-row-folder-icon.is-compound,
.has-list-folder-clip .item-row-folder-icon.is-clip,
.has-list-add-folder .item-list-add-group > .list-footer-folder-icon,
.has-list-add-canvas .item-list-add-group > .canvas-list-add-canvas-icon,
.has-list-compound-toggle .item-list-compound > .list-footer-folder-icon,
.has-list-clip-toggle .item-list-clip > .list-footer-folder-icon {
    width: var(--list-icon-size);
    height: var(--list-icon-size);
    margin-top: 0;
    border: 0;
    border-radius: 0;
    background-color: transparent;
}
.has-list-folder .item-row-folder-icon:not(.is-compound):not(.is-clip)::before,
.has-list-folder-compound .item-row-folder-icon.is-compound::before,
.has-list-folder-compound .item-row-folder-icon.is-compound::after,
.has-list-folder-clip .item-row-folder-icon.is-clip::before,
.has-list-folder-clip .item-row-folder-icon.is-clip::after,
.has-list-add-folder .item-list-add-group > .list-footer-folder-icon::before,
.has-list-compound-toggle .item-list-compound > .list-footer-folder-icon::before,
.has-list-compound-toggle .item-list-compound > .list-footer-folder-icon::after,
.has-list-clip-toggle .item-list-clip > .list-footer-folder-icon::before,
.has-list-clip-toggle .item-list-clip > .list-footer-folder-icon::after {
    content: none;
}
/* 作るボタンの絵は「＋」も含む1枚なので、「＋」を隠す（間の4pxも残さないためdisplay: none） */
.has-list-add-folder :is(#canvas-list-add-folder, #item-list-add-group) > .item-list-add-group-plus,
.has-list-add-canvas #canvas-list-add-canvas > .item-list-add-group-plus {
    display: none;
}
```
*   今の決まりがそのまま効く所（CSSを足さない）：中身の無い三角の `visibility: hidden`、押せないボタンの `opacity: .4`、ドラッグ中の行の `opacity: .4`、隠れている行の `.item-row-folder-icon` の `opacity: .4`、押し込みの地と枠、カーソルを当てた地、フォルダの絵の右の余白。
*   `.item-row-state::before`（目・鍵の枠）の `width`・`height`・`background-size` の `16px` は `var(--list-icon-size)` に替える（値は同じ。一辺16を別々に持たないため）。`left: 2px`・`margin-top: -8px` は変えない。

### 要件4: 下の帯のボタンを小さくする
*   下の帯のフォルダの絵の `<span>` 4つ（`#canvas-list-add-folder`・`#item-list-add-group`・`#item-list-compound`・`#item-list-clip` の中）のクラスを `item-row-folder-icon` から `list-footer-folder-icon` に替える（`is-compound`・`is-clip` は残す）。行の頭の絵は `item-row-folder-icon` のままなので、巻き込まない。
*   色・つまみ・穴・鉤の描き方を2つに書き写さないため、今の `.item-row-folder-icon…` の8つのルール（本体・`::before`、`.is-compound` と `.is-clip` それぞれの本体・`::before`・`::after`）のセレクタへ `.list-footer-folder-icon…` を並べて足し（中の宣言は変えない）、`.item-row-folder-icon.is-clip::after` のルールの後に、大きさだけを上書きする2つのルールを足す：
```css
/* 下の帯のボタンのフォルダの絵（形・色は上の行の頭の絵と同じルール。大きさだけを変える。高さはつまみ2pxを含む） */
.list-footer-folder-icon {
    width: var(--list-footer-folder-icon-width);
    height: calc(var(--list-footer-folder-icon-height) - 2px);
    margin-top: 2px;
}
.list-footer-folder-icon::before {
    top: -2px;
    width: 6px;
    height: 2px;
}
```
    穴・鉤は5×5のまま（13×9の本体の真ん中で、左右4px・上下2pxの整数の位置になり、にじまない。4×4に縮めると半端な位置になる）。
*   `:root`（`--list-row-padding-right` の次）に足す。発注者が直すのはここだけ：
    *   `--list-footer-folder-icon-width: 13px;`・`--list-footer-folder-icon-height: 11px;`
    *   `--list-footer-canvas-icon-width: 9px;`・`--list-footer-canvas-icon-height: 12px;`（`.canvas-list-add-canvas-icon` の `width: 11px`・`height: 14px` を置き換える）
    *   `--list-footer-plus-font-size: 12px;`（`.item-list-add-group-plus` の `font-size: 14px` を置き換える）
    *   `--list-footer-button-height: 22px;`（ボタンの高さ。下の項）
*   帯の高さ：今のボタンは「中身14＋上下の余白2×2＋枠2×2＝22px」、帯は31px。中身が12や16に変わると高さが変わるので、5つのボタンの高さを固定する。3つのクラスをまとめたルール（`.item-list-add-group, .item-list-compound, .item-list-clip { color: …`）へ `box-sizing: border-box;`・`height: var(--list-footer-button-height);` を足し、`.item-list-add-group` と `.item-list-compound, .item-list-clip` の `padding: 2px 8px;` を `padding: 0 8px;` にする（中は18pxで16pxの絵が収まる。左右の余白8px・間6pxは変えない）。

### 要件5: 資料とテスト
*   `asset/sprite/ICONS.md`：下のタスク5。H2の見出しで20×20と16×16の章を分け、テストは見出しで表を読み分ける。
*   テスト：`test/core/ListIconRules.test.js`（規則）、`test/core/ListIconRules.list.test.js`（名前の一覧・CSS・`ICONS.md`・一辺の突き合わせ）、`test/core/SpriteIconRules.list.test.js`（20×20の章だけを読むように直す）、`test/palette/CanvasPalette.test.js`（三角の `is-collapsed`）。`ItemListPanel`・`wiring/`・`main.js` にはテストを置かない（今も無い。開発資料の「自動テスト」の項）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`（状態を持たない規則）・`./js/wiring/`（配線）・`./js/palette/`（UI部品）・`./asset/sprite/`・`./test/core/`・`./test/palette/`・`./index.html`・`./js/main.js`
*   **関連する論理クラス**: `ListIconRules`（新規）・`ListIconWiring`（新規）・`SpriteIconRules`・`SpriteModuleWiring`（どちらも使うだけ。`SpriteIconRules` はJSDocの言い方だけ直す）・`CanvasPalette`・`ItemListPanel`

### 参照する責務
*   `js/core/`：状態を持たない規則の関数を置く。規則のファイルはDOMを持たず、`node --test` で確かめる。
*   `js/wiring/`：DOMの取得・購読・同期の配線。判定・計算の規則は持たず、`core/` の規則と注入された関数へ渡すだけ。`wiring/` どうしは import しない（例外は `ItemListWiring → ItemListRowDrag` だけ）。import してよい先は `js/core/`・`js/edit/`・`js/palette/`。
*   `js/palette/`：自己完結するUI部品（DOM操作専任）。何も import しない。
*   `js/main.js`：入口。`wiring/` の部品へ依存を渡す。
*   `js/wiring/SpriteModuleWiring.js`：`loadSpriteModule(name)`（読めなければ `null`）と `watchDevicePixelRatio(onChange)`。共用する側ごとに1回ずつ呼んでよい。
*   `js/core/SpriteIconRules.js`：`isSpriteIconFileName`・`pickDrawableSprite`・`computeSpriteCanvasLayout(cssSize, dpr)`（`<canvas>` の画素数と倍率。丸め方はここだけ）。
*   画面の配置の値（寸法） → `index.html` の `:root`・`body` のカスタムプロパティだけ。画面の配色 → `index.html` の配色の定義だけ（今回、色は足さない）。
*   ボタンとアイコン（20×20）のファイル名の対応 → `index.html` の `data-sprite-icon` だけ。一覧のアイコンには `data-sprite-icon` を付けない。
*   `asset/sprite/`：書き出しが作った生成物の置き場。手で書き換えない。
*   憲法3章：全 `.js` の先頭に責務のJSDoc（3行以内）、関数・定数にJSDoc。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章の層の地図の `asset/sprite/` の行：「ボタンのアイコンとカーソルの絵」→「ボタンのアイコン・一覧のアイコン・カーソルの絵」。
*   1章の `wiring/SpriteModuleWiring` の項：動的 import する値の出どころに `ListIconRules` のファイル名を足す。
*   2章：「ボタンとアイコンのスプライトJS…」の行の次に1行足す：一覧のアイコン（16×16）のスプライトJSのファイル名 → `js/core/ListIconRules.js` の `LIST_ICON_NAMES` だけ、ファイル名と出る所の対応 → `index.html` の CSS の塊「一覧のアイコンの絵」だけ（`asset/sprite/ICONS.md` はその写しで、`test/core/ListIconRules.list.test.js` が突き合わせる）。
*   3章の「自動テスト」の「書き方」：`node:fs` も使うテストの例外に `test/core/ListIconRules.list.test.js` を足す。
*   3章の「アイコンとカーソルの絵」の項：一覧のアイコンの配線 `js/wiring/ListIconWiring.js`・規則 `js/core/ListIconRules.js`・見せ方（`index.html` の CSS の塊）を足し、今の `ToolIconWiring`・`tool-*.js` の話が20×20のボタンのアイコンのことだと分かる言い方にする。
*   `import-rules` の表は変わらない見込み（`wiring/ → core/` だけ）。

## 3. タスクリスト
※ 全タスク共通：
*   コード修正の後、JSDocコメントの記載漏れが無いことを確かめ、`node --test`（`fail 0`）と `node tools/check-rules.js`（終了コード0）を確かめる。
*   終わったら、このRESの自分のタスクを `[x]` にし、「4. 詳細作業内容」の自分の欄に記入する。
*   開発資料に影響が出ると分かったら、資料本体は直さず、2章の「開発資料の更新予定」へ追記する。
*   後のタスクで作るファイル・クラスの名前を、2章のとおりにコメントへ先に書くのはフライングではない。それを呼ぶコード・import は、そのタスクまで書かない。

*   [x] タスク1: 一覧のアイコンの規則（ファイル名の一覧・一辺・根へ書く名前）
    *   **監査** : あり（新しい規則のファイル）
    *   **対象ファイル** :
        *   `./js/core/ListIconRules.js` :（新規）
        *   `./js/core/SpriteIconRules.js` :（更新。JSDocの言い方だけ）
        *   `./test/core/ListIconRules.test.js` :（新規）
    *   **作業内容** :
        *   `ListIconRules.js` を2章「要件1・2」の形で作る。先頭に責務のJSDoc（3行以内）。`LIST_ICON_SIZE` のJSDocに「元は `index.html` の `--list-icon-size`。値を変えるときは両方を直す（`test/core/ListIconRules.list.test.js` が突き合わせる）」、`LIST_ICON_NAMES` のJSDocに「どこに出るかは `index.html` の CSS の塊『一覧のアイコンの絵』が持つ」「足すときに直す所（この一覧・CSSの塊・`ICONS.md` の表）」を書く。
        *   `SpriteIconRules.js` は、`SPRITE_ICON_SIZE` と `computeSpriteIconCanvasLayout` のJSDocの「アイコン」を「ボタンのアイコン（`data-sprite-icon`）」と言い直すだけ（一覧のアイコンの16と紛れないため）。コードは変えない。
        *   テスト：15個ある・重複が無い・凍結されている・どれも `isSpriteIconFileName` を満たす・どれも `list-` で始まる、一辺が16、クラス名・プロパティ名・`url("…")` の形、`computeSpriteCanvasLayout(LIST_ICON_SIZE, dpr)` が dpr 1・1.25・2 で画素数16・20・32。
*   [x] タスク2: 下の帯のボタンのアイコンを小さくする（要件4）
    *   **監査** : あり（行の頭の絵・帯の高さを巻き込まないことの確認）
    *   **対象ファイル** :
        *   `./index.html` :（更新）
    *   **作業内容** :
        *   2章「要件4」のとおり、`:root` の6つの変数、`.list-footer-folder-icon` のルール、`<span>` 4つのクラス、`.canvas-list-add-canvas-icon`・`.item-list-add-group-plus` の大きさ、5つのボタンの高さと上下の余白を直す。`--list-icon-size` はここでは足さない（タスク4）。
        *   コメントを今の形に合わせる：「CSSで描くフォルダの絵」（行の頭と下の帯が同じルールを使うこと）、「複合パス・切り抜きのボタン…」の幅の見積もり（「＋」とフォルダの絵のボタン約49px＋絵だけのボタン約33px×2＋間6px×2＝約127px）、高さを固定する理由（絵を置いたボタンと置いていないボタンが混ざっても帯の高さを変えない）。
        *   `item-row-folder-icon` が `index.html` のマークアップに残っていないことを `Grep` で確かめる（CSSには残る）。
*   [x] タスク3: フォルダの行の三角に、閉じている印のクラスを付ける
    *   **監査** : あり（2つのUI部品の変更。働きを変えないことの確認）
    *   **対象ファイル** :
        *   `./js/palette/CanvasPalette.js` :（更新）
        *   `./js/palette/ItemListPanel.js` :（更新）
        *   `./test/palette/CanvasPalette.test.js` :（更新）
    *   **作業内容** :
        *   `CanvasPalette` の `#createRowParts`：`is-empty` の `toggle` の隣で `toggleButton.classList.toggle('is-collapsed', Boolean(row.collapsed));`。
        *   `ItemListPanel` の `render`：`entry.collapsed !== collapsed` の中で、`textContent` の隣に `entry.toggleElement.classList.toggle('is-collapsed', collapsed);`。
        *   文字（`▸`・`▾`・`📤`・`🗑`）・`title`・ほかのクラスは変えない。
        *   コメント：`CanvasPalette` の「表示の規則」の三角の行と、`ItemListPanel` のクラスのJSDocの三角の所へ、「閉じているとき `is-collapsed`（CSSが絵を選ぶための印）」と、「三角・フォルダの絵・📤・🗑（`ItemListPanel` は三角・フォルダの絵・目・鍵）は、`asset/sprite/` に一覧のアイコンの絵があれば `index.html` の CSS がその絵に替えて見せる（この部品は知らない。文字とクラスを書くだけ）」を足す。
        *   テスト：`行の種類ごとのボタン・data-action・深さ・字下げの変数` の中に、閉じたフォルダの三角は `classes['is-collapsed']` が `true`、開いたフォルダは `false` の確かめを足す。
*   [x] タスク4: 一覧のアイコンの絵を見せる CSS（要件1・3）
    *   **監査** : あり（新しい仕組みの見せ方。15個の対応・置いていないときに何も変わらないこと）
    *   **対象ファイル** :
        *   `./index.html` :（更新）
    *   **作業内容** :
        *   `:root` に `--list-icon-size: 16px;`（コメント：一覧のアイコンの絵の一辺。JSの `core/ListIconRules` の `LIST_ICON_SIZE` の元。目・鍵の枠も同じ値を使う）。`.item-row-state::before` の3か所を `var(--list-icon-size)` に替える。
        *   2章「要件1・3」の CSS の塊を、決めた場所に入れる。
        *   先頭のコメントの「ボタンのアイコンは…」の項の直後に、1項を足す：右の2つの一覧のアイコン（行・見出し・プロジェクトの行・下の帯）は、`asset/sprite/list-*.js` が読めて描けたときだけ、`wiring/ListIconWiring` が根へ書く印を見て、CSSの塊「一覧のアイコンの絵」がもとのアイコンを隠して絵を背景に出す（もとの文字・要素はDOMに残る。`data-sprite-icon` は付けない。対応はその塊の1か所だけに書く）。「ボタンのアイコンは…中身の1か所だけに書く（…CSSの content で重ねない）」の文は、一覧のアイコンを除くことが分かるように直す。
        *   絵について書いた一覧の CSS のコメント（見出しの印「CSSだけで描く」・目と鍵・三角・`.canvas-row-btn`・作るボタンの紙の絵）へ、「絵があれば下の塊『一覧のアイコンの絵』が替える」を短く足す。値・ほかのルールは変えない。
*   [x] タスク5: 絵を読んで描き、根へ書く配線（要件1・2）
    *   **監査** : あり（新しい配線。失敗のときの扱い・書く順・解像度の変化）
    *   **対象ファイル** :
        *   `./js/wiring/ListIconWiring.js` :（新規）
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   2章「要件1・2」のとおり `loadListIcons` を作る。形は `ToolIconWiring.js` にならう（`ToolIconWiring`・`CursorSpriteWiring`・`SpriteModuleWiring` は変えない）。警告の文の頭は `ListIconWiring: <ファイル名>.js …`。
        *   `main.js` に import と、`cursorSpriteWiring.load();` の次の呼び出しを1行ずつ足し、ほかの行と同じ書き方のコメントを付ける。
*   [x] タスク6: 一覧の資料（`ICONS.md`）と突き合わせのテスト（要件5）
    *   **監査** : あり（20×20のほうの確かめを弱めないこと）
    *   **対象ファイル** :
        *   `./asset/sprite/ICONS.md` :（更新）
        *   `./test/core/SpriteIconRules.list.test.js` :（更新）
        *   `./test/core/ListIconRules.list.test.js` :（新規）
    *   **作業内容** :
        *   `ICONS.md`：
            *   今の章は、見出しと言い方だけ直す：`# ボタンのアイコンのスプライトJS（ファイル名の一覧）` → `# ボタンのアイコン（20×20）のスプライトJS（ファイル名の一覧）`、`## 描き方` → `## ボタンのアイコンの描き方`。`## ボタンの一覧` はそのまま（テストがこの見出しで読む）。冒頭の文の後に「右の2つの一覧（キャンバス・図形）のアイコンは大きさが違うので、下の『一覧のアイコン（16×16）』の章を見る」の1行を足す。表の行・描き方の中身は変えない。
            *   末尾に `# 一覧のアイコン（16×16）のスプライトJS`、`## 一覧のアイコンの描き方`、`## 一覧のアイコンの一覧` を足す。コードの言葉を使わず、発注者が見て描けるように書く。
            *   描き方に入れること：正方形 (0, 0)〜(16, 16) に描く（左上が原点・y は下向き。20×20ではない）／座標の1は画面の1px・拡大縮小なし・外は出ない（下書きの枠に隠した図形を使える）／色は描いたまま・地は敷かない（行・ボタンの地、カーソルを当てた地、押し込みの地が後ろに見える）／書き出して置き、読み込み直す（20×20と同じ手順）／置いていないもの・描けないファイルは今のアイコンのまま（描けないファイルはコンソールに警告）／1個ずつ独立に替わる。対になるものの片方だけ（例：`list-visible` だけ）を置くと、置いた状態だけが絵になり、もう片方は今の絵のまま。`list-folder` だけ置いても、複合パス・切り抜きのフォルダは今の絵のまま／下のボタンと行の頭の絵は別のファイル／`list-add-folder`・`list-add-canvas` は今の「＋」と絵の両方に替わる1枚（「＋」が要るなら絵の中に描く）／目・鍵の4つは描いたままの濃さで出る（今の開いた錠はうすく見せているが、置いた絵はうすくしない。うすく見せたければ絵をうすく描く）。上のフォルダから受け継いだ値のときは、エディタが半分の濃さにして下に点線を添える／隠れている行の頭の絵・押せないボタンの絵も、エディタがうすくする。
            *   表は次の15行（列は ファイル名・出る所・今のアイコン）：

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

            *   表の後に、足すとき・名前を変えるときに直す所（`ListIconRules` の一覧・`index.html` の CSS の塊・この表。テストが突き合わせる）を1行。
        *   `SpriteIconRules.list.test.js`：見出しの行（`## ボタンの一覧`）から次の見出し（`#` で始まる行）までの表だけを `TABLE_NAMES` にする。今ある確かめは1つも消さない・緩めない。足す確かめ：`ICONS.md` 全体の表の名前の集まりが、`## ボタンの一覧` と `## 一覧のアイコンの一覧` の表を合わせたものと同じ（どちらの章にも属さない行が無い）。見出しが見つからないときは落ちること（空の集まりで通らない）。
        *   `ListIconRules.list.test.js`（新規。`node:fs` も使う。共有の補助モジュールは作れないので、補助関数はこのファイルの中に書く）：(1)`LIST_ICON_NAMES` と `## 一覧のアイコンの一覧` の表の集まりが同じ・重複なし・どちらも空でない。(2)`index.html` の `<style>`（コメントを除く）の `.has-list-…` の名前の集まりと、`var(--sprite-list-…)` の名前の集まりが、どちらも `LIST_ICON_NAMES` と同じ（クラス名・プロパティ名は `toListIconClassName`・`toListIconPropertyName` で作って比べる）。(3)`var(--sprite-X)` を使うルールのセレクタの `.has-…` は、すべて `X` のもの（貼り間違いを見つける）。(4)`--list-icon-size` の値が `LIST_ICON_SIZE` と同じ。(5)`index.html` の `data-sprite-icon` に `LIST_ICON_NAMES` の名前が無い。
*   [x] タスク7: 全体の確認とテストプレイの項目の確定
    *   **監査** : なし（確認と、このRESの記入だけ）
    *   **対象ファイル** :
        *   `./_log/res/261216_1607_RES_Interrupt_List_Sprite_Icons.md` :（更新）
    *   **作業内容** :
        *   タスク1〜6で変えたファイルのJSDocの記載漏れが無いこと、`node --test` が `fail 0`、`node tools/check-rules.js` が終了コード0を確かめる。
        *   `asset/sprite/` に `list-*.js` が無いこと、`ToolIconWiring.js`・`CursorSpriteWiring.js`・`SpriteModuleWiring.js` に変更が無いことを確かめる。
        *   4章のこのタスクの欄に、発注者のテストプレイで確かめる項目（下の6つ）を、結果を書き込める形で置く。
            1.  何も置かない状態で、2つの一覧の見た目・働きが今までと同じで、下のボタンのアイコンだけが小さくなっている（大きさが合わなければ `index.html` の `:root` の `--list-footer-…` を直す）。
            2.  15個の名前で絵を書き出して `asset/sprite/` に置き、読み込み直すと、表の「出る所」の全部がその絵になる。
            3.  フォルダの開閉・複合パスと切り抜きの切り替え・表示とロックの切り替え（上のフォルダから受け継いだ状態を含む）で、絵が正しく替わる。
            4.  キャンバスを作る・消す・名前を変える・別のプロジェクトへ切り替えた後も、絵が出たまま。
            5.  対の片方だけを置いたとき、もう片方は今の絵のまま。
            6.  絵の上を押しても、今までどおり開閉・表示・ロック・保存・削除・ドラッグができる。
*   [x] タスク8（固定・最終）: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新。このタスクだけの例外）
    *   **作業内容** :
        *   2章の「開発資料の更新予定」（各タスクの追記を含む）を、資料の冒頭の記載基準に従って反映する。層の地図・責務の持ち主・ソースの引き方だけを、今の形で書く（ファイルの責務・決まり・手順はソースのコメントにあるので書かない。Phaseの番号・経緯・REQ/RESへの参照を書かない）。
        *   反映後に `node tools/check-rules.js`（資料の `import-rules` の表を読む）と `node --test` を確かめる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 一覧のアイコンの規則
*   **作業内容** :
    *   `js/core/ListIconRules.js` を新規作成（責務JSDoc・`LIST_ICON_SIZE`=16・`LIST_ICON_NAMES` 15個凍結・`toListIconClassName`・`toListIconPropertyName`・`toListIconImageValue`）。
    *   `js/core/SpriteIconRules.js` は `SPRITE_ICON_SIZE` と `computeSpriteIconCanvasLayout` のJSDocを「ボタンのアイコン（`data-sprite-icon`）」と言い直しただけ（コード不変）。
    *   `test/core/ListIconRules.test.js` を新規作成（15個・重複なし・凍結・`list-` 始まり・`isSpriteIconFileName`、一辺16、名前・値の形、dpr 1/1.25/2 で画素数16/20/32）。
    *   `node --test` fail 0、`node tools/check-rules.js` 終了コード0。

### タスク2: 下の帯のボタンのアイコンを小さくする
*   **作業内容** :
    *   `index.html`：`:root` に6変数（`--list-footer-folder-icon-width/height`・`--list-footer-canvas-icon-width/height`・`--list-footer-plus-font-size`・`--list-footer-button-height`）を `--canvas-row-export-icon-size` の前に追加。
    *   `<span>` 4つ（キャンバス帯のフォルダ、図形帯のフォルダ・複合・切り抜き）を `list-footer-folder-icon` に替え、`item-row-folder-icon` はマークアップに残っていない（CSSの8ルールのセレクタに `.list-footer-folder-icon…` を並べ、大きさ上書きの2ルールを `.is-clip::after` の後に追加）。
    *   `.canvas-list-add-canvas-icon` の大きさ・`.item-list-add-group-plus` の文字の大きさを変数に。3クラス共通ルールへ `box-sizing`・`height`、`padding` を `0 8px` に。幅の見積もりコメントと「CSSで描くフォルダの絵」のコメントを更新。
    *   `node --test` fail 0、`node tools/check-rules.js` 終了コード0。

### タスク3: フォルダの行の三角に、閉じている印のクラスを付ける
*   **作業内容** :
    *   `CanvasPalette.#createRowParts`：`is-empty` の次の行で `toggleButton.classList.toggle('is-collapsed', Boolean(row.collapsed))`。「表示の規則」の三角の行へ `.is-collapsed` の説明と、一覧のアイコンの絵はCSSが替えて見せる旨を追記。
    *   `ItemListPanel.render`：`entry.collapsed !== collapsed` の中で `textContent` の次に `classList.toggle('is-collapsed', collapsed)`。クラスのJSDocの三角の所へ同旨を追記（`entry.collapsed` の初期値は `null` なので初回に必ず書かれる）。
    *   `test/palette/CanvasPalette.test.js`：閉じたフォルダの三角は `is-collapsed` が `true`、開いたフォルダは `false` の確かめを足した。文字・`title`・ほかのクラスは不変。
    *   `node --test` fail 0（6941件）、`node tools/check-rules.js` 終了コード0。

### タスク4: 一覧のアイコンの絵を見せる CSS
*   **作業内容** :
    *   `index.html`：`:root` に `--list-icon-size: 16px;`（コメント付き）を `--list-row-icon-width` の前に追加。`.item-row-state::before` の `width`・`height`・`background-size` を `var(--list-icon-size)` に替えた（`left`・`margin-top` は不変）。
    *   CSSの塊「一覧のアイコンの絵」を、`.canvas-row.drop-target` の後・`#canvas-notice` のコメントの前に、2章のとおり入れた。
    *   先頭コメントに一覧のアイコンの1項を足し、「ボタンのアイコン（一覧のアイコンを除く）は…」に直した。見出しの三角・目と鍵・`.canvas-row-toggle`・`.canvas-list-add-canvas-icon`・`.canvas-row-btn` のコメントへ「絵があれば下の塊が替える」を足した（値・ほかのルールは不変）。
    *   `node --test` fail 0（6941件）、`node tools/check-rules.js` 終了コード0。ブラウザでの目視は未実施。

### タスク5: 絵を読んで描き、根へ書く配線
*   **作業内容** :
    *   `js/wiring/ListIconWiring.js` を新規作成（`loadListIcons`。`ToolIconWiring` の形にならう）。15個を並行して読み、`null` は何もせず、描けない形・描く途中の例外は `console.warn`（頭は `ListIconWiring: <名前>.js …`）。描き終えてデータURLができてから、根へ `setProperty` → `classList.add` の順に書く。描けたものを控え、`watchDevicePixelRatio` で全部描き直してプロパティだけ書き換える（失敗は前の絵のまま）。
    *   `js/main.js`：import 1行と、`cursorSpriteWiring.load();` の次に `loadListIcons({ loadSpriteModule, watchDevicePixelRatio });`（コメント付き）。
    *   `node --test` fail 0、`node tools/check-rules.js` 終了コード0（下記実行結果参照）。ブラウザでの目視は未実施。

### タスク6: 一覧の資料と突き合わせのテスト
*   **作業内容** :
    *   `asset/sprite/ICONS.md`：見出し2つの言い直し、冒頭の1行、末尾に「一覧のアイコン（16×16）」の章（描き方・15行の表・直す所の1行）を足した。20×20の表・描き方の中身は不変。
    *   `test/core/SpriteIconRules.list.test.js`：`extractSection` を足し、`TABLE_NAMES` を `## ボタンの一覧` の章だけにした（見出しが無ければ例外）。既存の5つの確かめは不変。足した確かめ：ICONS.md 全体の表の名前＝両章の表の合計、見出しが無いと落ちる。
    *   `test/core/ListIconRules.list.test.js` を新規作成（要件5の(1)〜(5)。補助関数はファイル内）。
    *   `node --test` fail 0（6949件）、`node tools/check-rules.js` 終了コード0。

### タスク7: 全体の確認とテストプレイの項目の確定
*   **作業内容** :
    *   確認結果：タスク1〜6で変えたJS（`ListIconRules.js`・`ListIconWiring.js` ほか）の責務JSDocに記載漏れなし。`node --test` 6949件 fail 0、`node tools/check-rules.js` 終了コード0。`asset/sprite/` に `list-*.js` は無い。`ToolIconWiring.js`・`CursorSpriteWiring.js`・`SpriteModuleWiring.js` に変更なし。
    *   発注者のテストプレイ項目（結果を書き込む）：
        1.  [ ] 何も置かない状態で、2つの一覧の見た目・働きが今までと同じで、下のボタンのアイコンだけが小さくなっている（大きさが合わなければ `index.html` の `:root` の `--list-footer-…` を直す）。結果：
        2.  [ ] 15個の名前で絵を書き出して `asset/sprite/` に置き、読み込み直すと、表の「出る所」の全部がその絵になる。結果：
        3.  [ ] フォルダの開閉・複合パスと切り抜きの切り替え・表示とロックの切り替え（上のフォルダから受け継いだ状態を含む）で、絵が正しく替わる。結果：
        4.  [ ] キャンバスを作る・消す・名前を変える・別のプロジェクトへ切り替えた後も、絵が出たまま。結果：
        5.  [ ] 対の片方だけを置いたとき、もう片方は今の絵のまま。結果：
        6.  [ ] 絵の上を押しても、今までどおり開閉・表示・ロック・保存・削除・ドラッグができる。結果：

### タスク8（固定・最終）: 開発資料への反映
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` に更新予定の5項目を反映：1章 `asset/sprite/` の行、1章 `SpriteModuleWiring` の項（`ListIconRules` のファイル名を足す）、2章に一覧のアイコンの1行、3章「書き方」の `node:fs` 例外に `ListIconRules.list.test.js`、3章「アイコンとカーソルの絵」の項に一覧のアイコンの配線・規則・見せ方を足し、既存の話を「20×20のボタンのアイコン」と言い直した。`import-rules` の表は不変。
    *   `node tools/check-rules.js` 合格（違反0）、`node --test` 6949件 fail 0。
    *   通しの監査の指摘で3章の項を修正：「15個の」の個数を消して `list-*.js` だけにし、2章の行と重なっていた「ファイル名」と「見せ方は `index.html` の CSS の塊」の記述を消した（`ListIconRules.js` は一辺・根へ書く名前だけを書く）。

### テストプレイ
* 2026-12-16、発注者がテストプレイを行い、OKの回答（項目ごとの結果は受け取っていない。テストプレイ後の修正なし）。

## 5. 懸念事項・要確認ポイント
* 計画時の確かめ：リポジトリの外に置いた `index.html` の写しへ、2章の CSS・クラスの変更と仮の行・仮の絵を入れ、Chrome（等倍・2倍）で測った。行27px・見出し24px・帯31px・ボタン22pxは、絵なし・全部あり・半分だけありのどれでも今と同じで、📤・🗑・目・鍵の列の位置も変わらなかった。実際の `main.js`・実際のスプライトJS・ほかのブラウザ・操作（押す・ドラッグ）は確かめていない。
* 絵を置いたときに動く所：見出しの文字が右へ6px、プロジェクトの名前が右へ約4px（REQで許された範囲）。`list-caret-open` と `list-caret-closed` の片方だけを置くと、パネルを開閉するたびに見出しの文字が6px左右に動く（置いていないほうは今の位置のまま、の決まりによる）。
* 下の帯のボタンの幅：絵を置いたボタンは36px、置いていないボタンは「＋」と紙45px・「＋」とフォルダ49px・絵だけ33px。左右の余白と間は変えないので、幅はそろわない（高さはそろう）。
* 下の帯のフォルダの絵の穴・鉤は、縮めず5×5のままにする（理由は2章の要件4）。小さい絵の中で大きく見えないか、テストプレイで見てほしい。
* 置いていない15個のぶん、ブラウザがコンソールに404の行を出す（20×20のアイコン・カーソルの絵と同じ。アプリからの警告ではない）。
* `index.html` の「下端の3つのボタン（ブラウザ標準のボタン）…太さ・余白はブラウザの既定のまま」のコメントは、今回より前から実態（5つのボタンに効く・余白は `padding` を指定している）とずれている。今回の範囲の外なので直していない。
* 「関係する範囲」の外で読んだもの：`js/core/CursorSpriteImageRules.js`（データURLを CSS の値にする形）、`test/core/CursorSpriteRules.list.test.js`・`test/core/SpriteIconRules.test.js`（テストの形）、`tools/check-rules.js` の先頭（検査の範囲）、`js/palette/SidePanelColumn.js` の `is-collapsed` の行（同じクラス名が別の要素で使われていて、ぶつからないことの確かめ）。
