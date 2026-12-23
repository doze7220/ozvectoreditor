# 作業指示書 REQ: Interrupt : 型参照の向きの検査を締める
* ルール: `./PROJECT_CONSTITUTION.md`

## 【作業手順（厳守事項）】
本プロンプトは「型参照の向きの検査を締める」のInterruptである。必ず以下の順序で作業を行うこと。

1. ルール（`PROJECT_CONSTITUTION.md`）を熟読・把握すること。
2. 本REQの【関連する責務】を把握すること。作業に必要な責務情報はすべてここに記載されている。開発資料（`PROJECT_ARCHITECTURE.md`）で読むのは、冒頭の記載基準と1章の「import・呼び出ししてよい向き」だけでよい。
3. 対象ファイルを読み、【今の実装】・【関連する責務】に**記述されている内容と実コードが矛盾する**場合は、修正に着手せず、相違点を報告して指示を待つこと。記述にない事項の存在は相違とみなさない。
4. 相違がなければ、【実装要件】に従って修正を実行すること。
5. 修正が完了したら、【確かめること】をすべて行うこと。
6. Interrupt作業レポートテンプレート（`./_log/TEMPLATE_RES_Interrupt.md`）を元に、作業レポート（`./_log/res/YYMMDD_HHMM_RES_Interrupt_Tighten_Type_Ref_Direction_Check.md`）を新規作成して出力すること。RES冒頭に、参照元REQのファイル名（`261223_2012_REQ_Interrupt_Tighten_Type_Ref_Direction_Check.md`）を必ず記載し、【確かめること】の結果（コマンドの出力）を「詳細作業内容」に書くこと。
7. すべての作業が完了したら、チャットにて「実装が完了しました。確認をお願いします」と報告すること。

## 【目的】
`js/vector/`・`js/character/` の役割のフォルダ（`core/`・`edit/`・`io/`・`palette/`・`shapes/`・`wiring/`）のファイルに書いた JSDoc の型参照（`import('…')`）も、向きが違えば `node tools/check-rules.js` が違反として出すようにする。アプリの動きは変えない。

## 【今の実装】（現場設計が実コードと、リポジトリの外の写しで確かめた事実）
* 向きの表は `PROJECT_ARCHITECTURE.md` 1章の `import-rules` のコードブロックで、`tools/check-rules.js` がこれを読んで照らす。
* 組み立てのファイルの行は、出元をフォルダで書き、`出元だけ:` で1ファイルに絞っている（次の4行）。
  ```text
  js/vector/             -> js/vector/core/ js/vector/edit/ js/vector/io/ js/vector/palette/ js/vector/wiring/  出元だけ: VectorEditorSetup
  js/vector/             -> js/common/core/ js/common/edit/ js/common/io/ js/common/palette/ js/common/wiring/  出元だけ: VectorEditorSetup
  js/character/          -> js/character/core/ js/character/edit/ js/character/io/ js/character/palette/ js/character/wiring/  出元だけ: CharacterEditorSetup
  js/character/          -> js/common/core/ js/common/edit/ js/common/io/ js/common/wiring/  出元だけ: CharacterEditorSetup
  ```
* 出元のフォルダは前方一致で、型参照には `出元だけ:` を当てない（`isImportAllowed`）。だから、この4行が `js/vector/`・`js/character/` の中のすべてのファイルの型参照に当たり、向きが違っても通る。これが原因。
* 出元には `.js` で終わるファイルも書ける（`parseRuleLine`。`js/main.js` の行がこの形）。4行の出元をファイルで書けば、検査のスクリプトを変えずに締まる。写しで、`js/`・`test/`・`tools/`・`asset/` の全ファイルを出元、`js/` の全ファイルと `node:` を先にして総当たりで比べた結果：
  * 実行時の import の判定は、1組も変わらない。
  * 型参照の判定は、許される → 違反 の向きにだけ変わる。組み立ての2ファイルからの型参照の判定は変わらない。
  * 今のコードは、表を変えた後も違反0件（直すソースは無い）。

## 【実装要件】
対象ファイルは次の2つと、新規の作業レポートだけ。

### 要件1: `PROJECT_ARCHITECTURE.md`
* `import-rules` の表の、上の4行を次の形に置き換える（行の位置と先の並びは変えない。ほかの行は変えない）。
  ```text
  js/vector/VectorEditorSetup.js -> js/vector/core/ js/vector/edit/ js/vector/io/ js/vector/palette/ js/vector/wiring/
  js/vector/VectorEditorSetup.js -> js/common/core/ js/common/edit/ js/common/io/ js/common/palette/ js/common/wiring/
  js/character/CharacterEditorSetup.js -> js/character/core/ js/character/edit/ js/character/io/ js/character/palette/ js/character/wiring/
  js/character/CharacterEditorSetup.js -> js/common/core/ js/common/edit/ js/common/io/ js/common/wiring/
  ```
* 「表で照らせない、判断の要る向き（監査で見る）」の、「`js/vector/`・`js/character/` の役割のフォルダのファイルからの、JSDoc の型参照の向き。…役割のフォルダごとの行の向きに合っているかを目で見る。」の1項目を消す（検査で見つかるようになり、目で見る必要がなくなるため）。
* 実装AIによる開発資料の書き換えは原則禁止だが、**この2点だけは本REQの作業そのものなので、明示的な例外とする**。ほかの記述は変えない。

### 要件2: `js/common/core/EditorModeRules.js`（コメントだけ）
`EDITOR_MODE` の JSDoc の手順10を、次の内容に直す（折り返しの位置は前後の行に合わせてよい）。
* 見出しを「10. 検査の表」にする。
* 表に足す行の説明のうち、組み立てのファイルの行の括弧書き「（`出元だけ:`）」を、「（出元はフォルダではなくファイルで書く。例：`js/vector/VectorEditorSetup.js -> …`）」にする。ほかの文は変えない。
* 「組み立てのファイルの行を足すと、…監査で目で見る。」の項目を、次の内容に置き換える：組み立てのファイルの行の出元を、`js/<エディタ>/` のフォルダと `出元だけ:` で書かない。型参照には `出元だけ:` を当てないので（`isImportAllowed`）、`js/<エディタ>/` の中のどのファイルからの型参照も、向きが違っても検査で落ちなくなる。

## 【確かめること】
1. リポジトリで `node tools/check-rules.js` が `検査に合格（違反 0 件）`、`node --test` が `fail 0`。
2. **リポジトリの外の一時フォルダ**に `js/`・`test/`・`tools/`・`asset/`・`PROJECT_ARCHITECTURE.md` を写し、写しのファイルの末尾に次を1行ずつ足して、写しで `node tools/check-rules.js` を実行する。リポジトリのファイルには足さない。
   * 「向きが表に無い（型参照）」の違反になること（写しで、今の表では1〜5が通り、変えた後の表では6つとも違反になることを確かめてある）：

     | | 足すファイル | 足す行 |
     | --- | --- | --- |
     | 1 | `js/vector/palette/CanvasPalette.js` | `/** @typedef {import('../core/InputTracker.js').X} CheckA */` |
     | 2 | `js/vector/palette/CanvasPalette.js` | `/** @typedef {import('../../common/edit/CanvasLibrary.js').X} CheckB */` |
     | 3 | `js/vector/core/InputTracker.js` | `/** @typedef {import('../edit/NudgeEditor.js').X} CheckC */` |
     | 4 | `js/character/core/CharacterInputTracker.js` | `/** @typedef {import('../io/CharacterSerializer.js').X} CheckD */` |
     | 5 | `js/character/io/CharacterSerializer.js` | `/** @typedef {import('../../common/edit/CanvasLibrary.js').X} CheckE */` |
     | 6 | `js/vector/edit/NudgeEditor.js` | `/** @typedef {import('../io/UnderlayStorage.js').X} CheckF */` |
   * 違反にならないこと：`js/vector/VectorEditorSetup.js` に `/** @typedef {import('./core/InputTracker.js').X} CheckG */`、`js/vector/edit/NudgeEditor.js` に `/** @typedef {import('../../common/core/VectorModel.js').X} CheckH */`。
   * 合わせて `違反 6 件` になる。
3. `git diff` で、変わったのが要件1・2の行だけで、`js/` の変更がコメントの行だけであること。
4. `PROJECT_ARCHITECTURE.md`・`js/` を `出元だけ: VectorEditorSetup`・`出元だけ: CharacterEditorSetup` で探し、残っていないこと。

## 【関連する責務】
* `PROJECT_ARCHITECTURE.md` 1章の `import-rules` の表：import してよい向きの正本。検査のスクリプトは向きの表を持たない。
* `tools/check-rules.js`：表を読んで照らす検査。1行の書式は `parseRuleLine`、照らし方は `isImportAllowed` の JSDoc。
* `js/common/core/EditorModeRules.js` の `EDITOR_MODE` の JSDoc：エディタ（モード）を足すときの、複数のファイルに書き足す手順の置き場。

## 【今回やらないこと】
* `tools/check-rules.js` の変更（照らし方・書式・出力とも変えない）。
* 型参照に `出元だけ:`・`先だけ:` を当てること。フォルダの向きが合っていれば、列挙に無いファイルからの型参照は今までどおり通す（表の先頭の `(型参照)` の説明のとおり）。
* `check-rules.js` のほかの見落とし（JSDoc の漏れ、存在しないファイルへの import）の直し。
* `_doc/`・`.claude/` の変更（現場設計が行う）。`_log/` の中の過去の記録の書き換え。

## 【絶対遵守ルール (Constraints)】
* **アプリの動きを変えない** : `js/` で変えてよいのは要件2のコメントだけ。
* **今の形だけを書く** : 開発資料・コメントに、経緯（「以前は通った」など）やREQ・RESの番号を書かない。
* **行末を保つ** : 書き換える前に `git ls-files --eol <ファイル>` で測って保つ（作業ツリーでは `PROJECT_ARCHITECTURE.md` が CRLF、`EditorModeRules.js` が LF）。

## 【発注者の確認】
画面の動きは変わらないので、細かいテストプレイは要らない。強制再読み込み（`Ctrl`+`F5`）をして、ベクターエディタとキャラクターエディタの両方が今までどおり開けばよい。
