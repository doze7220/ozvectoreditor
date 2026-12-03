# 表: 39_ToolIconWiring.md

* 元の資料: `./_doc/arch/39_ToolIconWiring.md`
* 表が覆う行: 1〜9行（全行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 39-001 | 1「**wiring/ToolIconWiring.js**」 | 左のツールバーの選択・頂点の選択のボタンへ、スプライトJS（asset/sprite/）の絵を描いたcanvasを入れる配線のみを担い、判定・計算の規則は持たない（収める計算はSpriteFitRules、絵はスプライトJSのdraw）。関数drawToolIcons()。 | 消す:ソース | `js/wiring/ToolIconWiring.js`（先頭の責務定義・`drawToolIcons`） | PROJECT_ARCHITECTURE.md:168 |  |
| 39-002 | 1「（Phase 13-01から。ボタンの置き場所」 | ボタンの置き場所が変わっただけでコードは変えていない記録。 | 消す:経緯 |  |  |  |
| 39-003 | 1「Phase 08-02aで新設」 | 新設したPhaseの記録。 | 消す:経緯 |  |  |  |
| 39-004 | 2「**公開**：`drawToolIcons()`」 | 公開はdrawToolIcons()（引数なし）のみで、起動時に1回だけ呼ぶ。 | 消す:ソース | `js/wiring/ToolIconWiring.js` `drawToolIcons`（JSDoc・コード） |  |  |
| 39-005 | 2「`main.js`が`// 7.`で`ToolPalette`の生成の直後に」 | main.jsが`// 7.`でToolPaletteの生成の直後に呼ぶ。 | 消す:ソース | `js/main.js`（`// 7.`の`drawToolIcons()`の呼び出し・コード） | 02_main.md:18 |  |
| 39-006 | 3「**処理（ボタン1つあたり）**」 | ボタン1つあたりの処理：id（tool-OperationMode）で取得（無ければconsole.warnしてそのボタンだけ配線しない）→ 中身を空にしてcanvasを入れる → devicePixelRatioに合わせた内部バッファとCSSの大きさ → computeSpriteFitTransformがnullなら描かない → setTransformのうえでsprite.draw。 | 消す:ソース | `js/wiring/ToolIconWiring.js` `drawIconInto`（JSDoc・コード） |  |  |
| 39-007 | 3「定数`ICON_CANVAS_SIZE`（20）」 | ICON_CANVAS_SIZE（20）・ICON_CANVAS_PADDING（1）は本ファイルが唯一の定義箇所（ボタンは32×32のまま）。 | 消す:ソース | `js/wiring/ToolIconWiring.js` `ICON_CANVAS_SIZE`・`ICON_CANVAS_PADDING`（JSDoc・コード） |  |  |
| 39-008 | 4「**import**：`asset/sprite/select-arrow.js`」 | importはselect-arrow.js・vertex-arrow.js（既定のexport）・SpriteFitRulesのcomputeSpriteFitTransform・InputModesのOperationMode（ボタンのidを組み立て、識別子を二重に書かないため）。 | 消す:ソース | `js/wiring/ToolIconWiring.js` 先頭のimport文（コード） |  |  |
| 39-009 | 4「**`wiring/ → asset/sprite/*.js`」 | wiring/からasset/sprite/*.jsへのimportの向きを許す（ToolIconWiringだけ）。 | 残す:1章 | ¦ PROJECT_ARCHITECTURE.md:385 |  |  |
| 39-010 | 4「は本作業で新しくできた依存の向き」 | 本作業で新しくできた依存の向きという記録。 | 消す:経緯 |  |  |  |
| 39-011 | 4「（`asset/`は何もimportしない葉。」 | asset/は何もimportしない葉で、core/はasset/をimportしない。 | 残す:1章 | ¦ PROJECT_ARCHITECTURE.md:385 |  |  |
| 39-012 | 5「**使う側**：`main.js`だけ」 | 使うのはmain.jsだけ。 | 消す:ソース | `js/main.js`（コード：import文・呼び出し） |  |  |
| 39-013 | 5「`js/`の他のフォルダは`wiring/`をimportしない」 | js/の他のフォルダはwiring/をimportしない。 | 残す:1章 | ¦ PROJECT_ARCHITECTURE.md:385 |  |  |
| 39-014 | 6「**知らないこと**：`VectorModel`」 | VectorModel・InputTracker・ToolPalette・表示の状態・スプライトJSの中身（boundsとdrawだけを使う）を知らない。購読を持たず、押し込みに応じた描き分けをしない。 | 消す:ソース | `js/wiring/ToolIconWiring.js` `drawToolIcons`・`drawIconInto`（JSDoc・コード：import文・起動時に1回だけ） |  |  |
| 39-015 | 7「**やらないこと**：`devicePixelRatio`」 | devicePixelRatioの変化・ウィンドウの移動での描き直しはしない（別解像度のディスプレイへ移すとアイコンだけがぼやけたままになり、再読み込みで直る）。他のボタンのアイコンの差し替えもしない。 | 移す:JSDoc | `js/wiring/ToolIconWiring.js` `drawToolIcons` |  |  |
| 39-016 | 8「**注意**：`index.html`の`#tool-select`・`#tool-vertex`は中身が空」 | index.htmlの#tool-select・#tool-vertexは中身が空で、起動時にここがcanvasを入れる（index.htmlの「アイコンはボタンの中身の文字だけに書く」の例外。絵の定義はスプライトJS）。 | 移す:JSDoc | `js/wiring/ToolIconWiring.js` `drawToolIcons` | 01_index_html.md:4 |  |
| 39-017 | 8「ボタンのidの規則（`tool-${toolId}`）を変えると食い違う」 | ボタンのidの規則（tool-${toolId}）を変えるとアイコンの配線と食い違う。 | 消す:ソース | `js/main.js`（`// 7.`のコメント：ボタンはid`tool-${toolId}`で照合される）、`js/palette/ToolPalette.js`（constructorのJSDoc） |  |  |
| 39-018 | 9「**テスト**：なし（DOM・Canvasに依存。」 | 今このファイルのテストが無いという確認の状況の記録。 | 消す:経緯 |  |  |  |
| 39-019 | 9「テストプレイで、アイコンがつぶれず」 | テストプレイの確認項目と結果の記録。 | 消す:経緯 |  |  |  |
