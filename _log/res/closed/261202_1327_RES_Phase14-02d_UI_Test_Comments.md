# RES: 作業計画・作業レポート (Phase 14-02d) : 資料の中身を `js/palette/`・`js/wiring/`・`js/main.js`・`index.html`・`sprite-check.html`・`js/check/`・`test/` のコメントへ移す
* 参照元REQ: `./_log/req/261202_1247_REQ_Phase14-02d_UI_Test_Comments.md`

## 1. 作業目的
開発資料（`PROJECT_ARCHITECTURE.md`・`_doc/arch/`）の中身のうち、`js/palette/`・`js/wiring/`・`js/check/`・`js/main.js`・`index.html`・`sprite-check.html`・`test/`（対象の行の移し先と、経緯の残るファイル）が担うものを、そのファイルのコメント（先頭の責務定義・JSDoc・`//`・`<!-- -->`・CSS の `/* */`）へ移す。資料を入口の地図に作り替える途中で、資料から消す前に中身をソースへ移しきるのが目的で、今回で資料の中身をソースへ移す作業（14-02）は終わる。あわせて今回のファイルの既存のコメントに残る経緯・資料への参照を、今の形を述べる文に直す。**処理は一切変えない（差分はコメントだけ）。** 資料・`_doc/arch/`・行き先の表・`js/core/`・`js/shapes/`・`js/io/`・`js/edit/` は読むだけで変えない。

## 2. アーキテクチャ設計
### 要件1: 対象の行の中身を、移し先のコメントに書く
*   **対象の行（計213行）**：
    *   (1) 行き先の表（`./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table/`）から次のコマンド（リポジトリのルートで）で取り出した212行から、REQ が挙げた13行（`02-770`・`10-026`・`12-050`・`12-193`・`12-658`・`12-693`・`15-084`・`15-218`・`16-1144`・`44-029`・`61-012`・`A3-2121`・`A3-6151`。移し先は前のサブフェイズのフォルダで済み）を除いた199行。
        `grep -H -E "\| 移す:(先頭|JSDoc) \|" ./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table/*.md | grep -E "js/palette/|js/wiring/|js/main\.js|index\.html|sprite-check\.html|js/check/|test/"`
        （計画時点で、199行に番号の重複が無いことをスクリプトで確かめた。）
    *   (2) 表では `保留` だが REQ が行き先を決めた5行（REQ の指定を正とする。表は書き換えない。**コードで確かめられたときだけ書く**。確かめられなければ書かず、詳細作業内容に「書かなかった（理由：コードで確かめられなかった。確かめた範囲：…）」と書く）：`A3-6082`（タスク8）・`A3-6085`（タスク6）・`A3-6153`（タスク5）・`A3-5634`（タスク6）・`A3-5064`（タスク2）。
    *   (3) 前のサブフェイズが、キー・ボタン・メニュー・一覧の画面の有無だけを述べる部分を今回のフォルダへ申し送った9行（表の移し先は前のフォルダで、その分は済み）：`A1-856`・`A1-868`・`A1-877`・`A1-878`・`A3-1209`・`A1-900`（タスク7）・`A1-920`（タスク4）・`A1-944`（タスク2）・`A1-892`（タスク1）。書く前に `js/core/KeyboardShortcuts.js` の `SHORTCUT_BINDINGS`・`js/core/MenuItemRules.js` の `MENU_DEFINITIONS`・`index.html` で、キー・メニューの項目・ボタンの有無を確かめる（`js/core/` は読むだけ）。置き場が実コードに合わないときは今回のフォルダの中のより適切なファイルへ書いてよい（書いた先を記録する）。今回のフォルダのどのファイルも担わないときは書かず、5章に「表の番号・理由」を挙げる（後のサブフェイズで資料の「無い機能・やらないこと」の一覧へ回す）。
    *   扱わない行（REQ の決定）：`A1-950`・`A1-958`（(2) の相手に重なるので消す扱い。ただし `A1-958` にだけある「複合パスの項目に✓は付かない」はタスク5で `A3-6153` と一緒に扱う。`MenuBar` には✓を描く仕組みだけを書き、複合パスの項目の分は5章に挙げるだけにする）、`11-008`（`js/core/WindowManager.js` に済み）、資料の構成で決まる `保留`（`A4-*` など）、行き先が `消す:ソース`・`残す:*`・`消す:*` の行。
    *   表の「相違」の列に `相違` の印がある対象の行は `16-1146` だけ（タスク9。実コードの事実＝今のテストのファイルの分け方を書く）。
*   **移し先のファイルごとの件数**（表の「移し先・相手」に最初に出る今回のファイルで数えた。`01-082`・`02-780` は `DisplayWiring`、`A3-3096` は `OptionBarPositionGroup` に数えた。(2)・(3) を含まない）：
    `index.html` 27・`js/palette/ItemListPanel.js` 26・`js/main.js` 24・`js/wiring/ItemListWiring.js` 17・`js/palette/MenuBar.js` 12・`js/wiring/DisplayWiring.js` 9・`js/palette/OptionBarStyleGroup.js` 8・`js/wiring/MenuBarWiring.js` 7・`js/palette/OptionBarCornerGroup.js` 6・`js/wiring/ToolIconWiring.js` 6・`js/wiring/ItemListRowDrag.js` 6・`js/palette/CanvasPalette.js` 5・`js/palette/SidePanelColumn.js` 5・`js/wiring/SidePanelWiring.js` 5・`js/check/SpriteCheckPage.js` 5・`js/palette/UnitSnapGroup.js` 4・`test/shapes/Ellipse.test.js` 3・`sprite-check.html` 3・`js/palette/OptionBarPositionGroup.js` 3・`js/palette/OptionBarTransformGroup.js` 2（`01-139` は `OptionBarSizeGroup` にも分けて書く）・`js/palette/OptionBarSplitGroup.js` 2・`js/palette/ToolPalette.js` 2・`test/io/DocumentFileIO.test.js` 2・1件ずつ：`js/palette/DevPanel.js`・`js/palette/ViewToggleGroup.js`・`js/palette/OptionBarSizeGroup.js`・`test/core/KeyboardShortcuts.keydown.test.js`・`test/edit/TransformInputRules.test.js`・`test/io/CodeExporter.test.js`・`test/check/SpriteCheckInspector.test.js`・`test/edit/ShapeAlignEditor.test.js`・`test/io/DocumentSerializer.migration.test.js`・`test/edit/ShapeStyleEditor.test.js`（計199）。
    （REQ の件数との差：REQ は1行が2つのファイルを挙げるとき両方に数えている。`index.html` 30＝27＋`01-082`・`02-780`・`A3-3096` の括弧の中の言及、`js/main.js` 25＝24＋`01-139` の括弧の中の言及、`js/wiring/ItemListWiring.js` 18＝17＋`13-554` の括弧の中の言及（移し先は `js/palette/ItemListPanel.js` `getSelectedRowIds` で、「使う側は `js/wiring/ItemListWiring.js`:201」と添えてある。`ItemListPanel` に数えた）。）
*   **行ごとの手順（全実装タスク共通。各タスクの「作業内容」の(a)）**：
    1.  表の行を引く（各タスクの欄に番号・元の資料の行・表の移し先を書いてあるので、ふつうは検索し直さなくてよい）：`grep -H "| 〈番号〉 |" ./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table/*.md`。元の資料は、`A*-*` の行は `./PROJECT_ARCHITECTURE.md`、`NN-*` の行は `./_doc/arch/NN_*.md`（`01-*`＝`01_index_html.md`、`02-*`＝`02_main.md`、`07-*`＝`07_KeyboardShortcuts.md`、`10-*`＝`10_ShapeFactory.md`、`13-*`＝`13_palette.md`、`14-*`＝`14_edit.md`、`15-*`＝`15_io.md`、`16-*`＝`16_test.md`、`17-*`＝`17_sprite_check.md`、`24-*`＝`24_CanvasCursorTracker.md`、`25-*`＝`25_ViewFitRules.md`、`33-*`＝`33_FocusKeyYieldRules.md`、`39-*`＝`39_ToolIconWiring.md`、`49-*`＝`49_ListSelectionRules.md`、`53-*`＝`53_ItemListWiring.md`、`56-*`＝`56_ItemListRowDrag.md`、`72-*`＝`72_SidePanelWiring.md`、`75-*`＝`75_MenuBarWiring.md`）。
    2.  元の資料の「場所」の行（行番号。`「」` の語句の部分）を `Read` の offset/limit でその行（と前後数行）だけ読み、中身を確かめる（要旨だけで書かない）。**資料の本文・`_doc/arch/` を通して読まない。** `PROJECT_ARCHITECTURE.md` 375行・379行・382行・383行は1行に多くの項目が並ぶ長い行なので、`「」` の語句でその項目を探す。
    3.  移し先のコメントと、対象の関数・型・クラス・要素の中身、呼び出し元・使い手（`js/` 全体を `Grep`。読むだけ）を読み、書く事実（何を返す・誰が呼ぶ・どの順に呼ぶ・何を変えない・どのキーやボタンがある など）をコードで確かめる。「〜は無い」（持たない機能）の行は、その入口（メソッド・キーの割り当て・メニューの項目・ボタン・イベントの購読）が無いことを `SHORTCUT_BINDINGS`・`MENU_DEFINITIONS`・`index.html`・`js/` 全体の `Grep` で確かめる。
    4.  すでに同じことがコメントにあれば書き足さない（足りない部分だけ足す）。`js/core/` などほかのフォルダのコメントにすでにある事実も重ねて書かない。同じ事実を2つのファイル・2つの関数に書かない（ファイルをまたぐ決まりは、表が示す移し先＝決まりを守る側にだけ書く）。資料・要旨とコードが食い違う行は、**実コードの事実を書き**、5章に「表の番号・資料の記述・実コードの事実（`ファイル:行`）」を挙げる。コードは直さない。
    5.  表の移し先が実コードに合わない（関数・要素が無い・担うのは別の関数）ときは、今回のファイルの中のより適切な関数・型・要素へ書き、詳細作業内容に「表の移し先」と「実際に書いた先」を両方書く。担うのが今回のファイルの外（`js/core/`・`js/shapes/`・`js/io/`・`js/edit/`）なら書かず、5章に「表の番号・担うファイル・理由」を挙げる。
    6.  「移し先・相手」に前のサブフェイズのフォルダのパスも挙がっている8行は、今回のファイルに書く分だけを書く：
        *   前のサブフェイズが「今回のフォルダが担う」として書かなかった行：`01-132`→`js/palette/UnitSnapGroup.js` `UnitSnapGroup`（タスク8）、`13-604`・`A3-4591`→`js/palette/ItemListPanel.js` `startNameEdit`（タスク4）、`01-176`→`index.html` の `#canvas-open-file-input`・`#canvas-import-file-input` の HTML のコメント（`accept` から `.json` を外さない理由。`.json` を読むことは `js/io/DocumentFileIO.js` `DocumentFileIO` に済み）（タスク1）、`16-697`→`test/edit/ShapeAlignEditor.test.js` の先頭（タスク9）。
        *   前のサブフェイズで書いた行（今回のファイルの分が残っているかを確かめ、残っていなければ「書かなかった（理由：すでに書いてあった（…））」）：`10-021`（`js/core/ShapeFactory.js` `SHAPE_REGISTRY` の計画時点55行に「並びを変えるときは `index.html` の左のツールバーのボタン順と各ボタンの `title` も手動で揃える」がある。`index.html` へは重ねない見当）（タスク1）、`01-596`（`js/core/WindowManager.js` の計画時点12行「位置・表示状態は保存しない」。`js/main.js` の `DisplayState` のコメント「表示専用で保存しない」もある）（タスク2）、`A3-588`（`js/core/HistoryManager.js`・`js/edit/CanvasLibrary.js` に済み。`js/main.js` の計画時点538行「折りたたみの変化（履歴に入らない）の自動保存の予約」で足りるか）（タスク2）。
*   **同じ事実を指す行の組**（どちらか1か所にだけ書き、もう一方は「書かなかった（理由：`番号` と同じ事実。`番号` に書いた（`ファイル` `関数`））」と記録する。下の「書く先」は計画時点の見当で、事実を担う側をコードで確かめて決める。**タスクをまたぐ組は、下に書いた先のタスクで書き、もう一方のタスクは「（タスクNで書く）」を添えて同じ事実として記録する**。後のタスクで書く先を変えたときは、先のタスクの記録も直す）：
    *   タスク1（`index.html`）：`01-182`・`01-183`（定規・ツールバー・ステータスバーはキャンバスの子でない兄弟要素なので、上の押下はキャンバスに届かず専用のイベント遮断は不要。`01-182` は `01-183` に含まれる。CSS の `.toolbar, .status-bar`・`.ruler` の既存の重なり順のコメント（計画時点408〜410・426〜429行）に足す）。`01-184`・`A3-6082`（左のツールバー。REQ の指定で `A3-6082` を `js/palette/ToolPalette.js` `ToolPalette` に書く（タスク8）。`01-184` は「`A3-6082` と同じ事実（タスク8で書く）」と記録する）。`A1-043`（後半：キャンバスの一覧のパネルに新規作成・出力（JS）・開く・インポートのボタンを置かない）・`01-168`（キャンバスの一覧のパネルにボタンの段は無い）・`13-515`・`A1-1113`（タスク8 `CanvasPalette`）：ファイルの操作のボタンが無いことは `js/palette/CanvasPalette.js` の先頭か `CanvasPalette` に1回だけ書き（タスク8）、`index.html` には `A1-043` の前半（取り消し・やり直し・削除・結合のボタンを置かない）を書く。`01-168` は `CanvasPalette` 側と同じ事実かを確かめ、同じなら同じ事実として記録する。`01-687`・`A1-952`・`A3-6026`（右のパネルの列へパネルを足す手順）：パネルの一覧を持つ `index.html` の `#side-panel-column` の直前の HTML のコメントに1回だけ書く（憲法：複数のファイルに書き足す手順は、その種類の一覧を持つファイルの先頭のコメント）。`A1-952`・`A3-6026`（タスク8）は同じ事実として記録する（`SidePanelColumn` に「パネルを足しても本クラスは変えない」の参照を短く置くかはタスク8で決める）。`13-051`・`13-053`・`13-501`（ツールバーの位置づけ・まとまりの足し方）は `.toolbar`・`.toolbar-row` の CSS のコメント（計画時点456行付近）に書く。`js/main.js` の計画時点628行「まとまりを足すときは、まとまりごとにこのブロックと同じ形のブロックを足す」と重ねない（`index.html` には3か所を足すことと `index.html` 側の手順を書き、`main.js` 側の書き方は `main.js` のコメントに任せる）。`13-508`（頻繁には使わない機能は、右のパネルの列へパネルを足して置く）は、機能の置き方の方針で `13-501`（ツールバーは頻繁に使う操作を置く場所）と対になる事実であり、`01-687` の手順とは別の事実なので、どの組にも入れない。表の移し先どおり `.side-panel-column` の CSS のコメントに1回だけ書く（足す手順は `#side-panel-column` の直前の HTML のコメント（`01-687`）に任せ、写さない）。
    *   タスク2（`js/main.js`）：`01-040`・`02-799`・`A3-4614`・`A3-509`・`A3-2163`（領域の端が変わってもビュー変換に触れないので、絵はキャンバスの左上からの位置を保ち、左のツールバーの出し入れでは画面の上で左のツールバーの幅だけ動いて見える）→ `resizeAndRenderViews` に1回だけ書く。`A3-509`・`A3-2163`（タスク6 `DisplayWiring`）は同じ事実として記録する（`DisplayWiring` の `#syncFloatWindowVisibility` には「広がった領域の大きさへの追従は main.js の `resizeAndRenderViews` が行う」がすでにある）。幅は数値（44px）でなく `index.html` の `--left-toolbar-width` を指す形で書く（値を2か所に書かない）。`02-797`・`A3-4611`（`Z`・`X`・`C` でも呼ばれ描き直しが1回増える）。`02-691`・`A3-3297`（`performUndo`。`performRedo` の既存の注意と重ねない）。`01-146`・`A3-023`・`A3-033`（`syncLoadingCover`。別の事実なので3つとも書いてよい。`01-146` の「コンソールのエラーを確認する」は手順の指示なので書かず、覆いが消えない事実だけを書く）。`A3-4140`・`A3-4212`（`syncOptionBarSizeGroup`。別の事実）。
    *   タスク3（`ItemListWiring`・`ItemListRowDrag`）：`49-033`・`53-069`・`A1-921`（前半）・`A2-1072`（起点・一覧の選択を履歴・作業データ・書き出し・`VectorModel` に入れない）→ `ItemListWiring` のクラスの JSDoc に1回（クラスの JSDoc の計画時点40〜41行・`#anchorId` の JSDoc 75行の「一時的な値で保存しない」に足りない分だけ）。`53-053`・`53-056`（`#resolveCompoundButtonState`）。`53-049`・`53-108`（`#handleRowHover`。別の事実）。`53-098`・`A3-4598`・`13-609`・`A3-1045`（名前の確定は `isDragging()` もロック中も見ない。打った名前を失わないため）→ `ItemListWiring` の `constructor` の `onNameCommit`（確定の経路を持つ側）に1回だけ書き、`13-609`・`A3-1045`（タスク4 `ItemListPanel`）は同じ事実として記録する（パネル側に書くのは「`blur` で確定する（`onNameCommit` を呼ぶ）」がコメントに無いときのその分だけ）。`56-014`・`A3-4697`（`cancel`。別の事実）。`A3-4666`・`A3-5079`・`53-104`・`56-022`（三角の上から押して動かしても行のドラッグになり、動かさずに離せば開閉する）→ 仕組み（`press` が `suppressClick: 'whenMoved'` でドラッグを始めること）を持つ `ItemListRowDrag` の `press` に1回だけ書く。`53-104`・`56-022`（タスク4 `ItemListPanelOptions` の `onRowPress`）は、パネル側の事実（三角の上の押下でも `onRowPress` を呼ぶ）がコメントに無いときだけその分を足し、残りは同じ事実として記録する。
    *   タスク4（`ItemListPanel`）：`13-588`・`A1-1105`・`A3-4705`（`.item-list` の子に行以外の要素を足さない。理由は `render`・`getSelectedRowIds`・`getViewport` が子＝行を前提にしている）→ クラスの JSDoc の「■行のドラッグの表示」の既存の「`.item-list` の子に要素を足さない」に理由を足す（1か所）。`13-591`・`53-096`・`A3-4548`（行の要素を作り直さないことがダブルクリックの前提）→ `render`。`13-601`・`A3-4580`（`mousemove` を使う理由）→ `ItemListPanelOptions` の `onRowHover`（またはクラスの JSDoc の一方）。`13-605`・`A3-4591`（欄は `<input type="text">` で `isTextInputElement` が真になるため、編集中はショートカット・スペースパンが働かない）→ `startNameEdit`。`13-604`・`A1-920`（`maxlength` を付けない。長さは `normalizeItemName`／`MAX_NAME_LENGTH` が整える。`js/core/`・`js/edit/` に済みの「長さが整う」ことは重ねない）→ `startNameEdit`。
    *   タスク5（`MenuBar`・`MenuBarWiring`）：`13-537`・`A3-6133`（`blur()` の理由）、`A1-959`・`A3-6137`（覆いの上のホイール）、`A1-962`・`A3-6169`（はみ出るときの折り返しは無い）、`13-532`・`13-541`（知らないこと。別の事実を含むので重ならない分を書く）、`A3-015`・`A3-2025`（`MenuBarWiring`：項目の状態は購読で同期しない）、`75-020`・`A1-1188`（`MenuBarWiring` の先頭。置き場所の理由と、ほかの `wiring/` を import しない。3行に収まらなければクラスの JSDoc）。`A3-6153` の「右クリックのメニューは無い」は `A1-944`（タスク2）とも重なる（REQ の指定で `A1-944` 側には書かない）。
    *   タスク6（`DisplayWiring`・`SidePanelWiring`・`ToolIconWiring`）：`01-082`・`01-089`・`02-780`（押し込みの初期状態・単位の文字と `title` を `index.html` に書かず、起動時の `syncAll()` の1回が初期表示を決める。既定値を二重に書かないため）→ `syncAll` に1回書き、`#syncViewToggleGroup`・`#syncUnitSnapGroup` には要素ごとに違う分（何を書くか）だけを足す。`25-010`・`A3-2171`・`A3-5634`（`#fitViewToShapes`。別の事実）。`39-015`・`A1-853`（後半：`devicePixelRatio` の変化で描き直さない）→ `drawToolIcons` に1回。`A1-853`（前半：スポイト・キャンバス移動・図形のボタンは文字のアイコン）・`39-016`・`01-066`（タスク1 `index.html`：アイコンはボタンの中身の1か所だけに書く）は、`index.html` 側に規則と例外（`#tool-select`・`#tool-vertex` は中身が空で `ToolIconWiring` が入れる）を書き（タスク1）、`drawToolIcons` には自分の働き（起動時に `<canvas>` を入れる）のうちコメントに無い分だけを書く。
    *   タスク7（オプションバーのまとまり）：`13-002`・`A1-818`（独自のカラーピッカーは無い）、`13-049`・`A1-820`（「選択中：n個」「次に描く図形」の表示は無い）、`13-044`・`A3-1655`（太さの欄はフォーカスがある間は書き換えない理由）、`13-121`・`A3-3595`（`Enter` でもう一度切り替わる）、`13-116`・`A3-1682`（名前と中身のずれと、区間のボタンを同じUI部品に置く理由。理由の重なる部分は1回）、`A1-878`・`A3-1209`（閉じたパスを開く・閉じる専用のボタン・キーは無い。REQ の指定で1か所に書き、2行とも記録する）・`13-136`（分割のボタンにキーは無い）。`01-139` は1行を `OptionBarTransformGroup`（基準点・角度）と `OptionBarSizeGroup`（比率の鍵・幅・高さ）に分けて書く（要件5の「；」の形で1行に記録）。
    *   タスク8（その他の `palette/`）：`13-515`・`A1-1113`（`CanvasPalette` はファイルの操作のボタンを持たない。「作業ファイルの出力は無い」は `js/edit/CanvasFileOperations.js` に済みかを確かめ、済みなら重ねない）。`13-067`・`A3-2585`（`UnitSnapGroup` の `aria-pressed` を付けない理由）。`01-674`・`A3-6028`・`A3-2181`（後半：右のパネルの列の見出し・境目は `div`）→ `SidePanelColumn`。`A3-2181`（前半：左のツールバーのボタンに `aria-pressed` を付けない）→ `ToolPalette`。`aria-pressed` を付けない理由（`core/FocusKeyYieldRules` の `isToggleButtonElement` が真になりフォーカス中の `Space` がパンにならない）は `FocusKeyYieldRules` の JSDoc にある規則なので、各部品には「付けない（`Space` をパンにするため。`FocusKeyYieldRules`）」と短く書き、規則の中身を写さない（`OptionBarSplitGroup` の計画時点31行の書き方に合わせる。ただし同じ行の「今どおりにする」はタスク7で「働かせる」に直すので、直した後の言い方に合わせる）。
    *   タスク9（確認用ページ・テスト）：`17-009`・`17-042`（エディタ本体からのリンク）・`A1-813`（エディタから確認用ページへのリンクも無い）→ リンクの事実は `sprite-check.html` の先頭のコメントに1回（`17-009`）。`17-042`・`A1-813` の残り（拡大縮小・移動・編集・複数ファイルの同時表示・組み立て用のJSの表示・無限ループ・終わらない import への対策をしない）は `SpriteCheckPage` に1回。`17-012`・`17-014`（選んだJSがページで実行されることと、無限ループ・終わらない await への対策は無い）。`15-141`・`16-084`（`download*` はテストしない）。
*   **(2)・(3) の確かめ方**（各タスクの欄にも書く）：
    *   `A3-6082`（タスク8）：`index.html` で `#left-toolbar`（`<nav>`）と `#editor-canvas`（`<canvas>`）がどちらも `<body>` の直下の兄弟であること（計画時点971行・1043行）を確かめ、`ToolPalette` のクラスの JSDoc に「左のツールバーはキャンバスの子でない兄弟要素のため、その上の押下はキャンバスに届かない」を書く。「`.float-window` ではなく `WindowManager` の対象外」は `js/core/WindowManager.js` の先頭に済み（書かない）。
    *   `A3-6085`（タスク6）：パネルのドラッグでの移動・つなぎ替え、列の幅の変更、利用者の操作としてのパネルの追加の入口が無いことを `js/palette/SidePanelColumn.js`・`js/wiring/SidePanelWiring.js`・`index.html`（列の幅は `--item-list-width` の固定値）で確かめ、`SidePanelWiring` のクラスの JSDoc に行わないこととして書く。`SidePanelColumn` には書かない。
    *   `A3-6153`（タスク5）：`Alt` でメニューを開くこと・矢印キーでの項目の移動・右クリックのメニューが無いことを `SHORTCUT_BINDINGS`・`js/palette/MenuBar.js`・`js/wiring/MenuBarWiring.js`・`js/` 全体の `contextmenu` の `Grep` で確かめ、`MenuBar` のクラスの JSDoc に書く。`A1-958` の「複合パスの項目に✓は付かない」は、計画時点で次を確かめた：`MenuBar` は `itemStates` の `checked` が真の項目に `CHECK_MARK`（`✓`）を描く（計画時点 `MenuBar.js` 135行）。✓の値は `js/core/MenuItemRules.js` が `checkable` の項目（アウトライン・背景・グリッド・パネルを隠す）だけに持たせ、`compound` の項目は `checkable` でない（計画時点 `MenuItemRules.js` 145行・231〜247行）。✓を描く仕組みがあるので、タスク5は `MenuBar` のクラスの JSDoc に仕組みだけ（「✓は `itemStates` の `checked` に従って描くだけで、どの項目に付くかは `core/MenuItemRules` が決める」）を書く。どの項目が✓を持つかは `core/MenuItemRules` の `MENU_DEFINITIONS`（`checkable`）が決める事実なので、「複合パスの項目は✓を持たない」を `MenuBar` に写さない（持ち主の外に重複を作らない）。この点は5章に挙げるだけにする（計画時点で挙げてある。`MenuItemRules.js` の定義 145行・153〜162行の `checkable` で読み取れる）。
    *   `A3-5634`（タスク6）：`#fitViewToShapes` が使う外枠は `ShapeExtentReader.getAllBounds()`（計画時点 `ShapeExtentReader.js` 94〜96行：`SpriteSerializer.computeShapesBounds(model.getVisibleShapes())`）。`computeShapesBounds` が線の太さを含むか（図形ごとの太さを使うか）を `js/io/SpriteSerializer.js` までたどって確かめ、実コードの事実を書く。`ShapeExtentReader` の JSDoc にすでに「書き出しの `bounds` と同じ求め方」などがあれば、`DisplayWiring` には重ねず「⛶ の外枠は `getAllBounds()`（見えている図形）」の形で参照だけにする。資料（図形ごとの太さを使う）と食い違えば5章へ。「選択の外枠」の部分は `js/core/CanvasManager.js` `#drawScaleFrame` に済み（書かない）。
    *   `A3-5064`（タスク2）：`js/main.js` の `?dev` の復元（`DevPanel` に渡す `onImport`。計画時点1158行以降）で、復元が `historyManager` の `beginEdit`/`commitEdit` を挟むこと、`commitEdit` が `document` が同じなら記録しないこと（`js/core/HistoryManager.js`・`js/edit/SnapshotAdapter.js` に済み。重ねない）、自動保存（`CanvasLibrary.requestSave()`）がどの通知を契機にするか（履歴の変化・`model.onCollapsedChange`（計画時点538〜539行）など）と、復元で折りたたみだけが違うときに `onCollapsedChange` が通知されるかを `VectorModel.replaceAllShapes` などまでたどって確かめる。**折りたたみだけの違いで `onCollapsedChange` → `requestSave()` が走るなら「自動保存の契機にならない」は成り立たないので書かない**（5章に挙げる）。成り立てば `onImport` の側から見た結果（違いが折りたたみだけなら履歴に記録されず、自動保存も予約されない。次の編集で保存される）を書く。
    *   `A1-856`・`A1-868`・`A1-877`（タスク7 `OptionBarCornerGroup`）：区間・角の切り替えのキーが `SHORTCUT_BINDINGS` に無いこと、`MENU_DEFINITIONS` に「直線に」「曲線に」「角」の項目があるか（あればその事実を書き、「ボタンだけ」とは書かない）を確かめ、入口が `#option-corner-group` のボタン・チェックボックスであることを書く。方向線・見分ける表示・引っ張る点のハンドル・区間をクリックして選ぶ仕組み・引きながらの切り替えのうち、描画・入力の側（`js/core/` の `CanvasManager`・`InputTracker` など）の事実で `OptionBarCornerGroup` が担わない部分は書かず、5章へ。
    *   `A1-878`・`A3-1209`（タスク7 `OptionBarSplitGroup`）：閉じたパスを開く・閉じる専用のボタン・キー・メニューの項目が無いこと（閉じるは結合 `J`・メニュー、開くは「分割」「区間を消す」で兼ねる）を `SHORTCUT_BINDINGS`・`MENU_DEFINITIONS`・`index.html` で確かめ、`OptionBarSplitGroup` のクラスの JSDoc に1か所だけ書く。
    *   `A1-900`（タスク7 `OptionBarAlignGroup`）：整列・分布のキーが `SHORTCUT_BINDINGS` に無いこと（メニューの項目の有無も確かめる）、左のツールバー（`index.html` の `#left-toolbar`）などに微調整のボタンが無いことを確かめて書く。
    *   `A1-920`（タスク4）：欄の作り方（`maxlength` を付けない・`Tab` で次の行へ移らない）は `ItemListPanel` の `startNameEdit` で、ダブルクリックの分（`Ctrl`/`Shift` を押したままのダブルクリックでは名前の編集に入らない）は `ItemListWiring` の名前の編集を始める処理（`canStartNameEdit` に `hasModifier` を渡す箇所。計画時点で `hasModifier` は239行（`#handleRowPress` の `canStartRowDrag`）と468行（名前の編集の開始の `canStartNameEdit`）の2か所にあり、書くのは468行の側）で確かめて書く。
    *   `A1-944`（タスク2）：複合パスにする入口がメニューの項目（`MENU_DEFINITIONS` の `compound`。`command: 'toggleCompound'`）と一覧の行のボタン（`ItemListPanel` の `onCompoundToggle`）だけで、キーの割り当て（`SHORTCUT_BINDINGS`）が無いこと、図形を選んだ状態から1回の操作で作る入口が無いことを確かめ、`js/main.js` の `MenuBarWiring` に渡す `toggleCompound` のコマンド（計画時点1142行）のコメントに書く。右クリックのメニューが無いことは `A3-6153` と同じ事実なので重ねない。
    *   `A1-892`（タスク1）：オプションバーのまとまり（`#option-style-group`〜`#option-split-group`）を道具・選択によって出し分けたり折りたたんだりする処理が無いこと（まとまりの `hidden`・`display` を切り替える処理が `js/` に無い、まとまりの開閉のボタンが無い）を確かめ、`index.html` の `#toolbar` の2行目でまとまりを並べている行の前の HTML のコメントに書く。キーの部分は `js/core/KeyboardShortcuts.js` に済み（書かない）。
*   **`index.html`・`sprite-check.html` の書き方**：
    *   `<style>` の中は CSS のコメント（`/* */`）、`<body>` の中は HTML のコメント（`<!-- -->`）で書き、取り違えない（`<script>` の中身は無い：どちらのファイルも `<script type="module" src=…>` だけ）。
    *   どちらのファイルにも先頭の責務定義は無い。表の移し先が「先頭」だけの行（要素の指定が無い行）は、`<!DOCTYPE html>` の次の行（`<html lang="ja">` の前）に HTML のコメントを新しく置き、そこに書く。先頭のコメントには、そのページの責務と、ファイル全体にかかる約束（`01-001`・`01-002`・`01-003`、`A1-043`、`17-007`・`17-009`・`A1-047` など）だけを短く置き、特定の要素・CSS の規則にかかる事実は、その要素の直前の HTML のコメントか、その規則の CSS のコメントに書く（このとき詳細作業内容に「（表の移し先：`index.html` 先頭）」を添える）。
    *   要素の属性・CSS の値・要素の並びを変えない。CSS の値（44px など）を数値でコメントに写すときは、計算しただけの値・見積もりを確かめた事実のように書かない（要件1）。

### 要件2: コメントの書き方
*   `.js` の先頭の責務定義は3行以内。収まらない中身は、そのファイルの主なクラス・関数の JSDoc に書く（`js/main.js` はクラスを持たないので、`document.addEventListener('DOMContentLoaded', …)` の直前の計画時点69行のコメント「DOMが読み込まれた後に初期化を行う」を初期化の処理のコメントとして広げてよい。`test/` はテストのファイルの先頭に範囲を書き、収まらなければ、その範囲のテストの前のコメントに書く）。責務定義を書き直すときも、今のコードがしている範囲を超えない。
*   今の形だけを書く。経緯（Phaseの番号、足した・変えた・変えていない・以前は・従来の・旧来の・今までの・〜だったときのまま、旧称、予定、仮の、DIR・REQ・RES への参照）と、開発資料の章・節への参照（「2章」「3章13.」「32.」「`_doc/arch/…`」「`01_index_html.md` の…」など）は書かない。今の動きを述べる文（「位置は 0 のまま」など）は経緯に当たらない。表の行の原文に Phase の番号や「決定」「（許容）」「選んだ」があっても、今の事実と理由の形で書く（`02-053`「Phase 08-02a」、`17-014`「（決定）」、`A3-4611`「選んだ」など）。
*   `js/main.js` の節の番号（「`// 7.18.`」など）は、ほかのファイルのコメントに書かない（`72-033` など）。呼び出し元は関数・コールバックの名前で書く。
*   確かめていないこと（検証の状態・実測していない数値の見積もり・「〜を確認する」の指示）は、確かめた事実のように書かない（`01-146` の「コンソールのエラーを確認する」など）。見積もりを書くときは「見積もり」と明記し、何から求めたかを書く。
*   「〜は無い」（持たない機能）の行は、「〜を持たない」「〜はしない」「〜は無い」の今の形で書く（「作らない」「予定は無い」「未実装」のように予定の言い方にしない。`13-002`「未実装」、`01-508`「仮のもの」）。
*   `test/` の先頭に書く行は、そのテストのファイルが何を確かめるか（範囲）を書く。テストの中身（ケースの数・名前）を写さない。
*   既存の書きぶり（日本語、`@param`・`@returns` の形、クラスの JSDoc の「■」の節）に合わせる。理由が要る決まりは理由も書く。

### 要件3: 今回のファイルの既存のコメントの経緯を直す
計画の最初に次の検索をし、コメントの行を目で確かめた（コミット `ed6a237` 時点の行番号。テストの名前＝`describe`・`it`・`test` に渡す文字列とテストのデータの文字列は除いた）。
`git grep -n -E "従来|旧来|Phase ?[0-9]|以前は|旧称|PROJECT_ARCHITECTURE|_doc/arch|[0-9]章|\b(REQ|RES|DIR)\b|開発資料" -- js/palette js/wiring js/main.js index.html sprite-check.html js/check test`
`git grep -n -E "で足した|で広げた|を足した|に足した|広げた|まだ|予定|後で|今後|将来|これまで|かつて|元は|移した|移設|分離した|切り出した|新設|廃止|変更前|変えていない|互換|以前|ようになった|なくなった|サブフェイズ|フェイズ|今まで|もともと|足した|追加した|変えた|変更した|当面|暫定|いずれ|旧|置き換えた|これから|本作業|本Phase|今回|外した|入れ直|ていた|変えないため" -- 〈同じ範囲〉`
`git grep -n -E "名前は|だったとき|当時|現状|未実装|仮の" -- 〈同じ範囲〉`
`git grep -n -E "今どおり|今と同じ" -- 〈同じ範囲〉`（「今までどおり」と同じく前の形と比べる言い方。「今と同じ」の一致はテストの名前の文字列だけ）
各行は、そのファイルを扱うタスクで直す（今の形を述べる文に書き直すか、要らなければ消す）。

| ファイル:行（計画時点） | 語句 | 扱うタスク |
| ---- | ---- | ---- |
| `index.html:20` | `--item-list-width` の行末の CSS のコメント「（名前は図形の一覧の幅だったときのまま。唯一の定義箇所）」→ 名前と指すものが違うことを今の形で（例：「名前は item-list だが、指すのは右のパネルの列の幅」）。行末のコメントなのでコード部分を変えないことを目で確かめる | タスク1 |
| `index.html:456` | `.toolbar` の CSS のコメント「中身の入れ替えは後のサブフェイズ」→ 消す（中身の入れ替えが無いことは `A1-956`（タスク5）が担う。ここで書くなら同じ事実を2か所にしない） | タスク1 |
| `index.html:488` | メニューバーの CSS のコメント「色・大きさは今の画面に合わせた仮のもの」（「仮の」は予定の含みがある言い方。今の決め方＝`.tool-btn` に合わせていること（次の行489に既にある）で足りれば「仮のもの」を消す） | タスク1 |
| `js/main.js:88` | 「（名前は旧来のfloatWindowsのまま）」→「名前は floatWindows だが、指すのは左のツールバー・右のパネルの列・`?dev` の確認用ウィンドウ」の形（`js/core/DisplayState.js` の今の書き方に合わせる） | タスク2 |
| `js/main.js:429` | `selectModeTool` の JSDoc「（今どおり捨てる）」：比べる言い方なので直す。貼り付け・全選択・キャンバスの切り替え等の `applyMode` の経路では、`InputTracker.setMode` が進行中の操作を打ち切り（`#abortOngoingOperation`）作成途中の線を捨てる（`ensureSelectMode` の JSDoc の「作成途中の図形の破棄」）ことをコードで確かめ、「（作成途中の線は `applyMode` の切り替えで捨てる）」の形に | タスク2 |
| `js/main.js:489` | 「処理本体はedit/の新設クラスが持ち」→「処理本体は `edit/ClipboardController` が持ち」の形 | タスク2 |
| `js/main.js:538` | 「保存の可否・保留は今までどおりCanvasLibraryが判断する」→「…は CanvasLibrary が判断する」 | タスク2 |
| `js/main.js:630` | 「inputTracker.isDragging()を見ない理由は開発資料（PROJECT_ARCHITECTURE.md 3章13.）に記載」→ 理由（閾値以前を含むドラッグの間に真になり、拒むと太さの欄に打ち込んだ値が失われる）を短く書くか、`ShapeStyleEditor` のクラスの JSDoc を指す形 | タスク2 |
| `js/main.js:1090` | 「（名前は旧来のfloatWindowsのまま。…」→ 88行と同じ形 | タスク2 |
| `js/wiring/DisplayWiring.js:91`・`:174` | 「名前は旧来の(`)floatWindows(`)のまま」→ 88行と同じ形 | タスク6 |
| `js/palette/OptionBarCornerGroup.js:41`・`js/palette/OptionBarSplitGroup.js:31` | クラスの JSDoc「`Ctrl`なしのショートカットを今どおりにするため」：比べる言い方なので直す。`core/FocusKeyYieldRules` が `aria-pressed` の無いボタンにフォーカスがあっても `Ctrl` なしのショートカットを止めないことを確かめ、「`Ctrl`なしのショートカットを働かせるため」の形に（2か所とも同じ言い方にそろえる） | タスク7 |
| `js/wiring/ItemListRowDrag.js:186` | `#handleEnd`（離したとき）の JSDoc「（続くclickは今までどおり）」：比べる言い方なので、コードで確かめて「続く click はそのまま届く（抑止しない）」の形に直す（始まっていなければ `suppressClick` が働かないことを確かめる） | タスク3 |
| `test/core/VectorModel.updateVertices.test.js:2` | 先頭「updateVertexの従来の振る舞い」→「updateVertex（1頂点の更新・通知1回）の振る舞い」の形（テストの中身で確かめる） | タスク9 |
| `test/edit/CanvasFileOperations.elements.test.js:2` | 先頭「（Phase 11-06aから本作業までの間に書き出したJS・ほかが作ったJS）」→「`source` を持たない書き出しのJS・ほかが作ったJS」の形 | タスク9 |
| `test/edit/CompoundPath.flow.test.js:2` | 先頭「複合パス（Phase 12-04）の」→ Phase の番号を消す | タスク9 |
| `test/shapes/PathJoinRules.test.js:84`・`:99` | 「今の曲線はPhase 09-03a、弧はPhase 09-03bから結合できる線」→ 消すか「今の曲線・弧も結合できる線」の形 | タスク9 |
| `test/shapes/PathJoinRules.test.js:1795` | 「（Phase 09-02a）」→ 消す | タスク9 |
| `test/io/CodeExporter.assembly.test.js:17` | 「（開発資料2章の例と同じ形）」→ 今の中身を述べる文に（固定のテキストが何をするか）。あわせて同じファイルの2行目「（P7のキャラ合成の形）」が計画・マイルストーンへの参照かを確かめ、参照なら今の中身の言い方に直す | タスク9 |
| `test/io/DocumentSerializer.roundtrip.test.js:17` | 「（開発資料4章 shapes/）」→ 今の中身（種別ごとの頂点数の出どころ）を述べる文に | タスク9 |
| `test/check/SpriteCheckInspector.test.js:25` | 「今までのJS（source入り）の形」（比べる言い方）→「`source` 入りの JS の形」など今の形に（`source` 入りが今の書き出しの形かを `js/io/` の書き出しで確かめる） | タスク9 |

*   直さないもの（経緯に当たらないと判断した一致）：`js/main.js:1197〜1200`（「現状でも描画はされるが」「将来その通知を…」。変えてはいけない理由の注意で、REQ の指定で直さない）、`index.html:645`「外すと隠す前の状態（開いていたウィンドウだけが元の位置・重なりで）に戻る」（今の動き）、`ItemListPanel.js:470`・`:491`「今までの分は消す」「今までの表示は消す」（直前の表示を指す今の動き）、`main.js:493`・`:527`「後で宣言される」（宣言の順の説明）、「いずれか」「仮の値（テストの偽物）」「名前は`textContent`…」などの一般の語。テストの名前（`describe`・`it`・`test` の文字列）の「従来」「Phase …」「今と同じ」（`test/core/PointHitRules.compound.test.js:106` など）は REQ の決定で直さない。
*   今回の範囲の外で見つかった経緯（変えない。5章に挙げる）：`test/edit/CanvasFileOperations.items.test.js:55`・`test/edit/CanvasFileOperations.test.js:319`・`test/io/FileContentReader.elements.test.js:3`・`:64`・`test/io/FileContentReader.test.js:73`・`test/io/SpriteSerializer.items.test.js:28`（「今までのJS」）、`test/io/SpriteSerializer.items.test.js:93`（「本作業の前の値」）。

### 要件4: コメントだけを変える（各タスクの「作業内容」の(b)）
*   差分はコメント（`/** … */`・`/* … */`・`//`・`<!-- … -->`）の行と、コメントだけの空行に限る。コード・名前・空白・ファイルの分け方・テストのコードと名前・HTML の要素と属性・CSS の値は変えない。
*   `.js` の確かめ方（Git Bash。リポジトリのルートで。出力が空なら合格）：
    ```
    git diff -U0 -- 〈そのタスクの .js〉 | grep -E '^[+-]' | grep -v -E '^(\+\+\+|---) ' | sed -E 's/^[+-][[:space:]]*//' | grep -v -E '^(\*|/\*|//)' | grep -v -E '^$'
    ```
    行末のコメントを書き換えた行（コードの後ろに `//` がある行）はこのコマンドで弾かれるので、その行は個別に目で見てコード部分が同じことを確かめ、詳細作業内容に挙げる。空行は `git diff -U0 -- 〈ファイル〉 | grep -n -E '^[+-][[:space:]]*$'` で出し、出た行があれば `git diff -- 〈ファイル〉` の前後の行で、その空行がコメントの中か、隣接するコメントだけの空行であることを確かめる（コードの行どうしの間の空行を足した・消した差分は不合格）。
*   `index.html`・`sprite-check.html` の確かめ方：CSS のコメントの途中の行・複数行の HTML のコメントの途中の行は `*` で始まらないので、上のコマンドではなく、コメントを除いた中身の比較で確かめる。スクラッチの場所（リポジトリの外）に次の node のスクリプトを置き、`node 〈スクリプト〉 HEAD index.html sprite-check.html` を実行して、触れたファイルが `OK` であること（`<!-- -->` と `/* */` を除き、行末の空白と空行を除いた残りが基準のコミットと同じ）：
    ```js
    const fs = require('fs');
    const { execSync } = require('child_process');
    const strip = (s) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '')
        .split(/\r?\n/).map((l) => l.replace(/\s+$/, '')).filter((l) => l.trim() !== '').join('\n');
    const [base, ...files] = process.argv.slice(2);
    for (const f of files) {
        const before = execSync(`git show ${base}:${f}`, { encoding: 'utf8', maxBuffer: 1 << 26 });
        const after = fs.readFileSync(f, 'utf8');
        console.log(`${f}: ${strip(before) === strip(after) ? 'OK' : 'NG'}`);
    }
    ```
    このスクリプトは空行を除いて比べるので、空行の `+`・`-` の行は `.js` と同じく別に目で確かめる。`index.html` の差分の `+` の行に、コメントの外に出たタグ・CSS の宣言が無いことも目で確かめる。
*   あわせて `git diff --name-only` で、変わったファイルがそのタスクまでの対象ファイルと本RESだけであることを確かめる。`node --test` が全件合格する。

### 要件5: 書いた先の記録（各タスクの「作業内容」の(c)）
*   各タスクの「4. 詳細作業内容」に、扱った表の行ごとに次の形で**1行ずつ**、漏れなく書く（最後の突き合わせタスクがこの形をスクリプトで数える。番号はバッククォートで囲み、直後に ` → ` を置く。1行に番号を2つ以上「→」付きで並べない。ほかの箇所では「`番号` →」の形を使わない）：
    *   `` `13-605` → `js/palette/ItemListPanel.js` `startNameEdit` ``
    *   `` `53-093` → `js/wiring/ItemListWiring.js` 先頭 ``
    *   `` `01-165` → `index.html` `#tool-select` の直前の HTML のコメント ``
    *   `` `01-001` → `index.html` 先頭の HTML のコメント ``
    *   `` `A3-4591` → 書かなかった（理由：`13-605` と同じ事実。`13-605` に書いた（`js/palette/ItemListPanel.js` `startNameEdit`）） ``
    *   `` `番号` → 書かなかった（理由：すでに書いてあった（`ファイル` `関数`）） `` ／ `` → 書かなかった（理由：担うのは `js/core/…`。5章へ） `` ／ `` → 書かなかった（理由：コードで確かめられなかった。確かめた範囲：…） ``
    *   表の移し先と違う所へ書いたときは `` `番号` → `実際に書いた先`（表の移し先：`…`） ``
    *   1つの表の行を複数の書き先・理由に分けたとき（`01-139`・`A1-043`・`A1-853`・`A1-920`・`A3-2181`・`A1-921`・`17-042`・`A1-813` などが当たる見当）も、その番号の行は1行だけにし、その1行の中に全部の書き先・理由を「；」で区切って並べる。同じ番号を2行に分けて書かない。1行の中で、ほかの番号の直後に ` → ` を置かない。例：
        *   `` `01-139` → 基準点・角度：`js/palette/OptionBarTransformGroup.js` `OptionBarTransformGroup`；比率の鍵・幅・高さ：`js/palette/OptionBarSizeGroup.js` `OptionBarSizeGroup` ``
*   要件3で直した経緯の行は、別に「経緯：`ファイル` `関数（または要素）`「直す前の語句」→ 直した／消した」の形で書く。

### 要件6: テストプレイ（発注者が行う）
*   エディタ（`index.html`）を開き、次がこれまでどおりできる（コメントだけの変更なので、ふるまいは何も変わらない）：左のツールバーで道具を切り替える、オプションバーの各まとまり（スタイル・位置・大きさ・変形・整列・角・分割・スナップ）を使う、メニューを開いて項目を選ぶ、右のパネルの列の見出しを折りたたむ・境目をドラッグする、図形の一覧で行を選ぶ・名前を変える・行をドラッグで並べ替える・目と鍵を切り替える、キャンバスの一覧で新規作成・切り替え・名前の変更をする、表示の切り替え（アウトライン・背景・グリッド・`Tab` でパネルを隠す・⛶ 全体表示）、ファイルを開く・インポートする・JSを出力する。
*   スプライトの確認のページ（`sprite-check.html`）を開き、出力したJSを読み込んで表示できる。
*   `?dev` を付けて開き、確認用ウィンドウが出る。

### 関連フォルダと論理クラス
*   **対象フォルダ**（どれもコメントだけを変える）:
    *   `./js/palette/` - 自己完結UI部品（DOM操作と通知だけ。import を持たない）。15ファイルのうち、対象の行を持つのは `ItemListPanel`・`MenuBar`・`OptionBarStyleGroup`・`OptionBarCornerGroup`・`CanvasPalette`・`SidePanelColumn`・`UnitSnapGroup`・`OptionBarPositionGroup`・`OptionBarTransformGroup`・`OptionBarSplitGroup`・`ToolPalette`・`DevPanel`・`ViewToggleGroup`・`OptionBarSizeGroup`・`OptionBarAlignGroup`（(3) の `A1-900`）。
    *   `./js/wiring/` - 配線（購読・DOMの取得・規則の結果の受け渡し）。6ファイルすべて（`ItemListWiring`・`ItemListRowDrag`・`MenuBarWiring`・`DisplayWiring`・`SidePanelWiring`・`ToolIconWiring`）。
    *   `./js/check/` - 確認用ページ。対象の行を持つのは `SpriteCheckPage` だけ（`SpriteCheckCanvas`・`SpriteCheckInspector` は対象の行・経緯が無いので変えない）。
    *   `./js/main.js`・`./index.html`・`./sprite-check.html`。
    *   `./test/` - 対象の行の移し先10ファイルと、経緯の残る6ファイル（`test/core/VectorModel.updateVertices.test.js`・`test/edit/CanvasFileOperations.elements.test.js`・`test/edit/CompoundPath.flow.test.js`・`test/shapes/PathJoinRules.test.js`・`test/io/CodeExporter.assembly.test.js`・`test/io/DocumentSerializer.roundtrip.test.js`）。
*   **関連する論理クラス**: 上の各ファイルのクラス・関数（`ItemListPanel`・`ItemListPanelOptions`・`MenuBar`・`OptionBar*Group`・`CanvasPalette`・`SidePanelColumn`・`UnitSnapGroup`・`ViewToggleGroup`・`ToolPalette`・`DevPanelActions`・`ItemListWiring`・`ItemListRowDrag`・`MenuBarWiring`・`DisplayWiring`・`SidePanelWiring`・`drawToolIcons`・`SpriteCheckPage`、`main.js` の `resizeAndRenderViews`・`syncLoadingCover`・`renderCurrentState`・`renderRulers`・`performUndo`・`performShapeAlign`・`performInvertSelection`・`syncOptionBarCornerGroup`・`syncOptionBarSizeGroup`・`?dev` の `onImport`）。読むだけ：`js/core/KeyboardShortcuts.js`（`SHORTCUT_BINDINGS`）・`js/core/MenuItemRules.js`（`MENU_DEFINITIONS`）・`js/core/FocusKeyYieldRules.js`・`js/core/HistoryManager.js`・`js/core/WindowManager.js`・`js/core/ShapeFactory.js`・`js/edit/ShapeExtentReader.js`・`js/io/SpriteSerializer.js` ほか。

### 参照する責務
*   各ファイルの責務は、そのファイルの先頭の責務定義（`head -4 〈ファイル〉`）を正とする。責務定義を書き直すときも、今のコードがしている範囲を超える責務を書かない。
*   主な対象の責務（先頭の責務定義から抜粋。計画時点）：
    *   `js/main.js`：各モジュールの初期化と連携（依存性の注入）。
    *   `ItemListPanel`：右端の図形の一覧のパネルの行の表示（差分の反映）・複合パスのボタンの表示・スクロール・サムネイル用 `<canvas>` の提供。図形・`VectorModel`・状態の持ち主に関与しない（表示・ロックの規則は持たない）。
    *   `MenuBar`：メニューバー（名前・プルダウン・項目・覆い）の DOM の生成と、開閉・項目の状態の表示、押下・ホバーの通知。開閉の判断と項目の処理はコールバックへ委譲。
    *   `OptionBarStyleGroup`・`OptionBarPositionGroup`・`OptionBarSizeGroup`・`OptionBarTransformGroup`・`OptionBarAlignGroup`・`OptionBarCornerGroup`・`OptionBarSplitGroup`：オプションバーの各まとまり（`#option-*-group`）の表示と操作の通知（DOM操作専任。図形データ・選択状態・判定に関与しない）。`OptionBarCornerGroup` は区間の「直線に」「曲線に」のボタンと「角」のチェックボックスを持つ。
    *   `CanvasPalette`：キャンバス一覧・名前の変更・削除・ファイルを選ぶ小窓の入口・保存状態とファイル操作の通知の表示の DOM 操作。操作の実行・行のロックの判定はコールバック・規則の関数へ委譲。
    *   `SidePanelColumn`：右のパネルの列の DOM の取得・見出しと境目のイベントの通知・開閉と境目の可否のクラス・高さの書き込み・実測値の読み取り。パネルの中身・高さの規則・折りたたみの状態は知らない。
    *   `ToolPalette`：左のツールバーのツールのボタンの click 購読と `.active` の排他制御。`UnitSnapGroup`・`ViewToggleGroup`：ステータスバーのスナップ・表示の切り替えのボタンの表示と通知。`DevPanel`：`?dev` の確認用ウィンドウの DOM 操作（コールバックの結果を表示）。
    *   `ItemListWiring`：図形の一覧の配線（規則の結果を `model`・パネル・`itemStateEditor`・`compoundPathEditor` へ渡す橋渡し）。保存しない一時的な値だけを持つ。`ItemListRowDrag`：一覧の行のドラッグの進行（判定・計算は `ListDragRules`）。`MenuBarWiring`：メニューバーの配線と開閉の状態の保持（判定は `core/`、DOM は `palette/MenuBar`、処理は注入された関数）。`DisplayWiring`：ステータスバー・表示の切り替え・スナップ・左右のパネルの表示・全体表示の配線。`SidePanelWiring`：右のパネルの列の配線（一時的な状態を持ち、保存・履歴に入れない）。`ToolIconWiring`：「選択」「頂点の選択」のボタンへスプライトJSを描いた `<canvas>` を入れる配線。
    *   `SpriteCheckPage`：確認用ページの起動と、ファイルの選択から表示までの流れと、表示中のスプライトの保持。選んだJSはこのページで実行される。
    *   `index.html`・`sprite-check.html`：先頭の責務定義は無い（今回、先頭の HTML のコメントを新しく置く）。`index.html` の CSS のコメントには「画面の領域の寸法の唯一の定義箇所」などの約束が既にある。
*   開発資料（`PROJECT_ARCHITECTURE.md`）は冒頭の「記載基準」（1〜17行）と、表の行が指す行だけを読む。`_doc/arch/` も表の行が指す行だけを読む。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし（今回は資料・`_doc/arch/`・行き先の表を変えない。資料の書き直しは後のサブフェイズで行う）。

## 3. タスクリスト
各実装タスクの作業内容は、共通して次の(a)〜(e)を含む（手順の詳細は2章）。
(a) 扱う表の行ごとに、元の資料の該当する行を読み、移し先のコメントと対象の処理（中身と呼び出し元・使い手）を読んで、書く事実をコードで確かめてから書く（要件1・2）。(b) 差分がコメントだけであることを2章のコマンド（`.js`）・スクリプト（`index.html`・`sprite-check.html`）で確かめ、`node --test` が全件合格することを確かめる（要件4）。(c) RESの詳細作業内容に、表の行ごとの書いた先を2章の形で漏れなく書く（要件5）。(d) コード修正完了後、JSDocコメントの記載漏れがないことを確認する（触れた関数・型の JSDoc に `@param`・`@returns` の欠けが無いこと）。(e) タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させ、タスクを [x] にする。
各行の書式：`番号`（元の資料の行・表の移し先）。元の資料は2章 要件1の手順1のとおり。行番号は計画時点（コミット `ed6a237`）のもので、前のタスクで同じファイルに触れていれば、ずれるので関数名・文言で探す。

*   [x] タスク1: `index.html`（28行。(3) の `A1-892` を含む）
    *   **対象ファイル** :
        *   `./index.html` :（更新・コメントのみ。先頭の HTML のコメント（新設）、`<style>` の中の CSS のコメント（`:root`・`.toolbar`・`.toolbar-row`・`.toolbar, .status-bar`・`.ruler`・`.left-toolbar`・`.icon-btn canvas`・`.float-window`・`.side-panel-column`・`.item-row-thumbnail` など）、`<body>` の中の HTML のコメント（`#toolbar` の2行目・`#option-align-group`・`#tool-select`・`#side-panel-column`・`#canvas-list-panel`・`#canvas-open-file-input`／`#canvas-import-file-input` などの直前））
    *   **作業内容** :
        *   扱う表の行（28行）：
            *   先頭・ファイル全体（`01_index_html.md`）：`01-001`（1・先頭）・`01-002`（1・先頭）・`01-003`（1・先頭）・`01-022`（2・先頭。`--canvas-area-top`・左端の2行。`:root` の CSS のコメントの方が合えばそこへ）・`01-047`（3・先頭。省略メニューは無い）・`01-066`（4・先頭。アイコンはボタンの中身の1か所だけ）・`01-095`（6・先頭。ステータスバーの右側へ足すとき）・`01-150`（12・先頭。左のツールバーに見出し・`×` は無い）・`01-508`（15・先頭。整列・分布のボタンの記号。表は `#option-align-group` の8ボタンの直前）・`01-521`（15・先頭。オプションバーの初期値を HTML に書かない理由。表は `<body>` のオプションバーの前）・`01-621`（23・先頭。表は `.item-row-thumbnail` の CSS の直前）・`01-687`（26・先頭。パネルを足す手順。表は `#side-panel-column` の直前）
            *   要素・CSS の規則（`01_index_html.md`）：`01-073`（4・`.icon-btn canvas`）・`01-107`（8・`.float-window`・`body.float-windows-hidden .float-window`）・`01-165`（12・`#tool-select`）・`01-168`（13・`#canvas-list-panel`）・`01-175`（14・`#canvas-open-file-input`・`#canvas-import-file-input`）・`01-176`（14・同。`accept` から `.json` を外さない理由）・`01-182`（2・`.ruler`）・`01-183`（3・`.toolbar, .status-bar`・`.ruler`）・`01-184`（12・`.left-toolbar`）
            *   ほかの資料：`10-021`（`10_ShapeFactory.md` 8・表の移し先は `js/core/ShapeFactory.js` `SHAPE_REGISTRY`。今回のファイルの分が残るかを確かめる）・`13-051`（`13_palette.md` 17・`.toolbar-row`・`.toolbar-group` の CSS のコメント）・`13-053`（17・`.toolbar-row` の CSS のコメント）・`13-501`（74・`.toolbar` の CSS のコメント）・`13-508`（74・`.side-panel-column` の CSS のコメント）・`A1-043`（`PROJECT_ARCHITECTURE.md` 23・先頭）
            *   (3)：`A1-892`（`PROJECT_ARCHITECTURE.md` 375「`Shift`+`H`・`Shift`」の「オプションバーの出し分けと折りたたみは無い」の部分・`#toolbar` の2行目でまとまりを並べている行の前の HTML のコメント）
        *   同じ事実の組（2章）：`01-182`・`01-183`、`01-184`（→ `A3-6082`。タスク8で書く）、`A1-043`（後半）・`01-168`（→ `13-515`。タスク8で書く）、`01-687`（`A1-952`・`A3-6026` はタスク8で同じ事実として記録）、`13-051`・`13-053`・`13-501`、`01-066`（例外の `#tool-select`・`#tool-vertex` は `ToolIconWiring` が入れることもここに書き、`39-016`（タスク6）は重ねない）。
        *   確かめること：`13-501`（ツールバーは削除・結合・取り消し/やり直し等の頻繁に使う操作を置く場所）と `A1-043`（それらのボタンは `index.html` に置かない）が今のツールバー（1行目＝メニューバー、2行目＝オプションバー）と合うか。合わなければ実コードの事実（それらはメニューの項目・キーで行い、ボタンは置かない など）を書き、5章に挙げる。`01-165` は `InputTracker` の初期モードと起動時の `applyMode(OperationMode.SELECT)` を `js/core/InputTracker.js`・`js/main.js` で確かめる。`01-175`・`01-176` は `js/io/DocumentFileIO.js` の拡張子の照合で確かめる（`.json` を読むことは `DocumentFileIO` に済み。`index.html` には `accept` を外さない理由だけ）。`01-107` は該当の CSS の宣言（`display` の有無）で確かめる。`01-003`（CSS のコメントの見積もりの数値は正本でない）は、計画時点934行の「ツールバーの各行の幅の見積もり」などを指す約束として先頭に書く（見積もりの数値自体を確かめた事実として書き足さない）。`01-508` は「仮のもの」と書かず、記号が文字で環境によって絵文字表示になり大きさがそろわないことがある、の今の形で書く。`01-687` の手順は、`#side-panel-column` の中の境目とパネルの並び、`SidePanelColumn`・`SidePanelWiring`・`core/SidePanelLayoutRules` が子の並びから読むことをコードで確かめて書く。`10-021` は `js/core/ShapeFactory.js` の計画時点55行で足りれば書かない。`13-508` は組にせず、`.side-panel-column` の CSS のコメントに置き方の方針（頻繁には使わない機能は右のパネルの列へパネルを足して置く）だけを書く（`13-501` と対の事実。足す手順は `01-687` の HTML のコメントに任せて写さない）。
        *   直す経緯（要件3）：`index.html:20`（`--item-list-width` の行末のコメント）・`:456`（「中身の入れ替えは後のサブフェイズ」）・`:488`（「仮のもの」）。
        *   上の(a)〜(e)を行う（(b) はスクリプトで `index.html` が `OK`）。

*   [x] タスク2: `js/main.js`（26行。(2) の `A3-5064`・(3) の `A1-944` を含む）
    *   **対象ファイル** :
        *   `./js/main.js` :（更新・コメントのみ。先頭の責務定義、`DOMContentLoaded` の直前のコメント、`resizeAndRenderViews`・`syncLoadingCover`・`renderCurrentState`・`renderRulers`・`performUndo`・`performShapeAlign`・`performInvertSelection`・`syncOptionBarCornerGroup`・`syncOptionBarSizeGroup` の JSDoc、`?dev` の `onImport` のコメント、`MenuBarWiring` に渡す `toggleCompound` のコマンドのコメント、経緯の残るコメント）
    *   **作業内容** :
        *   扱う表の行（26行）：
            *   先頭（`02_main.md`）：`02-001`（1・先頭）・`02-002`（2・先頭）・`02-703`（88・先頭（持たないもの））・`02-704`（88・同）・`02-749`（92・同）。3行に収まらない分は `DOMContentLoaded` の直前のコメント（計画時点69行）に書く（表の移し先：先頭）。`02-703`（操作モードの判定は無い）は `applyMode`・`ensureSelectMode` などがある今の `main.js` で何を指すかを元の資料88行で確かめ、成り立つ形で書く（成り立たなければ5章へ）。`02-704`（`model.deleteShapes` を直接呼ばない）・`02-749`（取り消し・やり直し・削除・結合の押せる/押せないの同期関数は無い）は `Grep` で確かめる。
            *   `resizeAndRenderViews`：`01-040`（`01_index_html.md` 2）・`02-797`（`02_main.md` 96）・`02-799`（96）・`A3-4611`（`PROJECT_ARCHITECTURE.md` 1034）・`A3-4614`（1034）
            *   `syncLoadingCover`：`01-146`（`01_index_html.md` 11）・`A3-023`（549）・`A3-033`（549）
            *   そのほかの関数：`02-691`（`02_main.md` 87・`performUndo`）・`A3-3297`（937・`performUndo`）・`24-022`（`24_CanvasCursorTracker.md` 6・`renderRulers`）・`A2-1027`（521・選択の反転の関数＝`performInvertSelection`）・`A3-034`（550・`renderCurrentState`。常時ループを持たないことが `js/core/CanvasManager.js` にすでにあれば重ねない）・`A3-3166`（907・`performShapeAlign`）・`A3-3510`（943・`syncOptionBarCornerGroup`）・`A3-4140`（1004・`syncOptionBarSizeGroup`）・`A3-4212`（1018・`syncOptionBarSizeGroup`）
            *   前のサブフェイズで書いた行：`01-596`（`01_index_html.md` 21・表の移し先は `js/core/WindowManager.js` `WindowManager`）・`A3-588`（603・表の移し先は `js/core/HistoryManager.js` `HistoryManager`）。今回のファイルの分が残るかを確かめる（2章 要件1の手順6）。
            *   (2)：`A3-5064`（`PROJECT_ARCHITECTURE.md` 1052・`?dev` の `onImport`。2章の確かめ方に従い、成り立たなければ書かない）
            *   (3)：`A1-944`（375「図形を選んだ状態から1回の操作で複合」・`MenuBarWiring` に渡す `toggleCompound` のコマンドのコメント。2章の確かめ方）
        *   同じ事実の組（2章）：`01-040`・`02-799`・`A3-4614`（タスク6の `A3-509`・`A3-2163` もここに書く）、`02-797`・`A3-4611`、`02-691`・`A3-3297`（`performRedo` の既存の注意と重ねない）。`A2-1027` はクリック・範囲選択・全選択が変えられる図形だけを対象にすることを、`js/core/SelectionRules.js`・`InputTracker` などの JSDoc にすでにあるか確かめ、あれば `performInvertSelection` には反転の分だけを書く。`A3-3166` は「重なり順と同じ」を書くなら `performShapeOrder` の今のコメントで確かめる。`A3-4140` の「`unitSnapSettings.onChange` と同じ形」は今の形（`transformInputSettings.onChange` に同期関数を登録する）で書く。
        *   直す経緯（要件3）：`js/main.js:88`・`:429`（「今どおり捨てる」）・`:489`・`:538`・`:630`・`:1090`。`:1197〜1200` は直さない。
        *   上の(a)〜(e)を行う。

*   [x] タスク3: 図形の一覧の配線（`ItemListWiring`・`ItemListRowDrag`）（23行）
    *   **対象ファイル** :
        *   `./js/wiring/ItemListWiring.js` :（更新・コメントのみ。先頭の責務定義、`ItemListWiring` のクラス・`constructor`・`#handleRowHover`・`#resolveCompoundButtonState`・`isCompoundToggleAvailable` の JSDoc）
        *   `./js/wiring/ItemListRowDrag.js` :（更新・コメントのみ。先頭の責務定義、`ItemListRowDrag` のクラス・`press`・`cancel`・`#handleEnd` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（23行）：
            *   `ItemListWiring`（17行）：`49-033`（`49_ListSelectionRules.md` 6・クラス）・`53-049`（`53_ItemListWiring.md` 5・`#handleRowHover`）・`53-053`（7・`#resolveCompoundButtonState`）・`53-056`（7・同）・`53-064`（9・`isCompoundToggleAvailable`）・`53-069`（11・クラス）・`53-093`（16・先頭）・`53-098`（17・`constructor`）・`53-108`（17・`#handleRowHover`）・`A1-921`（375・クラス）・`A1-923`（375・クラス）・`A2-1072`（529・クラス）・`A3-2275`（813・クラス）・`A3-4547`（1028・クラス（コンストラクタの JSDoc））・`A3-4585`（1032・同）・`A3-4598`（1033・同）・`A3-4632`（1036・クラス）
            *   `ItemListRowDrag`（6行）：`56-014`（`56_ItemListRowDrag.md` 7・`cancel`）・`56-025`（14・先頭）・`A3-4666`（1039・`press`）・`A3-4697`（1041・`cancel`）・`A3-4700`（1041・クラス）・`A3-5079`（1054・`press`）
        *   同じ事実の組（2章）：`49-033`・`53-069`・`A1-921`（前半）・`A2-1072`、`53-053`・`53-056`、`53-098`・`A3-4598`（タスク4の `13-609`・`A3-1045` もここに書く）、`56-014`・`A3-4697`、`A3-4666`・`A3-5079`（タスク4の `53-104`・`56-022` の仕組みの分もここに書く）。`A1-921`（後半：一覧のスクロール位置の保存は無い）は保存先を持たないことをコードで確かめる。`53-093`・`56-025`（置き場所の理由）は先頭の3行に収め、収まらなければクラスの JSDoc に書く（`56-025` は `ItemListWiring` との分け方として今の形で書き、「切り出した」の経緯の言い方にしない）。`53-108` の「`queryExists` は `getShapes()`＝全部で引く」はコードで確かめる。`A3-4547`（`devicePixelRatio` の変化を含む `resize`）は、倍率がサムネイルのキーに入ることが `ThumbnailRules` の JSDoc にあるので重ねず、`window` の `resize` で描き直すことだけを書く。
        *   直す経緯（要件3）：`js/wiring/ItemListRowDrag.js:186`（「続くclickは今までどおり」）。
        *   上の(a)〜(e)を行う。

*   [x] タスク4: 図形の一覧のパネル（`ItemListPanel`）（27行。(3) の `A1-920` を含む）
    *   **対象ファイル** :
        *   `./js/palette/ItemListPanel.js` :（更新・コメントのみ。先頭の責務定義、`ItemListPanelOptions` の typedef（`onRowPress`・`onRowHover`）、`ItemListPanel` のクラス・`render`・`getSelectedRowIds`・`startNameEdit`・`cancelNameEdit`・`#finishNameEdit` の JSDoc）
        *   `./js/wiring/ItemListWiring.js` :（更新・コメントのみ。`A1-920` のダブルクリックの分だけ。名前の編集の開始の処理で `canStartNameEdit` に `hasModifier` を渡す箇所のコメント）
    *   **作業内容** :
        *   扱う表の行（27行）：
            *   `ItemListPanel`（26行）：`13-554`（`13_palette.md` 88・`getSelectedRowIds`）・`13-588`（91・クラス）・`13-590`（91・`render`）・`13-591`（91・`render`）・`13-593`（92・`ItemListPanelOptions`（`onRowPress`））・`13-601`（92・`ItemListPanelOptions`（`onRowHover`））・`13-604`（93・`startNameEdit`）・`13-605`（93・`startNameEdit`）・`13-609`（93・`startNameEdit`）・`13-611`（93・`cancelNameEdit`）・`13-613`（94・クラス）・`33-019`（`33_FocusKeyYieldRules.md` 7・`startNameEdit`）・`53-096`（`53_ItemListWiring.md` 17・`render`）・`53-104`（17・`ItemListPanelOptions` の `onRowPress`）・`56-022`（`56_ItemListRowDrag.md` 12・同）・`A1-919`（375・先頭）・`A1-1105`（379・先頭）・`A3-1045`（658・クラス「名前の編集」）・`A3-4548`（1028・`render`）・`A3-4570`（1030・クラス）・`A3-4580`（1032・クラス）・`A3-4591`（1033・`startNameEdit`）・`A3-4600`（1033・`render`）・`A3-4637`（1037・クラス）・`A3-4705`（1041・クラス）・`A3-4709`（1033・`#finishNameEdit`）
            *   (3)：`A1-920`（375「名前の編集から`Tab`で次の行の名」・欄の作り方は `startNameEdit`、ダブルクリックの分は `ItemListWiring` の名前の編集の開始の処理。2章の確かめ方）
        *   同じ事実の組（2章）：`13-588`・`A1-1105`・`A3-4705`、`13-591`・`53-096`・`A3-4548`、`13-601`・`A3-4580`、`13-605`・`A3-4591`、`13-604`・`A1-920`（`maxlength` の分）、`13-609`・`A3-1045`（→ `53-098`。タスク3で書いた）、`53-104`・`56-022`（仕組みは → `A3-4666`。タスク3で書いた。パネル側の事実だけを足す）。`13-611`（キャンバスの切り替えで呼ぶ理由）は呼び出し側の `js/wiring/ItemListWiring.js` の計画時点173行のコメント「キャンバスを切り替えてもidが同じ図形があり得るため、編集中の名前は捨てる」にすでにあるので、`cancelNameEdit` には重ねない見当（足りない分だけ）。`A1-919`・`A1-1105`（表の移し先は先頭）は、先頭の3行に収まらなければクラスの JSDoc に書く。`A1-919` の「無い」機能（一覧の幅の変更・検索・絞り込み・行を右クリックしたメニュー・すべて折りたたむ/開くボタン）は `index.html`・`js/` の `Grep` で確かめる。`33-019`（`Esc` の伝播を止める理由）は `startNameEdit` の `keydown` の処理で確かめる。
        *   上の(a)〜(e)を行う（`ItemListWiring.js` も(b)の確かめに含める）。

*   [x] タスク5: メニューバー（`MenuBar`・`MenuBarWiring`）（20行。(2) の `A3-6153` を含む）
    *   **対象ファイル** :
        *   `./js/palette/MenuBar.js` :（更新・コメントのみ。先頭の責務定義、`MenuBar` のクラスの JSDoc（■構成・■操作・■表示））
        *   `./js/wiring/MenuBarWiring.js` :（更新・コメントのみ。先頭の責務定義、`MenuBarWiring` のクラス・`constructor` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（20行）：
            *   `MenuBar`（13行）：`13-532`（`13_palette.md` 80・クラス）・`13-537`（83・クラス「操作」）・`13-539`（83・クラス「構成」）・`13-541`（84・クラス）・`A1-956`（375・先頭）・`A1-959`（375・クラス）・`A1-962`（375・クラス）・`A3-170`（565・クラス（覆いの `mousedown`））・`A3-6133`（1106・クラス■操作）・`A3-6137`（1107・クラス■操作）・`A3-6167`（1113・クラス■操作）・`A3-6169`（1113・クラス■表示）・(2) `A3-6153`（`PROJECT_ARCHITECTURE.md` 1112・クラス。`A1-958` の✓の分を含む）
            *   `MenuBarWiring`（7行）：`75-028`（`75_MenuBarWiring.md` 3・クラス■状態）・`75-009`（5・`constructor`）・`75-019`（11・クラス）・`75-020`（12・先頭）・`A1-1188`（383・先頭）・`A3-015`（543・クラス■項目の状態）・`A3-2025`（761・クラス）
        *   同じ事実の組（2章）：`13-537`・`A3-6133`、`A1-959`・`A3-6137`、`A1-962`・`A3-6169`、`13-532`・`13-541`（重ならない分）、`A3-015`・`A3-2025`、`75-020`・`A1-1188`（別の事実。先頭に収まらなければクラスの JSDoc）。`A1-956`（上端の2行の中身の入れ替えは無い）は、タスク1で `index.html:456` の「中身の入れ替えは後のサブフェイズ」を消したことを前提に、`MenuBar` の先頭（3行）かクラスの JSDoc に書く（`MenuBar` が担わない部分＝オプションバーの行の分が残るなら、今回のファイルの中のより適切な所を選び、書いた先を記録する）。`A3-6169` の「4つのメニューは左端にあり、項目は最大12行」は `MENU_DEFINITIONS` の今の項目数で確かめ、変わり得る数は書かない判断も可。`A3-6153` は2章の確かめ方に従う。`A1-958` の✓の分は、`MenuBar` のクラスの JSDoc に仕組みだけ（✓は `itemStates` の `checked` に従って描くだけで、どの項目に付くかは `core/MenuItemRules` が決める）を書き、「複合パスの項目は✓を持たない」は `MenuBar` に書かない（項目ごとの✓の有無は `core/MenuItemRules` の `MENU_DEFINITIONS` の `checkable` が持つ事実なので）。その点は5章に挙げるだけにする（計画時点で挙げてある）。`75-020` の置き場所の理由は「`wiring/DisplayWiring`・`wiring/SidePanelWiring` と同じく」のような他ファイルとの比較を短くし、今の理由（購読・DOM の取得・規則の結果の受け渡しと開閉の状態の保持を持つ）を書く。
        *   上の(a)〜(e)を行う。

*   [x] タスク6: 表示・右のパネルの列・ツールのアイコンの配線（`DisplayWiring`・`SidePanelWiring`・`ToolIconWiring`）（22行。(2) の `A3-5634`・`A3-6085` を含む）
    *   **対象ファイル** :
        *   `./js/wiring/DisplayWiring.js` :（更新・コメントのみ。`syncAll`・`#syncCursorReadout`・`#syncViewToggleGroup`・`#syncUnitSnapGroup`・`#syncFloatWindowVisibility`・`#fitViewToShapes` の JSDoc、計画時点91行のコメント）
        *   `./js/wiring/SidePanelWiring.js` :（更新・コメントのみ。先頭の責務定義、`SidePanelWiring` のクラス・`constructor`・`#handleSplitterPress` の JSDoc）
        *   `./js/wiring/ToolIconWiring.js` :（更新・コメントのみ。先頭の責務定義、`drawToolIcons` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（22行）：
            *   `DisplayWiring`（10行）：`01-082`（`01_index_html.md` 5・`#syncViewToggleGroup`）・`01-089`（6・`#syncUnitSnapGroup`）・`02-780`（`02_main.md` 94・`syncAll`）・`25-010`（`25_ViewFitRules.md` 6・`#fitViewToShapes`）・`A3-509`（567・`#syncFloatWindowVisibility`）・`A3-2159`（784・同）・`A3-2163`（784・同）・`A3-2171`（785・`#fitViewToShapes`）・`A3-2593`（836・`#syncCursorReadout`）・(2) `A3-5634`（`PROJECT_ARCHITECTURE.md` 1085・`#fitViewToShapes`。2章の確かめ方）
            *   `SidePanelWiring`（6行）：`02-806`（`02_main.md` 97・クラス）・`72-013`（`72_SidePanelWiring.md` 7・`#handleSplitterPress`）・`72-031`（13・先頭）・`72-033`（14・`constructor`）・`72-035`（14・`#handleSplitterPress`）・(2) `A3-6085`（`PROJECT_ARCHITECTURE.md` 1098・クラス。2章の確かめ方）
            *   `ToolIconWiring`（6行）：`02-053`（`02_main.md` 18・`drawToolIcons`）・`39-015`（`39_ToolIconWiring.md` 7・`drawToolIcons`）・`39-016`（8・`drawToolIcons`）・`A1-853`（375・`drawToolIcons`）・`A2-637`（461・先頭）・`A3-2722`（859・`drawToolIcons`）
        *   同じ事実の組（2章）：`01-082`・`01-089`・`02-780`（理由は `syncAll` に1回）、`A3-509`・`A3-2163`（→ `01-040`。タスク2で書いた）、`25-010`・`A3-2171`・`A3-5634`（別の事実）、`39-015`・`A1-853`（後半）、`39-016`・`A1-853`（前半）（→ `index.html` の `01-066` に例外まで書いてあれば、`drawToolIcons` には自分の働きのうち無い分だけ）。`02-780` の「🧲 の文字と `title` は `index.html` にある」は `index.html` で確かめる。`72-033` は `main.js` の節の番号を書かず「`main.js` での生成時（`canvasLibrary.start()` の前）」の形で書き、知らせの欄が `index.html` で `hidden` であることを確かめる。`02-806` は `Tab` の隠す/出すが `visibility: hidden` で `relayout()` を呼ばないことを `index.html` の CSS と `main.js`・`DisplayWiring` の購読で確かめる。`02-053` は「Phase 08-02a」を書かない。`A3-2722` の「Photoshop と同じ色の約束」は約束の中身（黒い矢印＝選択、白い矢印＝頂点の選択）を書き、スプライトの色を `asset/sprite/select-arrow.js`・`vertex-arrow.js` で確かめる（読むだけ）。`A2-637` は先頭の3行に収まらなければ `drawToolIcons` に書く。
        *   直す経緯（要件3）：`js/wiring/DisplayWiring.js:91`・`:174`。
        *   上の(a)〜(e)を行う。

*   [x] タスク7: オプションバーのまとまり（`OptionBarStyleGroup`・`OptionBarCornerGroup`・`OptionBarPositionGroup`・`OptionBarTransformGroup`・`OptionBarSizeGroup`・`OptionBarSplitGroup`・`OptionBarAlignGroup`）（28行。(3) の `A1-856`・`A1-868`・`A1-877`・`A1-878`・`A3-1209`・`A1-900` を含む）
    *   **対象ファイル** :
        *   `./js/palette/OptionBarStyleGroup.js` :（更新・コメントのみ。先頭の責務定義、`OptionBarStyleGroup` のクラス・`render`・`#renderColor` の JSDoc）
        *   `./js/palette/OptionBarCornerGroup.js` :（更新・コメントのみ。先頭の責務定義、`OptionBarCornerGroup` のクラスの JSDoc）
        *   `./js/palette/OptionBarPositionGroup.js` :（更新・コメントのみ。`OptionBarPositionGroup` のクラスの JSDoc）
        *   `./js/palette/OptionBarTransformGroup.js` :（更新・コメントのみ。`OptionBarTransformGroup` のクラスの JSDoc）
        *   `./js/palette/OptionBarSizeGroup.js` :（更新・コメントのみ。`OptionBarSizeGroup` のクラスの JSDoc）
        *   `./js/palette/OptionBarSplitGroup.js` :（更新・コメントのみ。`OptionBarSplitGroup` のクラスの JSDoc）
        *   `./js/palette/OptionBarAlignGroup.js` :（更新・コメントのみ。主なクラスの JSDoc）
    *   **作業内容** :
        *   扱う表の行（28行）：
            *   `OptionBarStyleGroup`（8行）：`01-181`（`01_index_html.md` 4・クラス）・`13-002`（`13_palette.md` 1・クラス）・`13-044`（15・クラス）・`13-045`（15・`#renderColor`）・`13-049`（15・クラス）・`A1-818`（375・先頭）・`A1-820`（375・先頭）・`A3-1655`（749・`render`）
            *   `OptionBarCornerGroup`（9行）：`01-533`（`01_index_html.md` 15・クラス「■まとまりの構成」）・`13-116`（`13_palette.md` 59・クラス）・`13-121`（61・クラス）・`A3-1682`（752・先頭）・`A3-3539`（951・クラス）・`A3-3595`（965・クラス）・(3) `A1-856`（375「区間の切り替えのハイライト表示、区間」・クラス）・(3) `A1-868`（375「角の点をキャンバス上で見分ける表示・」・クラス）・(3) `A1-877`（375「曲線の方向のハンドル（曲がり方を持つ」・クラス）
            *   `OptionBarPositionGroup`（3行）：`A3-3096`（886・クラス）・`A3-3102`（889・クラス）・`A3-3121`（893・クラス）
            *   `OptionBarTransformGroup`・`OptionBarSizeGroup`（3行）：`01-139`（`01_index_html.md` 10・基準点・角度は `OptionBarTransformGroup`、比率の鍵・幅・高さは `OptionBarSizeGroup`）・`13-099`（`13_palette.md` 48・`OptionBarTransformGroup`）・`13-089`（41・`OptionBarSizeGroup`）
            *   `OptionBarSplitGroup`（4行）：`13-132`（`13_palette.md` 68・クラス）・`13-136`（70・クラス）・(3) `A1-878`（375「パスを開く／閉じる専用のボタン・キー」・クラス）・(3) `A3-1209`（699「閉じたパスを開く」・クラス）
            *   `OptionBarAlignGroup`（1行）：(3) `A1-900`（375「左のツールバー等への微調整のボタンの」・主なクラス）
        *   同じ事実の組（2章）：`13-002`・`A1-818`、`13-049`・`A1-820`（表の移し先は先頭。3行に収まらなければクラスの JSDoc）、`13-044`・`A3-1655`、`13-121`・`A3-3595`、`13-116`・`A3-1682`（重なる理由は1回）・`13-132`（`OptionBarSplitGroup` 側の「角のまとまりの責務に入れない」理由。`13-116`・`A3-1682` と同じ理由なら一方に書き、他方は参照か同じ事実の記録）、`A1-878`・`A3-1209`（1か所）・`13-136`。`01-181`・`13-089`・`01-139` の `aria-pressed`・`Space`・キーの事実は `FocusKeyYieldRules`・`SHORTCUT_BINDINGS` で確かめ、規則の中身を写さない。`13-121`・`A3-3595` の「既存のボタンと同じふるまい」は、比べる相手（ほかのまとまりのボタンの `Enter`）を今の形で書く（「既存の」は今あるボタンを指すので経緯に当たらないが、「23. のチェックボックス」のような資料の節の番号は書かない）。`A3-3539`（許容）は今の動きとして書く。`A3-3096` の `step="any"` は `index.html` で確かめる。`A3-3102` はブラウザの欄の取り消しになることを、`KeyboardShortcuts` が文字の入力欄の `Ctrl`+`Z` を譲ること（`isTextInputElement` など）で確かめる。(3) の4行の確かめ方は2章。
        *   直す経緯（要件3）：`js/palette/OptionBarCornerGroup.js:41`・`js/palette/OptionBarSplitGroup.js:31`（「`Ctrl`なしのショートカットを今どおりにするため」）。
        *   上の(a)〜(e)を行う。

*   [x] タスク8: そのほかのUI部品（`CanvasPalette`・`SidePanelColumn`・`UnitSnapGroup`・`ViewToggleGroup`・`ToolPalette`・`DevPanel`）（19行。(2) の `A3-6082` を含む）
    *   **対象ファイル** :
        *   `./js/palette/CanvasPalette.js` :（更新・コメントのみ。先頭の責務定義、`CanvasPalette` のクラスの JSDoc）
        *   `./js/palette/SidePanelColumn.js` :（更新・コメントのみ。先頭の責務定義、`SidePanelColumn` のクラスの JSDoc）
        *   `./js/palette/UnitSnapGroup.js` :（更新・コメントのみ。`UnitSnapGroup` のクラスの JSDoc）
        *   `./js/palette/ViewToggleGroup.js` :（更新・コメントのみ。`ViewToggleGroup` のクラスの JSDoc）
        *   `./js/palette/ToolPalette.js` :（更新・コメントのみ。`ToolPalette` のクラスの JSDoc）
        *   `./js/palette/DevPanel.js` :（更新・コメントのみ。`DevPanelActions` の typedef）
    *   **作業内容** :
        *   扱う表の行（19行）：
            *   `CanvasPalette`（5行）：`01-173`（`01_index_html.md` 14・クラス）・`13-515`（`13_palette.md` 75・先頭）・`13-523`（77・クラス）・`13-524`（77・クラス）・`A1-1113`（379・先頭）
            *   `SidePanelColumn`（5行）：`01-674`（`01_index_html.md` 26・クラス「■構成」）・`13-630`（`13_palette.md` 103・クラス）・`A1-952`（375・先頭）・`A3-6026`（1092・クラス）・`A3-6028`（1092・クラス■構成）
            *   `UnitSnapGroup`（4行）：`01-132`（`01_index_html.md` 10・クラス）・`13-067`（`13_palette.md` 27・クラス）・`A3-2585`（835・クラス）・`A3-2774`（835・クラス）
            *   `ViewToggleGroup`（1行）：`13-058`（`13_palette.md` 21・クラス）
            *   `ToolPalette`（3行）：`A1-953`（375・クラス）・`A3-2181`（787・クラス）・(2) `A3-6082`（`PROJECT_ARCHITECTURE.md` 1097・クラス。2章の確かめ方）
            *   `DevPanel`（1行）：`13-038`（`13_palette.md` 10・`DevPanelActions`）
        *   同じ事実の組（2章）：`13-515`・`A1-1113`（タスク1の `A1-043`（後半）・`01-168` もここに書く）、`01-674`・`A3-6028`・`A3-2181`（後半）、`A1-952`・`A3-6026`（→ `01-687`。タスク1で書いた）、`13-067`・`A3-2585`、`A3-6082`（タスク1の `01-184` もここに書く）。`13-515`・`A1-1113` の「作業ファイルの出力は無い」は `js/edit/CanvasFileOperations.js` にすでにあれば重ねない。`13-524` の「一覧の初期の高さ＝5行と最小の高さ＝1行は `index.html` の CSS の変数」は `index.html` の変数で確かめ、数を CSS と2か所に書かない（変数名を指す）。`13-523` は読み込みの判定が `CanvasFileOperations`、空の名前などの受理判定が `CanvasLibrary` にあることを確かめ、`CanvasPaletteActions` の `onRename` の既存の記述と重ねない。`A3-2774`（押した直後でも `Ctrl` なしのショートカットは働く）は `FocusKeyYieldRules` の `isSpaceYieldedElement` などで確かめる。`13-038` は `DevPanel` が `onImport` の例外を捕捉しないと結果表示が更新されないことを `DevPanel` のボタンの処理で確かめ、`js/main.js` の計画時点1171行「本コールバックから例外を漏らさないこと（DevPanelは捕捉しない）」と重ねない（`DevPanelActions` には部品側の事実＝捕捉しない・漏れると結果表示が更新されない、を書く）。
        *   上の(a)〜(e)を行う。

*   [x] タスク9: 確認用ページとテスト（`sprite-check.html`・`SpriteCheckPage`・`test/`）（20行と、`test/` の経緯）
    *   **対象ファイル** :
        *   `./sprite-check.html` :（更新・コメントのみ。先頭の HTML のコメント（新設））
        *   `./js/check/SpriteCheckPage.js` :（更新・コメントのみ。先頭の責務定義、`SpriteCheckPage` のクラスの JSDoc）
        *   `./test/core/KeyboardShortcuts.keydown.test.js`・`./test/edit/TransformInputRules.test.js`・`./test/io/DocumentFileIO.test.js`・`./test/io/CodeExporter.test.js`・`./test/check/SpriteCheckInspector.test.js`・`./test/shapes/Ellipse.test.js`・`./test/edit/ShapeAlignEditor.test.js`・`./test/io/DocumentSerializer.migration.test.js`・`./test/edit/ShapeStyleEditor.test.js` :（更新・コメントのみ。先頭のコメント。`SpriteCheckInspector.test.js` は25行のコメントも）
        *   `./test/core/VectorModel.updateVertices.test.js`・`./test/edit/CanvasFileOperations.elements.test.js`・`./test/edit/CompoundPath.flow.test.js`・`./test/shapes/PathJoinRules.test.js`・`./test/io/CodeExporter.assembly.test.js`・`./test/io/DocumentSerializer.roundtrip.test.js` :（更新・コメントのみ。経緯の行だけ）
    *   **作業内容** :
        *   扱う表の行（20行）：
            *   `sprite-check.html`（3行）：`17-007`（`17_sprite_check.md` 3・先頭）・`17-009`（3・先頭）・`A1-047`（`PROJECT_ARCHITECTURE.md` 24・先頭）
            *   `SpriteCheckPage`（5行）：`17-012`（`17_sprite_check.md` 4・先頭）・`17-014`（4・先頭）・`17-023`（10・先頭）・`17-042`（23・先頭）・`A1-813`（375・先頭）。先頭の3行に収まらない分は `SpriteCheckPage` のクラスの JSDoc に書く（表の移し先：先頭）。
            *   `test/`（12行）：`07-183`（`07_KeyboardShortcuts.md` 15・`test/core/KeyboardShortcuts.keydown.test.js` 先頭）・`14-214`（`14_edit.md` 37・`test/edit/TransformInputRules.test.js` 先頭）・`15-141`（`15_io.md` 30・`test/io/DocumentFileIO.test.js` 先頭）・`16-084`（`16_test.md` 37・同）・`16-080`（34・`test/io/CodeExporter.test.js` 先頭）・`16-088`（38・`test/check/SpriteCheckInspector.test.js` 先頭）・`16-143`（15・`test/shapes/Ellipse.test.js` 先頭）・`A3-4109`（999・同）・`A3-4226`（1019・同）・`16-697`（109・`test/edit/ShapeAlignEditor.test.js` 先頭）・`16-1146`（227・`test/io/DocumentSerializer.migration.test.js` 先頭。【相違】）・`16-1169`（234・`test/edit/ShapeStyleEditor.test.js` 先頭）
        *   同じ事実の組（2章）：`17-009`・`17-042`（リンクの分）・`A1-813`（リンクの分）（`sprite-check.html` に1回）、`17-042`（残り）・`A1-813`（残り）（`SpriteCheckPage` に1回）、`17-012`・`17-014`、`15-141`・`16-084`。`17-007` の「`index.html` と同じく」は比較を短くし、今の事実（ルートに置く・ビルドなしで開くだけで動く・スタイルは `<style>` に内包）を書く。`17-014`「（決定）」は書かず、対策を持たないことを今の形で書く。`17-023` は `DocumentFileIO` を import しないことを `SpriteCheckPage` の import で確かめる。
        *   テストの先頭は範囲だけを書き、テストの中身（ケースの数・名前）を写さない（要件2）。`Ellipse.test.js` の先頭はすでに長いので、3行に収まらなければ該当の範囲のテストの前のコメントに書く。`07-183` は行のドラッグ中のキーを確かめるテストが `KeyboardShortcuts.keydown.test.js` にあるかを中身で確かめる（無ければ実際に確かめているファイルを探し、表の移し先と違うときは記録する。`test/` の外へは書かない）。`16-1146`（相違）は、版の移行のテストが今どのファイルにあるか（計画時点の `migration.test.js` の先頭は版1→2・2→3・3→4を挙げる。版4→5などは `DocumentSerializer.compound.test.js`・`DocumentSerializer.items.test.js` などのどれか）を中身で確かめ、`migration.test.js` の先頭に実コードの事実（ほかの版の移行のテストの場所）を書き、5章に挙げる。`16-1169` はテストの名前（文字列）は変えず、先頭のコメントに「ケース名の『パネル』はオプションバーを指す」の事実を書く。
        *   直す経緯（要件3）：`test/core/VectorModel.updateVertices.test.js:2`・`test/edit/CanvasFileOperations.elements.test.js:2`・`test/edit/CompoundPath.flow.test.js:2`・`test/shapes/PathJoinRules.test.js:84`・`:99`・`:1795`・`test/io/CodeExporter.assembly.test.js:17`（と2行目の「P7」の確かめ）・`test/io/DocumentSerializer.roundtrip.test.js:17`・`test/check/SpriteCheckInspector.test.js:25`。
        *   上の(a)〜(e)を行う（(b) は `.js` をコマンドで、`sprite-check.html` をスクリプトで）。

*   [x] タスク10: 突き合わせ（固定タスク）
    *   **対象ファイル** :
        *   `./_log/res/261202_1327_RES_Phase14-02d_UI_Test_Comments.md` :（更新・結果の数を書く）
    *   **作業内容** :
        *   【前提】の抽出のコマンドをもう一度実行して13行を除き、199行の番号と、(2) の5行（`A3-6082`・`A3-6085`・`A3-6153`・`A3-5634`・`A3-5064`）・(3) の9行（`A1-856`・`A1-868`・`A1-877`・`A1-878`・`A3-1209`・`A1-900`・`A1-920`・`A1-944`・`A1-892`）の計213の番号が、本RESの「4. 詳細作業内容」に「`` `番号` → ``」の形でそれぞれちょうど1回ずつ出ていることを（複数の書き先・理由を1行に並べた番号も、2章 要件5のとおり1回と数える）、スクリプト（node。スクラッチの場所に置き、リポジトリには置かない）で機械的に確かめる（番号は前後を区切って照合し、`14-115` が `14-1152` に一致するような部分一致で数えない。表の要旨の `\|` は列を分ける前にほかの文字に置き換える）。対象の外の番号（`A1-950`・`A1-958` など）が「`` `番号` → ``」の形で出ていないことも確かめる。不足・重複があれば番号を挙げ、該当タスクの欄を直す（コードは直さない）。
        *   計画のコミット（`git log --diff-filter=A --format=%h -- _log/res/261202_1327_RES_Phase14-02d_UI_Test_Comments.md`）を基準に、`.js` は2章 要件4のコマンドの `git diff -U0 -- 〈ファイル〉` を `git diff -U0 〈計画のコミット〉 -- js/palette js/wiring js/check js/main.js test` に替えて実行し出力が空であること（空行の `+`・`-` の行の確かめも同じく基準のコミットに替えて行う）、`index.html`・`sprite-check.html` は2章のスクリプトを `node 〈スクリプト〉 〈計画のコミット〉 index.html sprite-check.html` で実行し `OK` であることを確かめる。`git diff --name-only 〈計画のコミット〉` に、2章「関連フォルダと論理クラス」の対象のファイルと本RES以外が無いこと（`js/core/`・`js/shapes/`・`js/io/`・`js/edit/`・資料・表が無いこと）を確かめる。
        *   `node --test` が全件合格することを確かめる。
        *   結果の数（対象の番号の数・1回ずつ出た数・不足と重複の数・変わったファイルの数・コメント以外の差分の行の数・`node --test` の合格数）を詳細作業内容に書く。

*   [x] タスク11: 開発資料への反映は行わない（固定タスク）
    *   **対象ファイル** :
        *   `./_log/res/261202_1327_RES_Phase14-02d_UI_Test_Comments.md` :（更新・確認の結果を書く）
    *   **作業内容** :
        *   開発資料（`PROJECT_ARCHITECTURE.md`）への反映は**行わない**（資料の書き直しは後のサブフェイズで行うため。今回は資料を変えない）。`git diff --name-only 〈計画のコミット〉 -- PROJECT_ARCHITECTURE.md _doc/arch ./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table` が空であることを確かめ、詳細作業内容に書く。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。表の行ごとの書いた先は2章 要件5の形で書く。

### タスク1: `index.html`
*   **作業内容** :
    *   `index.html` のコメントだけを変えた（`<!DOCTYPE html>` の次の行に先頭の HTML のコメントを新設。`<style>` 内の CSS のコメント、`<body>` 内の HTML のコメントを追加・修正）。要素・属性・CSS の宣言は変えていない。確かめ：2章のスクリプトで `index.html: OK`、空行の `+`・`-` は無し、`git diff --name-only` は `index.html` のみ、`node --test` は 4457 件すべて合格。行末のコメントを書き換えた行は `--item-list-width: 240px;`（コード部分は同じ）の1行。
    *   確かめた事実：`js/` に、オプションバーのまとまりの `hidden`・`display` を切り替える処理は無い（`hidden` を切り替えるのは覆い・メニューのプルダウン・通知欄・一覧の名前欄・`?dev` のウィンドウだけ）。アイコンは `ToolIconWiring`（`#tool-select`・`#tool-vertex` の `textContent = ''` と `appendChild`）と `UnitSnapGroup`（`#unit-snap-unit-toggle` の `textContent`）以外にボタンの中身を書き換える処理が無く、CSS の `content` はボタンのアイコンに使っていない。`InputTracker` の初期モードは `OperationMode.SELECT`（`InputTracker.js` 545行）、`main.js` の起動時に `applyMode(OperationMode.SELECT)`（1195行）。`MENU_DEFINITIONS` に新規・開く・インポート・出力（JS）・取り消し・やり直し・削除・結合の項目があり、`index.html` にそれらのボタンは無い。`DocumentFileIO` の拡張子の照合は `.ozve.json`・`.json`・`.js`。`#window-dev-panel`（`hidden` 付き）の CSS に `display` の指定は無い。
    *   書いた先（表の行ごと）：
        *   `01-001` → `index.html` 先頭の HTML のコメント
        *   `01-002` → `index.html` 先頭の HTML のコメント
        *   `01-003` → `index.html` 先頭の HTML のコメント
        *   `01-022` → `index.html` `:root` の直前の CSS のコメント（表の移し先：`index.html` 先頭）
        *   `01-047` → `index.html` `.toolbar, .status-bar` の CSS のコメント（表の移し先：`index.html` 先頭）
        *   `01-066` → `index.html` 先頭の HTML のコメント（例外の `#tool-select`・`#tool-vertex`（`ToolIconWiring`）と `#unit-snap-unit-toggle`（`UnitSnapGroup`）もここ。`39-016`（タスク6）は重ねない）
        *   `01-095` → `index.html` `.status-bar-right` の CSS のコメント（表の移し先：`index.html` 先頭）
        *   `01-150` → `index.html` `.left-toolbar` の CSS のコメント（表の移し先：`index.html` 先頭）
        *   `01-508` → `index.html` `#option-align-group` の直前の HTML のコメント（「仮のもの」と書かず、文字の記号で環境によって絵文字表示になり大きさがそろわないことがある、の形）
        *   `01-521` → `index.html` `#option-style-group` の直前の HTML のコメント（オプションバーの先頭のまとまりの前。例外の `aria-pressed="false"`・`disabled` も書いた）
        *   `01-621` → `index.html` `.item-row-thumbnail` の直前の CSS のコメント
        *   `01-687` → `index.html` `#side-panel-column` の直前の HTML のコメント（`A1-952`・`A3-6026` は同じ事実としてタスク8で記録）
        *   `01-073` → `index.html` `.icon-btn canvas` の直前の CSS のコメント
        *   `01-107` → `index.html` `.float-window` と `body.float-windows-hidden .float-window` の CSS のコメント
        *   `01-165` → `index.html` `#tool-select` の直前の HTML のコメント
        *   `01-168` → 書かなかった（理由：`A1-043` の後半と同じ事実（ファイルの操作のボタンが無い）で、`js/palette/CanvasPalette.js` に1回書く（タスク8で書く））
        *   `01-175` → `index.html` `#canvas-open-file-input` の直前の HTML のコメント
        *   `01-176` → `index.html` `#canvas-open-file-input` の直前の HTML のコメント（`01-175` と1つのコメント）
        *   `01-182` → 書かなかった（理由：`01-183` と同じ事実。`01-183` に書いた（`index.html` `.toolbar, .status-bar` の CSS のコメント。定規もそこで述べた））
        *   `01-183` → `index.html` `.toolbar, .status-bar` の CSS のコメント
        *   `01-184` → 書かなかった（理由：`A3-6082` と同じ事実（左のツールバーはキャンバスの子でない兄弟要素）。`js/palette/ToolPalette.js` `ToolPalette` に書く（タスク8で書く））
        *   `10-021` → 書かなかった（理由：すでに書いてあった（`js/core/ShapeFactory.js` `SHAPE_REGISTRY`「並びを変えるときは、`index.html` の左のツールバーのボタン順と各ボタンの `title`…も手動で揃える」））
        *   `13-051` → `index.html` `.toolbar-group` の CSS のコメント
        *   `13-053` → `index.html` `.toolbar-row` の CSS のコメント
        *   `13-501` → 書かなかった（理由：`A1-043` の前半と同じ事実（取り消し・やり直し・削除・結合のボタンを置かない）。`A1-043` に書いた（`index.html` 先頭の HTML のコメント）。資料の記述との食い違いは5章）
        *   `13-508` → `index.html` `.side-panel-column` の CSS のコメント
        *   `A1-043` → 前半（取り消し・やり直し・削除・結合のボタンを置かない）：`index.html` 先頭の HTML のコメント；後半（キャンバスの一覧のパネルのファイルの操作のボタン）：書かなかった（理由：`js/palette/CanvasPalette.js` に1回書く（タスク8で書く））
        *   `A1-892` → `index.html` `#toolbar` の2行目の `<div class="toolbar-row">` の直前の HTML のコメント
    *   経緯：`index.html:20` `--item-list-width` の行末のコメント「名前は図形の一覧の幅だったときのまま」→「名前は item-list だが、指すのは右のパネルの列の幅」
    *   経緯：`index.html` `.toolbar` の CSS のコメント「中身の入れ替えは後のサブフェイズ」→ 消した
    *   経緯：`index.html` メニューバー（`.menu-bar`）の CSS のコメント「色・大きさは今の画面に合わせた仮のもの」→ 消した（次の行の「名前は.tool-btnと同じ13px…」が今の決め方）

### タスク2: `js/main.js`
*   **作業内容** :
    *   `js/main.js` のコメントだけを変えた（先頭の責務定義を書き直し、`DOMContentLoaded` の直前のコメントを広げ、`performUndo`・`renderCurrentState`・`renderRulers`・`resizeAndRenderViews`・`syncLoadingCover`・`performShapeAlign`・`syncOptionBarCornerGroup`・`syncOptionBarSizeGroup` の JSDoc と、`?dev` の `onImport`・`toggleCompound` のコマンドのコメント、経緯の残る6か所を直した）。コードは変えていない。確かめ：2章の `.js` のコマンドの出力は空、空行の `+`・`-` は無し、`git diff --name-only` は `js/main.js` のみ（本RESはまだ未コミットの別扱い）、`node --test` は 4457 件すべて合格。行末のコメントを書き換えた行は無し。
    *   確かめた事実：`js/main.js` に `model.deleteShapes`・`canUndo`・`canRedo`・`canJoin`・`canDelete` の呼び出しは無く（削除は `commands.deleteSelectionOrVertices`）、取り消し・やり直し・削除・結合の押せる/押せないは `MenuBarWiring` が `resolveMenuItemStates` でメニューを開くとき・項目を押したときに集める（`MenuBarWiring.js` 151・202行）。`SHORTCUT_BINDINGS` に複合パスのキーは無く、`MENU_DEFINITIONS` の `compound`（`command: 'toggleCompound'`）と `ItemListWiring` の `onCompoundToggle` だけが入口で、`resolveCompoundButtonState` は選んだフォルダ1つが対象。`js/` に `requestAnimationFrame` で描く常時ループは無い（`ItemListRowDrag`・`ItemListWiring` の別の用途のみ）。`index.html` の `body.float-windows-hidden` は `--vertical-ruler-left: 0px`・`--canvas-area-right: 0px` で、`--canvas-area-left` は `--left-toolbar-width` を含む（左のツールバーの出し入れでキャンバスの左上が動く）。`undo`・`redo` は `SHORTCUT_BINDINGS` で `repeatable: true`。`CanvasCursorTracker` は位置か `Ctrl` が変わったとき通知する。`KeyboardShortcuts` に読み込み中の判定は無い。`VectorModel.replaceAllShapes` は `#applyState` を `revealIds` なしで呼ぶので `#collapsedChanged` を立てず `onCollapsedChange` を通知しない。`HistoryManager.commitEdit` は `document`（`SnapshotAdapter` の `document` は `collapsed` を含まない）が同じなら `false`。
    *   書いた先（表の行ごと）：
        *   `02-001` → `js/main.js` 先頭の責務定義
        *   `02-002` → `js/main.js` 先頭の責務定義（個別の例は `DOMContentLoaded` の直前のコメント）
        *   `02-703` → `js/main.js` `DOMContentLoaded` の直前のコメント（表の移し先：`js/main.js` 先頭（持たないもの）。範囲は「削除のための操作モードの判定は無い」に限った。`main.js` には `applyMode`・`ensureSelectMode`・`shouldRestoreSelection` など別の目的の `getMode()` の比較があり、一般に「操作モードの判定は無い」とは書けないため）
        *   `02-704` → `js/main.js` `DOMContentLoaded` の直前のコメント（表の移し先：`js/main.js` 先頭（持たないもの））
        *   `02-749` → `js/main.js` `DOMContentLoaded` の直前のコメント（表の移し先：`js/main.js` 先頭（持たないもの））
        *   `01-040` → `js/main.js` `resizeAndRenderViews`
        *   `02-797` → `js/main.js` `resizeAndRenderViews`
        *   `02-799` → `js/main.js` `resizeAndRenderViews`（幅は数値でなく `index.html` の `--left-toolbar-width` を指す形）
        *   `A3-4611` → 書かなかった（理由：`02-797` と同じ事実。`02-797` に書いた（`js/main.js` `resizeAndRenderViews`））
        *   `A3-4614` → 書かなかった（理由：`01-040` と同じ事実。`01-040` に書いた（`js/main.js` `resizeAndRenderViews`））
        *   `01-146` → `js/main.js` `syncLoadingCover`（「コンソールのエラーを確認する」は手順の指示なので書かず、覆いが消えない事実だけ）
        *   `A3-023` → `js/main.js` `syncLoadingCover`
        *   `A3-033` → 書かなかった（理由：すでに書いてあった（`js/core/CanvasCursorTracker.js` 先頭の「読み込み中：覆い要素がキャンバスの上にありmousemoveが来ないため「なし」のまま」。「なし」を「—」に出すのは `js/core/StatusReadoutRules.js`））
        *   `02-691` → `js/main.js` `performUndo`（`performRedo` の既存の注意には足さず、`performUndo` に「`performRedo` を含む起動処理で呼ぶ変更をするとき」の1文）
        *   `A3-3297` → `js/main.js` `performUndo`
        *   `24-022` → `js/main.js` `renderRulers`
        *   `A2-1027` → 書かなかった（理由：すでに書いてあった（`js/main.js` `performInvertSelection` の「一覧から選んだ変えられない図形は外れる」、全選択は `js/core/InputTracker.js` `selectAll`、クリックは `InputTracker` のヒット判定の JSDoc）。範囲選択は `InputTracker` のコードが `getEditableShapes()` を使うが、その JSDoc に言葉では無い。5章へ）
        *   `A3-034` → `js/main.js` `renderCurrentState`（表の移し先どおり。`js/core/CanvasManager.js` には「常時ループを持たない」の言葉が無いことを `Grep` で確かめた）
        *   `A3-3166` → `js/main.js` `performShapeAlign`
        *   `A3-3510` → `js/main.js` `syncOptionBarCornerGroup`
        *   `A3-4140` → `js/main.js` `syncOptionBarSizeGroup`（「`unitSnapSettings.onChange` と同じ形」は今の形で書き、`transformInputSettings.onChange` に同期関数を登録することを述べた）
        *   `A3-4212` → `js/main.js` `syncOptionBarSizeGroup`（`A3-4140` と同じ JSDoc の節に別の事実として書いた）
        *   `01-596` → 書かなかった（理由：すでに書いてあった（`js/core/WindowManager.js` `WindowManager`「位置・表示状態は保存しない」。`js/main.js` の `DisplayState` のコメントにも「表示専用で保存しない」））
        *   `A3-588` → 書かなかった（理由：すでに書いてあった（`js/core/HistoryManager.js` `HistoryManager`・`js/edit/CanvasLibrary.js`。`js/main.js` の `model.onCollapsedChange` の直前のコメント「折りたたみの変化（履歴に入らない）の自動保存の予約」で足りる））
        *   `A3-5064` → `js/main.js` `?dev` の `onImport` のコメント（表の移し先：保留。確かめ：`replaceAllShapes` は `onCollapsedChange` を通知せず、`commitEdit` は `document` が同じなら記録しないので、成り立つ）
        *   `A1-944` → `js/main.js` `MenuBarWiring` に渡す `commands.toggleCompound` のコメント（右クリックのメニューが無いことは `A3-6153` と同じ事実なので書かず、`SHORTCUT_BINDINGS` のキーが無いことと入口が2つだけであることを書いた）
    *   経緯：`js/main.js` `DisplayState` の節のコメント「（名前は旧来のfloatWindowsのまま）」→「名前はfloatWindowsだが、指すのは左のツールバー・右のパネルの列・?devの確認用ウィンドウ」
    *   経緯：`js/main.js` `selectModeTool` の JSDoc「（今どおり捨てる）」→「作成途中の線は`applyMode`の切り替えで、`InputTracker.setMode`が進行中の操作を打ち切って捨てる」
    *   経緯：`js/main.js` 「// 7.5.」「処理本体はedit/の新設クラスが持ち」→「処理本体はedit/ClipboardControllerが持ち」
    *   経緯：`js/main.js` `model.onCollapsedChange` の直前のコメント「保存の可否・保留は今までどおりCanvasLibraryが判断する」→「…CanvasLibraryが判断する」
    *   経緯：`js/main.js` 「// 7.7.」「inputTracker.isDragging()を見ない理由は開発資料（PROJECT_ARCHITECTURE.md 3章13.）に記載」→ 見ない理由（太さの欄に打ち込んで `Enter` を押さずにキャンバスを押すと入力が失われる）を短く書き、詳細は `ShapeStyleEditor` のクラスの JSDoc を指す形
    *   経緯：`js/main.js` `toggleFloatWindows` のコメント「（名前は旧来のfloatWindowsのまま。…」→ 上の `DisplayState` の節と同じ形

### タスク3: 図形の一覧の配線（`ItemListWiring`・`ItemListRowDrag`）
*   **作業内容** :
    *   `js/wiring/ItemListWiring.js`・`js/wiring/ItemListRowDrag.js` のコメントだけを変えた（`ItemListWiring` のクラス・`constructor`・`#handleRowHover`・`#resolveCompoundButtonState`・`isCompoundToggleAvailable` の JSDoc と `onNameCommit` の `//`、`ItemListRowDrag` のクラス・`press`・`cancel`・`#handleEnd` の JSDoc）。コードは変えていない。確かめ：2章の `.js` のコマンドの出力は空、空行の `+`・`-` は無し、`git diff --name-only` は2ファイルのみ（本RESは別扱い）、`node --test` は 4457 件すべて合格。行末のコメントを書き換えた行は無し。
    *   確かめた事実：`js/` に一覧のスクロール位置を保存する処理は無い（`ItemListWiring` は `getViewport()` で読むだけ）。`ItemListPanel` の `click` は行の無い所では `id === null` で何もしない。`resolveRowHover` の `queryExists` は `model.getShapes()`（全部）で引き、ロック（`isListLocked`）はキャンバスの一覧の読み込み中・切り替え中のこと。ホバーの当たりは `InputTracker` が `getEditableShapes()` を使い、描画は `getVisibleShapes()`。`DragTracker` は `suppressClick: 'whenMoved'` のとき動いたセッションの click だけ抑止する。三角の上の押下も `mousedown` で `onRowPress` が呼ばれ、click は `#handleGroupToggle` に届く。`shouldSelectPressedRow` は選択・頂点の選択で選ばれていない行のとき真。`KeyboardShortcuts`・`main.js` の `isCancelableDrag` が行のドラッグを含む（`Esc` の範囲はそちらに書いてある）。
    *   書いた先（表の行ごと）：
        *   `49-033` → `js/wiring/ItemListWiring.js` `ItemListWiring`（クラスの JSDoc）
        *   `53-069` → 書かなかった（理由：`49-033` と同じ事実。`49-033` に書いた（`js/wiring/ItemListWiring.js` `ItemListWiring`））
        *   `A2-1072` → 書かなかった（理由：`49-033` と同じ事実。`49-033` に書いた（`js/wiring/ItemListWiring.js` `ItemListWiring`。`VectorModel` に入れないこと・キャンバスの切り替えで忘れることまで述べた））
        *   `A1-921` → `js/wiring/ItemListWiring.js` `ItemListWiring`（クラスの JSDoc。前半は `49-033` と同じ事実で、後半「一覧のスクロール位置は保存しない」を書いた）
        *   `A1-923` → `js/wiring/ItemListWiring.js` `ItemListWiring`（クラスの JSDoc）
        *   `A3-4632` → `js/wiring/ItemListWiring.js` `ItemListWiring`（クラスの JSDoc）
        *   `A3-2275` → 書かなかった（理由：すでに書いてあった（`js/core/ItemListRules.js` `ROW_PRESS_ACTION.NONE`「ツール・選択・引いている途中の線に触れない」））
        *   `53-093` → `js/wiring/ItemListWiring.js` `ItemListWiring`（クラスの JSDoc。表の移し先：`js/wiring/ItemListWiring.js` 先頭。先頭の責務定義は既存の2行のままにし、置き場所の理由はクラスの JSDoc に書いた）
        *   `53-098` → `js/wiring/ItemListWiring.js` `constructor`（JSDoc と `onNameCommit` の直前の `//`）
        *   `A3-4598` → 書かなかった（理由：`53-098` と同じ事実。`53-098` に書いた（`js/wiring/ItemListWiring.js` `constructor`。「位置の欄と同じ判断」は書かなかった））
        *   `A3-4547` → `js/wiring/ItemListWiring.js` `constructor`（`ThumbnailRules` の鍵は重ねず参照だけ）
        *   `A3-4585` → `js/wiring/ItemListWiring.js` `constructor`
        *   `53-049` → `js/wiring/ItemListWiring.js` `#handleRowHover`
        *   `53-108` → `js/wiring/ItemListWiring.js` `#handleRowHover`（`queryExists` が `getShapes()` で引くこと、キャンバスの上で強調されない理由、隠れた図形は描かれないこと）
        *   `53-053` → `js/wiring/ItemListWiring.js` `#resolveCompoundButtonState`
        *   `53-056` → 書かなかった（理由：`53-053` と同じ事実。`53-053` に書いた（`js/wiring/ItemListWiring.js` `#resolveCompoundButtonState`））
        *   `53-064` → `js/wiring/ItemListWiring.js` `isCompoundToggleAvailable`
        *   `56-014` → 書かなかった（理由：すでに書いてあった（`js/wiring/ItemListRowDrag.js` `cancel`「始まる前の押下中を含む」。`Esc` の受理の範囲は `js/core/KeyboardShortcuts.js` の `isCancelableDrag`））
        *   `A3-4697` → `js/wiring/ItemListRowDrag.js` `cancel`
        *   `56-025` → `js/wiring/ItemListRowDrag.js` `ItemListRowDrag`（クラスの JSDoc。表の移し先：先頭。「切り出した」の経緯の言い方にせず、今の分け方として書いた）
        *   `A3-4666` → `js/wiring/ItemListRowDrag.js` `press`（タスク4の `53-104`・`56-022` の仕組みの分もここ）
        *   `A3-5079` → 書かなかった（理由：`A3-4666` と同じ事実。`A3-4666` に書いた（`js/wiring/ItemListRowDrag.js` `press`））
        *   `A3-4700` → `js/wiring/ItemListRowDrag.js` `ItemListRowDrag`（クラスの JSDoc。キャンバス側のホバー・線の先の追従を止めないことだけ。「`Space` はカーソルの形だけが変わる」は担うのが `InputTracker` 側で確かめきれず書かなかった）
    *   経緯：`js/wiring/ItemListRowDrag.js` `#handleEnd` の JSDoc「（続くclickは今までどおり）」→「（続くclickはそのまま届く。抑止しない）」（`startRows === null` は閾値を超えていない＝`whenMoved` で抑止されない場合）

### タスク4: 図形の一覧のパネル（`ItemListPanel`）
*   **作業内容** :
    *   `js/palette/ItemListPanel.js`・`js/wiring/ItemListWiring.js` のコメントだけを変えた（`ItemListPanel` の先頭の責務定義・`ItemListPanelOptions` の `onRowPress`・`onRowHover`・クラスの JSDoc・`render`・`getSelectedRowIds`・`startNameEdit`（JSDoc と `keydown` の `//`）・`#finishNameEdit` の JSDoc、`ItemListWiring` の `#handleNameEditRequest` の `hasModifier` の直前に `//` を1行）。コードは変えていない。(b) の確かめ：`.js` のコマンドの出力は空、空行の `+`・`-` は無し、`git diff --name-only` は2ファイルだけ、`node --test` は 4457 件合格。
    *   確かめた事実：`js/` と `index.html` に `contextmenu` の購読・一覧の幅を変える処理・検索・絞り込み・すべて折りたたむ/開くボタンは無い（幅は `--item-list-width` の固定値、`.item-list-footer` のボタンは `#item-list-add-group`・`#item-list-compound` の2つ）。`resolveNameEditKey`（`js/core/ItemListRules.js`）は `Enter`＝確定・`Esc`＝取りやめ以外（`Tab` を含む）と変換中で `null`。`maxlength` は `js/`・`index.html` に無い。`ItemListRowDrag.press` は先頭で `clearSuppressedClick()` を呼び、`suppressClick: 'whenMoved'` で始める。`mousedown` は `.item-row` の中なら三角の上でも `onRowPress` を呼ぶ。`render` は編集中の欄の `value` に触れない（名前の `<span>` の `textContent` だけ）。`ItemListWiring` の `sync` が `getSelectedRowIds()` を呼ぶ（計画時点の表は201行、実コードは210行）。`hasModifier` を渡す箇所は `#handleRowPress`（`canStartRowDrag`）と `#handleNameEditRequest`（`canStartNameEdit`）の2か所で、書いたのは後者だけ。
    *   書いた先（表の行ごと）：
        *   `13-554` → `js/palette/ItemListPanel.js` `getSelectedRowIds`（使う側は `ItemListWiring` の `sync`）
        *   `13-588` → `js/palette/ItemListPanel.js` `ItemListPanel`（クラスの JSDoc ■行のドラッグの表示の「`.item-list` の子に要素を足さない」に理由を足した）
        *   `A1-1105` → 書かなかった（理由：`13-588` と同じ事実。`13-588` に書いた（`js/palette/ItemListPanel.js` `ItemListPanel`））
        *   `A3-4705` → 書かなかった（理由：`13-588` と同じ事実。`13-588` に書いた（`js/palette/ItemListPanel.js` `ItemListPanel`。`getViewport` も理由に挙げた））
        *   `13-590` → `js/palette/ItemListPanel.js` `render`
        *   `13-591` → `js/palette/ItemListPanel.js` `render`
        *   `53-096` → 書かなかった（理由：`13-591` と同じ事実。`13-591` に書いた（`js/palette/ItemListPanel.js` `render`））
        *   `A3-4548` → 書かなかった（理由：`13-591` と同じ事実。`13-591` に書いた（`js/palette/ItemListPanel.js` `render`））
        *   `A3-4600` → `js/palette/ItemListPanel.js` `render`
        *   `13-593` → `js/palette/ItemListPanel.js` `ItemListPanelOptions`（`onRowPress`。押下のたびに呼ぶ理由）
        *   `53-104` → `js/palette/ItemListPanel.js` `ItemListPanelOptions`（`onRowPress`。三角の上の押下でも呼ぶこと、動かせば行のドラッグ・動かさずに離せば `onGroupToggle` で開閉すること。仕組みは `ItemListRowDrag` の `press` と参照だけ）
        *   `56-022` → 書かなかった（理由：`53-104` と同じ事実。`53-104` に書いた（`js/palette/ItemListPanel.js` `ItemListPanelOptions` の `onRowPress`。仕組みは `A3-4666` に書いた `js/wiring/ItemListRowDrag.js` `press`））
        *   `13-601` → `js/palette/ItemListPanel.js` `ItemListPanelOptions`（`onRowHover`。`mousemove` を使う理由）
        *   `A3-4580` → 書かなかった（理由：`13-601` と同じ事実。`13-601` に書いた（`js/palette/ItemListPanel.js` `ItemListPanelOptions` の `onRowHover`。表の移し先はクラスの JSDoc だが、通知の定義の側に1回だけ書いた））
        *   `13-604` → `js/palette/ItemListPanel.js` `startNameEdit`（`spellcheck`・`autocomplete` を切る・`maxlength` を付けない・長さは `normalizeItemName` が整える。`normalizeItemName` の中身は重ねていない）
        *   `A1-920` → 欄の作り方：`js/palette/ItemListPanel.js` `startNameEdit`（`maxlength` を付けない・`Tab` は欄の `blur` で確定するだけで次の行の編集へ移らない）；ダブルクリック：`js/wiring/ItemListWiring.js` `#handleNameEditRequest`（`hasModifier` を渡す箇所の直前の `//`）
        *   `13-605` → `js/palette/ItemListPanel.js` `startNameEdit`
        *   `A3-4591` → 書かなかった（理由：`13-605` と同じ事実。`13-605` に書いた（`js/palette/ItemListPanel.js` `startNameEdit`））
        *   `13-609` → `js/palette/ItemListPanel.js` `startNameEdit`（「`blur` で確定する（`onNameCommit` を呼ぶ）」の分だけ。`isDragging()`・ロック中を見ない理由は `53-098` に書いた（`js/wiring/ItemListWiring.js` `constructor`）ので重ねていない）
        *   `A3-1045` → 書かなかった（理由：`53-098` と同じ事実。`53-098` に書いた（`js/wiring/ItemListWiring.js` `constructor`））
        *   `13-611` → 書かなかった（理由：すでに書いてあった（`js/wiring/ItemListWiring.js` の `canvasLibrary` の変化を見る処理の「キャンバスを切り替えてもidが同じ図形があり得るため、編集中の名前は捨てる」）。`cancelNameEdit` の JSDoc の「確定せずに捨てる」はもとからある）
        *   `13-613` → `js/palette/ItemListPanel.js` `ItemListPanel`（クラスの JSDoc の第1段落の次の行）
        *   `33-019` → `js/palette/ItemListPanel.js` `startNameEdit`（`keydown` の処理の `//` に「`Esc` が選択の解除を起こしてしまうため」を足した）
        *   `A1-919` → `js/palette/ItemListPanel.js` 先頭（先頭の責務定義に1行足した。3行に収まった）
        *   `A3-4570` → `js/palette/ItemListPanel.js` `ItemListPanel`（クラスの JSDoc ■構成の末尾。`tabindex` を付けないこと・`mousedown` を `preventDefault()` しないこと）
        *   `A3-4637` → `js/palette/ItemListPanel.js` `ItemListPanel`（クラスの JSDoc ■構成の末尾。ブラウザの既定でスクロールすることがある点。5章に確かめていない点を挙げた）
        *   `A3-4709` → `js/palette/ItemListPanel.js` `#finishNameEdit`（JSDoc。`blur` のハンドラは控えが自分の欄でなければ何もしないので取りやめの後に確定は起きない）

### タスク5: メニューバー（`MenuBar`・`MenuBarWiring`）
*   **作業内容** :
    *   `js/palette/MenuBar.js`・`js/wiring/MenuBarWiring.js` のコメントだけを変えた。確かめ：2章のコマンドで `.js` の差分にコメント以外の行・空行の `+`・`-` は無し、`git diff --name-only` は2ファイルのみ（本RES除く）、`node --test` は 4457 件すべて合格。触れたクラス・コンストラクタの JSDoc の `@param`・`@returns` に欠けは無い（新しい関数は足していない）。
    *   確かめた事実：`MenuBar` に `wheel`・`keydown`・`contextmenu` の購読は無く（`js/` 全体の `Grep` で `wheel` は `InputTracker`（キャンバスに購読）だけ、`contextmenu` は `ItemListPanel` のコメントだけ）、覆いは `mousedown` だけを購読し `event.button` を見ない（右ボタンでも閉じる）。`#menu-backdrop` は `position: fixed; inset: 0` で、`InputTracker` の `mousedown`・`wheel` は `canvas` に付くので覆いの上の操作は届かない。`SHORTCUT_BINDINGS` に `Alt` 単独の割り当ては無い（`Alt` は `AltKeyGuard` の既定動作の抑止だけ）。`MenuItemRules` の `checkable` は `outline`・`background`・`grid`・`hidePanels` の4項目だけ。`MenuBarWiring` の import は `palette/MenuBar`・`core/`・`edit/ShapeOrderRules` だけで `wiring/` は無く、`main.js` だけが `new MenuBarWiring` する。`#buildMenus` は `MenuBar` のコンストラクタだけが呼ぶ。
    *   diff監査の指摘3件を直した（コメントだけ）：(1) `MenuBar` ■構成：`aria-checked` は付けないとだけ書き、`isToggleButtonElement` が真になる理由は `aria-pressed` にだけ掛けた（`FocusKeyYieldRules.js` の `isToggleButtonElement` は `aria-pressed` だけを見る。`aria-checked` の理由はコードで確かめられず、書かなかった）。(2) `MenuBarWiring` ■項目の状態：「押せる/押せない（結合の `PathJoiner.canJoin()` を含む）・✓」の順に直した。(3) `MenuBarWiring` の購読の `//`：「Esc以外のキーと覆いで編集が止まるため」を添えた（`main.js` の `isMenuOpen`・`closeMenu` の注入と `KeyboardShortcuts` の `isMenuOpen` で確認。覆いがキャンバスへの操作を止めることは `MenuBar` の覆いの購読による）。確かめ：2章のコメント以外の差分のコマンドの出力は空、`node --test` は 4457 件すべて合格。
    *   書いた先（表の行ごと）：
        *   `13-532` → `js/palette/MenuBar.js` `MenuBar`（クラスの JSDoc ■知らないこと。`VectorModel`・図形データ・選択状態・`InputTracker`・`HistoryManager`）
        *   `13-537` → `js/palette/MenuBar.js` `MenuBar`（クラスの JSDoc ■操作。`blur()` の理由）
        *   `13-539` → `js/palette/MenuBar.js` `MenuBar`（クラスの JSDoc ■構成。`isToggleButtonElement` の理由）
        *   `13-541` → `js/palette/MenuBar.js` `MenuBar`（クラスの JSDoc ■知らないこと。各規則・持ち主のファイル名。`13-532` と同じ段に1つにまとめた）
        *   `A1-956` → `js/palette/MenuBar.js` 先頭（責務定義の3行目。オプションバーの行側は `js/` に切り替えの処理が無いこと（タスク1で確かめ済み）を踏まえて「入れ替えは持たない」の形）
        *   `A1-959` → `js/palette/MenuBar.js` `MenuBar`（クラスの JSDoc ■操作）
        *   `A1-962` → `js/palette/MenuBar.js` `MenuBar`（クラスの JSDoc ■表示。`A3-6169` の数は書かなかった：下の `A3-6169`）
        *   `A3-170` → `js/palette/MenuBar.js` `MenuBar`（クラスの JSDoc ■操作。覆いがキャンバスより手前で `mousedown` を受けるのでパンは始まらない）
        *   `A3-6133` → 書かなかった（理由：`13-537` と同じ事実。`13-537` に書いた（`js/palette/MenuBar.js` `MenuBar`））
        *   `A3-6137` → 書かなかった（理由：`A1-959` と同じ事実。`A1-959` に書いた（`js/palette/MenuBar.js` `MenuBar`））
        *   `A3-6167` → `js/palette/MenuBar.js` `MenuBar`（クラスの JSDoc ■操作。右ボタンでも閉じ、その後にブラウザのメニューが出ることがある）
        *   `A3-6169` → 書かなかった（理由：`A1-962` と同じ事実。`A1-962` に書いた（`js/palette/MenuBar.js` `MenuBar` ■表示）。「4つのメニュー・項目は最大12行」の数は変わり得るので書かず「メニューバーの左端に並び、項目の数が少ない前提」の形にした）
        *   `A3-6153` → `js/palette/MenuBar.js` `MenuBar`（クラスの JSDoc ■操作「`Alt`でメニューを開くこと・矢印キーでの項目の移動・右クリックのメニューは持たない」。✓の分は ■表示「`itemStates` の `checked` に従って描くだけで、どの項目に付くかは `core/MenuItemRules` が決める」。「複合パスの項目は✓を持たない」は書かず5章へ）
        *   `75-028` → `js/wiring/MenuBarWiring.js` `MenuBarWiring`（クラスの JSDoc ■状態）
        *   `75-009` → `js/wiring/MenuBarWiring.js` `constructor`（`canvasFileOperations.onChange` の購読の直前の `//` に「ほかの項目は開いている間に変わらない前提」）
        *   `75-019` → `js/wiring/MenuBarWiring.js` `MenuBarWiring`（クラスの JSDoc ■知らないこと）
        *   `75-020` → `js/wiring/MenuBarWiring.js` `MenuBarWiring`（クラスの JSDoc ■置き場所。先頭の3行に収まらないため。他ファイルとの比較は書かず、今の理由だけ）
        *   `A1-1188` → `js/wiring/MenuBarWiring.js` 先頭（責務定義の3行目）
        *   `A3-015` → `js/wiring/MenuBarWiring.js` `MenuBarWiring`（クラスの JSDoc ■項目の状態）
        *   `A3-2025` → 書かなかった（理由：`A3-015` と同じ事実。`A3-015` に書いた（`js/wiring/MenuBarWiring.js` `MenuBarWiring` ■項目の状態））

### タスク6: 表示・右のパネルの列・ツールのアイコンの配線（`DisplayWiring`・`SidePanelWiring`・`ToolIconWiring`）
*   **作業内容** :
    *   `js/wiring/DisplayWiring.js`・`SidePanelWiring.js`・`ToolIconWiring.js` のコメントだけを変えた（`git diff` でコメント以外の差分なし。`node --test` は 4457 件すべて合格）。JSDoc の `@param`・`@returns` に欠けは無い（触れたのはコメントの文だけ）。
    *   直す経緯（要件3）：`DisplayWiring.js` の91行・174行の「名前は旧来のfloatWindowsのまま」を「名前はfloatWindowsだが、指すのは左のツールバー・右のパネルの列・?devの確認用ウィンドウ」に直した。
    *   書いた先（表の行ごと）：
        *   `01-082` → `js/wiring/DisplayWiring.js` `#syncViewToggleGroup`（表の移し先どおり。`index.html` の `#view-toggle-group` の3つのボタンに `active` が無いことを確かめた）。理由は `syncAll` にも1回書いた（下の `02-780`）
        *   `01-089` → `js/wiring/DisplayWiring.js` `#syncUnitSnapGroup`（`#unit-snap-unit-toggle` が空・🧲に `title="スナップ"` があることを `index.html` で確認）
        *   `02-780` → `js/wiring/DisplayWiring.js` `syncAll`（この1回が初期表示を決める。🧲の文字と `title` は `index.html` にある）
        *   `25-010` → `js/wiring/DisplayWiring.js` `#fitViewToShapes`（隠れる部分は考慮しない・押した時点のキャンバス要素の大きさで求める。`this.#canvas.clientWidth`・`clientHeight` を呼ぶ時点で読むことで確認）
        *   `A3-509` → 書かなかった（理由：`01-040` と同じ事実。タスク2で `js/main.js` `resizeAndRenderViews` に書いた）
        *   `A3-2159` → `js/wiring/DisplayWiring.js` `#syncFloatWindowVisibility`（キーの割り当ては表示の状態を見ない。`SHORTCUT_BINDINGS` に `Tab` のほか表示の状態を条件にするものが無いことを確認）
        *   `A3-2163` → 書かなかった（理由：`A3-509` と同じ事実で、`01-040` に書いた（`js/main.js` `resizeAndRenderViews`。タスク2で書いた））
        *   `A3-2171` → `js/wiring/DisplayWiring.js` `#fitViewToShapes`（変えるのは `viewTransform.setView` だけ）
        *   `A3-2593` → `js/wiring/DisplayWiring.js` `#syncCursorReadout`
        *   `A3-5634` → `js/wiring/DisplayWiring.js` `#fitViewToShapes`。`getAllBounds()` は `SpriteSerializer.computeShapesBounds(model.getVisibleShapes())`、`computeShapesBounds` は図形ごとの描画要素から求め、`strokeColor` が文字列の要素を `resolveStrokeWidth(element.strokeWidth) / 2` だけ広げる（`SpriteSerializer.js` `#computeBounds`）ので、資料（図形ごとの太さのまま）と合う。`ShapeExtentReader.getAllBounds` の JSDoc には線の太さの記述が無いため、`#fitViewToShapes` に書いた
        *   `02-806` → `js/wiring/SidePanelWiring.js` `SidePanelWiring`（クラスの JSDoc。`index.html` の CSS が `body.float-windows-hidden .side-panel-column { visibility: hidden }`、`relayout()` の呼び出しは `main.js` の `canvasFileOperations.onChange`・`SidePanelWiring` 自身の `resize` だけで、`DisplayWiring` の購読には無いことを確認）
        *   `72-013` → `js/wiring/SidePanelWiring.js` `#handleSplitterPress`
        *   `72-031` → `js/wiring/SidePanelWiring.js` `SidePanelWiring`（クラスの JSDoc。先頭は3行で埋まっているため。「`DisplayWiring`・`ItemListWiring` と同じく」の比較は書かず今の理由だけ）
        *   `72-033` → `js/wiring/SidePanelWiring.js` `constructor`（`main.js` の生成は `canvasLibrary.start()` の前。`#canvas-notice`・`#canvas-file-notice` は `index.html` で `hidden`。節の番号は書かない）
        *   `72-035` → `js/wiring/SidePanelWiring.js` `#handleSplitterPress`
        *   `A3-6085` → `js/wiring/SidePanelWiring.js` `SidePanelWiring`（クラスの JSDoc「行わないこと」）。`SidePanelColumn` は見出しの `click`・境目の `mousedown` だけを登録し、`index.html` の列の幅は `--item-list-width: 240px` の固定値で、パネルを足す入口は無いことを確認。`SidePanelColumn` には書かなかった
        *   `02-053` → `js/wiring/ToolIconWiring.js` `drawToolIcons`（「購読の登録は無い」。`main.js` の呼び出しは `drawToolIcons()` の1行だけ。「Phase 08-02a」は書かない）
        *   `39-015` → `js/wiring/ToolIconWiring.js` `drawToolIcons`
        *   `39-016` → `js/wiring/ToolIconWiring.js` `drawToolIcons`（`index.html` の先頭のコメントに例外の `#tool-select`・`#tool-vertex` が書いてあるため、ここは自分の働き（`<canvas>` を入れる）と id の規則だけ）
        *   `A1-853` → `js/wiring/ToolIconWiring.js` `drawToolIcons`（後半＝`39-015`。前半＝スポイト・キャンバス移動・図形のボタンは文字のアイコン、は `39-016` と同じく `index.html` 側の規則に任せ、ここには差し替えないことだけ短く書いた）
        *   `A2-637` → `js/wiring/ToolIconWiring.js` `drawToolIcons`（先頭の3行に収まらないため。`bounds` と `draw` だけを使い `checkFormat` は通さないことをコードで確認。資料の「`checkFormat` が版2を受理する」は `ToolIconWiring` の事実でないので書かなかった）
        *   `A3-2722` → `js/wiring/ToolIconWiring.js` `drawToolIcons`（`select-arrow.js` の `fillColor` は `#000000`、`vertex-arrow.js` は塗り `#ffffff`・線 `#000000` で確認）

### タスク7: オプションバーのまとまり
*   **作業内容** :
    *   `js/palette/OptionBar{Style,Corner,Position,Transform,Size,Split,Align}Group.js` のコメントだけを変えた（2章のコマンドで `.js` のコメント以外の差分なし・空行の `+`・`-` なし。`git diff --name-only` は上の7ファイルのみ。`node --test` は 4457 件すべて合格）。JSDoc の `@param`・`@returns` に欠けは無い（触れたのはクラス・`#renderColor` の説明の文だけ）。
    *   確かめた事実：`SHORTCUT_BINDINGS` に区間の切り替え・角・整列・分布・分割・基準点・角度・幅・高さ・比率の鍵のキーは無い。`MENU_DEFINITIONS` に「直線に」「曲線に」「角」・整列・分布の項目は無く、「パス」に「結合」（`J`）・「分割」・「区間を消す」の項目がある。`index.html` の `#left-toolbar` は道具のボタンだけで微調整のボタンは無い。`js/` と `index.html` に「選択中：n個」「次に描く図形」の表示は無い。結合は開いたパスの両端を閉じる（`PathJoinRules.js` の責務定義）。`FocusKeyYieldRules` は `aria-pressed` の無いボタンを譲る対象にせず（`isSpaceYieldedElement`）、`KeyboardShortcuts` の手順4は `checkbox`・`color` の `input` だけを `Ctrl`なしのキーの停止対象にする。位置・大きさ・変形の数値の欄は `<input type="number">`（`isTextInputElement` が真）。位置の欄の `step="any"` は `index.html` で確認。
    *   直す経緯（要件3）：経緯：`js/palette/OptionBarCornerGroup.js` クラスの JSDoc「`Ctrl`なしのショートカットを今どおりにするため」→「`Space`をパンに使わせ、`Ctrl`なしのショートカットを働かせるため」に直した。経緯：`js/palette/OptionBarSplitGroup.js` クラスの JSDoc の同じ語句 → 同じ言い方に直した。
    *   書いた先（表の行ごと）：
        *   `01-181` → `js/palette/OptionBarStyleGroup.js` `OptionBarStyleGroup`（■表示の規則「状態の持ち方は `aria-pressed` だけで `.active` は併用しない」。`index.html` の CSS が `.tool-btn[aria-pressed="true"]` で押し込みを決め、`js/palette/OptionBar*Group.js` に `classList` が無いことを確認）
        *   `13-002` → `js/palette/OptionBarStyleGroup.js` `OptionBarStyleGroup`（クラスの JSDoc。3行に収まらないため。`A1-818` と同じ事実で、ここに1回だけ書いた）
        *   `13-044` → `js/palette/OptionBarStyleGroup.js` `OptionBarStyleGroup`（■表示の規則。`model.onChange` で `render` が呼ばれる経路は `main.js` の `syncOptionBarStyleGroup` で確認）
        *   `13-045` → `js/palette/OptionBarStyleGroup.js` `#renderColor`
        *   `13-049` → `js/palette/OptionBarStyleGroup.js` `OptionBarStyleGroup`（クラスの JSDoc。`A1-820` と同じ事実で、ここに1回だけ書いた）
        *   `A1-818` → 書かなかった（理由：`13-002` と同じ事実。`13-002` に書いた（`js/palette/OptionBarStyleGroup.js` `OptionBarStyleGroup`。表の移し先は先頭だが3行に収まらないためクラスの JSDoc））
        *   `A1-820` → 書かなかった（理由：`13-049` と同じ事実。`13-049` に書いた（`js/palette/OptionBarStyleGroup.js` `OptionBarStyleGroup`））
        *   `A3-1655` → 書かなかった（理由：`13-044` と同じ事実（打ち込み途中の値が消えない理由）。`13-044` に書いた（`js/palette/OptionBarStyleGroup.js` `OptionBarStyleGroup` ■表示の規則）。書き戻しの条件は既存の文にある）
        *   `01-533` → `js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（■まとまりの構成。`index.html` で `#option-corner-toggle` が常に置かれ `disabled` から始まることを確認）
        *   `13-116` → `js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（■名前と中身。理由は `A3-1682` と重なるので1回）
        *   `13-121` → `js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（■区間の切り替えのボタン。比べる相手は整列・分割のボタンの今の形で書いた。資料の節の番号は書かない）
        *   `A3-1682` → 書かなかった（理由：`13-116` と同じ事実（ルート要素を2つの部品が分け合うことになるため）。`13-116` に書いた（`js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup` ■名前と中身））
        *   `A3-3539` → `js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（■`change`のあとの処理。`change` で `blur()` すること・`Tab` が `toggleFloatWindows` の割り当てであることを確認。「許容」とは書かず今の動きとして書いた）
        *   `A3-3595` → 書かなかった（理由：`13-121` と同じ事実。`13-121` に書いた（`js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup` ■区間の切り替えのボタン））
        *   `A1-856` → `js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（■操作の入口。区間の切り替えのキー・メニューの項目が無く、入口がこのまとまりのボタンだけであることだけ。切り替えのハイライト表示が無いことは書かず5章へ）（表の移し先：`js/edit/PathCornerEditor.js` `getSegmentSwitchAvailability`）
        *   `A1-868` → 角の切り替えのキー・メニューの項目が無く、入口がチェックボックスだけであること：`js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（■操作の入口。`A1-856` と1つの文）；角の点を見分ける表示・方向線（ハンドル）が無いこと：書かなかった（理由：描画・入力側（`js/core/`）の事実で `OptionBarCornerGroup` は担わない。5章へ）（表の移し先：`js/edit/PathCornerEditor.js` `getView`）
        *   `A1-877` → 書かなかった（理由：担うのは `js/core/`・`js/shapes/` 側（曲線の方向のハンドル・区間をクリックして選ぶ仕組み・引きながらの切り替えが無いことは描画・入力の事実）。5章へ）
        *   `A3-3096` → `js/palette/OptionBarPositionGroup.js` `OptionBarPositionGroup`（■操作の通知。`step="any"` は `index.html` で確認。刻みは「ブラウザ既定（1）」の形）
        *   `A3-3102` → `js/palette/OptionBarPositionGroup.js` `OptionBarPositionGroup`（■キーとの関係。`isTextInputElement` が `number` を含み `KeyboardShortcuts` の手順2が何もしないことで確認。「ブラウザの欄の文字の取り消し」になる点は資料の記述で、ブラウザの実測はしていない）
        *   `A3-3121` → `js/palette/OptionBarPositionGroup.js` `OptionBarPositionGroup`（■保存。`js/palette/` に `localStorage` が無く、`#lastView` だけを持つことを確認）
        *   `01-139` → 基準点・角度：`js/palette/OptionBarTransformGroup.js` `OptionBarTransformGroup`（■キー）；比率の鍵・幅・高さ：`js/palette/OptionBarSizeGroup.js` `OptionBarSizeGroup`（■キー）
        *   `13-099` → `js/palette/OptionBarTransformGroup.js` `OptionBarTransformGroup`（■表示の規則）
        *   `13-089` → `js/palette/OptionBarSizeGroup.js` `OptionBarSizeGroup`（■キー。規則の中身は写さず `core/FocusKeyYieldRules` を指す）
        *   `13-132` → `js/palette/OptionBarSplitGroup.js` `OptionBarSplitGroup`（■まとまりの構成。理由は `OptionBarCornerGroup` の「名前と中身」を指す形にして重ねない）
        *   `13-136` → `js/palette/OptionBarSplitGroup.js` `OptionBarSplitGroup`（■操作の入口。メニューの「分割」「区間を消す」の項目があることも `MENU_DEFINITIONS` で確認して書いた）
        *   `A1-878` → `js/palette/OptionBarSplitGroup.js` `OptionBarSplitGroup`（■操作の入口。閉じるは結合（`J`・メニュー）、開くは「分割」「区間を消す」。資料の「🔗」のボタンは `index.html` に無いので書かず、メニューの項目と書いた）（表の移し先：`js/edit/PathSplitEditor.js` `PathSplitEditor`）
        *   `A3-1209` → 書かなかった（理由：`A1-878` と同じ事実。`A1-878` に書いた（`js/palette/OptionBarSplitGroup.js` `OptionBarSplitGroup` ■操作の入口））
        *   `A1-900` → `js/palette/OptionBarAlignGroup.js` `OptionBarAlignGroup`（■操作の入口。キー・メニューの項目・左のツールバーの微調整のボタンが無いことを確認）（表の移し先：`js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`）

### タスク8: そのほかのUI部品（`CanvasPalette`・`SidePanelColumn`・`UnitSnapGroup`・`ViewToggleGroup`・`ToolPalette`・`DevPanel`）
*   **作業内容** :
    *   コメントのみ変更（処理は変えていない）。変更：`js/palette/CanvasPalette.js`・`SidePanelColumn.js`・`UnitSnapGroup.js`・`ViewToggleGroup.js`・`ToolPalette.js`・`DevPanel.js`。
    *   `01-173` → `js/palette/CanvasPalette.js` `CanvasPalette`（■操作。ファイル選択の `input` を2つに分ける理由）
    *   `13-515` → `js/palette/CanvasPalette.js` 先頭（ファイルの操作のボタンを持たず、メニューの項目から呼ばれる。「作業ファイルの出力は無い」は `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（41行）に済みのため重ねない）
    *   `A1-1113` → 書かなかった（理由：`13-515` と同じ事実。`13-515` に書いた（`js/palette/CanvasPalette.js` 先頭））
    *   `13-523` → `js/palette/CanvasPalette.js` `CanvasPalette`（■持たないもの。読み込みの判定は `CanvasFileOperations`。空の名前などは `CanvasPaletteActions` の `onRename` の既存の記述を指すだけにした）
    *   `13-524` → `js/palette/CanvasPalette.js` `CanvasPalette`（■持たないもの。`index.html` の `--canvas-list-initial-rows`・`--canvas-row-height`（`.canvas-list` の `height`・`min-height`）と `SidePanelColumn.setScrollHeights`（`style.height`）で確かめた。数は書かず変数名を指した）
    *   タスク1の `A1-043`（後半）・`01-168`（ボタンの段は無い）→ `CanvasPalette` 先頭の「パネルにボタンの段は無い」に書いた（`index.html` の `#canvas-list-panel` の中身にボタンの段が無いことを確認。`01-168` は同じ事実）
    *   `01-674` → `js/palette/SidePanelColumn.js` `SidePanelColumn`（■構成。見出し・境目は `div`。`index.html` の `.side-panel-header`・`.side-panel-splitter` が `div` であることを確認）
    *   `A3-6028` → 書かなかった（理由：`01-674` と同じ事実。`01-674` に書いた（`js/palette/SidePanelColumn.js` `SidePanelColumn` ■構成））
    *   `13-630` → `js/palette/SidePanelColumn.js` `SidePanelColumn`（■知らないこと。持ち主の名前を足した。`SidePanelColumn.js` は import を持たないことを確認）
    *   `A1-952` → 書かなかった（理由：`01-687` と同じ事実。`index.html` の `#side-panel-column` の直前のコメントに書いた）。`SidePanelColumn` ■構成には「手順はそのコメントにある・本クラスは列の子の並びから読むので変えない」と参照だけを短く置いた
    *   `A3-6026` → 書かなかった（理由：`01-687` と同じ事実。`index.html` の `#side-panel-column` の直前のコメントに書いた。`A1-952` と同じく `SidePanelColumn` ■構成に参照だけを置いた）
    *   `01-132` → `js/palette/UnitSnapGroup.js` `UnitSnapGroup`（■まとまりの構成。`SHORTCUT_BINDINGS` にスナップのキーが無いことを確認）
    *   `13-067` → `js/palette/UnitSnapGroup.js` `UnitSnapGroup`（`aria-pressed` を付けない理由。規則の中身は写さず `core/FocusKeyYieldRules` を指す）
    *   `A3-2585` → 書かなかった（理由：`13-067` と同じ事実。`13-067` に書いた（`js/palette/UnitSnapGroup.js` `UnitSnapGroup`））
    *   `A3-2774` → `js/palette/UnitSnapGroup.js` `UnitSnapGroup`（押した直後も `blur` せず、`Ctrl` なしのショートカットは働く。`KeyboardShortcuts` の手順4が `aria-pressed` のボタンを対象外にすることと、`isSpaceYieldedElement` が `Space` の扱いだけを決めることで確認）
    *   `13-058` → `js/palette/ViewToggleGroup.js` `ViewToggleGroup`（`aria-pressed` を付けない理由。`core/FocusKeyYieldRules` を指す）
    *   `A1-953` → `js/palette/ToolPalette.js` `ToolPalette`（左のツールバーのドラッグ・見出しは無い。`index.html` の `#left-toolbar` に見出しが無く、`ToolPalette` にドラッグの処理が無いことを確認）
    *   `A3-2181` → `js/palette/ToolPalette.js` `ToolPalette`（前半：左のツールバーのボタンに `aria-pressed` を付けない）。後半（右のパネルの列の見出し・境目は `div`）は `01-674` と同じ事実で `SidePanelColumn` に書いた
    *   (2) `A3-6082` → `js/palette/ToolPalette.js` `ToolPalette`（`index.html` で `<canvas id="editor-canvas">`（989行）と `<nav id="left-toolbar">`（1067行）が `<body>` の直下の兄弟であることを確認して書いた。「`.float-window` ではなく `WindowManager` の対象外」は `js/core/WindowManager.js` の先頭に済みの事実なので、`WindowManager` の名前を挙げるだけにした）
    *   （タスク1の欄の `01-184` の記録の補足）`A3-6082` と同じ事実で、`A3-6082` に書いた（`js/palette/ToolPalette.js` `ToolPalette`）
    *   `13-038` → `js/palette/DevPanel.js` `DevPanelActions`（`DevPanel` の `#handleExport`・`#handleImport` が `try/catch` を持たず、`onImport` が例外を漏らすと結果表示欄の代入に進まないことを確認。`main.js` のコメントとは重ねず、部品側の事実だけ書いた）

### タスク9: 確認用ページとテスト（`sprite-check.html`・`SpriteCheckPage`・`test/`）
*   **作業内容** :
    *   `17-007` → `sprite-check.html` 先頭の HTML のコメント（ルートに置く・ビルドなしで開くだけで動く・スタイルは `<style>` に内包・`<script type="module">` は `js/check/SpriteCheckPage.js` の1つ。「`index.html` と同じく」の比較は書かなかった）
    *   `17-009` → `sprite-check.html` 先頭の HTML のコメント（`index.html` とは別に開く・エディタ本体からのリンクは置かない。`index.html`・`js/` に `sprite-check` への参照が無いことを Grep で確認）
    *   `A1-047` → 書かなかった（理由：`17-009` と同じ事実。`17-009` に書いた（`sprite-check.html` 先頭の HTML のコメント））
    *   `17-012` → `js/check/SpriteCheckPage.js` `SpriteCheckPage`（表の移し先：先頭。先頭の責務定義の「選んだJSはこのページで実行される」は既存。ページの DOM・`window`に触れ得る・無限ループで固まる・終わらない `await` で「読み込み中…」のまま、はクラスの JSDoc「■選んだJSの実行」に書いた）
    *   `17-014` → 書かなかった（理由：`17-012` と同じ事実。`17-012` に書いた（`js/check/SpriteCheckPage.js` `SpriteCheckPage`）。「（決定）」は書かず「対策は持たない」の形）
    *   `17-023` → `js/check/SpriteCheckPage.js` 先頭（import が `SpriteCheckInspector`・`SpriteCheckCanvas` だけで `DocumentFileIO` を import しないこと、`file.text()`・`Blob`・`URL.createObjectURL` を使うことを確認。3行に収まった）
    *   `17-042` → `js/check/SpriteCheckPage.js` `SpriteCheckPage`（表の移し先：先頭。クラスの JSDoc「■しないこと」：拡大縮小・移動・編集、複数ファイルの同時表示、組み立て用のJSの表示、終わらない `import` への対策。`js/check/`・`sprite-check.html` に wheel・mouse・pointer・`multiple` が無いことを確認）；エディタ本体からのリンク：`17-009` と同じ事実で `sprite-check.html` 先頭に書いた
    *   `A1-813` → `js/check/SpriteCheckPage.js` `SpriteCheckPage`（表の移し先：先頭。残りの分は `17-042` と同じ「■しないこと」に1回）；エディタから確認用ページへのリンク：`17-009` と同じ事実で `sprite-check.html` 先頭に書いた
    *   `07-183` → `test/core/KeyboardShortcuts.keydown.test.js` 先頭（行のドラッグ中のキーを確かめるテスト「行のドラッグ中（isDraggingとisCancelableDragがともに真）は…」が同ファイルにあることを中身で確認。表の移し先どおり）
    *   `14-214` → `test/edit/TransformInputRules.test.js` 先頭（期待値が手計算の固定値であることを確認）
    *   `15-141` → `test/io/DocumentFileIO.test.js` 先頭（`download*` は `document` に依存するためテストしない。同ファイルに `download` が0件であることを確認）
    *   `16-084` → 書かなかった（理由：`15-141` と同じ事実。`15-141` に書いた（`test/io/DocumentFileIO.test.js` 先頭））
    *   `16-080` → `test/io/CodeExporter.test.js` 先頭（偽の ctx の記録を `deepStrictEqual` で比べる・命令の並びと引数の一致でピクセルの一致ではない。`recordEditorDraw`・`recordExportedDraw`・`deepStrictEqual` を確認）
    *   `16-088` → `test/check/SpriteCheckInspector.test.js` 先頭
    *   `16-143` → `test/shapes/Ellipse.test.js` `describe('Ellipse.hitTest', …)` の直前のコメント（表の移し先：先頭。先頭の責務が3行を超えるため範囲のテストの前に書いた。`hitTest` の境界付近のテストが余裕を持たせた値（54.5・45.5・`limitRatio * 0.99`）であることを確認）
    *   `A3-4109` → `test/shapes/Ellipse.test.js` `describe('Ellipse の形の読み方（回転・裏返し）と描画・描画要素', …)` の直前のコメント（表の移し先：先頭。`outlinePointOf`・`radiusX`・`radiusY` で比べるテストを確認）
    *   `A3-4226` → 書かなかった（理由：`A3-4109` と同じ場所のコメントに「座標は許容誤差（1e-9）で比べる」として1文にまとめた。書いた先は `test/shapes/Ellipse.test.js` の同じコメント）
    *   `16-697` → `test/edit/ShapeAlignEditor.test.js` 先頭（`beginEdit`・`commitEdit` の呼び出しだけを記録し `moveShapesBy` の呼び出しは観測しないことをテストの偽の記録先で確認。手順は `js/edit/ShapeAlignEditor.js` の `apply` の JSDoc 83行）
    *   `16-1146` → `test/io/DocumentSerializer.migration.test.js` 先頭（【相違】実コードの事実：同ファイルの `describe` は版1→2・版2→3の2つだけ。先頭の責務定義は版3→4も挙げていたので版1→2・2→3だけに直し、版3→4の移行のテストは `DocumentSerializer.items.test.js` の「旧版からの移行」、版4→5は `DocumentSerializer.compound.test.js` の「版4から版5への移行」にある。5章へ）
    *   `16-1169` → `test/edit/ShapeStyleEditor.test.js` 先頭（テスト名の文字列は変えず、「パネル」はオプションバーを指すと書いた。`js/edit/ShapeStyleEditor.js` 38行の同旨の記述と一致を確認）
    *   経緯：`test/core/VectorModel.updateVertices.test.js` 先頭「updateVertexの従来の振る舞い」→「updateVertex（1頂点の更新・通知1回）の振る舞い」
    *   経緯：`test/edit/CanvasFileOperations.elements.test.js` 先頭「（Phase 11-06aから本作業までの間に書き出したJS・ほかが作ったJS）」→「（`source`を持たない書き出しのJS・ほかが作ったJS）」
    *   経緯：`test/edit/CompoundPath.flow.test.js` 先頭「複合パス（Phase 12-04）の」→「複合パスの」
    *   経緯：`test/shapes/PathJoinRules.test.js` 84行・99行の JSDoc「今の曲線はPhase 09-03a、弧はPhase 09-03bから結合できる線」→「（今の曲線・弧も結合できる線）」
    *   経緯：`test/shapes/PathJoinRules.test.js` 1795行の JSDoc「（Phase 09-02a）」→ 消した
    *   経緯：`test/io/CodeExporter.assembly.test.js` 17行「（開発資料2章の例と同じ形）」→「（パーツbody・headをimportし、headを上へ40ずらして重ねて描く）」。2行目「（P7のキャラ合成の形）」は計画・マイルストーンへの参照なので「（パーツを重ねて1つのキャラクターを描く形）」に直した
    *   経緯：`test/io/DocumentSerializer.roundtrip.test.js` 17行「（開発資料4章 shapes/）」→「（`toJSON().points`の長さ。arc・circleは5つ）」（`assertSameShape` が `toJSON().points.length` と比べることを確認）
    *   経緯：`test/check/SpriteCheckInspector.test.js` 25行「今までのJS（source入り）の形」→「`source` 入りの JS の形」（`SpriteSerializer.serialize` が `source` を持つ戻り値を返すことを `js/io/SpriteSerializer.js` 383行で確認）
    *   確かめ：`.js` のコマンドは出力が空、空行の `+`・`-` は無し。`sprite-check.html` はスクリプトで `OK`。変わったファイルは対象のファイルだけ（RES を除く）。`node --test` は 4457 件すべて合格。

### タスク10: 突き合わせ（固定タスク）
*   **作業内容** :
    *   突き合わせのスクリプト（node。リポジトリの外のスクラッチに置いた）で、表から取り出した212行（番号の重複なし）から REQ が挙げた13行を除いた199行と、(2) の5行・(3) の9行（計213の番号）が、4章に「`番号` → 」の形でちょうど1回ずつ出ているかを数えた（4章のタスク10・11の見出しの中は数えない。番号は行頭の列から取り、`14-115` と `14-1152` のような部分一致は起きない）。対象の外の番号が「`番号` → 」の形で出ていないことも同じスクリプトで確かめた。
    *   最初の実行で不足・重複が見つかったので、4章の記録の書き方だけを直した（コードは直していない）：(1) `A1-952` が `A1-952`・`A3-6026` の1行にまとめてあり `A1-952` に「→」が付いていなかった → 番号ごとの2行に分けた（タスク8の欄）。(2) `A3-5634`・`A3-6085` が「`番号`（(2)） →」の形で書いてあった → 「`番号` →」の形に直した（タスク6の欄）。(3) `01-184` がタスク1の欄とタスク8の欄の2か所に「→」付きで出ていた → タスク1の欄の記録を残し、タスク8の欄は補足の文（「→」なし）に直した。
    *   結果：対象の番号の数 213（(1) 199・(2) 5・(3) 9）、1回ずつ出た数 213、不足 0、重複 0、対象の外の番号 0。
    *   コメント以外の差分：`git diff -U0 c7e54cc -- js/palette js/wiring js/check js/main.js test` に2章 要件4のコマンドを掛けた出力は空（0行）。空行の `+`・`-` の行は 0。`index.html: OK`・`sprite-check.html: OK`（`node 〈スクリプト〉 c7e54cc index.html sprite-check.html`）。
    *   変わったファイルの数：`git diff --name-only c7e54cc` は41（本RES 1・`index.html`・`sprite-check.html`・`js/main.js`・`js/check/SpriteCheckPage.js`・`js/palette/` 15・`js/wiring/` 6・`test/` 16）。すべて2章「関連フォルダと論理クラス」の対象のファイルと本RESで、`js/core/`・`js/shapes/`・`js/io/`・`js/edit/`・資料・表は含まれない。
    *   `node --test`：4457 件中 4457 件合格（失敗 0・取り消し 0・飛ばし 0）。

### タスク11: 開発資料への反映は行わない（固定タスク）
*   **作業内容** :
    *   計画のコミット `c7e54cc` を基準に `git diff --name-only c7e54cc -- PROJECT_ARCHITECTURE.md _doc/arch ./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table` を実行し、出力が空（0件）であることを確かめた。開発資料・表は変えていない。
    *   開発資料の更新予定：なし（今回は資料を変えない。書き直しは後のサブフェイズで行う）。

## 5. 懸念事項・要確認ポイント
* 計画の数：対象の行 213（(1) 199・(2) 5・(3) 9）。タスク1〜9 に 28・26・23・27・20・22・28・19・20 行を割り当てた（計213。漏れ・重複なし）。
* 表で `相違` の印がある対象の行は `16-1146`（タスク9）。計画時点で、`test/io/DocumentSerializer.migration.test.js` の先頭は版1→2・2→3・3→4を挙げており、表（版1→2・2→3だけ）とも食い違う。タスク9で今のテストのファイルの分け方を確かめて書く。
* `A1-958`（✓の分。REQ の指定で `A3-6153` と同じ箇所に扱う）：計画時点で、`MenuBar` は `itemStates` の `checked` に従って項目に✓を描く仕組みを持つ（`js/palette/MenuBar.js` 135行）ことを確かめた。どの項目に✓が付くかは `js/core/MenuItemRules.js` の `MENU_DEFINITIONS` の `checkable` が決め、`compound`（複合パス）の項目は `checkable` でないので✓は付かない（`MenuItemRules.js` の定義 145行・153〜162行の `checkable`、231〜247行）。資料の「複合パスの項目に✓は付かない」は結果としては合うが、`MenuBar` が✓を描かないのではなく、規則が✓を持たせない。タスク5は `MenuBar` に仕組みだけ（✓は `checked` に従って描き、どの項目に付くかは `core/MenuItemRules` が決める）を書き、「複合パスの項目は✓を持たない」は持ち主（`core/MenuItemRules`）の外に写さないため、ここに挙げるだけにする（`js/core/` は今回変えない）。
* `13-501`（ツールバーは削除・結合・取り消し/やり直し等の頻繁に使う操作を置く場所）と `A1-043`（それらのボタンは `index.html` に置かない）は、今のツールバー（1行目＝メニューバー、2行目＝オプションバー）では食い違う見込み。タスク1で確かめ、実コードの事実を書いて、食い違えばここに挙げる。
* `A3-5064`（タスク2）は、復元で折りたたみだけが違うときに `model.onCollapsedChange` → `canvasLibrary.requestSave()`（`js/main.js` 538〜539行）が走るかで成り立つかが決まる。走るなら書かず、ここに挙げる。
* 前のサブフェイズで書いた行（`10-021`・`01-596`・`A3-588`）は、計画時点で前のフォルダのコメントにあることを確かめた（`js/core/ShapeFactory.js` 55行・`js/core/WindowManager.js` 12行・`js/main.js` 538行）。今回のファイルに足す分は無い見込み。
* 今回の範囲の外で見つかった経緯（変えない。後のサブフェイズへの申し送り）：`test/edit/CanvasFileOperations.items.test.js:55`・`test/edit/CanvasFileOperations.test.js:319`・`test/io/FileContentReader.elements.test.js:3`・`:64`・`test/io/FileContentReader.test.js:73`・`test/io/SpriteSerializer.items.test.js:28`（「今までのJS」）、`test/io/SpriteSerializer.items.test.js:93`（「本作業の前の値」）。テストの名前（文字列）に残る「従来」「Phase …」は REQ の決定で直さない。
* タスク2の実施で見つかった点：(1) `02-703`（資料「`main.js` に操作モードの判定は無い」）は、実コードの `main.js` に `inputTracker.getMode()` の比較（`shouldRestoreSelection` 71〜72行付近・`ensureSelectMode`・`selectShapeTool`）があるため、一般には成り立たない。削除の振り分けに限って書いた。(2) `A2-1027`：範囲選択（`InputTracker` の `getEditableShapes().filter(... intersectsRect ...)`）が変えられる図形だけを対象にすることは、`InputTracker` の JSDoc に言葉では無い（`js/core/` は今回変えない）。(3) `A3-5064` は成り立つため `onImport` のコメントに書いた（上の「`A3-5064`（タスク2）は…走るなら書かず」の見込みは外れ、`replaceAllShapes` は `onCollapsedChange` を通知しない）。目視確認の推奨：`resizeAndRenderViews` の JSDoc の「キー1回につき描き直しが1回増える」と `Tab` の動き（コードの流れから書いた。実機の計測はしていない）。
* タスクをまたぐ同じ事実の組（2章 要件1）は、書く先のタスクを計画で決めた。後のタスクで書く先を変えたときは、先のタスクの記録も直す。
* （タスク1で確かめた）`13-501`：資料は「ツールバーは削除・結合・取り消し/やり直し等の頻繁に使う操作を置く場所」だが、実コードのツールバー（`index.html` の `#toolbar`）は1行目＝メニューバー・スタイル、2行目＝位置・大きさ・変形・整列・角・分割で、取り消し・やり直し・削除・結合のボタンは無い（`js/core/MenuItemRules.js` の `MENU_DEFINITIONS` の `undo`・`redo`・`delete`・`join` の項目とキー）。実コードの事実を `A1-043` として `index.html` の先頭に書き、`13-501` の「頻繁に使う操作を置く場所」は書かなかった。
* （タスク1）`01-066` の先頭への記述で、資料の「例外は2つ」を `#tool-select`・`#tool-vertex`（`ToolIconWiring`）と `#unit-snap-unit-toggle`（`UnitSnapGroup`）に直した。`index.html` の先頭のコメントは5行になり、「責務を3行以内」の義務（`.js` のみ）の対象外。目視確認を推奨：`index.html` を開いて表示が変わらないこと。
* （タスク1）`01-168`・`A1-043` の後半は `CanvasPalette` にまだ書かれていない（タスク8で書く前提）。タスク8で書かない場合は `index.html` の `#canvas-list-panel` の直前へ戻す必要がある。→ タスク8で `CanvasPalette` 先頭に書いた（戻す必要は無い）。
* （タスク8）目視確認の推奨：`DevPanelActions` の「両コールバックの例外を捕捉しない」は `#handleExport`・`#handleImport` のコードから書いた（実行して確かめていない）。`ToolPalette` の「ボタン上の押下がキャンバスに届かない」は DOM が兄弟であること（イベントが伝わる経路に無い）から書いた（実機では未確認）。
* （タスク3で確かめた）`A3-4700` の「ドラッグ中の `Space` はカーソルの形だけが変わる」は `ItemListRowDrag` の外（`InputTracker` のキー・カーソル）が担う事実で、書かなかった（持ち主が確かめきれていないため）。`53-093` の置き場所の理由は先頭の責務定義でなくクラスの JSDoc に書いた。目視確認の推奨：`ItemListWiring` クラスの JSDoc の「`resize` は `devicePixelRatio` の変化も拾う」（資料の記述に従い、ブラウザの実測はしていない）。
* （タスク4）`A3-4637`（スクロールする一覧の箱をクリックした後、矢印・`PageUp` などがブラウザの既定で一覧をスクロールすることがある）は、ブラウザの既定の動きで、コードだけでは確かめられない。資料の記述のとおり「ことがある」の形で `ItemListPanel` のクラスの JSDoc に書いた。実機での目視確認を推奨する（コンストラクタには `focus` で `blur()` する処理がある）。
* （タスク4）`A3-4580` の書いた先：表の移し先はクラスの JSDoc だが、通知の定義（`ItemListPanelOptions` の `onRowHover`）に1回だけ書いた（`13-601` と同じ事実）。`33-019` は `startNameEdit` の `keydown` の `//` の既存の文に「`Esc` が選択の解除を起こしてしまうため」を足した。
* （タスク4）`ItemListPanel` のコンストラクタの `mousedown` の `//` に「今のキャンバスと同じ」という比べる言い方が残っている（今回の対象の行・経緯の検索の語句に当たらないので変えていない）。
* （タスク4）将来 `startNameEdit` に `Tab` の扱いを足すときは、`startNameEdit` の JSDoc の「`Tab` は `blur` で確定するだけ」と `resolveNameEditKey`（`js/core/ItemListRules.js`）の戻り値を合わせて直す。
* （タスク5）`A3-6153`・`A1-958` の「複合パスの項目に✓は付かない」は `MenuBar` に書かず、ここに挙げるだけにした（持ち主は `core/MenuItemRules` の `MENU_DEFINITIONS` の `checkable`。`checkable` は `outline`・`background`・`grid`・`hidePanels` だけ）。
* （タスク5）`A1-956`：上端の2行のうちオプションバーの行側の事実（まとまりの出し分け・開閉の処理が無い）は `MenuBar` が担わないため、`MenuBar` の先頭には「中身の入れ替えは持たない」とだけ書いた。オプションバー側はタスク1で `index.html` に書いた分で足りる。目視確認の推奨：`MenuBar` の「メニューは左端に並び項目の数が少ない前提」（`MENU_DEFINITIONS` の今の形から書いた。ブラウザの実測はしていない）。
* （タスク6）目視確認の推奨：`SidePanelWiring` の `Tab` と `relayout()` の説明（`visibility: hidden` で高さ・折りたたみが残る）。`72-033` の「起動の後に知らせが出ると一覧の部分が縮む」は資料の記述を `relayout()`（`canvasFileOperations.onChange`）の流れから書いた（実機では未確認）。`A2-637` の `checkFormat` が版2を受理する点は `ToolIconWiring` の外の事実のため書いていない。
* （タスク7）`A1-856`・`A1-868`・`A1-877`：区間の切り替えのハイライト表示・角の点を見分ける表示・方向線（ハンドル）・曲線の方向のハンドル（引っ張る点・ドラッグでの操作）・区間をクリックして選ぶ仕組み・引きながらの直線と曲線の切り替えが無いことは、描画・入力の側（`js/core/` の `CanvasManager`・`InputTracker` など）と `js/edit/PathCornerEditor.js`・`js/shapes/PathSegmentKindRules.js` の事実で、`OptionBarCornerGroup` は担わないため書かなかった（コードでは確かめていない。後のサブフェイズで資料の「無い機能・やらないこと」の一覧へ回す）。`OptionBarCornerGroup` には入口（キー・メニューの項目が無く、まとまりのボタン・チェックボックスだけ）のみ書いた。
* （タスク7）`A1-878`：資料は閉じるを「結合 J・🔗」とするが、`index.html` に 🔗 のボタンは無い（`MENU_DEFINITIONS` の「結合」の項目とキー `J`）。実コードの事実（メニューの項目）を書いた。目視確認の推奨：`OptionBarPositionGroup` の「ブラウザの欄の文字の取り消しになる」「矢印の刻みはブラウザ既定（1）」（資料の記述と `step="any"`・`isTextInputElement` から書いた。ブラウザの実測はしていない）。
* （タスク9）`16-1146`（相違）：`test/io/DocumentSerializer.migration.test.js` の先頭は版3→版4も検証すると述べていたが、同ファイルのテストは版1→2・版2→3だけだった。先頭を版1→2・2→3だけに直し、版3→4は `DocumentSerializer.items.test.js`、版4→5は `DocumentSerializer.compound.test.js` で確かめていることを書いた。
* （タスク9）目視確認の推奨：`sprite-check.html` を開いて表示が変わらないこと（`<!DOCTYPE html>` の直後に HTML のコメントを置いた）。`test/check/SpriteCheckInspector.test.js` の `makeSpriteDataWithSource` の @returns「書き出しの戻り値に `source` を足したもの」は、`serialize` が既に `source` を含むため実態とずれるが、対象の行・経緯の表に無いので変えていない。
