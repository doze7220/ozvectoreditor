# RES: 作業計画・作業レポート (Interrupt) : 書き方の資料（外のAIが作業データ`.ozve.json`を書くための資料・描画の命令文からの書き直しの手順・検査コマンド・資料の例のテスト）
* 参照元REQ: `./_log/req/261208_1002_REQ_Interrupt_Ozve_Guide.md`

## 1. 作業目的
外のAI（ゲームのリポジトリで動く AI、claude.ai のチャットの AI）が、このリポジトリのほかのファイルを読まずに作業データ（`.ozve.json`）を書けるように、書き方の資料 `guide/OZVE_GUIDE.md`（Markdown 1本。チャットに貼っても読める）を作る。資料には、作業データの全体の形・図形の種類ごとのキー・色・線・塗り・グラデーション・フォルダ（名前・表示・ロック・不透明度・折りたたみ・複合パス・切り抜き）、エディタでの開き方と書き出したJSとの関係、検査コマンドの使い方、過去のゲームの描画の命令文（`ctx.lineTo` 等）を作業データへ書き直す手順を、短い例つきで書く。
あわせて、資料の JSON の例を資料のファイルから取り出して読み込むテスト（例が古くならない）と、エディタを開かずに作業データ・書き出したJSを検査できるコマンド `tools/check-ozve.js`（エディタの「開く」と同じ規則で読み、読めなかった要素の位置と理由を一覧で出す）を足す。作業データの形・書き出したJSの `draw` の約束を変えるときに資料も直す手順を、ソースの JSDoc に書き足す。
エディタ（`js/`）のふるまい・作業データの形式と版・書き出し形式と版は変えない（`js/` の変更はコメント・JSDoc の書き足しだけ）。

## 2. アーキテクチャ設計

### 最初に決めること1：置き場所と名前
*   **資料**：新しいフォルダ `guide/` に `guide/OZVE_GUIDE.md` の1本だけ。`js/`・`index.html` からは参照しない。読み手はこのリポジトリのほかのファイルを読めない前提で書く（ソース・開発資料・REQ/RES を参照しない。例外は検査コマンドの節のコマンドのパス `D:\ozlab\ozvectoreditor\tools\check-ozve.js` だけ）。Phase の番号・経緯は書かない。日本語で書く。エディタの画面の操作は、開き方と書き出しの関係に要る分（「ファイル」メニューの「開く」「インポート」「出力（JS）」）だけ。
*   **資料の例のテスト**：`test/io/FileContentReader.guide.test.js`（開発資料3章の命名 `<対象モジュール名または機能の名前>[.<観点>].test.js`。対象はエディタの「開く」の入口 `FileContentReader`、観点は資料）。資料のファイルを `node:fs` の `readFileSync` で読む（`new URL('../../guide/OZVE_GUIDE.md', import.meta.url)` を渡す）ため、開発資料3章「自動テスト」の `node:fs` の例外の列挙に足す（最終タスク）。
*   **検査コマンド**：`tools/check-ozve.js`（名前は REQ の例のまま）。`node:fs` と `../js/io/FileContentReader.js` の `FileContentReader` だけを import する。DOM・ブラウザに依存しない。テストは置かない（`tools/check-rules.js` と同じ。`test/` から `tools/` を import する向きは表に無い）。動作はタスクの中で手で確かめ、詳細作業内容に記録する。

### 最初に決めること2：資料の例の印（テストが例を見分ける約束）
*   資料の中のコードのフェンス（行頭の ```` ``` ````）の情報文字列で見分ける。使ってよい情報文字列は次の4つだけで、テストは**ほかの情報文字列（空・`json` を含む）のフェンスがあれば落ちる**（JSON が印の無いフェンスに紛れて確かめられずに残るのを防ぐ）。
    *   ```` ```ozve-document ````：作業データ全体の例（そのまま1つのファイルになる JSON）。
    *   ```` ```ozve-shape ````：図形・フォルダの要素1つ分（JSON のオブジェクト）、または要素の並び（JSON の配列）。作業データの `shapes` の中に入れて使う断片。
    *   ```` ```js ````：描画の命令文の例（確かめない）。
    *   ```` ```text ````：コマンドの使い方・出力の例・報告の書き方の例・誤りの例など、確かめないもの（JSON の誤りの例を見せるときもここに入れ、「誤り」と明記する）。
*   フェンスは入れ子にしない。開きの行は ```` ``` ```` ＋情報文字列だけ（行末の空白は許す）、閉じの行は ```` ``` ```` だけ。
*   資料の第1章に、印の意味を短く書く（「`ozve-document`・`ozve-shape` の印の例は、エディタで開けることを確かめてある」。テストの所在は書かない）。

### 最初に決めること3：資料の例のテストが確かめること（`test/io/FileContentReader.guide.test.js`）
*   資料を読み、フェンスを上から順に取り出す（開きの行の行番号を控え、失敗の文言に入れる）。
*   情報文字列が4つ以外のフェンスが無いこと（あれば行番号つきで落とす）。`ozve-document` のフェンスが1つ以上あること。
*   **`ozve-document`**：`JSON.parse` できる → `FileContentReader.deserializeFromText(本文)` の結果が `ok: true`・`skipped` が0件・`shapes` が1個以上 → 例の `version` が `DocumentSerializer.serialize([]).version`（現行版）と同じ（版を上げるとここで落ち、資料の直しを促す）→ 例の `format` が `DocumentSerializer.serialize([]).format` と同じ。
*   **`ozve-shape`**：`JSON.parse` できる → オブジェクトで `format` のキーを持たない、または配列 → `{ format: 現行の format, version: 現行版, shapes: 配列ならそのまま／オブジェクトなら [それ] }` に包み、`JSON.stringify` して `FileContentReader.deserializeFromText` へ渡し、`ok: true`・`skipped` 0件・`shapes` 1個以上。
*   **書いた値が黙って捨てられていないこと（両方の印）**：読めた `items` を `DocumentSerializer.serialize(items)` で書き直した作業データに、例（断片は包んだもの）に書いたキーと値がそのまま残ること。比べ方：オブジェクトは例に書いたキーだけを、書き直した側の同じキーと再帰で比べる（書き直した側にだけあるキーは見ない）。配列は同じ長さで要素ごとに再帰で比べる。それ以外の値は `===`。
    *   これで、受理しない値の補い（範囲外の `opacity`・両方 `true` の `compound`/`clip`・開いた線の `strokePosition` など、読み飛ばさずに既定へ戻すもの）と、既定値を書いた例（`opacity: 100`・`collapsed: false`・すべて `false` の `corners`・`strokeCap: "butt"` など、書き直すとキーが消えるもの）を見つける。そのため**資料の例には既定値のキーを書かない**（既定値は本文・表で説明する）。
*   失敗の文言には、例の開きの行の行番号と、`skipped` の `path`・`reason`（読み飛ばしのとき）・食い違ったキーの道筋（書いた値が残らないとき）を入れる。
*   `node:test`・`node:assert/strict`・`node:fs` だけを使う。補助関数（フェンスの取り出し・包み・比べ）はテストファイルの中に書き、JSDoc（`@param`・`@returns`）を付ける。`console.warn` は抑止しない（例が正しければ出ない。落ちたときの手がかりになる）。

### 最初に決めること4：検査コマンドの入出力（`tools/check-ozve.js`）
*   使い方：`node tools/check-ozve.js <ファイル>`（リポジトリの外のフォルダからも `node D:\ozlab\ozvectoreditor\tools\check-ozve.js 絵.ozve.json` で動く。ファイルのパスは今のフォルダから読む）。
*   読み方：`fs.readFileSync(引数, 'utf8')`、先頭の BOM（`\uFEFF`）を1つ除く（エディタの読み取り `DocumentFileIO.readText` は `Blob.text()` で BOM を除くため、同じ文字列にする）。判定は `FileContentReader.deserializeFromText(テキスト)` に任せ、規則（JSON か JS かの判別・形式・版・図形の検証）を複製しない。
*   出力（標準出力。1行ずつ）と終了コード（`tools/check-rules.js` にそろえて 0／1／2。ファイルの先頭の概要コメントに書く）：
    *   引数が1つでない：使い方を標準エラーへ出し、終了コード2。
    *   ファイルを読めない：`ファイルを読めません: <引数>（<エラーの message>）` を標準エラーへ出し、終了コード2。
    *   `ok` が偽：`不合格: ファイル全体を読めません: <result.error>`、終了コード1。
    *   `skipped` が1件以上：`不合格: 図形 N 個を読めました。読めなかった要素 M 件:` の後に、1件ずつ `  <位置>（<type。null なら 種類不明>）: <reason>`、終了コード1。
    *   `skipped` が0件で `shapes` が0個：`不合格: 図形が1個もありません`、終了コード1（エディタでは空のキャンバスとして開くが、AIが書いたファイルとしては誤りとみなす）。
    *   `skipped` が0件で `shapes` が1個以上：`合格: 図形 N 個を読めました（読めなかった要素 0 件）`、終了コード0。
    *   位置の書き方：`SkippedShape.path`（例 `[1, 2]`）を `shapes[1].children[2]` の形にする（1つ目は `shapes[i]`、2つ目以降は `.children[j]`）。書き出したJSでは `source` の作業データの中の位置。`source` の無いスプライトのJS（本アプリ以外が作ったJS）では `elements` の中の番号になる（判別を複製しないため、同じ書き方で出す。ファイルの先頭の概要コメントに書く）。
*   読み込みの途中で `DocumentSerializer`・`FileContentReader` が出す `console.warn`（標準エラー）は抑止しない（`console` を書き換えない。グローバルを汚さないため）。標準出力の一覧と同じ内容が標準エラーにも出ることを概要コメントに書く。
*   `process.exitCode` で終了コードを決める（`process.exit` は呼ばない）。関数はすべて JSDoc を付ける（`tools/check-rules.js` の `jsdoc` 検査の対象）。先頭3行以内に責務定義（「責務」の語を含む `/** … */`。5行目までに閉じる）。
*   **import の向きの表との関係**：`tools/ → js/io/` は今の表に無い。表（`PROJECT_ARCHITECTURE.md`）を直せるのは最終タスクだけなので、検査コマンドのタスク（タスク5）では import の行の直前の行に `// check-rules-ignore import: <理由>` を置いて、各タスクの後の `node tools/check-rules.js` を通す。最終タスクで表に `tools/ -> js/io/  出元だけ: check-ozve  先だけ: FileContentReader` の行を足すのと同時に、この例外のコメントの行を消す（表に行が入ると打ち消す違反が無くなり、残すと `[ignore]` の違反になるため）。

### 要件1: 書き方の資料 `guide/OZVE_GUIDE.md`
*   **章立て（見出しはこのとおり。タスク1で目次として先に書き、各タスクが章を末尾へ足していく）**
    1.  `## 1. この資料について`（だれが何に使うか・例の印の意味・この資料だけで読めること）
    2.  `## 2. 作業データの全体の形`（最上位のキー・描画の順・座標・`id`・知らないキー・ファイルの決まり・最小の例・読めないとき）
    3.  `## 3. 図形の種類`（共通のキーの表・四角・円・弧・直線・パス・種類の選び方）
    4.  `## 4. 色・線・塗り`（色の書き方・線・塗り・グラデーション）
    5.  `## 5. フォルダとアイテムの属性`（フォルダの要素・名前・表示・ロック・不透明度・折りたたみ・複合パス・切り抜き・名前とフォルダの付け方）
    6.  `## 6. 完全な例`
    7.  `## 7. エディタで開く・書き出したJSとの関係`
    8.  `## 8. 検査コマンド`
    9.  `## 9. 描画の命令文からの書き直し`
*   **資料に書く事実と出典**（実装AIは各タスクで出典のソースを読み、ここに無いことを推測で書かない。出典で決められない点は資料に書かず、懸念事項に書く）
    *   **2章（全体の形）**：最上位は `{ "format": "oz-vector-editor", "version": 7, "shapes": [...] }`（`DocumentSerializer` の `DOCUMENT_FORMAT`・`CURRENT_DOCUMENT_VERSION`・typedef `DocumentData`）。`shapes` は図形の要素とフォルダの要素の配列で描画の順（先が奥）。フォルダの中身はフォルダの位置に重なる（typedef `DocumentData` の `shapes`）。知らないキーは最上位・図形・フォルダとも読まない（同 typedef）。`id` は検証されず、欠落・重複はエディタが開くときに振り直す（`DocumentSerializer.deserialize` の JSDoc「フォルダのidは検証せず」、`VectorModel.replaceAllShapes` の JSDoc (2)、`ShapeInserter` の `addShapesWithNewIds`）→ 資料では「`id` は省いてよい。書くなら重複しない文字列」。座標は px 相当の数（有限の数。小数も可）、x は右、y は下向き（`Ellipse` のコンストラクタ：上端＝`y1 − ry`）。全体を読めない条件（`DocumentSerializer.deserialize` の JSDoc：オブジェクトでない・`format` 違い・`version` が整数でない／1未満／現行版より大きい・`shapes` が配列でない）と、要素ごとの読み飛ばし（その要素だけ読まずに残りを開く。`ShapeFactory.fromJSON`・各図形の `fromJSON` の `@throws`、`children` が配列でないフォルダ）。JSON は厳密な JSON（コメント・末尾のカンマ不可。`JSON.parse`）で、解析できないと `FileContentReader` が JS として読もうとして「JSONとして解析できず、スプライトのJSからも取り出せません」になる（`FileContentReader.deserializeFromText`）。拡張子は `.ozve.json`（`.json` も選べる。`index.html` の `accept`・`MenuItemRules` の「開く」の `title`）、文字コード UTF-8（先頭の BOM はあってもよい）。
    *   **3章（図形）**：共通のキー（`ShapeDataValidation.validateShapeData` の JSDoc と本文）：`type`（必須）、`points`（必須。種類ごとの点の数ちょうど。パスは2以上、閉じたパスは3以上。各点は有限の `x`・`y`）、`strokeColor`（**必須**。色の文字列か `null`＝線なし。キーを省くとエラー）、`strokeWidth`（省くと2。正の有限の数）、`fillColor`（省くと `null`＝塗りなし）、`strokePosition`・`strokeCap`・`strokeJoin`・`fillGradient`（4章）、`name`・`visible`・`locked`・`opacity`（5章）。各種類（それぞれの `toJSON`・`fromJSON` の JSDoc とクラス JSDoc）：
        *   `rect`：4点（`[0]`→`[1]`→`[2]`→`[3]` の順に結んで閉じる。4点は独立で、回した四角・任意の四角形も書ける）。塗れる。
        *   `circle`：5点。`[0]` 中心、`[1]`・`[2]` で形が決まる（`u = [1] − [0]`・`w = [2] − [0]` を共役な半径として読み、輪郭＝中心＋`u`·cos t − `w`·sin t。`u` が横・`w` が上向きなら縦横に沿った楕円、`u`・`w` が直交し同じ長さなら円。傾いた楕円も書ける）。`[3]`・`[4]` は形に効かない（推す値：`[3]`・`[4]` とも `[1]` と同じ点）。塗れる。
        *   `arc`：`circle` と同じ5点の楕円の半分だけを描く（開始角 π・終了角 2π 固定：`[0] − u` から `[0] + w` を通って `[0] + u` まで。`u` が右・`w` が上向きなら上半分）。半分（媒介変数で180°）でない弧は書けない（パスの曲線の区間で書く。9章）。塗れない（`isFillable` が偽）。推す値：`[3]` は `[0] − u`、`[4]` は `[1]` と同じ点。
        *   `line`：2点（始点・終点）。塗れない。
        *   `path`：`points`、`closed`（必須の真偽値）、`segments`（必須。数は開いたパス `点の数 − 1`、閉じたパス `点の数`。`segments[i]` は `points[i]` → `points[i+1]`、閉じたパスの最後は最後の点→最初の点）。区間は `{ "kind": "line" }`（直線）・`{ "kind": "smooth" }`（頂点を通るなめらかな曲線。形は両端と前後の頂点から決まり、制御点は持たない。`ShapeGeometry.computeSmoothSegmentControls`）・`{ "kind": "bezier", "control1": {x, y}, "control2": {x, y} }`（3次ベジェ。引っ張る点は絶対座標。`control1` が始点側）。`corners`（任意。点と同じ数の真偽値。`true` の点はなめらかな曲線の連なりの途中で角を立てる。効くのは両側とも `smooth` の点だけ。`true` が1つも無いなら書かない）。1つのパスは輪郭1つだけ（穴は複合パスのフォルダ）。閉じたパスは塗れ、開いたパスは塗れない。長さ0の区間も可（`Path` のクラス JSDoc）。
        *   種類の選び方（AIに推す書き方）：形が決まった四角は `rect`、円・楕円（全周）は `circle`、それ以外の多角形・曲線・弧の一部はすべて `path`（曲線は形を正確に決められる `bezier` を推す。`smooth` は頂点を打つだけでなめらかにしたいときに使える）。**読み込み専用の種別の扱い**：`curve`（2次ベジェ。`Curve`）は古いデータのために読めるだけで、エディタのツールは作らない（`ShapeFactory` の `SHAPE_REGISTRY` の `curve` の `create` は `Path` を作る）。資料ではキーを説明せず、「`curve` という種類も読めるが古いデータのためのもの。新しく書かない（2次ベジェはパスの `bezier` に直す。9章の式）」の1文だけ書く（理由は5章の懸念事項）。
    *   **4章（色・線・塗り）**：色は `#rrggbb`（不透明）か `#rrggbbaa`（半透明。`aa` はアルファ00〜ff）の小文字を推す（`edit/ColorRules.js` の先頭「色の持ち方と受け方」：アプリが書く形はこの2つ。読む形は `#`＋16進3・4・6・8桁で、色名・`rgb(...)` は表示できない色として扱われる）。作業データの読み込みは色の文字列の中身を検査しない（`validateShapeData`：文字列かだけ）ので、検査コマンドでも見つからない → 必ずこの形で書く、と書く。線：`strokeColor`・`strokeWidth`、`strokePosition`（`"inside"`・`"outside"`、省くと中央。選べるのは閉じた図形＝`rect`・`circle`・閉じた `path` だけ。開いた線では書かない＝読んでも中央になる。`StrokePosition` の先頭）、`strokeCap`（`"round"`・`"square"`。省くと `"butt"`＝切り落とし。効くのは開いた線）、`strokeJoin`（`"round"`・`"bevel"`。省くと `"miter"`＝とがった角、miterLimit は10固定。効くのは区間のつなぎ目がある図形＝四角・パス）（`StrokeCapJoin` の先頭）。受理しない値（`null` を含む）はその図形の読み飛ばし。塗り：`fillColor` が文字列で塗れる形（`rect`・`circle`・閉じた `path`）のときだけ塗る。塗れない形に書いても描かれない（`null` にしておく）。図形1つの塗りは nonzero（自己交差したパスの中も塗る。`ClipGroupRules` の先頭の注）。描く順は塗り→線（各図形の `draw` の JSDoc）。グラデーション（`FillGradient` の先頭・`isFillGradient`・`fillCurrentPath`）：`{ "type": "linear"|"radial", "stops": [{ "offset": 0, "color": … }, { "offset": 1, "color": … }], "origin": {x, y}, "unitX": {x, y}, "unitY": {x, y} }`。色は2つ（位置0と1）だけ。空間の点 (u, v) は絵の上の `origin + u·(unitX − origin) + v·(unitY − origin)` へ写る。線形は u（`origin` で位置0の色、`unitX` で位置1の色）、円形は √(u² + v²)（`origin` が中心、`unitX`・`unitY` が半径の端）で色が決まる。塗りの有無は `fillColor` だけで決まり、グラデーションで塗るには `fillColor` を文字列にする（その色は描かれない。推す値：位置0の色）。3点が一直線に並ぶ（潰れた）と位置0の色の単色になる。線のグラデーションは無い。受理しない形はその図形の読み飛ばし。例：線形（左右）・円形（中心から）の決め方を1つずつ。
    *   **5章（フォルダ・属性）**：フォルダの要素 `{ "type": "group", "id", "name", "visible", "locked", "opacity", "collapsed", "compound", "clip", "children" }`（`DocumentData` の typedef。`children` は必須の配列で空でもよい、入れ子の深さの制限なし＝`ItemTreeRules` の typedef `Item`）。名前（`ItemAttributeRules.normalizeItemName`・`resolveItems`）：文字列。前後の空白を除き100文字まで。省く（空）と自動の名前「矩形 1」「円 1」「弧 1」「直線 1」「パス 1」「フォルダ 1」（呼び名は `ShapeFactory` の `label`・`GROUP_LABEL`）。`visible`（真偽値。省くと `true`。`false` は描かず書き出したJSにも出ない。フォルダの `false` は中身も隠す＝`ItemStateRules` の `hiddenByAncestor`）、`locked`（省くと `false`。`true` はエディタで変えられない。フォルダのロックは中身にも効く＝`ItemStateRules` の `editable`）。`opacity`（0〜99の整数。省くと100%。100は書かない。範囲外・整数でないは100%に補う＝読み飛ばさない。図形は線と塗りの重なりを含めて1枚の絵として薄くする＝`OpacityLayerRenderer.drawWithOpacity` の JSDoc。フォルダは中身をまとめて薄くし、入れ子は掛け合わせる＝`ItemAttributeRules` の不透明度の決まり。複合パスのフォルダの中のフォルダ・図形の値は効かない＝`ShapeOpacityRules` の先頭）。`collapsed`（`true` のときだけ書く。エディタの図形の一覧で閉じて表示）。役割（`FolderRoleRules` の先頭）：`compound: true` か `clip: true` のどちらか1つ（両方 `true`・`true` 以外の値はふつうのフォルダ）。複合パス（`CompoundPathRules` の `listCompoundPaths`・`CompoundPathRenderer` の先頭）：中の見えている図形（中のフォルダの中を含む）の輪郭を1つのパスにまとめ、一番下（描画順で最初）の図形の線・塗り・グラデーションで evenodd で塗る（重なった所が抜けて穴になる）。中の図形の不透明度・内側のフォルダの役割は効かない。切り抜き（`ClipGroupRules` の先頭）：`children[0]`（一番下）の形の内側だけに、それより上の中身を描く。効くのは、直下が2つ以上で、一番下が塗れる形（`rect`・`circle`・閉じた `path`）か複合パスのフォルダのとき（それ以外はふつうのフォルダと同じ）。形は輪郭の内側（線の太さを含まない。evenodd）。一番下自身はそのまま描かれる（形だけ貸したいときは `fillColor`・`strokeColor` とも `null` にする＝図形の `draw` は塗りも線も無いと何も描かない）。一番下を `visible: false` にすると、上の中身も描かれない。切り抜きの中に切り抜きを入れられる。複合パスのフォルダの中では切り抜きは効かない。名前とフォルダの付け方（AIに推す書き方）：部位ごとに分かりやすい名前を付け、フォルダにまとめると人が編集しやすい（例：「機体」フォルダの中に「胴体」「左翼」「右翼」「窓」）。
    *   **6章（完全な例）**：`ozve-document` の小さな絵1つ。複数の種類の図形（四角・円・パスは必ず。弧・直線のどれかも）とフォルダ（入れ子・名前）を含み、線の端・角・線の位置・グラデーション・不透明度・複合パス（穴）・切り抜きのうち、少なくとも複合パスと切り抜きとグラデーションを含む。既定値のキーは書かない（最初に決めること3）。
    *   **7章（エディタとの関係。REQ【前提】現場設計の決定のとおり）**：エディタは作業データのファイルを書き出さない（`CanvasFileOperations` のクラス JSDoc「作業データファイル（`.ozve.json`）の出力は持たない」）。「ファイル」メニューの「開く」（新しいキャンバスとして開く）・「インポート」（開いているキャンバスへ追加。ファイルの座標のまま入る）で、作業データの JSON と本アプリが書き出したスプライトのJSを読む（`MenuItemRules` の `title`・`CanvasFileOperations` の ■ 開く・■ インポート）。一部の図形が読めないときは読めた図形で開き、「読めなかった」旨の通知が出る（件数だけで理由は出ない→検査コマンドで理由を見る）。全部読めない・全体を読めないときは開かない。図形が0個（フォルダだけを含む）のファイルは空のキャンバスとして開く（`CanvasFileOperations` の ■ 読み込みの判定の表）。「出力（JS）」で書き出すJSには同じ作業データが `source` に入り、そのJSを「開く」で開き直して編集を続けられる（以後はJSが編集の元になる。`SpriteSerializer.serialize` の JSDoc・`FileContentReader` の判別の表）。書き出したJSは既定の export の `draw(ctx)` を持ち、作業データの座標のまま原点(0, 0)を基準に描く（外枠に合わせて動かさない）。使う側は位置・回転を `ctx` に設定してから `draw(ctx)` を呼ぶ（`CodeExporter.toModuleText` の JSDoc）。隠した図形（`visible: false`）は書き出したJSでは描かれない（`SpriteSerializer.serialize` の JSDoc：すべて隠れていれば `elements` は空）。
    *   **8章（検査コマンド）**：最初に決めること4の出力と終了コード。コマンドを動かせない環境（チャット等）では飛ばしてよい。読めなかった要素の理由は図形クラスの検証の文（例 `Rect.fromJSON: pointsが4要素の配列ではありません`）がそのまま出る。色の文字列の中身・既定へ補われる値（範囲外の不透明度など）は検査で見つからないので、4章・5章の決まりどおりに書く。
*   **AIに推す書き方**は、各章の末尾に「書き方のこつ」として短く書く（3章：種類の選び方、4章：色は小文字の16進・既定値のキーは書かない、5章：名前とフォルダ、6章の前置き：書いた後に検査コマンドで確かめる）。

### 要件2: 描画の命令文からの書き直しの手順（資料の9章）
*   **節立て**：`### 9.1 流れ`・`### 9.2 1つの状態に決める`・`### 9.3 座標の約束と変換の展開`・`### 9.4 命令ごとの対応`・`### 9.5 写せない表現の代用と省略`・`### 9.6 名前とフォルダ`・`### 9.7 検査`・`### 9.8 報告`・`### 9.9 例`。
*   **9.2**：ループ・乱数・ゲームの状態による分岐・アニメーションのコマを、代表の1つに決めて具体的な座標に展開する（乱数は1つの値に、コマは1つ（例：0コマ目）に）。決めた状態は報告に書く。
*   **9.3（REQ【前提】座標の約束のとおり）**：命令文の座標は、ゲームの `translate` 等を当てた後の局所の座標のまま使う（そうすれば書き出したJSの `draw(ctx)` を元の描画の関数の代わりに呼べば同じ場所に描かれる）。描画の関数の中の `translate`・`rotate`・`scale`・`transform`・`save`/`restore` は、AIが点に当てて展開する（点は点を足した時点の変換、グラデーションの座標と `lineWidth` は `fill`・`stroke` を呼んだ時点の変換を当てる＝Canvas の決まり）。`circle`・`arc`・`rect` は5点・4点に変換をそのまま当てればよい（回転・縦横別の拡大でも形が保たれる。`Ellipse`・`Rect` の `createTransformed` と同じ考え方）。`bezier` の引っ張る点・グラデーションの3点も同じ変換を当てる。線の太さは変換で変わらないので、拡大の倍率を掛けて書く（縦横で倍率が違うときは近い値にし、代用として報告）。`setTransform`・`resetTransform` で局所の座標の外へ出る描き方は写せない（代用・省略として報告）。
*   **9.4 命令ごとの対応**（表で書く）：
    *   `beginPath`：新しい図形の始まり。`moveTo`/`lineTo`：パスの点と `line` の区間。`bezierCurveTo(c1, c2, p)`：`bezier` の区間（`control1`＝c1、`control2`＝c2）。`quadraticCurveTo(q, p)`（直前の点 p0）：`bezier` に直す（`control1 = p0 + 2/3·(q − p0)`、`control2 = p + 2/3·(q − p)`。形は同じ）。`closePath`：`closed: true`（最後の点が最初の点と同じなら最後の点を除く）。サブパス（途中の `moveTo`）ごとに図形を分ける。
    *   `arc(x, y, r, a0, a1, ccw)`：全周なら `circle`（`[0]`＝(x, y)、`[1]`＝(x + r, y)、`[2]`＝(x, y − r)、`[3]`・`[4]`＝`[1]`）。ちょうど半周の弧だけを線で描くなら `arc`（`u` は終点−中心、`w` は弧の真ん中の点−中心）。それ以外（パスの一部・半周でない）は `path` の `bezier` の区間で近似する（90°以下に分け、角 θ の弧1つ分は `k = 4/3·tan(θ/4)` として、始点・終点での接線の向きに半径×k だけ離した点を引っ張る点にする。角は y 下向きで時計回りが正＝Canvas と同じ）。`arcTo` も直線と弧に分けて同じく。`ellipse(x, y, rx, ry, rot, a0, a1)`：全周なら `circle`（`[1]` ＝中心＋(rx·cos rot, rx·sin rot)、`[2]`＝中心＋(ry·sin rot, −ry·cos rot)）、それ以外は `bezier` で近似。
    *   `rect(x, y, w, h)`・`fillRect`・`strokeRect`：`rect`（点は (x, y)・(x + w, y)・(x + w, y + h)・(x, y + h)。`fillRect` は線なし、`strokeRect` は塗りなし）。`roundRect`：閉じた `path`（直線の区間と、角ごとに `bezier` 1つ（引っ張る点は角の丸みの端から角の頂点へ向けて 半径×0.5523 の所））。`clearRect`：省く（省略として報告する）。
    *   `fill()`：`fillColor`＝その時の `fillStyle`。`stroke()`：`strokeColor`＝`strokeStyle`、`strokeWidth`＝`lineWidth`。片方だけなら他方は `null`。同じパスを塗ってから線を引くなら1つの図形（エディタも塗り→線の順）。線を引いてから塗る・開いたサブパスを塗りつつ開いたまま線を引く（Canvas の `fill` は暗に閉じる）ときは、塗りの図形（閉じた `path`、`strokeColor: null`）と線の図形（`fillColor: null`）の2つに分け、元の順に並べる。
    *   `fill('evenodd')`・穴のある形：複合パスのフォルダ（`compound: true`）にサブパスごとの図形を入れ、スタイルは一番下（最初）の図形に書く（ほかの図形にも同じスタイルを書いておく）。nonzero の `fill()` でも、内側のサブパスが穴になっている（逆回り）なら複合パスにする。穴でないなら別の図形のまま。
    *   `fillStyle`・`strokeStyle` の色：`#rrggbb`・`#rrggbbaa` に直す（色名・`rgb()`・`rgba()`・`hsl()` も。アルファ a は `aa = round(a × 255)` の16進2桁）。`lineWidth`→`strokeWidth`、`lineCap`→`strokeCap`、`lineJoin`→`strokeJoin`（同じ文字列。既定値なら書かない）。`miterLimit` は10固定（違う値は代用として報告）。
    *   `globalAlpha`：Canvas は塗り・線ごとに薄くするので、色のアルファに掛けて写す（`#rrggbbaa`。グラデーションの色も）。図形・フォルダの `opacity` は「重なりを含めて1枚の絵として薄くする」ので、元の描き方が一群をまとめて薄くしている（画面外のキャンバスに描いてから薄く貼る等）ときに使う。
    *   `createLinearGradient(x0, y0, x1, y1)`：`linear`、`origin`＝(x0, y0)、`unitX`＝(x1, y1)、`unitY`＝`origin` から `unitX − origin` を90°回した点（一直線に並ばなければよい）。`createRadialGradient(x0, y0, r0, x1, y1, r1)`：中心が同じで r0 = 0 のときだけそのまま写せる（`radial`、`origin`＝中心、`unitX`＝中心＋(r1, 0)、`unitY`＝中心＋(0, r1)）。それ以外は近い形で代用。`addColorStop` が3つ以上・位置が0と1でないときは両端の2色で代用。線の `strokeStyle` のグラデーションは1色で代用。
    *   `clip()`：切り抜きのフォルダ（`clip: true`）。一番下にクリップの形（閉じた図形。形だけ貸すなら `fillColor`・`strokeColor` とも `null`）、その上に `restore` までに描いたもの。サブパスが複数・`clip('evenodd')` なら一番下を複合パスのフォルダにする。クリップの中のクリップは切り抜きのフォルダの中の切り抜きのフォルダ。
    *   `save`/`restore`：変換・スタイル・クリップの範囲の区切りとして展開に使う。
    *   `Path2D`：中身の命令を同じく写す。
*   **9.5（REQ【前提】写せない表現の扱いのとおり）**：近い形が明らかなものは近い形で代用（破線→実線、3色以上のグラデーション→両端の2色、線のグラデーション→1色、中心のずれた・内側の半径のある円形グラデーション→近い円形、描画モード `globalCompositeOperation`→ふつうの重ね、先細りの線→一定の太さ、など）、無理なもの（影 `shadow*`・文字 `fillText`/`strokeText`・画像 `drawImage`・パターン `createPattern`・`filter` など）は省く。代用・省略したものは必ず報告の一覧に入れる。
*   **9.6**：5章の名前とフォルダの付け方に従う（元のコードの関数名・コメント・変数名から部位の名前を付ける）。
*   **9.7**：書いた後に検査コマンドで確かめ、不合格なら直す（動かせない環境では飛ばす）。
*   **9.8**：最後に必ず人へ報告する：代用したもの（元の表現→代用した形、どの図形か）・省いたもの（元の表現、どの部分か）・9.2で決めた状態・原点(0, 0)の位置（絵のどこが原点か）・検査の結果。報告の書き方の例を ```` ```text ```` で示す。
*   **9.9 例**：短い命令文（```` ```js ````）と、それを書き直した作業データ（```` ```ozve-document ````）の対を1つ。命令文には少なくとも、`translate`（または `scale`）の展開・`moveTo`/`lineTo`/`closePath`・`quadraticCurveTo`（`bezier` への直し）・全周の `arc`（`circle`）・`fill` と `stroke`・`globalAlpha` か `rgba()`（色のアルファ）・代用か省略になる命令（`setLineDash` か `fillText`）を含める。座標は手で検算できる整数・簡単な値にする（例：2次ベジェ (0, 0)・(30, −30)・(60, 0) → `control1` (20, −20)・`control2` (40, −20)）。続けて、その書き直しの報告の例（```` ```text ````）を置く。

### 要件3: 検査コマンド
*   最初に決めること4のとおり。

### 要件4: 資料の例のテスト
*   最初に決めること2・3のとおり。

### 要件5: 資料を古くしない決まり（コメント・JSDoc だけ）
*   `js/io/DocumentSerializer.js`
    *   `MIGRATIONS` の JSDoc「版を追加する手順」に5番目を足す：「5. 外のAIに渡す書き方の資料 `guide/OZVE_GUIDE.md` の版の値・変わったキーの説明と例を直す（例の `version` が現行版と違うと `test/io/FileContentReader.guide.test.js` が落ちる）」。
    *   `CURRENT_DOCUMENT_VERSION` の JSDoc に1行：「版を上げずに図形・フォルダの要素のキー・値を足す・変えるときも、`guide/OZVE_GUIDE.md` の説明と例を直す」。
*   `js/core/ShapeFactory.js` の先頭の「図形種別の追加手順」に5番目を足す：「5. `guide/OZVE_GUIDE.md` の3章へ種類の節（キー・点の約束・例）を足す」。
*   `js/io/CodeExporter.js` の `toModuleText` の JSDoc に1行：「`draw` の約束（原点(0, 0)を基準に描くこと・使い方）を変えるときは、`guide/OZVE_GUIDE.md` の「エディタで開く・書き出したJSとの関係」の章も直す」。
*   どれもコードの行は変えない。

### 要件6: 変えないこと（確認）
*   `js/` のコードの行（コメント以外）・作業データの形式と版（`CURRENT_DOCUMENT_VERSION` は7のまま）・書き出し形式と版・`FileContentReader`・`DocumentSerializer` の読み方は変えない。各タスクで `node --test` が全件合格し、既存のテストを1件も直さないことで確かめる。全タスクの後の通しの監査で、`js/` の差分がコメント・JSDoc の行だけであることを見る。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./guide/`（新規）- 外のAIが読む作業データの書き方の資料
    *   `./tools/` - 開発用の検査のスクリプト（`check-ozve.js` を新規）
    *   `./test/io/` - 作業データの読み込みのテスト（`FileContentReader.guide.test.js` を新規）
    *   `./js/io/`・`./js/core/` - JSDoc・コメントの書き足しだけ
*   **関連する論理クラス**: `FileContentReader`（開く・インポートの読み込みの入口。テストと検査コマンドが呼ぶ）、`DocumentSerializer`（作業データの形式・版・読み飛ばし。現行版・形式の識別子をテストが `serialize` の出力から読む）、`ShapeFactory`・図形クラス `Rect`・`Ellipse`・`Line`・`Path`（・`Curve`）と共通の関数 `ShapeDataValidation`・`StrokePosition`・`StrokeCapJoin`・`FillGradient`（資料の出典）、`ItemAttributeRules`・`ItemTreeRules`・`FolderRoleRules`・`ClipGroupRules`・`CompoundPathRules`（資料の出典）、`SpriteSerializer`・`CodeExporter`（書き出したJSとの関係の出典。`toModuleText` の JSDoc に手順を足す）。

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**
    *   `io/`：作業データ形式の変換・スプライト（書き出し形式）の組み立て・書き出したスプライトJSのPNG用の<canvas>への描き出し・開く／インポートで選ばれたファイルの中身の判別・保存先（IndexedDB のキャンバスの記録と下絵の記録・localStorage）とファイルの読み書き（読み取り（画像のデコードを含む）・ダウンロード）のみ
    *   `test/`：自動テスト（node --test でのみ実行。js/ を import し、index.html・js/からは参照しない）。中はjs/の構成に合わせる
    *   `tools/`：開発用の検査のスクリプト（node で実行し、node: だけを import する。index.html・js/・test/ からは参照しない）→ 本REQで `check-ozve` が `js/io/FileContentReader` を import する（最終タスクで地図と表を直すまで、例外のコメントで通す）。
    *   import してよい向き（1章の文と表の行）：「import してよい向きは次の表だけ。`tools/check-rules.js` がこの表を読んで照らす（書式・照らし方の細部はそのファイルにある）。」、表の行 `test/          -> js/ node:`・`tools/         -> node:`。
*   **責務の持ち主（同2章。該当する行を原文どおりに写し、本REQでの扱いは「→ 本REQ：」の後に書く）**
    *   作業データの形式とその版 → `js/io/DocumentSerializer.js` だけ
        *   → 本REQ：資料は外の読み手への写しで、コードではない。版はテストで、キーの変更はソースの手順で同期させる。
    *   スプライトデータ形式の識別子とその版 → `js/io/SpriteSerializer.js` だけ
    *   色の文字列の読み書きと受理（16進の形）・色相/彩度/明度との変換・アルファと不透明度の%の換算 → `js/edit/ColorRules.js` だけ（`StylePanelRules` の `toColorInputValue` はこれを呼ぶ入口）
        *   → 本REQ：資料は書く形を説明するだけで、検査コマンドは色を検査しない。
    *   線の位置を選べるか（閉じた図形か）を図形の線の位置の値（選べない形は `null`）に表すこと → `js/shapes/StrokePosition.js` の `resolveStrokePosition` だけ（`shapes/` の外は図形の `strokePosition` の値を読むだけ）
    *   線の端・角が効くか（開いた線か・角のある図形か）の判定 → `js/shapes/StrokeCapJoin.js` の `resolveStrokeCapJoinUse` だけ（`shapes/` の外は図形の共通メソッド `getStrokeCapJoinUse()` の結果を読むだけ）
    *   まとめて薄くする描き方（画面外のキャンバスの大きさ・位置の求め方・`globalAlpha` の掛け方・落とし方） → `js/core/OpacityLayerRenderer.js` の `drawWithOpacity` だけ（書き出したJSの `draw` は `js/io/CodeExporter.js` の `DRAW_SOURCE` に写し、一致テストで確かめる）
    *   図形・フォルダの不透明度の効く値（複合パスのフォルダの中は効かない）と欄の対象 → `js/core/ShapeOpacityRules.js` の `collectShapeOpacities`・`listGroupOpacityLayers`・`selectOpacityTargets` だけ
    *   フォルダの役割（ふつう・複合パス・切り抜きのどれか1つ）のキーの読み書き → `js/core/FolderRoleRules.js` だけ（作業データの読み書きの `DocumentSerializer` を除く）
    *   効いている切り抜き（一番下が形を貸せるか・形を貸す範囲・隠れたとき）と形の内側の判定 → `js/core/ClipGroupRules.js` だけ（描画・当たり判定・一覧・書き出しはその答えを使う）
    *   描く単位（図形1つ・複合パス1つ・不透明度が100%未満のフォルダの入れ子・切り抜きのフォルダの入れ子）の作り方 → `js/core/CompoundPathRules.js` の `buildDrawUnits` だけ（エディタの描画と書き出しが同じ単位を使う）
    *   グラデーションの値の決まり（種類・色の並び・座標の持ち方・受理）と変形に合わせて動かす計算 → `js/shapes/FillGradient.js` だけ
*   **関連するファイルの先頭の責務定義（要約。原文は各ファイルの先頭）**
    *   `js/io/FileContentReader.js`：開く・インポートで選ばれたファイルのテキストを中身で判別し（作業データのJSON・スプライトのJS）、作業データ（スプライトは `source`、無ければ `elements` から組み立てた図形データ）を `DocumentSerializer` へ渡す読み込みの入口。JSは実行しない。DOMに依存しない。
    *   `js/io/DocumentSerializer.js`：作業データ形式のシリアライズ・デシリアライズと旧版からのマイグレーション。図形単位の変換は `ShapeFactory`・図形クラスへ委譲。
    *   `js/core/ShapeFactory.js`：図形種別一覧の正本（対応表）と、種別に応じたインスタンス生成・図形データからの復元の振り分け。
    *   `js/io/CodeExporter.js`：スプライトJS（ESモジュール）のテキストの形（組み立てと、実行せずに埋め込んだスプライトデータを取り出すこと）。
    *   `tools/check-rules.js`：リポジトリの全 .js を読み、機械的に判定できる決まりを確かめて違反を出力する開発用の検査スクリプト（`header`・`jsdoc`・`import` の検査。`tools/` も対象）。
*   **開発資料3章「自動テスト」（要約）**：命名 `<対象モジュール名または機能の名前>[.<観点>].test.js`。先頭行に単一責務の JSDoc（3行以内）、補助関数にも JSDoc。`node:test`・`node:assert/strict` だけを使う（例外の列挙あり）。対象は相対パスで import し、公開 API だけを通す。テストのためにソースを変えない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   **1章 層の地図**：
    *   `guide/` の行を足す（`tools/` の後）：`├── guide/         # 外のAI（このリポジトリを読めない）が作業データを書くための資料（Markdown 1本）。index.html・js/ からは参照しない。例は test/ のテストが読み込んで確かめる`。
    *   `tools/` の行の文言を直す：`# 開発用の検査のスクリプト（node で実行し、node: と js/io/ を import する（細部は下の表）。index.html・js/・test/ からは参照しない）`（出元・先のファイルは import してよい向きの表だけに書く）。
*   **1章 import してよい向きの表**：`tools/         -> node:` の次に `tools/         -> js/io/      出元だけ: check-ozve  先だけ: FileContentReader` の行を足す（同時に `tools/check-ozve.js` の例外のコメントの行を消す）。
*   **3章「自動テスト」の書き方**：`node:fs` などの例外の列挙に「`test/io/FileContentReader.guide.test.js` は `node:fs` も使う（資料 `guide/OZVE_GUIDE.md` を読む）」を足す。
*   **3章「検査コマンド」**：「作業データ・書き出したJSのファイルの検査は `node tools/check-ozve.js <ファイル>`（出力・終了コードはそのファイルの先頭）」を足す。
*   **3章「ソースの外の資料」**：「`guide/OZVE_GUIDE.md`（位置づけは1章の層の地図）は、作業データの形・書き出したJSの `draw` の約束を変えたら直す（直す手順は「複数のファイルに書き足す手順」の項を参照）」を足す。
*   **3章「複数のファイルに書き足す手順」**：今の列挙（抜粋：図形種別の追加 → `js/core/ShapeFactory.js` の先頭、作業データの版の追加 → `js/io/DocumentSerializer.js` の `MIGRATIONS` の JSDoc、ほか）に、「版を上げない作業データの要素のキー・値の追加・変更 → `js/io/DocumentSerializer.js` の `CURRENT_DOCUMENT_VERSION` の JSDoc、書き出したJSの `draw` の約束の変更 → `js/io/CodeExporter.js` の `toModuleText` の JSDoc」を足す（どちらも資料 `guide/OZVE_GUIDE.md` を直す手順。要件5で足す）。

## 3. タスクリスト
各タスクの終わりで、リポジトリのルートで `node --test` が全件合格（`fail 0`）し、`node tools/check-rules.js` が終了コード0になること。既存のテストは直さない。資料の本文は、出典のソースを読んで確かめた事実だけを書く（「資料に書く事実と出典」）。各タスクの完了時に、そのタスクの詳細作業内容（4章）を記入し、該当タスクを `[x]` にする。開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が出ると分かったときは、資料本体は直さず『開発資料の更新予定』欄に追記する。

*   [x] タスク1: 資料の骨組み（目次・1章・2章）と資料の例のテスト
    *   **監査** : あり（新しいテストの仕組み・資料の本文＝ソースの事実との照合が要る）
    *   **対象ファイル** :
        *   `./guide/OZVE_GUIDE.md` :（新規）
        *   `./test/io/FileContentReader.guide.test.js` :（新規）
    *   **作業内容** :
        *   `guide/OZVE_GUIDE.md` を作り、表題（`# OZ Vector Editor 作業データ（.ozve.json）の書き方`）・前書き（2〜3行）・目次（要件1の章立ての9章の見出しをすべて）・`## 1. この資料について`・`## 2. 作業データの全体の形` を書く（「資料に書く事実と出典」の1章・2章の項。2章に最小の `ozve-document` の例を1つ：図形1つ以上、既定値のキーなし）。
        *   `test/io/FileContentReader.guide.test.js` を作る（最初に決めること2・3のとおり。先頭に単一責務の JSDoc、補助関数に JSDoc）。
        *   `node --test` で新しいテストが資料の例を確かめて合格すること、わざと例を壊すと（例：`strokeColor` を消す・`opacity: 100` を書く・`json` のフェンスを足す）落ちることを手元で確かめてから元に戻し、詳細作業内容に記録する。

*   [x] タスク2: 資料の3章（図形の種類）
    *   **監査** : あり（資料の本文。`fromJSON`・JSDoc との照合が要る）
    *   **対象ファイル** :
        *   `./guide/OZVE_GUIDE.md` :（更新。末尾に3章を足す）
    *   **作業内容** :
        *   `## 3. 図形の種類` を書く：共通のキーの表（キー・必須か・省いたときの値・受理する値）、`rect`・`circle`・`arc`・`line`・`path` の節（点の約束・塗れるか・`ozve-shape` の例を1つずつ。パスは `line`/`bezier` の例と `smooth`＋`corners` の例）、種類の選び方（書き方のこつ）と `curve` の1文。出典は「資料に書く事実と出典」の3章の項（`ShapeDataValidation`・各図形クラスの `toJSON`・`fromJSON`・クラス JSDoc・`Ellipse` のコンストラクタと `#readGeometry`・`ShapeGeometry.computeSmoothSegmentControls`・`ShapeFactory`）。
        *   円・弧の点の例は、`u`・`w` の向きと推す `[3]`・`[4]` の値に合わせる。

*   [x] タスク3: 資料の4章（色・線・塗り・グラデーション）
    *   **監査** : あり（資料の本文。`ShapeDataValidation`・`StrokePosition`・`StrokeCapJoin`・`FillGradient` との照合が要る）
    *   **対象ファイル** :
        *   `./guide/OZVE_GUIDE.md` :（更新。末尾に4章を足す）
    *   **作業内容** :
        *   `## 4. 色・線・塗り` を書く：色の書き方、線（`strokeColor`・`strokeWidth`・`strokePosition`・`strokeCap`・`strokeJoin`）、塗り（`fillColor`・塗れる形・nonzero・塗り→線の順）、グラデーション（形・線形/円形の色の決まり・`fillColor` との関係・潰れた軸・2色だけ）。`ozve-shape` の例：線の端・角・線の位置を使う図形を1つ以上、線形・円形のグラデーションを1つずつ。書き方のこつ（色は小文字の16進・既定値のキーは書かない）。出典は「資料に書く事実と出典」の4章の項。

*   [x] タスク4: 資料の5章（フォルダとアイテムの属性）と6章（完全な例）
    *   **監査** : あり（資料の本文。`DocumentSerializer`・`ItemAttributeRules`・`FolderRoleRules`・`ClipGroupRules`・`CompoundPathRules` との照合が要る）
    *   **対象ファイル** :
        *   `./guide/OZVE_GUIDE.md` :（更新。末尾に5章・6章を足す）
    *   **作業内容** :
        *   `## 5. フォルダとアイテムの属性` を書く：フォルダの要素のキー、名前・表示・ロック・不透明度・折りたたみ、複合パス、切り抜き、名前とフォルダの付け方（書き方のこつ）。`ozve-shape` の例：入れ子のフォルダ（名前つき）・不透明度のあるフォルダ・複合パス（穴のあいた形）・切り抜き（形だけ貸す一番下）を1つ以上ずつ（1つの例に複数を含めてよい）。
        *   `## 6. 完全な例` を書く：前置き（書いた後に検査コマンドで確かめる）と `ozve-document` の小さな絵1つ（「資料に書く事実と出典」の6章の項）。出典は同5章・6章の項。

*   [x] タスク5: 検査コマンド `tools/check-ozve.js`
    *   **監査** : あり（新しい仕組み・`tools/` から `js/io/` への新しい import の向き）
    *   **対象ファイル** :
        *   `./tools/check-ozve.js` :（新規）
    *   **作業内容** :
        *   最初に決めること4のとおりに作る。先頭に責務定義（3行以内）、続けて概要のコメント（使い方・読み方・出力・終了コード・位置の書き方・`console.warn` が標準エラーに出ること）。関数はすべて JSDoc（`@param`・`@returns`）。
        *   `FileContentReader` の import の行の直前の行に `// check-rules-ignore import: <理由（向きの表に tools/ → js/io/ の行が入るまでの例外。表に行を足すときにこの行を消す）>` を置く。
        *   `node tools/check-rules.js` が終了コード0になることを確かめる。
        *   リポジトリの外の一時フォルダ（OS の一時フォルダ）に次のファイルを作って手で動かし、出力と終了コードを詳細作業内容に記録して、ファイルを消す：資料2章の例の写し（合格・0）、本アプリの形のスプライトのJS（`node -e` などで `SpriteSerializer.serialize` と `CodeExporter.toModuleText` から作る。合格・0）、図形の点を1つ消した・`strokeColor` を数にした・`children` を配列でなくした作業データ（不合格・位置と理由・1）、JSON の文法の誤り（不合格・全体を読めない・1）、`format` 違い（1）、図形0個（1）、引数なし（2）、無いファイル（2）。

*   [x] タスク6: 資料の7章（エディタとの関係）と8章（検査コマンド）
    *   **監査** : あり（資料の本文。`CanvasFileOperations`・`FileContentReader`・`SpriteSerializer`・`CodeExporter`・`tools/check-ozve.js` との照合が要る）
    *   **対象ファイル** :
        *   `./guide/OZVE_GUIDE.md` :（更新。末尾に7章・8章を足す）
    *   **作業内容** :
        *   `## 7. エディタで開く・書き出したJSとの関係` を書く（「資料に書く事実と出典」の7章の項。REQ【前提】現場設計の決定「エディタとの関係」のとおり）。書き出したJSの使い方の短い例を ```` ```js ```` で1つ（位置を `ctx` に設定してから `draw(ctx)`）。
        *   `## 8. 検査コマンド` を書く：使い方（`node D:\ozlab\ozvectoreditor\tools\check-ozve.js 絵.ozve.json`）、合格・不合格の出力の例（```` ```text ````。タスク5で記録した実際の出力に合わせる）、終了コード、動かせない環境では飛ばしてよいこと、検査で見つからないもの（色の文字列の中身・既定へ補われる値）。

*   [x] タスク7: 資料の9章（描画の命令文からの書き直し）
    *   **監査** : あり（資料の本文。命令の対応・変換の展開の式・例の座標の検算が要る）
    *   **対象ファイル** :
        *   `./guide/OZVE_GUIDE.md` :（更新。末尾に9章を足す）
    *   **作業内容** :
        *   `## 9. 描画の命令文からの書き直し` を、要件2の節立て・中身のとおりに書く（9.1〜9.9）。9.4 は表にする。9.9 は命令文（```` ```js ````）・書き直した作業データ（```` ```ozve-document ````）・報告の例（```` ```text ````）の3つ。
        *   9.9 の作業データの各座標を命令文から手で検算し、詳細作業内容に検算の要点（変換を当てた点・2次ベジェから直した引っ張る点・色のアルファ）を書く。

*   [x] タスク8: 資料を古くしない決まりをソースの JSDoc・コメントに書き足す
    *   **監査** : なし（コメント・JSDoc の文言だけ）
    *   **対象ファイル** :
        *   `./js/io/DocumentSerializer.js` :（更新。`MIGRATIONS`・`CURRENT_DOCUMENT_VERSION` の JSDoc だけ）
        *   `./js/core/ShapeFactory.js` :（更新。先頭の「図形種別の追加手順」のコメントだけ）
        *   `./js/io/CodeExporter.js` :（更新。`toModuleText` の JSDoc だけ）
    *   **作業内容** :
        *   要件5のとおりに1行（手順の1項）ずつ足す。コードの行・ほかのコメントは変えない。

*   [x] タスク9: JSDoc の記載漏れの確認と作業レポートの完成
    *   **監査** : あり（資料 `guide/OZVE_GUIDE.md` の食い違いを直したときは、直した記述をソースと照らす）
    *   **対象ファイル** :
        *   `./guide/OZVE_GUIDE.md` :（更新。通して読んで見つけた食い違い・書き方の直しだけ）
        *   `./_log/res/261208_1011_RES_Interrupt_Ozve_Guide.md` :（更新）
    *   **作業内容** :
        *   タスク1・5・8で足した・直した `.js`（`test/io/FileContentReader.guide.test.js`・`tools/check-ozve.js`・`js/io/DocumentSerializer.js`・`js/core/ShapeFactory.js`・`js/io/CodeExporter.js`）の先頭の責務定義・関数の JSDoc に漏れが無いことを確かめる（`node tools/check-rules.js` と目視）。
        *   資料 `guide/OZVE_GUIDE.md` を通して読み、目次と見出しの一致・章の間の食い違い・このリポジトリのほかのファイルを読まないと分からない書き方（ソースのクラス名・関数名・開発資料への参照など。検査コマンドのパスは例外）・Phase の番号や経緯が無いことを確かめる（見つけたら直す。直したことを記録する）。
        *   各タスクの詳細作業内容がそろっていることを確かめ、『開発資料の更新予定』に追記が要るか確かめる（資料本体は直さない）。

*   [x] タスク10: 開発資料への反映（最終タスク）
    *   **監査** : あり（`PROJECT_ARCHITECTURE.md` の import してよい向きの表の行の追加と `tools/check-ozve.js` の例外のコメントの削除を対にして変える、ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
        *   `./tools/check-ozve.js` :（更新。`// check-rules-ignore import:` の1行を消すだけ）
    *   **作業内容** :
        *   『開発資料の更新予定』の各項を、資料冒頭の記載基準に従って反映する（今の形だけを書く。Phase の番号・経緯・REQ/RES への参照は書かない）。
        *   import してよい向きの表に `tools/ -> js/io/` の行を足すのと同時に、`tools/check-ozve.js` の例外のコメントの行を消す。`node tools/check-rules.js` が終了コード0、`node --test` が全件合格になることを確かめる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 資料の骨組み（目次・1章・2章）と資料の例のテスト
*   **作業内容** :
    *   `guide/OZVE_GUIDE.md` を新規作成：表題・前書き・目次（9章分）・1章（読み手・例の印の4つの表・テストで確かめてある旨）・2章（最上位のキー・描画の順・座標・`id`・ファイルの決まり・読めないとき・最小の `ozve-document` の例＝四角1つ、既定値のキーなし）。3章以降は後続タスクが末尾へ足す。出典は `DocumentSerializer` の typedef・`deserialize` の JSDoc、`FileContentReader`、`ShapeDataValidation`。
    *   `test/io/FileContentReader.guide.test.js` を新規作成（`node:test`・`node:assert/strict`・`node:fs` のみ。補助関数 `extractFences`・`wrapFragment`・`collectDiffs`・`assertReadable` に JSDoc）。フェンスの情報文字列の検査（4つ以外は行番号つきで落とす・`ozve-document` が1つ以上）、`ozve-document` は format・version が現行と同じ＋読める・読み飛ばし0・図形1個以上・書いた値が残る、`ozve-shape` は包んで同じ検査。
    *   確認：`node --test` 全件合格（5792件、fail 0）、`node tools/check-rules.js` は違反0件。手で壊して落ちることを確認して元に戻した：`strokeColor` を消す（読み飛ばし・理由つきで落ちる）、`opacity: 100` を足す（「書いた値が残りません」で落ちる）、`json` のフェンスを足す（「107行目」で落ちる）。
    *   `ozve-shape` の分岐は、この時点で資料に例が無いためテストの個別の実行は未確認（タスク2以降の例で確かめられる）。

### タスク2: 資料の3章（図形の種類）
*   **作業内容** :
    *   `guide/OZVE_GUIDE.md` の末尾に `## 3. 図形の種類` を追加（3.1 共通のキーの表、3.2 rect、3.3 circle、3.4 arc、3.5 line、3.6 path（line＋bezier の閉じたパスの例）、3.7 smooth＋corners の例、3.8 書き方のこつ・`curve` の1文）。出典は `ShapeDataValidation.validateShapeData`、`Ellipse`・`Path` のクラス JSDoc と `fromJSON`、`computeSmoothSegmentControls` の JSDoc。例の `ozve-shape` は6つ（rect・circle・arc・line・path 2つ）。既定値のキーは書かず、`strokeCap: "round"` は arc の例だけ（既定でない値）。
    *   確認：`node --test` 全件合格（5798件、fail 0。`ozve-shape` の6例が加わり、`ozve-shape` の分岐の実行も確認できた）、`node tools/check-rules.js` は違反0件。
    *   共通キーの表の `id`・`name` などは「2章・5章」と参照するだけにした。`strokePosition`・`strokeCap`・`strokeJoin`・`fillGradient` の詳細は4章へ回した。

### タスク3: 資料の4章（色・線・塗り・グラデーション）
*   **作業内容** :
    *   `guide/OZVE_GUIDE.md` の末尾に `## 4. 色・線・塗り` を追加（4.1 色の書き方、4.2 線の表と制約、4.3 塗り、4.4 グラデーション、4.5 書き方のこつ）。出典は `ShapeDataValidation.validateShapeData`、`StrokePosition`・`StrokeCapJoin`・`FillGradient` の先頭のコメントと `isFillGradient`・`fillCurrentPath`、`ColorRules` の先頭。`ozve-shape` の例は2つ（線の例＝内側の線・丸い角の四角と丸い端・面取りの開いたパス、グラデーションの例＝線形の四角と円形の円）。既定値のキーは書いていない。
    *   タスク2の監査の指摘に対応：3.1 の表の `strokePosition` の受理する値に `"center"`（省いたときと同じなので書かない旨つき）を足した。4章でも同じく書いた。
    *   確認：`node --test` 全件合格（5800件、fail 0。例2つ追加）、`node tools/check-rules.js` は違反0件。

### タスク4: 資料の5章（フォルダとアイテムの属性）と6章（完全な例）
*   **作業内容** :
    *   `guide/OZVE_GUIDE.md` の末尾に `## 5. フォルダとアイテムの属性`（5.1 キーの表、5.2 名前、5.3 表示とロック、5.4 不透明度、5.5 折りたたみ、5.6 複合パス、5.7 切り抜き、5.8 書き方のこつ）と `## 6. 完全な例` を追加。出典は `DocumentSerializer` の typedef・JSDoc、`ItemAttributeRules`、`ClipGroupRules` の先頭、RES 要件1の5章・6章の項。`ozve-shape` の例は3つ（入れ子フォルダ＋不透明度、複合パス、切り抜き）。6章は `ozve-document` 1つ（空＝線形グラデーション、雲＝不透明度フォルダ、虹＝arc、機体＝入れ子フォルダ＋複合パスの窓枠、航跡＝line、地面＝切り抜き）。既定値のキーは書いていない。
    *   タスク3の監査の軽微な指摘を直した：4.4 の `"linear"` の行を「同じ色が並ぶのは `unitY − origin` の向き（`unitY` を90°回した点にすれば、2点を結ぶ向きと直交する）」に書き替えた。
    *   確認：`node --test` 全件合格（5804件、fail 0。例4つ追加）、`node tools/check-rules.js` は違反0件。

### タスク5: 検査コマンド `tools/check-ozve.js`
*   **作業内容** :
    *   `tools/check-ozve.js` を新規作成（最初に決めること4のとおり。先頭に責務定義、続けて概要コメント。関数 `formatPath`・`inspect`・`main` に JSDoc。`FileContentReader` の import の直前に `// check-rules-ignore import:` の例外のコメント）。`process.exitCode` で終了コードを決め、`console` は書き換えない。
    *   確認：`node --test` 全件合格（5804件、fail 0）、`node tools/check-rules.js` は違反0件。
    *   手で動かした記録（OS の一時フォルダに作って、終わりに消した。資料2章・6章の例はガイドから取り出した）：
        *   資料2章の例：`合格: 図形 1 個を読めました（読めなかった要素 0 件）`、終了コード0（リポジトリの外のフォルダから絶対パスで呼んでも同じ）。
        *   資料6章の完全な例：`合格: 図形 11 個を読めました（読めなかった要素 0 件）`、0。
        *   本アプリの形のスプライトのJS（6章の例から `DocumentSerializer.deserialize` → `SpriteSerializer.serialize` → `CodeExporter.toModuleText`）：`合格: 図形 11 個を読めました（読めなかった要素 0 件）`、0。
        *   `points` を1つ消した：`不合格: 図形 10 個を読めました。読めなかった要素 1 件:` / `  shapes[0]（rect）: Rect.fromJSON: pointsが4要素の配列ではありません`、1。
        *   `strokeColor` を数にした：`  shapes[0]（rect）: Rect.fromJSON: strokeColorが文字列またはnullではありません`、1。
        *   フォルダの `children` を配列でなくした：`不合格: 図形 9 個を読めました。読めなかった要素 1 件:` / `  shapes[1]（group）: フォルダのchildrenが配列ではありません`、1。
        *   JSON の文法の誤り：`不合格: ファイル全体を読めません: JSONとして解析できず、スプライトのJSからも取り出せません`、1。
        *   `format` 違い：`不合格: ファイル全体を読めません: 作業データ形式が一致しません: other`、1。
        *   図形0個：`不合格: 図形が1個もありません`、1。
        *   引数なし：標準エラーに `使い方: node tools/check-ozve.js <ファイル>`、2。無いファイル：標準エラーに `ファイルを読めません: <引数>（ENOENT: …）`、2。
        *   読み飛ばしのときは `DocumentSerializer` の `console.warn`（`図形 #0（rect）を読み飛ばしました: …`）が標準エラーにも出る（概要コメントに書いた）。
    *   資料8章（タスク6）に載せる出力の例は、上の実際の出力を使う。

### タスク6: 資料の7章（エディタとの関係）と8章（検査コマンド）
*   **作業内容** :
    *   `guide/OZVE_GUIDE.md` の末尾に `## 7. エディタで開く・書き出したJSとの関係`（7.1 開き方、7.2 読めないときの表、7.3 書き出したJSとの関係・`draw(ctx)` の使い方の `js` の例）と `## 8. 検査コマンド`（8.1 使い方、8.2 出力と終了コード・タスク5で記録した実際の出力の例（`text`）、8.3 検査で見つからないもの）を追加。出典は `CanvasFileOperations` の JSDoc（開く・インポート・判定の表）、`MenuItemRules` の `title`、`CodeExporter.toModuleText` の JSDoc と `DRAW_SOURCE`、`SpriteSerializer.serialize` の JSDoc、`tools/check-ozve.js`。
    *   4.1・5.8（および2.6・6章）の検査コマンド（8章）への参照を `tools/check-ozve.js` の実際の検査内容と照合した：色の文字列の中身・既定へ補われる値は検査で見つからない旨、読み飛ばしの理由を検査で確かめられる旨は実際の動き（`deserializeFromText` の結果だけで判定）と合っており、食い違いなし（修正なし）。
    *   確認：`node --test` 全件合格（5804件、fail 0。7・8章に例のフェンスは `js`・`text` だけで増減なし）、`node tools/check-rules.js` は違反0件。

### タスク7: 資料の9章（描画の命令文からの書き直し）
*   **作業内容** :
    *   `guide/OZVE_GUIDE.md` の末尾に `## 9. 描画の命令文からの書き直し` を追加（9.1 流れ、9.2 1つの状態に決める、9.3 座標の約束と変換の展開、9.4 命令ごとの対応（表。9.4.1 曲線の式、9.4.2 色・線・グラデーション・透明度、9.4.3 塗りと線の分け方・穴、9.4.4 クリップ）、9.5 写せない表現の代用と省略（表）、9.6 名前とフォルダ、9.7 検査、9.8 報告、9.9 例）。式は Canvas の決まりと数学から書き、`circle`・`arc`・`bezier`・グラデーションの受け方は 3章・4章の内容に合わせた。
    *   9.9 の例：`js` の描画の関数1つ、`ozve-document` 1つ（フォルダ「見本」に三角形・曲線・円）、報告の例（`text`）。命令文は `translate`・`moveTo`/`lineTo`/`closePath`・`quadraticCurveTo`・全周の `arc`・`fill`+`stroke`・`rgba()`・`setLineDash`（代用）・`fillText`（省略）を含む。
    *   検算の要点：三角形は `translate(10, 80)` を足して (0,0)→(10,80)、(60,0)→(70,80)、(30,−40)→(40,40)。`rgba(255,0,0,0.5)` は 0.5×255=127.5→128→`80` で `#ff000080`。2次ベジェ p0=(100,40)・q=(130,10)・p=(160,40) は `control1`=(120,20)、`control2`=(140,20)（式に当てて確認）。円は中心 (130,70)・半径10 で `points[1]`=(140,70)、`points[2]`=(130,60)。`lineWidth` 3 は全図形の `strokeWidth` 3。
    *   確認：`node --test` 全件合格（5805件、fail 0。`ozve-document` の例が1つ増えた）、`node tools/check-rules.js` は違反0件。9.9 の例を `tools/check-ozve.js` で検査し「合格: 図形 3 個を読めました」。

### タスク8: 資料を古くしない決まりをソースの JSDoc・コメントに書き足す
*   **作業内容** :
    *   `js/io/DocumentSerializer.js`：`MIGRATIONS` の JSDoc「版を追加する手順」に5番目を足した。`CURRENT_DOCUMENT_VERSION` の JSDoc に1行足した（版を上げずにキー・値を足す・変えるときも資料の説明と例を直す）。タスク4の監査の指摘に対応し、どちらも「例の `version` だけでなく、資料本文に直書きした版の数も直す（テストが見るのは例の `version` だけ）」と明記した。
    *   `js/core/ShapeFactory.js`：先頭の「図形種別の追加手順」に5番目（資料3章へ種類の節を足す）を足した。
    *   `js/io/CodeExporter.js`：`toModuleText` の JSDoc に1行（`draw` の約束を変えるときは資料の「エディタで開く・書き出したJSとの関係」の章も直す）を足した。
    *   コードの行は変えていない（コメント・JSDoc の行だけ）。
    *   確認：`node --test`・`node tools/check-rules.js` はオーケストレータが実行する（本タスクでは未実行）。

### タスク9: JSDoc の記載漏れの確認と作業レポートの完成
*   **作業内容** :
    *   `node tools/check-rules.js` は違反0件（`jsdoc` 検査を含む）。`tools/check-ozve.js`・`test/io/FileContentReader.guide.test.js` の先頭の責務定義を目視で確認（3行以内）。`js/` 側3ファイルは JSDoc・コメントの行だけの変更（タスク8）。
    *   資料を通して読んだ。目次9章と見出しは一致。ソースのクラス名・関数名・開発資料・REQ/RES・Phase への参照は無し（grep で確認。検査コマンドのパスは例外）。章の間の食い違いは見つからなかった。
    *   先行タスクの監査の軽微な指摘6件を、Canvas の規則と照らして `guide/OZVE_GUIDE.md` で直した：
        1.  9.4.1 の円弧：`arc(x, y, r, a0, a1, ccw)` から開始角 a と全体の角の幅 Θ を決める規則（時計回りは (a1−a0) を [0, 2π) に折り返す、反時計回りは −((a0−a1) を [0, 2π) に折り返す)、2π 以上は全周）の行を足した。
        2.  9.4.1 の `roundRect`：式は r が min(w, h)/2 以下で半径が1つのときの式と明記。r が大きいときは Canvas が min(w, h)/2 に縮めるのでその値を使う旨、角ごとに半径が違う配列のときは角ごとに r を替える旨を足した。
        3.  9.3：「線の太さは、変換で向きが変わらない」を「回転では変わらない。拡大があるときは倍率を掛けて…」に書き直した。
        4.  9.4 の表 `closePath`：除く点に入っていた区間は捨てず、残った最後の点から最初の点へ戻る閉じる区間として残す旨を明記した。
        5.  9.4.4：`clip()` は開いたサブパスを暗黙に閉じるので、クリップの形は閉じた `path` にする旨、全周の `arc` の前に現在の点があるとき元は前の点から弧の始点への直線が入る旨（`circle` にするとその直線は無くなる）を足した。
        6.  8.2：`shapes[1]` を「`shapes` の、0 から数えた1番の要素。つまり2つ目」に直した。
    *   確認：`node --test` 全件合格（5805件、fail 0。例のフェンスの増減なし）、`node tools/check-rules.js` は違反0件。
    *   各タスクの詳細作業内容はタスク1〜8でそろっている。『開発資料の更新予定』への追記は要らない（既存の項で足りる）。

### タスク10: 開発資料への反映（最終タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` に『開発資料の更新予定』を反映した：(1) 1章の地図の `tools/` の行を「node: と js/io/ を import する（細部は下の表）」に直し、`guide/` の行を足した。(2) import の向きの表に `tools/ -> js/io/  出元だけ: check-ozve  先だけ: FileContentReader` を足した。(3) 3章「自動テスト」の `node:fs` の例外に `test/io/FileContentReader.guide.test.js` を足した（監査の指摘どおり、既存の例外にそろえて括弧書きは付けていない）。(4) 3章「検査コマンド」に `check-ozve.js` の使い方を足した。(5) 3章「ソースの外の資料」に `guide/OZVE_GUIDE.md` を直す旨を足した。(6) 3章「複数のファイルに書き足す手順」に、版を上げないキー・値の変更（`CURRENT_DOCUMENT_VERSION` の JSDoc）と `draw` の約束の変更（`toModuleText` の JSDoc）を足した。
    *   `tools/check-ozve.js` の `// check-rules-ignore import:` の1行を消した（表の行の追加と同時）。
    *   確認：`node tools/check-rules.js` 違反0件（終了コード0）、`node --test` 全件合格（5805件、fail 0）。

## 5. 懸念事項・要確認ポイント
*   **【関係する範囲】の外で読んだソース（範囲と理由）**：資料に書く事実を確かめるために、次を読んだ（どれも読むだけで、変えない）。
    *   `js/shapes/ShapeGeometry.js` の `computeSmoothSegmentControls` の JSDoc：パスの `smooth` の区間の形（一様な Catmull-Rom を3次ベジェに直したもの・角の点の効き方）を資料に書くため。
    *   `js/edit/ColorRules.js` の先頭のコメント：色の書く形（`#rrggbb`・`#rrggbbaa`）と読む形を資料に書くため（色の受理の持ち主）。
    *   `js/core/VectorModel.js` の `replaceAllShapes` の JSDoc、`js/edit/CanvasLibrary.js` の `createCanvasFromShapes` の周り、`js/edit/ShapeInserter.js` の `addShapesWithNewIds` の呼び出し：`id` を省いてよい（欠落・重複は開くときに振り直す）ことを確かめるため。
    *   `js/core/CompoundPathRenderer.js` の先頭：複合パスが evenodd で塗る・線を引くことを確かめるため。
    *   `js/core/OpacityLayerRenderer.js` の先頭・`js/core/ShapeOpacityRules.js` の先頭：図形の不透明度が「線と塗りを1枚の絵として薄くする」こと（`globalAlpha` との違い）と、複合パスの中で効かないことを確かめるため。
    *   `js/core/ItemStateRules.js` の先頭：表示・ロックがフォルダから中身へ受け継がれることを確かめるため。
    *   `js/io/DocumentFileIO.js` の `readText`：エディタが先頭の BOM を除くこと（検査コマンドを同じ読み方にするため）。
    *   `index.html` のファイルの入力欄の `accept`：拡張子 `.json` も選べることを確かめるため。
    *   過去の RES（`_log/res/261207_1438_RES_Interrupt_Underlay_Load.md`・`_log/res/closed/261206_2321_RES_Phase16-03_Clipping.md` の該当行）：import の向きの表を途中のタスクで変えられない扱いの前例を確かめるため。
*   **読み込み専用の種別（`curve`）を資料でどう扱うか（REQ が計画に委ねた判断）**：キーを説明せず、「古いデータのためのもの。新しく書かない（2次ベジェはパスの `bezier` に直す）」の1文だけにした。理由：(1) エディタのツールは `curve` の図形を作らない（`ShapeFactory` の `curve` の `create` は曲線のパスを作る）ので、外のAIが `curve` で書くと、人がエディタで描いた線と種類が違う図形が混ざる。(2) 2次ベジェはパスの `bezier` の区間に形を変えずに直せる（式は9章）ので、表せる形は減らない。(3) 種類を減らすほど外のAIの書き誤りが減る。1文だけ残すのは、書き出したJSの `source` などで `curve` を見た読み手が迷わないため。なお `ShapeFactory` の表では `path` も `create: null`（「読み込み専用」）だが、`path` はエディタのツール（直線・曲線を続けて引く・曲線のツール）が作る主な種類なので、資料では推す種類として扱う。
*   **色の文字列の中身は、エディタの読み込みでも検査コマンドでも検査されない**：`validateShapeData` は色が文字列かだけを見る（`"red"`・`"#zzz"` も受理される）。検査コマンドは REQ のとおり判定を `FileContentReader` に任せて規則を複製しないため、こうした色は「合格」になる。テストプレイ3の「色を不正な文字列にする」は、数・`true` などの文字列でない値なら「読めない図形」として出るが、不正な色の文字列は合格になる。資料（4章・8章）に「色は必ず `#rrggbb`・`#rrggbbaa` で書く。検査では見つからない」と書いて補う。色の形まで検査したい場合は、検査コマンドが `edit/ColorRules.js` を使う（`tools/ → js/edit/` の向きを足す）別の判断が要る（発注者の判断を待つ。本計画ではやらない）。
*   **既定へ黙って補われる値も検査コマンドで見つからない**：範囲外の `opacity`（100%に補う）・両方 `true` の `compound`/`clip`（ふつうのフォルダ）・真偽値でない `visible`/`locked`・開いた線の `strokePosition`（中央）は読み飛ばしにならない。資料の例はテストの「書いた値が残る」比べで見つけるが、外のAIが書いたファイルでは見つからない。資料の5章・8章に書いて補う。
*   **import の向きの表を変えるまでの例外のコメント**：検査コマンドの `tools/ → js/io/` の import は今の表に無く、表は最終タスクでしか直せないため、タスク5〜9の間は `tools/check-ozve.js` の例外のコメント（`// check-rules-ignore import:`）で `node tools/check-rules.js` を通す。最終タスクで表に行を足すのと同時に消す（消し忘れると `[ignore]` の違反、先に消すと `import` の違反になり、どちらも検査で見つかる）。最終タスクの対象ファイルに `tools/check-ozve.js` を含めたのはこのため。
*   **検査コマンドの出力の重なり**：`DocumentSerializer`・`FileContentReader` は読み飛ばし・全体失敗のたびに `console.warn`（標準エラー）を出す。検査コマンドは `console` を書き換えないので、標準出力の一覧と同じ内容が標準エラーにも出る（`2>&1` で見ると2回ずつ出る）。抑止すると `console` というグローバルを書き換えることになるため、抑止しない判断にした。
*   **検査コマンドにテストを置かない**：`tools/check-rules.js` と同じく `test/` に置かない（`test/` から `tools/` を import する向きは無く、子のプロセスで動かすテストは `node:child_process` の例外が要る）。タスク5で手で動かした結果を記録し、発注者のテストプレイ3で確かめる。
*   **`source` の無いスプライトのJSでの位置の書き方**：検査コマンドは判別を複製しないため、`source` の無いJS（本アプリ以外が作ったJS）の読み飛ばしの位置も `shapes[i]…` の形で出すが、実際は `elements` の中の番号（切り抜きの中は一番下を0とする並び）。本アプリが書き出したJSには `source` が必ずあるので、外のAIの用途では起きない。ファイルの先頭の概要コメントに書く。
*   **資料が作業データの形を写すこと（責務の持ち主との関係）**：「作業データの形式とその版 → `DocumentSerializer` だけ」はソースの中の決まりで、資料は外の読み手への写し（コードではない）。版はテストで、キー・値の変更はソースの手順（要件5）で同期させる。版を上げずにキーを足す変更はテストでは見つからない（例に無いキーは比べない）ので、手順の文言に頼る。
*   **9章の Canvas の命令の対応・近似の式は、このリポジトリのソースではなく Canvas の決まりと数学から書く**：2次→3次ベジェの直し方、円弧の3次ベジェの近似（`k = 4/3·tan(θ/4)`、90°で約0.5523）、`ellipse` の傾きから `circle` の2点の求め方、グラデーションの座標と `lineWidth` に当てる変換が `fill`・`stroke` の時点のものであること、`globalAlpha` が塗り・線ごとに効くこと。エディタ側の受け方（`circle` の `u`・`w` の読み方・`bezier` の絶対座標・グラデーションの写像）はソースで確かめた。タスク7の監査では式と例の座標を検算する。
*   **`arc` を書けるのは半周の弧だけ**：`arc` の開始角・終了角は種類から固定（π〜2π）で、作業データに角度を書けない。半周でない弧は `path` の `bezier` で近似する（資料3章・9章に書く）。
*   **テストプレイの見た目の確認**：資料の例が「開ける」ことはテストで確かめるが、例の絵が意図どおりに見えるか（円・弧の向き・グラデーションの向き・切り抜き・複合パスの穴）は自動テストで確かめられない。発注者のテストプレイ（資料の例をエディタで開いて見る）で確かめてほしい。
*   **タスク3（4章）の判断**：「効かない図形に書いた `strokeCap`・`strokeJoin`・開いた線の `strokePosition` は読み飛ばしにならない」は `validateShapeData`（値の検査は形によらない）と `resolveStrokePosition`（開いた線は `null`＝中央）から書いた。「グラデーションの範囲の外は端の色が続く」は Canvas の決まりから書いた（ソースの記述ではない）。線形の `unitY` は色に効かないが写像の組として必須（潰れた判定に使われる）なので、「90°回した点にしておく」と推す書き方にした。見た目（線の位置・グラデーションの向き）は目視確認を推奨。
*   **タスク4（5章・6章）の判断**：複合パスの中の図形は、輪郭を持つ形を使うと書いた（`rect`・`circle`・パスなど。出典は `CompoundPathRules` の輪郭を集める規則から）。真偽値でない `visible`/`locked` は既定に補う旨は `resolveItems` から書いた。切り抜きの例の一番下は `fillColor` を省き（`null`）`strokeColor: null` とした。見た目（6章の絵：複合パスの窓の穴・切り抜きの丘・不透明度の雲・虹の向き）は目視確認を推奨。
*   **タスク7（9章）の判断**：9.4 の表は1つの表に収まらない式（曲線・色・塗りと線の分け方・クリップ）を 9.4.1〜9.4.4 の小節に分けた（要件2の節立ての範囲内の細分）。ちょうど半周の `arc` の対応は「始点と終点が中心の反対側にあり、真ん中の点が弧の上」の条件を付けて書いた。9.9 の例の円の見た目・三角形の半透明・曲線の向きは目視確認を推奨。9章の式（円弧の `k`、`roundRect` の 0.5523 など）はソースでなく Canvas の決まりと数学からの記述なので、監査では検算を。
*   **タスク10（開発資料）の判断**：「複数のファイルに書き足す手順」の項への足し方は、既存の列挙の順（`SpriteSerializer` の `kind` の項の次）に入れ、「資料を直す手順」である旨を括弧書きで1回だけ付けた。目視確認を推奨：開発資料の1章の地図の `guide/` の行の位置（`tools/` の次）。

*   **通しの監査の指摘の修正**：(1) `guide/OZVE_GUIDE.md` 7.1 の参照を 7.3 に。(2) 3.4 の弧の参照を（3.6、9.4.1）に。(3) 2.5 に「`.json` でも開ける」を追記。(4) 8.2 の表の行名を「読めない要素がある（すべて読めないときは N が 0）」に。(5) `PROJECT_ARCHITECTURE.md` 3章「自動テスト」の括弧書きを「（`tools/` のスクリプト）」に。(6) `tools/check-ozve.js` のコメントの U+FEFF の実体を `﻿` の表記に（コメントのみ）。(7) 5.6・複合パスの例・9.4.3 の「一番下（最初）」を、中の見えている図形の描画順の先頭に直した（5.7 の切り抜きは `children[0]` で `ClipGroupRules` と一致のため変更なし）。(8) 9.4.2 に、`lineWidth` を設定していない元コードは `strokeWidth: 1` と一言追記。
