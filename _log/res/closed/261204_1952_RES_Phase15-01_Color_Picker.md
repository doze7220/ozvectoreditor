# RES: 作業計画・作業レポート (Phase 15-01) : 自前のカラーピッカーと半透明の色
* 参照元REQ: `./_log/req/261204_1941_REQ_Phase15-01_Color_Picker.md`

## 1. 作業目的
オプションバーの線・塗りの色の欄（今はブラウザ標準の`<input type="color">`）を、押すとその欄のすぐ下に開く自前のカラーピッカーの小窓に置き換え、線・塗りに半透明の色（`#rrggbbaa`）を使えるようにする。手本はPhotopeaのカラーピッカーの並び（色の四角・色相の帯・アルファの帯・16進の欄・不透明度の欄・新旧の色見本・［OK］［キャンセル］）で、配色は今の画面の配色に合わせる。

開いてから［OK］までの間の色の変化は図形と直前に使った値へその場で映し、［OK］で1件の取り消しの単位として記録し、［キャンセル］で開く前（図形ごとの元の色・線と塗りのあり/なし・直前に使った値）へ戻す。カラーピッカーの部品は「線」「塗り」を知らず、初めの色と出す位置の手がかりと知らせ先だけを受け取る形にし、後のグラデーションの色の欄からも同じ部品で開けるようにする。色の変換と受理の規則は、状態を持たずDOMに触れない規則のファイル1か所に置いて自動テストで確かめる。

色は今までどおり文字列のまま持ち、不透明な色は`#rrggbb`、半透明の色だけを`#rrggbbaa`にする。作業データ・書き出し形式・図形の描き方・PNG出力は色の文字列を中身を見ずに通しているので変えず、版も上げない（どちらも5のまま）。

## 2. アーキテクチャ設計

### カラーピッカーの部品の分け方（最初に決める表）
| 受け持ち | フォルダ／ファイル | 持つもの | 持たないもの |
|---|---|---|---|
| DOMの部品 | `js/palette/ColorPickerDialog.js`（新規） | 小窓`<dialog id="color-picker-dialog">`の開閉（`showModal()`・押した色の欄のすぐ下へ置く）、色の四角・色相の帯・アルファの帯の押下と引き（`setPointerCapture`。要素に対する割合を生のまま知らせる）、16進の欄・不透明度の欄の`input`の通知とフォーカスが外れたときの書き戻し、新旧の色見本・つまみの位置の表示（`render(view)`）、開いている間のキーを後ろへ渡さないこと（`document`のcaptureの`keydown`）、`Esc`・`Enter`・［OK］・［キャンセル］の通知 | import（何もimportしない）、色の変換・受理・割合の切り詰め、線・塗り、図形・`VectorModel`・`ShapeStyleEditor` |
| 色の変換と受理の規則 | `js/edit/ColorRules.js`（新規） | 色の文字列（16進3・4・6・8桁）の読み、色の文字列の書き（不透明は`#rrggbb`・半透明は`#rrggbbaa`、小文字）、16進の欄の受理（`#`の有無・大文字小文字・前後の空白を問わず3・6・8桁）、不透明度の欄の受理（0〜100の整数）、不透明度の%とアルファ（0〜255）の換算と丸め、色相・彩度・明度とRGBの変換（灰色・黒のときに色相・彩度を保つ）、カラーピッカーの状態（色相・彩度・明度・アルファ）の更新（四角・帯の割合の0〜1への切り詰め、欄の受理）と表示内容の算出、色相の帯の色の並び | 状態、DOM、import、線・塗り |
| 開く／確定／取り消しの配線 | `js/wiring/ColorPickerWiring.js`（新規） | 部品の生成、開いている間のカラーピッカーの状態（`ColorRules`の状態）と開いたときの色の保持、部品からの知らせを`ColorRules`へ渡して結果を部品へ当てること、色が変わったときに`onChange(color)`・［OK］で`onCommit(color)`・［キャンセル］で`onCancel()`を呼んだ側へ知らせること | 色の計算（`ColorRules`へ渡すだけ）、線・塗り、図形・履歴 |
| 図形と直前に使った値への反映 | `js/edit/ShapeStyleEditor.js`（更新） | 開いた記録（`beginColorEdit(target)`）、色を動かしたときの図形と直前に使った値への反映（`previewColorEdit(color)`。履歴に記録しない）、［OK］で開く前の色へ戻してから`beginEdit()`→色→`commitEdit()`の1件として記録（`commitColorEdit(color)`。色を動かしていないときは混在のときだけ記録する。発注者の決定（2026-12-04）。要件2）、［キャンセル］で図形ごとの元の色・直前に使った値・覚えている色へ戻す（`cancelColorEdit()`） | DOM、小窓の開閉 |
| 色の欄の表示と押下の通知 | `js/palette/OptionBarStyleGroup.js`（更新） | 色の欄（`<button>`）の色見本の表示（市松模様の上に色）・混在/表示できない色の覆い・`title`、押下で`onColorOpen(target, anchorElement)` | 小窓、色の変換 |
| 線・塗りと小窓をつなぐ | `js/main.js`（更新） | `ColorPickerWiring`の生成と、`onColorOpen`で`shapeStyleEditor.beginColorEdit(target)`の色・押した欄の要素・3つの知らせ先（`previewColorEdit`・`commitColorEdit`・`cancelColorEdit`）を`colorPickerWiring.open`へ渡すこと | 判定・計算 |
| 色の欄の表示用の変換 | `js/edit/StylePanelRules.js`（更新） | `toColorInputValue`（中身は`ColorRules.normalizeHexColor`を呼ぶだけ。受ける色に`#rrggbbaa`・`#rgba`が加わる） | 変換の規則そのもの |
| 画面 | `index.html`（更新） | 小窓のHTML・CSS・寸法（`:root`）・新しく要る色（配色の定義）、色の欄の`<button>`とCSS | 値の計算 |

### 全体の流れ
```
オプションバーの色の欄（<button>）を押す
  └ palette/OptionBarStyleGroup: actions.onColorOpen('stroke'|'fill', 押した<button>)
      └ main.js openStyleColorPicker(target, anchorElement)
          ├ color = shapeStyleEditor.beginColorEdit(target)   … 開いた記録を作り、色の欄に出ている色（#rrggbb／#rrggbbaa）を返す。開けなければ null
          └ colorPickerWiring.open({ color, anchorElement, onChange, onCommit, onCancel })（false なら shapeStyleEditor.cancelColorEdit()）
              ├ state = ColorRules.pickerStateFromColor(color)（null なら開かず false）
              ├ dialog.render(ColorRules.buildColorPickerView(state, color)) → dialog.open(anchorElement)（押した欄の下に showModal）
              ├ 四角・帯の押下／引き → dialog.onSquarePointer(x, y)／onHuePointer(y)／onAlphaPointer(y)（要素に対する割合。切り詰めない）
              │   16進の欄・不透明度の欄の input → onHexInput(text)／onOpacityInput(text)
              │     └ wiring: next = ColorRules.updateStateFrom…(state, …)（不正なら null → 何もしない）
              │         → dialog.render(view) → 色の文字列が変わったときだけ onChange(color)
              │             └ main.js: shapeStyleEditor.previewColorEdit(color)（図形と直前に使った値へ映す。記録しない）
              ├ ［OK］／Enter（［キャンセル］にフォーカスがあるときを除く）→ dialog.close() → onCommit(今の色) → shapeStyleEditor.commitColorEdit(color)（色を動かしたときは1件で記録。動かしていなければ、混在のときだけ1件・それ以外は何も変えず記録しない。発注者の決定（2026-12-04））
              └ ［キャンセル］／Esc／dialog の cancel → dialog.close() → onCancel() → shapeStyleEditor.cancelColorEdit()（開く前へ戻す。記録しない）
model.onChange → syncOptionBarStyleGroup（今のまま）→ 色の欄の色見本も映した色で描き直される
```
*   import の向きの確認（`PROJECT_ARCHITECTURE.md`の`import-rules`の表。**表は変えない**。表にない向きを足すと各タスクの後の`node tools/check-rules.js`が通らないため、表に収まる形にした。規則のファイルを`core/`ではなく`edit/`に置くのはこのため：`StylePanelRules`は`js/edit/ -> js/core/`の「出元だけ」に無く、`core/`に置くと表を変えないと`StylePanelRules`から呼べない）：
    *   `edit/StylePanelRules` → `edit/ColorRules`（`js/edit/ -> js/edit/`）。
    *   `wiring/ColorPickerWiring` → `edit/ColorRules`・`palette/ColorPickerDialog`（`js/wiring/ -> js/core/ js/edit/ js/palette/`。`MenuBarWiring`が`edit/ShapeOrderRules`をimportする前例がある）。
    *   `main.js` → `wiring/ColorPickerWiring`（`js/main.js -> … js/wiring/`）。
    *   `palette/ColorPickerDialog`・`edit/ColorRules`は何もimportしない。
    *   `ShapeStyleEditor`のimportは変えない（受理は今までどおり`StylePanelRules`の`toColorInputValue`）。
*   表で照らせない向きのうち変わるもの：「`edit/`内のimportは、1件の編集操作の手順・UIの手順がその規則をimportする形だけ」に、規則の`StylePanelRules`が規則の`ColorRules`をimportする形が加わる（最終タスクで開発資料へ反映。「開発資料の更新予定」）。

### 計画時に確かめた事実（要件3・5。直さずに済むこと）
*   図形の`draw`（`shapes/Rect.js`・`Ellipse.js`・`Line.js`・`Curve.js`・`Path.js`）は`ctx.fillStyle = this.fillColor`・`ctx.strokeStyle = this.strokeColor`で色の文字列をそのまま入れ、`globalAlpha`を使わない。`core/CompoundPathRenderer.js`は`typeof … === 'string'`で有無だけを見る。サムネイル（`core/ThumbnailRenderer.js`）は図形の写しの`draw`を呼ぶだけ。→ `#rrggbbaa`はCanvasがそのまま半透明で描く（線と塗りの重なりは濃く見える。仕様どおり）。
*   `shapes/ShapeDataValidation.js`・`io/DrawElementReader.js`・`io/SpriteSerializer.js`は色を`typeof === 'string'`でだけ見る。書き出したJSの描画処理（`io/CodeExporter.js`の`DRAW_SOURCE`）も`ctx.fillStyle = element.fillColor`・`ctx.strokeStyle = element.strokeColor`で、`globalAlpha`を明示しない。PNG出力はその`draw`で描く。→ 作業データ・書き出し・読み込み・PNG出力は変えず、版も上げない。
*   スポイト（`StyleEyedropper`）は`sampleStyleFromShape`の結果（色の文字列そのまま）を`applyStyle`へ渡し、`applyStyle`は値を検証・変換しない。→ アルファもそのまま写る（テストを置くだけ）。
*   `VectorModel.updateShapeStyles`はidで図形を探して代入し、`updateNewShapeStyle`は値を検証しない（どちらも値が変わったときだけ通知する）。

### 要件1: カラーピッカーの小窓の構成
*   **画面（`index.html`）**：`<body>`の末尾、`#png-export-dialog`の後に`<dialog id="color-picker-dialog" class="color-picker-dialog" aria-label="カラーピッカー">`を置く。`<form>`は使わない（`Enter`の扱いを`ColorPickerDialog`の1か所にするため。`#png-export-dialog`と同じ）。中の要素とid（`ColorPickerDialog`はこのidで解決する）：
    *   色の四角`#color-picker-square`（横＝彩度0→1、縦＝明度1→0）とそのつまみ`#color-picker-square-thumb`（子要素）。
    *   色相の帯`#color-picker-hue`（縦。上端＝色相360°、下端＝0°。帯の色の並びは`ColorRules.buildHueGradientColors()`の色をJSが`background-image`の`linear-gradient(to bottom, …)`にして入れる）とつまみ`#color-picker-hue-thumb`。
    *   アルファの帯`#color-picker-alpha`（縦。上端＝不透明、下端＝透明。市松模様の上に、`#color-picker-alpha-fill`（子要素。今の色の不透明→透明の`linear-gradient(to bottom, …)`をJSが入れる）を重ねる）とつまみ`#color-picker-alpha-thumb`。
    *   新旧の色見本：新＝`#color-picker-new`、旧（開いたときの色）＝`#color-picker-old`。それぞれ市松模様の要素の中に置き、`background-color`をJSが入れる。上が新・下が旧（Photoshop・Photopeaと同じ並び）。見出しの文字「新規」「現在」は付けてよい（文言は実装で決めてよいが、2つを区別できること）。
    *   16進の欄`#color-picker-hex`（`<input type="text" spellcheck="false" maxlength="9">`。表示は`#rrggbb`の6桁）。
    *   不透明度の欄`#color-picker-opacity`（`<input type="number" min="0" max="100" step="1">`。表示は0〜100の整数）と単位の文字`%`。
    *   ［OK］`#color-picker-ok`・［キャンセル］`#color-picker-cancel`（`<button type="button" class="tool-btn">`）。
    *   並び：左から色の四角・色相の帯・アルファの帯、その右の列に新旧の色見本・16進の欄・不透明度の欄・［OK］［キャンセル］（Photopeaの並び）。
    *   入れないもの：RGB・HSBの数値の欄、色見本の一覧・最近使った色、画面の色を拾う機能、見出しの帯（小窓は引いて動かさないため）。
*   **寸法（`index.html`の寸法の`:root`に足す。名前は`--color-`で始めない＝配色の名前と区別する）**：`--picker-square-size: 200px`（色の四角の一辺。帯の高さも同じ）、`--picker-bar-width: 16px`（色相・アルファの帯の幅）、`--picker-swatch-width: 64px`・`--picker-swatch-height: 24px`（新旧の色見本1つの幅・高さ）、`--picker-field-width: 80px`（16進・不透明度の欄の幅）、`--picker-anchor-gap: 4px`（押した色の欄の下端と小窓の上端の間）、`--checker-size: 8px`（市松模様の1マスの一辺。オプションバーの色の欄・アルファの帯・新旧の色見本で共有）。値は目安で、見た目の調整で変えてよい（変えるのはこの`:root`の値だけ）。
*   **色（配色の定義の`:root`に足す。値は1つの値につき1回だけ書く決まりに従う）**：
    *   `--color-black: #000000;`（下の3つの名前が指す黒）を足し、今の`--color-menu-text: #000000;`を`--color-menu-text: var(--color-black);`にする（値は変わらない。`--color-red`・`--color-white`と同じ形）。
    *   **名前を足す位置と、白・黒の行のコメントの数**（`--color-red`の「下の2つの名前が指す赤」と同じく、指す側の名前を指される名前のすぐ下に続けて並べ、コメントの数をその名前の数に合わせる）：今の`--color-compound-folder-icon`と`--color-white`の行の間に`--color-checker-dark`を置く。`--color-white`の行のコメントを「下の5つの名前が指す白」に直し、そのすぐ下を`--color-folder-hole`・`--color-menu-background`（今のまま）・`--color-checker-light`・`--color-picker-square-white`・`--color-picker-thumb`の順にする。続けて`--color-black`（コメント「下の3つの名前が指す黒」）、そのすぐ下を`--color-picker-square-black`・`--color-picker-thumb-outline`・`--color-menu-text`（今の行を`var(--color-black)`にしたもの）の順にし、その後に今の`--color-menu-key-text`以下が続く。白・黒を指す名前を実装で増減したときは、コメントの数を実際にすぐ下に並ぶ名前の数に合わせる。
    *   `--color-checker-light: var(--color-white);`（市松模様の明るいマス）、`--color-checker-dark: #cccccc;`（市松模様の暗いマス）。
    *   `--color-picker-square-white: var(--color-white);`（色の四角の左端＝彩度0へ重ねる白）、`--color-picker-square-black: var(--color-black);`（色の四角の下端＝明度0へ重ねる黒）。この2つの行のコメントに「純白・純黒でないと色の四角の見た目が求めた色とずれる」と書く（`--color-white`・`--color-black`を指す理由。監査の指摘）。
    *   配色の定義のコメントの「例外」の項（`index.html`の配色の定義の`:root`の直前のコメントの「・例外：…キャンバスの中の色（core/CanvasManager）とスプライトの絵（asset/sprite/）は対象外。」の行）に、「JSが要素の style に入れる、利用者の色（図形の色）と、ColorRules が求めた色（カラーピッカーの色相の帯・色の四角の地・アルファの帯・色見本、オプションバーの色の欄の色見本）は対象外」を書き足す（これらは画面の配色ではなく、JSが要素の`style`に入れる値。カラーピッカーの中だけでなく、オプションバーの色の欄の色見本（`OptionBarStyleGroup`が入れる利用者の色）も含める。監査の指摘）。
    *   `--color-picker-thumb: var(--color-white);`（つまみの線）、`--color-picker-thumb-outline: var(--color-black);`（つまみの線の外側の縁。明るい色の上でも見えるように）。
*   **CSS**：
    *   市松模様は共通のクラス`.color-checker`（`--color-checker-light`・`--color-checker-dark`・`--checker-size`で描く。例：`background: repeating-conic-gradient(var(--color-checker-dark) 0% 25%, var(--color-checker-light) 0% 50%) 0 0 / calc(var(--checker-size) * 2) calc(var(--checker-size) * 2);`）を1つ置き、アルファの帯・新旧の色見本・オプションバーの色の欄で使う。
    *   色の四角は`background-color`（JSが今の色相の純色を入れる）の上に`linear-gradient(to top, var(--color-picker-square-black), transparent)`と`linear-gradient(to right, var(--color-picker-square-white), transparent)`を重ねる（上が黒の層）。色相・彩度・明度とRGBの式は`ColorRules`だけが持ち、ここは四角の見た目だけ。
    *   色の四角・帯は`touch-action: none`・`cursor: crosshair`（帯は`default`でもよい）。つまみは`position: absolute`で、JSが`left`・`top`を%で入れ、`transform: translate(-50%, -50%)`で中心を合わせる。`pointer-events: none`（押下は四角・帯が受ける）。
    *   小窓：`.color-picker-dialog`は`position: fixed; margin: 0; margin-top: var(--picker-anchor-gap); right: auto; bottom: auto;`（`left`・`top`はJSが押した欄の左下に合わせて入れる。ブラウザ既定の中央寄せを打ち消す）、地`--color-frame-background`・文字`--color-text`・枠`--color-divider`・影`--color-shadow`（`#png-export-dialog`と同じ配色）。`showModal()`で最上位の層に出るので`z-index`は持たない。
    *   後ろの覆い：`.color-picker-dialog::backdrop { background-color: transparent; }`（キャンバスを暗くしない。`transparent`は色の値として扱わない決まり）。
*   **四角・帯の押下と引き（`ColorPickerDialog`）**：`pointerdown`（主ボタン`event.button === 0`のときだけ）で`setPointerCapture(event.pointerId)`して知らせ、`pointermove`は`hasPointerCapture(event.pointerId)`の間だけ知らせる（小窓の外まで引いても捕まえたまま届く）。知らせる値は要素の`getBoundingClientRect()`に対する割合`(clientX - rect.left) / rect.width`・`(clientY - rect.top) / rect.height`を**切り詰めずに**渡す（0〜1への切り詰めは`ColorRules`の`updateStateFrom…`が行う＝端で止まる）。`pointerdown`は`preventDefault()`して文字の選択を防ぐ。
*   **色相を保つ**：カラーピッカーの状態は色相・彩度・明度（小数）とアルファで持ち、四角・帯を引いたときは割合からその軸だけを変える（RGBからは求め直さない）ので、彩度・明度を0にしても色相の帯の位置はそのまま。16進の欄から色を入れたときだけRGBから求め直し、灰色（最大＝最小）では色相を、黒（最大＝0）では色相と彩度を今の状態のまま保つ（`ColorRules.rgbToHsv`の`previous`）。

### 要件2: 確定と取り消し
*   **`ShapeStyleEditor`の開いた記録**（今のピッカー操作中の記録`#preview`の方式を、開く→［OK］／［キャンセル］に作り替える）：
    *   typedef `ColorEditSession`：`target`（`'stroke'`・`'fill'`）、`entries`（`{shape, original}`の配列。開いたときの反映先の図形のインスタンスと元の色の文字列／`null`）、`originalNewStyle`（`{color, enabled}`。開いたときの直前に使った値のその項目の色と有無）、`originalRemembered`（開いたときの覚えている色）、`openedColor`（開いたときに色の欄に出ていた色＝`beginColorEdit`が返した色。正規の形）、`mixed`（開いたときに反映先の色がそろっていなかったか＝`getPanelView()[target].colorNote === 'mixed'`）、`color`（最後に反映した色。`toColorInputValue`で正規の形にした値。まだ無ければ`null`）。
    *   `beginColorEdit(target)` → `string|null`：表（`COLOR_ITEMS`）に無い`target`は`null`。先に開いている記録があれば暗黙に確定する（`#finishColorEdit()`。下の「暗黙の確定」）。反映先は今と同じ`#styleTargets()`と`item.selectTargets`（線＝変えられる全図形、塗り＝その中の塗れる形。複合パスは一番下の図形）。変えられる図形があるのに反映先が0個（塗りで塗れる形が無い）なら`null`で記録を作らない。`getPanelView()[target].color`（色の欄に出ている色。混在なら最も手前の図形の色、表示できない色なら覚えている色）を初めの色として返し、`openedColor`に入れる。同じ`getPanelView()[target]`の`colorNote`から`mixed`を入れる。選んでいる図形が無ければ`entries`は空（直前に使った値だけが変わる）。
    *   `previewColorEdit(color)` → `boolean`：記録が無い、`toColorInputValue(color)`が`null`なら`false`。`entries`の図形が1つでも`model.getShapes()`に無ければ（入れ替わった）記録を捨てて`false`（戻さず記録しない）。あれば`entries`の図形へ`updateShapeStyles`で色を入れ（記録しない）、直前に使った値へ`updateNewShapeStyle({[shapeKey]: 色, [enabledKey]: true})`、`session.color`を更新して`true`。
    *   `commitColorEdit(color)` → `boolean`：記録が無ければ`false`。`previewColorEdit(color)`の結果を返す値にし、続けて`#finishColorEdit({ alignMixed: true })`で確定する（`color`が受理されなくても、それまでに映した色で確定する）。`alignMixed: true`を渡すのはこの［OK］の経路だけ。
    *   **［OK］で色を動かしたかどうか（発注者の決定（2026-12-04））**：確定時の色（`session.color`。何も映していなければ`openedColor`）が`openedColor`と同じなら「動かしていない」とする（どちらも正規の形で比べる。途中で動かしてから開いたときの色へ戻した場合も「動かしていない」）。
        *   動かした：反映先すべてにその色を入れ、その項目を「あり」にして1件記録する（下の`#finishColorEdit()`の「動かした」）。
        *   動かしていない、かつ`mixed`：表示中の色（`openedColor`）を反映先すべてに入れて1件記録する。このとき線・塗りのあり/なしは変えない（元の色が文字列の図形だけに入れ、`null`の図形は`null`のまま＝線なしの図形を線ありにしない）。
        *   動かしていない、かつ`mixed`でない：何も変えず記録もしない（線なしの図形は線なしのまま、`'#FF0000'`・`'#f00'`などの文字列も書き換えない。表示できない色の図形も元の文字列のまま）。直前に使った値も開く前のまま。
    *   **暗黙の確定**（［OK］以外の経路の確定。`beginColorEdit`の冒頭と、ほかの変更メソッド（`setStrokeWidth`・`applyStyle`・有無の切り替えなど）の冒頭から呼ぶ`#finishColorEdit()`）：色を動かしていたときは上の「動かした」と同じ（1件で記録）。色を動かしていないときは、開く前へ戻すだけで記録しない（`mixed`でも揃えない）。「動かしていない、かつ`mixed`」で揃えて1件記録するのは［OK］（`commitColorEdit`）の経路だけ。
    *   `#finishColorEdit({ alignMixed = false } = {})`：記録が無ければ何もしない。記録を外し、`entries`の図形が入れ替わっていれば何もしない（捨てる）。続けて上の「動かしたかどうか」で分ける。`alignMixed`は`commitColorEdit`だけが`true`で渡し、暗黙の確定（引数なし）では`false`。
        *   動かした：`entries`が空なら何もしない（直前に使った値は映したまま）。それ以外は、`entries`の図形を元の色へ戻し、`#recordEdit`（`beginEdit()`→全`entries`へ`color`→`commitEdit()`）で1件にする。
        *   動かしていない：まず`cancelColorEdit()`と同じ手順で開く前へ戻す（`session.color`が`null`でなければ、覚えている色・`entries`の図形の色・直前に使った値を開く前へ。記録しない）。そのうえで`alignMixed`かつ`mixed`かつ`entries`が空でなければ、`#recordEdit`（`beginEdit()`→`original`が文字列の`entries`だけへ`openedColor`→`commitEdit()`）で1件にする。それ以外（`mixed`でない、または暗黙の確定）はここで終わり（開く前へ戻しただけで記録しない）。混在で揃えるときの直前に使った値は開く前のまま（色も有無も変えない。実装統括AIの判断。5章）。
        *   戻す手順は`cancelColorEdit()`と共通のprivateメソッドにしてよい（二重に書かない）。
    *   `cancelColorEdit()` → `boolean`：記録が無ければ`false`。記録を外し、`color`が`null`（何も映していない）なら`true`だけ返す。映していれば、先に`#rememberedColors[target]`を`originalRemembered`へ戻してから（続く通知の`getPanelView()`が開く前の表示に戻るよう）、`entries`の図形が全部残っていれば`updateShapeStyles`で元の色へ戻し、直前に使った値を`updateNewShapeStyle({[shapeKey]: originalNewStyle.color, [enabledKey]: originalNewStyle.enabled})`で戻す。記録しない。
    *   ほかの変更メソッド（`setStrokeWidth`・`applyStyle`・有無の切り替え）の冒頭で開いている記録を暗黙に確定する（今の`#finishPreview()`と同じ位置。上の「暗黙の確定」＝色を動かしていなければ開く前へ戻すだけで記録しない）。小窓が開いている間は後ろを操作できないので通常は起こらない（非同期に終わった読み込みによるキャンバスの切り替えだけが起こり得て、そのときは図形が入れ替わり記録せず捨てる）。
    *   線・塗りの「あり」：色を動かして入れると図形の色が文字列になるので「あり」になる（今と同じ）。［キャンセル］で`null`に戻れば「なし」に戻る。色を動かさずに［OK］を押したときは、あり/なしを変えない（発注者の決定（2026-12-04）。上の「動かしたかどうか」）。
*   **［OK］／［キャンセル］の経路（`ColorPickerWiring`）**：［OK］・`Enter`（`ColorPickerDialog`が`onSubmit`を知らせる）で、小窓を閉じ、記録を外してから`onCommit(今の色)`。［キャンセル］・`Esc`・`dialog`の`cancel`で、小窓を閉じ、記録を外してから`onCancel()`。今の色は直前の正しい入力の結果なので、欄に正しくない値が残っていても直前の正しい色で確定する。
*   **小窓の外を押しても閉じない**：`showModal()`の小窓は後ろの覆いを押しても閉じない（ブラウザ標準）。光で閉じる処理（外の押下で閉じる）は足さない。
*   **キー（`ColorPickerDialog`。`PngExportDialog`と同じ判定順）**：コンストラクタで`document`のcaptureの`keydown`を1回登録する。(1)開いていない→何もしない／(2)`event.key === 'Alt'`→何もしない（`AltKeyGuard`の抑止を効かせるため）／(3)ほかはすべて`event.stopPropagation()`（`KeyboardShortcuts`・`InputTracker`のSpaceのパン・`AltKeyGuard`へ届かない。`Ctrl`+`Z`・`Space`・`Tab`のショートカットも働かない）／(4)`event.isComposing`でなければ、`Escape`→`preventDefault()`して`onCancel()`、`Enter`→［キャンセル］にフォーカスが無ければ`preventDefault()`して`onSubmit()`（16進の欄・不透明度の欄・色の四角や帯・［OK］など、［キャンセル］以外のフォーカスでは確定）、［キャンセル］にフォーカスがあるときは`preventDefault()`せずボタンの標準の押下＝キャンセルにする（発注者の決定（2026-12-04）。出力（PNG）の小窓`PngExportDialog`の前例と同じ）。欄への文字の入力・`Tab`のフォーカスの移動は標準の動作のまま。
*   **16進の欄・不透明度の欄**：`input`のたびに文字をそのまま知らせ、`ColorPickerWiring`が`ColorRules.updateStateFromHexInput`・`updateStateFromOpacityInput`へ渡す（`null`＝正しくない値→何もしない＝図形は直前の正しい色のまま）。`ColorPickerDialog.render`はフォーカスのある欄の値を書き換えない（打っている途中の値を消さない。`OptionBarStyleGroup`の太さの欄と同じ）。`blur`で最後に表示した内容（`hexText`・`opacityText`）へ書き戻す。開いたとき（`open`）は16進の欄にフォーカスして全体を選ぶ（すぐ打ち替えられるように）。
*   **混在・表示できない色**：`beginColorEdit`が色の欄に出ている色を返すので、その色で開く。［OK］では、色を動かしたとき`entries`（選んでいる反映先すべて）がその時の色になり、動かしていないとき混在なら元の色が文字列の`entries`が表示中の色になる（あり/なしは変えない）、混在でなければ何も変わらない（表示できない色の図形も元の文字列のまま）（発注者の決定（2026-12-04））。［キャンセル］では`entries`の`original`（元の文字列のまま。`'red'`なども）へ戻る。
*   **塗りの色の欄が押せないとき**：今までどおり`disabled`（`StylePanelView.fill.disabled`）で押せない。万一押されても`beginColorEdit('fill')`が`null`を返し、`colorPickerWiring.open`は開かない。

### 要件3: 半透明の色の見え方
*   キャンバス・図形の一覧のサムネイル・書き出したJS・PNG出力は変えない（「計画時に確かめた事実」）。
*   **オプションバーの色の欄**：`<input type="color">`を`<button type="button">`に置き換える（`index.html`）：
    *   `<span id="option-stroke-color-frame" class="option-color-frame"><button type="button" id="option-stroke-color" class="option-color-button" title="線の色"><span class="option-color-checker color-checker"><span id="option-stroke-color-swatch" class="option-color-swatch"></span></span></button></span>`（塗りは`fill`に読み替えた同じ形）。`#option-…-color-swatch`の`background-color`に`OptionBarStyleGroup`が色を入れ、市松模様の上に重なる（不透明な色は市松模様が隠れて今までと同じく単色に見える）。
    *   CSS：`.option-color-frame input[type="color"]`を`.option-color-button`に置き換え、大きさは32×24px（`box-sizing: border-box`）のまま。枠`--color-input-border`・地`--color-input-background`・内側の余白で、今の色の欄（ブラウザ標準の色見本）にできるだけ近い見た目にする（見た目の最終確認は発注者のテストプレイ）。中の2つの`<span>`は欄いっぱい（`display: block; width: 100%; height: 100%`）。押せないとき`.option-color-button:disabled`は`opacity: 0.4; cursor: default;`（今の`.option-reference-btn:disabled`と同じ薄さ）。
    *   混在・表示できない色の覆いと斜線（`.option-color-frame[data-color-note=…]::after`）・`title`の文言（`COLOR_TITLE_TEXT`）は今のまま（`pointer-events: none`なので押下はボタンへ通る）。
*   **色の欄のキーの扱い（要件7）**：色の欄は`aria-pressed`を持たない普通の`<button>`になる。`core/FocusKeyYieldRules.js`の判定は変えないので、オプションバーのほかの普通のボタン（反転・整列）と同じ扱いになる：`Enter`＝小窓を開く（ボタンの標準の押下）、`Space`＝Spaceのパン（`isSpaceYieldedElement`が偽。`InputTracker`がSpaceの`keyup`を`preventDefault()`するのでボタンは押されない）、ショートカット＝働く（`isTextInputElement`も`isSpaceOperatedInputElement`も偽）。この扱いは`OptionBarStyleGroup`のクラスのJSDocに書く。

### 要件4: 色の持ち方（`ColorRules`の先頭とJSDocに書く）
*   **書く形**：不透明（アルファ255）は`#rrggbb`、半透明（アルファ0〜254）は`#rrggbbaa`（`aa`はアルファ0〜255の16進2桁）。すべて小文字。アプリが書く色の文字列はこの2つだけ（`D`の`RESET_COLORS_STYLE`も`#rrggbb`）。
*   **読む形（図形の色の文字列として受ける形）**：`#`＋16進3・4・6・8桁（大文字小文字を問わない。3・4桁は各桁を2回並べる）。前後の空白・`#`なしは受けない（CSSの色として正しくない文字列を図形の色として扱わないため）。それ以外（色名・`rgb(...)`など）は「表示できない色」のまま。
*   **16進の欄の受理**：前後の空白を除き、先頭の`#`は有っても無くてもよく、大文字小文字を問わず、3・6・8桁を受ける。4桁は受けない（6桁を打つ途中の4桁目で不透明度が変わらないように）。3・6桁は色だけを変え、アルファは今のまま。8桁はアルファも変える。
*   **不透明度の欄の受理**：前後の空白を除いて空でなく、`Number`で整数になり0以上100以下（`'50.0'`は50として受ける。`parseStrokeWidthInput`と同じ受け方）。
*   **%とアルファの換算**：%→アルファ＝`Math.round(p * 255 / 100)`。アルファ→%（`a`は0〜255）＝`a === 255`なら100、`a === 0`なら0、それ以外は`Math.min(99, Math.max(1, Math.round(a * 100 / 255)))`（「100% ⇔ 255（6桁）」「0% ⇔ 0」にそろえるため。丸めだけだとアルファ254が100%と表示されるのに8桁で持つことになり、アルファ1が0%と表示される。監査の指摘）。%→アルファ→%はどの整数の%でも元に戻る（刻み2.55＞1のため。1〜99の%はアルファ3〜252になり、切り詰めに当たらない）。アルファ→%は丸めるので、8桁で入れたアルファは近い整数の%で表示する（例：`80`＝128→50%、`fe`＝254→99%、`01`＝1→1%）。不透明度の欄の表示は整数の%。
*   **色相・彩度・明度**：色相0≦h≦360（360は0と同じ色。上端の位置を保つため状態では360も持つ）、彩度・明度0〜1の小数。RGBへは各成分を`Math.round`で0〜255の整数にする。RGB→色相・彩度・明度→RGBは元の整数に戻る（テストで確かめる）。
*   **`toColorInputValue`**（`StylePanelRules`）：中身を`ColorRules.normalizeHexColor`の呼び出しにする。`#rrggbbaa`・`#rgba`が加わり、アルファ`ff`は6桁にする（例：`'#F0AF'`→`'#ff00aa'`、`'#f0a8'`→`'#ff00aa88'`）。色名・`rgb(...)`・空文字・文字列でない値は今までどおり`null`。名前は変えない（「ColorInput」はオプションバーの色の欄を指す、とJSDocに書く）。

### 要件5: 保存・書き出し・PNG・スポイト・直前に使った値
*   作業データ・書き出し・読み込み・PNG出力・スポイトは変えない（「計画時に確かめた事実」）。版は上げない（`DocumentSerializer`・`SpriteSerializer`に触れない）。
*   直前に使った値：`previewColorEdit`が`#rrggbbaa`をそのまま`updateNewShapeStyle`へ渡すので、アルファを含めて次の図形へ引き継ぐ。`D`（`RESET_COLORS_STYLE`）は今のまま不透明な黒・白。
*   スポイトで半透明の色を取り込むテストを`test/edit/StyleEyedropper.test.js`に足す。

### 要件6: 後のグラデーションでも使える部品にする
*   `ColorPickerDialog`・`ColorPickerWiring`・`ColorRules`は「線」「塗り」を知らない（識別子・文言・コメントに線・塗りを書かない）。
*   `ColorPickerWiring.open({ color, anchorElement, onChange, onCommit, onCancel })`が唯一の入口。色の欄を足すときの手順（このJSDocに書く）：その色の欄のUI部品が押下を`(識別, 押した要素)`で知らせ、`main.js`（または配線）が、その色の持ち主（手順のクラス）で開いた記録を作って初めの色を受け取り、押した要素と3つの知らせ先（持ち主の反映・確定・取り消し）を`open`へ渡す。カラーピッカーの部品は変えない。
*   色の変換と受理の規則は`ColorRules`1か所（状態なし・DOMなし・importなし）で、`test/edit/ColorRules.test.js`で公開する口を通して確かめる（テストのためだけの`export`はしない。公開する口の一覧は4章タスク1）。部品（`ColorPickerDialog`）と配線（`ColorPickerWiring`）は計算を持たず、`ColorRules`の結果を当てるだけ。

### 要件7: 今までどおり働くこと
*   線・塗りのON/OFF・太さ・スポイト・`D`・取り消し／やり直し・複合パス（一番下の図形）・ロック・非表示の除外は、`ShapeStyleEditor`の`#styleTargets()`・`COLOR_ITEMS`をそのまま使うので変わらない。
*   スタイルのまとまりの出す・隠す（`OptionBarGroupRules`・`setVisible`）は変えない。色の欄の大きさは32×24pxのまま。
*   `core/FocusKeyYieldRules.js`は判定を変えず、`SPACE_OPERATED_INPUT_TYPES`のJSDocの「現在、これらのtypeのinput要素は、オプションバーのスタイルのまとまりの色の欄（color）と、…」の今の事実だけを直す（`type="color"`の`input`は無くなり、当たるのは角のまとまりのチェックボックスだけ。`color`を一覧に残す理由（Spaceでピッカーを開くtypeであること）は残す）。
*   `core/KeyboardShortcuts.js`も判定のコードは変えず、`type="color"`の`input`を「色の欄」と呼んでいるコメント（先頭の責務定義の3行目・Tabの説明の162行目・受理判定の手順4と5の339〜343行目・手順4のコードのコメントの382行目）の今の事実だけを直す（発注者の決定（2026-12-04）。タスク6）。

### 要件8: 自動テスト
*   新規`test/edit/ColorRules.test.js`（タスク1）、`test/edit/StylePanelRules.test.js`の`toColorInputValue`・半透明の表示（タスク2）、`test/edit/ShapeStyleEditor.test.js`の開いた記録（タスク5・7。色を動かさずに［OK］を押したときの3つの場合（発注者の決定（2026-12-04））を含む）、`test/edit/StyleEyedropper.test.js`の半透明の取り込み（タスク5）、`test/edit/CompoundStyle.test.js`・`test/edit/EditableTargets.style.test.js`の新しい口への置き換え（タスク7）。DOMの部品・配線（`ColorPickerDialog`・`ColorPickerWiring`・`OptionBarStyleGroup`・`main.js`）にはテストを置かない。

### タスクの分け方（各タスクの終わりで`node --test`が全件合格し、画面が起動時にエラーにならない）
*   タスク1〜4は新しいファイル・新しい口を足すだけで、使う側はまだ変えない（タスク3の小窓のHTMLは開かれないまま隠れている）。
*   タスク5は`ShapeStyleEditor`に開いた記録の口を**足す**（今の`previewColor`・`commitColor`・`finishColorPreview`は残す。画面はまだ今の`<input type="color">`で動く）。
*   タスク6で画面と`main.js`を新しい口へ切り替える（今の3つのメソッドは呼ばれなくなる）。
*   タスク7で`ShapeStyleEditor`の今の3つのメソッドとその記録の仕組みを消し、それを使うテストを新しい口へ置き換える。
*   途中の見え方：タスク2〜5の間は、読み込んだ作業データに`#rrggbbaa`の色があると、今の`<input type="color">`には入れられない値になり、色の欄は黒で見える（タスク6で直る。起動・保存には影響しない）。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/edit/` - 色の変換と受理の規則（`ColorRules`。新規）、色の欄の表示用の変換（`StylePanelRules`）、図形と直前に使った値への反映（`ShapeStyleEditor`）
    *   `./js/palette/` - カラーピッカーの小窓のDOM（`ColorPickerDialog`。新規）、スタイルのまとまりの色の欄（`OptionBarStyleGroup`）
    *   `./js/wiring/` - カラーピッカーの小窓の配線（`ColorPickerWiring`。新規）
    *   `./js/main.js` - 生成と線・塗りの色の欄へのつなぎ
    *   `./js/core/` - `FocusKeyYieldRules`・`KeyboardShortcuts`（どちらもコメントの事実だけ）
    *   `./index.html` - 小窓のHTML・CSS、色の欄の`<button>`、寸法・配色の定義
    *   `./test/edit/` - `ColorRules.test.js`（新規）ほか
*   **関連する論理クラス**: `ColorRules`（新規。関数群）、`ColorPickerDialog`（新規）、`ColorPickerWiring`（新規）、`ShapeStyleEditor`、`StylePanelRules`（関数群）、`OptionBarStyleGroup`、`HistoryManager`（`beginEdit`・`commitEdit`を注入で使うだけ）、`VectorModel`（注入で使うだけ）

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `palette/`：自己完結するUI部品（DOM操作専任）。`VectorModel`・図形データ・選択状態に関与せず、受け取るのは注入された値とコールバックのみ。import表で`js/palette/ -> なし`。
    *   `wiring/`：DOMの取得・購読の登録・同期の配線。判定・計算の規則は持たず、`core/`の規則と部品・`palette/`のUI部品・`edit/`の照会・注入された関数へ渡すだけ。import表で`js/wiring/ -> js/core/ js/edit/ js/palette/`。
    *   `edit/`：DOM・図形種別の分岐・図形固有のプロパティ名（例外は`StylePanelRules`・`ShapeStyleEditor`。共通プロパティのスタイル3つを読む）・操作モードを知らず、`InputTracker`に依存しない。状態を持つ依存（`VectorModel`・`HistoryManager`）は注入で受け取る。import表で`js/edit/ -> js/edit/`、`js/edit/ -> js/core/`は「出元だけ」の列挙のファイルだけ（`ShapeStyleEditor`・`StyleEyedropper`は含まれ、`StylePanelRules`は含まれない）。
    *   判断の要る向き：`edit/`内のimportは、1件の編集操作の手順・UIの手順がその規則をimportする形だけ（本計画で、規則の`StylePanelRules`が規則の`ColorRules`をimportする形が加わる。最終タスクで資料へ反映）。
    *   `main.js`は`js/edit/ js/io/ js/core/ js/palette/ js/wiring/`をimportしてよい。
*   **責務の持ち主（同 2章）**：
    *   画面の配置の値（領域の寸法・幅・高さ） → `index.html`の`:root`・`body`のカスタムプロパティだけ。
    *   画面の配色（色の値） → `index.html`の配色の定義（色だけを持つ`:root`のカスタムプロパティ）だけ。index.htmlのCSSの色はすべてここの名前を`var()`で使い、値を直接書かない（`transparent`・`currentColor`・`inherit`は直接書いてよい）。値は1つの値につき1回だけ書く。
    *   作業データの形式とその版 → `js/io/DocumentSerializer.js`だけ。スプライトデータ形式の版 → `js/io/SpriteSerializer.js`だけ（本計画では触れない）。
    *   履歴の積み方 → `js/core/HistoryManager.js`の`beginEdit`・`commitEdit`だけ。
    *   再描画・UI同期のきっかけ → `js/main.js`の`renderCurrentState`と各`sync*`関数（本計画は`model.onChange`の`syncOptionBarStyleGroup`のまま。新しい同期経路は足さない）。
    *   オプションバーのまとまりの出す・隠す → `js/core/OptionBarGroupRules.js`の`resolveOptionBarGroupVisibility`だけ（変えない）。
*   **関連ファイルの先頭の責務定義（今）**：
    *   `edit/ShapeStyleEditor.js`：オプションバーでの変更とスタイルをまとめて当てる入口（`D`・スポイト）を、選択中で変えられる図形（塗りは塗れる形だけ。複合パスの中の図形は一番下の図形へ）と直前に使った値へ反映する編集操作と、ピッカー操作中の記録の確定、オプションバーが覚えている色の保持を担う。DOMに触れない。直前に使った値（`model.updateNewShapeStyle`）を更新するのは本クラスだけ。
    *   `edit/StylePanelRules.js`：オプションバーのスタイルのまとまりに出す値の算出・色の表示用の変換・線の太さの入力の受理・ON/OFFの次の有無の規則と、スタイルをまとめて当てるときの値の規則。状態を持たずDOMに触れない。importを持たない（本計画でimport 1つが加わる）。
    *   `palette/OptionBarStyleGroup.js`：オプションバーの「スタイル」のまとまりの表示と、利用者の操作（線・塗りのON/OFF、太さ、色）のコールバックへの通知。図形データ・選択状態には関与しない。DOM操作専任。まとまりの出す・隠す（`hidden`）も担う。
    *   `palette/PngExportDialog.js`（前例）：小窓の開閉・欄・コールバックへの通知・開いている間のキーを後ろへ渡さないこと。検証・保存・出力の処理は持たない。
    *   `wiring/PngExportWiring.js`（前例）：小窓の配線。判定・計算は`core/`の規則、DOMは`palette/`、手順は注入された関数が持つ。
    *   `core/FocusKeyYieldRules.js`：フォーカスしている要素が、キー（Space・ショートカット）をその部品に譲るべきものかの判定。
    *   `core/KeyboardShortcuts.js`：キーボードショートカットのキー→操作の対応表と、keydownの受理判定（Spaceで操作する入力部品の操作中などの扱いを含む）。操作の実体は注入されたコールバックへ委譲する（本計画はコメントの事実だけを直す）。
    *   新規`edit/ColorRules.js`（予定の責務定義）：色の文字列の読み書きと受理（16進の形・不透明は6桁/半透明は8桁）、色相・彩度・明度との変換、アルファと不透明度の%の換算、カラーピッカーの状態の更新と表示内容の算出の規則。状態を持たずDOMに触れず、importを持たない。線・塗りを知らない。
    *   新規`palette/ColorPickerDialog.js`（予定）：カラーピッカーの小窓のDOM操作（開閉・位置・押下と引きの割合の通知・欄の通知と書き戻し・表示・キーの遮断）。色の計算と線・塗りを持たない。importを持たない。
    *   新規`wiring/ColorPickerWiring.js`（予定）：カラーピッカーの小窓の配線（開いている間の状態の保持、部品の知らせを`ColorRules`へ渡して結果を当てる、呼んだ側へ変化・確定・取り消しを知らせる）。計算は`ColorRules`、DOMは`ColorPickerDialog`、反映は呼んだ側の知らせ先が持つ。線・塗りを知らない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   **2章 責務の持ち主**に1行足す：「色の文字列の読み書きと受理（16進の形、不透明は`#rrggbb`・半透明は`#rrggbbaa`）・色相/彩度/明度との変換・アルファと不透明度の%の換算 → `js/edit/ColorRules.js`だけ（`StylePanelRules`の`toColorInputValue`はこれを呼ぶ入口）」。
*   **1章 表で照らせない、判断の要る向き**の「`edit/`内のimportは、1件の編集操作の手順・UIの手順がその規則をimportする形だけ。」を、「…がその規則をimportする形と、規則の`StylePanelRules`が色の規則`ColorRules`をimportする形だけ。」にする。
*   `import-rules`の表は変えない（本計画は表に収まる形にした）。
*   （各タスクの実行時に影響が判明した場合は、この欄へ追記する）

## 3. タスクリスト
*   [x] タスク1: 色の変換と受理の規則`edit/ColorRules.js`とそのテストを作る
    *   **監査** : あり（新しい規則・換算と丸めの決まり）
    *   **対象ファイル** :
        *   `./js/edit/ColorRules.js` :（新規）
        *   `./test/edit/ColorRules.test.js` :（新規）
    *   **作業内容** :
        *   先頭3行以内の責務定義と、先頭のJSDocに色の持ち方（不透明6桁・半透明8桁・小文字）・読む形・16進の欄の受理（4桁を受けない理由）・%とアルファの換算と丸め・色相を保つ規則を書く。typedef（`RgbaColor`・`ColorPickerState`・`ColorPickerView`）と全関数にJSDoc（`@param`・`@returns`）を書く。importを持たない。
        *   関数（4章に一覧）を実装し、テストを書く。`export`するのは、ソース（`StylePanelRules`・`ColorPickerWiring`）が計画上importする口だけ（4章の「公開する口」）。それ以外の関数は非公開にし、テストは公開する口を通して確かめる（テストのためだけの`export`はしない。監査の指摘）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク2: `StylePanelRules.toColorInputValue`を`ColorRules`へつなぎ、半透明の色を色の欄に出せるようにする
    *   **監査** : あり（ファイルをまたぐ変更・受理する色の範囲が変わる）
    *   **対象ファイル** :
        *   `./js/edit/StylePanelRules.js` :（更新）
        *   `./test/edit/StylePanelRules.test.js` :（更新）
    *   **作業内容** :
        *   `toColorInputValue`の中身を`normalizeHexColor`（`./ColorRules.js`からimport）の呼び出しにし、`HEX6_PATTERN`・`HEX3_PATTERN`を消す。先頭の責務定義の「importを持たない」とtypedefの色の形（`#rrggbb`→`#rrggbb`または`#rrggbbaa`）・`toColorInputValue`のJSDocを直す。
        *   テストの`toColorInputValue`と`buildStylePanelView`の色の期待値を直し、半透明の色のケースを足す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク3: カラーピッカーの小窓の画面（`index.html`）とUI部品`palette/ColorPickerDialog.js`を作る
    *   **監査** : あり（新しい仕組み・キーの遮断・配色と寸法の定義）
    *   **対象ファイル** :
        *   `./index.html` :（更新：寸法の`:root`・配色の定義（と、その直前のコメントの「例外」の項）・小窓のCSS・小窓のHTMLとその直前のコメント）
        *   `./js/palette/ColorPickerDialog.js` :（新規）
    *   **作業内容** :
        *   2章「要件1」「要件2」のとおり、小窓のHTML・CSS・寸法・色・共通の市松模様のクラス`.color-checker`を足す。小窓のHTMLの直前のコメントに、開閉する部品・色の計算の置き場・位置の決め方・`<form>`を使わない理由・線/塗りを知らないこと（別の色の欄から開く手順は`ColorPickerWiring.open`のJSDoc）を書く。
        *   `ColorPickerDialog`を作る（4章）。クラスのJSDocにキーの扱いの判定順・モーダル・`cancel`イベント・押下と引き・欄の書き戻し・位置・要素が欠けたときを書く。まだどこからも生成しない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク4: カラーピッカーの小窓の配線`wiring/ColorPickerWiring.js`を作る
    *   **監査** : あり（新しい仕組み・部品と規則をつなぐ）
    *   **対象ファイル** :
        *   `./js/wiring/ColorPickerWiring.js` :（新規）
    *   **作業内容** :
        *   4章のとおり作る。`open`のJSDocに、知らせの契約（`onChange`は色の文字列が変わったときだけ・`onCommit(color)`・`onCancel()`）と、色の欄を足すときに同じ部品で開く手順を書く。まだどこからも生成しない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク5: `ShapeStyleEditor`に開いた記録の口（開く・映す・確定・取り消し）を足す
    *   **監査** : あり（履歴の1件への畳み方・取り消しの手順の新しい仕組み）
    *   **対象ファイル** :
        *   `./js/edit/ShapeStyleEditor.js` :（更新）
        *   `./test/edit/ShapeStyleEditor.test.js` :（更新：開いた記録のテストを足す。今のテストは変えない）
        *   `./test/edit/StyleEyedropper.test.js` :（更新：半透明の色の取り込みのテストを足す）
    *   **作業内容** :
        *   2章「要件2」のとおり`beginColorEdit`・`previewColorEdit`・`commitColorEdit`・`cancelColorEdit`・`#finishColorEdit`とtypedef`ColorEditSession`を足す（今の`previewColor`・`commitColor`・`finishColorPreview`・`#preview`はタスク7まで残す）。［OK］で色を動かしたかどうかによる3つの場合の扱い（発注者の決定（2026-12-04））を含める。各メソッドとクラスのJSDocを書く。
        *   テストを足す（4章）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク6: オプションバーの色の欄を`<button>`にし、`main.js`でカラーピッカーの小窓へつなぐ
    *   **監査** : あり（ファイルをまたぐ変更・操作の経路の切り替え）
    *   **対象ファイル** :
        *   `./index.html` :（更新：色の欄のHTML・CSS、関連するCSSのコメント）
        *   `./js/palette/OptionBarStyleGroup.js` :（更新）
        *   `./js/main.js` :（更新：7.7.のスタイルのまとまりの配線ブロック）
        *   `./js/core/FocusKeyYieldRules.js` :（更新：コメントの今の事実だけ）
        *   `./js/core/KeyboardShortcuts.js` :（更新：`type="color"`の`input`を「色の欄」と呼んでいるコメントの今の事実だけ。判定のコードは変えない。発注者の決定（2026-12-04））
    *   **作業内容** :
        *   2章「要件3」「要件7」と4章のとおり、色の欄を`<button>`にし、`OptionBarStyleGroup`の通知を`onColorOpen(target, anchorElement)`に置き換え、`main.js`で`ColorPickerWiring`を生成して`ShapeStyleEditor`の新しい口へつなぐ。`FocusKeyYieldRules`・`KeyboardShortcuts`のコメントの今の事実を直す。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク7: `ShapeStyleEditor`の今のピッカー操作中の記録を消し、テストを新しい口へ置き換える
    *   **監査** : あり（公開メソッドの削除・テストの置き換え）
    *   **対象ファイル** :
        *   `./js/edit/ShapeStyleEditor.js` :（更新）
        *   `./test/edit/ShapeStyleEditor.test.js` :（更新）
        *   `./test/edit/CompoundStyle.test.js` :（更新）
        *   `./test/edit/EditableTargets.style.test.js` :（更新）
    *   **作業内容** :
        *   `previewColor`・`commitColor`・`finishColorPreview`・`#preview`・`#isSamePreview`・`#finishPreview`・typedef`ColorPreview`を消し、先頭の責務定義とクラスのJSDocを開いた記録の方式に書き直す。
        *   今の3つのメソッドを使うテストを、新しい口で同じ観点を確かめる形に置き換える（4章）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク8: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確認し、資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方が変わる所だけ、今の形を書く。ファイルの責務・決まり・手順・Phaseの番号・経緯は書かない）。`import-rules`の表は変えない。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、この最終タスクのみ明示的な例外とする。
        *   作業レポート（本RES）の詳細作業内容を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。各見出しの「指示」は計画時の詳細な指示で、「作業内容」は実行時に記入する。

### タスク1: 色の変換と受理の規則`edit/ColorRules.js`とそのテストを作る
*   **指示** :
    *   typedef：
        *   `RgbaColor`：`{r, g, b, a}`（いずれも0〜255の整数。`a`はアルファ、255＝不透明）。
        *   `ColorPickerState`：`{h, s, v, a}`（`h`は0〜360の小数、`s`・`v`は0〜1の小数、`a`は0〜255の整数）。
        *   `ColorPickerView`：`{squareX, squareY, hueY, alphaY, hueColor, alphaStartColor, alphaEndColor, color, originalColor, hexText, opacityText}`。`squareX`＝`s`、`squareY`＝`1 - v`、`hueY`＝`1 - h / 360`、`alphaY`＝`1 - a / 255`（いずれも0〜1。要素の左上からの割合）。`hueColor`＝色相`h`・彩度1・明度1の`#rrggbb`（色の四角の地）。`alphaStartColor`＝今の色の不透明の`#rrggbb`、`alphaEndColor`＝同じ色の`#rrggbb00`（アルファの帯の上端・下端）。`color`＝今の色（`colorFromPickerState`）。`originalColor`＝引数のまま。`hexText`＝今の色のRGBの`#rrggbb`（アルファを含めない）。`opacityText`＝`String(alphaToPercent(a))`。
    *   **公開する口（`export`するのはこの10個だけ。監査の指摘：テストのためだけの`export`をしない）**：
        *   `StylePanelRules`がimportする：`normalizeHexColor`。
        *   `ColorPickerWiring`がimportする：`pickerStateFromColor`・`colorFromPickerState`・`updateStateFromSquare`・`updateStateFromHue`・`updateStateFromAlpha`・`updateStateFromHexInput`・`updateStateFromOpacityInput`・`buildColorPickerView`・`buildHueGradientColors`。
        *   非公開（`export`しない。JSDocは書く）：`parseHexColor`・`formatHexColor`・`parseHexInput`・`parseOpacityInput`・`percentToAlpha`・`alphaToPercent`・`hsvToRgb`・`rgbToHsv`・`clamp`など、どのソースからもimportされないもの。
    *   関数（引数を書き換えず、新しいオブジェクトを返す。公開・非公開は上のとおり）：
        *   `parseHexColor(color)` → `RgbaColor|null`：文字列で、`/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/`に当たるものだけ。3・4桁は各桁を2回並べる。アルファの無い形は`a = 255`。
        *   `formatHexColor(rgba)` → `string`：`a === 255`なら`#rrggbb`、それ以外は`#rrggbbaa`。各成分は2桁の小文字の16進（0詰め）。
        *   `normalizeHexColor(color)` → `string|null`：`parseHexColor`して`formatHexColor`（読めなければ`null`）。
        *   `parseHexInput(text)` → `{r, g, b, a: (number|null)}|null`：文字列の前後の空白を除き、先頭の`#`を1つまで除いた残りが3・6・8桁の16進なら受理（4桁は受けない）。3・6桁は`a: null`（今のアルファのまま）、8桁はその`a`。
        *   `parseOpacityInput(text)` → `number|null`：2章「要件4」のとおり。
        *   `percentToAlpha(percent)`・`alphaToPercent(alpha)` → `number`：2章「要件4」の式（`alphaToPercent`は255→100・0→0、それ以外は1〜99へ切り詰める）。
        *   `hsvToRgb(h, s, v)` → `{r, g, b}`：標準のHSV→RGB（`h`が360なら0として扱う）。各成分`Math.round`。
        *   `rgbToHsv(rgb, previous)` → `{h, s, v}`：標準のRGB→HSV（`h`は0≦h＜360）。最大＝最小（灰色・黒・白）なら`h = previous.h`、最大＝0（黒）なら`s = previous.s`も保つ。`previous`は`{h, s}`。
        *   `pickerStateFromColor(color)` → `ColorPickerState|null`：`parseHexColor`して`rgbToHsv(rgb, {h: 0, s: 0})`とアルファ。読めなければ`null`。
        *   `colorFromPickerState(state)` → `string`：`formatHexColor({...hsvToRgb(h, s, v), a})`。
        *   `updateStateFromSquare(state, x, y)` → `ColorPickerState`：`s = clamp(x)`・`v = 1 - clamp(y)`（`clamp`は0〜1へ切り詰め。有限の数でない値はその軸を変えない）。`h`・`a`はそのまま。
        *   `updateStateFromHue(state, y)` → `ColorPickerState`：`h = (1 - clamp(y)) * 360`。
        *   `updateStateFromAlpha(state, y)` → `ColorPickerState`：`a = Math.round((1 - clamp(y)) * 255)`。
        *   `updateStateFromHexInput(state, text)` → `ColorPickerState|null`：`parseHexInput`が`null`なら`null`。`rgbToHsv(rgb, state)`と、`a`は受理した`a`（`null`なら`state.a`）。
        *   `updateStateFromOpacityInput(state, text)` → `ColorPickerState|null`：`parseOpacityInput`が`null`なら`null`。`a = percentToAlpha(p)`。
        *   `buildColorPickerView(state, originalColor)` → `ColorPickerView`。
        *   `buildHueGradientColors()` → `string[]`：色相の帯の上から下への色（色相360・300・240・180・120・60・0の純色の`#rrggbb`。`#ff0000, #ff00ff, #0000ff, #00ffff, #00ff00, #ffff00, #ff0000`）。呼ぶたびに新しい配列。
    *   テスト`test/edit/ColorRules.test.js`（`node:test`の`describe`/`it`、`node:assert/strict`。先頭に単一責務のJSDoc）。importするのは公開する口だけで、要件8の観点を公開する口を通して確かめる：
        *   色の文字列の読みと書き（`normalizeHexColor`。中の`parseHexColor`・`formatHexColor`を通る）：6・3・8・4桁、大文字小文字を受ける。`#`なし・前後の空白・5桁・7桁・`'#gggggg'`・`'red'`・`'rgb(1,2,3)'`・`''`・`null`・数値は`null`。アルファ255で6桁（`'#FF00AAFF'`→`'#ff00aa'`、`'#F0AF'`→`'#ff00aa'`）、半透明は8桁（`'#f0a8'`→`'#ff00aa88'`、`'#FF00AA80'`→`'#ff00aa80'`）、0詰め（`'#01020304'`→`'#01020304'`、`'#010203'`→`'#010203'`）。`pickerStateFromColor`も読めない色（上の不正な値）で`null`。
        *   16進の欄の受理（`updateStateFromHexInput`と、その結果の`colorFromPickerState`・`buildColorPickerView`。中の`parseHexInput`を通る）：`#`の有無・大文字小文字・前後の空白を問わず3・6・8桁を受ける。3・6桁は色だけ変わりアルファは元の状態のまま、8桁はアルファも変わる。4桁・5桁・不正な文字・空・`null`は`null`。
        *   不透明度の欄の受理（`updateStateFromOpacityInput`の`null`／`a`。中の`parseOpacityInput`を通る）：`'0'`・`'100'`・`' 7 '`・`'50.0'`を受け、`''`・`'-1'`・`'101'`・`'1.5'`・`'abc'`・`null`は`null`。
        *   %とアルファの換算と丸め（`updateStateFromOpacityInput`の`a`＝%→アルファ、`buildColorPickerView`の`opacityText`＝アルファ→%）：0%→0、100%→255、50%→128、1%→3。アルファ255→`'100'`、0→`'0'`、128→`'50'`、254→`'99'`、253→`'99'`、1→`'1'`、2→`'1'`。0〜100のすべての整数の%で、%→アルファ→%が元に戻る（`buildColorPickerView(updateStateFromOpacityInput(state, String(p)), …).opacityText === String(p)`）。
        *   アルファ100%で6桁：`updateStateFromOpacityInput(…, '100')`の結果の`colorFromPickerState`が`#rrggbb`、99%なら`#rrggbbaa`。`pickerStateFromColor('#ff0000fe')`の表示は`opacityText = '99'`で、`colorFromPickerState`は`'#ff0000fe'`のまま（8桁）。
        *   色相・彩度・明度との往復（`pickerStateFromColor`・`colorFromPickerState`。中の`rgbToHsv`・`hsvToRgb`を通る）：原色・白・黒・灰色の状態の値（例：`pickerStateFromColor('#00ff00')`が`h = 120`・`s = 1`・`v = 1`）と、状態から色（例：`{h: 120, s: 1, v: 1, a: 255}`→`'#00ff00'`）、`h = 360`が`h = 0`と同じ色、成分を0・17・…・255（16刻みでも可）で組んだ色で色→状態→色が元に戻る。不透明な色は往復で6桁、半透明は8桁のまま往復。
        *   灰色のときの色相（`updateStateFromHexInput`）：灰色（例：`'808080'`）の入力で`h`を元の状態のまま保つ、黒（`'000000'`）で`h`と`s`を保つ。
        *   `updateStateFromSquare`・`Hue`・`Alpha`：範囲外（-0.5・1.5）が端で止まる、有限でない値はその軸を変えない、彩度0にしても`h`が変わらない。
        *   `buildColorPickerView`：各項目の値（例：`#ff000080`で`hexText = '#ff0000'`・`opacityText = '50'`・`alphaStartColor = '#ff0000'`・`alphaEndColor = '#ff000000'`・`hueColor = '#ff0000'`）。
        *   `buildHueGradientColors`：7色の並びと、呼ぶたびに別の配列であること。
*   **作業内容** :
    *   `js/edit/ColorRules.js`を新規作成。先頭に「責務:」で始まる3行の責務定義（検査の`[header]`が「責務」の語を要求するため付けた）、続けて色の持ち方・読む形・16進の欄の受理（4桁を受けない理由）・%とアルファの換算と丸め・色相を保つ規則のJSDoc。typedef（`RgbaColor`・`ColorPickerState`・`ColorPickerView`）と全関数にJSDoc。importなし。
    *   `export`は公開する10個のみ（`normalizeHexColor`・`pickerStateFromColor`・`colorFromPickerState`・`updateStateFromSquare`・`Hue`・`Alpha`・`HexInput`・`OpacityInput`・`buildColorPickerView`・`buildHueGradientColors`）。それ以外（`parseHexColor`・`formatHexColor`・`parseHexInput`・`parseOpacityInput`・`percentToAlpha`・`alphaToPercent`・`hsvToRgb`・`rgbToHsv`・`clamp`、補助の`digitsToRgba`・`toHex2`）は非公開。
    *   `test/edit/ColorRules.test.js`を新規作成（23件。公開する口だけをimport）。`node --test`全件合格（4523件）、`node tools/check-rules.js`合格。
    *   補足：`updateStateFromHue`・`updateStateFromAlpha`は有限でない値のとき`{...state}`（変えない）を返す。`updateStateFromSquare`は軸ごとに変えない。

### タスク2: `StylePanelRules.toColorInputValue`を`ColorRules`へつなぎ、半透明の色を色の欄に出せるようにする
*   **指示** :
    *   `import { normalizeHexColor } from './ColorRules.js';`を足し、`toColorInputValue(color)`は`return normalizeHexColor(color);`だけにする。`HEX6_PATTERN`・`HEX3_PATTERN`を消す。
    *   JSDocの直し：先頭の責務定義の「importを持たない」→「importは`./ColorRules.js`の`normalizeHexColor`だけ（色の変換の規則はColorRulesが持つ）」。`toColorInputValue`は「色の文字列を、オプションバーの色の欄に出す形（不透明は`#rrggbb`・半透明は`#rrggbbaa`。小文字）へ変換する。変換と受理の規則は`ColorRules.normalizeHexColor`。名前のColorInputはオプションバーの色の欄を指す」。typedef`StylePanelColorView`の説明文（今の26行付近の「`color`は色の欄にそのまま入れる`#rrggbb`（小文字）」）と`@property color`・`RememberedColors`の`#rrggbb`を「`#rrggbb`または`#rrggbbaa`（`toColorInputValue`の結果）」へ（説明文は「小文字」を残してよい）。`resolveColorView`・`newShapeColorView`の`@param remembered`も同様。
    *   テスト：`toColorInputValue`の「変換できない値はnull」から`'#ff00aa80'`・`'#f0a8'`を外し、「#rrggbbaa・#rgbaは小文字・展開し、アルファffは6桁」のケースを足す（`'#FF00AA80'`→`'#ff00aa80'`、`'#f0a8'`→`'#ff00aa88'`、`'#ff00aaff'`→`'#ff00aa'`）。`buildStylePanelView`に半透明の色の図形を選んだとき`color`が`#rrggbbaa`で`colorNote`が`''`のケースを足す。先頭の責務のJSDocはそのままでよい（公開APIは同じ）。
*   **作業内容** :
    *   `js/edit/StylePanelRules.js`：`import { normalizeHexColor } from './ColorRules.js';`を足し、`toColorInputValue`を`return normalizeHexColor(color);`だけにした。`HEX6_PATTERN`・`HEX3_PATTERN`を削除。先頭の責務定義の「importを持たない」をimportの記述に直し、`toColorInputValue`・`StylePanelColorView`・`RememberedColors`・`resolveColorView`の`@param remembered`のJSDocを`#rrggbb`または`#rrggbbaa`へ直した（`newShapeColorView`の`remembered`の説明は色の形を書いていないので変更なし）。
    *   `test/edit/StylePanelRules.test.js`：`toColorInputValue`に半透明のケース（`'#FF00AA80'`→`'#ff00aa80'`・`'#f0a8'`→`'#ff00aa88'`・`'#ff00aaff'`→`'#ff00aa'`）を足し、「変換できない値」から`'#ff00aa80'`・`'#f0a8'`を外して`'#ff00a'`・`'ff00aa'`を足した。`buildStylePanelView`に半透明の色の図形（線・塗り）の`color`が`#rrggbbaa`で`colorNote`が`''`のケースを足した。
    *   `node --test`全件合格（4525件）、`node tools/check-rules.js`合格。

### タスク3: カラーピッカーの小窓の画面（`index.html`）とUI部品`palette/ColorPickerDialog.js`を作る
*   **指示** :
    *   `index.html`：2章「要件1」の寸法・色・CSS・HTML（idは2章のとおり）。CSSは`#png-export-dialog`のCSSの後に置く。市松模様のクラス`.color-checker`のコメントに、使う所（アルファの帯・新旧の色見本・オプションバーの色の欄）を書く。
    *   `index.html`の配色の定義のコメント（`:root`の直前。今の45〜49行あたり）の「・例外：…」の項に、「JSが要素の style に入れる、利用者の色（図形の色）と、ColorRules が求めた色（カラーピッカーの色相の帯・色の四角の地・アルファの帯・色見本、オプションバーの色の欄の色見本）は対象外」を書き足す（どれも画面の配色ではなく、JSが要素の`style`に入れる値。カラーピッカーの中だけでなく、オプションバーの色の欄の色見本（タスク6で`OptionBarStyleGroup`が利用者の色を入れる）も含む書き方にする。監査の指摘）。小窓のCSSのコメントでも、これらの色はJSが入れる値で配色の定義の対象外（上の例外）と書いてよい。
    *   `--color-picker-square-white`・`--color-picker-square-black`の行のコメントに、`--color-white`・`--color-black`を指す理由「純白・純黒でないと色の四角の見た目が求めた色とずれる」を書く（監査の指摘）。
    *   配色の定義で名前を足す位置と白・黒の行のコメントは、2章「要件1」の「名前を足す位置と、白・黒の行のコメントの数」のとおりにする：`--color-checker-dark`は`--color-compound-folder-icon`と`--color-white`の間。`--color-white`の行のコメント（今の「下の2つの名前が指す白」）を「下の5つの名前が指す白」に直し、すぐ下に`--color-folder-hole`・`--color-menu-background`・`--color-checker-light`・`--color-picker-square-white`・`--color-picker-thumb`。続けて`--color-black: #000000;`（コメント「下の3つの名前が指す黒」）、すぐ下に`--color-picker-square-black`・`--color-picker-thumb-outline`・`--color-menu-text: var(--color-black);`。白・黒を指す名前の数が変わったら、コメントの数をすぐ下に並ぶ名前の数に合わせる（数が事実と合わないコメントを残さない）。
    *   `palette/ColorPickerDialog.js`：
        *   typedef `ColorPickerDialogCallbacks`：`onSquarePointer(x, y)`・`onHuePointer(y)`・`onAlphaPointer(y)`（割合。切り詰めない）、`onHexInput(text)`・`onOpacityInput(text)`（欄の文字をそのまま）、`onSubmit()`・`onCancel()`。7つとも関数でなければコンストラクタで`Error`。
        *   typedef `ColorPickerDialogView`：`ColorRules`の`ColorPickerView`と同じ形の二重定義（palette/はimportしないため。「形を変えるときは両方を揃える」と書く。`OptionBarStyleGroup`の`StylePanelView`と同じ扱い）。
        *   `constructor(dialogElement, callbacks)`：2章のidの要素を`dialogElement.querySelector`で解決し、1つでも欠ければ`console.warn`して配線しない（公開メソッドは何もしない。`isOpen()`は`false`、`open`は`false`）。購読：四角・帯の`pointerdown`・`pointermove`（2章「要件1」）、欄の`input`・`blur`（書き戻し）、［OK］・［キャンセル］の`click`、`dialog`の`cancel`（`preventDefault()`して`onCancel()`）、`document`のcaptureの`keydown`（2章「要件2」の判定順）。
        *   `open(anchorElement)` → `boolean`：開いている・配線されていない・`anchorElement`が`getBoundingClientRect`を持たないなら`false`。`rect = anchorElement.getBoundingClientRect()`の`left`・`bottom`を`dialog.style.left`・`dialog.style.top`（px）に入れ（上の間はCSSの`margin-top`）、`showModal()`、16進の欄に`focus()`・`select()`して`true`。画面の端からはみ出す場合の寄せはしない（スタイルのまとまりは2行目の左端にあり、1280×800で収まる）。
        *   `close()`・`isOpen()`：`PngExportDialog`と同じ。
        *   `render(view)`：配線されていなければ何もしない。最後の表示を覚え、つまみの`left`・`top`を%で（四角＝`squareX`・`squareY`、帯＝`top`だけ`hueY`・`alphaY`）、四角の`style.backgroundColor = hueColor`、アルファの帯の`#color-picker-alpha-fill`の`style.backgroundImage = linear-gradient(to bottom, alphaStartColor, alphaEndColor)`、新旧の色見本の`style.backgroundColor`（`color`・`originalColor`）を入れる。16進の欄・不透明度の欄は`document.activeElement`でなければ`hexText`・`opacityText`を入れる。
        *   `setHueGradient(colors)`：色相の帯の`style.backgroundImage`へ`linear-gradient(to bottom, …colors)`を入れる（色の並びは受け取ったまま。計算しない）。
        *   クラスのJSDocに：DOM操作専任でimportを持たず、色の計算・割合の切り詰め・線/塗りを知らないこと、キーの扱いの判定順と理由（`Enter`は［キャンセル］にフォーカスがあるときだけキャンセル、それ以外のフォーカスでは確定。発注者の決定（2026-12-04））、モーダル（後ろは操作を受けない・外を押しても閉じない・覆いは透明）、`cancel`イベント、押下と引き（`setPointerCapture`）、欄の書き戻し、位置、要素が欠けたとき。
    *   このタスクでは`ColorPickerDialog`をどこからも生成しない（小窓は閉じたまま。画面の起動に影響しない）。
*   **作業内容** :
    *   `index.html`：`:root`に寸法（`--picker-*`・`--checker-size`）、配色の定義に`--color-checker-dark`・`--color-checker-light`・`--color-picker-square-white`・`--color-picker-square-black`・`--color-picker-thumb`・`--color-picker-thumb-outline`・`--color-black`を指定の位置に足し、`--color-menu-text`を`var(--color-black)`に。白の行のコメントを「下の5つ」、黒の行を「下の3つ」にした。配色の定義の直前のコメントの「例外」に、JSが`style`に入れる利用者の色・ColorRulesが求めた色は対象外と書き足した。CSS（`.color-checker`・`.color-picker-*`）を`.png-export-*`の後に、`<dialog id="color-picker-dialog">`とその直前のコメントを`#png-export-dialog`の後に足した。
    *   `js/palette/ColorPickerDialog.js`を新規作成（typedef・クラスのJSDocにキーの判定順・モーダル・cancel・押下と引き・書き戻し・位置・要素欠けを記載。importなし。どこからも生成しない）。
    *   `node --test`全件合格（4525件）、`node tools/check-rules.js`合格。
    *   補足：新旧の色見本の見出し「新規」「現在」を上下に付けた。［OK］の表記は「OK」。`#okButton`は保持のみ（購読は`click`で登録済み）。

### タスク4: カラーピッカーの小窓の配線`wiring/ColorPickerWiring.js`を作る
*   **指示** :
    *   import：`../edit/ColorRules.js`（`pickerStateFromColor`・`colorFromPickerState`・`updateStateFromSquare`・`updateStateFromHue`・`updateStateFromAlpha`・`updateStateFromHexInput`・`updateStateFromOpacityInput`・`buildColorPickerView`・`buildHueGradientColors`）と`../palette/ColorPickerDialog.js`だけ。
    *   typedef `ColorPickerOpenOptions`：`color`（初めの色の文字列。`#rrggbb`・`#rrggbbaa`など`parseHexColor`が読める形）、`anchorElement`（小窓を出す位置の手がかり。押した色の欄の要素。小窓はそのすぐ下に出る）、`onChange(color)`（色が変わったとき。引数は`#rrggbb`／`#rrggbbaa`）、`onCommit(color)`（［OK］・`Enter`。引数は確定の色）、`onCancel()`（［キャンセル］・`Esc`）。
    *   `constructor({ dialogElement })`：`ColorPickerDialog`を生成し（コールバックは自分のprivateメソッドへ）、`setHueGradient(buildHueGradientColors())`を1回呼ぶ。
    *   状態：`#state`（`ColorPickerState|null`）・`#originalColor`・`#currentColor`・`#session`（開いている間の`onChange`・`onCommit`・`onCancel`。閉じていれば`null`）。
    *   `open(options)` → `boolean`：`onChange`・`onCommit`・`onCancel`が関数でなければ`Error`。開いている（`#session`がある）なら`false`。`pickerStateFromColor(color)`が`null`なら`false`。状態・`#originalColor = colorFromPickerState(state)`（正規化した開いたときの色）・`#currentColor`（同じ値）・`#session`を入れ、`render(buildColorPickerView(state, #originalColor))`、`dialog.open(anchorElement)`が`false`なら状態を消して`false`。開いたときは`onChange`を呼ばない。
    *   部品の知らせ：四角・帯・欄→`ColorRules`の`updateStateFrom…`の結果が`null`でなければ`#apply(next)`。`#apply`：`#state = next`、`render`、`colorFromPickerState(next)`が`#currentColor`と違えば`#currentColor`を更新して`#session.onChange(color)`（同じ色ならつまみだけ動き、知らせない）。開いていなければ何もしない。
    *   ［OK］（`onSubmit`）：開いていなければ何もしない。知らせ先と`#currentColor`を取り出し、状態を消して`dialog.close()`、`onCommit(color)`。［キャンセル］（`onCancel`）：同様に`onCancel()`。
    *   `isOpen()` → `boolean`。
    *   クラスとファイル先頭のJSDoc：線・塗りを知らず、計算は`ColorRules`・DOMは`ColorPickerDialog`・反映は呼んだ側の知らせ先が持つこと。`open`のJSDocに、色の欄を足すときの手順（2章「要件6」）。
    *   このタスクでは`ColorPickerWiring`をどこからも生成しない。
*   **作業内容** :
    *   `js/wiring/ColorPickerWiring.js`を新規作成（指示のとおり。typedef`ColorPickerOpenOptions`・`ColorPickerSession`、`constructor`・`open`・`isOpen`、private`#applyFrom`・`#apply`・`#finish`・`#reset`）。importは`../edit/ColorRules.js`と`../palette/ColorPickerDialog.js`だけ。どこからも生成しない。
    *   `open`のJSDocに知らせの契約と色の欄を足す手順を記載。ファイル・クラス・open のコメントに「線」「塗り」を書いていない（配線の語を除く）。
    *   `node --test`全件合格（4525件）、`node tools/check-rules.js`合格。
    *   補足：`#finish`は`#reset()`（状態・知らせ先を外す）→`dialog.close()`→`onCommit`/`onCancel`の順（記録を外してから知らせる、の指示どおり）。`open`で`dialog.open`が`false`のときは`#reset()`して`false`。

### タスク5: `ShapeStyleEditor`に開いた記録の口（開く・映す・確定・取り消し）を足す
*   **指示** :
    *   2章「要件2」のとおり足す。フィールド`#colorEdit = null`（`ColorEditSession|null`）。
    *   今の変更メソッドの冒頭の`this.#finishPreview();`の直後（`setStrokeWidth`・`applyStyle`・`#toggleEnabled`・`#setEnabled`）と、`previewColor`の冒頭に`this.#finishColorEdit();`を足す。`beginColorEdit`の冒頭では`this.#finishPreview();`と`this.#finishColorEdit();`を呼ぶ（2つの記録が同時に残らないように。今の口はタスク7で消す）。
    *   `#finishColorEdit`・`cancelColorEdit`の「入れ替わった」の判定は今の`#finishPreview`と同じく`model.getShapes()`（全部）で見る（理由も同じ。JSDocに書く）。
    *   ［OK］で色を動かしたかどうか（発注者の決定（2026-12-04））：2章「要件2」のとおり、`beginColorEdit`で`openedColor`・`mixed`を記録に入れ、`#finishColorEdit`で確定時の色（`session.color ?? openedColor`）と`openedColor`を比べて3つに分ける。①動かした＝反映先すべてにその色を入れ、その項目を「あり」にして1件。②動かしていない・混在＝開く前へ戻してから、元の色が文字列の反映先だけに`openedColor`を入れて1件（あり/なしは変えない。直前に使った値は開く前のまま＝色も有無も変えない）。③動かしていない・混在でない＝開く前へ戻すだけで記録しない（文字列も書き換えない）。この決まりは`#finishColorEdit`と`commitColorEdit`のJSDocに書く。
    *   ②（混在で揃えて1件）は［OK］の経路だけ：`commitColorEdit`は`#finishColorEdit({ alignMixed: true })`を呼び、`beginColorEdit`の冒頭・ほかの変更メソッドの冒頭の暗黙の確定は`#finishColorEdit()`（`alignMixed`は`false`）を呼ぶ。暗黙の確定で色を動かしていないときは、混在でも開く前へ戻すだけで記録しない。色を動かしていたときの暗黙の確定は①と同じ。この区別も`#finishColorEdit`のJSDocに書く。
    *   クラスのJSDocに開いた記録の方式（開く→映す→［OK］で1件／［キャンセル］で戻す、他の変更メソッドの冒頭で確定、入れ替わったら捨てる、`cancelColorEdit`で覚えている色も戻す理由）を足す。「持たないもの」の「透明度、独自のカラーピッカー（…）」は、透明度（アルファ）を持つようになるので直す（「図形ごとの不透明度」は持たない、に直す。独自のカラーピッカーのDOMは`palette/ColorPickerDialog`が持つ）。
    *   テスト（`test/edit/ShapeStyleEditor.test.js`の末尾に足す。補助関数`setup`・`makeRect`・`makeLine`・`countUndo`・`dump`を使う）：
        *   `beginColorEdit`：表に無い`target`は`null`、色の欄に出ている色を返す（`#rrggbbaa`も）、塗れる形が無い選択の`'fill'`は`null`で何も変えない。
        *   開いてから何度`previewColorEdit`しても履歴は開かず図形へすぐ映り、`commitColorEdit`で1件、取り消し1回で開く前の色、やり直しで確定の色。`console.warn`は出ない。
        *   `cancelColorEdit`：図形の色・線と塗りのあり/なし（線なしの図形に色を映してから取り消すと`null`に戻る）・直前に使った値（色と有無）が開く前に戻り、履歴に記録されない。覚えている色も戻る（線なしの図形で取り消した後の`getPanelView().stroke.color`が開く前と同じ）。
        *   開いた色のまま`commitColorEdit`すると記録されない。何も映さずに`commitColorEdit`しても`#rrggbb`の図形は変わらない。
        *   色を動かさずに［OK］（発注者の決定（2026-12-04））：
            *   混在でない：線なしの図形で線の色を開いてそのまま`commitColorEdit(開いたときの色)`しても線なし（`strokeColor === null`）のまま。`'#FF0000'`・`'#f00'`の図形でそのまま確定しても文字列はそのまま。`'red'`（表示できない色）の図形も`'red'`のまま。どれも履歴に記録されず、直前に使った値（色と有無）・`getPanelView()`の色も開く前のまま。
            *   途中で別の色を映してから開いたときの色に戻して確定しても「動かしていない」扱いで、図形・直前に使った値が開く前に戻り、記録されない。
            *   混在：色の違う2つ（例：`'#ff0000'`と`'#00ff00'`）と線なしの図形を選び、そのまま確定すると、色を持つ2つが表示中の色（最も手前の色）になり、線なしの図形は線なしのまま。1件で記録され、取り消し1回で各自の元の色。直前に使った値は開く前のまま。
            *   動かした：線なしの図形を含む選択で開いたときと違う色を確定すると、反映先すべてがその色になり線ありになる（1件）。
        *   半透明の色を受理する：`'#11223380'`が図形と直前に使った値にそのまま入る。`'#112233ff'`は`'#112233'`になる。`'red'`・記録が無いときの`previewColorEdit`・`commitColorEdit`は`false`。
        *   混在：色の違う2つを選んで開くと最も手前の色が返り、（動かしても動かさなくても）確定で2つともその時の色、取り消しで各自の元の色。
        *   表示できない色：`'red'`の図形で開くと覚えている色が返り、映してから取り消すと`'red'`に戻る。
        *   選択なし：直前に使った値だけが変わり、取り消しで戻り、図形・履歴は変わらない。
        *   開いている間に図形が入れ替わる（`replaceAllShapes`）と、`previewColorEdit`・`commitColorEdit`は`false`で記録されない。
        *   開いている間に別の変更メソッド（例：`setStrokeWidth`）が呼ばれたとき（暗黙の確定）：
            *   先に開いたときと別の色を`previewColorEdit`で映してから呼ぶと、先に確定されて2件になる。
            *   色を映さずに呼ぶと、開く前へ戻るだけで記録されず、その変更メソッドの1件だけになる。混在（色の違う2つ）を選んで開いた場合も、色は各自の元の色のまま揃わず1件だけ。
            *   開いている間に別の項目の`beginColorEdit`を呼んだときも同じ（色を動かしていなければ前の記録は記録されない）。
    *   テスト（`test/edit/StyleEyedropper.test.js`の末尾に足す）：実物で、`#rrggbbaa`の線・塗りの手本を取り込むと、選択中の図形と直前に使った値にアルファを含めてそのまま入る。
*   **作業内容** :
    *   `js/edit/ShapeStyleEditor.js`：typedef`ColorEditSession`、フィールド`#colorEdit`、`beginColorEdit`・`previewColorEdit`・`commitColorEdit`・`cancelColorEdit`、private`#restoreColorEdit`（キャンセルと「動かしていない」確定の共通の戻す手順）・`#isSessionIntact`（`getShapes()`全部での入れ替わり判定）・`#finishColorEdit({ alignMixed })`を足した。`setStrokeWidth`・`applyStyle`・`#toggleEnabled`・`#setEnabled`・`previewColor`の冒頭に`#finishColorEdit()`を足し、`beginColorEdit`の冒頭で`#finishPreview()`・`#finishColorEdit()`を呼ぶ。今の`previewColor`・`commitColor`・`finishColorPreview`・`#preview`は残した。クラスのJSDocに開いた記録の方式を足し、「持たないもの」を直した（先頭の責務定義は未変更。タスク7）。
    *   テスト：`test/edit/ShapeStyleEditor.test.js`末尾に開いた記録のテスト（開く・映す・確定・取り消し・色を動かさない確定の3つの場合・半透明・混在・表示できない色・選択なし・入れ替わり・暗黙の確定）、`test/edit/StyleEyedropper.test.js`末尾に半透明の取り込みのテストを足した。`node --test`全件合格、`node tools/check-rules.js`合格。

### タスク6: オプションバーの色の欄を`<button>`にし、`main.js`でカラーピッカーの小窓へつなぐ
*   **指示** :
    *   `index.html`：
        *   色の欄のHTMLを2章「要件3」の`<button>`の形にする（線・塗りの2つ）。
        *   CSSの`.option-color-frame input[type="color"]`を`.option-color-button`（と中の`.option-color-checker`・`.option-color-swatch`、`:disabled`）に置き換える。`.option-color-frame`のコメントの「欄は32×24px」は残す。
        *   コメントの直し：配色の定義の`color-scheme: dark`の説明の「（スクロールバー・チェックボックス・色の欄の外枠）」から「色の欄の外枠」を除く。入力欄の配色のコメントの「色の欄（input[type="color"]）・チェックボックスには当てない（色の見本は変えない）」を「チェックボックスには当てない」にする。
    *   `palette/OptionBarStyleGroup.js`：
        *   `#strokeColor`・`#fillColor`を`HTMLButtonElement`にし、色見本`#option-stroke-color-swatch`・`#option-fill-color-swatch`を解決するフィールドを足す（欠ければ今と同じく`console.warn`して配線しない）。
        *   `OptionBarStyleGroupActions`の`onColorInput`・`onColorChange`・`onColorEditEnd`を消し、`onColorOpen(target, anchorElement)`（色の欄の`click`。`target`は`'stroke'`・`'fill'`、`anchorElement`は押した`<button>`）を足す。コンストラクタの関数の確かめも4つにする。
        *   `#renderColor`：色見本の`style.backgroundColor = colorView.color`（毎回入れてよい）、ボタンの`disabled`・`title`、包む要素の`data-color-note`。
        *   JSDocの直し：typedef`OptionBarColorView.color`（`#rrggbb`または`#rrggbbaa`）、クラスのJSDocの「色はブラウザ標準の`<input type="color">`で選び、独自のカラーピッカーは持たない」を「色の欄は色見本の`<button>`で、押すと`onColorOpen`を知らせるだけ（小窓は持たない。半透明の色は市松模様の上に重ねて見せる）」に、「表示の規則」の色の欄の行を新しい形に。色の欄のキーの扱い（2章「要件3」の最後）を書く。
    *   `main.js`（7.7.のブロック）：
        *   `import { ColorPickerWiring } from './wiring/ColorPickerWiring.js';`を足す。
        *   `shapeStyleEditor`の生成の後に`const colorPickerWiring = new ColorPickerWiring({ dialogElement: document.getElementById('color-picker-dialog') });`（コメント：小窓の配線はColorPickerWiring（wiring/）が持ち、線・塗りを知らない。ここは生成とつなぎだけ）。
        *   `OptionBarStyleGroup`のコールバックの3つ（`onColorInput`・`onColorChange`・`onColorEditEnd`）を`onColorOpen: (target, anchorElement) => openStyleColorPicker(target, anchorElement)`に置き換える。
        *   関数`openStyleColorPicker(target, anchorElement)`（JSDoc付き）：`colorPickerWiring.open({ color: shapeStyleEditor.beginColorEdit(target), anchorElement, onChange: (color) => shapeStyleEditor.previewColorEdit(color), onCommit: (color) => shapeStyleEditor.commitColorEdit(color), onCancel: () => shapeStyleEditor.cancelColorEdit() })`が`false`なら`shapeStyleEditor.cancelColorEdit()`（開けなかった記録を閉じる。`beginColorEdit`が`null`のときも`open`は`false`）。
        *   ブロックの先頭のコメントの「色のプレビュー」を「カラーピッカーの開いた記録」などに直す。
    *   `core/FocusKeyYieldRules.js`：`SPACE_OPERATED_INPUT_TYPES`のJSDocの「現在、これらのtypeのinput要素は、オプションバーのスタイルのまとまりの色の欄（color）と、角のまとまりのチェックボックス（checkbox。`change`の後にフォーカスを外す）だけ。」を「現在、これらのtypeのinput要素は、角のまとまりのチェックボックス（checkbox。`change`の後にフォーカスを外す）だけ（colorのinput要素は無い）。」にする。判定・ほかのコメントは変えない。
    *   `core/KeyboardShortcuts.js`（発注者の決定（2026-12-04））：`type="color"`の`input`を「色の欄」と呼んでいるコメントの今の事実だけを直す。判定のコード（`isSpaceOperatedInputElement`の呼び出しなど）は変えない。直す箇所：
        *   3行目（先頭の責務定義）・339行目（受理判定の手順4）・382行目（手順4のコードのコメント）の「（typeがcheckbox・colorのinput。色の欄）」：「色の欄」を除き、今当たるのは角のまとまりのチェックボックスだけ（colorのinput要素は無い）と分かる形にする（例：「（typeがcheckbox・colorのinput。今当たるのは角のまとまりのチェックボックス）」）。先頭の責務定義は3行以内のまま。
        *   342〜343行目（手順5の括弧書き）と162行目（Tabの説明の「色の欄（手順4）」）の「色の欄」：「Spaceで操作する入力部品」（または「手順4の入力部品」）に言い換える。意味（手順4に当たる部品にフォーカスがある間の扱い）は変えない。
        *   言い換えた後の文が事実と合っているかを確かめる。特に343行付近の「これはドラッグを始めた時点でフォーカスが色の欄に残っている場合に起こり得る」は、言い換えた後、今この手順4に当たる部品（角のまとまりのチェックボックス。`FocusKeyYieldRules`の`SPACE_OPERATED_INPUT_TYPES`のJSDocでは`change`の後にフォーカスを外す）で本当に起こり得るかを、`js/core/FocusKeyYieldRules.js`と角のまとまりの部品のソースを読んで確かめ、どの欄で起こり得るかが事実と合う書き方にする（判定の意味は変えない。確かめた結果は作業内容に書く）。
        *   ほかのコメント・判定は変えない。`Grep`で`色の欄`が`js/core/KeyboardShortcuts.js`に残っていないことを確かめる。
    *   このタスクの後、`ShapeStyleEditor`の`previewColor`・`commitColor`・`finishColorPreview`はどこからも呼ばれない（タスク7で消す）。
*   **作業内容** :
    *   `index.html`：色の欄を`<button type="button" class="option-color-button">`（中に`.option-color-checker.color-checker`と`.option-*-color-swatch`）にし、CSSを`.option-color-button`（32×24px・`box-sizing: border-box`・余白2px・枠`--color-input-border`・地`--color-input-background`）・`:disabled`（`opacity: 0.4`）・`.option-color-checker`／`.option-color-swatch`（欄いっぱい）に置き換えた。`color-scheme: dark`の説明と入力欄の配色のコメントから色の欄の言及を除いた。
    *   `js/palette/OptionBarStyleGroup.js`：`#strokeColor`・`#fillColor`をボタンにし、色見本のフィールドを足した。`onColorInput`・`onColorChange`・`onColorEditEnd`を`onColorOpen(target, anchorElement)`（`click`）に置き換え、確かめを4つにした。`#renderColor`は色見本の`style.backgroundColor`・ボタンの`disabled`・`title`・包む要素の`data-color-note`。JSDoc（typedef・クラス・色の欄のキーの扱い）を直した。
    *   `js/main.js`：`ColorPickerWiring`をimportし、`colorPickerWiring`の生成と`openStyleColorPicker(target, anchorElement)`（`open`が`false`なら`cancelColorEdit()`）を足し、3つのコールバックを`onColorOpen`に置き換えた。ブロック先頭のコメントを直した。
    *   `js/core/FocusKeyYieldRules.js`：`SPACE_OPERATED_INPUT_TYPES`のJSDocの「現在…」を直した。`js/core/KeyboardShortcuts.js`：先頭・162行目・手順4・手順5・手順4のコードのコメントの「色の欄」を直した（`Grep`で残りなしを確認。判定のコードは変更なし、先頭の責務定義は3行のまま）。
    *   343行付近の「ドラッグ開始時にフォーカスが残っている場合」の確認：今手順4に当たるのは角のまとまりのチェックボックスだけ（`OptionBarCornerGroup.js`が`change`の後に`blur()`する）。起こり得るのはTabで入ったがまだ切り替えていない間などに限られるため、「その入力部品に残っている場合に起こり得る（チェックボックスは`change`の後にフォーカスを外すため通常は起こりにくい）」と書いた。
    *   `node --test`全件合格（4543）、`node tools/check-rules.js`合格。`previewColor`・`commitColor`・`finishColorPreview`は`js/`の`ShapeStyleEditor`の定義だけが残る（タスク7で消す）。

### タスク7: `ShapeStyleEditor`の今のピッカー操作中の記録を消し、テストを新しい口へ置き換える
*   **指示** :
    *   `ShapeStyleEditor.js`：`ColorPreview`・`#preview`・`previewColor`・`commitColor`・`finishColorPreview`・`#isSamePreview`・`#finishPreview`と、その呼び出し（各メソッドの冒頭の`this.#finishPreview();`）を消す。先頭の責務定義の「ピッカー操作中の記録の確定」を「カラーピッカーの開いた記録（映す・確定・取り消し）」に直す。クラスのJSDocの「ピッカー操作中の記録の方式」「確定の契機」「確定前に他の操作が起きた場合」「ブラウザによっては…」の段落を消し、タスク5で足した開いた記録の段落に一本化する（`isDragging()`を見ない理由の段落は残す）。`previewColorEdit`のJSDocの「`toColorInputValue`で変換できなければ`false`」は残す。
    *   テストの置き換え（観点は保つ。補助として各ファイルに`commitColor(editor, target, color)`＝`editor.beginColorEdit(target); return editor.commitColorEdit(color);`のような関数をJSDoc付きで置いてよい。どのファイルでも、開いたときの色と同じ色での確定は「動かしていない」扱いになることに注意する）：
        *   `test/edit/ShapeStyleEditor.test.js`：`commitColor`を使うケース（前後が同じなら記録しない・線なしに線が付く・塗れる形だけ・直前に使った値・選択中の図形の順・選択なし）を新しい口へ。開いたときの色と同じ色での確定は「動かしていない」扱い（発注者の決定（2026-12-04）。混在でなければ何も変えない）になるので、色を入れることを確かめるケースは開いたときと違う色で確定する形にする。`previewColor`・`finishColorPreview`だけを確かめるケース（inputの連続・finishColorPreview・別の項目・選択が変わる・外部のbeginEdit/commitEdit・undo・toggle/applyStyleの前の確定）は、タスク5で足した同じ観点のケースと重なるものは消し、重ならない観点（外部の`beginEdit`/`commitEdit`が挟まっても後の確定が1件、開いている間の`undo`で対が崩れない、`toggleStrokeEnabled`・`applyStyle`の前に確定されて2件。先に開いたときと別の色を映してから呼ぶ＝2章「要件2」の「暗黙の確定」）は新しい口で書き直す。
        *   `test/edit/CompoundStyle.test.js`：`commitColor`・`previewColor`を新しい口へ（「ピッカーの操作中も一番下の図形に1件で記録される」は開いてから映して確定する形に）。
        *   `test/edit/EditableTargets.style.test.js`：`previewColor`・`commitColor`・`finishColorPreview`を新しい口へ（「プレビューの後にロックしても、変えられる間に付けた色を1件として記録し終える」は開いて映した後にロックしてから`commitColorEdit`する形に）。
    *   `js/`の中に`previewColor`・`commitColor`・`finishColorPreview`の呼び出しが残っていないことを`Grep`で確かめる。
*   **作業内容** :
    *   `js/edit/ShapeStyleEditor.js`：`ColorPreview`のtypedef・`#preview`・`previewColor`・`commitColor`・`finishColorPreview`・`#isSamePreview`・`#finishPreview`と、各メソッド冒頭の`this.#finishPreview();`を消した。先頭の責務定義を「カラーピッカーの開いた記録（映す・確定・取り消し）」に直し、クラスのJSDocの「ピッカー操作中の記録の方式」「確定の契機」「確定前に他の操作が起きた場合」「ブラウザによっては…」を消して開いた記録の段落に一本化した（`isDragging()`を見ない理由は残した）。`#isSessionIntact`のJSDocが指していた`#finishPreview`の理由を、その場の文に書き直した。`applyStyle`・`#toggleEnabled`のJSDocの「ピッカー操作中の記録」の言い方も直した。
    *   `test/edit/ShapeStyleEditor.test.js`：補助`commitColor(editor, target, color)`を足し、`commitColor`を使うケースを新しい口へ（色を入れるケースは開いたときと違う色で確定）。`previewColor`・`finishColorPreview`だけのケースのうち、タスク5のケースと重なるもの（表に無いtarget・変換できない色、inputの連続、`finishColorPreview`、`setStrokeWidth`の前の確定、図形の入れ替わり）は消した。重ならない観点（別の項目を開く・選択が変わる・外部の`beginEdit`/`commitEdit`・開いている間の`undo`）は新しい口で書き直し、`toggleStrokeEnabled`・`applyStyle`の前の確定も、開いて別の色を映してから呼ぶ形に直した。選択なしのケースの`previewColor`も新しい口へ。
    *   `test/edit/CompoundStyle.test.js`・`test/edit/EditableTargets.style.test.js`：同じ補助を置き、`commitColor`・`previewColor`・`finishColorPreview`を新しい口へ（「ロックした後」のケースは、映した後にロックしてから`commitColorEdit`する形）。
    *   `Grep`で`js/`・`test/`に`previewColor(`・`commitColor(`（補助を除く）・`finishColorPreview`が残っていないことを確認。`node --test`全件合格（4538）、`node tools/check-rules.js`合格。

### タスク8: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **指示** :
    *   2章「開発資料の更新予定」の各項目（とタスク中に追記された項目）を、資料冒頭の記載基準で反映する。`import-rules`の表は変えない。
*   **作業内容** :
    *   「開発資料の更新予定」の2項目だけを`PROJECT_ARCHITECTURE.md`へ反映した（ほかのタスクからの追記は無かった）。①2章「責務の持ち主」の`履歴の積み方`の行の下に`ColorRules`の行を足した。②1章「表で照らせない、判断の要る向き」の`edit/`内のimportの行に、規則の`StylePanelRules`が`ColorRules`をimportする形を加えた。`import-rules`の表は変えていない。

## 5. 懸念事項・要確認ポイント
*   **【関係する範囲】の外で読んだもの（理由）**：`js/core/VectorModel.js`の`updateNewShapeStyle`・`updateShapeStyles`（値を検証しないこと、idで図形を探すこと＝入れ替わった図形への誤った反映を避ける判定が要ることの確認）、`js/core/HistoryManager.js`の`beginEdit`・`commitEdit`の行（前後が同じなら記録しないことの確認）、`js/core/InputTracker.js`の`handleKeyUp`（普通のボタンでのSpaceの扱いの確認）、`js/core/KeyboardShortcuts.js`・`js/core/AltKeyGuard.js`のFocusKeyYieldRulesを使う行（同）、`js/shapes/`の各図形の`draw`の色の行・`js/core/ThumbnailRenderer.js`・`js/core/CompoundPathRenderer.js`・`js/core/CanvasManager.js`の色の行・`js/shapes/ShapeDataValidation.js`・`js/io/DocumentSerializer.js`・`js/io/SpriteSerializer.js`・`js/io/DrawElementReader.js`・`js/io/CodeExporter.js`の色の行（要件3・5の「直さずに済む」の確認）、`tools/check-rules.js`の先頭（import の表の照らし方）、`js/wiring/`の各ファイルのimportの行（wiring/からedit/の規則をimportする前例）、`_log/res/261204_1608_RES_Interrupt_Png_Export.md`の冒頭（計画書の書き方の前例）。
*   **タスク3の目視確認を推奨**：小窓の見た目（四角・帯・つまみの大きさ、色見本の並び、`.tool-btn`の縦並びのボタン、16進の欄の幅）は未確認（`:root`の寸法のみで調整可）。`.color-picker-field`は`<label>`だけで見出し文字を付けていない。開発資料への影響は新規に無し。
*   **`js/core/KeyboardShortcuts.js`のコメントが古くなる（決定済み）**：先頭（3行目）・162行目・339〜343行目・382行目のコメントが「typeがcheckbox・colorのinput。色の欄」のように`type="color"`の`input`を「色の欄」と呼んでいる。タスク6の後、オプションバーの色の欄は`<button>`になり、この判定に当たらなくなるため、「色の欄」の言い方は事実と合わなくなる（判定そのものは変わらない）。→ 発注者の決定（2026-12-04）：タスク6の対象に`js/core/KeyboardShortcuts.js`を加え、コメントの今の事実だけを直す（判定のコードは変えない）。決定で挙がったのは3・339〜343・382行付近で、162行目も同じく`type="color"`の`input`を「色の欄（手順4）」と呼んでいるので、同じ直しの対象に含めた。
*   **規則のファイルを`core/`でなく`edit/`に置いた**：`core/`に置くと`StylePanelRules`から呼ぶのに`import-rules`の表（`js/edit/ -> js/core/`の「出元だけ」）を変える必要があり、表の変更は最終タスクでしかできず途中のタスクで`node tools/check-rules.js`が通らなくなるため。代わりに「`edit/`内の規則が規則をimportする」形が1つ加わる（最終タスクで資料の判断の要る向きへ反映）。
*   **色を動かさずに［OK］を押したときの振る舞い（決定済み）**：発注者の決定（2026-12-04）：確定時の色（正規の形）が開いたときに色の欄に出ていた色（正規の形）と同じなら「動かしていない」とする。①動かしていない・混在＝表示中の色を反映先すべてに入れて1件記録し、線・塗りのあり/なしは変えない（線なしの図形を線ありにしない）。②動かしていない・混在でない＝何も変えず記録もしない（線なしの図形は線なしのまま、`'#FF0000'`・`'#f00'`などの文字列も書き換えない。表示できない色の図形も元の文字列のまま。直前に使った値も開く前のまま）。③動かした＝反映先すべてにその色を入れ、その項目を「あり」にして1件記録する。2章「要件2」・タスク5の指示とテストに反映した。
    *   決定済み：①（動かしていない・混在）のときの直前に使った値は、開く前のまま（色も有無も変えない）で確定する（実装統括AIの判断）。
    *   ①で混在を揃えて1件記録するのは［OK］（`commitColorEdit`）の経路だけ。`beginColorEdit`の冒頭・ほかの変更メソッドの冒頭の暗黙の確定で色を動かしていないときは、開く前へ戻すだけで記録しない（混在でも揃えない）。色を動かしていたときの暗黙の確定は③と同じ（実装統括AIの判断。2章「要件2」の「暗黙の確定」）。
    *   途中で動かしてから開いたときの色へ戻して［OK］を押した場合も「動かしていない」に当たる（確定時の色だけで比べるため）。
*   **`Enter`と［キャンセル］のフォーカス（決定済み）**：発注者の決定（2026-12-04）：［キャンセル］にフォーカスがあるときの`Enter`はキャンセルにする（出力（PNG）の小窓`PngExportDialog`の前例と同じ）。それ以外のフォーカス（16進の欄・不透明度の欄・色の四角や帯・［OK］など）では`Enter`は確定。2章「要件2」のキーの項とタスク3の指示に反映した。
*   **小窓の位置**：押した色の欄の左下に出し、画面の端からはみ出すときの寄せはしない（スタイルのまとまりは2行目の左端にあり、1280×800で収まる見込み）。小さい画面での見え方はテストプレイで確かめてほしい。
*   **見た目の確認（テストプレイ）**：オプションバーの色の欄を`<button>`にしたことによる不透明な色の見え方（今のブラウザ標準の色見本との差）、色の四角・帯・つまみ・市松模様の見え方、小窓の外まで引いたときの追従、色相の帯の位置が灰色・黒で保たれること。寸法の値（`--picker-*`・`--checker-size`）・`--color-checker-dark`は目安。
*   **途中のタスクの見え方**：タスク2〜5の間は、読み込んだ作業データの`#rrggbbaa`の色を今の`<input type="color">`に入れられず、色の欄が黒く見える（タスク6で直る）。
*   **ゲーム側の`globalAlpha`**：書き出したJSの`draw`は今までどおり`globalAlpha`を明示しないので、ゲーム側で`globalAlpha`を下げて描くと、半透明の色はさらに薄くなる（今の不透明な色と同じ扱い。変えない）。
*   **タスク5の実装メモ**：`originalRemembered`は`getPanelView()`を呼んだ後の`#rememberedColors[target]`（表示と同期した値）を記録した。`previewColorEdit`は`entries`が空のとき`updateShapeStyles`を呼ばない。動かしていない確定で`entries`の元の色が文字列の図形が0個なら記録しない。ここまでの口は画面から未接続（タスク6でつなぐ）。タスク7で先頭の責務定義の「ピッカー操作中の記録の確定」の直しが残る。
*   **タスク6の実装メモ・目視確認を推奨**：色の欄ボタンの不透明・半透明の見え方（余白2px・枠・地）、混在・表示できない色の覆い（`::after`の`inset: 2px`）との重なり、小窓の開く位置は未確認（テストプレイ）。`js/core/InputTracker.js`の1388・2074行付近のコメントにも「checkbox・colorのinput」の言及があるが、判定の説明として残した（指示の対象外）。
*   **タスク7の実装メモ**：テストの件数が4543→4538に減ったのは、タスク5のケースと重なる旧ケース（5件ほど）を消したため。ほかの変更メソッドの冒頭の暗黙の確定は`#finishColorEdit()`の1つだけになった。
*   **通しの監査の後の修正**：①`PROJECT_ARCHITECTURE.md`の「責務の持ち主」の色の行から色の持ち方の細則（不透明・半透明の形）を外し「（16進の形）」だけにした（色の持ち方はソースのコメントに書く決まり）。②`js/palette/ColorPickerDialog.js`の`#bindPointer`の`pointerdown`で、`setPointerCapture`・通知の前に、フォーカスが16進の欄か不透明度の欄にあればその欄を`blur()`して外すようにした（ブラウザによっては押してもフォーカスが欄に残り、引いている間も欄が古い値のまま残るおそれがあったため）。`#bindPointer`とクラスのJSDocに1文ずつ追記。色の計算は持ち込んでいない。
*   **テストプレイ**：発注者が確認し OK（2026-12-04）。
