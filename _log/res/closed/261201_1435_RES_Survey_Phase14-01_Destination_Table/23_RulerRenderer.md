# 行き先の表：`23_RulerRenderer.md`
* 元の資料：`./_doc/arch/23_RulerRenderer.md`
* 表が覆う行の範囲：1〜8行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`23-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 23-001 | 1「**RulerRenderer.js**」 | RulerRenderer.js は定規（横・縦の2本）の canvas への純粋な描画（目盛り・数字・カーソル位置の印）のみを担い、引数だけから毎回描く状態を持たないレンダラー | 消す:ソース | `js/core/RulerRenderer.js` 先頭の責務定義・`RulerRenderer` のJSDoc | PROJECT_ARCHITECTURE.md:56 |  |
| 23-002 | 1「（Phase 07-03で新設）」 | RulerRenderer.js を新設したPhase番号 | 消す:経緯 |  |  |  |
| 23-003 | 2「**公開メソッド**」 | 公開メソッドは constructor(horizontalCanvas, verticalCanvas)・resize()・render({ view, cursor = null }) | 消す:ソース | `js/core/RulerRenderer.js` `RulerRenderer`（constructor・`resize`・`render` のJSDoc） |  |  |
| 23-004 | 2「呼び出し元は`main.js`」 | 呼び出し元は main.js の renderRulers() と、resize() を呼ぶ resizeAndRenderViews()（window の resize と、左右のパネルの出し入れで定規の幅が変わるときの displayState.onChange から呼ばれる） | 消す:ソース | `js/main.js` `renderRulers`・`resizeAndRenderViews` のJSDoc |  |  |
| 23-005 | 2「Phase 11-02。Phase 13-01で」 | 左右のパネルの出し入れの追加がPhase 11-02、左のツールバーの追加がPhase 13-01で、コードは変えていないという経緯 | 消す:経緯 |  |  |  |
| 23-006 | 3「**契約**」 | 保持するのは2つの canvas 要素・2Dコンテキスト・dpr のみ。どちらかの要素が無いと console.warn して以後 resize・render は何もしない | 消す:ソース | `js/core/RulerRenderer.js` `RulerRenderer`（クラスのJSDoc・constructor・`resize` のJSDoc） |  |  |
| 23-007 | 3「`resize()`は`CanvasManager.resize()`」 | resize() は内部バッファを要素の大きさ×dpr へ合わせ、render は呼ばない | 消す:ソース | `js/core/RulerRenderer.js` `RulerRenderer.resize` のJSDoc |  |  |
| 23-008 | 3「（要素が表示されて大きさを持ってから呼ぶ」 | resize() は要素が表示されて大きさを持ってから呼ぶ（大きさが0だと内部バッファは1pxになる） | 移す:JSDoc | `js/core/RulerRenderer.js` `RulerRenderer.resize`（呼ぶ時点の条件は JSDoc に無い。1px の下限はコード） |  |  |
| 23-009 | 3「は必須で、`DEFAULT_VIEW`は持たない」 | render の view は必須で、DEFAULT_VIEW は持たない（CanvasManager と同じ値の定数を2ファイルに持たないため） | 移す:JSDoc | `js/core/RulerRenderer.js` `RulerRenderer.render`（view が必須であることは JSDoc にあるが、DEFAULT_VIEW を持たない理由は無い。`js/core/CanvasManager.js` の `DEFAULT_VIEW` と重複させない） |  |  |
| 23-010 | 3「`cursor`はキャンバス要素左上基準」 | cursor はキャンバス要素左上基準のスクリーン座標 {x, y} または null | 消す:ソース | `js/core/RulerRenderer.js` `RulerRenderer.render` のJSDoc（`params.cursor`） |  |  |
| 23-011 | 3「2本とも毎回全体を消してから描く」 | 2本とも毎回全体を消してから描く | 消す:ソース | `js/core/RulerRenderer.js` `RulerRenderer.render` のJSDoc |  |  |
| 23-012 | 3「`view`が渡されない・倍率が正の有限値」 | view が渡されない・倍率が正の有限値でなければ、例外を投げず目盛り・数字を描かない（2本を消すだけ。カーソル位置の印は cursor があれば描く） | 消す:ソース | `js/core/RulerRenderer.js` `RulerRenderer.render` のJSDoc |  |  |
| 23-013 | 4「**読むもの**」 | GridSpacingRules.computeGridSpacing・RulerTickRules のみを import し、ViewTransform・DisplayState・VectorModel は import しない | 消す:ソース | `js/core/RulerRenderer.js` の import（コード）・先頭の責務定義（ビュー変換値・カーソル位置は引数） |  |  |
| 23-014 | 5「**位置の写し方**」 | 横の定規の左端・縦の定規の上端は CSS でキャンバスの領域の左端・上端にそろえてあるため、定規の位置はキャンバスのスクリーン座標の同じ軸の値 | 消す:ソース | `index.html` の `.ruler`・`#ruler-horizontal` の CSS コメント（左端をキャンバスの領域の左端にそろえる。位置がずれるため枠線・余白を付けない）・`js/core/RulerRenderer.js` `RulerRenderer.render` のJSDoc（`params.cursor`） |  |  |
| 23-015 | 5「ビュー変換値を`DOMMatrix`として組み」 | ビュー変換値を DOMMatrix として組み、逆行列で定規の両端のワールドの範囲を求め、行列で各目盛りを写す（変換式を手で書かない） | 消す:ソース | `js/core/RulerRenderer.js` `RulerRenderer.#drawTicks` のJSDoc（行列とその逆行列で写す）・コード |  |  |
| 23-016 | 5「ビューに回転を足す場合は見直す」 | ビューに回転を足す場合は、この写し方（DOMMatrix による範囲の求め方）を見直す | 移す:JSDoc | `js/core/RulerRenderer.js` `RulerRenderer.#drawTicks`（回転を想定していない旨は JSDoc に無い） |  |  |
| 23-017 | 5「横の定規の幅は`--canvas-area-width`に追従するため」 | 横の定規の幅は --canvas-area-width に追従するため左右のパネルの出し入れで変わり、縦の定規の左端は --vertical-ruler-left で動く。resize() で内部バッファを合わせる | 消す:ソース | `js/main.js` `resizeAndRenderViews` のJSDoc（パネルの出し入れでキャンバスの領域の端が変わるため内部バッファを同期する）・`index.html` の CSS（`--canvas-area-width`・`--vertical-ruler-left`） |  |  |
| 23-018 | 5「。Phase 11-02）」 | 追従の追加がPhase 11-02であるという経緯 | 消す:経緯 |  |  |  |
| 23-019 | 6「**描き方**」 | CSSピクセルで描き、細線は短い目盛り、太線は定規の太さいっぱいの目盛りと数字。縦の定規の数字は -90° 回転して太線の下側に描く。カーソル位置の印は1pxの線（cursor が null なら描かない） | 消す:ソース | `js/core/RulerRenderer.js` `RulerRenderer.#drawTicks`・`RulerRenderer.render`（コード・コメント「数字は太線の下側に-90°回転して描く」）・`MINOR_TICK_LENGTH` |  |  |
| 23-020 | 6「位置を画素に丸めない＝グリッドの線と同じ位置に出る」 | 位置を画素に丸めずに描くので、グリッドの線と同じ位置に出る | 移す:JSDoc | `js/core/RulerRenderer.js` `RulerRenderer.#drawTicks`（CSSピクセル単位で描くことは JSDoc にあるが、丸めない理由・グリッドの線と同じ位置に出ることは無い） |  |  |
| 23-021 | 6「目盛り・数字・印の色とフォントは」 | 目盛り・数字・印の色とフォントはファイル内の定数で、背景の白/黒によらず一定 | 消す:ソース | `js/core/RulerRenderer.js` `TICK_COLOR`・`LABEL_COLOR`・`LABEL_FONT`・`CURSOR_MARK_COLOR` のJSDoc |  |  |
| 23-022 | 6「**地の色は描かず**」 | 地の色は描かず（canvas は透明に消す）、CSS の .ruler の背景（--frame-background-color。ツールバー・ステータスバー・角と共有）が見える | 消す:ソース | `js/core/RulerRenderer.js` `RulerRenderer` のJSDoc（地の色は描かない）・`index.html` の `.ruler` の CSS（`background-color: var(--frame-background-color)`） |  |  |
| 23-023 | 7「**知らないこと**」 | 図形・選択・表示の状態・ビュー変換の状態を知らない（値は引数で受け取る） | 消す:ソース | `js/core/RulerRenderer.js` 先頭の責務定義・import（コード） |  |  |
| 23-024 | 8「対象外（テストプレイで確かめる」 | RulerRenderer 本体はテスト対象外で、テストプレイで確かめるという確認の状況 | 消す:経緯 |  |  |  |
| 23-025 | 8「規則は`RulerTickRules`・`GridSpacingRules`」 | 規則は RulerTickRules・GridSpacingRules のテストが確かめる | 消す:ソース | `test/core/RulerTickRules.test.js` 先頭の責務定義・`test/core/GridSpacingRules.test.js` 先頭の責務定義 |  |  |
