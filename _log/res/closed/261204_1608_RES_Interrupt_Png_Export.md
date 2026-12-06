# RES: 作業計画・作業レポート (Interrupt) : PNG出力（「ファイル」メニューから、指定の幅・高さのPNGを絵全体から描いて保存する）
* 参照元REQ: `./_log/req/261204_1508_REQ_Interrupt_Png_Export.md`

## 1. 作業目的
描いた絵を画像の素材（WEB用のアイコンなど）として使うため、「ファイル」メニューに「出力（PNG）」を足す。押すと画面中央の小窓（モーダル）で幅・高さ（1〜4096の整数px。初期は512×512、前回の値を `localStorage` に覚える）を入れ、見えている図形全部の**線を含まない外枠**を、比率を保って指定の大きさへ収め（中央に置き、余りと背景は透明）、出力（JS）と同じJSのテキストの `draw(ctx)` で描いたPNGを `<キャンバス名>.png` としてダウンロードする。

描き方・外枠・収める計算は既存のもの（書き出したJSの `draw`・`SpriteSerializer.computeShapesGeometryBounds`・`SpriteFitRules.computeSpriteFitTransform`）を使い、二重に持たない。書き出し形式・作業データ・履歴・自動保存には触れない。

## 2. アーキテクチャ設計

### 全体の流れ（今の import してよい向きの表を変えずに組む）
```
メニュー「出力（PNG）」(core/MenuItemRules の定義・押せる判定)
  └ MenuBarWiring が commands.exportPng を呼ぶ
      └ main.js: () => pngExportWiring.open()
          └ wiring/PngExportWiring（新規）
              ├ sizeStorage.load()            … io/PngSizeStorage（新規。localStorage を呼ぶ唯一のモジュール）
              ├ palette/PngExportDialog（新規。<dialog> の DOM 専任）.open(...)
              ├ 入力のたび core/PngExportRules（新規）.resolvePngSizeInput → dialog.setSubmitEnabled
              └ ［出力］/Enter: 検証OK → dialog.close() → sizeStorage.save() → exportPng(w, h)
                  └ main.js: (w, h) => canvasFileOperations.exportPng(w, h)
                      └ edit/CanvasFileOperations.exportPng（追加。DOM を知らない手順）
                          ├ extentReader.getAllGeometryBounds()   … edit/ShapeExtentReader（追加）
                          ├ CodeExporter.toModuleText(SpriteSerializer.serialize(model.getItems()))（出力（JS）と同じ経路）
                          ├ await pngRenderer.render(moduleText, bounds, w, h) … io/SpriteRasterizer（新規。注入）
                          │     computeSpriteFitTransform(bounds, w, h, 0) → Blob URL の動的 import → 画面外 <canvas> に setTransform → draw(ctx)
                          └ await fileIO.downloadPng(canvas, キャンバス名) … io/DocumentFileIO（追加。toBlob('image/png') → <a download>）
```
*   import の向きの確認（`PROJECT_ARCHITECTURE.md` の `import-rules` の表。**表は変えない**。表にない向きを足すと各タスクの後の `node tools/check-rules.js` が通らないため、表に収まる形にした）：
    *   `io/SpriteRasterizer` → `core/SpriteFitRules`・`core/PngExportRules`（`js/io/ -> js/io/ js/core/`）。
    *   `io/PngSizeStorage` → `core/PngExportRules`（同上）。
    *   `wiring/PngExportWiring` → `core/PngExportRules`・`palette/PngExportDialog`（`js/wiring/ -> js/core/ js/edit/ js/palette/`）。`io/` は import しない（`PngSizeStorage` は注入で受け、JSDoc の型も `import('../io/…')` で書かず、`{load, save}` の形で書く。`import(…)` の型参照もフォルダの向きで照らされるため）。
    *   `palette/PngExportDialog` は何も import しない。`core/PngExportRules` は何も import しない。
    *   `edit/CanvasFileOperations` は新しい import を足さない（`core/` を import する出元に入っていないため。収める計算は `io/SpriteRasterizer` の中で行い、`SpriteRasterizer` は注入で受ける）。
    *   `main.js` は `io/SpriteRasterizer`・`io/PngSizeStorage`・`wiring/PngExportWiring` を import する（`js/main.js -> …` の表どおり）。

### 要件1: メニューの項目
*   `core/MenuItemRules.js` の `MENU_DEFINITIONS` の「ファイル」で、`exportSprite` の次に `item('exportPng', '出力（PNG）', null, null, undefined, { command: 'exportPng', title: '…' })` を足す（区切りは足さない。キーの表記なし）。`title` は「絵全体（隠した図形を除く）を、指定の幅・高さのPNG（.png）の画像としてダウンロードします」。
*   `MenuItemFacts` に `visibleShapeCount: number`（見えている図形の数。`model.getVisibleShapes().length`）を足す。判定は `resolveMenuItemStates` の1か所で `exportPng: listEnabled && typeof facts.visibleShapeCount === 'number' && facts.visibleShapeCount > 0`（`listEnabled` は出力（JS）と同じ `!isListLocked(fileState)`）。
*   照会の値は `wiring/MenuBarWiring.js` の `#collectFacts` が `visibleShapeCount: model.getVisibleShapes().length` として集めるだけ（比べない）。
*   `KeyboardShortcuts` の対応表には足さない。`main.js` の `commands` に `exportPng: () => pngExportWiring.open()` を足す（`MenuBarWiring` の生成時の `commands` の検査に通すため、項目の追加と同じタスクで足す）。

### 要件2: 幅・高さの小窓
*   **規則（`core/PngExportRules.js`。新規・状態なし・import なし・DOM なし）**
    *   `PNG_SIZE_MIN = 1`・`PNG_SIZE_MAX = 4096`（幅・高さの範囲の唯一の定義箇所）、`DEFAULT_PNG_SIZE = Object.freeze({ width: 512, height: 512 })`（初期値の唯一の定義箇所）。
    *   `isValidPngSize(value)`：`Number.isInteger(value)` かつ `PNG_SIZE_MIN ≤ value ≤ PNG_SIZE_MAX` なら `true`。
    *   `parsePngSizeText(text)`：文字列でなければ `null`。前後の空白を除き、`/^[0-9]+$/` に合わなければ `null`（空・小数 `1.5`・符号 `-1`・指数 `1e3` を通さない）。`Number(...)` の値が `isValidPngSize` なら数、そうでなければ `null`（`0`・`5000` は `null`。先頭の0（`0512`）は512）。
    *   `resolvePngSizeInput(widthText, heightText)`：両方 `parsePngSizeText` が数なら `{ ok: true, width, height }`、どちらかが `null` なら `{ ok: false, width: null, height: null }`（毎回新しいオブジェクト）。
    *   `resolveStoredPngSize(text)`：保存の文字列（`string|null`）から幅・高さを読み直す。`JSON.parse` を `try` で包み、結果がプレーンなオブジェクトで `width`・`height` がともに `isValidPngSize` なら `{ width, height }`、それ以外（`null`・壊れたJSON・範囲外・小数・キー欠け・配列など）は `DEFAULT_PNG_SIZE` の写し（新しいオブジェクト）。例外を投げない。
    *   `formatStoredPngSize(size)`：`JSON.stringify({ width: size.width, height: size.height })`（保存の文字列の形の唯一の定義箇所。`resolveStoredPngSize` と往復する）。
*   **UI部品（`palette/PngExportDialog.js`。新規・import なし・DOM 操作専任）**
    *   対象は `index.html` の `<dialog id="png-export-dialog">`。中の `#png-export-width`・`#png-export-height`（`input type="number"`）・`#png-export-range`（範囲の表示）・`#png-export-submit`（［出力］）・`#png-export-cancel`（［キャンセル］）を `querySelector` で解決する。コールバック（`onInput`・`onSubmit`・`onCancel`）が関数でなければ `Error`。要素が欠けたら `console.warn` して配線しない（公開メソッドは何もしない。`isOpen()` は `false`）。
    *   `open({ width, height, min, max })`：開いていれば何もしない。2つの欄の `value` に `String(width)`・`String(height)`、`min`・`max` 属性に `min`・`max`、`#png-export-range` の `textContent` に `` `${min}〜${max}の整数（px）` `` を設定し、`dialog.showModal()`、幅の欄を `focus()`・`select()`。
    *   `close()`：開いていれば `dialog.close()`。`isOpen()`：`dialog.open`。`readValues()`：`{ widthText, heightText }`（欄の `value` そのまま）。`setSubmitEnabled(enabled)`：［出力］の `disabled = !enabled`。
    *   購読：2つの欄の `input` → `onInput()`。［出力］の `click` → `onSubmit()`。［キャンセル］の `click` → `onCancel()`。`dialog` の `cancel` イベント → `preventDefault()` して `onCancel()`（ブラウザの閉じる要求も同じ経路にする）。
    *   **後ろへキーを渡さない**：コンストラクタで `document.addEventListener('keydown', handler, true)`（capture）を1回登録する。`handler` は小窓が開いていなければ何もしない。開いていれば、`event.key === 'Alt'` のときだけ何もせず返し（`AltKeyGuard` の抑止を効かせるため）、それ以外はすべて `event.stopPropagation()` する（`document` の bubble で購読する `KeyboardShortcuts`・`InputTracker` のSpace・`AltKeyGuard` へ届かない。capture の `document` は bubble の `document` より先に走る。`window` の capture で `keydown` を購読するものは今のコードに無い）。そのうえで `event.isComposing` でなければ、`Escape` は `preventDefault()` して `onCancel()`、`Enter` は、フォーカスが［キャンセル］でなければ `preventDefault()` して `onSubmit()`（［キャンセル］にフォーカスがあるときの `Enter` はボタンの標準の押下＝キャンセル）。欄への文字の入力・`Tab` のフォーカスの移動は標準の動作のまま（`preventDefault()` しない）。
    *   `showModal()` により後ろ（キャンバス・メニュー・パネル）は操作を受けない（inert）。小窓は最上位の層に出るため `z-index` は要らない。
*   **配線（`wiring/PngExportWiring.js`。新規）**
    *   `constructor({ dialogElement, sizeStorage, exportPng })`：`sizeStorage.load`・`sizeStorage.save`・`exportPng` が関数でなければ `Error`。`new PngExportDialog(dialogElement, { onInput, onSubmit, onCancel })` を作って持つ。
    *   `open()`：小窓が開いていれば何もしない。`sizeStorage.load()` の値で `dialog.open({ width, height, min: PNG_SIZE_MIN, max: PNG_SIZE_MAX })`、続けて `#syncSubmit()`。
    *   `#syncSubmit()`：`dialog.readValues()` を `resolvePngSizeInput` に渡し、`ok` を `dialog.setSubmitEnabled` へ渡す（`onInput` もこれ）。
    *   `onSubmit`：`resolvePngSizeInput` を求め直し、`ok` でなければ何もしない（`Enter` で何もしない）。`ok` なら `dialog.close()` → `sizeStorage.save({ width, height })` → `void exportPng(width, height)`（戻り値の `Promise` は待たない）。
    *   `onCancel`：`dialog.close()` だけ（保存しない・覚えている値を変えない）。
    *   判定・計算は `core/PngExportRules` に渡すだけで持たない。状態は持たない（小窓の開閉は `PngExportDialog` の `isOpen()`）。
*   **画面（`index.html`）**
    *   `<div id="window-dev-panel">` の後、`<script>` の前に `<dialog id="png-export-dialog" class="png-export-dialog" aria-labelledby="png-export-title">` を置く。中身：見出し `<div id="png-export-title" class="png-export-title">出力（PNG）</div>`、幅・高さの欄（それぞれ `<label class="png-export-field"><span>幅</span><input type="number" id="png-export-width" step="1"><span class="png-export-unit">px</span></label>`。高さは `id="png-export-height"`）、`<p id="png-export-range" class="png-export-range"></p>`、ボタンの段 `<div class="png-export-buttons">` に `<button type="button" id="png-export-submit" class="tool-btn">出力</button>`・`<button type="button" id="png-export-cancel" class="tool-btn">キャンセル</button>`。`<form>` は使わない（`Enter` の扱いを `PngExportDialog` の1か所にするため）。`value`・`min`・`max`・範囲の文言は書かない（JS が書く。範囲の値は `core/PngExportRules` の1か所）。直前に HTML のコメントで「`palette/PngExportDialog` が開閉する。初期値・min・max・範囲の文言は JS が書く」旨を書く。
    *   CSS：配色は既存の名前を `var()` で使う（地 `--color-frame-background`・文字 `--color-text`・枠 `--color-divider`・影 `--color-shadow`・見出しの地 `--color-panel-header-background`・範囲の文字 `--color-text-muted`。欄は既存の `input[type="number"]` のルール、ボタンは既存の `.tool-btn` のルールのまま）。覆い（`::backdrop`）の色は配色の定義の `:root` に役割の名前 `--color-modal-backdrop: var(--color-loading-cover-background);` を足して使う（値を二重に書かない）。寸法は画面の配置の値の `:root` に `--png-export-dialog-width`（例 `260px`）・`--png-export-input-width`（例 `80px`）を足して使う。

### 要件3: PNGの描き方
*   **範囲**：`edit/ShapeExtentReader.js` に `getAllGeometryBounds()` を足す：`SpriteSerializer.computeShapesGeometryBounds(this.#model.getVisibleShapes())` を返す（見えている図形全部の線を含まない外枠。隠した図形を除きロックした図形を含む。線も塗りも無い図形も含む。0個なら `null`）。
*   **描く（`io/SpriteRasterizer.js`。新規）**：`class SpriteRasterizer` の `async render(moduleText, bounds, width, height)`：
    1. `isValidPngSize(width)`・`isValidPngSize(height)` でなければ `Error` を投げる。
    2. `fit = computeSpriteFitTransform(bounds, width, height, 0)`。`null` なら `Error`。
    3. `moduleText` を `new Blob([moduleText], { type: 'text/javascript' })` → `URL.createObjectURL` → `await import(url)` → `finally` で `URL.revokeObjectURL(url)`（`check/SpriteCheckPage.js` の `#importModule` と同じ手順。`check/` は import しない）。既定のexportが `draw` 関数を持たなければ `Error`。
    4. `document.createElement('canvas')` の `width`・`height` に入力の値そのもの（`devicePixelRatio` を掛けない）。`getContext('2d')` が `null` なら `Error`。背景は塗らない。
    5. `ctx.setTransform(fit.scale, 0, 0, fit.scale, fit.offsetX, fit.offsetY)` を当てて `sprite.draw(ctx)` を1回呼び、`canvas` を返す。
    *   描画命令（`moveTo`・`fill` など）を書かない。描くのは書き出したJSの `draw(ctx)` だけ。状態を持たない。例外は捕らえない（呼び出し側が捕らえる）。
*   比率が同じなら外枠の4辺がPNGの4辺に合い、違えば一方の2辺が合いもう一方は中央（`computeSpriteFitTransform` の決まりのまま）。線の外へのはみ出しは切れる（余白0）。

### 要件4: 保存と値の記憶
*   **ファイル名とダウンロード（`io/DocumentFileIO.js`）**
    *   定数 `PNG_IMAGE_EXTENSION = '.png'`・`PNG_IMAGE_MIME_TYPE = 'image/png'` を足す（唯一の定義箇所）。
    *   `toPngFileName(canvasName)`：`this.#toBaseName(canvasName) + PNG_IMAGE_EXTENSION`（`toSpriteModuleFileName` と同じ規則を共有。拡張子だけ違う）。
    *   `downloadPng(canvas, canvasName)`：`Promise<void>`。`canvas.toBlob(callback, PNG_IMAGE_MIME_TYPE)` を `Promise` で包み、`blob` が `null` なら `Error` で reject、得た `Blob` を `#downloadBlob(blob, this.toPngFileName(canvasName), PNG_IMAGE_MIME_TYPE)` へ渡す。`canvas` は解釈しない（`toBlob` を呼ぶだけ）。
    *   `#downloadBlob` の第1引数を `string|Blob` に広げる（`new Blob([content], { type })` は文字列も `Blob` も受ける。手順は変えない）。`#toBaseName` の JSDoc を「スプライトのJS・PNGのファイル名の共通の手順」に直す。クラスの JSDoc・先頭の責務に PNG の拡張子・MIMEタイプ・ダウンロードを足す。
*   **値の記憶（`io/PngSizeStorage.js`。新規）**：`class PngSizeStorage`。
    *   保存のキー `PNG_SIZE_STORAGE_KEY = 'oz-vector-editor.pngExportSize'`（唯一の定義箇所）。キャンバスの記録（IndexedDB の `CanvasStorage`）とは別の置き場所で、作業データ・キャンバスの記録に入れない。エディタ全体で1組。
    *   `constructor({ getStorage } = {})`：`getStorage` の既定は `() => globalThis.localStorage`（テストは偽物を返す関数を渡す。`globalThis` へ代入しない）。`localStorage` の取得自体が例外を投げるブラウザがあるため、取得は毎回 `load`・`save` の `try` の中で行う。
    *   `load()`：`try { text = getStorage().getItem(KEY) } catch { text = null }` → `resolveStoredPngSize(text)`。例外を投げない（使えない・壊れた値・範囲外は初期値512×512）。
    *   `save(size)`：`isValidPngSize` でない値は何もしない。`try { getStorage().setItem(KEY, formatStoredPngSize(size)) } catch (error) { console.warn(...) }`。例外を投げない。
    *   覚えるのは［出力］/`Enter` で出力を始めたとき（`PngExportWiring.onSubmit`。PNGの描画・ダウンロードの成否によらない。懸念事項1）。
*   **出力の手順（`edit/CanvasFileOperations.js` に `async exportPng(width, height)` を足す）**
    1. 受理：開始時点の `getState()` の `loading`・`busy` が偽（出力（JS）と同じ）。不受理なら何も変えず `false`。
    2. `#isProcessing = true`・`#notice = null`・`#notifyChange()`（処理中は `busy` が真になり、メニューのファイルの項目・パレットの行のボタンが押せない）。キャンバス名は開始時点の `state.openCanvasName ?? ''`。
    3. `try` の中で：`bounds = this.#extentReader.getAllGeometryBounds()`。`null`（見えている図形0個。UI上は押せない）なら通知なしで `false`。`moduleText = CodeExporter.toModuleText(SpriteSerializer.serialize(this.#model.getItems()))`。`canvas = await this.#pngRenderer.render(moduleText, bounds, width, height)`。`await this.#fileIO.downloadPng(canvas, canvasName)`。`true`。
    4. `catch`：`console.warn('CanvasFileOperations: 出力（PNG）に失敗しました', error)`、`#notice = { kind: 'pngExportFailed', fileName: null, skippedCount: 0 }`、`false`。
    5. `finally`：`#isProcessing = false`・`#notifyChange()`。
    *   reject しない（リスナーの例外を除く）。成功時は通知を出さない。図形一式・選択・履歴（`beginEdit`/`commitEdit`）・ビュー変換・操作モード・作成途中の図形・自動保存に触れない。
    *   注入の依存を足す：`extentReader`（`getAllGeometryBounds` のみ使用）、`pngRenderer`（`render` のみ使用）、`fileIO` の使用メソッドに `downloadPng` を足す。コンストラクタでは検査しない（既存の `fileIO` 等と同じ。既存のテストは2つを渡さずに生成しているため、必須にしない）。
*   **通知の文言**：`FileNotice.kind` に `'pngExportFailed'` を足す（`CanvasFileOperations.js` と `CanvasPalette.js` の二重定義の両方）。`CanvasPalette.js` の `FILE_NOTICE_MESSAGES` に `pngExportFailed: () => 'PNG（.png）の出力に失敗しました。'`。

### 要件5: 変えないこと（確認）
*   `SpriteSerializer`（`SPRITE_FORMAT_VERSION`・`serialize`・`#computeBounds`・`computeShapesGeometryBounds` の中身）、`CodeExporter`（`DRAW_SOURCE`・`toModuleText`）、`DocumentSerializer`、`HistoryManager`、`CanvasStorage`、`KeyboardShortcuts`、`FocusKeyYieldRules` は変えない。`exportSprite` の手順は変えない（JSDoc の古くなる一文だけ直す）。書き出したJSの `bounds` は変わらない（PNGの範囲は別の照会 `computeShapesGeometryBounds` を使うだけ）。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/core/` - 規則：`MenuItemRules`（更新）、`PngExportRules`（新規）。使うだけ：`SpriteFitRules`。
    *   `./js/io/` - 書き出し・保存先・ファイル：`DocumentFileIO`（更新）、`SpriteRasterizer`（新規）、`PngSizeStorage`（新規）。使うだけ：`SpriteSerializer`・`CodeExporter`。
    *   `./js/edit/` - 手順：`CanvasFileOperations`（更新）、`ShapeExtentReader`（更新）。
    *   `./js/palette/` - UI部品：`PngExportDialog`（新規）、`CanvasPalette`（更新：通知の文言）。
    *   `./js/wiring/` - 配線：`PngExportWiring`（新規）、`MenuBarWiring`（更新：照会の値1つ）。
    *   `./js/main.js`（更新：生成・注入・`commands`）、`./index.html`（更新：小窓のマークアップとCSS）。
    *   `./test/`：`core/PngExportRules.test.js`（新規）、`io/PngSizeStorage.test.js`（新規）、`edit/CanvasFileOperations.png.test.js`（新規）、`core/MenuItemRules.test.js`・`io/DocumentFileIO.test.js`・`edit/ShapeExtentReader.test.js`・`palette/CanvasPalette.test.js`（更新）。
*   **関連する論理クラス**: `PngExportRules`（規則）、`PngSizeStorage`（localStorage の読み書き）、`SpriteRasterizer`（JSのテキスト→PNG用の `<canvas>`）、`DocumentFileIO`（ファイル名・ダウンロード）、`ShapeExtentReader`（外枠の照会）、`CanvasFileOperations`（出力の手順と通知）、`PngExportDialog`（小窓のDOM）、`PngExportWiring`（小窓の配線）、`MenuItemRules`・`MenuBarWiring`（メニュー）、`CanvasPalette`（通知の文言）。

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**
    *   `core/`：横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・DOMの購読を含む小さな部品。`core/` は `io/` を import しない（`core/ -> core/` だけ）。
    *   `palette/`：自己完結するUI部品（DOM操作専任）。VectorModel・図形データ・選択状態に関与せず、受け取るのは注入された値とコールバックのみ。何も import しない。
    *   `wiring/`：DOMの取得・購読の登録・同期の配線。判定・計算の規則は持たず、`core/` の規則と部品・`palette/` のUI部品・`edit/` の照会・注入された関数へ渡すだけ。import してよいのは `core/`・`edit/`・`palette/`（`io/` は不可）。
    *   `edit/`：`io/`・`core/` の機能を組み合わせて図形一式を扱う手順。DOM を知らない。状態を持つ依存は注入で受け取る（実体は `main.js` が与える）。`edit/ -> io/` は出元が `CanvasFileOperations`・`ShapeExtentReader` ほかに限られ、`edit/ -> core/` の出元に `CanvasFileOperations`・`ShapeExtentReader` は入っていない。
    *   `io/`：作業データ形式の変換・スプライト（書き出し形式）の組み立て・開く／インポートで選ばれたファイルの中身の判別・保存先（IndexedDB）とファイルの読み書き（読み取り・ダウンロード）のみ。`io/ -> io/ core/`。
    *   `main.js`：生成・注入・イベントバインドと、決められた順に呼ぶ連携だけ。判定ロジックを持たない。
    *   `test/`：`node --test`。`globalThis`・`window` へ代入しない（例外の5ファイル以外）。注入される依存は素のオブジェクトの偽物で置き換える。`console.warn` の抑止は `t.mock.method(console, 'warn', () => {})`。DOM・Canvas に依存する描画・配線にはテストを置かない。
*   **責務の持ち主（2章）**
    *   画面の配置の値（寸法・幅・高さ） → `index.html` の `:root`・`body` のカスタムプロパティだけ。
    *   画面の配色 → `index.html` の配色の定義（色だけを持つ `:root`）だけ。
    *   スプライトデータ形式の識別子とその版 → `js/io/SpriteSerializer.js` だけ（変えない）。
    *   履歴の積み方 → `HistoryManager` の `beginEdit`・`commitEdit` だけ（PNG出力は呼ばない）。
    *   再描画・UI同期のきっかけ → `main.js` と各 `sync*`（例外：`wiring/` の表示の同期）。
*   **関連するファイルの先頭の責務定義（抜粋）**
    *   `core/MenuItemRules.js`：メニューの項目の定義と、項目ごとの押せる/押せない・✓の規則。状態なし・DOMなし。import は `ItemListRules` の `isListLocked` だけ。
    *   `core/SpriteFitRules.js`：スプライトの外枠を描画先の余白の内側へ収めて中央に置くための倍率と平行移動を求める（状態・DOMを持たない規則）。
    *   `edit/CanvasFileOperations.js`：作業データファイル・スプライトを開く・インポートする手順と、スプライトの出力（出力（JS））の組み立てと、キャンバスパレットの表示同期用の状態・変更通知の提供。DOMに触れない。
    *   `edit/ShapeExtentReader.js`：選択中で変えられる図形・見えている図形全部・…の外枠（書き出しの外枠 `bounds` と同じ求め方）と、選択中で変えられる図形の線を含まない外枠の照会のみ。DOMに触れず、図形・選択集合・履歴を変更しない。
    *   `io/SpriteSerializer.js`：スプライトデータ形式の定義と判別、図形一式からのスプライトデータの組み立て、外枠（線を含む・線を含まない）の照会。DOMに依存しない。
    *   `io/CodeExporter.js`：スプライトJSのテキストの形（組み立てと取り出し）。DOMに依存しない。
    *   `io/DocumentFileIO.js`：ファイルの読み取りと、スプライトのJSのダウンロード（Blob）、ファイル名とキャンバス名の変換。中身は解釈しない。
    *   `palette/CanvasPalette.js`：キャンバスパレット（…ファイル操作の通知の表示）のDOM操作を担う自己完結UI部品。通知の文言の対応表はこのファイルにのみ持つ。
    *   `wiring/MenuBarWiring.js`：メニューバーの配線と開閉の状態の保持。判定は `core/` の規則へ、DOMは `palette/MenuBar` へ、項目の処理は注入された関数へ委ねる。
    *   `wiring/ToolIconWiring.js`（前例）：スプライトJSを描いた `<canvas>` を入れる配線。収める計算は `SpriteFitRules`、絵はスプライトJSの `draw`。
    *   `core/KeyboardShortcuts.js`・`core/AltKeyGuard.js`・`core/InputTracker.js`：いずれも `document` の bubble の `keydown` を購読する（`KeyboardShortcuts.js:323`・`AltKeyGuard.js:39`・`InputTracker.js:590`。`document` の `keydown` の購読はこの3つだけ。変えない。小窓の capture の `stopPropagation` で届かなくする）。
    *   `core/FocusKeyYieldRules.js`：`KeyboardShortcuts`・`InputTracker`・`AltKeyGuard` が使うフォーカスの譲りの判定（`isTextInputElement`・`isSpaceOperatedInputElement`・`isSpaceYieldedElement`）だけを持つ（購読はしない。変えない）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章 層の地図の `io/` の行を、次の形に直す（`localStorage` の置き場所と、PNGの描き出しを `io/` に置いたため）：
    *   `│   ├── io/        # 作業データ形式の変換・スプライト（書き出し形式）の組み立て・書き出したスプライトJSのPNG用の<canvas>への描き出し・開く／インポートで選ばれたファイルの中身の判別・保存先（IndexedDB・localStorage）とファイルの読み書き（読み取り・ダウンロード）のみ`
*   3章「自動テスト」の「テストを置かないもの・確かめられない範囲」の列挙に `js/io/SpriteRasterizer.js` を足す（Blob URL の動的 import と `<canvas>` に依存するため。見た目はテストプレイで確かめる）。
*   import してよい向きの表（`import-rules`）・判断の要る向き・2章・3章「無い機能・やらないこと」は変えない（表に収まる形にした。PNG出力は「無い機能」の各項と食い違わない）。

## 3. タスクリスト
各タスクの共通の作業（REQ の指定）：
*   コード修正の完了後、作成・変更したクラス・関数・メソッド・typedef・定数に JSDoc の記載漏れがないこと（新しい `.js` は先頭行に3行以内の責務定義）を確認する。
*   タスクの完了後、本RESの「4. 詳細作業内容」の該当タスクの欄を記載し、タスクを `[x]` にする。
*   開発資料の記載に影響が出る場合は、資料本体は直さず、「開発資料の更新予定」欄に追記する。
*   タスクの後に `node --test`（`fail 0`）と `node tools/check-rules.js`（終了コード0）が通ること。

*   [x] タスク1: 幅・高さの規則 `core/PngExportRules.js` を作る
    *   **監査** : あり（新しい規則：入力値の検証と覚えた値の読み直し）
    *   **対象ファイル** :
        *   `./js/core/PngExportRules.js` :（新規）
        *   `./test/core/PngExportRules.test.js` :（新規）
    *   **作業内容** :
        *   2章「要件2」の「規則」のとおり、`PNG_SIZE_MIN`・`PNG_SIZE_MAX`・`DEFAULT_PNG_SIZE`・`isValidPngSize`・`parsePngSizeText`・`resolvePngSizeInput`・`resolveStoredPngSize`・`formatStoredPngSize` を export する。import なし・DOM なし・状態なし。引数を書き換えず、オブジェクトは毎回新しく返す（`DEFAULT_PNG_SIZE` は凍結）。
        *   先頭の責務定義（例：「責務：PNG出力の幅・高さの範囲・初期値と、入力の文字列の検証・保存の文字列の読み直しと形の規則（状態・DOMを持たない）。import なし。localStorage は呼ばない（呼ぶのは io/PngSizeStorage）」）。各定数・関数に JSDoc（範囲・初期値の唯一の定義箇所であること、`parsePngSizeText` の通す/通さない例、`resolveStoredPngSize` が例外を投げず初期値へ倒すこと、`formatStoredPngSize` と往復すること）。
        *   テスト：`isValidPngSize`（1・4096は真、0・4097・1.5・NaN・'512'は偽）、`parsePngSizeText`（'512'・' 256 '・'0512'→数、''・'0'・'4097'・'5000'・'1.5'・'-1'・'1e3'・'abc'・null→null）、`resolvePngSizeInput`（両方OK／片方NG）、`resolveStoredPngSize`（null・'{'・'[]'・範囲外・小数・キー欠け→512×512の新しいオブジェクト、正しい値→その値）、`formatStoredPngSize` と `resolveStoredPngSize` の往復。
*   [x] タスク2: 幅・高さの記憶 `io/PngSizeStorage.js` を作る
    *   **監査** : あり（新しい保存の仕組み：localStorage を初めて使う）
    *   **対象ファイル** :
        *   `./js/io/PngSizeStorage.js` :（新規）
        *   `./test/io/PngSizeStorage.test.js` :（新規）
    *   **作業内容** :
        *   2章「要件4」の「値の記憶」のとおり `class PngSizeStorage`（`constructor({ getStorage } = {})`・`load()`・`save(size)`）を作る。import は `../core/PngExportRules.js` だけ（`isValidPngSize`・`resolveStoredPngSize`・`formatStoredPngSize`）。
        *   先頭の責務定義に「PNG出力の幅・高さ（エディタ全体で1組）のブラウザ内の保存先（localStorage）への読み書き。localStorage のAPIを呼ぶ唯一のモジュール。キャンバスの記録（IndexedDB・CanvasStorage）・作業データには入れない」旨を書く。クラス・メソッド・キーの定数に JSDoc（例外を投げないこと、使えないとき・壊れた値は初期値、取得を毎回 try の中で行う理由）。
        *   テスト（`getStorage` に偽物を返す関数を渡す。`globalThis` へ代入しない）：保存→読み直しで同じ値、何も無ければ512×512、壊れた値・範囲外は512×512、`getItem` が例外→512×512、`getStorage` 自体が例外→512×512（`load`）、`setItem` が例外でも例外を投げず `console.warn`（`t.mock.method` で抑止し呼ばれたことを確かめる）、範囲外の値の `save` は `setItem` を呼ばない、保存のキーが1つで値が `formatStoredPngSize` の形。
*   [x] タスク3: 見えている図形全部の線を含まない外枠の照会を足す
    *   **監査** : あり（新しい照会のメソッドとテストを足すロジックの変更。PNGの範囲を決め、タスク6からファイルをまたいで使われる）
    *   **対象ファイル** :
        *   `./js/edit/ShapeExtentReader.js` :（更新）
        *   `./test/edit/ShapeExtentReader.test.js` :（更新）
    *   **作業内容** :
        *   `getAllGeometryBounds()` を `getAllBounds()` の後に足す（2章「要件3」の「範囲」）。JSDoc に「見えている図形全部の線を含まない外枠（線も塗りも無い図形は含む。隠れている図形は含まず、ロックされている図形は含む。選択に依らない）。出力（PNG）の範囲の元（呼び出し元は `CanvasFileOperations.exportPng`）。書き出しの `bounds`（線を含む）にはそろえない」と `@returns`（0個なら `null`）・`@throws`（`computeShapesGeometryBounds` と同じ）。
        *   先頭の責務定義とクラスの JSDoc の列挙に「見えている図形全部の線を含まない外枠」を足す。
        *   テスト：`SpriteSerializer.computeShapesGeometryBounds(model.getVisibleShapes())` と同じ値、隠した図形を含まずロックした図形を含む、線も塗りも無い図形を含む、見えている図形0個で `null`、モデルを変えず `onChange` を呼ばない（既存のテストの組み立て方に合わせる）。
*   [x] タスク4: PNGのファイル名とダウンロードを `DocumentFileIO` に足す
    *   **監査** : あり（ダウンロードの手順の変更・ファイル名の規則の共有）
    *   **対象ファイル** :
        *   `./js/io/DocumentFileIO.js` :（更新）
        *   `./test/io/DocumentFileIO.test.js` :（更新）
    *   **作業内容** :
        *   2章「要件4」の「ファイル名とダウンロード」のとおり、`PNG_IMAGE_EXTENSION`・`PNG_IMAGE_MIME_TYPE`・`toPngFileName`・`downloadPng` を足し、`#downloadBlob` の第1引数を `string|Blob` に広げる（`downloadSpriteModule` の動きは変えない）。
        *   先頭の責務定義・クラスの JSDoc（PNG の拡張子・MIMEタイプ・ファイル名の規則も本クラスが唯一の定義箇所）・`#toBaseName`・`#downloadBlob` の JSDoc を直す。`downloadPng` の JSDoc に「`toBlob` が `null` を渡したら reject。例外・reject は捕捉しない」。
        *   テスト：`toPngFileName`（`ship`→`ship.png`、使えない文字の置換・先頭の `_` の除去・空なら `無題.png` など、`toSpriteModuleFileName` と拡張子だけが違うこと）。`downloadPng` は DOM に依存するためテストしない。
*   [x] タスク5: JSのテキストからPNG用の `<canvas>` を描く `io/SpriteRasterizer.js` を作る
    *   **監査** : あり（新しい仕組み：Blob URL の動的 import と画面外の `<canvas>`）
    *   **対象ファイル** :
        *   `./js/io/SpriteRasterizer.js` :（新規）
    *   **作業内容** :
        *   2章「要件3」の「描く」の手順1〜5のとおり `class SpriteRasterizer` の `async render(moduleText, bounds, width, height)` を作る。import は `../core/SpriteFitRules.js`（`computeSpriteFitTransform`）と `../core/PngExportRules.js`（`isValidPngSize`）だけ。モジュールの最上位で DOM に触れない。
        *   先頭の責務定義（例：「責務：書き出したスプライトJSのテキストをBlob URLの動的importで読み込み、その既定のexportの draw(ctx) を、外枠を収める変換を当てた指定の大きさの画面外の<canvas>へ描くことだけを担う。描画命令を持たず、状態を持たない」）。クラス・メソッドの JSDoc に、描き方を出力（JS）と共有する理由（`DRAW_SOURCE` が変わってもPNG側を直さずに同じ見た目になる）、外枠は呼び出し側が渡す線を含まない外枠であること（スプライトJSの `bounds` は線を含むので使わない）、`devicePixelRatio` を掛けない・背景を塗らないこと、`check/SpriteCheckPage.js` の `#importModule` と同じ手順だが `check/` は import しないこと、例外を捕らえないこと。
        *   DOM に依存するため `node --test` のテストは置かない（開発資料の更新予定に記載済み）。
*   [x] タスク6: 出力（PNG）の手順 `CanvasFileOperations.exportPng` と失敗の通知を足す
    *   **監査** : あり（ファイルをまたぐ変更：手順・通知の二重定義・文言）
    *   **対象ファイル** :
        *   `./js/edit/CanvasFileOperations.js` :（更新）
        *   `./js/palette/CanvasPalette.js` :（更新）
        *   `./test/edit/CanvasFileOperations.png.test.js` :（新規）
        *   `./test/palette/CanvasPalette.test.js` :（更新）
    *   **作業内容** :
        *   `CanvasFileOperations`：2章「要件4」の「出力の手順」のとおり `async exportPng(width, height)` を `exportSprite` の後に足し、注入の `extentReader`・`pngRenderer` のフィールドとコンストラクタの引数（検査しない）、`fileIO` の使用メソッドに `downloadPng` を足す。import は足さない。
        *   `CanvasFileOperations` の JSDoc を直す：先頭の責務定義に出力（PNG）を足す。クラスの JSDoc の「出力はスプライトのJSの出力（出力（JS））だけで」を出力（JS）と出力（PNG）に直し、「■ 操作と受理条件」に出力（PNG）（出力（JS）と同じ）、「■ 出力（PNG）（`exportPng`）」の節（手順・処理中の扱い・触れないもの・失敗の通知・成功時と図形0個は通知なし）を足し、「■ 通知の持ち方と解除条件」の解除(1)に出力（PNG）は受理時を足し、「■ 失敗で止めない」に `exportPng` は reject しないを足し、「■ 依存の制約」の注入の列挙に `extentReader`・`pngRenderer` を足す。`exportPng` も `#isProcessing` を真にするため、`#isProcessing` のフィールドの JSDoc（「読み取りの開始から完了までの処理中か」）を、読み取りと出力（PNG）の処理中を指す言い回しに直し、クラスの JSDoc の「■ 読み取り中の扱い」（`#isProcessing` を真にし `getState().busy` を真にする節）の見出し・本文に出力（PNG）の開始から完了までを足す。`exportSprite` の JSDoc の「PNG・SVGなどほかの形式の出力は持たない」を「SVGなどほかの形式の出力は持たない（PNGは `exportPng`）」に直す。typedef `FileNotice` の `kind` に `'pngExportFailed'`。
        *   `CanvasPalette`：typedef `FileNotice` の `kind` に `'pngExportFailed'`、`FILE_NOTICE_MESSAGES` に `pngExportFailed: () => 'PNG（.png）の出力に失敗しました。'`。先頭の責務定義の「新規作成・出力（JS）・開く・インポートのボタンは持たず」に出力（PNG）を足す。
        *   テスト `CanvasFileOperations.png.test.js`（`CanvasFileOperations.export.test.js` の偽物の組み立てにならい、`extentReader`・`pngRenderer`・`fileIO.downloadPng` の偽物を足す）：受理時に `render` が `(CodeExporter.toModuleText(SpriteSerializer.serialize(items)), extentReader の外枠, width, height)` で1回呼ばれ、`downloadPng` が `render` の返した値とキャンバス名で1回呼ばれて `true`／処理中（`render` の `Promise` が解決する前）は `getState().busy` が真で、終わると偽／受理時に前の通知が消える／`loading`・`busy` では何も呼ばず `false`／外枠が `null` なら `render` を呼ばず通知なしで `false`／`render`・`downloadPng` の reject・例外で `console.warn` と通知 `pngExportFailed`（`fileName: null`・`skippedCount: 0`）・`false`・reject しない／`openCanvasName` が `null` なら名前は `''`。
        *   テスト `CanvasPalette.test.js`：`pngExportFailed` の文言が `#canvas-file-notice` に出る（既存の `spriteExportFailed` のテストにならう）。
*   [x] タスク7: 小窓の画面（`index.html`）とUI部品 `palette/PngExportDialog.js` を作る
    *   **監査** : あり（新しいUIの仕組み：モーダルとキーの遮断）
    *   **対象ファイル** :
        *   `./index.html` :（更新）
        *   `./js/palette/PngExportDialog.js` :（新規）
    *   **作業内容** :
        *   `index.html`：2章「要件2」の「画面」のとおり `<dialog id="png-export-dialog">` とその中身・直前のコメントを足し、CSS（`.png-export-dialog`・`::backdrop`・見出し・欄・範囲の表示・ボタンの段）を足す。配色の定義の `:root` に `--color-modal-backdrop: var(--color-loading-cover-background);`（コメント付き）、画面の配置の値の `:root` に `--png-export-dialog-width`・`--png-export-input-width`（コメント付き）を足す。色の値・寸法の値をルールに直接書かない。見た目はパネルと同じ暗い配色（地 `--color-frame-background`・文字 `--color-text`・枠 `--color-divider`・影 `--color-shadow`）。
        *   `PngExportDialog`：2章「要件2」の「UI部品」のとおり作る（コンストラクタ・`open`・`close`・`isOpen`・`readValues`・`setSubmitEnabled`、購読、capture の `keydown`）。import なし。数値の範囲・初期値を持たない（`open` の引数で受ける）。
        *   先頭の責務定義（例：「責務：出力（PNG）の小窓（#png-export-dialog）の開閉・幅と高さの欄・範囲の表示・［出力］の押せる/押せないの表示と、入力・出力・キャンセルのコールバックへの通知、開いている間のキーを後ろ（documentのbubbleの購読）へ渡さないことを担う自己完結UI部品。検証・保存・出力の処理は持たない」）。クラスの JSDoc に、キーの扱いの判定順（開いていない→何もしない／`Alt`→何もしない／ほか→`stopPropagation`、`Escape`→キャンセル、`Enter`→［キャンセル］にフォーカスが無ければ出力）と理由（capture の `document` は bubble の購読より先に走ること、`KeyboardShortcuts`・`InputTracker`・`AltKeyGuard` の名前）、`showModal()` で後ろが inert になること、`cancel` イベントの扱いを書く。
        *   この時点ではまだどこからも生成しない（タスク8・9で配線する）。
*   [x] タスク8: 小窓の配線 `wiring/PngExportWiring.js` を作る
    *   **監査** : あり（新しい配線：規則・記憶・出力の受け渡し）
    *   **対象ファイル** :
        *   `./js/wiring/PngExportWiring.js` :（新規）
    *   **作業内容** :
        *   2章「要件2」の「配線」のとおり `class PngExportWiring`（`constructor({ dialogElement, sizeStorage, exportPng })`・`open()`・`#syncSubmit()`・`onSubmit`/`onCancel` の処理）を作る。import は `../core/PngExportRules.js`（`PNG_SIZE_MIN`・`PNG_SIZE_MAX`・`resolvePngSizeInput`）と `../palette/PngExportDialog.js` だけ。`io/` を import しない。
        *   先頭の責務定義（例：「責務：出力（PNG）の小窓の配線（開くときに覚えた値を出す・入力のたびに検証の規則の結果を［出力］へ渡す・出力で値を覚えて注入された出力の関数を呼ぶ・キャンセルで閉じる）。判定・計算は core/PngExportRules、DOMは palette/PngExportDialog、記憶は注入された sizeStorage、出力の手順は注入された exportPng が持つ」）。オプションの typedef は `sizeStorage` を `{load: function(): {width: number, height: number}, save: function({width: number, height: number}): void}` の形で書く（`import('../io/…')` の型参照を使わない）。覚えるのは出力を始めたとき（成否によらない）であること、キャンセルでは何も保存しないことを JSDoc に書く。
        *   この時点ではまだどこからも生成しない（タスク9で `main.js` が生成する）。
*   [x] タスク9: `main.js` で出力（PNG）の部品を生成・注入する
    *   **監査** : あり（ファイルをまたぐ配線）
    *   **対象ファイル** :
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   import に `SpriteRasterizer`（`./io/SpriteRasterizer.js`）・`PngSizeStorage`（`./io/PngSizeStorage.js`）・`PngExportWiring`（`./wiring/PngExportWiring.js`）を足す。
        *   「7.6.」の `new CanvasFileOperations({...})` に `extentReader: shapeExtentReader`（「// 4.」で生成済みのもの）・`pngRenderer: new SpriteRasterizer()` を足す。その後（`canvasFileOperations` の生成後）に `const pngExportWiring = new PngExportWiring({ dialogElement: document.getElementById('png-export-dialog'), sizeStorage: new PngSizeStorage(), exportPng: (width, height) => canvasFileOperations.exportPng(width, height) });` を足す。
        *   「7.6.」のコメント（「ファイル操作（出力（JS）・開く（ファイル）・インポート）の組み立てはCanvasFileOperations（edit/）が持ち」など）に出力（PNG）を足し、小窓の配線は `wiring/PngExportWiring`・幅と高さの記憶は `io/PngSizeStorage`・PNGの描き出しは `io/SpriteRasterizer` が持つ旨の1〜2行のコメントを付ける。判定を書かない。
        *   この時点ではメニューの項目はまだ無い（`pngExportWiring.open` はタスク10で `commands` から呼ぶ）。
*   [x] タスク10: 「ファイル」メニューに「出力（PNG）」を足す
    *   **監査** : あり（押せる/押せないの判定の変更とファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/core/MenuItemRules.js` :（更新）
        *   `./test/core/MenuItemRules.test.js` :（更新）
        *   `./js/wiring/MenuBarWiring.js` :（更新）
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   `MenuItemRules`：2章「要件1」のとおり、`MENU_DEFINITIONS` に `exportPng` の項目、typedef `MenuItemFacts` に `visibleShapeCount`（`@property {number} visibleShapeCount 見えている図形の数（model.getVisibleShapes().length）`）、`resolveMenuItemStates` の `enabledById` に `exportPng` を足す。`MENU_DEFINITIONS` の JSDoc の「新規・出力（JS）・開く・インポートは、ボタンを持たずメニューの項目だけで行う」に出力（PNG）を足し、`resolveMenuItemStates` の JSDoc に「出力（PNG）は出力（JS）が押せる条件に加え、見えている図形が1つ以上のとき」を足す。
        *   `MenuBarWiring`：`#collectFacts` に `visibleShapeCount: model.getVisibleShapes().length` を足す（比べない）。typedef `MenuBarWiringOptions` の `model` の説明に `getVisibleShapes()` を足す。
        *   `main.js`：「8.1.」の `commands` に `exportPng: () => pngExportWiring.open()` を `exportSprite` の次に足す。
        *   テスト `MenuItemRules.test.js`：期待の並び（`file` に `['exportPng', '出力（PNG）']` を `exportSprite` の次）、`command` の名前の列（10個。`exportSprite` の次に `exportPng`）、`title` の項目（4つ）、`createFacts` に `visibleShapeCount: 0`、出力（PNG）の押せる/押せない（`fileState` の全8通りで `!isListLocked(fileState) && visibleShapeCount > 0`、`visibleShapeCount` が 0・未指定・数でないとき押せない、1以上で押せる）を直す・足す。既存のテスト名「全34項目で、idの重複が無い」（`test/core/MenuItemRules.test.js:96`）は項目が1つ増えるため「全35項目で、idの重複が無い」に直し、中身の `ALL_ITEMS.length` と `Set` の `size` の期待（今は2つとも34）を35に直す。そのほか既存のテスト名の「4つ」等の数が変わるものも中身に合わせて直す（出力（PNG）は図形の数に依るので、ファイルの4項目の一括の検査には入れず別の `it` で確かめてよい）。
*   [x] タスク11: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   本RESの「開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定」欄（各タスクで追記されたものを含む）を確認し、資料冒頭の記載基準に従って反映する（層の地図の `io/` の行、3章「テストを置かないもの」の列挙）。ファイルの責務・決まり・手順は書かず、Phaseの番号・経緯・RESへの参照は書かない。
        *   import してよい向きの表は変えないことを、`node tools/check-rules.js`（終了コード0）で確かめる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 幅・高さの規則 `core/PngExportRules.js` を作る
*   **作業内容** :
    *   `js/core/PngExportRules.js` を新規作成（import なし・DOM なし・状態なし）。`PNG_SIZE_MIN`・`PNG_SIZE_MAX`・`DEFAULT_PNG_SIZE`（凍結）・`isValidPngSize`・`parsePngSizeText`・`resolvePngSizeInput`・`resolveStoredPngSize`・`formatStoredPngSize` を export。先頭に責務定義、各定数・関数に JSDoc。
    *   `test/core/PngExportRules.test.js` を新規作成（計画のテスト項目すべて）。
    *   `node --test`（fail 0）・`node tools/check-rules.js`（終了コード0）合格。

### タスク2: 幅・高さの記憶 `io/PngSizeStorage.js` を作る
*   **作業内容** :
    *   `js/io/PngSizeStorage.js` を新規作成。`PNG_SIZE_STORAGE_KEY`（export）と `class PngSizeStorage`（`constructor({ getStorage } = {})`・`load()`・`save(size)`）。import は `../core/PngExportRules.js` のみ。取得は `load`・`save` の都度 try の中。例外を投げない（`save` 失敗は `console.warn`）。先頭に責務定義、各要素に JSDoc。
    *   `test/io/PngSizeStorage.test.js` を新規作成（計画のテスト項目すべて。`save` で `getStorage` 自体が例外のケースも追加）。先頭に責務コメント（検査コマンドの header 規則のため）。
    *   `node --test`（fail 0）・`node tools/check-rules.js`（終了コード0）合格。

### タスク3: 見えている図形全部の線を含まない外枠の照会を足す
*   **作業内容** :
    *   `js/edit/ShapeExtentReader.js` に `getAllGeometryBounds()` を `getAllBounds()` の後へ追加（`SpriteSerializer.computeShapesGeometryBounds(model.getVisibleShapes())`。JSDoc に `@returns`（0個は `null`）・`@throws`）。先頭の責務定義とクラスの JSDoc の列挙に「見えている図形全部の線を含まない外枠」を追記。
    *   `test/edit/ShapeExtentReader.test.js` に `describe('ShapeExtentReader.getAllGeometryBounds')` を追加（0個で null／正本と同じ値・選択に依らない・線を含む外枠と異なる／隠した図形を除きロックした図形を含む（`setItemStates`）・全部隠すと null／線も塗りも無い図形を含む／モデル・選択を変えず onChange を呼ばない）。
    *   `node --test`（4485件 fail 0）・`node tools/check-rules.js`（終了コード0）合格。

### タスク4: PNGのファイル名とダウンロードを `DocumentFileIO` に足す
*   **作業内容** :
    *   `js/io/DocumentFileIO.js` に `PNG_IMAGE_EXTENSION`・`PNG_IMAGE_MIME_TYPE`（非export）、`toPngFileName`（`#toBaseName` を共有）、`async downloadPng(canvas, canvasName)`（`toBlob` を Promise で包み、`null` は reject、得た Blob を `#downloadBlob` へ）を追加。`#downloadBlob` の第1引数を `content`（`string|Blob`）に広げた（手順は不変）。先頭の責務定義・クラスの JSDoc・`#toBaseName`・`#downloadBlob` の JSDoc を更新。
    *   `test/io/DocumentFileIO.test.js` に `describe('DocumentFileIO.toPngFileName')` を追加（`ship.png`、`toSpriteModuleFileName` と拡張子だけが違うこと、`_hero`→`hero.png`、空→`無題.png`）。`downloadPng` は DOM 依存のためテストなし。
    *   `node --test`（fail 0）・`node tools/check-rules.js`（終了コード0）合格。

### タスク5: JSのテキストからPNG用の `<canvas>` を描く `io/SpriteRasterizer.js` を作る
*   **作業内容** :
    *   `js/io/SpriteRasterizer.js` を新規作成。`class SpriteRasterizer` の `async render(moduleText, bounds, width, height)`（幅・高さ検査 → `computeSpriteFitTransform(bounds, w, h, 0)` → Blob URL の動的 import（private `#importModule`、`finally` で revoke）→ `draw` 関数の検査 → 画面外 `<canvas>`（入力値そのまま・背景なし）→ `setTransform` → `draw(ctx)` 1回 → canvas を返す）。import は `SpriteFitRules`・`PngExportRules` のみ。モジュール最上位で DOM に触れない。先頭に責務定義、クラス・メソッドに JSDoc。テストは置かない（DOM依存）。
    *   `node --test`・`node tools/check-rules.js` を実行し、合格（4487件 fail 0・違反0件）。

### タスク6: 出力（PNG）の手順 `CanvasFileOperations.exportPng` と失敗の通知を足す
*   **作業内容** :
    *   `js/edit/CanvasFileOperations.js`：`async exportPng(width, height)` を `exportSprite` の後に追加（受理→`#isProcessing`・通知消去→`getAllGeometryBounds`（`null` は通知なしで `false`）→`CodeExporter.toModuleText(SpriteSerializer.serialize(getItems()))`→`await pngRenderer.render`→`await fileIO.downloadPng`。catch で `console.warn`＋通知 `pngExportFailed`、finally で処理中を戻す）。注入 `extentReader`・`pngRenderer` のフィールドと引数（検査なし）、`fileIO` の JSDoc に `downloadPng`、`FileNotice.kind` に `'pngExportFailed'`。先頭の責務・クラスの JSDoc（出力（PNG）の節・受理条件・解除条件・処理中・失敗で止めない・依存）・`#isProcessing` の JSDoc・`exportSprite` の JSDoc の一文を直した。import は足していない。
    *   `js/palette/CanvasPalette.js`：`FileNotice.kind` に `'pngExportFailed'`、`FILE_NOTICE_MESSAGES.pngExportFailed`、先頭の責務に出力（PNG）。
    *   `test/edit/CanvasFileOperations.png.test.js` を新規作成、`test/palette/CanvasPalette.test.js` に `pngExportFailed` の文言のテストを追加。
    *   `node --test`（4498件前後 fail 0）・`node tools/check-rules.js`（違反0件）合格。

### タスク7: 小窓の画面（`index.html`）とUI部品 `palette/PngExportDialog.js` を作る
*   **作業内容** :
    *   `index.html`：`<div id="window-dev-panel">` の後・`<script>` の前に、コメント付きで `<dialog id="png-export-dialog">`（見出し・幅/高さの欄・範囲の `<p>`・［出力］［キャンセル］。`<form>` なし、value/min/max/範囲の文言なし）を追加。CSS（`.png-export-dialog`・`::backdrop`・見出し・欄・単位・範囲・ボタンの段）を追加。配色の `:root` に `--color-modal-backdrop: var(--color-loading-cover-background)`、配置の `:root` に `--png-export-dialog-width: 260px`・`--png-export-input-width: 80px` を追加（ルールに色・寸法の値は直書きしない。`font-size`・`padding`・`margin`・`gap` は既存の他ルールと同様に直書き）。
    *   `js/palette/PngExportDialog.js` を新規作成（import なし）。コンストラクタ・`open`・`close`・`isOpen`・`readValues`・`setSubmitEnabled`、`input`/`click`/`cancel` の購読、capture の `document` `keydown`（開いていなければ何もしない→`Alt` は素通り→ほかは `stopPropagation`→`isComposing` でなければ `Escape`＝キャンセル・`Enter`＝［キャンセル］にフォーカスが無ければ出力）。先頭の責務定義・クラスの JSDoc にキーの判定順と理由・モーダル・`cancel` を記載。どこからも生成していない。
    *   `node --test`（4498件 fail 0）・`node tools/check-rules.js`（違反0件）合格。

### タスク8: 小窓の配線 `wiring/PngExportWiring.js` を作る
*   **作業内容** :
    *   `js/wiring/PngExportWiring.js` を新規作成。`class PngExportWiring`（`constructor({ dialogElement, sizeStorage, exportPng })`・`open()`・private `#syncSubmit()`・`#handleSubmit()`）。import は `../core/PngExportRules.js`（`PNG_SIZE_MIN`・`PNG_SIZE_MAX`・`resolvePngSizeInput`）と `../palette/PngExportDialog.js` のみ。`sizeStorage` の型は `{load, save}` の形で書き `io/` の型参照は使わない。`onCancel` は `dialog.close()` だけ。覚えるのは出力を始めたとき（成否によらない）・キャンセルでは保存しないことを JSDoc に記載。どこからも生成していない。
    *   `node --test`（4498件 fail 0）・`node tools/check-rules.js`（違反0件）合格。

### タスク9: `main.js` で出力（PNG）の部品を生成・注入する
*   **作業内容** :
    *   `js/main.js`：import に `SpriteRasterizer`・`PngSizeStorage`・`PngExportWiring` を追加。「7.6.」の `new CanvasFileOperations({...})` に `extentReader: shapeExtentReader`・`pngRenderer: new SpriteRasterizer()`（両方注入済み）を追加し、その直後に `pngExportWiring`（`PngExportWiring`：`dialogElement`・`sizeStorage: new PngSizeStorage()`・`exportPng`）を生成。「7.6.」の2か所のコメントに出力（PNG）を足し、配線・記憶・描き出しの持ち主を示す2行のコメントを付けた。判定は書いていない。`pngExportWiring` はタスク10で `commands` から使う（現時点では未使用）。
    *   `node --test`（4498件 fail 0）・`node tools/check-rules.js`（違反0件）合格。

### タスク10: 「ファイル」メニューに「出力（PNG）」を足す
*   **作業内容** :
    *   `js/core/MenuItemRules.js`：`MENU_DEFINITIONS` の「ファイル」に `exportPng`（`出力（PNG）`・`command: 'exportPng'`・`title`）を `exportSprite` の次に追加。`MenuItemFacts` に `visibleShapeCount`、`resolveMenuItemStates` に `exportPng: listEnabled && typeof facts.visibleShapeCount === 'number' && facts.visibleShapeCount > 0` を追加。2か所の JSDoc に出力（PNG）を追記。
    *   `js/wiring/MenuBarWiring.js`：`#collectFacts` に `visibleShapeCount: model.getVisibleShapes().length`、typedef の `model` の説明に `getVisibleShapes()` を追記。
    *   `js/main.js`：`commands` に `exportPng: () => pngExportWiring.open()` を追加。
    *   `test/core/MenuItemRules.test.js`：期待の並び・`createFacts`・「全35項目」・command 10個・title 4つを直し、出力（PNG）の押せる/押せないのテスト2件（全8通り×図形数、0・未指定・数でない値・1以上）を追加。
    *   `node --test`（4500件 fail 0）・`node tools/check-rules.js`（違反0件）合格。

### タスク11: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`：1章 層の地図の `io/` の行に「書き出したスプライトJSのPNG用の<canvas>への描き出し」「IndexedDB・localStorage」を反映。3章「テストを置かないもの」の列挙に `js/io/SpriteRasterizer.js` を追記。import の表・2章は変更なし。
    *   `node tools/check-rules.js` 終了コード0を確認。

### 通しの監査の指摘の修正
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`：3章「テストを置かないもの」の `js/io/SpriteRasterizer.js` に付けた括弧書き（Blob URL の動的 import と `<canvas>` に依存する）を削除（ソースに書いてある内容の重複のため）。
    *   `js/main.js`：「7.6.」の `canvasPalette` 生成直前のコメントに出力（PNG）もメニューから呼ぶことを追記（コメントのみ）。
    *   `node --test`・`node tools/check-rules.js` 合格。

## 5. 懸念事項・要確認ポイント
1. **覚えるタイミング**：幅・高さは［出力］/`Enter` で出力を始めたとき（小窓を閉じた直後）に覚え、PNGの描画・ダウンロードが失敗しても覚えた値は残す（REQ「出力したときに、その幅・高さを覚える」の読み。失敗しても入れた値をもう一度使えるため）。成功したときだけにしたい場合は `PngExportWiring.onSubmit` で `exportPng` の結果（`true`）を待ってから `save` する形に変える。
2. **`localStorage` が使えないブラウザ**：`PngSizeStorage` は状態を持たないため、`localStorage` が例外を投げる環境では、開くたびに512×512に戻る（同じページの中でも前回の値を覚えない）。REQ の「初期値で動く」の範囲と判断した。
3. **`::backdrop` の色**：`::backdrop` がカスタムプロパティを受け継がない古いブラウザ（Chrome 121 以前など）では `var(--color-modal-backdrop)` が効かず覆いが透明になる（後ろを操作できないことは変わらない）。テストプレイのブラウザで覆いの暗さを目視確認してほしい。
4. **`Enter` と［キャンセル］**：［キャンセル］にフォーカスがあるときの `Enter` はボタンの標準の押下（キャンセル）にした。欄・［出力］にフォーカスがあるとき（と、小窓の地をクリックしてフォーカスが小窓の外にあるとき）は出力。
5. **キーの遮断の範囲**：小窓を出している間は `Alt` 以外の `keydown` を capture の `document` で止めるため、`Tab` のフォーカスの移動・欄の文字の入力は効くが、`Tab`（パネルを隠す）・`Space`（パン）・`Ctrl`+`+`/`-`（エディタの拡大縮小）も効かない（`Ctrl`+`+` は `preventDefault` しないのでブラウザのズームになる）。`keyup` は止めない（`InputTracker` の `Space` の `keyup` は押下状態を解除するだけで害がない）。
6. **Blob URL の動的 import**：エディタ本体で Blob URL の動的 import を使うのは初めて（前例は確認用ページ）。確認用ページで動く配信のしかたなら同じく動く想定。テストプレイ5〜8で確かめてほしい。
7. **見た目の確認**（テストプレイ）：外枠の4辺がPNGの4辺に合うこと、1pxの線の四角のダミーで線の半分が切れること、複合パス・曲線・回した円や弧がエディタどおりに出ること、背景・グリッド・アウトラインが出ないことは、`node --test` では確かめられない。
8. **REQ の【関係する範囲】の外で読んだもの**（読んだ範囲と理由）：
    *   `js/core/InputTracker.js` の `keydown`・`keyup` の購読の行と `handleKeyDown`・`handleKeyUp` の冒頭（`grep`。小窓のキーの遮断が `Space` のパンに効くかを確かめるため）。
    *   `js/core/AltKeyGuard.js` の全体（`document` の bubble の `keydown`・`keyup` の購読で、小窓で `Alt` を通す理由の確認）。
    *   `js/core/DragTracker.js`・`js/core/WindowManager.js` の `addEventListener` の行（`grep`。`window` の capture で `keydown` を購読するものが無いことの確認）。
    *   `test/edit/CanvasFileOperations.export.test.js` の偽物の組み立て（1〜140行。新しいテストの組み立て方と、既存のテストがコンストラクタに何を渡しているかの確認）、`test/palette/CanvasPalette.test.js`・`test/io/DocumentFileIO.test.js`・`test/edit/ShapeExtentReader.test.js` のテスト名（`grep`。直す・足す所の確認）。
    *   `tools/check-rules.js` の先頭（1〜90行）と `extractImports` の冒頭（新しい import の向きが表で照らされることと、動的 `import(url)` が対象にならないことの確認）。
9. **外枠の JSDoc**：`SpriteSerializer`（`computeShapesGeometryBounds`・`#computeBounds`）・`CodeExporter` の JSDoc は、今の言い回しで「線なしの要素も和に含める」ことが読めるため直さない（中身も変えない）。
10. **観点外メモ（通しの監査・そのまま残した）**：`PROJECT_ARCHITECTURE.md` の「`check/` は…実行時に動的 import する（表の外）」は `check/` だけに触れ、`io/SpriteRasterizer.js` の Blob URL の動的 import には触れていない。読み込むのは書き出したJSのテキスト（ソースのファイルではない）で、import の向きの表に関わらないため、資料は直さなかった。`SpriteRasterizer.#importModule` が `check/SpriteCheckPage.js` の `#importModule` と同じ手順を2か所目として持つのは、REQ・RES が前例として認めた形で、`check/` は独立した列のためそのまま残した。
11. **テストプレイ**：発注者が確認し OK。懸念事項1（覚えるのは［出力］を押した時点で、成否によらない）・5（小窓を出している間は `Alt` 以外のキーが効かない）は、今の形のままとした。
