# RES: 作業計画・作業レポート (Interrupt) : Phase 14-04 突き合わせで見つかった資料とコメントの直し
* 参照元REQ: `./_log/req/261202_2135_REQ_Interrupt_Phase14-04_Doc_Comment_Fix.md`

## 1. 作業目的
Phase 14 で開発資料（`PROJECT_ARCHITECTURE.md`）を入口の地図に作り替え、中身をソースのコメントへ移した。最後の突き合わせ（Survey：`./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check.md`）の6章「直しの一覧」に、行き先に書かれていない事実・経緯の言い方・資料と実コードの食い違いが135項目並んだ。本作業はその135項目を、資料・憲法の1文・ソースのコメントだけを直して片づけ、Phase 14 を終えられる状態にする。処理（コード・名前・空白・テスト・HTML の要素と属性・CSS）は一切変えない。

## 2. アーキテクチャ設計
### 要件1: 直しの一覧の各項目を直す
*   **材料の読み方**：直しの材料は調査RES（`./_log/res/261202_1951_RES_Survey_Phase14-04_Table_Check.md`）の6章「直しの一覧」（2794〜3027行）。各項目は下の「対応表」で `F-nnn` を振り、「調査RESの行」の列にその項目の行番号を置いた。タスクは担当の項目の行だけを `sed -n '<行>p' <調査RES>` で読む（全文を読まない）。根拠を確かめるときは、調査RESの4章の判定の欄を、その番号（`12-008` など）の行だけ `grep -n` で引いて読んでよい。資料の項目（タスク10・11）は5章（2729〜2747行）も読んでよい。6章の「直さなくてよいもの」（3028〜3050行）は直さない（判断のときに読んでよい）。「目視確認・判断に迷った点」（3051行〜）は参考として読んでよいが、そこだけにある事柄は扱わない。他の DIR・REQ・RES は読まない。
*   **書く前に確かめる**：根拠の `ファイル:行` は照合の時点の番号なので、今のファイルで `grep -n` で引き直す。書く事実（何を返す・誰が呼ぶ・どの順に呼ぶ・何を変えない・どのキーやボタンがある など）は、対象の処理と、その呼び出し元・使い手（`grep -rn "<名前>" js index.html`）を読んで確かめる。確かめられなかった部分は書かない（書かなかった部分と理由を4章に書く）。
*   **重ねて書かない**：書く前に、同じ事実がほかのコメントに無いかを `grep -rn` で探す。あれば書き足さず（足りない部分だけを足す）、4章に「直さなかった（理由：すでに書いてあった〈ファイル:行〉）」と書く。同じ事実を2つのファイル・2つの関数のコメントに書かない。ファイルをまたぐ決まりは、その決まりを守る側にだけ書く。
*   **案と実コードが合わないとき**：案のとおりに書かず、実コードの事実に合わせて書き方を変えるか、書かない（理由と `ファイル:行` を4章に書く）。
*   **処理を変えない**：コメントを書く途中でコードの不具合・重複や、コードと資料の食い違いに気づいても直さず、5章（懸念事項）に挙げる。直しの一覧に無い箇所のコメント・資料は変えない（気づいたものは5章に挙げる）。項目を直すために、同じ文の中の語順・つなぎを整えるのはよい。

### 要件2: コメントと資料の書き方
*   ファイル先頭の責務定義は、憲法のとおり3行以内（`/**` と `*/` の間の行が3行以内）。収まらない中身は、そのファイルの主なクラス・関数の JSDoc に書く。先頭を書き直すときも、今のコードがしている範囲を超える責務を書かない。
*   今の形だけを書く。経緯（Phase の番号、足した・変えた・変えていない・以前は・従来の・旧来の・今までの、旧称、予定（検討する・将来・必要が生じたら）、決定の出所と日付（「発注者の決定」など）、DIR・REQ・RES への参照）と、開発資料の章・節への参照は書かない。今の動きを述べる文（「位置は 0 のまま」など）と、書き手が守る条件（「〜を足すときは…こと」）は経緯に当たらない。
*   既存のコメントの書きぶり（日本語、`@param`・`@returns` の形、そのファイルの句読点・バッククォートの使い方）に合わせる。
*   **資料（`PROJECT_ARCHITECTURE.md`）の書き方**：資料は入口の地図なので、足す語はフォルダ・概念の単位に留め、個別のファイル名・件数・値は足さない。「だけ」「次だけ」が実コードと文字どおりに食い違う項目は、「だけ」を外すか、例外を括弧で添えるか、どちらか短く済むほうで直す。どちらの場合も、資料のほかの行に例外が書いてあるなら、その行を指す（重ねて書かない）。冒頭の記載基準（6〜14行）の書きぶりに合わせる。

### 要件3: ソースはコメントだけを変える（確かめ方）
*   ソース（`js/`・`index.html`・`test/`）の差分は、コメント（`/** … */`・`/* … */`・`//`・`<!-- … -->`）の行と、コメントだけの空行に限る。`index.html` は、`<script>`・`<style>` の中の書き方（`//`・`/* */`）と HTML の部分の書き方（`<!-- -->`）を取り違えない。
*   各ソースのタスクの終わりに、リポジトリのルートで次を実行する（`<files>` はそのタスクで変えたファイル）。出力が空なら、`+`・`-` の行はすべてコメントの行か空行。出力された行（行末のコメントを書き換えた行・複数行の CSS や HTML のコメントの途中の行）は、1行ずつ目で確かめて、コメントの部分だけが変わったことを4章に挙げる。
    ```
    git diff -U0 HEAD -- <files> | grep -E '^[+-]' | grep -vE '^(\+\+\+|---) ' | sed -E 's/^[+-][[:space:]]*//' | grep -vE '^$|^(\*|/\*|//|<!--|-->)'
    ```
*   先頭の責務定義を変えたファイルは、`head -5 <file>` で責務定義が3行以内であることを確かめる。
*   JSDoc の記載漏れが無いこと：変えたコメントの `/**` と `*/` の対応が崩れていないこと、既存の `@param`・`@returns`・`@typedef`・`@property` の行を消していないことを `git diff -U0 HEAD -- <files> | grep -E '^-.*@(param|returns|typedef|property|type)'` で確かめる（出力があれば、同じタグの行が `+` 側にあることを確かめる）。
*   `node --test` をリポジトリのルートで実行し、`fail 0` を確かめる（件数を4章に書く）。

### 要件4: 直した先の記録の形
*   4章の各タスクの欄に、扱った項目ごとに次の形で1行ずつ書く（行頭は `*   F-nnn → `。番号は3桁）。タスク12の突き合わせはこの行頭の形で数えるので、ほかの行の行頭に `F-nnn →` を書かない（ほかの行で番号に触れるときは `→` を付けない）。
    *   `*   F-nnn → <直した先（資料の章・行、またはファイルと関数・型・要素）>：<直した中身の要点>`
    *   `*   F-nnn → 直さなかった（理由：すでに書いてあった〈ファイル:行〉／案が実コードと合わない〈実コードの事実と ファイル:行〉／前提により資料側を直す など）`
*   1つの `F-nnn` は、4章の全体でちょうど1回だけ記録する（担当のタスクの欄だけに書く）。

### 番号の付け方と数の確かめ
*   調査RESの6章「直しの一覧」（2794〜3027行）の項目を、上から順に `F-001`〜`F-135` と番号付けした。項目＝`#### ` の小見出しの下の、行頭が `* [` の行か、ファイル名の太字の行（`* **…**`）の下で行頭が `  * [` の行。
*   下の対応表の行は、次のスクリプト（Node.js。`node <スクリプト> <調査RES>`）の出力そのままである（計画の修正のときに再実行し、出力と対応表の135行が1文字も違わないことを `diff` で確かめた）。項目の数（標準エラーに出す `n`）は135で、調査RESの集計（6章「集計」の「直しの一覧」135項目）と一致した。担当の列は番号の範囲で振り、F-047 だけを `MOVE` でタスク8に移した（2章の「項目ごとの方針」の F-047・F-115）。
    ```js
    const fs = require('fs');
    const lines = fs.readFileSync(process.argv[2], 'utf8').split(/\r?\n/);
    const TASK = [[1,14,10],[15,29,11],[30,42,1],[43,54,2],[55,68,3],[69,77,4],[78,87,5],[88,96,6],[97,106,7],[107,120,8],[121,135,9]];
    const MOVE = { 47: 8 };   // F-047 は F-115 と一緒にタスク8で扱う
    let head = '', file = '', n = 0;
    for (let i = 2793; i < 3027; i++) {   // 2794〜3027行（「直さなくてよいもの」の見出しの前まで）
      const l = lines[i]; let m;
      if ((m = l.match(/^#### (\d+)\. (.*?)(（[^）]*）)?$/))) { head = `${m[1]}. ${m[2]}`; file = ''; continue; }
      if (!head) continue;
      if ((m = l.match(/^\* \*\*(.+)\*\*$/))) { file = m[1]; continue; }
      if (!(m = l.match(/^(\* |  \* )(\[[^\]]*\]) (.*)$/))) continue;
      if (m[1] === '* ') file = '';
      let place = m[3].split(/。案(?:：|\(A\)（)/)[0];          // 直す場所＝「。案：」（F-017 は「。案(A)（」）の前まで
      if ([...place].length > 90) {
        place = [...place].slice(0, 90).join('');
        if ((place.match(/`/g) || []).length % 2) place += '`';  // 切った所で開いたバッククォートを閉じる
        place += '…';
      }
      if (file) place = `${file} ${place}`;
      n++;
      const t = MOVE[n] ?? TASK.find(([a, b]) => n >= a && n <= b)[2];
      console.log(`| F-${String(n).padStart(3, '0')} | ${head} | ${m[2]} | ${place} | ${i + 1} | タスク${t} |`);
    }
    console.error(n);   // → 135
    ```
*   対応表の列：番号／小見出し（`#### ` の番号と対象。小見出しの末尾の括弧は省いた）／項目の頭の `[…]`／直す場所（項目の本文の「。案：」の前まで。太字のファイル名がある項目はその名前を前に付けた。本文の部分が90字を超えるときは90字で切って `…` を付けた）／調査RESの行／担当タスク。

### 対応表（F-001〜F-135）
| 番号 | 小見出し | 項目の頭 | 直す場所 | 調査RESの行 | 担当 |
| ---- | -------- | -------- | -------- | ----------- | ---- |
| F-001 | 1. `PROJECT_ARCHITECTURE.md` | [12-008・A1-1070・タスク1・2・30（5章に記載）] | 25行（構成図 `shapes/` の行） | 2803 | タスク10 |
| F-002 | 1. `PROJECT_ARCHITECTURE.md` | [候補3・タスク30] | 構成図（21〜46行） | 2804 | タスク10 |
| F-003 | 1. `PROJECT_ARCHITECTURE.md` | [40-001・タスク1] | 33行（`asset/sprite/`） | 2805 | タスク10 |
| F-004 | 1. `PROJECT_ARCHITECTURE.md` | [16-001・A1-1196・16-003・タスク1・2] | 34行（`test/`） | 2806 | タスク10 |
| F-005 | 1. `PROJECT_ARCHITECTURE.md` | [A1-1176・タスク2] | 27行（`wiring/`） | 2807 | タスク10 |
| F-006 | 1. `PROJECT_ARCHITECTURE.md` | [A1-1189・タスク2] | 27行・50行（`wiring/`） | 2808 | タスク10 |
| F-007 | 1. `PROJECT_ARCHITECTURE.md` | [A1-1115・タスク2] | 29行（`io/`） | 2809 | タスク10 |
| F-008 | 1. `PROJECT_ARCHITECTURE.md` | [14-070・タスク2] | 51行（`core/` は `io/`・`edit/`・… を import しない） | 2810 | タスク10 |
| F-009 | 1. `PROJECT_ARCHITECTURE.md` | [A1-1164・タスク2] | 61行（`edit/` の注入） | 2811 | タスク10 |
| F-010 | 1. `PROJECT_ARCHITECTURE.md` | [62-024・タスク4] | 61行（`edit/→core/` の17ファイル） | 2812 | タスク10 |
| F-011 | 1. `PROJECT_ARCHITECTURE.md` | [A1-1229・タスク2] | 64行（規則どうしの import） | 2813 | タスク10 |
| F-012 | 1. `PROJECT_ARCHITECTURE.md` | [タスク2・30（5章に記載）] | 57行（`check/` の import） | 2814 | タスク10 |
| F-013 | 1. `PROJECT_ARCHITECTURE.md` | [タスク30（5章に記載）] | 58行「本線の列から外れる import は次の3種だけ。」 | 2815 | タスク10 |
| F-014 | 1. `PROJECT_ARCHITECTURE.md` | [タスク30（5章に記載）] | 63行（`core/` 内の import の向きは次だけ） | 2816 | タスク10 |
| F-015 | 2. `PROJECT_ARCHITECTURE.md` | [A2-562・タスク3] | 74行（スプライトデータ形式の識別子とその版 → `SpriteSerializer.js` だけ） | 2819 | タスク11 |
| F-016 | 2. `PROJECT_ARCHITECTURE.md` | [タスク30（5章に記載）] | 76行（再描画・UI同期のきっかけ）「`js/main.js` の `renderCurrentState` と各 `sync*` 関数・`applyMode`・`applySha`… | 2820 | タスク11 |
| F-017 | 3. `PROJECT_ARCHITECTURE.md` | [候補2・タスク30（5章に記載）・タスク19の確認] | 84行（複数のファイルに書き足す手順） | 2823 | タスク11 |
| F-018 | 3. `PROJECT_ARCHITECTURE.md` | [タスク30（5章に記載）] | 87行（自動テストの命名）「`<対象モジュール名>[.<観点>].test.js`」 | 2824 | タスク11 |
| F-019 | 3. `PROJECT_ARCHITECTURE.md` | [15-056・15-140・タスク6] | 91行「判定・通知・手順を変えたら、テストも直す」 | 2825 | タスク11 |
| F-020 | 3. `PROJECT_ARCHITECTURE.md` | [16-016・タスク6] | 86行の末尾か89行 | 2826 | タスク11 |
| F-021 | 3. `PROJECT_ARCHITECTURE.md` | [16-018・タスク6] | 90行（`console.warn` へ直接代入する3ファイル） | 2827 | タスク11 |
| F-022 | 3. `PROJECT_ARCHITECTURE.md` | [タスク30（5章に記載）] | 92行（テストを置かないもの）「描画・配線（DOM・Canvas・`indexedDB` に依存するもの。…）にはテストを置かない」 | 2828 | タスク11 |
| F-023 | 3. `PROJECT_ARCHITECTURE.md` | [A1-835・タスク5] | 93行付近（やらないこと） | 2829 | タスク11 |
| F-024 | 3. `PROJECT_ARCHITECTURE.md` | [A1-836・タスク5] | 93行（テストの自動実行のやらないこと） | 2830 | タスク11 |
| F-025 | 3. `PROJECT_ARCHITECTURE.md` | [候補5・タスク30・タスク5] | 108行（オプションバーの選択の件数の表示） | 2831 | タスク11 |
| F-026 | 3. `PROJECT_ARCHITECTURE.md` | [候補5・タスク30] | 111行（オプションバー全体を配線するクラス（まとまりごとの UI 部品を `js/main.js` が配線する）） | 2832 | タスク11 |
| F-027 | 3. `PROJECT_ARCHITECTURE.md` | [タスク30（5章に記載）] | 96行（エンジンとの約束） | 2833 | タスク11 |
| F-028 | 4. `PROJECT_CONSTITUTION.md` | [候補2] | 3章「決まりと手順はソースに書く」の「複数のファイルに書き足す手順は、その種類の一覧・表を持つファイルの先頭のコメントに書く」 | 2836 | タスク11 |
| F-029 | 5. リポジトリ外：`D:\ozlab\ozengine-web\oz\ENGINE_API.md` | [タスク30（5章に記載）] | 726行 | 2839 | タスク11 |
| F-030 | 6. `js/core/` | [29-009・タスク7・31（境目）] | `js/core/AltKeyGuard.js` クラスJSDoc `:18`「DOMの購読を含む小さな部品としてcore/に分けた（CanvasCursorTrackerと同じ理由）」 | 2843 | タスク1 |
| F-031 | 6. `js/core/` | [70-015・タスク7] | `js/core/CompoundPathRenderer.js` `:3-4` | 2845 | タスク1 |
| F-032 | 6. `js/core/` | [35-044・タスク7] | `js/core/CursorShapeRules.js` `:35` | 2847 | タスク1 |
| F-033 | 6. `js/core/` | [35-035・タスク7] | `js/core/CursorShapeRules.js` `CursorShapeInput` の JSDoc（`:17-19`） | 2848 | タスク1 |
| F-034 | 6. `js/core/` | [本体が控えた点・タスク7（要件4の確認推奨）] | `js/core/CursorShapeRules.js` `resolveCursorShape` の JSDoc `:54`「(7)欠番（図形ごとのハンドルの枝は消した）」 | 2849 | タスク1 |
| F-035 | 6. `js/core/` | [20-005・タスク7] | `js/core/DisplayState.js` `isFloatWindowsVisible`（`:78-81`）の JSDoc | 2851 | タスク1 |
| F-036 | 6. `js/core/` | [21-010・タスク4] | `js/core/GridSpacingRules.js` 先頭 `:1-4` | 2853 | タスク1 |
| F-037 | 6. `js/core/` | [21-012・タスク7] | `js/core/GridSpacingRules.js` 先頭 `:3-4` | 2854 | タスク1 |
| F-038 | 6. `js/core/` | [59-012・候補1・タスク4] | `js/core/GroupCollapseRules.js` `restoreCollapsed`（`:142-149`）の JSDoc | 2856 | タスク1 |
| F-039 | 6. `js/core/` | [58-008・タスク4] | `js/core/GroupSelectionRules.js` `resolveSelectedGroupIds` の JSDoc（`:28-35`） | 2858 | タスク1 |
| F-040 | 6. `js/core/` | [58-029・タスク8] | `js/core/GroupSelectionRules.js` 同 `:28-40` | 2859 | タスク1 |
| F-041 | 6. `js/core/` | [57-005・A1-1037・タスク3（5章に記載）] | `js/core/GroupTreeRules.js` `itemIdOf` の JSDoc（`:11`）「種類で分ける唯一の箇所」 | 2861 | タスク1 |
| F-042 | 6. `js/core/` | [57-028・タスク8] | `js/core/GroupTreeRules.js` 先頭 `:3`（置き場所の理由） | 2862 | タスク1 |
| F-043 | 6. `js/core/` | [A3-134・タスク9] | `js/core/InputTracker.js` `InputAssist` の `isPickingShape` の項目（`:150-153`） | 2864 | タスク2 |
| F-044 | 6. `js/core/` | [A3-2241・タスク9] | `js/core/InputTracker.js` クラスの JSDoc `:252` | 2865 | タスク2 |
| F-045 | 6. `js/core/` | [A3-077・タスク9] | `js/core/InputTracker.js` `selectAll`（`:799-804`）の JSDoc と選択の反転（`js/main.js` の `performInvertSelection`） | 2866 | タスク2 |
| F-046 | 6. `js/core/` | [A2-1027・候補1・タスク27] | `js/core/InputTracker.js` 範囲選択・全選択・クリック・選択の反転の4操作の記述（`:799-800`・`:1916`・`:2098`・`js/main.js:995`） | 2867 | タスク2 |
| F-047 | 6. `js/core/` | [A3-4700・候補1・タスク26] | `js/core/InputTracker.js` キー・カーソルの項 | 2868 | タスク8 |
| F-048 | 6. `js/core/` | [A2-1075・03-051・54-021・タスク3] | `js/core/InsertTargetRules.js` `resolveNextInsertTarget`（`:74-78`）の JSDoc | 2870 | タスク2 |
| F-049 | 6. `js/core/` | [54-012・タスク4] | `js/core/InsertTargetRules.js` `:2`・`:75`・`:113`（`resolveRowInsertTarget`） | 2871 | タスク2 |
| F-050 | 6. `js/core/` | [47-009・A2-069・タスク3] | `js/core/ItemAttributeRules.js` `resolveItems` の JSDoc（`:72〜79`）と先頭 `:2` | 2873 | タスク2 |
| F-051 | 6. `js/core/` | [47-042・タスク10] | `js/core/ItemStateRules.js` `listItemStates`（`:35-37`）の JSDoc | 2875 | タスク2 |
| F-052 | 6. `js/core/` | [A1-1257・タスク3] | `js/core/ItemStateRules.js` 先頭・`listItemStates` | 2876 | タスク2 |
| F-053 | 6. `js/core/` | [A1-1047・タスク10] | `js/core/ItemTreeRules.js` 先頭 `:4` | 2878 | タスク2 |
| F-054 | 6. `js/core/` | [A1-925・タスク11] | `js/core/ListDragRules.js` `resolveDropPlace`（`:84-85`） | 2880 | タスク2 |
| F-055 | 6. `js/core/` | [73-010・74-013・タスク11] | `js/core/MenuBarRules.js`・`js/core/MenuItemRules.js` `MenuBarRules.js:4`・`MenuItemRules.js:4`（`isCanvasManageLocked`） | 2882 | タスク3 |
| F-056 | 6. `js/core/` | [A3-6151・タスク11] | `js/core/MenuBarRules.js`・`js/core/MenuItemRules.js` `MenuItemRules.js:98` | 2883 | タスク3 |
| F-057 | 6. `js/core/` | [A3-6117・タスク4] | `js/core/MenuBarRules.js`・`js/core/MenuItemRules.js` `resolveMenuItemStates`（`:176-183`）の JSDoc | 2884 | タスク3 |
| F-058 | 6. `js/core/` | [41-015・タスク11] | `js/core/NudgeTargetRules.js` 先頭 `:4` | 2886 | タスク3 |
| F-059 | 6. `js/core/` | [18-022・タスク11・31（経緯・確定）] | `js/core/PointHitRules.js` `:102`「入力状態・カーソル・ホバーは`InputTracker`に残り、この規則だけをここに分けている」 | 2888 | タスク3 |
| F-060 | 6. `js/core/` | [A3-4046・タスク4] | `js/core/RotationRules.js` `toRotationTransform`（`:208-218`）の JSDoc | 2890 | タスク3 |
| F-061 | 6. `js/core/` | [A1-889・タスク12] | `js/core/RotationRules.js` `:259`（「図形ごとの今の角度の表示は無い」） | 2891 | タスク3 |
| F-062 | 6. `js/core/` | [A3-4028・タスク4] | `js/core/ScaleHandleRules.js` `:93`・`:109` | 2893 | タスク3 |
| F-063 | 6. `js/core/` | [27-021・タスク12・31（境目）] | `js/core/SelectionRules.js` 先頭 `:4`「…の複数から使うため独立させ、規則を`node --test`で確かめる」 | 2895 | タスク3 |
| F-064 | 6. `js/core/` | [10-009・タスク4] | `js/core/ShapeFactory.js` `:2`・`:49`・`:75` | 2897 | タスク3 |
| F-065 | 6. `js/core/` | [26-013・タスク4] | `js/core/StatusReadoutRules.js` `:3` | 2899 | タスク3 |
| F-066 | 6. `js/core/` | [30-006・タスク4] | `js/core/UnitSnapRules.js` 先頭 `:1-4`・`:34-35` | 2901 | タスク3 |
| F-067 | 6. `js/core/` | [30-021・タスク13] | `js/core/UnitSnapRules.js` 先頭 `:4` | 2902 | タスク3 |
| F-068 | 6. `js/core/` | [A1-848・タスク13] | `js/core/UnitSnapRules.js` `resolveUnitSnapStep`（`:32-33`）・`UnitSnapSettings.js` | 2903 | タスク3 |
| F-069 | 6. `js/core/` | [06-145・タスク3] | `js/core/VectorModel.js` `:3`・`:190〜196` | 2905 | タスク4 |
| F-070 | 6. `js/core/` | [03-025・タスク14] | `js/core/VectorModel.js` `getSelectedGroupIds`（`:447-450`）の JSDoc | 2906 | タスク4 |
| F-071 | 6. `js/core/` | [A2-087・タスク14] | `js/core/VectorModel.js` `getItems`（`:263`）の JSDoc | 2907 | タスク4 |
| F-072 | 6. `js/core/` | [A2-090・タスク14] | `js/core/VectorModel.js` `getEditableSelectedShapes`（`:301`）の JSDoc | 2908 | タスク4 |
| F-073 | 6. `js/core/` | [A3-650・タスク14] | `js/core/VectorModel.js` `addShapesWithNewIds`（`:1074`） | 2909 | タスク4 |
| F-074 | 6. `js/core/` | [68-012・タスク13・31（経緯・確定）] | `js/core/VertexDragRules.js` 先頭 `:4`「座標の組み立てを`InputTracker`から切り出し、…」 | 2911 | タスク4 |
| F-075 | 6. `js/core/` | [A3-122・タスク13] | `js/core/VertexDragRules.js` `buildVertexDragUpdates`（`:28-30`） | 2912 | タスク4 |
| F-076 | 6. `js/core/` | [A1-854・タスク13] | `js/core/VertexEditRules.js` `resolveDeleteRoute`（`:22`） | 2914 | タスク4 |
| F-077 | 6. `js/core/` | [A2-1020・タスク3] | `js/core/ViewTransform.js` クラスの JSDoc（`:7〜17`）と先頭 `:1〜4` | 2916 | タスク4 |
| F-078 | 7. `js/shapes/` | [12-586・候補1・タスク4] | 図形クラスの `isFillable`：`js/shapes/Rect.js:53-56`・`Line.js:45-48`・`Curve.js:56-59`・`Ellipse.js:98-100`・`Path.js:211-214` 各 `isFillable` の JSDoc | 2920 | タスク5 |
| F-079 | 7. `js/shapes/` | [タスク31（境目）] | `js/shapes/Ellipse.js` `toJSON` の JSDoc `:700-701`「（現状は`type`から一意に決まる固定値のため。／弧の角度編集を実装する際に保存対象へ加え、作業データ形式の版番号を上げる… | 2922 | タスク5 |
| F-080 | 7. `js/shapes/` | [A3-1174・A3-1190・タスク24] | `js/shapes/PathJoinRules.js` `assembleOpenPath`（`:367`）の JSDoc | 2924 | タスク5 |
| F-081 | 7. `js/shapes/` | [タスク35の追加検索（要件4）] | `js/shapes/PathJoinRules.js` `:30`「結合（ボタン・`J`）で間を埋める区間の種類（発注者の決定：直線）」 | 2925 | タスク5 |
| F-082 | 7. `js/shapes/` | [A1-877・タスク24] | `js/shapes/PathSegmentKindRules.js` `planSegmentKindSwitch`（`:227`）の JSDoc | 2927 | タスク5 |
| F-083 | 7. `js/shapes/` | [A1-935・タスク24] | `js/shapes/PathSplitRules.js` `planSplitAtVertices`（`:233`） | 2929 | タスク5 |
| F-084 | 7. `js/shapes/` | [A3-5530・タスク24] | `js/shapes/PathSplitRules.js` `planSegmentDeletion`（`:259`） | 2930 | タスク5 |
| F-085 | 7. `js/shapes/` | [12-575・A3-5556・タスク24・35（境目）] | `js/shapes/PathSplitRules.js` `collectEntries` の JSDoc `:50-51` 末尾「4つ目が要るときに括り直しを検討する。」 | 2931 | タスク5 |
| F-086 | 7. `js/shapes/` | [12-050・タスク25] | `js/shapes/ShapeGeometry.js` `:4` | 2933 | タスク5 |
| F-087 | 7. `js/shapes/` | [本体が控えた点・タスク25] | `js/shapes/VertexSnapRules.js` `isVertexSnapDrawEndShapeType` の JSDoc `:102`「（発注者の決定 2026-11-27）」 | 2935 | タスク5 |
| F-088 | 8. `js/io/` | [15-127・タスク19・32（境目）] | `js/io/CanvasStorage.js` `DATABASE_CONFIG` の JSDoc `:15-16`「（版を上げる際は、自タブの接続を閉じる処理の追加を検討する）」 | 2939 | タスク6 |
| F-089 | 8. `js/io/` | [A2-562・タスク3] | `js/io/CodeExporter.js` 先頭 `:2`（責務：スプライトJS（ESモジュール）のテキストの形） | 2941 | タスク6 |
| F-090 | 8. `js/io/` | [A2-687・タスク5] | `js/io/CodeExporter.js` 同先頭 | 2942 | タスク6 |
| F-091 | 8. `js/io/` | [A1-812・タスク19] | `js/io/DrawElementReader.js` `toShapeData`（`:255-257`）の JSDoc | 2944 | タスク6 |
| F-092 | 8. `js/io/` | [A3-3150・候補1・タスク4] | `js/io/SpriteSerializer.js` `computeShapesBounds`（`:394`。JSDoc `:387-393`） | 2946 | タスク6 |
| F-093 | 8. `js/io/` | [A2-593・タスク20] | `js/io/SpriteSerializer.js` `DrawElement` typedef（`:56`） | 2947 | タスク6 |
| F-094 | 8. `js/io/` | [A1-815・タスク20] | `js/io/SpriteSerializer.js` `stringify`（`:412-413`） | 2948 | タスク6 |
| F-095 | 8. `js/io/` | [A2-635・タスク20] | `js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION` の JSDoc `:23` | 2949 | タスク6 |
| F-096 | 8. `js/io/` | [タスク32（境目）] | `js/io/SpriteSerializer.js` `:18-20` の版ごとの「足した」（版3・版4・版5） | 2950 | タスク6 |
| F-097 | 9. `js/edit/` | [14-1077・14-1075・タスク15] | `js/edit/CanvasLibrary.js` `start` の JSDoc（`:376-384`・`:379`） | 2954 | タスク7 |
| F-098 | 9. `js/edit/` | [14-1132・タスク16] | `js/edit/CompoundPathEditor.js` `:18-19` | 2956 | タスク7 |
| F-099 | 9. `js/edit/` | [A3-540・タスク16] | `js/edit/CompoundPathEditor.js` `toggle` の JSDoc（`:54`） | 2957 | タスク7 |
| F-100 | 9. `js/edit/` | [A1-926・タスク16] | `js/edit/ItemStateEditor.js` `:19-20`・`toggleSolo`（`:84`） | 2959 | タスク7 |
| F-101 | 9. `js/edit/` | [タスク32（経緯・確定）] | `js/edit/NudgeEditor.js` クラスの JSDoc `:14`「（発注者の決定。座標が小数の図形は小数のまま動く）」 | 2961 | タスク7 |
| F-102 | 9. `js/edit/` | [A3-3533・タスク17] | `js/edit/PathCornerEditor.js` `:18`・`:25` | 2963 | タスク7 |
| F-103 | 9. `js/edit/` | [A1-904・タスク17] | `js/edit/ShapeAlignEditor.js`・`js/edit/ShapeAlignRules.js` `ShapeAlignEditor.js:35`・`ShapeAlignRules.js:158` | 2965 | タスク7 |
| F-104 | 9. `js/edit/` | [14-768・タスク18] | `js/edit/StylePanelRules.js` 先頭の責務 `:2-3`「…を、手順を持つ`ShapeStyleEditor`と分けて担う」 | 2967 | タスク7 |
| F-105 | 9. `js/edit/` | [A3-4070・タスク17] | `js/edit/ShapeExtentReader.js` `:48`・`:50` | 2969 | タスク7 |
| F-106 | 9. `js/edit/` | [A3-576・A3-579（相手側はOK）・タスク18] | `js/edit/SnapshotAdapter.js` `restore` の JSDoc（`:83`） | 2971 | タスク7 |
| F-107 | 10. `js/palette/` | [A1-1113・13-515・タスク21] | `js/palette/CanvasPalette.js` 先頭4行 | 2975 | タスク8 |
| F-108 | 10. `js/palette/` | [A3-4570・タスク21] | `js/palette/ItemListPanel.js` `■構成`（`:120`）「パネル・行に`tabindex`を付けず、`mousedown`を`preventDefault()`しない（数値の欄などのフォーカスが外れて確定するた… | 2977 | タスク8 |
| F-109 | 10. `js/palette/` | [候補6・タスク32（経緯・確定）] | `js/palette/ItemListPanel.js` コンストラクタの `//`（`:229`）「mousedownはpreventDefaultしない（今のキャンバスと同じ、他の欄の確定を妨げない）」 | 2978 | タスク8 |
| F-110 | 10. `js/palette/` | [A3-6169・タスク21] | `js/palette/MenuBar.js` `:77-78` | 2980 | タスク8 |
| F-111 | 10. `js/palette/` | [A1-958（要件2）・タスク21] | `js/palette/MenuBar.js` `MenuBar` クラスの JSDoc（`:71`・`:76`） | 2981 | タスク8 |
| F-112 | 10. `js/palette/` | [A3-3595・タスク22] | `js/palette/OptionBarCornerGroup.js` `:50-51` | 2983 | タスク8 |
| F-113 | 10. `js/palette/` | [候補5・タスク30] | `js/palette/OptionBarStyleGroup.js` `:61` | 2985 | タスク8 |
| F-114 | 10. `js/palette/` | [A3-2585・A3-2605・A3-2773・タスク22] | `js/palette/UnitSnapGroup.js` 「■まとまりの構成」（`:38-44`） | 2987 | タスク8 |
| F-115 | 11. `js/wiring/` | [A3-4700・候補1・タスク26] | `js/wiring/ItemListRowDrag.js` クラスの JSDoc `:21` | 2991 | タスク8 |
| F-116 | 11. `js/wiring/` | [36-021・タスク26] | `js/wiring/ItemListWiring.js` 先頭 `:4` | 2993 | タスク8 |
| F-117 | 11. `js/wiring/` | [A3-4598・タスク26] | `js/wiring/ItemListWiring.js` `constructor`（`:90`） | 2994 | タスク8 |
| F-118 | 11. `js/wiring/` | [75-020・タスク26] | `js/wiring/MenuBarWiring.js` `■置き場所`（`:41-43`） | 2996 | タスク8 |
| F-119 | 11. `js/wiring/` | [72-031・タスク26] | `js/wiring/SidePanelWiring.js` 先頭 `:4` | 2998 | タスク8 |
| F-120 | 11. `js/wiring/` | [01-071・A2-637・タスク26] | `js/wiring/ToolIconWiring.js` `drawToolIcons`（`:44`・`:49`）の JSDoc | 3000 | タスク8 |
| F-121 | 12. `js/main.js` | [A3-002・タスク4] | `renderCurrentState`（`:242`）の JSDoc | 3003 | タスク9 |
| F-122 | 12. `js/main.js` | [01-146・タスク27] | `syncLoadingCover`（`:610`）の JSDoc | 3004 | タスク9 |
| F-123 | 12. `js/main.js` | [A2-1027・候補1・タスク27] | `performInvertSelection`（`:995`） | 3005 | タスク9 |
| F-124 | 12. `js/main.js` | [タスク32（境目）] | `:1226-1227`「…現状でも描画はされるが、それは副作用への偶然の依存であり、／将来その通知を「値が変化した場合のみ」に最適化すると起動直後に何も描画されなくなる。」 | 3006 | タスク9 |
| F-125 | 12. `js/main.js` | [タスク32（境目）] | 先頭 `:3`「判定ロジック・作業データの中身の解釈は持たず、持たせる必要が生じたら別モジュールへ分離する（…）」 | 3007 | タスク9 |
| F-126 | 13. `index.html` | [タスク32（経緯・確定）] | `:39`「`--canvas-list-initial-rows: 5;   /* 初期に見えるキャンバスの行の数（発注者の決定、2026-11-30） */`」 | 3010 | タスク9 |
| F-127 | 13. `index.html` | [A3-6020・01-011・タスク4] | `:18-23`（画面の領域の寸法の唯一の定義箇所） | 3011 | タスク9 |
| F-128 | 13. `index.html` | [01-086・01-162・タスク28] | `index.html:5`（一般則） | 3012 | タスク9 |
| F-129 | 13. `index.html` | [候補2・タスク30] | `:487-489`（オプションバーのまとまりを足す手順）・`:1084`（右のパネルの列へパネルを足す手順）。資料3章84行の項のとおり、資料側を直す案(A)なら変更なし。案(B… | 3013 | タスク9 |
| F-130 | 14. `test/` | [タスク33（経緯・確定）] | `test/core/GridSpacingRules.test.js` `:10`「切り出し前の`CanvasManager.#drawGrid`の式の書き写し（参照用）。」 | 3017 | タスク9 |
| F-131 | 14. `test/` | [タスク33（経緯・確定）] | `test/io/SpriteSerializer.items.test.js` `:93`「本作業の前の値を文字どおり固定した期待値（makeShapes の elements）。」 | 3019 | タスク9 |
| F-132 | 14. `test/` | [候補6・タスク33（経緯・確定）] | `test/io/SpriteSerializer.items.test.js` `:28`「今までのJS」 | 3020 | タスク9 |
| F-133 | 14. `test/` | [候補6・タスク33（経緯・確定）] | 「今までのJS」（候補6。`source` を持つJSの呼び名） `test/io/FileContentReader.elements.test.js:3`（「`source`のあるJS（今までのJS）を今までどおり`source`だけから戻す… | 3022 | タスク9 |
| F-134 | 14. `test/` | [16-143・タスク29] | `test/shapes/Ellipse.test.js` `describe('Ellipse.hitTest', …)` の直前のコメント（`:211-213`） | 3024 | タスク9 |
| F-135 | 14. `test/` | [候補4・タスク33] | `test/shapes/PathSegmentKindRules.test.js` 先頭（1行目から `import`。JSDoc コメント自体が無い） | 3026 | タスク9 |

### 項目ごとの方針（計画で決めたこと。ほかの項目は要件1〜4と「案」のとおり、事実を確かめて直す）
*   **書き足す手順の置き場（F-017・F-028・F-129）**：REQ の【前提】の案A。憲法の新しい文の括弧だけは、発注者の決定（2026-12-02、計画の修正のセッション）で REQ の文から変える：REQ の「（JSDoc・HTML のコメント）」を「（JSDoc・HTML・CSS のコメント）」にする（理由：オプションバーのまとまりを足す手順の置き場は `index.html` の `<style>` の中の CSS のコメント（487〜489行）で、REQ の「HTML のコメント」と実際が違ったため）。すなわち `PROJECT_CONSTITUTION.md` 25行の「複数のファイルに書き足す手順（種類を1つ足すときの書き足す所など）は、その種類の一覧・表を持つファイルの先頭のコメントに書く。」を、「複数のファイルに書き足す手順（種類を1つ足すときの書き足す所など）は、その種類の一覧・表を持つファイルの、先頭のコメントか、その一覧・表の直前のコメント（JSDoc・HTML・CSS のコメント）に書く。」にする（25行のほかの文・ほかの行は変えない）。`PROJECT_ARCHITECTURE.md` 10行の括弧書き「（その種類の一覧・表を持つファイルの先頭のコメント）」と84行を、憲法と同じ意味（先頭のコメントか、一覧・表の直前のコメント。コメントは JSDoc・HTML・CSS のいずれか）に直す（10行の例：「（その種類の一覧・表を持つファイルの、先頭のコメントか一覧・表の直前のコメント。JSDoc・HTML・CSS のコメント）」。括弧の入れ子を避けるかは10行の書きぶりに合わせてよい）。84行に挙げる置き場（計画の修正の時点の `HEAD`＝`d3d7561` で確かめた。タスク11で引き直す）：図形種別の追加 → `js/core/ShapeFactory.js` の先頭（責務定義の直後のブロックコメント「図形種別の追加手順」）、作業データの版の追加 → `js/io/DocumentSerializer.js` の `MIGRATIONS` の JSDoc（「版を追加する手順」）、書き出しの描画要素の `kind` の追加 → `js/io/SpriteSerializer.js` の `SHAPE_RANGE_BY_KIND` の JSDoc、オプションバーのまとまりの追加 → `index.html` の `<style>` の中の `.toolbar-group` の直前の CSS のコメント（487〜489行の `/* … */`）、右のパネルの列のパネルの追加 → `index.html` の `<aside id="side-panel-column">` の直前の HTML のコメント（1084〜1087行の `<!-- … -->`）。84行では、それぞれのコメントの種類（JSDoc・CSS のコメント・HTML のコメント）を置き場どおりに書く。ほかに同じ形（複数のファイルに書き足す手順）のコメントがあるかを `grep -rn "手順\|を足すときは\|追加するときは" js index.html` で探し、見つかれば84行に挙げ、4章に記録する（1つのファイルの中だけで済む「〜を足すときは…」の条件の文は手順に当たらない）。ソースのコメントは動かさない（F-129 は直さない）。
*   **エンジン側（F-027・F-029）**：資料96行は変えない。リポジトリ外の `ENGINE_API.md` は扱わない（発注者がエンジン側で直す）。どちらも4章に「直さなかった」と書く。
*   **資料3章「無い機能・やらないこと」とソースの重なり（F-025・F-026・F-113）**：資料の側を直し、`js/palette/OptionBarStyleGroup.js:61` のコメント（「オプションバーに「選択中：n個」「次に描く図形」の表示は無い。」）は変えない（F-113 は直さない）。108行（「オプションバーの選択の件数の表示（選択の有無はキャンバス上のハンドルで見分ける）。」）は、次の (a)・(b) のどちらかに限る（どちらにも当たらなければ、下の3つ目の点のとおり止める）：
    *   (a) 項目のうちソース（`OptionBarStyleGroup.js:61`）と重なる部分（オプションバーの選択の件数の表示が無いこと）は消し、資料にしか無い事実（選択がキャンバス上のハンドルで示されること）は「無い機能」としてではない形で残す。残す先は資料の記載基準（6〜14行。層の地図・責務の持ち主・ソースの引き方だけ）に合う行に限る。
    *   (b) 残す事実（選択の有無はキャンバス上のハンドルで見分ける）がすでにソースにあるときに限り、項目ごと消す（例：`js/core/CanvasManager.js:2` の先頭の責務定義の「頂点のハンドル・選択全体の外枠とそのハンドル」の記述で足りると判断したとき）。このとき4章の F-025 の行の理由に、その事実がある `ファイル:行` を書く。
    *   (a) の残し方が見つからず、(b) の残す事実もソースに無いとき（資料にもソースにも残す先が無いとき）は、108行を消さず（変えず）、F-025 の作業を止めて5章に挙げ、発注者の判断を仰ぐ（実装の最終報告で「質問:」として返す）。推測で消したり、置き場を作ったりしない。
    *   「選択を示す表示が無い」「選択の有無を示す表示は無い」の形の文は書かない。実際には、キャンバス上のハンドルが選択を示し（`js/core/CanvasManager.js` が頂点のハンドル・選択全体の外枠とそのハンドルを描く。先頭の責務定義 `:2`）、一覧のパネルも選ばれた行を表示する（`js/palette/ItemListPanel.js:48` の `@property {boolean} selected 表示中の選択`、`:367-368` で行に `selected` のクラスを付ける）。
    *   確かめ方：書く前に、`js/palette/ItemListPanel.js` の行の `selected` の型と `selected` のクラスを付ける処理、`js/core/CanvasManager.js` のハンドルを描く処理を今の `HEAD` で開き、書く文（または消す理由）がこの2つの事実と食い違わないことを確かめる。あわせて `grep -rn "ハンドルで見分け\|選択の有無\|ハンドル" js index.html` で、残す事実がすでにソースに書いてあるかを確かめる（`ハンドル` は `js/core/CanvasManager.js` の先頭の責務定義 `:2` などの「頂点のハンドル」「外枠とそのハンドル」の記述に当たる語。当たった行のうち、選択されたものにハンドルが出ることを述べる行を見る）。書いてあり、それで足りると判断すれば (b) とする（理由に `ファイル:行` を書く）。書いてなく、(a) の残し方も見つからなければ、上のとおり作業を止めて5章に挙げ、質問として返す。
    *   111行（F-026）は括弧の中を消して「オプションバー全体を配線するクラス。」にする。
*   **F-015（資料74行）**：資料は変えない。書き出した JS をゲームが `import` して描く位置づけは、持ち主のコメント（`js/io/CodeExporter.js`。F-089）に書く。
*   **F-002（構成図に入口の3つ）**：`js/main.js`・`index.html`・`sprite-check.html` を、それぞれ「入口」と分かる短い説明で構成図に足す。理由：構成図はすでにルート直下のファイル（`PROJECT_CONSTITUTION.md`・`PROJECT_ARCHITECTURE.md`）を載せている（資料36〜37行）。`main.js` は資料49行の import の本線（`main.js → edit/ → …`）で層の起点として扱われている。入口の3つを載せるのは、この地図の形に沿う。説明は「エディタの入口」「スプライト確認用ページの入口」程度に留め、責務の中身は書かない。
*   **F-003・F-008・F-010（資料1章）**：F-003 は、3章「アイコンの絵」の項に「本アプリ自身の UI 用」、1章の import の向きに `wiring/` が `asset/sprite/` を import することがあるので、資料に重ねて書かず「直さなかった」とする（33行を直す場合は、その行を指す形に留める）。F-008 は51行の「`core/` は `edit/` を import しない」に含まれ、個別のファイル名を足すことになるので直さない。F-010 は個別のファイル名（`GroupEditor`・`ShapeOrderEditor`）を足すことになるので直さない。
*   **F-009（資料61行）**：計画の時点で `js/edit/` は `editRecorder` を受け取るファイルが15、`historyManager` を受け取るファイルが1（`grep -ln`）。61行の「`VectorModel`・`HistoryManager` は注入で受け取る」は、履歴を `beginEdit`・`commitEdit` だけの口で受け取るものが多い事実に合わせて、概念の語で短く直す（個別のファイル名・件数は足さない）。
*   **F-034（`CursorShapeRules` の「(7)欠番」）**：`(8)`〜`(10)` を指す参照を `grep -rn` で `js/`・`test/` のコメントとテストの名前から探し、無ければ「(7)欠番…」の行を消して `(8)`→`(7)`・`(9)`→`(8)`・`(10)`→`(9)` と詰める。参照があれば、詰めずに「(7)は無い」と今の形だけにする（テストの名前は変えない）。
*   **F-045・F-046・F-123（選択の操作と変えられる図形）**：「範囲選択・全選択・クリック・選択の反転が変えられる図形だけを対象にする」まとめは、持ち主の1か所＝`js/core/VectorModel.js` の `getEditableShapes` の JSDoc（使い手の列挙に、今は「選択の反転」が無い）に足す（F-046。タスク2）。各操作の JSDoc は今も `getEditableShapes` を使う旨を書いているので、そこへは重ねない。「複合パスは見ず、図形ごとに判定する」は、`InputTracker` の `selectAll` の JSDoc に足し（F-045。タスク2）、`js/main.js` の `performInvertSelection` の JSDoc に足す（F-123。タスク9）。事実（`setSelection` に渡す id の組が複合パスを見ないこと）は各関数の処理で確かめる。
*   **F-047・F-115（行のドラッグ中の `Space`）**：2つともタスク8で一緒に扱う。書く先を `js/wiring/ItemListRowDrag.js` のクラスの JSDoc の1か所に決める（行のドラッグを知るのは `wiring/` で、`InputTracker` は行のドラッグを知らない）。F-047 は `js/core/InputTracker.js` を変えず「直さなかった（書く先は F-115 の1か所）」とし、F-115 で、`InputTracker` の `Space` の処理と `ItemListRowDrag` の capture の `mousedown` を読んで、「カーソルの形だけが変わる（パンは始まらない）」ことを確かめてから書く。
*   **F-055（`MenuBarRules`・`MenuItemRules` の置く理由）**：理由の本体は `js/core/SidePanelLayoutRules.js:4`（「`palette/`は何もimportしない。判定・計算は`core/`に置き…」）にあり、2ファイルはそこを指している。同じ文を2ファイルへ写さない。`SidePanelLayoutRules.js:4` で足りるなら「直さなかった」とし、足りない部分があれば2ファイルではなく `SidePanelLayoutRules.js` の側に足すかを判断する（足すときはそのファイルも対象に含め、4章に書く）。
*   **F-067（`UnitSnapRules` 先頭の案内）**：直さない。`UnitSnapRules` は修飾キー・吸い付きを知らない規則（先頭 `:3`）で、丸める箇所の一覧・`Ctrl` を見る時点・吸い付きとの優先は `InputTracker` の JSDoc にある（調査RESの案の「`OK（場所違い）` と読み替える」側）。4章に置き場の `ファイル:行` を書く。
*   **F-078（`isFillable` の規則の置き場）**：5つの図形クラスに同じ文を写さない。1か所に決める：`js/core/ShapeFactory.js` の先頭の「図形種別の追加手順」1.の契約の注記（`hitTestFill` の注記の並び）に「塗れるかは `isFillable()` だけが決め、ほかのモジュールは種別から塗れるかを決めない」の形で足すことを第一の案とする（タスク5は `ShapeFactory.js` もこの注記に限って変えてよい）。読む側（`CompoundPathRules.js:3`・`PointHitRules.js:57`・`StylePanelRules.js:131`）がすでに `isFillable()` を通して読む旨を書いていることを確かめ、足りていれば「直さなかった」でもよい。
*   **F-095・F-096（`SpriteSerializer` の版の台帳）**：F-096 は、`:18-20` の版ごとの「足した」「版を上げた」を、各版が持つもの（「版3以降は…を持つ」）と版を分けた理由の今の形の文に直す（中身の事実は変えない）。F-095 は直さない（版の番号の例は版の台帳 `:18-20` にあり、重ねない）。
*   **F-110（`MenuBar` のメニュー・項目の数）**：数は書かない（項目の定義は `core/MenuItemRules` にあり、数を写すと変えたときに食い違う）。「直さなかった」とし、理由を書く。
*   **F-120（`ToolIconWiring`）**：(1)「アイコンの定義はスプライトJSの1か所」は `drawToolIcons` の JSDoc に足す。(2)「`checkFormat` が版2を受理する」は `ToolIconWiring` が `checkFormat` を通さないので書かない（受理する版は `js/io/SpriteSerializer.js` の版の台帳にある）。
*   **F-133（「今までのJS」）**：コメントの行だけを直す。テストの名前（`describe`・`it`・`test` に渡す文字列）にある「今までのJS」「今までどおり」は REQ により変えない。
*   **F-041（`itemIdOf` の「唯一の箇所」）**：コメントを実コードの事実に合わせて直す。`VectorModel.js`・`ItemAttributeRules.js`・`GroupSelectionRules.js` の同じ式（コードの重複）は直さず、5章に挙げる（下の5章に計画の時点で挙げた）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`・`./js/shapes/`・`./js/io/`・`./js/edit/`・`./js/palette/`・`./js/wiring/`・`./js/main.js`・`./index.html`・`./test/`（いずれもコメントだけ）、`./PROJECT_ARCHITECTURE.md`（1〜3章と冒頭の記載基準）、`./PROJECT_CONSTITUTION.md`（25行の1文だけ）
*   **関連する論理クラス**: 対応表の「直す場所」に挙がるファイル・クラス・関数（例：`InputTracker`・`VectorModel`・`ShapeFactory`・`SpriteSerializer`・`CodeExporter`・`ItemListRowDrag`）。新しいクラス・ファイルは作らない。

### 参照する責務
*   **資料の記載基準（`PROJECT_ARCHITECTURE.md` 6〜14行）**：資料は入口の地図。書くのは層の地図・責務の持ち主・ソースの引き方だけ。ファイルの責務（先頭の責務定義）・関数と型の中身（JSDoc）・ファイルをまたぐ決まり（守る側の JSDoc）・複数のファイルに書き足す手順はソースに書く。経緯は書かない。同じ事実は1か所にだけ書く。誤った記述は直すか消す。
*   **憲法3章**：全 `.js` の最先頭に単一の責務を JSDoc で3行以内。責務を逸脱するロジックを足さない。クラス・関数・データ構造に JSDoc。ファイルをまたぐ決まりは守る側の関数・型の JSDoc に書く。責務の持ち主に挙げた概念は持ち主の外で書かない。
*   **層の地図（資料1章）の要点**：`core/`＝横断的な処理・状態を持たない規則・状態を持つ設定と表示専用の状態・レンダラー・小さな部品。`shapes/`＝図形種別ごとのデータ・描画・当たり判定・相互変換（図形クラス／共通の関数／図形をまたぐ規則）。`palette/`＝自己完結する UI 部品（何も import しない）。`wiring/`＝DOM の購読・同期の配線（判定・計算の規則を持たない）。`edit/`＝`io/`・`core/` を組み合わせて図形一式を扱う手順（DOM・図形種別の分岐・操作モードを知らない。状態を持つ依存は注入）。`io/`＝作業データ形式の変換・スプライトの組み立て・ファイルの中身の判別・保存先とファイルの読み書き。`check/`＝スプライト確認用ページ。`test/`＝自動テスト（`node --test`）。
*   **責務の持ち主（資料2章）**：画面の配置の値 → `index.html` の `:root`・`body`／作業データの形式と版 → `js/io/DocumentSerializer.js`／スプライトデータ形式の識別子と版 → `js/io/SpriteSerializer.js`／履歴の積み方 → `HistoryManager` の `beginEdit`・`commitEdit`／再描画・UI 同期のきっかけ → `js/main.js` の `renderCurrentState` ほか／キャンバス要素の大きさを使う計算 → `js/main.js` ほか（資料77行）。コメントを直すときも、これらの概念を持ち主の外のコメントに書き写さない。
*   各ファイルの責務は、そのファイルの先頭の責務定義を正とする（タスクで開いたファイルの先頭を読む）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   本作業の目的そのものとして、タスク10（1章：F-001〜F-014）とタスク11（冒頭の記載基準10行・2章・3章：F-015〜F-027）で資料を直す。中身は上の対応表・項目ごとの方針のとおり。ほかのタスクでは資料を書き換えない。
*   層の地図・責務の持ち主の構造（フォルダ・import の向き・持ち主）は変わらない。それ以外の資料の更新は行わない。

## 3. タスクリスト
*   **全タスク共通の手順**（各タスクの作業内容に含む）：
    1.  対応表で担当の `F-nnn` の「調査RESの行」を `sed -n` で読む（その行だけ）。
    2.  項目ごとに、根拠の `ファイル:行` を今の `HEAD` で引き直して開き、書く事実を、対象の処理と呼び出し元・使い手で確かめてから直す（要件1）。2章の「項目ごとの方針」に挙がった項目はそれに従う。
    3.  同じ事実がほかのコメントに無いかを `grep -rn` で確かめ、重ねて書かない（要件1）。
    4.  ソースのタスクでは、2章の要件3の確かめ方（差分がコメントだけ・先頭3行・JSDoc の記載漏れが無い）を行い、`node --test` が全件合格することを確かめる。
    5.  4章の当該タスクの欄に、担当の `F-nnn` を漏れなく1行ずつ、要件4の形で書く。出力された要件3の目視の行・`node --test` の件数も書く。コードの重複・不具合・一覧外で気づいたことは5章に書く。
    6.  タスクのチェックボックスを `[x]` にする。
*   [x] タスク1: `js/core/` のコメント（1）AltKeyGuard〜GroupTreeRules（F-030〜F-042、13項目）
    *   **対象ファイル** :
        *   `./js/core/AltKeyGuard.js`・`./js/core/CompoundPathRenderer.js`・`./js/core/CursorShapeRules.js`・`./js/core/DisplayState.js`・`./js/core/GridSpacingRules.js`・`./js/core/GroupCollapseRules.js`・`./js/core/GroupSelectionRules.js`・`./js/core/GroupTreeRules.js` :（更新：コメントのみ）
    *   **作業内容** :
        *   共通の手順1〜6で F-030〜F-042 を直す。F-034 は2章の方針（番号を詰めるか）に従う。F-041 は「唯一の箇所」を実コードの事実に合わせ、`:15` の「`itemIdOf` を定義するのは `GroupTreeRules` だけ」は残す。F-036・F-037 は先頭が3行を超えるなら主な関数（`computeGridSpacing` など）の JSDoc に書く。F-030 は過去形「分けた」を今の形にする。JSDoc（`@param`・`@returns`）の形を崩さない。
*   [x] タスク2: `js/core/` のコメント（2）InputTracker〜ListDragRules（F-043〜F-054。F-047 を除く。11項目）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js`・`./js/core/VectorModel.js`（F-046 の `getEditableShapes` の JSDoc だけ）・`./js/core/InsertTargetRules.js`・`./js/core/ItemAttributeRules.js`・`./js/core/ItemStateRules.js`・`./js/core/ItemTreeRules.js`・`./js/core/ListDragRules.js` :（更新：コメントのみ）
    *   **作業内容** :
        *   共通の手順1〜6で F-043〜F-054（F-047 を除く）を直す。F-047 はタスク8で F-115 と一緒に扱うので、本タスクでは扱わず4章にも書かない。F-045・F-046 は2章の方針に従う（F-046 は `VectorModel.getEditableShapes` の JSDoc、F-045 は `selectAll` の JSDoc）。F-052 は `js/edit/ItemStateEditor.js:12` の「`edit/` 内の例外」が全体の趣旨を書いているかを読んで決める（足すときは先頭が3行を超えないよう、`listItemStates` などの JSDoc に書く）。F-053 は `main.js` に置かない理由が実コードで成り立つか（`main.js` が `ItemTreeRules` の判定を持たないか）を確かめてから書く。
*   [x] タスク3: `js/core/` のコメント（3）MenuBarRules〜UnitSnapRules（F-055〜F-068、14項目）
    *   **対象ファイル** :
        *   `./js/core/MenuBarRules.js`・`./js/core/MenuItemRules.js`・`./js/core/NudgeTargetRules.js`・`./js/core/PointHitRules.js`・`./js/core/RotationRules.js`・`./js/core/ScaleHandleRules.js`・`./js/core/SelectionRules.js`・`./js/core/ShapeFactory.js`・`./js/core/StatusReadoutRules.js`・`./js/core/UnitSnapRules.js`・`./js/core/UnitSnapSettings.js` :（更新：コメントのみ。F-055 で `./js/core/SidePanelLayoutRules.js` に足すと決めた場合はそれも含む）
    *   **作業内容** :
        *   共通の手順1〜6で F-055〜F-068 を直す。F-055・F-067 は2章の方針に従う。F-059 は前の置き場と比べる言い方を今の形にする。F-063 は「独立させ」を今の形にし、括弧の対比は実コードの使い手（`grep -rn "PointHitRules\|ToolRules" js --include=*.js` の import）で確かめてから足す。F-058 の「`InputTracker` は矢印キーの経路に関わらない」は `InputTracker.js` を `Arrow` で検索して確かめる。先頭が3行に収まらない中身は主な関数の JSDoc に書く（`NudgeTargetRules`・`SelectionRules`・`UnitSnapRules` は今3行）。
*   [x] タスク4: `js/core/` のコメント（4）VectorModel〜ViewTransform（F-069〜F-077、9項目）
    *   **対象ファイル** :
        *   `./js/core/VectorModel.js`・`./js/core/VertexDragRules.js`・`./js/core/VertexEditRules.js`・`./js/core/ViewTransform.js` :（更新：コメントのみ）
    *   **作業内容** :
        *   共通の手順1〜6で F-069〜F-077 を直す。F-074 は「切り出し」を今の形にし、理由は資料・方針を指さず今のコードの事実（`InputTracker` は DOM・`DragTracker` に依存し `node --test` で呼べないため、座標の組み立てを規則として置いて確かめる、など。`InputTracker.js` の import と先頭で確かめる）で書く（先頭3行以内。収まらなければ `buildVertexDragUpdates` の JSDoc へ）。F-073 は `addShapesWithNewIds` の処理で、表示・ロックの状態と描き込む先がそれぞれどうなるかを確かめてから直す。F-077 は `ViewTransform` が図形データに触れないことを処理で確かめてから書く。
*   [x] タスク5: `js/shapes/` のコメント（F-078〜F-087、10項目）
    *   **対象ファイル** :
        *   `./js/shapes/Ellipse.js`・`./js/shapes/PathJoinRules.js`・`./js/shapes/PathSegmentKindRules.js`・`./js/shapes/PathSplitRules.js`・`./js/shapes/ShapeGeometry.js`・`./js/shapes/VertexSnapRules.js` :（更新：コメントのみ）
        *   `./js/core/ShapeFactory.js` :（更新：F-078 を2章の方針で書く場合に限り、先頭の「図形種別の追加手順」の注記だけ）
    *   **作業内容** :
        *   共通の手順1〜6で F-078〜F-087 を直す。F-078 は2章の方針に従い、5つの図形クラスへ同じ文を写さない。F-079 は約束の中身（出力するときは保存対象へ加え、作業データの版を上げる）を変えず、「現状は」「実装する際に」を今の形にする。F-080 は資料の章を指さず、`Path` のコメントの指し先（`ファイル`と`クラス・関数`）で書く。F-081・F-087 は決定の出所の括弧を消す（理由の文は残す）。F-085 は「検討する」の一文を消す。
*   [x] タスク6: `js/io/` のコメント（F-088〜F-096、9項目）
    *   **対象ファイル** :
        *   `./js/io/CanvasStorage.js`・`./js/io/CodeExporter.js`・`./js/io/DrawElementReader.js`・`./js/io/SpriteSerializer.js` :（更新：コメントのみ）
    *   **作業内容** :
        *   共通の手順1〜6で F-088〜F-096 を直す。F-089・F-090 は `CodeExporter` の先頭（今2行）に3行以内で収まる分だけを書き、収まらない分は `toModuleText` などの主な関数の JSDoc に書く。F-090 の生成の経路の名前（`Path.fromJSON` など）は、案のとおりとせず、実際の呼び出しの列（`grep -rn "toModuleText\|SpriteSerializer.serialize" js`）で確かめた名前で書く。F-089 は F-015（資料74行）の書く先を兼ねる。F-095・F-096 は2章の方針に従う。F-088 は「検討する」を書き手が守る条件の文にする。
*   [x] タスク7: `js/edit/` のコメント（F-097〜F-106、10項目）
    *   **対象ファイル** :
        *   `./js/edit/CanvasLibrary.js`・`./js/edit/CompoundPathEditor.js`・`./js/edit/ItemStateEditor.js`・`./js/edit/NudgeEditor.js`・`./js/edit/PathCornerEditor.js`・`./js/edit/ShapeAlignEditor.js`・`./js/edit/ShapeAlignRules.js`・`./js/edit/StylePanelRules.js`・`./js/edit/ShapeExtentReader.js`・`./js/edit/SnapshotAdapter.js` :（更新：コメントのみ。F-099 で書く先を `./js/edit/GroupEditor.js` に決めた場合はそれも含む）
    *   **作業内容** :
        *   共通の手順1〜6で F-097〜F-106 を直す。F-097 は「起動時間を確認する」のような作業の指示の言い方を避け、今の形の文で書く。F-099 は、戻し・中への出し入れを行うコード（`GroupEditor` の `ungroupSelection` など）を読み、中の図形のスタイルを書き換えないことを確かめてから、書く先を1か所に決める。F-100 は `toggleSolo`（Alt＋目）が1回のクリックでほかの行の表示も変える事実と食い違わない文にする。F-101 は決定の出所の括弧を消す。F-103 は整列・分布の処理が端点への吸い付きを呼ばないことを確かめてから、どちらか1か所（手順を持つ `ShapeAlignEditor` か規則の `ShapeAlignRules`）に書く。F-104 は先頭の責務定義を3行以内に収める（今は3行。足すなら既存の文を合わせ直す）。F-105 は `js/core/` 側に同じ事実のコメントが無いかを確かめてから書く。
*   [x] タスク8: `js/palette/`・`js/wiring/` のコメント（F-107〜F-120 と F-047、15項目）
    *   **対象ファイル** :
        *   `./js/palette/CanvasPalette.js`・`./js/palette/ItemListPanel.js`・`./js/palette/MenuBar.js`・`./js/palette/OptionBarCornerGroup.js`・`./js/palette/UnitSnapGroup.js`・`./js/wiring/ItemListRowDrag.js`・`./js/wiring/ItemListWiring.js`・`./js/wiring/MenuBarWiring.js`・`./js/wiring/SidePanelWiring.js`・`./js/wiring/ToolIconWiring.js` :（更新：コメントのみ）
        *   `./js/palette/OptionBarStyleGroup.js` :（変更しない。F-113 は2章の方針で直さない）
        *   `./js/core/InputTracker.js` :（変更しない。F-047 の事実を確かめるために `Space` の処理を読むだけ）
    *   **作業内容** :
        *   共通の手順1〜6で F-107〜F-120 と F-047 を直す。F-047 と F-115 は2章の方針（行のドラッグ中の `Space`）のとおり一緒に扱い、書く先は `js/wiring/ItemListRowDrag.js` のクラスの JSDoc の1か所。4章には `F-047 → 直さなかった（理由：書く先は F-115 の1か所〈ItemListRowDrag.js のクラスの JSDoc〉）` と F-115 の行を、それぞれ1行ずつ書く。F-108・F-109 は同じファイルの同じ事実なので書き方をそろえ、「今のキャンバスと同じ」の比べ方を今の形にする（事実を2か所に重ねない）。F-110・F-113・F-120 は2章の方針に従う。F-114 は「押した直後の `Space` はパンになる」を `UnitSnapGroup` の処理（`blur` の有無）と `FocusKeyYieldRules` の `Space` の譲り方で確かめてから書く。F-116 の `edit/`・`main.js` に置けない理由は、`wiring/` の他のファイルの書きぶり（`SidePanelWiring.js:4`）に合わせ、先頭3行に収まらなければクラスの JSDoc に書く。F-117・F-118・F-119 は他ファイルを名指す今の形の文で書く（比べる相手の事実が今のコードで成り立つかを確かめる）。
*   [x] タスク9: `js/main.js`・`index.html`・`test/` のコメント（F-121〜F-135、15項目）
    *   **対象ファイル** :
        *   `./js/main.js`・`./index.html` :（更新：コメントのみ）
        *   `./test/core/GridSpacingRules.test.js`・`./test/io/SpriteSerializer.items.test.js`・`./test/io/FileContentReader.elements.test.js`・`./test/io/FileContentReader.test.js`・`./test/edit/CanvasFileOperations.test.js`・`./test/edit/CanvasFileOperations.items.test.js`・`./test/shapes/Ellipse.test.js`・`./test/shapes/PathSegmentKindRules.test.js` :（更新：コメントのみ。テストのコードと名前は変えない）
    *   **作業内容** :
        *   共通の手順1〜6で F-121〜F-135 を直す。F-123 は2章の方針（F-045・F-046 と合わせる）に従う。F-124・F-125 は「現状でも」「将来」「必要が生じたら」を今の形にする（F-125 は先頭の責務定義を3行以内に保つ）。F-126 は決定の出所と日付の括弧を消す（CSS の行末のコメントなので、要件3の目視の行として4章に挙げる）。F-127 の(1)「JS は領域の寸法の数値（px）を持たない」は `js/` を `grep -rn "[0-9]px\|Height\|offsetHeight\|getBoundingClientRect" js` などで確かめ、確かめられた範囲だけを書く。F-128 は🧲（`#unit-snap-toggle`）と💉（`#tool-eyedropper`）を今の `index.html` で引いて名指す。F-129 は2章の方針で直さない。F-130〜F-133 は経緯の言い方を今の形にする（F-133 はテストの名前を変えない）。F-134 は誤差の原因の式を `js/shapes/Ellipse.js` の `hitTest` で確かめてから書く。F-135 は先頭に `/** 責務: … */` の形（3行以内。既存のテストの先頭の書きぶりに合わせる）を足す。`index.html` は `<style>`・`<script>` の中と HTML の部分のコメントの書き方を取り違えない。
*   [x] タスク10: 開発資料の直し（1章。F-001〜F-014、14項目）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新：1章だけ）
    *   **作業内容** :
        *   タスク1〜9のソースのコメントの直しの後に行う（資料の直しが今のソースのコメントを指すため）。共通の手順1〜3・5・6で F-001〜F-014 を直す（ソースではないので手順4は行わず、代わりに `git diff -- PROJECT_ARCHITECTURE.md` で1章の外が変わっていないことを確かめる）。各項目は2章の要件2の「資料の書き方」と「項目ごとの方針」（F-002・F-003・F-008・F-009・F-010）に従う。F-001・F-012・F-013・F-014 は「だけ」を外すか例外を括弧で添えるかの短いほうで、資料のほかの行（49〜57行・64行・52行）に例外があればその行を指す。書く事実（`ShapeGeometry`・`check/` の動的 import・`InputModes` を import する状態を持つクラスなど）は `grep -rn "^import\|import(" js` で確かめる。
*   [x] タスク11: 開発資料（冒頭の記載基準・2章・3章）と憲法の直し（F-015〜F-029、15項目）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新：冒頭の記載基準10行・2章・3章）
        *   `./PROJECT_CONSTITUTION.md` :（更新：25行の1文だけ）
    *   **作業内容** :
        *   共通の手順1〜3・5・6で F-015〜F-029 を直す。F-017・F-028 は2章の方針の文のとおり（憲法の新しい文は、2章の方針に書いた文＝REQ の【前提】の文の括弧だけを発注者の決定で「（JSDoc・HTML・CSS のコメント）」にした文を、一字も変えずに使う）。資料10行の括弧書きも同じ意味に直す（F-017 の一部として記録する）。84行の5つの置き場は今の `HEAD` で引き直し、オプションバーのまとまりは「CSS のコメント」、右のパネルの列のパネルは「HTML のコメント」と置き場どおりに書く。F-015・F-025・F-026・F-027・F-029 は2章の方針に従う（F-025 は (a)・(b) のどちらかに限り、「選択を示す表示が無い」形の文を書かない。どちらにも当たらないときは108行を変えず、5章に挙げて最終報告の「質問:」で返す）。F-020・F-021 は Node.js の `node --test` のふるまい（ファイルごとに別のプロセス・`t.mock` はテストの終わりに戻る）を、テストのファイル（`test/core/KeyboardShortcuts.keydown.test.js` ほか資料89・90行に挙がるもの）の書き方で確かめられる範囲で書く。F-022 は偽の `ctx`・偽の要素のテストが今あることを `test/` で確かめてから書く。終わりに `git diff -U0 -- PROJECT_CONSTITUTION.md` で、変わったのが25行の1文だけであることを確かめる。
*   [x] タスク12: 突き合わせ（固定タスク）
    *   **対象ファイル** :
        *   本RES :（更新：4章の本タスクの欄・5章）
    *   **作業内容** :
        *   (1) 番号の照合：2章の対応表の `F-nnn`（行頭が `| F-` の行）の組と、4章（`## 4.` から `## 5.` の前まで）の記録の行（行頭が `*   F-nnn → `。`grep -oE '^\s*\*\s+F-[0-9]{3} →'`）の組を、番号を前後で区切って（`F-[0-9]{3}` の後ろが ` →`・` |` であること）照合し、135個すべてがちょうど1回ずつ出ていること・余分な番号が無いことをスクリプトで確かめる。
        *   (2) 基点：計画のコミット＝本RESを足したコミット（`git log --diff-filter=A --format=%H -- <本RESのパス> | tail -1`）。
        *   (3) ソースはコメントだけ：基点からの差分で、2章の要件3の確かめ方（`git diff -U0 <基点> -- js index.html test`）を行い、出力された行の数と、それぞれがコメントの部分だけの変更であることを確かめる（各タスクで目視した行と一致すること）。
        *   (4) 憲法：`git diff -U0 <基点> -- PROJECT_CONSTITUTION.md` の `-`・`+` の行がそれぞれ1行（25行）で、古い25行の古い1文を新しい1文に置き換えると新しい25行になることをスクリプトで確かめる。
        *   (5) 範囲の外：`git diff --name-only <基点>` のうち、`js/`・`index.html`・`test/`・`PROJECT_ARCHITECTURE.md`・`PROJECT_CONSTITUTION.md`・本RES 以外が0件であることを確かめる。
        *   (6) `node --test` の全件合格。結果の数（照合した番号の数・コメントの目視の行の数・変わったファイルの数・テストの件数）を4章に書く。食い違いがあれば直さず5章に挙げる。
*   [x] タスク13: 経緯の再検索（固定タスク）
    *   **対象ファイル** :
        *   本RES :（更新：4章の本タスクの欄・5章）
    *   **作業内容** :
        *   直した後の `js/`・`index.html`・`test/`（コメント）と `PROJECT_ARCHITECTURE.md` を、次の5種類以上の式で検索する：①`Phase ?[0-9]` ②`従来|旧来|以前|今までの|本作業` ③`発注者の決定|欠番|検討する|将来` ④`(^|[^A-Za-z_])(DIR|REQ|RES)([^A-Za-z_]|$)`（`\b` は日本語に隣り合う語（例「のRESへ」）に当たらないため使わない） ⑤`_doc/arch|分冊|[0-9]+章|[0-9]+\.[0-9]+節|§`（必要なら ⑥`必要が生じたら|現状は|切り出し` を足す）。各式で、基点（タスク12の(2)）の版と今の版の件数を比べ、直しで新しく入ったもの・直す対象で残ったものが無いことを確かめる。テストの名前の文字列（`describe`・`it`・`test` に渡す文字列）、調査RESの「直さなくてよいもの」に挙がった箇所、資料の記載基準の文（11行の「Phase」「DIR・REQ・RES」）と `_doc/` の説明の行は除く（除いたものを件数とともに書く）。使った式と件数を4章に書く。直す必要のある当たりがあれば直さず5章に挙げる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。記録の形は2章の要件4（行頭 `*   F-nnn → `）。

### タスク1: `js/core/` のコメント（1）AltKeyGuard〜GroupTreeRules（F-030〜F-042）
*   **作業内容** :
    *   F-030 → `AltKeyGuard.js` クラスJSDoc：「core/に分けた」を「core/の独立したクラスにしてある（CanvasCursorTrackerと同じ理由）」に直した
    *   F-031 → 直さなかった（理由：案が実コードと合わない。`CompoundPathRenderer` を import するのは `core/CanvasManager.js:7` だけで、`InputTracker` など他の処理は import しない〈`grep -rn "drawCompoundPath" js`〉。`CompoundPathRenderer.js:3-4` は `CanvasManager` が呼ぶ向きまで書いてあり、それで足りる）
    *   F-032 → `CursorShapeRules.js` `resolveCursorShape` の JSDoc：「`core/`に置く」の後に「（`PointHitRules`と同じ形）」を足した（どちらも状態を持たない規則の関数。`PointHitRules` は `InputTracker`・`PressActionRules` も使う）
    *   F-033 → 直さなかった（理由：すでに書いてあった〈`js/main.js:186-188`。`InputTracker` のコンストラクタが `#updateCursor()` で `isPickingShape()` を呼ぶための生成順の制約を、守る側の `main.js` に書いてある。ファイルをまたぐ決まりは守る側にだけ書く〉）
    *   F-034 → `CursorShapeRules.js` `resolveCursorShape` の JSDoc：`(8)`〜`(10)` を指す参照が `js/`・`test/` に無いことを `grep` で確かめ、「(7)欠番…」の行を消して (8)→(7)・(9)→(8)・(10)→(9) と詰めた
    *   F-035 → `DisplayState.js` `isFloatWindowsVisible` の JSDoc：使い手（`DisplayWiring`〈`:187`〉・`ItemListWiring`〈`:192`〉）を書いた。`InputTracker` へ注入する照会という要旨は実コードと合わないため書かなかった
    *   F-036 → `GridSpacingRules.js` `computeGridSpacing` の JSDoc：グリッド（`CanvasManager`）・定規（`RulerRenderer`）・ステータスバー（`DisplayWiring`）が同じ結果を使うこと・間隔の規則を各自で書かないこと・繰り上がりで3つが同時に変わることを足した（先頭は3行のまま）
    *   F-037 → `GridSpacingRules.js` `computeGridSpacing` の JSDoc：F-036 の文に使い手の名前（`CanvasManager`・`RulerRenderer`・`DisplayWiring`。`grep` で import を確認。`RulerRenderer` はそのまま名指しした）を含めた
    *   F-038 → `GroupCollapseRules.js` `restoreCollapsed` の JSDoc：「今の折りたたみを保つかの判定は本関数だけで行う」を足した（呼び元は `SnapshotAdapter.js:96` だけで、判定を持たない）
    *   F-039 → `GroupSelectionRules.js` `resolveSelectedGroupIds` の JSDoc：「不変条件を定めるのは本関数だけで、`VectorModel` の `#applyState` が書き込みのたびに通す」を足した（`VectorModel.js:1406` で呼ぶことを確認）
    *   F-040 → `GroupSelectionRules.js` `resolveSelectedGroupIds` の `@param params.selectedIds`：「（隠れている・ロックされている図形も含む）」を足した（`VectorModel.setSelection` の JSDoc〈`:386`〉と `resolveSelectedUnitIds` と同じ事実）
    *   F-041 → `GroupTreeRules.js` `itemIdOf` の JSDoc：「種類で分ける唯一の箇所」を「種類（`kind`）で分けてidを返す」に直した（同じ式が `VectorModel.js`・`ItemAttributeRules.js`・`GroupSelectionRules.js` にもあるため）
    *   F-042 → `GroupTreeRules.js` 先頭（3行）：置き場所の理由に「VectorModel（状態を持つクラス）に持たせると計算の規則まで抱えることになり」を足した
    *   要件3の確かめ：コメント以外の差分の出力は空（目視の行は無し）。先頭の責務定義は `GridSpacingRules.js`・`GroupTreeRules.js` が3行、他は2行。消した `@param` の行は `GroupSelectionRules.js` の `selectedIds` の1行だけで、同じタグの行が `+` 側にある。`node --test`：tests 4457・pass 4457・fail 0。

### タスク2: `js/core/` のコメント（2）InputTracker〜ListDragRules（F-043〜F-054。F-047 を除く）
*   **作業内容** :
    *   F-043 → `InputTracker.js` `InputAssist` の `isPickingShape` の項：「setMode」に「（呼び出し側のmain.jsのensureSelectMode経由）」を足し、その再評価は待ち受けを始める前なので'cell'にならず選択モードの通常の形になる旨を足した（`'default'`と断定せず「通常の形」とした。ホバー位置の当たりで'pointer'などになり得るため。`CursorShapeRules.js`）
    *   F-044 → 直さなかった（理由：案が実コードと合わない。選択集合は図形idだけを持ち〈`VectorModel.js:120`「選択中の図形idの集合」〉、Alt+ドラッグの複製を始める押下の対象は図形の本体で、フォルダの本体は押せない。`:164`・`:730` の「フォルダ」は削除の対象の話で複製とは別）
    *   F-045 → `InputTracker.js` `selectAll` の JSDoc：変えられる図形（`getEditableShapes`）だけが対象であること、複合パスは見ず図形ごとに判定することを足した（`selectAll` は `getEditableShapes().map(id)` を `setSelection` へ渡すだけ）
    *   F-046 → `VectorModel.js` `getEditableShapes` の JSDoc：使い手に「選択の反転」を足し、範囲選択・全選択・クリック・選択の反転が変えられる図形だけを対象にすることを1か所にまとめて書いた（各操作の JSDoc には重ねていない）
    *   F-048 → `InsertTargetRules.js` `resolveNextInsertTarget` の JSDoc：描き込む先の決まり方はこの関数だけが決め、VectorModel は規則を知らず持ち主として呼ぶだけで、決まり方を1か所に置くため状態を持たない関数にした旨を足した（`VectorModel.js:101-102` は持ち主・委譲の文で限定は無いことを確認）
    *   F-049 → `InsertTargetRules.js` `resolveRowInsertTarget` の JSDoc：行から描き込む先を決める規則はここだけで、選んでいるまとまりの一番上から決めるとき（`resolveNextInsertTarget` の手順1）もこの関数を通る旨を足した（呼び出しは `InsertTargetRules.js` 内と `VectorModel.js:504`）
    *   F-050 → `ItemAttributeRules.js` `resolveItems` の JSDoc：名前を整えることと自動の名前の番号の数え方はこの関数だけが行い、`countName`・`labelOf` は非公開の関数でほかからは呼べない旨を足した（`grep` で他ファイルからの参照が無いことを確認。先頭 `:2` は変えていない）
    *   F-051 → `ItemStateRules.js` `listItemStates` の JSDoc：効く先に「選択」と書き出しの `elements`・`bounds` を足した（`VectorModel.js:283` の文に合わせた）
    *   F-052 → `ItemStateRules.js` `listItemStates` の JSDoc：`edit/` でこの規則を import するのは ItemStateEditor だけで、ほかの `edit/` の編集操作は表示・ロックの規則を知らず、変えられる図形は VectorModel の照会で得る旨を足した（`grep` で `edit/` の import は `ItemStateEditor.js:5` だけ、`EndpointSnapper`・`PathJoiner` など6ファイルが `getEditableShapes` 系を使うことを確認。`ItemStateEditor.js:12` は import の例外を書いており、全体の趣旨はこちらに書いた。先頭は変えていない）
    *   F-053 → `ItemTreeRules.js` 先頭 `:4`（行内の追記。先頭は3行のまま）：wiring/・palette/・main.js は入れ子の判定・計算を持たない（palette/ は何も import せず、wiring/ は配線だけ、main.js は生成と注入だけ）旨を足した（`grep` で `main.js`・`wiring/`・`palette/` が `ItemTreeRules` を import せず入れ子を走査しないことを確認）。名前の規則の二重持ちの理由は、既存の「名前の規則を知らない」の記述があるため足していない
    *   F-054 → `ListDragRules.js` `resolveDropPlace` の JSDoc：「フォルダが自動で開くこと」を「折りたたんだフォルダが自動で開くこと」にした
    *   要件3の確かめ：コメント以外の差分の出力は空（目視の行は無し）。先頭の責務定義を変えたファイルは `ItemTreeRules.js` で、`/**` と `*/` の間は3行のまま。消した行に `@param` などのタグ行は無い。`node --test`：tests 4457・pass 4457・fail 0。

### タスク3: `js/core/` のコメント（3）MenuBarRules〜UnitSnapRules（F-055〜F-068）
*   **作業内容** :
    *   F-055 → 直さなかった（理由：すでに書いてあった〈`SidePanelLayoutRules.js:4`「`palette/`は何もimportしない。判定・計算は`core/`に置き、`main.js`・`wiring/`はそれを呼ぶ」。`MenuBarRules.js:4`・`MenuItemRules.js:4` はそこを指しており、案の「`palette/` は判定を持たない部品」は同じ事実。同じ文を2ファイルに写さない〉）
    *   F-056 → `MenuItemRules.js` `MENU_DEFINITIONS` の JSDoc：「ボタンを持たずメニューの項目だけで行う」の後に「（`index.html`にこれらのボタンは無く、`CanvasPalette`のパネルにもボタンの段は無い）」を足した（`index.html` の `<button` にこれらの項目のボタンが無いこと・`CanvasPalette.js:4` で確認）。案の「`main.js` にボタンの配線と同期関数は無い」は網羅して確かめられなかったので書かなかった
    *   F-057 → `MenuItemRules.js` `resolveMenuItemStates` の JSDoc：押せる/押せない・✓の判定はこの関数の1か所だけで行い、`palette/MenuBar` は求めた値に従って描くだけ、と足した（呼び出しは `MenuBarWiring.js:165`・`:216`、`MenuBar.js:76` で確認）
    *   F-058 → `NudgeTargetRules.js` 先頭（3行のまま。2行目に追記）：「矢印キーは`KeyboardShortcuts`が受け、`InputTracker`は矢印キーの経路に関わらない」を足した（`InputTracker.js` に `Arrow`・`nudge` の語が0件、`KeyboardShortcuts.js:100,237` の `nudgeSelection` で確認）
    *   F-059 → `PointHitRules.js` `classifyPointHit` の JSDoc：「`InputTracker`に残り、この規則だけをここに分けている」を「`InputTracker`が持ち、この規則はここに置く」に直した（事実の文は変えない）
    *   F-060 → `RotationRules.js` `toRotationTransform` の JSDoc：「回転の変換を組み立てる唯一の箇所（呼ぶ側は式を写さず、この関数を呼ぶ）」を足した（呼び出しは `InputTracker.js:1828`・`TransformInputRules.js:177`・`RotationRules.js:268`）
    *   F-061 → `RotationRules.js` `resolveDisplayedScaleFrame` の JSDoc：「図形ごとの今の角度の表示は無い」を「…の表示と保存は無い」にした（`RotationRules.js` に図形ごとの角度を保存する処理が無いことを確認）
    *   F-062 → `ScaleHandleRules.js` `collectFrameCorners`・`computeFrameCenter` の JSDoc：使う側（角は `collectScaleFrame`・`RotationRules` の関数、中心は `collectScaleFrame`・`computeBoundsScale`・`ReferencePointRules.resolveReferencePointPosition`）と、式を写さずこの関数を呼ぶ旨を足した（`grep -rn` で確認。案の3関数をそのまま両方に書かず、実際の使い手に合わせた）
    *   F-063 → `SelectionRules.js` 先頭 `:4`（3行のまま）：「独立させ」を「独立したファイルに置き」に直した。括弧の対比は足していない（案が実コードと合わない：`PointHitRules` を import するのは `InputTracker`・`CursorShapeRules`・`PressActionRules`・`main.js` の4つで「`InputTracker`だけ」ではなく、`ToolRules` だけを対比に出すのは不自然）
    *   F-064 → `ShapeFactory.js` `SHAPE_TYPES` の JSDoc：「ほかのモジュールは作成できる図形種別の一覧を自前で列挙せず、この値を使う」を足した（`grep` で `js/` に図形種別の一覧の直書きが無いことを確認。先頭 `:2` は変えていない）
    *   F-065 → `StatusReadoutRules.js` 先頭（3行に増やした）：数字の形の正本は`formatReadoutNumber`の1か所で、ステータスバーの座標・大きさと位置・幅・高さの欄が同じ形になる旨を足した（`PositionInputRules.js:6`・`TransformInputRules.js:6` が import）
    *   F-066 → `UnitSnapRules.js` 先頭 `:4`（3行のまま）：「単位の値（1・10）はここに書かず、`UnitSnapSettings`の`UNIT_SNAP_STEPS`が唯一の定義箇所」を足した（`UnitSnapSettings.js:17` で確認）
    *   F-067 → 直さなかった（理由：案が実コードと合わない／場所違い。`UnitSnapRules` は修飾キー・吸い付きを知らない規則〈先頭 `:3`〉で、丸める箇所の一覧・`Ctrl` を見る時点・吸い付きとの優先は `InputTracker.js:207`・`:236`・`:254-255`・`:263` にある）
    *   F-068 → `UnitSnapRules.js` `resolveUnitSnapStep` の JSDoc：「スナップのON/OFFを切り替える専用のキーは無い（切り替えは`UnitSnapGroup`のボタン）」を足した（`KeyboardShortcuts.js` に snap の語が無いこと、`DisplayWiring.js:86` の `toggleEnabled` で確認。`UnitSnapSettings.js` は変えていない）
    *   要件3の確かめ：コメント以外の差分の出力は空（目視の行は無し）。先頭を変えたファイルは `NudgeTargetRules.js`・`SelectionRules.js`・`StatusReadoutRules.js`・`UnitSnapRules.js` で、いずれも `/**` と `*/` の間は3行以内。消した `@param` などのタグ行は無し。変えたファイルは `MenuItemRules.js`・`NudgeTargetRules.js`・`PointHitRules.js`・`RotationRules.js`・`ScaleHandleRules.js`・`SelectionRules.js`・`ShapeFactory.js`・`StatusReadoutRules.js`・`UnitSnapRules.js`（`MenuBarRules.js`・`UnitSnapSettings.js`・`SidePanelLayoutRules.js` は変えていない）。`node --test`：tests 4457・pass 4457・fail 0。

### タスク4: `js/core/` のコメント（4）VectorModel〜ViewTransform（F-069〜F-077）
*   **作業内容** :
    *   F-069 → `VectorModel.js` `#selectedVertices` の JSDoc：「この状態を持つのは本クラスだけで、`InputTracker`は頂点の選択の状態を持たない（`setSelectedVertices`・`clearSelectedVertices`などを呼ぶだけ）」を足した（`InputTracker.js` に頂点の選択を保持するフィールドが無く、`model.getSelectedVertices`・`setSelectedVertices`・`clearSelectedVertices` を呼ぶだけであることを `grep` で確認。先頭 `:3` は変えていない）
    *   F-070 → `VectorModel.js` `getSelectedGroupIds` の JSDoc：隠れている・ロックされているフォルダ、変えられない図形の中のフォルダも含む全体を返す旨を足した（処理は `listItems` の全体を選択集合で絞るだけで、表示・ロックの絞り込みが無いことを確認）
    *   F-071 → `VectorModel.js` `getItems` の JSDoc：使い手に「並べ替え」を足した（`ShapeOrderEditor`・`GroupEditor` の `rearrangeItems` の前に `getItems` を使う）
    *   F-072 → `VectorModel.js` `getEditableSelectedShapes` の JSDoc：一覧の行から許される操作（並べ替え・まとめる・解除・名前の変更・コピー・複製）は隠れている・ロックされている図形も含む選択（`isSelected`・`getSelectedIds`）で行い、ここを通らない旨を足した（`GroupEditor`・`ShapeOrderEditor`・`ClipboardController` が `isSelected`・`getSelectedGroupIds`・`getItems` を使うことを確認）
    *   F-073 → `VectorModel.js` `addShapesWithNewIds` の JSDoc：「入る場所は変えない」を「追加する図形・フォルダ自身の表示・ロックの値は書き換えない。描き込む先の更新は(5)」に直した（`resolveItems` は値が真偽値でなければ補うだけ、描き込む先は `#placeAdded`・(5)で更新されることを処理で確認）
    *   F-074 → `VertexDragRules.js` 先頭 `:4`（3行のまま）：「切り出し」を「座標の組み立ては`InputTracker`が呼ぶ。`InputTracker`はDOM・`DragTracker`に依存し`node --test`で直接呼べないため、…この規則で`node --test`により確かめる」に直した（`InputTracker.js:7` の `DragTracker` の import・`:584` の `canvas.addEventListener`、`test/core/VertexDragRules.test.js` の存在で確認）。資料・方針は指していない
    *   F-075 → `VertexDragRules.js` `buildVertexDragUpdates` の JSDoc：頂点を1つだけ選んだときの結果は、アンカーの行き先をそのまま使うため`target`と完全に同じになる旨を足した（`o === anchor` のとき `target` を直接入れ、1つだけなら他の頂点が無いため）
    *   F-076 → 直さなかった（理由：すでに書いてあった〈`js/main.js:72-74`。削除の操作モードの判定が`main.js`に無いこと・振り分けは`InputTracker`と`core/VertexEditRules`が持つこと、`:75-`で押せる/押せないの同期関数が`main.js`に無いことを、守る側の`main.js`に書いてある〉。同じ事実を `resolveDeleteRoute` に重ねない）
    *   F-077 → `ViewTransform.js` クラスの JSDoc：「表示専用の状態で、図形データには含まれない。パン・ズームで書き換わるのは本クラスの倍率とオフセットだけで、図形データ（ワールド座標）は書き換わらない」を足した（`ViewTransform.js` は import が無く図形に触れないこと、`io/` に ViewTransform の参照が無いことを確認。先頭 `:1〜4` は変えていない）
    *   要件3の確かめ：コメント以外の差分の出力は空（目視の行は無し）。先頭の責務定義を変えたファイルは `VertexDragRules.js` で、`/**` と `*/` の間は3行のまま。消した行に `@param` などのタグ行は無い（`VectorModel.js` で消えた行は文言を直した `addShapesWithNewIds` の1行と `getItems` の1行で、どちらも説明の行）。変えたファイルは `VectorModel.js`・`VertexDragRules.js`・`ViewTransform.js`（`VertexEditRules.js` は変えていない）。`node --test`：tests 4457・pass 4457・fail 0。

### タスク5: `js/shapes/` のコメント（F-078〜F-087）
*   **作業内容** :
    *   F-078 → `js/core/ShapeFactory.js` 先頭の「図形種別の追加手順」1.の契約の注記（`hitTestFill` の注記の次）：「塗れるかは各図形クラスの`isFillable()`だけが決め、ほかのモジュールは種別から塗れるかを決めず`isFillable()`を通して読む（`CompoundPathRules`・`PointHitRules`・`StylePanelRules`）」を足した（`grep` で `isFillable()` を呼ぶのは `CompoundPathRules.js:293`・`StylePanelRules.js:137,209` で、種別から塗れるかを決める箇所が無いことを確認）。5つの図形クラスの `isFillable` には重ねていない
    *   F-079 → `Ellipse.js` `toJSON` の JSDoc：「`startAngle`/`endAngle`は`type`から一意に決まる固定値のため出力しない。出力する図形にするときは、保存対象へ加え、作業データ形式の版番号を上げること」に直した（約束の中身は変えていない）
    *   F-080 → `PathJoinRules.js` `assembleOpenPath` の JSDoc：「曲がり方を持つ区間」に「（今の曲線も同じ）」を足し、結合後に頂点を動かしたときの引っ張る点のふるまいは`Path`クラスのJSDocにある（`setVertex`・`translate`）旨を足した（`Path.js:155` に同じ事実があることを確認。今の曲線を区間として読むのは `chainOf`〈`chainSourceOf`〉を通る）。資料の章は指していない
    *   F-081 → `PathJoinRules.js` `JOIN_GAP_SEGMENT_KIND` の JSDoc：「（発注者の決定：直線）」を「（直線）」にした（理由の文は残した）
    *   F-082 → `PathSegmentKindRules.js` `planSegmentKindSwitch` の JSDoc：「持たない」の列挙に「曲線の方向のハンドル（引っ張る点の表示を含む）」を足した（`js/` の `shapes/`・`io/` の外に `control1` の参照が無く、`Path.js:149` が引っ張る点はハンドルにならないと書いていることを確認）
    *   F-083 → `PathSplitRules.js` `planSplitAtVertices` の JSDoc：「今の曲線」に「（制御点は線の上に無い）」の理由を足した（`PathVertexRules.js:136` の `outlineVertexIndexOf` が制御点1を `null` にすることを確認）
    *   F-084 → `PathSplitRules.js` `planSegmentDeletion` の JSDoc：「入っていたフォルダはこの関数の外で扱う」を「入っていたフォルダは空になっても残る。図形の削除は`VectorModel.deleteShapes`が担う」に直した（`VectorModel.js:959` の `deleteShapes` の JSDoc「フォルダは中身が空になっても残す」と、`PathSplitEditor.js:138` が `deleteShapes` を呼ぶことを確認）
    *   F-085 → `PathSplitRules.js` `collectEntries` の JSDoc：「4つ目が要るときに括り直しを検討する。」を消し、「写しが判定の食い違いを生まない。」で止めた
    *   F-086 → 直さなかった（理由：案が実コードと合わない。`ShapeGeometry` を import するのは `core/InputTracker.js`・`core/RotationRules.js`・`core/ScaleHandleRules.js`・`edit/TransformInputRules.js`・図形クラス・`PathSegmentKindRules`・`PathVertexRules` で、検証の側の `shapes/ShapeDataValidation.js` は `ShapeGeometry` を import せず、式の変更が検証へ及ぶ事実が無い。`SpriteSerializer.js:131` も別定義と書いている。`ShapeGeometry.js:4` は変えていない）
    *   F-087 → `VertexSnapRules.js` `isVertexSnapDrawEndShapeType` の JSDoc：「（発注者の決定 2026-11-27）」を消した（理由の文は残した）
    *   要件3の確かめ：コメント以外の差分の出力は空（目視の行は無し）。先頭の責務定義は変えていない。変えたファイルは `Ellipse.js`・`PathJoinRules.js`・`PathSegmentKindRules.js`・`PathSplitRules.js`・`VertexSnapRules.js`・`core/ShapeFactory.js`（`ShapeGeometry.js` は変えていない）。消した `@param` などのタグ行は無し。`node --test`：tests 4457・pass 4457・fail 0。

### タスク6: `js/io/` のコメント（F-088〜F-096）
*   **作業内容** :
    *   F-088 → `CanvasStorage.js` `STORAGE_CONFIG` の JSDoc：「（版を上げる際は、…追加を検討する）」を書き手が守る条件の文「（版を上げるときは、自タブの接続を閉じる処理を足すこと）」にした
    *   F-089 → `CodeExporter.js` 先頭（2行→3行）：「書き出したJSは、ゲームが`import`して既定のexportの`draw(ctx)`で描けるもの」を足した（`HEADER_COMMENT`・`SpriteSerializer.js:64` の既定の export の `draw(ctx)` の記述と一致）。`toModuleText` の JSDoc に使い方が既にあるため、主な関数には重ねていない
    *   F-090 → `CodeExporter.js` 先頭（F-089 と同じ行）：生成の経路を「図形の`toDrawElement`→`SpriteSerializer.serialize`→`toModuleText`」と書いた（`grep` で `CanvasFileOperations.js:206-207` が `SpriteSerializer.serialize` → `CodeExporter.toModuleText`、`SpriteSerializer.js:376` が `toDrawElement` を呼ぶことを確認）。案の `Path.fromJSON` は経路に無いため書かなかった。F-015（資料74行）の書く先は先頭の1文で兼ねる
    *   F-091 → `DrawElementReader.js` `toShapeData` の JSDoc：「`source`のキーを持たないスプライトのJSの`elements`から図形を組み立てるときに使う（`FileContentReader`）」を足した（`FileContentReader.js` の規則の欄と `deserializeShapeElements` の呼び出しで確認）
    *   F-092 → `SpriteSerializer.js` `computeShapesBounds` の JSDoc：線を含む外枠の求め方はここだけで、書き出しの`bounds`と整列・分布・ステータスバーの大きさ（`ShapeExtentReader`経由）が同じ値を使い、別の式で2通りにしないことを足した（使い手は `ShapeExtentReader.js`・`DisplayWiring.js` の `computeShapesBounds` 参照・`ShapeAlignEditor` が `ShapeExtentReader` を使うことで確認。`ShapeExtentReader.js:18` の「求め方は任せ」と整合）
    *   F-093 → `SpriteSerializer.js` `DrawElement` typedef の `fillColor`：「塗れる形（`isFillable()`が真）の図形からは図形の`fillColor`が入る」を足した
    *   F-094 → `SpriteSerializer.js` `stringify` の JSDoc：「確認用ページでJSONを表示することもしない」を足した
    *   F-095 → 直さなかった（理由：2章の方針により直さない。版の番号の例は版の台帳 `SpriteSerializer.js:18-20` にあり重ねない）
    *   F-096 → `SpriteSerializer.js` `SPRITE_FORMAT_VERSION` の JSDoc（版3・版4・版5の行）：「足した」「版を上げた」を「版N以降は…を持つ（…ため、版を分けている）」の今の形に直した（事実の中身は変えていない）
    *   要件3の確かめ：コメント以外の差分の出力は空（目視の行は無し）。先頭の責務定義を変えたファイルは `CodeExporter.js` で、`/**` と `*/` の間は3行。消した `@param` などのタグ行は `SpriteSerializer.js` の `fillColor` の `@property` の1行だけで、同じタグの行が `+` 側にある。変えたファイルは `CanvasStorage.js`・`CodeExporter.js`・`DrawElementReader.js`・`SpriteSerializer.js`。`node --test`：tests 4457・pass 4457・fail 0。

### タスク7: `js/edit/` のコメント（F-097〜F-106）
*   **作業内容** :
    *   F-097 → `CanvasLibrary.js` `start` の JSDoc：一覧の作成は全記録の一度の読み出しに依存するため、記録の数・大きさが多いほど起動時間が長くなる旨を足した（要旨の前半は既にあったため後半だけ）
    *   F-098 → `CompoundPathEditor.js` クラスの JSDoc：`main.js` が `ItemStateEditor` の次に生成して注入する旨を足した（`main.js:909`・`:911` で確認）
    *   F-099 → `CompoundPathEditor.js` `toggle` の JSDoc：複合パスへの切り替えでも戻しでも、フォルダへの出し入れ（入れ子の変更）はせず中の図形のスタイルも書き換えない旨を足した（`toggle` は `setGroupCompound` だけを呼ぶことを確認。`GroupEditor` 側には足していない）
    *   F-100 → `ItemStateEditor.js` クラスの JSDoc と `toggleSolo` の JSDoc：複数の行をまとめて切り替える専用の入口は無く、1回のクリックでほかの行の表示も変わるのは `toggleSolo`（Alt＋目）だけ、と足した
    *   F-101 → `NudgeEditor.js` クラスの JSDoc：「発注者の決定。」を消した
    *   F-102 → `PathCornerEditor.js` クラスの JSDoc：`VectorModel` に複数の図形を一度に置き換えるメソッドは無く `replaceShape` を図形ごとに呼ぶこと、`toggle` の経路は各通知の時点でモデルが正しい状態であることを足した（区間の切り替えの途中の通知の文は既にあった）
    *   F-103 → `ShapeAlignEditor.js:35`・`ShapeAlignRules.js:158`：整列・分布の結果で端点への吸い付きもしない旨を足した
    *   F-104 → `StylePanelRules.js` 先頭（3行のまま）：「（`PathJoinRules`と`PathJoiner`と同じ分け方）」を足した（`PathJoiner.js` が `edit/` にあることを確認）
    *   F-105 → `ShapeExtentReader.js` `getSelectedGeometryBounds` の JSDoc：回した結果は図形の座標に入る（`InputTracker.js:462`）ため、外枠のハンドル・位置の欄・幅と高さの欄・整列・分布は回した形を囲む縦横の外枠で働く旨を足した。範囲選択・クリックの選択・頂点の選択は確かめられなかったので書かなかった
    *   F-106 → 直さなかった（理由：案が実コードと合わない。`PathCornerEditor` の区間の切り替えは選んでいた点を付け替えて選んだままにし〈`PathCornerEditor.js:24-26`〉、頂点の選択が外れる `restore` とは扱いが違うため「同じ」と書けない）
    *   要件3の確かめ：コメント以外の差分の出力は空（目視の行は無し）。先頭の責務定義を変えたファイルは `StylePanelRules.js` で、`/**` と `*/` の間は3行のまま。消した `@param` などのタグ行は無し。変えたファイルは `CanvasLibrary.js`・`CompoundPathEditor.js`・`ItemStateEditor.js`・`NudgeEditor.js`・`PathCornerEditor.js`・`ShapeAlignEditor.js`・`ShapeAlignRules.js`・`ShapeExtentReader.js`・`StylePanelRules.js`（`SnapshotAdapter.js` は変えていない）。`node --test`：tests 4457・pass 4457・fail 0。

### タスク8: `js/palette/`・`js/wiring/` のコメント（F-107〜F-120 と F-047）
*   **作業内容** :
    *   F-107 → `CanvasPalette.js` 先頭（3行のまま）：「メニューの項目から呼ばれる」を「メニューの「ファイル」の項目から呼ばれる」に直した（`MenuItemRules.js:103` で新規・開く・インポート・出力（JS）が「ファイル」にあることを確認。`:93` の同じ言い回しは一覧外なので変えていない）
    *   F-108 → `ItemListPanel.js` `■構成`：`tabindex`を付けず`mousedown`を`preventDefault()`しない理由に「キャンバスの`mousedown`と同じく」を足した（`InputTracker` の左ボタンの押下は `preventDefault` しないことを確認）
    *   F-109 → `ItemListPanel.js` コンストラクタの `//`：「今のキャンバスと同じ」を「キャンバスのmousedownと同じく」に直し、F-108 と書き方をそろえた（事実は `■構成` と同じで、重ねず比べ方だけをそろえた）
    *   F-110 → 直さなかった（理由：数を書くと `core/MenuItemRules` の定義を変えたときに食い違うため。項目の定義は `core/MenuItemRules` にあり、`MenuBar.js` の `■知らないこと` にもそう書いてある）
    *   F-111 → `MenuBar.js` クラスの JSDoc `■表示`：「（複合パスの項目に✓は付かない）」を足した（`MenuItemRules.js:146` の `compound` は `checkable` を持たない。`checkable: true` は `outline`・`background`・`grid`・`hidePanels` だけ）
    *   F-112 → `OptionBarCornerGroup.js` `■区間の切り替えのボタン`：「整列・分割のボタンと同じふるまいで、不具合ではない」に直した
    *   F-113 → 直さなかった（理由：2章の方針により資料側を直し、`OptionBarStyleGroup.js:61` は変えない）
    *   F-114 → `UnitSnapGroup.js` `■まとまりの構成`：単位のボタンも `aria-pressed` を付けず `blur` もしないので `FocusKeyYieldRules` は `Space` を譲らず、押した直後の `Space` はパンになる旨を足した（`UnitSnapGroup.js` に `blur` が無く、`FocusKeyYieldRules.js` の `isToggleButtonElement` は `aria-pressed` を持つ button だけを譲ることで確認）
    *   F-115 → `ItemListRowDrag.js` クラスの JSDoc：行のドラッグ中に `Space` を押すと `InputTracker` はカーソルの形だけをパンの形へ変え、パンは始まらない（`InputTracker` は行のドラッグを知らず、パンを始める `mousedown` が capture で止まる）旨を足した（`InputTracker.js:2079-2092` の `#handleSpaceKeyDown` はフラグとカーソルの再評価だけ、パンの開始は `:1138` の `mousedown`、止めるのは `ItemListRowDrag.js:77-81` で確認）
    *   F-116 → `ItemListWiring.js` 先頭の `置き場所`（3行のまま）：`core/`は状態もDOMも持たず、`palette/`はimportを持たず、`edit/`はDOMを知らず、`main.js`は判定を持たないため置けない旨を足し、`SidePanelWiring` と同じとした
    *   F-117 → `ItemListWiring.js` コンストラクタの JSDoc：名前の確定が位置の欄と同じ判断である旨を足し、`main.js` の `OptionBarPositionGroup` の生成の直前のコメント（`main.js:714`）を指した（行番号は書かず、そのコメントが `isDragging()` を見ない理由を持つことを確認）
    *   F-118 → `MenuBarWiring.js` `■置き場所`：「`wiring/DisplayWiring`・`wiring/SidePanelWiring`と同じく」を足した
    *   F-119 → `SidePanelWiring.js` 先頭（3行のまま）：「`wiring/DisplayWiring`・`wiring/ItemListWiring`と同じく」を足した
    *   F-120 → `ToolIconWiring.js` `drawToolIcons` の JSDoc：(1) 絵の定義が「スプライトJSの1か所だけ」と直した。(2) `checkFormat` の件は `ToolIconWiring` が `checkFormat` を通さないので書いていない（受理する版は `js/io/SpriteSerializer.js` の版の台帳にある）
    *   F-047 → 直さなかった（理由：書く先は F-115 の1か所〈`ItemListRowDrag.js` のクラスの JSDoc〉。`js/core/InputTracker.js` は変えていない）
    *   要件3の確かめ：コメント以外の差分の出力は空（目視の行は無し）。先頭の責務定義を変えたファイルは `CanvasPalette.js`（3行）・`ItemListWiring.js`（3行）・`SidePanelWiring.js`（3行）で、`head -5` で3行以内を確認。消した `@param` などのタグ行は無し。変えたファイルは `CanvasPalette.js`・`ItemListPanel.js`・`MenuBar.js`・`OptionBarCornerGroup.js`・`UnitSnapGroup.js`・`ItemListRowDrag.js`・`ItemListWiring.js`・`MenuBarWiring.js`・`SidePanelWiring.js`・`ToolIconWiring.js`。`node --test`：tests 4457・pass 4457・fail 0。

### タスク9: `js/main.js`・`index.html`・`test/` のコメント（F-121〜F-135）
*   **作業内容** :
    *   F-121 → `main.js` `renderCurrentState` の JSDoc 末尾に「機能専用の再描画・同期処理は足さない（再描画・UI同期のきっかけはこの関数に集める）」を足した
    *   F-122 → `main.js` `syncLoadingCover` の JSDoc：「（その場合はコンソールのエラーを確認する）」を足した
    *   F-123 → `main.js` `performInvertSelection` の JSDoc：「複合パスは見ず、図形ごとに判定する」を足した（`setSelection` へ渡す id の組は `getEditableShapes()` の図形ごとの id で、複合パスを見ないことを処理で確認）。「変えられる図形だけを対象にする」の本体は持ち主の `VectorModel.getEditableShapes`（タスク2）にあり、重ねていない
    *   F-124 → `main.js` 起動直後の描画のコメント：「現状でも」「将来」を外し、「…描画はされるが、それは副作用への偶然の依存になる。通知を「値が変化した場合のみ」にすると起動直後に何も描画されなくなる。」に直した
    *   F-125 → `main.js` 先頭（3行のまま）：「持たせる必要が生じたら別モジュールへ分離する」を「別モジュールに置く」に直した
    *   F-126 → `index.html` `--canvas-list-initial-rows` の行末コメント：「（発注者の決定、2026-11-30）」を消した（CSS の `/* */`）
    *   F-127 → `index.html` `:root` 前のコメント末尾に「JSはこれらの領域の寸法の数値（px）を持たず、大きさが要るときはDOMの実測（clientWidth・clientHeightなど）で求める」を足し、`--toolbar-height` の行末コメントに「半分を別の値（40pxなど）に写して作らず、calc(var(--toolbar-height) / 2)の式のまま使う」を足した（`grep` で `js/` にこれらの領域の変数名・値が無いこと、実測は `clientWidth`・`clientHeight`・`getBoundingClientRect` であることを確認。字下げ・キーの px など領域の寸法でない数値は対象外。`:526` は `calc(var(--toolbar-height) / 2)` を確認）
    *   F-128 → `index.html` 冒頭の HTML コメント（`<!-- -->`）：アイコンの例として「#unit-snap-toggle の🧲、#tool-eyedropper の💉」を足した（どちらも `index.html` のボタンの中身に書かれ、`js/` は書き換えないことを `grep` で確認）
    *   F-129 → 直さなかった（理由：2章の方針により資料側を直す案A。`index.html` の487〜489行・1084行のコメントは動かさない）
    *   F-130 → `GridSpacingRules.test.js` `legacyGridSpacing` の JSDoc：「`computeGridSpacing`の期待値を、倍率ごとに別の式で書き写した参照用の式。」に直した（関数名は変えていない）
    *   F-131 → `SpriteSerializer.items.test.js` `EXPECTED_ELEMENTS` のコメント：「`makeShapes`の`elements`を文字どおり固定した期待値。」に直した
    *   F-132 → `SpriteSerializer.items.test.js` のコメント：「今までのJSの形」を「`source`入りのJSの形」に直した
    *   F-133 → `FileContentReader.elements.test.js`（先頭責務・`:64`）・`FileContentReader.test.js:73`・`CanvasFileOperations.test.js:319`・`CanvasFileOperations.items.test.js:55` のコメント：「今までのJS」を「`source`入りのJS」に、先頭の「今までどおり」を外した。テストの名前（`describe`・`it`・`test` の文字列）は変えていない
    *   F-134 → `Ellipse.test.js` `describe('Ellipse.hitTest', …)` 前のコメント：誤差の原因が `Ellipse.hitTest` の距離比率 `sqrt((lx/rx)^2 + (ly/ry)^2)` と許容幅の比率（`tolerance + strokeWidth / 2` を平均半径で割った値）の比べ方であることを足した（`js/shapes/Ellipse.js` の `hitTest` で確認）
    *   F-135 → `PathSegmentKindRules.test.js` 先頭に `/** 責務: … */`（3行）を足した
    *   要件3の確かめ：目視の行は `index.html` の `--canvas-list-initial-rows: 5;   /* 初期に見えるキャンバスの行の数 */`（CSS の行末コメントのみ変更）。`index.html` の変更は `<style>` 内は `/* */`、冒頭は `<!-- -->` のまま。改行コードは元のまま（`main.js`・`Ellipse.test.js` ほかは CRLF、`index.html`・一部のテストは LF）。先頭の責務定義を変えたファイルは `main.js`（3行）・`PathSegmentKindRules.test.js`（3行）・`FileContentReader.elements.test.js`（4行・元から4行）。`node --test`：tests 4457・pass 4457・fail 0。

### タスク10: 開発資料の直し（1章。F-001〜F-014）
*   **作業内容** :
    *   資料の変更は1章（`PROJECT_ARCHITECTURE.md` 21〜64行付近）だけ。
    *   F-001 → 資料1章 構成図 `shapes/` の行：「図形クラスだけが使う共通の関数」を「図形クラスなどが使う共通の関数」にした（52行が `core/RotationRules` の例外を別に書くので括弧は足さない）
    *   F-002 → 資料1章 構成図：`index.html`・`sprite-check.html`（ルート直下）と `js/main.js` の3行を、「入口」と分かる短い説明で足した
    *   F-003 → 直さなかった（理由：2章の方針により重ねて書かない。`wiring/` が `asset/sprite/` を import することは27・50行に、「アイコンの絵」の項は3章にある）
    *   F-004 → 資料1章 `test/` の行：「`js/` を import し、index.html・js/からは参照しない」と向きの両側を書いた
    *   F-005 → 資料1章 `wiring/` の行：「DOMの購読・同期の配線」を「DOMの取得・購読の登録・同期の配線」にした
    *   F-006 → 資料1章 `wiring/` の行：「注入された関数へ渡すだけ」を「注入された関数・core/ の状態を持つクラスのメソッドへ渡すだけ」にした（50行は変えていない）
    *   F-007 → 資料1章 `io/` の行：「保存先（IndexedDB）とファイルの読み書き（読み取り・ダウンロード）」にした（`js/io/CanvasStorage.js` の `indexedDB`、`js/io/DocumentFileIO.js` の `downloadSpriteModule` で確認）
    *   F-008 → 直さなかった（理由：2章の方針により、個別のファイル名を足すことになるため）
    *   F-009 → 資料1章 `edit/` の注入（61行）：「（`VectorModel` と、履歴の `beginEdit`・`commitEdit` の口（`HistoryManager`）は注入で受け取る）」にした（個別のファイル名・件数は足していない）
    *   F-010 → 直さなかった（理由：2章の方針により、個別のファイル名を足すことになるため）
    *   F-011 → 直さなかった（理由：理由の文は資料に書かない基準〈資料10行〉で、一般形の理由は各規則の JSDoc にある〈`js/core/ScaleHandleRules.js:322`・`js/core/ReferencePointRules.js:2`〉。資料に足すと重なる）
    *   F-012 → 資料1章 `check/` の import（57行）：「（利用者が選んだ JS を実行時に動的 import する点を除く）」を足した（`js/check/SpriteCheckPage.js:173` の `await import(url)` で確認）
    *   F-013 → 資料1章 58行：「本線の列から外れる import のうち、上に書いたもの以外は次の3種だけ。」にした
    *   F-014 → 資料1章 63行：「`InputModes` を import する向き（規則からの向きは次の行）」を足した（`js/core/InputTracker.js:8`・`KeyboardShortcuts.js:7` で確認。64行が規則からの向きを書く）
    *   確かめ：`git diff -- PROJECT_ARCHITECTURE.md` で1章の外が変わっていないこと。ファイルの改行は元のまま（LF）。

### タスク11: 開発資料（冒頭の記載基準・2章・3章）と憲法の直し（F-015〜F-029）
*   **作業内容** :
    *   資料は今の `HEAD` の行で直した（調査RESの行番号は照合の時点のもの）。憲法は25行の1文だけ。
    *   F-015 → 直さなかった（理由：前提により資料側は変えない。書き出した JS をゲームが `import` して描く位置づけは持ち主のコメント〈`js/io/CodeExporter.js`。F-089〉に書く）
    *   F-016 → `PROJECT_ARCHITECTURE.md` 79行（再描画・UI同期のきっかけ）：「だけ」を残し、「（例外：`js/wiring/` の配線のうち表示を同期するものは、担当の表示を同期する購読を持つ）」を添えた（購読を持つのは `DisplayWiring.js:68-71` の `onChange`・`ItemListWiring.js`・`MenuBarWiring.js`。`SidePanelWiring.js`・`ToolIconWiring.js`・`ItemListRowDrag.js` には `onChange`・`subscribe` が無いので「各」とは書かない）
    *   F-017 → `PROJECT_ARCHITECTURE.md` 10行（括弧書きを「先頭のコメントか一覧・表の直前のコメント。JSDoc・HTML・CSS のコメント」に）と87行（5つの置き場を置き場どおりのコメントの種類で挙げた：`js/core/ShapeFactory.js:11` の先頭、`js/io/DocumentSerializer.js:187` の `MIGRATIONS` の JSDoc、`js/io/SpriteSerializer.js:285-286` の `SHAPE_RANGE_BY_KIND`〈`:291`〉の JSDoc、`index.html:487-489` の `.toolbar-group` の直前の CSS のコメント、`index.html:1084-1087` の `<aside id="side-panel-column">`〈`:1088`〉の直前の HTML のコメント）。`grep -rn "手順\|を足すときは\|追加するときは" js index.html` で、ほかに「複数のファイルに書き足す手順」の形のコメントは無かった（`js/palette/SidePanelColumn.js:38` は上の HTML のコメントを指すだけ。`js/io/CanvasStorage.js:18` の版を上げる手順・`js/core/InputModes.js:38`・`js/core/DisplayState.js:7`・`js/core/TransformInputSettings.js:9` は1ファイルの中の手順・条件の文として、一覧には挙げない）
    *   F-018 → `PROJECT_ARCHITECTURE.md` 90行（命名）：「`<対象モジュール名または機能の名前>[.<観点>].test.js`」にした
    *   F-019 → `PROJECT_ARCHITECTURE.md` 94行：「判定・通知・手順・契約・規則を変えたら、テストも直す」にした
    *   F-020 → `PROJECT_ARCHITECTURE.md` 89行（自動テストの「実行」の項）の末尾の「`node --test` はファイルごとに別のプロセスで動く。」を「`node --test` はファイルごとに別のプロセスで動くため、`globalThis` への仮の値は他のテストに影響しない。」にした（92行の `globalThis`・`window` の項には書かない。同じ事実を2か所に書かないため）
    *   F-021 → `PROJECT_ARCHITECTURE.md` 93行（偽物の依存）：`t.mock.method(console, 'warn', …)` の後に「テストの終了時に自動で元に戻る。」を足した
    *   F-022 → `PROJECT_ARCHITECTURE.md` 95行：テストを置かないものを `js/main.js`・`js/wiring/`・`js/core/InputTracker.js`・`js/core/CanvasManager.js` の名指しにし、「（偽の `ctx`・偽の要素で確かめられる範囲のテストは置く）」を添えた（`test/` にこの4つのテストが無いことを `ls` で確認）
    *   F-023 → `PROJECT_ARCHITECTURE.md` 96行（やらないこと）：「`package.json`・npm パッケージ・`node_modules`・ビルドツールの導入」に `node_modules` を足した
    *   F-024 → `PROJECT_ARCHITECTURE.md` 96行：「テストの自動実行（保存時・コミット時のフック・CI）」にした
    *   F-025 → `PROJECT_ARCHITECTURE.md` 3章「無い機能・やらないこと」：「オプションバーの選択の件数の表示（…）」の項を消した（(b)。理由：残す事実〈選択がキャンバス上のハンドルで見分けられること〉は `js/core/CanvasManager.js:2` の責務定義「頂点のハンドル・選択全体の外枠とそのハンドル」を描く旨で足りると判断した。一覧の側も `js/palette/ItemListPanel.js:48` の `selected` で選択を表示する。重なる「オプションバーに「選択中：n個」…の表示は無い」は `js/palette/OptionBarStyleGroup.js:61` に残る）
    *   F-026 → `PROJECT_ARCHITECTURE.md` 3章「無い機能・やらないこと」の最終項：括弧の中を消して「オプションバー全体を配線するクラス。」にした
    *   F-027 → 直さなかった（理由：方針どおり資料の「エンジンとの約束」は変えない。エンジン側 `ENGINE_API.md` は発注者が直す）
    *   F-028 → `PROJECT_CONSTITUTION.md` 25行：「…その種類の一覧・表を持つファイルの、先頭のコメントか、その一覧・表の直前のコメント（JSDoc・HTML・CSS のコメント）に書く。」にした（括弧は発注者の決定のとおり。ほかの文・行は変えていない）
    *   F-029 → 直さなかった（理由：リポジトリ外の `D:\ozlab\ozengine-web\oz\ENGINE_API.md` は扱わない。発注者がエンジン側で直す）
    *   確認：`git diff --stat` は `PROJECT_ARCHITECTURE.md`・`PROJECT_CONSTITUTION.md` の2ファイルだけ（RES を除く）。改行コードは元のまま（LF）。ソース・テストは変えていないので `node --test` は実行していない。

### タスク12: 突き合わせ
*   **作業内容** :
    *   (1) 番号の照合：対応表の `| F-nnn |` 行は135個、4章の記録の行（行頭 `F-nnn →`）も135個。スクリプトで、対応表の135個すべてが4章にちょうど1回ずつあり、余分な番号が無いことを確かめた（食い違い0）。
    *   (2) 基点：`0fa56ed6d8f299f6ce858388374968eb6002e313`（本RESを足した PLAN のコミット）。
    *   (3) ソースはコメントだけ：`git diff -U0 <基点> -- js index.html test` の `+`・`-` は319行（`+++`・`---` の見出し行を含む数。見出しを除くと193行）。要件3のコマンドの出力は9行で、すべて `index.html` の行。1行ずつ `git diff` で確かめ、コメントの部分だけが変わっている：(a) 複数行の注記の「ボタンのアイコンは…」の行（絵文字の例 `#unit-snap-toggle` の🧲・`#tool-eyedropper` の💉を足した。F-128）、(b) 複数行の CSS のコメントの途中の行（「領域を狭めるときに直すのは…」の行の末尾の `*/` を次の行へ送り、「JSはこれらの領域の寸法の数値（px）を持たず…」の行を足した。F-127）、(c) `--toolbar-height: 80px;` の行末の CSS のコメント（コメント内に「半分を別の値に写さない」旨を足した。`--toolbar-height: 80px;` の宣言は同じ。F-126 の隣の行）、(d) `--canvas-list-initial-rows: 5;` の行末の CSS のコメント（「（発注者の決定、2026-11-30）」を消した。宣言は同じ。F-126）。各タスクで目視した行と矛盾しない。
    *   (4) 憲法：`git diff -U0 <基点> -- PROJECT_CONSTITUTION.md` は `-` 1行・`+` 1行（どちらも25行）。スクリプトで、基点の25行の古い1文を新しい1文に置き換えると今の25行に一致する（true）ことを確かめた。
    *   (5) 範囲の外：`git diff --name-only <基点>` の66ファイルは、`js/`・`index.html`・`test/`・`PROJECT_ARCHITECTURE.md`・`PROJECT_CONSTITUTION.md`・本RES のいずれかで、これ以外は0件。
    *   (6) `node --test`：tests 4457・pass 4457・fail 0。
    *   数のまとめ：照合した番号135・コメントの目視の行9・変わったファイル66（うちソース63〈js 54・index.html 1・test 8〉・資料1・憲法1・RES 1）・テスト4457件全件合格。食い違いは無し。

### タスク13: 経緯の再検索
*   **作業内容** :
    *   基点は `0fa56ed6d8f299f6ce858388374968eb6002e313`。対象は `js`・`index.html`・`test`・`PROJECT_ARCHITECTURE.md`。`git grep -nE` で基点の版と今の作業ツリーの当たりを、行番号を除いた「ファイル:行の中身」で比べ、今にだけある行（新しく入ったもの）を数えた。
    *   使った式と件数（基点→今／新しい行）：①`Phase ?[0-9]` 59→59／0（全件が `test/` のテスト名。`js`・`index.html`・資料は0件）。②`従来|旧来|以前|今までの|本作業` 77→70／0。③`発注者の決定|欠番|検討する|将来` 10→2／0。④`(^|[^A-Za-z_])(DIR|REQ|RES)([^A-Za-z_]|$)` 4→4／0。⑤`_doc/arch|分冊|[0-9]+章|[0-9]+\.[0-9]+節|§` 2→2／1。⑥`必要が生じたら|現状は|切り出し` 7→3／2。
    *   除いたもの：①のテスト名59件（`describe`・`it`・`test` の文字列）、②のテスト名35件（今70件のうち）、③のテスト名1件（`ItemAttributeRules.test.js` の「欠番を埋めない」）、⑥のテスト名1件（`GridSpacingRules.test.js` の「切り出し前の式…」）、④の資料4件（11行の記載基準の文・`_doc/` の説明の行・退避先 `closed/` の2行）、②の `js` 内35件は経緯の語ではなく今の動きの言葉（「閾値以前」「版3以前」「版4以前」「今までの表示は消す」「はじめから今までの控え」）なので数えない。
    *   新しい行の確認：⑤の1件は資料の `1章の構成図`（命名の行）で、基点にも同じ参照があり、直しの文の変更（括弧の対象名・「その他のテストファイルの名前」の足し）でできた行の差である。⑥の2件は資料の「処理の切り出し」（テストのためにソースを変えない行）と `shapes/` の「関数の切り出しで共有する」で、どちらも今の規則・今の形の説明で経緯ではない。直しで新しく入った経緯の言い方・消えた資料への参照は無い。
    *   直す対象で残ったもの：`js/shapes/PathJoinRules.js:328` の `buildJoinedPath` の JSDoc の行「…間を埋める区間は直線（発注者の決定）。」が残っている（③。ファイル先頭の責務定義ではない）。F-081 は `JOIN_GAP_SEGMENT_KIND` の JSDoc（`:30`）だけを直しており、この行は直しの一覧に無い。直さず5章に挙げた。

## 5. 懸念事項・要確認ポイント
* **項目の数**：直しの一覧の項目は135で、REQ の数と一致した（数え方は2章「番号の付け方と数の確かめ」）。
* **計画の時点で読んだ範囲と理由**（REQ の作業手順1）：直す項目の根拠の行に加え、方針を決めるために次を読んだ。`js/core/VectorModel.js` の `getEditableShapes`・`getEditableSelectedShapes` の JSDoc（F-046 の持ち主の1か所を決めるため）、`js/core/SidePanelLayoutRules.js` の先頭（F-055 の理由の本体の在りかを確かめるため。直しの一覧に項目は無い）、`js/core/ShapeFactory.js` の先頭〜`SHAPE_REGISTRY` の JSDoc と `isFillable` を名指すコメントの `grep`（F-078 の置き場を決めるため）、`js/io/DocumentSerializer.js` の `MIGRATIONS` の JSDoc・`js/io/SpriteSerializer.js` の版の台帳と `SHAPE_RANGE_BY_KIND` の JSDoc・`index.html` の487〜489行と1084〜1087行（F-017 の置き場の名前と位置）、`js/` を `を足すときは|追加手順` で検索した結果（ほかの手順の有無）、`js/edit/` の `editRecorder`・`historyManager` の `grep -ln`（F-009）、`test/` の「今までのJS」の `grep`（F-133 とテストの名前の区別）。
* **憲法の新しい文の括弧（発注者の決定、2026-12-02、計画の修正のセッション）**：REQ の【前提】の新しい文の括弧「（JSDoc・HTML のコメント）」は、オプションバーのまとまりを足す手順の置き場（`index.html` の `<style>` の中の CSS のコメント。`.toolbar-group` の直前の487〜489行）と合わなかった。発注者の決定により、憲法25行の新しい文の括弧を「（JSDoc・HTML・CSS のコメント）」にする（括弧のほかは REQ の文のまま）。資料10行・84行も同じ意味で書き、84行ではオプションバーのまとまりを「CSS のコメント」、右のパネルの列のパネルを「HTML のコメント」（`<aside id="side-panel-column">` の直前の1084〜1087行）と置き場どおりに書く（2章の方針・タスク11）。
* **計画の修正のときに読んだ範囲と理由**：F-025 の方針を直すため、`js/palette/ItemListPanel.js` の行の `selected`（`:48`・`:367-368`）と `js/core/CanvasManager.js` の先頭の責務定義とハンドルの定数のコメント（`grep -n "ハンドル"` で引いた行）を読んだ。対応表の作り方を確かめるため、調査RESの6章「直しの一覧」の行（2794〜3027行）をスクリプトで読み、対応表と照合した。
* **コードの重複（直さない。DIR の「やらないこと」）**：種類（`kind`）で id を分ける式が `itemIdOf` の外にもある：`js/core/VectorModel.js`（`replaceAllShapes` 内。同ファイルで `itemIdOf` を import している）・`js/core/ItemAttributeRules.js`（`applyItemRename` 内）・`js/core/GroupSelectionRules.js`（`collectShapeIdsByGroup` 内）。F-041 はコメントだけを実コードに合わせる。
* **資料61行と `editRecorder`**：計画の時点で、`js/edit/` は `historyManager` より `editRecorder`（`beginEdit`・`commitEdit` だけの口）を受け取るファイルのほうが多い。F-009 で概念の語で直すが、28行の「状態を持つ依存（`VectorModel`・`HistoryManager`・`CanvasStorage` など）」とも合わせて読めるかをタスク10で確かめる。
* **テストの名前の「今までのJS」「今までどおり」**：`test/` のテストの名前（`it`・`describe`・`test` の文字列）に多数残るが、REQ により直さない。タスク13の再検索では除いて数える。
* **タスク1で気づいた点**：(1) F-041 の指示にある「`:15` の「`itemIdOf` を定義するのは `GroupTreeRules` だけ」」は、今の `GroupTreeRules.js` に該当の文が無い（`grep -n "定義するのは" js/core/GroupTreeRules.js` が0件）。残す対象が無いので何も触れていない。(2) F-031・F-033 は案の前提が実コードと合わない・すでに書いてあるため直さなかった（目視推奨）。(3) F-032 の「`PointHitRules`と同じ形」は「状態を持たない規則の関数」の意味で書いた。
* **タスク2で気づいた点**：(1) F-044 は案が実コードと合わず直さなかった（目視推奨）。(2) F-043 の再評価後のカーソルは、ホバー位置によって'default'以外にもなり得るため「選択モードの通常の形」と書いた。(3) F-053 の `:4` は、先頭の3行目への追記で行数は変えていない。
* **タスク3で気づいた点**：(1) F-056 の案の「`main.js` にボタンの配線と同期関数は無い」は確かめきれず書いていない（目視推奨）。(2) F-063 の括弧の対比は、`PointHitRules` の使い手が `InputTracker` だけではないので足していない。(3) `NudgeTargetRules.js` の `main.js`・`KeyboardShortcuts` の経路（矢印キー→`nudgeSelection`→`NudgeEditor`）は先頭には1文だけ書いた。(4) 編集したファイルは作業ツリーで CRLF を保った。
* **タスク5で気づいた点**：(1) F-086 は案が実コードと合わず直さなかった（目視推奨）。(2) F-078 は ShapeFactory の注記に1行足した（5つの図形クラスには写していない）。(3) F-084 の JSDoc は `shapes/` から `VectorModel.deleteShapes` を名前で指すだけで import はしない。
* **タスク7の目視推奨**：F-105 は範囲選択・クリックの選択・頂点の選択が回した形の外枠で働くかを確かめられず書かなかった。F-106 は案の「角・区間の切り替えと同じ」が実コードと合わず直さなかった（区間の切り替えは頂点の選択を付け替えて残す）。開発資料への影響は無い。
* **タスク8で気づいた点**：(1) F-111 は一覧の案どおり複合パスの項目の✓の旨だけを足した。(2) F-117 は `main.js` の行番号を書かず「`OptionBarPositionGroup` の生成の直前のコメント」と名指した（行は動くため。目視推奨）。(3) F-115 の文は `InputTracker` の `#updateCursor` の結果の形（パンの形）を `Space` 押下中の通常の動きとして書いた。(4) `CanvasPalette.js:93` にも「メニューの項目から呼ばれる」があるが一覧外のため変えていない。開発資料への影響は無い。
* **タスク10で気づいた点**：(1) F-011 は、理由を資料に書かない基準（資料10行）を優先して直さなかった（目視推奨）。(2) F-002 の構成図の入口3行は、`index.html`・`sprite-check.html` をルート直下の行、`main.js` を `js/` の直下の行に置き、説明の桁そろえは厳密にしていない。(3) F-009 の語は28行の「状態を持つ依存（…HistoryManager…）」と矛盾しない（履歴の口が `historyManager` でも `editRecorder` でも `beginEdit`・`commitEdit` の口を指す）。(4) F-014 は「次の行」で64行を指すため、行の入れ替えで意味が変わる。
* **タスク11の確認・注意**：(1) 資料87行の置き場の一覧は、置き場のコメントを動かしたとき・「複数のファイルに書き足す手順」を新しく書いたときに直す。(2) F-025 は (b) で消した。選択がハンドルで見分けられる事実の置き場は `js/core/CanvasManager.js:2` の責務定義だけで、「選択されたものにハンドルが出る」と明示する文は無いので、足りるかの目視確認を推奨する。(3) 資料2章の「だけ」は F-016 の行にだけ例外を添え、ほかの行は変えていない。
* **タスク12の確認・注意**：突き合わせで食い違いは見つからなかった。(1) 「コメントの目視の行」の数え方は、要件3のコマンドの出力の行数（9）である。(2) 変わったファイルの内訳（js 54・index.html 1・test 8・資料・憲法・RESで計66）は `git diff --name-only` の出力から数えた。
* **タスク13の確認・注意**：(1) `js/shapes/PathJoinRules.js:328` の `buildJoinedPath` の JSDoc の行に「（発注者の決定）」の決定の出所が残っている（直しの一覧の項目に無く、タスク13は直さない）。次の直しの対象。(2) 件数は行の中身の比較で、コメントと文字列を区別していない。`js` に残る②の35件は目で読んで経緯でないと判断した（目視推奨）。(3) 資料の `1章の構成図`・`ENGINE_API.md 23章` は章の参照だが、前者は資料内の構成図の指示、後者はエンジン側の資料でどちらも基点と同じ。
