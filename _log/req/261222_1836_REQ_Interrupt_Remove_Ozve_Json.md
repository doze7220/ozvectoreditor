# 作業指示書 REQ: Interrupt : `.ozve.json`（作業データのファイル）の受け入れをやめる
* ルール: `./PROJECT_CONSTITUTION.md`
* 開発資料: `./PROJECT_ARCHITECTURE.md`

## 【作業手順（厳守事項）】
本プロンプトは「計画立案」のみを目的とする。**絶対にコードの修正（ファイルの書き換え）を行わないこと。** 計画立案のみに留めること。
1. ルール（`PROJECT_CONSTITUTION.md`）と開発資料（`PROJECT_ARCHITECTURE.md`。入口の地図）を読むこと。そのうえで、開発資料の「ソースの引き方」に従って各ファイルの先頭の責務定義を見て、本REQの【関係する範囲】に当たるファイルを探し、そのソースだけを読む。関係しない層・概念のソースは読まない。挙げた項目の外に関係しそうなものが見つかったときは、読んでよいが、読んだ範囲と理由を作業計画書の懸念事項に書く。
2. 以下の【実装要件】を満たす設計と作業計画を立案し、AIがハルシネーションを起こさない適切なスコープを持つ細かなタスクリストを構築すること。開発資料に更新・追加すべき設計や責務の変更は、作業計画書（RES）の『関連フォルダと論理クラス』『開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定』にリストアップすること。
3. 計画を出力する前に内部で自己監査を行い、ルール・開発資料の責務違反、【前提】との食い違いがないかを確認して計画を純化すること。（※監査プロセスのテキスト出力は不要）
4. 監査を通過した計画を、作業計画書テンプレート（`./_log/TEMPLATE_RES_ImpretonPlan.md`）に完全に準拠したフォーマットで、作業計画書（`./_log/res/YYMMDD_HHMM_RES_Interrupt_Remove_Ozve_Json.md`）として新規作成すること。RES冒頭に、参照元REQのファイル名（`261222_1836_REQ_Interrupt_Remove_Ozve_Json.md`）を必ず記載すること。
5. チャットにて「計画書の作成が完了しました。タスクを実行するための新しいチャットへ移行してください」と報告すること。

## 【関係する範囲】
* 関係する:
  * ファイルの読み込みの入口：`js/io/FileContentReader.js`（中身での判別）、`js/io/DocumentFileIO.js`（拡張子の規則 `FILE_EXTENSION_PATTERN`・`toCanvasName`・`toCharacterName`・`isOpenableFileName`）。
  * 開く・インポート・ドロップの手順（コメントだけ）：`js/edit/CanvasFileOperations.js`、`js/edit/CanvasDropRules.js`、`js/edit/CanvasLibrary.js`。
  * 画面の文言と入力欄：`js/core/MenuItemRules.js`、`js/palette/CanvasPalette.js`、`js/palette/CharacterPalette.js`、`js/palette/DropReportDialog.js`、`js/check/SpriteCheckPage.js`、`index.html` のファイルの入力欄3つ（`canvas-open-file-input`・`canvas-import-file-input`・`character-open-file-input`）。
  * 消す資料 `guide/OZVE_GUIDE.md` を指すコメント：`js/core/ShapeFactory.js`、`js/io/CodeExporter.js`、`js/io/DocumentSerializer.js`。ほかに、作業データのファイルに触れているコメント：`js/io/SpriteSerializer.js`。
  * 検査コマンド：`tools/check-ozve.js`。
  * テスト：【前提】の「直すテスト」に挙げたファイル。
  * 資料：`README.md`、`PROJECT_ARCHITECTURE.md`。
* 関係しない: 描画・図形クラス・入力・ツール・選択・履歴・ブラウザ内の保存・スプライトのJSの書き出しの形・キャラクターファイルの形・PNG・zip・下絵・`main.js`。`_doc/`（読まない・変えない）。

## 【前提】
### 発注者の決定
* `.ozve.json` は手元に1つも残っておらず、エディタも書き出さないので、受け入れをやめる。
* AIにベクターの絵を書かせるときは、スプライトのJSの形（`source` は無くてよい）で書かせる。だから、`source` の無いスプライトのJSを開く・インポートする今の動きは、変えずに保つ。
* 検査コマンドは残し、名前（`tools/check-ozve.js`）も変えない。
* 書き方の資料 `guide/OZVE_GUIDE.md` は消す。
* `source` の中の作業データの形と版、ブラウザ内の保存は変えない。

### 今の実装（現場設計が実コードで確かめた事実）
* `FileContentReader` の `readFileText`・`deserializeFromText` は、まず `JSON.parse(text)` を試し、成功したら作業データとして読む。失敗したときだけ、スプライトのJS（`source` があれば `source`、無ければ `elements`）、次にキャラクターファイル（`readFileText` だけ）を見る。
* この最初の `JSON.parse` の分岐を取り除くと、JSONのテキストはスプライトのJSの宣言の行（`const spriteData = `）を持たないので、今ある「読み込み不可」の経路に落ちる。新しい判別や、JSONを見分けて断る分岐は要らない（現場設計が写しで試した）。
* その「読み込み不可」の理由の文は「JSONとして解析できず、スプライトのJSからも取り出せません」で、変更の後は事実に合わなくなる。
* 作業データを直に読み書きするほかの使い手（ブラウザ内の保存・取り消し・コピーと貼り付け・`source`・`?dev` の確認用ウィンドウの「JSONへ変換」「JSONから復元」）は、`DocumentSerializer` を直に呼び、`FileContentReader` を通らない。
* 拡張子の規則は `DocumentFileIO.js` の `FILE_EXTENSION_PATTERN`（`/(?:\.ozve)?\.json$|\.js$/i`）の1か所で、`toCanvasName`・`isOpenableFileName` が使う。
* `node --test` は8173件すべて合格している。

### 直すテスト（写しで上の2つを変えて `node --test` を流し、落ちたもの。文言の変更で落ちるものは含まない）
* `test/io/FileContentReader.guide.test.js`（資料の例のテスト。ファイルごと消す）
* `test/io/FileContentReader.test.js`、`test/io/FileContentReader.character.test.js`、`test/io/DocumentFileIO.test.js`
* `test/edit/CanvasDropRules.test.js`、`test/edit/CanvasFileOperations.test.js`、`test/edit/CanvasFileOperations.character.test.js`、`test/edit/CanvasFileOperations.conflict.test.js`、`test/edit/CanvasFileOperations.drop.test.js`、`test/edit/CanvasFileOperations.items.test.js`、`test/edit/CanvasFileOperations.source.test.js`
* 文言で直すもの：`test/palette/CanvasPalette.test.js`（243行目の知らせの文。2178行目・2180行目の見本のファイル名も `.js` にする）。
* 落ちないが、作業データのJSONを「壊れたファイル」の見本に使っていて、変更の後は確かめる意味が変わるテストがある（例：`test/edit/CanvasFileOperations.test.js` 211〜216行目・272行目以降、`test/edit/CanvasFileOperations.drop.test.js` 209〜211行目）。要件5のとおりに直す。

## 【実装要件】
エディタが開く・インポートする・落として読むファイルを、JS（スプライトのJSとキャラクターファイル）だけにする。

* **要件1: 作業データのファイルを読まない**
  * 中身が作業データのJSONのファイルは、名前によらず読み込み不可にする（`.js` という名前でも、ファイル選択で「すべてのファイル」から `.ozve.json` を選んだときも）。`FileContentReader` の `JSON.parse` の分岐を取り除いて実現し、JSONを見分けて断る専用の分岐・文言は足さない。
  * 読み込み不可の理由の文と、クラスの JSDoc の判別の順序・規則・表を、変更の後の形に直す。
  * 拡張子の規則は `.js` だけにする（大文字小文字を区別しない）。`toCanvasName` は末尾の `.js` を1回だけ除く。`isOpenableFileName` は `.js` だけ真。その結果 `isSpriteModuleFileName` と同じ判定になるが、使い分け（バラのファイルとフォルダの中）は今のまま残し、メソッドの統合はしない。
  * 落とした物の扱い：バラの `.json`・`.ozve.json` は、ほかの読まない種類のファイルと同じく、一覧の小窓の「読めなかったファイル」に名前が出る。フォルダの中の物は、今と同じく黙って読み飛ばす。
* **要件2: 画面の文言と入力欄**
  * 次の文から「、または作業ファイル（.ozve.json）」「・作業ファイル（.ozve.json）」を外す。ほかの言い回しは変えない。
    * メニューの「開く」の説明：`本アプリで出力したJS（.js）を開きます（キャンバスは新しいキャンバスとして、キャラクターのファイルはキャラクターとして開きます）`
    * メニューの「インポート」の説明：`本アプリで出力したJS（.js）の図形を、開いているキャンバスへ追加します`
    * 2つのパレットの読み込み失敗の知らせ：`〈ファイル名〉 を読み込めませんでした。本アプリで出力したJS（.js）か確認してください。`
    * 一覧の小窓の見出し：`読めなかったファイル（本アプリで出力したJS（.js）か確認してください）`
  * `js/check/SpriteCheckPage.js` の `notSprite` の文は、かっこの中の `JSONのファイル・作業ファイルは表示しません。` を外す。
  * `index.html` の3つのファイルの入力欄の `accept` を `.js,text/javascript` にし（`sprite-check.html` の入力欄と同じ）、直前のコメントを今の形に直す。
* **要件3: 資料とコメント**
  * `guide/OZVE_GUIDE.md` を消し、`guide/` フォルダを無くす。
  * この資料を直す手順を書いたコメントを消す：`ShapeFactory.js` 先頭の手順5、`DocumentSerializer.js` の `CURRENT_DOCUMENT_VERSION` の JSDoc の1行と `MIGRATIONS` の JSDoc の手順5、`CodeExporter.js` の `toModuleText` の JSDoc の1行。
  * 作業データのファイル（`.ozve.json`・`.json`）を読む・持つと書いているコメントを、今の形に直す（【関係する範囲】のファイル。責務定義も含む）。経緯（「以前は読めた」など）は書かない。
  * `README.md` のフォルダの一覧から `guide/` の行を消す。
  * `PROJECT_ARCHITECTURE.md` は最後の固定タスクで直す：1章の `guide/` の行を消す。「複数のファイルに書き足す手順」の、資料 `guide/OZVE_GUIDE.md` を直すための記述（作業データのキー・値の変更と、`draw` の約束の変更の2つ）を消す。「検査コマンド」の `check-ozve.js` の説明を、書き出したJS・AIが書いたスプライトのJSの検査に直す。「ソースの外の資料」から `guide/OZVE_GUIDE.md` の文を消す。ほかに作業データのファイルを読むと書いた所があれば直す。
* **要件4: 検査コマンド**
  * `tools/check-ozve.js` の名前・使い方・出力の形・終了コードは変えない。エディタの「開く」と同じ規則で読むので、作業データのJSONを渡すと `不合格: ファイル全体を読めません: …` になる。
  * 先頭のコメントを、スプライトのJS（`source` のあるもの・無いもの）を検査するコマンドとして直す（使い方の例のファイル名も `.js` にする）。
* **要件5: テスト**
  * `test/io/FileContentReader.guide.test.js` を消す。
  * 作業データのファイルが読めることだけを確かめているテストは消すか、「読み込み不可になる」ことの確かめに変える。
  * 開く・インポート・名前のぶつかり・ドロップの手順を確かめるテストのうち、入力に作業データのJSONを使っている物は、確かめていることを保ったまま、入力をスプライトのJS（`source` 入り。`CodeExporter.toModuleText` で組み立てる）に替える。一部だけ読めない・全部読めない・図形0個・版が範囲外の場合も、`source` の中身をその状態にしたJSで確かめる。**テストを減らして合格させない。** 同じことを確かめる物がすでにあって消すときは、どれと重なるかを作業レポートに書く。
  * 足すもの：作業データのJSONが、`readFileText`・`deserializeFromText` のどちらでも読み込み不可になること。`isOpenableFileName` が `.json`・`.ozve.json` で偽になること。`Shift` の有無によらず、バラの `.ozve.json` が「読めなかったファイル」に入ること。
  * `source` の無いスプライトのJSのテスト（`test/io/FileContentReader.elements.test.js`・`test/io/DrawElementReader*.test.js`・`test/io/SpriteRoundTrip*.test.js`・`test/edit/CanvasFileOperations.elements.test.js`）は、変えずに合格すること。
* **要件6: 残りの確かめ**
  * 最後に、`js/`・`test/`・`tools/`・`index.html`・`sprite-check.html`・`README.md`・`PROJECT_ARCHITECTURE.md` を `ozve.json`・`OZVE_GUIDE`・`guide/`・`作業ファイル`・`作業データファイル` で探し、残っている物が「読まないこと」の確かめか、別の意味の言葉だけであることを確かめて、作業レポートに書く。
  * `node --test` の全件合格と `node tools/check-rules.js` の通過を確かめ、テストの件数を作業レポートに書く。

## 【発注者のテストプレイ】
最初に強制再読み込み（`Ctrl`+`F5`）をする。使うファイルは2つ。`sample.js`（エディタの「出力（JS）」で書き出した絵。円か曲線を含める）と、`nosource.js`（`sample.js` の写しから `source` を取り除いたもの。実装セッションが発注者に渡すか、作り方を示す。リポジトリには残さない）。
1. 「ファイル」→「開く」で `sample.js` を開くと、フォルダ・名前まで元のとおりに戻る。「インポート」では開いているキャンバスに足される。
2. `nosource.js` も「開く」「インポート」ができ、同じ見た目で出る（名前は自動で付く）。
3. キャラクターのファイル（`+〈名前〉.js`）が、今までどおり開く。
4. ファイルを選ぶ画面に、初めは `.js` のファイルだけが出る。
5. 名前を `test.ozve.json` にした適当なファイルをウィンドウへ落とすと、「読めなかったファイル」の一覧に名前が出て、キャンバスは増えない。
6. メニューの「開く」「インポート」にカーソルを当てた説明に、作業ファイル（`.ozve.json`）の話が出ない。
7. ページを開き直しても、保存してあった絵がそのまま出る。

## 【今回やらないこと】
* `source` の形・作業データの版・スプライトの書き出しの形・ブラウザ内の保存の変更。
* `DocumentSerializer` の `serializeToString`・`deserializeFromString` と、`?dev` の確認用ウィンドウの変更（ファイルではなく、確認用の欄の文字を読み書きするもの）。
* `source` の無いスプライトのJSで読めるものを増やすこと（円・半円のほかの弧など）、`tools/check-ozve.js` の出力の形の変更。
* `_doc/` の資料と、リポジトリの外のスキル `ozve-drawing` の変更（現場設計と発注者が行う）。
* `_log/` の中の過去の記録の書き換え。

## 【計画書に必ず含めるべきタスクごとの作業】
*   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
*   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
*   開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。

## 【計画書に必ず含めるべき固定タスク】
全実装タスクの後に、以下のタスクを必ず含めること。
*   各タスクで記録した『開発資料の更新予定』を確認し、開発資料（`PROJECT_ARCHITECTURE.md`）へ要件3のとおり反映する。反映は資料冒頭の記載基準に従い、今の形だけを書く（Phaseの番号・経緯は書かない）。
    *   ※ 実装AIによる開発資料の書き換えは原則禁止であるが、**この最終タスクのみ明示的な例外とする**。個別の実装タスク内で資料を書き換えてはならない。

## 【計画立案時の絶対遵守ルール (Constraints)】
*   **タスクごとの監査のあり／なし** : 各タスクに「監査: あり／なし」を付ける。読み込みの判別・拡張子の規則・テストの入力の置き換えは「あり」、文言・コメント・資料の反映は「なし」とする。
*   **タスクの終わりで必ずテストが通る** : 読み込みの変更と、それで落ちるテストの直しは同じタスクに入れる。テストが多いときは、先にテストの入力をスプライトのJSへ替えるタスク（今の実装でも合格する）を置き、その後で読み込みを変える。
*   **`source` の無いJSを壊さない** : `FileContentReader` の、スプライトのJSとキャラクターファイルの判別の順序と結果を変えない。
*   **責務の持ち主を変えない** : 拡張子の規則は `DocumentFileIO`、中身の判別は `FileContentReader`、作業データの解釈は `DocumentSerializer` のまま。
*   **行末を保つ** : ファイルごとに行末が違うので、書き換える前に `git ls-files --eol 〈ファイル〉` で測って保つ。
