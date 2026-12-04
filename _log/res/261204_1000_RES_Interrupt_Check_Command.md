# RES: 作業計画・作業レポート (Interrupt) : 検査コマンド（機械的に判定できる決まりを確かめるスクリプト）を作る
* 参照元REQ: `./_log/req/261204_0100_REQ_Interrupt_Check_Command.md`

## 1. 作業目的
憲法1章の「検査コマンド」が「なし」のため、計画で「監査: なし」としたタスクの diff 監査を省けない。機械的に判定できる3つの決まり（ファイル先頭の責務定義・JSDoc の有無・import の向き）を毎タスク確かめるスクリプト `tools/check-rules.js` を作り、そのコマンド `node tools/check-rules.js` を憲法1章に書く。これで判断の要らないタスクを、検証（`node --test`）と検査だけで合格にできるようにする。あわせて、import してよい向きの正本である `PROJECT_ARCHITECTURE.md` 1章を、スクリプトが読める表に書き直す（`main.js → io/` の書き漏れを足す）。今のコードで出る違反（`test/` の補助関数の JSDoc 漏れ）はコメントを足して直す。エディタ本体（`js/`・`index.html`）のコードとふるまいは変えない。

## 2. アーキテクチャ設計
### 要件1: 資料の import してよい向きを、スクリプトが読める表にする
`PROJECT_ARCHITECTURE.md` 1章「import・呼び出ししてよい向き：」の箇条（今の 52〜67 行目）を、(1) 本線と循環の1行、(2) 表（コードブロック）、(3) 表で照らせない判断の要る向きの文章、に書き直す。許す向きは今の資料と同じにし、`js/main.js → js/io/` だけを足す。

**表の置き方**：情報文字列 `import-rules` を付けたコードブロック（開始行が ```` ```import-rules ```` ちょうど）を、資料の中に1つだけ置く。スクリプトはこのブロックを探して読む（0個・2個以上なら終了コード2）。

**行の書式**（このとおりに書く。細部の正本は `tools/check-rules.js` の JSDoc。資料には表の先頭の `#` コメントで凡例だけを置く）：
*   空行と `#` で始まる行は読み飛ばす（凡例・区切りに使う）。
*   1行は `<出元> -> <先> [<先> …] [(型参照)] [出元だけ: <名> …] [先だけ: <名> …]`、または `<出元> -> なし`。語は空白で区切る。
*   `<出元>`・`<先>`：ルートからの相対パス。`/` で終わればフォルダ（そのフォルダ以下のファイルすべてに当たる。前方一致）、`.js` で終わればそのファイル。`<先>` には `node:`（Node の組み込みモジュールすべて）も書ける。
*   `出元だけ:`：その向きを使ってよい出元のファイルの列挙（`<出元>` のフォルダ直下のファイルの、`.js` を除いた名前）。`<出元>` がファイルの行には書けない。
*   `先だけ:`：その向きで import してよい先のファイルの列挙（`<先>` のフォルダ直下のファイルの、`.js` を除いた名前）。`<先>` が1つの行にだけ書ける。
*   `(型参照)`：JSDoc の `import('…')` 型参照だけに当てる行。
*   `なし`：その出元は何も import しない。同じ出元の行がほかにあれば書式の誤り。

**照らし方**（スクリプトの判定。正本は `tools/check-rules.js` の JSDoc に書く）：
*   実行時の import（`import … from '…'`・`import '…'`・`export … from '…'`・文字列を渡す `import('…')`）は、`(型参照)` の無い行のどれかに、出元・先・`出元だけ:`・`先だけ:` がすべて当たれば合格。
*   JSDoc の型参照 `import('…')` は、出元のフォルダと先のフォルダの組（行の `<出元>`・`<先>` の組）に `(型参照)` の行があれば、その行（列挙を含む）だけで照らす。無ければ、`(型参照)` の無い行のうち `<出元>`・`<先>` が当たる行があれば合格（`出元だけ:`・`先だけ:` は当てない。フォルダの向きだけを照らす）。
*   どの行にも当たらない import は違反。`node:` は表に `node:` を書いた出元（`test/`・`tools/`）だけで合格。相対パス（`./`・`../`）でも `node:` でもない指定（裸の名前・絶対パス・URL）は、どのフォルダからでも違反。
*   列挙の古さ：`出元だけ:` の名前のファイルが無い／そのファイルにその行に当たる import（`(型参照)` の行なら型参照）が無い、`先だけ:` の名前のファイルが無い／その行の出元からそのファイルへの import が無い、`<出元>` がファイルでそのファイルが無い、のときは `PROJECT_ARCHITECTURE.md:<行> [import] …` の違反として出す。
*   `js/` の実行時の import に循環があれば違反。

**書き直し後の 1章「import・呼び出ししてよい向き：」の形**（タスク1はこの形で書く。表の行は今のコードと照らして作った。凡例の文言は整えてよいが、行の中身は変えない）：

````text
import・呼び出ししてよい向き：
*   本線は `main.js → edit/ → io/ → core/ → shapes/` の一方向（隣どうしの向き）。`js/` の実行時の import に循環は無い。
*   import してよい向きは次の表だけ。`tools/check-rules.js` がこの表を読んで照らす（書式・照らし方の細部はそのファイルにある）。

```import-rules
# <出元> -> <先> …  : 出元（フォルダは / で終わる。中のファイルすべて）が import してよい先
# 出元だけ: <名> …  : その向きを使ってよい出元のファイル（.js を除いた名前）
# 先だけ: <名> …    : その向きで import してよい先のファイル
# (型参照)          : JSDoc の import('…') 型参照だけの行。この行のあるフォルダの組の型参照は、この行で照らす
#                     （ほかの型参照はフォルダの向きだけを照らし、出元だけ・先だけを当てない）
# なし              : 何も import しない
# node:             : Node の組み込みモジュール
js/main.js     -> js/edit/ js/io/ js/core/ js/palette/ js/wiring/
js/edit/       -> js/edit/
js/edit/       -> js/io/      出元だけ: CanvasFileOperations ShapeExtentReader CanvasLibrary ClipboardController ShapeInserter SnapshotAdapter
js/edit/       -> js/core/    出元だけ: ClipboardController CompoundPathEditor GroupEditor ItemRenameEditor ItemStateEditor NudgeEditor PathCornerEditor PathSplitEditor PathVertexEditor PositionInputEditor PositionInputRules ShapeOrderEditor ShapeStyleEditor SnapshotAdapter StyleEyedropper TransformInputEditor TransformInputRules
js/edit/       -> js/shapes/  出元だけ: PathJoiner EndpointSnapper PathCornerEditor PathVertexEditor PathSplitEditor
js/io/         -> js/io/ js/core/
js/core/       -> js/core/
js/core/       -> js/shapes/  出元だけ: ShapeFactory
js/core/       -> js/shapes/  出元だけ: RotationRules  先だけ: ShapeGeometry
js/core/       -> js/shapes/  (型参照)  出元だけ: ScaleHandleRules RotationRules  先だけ: ShapeGeometry
js/shapes/     -> js/shapes/
js/wiring/     -> js/core/ js/edit/ js/palette/
js/wiring/     -> asset/sprite/  出元だけ: ToolIconWiring
js/wiring/     -> js/wiring/  出元だけ: ItemListWiring  先だけ: ItemListRowDrag
js/palette/    -> なし
js/check/      -> js/check/
js/check/      -> js/io/      先だけ: SpriteSerializer
asset/sprite/  -> なし
test/          -> js/ node:
tools/         -> node:
```

*   表で照らせない、判断の要る向き（監査で見る）：
    *   `edit/ → core/` で import するのは `core/` の状態を持たない規則のファイルのみ（`VectorModel` と、履歴の `beginEdit`・`commitEdit` の口（`HistoryManager`）は注入で受け取る）。
    *   `edit/` 内の import は、1件の編集操作の手順・UIの手順がその規則を import する形だけ。
    *   `shapes/` 内は、規則のファイルが図形クラス・ほかの規則のファイルを import する。
    *   `wiring/` が `core/` の状態を持つ部品を生成して持つのは、`ItemListRowDrag` の `DragTracker` と `SidePanelWiring` の `DragTracker` の2つだけ（ほかは注入された部品のメソッドを呼ぶだけ）。
    *   表の `js/core/ -> js/shapes/` の行の細部：`RotationRules` が `ShapeGeometry` から import するのは `applyAffineTransformToPoint` のみ。`(型参照)` の行の型参照が指すのは `ShapeGeometry` の `AffineTransform`。
    *   `core/` 内の import の向きは次だけ。（今の 66 行目の「処理・レンダラー・…逆向き（規則が状態を持つクラスを import する）は無い。」をそのまま）
    *   規則どうしの import は、（今の 67 行目をそのまま）
*   `check/` は確認用ページ専用で、エディタ本体の依存の列とは独立。`index.html` は `check/` を読み込まない。利用者が選んだ JS を実行時に動的 import する（表の外）。
````

**消す・移す文章の対応**（中身を落とさないための照合表。タスク1の確認に使う）：
*   52行目「`main.js` は加えて `core/`・`palette/`・`wiring/` を import する」→ 表の `js/main.js` の行（`js/io/` を足す）。
*   53行目 wiring の import 先・`ToolIconWiring`・「`io/` は import しない」・「`js/` の他のフォルダは `wiring/` を import しない」・「`wiring/` 内は `ItemListWiring → ItemListRowDrag` の1件だけ」・「`core/DragTracker` は `wiring/` を import しない」→ 表（`wiring/` を先に持つ行は `js/main.js` だけ）。状態を持つ部品の2つ → 判断の要る向きの文章。
*   54〜57行目（`core/` が import しないもの・`core/ → shapes/` の例外と型参照・`shapes/` は `shapes/` 内だけ・`io/` は `edit/` を import しない）→ 表。ただし55行目の関数・型の名前の細部（`core/RotationRules` が使うのは `shapes/ShapeGeometry` の `applyAffineTransformToPoint` のみ、型参照が指すのは `AffineTransform`）は、表ではファイルの単位（`先だけ: ShapeGeometry`）になり消えるため、判断の要る向きの文章に、表の行の細部として名前だけを残す（どのファイルが・どのファイルを、の事実は表だけに書き、文章で数え直さない）。
*   58行目 `edit/ → io/` の6ファイル → 表の `出元だけ:`。
*   59行目 `palette/`・`asset/sprite/` は何も import しない → 表の `なし`。
*   60行目 `check/` → 表（`check/` 内と `SpriteSerializer` だけ・`check/` を先に持つ行が無い）と、残す文章（確認用ページ専用・`index.html`・動的 import）。
*   61〜64行目「本線の列から外れる import …3種だけ」の見出しと `edit/ → shapes/` の5ファイル・`edit/ → core/` の「17ファイルだけ」→ 表の `出元だけ:`（件数は書かない）。`shapes/` 内と `edit/ → core/` の規則のファイルのみ → 判断の要る向きの文章。
*   65〜67行目 → 判断の要る向きの文章（そのまま）。

### 要件2: `tools/check-rules.js` を作る
新しいフォルダ `tools/` に1ファイル。Node の `node:` 組み込みモジュール（`node:fs`・`node:path`・`node:url`、計時は不要）だけを import し、外部コマンドを呼ばない。ES Modules（`import`）で書き、`package.json` を作らない。シバン行を書かない（1行目は責務定義の `/**`）。ファイルは読むだけで、書き換えない（自動修正を持たない）。グローバルに代入しない。

**使い方・出力・終了コード**
*   `node tools/check-rules.js [ルート]`。ルートの既定は、スクリプト自身の位置（`import.meta.url`）の1つ上のフォルダ。引数があればそのフォルダをルートにする（検出の確かめに使う）。
*   違反1件を1行で `ファイル:行 [検査名] 内容`（ファイルはルートからの相対パス、区切りは `/`）。ファイル名・行の順に並べる。最後に `違反 N 件` の1行。違反なしなら `検査に合格（違反 0 件）` のような合格の1行だけ。
*   終了コード：0＝違反なし、1＝違反あり、2＝動けない（`PROJECT_ARCHITECTURE.md` が無い・読めない、`import-rules` のブロックが0個・2個以上、表の書式の誤り（資料の行番号と読めない語を出す）、`.js` の字句を読めない（閉じない文字列・コメント・正規表現・テンプレートリテラル。ファイルと行を出す））。終了コード2のときは、読めない箇所を出して終わる（黙って合格にしない）。

**調べるファイル**：ルート直下の `js/`・`test/`・`tools/`・`asset/` をファイルシステムでたどり（無いフォルダは飛ばす）、拡張子 `.js` のファイルを集める（`git` は使わない）。

**字句の読み取り（共通の土台）**：ソースを字句（行コメント・ブロックコメント・文字列・テンプレートリテラル・正規表現・識別子・数・記号）に分け、各字句に開始行を持たせる。
*   文字列（`'`・`"`）とテンプレートリテラル（`` ` ``。`${ … }` の中はコードとして読み、`{`・`}` の対応で戻る）、コメントの中の `{` `}`・`function` の語・`import` の語で、宣言の位置・入れ子の深さ・import を取り違えない。
*   `/` は、直前の意味のある字句（コメントを除く）が無い・`)`・`]`・`}` 以外の記号・キーワード（`return`・`typeof`・`instanceof`・`in`・`of`・`new`・`delete`・`void`・`throw`・`case`・`do`・`else`・`yield`・`await`）のとき正規表現の始まりとして読む（`\` のエスケープと `[…]` の中の `/` を考える。後ろのフラグを含む）。今のコードには `/"id":"[^"]*",/g`（`test/edit/CanvasFileOperations.source.test.js`）のように引用符を含む正規表現がある。

**検査1 `header`**（ファイル先頭の責務定義）
*   対象：`js/`・`test/`・`tools/` の全 `.js`（`asset/` は対象外）。
*   判定：1行目が `/**` で始まり、そのコメントが5行目までに `*/` で閉じ、中に「責務」の語を含む。違反は `:1` に出す（どの条件を満たさないかを内容に書く）。
*   例外のコメントで打ち消せない。

**検査2 `jsdoc`**（JSDoc の有無）
*   対象：`js/`・`test/`・`tools/` の全 `.js`。
*   見る宣言：括弧（`{}`・`()`・`[]`）の深さがすべて0の位置の、`function` 宣言・`class` 宣言・`const`／`let`／`var` で最初の初期化子が関数式（`function`・`async function`）かアロー関数（`(…) =>`・`名前 =>`・`async` 付き）の宣言（いずれも `export`・`export default`・`async` 付きを含む。宣言の始まりは、これらの前置きの最初の字句）。最上位の `class` 宣言の本体の直下のメンバーのうち、`constructor`・メソッド・`get`／`set`・`static`・`async`・`*`・`#` の付くメソッド（名前の次が `(`）。
*   見ない宣言：括弧の中の関数（内側の補助関数・コールバック・オブジェクトリテラルのメソッド）、クラスのフィールド（名前の次が `=`・`;`）、関数でない定数、`const X = class …` の形。
*   メンバーの始まりは、クラス本体の `{` の直後・本体の深さでの `;` の直後・メソッド本体の `}` で本体の深さに戻った直後とする（フィールドは `;` で終わる前提。`;` の無いフィールドの次のメンバーは見落とす（誤検知はしない）。このことを JSDoc に書く）。
*   判定：宣言の始まりの字句の直前の字句（空白・改行は字句に含めない）が、`/**` で始まるブロックコメントである。中身（`@param`・`@returns`）は見ない。違反は宣言の始まりの行に出し、内容に宣言の名前を書く。

**検査3 `import`**（import の向き）
*   対象：`js/`・`asset/`・`test/`・`tools/` の全 `.js`。
*   読む import：コードの字句の `import`（直後が文字列、または `from` の次の文字列。複数行の `import { … } from '…'` を含む）、`export … from '…'`、`import(` の直後が文字列だけで `)` で閉じるもの（実行時）。`import(` の直後が文字列でない、または文字列の後に `+` などの式が続く動的 import（`js/check/SpriteCheckPage.js` の `import(url)`）は見ない。`/**` で始まるブロックコメントの中の `import('…')`（型参照）。文字列・テンプレートリテラル・ほかのコメントの中の「import」は読まない。
*   違反の行：実行時は `import`／`export` の字句の行、型参照は `import(` のある行。
*   照らし方：要件1の「照らし方」のとおり。表は `PROJECT_ARCHITECTURE.md` の `import-rules` のブロックから読む（スクリプトは向きの表を自分で持たない）。
*   循環：`js/` の実行時の import（相対パスで `js/` の中を指すもの）の有向グラフで循環を探し、見つけた循環ごとに、循環を閉じる import の行に `[import] 循環: a.js → b.js → a.js` を出す。循環は例外のコメントで打ち消せない。

**例外のコメント**
*   形：違反の行の **直前の行** に `// check-rules-ignore <検査名>: <理由>`（行頭の空白は可。`//` で始まる行コメントだけを読む）。その1行の、その検査名の違反を出さない。
*   使える検査名は `jsdoc`・`import`（`header` は使えない）。
*   次は、コメントの行に `[ignore]` の違反として出す（打ち消せない）：理由が空、検査名が `jsdoc`・`import` 以外、直後の行に打ち消す違反が無い。
*   資料の行（列挙の古さ）と循環の違反は、例外のコメントで打ち消せない。
*   スクリプト自身の JSDoc に書く例は `*` で始まる行の中なので、例外のコメントとして読まれない。

**決まりの正本の置き方**（憲法3章「決まりと手順はソースに書く」）
*   1行目からの責務定義（3行以内、「責務」の語を含む）の直後に、ファイルの概要のブロックコメント（使い方・出力・終了コード・3つの検査の一覧と、それぞれの判定を書いた関数の名前・例外のコメントの書き方・資料の表の場所）を置く。これを「スクリプトの先頭」とし、憲法1章・`oz-auditor.md`・資料3章はここを指す。
*   各検査の対象・判定・見ない宣言、表の書式と照らし方は、その関数の JSDoc に書く。

**関数の分け方（目安）**：`resolveRoot`・`collectJsFiles`・`tokenize`（字句）・`readImportRules`（表の読み取り。書式の誤りで終了コード2）・`checkHeader`・`findJsdocTargets`／`checkJsdoc`・`extractImports`・`checkImports`（向き・列挙の古さ）・`findImportCycles`・`applyIgnoreComments`・`formatViolations`・`main`。違反は `{ file, line, check, message }` の typedef で表す。

### 要件3: `test/` の補助関数に JSDoc を足す
スクリプト（検査2）の出力に出た `test/` の違反に、宣言の直前へ JSDoc（`/**`・説明・`@param`・`@returns`・`*/`）を足す。資料3章「自動テスト」の「補助関数にも JSDoc（`@param`・`@returns`）を書く」に合わせる。テストのコード・名前は変えない。足した後、差分がコメントの行だけであることを次のコマンドで確かめる（出力が空なら合格）：
`git diff -U0 -- test/ | grep -E '^[+-]' | grep -vE '^(\+\+\+|---) ' | sed -E 's/^[+-][[:space:]]*//' | grep -vE '^(\*|/\*\*|$)'`
（`*/` は `*` で始まるので合格側に入る。）

### 要件4: 検査コマンドを憲法1章に書き、運用の文言を実際の範囲に合わせる
*   `PROJECT_CONSTITUTION.md` 1章 9行目を次に置き換える（ほかの行は変えない）：
    `*   **検査コマンド:** \`node tools/check-rules.js\`（リポジトリのルートで実行し、終了コード0を合否とする。各タスクの後（diff 監査の前）に実装統括AIが実行する。見る決まりと例外の書き方は \`tools/check-rules.js\` の先頭にある）`
*   `.claude/agents/oz-auditor.md` diff モードの段落（今の 37 行目）を次の趣旨に置き換える：「`PROJECT_CONSTITUTION.md` 1章の **検査コマンド** が「なし」以外なら、実装統括AIが監査の前にそれを通している。検査コマンドが見るもの（そのスクリプトの先頭に挙げたもの）は判定しない：下の3のうち新規ファイルに責務定義があるか、4のうちスクリプトが対象とする宣言の JSDoc の有無。3のうち責務定義を逸脱するロジック・責務の持ち主の外での呼び出しと、4のうちスクリプトの対象外の宣言（関数の中の関数など）は、引き続き判定する。」観点1〜6の本文は変えない。
*   final モードの観点3「（判断の要るものだけ。検査コマンドが見るものは見ない）」は、責務の持ち主の外での扱いを判断の要るものとして見る読み方で上と食い違わないため、変えない（タスクで食い違いが無いことを確かめ、RES に書く）。
*   `_doc/PROJECT_AI_WORKFLOW.md` 174行目の段落の「機械的に判定できる決まり（ファイル先頭の責務定義・JSDoc の有無、import の向き、責務の持ち主の外での呼び出し）は、憲法 1章の検査コマンドで毎タスク確かめる。」を「機械的に判定できる決まり（ファイル先頭の責務定義・JSDoc の有無、import の向き）は、憲法 1章の検査コマンドで毎タスク確かめる。責務の持ち主の外での呼び出しは判断が要るため、diff 監査と通しの監査（final）で見る。」に置き換える。段落のほかの文（「検査コマンドが「なし」の間は、すべてのタスクを監査する。」を含む）は変えない。

### 要件5: 資料の反映（最後の固定タスク）
「開発資料の更新予定」のとおり。

### 要件6: 確かめ方
*   各タスクで `node --test` が全件合格する（`tools/check-rules.js` は `node --test` の既定の拾い方（`test/` 以下・`*.test.js` など）に当たらない）。
*   タスク2以降の各タスクで `node tools/check-rules.js` を実行し、終了コードと検査ごとの件数を RES の当該タスクに書く。全タスクの後は違反0件・終了コード0。
*   検出の確かめ（タスク5）：リポジトリの外の一時フォルダ（`mktemp -d` などで OS の一時フォルダに作る）に `PROJECT_ARCHITECTURE.md`・`js/`・`test/`・`asset/`・`tools/` を写し、写しが今のリポジトリと同じ件数になることを確かめてから、違反を1つずつ足して `node <リポジトリ>/tools/check-rules.js <一時フォルダ>` で確かめる。確かめた後に一時フォルダを消す。
*   実行時間を計って RES に書く（数秒以内）。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./tools/` - 新規。開発用の検査のスクリプト（`node` で実行し、`node:` だけを import する。`index.html`・`js/`・`test/` からは参照しない）
    *   `./test/` - 自動テスト（補助関数の JSDoc のコメント行だけを足す）
    *   `./PROJECT_ARCHITECTURE.md` - 1章の import の向き（要件1）、1章の構成図・3章（要件5）
    *   `./PROJECT_CONSTITUTION.md`・`./.claude/agents/oz-auditor.md`・`./_doc/PROJECT_AI_WORKFLOW.md` - 運用の文言（要件4の箇所だけ）
*   **関連する論理クラス**: `tools/check-rules.js`（新規。クラスは持たず関数で構成。字句の読み取り・表の読み取り・3つの検査・例外のコメント・出力）

### 参照する責務
*   憲法1章：検証コマンドは `node --test`。検査コマンドは各タスクの後に実装統括AIが実行する、機械的に判定できる決まりの検査（今は「なし」）。
*   憲法3章：すべての `.js` の最先頭行に単一の責務を JSDoc で3行以内。クラス・関数・メソッド・データ構造に JSDoc。ファイルをまたぐ決まり・手順はソースのコメントに書き、開発資料には書かない。責務の持ち主の概念は持ち主の外で書かない。フレームワーク・ビルドツール・外部ライブラリを入れない。グローバルを汚さない。
*   資料1章 構成図：`test/` は自動テスト（`node --test` でのみ実行。`js/` を import し、`index.html`・`js/` からは参照しない）。`asset/sprite/` はツールのアイコンのスプライトJS（本アプリの書き出しの生成物で、手で書き換えない。何も import しない）。`palette/` は何も import しない。
*   資料1章 import・呼び出ししてよい向き：本線は `main.js → edit/ → io/ → core/ → shapes/` の一方向、循環 import は無い。各フォルダの向きと列挙は要件1の表（今の資料と同じ中身に `main.js → io/` を足したもの）。
*   資料2章 責務の持ち主：8項目（画面の配置の値・配色・作業データの形式と版・スプライト形式の識別子と版・履歴の積み方・再描画のきっかけ・オプションバーのまとまりの出す隠す・キャンバス要素の大きさを使う計算）。文字列・数値の意味や変数名の判断が要るため、検査に入れない（監査役が見る）。
*   資料3章：ファイルの一覧と責務は全 `.js` の先頭3行を並べて読む（`git ls-files "*.js"`）。自動テストの書き方は「先頭行に単一責務の JSDoc（3行以内）を書き、補助関数にも JSDoc（`@param`・`@returns`）を書く」「`node:test`・`node:assert/strict` だけを使う（例外：`test/io/CodeExporter.assembly.test.js` は `node:fs`・`node:os`・`node:path`・`node:url` も使う）」。やらないことに `package.json`・npm・ビルドツール・テストの自動実行（保存時・コミット時のフック・CI）。アイコンの絵（`asset/sprite/`）の先頭は `CodeExporter` の固定のヘッダコメントで「責務:」の語を含まないため、責務の記載漏れとして扱わない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   （タスク1で行う。要件1の例外）1章「import・呼び出ししてよい向き：」を要件1の形に書き直す。
*   （タスク9で行う）1章の構成図の `test/` の行の後に1行足す：`├── tools/         # 開発用の検査のスクリプト（node で実行し、node: だけを import する。index.html・js/・test/ からは参照しない）`
*   （タスク9で行う）3章「ソースの引き方」に1項目足す：`* **検査コマンド**：リポジトリのルートで `node tools/check-rules.js`。検査の対象・判定・例外の書き方は `tools/check-rules.js` の先頭にある。`（置き場は「自動テスト」の項の直後）
*   （タスク9で行う）3章「ファイルの一覧と責務」の「全 `.js`（`js/`・`test/`・`asset/`）」に `tools/` を足す。
*   （タスク9で行う）3章「自動テスト」の「Node.js はテストの実行にだけ使い」を「Node.js はテストと検査のスクリプト（`tools/check-rules.js`）の実行にだけ使い」に直す。

## 3. タスクリスト
*   [x] タスク1: 資料1章の import してよい向きを、スクリプトが読める表と判断の要る向きの文章に書き直す
    *   **監査** : あり（正本の表の新設。今の文章と中身が同じかの判断が要る）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :更新（1章「import・呼び出ししてよい向き：」の箇条だけ）
    *   **作業内容** :
        *   2章 要件1の「書き直し後の形」のとおりに、52〜67行目を置き換える。構成図・2章・3章・資料冒頭は変えない。
        *   2章 要件1の「消す・移す文章の対応」で、今の文章の中身が表か残す文章のどちらかに入っていることを1つずつ照合し、詳細作業内容に書く。表の行（特に `出元だけ:`・`先だけ:` の名前）が今のコードの import と一致していることを、該当ファイルの `import` 行を `Grep` して確かめる。
        *   書いた行が資料冒頭の記載基準（経緯を書かない・重複させない・ソースに書くものを書かない）に合っていることを確かめる。
        *   `node --test` を実行して全件合格を確かめる。
        *   本RESの詳細作業内容を記載する。
*   [x] タスク2: `tools/check-rules.js` の土台（ルート・ファイルの収集・字句の読み取り・出力・終了コード・例外のコメント）と検査1 `header` を作る
    *   **監査** : あり（新しい仕組み）
    *   **対象ファイル** :
        *   `./tools/check-rules.js` :新規
    *   **作業内容** :
        *   2章 要件2の「使い方・出力・終了コード」「調べるファイル」「字句の読み取り」「検査1 `header`」「例外のコメント」「決まりの正本の置き方」のとおりに作る。検査2・3は、このタスクでは作らない（関数の置き場も作らない）。例外のコメントの処理は検査名 `jsdoc`・`import` を受け付ける形で作り、打ち消す違反が無い判定は、そのときある検査の違反に対して行う。
        *   先頭の責務定義（3行以内・「責務」の語）、概要のブロックコメント、すべての関数と typedef の JSDoc を書く。概要の検査の一覧には、このタスクの時点では `header` だけを書く（タスク3・4で書き足す）。
        *   `node tools/check-rules.js` を実行し、終了コードと件数を書く。`js/`・`test/`・`tools/` の `header` の違反は0件の見込み。`js/` に違反が出たら、`js/` を直さず懸念事項に件数と内訳を書いて中断する（スクリプトの誤検知と分かったものはスクリプトを直す）。
        *   字句の読み取りが全 `.js` で終了コード2を出さずに通ることを確かめる（閉じない字句と判定されたら、字句の読み取りの誤りとして直す）。
        *   `node --test` で全件合格を確かめる。コード修正後、JSDoc の記載漏れが無いことを確かめる。
        *   本RESの詳細作業内容を記載する。資料に影響が出る場合は資料を直さず「開発資料の更新予定」に追記する。
*   [x] タスク3: 検査2 `jsdoc` を足す
    *   **監査** : あり（新しい仕組み）
    *   **対象ファイル** :
        *   `./tools/check-rules.js` :更新
    *   **作業内容** :
        *   2章 要件2の「検査2 `jsdoc`」のとおりに、タスク2の字句を使って見る宣言を探し、判定する関数を足す。判定・見る宣言・見ない宣言・フィールドの前提をその関数の JSDoc に書き、概要の検査の一覧に `jsdoc` を足す。
        *   `node tools/check-rules.js` を実行し、終了コードと、`jsdoc` の違反のフォルダごと・ファイルごとの件数を書く。`js/`・`tools/` は0件、`test/` は約50件（REQ【前提】の17ファイル）の見込み。`js/` に違反が出た、または `test/` がおよそ70件を超えたら、`js/`・`test/` を直さず例外も足さずに、件数と内訳を懸念事項に書いて中断する（誤検知と分かったものはスクリプトを直す）。
        *   内側の関数・コールバック・オブジェクトリテラルのメソッド・フィールドが違反に出ていないことを、出力の何件かを該当ファイルで開いて確かめる。
        *   `node --test` で全件合格を確かめる。JSDoc の記載漏れが無いことを確かめる。
        *   本RESの詳細作業内容を記載する。
        *   開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が出る場合は、資料本体は修正せず、その旨を「開発資料の更新予定」欄に追記する。
*   [x] タスク4: 検査3 `import` を足す（資料の表の読み取り・向き・列挙の古さ・循環）
    *   **監査** : あり（新しい仕組み。資料の表を読む）
    *   **対象ファイル** :
        *   `./tools/check-rules.js` :更新
    *   **作業内容** :
        *   2章 要件1の「表の置き方」「行の書式」「照らし方」と、要件2の「検査3 `import`」のとおりに、表の読み取り（書式の誤りは資料の行番号を出して終了コード2）、import の取り出し、向きの照合、列挙の古さ、`js/` の循環を足す。表の書式と照らし方・取り出す import の種類を各関数の JSDoc に書き、概要の検査の一覧に `import` と資料の表の場所を足す。
        *   `node tools/check-rules.js` を実行し、終了コードと検査ごとの件数を書く。`import` の違反は0件の見込み（`main.js → io/` はタスク1で表に足した）。`import` の違反が出たら、`js/`・資料を直さず例外も足さずに、件数と内訳を懸念事項に書いて中断する（誤検知と分かったものはスクリプトを直す）。
        *   `js/check/SpriteCheckPage.js` の `import(url)` が読まれていないこと、`test/` の `import('node:test')` 型参照が合格していることを確かめる。
        *   `node --test` で全件合格を確かめる。JSDoc の記載漏れが無いことを確かめる。
        *   本RESの詳細作業内容を記載する。
        *   開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が出る場合は、資料本体は修正せず、その旨を「開発資料の更新予定」欄に追記する。
*   [x] タスク5: 検出できることと実行時間を確かめる
    *   **監査** : あり（誤検知・見落としが見つかればスクリプトを直す）
    *   **対象ファイル** :
        *   `./tools/check-rules.js` :更新（確かめで誤りが見つかったときだけ）
    *   **作業内容** :
        *   2章 要件6の手順で、リポジトリの外の一時フォルダに写しを作り、写しが今のリポジトリと同じ件数になることを確かめてから、次を1つずつ足して（または写しを書き換えて）、出力と終了コードを確かめる。各ケースの出力の行と終了コードを詳細作業内容に書く。
            *   `header`：1行目が `/**` でない／「責務」の語が無い／`*/` が6行目以降。
            *   `jsdoc`：JSDoc の無い最上位の `function`・`export const f = () => …`・`class` とそのメソッド・`get`・`static`・`#` のメソッド。あわせて、文字列・テンプレートリテラル・正規表現・コメントに `{` を含む行の後の最上位の関数が検出されること、関数の中の関数・コールバック・オブジェクトリテラルのメソッド・フィールドが出ないこと。
            *   `import`：`js/core/ → js/edit/`（向き）、`js/edit/` の列挙外のファイルから `js/io/`、`js/check/ → js/io/` の `SpriteSerializer` 以外、`js/` からの `node:fs`、裸の名前（`lodash`）、複数行の `import { … } from`、`js/shapes/` から `js/core/` への型参照、`js/core/` の列挙外のファイルから `shapes/ShapeGeometry` への型参照、`js/core/` の2ファイルの循環、表の列挙の古さ（列挙にあるファイルを写しから消す、列挙のファイルの該当 import を消す）。文字列の中の `import … from '…'` が読まれないこと。
            *   例外のコメント：理由ありで打ち消される／理由なしが `[ignore]`／直後の行に違反の無いものが `[ignore]`／`header` の例外が `[ignore]`。
            *   終了コード2：`import-rules` のブロックが無い、2つある、書式の誤りの行がある、閉じない文字列の `.js` がある。
            *   違反があるとき終了コード1・出力の形が `ファイル:行 [検査名] 内容` と最後の件数の1行であること。
            *   引数なしで、リポジトリの外のカレントディレクトリから実行しても、リポジトリを調べること。
        *   今のリポジトリでの実行時間を計って書く（数秒以内）。
        *   確かめた後に一時フォルダを消す（リポジトリの中に一時ファイルを作らない）。
        *   スクリプトを直したときは、`node tools/check-rules.js` の件数がタスク4と同じ（または誤検知を除いた数）であること、`node --test` の全件合格、JSDoc の記載漏れが無いことを確かめる。
        *   本RESの詳細作業内容を記載する。
        *   開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が出る場合は、資料本体は修正せず、その旨を「開発資料の更新予定」欄に追記する。
*   [x] タスク6: `test/core/` の補助関数に JSDoc を足す
    *   **監査** : なし（コメントの行だけの追加）
    *   **対象ファイル** :
        *   `./test/core/` のうち、`node tools/check-rules.js` の `jsdoc` の違反に出たファイル :更新（コメントの行だけ）。目安は REQ【前提】の `ItemPlaceRules`・`InsertTargetRules`・`SoloVisibilityRules`・`RemovalRules`・`ItemStateRules`・`RotationRules`・`ListDragRules`・`GroupTreeRules`・`GroupSelectionRules`・`GroupCollapseRules`・`ItemRowRules.compound` の各 `.test.js`
    *   **作業内容** :
        *   2章 要件3のとおり、違反の各宣言の直前に、その補助関数の役割・`@param`（型と意味）・`@returns`（型と意味）を書いた JSDoc を足す。中身はその関数の本体と呼び出しを読んで書く。テストのコード・名前・空行の位置は変えない。
        *   要件3のコマンドで、差分がコメントの行だけであることを確かめる（出力が空）。
        *   `node tools/check-rules.js` で `test/core/` の `jsdoc` の違反が0件になったことと、全体の終了コード・件数を書く。`node --test` で全件合格を確かめる。
        *   本RESの詳細作業内容を記載する。
        *   開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が出る場合は、資料本体は修正せず、その旨を「開発資料の更新予定」欄に追記する。
*   [x] タスク7: `test/shapes/`・`test/io/` ほか残りの補助関数に JSDoc を足す
    *   **監査** : なし（コメントの行だけの追加）
    *   **対象ファイル** :
        *   `./test/` のうち `test/core/` 以外で `jsdoc` の違反に出たファイル :更新（コメントの行だけ）。目安は `test/shapes/PathSplitRules.segments.test.js`・`PathSplitRules.split.test.js`・`PathVertexRules.select.test.js`・`PathVertexRules.remove.test.js`・`EndpointSnapRules.scan.test.js`、`test/io/DrawElementReader.test.js`
    *   **作業内容** :
        *   タスク6と同じ手順・同じ確かめ方で行う。
        *   `node tools/check-rules.js` が違反0件・終了コード0になったことを書く。`node --test` で全件合格を確かめる。
        *   本RESの詳細作業内容を記載する。
        *   開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が出る場合は、資料本体は修正せず、その旨を「開発資料の更新予定」欄に追記する。
*   [x] タスク8: 検査コマンドを憲法1章に書き、監査役の定義と運用の文書の範囲を合わせる
    *   **監査** : あり（ファイルをまたぐ運用の文言の変更で、監査の範囲が変わる）
    *   **対象ファイル** :
        *   `./PROJECT_CONSTITUTION.md` :更新（1章の検査コマンドの行だけ）
        *   `./.claude/agents/oz-auditor.md` :更新（diff モードの検査コマンドの段落だけ）
        *   `./_doc/PROJECT_AI_WORKFLOW.md` :更新（3-3節の「各タスクの差分の監査（diff 監査）は…」の1段落だけ。ほかの節は読まない）
    *   **作業内容** :
        *   2章 要件4のとおりに3か所を書き換える。範囲（対象の検査）を書き写さず、`tools/check-rules.js` の先頭を指す。
        *   `oz-auditor.md` の final モードの観点3が、書き換えた diff モードの段落と食い違わないことを確かめ、結果を詳細作業内容に書く（食い違えば直し方を懸念事項に書いて中断する）。
        *   `node tools/check-rules.js`（違反0件・終了コード0）と `node --test`（全件合格）を確かめる。
        *   本RESの詳細作業内容を記載する。
        *   開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が出る場合は、資料本体は修正せず、その旨を「開発資料の更新予定」欄に追記する。
*   [x] タスク9: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :更新（1章の構成図、3章）
    *   **作業内容** :
        *   「開発資料の更新予定」のうちタスク9の項目と、各タスクで追記された項目を反映する。反映は資料冒頭の記載基準に従い、層の地図・責務の持ち主・ソースの引き方が変わるときだけ今の形を書く（スクリプトの中身・検査の判定の細部・Phaseの番号・経緯は書かない）。
        *   ※実装AIによる開発資料の書き換えは原則禁止だが、この最終タスク（とタスク1）だけは明示的な例外とする。
        *   `node tools/check-rules.js`（違反0件・終了コード0。`tools/` の構成図の追加で表の読み取りが壊れていないこと）と `node --test`（全件合格）を確かめ、終了コード・件数・実行時間を書く。
        *   本RESの詳細作業内容を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 資料1章の import してよい向きを、スクリプトが読める表と判断の要る向きの文章に書き直す
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` 1章の旧52〜67行目を、要件1の形（本線と循環の1行・`import-rules` の表・判断の要る向きの文章・`check/` の文章）に置き換えた。構成図・2章・3章・冒頭は変えていない。凡例・表の行は RES の形のまま。
    *   照合（旧52〜67行目）：52行目 → 表の `js/main.js` の行（`js/io/` を足した）。53行目 → 表の `js/wiring/` の3行（`ToolIconWiring`・`ItemListWiring → ItemListRowDrag`）、状態を持つ部品の2つは文章に残した。54〜57行目 → 表（`core/` 内・`core/→shapes/` の例外と型参照の行・`shapes/` 内）、`applyAffineTransformToPoint`・`AffineTransform` は文章に残した。58行目 → 表の `出元だけ:`。59行目 → 表の `なし`。60行目 → 表の `check/` の2行と残した文章。61〜64行目 → 表の `出元だけ:`（件数は書かず）と、`shapes/` 内・`edit/ → core/` の規則のファイルのみの文章。65〜67行目 → 文章（66行目は「（規則からの向きは次の項）」とだけ直した：箇条の入れ子に合わせ「次の行」を「次の項」にした）。
    *   コードとの一致：`edit/ → io/` 6ファイル・`edit/ → core/` 17ファイル・`edit/ → shapes/` 5ファイルは、`grep` した `js/edit/` の import 元ファイル名の一覧と一致。`main.js` の import 先フォルダ（core・edit・io・palette・wiring）、`wiring/` の import 先（core・edit・palette・wiring 内）も一致。それ以外の行は RES が今のコードと照らして作ったものを信頼し再照合していない。
    *   記載基準：経緯・予定は書いていない。ソースに書くべき照らし方の細部は `tools/check-rules.js` を指すだけにした（`tools/check-rules.js` はタスク2以降で作る。この時点では未存在）。
    *   `node --test`：4464件すべて合格。

### タスク2: `tools/check-rules.js` の土台（ルート・ファイルの収集・字句の読み取り・出力・終了コード・例外のコメント）と検査1 `header` を作る
*   **作業内容** :
    *   `tools/check-rules.js` を新規作成。1行目から責務定義（3行以内）、続けて概要のブロックコメント（使い方・出力・終了コード・検査の一覧は `header` のみ・例外のコメント）。関数：`resolveRoot`・`collectJsFiles`・`slashStartsRegex`・`tokenize`（内部にテンプレートの `${ }` を再帰で読む `scan`）・`checkHeader`・`applyIgnoreComments`・`formatViolations`・`main`。typedef は `Violation`・`Token`・`SourceFile`。`node:fs`・`node:path`・`node:url` だけを import。
    *   例外のコメントは `jsdoc`・`import` を受け付け、`header`・不明な検査名・理由空・直後の行に打ち消す違反が無い場合は `[ignore]` の違反（現時点は `header` のみの検査なので、例外のコメントを書けば必ず `[ignore]` になる）。`header` の違反と `[ignore]` の違反は `noIgnore`。
    *   `node tools/check-rules.js`：終了コード0、「検査に合格（違反 0 件）」。`header` は 0 件（`js/`・`test/`・`tools/`）。全 `.js` の字句の読み取りは終了コード2を出さずに通った。実行時間は約0.4秒。
    *   動作確認：リポジトリ外の一時フォルダでテンプレートのネスト・正規表現（引用符入り）の字句の読み取りが通り、責務定義の無いファイルは `[header]` で終了コード1になることを確かめた（一時フォルダは削除済み）。
    *   `node --test`：4464件すべて合格。
    *   JSDoc：全関数・typedef・クラスに記載済み。

### タスク3: 検査2 `jsdoc` を足す
*   **作業内容** :
    *   `tools/check-rules.js` に `findClosingBracket`・`initializerIsFunction`・`findJsdocTargets`（内部に `readDeclaration`・`readClassMembers`）・`checkJsdoc` を足し、`main` で `checkHeader` の後に呼ぶ。見る宣言・見ない宣言・フィールドの前提は `findJsdocTargets` の JSDoc に、判定は `checkJsdoc` の JSDoc に書いた。概要の検査の一覧に `jsdoc` を足した。
    *   タスク2の監査メモにあった不可視文字（NBSP・BOM）のリテラルを、`' '`・`'﻿'`・`/^﻿/` のエスケープ表記に置き換えた（ふるまいは変えない）。
    *   `node tools/check-rules.js`：終了コード1、`jsdoc` の違反 50 件（`header` は 0 件）。`js/`・`tools/` は 0 件、`test/` は 50 件（17ファイル）。`test/core/` 28件（GroupCollapseRules 2・GroupSelectionRules 2・GroupTreeRules 2・InsertTargetRules 5・ItemPlaceRules 6・ItemRowRules.compound 1・ItemStateRules 3・ListDragRules 2・RemovalRules 3・RotationRules 2・SoloVisibilityRules 3）、`test/shapes/` 19件（EndpointSnapRules.scan 1・PathSplitRules.segments 8・PathSplitRules.split 4・PathVertexRules.remove 2・PathVertexRules.select 3）、`test/io/` 1件（DrawElementReader）。実行時間は約0.4秒。
    *   確認：出力の `GroupCollapseRules.test.js:14`（`const s = (id) => …`）・`DrawElementReader.test.js:14`（`const P = (x, y) => …`）を開き、最上位のアロー関数の定数で JSDoc が無いことを確かめた。内側の関数・コールバック・クラスのフィールドは出ていない（`tools/check-rules.js` 自身の内側の補助関数は JSDoc 付きで、違反に出ない）。
    *   `node --test`：4464件すべて合格。

### タスク4: 検査3 `import` を足す（資料の表の読み取り・向き・列挙の古さ・循環）
*   **作業内容** :
    *   `tools/check-rules.js` に `parseRuleLine`・`readImportRules`（表の読み取り。書式の誤りは資料の行番号を出して終了コード2）・`resolveSpecifier`・`extractImports`・`specMatches`・`pairMatches`・`ruleMatches`・`isImportAllowed`・`checkImports`（向きと列挙の古さ）・`findImportCycles`（`js/` の実行時の循環）を足し、`main` で表を読んでから呼ぶ。typedef は `ImportRule`・`ImportRef`。表の書式と照らし方は `parseRuleLine`・`isImportAllowed`・`checkImports` の JSDoc に、取り出す import の種類は `extractImports` の JSDoc に書いた。概要に `import` の一覧と資料の表の場所、終了コード2の資料まわりを足した。
    *   `node tools/check-rules.js`：`import` の違反は 0 件、`header` 0 件、`jsdoc` 50 件（タスク3と同じ）。終了コード1（`jsdoc` のため）。実行時間は約0.4秒。
    *   取り出しの判断：初回は `test/io/CodeExporter*.test.js` の `import('data:text/javascript,' + encodeURIComponent(text))`（文字列に `+` が続く動的 import）が裸の指定として3件出た。「`import(` の直後が文字列」を「文字列だけで `)` で閉じるもの」に絞り（`extractImports` の JSDoc にも記載）、式を渡す動的 import は読まない扱いにして0件になった。
    *   確認：`js/check/SpriteCheckPage.js:173` の `import(url)` は読まれていない。`test/` の `import('node:test')` 型参照（`CanvasFileOperations.elements.test.js:26` など）は違反に出ていない（合格）。リポジトリ外の一時フォルダの写しに、表に無い向き・裸の名前の import を足したファイルを入れると、2件とも `[import]` で出ることを確かめた（一時フォルダは削除済み）。体系的な検出の確かめはタスク5。
    *   `node --test`：4464件すべて合格。JSDoc：足した関数・typedef すべてに記載済み。

### タスク5: 検出できることと実行時間を確かめる
*   **作業内容** :
    *   確かめ用の写し：OS の一時フォルダ（`mktemp -d`）に `PROJECT_ARCHITECTURE.md`・`js/`・`test/`・`asset/`・`tools/` を写し、`.js` の件数がリポジトリと一致（js 134・test 185・asset 2・tools 1）し、写しの出力も本物と同じ（`jsdoc` 50 件）であることを確かめてから、ケースごとに写しを作り直して1つずつ書き換えた（写しは確かめた後に削除。リポジトリの中に一時ファイルは作っていない）。`tools/check-rules.js` は変えていない（誤検知・見落としは見つからなかった）。以下は `test/` の既存の `jsdoc` 50 件を除いた出力。違反が出るケースは終了コード 1、終了コード2のケースは 2。
    *   `header`（`js/core/GridSpacingRules.js:1`）：1行目を `/*` にする→`[header] 1行目が /** で始まる責務定義のコメントではない`、「責務」を消す→`[header] 先頭のコメントに「責務」の語が無い`、7行で閉じるコメントにする→`[header] 先頭のコメントが5行目までに閉じない`、先頭に `//` 行を足す→1行目が `/**` でない違反。
    *   `jsdoc`（新規 `js/core/Zz.js`）：JSDoc の無い最上位の `export const f = () =>`・`async x =>`・`const f = function`・`export default class` とその `constructor`・メソッド・`get`・`set`・`static`・`async`・`*gen`・`#p`・`static async`・`export async function` が `[jsdoc] JSDoc が無い: 名前` で出た（14件。ファイル先頭の `function f1` は、直前の責務定義コメントが JSDoc 扱いになるため出ない。仕様どおり）。文字列（`'{'`・`"{{"`）・テンプレートリテラル（`${ '{' }` を含む）・正規表現（`/[{]/g`・`/"id":"[^"]*",/g`）・`//` と `/* */` のコメントに `{` を含む行の後の最上位関数 `afterBraces` が `:11` で出た。JSDoc 付き関数の内側の関数・コールバック・オブジェクトリテラルのメソッドとアロー・クラスのフィールド・`const K = class {}`・関数でない定数は出ず、JSDoc 付きクラスの JSDoc の無いメソッド `K2.nodoc` だけが出た。
    *   `import`（各ケースは1行足した写し。出力は `ファイル:行 [import] …`）：`js/core/ → js/edit/`→`向きが表に無い（import）`、`js/edit/PathJoiner.js → js/io/DocumentSerializer.js`（列挙外）→向き違反、`js/check/SpriteCheckPage.js → js/io/DocumentSerializer.js`→向き違反（`SpriteCheckInspector → SpriteSerializer` は元から合格）、`js/ → node:fs`→`向きが表に無い（import）: … → node:`、`lodash`→`指定が相対パス（./・../）でも node: でもない、またはルートの外を指す`、複数行 `import {…} from`→`import` の字句の行（:43）で向き違反、`js/shapes/Line.js → js/core/ToolRules.js` の型参照→`向きが表に無い（型参照）`、`GridSpacingRules`（列挙外）から `shapes/ShapeGeometry` への型参照・実行時 import→どちらも違反、`GridSpacingRules` の自己 import と `GridSpacingRules ⇄ SpriteFitRules`→`[import] 循環: a → b → a` が閉じる import の行に出た（2件）。文字列・テンプレートリテラル・`//`・`/* */` の中の `import … from '…'` は読まれず違反は増えない。
    *   列挙の古さ（`PROJECT_ARCHITECTURE.md:行 [import] 列挙が古い: …`）：`SnapshotAdapter.js` を消す→`出元だけ: のファイル … が無い`（2行）、`ShapeInserter` の `io/` の import を消す→`この行に当たる importが無い`、`ShapeGeometry.js` を消す→`先だけ: のファイル … が無い`（2行）、`ItemListWiring` の `ItemListRowDrag` の import を消す→`出元だけ` と `先だけ` の2件、`ScaleHandleRules` の型参照を消す→`出元だけ: のファイル … に、この行に当たる型参照が無い`。
    *   例外のコメント：理由ありの `// check-rules-ignore import:`（`lodash`）と `jsdoc` は打ち消されて違反が増えない、理由なし→`[ignore] 例外のコメントの理由が空` と打ち消されない `[import]`、直後に違反の無いもの→`[ignore] … 直後の行に打ち消す jsdoc の違反が無い`、`header` の例外→`[ignore] … 検査名 "header" は使えない` と `[header]` が残る、検査名 `foo`→`[ignore] … 検査名 "foo" は使えない`、循環の行の直前の例外→`[ignore]`（打ち消す違反が無い）と `[import] 循環` が残る。
    *   終了コード2（読めない箇所だけを出して終わる）：`import-rules` のブロックが 0 個→`PROJECT_ARCHITECTURE.md: import-rules のブロックが 0 個ある`、2 個→`… 2 個ある`、書式の誤り→`PROJECT_ARCHITECTURE.md:77 表の書式の誤り（読めない語: ほげ:）`、閉じない文字列・コメント・テンプレートリテラル・正規表現→`js/core/GridSpacingRules.js:43 字句を読めない（閉じない…）`、資料が無い→`PROJECT_ARCHITECTURE.md を読めない（ENOENT…）`。いずれも終了コード 2。
    *   出力の形：違反があるとき終了コード 1、`ファイル:行 [検査名] 内容` の行と最後の `違反 N 件` の1行。引数なしで、リポジトリの外のカレントディレクトリ（`/tmp`）から実行しても、リポジトリを調べて `違反 50 件`・終了コード 1 になった。
    *   実行時間：リポジトリで `node tools/check-rules.js` は約 0.44 秒（写しは約 0.48 秒）。
    *   リポジトリの `node tools/check-rules.js`：タスク4と同じ（`jsdoc` 50 件、`header`・`import` 0 件、終了コード 1）。`node --test`：4464件すべて合格。スクリプトは変えていないので JSDoc の確認は不要。
    *   RES の修正（タスク4の監査の指摘）：2章 要件2「検査3 `import`」の「読む import」を、実装（`extractImports`）に合わせて「`import(` の直後が文字列だけで `)` で閉じるもの（実行時）」に直し、読まないものに「文字列の後に `+` などの式が続く動的 import」を足した。

### タスク6: `test/core/` の補助関数に JSDoc を足す
*   **作業内容** :
    *   `test/core/` の11ファイルの最上位の補助関数に JSDoc（責務・@param・@returns）を足した。GroupCollapseRules（`s`・`g`）・GroupSelectionRules（`s`・`g`）・GroupTreeRules（`s`・`g`）・InsertTargetRules（`shape`・`group`・`above`・`inside`・`bottom`）・ItemPlaceRules（`s`・`g`・`above`・`below`・`inside`・`bottom`）・ItemRowRules.compound（`noSel`）・ItemStateRules（`s`・`g`・`ids`）・ListDragRules（`sh`・`gr`）・RemovalRules（`s`・`g`・`outline`）・RotationRules（`frameOf`・`close`）・SoloVisibilityRules（`s`・`g`・`start`）。
    *   差分の確認：`git diff -U0 -- test/` は `test/core/` の11ファイルの追加だけ（179行）で、削除の行は0、追加の行はすべて JSDoc のコメントの行（`/**`・`*`・`*/`）。コードの行は変えていない。
    *   `node tools/check-rules.js`：終了コード1、違反 19 件。すべて `jsdoc` で、`test/shapes/` 18件・`test/io/` 1件（タスク7で扱う分）。`test/core/` は 0 件、`header`・`import` も 0 件。
    *   `node --test`：4464件すべて合格。
    *   監査の指摘による修正：`test/core/ItemPlaceRules.test.js` の `s` の JSDoc から、関数に無い引数 `extra` の @param を1行削除した。

### タスク7: `test/shapes/`・`test/io/` ほか残りの補助関数に JSDoc を足す
*   **作業内容** :
    *   `test/io/DrawElementReader.test.js`（`P`）、`test/shapes/EndpointSnapRules.scan.test.js`（`pointsOf`）、`PathSplitRules.segments.test.js`（`P`・`withId`・`open5`・`closed5`・`rect`・`targets`・`pointsOf`・`xy`）、`PathSplitRules.split.test.js`（`P`・`withId`・`targets`・`pointsOf`）、`PathVertexRules.remove.test.js`（`P`・`bez`）、`PathVertexRules.select.test.js`（`P`・`openPath`・`closedPath`）の計19宣言の直前に JSDoc（責務・@param・@returns）を足した。@param は各関数が実際に取る引数だけ。テストのコード・名前・空行の位置は変えていない。
    *   差分の確認：要件3のコマンドの出力は空。`git diff -U0 -- test/` の削除の行は0（`git diff --stat` は6ファイル 85 行の追加のみ。タスク6の分は既にコミット済み）。
    *   `node tools/check-rules.js`：終了コード0、違反 0 件。`node --test`：4464件すべて合格。

### タスク8: 検査コマンドを憲法1章に書き、監査役の定義と運用の文書の範囲を合わせる
*   **作業内容** :
    *   `PROJECT_CONSTITUTION.md` 1章 9行目を要件4の文言（`node tools/check-rules.js`・終了コード0を合否・各タスクの後（diff 監査の前）に実行・見る決まりと例外の書き方は `tools/check-rules.js` の先頭）に置き換えた。ほかの行は変えていない。
    *   `_doc/PROJECT_AI_WORKFLOW.md` 174行目の段落の1文を要件4のとおり置き換えた（import の向きまでを検査コマンドで確かめ、責務の持ち主の外での呼び出しは diff 監査と final で見る）。段落のほかの文は変えていない。
    *   `.claude/agents/oz-auditor.md` 37行目：実装AIの編集がフックに拒否されたため、発注者が手で置き換えた。`git diff -- .claude/agents/oz-auditor.md` の実差分で、置き換えた文が予定（5章に書いた文）と一字一句同じであること、変更がこの1行だけであることを確かめた。
    *   final モードの観点3（52行目）：「責務の持ち主の外で扱う変更…（判断の要るものだけ。検査コマンドが見るものは見ない）」は、責務の持ち主の外での扱いを判断の要るものとして見る読み方で、書き換える diff モードの段落（責務の持ち主の外での呼び出しは引き続き判定する）と食い違わない。変更不要。
    *   `node tools/check-rules.js`：終了コード0、違反 0 件。`node --test`：4464件すべて合格。

### タスク9: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` に更新予定のタスク9の4項目を反映した：1章の構成図の `test/` の行の後に `tools/` の行、3章「ファイルの一覧と責務」の全 `.js` に `tools/`、「自動テスト」の「Node.js はテストと検査のスクリプト（`tools/check-rules.js`）の実行にだけ使い」、「自動テスト」の項（「やらないこと」まで）の直後に「検査コマンド」の項。各タスクで追記された更新予定の項目は無かった。経緯・検査の判定の細部は書いていない。
    *   `node tools/check-rules.js`：終了コード0、違反 0 件（表の読み取りは壊れていない）。実行時間は約0.45秒。`node --test`：終了コード0、4464件すべて合格（fail 0）。

## 5. 懸念事項・要確認ポイント
*   **タスク1**：資料が「`tools/check-rules.js` がこの表を読む」と書くが、スクリプトはタスク2〜4まで存在しない。66行目由来の文の「次の行」→「次の項」の1語だけ変えた。
*   **計画時に読んだ範囲**：【関係する範囲】のほか、字句の読み取りの設計のため、`js/`・`test/` の正規表現リテラル・テンプレートリテラル・複数行の `import {`・文字列でない動的 import の有無を `grep` で確かめた（該当行だけを見た。関数の処理は読んでいない）。表の行は、リポジトリの外の一時スクリプトで全 `.js` の import・型参照を取り出して作った（リポジトリは変えていない）。
*   **`edit/ → core/` の「17ファイルだけ」**：件数を消し、表の `出元だけ:` に17ファイルを列挙する形にした（「だけ」の制約を落とさず、件数を2か所に書かないため）。`edit/` のファイルが新たに `core/` の規則を import するときは、表にその名前を足す必要がある（今の資料でも「17ファイル」の数を直す必要があったのと同じ）。
*   **`io/` 内・`check/` 内・`core/` 内・`edit/` 内・`shapes/` 内の import**：今の資料は `io/` 内の import を明記していないが、禁じてもおらず実コードにある（`FileContentReader → DocumentSerializer` など）ため、表に `js/io/ -> js/io/` として書いた。
*   **`core/ShapeFactory` から `shapes/` への型参照**：今は無い。表では `core/ → shapes/` の型参照は `(型参照)` の行（`ScaleHandleRules`・`RotationRules` → `ShapeGeometry`）だけで照らすため、`ShapeFactory` が型参照を足すと違反になる（資料の「ほかの `core/` のファイルは `shapes/` への型参照を足さない」の読み方に合わせた）。
*   **表の凡例の重複**：表を入口の地図として読めるよう、表の先頭に `#` の凡例を数行置く。照らし方の細部の正本は `tools/check-rules.js` の JSDoc で、凡例は語の意味だけにとどめる。
*   **`oz-auditor.md` の diff モードの観点**：資料1章に残す判断の要る向き（`core/` 内の向き・`edit/ → core/` が規則のファイルのみ など）は、diff モードの観点1〜6に明記された観点ではない（観点3の「責務定義を逸脱するロジック」に近い）。本REQは diff モードの検査コマンドの段落以外を変えないため、観点は足さない。
*   **`jsdoc` の見落とし**：クラスのフィールドが `;` で終わらないと、その次のメンバーを見落とす（誤検知はしない）。今のコードのフィールドの書き方で見落としが出ていないかは、タスク3・5で確かめる。
*   **タスク2**：`PROJECT_ARCHITECTURE.md` が無い／`import-rules` のブロックが0個・2個以上の終了コード2は、資料を読む検査3（タスク4）で足す（このタスクでは資料を読まない）。字句の読み取りは `=>` だけ2文字の記号字句にし、ほかの記号は1文字ずつ。正規表現の判定は、直前の字句が `}` のときは除算として読む（`}` の直後の正規表現リテラルは現コードに無い前提）。`checkHeader` の JSDoc 内は `*/` を書けないため「ブロックコメントの終端」と表現した。
*   **タスク3**：クラスのフィールドが `;` で終わらない見落としが今のコードに出ているかは、`js/` が0件のため未確認（タスク5の検出の確かめで足せる）。ステートメントの始まりは直前の字句が `;`・`}`・無しのときだけ宣言として読むため、`;` を省いた直前の文の後ろの宣言は見落とす（誤検知はしない）。
*   **タスク4**：向きの表は `import` の違反0件・列挙の古さ0件で、資料の表（タスク1）と今のコードは一致した。`import(` に式を渡す動的 import は読まない（`+` 連結の `data:` URL）。型参照の行 `(型参照)` が無い組は `出元だけ:`・`先だけ:` を当てない実装。`export` は `export * from`・`export { … } from` の形だけ読む（`export const …` などは import ではない）。`/**` 以外のブロックコメントに書いた `import(` の型参照は読まない。スクリプト自身の `/**` コメントに「import( の直後に引用符で囲んだ文字列」の例を書くと型参照として読まれるため、書かないこと。
*   **タスク8（対応済み。発注者が反映）**：`.claude/agents/oz-auditor.md` 37行目は実装AIの編集がフックで拒否されたため、発注者が手で置き換えた（実差分で予定どおりと確認済み）。置き換えの内容は次のとおり：`検査コマンドが見る観点（下の3のうち新規ファイルに責務定義があるか・責務の持ち主の外での呼び出し、4）は判定しない。ほかの観点（判断の要るもの）に絞る。` を `検査コマンドが見るもの（そのスクリプトの先頭に挙げたもの）は判定しない：下の3のうち新規ファイルに責務定義があるか、4のうちスクリプトが対象とする宣言の JSDoc の有無。3のうち責務定義を逸脱するロジック・責務の持ち主の外での呼び出しと、4のうちスクリプトの対象外の宣言（関数の中の関数など）は、引き続き判定する。` に置き換えた。
*   **タスク5**：確かめでスクリプトの誤検知・見落としは見つからず、変更なし。クラスのフィールドが `;` で終わらない見落としは、確かめでは足していない（仕様どおり誤検知はしない前提）。ファイル先頭の責務定義コメントの直後の宣言は、そのコメントが JSDoc として扱われるため `jsdoc` の違反に出ない（`header` が責務定義の有無を見るので実害は小さいが、先頭の宣言の JSDoc 漏れは見落とす）。存在しないファイルへの import（写しで `SnapshotAdapter.js` を消した場合）は、向きの表の照合だけで、ファイルの有無は見ない。
*   **通しの監査（final）・構成図の `tools/` の行（発注者の判断で残した）**：`PROJECT_ARCHITECTURE.md` 38行目の構成図の `tools/` の行（「node: だけを import する。…js/・test/ からは参照しない」）が、import の表の `tools/ -> node:` と同じ事実を書いていて重複だと指摘された。REQ 要件5の指定の文言どおりで、構成図の `asset/sprite/`・`test/` の行も同じく import に触れていて形がそろうため、そのまま残した。
*   **通しの監査（final）・`edit/ → core/` の箇条（そのまま残した）**：import の向きの節の「`edit/ → core/` で import するのは規則のファイルのみ…」の箇条が、構成図の `edit/` の行と同じ事実を書いていると指摘された。書き直し前の資料にもあった重複で、REQ と食い違わないため、そのまま残した。
*   **観点外メモ（通しの監査）**：タスク6とタスク7で JSDoc の書き出しの形（`/**` の次の行から書くか、`/** 説明` と同じ行から書くか）がそろっていない。決まりへの違反ではない。
