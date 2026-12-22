# RES: 作業計画・作業レポート (Interrupt) : `.ozve.json`（作業データのファイル）の受け入れをやめる
* 参照元REQ: `./_log/req/261222_1836_REQ_Interrupt_Remove_Ozve_Json.md`

## 1. 作業目的
エディタが開く・インポートする・落として読むファイルを、JS（スプライトのJSとキャラクターファイル）だけにする。作業データのJSONのファイルの読み込み・文言・資料を取り除く。`source` の有無によらずスプライトのJSを読む動き、キャラクターファイルの読み込み、`source` の形と版、ブラウザ内の保存は変えない。

## 2. アーキテクチャ設計
### 要件1: 作業データのファイルを読まない
*   **`js/io/FileContentReader.js`**：`readFileText`・`deserializeFromText` の、最初の `JSON.parse(text)` の分岐を取り除く。JSONを見分けて断る分岐・文言は足さない。
    *   `deserializeFromText(text)` は `#deserializeFromModule(text)` を返すだけになる。
    *   `readFileText(text)` は、`CodeExporter.extractSpriteDataText(text) === null` のときだけ `CharacterModuleExporter.readModuleText(text)` を見て（`'ok'`・`'unsupportedVersion'` は `kind: 'character'`。後者は `console.warn` を1回）、それ以外は `{ kind: 'canvas', result: #deserializeFromModule(text) }` を返す。スプライトのJSとキャラクターファイルの判別の順序・結果・警告の回数は今と同じ。
    *   JSONのテキストは宣言の行を持たないので、`#deserializeFromModule` の `dataText === null` の経路で読み込み不可になる（`console.warn` は1回）。
    *   その理由の文は `テキストからスプライトのJSのデータを取り出せません` にする。ほかの理由の文は変えない。
    *   `import` は5つとも残る（`DocumentSerializer` は `source`・`elements` の復元で使う）。
    *   JSDoc は、判別の順序を「1. スプライトのデータを取り出す（取り出せない・解析できないなら読み込み不可） → 2. `checkFormat` で判別 → 3.（`readFileText` だけ。1で取り出せる宣言が無いときに限り）キャラクターファイルとして見る」に直す。「JSONから」「JSから」の区別、スプライトのJSONの説明、「JSONの結果は `deserializeFromString` と同じ分類」の規則は消す。`checkFormat` の表と `source`・`elements` の規則は中身を保つ。
*   **`js/io/DocumentFileIO.js`**：`FILE_EXTENSION_PATTERN` を `/\.js$/i` にする（`g` は付けない）。`toCanvasName`・`toCharacterName`・`isOpenableFileName` のコードは変えない（定数だけで変わる）。`isSpriteModuleFileName` との統合はしない。
*   **`js/edit/CanvasDropRules.js`**：コードは変えない。`isOpenableFileName` が偽になるので、バラの `.json`・`.ozve.json` は「それ以外」の枝で `report.unreadable` に入る（`Shift` の有無・`canManage` によらない）。フォルダの中は `isSpriteModuleFileName` で今と同じく読み飛ばす。

### 要件2: 画面の文言と入力欄
*   REQの文をそのまま使う。`index.html` の3つの入力欄の `accept` は `.js,text/javascript`（`sprite-check.html` の入力欄と同じ）。

### 要件3・4: 資料・コメント・検査コマンド
*   `guide/OZVE_GUIDE.md` を消す（`guide/` は中がこの1本だけなので、フォルダも無くす）。この資料を直す手順のコメントは4か所（`ShapeFactory`・`DocumentSerializer` の2つ・`CodeExporter`）。
*   `tools/check-ozve.js` はコメントだけ直す。コードは変えない（`FileContentReader.deserializeFromText` を呼ぶので、要件1で動きが追従する）。

### 要件5: テスト
*   落ちるテストが多いので、先に `test/edit/CanvasFileOperations*.test.js` の入力を `source` 入りのスプライトのJSへ替え（タスク1。今の実装でも合格する）、その後で読み込みを変える（タスク2）。
*   **入力の組み立て**：各テストファイルの中の補助関数で、次の形で作る（共有の補助モジュールは作らない決まり）。`source` の中身だけを差し替え、`elements` は使われない。
    ```js
    CodeExporter.toModuleText({ ...SpriteSerializer.serialize([]), source: { ...DocumentSerializer.serialize([]), shapes: shapesData } })
    ```
    この形で、図形0個・全部・一部だけ読めない・全部読めない・`source` の `format` 違い・版0・現行版+1 が、作業データのJSONと同じ分類になることを、リポジトリの外の写しで確かめた。
*   **期待値を自分自身と比べない**：今は「作業データのファイルを開いた結果」を期待値にしているテスト（`CanvasFileOperations.test.js` の「開く（スプライトのJS）」「インポート（スプライトのJS）」）は、JSどうしの比較にせず、`DocumentSerializer.deserialize`・`serialize` で直に作った値と、書き下した通知の値と比べる。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/io/`（中身の判別・ファイル名の規則）、`./js/edit/`（コメントだけ）、`./js/core/`・`./js/palette/`・`./js/check/`（文言とコメント）、`./tools/`（コメントだけ）、`./test/io/`・`./test/edit/`・`./test/palette/`、`./guide/`（削除）
*   **関連する論理クラス**: `FileContentReader`・`DocumentFileIO`（動きが変わる）。`CanvasFileOperations`・`CanvasLibrary`・`CanvasDropRules`・`ShapeFactory`・`CodeExporter`・`DocumentSerializer`・`SpriteSerializer`（コメントだけ）。`MenuItemRules`・`CanvasPalette`・`CharacterPalette`・`DropReportDialog`・`SpriteCheckPage`（文言だけ）

### 参照する責務
*   `js/io/FileContentReader.js`：選ばれたファイルのテキストを中身で判別し、作業データを `DocumentSerializer` へ渡す読み込みの入口。JSは実行しない。中身の判別はここだけ。
*   `js/io/DocumentFileIO.js`：ファイルの読み書きと、ファイル名・拡張子・MIMEタイプの規則。中身は解釈しない。拡張子の規則 `FILE_EXTENSION_PATTERN` はここだけ。
*   `js/io/DocumentSerializer.js`：作業データの形式と版の唯一の持ち主。`deserializeFromString`・`serializeToString` は `?dev` の確認用ウィンドウなどが使うので変えない。
*   `js/io/SpriteSerializer.js`：スプライトデータ形式の識別子と版。`js/io/CodeExporter.js`：スプライトのJSの組み立て（`toModuleText`）とテキストからの取り出し（`extractSpriteDataText`）。`js/io/CharacterModuleExporter.js`：キャラクターファイルの形と読み取り（`readModuleText`）。
*   `js/edit/CanvasFileOperations.js`：開く・インポート・出力の手順と通知。`js/edit/CanvasDropRules.js`：落とした物の見分けと読む順（名前の見分けは注入）。
*   `tools/check-ozve.js`：`js/io/FileContentReader.js` だけを import し、エディタの「開く」と同じ規則で検査する。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章の層の地図：`├── guide/ …` の行を消す。
*   3章「複数のファイルに書き足す手順」：「版を上げない作業データの要素のキー・値の追加・変更 → …`CURRENT_DOCUMENT_VERSION` の JSDoc」と「書き出したJSの `draw` の約束の変更 → …`toModuleText` の JSDoc（この2つは資料 `guide/OZVE_GUIDE.md` を直す手順）」の2項目を消す（行き先のコメントが無くなる）。
*   3章「自動テスト」の「書き方」：例外の列挙から「`test/io/FileContentReader.guide.test.js` は `node:fs` も使う。」を消す。
*   3章「検査コマンド」：「作業データ・書き出したJSのファイルの検査は」を「書き出したJS・AIが書いたスプライトのJSのファイルの検査は」にする。
*   3章「ソースの外の資料」：`guide/OZVE_GUIDE.md` の文を消し、`_doc/` の文だけにする。
*   import の表・責務の持ち主は変わらない。

## 3. タスクリスト
*   [x] タスク1: 開く・インポート・ドロップのテストの入力を、`source` 入りのスプライトのJSに替える
    *   **監査** : あり（テストの入力の置き換え。確かめる中身が減っていないかを見る）
    *   **対象ファイル** :
        *   `./test/edit/CanvasFileOperations.test.js` : 更新
        *   `./test/edit/CanvasFileOperations.drop.test.js` : 更新
        *   `./test/edit/CanvasFileOperations.items.test.js` : 更新
        *   `./test/edit/CanvasFileOperations.conflict.test.js` : 更新
        *   `./test/edit/CanvasFileOperations.character.test.js` : 更新
        *   `./test/edit/CanvasFileOperations.source.test.js` : 更新
    *   **作業内容** :
        *   ソース（`js/`）は変えない。入力の組み立ては「2. 要件5」の形。見本のファイル名は `.js` にし、通知の `fileName`・`toCanvasName` の期待値も合わせる。
        *   `CanvasFileOperations.test.js`：
            *   `makeTextWithShapesData` を、`source.shapes` を差し替えたJSのテキストを返す形に直す。図形0個・5種の図形のケースの `serializeToString` もJSにする。
            *   `unreadableCases`：「ファイルを読み取れない」は名前だけ直す。「JSONとして解析できない」は「スプライトのデータを取り出せない（ただのテキスト）」と「埋め込まれたデータがJSONとして解析できない」の2件にする。「formatが違う」「版が0」「現行版より大きい版」は `source` をその値にしたJS、「図形がすべて読めない」は `source.shapes` が全部不正なJSにする。
            *   「開く（スプライトのJS）」「インポート（スプライトのJS）」の「作業データファイルと同じ…」（JS・CRLFのJS × 全部・一部・図形0個）は、件数を保ち、期待値を直に作る。開く：図形は `DocumentSerializer.deserialize(source).shapes` の `toJSON()`、通知は一部だけ `partialRead`（1件）、ほかは `null`。インポート：`documentData.shapes` は `DocumentSerializer.serialize(DocumentSerializer.deserialize(source).items).shapes`、`dx`・`dy` は0、図形0個は何も呼ばず `false`・`noShapes`、一部は `partialRead`（1件）。
            *   「スプライトのJSON（ship.json）」の読み込み不可の4件は、入力・期待とも変えない。
            *   先頭の責務定義とテスト名から「作業データファイル」を除く。
        *   `CanvasFileOperations.drop.test.js`：`makeText` をJSを返す形に直し、`readFile` の「読めない」「図形0個」「一部・全部」「知らせ欄を変えない」と `importItems` の入力を替える。
        *   `CanvasFileOperations.items.test.js`：`textOf` をJSを返す形に直す（フォルダだけ・`children` の不備・全部読めないフォルダの4件に効く）。「出力（JS）・作業ファイル→開く／インポート」の2件は、入力の表から `n.json` の行を除き、`exportSprite()` のJSだけで確かめる（除いた行は、同じファイルの「今までのJS（source入り）→開く・インポートも同じ」と重なる。重なりを作業レポートに書く）。
        *   `CanvasFileOperations.conflict.test.js`：`VALID_TEXT` と「一部の図形が読めなければ partialRead」の入力をJSにする。`hero.ozve.json` は `Hero.js` にし、ファイル名から求めた名前の期待 `hero.ozve`・`hero.ozve 2` は `Hero`・`Hero 2` にする（ぶつかる相手の名前 `hero` と違う値のままにして、小窓へ渡る `canvasName` がファイルの側でなく相手の側の名前であることの確かめを保つ）。`a.json` は `a.js`。
        *   `CanvasFileOperations.character.test.js`：`CANVAS_TEXT` を `source` 入りのJSにし、`a.ozve.json` を `a.js` にする。`SPRITE_TEXT` のテストはそのまま。
        *   `CanvasFileOperations.source.test.js`：「作業ファイルを開いて出力（JS）しても…」を、`exportedSource().text`（`source` 入りのJS）を `w.js` として開く形に替える。先頭の責務定義も直す。
        *   `CanvasFileOperations.conflict.test.js` の `VALID_TEXT` と `CanvasFileOperations.character.test.js` の `CANVAS_TEXT` の直前のコメント（「作業データファイルの中身」）も、`source` 入りのスプライトのJSの中身であることに合わせて直す。
        *   補助関数のJSDocを、返す物に合わせて直す。使わなくなった補助関数・importが残らないことを確かめる。
        *   `node --test` の全件合格と `node tools/check-rules.js` の通過を確かめ、件数の増減と理由を作業レポートに書く。
*   [x] タスク2: 作業データのJSONの読み込みと、`.json`・`.ozve.json` の拡張子の受け入れをやめる
    *   **監査** : あり（読み込みの判別・拡張子の規則）
    *   **対象ファイル** :
        *   `./js/io/FileContentReader.js` : 更新
        *   `./js/io/DocumentFileIO.js` : 更新
        *   `./test/io/FileContentReader.test.js` : 更新
        *   `./test/io/FileContentReader.character.test.js` : 更新
        *   `./test/io/FileContentReader.guide.test.js` : 削除
        *   `./test/io/DocumentFileIO.test.js` : 更新
        *   `./test/edit/CanvasDropRules.test.js` : 更新
        *   `./test/edit/CanvasFileOperations.test.js` : 更新（読み込み不可のケースを足すだけ）
    *   **作業内容** :
        *   `FileContentReader.js`：「2. 要件1」のとおりコードを直し、先頭の責務定義・typedef `FileReadResult`・クラスと各メソッドのJSDocを今の形に直す（`#deserializeFromModule` の「JSONとして解析できなかったテキストを」も直す）。
        *   `DocumentFileIO.js`：`FILE_EXTENSION_PATTERN` を `/\.js$/i` にし、そのJSDoc・先頭の責務定義・クラスのJSDoc（作業データファイルの段落と、除く拡張子の行）・`toCanvasName`（例は `ship.js` → `ship`、`a.json.js` → `a.json`、`a.js.js` → `a.js`、`ship.json` → `ship.json`）・`isOpenableFileName`（`isSpriteModuleFileName` と同じ判定になるが、開く・インポート・バラのファイル用として分けて持つこと）を直す。
        *   `FileContentReader.test.js`：
            *   「作業データファイル」の2件（5種の図形・図形0個）を、`readFileText`（`kind: 'canvas'`）と `deserializeFromText` のどちらでも読み込み不可・警告1回になる確かめに変える。
            *   「作業データのJSONから読んでも入れ子が戻る」は消す（直前の「JSから読むとitemsに入れ子・名前・表示・ロックが戻る」と重なる）。
            *   JSONが読み込み不可になるほかのケース（スプライトのJSONを含む）は残し、テスト名の「作業データの形式違い」「作業データとして判定され」を今の形に直す。先頭の責務定義も直す。
        *   `FileContentReader.character.test.js`：「作業データのJSONは deserializeFromText と同じ結果」を、読み込み不可（`kind: 'canvas'`・`ok: false`）で `deserializeFromText` と同じ結果、に変える。このテストを囲む describe の名前「FileContentReader.readFileText: キャンバスのファイルは今までと同じ」は、中身に合わせて「FileContentReader.readFileText: キャラクターファイルでなければ deserializeFromText と同じ結果」に直す（テストの置き場は変えない）。
        *   `FileContentReader.guide.test.js`：ファイルごと消す（資料の例だけを確かめるテスト）。
        *   `DocumentFileIO.test.js`：`toCanvasName` は `.ozve.json`・`.json`（大文字を含む）を除かないこと、`.js` を1回だけ除くこと（`a.js.js` → `a.js`、`a.json.js` → `a.json`、`a.js.ozve.json` はそのまま）を確かめる。`toCharacterName('+hero.ozve.json')` は `'hero.ozve.json'`。`isOpenableFileName` は `.js`・`.JS` だけ真、`.json`・`.ozve.json`・`.OZVE.JSON` は偽。往復の「従来のship.jsonはshipとして読める」は消す（`toCanvasName` の確かめと重なる）。先頭の責務定義も直す。
        *   `CanvasDropRules.test.js`：`Shift` のテストの手順から `s.ozve.json` を除き、`Shift` の有無によらず `report.unreadable` に入ることを足す。バラの `.json` と、`canManage` が偽のとき（`unavailable` でなく `unreadable`）も確かめる。フォルダの中の `.ozve.json` のテストはそのまま。
        *   `CanvasFileOperations.test.js`：`unreadableCases` に「作業データのJSON（`a.ozve.json`）」と「`.js` という名前の作業データのJSON」を足す（開く・インポートの両方で `readFailed` になる）。通知のファイル名の期待値は、ケースのファイル名から取る。
        *   `source` の無いJSのテスト（`FileContentReader.elements`・`DrawElementReader*`・`SpriteRoundTrip*`・`CanvasFileOperations.elements`）を変えずに合格することを確かめる。
        *   検査コマンドを、リポジトリの外に作ったファイルで実行し、結果を作業レポートに書く：`source` 入りのJS・`source` の無いJSは合格（終了コード0）、作業データのJSONは `不合格: ファイル全体を読めません: …`（終了コード1）。
        *   `node --test` の全件合格と `node tools/check-rules.js` の通過を確かめ、件数の増減と理由を作業レポートに書く。
*   [x] タスク3: 画面の文言と、ファイルの入力欄を直す
    *   **監査** : あり（入力欄の `accept` の変更と、テストの入力の置き換え）
    *   **対象ファイル** :
        *   `./js/core/MenuItemRules.js` : 更新
        *   `./js/palette/CanvasPalette.js` : 更新
        *   `./js/palette/CharacterPalette.js` : 更新
        *   `./js/palette/DropReportDialog.js` : 更新
        *   `./js/check/SpriteCheckPage.js` : 更新
        *   `./index.html` : 更新
        *   `./test/palette/CanvasPalette.test.js` : 更新
    *   **作業内容** :
        *   `MenuItemRules.js` の `openFile`・`importFile` の `title`、2つのパレットの `readFailed`、`DropReportDialog.js` の `unreadable` の `title` を、REQの要件2の文にする。
        *   `SpriteCheckPage.js` の `notSprite` を `本アプリが出力したスプライトのJSではありません（「出力（JS）」で書き出した.jsを選んでください）。` にする。
        *   `index.html`：`canvas-open-file-input`・`canvas-import-file-input`・`character-open-file-input` の `accept` を `.js,text/javascript` にする。直前のコメントは「開く・インポートの2つの accept は、本アプリが書き出すJS（.js）だけを選ぶ。下絵の入力欄は画像だけを選ぶ」の内容に直す。
        *   `CanvasPalette.test.js`：243行目の知らせの文を直し、2178・2180行目の見本のファイル名を `a.js` にする。
        *   `node --test` の全件合格と `node tools/check-rules.js` の通過を確かめる。
*   [x] タスク4: 書き方の資料を消し、作業データのファイルに触れているコメントを直す
    *   **監査** : なし（資料の削除とコメントだけ。コードは変えない）
    *   **対象ファイル** :
        *   `./guide/OZVE_GUIDE.md` : 削除（`guide/` フォルダも無くす）
        *   `./js/core/ShapeFactory.js` : 更新
        *   `./js/io/DocumentSerializer.js` : 更新
        *   `./js/io/CodeExporter.js` : 更新
        *   `./js/io/SpriteSerializer.js` : 更新
        *   `./js/edit/CanvasFileOperations.js` : 更新
        *   `./js/edit/CanvasDropRules.js` : 更新
        *   `./js/edit/CanvasLibrary.js` : 更新
        *   `./tools/check-ozve.js` : 更新
        *   `./README.md` : 更新
    *   **作業内容** :
        *   資料を直す手順を消す：`ShapeFactory.js` 先頭の手順5、`DocumentSerializer.js` の `CURRENT_DOCUMENT_VERSION` のJSDocの「版を上げずに…」の1行と `MIGRATIONS` のJSDocの手順5（3行）、`CodeExporter.js` の `toModuleText` のJSDocの「`draw`の約束…」の1行。
        *   `SpriteSerializer.js` の `stringify` のJSDoc：「作業データファイルと同じ」と「`.json`は作業データファイル」を除く。
        *   `CanvasFileOperations.js`：先頭の責務定義の「作業データファイル・スプライトを開く・インポートする」、クラスのJSDocの出力の段落の作業データファイルの記述、「読み込みの判定の表」の1行目の「JSONとして解析できない」「スプライトのJSON（…）」を今の形に直す（JSONのファイルは「JSから取り出せない」に含まれる）。
        *   `CanvasDropRules.js`（`walkFolder` のJSDoc）：「画像・`.ozve.json` などを」を「画像など `.js` でない物を」にする。
        *   `CanvasLibrary.js`（「■ 開く（ファイル）」）：「作業データファイルから読み取った図形を」を「ファイルから読み取った図形を」にする。
        *   `check-ozve.js`：責務定義と概要を、スプライトのJS（`source` のあるもの・無いもの）を検査するコマンドとして直す。例のファイル名は `絵.js`、判定の説明の「JSON か JS かの判別」も直す。出力・位置の書き方・終了コードの説明は保つ。
        *   `README.md` のフォルダの一覧から `guide/` の行を消す。
        *   経緯（「以前は読めた」など）は書かない。差分がコメントと資料だけであることを `git diff` で確かめる。
        *   `node --test` の全件合格と `node tools/check-rules.js` の通過を確かめる。
*   [x] タスク5（固定タスク）: 開発資料へ反映し、残りを確かめる
    *   **監査** : なし（資料の反映と確かめだけ）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新（このタスクだけの例外）
    *   **作業内容** :
        *   「開発資料の更新予定」（各タスクで追記した分を含む）を、資料冒頭の記載基準に従って反映する。今の形だけを書き、経緯は書かない。
        *   `js/`・`test/`・`tools/`・`index.html`・`sprite-check.html`・`README.md`・`PROJECT_ARCHITECTURE.md` を `ozve.json`・`OZVE_GUIDE`・`guide/`・`作業ファイル`・`作業データファイル` で探し、残った物を1件ずつ、「読まないこと」の確かめか別の意味の言葉かに分けて作業レポートに書く。対象ファイルの外に直すべき物が残っていたら、直さずに懸念事項へ書く。
        *   `node --test` の全件合格と `node tools/check-rules.js` の通過を確かめ、テストの件数（始めは8173件）を作業レポートに書く。

全タスク共通：
*   書き換える前に `git ls-files --eol 〈ファイル〉` で作業コピーの行末を測って保つ（同じフォルダでもLFとCRLFが混ざっている）。
*   コード修正の後、JSDocの記載漏れがないことを確かめる。完了したら、このRESの詳細作業内容を書き、タスクを `[x]` にする。
*   開発資料に影響が出たら、資料本体は直さず「開発資料の更新予定」へ追記する（反映はタスク5）。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 開く・インポート・ドロップのテストの入力を、`source` 入りのスプライトのJSに替える
*   **作業内容** :
    *   `test/edit/CanvasFileOperations` の6ファイル（`.test`・`.drop`・`.items`・`.conflict`・`.character`・`.source`）の入力を、`source` 入りのスプライトのJSに替えた。`js/` は変えていない。組み立ての補助関数は各ファイルの中に置いた。行末は各ファイルの元のまま。
    *   `.test`：読み込み不可の「JSONとして解析できない」を「スプライトのデータを取り出せない（ただのテキスト）」と「埋め込まれたデータがJSONとして解析できない」の2件に分けた。「開く／インポート（スプライトのJS）」の期待値は `DocumentSerializer.deserialize`・`serialize` と書き下した通知の値で作る。件数は同じ。
    *   `.items`：「出力（JS）→開く／インポート」の2件は、入力の表から `n.json` の行を除いた。除いた `n.json` の行は、同じテストの `n.js` の行と、同じファイルの「今までのJS（source入り）→開く・インポートも同じ」と重なる。
    *   `.conflict`：`hero.ozve.json` を `Hero.js` に、`hero.ozve`・`hero.ozve 2` を `Hero`・`Hero 2` にした。
    *   `node --test`：8175件すべて合格（変更前は8173件）。増えた2件は、読み込み不可の表が6件から7件になり、開く・インポートの両方で使われるため。`node tools/check-rules.js` は違反0件（終了コード0）。
    *   `.test` に残る `ship.json` の4件は、計画どおり変えていない。

### タスク2: 作業データのJSONの読み込みと、`.json`・`.ozve.json` の拡張子の受け入れをやめる
*   **作業内容** :
    *   `js/io/FileContentReader.js`：`readFileText`・`deserializeFromText` の `JSON.parse(text)` の分岐を除いた。取り出せないときの理由の文を `テキストからスプライトのJSのデータを取り出せません` にした。責務定義・typedef・JSDocを、判別の順序1→2→3に直した。
    *   `js/io/DocumentFileIO.js`：`FILE_EXTENSION_PATTERN` を `/\.js$/i` にし、責務定義とJSDocを直した。関数のコードは変えていない。`CanvasDropRules.js` は変えていない。
    *   テスト：計画どおり直し、`test/io/FileContentReader.guide.test.js` を消した。`FileContentReader.test.js` には、`readFileText`・`deserializeFromText` の両方の読み込み不可と警告1回を確かめる補助関数 `assertUnreadableByBothEntries` を足した。`CanvasDropRules.test.js` は `canManage` が偽の場合を別のテストにした。
    *   `node --test`：8161件すべて合格（変更前は8175件）。14件減った内訳は、`FileContentReader.guide.test.js` の削除で15件減、`DocumentFileIO.test.js` で3件減、`FileContentReader.test.js` で1件減、`CanvasFileOperations.test.js` で4件増（読み込み不可の2件が開く・インポートの両方で使われる）、`CanvasDropRules.test.js` で1件増。
    *   `source` の無いJSのテスト（`FileContentReader.elements`・`DrawElementReader*`・`SpriteRoundTrip*`・`CanvasFileOperations.elements`）は、変えずに合格した。
    *   `node tools/check-rules.js`：違反0件（終了コード0）。
    *   検査コマンド（`tools/check-ozve.js`。リポジトリの外に作ったファイル）：`source` 入りのJSは `合格: 図形 1 個を読めました`（終了コード0）、`source` の無いJSも同じ（終了コード0）、作業データのJSONは `不合格: ファイル全体を読めません: テキストからスプライトのJSのデータを取り出せません`（終了コード1）。

### タスク3: 画面の文言と、ファイルの入力欄を直す
*   **作業内容** :
    *   `MenuItemRules.js`（`openFile`・`importFile` の `title`）、`CanvasPalette.js`・`CharacterPalette.js`（`readFailed`）、`DropReportDialog.js`（`unreadable` の `title`）から作業ファイルの句を外した。`SpriteCheckPage.js` の `notSprite` は指定の文にした。
    *   `index.html`：3つの入力欄の `accept` を `.js,text/javascript` にし、直前のコメントを直した。
    *   `CanvasPalette.test.js`：知らせの期待値を直し、見本のファイル名を `a.js` にした。
    *   JSDocは、関数・型の追加も形の変更も無いので変えていない。
    *   `node --test`：8161件すべて合格（件数の増減なし）。`node tools/check-rules.js`：違反0件（終了コード0）。

### タスク4: 書き方の資料を消し、作業データのファイルに触れているコメントを直す
*   **作業内容** :
    *   `guide/OZVE_GUIDE.md` を消し、`guide/` フォルダも無くした。
    *   資料を直す手順のコメントを4か所から消し、`SpriteSerializer`・`CanvasFileOperations`・`CanvasDropRules`・`CanvasLibrary`・`tools/check-ozve.js` のコメントを直した。`README.md` のフォルダの一覧から `guide/` の行を消した。行末は各ファイルの元のまま。
    *   「読み込みの判定の表」の1行目は、「JSから取り出せない」と「埋め込まれたデータをJSONとして解析できない」（`FileContentReader` に残る失敗の理由）を並べた。
    *   `git diff` で、`js/`・`tools/` の差分がコメントだけであることを確かめた。
    *   `node --test`：8161件すべて合格（件数の増減なし）。`node tools/check-rules.js`：違反0件（終了コード0）。
    *   `js/`・`tools/`・`README.md`・`index.html`・`sprite-check.html` を `ozve.json`・`OZVE_GUIDE`・`guide/`・`作業ファイル`・`作業データファイル` で探し、該当は0件。

### タスク5（固定タスク）: 開発資料へ反映し、残りを確かめる
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` に「開発資料の更新予定」の項目を反映した（層の地図の `guide/` の行、書き足す手順の2項目、テストの例外の1文、検査コマンドの言い方、ソースの外の資料の `guide/` の文）。import の表・責務の持ち主は変えていない。行末はLFのまま。
    *   `js/`・`test/`・`tools/`・`index.html`・`sprite-check.html`・`README.md`・`PROJECT_ARCHITECTURE.md` を `ozve.json`・`OZVE_GUIDE`・`guide/`・`作業ファイル`・`作業データファイル` で探した。残ったのは `test/` だけで、直すべき物は無い。
        *   読まないことの確かめ：`CanvasDropRules.test.js` 83・89・93・96・98・100行（バラの `.ozve.json` は読めない側に入る）、125・129行（フォルダの中では読み飛ばす）。`CanvasFileOperations.test.js` 229行（作業データのJSONは読み込み不可）。`DocumentFileIO.test.js` 141・142・161・162行（開ける名前でない）。
        *   読まないことの確かめ（拡張子を特別扱いしない）：`DocumentFileIO.test.js` 89・90・103・116行（名前から `.json`・`.ozve.json` を除かない）、171・175行（書き出し名は `.js` を足すだけ）。
        *   別の意味：`DroppedItemReader.test.js` 179・183行（落とした物を名前で絞らずに集めることの確かめ）。`CanvasPalette.test.js` 451・458行（別の知らせの文に「作業ファイル」が出ないことの確かめ）。
    *   `node --test`：8161件すべて合格（`fail 0`。始めは8173件）。`node tools/check-rules.js`：違反0件（終了コード0）。

## 5. 懸念事項・要確認ポイント
* **変えないで残す物**：次は対象ファイルに入れていない。どれも、作業データのファイルを読むという意味ではない。
    * `test/edit/CanvasFileOperations.export.test.js` の `bad.json`（読めないファイルの見本の名前。中身は偽物が返すただのテキストで、読み込みの変更の影響を受けない）。
    * `js/io/DroppedItemReader.js` のコメントと `test/io/DroppedItemReader.test.js` の `.json`・`.ozve.json`（落とした物を名前で絞らずに集めることの説明と確かめ）。
    * `test/palette/CanvasPalette.test.js` の451・458行目の「作業ファイル」（別の知らせの文に、この言葉が出ないことの確かめ）。
* **`test/io/FileContentReader.guide.test.js` を消すことで無くなる確かめ**は、資料の例が読めることだけである。作業データの読み書きと版の移行は `test/io/DocumentSerializer.*.test.js` が確かめている。
* **【関係する範囲】の外で読んだ範囲**：テストの置き換えの要否と、変更の影響を受ける使い手を確かめるため、`js/check/SpriteCheckInspector.js`（確認用ページのJSONの見分け。`FileContentReader` を使わないので変えない）、`js/edit/CanvasDropImporter.js`・`js/edit/CharacterImporter.js` の呼び出しの行、`test/` の検索結果を見た。
* **画面で確かめること**（発注者のテストプレイ）：ファイルを選ぶ画面に初めは `.js` だけが出ること、`.ozve.json` を落としたときの一覧の小窓、メニューの説明の文。`nosource.js` は、実装セッションが作って渡すか、作り方を示す。
* **タスク1の注意点**：`CanvasFileOperations.drop.test.js` の `readFile` の「解析できない」の入力 `not json` は変えていない。タスク2の後は「JSONの解析の失敗」ではなく「スプライトのデータを取り出せない」の確かめになる。埋め込まれたデータが解析できない場合の確かめは `CanvasFileOperations.test.js` にある。
* **タスク2の注意点**：`DocumentFileIO.isOpenableFileName` のJSDocの「`index.html` の `accept` と同じ範囲」は、タスク3で `accept` を直すまでは画面の側が `.json` を含む。
* **タスク2の注意点**：`FileContentReader.test.js` の「sourceの版が範囲外（DocumentSerializerの全体失敗・警告1回）」は、JSONの入力の側が `FileContentReader` の判定での読み込み不可になった（`DocumentSerializer` の判定を通るのはJSの側だけ）。テスト名と入力は変えていない。
* **タスク3の目視確認**：ファイルを選ぶ画面で3つの入力欄（開く・インポート・キャラクター）に初めは `.js` だけが出ること、メニューの「開く」「インポート」の説明、読み込み失敗の知らせと一覧の小窓の見出し、`sprite-check.html` で対象外のファイルを選んだときの文。`accept` は選ぶ画面の絞り込みだけで、「すべてのファイル」からほかのファイルも選べる（その場合は読み込み不可になる）。
* **タスク4の注意点**：`tools/check-ozve.js` はコマンド名に `ozve` が残る（名前の変更は対象外）。
