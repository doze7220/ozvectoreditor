# 行き先の表：`17_sprite_check.md`
* 元の資料：`./_doc/arch/17_sprite_check.md`
* 表が覆う行の範囲：1〜23行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`17-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 17-001 | 1「sprite-check.html・check/」 | sprite-check.html・check/ は書き出したスプライトをエディタ側だけで読み込み→描画して確かめる確認用ページで、エディタ本体とは状態を共有しない（流れは3章10.、スプライトの形は2章への参照） | 消す:ソース | `js/check/SpriteCheckPage.js` 先頭の責務定義・`js/check/SpriteCheckPage.js` `SpriteCheckPage` クラスのJSDoc（「エディタ本体とは状態を共有しない」） |  |  |
| 17-002 | 2「**依存**」 | main.js・edit/・palette/・core/ の状態を持つモジュールを import せず、js/ の他のモジュール・index.html は check/ を import しない | 消す:重なる | A1-1133 | PROJECT_ARCHITECTURE.md:381 |  |
| 17-044 | 2「依存**：`check/`内と`io/`」 | check/ は check/ 内と io/ の SpriteSerializer（SpriteCheckInspector から）のみ import する | 消す:重なる | A1-1131 | PROJECT_ARCHITECTURE.md:381 |  |
| 17-003 | 2「`SpriteSerializer`のimportを通じて」 | SpriteSerializer の import を通じて core/ItemTreeRules・ItemStateRules・GroupTreeRules・CompoundPathRules が読み込まれるが、いずれも状態を持たない規則で、確認用ページはそれらを呼ばない | 消す:ソース | `js/io/SpriteSerializer.js` の import（コード）・`js/check/SpriteCheckInspector.js` の import（コード） |  |  |
| 17-004 | 2「（Phase 12-04で足された）」 | CompoundPathRules が読み込まれるようになったPhase番号 | 消す:経緯 |  |  |  |
| 17-005 | 2「`io/DocumentSerializer`・`core/ShapeFactory`」 | DocumentSerializer・ShapeFactory・ItemAttributeRules・shapes/ の図形クラスと ShapeGeometry・ShapeDataValidation も読み込まれるが、確認用ページはそれらを呼ばない | 消す:ソース | `js/io/DocumentSerializer.js` の import（コード） |  |  |
| 17-006 | 2「（Interrupt 261129_1347で`SpriteSerializer`が」 | SpriteSerializer が source を作るため DocumentSerializer を import し直した（Interrupt 261129_1347）。Phase 11-06a から本作業の前までは読み込まれなかったという記録 | 消す:経緯 |  |  |  |
| 17-007 | 3「**sprite-check.html**」 | sprite-check.html はプロジェクトのルートに置く。index.html と同じく同じフォルダの HTML をブラウザで開くだけで動く（ビルドなし・スタイルは <style> に内包） | 移す:先頭 | `sprite-check.html` |  |  |
| 17-008 | 3「`<script type="module" src="js/check/SpriteCheckPage.js">`」 | 読む script は <script type="module" src="js/check/SpriteCheckPage.js"> の1つだけ | 消す:ソース | `sprite-check.html` の script 要素（コード） |  |  |
| 17-009 | 3「`index.html`からのリンクは置かない」 | index.html からのリンクは置かない | 移す:先頭 | `sprite-check.html` |  |  |
| 17-010 | 3「ファイル選択の`accept`は」 | ファイル選択の accept は .js,text/javascript だけ（JSON は選べないが、「すべてのファイル」で選んだ場合は中身で見分けて notSprite にする） | 消す:ソース | `sprite-check.html` の `#check-file-input` の accept（コード）・`js/check/SpriteCheckInspector.js` `SpriteCheckInspector.parseText` のJSDoc |  |  |
| 17-011 | 4「**選んだJSはこのページで実行される**」 | 選んだ JS はこのページで実行される。注意書き #check-warning で利用者へ示す | 消す:ソース | `js/check/SpriteCheckPage.js` 先頭の責務定義・`sprite-check.html` の `#check-warning`（コード） |  |  |
| 17-012 | 4「選んだJSはページのDOM・`window`にも触れ得る」 | 選んだ JS はページの DOM・window にも触れ得る。無限ループする JS を選ぶとページが固まり止められない（タブを閉じる）。終わらない await を持つ JS は「読み込み中…」のままになる | 移す:先頭 | `js/check/SpriteCheckPage.js` |  |  |
| 17-013 | 4「別のファイルを選べば新しい読み込みが優先される」 | 別のファイルを選べば新しい読み込みが優先される | 消す:ソース | `js/check/SpriteCheckPage.js` `SpriteCheckPage` の `#sequence`（JSDoc「読み込みの連番（最新でない結果を捨てるため）」） |  |  |
| 17-014 | 4「これらへの対策は作らない（決定）」 | 無限ループ・終わらない await への対策は作らない（決定の中身） | 移す:先頭 | `js/check/SpriteCheckPage.js` |  |  |
| 17-015 | 4「`notSprite`の文言は」 | notSprite の文言は、JSON のファイル・作業ファイルは表示しないことを示す（「出力（JS）」で書き出した .js を選ぶよう促す） | 消す:ソース | `js/check/SpriteCheckPage.js` `FAILURE_MESSAGES`（コード） |  |  |
| 17-016 | 4「Interrupt 261129_1347で文言だけ直した」 | notSprite の文言を直したInterrupt番号 | 消す:経緯 |  |  |  |
| 17-017 | 5「**要素のid**」 | ページが使う要素の id は check-file-input（1ファイル・multiple なし）・check-file-name・check-format-version・check-source-version・check-element-count・check-bounds・check-message・check-canvas-area・check-canvas。1つでも欠けたら SpriteCheckPage は console.warn して配線しない | 消す:ソース | `js/check/SpriteCheckPage.js` `resolveElements`（コード・JSDoc「1つでも欠けたら`null`」）・`sprite-check.html`（コード） |  |  |
| 17-018 | 6「**ブラウザでの開き方**」 | Blob URL の動的 import はローカルサーバー経由（http://127.0.0.1）の Chromium 系で成功を確認済み。file:// で開いた場合の可否は未確認という確認結果の記録 | 消す:経緯 |  |  |  |
| 17-019 | 6「失敗しても「JSとして読み込めませんでした」 | import に失敗しても「JSとして読み込めませんでした…」と表示されページは止まらない | 消す:ソース | `js/check/SpriteCheckPage.js` `FAILURE_MESSAGES`（`importFailed`）・`#handleChange`（コード） |  |  |
| 17-020 | 7「**SpriteCheckPage.js**」 | SpriteCheckPage.js は起動・要素の解決・ファイル選択から表示までの流れ・表示中のスプライトと外枠の保持を担う | 消す:ソース | `js/check/SpriteCheckPage.js` 先頭の責務定義 |  |  |
| 17-021 | 8「**公開**」 | SpriteCheckPage の公開はなし（DOMContentLoaded で自分で起動し、window へ代入しない） | 消す:ソース | `js/check/SpriteCheckPage.js` 末尾の `DOMContentLoaded` のリスナー（コード） |  |  |
| 17-022 | 9「**文言の対応表**」 | 文言の対応表 FAILURE_MESSAGES（readFailed・notSprite・unsupportedVersion・importFailed・drawFailed→画面の文言）はこのファイルが唯一の定義箇所で、区分を足す場合はここのみ直す。例外の詳細は console.warn | 消す:ソース | `js/check/SpriteCheckPage.js` `FAILURE_MESSAGES` のJSDoc・`#showFailure` のJSDoc |  |  |
| 17-023 | 10「**直接使うもの**」 | File・Blob・URL を直接使い、エディタの DocumentFileIO は使わない（ファイル名の規則を持ち込まないため） | 移す:先頭 | `js/check/SpriteCheckPage.js` |  |  |
| 17-024 | 10「JSONかJSかは拡張子ではなく中身で見分け」 | JSON か JS かは拡張子ではなく中身で見分け、JSON は import を試みずに notSprite として表示する。JS はテキストのまま Blob URL で動的 import する（壊れた JS は importFailed） | 消す:ソース | `js/check/SpriteCheckInspector.js` `SpriteCheckInspector.parseText` のJSDoc・`js/check/SpriteCheckPage.js` `SpriteCheckPage` の `#importModule` のJSDoc・`#handleChange`（コード） |  |  |
| 17-025 | 11「**知らないこと**」 | SpriteCheckPage は図形・作業データ・スプライトの描き方・識別子と版の値を知らない（SpriteCheckInspector と io/ に任せる） | 消す:ソース | `js/check/SpriteCheckPage.js` 先頭の責務定義・import（コード） |  |  |
| 17-026 | 12「**SpriteCheckCanvas.js**」 | SpriteCheckCanvas.js は描画領域の大きさの調整と描画を担う | 消す:ソース | `js/check/SpriteCheckCanvas.js` 先頭の責務定義 |  |  |
| 17-027 | 13「**公開メソッド**」 | SpriteCheckCanvas の公開メソッドは resize・clear・render(sprite, bounds)。呼び出し元は SpriteCheckPage のみ | 消す:ソース | `js/check/SpriteCheckCanvas.js` `SpriteCheckCanvas` クラスのJSDoc（「呼び出し元: `SpriteCheckPage`」） |  |  |
| 17-028 | 14「**状態**」 | SpriteCheckCanvas が持つ状態は描画領域の大きさ（CSS の幅・高さ・dpr）のみで、スプライト・外枠・ファイルの情報は引数で受け取り保持しない。DOM は canvas と親要素のみ | 消す:ソース | `js/check/SpriteCheckCanvas.js` `SpriteCheckCanvas` クラスのJSDoc |  |  |
| 17-029 | 15「**描画の座標**」 | 原点 (0, 0) を描画領域の中央（Math.round(幅 / 2)）に置き等倍で描く。拡大縮小・移動はしない。高 DPI は canvas の内部の大きさ×devicePixelRatio と setTransform で合わせる | 消す:ソース | `js/check/SpriteCheckCanvas.js` `SpriteCheckCanvas` クラスのJSDoc・`js/check/SpriteCheckCanvas.js` `SpriteCheckCanvas.resize` のJSDoc・`render`（コード） |  |  |
| 17-030 | 16「**重ね順**」 | 重ね順は背景（白）→外枠の矩形（青系の1px の破線。bounds の値をそのまま使い再計算しない）→原点の印（赤系の1px の実線の十字）→スプライトの draw(ctx)。draw は save・try/finally・restore で囲み、draw の例外は捕捉せず投げる（SpriteCheckPage が drawFailed にする）。色・線種の値は SpriteCheckCanvas.js の定数が唯一の定義箇所 | 消す:ソース | `js/check/SpriteCheckCanvas.js` `SpriteCheckCanvas.render` のJSDoc・コード、`js/check/SpriteCheckCanvas.js` `BOUNDS_COLOR` ほか定数のJSDoc、`js/check/SpriteCheckPage.js` `SpriteCheckPage` の `#handleChange`（コード） |  |  |
| 17-031 | 17「**SpriteCheckInspector.js**」 | SpriteCheckInspector.js は本アプリのスプライトかの判定（JS の既定の export）・JSON かの見分け・情報欄の要約を担う静的メソッドのみのクラスで、DOM に依存しない | 消す:ソース | `js/check/SpriteCheckInspector.js` 先頭の責務定義・`js/check/SpriteCheckInspector.js` `SpriteCheckInspector` クラスのJSDoc |  |  |
| 17-032 | 18「**公開メソッド**」 | SpriteCheckInspector の公開メソッドは parseText・inspectModuleExport・summarize。呼び出し元は SpriteCheckPage のみ | 消す:ソース | `js/check/SpriteCheckInspector.js` `SpriteCheckInspector` クラスのJSDoc（「呼び出し元: `SpriteCheckPage`」） |  |  |
| 17-033 | 19「**判定の条件**」 | JS の既定の export は、null でない object で、checkFormat が supported、かつ draw が関数。識別子・版の条件は checkFormat に任せ、定数を重複して持たない | 消す:ソース | `js/check/SpriteCheckInspector.js` `SpriteCheckInspector.inspectModuleExport` のJSDoc・`js/check/SpriteCheckInspector.js` `SpriteCheckInspector` クラスのJSDoc |  |  |
| 17-034 | 19「書き出し形式が版3になっても（Phase 09-01a」 | 版3・版5・版4 を足したPhase番号と、check/・sprite-check.html のコードは変えていないという記録 | 消す:経緯 |  |  |  |
| 17-035 | 19「版3のスプライトは`checkFormat`で受理され」 | 版3・版4・版5 のスプライト（曲線のパス・回した楕円・複合パス）も checkFormat で受理され、書き出した JS の draw で描かれる。版の値は直書きされていない。外枠の矩形は書き出しの bounds の値をそのまま使う（bounds は輪郭すべての範囲の和。回した楕円は極値で求めた値） | 消す:ソース | `js/io/SpriteSerializer.js` `SpriteSerializer.checkFormat` のJSDoc（版1〜5を受理）・`js/io/SpriteSerializer.js` の版の説明・bounds の計算のJSDoc、`js/check/SpriteCheckCanvas.js` `SpriteCheckCanvas.render` のJSDoc（bounds を再計算しない） |  |  |
| 17-036 | 19「**情報欄の「作業データの版」**」 | 情報欄の「作業データの版」は summarize の sourceVersion（スプライトデータの source.version。無ければ null で「なし」）。本アプリが書き出した JS は source を持つので作業データの版 5 が出る。書き出し形式の版と作業データの版は今は同じ数字。elements の描画は draw が行い、source は使わない | 消す:ソース | `js/check/SpriteCheckInspector.js` `SpriteSummary` のtypedef・`js/check/SpriteCheckPage.js` `SpriteCheckPage` の `#showSummary`（コード）・`js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION`（コード）・`js/io/DocumentSerializer.js` `CURRENT_DOCUMENT_VERSION`（コード） |  |  |
| 17-037 | 19「（Interrupt 261129_1347で戻した）」 | source を戻したInterrupt番号、Phase 11-06a から本作業までに書き出した source の無い JS は「なし」になる、コードの変更なしという過去との比較 | 消す:経緯 |  |  |  |
| 17-038 | 20「**知らないこと**」 | SpriteCheckInspector は DOM・import・描画を知らず、import は io/SpriteSerializer のみ | 消す:ソース | `js/check/SpriteCheckInspector.js` 先頭の責務定義・import（コード） |  |  |
| 17-039 | 21「**テスト**」 | SpriteCheckInspector のテストは test/check/SpriteCheckInspector.test.js にある | 消す:ソース | `test/check/SpriteCheckInspector.test.js` 先頭の責務定義 |  |  |
| 17-040 | 21「`SpriteCheckPage`・`SpriteCheckCanvas`は自動テストの対象外」 | SpriteCheckPage・SpriteCheckCanvas は自動テストの対象外 | 消す:重なる | A3-3300 |  |  |
| 17-041 | 22「**io/から使うもの**」 | io/ から使うのは SpriteSerializer.checkFormat（判定）のみ | 消す:ソース | `js/check/SpriteCheckInspector.js` の `SpriteSerializer` の使用箇所（コード） |  |  |
| 17-042 | 23「**やらないこと**」 | やらないこと：拡大縮小・移動・編集、複数ファイルの同時表示、組み立て用の JS の表示、エディタ本体からのリンク、無限ループ・終わらない import への対策 | 移す:先頭 | `js/check/SpriteCheckPage.js` |  |  |
| 17-043 | 21「（テストプレイで確かめる）」 | 自動テストの対象外のものはテストプレイで確かめるという確認の状況の記録 | 消す:経緯 |  |  |  |
