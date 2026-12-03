# RES: 作業計画・作業レポート (Phase 14-02a) : 資料の中身を `js/core/` のコメントへ移す
* 参照元REQ: `./_log/req/261201_2102_REQ_Phase14-02a_Core_Comments.md`

## 1. 作業目的
開発資料（`PROJECT_ARCHITECTURE.md`・`_doc/arch/`）の中身のうち、`js/core/` のファイルが担うものを、そのファイルのコメント（先頭の責務定義・JSDoc）へ移す。資料を入口の地図に作り替える途中で、資料から消す前に中身をソースへ移しきるのが目的である。あわせて `js/core/` の既存のコメントに残る経緯の言い方を、今の形を述べる文に直す。**処理は一切変えない（差分はコメントだけ）。** 資料・行き先の表は読むだけで変えない。

## 2. アーキテクチャ設計
### 要件1: 対象の行の中身を、移し先のコメントに書く
*   **対象の行（計416行）**：
    *   (1) 行き先の表（`./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table/`）から次のコマンド（リポジトリのルートで）で取り出した412行。
        `grep -H -E "\| 移す:(先頭|JSDoc) \|" ./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table/*.md | grep "js/core/"`
    *   (2) 表では `保留` だが REQ が行き先を決めた4行（REQ の指定を正とする。表は書き換えない）：
        *   `11-008` → `移す:先頭` `js/core/WindowManager.js`：左のツールバー（ほか上端の2行・ステータスバー・定規・右のパネルの列）は `.float-window` ではないので `WindowManager` の管理の対象外であること。「キャンバスの子でない兄弟要素のため、その上の押下はキャンバスに届かない」は今回書かない（後のサブフェイズで `js/palette/ToolPalette.js`）。先頭の責務定義（3行以内）に収まらなければ `WindowManager` クラスの JSDoc に書く。
        *   `A3-1601` → `移す:JSDoc` `js/core/CanvasManager.js` `render`（描画の既知の制約として：線なしの塗りどうしが辺を共有すると、座標をぴったり合わせてもアンチエイリアスで境目にごく薄い線が見える）。
        *   `A3-2691` → `移す:JSDoc` `js/core/InputModes.js` `OperationMode`（頂点の選択モードでも、選択集合に対して働く操作（コピー・複製・結合・重なり順・スタイルの変更）は働くこと）。
        *   `A3-5634` → 「選択の外枠」の部分だけ `移す:JSDoc` `js/core/CanvasManager.js`（選択の外枠を描く関数）。「⛶の外枠」の部分は今回書かない（後のサブフェイズ）。
*   **行ごとの手順（全実装タスク共通。各タスクの「作業内容」の(a)）**：
    1.  表の行を引く：`grep -H "| 〈番号〉 |" ./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table/*.md`。表のファイルの冒頭の「元の資料」で元の資料のファイルを知る（`PROJECT_ARCHITECTURE_*` の表は `./PROJECT_ARCHITECTURE.md`、`NN_*` の表は `./_doc/arch/NN_*.md`）。
    2.  元の資料の「場所」の行（行番号。`「」` の語句の部分）を `Read` の offset/limit でその行だけ読み、中身を確かめる（要旨だけで書かない）。**資料の本文・`_doc/arch/` を通して読まない。**
    3.  移し先のコメントと、対象の関数・型の中身、呼び出し元（`js/` 全体を `Grep`。読むだけ）を読み、書く事実（何を返す・誰が呼ぶ・どの順に呼ぶ・何を変えない など）をコードで確かめる。
    4.  すでに同じことがコメントにあれば書き足さない（足りない部分だけ足す）。同じ事実を2つのファイル・2つの関数に書かない。表の「相違」に `相違` の印がある行、および資料とコードが食い違う行は、**実コードの事実を書き**、5章に「表の番号・資料の記述・実コードの事実（`ファイル:行`）」を挙げる。コードは直さない。
    5.  表の移し先が実コードに合わない（関数が無い・担うのは別の関数）ときは `js/core/` の中のより適切な関数・型へ書き、詳細作業内容に「表の移し先」と「実際に書いた先」を両方書く。担うのが `js/core/` の外なら書かず、5章に「表の番号・担うファイル・理由」を挙げる。
    6.  「移し先・相手」に `js/core/` 以外のパスも挙がっている行は、`js/core/` のファイルに書く分だけを書く。次の4行は移し先の主が `js/core/` の外で、`js/core/` は参照として挙がっているだけである。`js/core/` に書く分があるかを確かめ、無ければ「書かなかった（`js/…` が担う）」とし5章へ申し送る：`01-132`（`js/palette/UnitSnapGroup.js`）・`13-604`（`js/palette/ItemListPanel.js`）・`14-1152`（`js/edit/CompoundPathEditor.js`）・`A3-4591`（`js/palette/ItemListPanel.js`）。
*   **タスク間の注意**：`js/core/InputTracker.js` はタスク1・2、`js/core/VectorModel.js` はタスク3・4が分けて書く。前のタスクで行番号がずれるので、場所は関数名・文言で探す（5章・本欄の行番号は計画時点＝コミット `31e57a8` のもの）。

### 要件2: コメントの書き方
*   先頭の責務定義は3行以内。収まらない中身は、そのファイルの主なクラス・関数の JSDoc に書く。責務定義を書き直すときも、今のコードがしている範囲を超えない。
*   今の形だけを書く。経緯（Phaseの番号、足した・変えた・変えていない・以前は・従来の、旧称、予定、DIR・REQ・RES への参照）と、開発資料の章・節への参照（「3章13.」「`_doc/arch/…`」など）は書かない。今の動きを述べる文（「位置は 0 のまま」など）は経緯に当たらない。
*   既存の書きぶり（日本語、`@param`・`@returns` の形）に合わせる。理由が要る決まり（「ここだけで求める」「この順に呼ぶ」など）は理由も書く。

### 要件3: `js/core/` の既存のコメントの経緯を直す
計画の最初に `git grep -n -E "従来|旧来|旧称|今まで|これまで|もともと|以前の|将来|予定|まだ|足した|既存の呼び出し|新しい引数|REQ|DIR|RES|Phase|章" -- js/core` で検索し、目で確かめた結果（コミット `31e57a8` 時点の行番号）。Phaseの番号・資料の章への参照・DIR/RES への参照は無かった（`REQ` の一致は `REQUIRED` を除くと下の1件だけ）。`まだ`・`足した`・`閾値以前` の一致は今の動きを述べる文で、経緯ではないので扱わない。各行は、そのファイルを扱うタスクで直す（今の形を述べる文に書き直すか、要らなければ消す）。
| ファイル:行（計画時点） | 語句 | 扱うタスク |
| ---- | ---- | ---- |
| `js/core/InputTracker.js:411` | `#unitSnapHandleOrigin`「従来どおりポインタ位置のまま変形する」 | タスク1 |
| `js/core/InputTracker.js:449`・`451`・`453`・`456` | コンストラクタの引数「既存の呼び出しは従来どおり動作する」「従来どおり動作する」 | タスク1 |
| `js/core/InputTracker.js:592` | `setMode`「（従来はクリアの後。最終状態は同一）」 | タスク1 |
| `js/core/InputTracker.js:711` | `deleteSelection`「今までどおり何もしない」 | タスク1 |
| `js/core/InputTracker.js:822` | `finishLineDrawing`「今までどおり捨てる」 | タスク1 |
| `js/core/InputTracker.js:836` | `removeLastLinePoint`「経路はもともと無い」 | タスク1 |
| `js/core/InputTracker.js:875` | `canDeleteSelectionOrVertices`「以前の削除ボタンの式そのまま」 | タスク1 |
| `js/core/InputTracker.js:960` | `#resolveDrawnLineEnd`「それ以外は今までどおり」 | タスク2 |
| `js/core/InputTracker.js:1010` | `handleMouseMove`「従来どおりカーソルに追従する」 | タスク2 |
| `js/core/InputTracker.js:1174` | `handleClick`「falseのときだけ従来どおり」 | タスク2 |
| `js/core/InputTracker.js:1202` | `handleClick`「REQどおりの正しいふるまいであり」 | タスク2 |
| `js/core/InputTracker.js:1801` | `#onLeftDragEnd`「従来どおり頂点を動かしただけで終わる」 | タスク2 |
| `js/core/CanvasManager.js:18`・`194`・`198`・`205`・`212` | 「従来の見た目と同じ値」「新しい引数（…）の省略時の値では、従来（…）と同じ見た目」「命令の並びは従来と同じ」「省略時は空（従来と同じ）」「描かない（従来と同じ）」 | タスク6 |
| `js/core/PointHitRules.js:93` | 「省略時は空＝今までと同じ」 | タスク8 |
| `js/core/ToolRules.js:34` | 「省略・偽なら従来どおり」 | タスク11 |
| `js/core/DisplayState.js:2`・`11`・`37`・`70` | 「名前は旧来のfloatWindowsのまま」（旧称） | タスク12 |
| `js/core/HistoryManager.js:140` | 「既存の呼び出しのふるまいは変わらない」 | タスク13 |
| `js/core/CursorShapeRules.js:28`・`29`・`42` | 「省いたときは従来と同じ結果」×2、「（将来のモード追加時の既定値）」（予定） | タスク18 |
| `js/core/PressActionRules.js:26` | 「これまでと同じ結果・同じisSelectedの呼び出しになる」 | タスク18 |
| `js/core/SelectionRules.js:16`・`57` | 「従来の`InputTracker`の呼び出し（…）と1対1で一致する」「従来の`setSelection(ids)`と同じ」 | タスク18 |
*   書き直しの例：「従来の`InputTracker`の呼び出しと1対1で一致する」→ 今の呼び出し元とその呼び出しとの対応として書く。「省略時は従来と同じ」→ 省略時の今のふるまい（何を描く／描かない、何を返す）を書く。旧称は今の名前の説明（「プロパティ名は`floatWindows…`」など）として書くか、要らなければ消す。

### 要件4: コメントだけを変える（各タスクの「作業内容」の(b)）
*   差分はコメント（`/** … */`・`/* … */`・`//`）の行と、コメントだけの空行に限る。コード・名前・空白・ファイルの分け方・テストは変えない。
*   確かめ方（Git Bash。リポジトリのルートで。出力が空なら合格）：
    ```
    git diff -U0 -- js/core | grep -E '^[+-]' | grep -v -E '^(\+\+\+|---) ' | sed -E 's/^[+-][[:space:]]*//' | grep -v -E '^(\*|/\*|//)' | grep -v -E '^$'
    ```
    行末のコメントを書き換えた行（コードの後ろに `//` がある行）はこれで弾かれるので、その行は個別に目で見てコード部分が同じことを確かめ、詳細作業内容に挙げる。あわせて `git diff --name-only` で、変わったファイルがそのタスクの対象ファイルと本RESだけであることを確かめる。
*   `node --test` が全件合格する。

### 要件5: 書いた先の記録（各タスクの「作業内容」の(c)）
*   各タスクの「4. 詳細作業内容」に、扱った表の行ごとに次の形で**1行ずつ**、漏れなく書く（最後の突き合わせタスクがこの形をスクリプトで数える。番号はバッククォートで囲み、直後に ` → ` を置く。ほかの箇所では「`番号` →」の形を使わない）：
    *   `` `06-092` → `js/core/InputTracker.js` `deleteLastLinePointOrSelection` ``
    *   `` `11-008` → `js/core/WindowManager.js` 先頭／`WindowManager` ``
    *   `` `A3-xxxx` → 書かなかった（理由：すでに書いてあった（`ファイル` `関数`）） `` ／ `` → 書かなかった（理由：`js/palette/…` が担う。5章へ） ``
    *   表の移し先と違う所へ書いたときは `` `番号` → `実際に書いた先`（表の移し先：`…`） ``
*   要件3で直した経緯の行は、別に「経緯：`ファイル` `関数`「直す前の語句」→ 直した／消した」の形で書く。

### 要件6: テストプレイ（発注者が行う）
*   エディタを開き、図形を描く・選ぶ・動かす、保存して開き直す、スプライトのJSを出力する、がこれまでどおりできる（コメントだけの変更なので、ふるまいは変わらない）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/` - 状態（モデル・表示の状態・設定）・入力の解釈・描画・状態を持たない規則の関数を持つ層（コメントだけを変える）。
*   **関連する論理クラス**: `InputTracker`・`VectorModel`・`CanvasManager`・`KeyboardShortcuts`・`HistoryManager`・`WindowManager` ほか、各タスクの対象ファイルのクラス・規則の関数。

### 参照する責務
*   各ファイルの責務は、そのファイルの先頭の責務定義（`head -4 js/core/〈ファイル〉.js`）を正とする。責務定義を書き直すときも、今のコードがしている範囲を超える責務を書かない。
*   主な対象の責務（先頭の責務定義から抜粋）：
    *   `InputTracker`：ユーザー入力（図形作成・選択・範囲選択・本体ドラッグ・ハンドルドラッグ・頂点の選択・外枠の拡大縮小と回転 など）の解釈と、Model・ビュー変換への反映、入力状態に応じたカーソル形状の適用。
    *   `VectorModel`：図形とフォルダのアイテムの入れ子の並び・選択集合・ホバー・作成中図形・選択矩形・吸い付きの表示の点・新しく描く図形のスタイル などの状態管理（SSOT）と更新通知。頂点の選択・描き込む先（保存しない）も保持する。
    *   `CanvasManager`・`RulerRenderer`・`CompoundPathRenderer`・`ThumbnailRenderer`：引数だけから描く純粋な描画（状態を持たない）。
    *   `KeyboardShortcuts`：キー→操作の対応表と keydown の受理判定（操作の実体は main.js から注入されたコールバック）。
    *   `HistoryManager`：編集操作の履歴の保持と記録・取り消し・やり直し（スナップショットの実体は注入された関数）。
    *   `WindowManager`：`.float-window` 要素のドラッグ移動・最前面化・イベント伝播遮断（DOM操作専任）。
    *   `*Rules.js`：状態を持たない規則の関数（DOM・`VectorModel` に触れないものが多い。各先頭を参照）。
    *   `DisplayState`・`UnitSnapSettings`・`TransformInputSettings`・`CanvasCursorTracker`：表示・設定・カーソル位置の保持と変更通知。
*   開発資料（`PROJECT_ARCHITECTURE.md`）は冒頭の「記載基準」（1〜17行）と、表の行が指す行だけを読む。`_doc/arch/` も表の行が指す行だけを読む。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし（今回は資料・`_doc/arch/`・行き先の表を変えない。資料の書き直しは後のサブフェイズで行う）。

## 3. タスクリスト
各実装タスクの作業内容は、共通して次の(a)〜(e)を含む（手順の詳細は2章）。
(a) 扱う表の行ごとに、元の資料の該当する行を読み、移し先のコメントと対象の処理（中身と呼び出し元）を読んで、書く事実をコードで確かめてから書く（要件1・2）。(b) 差分がコメントだけであることを2章のコマンドで確かめ、`node --test` が全件合格することを確かめる（要件4）。(c) RESの詳細作業内容に、表の行ごとの書いた先を2章の形で漏れなく書く（要件5）。(d) コード修正完了後、JSDocコメントの記載漏れがないことを確認する（触れた関数・型の JSDoc に `@param`・`@returns` の欠けが無いこと）。(e) タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させ、タスクを [x] にする。

*   [x] タスク1: `InputTracker` のクラス・コンストラクタ・フィールド・`InputAssist`・公開の照会と命令（30行）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新・コメントのみ。クラスの JSDoc、`InputAssist` の typedef、コンストラクタ、フィールド（`#vertexDragOrigins`・`#scaleDrag`・`#rotateDrag`・`#unitSnapHandleOrigin`・`#drawEndSnap`・`#dragSnap`・`#duplicateOnMove`・`hitTolerance`）、`hasCtrlModifier`、`getRotationDragView`、`deleteLastLinePointOrSelection`・`finishLineDrawing`・`removeLastLinePoint` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（30行）：
            *   `06_InputTracker_a.md`：`06-092`・`06-224`・`06-226`・`06-263`・`06-312`・`06-338`
            *   `06_InputTracker_b.md`：`06-554`・`06-643`・`06-644`・`06-649`
            *   `24_CanvasCursorTracker.md`：`24-027`・`24-024`
            *   `PROJECT_ARCHITECTURE_2_c.md`：`A2-1063`・`A2-1066`
            *   `PROJECT_ARCHITECTURE_3_a.md`：`A3-134`
            *   `PROJECT_ARCHITECTURE_3_b.md`：`A3-553`
            *   `PROJECT_ARCHITECTURE_3_c.md`：`A3-1213`
            *   `PROJECT_ARCHITECTURE_3_d.md`：`A3-1518`・`A3-1551`
            *   `PROJECT_ARCHITECTURE_3_e.md`：`A3-2202`・`A3-2214`・`A3-2238`・`A3-2241`・`A3-2291`
            *   `PROJECT_ARCHITECTURE_3_f.md`：`A3-2541`
            *   `PROJECT_ARCHITECTURE_3_g.md`：`A3-3248`・`A3-3252`・`A3-3295`
            *   `PROJECT_ARCHITECTURE_3_h.md`：`A3-3677`
            *   `PROJECT_ARCHITECTURE_3_j.md`：`A3-4638`
        *   直す経緯（要件3）：`InputTracker.js` の計画時点 411・449・451・453・456・592・711・822・836・875 行（2章の表）。
        *   上の(a)〜(e)を行う。

*   [x] タスク2: `InputTracker` のイベント処理とドラッグの更新（27行）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js` :（更新・コメントのみ。`handleClick`・`handleMouseMove`・`handleDoubleClick`・`handleWheel`・`#resetSnapState`・`#resolveDrawnLineEnd`・`#beginMoveSelection`・`#applyLeftDragUpdate`・`#resolveMoveDelta`・`#applyScaleUpdate`・`#applyRotateUpdate`・`#onLeftDragEnd`・`#commitMarquee` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（27行）：
            *   `06_InputTracker_a.md`：`06-189`・`06-240`・`06-321`・`06-326`
            *   `06_InputTracker_b.md`：`06-514`・`06-526`・`06-578`・`06-587`・`06-622`・`06-629`・`06-634`
            *   `PROJECT_ARCHITECTURE_3_a.md`：`A3-077`・`A3-114`・`A3-118`・`A3-133`・`A3-177`
            *   `PROJECT_ARCHITECTURE_3_d.md`：`A3-1545`・`A3-1556`・`A3-1564`
            *   `PROJECT_ARCHITECTURE_3_e.md`：`A3-2233`
            *   `PROJECT_ARCHITECTURE_3_f.md`：`A3-2525`・`A3-2526`・`A3-2620`・`A3-2744`・`A3-2761`
            *   `PROJECT_ARCHITECTURE_3_i.md`：`A3-4020`
            *   `PROJECT_ARCHITECTURE_3_k.md`：`A3-5161`
        *   `A3-2526` は `js/shapes/Ellipse.js` も挙がるが、`js/core/InputTracker.js` `handleClick` に書く分だけを書く。
        *   直す経緯（要件3）：`InputTracker.js` の計画時点 960・1010・1174・1202・1801 行（2章の表。タスク1で行番号がずれているので語句で探す）。
        *   上の(a)〜(e)を行う。

*   [x] タスク3: `VectorModel` の選択・照会・アイテムの状態・描き込む先（25行）
    *   **対象ファイル** :
        *   `./js/core/VectorModel.js` :（更新・コメントのみ。`getSelectedIds`・`isSelected`・`setItemStates`・`setGroupCompound`・`setSelection`・`setSelectionByUser`・`setSelectedVertices`・`getInsertTargetId`・`getInsertTarget`・`setInsertTarget`・`getShapes`・`getItems`・`getVisibleShapes`・`getEditableShapes`・`getEditableSelectedShapes`・`hasRemovableSelection` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（25行）：
            *   `03_VectorModel.md`：`03-025`・`03-029`・`03-040`・`03-055`・`03-057`・`03-063`・`03-087`
            *   `63_ItemStateRules.md`：`63-024`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-893`・`A1-922`
            *   `PROJECT_ARCHITECTURE_2_a.md`：`A2-078`・`A2-084`・`A2-087`・`A2-090`
            *   `PROJECT_ARCHITECTURE_2_c.md`：`A2-1026`・`A2-1055`・`A2-1057`・`A2-1084`・`A2-1086`
            *   `PROJECT_ARCHITECTURE_3_e.md`：`A3-2030`・`A3-2031`・`A3-2035`
            *   `PROJECT_ARCHITECTURE_3_f.md`：`A3-2769`
            *   `PROJECT_ARCHITECTURE_3_g.md`：`A3-3271`
            *   `PROJECT_ARCHITECTURE_3_k.md`：`A3-5056`
        *   直す経緯（要件3）：なし（`VectorModel.js` に該当なし）。
        *   上の(a)〜(e)を行う。

*   [x] タスク4: `VectorModel` の図形の変更・状態の適用・作成中の図形・新しく描く図形のスタイル（28行）
    *   **対象ファイル** :
        *   `./js/core/VectorModel.js` :（更新・コメントのみ。`#applyState`・`rearrangeItems`・`moveShapes`・`moveShapesBy`・`replaceShape`・`replaceShapesKeepingIds`・`deleteShapes`・`startDraft`・`commitDraft`・`updateNewShapeStyle`・`#newShapeStyle`・`addShapesWithNewIds`・`replaceAllShapes` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（28行）：
            *   `03_VectorModel.md`：`03-069`・`03-074`・`03-095`・`03-100`・`03-104`・`03-107`・`03-114`
            *   `06_InputTracker_b.md`：`06-595`
            *   `PROJECT_ARCHITECTURE_2_a.md`：`A2-103`
            *   `PROJECT_ARCHITECTURE_2_c.md`：`A2-1040`・`A2-1046`・`A2-1048`・`A2-1091`・`A2-1092`・`A2-1105`・`A2-1107`・`A2-1108`・`A2-1109`・`A2-1110`・`A2-1111`
            *   `PROJECT_ARCHITECTURE_3_b.md`：`A3-639`・`A3-650`
            *   `PROJECT_ARCHITECTURE_3_c.md`：`A3-1092`
            *   `PROJECT_ARCHITECTURE_3_d.md`：`A3-1716`
            *   `PROJECT_ARCHITECTURE_3_h.md`：`A3-3536`
            *   `PROJECT_ARCHITECTURE_3_j.md`：`A3-4706`
            *   `PROJECT_ARCHITECTURE_3_k.md`：`A3-5057`・`A3-5077`
        *   `03-107` は表で `相違` の行。実コードの事実（`#pruneSelectedVertices` が落とす組）を書き、5章に挙げる。`A3-650` は `js/core/ItemStateRules.js` が参照として挙がるが、書くのは `VectorModel` `addShapesWithNewIds` だけ（受け継ぐ計算の中身は `ItemStateRules` の JSDoc に書いてあれば重ねて書かない）。
        *   直す経緯（要件3）：なし。
        *   上の(a)〜(e)を行う。

*   [x] タスク5: キー入力（`KeyboardShortcuts`・`AltKeyGuard`・`FocusKeyYieldRules`）（24行）
    *   **対象ファイル** :
        *   `./js/core/KeyboardShortcuts.js` :（更新・コメントのみ）
        *   `./js/core/AltKeyGuard.js` :（更新・コメントのみ）
        *   `./js/core/FocusKeyYieldRules.js` :（更新・コメントのみ）
    *   **作業内容** :
        *   扱う表の行（24行）：
            *   `01_index_html_a.md`：`01-132`
            *   `02_main_b.md`：`02-836`・`02-837`・`02-838`
            *   `06_InputTracker_a.md`：`06-052`
            *   `07_KeyboardShortcuts.md`：`07-027`・`07-135`・`07-149`・`07-184`
            *   `16_test_b.md`：`16-509`
            *   `29_AltKeyGuard.md`：`29-006`・`29-009`
            *   `33_FocusKeyYieldRules.md`：`33-020`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-839`・`A1-892`・`A1-899`・`A1-936`
            *   `PROJECT_ARCHITECTURE_3_g.md`：`A3-3010`・`A3-3033`
            *   `PROJECT_ARCHITECTURE_3_i.md`：`A3-4244`・`A3-4107`
            *   `PROJECT_ARCHITECTURE_3_j.md`：`A3-4591`
            *   `PROJECT_ARCHITECTURE_3_m.md`：`A3-6139`・`A3-6168`
        *   `01-132`・`A3-4591` は移し先の主が `js/palette/` で、`js/core/` は参照として挙がるだけ（2章 要件1 手順6）。
        *   直す経緯（要件3）：なし。
        *   上の(a)〜(e)を行う。

*   [x] タスク6: キャンバスと定規の描画（`CanvasManager`・`RulerRenderer`）（20行）
    *   **対象ファイル** :
        *   `./js/core/CanvasManager.js` :（更新・コメントのみ）
        *   `./js/core/RulerRenderer.js` :（更新・コメントのみ）
    *   **作業内容** :
        *   扱う表の行（20行）：
            *   `04_CanvasManager.md`：`04-057`・`04-065`・`04-066`
            *   `23_RulerRenderer.md`：`23-008`・`23-009`・`23-016`・`23-020`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-838`
            *   `PROJECT_ARCHITECTURE_3_d.md`：`A3-1602`・`A3-1601`
            *   `PROJECT_ARCHITECTURE_3_e.md`：`A3-2121`・`A3-2123`・`A3-2124`・`A3-2131`・`A3-2140`・`A3-2142`・`A3-2188`・`A3-2199`・`A3-2201`
            *   `PROJECT_ARCHITECTURE_3_l.md`：`A3-5634`
        *   `A3-1601`・`A3-5634` は REQ 指定の行（2章 要件1 (2)）。`A3-5634` は「選択の外枠」の部分だけを、選択の外枠を描く関数の JSDoc に書く。`23-009` は `RulerRenderer` `render` に書く（`CanvasManager` の `DEFAULT_VIEW` と同じ値を2ファイルに持たない理由）。
        *   直す経緯（要件3）：`CanvasManager.js` の計画時点 18・194・198・205・212 行。
        *   上の(a)〜(e)を行う。

*   [x] タスク7: 複合パスとサムネイルの描画（`CompoundPathRenderer`・`ThumbnailRenderer`・`ThumbnailRules`）（21行）
    *   **対象ファイル** :
        *   `./js/core/CompoundPathRenderer.js` :（更新・コメントのみ）
        *   `./js/core/ThumbnailRenderer.js` :（更新・コメントのみ）
        *   `./js/core/ThumbnailRules.js` :（更新・コメントのみ）
    *   **作業内容** :
        *   扱う表の行（21行）：
            *   `04_CanvasManager.md`：`04-051`
            *   `51_ThumbnailRules.md`：`51-009`・`51-012`・`51-014`
            *   `52_ThumbnailRenderer.md`：`52-002`・`52-009`・`52-013`・`52-014`
            *   `69_CompoundPathRules.md`：`69-036`
            *   `70_CompoundPathRenderer.md`：`70-007`・`70-010`・`70-013`・`70-015`
            *   `PROJECT_ARCHITECTURE_1_a.md`：`A1-166`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-945`
            *   `PROJECT_ARCHITECTURE_1_c.md`：`A1-1058`
            *   `PROJECT_ARCHITECTURE_2_a.md`：`A2-015`
            *   `PROJECT_ARCHITECTURE_3_j.md`：`A3-4552`・`A3-4553`・`A3-4560`・`A3-4563`
        *   直す経緯（要件3）：なし。
        *   上の(a)〜(e)を行う。

*   [x] タスク8: 複合パスの規則と当たり分類（`CompoundPathRules`・`PointHitRules`）（22行）
    *   **対象ファイル** :
        *   `./js/core/CompoundPathRules.js` :（更新・コメントのみ）
        *   `./js/core/PointHitRules.js` :（更新・コメントのみ）
    *   **作業内容** :
        *   扱う表の行（22行）：
            *   `14_edit_c.md`：`14-1152`
            *   `18_PointHitRules.md`：`18-009`・`18-010`・`18-019`・`18-020`・`18-022`・`18-024`・`18-027`
            *   `63_ItemStateRules.md`：`63-018`
            *   `69_CompoundPathRules.md`：`69-005`・`69-010`・`69-026`・`69-029`・`69-032`・`69-034`・`69-037`・`69-039`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-943`
            *   `PROJECT_ARCHITECTURE_1_c.md`：`A1-1057`
            *   `PROJECT_ARCHITECTURE_3_a.md`：`A3-056`
            *   `PROJECT_ARCHITECTURE_3_f.md`：`A3-2763`
            *   `PROJECT_ARCHITECTURE_3_l.md`：`A3-5605`
        *   `14-1152` は移し先の主が `js/edit/CompoundPathEditor.js`（2章 要件1 手順6）。`69-037` は `js/shapes/` も挙がるが、`CompoundPathRules` `hitTestCompoundFill` に書く分だけを書く。
        *   直す経緯（要件3）：`PointHitRules.js` の計画時点 93 行。
        *   上の(a)〜(e)を行う。

*   [x] タスク9: 外枠の拡大縮小と回転（`ScaleHandleRules`・`RotationRules`）（21行）
    *   **対象ファイル** :
        *   `./js/core/ScaleHandleRules.js` :（更新・コメントのみ）
        *   `./js/core/RotationRules.js` :（更新・コメントのみ）
    *   **作業内容** :
        *   扱う表の行（21行）：
            *   `42_ScaleHandleRules.md`：`42-018`・`42-023`・`42-025`・`42-037`・`42-048`・`42-050`・`42-053`
            *   `43_RotationRules.md`：`43-009`・`43-030`・`43-037`・`43-046`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-882`・`A1-885`・`A1-887`
            *   `PROJECT_ARCHITECTURE_1_c.md`：`A1-1012`・`A1-1241`
            *   `PROJECT_ARCHITECTURE_2_c.md`：`A2-1061`
            *   `PROJECT_ARCHITECTURE_3_f.md`：`A3-2536`
            *   `PROJECT_ARCHITECTURE_3_i.md`：`A3-4045`・`A3-4050`・`A3-4104`
        *   `43-046` は表で `相違` の行（実コードの事実を書き、5章に挙げる）。`A1-1241` は `toScaleTransform`・`toRotationTransform` の2つにまたがるので、同じ事実を2か所に書かないよう、型の定義を持つ側に書き、もう一方は参照にとどめる。
        *   直す経緯（要件3）：なし。
        *   上の(a)〜(e)を行う。

*   [x] タスク10: 基準点と変形の数値入力の設定（`ReferencePointRules`・`TransformInputSettings`）（12行）
    *   **対象ファイル** :
        *   `./js/core/ReferencePointRules.js` :（更新・コメントのみ）
        *   `./js/core/TransformInputSettings.js` :（更新・コメントのみ）
    *   **作業内容** :
        *   扱う表の行（12行）：
            *   `44_ReferencePointRules.md`：`44-008`・`44-018`・`44-025`・`44-028`・`44-029`
            *   `45_TransformInputSettings.md`：`45-017`・`45-018`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-889`
            *   `PROJECT_ARCHITECTURE_1_c.md`：`A1-1017`・`A1-1024`
            *   `PROJECT_ARCHITECTURE_3_i.md`：`A3-4161`・`A3-4211`
        *   `A1-1017` は表で `相違` の行（実コードの事実を書き、5章に挙げる）。
        *   直す経緯（要件3）：なし。
        *   上の(a)〜(e)を行う。

*   [x] タスク11: 図形種別・ツール・入力の状態（`ShapeFactory`・`ToolRules`・`InputModes`）（23行）
    *   **対象ファイル** :
        *   `./js/core/ShapeFactory.js` :（更新・コメントのみ）
        *   `./js/core/ToolRules.js` :（更新・コメントのみ）
        *   `./js/core/InputModes.js` :（更新・コメントのみ）
    *   **作業内容** :
        *   扱う表の行（23行）：
            *   `02_main_b.md`：`02-770`
            *   `06_InputTracker_a.md`：`06-253`・`06-303`
            *   `10_ShapeFactory.md`：`10-018`・`10-021`・`10-024`・`10-026`
            *   `12_shapes_b.md`：`12-655`・`12-656`・`12-657`・`12-658`・`12-660`・`12-667`・`12-699`
            *   `19_ToolRules.md`：`19-006`・`19-009`・`19-012`・`19-015`
            *   `32_InputModes.md`：`32-009`・`32-012`・`32-022`
            *   `PROJECT_ARCHITECTURE_3_i.md`：`A3-4031`
            *   `PROJECT_ARCHITECTURE_3_f.md`：`A3-2691`
        *   `A3-2691` は REQ 指定の行（2章 要件1 (2)）。`02-770`（新しいツールの足し方）は種類の一覧（`TOOL_IDS`）を持つ `ToolRules.js` の先頭のコメントに書く（先頭の責務定義の3行とは別のコメントとして置くか、3行に収まらなければ `TOOL_IDS` の JSDoc に書く）。
        *   直す経緯（要件3）：`ToolRules.js` の計画時点 34 行。
        *   上の(a)〜(e)を行う。

*   [x] タスク12: 表示の状態・スナップ・小さな規則（`DisplayState`・`UnitSnapSettings`・`UnitSnapRules`・`GridSpacingRules`・`ViewFitRules`・`StatusReadoutRules`）（21行）
    *   **対象ファイル** :
        *   `./js/core/DisplayState.js` :（更新・コメントのみ）
        *   `./js/core/UnitSnapSettings.js` :（更新・コメントのみ）
        *   `./js/core/UnitSnapRules.js` :（更新・コメントのみ）
        *   `./js/core/GridSpacingRules.js` :（更新・コメントのみ）
        *   `./js/core/ViewFitRules.js` :（更新・コメントのみ）
        *   `./js/core/StatusReadoutRules.js` :（更新・コメントのみ）
    *   **作業内容** :
        *   扱う表の行（21行）：
            *   `20_DisplayState.md`：`20-005`・`20-015`・`20-018`・`20-019`
            *   `21_GridSpacingRules.md`：`21-012`
            *   `25_ViewFitRules.md`：`25-006`
            *   `26_StatusReadoutRules.md`：`26-016`
            *   `30_UnitSnapRules.md`：`30-021`
            *   `31_UnitSnapSettings.md`：`31-011`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-840`・`A1-847`・`A1-848`・`A1-849`・`A1-850`
            *   `PROJECT_ARCHITECTURE_1_c.md`：`A1-1023`
            *   `PROJECT_ARCHITECTURE_3_e.md`：`A3-2111`・`A3-2113`
            *   `PROJECT_ARCHITECTURE_3_f.md`：`A3-2549`・`A3-2576`
            *   `PROJECT_ARCHITECTURE_3_m.md`：`A3-6074`・`A3-6077`
        *   `31-011` は `UnitSnapSettings` クラスの JSDoc に書く（`DisplayState` が表示専用であることは `DisplayState.js` 先頭にあるので重ねない）。
        *   直す経緯（要件3）：`DisplayState.js` の計画時点 2・11・37・70 行（旧称）。
        *   上の(a)〜(e)を行う。

*   [x] タスク13: 履歴・ウィンドウ・カーソル位置・ドラッグ（`HistoryManager`・`WindowManager`・`CanvasCursorTracker`・`DragTracker`）（19行）
    *   **対象ファイル** :
        *   `./js/core/HistoryManager.js` :（更新・コメントのみ）
        *   `./js/core/WindowManager.js` :（更新・コメントのみ）
        *   `./js/core/CanvasCursorTracker.js` :（更新・コメントのみ）
        *   `./js/core/DragTracker.js` :（更新・コメントのみ）
    *   **作業内容** :
        *   扱う表の行（19行）：
            *   `01_index_html_b.md`：`01-596`
            *   `08_HistoryManager.md`：`08-017`・`08-020`・`08-025`
            *   `09_DragTracker.md`：`09-007`・`09-009`
            *   `11_WindowManager.md`：`11-003`・`11-006`・`11-008`
            *   `24_CanvasCursorTracker.md`：`24-003`・`24-018`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-833`・`A1-841`
            *   `PROJECT_ARCHITECTURE_1_c.md`：`A1-1025`
            *   `PROJECT_ARCHITECTURE_3_b.md`：`A3-588`・`A3-592`
            *   `PROJECT_ARCHITECTURE_3_g.md`：`A3-3025`
            *   `PROJECT_ARCHITECTURE_3_h.md`：`A3-3681`
            *   `PROJECT_ARCHITECTURE_3_m.md`：`A3-6136`
        *   `11-008` は REQ 指定の行（2章 要件1 (2)。ツールバーの上の押下がキャンバスに届かない点は書かない）。`A3-588` は `HistoryManager` クラスの JSDoc に書く分（記録しない操作の一覧）だけを書く（折りたたみの自動保存は `js/edit/CanvasLibrary.js`・`js/main.js` が担う）。
        *   直す経緯（要件3）：`HistoryManager.js` の計画時点 140 行。
        *   上の(a)〜(e)を行う。

*   [x] タスク14: アイテムの入れ子・フォルダ・入る場所・消すもの（`ItemTreeRules`・`GroupTreeRules`・`GroupCollapseRules`・`GroupSelectionRules`・`ItemPlaceRules`・`RemovalRules`）（21行）
    *   **対象ファイル** :
        *   `./js/core/ItemTreeRules.js` :（更新・コメントのみ）
        *   `./js/core/GroupTreeRules.js` :（更新・コメントのみ）
        *   `./js/core/GroupCollapseRules.js` :（更新・コメントのみ）
        *   `./js/core/GroupSelectionRules.js` :（更新・コメントのみ）
        *   `./js/core/ItemPlaceRules.js` :（更新・コメントのみ）
        *   `./js/core/RemovalRules.js` :（更新・コメントのみ）
    *   **作業内容** :
        *   扱う表の行（21行）：
            *   `46_ItemTreeRules.md`：`46-031`・`46-046`
            *   `57_GroupTreeRules.md`：`57-028`
            *   `58_GroupSelectionRules.md`：`58-007`・`58-010`・`58-013`・`58-029`
            *   `59_GroupCollapseRules.md`：`59-004`・`59-016`
            *   `62_ItemPlaceRules.md`：`62-018`・`62-025`
            *   `64_RemovalRules.md`：`64-011`・`64-018`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-915`・`A1-917`
            *   `PROJECT_ARCHITECTURE_1_c.md`：`A1-1050`
            *   `PROJECT_ARCHITECTURE_2_a.md`：`A2-047`・`A2-065`・`A2-107`
            *   `PROJECT_ARCHITECTURE_2_c.md`：`A2-1036`
            *   `PROJECT_ARCHITECTURE_3_e.md`：`A3-2042`
        *   直す経緯（要件3）：なし。
        *   上の(a)〜(e)を行う。

*   [x] タスク15: 表示・ロック・属性・描き込む先・その行だけの表示（`ItemStateRules`・`ItemAttributeRules`・`InsertTargetRules`・`SoloVisibilityRules`）（23行）
    *   **対象ファイル** :
        *   `./js/core/ItemStateRules.js` :（更新・コメントのみ）
        *   `./js/core/ItemAttributeRules.js` :（更新・コメントのみ）
        *   `./js/core/InsertTargetRules.js` :（更新・コメントのみ）
        *   `./js/core/SoloVisibilityRules.js` :（更新・コメントのみ）
    *   **作業内容** :
        *   扱う表の行（23行）：
            *   `10_ShapeFactory.md`：`10-008`
            *   `13_palette_b.md`：`13-604`
            *   `47_ItemAttributeRules.md`：`47-011`・`47-032`・`47-042`・`47-044`
            *   `54_InsertTargetRules.md`：`54-009`・`54-023`
            *   `63_ItemStateRules.md`：`63-004`・`63-015`・`63-021`
            *   `64_RemovalRules.md`：`64-016`
            *   `65_SoloVisibilityRules.md`：`65-016`・`65-019`・`65-021`・`65-026`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-927`・`A1-928`
            *   `PROJECT_ARCHITECTURE_2_a.md`：`A2-068`・`A2-091`
            *   `PROJECT_ARCHITECTURE_2_c.md`：`A2-1082`
            *   `PROJECT_ARCHITECTURE_3_j.md`：`A3-4693`・`A3-4695`
        *   `13-604` は移し先の主が `js/palette/ItemListPanel.js`（2章 要件1 手順6）。
        *   直す経緯（要件3）：なし。
        *   上の(a)〜(e)を行う。

*   [x] タスク16: 図形の一覧の行の操作と並び（`ItemListRules`・`ItemRowRules`）（23行）
    *   **対象ファイル** :
        *   `./js/core/ItemListRules.js` :（更新・コメントのみ）
        *   `./js/core/ItemRowRules.js` :（更新・コメントのみ）
    *   **作業内容** :
        *   扱う表の行（23行）：
            *   `48_ItemListRules.md`：`48-013`・`48-015`・`48-022`・`48-026`・`48-042`・`48-051`・`48-061`・`48-072`
            *   `61_ItemRowRules.md`：`61-007`・`61-012`・`61-030`・`61-037`・`61-039`・`61-044`・`61-047`
            *   `63_ItemStateRules.md`：`63-025`
            *   `PROJECT_ARCHITECTURE_3_a.md`：`A3-031`
            *   `PROJECT_ARCHITECTURE_3_f.md`：`A3-2757`
            *   `PROJECT_ARCHITECTURE_3_j.md`：`A3-4581`・`A3-4625`・`A3-4627`・`A3-4634`
            *   `PROJECT_ARCHITECTURE_3_k.md`：`A3-5009`
        *   直す経緯（要件3）：なし。
        *   上の(a)〜(e)を行う。

*   [x] タスク17: 一覧のドラッグと選択・メニュー・右のパネルの列（`ListDragRules`・`ListSelectionRules`・`MenuBarRules`・`MenuItemRules`・`SidePanelLayoutRules`）（21行）
    *   **対象ファイル** :
        *   `./js/core/ListDragRules.js` :（更新・コメントのみ）
        *   `./js/core/ListSelectionRules.js` :（更新・コメントのみ）
        *   `./js/core/MenuBarRules.js` :（更新・コメントのみ）
        *   `./js/core/MenuItemRules.js` :（更新・コメントのみ）
        *   `./js/core/SidePanelLayoutRules.js` :（更新・コメントのみ）
    *   **作業内容** :
        *   扱う表の行（21行）：
            *   `49_ListSelectionRules.md`：`49-008`・`49-019`・`49-020`
            *   `55_ListDragRules.md`：`55-009`・`55-010`・`55-023`
            *   `71_SidePanelLayoutRules.md`：`71-015`・`71-020`
            *   `73_MenuBarRules.md`：`73-010`
            *   `74_MenuItemRules.md`：`74-013`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-925`・`A1-961`
            *   `PROJECT_ARCHITECTURE_1_c.md`：`A1-1063`・`A1-1065`・`A1-1067`
            *   `PROJECT_ARCHITECTURE_3_j.md`：`A3-4653`
            *   `PROJECT_ARCHITECTURE_3_m.md`：`A3-6049`・`A3-6151`・`A3-6176`・`A3-6177`・`A3-6178`
        *   `A1-1065` は `MenuBarRules.js`・`MenuItemRules.js` の両方の先頭が移し先。`core/` に置く理由が `SidePanelLayoutRules` と同じであること（`A1-1063`）と合わせ、同じ理由を3ファイルに重ねて書かないよう、書き方（各先頭に短く書く／1か所に書いてほかは参照）をコードと既存の先頭を読んで決め、詳細作業内容に書く。
        *   直す経緯（要件3）：なし。
        *   上の(a)〜(e)を行う。

*   [x] タスク18: カーソル・押下の判定・選択・微調整・移動の向き（`CursorShapeRules`・`PressActionRules`・`SelectionRules`・`NudgeTargetRules`・`MoveDirectionRules`）（17行）
    *   **対象ファイル** :
        *   `./js/core/CursorShapeRules.js` :（更新・コメントのみ）
        *   `./js/core/PressActionRules.js` :（更新・コメントのみ）
        *   `./js/core/SelectionRules.js` :（更新・コメントのみ）
        *   `./js/core/NudgeTargetRules.js` :（更新・コメントのみ）
        *   `./js/core/MoveDirectionRules.js` :（更新・コメントのみ）
    *   **作業内容** :
        *   扱う表の行（17行）：
            *   `27_SelectionRules.md`：`27-021`
            *   `34_PressActionRules.md`：`34-049`・`34-051`
            *   `35_CursorShapeRules.md`：`35-024`・`35-026`・`35-035`・`35-042`・`35-044`
            *   `41_NudgeTargetRules.md`：`41-015`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-827`・`A1-842`・`A1-843`・`A1-894`・`A1-898`
            *   `PROJECT_ARCHITECTURE_3_a.md`：`A3-093`
            *   `PROJECT_ARCHITECTURE_3_g.md`：`A3-3026`
            *   `PROJECT_ARCHITECTURE_3_k.md`：`A3-5034`
        *   直す経緯（要件3）：`CursorShapeRules.js` の計画時点 28・29・42 行、`PressActionRules.js` 26 行、`SelectionRules.js` 16・57 行。
        *   上の(a)〜(e)を行う。

*   [x] タスク19: 頂点の編集の規則とスプライトの収め方（`VertexHandleRules`・`VertexEditRules`・`VertexTargetRules`・`VertexDragRules`・`SpriteFitRules`）（18行）
    *   **対象ファイル** :
        *   `./js/core/VertexHandleRules.js` :（更新・コメントのみ）
        *   `./js/core/VertexEditRules.js` :（更新・コメントのみ）
        *   `./js/core/VertexTargetRules.js` :（更新・コメントのみ）
        *   `./js/core/VertexDragRules.js` :（更新・コメントのみ）
        *   `./js/core/SpriteFitRules.js` :（更新・コメントのみ）
    *   **作業内容** :
        *   扱う表の行（18行）：
            *   `37_SpriteFitRules.md`：`37-008`・`37-012`・`37-014`
            *   `38_VertexHandleRules.md`：`38-014`・`38-015`・`38-031`・`38-032`・`38-034`・`38-038`
            *   `66_VertexEditRules.md`：`66-008`・`66-011`
            *   `67_VertexTargetRules.md`：`67-009`・`67-010`
            *   `68_VertexDragRules.md`：`68-012`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-854`・`A1-938`
            *   `PROJECT_ARCHITECTURE_1_c.md`：`A1-1032`
            *   `PROJECT_ARCHITECTURE_3_a.md`：`A3-122`
        *   直す経緯（要件3）：なし。
        *   上の(a)〜(e)を行う。

*   [x] タスク20: 突き合わせ（固定タスク）
    *   **対象ファイル** :
        *   `./_log/res/261201_2107_RES_Phase14-02a_Core_Comments.md` :（更新・結果の数を書く）
    *   **作業内容** :
        *   【前提】の抽出のコマンドをもう一度実行し、412行の番号と REQ 指定の4行（`11-008`・`A3-1601`・`A3-2691`・`A3-5634`）の計416の番号が、本RESの「4. 詳細作業内容」に「`` `番号` → ``」の形でそれぞれちょうど1回ずつ出ていることを、スクリプト（node。スクラッチの場所に置き、リポジトリには置かない）で機械的に確かめる。不足・重複があれば番号を挙げ、該当タスクの欄を直す（コードは直さない）。
        *   計画のコミット（`git log --diff-filter=A --format=%h -- _log/res/261201_2107_RES_Phase14-02a_Core_Comments.md`）を基準に、`git diff 〈計画のコミット〉 -- js/core` がコメントだけであること（2章 要件4のコマンドの `git diff -U0 -- js/core` を `git diff -U0 〈計画のコミット〉 -- js/core` に替えて実行し、出力が空）と、`git diff --name-only 〈計画のコミット〉` に `js/core/` のファイルと本RES以外が無いことを確かめる。
        *   `node --test` が全件合格することを確かめる。
        *   結果の数（対象の番号の数・1回ずつ出た数・不足と重複の数・変わった `js/core/` のファイルの数・コメント以外の差分の行の数・`node --test` の合格数）を詳細作業内容に書く。
        *   開発資料（`PROJECT_ARCHITECTURE.md`）への反映は**行わない**（資料の書き直しは後のサブフェイズで行うため。今回は資料を変えない）。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。表の行ごとの書いた先は2章 要件5の形で書く。

### タスク1: `InputTracker` のクラス・コンストラクタ・フィールド・`InputAssist`・公開の照会と命令
*   **作業内容** :
    *   `js/core/InputTracker.js` のコメントだけを変更。要件4のコマンドの出力は空、`git diff --name-only` は `js/core/InputTracker.js`（本RESを除く）のみ、`node --test` は 4457 件全件合格。行末コメントの書き換えは無し。触れた JSDoc の `@param`・`@returns` に欠けは無い。
    *   書いた先（30行）：
    *   `06-092` → `js/core/InputTracker.js` `deleteLastLinePointOrSelection`
    *   `06-224` → `js/core/InputTracker.js` `#vertexDragOrigins`
    *   `06-226` → `js/core/InputTracker.js` `#vertexDragOrigins`
    *   `06-263` → `js/core/InputTracker.js` `#scaleDrag`
    *   `06-312` → `js/core/InputTracker.js` `#rotateDrag`
    *   `06-338` → `js/core/InputTracker.js` `getRotationDragView`
    *   `06-554` → `js/core/InputTracker.js` `InputAssist`（`getReferencePoint`の項目）
    *   `06-643` → `js/core/InputTracker.js` `#unitSnapHandleOrigin`
    *   `06-644` → `js/core/InputTracker.js` `InputAssist`（`getUnitSnapStep`の項目）
    *   `06-649` → `js/core/InputTracker.js` `InputTracker`のコンストラクタ（第6引数`isFillHitExcluded`）
    *   `24-027` → `js/core/InputTracker.js` `hasCtrlModifier`
    *   `24-024` → `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc。mouseleaveを購読しない・ホバーを解除しない）
    *   `A2-1063` → `js/core/InputTracker.js` `#rotateDrag`
    *   `A2-1066` → `js/core/InputTracker.js` `#rotateDrag`
    *   `A3-134` → `js/core/InputTracker.js` `InputAssist`（`isPickingShape`の項目）
    *   `A3-553` → `js/core/InputTracker.js` `InputTracker`（クラスのJSDocの回転の段落）
    *   `A3-1213` → `js/core/InputTracker.js` `hitTolerance`
    *   `A3-1518` → `js/core/InputTracker.js` `#drawEndSnap`
    *   `A3-1551` → `js/core/InputTracker.js` `#drawEndSnap`・`#dragSnap`
    *   `A3-2202` → 書かなかった（理由：すでに書いてあった（`InputTracker` クラスのJSDoc。`24-024` で書いたmouseleaveを購読せずホバーを解除しない旨と同じ事実））
    *   `A3-2214` → `js/core/InputTracker.js` `#duplicateOnMove`
    *   `A3-2238` → `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc）
    *   `A3-2241` → `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc）
    *   `A3-2291` → `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc）
    *   `A3-2541` → `js/core/InputTracker.js` `InputTracker`（クラスのJSDoc）
    *   `A3-3248` → `js/core/InputTracker.js` `removeLastLinePoint`
    *   `A3-3252` → `js/core/InputTracker.js` `finishLineDrawing`
    *   `A3-3295` → `js/core/InputTracker.js` `removeLastLinePoint`
    *   `A3-3677` → `js/core/InputTracker.js` `InputAssist`（`isPickingShape`の項目。表の移し先：`InputTracker`のクラスJSDoc。待ち受け中の押下・クリック・'cell' が項目に既にあり、外枠とハンドルが出たままであることの足し先として項目の方が適切なため）
    *   `A3-4638` → `js/core/InputTracker.js` `hasCtrlModifier`
    *   経緯：`InputTracker.js` `#unitSnapHandleOrigin`「従来どおりポインタ位置のまま変形する」→ 「ポインタ位置のまま変形する」に直した
    *   経緯：`InputTracker.js` コンストラクタの引数 `editRecorder`「既存の呼び出しは従来どおり動作する」→ 消した
    *   経緯：`InputTracker.js` コンストラクタの引数 `snapAssist`「（従来どおり動作する）」→ 消した
    *   経緯：`InputTracker.js` コンストラクタの引数 `isFillHitExcluded`「（従来どおり動作する）」→ 消した（切り替えた直後の表示の説明に置き換え）
    *   経緯：`InputTracker.js` コンストラクタの引数 `inputAssist`「省略時は従来どおり動作する（…）」→ 「省略時は次のとおり動作する（…）」
    *   経緯：`InputTracker.js` `setMode`「中断処理の共通化に伴い…（従来はクリアの後。最終状態は同一）」→ 今の順序だけを述べる文に直した
    *   経緯：`InputTracker.js` `deleteSelection`「今までどおり何もしない」→ 「何もしない」
    *   経緯：`InputTracker.js` `finishLineDrawing`「今までどおり捨てる」→ 本メソッドを通らない経路の一覧に書き直した
    *   経緯：`InputTracker.js` `removeLastLinePoint`「もともと無い」→ 「無い」
    *   経緯：`InputTracker.js` `canDeleteSelectionOrVertices`「以前の削除ボタンの式そのまま」→ 消した

### タスク2: `InputTracker` のイベント処理とドラッグの更新
*   **作業内容** :
    *   `js/core/InputTracker.js` のコメントだけを変更。要件4のコマンドの出力は空、`git diff --name-only` は `js/core/InputTracker.js`（本RESを除く）のみ、`node --test` は 4457 件全件合格。行末コメントの書き換えは無し。触れた JSDoc の `@param`・`@returns` に欠けは無い。
    *   書いた先（27行）：
    *   `06-189` → `js/core/InputTracker.js` `handleClick`（頂点の選択のモードの段落の「通知は最大2回」の文に、再描画も2回・見た目に違いなし・Ctrlありの本体は1回を足した）
    *   `06-240` → `js/core/InputTracker.js` `#applyLeftDragUpdate`
    *   `06-321` → `js/core/InputTracker.js` `handleClick`
    *   `06-326` → `js/core/InputTracker.js` `#applyRotateUpdate`
    *   `06-514` → `js/core/InputTracker.js` `#applyScaleUpdate`
    *   `06-526` → `js/core/InputTracker.js` `handleMouseMove`
    *   `06-578` → `js/core/InputTracker.js` `handleDoubleClick`
    *   `06-587` → `js/core/InputTracker.js` `handleDoubleClick`
    *   `06-622` → `js/core/InputTracker.js` `handleWheel`
    *   `06-629` → `js/core/InputTracker.js` `#resetSnapState`
    *   `06-634` → `js/core/InputTracker.js` `handleClick`
    *   `A3-077` → `js/core/InputTracker.js` `#commitMarquee`
    *   `A3-114` → `js/core/InputTracker.js` `#resolveMoveDelta`（帰結の部分だけ。「Shiftを見るのは追従のたびのイベント」は `#applyLeftDragUpdate` に既にある）
    *   `A3-118` → 書かなかった（理由：すでに書いてあった（`js/core/InputTracker.js` `#applyLeftDragUpdate`「閾値分の移動量は閾値超過時の最初の更新でまとめて反映される」））
    *   `A3-133` → `js/core/InputTracker.js` `handleMouseMove`
    *   `A3-177` → `js/core/InputTracker.js` `handleClick`（絞らない箇所の範囲を足し、理由はクラスのJSDocの既存の文を指した）
    *   `A3-1545` → `js/core/InputTracker.js` `#resetSnapState`
    *   `A3-1556` → `js/core/InputTracker.js` `#beginMoveSelection`
    *   `A3-1564` → `js/core/InputTracker.js` `handleWheel`
    *   `A3-2233` → 書かなかった（理由：`06-514`（`#applyScaleUpdate`）と `06-326`（`#applyRotateUpdate`）で同じ事実をそれぞれに書いた）
    *   `A3-2525` → `js/core/InputTracker.js` `handleClick`
    *   `A3-2526` → `js/core/InputTracker.js` `handleClick`（図形種別ごとの結果の形。`js/shapes/Ellipse.js` の分は書かなかった）
    *   `A3-2620` → `js/core/InputTracker.js` `#applyLeftDragUpdate`
    *   `A3-2744` → `js/core/InputTracker.js` `#applyLeftDragUpdate`
    *   `A3-2761` → `js/core/InputTracker.js` `handleClick`（`06-189` と同じ文に足した）
    *   `A3-4020` → `js/core/InputTracker.js` `handleMouseMove`
    *   `A3-5161` → `js/core/InputTracker.js` `handleDoubleClick`
    *   経緯：`InputTracker.js` `#resolveDrawnLineEnd`「それ以外は今までどおりroundPointToUnit」→ 「それ以外（Shiftなし、または最後の点が無い）はroundPointToUnit」
    *   経緯：`InputTracker.js` `handleMouseMove`「従来どおりカーソルに追従する」→ 「カーソルに追従する」
    *   経緯：`InputTracker.js` `handleClick`「falseのときだけ従来どおり、作成中の図形を確定登録する」→ 「falseのときだけ、作成中の図形を確定登録する」
    *   経緯：`InputTracker.js` `handleClick`「REQどおりの正しいふるまいであり、ガード処理を足さない」→ 「意図したふるまいで、ガード処理（…）は置かない」
    *   経緯：`InputTracker.js` `#onLeftDragEnd`「吸い付いていなければ従来どおり頂点を動かしただけで終わる」→ 「吸い付いていなければ頂点を動かしただけで終わる」
    *   追補：`InputTracker.js:694` `isScalingSelection`「（名前は拡大縮小の時代のまま。意味を回転へ広げた）」→ 「（メソッド名は`isScalingSelection`だが、拡大縮小と回転の両方のドラッグを含む）」

### タスク3: `VectorModel` の選択・照会・アイテムの状態・描き込む先
*   **作業内容** :
    *   `js/core/VectorModel.js` のコメントだけを変更。要件4のコマンドの出力は空、`git diff --name-only` は `js/core/VectorModel.js`（本RESを除く）のみ、`node --test` は 4457 件全件合格。行末コメントの書き換えは無し。触れた JSDoc の `@param`・`@returns` に欠けは無い。
    *   書いた先（25行）：
    *   `03-025` → `js/core/VectorModel.js` `getSelectedIds`・`isSelected`（全体を返すことは`getItems`・`getShapes`にも）
    *   `03-029` → `js/core/VectorModel.js` `setItemStates`
    *   `03-040` → `js/core/VectorModel.js` `setGroupCompound`
    *   `03-055` → `js/core/VectorModel.js` `setSelection`
    *   `03-057` → `js/core/VectorModel.js` `getInsertTargetId`
    *   `03-063` → `js/core/VectorModel.js` `setSelectionByUser`（`additive`の項目）
    *   `03-087` → `js/core/VectorModel.js` `setSelectedVertices`
    *   `63-024` → `js/core/VectorModel.js` `getEditableShapes`
    *   `A1-893` → `js/core/VectorModel.js` `setSelectedVertices`
    *   `A1-922` → `js/core/VectorModel.js` `getInsertTarget`
    *   `A2-078` → `js/core/VectorModel.js` `getVisibleShapes`
    *   `A2-084` → `js/core/VectorModel.js` `getVisibleShapes`・`getEditableShapes`・`getEditableSelectedShapes`・`hasRemovableSelection`
    *   `A2-087` → `js/core/VectorModel.js` `getShapes`・`getItems`
    *   `A2-090` → `js/core/VectorModel.js` `getEditableSelectedShapes`
    *   `A2-1026` → `js/core/VectorModel.js` `setSelection`（`getEditableSelectedShapes`にも関連する文）
    *   `A2-1055` → `js/core/VectorModel.js` `setItemStates`
    *   `A2-1057` → `js/core/VectorModel.js` `setSelectedVertices`
    *   `A2-1084` → `js/core/VectorModel.js` `setSelection`
    *   `A2-1086` → `js/core/VectorModel.js` `setSelectionByUser`
    *   `A3-2030` → `js/core/VectorModel.js` `getShapes`
    *   `A3-2031` → `js/core/VectorModel.js` `getShapes`
    *   `A3-2035` → `js/core/VectorModel.js` `getShapes`
    *   `A3-2769` → `js/core/VectorModel.js` `setItemStates`
    *   `A3-3271` → `js/core/VectorModel.js` `setInsertTarget`
    *   `A3-5056` → `js/core/VectorModel.js` `setSelection`（`keepsCollapsed`の項目）
    *   経緯：該当なし（`VectorModel.js` に直す語句は無かった）
    *   監査後の修正：`setSelectionByUser` の呼び出し元の列挙から `Esc` を `#applySelectionChange` の分から外し `cancelDraftOrClearSelection` に直した。`getShapes` の「作業データの`shapes`・書き出しの`elements`」は `DocumentSerializer`・`SpriteSerializer` を読んで実コードに合わせた（入れ子・見えている図形だけ・複合パスは1要素）。

### タスク4: `VectorModel` の図形の変更・状態の適用・作成中の図形・新しく描く図形のスタイル
*   **作業内容** :
    *   `js/core/VectorModel.js` のコメントだけを変更。要件4のコマンドの出力は空、`git diff --name-only` は `js/core/VectorModel.js`（本RESを除く）のみ、`node --test` は 4457 件全件合格。行末コメントの書き換えは無し。触れた JSDoc の `@param`・`@returns` に欠けは無い（足したのは説明の文だけ）。
    *   書いた先（28行）：
    *   `03-069` → `js/core/VectorModel.js` `#applyState`（`A2-1048` と同じ事実。1文だけ書いた）
    *   `03-074` → `js/core/VectorModel.js` `rearrangeItems`（`targetsNewGroup` の使い手を書き、`A2-1091` と同じ文にまとめた）
    *   `03-095` → `js/core/VectorModel.js` `moveShapes`（`NudgeEditor` の呼び出し元も `js/` を検索して確かめた：`InputTracker.js:1726`・`NudgeEditor.js:97` の2か所）
    *   `03-100` → `js/core/VectorModel.js` `moveShapesBy`（呼び出し元は `ShapeAlignEditor.js:94` のみ）
    *   `03-104` → `js/core/VectorModel.js` `replaceShape`（`A2-1092` と同じ文）
    *   `03-107` → `js/core/VectorModel.js` `replaceShape`（相違。実コードの事実を書いた。5章へ）
    *   `03-114` → `js/core/VectorModel.js` `replaceShapesKeepingIds`
    *   `06-595` → `js/core/VectorModel.js` `moveShapes`
    *   `A2-103` → `js/core/VectorModel.js` `deleteShapes`
    *   `A2-1040` → `js/core/VectorModel.js` `replaceShape`（表の移し先：`replaceShapesKeepingIds`。「`J` で閉じる」は `PathJoiner.js:90` の `replaceShape` で、`replaceShapesKeepingIds` の呼び出し元（`InputTracker`・`TransformInputEditor`）ではないため）
    *   `A2-1046` → `js/core/VectorModel.js` `#applyState`
    *   `A2-1048` → `js/core/VectorModel.js` `#applyState`
    *   `A2-1091` → `js/core/VectorModel.js` `rearrangeItems`
    *   `A2-1092` → `js/core/VectorModel.js` `replaceShape`
    *   `A2-1105` → `js/core/VectorModel.js` `startDraft`
    *   `A2-1107` → `js/core/VectorModel.js` `startDraft`
    *   `A2-1108` → `js/core/VectorModel.js` `updateNewShapeStyle`
    *   `A2-1109` → `js/core/VectorModel.js` `#newShapeStyle`
    *   `A2-1110` → `js/core/VectorModel.js` `#newShapeStyle`
    *   `A2-1111` → `js/core/VectorModel.js` `startDraft`（表の移し先：`updateNewShapeStyle`・`startDraft`。「当てる・当てない」の一覧は当てる側の `startDraft` に1か所だけ書いた）
    *   `A3-639` → `js/core/VectorModel.js` `commitDraft`（行のドラッグ・作るボタンが開かないことは `addShapesWithNewIds` の文の中で `rearrangeItems` として触れた）
    *   `A3-650` → `js/core/VectorModel.js` `addShapesWithNewIds`（`ItemStateRules` の JSDoc には受け継ぐ計算の文が既にあり、重ねて書かなかった）
    *   `A3-1092` → `js/core/VectorModel.js` `replaceAllShapes`
    *   `A3-1716` → `js/core/VectorModel.js` `replaceAllShapes`
    *   `A3-3536` → `js/core/VectorModel.js` `replaceAllShapes`
    *   `A3-4706` → `js/core/VectorModel.js` `replaceAllShapes`
    *   `A3-5057` → `js/core/VectorModel.js` `addShapesWithNewIds`
    *   `A3-5077` → `js/core/VectorModel.js` `addShapesWithNewIds`
    *   経緯：該当なし（`VectorModel.js` に直す語句は無かった）

### タスク5: キー入力（`KeyboardShortcuts`・`AltKeyGuard`・`FocusKeyYieldRules`）
*   **作業内容** :
    *   `js/core/KeyboardShortcuts.js`・`AltKeyGuard.js`・`FocusKeyYieldRules.js` のコメントだけを変更。要件4のコマンドの出力は空、`git diff --name-only` は上の3ファイル（本RESを除く）のみ、`node --test` は 4457 件全件合格。行末コメントの書き換えは無し。触れた JSDoc の `@param`・`@returns` に欠けは無い。`FocusKeyYieldRules.js` の先頭の責務定義は3行（本文）に収めた。呼び出し元（`FocusKeyYieldRules.js` を import するのは `InputTracker.js`・`KeyboardShortcuts.js`・`AltKeyGuard.js`、`findCancelableDragBinding` の呼び出し元は `#handleKeyDown` と `test/core/KeyboardShortcuts.test.js` のみ）は `js/` 全体の検索で確かめた。
    *   書いた先（24行）：
    *   `01-132` → 書かなかった（理由：`js/palette/UnitSnapGroup.js` が担う。5章へ）
    *   `02-836` → `js/core/KeyboardShortcuts.js` `ShortcutActions`（`duplicate`）
    *   `02-837` → `js/core/KeyboardShortcuts.js` `ShortcutActions`（`paste`）
    *   `02-838` → `js/core/KeyboardShortcuts.js` `ShortcutActions`（`paste`）
    *   `06-052` → `js/core/FocusKeyYieldRules.js` 先頭
    *   `07-027` → `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（重なり順のエントリのコメント）
    *   `07-135` → `js/core/KeyboardShortcuts.js` `findCancelableDragBinding`
    *   `07-149` → `js/core/KeyboardShortcuts.js` `findCancelableDragBinding`
    *   `07-184` → `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（手順5・6の注）
    *   `16-509` → `js/core/FocusKeyYieldRules.js` 先頭
    *   `29-006` → `js/core/AltKeyGuard.js` `AltKeyGuard`
    *   `29-009` → `js/core/AltKeyGuard.js` `AltKeyGuard`
    *   `33-020` → `js/core/FocusKeyYieldRules.js` 先頭
    *   `A1-839` → `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`
    *   `A1-892` → 書かなかった（理由：すでに書いてあった（`js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`。Shift規則がREQUIREDのキーはやり直し・同じ位置に貼り付け・フォルダの解除・10px微調整・Shift+H・Shift+Vだけと列挙済み））
    *   `A1-899` → `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`
    *   `A1-936` → `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`
    *   `A3-3010` → `js/core/KeyboardShortcuts.js` `NUDGE_STEPS`・`NUDGE_DIRECTIONS`
    *   `A3-3033` → `js/core/KeyboardShortcuts.js` `NUDGE_STEPS`
    *   `A3-4244` → `js/core/KeyboardShortcuts.js` `findCancelableDragBinding`（`07-149`・`A3-4107` と同じ文）
    *   `A3-4107` → `js/core/KeyboardShortcuts.js` `findCancelableDragBinding`（`07-149` と同じ文）
    *   `A3-4591` → 書かなかった（理由：`js/palette/ItemListPanel.js` が担う。5章へ）
    *   `A3-6139` → `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（手順2b）
    *   `A3-6168` → `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（手順2b）
    *   経緯：直す語句なし（要件3の対象外）
    *   監査指摘の修正：`KeyboardShortcuts.js` `#handleKeyDown` のJSDocに足した行（手順2bの3行・手順5の1行）の行頭の空白を周囲に揃えた（文面は変更なし）

### タスク6: キャンバスと定規の描画（`CanvasManager`・`RulerRenderer`）
*   **作業内容** :
    *   `04-057` → `js/core/CanvasManager.js` `COLOR_SCHEMES`
    *   `04-065` → `js/core/CanvasManager.js` `#getVisibleWorldBounds`
    *   `04-066` → `js/core/CanvasManager.js` `COLOR_SCHEMES`
    *   `23-008` → `js/core/RulerRenderer.js` `RulerRenderer.resize`
    *   `23-009` → `js/core/RulerRenderer.js` `RulerRenderer.render`
    *   `23-016` → `js/core/RulerRenderer.js` `RulerRenderer.#drawTicks`
    *   `23-020` → `js/core/RulerRenderer.js` `RulerRenderer.#drawTicks`
    *   `A1-838` → `js/core/RulerRenderer.js` `RulerRenderer`
    *   `A3-1602` → `js/core/CanvasManager.js` `SNAP_INDICATOR_VERTEX_FILL_COLOR`
    *   `A3-1601` → `js/core/CanvasManager.js` `CanvasManager.render`（REQ指定の行。表の移し先は保留）
    *   `A3-2121` → `js/core/CanvasManager.js` `COLOR_SCHEMES`
    *   `A3-2123` → `js/core/CanvasManager.js` `CanvasManager.render`
    *   `A3-2124` → `js/core/CanvasManager.js` `CanvasManager.render`
    *   `A3-2131` → `js/core/RulerRenderer.js` `RulerRenderer`
    *   `A3-2140` → 書かなかった（理由：すでに書いてあった（`js/core/RulerRenderer.js` `#drawTicks`。回転を足すときの見直しの注意は `23-016` の分として1か所だけ書いた））
    *   `A3-2142` → `js/core/RulerRenderer.js` `RulerRenderer`
    *   `A3-2188` → `js/core/CanvasManager.js` `CanvasManager.render`
    *   `A3-2199` → `js/core/RulerRenderer.js` `RulerRenderer`
    *   `A3-2201` → `js/core/CanvasManager.js` `COLOR_SCHEMES`
    *   `A3-5634` → `js/core/CanvasManager.js` `#drawScaleFrame`（REQ指定の行。「選択の外枠」の部分だけ。表の移し先は保留）
    *   経緯：`CanvasManager.js` `COLOR_SCHEMES`「従来の見た目と同じ値」→ 消した（`light`は「白の背景用。」）
    *   経緯：`CanvasManager.js` `render`「新しい引数（…）の省略時の値では、従来（…）と同じ見た目になる」→「outline・darkBackground・showGridの省略時は、白の背景・グリッドあり・通常描画になる。」
    *   経緯：`CanvasManager.js` `render`「命令の並びは従来と同じ」→「複合パスが無ければ図形ごとの描画だけが並ぶ」
    *   経緯：`CanvasManager.js` `render`の`state.compoundPaths`「省略時は空（従来と同じ）」→「省略時は空（複合パスの単位は作らない）」
    *   経緯：`CanvasManager.js` `render`の`state.scaleFrame`「描かない（従来と同じ）」→ 「従来と同じ」を消した
    *   (b) コメント以外の差分の行：0（2章のコマンドの出力は空）。変わったファイルは `js/core/CanvasManager.js`・`js/core/RulerRenderer.js` のみ（本RESを除く）。`node --test`：4457件合格・0件失敗。
    *   (d) 触れた関数・型の JSDoc の `@param`・`@returns` の欠けは無い（足したのは本文の文のみ）。

### タスク7: 複合パスとサムネイルの描画（`CompoundPathRenderer`・`ThumbnailRenderer`・`ThumbnailRules`）
*   **作業内容** :
    *   `js/core/CompoundPathRenderer.js`・`ThumbnailRenderer.js`・`ThumbnailRules.js` のコメントだけを変更。要件4のコマンドの出力は空、`git diff --name-only` は上の3ファイル（本RESを除く）のみ、`node --test` は全件合格（4457件、失敗0）。JSDocの `@param`・`@returns` の欠けなし。コードの後ろの行末コメントの書き換えは無い。
    *   書いた先（21行）：
    *   `04-051` → `js/core/CompoundPathRenderer.js` `drawCompoundPath`
    *   `51-009` → `js/core/ThumbnailRules.js` `computeThumbnailFit`
    *   `51-012` → `js/core/ThumbnailRules.js` `resolveThumbnailStrokeWidth`
    *   `51-014` → `js/core/ThumbnailRules.js` `buildThumbnailKey`
    *   `52-002` → `js/core/ThumbnailRenderer.js` 先頭
    *   `52-009` → `js/core/ThumbnailRenderer.js` `drawThumbnail`
    *   `52-013` → `js/core/ThumbnailRenderer.js` `drawThumbnail`
    *   `52-014` → `js/core/ThumbnailRenderer.js` `drawThumbnail`
    *   `69-036` → `js/core/CompoundPathRenderer.js` `drawCompoundPath`
    *   `70-007` → `js/core/CompoundPathRenderer.js` `drawCompoundPath`
    *   `70-010` → `js/core/CompoundPathRenderer.js` `drawCompoundPath`
    *   `70-013` → `js/core/CompoundPathRenderer.js` `drawCompoundPath`
    *   `70-015` → `js/core/CompoundPathRenderer.js` 先頭
    *   `A1-166` → `js/core/CompoundPathRenderer.js` 先頭（`70-015` と同じ事実。1文だけ書いた）
    *   `A1-945` → `js/core/ThumbnailRenderer.js` `drawThumbnail`
    *   `A1-1058` → `js/core/CompoundPathRenderer.js` 先頭（`70-015` と同じ事実。1文だけ書いた）
    *   `A2-015` → `js/core/ThumbnailRenderer.js` `drawThumbnail`（`52-013` と同じ文）
    *   `A3-4552` → `js/core/ThumbnailRenderer.js` `drawThumbnail`（`52-009` と同じ文）
    *   `A3-4553` → `js/core/ThumbnailRenderer.js` `drawThumbnail`（`52-009` と同じ文に含めた）
    *   `A3-4560` → `js/core/ThumbnailRenderer.js` `drawThumbnail`（`A2-015` と同じ文に含めた）
    *   `A3-4563` → `js/core/ThumbnailRules.js` `buildThumbnailKey`（`51-014` と同じ文）
    *   経緯：該当なし（この3ファイルに直す語句は無かった）

### タスク8: 複合パスの規則と当たり分類（`CompoundPathRules`・`PointHitRules`）
*   **作業内容** :
    *   `js/core/CompoundPathRules.js`・`PointHitRules.js` のコメントだけを変更。要件4のコマンドの出力は空、`git diff --name-only` は上の2ファイル（本RESを除く）のみ、`node --test` は全件合格（4457件、失敗0）。行末コメントの書き換えは無い。先頭の責務定義は3行以内（`CompoundPathRules` は1行足して3行、`PointHitRules` は変えず）。
    *   書いた先（22行）：
    *   `14-1152` → 書かなかった（理由：`js/edit/CompoundPathEditor.js` が担う。5章へ）
    *   `18-009` → `js/core/PointHitRules.js` `classifyPointHit`（`isSelected` の `@param`）
    *   `18-010` → `js/core/PointHitRules.js` `classifyPointHit`（表の移し先：先頭。先頭の3行に収まらないため）
    *   `18-019` → `js/core/CompoundPathRules.js` `hitTestCompoundFill`
    *   `18-020` → `js/core/PointHitRules.js` `classifyPointHit`
    *   `18-022` → `js/core/PointHitRules.js` `classifyPointHit`（表の移し先：先頭。先頭の3行に収まらないため）
    *   `18-024` → `js/core/PointHitRules.js` `classifyPointHit`
    *   `18-027` → `js/core/PointHitRules.js` `findHandleHit`
    *   `63-018` → `js/core/CompoundPathRules.js` `listCompoundPaths`
    *   `69-005` → `js/core/CompoundPathRules.js` `listCompoundPaths`
    *   `69-010` → `js/core/CompoundPathRules.js` `isInsideCompoundFill`
    *   `69-026` → `js/core/CompoundPathRules.js` `hitTestCompoundFill`
    *   `69-029` → `js/core/CompoundPathRules.js` import文の後ろの `/* */` ブロック（表の移し先：先頭。先頭の3行に収まらないため）
    *   `69-032` → `js/core/CompoundPathRules.js` import文の後ろの `/* */` ブロック（表の移し先：先頭。同上）
    *   `69-034` → `js/core/CompoundPathRules.js` import文の後ろの `/* */` ブロック（表の移し先：先頭。同上）
    *   `69-037` → `js/core/CompoundPathRules.js` `hitTestCompoundFill`（曲線が100分割の多角形であることも括弧書きで書いた）
    *   `69-039` → `js/core/CompoundPathRules.js` `listCompoundPaths`
    *   `A1-943` → `js/core/CompoundPathRules.js` `buildDrawUnits`
    *   `A1-1057` → `js/core/CompoundPathRules.js` import文の後ろの `/* */` ブロック（`69-034` と同じ事実。1文だけ書いた）
    *   `A3-056` → `js/core/PointHitRules.js` `findBodyHit`
    *   `A3-2763` → `js/core/PointHitRules.js` `classifyPointHit`
    *   `A3-5605` → `js/core/CompoundPathRules.js` 先頭
    *   経緯：`js/core/PointHitRules.js` `classifyPointHit`「省略時は空＝今までと同じ」→「省略時は空」に直した
    *   監査修正：`js/core/PointHitRules.js` の `isSelected` の `@param` と頂点のハンドルの当たりのJSDocの2行を、「〜のままだが」「〜なっても残す」をやめて今の決まりを述べる文に言い換えた

### タスク9: 外枠の拡大縮小と回転（`ScaleHandleRules`・`RotationRules`）
*   **作業内容** :
    *   `js/core/ScaleHandleRules.js`・`RotationRules.js` のコメントだけを変更。要件4のコマンドの出力は空、`git diff --name-only` は上の2ファイル（本RESを除く）のみ、`node --test` は全件合格（4457件、失敗0）。行末コメントの書き換えは無い。先頭の責務定義は両方とも3行（`ScaleHandleRules` は1行足し、`RotationRules` も1行足した）。
    *   書いた先（21行）：
    *   `42-018` → `js/core/ScaleHandleRules.js` `collectScaleFrame`
    *   `42-023` → `js/core/ScaleHandleRules.js` `computeBoundsScale`（手順5）
    *   `42-025` → `js/core/ScaleHandleRules.js` `snapAxisScale`（`previousScale` の `@param`）
    *   `42-037` → `js/core/ScaleHandleRules.js` 先頭
    *   `42-048` → `js/core/ScaleHandleRules.js` 先頭
    *   `42-050` → `js/core/ScaleHandleRules.js` `collectScaleFrame`
    *   `42-053` → `js/core/ScaleHandleRules.js` `collectScaleFrame`
    *   `43-009` → `js/core/RotationRules.js` `hitTestRotationZone`
    *   `43-030` → `js/core/RotationRules.js` 先頭
    *   `43-037` → `js/core/RotationRules.js` 先頭
    *   `43-046` → `js/core/RotationRules.js` `hitTestRotationZone`（実コードの事実で書いた。5章）
    *   `A1-882` → `js/core/ScaleHandleRules.js` `collectScaleFrame`
    *   `A1-885` → `js/core/RotationRules.js` `resolveDisplayedScaleFrame`
    *   `A1-887` → `js/core/RotationRules.js` `computeRotationAngle`
    *   `A1-1012` → `js/core/RotationRules.js` 先頭
    *   `A1-1241` → `js/core/ScaleHandleRules.js` `toScaleTransform`（型の定義を持つ側。`toRotationTransform` は同じ型参照であることだけ書いた）
    *   `A2-1061` → `js/core/ScaleHandleRules.js` `collectScaleFrame`
    *   `A3-2536` → `js/core/ScaleHandleRules.js` `computeBoundsScale`（`42-023` と同じ文に含めた）
    *   `A3-4045` → `js/core/ScaleHandleRules.js` `computeBoundsScale`
    *   `A3-4050` → `js/core/RotationRules.js` `toRotationTransform`
    *   `A3-4104` → `js/core/RotationRules.js` `hitTestRotationZone`（`43-046` と同じ文）
    *   経緯：該当なし（この2ファイルに直す語句は無かった）

### タスク10: 基準点と変形の数値入力の設定（`ReferencePointRules`・`TransformInputSettings`）
*   **作業内容** :
    *   `44-008` → `js/core/ReferencePointRules.js` `REFERENCE_POINT_AXES`
    *   `44-018` → `js/core/ReferencePointRules.js` 先頭
    *   `44-025` → `js/core/ReferencePointRules.js` 先頭
    *   `44-028` → `js/core/TransformInputSettings.js` `TransformInputSettings`
    *   `44-029` → `js/core/ReferencePointRules.js` 先頭
    *   `45-017` → `js/core/TransformInputSettings.js` 先頭
    *   `45-018` → `js/core/TransformInputSettings.js` `TransformInputSettingsSnapshot`
    *   `A1-889` → `js/core/ReferencePointRules.js` `REFERENCE_POINT`（9か所だけ・印を出さない。拡大縮小の動かない点に使わないことは `ScaleHandleRules` `computeBoundsScale` に既にあるので書かず、図形ごとの角度・基準点と鍵の保存の部分はこの2ファイルの事実でない／`TransformInputSettings` のクラスの JSDoc に既にあるので重ねなかった）
    *   `A1-1017` → `js/core/ReferencePointRules.js` 先頭（実コードの事実を書いた。5章へ）
    *   `A1-1024` → `js/core/TransformInputSettings.js` 先頭
    *   `A3-4161` → 書かなかった（理由：すでに書いてあった（`js/core/ReferencePointRules.js` `REFERENCE_POINT_AXES`。`44-008` と同じ文））
    *   `A3-4211` → 書かなかった（理由：すでに書いてあった（`js/core/TransformInputSettings.js` 先頭。`A1-1024` と同じ文））
    *   経緯：該当なし（この2ファイルに直す語句は無かった）
    *   確認：要件4の確認コマンドの出力は空。`git diff --name-only` は2ファイル（と本RES）。`node --test` は 4457 件全件合格。

### タスク11: 図形種別・ツール・入力の状態（`ShapeFactory`・`ToolRules`・`InputModes`）
*   **作業内容** :
    *   `02-770` → `js/core/ToolRules.js` 先頭（先頭の責務定義とは別のコメントブロック）
    *   `06-253` → `js/core/InputModes.js` `InputState`
    *   `06-303` → `js/core/InputModes.js` `InputState`
    *   `10-018` → `js/core/ShapeFactory.js` `SHAPE_REGISTRY`
    *   `10-021` → `js/core/ShapeFactory.js` `SHAPE_REGISTRY`
    *   `10-024` → `js/core/ShapeFactory.js` 先頭（責務定義とは別のコメントブロック。3行以内に収まらないため）
    *   `10-026` → `js/core/ShapeFactory.js` 先頭（同上。`SHAPE_REGISTRY` にあった追加の一文は先頭を指す文に置き換え）
    *   `12-655` → `js/core/ShapeFactory.js` 先頭（同上）
    *   `12-656` → `js/core/ShapeFactory.js` 先頭（同上）
    *   `12-657` → `js/core/ShapeFactory.js` 先頭（同上）
    *   `12-658` → `js/core/ShapeFactory.js` 先頭（同上）
    *   `12-660` → `js/core/ShapeFactory.js` 先頭（同上）
    *   `12-667` → `js/core/ShapeFactory.js` 先頭（同上）
    *   `12-699` → `js/core/ShapeFactory.js` 先頭（同上。実コードに `try/catch` は無いことを確認）
    *   `19-006` → `js/core/ToolRules.js` `TOOL_IDS`
    *   `19-009` → `js/core/ToolRules.js` `resolveActiveTool`
    *   `19-012` → `js/core/InputModes.js` 先頭（責務定義とは別のコメントブロック）
    *   `19-015` → `js/core/ToolRules.js` 先頭（`02-770` と同じブロック）
    *   `32-009` → `js/core/InputModes.js` `CANCELABLE_DRAG_STATES`
    *   `32-012` → `js/core/InputModes.js` `CANCELABLE_DRAG_STATES`
    *   `32-022` → `js/core/InputModes.js` 先頭（`19-012` と同じブロック）
    *   `A3-4031` → `js/core/InputModes.js` `InputState`（`06-303` と同じ文）
    *   `A3-2691` → `js/core/InputModes.js` `OperationMode`
    *   経緯：`js/core/ToolRules.js` `resolveActiveTool`「省略・偽なら従来どおり」→「省略・偽なら`mode`・`shapeType`だけで決める」に直した
    *   確認：要件4の確認コマンドの出力は空。`git diff --name-only` は3ファイル（と本RES）。`node --test` は 4457 件全件合格。

### タスク12: 表示の状態・スナップ・小さな規則（`DisplayState`・`UnitSnapSettings`・`UnitSnapRules`・`GridSpacingRules`・`ViewFitRules`・`StatusReadoutRules`）
*   **作業内容** :
    *   `20-005` → `js/core/DisplayState.js` `DisplayState.isOutline`
    *   `20-015` → `js/core/DisplayState.js` `DisplayState.setFloatWindowsVisible`
    *   `20-018` → `js/core/DisplayState.js` `DisplayState`（クラスのJSDoc）
    *   `20-019` → `js/core/DisplayState.js` `DisplayStateSnapshot`
    *   `21-012` → `js/core/GridSpacingRules.js` 先頭
    *   `25-006` → `js/core/ViewFitRules.js` `computeFitView`
    *   `26-016` → `js/core/StatusReadoutRules.js` `formatSizeReadout`
    *   `30-021` → `js/core/UnitSnapRules.js` 先頭
    *   `31-011` → `js/core/UnitSnapSettings.js` `UnitSnapSettings`
    *   `A1-840` → `js/core/DisplayState.js` `DisplayState`
    *   `A1-847` → `js/core/UnitSnapSettings.js` `UNIT_SNAP_STEPS`
    *   `A1-848` → `js/core/UnitSnapRules.js` `resolveUnitSnapStep`
    *   `A1-849` → `js/core/UnitSnapRules.js` `roundPointToUnit`
    *   `A1-850` → `js/core/UnitSnapRules.js` `roundDeltaToUnit`
    *   `A1-1023` → 書かなかった（理由：`31-011` と同じ文を `UnitSnapSettings` クラスのJSDocに書いた（`js/core/UnitSnapSettings.js` `UnitSnapSettings`））
    *   `A3-2111` → `js/core/DisplayState.js` `DisplayState`（クラスのJSDoc）
    *   `A3-2113` → `js/core/DisplayState.js` `DisplayState`（クラスのJSDoc）
    *   `A3-2549` → `js/core/UnitSnapRules.js` `roundPointFromOriginToUnit`
    *   `A3-2576` → `js/core/UnitSnapSettings.js` `UnitSnapSettings.onChange`
    *   `A3-6074` → `js/core/DisplayState.js` `DisplayState`（クラスのJSDoc）
    *   `A3-6077` → `js/core/DisplayState.js` `DisplayState.setFloatWindowsVisible`（`20-015` と同じ JSDoc に書いた）
    *   経緯：`js/core/DisplayState.js` 先頭・`DisplayStateSnapshot.floatWindowsVisible`・`#floatWindowsVisible`・`isFloatWindowsVisible`「名前は旧来のfloatWindowsのまま」→ 先頭は「この表示の名前は`floatWindows…`」に直し、ほかは消した（名前の説明はクラスのJSDocにまとめた）
    *   確認：要件4の確認コマンドの出力は空。`git diff --name-only` は対象6ファイル（と本RES）。`node --test` は 4457 件全件合格。
    *   監査後の修正：`UnitSnapRules` 先頭の使い手の列挙をやめ「点を打つ位置・移動量・拡大縮小・座標の表示」の場面で述べた（`InputTracker`・`ScaleHandleRules`・`DisplayWiring` の import を確認）。`DisplayStateSnapshot` の「項目を足すときは」の文を typedef の説明文（`@typedef` の前）へ移した。`GridSpacingRules` 先頭の使い手の列挙（共有の言い直し）を消した。

### タスク13: 履歴・ウィンドウ・カーソル位置・ドラッグ（`HistoryManager`・`WindowManager`・`CanvasCursorTracker`・`DragTracker`）
*   **作業内容** :
    *   `01-596` → `js/core/WindowManager.js` `WindowManager`（クラスのJSDoc。位置・表示状態を保存しない）
    *   `08-017` → `js/core/HistoryManager.js` `HistoryCallbacks`
    *   `08-020` → `js/core/HistoryManager.js` `HistoryManager.commitEdit`
    *   `08-025` → `js/core/HistoryManager.js` `HistoryManager.commitEdit`
    *   `09-007` → `js/core/DragTracker.js` `DragTracker`
    *   `09-009` → `js/core/DragTracker.js` `DragTracker`
    *   `11-003` → `js/core/WindowManager.js` 先頭
    *   `11-006` → `js/core/WindowManager.js` `WindowManager` のコンストラクタ
    *   `11-008` → `js/core/WindowManager.js` `WindowManager`（先頭の責務定義は3行に収めるため、対象外のものの一覧は先頭に入らずクラスのJSDocに書いた。ツールバーの上の押下がキャンバスに届かない点は書いていない）
    *   `24-003` → `js/core/CanvasCursorTracker.js` `CanvasCursorTracker`
    *   `24-018` → `js/core/CanvasCursorTracker.js` `CanvasCursorTracker`
    *   `A1-833` → `js/core/WindowManager.js` `WindowManager`（`01-596` と同じクラスのJSDoc。動かせる範囲の制限が無いことも書いた）
    *   `A1-841` → 書かなかった（理由：すでに書いてあった（`js/core/InputTracker.js` クラスのJSDoc「キャンバスのmouseleaveは購読しないため、…ホバーの強調は解除しない」））
    *   `A1-1025` → `js/core/CanvasCursorTracker.js` `CanvasCursorTracker`（先頭の責務定義は3行以内に収まるため変えず、`24-003` と同じ文をクラスのJSDocに書いた）
    *   `A3-588` → `js/core/HistoryManager.js` `HistoryManager`（記録の単位は呼び出し側が `beginEdit`/`commitEdit` で挟んで決め、記録しない操作は呼び出し側がこれらを呼ばない、という呼び出し側の決まりとして書いた。折りたたみの自動保存は書いていない）
    *   `A3-592` → `js/core/HistoryManager.js` `HistoryManager.commitEdit`
    *   `A3-3025` → `js/core/HistoryManager.js` `HistoryManager.commitEdit`
    *   `A3-3681` → `js/core/DragTracker.js` `DragTracker.#handleWindowBlur`
    *   `A3-6136` → `js/core/WindowManager.js` `WindowManager.#currentMaxZIndex`（1000000 は `index.html` の `.toolbar.is-menu-open`）
    *   経緯：`js/core/HistoryManager.js` `commitEdit`「既存の呼び出しのふるまいは変わらない」→ 消した（`groupKey` の説明を「省略時・空文字列は畳まない。渡す呼び出し元は`NudgeEditor`だけ」に直した）
    *   確認：要件4の確認コマンドの出力は空。`git diff --name-only` は対象4ファイル（と本RES）。`node --test` は 4457 件全件合格。
    *   監査後の修正：`js/core/WindowManager.js` 先頭の責務定義から「今は」を消し「（`?dev`の確認用ウィンドウ`#window-dev-panel`だけ）」にした（3行のまま）。

### タスク14: アイテムの入れ子・フォルダ・入る場所・消すもの（`ItemTreeRules`・`GroupTreeRules`・`GroupCollapseRules`・`GroupSelectionRules`・`ItemPlaceRules`・`RemovalRules`）
*   **作業内容** :
    *   `46-031` → `js/core/ItemTreeRules.js` 先頭
    *   `46-046` → `js/core/ItemTreeRules.js` 先頭
    *   `57-028` → `js/core/GroupTreeRules.js` 先頭
    *   `58-007` → `js/core/GroupSelectionRules.js` `resolveGroupCandidates`
    *   `58-010` → `js/core/GroupSelectionRules.js` `resolveSelectedGroupIds`
    *   `58-013` → `js/core/GroupSelectionRules.js` `resolveSelectedUnitIds`
    *   `58-029` → `js/core/GroupSelectionRules.js` `resolveSelectedUnitIds`
    *   `59-004` → `js/core/GroupCollapseRules.js` 先頭
    *   `59-016` → `js/core/GroupCollapseRules.js` `withoutCollapsed`
    *   `62-018` → `js/core/ItemPlaceRules.js` 先頭
    *   `62-025` → `js/core/ItemPlaceRules.js` 先頭
    *   `64-011` → `js/core/RemovalRules.js` 先頭
    *   `64-018` → `js/core/RemovalRules.js` 先頭
    *   `A1-915` → `js/core/ItemTreeRules.js` `ITEM_KIND`（入れ子の深さの制限が無いことは `A2-107` と同じ `Item` に書き、重複を避けた）
    *   `A1-917` → `js/core/GroupSelectionRules.js` `resolveGroupCandidates`
    *   `A1-1050` → `js/core/GroupTreeRules.js` 先頭（`57-028` と同じ置き場所の理由の1文にまとめた）
    *   `A2-047` → `js/core/ItemTreeRules.js` `Item`（`@typedef` を複数行のコメントにした）
    *   `A2-065` → `js/core/ItemTreeRules.js` `toItems`（素の図形を渡す呼び出し元：`VectorModel`・`SpriteSerializer` ほか）
    *   `A2-107` → `js/core/ItemTreeRules.js` `Item`
    *   `A2-1036` → `js/core/GroupSelectionRules.js` `resolveGroupCandidates`（`58-007` と同じ文）
    *   `A3-2042` → `js/core/GroupSelectionRules.js` `resolveSelectedUnitIds`（呼び出し元は `js/` 全体の検索で `GroupEditor`・`ShapeOrderEditor`・`ClipboardController`・`InsertTargetRules`・`VectorModel`・`ItemListWiring` を確認）
    *   経緯：なし。
    *   確認：要件4の確認コマンドの出力は空。`git diff --name-only` は対象6ファイル（と本RES）。`node --test` は 4457 件全件合格。

### タスク15: 表示・ロック・属性・描き込む先・その行だけの表示（`ItemStateRules`・`ItemAttributeRules`・`InsertTargetRules`・`SoloVisibilityRules`）
*   **作業内容** :
    *   `10-008` → `js/core/ItemAttributeRules.js` `labelOf`
    *   `13-604` → 書かなかった（理由：`js/palette/ItemListPanel.js` `startNameEdit` が担う。5章へ）
    *   `47-011` → `js/core/ItemAttributeRules.js` `resolveItems`
    *   `47-032` → `js/core/ItemAttributeRules.js` `applyItemRename`
    *   `47-042` → `js/core/ItemStateRules.js` `listItemStates`（表の移し先：`js/core/ItemStateRules.js` 先頭。効く先は置き場所の理由と同じ文にまとめ、先頭に収まらないため `listItemStates` の JSDoc へ。`ItemAttributeRules.js` 先頭には値の意味を持たないことを書いた）
    *   `47-044` → `js/core/ItemAttributeRules.js` 先頭
    *   `54-009` → `js/core/InsertTargetRules.js` `resolveNextInsertTarget`
    *   `54-023` → `js/core/InsertTargetRules.js` 先頭
    *   `63-004` → `js/core/ItemStateRules.js` `listEditableShapes`
    *   `63-015` → `js/core/ItemStateRules.js` 先頭
    *   `63-021` → `js/core/ItemStateRules.js` `listItemStates`（表の移し先：`js/core/ItemStateRules.js` 先頭。先頭の3行に収まらないため）
    *   `64-016` → `js/core/InsertTargetRules.js` `resolveDuplicatePlace`（呼び出し元は `js/` 全体の検索で `ClipboardController` の `duplicate`・`duplicateInPlaceWithinEdit` を確認）
    *   `65-016` → `js/core/SoloVisibilityRules.js` 先頭
    *   `65-019` → `js/core/SoloVisibilityRules.js` `resolveSoloToggle`（表の移し先：`js/core/SoloVisibilityRules.js` 先頭。先頭の3行に収まらないため）
    *   `65-021` → `js/core/SoloVisibilityRules.js` `resolveSoloToggle`
    *   `65-026` → `js/core/SoloVisibilityRules.js` `resolveSoloToggle`（`65-021` と同じ箇所）
    *   `A1-927` → `js/core/InsertTargetRules.js` `resolveNextInsertTarget`
    *   `A1-928` → `js/core/ItemStateRules.js` `resolveLockToggle`
    *   `A2-068` → `js/core/ItemAttributeRules.js` `resolveItems`
    *   `A2-091` → `js/core/InsertTargetRules.js` `resolveNextInsertTarget`
    *   `A2-1082` → `js/core/InsertTargetRules.js` `resolveNextInsertTarget`（`54-009` と同じ文）
    *   `A3-4693` → `js/core/InsertTargetRules.js` `resolveNextInsertTarget`
    *   `A3-4695` → `js/core/InsertTargetRules.js` `resolveNextInsertTarget`
    *   経緯：なし。
    *   確認：要件4の確認コマンドの出力は空。`git diff --name-only` は対象4ファイル（と本RES）。`node --test` は 4457 件全件合格。
    *   監査後の修正：`resolveSoloToggle` の JSDoc の「何も変わらないのは…ときだけ」を、changes が空になる2条件（覚えている表示が使えて戻すものが無い／使えず隠れた行が無い）の形に直した。

### タスク16: 図形の一覧の行の操作と並び（`ItemListRules`・`ItemRowRules`）
*   **作業内容** :
    *   `48-013` → `js/core/ItemListRules.js` `ROW_PRESS_ACTION`
    *   `48-015` → `js/core/ItemListRules.js` `isListLocked`
    *   `48-022` → `js/core/ItemListRules.js` `ROW_HOVER_ACTION`
    *   `48-026` → `js/core/ItemListRules.js` `canStartNameEdit`
    *   `48-042` → `js/core/ItemListRules.js` `canStartRowDrag`
    *   `48-051` → `js/core/ItemListRules.js` `shouldSelectPressedRow`
    *   `48-061` → `js/core/ItemListRules.js` `isListLocked`（表の移し先：`resolveStateIconAction`。「ロック中」とアイテムの`locked`の区別は `63-025` と同じ事実のため `isListLocked` の1か所に書いた）
    *   `48-072` → `js/core/ItemListRules.js` 先頭
    *   `61-007` → `js/core/ItemRowRules.js` `buildItemRows`
    *   `61-012` → `js/core/ItemRowRules.js` `resolveRowIndent`
    *   `61-030` → `js/core/ItemRowRules.js` `ItemRow`
    *   `61-037` → `js/core/ItemListRules.js` `resolveRowHover`
    *   `61-039` → `js/core/ItemRowRules.js` `buildItemRows`（表の移し先：先頭。先頭の責務定義は3行以内のため、読むものの文は `buildItemRows` の JSDoc に書いた）
    *   `61-044` → `js/core/ItemRowRules.js` `buildItemRows`（表の移し先：先頭。同上）
    *   `61-047` → `js/core/ItemRowRules.js` 先頭
    *   `63-025` → `js/core/ItemListRules.js` `isListLocked`
    *   `A3-031` → `js/core/ItemListRules.js` `isListLocked`
    *   `A3-2757` → `js/core/ItemListRules.js` `resolveRowPressAction`
    *   `A3-4581` → `js/core/ItemListRules.js` `ROW_HOVER_ACTION`（表の移し先：`resolveRowHover`。`48-022` と同じ事実のため1か所）
    *   `A3-4625` → `js/core/ItemListRules.js` `canStartNameEdit`（`48-026` と同じ文）
    *   `A3-4627` → `js/core/ItemListRules.js` `resolveRowPressAction`
    *   `A3-4634` → `js/core/ItemListRules.js` `resolveRowPressAction`
    *   `A3-5009` → `js/core/ItemRowRules.js` `resolveRowIndent`
    *   経緯：なし。
    *   確認：要件4の確認コマンドの出力は空。`git diff --name-only` は対象2ファイル（と本RES）。`node --test` は 4457 件全件合格。

### タスク17: 一覧のドラッグと選択・メニュー・右のパネルの列（`ListDragRules`・`ListSelectionRules`・`MenuBarRules`・`MenuItemRules`・`SidePanelLayoutRules`）
*   **作業内容** :
    *   書き方の決定（`A1-1063`・`A1-1065`・`71-020`・`73-010`・`74-013`）：`core/`に置く理由は `SidePanelLayoutRules.js` の先頭に1回だけ全文を書き、`MenuBarRules.js`・`MenuItemRules.js` の先頭は「`SidePanelLayoutRules`の先頭と同じ」と短く参照する（同じ理由を3か所に重ねない）。`MenuItemRules` の先頭にだけ、対応表を import しないこと（`A1-1067`）を足した。ロックを1か所にする理由は `isCanvasManageLocked` に既にある。
    *   `49-008` → `js/core/ListSelectionRules.js` `resolveListClickSelection`
    *   `49-019` → `js/core/ListSelectionRules.js` `resolveRowClickSelection`
    *   `49-020` → `js/core/ListSelectionRules.js` `resolveRowClickSelection`
    *   `55-009` → `js/core/ListDragRules.js` `resolveDropPlace`
    *   `55-010` → `js/core/ListDragRules.js` `resolveDropPlace`
    *   `55-023` → `js/core/ListDragRules.js` 先頭
    *   `71-015` → `js/core/SidePanelLayoutRules.js` `resolveSplitterDrag`
    *   `71-020` → `js/core/SidePanelLayoutRules.js` 先頭
    *   `73-010` → `js/core/MenuBarRules.js` 先頭（`SidePanelLayoutRules`の先頭と同じ、と参照）
    *   `74-013` → `js/core/MenuItemRules.js` 先頭（同上。ロックを1か所にする理由は `isCanvasManageLocked` に既にある）
    *   `A1-925` → `js/core/ListDragRules.js` `resolveDropPlace`
    *   `A1-961` → `js/core/MenuItemRules.js` `MENU_DEFINITIONS`
    *   `A1-1063` → `js/core/SidePanelLayoutRules.js` 先頭
    *   `A1-1065` → `js/core/MenuBarRules.js` 先頭・`js/core/MenuItemRules.js` 先頭（参照の1文。理由の全文は `SidePanelLayoutRules` 先頭）
    *   `A1-1067` → `js/core/MenuItemRules.js` 先頭（資料の「`KeyboardShortcuts.menu.test.js`」は実コードでは `test/core/MenuItemRules.test.js` が突き合わせるため、そちらを書いた。5章）
    *   `A3-4653` → `js/core/ListDragRules.js` `SCROLL_END_TOLERANCE`
    *   `A3-6049` → `js/core/SidePanelLayoutRules.js` `resolvePanelMinHeight`
    *   `A3-6151` → `js/core/MenuItemRules.js` `MENU_DEFINITIONS`
    *   `A3-6176` → `js/core/MenuItemRules.js` `resolveMenuItemStates`
    *   `A3-6177` → `js/core/MenuItemRules.js` `resolveMenuItemStates`
    *   `A3-6178` → `js/core/MenuItemRules.js` `resolveMenuItemStates`
    *   経緯：監査の指摘3件を直した。`MenuItemRules.js` 先頭の使い手を実際のimport（`wiring/MenuBarWiring`・`main.js`の`isCanvasManageLocked`）に合わせ、`palette/MenuBar`は型の形を揃えるだけと書いた。`SidePanelLayoutRules.js` 先頭の「置き場所が無い」を「判定・計算は`core/`に置き、`main.js`・`wiring/`が呼ぶ」に弱めた。`MenuBarRules.js` 先頭の括弧の言い直しを外し参照だけにした。
    *   確認：要件4の確認コマンドの出力は空。`git diff --name-only` は対象5ファイル（と本RES）。`node --test` は 4457 件全件合格。

### タスク18: カーソル・押下の判定・選択・微調整・移動の向き（`CursorShapeRules`・`PressActionRules`・`SelectionRules`・`NudgeTargetRules`・`MoveDirectionRules`）
*   **作業内容** :
    *   書き方の決定：`PressActionRules.js` の先頭は既に4行あり3行以内に収まらないため、`34-049` は先頭ではなく `resolvePressAction` の JSDoc に書いた（`34-051` も同じ所）。`SelectionRules.js`・`NudgeTargetRules.js` の先頭は3行に収まったので先頭に書いた。`CursorShapeRules.js` の `35-044` は `resolveCursorShape` の JSDoc に書いた。
    *   監査後の修正：(1) `35-044` を `resolveCursorShape` に追記。(2) `A1-843` の「Shiftでの正方形・正円は無い」を `InputTracker` `#resolveDrawnLineEnd` に追記。(3) `PressActionRules.js` の先頭の責務定義を4行から3行に詰めた（4・5行目を1行に統合）。(4) `SelectionRules.js` の「フォルダを選ぶのは一覧の行の押下だけ」を「フォルダは一覧側で選ぶ」に弱めた。(5) `CursorShapeRules.js` の「操作モードの分岐だけで決める」を削除。
    *   `27-021` → `js/core/SelectionRules.js` 先頭（使い手は実際のimportに合わせ、`InputTracker`・`main.js`・`ListSelectionRules`の3つを書いた。資料は前2つだけ）
    *   `34-049` → `js/core/PressActionRules.js` `resolvePressAction`（表の移し先：先頭。先頭が3行に収まらないため）
    *   `34-051` → `js/core/PressActionRules.js` `resolvePressAction`
    *   `35-024` → `js/core/CursorShapeRules.js` `resolveCursorShape`
    *   `35-026` → `js/core/CursorShapeRules.js` `resolveCursorShape`
    *   `35-035` → `js/core/CursorShapeRules.js` `CursorShapeInput`（typedef）（「`main.js`の生成順の制約と食い違う」は、実コードの制約（`InputTracker`の生成時に`#updateCursor`が`isPickingShape()`を呼ぶ。`main.js:177`）とは別の話なので書かず、「呼ばれない場面でも評価が起きる（副作用のない照会）」だけ書いた）
    *   `35-042` → `js/core/CursorShapeRules.js` `resolveCursorShape`
    *   `35-044` → `js/core/CursorShapeRules.js` `resolveCursorShape`（置き場所の理由「`node --test`で確かめるため、`InputTracker`だけが使う状態のない規則として`core/`に置く」を1文で書いた。使い手は`js/`の検索で`InputTracker.js:14`のimportと`InputTracker.js:2178`付近の呼び出しだけ）
    *   `41-015` → `js/core/NudgeTargetRules.js` 先頭（資料の「`main.js`は判定を持たず、`InputTracker`は矢印キーの経路に関わらない」は書かなかった。使い手は`NudgeEditor`・`PositionInputEditor`・`TransformInputEditor`と`VertexTargetRules`で、`edit/`の呼び出し元が`getMode`の戻り値をそのまま渡すことだけ書いた）
    *   `A1-827` → `js/core/SelectionRules.js` `resolveMarqueeSelection`
    *   `A1-842` → `js/core/SelectionRules.js` `resolveClickSelection`
    *   `A1-843` → 表の移し先：`js/core/PressActionRules.js` `resolvePressAction`（「選択集合外の押してそのままのドラッグ」「Alt+ドラッグは押した時点のAltで決まる」）。実際に書いた先：`js/core/InputTracker.js` `#resolveDrawnLineEnd`（「作成のドラッグでShiftを読むのは線を引いている途中の向きの限定だけで、Shiftで矩形・楕円を正方形・正円にすることは無い」。`js/`を`shiftKey`で検索して確認）。「ドラッグの途中でのAltの切り替え」は押した時点で決まる形で`resolvePressAction`に書いた
    *   `A1-894` → `js/core/MoveDirectionRules.js` `constrainMoveDirection`
    *   `A1-898` → `js/core/SelectionRules.js` `resolveVertexMarqueeSelection`
    *   `A3-093` → `js/core/CursorShapeRules.js` `resolveCursorShape`（`35-042`と同じ文）
    *   `A3-3026` → `js/core/NudgeTargetRules.js` `buildNudgeGroupKey`
    *   `A3-5034` → `js/core/SelectionRules.js` `resolveUserClickSelection`
    *   経緯：`CursorShapeRules.js` `CursorShapeInput`の`scaleHandle`「（省いたときは従来と同じ結果）」→ 「（(3b)の分岐に入らない）」に直した。同`rotationCorner`「（省いたときは従来と同じ結果）」→ 「（(3c)の分岐に入らない）」。同`resolveCursorShape`(3)「（将来のモード追加時の既定値）」→ 「（図形作成・キャンバス移動のモードは(1)(2)で返り、ここへ来るのは上の分岐に無いモードの値）」。
    *   経緯：`PressActionRules.js` `resolvePressAction`「これまでと同じ結果・同じisSelectedの呼び出しになる（以下の順のうち回転の範囲を除く）」→ 「その行を飛ばして本体・空白の判定へ進む」。
    *   経緯：`SelectionRules.js` `resolveClickSelection`「従来の`InputTracker`の呼び出し（…）と1対1で一致する」→ `additive`が偽のときの今の結果（`set`・`clear`・`null`）を直接書いた。`resolveMarqueeSelection`「従来の`setSelection(ids)`と同じ」→ 「`set`で空になる」。
    *   経緯の判定（追加指示）：`CursorShapeRules.js` (3a)「優先順は変わらない」は、前後を比べる言い方にも読めるため「'grabbing'・'grab'が先に判定される」に直した。(3b)「ツールごとにカーソルを変えない約束は変わらない」も同様に「(3b)でもツールごとにカーソルを変えない」に直した。
    *   確認：要件4の確認コマンドの出力は空。`git diff --name-only` は対象5ファイル（と本RES）。`node --test` は 4457 件全件合格。

### タスク19: 頂点の編集の規則とスプライトの収め方（`VertexHandleRules`・`VertexEditRules`・`VertexTargetRules`・`VertexDragRules`・`SpriteFitRules`）
*   **作業内容** :
    *   書き方の決定：`SpriteFitRules`・`VertexHandleRules`・`VertexTargetRules`・`VertexDragRules`は先頭が3行以内に収まったので先頭に書いた。`VertexEditRules`の先頭は`66-008`を3行目に足して収め、`66-011`（置き場所の理由）は3行に収まらないため`resolveDoubleClickInsertTarget`のJSDocに書いた。使い手は`js/`の検索で確認した（`computeSpriteFitTransform`は`ThumbnailRules`・`ToolIconWiring`、`collectVertexHandles`は`main.js`、`computeVertexHandlesBounds`は`PositionInputEditor`、`collectVertexTargets`は`PathCornerEditor`・`PathVertexEditor`・`PathSplitEditor`）。
    *   `37-008` → `js/core/SpriteFitRules.js` `computeSpriteFitTransform`
    *   `37-012` → `js/core/SpriteFitRules.js` 先頭
    *   `37-014` → `js/core/SpriteFitRules.js` `computeSpriteFitTransform`
    *   `38-014` → `js/core/VertexHandleRules.js` `collectVertexHandlesInRect`
    *   `38-015` → `js/core/VertexHandleRules.js` `collectVertexHandlesInRect`（表どおり。`collectVertexHandles`とは集める条件と戻り値の形が違うため走査を共有しない、を書いた。`computeVertexHandlesBounds`のJSDocにある同趣旨の文は`38-023`の分で、足していた括弧書きは重なるので消した）
    *   `38-031` → `js/core/VertexHandleRules.js` `collectVertexHandles`
    *   `38-032` → `js/core/VertexHandleRules.js` `computeVertexHandlesBounds`
    *   `38-034` → `js/core/VertexHandleRules.js` 先頭
    *   `38-038` → `js/core/VertexHandleRules.js` `isVertexHandle`
    *   `66-008` → `js/core/VertexEditRules.js` 先頭
    *   `66-011` → `js/core/VertexEditRules.js` `resolveDoubleClickInsertTarget`（表の移し先：先頭。先頭が3行に収まらないため）
    *   `67-009` → `js/core/VertexTargetRules.js` `collectVertexTargets`
    *   `67-010` → `js/core/VertexTargetRules.js` 先頭
    *   `68-012` → `js/core/VertexDragRules.js` 先頭
    *   `A1-854` → `js/core/VertexEditRules.js` `resolveDeleteRoute`
    *   `A1-938` → `js/core/VertexEditRules.js` `resolveDoubleClickInsertTarget`（点を足した直後のカーソルの形の再評価が無い・修飾キーでダブルクリックのふるまいを変えることが無い）と`resolveDeleteRoute`（頂点の選択での切り取りが無い）
    *   `A1-1032` → `js/core/VertexDragRules.js` 先頭（`68-012`と同じ文）
    *   `A3-122` → 書かなかった（理由：すでに書いてあった（`js/core/VertexDragRules.js` `buildVertexDragUpdates`））
    *   経緯の直し：なし。
    *   監査後の修正：(1) `38-015`を`collectVertexHandlesInRect`のJSDocに書いた（両関数の実コードで、表示は`VERTEX`のとき選択中の図形すべてを図形ごとのハンドル配列で返し、範囲は矩形に入る頂点の組だけを返す、と確認）。`computeVertexHandlesBounds`の括弧書きは消した。(2) `A1-938`の3つ目（頂点の選択での切り取り）を`resolveDeleteRoute`に書いた。実コードで確認：`ClipboardController.cut()`は`InputTracker.deleteSelection()`を呼び、これは`canDeleteSelection()`（選択モードだけ受理。`InputTracker.js`）が偽なら何もしないため、頂点の選択では頂点も図形も切り取らずクリップボードも変えない（`main.js`の切り取り注入のコメントとも一致。食い違いなし）。(3) `resolveDeleteRoute`の「`main.js`は操作モードを判定しない」は誤り（`main.js`は`getMode()`を複数箇所で使う）だったため、削除の判定に限った言い方に直した。
    *   確認：要件4の確認コマンドの出力は空。`git diff --name-only`は対象5ファイル（と本RES）。`node --test`は 4457 件全件合格。

### タスク20: 突き合わせ（固定タスク）
*   **作業内容** :
    *   抽出コマンドの結果は412行。REQ指定の4行（表では保留で抽出に出ない）を足して416の番号（重複なし）。スクリプト（node。スクラッチの場所に置きリポジトリには残さない）で、4章の「`番号` →」の形を数えた。
    *   結果の数：対象の番号 416／1回ずつ出た 416／不足 0／重複 0／対象外の番号 0。
    *   計画のコミット `8338bbe` を基準にした `git diff -U0 8338bbe -- js/core` のコメント以外の差分の行は 0（出力が空）。`git diff --name-only 8338bbe` は `js/core/` のファイル56個と本RESだけ（変わった `js/core/` のファイルは56個）。
    *   `node --test`：4457 件中 4457 件合格（失敗 0）。
    *   漏れ・重複・コメント以外の差分・範囲外の変更：なし。資料（`PROJECT_ARCHITECTURE.md`）は変えていない。`js/` は変えていない。

## 5. 懸念事項・要確認ポイント
* タスク8：`14-1152`（`js/edit/CompoundPathEditor.js` が担う）。`js/core/CompoundPathRules.js` に書く分は無い（ロック中かの判定は呼び出し側）。
* 表で `相違` の印がある対象の行は3行（`03-107`・`43-046`・`A1-1017`）。実コードの事実を書き、担当タスクでここに「表の番号・資料の記述・実コードの事実（`ファイル:行`）」を挙げる。
* 移し先の主が `js/core/` の外の対象の行は4行（`01-132`・`13-604`・`14-1152`・`A3-4591`）。`js/core/` に書く分が無ければ、担当タスクでここに「表の番号・担うファイル・理由」を挙げる（後のサブフェイズへの申し送り）。
* `js/core/` の中で対象の行が無く、経緯の語句も見つからなかったファイル（`GroupCommandRules.js`・`ListScrollRules.js`・`RulerTickRules.js`・`ViewTransform.js`）は、どのタスクでも変えない。
* タスク1：`06-338` と `A2-1063` は同じ事実（控えを保存・履歴・`VectorModel` に持たせない）の別の移し先（`getRotationDragView` と `#rotateDrag`）。重複を避けるため前者は照会の側の1文だけ、後者に回した角度が図形に残らないことまで書いた。
* タスク1：`A3-553` は「閾値以内で離したときは図形を変えず記録もしない」のみ書いた。押した位置が外枠の外（回転の範囲）のとき、離した後の click は抑止されず通常の選択処理になる（`handleClick`）。この click の挙動は資料の記述の範囲外なので書いていない。目視確認推奨。
* タスク1：`A3-134` の「選択モード以外から待ち受けを始めるときは `setMode` がカーソルを再評価する」は `main.js` の `ensureSelectMode` 経由の事実（`main.js:454-459`）で、`InputTracker` の側からは `setMode` が `#updateCursor` を呼ぶことで確かめた。
* タスク2：`A3-2526` の `Ellipse` の分（円・弧は中心と半径から頂点が作られる）は `handleClick` に結果の形として書いたのみで、`js/shapes/Ellipse.js` 側のコメントは扱わない。「単位の倍数になる」は吸い付かず、スナップが有効でCtrlを押さないときの話として条件を付けて書いた。
* タスク2：`06-587` の「単体テストが無い」は今の状態を述べる文なので、将来 `InputTracker` の単体テストを足したら `handleDoubleClick` の該当の文を直すこと。
* タスク2：`06-321` の「回転の範囲で押して閾値以内で離した場合」は、`handleClick` に回転の分岐が無く `#isEditOpen` が `#onLeftDragStart`（閾値超過時）でしか立たないことから書いた（`#finishLeftDrag` の `commitEdit` は `#isEditOpen` が真のときだけ）。
* タスク2：`A3-5161` の「補助が点を足すときにその図形だけを選ぶ」は `js/edit/PathVertexEditor.js` の `insertAt`（`replaceShape(…, { select: true })`）の事実。`handleDoubleClick` の説明が `PathVertexEditor` の手順に依存するので、`select: true` を外すときはこの文も直すこと。
* タスク3：`A2-1026` の本文は変えられない図形を選べる事実で、移し先は表どおり `setSelection` に書いた。`getEditableSelectedShapes` 側の「選ばれている図形のうち変えられないものは対象にならない」（`A2-090`）とは別の文で、同じ事実は2か所に書いていない。
* タスク3：`A2-1086` の呼び出し元の列挙（`InputTracker` の `#applySelectionChange`（クリック・範囲選択・`Ctrl`+クリック）・`cancelDraftOrClearSelection`（`Esc`。`InputTracker.js:792`）・`ItemListWiring` の行のクリック・ドラッグ開始時）は、`setSelectionByUser` の JSDoc に書いた。呼び出し元が増えたらこの文を直すこと。`03-055`・`A2-1084` の選択を空にする経路（`setMode`・取り消し/やり直し・`Ctrl`+`I`・`Ctrl`+`A`）も同様。`setMode` の選択解除は `InputTracker.js` の `this.model.clearSelection()`（`clearSelection` は描き込む先を残す）。
* タスク3：`A3-2030` の「作業データの `shapes`・書き出しの `elements`」の対応は資料の記述どおり `getShapes` に書いた（監査後に確認済み：作業データの`shapes`はフォルダの入れ子を持つ（`js/io/DocumentSerializer.js:196`）、書き出しの`elements`は見えている図形だけを深さ優先・前順で並べ、効いている複合パスは1要素（`js/io/SpriteSerializer.js:348-358`）。資料の記述「同じ」は食い違うので、`getShapes` の文を「並び順の向きが同じ」の形に直した）。`03-057` の「テストが確かめている値」は表の要旨どおりで、テストの個数は書いていない。
* タスク4：`03-107`（相違）。資料の記述：区間の切り替えで途中の通知の頂点の選択のハンドル名が合わなくても、`#pruneSelectedVertices` は「選択集合に無い図形の組だけ」を落とすので例外・残る誤表示は無い。実コードの事実：`VectorModel.js` の `#pruneSelectedVertices` は選択集合に無い図形の組に加え、変えられない図形（`collectEditableIds` に無いもの）の組も落とす。ハンドル名の合否は見ない。`replaceShape` の JSDoc には実コードの事実を書いた（「残る誤表示は無い」は書かず、例外が起きないことだけ）。
* タスク4：`A2-1040` は表の移し先（`replaceShapesKeepingIds`）ではなく `replaceShape` に書いた（`J` は `PathJoiner.js:90` が `replaceShape` を `keepId` 付き・`select` 既定の真で呼ぶため）。「選んでいるフォルダも折りたたみも残る」は、選択が変わらない（元がその1図形だけの選択）ときに限る。他の選択状態からの `J` では選択が変わるので当てはまらない。目視確認推奨。
* タスク4：`A3-3536` の「角のチェックボックスは押せない表示に戻る」は `OptionBarCornerGroup.js` の表示（押せない）と頂点の選択が空になることからの説明で、`replaceAllShapes` 直後の画面での実機確認はしていない。目視確認推奨。
* タスク4：`A3-4706` の文は「同じ図形インスタンスが渡されると前のidが現在のidになる」という資料の記述をそのまま写した。`resolveItems` が入れ子を作り直す点との関係はコードで追い切っていない。将来 `#applyState` の前の並びの求め方を変えるときはこの文を見直すこと。
* タスク4：`A3-5077` の「一覧のフォルダの行に見えない行の印が出る」は `ItemRowRules.js`・`ItemListPanel.js` に「見えない行」の語があることまでの確認。
* タスク4：`03-095`・`03-074` の呼び出し元は `js/` 全体を検索して確かめた（`moveShapes(`：`InputTracker.js:1726`・`NudgeEditor.js:97`、`moveShapesBy(`：`ShapeAlignEditor.js:94`、`targetsNewGroup`：`GroupEditor.js:143`、`updateNewShapeStyle(`：`ShapeStyleEditor.js` のみ）。呼び出し元が増えたら該当の JSDoc の列挙を直すこと。
* タスク5：`A1-892` の「オプションバーの出し分けと折りたたみは無い」はキーの話ではないので書いていない（`SHORTCUT_BINDINGS` の担当外）。`A1-839` の「Ctrl+0は表示倍率を100%へ戻す」は `main.js` `resetViewToCenter`（倍率1.0・原点をキャンバス中央）で確かめ、その形で書いた。
* タスク5：`01-132`（スナップにキーは割り当てない）は `js/palette/UnitSnapGroup.js` が担う。`js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS` に割り当てないキーを足す必要は無いと判断し書かなかった。`A3-4591`（名前の編集欄は `isTextInputElement` が真になるため編集中は `KeyboardShortcuts`・スペースパンが働かない）は `js/palette/ItemListPanel.js` `startNameEdit` が担い、`js/core/` には書く分が無かった。
* タスク5：`A3-6139`・`A3-6168` は `#handleKeyDown` の手順2b の JSDoc に書いた。`A3-6139` の「`cancelDraftOrClearSelection` まで届かない」は、手順2b がメニューを閉じるだけで `actions.cancel` を呼ばないことを述べる形にした（`cancel` の実体 `InputTracker.cancelDraftOrClearSelection` へ届かない）。ブラウザ依存の `A3-6168` はテストプレイで確かめる事柄。
* タスク6：`A3-5634`（資料と実コードの食い違い）。資料の記述：選択の外枠は図形ごとの太さを使う。実コードの事実：選択の外枠の位置は `main.js:240` で `shapeExtentReader.getSelectedGeometryBounds()`（`js/edit/ShapeExtentReader.js:47`。`SpriteSerializer.computeShapesGeometryBounds`＝線を含まない外枠）から求めて渡され、`CanvasManager` の `#drawScaleFrame` は渡された `bounds`・`corners` をそのまま描く。そのため `#drawScaleFrame` には「線の太さを足し引きしない・線を含むかどうかは渡す側が決める・`main.js` は線を含まない外枠を渡す」と書いた。「⛶の外枠」の部分は書いていない（後のサブフェイズ）。
* タスク6：`A3-1601` は `render` の JSDoc に既知の制約として書いた（`VertexDragRules` 側には書いていない）。`A3-2140` は `23-016` と同じ事実（回転を足す場合に見直す）のため `#drawTicks` に1か所だけ書き、`CanvasManager` の `#getVisibleWorldBounds` と相互に言及した。`#drawTicks` の文は `#getVisibleWorldBounds` の名前を挙げているので、その関数名を変えるときは直すこと。
* タスク7：`A1-945` は資料の「存在しないもの」の記述（中の図形の行のサムネイルを複合パスの色で描くこと・フォルダの行のサムネイル・複合パス専用のホバーの強調は無い）を `drawThumbnail` の JSDoc に「図形1つの `draw` だけを呼ぶので複合パスの中の図形も図形自身のスタイルで描く」と書いた。フォルダの行に描かないのは呼び出し元（`js/wiring/ItemListWiring.js` `#drawVisibleThumbnails`）が図形の行だけを渡すためで、`ThumbnailRenderer` 側には書いていない。
* タスク7：`CompoundPathRenderer` の先頭の責務定義は3行（本文3行）に収めた。`CompoundPathRenderer` の `node --test` の理由の文は `test/core/CompoundPathRenderer.test.js` が実在することを確かめた。`drawCompoundPath` の JSDoc が長くなったので、書き出し側（`js/io/CodeExporter.js` の `DRAW_SOURCE`）の命令の順を変えるときはここも見直すこと。
* タスク9：`43-046`（相違）。資料の記述：水平・垂直な直線では「上端・左端は`nw`、下端・右端は`se`。高さ0の外枠では左端`nw`・右端`ne`」（「右端は`se`」と「右端`ne`」が両立しない）。実コードの事実：`js/core/RotationRules.js` `hitTestRotationZone` は`collectFrameCorners`（`js/core/ScaleHandleRules.js`）の並び`nw`・`ne`・`se`・`sw`を`distance < bestDistance`で見るので同じ距離は並びの先。幅0（垂直な線）は上端`nw`・下端`se`、高さ0（水平な線）は左端`nw`・右端`ne`。この形で書いた。`A3-4104` も同じ文。
* タスク9：`A1-1241` の型の定義は`shapes/ShapeGeometry`にあり、`js/core/` の外なので、型を参照で使う側のうち`toScaleTransform`に理由を書き、`toRotationTransform` は同じ参照であることだけ書いた。`42-018` の呼び出し元は`js/main.js`・`js/core/InputTracker.js`（`getSelectedGeometryBounds`の結果を渡す）。
* タスク10：`A1-1017`（相違）。資料の記述：`ReferencePointRules` を `core/` に置く理由は「規則は操作モード（`OperationMode`）と図形種別（`SHAPE_TYPES`）の知識を要し、`edit/` は操作モードを知らない…」（`PROJECT_ARCHITECTURE.md:378`。ほかの規則の理由の文型で、基準点の規則には当てはまらない）。実コードの事実：`js/core/ReferencePointRules.js` は操作モード・図形種別を知らず `bounds` と基準点の名前だけを受ける。使うのは `js/core/RotationRules.js:176`（`InputTracker` の回転のドラッグの中心）と `js/edit/PositionInputEditor.js:88`・`js/edit/TransformInputEditor.js:95` ほか。この形で先頭に書いた。
* タスク10：`ReferencePointRules` 先頭の「呼び出し元」は `RotationRules`・`edit/` の2つの入力の部品（`js/` 全体の検索で確認）。呼び出し元が増えたら先頭の理由の文を直すこと。
* タスク12：`A3-6074`・`A3-6077` の理由のうち「`?dev` のフロートウィンドウが含まれる」は `DisplayState` の先頭の責務定義で述べているので重ねていない。`setFloatWindowsVisible` の呼び出し元は `js/` に無い（`test/core/DisplayState.test.js` のみ）。キー `Tab`・メニュー「パネルを隠す」が `toggleFloatWindows` を呼ぶことを `setFloatWindowsVisible` の JSDoc に書いたので、呼び出し元の経路を変えるときは直すこと。`A1-850` の「`curve` が作られない」は、曲線のツールが `js/core/ShapeFactory.js:61` で `Path` を作ることで確かめた。`A1-1023` の `UnitSnapSettings` 先頭の責務定義は3行に収まらないためクラスのJSDocに書いた。
* タスク12（後のサブフェイズへの申し送り）：`js/main.js:88`・`js/main.js:1090`・`js/wiring/DisplayWiring.js:91`・`js/wiring/DisplayWiring.js:174` に「名前は旧来のfloatWindowsのまま」という経緯の言い方が残っている（`js/core/` の外のため未修正。`DisplayState.js` 側は今の名前の説明に直した）。
* タスク13：`A1-841` は `InputTracker` のクラスのJSDocに同じ事実があるので `CanvasCursorTracker` には重ねていない。`A3-588` の記録しない操作の一覧は `HistoryManager` が操作の種類を知っているようには書かず、呼び出し側が `beginEdit`/`commitEdit` を呼ばない操作として書いた（一覧は資料の記述を `js/` の呼び出し側の実態と1つずつは突き合わせていない。呼び出し側が増えたときは一覧を見直すこと）。`A3-3025` の区切りになる操作は、`HistoryManager` が見える範囲（鍵なし・別の鍵・`undo`・`redo`・`clear`）で書いた（選ぶ対象の変更による鍵の変化は `NudgeEditor` が担う）。
* タスク14：先頭の責務定義は3行以内に収めるため、置き場所の理由・知らないことを長い1行にした（`ItemTreeRules`・`GroupTreeRules`・`ItemPlaceRules`・`RemovalRules`）。`resolveSelectedUnitIds` の呼び出し元の一覧は、呼び出し元を足す・消すときにこのJSDocも直すこと。
* タスク15：`13-604`（`js/palette/ItemListPanel.js` `startNameEdit` が担う）。`js/core/` に書く分は無い（長さを切る規則 `normalizeItemName` の JSDoc に先頭100文字へ切ることが既にある。`maxlength` を付けない理由は `startNameEdit` 側）。
* タスク15：`65-021`（相違）。資料の記述：もう一度押して何も変わらないのは、その行だけの表示で覚えている表示が使え戻すものが無いときだけ。実コードの事実：覚えている表示が使えなくても、隠れた行が1つも無ければ changes が空になる（`js/core/SoloVisibilityRules.js:124-128`。使える場合は `:120-123`）。JSDoc は2条件の形に直した。
* タスク16：`A3-4627` の「`isDragging()`が左ドラッグと区別しない」は、`ItemListWiring` が `isDragging` を `resolveRowPressAction` へそのまま渡すこと（`ItemListWiring.js:319-324`）と、資料の記述から書いた。`isDragging` の実体（`main.js` の注入）までは追っていない。
* タスク16：`48-015` の「メニューの項目・`CanvasPalette` の行のボタンも使う」は、`MenuItemRules.js:170,183` の `isListLocked` の使用までを書いた（`isCanvasManageLocked` の方は `MenuItemRules` 側の JSDoc が持つ）。資料にある「メニュー側の `busy` はファイル操作の処理中も真」は実装（`canvasFileOperations` の中身）を追っていないため書いていない。
* タスク16：`61-012` の名前の幅の見積もりの数値（240−枠1−…≒50px／約42px）は資料の値をそのまま写した。`index.html` の CSS を変えたらこの見積もりを見直すこと。
* タスク17：`A1-1067` の資料の記述「対応表と項目のキーの表記・呼ぶ注入の関数名は`KeyboardShortcuts.menu.test.js`が突き合わせる」は実コードと違う。`test/core/KeyboardShortcuts.menu.test.js` は `MENU_DEFINITIONS` を import せず、`MENU_DEFINITIONS` の `keyLabel`・`keyAction` を `KeyboardShortcuts` と突き合わせるのは `test/core/MenuItemRules.test.js`（`KeyboardShortcuts.js` の `SHORTCUT_BINDINGS` のコメントも同じ）。`MenuItemRules.js` 先頭には `MenuItemRules.test.js` と書いた。
* タスク17：`A3-6049` の「約74px＝見出し24px＋上下の余白16px＋行1つ34px」「図形の一覧は約93px」は資料の見積もりの写し。確かめられたのは行の高さ（`index.html` の `--canvas-row-height: 34px`）だけ。`index.html` の CSS を変えたら見直すこと。`resolvePanelMinHeight` の JSDoc には「見積もり」と書いた。
* タスク17：`A1-961` の資料の文（「ステータスバー・オプションバー・左のツールバーのボタンの移動・項目の追加…は無い」）は主語が省かれている。メニューバーでやらないと決めたことの列挙なので、`MENU_DEFINITIONS` の JSDoc には「この定義にない項目の追加（キーの割り当ての追加・変更を含む）は無い」と読んで書いた。目視確認推奨。
* タスク17：`A3-6176`〜`A3-6178` の「常に押せる」の一覧は、実コード `enabledById` が `true` 固定の項目のうち、キーを持つもの（すべて選択・選択の反転・アウトライン・背景（黒）・グリッド・拡大・縮小・表示のリセット・パネルを隠す）を書いた。「全体を画面に収める」も常に押せるがキーが無いので「キーが常に受理するため」の理由に当たらず、一覧に入れていない。
* タスク18：`35-044`は`CursorShapeRules.js`の`resolveCursorShape`のJSDocに置き場所の理由を書いた（使い手は`InputTracker`だけ）。`34-049`（`PressActionRules`先頭）は先頭が4行あったため`resolvePressAction`のJSDocに書いた（先頭は後で3行に詰めた）。`A1-843`の「Shiftでの正方形・正円の作成は無い」は`InputTracker`の`#resolveDrawnLineEnd`のJSDocに書いた。`resolvePressAction`の「Alt+ドラッグは押した時点のAltで決まる」は`InputTracker`の`#beginMoveSelection`が押下時に`#duplicateOnMove`へ記憶する事実（`InputTracker.js:1598`付近）。
