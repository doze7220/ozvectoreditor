# RES: 調査計画・調査レポート Survey : Phase 14-04 行き先の表との突き合わせ
* 参照元REQ: `./_log/req/261202_1911_REQ_Survey_Phase14-04_Table_Check.md`

## 1. 調査目的
Phase 14 では、開発資料の全項目に行き先（地図に残す・ソースへ移す・消す）を決めた表を作り、表に従ってソースのコメントへ移し、資料（`PROJECT_ARCHITECTURE.md`）を書き直した。本調査は、表の項目が行き先に実際に書かれていて取りこぼしがないことを確かめ、食い違い・取りこぼしを、直しの Interrupt（資料とコメントだけを直す）にそのまま渡せる一覧にする。本Phaseのクローズの資料の整合確認を兼ねる。

本調査では、ソースコード・資料ファイル（`PROJECT_ARCHITECTURE.md` を含む）・コメントを一切変更しない。書き込んでよいのは本RES（4章の自分のタスクの欄・5章・6章・3章のチェックボックス）だけである。番号の一覧のフォルダ（`./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/`）は計画立案で作成済みで、タスク実行では読むだけにする。

## 2. 調査要件

### 照合の材料（REQ の全文の写し）
*   **行き先の表**：`./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table/` の108ファイル。各ファイルに `| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |` の表がある。
    *   「場所」の行番号は、コミット `41151d2` の時点の元の資料（`PROJECT_ARCHITECTURE.md` と `_doc/arch/`）の行番号。
    *   「要旨」の欄に `\|` を含む行があるので、列を分けるときは `\|` を別の文字に置き換えてから `|` で分ける（awk・sed で単純に分けると列がずれる）。
    *   「行き先」は `残す:冒頭`・`残す:1章`・`残す:2章`・`残す:3章`・`移す:先頭`・`移す:JSDoc`・`消す:経緯`・`消す:ソース`・`消す:重なる`・`保留` のどれか。`相違` の印の行は、資料の文ではなく実コードの事実を行き先に書く決まりで作業した。
*   **行ごとの書いた先の記録**：表の「移し先・相手」と違う場所に書いた行があるので、**行き先は表ではなく、次の5つの RES の4章の記録で引く**。記録は `` `番号` → 書いた先 `` の形の1行（書かなかった行は `` `番号` → 書かなかった（理由：…） ``）。同じ番号が2つ以上の RES に記録されている行がある（2つ以上のフォルダにまたがる行、前のサブフェイズから後へ回した行）ので、5つの RES のすべての記録を集める。
    *   `./_log/res/261201_2107_RES_Phase14-02a_Core_Comments.md`（`js/core/`）… 略号 `02a`
    *   `./_log/res/261201_2254_RES_Phase14-02b_Shapes_IO_Comments.md`（`js/shapes/`・`js/io/`）… 略号 `02b`
    *   `./_log/res/261202_1013_RES_Phase14-02c_Edit_Comments.md`（`js/edit/`）… 略号 `02c`
    *   `./_log/res/261202_1327_RES_Phase14-02d_UI_Test_Comments.md`（`js/palette/`・`js/wiring/`・`js/check/`・`js/main.js`・`index.html`・`sprite-check.html`・`test/`）… 略号 `02d`
    *   `./_log/res/261202_1727_RES_Phase14-03_Doc_Rewrite.md`（`PROJECT_ARCHITECTURE.md`。`残す` の行と、`保留` から決めた行）… 略号 `03`
*   **`保留` の168行の決め方**（表は書き換えていない。決めた結果は上の RES の記録にある）：
    *   ソースへ移す・資料に残すと決めた行は、上の RES のどれかに記録がある。記録のとおりに照合する。
    *   消すと決めた行（画面の実測の px の値・自動テストの確認状況の記録・「記号は仮」の注記の `01-092`・`01-094`・`01-607`・`A3-3545`・`A3-3547`・`A3-3590`・`A3-3613`・`A3-3614`・`A3-3689`・`A3-3690`・`A3-3602`、`js/shapes/` の各ファイルの種類を述べる `12-059`・`12-210`・`12-251`・`12-282`・`12-307`・`12-502`・`12-553`・`A3-3516`・`A3-3564`（`12-008` と重なる）、`14-729`・`14-751`・`A3-5045`（ソースにある）、`A2-557`（`A2-555` と重なる）、`A1-1257`（`A2-079` と重なる）、`A1-950`（`A3-6085` と重なる）、`A1-958`（`A3-6153` と重なる）、分冊への案内・見出し・節への参照などの資料の構成の行）は、照合の対象にしない。ただし、重なる相手のある行（`12-059` など、`A2-557`・`A1-1257`・`A1-950`・`A1-958`）は、要件2の `消す:重なる` と同じ扱いで照合する。
*   **番号の一覧**：上の表と記録を機械的に引いて、タスクごとの番号の一覧（`task<n>_ids.md`）を作った（作り方・数の確かめ・解釈は3章の冒頭）。**タスク実行では、まず自分の番号の一覧を読む**。一覧には、各番号の表の行き先・要旨・相違の印・ほかの場所と、5つの RES のすべての記録（要件2は相手の記録。番号が行頭に来ない記録・補足の記録は `（補足）` とその行の全文）が並んでいるので、表と RES を引き直さなくても照合を始められる。一覧の内容に疑いがあるときだけ、表・RES の該当箇所を開いて確かめる。

### 調査範囲（REQ の写し）
*   **照合の対象**：表の行き先が `移す:先頭`・`移す:JSDoc`・`残す:冒頭`・`残す:1章`・`残す:2章`・`残す:3章`・`消す:重なる` の行と、`保留` のうち【照合の材料】で照合の対象とした行。行き先は、作業時の `HEAD` のソースと `PROJECT_ARCHITECTURE.md`。
*   **照合しない行**：表の行き先が `消す:経緯`（3,042行）・`消す:ソース`（6,203行）の行と、`保留` のうち消すと決めた行（重なる相手のある行を除く）。`消す:ソース` は、表を作るときにソースを読んで決めたものなので、本調査では照合しない。
*   **今回やらないこと**：ソース・資料の書き換え（コメントを含む。直しは後の Interrupt で行う）、ソースの処理と資料・コメントの網羅的な照合、テストの名前の文字列の直し。
*   **関係しない**：`_doc/` 配下の設計AI用の資料（`COWORK_STATUS.md`・`PROJECT_MILESTONE.md`・`PROJECT_AI_WORKFLOW.md` など）、`.claude/`、`README.md`。関数の処理そのものの正しさ（気づいた食い違いだけを記録する）。`test/` のテストの名前（`describe`・`it`・`test` に渡す文字列）。コードの文字列なので Phase 14 では直さない（発注者の決定）。経緯の言い方が残っていても挙げない。

### 要件1: `移す`・`残す` の行が行き先に書かれているか
*   対象：表の行き先が `移す:先頭`・`移す:JSDoc`（948行）、`残す:冒頭`・`残す:1章`・`残す:2章`・`残す:3章`（251行）の行と、`保留` から移す・残すと決めた行（36行）。番号の一覧の「要件」の列が `要件1` の行。
*   各行について、RES の4章の記録の書いた先を開き、表の「要旨」の事実が書かれているかを判定する（判定は下の【判定の基準】の書き方）。
*   記録が「書かなかった（理由：…）」の行（`03` の「2章に挙げない（…）」の形の記録も同じ扱い）は、理由が今のソース・資料で成り立つか（理由に挙げた場所に同じ事実があるか、経緯・資料の誤りという理由が正しいか）を判定する。
*   どの RES にも記録の無い番号は、`記録なし` として挙げ、【判定の基準】の探し方で探した結果を書く（計画立案の時点では該当なし。照合の対象のすべての番号に、5つの RES のどれかの記録がある（3章の冒頭））。

### 要件2: `消す:重なる` の行の事実が、重なる相手の行き先にあるか
*   対象：表の行き先が `消す:重なる` の147行と、【照合の材料】で重なる相手を決めた `保留` の13行。番号の一覧の「要件」の列が `要件2` の行。
*   各行について、「移し先・相手」の番号（相手の行。一覧の「相手」の列）の、RES の4章の記録の書いた先（一覧の「記録の書いた先」の列は相手の記録）を開き、**消した行の「要旨」の事実**が書かれているかを判定する。相手の行より消した行のほうが詳しく、その詳しい部分が行き先に無いときは `不足` とする。

### 要件3: 書き直した資料が実コードと合っているか
*   `PROJECT_ARCHITECTURE.md` の全111行（冒頭・1章・2章・3章）の、コードで真偽が決まる主張（フォルダ・ファイル・関数の名前と在りか、import の向き、「〜だけ」「〜にある」「無い」）を実コードと照らす。判定は【判定の基準】の資料の照合の項に従い、食い違いは本RESの5章に挙げる。
*   あわせて、資料に経緯（Phase の番号・前の形との比較・DIR・REQ・RES への参照）と、ソースのコメントと重なる記述（ソースに置き場のある事実）が残っていないかを見る。

### 要件4: ソースのコメントと資料に残る経緯・切れた参照を探す
*   ソースのコメント（`js/`・`test/`・`index.html`・`sprite-check.html`）と `PROJECT_ARCHITECTURE.md` から、経緯の言い方（Phase の番号、「従来」「旧来」「以前」「今までの」「本作業の前」「変更前」「〜のまま」のような前の形との比較、旧称、予定、DIR・REQ・RES への参照）と、消えた資料への参照（`_doc/arch`・分冊・資料の章や節の番号を指す言い方）を探す。テストの名前の文字列は対象にしない。
*   すでに分かっている候補（下の【すでに分かっている直しの候補】の6）は、今も残っているかを確かめて含める。
*   検索は1つの言い方だけで行わず、式・言い換えを5種類以上使い、使った式と件数を『調査内容』に残す。見つかった箇所は、今の形を述べる文に直せばよいか、消せばよいかの案を添える。

### 判定の基準（REQ の全文の写し）
*   **判定の書き方**（要件1・2。1つの番号に1つ）：
    *   `OK` … 要旨の事実が、記録の書いた先（同じファイルの同じ関数・型・クラスのコメント、資料の同じ章）に書かれている。言い回しが違ってもよい。要旨の事実が言い換えで含まれていれば足りる。
    *   `OK（場所違い）` … 記録の書いた先には無いが、同じ事実が別の場所のコメント（または資料の別の章）に書かれている。見つけた場所を書く。
    *   `OK（書かない理由が成り立つ）` … 記録が「書かなかった」で、理由が今のソース・資料で成り立つ。理由の根拠の場所を書く。
    *   `不足` … 要旨の事実の一部だけが書かれている。**書かれていない部分**を書く。
    *   `欠落` … 記録の書いた先にも、【探し方】で探した範囲にも無い。または「書かなかった」の理由が成り立たない。
    *   `経緯` … 事実は書かれているが、経緯の言い方（Phase の番号・前の形との比較など）を伴っている。該当の文を書く。
    *   `相違` … 書かれている文が実コードと食い違っている（照合の途中で気づいたものだけ。網羅的に処理を照らす必要はない）。RES の5章にも挙げる。
    *   `記録なし` … どの RES にも記録が無い（要件1の最後）。探した結果を併せて書く（例：`記録なし・OK（js/core/X.js Y）`）。
*   **探し方**（記録の書いた先に無いとき）：同じファイルのほかのコメント → 同じフォルダのファイルのコメント → 表の「ほかの場所」の欄が指す場所、の順に、要旨の語句と言い換えで `grep` する（使った式を書く）。それでも無ければ `欠落`。
*   **判定の基準の細目**：
    *   表の行に `相違` の印があるときは、資料の文ではなく実コードの事実が書かれていれば `OK` とする（RES の5章に、その行の実コードの事実が記録されているのでそれと照らす）。※番号の一覧の末尾に、5つの RES の5章からその番号を含む行を機械的に抜き出して載せた。「5章に記載なし」の番号は、実コードと直接照らす。
    *   要旨のうち経緯の部分（「〜で足した」など）は、行き先に無くてよい。
    *   「無い」「しない」の行は、その旨（または、その機能の入口が無いことが読み取れる文）が書かれていれば `OK`。コードに機能が無いことから読めるだけで、コメントに一言も無いものは、記録が「書かなかった（理由：コードから読める）」なら `OK（書かない理由が成り立つ）`、そうでなければ `欠落`。
    *   `消す:重なる` の行は、相手の行の判定とは別に、消した行の要旨で判定する（相手の行が `OK` でも、消した行の要旨の一部が無ければ `不足`）。
*   **資料の照合**（要件3）：
    *   コードで真偽が決まる主張（「〜だけ」「〜のみ」「import は〜のみ」「すべて」「〜件」「〜行」）がコードと文字どおりに食い違う場合は、好意的に読めば成り立つとしても『開発資料との相違』に挙げる（「推測・所見」へ回さない）。
    *   「だけ」と書かれていない列挙が網羅でないだけのもの（資料に書かれていない事項がコードに存在するだけのもの）は、相違としない。ただし、1章の構成図に入口のファイル（`index.html`・`sprite-check.html`・`js/main.js`）が無いことは、【すでに分かっている直しの候補】の3として扱う。
    *   経緯の記述は、資料の記載基準に反するので、今の値と合っていても『開発資料との相違』に挙げる。今の動きを述べる文（「位置は 0 のまま」など）は経緯に当たらない。
    *   『開発資料との相違』に挙げたものを、「推測・所見」に重ねて書かない。

### すでに分かっている直しの候補（REQ の全文の写し）
前のサブフェイズの RES の5章と設計側の確認で、すでに挙がっている候補。固定タスク（タスク35「直しの一覧」）に、今も当てはまるかを確かめたうえで含める（当てはまらなくなっていれば、その旨を書く）。各候補を確かめるタスクを括弧に示す。
1.  ソースのコメントに足りない事実：`A3-3150`（`js/io/SpriteSerializer.js` `computeShapesBounds`）・`12-586`（図形クラスの `isFillable`）・`59-012`（`js/core/GroupCollapseRules.js` `restoreCollapsed`）・`A2-1027`（範囲選択は変えられる図形だけを対象にする。`js/core/InputTracker.js`）・`A3-4700`（行のドラッグ中の `Space` はカーソルの形だけが変わる。`js/core/InputTracker.js` のキー・カーソル）。（`A3-3150`・`12-586`・`59-012` はタスク4、`A2-1027` はタスク27、`A3-4700` はタスク26 の番号の一覧に入っている。番号の判定として確かめる）
2.  資料の3章は「複数のファイルに書き足す手順は、その種類の一覧・表を持つファイルの先頭のコメントにある」として `js/core/ShapeFactory.js` だけを挙げるが、版を足す手順（`js/io/DocumentSerializer.js` `MIGRATIONS` の JSDoc）・描画要素の `kind` を足す手順（`js/io/SpriteSerializer.js` の対応表の JSDoc）・オプションバーのまとまりを足す手順（`index.html` のコメント）は、先頭ではなく JSDoc・HTML のコメントにある。ほかにも同じ形の手順が無いかを確かめ、3章の書き方を直す案と、コメントの位置を合わせる案のどちらが少ない変更で済むかを添える。（タスク30）
3.  資料の1章の構成図に `index.html`・`sprite-check.html`・`js/main.js` が無い。（タスク30）
4.  `test/shapes/PathSegmentKindRules.test.js` の先頭に責務の記述が無い。ほかのテストのファイル・ソースのファイルにも、先頭3行に責務の記述が無いものが無いかを確かめる。（タスク33）
5.  資料の3章の「無い機能・やらないこと」の `A1-822` の項目に、`js/palette/OptionBarStyleGroup.js` のクラスの JSDoc（「選択中：n個」の表示が無い）と重なる語が残る。3章の一覧の各項目について、ソースのコメントに同じ事実があるもの（資料に残すとソースと重なるもの）が無いかを確かめる。（タスク30。`A1-822` の番号の判定はタスク5）
6.  コメントに残る前の形との比較の言い方：`test/edit/CanvasFileOperations.items.test.js:55`・`test/edit/CanvasFileOperations.test.js:319`・`test/io/FileContentReader.elements.test.js:3`・`:64`・`test/io/FileContentReader.test.js:73`・`test/io/SpriteSerializer.items.test.js:28`（「今までのJS」）・`:93`（「本作業の前の値」）、`js/palette/ItemListPanel.js` のコンストラクタの `mousedown` の `//`（「今のキャンバスと同じ」）。コメントと処理がずれている `@returns`：`test/check/SpriteCheckInspector.test.js` の `makeSpriteDataWithSource`。行番号は作業時の `HEAD` で引き直す。（`test/` の分はタスク33、`js/palette/ItemListPanel.js` の分はタスク32）

### 参照する責務
*   **`PROJECT_ARCHITECTURE.md` の冒頭の「記載基準」（抜粋。原文のまま）**：
    *   本資料は、ソースを読み始めるための入口の地図である。どのファイルが何を担うか・関数の中身・ファイルをまたぐ決まり・複数のファイルに書き足す手順は、ソースに書いてあり、ソースを直接読む。
    *   第一の目的はハルシネーションの防止、第二がコンテキストの削減。第二のために第一を犠牲にしない。
    *   書くのは次の3つだけ：層の地図（フォルダごとの責務と、import・呼び出ししてよい向き）、責務の持ち主（どのファイルにも書けてしまいそうで、1か所に置かないと壊れる概念と、その持ち主のファイル）、ソースの引き方（ソースのどこに何が書いてあるかの約束と、ソースに置き場のないプロジェクト全体の約束）。大きさは文字数で縛らず、中身で判断する。
    *   ソースに書くもの（本資料には書かない）：ファイルの責務（各ファイルの先頭の責務定義）、関数・型の中身と使い方（JSDoc）、「ここだけで求める」「ほかで数え直さない」「この順に呼ぶ」のようなファイルをまたぐ決まりの中身と理由（その決まりを守る側の関数・型のJSDoc）、複数のファイルに書き足す手順（その種類の一覧・表を持つファイルの先頭のコメント）。
    *   経緯は書かない：どのPhaseで足した・変えたか、まだ変えていないこと、旧称、予定（〜で作る・〜で直す）、DIR・REQ・RES への参照は書かない。今の形だけを書く。いつ・なぜ変えたかは DIR・REQ・RES と git の履歴で辿れる。
    *   重複させない：同じ事実は1か所にだけ書き、ほかからは参照する。ソースに書いてあることは、本資料に書かない。
    *   誤った記述は、長さに関係なく直すか消す。
    *   書き足す・書き換える行は、この基準で書く。
*   **1〜3章が何を書く章か（抜粋）**：
    *   1章「層の地図」：フォルダの構成図（各フォルダの責務の注記）と、import・呼び出ししてよい向きの箇条書き。ファイル単位の責務は各ファイルの先頭の責務定義を正とし、1章には書かない。
    *   2章「責務の持ち主」：どのファイルにも書けてしまいそうで、かつ1か所に置かないと壊れる概念だけを、1行ずつ「概念 → 持ち主のファイル・関数」の形で挙げる。置き場が1つしか考えられないものは挙げない。理由と細かい決まりは、持ち主のファイルの先頭とJSDocに書く。
    *   3章「ソースの引き方」：ファイルの一覧と責務の引き方、細則の置き場、複数のファイルに書き足す手順の置き場、自動テスト（実行・命名・書き方・`globalThis`・偽物の依存・テストのためにソースを変えない・テストを置かないもの・やらないこと）、アイコンの絵、エンジンとの約束、用語の使い分け、ソースの外の資料、無い機能・やらないこと。
*   **ルール（`PROJECT_CONSTITUTION.md` 3章の関係する項）**：すべての `.js` の最先頭行に単一の責務を JSDoc で3行以内に書く。ファイルをまたぐ決まりは守る側の関数・型の JSDoc に、複数のファイルに書き足す手順はその種類の一覧・表を持つファイルの先頭のコメントに書き、開発資料には書かない。
*   **各タスクが読んでよいもの**：
    *   自分のタスクの番号の一覧のファイル（`./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task<n>_ids.md`）。
    *   行き先の表（`./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table/` の108ファイル）の該当行。
    *   5つの RES（上の略号 `02a`〜`03`）の4章・5章の該当番号の記録。
    *   行き先のファイル（とその周りのソースのコメント）。要件1・2のタスクは、自分の番号の記録の書いた先のファイルを読み、無いときは【探し方】の範囲だけを探す。
    *   元の資料の原文：表の「場所」の行を確かめるときだけ、`git show 41151d2:PROJECT_ARCHITECTURE.md`・`git show 41151d2:_doc/arch/<ファイル名>` で読んでよい（`_doc/arch/` は今は消えている）。
    *   要件3（タスク30）で資料が述べるフォルダの中身を確かめるときに限り、`asset/` のファイルの一覧を見てよい（中身は読まない）。
    *   `_doc/` の他のファイル・他の DIR・REQ・RES・`.claude/`・`README.md` は読まない。

## 3. タスクリスト

### 番号の一覧の作り方と、番号の数の確かめ（計画立案で実施済み。計画監査の指摘で式・補足の記録を直して作り直した）
*   **作ったもの**：`./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task1_ids.md`〜`task29_ids.md`（29ファイル。要件1・2のタスク1〜29に1つずつ）。各ファイルは、冒頭に列の説明・RES略号・番号の数、続いて1番号1行の表（`| 番号 | 要件 | 表の行き先 | 表の要旨 | 相手 | 記録の書いた先 | 書いた先のファイル | 相違 | ほかの場所 |`）、相違の印の行があるときは末尾に5つの RES の5章からの抜き出し、を持つ。
    *   「相手」の列：要件2は相手の番号・相手の表の行き先・相手の要旨。要件1は空。
    *   「記録の書いた先」の列：要件1はその番号の、要件2は相手の番号の、5つの RES のすべての記録を `RES略号 タスク L行 → 書いた先` の形で ` ／ ` で区切って並べた（`L行` は各 RES の行番号）。番号が行頭に来ない記録・補足の記録（下の「記録」の項）は、書いた先の代わりに `（補足）` とその行の全文を置いた。
    *   「書いた先のファイル」の列：タスク分けに使った、最初の記録の書いた先（資料は `PROJECT_ARCHITECTURE.md#章`）。照合では、この列だけでなく「記録の書いた先」の列のすべての書いた先（`（補足）` の記録を含む）を見る。
*   **照合の対象の決め方と数**（スクリプトの出力）：
    *   表の全行 10,759 行（番号の重複なし）。行き先の内訳：`消す:ソース` 6,203・`消す:経緯` 3,042・`移す:JSDoc` 783・`保留` 168・`移す:先頭` 165・`消す:重なる` 147・`残す:1章` 114・`残す:2章` 62・`残す:3章` 61・`残す:冒頭` 14。
    *   記録：5つの RES の4章から、1,341 個の番号・1,395 件の記録を引いた（`` `番号` → `` の形の記録 1,366 件と、番号が行頭に来ない記録・補足の記録 29 件。すべて表にある番号）。式は、`02c` の ``` `` `番号` → … `` ``` の二重の逆引用符の形と、`02d` タスク8 L573 の `` (2) `A3-6082` → … `` のような行頭の `(n) ` を許す形にした。
    *   番号が行頭に来ない記録・補足の記録は式で拾えないので、目で拾ってスクリプトの `SUPPL` に行と番号を書いた。拾い方：5つの RES の4章で、逆引用符で囲んだ番号を含み、上の式に当たらない行をすべて出した（23行。うち1行は `(n) ` の形の L573 で、式を直して拾えた）。残る22行のうち、番号の中身を書いた・足した・追記した旨を述べる14行（`02a` L965・L992・L993・L1019・L1039、`02b` L466、`02c` L285・L289・L318・L342・L364・L446、`02d` L560・L574）を記録とした。照合のスクリプトの説明・確かめただけ・扱わない旨の行（`02b` L559・L600・L602、`02c` L259・L311・L465、`02d` L611・L612、`02c` L285 の `A3-579`）は記録としない。例：`02d` L560「タスク1の `A1-043`（後半）・`01-168` … → `CanvasPalette` 先頭の…に書いた」は `A1-043`・`01-168` の、`02d` L574「（タスク1の欄の `01-184` の記録の補足）`A3-6082` と同じ事実で、`A3-6082` に書いた（`js/palette/ToolPalette.js` `ToolPalette`）」は `01-184` の記録とした。
    *   補足の記録の行の中のファイル名は、確かめた場所のこともある（`02d` L560 の `index.html` など）ので、補足の記録の書いた先のファイルは式で取らず、行が述べる書いた先を `SUPPL` に書いた（行が番号ごとの書いた先を述べないもの（`02a` L965 の `A1-1063` など・`02c` L285 の `14-1052`・L289 の `A3-588`・L364 の `A3-1596`）は None とし、タスク分けに使わない）。
    *   照合の対象の 1,395 個はすべて記録がある（要件2は相手の記録。出力：`記録の無い対象 []`）。
    *   `保留` の168行：記録のある142行（修正前の141行と、式を直して拾えた `A3-6082`）のうち、理由が「分冊への案内」（84）・「見出し・導入句・節への参照」（14）・「正本の所在・資料についての注記」（7）の「書かなかった」105行を、REQ の「分冊への案内・見出し・節への参照などの資料の構成の行」として照合の対象から外した。REQ で消すと決めた14行（`01-092`・`01-094`・`01-607`・`A3-3545`・`A3-3547`・`A3-3590`・`A3-3613`・`A3-3614`・`A3-3689`・`A3-3690`・`A3-3602`・`14-729`・`14-751`・`A3-5045`）も外した。重なる相手を決めた13行（`12-059`・`12-210`・`12-251`・`12-282`・`12-307`・`12-502`・`12-553`・`A3-3516`・`A3-3564` → `12-008`、`A2-557` → `A2-555`、`A1-1257` → `A2-079`、`A1-950` → `A3-6085`、`A1-958` → `A3-6153`）は要件2とした（`A2-557` は自分の「書かなかった」の記録もあるが、REQ のとおり要件2で照合する）。残りの36行（すべて記録がある）を要件1とした。`A3-6082` の記録は `02d` タスク8 L573（`` (2) `A3-6082` → `js/palette/ToolPalette.js` `ToolPalette` ``）にあり、通常の要件1として照合する（`記録なし` の番号は無い）。
    *   **照合の対象：1,395 個**＝要件1 1,235（`移す` 948・`残す` 251・`保留` 36）＋要件2 160（`消す:重なる` 147・`保留` 13）。
*   **タスク分け**：最初の記録の書いた先のファイルで分けた。最初の記録は、5つの RES の順（`02a`→`02b`→`02c`→`02d`→`03`）・行の順で、書いた記録（「書かなかった」でないもの。補足の記録は `SUPPL` に書いた先のファイルがあるもの）を優先し、書いた記録が無ければ「書かなかった」の理由に挙がったファイル → 表の「移し先・相手」のファイル（`残す` の行は表の章）→ 同じ RES のタスクの多くの記録の書いた先、の順に取った（「…が担う。5章へ」と後のサブフェイズへ回した行が、回した先のファイルのタスクに入るようにするため）。`消す:重なる` は相手の行の書いた先で分けた。`PROJECT_ARCHITECTURE.md` に書いた番号は、`03` のタスク（＝資料の節）の区切りで6つに分けた。
*   **番号の数の確かめ**：直したスクリプトで29ファイルを作り直し、読み直して、照合の対象の 1,395 個がどれか1つの一覧に1回だけ出ていることを確かめた。出力：`記録 番号 1341 記録 1395 （うち補足 29 ） 表に無い番号 [] 記録の無い対象 []`・`対象 1395 一覧に出た番号 1395 重複 [] 漏れ [] 対象外の混入 []`・`要件別 Counter({'要件1': 1235, '要件2': 160})`。表の列の数（9列）も全1,395行で崩れていないことを確かめた（`\|` を含む行は2行）。
*   **作り直しで変わった数**（修正前の一覧との比較）：対象の総数（1,395）と要件1・2の内訳（1,235・160）は変わらない。要件1のうち `記録なし` は1（`A3-6082`）→ 0。記録は、修正前のスクリプトの出力 1,340 個・1,365 件（修正前の本章の「1,206 個・1,222 件」はスクリプトの出力と合わない誤りだった）→ 1,341 個・1,395 件。タスクが変わった番号は2つ：`A3-6082`（タスク13 → タスク22。記録の書いた先 `js/palette/ToolPalette.js`）、`A1-843`（タスク12 → タスク9。`02a` L993 の補足の記録「`A1-843` の…を `InputTracker` `#resolveDrawnLineEnd` に追記」が、`js/core/PressActionRules.js` を先に挙げる L1005 の記録より前にあるため。L1005 も「実際に書いた先：`js/core/InputTracker.js` `#resolveDrawnLineEnd`」と書く）。「記録の書いた先」の列が変わった行は30行（`A3-6082`、補足の記録のある28個（`01-168`・`01-184`・`A1-043` など）、相手 `A3-588` の補足の記録を引く要件2の `A3-656`）で、上の2つのほかにタスクが変わった番号は無い。
*   **タスクごとの番号の数**：1:72・2:86・3:56・4:56・5:50・6:56・7:66・8:27・9:62・10:52・11:47・12:69・13:60・14:54・15:18・16:49・17:53・18:29・19:61・20:32・21:47・22:38・23:31・24:56・25:34・26:56・27:24・28:42・29:12（計 1,395。修正前から変わったのは 9:61→62・12:70→69・13:61→60・22:37→38）。各タスクの開くファイルの大きさの合計（`wc -c`）は、各タスクの対象ファイルに添えた。50KB を超えるタスクがあるが、照合で開くのは番号の書いた先の関数・型のコメントの周りだけで、ファイルを読み通す必要はない（共通の手順の2のとおり、`grep -n` で行番号の当たりを付けてから開く。大きいファイルの `js/core/InputTracker.js`・`js/core/VectorModel.js`・`js/main.js` は単独のタスクにした）。
*   **スクリプト**（リポジトリのルートで `python gen.py` として実行した。本スクリプトはリポジトリに置いていない）：

```python
# Phase 14-04 タスクごとの番号の一覧を作る（リポジトリのルートで python gen.py を実行）
import re, glob, os, collections
OUT = '_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check'
TD = '_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table'
RESS = [('02a', '_log/res/261201_2107_RES_Phase14-02a_Core_Comments.md'),
        ('02b', '_log/res/261201_2254_RES_Phase14-02b_Shapes_IO_Comments.md'),
        ('02c', '_log/res/261202_1013_RES_Phase14-02c_Edit_Comments.md'),
        ('02d', '_log/res/261202_1327_RES_Phase14-02d_UI_Test_Comments.md'),
        ('03', '_log/res/261202_1727_RES_Phase14-03_Doc_Rewrite.md')]
IDRE = r'[0-9A][0-9]-\d{3,4}'
R1 = {'移す:先頭', '移す:JSDoc', '残す:冒頭', '残す:1章', '残す:2章', '残す:3章'}
STRUCT = ('分冊への案内', '見出し・導入句・節への参照', '正本の所在・資料についての注記')
# 保留のうち、REQ【照合の材料】で重なる相手を決めた行（要件2）と、消すと決めた行（照合しない）
HOLD_OVERLAP = dict(**{k: '12-008' for k in ['12-059', '12-210', '12-251', '12-282', '12-307', '12-502',
                    '12-553', 'A3-3516', 'A3-3564']}, **{'A2-557': 'A2-555', 'A1-1257': 'A2-079',
                    'A1-950': 'A3-6085', 'A1-958': 'A3-6153'})
HOLD_DELETE = {'01-092', '01-094', '01-607', 'A3-3545', 'A3-3547', 'A3-3590', 'A3-3613', 'A3-3614',
               'A3-3689', 'A3-3690', 'A3-3602', '14-729', '14-751', 'A3-5045'}
# 番号が行頭に来ない記録・補足の記録（`番号` → の形でない行。目で拾った）。(RES略号, 行): {番号: その行が述べる書いた先のファイル}
# 行の中のファイル名は確かめた場所のこともあるので、書いた先は式で取らず、ここに書く（行が番号ごとの書いた先を述べないときは None。タスク分けに使わない）
C, E = 'js/core/', 'js/edit/'
SUPPL = {('02a', 965): {'A1-1063': None, 'A1-1065': None, '71-020': None, '73-010': None, '74-013': None,
                        'A1-1067': C + 'MenuItemRules.js'},
         ('02a', 992): {'34-049': C + 'PressActionRules.js', '34-051': C + 'PressActionRules.js',
                        '35-044': C + 'CursorShapeRules.js'},
         ('02a', 993): {'35-044': C + 'CursorShapeRules.js', 'A1-843': C + 'InputTracker.js'},
         ('02a', 1019): {'66-008': C + 'VertexEditRules.js', '66-011': C + 'VertexEditRules.js'},
         ('02a', 1039): {'38-015': C + 'VertexHandleRules.js', 'A1-938': C + 'VertexEditRules.js'},
         ('02b', 466): {k: 'js/shapes/PathJoinRules.js' for k in ['12-111', '12-127', '12-130']},
         ('02c', 285): {'14-1014': E + 'ClipboardController.js', '14-1052': None},
         ('02c', 289): {'A3-588': None}, ('02c', 318): {'14-768': E + 'StylePanelRules.js'},
         ('02c', 342): {'A3-1629': E + 'ShapeStyleEditor.js'},
         ('02c', 364): {'A3-1596': None, 'A3-534': E + 'EndpointSnapper.js'},
         ('02c', 446): {'A1-920': E + 'ItemRenameEditor.js'},
         ('02d', 560): {'A1-043': 'js/palette/CanvasPalette.js', '01-168': 'js/palette/CanvasPalette.js'},
         ('02d', 574): {'01-184': 'js/palette/ToolPalette.js'}}
FILERE = re.compile(r'`((?:js|test)/[^`\s:]+?\.js|index\.html|sprite-check\.html)')
CHRE = re.compile(r'^(冒頭|1章|2章|3章)')

def load_table():
    rows = collections.OrderedDict()
    for f in sorted(glob.glob(TD + '/*.md')):
        for ln in open(f, encoding='utf-8'):
            if not ln.startswith('| '):
                continue
            c = [x.strip() for x in ln.rstrip('\n').replace(r'\|', '¦').strip().strip('|').split('|')]
            if re.fullmatch(IDRE, c[0]):
                assert len(c) == 7 and c[0] not in rows, c[0]
                rows[c[0]] = dict(id=c[0], place=c[1], summary=c[2], dest=c[3], to=c[4], other=c[5], diff=c[6])
    return rows

def load_records():
    recs, ch5 = collections.defaultdict(list), collections.defaultdict(list)
    for ab, path in RESS:
        sec, task = None, None
        for n, ln in enumerate(open(path, encoding='utf-8').read().split('\n'), 1):
            if ln.startswith('## '):
                sec = ln[3:5]
                continue
            if sec == '5.':
                for i in set(re.findall('`(' + IDRE + ')`', ln)):
                    ch5[i].append(f'{ab}:{n}: {ln.strip()}')
            if sec != '4.':
                continue
            m = re.match(r'### (タスク\d+)', ln)
            if m:
                task = m.group(1)
                continue
            if (ab, n) in SUPPL:
                for i, f in SUPPL[(ab, n)].items():
                    assert '`' + i + '`' in ln, (ab, n, i)
                    recs[i].append(dict(ab=ab, task=task, line=n, sup=True, file=f,
                                        dest='（補足）' + re.sub(r'^\s*\*\s+', '', ln).strip()))
                continue
            m = re.match(r'^\s*\*\s+(?:\(\d+\)\s*)?(?:``\s*)?((?:`' + IDRE + r'`[・、, ]*)+)\s*→\s*(.*?)(?:\s*``)?\s*$', ln)
            if m:
                for i in re.findall(IDRE, m.group(1)):
                    recs[i].append(dict(ab=ab, task=task, line=n, sup=False, dest=m.group(2).strip()))
    return recs, ch5

def rec_file(x):
    return x['file'] if x['sup'] else file_of(x['dest'])

def file_of(dest):
    m = CHRE.match(dest)
    if m:
        return 'PROJECT_ARCHITECTURE.md#' + m.group(1)
    m = FILERE.search(dest)
    return m.group(1) if m else None

def primary(src, rows, recs, tm):
    """最初の記録の書いた先（書いた記録を優先。無ければ書かなかった理由の中のファイル→表の移し先→同じRESタスクの多数）"""
    rs = recs.get(src, [])
    for x in [x for x in rs if not x['dest'].startswith('書かなかった')] + rs:
        f = rec_file(x)
        if f:
            return f, x
    r = rows[src]
    if r['dest'].startswith('残す:'):
        return 'PROJECT_ARCHITECTURE.md#' + r['dest'][3:], (rs[0] if rs else None)
    m = FILERE.search(r['to'])
    if m:
        return m.group(1), (rs[0] if rs else None)
    return (tm.get((rs[0]['ab'], rs[0]['task'])), rs[0]) if rs else (None, None)

def build():
    rows = load_table()
    recs, ch5 = load_records()
    tmc = collections.defaultdict(collections.Counter)
    for v in recs.values():
        for x in v:
            if rec_file(x):
                tmc[(x['ab'], x['task'])][rec_file(x)] += 1
    tm = {k: c.most_common(1)[0][0] for k, c in tmc.items()}
    T = collections.OrderedDict()
    for k, r in rows.items():
        d = r['dest']
        if d in R1:
            T[k] = dict(req='要件1', partner=None)
        elif d == '消す:重なる':
            T[k] = dict(req='要件2', partner=re.findall(IDRE, r['to'])[0])
        elif d == '保留' and k in HOLD_OVERLAP:
            T[k] = dict(req='要件2', partner=HOLD_OVERLAP[k])
        elif d == '保留' and k not in HOLD_DELETE:
            assert k in recs, k
            d0 = [x for x in recs[k] if not x['sup']][0]['dest']
            if not (d0.startswith('書かなかった') and any(s in d0 for s in STRUCT)):
                T[k] = dict(req='要件1', partner=None)
    for k, t in T.items():
        t['file'], t['rec'] = primary(t['partner'] or k, rows, recs, tm)
        assert t['file'], k
    return rows, recs, ch5, T

CORE = 'js/core/'
GROUPS = [  # (タスク番号, 名前, 書いた先のファイルの一覧（資料は「章#RES03のタスク」）)
 (1, '資料 冒頭と1章（構成図）', ['冒頭#*', '1章#タスク2', '1章#タスク3']),
 (2, '資料 1章（フォルダの方針・import の向き）', ['1章#タスク4', '1章#タスク5', '1章#タスク6']),
 (3, '資料 2章（導入と本体の1章・2章にあった概念）', ['2章#タスク7']),
 (4, '資料 2章（本体の3章・分冊にあった概念）', ['2章#タスク8', '2章#タスク9']),
 (5, '資料 3章（引き方・細則・書き足す手順・アイコン・エンジン・用語・無い機能）', ['3章#タスク10', '3章#タスク12', '3章#タスク13']),
 (6, '資料 3章（自動テスト）', ['3章#タスク11']),
 (7, 'core A〜G（AltKeyGuard〜GridSpacingRules）', [CORE + x + '.js' for x in 'AltKeyGuard CanvasCursorTracker CanvasManager CompoundPathRenderer CompoundPathRules CursorShapeRules DisplayState DragTracker FocusKeyYieldRules GridSpacingRules'.split()]),
 (8, 'core Group〜InputModes', [CORE + x + '.js' for x in 'GroupCollapseRules GroupSelectionRules GroupTreeRules HistoryManager InputModes'.split()]),
 (9, 'core InputTracker', [CORE + 'InputTracker.js']),
 (10, 'core InsertTarget〜ItemTree', [CORE + x + '.js' for x in 'InsertTargetRules ItemAttributeRules ItemListRules ItemPlaceRules ItemRowRules ItemStateRules ItemTreeRules'.split()]),
 (11, 'core KeyboardShortcuts〜PointHitRules', [CORE + x + '.js' for x in 'KeyboardShortcuts ListDragRules ListSelectionRules MenuBarRules MenuItemRules MoveDirectionRules NudgeTargetRules PointHitRules'.split()]),
 (12, 'core PressActionRules〜SoloVisibilityRules', [CORE + x + '.js' for x in 'PressActionRules ReferencePointRules RemovalRules RotationRules RulerRenderer ScaleHandleRules SelectionRules ShapeFactory SidePanelLayoutRules SoloVisibilityRules'.split()]),
 (13, 'core SpriteFitRules〜WindowManager（VectorModel を除く）', [CORE + x + '.js' for x in 'SpriteFitRules StatusReadoutRules ThumbnailRenderer ThumbnailRules ToolRules TransformInputSettings UnitSnapRules UnitSnapSettings VertexDragRules VertexEditRules VertexHandleRules VertexTargetRules ViewFitRules WindowManager'.split()]),
 (14, 'core VectorModel', [CORE + 'VectorModel.js']),
 (15, 'edit CanvasFileOperations・CanvasLibrary', ['js/edit/CanvasFileOperations.js', 'js/edit/CanvasLibrary.js']),
 (16, 'edit ClipboardController〜NudgeEditor', ['js/edit/' + x + '.js' for x in 'ClipboardController CompoundPathEditor EndpointSnapper GroupEditor ItemRenameEditor ItemStateEditor NudgeEditor'.split()]),
 (17, 'edit PathCornerEditor〜ShapeOrderRules', ['js/edit/' + x + '.js' for x in 'PathCornerEditor PathJoiner PathSplitEditor PathVertexEditor PositionInputEditor PositionInputRules ShapeAlignEditor ShapeAlignRules ShapeExtentReader ShapeInserter ShapeOrderEditor ShapeOrderRules'.split()]),
 (18, 'edit ShapeStyleEditor〜TransformInputRules', ['js/edit/' + x + '.js' for x in 'ShapeStyleEditor SnapshotAdapter StyleEyedropper StylePanelRules TransformInputEditor TransformInputRules'.split()]),
 (19, 'io CanvasStorage〜DrawElementReader', ['js/io/' + x + '.js' for x in 'CanvasStorage CodeExporter DocumentFileIO DocumentSerializer DrawElementReader'.split()]),
 (20, 'io FileContentReader・SpriteSerializer', ['js/io/FileContentReader.js', 'js/io/SpriteSerializer.js']),
 (21, 'palette CanvasPalette〜OptionBarAlignGroup', ['js/palette/' + x + '.js' for x in 'CanvasPalette DevPanel ItemListPanel MenuBar OptionBarAlignGroup'.split()]),
 (22, 'palette OptionBarCornerGroup〜ViewToggleGroup', ['js/palette/' + x + '.js' for x in 'OptionBarCornerGroup OptionBarPositionGroup OptionBarSizeGroup OptionBarSplitGroup OptionBarStyleGroup OptionBarTransformGroup SidePanelColumn ToolPalette UnitSnapGroup ViewToggleGroup'.split()]),
 (23, 'shapes Curve〜PathCornerRules', ['js/shapes/' + x + '.js' for x in 'Curve Ellipse EndpointSnapRules Line Path PathCornerRules'.split()]),
 (24, 'shapes PathJoinRules〜PathSplitRules', ['js/shapes/' + x + '.js' for x in 'PathJoinRules PathSegmentKindRules PathSplitRules'.split()]),
 (25, 'shapes PathVertexRules〜VertexSnapRules', ['js/shapes/' + x + '.js' for x in 'PathVertexRules Rect ShapeDataValidation ShapeGeometry VertexSnapRules'.split()]),
 (26, 'wiring', ['js/wiring/' + x + '.js' for x in 'DisplayWiring ItemListRowDrag ItemListWiring MenuBarWiring SidePanelWiring ToolIconWiring'.split()]),
 (27, 'main.js', ['js/main.js']),
 (28, 'index.html・sprite-check.html・check', ['index.html', 'sprite-check.html', 'js/check/SpriteCheckPage.js']),
 (29, 'test', ['test/*']),
]

def group_key(t, rows, recs):
    f = t['file']
    if f.startswith('PROJECT_ARCHITECTURE.md#'):
        ch = f.split('#')[1]
        if ch == '冒頭':
            return '冒頭#*'
        src = t['partner'] or t['id']
        r4 = [x for x in recs.get(src, []) if x['ab'] == '03']
        return ch + '#' + r4[0]['task']
    return 'test/*' if f.startswith('test/') else f

def esc(s):
    return s.replace('¦', '|').replace('|', r'\|')

def main():
    rows, recs, ch5, T = build()
    where = {}
    for n, _, keys in GROUPS:
        for key in keys:
            where[key] = n
    per = collections.defaultdict(list)
    for k, t in T.items():
        t['id'] = k
        per[where[group_key(t, rows, recs)]].append(k)
    os.makedirs(OUT, exist_ok=True)
    for n, name, _ in GROUPS:
        ids = sorted(per[n], key=lambda k: (T[k]['file'], (T[k]['rec'] or {}).get('line', 0), k))
        o = [f'# タスク{n} の番号の一覧：{name}', '',
             '* 列：番号／要件／表の行き先／表の要旨／相手（要件2：番号・相手の行き先・相手の要旨）／記録の書いた先（要件2は相手の記録。`RES略号 タスク L行 → 書いた先` をすべて。` ／ ` で区切る。番号が行頭に来ない記録・補足の記録は、書いた先の代わりに `（補足）` とその行の全文）／書いた先のファイル（タスク分けに使った、最初の記録の書いた先）／相違の印／表のほかの場所',
             '* RES略号：' + '・'.join(f'`{a}`＝`./{p}`' for a, p in RESS),
             f'* 番号の数：{len(ids)}', '',
             '| 番号 | 要件 | 表の行き先 | 表の要旨 | 相手 | 記録の書いた先 | 書いた先のファイル | 相違 | ほかの場所 |',
             '| ---- | ---- | ---------- | -------- | ---- | -------------- | ------------------ | ---- | ---------- |']
        for k in ids:
            t, r = T[k], rows[k]
            p = t['partner']
            pc = f"`{p}`（{rows[p]['dest']}）{rows[p]['summary']}" if p else ''
            rs = recs.get(p if t['req'] == '要件2' else k, [])
            rc = ' ／ '.join(f"{x['ab']} {x['task']} L{x['line']} → {x['dest']}" for x in rs) or '記録なし'
            o.append('| ' + ' | '.join(esc(c) for c in [f'`{k}`', t['req'], r['dest'], r['summary'], pc, rc,
                                                      t['file'], r['diff'], r['other']]) + ' |')
        dd = [k for k in ids if rows[k]['diff']]
        if dd:
            o += ['', '## 相違の印の行の、5つの RES の5章の記載（機械的に抜き出したもの。無ければ実コードと直接照らす）']
            for k in dd:
                o.append(f'* `{k}`：' + (' ／ '.join(ch5.get(k, [])) or '5章に記載なし'))
        open(f'{OUT}/task{n}_ids.md', 'w', encoding='utf-8', newline='\n').write('\n'.join(o) + '\n')
    # 番号の数の確かめ：生成した一覧を読み直し、対象の全番号が1回だけ出ているか
    seen = collections.Counter()
    for f in glob.glob(OUT + '/task*_ids.md'):
        for ln in open(f, encoding='utf-8'):
            m = re.match(r'\| `(' + IDRE + r')` \|', ln)
            if m:
                seen[m.group(1)] += 1
    nrec = sum(len(v) for v in recs.values())
    nsup = sum(1 for v in recs.values() for x in v if x['sup'])
    print('記録 番号', len(recs), '記録', nrec, '（うち補足', nsup, '）', '表に無い番号', [k for k in recs if k not in rows],
          '記録の無い対象', [k for k in T if not recs.get(T[k]['partner'] or k)])
    print('対象', len(T), '一覧に出た番号', len(seen), '重複', [k for k, v in seen.items() if v > 1],
          '漏れ', [k for k in T if k not in seen], '対象外の混入', [k for k in seen if k not in T])
    print('要件別', collections.Counter(t['req'] for t in T.values()))
    print('表の行き先別', collections.Counter(rows[k]['dest'] for k in T))
    print('タスク別', {n: len(per[n]) for n, _, _ in GROUPS})

if __name__ == '__main__':
    main()
```

### 要件1・2のタスク（タスク1〜29）の共通の手順
各タスクは他のタスクの結果を読まずに実行できる（タスク1〜33は互いに独立で、並列に実行してよい）。
1.  自分の番号の一覧（`task<n>_ids.md`）を読む。**一覧のすべての番号を判定する（飛ばさない）**。
2.  要件1の行：「記録の書いた先」の列の書いた先（2つ以上あればすべて。`（補足）` の記録が述べる書いた先も含む）を、**ファイルを実際に開いて**確かめ、表の要旨の事実が書かれているかを【判定の基準】で判定する（記録を読んだだけで `OK` にしない）。記録が「書かなかった（理由：…）」・「N章に挙げない（…）」のときは、理由に挙げた場所を開いて理由が成り立つかを判定する。`記録なし` の行（計画立案の時点では無い）は【探し方】で探す。ファイルを開くときは、50KB を超えるファイルを頭から読み通さず、書いた先の関数・型・クラスの名前を `grep -n` で引いて行番号の当たりを付け、その周りのコメントだけを開く。
3.  要件2の行：「相手」の列の番号の、「記録の書いた先」の列（相手の記録）の書いた先を開き、**消した行の要旨**の事実が書かれているかを判定する。消した行のほうが詳しく、その部分が無ければ `不足`。
4.  `相違` の印の行：一覧の末尾の5章の抜き出し（無ければ実コード）と照らし、実コードの事実が書かれていれば `OK`。
5.  書いた先に無いときは【探し方】の順に `grep` する。1つの言い方だけで検索せず、要旨の語句と言い換えの式を使い、使った式と件数を『調査内容』に残す。
6.  判定は、4章の当該タスクの欄の『事実』の下に、**番号ごとに1行**で `` * `番号` → 判定（見つけた場所：ファイル・関数、または資料の章。`不足`・`欠落`・`経緯`・`相違` は何が足りない・どこが違うかも） `` の形で書く。判定の語は【判定の基準】の8つ（`記録なし` は `記録なし・<判定>` の形）のどれかを、矢印の直後に書く（タスク34のスクリプトがこの形で読む）。`ファイル:行` を書くときは、書く前に今のファイルで行番号を開いて確かめる。
7.  実コードから読み取れる事実のみを根拠にする。推測を含める場合はどこまでが事実でどこからが推測かを明示して『推測・所見』に書く。
8.  資料（`PROJECT_ARCHITECTURE.md`）の記述と実コードの食い違いと、判定が `相違` の行は、本RESの5章（『開発資料との相違』）にも書く（作業は中断しない）。5章の形：`**（対象）**： （資料・コメントの記述） → （実コードの実態）`。先頭に `（タスクn）` を付ける。
9.  タスクの欄の最後に、判定ごとの件数（`OK`・`OK（場所違い）`・`OK（書かない理由が成り立つ）`・`不足`・`欠落`・`経緯`・`相違`・`記録なし・…`）と合計（一覧の番号の数と一致すること）を書く。
10. ファイル（ソース・資料・番号の一覧）は変更しない。終えたら3章の当該タスクのチェックボックスを `[x]` にする。

* [x] タスク1: 要件1・2 照合（資料 冒頭と1章の構成図）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task1_ids.md` :（番号の一覧。72個：要件1 63・要件2 9）
    * `./PROJECT_ARCHITECTURE.md` :（監査。開くファイルの大きさ（`wc -c`）：19,297 バイト。冒頭 13・1章 59。`03` のタスク1〜3で書いた冒頭・1章の導入・構成図）
  * **調査内容**:
    * 共通の手順に従い、一覧の72個をすべて判定する。
    * `保留` から決めた `12-003`・`12-008`（要件1）と、`12-008` と重なる `12-059`・`12-210`・`12-251`・`12-282`・`12-307`・`12-502`・`12-553`・`A3-3516`・`A3-3564`（要件2。消した行の要旨＝各ファイルの種類が、構成図の `shapes/` の行の種類分けで足りるか）を含む。
    * 構成図の行の事実が実コード（フォルダ・ファイルの在りか）と食い違うと気づいたときは `相違` とし5章に書く（網羅的な照合は要件3のタスク30が行う）。

* [x] タスク2: 要件1・2 照合（資料 1章のフォルダの方針・import の向き）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task2_ids.md` :（番号の一覧。86個：要件1 63・要件2 23）
    * `./PROJECT_ARCHITECTURE.md` :（監査。開くファイルの大きさ（`wc -c`）：19,297 バイト。1章 86。`03` のタスク4〜6で書いた構成図の注記・import の向きの箇条書き）
  * **調査内容**:
    * 共通の手順に従い、一覧の86個をすべて判定する。
    * `A1-1240` は表で `相違` の印の行（5章に記載なし。import の向き・型参照を実コード（`git grep` で `import`・`import(` を引く）と直接照らす）。

* [x] タスク3: 要件1・2 照合（資料 2章の導入と、元の資料の本体の1章・2章にあった概念）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task3_ids.md` :（番号の一覧。56個：要件1 24・要件2 32）
    * `./PROJECT_ARCHITECTURE.md` :（監査。開くファイルの大きさ（`wc -c`）：19,297 バイト。2章。`03` のタスク7）
    * 記録が「書かなかった」・「2章に挙げない」だけの要件1の行（21個）の、理由に挙がった持ち主のソースのファイル :（監査。持ち主のファイルには大きいもの（`js/core/VectorModel.js` 98KB・`js/core/InputTracker.js` 166KB・`index.html` 64KB など）があるので、理由に挙がった関数・型の名前を `grep -n` で引いて、その周りだけを開く）
  * **調査内容**:
    * 共通の手順に従い、一覧の56個をすべて判定する。
    * `57-005` は表で `相違` の印の行（5章に記載なし。実コードと直接照らす）。`A1-1257`（`保留`・要件2。相手 `A2-079`）を含む。

* [x] タスク4: 要件1・2 照合（資料 2章の、元の資料の本体の3章・分冊にあった概念）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task4_ids.md` :（番号の一覧。56個：要件1 39・要件2 17）
    * `./PROJECT_ARCHITECTURE.md` :（監査。開くファイルの大きさ（`wc -c`）：19,297 バイト。2章。`03` のタスク8・9）
    * 記録が「書かなかった」・「2章に挙げない」だけの要件1の行（31個）の、理由に挙がった持ち主のソースのファイル :（監査。持ち主のファイルには大きいもの（`js/core/VectorModel.js` 98KB・`js/core/InputTracker.js` 166KB・`index.html` 64KB など）があるので、理由に挙がった関数・型の名前を `grep -n` で引いて、その周りだけを開く）
  * **調査内容**:
    * 共通の手順に従い、一覧の56個をすべて判定する。
    * 【すでに分かっている直しの候補】の1の `A3-3150`（`js/io/SpriteSerializer.js` `computeShapesBounds`）・`12-586`（図形クラスの `isFillable`）・`59-012`（`js/core/GroupCollapseRules.js` `restoreCollapsed`）を含む。記録は「2章に挙げない（持ち主のコメントに足りない事実があるため、5章に挙げた）」なので、持ち主のコメントに要旨の事実があるかを開いて判定し、無い部分を `不足`・`欠落` の欄に具体的に書く（タスク35がそのまま使う）。
    * `42-014` は表で `相違` の印の行（5章に記載なし。実コードと直接照らす）。`保留` の `02-722` を含む。

* [x] タスク5: 要件1 照合（資料 3章の引き方・細則の置き場・書き足す手順・アイコンの絵・エンジンとの約束・用語・無い機能）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task5_ids.md` :（番号の一覧。50個：要件1 50）
    * `./PROJECT_ARCHITECTURE.md` :（監査。開くファイルの大きさ（`wc -c`）：19,297 バイト。3章。`03` のタスク10・12・13）
  * **調査内容**:
    * 共通の手順に従い、一覧の50個をすべて判定する。
    * `保留` から決めた16行（`40-003`・`40-011`・`40-013`・`40-023`・`40-026`・`A0-015`・`A1-808`・`A1-822`・`A1-906`・`A1-930`・`A1-946`・`A1-1027`・`A1-1101`・`A3-1506`・`A3-1557`・`A3-1717`）を含む。
    * `A3-1557`（「自動で閉じる」はやらない）は記録が「書かなかった（理由：実コードで今も無いと確かめられない。5章に挙げた）」。`03` の5章の該当の記載を読み、理由が成り立つか（資料の誤りだったか）を判定する。

* [x] タスク6: 要件1・2 照合（資料 3章の自動テスト）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task6_ids.md` :（番号の一覧。56個：要件1 24・要件2 32）
    * `./PROJECT_ARCHITECTURE.md` :（監査。開くファイルの大きさ（`wc -c`）：19,297 バイト。3章「自動テスト」の項。`03` のタスク11）
    * `test/` の該当ファイル :（監査。資料が名前を挙げる例外のファイルの在りかを確かめるときだけ）
  * **調査内容**:
    * 共通の手順に従い、一覧の56個をすべて判定する。

* [x] タスク7: 要件1・2 照合（`js/core/` AltKeyGuard〜GridSpacingRules）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task7_ids.md` :（番号の一覧。66個：要件1 63・要件2 3）
    * `./js/core/AltKeyGuard.js`（2）・`./js/core/CanvasCursorTracker.js`（4）・`./js/core/CanvasManager.js`（11）・`./js/core/CompoundPathRenderer.js`（9）・`./js/core/CompoundPathRules.js`（16）・`./js/core/CursorShapeRules.js`（7）・`./js/core/DisplayState.js`（10）・`./js/core/DragTracker.js`（3）・`./js/core/FocusKeyYieldRules.js`（3）・`./js/core/GridSpacingRules.js`（1） :（監査。括弧は番号の数。開くファイルの大きさの合計（`wc -c`）：95,729 バイト）
  * **調査内容**:
    * 共通の手順に従い、一覧の66個をすべて判定する。`保留` の `A3-1601`・`A3-5579`・`A3-5591`・`A3-5634` を含む（`A3-5634` は `js/core/CanvasManager.js` と `js/wiring/DisplayWiring.js` の2か所に記録がある）。

* [x] タスク8: 要件1・2 照合（`js/core/` GroupCollapseRules〜InputModes）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task8_ids.md` :（番号の一覧。27個：要件1 25・要件2 2）
    * `./js/core/GroupCollapseRules.js`（2）・`./js/core/GroupSelectionRules.js`（7）・`./js/core/GroupTreeRules.js`（2）・`./js/core/HistoryManager.js`（7）・`./js/core/InputModes.js`（9） :（監査。開くファイルの大きさの合計（`wc -c`）：45,362 バイト）
  * **調査内容**:
    * 共通の手順に従い、一覧の27個をすべて判定する。`保留` の `A3-2691` を含む。

* [x] タスク9: 要件1・2 照合（`js/core/InputTracker.js`）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task9_ids.md` :（番号の一覧。62個：要件1 59・要件2 3）
    * `./js/core/InputTracker.js` :（監査。開くファイルの大きさ（`wc -c`）：166,024 バイト。番号の書いた先の関数・フィールド・typedef・クラスの名前を `grep -n` で引いて、その JSDoc の周りだけを開く）
    * `./js/core/PressActionRules.js` :（監査。7,382 バイト。`A1-843` のもう1つの書いた先 `resolvePressAction` だけ）
  * **調査内容**:
    * 共通の手順に従い、一覧の62個をすべて判定する。
    * `A1-843`（要件1）は、`02a` L993 の補足の記録（`#resolveDrawnLineEnd` に追記）と L1005 の記録（表の移し先 `js/core/PressActionRules.js` `resolvePressAction`、実際に書いた先 `js/core/InputTracker.js` `#resolveDrawnLineEnd`、「ドラッグの途中でのAltの切り替え」は `resolvePressAction`）の、両方の書いた先を開いて判定する。

* [x] タスク10: 要件1・2 照合（`js/core/` InsertTargetRules〜ItemTreeRules）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task10_ids.md` :（番号の一覧。52個：要件1 51・要件2 1）
    * `./js/core/InsertTargetRules.js`（8）・`./js/core/ItemAttributeRules.js`（5）・`./js/core/ItemListRules.js`（18）・`./js/core/ItemPlaceRules.js`（2）・`./js/core/ItemRowRules.js`（7）・`./js/core/ItemStateRules.js`（5）・`./js/core/ItemTreeRules.js`（7） :（監査。開くファイルの大きさの合計（`wc -c`）：69,964 バイト）
  * **調査内容**:
    * 共通の手順に従い、一覧の52個をすべて判定する。

* [x] タスク11: 要件1・2 照合（`js/core/` KeyboardShortcuts〜PointHitRules）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task11_ids.md` :（番号の一覧。47個：要件1 44・要件2 3）
    * `./js/core/KeyboardShortcuts.js`（18）・`./js/core/ListDragRules.js`（5）・`./js/core/ListSelectionRules.js`（3）・`./js/core/MenuBarRules.js`（2）・`./js/core/MenuItemRules.js`（8）・`./js/core/MoveDirectionRules.js`（1）・`./js/core/NudgeTargetRules.js`（2）・`./js/core/PointHitRules.js`（8） :（監査。開くファイルの大きさの合計（`wc -c`）：94,681 バイト）
  * **調査内容**:
    * 共通の手順に従い、一覧の47個をすべて判定する。

* [x] タスク12: 要件1・2 照合（`js/core/` PressActionRules〜SoloVisibilityRules）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task12_ids.md` :（番号の一覧。69個：要件1 67・要件2 2）
    * `./js/core/PressActionRules.js`（2）・`./js/core/ReferencePointRules.js`（7）・`./js/core/RemovalRules.js`（2）・`./js/core/RotationRules.js`（9）・`./js/core/RulerRenderer.js`（9）・`./js/core/ScaleHandleRules.js`（16）・`./js/core/SelectionRules.js`（5）・`./js/core/ShapeFactory.js`（11）・`./js/core/SidePanelLayoutRules.js`（4）・`./js/core/SoloVisibilityRules.js`（4） :（監査。開くファイルの大きさの合計（`wc -c`）：98,638 バイト）
  * **調査内容**:
    * 共通の手順に従い、一覧の69個をすべて判定する。`43-046`・`A1-1017` は表で `相違` の印の行（一覧の末尾の `02a` の5章の抜き出しと照らす）。`保留` の `A3-3687` を含む。

* [x] タスク13: 要件1・2 照合（`js/core/` SpriteFitRules〜WindowManager。VectorModel を除く）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task13_ids.md` :（番号の一覧。60個：要件1 57・要件2 3）
    * `./js/core/SpriteFitRules.js`（3）・`./js/core/StatusReadoutRules.js`（1）・`./js/core/ThumbnailRenderer.js`（9）・`./js/core/ThumbnailRules.js`（4）・`./js/core/ToolRules.js`（4）・`./js/core/TransformInputSettings.js`（5）・`./js/core/UnitSnapRules.js`（5）・`./js/core/UnitSnapSettings.js`（4）・`./js/core/VertexDragRules.js`（3）・`./js/core/VertexEditRules.js`（4）・`./js/core/VertexHandleRules.js`（6）・`./js/core/VertexTargetRules.js`（4）・`./js/core/ViewFitRules.js`（2）・`./js/core/WindowManager.js`（6） :（監査。開くファイルの大きさの合計（`wc -c`）：65,365 バイト）
  * **調査内容**:
    * 共通の手順に従い、一覧の60個をすべて判定する。`保留` の `11-008` を含む。
    * `11-008`（左のツールバーなどが `.float-window` ではなく管理対象外）と似た事実の `A3-6082`・`01-184` はタスク22に入っている。本タスクは `11-008` を自分の記録の書いた先だけで判定し、タスク22の結果を前提にしない。

* [x] タスク14: 要件1・2 照合（`js/core/VectorModel.js`）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task14_ids.md` :（番号の一覧。54個：要件1 53・要件2 1）
    * `./js/core/VectorModel.js` :（監査。開くファイルの大きさ（`wc -c`）：98,198 バイト。番号の書いた先のメソッド・クラスの名前を `grep -n` で引いて、その JSDoc の周りだけを開く）
  * **調査内容**:
    * 共通の手順に従い、一覧の54個をすべて判定する。`03-107` は表で `相違` の印の行（一覧の末尾の `02a` の5章の抜き出しと照らす）。

* [x] タスク15: 要件1 照合（`js/edit/` CanvasFileOperations・CanvasLibrary）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task15_ids.md` :（番号の一覧。18個：要件1 18）
    * `./js/edit/CanvasFileOperations.js`（5）・`./js/edit/CanvasLibrary.js`（13） :（監査。開くファイルの大きさの合計（`wc -c`）：104,247 バイト。`CanvasLibrary.js` は 77KB なので、書いた先の名前を `grep -n` で引いてから開く）
  * **調査内容**:
    * 共通の手順に従い、一覧の18個をすべて判定する。

* [x] タスク16: 要件1・2 照合（`js/edit/` ClipboardController〜NudgeEditor）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task16_ids.md` :（番号の一覧。49個：要件1 48・要件2 1）
    * `./js/edit/ClipboardController.js`（16）・`./js/edit/CompoundPathEditor.js`（8）・`./js/edit/EndpointSnapper.js`（12）・`./js/edit/GroupEditor.js`（3）・`./js/edit/ItemRenameEditor.js`（4）・`./js/edit/ItemStateEditor.js`（5）・`./js/edit/NudgeEditor.js`（1） :（監査。開くファイルの大きさの合計（`wc -c`）：95,165 バイト）
  * **調査内容**:
    * 共通の手順に従い、一覧の49個をすべて判定する。2つ以上の RES に記録がある番号（3個）は、すべての書いた先を開く。

* [x] タスク17: 要件1・2 照合（`js/edit/` PathCornerEditor〜ShapeOrderRules）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task17_ids.md` :（番号の一覧。53個：要件1 48・要件2 5）
    * `./js/edit/PathCornerEditor.js`（8）・`./js/edit/PathJoiner.js`（2）・`./js/edit/PathSplitEditor.js`（1）・`./js/edit/PathVertexEditor.js`（3）・`./js/edit/PositionInputEditor.js`（2）・`./js/edit/PositionInputRules.js`（4）・`./js/edit/ShapeAlignEditor.js`（8）・`./js/edit/ShapeAlignRules.js`（6）・`./js/edit/ShapeExtentReader.js`（9）・`./js/edit/ShapeInserter.js`（2）・`./js/edit/ShapeOrderEditor.js`（7）・`./js/edit/ShapeOrderRules.js`（1） :（監査。開くファイルの大きさの合計（`wc -c`）：97,788 バイト）
    * 記録の書いた先が `js/palette/` のオプションバーのファイル・`js/shapes/` のファイルにもある番号は、そのファイル :（監査）
  * **調査内容**:
    * 共通の手順に従い、一覧の53個をすべて判定する。`保留` の `A3-3542`・`A3-3607` を含む。2つ以上の RES に記録がある番号（3個。`A1-856`・`A1-868`・`A1-878` など）は、すべての書いた先を開く。

* [x] タスク18: 要件1・2 照合（`js/edit/` ShapeStyleEditor〜TransformInputRules）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task18_ids.md` :（番号の一覧。29個：要件1 28・要件2 1）
    * `./js/edit/ShapeStyleEditor.js`（15）・`./js/edit/SnapshotAdapter.js`（5）・`./js/edit/StyleEyedropper.js`（6）・`./js/edit/StylePanelRules.js`（1）・`./js/edit/TransformInputEditor.js`（1）・`./js/edit/TransformInputRules.js`（1） :（監査。開くファイルの大きさの合計（`wc -c`）：70,422 バイト）
  * **調査内容**:
    * 共通の手順に従い、一覧の29個をすべて判定する。`保留` の `14-618`・`A3-1629` を含む。

* [x] タスク19: 要件1・2 照合（`js/io/` CanvasStorage〜DrawElementReader）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task19_ids.md` :（番号の一覧。61個：要件1 60・要件2 1）
    * `./js/io/CanvasStorage.js`（4）・`./js/io/CodeExporter.js`（21）・`./js/io/DocumentFileIO.js`（1）・`./js/io/DocumentSerializer.js`（27）・`./js/io/DrawElementReader.js`（8） :（監査。開くファイルの大きさの合計（`wc -c`）：94,817 バイト）
  * **調査内容**:
    * 共通の手順に従い、一覧の61個をすべて判定する。`CodeExporter` の記録はファイルの名前を省いた形（`` `toModuleText` のJSDoc `` など）で、書いた先は `js/io/CodeExporter.js`。`保留` の `A2-555`（要件1）と `A2-557`（要件2。相手 `A2-555`）を含む。

* [x] タスク20: 要件1 照合（`js/io/` FileContentReader・SpriteSerializer）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task20_ids.md` :（番号の一覧。32個：要件1 32）
    * `./js/io/FileContentReader.js`（3）・`./js/io/SpriteSerializer.js`（29） :（監査。開くファイルの大きさの合計（`wc -c`）：38,932 バイト）
  * **調査内容**:
    * 共通の手順に従い、一覧の32個をすべて判定する。

* [x] タスク21: 要件1・2 照合（`js/palette/` CanvasPalette〜OptionBarAlignGroup）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task21_ids.md` :（番号の一覧。47個：要件1 45・要件2 2）
    * `./js/palette/CanvasPalette.js`（6）・`./js/palette/DevPanel.js`（1）・`./js/palette/ItemListPanel.js`（24）・`./js/palette/MenuBar.js`（15）・`./js/palette/OptionBarAlignGroup.js`（1） :（監査。開くファイルの大きさの合計（`wc -c`）：92,234 バイト）
  * **調査内容**:
    * 共通の手順に従い、一覧の47個をすべて判定する。`保留` の `A3-6153`（要件1）と `A1-958`（要件2。相手 `A3-6153`）を含む。

* [x] タスク22: 要件1・2 照合（`js/palette/` OptionBarCornerGroup〜ViewToggleGroup）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task22_ids.md` :（番号の一覧。38個：要件1 35・要件2 3）
    * `./js/palette/OptionBarCornerGroup.js`（6）・`./js/palette/OptionBarPositionGroup.js`（4）・`./js/palette/OptionBarSizeGroup.js`（1）・`./js/palette/OptionBarSplitGroup.js`（3）・`./js/palette/OptionBarStyleGroup.js`（8）・`./js/palette/OptionBarTransformGroup.js`（2）・`./js/palette/SidePanelColumn.js`（3）・`./js/palette/ToolPalette.js`（4）・`./js/palette/UnitSnapGroup.js`（6）・`./js/palette/ViewToggleGroup.js`（1） :（監査。開くファイルの大きさの合計（`wc -c`）：78,585 バイト）
  * **調査内容**:
    * 共通の手順に従い、一覧の38個をすべて判定する。`保留` の `A3-6082`（要件1。記録 `02d` タスク8 L573 → `js/palette/ToolPalette.js` `ToolPalette`）を含む。
    * `01-184`（要件1）は、`02d` L349 の「書かなかった（理由：`A3-6082` と同じ事実…）」と L574 の補足の記録（`A3-6082` に書いた（`js/palette/ToolPalette.js` `ToolPalette`））の両方を見て判定する。`A3-6082`・`01-184` は、似た事実の `11-008`（タスク13）の結果を前提にせず、自分の記録の書いた先で独立に判定する。

* [x] タスク23: 要件1 照合（`js/shapes/` Curve〜PathCornerRules）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task23_ids.md` :（番号の一覧。31個：要件1 31）
    * `./js/shapes/Curve.js`（2）・`./js/shapes/Ellipse.js`（10）・`./js/shapes/EndpointSnapRules.js`（4）・`./js/shapes/Line.js`（3）・`./js/shapes/Path.js`（9）・`./js/shapes/PathCornerRules.js`（3） :（監査。開くファイルの大きさの合計（`wc -c`）：164,584 バイト。`Path.js` 48KB・`Ellipse.js` 45KB・`Curve.js` 24KB・`Line.js` 20KB の図形クラスは頭から読み通さない）
  * **調査内容**:
    * 図形クラスのファイルは、開く前に、一覧の「記録の書いた先」の列の関数・型・フィールドの名前を `grep -n` で引いて行番号の当たりを付け、その周りの JSDoc・コメントだけを `Read` の offset/limit で開く（例：`grep -n "class Ellipse\|isInsideOutline\|#distanceToOutline\|toDrawElement\|hitTest\|setVertex\|createTransformed" js/shapes/Ellipse.js`、`grep -n "class Path\|SMOOTH_SEGMENT_SAMPLE_COUNT\|corners\|fillColor\|toDrawElement" js/shapes/Path.js`）。
    * 共通の手順に従い、一覧の31個をすべて判定する。

* [x] タスク24: 要件1・2 照合（`js/shapes/` PathJoinRules〜PathSplitRules）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task24_ids.md` :（番号の一覧。56個：要件1 52・要件2 4）
    * `./js/shapes/PathJoinRules.js`（28）・`./js/shapes/PathSegmentKindRules.js`（10）・`./js/shapes/PathSplitRules.js`（18） :（監査。開くファイルの大きさの合計（`wc -c`）：89,310 バイト。`PathJoinRules.js` は 57KB なので、書いた先の名前を `grep -n` で引いてから開く）
  * **調査内容**:
    * 共通の手順に従い、一覧の56個をすべて判定する。

* [x] タスク25: 要件1・2 照合（`js/shapes/` PathVertexRules〜VertexSnapRules）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task25_ids.md` :（番号の一覧。34個：要件1 31・要件2 3）
    * `./js/shapes/PathVertexRules.js`（14）・`./js/shapes/Rect.js`（5）・`./js/shapes/ShapeDataValidation.js`（3）・`./js/shapes/ShapeGeometry.js`（7）・`./js/shapes/VertexSnapRules.js`（5） :（監査。開くファイルの大きさの合計（`wc -c`）：83,098 バイト）
  * **調査内容**:
    * 共通の手順に従い、一覧の34個をすべて判定する。

* [x] タスク26: 要件1・2 照合（`js/wiring/`）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task26_ids.md` :（番号の一覧。56個：要件1 51・要件2 5）
    * `./js/wiring/DisplayWiring.js`（7）・`./js/wiring/ItemListRowDrag.js`（6）・`./js/wiring/ItemListWiring.js`（19）・`./js/wiring/MenuBarWiring.js`（9）・`./js/wiring/SidePanelWiring.js`（8）・`./js/wiring/ToolIconWiring.js`（7） :（監査。開くファイルの大きさの合計（`wc -c`）：86,863 バイト）
    * `./js/core/InputTracker.js` :（監査。166,024 バイト。`A3-4700` の探し方の範囲として、キー・カーソルの処理のコメントだけを `grep -n` で引いて開く）
  * **調査内容**:
    * 共通の手順に従い、一覧の56個をすべて判定する。
    * 【すでに分かっている直しの候補】の1の `A3-4700`（行のドラッグ中の `Space` はカーソルの形だけが変わる）を含む。記録は「`Space` はカーソルの形だけが変わる」を書かなかった旨なので、`js/core/InputTracker.js` のキー・カーソルのコメントにその事実があるかを確かめ、無い部分を書く。
    * `A1-1255` は表で `相違` の印の行（5章に記載なし。実コードと直接照らす）。`保留` の `A3-6085`（要件1）と `A1-950`（要件2。相手 `A3-6085`）を含む。

* [x] タスク27: 要件1 照合（`js/main.js`）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task27_ids.md` :（番号の一覧。24個：要件1 24）
    * `./js/main.js` :（監査。開くファイルの大きさ（`wc -c`）：98,214 バイト。番号の書いた先の関数・コメントを `grep -n` で引いて、その周りだけを開く）
    * `./js/core/InputTracker.js` :（監査。166,024 バイト。`A2-1027` の探し方の範囲として、範囲選択の処理のコメントだけを `grep -n` で引いて開く）
  * **調査内容**:
    * 共通の手順に従い、一覧の24個をすべて判定する。
    * 【すでに分かっている直しの候補】の1の `A2-1027`（範囲選択は変えられる図形だけを対象にする）を含む。記録の「書かなかった（理由：すでに書いてあった…）」の理由が範囲選択まで成り立つかを、`js/core/InputTracker.js` の範囲選択のコメントで確かめる。
    * `保留` の `A3-5064` を含む。

* [x] タスク28: 要件1・2 照合（`index.html`・`sprite-check.html`・`js/check/`）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task28_ids.md` :（番号の一覧。42個：要件1 38・要件2 4）
    * `./index.html`（34）・`./sprite-check.html`（3）・`./js/check/SpriteCheckPage.js`（5） :（監査。開くファイルの大きさの合計（`wc -c`）：80,215 バイト。`index.html` は 64KB で、HTML と CSS のコメントを見る。書いた先の要素の id・コメントの語を `grep -n` で引いてから開く）
  * **調査内容**:
    * 共通の手順に従い、一覧の42個をすべて判定する。`保留` の `A1-832` を含む。

* [x] タスク29: 要件1 照合（`test/`）
  * **対象ファイル**:
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task29_ids.md` :（番号の一覧。12個：要件1 12）
    * `./test/check/SpriteCheckInspector.test.js`・`./test/core/KeyboardShortcuts.keydown.test.js`・`./test/edit/ShapeAlignEditor.test.js`・`./test/edit/ShapeStyleEditor.test.js`・`./test/edit/TransformInputRules.test.js`・`./test/io/CodeExporter.test.js`・`./test/io/DocumentFileIO.test.js`・`./test/io/DocumentSerializer.migration.test.js`・`./test/shapes/Ellipse.test.js` :（監査。開くファイルの大きさの合計（`wc -c`）：189,271 バイト。`test/shapes/Ellipse.test.js` 63KB などテストのファイルは大きいので、先頭のコメントと、記録の書いた先のコメントを `grep -n` で引いた周りだけを開く）
  * **調査内容**:
    * 共通の手順に従い、一覧の12個をすべて判定する。テストの名前の文字列は照合の根拠にも直しの対象にもしない（コメントだけを見る）。
    * `16-1146` は表で `相違` の印の行（一覧の末尾の `02d` の5章の抜き出しと照らす）。

* [x] タスク30: 要件3 資料の照合（`PROJECT_ARCHITECTURE.md` 全111行）
  * **対象ファイル**:
    * `./PROJECT_ARCHITECTURE.md` :（監査。全111行）
    * `./js/` 配下・`./index.html`・`./sprite-check.html`・`./test/` 配下 :（監査。資料の主張を照らすために必要な箇所だけ。`git grep`・`git ls-files` で引く）
    * `./asset/` :（ファイルの一覧だけ。中身は読まない）
  * **調査内容**:
    * 資料の冒頭・1章・2章・3章の各行から、コードで真偽が決まる主張（フォルダ・ファイル・関数の名前と在りか、import の向き、「〜だけ」「〜のみ」「すべて」「〜件」「無い」）を抜き出し、実コードと照らす。import の向きは `git grep -n "^import\|from '" -- js/` などで全件を引いて数える（1章の「`edit/` が `io/` を import するのは6ファイルだけ」「`edit/ → core/`：17ファイルだけ」「`wiring/` 内の import は1件だけ」などの数を、実際の件数で確かめる）。2章の持ち主の「だけ」は、その概念を書く箇所を `git grep` で引いて確かめる。3章の例外のファイルの列挙（`globalThis`・`console.warn` の例外など）も `git grep` で確かめる。
    * 食い違いは【判定の基準】の資料の照合の項に従って5章に挙げる（「推測・所見」に重ねて書かない）。主張ごとに、照らした結果（合う／相違）を4章に1行で書く（行番号を添える）。
    * 資料に残る経緯（Phase の番号・前の形との比較・DIR・REQ・RES への参照）と、ソースのコメントと重なる記述（ソースに置き場のある事実）を探し、見つけたものを5章（経緯）・4章（重なる記述と、そのソースの場所）に書く。
    * 【すでに分かっている直しの候補】の2・3・5を確かめる：
      * 2：`js/` 配下・`index.html` のコメントから、複数のファイルに書き足す手順（「足すとき」「追加するとき」「書き足す」「増やすとき」「新しい種類」などの式で5種類以上）を探し、ファイルの先頭のコメントにあるもの・JSDoc や HTML のコメントにあるものを列挙する。3章の書き方を直す案と、コメントの位置を合わせる案の、それぞれの変更の箇所の数を添える。
      * 3：1章の構成図に `index.html`・`sprite-check.html`・`js/main.js` が今も無いかを確かめる。
      * 5：3章「無い機能・やらないこと」の各項目について、ソースのコメントに同じ事実があるか（`grep` の式と結果を添える）を確かめる。
    * 検索は1つの言い方だけで行わず、使った式と件数を『調査内容』に残す。

* [x] タスク31: 要件4 経緯・切れた参照の検索（`js/core/`・`js/shapes/`）
  * **対象ファイル**:
    * `./js/core/` 配下・`./js/shapes/` 配下 :（監査。コメントだけ）
  * **調査内容**:
    * 範囲のファイルのコメント（先頭の責務定義・JSDoc・`//`）から、経緯の言い方と消えた資料への参照を探す。式・言い換えを5種類以上使う。少なくとも次の式を使い、式ごとの件数を『調査内容』に残す：`Phase`・`従来`・`旧来|旧称|旧版|旧い|旧`（「旧版の作業データ」のような今の形を述べる語は除く）・`以前|今まで|これまで|もともと|元は|かつて`・`本作業|変更前|変更後|前の値|前は`・`のまま`（今の動きを述べる文は経緯に当たらないので、前の形との比較だけを挙げる）・`予定|後で|将来|TODO|で作る|で直す`・`DIR|REQ|RES`（大文字の語として）・`_doc|arch|分冊`・`[0-9]+章|[0-9]+節|[0-9]+\.[0-9]+\.`（資料の章・節の番号を指す言い方）。
    * 見つけた箇所ごとに、`ファイル:行`（今のファイルで開いて確かめる）・該当の文・今の形を述べる文に直す案か消す案を、4章に1行で書く。誤検出（今の形を述べる文・識別子・コードの文字列）は件数だけを書き、挙げない。

* [x] タスク32: 要件4 経緯・切れた参照の検索（`js/io/`・`js/edit/`・`js/palette/`・`js/wiring/`・`js/check/`・`js/main.js`・`index.html`・`sprite-check.html`・`PROJECT_ARCHITECTURE.md`）
  * **対象ファイル**:
    * `./js/io/`・`./js/edit/`・`./js/palette/`・`./js/wiring/`・`./js/check/` 配下、`./js/main.js`・`./index.html`・`./sprite-check.html`・`./PROJECT_ARCHITECTURE.md` :（監査。コメント、HTML と CSS のコメント、資料の本文）
  * **調査内容**:
    * タスク31と同じ式（5種類以上）で範囲を探し、式ごとの件数を『調査内容』に残す。見つけた箇所ごとに `ファイル:行`・該当の文・直す案か消す案を4章に1行で書く。
    * 【すでに分かっている直しの候補】の6のうち、`js/palette/ItemListPanel.js` のコンストラクタの `mousedown` の `//`（「今のキャンバスと同じ」）が今も残るかを確かめ、今の行番号を書く。
    * `PROJECT_ARCHITECTURE.md` で見つけた経緯は、タスク30と重なることがある。重なっても本タスクの範囲として書く（タスク35でまとめる）。

* [x] タスク33: 要件4 経緯・切れた参照の検索（`test/`）と、全 `.js` の先頭の責務の記述
  * **対象ファイル**:
    * `./test/` 配下 :（監査。コメントだけ。テストの名前の文字列は対象にしない）
    * `git ls-files "*.js"` の全ファイル :（監査。先頭3行だけ）
  * **調査内容**:
    * タスク31と同じ式（5種類以上）で `test/` のコメントを探し、式ごとの件数を『調査内容』に残す。`describe`・`it`・`test` に渡す文字列の中の一致は数えず挙げない。見つけた箇所ごとに `ファイル:行`・該当の文・直す案か消す案を4章に1行で書く。
    * 【すでに分かっている直しの候補】の6のうち `test/` の分（`test/edit/CanvasFileOperations.items.test.js`・`test/edit/CanvasFileOperations.test.js`・`test/io/FileContentReader.elements.test.js`（2か所）・`test/io/FileContentReader.test.js`・`test/io/SpriteSerializer.items.test.js`（「今までのJS」「本作業の前の値」））が今も残るかを確かめ、今の行番号を書く。`test/check/SpriteCheckInspector.test.js` の `makeSpriteDataWithSource` の `@returns` と処理のずれを確かめ、どうずれているかを書く。
    * 【すでに分かっている直しの候補】の4：リポジトリのルートで `git ls-files "*.js" | while read f; do echo "== $f"; head -3 "$f"; done` を実行し、先頭3行に責務の JSDoc（`/**` で始まり責務を述べる記述）が無いファイルを列挙する。`asset/sprite/` の2本（`CodeExporter` の固定のヘッダコメントで「責務:」の語を含まない）は資料3章の約束により責務の記載漏れとして扱わない。使った判定の式（例：先頭行が `/**` で始まるか）と、該当の件数を書く。

* [x] タスク34: 取りこぼしの確認（固定タスク。タスク1〜33の後に行う）
  * **対象ファイル**:
    * 本RESの4章 :（監査）
    * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task1_ids.md`〜`task29_ids.md` :（照合の対象の番号の正）
  * **調査内容**:
    * 依存：タスク1〜29（4章の判定の行を使う）。
    * スクリプトで、照合の対象の 1,395 個の番号（29個の一覧の表の行の番号）が、4章のタスク1〜29のどれか1つの欄に1回だけ判定付きで出ていること、判定がそのタスクの一覧にある番号であること、判定の語が【判定の基準】の書き方（`OK`・`OK（場所違い）`・`OK（書かない理由が成り立つ）`・`不足`・`欠落`・`経緯`・`相違`、`記録なし・<これらのどれか>`）のどれかであることを確かめる。判定の行は、4章の `### タスクn` の欄の中で `` `番号` → `` で始まる行（行頭の空白と `*` は問わない）として読む。
    * 漏れ・重複・書き方の誤りは、該当のタスクの欄を直す（判定をやり直すときは、そのタスクと同じ手順で行う）。使ったスクリプトの全文と、結果の数（対象・判定のある番号・漏れ・重複・書き方の誤り・直した数）を4章のタスク34の欄に書く。

* [x] タスク35: 直しの一覧（固定タスク。タスク34の後に行う）
  * **対象ファイル**:
    * 本RESの4章・5章 :（監査）
    * 直す場所のファイル :（監査。根拠の `ファイル:行` を今のファイルで確かめるときだけ）
  * **調査内容**:
    * 依存：タスク1〜34。
    * 判定が `OK` 系以外（`不足`・`欠落`・`経緯`・`相違`、探しても見つからない `記録なし`）の番号、要件3・4（タスク30〜33）で見つかった箇所、【すでに分かっている直しの候補】の1〜6を、**直す場所のファイルごとに**まとめ、本RESの6章の「直しの一覧」に書く。各項目に、直す場所（資料の章、またはファイルと関数・型）、何を足す・直す・消すかの案、根拠（番号・表の要旨・実コードの `ファイル:行`）を書く。同じ箇所を指す項目（タスク30とタスク32の資料の経緯など）は1つにまとめる。
    * 【すでに分かっている直しの候補】の1〜6は、各タスクの結果で今も当てはまるかを確かめたうえで含める（当てはまらなくなっていれば、その旨を書く）。
    * 直さなくてよいと判断したもの（`A3-1557` のように資料の誤りだったもの等）は、理由を添えて6章の「直さなくてよいもの」の小見出しに分ける。
    * この一覧は、そのまま直しの Interrupt の REQ の材料になる形にする（直す場所ごとに、案と根拠が1か所で読める）。

* [x] タスク36: 集計（固定タスク。タスク35の後に行う）
  * **対象ファイル**:
    * 本RESの4章 :（監査）
  * **調査内容**:
    * 依存：タスク30〜33（要件3・4で見つかった箇所の数を使う）・タスク34（判定の行がそろっていること）。
    * 判定ごとの件数を、全体と、表の行き先の種類ごと（`移す:先頭`・`移す:JSDoc`・`残す:冒頭`・`残す:1章`・`残す:2章`・`残す:3章`・`消す:重なる`・`保留`）に、スクリプトで数えて本RESの6章の冒頭の「集計」に表で書く（行き先の種類は番号の一覧の「表の行き先」の列で引く）。要件3・4で見つかった箇所の数も併せて書く。使ったスクリプトを4章のタスク36の欄に書く。

* [x] タスク37: 『開発資料との相違』欄の確認（固定タスク。タスク36の後に行う）
  * **対象ファイル**:
    * 本RESの5章 :（監査）
  * **調査内容**:
    * 依存：タスク1〜36。
    * 5章を確認し、相違が一件もなかった場合は「相違なし」と明記する（未確認と区別するため）。相違があれば、各項目が `**（対象）**： （記述） → （実コードの実態）` の形で、どのタスクで見つけたか（`（タスクn）`）が付いていることを確かめ、6章の直しの一覧に対応する項目があることを確かめる。

## 4. 調査結果
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。タスク1〜29の判定は『事実』の下に番号ごとに1行（3章の共通の手順の6の形）で書き、欄の最後に判定ごとの件数を書く。

### タスク1: 要件1・2 照合（資料 冒頭と1章の構成図）
* **調査内容**:
    * `task1_ids.md` の72個（要件1 63・要件2 9）を、`PROJECT_ARCHITECTURE.md`（冒頭 1〜14行・1章 18〜64行）を開いて判定した。以下、資料の行番号は作業時の現在のファイルの行。
    * 構成図の事実の裏取り：`ls js js/shapes js/palette js/wiring js/check js/io asset asset/* test _log/*`（`asset/icon` は4PNG、`asset/sprite` は `select-arrow.js`・`vertex-arrow.js`、`_log/req/closed`・`_log/res/closed`・`_doc/` の在り）。`grep -rn "^import.*shapes/" js`（`core/` からの import は `RotationRules`・`ShapeFactory` だけ）、`grep -n "extends" js/shapes/*.js`（0件＝基底クラス無し）、`grep -n "offset" js/shapes/*.js`（0件）、`grep -n "^import" js/palette/*.js`（0件）、`grep -n import asset/sprite/*.js`（0件）、`grep -n "InputTracker" js/edit/*.js`（import は0件。コメントで「依存しない」と述べるものだけ）、`grep -n "document\.\|window\." js/edit/*.js`（コード上の使用は0件。`CanvasLibrary.js:229` はコメント）、`grep -rn "^import.*\(ShapeGeometry\|ShapeDataValidation\)" js`、`grep -n "^import" js/shapes/PathVertexRules.js js/shapes/PathSegmentKindRules.js`、`grep -n "asset/" index.html sprite-check.html js`。
    * shapes/ のファイルの種類分け：図形クラス 5（Curve・Ellipse・Line・Path・Rect）／共通の関数 2（ShapeGeometry・ShapeDataValidation）／規則 7（EndpointSnapRules・PathCornerRules・PathJoinRules・PathSegmentKindRules・PathSplitRules・PathVertexRules・VertexSnapRules。いずれも `edit/`・`main.js` などから import される）。
    * 記録が「書かなかった」の `A1-001`・`12-089` は、理由に挙げた場所（1章の見出し「### 1. 層の地図」、冒頭12行「重複させない」）を開いて確かめた。
* **事実（実コードの記述）**:
    * `12-001` → OK（資料 1章 構成図 `shapes/` の行 25行目）
    * `13-001` → OK（資料 1章 構成図 `palette/` の行 26行目。`palette/` は何も import しない：`grep "^import" js/palette/*.js` 0件）
    * `A1-001` → OK（書かない理由が成り立つ）（見出しは `### 1. 層の地図`（18行目）で雛形にそろえている。元の見出し文言は資料に無い）
    * `A1-002` → OK（資料 1章 導入の文 19行目「新規にファイルを作成、あるいはログを記録する際、必ずこの構造に準拠すること」）
    * `A1-003` → OK（資料 1章 導入の文 19行目「ファイル単位の責務は各ファイルの先頭の責務定義を正とし、ここには書かない」）
    * `A1-004` → OK（資料 1章 構成図 22行目 `/oz-vector-editor/`）
    * `A1-049` → OK（資料 1章 構成図 23行目 `js/`）
    * `A1-051` → OK（資料 1章 構成図 24行目 `core/`）
    * `A1-170` → OK（資料 1章 構成図 25行目 `shapes/`）
    * `A1-175` → OK（資料 1章 構成図 25行目「図形クラス（種別ごとに1ファイル）」。5クラスは1ファイルずつ）
    * `A1-233` → OK（資料 1章 構成図 25行目「共通の関数（ShapeGeometry・ShapeDataValidation）」を図形クラスと別の種類に挙げている。2つとも図形クラスではない）
    * `A1-181` → OK（資料 1章 import の向き 52行目「例外は `core/RotationRules`（`shapes/ShapeGeometry` の `applyAffineTransformToPoint` のみ）」。`js/core/RotationRules.js:8` と一致）
    * `A1-234` → OK（資料 1章 構成図 25行目「図形をまたぐ規則（shapes/ の外から使う）」。EndpointSnapRules）
    * `A1-235` → OK（同上。PathCornerRules）
    * `A1-236` → OK（同上。PathJoinRules）
    * `A1-237` → OK（同上。PathSegmentKindRules）
    * `A1-238` → OK（同上。PathSplitRules）
    * `A1-239` → OK（同上。PathVertexRules）
    * `A1-240` → OK（同上。VertexSnapRules）
    * `A1-197` → OK（資料 1章 構成図 26行目 `palette/`）
    * `A1-203` → OK（資料 1章 構成図 26行目「オプションバーのまとまりごとに1ファイル」。`js/palette/OptionBar*Group.js` が7本）
    * `A1-226` → OK（資料 1章 構成図 26行目「自己完結するUI部品はここに追加する」）
    * `12-008` → 相違（資料 1章 構成図 25行目に共通の関数の種類は書かれている。ただし「図形クラスだけが使う共通の関数（ShapeGeometry・ShapeDataValidation）」は実コードと食い違う：`ShapeGeometry` は図形クラスのほか、規則の `js/shapes/PathVertexRules.js:17`（`cubicBezierPoint`）と `js/core/RotationRules.js:8`（`applyAffineTransformToPoint`）も実行時に import する。5章に記載）
    * `12-059` → 不足（資料 1章 構成図 25行目に「図形をまたぐ規則（shapes/ の外から使う）」の種類は書かれている。書かれていない部分：PathJoinRules がその種類に当たること（資料 1章にこのファイル名は無い）。「第3の種類」の語も資料に無い）
    * `12-210` → 不足（資料 1章 構成図 25行目に「図形をまたぐ規則（shapes/ の外から使う）」の種類は書かれている。書かれていない部分：EndpointSnapRules がその種類に当たること（資料 1章にこのファイル名は無い）。「第3の種類」の語も資料に無い）
    * `12-251` → 不足（資料 1章 構成図 25行目に「図形をまたぐ規則（shapes/ の外から使う）」の種類は書かれている。書かれていない部分：VertexSnapRules がその種類に当たること（資料 1章にこのファイル名は無い）。「第3の種類」の語も資料に無い）
    * `12-282` → 不足（資料 1章 構成図 25行目に「図形をまたぐ規則（shapes/ の外から使う）」の種類は書かれている。書かれていない部分：PathCornerRules がその種類に当たること（資料 1章にこのファイル名は無い）。「第3の種類」の語も資料に無い）
    * `12-307` → 不足（資料 1章 構成図 25行目に「図形をまたぐ規則（shapes/ の外から使う）」の種類は書かれている。書かれていない部分：PathSegmentKindRules がその種類に当たること（資料 1章にこのファイル名は無い）。「第3の種類」の語も資料に無い）
    * `12-502` → 不足（資料 1章 構成図 25行目に「図形をまたぐ規則（shapes/ の外から使う）」の種類は書かれている。書かれていない部分：PathJoinRulesなど がその種類に当たること（資料 1章にこのファイル名は無い）。「第3の種類」の語も資料に無い）
    * `12-553` → 不足（資料 1章 構成図 25行目に「図形をまたぐ規則（shapes/ の外から使う）」の種類は書かれている。書かれていない部分：PathJoinRulesなど がその種類に当たること（資料 1章にこのファイル名は無い）。「第3の種類」の語も資料に無い）
    * `A3-3516` → 不足（資料 1章 構成図 25行目に「図形をまたぐ規則（shapes/ の外から使う）」の種類は書かれている。書かれていない部分：PathCornerRules がその種類に当たること（資料 1章にこのファイル名は無い）。「第3の種類」の語も資料に無い）
    * `A3-3564` → 不足（資料 1章 構成図 25行目に「図形をまたぐ規則（shapes/ の外から使う）」の種類は書かれている。書かれていない部分：PathSegmentKindRules がその種類に当たること（資料 1章にこのファイル名は無い）。「第3の種類」の語も資料に無い）
    * `12-003` → OK（資料 1章 構成図 25行目「図形クラスが扱う座標はすべてワールド座標で、オフセットは渡されない」。`grep -n offset js/shapes/*.js` 0件）
    * `14-001` → OK（資料 1章 構成図 28行目 `edit/`「io/・core/ の機能を組み合わせて図形一式を扱う手順」）
    * `14-002` → OK（資料 1章 構成図 28行目「DOM・図形種別の分岐・図形固有のプロパティ名（…）・図形のid形式・操作モードを知らず、InputTracker に依存しない」。`js/edit/` に InputTracker の import は0件）
    * `14-003` → OK（資料 1章 構成図 28行目「例外は StylePanelRules・ShapeStyleEditor」）
    * `15-001` → OK（資料 1章 構成図 29行目 `io/`。要旨と同じ列挙と「のみ」）
    * `16-001` → 不足（資料 1章 構成図 34行目 `test/`「node --test でのみ実行。index.html・js/からは参照しない」は「js/ → test/ は無い」側だけ。書かれていない部分：test/ が js/ を import する側（`test/check/SpriteCheckInspector.test.js:7` などが `../../js/...` を import している）と「一方向」の語）
    * `40-001` → 不足（資料 1章 構成図 33行目 `asset/sprite/`「ツールのアイコンのスプライトJSの置き場」。`ToolIconWiring.js:5-6` が import。書かれていない部分：「本アプリ自身のUI用」（33行目は「本アプリの書き出しが作った生成物」とだけ書き、UI用の語は無い））
    * `40-014` → OK（資料 1章 構成図 33行目「手で書き換えない」）
    * `A1-501` → OK（資料 1章 構成図 27行目 `wiring/`）
    * `A1-530` → OK（資料 1章 構成図 28行目 `edit/`）
    * `A1-585` → OK（資料 1章 構成図 29行目 `io/`）
    * `A1-593` → OK（資料 1章 構成図 30行目 `check/`）
    * `A1-597` → OK（資料 1章 構成図 31行目 `asset/`）
    * `A1-598` → OK（資料 1章 構成図 32行目 `asset/icon/`「WEBアイコン（…4つのPNG）」。`asset/icon/` は4PNG）
    * `A1-601` → 不足（資料 1章 構成図 33行目 `asset/sprite/`「ツールのアイコンのスプライトJSの置き場」。責務は書かれている。書かれていない部分：2つのファイル名 `select-arrow.js`・`vertex-arrow.js`。`grep -n "select-arrow\|vertex-arrow" PROJECT_ARCHITECTURE.md` で資料内にも無い）
    * `A1-604` → OK（資料 1章 構成図 34行目 `test/`「node --test でのみ実行。index.html・js/からは参照しない。中はjs/の構成に合わせる」）
    * `A1-795` → OK（資料 1章 構成図 35行目の区切りの縦線の空の行）
    * `A1-796` → OK（資料 1章 構成図 36行目 `PROJECT_CONSTITUTION.md`）
    * `A1-797` → OK（資料 1章 構成図 37行目 `PROJECT_ARCHITECTURE.md`）
    * `A1-798` → OK（資料 1章 構成図 38行目の区切りの縦線の空の行）
    * `A1-799` → OK（資料 1章 構成図 39行目 `_doc/`。責務の注記は無い（記録どおり））
    * `A1-802` → OK（資料 1章 構成図 40行目の区切りの縦線の空の行）
    * `A1-803` → OK（資料 1章 構成図 41行目 `_log/`）
    * `A1-804` → OK（資料 1章 構成図 42行目 `_log/req/`）
    * `A1-805` → OK（資料 1章 構成図 43行目 `closed/`「アーカイブ済みREQの退避先」。`_log/req/closed/` は在る）
    * `A1-806` → OK（資料 1章 構成図 44行目 `res/`）
    * `A1-807` → OK（資料 1章 構成図 45行目 `closed/`「アーカイブ済みRESの退避先」。`_log/res/closed/` は在る）
    * `A0-001` → OK（資料 冒頭 1行目 `# PROJECT_ARCHITECTURE.md`）
    * `A0-002` → OK（資料 冒頭 2行目の副題「OZ Vector Editor 入口の地図」）
    * `A0-003` → OK（資料 冒頭 4行目「読者：このリポジトリのコードを読めるAI」）
    * `A0-004` → OK（資料 冒頭 6行目「記載基準」）
    * `A0-005` → OK（資料 冒頭 7行目）
    * `A0-006` → OK（資料 冒頭 8行目）
    * `A0-007` → OK（資料 冒頭 9行目）
    * `A0-008` → OK（資料 冒頭 10行目「ソースに書くもの（本資料には書かない）」）
    * `A0-009` → OK（資料 冒頭 11行目。Phase・DIR・REQ・RES は「書かない」物の列挙で、経緯の言い方ではない）
    * `A0-010` → OK（資料 冒頭 12行目）
    * `A0-011` → OK（資料 冒頭 13行目）
    * `A0-013` → OK（資料 冒頭 14行目）
    * `12-089` → OK（書かない理由が成り立つ）（資料 冒頭 12行目「同じ事実は1か所にだけ書き、ほかからは参照する」の一般文に含まれる。1章・2章にも形の式の書き写しは無い）
* **推測・所見**:
    * 構成図の行の種類・ファイル名・フォルダの在りは、上のコマンドで実コードと照らして食い違いは無かった（`12-008` の「図形クラスだけが使う」を除く）。
    * 構成図の行の種類・ファイル名・フォルダの在りのうち、資料に無いファイル名（`select-arrow.js`・`vertex-arrow.js`、shapes/ の規則7本の名前）は「フォルダの在りから分かる」ものとして `OK` にせず、`不足` とした。
    * 1章の構成図に `index.html`・`sprite-check.html`・`js/main.js` が無いことは、【すでに分かっている直しの候補】の3（タスク30が扱う）。ここでは判定に含めない。
* **判定ごとの件数**:
    * `OK` 57／`OK（場所違い）` 0／`OK（書かない理由が成り立つ）` 2（`A1-001`・`12-089`）／`不足` 12（`16-001`・`A1-601`・`40-001`・`12-059`・`12-210`・`12-251`・`12-282`・`12-307`・`12-502`・`12-553`・`A3-3516`・`A3-3564`）／`欠落` 0／`経緯` 0／`相違` 1（`12-008`）／`記録なし` 0。合計 72（57+2+12+1。一覧の72個と一致）。

### タスク2: 要件1・2 照合（資料 1章のフォルダの方針・import の向き）
* **調査内容**:
  * 番号の一覧 `task2_ids.md` の86個（要件1 63・要件2 23）をすべて判定した。書いた先は `PROJECT_ARCHITECTURE.md` の1章（構成図 24〜30行・import の向き 49〜64行。ファイルを全文開いて確認した）。要件2は相手の記録（`A1-1131`・`A1-1133`・`A1-1198`・`A1-1199`・`A1-1208`・`A1-1209`・`A1-1220`・`A1-1223`・`A1-1238`・`A1-1240`・`A1-1242`・`A1-1243`）の書いた先も同じ1章。
  * import の向きの主張は実コードと照合した。方法：`git ls-files '*.js'` の `js/`・`asset/` の全ファイル（135本）から、静的 import（`import … from`・`export … from`・複数行の `} from`）と JSDoc の `import()` 型参照を行ごとに取り、フォルダ間の向きに集計した（スクリプトは作業用の場所に置き、リポジトリは変えていない）。結果：core→core 90・core→shapes 6（RotationRules 1・ShapeFactory 5）／core の型参照→shapes 3行（RotationRules 2・ScaleHandleRules 1）／edit→io 9（6ファイル）／edit→core 35（17ファイル）／edit→shapes 8（5ファイル）／edit→edit 6／io→core 6・io→edit 0／shapes→shapes のみ／check→io 1（SpriteCheckInspector）・check→check 2／palette・asset/sprite は何も import しない／wiring→core・edit・palette・asset/sprite（ToolIconWiring の2本）・wiring 1（ItemListWiring→ItemListRowDrag）／wiring→io 0／`js/` 直下（main.js）だけが wiring を import／循環（有向グラフの深さ優先探索）0。
  * 使った式（件数）：(1) `^(?:(?:import|export)\b.*?)?\}?\s*from\s+['"]…['"]`（静的 import。上記の集計）、(2) `import\(\s*['"]…['"]\s*\)`（型参照・動的 import。195行のうち非コメントの `import(url)` は SpriteCheckPage.js:173 の1件）、(3) `grep -E "from\s+['\"]"` でコメント以外の取りこぼし確認（0件）、(4) `grep -nE "new [A-Z][A-Za-z]+\("` を `js/wiring/` に（core の部品の生成は `DragTracker` の2件のみ：ItemListRowDrag.js:41・SidePanelWiring.js:52）、(5) `grep -nE "extends"` を `js/shapes/`（0件。基底クラスなし）、(6) `grep -rnE "import\(" js index.html sprite-check.html` から JSDoc 以外（1件）、(7) `grep -rnE "['\"][./]*test/"` を `js`・`index.html`・`sprite-check.html` に（0件）、(8) `grep -rnE "asset/"` を `js/` に（ToolIconWiring.js の import 2本とコメント2行のみ）、(9) `grep -rnE "式・表・定義|写さない|写さず|1か所に保つ|1か所に持"` を `js/`（`A1-1229` の理由の探索。12件。一般形の記述は無く、個別の関数のコメント）、(10) `grep -nE "ShapeExtentReader|shapeExtentReader" js/edit`（`A1-1220`）。
  * `A1-1240`（表で `相違` の印の行。5章に記載なし）は実コードと直接照らした：`js/core/` の `import('…shapes/…')` は RotationRules.js:217・:242 と ScaleHandleRules.js:324 だけで、いずれも `AffineTransform`。ほかの `core/` のファイルに無い。
* **事実（実コードの記述）**:
  * `14-020` → OK（`PROJECT_ARCHITECTURE.md` 28行 `edit/` の行「状態を持つ依存（VectorModel・HistoryManager・CanvasStorage など）…は注入で受け取る」。edit/ は VectorModel・HistoryManager を静的 import せず、CanvasStorage も型参照だけ（CanvasLibrary.js:237）で、実コードと合う）
  * `14-021` → OK（28行「操作モードに依存する判定・処理は注入で受け取る（実体は main.js が与える）」）
  * `A1-1001` → OK（書かない理由が成り立つ）（節の見出し。1章は「1. 層の地図」の1節で、構成図と向きの箇条書きだけを持ち、節を作っていない：18〜64行）
  * `A1-1002` → OK（24行 `core/` の行：横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・DOMの購読を含む小さな部品）
  * `A1-1005` → OK（28行「core/ から使うのは規則のファイルだけ」、61行「import するのは core/ の状態を持たない規則のファイルのみ」。edit→core の静的 import 35本の相手はすべて `*Rules.js`）
  * `A1-1070` → 相違（25行 `shapes/` の行は、種類と責務を書いているが「図形クラスだけが使う共通の関数（ShapeGeometry・ShapeDataValidation）」と書く。実コードでは `js/core/RotationRules.js:8` が `ShapeGeometry` の `applyAffineTransformToPoint` を静的 import しており、52行目の資料自身もこれを例外として挙げている。5章に挙げた）
  * `A1-1077` → OK（25行「図形クラスに基底クラスは無く、共通部分は関数の切り出しで共有する」。`js/shapes/` に `extends` は0件。要旨の「詳細は4章への案内」は元の資料の構成（章への案内）で、書き直した資料に書く必要のない部分なので照合しない）
  * `A1-1099` → OK（25行「図形をまたぐ規則（shapes/ の外から使う）」。edit/ が `EndpointSnapRules`・`PathJoinRules` などを import している）
  * `A1-1100` → OK（26行 `palette/` の行「自己完結するUI部品…オプションバーのまとまりごとに1ファイル」。`js/palette/OptionBar*Group.js` が7本）
  * `A1-1115` → 不足（29行 `io/` の行：作業データ形式の変換・スプライトの組み立て・ファイルの中身の判別・保存先とファイルへの読み書き。要旨の「IndexedDBへの読み書き」「ファイルの読み取りとダウンロード」のうち、書かれていない部分：IndexedDB・ダウンロードの語。保存先が `CanvasStorage` などに当たるかは書かれていない）
  * `A1-1130` → OK（場所違い）（30行・57行は「確認用ページの起動・ファイルの判定・描画」「確認用ページ専用」まで。要旨の「DOM・選んだJSの実行」は `js/check/SpriteCheckPage.js:3`「選んだJSはこのページで実行される」・同 :59「■選んだJSの実行」・`js/check/SpriteCheckCanvas.js:50`「DOMは`canvas`と親要素のみ扱う」・`js/check/SpriteCheckInspector.js:3`「DOMに依存しない」に書かれている。使った式：`grep -nE "DOM" js/check/*.js`）
  * `A1-1134` → OK（28行「io/・core/ の機能を組み合わせて図形一式を扱う手順」）
  * `A1-1161` → OK（28行「…操作モードを知らず…」。edit/ から `InputModes` の import は0）
  * `A1-1176` → 不足（27行 `wiring/` の行「DOMの購読・同期の配線」。要旨の「DOMの取得・購読の登録・同期の配線」のうち、書かれていない部分：DOMの取得・購読の登録。27行・ほかの1章に「取得」「登録」の語は無い）
  * `A1-1189` → 不足（27行「判定・計算の規則は持たず、core/ の規則と部品・palette/ のUI部品・edit/ の照会・asset/sprite/ のスプライトの描画・注入された関数へ渡すだけ」、50行「ほかは注入された部品のメソッドを呼ぶだけ」。要旨の「注入で受け取ったcore/の状態の切り替え・照会・購読のメソッドを呼ぶ」のうち、書かれていない部分：呼ぶメソッドが切り替え・照会・購読であること、受け取る相手が core/ の状態であること。27行の「注入された関数」は core/ の状態のメソッドとは書いておらず、50行の「注入された部品」も DragTracker を生成する話の続きで、core/ の状態とは書かない）
  * `A1-1194` → OK（34行 `test/` の行「自動テスト」）
  * `A1-1196` → 不足（34行「index.html・js/からは参照しない」。要旨の向き「test/ は js/ へ一方向に依存し、index.html・js/ は test/ を参照しない」のうち、書かれていない部分：test/ が js/ へ依存する側（test/ → js/ の一方向）。「中はjs/の構成に合わせる」は構成の話で、依存の向きではない。実コードは `js/`・`index.html`・`sprite-check.html` に `test/` を指すコードは0件で、書かれている側は成り立つ）
  * `02-005` → OK（51行「core/ は io/・edit/・palette/・wiring/・asset/ を import しない」。core の import は core と shapes だけ）
  * `10-025` → OK（53行「shapes/ は shapes/ 内だけを import する（core/ も import しない）」。ShapeFactory は core/ なので含まれる）
  * `17-044` → OK（場所違い）（57行は「check/ 内と io/SpriteSerializer だけ」まで。要旨の「SpriteCheckInspector から」は `js/io/SpriteSerializer.js:345`「呼び出し元: `FileContentReader`・確認用ページの`SpriteCheckInspector`」と `js/check/SpriteCheckInspector.js:5` にある。check/ から io/ への import は SpriteCheckInspector.js:5 の1本だけ）
  * `A1-1131` → OK（57行。実コードは check→io が SpriteSerializer の1本・check→check が2本。ただし 5章のとおり選んだJSの動的 import がある）
  * `17-002` → OK（57行「main.js・edit/・palette/・core/ の状態を持つモジュールを import せず、js/ の他のモジュール・index.html は check/ を import しない」。check/ の静的 import は上記3本のみ）
  * `A1-1133` → OK（57行。同上）
  * `A1-1197` → OK（49行「本線は main.js → edit/ → io/ → core/ → shapes/ の一方向」。main→edit 24・edit→io 9・io→core 6・core→shapes 6、逆向きは0）
  * `53-092` → OK（50行「js/ の他のフォルダは wiring/ を import しない」。wiring を import するのは main.js:63〜66・68 だけ）
  * `72-028` → OK（50行。同上）
  * `75-017` → OK（50行。同上）
  * `A1-1192` → OK（49行「main.js は加えて…wiring/ を import する」・50行「js/ の他のフォルダは wiring/ を import しない」で、wiring/ を使うのは main.js だけと読み取れる）
  * `A1-1198` → OK（49行・50行。wiring→palette 5・edit 2・core 25・asset/sprite 2、実コードと合う）
  * `14-555` → OK（51行「core/ は io/・edit/・…を import しない」）
  * `52-020` → OK（51行）
  * `A1-1199` → OK（51行）
  * `A1-1200` → OK（54行「io/ は edit/ を import しない」）
  * `A1-1203` → OK（56行「palette/ は何も import しない」。`js/palette/` の import・型参照とも0）
  * `A1-1204` → OK（56行・33行「何も import しない葉のモジュール」。`asset/sprite/` の import は0）
  * `A1-1205` → OK（57行「確認用ページ専用で、エディタ本体の依存の列とは独立」）
  * `A1-1206` → OK（49行「循環 import は無い」。静的 import の有向グラフに循環0）
  * `14-712` → OK（58〜61行「本線の列から外れる import は次の3種だけ」の3項目）
  * `14-735` → OK（58〜61行）
  * `14-755` → OK（58〜61行）
  * `A1-1208` → OK（58〜61行。edit→shapes・shapes 内・edit→core 以外に、本線・main.js・wiring・check の別の行で挙げる向き以外の import は無い）
  * `A1-1135` → OK（59行「`PathJoiner`・`EndpointSnapper`・`PathCornerEditor`・`PathVertexEditor`・`PathSplitEditor` だけ」。edit→shapes の静的 import 元はこの5ファイルのみ：EndpointSnapper.js:13・:25・:32、PathCornerEditor.js:7・:8、PathJoiner.js:5、PathSplitEditor.js:9、PathVertexEditor.js:7）
  * `A1-1209` → OK（59行。同上）
  * `A1-1212` → OK（60行「shapes/ 内：規則のファイルが図形クラス・ほかの規則のファイルを import する」。shapes→shapes 29本）
  * `A1-1164` → 不足（要件2。28行・61行「VectorModel・HistoryManager は注入で受け取る」・62行「1件の編集操作の手順・UIの手順がその規則を import する形だけ」。要旨の `EditRecorder`（`js/core/InputTracker.js:49` の typedef 名で、edit/ のコンストラクタが受け取る `editRecorder` の型）は相手 `A1-1220` の書いた先（61行）に無い。書かれていない部分：`EditRecorder` の名前。相手が一般則（VectorModel・HistoryManager・ShapeExtentReader）で名指ししていない名前なので `OK` にしない）
  * `A1-1220` → OK（場所違い）（61行は「17ファイルだけ。import するのは…規則のファイルのみ（VectorModel・HistoryManager は注入で受け取る）」まで。要旨の「ShapeExtentReader は注入で受け取る」は `js/edit/ShapeAlignEditor.js:28`「VectorModel・HistoryManager・ShapeExtentReaderはimportせず、インスタンスを注入で受け取る」にある。17ファイルは実コードの数と一致（edit→core の静的 import 元ファイル17））
  * `A1-1221` → OK（62行。edit→edit の6本はいずれも `*Editor`/`StyleEyedropper` が `*Rules` を import する形：PositionInputEditor.js:9、ShapeAlignEditor.js:5、ShapeOrderEditor.js:5、ShapeStyleEditor.js:6、StyleEyedropper.js:6、TransformInputEditor.js:15）
  * `45-007` → OK（63行「処理・レンダラー・小さな部品・状態を持つクラスが状態を持たない規則の関数を import する向き」）
  * `A1-1223` → OK（63行。core→core 90本は、規則への import・ShapeFactory への import（InputTracker・KeyboardShortcuts・ToolRules・VectorModel・ItemAttributeRules）・InputTracker→DragTracker・CanvasManager→CompoundPathRenderer・規則→規則のいずれか）
  * `A1-1228` → OK（63行「逆向き（規則が状態を持つクラスを import する）は無い」。規則の `*Rules.js` が VectorModel・InputTracker などを import するものは0）
  * `A1-1229` → 不足（64行「規則どうしの import は、使われる側が使う側を import しない一方向に限る」までで、要旨の理由「式・表・定義を1か所に保ち写さないためのもの」が資料に無い。一般形の記述はソースにも見つからず、個別の関数のコメントだけにある：`js/core/ScaleHandleRules.js:322`「同じtypedefを写さないのは、変換の形の定義が2か所になるため」、`js/core/RotationRules.js:169`「位置の求め方は…1か所（写さな…）」、`js/core/ReferencePointRules.js:2`「唯一の求め方」）
  * `A1-1232` → OK（64行「フォルダ・一覧の規則は段に分かれ、自分より前の段だけを import する（最前段は何も import しない ItemTreeRules）」。ItemTreeRules は import 0、GroupTreeRules→ItemTreeRules、ItemPlaceRules・ItemStateRules・CompoundPathRules・ItemRowRules が前の段を import、循環0）
  * `A1-1235` → OK（64行「フォルダ・一覧の規則以外の規則が import するのは、InputModes の値・ShapeFactory か、ほかの規則のファイルだけ」。要旨は「何も import しないか InputModes の値だけ」で、実コードには ScaleHandleRules→UnitSnapRules・RotationRules→ReferencePointRules などがあり要旨のほうが狭い。資料の文が実コードに合う。6章に挙げた）
  * `12-036` → OK（52行「例外は core/ShapeFactory と core/RotationRules の2ファイルだけ」）
  * `12-047` → OK（52行）
  * `43-026` → OK（52行）
  * `A1-1238` → OK（52行。静的 import 元は ShapeFactory.js:29〜33・RotationRules.js:8 の2ファイル。RotationRules の import は `applyAffineTransformToPoint` のみ）
  * `42-034` → OK（52行「JSDoc の import() 型参照で…指すのは core/ScaleHandleRules と core/RotationRules だけ」。実コードの該当は RotationRules.js:217・:242、ScaleHandleRules.js:324 のみ）
  * `A1-1240` → OK（52行。相違の印の行。実コードで確認：型参照はすべて `import('../shapes/ShapeGeometry.js').AffineTransform`（RotationRules.js:217・:242、ScaleHandleRules.js:324）、ほかの `core/` のファイルに `shapes/` への型参照は0。「実行時の依存は無く」が指す型参照の自体は実行時に影響しない。同じ行の直前の文のとおり RotationRules は別の記号を実行時にも import している。6章に挙げた）
  * `72-025` → OK（50行「wiring/ 内の import は `ItemListWiring → ItemListRowDrag` の1件だけ」。実コードは ItemListWiring.js:34 の1本のみ）
  * `75-014` → OK（50行）
  * `A1-1242` → 不足（50行「wiring/ 内の import は `ItemListWiring → ItemListRowDrag` の1件だけ」。要旨の括弧書き「ItemListRowDrag は ItemListWiring を import しない」は明示されていない。書かれていない部分：ItemListRowDrag が ItemListWiring を import しない旨（「1件だけ」から読み取れるだけで、書かれていない）。`A1-1243` の「core/DragTracker は wiring/ を import しない」は50行に明示があるので `OK` で、扱いが分かれる。実コードは ItemListRowDrag→ItemListWiring の import は0）
  * `72-022` → OK（50行「ItemListRowDrag の DragTracker と SidePanelWiring の DragTracker の2つだけ」。実コードの生成は ItemListRowDrag.js:41・SidePanelWiring.js:52 の2件）
  * `A1-1191` → OK（50行）
  * `A1-1243` → OK（50行「ほかは注入された部品のメソッドを呼ぶだけ。core/DragTracker は wiring/ を import しない」。core の import に wiring は0）
  * `14-018` → OK（55行は「edit/ が io/ を import するのは次の6ファイルだけ」と実コードの事実を書く。6ファイルは CanvasFileOperations・ShapeExtentReader・CanvasLibrary・ClipboardController・ShapeInserter・SnapshotAdapter で、実コードと一致。要旨の「DocumentSerializer のみ・例外は CanvasFileOperations だけ」は実コードと合わず（SpriteSerializer・CodeExporter・FileContentReader も import される）、資料の文のほうが合う。6章に挙げた）
  * `14-022` → OK（61行 `edit/ → core/` の項目）
  * `14-035` → OK（場所違い）（59行はファイル名と「他のクラスは import しない」まで。要旨の「状態を持たない規則の関数だけ」は `js/edit/PathVertexEditor.js:5`・`js/edit/PathCornerEditor.js:5`「`shapes/`（図形をまたぐ規則の関数）への下向きの依存のみ」にある。import の相手はすべて `*Rules.js`）
  * `14-069` → OK（61行「`edit/ → core/`：17ファイルだけ。import するのは `core/` の状態を持たない規則のファイルのみ」で、規則の関数だけを import する旨と、他のクラスは core/ を import しない旨（「17ファイルだけ」）が足りる。要旨の「例外はファイル名のみ」は個別の名前を書かない書き方の指示で、書く事実ではないと読んだ。6章に挙げた）
  * `14-070` → 不足（51行「core/ は io/・edit/・…を import しない」。要旨の括弧書き「VectorModel は StylePanelRules を知らない」は51行に無い。書かれていない部分：VectorModel が StylePanelRules を知らない旨。core→edit の import は0で、本体の「edit/ を import しない」は成り立つ）
  * `15-002` → OK（54行）
  * `16-003` → 不足（34行「index.html・js/からは参照しない」。要旨の「依存は test/ → js/ の一方向」のうち、書かれていない部分：test/ → js/ の側（test/ が js/ へ依存する旨）。向きの主張は両側が書かれて `OK` で、片側（js/ からは参照しない）だけなので `不足`）
  * `36-015` → OK（50行「wiring/ は core/・edit/・palette/ と asset/sprite/（ToolIconWiring だけ）を import する。io/ は import しない」。wiring→io は静的・型参照とも0、asset/sprite は ToolIconWiring.js:5・:6 のみ）
  * `36-017` → OK（50行）
  * `37-013` → OK（51行「core/ は…asset/ を import しない」・56行「asset/sprite/ は何も import しない」）
  * `39-009` → OK（50行「asset/sprite/（ToolIconWiring だけ）」）
  * `39-011` → OK（56行・33行「何も import しない葉」。51行で core が asset を import しない）
  * `39-013` → OK（50行）
  * `40-019` → OK（56行・33行）
  * `40-022` → 不足（要旨「core/・edit/・io/・palette/ は asset/ を import しない」のうち、core/ は51行、palette/ は56行「何も import しない」にあるが、edit/・io/ が asset/ を import しない旨が1章に無い。50行は「asset/sprite/（ToolIconWiring だけ）」と wiring の行に書くのみ。ソースにも `asset/` を指すコメントは ToolIconWiring.js の2行だけで、場所違いも無い。実コードは edit・io とも asset の import は0で、事実は成り立つ）
  * `41-017` → OK（49行）
  * `44-016` → OK（場所違い）（64行は「規則の関数が別の規則の関数を import する向き」と一般形だけで、`ReferencePointRules → ScaleHandleRules` の名前は無い。`js/core/ReferencePointRules.js:3`「（ScaleHandleRulesの名前と中心の式だけを使う）」・同 :5 の import にある）
  * `46-045` → OK（場所違い）（64行・61行は ItemTreeRules が最前段であることと edit→core の一般形まで。io/・edit/ からも使われる旨は `js/core/ItemTreeRules.js:4`「io/・edit/ が同じ計算を使え…」にある。実コードも io（DocumentSerializer.js:7・SpriteSerializer.js:6）・edit（GroupEditor.js:5 ほか）・core が import している）
  * `47-046` → OK（64行「ShapeFactory を import する規則は ToolRules（SHAPE_TYPES）と ItemAttributeRules で、後者は ItemTreeRules も import する」。実コードと一致）
  * `62-024` → 不足（61行は「17ファイルだけ」と書き、個別の名前は書かない。要旨の「GroupEditor・ShapeOrderEditor が例外にある」のうち、書かれていない部分：この2ファイルの名前。記録は「書かなかった（理由：個別の名前は17ファイルに含まれる）」だが、理由の根拠は import 文（GroupEditor.js:5〜10・ShapeOrderEditor.js:6〜8）だけで、要旨の事実を述べるコメントではない。コメントも探した（`grep -nE "GroupEditor|ShapeOrderEditor" js/edit/*.js js/core/*.js`）：GroupEditor.js:3「入れ子の計算は`core/`の規則へ委ね」は core/ の規則に頼る旨だが名指しではなく、ShapeOrderEditor.js:2〜3 は edit/ 内の `ShapeOrderRules` だけを挙げ、core/ には触れない）
  * `72-024` → 不足（50行「wiring/ 内の import は `ItemListWiring → ItemListRowDrag` の1件だけ」。要旨の「`ItemListWiring`・`DisplayWiring` は互いに import しない」のうち、書かれていない部分：`DisplayWiring` の名前と、互いに import しない旨（明示されていない。「1件だけ」から読み取れるだけ）。実コードは DisplayWiring の wiring→wiring が0）
* **推測・所見**:
  * `A1-1229` の理由の部分は、資料から外した記述がソースの個別の関数のコメントにだけ残っている形。直す案：64行の「一方向に限る」の後に「（式・表・定義を1か所に保ち写さないため）」を足す。または ReferencePointRules / ScaleHandleRules のどちらかの先頭に規則どうしの import の理由を1文置き、資料はそのままにする。
  * `40-022` の直し案：56行を「`palette/`・`asset/sprite/` は何も import しない」とし、1章の末尾に「`edit/`・`io/` は `asset/` を import しない」を足す。または50行の「（`ToolIconWiring` だけ）」を「`asset/sprite/` を import するのは `ToolIconWiring` だけ」に書き直し、wiring 以外が import しないと読めるようにする（変更が小さい）。
* **判定ごとの件数**:
  * `OK` 66／`OK（場所違い）` 6（`A1-1130`・`17-044`・`A1-1220`・`14-035`・`44-016`・`46-045`）／`OK（書かない理由が成り立つ）` 1（`A1-1001`）／`不足` 12（`A1-1176`・`A1-1115`・`A1-1189`・`A1-1196`・`A1-1164`・`14-070`・`A1-1242`・`62-024`・`72-024`・`16-003`・`A1-1229`・`40-022`）／`相違` 1（`A1-1070`）／`欠落` 0／`経緯` 0／`記録なし` 0。合計 66+6+1+12+1 = 86（一覧の番号の数と一致）。

### タスク3: 要件1・2 照合（資料 2章の導入と、元の資料の本体の1章・2章にあった概念）
* **調査内容**:
    * `task3_ids.md` の56個（要件1 24・要件2 32）をすべて判定した。`PROJECT_ARCHITECTURE.md` の2章（72〜77行）と、記録の書いた先・理由に挙がった持ち主のソース（`index.html` の `<style>` 冒頭、`js/core/ReferencePointRules.js`・`GroupTreeRules.js`・`VectorModel.js`・`ItemStateRules.js`・`ItemAttributeRules.js`・`CompoundPathRules.js`・`InsertTargetRules.js`・`TransformInputSettings.js`・`ViewTransform.js`・`ViewFitRules.js`、`js/shapes/ShapeGeometry.js`、`js/io/DocumentSerializer.js`・`SpriteSerializer.js`・`CodeExporter.js`・`FileContentReader.js`・`DocumentFileIO.js`、`js/edit/CanvasFileOperations.js`・`ItemStateEditor.js`・`ShapeStyleEditor.js`・`StylePanelRules.js`）を実際に開いた。`VectorModel.js`（大きいファイル）は `Grep` で当たりを付けて該当の関数・型の周りだけを開いた。
    * 記録が「2章に挙げない（持ち主のコメントにある…）」の行は、理由に挙がった持ち主の関数・型のコメントに要旨の事実があるかを開いて確かめた（あれば `OK（書かない理由が成り立つ）`）。
    * `57-005` は表で `相違` の印の行（5章に記載なし）。実コードと直接照らした（`\.shape\.id\b` を `js/` に対して Grep：18件。`itemIdOf` を `js/` に対して Grep：37件・12ファイル）。`A1-1257`（`保留`・要件2・相手 `A2-079`）を含む。
    * 要旨の語句と言い換えの Grep（使った式。件数は表示された行数）：
        * `唯一|:root|--toolbar-height|--item-list-width|--left-toolbar-width`（`index.html`：20件以上、先頭の40件を確認）
        * `唯一|1か所|のみ|だけ|閉じ`（`ReferencePointRules.js`：4件）／`唯一|ここだけ`（`ShapeGeometry.js`：5件）／`itemIdOf|唯一`（`GroupTreeRules.js`：7件）
        * `ItemStateRules.*(だけ|のみ|ここ)|(visible|locked|表示・ロック).*(だけ|のみ).*読`（`js/` 全体：10件）／`ItemStateRules|SoloVisibilityRules|\.locked|\.visible`（`js/edit/`：4件）／`表示・ロック|表示とロック|ロックの規則|表示の規則`（`js/edit/`：9件）
        * `\.(visible|locked)\b`（`ItemStateRules.js` を除く `js/`：19件）／`\.compound\b|compound ===|compound:`（`js/`：先頭の40件を確認）
        * `共通プロパティ`（`js/edit/`：7件）／`唯一|だけ|のみ|1か所`（`ItemStateRules.js`：5件ほか）
        * `ワールド座標(で|に)(ある|統一)|すべてワールド|オフセットは渡|ビュー(変換)?.{0,10}(知らない|含まない|関与)|倍率.{0,20}(知らない|渡されない)`（`js/`：10件）／`ワールド座標.{0,30}(オフセット|ビュー変換)|表示専用|ビュー変換.{0,20}(含まれ|図形データ)|パン・ズーム.{0,30}(書き換|変わ)`（`js/`：10件）／`パン・ズーム|ズーム・パン|パンやズーム`（`js/`：12件）／`書き換わ|書き換え|表示専用|図形データ`（`ViewTransform.js`：1件）
        * `選択(状態|集合).{0,30}(持たない|持ち主|写し|保持)`（`js/`：10件）／`選択集合の写し|写しを持たない|写し`（`js/wiring/`：0件）／`InputTracker|頂点の選択.{0,30}(持ち主|だけ|呼ぶ)|setSelectedVertices|clearSelectedVertices`（`VectorModel.js`：12件）
        * `(描き込む先).{0,40}(唯一|だけが決|ここだけ|1か所|のみ)|InsertTargetRules.{0,40}(だけ|のみ|唯一)`（`js/`：4件）／`基準点が今どれか|持ち主はTransformInputSettings`（`js/`：1件）
        * `ゲーム|エンジン.{0,20}(import|読み込|描)|import.{0,10}して`（`CodeExporter.js`：3件）／`ゲーム|エンジン本体`（`SpriteSerializer.js`：1件）／`formatVersion|source\.version|作業データの版`（`DocumentSerializer.js`：0件）
        * `deserializeFromText|FileContentReader`（`js/`：`FileContentReader.js` を除いて 9件）／`拡張子|MIME|ファイル名`（`CanvasFileOperations.js`・`DocumentFileIO.js`：先頭の25件ほか）／`applyAffineTransformToPoint`（`js/`：テストを除いて 20件）／`offsetX|\.scale\b|getOffset|getScale`（`ViewTransform.js` を除く `js/`：先頭の40件を確認）
* **事実（実コードの記述）**:
    * 2章（`PROJECT_ARCHITECTURE.md`）に挙がっている行は、72行「画面の配置の値（領域の寸法・幅・高さ） → `index.html` の `:root`・`body` のカスタムプロパティだけ」、73行「作業データの形式とその版 → `js/io/DocumentSerializer.js` だけ」、74行「スプライトデータ形式の識別子とその版 → `js/io/SpriteSerializer.js` だけ」。69行の導入に、置き場が1つしか考えられないものの例として「スクリーン座標とワールド座標の変換式、アフィン変換の式など」がある。
    * `index.html:18` の `<style>` 冒頭のコメントに「画面の領域の寸法の唯一の定義箇所」、`:23`（`--toolbar-height: 80px`）・`:24`（`--left-toolbar-width: 44px`、「唯一の定義箇所」）・`:26`（`--ruler-size: 20px`、「唯一の定義箇所」）・`:27`（`--item-list-width: 240px`、「唯一の定義箇所」）。`body` には `:42〜49` の派生の値（`--canvas-area-left` など）がある。
    * 判定（番号ごとに1行）：
    * `01-010` → OK（2章72行「領域の寸法…`:root`・`body` のカスタムプロパティだけ」。`index.html:18` の「画面の領域の寸法の唯一の定義箇所」と `:26` の定規の太さ「唯一の定義箇所」。要旨の事実はすべてある）
    * `A1-031` → OK（2章72行「画面の配置の値（領域の寸法・幅・高さ） → `index.html` の `:root`・`body` のカスタムプロパティだけ」。持ち主の `index.html:18` に「唯一の定義箇所」）
    * `A1-228` → OK（2章72行の「領域の寸法・幅・高さ」の「高さ」と `index.html:18`・`:23` の `--toolbar-height: 80px`「上端の2行の高さ」。相手の行 `A1-031` の書いた先に、上端の2行の高さが `:root` のカスタムプロパティに含まれる事実がある）
    * `A1-229` → OK（2章72行と `index.html:27` の `--item-list-width: 240px`「右のパネルの列の幅…唯一の定義箇所」）
    * `A1-230` → OK（2章72行と `index.html:24` の `--left-toolbar-width: 44px`「左のツールバーの幅…唯一の定義箇所」）
    * `A3-503` → OK（2章72行「`index.html` の `:root`・`body`…だけ」。持ち主が `index.html` の1か所である事実が書かれている）
    * `44-004` → OK（相手 `A1-231` の書いた先 `js/core/ReferencePointRules.js:9`「基準点の名前の唯一の定義」。`:10` に `index.html` の `data-reference-point` との二重定義と、そろえる指示もある）
    * `A1-231` → OK（書かない理由が成り立つ）（`js/core/ReferencePointRules.js:2`（責務）・`:9`（`REFERENCE_POINT` の JSDoc「基準点の名前の唯一の定義」）・`:4`（基準点を足す・名前を変えるときの同時に直す箇所）。基準点が9か所である事実も `:11` にある）
    * `A1-180` → OK（場所違い）（持ち主の `js/shapes/ShapeGeometry.js:282`「変換の式の唯一の箇所」と `:3` には、`core/RotationRules` が使う事実は無い（`Grep` `唯一|ここだけ|だけ|のみ|1か所` で `:3`・`:99`・`:122`・`:225`・`:282` を確認）。その事実は `js/core/RotationRules.js:240`「点の写しは `applyAffineTransformToPoint`」・`:249`・`:251`（回している間の外枠の点）にある。2章69行の導入が、アフィン変換の式を「置き場が1つしか考えられないもの」の例に挙げている）
    * `57-005` → 相違（`相違` の印の行。`js/core/GroupTreeRules.js:11` の `itemIdOf` の JSDoc は「種類で分ける唯一の箇所」と要旨の事実を書いているが、実コードには種類で id を分ける式がほかにもある：`js/core/VectorModel.js:1017`（`item.kind === ITEM_KIND.GROUP ? item.id : item.shape.id`。同じファイルの `:11` で `itemIdOf` を import している）、`js/core/ItemAttributeRules.js:141`（`applyItemRename` 内。`:127` に自前で探す理由の記述あり）、`js/core/GroupSelectionRules.js:72〜77`（`collectShapeIdsByGroup` 内）。5章に書く）
    * `A1-1037` → 相違（書いた先 `js/core/GroupTreeRules.js:11` の「種類で分ける唯一の箇所」が、上の `57-005` と同じ実コードと食い違う。「`itemIdOf` を定義するのは `GroupTreeRules` だけ」の部分は `:15` のとおり成り立つ。5章に書く）
    * `A1-1048` → OK（書かない理由が成り立つ）（`js/core/VectorModel.js:92`「`#items` だけが状態」・`:93〜101`（選択集合・選んでいるフォルダ・折りたたみ・描き込む先を保持）・`:102`（代入はコンストラクタと `#applyState` だけ。決まり方は `InsertTargetRules` へ委譲）・`:95`（計算は規則へ委譲）・`:1258`「入れ子を新しい形へ動かす唯一の公開操作」）
    * `A2-004` → OK（書かない理由が成り立つ）（`js/core/VectorModel.js:104`「共通プロパティの `strokeColor`・`strokeWidth`・`fillColor` の3つだけを書く」・`:64〜68`（`SHAPE_STYLE_KEYS`）・`:752〜756`（`updateShapeStyles` の JSDoc）・`:700`（`startDraft` が直前に使った値を作成中の図形へ当てる）。読む側は `js/edit/ShapeStyleEditor.js:41`「共通プロパティのスタイル3つは読むが…」・`js/edit/StylePanelRules.js:131`・`:191`「読むのは図形の共通プロパティ…だけ」）
    * `A2-053` → OK（書かない理由が成り立つ）（`js/core/VectorModel.js:92`「`#items` だけが状態。平らな図形の配列は毎回求める」・`:240`（`#shapes` の「毎回求める（キャッシュしない）」）・`:273`（`getShapes` の「正本は `#items`」））
    * `47-009` → 不足（相手 `A2-069` の書いた先 `js/core/ItemAttributeRules.js:72〜79`（`resolveItems` の JSDoc：名前を整える手順(1)・自動の名前の番号の数え方(2)(4)）と `:2`（責務：名前の整え方・自動の名前の番号）に、名前の整え・自動の名前の番号の規則はある。書かれていない部分＝「`resolveItems` の1か所」という限定（`:2`・`:72〜79` に「1か所」「ここだけ」「唯一」またはその言い換えが無い。`Grep` `唯一|1か所|ここだけ|だけ` で `:4`（表示・ロックの読み手）などは出るが、自動の名前の番号の限定は無い））
    * `A2-069` → 不足（書かない理由に挙げた持ち主 `js/core/ItemAttributeRules.js:72〜79` の `resolveItems` の JSDoc と `:2` の責務に、名前の整え・自動の名前の番号の規則はあるが、書かれていない部分＝「`resolveItems` の1か所」という限定。`countName`・`labelOf` は同ファイルの非公開関数だが、そのことも書かれていない）
    * `03-018` → OK（場所違い）（相手 `A2-079` の書いた先 `js/core/ItemStateRules.js:34`「上のフォルダから受け継ぐ計算と「変えられるか」の判定はここだけで行う」。要旨の「…を除く」の部分は `js/core/ItemAttributeRules.js:4`「表示・ロックの値は、不備の補いと DocumentSerializer（書く・読む）のほかは ItemStateRules だけが読み」にある）
    * `46-032` → OK（`js/core/ItemStateRules.js:2`（責務：表示・ロックの規則）・`:34`（判定はここだけ））
    * `47-004` → OK（場所違い）（`js/core/ItemStateRules.js:2`（責務：…変えられるかの判定・値を変えた入れ子の計算）。「`ItemAttributeRules` は不備を補うだけ」は `js/core/ItemAttributeRules.js:4`「ここは値の意味・効かせ方を持たない」）
    * `47-038` → OK（場所違い）（`js/core/ItemAttributeRules.js:4`「不備の補いと DocumentSerializer（書く・読む）のほかは ItemStateRules だけが読み」）
    * `63-012` → OK（場所違い）（`js/core/ItemAttributeRules.js:4`。`js/core/ItemStateRules.js:34` に「判定はここだけ」。`DocumentSerializer` が読み書きする事実は `js/io/DocumentSerializer.js:456〜457`・`:507〜508` の実処理と `ItemAttributeRules.js:4`）
    * `A1-1040` → OK（場所違い）（`js/core/ItemAttributeRules.js:4`。例外の2者は `:97〜101`（不備の補い）と `DocumentSerializer.js:456〜457`（読み書き）で、コードと合う）
    * `A1-1257` → 不足（相手 `A2-079` の書いた先（`js/core/ItemStateRules.js` の先頭・`listItemStates`）に、「`ItemStateEditor` 以外の `edit/` の編集操作は表示・ロックの規則を知らない」の記述が無い。見つけた近い記述：`js/edit/ItemStateEditor.js:12`「importは `core/` の `ItemStateRules`・`SoloVisibilityRules` のみ（`edit/` 内の例外…）」、`js/edit/PathSplitEditor.js:3`「表示とロックの値を持たない」、`js/edit/ShapeOrderEditor.js:16`、`js/edit/EndpointSnapper.js:42`・`NudgeEditor.js:21`・`PathJoiner.js:27`（`model.getEditableShapes()` などの照会だけを使う）。実コードの事実：`js/edit/` で `ItemStateRules` を import するのは `ItemStateEditor.js:5` だけ。書かれていない部分＝「`edit/` のほかの編集操作は `ItemStateRules` を import せず、`VectorModel` の照会で変えられる図形を得る」という全体の一文）
    * `A1-136` → OK（場所違い）（`js/core/ItemAttributeRules.js:4`。`js/core/ItemStateRules.js:34`）
    * `A2-079` → OK（場所違い）（持ち主 `js/core/ItemStateRules.js:2`（責務）・`:34`（`listItemStates` の JSDoc「受け継ぐ計算と変えられるかの判定はここだけで行う」）には、「値を読むのは…だけ」と除く2者（不備の補い・`DocumentSerializer`）の文が無い。その明記は `js/core/ItemAttributeRules.js:4` にある。実コードの確認：`\.(visible|locked)\b` の読み書き19件は `ItemAttributeRules`・`DocumentSerializer`・`ItemStateRules` の状態を写す `ItemRowRules`・`SoloVisibilityRules`・`ItemListPanel`（行の値）だけで、表示・ロックの判定を自前で行う箇所は無い）
    * `63-028` → OK（`js/core/ItemStateRules.js:34`「上のフォルダから受け継ぐ計算と「変えられるか」の判定はここだけで行う」）
    * `A2-081` → OK（書かない理由が成り立つ）（`js/core/ItemStateRules.js:34`。`:35〜37` に1か所に置く理由もある）
    * `A2-088` → OK（書かない理由が成り立つ）（`js/core/VectorModel.js:332`「アイテムの表示・ロックの値を変える唯一の公開操作」）
    * `A2-095` → OK（書かない理由が成り立つ）（`js/core/VectorModel.js:1258`「入れ子を新しい形へ動かす唯一の公開操作（まとめる・解除・フォルダの削除・フォルダの中での並べ替え・空のフォルダの追加・行のドラッグでの移動（フォルダへの出し入れ））」・`:1270`（`ShapeOrderEditor.moveTo`））
    * `03-130` → OK（場所違い）（相手 `A2-104` の書いた先は `#nextId` の JSDoc（`js/core/VectorModel.js:198〜206`）。「id 形式の知識は本ファイル内に閉じる」は同ファイルの `ID_PREFIX` の JSDoc `:72`）
    * `A2-104` → OK（書かない理由が成り立つ）（`js/core/VectorModel.js:78〜79`（`group-<連番>`・図形と同じカウンタ）・`:198〜200`（図形・フォルダ共通で `#issueId()` が採番）・`:1362〜1363`（`#issueId`）・`:1063`（採番したidは過去のidとも衝突しない））
    * `15-099` → OK（`js/core/CompoundPathRules.js:49〜50`「`compound` の値を意味として読むのはここだけ（作業データの読み書きをする `DocumentSerializer` と、不備の補いをする `ItemAttributeRules` を除く）」）
    * `46-009` → OK（`js/core/CompoundPathRules.js:49〜50`）
    * `47-026` → OK（`js/core/CompoundPathRules.js:49〜50`・`:62`。`ItemAttributeRules` は `:108〜109` で不備の補いだけ）
    * `69-013` → OK（`js/core/CompoundPathRules.js:49〜50`）
    * `69-015` → OK（`js/core/CompoundPathRules.js:62`「`compound` のキーを書くのはここだけ（作業データの読み書きをする `DocumentSerializer` を除く）」）
    * `A2-112` → OK（書かない理由が成り立つ）（`js/core/CompoundPathRules.js:49〜50`・`:62`。実コードで `compound` を読む・書くのは `CompoundPathRules.js:55`・`:79〜81`、`ItemAttributeRules.js:108〜109`、`DocumentSerializer.js:210`・`:376`・`:462〜463`・`:510`。値を行へ写す `ItemRowRules.js:103` は `isCompoundGroup` 経由）
    * `A2-501` → OK（2章73行「作業データの形式とその版 → `js/io/DocumentSerializer.js` だけ」。持ち主の `js/io/DocumentSerializer.js:2〜3`（作業データ形式（版番号付きJSON表現）のシリアライズ・デシリアライズと旧版からのマイグレーション）・`:17`（`CURRENT_DOCUMENT_VERSION`「現行版の唯一の定義箇所」）・`:188`（`MIGRATIONS` の足し方））
    * `A2-562` → 不足（2章74行は「スプライトデータ形式の識別子とその版 → `SpriteSerializer.js` だけ」。形式・版は `js/io/SpriteSerializer.js:2`（責務：スプライトデータ形式（書き出し形式）の定義と判別（識別子・版））・`:16〜17`、JS のテキストは `js/io/CodeExporter.js:2`（責務：スプライトJS（ESモジュール）のテキストの形）に書かれている。書かれていない部分＝「ゲームが `import` して描けるようにしたもの」という文（`SpriteSerializer.js:64` は「エンジン本体は既定のexportの `draw(ctx)` だけを使う」で、`import` して描けるという位置づけの文ではない。`CodeExporter.js:2` は「ESモジュール」と形を述べるだけ））
    * `A2-626` → OK（2章73行・74行の版の持ち主が別々。`js/io/SpriteSerializer.js:16〜17`（`SPRITE_FORMAT_VERSION`「作業データの版とは別」）・`:23`（作業データの版（`source.version`。`DocumentSerializer`）だけが上がる変更では本版を上げない）。`source.version` は `DocumentSerializer.js:262` の `version: CURRENT_DOCUMENT_VERSION`）
    * `A2-640` → OK（書かない理由が成り立つ）（`js/io/FileContentReader.js:2〜3`（責務：選ばれたファイルの中身を判別し…読み込みの入口）・`:11`（クラスの JSDoc「…から図形を復元する入口」）・`:40〜41`（スプライトの識別子・版は `SpriteSerializer`、JS の形は `CodeExporter`…だけが知る）・`js/edit/CanvasFileOperations.js:88`「スプライトの判別・`source` の取り出し…も `FileContentReader` に任せる。本クラスはスプライト形式を知らない」。`deserializeFromText` の呼び出し元は `CanvasFileOperations.js:342` だけ）
    * `A2-1001` → OK（書かない理由が成り立つ）（`js/io/DocumentFileIO.js:62`「ファイル名の規則は本クラスが唯一の定義箇所」・`:60〜63`（拡張子・MIMEタイプ）・`js/edit/CanvasFileOperations.js:53`「名前は開いているキャンバスの名前。拡張子・MIMEタイプ・ファイル名の規則は `fileIO` が持つ」）
    * `05-002` → OK（相手 `A2-1020` の書いた先 `js/core/ViewTransform.js:15`「スクリーン⇔ワールドの変換式は本クラスにのみ実装し、他ファイルに重複させない」）
    * `25-007` → OK（場所違い）（`js/core/ViewFitRules.js:24`「スクリーン⇔ワールドの変換の関数はここに書かない」・`:23`（`ViewTransform` の変換の定義を変えるときはオフセットの式も合わせる）・`js/core/ViewTransform.js:15`）
    * `A2-1020` → 不足（相手でなく本人。書いた先 `js/core/ViewTransform.js` のクラスの JSDoc（`:7〜17`）と先頭（`:1〜4`）に、「図形の座標はワールド座標」（`:12`「図形データ（VectorModel・shapes/）が保持する座標」）・「`ViewTransform` が表示倍率・オフセットを保持する」（`:2`）はあるが、「ビュー変換は図形データに含まれず表示専用」「パン・ズームで図形データは書き換わらない」は無い。「座標はすべてワールド座標」は各図形クラスの先頭にある（`js/shapes/Rect.js:18`・`Line.js:17`・`Ellipse.js:51`・`Curve.js:26`・`Path.js:161`）。`js/core/DisplayState.js:3` に「表示専用の状態。ViewTransform と同じ位置づけ」とあるが、`ViewTransform` 側ではない）
    * `06-145` → 不足（相手 `A2-1021` の書いた先 `js/core/VectorModel.js:3`「頂点の選択…も保持する」・`:190〜196`（`#selectedVertices`）・`:545`・`:569`（`setSelectedVertices`・`clearSelectedVertices`）に、頂点の選択の持ち主が `VectorModel` である事実はある。書かれていない部分＝「`InputTracker` は頂点の選択の状態を持たない」。`js/core/InputTracker.js:232〜234`・`:1980` は、頂点の選択の次の状態の決定・判定を持たず規則へ渡す／受け渡しのみ、という文で、状態そのものを持たないとは書いていない。`InputTracker.js:2〜4` の責務にも無い）
    * `50-011` → OK（場所違い）（`js/core/VectorModel.js:93`（選択集合を保持）・`:1376`「一覧は選択集合の写しを持たない約束」。`js/palette/ItemListPanel.js:104` にも「選択集合の写しを持たない」）
    * `53-070` → OK（場所違い）（`js/core/VectorModel.js:93`・`:1376`。`js/palette/ItemListPanel.js:104`）
    * `A2-1021` → OK（書かない理由が成り立つ）（`js/core/VectorModel.js:2〜3`（責務に選択集合を含む状態管理）・`:93`・`:1373`（選択集合への唯一の書き込み口））
    * `A3-4708` → OK（場所違い）（`js/core/VectorModel.js:1376`「一覧は選択集合の写しを持たない約束」・`:93`・`:1373`。`js/palette/ItemListPanel.js:104`）
    * `44-019` → OK（相手 `A2-1067` の書いた先 `js/core/TransformInputSettings.js:2`（責務：変形の数値入力の設定（基準点・縦横比の鍵）の保持）。`js/core/ReferencePointRules.js:3` にも「基準点が今どれか（持ち主は TransformInputSettings）」）
    * `A2-1067` → OK（書かない理由が成り立つ）（`js/core/TransformInputSettings.js:2`・`:10〜12`（`referencePoint`・`aspectLocked`）・`:16〜18`（VectorModel に持たせない・初期値は中心・鍵は外れている）・`:26`・`:32`）
    * `03-051` → 不足（相手 `A2-1075` の書いた先 `js/core/InsertTargetRules.js:2`（責務：描き込む先の決まり方…）・`js/core/VectorModel.js:101〜102`（描き込む先の決まり方は `InsertTargetRules` へ委譲）に、決まり方を `InsertTargetRules` が担う事実はある。書かれていない部分＝「`resolveNextInsertTarget` が唯一の定義箇所」という限定（`InsertTargetRules.js` に `唯一|1か所|だけ|のみ` を Grep：`:3` の import の列挙の「のみ」だけで、決まり方の限定は無い。`VectorModel.js:101` の「唯一」は `#insertTarget` の持ち主についての文）。`54-021` と同じ関数 `:74〜78` の JSDoc にも無い）
    * `54-021` → 不足（相手 `A2-1075` の書いた先 `js/core/InsertTargetRules.js:2〜3`（責務と「状態を持たず」）・`js/core/VectorModel.js:101〜102`（持ち主であり決まり方は `InsertTargetRules` へ委譲）には、「VectorModel は規則を知らず持ち主であるだけ」の趣旨はある。書かれていない部分＝「決まり方の唯一の定義箇所にするため、状態を持たない関数として置いた」という置き場の理由（`InsertTargetRules.js:4` の「…このファイルに置く」は貼り付け・複製の入る場所の理由で別の事実）。探し方：`(描き込む先).{0,40}(唯一|だけが決|ここだけ|1か所|のみ)` 等を `js/` に Grep してもこの理由の文は無かった）
    * `A2-1075` → 不足（書かない理由「決まり方は `InsertTargetRules.resolveNextInsertTarget` の1か所」の根拠の持ち主：`js/core/VectorModel.js:101`「描き込む先（`#insertTarget`。場所（`{ kind: 'above'|'inside'|'bottom', id }`）または null…）の唯一の持ち主」・`:102`（決まり方は `InsertTargetRules` へ委譲）・`js/core/InsertTargetRules.js:2`・`:15`（`above`・`inside`・`bottom` のいずれか）・`:74〜78`（`resolveNextInsertTarget`）に、持ち主・委譲・場所の形はあるが、書かれていない部分＝決まり方が「1か所」（`InsertTargetRules.resolveNextInsertTarget` だけ）という限定。書かない理由が成り立たず、一部だけが書かれているので `不足`）
    * `A2-1099` → OK（書かない理由が成り立つ）（`js/core/VectorModel.js:2`（責務に「新しく描く図形のスタイル（直前に使った値）」の状態管理）・`:98`（クラスの JSDoc「新しく描く図形のスタイル（直前に使った値）も保持する」））
* **推測・所見**:
    * 事実：`A2-079` 系（表示・ロックの値を読むのは `ItemStateRules` だけ）の「…を除く」の2者は、`ItemStateRules.js` 側ではなく `ItemAttributeRules.js:4` に書かれている。`ItemStateRules.js` を開いた読み手には除く2者が見えない。推測：行き先として `ItemStateRules.js:34` の近くに一文足すと、`A2-079` 系（11個）が持ち主側だけで読める。
    * 事実：`A1-1257`・`A2-1020`・`54-021`・`03-051`・`A2-1075`・`47-009`・`A2-069`・`A2-562`・`06-145` は上の判定の `不足` の部分が直しの対象。`03-051`・`A2-1075` は「唯一」「1か所」の限定が `InsertTargetRules.js` にも `VectorModel.js:101〜102` にも無い（推測：`InsertTargetRules.js` の先頭か `resolveNextInsertTarget` の JSDoc に「描き込む先の決まり方はここだけ」と足す）。`47-009`・`A2-069` は `ItemAttributeRules.js:72〜79` の `resolveItems` に「自動の名前の付け方はここだけ」の限定が無い。`A2-562` は「ゲームが `import` して描けるようにしたもの」の文が `SpriteSerializer.js`・`CodeExporter.js` に無い。`06-145` は `InputTracker` が頂点の選択の状態を持たない旨の文が無い。
* **判定ごとの件数**:
    * `OK`：18（`01-010`・`A1-031`・`A1-228`・`A1-229`・`A1-230`・`A3-503`・`44-004`・`46-032`・`63-028`・`15-099`・`46-009`・`47-026`・`69-013`・`69-015`・`A2-501`・`A2-626`・`05-002`・`44-019`）
    * `OK（場所違い）`：13（`03-018`・`47-004`・`47-038`・`63-012`・`A1-1040`・`A1-136`・`03-130`・`25-007`・`50-011`・`53-070`・`A3-4708`・`A1-180`・`A2-079`）
    * `OK（書かない理由が成り立つ）`：14（`A1-231`・`A1-1048`・`A2-004`・`A2-053`・`A2-081`・`A2-088`・`A2-095`・`A2-104`・`A2-112`・`A2-640`・`A2-1001`・`A2-1021`・`A2-1067`・`A2-1099`）
    * `不足`：9（`A1-1257`・`A2-1020`・`54-021`・`03-051`・`A2-1075`・`47-009`・`A2-069`・`A2-562`・`06-145`）
    * `欠落`：0
    * `経緯`：0
    * `相違`：2（`57-005`・`A1-1037`）
    * `記録なし・…`：0
    * 合計：18＋13＋14＋9＋0＋0＋2＋0＝56（一覧の番号の数56と一致）

### タスク4: 要件1・2 照合（資料 2章の、元の資料の本体の3章・分冊にあった概念）
* **調査内容**:
  * 番号の一覧 `task4_ids.md` の56個（要件1 39・要件2 17）を、記録の書いた先のファイル（`js/main.js`・`js/core/HistoryManager.js`・`js/core/VectorModel.js`・`js/edit/ShapeStyleEditor.js`・`index.html`・`js/core/UnitSnapRules.js`・`UnitSnapSettings.js`・`InputTracker.js`・`ScaleHandleRules.js`・`RotationRules.js`・`ReferencePointRules.js`・`TransformInputSettings.js`・`SidePanelLayoutRules.js`・`MenuItemRules.js`・`ShapeFactory.js`・`shapes/*.js`・`io/DocumentSerializer.js`・`CanvasStorage.js`・`SpriteSerializer.js`・`DrawElementReader.js`・`core/GridSpacingRules.js`・`StatusReadoutRules.js`・`InsertTargetRules.js`・`GroupSelectionRules.js`・`GroupCollapseRules.js`・`edit/TransformInputRules.js`・`edit/ShapeExtentReader.js`・`edit/SnapshotAdapter.js`、資料 `PROJECT_ARCHITECTURE.md` 2章 72〜77行）を実際に開いて照合した。記録が「2章に挙げない（持ち主のコメントにある…）」の行は、挙げられた持ち主のコメントを開いて、要旨の事実があるかを確かめた。2章の行（A3-002・A3-1690・A3-6020・01-011・02-756・02-722）は資料2章の72〜77行も開いた。
  * 要件2（17個）は、消した行の要旨で判定した（相手の行の判定とは別）。
  * 使った検索式（`Grep`。件数は出力の行数。対象は `js/` 以下）：
    * 再描画・同期系：`再描画トリガー|renderCurrentState|機能専用|既存の経路|onChange.*経路`（main.js 内 21件）、`beginEdit|commitEdit|記録する|onChange`（HistoryManager 内 15件）、`updateNewShapeStyle|新しく描く|直前に使った`（js/ 内 40件超）。
    * 画面の配置の値系：`唯一の定義|--toolbar-height|寸法の数値|写して作らない|実測`（index.html 内 14件）、`読み込み中|loading|var\(--canvas-area|追従`（index.html 内 17件）、`40px|半分`（index.html 内 3件）、`寸法の数値|数値（px）|pxの数値|px.*持たない|DOMの実測|実測`（js/ 内 40件超）。
    * 丸め・スナップ系：`丸め|スナップ`（UnitSnapRules 内）、`スナップの丸め|丸めを当てる|丸めは|丸めを知らない`（js/ 内 7件）、`丸め|スナップ`（VectorModel 内 4件）、`丸め`（shapes/ 内 10件）、`UnitSnapSettings|単位の値|刻みの値|10|UNIT_SNAP`（UnitSnapRules 内 0件）、`UNIT_SNAP_STEPS|唯一の定義`（UnitSnapSettings 内 3件）。
    * Ctrl系：`hasCtrlModifier`（js/ 内 約30件）、`hasCtrl|Ctrl|⌘`（CanvasCursorTracker 内 12件）、`hasCtrlModifier|isCtrl`（main.js 内 3件）。
    * 外枠系：`computeShapesBounds|computeShapesGeometryBounds|線を含`（SpriteSerializer 内 7件）、`computeShapesBounds`（js/ 内 17件）、`ステータスバー|整列|分布|2通り|正本`（SpriteSerializer 内 0件）、`線を含む外枠|線を含まない外枠`（js/ 内 25件）、`collectFrameCorners|computeFrameCenter|唯一`（ScaleHandleRules 内 14件）、`collectFrameCorners|computeFrameCenter|resolveReferencePointPosition|toRotationTransform`（ScaleHandleRules 以外 28件）、`/ 2`（Rotation・ReferencePoint・ScaleHandle 内 5件）、`center|中心`（ReferencePointRules 内 12件）、`toScaleTransform`（js/ 内 9件）、`変換を組み立て|変換の式|アフィン変換を組み立`（js/ 内 6件）。
    * 画面・メニュー系：`MENU_DEFINITIONS|resolveMenuItemStates`（MenuItemRules 内 6件）、`canDeleteSelection`（InputTracker 内 9件）。
    * 図形・種別系：`SHAPE_REGISTRY|SHAPE_TYPES|正本`（ShapeFactory 内 15件）、`isFillable`（js/ 内 40件超。shapes/ の定義は Curve・Ellipse・Line・Path・Rect の5つ）。
    * io系：`type: 'group'|知るのは|try|catch|スキップ`（DocumentSerializer 内 30件）、`indexedDB|IndexedDB`（CanvasStorage 内 6件）、`語彙|ここだけ`（DrawElementReader 内 2件）、`checkFormat|SPRITE_FORMAT|識別子`（SpriteSerializer 内 17件）。
    * 数字・間隔・組み立て系：`formatReadoutNumber`（js/ 内 12件）、`ズーム|繰り上が|同時に変わ|二重`（GridSpacingRules 内 0件）、`computeGridSpacing`（js/ 内 9件）、`一番上|二重|同じ関数|最上位|まとまり`（InsertTargetRules 内 10件）、`resolveGroupCandidates|resolveSelectedGroupIds`（js/ 内 約20件）、`restoreCollapsed`（js/ 内 4件）、`clientWidth|clientHeight`（js/ 内 約25件）、`fitViewToShapes|function resetViewToCenter|function zoomAtCanvasCenter|getScreenCoordinate\(`（js/ 内 12件）、`function applyMode|function applyShapeType|一元`（main.js 内 3件）。
  * 資料の要旨を1語の検索に頼らず、持ち主のコメントは関数・型の JSDoc を直接開いて読んだ（上の式は当たりを付ける用）。
* **事実（実コードの記述）**:
  * `A3-002` → OK（場所違い）（記録の書いた先 `js/main.js` `renderCurrentState` の JSDoc（`js/main.js:232`「再描画トリガーの重複定義を避ける」）には「機能専用の再描画・同期処理を足さない」の部分は無い。同じ事実は `js/main.js:645`・`:703`・`:735`「機能専用の同期経路は足さない」、`:697`「再描画・UI同期は既存のmodel.onChange・historyManager.onChangeの経路のみで行う」にある。資料 `PROJECT_ARCHITECTURE.md:76` は持ち主を挙げるだけで、「足さない」という決まりの文は無い）
  * `A3-013` → OK（場所違い）（要旨「機能専用の再描画・同期処理を足さない」は `js/main.js:645`・`:703`・`:735` にある。相手の記録の書いた先 `renderCurrentState` の JSDoc と資料 `:76` には無い）
  * `A3-3625` → OK（場所違い）（要旨「再描画は model.onChange・viewTransform.onChange の経路のみで、専用の再描画・同期の経路は無い」は `js/main.js:232`（`renderCurrentState` の JSDoc。model.onChange・viewTransform.onChange・displayState.onChange の経路で呼ぶ）と `:822`「既存のmodel.onChangeだけで行い、専用の再描画の経路は無い」、`:266-270` の登録にある）
  * `A3-536` → OK（`js/core/HistoryManager.js:46`「`model.onChange`ごとの記録は行わず、`beginEdit()`／`commitEdit()`の明示呼び出しでのみ記録する」、`:47`「記録の単位は呼び出し側が…挟んで決める」）
  * `A3-1668` → OK（`js/edit/ShapeStyleEditor.js:52`「`model.updateNewShapeStyle`を更新するのは本クラスだけ」、`:53`「直前に使った値の保存（…ブラウザの保存先に入れない）」、`js/core/VectorModel.js:729`「呼び出し元は`edit/ShapeStyleEditor`だけ（オプションバーでの変更と、`applyStyle`を通る`D`・スポイト）」）
  * `A3-1690` → OK（`index.html:18-21`「画面の領域の寸法の唯一の定義箇所（上端の2行…）」、`:23` `--toolbar-height: 80px`、`:31`・`:32` の `calc(var(--toolbar-height) …)` と、`:20`「…フロートウィンドウの既定の位置の基準はそれに追従する」、`:403-406` の読み込み中の覆いが同じ領域の変数を使う旨）
  * `A3-2523` → OK（場所違い）（`js/core/InputTracker.js:254`「スナップの丸めを当てるのは入力の入口（…）だけ」。`VectorModel`・図形クラスが丸めを知らない旨は `js/core/VectorModel.js:907`「微調整であることも丸めも、このクラス・図形クラスは知らない」（移動の入口の JSDoc）にある。`js/core/UnitSnapRules.js:3` は逆向き（規則が図形・VectorModel を知らない））
  * `06-504` → OK（`js/core/InputTracker.js:208`「main.jsがCanvasCursorTrackerへ注入するためexportする（Ctrl（⌘を含む）の読み取りを二重に定義しないため）」。注入は `js/main.js:277`・`:921`）
  * `24-012` → OK（`js/core/InputTracker.js:206-208`（`hasCtrlModifier` の JSDoc）。実体を `main.js` が注入する旨も `:208`。`js/core/CanvasCursorTracker.js:8`「Ctrl の読み取りは注入された関数に任せ、二重に実装しない」）
  * `A3-2556` → OK（`js/core/InputTracker.js:206-210`（`hasCtrlModifier` の JSDoc）。`main.js` が `CanvasCursorTracker` へ注入する旨は `:208`）
  * `30-006` → 不足（`js/core/UnitSnapSettings.js:17`「単位の値の唯一の定義箇所」はあるが、`js/core/UnitSnapRules.js:1-4`（先頭のコメント）・`:34-35` に「単位の値（1・10）は UnitSnapRules に書かない」の旨は無い。「今効いている刻み」を引数で受ける文と、値が無いこと（`UnitSnapRules|単位の値|10|UNIT_SNAP` の式で0件）はコードの事実で、コメントの文ではない。書かれていない部分：UnitSnapRules が単位の値を書かない側）
  * `31-005` → OK（`js/core/UnitSnapSettings.js:17`「単位ごとの刻み（ワールド座標の長さ）。単位の値の唯一の定義箇所」、`:23-26` の `pixel: 1`・`grid: 10`）
  * `A3-2579` → OK（`js/core/UnitSnapSettings.js:17`）
  * `A3-3082` → OK（場所違い）（要旨「ステータスバーの`W:`・`H:`・整列・分布・書き出しの`bounds`は線を含む外枠を使う」は `js/edit/ShapeExtentReader.js:49` に同じ文がある。`js/wiring/DisplayWiring.js:195` にも線のある図形の外枠の記述。相手 `A3-3150` の記録は「書かなかった」で書いた先が無い）
  * `A3-3150` → 不足（`js/io/SpriteSerializer.js:394` `computeShapesBounds` の JSDoc（`:387-393`）は「`serialize(shapes).bounds`と同じ値」と複合パスの差だけで、「整列・分布・書き出しの`bounds`・ステータスバーの『大きさ』が使う線を含む外枠の求め方の正本で、2通りにしない」が無い。書かれているのは「線を含む＝線の太さの半分だけ広げる」（`:401`・`:421`）と、使う側が線を含む外枠を使う旨（`js/edit/ShapeExtentReader.js:49`）。書かれていない部分：`computeShapesBounds` が整列・分布・書き出しの`bounds`・ステータスバーの「大きさ」の外枠の正本であること・求め方を2通りにしないこと。すでに分かっている候補1の確認：今も当てはまる）
  * `A3-3151` → OK（`js/io/SpriteSerializer.js:399-403`（`computeShapesGeometryBounds` の JSDoc「線を含まない外枠。線の太さの半分は広げない」）、`js/edit/ShapeExtentReader.js:18`「外枠の求め方は…`computeShapesGeometryBounds`（線を含まない）に任せ」、`:47-49`。使う側は `js/core/ScaleHandleRules.js:125`・`js/core/ReferencePointRules.js:3`・`js/edit/PositionInputEditor.js:3`・`js/edit/TransformInputEditor.js:20`）
  * `A3-3219` → OK（`js/core/InputTracker.js:240`「点の並びはVectorModelの作成途中の図形だけが持ち、作業用フィールドも足さない」）
  * `42-014` → OK（`相違` の印の行。実コードの事実：外枠の角は `js/core/ScaleHandleRules.js:93`「外枠の4つの角の位置の唯一の求め方」、中心は `:109`「外枠の中心の唯一の求め方」。`RotationRules` は `collectFrameCorners` を呼び（`js/core/RotationRules.js:146`・`:249`）、中心は `resolveReferencePointPosition` 経由（`:169`「位置の求め方は…1か所（写さない）」・`:176`）、`ReferencePointRules` は `computeFrameCenter` を呼ぶ（`js/core/ReferencePointRules.js:3`・`:61`）。`/ 2` の式は `ScaleHandleRules.js:114` だけ（`RotationRules`・`ReferencePointRules` に中心の式の写しは無い）。5章に記載なし。資料 `PROJECT_ARCHITECTURE.md` の文を実コードと照らしたが食い違いは見つからなかった）
  * `43-015` → OK（`js/core/ScaleHandleRules.js:109` と `js/core/ReferencePointRules.js:3`「ScaleHandleRulesの名前と中心の式だけを使う」・`:61` の呼び出し）
  * `43-040` → OK（`js/core/ScaleHandleRules.js:93`・`:109` の「唯一の求め方」と `js/core/ReferencePointRules.js:3`。「ここ」は `ReferencePointRules`・`RotationRules` の側で、式の写しは無い（`/ 2` の検索で `ScaleHandleRules.js:114` のみ））
  * `44-009` → OK（`js/core/ScaleHandleRules.js:232`「外枠の中心のこの軸の値（`computeFrameCenter`の結果）」、`:282` の呼び出し。`readAxis` は中心を引数で受け式を持たない）
  * `44-027` → OK（`js/core/ScaleHandleRules.js:109` と `js/core/ReferencePointRules.js:3`・`:61`）
  * `A3-4028` → 不足（`js/core/ScaleHandleRules.js:93`・`:109` に「外枠の4つの角の位置の唯一の求め方」「外枠の中心の唯一の求め方」はあるが、使う側の3関数（`collectScaleFrame`・`computeBoundsScale`・`resolveReferencePointPosition`）と「式を写さない」の文は `:93`・`:109` に無い（`collectScaleFrame` の `:117-118` は「描画と当たりが共有する唯一の組み立て」で別の事実）。書かれていない部分：`collectScaleFrame`・`computeBoundsScale`・`resolveReferencePointPosition` がこれを使うこと・式を写さないこと）
  * `A3-4094` → OK（`js/core/ScaleHandleRules.js:109`「外枠の中心の唯一の求め方」）
  * `A3-4046` → 不足（`js/core/RotationRules.js:208-218` `toRotationTransform` の JSDoc は式と戻り値だけで、「変換を組み立てる唯一の箇所」が無い。「式を写さず呼ぶ」は呼ぶ側にある（`js/edit/TransformInputRules.js:3`「変換の式は拡大縮小・回転の既存の関数を呼ぶ」、`js/core/InputTracker.js:1806`）。書かれていない部分：`toRotationTransform` が回転の変換を組み立てる唯一の箇所であること）
  * `A3-4151` → OK（`js/edit/TransformInputRules.js:3`「変換の式は拡大縮小・回転の既存の関数を呼ぶ」、`:7`・`:8` の import、`:157`・`:188-191` の `toScaleTransform`・`:177` の `toRotationTransform`）
  * `44-006` → OK（`js/core/ReferencePointRules.js:2`「外枠の上の基準点の位置の唯一の求め方」、`:4`・`js/core/RotationRules.js:169`）
  * `A3-4158` → OK（`js/core/ReferencePointRules.js:2`、`:4`「`RotationRules`（`InputTracker`の回転のドラッグの中心）と`edit/`の位置・変形の入力の部品の両方が使う」）
  * `A3-4191` → OK（`js/core/TransformInputSettings.js:16-17`「作業データ・履歴・書き出し・ブラウザの保存先には含まれず、VectorModel に持たせない」「アプリ全体で1つ（main.js だけが生成する）」、`:2` の責務）
  * `A3-6020` → 不足（`index.html:18-21` に「画面の領域の寸法の唯一の定義箇所」はあるが、「JSは寸法の数値（px）を持たず、高さはすべてDOMの実測」の一般の文は無い。近い文は右のパネルの列だけ：`js/wiring/SidePanelWiring.js:78`「ここは数値を持たない」、`js/core/SidePanelLayoutRules.js:58`「高さは実測で決まる」、`index.html:1086`。書かれていない部分：JSは領域の寸法の数値（px）を持たないこと・高さの出どころはDOMの実測であること（キャンバスの領域・ツールバーを含む一般則として））
  * `A3-6036` → OK（`js/core/SidePanelLayoutRules.js:2`「右のパネルの列の高さの配分・最小の高さ・境目のドラッグ・折りたたみの規則」）
  * `A1-232` → OK（`js/core/MenuItemRules.js:97`「項目・区切りの並びはこの1か所」、`:2`）
  * `A3-6109` → OK（`js/core/MenuItemRules.js:97`）
  * `A3-6117` → 不足（`js/core/MenuItemRules.js:2`「項目ごとの押せる/押せない・✓の規則」、`:176-183`（`resolveMenuItemStates` の JSDoc「全項目の押せる/押せない・✓を求める」）はあるが、`:97`「項目・区切りの並びはこの1か所」は並びの文で、押せる/押せない・✓の判定が `resolveMenuItemStates(facts)` の1か所だという文は無い。書かれていない部分：押せる/押せない・✓の判定が `resolveMenuItemStates` の1か所であること）
  * `01-011` → 不足（`index.html:18`「画面の領域の寸法の唯一の定義箇所」、`:23`「上端の2行の高さ（2行固定。各行はこの半分）」はあるが、「半分を別の値（40pxなど）に写して作らない」の文は `:18-23` のコメントに無い。`:526` が `calc(var(--toolbar-height) / 2)` で半分を式のまま使うのはコードで、コメントの文ではない。書かれていない部分：半分を別の値（40pxなど）に写して作らないこと）
  * `02-756` → OK（`js/main.js:401`「操作モードの切り替えを一元的に行う共通関数」・`:411` `@param {'select'|'vertex'|'create'|'pan'} mode`、`:431`「図形種別の切り替えを一元的に行う共通関数」）
  * `06-573` → OK（`js/core/InputTracker.js:718`「受理条件…はこのメソッドでのみ判定する」、`:717`「状態・選択・記録先を変えない」、`:719`「`deleteSelection()`は本メソッドの結果で受理を決める」、`:731`）
  * `10-009` → 不足（`js/core/ShapeFactory.js:2`・`:49`「図形種別一覧の正本」、`:75`「`SHAPE_REGISTRY`…から導出」はあるが、「他モジュールは種別一覧を自前で列挙しない」の文は無い（`:25`「`ToolRules`の`TOOL_IDS`は`SHAPE_TYPES`から導出されるため…変えない」は`ToolRules`1つだけの話）。書かれていない部分：他モジュールは種別一覧を自前で列挙しないこと）
  * `12-586` → 不足（図形クラスの `isFillable` の JSDoc（`js/shapes/Rect.js:53-56`・`Line.js:45-48`・`Curve.js:56-59`・`Ellipse.js:98-100`・`Path.js:211-214`）は各形が塗れるかだけ。「塗れるかの規則は図形クラスの`isFillable()`だけに置き、ほかの場所では書かない」が無い。読む側に近い文：`js/core/CompoundPathRules.js:3`「図形は`isInsideOutline`・`isFillable`…だけを読み、種別の分岐を持たない」、`js/core/PointHitRules.js:57`、`js/edit/StylePanelRules.js:131`。書かれていない部分：塗れるかの規則の置き場が `isFillable()` だけで、ほかで書かないこと。すでに分かっている候補1の確認：今も当てはまる）
  * `15-012` → OK（`js/io/DocumentSerializer.js:346`「フォルダの語彙（`type: 'group'`・`compound`）を知るのは`DocumentSerializer`だけ」、`:208`「要素に`kind`は出ない（図形は`type`で、フォルダは`type: 'group'`で表す）」）
  * `46-017` → OK（`js/io/DocumentSerializer.js:208`・`:346`）
  * `15-076` → OK（`js/io/DocumentSerializer.js:289`「図形単位の例外捕捉の唯一の箇所」、`:349-350`、`js/core/ShapeFactory.js:9`「本ファイルは`try/catch`を持たない（…例外の捕捉は`DocumentSerializer`）」）
  * `15-115` → OK（`js/io/DocumentSerializer.js:346`、`js/io/DrawElementReader.js:277`「作業データの語彙はここでは扱わない」）
  * `15-120` → OK（`js/io/CanvasStorage.js:3`「IndexedDBのAPIを呼ぶ唯一のモジュール」）
  * `15-168` → OK（`js/io/SpriteSerializer.js:344`「判別は本メソッドが唯一の入口で、識別子・版の条件を呼び出し側で重ねて持たない」、`:14`・`:27` は `export` の無い定数）
  * `15-256` → OK（`js/io/DrawElementReader.js:2`「描画要素→図形データの知識はここだけ」）
  * `21-010` → 不足（`js/core/GridSpacingRules.js:2-3`「グリッド・定規・ステータスバーで共有」、`:9`・`:29` の繰り上げはあるが、`:1-4` に「間隔の規則を二重に書かない」「ズームで繰り上がるとグリッド・定規・ステータスバーが同時に変わる」の文は無い。書かれていない部分：二重に書かないこと・繰り上がりで3か所が同時に変わること）
  * `26-002` → OK（`js/core/StatusReadoutRules.js:2`「文言・記号の唯一の定義箇所」、`:7`、`:10-18`）
  * `26-004` → OK（`js/core/StatusReadoutRules.js:2-3` の先頭の責務「ステータスバーの座標・大きさ・グリッドの表示の文字列の規則…と、オプションバーの位置の欄も使う数字の形（小数第1位）」。その数字の形がこのファイルの `formatReadoutNumber`（`:26`。JSDoc `:20`「小数第1位まで固定」）で、ファイルの責務そのものがこの関数の事実を述べているので、要旨の事実は言い換えで含まれる。位置の欄側も `js/edit/PositionInputRules.js:25`「丸めは`formatReadoutNumber`に任せ」）
  * `26-013` → 不足（`js/core/StatusReadoutRules.js:3` は数字の形をオプションバーの位置の欄も使う旨だけで、「数字の形の正本が1か所のため同じ形になる」の文は無い。`js/edit/PositionInputRules.js:25`「丸めは`formatReadoutNumber`に任せ」・`js/edit/TransformInputRules.js:79`「幅・高さを小数第1位の文字列にし」は各欄が何をするかの文で、位置・幅・高さの欄とステータスバーの座標・大きさが同じ形になることも正本が1か所であることも述べていない。書かれていない部分：数字の形の正本が1か所であること・位置・幅・高さの欄とステータスバーが同じ形になること）
  * `42-011` → OK（`js/core/ScaleHandleRules.js:118`「描画と当たりが共有する唯一の組み立て」）
  * `54-012` → 不足（`js/core/InsertTargetRules.js:2`・`:75`「選んでいるまとまりが1つ以上 → 一番上のものが図形なら above、フォルダなら inside」と `:113`（`resolveRowInsertTarget` の JSDoc）はあるが、「まとまりの一番上から決めるのも同じ関数（`resolveRowInsertTarget`。`:101`）で、行から描き込む先を決める規則を二重に書かない」が書かれていない。書かれていない部分：まとまりの一番上の決定が行の規則の関数を通ること・二重に書かないこと）
  * `58-005` → OK（`js/core/GroupSelectionRules.js:10-14`（`resolveGroupCandidates` の JSDoc「additive を受けるのは、集合の差では…見分けられないため」）、`js/core/VectorModel.js:408`）
  * `58-008` → 不足（`js/core/GroupSelectionRules.js:28-35`（`resolveSelectedGroupIds` の JSDoc）は不変条件の中身（条件(1)〜(3)）だけで、「唯一の定義箇所」の限定（または同じ意味の言い換え）が無い。`js/core/VectorModel.js:127` は「常に`GroupSelectionRules.resolveSelectedGroupIds`の不変条件を満たす…書き込みは`#applyState`だけが行う」で、`#applyState` が毎回この関数を通すとは書いていない。書かれていない部分：`resolveSelectedGroupIds` が不変条件の唯一の定義箇所であること・`#applyState` が毎回通すこと。なお同じファイルの `#applyState` の JSDoc `js/core/VectorModel.js:1378` に「選んでいるフォルダは候補を`GroupSelectionRules.resolveSelectedGroupIds`の不変条件に通した結果になる」（`:1373`「唯一の書き込み口」）があり、通す側の事実は書いた先の外にある）
  * `59-012` → 不足（`js/core/GroupCollapseRules.js:142-149` `restoreCollapsed` の JSDoc は「今あるフォルダは今の折りたたみ、無ければ記録に含まれるときだけ閉じる」で、「今の状態を保つ判定は本関数の1か所」が無い。呼び元の `js/edit/SnapshotAdapter.js:80`「折りたたみは`restoreCollapsed`で決め直す：今あるフォルダは今の折りたたみを保ち…」にある。書かれていない部分：今の折りたたみを保つ判定の持ち主がこの関数1か所であること。すでに分かっている候補1の確認：今も当てはまる）
  * `02-722` → OK（資料 `PROJECT_ARCHITECTURE.md:77` に「キャンバス要素の大きさ（`clientWidth`・`clientHeight`）を使う計算 → `js/main.js` の `resetViewToCenter`・`zoomAtCanvasCenter` と `js/wiring/DisplayWiring.js` の `#fitViewToShapes` だけ（例外：`CanvasManager.js` の `resize`、`RulerRenderer.js` の `resize`、`InputTracker.js` の `getScreenCoordinate`）」。実コードの `clientWidth|clientHeight` の読み取りは `main.js:346`・`:991`、`DisplayWiring.js:204-205`、`CanvasManager.js:183-184`、`RulerRenderer.js:94-95`、`InputTracker.js:2136-2137` と一致する（`js/check/SpriteCheckCanvas.js:82-83` は確認用ページ専用で別系統））
* **推測・所見**:
  * `A3-4046` の要旨「拡大縮小・数値入力の TransformInputRules も呼び」の「拡大縮小も呼ぶ」は、実コードでは拡大縮小のドラッグは `toScaleTransform` を呼び（`js/core/InputTracker.js:1802`）、`toRotationTransform` は回転のドラッグ（`:1827`）と `TransformInputRules`（`:177`）が呼ぶ。要旨の言い方がずれているだけで、資料・コメントの食い違いではない（推測）。
  * `42-014` は表で `相違` の印の行だが、5章に記載が無く、何が相違なのかは一覧からは読めない。実コードの事実（角・中心の式の持ち主は `ScaleHandleRules`、`RotationRules`・`ReferencePointRules` は呼ぶ）で判定した。
* **判定ごとの件数**:
  * `OK` 37・`OK（場所違い）` 5（`A3-002`・`A3-013`・`A3-3625`・`A3-2523`・`A3-3082`）・`OK（書かない理由が成り立つ）` 0・`不足` 14（`A3-3150`・`A3-4046`・`A3-6020`・`12-586`・`54-012`・`59-012`・`A3-4028`・`A3-6117`・`01-011`・`10-009`・`21-010`・`58-008`・`30-006`・`26-013`）・`欠落` 0・`経緯` 0・`相違` 0・`記録なし` 0。合計 56（一覧の番号の数 56 と一致）。
  * 内訳：要件1 39 個＝`OK` 25・`OK（場所違い）` 2（`A3-002`・`A3-2523`）・`不足` 12（`A3-3150`・`A3-4046`・`A3-6020`・`12-586`・`54-012`・`59-012`・`A3-4028`・`A3-6117`・`01-011`・`10-009`・`21-010`・`58-008`）。要件2 17 個＝`OK` 12・`OK（場所違い）` 3（`A3-013`・`A3-3625`・`A3-3082`）・`不足` 2（`30-006`・`26-013`）。

### タスク5: 要件1 照合（資料 3章の引き方・細則の置き場・書き足す手順・アイコンの絵・エンジンとの約束・用語・無い機能）
* **調査内容**: 番号の一覧 task5_ids.md の50個すべてを、`PROJECT_ARCHITECTURE.md`（3章。81〜111行）を開いて判定した。正本の指す先と、書かれた事実を実コードで確かめた。
    * 開いたソース：`js/core/KeyboardShortcuts.js`（typedef `ShortcutActions` 42行、`#handleKeyDown`・`#findBinding` の言及）、`js/core/InputTracker.js`（`handleMouseDown` 1122行）、`js/core/PressActionRules.js`（`resolveVertexPressAction` 79行）、`js/shapes/` の5図形（`getVertexHandleNames` の定義）、`asset/sprite/select-arrow.js`・`vertex-arrow.js`（先頭コメント・色・`bezierPath` の有無）、`js/edit/ShapeStyleEditor.js:53`、`js/palette/OptionBarStyleGroup.js:61`、`js/main.js`、`js/palette/`・`js/wiring/` の一覧、`js/edit/EndpointSnapper.js`、`js/shapes/PathJoinRules.js`（`canCloseDrawnLine`・`planEndpointDragJoin`）、`js/io/SpriteSerializer.js`・`DocumentFileIO.js`・`edit/CanvasFileOperations.js`（`openFile` 224行）。
    * 使った式と件数：`grep "#handleKeyDown|#findBinding|typedef.*ShortcutActions"`（12件）、`grep resolveVertexPressAction`（2件）、`grep getVertexHandleNames js/shapes`（5ファイル13件）、`grep -E "[A-Za-z_]*[Ss]nap[A-Za-z_]*" js` で資料102行の除外に入らない `snap` を含む識別子を一覧（すべて吸い付き系）、`grep "function round"`（`round…ToUnit` 系6件）、`grep "UNIT_SNAP|unit-snap|unitSnap"`（各ファイルあり）、`grep -i "gradient|layer|レイヤー|グラデーション" js index.html`（`index.html:895` の CSS の `linear-gradient` のみ）、`grep "内側|外側|strokeAlign|strokePosition"`（線の位置の選択は無い）、`ls package.json`（無い）、`git ls-files | grep -iE "build|\.sh$|generate"`（0件）、`git ls-files "*.js"`（319件。`asset` 2・`js` 133・`test` 184）、`test -d _doc/arch`（無い）。
    * `A3-1557` は、`03` の5章（`261202_1727_RES_Phase14-03_Doc_Rewrite.md` 752行）と元の資料724行（`git show 41151d2:PROJECT_ARCHITECTURE.md`）を読んだうえで、実コードを確かめた。
* **事実（実コードの記述）**:
    * 3章の「細則の置き場」（83行）は、「判定の表・判定順・手順・契約の正本は、その関数・クラス・typedef の JSDoc。仕様を変えるときは、クラスとメソッドの JSDoc を併せて直す」と書き、行き先の例として `KeyboardShortcuts.js` の `#handleKeyDown`・`#findBinding`・typedef `ShortcutActions`、`InputTracker.js` の `handleMouseDown`、`PressActionRules.js` の `resolveVertexPressAction`、各図形クラスの `getVertexHandleNames` を挙げる。これらはすべて実在する。
    * 「ファイルの一覧と責務」（82行）のコマンドの対象 `*.js` は `asset/`・`js/`・`test/` だけで、319件。
    * 「アイコンの絵」（94行）の記述：`select-arrow.js` は `fillColor "#000000"`・`strokeColor null`（黒の塗り・線なし）、`vertex-arrow.js` は `fillColor "#ffffff"`・`strokeColor "#000000"`（白の塗り・黒の線）。どちらも `bezierPath` を含まない。先頭コメントは `CodeExporter` のヘッダ（「責務:」の語なし）。生成スクリプトとビルドの設定のファイルはリポジトリに無い。
    * 「エンジンとの約束」（95〜97行）・「用語」（98〜102行）・「ソースの外の資料」（103行）・「無い機能」（104〜111行）の各項目は、下の判定のとおり。
* **推測・所見**: 47個は要旨の事実が3章（または場所違いの別の場所）に書かれているか、書かなかった理由が成り立つ。不足は `A2-687`（生成の経路の矢印の列）・`A1-835`（`node_modules`）・`A1-836`（保存時・コミット時の別）の3つ。`A1-822` は、オプションバーに選択中の表示が無いことが `OptionBarStyleGroup.js:61` と資料108行の両方にある（【すでに分かっている直しの候補】の5）。番号としては要旨「選択の有無はキャンバス上のハンドルで見分ける」が資料108行にあり、ソースにこの語は無いため OK とした。重なりの整理はタスク30に任せる。
* **判定ごとの件数**: OK 43・OK（場所違い）1・OK（書かない理由が成り立つ）3・不足 3（`A2-687`・`A1-835`・`A1-836`）・欠落 0・経緯 0・相違 0・記録なし 0（計50）
    * `02-815` → OK（3章83行「そのコールバックの契約 → 同ファイルの typedef `ShortcutActions`」。typedef は `KeyboardShortcuts.js:42` にあり、戻り値の意味は41行に書かれている）
    * `06-004` → OK（3章83行「マウス押下の判定順 → `InputTracker.js` の `handleMouseDown` ほか各ハンドラ」。`InputTracker.js:1122` に実在）
    * `07-002` → OK（3章83行「キー入力の判定順と `preventDefault` の規則・キー識別と修飾キー → `#handleKeyDown`・`#findBinding`、契約 → typedef `ShortcutActions`」。`KeyboardShortcuts.js` に3つとも実在）
    * `07-172` → OK（3章83行。typedef `ShortcutActions` が契約の正本）
    * `12-004` → OK（3章83行「判定の表・判定順・手順・契約の正本は、…JSDoc」）
    * `12-061` → OK（3章83行。同上）
    * `12-212` → OK（3章83行。同上）
    * `12-253` → OK（3章83行。同上）
    * `12-284` → OK（3章83行。同上）
    * `12-309` → OK（3章83行。同上）
    * `13-517` → OK（3章83行。同上。操作と表示の規則も「判定の表・判定順・手順・契約」の正本が JSDoc に含まれる言い方）
    * `14-1003` → OK（3章83行。同上）
    * `14-1063` → OK（3章83行「仕様を変えるときは、クラスとメソッドの JSDoc を併せて直す」）
    * `14-1080` → OK（3章83行。同上）
    * `34-022` → OK（3章83行「頂点の選択モードの押下の判定の表 → `PressActionRules.js` の `resolveVertexPressAction`」。`PressActionRules.js:79` に実在）
    * `35-010` → OK（3章83行「判定の表…の正本は…JSDoc」）
    * `37-004` → OK（3章83行「…の正本は…JSDoc」）
    * `38-037` → OK（3章83行「頂点として扱うハンドル名 → 各図形クラスの `getVertexHandleNames`」。`js/shapes/` の5図形に定義がある）
    * `42-010` → OK（3章83行）
    * `42-020` → OK（3章83行。「手順の正本は JSDoc」）
    * `43-007` → OK（3章83行）
    * `A1-800` → OK（書かない理由が成り立つ：記録の理由は「分冊 `_doc/arch/` を消すため」。`_doc/arch/` は今は存在せず（`test -d _doc/arch`、`git ls-files _doc/arch` とも無し）、3章にも分冊を指す文は無い）
    * `A1-801` → OK（3章103行「`_doc/` は人間・設計AI用の資料。指示（REQ・RES）でパス指定されない限り読まない」。「arch/以外」は arch が無くなったため `_doc/` 全体に直してある）
    * `A0-015` → OK（3章82行に、`git ls-files "*.js"` と `head -3` を使うコマンドがある。`git ls-files "*.js"` は319件で `asset/`・`js/`・`test/` だけ。記録のとおり）
    * `40-016` → OK（3章94行「先頭のコメントは `CodeExporter` の固定のヘッダコメントで「責務:」の語を含まないため、責務の記載漏れとして扱わない」。アイコンの2本の先頭コメントは実際に「責務:」を含まない）
    * `A2-567` → OK（3章96行「定義は `SpriteSerializer.js`・`CodeExporter.js` が正。エンジンの `oz/ENGINE_API.md` 23章「スプライトJS」は、形式を書き写さず、これを参照する」）
    * `A2-572` → OK（3章97行「`assets/sprites/ship.js` は本アプリの書き出しで、エンジン側では手で編集しない。直すときは、本アプリの「開く」（`CanvasFileOperations.js` の `openFile`）で開いて編集し、書き出し直した JS を連絡票を添えてエンジンへ渡す」。`openFile` は `CanvasFileOperations.js:224`）
    * `A2-687` → 不足（書かれていない部分：生成の経路 `Path.fromJSON`→`SpriteSerializer.serialize`→`CodeExporter.toModuleText`。3章94行は「先頭のコメントは `CodeExporter` の固定のヘッダコメントで「責務:」の語を含まない」・「本アプリで描いて書き出した JS で置き換える」、1章33行は「本アプリの書き出しが作った生成物で、手で書き換えない」までで、`PROJECT_ARCHITECTURE.md` のどの章にも3つの名前の矢印の列は無い）
    * `A3-2509` → OK（3章99行「スナップ：座標・移動量の丸め。識別子は `UnitSnap`・`unitSnap`・`unit-snap`・`UNIT_SNAP` を含み、丸めの関数は `round…ToUnit`」。`UnitSnapSettings.js`・`UnitSnapGroup.js`・`UNIT_SNAP`・`round…ToUnit` 6関数が実在）
    * `A3-2510` → OK（3章100・102行「結合する吸い付き：端点への吸い付き」「`snap` を含む識別子は…除くものを除き、すべて吸い付きを指す」。除く識別子 `ROTATION_SNAP_STEP`・`snapToStep`・`snapAxisScale`・`snapped`・`dominantSnapped` は `RotationRules`・`ScaleHandleRules`・`InputTracker` に実在し、そのほかの `snap` を含む識別子を一覧しても丸めを指すものは無かった）
    * `A3-2514` → OK（3章101行「吸い付くだけ：ほかの図形の頂点への吸い付き（結合しない）。識別子は `Vertex`・`vertex` を含み（`VertexSnap`・`VertexSnapRules`・`findVertexSnapTarget`・`isVertexSnap`・`findVertexDragSnap`）、`UnitSnap` 系とは名前で区別する」。5つの名前は `VertexSnapRules.js` などに実在）
    * `40-003` → OK（3章94行「`select-arrow.js`（黒の塗り・線なしの矢印。選択のアイコン）と `vertex-arrow.js`（白の塗り・黒の線の矢印。頂点の選択のアイコン。Photoshop と同じ色の約束）の2本」。色は実ファイルと一致）
    * `40-011` → OK（3章94行「`bezierPath` を含まない」。2ファイルとも `bezierPath` は0件）
    * `40-013` → OK（3章94行「生成スクリプト・ビルド手順は無い」。リポジトリに生成スクリプト・ビルドの設定は無い。「package.json・ビルドを足さない」は3章93行「やらないこと：`package.json`・npm パッケージ・ビルドツールの導入」にある）
    * `40-023` → OK（3章94行「エンジンへは渡さない（本アプリ自身の UI 用）ので、連絡票の対象にならない」）
    * `40-026` → OK（3章94行「差し替えるときは、本アプリで描いて書き出した JS で置き換える」）
    * `A1-1027` → OK（3章98〜101行「用語の使い分け：次を混ぜない」とスナップ・結合する吸い付き・吸い付くだけの3語）
    * `A1-808` → OK（見出し「存在しないもの」の記録は「一覧の見出し」。3章104行「無い機能・やらないこと：次は本アプリに無い」の見出しに置き換わっている）
    * `A1-831` → OK（場所違い。グラデーションは3章105行。透明度は `js/edit/ShapeStyleEditor.js:53`「持たないもの：…透明度、独自のカラーピッカー」にある。記録の注記のとおりで、行も一致。グラデーションのコードは `index.html:895` の CSS だけで、図形のグラデーションは無い）
    * `A1-835` → 不足（書かれていない部分：`node_modules`（無いこと）。レイヤーは3章106行、`package.json`・ビルドツールの導入をしないことは3章93行・86行にあるが、`PROJECT_ARCHITECTURE.md` に `node_modules` の語は無い（`grep node_modules` 0件）。`node_modules` はリポジトリにも無い）
    * `A1-836` → 不足（書かれていない部分：「保存時・コミット時」の別。3章93行「テストの自動実行（フック・CI）、画面の操作・描画のテスト、ブラウザの自動操作」。104行に「テストに関するやらないことは「自動テスト」の項の「やらないこと」にある」と案内あり）
    * `A3-2091` → OK（3章106行「レイヤー。」。`js/` に layer・レイヤーの機能は無い）
    * `A1-822` → OK（3章108行「オプションバーの選択の件数の表示（選択の有無はキャンバス上のハンドルで見分ける）」。要旨「選択の有無はキャンバス上のハンドルで見分ける」の事実は資料のみにあり、`OptionBarStyleGroup.js:61`「オプションバーに「選択中：n個」「次に描く図形」の表示は無い」とは「表示が無い」の部分が重なる。重なりの扱いはタスク30）
    * `A1-906` → OK（3章109行「性能の改善だけを目的とした変更」）
    * `A1-930` → OK（3章110行「エンジン側の資料の更新」）
    * `A1-946` → OK（3章107行「線の位置（内側・外側）の選択（線は輪郭の中央に引く）」。線の位置を選ぶ機能は `js/` に無い）
    * `A1-1101` → OK（3章111行「オプションバー全体を配線するクラス（まとまりごとの UI 部品を `js/main.js` が配線する）」。`js/wiring/` は `DisplayWiring`・`ItemListRowDrag`・`ItemListWiring`・`MenuBarWiring`・`SidePanelWiring`・`ToolIconWiring` の6本で、オプションバー全体の配線は無く、`main.js` が `OptionBar…Group` を生成して配線している）
    * `A3-1557` → OK（書かない理由が成り立つ。実コードでは線を引いているときに始点への吸い付きで閉じる（`EndpointSnapper.js` の `clickDrawnLine`、`PathJoinRules.js` の `canCloseDrawnLine`）・ドラッグした端点を同じ線の別の端点へ吸い付かせると閉じる（`PathJoinRules.js:767` の `planEndpointDragJoin` が771行で `planCloseOf` を呼ぶ）ため、元の資料の「自動で閉じる」を「吸い付いたら閉じない」と読んで3章に書くと誤りになる。2本の結合 `PathJoiner.join` の結果が常に開いたパスなのは `PathJoinRules.js:401` で別の話。`03` の5章 752行の記載のとおり）
    * `A3-1506` → OK（書かない理由が成り立つ。3章の本文は単独の「吸い付き」を結合する吸い付きの意味で使っていない。98〜102行の「吸い付き」は「結合する吸い付き・吸い付くだけ」のまとめの意味）
    * `A3-1717` → OK（3章98行「用語の使い分け：次を混ぜない」と99〜101行の3語）

### タスク6: 要件1・2 照合（資料 3章の自動テスト）
* **調査内容**:
  * 一覧56個（要件1 24・要件2 32）をすべて判定した。書いた先は `PROJECT_ARCHITECTURE.md` の3章「自動テスト」の項（85〜93行）を開いて確かめた。
  * 実コードとの照合（`git grep`・`git ls-files`・`node --test`）：
    * 実行：`git ls-files test | grep -v '\.test\.js$'` → 0件（テスト以外の `.js` は無い）。`grep -E '(test\.js|test-*|*_test\.js|*-test\.js)'` に当たる名前 → 0件。`package.json` → 無い。
    * `git grep -nE "^import .* from '..'" -- test` から `node:test`・`node:assert/strict`・相対パス以外を除く → `test/io/CodeExporter.assembly.test.js:6-9`（`node:fs`・`node:os`・`node:path`・`node:url`）の1ファイルだけ。
    * 実行：`git grep -lE "globalThis|\bwindow\b" -- test` → 6ファイル。代入（`globalThis.X =`・`globalThis[..] =`・`window.X =`・`Object.defineProperty(globalThis`）の件数を取ると、`KeyboardShortcuts.group/keydown/menu`・`MenuItemRules`・`CanvasPalette` の5ファイルだけ。残り1つの `test/io/CodeExporter.test.js:507,513` は文字列と読み取りの比較で代入ではない。資料の5ファイルと一致。
    * 実行：`git grep -nE "console\.warn *=[^=]" -- test` → `test/core/TransformInputSettings.test.js:17,21`・`test/core/VectorModel.addPlace.test.js:215,220`・`test/core/VectorModel.replaceShapesKeepingIds.test.js:47,53` の3ファイル。資料90行の例外の3ファイルと一致。
    * `git ls-files test` は184ファイル。`test/` の下のフォルダは `check`・`core`・`edit`・`io`・`palette`・`shapes`。資料34行の「中はjs/の構成に合わせる」と合う。
    * 実行：`node --test` → tests 4457・fail 0。
    * 「テストを置かない」側：`test/` に `InputTracker`・`CanvasManager`・`js/wiring/` の各ファイル・`main.js`・`ItemListPanel`・`SpriteCheckPage`・`SpriteCheckCanvas`・`OptionBarSplitGroup`・`MenuBar`・`SidePanelColumn` のテストが無いことを `git ls-files test | grep -iE` で確認。
  * 探し方で使った式（`A3-4118` の不足の確認・`16-016` の確認、5式）：`git grep -n "テストプレイ" -- js index.html PROJECT_ARCHITECTURE.md test`（js 3件・資料1件）／`git grep -nE "回転.*(確かめ|テストプレイ|node --test)|(確かめ|テストプレイ).*回転|ピッカー.*(回転|開いたまま)|傾いた外枠" -- js index.html`（4件。いずれも `A3-4118` の事実を述べる文ではない）／`git grep -n "プロセス" -- test`（0件）／`git grep -n "別のプロセス\|ファイルごと" PROJECT_ARCHITECTURE.md`（86行のみ）／`git grep -n "確かめ" PROJECT_ARCHITECTURE.md`（86・92行など）。
* **事実（実コードの記述）**:
  * `07-103` → OK（資料86行末「`node --test` はファイルごとに別のプロセスで動く」）
  * `14-1083` → OK（資料91行「判定・通知・手順を変えたら、テストも直す」）
  * `15-056` → 不足（資料91行「判定・通知・手順を変えたら、テストも直す」に「契約」の語も言い換えも無い。書かれていない部分：契約。「判定・通知・手順」は契約と同じ意味とは言えない）
  * `15-140` → 不足（資料91行「判定・通知・手順を変えたら、テストも直す」に「規則」の語も言い換えも無い。書かれていない部分：規則）
  * `16-002` → OK（資料86行「ルートで `node --test`」・88行「`node:test`・`node:assert/strict` だけを使い」）
  * `16-004` → OK（資料86行。引数なし・`tests`・`pass`・`fail` の件数・`fail 0`・Node.js はテストの実行にだけ使う、がすべてある）
  * `16-005` → OK（書かない理由が成り立つ）（資料86行に版の記載は無い。「版は古くなる」は、バージョン番号を資料に置くと食い違うという記載基準に沿った理由。経緯・記録にあたる確認状況の記録なので、資料に書かないことは妥当）
  * `16-006` → OK（資料86行「`package.json` は作らない（無くても…ES モジュールとして読み込まれる。古い Node.js で動かないときは、`package.json` を足さず Node.js の版を上げる）」。`package.json` が無いことを確認）
  * `16-007` → OK（場所違い）（資料87行「置くフォルダは1章の構成図」と、1章34行「test/ … 中はjs/の構成に合わせる」。命名の形・全部実行される・補助モジュール・`test.js` 等の名前を置かない、は87行に書かれている。見つけた場所：`PROJECT_ARCHITECTURE.md:34`。`grep -n "test/" PROJECT_ARCHITECTURE.md`）
  * `16-009` → OK（資料88行「先頭行に単一責務の JSDoc（3行以内）を書き、補助関数にも JSDoc（`@param`・`@returns`）」）
  * `16-010` → OK（資料88行「外部ライブラリ・DOM の模擬ライブラリを使わない」・87行「テスト以外の `.js` を置かず」）
  * `16-012` → OK（資料88行「対象は相対パスで `import` し、公開 API だけを通す」・91行「`export` の追加・private の公開・処理の切り出し…をしない」）
  * `16-013` → OK（資料89行「代入しない。例外は…5ファイル」。「原則」の言い方ではなく例外つきで書かれている）
  * `16-016` → 不足（86行の「ファイルごとに別のプロセスで動く」はあるが、「だから `globalThis` への仮の値は他のテストに影響しない」という帰結が、86行にも89行にも書かれていない。89行は「代入しない」とだけ書く）
  * `16-018` → 不足（資料90行に `t.mock.method(console, 'warn', () => {})` を使うことと、例外の3ファイルは書かれている。書かれていない部分：「テスト終了時に自動で戻る」こと。3ファイルは実コードと一致。要旨の「各テストで」は元の資料の誤りで、03 の5章に記録済み）
  * `16-019` → OK（資料90行「注入される依存は、テストファイル内の素のオブジェクトの偽物で置き換える」）
  * `16-020` → OK（資料90行「実物の `VectorModel` などを組み合わせるテスト（`test/edit/` の多く、`test/core/` の `EditableHit.test.js`…など）は例外」。該当ファイルは `git grep "new VectorModel" -- test` で確認）
  * `16-035` → OK（資料90行「図形の `id` は、`VectorModel` を使わず、公開プロパティ `id` へ文字列を直接代入して設定する」）
  * `16-144` → OK（資料88行「例外：`test/io/CodeExporter.assembly.test.js` は `node:fs`・`node:os`・`node:path`・`node:url` も使う」。実コード `test/io/CodeExporter.assembly.test.js:6-9` の1ファイルだけ）
  * `16-145` → OK（資料89行の5ファイル。実コードの代入ありは同じ5ファイルだけ）
  * `16-1158` → OK（資料91行「テストのためにソースを変えない」の項。相手 `16-695` と同じ事実）
  * `16-1167` → OK（資料91行。同上）
  * `16-695` → OK（資料91行の項見出し「テストのためにソースを変えない」と、その中身）
  * `33-026` → OK（資料91行。同上）
  * `16-1173` → OK（資料91行「DOM からの切り離しをしない」）
  * `16-2086` → OK（資料93行「`package.json`・npm パッケージ・ビルドツールの導入、テストの自動実行（フック・CI）、画面の操作・描画のテスト、ブラウザの自動操作」。要旨の4項目すべてある。`package.json` は無く、`test/` に画面のテストも無い）
  * `A1-1195` → OK（資料86行「Node.js はテストの実行にだけ使い、エディタのビルド・配信には使わない」）
  * `01-665` → 不足（資料92行は DOM・Canvas に依存するものを一般に挙げるだけで、複合パスのボタン・CSS の語は無い。書かれていない部分：複合パスのボタンの見た目・絵が DOM・CSS であること）
  * `04-050` → OK（資料92行が `js/core/CanvasManager.js` を名指しして「テストを置かない」。`test/core/` に `CanvasManager` のテストは無い）
  * `13-072` → OK（資料92行「DOM … に依存するもの…にはテストを置かない」）
  * `13-082` → OK（同上）
  * `13-092` → OK（同上）
  * `13-102` → OK（同上）
  * `13-111` → OK（同上）
  * `13-128` → OK（同上）
  * `13-140` → OK（同上）
  * `16-2044` → OK（資料92行「描画・配線（DOM…）…にはテストを置かない」。`InputTracker`・`main.js` も名指し）
  * `17-040` → 不足（資料92行は `SpriteCheckPage`・`SpriteCheckCanvas`（`js/check/`）を名指ししない。書かれていない部分：各ファイル名 `SpriteCheckPage`・`SpriteCheckCanvas`。`test/check/` は `SpriteCheckInspector.test.js` だけ）
  * `53-067` → OK（資料92行「`js/wiring/`…にはテストを置かない」）
  * `53-112` → OK（同上。`ItemListWiring` は `js/wiring/` にあり、テストは無い）
  * `56-026` → 不足（資料92行は `js/wiring/` などを挙げるが、`requestAnimationFrame`・`window` の購読の語は無い。書かれていない部分：`requestAnimationFrame`・`window` の購読を持つ配線という要素名）
  * `70-016` → OK（資料92行が `js/core/CanvasManager.js` を名指し）
  * `72-036` → OK（資料92行「`js/wiring/`」）
  * `75-026` → OK（資料92行「`js/wiring/`」）
  * `A3-3300` → OK（資料92行「描画・配線（…`js/main.js`・`js/wiring/`・`js/core/InputTracker.js`・`js/core/CanvasManager.js` など）にはテストを置かない」）
  * `A3-5048` → 不足（資料92行は `InputTracker`・`main.js`・`js/wiring/` を名指しするが、`ItemListPanel`・CSS は無い。書かれていない部分：`ItemListPanel`・`ItemListWiring` のファイル名・CSS）
  * `A3-5051` → 不足（資料92行は `InputTracker`・`main.js`・`js/wiring/` を名指しする。書かれていない部分：`ItemListPanel`・`ItemListRowDrag`・`ItemListWiring` のファイル名・CSS）
  * `A3-5068` → 不足（資料92行は `InputTracker`・`main.js`・`js/wiring/` を名指しする。書かれていない部分：`ItemListPanel`・`ItemListWiring` のファイル名・CSS）
  * `A3-5085` → 不足（資料92行は `main.js`・`js/wiring/` を名指しする。書かれていない部分：`ItemListPanel`・`ItemListRowDrag`・`ItemListWiring` のファイル名・CSS）
  * `A3-5180` → OK（資料92行「`node --test` で確かめられず」）
  * `A3-5569` → 不足（資料92行に `OptionBarSplitGroup`・`index.html` の名指しは無い。書かれていない部分：`OptionBarSplitGroup`・`index.html` のファイル名）
  * `A3-5642` → 不足（資料92行は `main.js` を名指しするが、`ItemListPanel`・`index.html` の CSS は無い。書かれていない部分：`ItemListPanel`・`ItemListWiring` のファイル名・`index.html` の CSS）
  * `A3-5652` → OK（資料92行「`js/main.js`」）
  * `A3-6091` → 不足（資料92行は `js/wiring/` を名指しするので `SidePanelWiring`・`ItemListWiring` は含まれるが、`SidePanelColumn`・CSS は無い。書かれていない部分：`SidePanelColumn` のファイル名・CSS）
  * `A3-6173` → 不足（資料92行は `js/main.js`・`js/wiring/` を名指しするので `MenuBarWiring` は含まれるが、`MenuBar`・`index.html` の CSS は無い。書かれていない部分：`MenuBar` のファイル名・`index.html` の CSS）
  * `A3-4118` → 不足（資料92行は「見た目・操作・配線は `node --test` で確かめられず、発注者のテストプレイで確かめる」と一般に書くだけ。要旨にある、回転の配線・傾いた外枠の描画・回転のカーソルの実際の絵と向き・ピッカーを開いたままの回転・離した瞬間の再描画、は書かれていない。探し方の5式でも、これらを「テストプレイで確かめる」と書いたコメントは見つからない（`js/core/CanvasManager.js:342`・`js/main.js:236` は処理の説明）。ただし、一般則に含まれる具体例であり、資料の記載基準（資料は入口の地図）に照らせば、書かないことも成り立つ。判断は6章）
* **推測・所見**:
  * 特になし（資料との相違は5章に挙げた。無し）
* **判定ごとの件数**:
  * 56個＝`OK` 38（要件1 19・要件2 19）・`OK（場所違い）` 1（`16-007`）・`OK（書かない理由が成り立つ）` 1（`16-005`）・`不足` 16（要件1 3：`16-016`・`16-018`・`A3-4118`／要件2 13：`15-056`・`15-140`・`01-665`・`17-040`・`56-026`・`A3-5048`・`A3-5051`・`A3-5068`・`A3-5085`・`A3-5569`・`A3-5642`・`A3-6091`・`A3-6173`）・欠落 0・経緯 0・相違 0・記録なし 0。判定ごとの件数の合計は 38＋1＋1＋16＝56（要件1 19＋1＋1＋3＝24、要件2 19＋13＝32）。

### タスク7: 要件1・2 照合（`js/core/` AltKeyGuard〜GridSpacingRules）
* **調査内容**: 一覧の66個（要件1 63・要件2 3）を、記録の書いた先（`js/core/` の AltKeyGuard・CanvasCursorTracker・CanvasManager・CompoundPathRenderer・CompoundPathRules・CursorShapeRules・DisplayState・DragTracker・FocusKeyYieldRules・GridSpacingRules の各ファイル）を開いて判定した。「書かなかった」の4行（`A3-033`・`A3-5591`・`A3-5579`・`A1-1004`）は理由の根拠の場所を開いた。`A3-5591` の `InputTracker.js:1917` は周りだけ開いた。判定は書いた先の同じクラス・関数・typedef のコメントに要旨の事実があるかで行い、`A3-5579` の確認は `grep -n 複合パス PROJECT_ARCHITECTURE.md`（0件）。`A3-5634` は2か所（`CanvasManager.js` と `DisplayWiring.js`）を開いた。修正：要旨の語句（ファイル名・関数名・向き）が書いた先に一つずつあるかを全66番号で見直し、`不足` を6件に直した（`grep -n "RulerRenderer\|DisplayWiring"`・`grep -rn isFloatWindowsVisible js`・`grep -n "node --test" js/core/*.js` ほか）。
* **判定ごとの件数**: `OK` 56（`A3-5634` を含む）・`OK（書かない理由が成り立つ）` 4・`OK（場所違い）` 0・`不足` 6（`21-012`・`35-044`・`70-015`・`06-052`・`20-005`・`35-035`）・`欠落` 0・`経緯` 0・`相違` 0・`記録なし` 0（合計66。要件1 63・要件2 3）。
* **事実（実コードの記述）**:
* `29-006` → OK
* `29-009` → OK
* `A3-033` → OK（書かない理由が成り立つ）（`js/core/CanvasCursorTracker.js` クラスJSDoc「読み込み中：覆い要素がキャンバスの上にありmousemoveが来ないため「なし」のまま」。「なし」を「—」に出すのは `js/core/StatusReadoutRules.js:16` の `NONE: '—'`）
* `24-003` → OK
* `24-018` → OK
* `A1-1025` → OK
* `04-057` → OK
* `04-065` → OK
* `04-066` → OK
* `A3-1602` → OK
* `A3-1601` → OK
* `A3-2121` → OK
* `A3-2123` → OK
* `A3-2124` → OK
* `A3-2188` → OK
* `A3-2201` → OK
* `A3-5634` → OK（「選択の外枠」は `js/core/CanvasManager.js` `#drawScaleFrame` に「位置は渡された`bounds`・`corners`をそのまま使い、図形の線の太さを足し引きしない…`main.js`の`renderCurrentState`は線を含まない外枠を渡す」。「⛶の外枠」は `js/wiring/DisplayWiring.js` `#fitViewToShapes`（`:195`）に「線のある図形は、図形ごとの線の太さの半分だけ広げた外枠」。要旨の「選択の外枠も図形ごとの太さ」は実コードと逆で、02a の5章（L1074）に相違として記録済み。書かれているのは実コードの事実）
* `A3-5591` → OK（書かない理由が成り立つ）（アウトライン表示が図形ごと：`js/core/CompoundPathRenderer.js:14`。範囲選択が図形ごと：`js/core/InputTracker.js:1917`「複合パスは見ず、図形ごとに判定する」）
* `04-051` → OK
* `69-036` → OK
* `70-007` → OK
* `70-010` → OK
* `70-013` → OK
* `70-015` → 不足（`js/core/CompoundPathRenderer.js:3-4` に、`CanvasManager`から分けた理由（`node --test`で確かめるため）と「`CanvasManager`が呼ぶ向き」はある。書かれていない部分：`core/`内で処理が規則・レンダラーを import する向き（もう一方の側）。:4 は`CanvasManager`が呼ぶ側だけ）
* `A1-166` → OK
* `A1-1058` → OK
* `A3-5579` → OK（書かない理由が成り立つ）（`PROJECT_ARCHITECTURE.md` を `grep -n 複合パス` して0件で、資料の本文は「複合パス」を使わない。「効いている複合パス」の定義は `js/core/CompoundPathRules.js` の `listCompoundPaths`・typedef `CompoundPath`）
* `18-019` → OK
* `63-018` → OK
* `69-005` → OK
* `A3-5581` → OK
* `69-010` → OK
* `A3-5587` → OK
* `69-026` → OK
* `69-029` → OK
* `69-032` → OK
* `69-034` → OK
* `69-037` → OK
* `69-039` → OK
* `A1-943` → OK
* `A1-1057` → OK
* `A3-5605` → OK
* `A1-1004` → OK（書かない理由が成り立つ）（切り出しの理由（`node --test`で確かめるため）を各規則のファイルが書いている：`js/core/ScaleHandleRules.js:4`「`core/`の状態を持たない規則に置く理由：判定・計算を`node --test`で確かめるため」、`js/core/RotationRules.js:4` 同文、`js/core/SelectionRules.js:4`「…規則を`node --test`で確かめる」、`js/core/PointHitRules.js:103`、`js/core/CursorShapeRules.js:35`。`grep -n "node --test" js/core/*.js` で18ファイル。資料1章の `core/` 行 `PROJECT_ARCHITECTURE.md:24` に理由は無い）
* `35-044` → 不足（`js/core/CursorShapeRules.js:35` に「判定表を`node --test`で確かめるため、`InputTracker`だけが使う状態のない規則として`core/`に置く」はある。書かれていない部分：「（`PointHitRules`と同じ形）」。:11 の `PointHitRules` は型の正本の参照で、置き方が同じとは書いていない）
* `35-024` → OK
* `35-026` → OK
* `35-035` → 不足（`js/core/CursorShapeRules.js:17-19` `CursorShapeInput` に「値で受けると、呼ばれない場面でも…の評価が起きる（どちらも副作用のない照会）」はある。書かれていない部分：「`main.js`の生成順の制約と食い違う」。記録（02a タスク18 L999）は、実コードの制約とは別の話なので書かなかったとしている。6章に挙げる）
* `35-042` → OK
* `A3-093` → OK
* `20-005` → 不足（`js/core/DisplayState.js:70` `isOutline` の JSDoc に「`InputTracker`へ注入する照会に使い、`main.js`で否定を書かないために持つ」はある。書かれていない部分：`isFloatWindowsVisible`（:78-81 の JSDoc に用途の記述が無い。`grep -rn isFloatWindowsVisible js` の使い手は `wiring/DisplayWiring.js`・`wiring/ItemListWiring.js` で、`InputTracker`への注入ではない）。要旨の「`isFloatWindowsVisible`も`InputTracker`へ注入する照会」自体が実コードと合わない可能性があり、6章に挙げる）
* `20-015` → OK
* `20-018` → OK
* `20-019` → OK
* `A1-840` → OK
* `A3-2111` → OK
* `A3-2184` → OK
* `A3-2113` → OK
* `A3-6074` → OK
* `A3-6077` → OK
* `09-007` → OK
* `09-009` → OK
* `A3-3681` → OK
* `06-052` → 不足（`js/core/FocusKeyYieldRules.js:3-4` 先頭は、ファイル全体として「`HTMLInputElement`・`HTMLButtonElement`等のDOMの型に依存するため、`node --test`では…関数を呼べない」。書かれていない部分：`isSpaceOperatedInputElement`・`isToggleButtonElement`・`isSpaceYieldedElement` の3つがそれぞれ何に依存し、テストできないかの記述（各関数の JSDoc に `node --test` の記述が無い）。`isTextInputElement` を含む全関数への一般則でしかない）
* `16-509` → OK
* `33-020` → OK
* `21-012` → 不足（`js/core/GridSpacingRules.js` 先頭に書かれているのは「`CanvasManager`からは規則だけを取り出せないので、状態を持たない規則として別に置く」（:3-4）と「グリッド・定規・ステータスバーで共有」（:2-3）まで。書かれていない部分：使い手の名前（`RulerRenderer`・`DisplayWiring`）。`grep -n "RulerRenderer\|DisplayWiring" js/core/GridSpacingRules.js` は0件）
* **推測・所見**: 経緯の言い方（Phase 番号・「従来」「以前」など）は、判定した書いた先のコメントに見つからなかった。`js/core/CursorShapeRules.js` の `resolveCursorShape` の JSDoc の「(7)欠番（図形ごとのハンドルの枝は消した）」は前の形に触れる言い方だが、一覧の番号（`35-024`〜`A3-093`）の要旨とは別の文なので、今回の判定には使わない（要件4で扱う候補）。

### タスク8: 要件1・2 照合（`js/core/` GroupCollapseRules〜InputModes）
* **調査内容**: 番号の一覧 task8_ids.md の27番号（要件1が25、要件2が2）について、記録の書いた先の `js/core/GroupCollapseRules.js`・`GroupSelectionRules.js`・`GroupTreeRules.js`・`HistoryManager.js`・`InputModes.js` を開き、要旨の事実を照合した。`A3-588` は補足の記録が指す `js/edit/CanvasLibrary.js`・`js/main.js` も開いた。`A3-656` は相手 `A3-588` の書いた先の `HistoryManager` クラスのコメントで、消した行の要旨を照合した。`08-020` は `grep -rnE "commitEdit\([^)]+\)" js/` で、引数つきの呼び出しが `js/edit/NudgeEditor.js:121` だけ（ほかは定義と NudgeEditor のコメント）であることを確かめた。`A3-588` の折りたたみの自動保存は `grep -n "折りたたみ" js/edit/CanvasLibrary.js js/main.js`（5件）で確かめた。`58-029` は `grep -nE "隠れ|ロック|全部|含めた" js/core/GroupSelectionRules.js` で、書かれていない部分を確かめた。ほかは書いた先に要旨が見つかったので、【探し方】の追加検索は不要だった。相違の印の行は無い。
* **事実（実コードの記述）**:
  * `59-004` → OK（`js/core/GroupCollapseRules.js:3`「閉じているときだけ collapsed: true のキーを持ち、開いているときはキー自体を持たない（作業データ・テストの形に合わせるため）」）
  * `59-016` → OK（`js/core/GroupCollapseRules.js:108` `withoutCollapsed` の JSDoc。collapsed のキーだけを取り除き compound は保つ・capture の document に compound が入る・履歴の前後比較・取り消しの対象・折りたたみと逆、のすべて）
  * `58-007` → OK（`js/core/GroupSelectionRules.js:13` `resolveGroupCandidates`）
  * `58-010` → OK（`js/core/GroupSelectionRules.js:33` `resolveSelectedGroupIds`「条件(3)があるので、中の図形が削除・結合で消えたときもフォルダは外れる」）
  * `58-013` → OK（`js/core/GroupSelectionRules.js:88` `resolveSelectedUnitIds`）
  * `58-029` → 不足（書かれていない部分：「選んでいるフォルダ・不変条件」の求め方。`js/core/GroupSelectionRules.js:90` `resolveSelectedUnitIds` には「隠れている・ロックされているものも含めた選択（isSelected・選んでいるフォルダの全部）から求める（変えられないものも一覧からは選べるため）」があり、まとまりの部分は書かれている。一方、不変条件を求める `resolveSelectedGroupIds`（`:28-40`）のコメントには、selectedIds が隠れている・ロックされているものも含めた選択であるという文が無い（`:37` は「変わった後の図形の選択」だけ）。`grep -nE "隠れ|ロック|全部|含めた" js/core/GroupSelectionRules.js` は `:90` と `:120`（別の文）のみ）
  * `A1-917` → OK（`js/core/GroupSelectionRules.js:14` `resolveGroupCandidates`「キャンバスのクリックでフォルダごと選ぶことは無い」）
  * `A2-1036` → OK（`js/core/GroupSelectionRules.js:13` `resolveGroupCandidates`。additive を受ける理由）
  * `A3-2042` → OK（`js/core/GroupSelectionRules.js:89` `resolveSelectedUnitIds`「まとまりを求めるのはここだけで、GroupEditor・ShapeOrderEditor・ClipboardController・InsertTargetRules・VectorModel・ItemListWiring が毎回ここで求める（ほかで数え直さない）」）
  * `57-028` → 不足（書かれていない部分：「状態を持つクラスが計算の規則まで抱える」という理由。`js/core/GroupTreeRules.js:3` 先頭の「置き場所の理由」には、VectorModel に持たせると edit/ が同じ計算を使えない・ItemTreeRules は kind のほか図形のプロパティを読まないため id を読む計算を置けない・状態を持たないこのファイルに置き edit/ は core/ の規則だけを import して動かす、はあるが、VectorModel が状態を持つクラスであることを理由にする部分は無い）
  * `A1-1050` → OK（`js/core/GroupTreeRules.js:3`。ItemTreeRules が kind のほか図形のプロパティを読まない約束と、itemIdOf・wrapUnits など id を読む計算をここに置く理由）
  * `08-017` → OK（`js/core/HistoryManager.js:34` `HistoryCallbacks`「取得・適用を注入にするのは、`core/`から`io/`をimportしないため」）
  * `08-020` → OK（`js/core/HistoryManager.js:150` `commitEdit`「渡す呼び出し元は`NudgeEditor`だけ」。実コードも `js/edit/NudgeEditor.js:121` だけ）
  * `08-025` → OK（`js/core/HistoryManager.js:148-149` `commitEdit`）
  * `A3-588` → OK（`js/core/HistoryManager.js:47-50` `HistoryManager` に記録しない操作の一覧が全部ある（直前に使った値の変更・選択系・描き込む先・折りたたみ・ホバー・パン・ズーム・表示の切り替え・モード切替・コピー・出力・開く・キャンバスの切り替え）。折りたたみの自動保存の文（`onCollapsedChange`→`requestSave()`）は HistoryManager には無いが、記録の書いた先の列に挙がっている `js/edit/CanvasLibrary.js` `CanvasLibrary` の「■ 自動保存」`:83-84`「履歴によらない`requestSave()`（折りたたみの変化。折りたたみは履歴に記録しないため、main.jsが`model.onCollapsedChange`でつなぐ）」と、`requestSave()` の JSDoc（`:618` 付近）にある。`js/main.js:554-555` にも同趣旨のコメントがある）
  * `A3-656` → OK（相手 `A3-588` の書いた先 `js/core/HistoryManager.js:47-50` `HistoryManager` に「選択系・折りたたみ・ホバー」を含む記録しない操作の一覧がある）
  * `A3-592` → OK（`js/core/HistoryManager.js:145-146` `commitEdit`）
  * `A3-3025` → OK（`js/core/HistoryManager.js:147` `commitEdit`）
  * `06-253` → OK（`js/core/InputModes.js:20` `InputState`。端点への吸い付き・'move' のカーソル・頂点の押下時の位置の記憶）
  * `A3-3632` → OK（相手 `06-253` の書いた先 `js/core/InputModes.js:20` `InputState`。消した行の要旨の理由3点がすべてある）
  * `06-303` → OK（`js/core/InputModes.js:21` `InputState`）
  * `19-012` → OK（`js/core/InputModes.js:5-9` 先頭の責務定義とは別のコメントブロック）
  * `32-009` → OK（`js/core/InputModes.js:37` `CANCELABLE_DRAG_STATES`）
  * `32-012` → OK（`js/core/InputModes.js:38` `CANCELABLE_DRAG_STATES`）
  * `32-022` → OK（`js/core/InputModes.js:6-7` 先頭のコメントブロック）
  * `A3-4031` → OK（`js/core/InputModes.js:19,21` `InputState`。`ROTATING_SELECTION` の説明と、別の状態にした理由）
  * `A3-2691` → OK（`js/core/InputModes.js:49` `OperationMode`）
* **推測・所見**: `A3-3632` の表の要旨は「頂点のハンドルの DRAGGING_HANDLE に載せない理由」と読めるが、`InputModes.js:20` は「拡大縮小・回転を DRAGGING_HANDLE に載せない理由」。理由の3点は同じなので `OK` にした（要旨の言い回しの誤りは表の側）。`A3-588` の書いた先は複数（HistoryManager・CanvasLibrary）にまたがり、`02d` の記録は「書かなかった（すでに書いてある）」で、理由は `js/main.js:554` と CanvasLibrary のコメントで成り立つ。 `08-025` の要旨の「serialize」は、書いた先では `capture`（スナップショットの取得）と書かれている。同じ事実の言い換えとして `OK` にした。
* **判定ごとの件数**: OK 25／OK（場所違い）0／OK（書かない理由が成り立つ）0／不足 2（`58-029`・`57-028`）／欠落 0／経緯 0／相違 0／記録なし 0。合計 27（一覧の番号の数 27 と一致）。

### タスク9: 要件1・2 照合（`js/core/InputTracker.js`）
* **調査内容**:
  * 番号の一覧 `task9_ids.md` の62個（要件1 59・要件2 3）をすべて判定した。`js/core/InputTracker.js`（166,024 バイト）は、`grep -n "^    (get |async )?#?[A-Za-z]+\(.*\) \{"` でメソッドの行を引いてから、冒頭〜2035行（クラスのJSDoc・フィールド・コンストラクタ・公開API・イベントハンドラ・左ドラッグ）を開いて確かめた。`js/core/PressActionRules.js` は `A1-843` の確認のため `grep -n "選択集合外|選択集合の外|押した時点|Alt|複合パス"`（3件）で当たりを付けた。
  * 漏れの探し方（`A3-077` の全選択・選択の反転）：`grep -rn "図形ごとに判定|複合パスを見ず|複合パスは見ず|複合パスの当たり" js`（1件。`InputTracker.js:1917` の `#commitMarquee` のみ）、`grep -n "複合パス" js/core`（40件で打ち切り。当たり分類・範囲選択の判定に関わる文は `InputTracker.js:1917` のみ）、`grep -n "ensureSelectMode" InputTracker.js`（1件。`:848`）、`grep -n "'default'|ensureSelectMode" InputTracker.js`（`'default'` は0件）、`grep -n "フォルダ" InputTracker.js`（9件。Alt+ドラッグの文に「フォルダ」は無い）。
  * `InputTracker` の単体テストが無いという `06-587` の文は、`Glob test/**/InputTracker*` が0件で、成り立つことを確かめた。
  * 一覧に相違の印の行は無い（末尾の5章の抜き出しも無い）。
* **事実（実コードの記述）**:
  * `06-092` → OK（`js/core/InputTracker.js` `deleteLastLinePointOrSelection` の JSDoc :917-918「メニューの「削除」（deleteSelectionOrVertices）・切り取り（deleteSelection）はどちらもIDLE状態でだけ受理するため、線を引いている途中の点は消さない」）
  * `06-224` → OK（`#vertexDragOrigins` の JSDoc :437-438「ドラッグ中に図形が入れ替わる経路は無く、押下時に求めた頂点インデックスは追従でも有効」）
  * `06-226` → OK（`#vertexDragOrigins` の JSDoc :440-441「状態の所有者を分けるときも遷移のたびに消す対応を崩さない」）
  * `06-263` → OK（`#scaleDrag` の JSDoc :450）
  * `06-312` → OK（`#rotateDrag` の JSDoc :459-460）
  * `06-338` → OK（`getRotationDragView` の JSDoc :705「返す控えは保存・履歴・VectorModelに持たせず、InputTrackerのドラッグ中（#rotateDrag）だけが持つ」）
  * `06-554` → OK（`InputAssist` の `getReferencePoint` の項目 :162-163「拡大縮小の経路は基準点を使わない（呼ばない）」）
  * `06-643` → OK（`#unitSnapHandleOrigin` の JSDoc :428「DRAGGING_HANDLEと寿命が同じ作業用フィールドで、状態の所有者を分けるときも遷移のたびに消す対応を崩さない」）
  * `06-644` → OK（`InputAssist` の `getUnitSnapStep` の項目 :157「コンストラクタからは呼ばない」）
  * `06-649` → OK（コンストラクタの JSDoc 第6引数 `isFillHitExcluded` :476-477「切り替えた直後のホバーの強調・カーソルの形は、次にマウスを動かすまで前のまま」）
  * `24-027` → OK（`hasCtrlModifier` の JSDoc :209「読むのはマウスのイベントのCtrlだけで、キーボードのCtrlはKeyboardShortcutsが別に読む」）
  * `24-024` → OK（`InputTracker` クラスの JSDoc :249「キャンバスのmouseleaveは購読しないため、…ホバーの強調は解除しない（ホバーの強調がキャンバスの外で残る）」）
  * `A2-1063` → OK（`#rotateDrag` の JSDoc :461「保存しない・履歴に入れない・作業データに入れない・VectorModelに持たせない」）
  * `A2-1066` → OK（`#rotateDrag` の JSDoc :462「回した結果は図形の座標そのものに入り、回した角度は図形に残らない」）
  * `A3-134` → 不足（`InputAssist` の `isPickingShape` の項目 :152-153「取り込んだ直後・待ち受けを始めた直後のカーソルの形は、次にマウスを動かすまで前のまま（待ち受けの開始・終了ではカーソルを再評価しない。選択モード以外から待ち受けを始めるときは、先に選択モードへ切り替える setMode がカーソルを再評価する）」。書かれていない部分：`'default'` へ変わる旨・`ensureSelectMode` の名前（項目 :150-153 には無く、`ensureSelectMode` は別のメソッド `finishLineDrawing` の JSDoc :848 にあるだけ）。6章へ）
  * `A3-553` → OK（クラスの JSDoc の回転の段落 :287-288「離して取り消し1件（取り消し1回で回す前に戻り、選択は回す前のまま）…閾値以内で離したときは図形を変えず記録もしない」）
  * `A3-1213` → OK（`hitTolerance` の JSDoc :575「線の結合の許容距離（…JOIN_TOLERANCE_SCREEN_PX）と同じ5pxだが、別の定義」）
  * `A3-1518` → OK（`#drawEndSnap` の JSDoc :400-402「クリック位置で取り直さない。作成途中の終点は直前のmousemoveの位置で確定しており、取り直すと吸い付きなしの直線の終点が変わるため」）
  * `A3-1551` → OK（`#drawEndSnap` の JSDoc :401-403 と `#dragSnap` の JSDoc :418-419「吸い付いた状態で止めてからCtrlを押して…結合・閉じる。マウスを動かせば外れる」）
  * `A3-2202` → OK（書かない理由が成り立つ）（クラスの JSDoc :249「ホバーの強調は解除しない」に同じ事実がある）
  * `A3-2214` → OK（`#duplicateOnMove` の JSDoc :386「この記憶と移動量の作業用フィールドは作業データ・履歴・ブラウザの保存先に入れない」）
  * `A3-2238` → OK（クラスの JSDoc :250-251「Shiftが効くのは…だけで、頂点のハンドルのドラッグ・範囲選択・図形の作成（線を引いている途中の付いてくる線の先を除く）・パンには効かない」）
  * `A3-2241` → 不足（クラスの JSDoc :252「Alt+ドラッグの複製は選択集合の中の図形の本体を押したときだけ始まる。選択集合の外の図形の本体の上の押下は（Altを押していても）何も始めない」。書かれていない部分：フォルダ（:252 は「選択集合の中の図形の本体」で、フォルダの語が無い）。6章へ）
  * `A3-2291` → OK（クラスの JSDoc :253）
  * `A3-2541` → OK（クラスの JSDoc :254-255「丸めを当てるのは入力の入口…だけで、既存の図形の座標（開いただけ・スナップを切り替えただけでは変わらない）・読み込み・出力・貼り付け・複製のずらし量には当てない」）
  * `A3-2606` → OK（相手 `A3-2541` の書いた先 クラスの JSDoc :254-255 に「既存の図形の座標…読み込み・出力…には当てない」。書き出し時の丸めも「出力」に当たる）
  * `A3-2630` → OK（相手 `A3-2541` の書いた先 クラスの JSDoc :254-255 に、既存の図形・読み込み・出力・貼り付け・複製のずらし量に当てない旨が全部ある）
  * `A3-3248` → OK（`removeLastLinePoint` の JSDoc :864「点を消した後、付いてくる線の先は消す前の位置のままで、照会結果と表示は消える（キーのイベントはカーソル位置を持たないため）」）
  * `A3-3252` → OK（`finishLineDrawing` の JSDoc :847-848「ensureSelectModeの経路（全選択・貼り付け・同じ位置に貼り付け・選択の反転）・prepareSwitch・prepareInsert・performRedo・onImport」は本メソッドを通らず、setMode・abortOngoingOperationが線を捨てる）
  * `A3-3295` → OK（`removeLastLinePoint` の JSDoc :865「最後の点を消した直後にマウスを動かさずクリックすると、その位置に点が打たれる（吸い付かない。…）」）
  * `A3-3677` → OK（`isPickingShape` の項目は用途（スポイト）を知らない形で一般化して書いている（`InputTracker` は用途を知らない。「スポイト」の名は `js/core/KeyboardShortcuts.js:155` 側にある）。`isPickingShape` の項目 :150-152「押下は何も始めず、クリックは…pickShape へ渡すだけ…カーソルは'cell'。外枠とハンドルは待ち受け中も出たままで、押下だけが何も始めない」。(3a) が (3b) より前の順序は `handleClick` :1220-1221「当たり分類の直後・外枠のハンドルの判定より前」と `handleMouseDown` :1108-1109 にある）
  * `A3-4638` → OK（`hasCtrlModifier` の JSDoc :210-211「macOSのCtrl＋クリックはブラウザが右クリックの扱いにするため、追加・解除は⌘＋クリックで行う」）
  * `06-189` → OK（`handleClick` の JSDoc :1238-1239「最大2回で、再描画も2回になるが見た目・結果に違いは無い。Ctrlありの本体のクリックは頂点の選択を空にしないため1回」）
  * `06-240` → OK（`#applyLeftDragUpdate` の JSDoc :1697「位置が得られない…アンカーだけがカーソルへ追従する（通常は通らない退避）」）
  * `06-321` → OK（`handleClick` の JSDoc :1253「回転は始まらず、#isEditOpenが偽のため確定の処理も走らない」）
  * `06-326` → OK（`#applyRotateUpdate` の JSDoc :1808）
  * `06-514` → OK（`#applyScaleUpdate` の JSDoc :1781）
  * `06-526` → OK（`handleMouseMove` の JSDoc :1027「このホバー・カーソルの形はCtrlで変えない」）
  * `06-578` → OK（`handleDoubleClick` の JSDoc :1347）
  * `06-587` → OK（`handleDoubleClick` の JSDoc :1349-1351。`InputTracker` の単体テストが無いことは `Glob test/**/InputTracker*` が0件で確認）
  * `06-622` → OK（`handleWheel` の JSDoc :1414）
  * `06-629` → OK（`#resetSnapState` の JSDoc :1009）
  * `06-634` → OK（場所違い）（`handleClick` の JSDoc :1207-1209 に描き終え側（直前の `#drawEndSnap`・Ctrlを押してクリックしても結合）はあるが、「離したとき」側は `#dragSnap` の JSDoc :417-419「離すときは照会し直さないため、吸い付いた状態で止めてからCtrlを押して離しても、この保持した結果で結合・閉じる」にある）
  * `A3-077` → 不足（`#commitMarquee` の JSDoc :1917「複合パスは見ず、図形ごとに判定する。複合パスの当たりはクリック・押下・ホバー・カーソルの当たり分類#classifyPointだけ」は範囲選択のみ。書かれていない部分：全選択（`selectAll` の JSDoc :799-804 に無い）・選択の反転が複合パスを見ず図形ごとに判定する旨。`grep -rn "複合パスは見ず|図形ごとに判定" js` は :1917 の1件のみ）
  * `A3-114` → OK（`#resolveMoveDelta` の JSDoc :1764「毎回の追従のイベントで求め直すため、途中でShiftを離すとカーソルの位置へ戻り、押すとその時点から限定される」。Shift を見るのは追従のたびのイベントでキーの購読はしない旨は `#applyLeftDragUpdate` の JSDoc :1676）
  * `A3-118` → OK（書かない理由が成り立つ）（`#applyLeftDragUpdate` の JSDoc :1675「閾値分の移動量は閾値超過時の最初の更新でまとめて反映される」）
  * `A3-133` → OK（`handleMouseMove` の JSDoc :1026「クリックした図形を外へ渡す待ち受け中（isPickingShapeが真）も同じ」＝ホバーの強調を出す）
  * `A3-177` → OK（`handleClick` の JSDoc :1254-1255 に絞らない箇所の範囲（選択集合そのものを見る箇所と id 引きの getShapes()）があり、理由は「クラスのJSDocのCtrl+クリックの段落」＝:253 を指す）
  * `A3-1545` → OK（`#resetSnapState` の JSDoc :1008-1009「表示を消す責任は本クラスにある。作業用フィールドの寿命は入力状態（DRAWING・DRAGGING_HANDLE）と同じで、状態の所有者を分けるときも遷移のたびに消す対応を崩さない」）
  * `A3-1556` → OK（`#beginMoveSelection` の JSDoc :1593「端点への吸い付き（吸い付くだけも）を照会しない」）
  * `A3-1564` → OK（`handleWheel` の JSDoc :1414-1415）
  * `A3-2233` → OK（書かない理由が成り立つ）（`#applyScaleUpdate` :1781 と `#applyRotateUpdate` :1808 の両方に同じ事実がある）
  * `A3-2525` → OK（`handleClick` の JSDoc :1206「打つ点の位置はクリック位置で取り直さず、直前のmousemoveで決めた付いてくる線の先」）
  * `A3-2526` → OK（`handleClick` の JSDoc :1216-1217「直線は両端・矩形は4隅・円と弧は中心と半径・曲線のパスは打った点のそれぞれが単位の倍数になる」）
  * `A3-2620` → OK（`#applyLeftDragUpdate` の JSDoc :1698-1699）
  * `A3-2744` → OK（`#applyLeftDragUpdate` の JSDoc :1693-1694）
  * `A3-2761` → OK（`handleClick` の JSDoc :1239-1240「2回になるのは…別々のメソッドで変えるためで、1回にまとめるにはVectorModelへ専用のメソッドが要る」）
  * `A3-4020` → OK（`handleMouseMove` の JSDoc :1025-1026「ホバーは外枠のハンドルの下でも、回転の範囲の上でも解除せず、図形の本体のホバーの強調を出す」）
  * `A3-4101` → OK（相手 `A3-4020` の書いた先 `handleMouseMove` の JSDoc :1025-1026 に、回転の範囲の上でも図形の本体のホバーの強調を出す旨がある）
  * `A3-5161` → OK（`handleDoubleClick` の JSDoc :1348）
  * `A1-841` → OK（書かない理由が成り立つ）（クラスの JSDoc :249）
  * `A1-843` → OK（Shiftでの正方形・正円は無い＝`#resolveDrawnLineEnd` の JSDoc :991。選択集合外の押下は何も始めない＝クラスの JSDoc :252 と `js/core/PressActionRules.js:24`。押した後のAltは見ない＝`#duplicateOnMove` の JSDoc :385 と `PressActionRules.js:28`）
* **推測・所見**:
  * `A3-134`・`A3-2241` は、書かれていない語があるため `不足` にした（`A3-134`：`'default'`・`ensureSelectMode`／`A3-2241`：フォルダ。下の6章に同じ内容）。
* **判定ごとの件数**:
  * `OK` 54／`OK（場所違い）` 1（`06-634`）／`OK（書かない理由が成り立つ）` 4（`A3-2202`・`A3-118`・`A3-2233`・`A1-841`）／`不足` 3（`A3-077`・`A3-134`・`A3-2241`）／`欠落` 0／`経緯` 0／`相違` 0／`記録なし` 0。合計 54＋1＋4＋3＝62（一覧の番号の数 62 と一致）。

### タスク10: 要件1・2 照合（`js/core/` InsertTargetRules〜ItemTreeRules）
* **調査内容**:
  * 番号の一覧 `task10_ids.md`（52番号。要件1が51、要件2が1）の記録の書いた先（`js/core/InsertTargetRules.js`・`ItemAttributeRules.js`・`ItemListRules.js`・`ItemPlaceRules.js`・`ItemRowRules.js`・`ItemStateRules.js`・`ItemTreeRules.js`）を、現在の `HEAD` のファイルで開いて行番号を確かめた。
  * 記録の書いた先に要旨の一部が無かった番号（`47-042`・`A1-1047`）は、次の式で `js/core/` を `grep` した（件数）：`吸い付き`（`core/` 全体で多数。表示・ロックの効く先を述べるのは `VectorModel.js:283` と `ItemStateRules.js:35`）／`elements.*bounds|bounds.*elements`（1件：`VectorModel.js:283`）／`選択`（`ItemStateRules.js` は先頭4行目のみ）／`二重`（10件。名前の規則を VectorModel と io/ で二重に持たない旨の文は無い）／`ItemAttributeRules`（`js/io/` で `DocumentSerializer.js:8` の import のみ）。
  * `64-016` の `#pickRemovable`・`resolveDuplicatePlace` は `js/edit/ClipboardController.js`（157・162・258・303行）で実在を確かめた。
  * 番号の一覧に相違の印の行は無い。
* **事実（実コードの記述）**:
  * `54-009` → OK（`InsertTargetRules.js:79` `resolveNextInsertTarget` の JSDoc「選んでいるまとまりが1つ以上あれば、描き込む先は必ず選んでいるまとまりの一番上の行になるので、選択と食い違う状態を作れない」）
  * `54-023` → OK（`InsertTargetRules.js:4` 先頭「貼り付け・複製の入る場所も描き込む先の言葉（場所）で決まるので、このファイルに置く」）
  * `64-016` → OK（`InsertTargetRules.js:158-161` `resolveDuplicatePlace`。Alt＋ドラッグの複製に変えられるまとまりのidを渡す・ロックしたフォルダの中へ入って動かせなくなるのを防ぐ・複製は必ず変えられる、のすべて）
  * `A1-927` → OK（`InsertTargetRules.js:81`「描き込む先を隠したフォルダ・ロックしたフォルダの外へずらすことも、描けないことの知らせも無い」）
  * `A2-091` → OK（`InsertTargetRules.js:80`）
  * `A2-1082` → OK（`InsertTargetRules.js:79`）
  * `A3-4693` → OK（`InsertTargetRules.js:82-83`）
  * `A3-4695` → OK（`InsertTargetRules.js:84`）
  * `10-008` → OK（`ItemAttributeRules.js:64` `labelOf`「曲線のツールで点を2つだけ打って終えた線は `type` が line なので『直線 n』になる」）
  * `47-011` → OK（`ItemAttributeRules.js:77` `resolveItems`）
  * `47-032` → OK（`ItemAttributeRules.js:127` `applyItemRename`）
  * `47-044` → OK（`ItemAttributeRules.js:3` 先頭「VectorModel・作業データ形式・図形固有のプロパティ名を知らない」）
  * `A2-068` → OK（`ItemAttributeRules.js:78` `resolveItems`。type ではなく名前の文字列・種別が変わった「直線 2」・フォルダの名前も数える・重複は許す、のすべて）
  * `A3-2275` → OK（書かない理由が成り立つ）（記録「すでに書いてあった」。`ItemListRules.js:10` `ROW_PRESS_ACTION` の JSDoc「`NONE`はこの規則の結果として何もしない（ツール・選択・引いている途中の線に触れない）」を開いて確かめた）
  * `48-013` → OK（`ItemListRules.js:10`）
  * `48-015` → OK（`ItemListRules.js:157` `isListLocked`。loading は起動時だけ真・切り替え中は busy・名前の変更・削除の間も busy・切り替えと区別する照会は無い）
  * `48-022` → OK（`ItemListRules.js:171-172` `ROW_HOVER_ACTION`）
  * `48-026` → OK（`ItemListRules.js:226` `canStartNameEdit`）
  * `48-042` → OK（`ItemListRules.js:65` `canStartRowDrag`「フォルダのある絵でも始める」）
  * `48-051` → OK（`ItemListRules.js:143` `shouldSelectPressedRow`）
  * `48-061` → OK（`ItemListRules.js:158` `isListLocked`「アイテムの `locked` とは別の言葉で、混同しない」）
  * `48-072` → OK（`ItemListRules.js:4` 先頭「判定を `wiring/`（判定を持たない）にも `palette/`（何も import しない）にも置けず、`node --test` で確かめるため」）
  * `61-037` → OK（`ItemListRules.js:185` `resolveRowHover`）
  * `63-025` → OK（`ItemListRules.js:155,158` `isListLocked`）
  * `A3-5100` → OK（相手 `63-025` の書いた先 `isListLocked` `ItemListRules.js:155`「読み込み中・キャンバスの切り替え中など」・`:158`「アイテムの `locked` とは別の言葉で、混同しない」。要旨の「（鍵）」はロックの言い換えに当たり、相手の書いた先は `isListLocked`・`locked` を名指ししているので足りる）
  * `A3-031` → OK（`ItemListRules.js:156` `isListLocked`。対象の5操作と覆いの要素を足さないこと）
  * `A3-2757` → OK（`ItemListRules.js:24` `resolveRowPressAction`）
  * `A3-4581` → OK（`ItemListRules.js:171-172` `ROW_HOVER_ACTION`）
  * `A3-4625` → OK（`ItemListRules.js:226,230` `canStartNameEdit`。`Ctrl`・`Shift` は `hasModifier` の説明に書かれている）
  * `A3-4627` → OK（`ItemListRules.js:26` `resolveRowPressAction`）
  * `A3-4634` → OK（`ItemListRules.js:25` `resolveRowPressAction`）
  * `62-018` → OK（`ItemPlaceRules.js:3` 先頭）
  * `62-025` → OK（`ItemPlaceRules.js:4` 先頭「置き場所の理由」）
  * `61-007` → OK（`ItemRowRules.js:66` `buildItemRows`）
  * `61-012` → OK（`ItemRowRules.js:129-131` `resolveRowIndent`。見積もりで実測ではない・式・図形≒50px・フォルダ約42px）
  * `61-030` → OK（`ItemRowRules.js:25` `ItemRow` の `compound`）
  * `61-039` → OK（`ItemRowRules.js:64` `buildItemRows`）
  * `61-044` → OK（`ItemRowRules.js:65` `buildItemRows`）
  * `61-047` → OK（`ItemRowRules.js:4` 先頭）
  * `A3-5009` → OK（`ItemRowRules.js:128` `resolveRowIndent`）
  * `47-042` → 不足（書き先 `ItemStateRules.js:35-37` `listItemStates` は「描画・当たり判定・変更・端点への吸い付き・書き出し・一覧の見た目」。書かれていない部分：「選択」、書き出しの `elements`・`bounds`。同じ文は `js/core/VectorModel.js:283` にある）
  * `63-004` → OK（`ItemStateRules.js:81` `listEditableShapes`）
  * `63-015` → OK（`ItemStateRules.js:3-4` 先頭。状態を持たない・DOMにも触れない・知らないものの列挙）
  * `63-021` → OK（`ItemStateRules.js:34-37` `listItemStates`）
  * `A1-928` → OK（`ItemStateRules.js:130` `resolveLockToggle`）
  * `A1-1047` → 不足（記録は「書かなかった（理由：置く理由で `ItemTreeRules.js:4` にある）」。`ItemTreeRules.js:4` には VectorModel に持たせない・io/・edit/ が同じ計算を使う理由だけがある。書かれていない部分：判定を `wiring/`・`palette/`・`main.js` へ持ち込まない理由、名前の規則を VectorModel と io/ で二重に持たない理由。`wiring/`・`palette/` の理由は `ItemListRules.js:4`・`ItemRowRules.js:4` にあるが `main.js` は無い。理由が成り立たないので「書かなかった」は不可）
  * `46-031` → OK（`ItemTreeRules.js:3`）
  * `46-046` → OK（`ItemTreeRules.js:4`）
  * `A1-915` → OK（`ItemTreeRules.js:38` `ITEM_KIND`）
  * `A2-047` → OK（`ItemTreeRules.js:31` `Item`）
  * `A2-065` → OK（`ItemTreeRules.js:57` `toItems`）
  * `A2-107` → OK（`ItemTreeRules.js:32` `Item`）
* **推測・所見**:
  * `A1-1047` は、`ItemTreeRules.js:4` が入れ子の計算の理由を書く一方、`ItemListRules.js:4`・`ItemRowRules.js:4` が行の判定を `core/` に置く理由を書く。表の要旨（フォルダ・一覧の規則すべてに共通の理由）を足すなら、`ItemAttributeRules.js` 先頭（名前の規則を VectorModel と io/ で二重に持たない）と、`main.js` を含む理由の言い方を決める必要がある。
  * `47-042` の足りない語（選択・`elements`・`bounds`）は `VectorModel.js:283` に同じ文があるので、`listItemStates` の JSDoc に足すか、持ち主を `VectorModel.js:283` と見なして場所違いにするかを直しの一覧で決める。
* **判定ごとの件数**:
  * `OK` 49／`OK（場所違い）` 0／`OK（書かない理由が成り立つ）` 1（`A3-2275`）／`不足` 2（`47-042`・`A1-1047`）／`欠落` 0／`経緯` 0／`相違` 0／`記録なし` 0。合計 52（番号の一覧と一致。判定の行を数え直した）。

### タスク11: 要件1・2 照合（`js/core/` KeyboardShortcuts〜PointHitRules）
* **調査内容**:
  * 一覧 `task11_ids.md` の47個（要件1 44・要件2 3）を、記録の書いた先のファイルを実際に開いて判定した。開いたファイル：`js/core/KeyboardShortcuts.js`・`ListDragRules.js`・`ListSelectionRules.js`・`MenuBarRules.js`・`MenuItemRules.js`・`MoveDirectionRules.js`・`NudgeTargetRules.js`・`PointHitRules.js`、場所違いの確認に `SidePanelLayoutRules.js` の先頭、`main.js:692-698`。
  * 探した式と件数：`resolveNudgeTarget|NudgeTargetRules`（`js/` 全体で 18 件。使い手は `NudgeEditor`・`PositionInputEditor`・`TransformInputEditor`・`VertexTargetRules`）／`Arrow|nudge|Nudge`（`InputTracker.js` で 0 件）／`ボタンを持たず|ボタンの配線|ボタンは無い|ボタンを置かない|ボタンが無い|ボタンは持たない`（`js/`・`test/` で 7 件。`MenuItemRules.js:98` と無関係の箇所のみ。`index.html`・`main.js`・`CanvasPalette` のボタンの配線が無いことを述べる文は無い）／`MenuItemRules|MenuBarRules`（`js/` 全体で 18 件。`MenuItemRules.js` 先頭・`MenuBarRules.js` 先頭の記述と使い手が合う）／`SHORTCUT_BINDINGS|KeyboardShortcuts`（`test/core/MenuItemRules.test.js` で 4 件。突き合わせるテストは実在）／`getEditableShapes`（`InputTracker.js` で 5 件）。
  * `A1-1067` は表の文が `KeyboardShortcuts.menu.test.js` と書くが、実コードでは `test/core/MenuItemRules.test.js` が突き合わせる（02a の5章に記録あり）。実コードの事実が書かれていれば `OK` とした。
* **事実（実コードの記述）**:
  * `02-836` → OK（`KeyboardShortcuts.js:88-89` `ShortcutActions` の `duplicate`：「ドラッグ中を自ら判定せず、ドラッグ中は受理判定により呼ばれないだけ」）
  * `02-837` → OK（`KeyboardShortcuts.js:80` `paste`：「paste・pasteInPlace・duplicateはドラッグ中を自ら判定しない（undo・redoはコールバックの中で判定する）」）
  * `02-838` → OK（`KeyboardShortcuts.js:80-81` `paste`：「ボタン等ショートカット以外から呼ぶ場合は、呼び出し側でドラッグ中かを判定すること」。`:89` の `duplicate` も同じ）
  * `07-027` → OK（`KeyboardShortcuts.js:195-196`：「actionを4つに分けるのはcore/がedit/の操作の値（ShapeOrderOperation）を知らないため（main.jsがperformShapeOrderへつなぐ）」）
  * `07-135` → OK（`KeyboardShortcuts.js:259` `findCancelableDragBinding`：「node --testで確かめるためにexportする」）
  * `07-149` → OK（`KeyboardShortcuts.js:260-261`：Ctrl+Esc・Alt+Esc・Ctrl+Shift+Esc を OS が先に使い keydown が届かないことがある → フォーカスが外れた中断として DragTracker の blur の中断で引き始めの形に戻る）
  * `07-184` → OK（`KeyboardShortcuts.js:342-343` `#handleKeyDown` 手順5：「色の欄にフォーカスがある間は…中断しない。これはドラッグを始めた時点でフォーカスが色の欄に残っている場合に起こり得る」）
  * `A1-839` → OK（`KeyboardShortcuts.js:165-166` `SHORTCUT_BINDINGS`：全体を画面に収めるキー・100%専用のキー（Ctrl+1）・選択中の図形だけを画面に収める操作は無い、Ctrl+0 の `resetView` は倍率を1.0へ戻す）
  * `A1-899` → OK（`KeyboardShortcuts.js:167`：Ctrl＋矢印・Alt＋矢印は割り当てない（ブラウザ・OSの操作を通すため）、Shift＋矢印は「10px動かす」で占めているため方向の限定など別の操作は割り当てられない）
  * `A1-936` → OK（`KeyboardShortcuts.js:168-169`：ハサミのツール・点を足す専用のツール・点を足す・消すキー・分割・区間を消す・開くのキーは無い（点を足すのは頂点の選択でのダブルクリック、消すのは Delete・Backspace・メニューの「削除」、分割等はボタンだけ））
  * `A3-3010` → OK（`KeyboardShortcuts.js:122` `NUDGE_STEPS`：「動く量（1px・Shiftで10px）の定義はここ1か所だけで、ほかに同じ値を書かない」。`:131` `NUDGE_DIRECTIONS`：「4方向の符号の定義はここ1か所だけで、ほかに同じ値を書かない」）
  * `A3-3033` → OK（`KeyboardShortcuts.js:123` `NUDGE_STEPS`：「ここでのShiftは『10px動かす』の意味だけを持ち、移動方向の限定（Shift+ドラッグ）とは別」）
  * `A3-3040` → OK（要件2。消した行の要旨「Shiftは『10px動かす』の意味だけを持つ」は `KeyboardShortcuts.js:123` に書かれている）
  * `A3-4244` → OK（`KeyboardShortcuts.js:260-261`：keydown が届かない場合は、フォーカスが外れた中断として DragTracker の blur の中断で同じく引き始めの形に戻る）
  * `A3-4061` → OK（要件2。消した行の要旨「OSが先に使う組み合わせは keydown が届かない場合がある」は `KeyboardShortcuts.js:260` に書かれている）
  * `A3-4107` → OK（`KeyboardShortcuts.js:260`：Windows では Ctrl+Esc・Alt+Esc・Ctrl+Shift+Esc を OS が先に使い、ページに keydown が届かないことがある）
  * `A3-6139` → OK（`KeyboardShortcuts.js:333` `#handleKeyDown` 手順2b：「直線・曲線のツールで線を引いている途中にメニューを開いてEscで閉じても、線は消えない」。cancel の操作が呼ばれないことも `:332-333` に書かれている）
  * `A3-6168` → OK（`KeyboardShortcuts.js:334-335`：ボタンを押してもフォーカスが移らないブラウザでは、テキスト入力の欄にフォーカスを残したままメニューを開けることがあり、手順2が先に効いて Esc でメニューが閉じない（欄の外をクリックすれば閉じる））
  * `55-009` → OK（`ListDragRules.js:80-82` `resolveDropPlace`：丸め・小数の scrollTop・1px 未満届かない・例 498.4px・20行・498＋221.6＝719.6＜720）。表示倍率 125% 等は `:24` `SCROLL_END_TOLERANCE` にある
  * `55-010` → OK（`ListDragRules.js:83` `resolveDropPlace`：入れられない場所かどうか（自分の中など）はこの関数では見ない（`ItemPlaceRules.canMoveItems`。`ItemListRowDrag` が注入された `canDrop` で見る））
  * `55-023` → OK（`ListDragRules.js:4` 先頭：「行の操作の判定（ドラッグを始めてよいか等）は操作モードを知る `ItemListRules` に置き、ここには操作モードを知らない計算だけを置く」）
  * `A1-925` → 不足（`ListDragRules.js:84-85` `resolveDropPlace`：横の位置は深さを変えない、「ドラッグで重ねている間にフォルダが自動で開くこと」・キャンバスの上での重なり順のドラッグ・一覧から別のキャンバスへのドラッグは無い。書かれていない部分：要旨は「折りたたんだフォルダが自動で開くこと」だが、`:85` に「折りたたんだ」が無い）
  * `A3-4653` → OK（`ListDragRules.js:24` `SCROLL_END_TOLERANCE`：`maxScrollTop` との差の余裕 1px、表示倍率が125%等で `scrollTop` が小数になっても届くように）
  * `49-008` → OK（`ListSelectionRules.js:19-20` `resolveListClickSelection`：Ctrl で外したときも `anchorId` は `hitId`、外した行は選ばれていないので次の Shift では最初の選ばれている行が起点）
  * `49-019` → OK（`ListSelectionRules.js:76` `resolveRowClickSelection`：上のフォルダも引くのは、選んでいるフォルダの中の図形を外すと外側のフォルダも選んでいる状態から外れるため（ほかの図形は選ばれたまま））
  * `49-020` → OK（`ListSelectionRules.js:73` `resolveRowClickSelection`：Shift の範囲ではフォルダの行が全中身を選ぶため、範囲の外の中身も選ばれる）
  * `73-010` → 不足（記録の書いた先は `MenuBarRules.js:4` の参照の1文のみ。理由の全文は `SidePanelLayoutRules.js:4`：「判定・計算を状態・DOMから切り離して `node --test` で確かめるため。`palette/` は何もimportしない。判定・計算は `core/` に置き、`main.js`・`wiring/` はそれを呼ぶ」。書かれていない部分：`palette/` が判定を持たない部品であること（「何もimportしない」だけ）、「ここ以外に置き場所が無い」という結論）
  * `A1-1065` → OK（場所違い）（記録の書いた先 `MenuBarRules.js:3-4`・`MenuItemRules.js:3-4` は「`core/` に置く理由は `SidePanelLayoutRules` の先頭と同じ」という参照だけで、要旨「`palette/` は import を持たず、`main.js`・`wiring/` は判定を持たない」は無い。見つけた場所：`js/core/SidePanelLayoutRules.js:4`「`palette/` は何もimportしない。判定・計算は `core/` に置き、`main.js`・`wiring/` はそれを呼ぶ」）
  * `A1-1067` → OK（`MenuItemRules.js:4`：「`KeyboardShortcuts` の対応表はimportしない（対応表と項目のキーの表記・呼ぶ注入の関数名は `MenuItemRules.test.js` が突き合わせる）」。`相違` の印あり：資料は `KeyboardShortcuts.menu.test.js` だが実在は `test/core/MenuItemRules.test.js` で、実コードの事実が書かれている）
  * `74-013` → 不足（記録の書いた先は `MenuItemRules.js:4` の参照の1文と `isCanvasManageLocked`。理由の本体は `SidePanelLayoutRules.js:4`。書かれていない部分：`palette/` が判定・計算を持たないこと（「何もimportしない」のみ）。`main.js`・`wiring/` は「呼ぶ」側として書かれている）
  * `A1-961` → OK（`MenuItemRules.js:99` `MENU_DEFINITIONS`：ステータスバー・オプションバー・左のツールバーのボタンの移動と、この定義にない項目の追加（キーの割り当ての追加・変更を含む）は無い）
  * `A3-6097` → OK（要件2。消した行の要旨は `MenuItemRules.js:98` に書かれている：取り消し・やり直し・削除・結合と、新規・出力（JS）・開く・インポートは、ボタンを持たずメニューの項目だけで行う）
  * `A3-6151` → 不足（`MenuItemRules.js:98` は「ボタンを持たずメニューの項目だけで行う」まで。書かれていない部分：「`index.html` にボタン、`main.js` にボタンの配線と同期関数、`CanvasPalette` にそのボタンの配線は無い」の括弧内。探した式：`ボタンを持たず|ボタンの配線|ボタンは無い` ほか。`index.html`・`main.js`・`CanvasPalette` のコメントにも無い）
  * `A3-6176` → OK（`MenuItemRules.js:178-179` `resolveMenuItemStates`：常に押せる項目は「キーが常に受理するため」）
  * `A3-6177` → OK（`MenuItemRules.js:178-179`：すべて選択・選択の反転が常に押せる項目に挙がり、「キーが常に受理するため」）
  * `A3-6178` → OK（`MenuItemRules.js:179`：拡大・縮小が常に押せる、「倍率の上限・下限でも押せる」、理由は「キーが常に受理するため」）
  * `A1-894` → OK（`MoveDirectionRules.js:21` `constrainMoveDirection`：呼ぶのは本体の移動量と、直線・曲線のツールで線を引いている途中の付いてくる線の先だけ。頂点のハンドルのドラッグには使わず、Shiftによる方向の限定は無い）
  * `41-015` → 不足（`NudgeTargetRules.js:4`：「対象の決定は操作モードの知識を要し、`edit/` は操作モードを解釈しないため `edit/` には置かず、状態を持たない規則として `core/` に置く（`edit/` の呼び出し元は `getMode` の戻り値をそのまま渡すだけ）」。書かれていない部分：「`InputTracker` は矢印キーの経路に関わらない」（`InputTracker.js` に `Arrow|nudge|Nudge` は 0 件で、どこにも無い）。「`main.js` は判定を持たない」は `main.js:696-697` に場所違いである。記録の「書かなかった」の理由（使い手は `NudgeEditor` 等）は実在するが、その使い手の一覧もこのファイルの先頭に書かれていない）
  * `A3-3026` → OK（`NudgeTargetRules.js:40-42` `buildNudgeGroupKey`：畳むかどうかは次の微調整の時点で対象（鍵）が違うかで決まる、選択の変更そのものは `HistoryManager` に届かない、間に別の編集操作が挟まらない限り別の対象を選んでから同じ対象を選び直して動かすと直前のまとまりへ畳まれる）
  * `18-009` → OK（`PointHitRules.js:111` `classifyPointHit` の `isSelected` の `@param`：「変えられない図形も含めて答える。渡される `shapes` に変えられない図形は無いので、結果は変わらない」。`:110` で `getEditableShapes()` の戻り値と明記。`InputTracker.js` が `getEditableShapes` を使うことは確認した）
  * `18-010` → OK（`PointHitRules.js:104-105`（表の移し先は先頭だが、記録のとおり `classifyPointHit` の JSDoc）：importは `VertexHandleRules` の `isVertexHandle` と `CompoundPathRules` の `mapCompoundsByShape`・`hitTestCompoundFill` のみ、両ファイルはこのファイルをimportしないので循環しない。実際のimport（`:6-7`）と一致）
  * `18-020` → OK（`PointHitRules.js:96-98`・`:110`：`shapes` は `getEditableShapes()` の戻り値なので隠れた・ロックされた図形は素通り。複合パスの塗られた所は中の図形（ロックも含む）で決まり、囲む図形がロックされていても変わらない。その奥で点を囲む変えられる中の図形へ、無ければ複合パスの後ろの図形へ進む）
  * `18-022` → 経緯（`PointHitRules.js:102-103` に「`node --test` で直接確かめるため」「`InputTracker.js` は `DragTracker`・DOMに依存し、ソースを書き換えないテストでは非公開メソッドを確かめられない」と事実は書かれているが、「入力状態・カーソル・ホバーは `InputTracker` に残り、この規則だけをここに分けている」は前の置き場の名前を出して比べる言い方（構造の経緯。確定）。今の形の言い方の案：「入力状態・カーソル・ホバーは `InputTracker` が持ち、この規則はここに置く」）
  * `18-024` → OK（`PointHitRules.js:107-108` `classifyPointHit`：ハンドルの優先順位（図形配列の後ろ＝前面優先）は `CanvasManager` のハンドル描画順と一致させる、規則を変えるときはこのファイルだけを変え `InputTracker` の押下・クリックの分岐の表（`bodyId` が選択集合の内か外か）と食い違わせない）
  * `18-027` → OK（`PointHitRules.js:25-26` `findHandleHit`：頂点のハンドル名だけに絞り込む `isVertexHandle` の判定は「当たるのは頂点だけ」を保証する規則の側の唯一の箇所。図形クラスの `hitTestHandle` の返す名前に頼らない（偽の図形を使うテストで固定））
  * `A3-056` → OK（`PointHitRules.js:58` `findBodyHit`：塗られていない図形は `hitTestFill` が当たらないので、輪郭の当たりだけで選ばれる）
  * `A3-2763` → OK（`PointHitRules.js:109` `classifyPointHit`：頂点の選択を足す・変えるときは、`includeHandles` と `findHandleHit` の絞り込み・`VertexHandleRules`・`CursorShapeRules` の3か所の整合を保つ）
* **推測・所見**:
  * `73-010`・`74-013` は、理由の本体が `SidePanelLayoutRules.js:4` の1か所で、書いた先の `MenuBarRules`・`MenuItemRules` の先頭は参照の1文だけ（`A1-1065` は書いた先が参照だけのため `OK（場所違い）`）。直すなら `SidePanelLayoutRules.js:4` に「`palette/` は判定・計算を持たない」を足すと3番号が揃う。
  * `A3-6151` の括弧内の3か所（`index.html`・`main.js`・`CanvasPalette`）は、該当ファイルの側に書かれていない。直すなら `MenuItemRules.js:98` に足すか、「ボタンの入口が無い」旨を括弧つきで書く。
  * `41-015` の「`InputTracker` は矢印キーの経路に関わらない」は、`InputTracker.js` の責務の側に書くか、`NudgeTargetRules.js:4` に1文足す案がある。
* **判定ごとの件数**:
  * OK 40（`02-836`・`02-837`・`02-838`・`07-027`・`07-135`・`07-149`・`07-184`・`A1-839`・`A1-899`・`A1-936`・`A3-3010`・`A3-3033`・`A3-3040`・`A3-4244`・`A3-4061`・`A3-4107`・`A3-6139`・`A3-6168`・`55-009`・`55-010`・`55-023`・`A3-4653`・`49-008`・`49-019`・`49-020`・`A1-1067`・`A1-961`・`A3-6097`・`A3-6176`・`A3-6177`・`A3-6178`・`A1-894`・`A3-3026`・`18-009`・`18-010`・`18-020`・`18-024`・`18-027`・`A3-056`・`A3-2763`）／OK（場所違い）1（`A1-1065`）／OK（書かない理由が成り立つ）0／不足 5（`73-010`・`74-013`・`A3-6151`・`41-015`・`A1-925`）／欠落 0／経緯 1（`18-022`）／相違 0／記録なし 0。合計 47（一覧の47個と一致。要件1 44・要件2 3）

### タスク12: 要件1・2 照合（`js/core/` PressActionRules〜SoloVisibilityRules）
* **調査内容**:
  * 番号の一覧 `task12_ids.md`（69番号。要件1が67・要件2が2）の全番号について、記録の書いた先のファイル（`js/core/PressActionRules.js`・`ReferencePointRules.js`・`RemovalRules.js`・`RotationRules.js`・`RulerRenderer.js`・`ScaleHandleRules.js`・`SelectionRules.js`・`ShapeFactory.js`・`SidePanelLayoutRules.js`・`SoloVisibilityRules.js`）を開き、該当の関数・型・先頭のコメントを読んで判定した。
  * 要旨の一部が別ファイルにある `A1-889`（「図形ごとの今の角度の保存」「基準点と鍵の保存」）は `grep -rn "今の角度" js index.html`（1件：`js/core/RotationRules.js:259`）、`grep -rn "角度.*\(保存\|覚え\|持たな\|含まれ\)\|\(保存\|覚え\).*角度" js index.html`（4件：`InputTracker.js:283`・`:461`・`RotationRules.js:2`・`Ellipse.js:701`。いずれも図形ごとの今の角度の保存が無い旨ではない）、`js/core/TransformInputSettings.js` のクラスの JSDoc（基準点と鍵は保存しない）で探した。
  * 「書かなかった」の理由の確かめ：`A3-4161`・`A3-2140` は理由に挙がった場所（`ReferencePointRules.js` `REFERENCE_POINT_AXES`・`RulerRenderer.js` `#drawTicks`）を開いて同じ事実を確認。`A3-3645` は `ScaleHandleRules.js` `computeBoundsScale` の JSDoc の手順1〜8と、`PROJECT_ARCHITECTURE.md` に `computeBoundsScale`・手順が無いこと（`grep -n "computeBoundsScale\|Phase 10\|基準点" PROJECT_ARCHITECTURE.md` が0件）を確認。`A3-3687` は `ScaleHandleRules.js:128`・`RotationRules.js:186` を開いて確認（行番号は現在も合っている）。
  * 相違の印の行：`A1-1017`・`43-046`。`ReferencePointRules.js` 先頭が操作モード・図形種別を知らないこと、`RotationRules.js` `hitTestRotationZone` の角名の説明が、`collectFrameCorners`（`ScaleHandleRules.js`）の並び `nw`・`ne`・`se`・`sw` と「同じ距離は並びの先」から導かれる実コードの事実（幅0の外枠：上端 `nw`・下端 `se`、高さ0の外枠：左端 `nw`・右端 `ne`）と合うことを確認。
  * ヘッダの import の主張も途中で確認：`RemovalRules.js`（ItemTreeRules・GroupTreeRules・ItemStateRules）、`RotationRules.js`（ScaleHandleRules・ReferencePointRules・shapes/ShapeGeometry）、`SoloVisibilityRules.js`（GroupTreeRules・ItemPlaceRules・ItemStateRules）、`ShapeFactory.js`（shapes/ のみ）はすべて実コードと合う。`SelectionRules` の使い手（`27-021`）は `grep -rn "[/']SelectionRules.js'" js` で `InputTracker.js:15`・`ListSelectionRules.js:5`・`main.js:14` の3つ。
* **事実（実コードの記述）**:
  * `34-049` → OK（`PressActionRules.js` `resolvePressAction` の JSDoc :19「分岐の表を状態のない規則に置くのは、`node --test`で確かめるため（`InputTracker`は`DragTracker`・DOMに依存し、…非公開メソッドを確かめられない）」）
  * `34-051` → OK（同 :20「押下時の分岐の表を変えるときは、本ファイルの`resolvePressAction`・`resolveVertexPressAction`だけを変える」）
  * `44-008` → OK（`ReferencePointRules.js` `REFERENCE_POINT_AXES` :29「名前の文字を`includes`で読まず…（`'center'`が`'e'`・`'n'`を含むため）」）
  * `44-018` → OK（同 先頭 :3「図形・図形種別・VectorModel・操作モード・外枠の求め方…を知らない。外枠`bounds`は引数で、線を含まない外枠は呼び出し側が渡す」）
  * `44-025` → OK（同 先頭 :4「`RotationRules`（`InputTracker`の回転のドラッグの中心）と`edit/`の位置・変形の入力の部品の両方が使うため」）
  * `44-029` → OK（同 先頭 :4「`REFERENCE_POINT`・`REFERENCE_POINT_AXES`・`index.html`のボタンの`data-reference-point`・`title`を同時に直す」）
  * `A1-889` → 不足（`REFERENCE_POINT` :11「9か所だけ・印をキャンバスに出さない」は書かれ、基準点・鍵の保存が無いことは `TransformInputSettings.js` のクラスの JSDoc :16-19、拡大縮小の動かない点に基準点を使わないことは `ScaleHandleRules.js` `computeBoundsScale` :268 にある。書かれていない部分：**図形ごとの今の角度の保存が無い旨**。`RotationRules.js:259` は「図形ごとの今の角度の表示は無い」だけで、保存には触れず、ほかのどこにも無い）
  * `A1-1017` → OK（相違の印の行。`ReferencePointRules.js` 先頭 :3-4 が実コードの事実を書く：操作モード・図形種別を知らず `bounds` と名前だけを受ける、使い手は `RotationRules` と `edit/` の入力の部品。5章の `02a:1080` の記載と合う）
  * `A3-4161` → OK（書かない理由が成り立つ）（`ReferencePointRules.js` `REFERENCE_POINT_AXES` :29 に同じ文がある）
  * `64-011` → OK（`RemovalRules.js` 先頭 :3「状態を持たず、DOMにも触れない。…DOM・VectorModel・図形クラス・図形種別・選択・折りたたみ・描き込む先・操作モード・履歴・作業データ形式を知らない」）
  * `64-018` → OK（同 先頭 :4「削除・切り取り・Alt+ドラッグの複製が同じ「何が消えるか」の規則を使うため（GroupEditor と ClipboardController が別々に求めない）。GroupTreeRules は表示・ロックの値を知らないため、ItemStateRules を使う計算は別のファイルに置く」）
  * `43-009` → OK（`RotationRules.js` `hitTestRotationZone` :125「選択モード以外では`collectScaleFrame`が`null`を返すので当たらない（この関数は操作モードを知らない）」）
  * `43-030` → OK（同 先頭 :3「DOM・図形・VectorModel・操作モード・修飾キーの読み取り・座標のスナップ・外枠の求め方・履歴を知らない」）
  * `43-037` → OK（同 先頭 :4「`core/`の状態を持たない規則に置く理由：判定・計算を`node --test`で確かめるため（`InputTracker`は`DragTracker`・DOMに依存し、`CanvasManager`は位置を引数で受けるだけ、`main.js`は判定・計算を持たない）」）
  * `43-046` → OK（相違の印の行。`hitTestRotationZone` :126 が実コードの事実（幅0＝上端`nw`・下端`se`、高さ0＝左端`nw`・右端`ne`）を書く。`collectFrameCorners` の並び `nw`・`ne`・`se`・`sw` と合う）
  * `A1-885` → OK（`resolveDisplayedScaleFrame` :259「回した後も外枠を傾いたまま残さない（離して…縦横の外枠に戻る）。回した角度・図形ごとの今の角度の表示は無い。回転用の専用のハンドルは無い（回転の範囲は外枠の角の外側。`hitTestRotationZone`）」）
  * `A1-887` → OK（`computeRotationAngle` :186「回転に無いもの：変形の状態に入る操作、端点への吸い付き・スマートガイド（`Shift`の15°刻みだけ）、`Shift`以外の刻み、傾き（シアー）・遠近、線の太さを…、頂点の選択で選んだ頂点だけを回すこと、…円・弧に点を出すこと、弧の角度…の編集」）
  * `A1-1012` → OK（`RotationRules.js` 先頭 :4「`ScaleHandleRules`と別のファイルにする理由：その責務は拡大縮小の規則で、回転の角度・カーソルの絵・回した外枠は別の責務のため」）
  * `A3-4050` → OK（`toRotationTransform` :213「90°の倍数にちょうどの`cos`・`sin`を使っても、ずれは`1e-9`ラジアン以内で見た目に影響しない」）
  * `A3-4104` → OK（`hitTestRotationZone` :126。`43-046` と同じ文）
  * `23-008` → OK（`RulerRenderer.resize` :87「要素が表示されて大きさを持ってから呼ぶ（大きさが0だと内部バッファは1pxになる）」）
  * `23-009` → OK（`RulerRenderer.render` の `params.view` :104「必須。…`CanvasManager`の`DEFAULT_VIEW`と同じ値の定数を2ファイルに持たないため、このクラスは`DEFAULT_VIEW`を持たない」）
  * `23-016` → OK（`#drawTicks` :141「ビューに回転を足す場合は、`CanvasManager`の可視範囲（`#getVisibleWorldBounds`）と同じくこの写し方を見直す」）
  * `23-020` → OK（`#drawTicks` :142「位置は画素に丸めず（CSSピクセル単位のまま）描くので、グリッドの線と同じ位置に出る」）
  * `A1-838` → OK（`RulerRenderer` クラスの JSDoc :49「表示・非表示の切り替え・ガイド・定規からのドラッグ・原点の変更・単位の切り替えは持たない」）
  * `A3-2131` → OK（同 :49「定規は常に表示し」）
  * `A3-2140` → OK（書かない理由が成り立つ）（`#drawTicks` :139-141「ビュー変換値の行列とその逆行列で写す（変換式を手で書かない）。定規の位置はキャンバスのスクリーン座標の同じ軸の値…回転を足す場合は…`CanvasManager`の可視範囲と同じく見直す」に全部ある）
  * `A3-2142` → OK（クラスの JSDoc :50「定規の上の`Ctrl`+ホイールのブラウザの拡大縮小は抑止しない」）
  * `A3-2199` → OK（クラスの JSDoc :49）
  * `A3-3645` → OK（書かない理由が成り立つ）（`ScaleHandleRules.js` `computeBoundsScale` の JSDoc :258-268 に手順1〜8がある。`PROJECT_ARCHITECTURE.md` に倍率の手順は無い）
  * `A3-3687` → OK（書かない理由が成り立つ）（`ScaleHandleRules.js:128`（`collectScaleFrame` の JSDoc）に「変形の状態に入る操作・傾き（シアー）・遠近・線の太さを拡大縮小に合わせること・頂点の選択で選んだ頂点だけの拡大縮小・外枠のハンドルの端点への吸い付きは無い。回転用のハンドルも無い」、`RotationRules.js:186` に回転側の同じ列挙がある。ほかの場所の `PROJECT_ARCHITECTURE.md:375`「Phase 10-01」は現在の資料に該当語が無い）
  * `42-018` → OK（`collectScaleFrame` :125「規則は外枠を求めない。…引数で受ける（`core/`は`io/`・`edit/`をimportできないため）」）
  * `42-023` → OK（`computeBoundsScale` 手順5 :263「動かした量を刻みの倍数にするのではなく、引いている辺・角そのものを刻みの目に乗せる」）
  * `42-025` → OK（`snapAxisScale` の `previousScale` の `@param` :248「丸めた結果がちょうど0なら、倍率0＝図形がつぶれる形にしないため、この値のまま。符号も直前の倍率の符号」）
  * `42-037` → OK（`ScaleHandleRules.js` 先頭 :3「DOM・図形・VectorModel・修飾キーの読み取り・スナップの設定・外枠の求め方・履歴を持たない」）
  * `42-048` → OK（同 先頭 :4）
  * `42-050` → OK（`collectScaleFrame` :127「外枠のハンドルは図形ごとのハンドル（`hitTestHandle`）を使わず、この関数で作る」）
  * `42-053` → OK（同 :127「`CursorShapeRules`の(3b)・`InputTracker`の`#findScaleHandle`との整合を保つ」）
  * `A1-882` → OK（同 :128）
  * `A1-1241` → OK（`toScaleTransform` :322「同じtypedefを写さないのは、変換の形の定義が2か所になるため。`RotationRules`の`toRotationTransform`も同じ型参照を使う」）
  * `A2-1061` → OK（`collectScaleFrame` :125-126「`bounds`は…`main.js`と`InputTracker`は`ShapeExtentReader.getSelectedGeometryBounds()`の結果から引数で受ける」「呼び出しのたびに選択中の図形から求める。保存しない・履歴に入れない・作業データに入れない・`VectorModel`に持たせない」）
  * `A3-2536` → OK（`computeBoundsScale` 手順5 :263「外枠の辺が半端な位置にある図形でも、引くとすぐ目にそろう」）
  * `A3-4045` → OK（同 :268「拡大縮小は基準点（`ReferencePointRules`）を使わない。動かない点は手順2のとおり、反対側の辺か外枠の中心」）
  * `A3-4135` → OK（消した行の要旨「外枠のハンドルの拡大縮小は基準点を使わない」が `computeBoundsScale` :268 にある）
  * `A3-4198` → OK（同上）
  * `27-021` → 不足（`SelectionRules.js` 先頭 :4「`InputTracker`（クリック・範囲選択）・`main.js`（選択の反転）・`ListSelectionRules`（一覧のクリック）の複数から使うため独立させ、規則を`node --test`で確かめる」。3つの import は実コードと合う。書かれていない部分：**表の括弧の対比（`PointHitRules` は `InputTracker` だけ、`ToolRules` は `main.js` だけが使う）**。`SelectionRules.js:3-4` に `PointHitRules`・`ToolRules` の語は0件）
  * `A1-827` → OK（`resolveMarqueeSelection` :60「範囲選択は輪郭だけで当たりを取る。塗った内側による範囲選択は無く」）
  * `A1-842` → OK（`resolveClickSelection` :18「`Shift`+クリックでの選択の追加は無い（この関数は`Shift`を受けない）」）
  * `A1-898` → OK（`resolveVertexMarqueeSelection` :140「範囲選択で図形そのものを選ぶことは無く、頂点が出ていない図形の頂点を選ぶことも無い」）
  * `A3-5034` → OK（`resolveUserClickSelection` :43「キャンバスのクリックではフォルダごと選ぶことはせず、図形だけを選ぶ（フォルダは一覧側で選ぶ）」）
  * `10-018` → OK（`ShapeFactory.js` `SHAPE_REGISTRY` :52-53。`js/` 内の `ShapeFactory.create` の呼び出し元が `VectorModel.startDraft` だけであることも `grep -rn "ShapeFactory.create" js` 前提の記述で、`VectorModel` 側のみの呼び出しと合う）
  * `10-021` → OK（`SHAPE_REGISTRY` :55「並びを変えるときは、`index.html`の左のツールバーのボタン順と各ボタンの`title`（ショートカット併記）も手動で揃える」）
  * `10-024` → OK（`ShapeFactory.js` 先頭の `/* */` :6-8「逆向きのimportは循環importとなり、`KeyboardShortcuts`のモジュール最上位での`SHAPE_TYPES`参照が未初期化で失敗し得る」）
  * `10-026` → OK（同 :11-25「図形種別の追加手順」1〜3：20メソッドの契約・`SHAPE_REGISTRY`（`label`も決める）・`index.html` の `id="tool-<type>"`のボタン・忘れた場合の警告・`TOOL_IDS` は導出で `ToolRules` 不変・`create: null` は不要）
  * `12-655` → OK（同 :19「契約を満たせば、`VectorModel`・`CanvasManager`・`InputTracker`・`io/`を変えずに、作成・選択・範囲選択・再編集・作業データの変換と復元に組み込める」。対応表への登録・ボタンは手順2・3、`create: null` は :23）
  * `12-656` → OK（同 :20-21）
  * `12-657` → OK（同 :13-17）
  * `12-658` → OK（同 :26-27）
  * `12-660` → OK（同 :18）
  * `12-667` → OK（同 :16）
  * `12-699` → OK（同 :9「本ファイルは`try/catch`を持たない（…捕捉は`DocumentSerializer`）」。実コードに `try/catch` が無いことも確認）
  * `71-015` → OK（`SidePanelLayoutRules.js` `resolveSplitterDrag` :150「移動量の計算では、y座標は負もありうるため`toLength`（負を0にする）を使わない」）
  * `71-020` → OK（同 先頭 :3「`core/`に置く理由：判定・計算を状態・DOMから切り離して`node --test`で確かめるため。`palette/`は何もimportしない。判定・計算は`core/`に置き、`main.js`・`wiring/`はそれを呼ぶ」）
  * `A1-1063` → OK（同 先頭 :3）
  * `A3-6049` → OK（`resolvePanelMinHeight` :56-58「高さは実測で決まる。目安は、キャンバスの一覧が約74px（見出し24px＋上下の余白16px＋行1つ34pxの見積もり。知らせの欄は非表示のとき高さに入らない）、図形の一覧が見出し＋下端のボタンの帯＋行1つで約93px」）
  * `65-016` → OK（`SoloVisibilityRules.js` 先頭 :3-4「VectorModel・図形クラス・図形種別・選択・折りたたみ・描き込む先・操作モード・履歴を知らない（記憶の持ち主は edit/ItemStateEditor）」。状態を持たない旨は :3。DOM は :3「DOMにも触れない」）
  * `65-019` → OK（`resolveSoloToggle` :92-93「見分けと戻し方は…複雑な規則で、手順（ItemStateEditor）・配線（ItemListWiring）に置けず、node --test で確かめるため、状態を持たない関数としてここに置く」）
  * `65-021` → OK（同 :94-100。何も変わらない条件と例1・例2）
  * `65-026` → OK（同 :101-102「兄弟の無い行をはじめからその行だけの表示のまま、覚えている表示無しで押したときも全部の行が表示になり、取り消し1回で戻る」）
* **推測・所見**:
  * `A1-889` は、要旨が複数のファイルにまたがる項目（拡大縮小の動かない点・基準点と鍵の保存・図形ごとの角度）の寄せ集めで、記録は2ファイルに分けて書いたと説明しているが、「図形ごとの今の角度の保存が無い」だけがどこにも書かれていない。直すなら `RotationRules.js` `resolveDisplayedScaleFrame` の「図形ごとの今の角度の表示は無い」を「…の表示・保存は無い」とするのが最小。
* **判定ごとの件数**:
  * OK 63（うち `A3-4135`・`A3-4198` は要件2）、OK（書かない理由が成り立つ）4（`A3-4161`・`A3-2140`・`A3-3645`・`A3-3687`）、不足 2（`A1-889`・`27-021`）、OK（場所違い）0、欠落 0、経緯 0、相違 0、記録なし 0。合計 69（一覧の番号の数と一致）。

### タスク13: 要件1・2 照合（`js/core/` SpriteFitRules〜WindowManager。VectorModel を除く）
* **調査内容**:
    * `task13_ids.md` の60個（要件1 57・要件2 3）をすべて判定した。`js/core/` の SpriteFitRules・StatusReadoutRules・ThumbnailRenderer・ThumbnailRules・ToolRules・TransformInputSettings・UnitSnapRules・UnitSnapSettings・VertexDragRules・VertexEditRules・VertexHandleRules・VertexTargetRules・ViewFitRules・WindowManager の14ファイルを開いて、各番号の書いた先の先頭・JSDoc を確かめた（行番号は現在のファイルで確認）。
    * 記録の書いた先に要旨の一部が無かった `30-021`・`A1-854` は、探し方の順に探した。使った式と件数（`js/core/` ほかを対象）：`grep -n "丸める箇所\|優先" UnitSnapRules.js UnitSnapSettings.js InputTracker.js`（5件。丸める箇所の一覧の見出しは無く、`優先` は図形の本体・ハンドルの話）／`grep -n "スナップ" js/core/InputTracker.js`（25件で先頭付近のコメントに入口の一覧と Ctrl・吸い付きの記述）／`grep -n "吸い付" js/core/*.js`（15件。表示の話が中心）／`grep -rn "canDeleteSelectionOrVertices" js`（5件）／`grep -n "toolbar\|left-toolbar\|side-panel-column" js/main.js`（5件）／`grep -n "z-index" index.html`・`grep -n "is-menu-open" index.html`（`.float-window` が `z-index: 10`・`.toolbar.is-menu-open` が `z-index: 1000000` を確認）。
    * 要旨の事実が実コードと合うかを、照合の途中で次のとおり確かめた：`#window-dev-panel` ほかの `.float-window` は `index.html:650`、`.left-toolbar`・`.side-panel-column`・`#toolbar` は `.float-window` ではない（`index.html:994`・`1067`・`1087`）。`ToolRules` を import するのは `js/main.js:22`（と `test/`）だけ。`toolActions` は `js/main.js:484`。`computeSpriteFitTransform` を使うのは `ThumbnailRules.js:5` と `js/wiring/ToolIconWiring.js:7`。
* **事実（実コードの記述）**:
    * `37-008` → OK（`js/core/SpriteFitRules.js` `computeSpriteFitTransform` L20「`SpriteSerializer`が作るスプライトデータの`bounds`の形（ワールド座標の外枠）で、受け取るだけである」）
    * `37-012` → OK（`js/core/SpriteFitRules.js` 先頭 L3「`node --test`で確かめるため、DOM・Canvasに依存する`wiring/ToolIconWiring`には置かず…`wiring/`は判定・計算の規則を持たない」）
    * `37-014` → OK（`js/core/SpriteFitRules.js` `computeSpriteFitTransform` L18「拡大も行い、倍率の上限・下限は設けない」・L19「`ViewFitRules.computeFitView`とは別の定義…上限・下限があり、`ViewTransform`のオフセットを返す」）
    * `26-016` → OK（`js/core/StatusReadoutRules.js` `formatSizeReadout` L47「座標と同じ固定の小数第1位…右側の項目が揺れないため。整数だけで表示するときは、この関数の1か所を変える」）
    * `52-002` → OK（`js/core/ThumbnailRenderer.js` 先頭 L3「`CanvasManager`・`RulerRenderer`と同じく、引数だけから毎回描くレンダラー」・L2「状態を持たない」）
    * `52-009` → OK（`js/core/ThumbnailRenderer.js` `drawThumbnail` L16「キャンバスの背景・アウトライン表示の影響を受けない」）
    * `52-013` → OK（`js/core/ThumbnailRenderer.js` `drawThumbnail` L14「写しの`strokeWidth`を書き換えるのは、`draw`が`lineWidth`に自身の`strokeWidth`を使うため」）
    * `52-014` → OK（`js/core/ThumbnailRenderer.js` `drawThumbnail` L15「線も塗りもない図形は`draw`が何も描かず、空の枠になる」）
    * `A1-945` → OK（`js/core/ThumbnailRenderer.js` `drawThumbnail` L17「複合パスの中の図形も図形自身のスタイルで描き、複合パスの色にはしない。フォルダ・複合パス専用の描き方やホバーの強調は持たない」）
    * `A2-015` → OK（`js/core/ThumbnailRenderer.js` `drawThumbnail` L14「`draw`が…自身の`strokeWidth`を使うため。図形種別の分岐・固有のプロパティ名は持たない」）
    * `A3-4552` → OK（`js/core/ThumbnailRenderer.js` `drawThumbnail` L16）
    * `A3-4553` → OK（`js/core/ThumbnailRenderer.js` `drawThumbnail` L16「同じ灰色の図形は枠の上で見えない」）
    * `A3-4560` → OK（`js/core/ThumbnailRenderer.js` `drawThumbnail` L14「図形種別の分岐・固有のプロパティ名は持たない」）
    * `51-009` → OK（`js/core/ThumbnailRules.js` `computeThumbnailFit` L17「小さい図形も拡大して、枠いっぱいに大きく描く」）
    * `51-012` → OK（`js/core/ThumbnailRules.js` `resolveThumbnailStrokeWidth` L29「下限で太くした線は外枠より片側0.5pxまで広がるが、余白2pxの内側に収まる」）
    * `51-014` → OK（`js/core/ThumbnailRules.js` `buildThumbnailKey` L44「図形はドラッグ等でその場で書き換わるため、インスタンスの一致では描き直しを判定できず、図形の今の内容（`toJSON()`）と`devicePixelRatio`から作る」）
    * `A3-4563` → OK（`js/core/ThumbnailRules.js` `buildThumbnailKey` L44）
    * `02-770` → OK（`js/core/ToolRules.js` 先頭の2つ目のコメントブロック L5-12「新しいツールの足し方: `TOOL_IDS`へ…`index.html`へ`#tool-<識別子>`のボタン…`main.js`の`toolActions`へ…図形のツールは`SHAPE_TYPES`から自動…スポイトの識別子は`EYEDROPPER_TOOL_ID`」）
    * `19-006` → OK（`js/core/ToolRules.js` `TOOL_IDS` L31「図形種別に`'select'`・`'vertex'`・`'pan'`・`'eyedropper'`という名前を足さない（`TOOL_IDS`の重複はテストで検出する）」・L32「`OperationMode`の値を変えると…食い違う（起動時に`ToolPalette`の警告で分かる）」）
    * `19-009` → OK（`js/core/ToolRules.js` `resolveActiveTool` の `@returns` L45-46「`InputTracker`は不正値を受け付けないため実際には起きない」）
    * `19-015` → OK（`js/core/ToolRules.js` 先頭 L6-8「置き場所の理由: …`edit/`は操作モードを知らず、`palette/`はimportを持たず、`main.js`は判定を持たず、`InputTracker`へは入れないため、`core/`に…。`core/`の他の規則（`PointHitRules`）は`core/`の処理から使われるが、本ファイルは`main.js`だけから使われる」。使い手が `main.js` だけなのは `js/main.js:22` で確認）
    * `44-028` → OK（`js/core/TransformInputSettings.js` `TransformInputSettings` L19「基準点は名前だけを覚え、座標は覚えない（毎回今の外枠から求める）」）
    * `45-017` → OK（`js/core/TransformInputSettings.js` 先頭 L4「`core/`に置く理由：`InputTracker`（`core/`）へ注入する照会と`edit/`の入力の部品の照会の両方が使うため」）
    * `45-018` → OK（`js/core/TransformInputSettings.js` `TransformInputSettingsSnapshot` L9「項目を足すときは、この型を直し、`main.js`の同期関数の登録（`transformInputSettings.onChange`）が必要な表示を網羅するかを確かめる」）
    * `A1-1024` → OK（`js/core/TransformInputSettings.js` 先頭 L4「`UnitSnapSettings`へ足さず別のクラスにした理由：スナップは入力の座標の丸めで、基準点・縦横比の鍵は変形の入力の設定という別の責務…`core/`に置く理由…」）
    * `A3-4211` → OK（書かない理由が成り立つ：記録は「`A1-1024` と同じ文が先頭にある」。`js/core/TransformInputSettings.js` 先頭 L4 に要旨（UnitSnapSettings へ足さない理由・InputTracker と edit/ の両方が使うため core/）が実際にある）
    * `30-021` → 不足（`js/core/UnitSnapRules.js` 先頭 L4「点を打つ位置・移動量・拡大縮小・座標の表示が同じ規則を使うので、規則を変えるとそれらが同時に変わる」は有り。書かれていない部分：「丸める箇所の一覧・Ctrl を見る時点・吸い付き（結合する・だけ）との優先は別の節にある」に当たる所在の案内。同じ事実は `js/core/InputTracker.js` L254-255（丸めを当てる入口の一覧）・L207/L236（Ctrl の間は丸めない）・L263（吸い付いたときはその座標をそのまま使う）にあるが、`UnitSnapRules.js` 先頭には無い）
    * `A1-848` → 不足（`js/core/UnitSnapRules.js` `resolveUnitSnapStep` L32-33「一時無効にする修飾キーは`Ctrl`だけで、`Ctrl`以外の修飾キーでの一時無効・キーの購読による即時の反映は持たない（`Ctrl`を押した・離しただけでは反映せず、次のマウスの移動・wheelで切り替わる）」は有り。書かれていない部分：スナップを切り替える専用のキーが無い。`UnitSnapRules.js`・`UnitSnapSettings.js` を `キー` で grep して確かめた（`UnitSnapRules.js` L3・L32 の2件のみで、専用キーが無い旨の記述は無い））
    * `A1-849` → OK（`js/core/UnitSnapRules.js` `roundPointToUnit` L46「丸めた位置を示す表示や、定規の印を丸めた位置へ動かすことはしない」）
    * `A1-850` → OK（`js/core/UnitSnapRules.js` `roundDeltaToUnit` L62「既存の図形・読み込み・出力・貼り付けのずらし量は丸めない。曲線の作成時の制御点も丸めない（曲線のツールは `Path` を作り、制御点を持つ`Curve`を作らないので該当する操作が無い）」）
    * `A3-2549` → OK（`js/core/UnitSnapRules.js` `roundPointFromOriginToUnit` L114「`0.1`のような値は`1e-15`程度の誤差を含み得る」）
    * `31-011` → OK（`js/core/UnitSnapSettings.js` `UnitSnapSettings` L38「DisplayState へ足さず別のクラスにしている。DisplayState は表示専用の状態だが、スナップの設定は入力の座標を変える設定で、表示専用ではないため」）
    * `A1-847` → OK（`js/core/UnitSnapSettings.js` `UNIT_SNAP_STEPS` L20「単位は1pxとグリッド10pxの2つだけで、それ以外の単位・単位の数値の入力欄・画面のグリッドの線の間隔に合わせる単位は持たない」）
    * `A1-1023` → OK（書かない理由が成り立つ：記録は「`31-011` と同じ文を `UnitSnapSettings` クラスのJSDocに書いた」。`js/core/UnitSnapSettings.js` `UnitSnapSettings` L38 に要旨（DisplayState は表示専用・スナップの設定は入力の座標を変える設定）が実際にある）
    * `A3-2576` → OK（`js/core/UnitSnapSettings.js` `onChange` L127「変更でキャンバスは再描画しない。作成途中・ドラッグ中の図形は次の入力で更新される」）
    * `68-012` → 経緯（`js/core/VertexDragRules.js` 先頭 L4「頂点のハンドルの一覧・判定・範囲（`VertexHandleRules`）とは別の責務のため別ファイルにする。座標の組み立てを`InputTracker`から切り出し、押した点だけが吸い付きほかの選んだ点は同じ量だけ動くことを`node --test`で確かめる」。「座標の組み立てを`InputTracker`から切り出し」は前の置き場の名前を出す構造の経緯。あわせて、要旨の「`InputTracker`はテストを置かない方針のため」の部分は先頭に書かれていない）
    * `A1-1032` → OK（`js/core/VertexDragRules.js` 先頭 L4「`VertexHandleRules`とは別の責務のため別ファイルにする」）
    * `A3-122` → 不足（`js/core/VertexDragRules.js` `buildVertexDragUpdates` L28-30「アンカー自身には`target`の座標をそのまま入れる（足し算を通さない）。`origin + (target - origin)`は浮動小数では`target`と厳密に一致しないことがあり…アンカーの行き先をそのまま渡すことが要点である」は有り。書かれていない部分：頂点を1つだけ選んだときの結果を完全に同じにする、という要点）
    * `66-008` → OK（`js/core/VertexEditRules.js` 先頭 L3「DOM・VectorModel・図形・履歴・点の足し方・消し方（`shapes/PathVertexRules`・`edit/PathVertexEditor`が持つ）・表示倍率・許容幅を知らない」。補足の記録どおり先頭の3行目に入っている）
    * `66-011` → OK（`js/core/VertexEditRules.js` `resolveDoubleClickInsertTarget` L35-36「操作モードの知識を要する。`edit/`の点の編集操作は操作モードを解釈せず、`main.js`は判定を持たないため、`InputTracker`に判定を持ち込まず`node --test`で確かめられる状態を持たない規則として`core/`に置く（`NudgeTargetRules`・`PressActionRules`と同じ形）」）
    * `A1-854` → 不足（`js/core/VertexEditRules.js` `resolveDeleteRoute` L22「削除の判定は持たない（メニューの削除の押せる・押せないは`InputTracker`の`canDeleteSelectionOrVertices()`を`MenuBarWiring`経由で渡す）」で、押せる/押せないの照会の持ち主（`InputTracker.canDeleteSelectionOrVertices()`）は書かれている（`js/wiring/MenuBarWiring.js:239` と一致）。書かれていない部分：「`main.js`に操作モードの判定を足さない」「メニューの『削除』の見た目の判定は`main.js`に無い」。`main.js` について書いてあるのは `resolveDoubleClickInsertTarget` L35-36 の「`main.js`は判定を持たない」（点を足す判定の話）だけ）
    * `A1-938` → OK（`js/core/VertexEditRules.js` `resolveDoubleClickInsertTarget` L34「修飾キーは見ない（修飾キーでダブルクリックのふるまいを変えることは無い）。点を足した直後のカーソルの形の再評価もここでは行わない」・`resolveDeleteRoute` L23「頂点の選択では切り取り…は何もしない（頂点も選択集合の図形も切り取らず、クリップボードも変えない）」）
    * `38-014` → OK（`js/core/VertexHandleRules.js` `collectVertexHandlesInRect` L54「`intersectsRect`は線が矩形にかかれば真になり、頂点が矩形の外でも選ばれてしまう」）
    * `38-015` → OK（`js/core/VertexHandleRules.js` `collectVertexHandlesInRect` L55「`collectVertexHandles`とは集める条件と戻り値の形が違うため、走査を共有しない（共通化すると`collectVertexHandles`の本体を書き換えることになる）」）
    * `38-031` → OK（`js/core/VertexHandleRules.js` `collectVertexHandles` L13「`shapes`を走査するだけで、図形が変えられるかは知らない。`selectedIds`には`getSelectedIds()`（変えられないものを含む選択）を渡せる」）
    * `38-032` → OK（`js/core/VertexHandleRules.js` `computeVertexHandlesBounds` L88「`shapes`は全部の図形でよい（`PositionInputEditor`は`getShapes()`を渡す）。選んだ頂点のidで図形を引くだけで、頂点の選択は変えられる図形だけなので結果は変わらない」）
    * `38-034` → OK（`js/core/VertexHandleRules.js` 先頭 L4「`CanvasManager`は状態・図形を知らず、`main.js`は判定・計算を持たず、`InputTracker`は図形種別を知らないため、この3つを満たす置き場所として`core/`に置く（ハンドル名の一覧の読み取りもここ1か所）」）
    * `38-038` → OK（`js/core/VertexHandleRules.js` `isVertexHandle` L40「表示（`collectVertexHandles`）と当たりの絞り込み（`PointHitRules`の`findHandleHit`）が同じ一覧（`getVertexHandleNames`）を読むため、表示と当たりが食い違わない」）
    * `67-009` → OK（`js/core/VertexTargetRules.js` `collectVertexTargets` L22「3つが対象を集めるときに共有する唯一の箇所で、3つ目の写しを作らない（各自で同じ手順を書かずここを呼ぶ）」）
    * `A3-5129` → OK（相手 `67-009` の書いた先 `js/core/VertexTargetRules.js` `collectVertexTargets` L22「`PathCornerEditor`・`PathVertexEditor`・`PathSplitEditor`の3つが…共有する唯一の箇所」。要旨の`PathCornerEditor`・`PathSplitEditor`・`collectVertexTargets`・「唯一」が含まれる）
    * `A3-5514` → OK（相手 `67-009` の書いた先 `js/core/VertexTargetRules.js` `collectVertexTargets` L18-22「頂点の対象（`'vertices'`）を返すとき…頂点の選択から対象を集める」「`PathCornerEditor`・`PathVertexEditor`・`PathSplitEditor`の3つが…共有する唯一の箇所」）
    * `67-010` → OK（`js/core/VertexTargetRules.js` 先頭 L4「対象を集めるには操作モードの知識（`resolveNudgeTarget`）を要し、`edit/`は操作モードを解釈しないため、3つの編集操作に共通の手順を`edit/`に置かず、`core/`の状態を持たない規則に置く（`NudgeTargetRules`・`VertexEditRules`と同じ形）」）
    * `25-006` → OK（`js/core/ViewFitRules.js` `computeFitView` L23「`ViewTransform`の変換の定義（スクリーン＝ワールド×倍率＋オフセット）を、範囲の中心を領域の中心に置く向きに解いた配置の計算」）
    * `25-011` → OK（相手 `25-006` の書いた先 `js/core/ViewFitRules.js` `computeFitView` L24「`ViewTransform`の変換の定義を変えるときはこのオフセットの式も合わせる」）
    * `01-596` → OK（`js/core/WindowManager.js` `WindowManager` L12「位置・表示状態は保存しない」）
    * `11-003` → OK（`js/core/WindowManager.js` 先頭 L2「`.float-window`要素群（`?dev`の確認用ウィンドウ`#window-dev-panel`だけ）」。`index.html:650` の `.float-window` 定義と `#window-dev-panel` の対応も確認）
    * `11-006` → OK（`js/core/WindowManager.js` `constructor` の JSDoc L61-62「`hidden`で静的に置いたウィンドウ（`#window-dev-panel`。`?dev`のとき`main.js`が表示する）も起動時に配線される。ドラッグ移動は表示中に位置を取得するので、表示に切り替えた後も働く」）
    * `11-008` → OK（`js/core/WindowManager.js` `WindowManager` L9-11「上端の2行（`#toolbar`）・ステータスバー・定規・左のツールバー（`#left-toolbar`）・右のパネルの列（`#side-panel-column`）は`.float-window`ではないので管理の対象外（ドラッグ移動・最前面化・イベント遮断をしない）。それらとの重なりは`z-index`で決まり、フロートウィンドウ（10以上）はそれらの上へ動かせる」。`index.html:652`（`.float-window` の `z-index: 10`）・`index.html:994`・`1067`・`1087` と一致）
    * `A1-833` → OK（`js/core/WindowManager.js` 先頭 L2「`?dev`の確認用ウィンドウ`#window-dev-panel`だけ」・`WindowManager` L12「位置・表示状態は保存しない。動かせる範囲の制限もない」）
    * `A3-6136` → OK（`js/core/WindowManager.js` `#currentMaxZIndex` L17-18「`index.html`の`.toolbar.is-menu-open`の`z-index`（1000000）は、この採番が届かない値として決めてある」。`index.html:585-586` と一致）
* **推測・所見**:
    * 事実：書いた先に要旨が無かったのは `30-021`（所在の案内）と `A1-854`（`main.js` の部分）。どちらも探し方の式（調査内容）で `UnitSnapRules.js` と同じフォルダの中を探した結果、`30-021` の中身は `InputTracker.js` のコメントにある。`A1-854` の `main.js` 側の記述は見つからなかった。
    * 推測：`68-012` の「切り出し」は、今のファイル分けの理由だけを述べる形（例：「`InputTracker`はテストを置かない方針のため、座標の組み立てを状態を持たない規則として別ファイルに置き、`node --test`で確かめる」）に直せば経緯ではなくなり、不足の部分も同時に補える。
* **判定ごとの件数**:
    * `OK` 53・`OK（場所違い）` 0・`OK（書かない理由が成り立つ）` 2（`A3-4211`・`A1-1023`）・`不足` 4（`30-021`・`A1-854`・`A3-122`・`A1-848`）・`欠落` 0・`経緯` 1（`68-012`）・`相違` 0・`記録なし` 0。合計 60（一覧の番号の数と一致。要件1 57・要件2 3）。

### タスク14: 要件1・2 照合（`js/core/VectorModel.js`）
* **調査内容**:
  * `task14_ids.md` の54個（要件1 53・要件2 1）を、`js/core/VectorModel.js`（1,570行）を通して開き、番号の書いた先のクラス・メソッドの JSDoc と照合した。
  * 要旨の限定・列挙の要素（「だけ」・用途の一覧・経路の名前）を1つずつ確かめた。
  * 書いた先に無かった2件（`03-025` の `getSelectedGroupIds`、`A2-090` の許される操作）は、`js/core/VectorModel.js` と `js/core/*.js` を `grep` した：`許される|まとめる|解除|複製`（VectorModel.js 内 9件、いずれも別の文脈）・`許される操作|並べ替え・まとめる|名前の変更・コピー・複製`（js/core 0件）・`getSelectedGroupIds`（js/core 内は定義の1件のみ）・`変えられない|ロックされている.*(並べ替え|コピー|名前)|(並べ替え|コピー).*ロック`（js/core 12件。`GroupSelectionRules.js:90`・`InputTracker.js:253` などは別の事実で、要旨の「許される操作」の列挙は無い）。ほかのファイル（`ItemStateRules.js` 等）の先頭は開いていない（探し方の範囲：同じファイル・同じフォルダを grep で確認）。
* **事実（実コードの記述）**:
  * `03-025` → 不足（`getItems`:264・`getShapes`:271・`getSelectedIds`:517・`isSelected`:527 は「隠れている・ロックされているものも含む全体」「変えられるものに絞るのは〜」を書く。書かれていない部分：`getSelectedGroupIds`:447-450 の JSDoc に、変えられない図形の中のフォルダを含む全体を答える旨が無い（「明示して選んだフォルダだけ」のみ））
  * `03-029` → OK（`setItemStates`:331-339 に、選択は残る・頂点の選択は外れ戻しても戻らない・描き込む先が隠したフォルダの中でも保たれる、が全部ある）
  * `03-040` → OK（`setGroupCompound`:364「`rearrangeItems`は使えない（構造が同じなら`false`…`isSameTree`は名前などの属性を見ない）」）
  * `03-055` → OK（`setSelection`:386-387。`setMode`・取り消し/やり直しの復元・`Ctrl`+`I`・`Ctrl`+`A`）
  * `03-057` → OK（`getInsertTargetId`:486「`js/`に呼び出し元は無い。テストが確かめている値を変えないために残している」）
  * `03-063` → OK（`setSelectionByUser`:415-416 `additive` の項目）
  * `03-087` → OK（`setSelectedVertices`:539「`handle`の意味（…）は知らず、文字列として持つだけ」）
  * `63-024` → OK（`getEditableShapes`:292「当たり用の別の照会は作らない」）
  * `A1-893` → OK（`setSelectedVertices`:541「保存・履歴の対象にせず、書き出しにも入れない」）
  * `A1-922` → OK（`getInsertTarget`:477）
  * `A2-078` → OK（`getVisibleShapes`:283）
  * `A2-084` → OK（`getVisibleShapes`:283・`getEditableShapes`:292・`getEditableSelectedShapes`:302・`hasRemovableSelection`:319 に、各用途が揃っている）
  * `A2-087` → 不足（`getItems`:263 の JSDoc に、要旨の用途の列挙のうち「並べ替え」が無い。書かれていない部分：`getItems` の「並べ替え」。`getShapes`:274 には全要素がある）
  * `A2-090` → 不足（`getEditableSelectedShapes`:301 は、一覧からは選択集合に入る・動かす・変形・色・結合・削除・外枠・数値入力・頂点の選択の対象にならない、を書く。書かれていない部分：許される操作（並べ替え・まとめる/解除・名前の変更・コピー・複製）。js/core の grep で他の場所にも無い）
  * `A2-1026` → OK（`setSelection`:388）
  * `A2-1055` → OK（`setItemStates`:335）
  * `A2-1057` → OK（`setSelectedVertices`:540）
  * `A2-1084` → OK（`setSelection`:387）
  * `A2-1086` → OK（`setSelectionByUser`:407。「〜だけ」の限定も書かれている）
  * `A3-2030` → OK（`getShapes`:272）
  * `A3-2031` → OK（`getShapes`:273）
  * `A3-2035` → OK（`getShapes`:273）
  * `A3-2769` → OK（`setItemStates`:335）
  * `A3-3271` → OK（`setInsertTarget`:498）
  * `A3-5056` → OK（`setSelection`:392 `keepsCollapsed` の項目）
  * `03-069` → OK（`#applyState`:1375）
  * `03-074` → OK（`rearrangeItems`:1268）
  * `03-095` → OK（`moveShapes`:906-907）
  * `03-100` → OK（`moveShapesBy`:935。呼び出し側の責務）
  * `03-104` → OK（`replaceShape`:1139-1140）
  * `03-107` → OK（`replaceShape`:1147-1148 は実コードの事実「選択集合に無い図形と変えられない図形の組だけを落とす（ハンドル名の合否は見ない）」を書く。`#pruneSelectedVertices`:1547-1550 と合う）
  * `03-114` → OK（`replaceShapesKeepingIds`:1217-1218）
  * `06-595` → OK（`moveShapes`:905）
  * `A2-103` → OK（`deleteShapes`:961）
  * `A2-1040` → OK（`replaceShape`:1141）
  * `A2-1046` → OK（`#applyState`:1376-1377）
  * `A2-1048` → OK（`#applyState`:1375）
  * `A2-1091` → OK（`rearrangeItems`:1268-1270）
  * `A2-1092` → OK（`replaceShape`:1139-1140）
  * `A2-1105` → OK（`startDraft`:700-701）
  * `A2-1107` → OK（`startDraft`:701）
  * `A2-1108` → OK（`updateNewShapeStyle`:729-730）
  * `A2-1109` → OK（`#newShapeStyle`:210）
  * `A2-1110` → OK（`#newShapeStyle`:211-212 に (1)(2)(3)）
  * `A2-1111` → OK（`startDraft`:703-704 に当てないものの全列挙と、吸い付きなしで終えた線・始点で閉じた線）
  * `A3-639` → OK（`commitDraft`:796）
  * `A3-650` → 不足（`addShapesWithNewIds`:1074 は「入る場所は変えない」。表示・ロックの状態を変えない意味にも読め、同じメソッドの(5)（:1069）は描き込む先を規則で更新すると書く。書かれていない部分：描き込む先は変えない）
  * `A3-1092` → OK（`replaceAllShapes`:987-988）
  * `A3-1716` → OK（`replaceAllShapes`:997）
  * `A3-3536` → OK（`replaceAllShapes`:996）
  * `A3-3591` → OK（要件2。相手 `A3-3536`）（`replaceAllShapes`:996「取り消し/やり直しの後は頂点の選択が外れ」。消した行の要旨はこの一部だけで、欠ける部分は無い）
  * `A3-4706` → OK（`replaceAllShapes`:1001-1002）
  * `A3-5057` → OK（`addShapesWithNewIds`:1075）
  * `A3-5077` → OK（`addShapesWithNewIds`:1076-1077）
* **推測・所見**:
  * `03-025` の `getSelectedGroupIds` は、フォルダは「変えられる」の区別を持たないので、追記するなら「隠れている・ロックされているフォルダの中の図形も含め、明示して選んだフォルダ全体を返す」程度の1文で足りる（直すかは固定タスクで決める）。
  * `A2-090` の許される操作の列挙は、`getEditableSelectedShapes` の JSDoc に1文足せば足りる。
* **判定ごとの件数**:
  * OK 50（`A3-3591` の要件2を含む）・不足 4（`03-025`・`A2-087`・`A2-090`・`A3-650`）・OK（場所違い）0・OK（書かない理由が成り立つ）0・欠落 0・経緯 0・相違 0・記録なし 0。合計 54（番号の数と一致）。

### タスク15: 要件1 照合（`js/edit/` CanvasFileOperations・CanvasLibrary）
* **調査内容**: 番号の一覧（`task15_ids.md`、18個、すべて要件1）の各番号について、記録の書いた先（`js/edit/CanvasFileOperations.js` のクラス JSDoc・`exportSprite`・`importFile`、`js/edit/CanvasLibrary.js` のクラス JSDoc・`CanvasLibraryState`・`start`・`createCanvasFromShapes`）を開き、要旨の事実を照合した。記録が「書かなかった」の2件（`A1-908`・`14-1075`）は、理由に挙げた場所を開いて確かめた。`14-1077` の「起動時間を確認する」の探し直しに使った式（`js/` 配下）：`起動時間`（0件。ほか `HistoryManager.js:149` の別件1件のみ）・`極端`（`HistoryManager.js:149` のみ）・`キャンバス数`・`全記録`（`CanvasLibrary.js:379` のみ）・`getAllRecords`（`CanvasLibrary.js:379`・`:398`）・`確認すること|確認する`（`CanvasLibrary.js` 内には起動時間に関するものなし）。
* **事実（実コードの記述）**:
  * `14-1079` → OK（`js/edit/CanvasFileOperations.js:41`のクラス JSDoc「出力はスプライトのJSの出力（出力（JS））だけで、作業データファイル（`.ozve.json`）の出力は持たない」）
  * `A1-908` → OK（書かない理由が成り立つ。理由に挙げた `14-1079` と同じ事実が `js/edit/CanvasFileOperations.js` のクラス JSDoc に書かれている。「開く（ファイル）・インポートでは作業データファイルも読める」も同じ文にあり、要旨の「開く・インポートは残る」も含まれる）
  * `14-1088` → OK（`js/edit/CanvasFileOperations.js:254-255` `importFile` の JSDoc「`insertDocument`は引数なしの`(…, 0, 0)`で呼び、`place`・`asUnits`は使わない。そのためインポートの後の選択は図形だけで、フォルダだけのファイルは何も入らない（通知`noShapes`）」）
  * `A1-817` → OK（`js/edit/CanvasFileOperations.js:188-196` `exportSprite` の JSDoc「複数キャンバスの一括出力、PNG・SVGなどほかの形式の出力は持たない」）
  * `A3-1069` → OK（同 `exportSprite` の JSDoc「形式を選ぶ小窓は出さない」）
  * `14-1072` → OK（`js/edit/CanvasLibrary.js:68-70` クラス JSDoc「■ 1クラスにまとめている理由」：自動保存の確定と切り替え処理の順序保証が同じ private 状態を同期区間内で読み書きする密結合のため、分けると順序保証が崩れやすい）
  * `14-1075` → 不足（記録は「書かなかった（理由：`14-1077` と同じ事実）」。理由に挙げた `js/edit/CanvasLibrary.js` `start` の JSDoc（`:376-384`）を開くと、全記録を `getAllRecords` で一度読み出すことは書かれているが、`14-1077` の要旨の後半「キャンバス数・図形数が極端に多い場合は起動時間を確認する」が書かれていない。見出しの中身が一部しか無いので、書かない理由は成り立たない。書かれていない部分：起動時間を確認する旨）
  * `14-1077` → 不足（`js/edit/CanvasLibrary.js:379` `start` の JSDoc に「キャンバス一覧の作成のため、起動時に全記録を`getAllRecords`で一度読み出す」はある。書かれていない部分：キャンバス数・図形数が極端に多い場合は起動時間を確認する旨。記録も「書かなかった」と明記。`js/` 全体の `起動時間`・`極端` の検索でも `CanvasLibrary.js` 内には無い）
  * `A2-1008` → OK（`js/edit/CanvasLibrary.js:66` クラス JSDoc「キャンバスは、名前を持ちブラウザ内に保存される1つの作品の単位で、画面に開くのは1枚だけ」）
  * `A3-025` → OK（`js/edit/CanvasLibrary.js:166-168` 「■ 起動時の復元」「読み込み中は図形0個・選択集合が空・クリップボード空・履歴空のため…図形一式を変えない（結合・重なり順の変更は何もせず、専用の判定は持たない）」）
  * `A3-028` → OK（同箇所 `:170`「図形一式を変える操作を新しく足すときは、読み込み中の扱い（受理しない・何もしない）を決めること」。6章に将来の条件の言い方として記す）
  * `A3-029` → OK（同箇所 `:167`「オプションバーは読み込み中も操作でき、選択集合が空のため直前に使った値だけを変える」。図形一式を変えない旨は同段落の前の文）
  * `A3-030` → OK（同箇所 `:168`「表示の切り替え（`Z`・`X`・`C`・`Tab`・ステータスバーのボタン・⛶）も図形一式を変えないため読み込み中も働く（専用の判定は持たない）」）
  * `A3-1021` → OK（`js/edit/CanvasLibrary.js` 「■ 保存に失敗した変更の保持」「変更を捨てて移るための確認の小窓は持たない」）
  * `A3-1026` → OK（`js/edit/CanvasLibrary.js` `createCanvasFromShapes` の JSDoc「「いいえ」で中止して今のキャンバスのままでも、ファイルの中身はファイルに残るため失われない」）
  * `A3-1031` → OK（`js/edit/CanvasLibrary.js` 切り替え処理の手順1「この後の手順で中止しても、この手順の副作用（選択モードへの切り替え・選択解除・作成途中の図形の破棄）は残る」）
  * `A3-1042` → OK（`js/edit/CanvasLibrary.js:54-55` `CanvasLibraryState` の `openCanvasId`「開いているキャンバスの記録の削除に成功してから切り替えが完了するまでは、一覧に無い識別子を指す」。実コードも `:859`・`:898` で `#summaries` から除き、`#openCanvasId` は `:984` の `#enterCanvas` で更新）
  * `A3-1084` → OK（`js/edit/CanvasLibrary.js` `createCanvasFromShapes` の JSDoc「開く（ファイル）は`items`の`collapsed`のまま`replaceAllShapes`へ渡すため、閉じていたフォルダは閉じたまま開く」）
* **判定ごとの件数**: `OK` 15・`OK（場所違い）` 0・`OK（書かない理由が成り立つ）` 1（`A1-908`）・`不足` 2（`14-1075`・`14-1077`）・`欠落` 0・`経緯` 0・`相違` 0・`記録なし` 0。合計 18（一覧の番号の数と一致）。
* **推測・所見**: 不足の2件は同じ原因（`start` の JSDoc に「起動時間を確認する」旨が無い）。`CanvasLibrary.js` には経緯の言い方（Phase の番号・「従来」など）は、今回開いた範囲に無い。

### タスク16: 要件1・2 照合（`js/edit/` ClipboardController〜NudgeEditor）
* **調査内容**:
  * 一覧 `task16_ids.md` の49個（要件1 48・要件2 1）を、書いた先の7ファイル（`js/edit/ClipboardController.js`・`CompoundPathEditor.js`・`EndpointSnapper.js`・`GroupEditor.js`・`ItemRenameEditor.js`・`ItemStateEditor.js`・`NudgeEditor.js`）を全文開いて照合した。
  * 複数の RES に記録がある3個（`14-1014`・`A1-944`・`A1-920` など）は、記録の書いた先（`js/main.js` の `toggleCompound` のコメント、`js/palette/ItemListPanel.js` の `startNameEdit`、`js/wiring/ItemListWiring.js` の `#handleNameEditRequest`）も開いた。
  * 探し方（不足の番号の確認）：`Grep` で `strokeWidth.*fillColor|スタイル.*書き換え|書き換えない`（`js/edit/*.js`・`core/CompoundPathRules.js`・`GroupTreeRules.js`・`ItemPlaceRules.js`・`VectorModel.js`、0件）、`compound|複合パス`（`core/CompoundPathRules.js`、スタイルを書き換えない旨は無し）、`CompoundPathEditor|compoundPathEditor|toggleCompound|canToggleCompound`（`js/` 全体、`main.js:910-911`・`ItemListWiring.js` の使い方の確認）、`maxlength|hasModifier|Tab`（`ItemListPanel.js`・`ItemListWiring.js`）、`手順5|手順2`（`KeyboardShortcuts.js`、手順の番号が `#handleKeyDown` のコメントに今もあることの確認）。
  * 判定の合計：49個＝OK 40 ＋ OK（場所違い）2 ＋ OK（書かない理由が成り立つ）4 ＋ 不足 3。
* **事実（実コードの記述）**:
  * `14-010` → OK（`ClipboardController.js:248` `duplicate` の JSDoc に、ensureSelectMode を通らず操作モードを見ないため頂点の選択モードでも実行され図形を追加する旨）
  * `14-1009` → OK（`ClipboardController.js:62-65` クラス JSDoc「呼び出し元」に KeyboardShortcuts のコールバック・`pasteInPlace` は `performPaste` 経由・`duplicateSelection`（`duplicateInPlaceWithinEdit`）・`MenuBarWiring` の `canCopy`・`canCut`・`isEmpty`）
  * `14-1014` → OK（`ClipboardController.js:170` `copy` の JSDoc。隠れている・ロックされているものも写せる・表示・ロックの値のまま・`duplicate` も同じ）
  * `14-1017` → OK（場所違い）（`ClipboardController.js:285-289` `duplicateInPlaceWithinEdit` に、写したまとまりのidだけで入る場所を求める理由（変えられないまとまりがロックしたフォルダの中にあるとき動かせなくなるのを防ぐ・上のフォルダはすべて変えられるので複製は必ず変えられる）がある。関数名 `resolveDuplicatePlace` はその JSDoc には無く、同じファイルのクラス JSDoc `:52` の import 一覧と `:303` のコードにある）
  * `14-1023` → OK（`ClipboardController.js:59-60` クラス JSDoc「複製を本クラスに置く理由」。`#pickSelection` の二重実装を避けるため）
  * `14-1026` → OK（`ClipboardController.js:357-358` `#resolvePastePlace` の JSDoc。描き込む先が中（inside）かで判定し、貼り付けの時点でフォルダが選ばれているかは見ない）
  * `14-1033` → OK（`ClipboardController.js:191-192` `cut` の JSDoc。削除後は選択集合が空になるため変換は削除の前に行い順序を入れ替えない）
  * `64-017` → OK（`ClipboardController.js:194` `cut` の JSDoc。自分のコピーは写した `copies` の中のフォルダ（元に残ったフォルダと同じidを含む））
  * `A3-103` → OK（`ClipboardController.js:193` `cut` の JSDoc。空のフォルダだけを選んでいても、変えられれば写して消える）
  * `A3-617` → OK（`ClipboardController.js:55-57` クラス JSDoc「複合パス」。フォルダごと写すと `compound: true` を保ったまま新しいidで入る・中の図形だけなら普通の図形・入る場所が複合パスの中ならその中で一部になる）
  * `A3-622` → OK（`ClipboardController.js:171` `copy` の JSDoc。空のフォルダだけを選んでいるときも空のフォルダが写る（コピー・切り取り・貼り付けができる）。切り取りでフォルダごと消える旨は `:193`）
  * `A3-630` → OK（書かない理由が成り立つ）（`14-1026` と同じ事実で、`ClipboardController.js:357-358` に持ち替えて貼り付けた例（選択は外れているが描き込む先はフォルダの中のまま、中ではなくすぐ上に入る）まで書かれている）
  * `A3-648` → OK（書かない理由が成り立つ）（`64-017` と同じ事実で、`ClipboardController.js:194` に書かれている）
  * `A3-649` → OK（書かない理由が成り立つ）（`14-1017` と同じ事実で、`ClipboardController.js:285-289` に書かれている。写したまとまりのidだけで求めることも `:288`）
  * `A3-651` → OK（`ClipboardController.js:245` `duplicate` の JSDoc。複製で作ったフォルダは自分のコピーに数えない（選んで貼り付けると、その中に入る））
  * `A3-5073` → OK（`ClipboardController.js:287` `duplicateInPlaceWithinEdit` の JSDoc。作ったフォルダは自分のコピーに数えない（選んで貼り付けると、その中に入る）。`Ctrl`+`D` の分は `:245` `duplicate`）
  * `08-030` → OK（書かない理由が成り立つ）（`14-1127` の前半と同じ事実で、`CompoundPathEditor.js:53` `toggle` の JSDoc に「1件の記録になり、取り消し1回で戻る（`SnapshotAdapter.capture` の `document` がフォルダの `compound` を含むため）」とある）
  * `14-1127` → OK（前半は `CompoundPathEditor.js:53`、後半（中の図形のスタイルは書き換えない）は `:54` `toggle` の JSDoc）
  * `14-1130` → OK（`CompoundPathEditor.js:16-17` クラス JSDoc。受理の判定（選んでいるフォルダが1つで変えられるか・ロック中・ドラッグ中・行のドラッグ中でないか）は `ItemListWiring` が `core/GroupCommandRules` の `canToggleCompound` で行う。`GroupCommandRules.js:86` に `canToggleCompound` が有る）
  * `14-1132` → 不足（`CompoundPathEditor.js:18-19` に、使う側は `wiring/ItemListWiring` だけ・メニュー項目は `toggleCompound` を通す・`main.js` が `new CompoundPathEditor({ model, editRecorder })` で生成して注入、と書かれている（`main.js:911` と一致、`ItemListWiring.js:463` `toggleCompound`）。書かれていない部分：`itemStateEditor` の次に生成する、という生成の順（要旨の「`itemStateEditor` の次に生成して注入する」）。`#handleCompoundToggle` は今は無く、書かない理由は成り立つ）
  * `14-1151` → OK（`CompoundPathEditor.js:21-22`。`GroupEditor` に置かない理由の括弧に「`ItemStateEditor` と同じ形の別のクラス」）
  * `14-1152` → OK（`CompoundPathEditor.js:13`。ロック中を知らない（ロック中かの判定は呼び出し側））
  * `A1-944` → OK（`CompoundPathEditor.js:24-25`。1回の操作で複合パスを作る入口・`Ctrl`+`8` などのキーの割り当て・右クリックのメニューは持たない。`main.js:1166-1167` にも入口が2つだけである旨がある）
  * `A3-540` → 不足（`CompoundPathEditor.js:54` `toggle` の JSDoc に、中の図形のスタイル（`strokeColor`・`strokeWidth`・`fillColor`）は書き換えない旨はある。書かれていない部分：戻し・中への出し入れ（フォルダへの出し入れ）でもスタイルを書き換えない旨。上の `Grep` で `js/edit/`・`core/` の別の箇所にも無い）
  * `14-582` → OK（`EndpointSnapper.js:545` `#reflectDrawnJoin` の JSDoc。`replaceShape` の戻り値は見ない（計画が有効なら `null` にならないため））
  * `A1-866` → OK（`EndpointSnapper.js:57`。描いている間に元の線を含めた結合後の形を見せる仕組みを持たない（結合は終えるときの `#reflectDrawnJoin` で初めてモデルへ反映する））
  * `A1-907` → OK（書かない理由が成り立つ。`A3-3302` と同じ事実で `EndpointSnapper.js:58-59` に、フリーハンドの線・`Enter`や`Ctrl`＋クリックでの線の終了・やり直しで点を戻す仕組みを持たない旨と、点を戻すのは取り消しの `removeDrawnLinePoint`・やり直しは作成途中の線を捨てる旨がある）
  * `A1-939` → OK（`EndpointSnapper.js:53-56`。要旨の列挙（対象を広げること・選択の本体のドラッグ・拡大縮小・回転・矢印キー・数値入力・区間の上・図形の中心・外枠の角・グリッドの交点・ガイド・オン/オフ・距離の設定・分割直後の特別な扱い・描き始めが端点のときの頂点への吸い付くだけ）をすべて挙げている）
  * `A3-534` → OK（`EndpointSnapper.js:47-49`。吸い付きは座標を決めるだけで別の編集操作にならず、記録の時点は変わらない。頂点のドラッグは閾値超過の `beginEdit` から `#finishLeftDrag` の `commitEdit`、線を引くのは終えるとき、弧・矩形・円は `commitDraft` の前後）
  * `A3-1579` → OK（`EndpointSnapper.js:186` `findDrawnLinePointSnap` の JSDoc。描き始めの端点の線の点を候補にしない理由（描き始めの端点と自分の始点には吸い付かない扱いと食い違う□を出してしまう））
  * `A3-1596` → OK（`EndpointSnapper.js:187-188`。描き始めが吸い付くだけの線は新しい線で作成途中の線は `getEditableShapes()` に入らないため自分の打った点は候補にならない・描き始めた位置の頂点には吸い付く距離以内の間□が出る・そこでクリックすると「最後の点と重なる」で終える（`clickDrawnLine` の3.）。「8px」は今は「吸い付く距離」と書かれている）
  * `A3-1598` → OK（`EndpointSnapper.js:226-227` `findVertexDragSnap` の JSDoc。点を重ねた後の少しだけのドラッグで吸い付いたまま動かない・吸い付く距離より遠くへ動かすと離れる・両方が結合できる線の端点なら離すと `joinDraggedEndpoint` で結合・離したまま動かすには `Ctrl`）
  * `A3-3260` → OK（`EndpointSnapper.js:415` `clickDrawnLine` の JSDoc。□の位置で終えるには同じ位置でもう一度クリックする（3.）・`Esc`・ツールの切り替え（`finishDrawnLine` で開いたまま終える））
  * `A3-3292` → OK（`EndpointSnapper.js:417` `clickDrawnLine` の JSDoc。3.が4.より先のため、`Ctrl` で吸い付きを止めて端点の上に点を打った直後に `Ctrl` を離して少し動かしその点でクリックすると、つながらず開いたまま終わる）
  * `A3-3293` → OK（`EndpointSnapper.js:418` `clickDrawnLine` の JSDoc。閉じる・つながるの1回目で終わった後のダブルクリックの2回目は新しい線の描き始めになる）
  * `A3-3302` → OK（`EndpointSnapper.js:58-59`。フリーハンドの線・`Enter`・`Ctrl`＋クリックでの線の終了・やり直しで点を戻す仕組みを持たない）
  * `14-1106` → OK（`GroupEditor.js:161` `removeSelection` の JSDoc。描き込む先が消えた行だったとき `InsertTargetRules` の規則で残っている下の行へ付け替わる）
  * `14-1109` → OK（`GroupEditor.js:21-25` クラス JSDoc「呼び出し元」に `main.js` が生成して注入・`KeyboardShortcuts` の `group`・`ungroup`（`performGroupCommand` 経由）・`InputTracker` の `deleteSelectedItems`（`removeSelection`）・`ItemListWiring`（作るボタン）・`MenuBarWiring`（`canGroupSelection`・`canUngroupSelection`）。ドラッグ中でないことは呼び出し側の責務が `:30-31`）
  * `A3-2059` → OK（`GroupEditor.js:95` `groupSelection` の JSDoc。一番上の行が折りたたんだフォルダの中ならできたフォルダはその中に隠れる（選択の変化では開かない・閉じたフォルダの行に印が出る））
  * `14-1119` → OK（`ItemRenameEditor.js:14`。選択の変更は扱わない（一覧での選択は本クラスを通らず、記録しない））
  * `14-1120` → OK（`ItemRenameEditor.js:16`。使う側は `wiring/ItemListWiring` だけで、`onNameCommit` の実体として `rename` を呼ぶ。`main.js` が生成して注入する。`ItemListWiring.js:135` と一致）
  * `A1-920` → OK（場所違い）（`ItemRenameEditor.js:46` `rename` に `Tab` で次の行の名前へ移る操作は持たない旨、`:14` に長さを含む名前の整えは `ItemAttributeRules` に任せる旨がある。`maxlength` を付けないことと `Ctrl`/`Shift` を押したままのダブルクリックで名前の編集に入らないことは、`ItemListPanel.js:580-582` `startNameEdit` の JSDoc と `ItemListWiring.js:479-480` `#handleNameEditRequest` の `//` に書かれている）
  * `A2-075` → OK（`ItemRenameEditor.js:17`。利用者が名前を変えるのは一覧の名前の編集だけである）
  * `14-1139` → OK（`ItemStateEditor.js:17-18`。1件の記録になり取り消し・やり直しで元に戻る（`SnapshotAdapter.capture` の `document` が表示・ロックの値を含むため）。選択・描き込む先・折りたたみには触れない）
  * `14-1143` → OK（`ItemStateEditor.js:22-23`。使う側は `wiring/ItemListWiring` だけ・`#handleStateIconClick` が結果に従って呼ぶ・`forgetSolo` は `canvasLibrary.onChange` で開いているキャンバスが変わったとき・`main.js` が生成して注入する）
  * `14-1154` → OK（`ItemStateEditor.js:22-23` と `:103`。`forgetSolo` を呼ぶのは `ItemListWiring` で、キャンバスの切り替えのとき（相手 `14-1143` の書いた先にある。要旨の名前 `forgetSolo`・`ItemListWiring`・キャンバスの切り替えがすべて有る））
  * `14-1153` → OK（`ItemStateEditor.js:14`。図形種別を知らない（ドラッグ中かの判定は `ItemListWiring` が `resolveStateIconAction` で行う））
  * `A1-926` → 不足（`ItemStateEditor.js:19-20` に、目・鍵のドラッグでの連続の切り替え・目・鍵のキーボードショートカット・すべて表示／すべてロック解除のボタンの入口は持たない旨がある。書かれていない部分：複数の行の一括の切り替えを持たない旨。記録は `toggleSolo` が1回のクリックでほかの行も変えるため書かなかったとしているが、`:84` `toggleSolo` の JSDoc にも該当の文は無い）
  * `14-143` → OK（`NudgeEditor.js:17`。ドラッグ中の判定（`KeyboardShortcuts` の受理判定の手順5）・入力欄との競合（手順2・4）は呼び出し側にあり、本クラスは行わない・進行中の入力操作の中断もしない。`KeyboardShortcuts.js:329・338・341` に手順2・4・5が今もある）
* **推測・所見**:
  * `14-1132` の不足は生成順だけの細部（`main.js:910-911`）。直すなら `CompoundPathEditor.js:19` の文に生成の順を足すか、要旨のこの部分を足りる細部として扱うかを固定タスクで決める。
  * `A1-926` は、記録が「複数の行の一括の切り替え」を書かなかった理由として `toggleSolo` がほかの行をまとめて変えることを挙げている。「無い」の主張がそのままでは偽になるため、書くなら「目・鍵の複数の行をまとめて切り替える操作を持たない（`toggleSolo` を除く）」のように範囲を分ける必要がある。
  * `A3-540` の「戻し・中への出し入れ」は `toggle` の外（フォルダの出し入れを担うファイル）の事実であり、`CompoundPathEditor.js` に置くより出し入れを行う側に置くほうが自然かもしれない。
* **判定ごとの件数**:
  * OK 40／OK（場所違い）2／OK（書かない理由が成り立つ）4／不足 3／欠落 0／経緯 0／相違 0／記録なし 0（合計49）

### タスク17: 要件1・2 照合（`js/edit/` PathCornerEditor〜ShapeOrderRules）
* **調査内容**:
  * `./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check/task17_ids.md` の53番号（要件1 48・要件2 5）を、記録の書いた先の12ファイル（`js/edit/PathCornerEditor.js`・`PathJoiner.js`・`PathSplitEditor.js`・`PathVertexEditor.js`・`PositionInputEditor.js`・`PositionInputRules.js`・`ShapeAlignEditor.js`・`ShapeAlignRules.js`・`ShapeExtentReader.js`・`ShapeInserter.js`・`ShapeOrderEditor.js`・`ShapeOrderRules.js`）を開いて照合した。ほかに `js/palette/OptionBarCornerGroup.js`・`OptionBarSplitGroup.js`、`js/edit/GroupEditor.js`・`ItemRenameEditor.js`・`TransformInputRules.js`、`js/core/InputTracker.js` を開いて記録の書いた先と探した範囲を確かめた。
  * 記録の書いた先に無い番号の探し方（`Grep`、対象 `js/`）：`次にマウス|マウスを動かす`（3件。`js/core/InputTracker.js:152`・`:477`・`:1347`）／`複数置き換え|replaceShapes|図形ごとに.*replaceShape|k回|k個`（`js/edit/PathCornerEditor.js` の k回・k個のみ。複数置き換えを足さない旨は無し）／`受理|欄ごと|欄によって|parseInputNumber`（`js/edit/`。`TransformInputRules.js:116` に「受理の条件は欄ごとに違う」あり）／`吸い付`（`js/` 268件。`ShapeAlignEditor.js`・`ShapeAlignRules.js` には0件。`PositionInputEditor.js:22`・`PositionInputRules.js:41` にあり）／`回した(形|図形|後).*(外枠|範囲選択|縦横)|縦横の外枠|回した形を囲む`（`ShapeExtentReader.js:50` のほか core の回転の説明のみ。範囲選択・クリック選択・頂点選択・整列・分布の記述は無し）／`隠れ|ロック`（`GroupEditor.js:27`・`ItemRenameEditor.js:17`）／`OptionBarSplitGroup` の `ボタン|キー`（`:31-32`）。
* **事実（実コードの記述）**:
  * `14-702` → OK（`PathCornerEditor.js:13` クラスJSDocに、名前と中身のずれと `#collectTargets` を1か所で使うため同じクラスに置く旨）
  * `A1-856` → OK（ハイライト無し：`PathCornerEditor.js:90`。キー・メニュー無し、ボタンだけ：`js/palette/OptionBarCornerGroup.js:39-41`）
  * `A1-868` → OK（見分ける表示・方向線を持たない：`PathCornerEditor.js:63`。キー・メニューの項目が無く入口はチェックボックスだけ：`OptionBarCornerGroup.js:39-41`）
  * `A1-1147` → OK（`14-702` と同じ事実。`PathCornerEditor.js:13`）
  * `A3-3533` → 不足（書かれていない部分：`VectorModel` に複数置き換えのメソッドを足さず `replaceShape` を図形ごとに呼ぶという選び方と、通知が `k` 回でも途中の通知の状態で表示が崩れないこと。`PathCornerEditor.js:18` は通知が `k` 回出ることだけ、`:25` は区間の切り替えで途中の通知の頂点の選択が合わないが最後に描き直される旨だけで、角の切り替え `toggle` の経路の「各通知の時点で正しい」は書かれていない。上の `複数置き換え|replaceShapes|…` の検索でも無し）
  * `A3-3535` → OK（`PathCornerEditor.js:74` `toggle`）
  * `A3-3542` → OK（書かない理由が成り立つ。`PathCornerEditor.js:63` に「角の点をキャンバス上で見分ける表示・角の点の方向線（ハンドル）に向けた照会は持たない」）
  * `A3-3607` → OK（書かない理由が成り立つ。`PathCornerEditor.js:90` に「切り替える区間をキャンバス上で強調する表示に向けた照会は持たない」）
  * `A3-1135` → OK（`PathJoiner.js:80`）
  * `A3-1138` → OK（`PathJoiner.js:57-61` `canJoin`。呼ばれた時点の倍率で `J` の結果と一致、開いている間はズームできない、ズームだけで真偽が変わる形）
  * `A1-878` → OK（`PathSplitEditor.js:17` 開く・閉じる専用の操作は持たない。閉じるは `PathJoiner`、開くは分割・区間の削除。ボタン・キーの割り当て無しは `js/palette/OptionBarSplitGroup.js:31-32`）
  * `14-770` → OK（`PathVertexEditor.js:37` 「再描画・カーソル・UI同期を自分で呼ばない」）
  * `A3-5126` → OK（場所違い）（`PathVertexEditor.js:68` はカーソルの更新を呼ばない旨と参照だけ。「次にマウスを動かすまで前のまま」は `js/core/InputTracker.js:1347`。検索 `次にマウス|マウスを動かす`）
  * `A3-5164` → OK（場所違い）（`A3-5126` と同じ。`js/core/InputTracker.js:1347`）
  * `14-184` → OK（`PositionInputEditor.js:80` `#resolveTargetAndBounds`）
  * `A3-3104` → OK（`PositionInputEditor.js:17` クラスJSDoc。ドラッグ中を見ず拒まない・`Tab` での確定が `beginEdit` と `commitEdit` の対を崩し得る・通常のマウス操作では起こりにくく対処を持たない）
  * `14-161` → OK（場所違い）（`PositionInputRules.js:43` に判定が `parseInputNumber` にも同じ形である旨と「受理の形を変えるときは両方を確かめる」。「受理の条件は欄ごとに違う」は `js/edit/TransformInputRules.js:116`。「まとめるときは変える」は予定の言い方で、書かなくてよい）
  * `14-209` → OK（場所違い）（`14-161` と同じ。`PositionInputRules.js:43`・`TransformInputRules.js:116`）
  * `A1-564` → OK（`PositionInputRules.js:43` 判定3行の内容（空でない・`Number`・有限）を挙げて `parseInputNumber` にも同じ形がある旨）
  * `A3-3091` → OK（`PositionInputRules.js:42`）
  * `A1-901` → OK（`ShapeAlignEditor.js:25`）
  * `A1-904` → 不足（書かれていない部分：整列・分布の結果で端点への吸い付きをしないこと。`ShapeAlignEditor.js:35` は「ビュー変換・スナップの設定を読まない」、`ShapeAlignRules.js:158` は「座標は丸めない」までで、端点への吸い付きに当たる語・言い換えが無い。検索 `吸い付` は両ファイルとも0件。記録の「既にある」の理由は成り立たない）
  * `A1-918` → OK（`ShapeAlignEditor.js:86`）
  * `A3-3135` → OK（`ShapeAlignEditor.js:24`）
  * `A3-3168` → OK（`ShapeAlignEditor.js:41-42`）
  * `A3-3169` → OK（`ShapeAlignEditor.js:25`。`A3-3176` の相手の記録と同じ内容。要旨の限定は無く足りる）
  * `A3-3176` → OK（`ShapeAlignEditor.js:25`）
  * `A3-3182` → OK（`ShapeAlignEditor.js:25`）
  * `14-773` → OK（`ShapeAlignRules.js:3` 先頭。外枠は `ShapeAlignEditor` が求めて渡す・手順と規則を分ける点は `ShapeOrderEditor`・`ShapeOrderRules` と同じ）
  * `A1-903` → OK（`ShapeAlignRules.js:155-156`）
  * `A3-3153` → OK（`ShapeAlignRules.js:152`）
  * `A3-3158` → OK（`ShapeAlignRules.js:153-154`）
  * `A3-3148` → OK（`ShapeAlignRules.js:155-156`。要旨の「基準にする図形・キャンバスを基準にする仕組みは作らない」は同じ文で足りる）
  * `A3-3183` → OK（`ShapeAlignRules.js:155-156`）
  * `14-105` → OK（`ShapeExtentReader.js:79-80` `getShapeBounds`。`core/` は `io/` を import できないため `wiring/ItemListWiring` が `drawThumbnail` へ渡す）
  * `14-112` → OK（`ShapeExtentReader.js:22`）
  * `14-117` → OK（`ShapeExtentReader.js:20`）
  * `14-118` → OK（`ShapeExtentReader.js:21`）
  * `A1-891` → OK（`ShapeExtentReader.js:49`）
  * `A1-1160` → OK（書かない理由が成り立つ。`14-117` と同じ事実が `ShapeExtentReader.js:20` に書かれている）
  * `A3-3640` → OK（書かない理由が成り立つ。`ShapeExtentReader.js:49` に書き出しの `bounds`・`W:`・`H:`・整列・分布が線を含む外枠である旨。`:2` 先頭にも書き出しの外枠と同じ求め方）
  * `A3-3642` → OK（`ShapeExtentReader.js:49`）
  * `A3-4070` → 不足（書かれていない部分：回した後も範囲選択・クリックの選択・頂点の選択・整列・分布が回した形を囲む縦横の外枠で働くこと。`ShapeExtentReader.js:48` は外枠のハンドル・位置の欄・幅と高さの欄の元であることを、`:50` は回した形を囲む縦横の外枠を返すことを書くが、範囲選択・クリックの選択・頂点の選択・整列・分布には触れない（整列・分布は `:49` で線を含む外枠を使う旨のみ）。検索 `回した(形|図形|後).*(外枠|範囲選択|縦横)|縦横の外枠|回した形を囲む` でも `js/edit/` には `:50` のみ）
  * `14-246` → OK（`ShapeInserter.js:61` `#insertsAtTarget`）
  * `15-107` → OK（`ShapeInserter.js:100` `insertDocument`）
  * `14-663` → OK（`ShapeOrderEditor.js:101` `moveTo`）
  * `14-670` → OK（`ShapeOrderEditor.js:16-17`）
  * `A1-924` → OK（書かない理由が成り立つ。`ShapeOrderEditor.js:14` に「入口はこの2つだけで、重なり順を変えるボタンは持たない」）
  * `A3-2003` → OK（`ShapeOrderEditor.js:13`）
  * `A3-2096` → OK（`ShapeOrderEditor.js:14`）
  * `A3-2098` → OK（`ShapeOrderEditor.js:16-18`、`GroupEditor.js:27`、`ItemRenameEditor.js:17`）
  * `A3-3272` → OK（`ShapeOrderEditor.js:101`）
  * `14-772` → OK（`ShapeOrderRules.js:4` 手順の `ShapeOrderEditor` と分けて規則だけをここに置く（`ShapeAlignRules` と同じ分け方））
* **推測・所見**:
  * `A3-3533` は、元の資料の「その時点の状態が正しい」が区間の切り替えでは実コードと合わない（`PathCornerEditor.js:25` が途中の通知の頂点の選択のずれを書いている）ため、記録が書き足さなかった。足すなら角の切り替えだけに限った言い方になる。
  * `A1-904` は、`ShapeAlignEditor.js:35` の「スナップの設定を読まない」を読み取れば入口が無いことは言えるが、端点への吸い付き（`edit/EndpointSnapper.js`）という名指しの語が無い。直すなら `ShapeAlignEditor.js` の依存の制約に「端点への吸い付きを通さない」を足す（`PositionInputEditor.js:22` と同じ言い方）。
  * `A3-4070` は、直すなら `ShapeExtentReader.js:50` の文に「範囲選択・クリックの選択・頂点の選択は選択の判定側が持つため通らない」といった事実を足すか、記録のとおり書かないとするなら理由を持ち主（`js/core/` のどのファイルか）のコメントで確かめる必要がある。範囲選択等の側のコメントは本タスクでは開いていない。
* **判定ごとの件数**:
  * OK 41・OK（場所違い）4・OK（書かない理由が成り立つ）5・不足 3（`A3-3533`・`A1-904`・`A3-4070`）・欠落 0・経緯 0・相違 0・記録なし 0（合計 53）

### タスク18: 要件1・2 照合（`js/edit/` ShapeStyleEditor〜TransformInputRules）
* **調査内容**: 番号の一覧（task18_ids.md）の29個（要件1 28・要件2 1）をすべて判定した。記録の書いた先を開いた：`js/edit/ShapeStyleEditor.js`（クラス・`COLOR_ITEMS`・`getPanelView`・`setStrokeEnabled`・`#setEnabled`・`#styleTargets`・`#finishPreview`）、`js/edit/SnapshotAdapter.js`（クラス・`capture`・`restore`）、`js/edit/StyleEyedropper.js`（クラス）、`js/edit/StylePanelRules.js`（先頭）、`js/edit/TransformInputEditor.js`（クラス）、`js/edit/TransformInputRules.js`（`parseInputNumber`）。2つ以上の RES に記録のある番号は無かった（`14-1052`・`A3-1629`・`14-768` は同じ RES の補足の記録つき。書いた先はすべて開いた）。「書かなかった」の2行（`A1-826`・`A3-3679`）は理由に挙がった `A3-1703`・`A3-4105` の書いた先（`ShapeStyleEditor` クラスの JSDoc）を開いて確かめた。`A3-1703` のスポイト分は `A1-844` の書いた先（`StyleEyedropper` クラスの「持たないもの」）を開いて確かめた。実コードとの突き合わせ：`grep -rn "updateNewShapeStyle" js`（`ShapeStyleEditor` 以外は `js/core/VectorModel.js` の定義と型の注記だけ）、`grep -n "startEyedropper\|cancelPicking\|isPickingShape\|pickShape\|syncToolPalette\|applyMode" js/main.js`（呼び出し元の記述と合う）。`14-768` の要旨「`PathJoinRules`と`PathJoiner`の分け方に合わせたもの」は、`grep -rn "PathJoin" js/edit/PathJoiner.js`・`grep -n "PathJoinRules\|PathJoiner" js/edit/StylePanelRules.js js/edit/ShapeStyleEditor.js`・`grep -rn "分け方に合わせ" js`・`grep -rn "StylePanelRules" js`（`StylePanelRules.js` と `ShapeStyleEditor.js` に該当なし）の4式で探して、無かった。
* **事実（実コードの記述）**:
* `14-618` → OK（`ShapeStyleEditor.js:52` クラスの JSDoc「直前に使った値（`model.updateNewShapeStyle`）を更新するのは本クラスだけ（`js/`の中の呼び出し元は本クラスのみで、`VectorModel`の中にも別の更新経路は無い）」。`grep updateNewShapeStyle js` で `ShapeStyleEditor` 以外の呼び出しが無いことも確認）
* `14-619` → OK（`ShapeStyleEditor.js:10` `COLOR_ITEMS` の JSDoc「`shapeKey`は…直前に使った値の色のキーも同じ名前。項目を足すときは`VectorModel`の`updateNewShapeStyle`が受理するキー（`NewShapeStyle`）とそろえる」）
* `14-632` → OK（`ShapeStyleEditor.js:316` `#styleTargets` の JSDoc「一番下の図形が変えられない…複合パスは反映先からも表示からも外す（表示だけ一番下の値を出すと、変えても変わらない値が出るため）」）
* `14-769` → OK（`ShapeStyleEditor.js:340` `#finishPreview` の JSDoc「`getShapes()`（全部）で見る…`getEditableShapes()`にしない。そうすると、プレビュー中にロックした図形の色が記録されないまま残り、取り消しで戻せなくなる」）
* `A1-826` → OK（書かない理由が成り立つ。理由の `A3-1703` の書いた先 `ShapeStyleEditor.js:53` クラスの JSDoc に「持たないもの：直前に使った値の保存（作業データ・ブラウザの保存先に入れない）とキャンバスごとの既定の色、透明度、独自のカラーピッカー」がある）
* `A3-1623` → OK（`ShapeStyleEditor.js:80` `getPanelView` の JSDoc「同じ状態なら何度呼んでも結果は同じ（覚えている色は…直前の表示を保つためだけに使う）」）
* `A3-1625` → OK（`ShapeStyleEditor.js:290` `#setEnabled` の JSDoc「線を「なし」にした後に選択を変えずに「あり」にすると元の色に戻る」。理由は「表示中の色（覚えている色を含む）」）
* `A3-1629` → OK（`ShapeStyleEditor.js:317` `#styleTargets` の JSDoc「読み込み中（`CanvasLibrary`の`loading`）は選択集合が空なので、結果の`shapes`も空になり、変更は直前に使った値だけへ向く（理由は`CanvasLibrary`）」）
* `A3-1652` → OK（`ShapeStyleEditor.js:339-341` `#finishPreview` の JSDoc「記録した図形が1つでも現在の図形に無ければ（入れ替わった）記録せず捨てる…入れ替わる場面は、取り消し・やり直し、キャンバスの切り替え、`?dev`の復元、削除」）
* `A3-1653` → OK（`ShapeStyleEditor.js:48-50` クラスの JSDoc「確定前に他の操作が起きた場合：`blur`・`keydown`の来ない操作（フォーカスを移さないボタンの押下、非同期に終わった読み込みによるキャンバスの切り替え）が確定の前に起きると…スナップショットに含まれる、または図形が入れ替わってその色の変化が履歴に残らないことがある（`console.warn`は出ず、停止しない）。ブラウザによっては1回のピッカーの操作が複数件の入力に分かれる」）
* `A3-1659` → OK（`ShapeStyleEditor.js:43-45` クラスの JSDoc「`Tab`でフォーカスを移して操作した場合だけ対が崩れ得る。そのとき`beginEdit()`がドラッグの前の状態を上書きし（`console.warn`）、その後のドラッグの`commitEdit()`は対を失って記録されず、ドラッグ前の位置へは取り消しで戻れなくなる。アプリは停止せず、対処していない」）
* `A3-1666` → OK（`ShapeStyleEditor.js:96` `setStrokeEnabled` の JSDoc「線を「なし」にした結果の見えない図形（何も描かれない図形）も受け付ける」）
* `A3-1703` → OK（`ShapeStyleEditor.js:53` クラスの JSDoc「持たないもの：直前に使った値の保存…透明度、独自のカラーピッカー（色の欄はブラウザ標準の`<input type="color">`）」。スポイトの取り込む項目を選ぶUIの分は、書かなかった（`A1-844` と同じ事実）で、`StyleEyedropper.js:39` クラスの JSDoc「持たないもの: …取り込む項目を選ぶUI…」を開いて確認した）
* `A3-3679` → OK（書かない理由が成り立つ。理由の `A3-4105` の書いた先 `ShapeStyleEditor.js:50` クラスの JSDoc に「色の欄のピッカーを開いたまま（確定前に）外枠のハンドルで拡大縮小・回転すると、選んだ図形が入れ替わるため、その色の変化は記録されず捨てられる（通常のマウス操作では起こりにくく、対処していない）」がある）
* `A3-4105` → OK（同上。`ShapeStyleEditor.js:50` に拡大縮小・回転の両方、図形が入れ替わるため色の変化が記録されず捨てられる旨がある）
* `14-262` → OK（`SnapshotAdapter.js:20` クラスの JSDoc「選択モード以外でも動く（選択集合を復元するかどうかだけが、注入された`shouldRestoreSelection()`の戻り値で決まる）」）
* `14-1052` → OK（`SnapshotAdapter.js:81-82` `restore` の JSDoc「続く`setSelection`で1つ以上選ばれれば選んでいるまとまりの一番上のもので決まり、選択が空なら今の値を引き継ぐ規則（元の場所のたどり）で決まる。保存はしない。取り消し・やり直しで描き込む先を無しにしないため、切り取り → 貼り付け・描いた図形の取り消し → 描き直しでは、フォルダの中でも一番下でも元の場所になる」。規則の番号は書かず名前で書いてある。`InsertTargetRules.js:75-78` を開いて、規則1「選んでいるまとまりが1つ以上 → 一番上のもの」、規則3「今も有効 → 同じ値」、規則4「無くなった → 元の場所」、規則2「null → null」と、書かれた内容が合うことを確かめた）
* `15-105` → OK（`SnapshotAdapter.js:64` `capture` の JSDoc「フォルダの`compound`（複合パス）は作業データに入るため、履歴の比較・記録の対象になる（`withoutCollapsed`は`collapsed`だけを外す）」）
* `A3-576` → 不足（`SnapshotAdapter.js:83` `restore` の JSDoc「頂点の選択はスナップショットに含まれず、取り消し・やり直しの後は頂点の選択が外れて図形の選択だけが戻る」はあるが、書かれていない部分：角・区間の切り替えと同じ。`SnapshotAdapter.js` を「角」「区間」で探しても該当なし。6章に挙げる）
* `A3-579` → OK（消した行の要旨「取り消し・やり直しの後は頂点の選択が外れ、図形の選択だけが戻る」は、相手 `A3-576` の書いた先 `SnapshotAdapter.js:83` `restore` の JSDoc にそのまま含まれる）
* `14-1040` → OK（`StyleEyedropper.js:29-31` クラスの JSDoc「呼び出し元: main.js：startEyedropper（I・ボタン。start）・applyMode（必ずstop）・cancel（Esc。cancelPicking）・syncToolPaletteの登録（onChange）。InputTrackerへ注入する補助（isPickingShape・pickShape…）」。`main.js:210-211`・`:398`・`:473`・`:1052` と合う）
* `A1-844` → OK（`StyleEyedropper.js:39` クラスの JSDoc「持たないもの: 連続の取り込み（1回取り込むと待ち受けがやむ）・取り込む項目を選ぶUI・画面の色からの取り込み・押している間だけ働く一時的なスポイト」）
* `A3-2263` → OK（`StyleEyedropper.js:23-25` 「待ち受けを操作モードにしない理由」の節：`InputTracker.setMode`は無条件にクリア・不変条件「選択集合は選択モード・頂点の選択モード以外では空」が崩れる）
* `A3-2264` → OK（`StyleEyedropper.js:26-27` 同じ節：選択モードのまま本クラスが持ち、InputTracker は照会`isPickingShape`と`pickShape`の呼び出しで関わるだけ、選択集合・ホバーの強調は保たれ、取り込み後は選択の状態のまま元の図形のツールへは戻らない）
* `A3-2269` → OK（`StyleEyedropper.js:33-36` 「待ち受けをやめる操作」の節：Esc・取り込み・`applyMode`を通る操作（V・H・P・数字キー・左のツールバーのほかのボタン…）・`?dev`の「JSONから復元」の成功。復元に失敗したときは続く）
* `A3-2270` → OK（`StyleEyedropper.js:37` 「待ち受けが続く操作」：取り消し・やり直し・全選択・選択の反転・削除・D・表示の切り替え・複製（Ctrl+D）・選択の状態での貼り付け）
* `14-768` → 不足（`StylePanelRules.js:2-3` 先頭「…を、手順を持つ`ShapeStyleEditor`と分けて担う」はあるが、書かれていない部分：「`PathJoinRules`と`PathJoiner`の分け方に合わせたもの」。上の4式で探して無かった。6章に挙げる）
* `A1-890` → OK（`TransformInputEditor.js:22` クラスの JSDoc「対象が頂点の選択のときは欄・ボタンを押せず、選んだ頂点だけの拡大縮小・回転・反転は持たない。傾き（シアー）の数値入力・回した後に外枠を傾いたまま残すこと・線の太さを変形に合わせることも持たない」）
* `A3-4216` → OK（`TransformInputRules.js:116` `parseInputNumber` の JSDoc「受理の条件は欄ごとに違う（幅・高さは0以下も拒み、位置の欄は負の値・0も受ける）ため…共通の関数にまとめず」）
* **推測・所見**: 確認した書いた先に、経緯の言い方（Phase の番号・「従来」など）は見当たらない。`14-1052` は規則の番号（規則1・3・4）を書かず名前で書いているが、要旨の事実（決まり方・元の場所になる場面）は含まれていると読んだ。`A3-576` は「角・区間の切り替えと同じ」が無いので不足とした。
* **判定ごとの件数**: OK 25／ OK（場所違い）0／ OK（書かない理由が成り立つ）2（`A1-826`・`A3-3679`）／ 不足 2（`14-768`・`A3-576`）／ 欠落 0／ 経緯 0／ 相違 0／ 記録なし 0（合計 29）

### タスク19: 要件1・2 照合（`js/io/` CanvasStorage〜DrawElementReader）
* **調査内容**: 番号の一覧 `task19_ids.md` の61番号（要件1が60、要件2が1（`A2-557`））を、記録の書いた先 `js/io/CanvasStorage.js`・`CodeExporter.js`・`DocumentFileIO.js`・`DocumentSerializer.js`・`DrawElementReader.js` を開いて照合した。各ファイルは通して読んだ（最大 DocumentSerializer.js 37KB のうち、番号の書いた先の JSDoc の周りを中心に開いた）。補助の検索：`grep -n "indexedDB\|IDBDatabase" js`（1ファイル。CanvasStorage.js のみ）、`grep -rn "onversionchange" js`（1件。CanvasStorage.js:15）、`grep -rn "source" js/io/DrawElementReader.js`（コメントに「sourceの無い」の言い方は無し）、`grep -rnE "sourceの無い|sourceが無い|sourceを持たない|sourceが.*ない" js`（0件）、`grep -rn "DrawElementReader" js -l`（4ファイル）、`grep -n "DrawElementReader\|source" js/io/FileContentReader.js`（27・30-34・88-97 行）、`grep -rnE "'group'|compound" js/io`（DocumentSerializer 以外では CodeExporter の描画要素 `compoundPath` の説明と DrawElementReader の `compoundPath` のみ。フォルダの語彙 `type: 'group'`・`compound: true` は DocumentSerializer 以外に無い）、`grep -rn "版を追加する手順" js`（1件。DocumentSerializer.js:187）。`A2-705`〜`A2-715` は表の「場所」（元の 491〜501 行＝コード例の各行）を表から引いて照合した。
* **事実（実コードの記述）**:
  * `15-127` → OK（`js/io/CanvasStorage.js:15-16` `STORAGE_CONFIG` の JSDoc に「他のタブが古い版でデータベースを開いている場合の`onversionchange`は扱っていない（版を上げる際は、自タブの接続を閉じる処理の追加を検討する）」。`onversionchange` は `js/` に他に無い。末尾の「検討する」の言い方は6章に境目として挙げた）
  * `A2-1014` → OK（`CanvasStorage.js:36-41` `CanvasRecord` の「保存しないもの」に、選んでいるフォルダ・描き込む先・頂点の選択・吸い付きの表示・新しく描く図形のスタイル（直前に使った値）・表示の状態（アウトライン・背景・グリッド・左右のパネルの表示）・スナップの設定（ON/OFF・単位）・基準点・比率の鍵・その行だけの表示にする前の表示の記憶が全部ある）
  * `A2-1018` → OK（`CanvasStorage.js:62` クラスの JSDoc。`file://`・ローカルサーバー経由・ポート番号が違う場合は別のキャンバス一覧）
  * `A2-1019` → OK（`CanvasStorage.js:63` クラスの JSDoc。後から書き込んだ側が残る）
  * `15-226` → OK（`js/io/CodeExporter.js:270-271` `toModuleText` の JSDoc。宣言の行の形を変えるときは `extractSpriteDataText` とテストも同時に直す）
  * `15-249` → OK（`CodeExporter.js:268-269` `toModuleText`。利用者の入力を含む値は JSON の文字列としてのみ入り、コードとして解釈されない）
  * `15-312` → OK（`CodeExporter.js:37-38` `DRAW_SOURCE` の JSDoc。図形の `toDrawElement`・`draw`・このテキストのどれかを変えたら残りとテストを揃える）
  * `A2-569` → OK（`CodeExporter.js:273-274` `toModuleText`。既定の import で受け取り、位置・回転を `ctx` に設定して `draw(ctx)`（焼き付けたときは焼き付けの `draw(ctx)`）を呼ぶ）
  * `A2-621` → OK（`CodeExporter.js:43` `DRAW_SOURCE`。塗りの分は明示設定に足さない・理由もある）
  * `A2-677` → OK（`CodeExporter.js:41-42` `DRAW_SOURCE`。エディタの図形の線が既定値で描かれているため、ゲーム側の `ctx` の値に左右されないよう明示する）
  * `A2-678` → OK（`CodeExporter.js:44-45` `DRAW_SOURCE`。`globalAlpha`・`globalCompositeOperation`・影・`filter`・変換は明示しない・理由・配置は `ctx` の変換で行う）
  * `A2-674` → OK（`CodeExporter.js:266-267` `toModuleText`。既定の export のみ・名前付き export を持たない理由・`this` を使わず `const { draw } = body` と取り出しても動く）
  * `A2-675` → OK（`CodeExporter.js:268-269` `toModuleText`。JSON のまま式として埋め込む・ES2019以降が前提・キーは本アプリが組み立てる固定のもの・利用者の入力を含む値は JSON の文字列としてのみ）
  * `A2-683` → OK（`CodeExporter.js:277` の例の1行目 `// _hero.js`）
  * `A2-705` → OK（`CodeExporter.js:278` `import body from './body.js';`）
  * `A2-706` → OK（`CodeExporter.js:279` `import head from './head.js';`）
  * `A2-707` → OK（`CodeExporter.js:280` `export default {`）
  * `A2-708` → OK（`CodeExporter.js:281` `draw(ctx) {`）
  * `A2-709` → OK（`CodeExporter.js:282` `body.draw(ctx);` と注記）
  * `A2-710` → OK（`CodeExporter.js:283` `ctx.save();`）
  * `A2-711` → OK（`CodeExporter.js:284` `ctx.translate(0, -40);`）
  * `A2-712` → OK（`CodeExporter.js:285` `head.draw(ctx);`）
  * `A2-713` → OK（`CodeExporter.js:286` `ctx.restore();`）
  * `A2-714` → OK（`CodeExporter.js:287` `}`）
  * `A2-715` → OK（`CodeExporter.js:288` `};`）
  * `A2-1007` → OK（`js/io/DocumentFileIO.js:111` `toSpriteModuleFileName` の JSDoc。名前の頭の `_` は規則3で除かれ、開いても戻らない（JSの往復で外れる。許容する判断））
  * `03-126` → OK（`js/io/DocumentSerializer.js:24-25` `GROUP_TYPE` の JSDoc。エディタの中のアイテムの `kind` は作業データの要素に出ない。`type: 'group'` と `kind` が別であることも同じ文）
  * `15-009` → OK（場所違い）（クラスの JSDoc `DocumentSerializer.js:237-243` に「DOM・図形種別の分岐・図形固有のプロパティ名を知らない（マイグレーション表の中だけは…知る）」「DOMにも依存しない」。「図形単位の変換は ShapeFactory・図形クラスへ委譲する」はクラスの JSDoc には無く、同じファイルの先頭の責務定義 `DocumentSerializer.js:4` にある）
  * `15-039` → OK（`DocumentSerializer.js:137-138` `migrateVersion3To4`。古いエディタが `type: 'group'` を未知の図形種別としてフォルダの中の図形ごと失うため・版を上げれば全体が断られる）
  * `15-053` → OK（`DocumentSerializer.js:251-255` `serialize`。入力は検証しない・`toJSON` を持たない要素が混ざると例外・アイテムまたは図形インスタンスの配列のみ・`model.getItems()` または `deserialize` の `items` を渡す・素の図形を渡すと名前の無い図形扱いで自動の名前が付き、フォルダは失われる）
  * `15-078` → OK（`DocumentSerializer.js:291-292` `deserialize`。図形クラスの実装不具合による例外も吸収する・理由に検証メッセージ以外が出たときは実装不具合を疑う）
  * `15-080` → OK（`DocumentSerializer.js:183` `MIGRATIONS`。引数を書き換えない・旧版の入力は呼び出し元の作業データそのものが渡るため）
  * `15-083` → OK（`DocumentSerializer.js:185` `MIGRATIONS`。履歴のスナップショットは凍結されている（現行版なのでマイグレーションには渡らない））
  * `15-084` → OK（`DocumentSerializer.js:192-193` `MIGRATIONS` の「版を追加する手順」4）
  * `15-093` → OK（`DocumentSerializer.js:348` `deserializeShapeElements` の JSDoc。`id` は `undefined` のままで `VectorModel` が付ける）
  * `15-104` → OK（`DocumentSerializer.js:160-161` `migrateVersion4To5`。古いエディタが複合パスを未知のキーとして黙って普通のフォルダとして開くと見た目が変わるため・版を上げれば全体が断られる・版5の作業データを古いエディタで開くと全体が断られる）
  * `16-1144` → OK（書かない理由が成り立つ）（`15-084` と同じ事実。`DocumentSerializer.js:192-193` `MIGRATIONS` に「test/io/へマイグレーションのテストを追加する（旧版の作業データが現行版として読めること、マイグレーションが引数を書き換えないこと等）」とあり、要旨の括弧の中身も同じ）
  * `47-036` → OK（`DocumentSerializer.js:295` `deserialize`。名前の無いファイルをインポートすると、ファイルの中の名前のまま入るため、キャンバスにある番号と重なる名前が付くことがある）
  * `A1-1127` → OK（`DocumentSerializer.js:346` `deserializeShapeElements`。フォルダの語彙（`type: 'group'`・`compound`）を知るのは `DocumentSerializer` だけで、変換関数側は図形データの配列を返すだけ。`js/io` の他のファイルに `'group'`・フォルダの `compound` が無いことは grep で確かめた）
  * `A2-503` → OK（`DocumentSerializer.js:208` `DocumentData` の JSDoc。要素に `kind` は出ない（図形は `type` で、フォルダは `type: 'group'`）。`GROUP_TYPE`（:25）にも同じ趣旨）
  * `A2-506` → OK（`DocumentSerializer.js:446` `#itemToElement` の JSDoc。`collapsed` を持たない作業データ・テストの形を変えないため）
  * `A2-516` → OK（`DocumentSerializer.js:241-242` クラスの JSDoc。選んでいるフォルダ・描き込む先・頂点の選択・吸い付きの表示・新しく描く図形のスタイル（直前に使った値）・表示の状態（アウトライン・背景・グリッド・左右のパネルの表示）・スナップの設定（ON/OFF・単位）。選択集合・ホバー・作成中の図形・選択矩形・ビュー変換は :239）
  * `A2-519` → OK（`DocumentSerializer.js:445` `#itemToElement`。図形クラスは `name`・`visible`・`locked`・フォルダを知らないので、要素の組み立て（と `#readElement` での読み取り）はここで行う）
  * `A2-527` → OK（`DocumentSerializer.js:116-117` `migrateVersion2To3`。そろえた後の描画・当たり・外枠・書き出しは版2の読み方と同じ・`points[3]`・`[4]` は版2・版3のどちらの読み方でも形に効かない）
  * `A2-528` → OK（`DocumentSerializer.js:118` `migrateVersion2To3`。回した・上下に裏返した円・弧は半径を右端・上端の座標から読む古いエディタで形が変わって読まれるため）
  * `A2-532` → OK（`DocumentSerializer.js:137-138` `migrateVersion3To4`）
  * `A2-551` → OK（`DocumentSerializer.js:44-45` `migrateVersion1To2`。上げないと `strokeColor: null` の図形が古いエディタで黙って捨てられるため）
  * `A2-552` → OK（`DocumentSerializer.js:42-43` `migrateVersion1To2`。`strokeColor` に触れない・版1で不正だった `strokeColor: null` も版2の規則で線なしとして読まれる・エディタが書き出した版1には現れない値・許容）
  * `A2-560` → OK（`DocumentSerializer.js:241` クラスの JSDoc。作業データの内容にキャンバス名は含まれない）
  * `A2-659` → OK（`DocumentSerializer.js:348` `deserializeShapeElements`。`15-093` と同じ文）
  * `A2-663` → OK（`DocumentSerializer.js:347` `deserializeShapeElements`。組み立てた複合パスのフォルダは `children` が図形データの配列なので平らに1つの中へ並ぶ・内側のフォルダは戻らず、要素にあった隠す指定も戻らない）
  * `A2-555` → OK（`DocumentSerializer.js:195-196` `MIGRATIONS`。旧版は読み込むときに戻り値の上で現行版へ移行するだけで、入力のデータ・ブラウザ内の記録は書き換えない・記録が現行版になるのは次に保存されたとき）
  * `A2-557` → OK（相手 `A2-555` の書いた先と同じ `DocumentSerializer.js:195-196`。要旨は版4の記録が版5になるという一般則の1例で、`MIGRATIONS` の「現時点の登録」に版4→版5（:201）があり、現行版は `CURRENT_DOCUMENT_VERSION = 5`（:21）。消した行の要旨に具体的なファイル名・要素名・操作は無く、版の番号だけの具体化であるため `OK`）
  * `15-278` → OK（`js/io/DrawElementReader.js:189-190` `convertEllipse`。`points` を `[中心, 中心 + u, 中心 + w, 開始角の点, 中心 + u]` にする・輪郭は `中心 + u·cos t − w·sin t`・`rotation`・開始角を含む輪郭と同じになる `u`・`w` を求める）
  * `15-280` → OK（`DrawElementReader.js:69-70` `exactCosSin`。ちょうどの値を使う理由）
  * `A1-812` → 不足（書かれていない部分：sourceの無いJSのelementsから組み立てるときの場面。`js/io/DrawElementReader.js:255-257` `toShapeData` の JSDoc には、四角い閉じたパスを矩形に戻さないこと・曲線の通る点や角・フォルダ・名前を付けないこと・半周でない弧や1周でない円を図形として表さないこと、という変換の規則はある。しかし「sourceの無いJSのelementsから組み立てるとき」という場面は `DrawElementReader.js` に無く、別ファイル `js/io/FileContentReader.js:27・31-33` にだけある。事実が2か所に分かれているため `OK（場所違い）` には当たらない）
  * `A2-650` → OK（`DrawElementReader.js:113` `convertPolyline`。四角い閉じたパスも矩形には戻さず、4点・4区間の閉じたパスになる）
  * `A2-652` → OK（`DrawElementReader.js:156` `convertBezierPath`。曲線の通る点・角（`corners`）は推し量らず付けない）
  * `A2-653` → OK（`DrawElementReader.js:178` `convertQuadratic`。`quadratic` → `curve`（図形データの `type: 'curve'`）・3点でなければ `Curve.fromJSON` が断り読み飛ばされる）
  * `A2-655` → OK（`DrawElementReader.js:189-191` `convertEllipse`。`points` の約束・輪郭の式・`rotation`・開始角を含む輪郭と同じになる共役な半径を求める・4分の1回転の整数倍のときはちょうどの値）
  * `A2-661` → OK（`DrawElementReader.js:156-157` `convertBezierPath`。区間はすべて曲がり方を持つ区間（`bezier`）になるため、頂点を動かしてもなめらかにつなぎ直さない）
* **判定ごとの件数**: `OK` 58 ／ `OK（場所違い）` 1（`15-009`）／ `OK（書かない理由が成り立つ）` 1（`16-1144`）／ `不足` 1（`A1-812`）／ `欠落` 0 ／ `経緯` 0 ／ `相違` 0 ／ `記録なし` 0。合計 61（一覧の番号の数と一致）。要件1が60、要件2が1（`A2-557`）。
* **推測・所見**: 判定は `A1-812` の1件が `不足`（`toShapeData` の JSDoc に、sourceの無いJSのelementsから組み立てるときの場面を足す直しが要る）で、残りは `OK` 系。`A2-683`・`A2-705`〜`A2-715` のコード例は、`CodeExporter.js:277-288` の1つのコードブロックに1行ずつ入っていて、元の資料の 490〜501 行と同じ並び。

### タスク20: 要件1 照合（`js/io/` FileContentReader・SpriteSerializer）
* **調査内容**:
  * 一覧の32個すべてについて、記録の書いた先を実際に開いて照合した。`js/io/FileContentReader.js`（`deserializeFromText` のJSDoc :44-53）と `js/io/SpriteSerializer.js`（全体 456行を通読）。
  * 書いた先に要旨がすべてあったため `grep` での探索は不要だった。補助の確認として `grep -n "CONVERTER_BY_KIND" js/io/DrawElementReader.js`（:242・:270 の2件）、`grep -n "未知" js/io/DrawElementReader.js`（:260・:268・:297 の3件）、`grep -n "isFillable" js/io/SpriteSerializer.js`（0件。`A2-593` の判定根拠）を使った。
  * 相違の印の行は一覧に無い。
* **事実（実コードの記述）**:
  * `15-291` → OK（`FileContentReader.deserializeFromText` のJSDoc :47-48。フォルダ（自動の名前「フォルダ n」・表示・ロックなし）・輪郭ごとの図形（自動の名前・線塗り太さは要素の値）・内側のフォルダは戻らず平ら・隠れていた図形は戻らない、のすべてあり）
  * `15-293` → OK（`FileContentReader.deserializeFromText` のJSDoc :50）
  * `A1-810` → OK（`FileContentReader.deserializeFromText` のJSDoc :46）
  * `12-056` → OK（`cubicAxisRange` のJSDoc :132「制御点（式の結果）から求め、Catmull-Romの式は持たない」）
  * `12-1134` → OK（`SPRITE_FORMAT_VERSION` のJSDoc :24）
  * `15-074` → OK（`bezierPathRange` のJSDoc :172。外枠を「範囲」と書くが同じ事実）
  * `15-157` → OK（`SpriteSerializer.serialize` のJSDoc :367。`model.getItems()`・`DocumentSerializer.deserialize` の `items`・素の図形はすべて表示）
  * `15-170` → OK（`SpriteSerializer` クラスのJSDoc :337-338。DOM非依存・キャンバス名・図形種別の分岐・図形固有のプロパティ名を知らず、各図形の `toDrawElement()`（`shapes/` の共通契約）を呼ぶだけ）
  * `15-187` → OK（`ellipseRange` のJSDoc :200。描画要素の値だけから求め `points` の約束を知らない・`io/` は `shapes/` を import できない・式は `io/` のここ1か所だけ）
  * `15-215` → OK（`SpriteSerializer.computeShapesBounds` のJSDoc :389）
  * `15-218` → OK（`SHAPE_RANGE_BY_KIND` のJSDoc :286-287。①〜⑥すべて、⑤は `CONVERTER_BY_KIND` とテスト・足さなければ未知の kind として読み飛ばし。`CONVERTER_BY_KIND` は `js/io/DrawElementReader.js:242` に実在）
  * `15-219` → OK（`SHAPE_RANGE_BY_KIND` のJSDoc :288）
  * `A1-815` → 不足（`SpriteSerializer.stringify` のJSDoc :412-413「ファイルとして出力・読み込みはしない（スプライトはJSだけ。`.json`は作業データファイル）」。書かれていない部分：確認用ページでのJSONの表示をしない。`grep -n "確認用" js/io/SpriteSerializer.js` は :344・:345 のみで、JSON表示に触れる文は無い）
  * `A1-905` → OK（`SpriteSerializer.serialize` のJSDoc :368。位置の欄の値の保存も書き出しの座標も丸めない）
  * `A2-568` → OK（`SpriteData` typedef :64。`draw(ctx)` だけ・`CanvasCache` の `options.bounds`・`bounds` の読み方・`format`・`formatVersion`・`elements`・`source` は読まない）
  * `A2-577` → OK（`SpriteData` typedef :61）
  * `A2-588` → OK（`SpriteData` typedef :63）
  * `A2-589` → OK（`SpriteData` typedef :62）
  * `A2-591` → OK（`DrawElement` typedef :50）
  * `A2-593` → 不足（`DrawElement` typedef の `fillColor` :56「塗れない形の図形からはnullが入る。`source`には元の値が残る」。書かれていない部分：塗れる形（`isFillable()` が真）なら図形の `fillColor` を出す、という条件の側と `isFillable()` の名前。`SpriteSerializer.js` に `isFillable` は0件）
  * `A2-605` → OK（`DrawElement` typedef :50）
  * `A2-612` → OK（`DrawElement` typedef :51。書き出したJSの `draw` もこれに従う・項目を足しても既存の項目の意味を変えないため、の両方あり）
  * `A2-627` → OK（`SpriteData` typedef :61）
  * `A2-628` → OK（`SPRITE_FORMAT_VERSION` のJSDoc :22-23。エンジンが読む部分の列挙・読む側が使っていない項目を外すだけなら上げない・作業データだけ版が上がっても上げない）
  * `A2-635` → 不足（`SPRITE_FORMAT_VERSION` のJSDoc :23。`source.version` だけが上がる変更では上げない・エンジンは `source` を読まないため連絡票も要らない、はある。書かれていない部分：版4。「版4」は :19 の版の履歴にだけあり、:23 付近には無い）
  * `A2-639` → OK（`SpriteSerializer.checkFormat` のJSDoc :344。識別子は手がかり・「開く」「インポート」と確認用ページ・唯一の入口。3値は :347）
  * `A2-666` → OK（`SpriteData` typedef :65。0×0の原点の点にしない理由・`null` を確かめる・書き出し時にエディタが計算した値で再計算しない）
  * `A2-669` → OK（`ellipseRange` のJSDoc :200）
  * `A2-671` → OK（`SpriteSerializer.#computeBounds` のJSDoc :423）
  * `A3-3046` → OK（`SpriteSerializer.serialize` のJSDoc :368）
  * `A3-4098` → OK（`ellipseRange` のJSDoc :200「`io/` のここ1か所だけが持つ（`shapes/` は持たない）」）
  * `A2-570` → OK（書かない理由が成り立つ。`SPRITE_FORMAT_VERSION` のJSDoc `js/io/SpriteSerializer.js:23` に「本版を上げるとき・JSのexportの形や`draw`の約束を変えるときは、エンジンへ連絡票を出す」とある。記録の言う「:23-24」のうち :23 が該当）
* **推測・所見**:
  * `A2-593` は、記録が「塗れない形でnullになる点は各図形の `toDrawElement` と typedef にすでにあった」としていた。typedef にあるのは「塗れない形の図形からはnullが入る」までで、`isFillable()` の名前と「図形に `fillColor` が残っていても出さない」の趣旨は `source` の注記から読める程度。厳しめに不足とした。
  * `A2-570` は、理由に挙げた `SpriteSerializer.js:23` の文を開いて確認した。理由にある「2章の行 `js/io/SpriteSerializer.js` だけ」は、資料側の確認は本タスクの範囲外のため見ていない。
* **判定ごとの件数**:
  * OK 28・OK（場所違い）0・OK（書かない理由が成り立つ）1・不足 3（`A2-593`・`A1-815`・`A2-635`）・欠落 0・経緯 0・相違 0・記録なし 0。合計 32（一覧の番号の数と一致）。

### タスク21: 要件1・2 照合（`js/palette/` CanvasPalette〜OptionBarAlignGroup）
* **調査内容**: 番号の一覧 `task21_ids.md` の47個（要件1 45・要件2 2）を、書いた先の `js/palette/CanvasPalette.js`・`DevPanel.js`・`ItemListPanel.js`・`MenuBar.js`・`OptionBarAlignGroup.js` のコメントを開いて照合した。書いた先に無い部分の探索に使った式（件数）：`grep -n "作業ファイルの出力|作業ファイル.*出力" js/edit/CanvasFileOperations.js`（1件：41行）、`grep -rn "作業ファイル.*(出力|書き出).*(無|ない|しない|持たない)" js`（0件）、`grep -n "isDragging|ロック中|打った名前" js/wiring/ItemListWiring.js`（90・134行ほか）、`grep -rn "✓" js | grep 複合|compound`（0件）、`grep -rn "複合パス.*✓|✓.*複合パス|複合パスの項目" js index.html`（0件）、`grep -n "checkable" js/core/MenuItemRules.js`（153〜155・162行ほか）、`grep -rn "Space.*パン" js/core/InputTracker.js js/core/KeyboardShortcuts.js`（InputTracker.js:1372、KeyboardShortcuts.js:145）、`grep -n "canvas-list-initial-rows|canvas-row-height" index.html`（37・39・810・811行）。相違の印の行・補足の記録は5章の抜き出しが無い番号を含め、いずれも一覧に相違の印は無かった。
* **事実（実コードの記述）**:
  * `01-173` → OK（`CanvasPalette.js` `CanvasPalette` ■操作 89行「ファイルを選ぶ`input`を…2つに分けるのは、どちらの項目から開いた小窓かを覚える状態を持たずに済むため」）
  * `13-515` → OK（場所違い）（`CanvasPalette.js` 先頭4行に「新規作成・出力（JS）・開く・インポートのボタンは持たず…メニューの項目から呼ばれる」。「作業ファイルの出力は無い」は `js/edit/CanvasFileOperations.js:41`「作業データファイル（`.ozve.json`）の出力は持たない」にある）
  * `A1-1113` → 不足（書かれていない部分：メニュー名「ファイル」）（`13-515` と同じ事実。`CanvasPalette.js` 先頭4行は「メニューの項目から呼ばれる」までで、要旨の「メニューの『ファイル』から行う」のメニュー名「ファイル」が無い。6章参照）
  * `13-523` → OK（`CanvasPalette.js` ■持たないもの 96行：読み込みの判定は `CanvasFileOperations`、空の名前などは `CanvasLibrary` 側）
  * `13-524` → OK（場所違い）（`index.html:39`・`:806-807`）（`CanvasPalette.js` ■持たないもの 97〜99行は開閉・高さ・`×`を持たないこと、`SidePanelColumn`・`SidePanelWiring`、`index.html` のCSSの変数、`SidePanelColumn.setScrollHeights` を書くが、要旨の「初期の高さ＝5行・最小の高さ＝1行」の数は無く「数は`index.html`にだけ書く」と指すだけ。数は `index.html:39`（`--canvas-list-initial-rows: 5`）と `index.html:806-807` のキャンバスの一覧のコメント（807行目「初期の高さ（5行…）、min-heightは最小の高さ（1行）」）にある）
  * `01-168` → OK（`CanvasPalette.js` 4行「パネルにボタンの段は無い」）
  * `13-038` → OK（`DevPanel.js` `DevPanelActions` 20〜21行「例外を捕捉しないため…結果表示欄が更新されない。`onImport`側の処理を増やすときは例外を漏らさないこと」）
  * `13-554` → OK（`ItemListPanel.js` `getSelectedRowIds` 443行「使う側（`ItemListWiring`の`sync`）が「選択が変わったか」を決める比較に使う」）
  * `13-588` → OK（`ItemListPanel.js` `ItemListPanel` ■行のドラッグの表示 107行「`.item-list`の子に行以外の要素を足さない（`render`・`getSelectedRowIds`・`getViewport`が子＝行を前提にしているため）」）
  * `A1-1105` → OK（書かない理由が成り立つ）（`13-588` と同じ事実。107行に書かれている）
  * `A3-4705` → OK（書かない理由が成り立つ）（`13-588` と同じ事実。107行に `getViewport` も含めて書かれている）
  * `13-590` → OK（`ItemListPanel.js` `render` 303行「図形を変えない通知（ホバー等）ではDOMへの書き込みが0になる」）
  * `13-591` → OK（`ItemListPanel.js` `render` 304行「行の要素はidごとに持ち回り、作り直さない。ダブルクリック（2回のクリックの間に同期が走る）が成り立つ前提でもある」）
  * `53-096` → OK（書かない理由が成り立つ）（`13-591` と同じ事実。304行）
  * `A3-4548` → OK（書かない理由が成り立つ）（`13-591` と同じ事実。304行）
  * `A3-4600` → OK（`ItemListPanel.js` `render` 305行「編集中の名前の欄の`value`には触れない」）
  * `13-593` → OK（`ItemListPanel.js` `ItemListPanelOptions` の `onRowPress` 90行「押下のたびに呼ぶのは、使う側が押下のたびにclick抑止の残りを消せるようにするため」）
  * `53-104` → OK（同 90行「三角（`.item-row-toggle`）の上の押下でも呼ぶので、三角から押して動かせば行のドラッグになり、動かさずに離せば`onGroupToggle`で開閉する」）
  * `56-022` → OK（書かない理由が成り立つ）（`53-104` と同じ事実。90行に書かれている）
  * `13-601` → OK（`ItemListPanel.js` `ItemListPanelOptions` の `onRowHover` 93行「`mouseover`ではなく`mousemove`で通知する。キーでのモード切り替え・取り消し等でホバーが消えた後も、カーソルが動けば当て直されるため」）
  * `A3-4580` → OK（書かない理由が成り立つ）（`13-601` と同じ事実。93行に書かれている）
  * `13-604` → OK（`ItemListPanel.js` `startNameEdit` 580行「`spellcheck`・`autocomplete`は切り、`maxlength`は付けない（長さは規則`normalizeItemName`が整える）」。`02a` の「書かなかった（`startNameEdit` が担う）」とも合う）
  * `13-605` → OK（同 581行「`isTextInputElement`が真になるため、編集中はすべてのショートカット・スペースパンが働かない」）
  * `13-609` → OK（場所違い）（`startNameEdit` 583行に「欄の`blur`で確定する（`onNameCommit`を呼ぶ）」。「確定は`isDragging()`もロック中も見ない（打った名前を失わないため）」は `js/wiring/ItemListWiring.js` 90行（`constructor` の JSDoc）と134行の `//` にある）
  * `13-613` → OK（`ItemListPanel.js` `ItemListPanel` 103〜104行「操作モード・ロック中かどうか・選択の規則も知らない（受け取るのは`rows`の`selected`だけで、選択集合の写しを持たない）」）
  * `33-019` → OK（`ItemListPanel.js` `startNameEdit` の `keydown` の `//` 603行「Escが選択の解除を起こしてしまうため、伝播を止める」）
  * `A1-919` → OK（`ItemListPanel.js` 先頭4行「一覧の幅の変更・検索・絞り込み・行を右クリックしたメニュー・すべて折りたたむ／開くボタンは持たない」）
  * `A3-4570` → 不足（書かれていない部分：キャンバスと同じ動きであること）（`ItemListPanel.js` `ItemListPanel` ■構成 120行「パネル・行に`tabindex`を付けず、`mousedown`を`preventDefault()`しない（数値の欄などのフォーカスが外れて確定するため）」。要旨の「今のキャンバスと同じ動き」の比較が無い。6章参照）
  * `A3-4637` → OK（同 121行）
  * `A3-4709` → OK（`ItemListPanel.js` `#finishNameEdit` 628行「`blur`のハンドラ（`startNameEdit`の中）は控えが自分の欄でなければ何もしないので、取りやめの後に確定は起きない」。コードは609行で `this.#editing && this.#editing.input === input`）
  * `A3-4591` → OK（書かない理由が成り立つ）（`13-605` と同じ事実。`startNameEdit` 580〜581行に `<input type="text">`・`isTextInputElement`・ショートカット・スペースパンが書かれている）
  * `13-532` → OK（`MenuBar.js` `MenuBar` ■知らないこと 82〜83行「`VectorModel`・図形データ・選択状態・`InputTracker`・`HistoryManager`も知らない」）
  * `13-537` → OK（同 ■操作 63〜64行「`blur()`するのは、押したボタンにフォーカスが残って`Tab`・`Space`を奪わないため」）
  * `13-539` → OK（同 ■構成 58〜60行「`aria-checked`は付けない。`aria-pressed`も付けない（付けると`FocusKeyYieldRules`の`isToggleButtonElement`が真になり、フォーカス中の`Space`がパンにならなくなるため）」）
  * `13-541` → OK（同 ■知らないこと 81〜83行（`core/MenuBarRules`・`core/MenuItemRules`・`wiring/MenuBarWiring`）と、75・96行「開閉の状態は持たない（直近の表示に使った値の控えのみ）」・`#renderedOpenMenuId` の JSDoc。3つのファイルは実在）
  * `A1-956` → OK（`MenuBar.js` 先頭4行「上端の2行（メニューバーの行・オプションバーの行）の中身の入れ替えは持たない」）
  * `A1-959` → OK（同 ■操作 69〜70行「覆いはホイールを購読せず、`Ctrl`+ホイールも抑止しない。覆いの上のホイールは何もせず…`Ctrl`+ホイールはブラウザの拡大縮小が働く」）
  * `A1-962` → OK（同 ■表示 77〜78行「プルダウンが画面の右端・下端からはみ出るときの折り返しは無い（メニューはメニューバーの左端に並び、項目の数が少ない前提）」）
  * `A3-170` → OK（場所違い）（`MenuBar.js` ■操作 67行「覆いはキャンバスより手前で`mousedown`を受けてメニューを閉じるだけなので、`Space`を押していてもパンは始まらない」。「Space のパンは KeyboardShortcuts ではなく InputTracker の担当」は `js/core/KeyboardShortcuts.js:145`・`js/core/InputTracker.js:1372` にある）
  * `A3-6133` → OK（書かない理由が成り立つ）（`13-537` と同じ事実。`MenuBar.js` 63〜64行）
  * `A3-6137` → OK（書かない理由が成り立つ）（`A1-959` と同じ事実。`MenuBar.js` 69〜70行）
  * `A3-6156` → OK（相手 `A3-6137` の記録の書いた先 `MenuBar.js` ■操作 69行「覆いはホイールを購読せず、`Ctrl`+ホイールも抑止しない」に、消した行の要旨「ホイールの抑止はしない」がある）
  * `A3-6167` → OK（`MenuBar.js` ■操作 68行「右ボタンの`mousedown`でも閉じ（ボタンの種類は見ない）、そのあとにブラウザの右クリックのメニューが出ることがある」）
  * `A3-6169` → 不足（書かれていない部分：4つのメニュー・最大12行の数）（`A1-962` と同じ事実。`MenuBar.js` 77〜78行は「メニューはメニューバーの左端に並び、項目の数が少ない前提」までで、「4つ」「最大12行」の数が無い。6章参照）
  * `A1-958` → 不足（相手 `A3-6153` の書いた先 `MenuBar.js` `MenuBar`：「`Alt`でメニューを開くこと・矢印キーでの項目の移動・右クリックのメニューは持たない」は ■操作 71行、✓は ■表示 76行「`itemStates`の`checked`に従って描くだけで、どの項目に付くかは`core/MenuItemRules`が決める」。書かれていない部分：「複合パスの項目に✓は無い（付かない）」。`MenuItemRules.js` にも `checkable` が `outline`・`background`・`grid`・`hidePanels` だけという記述は無く、`grep` で 0件。記録も「書かず5章へ」）
  * `A3-6153` → OK（`MenuBar.js` ■操作 71行「`Alt`でメニューを開くこと・矢印キーでの項目の移動・右クリックのメニューは持たない（キー・`contextmenu`を購読しない）」）
  * `A1-900` → OK（`OptionBarAlignGroup.js` `OptionBarAlignGroup` ■操作の入口 55〜56行「整列・分布の入口は、このまとまりの8つのボタンだけ。`core/KeyboardShortcuts`の`SHORTCUT_BINDINGS`にキーの割り当ては無く…左のツールバー（`index.html`の`#left-toolbar`）などに、微調整のボタンは置かない」）
* **判定ごとの件数**: OK 30・OK（場所違い）4・OK（書かない理由が成り立つ）9・不足 4・欠落 0・経緯 0・相違 0・記録なし 0。合計 47（一覧の番号の数 47 と一致）。
* **推測・所見**: `A1-958` の不足は「複合パスの項目に✓は無い」の1点だけ。直す案は、`MenuBar` ■表示の✓の行に「複合パスの項目には✓が付かない」を足すか、`MenuItemRules` の `MENU_DEFINITIONS` の `checkable` の JSDoc に「✓を持つのは `outline`・`background`・`grid`・`hidePanels` だけ」を足す（持ち主は `MenuItemRules` 側）。@@SECTION5

### タスク22: 要件1・2 照合（`js/palette/` OptionBarCornerGroup〜ViewToggleGroup）
* **調査内容**: 一覧 `task22_ids.md` の38番号（要件1 35・要件2 3＝`A3-3063`・`A3-2605`・`A3-2773`）を、記録の書いた先の `js/palette/` の10ファイル（`OptionBarCornerGroup.js`・`OptionBarPositionGroup.js`・`OptionBarSizeGroup.js`・`OptionBarSplitGroup.js`・`OptionBarStyleGroup.js`・`OptionBarTransformGroup.js`・`SidePanelColumn.js`・`ToolPalette.js`・`UnitSnapGroup.js`・`ViewToggleGroup.js`）の先頭コメント・クラスのJSDoc・`#renderColor` のJSDocを開いて照合した。ほかに、記録が挙げる根拠を `js/core/KeyboardShortcuts.js`（`SHORTCUT_BINDINGS` の `Tab` → `toggleFloatWindows`：221行、スナップのキーが無いこと：`grep -n "snap\|Snap"` 0件）、`js/core/FocusKeyYieldRules.js`（`isSpaceYieldedElement`：76行）、`index.html`（`step="any"`：1015〜1029行、`#editor-canvas`：989行、`#left-toolbar`：1067行）で確かめた。記録の書いた先に要旨があったので、【探し方】の grep（同じファイル・同じフォルダ・ほかの場所の検索）は使っていない（`欠落`・`記録なし` が無いため）。「書かなかった」の理由は、理由に挙げた持ち主（`13-116`・`13-002`・`13-049`・`13-044`・`01-674`・`A3-6082`・`13-067`・`A1-878`）の書いた先を開いて確かめた。相違の印のある行は無い。
* **事実（実コードの記述）**:
  * `01-533` → OK（`OptionBarCornerGroup` クラスJSDoc「■ まとまりの構成」の「チェックボックスとラベルは常にDOMに置く（頂点の選択の間だけ現れる作りではない。押せないときは`disabled`）」。`js/palette/OptionBarCornerGroup.js` 52行付近）
  * `13-116` → OK（同「■ 名前と中身」に、名前は`Corner`だが中身は角のチェックボックスと区間の切り替えの2つのボタン、まとまりごとにUI部品1つのため区間の切り替えも角のまとまりに置く、とある）
  * `13-121` → OK（同「■ 区間の切り替えのボタン」に、`blur`しないので`Enter`で押せるときだけもう一度切り替わる（整列・分割のボタンと同じふるまい）とある）
  * `A3-1682` → OK（書かない理由が成り立つ）（理由の `13-116` の書いた先「■ 名前と中身」に「まとまりの一部だけを別のUI部品にすると、ルート要素を2つの部品が分け合うことになり分け方が崩れる」がある。`js/palette/OptionBarCornerGroup.js`）
  * `A3-3539` → OK（同「■ `change`のあとの処理」に、`Tab`でフォーカスして`Space`で切り替えても切り替え後に外れ、外れた後の`Tab`は`toggleFloatWindows`だけでチェックボックスへは戻らないとある。`Tab` の割り当ては `js/core/KeyboardShortcuts.js:221` で確認）
  * `A3-3595` → 不足（書かれていない部分：不具合ではない）（理由の `13-121` の書いた先 `OptionBarCornerGroup`「■ 区間の切り替えのボタン」（`js/palette/OptionBarCornerGroup.js:50-51`）に、`Enter`で押せるときだけもう一度切り替わる（整列・分割のボタンと同じふるまい）・「チェックボックスは`Space`を譲るため`blur`が要る点が違う」はあるが、「不具合ではない」という言葉は無い）
  * `A3-3096` → OK（`OptionBarPositionGroup` クラスJSDoc「■ 操作の通知」に「欄は`step="any"`（`index.html`）のため、欄の矢印の刻みはブラウザ既定（1）で、矢印を1回操作するごとに`change`で確定される」。`index.html:1015` で `step="any"` を確認）
  * `A3-3102` → OK（同「■ キーとの関係」に、`isTextInputElement`が真で`Ctrl`+`Z`はブラウザの欄の文字の取り消しになり、アプリの取り消しはキャンバスのクリックなどで欄の外へフォーカスを出してから行う、とある）
  * `A3-3063` → OK（相手 `A3-3121` の書いた先 `OptionBarPositionGroup` の「■ 保存」に「欄の値は保存しない（持つのは最後に表示した内容`#lastView`だけ）」がある。消した行の要旨は「欄の値は保存しない」だけ）
  * `A3-3121` → OK（同「■ 保存」）
  * `13-089` → OK（`OptionBarSizeGroup` クラスJSDoc「■ キー」に「鍵は`aria-pressed`を持つ`button`のため、フォーカス中の`Space`はパンにならず、ボタンの標準操作になる（`core/FocusKeyYieldRules`）」）
  * `13-132` → OK（`OptionBarSplitGroup` クラスJSDoc「■ まとまりの構成」に「まとまり1つにUI部品1つを置く分け方に従い、本クラスは角のまとまり（`OptionBarCornerGroup`）の責務に入れない別のUI部品」がある）
  * `13-136` → OK（同「■ 操作の入口」に「『分割』『区間を消す』のボタンにキーは割り当てない（`SHORTCUT_BINDINGS`に無い）」）
  * `A3-1209` → OK（書かない理由が成り立つ）（理由の `A1-878` の書いた先 `OptionBarSplitGroup`「■ 操作の入口」に「閉じたパスを開く専用のボタン・キーは無く、閉じる専用のボタン・キーも無い」がある。02b の「書かなかった（`js/shapes/` の外が担う）」の理由も成り立つ）
  * `01-181` → OK（`OptionBarStyleGroup` クラスJSDoc「■ 表示の規則」に「状態の持ち方は`aria-pressed`だけで、`.active`は併用しない」）
  * `13-002` → OK（同クラスJSDoc本文に「色はブラウザ標準の`<input type="color">`で選び、独自のカラーピッカーは持たない」）
  * `13-044` → OK（同「■ 表示の規則」に「太さの欄は、フォーカスがある間は値を書き換えない（`model.onChange`の経路で`render`が呼ばれても、打ち込み途中の値が消えないようにするため）」）
  * `13-045` → OK（`OptionBarStyleGroup.#renderColor` のJSDocに「値は今の値と違うときだけ代入する（ピッカーの操作中の再描画で同じ値を入れ直さないため）」。同クラスJSDocの「色の欄は値が今の値と違うときだけ`value`へ代入する」にもある）
  * `13-049` → OK（同クラスJSDoc本文に「オプションバーに『選択中：n個』『次に描く図形』の表示は無い」）
  * `A1-818` → OK（書かない理由が成り立つ）（理由の `13-002` の書いた先 `OptionBarStyleGroup` クラスJSDocに、独自のカラーピッカーは持たず色はブラウザ標準の`<input type="color">`、とある）
  * `A1-820` → OK（書かない理由が成り立つ）（理由の `13-049` の書いた先 `OptionBarStyleGroup` クラスJSDocに「『選択中：n個』『次に描く図形』の表示は無い」がある）
  * `A3-1655` → OK（書かない理由が成り立つ）（理由の `13-044` の書いた先「■ 表示の規則」に、フォーカスがある間は書き換えない理由と「受理されなかったとき・フォーカスが外れたときは最後に表示した内容で書き戻す」がある）
  * `01-139` → OK（基準点・角度：`OptionBarTransformGroup`「■ キー」に「基準点・角度の欄にキーは割り当てない（`SHORTCUT_BINDINGS`に無い）」。比率の鍵・幅・高さ：`OptionBarSizeGroup`「■ キー」に「比率の鍵・幅・高さの欄にキーは割り当てない」。両方に書かれている）
  * `13-099` → OK（`OptionBarTransformGroup`「■ 表示の規則」に「角度の欄の`change`のあとは、戻り値によらず最後に表示した内容で書き戻す。受理すれば`model.onChange`の同期で最後の表示は0のままなので、フォーカスが残っていても欄は0に戻る（受理しなくても0に戻る）」）
  * `01-674` → OK（`SidePanelColumn` クラスJSDoc「■ 構成」に「見出し・境目は`button`にせず`div`にする（フォーカスを受けないため、`Space`・`Enter`・`Tab`の扱いが変わらない）」）
  * `A3-6028` → OK（書かない理由が成り立つ）（理由の `01-674` の書いた先に同じ文がある）
  * `13-630` → OK（同「■ 知らないこと」に、`CanvasPalette`・`ItemListPanel`・`core/SidePanelLayoutRules`・`wiring/SidePanelWiring`・`VectorModel`・図形データ・操作モードを知らない、とある）
  * `A1-953` → OK（`ToolPalette` クラスJSDocに「左のツールバーのドラッグ・見出しは無い」）
  * `A3-2181` → OK（前半：`ToolPalette` クラスJSDocに「ボタンの押し込みは`.active`で表し、`aria-pressed`は付けない」。後半：`SidePanelColumn`「■ 構成」に見出し・境目は`div`でフォーカスを受けない旨。両方に書かれている）
  * `A3-6082` → OK（`ToolPalette` クラスJSDocに「左のツールバーは`.float-window`ではなく、キャンバスの子でない兄弟要素（どちらも`<body>`の直下）のため、その上の押下はキャンバスに届かない（`WindowManager`の対象外）」。`index.html:989`・`:1067` で兄弟であることを確認）
  * `01-184` → OK（書かない理由が成り立つ）（理由の `A3-6082` の書いた先 `ToolPalette` クラスJSDocに「キャンバスの子でない兄弟要素…その上の押下はキャンバスに届かない」がある）
  * `01-132` → OK（`UnitSnapGroup`「■ まとまりの構成」に「スナップにキーは割り当てない（`SHORTCUT_BINDINGS`に無い）」。`KeyboardShortcuts.js` に snap の語が0件であることを確認。02a の「書かなかった（`UnitSnapGroup` が担う）」の先も同じ）
  * `13-067` → OK（同「■ まとまりの構成」に「ON/OFFのボタンの押し込みは`.active`のみで表す（`aria-pressed`は付けない。付けるとフォーカス中の`Space`がパンにならないため。`core/FocusKeyYieldRules`）」）
  * `A3-2585` → 不足（書かれていない部分：単位のボタンにも`aria-pressed`を付けない（2つとも））（理由の `13-067` の書いた先 `UnitSnapGroup`「■ まとまりの構成」（`js/palette/UnitSnapGroup.js:38-44`）には、ON/OFFのボタンに`aria-pressed`を付けない旨はある。単位のボタンについては「押し込みにせず、文字と`title`で状態を表す」とだけで、`aria-pressed`を付けない旨は無い）
  * `A3-2605` → 不足（相手 `A3-2585` の書いた先 `UnitSnapGroup`「■ まとまりの構成」には、`aria-pressed`を付けない理由（付けるとフォーカス中の`Space`がパンにならない）と、押した直後も`blur`しない旨はあるが、書かれていない部分：「押した直後の`Space`はパンになる」という文そのもの。`blur`しない旨の文は`Ctrl`なしのショートカットの文脈で、`Space`のパンとは書かれていない）
  * `A3-2773` → 不足（相手 `A3-2585` の書いた先に、書かれていない部分：「押した直後の`Space`はパンになる」。`aria-pressed`を付けない理由の文と、押した直後も`blur`せずショートカットが働く文があるだけで、要旨の事実を直接述べる文は無い）
  * `A3-2774` → OK（`UnitSnapGroup`「■ まとまりの構成」に「押した直後も`blur`せず、`Ctrl`なしのショートカットは働く（`isSpaceYieldedElement`は`Space`の扱いだけを決め、ショートカットは止めない）」）
  * `13-058` → OK（`ViewToggleGroup`「■ まとまりの構成」に「押し込みは`.active`のみで表す（`aria-pressed`は付けない。付けるとフォーカス中の`Space`がパンにならないため。`core/FocusKeyYieldRules`）」）
* **推測・所見**:
  * `A3-2605`・`A3-2773` は、記録（02d タスク8 L568）が「`13-067` と同じ事実」として書かなかった行。`13-067` の書いた先は「付けるとフォーカス中の`Space`がパンにならない」と「押した直後も`blur`せず」を別の文で書くが、「押した直後の`Space`はパン」という形では書いていない。直す案：`UnitSnapGroup` の「■ まとまりの構成」の `blur` の文に「押した直後も`Space`はパンになり、」を足す。
* **判定ごとの件数**:
  * 一覧の番号数 38。OK 27・OK（場所違い）0・OK（書かない理由が成り立つ）7（`A3-1682`・`A3-1209`・`A1-818`・`A1-820`・`A3-1655`・`A3-6028`・`01-184`）・不足 4（`A3-2605`・`A3-2773`・`A3-2585`・`A3-3595`）。`A3-3063` は要件2でOK・欠落 0・経緯 0・相違 0・記録なし 0。合計 27+7+4＝38。要件の内訳：要件1 35（`A3-2605`・`A3-2773`・`A3-3063` の3つが要件2）。

### タスク23: 要件1 照合（`js/shapes/` Curve〜PathCornerRules）
* **調査内容**:
  * `task23_ids.md` の31番号（すべて要件1）について、記録の書いた先（`js/shapes/Curve.js`・`Ellipse.js`・`EndpointSnapRules.js`・`Line.js`・`Path.js`・`PathCornerRules.js`）を開き、要旨の事実が書かれているかを判定した。記録の書いた先で要旨が確認できたため、【探し方】の grep は不要だった（0式）。相違の印の行は一覧に無い。
  * 経緯の言い方（Phase の番号・「従来」「以前」・前の形との比較）が書いた先の文に伴っていないかを、各該当文で確認した。
* **事実（実コードの記述）**:
  * `12-644` → OK（`js/shapes/Curve.js:150`「多角形は呼ぶたびに作り、キャッシュしない」。`js/shapes/Ellipse.js:547`にも弧の多角形について同文）
  * `A1-863` → OK（`js/shapes/Curve.js:24`「頂点は常にこの3つで、制御点の追加・削除は無い（`setVertex`は番号0〜2以外を無視する）」）
  * `12-052` → OK（`js/shapes/Ellipse.js:578-579`「`Math.hypot`で求める式を本メソッドが自前で持つ。`distanceToSegment`は`Math.sqrt`…統一すると値が変わり得るため」）
  * `12-645` → OK（`js/shapes/Ellipse.js:549`「円の式は`hitTestFill`と重複して持つため、`hitTestFill`の式を直すときは本メソッドの式も見直すこと」）
  * `12-676` → OK（`js/shapes/Ellipse.js:670`「`points`の約束・角度が`type`から決まることなどの内部の約束を図形クラスの外へ出さないため」）
  * `12-1029` → OK（`js/shapes/Ellipse.js:445-446` 回した弧の端は丸めで不定・縦横に沿った枝は`atan2(ly, lx)`で軸上の端点が厳密）
  * `12-1034` → OK（`js/shapes/Ellipse.js:385`「3・4は何もしない。`setVertex(1)`は`y`を、`setVertex(2)`は`x`を無視する」）
  * `12-1038` → OK（`js/shapes/Ellipse.js:73`「上半分にするのは、弧のボタンの絵`◠`と揃えるため」）
  * `15-313` → OK（`js/shapes/Ellipse.js:671`「書き出し直しても見た目・外枠は同じ」）
  * `A1-872` → OK（`js/shapes/Ellipse.js:49` 頂点のハンドルも半径のハンドルも持たず、吸い付ける・結合する操作は無い）
  * `A3-4110` → OK（`js/shapes/Ellipse.js:445-446`）
  * `A3-4225` → OK（`js/shapes/Ellipse.js:754` 回した円・弧の座標と弧の外枠の値に約1e-14の誤差、裏返しだけの円・弧の座標には出ない）
  * `12-238` → OK（`js/shapes/EndpointSnapRules.js:4` 表示倍率（`ViewTransform`）・モデル・履歴・DOM・操作モード・図形idの形式を知らない）
  * `12-242` → OK（`js/shapes/EndpointSnapRules.js:57-58`「頂点の番号`i`＝図形データの`points[i]`に依る…結合できる線の種類を足すとき、`Line`・`Path`の頂点の番号の約束を変えるときは見直すこと」）
  * `12-248` → 不足（書かれていない部分：`SNAP_TOLERANCE_SCREEN_PX`の8・`JOIN_TOLERANCE_SCREEN_PX`の5の値。`js/shapes/EndpointSnapRules.js:10-11`には「別の定数で、どちらを変えても他方は変わらない」とあるが値は書かれていない。値は定数の行（`EndpointSnapRules.js:15` = 8、`PathJoinRules.js:15` = 5）にだけある）
  * `A3-1562` → 不足（書かれていない部分：`JOIN_TOLERANCE_SCREEN_PX`の5・`InputTracker`の`hitTolerance`の5の値。`js/shapes/EndpointSnapRules.js:10-11`には各定数が別の定義で、どれを変えても他は変わらないとあるが値は無い。`InputTracker.js:578`の`this.hitTolerance = 5`、`PathJoinRules.js:15`の`= 5`にだけある）
  * `12-612` → OK（`js/shapes/Line.js:125-126` 円・弧の`setVertex(1)`が`y`を、`setVertex(2)`が`x`を無視して半径を求めるため、`points[頂点の番号]`を基準にすると左端・下端のドラッグで丸めが正しく効かない）
  * `12-664` → OK（`js/shapes/Line.js:105`）
  * `12-668` → OK（`js/shapes/Line.js:127`）
  * `12-346` → OK（`js/shapes/Path.js:51` `Curve`の分割数（`CURVE_INTERSECT_SEGMENTS`・`hitTest`の100分割）とは別の定義）
  * `12-1104` → OK（`js/shapes/Path.js:187-188`の`corners`プロパティ JSDoc。`setVertex`・`translate`・`updateDraftEnd`では失われない）
  * `A1-932` → OK（`js/shapes/Path.js:155`）
  * `A2-043` → OK（`js/shapes/Path.js:207` `fillColor`の JSDoc「パスを開く・閉じるなどをしても塗りが壊れないため」）
  * `A2-158` → OK（`js/shapes/Path.js:151-152` 3つの理由とも書かれている）
  * `A2-174` → OK（`js/shapes/Path.js:189-191` 頂点側・区間側・頂点の番号の並びの3案の不都合が書かれている）
  * `A2-181` → OK（`js/shapes/Path.js:154`「長さ0の区間…も可」）
  * `A3-3540` → OK（`js/shapes/Path.js:159`）
  * `A3-3541` → OK（`js/shapes/Path.js:587`）
  * `12-299` → OK（`js/shapes/PathCornerRules.js:4` 表示倍率・`VectorModel`・履歴・DOM・操作モード・idの形式を知らない）
  * `12-304` → OK（`js/shapes/PathCornerRules.js:87` `resolveCornerState`の JSDoc）
  * `A3-3507` → OK（`js/shapes/PathCornerRules.js:18` `LINE_CORNER`の説明）
* **推測・所見**:
  * 特になし。書いた先の文に経緯の言い方（Phase の番号・前の形との比較）は無かった。
* **判定ごとの件数**:
  * OK 29／OK（場所違い）0／OK（書かない理由が成り立つ）0／不足 2／欠落 0／経緯 0／相違 0／記録なし 0（合計31＝一覧の番号の数）

### タスク24: 要件1・2 照合（`js/shapes/` PathJoinRules〜PathSplitRules）
* **調査内容**:
  * 番号の一覧 `task24_ids.md`（56個：要件1 52・要件2 4）の全番号を、記録の書いた先の関数・型のコメントを実際に開いて判定した。開いたファイル：`js/shapes/PathJoinRules.js`（`grep -n` で関数名の行を引いてから、先頭・`isDrawnLineShape`〜`chainSourceOf`・`arcChainSourceOf`・`buildClosedPath`〜`canCloseByMergingEnds`・`planDrawnLineJoin`〜`planEndpointDragJoin` の周りを開いた）・`js/shapes/PathSegmentKindRules.js`（全体）・`js/shapes/PathSplitRules.js`（全体）。
  * 補助の検索（記録の書いた先に一部しか無かった番号の探し方）：`grep -n "shape\.|shapes\[|\.id\b|\.type\b|内部プロパティ|共有しない|不透明" PathJoinRules.js`（図形から読むものの確認。多数当たり、`12-111`・`12-127`・`12-130` の根拠に使用）／`grep -n "ハンドル|引っ張る点を動か|区間をクリック|引きながら" Path.js`（`A1-877`。5件、`Path.js:149` が関係）／`grep -n "制御点は線の上|線の上に無い|線の上にな|切れる点|分割" Curve.js Line.js PathVertexRules.js`（`A1-935`。`PathVertexRules.js:136` が当たり）／`grep -n "フォルダ.{0,20}残" js/`（`A3-5530`。15件で、`js/core/VectorModel.js:956-961` が関係）／`grep -n "PathJoinRules\.js" js/`（`A3-3230` の「使うのは `EndpointSnapper` だけ」の確認。作り分けを含む作成途中の線の関数を使う `js/edit/` は `EndpointSnapper.js:25` のみで、`PathJoiner.js:5` は `planJoin`・`JOIN_TOLERANCE_SCREEN_PX` だけ）。
  * 相違の印の行は一覧に無い（「相違」の列はすべて空）。
* **事実（実コードの記述）**:
  * `12-111` → OK（`PathJoinRules.js:575` `planDrawnLineJoin`：図形から読むのは `type`・公開プロパティ `id`・`toJSON()` の図形データだけで内部プロパティを読まない。先頭ではなく `planDrawnLineJoin` に書いた記録のとおり）
  * `12-127` → OK（先頭 `PathJoinRules.js:4`「表示倍率・`ViewTransform`・モデル・履歴・DOM・操作モードを知らず」。id が不透明な値であることは `:575`・`:779`・`:47`）
  * `12-130` → OK（`PathJoinRules.js:365` `assembleOpenPath`：結果の `Path` は頂点・区間を写して持つため元の図形と配列・頂点を共有しない（`buildClosedPath` も同じ）。描き足しも `:365` の対象。`:505`・`:527`・`:548` にも共有しない旨）
  * `12-151` → OK（`PathJoinRules.js:367` `assembleOpenPath`：除いた B の端点の側の引っ張る点は動かさず、`tolerance` 以内で離れていた場合だけ B の区間の端が動く）
  * `12-171` → OK（`PathJoinRules.js:577` `planDrawnLineJoin`：作成途中の線の点は `lineEndpointOf` で読まない。結合できる線の端点の読み方ではないため）
  * `12-191` → OK（`PathJoinRules.js:12` `JOIN_TOLERANCE_SCREEN_PX`：`InputTracker` の `hitTolerance` も同じ5pxだが別の定義で、どちらを変えても他方は変わらない）
  * `12-193` → OK（`PathJoinRules.js:368` `assembleOpenPath`：規則を変えるときは `test/shapes/PathJoinRules.test.js` の全ケースで確かめる）
  * `12-194` → OK（`PathJoinRules.js:586-587` `planDrawnLineJoin` の `startSnap`・`endSnap` の `@param`：`undefined` は渡さない前提で未対応。`:763` `planEndpointDragJoin` の `snap`：`undefined` も null として扱う）
  * `12-197` → OK（`PathJoinRules.js:616-617` `buildLineOrPath`：作り分けの唯一の箇所で、`ShapeFactory` の入口にしない理由も `:617`）
  * `12-201` → OK（`PathJoinRules.js:637` `drawnSegmentKind`：足す区間の種類は作成途中の線が持つため `InputTracker`・`EndpointSnapper` へツールの種別を渡さない）
  * `A1-864` → OK（場所違い）（`buildJoinedPath` の `PathJoinRules.js:331` は「まとめた端点の側の引っ張る点の扱いは `assembleOpenPath` に書く」と指すだけ。「動かさない」の事実は `PathJoinRules.js:367` `assembleOpenPath`・`:576`）
  * `A1-865` → OK（`PathJoinRules.js:442` `canCloseByMergingEnds`：頂点2つの閉じた形（曲線1本と直線1本の半月形・曲線2本のレンズ形を頂点2つで作ること）は作らない）
  * `A1-933` → OK（要件2。相手 `A1-865`）（`PathJoinRules.js:442` `canCloseByMergingEnds`：半月形・レンズ形を頂点2つで作ることは作らない、と書かれている。消した行の要旨と同じ）
  * `A1-874` → OK（`PathJoinRules.js:156` `arcChainSourceOf`：求める点は結合の計算の中だけの値で、弧の頂点の選択（弧は頂点のハンドルを持たない）にも弧の角度の変更にも使わない）
  * `A2-071` → OK（`PathJoinRules.js:694` `buildFinishedDrawnLine`：点2つで開いたまま終えた線は足す区間の種類によらず `Line`、3つ以上で `Path`。名前が「直線 n」「パス n」になる）
  * `A2-163` → OK（書かない理由が成り立つ）（理由：`12-151` と同じ事実で `assembleOpenPath` に書いた。`PathJoinRules.js:367` に「除いた B の端点の側の引っ張る点は動かさない（…`tolerance` 以内で離れていた場合だけ、その差の分 B の区間の端が動いて…）」とあり、`A2-163` の要旨と同じ。`buildJoinedPathAt`（`:397-409`）は `assembleOpenPath` を呼ぶだけで重ねていない）
  * `A3-1171` → OK（`PathJoinRules.js:330` `buildJoinedPath`：両端の端点の組がどちらも重なる2本は、頂点3つで始点と終点が重なる開いたパスになる（もう一方の組はまとめない））
  * `A3-1174` → 不足（書かれていない部分：Bが今の曲線であること・2章 pathへの参照。`PathJoinRules.js:367` `assembleOpenPath` は「Bの区間が曲がり方を持つ区間で2つの端点が `tolerance` 以内で離れていた場合だけ端の近くの形が変わる。完全に重なっていれば元のまま」まで書くが、「今の曲線」の名指しも、結合後に頂点を動かしたときのふるまいを示す「2章 path」への参照も無い）
  * `A3-1190` → 不足（要件2。相手 `A3-1174`）（書かれていない部分：「今の曲線でも同じ」。`PathJoinRules.js:367` `assembleOpenPath` は「曲がり方を持つ区間」としか書かず、今の曲線に当たることは名指ししていない）
  * `A3-1187` → OK（`PathJoinRules.js:295` `buildClosedPath`：半月形は、弧1本と直線1本を結合（頂点4つで始点と終点が重なる開いたパス）した後にもう一度閉じても得られる（頂点3つの閉じたパス。塗れる））
  * `A3-1188` → OK（`PathJoinRules.js:578` `planDrawnLineJoin`：途中に点を打たずに同じ弧のもう一方の端で終えると `planCloseOf` が `buildClosedPath(弧, tolerance, 描いた区間の種類)` で弧を閉じる（足す区間はツールの種類。id を保つ）。途中に点を1つ以上打てば `planCloseWithPoints`）
  * `A3-1227` → OK（`PathJoinRules.js:576` `planDrawnLineJoin`：確定した瞬間につなぎ目の近くの形が少し変わるのは許容し、描いている間に元の線を含めた形を見せる仕組みは設けない。記録のとおり表の移し先の `buildJoinedPath` ではなく `planDrawnLineJoin` に書いてあり、`buildJoinedPath` は `:331` で `assembleOpenPath` を指す）
  * `A3-1524` → OK（`PathJoinRules.js:759` `planEndpointDragJoin`：弧の自分の端点どうしでも閉じたパスの計画を返すが、弧は頂点のハンドルを持たず `resolveEndpointHandle` が `null` を返すため実際の操作では起きない）
  * `A3-3202` → OK（`PathJoinRules.js:695` `buildFinishedDrawnLine`：閉じて終えるとき足す区間が曲線の区間なら1周がひとつの連なりで始点のところもなめらかになり、始点へ吸い付いている間の形と閉じた後の形は始点付近で少し変わる）
  * `A3-3230` → OK（`PathJoinRules.js:617-618` `buildLineOrPath`：使うのは `edit/EndpointSnapper` だけで `PathJoinRules` はすでに import 済み、`ShapeFactory` へ入口を足すと `edit/` から `core/ShapeFactory` への import の例外が増えるか `VectorModel` が点の並びを読む。同じファイルで閉じたパスの頂点数の下限・結合できる線の判定・描き足しの組み立てを共有し二重定義を避ける。`:617` に `ShapeFactory` の入口にしないとも）
  * `A3-3289` → OK（要件2。相手 `A3-3230`）（`PathJoinRules.js:616` `buildLineOrPath`「直線とパスの作り分けの唯一の箇所」と `:617-618` の置き場所の理由。消した行の要旨「作り分けの置き場所は `PathJoinRules`」はこの関数が `PathJoinRules` にある事実と合わせて足りる）
  * `A3-3279` → OK（`PathJoinRules.js:649` `buildDrawnDraft`：作成途中の線は角の点を持たない（`Path` へ `corners` を渡さない）。終えた線が既存の線とつながる・閉じるときの角の点は `chainOf` が決める（端の点はなめらかな点））
  * `A3-3296` → OK（`PathJoinRules.js:729` `isOnLastDrawnPoint`：許容距離は画面上の px なので、打った点の間隔が狭いまま縮小すると、点を打つつもりのクリックが「最後の点と重なる」と判定されて終えることがある）
  * `12-336` → OK（`PathSegmentKindRules.js:4`：表示倍率・`VectorModel`・履歴・DOM・操作モード・id の形式・ハンドル名の形式を知らない）
  * `12-339` → OK（場所違い）（`PathSegmentKindRules.js:138` `buildCurvedPath`：形の決め方の式（`ShapeGeometry`）・角の状態の判定（`resolveCornerState`）・`corners` の読み方（`readCornerFlags`）・区間の指定（`segmentSpecsOf`）は写さず、それぞれに任せる。要旨の4つ目「直線は直線の区間1つ（`segmentKindsOf`）を写さず任せる」は `segmentKindsOf` の持ち主側 `js/shapes/PathJoinRules.js:97-98`「規則の唯一の定義箇所」「使う側は…`PathSegmentKindRules`」、`segmentSpecsOf` の `:109`「規則は `segmentKindsOf` に任せて写さない」に書かれている。`changedSegmentIndexes`（`PathSegmentKindRules.js:105`）の側には書かれていない（6章））
  * `12-341` → OK（要件2。相手 `12-339`）（`PathSegmentKindRules.js:138` `buildCurvedPath`：角の状態の判定（`resolveCornerState`）は写さず任せる、と名指しされている）
  * `12-340` → OK（`PathSegmentKindRules.js:99` `changedSegmentIndexes`：区間の種類を足すときはここと `buildCurvedPath`・`buildStraightenedPath` を直す）
  * `A1-860` → OK（`PathSegmentKindRules.js:224-226` `planSegmentKindSwitch`：今の曲線の「曲線に」は何も変えない。今の曲線をパスにするには結合する。`:20` の `TO_CURVE` にも）
  * `A1-877` → 不足（書かれていない部分：「曲線の方向のハンドル（引っ張る点の表示を含む）が無い」こと。`PathSegmentKindRules.js:227` `planSegmentKindSwitch` は入力が選んだ点だけで、区間を直接指す入力・引っ張る点を動かす入力・引きながらの直線と曲線の切り替えを持たない、までで、ハンドル・引っ張る点の表示には触れない。`js/shapes/Path.js:149` は「引っ張る点は頂点ではない（ハンドルにならない）」まで。記録 `03` の「ソースのコメントにある」は区間をクリックして選ぶ・引きながらの切り替え・ドラッグでの操作には当たるが、ハンドルの表示の無さを言う文は無い）
  * `A3-3577` → OK（`PathSegmentKindRules.js:226` `planSegmentKindSwitch`：今の曲線の「曲線に」は何もしないので、今の曲線をパスにするには結合する）
  * `A3-3582` → OK（`PathSegmentKindRules.js:136-137` `buildCurvedPath`：元の値のままにする理由として、形に効かない値であること、端の点を `true` にすると角の点が1つも無いのに `corners` のキーが出て「角の点＝両側とも曲線の区間の点」の約束とずれること、後でもう一方の区間を「曲線に」すればそのときに角の点になること）
  * `A3-3584` → OK（`PathSegmentKindRules.js:133-134` `buildCurvedPath`：2つの曲線の区間の制御点が区間の1/3・2/3の位置に乗る。`A` が角の点または直線との境目・端なので `Q0 = 2A − M`、足した点 `M` はなめらかな点なので `Q3 = B`）
  * `A3-3585` → OK（`PathSegmentKindRules.js:135` `buildCurvedPath`：`A`（`B`）の反対側が曲線の区間でも、`A` が角の点なので反対側の区間の `Q3` は元と同じで隣の区間の形も変わらない）
  * `12-572` → OK（`PathSplitRules.js:3`：モデル・履歴・選択・操作モード・名前・一覧の位置・表示倍率・DOM・id の形式・ハンドル名の形式を知らない）
  * `12-573` → OK（`PathSplitRules.js:3`：`try/catch` を持たない）
  * `12-575` → OK（`PathSplitRules.js:50-51` `collectEntries`：「選んだ点を図形のオブジェクトで束ね、番号を範囲の中に絞る」手順は `PathVertexRules.planVertexRemoval`・`PathSegmentKindRules.collectSwitchEntries` に続く3つ目の写しで、対象の図形の種類・データの読み方・束ねた後の使い方が3か所で違うため括らない。判定の食い違いを生まない理由も同じ。「4つ目が要るときに括り直しを検討する」は将来の条件の言い方（境目。6章））
  * `12-577` → OK（`PathSplitRules.js:209` `pieceToPath`：`smooth` の区間は端になった点の近くで曲がり方が少し変わる（点を通る曲線の式で端になった点では折り返した仮の点を使うため）。`line`・`bezier` は形が変わらない）
  * `A1-935` → 不足（書かれていない部分：今の曲線が切れる点を持たない理由「今の曲線の制御点は線の上に無い」。`PathSplitRules.js:233` `planSplitAtVertices` は「切れる点を持たないのは、直線・今の曲線・点2つのパス…」までで理由を書かない。理由の文は `js/shapes/PathVertexRules.js:136`「制御点1は線の上に無いので `null`」にある）
  * `A1-937` → OK（`PathSplitRules.js:237` `planSplitAtVertices`：切った点の位置をずらさない。分かれた線を自動でまとめる（フォルダに入れる）ことも、端になった点の角の値をそろえ直すこともしない）
  * `A2-146` → OK（`PathSplitRules.js:109` `buildPieces`：閉じた形を1点で切ると始点と終点が重なる点 `n + 1` 個の1本になる（新しい線は無い）。矩形の1点は点5つ・`line`×4の開いたパス）
  * `A3-5521` → OK（`PathSplitRules.js:233` `planSplitAtVertices`：切れる点を持たないのは直線・今の曲線・点2つのパス・円・弧で、結果に入らず「分割」は押せない）
  * `A3-5522` → OK（`PathSplitRules.js:234` `planSplitAtVertices`：開いたパス（点 `n`≥3）は途中の点で切り、切った点 `c1<…<ck` で `k+1` 本になる（`[0..c1]` が元の行を引き継ぎ、`[c1..c2]`・… が新しい線））
  * `A3-5523` → OK（`PathSplitRules.js:235` `planSplitAtVertices`：閉じたパスは1点 `c` で切ると `[c, …, n−1, 0, …, c]` の点 `n + 1` 個の1本（新しい線は無い）、2点以上なら `k` 本）
  * `A3-5524` → OK（`PathSplitRules.js:236` `planSplitAtVertices`：矩形は閉じた4点として読む（読み替えは `PathVertexRules.outlineSourceOf`）。1点なら点5つ・`line`×4の1本、4点すべてなら点2つの線が4本）
  * `A3-5530` → 不足（書かれていない部分：入っていたフォルダは空になっても残る。`PathSplitRules.js:259` `planSegmentDeletion` は「入っていたフォルダはこの関数の外で扱う」とだけ書く。「空になっても残す」は `js/core/VectorModel.js:956-961` に、`PathSplitEditor` の図形ごと消える場合の扱いとして書かれている）
  * `A3-5531` → OK（`PathSplitRules.js:260` `planSegmentDeletion`：閉じたパス・矩形の1区間を消すと点 `n` 個の1本の開いた線になる。矩形の対角の2点だけでは選んでいる区間が無く、「区間を消す」は押せない）
  * `A3-5535` → OK（`PathSplitRules.js:207` `pieceToPath`：`fillColor` は開いたパスでも元の値を保つ（開いた線では塗りが描かれないが、結合で閉じ直すと塗りが戻る））
  * `A3-5542` → OK（`PathSplitRules.js:209` `pieceToPath`：`smooth` の区間の端になった点の近くの曲がり方が少し変わることは許す。分割と区間の削除が共有する `pieceToPath` に書いた）
  * `A3-5554` → OK（`PathSplitRules.js:208` `pieceToPath`：端の点では角の値は形に効かない。閉じ直すと `PathJoinRules` の `chainOf` が端の点の角を偽にするため、角だった切った点は閉じ直すとなめらかな点になる）
  * `A3-5556` → OK（`PathSplitRules.js:50-51` `collectEntries`：`PathVertexRules.planVertexRemoval`・`PathSegmentKindRules.collectSwitchEntries` に続く3つ目の写しで、3か所で違うため括らず、承知のうえで残している）
  * `A3-5562` → OK（`PathSplitRules.js:237` `planSplitAtVertices`：分割した直後は切った点の位置に2本の線の端の点が重なる）
* **推測・所見**:
  * 特になし（判定の根拠は上の各行に書いた。相違は無い）。
* **判定ごとの件数**:
  * `OK`：48／`OK（場所違い）`：2（`A1-864`・`12-339`）／`OK（書かない理由が成り立つ）`：1（`A2-163`）／`不足`：5（`A3-1174`・`A3-1190`・`A1-877`・`A1-935`・`A3-5530`）／`欠落`：0／`経緯`：0／`相違`：0／`記録なし`：0。合計 56（一覧の番号の数と一致。要件1 52・要件2 4）。

### タスク25: 要件1・2 照合（`js/shapes/` PathVertexRules〜VertexSnapRules）
* **調査内容**:
  * 番号の一覧 `task25_ids.md` の34番号（要件1が31、要件2が3）を、記録の書いた先の5ファイル（`js/shapes/PathVertexRules.js`・`Rect.js`・`ShapeDataValidation.js`・`ShapeGeometry.js`・`VertexSnapRules.js`）を全文開いて照合した。表の「相違」の印はこのタスクの番号に無い。
  * 記録の書いた先だけで判定できたので、探し方の `grep` は使っていない（`12-050` の検証の側は `ShapeDataValidation.js` を全文開いて確かめた）。`12-545` は `Curve.hitTest` が101点（`for (let i = 0; i <= 100...)`、`js/shapes/Curve.js:102-107`）と `SMOOTH_SEGMENT_SAMPLE_COUNT = 100`（`js/shapes/Path.js:54`）を開いて確かめた。
  * 検索式は `101|SAMPLE_COUNT|SEGMENT_COUNT`（Curve.js・1件）、`SMOOTH_SEGMENT_SAMPLE_COUNT =`（Path.js・1件）、`hitTest\(|HIT_TEST|サンプル|点までの距離|個の点`（Curve.js・1件）。
* **事実（実コードの記述）**:
  * `12-526` → OK（`PathVertexRules.js:485-486` `planVertexRemoval` の JSDoc に、矩形は1点で三角形（閉じたパス）・隣り合う2点で開いた線（点2つ）・向かい合う2点で開いた線（直線の区間2つをつないだ1つ）・3点以上で `null`）
  * `12-528` → OK（`PathVertexRules.js:487` `planVertexRemoval`：残った点の角・ほかの区間の種類・線の色・太さ・塗りは元のまま（`id` は `null`））
  * `12-529` → OK（`PathVertexRules.js:412` `buildRemovedPath`：点が2つの開いた線は `line` にせず `path` のまま表す（残す区間が `bezier`・`smooth` でも形を保つため））
  * `12-518` → OK（消した行の要旨は `PathVertexRules.js:257` `findNearestSegmentLocation` の「区間の制御点は `Path.resolveSegmentControls` に任せ、ここでは求め直さない」に全部ある）
  * `12-533` → OK（`PathVertexRules.js:257`：2次→3次の式は `chainSourceOf`、「直線は直線の区間1つ」の定義は `segmentSpecsOf`、制御点は `Path.resolveSegmentControls` に任せる。`outlineSourceOf` の JSDoc 83-84 にも `segmentSpecsOf`・`chainSourceOf`）
  * `12-539` → OK（`PathVertexRules.js:2-4` 先頭：モデル・履歴・選択・操作モード・表示倍率を知らず、DOM・idの形式・ハンドル名の形式も知らず、`try/catch` を持たない。3行に収まっている）
  * `12-541` → OK（`PathVertexRules.js:4` 先頭「`try/catch` を持たない」）
  * `12-543` → OK（`PathVertexRules.js:86` `outlineSourceOf`：点を足せる・消せる図形の種類を足すときは `switch` と `planVertexInsertion`・`planVertexRemoval` の `type` の判定を直す）
  * `12-545` → OK（`PathVertexRules.js:258-259` `findNearestSegmentLocation`：区間ごとに100の小区間の折れ線の近似の距離・`Curve.hitTest` は101個の点までの距離・許容幅ちょうどの境目で「クリックでは当たるのに足さない（またはその逆）」がごくわずかに起き得る（許容））
  * `12-1106` → OK（`PathVertexRules.js:320` `planVertexInsertion`：本関数が新しい `Path` を組み立て、`Path` に追加・削除のメソッドは無く、`points`・`segments`・`corners` を同じ並び・同じ要素数にそろえる）
  * `A2-136` → OK（`PathVertexRules.js:485-486`。直線は1点でも消せば `null` が `:485`、矩形の4場合は `:485-486`。三角形は「塗りは描かれる」・隣り合う2点は「残る2点の間の辺を残した開いた線」まで書かれている）
  * `A2-138` → OK（`PathVertexRules.js:412` `buildRemovedPath`：点が2つの開いた線は `line` にせず `path` のまま、`bezier`・`smooth` でも形を保つため、閉じるには点が3つ以上要る。`J` の語は無いが要旨の事実は含まれる）
  * `A2-192` → OK（`PathVertexRules.js:488` `planVertexRemoval`：`Path` の結果は `Path.fromJSON` の受理範囲に入る（点の数・区間の数・`corners` の要素数））
  * `A3-5166` → OK（書かない理由が成り立つ）（記録は `12-545` と同じ事実で書かなかった。`PathVertexRules.js:258-259` `findNearestSegmentLocation` に、今の曲線の `hitTest` は101個の点までの距離・許容幅の境目で「クリックでは当たるのに足さない（またはその逆）」がごくわずかに起き得る（許容）、が実際に書かれている。距離を測るのは `findNearestSegmentLocation`、`planVertexInsertion`（`:326`）はその結果を使うだけ）
  * `12-599` → OK（`Rect.js:117` `hitTestFill`：`core/PointHitRules` が選択集合の図形の輪郭（`hitTest`）を先に判定し、塗った内側は手前から順の判定の中で別に扱う）
  * `12-697` → OK（`Rect.js:365` `fromJSON`：コンストラクタに派生値の初期化を加えるときは、頂点の差し替え後に整合が崩れないか確かめること）
  * `12-1016` → OK（`Rect.js:19` `Rect` のクラス JSDoc：`topLeft` 等は論理名で見た目の位置を保証しない（右下から左上へ作図すると `points[0]` は見た目の右下））
  * `A2-009` → OK（`Rect.js:20` `Rect`：スタイルの読み書きのための図形クラスのメソッドは契約に無い）
  * `A2-012` → OK（`Rect.js:21-22` `Rect`：`getHandlePosition`・`getVertexHandleNames`・`createTransformed`・`appendOutline`・`isInsideOutline` の5つの用途がすべて書かれている）
  * `12-693` → OK（`ShapeDataValidation.js:57-58` `validateShapeData`：共通項目の規則を変える場合は本関数を変え、`test/shapes/` の全図形クラス（`Path` の `test/shapes/Path.test.js` を含む）のエラー文のテストを確かめる）
  * `A2-044` → OK（`ShapeDataValidation.js:56` `validateShapeData`：線なしで塗れない形（または塗りなし）の図形は描画では何も描かれないが、データとして受理し、当たり判定は色を読まないので選べる）
  * `A2-118` → OK（`ShapeDataValidation.js:55` `validateShapeData`：`strokeColor`・`fillColor` の文字列の中身は CSS の色として正しいかを検証しない）
  * `12-016` → OK（`ShapeGeometry.js:122` `computeSmoothSegmentControls`：曲線の区間の形の決め方（制御点の式）の唯一の箇所）
  * `A1-1071` → OK（消した行の要旨は、`ShapeGeometry.js:122` `computeSmoothSegmentControls` の「制御点の式の唯一の箇所」と、`:120-121` の「点を通るなめらかな曲線の区間の制御点」で全部ある）
  * `A2-166` → OK（`ShapeGeometry.js:122` に「曲線の区間の形の決め方（制御点の式）の唯一の箇所」。関数名は同じ JSDoc が付く `computeSmoothSegmentControls` そのもの）
  * `12-027` → OK（`ShapeGeometry.js:225` `isPointInPolygonEvenOdd`：evenodd の内外の式の唯一の箇所（`Line` を除く各図形クラスの `isInsideOutline` が使う））
  * `12-050` → 不足（書かれていない部分：検証が同時に変わること）（記録の書いた先 `ShapeGeometry.js:4` は「式を変えると複数の図形クラスの当たり判定・範囲選択・描画が同時に変わるため、変えるときは `test/shapes/` の全テストを確かめる」で、「検証」が同時に変わることは `ShapeGeometry.js:1-4` のどこにも無い。「検証」の側は別の `ShapeDataValidation.js:57-58` `validateShapeData` にあるが、そちらは `fromJSON` が通る本関数を変える場合の話で、共通モジュールの式を変えると当たり判定と検証が同時に変わる、という1つの要旨を `ShapeGeometry.js` の側では満たさない）
  * `A1-1259` → OK（`ShapeGeometry.js:99` `cubicBezierPoint`：`shapes/` で3次ベジェの点を求める唯一の箇所（`Path`・`PathVertexRules` が使う。`io/SpriteSerializer` の範囲の計算は別の定義））
  * `A2-193` → OK（`ShapeGeometry.js:121-123` `computeSmoothSegmentControls`：一様な Catmull-Rom を3次ベジェに直したもの。`Path` の描画・当たり判定・範囲選択・塗りの内側・書き出しの `bezierPath` と `PathVertexRules` は `Path.resolveSegmentControls` を通してこの式の結果を使い、式を二重に持たない）
  * `12-267` → OK（`VertexSnapRules.js:41` `snapVerticesOf`：吸い付く先の頂点を返すための共通メソッドは図形クラスに無い（共通メソッド契約に足さない）。読むのは `toJSON()` の値だけ）
  * `12-270` → OK（`VertexSnapRules.js:4` 先頭：表示倍率（`ViewTransform`）・モデル・履歴・DOM・操作モード・除く図形の決め方（`excludedShapeIds` は引数で受け取るだけ）・図形idの形式を知らない）
  * `A3-1570` → OK（`VertexSnapRules.js:3` 先頭「目的は隣り合う塗りのすき間を防ぐこと」）
  * `A3-1575` → OK（`VertexSnapRules.js:41` `snapVerticesOf`：吸い付く先の頂点を返すための共通メソッドは図形クラスに無い）
  * `A3-1599` → OK（`VertexSnapRules.js:62` `findVertexSnapTarget`：変えられる図形すべての点を照会のたびに調べる（`mousemove`・ドラッグの更新のたびに呼ばれる））
* **推測・所見**:
  * `12-050` が不足（`ShapeGeometry.js:4` に「検証」が同時に変わることが書かれていない）。ほかの33番号に相違・不足は無かった。
* **判定ごとの件数**:
  * OK 32／OK（場所違い）0／OK（書かない理由が成り立つ）1（`A3-5166`）／不足 1（`12-050`）／欠落 0／経緯 0／相違 0／記録なし 0。合計34（一覧の番号の数34と一致）。

### タスク26: 要件1・2 照合（`js/wiring/`）
* **調査内容**:
  * 番号の一覧 `task26_ids.md` の56個（要件1 51・要件2 5）を、`js/wiring/` の6ファイル（`DisplayWiring.js`・`ItemListRowDrag.js`・`ItemListWiring.js`・`MenuBarWiring.js`・`SidePanelWiring.js`・`ToolIconWiring.js`）を全文開いて判定した。
  * 記録が「書かなかった」の行は、理由に挙げた場所（`ItemListRowDrag.js` `cancel`、`ItemListWiring.js` の `constructor`・`#resolveCompoundButtonState`・クラスの JSDoc、`MenuBarWiring.js` の JSDoc、`js/core/KeyboardShortcuts.js` の `isCancelableDrag`、`js/palette/ItemListPanel.js` の `cancelNameEdit`）を開いて確かめた。
  * 書いた先に無かった `A3-4700`（Space）・`36-021`・`A2-637`・`01-071`・`A3-4598` は、次の式で `js/` 配下を `grep` した（件数）：`Space|スペース`（`js/wiring/` 0件。`InputTracker.js` は 36件だがいずれもスペースパンの記述で、一覧の行のドラッグ中の記述は無い）／`カーソルの形|カーソル形状|Spaceはカーソル|スペース.*カーソル`（30件。行のドラッグ中のSpaceに触れるものは0件）／`行のドラッグ|一覧のドラッグ|rowDrag|isRowDrag`（`wiring/` 以外で `InputTracker.js:290`・`:692`、`KeyboardShortcuts.js` ほか。Space との関係を述べるものは0件）／`判定を持たない`（`wiring/` では `MenuBarWiring.js:42`・`SidePanelWiring.js:4` のみ。`ItemListWiring.js` には0件）／`edit/.{0,20}(DOMを知らない|DOMに触れない)|DOMを知らない`（4件。いずれも `wiring/` の置き場所の理由ではない）／`checkFormat`（`js/io`・`js/core` で6件。`ToolIconWiring.js` には0件）／`打った(名前|値|数値).{0,12}失わ|失わないため`（4件。位置の欄は `main.js:744`、名前は `ItemListWiring.js:90`・`:134`）／`アイコンはボタンの中身|tool-select|tool-vertex`（`index.html` 側の確認）。
  * `wiring/` どうしの import は `grep "from '\./|from '\.\./wiring" js/wiring` で1件（`ItemListWiring.js:34` の `ItemListRowDrag`）。`MenuBarWiring` の import 元は `grep MenuBarWiring` で `js/main.js:66` のみ（`A1-1188`・`A1-1255` の確認）。
  * `A1-1255` は表で `相違` の印の行。一覧の末尾に5章の記載は無い（「5章に記載なし」）ため、実コードと直接照らした。
* **事実（実コードの記述）**:
  * `01-082` → OK（`js/wiring/DisplayWiring.js` `#syncViewToggleGroup` L160「3つのボタンの押し込みの初期状態は`index.html`に書かず、この同期が付ける（既定値を二重に書かないため）」）
  * `01-089` → OK（`DisplayWiring.js` `#syncUnitSnapGroup` L171「押し込みの初期状態と単位のボタンの文字・`title`は`index.html`に書かず、この同期が付ける（既定値を二重に書かないため）」）
  * `02-780` → OK（`DisplayWiring.js` `syncAll` L101-102「…`index.html`に書かない（既定値を二重に書かないため。🧲の文字と`title`は`index.html`にある）。この1回が初期表示を決める」）
  * `25-010` → OK（`DisplayWiring.js` `#fitViewToShapes` L196-197「左のツールバー・右のパネルの列を除いた所で、`?dev`の確認用ウィンドウに隠れる部分は考慮しない。ウィンドウの大きさの変化には追従せず、押した時点のキャンバス要素の大きさで求める」）
  * `A3-2159` → OK（`DisplayWiring.js` `#syncFloatWindowVisibility` L182「隠している間もツールのショートカットは働く（キーの割り当ては表示の状態を見ない）」）
  * `A3-2171` → OK（`DisplayWiring.js` `#fitViewToShapes` L198「操作モード・選択集合・図形一式・履歴には触れない（変えるのはビュー変換だけ）」）
  * `A3-2593` → OK（`DisplayWiring.js` `#syncCursorReadout` L129「ドラッグ中・吸い付いているときは、表示（カーソル位置を丸めた値）と実際の点（…）が一致しないことがある」）
  * `56-014` → OK（書かない理由が成り立つ）（`js/wiring/ItemListRowDrag.js` `cancel` L106「ドラッグを取りやめる（始まる前の押下中を含む）」。`Esc` の受理の範囲は `js/core/KeyboardShortcuts.js` `ShortcutActions.isCancelableDrag` L44「拡大縮小・回転のドラッグ、または一覧の行のドラッグの最中か（閾値以前を含む）」・`findCancelableDragBinding` L254-255）
  * `A3-4697` → OK（`ItemListRowDrag.js` `cancel` L107「選ばれていない行をドラッグして取りやめたとき、並びは変わらないが、選択・頂点の選択（`V`・`A`）では始まった時点でその行を選んでいるため、選択はその行になったまま」）
  * `56-025` → OK（`ItemListRowDrag.js` クラスの JSDoc L20「`ItemListWiring`に書くと橋渡しだけという役割を超えるため、`wiring/`の中でも行のドラッグだけをこのクラスに分けている」。今のファイル分けの理由を述べる文で、前の形との比較は無い）
  * `A3-4666` → OK（`ItemListRowDrag.js` `press` L86「フォルダの行の三角の上から押して動かしても行のドラッグになる。…動かさずに離せばclickが届いて開閉する」）
  * `A3-5079` → OK（書かない理由が成り立つ）（`A3-4666` と同じ事実が `ItemListRowDrag.js` `press` L86 にある）
  * `A3-4700` → 不足（書かれていない部分：「ドラッグ中の`Space`はカーソルの形だけが変わる」。`ItemListRowDrag.js` クラスの JSDoc L21 は「キャンバス側のホバーと引いている途中の線の先の追従は止めない」までで、Space の記述は `wiring/` に0件。`InputTracker.js` にも行のドラッグ中の Space の記述は無い（`InputTracker.js:290`・`:692` は行のドラッグを知らないことと中断の照会のみ）。記録は「確かめきれず書かなかった」。RES の「すでに分かっている直しの候補」の1にも挙がっている番号）
  * `36-021` → 不足（書かれていない部分：`main.js` が判定を持たないため置けないこと。記録の指す `js/wiring/ItemListWiring.js` 先頭 L4「購読の登録・DOMの取得・規則の結果の受け渡しを持つため、`core/`・`palette/`・`edit/`のどれにも置けず、配線だけを持つ`wiring/`に置く」は、`core/` が状態もDOMも持たない・`palette/` が import を持たない・`edit/` がDOMを知らない、の各理由も、`main.js` に置けない理由も書いていない。`MenuBarWiring.js` L41-43・`SidePanelWiring.js` L4 には `core/`・`palette/`・`main.js` の理由があるが `edit/` の理由は `wiring/` のどこにも無い）
  * `49-033` → OK（`ItemListWiring.js` クラスの JSDoc L42「起点は履歴・作業データ・書き出し・`VectorModel`に入れず、キャンバスの切り替え（`openCanvasId`の変化）で忘れる」）
  * `53-069` → OK（書かない理由が成り立つ）（同じ事実が `ItemListWiring.js` クラスの JSDoc L42 にある）
  * `A2-1072` → OK（書かない理由が成り立つ）（`ItemListWiring.js` クラスの JSDoc L41-42「`Shift`＋クリックの起点…は履歴・作業データ・書き出し・`VectorModel`に入れず」）
  * `A1-921` → OK（`ItemListWiring.js` クラスの JSDoc L43「一覧での選択の変化は履歴に記録せず、一覧のスクロール位置は保存しない」）
  * `A1-923` → OK（`ItemListWiring.js` クラスの JSDoc L44「一覧の空いている所（行の無い所）のクリックでは選択も描き込む先も変えない（変えるのは行のクリックだけ）」）
  * `A3-4632` → OK（`ItemListWiring.js` クラスの JSDoc L45「一覧専用の通知の経路は持たない」）
  * `53-093` → OK（`ItemListWiring.js` 先頭 L4「置き場所：購読の登録・DOMの取得・規則の結果の受け渡しを持つため、`core/`・`palette/`・`edit/`のどれにも置けず、配線だけを持つ`wiring/`に置く」。表の移し先（先頭）どおり。記録は「クラスの JSDoc」としているが、実際は L4 にある）
  * `53-098` → OK（`ItemListWiring.js` `constructor` L90「名前の確定（`onNameCommit`）は`isDragging()`もロック中も見ず、`itemRenameEditor.rename`を直接呼ぶ（打った名前を失わないため。欄の`blur`で確定する）」・L134）
  * `A3-4598` → 不足（書かれていない部分：「位置の欄と同じ判断」。`ItemListWiring.js` `constructor` L90 は blur で確定・`isDragging()`もロック中も見ない・打った名前を失わないため、までは書いている。位置の欄の同じ判断は `js/main.js:744` にあり、そことの対応は `wiring/` に無い。記録は「書かなかった」。厳しめに不足とした）
  * `A3-4547` → OK（`ItemListWiring.js` `constructor` L89「`resize`は`devicePixelRatio`の変化も拾う（倍率が変わるとサムネイルの鍵が変わり、見えている行を描き直す。鍵は`ThumbnailRules`）」）
  * `A3-4585` → OK（`ItemListWiring.js` `constructor` L91「パネルをたたむのは見出しを押す操作で、カーソルが一覧から出た時点で一覧の`mouseleave`により消える」）
  * `53-049` → OK（`ItemListWiring.js` `#handleRowHover` L491「ドラッグ中は`isDragging() || rowDrag.isMoving()`で、押しただけ（閾値以前）の行のドラッグではホバーを消さない」）
  * `53-108` → OK（`ItemListWiring.js` `#handleRowHover` L492「`queryExists`は`getShapes()`（ロック・隠れた図形を含む全部）で引くため、ロックされた図形の行でもホバーは出る（キャンバスの上では強調されない。…）。隠れている図形は描かれないため強調は見えない」）
  * `53-053` → OK（`ItemListWiring.js` `#resolveCompoundButtonState` L418-419「見た目なのでドラッグ中・ロック中は含めない。含めると、行のドラッグの終わりにはボタンが描き直されない…ため、見た目が古くなる」）
  * `53-056` → OK（書かない理由が成り立つ）（同じ事実が `ItemListWiring.js` `#resolveCompoundButtonState` L418-419 にある）
  * `53-064` → OK（`ItemListWiring.js` `isCompoundToggleAvailable` L451「メニューの「複合パス」の押せる/押せないにこの受理の式が使われるため、読み込み中・キャンバスの切り替え中は押せない見た目になる（ボタンの見た目`#resolveCompoundButtonState`にはロック中・ドラッグ中を含めない）」）
  * `A3-1045` → OK（書かない理由が成り立つ）（`ItemListWiring.js` `constructor` L90「打った名前を失わないため。欄の`blur`で確定する」）
  * `13-611` → OK（書かない理由が成り立つ）（`ItemListWiring.js` L182「キャンバスを切り替えてもidが同じ図形があり得るため、編集中の名前は捨てる」＋ `js/palette/ItemListPanel.js` `cancelNameEdit` L619「編集中の名前の欄を、確定せずに捨てる」。呼び出しは `ItemListWiring.js:183` の1か所だけ）
  * `75-028` → OK（`js/wiring/MenuBarWiring.js` クラスの JSDoc ■状態 L51-52「作業データ・`VectorModel`・`HistoryManager`・`DisplayState`・ブラウザの保存先に入れず」）
  * `A3-6106` → OK（相手 `75-028` の書いた先 `MenuBarWiring.js` ■状態 L51-52「持つのは開いているメニューのid（閉じていれば`null`）だけ。保存しない。作業データ・`VectorModel`・`HistoryManager`・`DisplayState`・ブラウザの保存先に入れず」。消した行の要旨の事実はすべて含まれる）
  * `75-009` → OK（`MenuBarWiring.js` `constructor` L98-99「（ほかの項目は開いている間に変わらない前提：Esc以外のキーと覆いで編集が止まるため）」。開いている間に描き直すのはファイルの項目、も L98 にある）
  * `75-019` → OK（`MenuBarWiring.js` ■知らないこと L45-48「…項目を押したときの処理の中身（注入の関数）・キーの対応表（`KeyboardShortcuts`）・図形・履歴の中身」）
  * `75-020` → 不足（書かれていない部分：「`wiring/DisplayWiring`・`wiring/SidePanelWiring` と同じく」の指名。`MenuBarWiring.js` ■置き場所 L41-43 は購読・DOMの取得・規則の結果の受け渡しと開閉の状態の保持を持つため `core/` にも `palette/`（importを持たない）にも置けず、`main.js` は判定を持たないので置かず、配線だけを持つ `wiring/` に置く、までを書いている。記録が「他ファイルとの比較は書かず」としたもの。厳しめに不足とした）
  * `A1-1188` → OK（`MenuBarWiring.js` 先頭 L4「ほかの`wiring/`はimportせず、そのインスタンスも受けない（`main.js`だけが使う）」。import は `palette/`・`core/`・`edit/ShapeOrderRules` のみ、`main.js:66` が唯一の import 元であることをコードで確認）
  * `A1-1255` → OK（相違の印の行。相手 `A1-1188` の書いた先 `MenuBarWiring.js` 先頭 L4「ほかの`wiring/`はimportせず、そのインスタンスも受けない」。消した行の要旨は全部含まれる。実コードも `MenuBarWiring.js` の import に `wiring/` は無く、`options` の型（L19-34）にも `wiring/` のインスタンスは無い）
  * `A3-015` → OK（`MenuBarWiring.js` ■項目の状態 L55-57「項目の押せる/押せない（結合の`PathJoiner.canJoin()`を含む）・✓は購読で同期しない。各部品の照会は、メニューを開くとき・項目を押したとき・開いている間の`canvasFileOperations.onChange`で集めて…」）
  * `A3-2025` → OK（書かない理由が成り立つ）（同じ事実が `MenuBarWiring.js` ■項目の状態 L55-57 にある。「購読で同期しない。照会は集めるとき」と読める）
  * `02-806` → OK（`js/wiring/SidePanelWiring.js` クラスの JSDoc L39「`Tab`での隠す/出すでは`relayout()`を呼ばない（`index.html`のCSSが`visibility: hidden`にするため、高さ・折りたたみ・スクロール位置はそのまま残る）」）
  * `72-013` → OK（`SidePanelWiring.js` `#handleSplitterPress` L173「`event.preventDefault()`を呼ぶのは、文字の選択とフォーカスの移動を起こさないため」）
  * `A3-6060` → OK（相手 `72-013` の書いた先 `SidePanelWiring.js` `#handleSplitterPress` L173 に、消した行の要旨（境目の `mousedown` で `preventDefault()` を呼ぶ理由＝文字の選択・フォーカスの移動を起こさない）がすべてある）
  * `72-031` → 不足（書かれていない部分：「`wiring/DisplayWiring`・`wiring/ItemListWiring` と同じく」の指名。`SidePanelWiring.js` 先頭 L4 は購読・DOMの取得・規則の結果の受け渡しと一時的な状態の保持を持つため `core/` にも `palette/`（importを持たない）にも置けず、`main.js` は判定を持たないので、配線だけを持つ `wiring/` に置く、までを書いている。記録は「クラスの JSDoc」とするが、実際は先頭 L4。厳しめに不足とした）
  * `72-033` → OK（`SidePanelWiring.js` `constructor` L68-69「覚えている高さの初期値は、`main.js`での生成時（`canvasLibrary.start()`の前）のCSSだけの高さ。このとき知らせの欄は出ていない（`index.html`で`hidden`）。起動の後に知らせが出た場合は、パネルの高さは保ったまま一覧の部分が縮む」）
  * `72-035` → OK（`SidePanelWiring.js` `#handleSplitterPress` L174「境目のドラッグ中にキャンバスの上でほかのボタン（中ボタン等）を押したときの取り合いは止めない（通常の操作では起こりにくい）」）
  * `A1-950` → OK（保留の行。相手 `A3-6085` の書いた先 `SidePanelWiring.js` クラスの JSDoc L41-42「行わないこと：パネルのドラッグでの移動・つなぎ替え、列の幅の変更（…）、利用者の操作としてのパネルの追加」に、消した行の要旨（パネルのドラッグでの移動・つなぎ替え、列の幅の変更は無い）が含まれる）
  * `A3-6085` → OK（保留の行。`SidePanelWiring.js` クラスの JSDoc L41-42「行わないこと：パネルのドラッグでの移動・つなぎ替え、列の幅の変更（幅は`index.html`の`--item-list-width`の固定値）、利用者の操作としてのパネルの追加（見出し・境目のイベントの入口は、見出しの`click`と境目の`mousedown`だけ）」）
  * `02-053` → OK（`js/wiring/ToolIconWiring.js` `drawToolIcons` L43「起動時に1回だけ呼ぶ（購読の登録は無い）」）
  * `39-015` → OK（`ToolIconWiring.js` `drawToolIcons` L47-48「スポイト・キャンバス移動・図形のボタンは文字のアイコンのままで、差し替えない。`devicePixelRatio`の変化・ウィンドウの移動では描き直さない（別解像度のディスプレイへ移すとアイコンだけがぼやけたままになり、再読み込みで直る）」）
  * `01-071` → 不足（消した行の要旨「アイコンの定義をスプライトJSの1か所にするため」のうち、書かれていない部分：「1か所にする」という限定とその理由。相手 `39-016` の書いた先 `ToolIconWiring.js` `drawToolIcons` L44 は「中身が空で、ここが`<canvas>`を入れる（`index.html`の「アイコンはボタンの中身の1か所だけに書く」の例外。絵の定義はスプライトJS）」。「1か所」は `index.html` の規則の引用で、スプライトJSの1か所という書き方は無い。厳しめに不足とした）
  * `39-016` → OK（`ToolIconWiring.js` `drawToolIcons` L44。引用の文言は `index.html:5` の実際の文言「ボタンのアイコンは、…ボタンの中身の1か所だけに書く」と一致する）
  * `A1-853` → OK（`ToolIconWiring.js` `drawToolIcons` L47-48「スポイト・キャンバス移動・図形のボタンは文字のアイコンのままで、差し替えない。`devicePixelRatio`の変化・ウィンドウの移動では描き直さない」）
  * `A2-637` → 不足（書かれていない部分：「`checkFormat`が版2を受理する」こと。`ToolIconWiring.js` `drawToolIcons` L49「スプライトJSのうち`bounds`と`draw`だけを使い、`formatVersion`などは見ない（同じ形のスプライトJSなら差し替えられる）」は、差し替えられる理由の後半（`bounds`と`draw`だけを使う）までを書いている。`ToolIconWiring.js` は `checkFormat` を通さない（0件）ため、この文は資料側の事実で、`js/io/SpriteSerializer.js:20` は「版1〜5を受理する」と書く。表の移し先は先頭だが、書かれているのは `drawToolIcons` の JSDoc。厳しめに不足とした）
  * `A3-2722` → OK（`ToolIconWiring.js` `drawToolIcons` L46「絵は黒い矢印＝選択、白い矢印＝頂点の選択（Photoshopと同じ色の約束。…選択は塗り`#000000`、…頂点の選択は塗り`#ffffff`・線`#000000`）」。`asset/sprite/select-arrow.js:52` の `fillColor` は `#000000`、`vertex-arrow.js:50-52` は `strokeColor` が `#000000`・`fillColor` が `#ffffff`）
* **推測・所見**:
  * `A3-4700` は、行のドラッグ中の Space がカーソルの形だけを変えることは、コード側の `InputTracker`（スペースパンの状態）に属する事実で、`ItemListRowDrag.js` L77-81 の capture の `mousedown` の抑止はその別の話。コメントの置き場は `InputTracker.js` のクラスの JSDoc か `ItemListRowDrag` のどちらかになる（事実の確認は発注者側）。
  * `36-021`・`75-020`・`72-031` の三者は同じ形（置き場所の理由）の文で、書き方が揃っていない（`ItemListWiring.js` は `main.js` の理由が無く、`SidePanelWiring.js`・`MenuBarWiring.js` にはある）。
* **判定ごとの件数**:
  * `OK`：41
  * `OK（場所違い）`：0
  * `OK（書かない理由が成り立つ）`：8（`56-014`・`A3-5079`・`53-069`・`A2-1072`・`53-056`・`A3-1045`・`13-611`・`A3-2025`）
  * `不足`：7（`A3-4700`・`36-021`・`A3-4598`・`75-020`・`72-031`・`01-071`・`A2-637`）
  * `欠落`：0
  * `経緯`：0
  * `相違`：0
  * `記録なし・…`：0
  * 合計：56（一覧の番号の数と一致）

### タスク27: 要件1 照合（`js/main.js`）
* **調査内容**:
  * `task27_ids.md` の24個（要件1 24）をすべて判定した。`js/main.js`（98,214 バイト）は `grep -n` で `DOMContentLoaded|function (resizeAndRenderViews|syncLoadingCover|performUndo|performRedo|renderRulers|renderCurrentState|performShapeAlign|syncOptionBarCornerGroup|syncOptionBarSizeGroup|performInvertSelection)|onImport|\?dev`（19件）を引き、記録の書いた先の周りだけを開いた（先頭1〜40行、71〜77行、128〜176行、225〜316行、602〜618行、739〜751行、817〜863行、994〜1002行、1184〜1219行）。
  * `A2-1027` は `js/core/InputTracker.js` を `grep -n "getEditableShapes|変えられる図形|変えられない"`（約25件）で引き、範囲選択（1912〜1923行）・全選択（799〜810行）・クリックの当たり分類（2095〜2099行）の JSDoc を開いて確かめた。
  * 補助の確認：`index.html:24` に `--left-toolbar-width: 44px`（`02-799`）。`js/wiring/DisplayWiring.js:70,89` に `unitSnapSettings.onChange`（`A3-4140`）。`js/core/VectorModel.js:1266` に「`onCollapsedChange`は呼ばない」、`js/core/HistoryManager.js:46` に `beginEdit`／`commitEdit` の明示呼び出しでのみ記録する旨（`A3-5064`）。
  * 探し方（記録の書いた先に無いとき）に進む番号は無かった。
* **事実（実コードの記述）**:
  * `02-001` → OK（`js/main.js:2` 先頭の責務定義に「各モジュールのインスタンス化・依存の注入・イベントバインドと、既存モジュールのAPIを決められた順に呼ぶ連携」）
  * `02-002` → OK（`js/main.js:3` 「判定ロジック・作業データの中身の解釈は持たず、持たせる必要が生じたら別モジュールへ分離する」。個別の例は `:71` 以降の `DOMContentLoaded` 直前のコメント）
  * `02-703` → OK（`js/main.js:72-73` 「削除のための操作モードの判定はここに無い」。記録の範囲の限定は `main.js` に別の目的の `getMode()` の比較があるため成り立つ）
  * `02-704` → OK（`js/main.js:74` 「`model.deleteShapes`も直接呼ばない（受理判定は`InputTracker`、削除の実体は注入する`groupEditor.removeSelection()`）」）
  * `02-749` → OK（`js/main.js:75-76` 「取り消し・やり直し・削除・結合などの押せる/押せないを同期する関数は無い」）
  * `01-040` → OK（`js/main.js:303-305` `resizeAndRenderViews` の JSDoc。ビュー変換の値に触れず絵はキャンバスの左上からの位置を保ち、画面の上で左右へ動いて見える）
  * `02-797` → OK（`js/main.js:306-307`。`Z`・`X`・`C` でも `displayState.onChange` から呼ばれ、キー1回につき描き直しが1回増える。切り替え前の値を覚える状態を持たない）
  * `02-799` → OK（場所違い）（`index.html:24`）（`js/main.js:304-306` には、右のパネルの列の出し入れでは変わらず、左のツールバーの出し入れでは `--left-toolbar-width` の分だけ動くとある。要旨の「44px」の値は `main.js` に無く、`index.html:24` の `--left-toolbar-width: 44px` にある）
  * `A3-4611` → OK（書かない理由が成り立つ）（理由：`02-797` と同じ事実。`js/main.js:306-307` に書かれていることを開いて確かめた）
  * `A3-4614` → OK（書かない理由が成り立つ）（理由：`01-040` と同じ事実。`js/main.js:303-306` に書かれていることを開いて確かめた）
  * `01-146` → 不足（書かれていない部分：コンソールのエラーを確認する）（`js/main.js:610` `syncLoadingCover` の JSDoc には「起動の初期化が途中で失敗して…届かないと、覆いは消えない」とあるが、「その場合はコンソールのエラーを確認する」は同じ行にも周りにも書かれていない）
  * `A3-023` → OK（`js/main.js:609` 「キーボードショートカットは読み込み中も働く（…覆いが遮るのはキャンバスの領域へのマウス入力だけ）」）
  * `02-691` → OK（`js/main.js:141` `performUndo` の JSDoc「起動処理の中で`undo()`・`redo()`…を呼ぶ変更をするときは、`inputTracker`の宣言より後になるかを確かめること」）
  * `A3-3297` → OK（`js/main.js:137-138` 「押し続けると(2)で線の点が1つずつ消え、始点だけで引くのをやめた後は、続くリピートで(4)の履歴の取り消しが進む」）
  * `24-022` → OK（`js/main.js:283` `renderRulers` の JSDoc「`Ctrl`の状態だけが変わった通知でも…本関数も呼ばれるが、定規は位置から毎回描くため結果は同じ」）
  * `A2-1027` → 不足（書かれていない部分：クリック・範囲選択・全選択・選択の反転の4操作をまとめて同じ対象とする主張）（各操作の文は別々の場所にある。選択の反転は `js/main.js:995` `performInvertSelection`「変えられる図形のid…一覧から選んだ変えられない図形は外れる」。全選択は `js/core/InputTracker.js:799-800` `selectAll`「変えられる図形…を全て選択する」。クリックは `InputTracker.js:2098` の当たり分類の JSDoc「`getEditableShapes`。隠れた・ロックされた図形は当たらず素通りになる」。範囲選択は `InputTracker.js:1916` の範囲選択の確定の JSDoc「変えられる図形（隠れてもロックされてもいない図形）の`shape.intersectsRect`…」。4つとも開いて確かめたが、4操作をまとめた文は無い。記録の「範囲選択の JSDoc に言葉では無い」は、今の `HEAD` では当てはまらない）
  * `A3-034` → OK（`js/main.js:240` `renderCurrentState` の JSDoc「常時ループ（requestAnimationFrame）は持たない。再描画は上の4経路の変化の通知で、この関数を同期的に呼んで行う」）
  * `A3-3166` → OK（`js/main.js:743-744` `performShapeAlign` の JSDoc「ドラッグが開いている編集操作とbeginEdit／commitEditの対を崩さないため（重なり順のperformShapeOrderと同じ。位置の欄・スタイルの欄は…isDragging()を見ず、拒まない）」）
  * `A3-3510` → OK（`js/main.js:822` `syncOptionBarCornerGroup` の JSDoc「選択・頂点の選択・頂点の移動・取り消し/やり直し・キャンバスの切り替え・操作モードの切り替えへの追従は、既存のmodel.onChangeだけで行い、専用の再描画の経路は無い」）
  * `A3-4140` → OK（`js/main.js:857` `syncOptionBarSizeGroup` の JSDoc「unitSnapSettings.onChange（DisplayWiring）と同じ形で、この通知ではキャンバスを再描画しない（基準点の印はキャンバスに出さない）」。`DisplayWiring.js:70,89` に `unitSnapSettings.onChange` がある）
  * `A3-4212` → OK（`js/main.js:855-856` 「同期はボタンのコールバックから本関数を直接呼ばず、設定の持ち主のtransformInputSettings.onChangeに登録する（設定に依存する表示が増えても配線を直さずに済む）」）
  * `A3-5064` → OK（`js/main.js:1195-1196` `?dev` の `onImport` のコメント「違いが折りたたみだけのときは、…履歴にも自動保存の予約（requestSave）にも入らない（…折りたたみは次に自動保存が走るときに一緒に保存される）」。`VectorModel.js:1266` と `HistoryManager.js:46` と矛盾しない）
  * `A3-509` → OK（書かない理由が成り立つ）（理由：`01-040` と同じ事実。`js/main.js:303-306` に書かれていることを開いて確かめた）
  * `A3-2163` → OK（書かない理由が成り立つ）（理由：`A3-509`・`01-040` と同じ事実。`js/main.js:303-306` に「ビュー変換の値に触れないため…左のツールバーの幅だけ左右へ動いて見える」とあることを開いて確かめた）
* **推測・所見**:
  * `A2-1027`：【すでに分かっている直しの候補】の1に挙がる「範囲選択は変えられる図形だけを対象にする」のうち、範囲選択単体の文は今の `HEAD` で `js/core/InputTracker.js:1916` に書かれている（クリックは `:2098`、全選択は `:799-800`、選択の反転は `js/main.js:995`）。ただし4操作を「まとめて同じ対象」とする一括の文は無いため、判定は不足とした。候補の1の「まとめて」の部分をどう扱うかは、直しの一覧で決める。
  * `02-691`：`js/main.js:141` は「〜をする変更をするときは確かめること」という条件の言い方だが、今の形の注意（宣言の位置への依存）を述べる指示文で、予定の言い方ではない。経緯・予定には当たらないと判断した。
* **判定ごとの件数**:
  * OK 17／OK（場所違い）1／OK（書かない理由が成り立つ）4／不足2／欠落0／経緯0／相違0／記録なし0。合計24（一覧の番号の数24と一致）。

### タスク28: 要件1・2 照合（`index.html`・`sprite-check.html`・`js/check/`）
* **調査内容**:
  * 番号の一覧 `task28_ids.md` の42番号（要件1が38、要件2が4）を、書いた先のファイルを開いて照合した。`index.html`（先頭の HTML のコメント `index.html:2-7`、`<style>` 内の CSS のコメント、本体の HTML のコメント）・`sprite-check.html` 先頭 `:2-6`・`js/check/SpriteCheckPage.js` 先頭と `SpriteCheckPage` の JSDoc・`js/palette/CanvasPalette.js` 先頭・`js/core/KeyboardShortcuts.js` を読んだ。
  * 「書かなかった」の理由（別の行に書いた・ソースのコメントにある）は、理由に挙げた場所を実際に開いて、要旨の事実があることを確かめた。
  * 補助の検索（件数）：`grep -n "<!--" index.html`（コメントの位置・8件）／`grep -n "toolbar, .status-bar|.status-bar-right|.left-toolbar|.item-row-thumbnail|.icon-btn canvas|.float-window|.toolbar-group|.toolbar-row|side-panel-column|display: none" index.html`（CSS のコメントの位置・約25件）／`grep -n "🧲|💉" index.html js -r`（5件。`index.html:1073`・`:1121`・`js/wiring/DisplayWiring.js` の3か所）／`grep -rn "innerHTML|.textContent *=" js/palette js/wiring js/main.js`（ボタンの中身を書き換える箇所。`ToolIconWiring.js:27`・`UnitSnapGroup.js:92` が例外として先頭のコメントにあり、ほかは名前・開閉の記号で、アイコンのボタンではない）／`grep -rn "sprite-check" index.html js`（`js/check/SpriteCheckPage.js` の責務の文言だけ。リンクは無い）／`grep -n "wheel|mouse|pointer|multiple|DocumentFileIO|createObjectURL|.text()|Blob" js/check/*.js sprite-check.html`（`DocumentFileIO` は import されず、`file.text()`・`Blob`・`URL.createObjectURL` を使う。拡大縮小・移動・複数選択の入口は無い）／`grep -rn "option-.*-group" js | grep "hidden|display"`（0件。オプションバーのまとまりを出し分ける処理は無い）／`grep -n "Shift" js/core/KeyboardShortcuts.js`（REQUIRED の列挙が `:16`・`:149` にある）／`git show 41151d2:PROJECT_ARCHITECTURE.md | grep -n "新しいキー"`（1件。`:375` の「存在しないもの」の段落。`A1-892` の原文の確かめ）。
* **事実（実コードの記述）**:
  * `01-001` → OK（`index.html:4` 先頭のコメント「スタイルはCSSファイルに分けず、style要素に内包する」）
  * `01-002` → OK（`index.html:4`「配置・見た目の正はマークアップとCSSの宣言」）
  * `01-003` → OK（`index.html:4`「CSSのコメントの中の見積もりの数値…は正本でなく、古いことがある」）
  * `01-022` → OK（`index.html:18-21` の `:root` の直前の CSS のコメント「領域を狭めるときに直すのは、上端の--canvas-area-top（ここ）と左端の--canvas-area-left（下のbody）の2行」）
  * `01-047` → OK（`index.html:418`「折り返し・横スクロール・省略メニューは無い」）
  * `01-066` → OK（`index.html:5`「ボタンのアイコンは、index.html のそのボタンの中身の1か所だけに書く（JSはボタンの中身を書き換えず、CSSの content で重ねない）。例外は2つ…」。例外の `ToolIconWiring`・`UnitSnapGroup` も実コードと合う）
  * `01-083` → OK（相手 `01-066` の `index.html:5`。「アイコンは各ボタンのマークアップの1か所だけ」は一般則の言い方で足りる）
  * `01-086` → 不足（書かれていない部分：🧲のボタン（`#unit-snap-toggle`、`index.html:1121`）の名指し。相手の `index.html:5` は一般則だけで、🧲・`#unit-snap-toggle` を挙げていない。`js/wiring/DisplayWiring.js:102` の JSDoc に「🧲の文字と title は index.html にある」があるが、相手の書いた先の外）
  * `01-162` → 不足（書かれていない部分：`#tool-eyedropper` と💉（`index.html:1073`）の名指し。相手の `index.html:5` は一般則だけ）
  * `01-095` → OK（`index.html:612-614` の `.status-bar-right` の CSS のコメント「項目を足すときは項目の並び・幅の見直しが要る」）
  * `01-150` → OK（`index.html:699-703` の `.left-toolbar` の CSS のコメント「見出し（.window-header）・×は無い」）
  * `01-508` → OK（`index.html:1045`（`#option-align-group` の直前のコメント）「整列・分布の8ボタンの記号（⬅ ↔ ➡ ⬆ ↕ ⬇ ⋯ ⋮）は文字で…環境によって絵文字表示になり、大きさがそろわないことがある」。整列・分布のボタンの記号であること・文字の記号であること・環境によって絵文字表示になること・大きさがそろわないことがある、が全部ある。「仮のもの」は書かない注記のため判定に入れない）
  * `A3-3188` → OK（消した行の要旨で判定。書いた先は `01-508` と同じ `index.html:1045` で、整列・分布の8ボタンの名指し・文字の記号・環境による絵文字表示・大きさがそろわないことがある、が全部ある。「仮のもの」は書かない注記のため判定に入れない）
  * `01-521` → OK（`index.html:998`「初期値は書かない（起動時に main.js が1回描画する。既定値を二重に書かないため）」）
  * `01-621` → OK（`index.html:311`「枠の背景と同じ灰色の図形は枠の上で見えない」）
  * `01-687` → OK（`index.html:1083-1087`。境目 `div.side-panel-splitter`・パネル `section.side-panel` を交互に足す、見出し・中身・`.side-panel-scroll` をちょうど1つ、`min-height`＝1行の高さ・CSS の `height`＝初期の高さ、UI 部品を作って配線するだけ、3つは変えない、の全部がある）
  * `01-073` → OK（`index.html:780`「.icon-btnのルールの後に置く（canvasのベースラインの隙間をなくす）」）
  * `01-107` → OK（`index.html:648-649`「.float-windowと、hidden属性を付ける要素はdisplayを指定しないため、hidden属性と衝突しない」と、`:659-661`「ウィンドウ自体がdisplay: noneになるため、中のdisplayを指定した要素…も隠れる」）
  * `01-165` → OK（`index.html:1069` のコメント。`active` を `#tool-select` だけに付ける理由と、`applyMode(OperationMode.SELECT)` が同期することが書かれている）
  * `01-175` → OK（`index.html:1091`「2つの accept は拡張子の末尾で照合するため、.ozve.json も選べ、スプライトのJSも選べる」）
  * `01-176` → OK（`index.html:1091`「.json は作業データファイルのため accept から外さない」。`02b` の「書かなかった」は `index.html` が担う旨で、実際に `index.html` にある）
  * `01-182` → OK（書かない理由が成り立つ）（`01-183` に書いた `index.html:414-419` の `.toolbar, .status-bar` のコメント「定規（.ruler）はキャンバスの子でない兄弟要素のため…専用のイベント遮断は要らない」に定規も入っている）
  * `01-183` → OK（`index.html:417-421`。ツールバー・ステータスバー・定規が兄弟要素で、上の押下・クリックはキャンバスの操作にならず、専用のイベント遮断は要らない）
  * `13-051` → OK（`index.html:486-488`（`.toolbar-group` の CSS のコメント）「index.htmlに<div class="toolbar-group">、palette/にそのまとまりのUI部品、main.jsにそのまとまりの配線のブロックの3か所を足す」）
  * `13-053` → OK（`index.html:475-476`「行は<div class="toolbar-row">で、まとまりをどちらの行へ足すかもindex.htmlで決める」）
  * `13-501` → OK（書かない理由が成り立つ）（元の行の「ツールバーは削除・結合・取り消し/やり直しを置く場所」は実コードと食い違う。実コードは `index.html:6`「取り消し・やり直し・削除・結合のボタンは置かない」。理由の根拠は `A1-043` 前半と同じ事実で `index.html:6` にあり、資料の誤りは `02d` の5章に記録済み）
  * `13-508` → OK（`index.html:63` の `.side-panel-column` の CSS のコメント「頻繁には使わない機能は、この列へパネルを足して置く」）
  * `A1-043` → OK（前半：`index.html:6`。後半：`js/palette/CanvasPalette.js:4`「新規作成・出力（JS）・開く・インポートのボタンは持たず（パネルにボタンの段は無い）」。`index.html:1087-` の `#canvas-list-panel` の中にボタンの段が無いことも確かめた）
  * `A1-892` → OK（後半の「オプションバーの出し分けと折りたたみは無い」は `index.html:1010-1011`「道具・選択によって出し分けたり折りたたんだりしない。まとまりの hidden・display を切り替える処理も、まとまりの開閉のボタンも無い」にある。前半の「Shift+H・Shift+V以外の新しいキー」は、原文 `41151d2:PROJECT_ARCHITECTURE.md:375` の「変形のPhase 10-03…でやらないと決めたこと＝…`Shift`+`H`・`Shift`+`V`以外の新しいキー・オプションバーの出し分けと折りたたみ…」の一部で、Phase 10-03 で足さなかったという経緯の部分のため、行き先に無くてよい。なお反転の Shift+H・Shift+V が REQUIRED のキーの列挙にあることは `js/core/KeyboardShortcuts.js:16`・`:149` にある）
  * `01-528` → OK（書かない理由が成り立つ）（`index.html:4` に「CSSのコメントの中の見積もりの数値は正本でなく」がある。元の資料の「CSSコメントが正」とは実コードが相違。`03` の5章に記録済み）
  * `01-595` → OK（書かない理由が成り立つ）（`index.html:4` に同じ文がある。`#window-dev-panel` の CSS のコメントは `index.html:956-957` で、数値は見積もりの扱い。`03` の5章に記録済み）
  * `A1-952` → OK（書かない理由が成り立つ）（`01-687` と同じ事実が `index.html:1083-1087` にある）
  * `A3-6026` → OK（書かない理由が成り立つ）（`01-687` と同じ事実が `index.html:1083-1087` にある。「`SidePanelColumn`・`SidePanelWiring`・`SidePanelLayoutRules` は変えない」も同じコメントにある）
  * `A1-832` → OK（書かない理由が成り立つ）（`index.html:417`「ツールバー（上端。2行）とステータスバー（下端。1行）…行数は固定」、`:418`「収まらない右側の項目は画面の外へ切れる（折り返し・横スクロール・省略メニューは無い）」）
  * `17-012` → OK（`js/check/SpriteCheckPage.js:3` と `SpriteCheckPage` の JSDoc「■選んだJSの実行」。DOM・`window` に触れ得る、無限ループで止められない（タブを閉じる）、終わらない `await` で「読み込み中…」のまま、が全部ある）
  * `17-014` → OK（書かない理由が成り立つ）（`SpriteCheckPage` の JSDoc「これらへの対策は持たない」）
  * `17-023` → OK（`js/check/SpriteCheckPage.js:3`「File・Blob・URLを直接使い、エディタのDocumentFileIOは使わない（ファイル名の規則を持ち込まないため）」。`import` は `SpriteCheckInspector`・`SpriteCheckCanvas` の2つだけで実コードと合う）
  * `17-042` → OK（`SpriteCheckPage` の JSDoc「■しないこと：拡大縮小・移動・編集、複数ファイルの同時表示、組み立て用のJSの表示、終わらない`import`への対策」と、無限ループは「■選んだJSの実行」。エディタ本体からのリンクは `sprite-check.html:3`）
  * `A1-813` → OK（上の「■しないこと」。エディタから確認用ページへのリンクが無いことは `sprite-check.html:3`）
  * `17-007` → OK（`sprite-check.html:4-5`（コメント）「プロジェクトのルートに置き、ビルドなしで同じフォルダの HTML をブラウザで開くだけで動く（スタイルは `<style>` に内包）」、`:5` のコメントの `<script type="module" src="js/check/SpriteCheckPage.js">` の1つだけ。実コードの `<script>` も `:93` の1つだけ）
  * `17-009` → OK（`sprite-check.html:3`「エディタ本体からのリンクは置かない」。`index.html`・`js/` に確認用ページへのリンクが無いことを Grep で確かめた）
  * `A1-047` → OK（書かない理由が成り立つ）（`17-009` と同じ事実が `sprite-check.html:3`「`index.html` とは別に開く」にある）
* **推測・所見**:
  * `01-086`・`01-162` は、相手 `01-066` の書いた先（`index.html:5`）が一般則だけで、個別のボタン（🧲の `#unit-snap-toggle`・💉の `#tool-eyedropper`）を名指ししていない。共通指示の基準（要件2の具体名）どおり `不足` とした。直す案：`index.html:5` の一般則のままにして済ませるか、個別の名前は挙げずに「各ボタンの1か所」と読ませるかは、直しの一覧で決める。名指しを足す案なら、`index.html:5` に「🧲（#unit-snap-toggle）・💉（#tool-eyedropper）も同じ」を足す。
* **判定ごとの件数**:
  * OK 31（うち `OK` のみ。要件2の `01-083`・`A3-3188` を含む）／OK（場所違い）0／OK（書かない理由が成り立つ）9（`01-182`・`13-501`・`01-528`・`01-595`・`A1-952`・`A3-6026`・`A1-832`・`17-014`・`A1-047`）／不足 2（`01-086`・`01-162`）／欠落 0／経緯 0／相違 0／記録なし 0。合計 31＋9＋2＝42 で番号の数と一致。

### タスク29: 要件1 照合（`test/`）
* **調査内容**: `task29_ids.md` の12個すべてを判定した。各番号の書いた先（`test/` の9ファイル）を実際に開いて先頭のコメント・直前のコメントを確かめ、主張の裏づけをテスト本体と照らした（`grep -n "download" test/io/DocumentFileIO.test.js`＝先頭のコメントのみ1件、`grep -n "describe(" test/io/DocumentSerializer.migration.test.js`＝2件（版1→2・版2→3）、`grep -n "旧版からの移行\|版4から版5" test/io/DocumentSerializer.items.test.js test/io/DocumentSerializer.compound.test.js`＝各1件、`grep -n "行のドラッグ中" test/core/KeyboardShortcuts.keydown.test.js`＝先頭と it 2件、`grep -n "moveShapesBy" test/edit/ShapeAlignEditor.test.js`＝先頭のコメントのみ、`grep -n "パネル" test/edit/ShapeStyleEditor.test.js`＝先頭と it 2件ほか、`grep -n "outlinePointOf\|1e-9\|limitRatio" test/shapes/Ellipse.test.js`、`grep -n "recordEditorDraw\|deepStrictEqual" test/io/CodeExporter.test.js`、`grep -n "SpriteCheckPage\|SpriteCheckCanvas" test/check/SpriteCheckInspector.test.js`）。`16-143` は書いた先に無い語を `grep -n "比率" test/shapes/Ellipse.test.js` で探した。
* **事実（実コードの記述）**:
  * `16-088` → OK（`test/check/SpriteCheckInspector.test.js:3`「SpriteCheckPage・SpriteCheckCanvas（DOM・描画）は対象外。」）
  * `07-183` → OK（`test/core/KeyboardShortcuts.keydown.test.js:3`「行のドラッグ中（isDraggingとisCancelableDragがともに真）のキーの受理判定も確かめる。」。:177 の it が実在）
  * `16-697` → OK（`test/edit/ShapeAlignEditor.test.js:4`「beginEditとcommitEditの間でmoveShapesByが呼ばれることは観測しない（手順はShapeAlignEditor.applyのJSDoc）。」。`02c` の「書かなかった」は `02d` で書いた先が補っている。:4 以外に moveShapesBy の出現は無く、記述と合う）
  * `16-1169` → OK（`test/edit/ShapeStyleEditor.test.js:4`「ケース名の「パネル」は識別子のPanel（StylePanelRules）と同じ意味でオプションバーを指す。」。`js/edit/ShapeStyleEditor.js:38` の同旨の記述とも一致）
  * `14-214` → OK（`test/edit/TransformInputRules.test.js:3`「期待値は手計算の固定値。」）
  * `16-080` → OK（`test/io/CodeExporter.test.js:3`「エディタの描画との一致は、偽のctxに記録した各図形のdrawと書き出したdrawの命令をdeepStrictEqualで比べる（命令の並びと引数の一致の確認で、ピクセルの一致ではない）。」）
  * `15-141` → OK（`test/io/DocumentFileIO.test.js:3`「download*はdocumentに依存するためテストしない。」。同ファイルに download の実行は無い）
  * `16-084` → OK（書かない理由が成り立つ）（理由「`15-141` と同じ事実」。`test/io/DocumentFileIO.test.js:3` に「download*はdocumentに依存するためテストしない。」があり、要旨の「DOM に依存するためテストしない」が書かれている）
  * `16-1146` → OK（相違の印の行。`test/io/DocumentSerializer.migration.test.js:2-4`「版1→版2…・版2→版3…のマイグレーションの契約を…検証する。版3→版4はDocumentSerializer.items.test.js、版4→版5はDocumentSerializer.compound.test.jsで確かめている。」。実コード：同ファイルの `describe` は :65（版1→2）・:187（版2→3）の2つだけ、`DocumentSerializer.items.test.js:303` が「旧版からの移行」、`DocumentSerializer.compound.test.js:106` が「版4から版5への移行」で、実コードの事実と一致）
  * `16-143` → 不足（`test/shapes/Ellipse.test.js:211-213` の `describe('Ellipse.hitTest', …)` の直前のコメント「境界ちょうどの点は浮動小数の誤差で当たる・当たらないが揺れるため、境界付近は余裕を持たせた値で確かめる。」。書かれていない部分：誤差の出る原因が「Ellipse の比率の式」であること。`grep -n "比率" test/shapes/Ellipse.test.js` は式の中身（:432 `limitRatio`、:436 `ratio` のコード）だけで、コメントには無い）
  * `A3-4109` → OK（`test/shapes/Ellipse.test.js:965-966`「回した・裏返した円・弧は、描画要素から求めた輪郭の点と半径（radiusX・radiusY）の組で比べる。」。:946 `outlinePointOf`、:1006 の `assertPointNear` が実在）
  * `A3-4226` → OK（書かない理由が成り立つ）（理由「`A3-4109` と同じ場所のコメントに1文にまとめた」。`test/shapes/Ellipse.test.js:967`「座標は許容誤差（1e-9）で比べる。」があり、:962 の `assertPointNear` が 1e-9 を使う）
* **推測・所見**: `16-143` の「比率の式」は要旨の原因の説明の一部。コメントは現象と対処（余裕を持たせた値で確かめる）だけを書く。足す案：「境界ちょうどの点は、比率の式（`limitRatio` を使う式）の浮動小数の誤差で…」と主語を足す。
* **判定ごとの件数**: OK 9／OK（場所違い）0／OK（書かない理由が成り立つ）2（`16-084`・`A3-4226`）／不足 1（`16-143`）／欠落 0／経緯 0／相違 0／記録なし 0。合計 9+2+1 = 12（一覧の番号の数 12 と一致）。`16-1146` は相違の印の行で、実コードの事実が書かれているため OK。

### タスク30: 要件3 資料の照合（`PROJECT_ARCHITECTURE.md` 全111行）
* **調査内容**:
  * 対象：`PROJECT_ARCHITECTURE.md` 全111行（`Read` で全行を開いた）。コードで真偽が決まる主張（フォルダ・ファイル・関数の名前と在りか、import の向き・件数、「〜だけ」「〜のみ」「無い」）を実コードと照らした。`asset/` はファイルの一覧（`ls asset asset/*`）だけを見た。エンジン側の主張（96〜97行）の確認のため、`D:\ozlab\ozengine-web` の `ls`・`oz/ENGINE_API.md` の `grep` だけを行った（読むだけ）。
  * import の向き：`git ls-files js asset test` の全 `.js` を、複数行の `import {` ～ `} from` も拾う正規表現（`^\s*(import|export)\s[^;]*?from\s*['"]…['"]`・`^\s*import\s*['"]…['"]`）で読み、フォルダ間の辺を集計（作業用スクリプトは一時フォルダ。リポジトリは変えていない）。結果：`check→check 2／check→io 1`、`core→core 90／core→shapes 6`、`edit→core 35／edit→edit 6／edit→io 9／edit→shapes 8`、`io→core 6／io→io 7`、`main.js→core 21・edit 24・io 3・palette 10・wiring 5`、`shapes→shapes 29`、`wiring→asset/sprite 2・core 25・edit 2・palette 5・wiring 1`。`palette`・`asset/sprite` からの辺は0。循環（深さ優先探索）0。
  * 動的 import：`grep -rnE "await import|= import\(|import\(url|import\(\s*[a-z]" js` → `js/check/SpriteCheckPage.js:173` の1件。型参照：`grep -rn "import(['\"][^'\"]*shapes" js`（`shapes/` の外）→ `core` は `RotationRules.js:217`・`:242`・`ScaleHandleRules.js:324`、`edit` は `EndpointSnapper.js`（多数）・`TransformInputRules.js:137`・`:170`・`:184`。
  * そのほかの式と件数：`new [A-Z]…\(`（wiring）、`extends`（shapes・core）0件、`offset|オフセット`（shapes）0件、`clientWidth|clientHeight`・`offsetWidth|getBoundingClientRect|innerWidth`（js）、`beginEdit|commitEdit`、`\.render\(|requestAnimationFrame`、`snap` を含む識別子の一覧（約90種）、テストの `globalThis|window` 代入（6ファイル中 `CodeExporter.test.js` は文字列で除外→5）、`console.warn\s*=`（3ファイル）、`node:` の import（184ファイル中 `fs|os|path|url` は `CodeExporter.assembly.test.js` のみ）、テストの名前と `js/` のファイル名の突き合わせ（`for` ループ）、`git ls-files "*.js"` で `js/`・`test/`・`asset/` 以外の `.js` 0件、`package.json` 無し。
  * 経緯の検索（資料内）：`grep -nE "Phase|従来|旧|以前|今まで|前は|変更前|のまま|まだ|予定|将来|今後|現状|で作る|で直す|分冊|_doc/arch|[0-9]+章|節|DIR|REQ|RES|新設|追加した|足した|切り出|統合|廃止|仮|暫定"` → 11行が当たったが、11行（記載基準の説明）・43・45・103行（`REQ`・`RES` はフォルダ・指示書の名前）・25行（「関数の切り出し」＝今の共有のしかた）・87行（「章」＝1章への参照）・91行（「処理の切り出し」＝してはならない行為）・96行（「23章」＝エンジン側の章）で、前の形との比較・Phase・予定の文は0。
  * 候補2（3章の手順の置き場）の検索：`grep -rnE "追加手順|を追加する手順|を足す手順|を増やす|増やすとき|新しく(足す|追加)|追加するとき|足す場合|追加する場合|書き足す|複数のファイル"`（js・index.html・sprite-check.html）、`grep -rnE "を足すとき|項目を足す|まとまりを足す"` を使い、一致を開いて確かめた。
  * 候補5：3章の「無い機能」7項目それぞれの語を `grep`：`グラデーション|gradient`・`レイヤー|layer`（-i）・`内側|外側|輪郭の中央|線の位置|中心線|strokeAlign`・`選択中：|件数`・`性能|パフォーマンス|高速化|最適化`・`エンジン側|ENGINE_API|ozengine`・`オプションバー全体|全体を配線|OptionBar(Manager|Wiring)`。
* **事実（実コードの記述）**:
  * 実コードと合っていると確かめた主張：
    * 1章：`js/` の7フォルダ（`core`・`shapes`・`palette`・`wiring`・`edit`・`io`・`check`）、`asset/icon`（PNG 4つ。`index.html:13-16`・`sprite-check.html:12-15` の `<link>` だけが参照し、`js/` は参照しない）、`asset/sprite`（`select-arrow.js`・`vertex-arrow.js` の2本。何も import しない）、`test/`（`check`・`core`・`edit`・`io`・`palette`・`shapes`。`index.html`・`js/` から import しない）、`_doc/`・`_log/req/closed`・`_log/res/closed` の在り。`shapes/` の図形クラス5つ（`Curve`・`Ellipse`・`Line`・`Path`・`Rect`）・基底クラス無し（`extends` 0件）・規則7ファイル・`ShapeDataValidation` は図形クラス5つだけが import。
    * import の向き（49〜64行）：本線・`wiring/` の import 先と `ToolIconWiring` だけが `asset/sprite` を import（`ToolIconWiring.js:5-6`）・`wiring/` 内は `ItemListWiring.js:34 → ItemListRowDrag` の1件・`wiring/` が生成して持つ `core/` の状態を持つ部品は `ItemListRowDrag.js:41` と `SidePanelWiring.js:52` の `DragTracker` の2つ・`core` が `shapes` を import するのは `ShapeFactory.js:29-33` と `RotationRules.js:8`（`applyAffineTransformToPoint` のみ）の2ファイル・`core` が `shapes/ShapeGeometry` の型を指すのは `RotationRules.js:217`・`:242`・`ScaleHandleRules.js:324` の `core` 内3か所（2ファイル）・`shapes/` は `shapes/` 内だけ・`io/` は `edit/` を import しない・`edit/→io/` は6ファイル（`CanvasFileOperations`・`ShapeExtentReader`・`CanvasLibrary`・`ClipboardController`・`ShapeInserter`・`SnapshotAdapter`）・`edit/→shapes/` は5ファイル（`PathJoiner`・`EndpointSnapper`・`PathCornerEditor`・`PathVertexEditor`・`PathSplitEditor`）・`edit/→core/` は import する `edit/` 側が17ファイル（`core/` 側は19ファイル。すべて `*Rules.js`）・`edit/` 内の import は `*Editor → *Rules` の6件・`core/` の状態を持つクラスを import する規則は無い（`core→core` の非規則の import 先は `CompoundPathRenderer`・`InputModes`・`DragTracker`・`ShapeFactory` のみ）・最前段 `ItemTreeRules` は何も import しない・`ShapeFactory` を import する規則は `ToolRules`・`ItemAttributeRules`（`ItemAttributeRules.js:6-7` で `ItemTreeRules` も import）・`check/` の `io/` への import は `SpriteCheckInspector.js:5 → SpriteSerializer` の1件・`index.html`・`js/` から `check/` への import は無い（`sprite-check.html:93` だけが読み込む）。
    * 2章：`:root`（`index.html:22`）・`body`（`:44`）のカスタムプロパティ・`HistoryManager` の `beginEdit`（`:122`）・`commitEdit`（`:154`）・`main.js` の `renderCurrentState`（`:242`）・各 `sync*`・`applyMode`（`:413`）・`applyShapeType`（`:437`）・`resetViewToCenter`（`:345`）・`zoomAtCanvasCenter`（`:990`）・`DisplayWiring.js:201` の `#fitViewToShapes`・`CanvasManager.resize`（`:176`）・`RulerRenderer.resize`（`:89`）・`InputTracker.getScreenCoordinate`（`:2131`）の在り。`clientWidth`・`clientHeight` をキャンバス要素に使うのは、列挙された場所だけ（`SpriteCheckCanvas.js:82-83` は確認用ページの `#area`、`ItemListPanel.js`・`SidePanelColumn.js` は一覧・列の要素で、キャンバス要素ではない）。
    * 3章：全 `.js` は `js/`・`test/`・`asset/` だけ。3章83行が挙げる `KeyboardShortcuts` の `#handleKeyDown`・`#findBinding`・typedef `ShortcutActions`（`:42`）・`InputTracker.handleMouseDown`・`PressActionRules.resolveVertexPressAction`（`:79`）・各図形クラスの `getVertexHandleNames`（5ファイルすべて）は在る。`globalThis`・`window` を代入するテストは5ファイル（資料89行の列挙と一致）・`console.warn` へ直接代入するテストは3ファイル（資料90行の列挙と一致）・`node:fs|os|path|url` を使うテストは `CodeExporter.assembly.test.js` のみ（88行と一致）・`test/` は `.test.js` のみ（184ファイル）・`package.json` 無し・`EditableHit.test.js`・`PointHitRules.compound.test.js`・`SelectionRules.test.js` は `new VectorModel` を使う（90行と一致）・`select-arrow.js` は `strokeColor: null`・`fillColor: "#000000"`、`vertex-arrow.js` は `strokeColor: "#000000"`・`fillColor: "#ffffff"`、2本とも `bezierPath` を含まず先頭コメントに「責務」の語が無い（94行と一致）・`snap` を含む識別子は101〜102行の分け方と合う（`ROTATION_SNAP_STEP`・`snapToStep`・`snapAxisScale`・`snapped`・`dominantSnapped` 以外は吸い付き・`Snapshot` 系・`UnitSnap` 系）・`D:\ozlab\ozengine-web`・`assets/sprites/ship.js`・`oz/ENGINE_API.md` 23章「スプライトJS」・`CanvasFileOperations.js:224` の `openFile` の在り。
  * 食い違い（5章に挙げた。ここには要点だけ）：25行「図形クラスだけが使う」（`ShapeGeometry` は `core/RotationRules`・`shapes/PathVertexRules` も使う）／57行 `check/`「だけを import」（`SpriteCheckPage.js:173` の動的 import）／58行「3種だけ」／63行「次だけ」／76行「だけ」／84行（候補2）／87行の命名／92行「テストを置かない」／96行（エンジン側の23章の参照先）。
  * 候補2（資料3章84行の手順の置き場）の確かめ：複数のファイルに書き足す手順で、**ファイル先頭のコメントにあるのは `js/core/ShapeFactory.js:11`（「図形種別の追加手順」）だけ**。ほかは先頭ではない：
    * `js/io/DocumentSerializer.js:187`「版を追加する手順:」（`MIGRATIONS` の JSDoc）、
    * `js/io/SpriteSerializer.js:285-286`「描画要素の`kind`を足す手順（複数のファイルに書き足す）」（`kind`→形の範囲の対応表の JSDoc。`:23-24` の版の上げ方は別）、
    * `index.html:486-488`（CSS の `.toolbar-group` の直前のコメント。オプションバーのまとまりを足す手順＝`index.html`・`palette/`・`main.js` の3か所）、`js/main.js:646`（同じ手順の `main.js` 側の1文）、
    * `index.html:1083`「右のパネルの列へパネルを足す手順」（HTML コメント。`js/palette/SidePanelColumn.js:38` がここを指す）。
    * 1か所の書き足しを述べる短い注意（先頭でなくてよいもの。参考）：`js/core/DisplayState.js:7`（`ViewToggleView` を揃える）・`js/core/TransformInputSettings.js:9`（`main.js` の同期関数の登録）・`js/edit/ShapeStyleEditor.js:10`（`updateNewShapeStyle` のキーをそろえる）・`js/core/InputModes.js:38`・`js/edit/CanvasLibrary.js:170`・`js/shapes/` の `…を足すとき` の注意4件（`EndpointSnapRules.js:58`・`PathCornerRules.js:87`・`PathSegmentKindRules.js:99`・`PathVertexRules.js:86`）・`js/shapes/Ellipse.js:23`。
    * 案の比較：(A) 3章84行の書き方を直す（例：「その種類の一覧・表を持つファイルのコメント（先頭・JSDoc・HTML のコメント）にある。図形種別の追加 → `ShapeFactory.js` 先頭、作業データの版 → `DocumentSerializer.js` の `MIGRATIONS`、描画要素の `kind` → `SpriteSerializer.js` の対応表、オプションバーのまとまり・右のパネル → `index.html` のコメント」）は、資料1行の変更で済む。ただし `PROJECT_CONSTITUTION.md` 3章の「…一覧・表を持つファイルの先頭のコメントに書く」とは食い違うままになるので、憲法の同じ文の直し（発注者の承諾が要る）が併せて要る。(B) コメントの位置を先頭に合わせる案は、`DocumentSerializer.js`・`SpriteSerializer.js` の先頭へ文を移し、`index.html` に先頭のコメントを新設して2つの手順を移し、`main.js:646`・`SidePanelColumn.js:38` の指し先を直す（4ファイル以上）。変更が少ないのは (A)。
  * 候補3（1章の構成図）：確かめた。構成図（21〜46行）に `index.html`・`sprite-check.html`・`js/main.js` が無い（`ls` と `git ls-files` で3つとも在る）。`js/main.js` は28・49・76行の文にだけ現れ、`index.html` は72行・`sprite-check.html` はどこにも現れない。直し案：構成図に `js/main.js`（入口）・`index.html`（エディタ本体の入口）・`sprite-check.html`（確認用ページの入口）の3行を足す。
  * 候補5（3章「無い機能・やらないこと」とソースのコメントの重なり）：
    * 105行「グラデーション」・106行「レイヤー」・107行「線の位置（内側・外側）の選択（線は輪郭の中央に引く）」・109行「性能の改善だけを目的とした変更」・110行「エンジン側の資料の更新」：ソースのコメントに同じ事実の文は無い（上の `grep` は該当0。107行の「中心線」は `SpriteSerializer.js:75`・`:399`・`Curve.js:214`・`Ellipse.js:574` に「形の範囲・当たりの対象が中心線」と出るが、「線は輪郭の中央に引く」「内側・外側は選べない」の文ではない）。
    * 108行「オプションバーの選択の件数の表示」：**重なる**。`js/palette/OptionBarStyleGroup.js:61`「オプションバーに「選択中：n個」「次に描く図形」の表示は無い。」と「表示が無い」の事実が重なる（資料にだけある部分は「選択の有無はキャンバス上のハンドルで見分ける」）。直し案：資料108行を消す（ソースに置き場がある）か、`OptionBarStyleGroup.js:61` の文を消して資料に一本化する（資料の記載基準「重複させない」）。
    * 111行「オプションバー全体を配線するクラス（まとまりごとの UI 部品を `js/main.js` が配線する）」：**一部が重なる**。`index.html:486-488`「オプションバーはまとまりごとに1つのUI部品を持つ。…main.jsにそのまとまりの配線のブロックを足す」・`js/main.js:646`「まとまりを足すときは、まとまりごとにこのブロックと同じ形のブロックを足す」・`:643-644`「ここは生成・注入・同期のみを行う」と、「まとまりごとの UI 部品を `main.js` が配線する」が重なる（「全体を配線するクラスは無い」の部分は資料にだけある）。直し案：括弧の中を消して「オプションバー全体を配線するクラス。」にする。
  * 資料に残るソースのコメントと重なる記述（候補5以外。記載基準の「重複させない」の対象）：
    * 50行「`wiring/` が `core/` の状態を持つ部品を生成して持つのは `ItemListRowDrag` の `DragTracker` と `SidePanelWiring` の `DragTracker` の2つだけ（…`core/DragTracker` は `wiring/` を import しない）」：`js/core/DragTracker.js:52`「使う側は`InputTracker`・`wiring/ItemListRowDrag`・`wiring/SidePanelWiring`の3つで、依存はそれらから本クラスへの一方向」・`js/wiring/SidePanelWiring.js:44-45`「`DragTracker`は`main.js`から注入せず、この配線が自分で1つ生成する」・`js/wiring/ItemListRowDrag.js:19` と重なる。
    * 28行「（例外は StylePanelRules・ShapeStyleEditor。共通プロパティのスタイル3つを読む）」：`js/edit/ShapeStyleEditor.js:41`・`js/edit/StylePanelRules.js:131`・`:191` と、「図形種別の分岐・図形固有のプロパティ名・idの形式・操作モードの知識を持たない」（`EndpointSnapper.js:44`・`PathJoiner.js:15`・`ShapeOrderEditor.js:25`）と重なる。ただし28行は層の地図（`edit/` の依存の向きの約束）の側の文でもある。
    * 98〜102行「用語の使い分け」：`js/core/InputTracker.js:156`・`:207`「スナップ（座標・移動量を刻みの倍数へ丸めること。端点への吸い付きとは別）」と重なる。
    * 52行「`core/ShapeFactory`（図形クラス）」：`js/core/ShapeFactory.js:3`「`core/`層で図形種別の対応づけを許容する唯一の例外」・`:5`「`shapes/`のみをimportし…」と重なる。
    * 以上は「ファイルをまたぐ決まり」を資料にも書いている行で、資料の層の地図の側にも置き場がある（向きの約束）。消すかは判断が要る（6章）。
  * 資料内の経緯・Phase・DIR/REQ/RES への参照：0件（上の式の結果）。
* **推測・所見**:
  * 経緯の言い方は、Phase 14 の書き直しで資料から除かれたとみられる。ソースの変更・追加の指示は無い。
  * 1章の構成図は `shapes/` の行（25行）の「だけ」と、入口のファイル3つの欠け以外は、フォルダ・ファイルの在りと合う。

### タスク31: 要件4 経緯・切れた参照の検索（`js/core/`・`js/shapes/`）
* **調査内容**:
  * 範囲：`js/core/`・`js/shapes/` の全74ファイル（`git ls-files js/core js/shapes | grep -c '\.js$'` で確かめた）。`rg -P` で行単位に検索（件数は一致した行数。範囲全体の合計）。一致した行をすべて目で開いて確かめた。
  * 式と件数（括弧内は誤検出の内訳）：
    * `Phase` 0 ／ `従来` 0 ／ `旧来|旧称|旧版|旧い|旧` 0
    * `以前|今まで|これまで|もともと|元は|かつて` 45（`閾値以前` 約38・`呼び出し元は` の「元は」6・`SoloVisibilityRules.js:23` の「はじめから今までの控え」・`Path.js:158`・`ShapeGeometry.js:137` の「もともと角／仮の点」＝今の動きの理由。すべて誤検出）
    * `本作業|変更前|変更後|前の値|前は` 15（`getVertexIndexForHandle` の「番号の昇順…返しうる名前」の「前は」・`VectorModel.js:94`「変更後に通知」・`:794`「書き換える前の値」・`SoloVisibilityRules.js:22`「はじめの前の値」など、今の動きの説明。すべて誤検出）
    * `のまま` 170（`そのまま`・`元のまま`・`データのまま`・`偽のまま`など今の動きを述べる文。前の形との比較（「従来のまま」型）は0。`InputTracker.js:88`・`:101` の「今の2クリックの直線のまま動き」も補助が無いときの今の動きで経緯ではない）
    * `予定|後で|将来|TODO|で作る|で直す` 8（`で作る` の「〜で作る」が処理の説明、`PathSegmentKindRules.js:137` の「後で…曲線にすれば」は動きの説明。すべて誤検出）
    * `\b(DIR|REQ|RES)\b` 0 ／ `_doc|arch|分冊` 1（`FocusKeyYieldRules.js:17` の `'search'`。コードの文字列）／ `[0-9]+章|[0-9]+節|[0-9]+\.[0-9]+\.` 0
  * 追加の言い換え：`今の|現状|今は` 132（`今のパス`・`今の約束の位置`・`今の式` などの今の形を述べる文が大半。拾った境目は `Ellipse.js:700` の1件）／`\b(deprecated|legacy|previous|old)\b` 20（`previousItems`・`previousRaw` などの識別子。コメントの用法は0）／`タスク|フェイズ|フェーズ|資料|\.md\b` 2（`DragTracker.js:47`・`:84` の「captureフェーズ」＝イベントの用語）／`いずれ|今後|未実装|まだ|暫定|廃止|新たに|追加した|足した|変えた|従前|昔|次回` は前の形・予定を述べる文に当たるものなし／`第N章|N節` 風の言い方 0。
  * 構造の経緯の語の追加検索（監査の指摘で追加）：式 `切り出|切出|分けた|分けて|分離|新設|独立させ|移した|抜き出|まとめ直|統合|別ファイルに|に分け|から分|残し|残り|切り離|取り出|括り出|外に出|外へ出|共通化|寄せ|集約` で59行（`js/core/`・`js/shapes/`の合計）。「移す」「移動」は「平行移動」「移動量」「最前面へ移す」など動きの用語が大半のため式から外し、`移動|移す` の一致は目で流し見て経緯の言い方が無いことを確かめた。59行のうち、`残り`（残りの数・並び）・`残し`（描いた分を残す）・`分けた`（3次ベジェ・楕円を2つに分ける）・`取り出す`（正規表現・値）・`寄せ`（角度の正規化）・`外へ出`（カーソルがキャンバスの外へ出る）・`共通化`・`集約` などは今の動きか今の理由の説明で誤検出。経緯かを判断した箇所は4章の事実に挙げた（確定2・境目3）。ほか `GridSpacingRules.js:4`・`SidePanelLayoutRules.js:4`・`CompoundPathRenderer.js:4`・`FocusKeyYieldRules.js:2`・`Rect.js:117`・`PathJoinRules.js:75`・`VectorModel.js:486`・`VertexHandleRules.js:55` は今のファイル分け・関数分けの理由を述べる文で、前の形との比較ではない（今の形）。
  * 予定に読めるかを開いて確かめ、挙げないと判断（監査の指摘で追加）：`js/shapes/PathSplitRules.js:50-51`（`collectEntries` のJSDoc）「…3つ目の写しで、承知のうえで残している。…4つ目が要るときに括り直しを検討する。」は、予定の作業や作る予定の機能を述べず、写しが4つ目になったときに守る条件付きの決まり（憲法3章「ファイルをまたぐ決まりは守る側の関数のJSDocに書く」に当たる）で、「残している」も前の形との比較ではなく今の判断。今の形として誤検出。
  * 消えた資料（`_doc/arch`・分冊・章節の番号）への参照は範囲内に無い。`PROJECT_ARCHITECTURE.md`・`PROJECT_CONSTITUTION.md` への言及も無い。
* **事実（実コードの記述）**:
  * 経緯・切れた参照の確定：2箇所（どちらも「前の形（`InputTracker`の中にあった）」と比べる作業の経緯の言い方）。
    * `js/core/VertexDragRules.js:4`（先頭の責務定義）「…別ファイルにする。座標の組み立てを`InputTracker`から切り出し、押した点だけが吸い付きほかの選んだ点は同じ量だけ動くことを`node --test`で確かめる。」。案：「座標の組み立ては`InputTracker`から呼ばれる。押した点だけが吸い付きほかの選んだ点は同じ量だけ動くことを`node --test`で確かめる。」（「切り出し」を消し、今の形だけにする）。
    * `js/core/PointHitRules.js:102`「規則を置く場所：入力状態・カーソル・ホバーは`InputTracker`に残り、この規則だけをここに分けている。」。案：「規則を置く場所：入力状態・カーソル・ホバーは`InputTracker`が持ち、当たり分類の規則だけをここに置く。」（「残り」「分けている」の前の形との比較をやめる）。
  * 経緯・予定の言い方に近い境目3件（要判断。直すかは任意）：
    * `js/shapes/Ellipse.js:700-701`（`toJSON` のJSDoc）「`startAngle`/`endAngle`は出力しない（現状は`type`から一意に決まる固定値のため。／弧の角度編集を実装する際に保存対象へ加え、作業データ形式の版番号を上げること）」。「現状は」「実装する際に」が予定の言い方に読める。案：今の形だけにして「`startAngle`/`endAngle`は`type`から一意に決まる固定値のため出力しない。出力する図形にするときは、保存対象へ加え、作業データ形式の版番号を上げること」とする（約束の中身は変えない）。または、そのままでもよい（「版番号を上げる」は書き足す手順の一部で、予定ではない）。
    * `js/core/AltKeyGuard.js:18`「DOMの購読を含む小さな部品としてcore/に分けた（CanvasCursorTrackerと同じ理由）。」。過去形の「分けた」だが、理由（DOMの購読を含む小さな部品）が主で、前のファイルの名前は出さない。案：「DOMの購読を含む小さな部品なので`core/`に置く（`CanvasCursorTracker`と同じ理由）。」。
    * `js/core/SelectionRules.js:4`「…の複数から使うため独立させ、規則を`node --test`で確かめる。」。ファイルを分ける理由（複数から使う）が主で、前の形は出さない。案：「…の複数から使うため独立したファイルに置き、規則を`node --test`で確かめる。」。そのままでもよい。
  * 今の形にとどまると判断（挙げない）：`js/core/FocusKeyYieldRules.js:2`（「別ファイルに置く」＝今の置き場所の理由）・`js/core/CompoundPathRenderer.js:4`（「`CanvasManager`から分けてあるのは…確かめられるようにするため」＝今の分け方の理由。前の形の描写なし）。
  * 候補6の `js/` 側（`js/palette/ItemListPanel.js`）は範囲外（タスク32）。
* **推測・所見**:
  * 範囲内の `js/core/`・`js/shapes/` は、Phase 14 のコメントの書き直しで経緯の言い方の大半は残らなかったとみられる（残りは構造の経緯の言い方2箇所と境目）。ソースの変更・追加の指示は無い。

### タスク32: 要件4 経緯・切れた参照の検索（`js/io/`・`js/edit/`・`js/palette/`・`js/wiring/`・`js/check/`・`js/main.js`・`index.html`・`sprite-check.html`・`PROJECT_ARCHITECTURE.md`）
* **調査内容**:
  * 範囲：`js/io/`・`js/edit/`・`js/palette/`・`js/wiring/`・`js/check/` の全58ファイル（`git ls-files js/io js/edit js/palette js/wiring js/check | grep -c '\.js$'` で確かめた）と `js/main.js`・`index.html`・`sprite-check.html`・`PROJECT_ARCHITECTURE.md`（全111行）の計62ファイル。`grep -nE` で行単位に検索（件数は一致した行数。範囲全体の合計）。一致した行をすべて開いて確かめた。
  * 式と件数（括弧内は誤検出の内訳）：
    * `Phase|フェーズ` 1（`PROJECT_ARCHITECTURE.md:11`＝資料の記載基準そのものの文で、経緯を書かないという規則。経緯の記述ではない）
    * `従来|旧来|旧称|旧版|旧い|旧[^a-zA-Z]` 14（`旧版` 13件は `DocumentSerializer`・`CanvasStorage`・`CanvasLibrary`・`FileContentReader` の「旧版の作業データを現行版へ変換する」という今のマイグレーション機構の説明で、前の形との比較ではない。残り1は `PROJECT_ARCHITECTURE.md:11`＝規則の文）
    * `以前|今まで|これまで|もともと|元は|かつて` 23（`閾値以前`＝ドラッグの閾値に達する前の意味・`版3以前`／`版4以前`＝今の読み込みの規則・`呼び出し元は` の「元は」・`ItemListPanel.js:477,498` の「今までの分／表示は消す」＝動きの説明・`main.js:1193,1197` の「元は」を含む語など。すべて誤検出）
    * `本作業|変更前|変更後|前の値|前は` 36（`名前は`・`変更後の名前`・`切り替え前の値を覚える状態を持たない` など。「前は」の一致の大半は「名前は」。すべて誤検出）
    * `予定|後で|将来|TODO|FIXME|いずれ|今後|未実装|まだ|暫定|廃止` 36（`いずれ`＝「〜のいずれか」の列挙が大半、`まだ確定していない保存`＝今の状態の用語。拾ったのは `main.js:1227` の「将来」1件）
    * `\b(DIR|REQ|RES)\b|_doc|分冊|[0-9]+章|[0-9]+節|\.md\b|資料|発注者|決定 20` 16（`PROJECT_ARCHITECTURE.md` の自身の記載基準・構成図・`_doc/` の注意書き・エンジン側 `oz/ENGINE_API.md` 23章への参照＝実在を確かめた（`D:\ozlab\ozengine-web\oz\ENGINE_API.md:674` が「## 23. スプライトJS」）。拾ったのは `index.html:39`・`js/edit/NudgeEditor.js:14` の「発注者の決定」2件）
  * 追加の言い換え：`20[0-9][0-9]-[0-9]{2}|決定|依頼|指示|方針|相談` 10（拾ったのは上の2件。ほかは「決定規則」「戻り値の方針」など今の動きの語）／`仮の|仮置|一時的|暫|後述|XXX|HACK|ダミー|コメントアウト|試験的|実験` 8（`一時的な状態`＝今の状態の語。誤検出）／`欠番|削除済|消えた|無くなった` 38（`main.js` の節番号見出し `// 7.x.` と動きの説明。見出しの番号の参照 `// 7.5.`・`7.6.`・`7.7.`・`7.8.`・`7.9.`・`7.10.`〜`7.16.`・`3.4.`・`8.`・`8.1.` はすべて `main.js` に実在する見出しで、切れた参照は無い）／`\b(deprecated|legacy|previous|old)\b|互換|後方` 4（`previous` は `ItemListPanel.js:505-508` の識別子）／`現状|今は|今の` 52（`今のキャンバス`・`今の表示`・`今の値` など今の形の説明が大半。拾ったのは `main.js:1226` の「現状でも」と、候補6の `ItemListPanel.js:229`）／`足した|追加した|変えた|従前|昔|次回|新たに|欠番|消した|やめた|外した|廃し|置き換|書き直|差し替` 66（動きの説明が大半。拾ったのは `SpriteSerializer.js:18-20` の版ごとの「足した」）／`既存|既に|元の実装|元々|最初は|初めは|当初|のちに|後から|ここに移|に移し|から移|に残り|以降は` 54（`既存のmodel.onChangeの経路`・`既存の唯一の削除経路`・`既存の関数`＝今ある関数・経路を指す語で前の形との比較ではない。誤検出）
  * 構造の経緯の語の追加検索：式 `切り出|切出|分けた|分けて|分離|新設|独立させ|移した|抜き出|まとめ直|統合|別ファイルに|に分け|から分|残し|残り|切り離|括り出|外に出|共通化|寄せ|集約` で40行。`残り`（残りのリスナー・残りの幅）・`残し`（描いた分を残す）・`寄せ`（右寄せ・中央寄せ）・`集約`などは今の動きか見た目の説明で誤検出。今のファイル分け・関数分けの理由を述べる文で、前の形との比較ではない（今の形）と判断：`js/edit/ShapeOrderRules.js:4`（「規則だけをここに分ける（`ShapeAlignRules`と同じ分け方）」）・`js/edit/StylePanelRules.js:3`（「手順を持つ`ShapeStyleEditor`と分けて担う」）・`js/edit/ClipboardController.js:60`（「別のクラスに分けると…二重に実装することになるため」＝分けない理由）・`js/palette/CanvasPalette.js:89`（「`input`を2つに分けるのは…ため」）・`js/edit/CanvasLibrary.js:922`（「分けてはならない」）・`PROJECT_ARCHITECTURE.md:91`（「処理の切り出し…をしない」＝禁止事項）。
  * 追加の確認：`js/wiring/ItemListRowDrag.js:20`「`ItemListWiring`に書くと橋渡しだけという役割を超えるため、`wiring/`の中でも行のドラッグだけをこのクラスに分けている。」は、`ItemListWiring` の名前を出すが「書くと〜超える」という置き場所の理由が主で、前の形の描写（かつて中にあった）は無い。境目として下に挙げた。
  * 予定・将来の条件の言い方を追加で検索：`検討|必要が生じ|要るとき|する際` 3（`CanvasStorage.js:16`・`main.js:3` を境目に挙げた。ほか1は `PROJECT_ARCHITECTURE.md:19` の「ログを記録する際」＝作業の決まりで経緯でない）。
  * 候補6（すでに分かっている直しの候補）：`js/palette/ItemListPanel.js` のコンストラクタの `mousedown` の `//`（「今のキャンバスと同じ」）は今も残る（`grep -n '今のキャンバスと同じ' js/palette/ItemListPanel.js` → 229行、1件）。
  * 消えた資料（`_doc/arch`・分冊・章節の番号）への参照は範囲内に無い。`PROJECT_ARCHITECTURE.md:39`（構成図の `_doc/`）・`:103`（「`_doc/` は人間・設計AI用の資料。指示（REQ・RES）でパス指定されない限り読まない」）は今ある資料の説明・今の約束で、切れた参照ではない。範囲内のコメントが挙げるファイル名（`*.js`・`*.html`・`*.md`）を全部抜き出し `git ls-files` と突き合わせた：未実在は例示（`ship.js`・`a.js.ozve.json`・`package.json`・`Node.js` など、コメント中の例や外部名）だけで、切れた参照は0。
* **事実（実コードの記述）**:
  * 経緯・切れた参照の確定：3箇所。
    * `js/palette/ItemListPanel.js:229`（候補6。コンストラクタの `//`）「クリック・ホバーは.item-listへのイベント委譲。mousedownはpreventDefaultしない（今のキャンバスと同じ、他の欄の確定を妨げない）」。「今の」が付いて、別のモジュールとの比べ方が現在の約束か前の形かを区別しにくい。案：「（キャンバスの`mousedown`と同じく`preventDefault`しない。他の欄の確定を妨げないため）」。または括弧内を「（他の欄の確定を妨げないため）」だけにする。
    * `index.html:39`（`:root` の CSS 変数）「`--canvas-list-initial-rows: 5;   /* 初期に見えるキャンバスの行の数（発注者の決定、2026-11-30） */`」。決定の出所と日付の参照（DIR・REQ・RES への参照と同じ種類）。案：「`/* 初期に見えるキャンバスの行の数 */`」。
    * `js/edit/NudgeEditor.js:14`（クラスのJSDoc）「`- **スナップ（丸め）・端点への吸い付きを通さない**（発注者の決定。座標が小数の図形は小数のまま動く）。`」。決定の出所の参照。案：「（座標が小数の図形は小数のまま動く）。」
  * 経緯・予定の言い方に近い境目4件（要判断。直すかは任意）：
    * `js/main.js:1226-1227`「…無条件にmodel.onChangeを通知するため現状でも描画はされるが、それは副作用への偶然の依存であり、／将来その通知を「値が変化した場合のみ」に最適化すると起動直後に何も描画されなくなる。」。「現状でも」「将来」が予定の言い方に読めるが、本旨は「通知の有無に頼らず初回描画を明示する」理由。案：「無条件にmodel.onChangeを通知するため描画はされるが、それは副作用への偶然の依存になる。通知を「値が変化した場合のみ」にすると起動直後に何も描画されなくなる。」（「現状でも」「将来」を消し、今の形の条件だけにする）。
    * `js/main.js:3`（先頭の責務定義）「判定ロジック・作業データの中身の解釈は持たず、持たせる必要が生じたら別モジュールへ分離する（…）」。「必要が生じたら」が将来の条件。案：「…は持たず、別モジュールに置く。（持たないものの個別の例は…）」。
    * `js/io/CanvasStorage.js:15-16`（`DATABASE_CONFIG` の JSDoc）「他のタブが古い版でデータベースを開いている場合の`onversionchange`は扱っていない／（版を上げる際は、自タブの接続を閉じる処理の追加を検討する）。」。「検討する」が予定に読める。案：「`onversionchange`は扱わない（他のタブが古い版で開いていても、自タブの接続は閉じない）。版を上げるときは、自タブの接続を閉じる処理を足すこと。」。
    * `js/io/SpriteSerializer.js:18-20`（`SPRITE_FORMAT_VERSION` の JSDoc）「版3: 曲線のパスの描画要素`bezierPath`を足した。…版4: 描画要素`ellipse`に回転の角度`rotation`（ラジアン）を足した。…版5: 複合パスの描画要素`compoundPath`を足した。…」。版ごとの「足した」「版を上げた」が前の形との比較に読める（版の中身の台帳としては今の形）。案：「版3以降は曲線のパスの描画要素`bezierPath`を持つ（古い読み手は未知の`kind`として描かず…）」のように現在形にする。または版ごとの中身の台帳として、そのままでもよい（要判断）。
  * 今の形にとどまると判断（挙げない）：`js/wiring/ItemListRowDrag.js:20`（「…このクラスに分けている」＝今の分け方の理由。前の形の描写なし。注意：上の追加確認のとおり境目に近い）・`js/io/DocumentSerializer.js:201`（「版4以前に複合パスの意味は無い」＝今の読み込みの規則）・`js/io/SpriteSerializer.js:288`（「新しい区間の種類で…なるときは…判断が要る」＝新しい種類を足すときの守る条件）・`js/main.js:509,543`（「`canvasLibrary`はこの後で宣言されるが、呼ばれるのは…」＝今のコードの宣言の順の説明）。
  * `PROJECT_ARCHITECTURE.md`：全111行に経緯の言い方・切れた参照は無い（`:11` の記載基準の文だけが「Phase」「DIR・REQ・RES」の語を含むが、書かないという規則を述べる文）。
* **推測・所見**:
  * 範囲内の `js/io/`・`js/edit/`・`js/palette/`・`js/wiring/`・`js/check/`・`js/main.js` は、Phase 14 のコメントの書き直しで Phase 番号・「従来」「以前」型の経緯の言い方は残らなかったとみられる。残りは出所の参照（発注者の決定）2件・候補6の1件・予定の言い方に近い境目4件。ソースの変更・追加の指示は無い。

### タスク33: 要件4 経緯・切れた参照の検索（`test/`）と、全 `.js` の先頭の責務の記述
* **調査内容**:
  * 範囲：`test/` の全184ファイル（`git ls-files 'test/*.js' | wc -l`）。`test/` に `.js` 以外のファイルは無い。`rg -nP` で行単位に検索（件数は一致した行数。範囲全体の合計）。一致した行を目で開いて確かめた。言い方の区別と書き方はタスク31の欄にそろえた（確定＝前の形・前の置き場の名前を出して比べるもの／境目＝今の形の言い方か経緯かが分かれるもの）。
  * テストの名前の文字列（`describe`・`it`・`test` に渡す文字列）は REQ の【関係する範囲】により対象外。該当121行（式 `Phase|従来|旧版|今まで|前の版|切り出し前|本作業の前` で一致した行のうち `describe(`・`it(`・`test(` で始まる行）は挙げない。内訳の例：題名の `Phase NN-NN`（59行・17ファイル）、題名の「従来」（18行）・「今まで」（46行）、`CompoundPath.flow.test.js:290` の「前の版」、`DocumentSerializer.compound.test.js:106`・`DocumentSerializer.items.test.js:303` の「旧版・版4から版5への移行」、`GridSpacingRules.test.js:47`・`SpriteSerializer.items.test.js:132` の題名。
  * コメント行（`//`・`/*`・` *` で始まる行）だけを式 `Phase|従来|旧来|旧称|旧版|今まで|これまで|もともと|かつて|前の形|前の版|以前|本作業|変更前|切り出|移行|版4から` で検索した。10行・8ファイル。コメント内の `Phase` は0行。`DIR|REQ|RES`・`_doc|arch|分冊`・`章|節`・`タスク|資料|.md`・`PROJECT_(ARCH|CONST)` の参照も0。describe/it/test の行でもコメント行でもない行（行末コメント等）での上記の語の出現は0。
  * 構造の経緯の語：`切り出|切出|分けた|分けて|分離|新設|独立させ|移した|抜き出|まとめ直|統合|別ファイルに|に分け|から分|残し|残り|切り離|取り出|括り出|外に出|外へ出|共通化|寄せ|集約` 81行。`残り`（残りの点・行）・`取り出す`（値を取り出す）・`外へ出す`（フォルダの外）・`寄せ`（中央寄せ）・`分けた`（曲線を分けた点）などは今の動きの説明で誤検出。経緯に当たるのは `GridSpacingRules.test.js:10` の「切り出し前」のコメント1行（`:47` は題名の文字列で対象外）。
  * 全 `.js` の先頭の責務の記述：`git ls-files '*.js'` の319ファイル（`js/`・`test/`・`asset/`）について、先頭3行に `責務` の語があるかを `head -n 3 | grep 責務` で確かめた。無かったもの3件。`asset/` の2件は先頭に責務の代わりの説明を持つ（下記）。
* **事実（実コードの記述）**:
  * 経緯・切れた参照の確定（コメントのみ。前の形・前の値と比べる言い方）：
    * `test/core/GridSpacingRules.test.js:10`「切り出し前の`CanvasManager.#drawGrid`の式の書き写し（参照用）。」前の置き場と比べる構造の経緯。案：「`computeGridSpacing`の期待値を、倍率ごとに別の式で書き写した参照用の式。」
    * `test/io/SpriteSerializer.items.test.js:93`「本作業の前の値を文字どおり固定した期待値（makeShapes の elements）。」作業の前後を比べる経緯。案：「`makeShapes`の`elements`を文字どおり固定した期待値。」
    * 「今までのJS」（コメントの6行）：`FileContentReader.elements.test.js:3`「`source`のあるJS（今までのJS）を今までどおり`source`だけから戻す」・`:64`、`SpriteSerializer.items.test.js:28`、`FileContentReader.test.js:73`、`CanvasFileOperations.test.js:319`、`CanvasFileOperations.items.test.js:55`。`source` を持つJSの呼び名だが「今まで」が前の形との比較の言い方。案：「`source`入りのJS」とし、`:3` の「今までどおり」は「`source`だけから戻す」にする。
  * 境目（コメント。今の形の読み込みの規則の説明で誤検出寄り。直す案は任意）：
    * `DocumentSerializer.items.test.js:2`（先頭の責務）「…旧版からの移行…」：`migrate` の動きを指す。「旧版」を「版1〜4」に言い換える案。
    * `DocumentSerializer.compound.test.js:2`（先頭の責務）「…版4から版5への移行…」：同じ扱い。直す案は無し。
  * 候補6のうちタスク33に割り当てた「`test/check/SpriteCheckInspector.test.js` の `makeSpriteDataWithSource` の `@returns` が文と処理でずれている」：今は当てはまらない。`SpriteCheckInspector.test.js:27` の `@returns`「スプライトデータ（書き出しの戻り値に `source` を足したもの）」は、`:35` の処理 `{ ...SpriteSerializer.serialize(shapes), source: DocumentSerializer.serialize(shapes) }` と一致し、`:26` の説明文とも合う。同じ文型の `CanvasFileOperations.items.test.js:57`（処理 `:60`）・`CanvasFileOperations.test.js:321`（処理 `:324`）の `@returns` も、JSDoc（コメント）で処理と一致する。「`source` を足したもの」は今の構造の違いを述べる今の形の言い方で、前の形との比較ではない。この2ファイルの説明文 `items.test.js:55`・`test.js:319` の「今までのJS」は上の確定に含めた。
  * 先頭3行に責務の記述が無い `.js`（全319ファイル中3件）：
    * `test/shapes/PathSegmentKindRules.test.js`（1行目から `import`。ファイル先頭にJSDocコメント自体が無い。`責務` の語はファイル全体に無い）。案：先頭に `/** 責務: PathSegmentKindRules（resolveSegmentSwitchAvailability・planSegmentKindSwitch ほか）の規則を検証する。 */` の形で足す。
    * `asset/sprite/select-arrow.js`・`asset/sprite/vertex-arrow.js`：先頭3行は「OZ Vector Editor が出力したスプライト（ESモジュール）…」という出力物の説明で、`責務` の語は無い。書き出しの生成物のため、直す対象にしない案（出力形式の固定文面。責務の見出し方式の対象外と読める）。
  * 先頭の責務の記述が `責務` の語を使うのは、上の3件を除く316ファイル（`js/` と `test/`）。`js/main.js` など範囲外の入口も同じ形で `責務` を含む（3行以内）。
  * 候補6の `js/` 側は範囲外（タスク32）。消えた資料（`_doc/arch`・分冊・章節の番号）や `PROJECT_ARCHITECTURE.md`・`PROJECT_CONSTITUTION.md` への参照は `test/` に無い（切れた参照は0）。
* **推測・所見**:
  * `test/` には、コメントの経緯の言い方が `js/` より多く残る（コメントの「今までのJS」6行・「切り出し前」「本作業の前」2行。テストの名前の文字列は対象外）。Phase 14 のコメント書き直しが `js/` の本体のコメントを中心にしたため、test のコメントには及んでいないとみられる。ソースの変更・追加の指示は無い。

### タスク34: 取りこぼしの確認
* **調査内容**:
  * 照合の対象の 1,395 個（`task1_ids.md`〜`task29_ids.md` の表の行の番号）が、4章のタスク1〜29の欄に判定付きで1回ずつ出ているかを、次のスクリプトで確かめた（`python -I chk34.py`。リポジトリには置いていない）。判定の行は、4章の `### タスクn` の欄の中で `` `番号` → `` で始まる行（行頭の空白と `*` は問わない）として読み、判定の語は矢印の直後を、長い語から順に【判定の基準】の語（`OK`・`OK（場所違い）`・`OK（書かない理由が成り立つ）`・`不足`・`欠落`・`経緯`・`相違`と、それぞれの `記録なし・` 付き）に前方一致させ、語の後ろが空か `（`・空白で続くことを確かめた。
  * 1回目の実行で見つかった誤りを直し、2回目の実行（下の結果）で漏れ・重複・書き方の誤りが0になった。

```python
import re, collections, sys
D='D:/ozlab/ozvectoreditor/_log/res/'
RES=D+'261202_1951_RES_Survey_Phase14-04_Table_Check.md'
F=D+'261202_1951_RES_Survey_Phase14-04_Table_Check/'
exp={}  # id -> task
for n in range(1,30):
    for l in open(F+f'task{n}_ids.md',encoding='utf-8'):
        m=re.match(r'\| `([^`]+)` \| (要件[12]) \|',l)
        if m:
            if m.group(1) in exp: print('dup in ids',m.group(1))
            exp[m.group(1)]=n
print('対象',len(exp))
allowed=['OK','OK（場所違い）','OK（書かない理由が成り立つ）','不足','欠落','経緯','相違']
allowed+= ['記録なし・'+a for a in allowed]
lines=open(RES,encoding='utf-8').read().split('\n')
start=None
for i,l in enumerate(lines):
    if l.startswith('## 4.'): start=i
    if l.startswith('## 5.'): end=i
cur=None; found=collections.defaultdict(list); bad=[]
for l in lines[start:end]:
    m=re.match(r'### タスク(\d+):',l)
    if m: cur=int(m.group(1)); continue
    if cur is None or cur>29: continue
    m=re.match(r'^[\s*]*`([^`]+)` → (.*)$',l)
    if m:
        i,rest=m.groups()
        found[i].append((cur,rest))
        # judgment word
        w=None
        for a in sorted(allowed,key=len,reverse=True):
            if rest.startswith(a): w=a;break
        if w is None: bad.append((cur,i,'語不明',rest[:50])); continue
        after=rest[len(w):]
        if after and not after.startswith('（') and not after[0] in ' 　':
            bad.append((cur,i,'語の後ろ',rest[:60]))
        # OK followed by （ is explanation; but if 'OK' followed by （場所違い etc. handled by longest
missing=[i for i in exp if i not in found]
dups=[i for i,v in found.items() if len(v)>1]
wrongtask=[(i,v[0][0],exp[i]) for i,v in found.items() if i in exp and any(t!=exp[i] for t,_ in v)]
extra=[(i,v) for i,v in found.items() if i not in exp]
print('判定のある番号',len([i for i in found if i in exp]))
print('漏れ',len(missing),missing[:50])
print('重複',len(dups),[(i,[t for t,_ in found[i]]) for i in dups][:30])
print('別タスク',len(wrongtask),wrongtask[:30])
print('対象外',len(extra),[(i,[t for t,_ in v]) for i,v in extra][:30])
print('書き方誤り',len(bad)); 
for b in bad[:60]: print(b)
c=collections.Counter()
for i,v in found.items():
    for t,r in v:
        for a in sorted(allowed,key=len,reverse=True):
            if r.startswith(a): c[a]+=1;break
print({k.encode("unicode_escape").decode():v for k,v in c.items()})
```
* **事実（実コードの記述）**:
  * 2回目の結果：対象 1,395・判定のある番号 1,395・漏れ 0・重複 0・別のタスクの欄に出ている番号 0・一覧にない番号の判定の行 0・書き方の誤り 0。判定の内訳：`OK` 1,135・`OK（書かない理由が成り立つ）` 77・`OK（場所違い）` 41・`不足` 136・`欠落` 0・`経緯` 2・`相違` 4・`記録なし` 0（合計 1,395）。
  * 1回目の結果と直し（直した行数 9）：
    * 漏れ5（`A3-3591`（タスク14）・`A1-933`・`A3-1190`・`A3-3289`・`12-341`（タスク24））：判定の行が `` `番号`（要件2。相手 `…`）→ 判定 `` の形で、矢印が番号の直後に無かった。5行とも `` `番号` → 判定（要件2。相手 `…`）… `` の形に直した（判定の語と内容は変えていない）。
    * 一覧にない番号の判定の行4（タスク6の調査内容の `` `git ls-files test | grep …` → 0件 `` など、コマンドを `` ` `` で囲んで行頭に置いた行）：番号の判定の行と読まれるので、行頭に「実行：」を足して読まれないようにした（4行。内容は変えていない）。
  * 補足：3章のタスク9・タスク22の項にある `` `A1-843`（要件1）は、… ``・`` `01-184`（要件1）は、… `` の行は、矢印が無く4章の外なので判定の行ではない（これらの番号の判定は、4章のタスク9・タスク22の欄にある）。
* **推測・所見**:
  * 特になし。

### タスク35: 直しの一覧
* **調査内容**:
  * 4章のタスク1〜29の判定の行から、`OK` 系以外（`不足`・`経緯`・`相違`）の142行をスクリプトで抜き出し（`欠落`・探しても無い `記録なし` は0件）、タスク30〜33の事実（5章の相違・経緯・境目・候補1〜6）とあわせて、直す場所のファイルごとに6章「直しの一覧」へ、直さないと決めたものを「直さなくてよいもの」へまとめ直した。各タスクの所見（旧6章の `（タスクn）…` の項目）は、一覧・「直さなくてよいもの」へ移し、判断に迷った点・目視推奨の注意だけを6章末の「目視確認・判断に迷った点・今後の修正の注意点」に残した。
  * 取りこぼしの確認：142個の番号がすべて6章（直しの一覧か直さなくてよいもの）に出ることをスクリプトで確かめた（漏れ0）。
  * 本体が控えた点の確認：`grep -rnE "発注者の決定|決定 20[0-9]{2}|欠番|新しく足す" js index.html sprite-check.html` と、`js/shapes/VertexSnapRules.js:102`・`js/core/CursorShapeRules.js:54`・`js/edit/CanvasLibrary.js:170`・`js/io/CanvasStorage.js:15-16`・`js/io/SpriteSerializer.js:18-20` の今のファイルの確認。表で `相違` の印のある番号（`A1-1240`・`57-005`・`A1-1257`・`42-014`・`A1-1017`・`43-046`・`03-107`・`A1-1255`・`16-1146`）の判定と5章の照合（`task1_ids.md`〜`task29_ids.md` の `相違` 列をスクリプトで抜き出した）。`PROJECT_ARCHITECTURE.md` 108行・`js/palette/OptionBarStyleGroup.js:61`・`js/edit/ShapeStyleEditor.js:53`・`wc -l PROJECT_ARCHITECTURE.md`（111行）の確認。
* **事実（実コードの記述）**:
  * 今の `HEAD` で確かめた事実：`js/shapes/VertexSnapRules.js:102` に「（発注者の決定 2026-11-27）」が今もある。`js/core/CursorShapeRules.js:54` に「(7)欠番（図形ごとのハンドルの枝は消した）」が今もある（`js/` 内の `欠番` の該当はこの1件）。`js/edit/CanvasLibrary.js:170` に「新しく足すときは」が今もある。`js/io/CanvasStorage.js:15-16` の「追加を検討する」、`js/io/SpriteSerializer.js:18-20` の版ごとの「足した」が今もある。`js/shapes/PathJoinRules.js:30` に「（発注者の決定：直線）」がある（タスク31の式の件数に入っていない新しい拾い）。`js/palette/ItemListPanel.js:229` の「今のキャンバスと同じ」は今もある。
  * 候補1〜6は、候補1（`A3-3150`・`12-586`・`59-012`・`A2-1027`・`A3-4700`）が今も当てはまる（`A2-1027` は範囲選択単体の文が `InputTracker.js:1916` にあるが4操作をまとめた文は無い）、候補2・3・5は当てはまる（候補5は108行・111行）、候補4は `test/shapes/PathSegmentKindRules.test.js` が当てはまる（`asset/sprite/` の2本は責務の記載漏れとして扱わない）、候補6は `makeSpriteDataWithSource` の `@returns` だけ当てはまらない。
  * 直しの一覧は、`PROJECT_ARCHITECTURE.md`（1〜3章）・`PROJECT_CONSTITUTION.md`・リポジトリ外のエンジン側 `ENGINE_API.md`・`js/core/`・`js/shapes/`・`js/io/`・`js/edit/`・`js/palette/`・`js/wiring/`・`js/main.js`・`index.html`・`test/` のファイルごと。
* **推測・所見**:
  * 直す・直さなくてよいの線引きの規則（6章の「直しの一覧」の冒頭）は、タスク35で決めた。「〜を足すときは…こと」の守る条件を直さなくてよいとした点、資料の `不足` のうちファイル名・値を求めるものを直さなくてよいとした点は、設計側の判断で変えてよい。

### タスク36: 集計
* **調査内容**:
  * 判定の行の読み方はタスク34のスクリプトと同じ（4章の `### タスクn`（n=1〜29）の欄の中の `` `番号` → `` で始まる行。判定の語は矢印の直後を、長い語から順に【判定の基準】の語に前方一致させて取り出す）。行き先の種類は、`task1_ids.md`〜`task29_ids.md` の表の行の3列目（表の行き先）で引き、番号ごとの判定と突き合わせて数えた（`python -I chk36.py`。リポジトリには置いていない）。
  * 要件3・4で見つかった箇所の数の数え方：4章のタスク30〜33の欄の『事実』と、5章のタスク30の相違9行、6章の「直しの一覧」「直さなくてよいもの」を使った（数え方は6章「集計」の表の注に書いた）。監査の指摘で直した点：タスク31〜33の欄の数（確定8・境目9）は変えず、タスク35が新しく拾った分（`PathJoinRules.js:30`・`VertexSnapRules.js:102`・`CursorShapeRules.js:54` の経緯の言い方3、`PathSplitRules.js:51` の境目1）を別の行に数え、合計を確定11・境目10にした。境目は6章の「境目」の語を `grep` で全部拾って数えた（どれを数えたかは6章「集計」の注に一覧で書いた）。6章の項目数は、同じスクリプトで「直しの一覧」の `* [` で始まる行（各ファイル見出しの下の入れ子の行を含む）と、「直さなくてよいもの」の `* **` で始まる行を数えた。
```python
import re, collections
D='D:/ozlab/ozvectoreditor/_log/res/'
RES=D+'261202_1951_RES_Survey_Phase14-04_Table_Check.md'
F=D+'261202_1951_RES_Survey_Phase14-04_Table_Check/'
dest={}
for n in range(1,30):
    for l in open(F+f'task{n}_ids.md',encoding='utf-8'):
        m=re.match(r'\| `([^`]+)` \| (要件[12]) \| ([^|]*?) \|',l)
        if m: dest[m.group(1)]=m.group(3).strip()
print('対象',len(dest))
print('行き先の種類',dict(collections.Counter(dest.values())))
base=['OK','OK（場所違い）','OK（書かない理由が成り立つ）','不足','欠落','経緯','相違']
allowed=base+['記録なし・'+a for a in base]
lines=open(RES,encoding='utf-8').read().split('\n')
for i,l in enumerate(lines):
    if l.startswith('## 4.'): s=i
    if l.startswith('## 5.'): e=i
cur=None; judg={}; dup=[]; unk=[]
for l in lines[s:e]:
    m=re.match(r'### タスク(\d+):',l)
    if m: cur=int(m.group(1)); continue
    if cur is None or cur>29: continue
    m=re.match(r'^[\s*]*`([^`]+)` → (.*)$',l)
    if not m: continue
    i,rest=m.groups()
    w=next((a for a in sorted(allowed,key=len,reverse=True) if rest.startswith(a)),None)
    if w is None: unk.append(i); continue
    if i in judg: dup.append(i)
    judg[i]=w
print('判定のある番号',len([i for i in judg if i in dest]),'重複',len(dup),'語不明',len(unk),'対象外',len([i for i in judg if i not in dest]),'漏れ',len([i for i in dest if i not in judg]))
cols=['OK','OK（書かない理由が成り立つ）','OK（場所違い）','不足','欠落','経緯','相違','記録なし']
def cat(w): return '記録なし' if w.startswith('記録なし・') else w
order=['移す:先頭','移す:JSDoc','残す:冒頭','残す:1章','残す:2章','残す:3章','消す:重なる','保留']
extra=[d for d in set(dest.values()) if d not in order]
print('別の書き方の行き先',extra)
tab={d:collections.Counter() for d in order+extra}
for i,d in dest.items(): tab[d][cat(judg[i])]+=1
print('| 行き先 | 件数 | '+' | '.join(cols)+' |')
tot=collections.Counter()
for d in order+extra:
    c=tab[d]; tot.update(c)
    print(f'| {d} | {sum(c.values())} | '+' | '.join(str(c[k]) for k in cols)+' |')
print(f'| 全体 | {sum(tot.values())} | '+' | '.join(str(tot[k]) for k in cols)+' |')
print('OK系',sum(tot[k] for k in cols[:3]),'OK系以外',sum(tot[k] for k in cols[3:]))
# 6章の項目数
a=next(i for i,l in enumerate(lines) if l=='### 直しの一覧'); b=next(i for i,l in enumerate(lines) if l=='### 直さなくてよいもの'); c=next(i for i,l in enumerate(lines) if l.startswith('### 目視確認'))
n1=sum(1 for l in lines[a:b] if re.match(r'^\s*\* \[',l))
n2=sum(1 for l in lines[b:c] if re.match(r'^\* \*\*',l))
print('直しの一覧の項目',n1,'直さなくてよいもの',n2)
```
* **事実（実コードの記述）**:
  * 実行結果：対象 1,395・判定のある番号 1,395・重複 0・語不明 0・一覧にない番号 0・漏れ 0。全体の内訳は `OK` 1,135・`OK（書かない理由が成り立つ）` 77・`OK（場所違い）` 41・`不足` 136・`欠落` 0・`経緯` 2・`相違` 4・`記録なし` 0（合計 1,395）で、タスク34の結果と一致した。`OK` 系 1,253・`OK` 系以外 142（タスク35の142と一致）。
  * 行き先の種類は `移す:先頭` 165・`移す:JSDoc` 783・`残す:冒頭` 14・`残す:1章` 114・`残す:2章` 62・`残す:3章` 61・`消す:重なる` 147・`保留` 49（合計 1,395）。一覧に別の書き方の行き先は無かった（`消す:経緯`・`消す:ソース` の行は対象外）。
  * 6章の項目数：直しの一覧 135項目・直さなくてよいもの 20項目。
  * 集計の表と、要件3・4の箇所の数は、6章の冒頭の「集計」に書いた。
  * 要件4の合計（直したあと）：確定 11（8＋タスク35が新しく拾った3）・境目 10（9＋タスク35が新しく拾った1）・切れた参照 0。先頭に責務の記述が無い `.js` を1件とした理由（全319ファイル中3件、`asset/sprite/` の2本は書き出しの生成物で直さない案）は6章の注に書いた。境目を `grep -n 境目` で拾う手順を足した（`awk`／`grep` で6章の範囲の「境目」の行を出して目で仕分けた。上のPythonスクリプトの数え方は変わらない）。
* **推測・所見**:
  * 特になし。

### タスク37: 『開発資料との相違』欄の確認
* **調査内容**:
  * 5章（13項目）の各項目が `**（対象）**： （記述） → （実コードの実態）` の形で、先頭に `（タスクn）` が付いているかを確かめ、6章の「直しの一覧」の対応する項目を探した。あわせて、6章の「直さなくてよいもの」が `42-014` について「タスク37で確認」とした点を、実コードで確かめた。
  * 判定が `相違` の件数との突き合わせ：4章の `→ 相違` の行は4つ（`12-008`・`A1-1070`・`57-005`・`A1-1037`）。集計の表の `相違` 4件と一致し、4つとも5章に項目がある（`12-008`・`A1-1070`→25行の2項目と、タスク30の25行の項目。`57-005`・`A1-1037`→タスク3の1項目）。
  * 5章の項目ごと（形・`（タスクn）`・6章の対応）：
    * 1. （タスク1）25行 `shapes/` の行・`12-008`：形OK・タスク付きOK → 6章 1.（1章）の先頭項目 `[12-008・A1-1070・…]` に対応。
    * 2. （タスク3）`GroupTreeRules.js` `itemIdOf` の JSDoc・`57-005`・`A1-1037`：形OK・タスク付きOK → 6章 6.（`js/core/`）`GroupTreeRules.js` の `[57-005・A1-1037・タスク3（5章に記載）]` に対応。
    * 3. （タスク2）25行・`A1-1070`：形OK・タスク付きOK → 上の 1. と同じ6章の項目（まとめて1項目）。
    * 4. （タスク2）57行（`check/` の import）：形OK・タスク付きOK → 6章 1. の `[タスク2・30（5章に記載）] 57行`。
    * 5. （タスク30）25行：形OK・タスク付きOK → 6章 1. の先頭項目に併記（根拠に `ShapeDataValidation` の5ファイルを含む）。
    * 6. （タスク30）57行：形OK・タスク付きOK → 4. と同じ6章の項目。
    * 7. （タスク30）58行（「3種だけ」）：形OK・タスク付きOK → 6章 1. の `[タスク30（5章に記載）] 58行`。
    * 8. （タスク30）63行（`core/` 内の import の向き）：形OK・タスク付きOK → 6章 1. の `[タスク30（5章に記載）] 63行`。
    * 9. （タスク30）76行（再描画・UI同期のきっかけ）：形OK・タスク付きOK → 6章 2. の `[タスク30（5章に記載）] 76行`。
    * 10. （タスク30・候補2）84行（書き足す手順）：形OK・タスク付きOK → 6章 3. の `[候補2・タスク30（5章に記載）・タスク19の確認] 84行` と、6章 4.（憲法）。
    * 11. （タスク30）87行（テストの命名）：形OK・タスク付きOK → 6章 3. の `87行`。
    * 12. （タスク30）92行（テストを置かないもの）：形OK・タスク付きOK → 6章 3. の `92行`。
    * 13. （タスク30）96行（エンジンとの約束）：形OK・タスク付きOK → 6章 3. の `96行` と、6章 5.（`ENGINE_API.md` 726行）。
  * 5章に項目が無いのに6章の直しの一覧に「5章に記載」とあるものは無い（6章の「（5章に記載）」の付いた項目は、上の13項目のどれかに当たる）。5章の末尾の「相違なし」は不要（相違がある）。冒頭の「（タスク実行時に記入）」の行は、確認結果の1行に置き換えた。
  * `42-014`（表で `相違` の印。5章に記載なし）の確認：
    * 表の行（`42_ScaleHandleRules.md:21`）：要旨「外枠の角の位置は `collectFrameCorners`、中心の式は `computeFrameCenter` の1か所で、`RotationRules`・`ReferencePointRules` は式を写さず呼ぶ」、行き先 `消す:重なる`（相手 `A3-4028`）。
    * 元の資料の文（`git show 41151d2:PROJECT_ARCHITECTURE.md` 989行）：「外枠の角の位置・中心の式は`core/ScaleHandleRules`の`collectFrameCorners`・`computeFrameCenter`の唯一の箇所（`collectScaleFrame`の角のハンドル・辺のハンドルの位置・`computeBoundsScale`の`Alt`の中心・`ReferencePointRules.resolveReferencePointPosition`（中心の式。`RotationRules.computeRotationCenter`はこれを呼ぶ。Phase 10-03）がこれを使い、式を写さない）」。
    * 実コードで確かめた事実：`js/core/ScaleHandleRules.js:98`（`collectFrameCorners`）・`:113`（`computeFrameCenter`）が定義。使う側は `ScaleHandleRules.js:144`（`collectScaleFrame` 内で `computeFrameCenter`）・`:164`（`collectFrameCorners`）・`:282`（`computeBoundsScale` 内で `computeFrameCenter`）・`js/core/ReferencePointRules.js:6`・`:61`（`resolveReferencePointPosition` が `computeFrameCenter` を import して呼ぶ）・`js/core/RotationRules.js:6`・`:146`・`:249`（`collectFrameCorners` を import して呼ぶ）。`js/` で `(minX + maxX) / 2` の中心の式を持つのは `ScaleHandleRules.js:114` と `js/core/ViewFitRules.js:59`（図形全体の外接の中心でビューを合わせる別の用途）だけ。角を `minX, minY` から組み立てる式の写しは `collectFrameCorners` のほかに無い。つまり、要旨の事実は実コードと合っている。
    * 行き先のコメント：`ScaleHandleRules.js:93`・`:109` の JSDoc に「唯一の求め方」がある（使う側の3関数と「式を写さない」は無い。これは `A3-4028` の `不足` として6章の直しの一覧にある）。
    * 判定：資料の文に食い違い（経緯の `Phase 10-03` を除く。これは元の資料の文で、書き直し後の資料には残っていない。`grep -n "collectFrameCorners\|computeFrameCenter\|ScaleHandleRules" PROJECT_ARCHITECTURE.md` で1章52行の `core/ScaleHandleRules` の型参照の文だけ）はなく、コメントと実コードも食い違わない。したがって `42-014` のための5章の項目は**要らない**。5章に足していないので、6章の直しの一覧との対応の確認も要らない（`A3-4028` の `不足` の直しは6章 6.（`js/core/`）`ScaleHandleRules.js` の項にある）。6章の「直さなくてよいもの」の `42-014` の項（「5章に項目は要らない」）は、この確認で成り立つ。
* **事実（実コードの記述）**:
  * 5章は13項目で、相違なしの記載は不要。13項目すべてが `**（対象）**： （記述） → （実コードの実態）` の形で、先頭に `（タスクn）` が付き、6章の直しの一覧に対応する項目がある（上の1行ずつの記録）。
  * 並びはタスク番号順でない（5章のタスク3の項が、タスク2の2項より前にある）。内容・形には影響しない。
  * `42-014`：5章の項目は要らない（上のとおり）。
* **推測・所見**:
  * 表の `42-014` の `相違` の印は、元の資料989行の文に書かれた個別の事項（`computeRotationCenter` を呼ぶ、`Phase 10-03` の経緯など）に対するもので、表を作った時点の状況に基づくものと思われる。今の実コードとは食い違わない。

## 5. 開発資料との相違
* `PROJECT_ARCHITECTURE.md` および『参照する責務』の記述と、実コードに相違があった場合のみ記載する。判定が `相違` の番号（ソースのコメントと実コードの食い違い）もここに挙げる。
* 形式: **（対象）**： （資料の記述） → （実コードの実態）。先頭に見つけたタスクを `（タスクn）` で付ける。
* 相違が見つからなかった場合は「相違なし」と記載すること（未確認と区別するため）。タスク37で確認する。
* （タスク37の確認）下の13項目は、すべて形が `**（対象）**： （記述） → （実コードの実態）` で、`（タスクn）` が付き、6章の直しの一覧に対応する項目がある。表で `相違` の印がある `42-014` は、実コードと合っているので5章に項目は要らない（4章のタスク37の欄）。
* （タスク1）**（PROJECT_ARCHITECTURE.md 1章 構成図 `shapes/` の行（25行目）、番号 `12-008`）**： 「図形クラスだけが使う共通の関数（ShapeGeometry・ShapeDataValidation）」 → `ShapeGeometry` は図形クラス以外も実行時に import する。`js/shapes/PathVertexRules.js:17`（`cubicBezierPoint`。図形をまたぐ規則）、`js/core/RotationRules.js:8`（`applyAffineTransformToPoint`。52行目の例外として別に書かれている）。`ShapeDataValidation` は図形クラスだけが import している（`grep "^import.*ShapeDataValidation" js`）。直し案：「図形クラスなどが使う共通の関数」のように「だけ」を外す。
* （タスク3）**（`js/core/GroupTreeRules.js` `itemIdOf` の JSDoc（:11））**： 「アイテムのid（図形は shape.id、フォルダは id）を返す。種類で分ける唯一の箇所。」（`57-005`・`A1-1037` の書いた先） → 種類（`kind`）で id を分ける式がほかにもある：`js/core/VectorModel.js:1017`（`replaceAllShapes` 内の `item.kind === ITEM_KIND.GROUP ? item.id : item.shape.id`。同ファイル `:11` で `itemIdOf` を import しているのに使っていない）、`js/core/ItemAttributeRules.js:141`（`applyItemRename` 内。`:127` に「図形の id で探す処理はここに置く」と自前の理由が書かれている）、`js/core/GroupSelectionRules.js:72〜77`（`collectShapeIdsByGroup` 内で `kind` で分けて `item.id`・`item.shape.id` を使う）。直し方の案：「唯一の箇所」を「種類で分けて id を返す関数」などの文にするか、上の3か所の分岐を `itemIdOf` に置き換える（後者はソースの処理の変更なので Interrupt の範囲外）
* （タスク2）**`PROJECT_ARCHITECTURE.md` 25行（1章の構成図 `shapes/` の行）**： 「図形クラスだけが使う共通の関数（ShapeGeometry・ShapeDataValidation）」 → `js/core/RotationRules.js:8` が `shapes/ShapeGeometry` の `applyAffineTransformToPoint` を静的 import している（資料の52行目も「例外は core/RotationRules（shapes/ShapeGeometry の applyAffineTransformToPoint のみ）」と書き、25行目と食い違う）。ほかに型参照でも `js/core/ScaleHandleRules.js:324`・`js/core/RotationRules.js:217`・`:242`・`js/edit/TransformInputRules.js:137`・`:170`・`:184` が `ShapeGeometry` を指す。直し案：「図形クラスが使う共通の関数（`ShapeGeometry` は `core/RotationRules` も使う）」のようにするか、「だけ」を落とす。（`A1-1070`）
* （タスク2）**`PROJECT_ARCHITECTURE.md` 57行（check/ の import）**： 「`check/` は `check/` 内と `io/SpriteSerializer` だけを import する」 → 静的 import はそのとおり（`js/check/SpriteCheckInspector.js:5`・`SpriteCheckPage.js:5`・`:6`）だが、`js/check/SpriteCheckPage.js:173` の `const module = await import(url);` が、利用者が選んだ JS を Blob URL で動的 import している（`SpriteCheckPage.js:3`「選んだJSはこのページで実行される」）。文字どおりには「だけ」と食い違う。直し案：「（利用者が選んだ JS の実行時の動的 import を除く）」を足す。（関連する `A1-1131`・`17-044`・`17-002`・`A1-1133`・`A1-1130` は、静的 import の事実と実行する旨の記述が別にあるため `OK` のままにした）
* （タスク30）**（`PROJECT_ARCHITECTURE.md` 25行、1章の構成図 `shapes/` の行）**： 「図形クラスだけが使う共通の関数（ShapeGeometry・ShapeDataValidation）」 → `ShapeDataValidation` は図形クラス5つだけが import する（`js/shapes/Curve.js`・`Ellipse.js`・`Line.js`・`Path.js`・`Rect.js`）が、`ShapeGeometry` は図形クラスのほかに `js/shapes/PathVertexRules.js`（規則のファイル）と `js/core/RotationRules.js:8`（`applyAffineTransformToPoint`。資料52行目が例外として別に書いている）も import している。直し案：「図形クラスなどが使う共通の関数」のように「だけ」を外す。
* （タスク30）**（`PROJECT_ARCHITECTURE.md` 57行、1章の `check/` の import）**： 「`check/` は `check/` 内と `io/SpriteSerializer` だけを import する」 → 静的 import はそのとおり（`js/check/SpriteCheckInspector.js:5`・`SpriteCheckPage.js` の `check/` 内2件）だが、`js/check/SpriteCheckPage.js:173` の `await import(url)` が、利用者が選んだ JS を Blob URL で動的 import する（`SpriteCheckPage.js:3`「選んだJSはこのページで実行される」）。直し案：「（利用者が選んだ JS を実行時に動的 import する点を除く）」を足す。
* （タスク30）**（`PROJECT_ARCHITECTURE.md` 58行、1章）**： 「本線の列から外れる import は次の3種だけ。」（`edit/→shapes/`・`shapes/` 内・`edit/→core/`） → 本線（`main.js → edit/ → io/ → core/ → shapes/`）から外れる import はほかにもある：`main.js` から `core/`・`palette/`・`wiring/` への import（`js/main.js` の import 文。49行が別に書く）、`wiring/` から `core/`・`edit/`・`palette/`・`asset/sprite/` への import（50行が別に書く。例：`js/wiring/ToolIconWiring.js:5-6`・`js/wiring/ItemListWiring.js` の `palette/ItemListPanel`）、`check/ → io/`（`js/check/SpriteCheckInspector.js:5`。57行が別に書く）。好意的に読めば「49〜57行で別に述べたもの以外の3種」だが、文字どおりには「だけ」と食い違う。直し案：「本線の列から外れる import のうち、上に書いたもの以外は次の3種だけ。」のように直すか、「だけ」を外す。
* （タスク30）**（`PROJECT_ARCHITECTURE.md` 63行、1章の `core/` 内の import の向き）**： 「`core/` 内の import の向きは次だけ。…（状態を持たない規則への向き／`ShapeFactory`／`DragTracker`／規則→規則／`CanvasManager`→`CompoundPathRenderer`）」 → 列挙に無い向きがある：状態を持つクラスが `InputModes` を import する（`js/core/InputTracker.js`・`js/core/KeyboardShortcuts.js` → `InputModes.js`）。規則が `InputModes` を import する向きは64行に書かれているが、63行の「次だけ」には無い。直し案：63行に「`InputModes` を import する向き」を足すか、「だけ」を外して64行へまとめる。
* （タスク30）**（`PROJECT_ARCHITECTURE.md` 76行、2章「再描画・UI同期のきっかけ」）**： 「`js/main.js` の `renderCurrentState` と各 `sync*` 関数・`applyMode`・`applyShapeType` だけ」 → `js/wiring/` の各配線も、自分の担当の表示を自分で同期する購読を持つ：`js/wiring/DisplayWiring.js:68-92`（`#syncCursorReadout` ほか `#sync*` を `onChange` で呼ぶ）・`js/wiring/ItemListWiring.js:168`・`:531`（`model.onChange` → `#requestSync`）・`js/wiring/MenuBarWiring.js:100`（`canvasFileOperations.onChange` で `menuBar.render`）。直し案：「（`js/wiring/` の各配線が担当の表示を同期する購読を除く）」を足すか、「だけ」を外す。
* （タスク30・候補2）**（`PROJECT_ARCHITECTURE.md` 84行、3章「複数のファイルに書き足す手順」）**： 「その種類の一覧・表を持つファイルの先頭のコメントにある。図形種別の追加 → `js/core/ShapeFactory.js`。」 → 先頭のコメントにあるのは `js/core/ShapeFactory.js:11` だけ。ほかの手順は先頭にない：`js/io/DocumentSerializer.js:187`（`MIGRATIONS` の JSDoc。版を追加する手順）・`js/io/SpriteSerializer.js:285-286`（対応表の JSDoc。描画要素の `kind` を足す手順）・`index.html:486-488`（CSS のコメント。オプションバーのまとまりを足す手順）・`index.html:1083`（HTML のコメント。右のパネルの列へパネルを足す手順）。直し案は4章に記載（資料84行の書き方を直すほうが変更が少ない。憲法3章の同じ文も併せて直す必要がある）。
* （タスク30）**（`PROJECT_ARCHITECTURE.md` 87行、3章「自動テスト」の命名）**： 「`<対象モジュール名>[.<観点>].test.js`」 → 対象モジュール名でない名前が11ファイルある（`js/` の同じフォルダに同名のファイルが無い）：`test/core/EditableHit.test.js`・`test/edit/CompoundPath.flow.test.js`・`test/edit/CompoundStyle.test.js`・`test/edit/EditableTargets.move.test.js`・`test/edit/EditableTargets.removal.test.js`・`test/edit/EditableTargets.style.test.js`・`test/edit/FolderDragTargetCopy.flow.test.js`・`test/edit/InsertTarget.flow.test.js`・`test/edit/VisibilityAndLock.flow.test.js`・`test/io/SpriteRoundTrip.test.js`・`test/shapes/OutlineMethods.test.js`。直し案：「`<対象モジュール名または機能の名前>[.<観点>].test.js`」のように直す（ファイル名の変更はテストの名前を変えるので避ける）。
* （タスク30）**（`PROJECT_ARCHITECTURE.md` 92行、3章「テストを置かないもの」）**： 「描画・配線（DOM・Canvas・`indexedDB` に依存するもの。…）にはテストを置かない」 → 偽の `ctx`・偽の要素でその描画・配線を確かめるテストがある：`test/core/CompoundPathRenderer.test.js`（「命令を記録する偽のctx」）・`test/core/ThumbnailRenderer.test.js`（「偽のcanvas」）・`test/palette/CanvasPalette.test.js`（「偽の要素で配線し」、`globalThis` へ `document` の仮の値を置く）。置かないのは `js/main.js`・`js/wiring/`・`InputTracker`・`CanvasManager`（テストが無い）。直し案：「（偽の `ctx`・偽の要素で確かめられる範囲は除く）」を足すか、「テストを置かないもの」を `js/main.js`・`js/wiring/`・`InputTracker`・`CanvasManager` の名指しにする。
* （タスク30）**（`PROJECT_ARCHITECTURE.md` 96行、3章「エンジンとの約束」）**： 「エンジンの `oz/ENGINE_API.md` 23章「スプライトJS」は、形式を書き写さず、これ（`js/io/SpriteSerializer.js`・`js/io/CodeExporter.js`）を参照する」 → `D:\ozlab\ozengine-web\oz\ENGINE_API.md:726` は、形式の置き場を「OZ Vector Editor のリポジトリの `PROJECT_ARCHITECTURE.md` 2章「スプライト（書き出し形式）」にだけ書かれている」と書いており、`js/io/` を指していない。今の `PROJECT_ARCHITECTURE.md` の2章は「責務の持ち主」で、その節は無い（切れた参照）。エンジン側の資料の直しはこのリポジトリの外。直し案：エンジンのリポジトリ側で726行を「`js/io/SpriteSerializer.js`・`js/io/CodeExporter.js` が正」に直す（または、本資料の96行を、エンジン側の記述がそうなっていない旨にせず、エンジン側を直したうえで今のままにする）。

## 6. 懸念事項・今後の修正における注意点
* 本章の構成：「集計」（タスク36が記入）、「直しの一覧」（直す場所のファイルごと。タスク35）、「直さなくてよいもの」（タスク35）、「目視確認・判断に迷った点・今後の修正の注意点」の順。各タスクが書いた所見は、直しの一覧・直さなくてよいものへ内容を移した（4章の判定と事実は変えていない）。

### 集計
* 判定は4章のタスク1〜29の欄（1,395個。1番号に1判定）。行き先の種類は番号の一覧の「表の行き先」の列。使ったスクリプトは4章のタスク36の欄。タスク34の結果と全体の数が一致した。

| 表の行き先 | 件数 | OK | OK（書かない理由が成り立つ） | OK（場所違い） | 不足 | 欠落 | 経緯 | 相違 | 記録なし |
| ---------- | ---- | -- | ---------------------------- | -------------- | ---- | ---- | ---- | ---- | -------- |
| 移す:先頭 | 165 | 131 | 12 | 2 | 18 | 0 | 2 | 0 | 0 |
| 移す:JSDoc | 783 | 689 | 39 | 12 | 43 | 0 | 0 | 0 | 0 |
| 残す:冒頭 | 14 | 12 | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| 残す:1章 | 114 | 89 | 3 | 5 | 16 | 0 | 0 | 1 | 0 |
| 残す:2章 | 62 | 27 | 14 | 4 | 16 | 0 | 0 | 1 | 0 |
| 残す:3章 | 61 | 51 | 3 | 1 | 6 | 0 | 0 | 0 | 0 |
| 消す:重なる | 147 | 103 | 0 | 17 | 26 | 0 | 0 | 1 | 0 |
| 保留 | 49 | 33 | 4 | 0 | 11 | 0 | 0 | 1 | 0 |
| **全体** | **1,395** | **1,135** | **77** | **41** | **136** | **0** | **2** | **4** | **0** |

* `OK` 系（`OK`・`OK（書かない理由が成り立つ）`・`OK（場所違い）`）は 1,253、それ以外（`不足`・`経緯`・`相違`）は 142。`欠落` と、探しても無い `記録なし` は0。別の書き方の行き先は無かった。
* 6章の項目数：「直しの一覧」135項目（`PROJECT_ARCHITECTURE.md` 1章14・2章2・3章11、`PROJECT_CONSTITUTION.md` 1、リポジトリ外 `ENGINE_API.md` 1、`js/core/` 48・`js/shapes/` 10・`js/io/` 9・`js/edit/` 10・`js/palette/` 8・`js/wiring/` 6・`js/main.js` 5・`index.html` 4・`test/` 6）、「直さなくてよいもの」20項目。

要件3・4で見つかった箇所の数（4章のタスク30〜33の欄と5章から数えた。1箇所＝1行の事実の項目。同じ箇所を複数のタスクが挙げたものは重ねて数えていない）：

| 要件・タスク | 区分 | 数 | 内訳 |
| ------------ | ---- | -- | ---- |
| 要件3・タスク30 | 開発資料との相違（5章のタスク30の行） | 9 | 25行・57行・58行・63行・76行・84行（候補2）・87行・92行・96行 |
| 要件3・タスク30 | 構成図の欠け（候補3） | 1 | `index.html`・`sprite-check.html`・`js/main.js` の3つが無い（1箇所） |
| 要件3・タスク30 | 資料に残るソースのコメントと重なる記述 | 6 | 108行・111行（候補5）と、50行・28行・98〜102行・52行（記載基準の「重複させない」の対象。消すかは判断が要る） |
| 要件3・タスク30 | 資料内の経緯・切れた参照 | 0 | 資料内の経緯の言い方は無い。エンジン側 `ENGINE_API.md:726` の切れた参照は上の96行に含む |
| 要件4・タスク31 | 経緯の言い方（確定） | 2 | `VertexDragRules.js:4`・`PointHitRules.js:102` |
| 要件4・タスク31 | 境目 | 3 | `Ellipse.js:700-701`・`AltKeyGuard.js:18`・`SelectionRules.js:4` |
| 要件4・タスク32 | 経緯の言い方・出所の参照（確定） | 3 | `ItemListPanel.js:229`（候補6）・`index.html:39`・`NudgeEditor.js:14` |
| 要件4・タスク32 | 境目 | 4 | `main.js:1226-1227`・`main.js:3`・`CanvasStorage.js:15-16`・`SpriteSerializer.js:18-20` |
| 要件4・タスク33 | 経緯の言い方（確定） | 3項目（8行） | `GridSpacingRules.test.js:10`・`SpriteSerializer.items.test.js:93`・「今までのJS」6行 |
| 要件4・タスク33 | 境目 | 2 | `DocumentSerializer.items.test.js:2`・`DocumentSerializer.compound.test.js:2` |
| 要件4・タスク33 | 先頭3行に責務の記述が無い `.js`（候補4） | 1（ほか `asset/sprite/` の2本は直さない案） | `test/shapes/PathSegmentKindRules.test.js`。全319ファイル中3件 |
| 要件4・タスク35が新しく拾ったもの | 経緯の言い方（確定） | 3 | `PathJoinRules.js:30`（「発注者の決定：直線」）・`VertexSnapRules.js:102`（「発注者の決定 2026-11-27」）・`CursorShapeRules.js:54`（「(7)欠番」） |
| 要件4・タスク35が新しく拾ったもの | 境目 | 1 | `PathSplitRules.js:51`（`12-575`・`A3-5556`。タスク31〜33の境目9と同じ箇所ではない） |
| 要件4・タスク31〜33 | 切れた参照（消えた資料・章節の番号への参照） | 0 | 3タスクとも該当なし |

* 要件4の合計：確定 11項目（タスク31の2・タスク32の3・タスク33の3項目・タスク35が新しく拾った3）・境目 10（タスク31の3・タスク32の4・タスク33の2・タスク35が新しく拾った1）・切れた参照 0。タスク31〜33の欄の数（確定 8・境目 9）はそのまま。
* 注：タスク30の「相違」9のうち候補2は84行の1つ。タスク31の欄には、見出しの文に「境目3件」とあり、`SelectionRules.js:4` を含めて3。候補6の `makeSpriteDataWithSource` の `@returns` は今は当てはまらない（0）。`js/shapes/PathJoinRules.js:30`・`js/shapes/VertexSnapRules.js:102` の「発注者の決定」と `js/core/CursorShapeRules.js:54` の「(7)欠番」は、タスク35が新しく拾った分（4章のタスク35の欄と6章の直しの一覧）で、タスク31〜33の欄には無いため、別の行で数えた。
* 境目の数え方の注：6章の「直しの一覧」「直さなくてよいもの」「目視確認」から「境目」と付いた項目を `grep` で全部拾った。タスク31〜33の境目9は、`AltKeyGuard.js:18`（`29-009`）・`SelectionRules.js:4`（`27-021`）・`Ellipse.js:700-701`・`CanvasStorage.js:15-16`（`15-127`）・`SpriteSerializer.js:18-20`・`main.js:1226-1227`・`main.js:3`・`DocumentSerializer.items.test.js:2`・`DocumentSerializer.compound.test.js:2`で、直しの一覧・直さなくてよいものの該当項と同じで、重ねて数えていない。タスク35で加わった境目は `PathSplitRules.js:51`（`12-575`・`A3-5556`、`CanvasStorage.js:15-16` の「検討する」と同じ種類）の1。要件4の数に入れなかった境目は、要件3・タスク30の資料3章69行・86行（2箇所。上の要件3の表の「相違」9には入っていない。「直さなくてよいもの」）と、要件1・タスク23の `EndpointSnapRules.js:58`（`12-242`）・`PathCornerRules.js:87`（`12-304`）（2箇所。直さなくてよいもの。目視確認の項で「境目」と書かれたもの）。
* 先頭に責務の記述が無い `.js` を1件（`test/shapes/PathSegmentKindRules.test.js`）とした理由：全 `.js` 319ファイルのうち先頭3行に責務の記述が無いのは3件で、残る2件は `asset/sprite/` の2本。これらはエディタが書き出した生成物で、手で書く責務の記述の対象でなく直さない案（4章のタスク33の欄の候補4）のため、直す対象の数には入れない。


### 直しの一覧
* 書き方：直す場所のファイルごとの小見出し。項目は `[番号・候補・タスク]` 直す場所（章・ファイルの関数・型と `ファイル:行`）／案／根拠。判定が `OK` 系以外の番号（4章で `不足`・`経緯`・`相違` のもの。`欠落`・探しても無い `記録なし` は0件）、要件3・4（タスク30〜33）で見つかった箇所、【すでに分かっている直しの候補】1〜6を含む。直す側の変更はコメント・資料のみ（ソースの処理は変えない）。
* 直す・直さなくてよいの線引きの規則（タスク35で決めた）：
  * 経緯の言い方（前の置き場・前の値との比較、決定の出所と日付、`検討する`・`将来`・`現状`・`必要が生じたら` の予定の言い方）は直す。
  * 「〜を足すときは…こと」の形で、書き手が守る条件を述べる文（憲法3章の「ファイルをまたぐ決まりは守る側のJSDocに書く」に当たる）は予定ではないので、直さなくてよい。
  * 資料（`PROJECT_ARCHITECTURE.md`）の `不足` で、足す語が個別のファイル名・件数・値で、資料の記載基準（ファイル単位の責務・値はソースに書く）と衝突するものは、直さなくてよい。それ以外の資料の `不足`・`相違` は直す。
* 資料の行番号は、判定を行った時点の `PROJECT_ARCHITECTURE.md`（111行）の行番号。ソースの行番号は、タスクの判定時のもの（今の `HEAD` で確かめたものは根拠に明記した）。

#### 1. `PROJECT_ARCHITECTURE.md`（1章）
* [12-008・A1-1070・タスク1・2・30（5章に記載）] 25行（構成図 `shapes/` の行）。案：「図形クラスだけが使う共通の関数（ShapeGeometry・ShapeDataValidation）」を「図形クラスなどが使う共通の関数」のように「だけ」を外す（または「`ShapeGeometry` は `core/RotationRules` も使う」と足す）。根拠：`ShapeGeometry` は `js/shapes/PathVertexRules.js:17`（`cubicBezierPoint`）・`js/core/RotationRules.js:8`（`applyAffineTransformToPoint`。52行が例外として別に書く）も import する。`ShapeDataValidation` は図形クラス5つだけが import する。
* [候補3・タスク30] 構成図（21〜46行）。案：`js/main.js`（入口）・`index.html`（エディタ本体の入口）・`sprite-check.html`（確認用ページの入口）の3行を足す。根拠：3つとも在る（`ls`・`git ls-files`）が構成図に無い。`js/main.js` は28・49・76行の文、`index.html` は72行にだけ現れ、`sprite-check.html` はどこにも現れない。
* [40-001・タスク1] 33行（`asset/sprite/`）。案：「ツールのアイコンのスプライトJSの置き場」に「本アプリ自身のUI用」を足す。根拠：`js/wiring/ToolIconWiring.js:5-6` が import する。33行は「本アプリの書き出しが作った生成物」とだけ書く。
* [16-001・A1-1196・16-003・タスク1・2] 34行（`test/`）。案：「`test/` は `js/` を import する（`test/ → js/` の一方向）。`index.html`・`js/` は `test/` を参照しない」と向きの両側を書く。根拠：資料は「index.html・js/からは参照しない」の側だけ。`test/check/SpriteCheckInspector.test.js:7` などが `../../js/...` を import する。`js/`・`index.html`・`sprite-check.html` に `test/` を指すコードは0件。
* [A1-1176・タスク2] 27行（`wiring/`）。案：「DOMの購読・同期の配線」を「DOMの取得・購読の登録・同期の配線」にする。根拠：要旨の「取得」「購読の登録」が1章に無い。
* [A1-1189・タスク2] 27行・50行（`wiring/`）。案：「注入された関数へ渡すだけ」の側に「（`core/` の状態の切り替え・照会・購読のメソッドを呼ぶ）」を足す。根拠：27行の「注入された関数」は core/ の状態のメソッドとは書かず、50行の「注入された部品」は `DragTracker` を生成する話の続きで core/ の状態とは書かない。
* [A1-1115・タスク2] 29行（`io/`）。案：「保存先（IndexedDB）とファイルの読み書き（読み取り・ダウンロード）」のように語を足す。根拠：要旨の「IndexedDBへの読み書き」「ファイルの読み取りとダウンロード」のうち IndexedDB・ダウンロードの語が1章に無い。保存先が `CanvasStorage` などに当たるかも書かれていない。
* [14-070・タスク2] 51行（`core/` は `io/`・`edit/`・… を import しない）。案：括弧書きで「（`VectorModel` は `StylePanelRules` を知らない）」を足す。根拠：要旨の括弧書きが51行に無い。core→edit の import は0で、本体の文は成り立つ。
* [A1-1164・タスク2] 61行（`edit/` の注入）。案：「`VectorModel`・`HistoryManager` は注入で受け取る」に「（`editRecorder` を受け取るものもある）」を足す。根拠：要旨の `EditRecorder`（`js/core/InputTracker.js:49` の typedef 名）が61行に無い。`js/edit/` のコンストラクタは `historyManager` を受け取るものと `editRecorder`（`beginEdit`・`commitEdit` だけを使う。`js/edit/ShapeAlignEditor.js:29`）を受け取るものが混ざる。
* [62-024・タスク4] 61行（`edit/→core/` の17ファイル）。案：「17ファイルだけ」の説明に、`GroupEditor`・`ShapeOrderEditor` が `core/` の規則を import する側にある旨を足す（または17ファイルの名前を挙げる）。根拠：個別の名前が資料に無く、`GroupEditor.js:5〜10`・`ShapeOrderEditor.js:6〜8` の import 文が根拠で、コメントに名指しは無い（`GroupEditor.js:3` は `core/` の規則に委ねる旨を名指しせずに書く）。
* [A1-1229・タスク2] 64行（規則どうしの import）。案：「使われる側が使う側を import しない一方向」の次に、理由「式・表・定義を1か所に保ち写さないため」を足す。根拠：一般形の記述はソースにも無く、個別の関数のコメントだけにある（`js/core/ScaleHandleRules.js:322`・`js/core/RotationRules.js:169`・`js/core/ReferencePointRules.js:2`）。
* [タスク2・30（5章に記載）] 57行（`check/` の import）。案：「（利用者が選んだ JS を実行時に動的 import する点を除く）」を足す。根拠：静的 import は資料のとおり（`js/check/SpriteCheckInspector.js:5`・`SpriteCheckPage.js:5-6`）だが、`js/check/SpriteCheckPage.js:173` の `await import(url)` が利用者の選んだ JS を Blob URL で動的 import する（`:3`「選んだJSはこのページで実行される」）。
* [タスク30（5章に記載）] 58行「本線の列から外れる import は次の3種だけ。」。案：「本線の列から外れる import のうち、上に書いたもの以外は次の3種だけ。」のように直すか、「だけ」を外す。根拠：`main.js` から `core/`・`palette/`・`wiring/` への import（49行が別に書く）、`wiring/` から `core/`・`edit/`・`palette/`・`asset/sprite/` への import（50行が別に書く）、`check/ → io/`（57行が別に書く）が、文字どおりには3種に入らない。
* [タスク30（5章に記載）] 63行（`core/` 内の import の向きは次だけ）。案：63行に「状態を持つクラスが `InputModes` を import する向き」を足すか、「だけ」を外して64行へまとめる。根拠：`js/core/InputTracker.js`・`js/core/KeyboardShortcuts.js` → `InputModes.js` の向きが63行の列挙に無い（規則が `InputModes` を import する向きは64行にある）。

#### 2. `PROJECT_ARCHITECTURE.md`（2章）
* [A2-562・タスク3] 74行（スプライトデータ形式の識別子とその版 → `SpriteSerializer.js` だけ）。案：資料に足すより持ち主のコメントに足すほうが記載基準に合う（`js/io/CodeExporter.js` の項を参照）。資料に足す場合は「（書き出した JS はゲームが `import` して描く）」。
* [タスク30（5章に記載）] 76行（再描画・UI同期のきっかけ）「`js/main.js` の `renderCurrentState` と各 `sync*` 関数・`applyMode`・`applyShapeType` だけ」。案：「（`js/wiring/` の各配線が担当の表示を同期する購読を除く）」を足すか、「だけ」を外す。根拠：`js/wiring/DisplayWiring.js:68-92`（`#sync*` を `onChange` で呼ぶ）・`js/wiring/ItemListWiring.js:168`・`:531`（`model.onChange` → `#requestSync`）・`js/wiring/MenuBarWiring.js:100`（`canvasFileOperations.onChange` で `menuBar.render`）。

#### 3. `PROJECT_ARCHITECTURE.md`（3章）
* [候補2・タスク30（5章に記載）・タスク19の確認] 84行（複数のファイルに書き足す手順）。案(A)（変更が少ない）：「その種類の一覧・表を持つファイルのコメント（先頭・JSDoc・HTML のコメント）にある」とし、図形種別 → `js/core/ShapeFactory.js` 先頭、作業データの版 → `js/io/DocumentSerializer.js` の `MIGRATIONS`、描画要素の `kind` → `js/io/SpriteSerializer.js` の対応表、オプションバーのまとまり・右のパネル → `index.html` のコメント、と挙げる（資料1行の変更）。ただし `PROJECT_CONSTITUTION.md` 3章の同じ文（「…一覧・表を持つファイルの先頭のコメントに書く」）と食い違うので、憲法の同じ文の直しが要る（4. 参照）。案(B)：コメントの位置を先頭に合わせる（`DocumentSerializer.js`・`SpriteSerializer.js` の先頭へ文を移し、`index.html` に先頭のコメントを新設して2つの手順を移し、`js/main.js:646`・`js/palette/SidePanelColumn.js:38` の指し先を直す。4ファイル以上）。根拠：先頭のコメントにある手順は `js/core/ShapeFactory.js:11` だけ。ほかは `js/io/DocumentSerializer.js:187`（`MIGRATIONS` の JSDoc。今も当てはまると確認）・`js/io/SpriteSerializer.js:285-286`（対応表の JSDoc）・`index.html:486-488`（CSS のコメント）・`index.html:1083`（HTML のコメント）。
* [タスク30（5章に記載）] 87行（自動テストの命名）「`<対象モジュール名>[.<観点>].test.js`」。案：「`<対象モジュール名または機能の名前>[.<観点>].test.js`」のように直す（ファイル名の変更はテストの名前を変えるので避ける）。根拠：`js/` の同じフォルダに同名のファイルが無い11ファイル：`test/core/EditableHit.test.js`・`test/edit/CompoundPath.flow.test.js`・`CompoundStyle.test.js`・`EditableTargets.move.test.js`・`EditableTargets.removal.test.js`・`EditableTargets.style.test.js`・`FolderDragTargetCopy.flow.test.js`・`InsertTarget.flow.test.js`・`VisibilityAndLock.flow.test.js`・`test/io/SpriteRoundTrip.test.js`・`test/shapes/OutlineMethods.test.js`。
* [15-056・15-140・タスク6] 91行「判定・通知・手順を変えたら、テストも直す」。案：「判定・通知・手順・契約・規則」と足す。根拠：「契約」「規則」の語も言い換えも無い。
* [16-016・タスク6] 86行の末尾か89行。案：「`node --test` はファイルごとに別のプロセスで動くため、`globalThis` への仮の値は他のテストに影響しない」の1文を足す。根拠：86行は「ファイルごとに別のプロセスで動く」を書くが、帰結が86行にも89行にも無い（89行は「代入しない」とだけ書く）。
* [16-018・タスク6] 90行（`console.warn` へ直接代入する3ファイル）。案：「テスト終了時に自動で戻る」旨を足す。根拠：`t.mock.method(console, 'warn', () => {})` と3ファイルは書かれているが、戻る旨が無い（要旨の「各テストで」は元の資料の誤りで、03の5章に記録済み）。
* [タスク30（5章に記載）] 92行（テストを置かないもの）「描画・配線（DOM・Canvas・`indexedDB` に依存するもの。…）にはテストを置かない」。案：「（偽の `ctx`・偽の要素で確かめられる範囲は除く）」を足すか、「テストを置かないもの」を `js/main.js`・`js/wiring/`・`InputTracker`・`CanvasManager` の名指しにする。根拠：偽の `ctx`・偽の要素で確かめるテストがある：`test/core/CompoundPathRenderer.test.js`・`test/core/ThumbnailRenderer.test.js`・`test/palette/CanvasPalette.test.js`（`globalThis` へ `document` の仮の値を置く）。置かないのは `js/main.js`・`js/wiring/`・`InputTracker`・`CanvasManager`（テストが無い）。
* [A1-835・タスク5] 93行付近（やらないこと）。案：「`node_modules` を置かない」旨を足す。根拠：`node_modules` の語が資料に無い（`grep node_modules` 0件）。`package.json`・ビルドツールを導入しないことは86・93行にある。
* [A1-836・タスク5] 93行（テストの自動実行のやらないこと）。案：「テストの自動実行（保存時・コミット時のフック・CI）」のように「保存時・コミット時」の別を足す。根拠：要旨の別が93行に無い（104行に案内はある）。
* [候補5・タスク30・タスク5] 108行（オプションバーの選択の件数の表示）。案：資料108行を消す（ソースに置き場がある）か、`js/palette/OptionBarStyleGroup.js:61` の文を消して資料に一本化する。根拠：`OptionBarStyleGroup.js:61`「オプションバーに「選択中：n個」「次に描く図形」の表示は無い。」と重なる（資料にだけある部分は「選択の有無はキャンバス上のハンドルで見分ける」）。105・106・107・109・110行（グラデーション・レイヤー・線の位置・性能・エンジン側の資料）はソースのコメントに同じ事実の文が無い（タスク35で `OptionBarStyleGroup.js:61`・`ShapeStyleEditor.js:53` を開いて確認。`ShapeStyleEditor.js:53` は「持たないもの：直前に使った値の保存…」で、今の資料の項目とは重ならない）。`A1-822`・`A1-831` の重なりの指摘は、108行に当たる。
* [候補5・タスク30] 111行（オプションバー全体を配線するクラス（まとまりごとの UI 部品を `js/main.js` が配線する））。案：括弧の中を消して「オプションバー全体を配線するクラス。」にする。根拠：`index.html:486-488`・`js/main.js:643-644`・`:646` に「まとまりごとの UI 部品を `main.js` が配線する」が重なる（「全体を配線するクラスは無い」の部分は資料にだけある）。
* [タスク30（5章に記載）] 96行（エンジンとの約束）。案：資料96行は、エンジン側（下の「リポジトリ外」の項）を直したうえで今のままでよい。

#### 4. `PROJECT_CONSTITUTION.md`（変更には発注者の承諾が要る）
* [候補2] 3章「決まりと手順はソースに書く」の「複数のファイルに書き足す手順は、その種類の一覧・表を持つファイルの先頭のコメントに書く」。案：資料84行を案(A)で直す場合は、同じ文を「…のコメント」（先頭に限らない）に直す。案(B)を採るなら憲法は直さない。根拠：上の資料3章84行の項。

#### 5. リポジトリ外：`D:\ozlab\ozengine-web\oz\ENGINE_API.md`
* [タスク30（5章に記載）] 726行。案：「形式の置き場は OZ Vector Editor のリポジトリの `PROJECT_ARCHITECTURE.md` 2章「スプライト（書き出し形式）」にだけ書かれている」を、「`js/io/SpriteSerializer.js`・`js/io/CodeExporter.js` が正」に直す。根拠：今の `PROJECT_ARCHITECTURE.md` の2章は「責務の持ち主」で、その節は無い（切れた参照）。このリポジトリの Interrupt の範囲外（エンジン側の直し）。

#### 6. `js/core/`（コメント）
* **`js/core/AltKeyGuard.js`**
  * [29-009・タスク7・31（境目）] クラスJSDoc `:18`「DOMの購読を含む小さな部品としてcore/に分けた（CanvasCursorTrackerと同じ理由）」。案：「DOMの購読を含む小さな部品なので`core/`の独立したクラスにしてある（`CanvasCursorTracker`と同じ理由）」。根拠：過去形の「分けた」。前の置き場の名前は出さず理由が主なので境目。
* **`js/core/CompoundPathRenderer.js`**
  * [70-015・タスク7] `:3-4`。案：`CanvasManager` が呼ぶ向きの側に加え、`core/` 内で処理（`InputTracker` など）が規則・レンダラーを import する向きを足す。根拠：`:3-4` は `CanvasManager` から分けた理由と「`CanvasManager` が呼ぶ向き」まで。
* **`js/core/CursorShapeRules.js`**
  * [35-044・タスク7] `:35`。案：「（`PointHitRules` と同じ形）」を足す。根拠：`:11` の `PointHitRules` は型の正本の参照で、置き方が同じとは書いていない。
  * [35-035・タスク7] `CursorShapeInput` の JSDoc（`:17-19`）。案：「値で受けると、呼ばれない場面でも…の評価が起きる」に、`InputTracker` の生成時に `#updateCursor` が `isPickingShape()` を呼ぶこと（`js/main.js:177`）を足す。根拠：要旨の「`main.js` の生成順の制約と食い違う」が書かれていない（記録は別の話として書かなかった）。
  * [本体が控えた点・タスク7（要件4の確認推奨）] `resolveCursorShape` の JSDoc `:54`「(7)欠番（図形ごとのハンドルの枝は消した）」。案：前の形との比較なので、「(7)は無い（番号は(8)以降の参照のため据え置く）」のように今の形だけにするか、番号を詰め直す（詰め直すときは `(8)` 以降を指す参照を `js/core/CursorShapeRules.js` 内で確かめる）。根拠：今の `HEAD` の `:54` に今もある（`grep -rn "欠番" js` で `js/` 内の該当はここ1件）。
* **`js/core/DisplayState.js`**
  * [20-005・タスク7] `isFloatWindowsVisible`（`:78-81`）の JSDoc。案：用途（`js/wiring/DisplayWiring.js:187`・`js/wiring/ItemListWiring.js:192` が使う）を書く。根拠：`isOutline`（`:70`）には「`InputTracker` へ注入する照会に使い…」があるが、`isFloatWindowsVisible` に用途が無い。要旨の「`isFloatWindowsVisible` も `InputTracker` へ注入する照会」は実コードと合わない可能性があり（使い手は `wiring/`）、表の要旨の誤りかもしれない。
* **`js/core/GridSpacingRules.js`**
  * [21-010・タスク4] 先頭 `:1-4`。案：「間隔の規則を二重に書かない」「ズームで繰り上がるとグリッド・定規・ステータスバーが同時に変わる」を足す。根拠：`:2-3` は「共有」、`:9`・`:29` は繰り上げまで。
  * [21-012・タスク7] 先頭 `:3-4`。案：使い手の名前（`RulerRenderer`・`DisplayWiring`）を足す。根拠：`grep -n "RulerRenderer\|DisplayWiring" js/core/GridSpacingRules.js` 0件。
* **`js/core/GroupCollapseRules.js`**
  * [59-012・候補1・タスク4] `restoreCollapsed`（`:142-149`）の JSDoc。案：「今の折りたたみを保つ判定は本関数の1か所」を足す。根拠：JSDoc は「今あるフォルダは今の折りたたみ、無ければ記録に含まれるときだけ閉じる」まで。呼び元 `js/edit/SnapshotAdapter.js:80` にだけある。今も当てはまる。
* **`js/core/GroupSelectionRules.js`**
  * [58-008・タスク4] `resolveSelectedGroupIds` の JSDoc（`:28-35`）。案：「不変条件の唯一の定義箇所」であることと、`VectorModel` の `#applyState` が毎回通すことを足す（`#applyState` 側の文は `js/core/VectorModel.js:1373`・`:1378` にある）。根拠：JSDoc は不変条件の条件(1)〜(3)だけ。
  * [58-029・タスク8] 同 `:28-40`。案：`selectedIds` が隠れている・ロックされているものも含めた選択である旨を足す。根拠：`resolveSelectedUnitIds`（`:90`）には同じ文があるが、`resolveSelectedGroupIds` の JSDoc の `:37` は「変わった後の図形の選択」だけ。
* **`js/core/GroupTreeRules.js`**
  * [57-005・A1-1037・タスク3（5章に記載）] `itemIdOf` の JSDoc（`:11`）「種類で分ける唯一の箇所」。案：「種類（`kind`）で分けて id を返す関数」などの文に直す（`:15` の「`itemIdOf` を定義するのは `GroupTreeRules` だけ」は成り立つので残す）。根拠：種類で id を分ける式がほかにもある：`js/core/VectorModel.js:1017`（`item.kind === ITEM_KIND.GROUP ? item.id : item.shape.id`。`:11` で `itemIdOf` を import している）・`js/core/ItemAttributeRules.js:141`（`applyItemRename` 内。`:127` に自前で探す理由あり）・`js/core/GroupSelectionRules.js:72〜77`（`collectShapeIdsByGroup` 内）。3か所を `itemIdOf` に置き換える案もあるが、ソースの処理の変更なので Interrupt（資料とコメントだけ）の範囲外。
  * [57-028・タスク8] 先頭 `:3`（置き場所の理由）。案：「状態を持つクラス（`VectorModel`）が計算の規則まで抱えない」理由を足す。根拠：`VectorModel` に持たせると `edit/` が同じ計算を使えない等の理由はあるが、状態を持つクラスであることを理由にする部分が無い。
* **`js/core/InputTracker.js`**
  * [A3-134・タスク9] `InputAssist` の `isPickingShape` の項目（`:150-153`）。案：選択モード以外から待ち受けを始めるとき `ensureSelectMode` の `setMode` が `'default'` へ変える旨を足す。根拠：`setMode` がカーソルを再評価するまでは書かれているが、`'default'` へ変わる旨と `ensureSelectMode` の名が無い（`ensureSelectMode` は `finishLineDrawing` の JSDoc `:848` にだけある）。
  * [A3-2241・タスク9] クラスの JSDoc `:252`。案：「選択集合の中の図形・フォルダの本体を押したときだけ」とフォルダを足す。根拠：`:252` は「選択集合の中の図形の本体」でフォルダの語が無い（選択集合がフォルダを含むことは `:164`・`:730` から読める）。
  * [A3-077・タスク9] `selectAll`（`:799-804`）の JSDoc と選択の反転（`js/main.js` の `performInvertSelection`）。案：全選択・選択の反転も範囲選択（`#commitMarquee` `:1917`）と同じく複合パスを見ず図形ごとに判定する旨を足す。根拠：「複合パスは見ず、図形ごとに判定する」は `:1917` の1件のみ（`grep -rn "複合パスは見ず|図形ごとに判定" js`）。
  * [A2-1027・候補1・タスク27] 範囲選択・全選択・クリック・選択の反転の4操作の記述（`:799-800`・`:1916`・`:2098`・`js/main.js:995`）。案：4操作がどれも「変えられる図形だけを対象にする」旨を、持ち主（`VectorModel` の `getEditableShapes` を使う側）の1か所にまとめて書くか、各操作の JSDoc からその1か所を指す。根拠：各操作の文は別々の場所にあり、まとめた文は無い。範囲選択単体の文は `InputTracker.js:1916` にある（記録の「範囲選択の JSDoc に言葉では無い」は今の `HEAD` では当てはまらない）。
  * [A3-4700・候補1・タスク26] キー・カーソルの項。案：「行のドラッグ中の `Space` はカーソルの形だけが変わる」を足す（または `js/wiring/ItemListRowDrag.js` のクラスの JSDoc。当該の項を参照）。根拠：`InputTracker.js:290`・`:692` は行のドラッグを知らないこと・中断の照会のみ。
* **`js/core/InsertTargetRules.js`**
  * [A2-1075・03-051・54-021・タスク3] `resolveNextInsertTarget`（`:74-78`）の JSDoc。案：描き込む先の決まり方が `resolveNextInsertTarget` の1か所（唯一の定義箇所）であること、および `VectorModel` は規則を知らず持ち主であるだけで、決まり方を唯一の定義箇所にするため状態を持たない関数として置いた旨を足す。根拠：`VectorModel.js:101-102` は持ち主・委譲の文で、決まり方の限定は無い（`:4` の「このファイルに置く」は貼り付け・複製の入る場所の理由で別の事実）。
  * [54-012・タスク4] `:2`・`:75`・`:113`（`resolveRowInsertTarget`）。案：まとまりの一番上から決めるのも同じ関数（`resolveRowInsertTarget`。`:101`）を通ること、行から描き込む先を決める規則を二重に書かないことを足す。
* **`js/core/ItemAttributeRules.js`**
  * [47-009・A2-069・タスク3] `resolveItems` の JSDoc（`:72〜79`）と先頭 `:2`。案：「名前を整える・自動の名前の番号の数え方は `resolveItems` の1か所」と、`countName`・`labelOf` が非公開関数である旨を足す。根拠：`:2`・`:72〜79` に「1か所」「ここだけ」「唯一」またはその言い換えが無い。
* **`js/core/ItemStateRules.js`**
  * [47-042・タスク10] `listItemStates`（`:35-37`）の JSDoc。案：用途に「選択」と、書き出しの `elements`・`bounds` を足す（`js/core/VectorModel.js:283` に同じ文の完全な形がある）。根拠：`:35-37` は「描画・当たり判定・変更・端点への吸い付き・書き出し・一覧の見た目」まで。
  * [A1-1257・タスク3] 先頭・`listItemStates`。案：「`ItemStateEditor` 以外の `edit/` の編集操作は表示・ロックの規則を知らない（`VectorModel` の照会で変えられる図形を得る）」の全体の一文を足す。根拠：`js/edit/` で `ItemStateRules` を import するのは `ItemStateEditor.js:5` だけ。近い記述は個別（`js/edit/ItemStateEditor.js:12`「`edit/` 内の例外」・`PathSplitEditor.js:3`・`ShapeOrderEditor.js:16`・`EndpointSnapper.js:42`・`NudgeEditor.js:21`・`PathJoiner.js:27`）にある。`ItemStateEditor.js:12` の文を全体の趣旨と読んでよいかは目視確認を推奨。
* **`js/core/ItemTreeRules.js`**
  * [A1-1047・タスク10] 先頭 `:4`。案：判定を `wiring/`・`palette/`・`main.js` へ持ち込まない理由、名前の規則を `VectorModel` と `io/` で二重に持たない理由を足す。根拠：`:4` は `VectorModel` に持たせない・`io/`・`edit/` が同じ計算を使う理由だけ。`wiring/`・`palette/` の理由は `ItemListRules.js:4`・`ItemRowRules.js:4` にあるが `main.js` は無い。記録の「書かなかった（理由：置く理由で `ItemTreeRules.js:4` にある）」は理由が成り立たない。
* **`js/core/ListDragRules.js`**
  * [A1-925・タスク11] `resolveDropPlace`（`:84-85`）。案：「折りたたんだフォルダが自動で開くことは無い」と「折りたたんだ」を書く。根拠：`:85` は「ドラッグで重ねている間にフォルダが自動で開くこと」と書き、「折りたたんだ」が無い。
* **`js/core/MenuBarRules.js`・`js/core/MenuItemRules.js`**
  * [73-010・74-013・タスク11] `MenuBarRules.js:4`・`MenuItemRules.js:4`（`isCanvasManageLocked`）。案：理由の本体（`SidePanelLayoutRules.js:4`）の参照に加え、「`palette/` は判定を持たない部品（何も import しない）で、判定の置き場所はここ以外に無い」を足す。根拠：書いた先は参照の1文のみ。
  * [A3-6151・タスク11] `MenuItemRules.js:98`。案：「ボタンを持たずメニューの項目だけで行う」に、「`index.html` にボタン、`main.js` にボタンの配線と同期関数、`CanvasPalette` にそのボタンの配線は無い」を足す。根拠：`:98` は「ボタンを持たず…」まで。
  * [A3-6117・タスク4] `resolveMenuItemStates`（`:176-183`）の JSDoc。案：押せる/押せない・✓の判定は `resolveMenuItemStates(facts)` の1か所である旨を足す。根拠：`:97`「項目・区切りの並びはこの1か所」は並びの文。
* **`js/core/NudgeTargetRules.js`**
  * [41-015・タスク11] 先頭 `:4`。案：「`InputTracker` は矢印キーの経路に関わらない」を足す。根拠：`InputTracker.js` に `Arrow|nudge|Nudge` は0件でどこにも書かれていない。「`main.js` は判定を持たない」は `js/main.js:696-697` にある。
* **`js/core/PointHitRules.js`**
  * [18-022・タスク11・31（経緯・確定）] `:102`「入力状態・カーソル・ホバーは`InputTracker`に残り、この規則だけをここに分けている」。案：「入力状態・カーソル・ホバーは`InputTracker`が持ち、この規則はここに置く」。根拠：前の置き場の名前を出して比べる言い方。事実（`node --test` で確かめるため・`InputTracker` は `DragTracker`・DOM に依存する）は `:102-103` にある。
* **`js/core/RotationRules.js`**
  * [A3-4046・タスク4] `toRotationTransform`（`:208-218`）の JSDoc。案：「回転の変換を組み立てる唯一の箇所」を足す。根拠：式と戻り値だけ。「式を写さず呼ぶ」は呼ぶ側（`js/edit/TransformInputRules.js:3`・`js/core/InputTracker.js:1806`）にある。
  * [A1-889・タスク12] `:259`（「図形ごとの今の角度の表示は無い」）。案：「保存も無い」旨を足す。根拠：`REFERENCE_POINT` `:11` の「9か所だけ・印をキャンバスに出さない」・`TransformInputSettings.js:16-19`・`ScaleHandleRules.js:268` に基準点・鍵の保存が無い旨はあるが、図形ごとの今の角度の保存が無い旨はどこにも無い。
* **`js/core/ScaleHandleRules.js`**
  * [A3-4028・タスク4] `:93`・`:109`。案：外枠の角・中心の求め方を使う側の3関数（`collectScaleFrame`・`computeBoundsScale`・`resolveReferencePointPosition`）と、式を写さない旨を足す。根拠：`:93`・`:109` は「唯一の求め方」までで、使う側と「式を写さない」の文が無い。
* **`js/core/SelectionRules.js`**
  * [27-021・タスク12・31（境目）] 先頭 `:4`「…の複数から使うため独立させ、規則を`node --test`で確かめる」。案：「独立したファイルに置き」と直し、あわせて括弧の対比（`PointHitRules` は `InputTracker` だけ、`ToolRules` は `main.js` だけが使う）を足す。根拠：`:3-4` に `PointHitRules`・`ToolRules` の語が0件。「独立させ」は理由（複数から使う）が主で前の形は出さないが、直すときに合わせる。
* **`js/core/ShapeFactory.js`**
  * [10-009・タスク4] `:2`・`:49`・`:75`。案：「他モジュールは種別一覧を自前で列挙しない」を足す。根拠：`:25` は `ToolRules` の `TOOL_IDS` 1つだけの話。
* **`js/core/StatusReadoutRules.js`**
  * [26-013・タスク4] `:3`。案：数字の形の正本が1か所で、位置・幅・高さの欄とステータスバーの座標・大きさが同じ形になることを足す。根拠：`:3` は位置の欄も使う旨だけ。`js/edit/PositionInputRules.js:25`・`TransformInputRules.js:79` は各欄の動きの文。
* **`js/core/UnitSnapRules.js`**
  * [30-006・タスク4] 先頭 `:1-4`・`:34-35`。案：「単位の値（1・10）は `UnitSnapRules` に書かない（`UnitSnapSettings.js:17` が唯一の定義箇所）」を足す。根拠：`UnitSnapSettings.js:17`「単位の値の唯一の定義箇所」はあるが、`UnitSnapRules` 側に書かない旨が無い。
  * [30-021・タスク13] 先頭 `:4`。案：「丸める箇所の一覧・`Ctrl` を見る時点・吸い付き（結合する・だけ）との優先は `InputTracker` の節にある」の所在の案内を足す（要旨の文は案内）。根拠：同じ事実は `js/core/InputTracker.js:254-255`・`:207`・`:236`・`:263` にあるが、`UnitSnapRules.js` 先頭には無い。案内は不要として `OK（場所違い）` と読み替える選択もある。
  * [A1-848・タスク13] `resolveUnitSnapStep`（`:32-33`）・`UnitSnapSettings.js`。案：「スナップを切り替える専用のキーは無い」を足す。根拠：`UnitSnapRules.js:3`・`:32` のどちらにも無い（有るのは「一時無効にする修飾キーは `Ctrl` だけ」まで）。
* **`js/core/VectorModel.js`**
  * [06-145・タスク3] `:3`・`:190〜196`。案：「`InputTracker` は頂点の選択の状態を持たない」を足す。根拠：`:3`・`:545`・`:569` は持ち主が `VectorModel` である事実だけ。`InputTracker.js:232〜234`・`:1980` は「次の状態の決定・判定を規則へ渡す」までで、状態を持たない旨は無い。
  * [03-025・タスク14] `getSelectedGroupIds`（`:447-450`）の JSDoc。案：変えられない図形の中のフォルダを含む全体を答える旨を足す（`getItems`:264・`getShapes`:271・`getSelectedIds`:517・`isSelected`:527 にある形に合わせる）。根拠：「明示して選んだフォルダだけ」のみ。
  * [A2-087・タスク14] `getItems`（`:263`）の JSDoc。案：用途に「並べ替え」を足す。根拠：`getShapes`:274 には全要素がある。
  * [A2-090・タスク14] `getEditableSelectedShapes`（`:301`）の JSDoc。案：一覧から許される操作（並べ替え・まとめる/解除・名前の変更・コピー・複製）を足す。根拠：`:301` はできない操作の列挙だけ。
  * [A3-650・タスク14] `addShapesWithNewIds`（`:1074`）。案：「入る場所は変えない」を「表示・ロックの状態は変えない」に直し、(5)（`:1069`）の描き込む先の更新と区別する（「描き込む先は変えない」ではない）。根拠：`:1074` は表示・ロックの状態を変えない意味にも読め、(5)は描き込む先を規則で更新すると書く。要旨の括弧「描き込む先は変えない」に当たるとは言い切れない。
* **`js/core/VertexDragRules.js`**
  * [68-012・タスク13・31（経緯・確定）] 先頭 `:4`「座標の組み立てを`InputTracker`から切り出し、…」。案：「座標の組み立ては`InputTracker`から呼ばれる。押した点だけが吸い付きほかの選んだ点は同じ量だけ動くことを`node --test`で確かめる。」に直し、あわせて「`InputTracker` はテストを置かない方針のため」を足す。根拠：「切り出し」は前の置き場の名前を出す経緯。要旨の「テストを置かない方針のため」の部分が先頭に無い。
  * [A3-122・タスク13] `buildVertexDragUpdates`（`:28-30`）。案：「頂点を1つだけ選んだときの結果を完全に同じにする」要点を足す。根拠：`:28-30` は「アンカー自身には`target`の座標をそのまま入れる…要点」まで。
* **`js/core/VertexEditRules.js`**
  * [A1-854・タスク13] `resolveDeleteRoute`（`:22`）。案：「`main.js` に操作モードの判定を足さない」「メニューの『削除』の押せる/押せないの判定は `main.js` に無い」を足す。根拠：`:22` は照会の持ち主（`InputTracker.canDeleteSelectionOrVertices()`）まで。`main.js` について書いてあるのは `resolveDoubleClickInsertTarget` `:35-36` の「`main.js` は判定を持たない」（点を足す判定）だけ。
* **`js/core/ViewTransform.js`**
  * [A2-1020・タスク3] クラスの JSDoc（`:7〜17`）と先頭 `:1〜4`。案：「ビュー変換は図形データに含まれず表示専用」「パン・ズームで図形データは書き換わらない」を足す。根拠：`:12` の「ワールド座標」と `:2` の「保持する」はあるが、この2点が無い（`js/core/DisplayState.js:3` に「表示専用の状態。ViewTransform と同じ位置づけ」があるが `ViewTransform` 側に無い）。

#### 7. `js/shapes/`（コメント）
* **図形クラスの `isFillable`：`js/shapes/Rect.js:53-56`・`Line.js:45-48`・`Curve.js:56-59`・`Ellipse.js:98-100`・`Path.js:211-214`**
  * [12-586・候補1・タスク4] 各 `isFillable` の JSDoc。案：「塗れるかの規則は図形クラスの `isFillable()` だけに置き、ほかの場所では書かない」を足す（5クラスにそろえる。または持ち主を1か所に決めて他から指す）。根拠：各 JSDoc は各形が塗れるかだけ。読む側に近い文は `js/core/CompoundPathRules.js:3`・`js/core/PointHitRules.js:57`・`js/edit/StylePanelRules.js:131`。今も当てはまる。
* **`js/shapes/Ellipse.js`**
  * [タスク31（境目）] `toJSON` の JSDoc `:700-701`「（現状は`type`から一意に決まる固定値のため。／弧の角度編集を実装する際に保存対象へ加え、作業データ形式の版番号を上げること）」。案：「`startAngle`/`endAngle`は`type`から一意に決まる固定値のため出力しない。出力する図形にするときは、保存対象へ加え、作業データ形式の版番号を上げること」（約束の中身は変えない）。根拠：「現状は」「実装する際に」が予定の言い方に読める。
* **`js/shapes/PathJoinRules.js`**
  * [A3-1174・A3-1190・タスク24] `assembleOpenPath`（`:367`）の JSDoc。案：「曲がり方を持つ区間」に「今の曲線も同じ」を足し、結合後に頂点を動かしたときのふるまいは2章 path にある旨（資料の章でなく `Path` のコメントの指し先）を一言足す。根拠：`:367` は「曲がり方を持つ区間」としか書かず、今の曲線の名指しも、結合後のふるまいへの参照も無い。
  * [タスク35の追加検索（要件4）] `:30`「結合（ボタン・`J`）で間を埋める区間の種類（発注者の決定：直線）」。案：「（発注者の決定：直線）」を「（直線）」にする。根拠：決定の出所の参照（`index.html:39`・`NudgeEditor.js:14` と同じ種類）。`grep -rn "発注者の決定" js index.html` で今の `HEAD` に1件確認（タスク31の `js/shapes/` の式 `決定` の件数に入っていなかった）。
* **`js/shapes/PathSegmentKindRules.js`**
  * [A1-877・タスク24] `planSegmentKindSwitch`（`:227`）の JSDoc。案：「持たない」の列挙に、曲線の方向のハンドル（引っ張る点の表示を含む）を足す。根拠：`:227` は区間を直接指す入力・引っ張る点を動かす入力・引きながらの切り替えを持たない、までで、ハンドルの表示の無さに触れない（`js/shapes/Path.js:149` は「引っ張る点は頂点ではない（ハンドルにならない）」まで）。
* **`js/shapes/PathSplitRules.js`**
  * [A1-935・タスク24] `planSplitAtVertices`（`:233`）。案：「切れる点を持たないのは、直線・今の曲線・点2つのパス」に理由「今の曲線の制御点は線の上に無い」を足す。根拠：理由の文は `js/shapes/PathVertexRules.js:136`「制御点1は線の上に無いので `null`」にだけある。
  * [A3-5530・タスク24] `planSegmentDeletion`（`:259`）。案：「入っていたフォルダはこの関数の外で扱う」を「入っていたフォルダは空になっても残る（`VectorModel` の削除が担う）」に直す。根拠：「空になっても残す」は `js/core/VectorModel.js:956-961` にだけある。
  * [12-575・A3-5556・タスク24・35（境目）] `collectEntries` の JSDoc `:50-51` 末尾「4つ目が要るときに括り直しを検討する。」。案：この一文を消し、「3か所で違うため括らない」で止める。根拠：「検討する」は書き手が守る条件でなく将来の検討の予定の言い方（`js/io/CanvasStorage.js:15-16` の「検討する」と同じ種類）。「3つ目の写しで、承知のうえで残している」「3か所で違うため括らない」「写しが判定の食い違いを生まない」は今の判断で残る。今の `HEAD` の `:51` 末尾に今もある。
* **`js/shapes/ShapeGeometry.js`**
  * [12-050・タスク25] `:4`。案：「当たり判定・範囲選択・描画」に「検証」を足す（「式を変えると複数の図形クラスの当たり判定・範囲選択・描画・検証が同時に変わるため、変えるときは `test/shapes/` の全テストを確かめる」）。根拠：「検証」の側は `js/shapes/ShapeDataValidation.js:57-58` にだけある。
* **`js/shapes/VertexSnapRules.js`**
  * [本体が控えた点・タスク25] `isVertexSnapDrawEndShapeType` の JSDoc `:102`「（発注者の決定 2026-11-27）」。案：括弧を消す（「`'rect'`だけ真。円・弧の2つ目の点は外接する四角の角に当たり、頂点に合わせても円がその頂点を通らないため吸い付かせない。」で理由は残る）。根拠：決定の出所と日付の参照。今の `HEAD` の `:102` に今もある。

#### 8. `js/io/`（コメント）
* **`js/io/CanvasStorage.js`**
  * [15-127・タスク19・32（境目）] `DATABASE_CONFIG` の JSDoc `:15-16`「（版を上げる際は、自タブの接続を閉じる処理の追加を検討する）」。案：「`onversionchange`は扱わない（他のタブが古い版で開いていても、自タブの接続は閉じない）。版を上げるときは、自タブの接続を閉じる処理を足すこと。」（または「版を上げる際は自タブの接続を閉じる処理が要る」）。根拠：「検討する」が予定の言い方。`:10`（「現時点は版1のみ」）・`:216`（「現時点は版1のストア作成のみ」）は現状の事実で、経緯・予定ではない。
* **`js/io/CodeExporter.js`**
  * [A2-562・タスク3] 先頭 `:2`（責務：スプライトJS（ESモジュール）のテキストの形）。案：書き出した JS が「ゲームが `import` して描けるようにしたもの」である旨を足す（`js/io/SpriteSerializer.js:64` は既定の export の `draw(ctx)` だけを使う旨）。根拠：その位置づけの文が書かれていない。
  * [A2-687・タスク5] 同先頭。案：生成の経路 `Path.fromJSON` → `SpriteSerializer.serialize` → `CodeExporter.toModuleText` を足す（資料に足すより記載基準に合う）。根拠：3つの名前の列が資料のどの章にも無い。
* **`js/io/DrawElementReader.js`**
  * [A1-812・タスク19] `toShapeData`（`:255-257`）の JSDoc。案：「`source` の無い JS の `elements` から組み立てるとき」の場面を一句足す（現在は `js/io/FileContentReader.js:27・31-33` にだけある）。根拠：変換の規則は書かれているが場面が別ファイルにだけあり、`OK（場所違い）` に当たらない。
* **`js/io/SpriteSerializer.js`**
  * [A3-3150・候補1・タスク4] `computeShapesBounds`（`:394`。JSDoc `:387-393`）。案：整列・分布・書き出しの `bounds`・ステータスバーの「大きさ」が使う線を含む外枠の求め方の正本であり、2通りにしないことを足す。根拠：JSDoc は「`serialize(shapes).bounds` と同じ値」と複合パスの差だけ。線の太さの半分だけ広げること（`:401`・`:421`）と使う側が使う旨（`js/edit/ShapeExtentReader.js:49`）は別にある。今も当てはまる。
  * [A2-593・タスク20] `DrawElement` typedef（`:56`）。案：`fillColor` の「塗れない形の図形からは null が入る」に、塗れる形（`isFillable()` が真）なら図形の `fillColor` を出す旨を足す。根拠：`isFillable` の語が `SpriteSerializer.js` に0件。
  * [A1-815・タスク20] `stringify`（`:412-413`）。案：「ファイルとして出力・読み込みはしない」に「確認用ページで JSON を表示しない」を足す。根拠：`grep -n "確認用" js/io/SpriteSerializer.js` は `:344`・`:345` のみで JSON の表示に触れない。
  * [A2-635・タスク20] `SPRITE_FORMAT_VERSION` の JSDoc `:23`。案：「`source.version` だけが上がる変更では上げない」の例に「版4」（`:19` の版の履歴にだけある）を足すか、版の番号は例示に近いので足さない（不要とするかは設計側）。
  * [タスク32（境目）] `:18-20` の版ごとの「足した」（版3・版4・版5）。案：現在形に直す（「版3以降は曲線のパスの描画要素`bezierPath`を持つ（古い読み手は未知の`kind`として描かず…）」）。または版の中身の台帳としてそのままにする。根拠：版ごとの「足した」「版を上げた」が前の形との比較に読める。判断に迷った点として6章に残す。同じ書式の `js/io/DocumentSerializer.js:131-204` の「版2→版3」「版3以前」は読み込みの規則（今の動き）なので挙げない。

#### 9. `js/edit/`（コメント）
* **`js/edit/CanvasLibrary.js`**
  * [14-1077・14-1075・タスク15] `start` の JSDoc（`:376-384`・`:379`）。案：キャンバス数・図形数が極端に多い場合の起動時間を、今の形の文で足す（例：一覧の作成が全記録の一度の読み出しに依存するため、記録の数・大きさが起動時間に影響する。「起動時間を確認する」は作業の指示の言い方なので避ける）。根拠：「起動時に全記録を `getAllRecords` で一度読み出す」はあるが、要旨の後半が無い。`14-1075` は見出しの行で、`14-1077` の直しで両方が解消する。
* **`js/edit/CompoundPathEditor.js`**
  * [14-1132・タスク16] `:18-19`。案：`main.js` が `itemStateEditor` の次に生成して注入する旨（生成の順）を足す。根拠：使う側・メニュー項目・生成と注入は書かれている（`js/main.js:911`・`js/wiring/ItemListWiring.js:463` と一致）が、生成の順が無い。
  * [A3-540・タスク16] `toggle` の JSDoc（`:54`）。案：戻し・中への出し入れ（フォルダへの出し入れ）でも、中の図形のスタイルを書き換えない旨を足す（書き足す先は `GroupEditor` の `ungroupSelection` の JSDoc も候補。在りかは目視で確かめる）。根拠：`toggle` の JSDoc は切り替えのスタイル（`strokeColor`・`strokeWidth`・`fillColor`）を書き換えない旨だけ。
* **`js/edit/ItemStateEditor.js`**
  * [A1-926・タスク16] `:19-20`・`toggleSolo`（`:84`）。案：「複数の行の一括の切り替えは無い」を、`toggleSolo`（Alt＋目）が1回のクリックでほかの行の表示も変える点を踏まえた文にして足す（文言は設計側で決める）。根拠：`:19-20` は連続の切り替え・ショートカット・一括のボタンの入口を持たない旨で、複数の行の一括の切り替えが無いとは書けない。
* **`js/edit/NudgeEditor.js`**
  * [タスク32（経緯・確定）] クラスの JSDoc `:14`「（発注者の決定。座標が小数の図形は小数のまま動く）」。案：「（座標が小数の図形は小数のまま動く）」にする。根拠：決定の出所の参照。
* **`js/edit/PathCornerEditor.js`**
  * [A3-3533・タスク17] `:18`・`:25`。案：`VectorModel` に複数置き換えのメソッドを足さず `replaceShape` を図形ごとに呼ぶこと、通知が `k` 回でも途中の通知の状態で表示が崩れないこと（角の切り替え `toggle` の経路の「各通知の時点で正しい」）を足す。根拠：`:18` は通知が `k` 回出ることだけ、`:25` は区間の切り替えで途中の通知の頂点の選択が合わないが最後に描き直される旨だけ。
* **`js/edit/ShapeAlignEditor.js`・`js/edit/ShapeAlignRules.js`**
  * [A1-904・タスク17] `ShapeAlignEditor.js:35`・`ShapeAlignRules.js:158`。案：整列・分布の結果で端点への吸い付きをしない旨を足す。根拠：`:35` は「ビュー変換・スナップの設定を読まない」、`:158` は「座標は丸めない」までで、端点への吸い付きに当たる語が無い（`吸い付` の検索は両ファイル0件）。記録の「既にある」の理由は成り立たない。
* **`js/edit/StylePanelRules.js`**
  * [14-768・タスク18] 先頭の責務 `:2-3`「…を、手順を持つ`ShapeStyleEditor`と分けて担う」。案：先頭に「（`PathJoinRules`と`PathJoiner`と同じ分け方）」を足す。先頭の本文が今の3行を超えるので、既存の文を合わせ直して3行に収める。根拠：要旨の「`PathJoinRules`と`PathJoiner`の分け方に合わせたもの」は今の分け方の理由で経緯ではない（`js/edit/ShapeOrderRules.js:4`「`ShapeAlignRules`と同じ分け方」も同じ種類で、そちらは書いてある）。4つの式で探して書いた先に無かった（4章 `14-768`）。
* **`js/edit/ShapeExtentReader.js`**
  * [A3-4070・タスク17] `:48`・`:50`。案：回した後も範囲選択・クリックの選択・頂点の選択・整列・分布が、回した形を囲む縦横の外枠で働く旨を足す（`js/core/` 側のコメントに同じ事実があるかは目視で確かめる。`js/` 全体の語句検索では該当無し）。根拠：`:48` は外枠のハンドル・位置の欄・幅と高さの欄の元であること、`:50` は回した形を囲む縦横の外枠を返すことだけ。
* **`js/edit/SnapshotAdapter.js`**
  * [A3-576・A3-579（相手側はOK）・タスク18] `restore` の JSDoc（`:83`）。案：頂点の選択が外れて図形の選択だけが戻る旨に、「角・区間の切り替えと同じ」を足す。根拠：`:83` は頂点の選択が外れることまでで、角・区間（`PathCornerEditor`）との同じ扱いが無い（「角」「区間」で探して該当なし）。

#### 10. `js/palette/`（コメント）
* **`js/palette/CanvasPalette.js`**
  * [A1-1113・13-515・タスク21] 先頭4行。案：「メニューの項目から呼ばれる」を「メニューの『ファイル』の項目から呼ばれる」にする。根拠：要旨の「メニューの『ファイル』から行う」のメニュー名が無い（`13-515` の「作業ファイルの出力は無い」は `js/edit/CanvasFileOperations.js:41` にあり場所違いで `OK`）。
* **`js/palette/ItemListPanel.js`**
  * [A3-4570・タスク21] `■構成`（`:120`）「パネル・行に`tabindex`を付けず、`mousedown`を`preventDefault()`しない（数値の欄などのフォーカスが外れて確定するため）」。案：「キャンバスの `mousedown` と同じ動き」の比較を足す（今の形の文。経緯でない比べ方）。根拠：要旨の「今のキャンバスと同じ動き」の比較が無い。
  * [候補6・タスク32（経緯・確定）] コンストラクタの `//`（`:229`）「mousedownはpreventDefaultしない（今のキャンバスと同じ、他の欄の確定を妨げない）」。案：「（キャンバスの`mousedown`と同じく`preventDefault`しない。他の欄の確定を妨げないため）」、または括弧内を「（他の欄の確定を妨げないため）」だけにする。根拠：今の `HEAD` で `grep -n '今のキャンバスと同じ' js/palette/ItemListPanel.js` → 229行1件（今も残る）。「今の」が前の形との比較か今の比べ方かを区別しにくい。`:120` の直しと合わせる。
* **`js/palette/MenuBar.js`**
  * [A3-6169・タスク21] `:77-78`。案：「4つのメニュー」「項目は最大12行」の数を足すか、数は書かず要旨側を直す（設計側で決める）。根拠：`:77-78` は「左端に並び、項目の数が少ない前提」まで。
  * [A1-958（要件2）・タスク21] `MenuBar` クラスの JSDoc（`:71`・`:76`）。案：「複合パスの項目に✓は付かない」を足す（`MenuItemRules.js` に `checkable` が `outline`・`background`・`grid`・`hidePanels` だけという記述は無い）。根拠：`:71`（`Alt` でメニューを開く・矢印キー・右クリックは持たない）・`:76`（✓は `core/MenuItemRules` が決める）に複合パスの項目に✓が無い旨が無い。
* **`js/palette/OptionBarCornerGroup.js`**
  * [A3-3595・タスク22] `:50-51`。案：「整列・分割のボタンと同じふるまい」に、「不具合ではない」旨を足す。根拠：言葉として「不具合ではない」が無い。
* **`js/palette/OptionBarStyleGroup.js`**
  * [候補5・タスク30] `:61`。案：資料108行と一本化する（資料3章108行の項を参照。どちらを残すかを決める）。
* **`js/palette/UnitSnapGroup.js`**
  * [A3-2585・A3-2605・A3-2773・タスク22] 「■まとまりの構成」（`:38-44`）。案：単位のボタンにも `aria-pressed` を付けない（2つとも付けない）旨と、「押した直後の `Space` はパンになる」を足す。根拠：ON/OFF のボタンに `aria-pressed` を付けない旨と理由はあるが、単位のボタンは「押し込みにせず、文字と `title` で状態を表す」までで、押した直後の `Space` がパンになる文が無い（`blur` しない旨は `Ctrl` なしのショートカットの文脈）。

#### 11. `js/wiring/`（コメント）
* **`js/wiring/ItemListRowDrag.js`**
  * [A3-4700・候補1・タスク26] クラスの JSDoc `:21`。案：「行のドラッグ中の `Space` はカーソルの形だけが変わる」を足す（書く先を `js/core/InputTracker.js` のキー・カーソルの項にするなら、そちらの項を参照。どちらか1か所に決め、他方から指す）。根拠：`:21` は「キャンバス側のホバーと引いている途中の線の先の追従は止めない」までで、`wiring/` に `Space` の記述が0件。
* **`js/wiring/ItemListWiring.js`**
  * [36-021・タスク26] 先頭 `:4`。案：`core/` が状態もDOMも持たない・`palette/` が import を持たない・`edit/` がDOMを知らない・`main.js` が判定を持たないため置けない、の各理由を足す。根拠：`:4` は「購読の登録・DOMの取得・規則の結果の受け渡しを持つため、`core/`・`palette/`・`edit/` のどれにも置けず」まで。`MenuBarWiring.js:41-43`・`SidePanelWiring.js:4` には `core/`・`palette/`・`main.js` の理由があるが `edit/` の理由は `wiring/` のどこにも無い。
  * [A3-4598・タスク26] `constructor`（`:90`）。案：位置の欄と同じ判断（blur で確定・`isDragging()` もロック中も見ない）であることを書き、`js/main.js:744` を指す。根拠：同じ判断の記述が `main.js:744` にあるが、`ItemListWiring.js` から指す書き方が無い。
* **`js/wiring/MenuBarWiring.js`**
  * [75-020・タスク26] `■置き場所`（`:41-43`）。案：「`wiring/DisplayWiring`・`wiring/SidePanelWiring` と同じく」を足す（今の形の文。他ファイルとの比較は経緯でない）。根拠：置き場所の理由の本体は書かれているが、同種の配線の名指しが無い。
* **`js/wiring/SidePanelWiring.js`**
  * [72-031・タスク26] 先頭 `:4`。案：「`wiring/DisplayWiring`・`wiring/ItemListWiring` と同じく」を足す。根拠：置き場所の理由の本体は `:4` にあり、同種の名指しが無い（記録はクラスの JSDoc としていたが実際は先頭 `:4`）。
* **`js/wiring/ToolIconWiring.js`**
  * [01-071・A2-637・タスク26] `drawToolIcons`（`:44`・`:49`）の JSDoc。案：(1) アイコンの定義がスプライトJSの1か所であることを足す（`:44` の「`index.html` の『アイコンはボタンの中身の1か所だけに書く』の例外」の言い換えでなく、スプライトJSの1か所という書き方）。(2) 「`checkFormat` が版2を受理する」は、`ToolIconWiring` が `checkFormat` を通さない（0件）ため、ここに書くと実コードと食い違う書き方になりうる。書く先を `js/io/SpriteSerializer.js:20`（「版1〜5を受理する」）の側か資料に決める（設計側の判断）。根拠：`:49` は `bounds` と `draw` だけを使い `formatVersion` などは見ない旨まで。

#### 12. `js/main.js`（コメント）
* [A3-002・タスク4] `renderCurrentState`（`:242`）の JSDoc。案：「機能専用の再描画・同期処理を足さない」を足す（今は `:645`・`:703`・`:735` の各節の `//` にある）。根拠：記録が「JSDoc にある」とした文は「再描画トリガーの重複定義を避ける」（`:232`）で、要旨と同じ文ではない。
* [01-146・タスク27] `syncLoadingCover`（`:610`）の JSDoc。案：「その場合はコンソールのエラーを確認する」を足す。根拠：`:610` は「起動の初期化が途中で失敗して…届かないと、覆いは消えない」まで。
* [A2-1027・候補1・タスク27] `performInvertSelection`（`:995`）。案：`js/core/InputTracker.js` の項（範囲選択・全選択・クリック・選択の反転の4操作）と同じ。
* [タスク32（境目）] `:1226-1227`「…現状でも描画はされるが、それは副作用への偶然の依存であり、／将来その通知を「値が変化した場合のみ」に最適化すると起動直後に何も描画されなくなる。」。案：「無条件にmodel.onChangeを通知するため描画はされるが、それは副作用への偶然の依存になる。通知を「値が変化した場合のみ」にすると起動直後に何も描画されなくなる。」。根拠：「現状でも」「将来」が予定の言い方。
* [タスク32（境目）] 先頭 `:3`「判定ロジック・作業データの中身の解釈は持たず、持たせる必要が生じたら別モジュールへ分離する（…）」。案：「…は持たず、別モジュールに置く。（持たないものの個別の例は…）」。根拠：「必要が生じたら」が将来の条件の言い方。

#### 13. `index.html`（コメント）
* [タスク32（経緯・確定）] `:39`「`--canvas-list-initial-rows: 5;   /* 初期に見えるキャンバスの行の数（発注者の決定、2026-11-30） */`」。案：`/* 初期に見えるキャンバスの行の数 */` にする。根拠：決定の出所と日付の参照。
* [A3-6020・01-011・タスク4] `:18-23`（画面の領域の寸法の唯一の定義箇所）。案：(1)「JS は領域の寸法の数値（px）を持たず、高さはすべて DOM の実測」の一般の文を足す（現在は右のパネルの列だけ：`js/wiring/SidePanelWiring.js:78`・`js/core/SidePanelLayoutRules.js:58`・`index.html:1086`）。(2)「上端の2行の高さ（各行はこの半分）」に「半分を別の値（40px など）に写して作らない」を足す（`:526` は `calc(var(--toolbar-height) / 2)` で半分を式のまま使う）。根拠：どちらも `:18-23` のコメントに文として無い。
* [01-086・01-162・タスク28] `index.html:5`（一般則）。案：🧲のボタン（`#unit-snap-toggle`、`:1121`）と `#tool-eyedropper`・💉（`:1073`）の名指しを足す。根拠：相手の書いた先の `:5` は一般則だけ（`js/wiring/DisplayWiring.js:102` に🧲が `index.html` にある旨の JSDoc があるが、相手の書いた先ではない）。
* [候補2・タスク30] `:486-488`（オプションバーのまとまりを足す手順）・`:1083`（右のパネルの列へパネルを足す手順）。資料3章84行の項のとおり、資料側を直す案(A)なら変更なし。案(B)なら先頭のコメントを新設して移す。

#### 14. `test/`（コメント。テストの名前の文字列は対象外）
* **`test/core/GridSpacingRules.test.js`**
  * [タスク33（経緯・確定）] `:10`「切り出し前の`CanvasManager.#drawGrid`の式の書き写し（参照用）。」。案：「`computeGridSpacing`の期待値を、倍率ごとに別の式で書き写した参照用の式。」。根拠：前の置き場と比べる構造の経緯。
* **`test/io/SpriteSerializer.items.test.js`**
  * [タスク33（経緯・確定）] `:93`「本作業の前の値を文字どおり固定した期待値（makeShapes の elements）。」。案：「`makeShapes`の`elements`を文字どおり固定した期待値。」。根拠：作業の前後を比べる経緯。
  * [候補6・タスク33（経緯・確定）] `:28`「今までのJS」。案：「`source`入りのJS」にする。
* **「今までのJS」（候補6。`source` を持つJSの呼び名）**
  * [候補6・タスク33（経緯・確定）] `test/io/FileContentReader.elements.test.js:3`（「`source`のあるJS（今までのJS）を今までどおり`source`だけから戻す」）・`:64`、`test/io/FileContentReader.test.js:73`、`test/edit/CanvasFileOperations.test.js:319`、`test/edit/CanvasFileOperations.items.test.js:55`。案：「`source`入りのJS」とし、`:3` の「今までどおり」は「`source`だけから戻す」にする。根拠：「今まで」が前の形との比較の言い方。
* **`test/shapes/Ellipse.test.js`**
  * [16-143・タスク29] `describe('Ellipse.hitTest', …)` の直前のコメント（`:211-213`）。案：「境界ちょうどの点は浮動小数の誤差で当たる・当たらないが揺れるため…」に、誤差の出る原因が `Ellipse` の比率の式であることを足す。根拠：`grep -n "比率" test/shapes/Ellipse.test.js` は式の中身（`:432`・`:436`）だけでコメントには無い。
* **`test/shapes/PathSegmentKindRules.test.js`**
  * [候補4・タスク33] 先頭（1行目から `import`。JSDoc コメント自体が無い）。案：先頭に `/** 責務: PathSegmentKindRules（resolveSegmentSwitchAvailability・planSegmentKindSwitch ほか）の規則を検証する。 */` の形を足す。根拠：全 `.js` 319ファイルの先頭3行に `責務` の語が無いのは3件で、その1件。今も当てはまる。

### 直さなくてよいもの
* 項目ごとに理由を添える。判定が `OK` 系以外のものは、判定は4章のまま変えず、直す・直さないの決定だけをここに書く。
* **資料の 1章 `shapes/` の行（25行）にファイル名を書かない：`12-059`・`12-210`・`12-251`・`12-282`・`12-307`・`12-502`・`12-553`・`A3-3516`・`A3-3564`（タスク1の9件。判定 `不足`）**。理由：要旨は個々のファイル名（`PathJoinRules`・`EndpointSnapRules`・`VertexSnapRules`・`PathCornerRules`・`PathSegmentKindRules` ほか）と「第3の種類」の語を求めるが、資料の記載基準は「ファイル単位の責務は各ファイルの先頭の責務定義を正とし、1章には書かない」。種類名（「図形をまたぐ規則（shapes/ の外から使う）」）は25行にある。線引きが厳しすぎるかは設計側の判断（タスク1の所見）。
* **資料 1章の `asset/sprite/` の2つのファイル名：`A1-601`（タスク1。判定 `不足`）**。理由：上と同じ（ファイル名は1章に書かない。`select-arrow.js`・`vertex-arrow.js` は `asset/sprite/` の中身で、責務は33行にある）。同じ行の `40-001` の「本アプリ自身のUI用」は直す側に入れた。
* **資料 1章 50行・56行の「だけ」から読める import の否定：`A1-1242`・`72-024`・`40-022`（タスク2。判定 `不足`）**。理由：50行の「`wiring/` 内の import は `ItemListWiring → ItemListRowDrag` の1件だけ」が `ItemListRowDrag`→`ItemListWiring`・`DisplayWiring`↔`ItemListWiring` の import が無いことを文字どおり含み（実コードも0件）、「`asset/sprite/`（`ToolIconWiring` だけ）」が `core/`・`edit/`・`io/`・`palette/` からの import が無いことを含む（`core/` は51行、`palette/` は56行にも別に書かれる。実コードは `edit/`・`io/` とも `asset/` の import は0）。要旨の括弧書きは言い換えの範囲。
* **資料 3章 92行の一般則に具体名を足さない：`01-665`・`17-040`・`56-026`・`A3-5048`・`A3-5051`・`A3-5068`・`A3-5085`・`A3-5569`・`A3-5642`・`A3-6091`・`A3-6173`・`A3-4118`（タスク4・6。判定 `不足`）**。理由：92行の「見た目・操作・配線は `node --test` で確かめられず、発注者のテストプレイで確かめる」の一般則に含まれる具体例（`ItemListPanel`・`ItemListRowDrag`・`SidePanelColumn`・`MenuBar`・`OptionBarSplitGroup`・`SpriteCheckPage`・`SpriteCheckCanvas`・`index.html`・CSS・`requestAnimationFrame`・`window`・回転の配線・傾いた外枠の描画・回転のカーソルの絵）で、ファイル名・具体例を資料に並べると記載基準（ファイル単位の事実・ソースに置き場のあるものは書かない）と衝突する。`A3-4118`（回転の具体例）は、具体例を書く置き場を `js/core/InputTracker.js` の回転の項のコメントか `js/core/RotationRules.js` 先頭にする案もあるが、一般則で足りるので置かなくてよい（資料の記載基準に照らせば書かないことも成り立つ。判断は設計側）。92行そのものの直しは直しの一覧（資料3章92行）に入れた。
* **資料 3章 69行・86行の将来の条件の言い方（タスク30の境目）**：69行「迷ったら挙げず、散らばりが実際に起きたら挙げる」・86行「古い Node.js で動かないときは、`package.json` を足さず Node.js の版を上げる」。理由：書き手・利用者への手順の指示で、予定の作業ではない（今の形だけにする案：69行「挙げるのは、散らばりが実際に起きた概念」、86行「Node.js の版を上げて対応し、`package.json` は足さない」。直しても害は無いが、必須でない）。`16-005`（版を書かない理由）も同じ。
* **資料 2章 77行の「キャンバス要素の大きさ（`clientWidth`・`clientHeight`）を使う計算」（タスク3・30）**：`js/check/SpriteCheckCanvas.js:82-83` が確認用ページの `#area` の `clientWidth`・`clientHeight` を使うが、エディタのキャンバス要素ではないので、相違としない。「キャンバス要素」の指す範囲は目視で確認することを推奨する。
* **資料 1章 52行・59行の型参照（タスク2。5章に挙げていない）**：`A1-1240`・`42-034`（52行の「実行時の依存は無く」）、59行の「`edit/` の他のクラスは `shapes/` を import しない」と `js/edit/TransformInputRules.js:137`・`:170`・`:184` の `import()` 型参照。理由：52行が型参照と実行時の import を分けて書いており、59行も同じ読み方をする。型参照まで含めて「だけ」と読む場合は相違になる（目視推奨）。`RotationRules` が別の記号を実行時にも import するため、52行の「実行時の依存は無く」が読み違えを生むおそれがある点だけ注意。
* **資料 1章 28行・50行・52行・98〜102行の、ソースのコメントと重なる記述（タスク30）**：50行（`wiring/` が持つ `DragTracker` の2つ）は `js/core/DragTracker.js:52`・`js/wiring/SidePanelWiring.js:44-45`・`js/wiring/ItemListRowDrag.js:19` と、28行（例外 `StylePanelRules`・`ShapeStyleEditor`）は `js/edit/ShapeStyleEditor.js:41`・`js/edit/StylePanelRules.js:131`・`:191` と、52行は `js/core/ShapeFactory.js:3`・`:5` と、98〜102行（用語の使い分け）は `js/core/InputTracker.js:156`・`:207` と重なる。理由：どれも層の地図（向きの約束）・用語の側の文でもあり、資料に置き場がある。重なりを消す必要はないが、消すかは判断が要る（目視確認を推奨）。108行・111行は重なりが本体なので直す側に入れた。
* **`js/shapes/EndpointSnapRules.js`：`12-248`・`A3-1562`（タスク23。判定 `不足`）**。理由：要旨の数値（`SNAP_TOLERANCE_SCREEN_PX` の8・`JOIN_TOLERANCE_SCREEN_PX` の5・`InputTracker` の `hitTolerance` の5）は定数の行（`EndpointSnapRules.js:15`・`PathJoinRules.js:15`・`InputTracker.js:578`）にあり、コメントに値を写すと値を変えたときに食い違う。`EndpointSnapRules.js:10-11` が「別の定数で、どちらを変えても他方は変わらない」と書いていれば足りる。
* **「〜を足すときは…こと」の守る条件（タスク15・23・31・32）**：`js/edit/CanvasLibrary.js:170`「図形一式を変える操作を新しく足すときは、読み込み中の扱い（受理しない・何もしない）を決めること」（`A3-028`。判定 `OK`）、`js/shapes/EndpointSnapRules.js:58`（`12-242`）・`js/shapes/PathCornerRules.js:87`（`12-304`）・`js/shapes/PathSegmentKindRules.js:99`・`js/shapes/PathVertexRules.js:86`・`js/io/SpriteSerializer.js:288`・`js/main.js:141`（`02-691`）。理由：書き手が守る条件を述べる文で、予定の作業・作る予定の機能ではない（憲法3章の「ファイルをまたぐ決まりは守る側の関数・型の JSDoc に書く」に当たる）。今の形だけの文にする案（`CanvasLibrary.js:170` は「図形一式を変える操作は、読み込み中の扱い（受理しない・何もしない）を決める必要がある」、`EndpointSnapRules.js:58` は「頂点の番号の約束は`Line`・`Path`の`points`の添字に依る」、`PathCornerRules.js:87` は「`cornerStateOfData`は`SEGMENT_KIND_SMOOTH`だけを曲線の区間として扱い、それ以外の区間の種類は曲線とみなさない」）は、任意。
* **今の形（経緯でない）と判断した文**：`js/core/FocusKeyYieldRules.js:2`・`js/core/CompoundPathRenderer.js:4`（今の分け方の理由）・`js/core/GridSpacingRules.js:4`・`js/core/SidePanelLayoutRules.js:4`・`js/shapes/Rect.js:117`・`js/shapes/PathJoinRules.js:75`・`js/core/VectorModel.js:486`・`js/core/VertexHandleRules.js:55`（タスク31）、`js/wiring/ItemListRowDrag.js:20`（「…このクラスに分けている」。前の置き場の名前が出るが仮定の理由で、境目の下限）・`js/io/DocumentSerializer.js:201`・`:131-204`（読み込みの規則）・`js/main.js:509`・`:543`（宣言の順の説明）・`js/edit/ShapeOrderRules.js:4`・`js/edit/StylePanelRules.js:3`・`js/edit/ClipboardController.js:60`・`js/palette/CanvasPalette.js:89`・`js/edit/CanvasLibrary.js:922`（タスク32）、`js/core/TransformInputSettings.js:4`・`js/core/UnitSnapSettings.js:38` の「〜へ足さず別のクラスにした（している）」（`45-017`・`A1-1024`・`31-011`・`A3-4211`・`A1-1023`。別のクラスと比べる言い方で前の形との比較ではない。直すなら「スナップの設定は入力の座標を変える設定で、表示専用の`DisplayState`とは別のクラスにしている」。目視確認を推奨）。
* **`js/core/FocusKeyYieldRules.js`：`06-052`（タスク7。判定 `不足`）**。理由：先頭 `:3-4` が、ファイル全体として DOM の型に依存し `node --test` で関数を呼べない旨を書き、3つの関数（`isSpaceOperatedInputElement`・`isToggleButtonElement`・`isSpaceYieldedElement`）と `isTextInputElement` に同じ一般則が及ぶ。各関数の JSDoc に足すかは境目（任意）。
* **テストの先頭の「旧版」（タスク33の境目）**：`test/io/DocumentSerializer.items.test.js:2`（「旧版からの移行」）・`test/io/DocumentSerializer.compound.test.js:2`（「版4から版5への移行」）。理由：`migrate` の動きを指す今の形の言い方（ソースの `DocumentSerializer`・`CanvasStorage` などの「旧版」も今のマイグレーション機構の説明）。直すなら「旧版」を「版1〜4」に言い換える案。
* **`asset/sprite/select-arrow.js`・`asset/sprite/vertex-arrow.js`（候補4・タスク33）**：先頭3行は書き出しの生成物の説明で `責務` の語を持たないが、`CodeExporter` の固定のヘッダコメントなので責務の記載漏れとして扱わない（資料3章94行の約束）。
* **`test/check/SpriteCheckInspector.test.js` の `makeSpriteDataWithSource` の `@returns`（候補6・タスク33）**：今は当てはまらない。`:27` の `@returns`「スプライトデータ（書き出しの戻り値に `source` を足したもの）」は `:35` の処理 `{ ...SpriteSerializer.serialize(shapes), source: DocumentSerializer.serialize(shapes) }` と `:26` の説明文に合う。同じ文型の `test/edit/CanvasFileOperations.items.test.js:57`（処理 `:60`）・`test/edit/CanvasFileOperations.test.js:321`（処理 `:324`）も処理と一致する（この2ファイルの説明文 `:55`・`:319` の「今までのJS」は直す側に入れた）。
* **`PROJECT_ARCHITECTURE.md:96` の `oz/ENGINE_API.md` 23章の参照そのもの（タスク32）**：リポジトリ外 `D:\ozlab\ozengine-web\oz\ENGINE_API.md:674` が「## 23. スプライトJS」で、実在するので切れた参照ではない（直す側に入れたのは、エンジン側 `:726` が指す先が切れていること）。`PROJECT_ARCHITECTURE.md:11`（記載基準の文の「Phase」「DIR・REQ・RES」）・`:39`・`:103`（`_doc/` の説明）・`:19` も経緯でない。
* **経緯の検索で誤検出と判断した語（タスク31・32・33）**：`閾値以前`・`版3以前`・`版4以前`・`既存の…`・`今の…`・`旧版`（マイグレーションの説明）・`のまま`（170行）・`以前|今まで|これまで`・節番号見出し `// 7.x.`（`js/main.js` に実在）など。テストの名前の文字列（`describe`・`it`・`test`。121行）は REQ により対象外で挙げない。
* **表で `相違` の印のある番号のうち、直す項目が無いもの（5章と照合した結果）**：`A1-1017`（`js/core/ReferencePointRules.js:3-4`）・`43-046`（`hitTestRotationZone` `:126`）・`03-107`（`replaceShape` `:1147-1148`）・`A1-1255`（`MenuBarWiring.js` 先頭 L4）・`16-1146`（`test/io/DocumentSerializer.migration.test.js:2-4`）は、コメントが実コードの事実を書いており `OK`。`42-014` は表で `相違` の印があるが 5章・一覧の5章の抜き出しに記載が無く、コメント（`js/core/ScaleHandleRules.js:93`・`:109`）が実コードの事実（唯一の求め方）を書くため `OK`。何を相違としたかは表から分からないので、5章に項目は要らない（表の要旨のほうが資料の古い文だった可能性。タスク37で確認）。`A1-1240` は 52行の「実行時の依存は無く」の読み違えのおそれで `OK`（上の項）。`57-005` は 5章にある（直す側）。
* **要旨のほうが実コード・資料より狭い・合わない（判定は `OK` または `不足`で、コメント・資料は実コードに合っている）**：`A1-1235`・`14-018`（タスク2。資料の文は実コードに合う）、`A3-5634`（タスク7。要旨「選択の外枠も図形ごとの太さ」は実コードと逆。ソースのコメントは実コードの事実で、資料側の誤りは `02a` の5章 L1074 に記録済みなので重ねない）、`A1-1257`（タスク3。直す側にある）、`16-018` の要旨の「各テストで」（タスク6。`03` の5章に記録済み）、`A3-1557`（タスク5。`03` の5章 752行・元の資料 724行を読んだうえで、書かない理由が成り立つ。線を引いているときの始点への吸い付き・ドラッグした端点の吸い付きで閉じる動きは実コードにあり、資料の誤りだったもの）、`A0-008`（タスク1。`_doc/arch/` は資料に無く `OK`）。
* **`A2-567`・`A2-572`（エンジン側の資料）**：エンジンのリポジトリ `D:\ozlab\ozengine-web` の `oz/ENGINE_API.md` 23章・`assets/sprites/ship.js` は本調査では範囲外（資料の文が「約束として書く」としている）。

### 目視確認・判断に迷った点・今後の修正の注意点（元のタスクの所見。直す・直さなくてよいの項に内容を移したうえで、判断の経緯と注意として残したもの）
* （タスク1）`12-059`〜`A3-3564`（9件）と `A1-234`〜`A1-240` の線引き：要旨が個々のファイル名を挙げて「第3の種類」とするのは `不足`、ファイル名が無く「図形をまたぐ規則」の種類だけは `OK` とした。この線引きが厳しすぎるかは設計側の判断。
* （タスク1）`16-001`：34行は「js/ → test/ は無い」側だけを書く。`A0-008`：要旨の「_doc/arch/ には書かない」のうち `_doc/arch/` は資料に無い（`OK`）。
* （タスク3）`A1-1257` の `ItemStateEditor.js:12`「`edit/` 内の例外」を全体の趣旨と読んでよいかは目視確認を推奨（読んでよければ `OK（場所違い）`）。`A2-562` は概念の説明として足りるかの目視確認を推奨。`A2-626` の `js/io/SpriteSerializer.js:18〜20`（版ごとの「足した」）は版の台帳か経緯かの判断に迷う（直しの一覧では案を添えて直す側に入れた。設計側で決めてよい）。`A2-1020` の後半は `ViewTransform` が `VectorModel`・図形クラスに依存しない（`:16`）ことからコードでは読めるが、そうは書かれていない。
* （タスク2）59行の `edit/` の他のクラスの型参照と、52行の「実行時の依存は無く」の読み違い（上の直さなくてよいの項）。`A1-1220`：「`ShapeExtentReader` は注入で受け取る」は `js/edit/ShapeAlignEditor.js:28` の1か所を根拠に `OK（場所違い）`。61行へ名前を足すかは別の判断。`14-069`：要旨の「（例外はファイル名のみ）」は書き方の指示と読み、61行の17ファイルの記述で `OK`。個別のファイル名を書くことを求める要旨なら `不足`（目視推奨）。`A1-1235`・`14-018` は表の要旨のほうが誤り。
* （タスク4）`A3-002` の持ち主 `renderCurrentState` の JSDoc（直す側に入れた）。`42-014` は表で `相違` の印が付くが、一覧の5章の抜き出しは「5章に記載なし」。何を相違としたか不明のまま、実コードの事実で判定した。`58-008` の「`#applyState` が毎回通す」は `js/core/VectorModel.js:1373`・`:1378` にあり、足りないのは主に `resolveSelectedGroupIds` の JSDoc の「唯一の定義箇所」の限定。
* （タスク5）`A2-687`：生成の経路は `PROJECT_ARCHITECTURE.md` のどの章にも無いため不足とした（直す側では持ち主のコメント側を推奨）。`A1-822`・`A1-831`：3章105行・108行の「無い」の事実が `OptionBarStyleGroup.js:61` などと重なる（候補5は直す側の108行・111行の項）。`A2-567`・`A2-572`：エンジン側のファイルは本調査では開いていない（範囲外）。
* （タスク6）`15-056`・`15-140`・`A3-4118`・要件2の11番号・`16-016`・`16-005` の判断（直す側・直さなくてよいの項に反映した）。直す場合の文言は直しの一覧のとおり。
* （タスク7）`29-009`・`CursorShapeRules.js:54` の「(7)欠番」は前の形との比較に当たる可能性（要件4の確認推奨）。直す側に入れた。`20-005`：要旨の「`isFloatWindowsVisible` も `InputTracker` へ注入する照会に使う」は実コードと合わない（使い手は `js/wiring/DisplayWiring.js:187`・`js/wiring/ItemListWiring.js:192`）。表の要旨の側の誤りの可能性。`35-035`：要旨の「`main.js` の生成順の制約と食い違う」は、記録が実コードの制約（`InputTracker` の生成時に `#updateCursor` が `isPickingShape()` を呼ぶ。`js/main.js:177`）と別の話として書かなかったもの。`06-052` は境目。`A3-5634` は資料側の誤りで `02a` の5章 L1074 に記録済み。
* （タスク9）`A3-077`：選択の反転の書いた先は `js/core/` 以外（`js/main.js` の `performInvertSelection`）にある可能性があり、`js/` 全体の `grep` では他の当たりは無かった。
* （タスク10）`A1-1047` の「書かなかった（理由：…）」は理由が部分的にしか成り立たず `不足`（判定の基準に従った厳しめの判定）。`47-042` は記録の移し先の先頭ではなく `listItemStates` の JSDoc に書かれ、要旨の一部（選択・`elements`・`bounds`）が抜けている。`js/core/VectorModel.js:283` に同じ事実の完全な文がある。
* （タスク11）`73-010`・`74-013` の判定は「`palette/` が判定を持たない」を「何も import しない」では足りないとみなした点が厳しめ。`A1-1065` は同じ事実を `SidePanelLayoutRules.js:4` で見つけて `OK（場所違い）`。`18-010` は表の移し先が「先頭」、記録の書いた先は `classifyPointHit` の JSDoc（先頭の3行に収まらないため）。事実は書かれているので `OK`。
* （タスク12）`A1-889`・`27-021` は `不足`（直す側に入れた）。
* （タスク13）`A3-122`・`A1-848`：厳しめに `不足`。`45-017`・`A1-1024`・`31-011`・`A3-4211`・`A1-1023` は別のクラスと比べる言い方で `OK`（直さなくてよいの項。目視確認を推奨）。`30-021`：案内の文は `UnitSnapRules.js` 先頭に足すか、案内は不要として `OK（場所違い）` に読み替えるか。
* （タスク14）`A3-650`・`A2-087`：厳しめに `不足`。`03-107`：コメントは実コードの事実で `OK`。資料側の記述を直す対象かはタスク30（該当なし）。
* （タスク15）`14-1075` は見出しの行で、中身は `14-1077`。直す場合の「起動時間を確認する」は作業の指示・将来の確認の言い方なので、今の形の文（記録の数・大きさが起動時間に影響する）に書き直す。`A3-028` の要旨自体が「新しく足す場合」の注意（`js/edit/CanvasLibrary.js:170`。直さなくてよいの項）。
* （タスク16）`A3-540` の戻し・中への出し入れを行うコードの在り（`GroupEditor` の `ungroupSelection` など）を目視で確かめ、書き足す先を決める。`A1-926` の「複数の行の一括の切り替えは無い」は、`toggleSolo`（Alt＋目）が1回で複数行の表示を変えるため、そのままの文では書けない。書き足す文言は設計側で決める。
* （タスク17）`A3-3533`：記録は書き足さなかったと書くが、`js/edit/PathCornerEditor.js:18`・`:25` の既存の文だけでは要旨が読み取れない。`A3-4070`：`js/core/` 側のコメントに同じ事実があるかは目視で確かめることを推奨（探した範囲は `js/` 全体の語句検索のみ）。
* （タスク18）`A3-576`・`A3-579`（`消す:重なる`。相手 `A3-576` の書いた先に消した行の要旨があるので `OK`）。`14-1052` は `OK`（要旨は規則を番号で書くが、書いた先は名前で書く。`js/core/InsertTargetRules.js:75-78` に当たることを確かめた）。
* （タスク19）`15-009`：要旨の一部が書いた先と別の場所（同じファイルの先頭の責務定義 `DocumentSerializer.js:4`）にあるため `OK（場所違い）`。`A1-812`：事実が2か所に分かれるため `不足`（直す側に入れた）。`A2-557`（`消す:重なる`。相手 `A2-555` の一般則と `MIGRATIONS` の登録・`CURRENT_DOCUMENT_VERSION` から読める。版番号は現行版が上がると変わる値なのでコメントに「版4→版5」を残す必要は無い）。
* （タスク20）`A2-593`・`A1-815`・`A2-635`：`OK` か `不足` か迷い厳しめに `不足`。`A2-635` の「版4」は版の番号の例示に近く、直すか不要とするかは設計側で決めてよい。
* （タスク21）`13-524`：初期の高さ＝5行・最小の高さ＝1行は `index.html:39`・`:807` にあり `OK（場所違い）`。`13-609`・`A3-170` は書いた先に重ねて書く方針なら `不足` になる（`ItemListWiring.js:90`・`KeyboardShortcuts.js:145` にある）。`13-515` は `CanvasFileOperations.js:41` にあり `OK（場所違い）`。`A3-6153` の表の「ほかの場所」の `PROJECT_ARCHITECTURE.md:375`（1章「存在しないもの」の同じ列挙）は今の資料の行と対応しない。
* （タスク22）`A3-2605`・`A3-2773`・`A3-2585`・`A3-3595` は、書いた先の文を合わせれば読み取れるが、要旨の文そのものが無いので厳しめに `不足`（直す側に入れた）。
* （タスク23）`12-242`・`12-304` は `OK`（書いた先の文は将来の条件の言い方で境目。直さなくてよいの項）。`12-248`・`A3-1562` は直さなくてよい（値を写さない）と決めたが、数値をコメントに足す案もある。
* （タスク24）`A3-1190`・`A1-877`・`A1-935`・`A3-5530` は、残る事実が一部書かれ、足りない部分が別の場所（`PathVertexRules.js:136`・`VectorModel.js:956-961`・`Path.js:149`）にあるか名指しされていないだけ。基準に従い厳しめに `不足`。`12-339` は `OK（場所違い）`（持ち主側 `PathJoinRules.js:97-98`）。`12-111`・`12-127`・`12-130`・`A3-1227` は表の移し先ではなく記録のとおり `planDrawnLineJoin`・`assembleOpenPath` に書かれ `OK`。
* （タスク25）`12-050` は「検証」の側が別のファイル `ShapeDataValidation.js:57-58` にあるだけで、1つの事実が2か所に分かれるため `不足`（直し候補は `ShapeGeometry.js:4` に「検証」を足す）。
* （タスク26）`A3-4598`・`75-020`・`72-031`・`01-071`・`A2-637` は厳しめに `不足`。`A2-637` は `ToolIconWiring` が `checkFormat` を通さないので、ここに書くと実コードと食い違う書き方になりうる（書く先の検討が要る）。`53-093`・`72-031` は記録の「クラスの JSDoc」ではなくファイル先頭（`ItemListWiring.js:4`・`SidePanelWiring.js:4`）に置き場所の理由があるが、表の移し先（先頭）には合っているので判定に影響しない。`56-025` の「分けている」ほかに経緯の言い方は無かった（`js/wiring/` の6ファイルを全文開いた）。`PROJECT_ARCHITECTURE.md` は今112行（タスク26の記録）と111行（タスク30の記録）で、一覧の「ほかの場所」の行番号（`:385`・`:1110` など）は今の資料と対応しない。資料 L50 の「`wiring/` 内の import は `ItemListWiring → ItemListRowDrag` の1件だけ」は実コードと一致した。
* （タスク26）`56-025` の「分けている」・`A3-4666` ほかに、経緯の言い方（切り出し・従来など）は無かった。`js/wiring/` の6ファイルを全文開いたが `経緯` の語は見つからなかった。
* （タスク27）`A2-1027`：厳しめに `不足`。`01-146`：手順の指示のため書かない、という理由は理由の場所に事実が書かれているときだけ認めるので採らなかった。`02-691`：`js/main.js:141` の「呼ぶ変更をするときは…確かめること」は今の依存を述べる文と読み `OK`（直さなくてよいの項）。
* （タスク28）`01-508`・`A3-3188`：要旨の「ボタンの記号は仮のもの」は、行き先に書かない決まりの注記（発注者の決定 2026-12-01）なので判定に入れず、`index.html:1045` に要旨のほかの部分があるため `OK`。`A1-892`：前半は経緯の部分と読んだ（原文 `41151d2:PROJECT_ARCHITECTURE.md:375` の「新しいキー」は Phase 10-03 で足すキーを Shift+H・Shift+V に留めたという Phase を区切った比較の言い方で、今のキーの一覧を限る主張ではない）。後半は `index.html:1010-1011` にある。`01-086`・`01-162`：相手が個別のボタンを名指ししないため厳しめに `不足`。
* （タスク29）`16-143` は「比率の式」の語が書いた先に無いだけで厳しめに `不足`（原因の説明が要旨の事実の一部のため）。
* （タスク30）直さなくてよいか決めてほしいとされた5章の58行・63行・76行・87行・92行：好意的に読めば成り立つが、判定の基準（「だけ」「次だけ」が文字どおりに食い違う場合は挙げる）に従い5章に挙げたので、直しの一覧に入れた（58行は49〜57行に別の文で書かれている import を除く意味に読める）。96行・97行はエンジン側の主張で、資料自身が「本資料で確かめず、約束として書く」としている。5章の96行の項目は `ozengine-web` を読んで見つけた食い違いで、エンジン側の記述の直しが必要（このリポジトリの外）。読んだのは `ls` と `grep` の出力だけで、エンジンのリポジトリは変えていない。
* （タスク31〜33）経緯・切れた参照の確定は直しの一覧の各ファイルの項（`VertexDragRules.js:4`・`PointHitRules.js:102`・`ItemListPanel.js:229`・`index.html:39`・`NudgeEditor.js:14`・`GridSpacingRules.test.js:10`・`SpriteSerializer.items.test.js:93`・「今までのJS」6行）。切れた参照は `js/core/`・`js/shapes/`・`js/io/`・`js/edit/`・`js/palette/`・`js/wiring/`・`js/check/`・`js/main.js`・`index.html`・`sprite-check.html`・`PROJECT_ARCHITECTURE.md`・`test/` のどれにも0件（エンジン側 `oz/ENGINE_API.md:726` が指す先が切れているのは、このリポジトリの外）。`asset/sprite/*.js` の2件は書き出しの生成物で、先頭の説明が `責務` の語を持たない（一覧に載せるかの判断は直さなくてよいの項のとおり）。
* （タスク35）本体が控えた点の確認結果：`VertexSnapRules.js:102`（直す側。タスク31の一覧に無かった）・`CursorShapeRules.js:54`（経緯。直す側）・`CanvasLibrary.js:170`（守る条件。直さなくてよい側）・`CanvasStorage.js:15-16`（予定の言い方。直す側）・`SpriteSerializer.js:18-20`（直す側。案に迷った点は上）・`14-768`（当初は直さなくてよい側。監査の指摘で直す側 `js/edit/StylePanelRules.js` に移した）・表で `相違` の印のある番号の5章との照合（上の項。5章の項目が要るのに無いものは、`42-014` を含め無かった）。本タスクの追加検索で `js/shapes/PathJoinRules.js:30` の「（発注者の決定：直線）」を拾った（タスク31の `js/shapes/` の検索式に入っていなかった）。
* 開発資料の更新予定：直しの一覧の資料の項（1章〜3章）を実施すると `PROJECT_ARCHITECTURE.md` が変わる。憲法の項（`PROJECT_CONSTITUTION.md` 3章）は、資料84行を案(A)で直す場合のみ。本調査では資料本体・憲法を書き換えていない。
