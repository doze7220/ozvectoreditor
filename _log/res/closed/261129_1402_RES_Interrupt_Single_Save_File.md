# RES: 作業計画・作業レポート (Interrupt) : 保存ファイルを1つに戻す（書き出したJSに復元用のデータを入れ直す）
* 参照元REQ: `./_log/req/261129_1347_REQ_Interrupt_Single_Save_File.md`

## 1. 作業目的
Phase 11（図形の一覧）で分けた「作業ファイル（`.ozve.json`）＝編集の元」「書き出したJS＝製品」の2つを取りやめ、**書き出したJS 1つで編集にも製品にも使う**形に戻す（発注者の決定、2026-11-29）。
* 書き出したJSのスプライトデータに、復元用のデータ`source`（`DocumentSerializer.serialize(model.getItems())`の戻り値そのもの）を入れ直す。キーは`format`・`formatVersion`・`bounds`・`elements`・`source`の5つ（この順）。書き出し形式の版は5のまま、作業データの版も5のまま。`elements`・`bounds`・JSの`draw`・JSの形は変えない。
* キャンバスパレットの「出力（作業ファイル）」をなくし、出力のボタンを「出力（JS）」の1つにする。呼び出し元が無くなる`exportCanvas`・通知`exportFailed`とその文言・パレットの`onExport`・`DocumentFileIO.downloadText`（と、それだけが使っていた`toFileName`）を消す。画面の文言を、作業ファイルを出力しない前提に直す。
* 開く・インポートの仕組み（`FileContentReader`・`DrawElementReader`・`DocumentSerializer`の読み込み・`CodeExporter.extractSpriteDataText`）はコードを変えない（`source`があれば`source`から全部戻り、無ければ`elements`から組み立てる今の仕組みのままで要件を満たすため）。作業ファイル（`.ozve.json`・`.json`）は今までどおり開ける・インポートできる。
* 確認用ページはコードを変えず（`notSprite`の文言だけ直す）、書き出したJSの「作業データの版」に`5`が出る。
* 最後に開発資料へ反映し、OZ Engineへ連絡票（知らせるだけ）を書く。

## 2. アーキテクチャ設計

### 用語（全タスク共通）
* **`source`入りのJS**：スプライトデータに最上位のキー`source`を持つJS。Phase 11-06aより前に書き出したJSと、本作業の後に書き出したJS。
* **`source`の無いJS**：Phase 11-06aから本作業までの間に書き出したJS、またはほかの人・AIが作ったJS。開くと`elements`から組み立てる。
* **作業ファイル**：作業データファイル（`.ozve.json`・従来の`.json`）。本作業の後は出力できず、開く・インポートだけができる。
* **出力（JS）**：キャンバスパレットの出力のボタン（`#canvas-export-sprite`。今の「出力（エンジン用）」）。コード上は`CanvasFileOperations.exportSprite`のまま。

### 全タスク共通の作業の決まり（各タスクの実行AIは必ず守る）
1. 対象ファイルに挙げたファイル以外は変えない。製品コードの変更は「洗い出しの表」と各要件の項に書いたものだけ。
2. タスクの終わりに、リポジトリのルートで`node --test`を実行し、全件合格（`fail 0`）を確かめる。
3. コードを直したら、足した・変えた関数・定数・typedef・テストの補助関数のJSDocに漏れが無いことを確かめる（各`.js`の先頭の責務定義は3行以内）。
4. 完了したら本RESの「4. 詳細作業内容」の該当タスクの欄を記入し、「3. タスクリスト」の該当タスクを`[x]`にする。
5. 開発資料の記載に影響が出る点に気づいたら、資料本体は直さず「開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定」の末尾へ追記する（資料の反映はタスク7〜9だけで行う）。
6. 既存のテストは「直すテストの一覧」に挙げたものだけを直す。挙げていないテストの値・題は変えない（題の中の「今までのJS（source入り）」等の言い回しも、直す一覧に無いものは変えない）。
7. 書き出し形式の識別子・版の値は`SpriteSerializer`、作業データの識別子・版の値は`DocumentSerializer`、JSの形は`CodeExporter`にだけ書く。`edit/`・`palette/`にスプライト形式・作業データ形式の知識（キー名`source`等）を持ち込まない。
8. 画面の文言は「要件2」に書いた文字列をそのまま使う（言い換えない）。

### 今の使用箇所の洗い出し（REQ手順2の表）
製品コード・`index.html`・`sprite-check.html`（`asset/`を含む）の全箇所。テストの全箇所は下の「直すテストの一覧」と「変えないテストの一覧」の2つに分けて挙げる（`test/`を対象の語で検索し、どの箇所もどちらか一方に入るようにした）。行番号は計画時点（コミット`b8f1034`）のもの。

| 対象 | 箇所 | 判断 | 理由 | タスク |
| --- | --- | --- | --- | --- |
| スプライトデータの`source` | `js/io/SpriteSerializer.js`の`serialize`（戻り値に`source`が無い） | 変える | 要件1。`elements`の後に`source: DocumentSerializer.serialize(values)`を足す | 2 |
| 〃 | `SpriteSerializer.js`の先頭の責務定義・`SPRITE_FORMAT_VERSION`のJSDoc（版の履歴）・typedef`SpriteData`・`checkFormat`のJSDoc（324行「今までのJSが持つ`source`も見ない」）・`serialize`のJSDoc（346行「`source`は持たない」） | 変える | 実際に合わせる（要件1） | 2 |
| 〃 | `js/io/CodeExporter.js`の`HEADER_COMMENT`（29行「format・formatVersion・bounds・elements」） | 変える | 実際のキーに合わせる（要件1。`asset/sprite/`の生成物と同じ「format・formatVersion・bounds・elements・source」に戻す） | 2 |
| 〃 | `js/io/FileContentReader.js`の分岐（83〜84行`Object.hasOwn(data, 'source')`）・責務定義（3行） | 変えない | 読み込みの仕組みは今のままで要件3を満たす | — |
| 〃 | `FileContentReader.js`のクラスJSDocの判別の表（27行「（今までのJS）」「（新しいJS）」） | 変える（JSDocのみ） | 「今までのJS」「新しいJS」の呼び分けが本作業で成り立たなくなるため、「`source`入りのJS」「`source`の無いJS」へ言い換える。コードは変えない | 2 |
| 〃 | `js/check/SpriteCheckInspector.js`（25・28・85〜90行。`source.version`があれば作業データの版） | 変えない | 今の仕組みのまま、書き出したJSで`5`が出る（要件5） | — |
| 〃 | `js/check/SpriteCheckPage.js`（`sourceVersion`の表示。32・203・221・234・258行）・`sprite-check.html`（79行「作業データの版」） | 変えない | 要件5 | — |
| 〃 | `asset/sprite/select-arrow.js`・`vertex-arrow.js`（版2・`source`入り） | 変えない | 要件4 | — |
| `SpriteSerializer.serialize` | `js/edit/CanvasFileOperations.js` 235行（`exportSprite`） | 変えない | 戻り値に`source`が入るだけで、手順は今のまま | — |
| 〃 | `CanvasFileOperations.js` 54行（JSDoc） | 変えない | 手順の記述は正しいまま（用語の直しは下の行） | — |
| 〃 | `CodeExporter.js` 260行（`toModuleText`のJSDoc） | 変えない | 正しいまま | — |
| `CanvasFileOperations.exportCanvas` | `CanvasFileOperations.js` 193〜216行（メソッド）・クラスJSDoc（37・42・48〜51・106行） | 消す | 要件2。呼び出し元（パレットの`onExport`）が無くなる | 5 |
| 〃 | `js/main.js` 640行（`onExport: () => canvasFileOperations.exportCanvas()`） | 消す | 要件2（`main.js`はこのコールバックとコメントの直しだけ） | 4 |
| `CanvasFileOperations.exportSprite` | メソッド名 | 変えない | 要件2（名前は変えなくてよい。変えると`main.js`・テストへ広がる） | — |
| 〃 | `CanvasFileOperations.js`の責務定義（2行）・クラスJSDoc（37・43・53行「出力（エンジン用）」・97行「出力（2種）」）・メソッドのJSDoc（219行）・`console.warn`（241行「出力（エンジン用）に失敗しました」） | 変える | 用語を「出力（JS）」へ（要件2） | 5 |
| 通知`exportFailed` | `CanvasFileOperations.js` 15行（typedef`FileNotice`の`kind`）・51・212行 | 消す | 要件2。出す場所が`exportCanvas`だけ | 5 |
| 〃 | `js/palette/CanvasPalette.js` 27行（`FILE_NOTICE_MESSAGES.exportFailed`）・53行（typedef`FileNotice`の`kind`） | 消す | 要件2 | 4 |
| 通知`spriteExportFailed` | 種類名（`CanvasFileOperations.js` 15・242行、`CanvasPalette.js` 53行） | 変えない | 要件2（種類名は変えなくてよい） | — |
| 〃 | `CanvasPalette.js` 28行の文言「エンジン用のファイル（.js）の出力に失敗しました。」 | 変える | 要件2の文言へ | 4 |
| `DocumentFileIO.downloadText` | `js/io/DocumentFileIO.js` 80〜89行 | 消す | 要件2。呼び出し元が`exportCanvas`だけ | 5 |
| 〃 | `CanvasFileOperations.js` 117〜118行（`#fileIO`の使うメソッドの注記・型）・49・208行 | 消す／変える | `downloadText`を消す | 5 |
| （連動）`DocumentFileIO.toFileName` | `DocumentFileIO.js` 123〜139行 | 消す | 製品コードの呼び出し元は`downloadText`（88行）だけで、消すと使うのがテストだけになる（REQ手順3「テストだけが使うものも消す」） | 5 |
| （連動）定数`FILE_EXTENSION`（`.ozve.json`） | `DocumentFileIO.js` 6〜10行 | 消す | 使うのは`toFileName`（138行）だけ（`js/`・`test/`・`index.html`を検索して確かめた。`FILE_EXTENSION_PATTERN`は別の定数） | 5 |
| （連動）定数`FILE_MIME_TYPE`（`application/json`） | `DocumentFileIO.js` 12〜16行 | 消す | 使うのは`downloadText`（88行）だけ | 5 |
| （連動）`#toBaseName(canvasName, stripLeadingUnderscores)` | `DocumentFileIO.js` 202〜219行（呼び出しは138行の`toFileName`（`false`）と151行の`toSpriteModuleFileName`（`true`）） | 変える | `toFileName`を消すと呼び出しは`toSpriteModuleFileName`（常に`true`）だけになり、引数`stripLeadingUnderscores`の偽の側が使われなくなる（REQ手順3）。引数をなくして`#toBaseName(canvasName)`とし、先頭の`_`と空白を常に除く（`if`をやめ、`.replace(TRAILING_DOTS_AND_SPACES, '')`の後に`.replace(LEADING_UNDERSCORES_AND_SPACES, '')`を続ける。結果は今の`toSpriteModuleFileName`と同じ）。JSDocの「ファイル名の共通の手順」を「スプライトのJSのファイル名の手順」に直し、`@param stripLeadingUnderscores`を消す。151行の呼び出しを`this.#toBaseName(canvasName)`にする | 5 |
| （連動）定数`LEADING_UNDERSCORES_AND_SPACES`のJSDoc | `DocumentFileIO.js` 57行「（スプライトのファイル名のみで使う）」 | 変える（JSDocのみ） | ファイル名の種類が1つになり「のみ」が比べる相手を失うため、「（スプライトのJSのファイル名で除く）」の趣旨に直す。値は変えない | 5 |
| （連動）定数`SPRITE_MODULE_EXTENSION`・`SPRITE_MODULE_MIME_TYPE`・`DEFAULT_FILE_BASE_NAME`・`OBJECT_URL_REVOKE_DELAY_MS`・`INVALID_FILE_NAME_CHARS`・`TRAILING_DOTS_AND_SPACES` | `DocumentFileIO.js` 18〜54行 | 変えない | `downloadSpriteModule`・`toSpriteModuleFileName`・`#downloadBlob`・`#toBaseName`が使い続ける | — |
| （連動）`DocumentFileIO`の責務定義・クラスJSDoc・`toSpriteModuleFileName`のJSDoc（144行「規則は`toFileName`の1〜3に加え」）・`#downloadBlob`のJSDoc（171行「2つのダウンロード」） | `DocumentFileIO.js` | 変える | 実際に合わせる（作業ファイルは読むだけ、ダウンロードはスプライトのJSだけ。`toSpriteModuleFileName`のJSDocは`toFileName`を参照せず規則を書き下す） | 5 |
| （連動）`toCanvasName`・`FILE_EXTENSION_PATTERN` | `DocumentFileIO.js` 62〜67・154〜168行 | 変えない | 作業ファイルを開く・インポートするとき今までどおり`.ozve.json`・`.json`・`.js`を除く（要件3） | — |
| `#canvas-export` | `index.html` 946行（ボタン） | 消す | 要件2 | 4 |
| 〃 | `CanvasPalette.js` 91・130〜133・178・201・210・212・217・247・331〜337行（JSDoc・フィールド・解決・警告の文言・配線・`render`の`this.#exportButton.disabled`・`#handleExport`） | 消す | 要件2 | 4 |
| `#canvas-export-sprite` | 要素のid | 変えない | 要件2（idは変えなくてよい） | — |
| 〃 | `index.html` 947行の表示名「出力（エンジン用）」・`title` | 変える | 要件2の文言へ | 4 |
| 〃 | `CanvasPalette.js` 92・136行（JSDocの「出力（エンジン用）」） | 変える | 用語 | 4 |
| パレットの`onExport` | `CanvasPalette.js` 71行（typedef）・183行（`@throws`）・186〜193行（受け取り・必須の判定・`Error`の文言・`#actions`）・331〜337行 | 消す | 要件2 | 4 |
| パレットの`onExportSprite` | `CanvasPalette.js` 72・340〜346行のJSDoc | 変える | 用語（「出力（JS）」）。コードは変えない | 4 |
| 〃 | `main.js` 641行 | 変えない | 要件2 | — |
| `DevPanel`の`onExport` | `js/palette/DevPanel.js` 19・95〜99行、`main.js` 1202行 | 変えない | 要件4（`?dev`の「JSONへ変換」は別物） | — |
| 文言「出力（作業ファイル）」 | `CanvasPalette.js` 13行（`writeFailed`） | 変える | 要件2の文言へ | 4 |
| 〃 | `main.js` 590・624行のコメント「出力（作業ファイル・エンジン用）」 | 変える | 「出力（JS）」へ | 4 |
| 〃 | `index.html` 655〜657行のCSSコメント（2ボタンが1行に収まらない理由） | 変える | 要件2（実際に合わせる） | 4 |
| 文言「作業ファイル」 | `CanvasPalette.js` 24行（`readFailed`）・103行（表示の規則のJSDoc） | 変える | 要件2の文言へ（`readFailed`は「作業ファイル（.ozve.json）」の語を残す） | 4 |
| 〃 | `index.html` 949・950行（「開く」「インポート」の`title`） | 変える | 要件2の文言へ | 4 |
| 〃 | `js/check/SpriteCheckPage.js` 14行（`notSprite`の「作業ファイルは表示しません」） | 変えない | 要件5（そのまま） | — |
| 文言「出力（エンジン用）」「エンジン用」 | `SpriteCheckPage.js` 14行（`notSprite`の「「出力（エンジン用）」で書き出した.js」） | 変える | 要件5の文言へ（確認用ページのコードの変更はこれだけ） | 4 |
| 〃 | `CanvasPalette.js` 28・72・92・103・136・340行、`CanvasFileOperations.js`（上の行）、`index.html` 947・949・950行 | 変える | 上の各行 | 4・5 |
| `sprite-check.html` | 全体 | 変えない | 要件5 | — |

### 要件1: 書き出したJSに`source`を入れ直す（`io/SpriteSerializer`）
* **置き場所**：第一案のとおり`SpriteSerializer.serialize(values)`が`DocumentSerializer.serialize(values)`を呼ぶ（Phase 11-06aより前と同じ。コミット`803ecea`で外した1行を戻す形）。
    * 戻り値は`{ format, formatVersion, bounds, elements, source }`（このキー順）。`source`は`DocumentSerializer.serialize(values)`の戻り値そのもの（書き写さない・加工しない）。`values`はアイテムまたは素の図形の配列のまま（素の図形なら`DocumentSerializer`の規則で自動の名前が付く）。
    * `elements`・`bounds`の求め方（見えている図形だけ・複合パスの単位）・`stringify`・`computeShapesBounds`・`computeShapesGeometryBounds`・`checkFormat`（版1〜5を受理）・`SPRITE_FORMAT_VERSION`（5）は変えない。
    * すべて隠れているとき：`elements: []`・`bounds: null`のまま、`source`には隠した図形が`visible: false`のまま入る。図形0個：`source`は`{ format: 'oz-vector-editor', version: 5, shapes: [] }`。
    * 引数を書き換えない（`DocumentSerializer.serialize`は`toJSON`の新しいオブジェクトを作る）。
* **選んだ理由**：(1) スプライトデータのキーを決めるのは書き出し形式の定義（`SpriteSerializer`）の責務で、`edit/CanvasFileOperations`がキー`source`を組み立てると`edit/`へスプライト形式の知識を持ち込む（REQの制約違反）。(2) 作業データの直列化は`DocumentSerializer.serialize`を呼ぶだけで、書き写さない。(3) `DocumentSerializer`のimportは`core/ShapeFactory`・`core/ItemTreeRules`・`core/ItemAttributeRules`だけで`SpriteSerializer`・`DrawElementReader`・`CodeExporter`をimportしないため、`io/SpriteSerializer → io/DocumentSerializer`は循環しない（`io/`内のimport）。
* **import**：`SpriteSerializer.js`に`import { DocumentSerializer } from './DocumentSerializer.js';`を足す（`core/`のimportの前。Phase 11-06aより前の並び）。
* **確認用ページ（`js/check/`）のimportの広がり**：`SpriteCheckInspector → io/SpriteSerializer → io/DocumentSerializer → core/ShapeFactory → shapes/`の図形クラス5つ（`Line`・`Curve`・`Rect`・`Ellipse`・`Path`）と`shapes/ShapeGeometry`・`shapes/ShapeDataValidation`、および`core/ItemAttributeRules`（→`core/ItemTreeRules`・`core/ShapeFactory`）が読み込まれるようになる（今の`core/ItemTreeRules`・`core/ItemStateRules`・`core/GroupTreeRules`・`core/CompoundPathRules`に加えて）。いずれも状態を持たずDOMに触れない（モジュールの先頭でDOMを使わないことを計画時に確かめた）。確認用ページはそれらを呼ばない。Phase 11-06aより前と同じ広がりに戻る。`check/`のimportの記述（`check/`内と`io/SpriteSerializer`のみ）は変わらない。
* **JSDoc**：責務定義（3行以内）に「作業データ`source`」を戻す。`SPRITE_FORMAT_VERSION`の版の履歴の末尾に「版5のまま、`source`（作業データ）を入れ直した（エンジンも利用側も読まない項目を足すだけで、描く処理・`bounds`が変わらないため版を上げない）」を足す（版4のまま外した行は残す）。typedef`SpriteData`に`@property {Object} source 作業データ（`DocumentSerializer.serialize`の戻り値。隠した図形・名前・表示・ロック・フォルダの入れ子・折りたたみ・複合パスを含む）`を`elements`の後に足す。`serialize`のJSDocの「戻り値は`format`・`formatVersion`・`bounds`・`elements`だけで…持たない」を、5つのキーと`source`の中身（隠した図形も含む全部）に直す。`checkFormat`のJSDocの「今までのJSが持つ`source`も見ない」を「`source`も見ない」にする。
* **`CodeExporter.HEADER_COMMENT`**：2行目を` * 既定のexportは、スプライトデータ（format・formatVersion・bounds・elements・source）と、`にする（`asset/sprite/`の2本の先頭と同じ文）。ほかの行・`DRAW_SOURCE`・`toModuleText`・`extractSpriteDataText`は変えない。
* **`FileContentReader`**：コードは変えない。クラスJSDocの判別の表の「（今までのJS）」を「（`source`入りのJS：本アプリが書き出したJS）」、「（新しいJS）」を「（`source`の無いJS：Phase 11-06aから本作業までの間に書き出したJS・ほかが作ったJS）」の趣旨に直すだけ。

### 要件2: 作業ファイルの出力をなくし、ボタンを1つにする
* **`index.html`**（タスク4）：
    * 946行の`<button … id="canvas-export" …>出力（作業ファイル）</button>`の行を消す。
    * 947行を`<button type="button" id="canvas-export-sprite" class="tool-btn" title="エディタで開き直せる作業データ入りのスプライトを、JS（.js）のファイルとしてダウンロードします">出力（JS）</button>`にする（位置は今の行のまま。「＋ 新規作成」の次の行）。
    * 「開く」の`title`：`本アプリで出力したJS（.js）、または作業ファイル（.ozve.json）を新しいキャンバスとして開きます`。
    * 「インポート」の`title`：`本アプリで出力したJS（.js）、または作業ファイル（.ozve.json）の図形を、開いているキャンバスへ追加します`。
    * `accept`（952・953行）は変えない。
    * 655〜657行のCSSコメントを次の趣旨にする：「キャンバスパレットのファイル操作の行（開く・インポートの2ボタンを横並び）。パレットの内側は216px（幅240px−余白24px）。文字13px×(2+5)字＋余白・枠20px＋間隔4pxで約115pxのため1行に収まる。出力（JS）のボタンはこの行に入れず、今までの出力のボタンの位置に1行で置く（並びの組み替えはUI調整のPhaseで行う）」。CSSの規則は変えない。
* **`CanvasPalette.js`**（タスク4）：
    * `onExport`をなくす：typedef`CanvasPaletteActions`の`onExport`、コンストラクタの分割代入・必須の判定・`Error`の文言（`onOpen / onCreate / onRename / onDelete / onExportSprite / onOpenFile / onImportFile には関数を指定してください。`）・`#actions`、`@throws`のJSDoc。
    * `#canvas-export`をなくす：フィールド`#exportButton`、`querySelector('#canvas-export')`、要素の欠けの判定、`console.warn`の要素の一覧の文言（`#canvas-export / `を除く）、`addEventListener`、`#handleExport`、`render`の`this.#exportButton.disabled`、コンストラクタのJSDocの要素の一覧、クラスJSDoc「■ 操作」の91行。
    * 文言（`ISSUE_MESSAGES`・`FILE_NOTICE_MESSAGES`。この文字列をそのまま使う）：
        * `writeFailed`：`保存に失敗しました。最新の変更は保存されていない可能性があります。「出力（JS）」でファイルに残せます。`
        * `readFailed`：`` `${notice.fileName ?? ''} を読み込めませんでした。本アプリで出力したJS（.js）、または作業ファイル（.ozve.json）か確認してください。` ``
        * `exportFailed`：行ごと消す。
        * `spriteExportFailed`：`JS（.js）の出力に失敗しました。`
    * typedef`FileNotice`の`kind`から`'exportFailed'`を消す（`CanvasFileOperations.js`の同じtypedefはタスク5で揃える。タスク4の終わりから5の終わりまでの間だけ2つの定義が食い違う）。
    * JSDocの用語：「出力（エンジン用）」→「出力（JS）」（72・92・103・136・340行）。103行「出力（作業ファイル）・出力（エンジン用）・インポートを`disabled`にする」→「出力（JS）・インポートを`disabled`にする」。責務定義（1〜3行）は変えなくてよい（「ファイル操作の呼び出し」のまま正しい）。
* **`main.js`**（タスク4）：640行の`onExport: () => canvasFileOperations.exportCanvas(),`を消す。590・624行のコメントの「出力（作業ファイル・エンジン用）」を「出力（JS）」にする。ほかは変えない。
* **`SpriteCheckPage.js`**（タスク4）：`FAILURE_MESSAGES.notSprite`を`本アプリが出力したスプライトのJSではありません（JSONのファイル・作業ファイルは表示しません。「出力（JS）」で書き出した.jsを選んでください）。`にする。ほかは変えない（JSDocにも直す所は無い）。
* **`CanvasFileOperations.js`**（タスク5）：
    * `exportCanvas`を消す。typedef`FileNotice`の`kind`から`'exportFailed'`を消す。
    * `#fileIO`のJSDoc（117〜118行）を`downloadSpriteModule`・`readText`・`getFileName`・`toCanvasName`のみにする。コンストラクタの`deps.fileIO`の説明を「ファイルの読み取りとスプライトのJSのダウンロード（`DocumentFileIO`）」の趣旨にする。
    * 責務定義（3行以内）を「作業データファイル・スプライトを開く・インポートする手順と、スプライトの出力（出力（JS））の組み立て（…）と、キャンバスパレットの表示同期用の状態・変更通知の提供を担う。DOMに触れない。」の趣旨に直す。
    * クラスJSDoc：37行の「出力（作業ファイル・エンジン用）」→「出力（JS）」。「■ 操作と受理条件」の出力（作業ファイル）の行を消し、出力（エンジン用）の行を「出力（JS）：操作の開始時点（…）の`getState()`（合成後）の`loading`・`busy`が偽（`'unavailable'`でも受理）。」にする（「同上」の参照先が消えるため書き下す）。「■ 出力（作業ファイル）」の節（48〜51行）を消す。「■ 出力（エンジン用）」→「■ 出力（JS）」。97行「出力（2種）は受理時」→「出力（JS）は受理時」。106行「`exportCanvas`・`exportSprite`は例外を投げない」→「`exportSprite`は例外を投げない」。
    * `exportSprite`のJSDoc（219行）「出力（エンジン用）」→「出力（JS）」。`console.warn`（241行）を`'CanvasFileOperations: 出力（JS）に失敗しました'`にする。手順・受理条件・通知・戻り値は変えない。
    * importの`DocumentSerializer`は`importFile`（`DocumentSerializer.serialize(result.items)`）が使うため残す。
* **`DocumentFileIO.js`**（タスク5）：
    * `downloadText`・`toFileName`・定数`FILE_EXTENSION`・`FILE_MIME_TYPE`を消す（2つの定数はほかに使う所が無い）。
    * `#toBaseName`の引数`stripLeadingUnderscores`をなくす（呼び出しが`toSpriteModuleFileName`の`true`だけになるため）：`#toBaseName(canvasName)`とし、`let base … if (stripLeadingUnderscores) { … }`をやめて、`const base = source.replace(INVALID_FILE_NAME_CHARS, '_').trim().replace(TRAILING_DOTS_AND_SPACES, '').replace(LEADING_UNDERSCORES_AND_SPACES, '');`の1つの式にする（手順の順は今と同じで、結果は今の`toSpriteModuleFileName`と同じ）。`toSpriteModuleFileName`の呼び出しを`this.#toBaseName(canvasName) + SPRITE_MODULE_EXTENSION`にする。JSDocは「キャンバス名からスプライトのJSのファイル名の拡張子を除いた部分を求める（スプライトのJSのファイル名の手順）」の趣旨にし、`@param stripLeadingUnderscores`を消す（`@param canvasName`・`@returns`は今のまま）。
    * 定数`LEADING_UNDERSCORES_AND_SPACES`のJSDocの「（スプライトのファイル名のみで使う）」を「（スプライトのJSのファイル名で除く）」の趣旨にする（値は変えない）。
    * `downloadSpriteModule`・`readText`・`getFileName`・`toCanvasName`・`#downloadBlob`のコードと、残りの定数（`SPRITE_MODULE_EXTENSION`・`SPRITE_MODULE_MIME_TYPE`・`DEFAULT_FILE_BASE_NAME`・`OBJECT_URL_REVOKE_DELAY_MS`・`INVALID_FILE_NAME_CHARS`・`TRAILING_DOTS_AND_SPACES`・`FILE_EXTENSION_PATTERN`）は変えない。
    * 責務定義を「作業データファイル・スプライトのJSのブラウザ内での読み取り（Fileの読み取り）と、スプライトのJSのダウンロード（Blob）、ファイル名とキャンバス名の変換を担う。中身は解釈しない（文字列として受け渡す）。」の趣旨にする（3行以内）。
    * クラスJSDoc：作業データファイルは「開く・インポートで読み取るだけで、本アプリは書き出さない（既定の拡張子`.ozve.json`。従来の`.json`も読む）」とし、拡張子・MIMEタイプの唯一の定義箇所の記述をスプライトのJS（`.js`・`text/javascript`）と、開くときに除く拡張子（`.ozve.json`・`.json`・`.js`）に合わせる。
    * `toSpriteModuleFileName`のJSDocの規則を書き下す：「1. `\ / : * ? " < > |`と制御文字を`_`へ置換する。2. 前後の空白を除き、末尾のピリオドと空白を除く。3. 先頭の`_`と空白をすべて除く（組み立て用のJSは名前の頭に`_`を付け、パーツのJSは付けないため）。4. 結果が空なら既定の名前`無題`とする（連番は付けない）。5. 末尾に`.js`を付ける。開くときは`toCanvasName`が末尾の`.js`を1回だけ除くため、先頭の`_`・空白・使えない文字・末尾のピリオドを含まない名前は往復で変わらない（例：`a.json` → `a.json.js` → `a.json`）。」の趣旨（`toFileName`を参照しない）。
    * `#downloadBlob`のJSDocの「2つのダウンロード（作業データファイル・スプライトのJS）の共通の手順」を「スプライトのJSのダウンロードの手順」にする。
* **残すもの**：`exportSprite`の名前、`spriteExportFailed`の種類名、`#canvas-export-sprite`のid、`onExportSprite`の名前、ファイル選択の`accept`、`?dev`の`DevPanel`。

### 要件3: 開く・インポートは今までどおり
* コードは変えない（`FileContentReader`・`DrawElementReader`・`DocumentSerializer`・`CodeExporter.extractSpriteDataText`・`CanvasFileOperations.openFile`／`importFile`・`CanvasLibrary`・`ShapeInserter`）。
* `source`入りのJS：`FileContentReader`が`source`だけを`DocumentSerializer.deserialize`へ渡し、フォルダ・名前・隠した図形・表示・ロック・複合パス・閉じたフォルダ・矩形・曲線の通る点と角まで全部戻る（作業ファイルと同じ経路）。
* `source`の無いJS：今までどおり`elements`から組み立てる。作業ファイル：今までどおり。
* `source`の無いJS・作業ファイルを開いて出力（JS）すると、`model.getItems()`から`source`が作られるため`source`入りのJSになる。
* ファイル名の規則は今のまま（`toSpriteModuleFileName`・`toCanvasName`）。

### 要件4・5: 変えないもの・確認用ページ
* 自動保存・切り替え・コピー・複製・取り消し・`?dev`・`asset/`は変えない。
* 確認用ページはコードを変えない（`notSprite`の文言だけ）。書き出したJSは`checkFormat`で受理され`draw`で描かれ（隠した図形は`elements`に無い）、`SpriteCheckInspector.summarize`が`source.version`（5）を返す。`source`の無いJSは今までどおり「なし」。

### 要件6: 直すテストの一覧（これ以外の既存のテストの値・題は変えない）
計画時に、コミット`b8f1034`の写しへ要件1の変更だけを当てて`node --test`を実行し、落ちるテスト（27件）と、落ちないが`source`の経路へ黙って切り替わるテストを確かめた（`FileContentReader`の`source`の分岐を印付きの例外に替えた写しとの比較）。下の表はその結果に基づく。

| ファイル | テスト（題） | 理由 | 直し方 | タスク |
| --- | --- | --- | --- | --- |
| `test/io/SpriteRoundTrip.test.js` | 補助関数`exportAndRead`と、それを使う「図形の種類 × 変換」「組み立てた図形の種類と値」「組み立てた図形の編集」の全テスト | `source`の無いJSの組み立てを確かめるテストだが、要件1の後は書き出しに`source`が入り、`source`の経路へ黙って切り替わる（7件は落ち、ほかは観点を失ったまま合格する） | `exportAndRead`で、書き出しの戻り値`full`から`source`のキーを除いたもの（`const { source: omitted, ...data } = full;`。キーがあっても無くても同じ結果）をJSのテキストにして読み、`{ full, data, text, sprite, result }`を返す。`assertFullRoundTrip`の「書き出し直したキーの並び」は`Object.keys(again)`と`Object.keys(full)`（取り除く前の書き出し）を比べる（変数名`exported`は関数の中で使われているため使わない）。ほかの期待値は変えない | 1 |
| 〃 | 「書き出し・テキスト化・読み込み・組み立てが、引数を書き換えない」 | 読み込みが`source`の経路だけになり、組み立ての経路の観点を失う | 今の読み込み（全部の`data`のテキスト）に加え、`source`を除いたデータのテキストも`FileContentReader.deserializeFromText`で読み、`ok`と、`data`・`shapes`が書き換わらないことを確かめる | 1 |
| 〃 | 「書き出したJSのテキストに"source"・"id"・"name"が無い（idや名前を持つ図形でも）」 | 要件1で`source`（`id`・`name`を含む）が入る | 題を「書き出したJSのelementsに"id"・"name"が無く、idと名前はsourceにだけ入る（idや名前を持つ図形でも）」の趣旨にし、`JSON.stringify(data.elements)`に`"id"`・`"name"`が無いこと、`data.source`がアイテムの名前（`名前-0`等）を持つことを確かめる | 2 |
| 〃 | 先頭の責務定義 | 「（`source`なし）」が書き出しの説明として誤りになる | 「図形を書き出したスプライトのJSから`source`を取り除いたもの（`source`の無いJS）から…」の趣旨に直す | 1 |
| `test/edit/CompoundPath.flow.test.js` | 「書き出し → JSのテキスト → 開くで複合パスのフォルダに戻る」 | `source`の無いJSの`compoundPath`の組み立てを確かめていたが、`source`の経路へ黙って切り替わる | `spriteData`の確かめ（`formatVersion`・`compoundPath`）はそのまま。JSのテキストは`spriteData`から`source`のキーを除いたもので作る（以降の期待値は変えない） | 1 |
| 〃 | 「版4のJS（compoundPathを含まない）が今までどおり開ける」 | `source`入りになると`source`からフォルダが戻り、`items.every(kind === 'shape')`が落ちる（版4の`source`の無いJSを表すテスト） | 書き出しから`source`のキーを除いてから`formatVersion: 4`にする | 1 |
| `test/edit/CanvasFileOperations.elements.test.js` | 補助関数`spriteOf`と、`exportedJs()`で`source`の無いJSを作っていた開く・インポート・編集のテスト（「新しいJSを開く」の2件、「新しいJSのインポート」、「一部が読めない」、「すべて読めない」「elementsが配列でない」「空」（`spriteOf`経由）、「作業ファイルの出力→開くで同じ図形が戻る」の入力、「2本の直線の結合」「色の変更」「直線／曲線の切り替え」） | 同上（`spriteOf`は`SpriteSerializer.serialize([])`の`source`で図形0個として読まれる。`exportedJs()`は出力（JS）を通すため`source`入りになる） | 補助関数`withoutSource(data)`（`source`のキーを除いた浅い写し）と`sourcelessJs()`（`jsOf(withoutSource(SpriteSerializer.serialize(sourceItems())))`。本作業の前は`exportedJs()`と同じテキスト）を足す。`spriteOf`は`withoutSource(SpriteSerializer.serialize([]))`に`elements`を重ねる。開く・インポート・編集のテストの入力を`sourcelessJs()`へ、「一部が読めない」の`data`を`withoutSource(SpriteSerializer.serialize(sourceItems()))`へ替える。`exportedJs()`（出力（JS）を通す）は残し、下の3件だけが使う | 1 |
| 〃 | 「出力（エンジン用）のテキストにsource・名前・フォルダ・隠した図形が無い」（とそれを囲む`describe('CanvasFileOperations: 新しいJS（sourceなし）の出力')`の題） | 要件1で`source`が入る | 題を「出力（JS）のテキストはsource入りで、elementsには名前・フォルダ・隠した図形が無い」の趣旨にし、`describe`の題を「CanvasFileOperations: 出力（JS）の中身」の趣旨にする（中のテストはこの1件だけで、題の「sourceなし」が誤りになるため）。`exportedJs()`から`CodeExporter.extractSpriteDataText`で取り出して`JSON.parse`したデータで、`source`のキーがあり`DocumentSerializer.serialize(sourceItems())`の`shapes`と同じ並び・名前を持つこと（`id`は比べない）、`JSON.stringify({ bounds, elements })`に`"id"`・名前（`フォルダF`等）・`"children"`・`"group"`・隠した図形の色`#bb0003`が無く、ロックした図形の色`#0000cc`があることを確かめる | 2 |
| 〃 | 「もう一度のエンジン用の出力が同じ見た目（描画要素・外枠が同じ）」 | 出力し直したテキストに`source`が入り、元のテキストと一致しなくなる | 題を「組み立てた図形の出力（JS）が同じ見た目（描画要素・外枠が同じ）で、sourceが入る」の趣旨にする。入力は`sourcelessJs()`。出力し直したテキストのデータの`elements`・`bounds`が`sourcelessJs()`のデータのものと等しく、`source`が`DocumentSerializer.serialize(first.model.getItems())`と等しいことを確かめる | 2 |
| 〃 | 「今までのJS（source入り）を開いて書き出し直すとsourceが無く、フォルダ・名前は戻っていた」 | 書き出し直したJSにも`source`が入る | 題を「source入りのJSを開いて書き出し直してもsource入りで、フォルダ・名前・隠した図形が戻る」の趣旨にする。開いた結果の確かめ（フォルダ・名前・隠した図形・通知なし）はそのまま。書き出し直したデータの`source`の`shapes`が`shapesJson(opened)`と同じJSON、`elements`・`bounds`が`sourcelessJs()`のデータのものと等しいことを確かめる（`rewritten === exportedJs()`の比較はやめる） | 2 |
| 〃 | 「作業ファイルの出力→開くで同じ図形が戻る」 | `exportCanvas`を消す | 題を「組み立てた図形を出力（JS）→開くで同じ図形が戻る」の趣旨にし、`first.ops.exportSprite()`のテキストを`name: 'w.js'`で開く（期待値は同じ） | 5 |
| 〃 | 偽物`fileIO`の`downloadText` | `downloadText`を消す | 偽物から消す | 5 |
| 〃 | 先頭の責務定義 | 出力の観点が変わる | 「`source`の無いJS（Phase 11-06aから本作業までの間に書き出したJS・ほかが作ったJS）の開く・インポートと、組み立てた図形の出力（JS）・編集が…」の趣旨に直す | 2 |
| `test/io/SpriteSerializer.test.js` | 「キーの順と識別子・版を持ち、最上位にversionを持たない」 | キーが5つになる | `Object.keys(data)`を`['format', 'formatVersion', 'bounds', 'elements', 'source']`にし、`Object.hasOwn(data, 'source')`が偽の確かめを`assert.deepEqual(data.source, work)`（`work`＝同じ入力の`DocumentSerializer.serialize`）に替える。`work.version`・`work.format`の確かめは残す | 2 |
| 〃 | 「図形0個は elements: []・bounds: null」 | 同上 | 題を「図形0個は elements: []・bounds: null・sourceは図形0個の作業データ」にし、`source`が無い確かめを`assert.deepEqual(data.source, { format: 'oz-vector-editor', version: 5, shapes: [] })`に替える | 2 |
| 〃 | 先頭の責務定義 | `source`の組み立てが対象に戻る | 「描画要素・外枠・`source`・JSON文字列化」の趣旨に直す | 2 |
| `test/io/SpriteSerializer.items.test.js` | 「elements・boundsが本作業の前の値（文字どおりの期待値）と一致する」 | キーの並びの確かめが4つ | キーの並びを5つにする（`elements`・`bounds`の文字どおりの期待値は変えない） | 2 |
| 〃 | 「formatVersionが5で、sourceのキーが無く、作業データは版5で全部の図形を持つ」 | `source`が入る | 題を「formatVersionが5で、sourceがDocumentSerializer.serialize(items)と同じ（版5で全部の図形を持つ）」にし、`assert.deepEqual(data.source, DocumentSerializer.serialize(items))`・`data.source.version === 5`・`DocumentSerializer.deserialize(data.source).shapes.length === 6`を確かめる | 2 |
| 〃 | 先頭の責務定義 | 同上 | 「書き出し（elements・bounds・source）」に直す | 2 |
| `test/io/SpriteSerializer.visibility.test.js` | 「版は5で、キーはformat・formatVersion・bounds・elementsだけ（sourceのキーが無い）」 | 同上 | 題を「版は5で、キーはformat・formatVersion・bounds・elements・source（この順）」にし、キーを5つ・`data.source.version === 5`を確かめる | 2 |
| 〃 | 「書き出したデータ・JSのテキストに、source・名前・フォルダ・ロック・隠した図形の情報が無い」 | `source`にそれらが入る | 題を「書き出したelements・boundsに名前・フォルダ・ロック・隠した図形の情報が無く、それらはsourceにだけ入る」の趣旨にする。今の語・色の確かめを`JSON.stringify({ bounds: data.bounds, elements: data.elements })`に対して行い（`#333333`は有る）、`data.source`の文字列に`名前ほげ`・`"locked": true`の図形・`"visible": false`・`"children"`・隠した図形の色（`#111111`・`#222222`・`#444444`）があることを確かめる。JSのテキストを取り出して`JSON.parse`したものが`data`と等しいことも確かめる | 2 |
| 〃 | 「すべて隠れたときのJSのテキストは、図形0個の書き出しと同じ」 | `source`に隠した図形が入り、テキストが一致しなくなる | 題を「すべて隠れたときのelements・boundsは図形0個の書き出しと同じで、sourceには隠した図形が入る」の趣旨にし、`elements`・`bounds`を図形0個の書き出しと比べ、`data.source`が`DocumentSerializer.serialize(items)`と等しいことを確かめる | 2 |
| 〃 | 先頭の責務定義 | 同上 | 「隠れた図形を`elements`・`bounds`から外し、`source`には全部を残すこと」の趣旨に直す（Phase 11-06aより前の文） | 2 |
| `test/io/SpriteSerializer.compound.test.js` | 「普通のフォルダの中の図形は今までどおり図形ごとの要素」 | 145行の`deepEqual(plain, serialize([s(a), s(b)]))`が、`source`（フォルダの有無で違う）で落ちる | 両方から`source`のキーを除いたもの同士を比べ、それぞれの`source`が入力の`DocumentSerializer.serialize`と等しいことを確かめる | 2 |
| `test/io/CodeExporter.test.js` | 「既定のexportからdrawを除いたものがスプライトデータのJSONと同じ」 | キーの並びの確かめが4つ | `Object.keys(rest)`を5つにする | 2 |
| `test/edit/TransformInputEditor.test.js` | 「保存・書き出し：変形した図形が作業データで往復し、書き出しの形が今のまま」 | 同上 | 並べ替えたキーに`'source'`を足し（`['bounds', 'elements', 'format', 'formatVersion', 'source']`）、`assert.deepEqual(sprite.source, work)`を足す。ほかは変えない | 2 |
| `test/edit/CanvasFileOperations.export.test.js` | `describe('CanvasFileOperations.exportCanvas')`の5件 | `exportCanvas`を消す | 5件を消す。代わりに`exportSprite`の`describe`へ「出力は1つ：exportCanvasは無い」（`typeof ops.exportCanvas === 'undefined'`）を足す | 5 |
| 〃 | 偽物`fileIO`の`downloadText`・先頭の責務定義 | 同上 | 偽物から消す。責務定義を「出力（JS）：exportSprite の手順（…）」に直す | 5 |
| `test/edit/CanvasFileOperations.items.test.js` | 「出力（作業ファイル）→開く」「出力（作業ファイル）→インポート」「インポートの取り消し」 | `exportCanvas`を消す（観点：作業データの往復＝入れ子・名前・表示・ロック） | 前の2件は、出力（JS）のテキスト（`h.ops.exportSprite()`の`downloads[0].text`・名前`n.js`）と作業ファイルのテキスト（`DocumentSerializer.serializeToString(h.model.getItems())`・名前`n.json`）の2つで同じ期待を確かめる形にし、題を「出力（JS）・作業ファイル→開く: …」「出力（JS）・作業ファイル→インポート: …」の趣旨にする。「インポートの取り消し」は入力を出力（JS）のテキストに替える。期待値は変えない | 5 |
| 〃 | 偽物`fileIO`の`downloadText` | 同上 | 偽物から消す | 5 |
| `test/edit/CanvasFileOperations.test.js` | 偽物`fileIO`の`downloadText`（57行） | 同上 | 偽物から消す（テストは変えない） | 5 |
| `test/io/DocumentFileIO.test.js` | `describe('DocumentFileIO.toFileName（作業データファイル）')`の6件 | `toFileName`を消す | 消す。共通の手順の観点（使えない文字の全部と制御文字・末尾のピリオドと空白の並び・空白とピリオドだけの名前・`null`）は`toSpriteModuleFileName`の`describe`へ足す（期待値は`.js`の形：`'a\\b/c:d*e?f"g<h>i|j'`→`a_b_c_d_e_f_g_h_i_j.js`、`'a\u0001b'`→`a_b.js`、`'ship. . '`→`ship.js`、`'  ..'`→`無題.js`、`null`→`無題.js`） | 5 |
| 〃 | `describe('DocumentFileIO の往復（toFileName → toCanvasName）')` | 同上 | 題を「DocumentFileIO の往復（toSpriteModuleFileName → toCanvasName）」にし、`['a', 'a.ozve', 'a.json', 'a.ozve.json', 'a.js']`の往復で名前が変わらないこと、`toSpriteModuleFileName('a.json') === 'a.json.js'`等を確かめる。「従来のship.jsonはshipとして読める」は残す | 5 |
| 〃 | 先頭の責務定義 | 同上 | 「ファイル名とキャンバス名の変換規則（スプライトのJSの書き出しと、作業データファイル・スプライトのJSを開くとき）」の趣旨に直す | 5 |
### 要件6: 変えないテストの一覧（確かめて合格のまま・観点が保たれるもの）
REQ手順2の対象の語（`source`、`SpriteSerializer.serialize`、`exportCanvas`・`exportSprite`、`exportFailed`・`spriteExportFailed`、`downloadText`、`#canvas-export`・`#canvas-export-sprite`、`onExport`・`onExportSprite`、「出力（作業ファイル）」「出力（エンジン用）」「作業ファイル」「エンジン用」）と、指摘で加えた`toFileName`・`FILE_EXTENSION`・`FILE_MIME_TYPE`で`test/`を検索し、上の「直すテストの一覧」に無い箇所をすべてここに挙げる。
* **確かめ方**（計画の修正時に再実施）：コミット`b8f1034`の写しに要件1（`serialize`の戻り値の`elements`の後に`source: DocumentSerializer.serialize(values)`）だけを当てて`node --test`を実行すると、落ちるのは「直すテストの一覧」のタスク1・2の27件だけ（4199件中）。さらに`FileContentReader`の`source`の分岐を印付きの例外に替えた写し同士（要件1の有無）を比べると、要件1で黙って`source`の経路へ切り替わるのは`SpriteRoundTrip.test.js`・`CanvasFileOperations.elements.test.js`・`CompoundPath.flow.test.js`の23件だけで、すべて「直すテストの一覧」のタスク1の行に入っている。下の表のテストはどちらにも入らない（値も観点も変わらない）。
* `#canvas-export`・`#canvas-export-sprite`・`onExport`・`onExportSprite`・「出力（JS）」は、今の`test/`には現れない（パレットのテストはタスク4で新しく作る）。`exportCanvas`・`downloadText`・`exportFailed`（`spriteExportFailed`を除く）・「出力（作業ファイル）」・「作業ファイル」・「エンジン用」・`toFileName`が現れる箇所は、すべて「直すテストの一覧」の行に入っている。

| ファイル | 箇所 | 理由（`source`が入っても値・観点が変わらない訳） |
| --- | --- | --- |
| `test/io/SpriteSerializer.test.js` | 直す2件（55行「キーの順…」・135行「図形0個は…」）以外の全テスト（`serialize`の79か所の残り：描画要素・外枠・作業データ・JSON・独立性・`checkFormat`・パス・版2の`fillColor`・線なしの外枠・版3・角の点・区間の切り替え・弧の結合・`createTransformed`・回した楕円） | `elements`・`bounds`・要素のキーだけを見る。199〜205行「stringifyの結果…」は同じ`data`の`stringify`と`JSON.parse`を比べ、先頭も`{\n  "format"`のまま。207〜224行「戻り値を書き換えても…」は`elements`だけを書き換えて図形の`toJSON()`の不変を見る（`source`を書き換えても図形が変わらないことは新しい`SpriteSerializer.source.test.js`で足す）。227〜269行の`checkFormat`は`source`を見ない（`{ ...base, formatVersion }`等の写しも同じ）。193・368・623〜640・762・1003行の`source`は作業データ・元の図形の変数名で、スプライトデータの`source`ではない |
| `test/io/SpriteSerializer.items.test.js` | 33行の補助関数`withSource`、104〜130行（`elements`・`bounds`）、149〜175行、177〜195行「改行・;・…JS書き出しを通して元に戻る」 | 104〜130行は`elements`・`bounds`だけ。149〜168行は`DocumentSerializer`と`elements`だけ。170〜175行は引数の`JSON.stringify`の不変（`DocumentSerializer.serialize`も引数を書き換えない）。`withSource`は書き出しの`source`を同じ値（`DocumentSerializer.serialize(values)`）で上書きするだけで、177行のテストは同じ`data`のJSON同士を比べる |
| `test/io/SpriteSerializer.visibility.test.js` | 直す3件（115・163・183行）と責務定義以外（66〜113・123〜161・188〜195行） | `elements`・`bounds`・`DocumentSerializer.serialize`だけを見るか、147行の`{ ...serialize(items), source: DocumentSerializer.serialize(items) }`（同じ値で上書き）。104行「すべて隠れていると…」は`elements`・`bounds`同士を比べ、作業データは`DocumentSerializer`で別に見る |
| `test/io/SpriteSerializer.compound.test.js` | 直す1件（140行）以外（57〜139・148〜189行） | `elements`・`bounds`・要素のキー・`checkFormat`だけを見る |
| `test/io/CodeExporter.test.js` | 直す1件（127行）以外（`serialize`の19か所の残り：98行`assertSameAsEditor`・108行`dataWithElements`、114〜125・139〜147行、見た目の一致・塗りの規則・図形0個・埋め込み・`extractSpriteDataText`・曲線・角の点・`rotation`） | 描画の記録（`draw`は`spriteData.elements`だけを描き、`source`を読まない）か、同じ`data`の`toModuleText`から取り出した値と`stringify`の値を比べる（両方に同じ`source`が入る。`source`の中の`strokeColor`の`;`・改行・U+2028等も`stringify`の字下げのJSONのまま取り出せることを修正時の写しで確かめた）。114行「import文を含まない」・120行「既定のexportのみ」はテキストの形だけ。510行は書き出しの`source`を同じ値で上書きする |
| `test/io/CodeExporter.compound.test.js` | 75行（補助関数`recordExported`）・289行（版1〜4のデータ）・301〜307行（版5の既定のexportからdrawを除いたもの） | 75・289行は描画の記録だけ（`elements`を差し替えた写し・`formatVersion`を書き換えた写し）。301〜307行は既定のexportから`draw`を除いたものと同じ`data`の`stringify`を比べ、両方に同じ`source`（図形0個の作業データ）が入る |
| `test/io/CodeExporter.assembly.test.js` | 137〜140行 | 書き出したJSを動的importして、描画の記録と`elements`だけを比べる（JSは`import`文を含まないまま。`source`は描かない） |
| `test/io/DocumentSerializer.collapsed.test.js` | 148〜152行 | 閉じた／開いたフォルダの書き出しの`elements`・`bounds`だけを比べる（`source`は`collapsed`で違うが比べていない。作業データは`DocumentSerializer.serialize`で別に見る） |
| `test/io/FileContentReader.test.js` | 78行の`withSource`とそれを使うテスト（112〜190・211〜231・272〜299・357〜455行）、244〜257行（`delete d.source`で`source`の無いJS）、260行（`formatVersion`だけ）、480行`makeSpriteData`（`source`を入れ子の作業データに差し替え）と484〜512行 | `withSource`は同じ値で上書き、`makeSpriteData`は`source`を別の作業データで上書きするため、書き出しの`source`に依らない。244行は`source`のキーを消すため、要件1の後も`elements`から組み立てる |
| `test/io/FileContentReader.elements.test.js` | 31〜35行`spriteWithoutSource`（`stringify`の写しから`delete data.source`）とそれを使う組み立て・読み飛ばしのテスト（129〜283行）、69行`withSource`と285〜338行、142行（書き出し直しの`elements`・`bounds`だけ） | `spriteWithoutSource`は本作業の前から`source`のキーがあっても無くても同じ結果になる取り除き方。`withSource`は同じ値で上書き |
| `test/io/DrawElementReader.compound.test.js` | 73〜80行`exportModule`（`delete data.source`）とそれを使うテスト、249行（書き出し直しの`elements`・`bounds`だけ） | 同上 |
| `test/io/SpriteRoundTrip.test.js` | 422・443・467行（`SpriteSerializer.serialize(...).bounds`で許容誤差を決める） | `bounds`だけ（そのほかの`serialize`・`exportAndRead`は「直すテストの一覧」） |
| `test/check/SpriteCheckInspector.test.js` | 21行`makeSpriteData`とそれを使う`parseText`・`inspectModuleExport`・`summarize`のテスト（47〜95・118〜148行）、34行`makeSpriteDataWithSource`と97〜116行、119行（図形0個） | `parseText`・`inspectModuleExport`は`source`を見ない。`makeSpriteData`は要件1の後`source`入りになるが、118〜129行は`source`のキーを除いた写し・`source`を壊した写しで`sourceVersion`が`null`になることを見るため観点は保たれる（今までは元から無いキーを除いていた）。`makeSpriteDataWithSource`は同じ値で上書き。119行は`bounds`・要素数だけ。書き出しそのもので`5`が出ることはタスク3で1件足す |
| `test/edit/CanvasFileOperations.export.test.js` | `describe('CanvasFileOperations.exportSprite')`の11件（139〜232行。184・193行は`spriteExportFailed`） | 140行は期待値も同じ`SpriteSerializer.serialize(shapes)`から`toModuleText`で作るため、両方に同じ`source`が入る（偽物の`model.getItems()`は`toItems(shapes)`で、素の図形と同じ自動の名前になる）。176行は取り出した`bounds`だけ。184・193行は通知の種類名`spriteExportFailed`（変えない）と`fileNotice`だけを見る（文言はパレット側）。184行の`shapes: [{}]`は`elements`の組み立てで先に例外になるため失敗のまま。ほかは受理条件・呼び出しの回数・図形の不変だけ。タスク5で同じファイルの`exportCanvas`の`describe`・偽物の`downloadText`・責務定義を直すが（直す一覧）、この11件は変えない |
| `test/edit/CanvasFileOperations.items.test.js` | 60行の`withSource`、196〜212行「今までのJS（source入り）→開く・インポートも同じ」 | 199行の`exportSprite()`はダウンロードの回数だけを見て、開く・インポートの入力は`withSource`（同じ値で上書き）のテキストで、もとから`source`の経路 |
| `test/edit/CanvasFileOperations.test.js` | 312〜329行の補助関数（`source.shapes`の差し替え・`withSource`）と、それを使う「開く（スプライトのJS）」「インポート（スプライトのJS）」（355〜469行） | 同じ値で上書き、または`source.shapes`を差し替えるため、もとから`source`の経路で、書き出しの`source`に依らない（57行の偽物の`downloadText`だけ直す一覧） |
| `test/edit/GroupEditor.flow.test.js` | 129〜140行、444行 | 129〜140行は`elements`・`bounds`だけを比べる（作業データは`DocumentSerializer`で別に見る）。444行は同じ値で上書き |
| `test/edit/VisibilityAndLock.flow.test.js` | 460・473・480・508行 | `elements`・`bounds`だけを見る（作業データは`DocumentSerializer.serialize`で別に見る） |
| `test/edit/FolderDragTargetCopy.flow.test.js` | 386・394行 | 描き込む先を変える前後で、同じモデルの`serialize`の`stringify`を比べる。`source`は`DocumentSerializer.serialize(model.getItems())`そのもので、同じテストが作業データ（`json(model)`）も前後同じことを確かめている（描き込む先は作業データに入らない）ため、`source`を含めても前後同じ |
| `test/edit/InsertTarget.flow.test.js` | 326・335行 | 同上（334行で作業データが前後同じことを確かめている） |
| `test/edit/ShapeExtentReader.test.js` | 37・45・69行 | `bounds`だけ |
| `test/edit/ShapeOrderEditor.test.js` | 202行 | `elements`だけ |
| `test/io/DocumentFileIO.test.js` | `describe('DocumentFileIO.toSpriteModuleFileName')`の6件（47〜77行）、`describe('DocumentFileIO.toCanvasName')`の7件（79〜113行）、126〜128行「従来のship.jsonはshipとして読める」 | `#toBaseName`の引数をなくしても、スプライトのJSのファイル名の手順（置換→前後の空白→末尾のピリオドと空白→先頭の`_`と空白→空なら`無題`）の順と結果は今と同じ。`toCanvasName`は変えない。計画の修正時に、写しで`#toBaseName`の引数をなくして`node --test`を実行し、この14件が合格のままで、落ちるのは消す`toFileName`の「先頭の_は除かない」だけであることを確かめた（その`describe`はタスク5で消す） |
| `test/core/ItemTreeRules.test.js`・`test/edit/ShapeInserter.insertTarget.test.js`・`test/shapes/PathJoinRules.test.js`・`test/shapes/PathVertexRules.locate.test.js`・`test/io/DocumentSerializer.roundtrip.test.js` | 語`source`が出る箇所 | 元の図形・元のモデルの変数名・引数名で、スプライトデータの`source`ではない |

### 要件6: 足すテスト
| 観点 | どこで | タスク |
| --- | --- | --- |
| 書き出したデータのキーと順（5つ） | 既存の`SpriteSerializer.test.js`「キーの順…」（直したもの）と、新しい`SpriteSerializer.source.test.js`（入れ子のアイテムで） | 2・3 |
| `source`が`DocumentSerializer.serialize`の戻り値と一致（隠した図形・名前・ロック・フォルダ・折りたたみ・複合パス） | 新規`test/io/SpriteSerializer.source.test.js` | 3 |
| すべて隠れたとき・図形0個のときの`source` | 新規`SpriteSerializer.source.test.js`（ほかに既存の`SpriteSerializer.test.js`の図形0個・`visibility.test.js`のすべて隠れた、を直したもの） | 2・3 |
| `elements`・`bounds`が今までと同じ値 | 既存の文字どおりの期待値のテスト（`SpriteSerializer.items.test.js`「本作業の前の値（文字どおりの期待値）」、`SpriteSerializer.test.js`の`kind`ごとの描画要素・外枠、`SpriteSerializer.compound.test.js`、`SpriteSerializer.visibility.test.js`）が値を変えずに合格すること。新しいテストでは足さない | — |
| 書き出したJSのテキストを`FileContentReader`で読むと`source`から全部戻る（`CanvasFileOperations`の実物で、通知・1件の取り消し） | 新規`test/edit/CanvasFileOperations.source.test.js`。`io`だけの往復は`SpriteSerializer.source.test.js`にも1件 | 3 |
| `source`の無いJS・作業ファイルを開いて出力（JS）すると`source`入りになる | 新規`CanvasFileOperations.source.test.js` | 3 |
| 引数を書き換えない | 既存の`SpriteSerializer.items.test.js`「引数のアイテムを書き換えない」（合格のまま）に加え、新規`SpriteSerializer.source.test.js`で戻り値の`source`を書き換えても図形・アイテムが変わらないこと | 3 |
| 確認用ページの「作業データの版」が書き出しで`5` | 既存の`test/check/SpriteCheckInspector.test.js`へ1件足す（`SpriteSerializer.serialize`の戻り値そのものの`summarize(...).sourceVersion`が`5`） | 3 |
| パレットの文言の対応表に`exportFailed`が無いこと・ボタンが1つになったこと | 新規`test/palette/CanvasPalette.test.js`（偽の要素で、下の「パレットのテスト」） | 4 |
| `CanvasFileOperations`に`exportCanvas`が無いこと | 既存の`CanvasFileOperations.export.test.js`へ1件 | 5 |

**パレットのテスト（`test/palette/CanvasPalette.test.js`）の作り方**：
* 偽のルート要素：`querySelector(selector)`が、セレクタごとの偽の要素（`addEventListener(type, listener)`で受けた関数を記録・`blur()`・`click()`・`disabled`・`hidden`・`textContent`・`replaceChildren()`・`value`・`files`を持つ素のオブジェクト）を返し、呼ばれたセレクタを記録する。`#canvas-export`には`null`を返す。
* 確かめること：(1) `onExport`を渡さずに作っても例外にならず、`console.warn`が呼ばれない（配線した）。(2) `#canvas-export`を照会しない・`#canvas-export-sprite`を照会する。(3) 出力（JS）のボタンの`click`の記録を呼ぶと`onExportSprite`が1回呼ばれる。(4) `render`：`fileNotice`の`kind: 'exportFailed'`は表示しない（`#canvas-file-notice`の偽物の`hidden`が真・`textContent`が空）、`spriteExportFailed`は`JS（.js）の出力に失敗しました。`、`readFailed`は要件2の文言、`issue: 'writeFailed'`は`#canvas-notice`に要件2の文言（「出力（JS）」を含み「作業ファイル」を含まない）。`busy`のとき出力（JS）・インポートの偽物の`disabled`が真。(5) `onExportSprite`等の必須のコールバックが欠けると`Error`（今の働き）。
* `render`は`document.createDocumentFragment()`を呼ぶため、`globalThis.document`へ仮の`{ createDocumentFragment: () => ({ appendChild() {} }) }`を`before`で置き、`after`で必ず元の記述子に戻す（`test/core/KeyboardShortcuts.keydown.test.js`と同じやり方。`state.canvases`は空配列にして`document.createElement`を呼ばせない）。`globalThis`への代入の例外がこのファイルに1つ増えることは`16_test.md`へ反映する（更新予定）。`window`には触れない。ソースへ`export`を足さない。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/io/`（書き出し形式・ファイルの読み書き）、`./js/edit/`（ファイル操作の手順）、`./js/palette/`（キャンバスパレット）、`./js/check/`（確認用ページの文言のみ）、`./js/main.js`、`./index.html`、`./test/io/`・`./test/edit/`・`./test/check/`・`./test/palette/`（新設）、開発資料（タスク7〜9）、エンジンのリポジトリの連絡票（タスク10）
*   **関連する論理クラス**: `SpriteSerializer`（`source`を組み立てる）、`DocumentSerializer`（呼ばれるだけ。変えない）、`CodeExporter`（ヘッダの説明コメントのみ）、`FileContentReader`（JSDocのみ）、`DocumentFileIO`（`downloadText`・`toFileName`・定数`FILE_EXTENSION`・`FILE_MIME_TYPE`を消し、`#toBaseName`の引数をなくす）、`CanvasFileOperations`（`exportCanvas`・`exportFailed`を消す）、`CanvasPalette`（`onExport`・`#canvas-export`・`exportFailed`の文言を消し、文言を直す）、`SpriteCheckPage`（`notSprite`の文言）、`main.js`（`onExport`を消す）。新しい論理クラスは無い。新しいテストファイル：`test/io/SpriteSerializer.source.test.js`・`test/edit/CanvasFileOperations.source.test.js`・`test/palette/CanvasPalette.test.js`。

### 参照する責務
*   **依存方向**（1章）：`main.js → edit → io → core → shapes`の一方向。`io/`は`edit/`をimportしない（`io/`のimportは`io/`内と`core/ShapeFactory`・`core/ItemTreeRules`・`core/ItemAttributeRules`・`core/ItemStateRules`・`core/CompoundPathRules`のみ）。`palette/`は何もimportしない。`check/ → io`（`check/`内と`io/SpriteSerializer`のみ）。循環importは無い。
*   **`io/DocumentSerializer`**：作業データ形式のシリアライズ・デシリアライズと旧版からの移行。作業データの識別子・版の唯一の定義箇所。importは`ShapeFactory`・`core/ItemTreeRules`・`core/ItemAttributeRules`のみ。スプライト形式・描画要素は知らない。
*   **`io/SpriteSerializer`**：スプライトデータ形式（書き出し形式）の定義（識別子・版・`DEFAULT_STROKE_WIDTH`）と、図形一式からの組み立て（描画要素・外枠）・JSON文字列化。判別は`checkFormat`が唯一の入口。2章「スプライト（書き出し形式）」が形の唯一の記載箇所。
*   **`io/CodeExporter`**：スプライトJSのテキストの形（組み立てと実行しない取り出し）。importは`SpriteSerializer`のみ。
*   **`io/FileContentReader`**：開く・インポートの読み込みの唯一の入口。`source`のキーがあれば`source`だけを`DocumentSerializer.deserialize`へ、無ければ`elements`から組み立てる。識別子・版の値は持たない。
*   **`io/DocumentFileIO`**：ファイルのブラウザ内での読み書き（`Blob`のダウンロード・`File`の読み取り・ファイル名とキャンバス名の変換）。拡張子・MIMEタイプ・ファイル名の規則の唯一の定義箇所。中身・形式・版を知らない。importなし・状態なし。呼び出し元は`CanvasFileOperations`のみ（注入）。
*   **`edit/CanvasFileOperations`**：ファイル操作の組み立てと、キャンバスパレットの表示同期用の状態・変更通知。DOMに触れない。importは`DocumentSerializer`・`SpriteSerializer`・`CodeExporter`・`FileContentReader`のみ。スプライト形式・作業データの中身を知らない（作業データは不透明）。出力は図形・選択・履歴・ビュー・操作モードに触れず、自動保存の契機にならない。
*   **`palette/CanvasPalette`**：キャンバスパレットのDOM操作の自己完結UI部品。importなし。文言の対応表`ISSUE_MESSAGES`・`FILE_NOTICE_MESSAGES`の唯一の定義箇所。typedef`FileNotice`は`CanvasFileOperations.js`と二重定義（揃える）。`'unavailable'`でも出力・インポートは押せる（`busy`か読み込み中のみ`disabled`）。
*   **`check/`**：確認用ページ専用。文言の唯一の定義箇所は`SpriteCheckPage`。版の値を直書きしない。
*   **`main.js`**：生成・注入・配線のみ。判定ロジック・作業データの解釈を持たない。
*   **`test/`**（`_doc/arch/16_test.md`）：`node:test`・`node:assert/strict`のみ。置き場所は`test/<js/からの相対フォルダ>/<対象>[.<観点>].test.js`。補助関数は各テストファイルの中に書き、JSDocを付ける。公開APIだけを通し、テストのためにソースへ`export`を足さない。`globalThis`・`window`へ代入しない（例外は`KeyboardShortcuts.keydown.test.js`・`KeyboardShortcuts.group.test.js`の2ファイルで、`before`で置き`after`で元の記述子に戻す。本作業で`CanvasPalette.test.js`が加わる）。`console.warn`は`t.mock.method`で抑止する。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
資料本体はタスク7〜9でだけ直す。直す前に各ファイルの行末を実測し保つ（計画時の実測：作業ツリーでは`PROJECT_ARCHITECTURE.md`と下の`_doc/arch/`の8ファイルはすべてCRLF、リポジトリの中身はLF（`core.autocrlf=true`）。混在は無かった。直す直前にもう一度測る）。
*   **`PROJECT_ARCHITECTURE.md` 1章**：フォルダの木の`test/`に`test/io/SpriteSerializer.source.test.js`・`test/edit/CanvasFileOperations.source.test.js`・`test/palette/CanvasPalette.test.js`（新しいフォルダ`palette/`）を足す。「存在しないもの」に「作業ファイル（`.ozve.json`）の出力（Interrupt 261129_1347でなくした。開く・インポートは残る）」「`source`を外した軽量版の書き出し」を足す。「フォルダ分割の方針」の`io/`（`DocumentFileIO`＝作業データファイル・スプライトのJSの読み取りとスプライトのJSのダウンロード）・`check/`（`SpriteSerializer`のimportを通じて読み込まれるもの）は要件1の「確認用ページのimportの広がり」に合わせる。依存方向の「`io/`のimport」の記述は変わらない（`io/`内のimportが1本増えるだけ）。
*   **2章**：「作業データファイル」（出力は無く、開く・インポートだけ）。「スプライト（書き出し形式）」：スプライトデータの形を`{ format, formatVersion: 5, bounds, elements, source }`（この順）へ。`source`の項を「書き出したJSは`source`を持つ（Phase 11-06aから本作業までの間に書き出したJSだけが持たない）」の形に直す（中身は`DocumentSerializer.serialize`の戻り値そのもの・隠した図形も全部）。`elements`・`bounds`の項の「書き出したJSには隠した図形・名前・フォルダ・ロックの値が残らず、新しいJSを開いてもそれらは戻らない」を「`elements`・`bounds`には残らず、`source`には全部入る」に。描画要素の項の「今までのJSの`source`には元の値が残る」を「`source`には元の値が残る」に。エンジンとの約束(b)の「`source`は今までのJSだけが持ち」と(d)の「書き出し直すと`source`の無いJSになる」を直し、(d)に「`source`を戻した変更（版5のまま）は連絡票で知らせた（Interrupt `261129_1347`。表示の確かめ・返信は求めていない）」の趣旨を足す。「2つの版」：作業データの版を「書き出したJSの`source.version`」に、版の履歴に「版5のまま`source`を戻した（Interrupt 261129_1347。エンジンも利用側も読まない項目を足すだけで描く処理・`bounds`が変わらないため版を上げない。`checkFormat`は版1〜5を受理するまま）」を足す。「エディタで開くときの規則」の「今までのJS」「新しいJS」の呼び分けを「`source`入りのJS」「`source`の無いJS」に。「本アプリ自身のツールのアイコン」の「現行の書き出しは`source`を持たない」を直す。「作業データ形式」の`collapsed`の項の「今までのJSの`source`（…Phase 11-06aで書き出しから外した）」を直す。「ファイル名の規則」：作業データファイルは開くときの規則だけ（`.ozve.json`・`.json`・`.js`を1回だけ除く）にし、`<名前>.ozve.json`の出力の規則と往復の例を消す（JSの往復の例に置き換える。名前の頭の`_`はJSの往復で外れる＝許容）。
*   **3章**：6.（583行「記録しない操作」の「出力（作業ファイル・エンジン用）」→「出力（JS）」）、8.（622行の逃げ道「出力（作業ファイル）」→「出力（JS）」、640行「`'unavailable'`でも出力（作業ファイル・エンジン用）・インポートは使える」→「出力（JS）・インポート」）、9.（見出し・用語・「出力（作業ファイル）」の項を消し「出力（エンジン用）」を「出力（JS）」に。「複合パス」の項・「折りたたみの扱い」・「旧版のファイル」・「書き出しと表示・ロック」の`source`の記述を直す。「確認の状況」に本作業の`node --test`と本RESのテストプレイの確認項目を足す）、10.（確認用ページの`source`の版の表示とimportの広がり）、17.（805行「出力（作業ファイル・エンジン用）」→「出力（JS）」）、28.（書き出しと読み込みに触れる箇所に`source`の前提があれば直す）。
*   **4章（`_doc/arch/`）**：
    *   `01_index_html.md`：キャンバスパレットのボタンの並び（「＋ 新規作成」・「出力（JS）」（`#canvas-export-sprite`）が1行に1つずつ、「開く」「インポート」が`.canvas-file-row`で横並び。理由の文）、ファイル選択の`title`の文言。
    *   `02_main.md`：注入の表の`CanvasPalette`の行から`onExport`→`exportCanvas`を消す。
    *   `13_palette.md`：`CanvasPalette.js`の責務（ファイル操作＝出力（JS）・開く・インポート）・契約（`'unavailable'`でも出力（JS）・インポートは押せる）。
    *   `14_edit.md`：`CanvasFileOperations.js`の責務・公開メソッド（`exportCanvas`を消す）・依存の記述（「出力2種」「これらを残すには出力（作業ファイル）を使う」を直す）・テストの記述（`CanvasFileOperations.export.test.js`・新しい`CanvasFileOperations.source.test.js`）。44行の`TransformInputEditor.test.js`の「キーは…だけで`source`は無い」を直す。
    *   `15_io.md`：`DocumentSerializer`の呼び出し元に`io/SpriteSerializer`（`serialize`）を戻す（「Phase 11-06aから`SpriteSerializer`は呼ばない」を直す）。`DocumentFileIO`の責務・公開メソッド（`downloadText`・`toFileName`を消す）・ファイルの種類ごとの知識（作業データファイルの`<名前>.ozve.json`・先頭の`_`を除かない規則・`application/json`の記述があれば消し、ファイル名の手順はスプライトのJSの1つだけにする）・テストの記述。`SpriteSerializer`の責務・公開`serialize`の記述（`source`を戻す・importに`DocumentSerializer`）。`CodeExporter`は変えない（ヘッダの文の記述があれば合わせる）。`FileContentReader`の「今までのJS」「新しいJS」の呼び分け。
    *   `16_test.md`：本作業の新設3ファイルと直したテスト（上の表）、`DocumentFileIO.test.js`・`CanvasFileOperations.export.test.js`の記述、`globalThis`への代入の例外に`test/palette/CanvasPalette.test.js`を足す、`palette/CanvasPalette`がテストできる範囲（偽の要素での配線・文言・押せる状態）とできない範囲（実際のDOM・`input type="file"`の小窓）。`FileContentReader.test.js`の項の「Phase 11-06aから、書き出しに`source`が無いため…」を直す。
    *   `17_sprite_check.md`：依存の項（`SpriteSerializer`のimportを通じて`io/DocumentSerializer`・`core/ShapeFactory`・`core/ItemAttributeRules`・`shapes/`の図形クラスと`ShapeGeometry`・`ShapeDataValidation`も読み込まれる。確認用ページはそれらを呼ばない）、書き出したJSの「作業データの版」が`5`になること、`notSprite`の文言。
    *   `40_asset_sprite.md`：「現行の書き出しは`source`を持たない」を「現行の書き出しも`source`を持つ（本作業で戻した）」に。2本は書き換えない。

## 3. タスクリスト
※ 各タスクは「2. アーキテクチャ設計」の「全タスク共通の作業の決まり」に従う（JSDocの漏れの確認・本RESの4章の記入と`[x]`・開発資料の更新予定への追記・`node --test`の全件合格）。

*   [x] タスク1: `source`の無いJSを確かめるテストに、`source`を取り除く手順を明示する（製品コードは変えない）
    *   **対象ファイル** :
        *   `./test/io/SpriteRoundTrip.test.js` :（更新）
        *   `./test/edit/CompoundPath.flow.test.js` :（更新）
        *   `./test/edit/CanvasFileOperations.elements.test.js` :（更新）
    *   **作業内容** :
        *   「要件6: 直すテストの一覧」の「タスク」の列が1の行だけを直す。期待値は変えない。
        *   **このタスクで直したテストは、要件1の変更（タスク2）の前でも後でも同じ観点のまま合格する形にする**（`source`のキーがあっても無くても同じ結果になる取り除き方）。
        *   `CanvasFileOperations.elements.test.js`の`exportedJs()`は消さない（タスク2で直す3件が使う）。足す補助関数`withoutSource`・`sourcelessJs`にJSDocを書く。
*   [x] タスク2: 書き出したJSに`source`を入れ直す（`SpriteSerializer`）と、それに伴うテストの直し
    *   **対象ファイル** :
        *   `./js/io/SpriteSerializer.js` :（更新）
        *   `./js/io/CodeExporter.js` :（更新。`HEADER_COMMENT`の1行のみ）
        *   `./js/io/FileContentReader.js` :（更新。JSDocのみ）
        *   `./test/io/SpriteSerializer.test.js` :（更新）
        *   `./test/io/SpriteSerializer.items.test.js` :（更新）
        *   `./test/io/SpriteSerializer.visibility.test.js` :（更新）
        *   `./test/io/SpriteSerializer.compound.test.js` :（更新）
        *   `./test/io/CodeExporter.test.js` :（更新）
        *   `./test/io/SpriteRoundTrip.test.js` :（更新）
        *   `./test/edit/TransformInputEditor.test.js` :（更新）
        *   `./test/edit/CanvasFileOperations.elements.test.js` :（更新）
    *   **作業内容** :
        *   「要件1」のとおり`serialize`に`source`を足し、`SpriteSerializer.js`の責務定義・JSDoc・typedef、`CodeExporter`の`HEADER_COMMENT`、`FileContentReader`のJSDocの判別の表を直す。`DocumentSerializer`・`DrawElementReader`・`CanvasFileOperations`は変えない。
        *   「要件6: 直すテストの一覧」の「タスク」の列が2の行を直す（計画時の確かめでは、タスク1の後に要件1だけを当てると落ちるのはこの14件）。
        *   `node --test`の全件合格を確かめる。
*   [x] タスク3: `source`の新しいテスト
    *   **対象ファイル** :
        *   `./test/io/SpriteSerializer.source.test.js` :（新規）
        *   `./test/edit/CanvasFileOperations.source.test.js` :（新規）
        *   `./test/check/SpriteCheckInspector.test.js` :（更新。1件を足すのみ）
    *   **作業内容** :
        *   製品コードは変えない。先頭に責務定義（3行以内）、補助関数にJSDoc。
        *   `SpriteSerializer.source.test.js`（公開APIだけ）：元の絵＝フォルダの入れ子（中のフォルダを閉じる＝`collapsed: true`）・複合パスのフォルダ（`compound: true`。閉じた図形2つ）・隠した図形・隠したフォルダ・ロックした図形とフォルダ・名前のある図形（矩形・円・弧・直線・曲線の区間と角の点を持つパス）。確かめること：(1) キーが`format`・`formatVersion`・`bounds`・`elements`・`source`の順。(2) `data.source`が`DocumentSerializer.serialize(items)`と等しく、`format: 'oz-vector-editor'`・`version: 5`で、隠した図形（`visible: false`）・名前・`locked: true`・入れ子の`children`・`collapsed: true`・`compound: true`・矩形の`type: 'rect'`・パスの`corners`を含む。(3) すべて隠れたとき`elements: []`・`bounds: null`で、`source`に隠した図形が`visible: false`のまま入る。(4) 図形0個の`source`は`{ format: 'oz-vector-editor', version: 5, shapes: [] }`。(5) 素の図形の配列では`source`が`DocumentSerializer.serialize(shapes)`と等しい（自動の名前）。(6) 引数を書き換えない（`JSON.stringify(items)`が変わらない）・戻り値の`source`を書き換えても図形の`toJSON()`・アイテムが変わらない・2回の`serialize`の`source`は別のオブジェクト。(7) `CodeExporter.toModuleText(data)`を`FileContentReader.deserializeFromText`で読むと`ok`・読み飛ばし0件で、`DocumentSerializer.serialize(result.items)`が`data.source`と等しい（`CRLF`のテキストも）。
        *   `CanvasFileOperations.source.test.js`（`CanvasFileOperations.elements.test.js`と同じく実物の`VectorModel`・`ShapeInserter`・`HistoryManager`・`SnapshotAdapter`を組み合わせ、ダウンロード・キャンバス管理だけ偽物にする。偽物の`fileIO`は`downloadSpriteModule`・`readText`・`getFileName`・`toCanvasName`だけを持つ）：(1) 上と同じ種類の元の絵を`exportSprite()`で出力したテキストを`openFile`すると`true`で、開いたアイテムの作業データの`shapes`のJSONが元の`model.getItems()`のものと等しく（フォルダ・名前・隠した図形・表示・ロック・複合パス・閉じたフォルダ・矩形・パスの区間と角の点）、通知が無い。(2) 同じテキストを別のキャンバス（矩形1つ）へ`importFile`すると`true`で、フォルダごと入り（名前・表示・ロック・`compound`・閉じたフォルダは閉じたまま）、追加した図形だけが選ばれ、通知が無く、取り消し1回で元どおり（記録は1件）・やり直しで戻る。(3) `source`の無いJS（出力のテキストから`source`を除いたもの）を開いたキャンバスで`exportSprite()`すると、出力のデータに`source`があり、開いたモデルの`DocumentSerializer.serialize(model.getItems())`と等しい。(4) 作業ファイル（`DocumentSerializer.serializeToString`のテキスト・名前`w.ozve.json`）を開いたキャンバスで`exportSprite()`しても同じ。
        *   `SpriteCheckInspector.test.js`：「書き出したデータ（`SpriteSerializer.serialize`の戻り値そのもの）の`sourceVersion`は作業データの版（5）」の1件を`describe('SpriteCheckInspector.summarize')`へ足す。既存のテストは変えない。
*   [x] タスク4: 画面の出力のボタンを1つにし、文言を直す
    *   **対象ファイル** :
        *   `./index.html` :（更新）
        *   `./js/palette/CanvasPalette.js` :（更新）
        *   `./js/main.js` :（更新。`onExport`の1行と590・624行のコメントのみ）
        *   `./js/check/SpriteCheckPage.js` :（更新。`notSprite`の文言のみ）
        *   `./test/palette/CanvasPalette.test.js` :（新規）
    *   **作業内容** :
        *   「要件2」の`index.html`・`CanvasPalette.js`・`main.js`・`SpriteCheckPage.js`の項のとおりに直す（文言はそのまま使う）。`CanvasFileOperations.js`・`DocumentFileIO.js`はこのタスクでは変えない（タスク5）。
        *   「要件6: 足すテスト」の「パレットのテストの作り方」のとおり`test/palette/CanvasPalette.test.js`を作る。
        *   `globalThis`への代入の例外が1ファイル増えることを「開発資料の更新予定」の`16_test.md`の項に書いてあることを確かめる（無ければ追記）。
*   [x] タスク5: 作業ファイルの出力の手順を消す（`CanvasFileOperations`・`DocumentFileIO`）
    *   **対象ファイル** :
        *   `./js/edit/CanvasFileOperations.js` :（更新）
        *   `./js/io/DocumentFileIO.js` :（更新）
        *   `./test/edit/CanvasFileOperations.export.test.js` :（更新）
        *   `./test/edit/CanvasFileOperations.items.test.js` :（更新）
        *   `./test/edit/CanvasFileOperations.elements.test.js` :（更新）
        *   `./test/edit/CanvasFileOperations.test.js` :（更新。偽物の`downloadText`を消すのみ）
        *   `./test/io/DocumentFileIO.test.js` :（更新）
    *   **作業内容** :
        *   「要件2」の`CanvasFileOperations.js`・`DocumentFileIO.js`の項のとおりに消す・直す。
        *   「要件6: 直すテストの一覧」の「タスク」の列が5の行を直す。
        *   `DocumentFileIO.js`の`#toBaseName`の引数`stripLeadingUnderscores`をなくし、JSDoc・定数`LEADING_UNDERSCORES_AND_SPACES`のJSDocを直す（「要件2」の`DocumentFileIO.js`の項）。`DocumentFileIO.test.js`の`toSpriteModuleFileName`・`toCanvasName`の既存のテストは変えない（「変えないテストの一覧」）。
        *   終わりに、`js/`・`index.html`・`test/`に`exportCanvas`・`downloadText`・`toFileName`・`stripLeadingUnderscores`・定数`FILE_EXTENSION`（語の境界で検索し、`FILE_EXTENSION_PATTERN`を除く）・`FILE_MIME_TYPE`・`exportFailed`（`spriteExportFailed`を除く）・`canvas-export"`・パレットの`onExport`（`DevPanel`の`onExport`を除く）が残っていないことを検索で確かめる。
*   [x] タスク6: 洗い出しの表の全行の確かめ
    *   **対象ファイル** :
        *   `./_log/res/261129_1402_RES_Interrupt_Single_Save_File.md` :（4章の記入のみ）
    *   **作業内容** :
        *   コードは変えない。「今の使用箇所の洗い出し」の表の全行について、判断（変える／変えない／消す）どおりになっているかを`git diff`と検索で確かめ、結果を4章に書く（食い違いがあれば直さずに書き、懸念事項へも書く）。「変えないテストの一覧」の箇所が`git diff`で変わっていないこと（同じファイルで直す一覧の行だけが変わっていること）も確かめる。
        *   `js/`・`index.html`・`sprite-check.html`に「出力（作業ファイル）」「出力（エンジン用）」「エンジン用」が残っていないこと、「作業ファイル」は`readFailed`・「開く」「インポート」の`title`・`notSprite`・`DocumentFileIO`等の「開く・インポートで読む」意味でだけ残ることを確かめる。
        *   本作業で変えた・足した`.js`の先頭の責務定義（3行以内）とJSDocの漏れが無いことを確かめる。`node --test`の全件合格を確かめる。
*   [x] タスク7: 開発資料の反映（`PROJECT_ARCHITECTURE.md`）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   本作業の最終固定タスクの1つ目（実装AIによる開発資料の書き換えの明示的な例外）。「開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定」の`PROJECT_ARCHITECTURE.md`の項（1章・2章・3章）と、各タスクで追記された項を反映する。REQの【計画書に必ず含めるべき固定タスク】に挙げられた箇所（2章「作業データファイル」「スプライト（書き出し形式）」の形・`source`の項・エディタで開くときの規則・「2つの版」・エンジンとの約束の(b)(d)、「ファイル名の規則」、3章8.・9.・10.・28.ほか）を漏らさない。直した後、`PROJECT_ARCHITECTURE.md`の中を「作業ファイル」「エンジン用」「`source`」「新しいJS」「今までのJS」「exportCanvas」「downloadText」「toFileName」で検索し、本作業の後の実際と食い違う記述が残っていないことを確かめる（過去のPhaseの経緯として正しい記述は残してよい）。
        *   書き換える前に行末（CRLF／LF）を実測し、保つ。
*   [x] タスク8: 開発資料の反映（`_doc/arch/`のうち`16_test.md`以外）
    *   **対象ファイル** :
        *   `./_doc/arch/01_index_html.md` :（更新）
        *   `./_doc/arch/02_main.md` :（更新）
        *   `./_doc/arch/13_palette.md` :（更新）
        *   `./_doc/arch/14_edit.md` :（更新）
        *   `./_doc/arch/15_io.md` :（更新）
        *   `./_doc/arch/17_sprite_check.md` :（更新）
        *   `./_doc/arch/40_asset_sprite.md` :（更新）
    *   **作業内容** :
        *   「開発資料の更新予定」の`_doc/arch/`の各項と、各タスクで追記された項を反映する。書き換える前に各ファイルの行末を実測し、保つ。
*   [x] タスク9: 開発資料の反映（`_doc/arch/16_test.md`）
    *   **対象ファイル** :
        *   `./_doc/arch/16_test.md` :（更新）
    *   **作業内容** :
        *   「開発資料の更新予定」の`16_test.md`の項を反映する（新設3ファイルの件数・観点、直したテストの一覧、`globalThis`の例外の追加、`DocumentFileIO.test.js`・`CanvasFileOperations.export.test.js`・`FileContentReader.test.js`の記述）。件数は`node --test`の実行結果で数える。書き換える前に行末を実測し、保つ。
*   [x] タスク10: OZ Engineへの連絡票
    *   **対象ファイル** :
        *   `D:\ozlab\ozengine-web\_doc\BRIDGE_FROM_VECTOREDITOR.md` :（新規。エンジンのリポジトリのファイル。エディタ側ではコミットしない）
    *   **作業内容** :
        *   書く前に、同じ名前のファイルがあるかを確かめる。**あれば書かずに作業を止め**、4章と最終報告にその旨を書く。
        *   REQの【連絡票の本文】のコードブロックの中身を一字一句そのまま書く（囲み（```）自体は含めない。日付の行は書いた日に合わせてよい）。書く前に、本文の内容が本作業の実際（キーの順・版5のまま・`elements`・`bounds`・`draw`が変わらないこと）と、エンジンの`oz/ENGINE_API.md` 23章の記述（読むだけ）と矛盾しないかを確かめ、誤り・矛盾に気づいたら書かずに報告して指示を待つ。
        *   エンジンのリポジトリのほかのファイルは読むだけで、書き換えない。
        *   完了報告で、発注者に「連絡票をエンジン側のセッションへ渡してください（返信は要りません）」と伝える。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: `source`の無いJSを確かめるテストに、`source`を取り除く手順を明示する（製品コードは変えない）
*   **作業内容** :
    *   `test/io/SpriteRoundTrip.test.js`：`exportAndRead`が`const { source: omitted, ...data } = full;`で`source`を除いたデータをJSのテキストにし、`{ full, data, text, sprite, result }`を返すようにした（JSDoc更新）。`assertFullRoundTrip`の「書き出し直したキーの並び」は`Object.keys(full)`と比べる。「引数を書き換えない」のテストに、`source`を除いたデータのテキストを`deserializeFromText`で読み`ok`・`data`・`shapes`が不変であることの確かめを足した。先頭の責務定義を「`source`の無いJS」の趣旨に直した。「書き出したJSのテキストに"source"…」のテストはタスク2の対象のため未変更。
    *   `test/edit/CompoundPath.flow.test.js`：「書き出し → JSのテキスト → 開く」と「版4のJS」で、書き出しから`source`のキーを除してからJSのテキストにするようにした（期待値は変えず）。
    *   `test/edit/CanvasFileOperations.elements.test.js`：補助関数`withoutSource`・`sourcelessJs`を足し（JSDoc付き）、`spriteOf`を`withoutSource(...)`ベースにした。開く2件・インポート・「一部が読めない」の`data`・「作業ファイルの出力→開く」の入力・「色の変更」を`sourcelessJs()`／`withoutSource`へ替えた（2本の直線の結合・直線／曲線の切り替え・すべて読めない・空は`spriteOf`経由で自動的に反映）。`exportedJs()`は残した（タスク2で直す3件が使う）。
    *   製品コードは未変更。`node --test`：4199件、pass 4199、fail 0。

### タスク2: 書き出したJSに`source`を入れ直す（`SpriteSerializer`）と、それに伴うテストの直し
*   **作業内容** :
    *   `js/io/SpriteSerializer.js`：`import { DocumentSerializer } from './DocumentSerializer.js';`を足し、`serialize`の戻り値の`elements`の後に`source: DocumentSerializer.serialize(values)`を足した。責務定義・`SPRITE_FORMAT_VERSION`のJSDoc（版5のまま`source`を入れ直した旨）・typedef`SpriteData`（`source`）・`checkFormat`のJSDoc・`serialize`のJSDocを直した。
    *   `js/io/CodeExporter.js`：`HEADER_COMMENT`の2行目を「format・formatVersion・bounds・elements・source」にした（1行のみ）。`js/io/FileContentReader.js`：クラスJSDocの判別の表の呼び分けを「`source`入りのJS」「`source`の無いJS」に直した（JSDocのみ）。
    *   テスト（要件6の「タスク」列が2の行）：`SpriteSerializer.test.js`（2件＋責務定義）、`SpriteSerializer.items.test.js`（2件＋責務定義）、`SpriteSerializer.visibility.test.js`（キー・「elements・boundsには無くsourceにだけ入る」・「すべて隠れたとき」の3件＋責務定義）、`SpriteSerializer.compound.test.js`（1件。`DocumentSerializer`のimportを足した）、`CodeExporter.test.js`（キー5つ）、`TransformInputEditor.test.js`（キーに`source`・`sprite.source`が`work`と等しい）、`SpriteRoundTrip.test.js`（「"id"・"name"」の1件。題を直し、`elements`に無く`source`の`shapes`が名前`名前-n`を持つことを確かめる）、`CanvasFileOperations.elements.test.js`（出力（JS）の中身・組み立てた図形の出力（JS）・source入りのJSの書き出し直しの3件＋`describe`の題＋責務定義）。「作業ファイルの出力→開く」・偽物`downloadText`はタスク5のため未変更。
    *   `node --test`：事前（製品コードのみ変更後）は計画どおり14件が落ち、直した後は4199件、pass 4199、fail 0。

### タスク3: `source`の新しいテスト
*   **作業内容** :
    *   `test/io/SpriteSerializer.source.test.js`（新規・8件）：入れ子・閉じたフォルダ・複合パス・隠した図形とフォルダ・ロック・名前・各種図形（開いた曲線の区間＋角の点`corners`）の元の絵で、キー5つの順、`source`＝`DocumentSerializer.serialize(items)`と各属性の保持、すべて隠れたとき、図形0個、素の図形の配列、引数・戻り値`source`の非破壊と別オブジェクト、LF／CRLFのJSを`FileContentReader.deserializeFromText`で読んで`source`と等しいこと、を確かめる。
    *   `test/edit/CanvasFileOperations.source.test.js`（新規・4件）：実物＋偽物`fileIO`（4メソッドのみ）で、source入りJSを開く／インポート（フォルダごと・選択・通知なし・取り消し1回・やり直し）、`source`を除いたJSと作業ファイル（`DocumentSerializer.serializeToString`）を開いて`exportSprite()`すると`source`入りで開いたモデルの作業データと等しいことを確かめる。
    *   `test/check/SpriteCheckInspector.test.js`：`summarize`の`describe`へ「書き出したデータの`sourceVersion`は5」の1件を足した（既存は変更なし）。
    *   製品コード未変更。`node --test`：4212件、pass 4212、fail 0。

### タスク4: 画面の出力のボタンを1つにし、文言を直す
*   **作業内容** :
    *   `index.html`：`#canvas-export`のボタンを消し、`#canvas-export-sprite`を「出力（JS）」・要件2の`title`にした。「開く」「インポート」の`title`・655〜657行のCSSコメントを要件2の趣旨に直した（CSS規則・`accept`は未変更）。
    *   `js/palette/CanvasPalette.js`：`onExport`（typedef・分割代入・必須判定・`Error`文言・`#actions`・`@throws`）、`#exportButton`（フィールド・照会・欠けの判定・`console.warn`の一覧・配線・`render`の`disabled`・`#handleExport`）、`FILE_NOTICE_MESSAGES.exportFailed`、typedef`FileNotice`の`kind`の`'exportFailed'`を消した。`writeFailed`・`readFailed`・`spriteExportFailed`の文言を要件2の文字列にし、JSDocの「出力（エンジン用）」「出力（作業ファイル）」を「出力（JS）」へ直した。
    *   `js/main.js`：`onExport: () => canvasFileOperations.exportCanvas(),`の1行と、590・624行のコメント（「出力（JS）」）のみ。`js/check/SpriteCheckPage.js`：`notSprite`の文言のみ。
    *   `test/palette/CanvasPalette.test.js`（新規・8件）：偽のルート・偽の要素で、`onExport`無しで配線（`console.warn`無し）、`#canvas-export`を照会せず`#canvas-export-sprite`を照会、ボタンの`click`で`onExportSprite`1回、`exportFailed`は非表示、`spriteExportFailed`・`readFailed`・`writeFailed`の文言、`busy`で出力（JS）・インポートが`disabled`（`unavailable`では押せる）、`onExportSprite`欠けで`Error`。`globalThis.document`を`before`で置き`after`で元の記述子に戻す。
    *   `CanvasFileOperations.js`・`DocumentFileIO.js`は未変更。`node --test`：4220件、pass 4220、fail 0。

### タスク5: 作業ファイルの出力の手順を消す（`CanvasFileOperations`・`DocumentFileIO`）
*   **作業内容** :
    *   `CanvasFileOperations.js`：`exportCanvas`・typedef`FileNotice`の`'exportFailed'`・`#fileIO`の`downloadText`を消し、責務定義・クラスJSDoc（受理条件・「■ 出力（JS）」・解除条件・失敗で止めない）・`exportSprite`のJSDocと`console.warn`・`deps.fileIO`の説明を「出力（JS）」の趣旨へ直した。
    *   `DocumentFileIO.js`：`downloadText`・`toFileName`・定数`FILE_EXTENSION`・`FILE_MIME_TYPE`を消した。`#toBaseName`の引数`stripLeadingUnderscores`をなくし1つの式にした（結果は同じ）。責務定義・クラスJSDoc・`toSpriteModuleFileName`のJSDoc（規則の書き下し）・`#downloadBlob`・`LEADING_UNDERSCORES_AND_SPACES`のJSDocを直した。
    *   テスト：`export.test.js`は`exportCanvas`の5件を消し「出力は1つ：exportCanvasは無い」を足し、偽物・責務定義を直した。`items.test.js`は2件を出力（JS）・作業ファイルの2入力で同じ期待を確かめる形にし、取り消しの入力を出力（JS）にした。`elements.test.js`は題・出力を`exportSprite`・`w.js`に直した。`CanvasFileOperations.test.js`は偽物の`downloadText`のみ消した。`DocumentFileIO.test.js`は`toFileName`の`describe`を消し、共通の観点（使えない文字・制御文字・末尾のピリオドと空白・`'  ..'`・`null`）を`toSpriteModuleFileName`へ移し、往復の`describe`を`toSpriteModuleFileName → toCanvasName`にした。
    *   `node --test`：4214件、pass 4214、fail 0。検索（`exportCanvas`・`downloadText`・`toFileName`・`stripLeadingUnderscores`・`FILE_EXTENSION`・`FILE_MIME_TYPE`・`exportFailed`・`canvas-export"`・パレットの`onExport`）は、「exportCanvasは無い」のテストとパレットのテストの`exportFailed`は表示しないテストの記述以外、残りなし（`main.js`の`onExport`は`DevPanel`のもの）。

### タスク6: 洗い出しの表の全行の確かめ
*   **作業内容** :
    *   コードは変えず、`git diff b8f1034 HEAD`と検索で表の全行を確かめた。食い違いなし。
    *   変える：`SpriteSerializer.serialize`の`source`・責務定義・JSDoc・typedef、`CodeExporter`の`HEADER_COMMENT`、`FileContentReader`のJSDocのみ（コード不変）、`main.js`・`CanvasPalette.js`・`index.html`・`SpriteCheckPage.notSprite`の文言は表のとおり。
    *   消す：`exportCanvas`・`exportFailed`・`downloadText`・`toFileName`・`FILE_EXTENSION`・`FILE_MIME_TYPE`・`#canvas-export`・パレットの`onExport`は`js/`・`index.html`・`sprite-check.html`の検索で残りなし（`main.js`1201行・`DevPanel.js`の`onExport`は`DevPanel`のもので変えない行）。`#toBaseName(canvasName)`は引数なし・先頭`_`と空白を常に除く形。
    *   変えない：`DocumentSerializer`・`DrawElementReader`・`SpriteCheckInspector`・`sprite-check.html`・`asset/`・`DevPanel`・`main.js`の`onExportSprite`・`#canvas-export-sprite`のid・`toCanvasName`・`FILE_EXTENSION_PATTERN`・残りの定数は差分なし（`js/edit/`の差分は`CanvasFileOperations.js`のみ）。
    *   文言：「出力（作業ファイル）」「出力（エンジン用）」「エンジン用」は`js/`・`index.html`・`sprite-check.html`に残りなし。「作業ファイル」は`index.html`の「開く」「インポート」の`title`・`SpriteCheckPage`の`notSprite`・`CanvasPalette`の`readFailed`の「開く・インポートで読む」意味だけ。
    *   テスト：`git diff --name-status`で変わったテストは、すべて要件6の「直すテスト」「足すテスト」のファイル（タスク1〜5の対象ファイル）だけ。ほかのテストファイルに差分なし。
    *   責務定義（3行以内）：変えた・足した`.js`（`SpriteSerializer`・`DocumentFileIO`・`CanvasFileOperations`・`CanvasPalette`・新設テスト3本）はいずれも2〜3行以内。足した・変えた関数のJSDocに漏れなし。
    *   `node --test`：4214件、pass 4214、fail 0。

### タスク7: 開発資料の反映（`PROJECT_ARCHITECTURE.md`）
*   **作業内容** :
    *   行末を実測（CRLFのみ・LF単独なし。1145行）し、Pythonの完全一致置換（`newline=''`）で行末を保って直した。直した後もCRLF1145・LF1145で混在なし。
    *   1章：フォルダの木のテストに`SpriteSerializer.source.test.js`・`CanvasFileOperations.source.test.js`・`palette/CanvasPalette.test.js`を足した。「存在しないもの」に作業ファイルの出力・`source`を外した軽量版の書き出しを足した。「フォルダ分割の方針」の`io/`（`DocumentFileIO`の説明・`SpriteSerializer`が`DocumentSerializer`を呼ぶ）・`check/`（importの広がり）を直した。
    *   2章：「作業データ形式」の`collapsed`の項、「作業データファイル」（出力なし）、スプライトデータの形（`source`を最後に足した5キー）、`source`の項、`elements`・`bounds`の項、描画要素の項、エンジンとの約束の(b)(d)（(d)に`source`を戻した変更を連絡票で知らせる旨）、「2つの版」（版の履歴に版5のまま`source`を戻した）、「エディタで開くときの規則」の呼び分け、本アプリ自身のツールのアイコン、「ファイル名の規則」（作業データファイルは開くときだけ・JSの往復の例）。
    *   3章：6.（記録しない操作）、8.（逃げ道・`'unavailable'`）、9.（見出し・用語・出力（作業ファイル）の項を削除・出力（JS）の手順・複合パス・折りたたみ・ファイル名・旧版・書き出しと表示・ロック・確認の状況の新項）、10.（`source`の版の表示とimportの広がりの新項）、17.（丸めないもの）。28.は直す記述なし。
    *   検索：`作業ファイル`・`エンジン用`・`新しいJS`・`今までのJS`・`exportCanvas`・`downloadText`・`toFileName`・`ozve`を確かめた。`exportCanvas`・`downloadText`・`toFileName`・`エンジン用`・`新しいJS`・`今までのJS`は残りなし。`作業ファイル`・`.ozve.json`は「開く・インポートだけ」「Interrupt 261129_1347でなくした」の文脈でのみ残る。`source`の残りは過去のPhaseの経緯（11-06a等）か実際に合う記述。
    *   `node --test`は資料のみの変更のため未実行（コード・テストは未変更）。
    *   修正：2章エンジンとの約束(d)末尾の「連絡票で知らせる」を、REQ指定どおり過去形「連絡票で知らせた」に直した（連絡票はタスク10で書く）。行末はCRLFのまま。

### タスク8: 開発資料の反映（`_doc/arch/`のうち`16_test.md`以外）
*   **作業内容** :
    *   行末を実測（7ファイルともCRLFのみ・LF単独なし）し、Pythonの完全一致置換（`newline=''`）で直した。直した後も各ファイルの行数・CRLF数は変わらず一致（混在なし）。
    *   `01_index_html.md`：ボタンの並び（出力は「出力（JS）」（`#canvas-export-sprite`）の1つ・`title`）と、ファイル選択の`title`の文言。`02_main.md`：注入の表から`onExport`→`exportCanvas`を消した（`DevPanel`の`onExport`は別物と注記）。`13_palette.md`：責務（出力（JS）・開く・インポート）と契約（`'unavailable'`でも出力（JS）・インポートは押せる）。
    *   `14_edit.md`：`CanvasFileOperations`の責務・公開メソッド（`exportCanvas`を消した旨）・依存（出力2種→出力（JS）・`source`が入る旨）・テスト（`export.test.js`・新設`source.test.js`）、`TransformInputEditor.test.js`の「キーは5つ（`source`入り）」。
    *   `15_io.md`：`DocumentSerializer`の呼び出し元に`SpriteSerializer`を戻し、`collapsed`・`corners`の項の`source`の言い回しを直した。`DocumentFileIO`の責務・公開メソッド（`downloadText`・`toFileName`を消した）・ファイルの種類ごとの知識（書き出しはスプライトのJSの1つ）・テスト。`SpriteSerializer`の責務・`serialize`（5キー・`source`）・import（`DocumentSerializer`）・契約（`SpriteSerializer.source.test.js`）。`CodeExporter`は`HEADER_COMMENT`の記述を足した。`FileContentReader`は`source`の無いJSの位置づけを足した。
    *   `17_sprite_check.md`：依存（`DocumentSerializer`等が読み込まれる）・「作業データの版」が`5`・`notSprite`の文言。`40_asset_sprite.md`：現行の書き出しも`source`を持つ旨（2本は書き換えない）。
    *   検索：`作業ファイル`・`エンジン用`・`新しいJS`・`今までのJS`・`exportCanvas`・`downloadText`・`toFileName`は、「なくした」「開く・インポートだけ」の文脈でのみ残る。`16_test.md`・`PROJECT_ARCHITECTURE.md`・コード・テストは未変更（`node --test`は未実行）。

### タスク9: 開発資料の反映（`_doc/arch/16_test.md`）
*   **作業内容** :
    *   行末を実測（CRLFのみ・343行・LF単独なし）し、Pythonの完全一致置換（`newline=''`）で行末を保って直した。直した後もCRLF351・LF351で混在なし。
    *   書き方の決まりの`globalThis`の例外を3ファイル（`CanvasPalette.test.js`を加え、置く値が`document`の`createDocumentFragment`だけであること）に直した。`SpriteSerializer.test.js`・`FileContentReader.test.js`・`DocumentFileIO.test.js`・`CanvasFileOperations.export.test.js`の項を現状（5つのキー・`withSource`の位置づけ・`toFileName`／`downloadText`を消した・`exportCanvasは無い`）に直し、「テストできない箇所」から`downloadText`を消し`exportCanvas`の記述を直した。
    *   末尾（「やらないと決めたこと」の前）に「Interrupt `261129_1347`」の新設3ファイル（8＋4＋8件）・既存への追加・書き換えた既存のテスト・テストできない箇所・件数の項を足した。`node --test`の実行結果は tests 4214 / suites 699 / pass 4214 / fail 0、テストファイルは177（作業前は4199 / 696 / 174）。Phase 11-06aの項は当時の記録として変えていない。

### タスク10: OZ Engineへの連絡票
*   **作業内容** :
    *   同名ファイルが無いことを確かめ、`D:\ozlab\ozengine-web\_doc\BRIDGE_FROM_VECTOREDITOR.md`を新規に作成した。REQの【連絡票の本文】を一字一句そのまま書いた（日付は2026-11-29のまま）。エンジンのほかのファイルは書き換えていない。コミットはしていない。
    *   本文を実際（`SpriteSerializer.js`の戻り値の順・版5のまま）と`oz/ENGINE_API.md`のキーの記述（685行）に照らし、矛盾は無かった。
    *   発注者へ：連絡票をエンジン側のセッションへ渡してください（返信は要りません）。

## 5. 懸念事項・要確認ポイント
* **計画時の判断：`DocumentFileIO.toFileName`も消す**：REQは`downloadText`の削除を挙げ、`toFileName`には触れていない。`toFileName`（と定数`FILE_EXTENSION`・`FILE_MIME_TYPE`）の製品コードの呼び出し元は`downloadText`だけで、消さないとテストだけが使う関数が残る（REQ手順3の監査項目）ため、消す計画にした。共通の手順の観点（使えない文字・空白・空の名前）のテストは`toSpriteModuleFileName`の側へ移す。作業ファイルを開くときの拡張子の除去（`toCanvasName`）は残る。`toFileName`を消すと`#toBaseName`を呼ぶのは`toSpriteModuleFileName`（常に`true`）だけになるため、引数`stripLeadingUnderscores`もなくし、先頭の`_`を常に除く形にする（監査の指摘による修正。結果のファイル名は今と同じ）。
* **計画時の判断：パレットのテストで`globalThis.document`へ仮の値を置く**：`CanvasPalette.render`が`document.createDocumentFragment()`を呼ぶため、文言の対応表（非公開）を確かめるには`render`を通すしかない。`16_test.md`の決まりでは`globalThis`への代入は`KeyboardShortcuts`の2ファイルだけの例外で、同じやり方（`before`で置き`after`で元の記述子に戻す）で例外を1ファイル足す。`palette/`の初めてのテストになる（実際のDOM・画面の操作のテストではなく、偽の要素での配線・文言・押せる状態の確かめ）。
* **計画時の判断：`source`を作る場所**：`SpriteSerializer.serialize`の中（第一案）。`CanvasFileOperations`が組み立てる案は`edit/`へスプライト形式のキーを持ち込むため採らなかった。確認用ページのimportの広がりはPhase 11-06aより前と同じに戻る（要件1）。
* **タスク4の終わりから5の終わりまで**：`CanvasPalette.js`と`CanvasFileOperations.js`のtypedef`FileNotice`が一時的に食い違う（`exportFailed`の有無）。`exportCanvas`は呼び出し元が無いため画面の働きには影響しない。
* **テストプレイの0.（準備）**：作業ファイル（`.ozve.json`）は本作業の後は出力できないため、実装（タスク4・5）が入る前の画面で用意しておく必要がある。間に合わなければ、手元にある前の作業ファイル・Phase 11-06a以降に書き出したJSで代えてよい。
* **テストプレイの2.の`"source"`の位置**：REQの確認項目は「末尾近くに`"source"`がある」だが、実コードでは`const spriteData = { … }`の中の`"elements"`の後ろにあり、その後に描く処理（`function draw`など）が続くため、ファイルの末尾近くではない。確認項目はこの実際に合わせて書いた。
* **タスク2の実施メモ**：「source入りのJSを開いて書き出し直す」テストで、開いて返るフォルダのアイテムは`id`を持たず、モデルへ入れると`group-1`等のidが付くため、書き出し直した`source.shapes`は`shapesJson(opened)`ではなく`shapesJson(reopened.model.getItems())`と比べた（RES要件6の「`shapesJson(opened)`と同じJSON」からの変更。観点は同じ）。
* **タスク3の実施メモ**：インポートで入るアイテムは`id`が振り直される（`group-N`・`shape-N`）ため、取り込み後と元のモデルの比較は`"id"`の値を除いて行った（観点は同じ）。開く側（`openFile`）は`id`を持たないアイテムが返るため、そのまま`shapesJson`で等しい。`SpriteSerializer.source.test.js`のパスの曲線は`new Path(..., 'smooth', [false, true, false, false])`（`corners`が1つ以上あるときだけ`toJSON`に出るため）。
* **タスク4の実施メモ**：`CanvasPalette.test.js`は`Element`等のDOMの型を使わず（一覧のクリックは試験しない）、`globalThis`へ置くのは`document`のみ。文言の確かめは`render`経由（対応表は非公開のため）。`index.html`の画面は目視確認を推奨（「出力（JS）」の1ボタンの位置・`title`）。
* **タスク5の実施メモ**：`items.test.js`のインポートの2入力の確かめは、入力ごとに`setup()`で新しい環境を作って確かめた（観点・期待値は同じ）。テスト件数はタスク4後の4220から、消した`exportCanvas`5件・`toFileName`6件の計11件、足した「exportCanvasは無い」1件・`toSpriteModuleFileName`4件（使えない文字・末尾のピリオドと空白・`'  ..'`・`null`）の計5件の差引き（11−5=6）で4214。往復の`describe`は残っており件数は変わらない。
* **ファイル名の`_`**：名前の頭に`_`を付けたキャンバスは、出力（JS）→開くで`_`が外れる（REQで許容済み）。作業ファイルの出力が無くなったため、頭の`_`を保つ保存ファイルは無くなる（ブラウザ内の保存には残る）。
* **JSの大きさ**：書き出したJSは`source`の分だけ大きくなる（REQ・連絡票で既知。今回は軽量版を作らない）。

### テストプレイの確認項目（発注者がブラウザで確かめる手順）
キャンバスパレットは、ツールバーの📁（「キャンバスパレットを開く／閉じる」）で開く。図形の一覧は画面の右端。
0. **準備**：本作業の前の画面で、図形とフォルダのある絵（できれば複合パスのフォルダも）を「出力（作業ファイル）」と「出力（エンジン用）」で1つずつ書き出しておく（作業ファイル（`.ozve.json`）と`source`の無いJS）。※ 本作業の後は作業ファイルを出力できないため、実装の前に用意する。用意できなければ、手元の前の作業ファイル・JSで代えてよい。そのうえで本作業の後の画面を開き、`Ctrl`+`F5`（強制再読み込み）で最新の状態にする。
1. **ボタン**：キャンバスパレットに「出力（作業ファイル）」が無く、「＋ 新規作成」の下に「出力（JS）」が1つある。「出力（JS）」にカーソルを置くと「エディタで開き直せる作業データ入りのスプライトを、JS（.js）のファイルとしてダウンロードします」と出る。「開く」は「本アプリで出力したJS（.js）、または作業ファイル（.ozve.json）を新しいキャンバスとして開きます」、「インポート」は「本アプリで出力したJS（.js）、または作業ファイル（.ozve.json）の図形を、開いているキャンバスへ追加します」と出る。
2. **書き出し**：直線（`1`）・矩形（`4`）・円（`5`）・弧（`3`）で描き、曲線（`2`）のツールで3点以上クリックして最後の点をもう一度クリック（または`Esc`）して曲線のパスを描く。オプションバーで色・太さ・塗りを変える。選択（`V`）で範囲選択などをして図形を選び、`Ctrl`+`G`でフォルダにまとめ、一覧の名前をダブルクリックして名前を付ける（`Enter`で確定）。一覧の目のアイコンで1つを隠し、鍵のアイコンで1つをロックする。大きい円と小さい円を入れたフォルダの行を選び、一覧の下の複合パスのボタンで複合パスにする（穴があく）。1つのフォルダの行の三角で閉じる。「出力（JS）」を押すと`<キャンバス名>.js`がダウンロードされる。そのJSをメモ帳などで開くと、`const spriteData = {`の中の`"elements"`の後ろに`"source"`があり、図形・フォルダの名前が入っている（その後ろに`function draw`などの描く処理が続く）。
3. **開く**：「開く」で2. のJSを選ぶと新しいキャンバス（名前はファイル名から`.js`を除いたもの）になり、フォルダ・名前・隠した図形（一覧に残り、キャンバスには出ない）・ロック・複合パス（穴）・閉じたフォルダ・矩形（名前を付けていない矩形は「矩形 1」などの名前のままで、「パス」にならない）・曲線のパスの通る点（頂点の選択（`A`）で同じ点）が全部戻る。キャンバスパレットに通知は出ない。
4. **インポート**：別のキャンバスを開き、「インポート」で2. のJSを選ぶと、図形がフォルダごと追加され（閉じたフォルダは閉じたまま・隠した図形は隠れたまま）、`Ctrl`+`Z`を1回押すと追加の前に戻る。
5. **確認用ページ**：`sprite-check.html`を開き、2. のJSを選ぶと、キャンバスと同じ見た目で描かれ（隠した図形は出ない・複合パスの穴が抜ける）、情報欄の「作業データの版」に`5`が出る。ファイルの選択の小窓で種類を「すべてのファイル」にしてJSONのファイル（0. の作業ファイルなど）を選ぶと、「読み込めませんでした：」に続けて「本アプリが出力したスプライトのJSではありません（JSONのファイル・作業ファイルは表示しません。「出力（JS）」で書き出した.jsを選んでください）。」が出る。
6. **`source`の無いJS**：0. で用意した`source`の無いJSを「開く」と、今までどおり描かれた形から組み立てて開く（フォルダ・名前・隠した図形は戻らず、名前は「直線 1」などの自動の名前、矩形は「パス」になる。複合パスは「フォルダ 1」のような複合パスのフォルダ1つになる）。そのまま「出力（JS）」したJSを開き直すと、組み立てた状態のまま（自動の名前・パスになった矩形も）全部戻る。
7. **作業ファイル**：0. で用意した作業ファイルを「開く」・「インポート」すると、今までどおりフォルダ・名前・隠した図形まで全部戻る。
8. **今までのJS**：`asset/sprite/select-arrow.js`を「開く」と、今までどおり矢印の形が戻る。ツールパレットの選択・頂点の選択のボタンの矢印のアイコンが今までどおり出る。
9. **ほかが今までどおり**：再読み込みしても絵が残る（自動保存）。キャンバスパレットの一覧の名前を押してのキャンバスの切り替え、図形のコピー・貼り付け（`Ctrl`+`C`・`Ctrl`+`V`）・複製（`Ctrl`+`D`）、取り消し（`Ctrl`+`Z`）・やり直し（`Ctrl`+`Shift`+`Z`）が今までどおり動く。`?dev`を付けて開いた開発用パネルの「JSONへ変換」も今までどおり。
* **タスク7の実施メモ**：2章のエンジンとの約束(d)は、連絡票がタスク10で書かれる前提で「連絡票で知らせる」（未来形）と書いた。タスク10の後に実際の連絡済みの形（「知らせた」）へ直すかは、タスク9の後の確認で判断してよい。3章9.と10.に「Interrupt 261129_1347」の確認の状況・`source`の項を新しい箇条として足した（テストプレイ後の合否の追記はしていない）。2章の「作業データファイル」の項は`.ozve.json`の拡張子を開くときのものとして残した。
* **タスク9の実施メモ**：`16_test.md`のPhase 11-06aの項の「`source`が無い」などの記述は過去のPhaseの記録として残し、新しいInterruptの項で現行を書いた。件数の増減の内訳（+22−11+4＝+15）は新しい項に書いてある。
