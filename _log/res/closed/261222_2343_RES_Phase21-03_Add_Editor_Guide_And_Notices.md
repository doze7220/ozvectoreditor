# RES: 作業計画・作業レポート (Phase 21-03) : エディタを足す手順と、外への知らせ
* 参照元REQ: `./_log/req/261222_2000_REQ_Phase21-03_Add_Editor_Guide_And_Notices.md`

## 1. 作業目的
次のエディタ（サウンド・アニメーションなど）を迷わず足せるように、書き足す所の手順をソースのコメントに書き、開発資料・README・コメントを今の置き場所と実コードに合わせる。置き場所が変わったことを、エンジンの側とスキル `ozve-drawing` へ知らせる文面を用意する。変えるのはコメントと資料だけで、コードの処理・画面・保存・書き出しは変えない。

## 2. アーキテクチャ設計

### 着手前の確認（2026-12-22、実コードで確かめた結果）
*   REQの【前提】は実コードと合う。`node --test` は8,167件すべて合格、`node tools/check-rules.js` は違反0件。
*   REQの記述と実コードが違った所は1つ：新しく書き出すスプライトのJSで変わる説明のコメントのパスは、1か所ではなく**2か所**（要件3）。連絡票は実コードに合わせて2か所と書く。

### 要件1: 新しいエディタを足す手順
*   本文は `js/common/core/EditorModeRules.js` の `EDITOR_MODE` の JSDoc に書く（下の下書き）。開発資料からは「ソースの引き方」の1行で指す（最終タスク）。
*   書き方：書き足す所だけを並べ、細かい決まりは名前を挙げた先のコメントを指す。モードが2つの前提で書かれていて中身を書き直す所には【要書き直し】を付ける。書き直した後の形は決めない（3つ目のエディタを足すときに決める）。
*   **下書き**（タスク1で、1行ずつ実コードと照らしてから書く。`EDITOR_MODE` の値の行は変えない）

```js
/**
 * エディタのモードの値（唯一の定義箇所）。
 *
 * ■ 新しいエディタを足す手順
 *   書き足す所の一覧。細かい決まりは、名前を挙げた先のコメントが持つ（ここへ写さない）。手本はキャラクターエディタ。
 *   `<エディタ>`はフォルダの名前とモードの値、`<Editor>`はその頭を大文字にした名前。
 *   【要書き直し】は、モードが2つの前提で書かれていて、3つ目を足すときに中身を書き直す所（印の無い所は1件足すだけ）。
 *
 *   1. フォルダ
 *      - `js/<エディタ>/`と、その中の要る役割のフォルダだけ（`core/`・`edit/`・`io/`・`palette/`・`shapes/`・`wiring/`。責務は`PROJECT_ARCHITECTURE.md`の1章）。
 *        テストは`test/<エディタ>/`の同じ形。空のフォルダは作らない。ファイル名は`js/`の中で重ならない名前にする（コメントの略記`core/X`が名前で引けるように）。
 *      - `js/common/`へ入れるのは、2つ以上のエディタが実際に使うものだけ。1つしか使わない間はそのエディタのフォルダに置き、
 *        2つ目が使うようになった時点で`js/common/`へ移す（ほかのエディタのフォルダから import しない）。
 *   2. 組み立てのファイルと`js/main.js`
 *      - `js/<エディタ>/<Editor>EditorSetup.js`に`create<Editor>Editor(deps)`を書き、部品の生成・注入・購読を持たせる。
 *        `js/main.js`が1回呼び、エディタの外から使う口を戻り値で返す（手本は`CharacterEditorSetup`の`createCharacterEditor`）。
 *      - 2段に分けるのは、共通の部品がそのエディタの部品を先に要るなど、1回では順を守れないときだけ（例と理由は`VectorEditorSetup`の先頭のコメント）。
 *      - 呼ぶ位置（同じ通知元・`window`・`document`への登録の順）は、`js/main.js`の`DOMContentLoaded`の直前と各呼び出しの直前のコメント、
 *        2つの組み立てのファイルの先頭の「守る順」に従い、足した組み立てのファイルの先頭にも「守る順」を書く。
 *      - エディタをまたぐつなぎは`js/main.js`だけに置く。ほかのエディタの部品は import せず、`js/main.js`が関数にくるんで`deps`で渡す（例：`switchToVector`）。
 *      - 共通の部品からエディタを呼んでいる所にも足す：`cursorSpriteWiring`の`requestCursorRefresh`（カーソルの当て直し）、最後の`start()`（一覧の読み込み）。
 *   3. モードの登録
 *      - 本ファイル：`EDITOR_MODE`に値を足す。【要書き直し】`isEditorMode`・`getEditorModeLabel`（呼び名）・`resolveStoredEditorMode`（キャラクターエディタの値とだけ比べる所がある）、
 *        `resolveNextEditorMode`（もう片方のモードを返す）、`canSwitchEditorMode`（受ける値がベクターとキャラクターの名前で決まっている。足すエディタの`loading`・`busy`・ドラッグ中も見る）。
 *      - `EditorModeState`：【要書き直し】コンストラクタ（キャラクターエディタの値のほかはベクターエディタにする）。`isCharacter`と同じ形の照会を足す。
 *      - `EditorModeWiring`：【要書き直し】`CHARACTER_MODE_CLASS`と`#sync`（`body`のクラス1つの有無で2つのモードを分ける）、`#handleClick`（ボタン1つで次のモードへ切り替える）。
 *      - `js/main.js`の`EditorModeWiring`の生成：`canSwitch`（`canSwitchEditorMode`へ渡す値）・`leaveHandlers`（離れるときの処理。無ければ空の関数）・`titleSources`（題名の元）。
 *        `leaveHandlers`・`titleSources`は`EDITOR_MODE`の全部の値の分が要る（欠けると起動時に`Error`）。
 *      - `index.html`の画面の出し分け：要素に付ける属性の選び方は、CSSの塊「モードごとの出し分け」の直前のコメント。
 *        【要書き直し】その塊の2つのルール（キャラクターエディタでなければベクターエディタの要素を出す）。
 *      - キー：`KeyboardShortcuts`の`SHORTCUT_BINDINGS`のエントリの`modes`（決まりはその表のJSDoc）。【要書き直し】`BOTH_MODES`（2つのモードの並びで、「全部のモード」の意味で使っている）。
 *        そのエディタだけのツールの値は、`InputModes`の`CharacterOperationMode`と同じ形で足す。
 *        組み立てのファイルで、`mode`と`isActive`を渡して`KeyboardShortcuts`をもう1つ作る。
 *      - 入力の部品（`CharacterInputTracker`など）にも`isActive`を渡し、ほかのモードの間は働かせない。
 *   4. メニュー
 *      - 項目の定義と押せる／押せないの規則を`js/<エディタ>/core/`に置く（手本と項目の足し方は`CharacterMenuItemRules`の`CHARACTER_MENU_DEFINITIONS`の直前）。
 *      - `index.html`にメニューバーと覆いの要素（`#character-menu-bar`・`#character-menu-backdrop`と同じ形）を足す。
 *      - 組み立てのファイルで、`barSelector`・`backdropSelector`・`itemSource`・`commands`などを渡して`MenuBarWiring`をもう1つ作る（`KeyboardShortcuts`より前）。
 *   5. 保存
 *      - 保存先はエディタごとに別にする（`js/<エディタ>/io/`。手本と、データベースを分ける理由は`CharacterStorage`の`STORAGE_CONFIG`）。
 *      - プロジェクトの一覧は`CanvasLibrary`の1か所だけ。記録は属するプロジェクトを`projectId`で持ち、開いているプロジェクトへは`canvasLibrary.onChange`から追いつく（手本は`CharacterLibrary`の`handleCanvasLibraryChange`）。
 *      - 別のエディタのデータへのつながりは識別子で持つ（例：`CharacterPart`の`canvasId`）。中身を写さない。
 *      - すべて消す：`SavedDataEraser`の依存（`SavedDataEraserDeps`）・コンストラクタ・`eraseAll`（受理・`beginErase`・各保存先の消去）・`#recover`・クラスのJSDocと、`js/main.js`の生成。
 *      - プロジェクトのzipの書き出し：手順は`CanvasZipExporter`の`exportContainer`（今は`characterFiles`）、中のパスは`CanvasZipRules`の`listCanvasZipEntries`、
 *        書き出した印を外す口は`CanvasFileOperations`（今は`characterMarks`）と、`js/main.js`の2つの生成。
 *        読み込み（zipを展開したフォルダのドロップ）は`CanvasDropImporter`の`run`と、`js/main.js`の生成（今は`characterImporter`・`promptCharacterName`）。
 *   6. 画面を隠す・閉じるとき（`js/main.js`）
 *      - `visibilitychange`・`pagehide`で、そのエディタの保留中の自動保存を確定する（`flushPendingSave`）。
 *      - `beforeunload`の条件に、そのエディタの保存していない変更（`hasUnsavedChanges`）を足す。
 *   7. 削除と、確認に出す数・名前
 *      - プロジェクトを消すときに中の物も消すつなぎと、確認に出す数・文：`js/main.js`が`connectCanvasFiles`へ渡す`deleteNodeWithCharacters`・`countProjectCharacters`・`describeCanvasUsage`
 *        （フォルダも同じ経路を通る。キャラクターはプロジェクトの直下にだけあるので、フォルダでは消さない）。手順の決まりは`CharacterLibrary`の「プロジェクトの削除」。
 *        受けるのは`VectorEditorSetup`の`createCanvasListPanel`、確認の文は`CanvasPalette`の`#requestDelete`。
 *      - すべて消すときの確認に出す、書き出していない物の名前：`js/main.js`の`SavedDataEraser`の`confirmErase`（今は`listUnexportedCharacters`）と、
 *        `CanvasPalette`の`confirmEraseSavedData`・`buildEraseUnexportedLead`。
 *   8. ファイルの種類
 *      - 書き足す所は`FileContentReader`の`FileKindReader`のJSDoc。読んだ後の受け口は`js/main.js`が`CanvasFileOperations`へ渡す（今は`characterReader`）。
 *      - 知らせの文は`CanvasPalette`の`FILE_NOTICE_MESSAGES`、名前のぶつかりの小窓の文は`CanvasNameConflictDialog`の`ITEM_KIND_TEXTS`。
 *   9. ファイルのドロップ
 *      - 【要書き直し】モードを「キャラクターエディタか」の真偽（`isCharacterMode`）で渡している所：`js/main.js`の`FileDropWiring`の生成、`FileDropWiring`、`FileDropRules`の`resolveFileDropMode`、
 *        `CanvasFileOperations`の`importDrop`、`CanvasDropImporter`の`run`、`CanvasDropRules`の`planDropImport`。
 *      - そのモードの文：引いている間の帯は`FileDropBand`の`BAND_TEXTS`・`show`、読まなかった物の一覧は`DropReportDialog`の見出しの表（今は`characterModeImages`）。
 *   10. 検査の表と監査
 *      - `PROJECT_ARCHITECTURE.md`の`import-rules`の表に行を足す：`js/main.js`から組み立てのファイルへの行（`先だけ:`）、組み立てのファイルから自分の役割のフォルダと`js/common/`への行（`出元だけ:`）、
 *        自分の役割のフォルダごとの行。`js/common/`とほかのエディタの行の先には足さない。書式は`tools/check-rules.js`の`parseRuleLine`、照らし方は`isImportAllowed`。
 *      - 組み立てのファイルの行を足すと、その行の先に当たるJSDocの型参照は、`js/<エディタ>/`の中のどのファイルからでも検査で落ちなくなる
 *        （その出元と先の組に当たる`(型参照)`の行があるときは、その行だけで照らされる。`isImportAllowed`）。落ちなくなる分の型参照の向きは、監査で目で見る。
 *   11. 資料とテスト
 *      - `PROJECT_ARCHITECTURE.md`：1章のフォルダの図、2章の「再描画・UI同期のきっかけ」「キャンバス要素の大きさ」など持ち主にエディタごとのファイルを挙げている行、3章の「テストを置かないもの」。`README.md`のフォルダの図。
 *      - 合わせて直すテスト：この手順で書き足し・書き直したファイルのテスト全部（`test/`の同じ位置の、`<ファイル名>.`で始まるもの。1つのファイルに複数あることがある。
 *        例：`EditorModeRules`・`KeyboardShortcuts`・`SavedDataEraser`・`FileDropRules`・`CanvasDropRules`・`CanvasDropImporter`・`CanvasFileOperations`）と、
 *        書き直したファイルを使う`EditorModeStorage`・`MenuItemRules`（メニューの項目とキーの突き合わせ）のテスト。
 * @type {{VECTOR: 'vector', CHARACTER: 'character'}}
 */
```

*   **手順とキャラクターエディタの登録の突き合わせの表**（計画時に実コードで見つけた場所。タスク1で1つずつ開いて確かめ、結果を「4. 詳細作業内容」に書く）

| 手順 | 今の登録がある場所 |
| --- | --- |
| 1 | `js/character/` の5つの役割のフォルダ（`shapes/` は無い）、`test/character/` の `core/`・`edit/`・`io/` |
| 2 | `js/main.js` の `createCharacterEditor({…})`（`AltKeyGuard` の後・`SavedDataEraser` と `EditorModeWiring` の前）、`requestCursorRefresh`、末尾の `characterEditor.start()` |
| 3 | `EditorModeRules`・`EditorModeState`・`EditorModeWiring`、`js/main.js` の `new EditorModeWiring`、`index.html` のCSSの塊「モードごとの出し分け」、`KeyboardShortcuts` の `BOTH_MODES` と `modes`、`InputModes` の `CharacterOperationMode`、`CharacterEditorSetup` の `new KeyboardShortcuts` と `CharacterInputTracker` の `isActive` |
| 4 | `CharacterMenuItemRules`、`index.html` の `#character-menu-bar`・`#character-menu-backdrop`、`connectCharacterCommands` の `new MenuBarWiring` |
| 5 | `CharacterStorage` の `STORAGE_CONFIG`、`CharacterRecord` の `projectId`、`CharacterPart` の `canvasId`、`createCharacterStore` の `canvasLibrary.onChange`、`SavedDataEraser`、`CanvasZipExporter`・`CanvasZipRules`・`CanvasFileOperations`・`CanvasDropImporter`、`js/main.js` のそれぞれの生成 |
| 6 | `js/main.js` の `visibilitychange`・`pagehide`・`beforeunload` |
| 7 | `js/main.js` の `connectCanvasFiles` と `confirmErase`、`createCanvasListPanel` の `onDeleteNode`、`CanvasPalette` の3つの関数 |
| 8 | `js/main.js` の `fileKinds`・`characterReader`、`FileContentReader`、`CanvasPalette`・`CanvasNameConflictDialog` の文の表 |
| 9 | 下書きに挙げた6か所と、`FileDropBand`・`DropReportDialog` |
| 10 | 開発資料の `js/main.js -> js/character/`、`js/character/ ->` の2行、`js/character/edit/`〜`palette/` の行 |
| 11 | 開発資料1〜3章のキャラクターエディタの行、挙げたテストのファイル |

### 要件2: 開発資料と、古いパスの残り
*   **古いパス**：`js/`・`test/`・`tools/`・`index.html`・`sprite-check.html`・`asset/sprite/` の md には残っていない（検索で確認）。残っているのは書き出し済みの `asset/sprite/tool-select.js`・`tool-vertex.js` の463行・597行だけで、REQのとおり書き直さない。
*   **指す名前の実在**：パス・`core/X` の略記・ファイル名・`クラス名.メソッド名` の形・テストのファイル名を、スクリプトで実ファイルと照らした。実在しないものは無い。
*   **`README.md`**：「プロジェクト構造」の図が古い（`js/core/` などが直下にある形）。次の形に直す。

```text
├── js/
│   ├── main.js         # エディタ本体の入口
│   ├── common/         # 2つ以上のエディタで使うもの
│   ├── vector/         # ベクターエディタ
│   ├── character/      # キャラクターエディタ
│   └── check/          # sprite-check.html の処理
```

*   図の後に「`common/`・`vector/`・`character/` の中は、役割ごとのフォルダに分かれます（`character/` に `shapes/` はありません）。」の1行と、役割のフォルダの図（今の6行の説明をそのまま使う）を置く。
*   **開発資料の確かめ**（計画時の結果。最終タスクで、タスク1〜4の後の状態ともう一度照らす）

| 項目 | 結果 |
| --- | --- |
| 1章 層の地図の図・役割のフォルダの説明 | 合っている |
| 1章 依存の向き・`import-rules` の表 | 合っている（`check-rules.js` で違反0件。循環なし） |
| 1章 表で照らせない向き | 今ある項目は、実行時の import の一覧と合っている。型参照の向きの項目が無い → 足す |
| 2章 責務の持ち主 | 挙げたファイル・関数・CSSの塊はすべて実在し、`clientWidth`・`clientHeight` を使う所も合っている |
| 3章 複数のファイルに書き足す手順 | 挙げた場所はすべて実在する。エディタの追加とファイルの種類の追加が無い → 足す |
| 3章 自動テスト | `node:` の組み込みを使うファイル・`globalThis` へ代入するファイルの列挙は合っている。`console.warn` へ直接代入するテストの列挙（3ファイル）は、実際は12ファイルあり合わない → 直す |
| 3章 用語・エンジンとの約束・アイコン | 合っている |

### 要件3・4: 連絡票と、スキルの直しの文面
*   どちらもこのRESの「4. 詳細作業内容」のタスク4に書く（下書きを入れてある）。エンジンのリポジトリとスキルのファイルは読み書きしない。
*   確かめたこと：前後の3つのパスは git の履歴のリネームと今の実ファイルに合う。移動の前後で、書き出しの3ファイル（`SpriteSerializer`・`CodeExporter`・`CharacterModuleExporter`）の差分はコメントと、書き出すJSに埋め込む説明のコメント2行だけで、形・版・描画は変わっていない。
*   書き出すスプライトのJSのコメントで変わる2か所：`js/core/OpacityLayerRenderer.js` → `js/common/core/OpacityLayerRenderer.js`、`test/io/CodeExporter.clip.test.js` → `test/common/io/CodeExporter.clip.test.js`。キャラクターファイルのコメントは変わらない。

### 要件5: 事実と違うコメントの直し
6か所とも、実コードを確かめて、REQの表の事実のとおりだった。直した後の文（コメントの行だけを変える）：

| 場所 | 直した後 |
| --- | --- |
| `js/common/palette/ToolPalette.js` 16行 | 「（隠す仕組みは`index.html`のCSSと、`body`のクラスを付け外しする`js/vector/wiring/DisplayWiring.js`。本クラスは関与しない）。」 |
| `index.html` 1119行 | 「スナップの単位のボタン（文字は1／10で、js/vector/palette/UnitSnapGroup.jsが付ける）。」以降は今のまま |
| `js/vector/wiring/OptionBarGroupWiring.js` 33行 | 「表示の同期はmodel.onChangeと、基準点の変化のtransformInputSettings.onChangeで行う（ほかの同期経路は足さない）。」 |
| `js/vector/VectorEditorSetup.js` 537・538行 | 「起動の途中（この関数がsetVisibleを呼ぶ部品を全部作り終える前）でsyncToolPalette（applyMode・applyShapeTypeを含む）を呼ばないこと（まだ無い部品のconstが参照されてエラーになる）。」（数は書かない） |
| `js/vector/edit/StyleEyedropper.js` の呼び出し元 | 「VectorEditorSetup：leave（モードの切り替えでベクターエディタを離れるとき。stop）。」を足す |
| 同じファイルの待ち受けをやめる操作 | 「モードの切り替えでベクターエディタを離れるとき（applyModeを通らないため、VectorEditorSetupのleaveがstopを直接呼ぶ。操作モードは変えない）。」を足す |
| `index.html` 737行 | 「出す・隠すは各UI部品のsetVisibleで切り替える。呼ぶのは、ベクターエディタのまとまりがjs/vector/VectorEditorSetup.js、キャラクターエディタのまとまりがjs/character/wiring/の配線」 |

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/common/core/`・`./js/common/palette/`・`./js/vector/`・`./js/vector/wiring/`・`./js/vector/edit/`（どれもコメントだけ）、リポジトリの直下（`index.html` のコメント・`README.md`・`PROJECT_ARCHITECTURE.md`）
*   **関連する論理クラス**: `EditorModeRules`（`EDITOR_MODE`）、`ToolPalette`、`OptionBarGroupWiring`、`VectorEditorSetup`、`StyleEyedropper`

### 参照する責務
*   `EditorModeRules.js`：エディタのモードの名前・表示名・次のモード・覚えた値の読み取り・切り替えの受理・ページのタイトルの規則（状態を持たない）。モードの一覧の持ち主なので、エディタを足す手順はここの一覧の JSDoc に置く（憲法3章「決まりと手順はソースに書く」）。
*   `EditorModeState.js`：今のモードの保持・切り替え・変更通知だけ。`EditorModeWiring.js`：切り替えのボタンの配線と、今のモードを画面へ出す1か所。
*   `main.js`：共通の部品の生成・エディタをまたぐつなぎ（注入）・起動の順。`VectorEditorSetup.js`・`CharacterEditorSetup.js`：それぞれのエディタの部品の生成・注入・購読。
*   `ToolPalette.js`：左のツールバーのボタンの購読と押し込みの表示。`DisplayWiring.js`：ステータスバー・表示の切り替えなどの配線（`body` の `float-windows-hidden` を付け外しする）。`UnitSnapGroup.js`：スナップの2つのボタンの表示と押下の通知。
*   `OptionBarGroupWiring.js`：オプションバーのまとまりのつなぎ（1つのまとまりに1つの関数）。`StyleEyedropper.js`：スポイトの待ち受けの状態と取り込みの手順。
*   開発資料の記載基準：書くのは層の地図・責務の持ち主・ソースの引き方だけ。複数のファイルに書き足す手順はソースのコメントに書き、資料からは場所だけを指す。経緯・Phaseの番号は書かない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   3章「複数のファイルに書き足す手順」の並びの先頭に、「エディタ（モード）の追加 → `js/common/core/EditorModeRules.js` の `EDITOR_MODE` の JSDoc」を足す。
*   同じ並びに、「開く・ドロップで読むファイルの種類の追加 → `js/common/io/FileContentReader.js` の `FileKindReader` の JSDoc」を足す。
*   1章「表で照らせない、判断の要る向き（監査で見る）」に1項目を足す：「`js/vector/`・`js/character/` の役割のフォルダのファイルからの、JSDoc の型参照の向き。組み立てのファイルの行（`出元だけ: VectorEditorSetup`・`出元だけ: CharacterEditorSetup`）の先に書かれたフォルダへの型参照は、表の先頭の `(型参照)` の説明のとおり、向きが違っても検査では違反にならない（その出元と先の組に `(型参照)` の行があるときは、その行で照らされる）。役割のフォルダごとの行の向きに合っているかを目で見る。」
*   3章「自動テスト」の「偽物の依存」の `console.warn` の例外を、「例外：`console.warn` へ直接代入して `finally` で戻すテストもある」に直す（ファイル名を並べない）。

## 3. タスクリスト
*   [x] タスク1: 新しいエディタを足す手順を書く（要件1）
    *   **監査** : あり（手順と実コードが合うかを見る）
    *   **対象ファイル** :
        *   `./js/common/core/EditorModeRules.js` :（更新。`EDITOR_MODE` の JSDoc だけ）
    *   **作業内容** :
        *   2章の要件1の下書きを、1行ずつ実コードと照らしてから書く。違っていた所は実コードに合わせて直し、直した所を「4. 詳細作業内容」に書く。
        *   「突き合わせの表」の場所を1つずつ開き、キャラクターエディタの登録が実際にあることを確かめて、結果を手順の番号ごとに「4. 詳細作業内容」に書く。
        *   Phaseの番号・経緯・これから作る物の予定は書かない。コメントの中に `*/` になる並びを書かない。
        *   JSDoc の漏れを確かめ、`node --test` と `node tools/check-rules.js` を実行し、「4. 詳細作業内容」を書く。開発資料に影響が出れば『開発資料の更新予定』へ追記する。
*   [x] タスク2: 事実と違うコメントを直す（要件5）
    *   **監査** : あり（直した文が実コードと合うかを見る）
    *   **対象ファイル** :
        *   `./js/common/palette/ToolPalette.js`・`./js/vector/wiring/OptionBarGroupWiring.js`・`./js/vector/VectorEditorSetup.js`・`./js/vector/edit/StyleEyedropper.js` :（更新。コメントだけ）
        *   `./index.html` :（更新。737行・1119行のコメントだけ）
    *   **作業内容** :
        *   2章の要件5の表のとおり、6か所だけを直す。直す前に、それぞれの実コードをもう一度確かめる。行番号は着手時のもので、コメントの文で探す。
        *   `git diff` で、変わった行がコメントだけであることを確かめる（`index.html` の要素・属性・CSS の宣言に触れない）。ほかに見つけた誤りは直さず、懸念事項に書く。
        *   JSDoc の漏れを確かめ、`node --test` と `node tools/check-rules.js` を実行し、「4. 詳細作業内容」を書く。開発資料に影響が出れば『開発資料の更新予定』へ追記する。
*   [x] タスク3: 古いパスの確かめと、README の図（要件2）
    *   **監査** : なし（パスと図の直しだけ）
    *   **対象ファイル** :
        *   `./README.md` :（更新。「プロジェクト構造」の図とその直後の説明だけ）
        *   `./js/`・`./test/`・`./tools/`・`./index.html`・`./sprite-check.html`・`./asset/sprite/` の md :（古いパスが見つかったときだけ、そのコメント・本文のパスを更新。計画時は0件）
    *   **作業内容** :
        *   `git grep -nE "(js|test)/(core|edit|io|palette|shapes|wiring)/"` で古いパスを探し、書き出し済みの `asset/sprite/` の JS 以外に無いことを確かめる。あれば直す。
        *   タスク1・2で書いたコメントのパス・ファイル名・メソッド名が実在することを確かめる。
        *   `README.md` の図を2章の要件2の形に直し、図のフォルダが実在することを確かめる。
        *   JSDoc の漏れを確かめ、`node --test` と `node tools/check-rules.js` を実行し、「4. 詳細作業内容」を書く。開発資料に影響が出れば『開発資料の更新予定』へ追記する。
*   [x] タスク4: エンジンへの連絡票と、スキルの直しの文面（要件3・4）
    *   **監査** : あり（外へ渡す文面が、実ファイル・実コードと合うかを見る）
    *   **対象ファイル** :
        *   本RESの「4. 詳細作業内容」のタスク4 :（更新）。ほかのファイルは変えない
    *   **作業内容** :
        *   下書きのパスを、このリポジトリの実ファイルで1つずつ確かめる。書き出すJSのコメントの2か所は、`js/common/io/CodeExporter.js` の埋め込みのテキストで確かめる。
        *   下書きを確定し、「下書き」の文字を消す。エンジンのリポジトリとスキルのファイルは読み書きしない。
        *   JSDoc の漏れが無いこと（コードの変更が無いこと）を確かめ、確かめた結果を書く。開発資料に影響が出れば『開発資料の更新予定』へ追記する。
*   [x] タスク5（最終）: 開発資料へ反映する
    *   **監査** : あり（資料の記述が実コードと合うかを見る）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新。このタスクだけの例外）
    *   **作業内容** :
        *   『開発資料の更新予定』を確認し、資料の冒頭の記載基準に従って反映する。今の形だけを書き、Phaseの番号・経緯は書かない。
        *   2章の「開発資料の確かめ」の表の項目を、もう一度1項目ずつ実コードと照らす。合わない所が見つかれば直し、直した所を「4. 詳細作業内容」に書く。
        *   `import-rules` の表は変えない。`node --test` と `node tools/check-rules.js` を実行し、「4. 詳細作業内容」と「5. 懸念事項」を仕上げる。

## 4. 詳細作業内容

### タスク1: 新しいエディタを足す手順を書く
*   **作業内容** :
    *   `js/common/core/EditorModeRules.js` の `EDITOR_MODE` の JSDoc に、2章の下書きを下の2か所を直して書いた。変えたのはコメントの追加だけで、`EDITOR_MODE` の値の行は変えていない。
    *   下書きから直した所（実コードに合わせた）:
        *   手順3の `EditorModeRules`：`isEditorMode` は比較を1件足すだけなので、【要書き直し】の並びから外した。値を足すときに `EDITOR_MODE` の `@type` も直すことを添えた。
        *   手順7の「すべて消すときの確認」：`CanvasPalette` の `confirmEraseSavedData` へは `VectorEditorSetup` の返り値の `confirmEraseSavedData` を通って届くので、書き足す所に足した。
    *   突き合わせの表の確かめ（キャラクターエディタの登録が実際にあるか）:
        *   1：ある。`js/character/` は `core/`・`edit/`・`io/`・`palette/`・`wiring/` の5つ、`test/character/` は `core/`・`edit/`・`io/`。`js/` の中に同じ名前の `.js` は無い。
        *   2：ある。`js/main.js` の `createCharacterEditor`（`AltKeyGuard` の後、`SavedDataEraser`・`EditorModeWiring` の前）、`requestCursorRefresh` の `characterEditor.refreshCursor()`、末尾の `characterEditor.start()`。
        *   3：ある。表の場所すべて。
        *   4：ある。`CHARACTER_MENU_DEFINITIONS`、`#character-menu-bar`・`#character-menu-backdrop`、`connectCharacterCommands` の `new MenuBarWiring`（`new KeyboardShortcuts` より前）。
        *   5：ある。表の場所すべて（`canvasLibrary.onChange` からの `handleCanvasLibraryChange` は `createCharacterStore`）。
        *   6：ある。`visibilitychange`・`pagehide` の `flushPendingSave`、`beforeunload` の `hasUnsavedChanges`。
        *   7：ある。表の場所すべて。
        *   8：ある。`fileKinds`・`characterReader`、`FileKindReader` の JSDoc、`FILE_NOTICE_MESSAGES`、`ITEM_KIND_TEXTS`。
        *   9：ある。下書きの6か所と、`BAND_TEXTS`・`show`、`DropReportDialog` の `REPORT_SECTIONS` の `characterModeImages`。
        *   10：ある。`import-rules` の表の `js/main.js -> js/character/` の行、`js/character/ ->` の2行、役割のフォルダごとの行。型参照の扱いは `tools/check-rules.js` の `isImportAllowed` のとおり。
        *   11：ある。開発資料の1章のフォルダの図、2章の2つの行、3章の「テストを置かないもの」、手順に挙げた名前のテストのファイル。
    *   `node --test`：8,167件すべて合格。`node tools/check-rules.js`：違反0件。
    *   開発資料の更新予定：2章に書いてある内容のとおりで、追加は無い。
    *   diff 監査の指摘を受けた直し（手順の追記だけ。値の行は変えていない）:
        *   手順8：指摘のとおり、`CharacterFileOperations` が `canvasFileOperations` の知らせを種類を列挙して写し（`COPIED_OPEN_NOTICE_KINDS`・`#copyZipNotice`）、`CharacterPalette` が別の `FILE_NOTICE_MESSAGES` を持つことを実コードで確かめた。写す所と文の表の手本、新しい種類の知らせを足す先を書き足し、見出しを「ファイルの種類と、ファイル操作の知らせ」にした。
        *   手順5：同じ突き合わせで、消去中と消去の失敗の知らせをキャラクターの側でも持つ（`CharacterLibrary` の `beginErase`・`failErase`、`CharacterPalette` の `NOTICE_MESSAGES` の `savedDataEraseFailed`）ことが手順に無かったので、手本を指す1行を足した。
        *   突き合わせの方法：`CharacterEditorSetup` が `deps` から受ける16個と、`js/main.js` の `createCharacterEditor` へ渡す値・返り値の使われ方を手順と照らした。返り値の口は手順2・3・5・6・7・8・9のどれかに当たる。`switchToVector`・`switchToCharacter` は手順2、`editorModeState` は3、`eraseSavedData` は4・5、`canvasLibrary` は5、`canvasFileOperations`・`askNameConflict` は8、`resolveCursorValue` は2（当て直し）。
        *   足さなかったもの：`model`・`shapeExtentReader`・`unitSnapSettings`・`fileIO`・`rulerColors`・`displayShortcutActions` は受けて使うだけで書き足し先が無い。`rootStyle`（配色）・`displayState`（アンカーの点線の表示）はキャラクターエディタ固有の見た目と表示の状態で、新しいエディタに必ず要る登録ではない。
        *   直しの後の `node --test` は全件合格、`node tools/check-rules.js` は違反0件。

### タスク2: 事実と違うコメントを直す
*   **作業内容** :
    *   2章の要件5の表の文のとおり、6か所を直した（`StyleEyedropper.js` は「呼び出し元」と「待ち受けをやめる操作」の2つの一覧に1行ずつ足した）。表の文からの変更は無い。
    *   直す前に実コードで確かめたこと:
        *   `ToolPalette.js`：`body` の `float-windows-hidden` を付け外しするのは `DisplayWiring`（`document.body.classList.toggle`）。
        *   `index.html` の単位のボタン：文字は `UnitSnapGroup` が `view.unitStep` を `textContent` に書く。
        *   `OptionBarGroupWiring.js`：位置のまとまりの同期は `model.onChange` と `transformInputSettings.onChange` の2つに登録している。
        *   `VectorEditorSetup.js`：`syncOptionBarGroupVisibility` は8個のまとまりと2個の小パネルの `setVisible` を呼ぶ（「9つ」は合わないため、数を書かない形にした）。
        *   `StyleEyedropper.js`：`VectorEditorSetup` の返り値の `leave` が `styleEyedropper.stop()` を直接呼ぶ（`setMode` は呼ばない）。`leave` は `js/main.js` の `leaveHandlers` から `EditorModeWiring` が呼ぶ。
        *   `index.html` の隠したまとまり：`.toolbar-group` の部品の `setVisible` を呼ぶのは、`VectorEditorSetup` と、`js/character/wiring/` の `CharacterPartFieldWiring`・`CharacterAnchorFieldWiring`。
    *   `git diff` で、変わった行がコメントだけであることを確かめた（5ファイル。`index.html` の要素・属性・CSS の宣言は変えていない）。コードの追加が無いため、JSDoc の漏れは無い。
    *   `node --test`：8,167件すべて合格。`node tools/check-rules.js`：違反0件。
    *   開発資料の更新予定：追加は無い。

### タスク3: 古いパスの確かめと、README の図
*   **作業内容** :
    *   `git grep -nE "(js|test)/(core|edit|io|palette|shapes|wiring)/"` を `js/`・`test/`・`tools/`・`index.html`・`sprite-check.html`・`asset/sprite/`・`README.md` に実行した。当たりは書き出し済みの `asset/sprite/tool-select.js`・`tool-vertex.js` の463行・597行だけで、REQのとおり書き直していない。直す古いパスは無い。
    *   タスク1・2で足したコメントの行から、バッククォートの中の名前・`js/`・`test/` のパス・クラス名・キャメルケースの名前を取り出し、実ファイルと照らした。実在しないものは無い。
    *   `README.md` の「プロジェクト構造」の図を2章の要件2の形に直し、図の後に1行と役割のフォルダの図（今の6行の説明のまま）を置いた。改行は CRLF のまま。
    *   図のフォルダは実フォルダと合う（`js/common/` は6つの役割すべて、`js/vector/` も6つ、`js/character/` は `shapes/` 以外の5つ）。
    *   コードの追加が無いため、JSDoc の漏れは無い。`node --test`：8,167件すべて合格。`node tools/check-rules.js`：違反0件。
    *   開発資料の更新予定：追加は無い。

### タスク4: エンジンへの連絡票と、スキルの直しの文面
*   **作業内容** :
    *   下の2つの文面を、下書きの文のまま確定した（文面の変更は無い）。
    *   連絡票の前後の3つのパス：後の3つは実ファイルがあり、前の `js/io/`・`js/core/` は無い。移動のコミット（`ccc9627f`）で3つとも内容を変えないリネーム（R100）になっている。
    *   移動の直前と今の3ファイルを比べた（改行の違いは除く）。コメントと `import` の行を除いた差は、`js/common/io/CodeExporter.js` の埋め込みのテキストの2行だけで、どちらもコメントのパス（連絡票の2か所と一致）。`CharacterModuleExporter.js`・`SpriteSerializer.js` に差は無いため、「形・版・描画は変わらない」と合う。
    *   スキルの直し：後の文字列のファイルと `tools/check-ozve.js` は実在する。`SKILL.md` の8行目が前の文字列を含むことを `grep` で確かめた。直す所が1か所であることは REQ の確認（2026-12-22）による（読み取りだけ。「5. 懸念事項」を参照）。
    *   コードの変更は無いため、JSDoc の漏れは無い。`node --test`：8,167件すべて合格。`node tools/check-rules.js`：違反0件。
    *   開発資料の更新予定：追加は無い。

#### エンジンへの連絡票（そのまま貼れる）

```markdown
# OZ Vector Editor からの連絡：ファイルの置き場所が変わりました

OZ Vector Editor の中で、ソースのファイルをエディタごとのフォルダ（`js/common/`・`js/vector/`・`js/character/`）に分けました。
エンジンの資料 `oz/ENGINE_API.md` の23章「形式の記載箇所」の行（2026-12-22 の時点で927行）が指す3つのパスを、次のとおり直してください。

| 前 | 後 |
| --- | --- |
| `js/io/SpriteSerializer.js` | `js/common/io/SpriteSerializer.js` |
| `js/io/CodeExporter.js` | `js/common/io/CodeExporter.js` |
| `js/io/CharacterModuleExporter.js` | `js/character/io/CharacterModuleExporter.js` |

変わらないこと
- 書き出したファイルの形・版・描画は変わりません。エンジンのコードの変更は要りません。
- 書き出し済みの絵とキャラクターは、書き出し直さなくてかまいません。

知っておいてほしいこと
- 新しく書き出すスプライトの JS は、説明のコメントの中のパスが2か所変わります。動きには関わりません。
  - `js/core/OpacityLayerRenderer.js` → `js/common/core/OpacityLayerRenderer.js`
  - `test/io/CodeExporter.clip.test.js` → `test/common/io/CodeExporter.clip.test.js`
- ゲームのリポジトリにある `ENGINE_API.md` の写し（バトリティア・fanq）は、エンジンの資料を写し直すときに直ります。別に直す必要はありません。
```

#### スキル `ozve-drawing` の直しの文面（置き換えは発注者が行う）
*   対象：`~/.claude/skills/ozve-drawing/SKILL.md` の8行目の1か所（2026-12-22 の時点）。同じスキルが指す `tools\check-ozve.js` は変わらない。

前の文字列：
```text
D:\ozlab\ozvectoreditor\js\io\SpriteSerializer.js
```
後の文字列：
```text
D:\ozlab\ozvectoreditor\js\common\io\SpriteSerializer.js
```

### タスク5: 開発資料へ反映する
*   **作業内容** :
    *   『開発資料の更新予定』の4点を `PROJECT_ARCHITECTURE.md` に反映した（変えたのはこのファイルの3行分と本RES。改行は CRLF のまま）。
        *   3章「複数のファイルに書き足す手順」の先頭に、エディタ（モード）の追加と、開く・ドロップで読むファイルの種類の追加を足した。指す先の `EDITOR_MODE`・`FileKindReader` の JSDoc に手順があることを確かめた。
        *   1章「表で照らせない、判断の要る向き」に、役割のフォルダのファイルからの型参照の項目を足した。`tools/check-rules.js` の `isImportAllowed` と照らした。
        *   3章「自動テスト」の `console.warn` の例外を、ファイル名を並べない文にした。直接代入する12ファイルはどれも `finally` で戻している。
    *   「開発資料の確かめ」の表の項目を、もう一度実コードと照らした。上の反映のほかに直した所は無い。
        *   1章の図とフォルダ・依存の向き：実フォルダと合う。`import-rules` の表は変えておらず、`check-rules.js` は違反0件（循環なし）。
        *   表で照らせない向き：`edit/`・`shapes/`・`core/` の中の import の一覧と、`wiring/` が `DragTracker` を持つ4か所をスクリプトと `grep` で出して照らした。
        *   2章・3章が指すパス・名前：スクリプトで実ファイルと照らした。実在しないものは無い。
        *   3章の自動テスト：`node:` の組み込みを使うファイル・`globalThis` へ代入するファイル（6つ）の列挙は合う。
    *   コードの変更は無いため、JSDoc の漏れは無い。`node --test`：8,167件すべて合格。`node tools/check-rules.js`：違反0件。

## 5. 懸念事項・要確認ポイント
*   **REQと実コードの違い（要件3）**：REQは、新しく書き出すスプライトのJSのコメントのパスが「1か所変わる」としているが、`js/common/io/CodeExporter.js` の埋め込みのテキストでは2か所変わっている（`OpacityLayerRenderer` のパスと、一致テスト `CodeExporter.clip.test.js` のパス）。連絡票は2か所と書いた。
*   **型参照の検査がゆるむ範囲**：REQは同じエディタの中の役割のフォルダの間だけを挙げているが、リポジトリの外の写しで試すと、エディタの中から `js/common/` への型参照も通る（例：`js/vector/palette/` → `js/common/edit/`。`js/common/shapes/` へは違反になる）。理由が同じなので、開発資料の項目は両方に当たる書き方にする。ただし、ゆるむのは組み立てのファイルの行の先に書かれたフォルダへの型参照だけで、そのうち出元と先の組に `(型参照)` の行がある次の4つは、その行（`出元だけ:`・`先だけ:` も当てる）だけで照らされ、行に合わなければ今も違反になる：`js/vector/edit/ -> js/vector/io/`、`js/character/edit/ -> js/character/io/`、`js/character/wiring/ -> js/character/edit/`、`js/character/wiring/ -> js/common/wiring/`（`tools/check-rules.js` の `isImportAllowed` で確認）。今のコードの型参照をフォルダの組ごとに並べて見たところ、表の役割のフォルダの行に無い組は無かった。
*   **`StyleEyedropper` の呼び出し元の一覧（直さない）**：`js/vector/edit/StyleEyedropper.js` の先頭の「呼び出し元」には、`?dev` の復元（`VectorEditorSetup` の `openDevPanel` の `onImport`）が呼ぶ `stop()` も無い（「待ち受けをやめる操作」の一覧には書いてある）。REQの要件5の対象外のため直さない。
*   **開発資料に足す・直す2点（REQに名指しが無い）**：3章の手順の並びへのファイルの種類の追加と、`console.warn` の例外の列挙（3ファイルとあるが実際は12ファイル）の直し。要件2の「合わない所を直す」に当たると判断した。
*   **フォルダを消すとき**：REQは「プロジェクト・フォルダを消すときに中の物も一緒に消すつなぎ」としているが、キャラクターはプロジェクトの直下にだけあり、`deleteNodeWithCharacters` はフォルダのときキャンバスの側の削除をそのまま呼ぶ。手順には今の形で書く。
*   **zipの読み込み**：zipのファイルそのものを読む機能は無い（開く名前は `.js` だけ）。手順の「プロジェクトのzipの読み込み」は、展開したフォルダのドロップ（`CanvasDropImporter`）として書く。
*   **手順の長さ**：下書きは約70行ある。項目はREQの要件1で決まっているため減らさず、細かい決まりは指すだけにした。関数・クラスの名前を変えるときは、この手順も直す必要がある。
*   **手順を直すときの注意（タスク1）**：`EDITOR_MODE` の JSDoc の手順は、ファイル名・関数名・定数名を文字で指している。`node tools/check-rules.js` は指す名前の実在を見ないので、名前を変えたときは手で直す。
*   **読んだ範囲**：【関係する範囲】のほかに、手順の書き足し先を確かめるため `CanvasZipRules`・`CharacterMenuItemRules`・`MenuBarWiring`・`CharacterSerializer`・`CharacterLibrary`・`CanvasPalette`・`DocumentFileIO`・`InputModes`・`FileDropBand`・`DropReportDialog`・`CanvasNameConflictDialog` の当たる所を読んだ。開発資料の確かめのため、`js/` の import の一覧と `test/` の書き方をスクリプトで調べた。
*   **テストプレイ（発注者）**：強制再読み込み（`Ctrl`+`F5`）の後、両方のモードが開き、コンソールにエラーが出ないこと。連絡票をエンジンの側へ渡し、スキルの1か所を置き換えること。
*   **目視確認（タスク2）**：直したのはコメントだけで、画面・動作の確認は要らない。`index.html` の CSS のコメント2行を変えたので、表示の確認はテストプレイの起動の確認で足りる。
*   **フォルダの図を直すときの注意（タスク3）**：`README.md` の役割のフォルダの図は `common/`・`vector/`・`character/` で共通の1つ。役割のフォルダやエディタを足すときは、その下の「`character/` に `shapes/` はありません」の行も合わせて直す。
*   **スキルのファイルを読んだ（タスク4）**：このRESは「エンジンのリポジトリとスキルのファイルは読み書きしない」としているが、文面の確かめで `~/.claude/skills/ozve-drawing/SKILL.md` に `grep` をかけ、`ozvectoreditor`・`check-ozve` を含む行（3行目・8行目・27行目）を表示した。このRESだけでなく、REQの【関係する範囲】（リポジトリの外のスキルは読み書きしない）の指示からも外れた読み取りで、書き換えはしていない。
*   **確かめていない記述（タスク4）**：連絡票の `oz/ENGINE_API.md` の章・行番号（23章・927行）と、ゲームのリポジトリの写し（バトリティア・fanq）の記述は、エンジンの側を読んでいないため確かめていない。行番号は「2026-12-22 の時点」のものなので、渡すのが遅れたときは3つのパスの文字列で探す。
*   **型参照の項目を直すときの注意（タスク5）**：開発資料1章の型参照の項目は、`tools/check-rules.js` の `isImportAllowed` の照らし方を言葉にしたもの。照らし方を変えたときは、この項目と `EDITOR_MODE` の JSDoc の手順10も直す。
*   **確かめ方の限り（タスク5）**：2章の各行の「〜だけ」（持ち主の外で同じことを書いていないか）は、指すパスと名前の実在を照らしただけで、全ソースを読み直してはいない。このPhaseのタスク1〜4はコードの処理を変えていない。
*   **テストプレイ**：発注者が確認し、OK（2026-12-23）。
