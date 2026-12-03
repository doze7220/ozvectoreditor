# `52_ThumbnailRenderer.md`（`./_doc/arch/52_ThumbnailRenderer.md` 1〜7行の項目の行き先）

元の資料: `./_doc/arch/52_ThumbnailRenderer.md`
表が覆う行の範囲: 1〜7行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 52-001 | 1「1つの`<canvas>`へ図形1つをサムネイルとして描く」 | ThumbnailRenderer.jsの責務（1つのcanvasへ図形1つをサムネイルとして描く。引数だけから描き、状態を持たない） | 消す:ソース | `js/core/ThumbnailRenderer.js` 先頭の責務定義（流れの参照は3章28.） |  |  |
| 52-002 | 1「`CanvasManager`・`RulerRenderer`と同じ」 | CanvasManager・RulerRendererと同じ種類の（引数だけから毎回描く、状態を持たない）レンダラーである | 移す:先頭 | `js/core/ThumbnailRenderer.js` |  |  |
| 52-003 | 1「（Phase 11-02で新設。」 | 新設のPhaseの記録 | 消す:経緯 |  |  |  |
| 52-004 | 2「**公開**：`drawThumbnail(canvas, shape, bounds, pixelRatio)`のみ」 | 公開するのはdrawThumbnail(canvas, shape, bounds, pixelRatio)のみ | 消す:ソース | `js/core/ThumbnailRenderer.js` `drawThumbnail` JSDoc・export（コード） |  |  |
| 52-005 | 2「呼び出し元は`wiring/ItemListWiring`の」 | 呼び出し元はItemListWiringの#drawVisibleThumbnails | 消す:ソース | `js/wiring/ItemListWiring.js` `#drawVisibleThumbnails`（コード） |  |  |
| 52-006 | 3「①内部バッファを`THUMBNAIL_SIZE_PX × pixelRatio`」 | ①内部バッファをTHUMBNAIL_SIZE_PX×pixelRatio（丸めて1以上）の正方形にし直す（代入で内容も消える） | 消す:ソース | `js/core/ThumbnailRenderer.js` `drawThumbnail` JSDoc |  |  |
| 52-007 | 3「`<canvas>`は透明に消えて、図形だけを描く。」 | canvasは透明に消えて図形だけを描く | 消す:ソース | `js/core/ThumbnailRenderer.js` `drawThumbnail` JSDoc（「代入で内容も消える」）・コード |  |  |
| 52-008 | 3「枠の背景はCSSの`#b0b0b0`で」 | 枠の背景はCSSの#b0b0b0 | 消す:ソース | `index.html` `.item-row-thumbnail`（CSS・コード） |  |  |
| 52-009 | 3「キャンバスの背景・アウトライン表示の影響を受けない」 | サムネイルはキャンバスの背景・アウトライン表示の影響を受けない | 移す:JSDoc | `js/core/ThumbnailRenderer.js` `drawThumbnail` |  |  |
| 52-010 | 3「②`computeThumbnailFit(bounds)`が`null`」 | ②computeThumbnailFit(bounds)がnull（外枠が求まらない）なら描かず空のまま | 消す:ソース | `js/core/ThumbnailRenderer.js` `drawThumbnail` JSDoc |  |  |
| 52-011 | 3「③`shape.createTransformed(恒等変換)`で」 | ③shape.createTransformed(恒等変換)で別のインスタンスの写しを作り、そのstrokeWidthへresolveThumbnailStrokeWidthの値を入れる | 消す:ソース | `js/core/ThumbnailRenderer.js` `drawThumbnail` JSDoc |  |  |
| 52-012 | 3「④`ctx.setTransform`で収める変換」 | ④ctx.setTransformで収める変換（内部バッファの倍率を含む）を設定し、copy.draw(ctx)を呼ぶ | 消す:ソース | `js/core/ThumbnailRenderer.js` `drawThumbnail`（コード） |  |  |
| 52-013 | 3「（`draw`は`lineWidth`に自身の`strokeWidth`を使うため」 | drawはlineWidthに自身のstrokeWidthを使うため、写しのstrokeWidthを書き換える | 移す:JSDoc | `js/core/ThumbnailRenderer.js` `drawThumbnail` |  |  |
| 52-014 | 3「線も塗りもない図形は`draw`が何も描かず」 | 線も塗りもない図形はdrawが何も描かず空の枠になる | 移す:JSDoc | `js/core/ThumbnailRenderer.js` `drawThumbnail` |  |  |
| 52-015 | 4「**契約**：元の図形のインスタンスを書き換えない」 | 元の図形のインスタンスを書き換えない（書くのは写しのstrokeWidthだけ） | 消す:ソース | `js/core/ThumbnailRenderer.js` `drawThumbnail` JSDoc |  |  |
| 52-016 | 4「図形種別の分岐・図形固有のプロパティ名を持たない」 | 図形種別の分岐・図形固有のプロパティ名を持たず、読み書きする共通プロパティはstrokeWidth、呼ぶ共通メソッドはcreateTransformed・drawだけ | 消す:ソース | `js/core/ThumbnailRenderer.js` `drawThumbnail` JSDoc @param shape・`drawThumbnail`（コード） |  |  |
| 52-017 | 4「`getContext('2d')`が`null`なら何もしない」 | getContext('2d')がnullなら何もしない | 消す:ソース | `js/core/ThumbnailRenderer.js` `drawThumbnail`（コード） |  |  |
| 52-018 | 5「importは`core/ThumbnailRules`のみ。」 | importはThumbnailRulesのみで、shapes/をimportせず、アプリケーション状態・io/・edit/・palette/・wiring/を知らない | 消す:ソース | `js/core/ThumbnailRenderer.js` import（コード） |  |  |
| 52-019 | 5「外枠は呼び出し側（`wiring/`）が」 | 外枠は呼び出し側（wiring/）がShapeExtentReader.getShapeBoundsで求めて渡す | 消す:ソース | `js/core/ThumbnailRenderer.js` `drawThumbnail` JSDoc @param bounds・`js/wiring/ItemListWiring.js` `#drawVisibleThumbnails`（コード） |  |  |
| 52-020 | 5「（`core/`は`io/`をimportできないため）」 | core/はio/をimportできない | 消す:重なる | A1-1199 | PROJECT_ARCHITECTURE.md:385 |  |
| 52-021 | 6「**使う側**：`wiring/ItemListWiring`だけ」 | 使う側はItemListWiringだけ | 消す:ソース | `js/wiring/ItemListWiring.js` import（コード） |  |  |
| 52-022 | 7「**テスト**：`test/core/ThumbnailRenderer.test.js」 | ThumbnailRenderer.test.jsが偽のcanvasと実物の図形5種で描画を確かめている | 消す:ソース | `test/core/ThumbnailRenderer.test.js` 先頭の責務定義・コード |  |  |
| 52-023 | 7「（10件。偽の`<canvas>`」 | テストの件数の記録 | 消す:経緯 |  |  |  |
| 52-024 | 7「画面での見え方は発注者のテストプレイ」 | 画面での見え方は発注者のテストプレイで確かめるという確認の状況 | 消す:経緯 |  |  |  |
| 52-025 | 5「`shapes/`を新たにimportしない」 | shapes/を新たにimportしない、の「新たに」（過去との比較を示す語） | 消す:経緯 |  |  |  |
