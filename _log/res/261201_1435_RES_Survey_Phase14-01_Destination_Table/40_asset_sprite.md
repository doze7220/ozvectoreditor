# 表: 40_asset_sprite.md

* 元の資料: `./_doc/arch/40_asset_sprite.md`
* 表が覆う行: 1〜6行（全行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 40-001 | 1「**asset/sprite/**：ツールのアイコンの」 | asset/sprite/はツールのアイコンのスプライトJSを置くフォルダ（本アプリ自身のUI用）。 | 残す:1章 | ¦ PROJECT_ARCHITECTURE.md:166・383・1162 |  |  |
| 40-002 | 1「（Phase 08-02aで新設）」 | 新設したPhaseの記録。 | 消す:経緯 |  |  |  |
| 40-003 | 1「`select-arrow.js`（黒い矢印」 | select-arrow.js（黒い矢印＝選択のアイコン）とvertex-arrow.js（白い矢印＝頂点の選択のアイコン。Photoshopと同じ色の約束）の2本がある。 | 保留 | asset/を読まない範囲のため、2本の先頭の責務・色の約束を確かめられない（移し先が生成物のasset/sprite/*.jsになり、手で書き換えない約束とも絡む） | PROJECT_ARCHITECTURE.md:168 |  |
| 40-004 | 1「後日、本アプリで描き直して差し替える前提で」 | 後日描き直して差し替える予定・矢印の形も仮という記録。 | 消す:経緯 |  |  |  |
| 40-005 | 2「**本アプリの書き出しが作った生成物**：2本とも」 | 2本をPath.fromJSON → SpriteSerializer.serialize → CodeExporter.toModuleTextの経路で生成して置いた（書き出し形式の版2）という生成の記録。 | 消す:経緯 |  |  |  |
| 40-006 | 2「**現行の書き出し形式は版5（Phase 12-04）」 | 現行の書き出し形式は版5で、書き出しは描画要素のidを持たず、sourceを持つ。 | 消す:ソース | `js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION`・`serialize`（JSDoc・コード）、`js/shapes/Line.js` `toDrawElement`（コード：idを持たない） |  |  |
| 40-007 | 2「Phase 12-04）」 | 版5へ上げたPhaseの記録。 | 消す:経緯 |  |  |  |
| 40-008 | 2「（Interrupt 261129_1347で戻した。」 | sourceを持つ形に戻した経緯の記録（Phase 11-06aから本作業までの間は持たなかった）。 | 消す:経緯 |  |  |  |
| 40-009 | 2「生成物は版2・`source`入りのまま書き換えない」 | 2本は版2・source入りのまま書き換えないという記録（現行の版との比較）。 | 消す:経緯 |  |  |  |
| 40-010 | 2「`SpriteSerializer.checkFormat`は版1〜5を受理し」 | checkFormatは版1〜現行版（5）を受理し、ToolIconWiringはboundsとdrawだけを使うため差し替えは不要。 | 消す:ソース | `js/io/SpriteSerializer.js` `checkFormat`（JSDoc・コード）、`js/wiring/ToolIconWiring.js` `drawIconInto`（コード） |  |  |
| 40-011 | 2「2本は`bezierPath`を含まない」 | 2本はbezierPathを含まない。 | 保留 | asset/を読まない範囲のため、2本の中身を確かめられない |  |  |
| 40-012 | 2「生成は1回限りの手作業で」 | 生成は1回限りの手作業だったという記録。 | 消す:経緯 |  |  |  |
| 40-013 | 2「生成スクリプト・ビルド手順はリポジトリに無い」 | 生成スクリプト・ビルド手順はリポジトリに無く、package.json・ビルドを足さない方針。 | 保留 | プロジェクト全体の約束（3章）か決められないため。asset/を読まない範囲でもある |  |  |
| 40-014 | 2「**手で書き換えない**」 | 2本は手で書き換えない。 | 残す:1章 | ¦ PROJECT_ARCHITECTURE.md:168 | PROJECT_ARCHITECTURE.md:168 |  |
| 40-015 | 3「**先頭のコメントは`CodeExporter`の固定のヘッダコメント**」 | 先頭のコメントはCodeExporterが書き出すJSの先頭に置く固定の説明コメント（キャンバス名等は含めない）。 | 消す:ソース | `js/io/CodeExporter.js` 固定ヘッダコメントの定数・そのJSDoc（コード） |  |  |
| 40-016 | 3「**「責務:」の語を含まない**」 | 生成物の先頭コメントは「責務:」の語を含まず、憲法の最先頭行の責務の記載とは別の書き出しの形のコメントであるため、責務の記載漏れの違反と誤検知しない。 | 残す:3章 |  |  |  |
| 40-017 | 4「**形**：既定のexportのみ」 | 書き出しのJSは既定のexportのみ（export default { ...spriteData, draw }）で、スプライトデータのキーはformat・formatVersion・bounds・elements・source。 | 消す:ソース | `js/io/CodeExporter.js`（固定ヘッダコメント・描画処理のテキスト：export default の行）（コード） |  |  |
| 40-018 | 4「現行の書き出しも`source`を持つが（本作業で戻した）」 | 2本はid入りのままで現行の書き出しと異なるという比較の記録。 | 消す:経緯 |  |  |  |
| 40-019 | 4「何もimportしない葉のモジュール」 | 何もimportしない葉のモジュール。 | 残す:1章 | ¦ PROJECT_ARCHITECTURE.md:385 | PROJECT_ARCHITECTURE.md:168 |  |
| 40-020 | 4「`draw(ctx)`は`ctx`の現在の変換の上に原点」 | draw(ctx)はctxの現在の変換の上に原点(0, 0)を基準に描く。 | 消す:ソース | `js/io/CodeExporter.js`（描画処理のテキストの説明コメント） |  |  |
| 40-021 | 5「**使う側**：`wiring/ToolIconWiring`だけ」 | 使うのはwiring/ToolIconWiringだけで、boundsとdrawを使う。 | 消す:ソース | `js/wiring/ToolIconWiring.js` `drawIconInto`（JSDoc・コード：import文） | PROJECT_ARCHITECTURE.md:168 |  |
| 40-022 | 5「`core/`・`edit/`・`io/`・`palette/`は`asset/`をimportしない」 | core/・edit/・io/・palette/はasset/をimportしない。 | 残す:1章 | ¦ PROJECT_ARCHITECTURE.md:385 |  |  |
| 40-023 | 5「エンジンへは渡さない（本アプリ自身のUI用。」 | 2本はエンジンへは渡さない本アプリ自身のUI用で、書き出し形式の版の変更の連絡票の対象にならない。 | 保留 | asset/を読まない範囲のため移し先を決められず、連絡票（2章の書き出し形式）の約束に当たるかも決められないため |  |  |
| 40-024 | 5「版3への版上げは連絡済み（Phase 09-04）」 | 版3への版上げを連絡済みという記録。 | 消す:経緯 |  |  |  |
| 40-025 | 6「**テスト**：なし（生成物。」 | 今このフォルダのテストが無いという確認の状況の記録（確認はテストプレイでアイコンが描かれること）。 | 消す:経緯 |  |  |  |
| 40-026 | 2「差し替えるときは、本アプリで描いて書」 | 差し替えるときは本アプリで描いて書き出したJSで置き換える。 | 保留 | 差し替えの手順の置き場（asset/の先頭は生成物で責務の記載を足さない・asset/を読まない範囲）か3章か決められないため |  |  |
