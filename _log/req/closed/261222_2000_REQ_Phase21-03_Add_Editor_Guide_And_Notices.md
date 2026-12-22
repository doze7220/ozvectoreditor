# 作業指示書 REQ: Phase 21-03 : エディタを足す手順と、外への知らせ
* ルール: `./PROJECT_CONSTITUTION.md`
* 開発資料: `./PROJECT_ARCHITECTURE.md`

## 【作業手順（厳守事項）】
本プロンプトは「計画立案」のみを目的とする。**絶対にコードの修正（ファイルの書き換え）を行わないこと。** 計画立案のみに留めること。
1. ルール（`PROJECT_CONSTITUTION.md`）と開発資料（`PROJECT_ARCHITECTURE.md`。入口の地図）を読むこと。そのうえで、開発資料の「ソースの引き方」に従って各ファイルの先頭の責務定義を見て、本REQの【関係する範囲】に当たるファイルを探し、そのソースだけを読む。関係しない層・概念のソースは読まない。挙げた項目の外に関係しそうなものが見つかったときは、読んでよいが、読んだ範囲と理由を作業計画書の懸念事項に書く。
2. 以下の【実装要件】を満たす作業計画を立案し、AIがハルシネーションを起こさない適切なスコープを持つタスクリストを構築すること。開発資料に更新・追加すべき設計や責務の変更がある場合は、作成する作業計画書（RES）内の『関連フォルダと論理クラス』『開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定』項目にリストアップしておくこと。
3. 計画を出力する前に内部で自己監査を行い、ルール・開発資料の責務違反がないか確認して計画を純化すること。（※監査プロセスのテキスト出力は不要）次に当たる計画は直すこと。
   * コードの処理を変えること（変えてよいのは、コメントと資料だけ）。
   * 手順を、開発資料に直に書くこと（記載基準により、複数のファイルに書き足す手順はソースのコメントに書き、開発資料からはその場所を指す）。
   * 推測で手順を書くこと（書く所は、すべて実コードで確かめる）。
4. 監査を通過した計画を、作業計画書テンプレート（`./_log/TEMPLATE_RES_ImpretonPlan.md`）に完全に準拠したフォーマットで、作業計画書（`./_log/res/YYMMDD_HHMM_RES_Phase21-03_Add_Editor_Guide_And_Notices.md`）として新規作成し出力すること。RES冒頭に、参照元REQのファイル名（`261222_2000_REQ_Phase21-03_Add_Editor_Guide_And_Notices.md`）を必ず記載すること。
5. チャットにて「計画書の作成が完了しました。タスクを実行するための新しいチャットへ移行してください」と報告すること。

## 【関係する範囲】
* 関係する:
  * `PROJECT_ARCHITECTURE.md`（全体）、`README.md` の「プロジェクト構造」の図。
  * エディタのモードを扱う所：`js/common/core/EditorModeRules.js`・`js/common/core/EditorModeState.js`・`js/common/wiring/EditorModeWiring.js`・`js/common/io/EditorModeStorage.js`・`js/common/core/KeyboardShortcuts.js`（`modes`）・`index.html`（`data-mode-only` など、モードで出し分ける所）。
  * エディタの組み立てのファイル `js/vector/VectorEditorSetup.js`・`js/character/CharacterEditorSetup.js` と `js/main.js`。`js/vector/wiring/` のつなぎのファイルは、先頭の責務定義だけでよい。
  * ファイルのドロップのモードごとの扱い：`js/common/wiring/FileDropWiring.js`・`js/common/core/FileDropRules.js`・`js/common/edit/CanvasFileOperations.js`（`importDrop`）・`js/common/edit/CanvasDropRules.js` の、`isCharacterMode` を扱う所。
  * 検査：`tools/check-rules.js` の `parseRuleLine`・`isImportAllowed` の JSDoc（表の書式と照らし方。読むだけ）。
  * 要件5に挙げたコメントの所。
  * ファイルの種類の見分けの登録（`js/common/io/FileContentReader.js`）、保存先（`js/character/io/CharacterStorage.js` を例として）、全消去（`js/common/edit/SavedDataEraser.js`）、プロジェクトのzip（`js/common/edit/CanvasZipExporter.js`・`js/common/edit/CanvasDropImporter.js`）。
  * `js/`・`test/`・`tools/`・`index.html`・`sprite-check.html`・`asset/sprite/` の md の、コメント・本文の中のパス（探して直すだけ）。
* 関係しない: 図形・選択・描画・履歴の中身、OZ Engine とゲームのリポジトリ、リポジトリの外のスキル（読み書きしない。知らせの文面はこのREQの内容から作る）、`_doc/`・`_log/` の過去の記録。

## 【前提（前の作業でできているもの）】
着手の時点で違っていたら、懸念事項に書いて止める。
* `js/` は `js/common/`（2つ以上のエディタが実際に使うもの）・`js/vector/`・`js/character/` に分かれ、それぞれの中に役割のフォルダ（`core/`・`edit/`・`io/`・`palette/`・`shapes/`・`wiring/`）がある。`test/` も同じ分け方。依存の向きは、開発資料の `import-rules` の表と `node tools/check-rules.js` で検査できる。
* エディタごとの生成・注入・購読は、組み立てのファイルが持つ。`js/main.js` は共通の部品の生成と、エディタをまたぐつなぎ、起動の順を持つ。組み立ての形はエディタで違う。
  * キャラクター：`js/character/CharacterEditorSetup.js` の `createCharacterEditor(deps)` を1回呼ぶ。
  * ベクター：`js/vector/VectorEditorSetup.js` の `createVectorEditor(deps)` を呼び、その戻り値の `connectCanvasLibrary`・`connectCanvasFiles` を後から呼ぶ2段。`CanvasLibrary` が1段目で作る `historyManager` を要り、2段目の部品が `CanvasLibrary`・`CanvasFileOperations` の実物を要ることと、購読の順を守るため。理由の正本は同じファイルの先頭のコメント。描画・ツールの切り替え・オプションバー・キーの操作のつなぎは `js/vector/wiring/` のファイルに分かれている。
* `import-rules` の表の `js/vector/`・`js/character/` を出元とする行（`出元だけ:` は組み立てのファイル）により、同じエディタの中の役割のフォルダの間では、JSDoc の型参照の向きが違っていても `node tools/check-rules.js` は違反にしない（例：`js/vector/palette/` → `js/vector/core/`）。実行時の import は違反になる。2026-12-22 に、リポジトリの外の写しで検査を厳しくして確かめ、今のコードに向きの違う型参照は無かった。
* `main.js` を名指しするコメントは、今の持ち主に合わせて直してある。名指しが残っている所もあるが、直すのは要件5に挙げたものだけとする（ほかに事実と違うものを見つけたら、懸念事項に書く）。
* ファイルの種類の見分けは、`FileContentReader` に渡す「ファイルの種類の読み取り」の並びに登録する形で、1件の形の typedef の JSDoc に、種類を足すときの書き足す所がある。
* `core/X` のように役割のフォルダとファイル名だけで書いた略記は、残してよい決まり（ファイル名がリポジトリの中で1つに決まるため。開発資料の「ソースの引き方」にある）。
* モードは今2つ（ベクター・キャラクター）で、「もう片方へ切り替える」前提の所がある（`EditorModeRules` の `resolveNextEditorMode`、`EditorModeWiring` の `body` のクラスなど）。

## 【実装要件】
次のエディタ（サウンド・アニメーションなど）を迷わず足せるように手順と決まりを仕上げ、置き場所が変わったことを、このリポジトリの外で使っている所に知らせる文面を用意する。アプリの動きは変えない。

*   **要件1: 新しいエディタを足す手順**
    *  手順の本文は、モードの一覧の持ち主（`EditorModeRules.js` の `EDITOR_MODE`）の JSDoc に書き、開発資料の「ソースの引き方」から1行で指す。
    *  次の項目を、それぞれ「どのファイルに・何を書き足すか」で書く。細かい決まりが別のファイルの JSDoc にあるものは、写さずに指す。
        *  フォルダ（`js/<エディタ>/` と、要る役割のフォルダだけ。`test/<エディタ>/`）と、共通に入れるかの基準（2つ以上のエディタが実際に使うものだけ。使うようになった時点で共通へ移す）。
        *  組み立てのファイルと、`main.js` からの呼び出し・エディタをまたぐつなぎの置き方。手本は、キャラクターの1回呼ぶ形（`createCharacterEditor(deps)`）とする。2段に分けるのは、共通の部品がそのエディタの部品を先に要るなど、1回では順を守れないときだけで、ベクターの2段の理由は `VectorEditorSetup.js` の先頭のコメントを指す。呼ぶ位置（同じ通知元・`window`・`document` への登録の順）の決まりは、写さずに `main.js` と組み立てのファイルのコメントを指す。
        *  モードの登録（モードの値・呼び名・切り替え・題名・離れるときの処理・画面の出し分け・ショートカットの `modes`・読み込み中やドラッグ中に切り替えない判定 `canSwitchEditorMode` に渡す値）。2つのモードの前提で書かれていて、3つ目を足すときに直す必要がある所を、ファイルとメソッドの名前で挙げる。
        *  メニューの項目の渡し方。
        *  保存の持ち方（エディタごとに別の保存先にする。プロジェクトの一覧は `CanvasLibrary` の1か所、別のエディタのデータへのつながりは識別子で持つ。全消去は `SavedDataEraser`、プロジェクトのzipは書き出し・読み込みのそれぞれ1か所に足す）。
        *  画面を隠す・閉じるときの保存（`main.js` の `visibilitychange`・`pagehide` での保留中の自動保存の確定と、`beforeunload` での保存していない変更の確認）。
        *  プロジェクト・フォルダを消すときに、中のそのエディタの物も一緒に消すつなぎと、削除・全消去の確認に出す数・名前（今は `main.js` が `deleteNodeWithCharacters`・`countProjectCharacters`・`listUnexportedCharacters` を渡している所）。
        *  ファイルの種類の見分けの登録。
        *  ファイルのドロップの、モードごとの扱い（今は `isCharacterMode` の真偽で渡している）。
        *  検査の表（`import-rules`）への行の追加。組み立てのファイルの行を足すと、そのエディタの中どうしの型参照の向きは検査で落ちなくなるので、監査で目で見ることも書く。
    *  書いた手順は、キャラクターエディタを例に、実コードのその場所に実際に今の登録があることを1つずつ確かめ、結果をRESに書く。
    *  3つ目のエディタのための仕組みは作らない。直す必要がある所は、手順に書くだけにする。
*   **要件2: 開発資料と、古いパスの残り**
    *  開発資料の層の地図・依存の向き・表で照らせない向き・責務の持ち主・用語・ソースの引き方が、新しい置き場所と実コードに合っているかを1項目ずつ確かめ、合わない所を直す（資料の直しは最終タスクで行う）。
    *  `js/`・`test/`・`tools/`・`index.html`・`sprite-check.html`・`asset/sprite/` の md に、古いパス（`js/core/`・`js/edit/`・`js/io/`・`js/palette/`・`js/shapes/`・`js/wiring/`、`test/` の同じ形）が残っていないことを検索で確かめ、残っていれば直す。書き出し済みのファイル（`asset/sprite/` の JS）は書き直さない。
    *  コメント・開発資料が指すファイル名・メソッド名のうち、パスで書いたものが実在することを確かめる。
    *  `README.md` の「プロジェクト構造」の図を、新しいフォルダに合わせる。
    *  開発資料の「表で照らせない、判断の要る向き（監査で見る）」に、同じエディタの中の役割のフォルダの間の型参照の向きを足す（【前提】のとおり、検査では違反にならないため。最終タスクで行う）。
*   **要件3: エンジンへの連絡票**
    *  RESの「詳細作業内容」に「エンジンへの連絡票（そのまま貼れる）」として書く。**エンジンのリポジトリは読み書きしない。**
    *  内容：OZ Vector Editor の中でファイルの置き場所が変わったこと。エンジンの資料 `oz/ENGINE_API.md` の23章「形式の記載箇所」の行（2026-12-22 の時点で927行）が指す3つのパスの、前と後。

       | 前 | 後 |
       | --- | --- |
       | `js/io/SpriteSerializer.js` | `js/common/io/SpriteSerializer.js` |
       | `js/io/CodeExporter.js` | `js/common/io/CodeExporter.js` |
       | `js/io/CharacterModuleExporter.js` | `js/character/io/CharacterModuleExporter.js` |
    *  合わせて書くこと：書き出したファイルの形・版・描画は変わらず、書き出し済みの絵とキャラクターは書き出し直さなくてよいこと。新しく書き出すスプライトのJSは、説明のコメントの中のパスが1か所変わる（`js/core/OpacityLayerRenderer.js` → `js/common/core/OpacityLayerRenderer.js`）が、動きに関わらないこと。ゲームのリポジトリにある `ENGINE_API.md` の写し（バトリティア・fanq）は、エンジンの資料を写し直すときに直ること。
    *  パスは、書く前にこのリポジトリの実ファイルで確かめる。
*   **要件4: スキル `ozve-drawing` の直しの文面**
    *  RESの「詳細作業内容」に、発注者がそのまま置き換えられる形（前の文字列・後の文字列）で書く。対象は、発注者の `~/.claude/skills/ozve-drawing/SKILL.md` の8行目にある `D:\ozlab\ozvectoreditor\js\io\SpriteSerializer.js` → `D:\ozlab\ozvectoreditor\js\common\io\SpriteSerializer.js` の1か所（2026-12-22 に確認。同じスキルが指す `tools\check-ozve.js` は変わらない）。
    *  **スキルのファイルは実装AIが書き換えない。** 置き換えは発注者が行う。
*   **要件5: 事実と違うコメントの直し**
    *  次の6か所だけを、実コードを確かめてから、今の形に合わせて直す。**直すのはコメントだけ**で、コードと、`index.html` の要素・属性・CSS の宣言には触れない。確かめた結果、コメントが正しければ直さず、RESに書く。ほかに見つけた誤りは直さず、懸念事項に書く（要件2の古いパス・実在しない名前を除く）。

       | 場所 | 今のコメント | 2026-12-22 に確かめた事実 |
       | --- | --- | --- |
       | `js/common/palette/ToolPalette.js` のクラスの JSDoc | 隠す仕組みは `index.html` のCSSと `main.js` | `body` のクラスを付け外しするのは `js/vector/wiring/DisplayWiring.js` |
       | `index.html` のスナップの単位のボタンのCSSの直前（1119行） | 文字は `main.js` が付ける | 付けるのは `js/vector/palette/UnitSnapGroup.js` |
       | `js/vector/wiring/OptionBarGroupWiring.js` の `wireOptionBarPositionGroup` の中（33行） | 表示の同期は `model.onChange` のみで行う | 同じ関数が `transformInputSettings.onChange` にも登録している（ほかの関数の同じ文は、この直しの対象ではない） |
       | `js/vector/VectorEditorSetup.js` の `syncOptionBarGroupVisibility` の JSDoc（537・538行） | 上の9つのまとまり | `setVisible` の呼び出しは10個で、まとまりは8個、残り2個は線・塗りの設定の小パネル。数を書かない形に直してよい |
       | `js/vector/edit/StyleEyedropper.js` の先頭の呼び出し元と、待ち受けをやめる操作の一覧 | モードを離れるときの `stop()` が無い | `VectorEditorSetup` の `leave` が `stop()` を呼ぶ |
       | `index.html` の `.toolbar-group[hidden]` の直前（737行） | 出す・隠すは `VectorEditorSetup` が切り替える | キャラクターエディタのまとまりは `js/character/wiring/` が部品の `setVisible` で切り替える |
*   **確かめること**
    *  `node --test` が全件合格し、`node tools/check-rules.js` が通る。
    *  テストプレイ（発注者）：強制再読み込み（`Ctrl`+`F5`）の後、両方のモードが開き、コンソールにエラーが出ない（コメントと資料だけの変更なので、これだけでよい）。連絡票をエンジンの側へ渡し、スキルの1か所を置き換える。

## 【今回やらないこと】
* サウンド・アニメーションのエディタと、そのための空のフォルダ・仕組み。モードを3つ以上にできるようにする変更。
* コードの処理の変更。使われていないコードの片付け、大きいファイルの分割。見つけた不具合・掃除の候補は懸念事項に書く（要件5の6か所のコメントだけは直す）。
* `tools/check-rules.js` の照らし方の変更（型参照の向きを検査で落とせるようにすること）。
* `_doc/`・`_log/` の過去の記録の中のパスの直し（`COWORK_STATUS.md`・`PROJECT_MILESTONE.md` は設計の側で直す）。
* OZ Engine・ゲーム・リポジトリの外のスキルのファイルの書き換え。

## 【計画書に必ず含めるべきタスクごとの作業】
AIが作成する計画書（RES）のタスクリストには、個別の実装タスクの後に、以下の作業を必ず含めること。
*   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
*   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
*   開発資料（`PROJECT_ARCHITECTURE.md`）の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。

## 【計画書に必ず含めるべき固定タスク】
AIが作成する計画書（RES）のタスクリストには、全実装タスクの後に、以下のタスクを必ず含めること。
*   各タスクで記録した『開発資料の更新予定』を確認し、開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する。反映は資料冒頭の記載基準に従い、今の形だけを書く（ファイルの責務・決まり・手順はソースのコメントに書き、Phaseの番号・経緯は書かない）。
    *   ※ 実装AIによる開発資料の書き換えは、本ワークフローにおいて原則禁止であるが、**この最終タスクのみ明示的な例外とする**。後続タスクが存在せず、資料の変更によって他タスクの前提が動く危険がないためである。個別の実装タスク内で資料を書き換えてはならない。

## 【計画立案時の絶対遵守ルール (Constraints)】
*   **機能を変えない** : 変えてよいのは、コメント（`index.html` のコメントを含む）と、資料（`PROJECT_ARCHITECTURE.md`・`README.md`・`asset/sprite/` の md）だけ。
*   **タスクごとの監査のあり／なし** : 各タスクに「監査: あり／なし」を付ける（RES テンプレートのタスクの欄）。エディタを足す手順を書くタスクは「あり」（手順と実コードが合うかを見る）。パスの直しだけのタスクは「なし」でよい。要件5のコメントの直しのタスクは「あり」（直した文が実コードと合うかを見る）。
*   **ソースのコメント** : REQ・RES・Phaseの番号と、「移した」「以前は」のような経緯をソースに書かない。
*   **アーキテクチャの維持** : 外部フレームワーク・外部ライブラリ・ビルドツールを導入しない Vanilla JS の原則を維持すること。
