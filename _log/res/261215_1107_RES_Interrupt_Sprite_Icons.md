# RES: 作業計画・作業レポート (Interrupt) : アイコンを自前のスプライトにする（`asset/sprite/` に置いたスプライトJSを、そのファイル名のボタンのアイコンとして描く）
* 参照元REQ: `./_log/req/261215_1102_REQ_Interrupt_Sprite_Icons.md`

## 1. 作業目的
左のツールバー・オプションバー（「塗りの設定」「線の設定」の小パネルの中を含む）・ステータスバーの、絵文字・記号・字のアイコンのボタン49個を、発注者が本アプリで描いて書き出したスプライトJSで描けるようにする。`asset/sprite/<ファイル名>.js` を置いてページを読み込み直すだけで（コード・`index.html` を直さずに）そのボタンのアイコンがその絵になり、置いていないボタン・描けないファイルのボタンは今の中身のままにする。絵は (0, 0)〜(20, 20) の正方形を、拡大・縮小せずにボタンの中の 20×20（CSS ピクセル）へ描く。`devicePixelRatio` が変わったら描き直し、ぼやけないようにする。ボタンとファイル名の一覧を `asset/sprite/ICONS.md` に置き、コードの中の対応と自動テストで突き合わせる。

## 2. アーキテクチャ設計

### 全体の形（決めたこと）
*   **ボタンとファイル名の対応の1か所 ＝ `index.html` の各ボタンの属性 `data-sprite-icon="<ファイル名>"`**。対象の49個のボタンの開きタグにだけ書く（`id` のあるボタンは `id` と同じ値、`id` の無い小パネルのボタンは REQ の表の「段の名前-値」）。配線はこの属性を持つボタンを `document.querySelectorAll('button[data-sprite-icon]')` で集めるだけで、ファイル名の表をJSに持たない。
    *   `core/` の表にしない理由：`id` の無い小パネルのボタンを探すには、表に CSS のセレクタ（`[data-stroke-option="cap"] [data-value="round"]` など）を書くことになり、`core/` の規則に DOM の構造を持ち込むため。属性ならボタンの中身（今のアイコン）と同じ場所にあり、ボタンを足す人が1か所で済む。
    *   属性の名前 `data-sprite-icon` は、今の照合（`ToolPalette` の `[id^="tool-"]`、`FillSettingsPanel` の `button[data-fill-type]`、`StrokeSettingsPanel` の `[data-stroke-option]`・`button[data-value]`、`FocusKeyYieldRules.isToggleButtonElement` の `aria-pressed` の有無、`OptionBarTransformGroup` の `[data-reference-point]`）のどれにも当たらない（読んで確かめた）。`#unit-snap-unit-toggle`（`.icon-btn` だが対象外）には付けない。
*   **判定・計算の規則 ＝ 新しいファイル `js/core/SpriteIconRules.js`**（状態・DOMを持たない規則。`node --test` で確かめる）。中身は次の4つと定数1つ：
    *   `SPRITE_ICON_SIZE = 20`：アイコンの正方形の一辺（ワールド座標の (0, 0)〜(20, 20)。CSS ピクセルの `<canvas>` の一辺と同じ値）。
    *   `isSpriteIconFileName(name)`：ファイル名が英小文字・数字を `-` でつないだ形（`/^[a-z0-9]+(?:-[a-z0-9]+)*$/`）か。配線はこれが偽の属性の値を読みにいかない（`../` などでフォルダの外を指させないため）。
    *   `pickDrawableSprite(moduleNamespace)`：動的 `import()` で読めたモジュールの名前空間から、既定の export が `draw` の関数を持つオブジェクトならそのオブジェクトを、そうでなければ `null` を返す（`format`・`formatVersion`・`bounds` は見ない）。
    *   `computeSpriteIconCanvasLayout(devicePixelRatio)`：`{ cssSize, pixelSize, scale }` を返す。`devicePixelRatio` が正の有限の数でなければ1とみなす。`pixelSize = Math.max(1, Math.round(SPRITE_ICON_SIZE * dpr))`、`scale = pixelSize / SPRITE_ICON_SIZE`（正方形がちょうど `<canvas>` の画素の全部に重なる倍率。`SPRITE_ICON_SIZE * dpr` が整数なら `dpr` と同じ）。平行移動は無い（原点がそのまま `<canvas>` の左上）。
    *   `toResolutionMediaQuery(devicePixelRatio)`：`devicePixelRatio` の変化を知るための `matchMedia` の問い合わせの文字列 `(resolution: <dpr>dppx)` を返す（正の有限の数でなければ1）。
*   **配線 ＝ `js/wiring/ToolIconWiring.js` を作り直す**（ファイル名・`drawToolIcons()` の名前は変えない。`main.js` の import・呼び出しの行は変えない）。
    *   `drawToolIcons()`（起動時に1回だけ呼ぶ。戻り値 `void`）：
        1.  `button[data-sprite-icon]` を全部集め、各ボタンの属性の値が `isSpriteIconFileName` を満たすものについて、`new URL(\`${name}.js\`, SPRITE_DIRECTORY_URL)`（`SPRITE_DIRECTORY_URL = new URL('../../asset/sprite/', import.meta.url)`。置き場のフォルダを指すのはこの1か所）を動的 `import()` で並行して読みにいく（待ち合わせない。読めたものから順に替わる）。満たさない値は `console.warn` を1行出して読まない。
        2.  `import()` が失敗した（ファイルが無い・JSとして読めない）ボタンは何もしない（知らせない）。
        3.  読めたら `pickDrawableSprite` で描ける形かを見て、`null` なら `console.warn`（ファイル名を1行）して何もしない。
        4.  描ける形なら、下の「1つの `<canvas>` に描く関数」で、DOM に入れていない新しい `<canvas>` に描き、例外が出たら `console.warn`（ファイル名を1行）して何もしない。描き終えたら `button.replaceChildren(canvas)` で中身を入れ替え、描き直しのために `{ button, canvas, sprite, name }` を配線の中の一覧へ足す。
    *   **1つの `<canvas>` に描く関数**（場所ごとに書き分けない。最初の描画と描き直しで共用）：`computeSpriteIconCanvasLayout(window.devicePixelRatio)` で `width`・`height` を `pixelSize`、`style.width`・`style.height` を `${cssSize}px` にし、`ctx.setTransform(scale, 0, 0, scale, 0, 0)` の後に `sprite.draw(ctx)` を呼ぶ。新しい `<canvas>` を返す（例外はそのまま投げる）。
    *   **`devicePixelRatio` が変わったときの描き直し**：`window.matchMedia(toResolutionMediaQuery(window.devicePixelRatio))` の `change` を `{ once: true }` で購読し、呼ばれたら一覧の全部を今の `devicePixelRatio` で新しい `<canvas>` へ描き直して入れ替え（ファイルは読み直さない）、新しい値で購読し直す（`matchMedia` が無い環境では購読しない）。描き直しで例外が出たものは `console.warn` を1行出し、前の `<canvas>` を残す（空のボタンにしない）。
    *   `SpriteFitRules`・`InputModes` は import しなくなる。`SpriteFitRules.js` は変えない（`ThumbnailRules`・`SpriteRasterizer` が使う）。
*   **CSS**：`.icon-btn canvas`（地 `--color-sprite-icon-backing`・角丸2px・`display: block`）・`.icon-btn`・`.status-bar .icon-btn` の宣言は変えない。地・角丸はすべてのスプライトのアイコンに付く。直すのはコメントだけ。
*   **`asset/sprite/` の2本**：`select-arrow.js` → `tool-select.js`、`vertex-arrow.js` → `tool-vertex.js`。中身は1バイトも変えない（ファイルシステムの移動 `mv` で名前だけ変える。`git mv` はリポジトリの状態を変える git 操作のため実装AIは使わず、名前の変更としての記録はオーケストレータのコミットに任せる）。
*   **`asset/sprite/ICONS.md`**：先頭に描き方の短い説明、続けて表（列：ファイル名・場所・今のアイコン・ボタン（`title`））。表の1列目は必ず `` `ファイル名` `` の形（バッククォートで囲む）。JS からは読まない。

### 要件1: 置いたファイルがアイコンになる
*   `index.html` の `data-sprite-icon` を持つボタンについて、`asset/sprite/<値>.js` が読めて描けたら、ボタンの中身をその絵の `<canvas>`（CSS ピクセル 20×20）に入れ替える。正方形 (0, 0)〜(20, 20) が `<canvas>` の全体に重なり、倍率は `devicePixelRatio`（を画素の格子にそろえた値）だけ。正方形の外は `<canvas>` の外になり出ない。
*   ボタンの大きさ（32×32・ステータスバー 24×24）・`.tool-btn` の見た目の規則・属性（`id`・`title`・`aria-pressed`・`disabled`・`data-*`）は変えないので、押せる/押せない・押し込み・ホバー・キー・押したときのふるまいは今と同じ。中身の `<canvas>` の上の `click` はボタンへ伝わる（今の選択・頂点の選択と同じ）。

### 要件2: 置いていない・壊れたファイル
*   `import()` の失敗は知らせない（ブラウザが出す404の行は許す）。読めたが描けない・描く途中で失敗したものは `console.warn` を1行。中身の入れ替えは描き終えてからなので、空のボタンは残らない。
*   `#tool-select`・`#tool-vertex` の中身は今のまま空。2本の矢印は `tool-select.js`・`tool-vertex.js` になり、収める計算をしないので正方形の左上に寄って出る（頂点の選択の矢印は縁の線が上・左で0.5px欠ける。REQ の決定どおり）。

### 要件3: 別の解像度のディスプレイ
*   上の `matchMedia` の `resolution` の購読で、描いたアイコン（2本の矢印を含む）を新しい画素数で描き直す。

### 要件4: ファイル名の一覧
*   `asset/sprite/ICONS.md` を新しく置く。テスト `test/core/SpriteIconRules.list.test.js`（新規）が `node:fs` で `index.html` と `ICONS.md` を読み、次を確かめる：
    *   `index.html`（`<!-- … -->` のコメントを除いた本文）の `<button …>` の開きタグの `data-sprite-icon` の値の集まりと、`ICONS.md` の表の1列目の `` `…` `` の値の集まりが同じ。どちらにも重複が無い。
    *   どの値も `isSpriteIconFileName` を満たす。
    *   `id` のあるボタンは値が `id` と同じ。`id` の無いボタンは値が `-<data-value の値>` または `-<data-fill-type の値>` で終わる。
*   ファイル名の数（49）はテストに書かない（ボタンを足したときに直す所を増やさないため）。

### 要件5: 変えないこと（確認）
*   メニューバー・右のパネルの列・小窓・色の欄・基準点のボタン・`#unit-snap-unit-toggle`・［外す］には属性を付けず、触れない。`js/io/`・`ThumbnailRules`・`SpriteRasterizer`・`SpriteFitRules`・`CanvasManager`・`InputTracker` は変えない。

### 各タスクの終わりの検査（`node --test`・`node tools/check-rules.js`）
*   どのタスクも、終わりで `node --test` が `fail 0`。
*   **タスク4の後だけ、`node tools/check-rules.js` が落ちる見込み（発注者承認済み（2026-12-15）。5章の1つ目）**：`tools/check-rules.js` の `extractImports` は、`import(` の直後が文字列だけで `)` で閉じるものだけを読み、テンプレートリテラル・変数を渡す動的 `import()` を読まない。タスク4で `ToolIconWiring.js` の静的な import（`asset/sprite/select-arrow.js`・`vertex-arrow.js`）を消すと、開発資料の import の表の `js/wiring/     -> asset/sprite/  出元だけ: ToolIconWiring` の行（今は77行目）が「列挙が古い: 出元だけ: のファイル js/wiring/ToolIconWiring.js に、この行に当たる import が無い」の1件で落ちる。個別のタスクでは資料を書き換えられないため、最終タスク5でこの行を消して終了コード0に戻す。これを1回に抑えるため、静的な import を消すタスクを実装の最後に置いた。検査のスクリプトは変えない（変える必要は無い。動的 `import()` は表の外として、`check/` の項と同じ書き方で資料に書く）。
    *   タスク4では検査の出力（違反の行すべてと終了コード）を詳細作業内容に書き、落ちる違反がこの1件だけであることを示す。それ以外の違反が出たらタスク4の誤りとして直す。
*   タスク1〜3・5の後は `node tools/check-rules.js` が終了コード0。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`（規則の新規ファイル）、`./js/wiring/`（アイコンの配線の作り直し）、`./js/main.js`（コメントだけ）、`./index.html`（属性とコメント）、`./asset/sprite/`（2本の名前の変更・一覧 `ICONS.md`）、`./test/core/`（テスト2本）、`./PROJECT_ARCHITECTURE.md`（最終タスクだけ）
*   **関連する論理クラス**: `SpriteIconRules`（新規。状態を持たない規則）、`ToolIconWiring`（作り直し。配線）、`index.html` の `data-sprite-icon`（ボタンとファイル名の対応の1か所）、`ICONS.md`（その写し）。読むだけ：`SpriteFitRules`、`ToolPalette`・`FillSettingsPanel`・`StrokeSettingsPanel`・`FocusKeyYieldRules`（照合が変わらないことの確認）、`tools/check-rules.js`（検査3の動的 `import()` の扱い）。

### 参照する責務
*   **層の地図（開発資料1章）**：
    *   `core/`：横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・DOMの購読を含む小さな部品。import してよい先は `js/core/`（と表の `js/shapes/` の例外）だけ。規則の関数が import するのは `InputModes` の値・`ShapeFactory` か、ほかの規則のファイルだけ（`SpriteIconRules` は何も import しない）。
    *   `wiring/`：DOMの取得・購読の登録・同期の配線。判定・計算の規則は持たず、`core/` の規則と部品・`palette/` のUI部品・`edit/` の照会・`asset/sprite/` のスプライトの描画・注入された関数・`core/` の状態を持つクラスのメソッドへ渡すだけ。import してよい先は `js/core/ js/edit/ js/palette/`（と表の例外）。`wiring/` にはテストを置かない。
    *   `asset/sprite/`：ツールのアイコンのスプライトJSの置き場。本アプリの書き出しが作った生成物で、手で書き換えない。何も import しない。
    *   `test/`：`node --test` でのみ実行。`js/` を import し、`node:test`・`node:assert/strict` だけを使う（`node:fs` を使うのは列挙した例外だけ。本計画で `test/core/SpriteIconRules.list.test.js` を足す）。共有の補助モジュール・テスト以外の `.js` を置かない。先頭行に単一責務の JSDoc、補助関数にも JSDoc。
*   **責務の持ち主（開発資料2章）**：
    *   画面の配色（色の値） → `index.html` の配色の定義だけ（`--color-sprite-icon-backing` の値は変えず、コメントだけ直す）。
    *   画面の配置の値（領域の寸法） → `index.html` の `:root`・`body` だけ（アイコンの正方形の一辺20は領域の寸法でなく、絵の座標の約束。今と同じく JS（`SpriteIconRules`）に置く）。
    *   再描画・UI同期のきっかけ → `js/main.js` の `renderCurrentState` と各 `sync*` 関数・`applyMode`・`applyShapeType` だけ（例外：`js/wiring/` の配線のうち表示を同期するものは、担当の表示を同期する購読を持つ）。タスク4で `ToolIconWiring` に持たせる `matchMedia` の `change` の購読と描き直しは、担当の表示（`data-sprite-icon` のボタンのアイコンの`<canvas>`）だけを同期する購読なので、この例外の範囲に入る（ほかの表示の同期・`renderCurrentState` の呼び出しはしない）。
*   **関係するファイルの先頭の責務定義（今）**：
    *   `js/wiring/ToolIconWiring.js`：ツールパレットの「選択」「頂点の選択」のボタンへ、スプライトJS（asset/sprite/）を描いた `<canvas>` を入れる配線。判定・計算の規則は持たない。→ タスク4で「`data-sprite-icon` を持つボタンへ、`asset/sprite/` の同じ名前のスプライトJSを描いた `<canvas>` を入れ、`devicePixelRatio` が変わったら描き直す配線。判定・計算の規則は持たない（`SpriteIconRules`）」に直す。
    *   `js/core/SpriteFitRules.js`：スプライトの外枠を描画先の余白の内側へ収めて中央に置くための倍率と平行移動を求める規則（変えない）。
    *   `index.html` の先頭のコメント：ボタンのアイコンは、そのボタンの中身の1か所だけに書く（JSはボタンの中身を書き換えず、CSSの content で重ねない）。例外は `#tool-select`・`#tool-vertex`（ToolIconWiring が canvas を入れる）と `#unit-snap-unit-toggle`（UnitSnapGroup が数字を書く）。→ タスク2で直す。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   **1章 層の地図の `asset/sprite/` の行**：「ボタンのアイコンのスプライトJSの置き場（ボタンとの対応は2章の責務の持ち主の行）。本アプリの書き出しが作った生成物で、手で書き換えない。何もimportしない」に直す（対応の中身・`ICONS.md` は2章の行と重ねて書かない）。
*   **1章 import の表**：`js/wiring/     -> asset/sprite/  出元だけ: ToolIconWiring` の行を消す（静的な import が無くなり、検査3が列挙の古さとして咎めるため）。表の下の項（`check/` の項の並び）に「`wiring/ToolIconWiring` は `asset/sprite/` のスプライトJSを、ボタンの `data-sprite-icon` の値で実行時に動的 import する（表の外）」を足す。
*   **2章 責務の持ち主**：「ボタンとアイコンのスプライトJSのファイル名の対応 → `index.html` の各ボタンの `data-sprite-icon` だけ（`asset/sprite/ICONS.md` はその写しで、`test/core/SpriteIconRules.list.test.js` が突き合わせる）」の1行を足す。
*   **3章 ソースの引き方の「アイコンの絵」の項**：2本の名前を `tool-select.js`・`tool-vertex.js` に直し、「描き方の約束と一覧（写し。対応の持ち主は2章の行）は `asset/sprite/ICONS.md`、ボタンへ描く配線は `js/wiring/ToolIconWiring.js`、ファイル名の形・描くときの変換は `js/core/SpriteIconRules.js`」の形にする（色の約束・先頭のコメントの扱い・エンジンへ渡さないことは残す）。置いたファイルだけがアイコンになり置いていないボタンは中身のまま、というふるまいは `ToolIconWiring` の `drawToolIcons()` の JSDoc と `index.html` の先頭のコメントに書くので、資料には書かない。
*   **3章 自動テストの「書き方」の `node:fs` の例外の列挙**：`test/core/SpriteIconRules.list.test.js` は `node:fs` も使う、を足す。
*   （1章の `wiring/` の行の「`asset/sprite/` のスプライトの描画」は今のままで合う。変えない。）

## 3. タスクリスト
*   [x] タスク1: アイコンの規則のファイル `SpriteIconRules` とそのテストを作る
    *   **監査** : あり（新しい規則のファイル。ファイル名の受理・描ける形の判定・画素の計算）
    *   **対象ファイル** :
        *   `./js/core/SpriteIconRules.js` :（新規）
        *   `./test/core/SpriteIconRules.test.js` :（新規）
    *   **作業内容** :
        *   2章「全体の形」の `SpriteIconRules` の定数1つと関数4つを作る（何も import しない）。先頭に責務定義（3行以内。例：「責務: ボタンのアイコンのスプライトJSのファイル名の形・読めたモジュールが描ける形か・描くときの`<canvas>`の大きさと倍率・`devicePixelRatio`の変化を知る問い合わせを決める（状態・DOMを持たない規則）。`wiring/ToolIconWiring`の判定・計算を`node --test`で確かめるため`core/`に置く」）。
        *   各関数・定数に JSDoc（`@param`・`@returns`）。`computeSpriteIconCanvasLayout` の JSDoc に「ワールドの (0, 0)〜(SPRITE_ICON_SIZE, SPRITE_ICON_SIZE) が`<canvas>`の全体に重なる。平行移動は無く、`bounds` は使わない（収める計算はしない）」、`pickDrawableSprite` の JSDoc に「`draw` だけを見て `format`・`formatVersion`・`bounds` は見ない（同じ形のスプライトJSならどの版でも描ける）」、`isSpriteIconFileName` の JSDoc に「キャンバス名をこの名前にして出力（JS）すると同じファイル名になる文字だけ（`DocumentFileIO` のファイル名の変換で変わらない）。フォルダの外を指させない」を書く。
        *   テスト：`isSpriteIconFileName`（`tool-pen`・`option-align-horizontal-center`・`stroke-cap-round` は真。空・大文字・`_`・空白・`.`・`/`・`../x`・先頭/末尾/連続の `-`・文字列でない値は偽）、`pickDrawableSprite`（`{ default: { draw() {} } }` はその既定の export を返す。`null`・`undefined`・`{}`・`{ default: null }`・`{ default: { draw: 1 } }`・`{ default: {} }` は `null`。`bounds` が無くても返す）、`computeSpriteIconCanvasLayout`（1 → 20・20・1、2 → 40・2、1.5 → 30・1.5、1.33 → 27・1.35、0・負・`NaN`・`undefined`・`Infinity` → 1 とみなす）、`toResolutionMediaQuery`（2 → `(resolution: 2dppx)`、不正な値 → `(resolution: 1dppx)`）。
        *   `node --test`（`fail 0`）・`node tools/check-rules.js`（終了コード0）を確かめる。
        *   JSDoc の記載漏れが無いことを確かめる。本RESの「4. 詳細作業内容」のタスク1を記入する。開発資料に影響があれば2章『開発資料の更新予定』へ追記する（資料本体は直さない）。
*   [x] タスク2: `index.html` の対象の49個のボタンへ `data-sprite-icon` を付け、アイコンの決まりのコメントを直す
    *   **監査** : あり（ボタンとファイル名の対応の1か所を作る。今の照合を変えないことの確認が要る）
    *   **対象ファイル** :
        *   `./index.html` :（更新）
    *   **作業内容** :
        *   REQ の「対象のボタンとファイル名（49個）」の表のとおり、各ボタンの開きタグへ `data-sprite-icon="<ファイル名>"` を足す（`id` のあるボタンは `id` の直後に置く。小パネルのボタンは `data-fill-type`・`data-value` の直後に置く）。`fill-type-solid`・`fill-type-linear`・`fill-type-radial`、`stroke-position-inside`・`-center`・`-outside`、`stroke-cap-butt`・`-round`・`-square`、`stroke-join-miter`・`-round`・`-bevel`。ほかの属性・ボタンの中身（今のアイコン）・属性の並びのうち既存の部分は変えない。`#unit-snap-unit-toggle`・色の欄・基準点・［外す］・メニュー・右のパネルの列・小窓のボタンには付けない。
        *   先頭の HTML のコメント（5行目の「ボタンのアイコンは…」）を、次の内容に直す：ボタンのアイコンの元は、そのボタンの中身（絵文字・記号・字）の1か所だけに書く（JSはボタンの中身を書き換えず、CSSの content で重ねない）。例外：`data-sprite-icon="<ファイル名>"` を持つボタンは、`asset/sprite/<ファイル名>.js` が読めて描けたときだけ、起動時に `wiring/ToolIconWiring` が中身を描いた `<canvas>` に入れ替える（置いていなければ中身のまま。`#tool-select`・`#tool-vertex` は中身が空）。ボタンとファイル名の対応はこの属性の1か所だけに書き、`asset/sprite/ICONS.md` はその写し（ボタンを足す・名前を変えるときは `ICONS.md` の表も直す。`test/core/SpriteIconRules.list.test.js` が突き合わせる）。値は英小文字・数字・`-` だけで、`id` のあるボタンは `id` と同じ、`id` の無いボタンは「段の名前-値」。`#unit-snap-unit-toggle` の文字は palette/UnitSnapGroup が書く（今のまま）。※コメントの中では属性を `data-sprite-icon="…"` の形で書いてよい（テストは `<!-- … -->` を除いて読む）が、`<button` の語は書かない。
        *   CSS のコメントを直す（宣言は変えない）：`.icon-btn` の直前のコメントの「アイコンはindex.htmlのボタンの中身の文字だけに書く」を、上の決まりへの参照（「アイコンの元はボタンの中身。`data-sprite-icon` のボタンはスプライトの`<canvas>`に替わることがある（先頭のコメント）」）にする。`.icon-btn canvas` の直前のコメントの「`<canvas>`は#tool-select・#tool-vertexだけ（wiring/ToolIconWiringが入れる）。黒の矢印・白の矢印が暗い地でも見えるよう地を敷く」を、「`<canvas>`は`data-sprite-icon`のボタンへwiring/ToolIconWiringが入れるスプライトのアイコン（CSSピクセルで20×20。大きさはJSが付ける）。黒・白の絵が暗い地でも見えるよう、すべてのスプライトのアイコンに地を敷く（絵は変えない）」にする。配色の定義の `--color-sprite-icon-backing` の行のコメント「「選択」「頂点の選択」のボタンの中の<canvas>の地」を「スプライトのアイコン（`data-sprite-icon` のボタンの中の<canvas>）の地」にする（値は変えない）。
        *   線の設定の小パネル（`#stroke-settings-panel`）の欄の直前の HTML のコメントの「選択の欄を足す手順」の①（「この小パネルに data-stroke-option="<名前>" の欄（見出しと data-value のボタン）を足す」）に、「ボタンに data-sprite-icon="stroke-<名前>-<値>" を付け、asset/sprite/ICONS.md の表に行を足す（決まりは先頭のコメント）」を足す（②〜⑤と、手順の本体がここだけであることは変えない）。
        *   塗りの設定の小パネル（`#fill-settings-panel`）の先頭の HTML のコメントの「構成：塗りの種類の3つのボタン（button[data-fill-type]。…）」の括弧の中に、「各ボタンは data-sprite-icon="fill-type-<値>" を持つ（決まりは先頭のコメント）」を足す（種類のボタンを足すときに属性と `ICONS.md` の行を落とさないため。足す手順の項は作らない）。
        *   この時点では配線は作り直す前（`#tool-select`・`#tool-vertex` だけを描く）。コメントはタスク4の後の形で書く。
        *   `node --test`（`fail 0`）・`node tools/check-rules.js`（終了コード0）を確かめる。
        *   HTML・CSS のコメントの記載漏れが無いことを確かめる。本RESの「4. 詳細作業内容」のタスク2を記入する（付けた49個の一覧と、照合（`ToolPalette`・`FillSettingsPanel`・`StrokeSettingsPanel`・`FocusKeyYieldRules`）に当たらないことを確かめた結果を書く）。開発資料に影響があれば2章『開発資料の更新予定』へ追記する。
*   [x] タスク3: ファイル名の一覧 `asset/sprite/ICONS.md` と、一覧と `index.html` を突き合わせるテストを作る
    *   **監査** : あり（新しいテスト。`index.html`・Markdown の読み取り方を決める）
    *   **対象ファイル** :
        *   `./asset/sprite/ICONS.md` :（新規）
        *   `./test/core/SpriteIconRules.list.test.js` :（新規）
    *   **作業内容** :
        *   `ICONS.md`：見出しの後に描き方の短い説明を箇条書きで書く（REQ「`ICONS.md` の中身」のとおり：正方形は (0, 0)〜(20, 20)（左上が原点、y は下向き）・1が画面の1px（拡大・縮小しない）・色は描いたまま・灰色の地 `#999999` の上に出る・正方形の外は出ない・隠した図形は書き出しに入らないので下書きの枠に使える・キャンバス名を表のファイル名にして出力（JS）し `asset/sprite/` に置いてページを読み込み直す（出ないときはブラウザの再読み込みを強くする）・同じプロジェクトにまとめて描けば「開いているプロジェクトをzipで保存する」で一度に出せる・置いていないボタンは今のアイコンのまま・描けないファイルはそのボタンが今のままで、開発者ツールのコンソールに警告が出る）。続けて表を置く。列は「ファイル名」「場所」「今のアイコン」「ボタン（`title`）」。1列目は `` `ファイル名` ``。行は REQ の表の49行の順。「今のアイコン」は `index.html` のボタンの中身（`#tool-select`・`#tool-vertex` は「（中身は空。今は `tool-select.js` の黒い矢印）」「（中身は空。今は `tool-vertex.js` の白い矢印）」）。「ボタン（`title`）」は `index.html` の `title` をそのまま書く（分割・区間を消すは長い `title` の全文）。置いたかどうかの欄は作らない。表の後に「ボタンを足す・名前を変えるときは、`index.html` のボタンの `data-sprite-icon` とこの表の両方を直す（テストが突き合わせる）」を1行書く。
        *   テスト `test/core/SpriteIconRules.list.test.js`：先頭に単一責務の JSDoc（例：「`index.html` のボタンの `data-sprite-icon` と `asset/sprite/ICONS.md` の表のファイル名が食い違わないことを確かめる」）。`node:fs` の `readFileSync`（`new URL('../../index.html', import.meta.url)` などで読む。前例は `test/io/FileContentReader.guide.test.js`）と `isSpriteIconFileName` を使う。補助関数（`<!-- … -->` を除く・`<button …>` の開きタグを集めて属性を読む・`ICONS.md` の表の行の1列目の `` `…` `` を集める）は、このファイルの中に JSDoc 付きで書く。確かめること（2章 要件4）：集まりが同じ・どちらにも重複が無い・どの値も `isSpriteIconFileName` を満たす・`id` のあるボタンは値が `id` と同じ・`id` の無いボタンは値が `-<data-value>` か `-<data-fill-type>` で終わる・どちらの集まりも空でない。数（49）は書かない。
        *   `node --test`（`fail 0`）・`node tools/check-rules.js`（終了コード0）を確かめる。
        *   JSDoc の記載漏れが無いことを確かめる。本RESの「4. 詳細作業内容」のタスク3を記入する。開発資料に影響があれば2章『開発資料の更新予定』へ追記する（`node:fs` の例外の列挙はすでに挙げた）。
*   [x] タスク4: アイコンの配線 `ToolIconWiring` を作り直し、2本の矢印の名前を変える
    *   **監査** : あり（配線の作り直し・動的 `import()`・`devicePixelRatio` の購読。ファイルをまたぐ）
    *   **対象ファイル** :
        *   `./js/wiring/ToolIconWiring.js` :（更新。全体を作り直す）
        *   `./asset/sprite/select-arrow.js` → `./asset/sprite/tool-select.js` :（リネーム。中身は変えない）
        *   `./asset/sprite/vertex-arrow.js` → `./asset/sprite/tool-vertex.js` :（リネーム。中身は変えない）
        *   `./js/main.js` :（更新。「7. 左のツールバー」の `drawToolIcons();` の直前のコメントだけ）
    *   **作業内容** :
        *   2本の名前を変える（`mv`。`git mv` は使わない。中身は1バイトも変えない）。変えた後に、変える前と中身が同じことを（`git diff` を使わず、たとえば `git show HEAD:asset/sprite/select-arrow.js | cmp - asset/sprite/tool-select.js` のような読むだけの比べ方で）確かめ、結果を詳細作業内容に書く。
        *   `ToolIconWiring.js` を2章「全体の形」の配線のとおりに作り直す：先頭の責務定義（2章『参照する責務』の直した形）、`SPRITE_DIRECTORY_URL`、1つの`<canvas>`に描く関数、1つのボタンを読みにいって描く関数、`devicePixelRatio` の購読と描き直し、`drawToolIcons()`。import は `../core/SpriteIconRules.js` だけ（`SpriteFitRules`・`InputModes`・`asset/sprite/` の静的な import を消す）。判定・計算（ファイル名の受理・描ける形・画素の数と倍率・問い合わせの文字列）は `SpriteIconRules` を呼ぶだけにし、配線に書かない。場所（左のツールバー・オプションバー・小パネル・ステータスバー）で書き分けない。
        *   `drawToolIcons()` の JSDoc に書くこと：起動時に1回だけ呼ぶ（2回呼ばない）。対象は `index.html` の `button[data-sprite-icon]` 全部で、対応の1か所は `index.html` の属性（このファイルはファイル名の表を持たない）。置いたファイルの一覧は持たず、全部を並行して読みにいく（無いファイルはブラウザがコンソールに404を出すが、知らせない）。読めたが描けない・描く途中で失敗したものは `console.warn` を1行出して中身のまま。中身の入れ替えは描き終えてから。スプライトJSのうち `draw` だけを使う。`devicePixelRatio` が変わったら、描いたアイコンを全部描き直す（ファイルは読み直さない。描き直しに失敗したものは前の`<canvas>`のまま）。正方形の外・`bounds` の扱いは `SpriteIconRules.computeSpriteIconCanvasLayout` の JSDoc を参照。ほかの関数にも JSDoc（`@param`・`@returns`）。
        *   `main.js`：`drawToolIcons();` の直前に1行のコメントを足す（例：「// ボタンのアイコン（index.htmlのdata-sprite-iconを持つボタン全部。左のツールバーのほか、オプションバー・小パネル・ステータスバー）をasset/sprite/のスプライトJSで描く（wiring/ToolIconWiring。読めたものから非同期で替わる）」）。import の行・呼び出しの位置・ほかの行は変えない。
        *   `grep` で `js/`・`test/`・`index.html`・`tools/` に `select-arrow`・`vertex-arrow` が残っていないことを確かめる（開発資料の3章の「アイコンの絵」の項に残る2本の旧名はタスク5で直す。残りの所があれば詳細作業内容に書く）。
        *   `node --test`（`fail 0`）を確かめる。`node tools/check-rules.js` は、2章「各タスクの終わりの検査」のとおり、開発資料の import の表の `js/wiring/ -> asset/sprite/` の行の「列挙が古い」1件だけで落ちる見込み。**検査の出力（違反の行すべてと終了コード）を、そのまま本RESの「4. 詳細作業内容」のタスク4に書く**。それ以外の違反があれば直す。
        *   JSDoc の記載漏れが無いことを確かめる。本RESの「4. 詳細作業内容」のタスク4を記入する（テストプレイで確かめてほしい所：REQ の「テストプレイで確かめること」1〜8）。開発資料に影響があれば2章『開発資料の更新予定』へ追記する。
*   [x] タスク5: 開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する（固定タスク）
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   2章『開発資料の更新予定』（タスク1〜4で追記した分を含む）を確かめ、資料冒頭の記載基準に従って反映する（今の形だけを書き、Phase・経緯・REQ/RES への参照を書かない。ファイルの責務・決まり・手順はソースにあるので書き写さない）。
        *   反映の後に `node tools/check-rules.js` が終了コード0に戻ること（タスク4の後の「列挙が古い」1件が消えること）と、`node --test`（`fail 0`）を確かめる。
        *   本RESの「4. 詳細作業内容」のタスク5を記入する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: アイコンの規則のファイル `SpriteIconRules` とそのテストを作る
*   **作業内容** :
    *   `js/core/SpriteIconRules.js`（新規・何も import しない）に `SPRITE_ICON_SIZE`・`isSpriteIconFileName`・`pickDrawableSprite`・`computeSpriteIconCanvasLayout`・`toResolutionMediaQuery` を作った。先頭に責務定義、全てに JSDoc（指示された3関数の注記を含む）。内部補助 `normalizeDevicePixelRatio`（不正な値を1にする）を非公開で置いた。
    *   `test/core/SpriteIconRules.test.js`（新規）に指示の全ケースを書いた。
    *   `node --test`：fail 0（6789件合格）。`node tools/check-rules.js`：終了コード0。初回は新規テストの先頭コメントに「責務」の語が無く [header] 違反が出たので「責務:」を足して解消した。
    *   `pickDrawableSprite` は既定の export が object または function で `draw` が関数なら返す（function 型の既定 export も許容）。

### タスク2: `index.html` の対象の49個のボタンへ `data-sprite-icon` を付け、アイコンの決まりのコメントを直す
*   **作業内容** :
    *   `index.html` の49個のボタンの開きタグへ `data-sprite-icon` を付けた（`id` のあるボタンは `id` の直後、小パネルは `data-fill-type`・`data-value` の直後）。一覧：`tool-select`・`tool-vertex`・`tool-pan`・`tool-eyedropper`・`tool-fill`・`tool-gradient`・`tool-underlay`・`tool-pen`・`tool-freehand`・`tool-curve`・`tool-arc`・`tool-rect`・`tool-circle`（13）／`option-stroke-toggle`・`option-fill-toggle`・`option-fill-settings`・`option-stroke-settings`・`option-size-lock`・`option-flip-horizontal`・`option-flip-vertical`・`option-align-left`・`-horizontal-center`・`-right`・`-top`・`-vertical-center`・`-bottom`・`option-distribute-horizontal`・`-vertical`・`option-split-at-vertices`・`option-delete-segments`（18）／`fill-type-solid`・`-linear`・`-radial`（3）／`stroke-position-inside`・`-center`・`-outside`、`stroke-cap-butt`・`-round`・`-square`、`stroke-join-miter`・`-round`・`-bevel`（9）／`view-outline-toggle`・`view-background-toggle`・`view-grid-toggle`・`view-underlay-toggle`・`unit-snap-toggle`・`view-fit`・`view-reset`（7）。計49（`<button` の要素に付いた数が49）。`#unit-snap-unit-toggle`・色の欄・基準点・［外す］・メニュー・右のパネルの列・小窓には付けていない。
    *   コメントを直した：先頭のコメント（5行目）、`.icon-btn` の直前、`.icon-btn canvas` の直前、`--color-sprite-icon-backing` の行、線の設定の小パネルの手順①、塗りの設定の小パネルの構成。いずれも指示の内容。HTML・CSS のコメントに `<button` の語は書いていない。
    *   照合に当たらないこと：`ToolPalette` は `[id^="tool-"]`、`FillSettingsPanel` は `button[data-fill-type]`、`StrokeSettingsPanel` は `[data-stroke-option]`・`button[data-value]`、`FocusKeyYieldRules` は `aria-pressed` の有無、`OptionBarTransformGroup` は `[data-reference-point]` で見ており、`data-sprite-icon` は新しい属性名なのでどれにも当たらない（既存の属性・並びは変えていない。diff は49行の追加行とコメント6か所だけ）。
    *   `node --test`：fail 0（6789件合格）。`node tools/check-rules.js`：終了コード0。

### タスク3: ファイル名の一覧 `asset/sprite/ICONS.md` と、一覧と `index.html` を突き合わせるテストを作る
*   **作業内容** :
    *   `asset/sprite/ICONS.md`（新規）：先頭に描き方の箇条書き、続けて表（ファイル名・場所・今のアイコン・ボタン（`title`））の49行（REQ の表の順）、末尾に「ボタンを足す・名前を変えるときは…」の1行。「今のアイコン」・`title` は `index.html` から機械的に写した（長い `title` は全文。`tool-select`・`tool-vertex` の「今のアイコン」は指示の文言）。置いたかどうかの欄は無い。
    *   `test/core/SpriteIconRules.list.test.js`（新規）：`node:fs` の `readFileSync` で `index.html`・`ICONS.md` を読む。補助関数 `readAttribute`・`collectIconButtons`（`<!-- … -->` を除いて `<button …>` の開きタグを集める）・`collectTableNames`（表の行の1列目の `` `…` ``）・`findDuplicates` に JSDoc を付けた。確かめること：どちらの集まりも空でない・重複が無い・集まりが同じ・どの値も `isSpriteIconFileName` を満たす・`id` ありは値が `id` と同じ、`id` 無しは `-<data-value か data-fill-type>` で終わる。数（49）は書いていない。
    *   `node --test`：fail 0（6794件合格）。`node tools/check-rules.js`：終了コード0（違反0件）。
    *   タスク2の記載の訂正：タスク2の「計49」の根拠を、`<button` の要素に付いた数が49、の形に直した（コメント中の書式例を含めると `grep -c data-sprite-icon index.html` は52行になる）。

### タスク4: アイコンの配線 `ToolIconWiring` を作り直し、2本の矢印の名前を変える
*   **作業内容** :
    *   `asset/sprite/select-arrow.js` → `tool-select.js`、`vertex-arrow.js` → `tool-vertex.js` を `mv` で名前変更。`git show HEAD:… | cmp - …` で2本とも変更前と同一（SAME1・SAME2）。
    *   `js/wiring/ToolIconWiring.js` を作り直した。import は `../core/SpriteIconRules.js` だけ。`SPRITE_DIRECTORY_URL`、`createIconCanvas`（1つの`<canvas>`に描く）、`loadAndDrawIcon`（1ボタンを動的 import して描く。import 失敗は無言、描けない形・描画例外は `console.warn`、入れ替えは描き終えてから）、`redrawAllIcons`、`watchDevicePixelRatio`（`matchMedia` の `change` を `{ once: true }` で購読し、描き直して購読し直す。`matchMedia` が無ければ購読しない）、`drawToolIcons()`（`button[data-sprite-icon]` 全部。受理できない値は `console.warn` して読まない）。全関数に JSDoc、先頭に責務定義。
    *   `js/main.js`：`drawToolIcons();` の直前にコメント1行を足しただけ。
    *   `grep` で `js/`・`test/`・`index.html`・`tools/` に `select-arrow`・`vertex-arrow` は残っていない（資料の3章の旧名はタスク5で直す）。
    *   `node --test`：6794件合格、fail 0。
    *   `node tools/check-rules.js` の出力（全部）：
        ```
        PROJECT_ARCHITECTURE.md:77 [import] 列挙が古い: 出元だけ: のファイル js/wiring/ToolIconWiring.js に、この行に当たる importが無い
        違反 1 件
        ```
        終了コード 1。見込みどおり、落ちる違反はこの1件だけ（タスク5で資料の行を消して0に戻す）。
    *   テストプレイで確かめてほしい所：REQ「テストプレイで確かめること」1〜8（置いたファイルがアイコンになる・無いボタンは今のまま・2本の矢印が左上に寄って出る・別解像度への移動で描き直すなど）。

### タスク5: 開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する（固定タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` へ2章『開発資料の更新予定』の全項目を反映した：1章 `asset/sprite/` の行の直し／import の表の `js/wiring/ -> asset/sprite/` の行を削除し、表の下の `check/` の項の次に `ToolIconWiring` の動的 import の項を追加／2章 責務の持ち主にボタンとファイル名の対応の1行を追加／3章「アイコンの絵」の項を `tool-select.js`・`tool-vertex.js` と配線・規則・一覧の所在の形に直した／3章 `node:fs` の例外の列挙に `SpriteIconRules.list.test.js` を追加。
    *   `node tools/check-rules.js`：「検査に合格（違反 0 件）」、終了コード0。`node --test`：pass 6794・fail 0。

## 5. 懸念事項・要確認ポイント
*   **【発注者承認済み（2026-12-15）】タスク4の後に `node tools/check-rules.js` が1回だけ落ちる**：2章「各タスクの終わりの検査」のとおり。動的 `import()`（ファイル名を変数で渡す）は検査3の `extractImports` が読まないため、静的な import を消すと、開発資料の import の表の `js/wiring/ -> asset/sprite/ 出元だけ: ToolIconWiring` の行が「列挙が古い」になる。個別のタスクでは資料を書き換えられない決まりと両立しないため、REQ の「各タスクの後に終了コード0」をタスク4の後の1回だけ満たせない。条件として、落ちる違反が上の行の「列挙が古い」1件だけであることをタスク4の詳細作業内容に検査の出力で示し、タスク5で終了コード0に戻す（前例：`_log/res/closed/261208_1952_RES_Phase17-01a_Bezier_Handles.md` の a-8 で発注者が同じ形を認めた）。検査のスクリプトは変えない（REQ の「検査のスクリプトを変える必要」には当たらない）。この1回の落ちを認めるかを、本RESの承認で決めてほしい。
    *   **発注者の判断（2026-12-15、チャットで回答）**：この組み方を認める。条件は、タスク4の後に落ちる違反が import の表の `js/wiring/ -> asset/sprite/` の行の「列挙が古い」1件だけであることをタスク4の詳細作業内容に検査の出力で示すことと、タスク5でその行を消して終了コード0に戻すこと。
    *   **採らなかった案（認められないときの代わりの組み方）**：静的な import の除去を最終タスクへ寄せる。タスク4で作り直す `ToolIconWiring` に、名前を変えた `asset/sprite/tool-select.js`・`tool-vertex.js` への静的な import を仮に残し（検査3の資料の行が合ったままになり、タスク4の後も終了コード0）、タスク5でその2行の import を消すのと同時に資料の import の表の行も消す。不利な点：タスク4〜5の間、2本の矢印だけ静的な import と動的 `import()` の二重の道になる／固定タスク5（資料の反映）にコードの変更が混ざる。
*   **2本の矢印の名前の変更を `git mv` でなく `mv` で行う**：REQ は `git mv` と書くが、実装AIはリポジトリの状態を変える git 操作をしない決まりのため、ファイルシステムの移動で名前だけ変える。中身が同じなので、オーケストレータのコミットで名前の変更として記録される見込み。
*   **画素の格子にそろえた倍率**：REQ は「`devicePixelRatio` 倍の変換だけを掛けて」とする。`20 × devicePixelRatio` が整数でないとき（例：1.33 → 26.6）、`<canvas>` の画素数は丸めた27になるので、倍率を `27 / 20 = 1.35` にして正方形を `<canvas>` の全体にちょうど重ねる（`devicePixelRatio` そのままの1.33だと、右・下に0.4画素の描かれない帯ができる）。`20 × devicePixelRatio` が整数（1・1.25・1.5・2 など）なら `devicePixelRatio` と同じ値。
*   **読めない JS（構文の誤り）は知らせない**：REQ の決定どおり、`import()` が失敗したもの（ファイルが無い・JSとして読めない）はどちらも知らせない（区別できないため）。構文の誤りはブラウザ自身がコンソールにエラーを出す。テストプレイ5の「中身が空の `.js`」は読めて既定の export が無いので `console.warn` が出る。「壊れた `.js`」が構文の誤りなら `console.warn` は出ない（ボタンは今のままで、空にならない）。
*   **`SpriteFitRules.js` の先頭の責務定義**：3行目に「DOM・Canvasに依存する`wiring/ToolIconWiring`には置かず」とあり、作り直しの後は `ToolIconWiring` が使わなくなるので、理由の書き方が今の形と少しずれる（`ThumbnailRules`・`SpriteRasterizer` が使うので規則としては残る）。REQ が「変えない」とするため直さない。直すなら別の指示で。
*   **`index.html` のコメントの中の `<button`**：テストは `<!-- … -->` を除いて `<button …>` を読むが、CSS のコメント（`<style>` の中の `/* … */`）は除かない。CSS のコメントに `<button` と `data-sprite-icon="` を並べて書かないこと（タスク2の作業内容に書いた）。
*   **起動時の読み込みの数**：置いていないボタンの分（初めは47個）の404がコンソール・ネットワークに並ぶ（REQ の決定で許す）。性能の改善は目的にしない。
*   **本計画のために読んだ、【関係する範囲】の外のもの**：
    *   `js/core/FocusKeyYieldRules.js`（`isToggleButtonElement`）・`js/palette/` の `ToolPalette`・`OptionBarStyleGroup`・`OptionBarAlignGroup`・`OptionBarSizeGroup`・`OptionBarSplitGroup`・`OptionBarTransformGroup`・`UnitSnapGroup`（`querySelector`・`textContent` の `grep`）：属性を足しても照合が変わらないこと、JS がボタンの中身を書き換えないこと（`UnitSnapGroup` の `#unit-snap-unit-toggle` だけ）を確かめるため。
    *   `js/io/DocumentFileIO.js`（ファイル名の変換の正規表現の `grep`）：英小文字・数字・`-` の名前が出力（JS）で変わらないことを確かめるため。
    *   `js/io/CodeExporter.js`（`draw`・`export default` の `grep`）：書き出したJSの `draw` が `this` を使わないこと（既定の export のメソッドとして呼んでよいこと）を確かめるため。
    *   `_log/res/closed/261208_1952_RES_Phase17-01a_Bezier_Handles.md`（「列挙が古い」の該当行）：個別のタスクで資料を書き換えられないときの検査の落ちの前例を確かめるため。
    *   最初の `grep`（`drawToolIcons` などの語）が `_doc/` の行にも当たって出力に出たが、その内容は計画に使っていない。

### Interrupt: スプライトのアイコンの灰色の地をやめる（テストプレイの後の修正）
* 参照元REQ（追加分）: チャット直接指示（`261215_1107_RES_Interrupt_Sprite_Icons` への追記型REQ）

#### 追加作業目的
* 発注者のテストプレイの判断（2026-12-15）：スプライトのアイコンの灰色の地（`#999999`）をやめ、アイコンの後ろをツールバーのボタンそのものの見た目にする。元の「色：描いたまま。灰色の地を残す」の決定を発注者が変えたもの。アイコンの色は発注者がスプライト側で調整する。

#### 対象ファイル
* `./index.html` : 更新（`.icon-btn canvas` の `background-color`・`border-radius` を削除、直前のコメントを直す、`--color-sprite-icon-backing` とそのコメントを削除）
* `./asset/sprite/ICONS.md` : 更新（描き方の色の説明）

#### 対応: 地の CSS・変数・説明を消した
* `.icon-btn canvas` は `display: block` だけにした（`<canvas>` の背景は透明で、ボタンの地・ホバー・押し込みがそのまま見える）。直前のコメントは「地は敷かない…暗い地で見える色で描くのはスプライトの側」に直した。
* `--color-sprite-icon-backing` を `:root` から消した。`grep` で、ほかに使い手が無いことを確かめた（js・test・index.html に残りなし）。
* `ICONS.md` の描き方を「ボタンの暗い地の上にそのまま出る（地は敷かない）。暗い地でも見える色で描く」に直した。`.tool-btn` の地は `transparent`（パネルの地が透ける）で、専用の色の値は無いため、値は書いていない。
* `js/wiring/ToolIconWiring.js`・`js/core/SpriteIconRules.js` に「灰色の地」「地を敷く」に当たる記述は無く、変えていない。`asset/sprite/` の JS・テストも変えていない。
* `PROJECT_ARCHITECTURE.md` への影響：なし。
