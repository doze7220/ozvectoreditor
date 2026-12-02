# RES: 作業計画・作業レポート (Phase 14-02c) : 資料の中身を `js/edit/` のコメントへ移す
* 参照元REQ: `./_log/req/261202_0102_REQ_Phase14-02c_Edit_Comments.md`

## 1. 作業目的
開発資料（`PROJECT_ARCHITECTURE.md`・`_doc/arch/`）の中身のうち、`js/edit/` のファイルが担うものを、そのファイルのコメント（先頭の責務定義・JSDoc）へ移す。資料を入口の地図に作り替える途中で、資料から消す前に中身をソースへ移しきるのが目的である。あわせて `js/edit/` の既存のコメントに残る経緯の言い方を、今の形を述べる文に直す。**処理は一切変えない（差分はコメントだけ）。** 資料・`_doc/arch/`・行き先の表は読むだけで変えない。

## 2. アーキテクチャ設計
### 要件1: 対象の行の中身を、移し先のコメントに書く
*   **対象の行（計143行）**：
    *   (1) 行き先の表（`./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table/`）から次のコマンド（リポジトリのルートで）で取り出した141行。
        `grep -H -E "\| 移す:(先頭|JSDoc) \|" ./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table/*.md | grep "js/edit/"`
        （表のファイルごとの件数：`08_HistoryManager` 1・`14_edit_a` 10・`14_edit_b` 11・`14_edit_c` 25・`15_io` 2・`16_test_b` 1・`64_RemovalRules` 1・`PROJECT_ARCHITECTURE_1_b` 22・`_1_c` 2・`_2_a` 1・`_2_c` 1・`_3_a` 5・`_3_b` 10・`_3_c` 8・`_3_d` 10・`_3_e` 8・`_3_g` 13・`_3_h` 5・`_3_i` 3・`_3_k` 2）
    *   (2) 表では `保留` だが REQ が行き先を決めた2行（REQ の指定を正とする。表は書き換えない）：
        *   `14-618`（`_doc/arch/14_edit.md` 67行「直前に使った値を更新するのはこのクラスだけ」）→ `移す:JSDoc` `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（クラスの JSDoc）。タスク3。
        *   `A3-1629`（`PROJECT_ARCHITECTURE.md` 745行「。読み込み中もこちら」）→ コードで確かめられたときだけ `js/edit/ShapeStyleEditor.js` の該当する関数の JSDoc に1文で書く。タスク3。
    *   扱わない行（REQ の決定。表では `保留`）：`14-729`・`14-751`（ソースから読めるので消す）、`A1-1257`（資料2章と同じ事実。`ItemStateEditor.js` 先頭にすでにある）、`A3-5064`（`js/main.js` の復元の処理。後のサブフェイズ）。行き先が `消す:ソース` の行も扱わない。
    *   表の「相違」の列に `相違` の印がある対象の行は無い（抽出結果を確かめた）。資料・要旨と実コードが食い違うと分かったときは、下の手順4に従う。
*   **移し先のファイルごとの件数**（「移し先・相手」に最初に出る `js/edit/` のパスで数えた。REQ 指定の2行を含む）：
    `ClipboardController` 16・`ShapeStyleEditor` 15・`CanvasLibrary` 14・`EndpointSnapper` 12・`ShapeExtentReader` 9・`CompoundPathEditor` 8・`ShapeAlignEditor` 8（うち `16-697` は移し先が `test/`）・`ShapeOrderEditor` 7・`PathCornerEditor` 6・`StyleEyedropper` 6・`CanvasFileOperations` 5・`ShapeAlignRules` 5・`SnapshotAdapter` 4・`ItemRenameEditor` 4・`ItemStateEditor` 4・`GroupEditor` 3・`PositionInputRules` 3・`ShapeInserter` 2・`PositionInputEditor` 2・`PathVertexEditor` 2・`PathJoiner` 2・`NudgeEditor` 1・`TransformInputRules` 1・`TransformInputEditor` 1・`StylePanelRules` 1・`ShapeOrderRules` 1・`PathSplitEditor` 1（計143）。`ShapeExtentReader`・`ItemStateEditor`・`SnapshotAdapter` などほかは表の行を持ち、`js/edit/` の27ファイルすべてがいずれかのタスクに入る。
*   **行ごとの手順（全実装タスク共通。各タスクの「作業内容」の(a)）**：
    1.  表の行を引く（各タスクの欄に番号・表のファイル・元の資料の行を書いてあるので、ふつうは検索し直さなくてよい）：`grep -H "| 〈番号〉 |" ./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table/*.md`。元の資料は、`PROJECT_ARCHITECTURE_*` の表は `./PROJECT_ARCHITECTURE.md`、`NN_*` の表は `./_doc/arch/NN_*.md`（`14_edit_a/b/c` は `./_doc/arch/14_edit.md`）。
    2.  元の資料の「場所」の行（行番号。`「」` の語句の部分）を `Read` の offset/limit でその行（と前後数行）だけ読み、中身を確かめる（要旨だけで書かない）。**資料の本文・`_doc/arch/` を通して読まない。** `PROJECT_ARCHITECTURE.md` 375行・382行は1行に多くの項目が並ぶ長い行なので、`「」` の語句でその項目を探す。
    3.  移し先のコメントと、対象の関数・型・定数の中身、呼び出し元（`js/` 全体を `Grep`。読むだけ）を読み、書く事実（何を返す・誰が呼ぶ・どの順に呼ぶ・何を変えない など）をコードで確かめる。「〜は無い」（作らない機能）の行は、その入口（メソッド・キーの割り当て・ボタン）が `js/` に無いことを `Grep` で確かめる。
    4.  すでに同じことがコメントにあれば書き足さない（足りない部分だけ足す）。`js/core/` などほかのフォルダのコメントにすでにある事実も重ねて書かない。同じ事実を2つのファイル・2つの関数に書かない（ファイルをまたぐ決まりは、表が示す移し先＝決まりを守る側にだけ書く）。資料・要旨とコードが食い違う行は、**実コードの事実を書き**、5章に「表の番号・資料の記述・実コードの事実（`ファイル:行`）」を挙げる。コードは直さない。
    5.  表の移し先が実コードに合わない（関数が無い・担うのは別の関数）ときは `js/edit/` の中のより適切な関数・型へ書き、詳細作業内容に「表の移し先」と「実際に書いた先」を両方書く。担うのが `js/edit/` の外（`js/palette/`・`js/wiring/`・`js/main.js`・`index.html`・`test/` など。キー・ボタンの割り当てだけの事実を含む）なら書かず、5章に「表の番号・担うファイル・理由」を挙げる（後のサブフェイズへの申し送り）。
    6.  「移し先・相手」に2つ以上のファイル・フォルダが挙がっている行は、`js/edit/` のファイルに書く分だけを書く。該当の行：
        *   `A3-588`（主は `js/core/HistoryManager.js` `HistoryManager`。`js/core/` の分は前のサブフェイズで扱った）：`js/edit/CanvasLibrary.js` のクラスの JSDoc に、折りたたみは履歴に記録せず自動保存は `model.onCollapsedChange` → `requestSave()` で別に予約する、が書いてあるかを確かめる（計画時点 76 行に「履歴によらない`requestSave()`（折りたたみの変化。main.jsが`model.onCollapsedChange`でつなぐ）」がある）。足りない分（履歴に記録しないこと）があれば足す。
        *   `16-697`（移し先は `test/edit/ShapeAlignEditor.test.js` の先頭。`js/edit/ShapeAlignEditor.js` は手順のある場所として挙がっているだけ）：`test/` は後のサブフェイズで扱うので書かない。5章に申し送る。
        *   `A3-2098`（`ShapeOrderEditor` のクラスの JSDoc。「`GroupEditor`・`ItemRenameEditor` も同じ」）：`ShapeOrderEditor` に書く。`GroupEditor`・`ItemRenameEditor` は、そのクラス自身のふるまい（隠れている・ロックされているものにも働く）がそのクラスの JSDoc に無いときだけ短く足す（同じ文を3クラスへ写さない）。
*   **同じ事実を指す行の組**（どちらか1か所にだけ書き、もう一方は「書かなかった（理由：`番号` と同じ事実。`番号` に書いた（`ファイル` `関数`））」と記録する。どちらに書くかは、事実を担う側をコードで確かめて決める。下の「書く先の目安」はその初めの見当）：
    *   タスク1：`14-1017`・`A3-649`（`duplicateInPlaceWithinEdit`）、`64-017`・`A3-648`（`cut`）、`14-1026`・`A3-630`（`#resolvePastePlace`）、`14-1014`・`A3-622`（`copy`。中身は別の事実なので両方書いてよい）、`A3-651`・`A3-5073`（`Ctrl`+`D` の複製で作ったフォルダを自分のコピーに数えない。`duplicate` に書き、`duplicateInPlaceWithinEdit`（`Alt`＋ドラッグ）が自分のコピーに足すか足さないかはコードで確かめて別に書く）。
    *   タスク2：`14-1079`・`A1-908`（作業ファイルの出力は無い。`CanvasFileOperations` のクラスか `exportSprite` の一方）、`14-1075`・`14-1077`（`14-1075` は見出しの行。中身は `14-1077`）。
    *   タスク3：`A1-826`・`A3-1703`（直前に使った値の保存は無い）、`A3-1703`・`A1-844`（スポイトの取り込む項目を選ぶUIは無い。`StyleEyedropper` に書く）、`A3-3679`・`A3-4105`（ピッカーを開いたまま拡大縮小・回転すると色の変化が記録されない）、`A3-029`（タスク2で `CanvasLibrary` に書く）・`A3-1629`（`ShapeStyleEditor` には1文だけ）、`14-618` と `applyStyle` の既存の「直前に使った値を更新するのは本クラスだけ」（計画時点 150 行）。
    *   タスク4：`A1-907`・`A3-3302`（フリーハンドの線・`Enter`・`Ctrl`＋クリックでの終了・やり直しで点を戻す仕組みは無い）。
    *   タスク5：`14-702`・`A1-1147`（角と区間の切り替えを同じクラスに置く理由。先頭の責務定義は3行以内なので、理由はクラスの JSDoc に書く見当）。
    *   タスク6：`14-117`・`A1-1160`（`ShapeExtentReader` を `edit/` に置く理由。同上）、`A1-901`・`A3-3176`（整列・分布の対象は図形だけ）、`A1-903`・`A3-3183`（キーオブジェクト・キャンバス基準・指定間隔・中心の間隔の分布は無い）。
    *   タスク7：`14-670`・`A3-2098`（表示・ロックの影響を受けない）、`A1-924`・`A3-2096`（重なり順のボタンは無い）、`08-030`・`14-1127`（取り消し1回で戻る理由）、`14-1127`（後半）・`A3-540`（図形のスタイルを書き換えない）。
    *   タスク8：`14-161`・`A1-564`（`resolvePositionDelta` と `parseInputNumber` の受理の形の重複）・`A3-4216`（受理の条件は欄ごとに違う＝まとめない理由）。重複の事実は `resolvePositionDelta` に、まとめない理由は `parseInputNumber`（表の移し先）に書き、同じ文を両方に書かない。
*   **REQ 指定の2行の確かめ方（タスク3）**：
    *   `14-618`：書く前に `git grep -n "updateNewShapeStyle" -- js` で呼び出し元を確かめる（計画時点では `js/` の中の呼び出しは `js/edit/ShapeStyleEditor.js` だけ。`js/core/VectorModel.js` は定義と型の説明）。ほかに呼び出し元があれば、その事実を書き、5章に挙げる。`VectorModel` の中で直前に使った値を変える経路（`updateNewShapeStyle` 以外）があるかも `VectorModel.js` で確かめ、あれば5章に挙げる。
    *   `A3-1629`：読み込み中（`CanvasLibrary` の `getState().loading` が真の間）に選択中の変えられる図形が無いこと（またはこの経路を通ること）を、次でコードから確かめる：`VectorModel` の初期状態（図形・選択集合）、`CanvasLibrary.start()` の中で `#enterCanvas`（`replaceAllShapes`）から `#isLoading = false` までに `await` を挟むか、`replaceAllShapes` が選択集合を空にするか、`js/main.js` の読み込み中の入力の止め方（覆い要素・キー入力）。確かめられたら該当する関数（`#styleTargets` など、選択中の変えられる図形が無いときに直前に使った値だけへ向く分岐を持つ関数）の JSDoc に1文で書く（理由の詳しい中身は `CanvasLibrary` 側＝`A3-029` に任せ、重ねない）。確かめられなければ書かず、詳細作業内容に「書かなかった（理由：コードで確かめられなかった。確かめた範囲：…）」と書く。
*   **タスク間の注意**：場所の行番号は計画時点（コミット `0655c3c`）のもの。前のタスクで同じファイルに触れていれば（タスク2→タスク3の `A3-029`・`A3-1629` など）行番号がずれるので、関数名・文言で探す。

### 要件2: コメントの書き方
*   先頭の責務定義は3行以内。収まらない中身は、そのファイルの主なクラス・関数の JSDoc に書く。責務定義を書き直すときも、今のコードがしている範囲を超えない。
*   今の形だけを書く。経緯（Phaseの番号、足した・変えた・変えていない・以前は・従来の・旧来の、旧称、予定、DIR・REQ・RES への参照）と、開発資料の章・節への参照（「2章」「3章13.」「`_doc/arch/…`」など）は書かない。今の動きを述べる文（「位置は 0 のまま」「足した点」など）は経緯に当たらない。表の行の原文に Phase の番号があっても（`14-670`「Phase 11-05：」、`A3-617`「Phase 12-04」など）書かない。
*   呼び出し元を書く行（`14-1009`・`14-1040`・`14-1109`・`14-1120`・`14-1132`・`14-1143`）は、`js/main.js` の節の番号（「`// 7.15.`」など）を書かず、呼び出し元のファイル・関数・コールバックの名前で書く（`Grep` で今の呼び出し元を確かめる）。他ファイルの手順の番号（`14-143` の「受理判定の手順5」など）も、その番号が相手のファイルのコメントに今もある場合だけ使い、無ければ判定の名前・中身で書く。
*   確かめていないこと（検証の状態・実測していない数値の見積もり・「〜を確認する」のような検証の指示）は、確かめた事実のように書かない（`14-1077` の「起動時間を確認する」など。書けるのはコードで確かめた事実＝起動時に全記録を一度読み出すこと。書かなかった部分は詳細作業内容に記す）。
*   「〜は無い」（作らない機能）の行は、「〜を持たない」「〜はしない」の今の形で書く（「作らない」「予定は無い」のように予定の言い方にしない）。
*   既存の書きぶり（日本語、`@param`・`@returns` の形）に合わせる。理由が要る決まり（「ここだけで求める」「この順に呼ぶ」など）は理由も書く。

### 要件3: `js/edit/` の既存のコメントの経緯を直す
計画の最初に次の3つで検索し、目で確かめた結果（コミット `0655c3c` 時点の行番号）。
`git grep -n -E "従来|旧来|Phase ?[0-9]|以前は|旧称|PROJECT_ARCHITECTURE|_doc/arch|[0-9]章|\b(REQ|RES|DIR)\b" -- js/edit`
`git grep -n -E "で足した|で広げた|を足した|に足した|広げた|まだ|予定|後で|今後|将来|これまで|かつて|元は|移した|移設|分離した|切り出した|新設|廃止|変更前|変えていない|互換|以前|ようになった|なくなった|サブフェイズ|フェイズ" -- js/edit`
`git grep -n -E "今まで|もともと|足した|追加した|変えた|変更した|当面|暫定|いずれ|旧|置き換えた|これから|本作業|本Phase|今回|外した|入れ直|ていた|変えないため|既存の" -- js/edit`
各行は、そのファイルを扱うタスクで直す（今の形を述べる文に書き直すか、要らなければ消す）。

| ファイル:行（計画時点） | 語句 | 扱うタスク |
| ---- | ---- | ---- |
| `js/edit/ShapeInserter.js:29` | クラスの JSDoc「インポート（Phase 03-05）の共通処理として用いる」の Phase の番号 | タスク1 |
| `js/edit/StylePanelRules.js:4` | 先頭の責務定義「識別子の「Panel」は表示の部品一般を指す名前として残す（実体はオプションバー）」（名前を「残す」は、実体がオプションバーになっても旧称を残したという経緯の言い方。上の3つの検索には掛からず、監査で見つかった。「識別子の「Panel」は表示の部品一般を指す（実体はオプションバー）」の今の形に直す） | タスク3 |
| `js/edit/EndpointSnapper.js:277` | `findDragSnap` の手順1「呼び出し側が従来の確定を行う」 | タスク4 |
| `js/edit/TransformInputRules.js:116` | `parseInputNumber`「（`PositionInputRules`を変えないため、このファイルにも書く）」（`PositionInputRules` を変えなかったという経緯の言い方。`A3-4216` の「受理の条件は欄ごとに違う（共通の関数にまとめない理由）」に書き直す） | タスク8 |

*   書き直しの例：「インポート（Phase 03-05）」→「インポート（`CanvasFileOperations.importFile`）」（呼び出し元を `Grep` で確かめる）。「呼び出し側が従来の確定を行う」→ 吸い付かないときに呼び出し側が行う確定（何を呼ぶか）を呼び出し元（`js/core/InputTracker.js` など）で確かめて今の形で書く（例：「呼び出し側が吸い付きの無い通常の確定を行う」）。
*   直さないもの（経緯に当たらないと判断した一致）：
    *   「既存の」（`CanvasFileOperations.js:73`「`insertDocument`の既存の働き」、`CanvasLibrary.js:139`「既存の通知経路」・`:179`「手順6の既存の働き」、`ClipboardController.js:69`・`:180`「既存の唯一の削除経路」、`ShapeStyleEditor.js:146`・`:150`「既存のメソッド」「既存の変更メソッド」、`TransformInputRules.js:3`「既存の関数」）：今あるもの（ほかの箇所の今の働き）を指す言い方で、経緯に当たらない。
    *   「旧版のマイグレーション」（`CanvasLibrary.js:69`）：データの版の説明で経緯に当たらない。
    *   「まだ確定していない保存」（`CanvasLibrary.js:84`・`:307`）・「足した点」「追加した図形」「変更したか」「最後に開いていた」「入っていた」「ドラッグしていた」「選んでいた点」「閾値以前」（`ShapeStyleEditor.js:43`）・「いずれ」（「いずれか」）・「外した入れ子」（`SnapshotAdapter.js:59`。折りたたみを除いた入れ子）・「変えない」（今の動き）：今の状態・動きを述べる言い方。
    *   `ShapeStyleEditor.js:150`（`applyStyle`「直前に使った値を更新するのは本クラスだけ」）は経緯ではないが、`14-618` をクラスの JSDoc に書くときに同じ事実が2か所になる。タスク3で、クラスの JSDoc に書いたうえで `applyStyle` 側は「既存の変更メソッドを続けて呼ばない」理由として残すか短くするかを決める（同じ事実を2か所に書かない）。

### 要件4: コメントだけを変える（各タスクの「作業内容」の(b)）
*   差分はコメント（`/** … */`・`/* … */`・`//`）の行と、コメントだけの空行に限る。コード・名前・空白・ファイルの分け方・テストは変えない。
*   確かめ方（Git Bash。リポジトリのルートで。出力が空なら合格）：
    ```
    git diff -U0 -- js/edit | grep -E '^[+-]' | grep -v -E '^(\+\+\+|---) ' | sed -E 's/^[+-][[:space:]]*//' | grep -v -E '^(\*|/\*|//)' | grep -v -E '^$'
    ```
    行末のコメントを書き換えた行（コードの後ろに `//` がある行）はこのコマンドで弾かれるので、その行は個別に目で見てコード部分が同じことを確かめ、詳細作業内容に挙げる。このコマンドは空行を一律に通すので、`git diff -U0 -- js/edit | grep -n -E '^[+-][[:space:]]*$'` で空行の `+`・`-` の行を出し、出た行があれば1つずつ `git diff -- 〈ファイル〉` の前後の行で、その空行がコメント（`/** … */`・`/* … */`）の中か、隣接するコメントだけの空行であることを確かめる（コードの行どうしの間の空行を足した・消した差分は不合格）。確かめた空行は詳細作業内容に挙げる。あわせて `git diff --name-only` で、変わったファイルがそのタスクまでの対象ファイルと本RESだけであることを確かめる。
*   `node --test` が全件合格する。

### 要件5: 書いた先の記録（各タスクの「作業内容」の(c)）
*   各タスクの「4. 詳細作業内容」に、扱った表の行ごとに次の形で**1行ずつ**、漏れなく書く（最後の突き合わせタスクがこの形をスクリプトで数える。番号はバッククォートで囲み、直後に ` → ` を置く。1行に番号を2つ以上並べない。ほかの箇所では「`番号` →」の形を使わない）：
    *   `` `14-1033` → `js/edit/ClipboardController.js` `cut` ``
    *   `` `14-768` → `js/edit/StylePanelRules.js` 先頭 ``
    *   `` `A3-648` → 書かなかった（理由：`64-017` と同じ事実。`64-017` に書いた（`js/edit/ClipboardController.js` `cut`）） ``
    *   `` `番号` → 書かなかった（理由：すでに書いてあった（`ファイル` `関数`）） `` ／ `` → 書かなかった（理由：担うのは `js/palette/…`。5章へ） ``
    *   表の移し先と違う所へ書いたときは `` `番号` → `実際に書いた先`（表の移し先：`…`） ``
    *   1つの表の行を複数の書き先・理由に分けたとき（中身を2か所に分けて書いた・一部だけが別の行と同じ事実で残りを書いた など。`A3-1703`・`14-1127`・`A3-2098` が当たる）も、その番号の行は1行だけにし、その1行の中に全部の書き先・理由を「；」で区切って並べる。同じ番号を2行に分けて書かない（タスク9は番号ごとにちょうど1回を数える）。1行の中で、ほかの番号の直後に ` → ` を置かない。例（形の例。どこに書くか・書かないかは各タスクでコードを確かめて決める）：
        *   `` `14-1127` → 前半：`js/edit/CompoundPathEditor.js` `toggle`；後半：書かなかった（理由：`A3-540` と同じ事実。`A3-540` に書いた（`js/edit/CompoundPathEditor.js` `toggle`）） ``
        *   `` `A3-2098` → `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`；`js/edit/GroupEditor.js` `GroupEditor`（自身のふるまいとして短く）；`ItemRenameEditor` には書かなかった（理由：すでに書いてあった（`js/edit/ItemRenameEditor.js` `ItemRenameEditor`）） ``
*   要件3で直した経緯の行は、別に「経緯：`ファイル` `関数`「直す前の語句」→ 直した／消した」の形で書く。

### 要件6: テストプレイ（発注者が行う）
*   エディタを開き、次がこれまでどおりできる（コメントだけの変更なので、ふるまいは変わらない）：図形を描いて線・塗りの色と太さを変える、スポイト（`I`）で色を写す、コピー・貼り付け・複製、整列・分布、重なり順の変更、フォルダにまとめる・解除、複合パスにする、パスの点を足す・消す・角を切り替える、位置・大きさの数値を入れる、取り消し・やり直し、キャンバスの新規作成・切り替え・名前の変更、ファイルを開く・インポートする。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/edit/` - 編集操作の手順（1件の編集操作としてモデルへ反映し、`beginEdit`／`commitEdit` を挟む）と、その規則（状態を持たない関数）、キャンバス一覧・ファイル操作・履歴のスナップショット・外枠の照会。（コメントだけを変える）
*   **関連する論理クラス**: `ClipboardController`・`ShapeInserter`・`SnapshotAdapter`・`CanvasLibrary`・`CanvasFileOperations`・`ShapeStyleEditor`・`StyleEyedropper`・`EndpointSnapper`・`PathJoiner`・`PathCornerEditor`・`PathVertexEditor`・`PathSplitEditor`・`ShapeExtentReader`・`ShapeAlignEditor`・`ShapeOrderEditor`・`GroupEditor`・`ItemRenameEditor`・`ItemStateEditor`・`CompoundPathEditor`・`NudgeEditor`・`PositionInputEditor`・`TransformInputEditor` と、規則の `StylePanelRules`・`ShapeAlignRules`・`ShapeOrderRules`・`PositionInputRules`・`TransformInputRules`。

### 参照する責務
*   各ファイルの責務は、そのファイルの先頭の責務定義（`head -4 〈ファイル〉`）を正とする。責務定義を書き直すときも、今のコードがしている範囲を超える責務を書かない。
*   主な対象の責務（先頭の責務定義から抜粋）：
    *   `ClipboardController`：アプリ内部のクリップボード（コピー・切り取りしたアイテム一式と貼り付けの段数）の保持と、コピー・切り取り・貼り付け・同じ位置に貼り付け・複製（Alt+ドラッグの記録しない複製を含む）の手順を、フォルダの形を保ったまま担う。`ShapeInserter`：作業データ形式の図形を平行移動して新しいidで追加し、追加した図形だけを選択する1件の編集操作（貼り付け・複製・インポートの共通処理）。`SnapshotAdapter`：履歴のスナップショットの取得とキャンバスへの適用（`HistoryManager` へ注入する capture/restore の実体）。
    *   `CanvasLibrary`：キャンバス一覧の管理（起動時の復元・開く・新規作成・名前の変更・削除・切り替え処理・自動保存・保存失敗の状態）。`CanvasFileOperations`：作業データファイル・スプライトを開く・インポートする手順と、出力（JS）の組み立て、キャンバスパレットの表示同期用の状態。
    *   `ShapeStyleEditor`：オプションバーでの変更とスタイルをまとめて当てる入口（`D`・スポイト）を、選択中で変えられる図形と直前に使った値へ反映する編集操作・ピッカー操作中の記録の確定・覚えている色の保持。`StylePanelRules`：スタイルのまとまりに出す値・色の変換・太さの受理・ON/OFF・まとめて当てる値の規則。`StyleEyedropper`：スポイトの待ち受けの状態の保持と通知、手本の図形からスタイルを取り込んで反映する手順（操作モード・InputTracker・ボタンを知らない）。
    *   `EndpointSnapper`：吸い付きの照会と、吸い付いた端点での描き足し・結合・閉じる操作、続けて引く線の点を打つ・消す・終える操作のモデルへの反映。`PathJoiner`：選択中の線の結合（閉じる・2本の結合）の1件の編集操作と、結合できる選択かの照会。
    *   `PathCornerEditor`・`PathVertexEditor`・`PathSplitEditor`：頂点の選択で選んだ点を対象にした、角・区間の切り替え／点の追加・削除／分割・区間の削除の1件の編集操作と照会（DOM・操作モードの解釈・図形種別の判定・ハンドル名の形式を持たない）。
    *   `ShapeExtentReader`：選択中で変えられる図形などの外枠（書き出しの `bounds` と同じ求め方）と、線を含まない外枠の照会のみ（図形・選択集合・履歴を変えない）。`ShapeAlignEditor`・`ShapeAlignRules`：整列・分布の1件の編集操作と、その移動量の規則。
    *   `ShapeOrderEditor`・`ShapeOrderRules`：重なり順の変更と行のドラッグでの出し入れ・並べ替えの1件の編集操作と、並びの規則。`GroupEditor`：まとめる・解除・空のフォルダ・削除の1件の編集操作。`ItemRenameEditor`：名前を変える1件の編集操作。`ItemStateEditor`：表示・ロックの切り替えの1件の編集操作とその行だけの表示の一時的な記憶。`CompoundPathEditor`：複合パスの切り替えの1件の編集操作。
    *   `NudgeEditor`：選んでいる図形・頂点を指定の量だけ動かす1件の編集操作。`PositionInputEditor`・`PositionInputRules`：位置の数値入力の表示と移動の手順、その規則。`TransformInputEditor`・`TransformInputRules`：幅・高さ・角度・反転の数値入力の表示と変形の手順、その規則。
*   開発資料（`PROJECT_ARCHITECTURE.md`）は冒頭の「記載基準」（1〜17行）と、表の行が指す行だけを読む。`_doc/arch/` も表の行が指す行だけを読む。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし（今回は資料・`_doc/arch/`・行き先の表を変えない。資料の書き直しは後のサブフェイズで行う）。

## 3. タスクリスト
各実装タスクの作業内容は、共通して次の(a)〜(e)を含む（手順の詳細は2章）。
(a) 扱う表の行ごとに、元の資料の該当する行を読み、移し先のコメントと対象の処理（中身と呼び出し元）を読んで、書く事実をコードで確かめてから書く（要件1・2）。(b) 差分がコメントだけであることを2章のコマンドで確かめ、`node --test` が全件合格することを確かめる（要件4）。(c) RESの詳細作業内容に、表の行ごとの書いた先を2章の形で漏れなく書く（要件5）。(d) コード修正完了後、JSDocコメントの記載漏れがないことを確認する（触れた関数・型の JSDoc に `@param`・`@returns` の欠けが無いこと）。(e) タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させ、タスクを [x] にする。
各行の書式：`番号`（元の資料の行・表の移し先）。元の資料は `14-*` が `_doc/arch/14_edit.md`、`A*-*` が `PROJECT_ARCHITECTURE.md`。

*   [x] タスク1: クリップボード・挿入・スナップショット（`ClipboardController`・`ShapeInserter`・`SnapshotAdapter`）（22行）
    *   **対象ファイル** :
        *   `./js/edit/ClipboardController.js` :（更新・コメントのみ。`ClipboardController` のクラス・`copy`・`cut`・`duplicate`・`duplicateInPlaceWithinEdit`・`#resolvePastePlace` の JSDoc）
        *   `./js/edit/ShapeInserter.js` :（更新・コメントのみ。`ShapeInserter` のクラス・`#insertsAtTarget`・`insertDocument` の JSDoc）
        *   `./js/edit/SnapshotAdapter.js` :（更新・コメントのみ。`SnapshotAdapter` のクラス・`capture`・`restore` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（22行）：
            *   `ClipboardController`（16行）：`14-010`（14_edit.md 3・`duplicate`）・`14-1009`（119・クラス）・`14-1014`（120・`copy`。`duplicate` も同じ）・`14-1017`（120・`duplicateInPlaceWithinEdit`）・`14-1023`（120・クラス）・`14-1026`（121・`#resolvePastePlace`）・`14-1033`（122・`cut`）・`64-017`（`_doc/arch/64_RemovalRules.md` 10・`cut`）・`A3-103`（559・`cut`）・`A3-617`（623・クラス）・`A3-622`（625・`copy`）・`A3-630`（626・`#resolvePastePlace`）・`A3-648`（631・`cut`）・`A3-649`（631・`duplicateInPlaceWithinEdit`）・`A3-651`（626・`duplicate`）・`A3-5073`（1054・`duplicateInPlaceWithinEdit`）
            *   `ShapeInserter`（2行）：`14-246`（14_edit.md 47・`#insertsAtTarget` の JSDoc）・`15-107`（`_doc/arch/15_io.md` 17・`insertDocument`）
            *   `SnapshotAdapter`（4行）：`14-262`（14_edit.md 3・クラス）・`14-1052`（129・`restore`）・`15-105`（`_doc/arch/15_io.md` 17・`capture`）・`A3-576`（598・`restore`）
        *   同じ事実の組（2章）：`14-1017`・`A3-649`、`64-017`・`A3-648`、`14-1026`・`A3-630`、`A3-651`・`A3-5073`。`14-010`（頂点の選択モードでも複製が動く）は `ensureSelectMode()` を通らないことを `duplicate` と呼び出し元（`js/main.js` の `KeyboardShortcuts` のコールバック）で確かめる。`14-246` の理由（テストが末尾に入る値を確かめている）は `test/edit/ClipboardController.test.js` を読んで確かめ、`insertsAtTarget: true` を渡す側（`js/main.js`）も確かめる。
        *   直す経緯（要件3）：`ShapeInserter.js` の計画時点 29 行（「インポート（Phase 03-05）」）。
        *   上の(a)〜(e)を行う。

*   [x] タスク2: キャンバス一覧・ファイル操作（`CanvasLibrary`・`CanvasFileOperations`）（19行）
    *   **対象ファイル** :
        *   `./js/edit/CanvasLibrary.js` :（更新・コメントのみ。`CanvasLibraryState` の typedef、`CanvasLibrary` のクラス・`start`・`createCanvasFromShapes` の JSDoc）
        *   `./js/edit/CanvasFileOperations.js` :（更新・コメントのみ。`CanvasFileOperations` のクラス・`exportSprite`・`importFile` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（19行）：
            *   `CanvasLibrary`（14行）：`14-1072`（14_edit.md 138・クラス）・`14-1075`（140・`start`。見出しの行）・`14-1077`（141・`start`）・`A2-1008`（508・クラス）・`A3-025`（549・クラスの「■ 起動時の復元」）・`A3-028`（549・同）・`A3-029`（549・同）・`A3-030`（549・同）・`A3-588`（603・クラスの「■ 自動保存」。`js/edit/` の分だけ）・`A3-1021`（642・クラスの「■ 保存に失敗した変更の保持」）・`A3-1026`（644・`createCanvasFromShapes`）・`A3-1031`（647・クラスの「■ 切り替え処理」手順1）・`A3-1042`（657・`CanvasLibraryState` の `openCanvasId`）・`A3-1084`（667・`createCanvasFromShapes`）
            *   `CanvasFileOperations`（5行）：`14-1079`（14_edit.md 142・クラス）・`14-1088`（144・`importFile`）・`A1-817`（375・`exportSprite`）・`A1-908`（375・`exportSprite`）・`A3-1069`（664・`exportSprite`）
        *   `A3-025`・`A3-029`・`A3-030`（読み込み中の操作の扱い）は、`js/main.js` の読み込み中の覆い要素・キー入力の扱いと `VectorModel` の初期状態をコードで確かめてから、クラスの JSDoc の「読み込み完了前の操作の扱い」（計画時点 154〜156 行）に足す。`A3-029` はタスク3の `A3-1629` の詳しい中身を持つ側になる（ここに書いた事実をタスク3が重ねない）。`A3-028`（図形一式を変える操作を足すときは読み込み中の扱いが要る）は同じ段落に、今の決まりの言い方で書く。`14-1077` は全記録を一度読み出すことだけを書き、「起動時間を確認する」は書かない（2章 要件2）。`A3-588` は計画時点 76 行にある事実で足りるかを確かめる（2章 要件1の手順6）。`A3-1042`（同じ間＝開いているキャンバスの記録の削除に成功してから切り替えが完了するまで）は `#deleteOpenCanvas` で確かめる。
        *   同じ事実の組（2章）：`14-1079`・`A1-908`、`14-1075`・`14-1077`。
        *   上の(a)〜(e)を行う。

*   [x] タスク3: スタイル（`ShapeStyleEditor`・`StylePanelRules`・`StyleEyedropper`）（22行。REQ 指定の `14-618`・`A3-1629` を含む）
    *   **対象ファイル** :
        *   `./js/edit/ShapeStyleEditor.js` :（更新・コメントのみ。`COLOR_ITEMS`、`ShapeStyleEditor` のクラス・`getPanelView`・`setStrokeEnabled`・`applyStyle`・`#setEnabled`・`#styleTargets`・`#finishPreview` の JSDoc）
        *   `./js/edit/StylePanelRules.js` :（更新・コメントのみ。先頭の責務定義）
        *   `./js/edit/StyleEyedropper.js` :（更新・コメントのみ。`StyleEyedropper` のクラスの JSDoc）
    *   **作業内容** :
        *   扱う表の行（22行）：
            *   `ShapeStyleEditor`（15行）：`14-618`（14_edit.md 67・クラス。REQ 指定）・`14-619`（67・`COLOR_ITEMS`）・`14-632`（69・`#styleTargets`）・`14-769`（67・`#finishPreview`）・`A1-826`（375・クラス）・`A3-1623`（744・`getPanelView`）・`A3-1625`（744・`#setEnabled`）・`A3-1629`（745・該当する関数。REQ 指定）・`A3-1652`（747・`#finishPreview`）・`A3-1653`（748・クラス）・`A3-1659`（750・クラス）・`A3-1666`（751・`setStrokeEnabled`）・`A3-1703`（754・クラス）・`A3-3679`（980・`#finishPreview`）・`A3-4105`（999・クラス）
            *   `StylePanelRules`（1行）：`14-768`（14_edit.md 58・先頭）
            *   `StyleEyedropper`（6行）：`14-1040`（14_edit.md 124・クラス）・`A1-844`（375・クラス）・`A3-2263`（808・クラス）・`A3-2264`（808・クラス）・`A3-2269`（810・クラス）・`A3-2270`（810・クラス）
        *   `14-618`・`A3-1629` は2章 要件1の「REQ 指定の2行の確かめ方」に従う。`14-618` を書いたら、`applyStyle` の計画時点 150 行の同じ事実との重なりを解く（2章 要件3の末尾）。
        *   同じ事実の組（2章）：`A1-826`・`A3-1703`、`A3-1703`・`A1-844`（取り込む項目を選ぶUIは `StyleEyedropper` 側）、`A3-3679`・`A3-4105`。`A3-1653`・`A3-1659` はクラスの JSDoc の計画時点 43 行（`Tab` でフォーカスを移した場合の対の崩れ）と重ならないよう、足りない分（取り消しで戻れなくなる点など）だけを足す。`A3-2269`・`A3-2270`（待ち受けが続く／やめる操作）は、やめる・続くを決める側（`js/main.js` の `applyMode`・`abortOngoingOperation` など）をコードで確かめ、`StyleEyedropper` が担う範囲（`stop`・`cancelPicking` の呼ばれ方）として書く。キーの割り当てだけの事実で `js/edit/` が担わない分は5章へ。`14-768`（`PathJoinRules` と `PathJoiner` の分け方に合わせた）は「合わせた」の経緯の言い方にせず、今の分け方（手順は `ShapeStyleEditor`、規則は本ファイル）として3行以内に収める。
        *   直す経緯（要件3）：`StylePanelRules.js` の計画時点 4 行（先頭の責務定義「識別子の「Panel」は表示の部品一般を指す名前として残す（実体はオプションバー）」→「識別子の「Panel」は表示の部品一般を指す（実体はオプションバー）」）。`14-768` を書き足すのと同じ書き直しで行い、先頭の責務定義を3行以内に収める。
        *   上の(a)〜(e)を行う。

*   [x] タスク4: 吸い付き・続けて引く線・結合（`EndpointSnapper`・`PathJoiner`）（14行）
    *   **対象ファイル** :
        *   `./js/edit/EndpointSnapper.js` :（更新・コメントのみ。`EndpointSnapper` のクラス・`findDrawnLinePointSnap`・`findVertexDragSnap`・`findDragSnap`・`clickDrawnLine`・`#reflectDrawnJoin` の JSDoc）
        *   `./js/edit/PathJoiner.js` :（更新・コメントのみ。`canJoin`・`join` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（14行）：
            *   `EndpointSnapper`（12行）：`14-582`（14_edit.md 57・`#reflectDrawnJoin`）・`A1-866`（375・クラス）・`A1-907`（375・`clickDrawnLine`）・`A1-939`（375・クラス）・`A3-534`（576・クラス）・`A3-1579`（732・`findDrawnLinePointSnap`）・`A3-1596`（737・`findDrawnLinePointSnap`）・`A3-1598`（737・`findVertexDragSnap`）・`A3-3260`（928・`clickDrawnLine`）・`A3-3292`（937・`clickDrawnLine`）・`A3-3293`（937・`clickDrawnLine`）・`A3-3302`（939・クラス）
            *   `PathJoiner`（2行）：`A3-1135`（685・`join`）・`A3-1138`（686・`canJoin`）
        *   同じ事実の組（2章）：`A1-907`・`A3-3302`。`A3-534` の記録の時点（頂点のドラッグ・線を引く・弧・矩形・円）は `js/core/InputTracker.js` の `beginEdit`／`commitEdit` の呼び出しで確かめ、`EndpointSnapper` には「吸い付きは座標を決めるだけで別の編集操作にならない」ことを中心に書く（記録の時点の詳細が `js/core/InputTracker.js` のコメントにすでにあれば重ねない）。`A3-3292`・`A3-3293` の判定の順（2.が3.より先）は `clickDrawnLine` の今の手順の番号で確かめる。`A1-939` は吸い付きの対象・ガイド・オン/オフ等を持たないことを `js/` 全体の `Grep` で確かめる。
        *   直す経緯（要件3）：`EndpointSnapper.js` の計画時点 277 行（「呼び出し側が従来の確定を行う」）。
        *   上の(a)〜(e)を行う。

*   [x] タスク5: パスの点の編集（`PathCornerEditor`・`PathVertexEditor`・`PathSplitEditor`）（9行）
    *   **対象ファイル** :
        *   `./js/edit/PathCornerEditor.js` :（更新・コメントのみ。先頭の責務定義、`PathCornerEditor` のクラス・`getView`・`toggle`・`getSegmentSwitchAvailability` の JSDoc）
        *   `./js/edit/PathVertexEditor.js` :（更新・コメントのみ。`PathVertexEditor` のクラス・`insertAt` の JSDoc）
        *   `./js/edit/PathSplitEditor.js` :（更新・コメントのみ。`PathSplitEditor` のクラスの JSDoc）
    *   **作業内容** :
        *   扱う表の行（9行）：
            *   `PathCornerEditor`（6行）：`14-702`（14_edit.md 93・クラス）・`A1-856`（375・`getSegmentSwitchAvailability`）・`A1-868`（375・`getView`）・`A1-1147`（382・先頭）・`A3-3533`（949・クラス）・`A3-3535`（950・`toggle`）
            *   `PathVertexEditor`（2行）：`14-770`（14_edit.md 106・クラス）・`A3-5126`（1060・`insertAt`）
            *   `PathSplitEditor`（1行）：`A1-878`（375・クラス）
        *   同じ事実の組（2章）：`14-702`・`A1-1147`。`A1-856`・`A1-868`・`A1-878`（ハイライト表示・キー・ボタンが無い）は、本クラスが持たない入口として書ける分だけを書き、キー・ボタンの割り当て・表示だけの事実は `js/palette/`・`js/main.js` などが担うので5章へ（前のサブフェイズの `A3-1209`・`A1-877` と同じ扱い）。`A3-5126`（カーソルが次にマウスを動かすまで前のまま）は、`insertAt` がカーソルの更新を呼ばないことと呼び出し元（`js/core/InputTracker.js`）で確かめる。
        *   上の(a)〜(e)を行う。

*   [x] タスク6: 外枠・整列・分布（`ShapeExtentReader`・`ShapeAlignEditor`・`ShapeAlignRules`）（22行）
    *   **対象ファイル** :
        *   `./js/edit/ShapeExtentReader.js` :（更新・コメントのみ。先頭の責務定義、`ShapeExtentReader` のクラス・`getSelectedGeometryBounds`・`getShapeBounds` の JSDoc）
        *   `./js/edit/ShapeAlignEditor.js` :（更新・コメントのみ。`ShapeAlignEditor` のクラス・`apply` の JSDoc）
        *   `./js/edit/ShapeAlignRules.js` :（更新・コメントのみ。先頭の責務定義、`computeAlignMoves` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（22行）：
            *   `ShapeExtentReader`（9行）：`14-105`（14_edit.md 6・`getShapeBounds`）・`14-112`（7・クラス）・`14-117`（8・クラス）・`14-118`（8・クラス）・`A1-891`（375・`getSelectedGeometryBounds`）・`A1-1160`（382・先頭）・`A3-3640`（975・クラス）・`A3-3642`（975・`getSelectedGeometryBounds`）・`A3-4070`（996・`getSelectedGeometryBounds`）
            *   `ShapeAlignEditor`（8行）：`A1-900`（375・クラス）・`A1-901`（375・`apply`）・`A1-904`（375・`apply`）・`A1-918`（375・`apply`）・`A3-3135`（897・クラス）・`A3-3168`（908・クラス）・`A3-3176`（910・クラス）・`16-697`（`_doc/arch/16_test.md` 109・移し先は `test/edit/ShapeAlignEditor.test.js` の先頭）
            *   `ShapeAlignRules`（5行）：`14-773`（14_edit.md 80・先頭）・`A1-903`（375・`computeAlignMoves`）・`A3-3153`（902・`computeAlignMoves`）・`A3-3158`（903・`computeAlignMoves`）・`A3-3183`（911・`computeAlignMoves`）
        *   同じ事実の組（2章）：`14-117`・`A1-1160`、`A1-901`・`A3-3176`、`A1-903`・`A3-3183`。`14-105`（サムネイルの外枠は `edit/` のこの照会で求めて wiring が渡す）は `getShapeBounds` の呼び出し元（`js/wiring/` など）で確かめる。`A3-3640`・`A3-4070`（ステータスバー・整列・分布・ハンドル・範囲選択などが使う外枠）は、それぞれの呼び出し元を `Grep` で確かめた分だけを書く（`ShapeExtentReader` を通らない使い手の事実は書かない）。`A3-3158`（`max` が最大の図形が並べた末尾でないとき）は `computeAxisMoves` の分布の手順で確かめる。`16-697` は書かない（2章 要件1の手順6。5章へ）。`14-773`（`ShapeOrderRules` と同じ分け方）は「合わせた」の経緯の言い方にせず今の分け方として3行以内に収める。
        *   上の(a)〜(e)を行う。

*   [x] タスク7: 重なり順・フォルダ・名前・表示とロック・複合パス（`ShapeOrderEditor`・`ShapeOrderRules`・`GroupEditor`・`ItemRenameEditor`・`ItemStateEditor`・`CompoundPathEditor`）（27行）
    *   **対象ファイル** :
        *   `./js/edit/ShapeOrderEditor.js` :（更新・コメントのみ。`ShapeOrderEditor` のクラス・`moveTo` の JSDoc）
        *   `./js/edit/ShapeOrderRules.js` :（更新・コメントのみ。先頭の責務定義）
        *   `./js/edit/GroupEditor.js` :（更新・コメントのみ。`GroupEditor` のクラス・`groupSelection`・`removeSelection` の JSDoc）
        *   `./js/edit/ItemRenameEditor.js` :（更新・コメントのみ。`ItemRenameEditor` のクラス・`rename` の JSDoc）
        *   `./js/edit/ItemStateEditor.js` :（更新・コメントのみ。`ItemStateEditor` のクラスの JSDoc）
        *   `./js/edit/CompoundPathEditor.js` :（更新・コメントのみ。`CompoundPathEditor` のクラス・`toggle` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（27行）：
            *   `ShapeOrderEditor`（7行）：`14-663`（14_edit.md 77・`moveTo`）・`14-670`（78・クラス）・`A1-924`（375・クラス）・`A3-2003`（758・クラス）・`A3-2096`（773・クラス）・`A3-2098`（774・クラス）・`A3-3272`（930・`moveTo`）
            *   `ShapeOrderRules`（1行）：`14-772`（14_edit.md 70・先頭）
            *   `GroupEditor`（3行）：`14-1106`（14_edit.md 151・`removeSelection`）・`14-1109`（153・クラス）・`A3-2059`（768・`groupSelection`）
            *   `ItemRenameEditor`（4行）：`14-1119`（14_edit.md 159・クラス）・`14-1120`（160・クラス）・`A1-920`（375・`rename`）・`A2-075`（399・クラス）
            *   `ItemStateEditor`（4行）：`14-1139`（14_edit.md 171・クラス）・`14-1143`（175・クラス）・`14-1153`（174・クラス）・`A1-926`（375・クラス）
            *   `CompoundPathEditor`（8行）：`08-030`（`_doc/arch/08_HistoryManager.md` 12・`toggle`）・`14-1127`（14_edit.md 164・`toggle`）・`14-1130`（165・クラス）・`14-1132`（167・クラス）・`14-1151`（166・クラス）・`14-1152`（165・クラス）・`A1-944`（375・クラス）・`A3-540`（578・`toggle`）
        *   同じ事実の組（2章）：`14-670`・`A3-2098`、`A1-924`・`A3-2096`、`08-030`・`14-1127`（前半）、`14-1127`（後半）・`A3-540`。`A3-2098` の「`GroupEditor`・`ItemRenameEditor` も同じ」は2章 要件1の手順6に従う。`A3-2003`（用途：機体の絵で円を多角形より手前に描く）は機能の用途として短く書く。`14-1151`（`ItemStateEditor` と同じ形の別のクラス）は、REQ が `14-729`・`14-751`（同じ形のクラスという文）を「ソースから読めるので消す」としたのと同じ性質の文なので、クラスの JSDoc の「`GroupEditor`に置かない理由」に短く添えるだけにとどめ、書いた先を記録する。`14-1130`（受理の判定は `ItemListWiring` が `core/GroupCommandRules` の規則で行う）は `js/wiring/ItemListWiring.js` の `#handleCompoundToggle` で確かめる。`A1-920`・`A1-926`・`A1-944`（Tab で次の行・maxlength・ドラッグでの連続の切り替え・キー・右クリックのメニューが無い）は、本クラスが持たない入口として書ける分だけを書き、一覧の UI・キーの割り当てだけの事実は `js/palette/`・`js/wiring/` が担うので5章へ。`14-772` は「同じ分け方」の経緯の言い方にせず今の分け方として3行以内に収める。
        *   上の(a)〜(e)を行う。

*   [x] タスク8: 微調整・位置と変形の数値入力（`NudgeEditor`・`PositionInputRules`・`PositionInputEditor`・`TransformInputRules`・`TransformInputEditor`）（8行）
    *   **対象ファイル** :
        *   `./js/edit/NudgeEditor.js` :（更新・コメントのみ。`NudgeEditor` のクラスの JSDoc）
        *   `./js/edit/PositionInputRules.js` :（更新・コメントのみ。`resolvePositionDelta` の JSDoc）
        *   `./js/edit/PositionInputEditor.js` :（更新・コメントのみ。`PositionInputEditor` のクラス・`#resolveTargetAndBounds` の JSDoc）
        *   `./js/edit/TransformInputRules.js` :（更新・コメントのみ。`parseInputNumber` の JSDoc）
        *   `./js/edit/TransformInputEditor.js` :（更新・コメントのみ。`TransformInputEditor` のクラスの JSDoc）
    *   **作業内容** :
        *   扱う表の行（8行）：
            *   `NudgeEditor`（1行）：`14-143`（14_edit.md 16・クラス）
            *   `PositionInputRules`（3行）：`14-161`（14_edit.md 23・`resolvePositionDelta`）・`A1-564`（141・`resolvePositionDelta`）・`A3-3091`（885・`resolvePositionDelta`）
            *   `PositionInputEditor`（2行）：`14-184`（14_edit.md 28・`#resolveTargetAndBounds`）・`A3-3104`（890・クラス）
            *   `TransformInputRules`（1行）：`A3-4216`（1018・`parseInputNumber`）
            *   `TransformInputEditor`（1行）：`A1-890`（375・クラス）
        *   同じ事実の組（2章）：`14-161`・`A1-564`（重複の事実は `resolvePositionDelta`）・`A3-4216`（まとめない理由は `parseInputNumber`）。`14-161` の「まとめるときは本クラスを変える」は予定の言い方にせず、2つの関数の受理の形をそろえておく決まり（片方を変えるときはもう一方も確かめる）として今の形で書くか、`parseInputNumber` 側の記述で足りれば書かない。`14-143` の呼び出し側の判定（ドラッグ中・入力欄との競合・進行中の入力操作の中断）は `js/core/KeyboardShortcuts.js` などの呼び出し側で確かめ、手順の番号は相手のコメントに今あるときだけ使う。`A3-3091` は小数第1位の表示と丸めない移動量（`resolvePositionDelta` の計画時点 41 行にある）に、例と取り消しが1件増えることを足す（取り消しが1件増えることは `NudgeEditor` が移動量0でないとき記録することで確かめる）。
        *   直す経緯（要件3）：`TransformInputRules.js` の計画時点 116 行（「（`PositionInputRules`を変えないため、このファイルにも書く）」を `A3-4216` の今の理由に書き直す）。
        *   上の(a)〜(e)を行う。

*   [x] タスク9: 突き合わせ（固定タスク）
    *   **対象ファイル** :
        *   `./_log/res/261202_1013_RES_Phase14-02c_Edit_Comments.md` :（更新・結果の数を書く）
    *   **作業内容** :
        *   【前提】の抽出のコマンドをもう一度実行し、141行の番号と REQ 指定の2行（`14-618`・`A3-1629`）の計143の番号が、本RESの「4. 詳細作業内容」に「`` `番号` → ``」の形でそれぞれちょうど1回ずつ出ていることを（複数の書き先・理由を1行に並べた番号も、2章 要件5のとおり1回と数える）、スクリプト（node。スクラッチの場所に置き、リポジトリには置かない）で機械的に確かめる（番号は前後を区切って照合し、`14-115` が `14-1152` に一致するような部分一致で数えない）。不足・重複があれば番号を挙げ、該当タスクの欄を直す（コードは直さない）。
        *   計画のコミット（`git log --diff-filter=A --format=%h -- _log/res/261202_1013_RES_Phase14-02c_Edit_Comments.md`）を基準に、`git diff 〈計画のコミット〉 -- js/edit` がコメントだけであること（2章 要件4のコマンドの `git diff -U0 -- js/edit` を `git diff -U0 〈計画のコミット〉 -- js/edit` に替えて実行し、出力が空。空行の `+`・`-` の行の確かめも同じく基準のコミットに替えて行い、出た空行がコメントの中か隣接するコメントだけの空行であることを確かめる）と、`git diff --name-only 〈計画のコミット〉` に `js/edit/` のファイルと本RES以外が無いことを確かめる。
        *   `node --test` が全件合格することを確かめる。
        *   結果の数（対象の番号の数・1回ずつ出た数・不足と重複の数・変わった `js/edit/` のファイルの数・コメント以外の差分の行の数・`node --test` の合格数）を詳細作業内容に書く。

*   [x] タスク10: 開発資料への反映は行わない（固定タスク）
    *   **対象ファイル** :
        *   `./_log/res/261202_1013_RES_Phase14-02c_Edit_Comments.md` :（更新・確認の結果を書く）
    *   **作業内容** :
        *   開発資料（`PROJECT_ARCHITECTURE.md`）への反映は**行わない**（資料の書き直しは後のサブフェイズで行うため。今回は資料を変えない）。`git diff --name-only 〈計画のコミット〉 -- PROJECT_ARCHITECTURE.md _doc/arch ./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table` が空であることを確かめ、詳細作業内容に書く。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。表の行ごとの書いた先は2章 要件5の形で書く。

### タスク1: クリップボード・挿入・スナップショット（`ClipboardController`・`ShapeInserter`・`SnapshotAdapter`）
*   **作業内容** :
    *   (a) 22行すべてについて、元の資料の該当行を読み、`main.js`（`KeyboardShortcuts` のコールバック・`performPaste`・`duplicateSelection` の注入・`insertsAtTarget: true`）、`MenuBarWiring`、`CanvasFileOperations.importFile`（`insertDocument` の呼び出し）、`VectorModel.replaceAllShapes`、`InsertTargetRules` の番号の並び、テスト（`ClipboardController.items.test.js` が末尾へ入る値を確かめる・`CompoundPath.flow.test.js` が複合パスの copy→paste を確かめる）で事実を確かめて書いた。`14-010` は `main.js` の `duplicate` コールバックが `ensureSelectMode` を呼ばないことを確かめた。
    *   (b) 差分は3ファイルのコメントだけ。確認コマンドの出力は空。空行の `+`・`-` の行は無い。行末コメントの書き換えは無い。`git diff --name-only` は `js/edit/ClipboardController.js`・`ShapeInserter.js`・`SnapshotAdapter.js` のみ（RES は作業ツリー上の別更新）。`node --test` は 4457 件すべて合格。
    *   (d) 触れた JSDoc は `@param`・`@returns` を変えていない（欠けは無い）。
    *   経緯：`js/edit/ShapeInserter.js` クラスの JSDoc「インポート（Phase 03-05）」→「インポート（`CanvasFileOperations.importFile`）」に直した。
    *   `` `14-010` → `js/edit/ClipboardController.js` `duplicate` ``
    *   `` `14-1009` → `js/edit/ClipboardController.js` `ClipboardController` ``
    *   `` `14-1014` → `js/edit/ClipboardController.js` `copy` ``
    *   `` `14-1017` → `js/edit/ClipboardController.js` `duplicateInPlaceWithinEdit` ``
    *   `` `14-1023` → `js/edit/ClipboardController.js` `ClipboardController` ``
    *   `` `14-1026` → `js/edit/ClipboardController.js` `#resolvePastePlace` ``
    *   `` `14-1033` → `js/edit/ClipboardController.js` `cut` ``
    *   `` `64-017` → `js/edit/ClipboardController.js` `cut` ``
    *   `` `A3-103` → `js/edit/ClipboardController.js` `cut` ``
    *   `` `A3-617` → `js/edit/ClipboardController.js` `ClipboardController` ``
    *   `` `A3-622` → `js/edit/ClipboardController.js` `copy` ``
    *   `` `A3-630` → 書かなかった（理由：`14-1026` と同じ事実。`14-1026` に書いた（`js/edit/ClipboardController.js` `#resolvePastePlace`。持ち替えの例も含めて書いた）） ``
    *   `` `A3-648` → 書かなかった（理由：`64-017` と同じ事実。`64-017` に書いた（`js/edit/ClipboardController.js` `cut`）） ``
    *   `` `A3-649` → 書かなかった（理由：`14-1017` と同じ事実。`14-1017` に書いた（`js/edit/ClipboardController.js` `duplicateInPlaceWithinEdit`）） ``
    *   `` `A3-651` → `js/edit/ClipboardController.js` `duplicate` ``
    *   `` `A3-5073` → `js/edit/ClipboardController.js` `duplicateInPlaceWithinEdit`（`Alt`＋ドラッグの複製は自分のコピーを変えないことを、コードで確かめて書いた。`Ctrl`+`D` の分は `A3-651` と同じ事実で `duplicate` に書いた） ``
    *   `` `14-246` → `js/edit/ShapeInserter.js` `#insertsAtTarget`（表の移し先：`ShapeInserter` の `#insertsAtTarget` の JSDoc） ``
    *   `` `15-107` → `js/edit/ShapeInserter.js` `insertDocument` ``
    *   `` `14-262` → `js/edit/SnapshotAdapter.js` `SnapshotAdapter` ``
    *   `` `14-1052` → `js/edit/SnapshotAdapter.js` `restore` ``
    *   `` `15-105` → `js/edit/SnapshotAdapter.js` `capture` ``
    *   `` `A3-576` → `js/edit/SnapshotAdapter.js` `restore` ``
    *   メモ：`14-1014` は `copy` に書き、`duplicate` は「複製も同じ」の一言で `copy` に任せた。`14-1052` の「規則3・4」は番号が `InsertTargetRules.js` の先頭コメントにあるが、他ファイルの番号は使わず「今の値を引き継ぐ規則（元の場所のたどり）」と名前で書いた。`A3-579` は表で `消す:重なる`（`A3-576` と同じ）のため扱わない。

### タスク2: キャンバス一覧・ファイル操作（`CanvasLibrary`・`CanvasFileOperations`）
*   **作業内容** :
    *   (a) 19行すべてについて元の資料の該当行を読み、`main.js`（`#canvas-loading-cover` の同期・`onImport` の `loading` 判定・`prepareSwitch`＝`applyMode(SELECT)`・`model.onCollapsedChange` → `requestSave()`）、`VectorModel`（初期状態の `#items`・`#selectedIds`、`replaceAllShapes` が選択集合を空にし `onCollapsedChange` を通知しないこと）、`InputTracker.setMode`（作成途中の図形の破棄・選択解除）、`ItemAttributeRules.resolveItems`（フォルダの `collapsed: true` を残す）、`ShapeInserter.insertDocument`（`place`・`asUnits`）、`DocumentFileIO`（作業データの出力メソッドが無いこと）で事実を確かめて書いた。`A3-588` は計画時点 76 行に折りたたみの記述があったが「履歴に記録しない」が無かったため足した。
    *   (b) 差分は `js/edit/CanvasLibrary.js`・`js/edit/CanvasFileOperations.js` のコメントだけ。確認コマンドの出力は空。空行の `+`・`-` の行は無い。行末コメントの書き換えは無い。`git diff --name-only` は上の2ファイルのみ（RES は作業ツリー上の別更新）。`node --test` は 4457 件すべて合格。
    *   (d) 触れた JSDoc の `@param`・`@returns` は変えていない（欠けは無い）。
    *   `` `14-1072` → `js/edit/CanvasLibrary.js` `CanvasLibrary`（「■ 1クラスにまとめている理由」を足した） ``
    *   `` `14-1075` → 書かなかった（理由：`14-1077` と同じ事実。見出しの行で中身は `14-1077`。`14-1077` に書いた（`js/edit/CanvasLibrary.js` `start`）） ``
    *   `` `14-1077` → `js/edit/CanvasLibrary.js` `start`（全記録を `getAllRecords` で一度読み出すことだけを書き、「起動時間を確認する」は書かなかった） ``
    *   `` `A2-1008` → `js/edit/CanvasLibrary.js` `CanvasLibrary` ``
    *   `` `A3-025` → `js/edit/CanvasLibrary.js` `CanvasLibrary`（「■ 起動時の復元」の読み込み完了前の操作の扱い） ``
    *   `` `A3-028` → `js/edit/CanvasLibrary.js` `CanvasLibrary`（同じ段落に「図形一式を変える操作を新しく足すときは読み込み中の扱いを決める」と書いた） ``
    *   `` `A3-029` → `js/edit/CanvasLibrary.js` `CanvasLibrary`（同じ段落。タスク3の `A3-1629` はこの記述を重ねず1文で触れる） ``
    *   `` `A3-030` → `js/edit/CanvasLibrary.js` `CanvasLibrary`（同じ段落） ``
    *   `` `A3-588` → `js/edit/CanvasLibrary.js` `CanvasLibrary`（「■ 自動保存」の `requestSave()` の行に「折りたたみは履歴に記録しないため」を足した。`js/core/HistoryManager.js` の分は前のサブフェイズ） ``
    *   `` `A3-1021` → `js/edit/CanvasLibrary.js` `CanvasLibrary`（「■ 保存に失敗した変更の保持」に確認の小窓を持たないことを足した） ``
    *   `` `A3-1026` → `js/edit/CanvasLibrary.js` `createCanvasFromShapes` ``
    *   `` `A3-1031` → `js/edit/CanvasLibrary.js` `CanvasLibrary`（切り替え処理の手順1） ``
    *   `` `A3-1042` → `js/edit/CanvasLibrary.js` `CanvasLibraryState`（`openCanvasId`。`#deleteOpenCanvas` で、削除成功後は `#summaries` から除かれ `#openCanvasId` が旧 id のまま `#enterCanvas` まで残ることを確かめた） ``
    *   `` `A3-1084` → `js/edit/CanvasLibrary.js` `createCanvasFromShapes` ``
    *   `` `14-1079` → `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（作業データファイルの出力を持たないことをクラスの JSDoc に書いた） ``
    *   `` `A1-908` → 書かなかった（理由：`14-1079` と同じ事実。`14-1079` に書いた（`js/edit/CanvasFileOperations.js` `CanvasFileOperations`）） ``
    *   `` `14-1088` → `js/edit/CanvasFileOperations.js` `importFile` ``
    *   `` `A1-817` → `js/edit/CanvasFileOperations.js` `exportSprite` ``
    *   `` `A3-1069` → `js/edit/CanvasFileOperations.js` `exportSprite` ``
    *   メモ：`A3-029` の「オプションバーは読み込み中も操作できる」は、`main.js` に読み込み中にオプションバーを止める処理が無いことで確かめた（`ShapeStyleEditor` の選択集合が空のときの分岐はタスク3で確かめる）。「`?dev` の復元は受理しない」は `main.js` の `onImport` の判定で確かめて書いた。

### タスク3: スタイル（`ShapeStyleEditor`・`StylePanelRules`・`StyleEyedropper`）
*   **作業内容** :
    *   (a) 22行の元の資料の該当行を読み、`git grep` で `updateNewShapeStyle` の呼び出し元（`js/` の中は `ShapeStyleEditor.js` だけ。`VectorModel` は定義・初期値・`#newShapeStyle` の更新が `updateNewShapeStyle` の中だけ）、`main.js`（`applyMode`・`startEyedropper`・`cancel`・`onImport`・`syncToolPalette`・`InputAssist` の注入）、`InputTracker`（拡大縮小・回転が `replaceShapesKeepingIds` で図形を差し替える）、`HistoryManager.beginEdit`（前の状態を上書きして `console.warn`）、`index.html`（色の欄は `<input type="color">`、スポイトのボタンは1つ）、`VectorModel` の初期状態（`#items = []`・`#selectedIds` が空）で事実を確かめて書いた。
    *   (b) 差分は3ファイルのコメントだけ。確認コマンドの出力は空。空行の `+`・`-` の行は無い。行末コメントの書き換えは無い。`git diff --name-only` は `js/edit/ShapeStyleEditor.js`・`StyleEyedropper.js`・`StylePanelRules.js` のみ（RES は作業ツリー上の別更新）。`node --test` は 4457 件すべて合格。
    *   (d) 触れた JSDoc の `@param`・`@returns` は変えていない（欠けは無い）。
    *   経緯：`js/edit/StylePanelRules.js` 先頭「識別子の「Panel」は表示の部品一般を指す名前として残す（実体はオプションバー）」→「識別子の「Panel」は表示の部品一般を指す（実体はオプションバー）」に直した（先頭は3行のまま。`14-768` の「手順を持つ `ShapeStyleEditor` と分けて担う」を同じ書き直しで入れた）。
    *   `` `14-618` → `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（`js/` の中の呼び出し元が本クラスだけであること、`VectorModel` の中にも別の更新経路が無いことを確かめて書いた。`applyStyle` の「直前に使った値を更新するのは本クラスだけ」は、同じ事実を2か所に書かないよう「図形への反映を1件の編集操作に、直前に使った値の更新を `updateNewShapeStyle` の1回にまとめるため」（既存の変更メソッドを続けて呼ばない理由）に書き換えた） ``
    *   `` `14-619` → `js/edit/ShapeStyleEditor.js` `COLOR_ITEMS` ``
    *   `` `14-632` → `js/edit/ShapeStyleEditor.js` `#styleTargets` ``
    *   `` `14-769` → `js/edit/ShapeStyleEditor.js` `#finishPreview`（`getEditableShapes()` にしないと、プレビュー中にロックした図形の色が記録されないまま残り取り消しで戻せなくなる、を足した） ``
    *   `` `A1-826` → 書かなかった（理由：`A3-1703` と同じ事実。`A3-1703` に書いた（`js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`）） ``
    *   `` `A3-1623` → `js/edit/ShapeStyleEditor.js` `getPanelView` ``
    *   `` `A3-1625` → `js/edit/ShapeStyleEditor.js` `#setEnabled` ``
    *   `` `A3-1629` → `js/edit/ShapeStyleEditor.js` `#styleTargets`（読み込み中は `VectorModel` の初期状態で図形0個・選択集合が空なので `shapes` が空になり、`applyStyle`・`setStrokeWidth`・`#setEnabled`・`previewColor` の「選択中の変えられる図形が無い」分岐で直前に使った値だけへ向く。`CanvasLibrary` の「読み込み完了前の操作の扱い」（`A3-029`）を確かめ、中身は重ねず1文で触れた。確かめた範囲：`VectorModel` コンストラクタの `#items`・`#selectedIds`、`main.js` の覆い要素に読み込み中にオプションバーを止める処理が無いこと、`CanvasLibrary.start` の読み込み完了まで `#enterCanvas` が入れ替えを行うこと） ``
    *   `` `A3-1652` → `js/edit/ShapeStyleEditor.js` `#finishPreview`（入れ替わる場面の列挙を足した） ``
    *   `` `A3-1653` → `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（「確定前に他の操作が起きた場合」を足した） ``
    *   `` `A3-1659` → `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（前提の段落に、`beginEdit()` がドラッグの前の状態を上書きし `commitEdit()` が対を失って、ドラッグ前の位置へ取り消しで戻れなくなる点だけを足した。`Tab` でフォーカスを移す条件の説明はすでにあったので重ねない） ``
    *   `` `A3-1666` → `js/edit/ShapeStyleEditor.js` `setStrokeEnabled` ``
    *   `` `A3-1703` → `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（持たないもの：直前に使った値の保存・キャンバスごとの既定の色・透明度・独自のカラーピッカー。`js/core/`・`js/edit/` 以外の保存経路に `NewShapeStyle` が出ないこと、`index.html` の色の欄が `<input type="color">` であることを確かめた）；スポイトの取り込む項目を選ぶUIの分：書かなかった（理由：`A1-844` と同じ事実。`A1-844` に書いた（`js/edit/StyleEyedropper.js` `StyleEyedropper`）） ``
    *   `` `A3-3679` → 書かなかった（理由：`A3-4105` と同じ事実。`A3-4105` に書いた（`js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`）） ``
    *   `` `A3-4105` → `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（拡大縮小と回転の両方を1文で。`InputTracker` が `replaceShapesKeepingIds` で図形を差し替えることを確かめた。表の移し先 `A3-3679` は `#finishPreview` だが、クラスの JSDoc にまとめた） ``
    *   `` `14-768` → `js/edit/StylePanelRules.js` 先頭 ``
    *   `` `14-1040` → `js/edit/StyleEyedropper.js` `StyleEyedropper`（「呼び出し元」の節。`main.js` の `startEyedropper`・`applyMode`・`cancel`・`syncToolPalette` の登録と、`InputTracker` へ注入する `isPickingShape`・`pickShape` を `Grep` で確かめた） ``
    *   `` `A1-844` → `js/edit/StyleEyedropper.js` `StyleEyedropper`（「持たないもの」の節。連続の取り込み・取り込む項目を選ぶUI・画面の色からの取り込み・押している間だけ働く一時的なスポイト。`index.html` のスポイトのボタンは1つで、`EyeDropper`・`getImageData` の使用が `js/` に無いことを確かめた） ``
    *   `` `A3-2263` → `js/edit/StyleEyedropper.js` `StyleEyedropper`（「待ち受けを操作モードにしない理由」の節） ``
    *   `` `A3-2264` → `js/edit/StyleEyedropper.js` `StyleEyedropper`（同じ節） ``
    *   `` `A3-2269` → `js/edit/StyleEyedropper.js` `StyleEyedropper`（「待ち受けをやめる操作」の節。やめる側は `main.js` の `applyMode`・`cancel`・`onImport` で確かめた。キーの割り当て自体は書かず、`applyMode` を通る操作として書いた） ``
    *   `` `A3-2270` → `js/edit/StyleEyedropper.js` `StyleEyedropper`（同じ段落。取り消し・やり直しが `applyMode` を通らず `stop` を呼ばないことを `main.js` で確かめた） ``
    *   監査後の修正（コメントだけ）：(1) `ShapeStyleEditor` のクラスの JSDoc 38行付近の「識別子の「Panel」…名前として残しており…」は、`StylePanelRules` 先頭と同じ事実を2か所に書くことと旧称の経緯の言い方になるため消し、「識別子の「Panel」の意味は`StylePanelRules`の先頭を見る」の参照だけにした（テスト名の「パネル」→オプションバーの文は残した）。(2) `#styleTargets` の JSDoc の「一番下の図形がロックされた複合パス」は、`baseEditable`（`ItemStateRules` の `editable`。`CompoundPathRules.js` の `resolveStyleTargets` が偽なら飛ばす）が隠れた場合も偽になるため、「変えられない（ロックされた、または隠れた）複合パス」に直した。(3) クラスの JSDoc の「ブラウザによっては1回のピッカーの操作が複数件に分かれる。」を、直後の拡大縮小・回転の例とのつながりが分かるよう「…複数件の入力に分かれるため、確定前の入力の間に他の操作が入りうる。その例として、…」に言い直した。差分がコメントだけであること、`node --test` が4457件すべて合格することを再確認した。
    *   メモ：`applyStyle` の JSDoc の「既存の変更メソッドを続けて呼ばない」の理由は、`updateShapeStyles` 1回・`updateNewShapeStyle` 1回の呼び出し構造から書いた（資料に理由の記述は無い）。`A3-1629` を `#styleTargets` に書いたのは、選択集合が空のときの分岐の入口（結果の `shapes` が空になる）がここだからで、分岐そのものは4つの変更メソッドにある。

### タスク4: 吸い付き・続けて引く線・結合（`EndpointSnapper`・`PathJoiner`）
*   **作業内容** :
    *   (a) 14行の元の資料の該当行を読み、`InputTracker`（`#snapAssist` の呼び出し箇所が描き始め・2つ目の点・線を引いている途中・頂点のハンドルのドラッグだけであること、`beginEdit`／`commitEdit` の位置、`clickDrawnLine` が `false` のとき待機状態へ戻ること、`removeLastLinePoint`）、`main.js`（`performUndo` から `removeLastLinePoint`、`performRedo` が `abortOngoingOperation` を呼ぶこと、`performJoin`）、`MenuBarWiring`（`canJoin` をメニューの状態を集めるときに呼ぶ）、`EndpointSnapRules.findDrawnLineSnapTarget`（`startSnap` の端点と始点を候補にしないこと）、`js/` 全体の `Grep`（`Enter` で線を終える処理が無いこと、吸い付きのガイド・オン/オフの設定が無いこと）で事実を確かめて書いた。
    *   (b) 差分は `js/edit/EndpointSnapper.js`・`js/edit/PathJoiner.js` のコメントだけ。確認コマンドの出力は空。空行の `+`・`-` の行は無い。行末コメントの書き換えは無い。`git diff --name-only` は上の2ファイルのみ（RES は作業ツリー上の別更新）。`node --test` は 4457 件すべて合格。
    *   (d) 触れた JSDoc の `@param`・`@returns` は変えていない（欠けは無い）。
    *   経緯：`js/edit/EndpointSnapper.js` `commitDrawnLine` の処理順1.「呼び出し側が従来の確定を行う」→「呼び出し側が吸い付きの無い通常の確定登録（`commitDraft`）を行う」に直した（`InputTracker` が `commitDrawnLine` の `false` のとき `beginEdit`→`commitDraft`→`commitEdit` で確定することで確かめた）。
    *   `` `14-582` → `js/edit/EndpointSnapper.js` `#reflectDrawnJoin` ``
    *   `` `A1-866` → `js/edit/EndpointSnapper.js` `EndpointSnapper`（「吸い付きを使う場面と持たないもの」の節。結合は終えるときに初めてモデルへ反映する） ``
    *   `` `A1-907` → 書かなかった（理由：`A3-3302` と同じ事実。`A3-3302` に書いた（`js/edit/EndpointSnapper.js` `EndpointSnapper`）） ``
    *   `` `A1-939` → `js/edit/EndpointSnapper.js` `EndpointSnapper`（同じ節。`InputTracker` の `#snapAssist` の呼び出しが描き始め・2つ目の点・線を引いている途中・頂点のハンドルのドラッグだけで、ガイド・オン/オフ・距離の設定が `js/` に無いことを確かめた） ``
    *   `` `A3-534` → `js/edit/EndpointSnapper.js` `EndpointSnapper`（「吸い付きと記録の時点」の節。記録の時点の詳細は `InputTracker` の `beginEdit`／`commitEdit` の呼び出しにあるため、`InputTracker` のコメントと重ならない書き方に留めた） ``
    *   `` `A3-1579` → `js/edit/EndpointSnapper.js` `findDrawnLinePointSnap` ``
    *   `` `A3-1596` → `js/edit/EndpointSnapper.js` `findDrawnLinePointSnap` ``
    *   `` `A3-1598` → `js/edit/EndpointSnapper.js` `findVertexDragSnap` ``
    *   `` `A3-3260` → `js/edit/EndpointSnapper.js` `clickDrawnLine` ``
    *   `` `A3-3292` → `js/edit/EndpointSnapper.js` `clickDrawnLine` ``
    *   `` `A3-3293` → `js/edit/EndpointSnapper.js` `clickDrawnLine` ``
    *   `` `A3-3302` → `js/edit/EndpointSnapper.js` `EndpointSnapper`（同じ節。やり直しで点を戻さないことは、`performRedo` が `abortOngoingOperation` で作成途中の線を捨てることで確かめた） ``
    *   `` `A3-1135` → `js/edit/PathJoiner.js` `join` ``
    *   `` `A3-1138` → `js/edit/PathJoiner.js` `canJoin` ``
    *   メモ：クリックの判定の順は、資料の番号（1.〜4.）と今のJSDocの番号（1.〜5.）がずれているため、今の番号（2.が閉じる・3.が最後の点と重なる・4.が端点につながる・5.が点を打つ）で書いた（資料の「2.が3.より先」は今の「3.が4.より先」）。`A3-1596` の「そこでクリックすると最後の点と重なる」は今の `clickDrawnLine` の3. で書いた。`A3-534` の記録の時点（弧・矩形・円の `commitDraft` の前後など）は `InputTracker` のコメントに書いてあるため、`EndpointSnapper` には記録の時点が吸い付きの有無で変わらないことと所在だけを書いた。

### タスク5: パスの点の編集（`PathCornerEditor`・`PathVertexEditor`・`PathSplitEditor`）
*   **作業内容** :
    *   (a) 9行の元の資料の該当行を読み、`PathCornerEditor`・`PathVertexEditor`・`PathSplitEditor` の中身、`InputTracker.handleDoubleClick`（`insertVertexAt` を呼ぶだけで `#updateCursor` を呼ばないこと。コメントにも既にある）、`main.js`（`performCornerToggle`・`performSegmentKindSwitch`・`performPathSplit` の呼び出し）、`js/palette/OptionBarCornerGroup.js`・`OptionBarSplitGroup.js`、`js/core/MenuItemRules.js`（「分割」「区間を消す」にキーが無いこと）、`Grep`（区間・角のハイライト表示を持つ照会が `js/edit/` に無いこと）で事実を確かめて書いた。
    *   (b) 差分は `js/edit/PathCornerEditor.js`・`PathVertexEditor.js`・`PathSplitEditor.js` のコメントだけ（`git diff --numstat -- js/edit` で追加8行・削除1行。`PathCornerEditor.js` +5（うち1行は段落を区切る空のコメント行 ` *`）、`PathVertexEditor.js` +2/-1（37行の1行の書き換えと1行の追加）、`PathSplitEditor.js` +1。削除の1行は `PathVertexEditor.js` 37行の書き換え前の行）。確認コマンドの出力は空。何も書いていない空行の `+`・`-` の行は無い。行末コメントの書き換えは無い。`git diff --name-only` は上の3ファイルのみ（RES は作業ツリー上の別更新）。`node --test` は 4457 件すべて合格。
    *   (d) 触れた JSDoc の `@param`・`@returns` は変えていない（欠けは無い）。
    *   経緯：3ファイルに直す経緯の言い方は無かった（変更なし）。
    *   `` `14-702` → `js/edit/PathCornerEditor.js` `PathCornerEditor` ``
    *   `` `A1-856` → `js/edit/PathCornerEditor.js` `getSegmentSwitchAvailability`（強調表示に向けた照会を持たないことだけ。キーが無いこと・ボタンだけであることは `js/palette/OptionBarCornerGroup.js` が担うため5章へ） ``
    *   `` `A1-868` → `js/edit/PathCornerEditor.js` `getView`（見分ける表示・方向線に向けた照会を持たないことだけ。キーが無いこと・チェックボックスだけであることは `js/palette/OptionBarCornerGroup.js` が担うため5章へ） ``
    *   `` `A1-1147` → 書かなかった（理由：`14-702` と同じ事実。`14-702` に書いた（`js/edit/PathCornerEditor.js` `PathCornerEditor`）） ``
    *   `` `A3-3533` → `js/edit/PathCornerEditor.js` `PathCornerEditor`（書き足さなかった。通知の事実は既存の18行・26行にある。元の資料の「その時点の状態が正しい」は区間の切り替えでは実コードと食い違う（`js/core/VectorModel.js:1147-1148`）ため5章へ） ``
    *   `` `A3-3535` → `js/edit/PathCornerEditor.js` `toggle` ``
    *   `` `14-770` → `js/edit/PathVertexEditor.js` `PathVertexEditor`（依存の制約の「再描画・カーソル・UI同期を自分で呼ばない」にまとめた） ``
    *   `` `A3-5126` → `js/edit/PathVertexEditor.js` `insertAt`（カーソルの更新を呼ばないことだけ。事実の持ち主は `js/core/InputTracker.js:1347` なので「`InputTracker.handleDoubleClick`側の説明を見る」に縮めた） ``
    *   `` `A1-878` → `js/edit/PathSplitEditor.js` `PathSplitEditor`（開く・閉じる専用の操作を持たない。閉じるのは `PathJoiner` の閉じる、開くのは分割・区間の削除。ボタン・キーの割り当ては `js/palette/OptionBarSplitGroup.js`・`js/core/MenuItemRules.js` が担うため5章へ） ``
    *   メモ：5章への申し送り（追記は5章末尾）。
    *   監査の指摘による修正：(1) `PathCornerEditor` 19行（「その時点の状態が正しい」）を消した。(2) `PathVertexEditor` 18行を消し、依存の制約を「再描画・カーソル・UI同期を自分で呼ばない」にまとめた。(3) `PathVertexEditor.insertAt` のカーソルの記述を「`InputTracker.handleDoubleClick`側の説明を見る」に縮めた。(4) `PathCornerEditor.toggle` の頂点の選択の文を一文に縮めた。(5) `PathSplitEditor` の「`PathJoiner` の結合」を「`PathJoiner` の閉じる」に直した。`PathSplitEditor` 41行の「途中の通知の時点でも状態は正しい」は今回の差分ではなく、同じ言い回しはほかへ広がっていない（`Grep`）。

### タスク6: 外枠・整列・分布（`ShapeExtentReader`・`ShapeAlignEditor`・`ShapeAlignRules`）
*   **作業内容** :
    *   (a) 22行の元の資料の該当行を読み、`ItemListWiring`（`getShapeBounds` の結果を `drawThumbnail` へ渡す）、`DisplayWiring`（`getSelectedBounds`・`getAllBounds`）、`main.js`（`renderCurrentState`・`InputTracker` の注入 `getSelectionFrameBounds`・`performShapeAlign`）、`PositionInputEditor`・`TransformInputEditor`（`getSelectedGeometryBounds`）、`SpriteSerializer`（`computeShapesBounds`・`computeShapesGeometryBounds`・`ellipseRange`）、`VectorModel`（`getVisibleShapes`・`getEditableSelectedShapes`・作成途中の図形は別の保持）、`InputTracker.setMode`（選択集合を空にする）、`js/core` が `js/io` を import していないこと（`Grep`）、`computeAxisMoves` の分布の手順で事実を確かめて書いた。
    *   (b) 差分は3ファイルのコメントだけ（`git diff --numstat -- js/edit`：`ShapeAlignEditor.js` +6/-0、`ShapeAlignRules.js` +6/-1、`ShapeExtentReader.js` +9/-0。`ShapeAlignRules.js` の削除1行は先頭の責務定義の2行目の書き換え前の行）。何も書いていない空行の `+`・`-` の行は無い（クラスの JSDoc の段落区切りの ` *` の行を除く）。行末コメントの書き換えは無い。作業ツリーの改行は CRLF のまま。`node --test` は 4457 件すべて合格。
    *   (d) 触れた JSDoc の `@param`・`@returns` は変えていない（欠けは無い）。
    *   経緯：3ファイルに直す経緯の言い方は無かった（変更なし）。
    *   `` `14-105` → `js/edit/ShapeExtentReader.js` `getShapeBounds` ``
    *   `` `14-112` → `js/edit/ShapeExtentReader.js` `ShapeExtentReader`（作成途中の図形は照会元に含まれないため対象外。`VectorModel` で作成途中の図形が一覧の `#items` と別の保持であることを確かめた） ``
    *   `` `14-117` → `js/edit/ShapeExtentReader.js` `ShapeExtentReader`（「置き場所（`edit/`）の理由」の段落） ``
    *   `` `14-118` → `js/edit/ShapeExtentReader.js` `ShapeExtentReader`（同じ段落） ``
    *   `` `A1-891` → `js/edit/ShapeExtentReader.js` `getSelectedGeometryBounds`（ステータスバーの `W:`・`H:`・整列・分布・書き出しの `bounds` は線を含む外枠を使い、これにそろえない） ``
    *   `` `A1-1160` → 書かなかった（理由：`14-117` と同じ事実。`14-117` に書いた（`js/edit/ShapeExtentReader.js` `ShapeExtentReader`。先頭の責務定義は3行以内の余裕が無く、クラスの JSDoc に書く見当どおり）） ``
    *   `` `A3-3640` → 書かなかった（理由：`A1-891`・`A3-3642` と同じ事実。`getSelectedGeometryBounds` に書いた（`js/edit/ShapeExtentReader.js`）。書き出しの `bounds` が書き出しの外枠と同じ求め方であることは先頭の責務定義にすでにある） ``
    *   `` `A3-3642` → `js/edit/ShapeExtentReader.js` `getSelectedGeometryBounds`（`W:`・`H:` と外枠のハンドルの位置は、線を描く図形では線の太さの半分ずれる） ``
    *   `` `A3-4070` → `js/edit/ShapeExtentReader.js` `getSelectedGeometryBounds`（回した形を囲む縦横の外枠を返す。回した円・弧は `SpriteSerializer` が回した楕円の極値で求める。範囲選択・クリックの選択・頂点の選択は `ShapeExtentReader` を通らないので書かなかった。整列・分布は `getSelectedBoundsPerShape` が `computeShapesBounds` で求めるので `ShapeAlignRules` 側の扱いは変えていない） ``
    *   `` `A1-900` → 書かなかった（理由：整列・分布へのキーの割り当てが無い・ボタンだけであるのは `js/palette/OptionBarAlignGroup.js`・キー割り当て側の事実で、`ShapeAlignEditor` はボタン・キーの入口を持たない。5章へ） ``
    *   `` `A1-901` → `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（表の移し先は `apply`。`A3-3176` と同じ事実でクラスの JSDoc に1か所だけ書いた） ``
    *   `` `A1-904` → 書かなかった（理由：既にある。クラスの JSDoc の依存の制約に「ビュー変換（表示倍率・スクロール）・スナップの設定を読まない（値はワールド座標のpx）」がある） ``
    *   `` `A1-918` → `js/edit/ShapeAlignEditor.js` `apply`（フォルダを1つのまとまりとして扱わず、図形ごとに外枠を求めて動かす。`getSelectedBoundsPerShape` が図形ごとに求めることで確かめた） ``
    *   `` `A3-3135` → `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor` ``
    *   `` `A3-3168` → `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（「前提」の末尾の項目。`InputTracker.setMode` が選択集合を空にすること、頂点の選択モードの本体の `Ctrl`+クリックが図形の選択を足すことを確かめた） ``
    *   `` `A3-3176` → `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（クラスの JSDoc。`A1-901` と同じ事実） ``
    *   `` `16-697` → 書かなかった（理由：移し先が `test/edit/ShapeAlignEditor.test.js` の先頭。`test/` は後のサブフェイズ。5章へ） ``
    *   `` `14-773` → `js/edit/ShapeAlignRules.js` 先頭の責務定義（3行に収め、「手順と規則を分ける点は `ShapeOrderEditor`・`ShapeOrderRules` と同じ」と今の分け方で書いた） ``
    *   `` `A1-903` → `js/edit/ShapeAlignRules.js` `computeAlignMoves`（`A3-3183` と同じ事実で1か所だけ。整列の基準は選択全体の外枠、分布は外枠どうしのすき間とした） ``
    *   `` `A3-3153` → `js/edit/ShapeAlignRules.js` `computeAlignMoves`（外枠は `ShapeAlignEditor` が `computeShapesBounds` で求めた線の太さの半分を含む値） ``
    *   `` `A3-3158` → `js/edit/ShapeAlignRules.js` `computeAlignMoves`（`computeAxisMoves` の分布の手順から、並べた先頭は移動量 0・並べた末尾の端が全体の端にそろうことを確かめた） ``
    *   `` `A3-3183` → 書かなかった（理由：`A1-903` と同じ事実。`A1-903` に書いた（`js/edit/ShapeAlignRules.js` `computeAlignMoves`）） ``

### タスク7: 重なり順・フォルダ・名前・表示とロック・複合パス（`ShapeOrderEditor`・`ShapeOrderRules`・`GroupEditor`・`ItemRenameEditor`・`ItemStateEditor`・`CompoundPathEditor`）
*   **作業内容** :
    *   (a) 27行の元の資料の該当行を読み、`main.js`（`performShapeOrder`・`performGroupCommand`・`deleteSelectedItems`・各エディタの生成と注入・`shortcutActions`）、`ItemListWiring`（`onNameCommit` → `rename`・`#handleStateIconClick`・`toggleCompound`・`#canToggleCompoundNow`・`forgetSolo`）、`MenuBarWiring`（`canGroupSelection`・`canUngroupSelection`・`canApply`・`canToggleCompound`）、`GroupCommandRules.canToggleCompound`（受理の条件）、`CompoundPathRules.setCompound`（`compound` だけを変える）、`VectorModel`（`rearrangeItems`・作成途中の図形が `getItems()` の入れ子に無いこと）、`InsertTargetRules.resolveVanishedTarget`（消えた先は下の行へ）、`SnapshotAdapter`・`DocumentSerializer`（`compound`・表示・ロックが `document` に入る）、`ItemAttributeRules`（名前の長さ）、`MenuItemRules`・`KeyboardShortcuts`（複合パスにキーが無い）、`index.html`・`js/` の `Grep`（重なり順のボタン・`getAvailability`・「すべて表示」のボタンが無いこと）で事実を確かめて書いた。
    *   (b) 差分は6ファイルのコメントだけ（`git diff --numstat -- js/edit`：`ShapeOrderEditor.js` +7/-0、`ShapeOrderRules.js` +1/-0、`GroupEditor.js` +11/-0、`ItemRenameEditor.js` +5/-0、`ItemStateEditor.js` +9/-0、`CompoundPathEditor.js` +13/-1。`CompoundPathEditor.js` の削除1行は「`GroupEditor`に置かない理由」の行の書き換え前の行）。確認コマンドの出力は空。何も書いていない空行の `+`・`-` の行は無い（段落区切りの ` *` の行を除く）。行末コメントの書き換えは無い。作業ツリーの改行は CRLF のまま。`git diff --name-only` は6ファイルのみ（RES は作業ツリー上の別更新）。`node --test` は 4457 件すべて合格。
    *   (d) 触れた JSDoc の `@param`・`@returns` は変えていない（欠けは無い）。`ShapeOrderRules.js` の先頭の責務定義は3行のまま（足した行は1行）。
    *   経緯：6ファイルに直す経緯の言い方は無かった（変更なし）。
    *   `` `14-663` → `js/edit/ShapeOrderEditor.js` `moveTo` ``
    *   `` `14-670` → `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（「表示・ロックの影響を受けない」の段落。元の「Phase 11-05：」は書かなかった） ``
    *   `` `A1-924` → 書かなかった（理由：`A3-2096` と同じ事実。`A3-2096` に書いた（`js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`）） ``
    *   `` `A3-2003` → `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（用途として1文） ``
    *   `` `A3-2096` → `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（重なり順を変えるボタンを持たず、入口は `apply` のキー（メニュー項目も同じ `performShapeOrder`）と `moveTo` の行のドラッグだけ。`getAvailability` が `ShapeOrderEditor` に無く、`index.html`・`js/` にボタンが無いことを `Grep` で確かめた。表の `A1-924` と同じ事実） ``
    *   `` `A3-2098` → `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（表示・ロックの影響を受けないことは `14-670` と同じ段落に書き、`GroupEditor`・`ItemRenameEditor` も同じと1文で触れた）；`js/edit/GroupEditor.js` `GroupEditor`（まとめる・解除は隠れている・ロックされているまとまりにも働く。削除だけは変えられるものに限る）；`js/edit/ItemRenameEditor.js` `ItemRenameEditor`（隠れている・ロックされているアイテムの名前も変えられる） ``
    *   `` `A3-3272` → `js/edit/ShapeOrderEditor.js` `moveTo`（作成途中の図形が `getItems()` の入れ子に無く、行のドラッグで残る） ``
    *   `` `14-772` → `js/edit/ShapeOrderRules.js` 先頭（3行に収め、「手順の `ShapeOrderEditor` と分けて規則だけを持つ（`ShapeAlignRules` と同じ分け方）」と今の分け方で書いた。表の「`StylePanelRules` と同じ分け方」は、同じ分け方でタスク6が `ShapeAlignRules` に書いた形に合わせた） ``
    *   `` `14-1106` → `js/edit/GroupEditor.js` `removeSelection`（消えた先は `InsertTargetRules` の規則で残っている下の行へ付け替わる） ``
    *   `` `14-1109` → `js/edit/GroupEditor.js` `GroupEditor`（「呼び出し元」の節。`main.js` の節の番号は書かず、`KeyboardShortcuts` の `group`・`ungroup`（`performGroupCommand` 経由）・`InputTracker` の補助 `deleteSelectedItems`・`ItemListWiring`・`MenuBarWiring` を `Grep` で確かめた） ``
    *   `` `A3-2059` → `js/edit/GroupEditor.js` `groupSelection`（選択の変化では開かず、閉じたフォルダの行に印が出る。`rearrangeItems` が折りたたみを変えず、`ItemRowRules` の `hiddenMark` が閉じたフォルダの中の選択の印であることを確かめた） ``
    *   `` `14-1119` → `js/edit/ItemRenameEditor.js` `ItemRenameEditor`（選択の変更は扱わない。一覧での選択は本クラスを通らず記録しない） ``
    *   `` `14-1120` → `js/edit/ItemRenameEditor.js` `ItemRenameEditor`（使う側は `ItemListWiring` だけ。`onNameCommit` の `rename`。`main.js` の節の番号は書かなかった） ``
    *   `` `A1-920` → `js/edit/ItemRenameEditor.js` `rename`（1つのアイテムの名前だけを扱い、`Tab` で次の行へ移る操作を持たないことだけ。`maxlength` が `ItemListPanel` に無いこと、長さが `ItemAttributeRules` の `MAX_NAME_LENGTH` で整うこと、`Ctrl`/`Shift` を押したままのダブルクリックを除くのは `ItemListWiring` の `canStartNameEdit` の `hasModifier` であることを確かめた。一覧の UI の分は担うのが `js/palette/ItemListPanel.js`・`js/wiring/ItemListWiring.js` なので5章へ。長さの整えは class の JSDoc の依存の制約の行に `ItemAttributeRules` と書いた） ``
    *   `` `A2-075` → `js/edit/ItemRenameEditor.js` `ItemRenameEditor`（利用者が名前を変えるのは一覧の名前の編集だけ。`rename` の呼び出し元が `ItemListWiring` の `onNameCommit` だけであることを `Grep` で確かめた） ``
    *   `` `14-1139` → `js/edit/ItemStateEditor.js` `ItemStateEditor`（取り消し・やり直しで戻る理由は `SnapshotAdapter.capture` の `document` が表示・ロックの値を含むこと。選択・描き込む先・折りたたみに触れないことも書いた） ``
    *   `` `14-1143` → `js/edit/ItemStateEditor.js` `ItemStateEditor`（使う側は `ItemListWiring` だけ。`#handleStateIconClick` が `toggleVisible`・`toggleSolo`・`toggleLocked` を呼び、`forgetSolo` は `canvasLibrary.onChange` で `openCanvasId` が変わったとき。`main.js` の節の番号は書かなかった） ``
    *   `` `14-1153` → `js/edit/ItemStateEditor.js` `ItemStateEditor`（図形種別を知らない。ドラッグ中かの判定は `ItemListWiring` が `resolveStateIconAction` で行う） ``
    *   `` `A1-926` → `js/edit/ItemStateEditor.js` `ItemStateEditor`（目・鍵のドラッグでの連続の切り替え・目・鍵のキーボードショートカット・すべて表示／すべてロック解除のボタンの入口を持たない。呼び出し元が `ItemListWiring` のアイコンのクリックだけであることを `Grep` で確かめた。「複数の行の一括の切り替え」は、`toggleSolo` が1回のクリックでほかの行の表示もまとめて変えるため書かなかった） ``
    *   `` `08-030` → 書かなかった（理由：`14-1127` の前半と同じ事実。`14-1127` に書いた（`js/edit/CompoundPathEditor.js` `toggle`）） ``
    *   `` `14-1127` → 前半：`js/edit/CompoundPathEditor.js` `toggle`（取り消し1回で戻る理由は `SnapshotAdapter.capture` の `document` がフォルダの `compound` を含むこと。`08-030` はこれに書いたとして書かなかった）；後半：書かなかった（理由：`A3-540` と同じ事実。`A3-540` に書いた（`js/edit/CompoundPathEditor.js` `toggle`）） ``
    *   `` `14-1130` → `js/edit/CompoundPathEditor.js` `CompoundPathEditor`（受理の判定は `ItemListWiring` が `core/GroupCommandRules` の `canToggleCompound` で行う。資料の `#handleCompoundToggle` は今は無いため、`toggleCompound`・`#canToggleCompoundNow` で確かめて書いた） ``
    *   `` `14-1132` → `js/edit/CompoundPathEditor.js` `CompoundPathEditor`（使う側は `ItemListWiring` だけ。複合パスのボタンと `main.js` が注入するメニュー項目が `toggleCompound` を通して `toggle` を呼ぶ。`main.js` の節の番号は書かず、`new CompoundPathEditor({ model, editRecorder })` の生成だけを書いた） ``
    *   `` `14-1151` → `js/edit/CompoundPathEditor.js` `CompoundPathEditor`（「`GroupEditor` に置かない理由」の括弧に「`ItemStateEditor` と同じ形の別のクラス」と短く添えた） ``
    *   `` `14-1152` → `js/edit/CompoundPathEditor.js` `CompoundPathEditor`（ロック中を知らない。ここでの「ロック中」は `canToggleCompound` が見るキャンバスの管理のロック（`isLocked`）。フォルダ自身のロックは `resolveCompoundButtonState` の `isEditable` で呼び出し側が判定する） ``
    *   `` `A1-944` → `js/edit/CompoundPathEditor.js` `CompoundPathEditor`（1回の操作で複合パスを作る入口・`Ctrl`+`8` などのキーの割り当て・右クリックのメニューを持たない。`KeyboardShortcuts`・`MenuItemRules` に複合パスのキーが無く `js/` に `contextmenu` が無いことを `Grep` で確かめた。メニュー項目は `toggleCompound` を呼ぶ。キー・メニューの割り当てだけの事実は担うのが `js/core/KeyboardShortcuts.js`・`js/core/MenuItemRules.js` なので5章へ） ``
    *   `` `A3-540` → `js/edit/CompoundPathEditor.js` `toggle`（中の図形のスタイルを書き換えない。`setCompound` が `compound` だけを変えることを確かめた。「中への出し入れ」の分は `toggle` の外（`moveTo` など）の話なので書かなかった） ``
    *   メモ：`A1-920` は記録の形（1番号1行）に合わせ、`Tab` の分は `rename`、整え方は class の依存の制約の行に書き、UI の分は5章へ送った。`CompoundPathEditor` の「ロック中」は、資料の「ドラッグ中・ロック中を知らず」のロックがキャンバスの管理のロックであることを `canToggleCompound` で確かめたうえで、「ロック中を知らない」と短く書いた（誤解を避けるため判定の中身は受理の判定の段落に書いた）。

### タスク8: 微調整・位置と変形の数値入力（`NudgeEditor`・`PositionInputRules`・`PositionInputEditor`・`TransformInputRules`・`TransformInputEditor`）
*   **作業内容** :
    *   (a) 8行の元の資料の該当行を読み、`KeyboardShortcuts`（受理判定の手順2・4・5が今もコメントにあること、`nudgeSelection`）、`main.js`（`nudgeSelection` → `nudgeEditor.nudge`、`onPositionChange` → `setPosition` が `isDragging()` を見ない旨のコメント）、`TransformInputEditor`（`#resolveFrame` が頂点の対象で外枠を `null` にし `canTransformSelection` が偽になること、変換が `setSize`・`rotateBy`・`flip` の3種だけであること）、`TransformInputRules`（`resolveSizeTransform` が0以下を拒むこと）で事実を確かめて書いた。
    *   (b) 差分は5ファイルのコメントだけ（`git diff --numstat -- js/edit`：`NudgeEditor.js` +1/-0、`PositionInputRules.js` +2/-0、`PositionInputEditor.js` +2/-1、`TransformInputRules.js` +1/-1、`TransformInputEditor.js` +1/-0）。確認コマンドの出力は空。空行の `+`・`-` の行は無い。行末コメントの書き換えは無い。`PositionInputEditor.js` の削除1行は `#resolveTargetAndBounds` の JSDoc の1行の書き換え前、`TransformInputRules.js` の削除1行は `parseInputNumber` の JSDoc の書き換え前の行。`git diff --name-only` は5ファイルのみ（RES は作業ツリー上の別更新）。`node --test` は 4457 件すべて合格。
    *   (d) 触れた JSDoc の `@param`・`@returns` は変えていない（欠けは無い）。先頭の責務定義は変えていない。
    *   経緯：`js/edit/TransformInputRules.js` `parseInputNumber`「（`PositionInputRules`を変えないため、このファイルにも書く）」→ 「受理の条件は欄ごとに違う（幅・高さは0以下も拒み、位置の欄は負の値・0も受ける）ため、…共通の関数にまとめず、この関数は文字列を有限の数値にするところまでを担う」に直した。
    *   `` `14-143` → `js/edit/NudgeEditor.js` `NudgeEditor`（ドラッグ中の判定＝手順5、入力欄との競合＝手順2・4は呼び出し側。手順の番号は `KeyboardShortcuts` の `#handleKeyDown` のコメントに今もあることを確かめた。進行中の入力操作の中断は `nudgeSelection` の呼び出し先が `nudge` だけで何もしないことから「しない」と書いた） ``
    *   `` `14-161` → `js/edit/PositionInputRules.js` `resolvePositionDelta`（入力の文字列の判定が `parseInputNumber` にも同じ形であり、受理の形を変えるときは両方を確かめる、と今の形で書いた。「まとめるときは本クラスを変える」は予定の言い方なので書かなかった。まとめない理由は `A3-4216` に任せた） ``
    *   `` `A1-564` → 書かなかった（理由：`14-161` と同じ事実。`14-161` に書いた（`js/edit/PositionInputRules.js` `resolvePositionDelta`）） ``
    *   `` `A3-3091` → `js/edit/PositionInputRules.js` `resolvePositionDelta`（`10.04` に `10` を入れると `0.04` 動く例と取り消しが1件増えること。`NudgeEditor` が移動量0でないときだけ記録することで確かめた） ``
    *   `` `14-184` → `js/edit/PositionInputEditor.js` `PositionInputEditor.#resolveTargetAndBounds`（図形の範囲を0×0にして渡すことで、規則が求める量が「基準点を入力値へ動かす量」になる） ``
    *   `` `A3-3104` → `js/edit/PositionInputEditor.js` `PositionInputEditor`（クラスの JSDoc。ドラッグ中を見ず拒まないこと、`main.js` の `onPositionChange` も見ないこと、`Tab` での確定が `beginEdit` の対を崩し得る残る経路。`PositionInputEditor` と `main.js` に `isDragging` が無いことを `Grep` で確かめた） ``
    *   `` `A3-4216` → `js/edit/TransformInputRules.js` `parseInputNumber`（受理の条件は欄ごとに違うので共通の関数にまとめない。幅・高さは0以下を拒み、位置の欄は受ける） ``
    *   `` `A1-890` → `js/edit/TransformInputEditor.js` `TransformInputEditor`（頂点の選択では欄・ボタンが押せず、頂点だけの拡大縮小・回転・反転、傾きの数値入力、外枠を傾いたまま残すこと、線の太さを変形に合わせることを持たない。刻みへの丸め・吸い付きを通さないことは依存の制約の行に既にあるので重ねなかった） ``

### タスク9: 突き合わせ（固定タスク）
*   **作業内容** :
    *   番号の照合：抽出コマンド（2章 要件1）を再実行して141行（表の行の番号141個）を得て、REQ 指定の `14-618`・`A3-1629` を加えた143個を、本RESの「4. 詳細作業内容」（5章の前まで）の「`` `番号` → ``」の形（番号の前後を区切って照合。部分一致は数えない）と、一時スクリプト（node。スクラッチの場所。リポジトリには置いていない）で突き合わせた。
    *   計画のコミット：`f611a2f`（`git log --diff-filter=A --format=%h -- 本RES`）。
    *   結果の数：対象の番号 143／1回ずつ出た番号 143／不足 0／重複 0／対象外の番号が `→` の形で出たもの 0／1行に番号を2つ以上並べた行 0。
    *   コメントだけの確認：`git diff -U0 f611a2f -- js/edit`（2章 要件4のコマンド）の出力は空（コメント以外の差分の行 0）。空行の `+`・`-` の行（`grep -n -E '^[+-][[:space:]]*$'`）は 0 件で、確かめる空行は無い。
    *   `git diff --name-only f611a2f`：`js/edit/` のファイル27個（`js/edit/` の27ファイルすべて）と本RESのみ。それ以外のファイルは無い。変わった `js/edit/` のファイルの数：27。
    *   `node --test`：4457 件中 4457 件合格（不合格 0）。
    *   `js/` は変えていない。

### タスク10: 開発資料への反映は行わない（固定タスク）
*   **作業内容** :
    *   `git diff --name-only f611a2f -- PROJECT_ARCHITECTURE.md _doc/arch ./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table` の出力は空だった（開発資料・表は変えていない）。開発資料への反映は行わなかった。
    *   開発資料の更新予定：なし（後のサブフェイズで行う）。

## 5. 懸念事項・要確認ポイント
* 表で `相違` の印がある対象の行は無い。資料・要旨と実コードの食い違いを見つけたときは、担当タスクでここに「表の番号・資料の記述・実コードの事実（`ファイル:行`）」を挙げる。
* 移し先の主が `js/edit/` の外の対象の行：`16-697`（`test/edit/ShapeAlignEditor.test.js` の先頭。`test/` は後のサブフェイズで扱う）。`A3-588`（主は `js/core/HistoryManager.js`。`js/edit/CanvasLibrary.js` の分だけを確かめる）。このほか、キー・ボタン・一覧の UI の有無だけを述べる行（`A1-856`・`A1-868`・`A1-878`・`A1-920`・`A1-926`・`A1-944`・`A1-900`・`A3-2269`・`A3-2270` など）で、担うのが `js/palette/`・`js/wiring/`・`js/main.js` と分かった分は、担当タスクでここに「表の番号・担うファイル・理由」を挙げる（後のサブフェイズへの申し送り）。
* REQ 指定の行：`14-618` は計画時点で `js/` の中の `updateNewShapeStyle` の呼び出しが `js/edit/ShapeStyleEditor.js` だけであることを確かめた（タスク3でもう一度確かめる）。`A3-1629` は書くかどうかをタスク3でコードから決める。
* 経緯の判断：「既存の」（今あるほかの箇所の働きを指す）・「旧版のマイグレーション」（データの版）・「まだ確定していない保存」などは経緯に当たらないとして直さない（2章 要件3）。直すのは `ShapeInserter.js:29`・`StylePanelRules.js:4`（監査で追加）・`EndpointSnapper.js:277`・`TransformInputRules.js:116` の4か所。
* 表では `保留` で今回扱わない行：`14-729`・`14-751`・`A1-1257`・`A3-5064`（REQ の決定）。`14-1151` は対象の行だが `14-729`・`14-751` と同じ性質の文なので、タスク7で短く添えるだけにする。
* 計画の数：対象の行 143（抽出 141＋REQ指定 2）。タスク1〜8 に 22・19・22・14・9・22・27・8 行を割り当てた（計143。漏れ・重複なし）。
* タスク1：資料・要旨と実コードの食い違いは無かった。`ClipboardController` クラスの JSDoc に「複合パス」「複製を本クラスに置く理由」「呼び出し元」の節を足した（今後 `main.js` の呼び出し元を変えるときはこの節を揃える）。目視確認の推奨箇所：`SnapshotAdapter.restore` の JSDoc（括弧の入れ子が長くなった）。
* タスク3：資料・要旨と実コードの食い違いは無かった。`ShapeStyleEditor` のクラスの JSDoc 38行付近の「Panel」の文は、監査の指摘で消し、`StylePanelRules` 先頭を見る参照だけにした（直した）。目視確認の推奨箇所：`StyleEyedropper` のクラスの JSDoc（節が増えた）。「キー・ボタンの割り当てだけの事実」（V・H・P・数字キーなど）は `applyMode` を通る操作として書き、担う `main.js`・`KeyboardShortcuts` への申し送りは無し。
* タスク4：資料・要旨と実コードの食い違いは無かった。目視確認の推奨箇所：`EndpointSnapper` のクラスの JSDoc（節が2つ増えた）と `clickDrawnLine` の JSDoc の「注意」。
* タスク5：食い違いが1件あった。表の `A3-3533`・元の資料の「`replaceShape` を図形ごとに呼ぶので通知はその時点の状態が正しい」は、区間の切り替えでは実コードと食い違う（途中の通知では頂点の選択に元の図形のハンドル名が残る。`js/core/VectorModel.js:1147-1148`）。書かず、既存の `PathCornerEditor` 26行の記述を残した。ほかに食い違いは無かった。後のサブフェイズへの申し送り：`A1-856`（区間の切り替えのキーは無く「直線に」「曲線に」のボタンだけ）・`A1-868`（角の切り替えのキーは無く「角」のチェックボックスだけ）は `js/palette/OptionBarCornerGroup.js`、`A1-878`（開く・閉じる専用のボタン・キーは無い）は `js/palette/OptionBarSplitGroup.js`・`js/core/MenuItemRules.js`（「分割」「区間を消す」にキー割り当て無し）が担う事実なので書かなかった。目視確認の推奨箇所：`PathCornerEditor` のクラスの JSDoc（段落が1つ増えた）。
* タスク6：資料・要旨と実コードの食い違いは無かった。後のサブフェイズへの申し送り：`16-697`（`test/edit/ShapeAlignEditor.test.js` の先頭）、`A1-900`（整列・分布へのキーの割り当ては無くボタンだけ。担うのは `js/palette/OptionBarAlignGroup.js`・`js/core/` のキー割り当て側）。判断：`A3-3640` は `A1-891`・`A3-3642` と同じ事実として `getSelectedGeometryBounds` に1か所で書いた。目視確認の推奨箇所：`ShapeExtentReader.getSelectedGeometryBounds` の JSDoc（3文増えた）、`ShapeAlignRules.computeAlignMoves` の規則の箇条書き（3項目増えた）。
* タスク7：資料・要旨と実コードの食い違いは無かった（資料 14_edit.md 167行の「`#handleCompoundToggle`」は今の `ItemListWiring` に無く、`toggleCompound`・`#canToggleCompoundNow` が担うため、メソッド名は書かず `canToggleCompound` で書いた）。後のサブフェイズへの申し送り：`A1-920` の名前の欄の `maxlength` が無いこと・`Ctrl`/`Shift` を押したままのダブルクリックで名前の編集に入らないこと（`ItemListWiring` の `canStartNameEdit` の `hasModifier`）・`Tab` で次の行へ移らないことは `js/palette/ItemListPanel.js`・`js/wiring/ItemListWiring.js` が担う事実、`A1-944` の複合パスにキーの割り当てが無いこと・右クリックのメニューが無いことは `js/core/KeyboardShortcuts.js`・`js/core/MenuItemRules.js`（メニュー項目は `toggleCompound`）が担う事実なので書かなかった。目視確認の推奨箇所：`GroupEditor`・`ItemStateEditor`・`CompoundPathEditor` のクラスの JSDoc（段落が増えた）。`A3-2059`・`14-1106` の「下の行」「閉じたフォルダの行に印」は `InsertTargetRules.resolveVanishedTarget` と `ItemRowRules` の `hiddenMark` で確かめたが、並べ替えの見た目はテストプレイで確認すると安全。
* タスク8：資料・要旨と実コードの食い違いは無かった。申し送りは無し。判断：`14-161` の「まとめるときは本クラスを変える」は書かず、受理の形を変えるときは両方を確かめる決まりとして書いた。`14-143` の「進行中の入力操作の中断」は呼び出し先が `nudge` だけであることから「しない」と書いた。目視確認の推奨箇所：`PositionInputEditor` のクラスの JSDoc（箇条書きが1項目増えた）。
