# RES: 作業計画・作業レポート (Interrupt) : zipで書き出す（プロジェクト・フォルダの中のキャンバスのJSをzip 1つでダウンロードする処理と、「ファイル」メニューの「開いているプロジェクトをzipで保存する」。消去の確認の文面をzip保存の案内に直す）
* 参照元REQ: `./_log/req/261211_1224_REQ_Interrupt_Zip_Export.md`

## 1. 作業目的
ブラウザ内のキャンバスを、プロジェクト（またはフォルダ）単位で、エディタのフォルダの構成のまま zip 1つでダウンロードできるようにする。zip の中の各 JS は「出力（JS）」と同じ中身・同じファイル名で、書き出し形式・作業データの形式・版は変えない。
*   「ファイル」メニューの「出力（PNG）」の下に「開いているプロジェクトをzipで保存する」を足し、開いているプロジェクトの zip（`日付時間_プロジェクト名.zip`。一番上にプロジェクトの中身を直に置く）をダウンロードする。
*   フォルダの zip（`日付時間_フォルダ名.zip`。フォルダ名のフォルダ1つで包む）も同じ処理で作れる口を用意する（画面から呼ぶのは次の Interrupt）。
*   読めないキャンバスは入れず、一部だけ読めたキャンバスは読めた図形で入れ、全部を入れられなかったキャンバスの名前を知らせ欄に出す。zip を作れなかったら「zipで保存できませんでした。」。
*   「保存データをすべて消去する」の1回目の確認の文面を、zip 保存の案内に直す。
*   zip のバイト列の組み立てと zip の中身の一覧は、状態を持たない関数にして `node --test` で確かめる。キャラクターエディタの「一式」の書き出しから使い回せる形にする。

## 2. アーキテクチャ設計

### 最初に決めること1：import の向きの表（`import-rules`）を変えない置き方
*   `tools/check-rules.js` は `PROJECT_ARCHITECTURE.md` の `import-rules` の表で照らし、表は最終タスクでしか変えられない。表にない向きを途中のタスクで足すと各タスクの後の検査が通らないため、**表に収まる形にする**（前例：PNG出力・色の選択の RES）。
*   `js/edit/ -> js/io/` は「出元だけ」（`CanvasFileOperations ShapeExtentReader CanvasLibrary ClipboardController ShapeInserter SnapshotAdapter`）に限られる。そこで：
    *   新しい `edit/` のファイル（`CanvasZipRules`・`CanvasZipExporter`）は **`io/` を import しない**。`io/` の働き（ファイル名の規則・zip のダウンロード）は注入の `fileIO`（`DocumentFileIO` の実体）のメソッドで、JS の組み立て（`SpriteSerializer`・`CodeExporter`）は `CanvasFileOperations` が渡す関数で、記録の読み出し（`CanvasStorage.getRecord` → `DocumentSerializer.deserialize`）は `CanvasLibrary` の新しい口で使う。
    *   `CanvasZipExporter` は `CanvasZipRules` を import する（`js/edit/ -> js/edit/` は表で自由。資料の「判断の要る向き」の文章に1つ形が増える → 最終タスクで反映）。
    *   新しい `io/ZipArchive.js` は何も import しない。`DocumentFileIO` が `ZipArchive` を import する（`js/io/ -> js/io/` は表で自由）。
    *   `core/MenuItemRules` は `io/` を import しない（今のまま）。

### 最初に決めること2：置き場所と役割の分け方
| 置き場所 | 新規／更新 | 持つもの |
|---|---|---|
| `js/io/ZipArchive.js` | 新規 | zip のバイト列の組み立て（格納＝方式0・CRC-32・UTF-8 の印・DOS の日時）。状態を持たない関数。DOM に触れない。何も import しない |
| `js/io/DocumentFileIO.js` | 更新 | zip の拡張子 `.zip`・MIMEタイプ `application/zip`・zip のファイル名（`YYMMDD_HHMM_<名前>.zip`）・zip のパスの1段のフォルダ名（`toFileBaseName` の規則）・zip の中のパスが同じになるかの比べ方の元（`toZipPathKey`）・zip のダウンロード（`ZipArchive` で組み立てて `#downloadBlob`） |
| `js/edit/CanvasZipRules.js` | 新規 | zip の中身の一覧（どのパスに何を入れるか：包む／包まない・並び・名前の変え方の当て方・フォルダの合わせ方・ぶつかりの番号）と、記録の読み込み結果の分類。状態を持たない関数。何も import しない（名前の変え方とパスの比べ方は引数の関数で受け取る） |
| `js/edit/CanvasLibrary.js` | 更新（最小限） | 照会2つ：入れ物の種類・名前とその属するプロジェクトの全部を開いた一覧の行（`describeContainer`）、ブラウザ内の記録を読むだけの口（`readCanvasDocument`）。状態・自動保存・切り替え・書き込みに触れない |
| `js/edit/CanvasZipExporter.js` | 新規 | zip の手順（入れ物の一覧を取る → 中身の一覧 → 開いているキャンバスの JS を先に作る → ほかのキャンバスの記録を読む → JS を組み立てる → `fileIO.downloadZip` → 全部を入れられなかった名前を返す）。DOM に触れない。状態を持たない（依存だけを持つ） |
| `js/edit/CanvasFileOperations.js` | 更新 | 受理・処理中 `#isProcessing`・知らせ `#notice`（今の持ち主）。`exportContainerZip(containerId)`・`exportProjectZip()` を足し、手順は注入の `zipExporter` へ任せる。JS の組み立て（`CodeExporter.toModuleText(SpriteSerializer.serialize(items))`）を private static の1か所にし、出力（JS）・出力（PNG）・zip が同じ関数を通る |
| `js/palette/CanvasPalette.js` | 更新 | 知らせの文言2つ（`zipExportFailed`・`zipIncomplete`）と名前の並べ方（5個まで＋「ほかn個」）、`FileNotice` の二重定義、消去の1回目の確認の文面 |
| `js/core/MenuItemRules.js` | 更新 | 項目 `exportProjectZip` と押せる条件（出力（JS）と同じ） |
| `js/main.js` | 更新 | `DocumentFileIO` のインスタンスを1つ持って `CanvasFileOperations` と `CanvasZipExporter` で共有（置き換えるのは `CanvasFileOperations` の `fileIO: new DocumentFileIO()` の直書きだけ。下絵の読み取りの `underlayImageReader` は変えない）、`CanvasZipExporter` の生成と注入、`commands.exportProjectZip` |

*   受理・処理中・知らせは `CanvasFileOperations` に置く（パレットの `busy` の合成と知らせ欄の状態の持ち主がここだけのため。別のクラスに処理中を持たせると `busy` の合成が2か所になる）。`CanvasFileOperations` への書き足しは、受理・処理中・知らせの約30行と注入1つに留め、手順の本体は新しい `CanvasZipExporter` に置く。
*   構成の状態の持ち主は `CanvasLibrary` の1か所のまま。`describeContainer` は今の `buildCanvasTreeRows` で作った**新しい行の配列**を返し、構成 `#tree` そのものは外へ渡さない（書き写して持たない）。

### 要件1: メニューの項目
*   `MENU_DEFINITIONS` の「ファイル」の `exportPng` の直後（区切りの前）に `item('exportProjectZip', '開いているプロジェクトをzipで保存する', null, null, undefined, { command: 'exportProjectZip', title: '開いているプロジェクトのすべてのキャンバスを、フォルダの構成のままJS（.js）にして、zip 1つでダウンロードします' })` を足す。キーは付けない。
*   `resolveMenuItemStates` の `enabledById` に `exportProjectZip: listEnabled`（出力（JS）と同じ。読み込み中・処理中でない。`'unavailable'` でも押せる）。
*   `main.js` の `commands` に `exportProjectZip: () => canvasFileOperations.exportProjectZip()`（`exportSprite` の次）。

### 要件2・3: プロジェクトの zip・フォルダの zip
**(a) zip の中身の一覧（`CanvasZipRules.listCanvasZipEntries`）**
*   入力：`{ container, rows, toFolderName, toCanvasFileName, toPathKey }`。
    *   `container`：`{ kind: 'project'|'folder', id, name }`（`CanvasLibrary.describeContainer` の値）。
    *   `rows`：その入れ物の属するプロジェクトの、すべてを開いた一覧の行（`CanvasTreeRules.buildCanvasTreeRows` の結果。並びはフォルダを上に名前順・その下にキャンバスを名前順。`ancestorIds` は直接の親が先頭・プロジェクトが最後）。木の規則（親・みなし・並び）はこの行に入っているので、本関数は親・並びを求め直さない。
    *   `toFolderName(name)`：フォルダ名・zip の包みのフォルダ名を1段のパスにする（実体 `DocumentFileIO.toFolderName`）。`toCanvasFileName(name)`：キャンバス名をファイル名にする（実体 `DocumentFileIO.toSpriteModuleFileName`）。`toPathKey(path)`：zip の中のパス（フォルダは末尾 `/` 付きでも可）が同じになるかの比べ方の元の文字列（実体 `DocumentFileIO.toZipPathKey`）。名前の変え方の規則・パスの比べ方を本関数に持たない。
*   出力：zip の中の並び順の項目の配列。`{ kind: 'folder', path }`（`path` は `/` で終わる）か `{ kind: 'canvas', id, name, path }`（`name` は元のキャンバス名。知らせに使う）。
*   手順：
    1.  包み：`kind === 'project'` は包まない（接頭辞 `''`）。`kind === 'folder'` は先頭に `{ kind: 'folder', path: toFolderName(container.name) + '/' }` を出し、それを接頭辞にする。
    2.  `rows` のうち `row.id !== container.id` かつ `row.ancestorIds.includes(container.id)` の行だけを、`rows` の順のまま処理する（プロジェクトの zip は全部の行）。行の親のパスは `ancestorIds[0]`（直接の親）のパス（入れ物自身なら接頭辞）。行は親が子より前に来るので、求めたフォルダのパスを識別子 → パスの表に控えて使う。
    3.  フォルダの行：`親のパス + toFolderName(row.name)`。同じパス（`toPathKey` の値が同じ）のフォルダが既にあれば**同じフォルダとして合わせる**（項目を出さず、先に出したパスの綴りを使う）。同じパスのファイルが既にあれば、名前の後ろに ` (2)`・` (3)`… の使われていない最小の番号を付けた新しいフォルダにする。どちらでもなければ新しいフォルダ。新しいフォルダは `{ kind: 'folder', path: … + '/' }` を出す（中身があってもなくても出す。空のフォルダは展開すると空のフォルダになる）。
    4.  キャンバスの行：`親のパス + toCanvasFileName(row.name)`。同じパスのファイル・フォルダが既にあれば、ファイル名の最後の `.` の前に ` (2)`・` (3)`… の使われていない最小の番号を付ける（例 `ship.js` → `ship (2).js`。`.` が無ければ末尾に付ける）。知らせは出さない。
    5.  「使われている」は、それまでに出したファイル・フォルダのパスの `toPathKey` の値の1つの集合で見る（手順3・4の「同じパス」もこの値で比べる）。
*   例（REQ の例）：プロジェクト `バトリティア` の直下に `背景`（フォルダ）・`ship`（キャンバス）→ `背景/`・`背景/…`・`ship.js`。フォルダ `英雄` の zip → `英雄/`・`英雄/武器/`・`英雄/武器/sword.js`・`英雄/hero.js`（並びは各段でフォルダが先）。

**(b) 記録の読み込み結果の分類（`CanvasZipRules.classifyStoredCanvas(result)`）**
*   `CanvasFileOperations` の「読み込みの判定の表」と同じ言葉（判定は `result.shapes`・`result.skipped` の件数で行い、作業データの `shapes` は見ない）：
    *   `result` が `null`（記録が無い・読み出せない）・`!result.ok` → `'unreadable'`
    *   `shapes` が0個かつ `skipped` が1件以上 → `'unreadable'`
    *   `shapes`・`skipped` とも0件 → `'empty'`（空のスプライトのJSとして入れる）
    *   `shapes` が1個以上かつ `skipped` が1件以上 → `'partial'`（読めた図形で入れ、名前を知らせに出す）
    *   それ以外 → `'all'`
*   `CanvasFileOperations.#classifyRead` は変えない（開く・インポートの経路に触れないため。2つの表の言葉と区切りは同じにし、JSDoc で互いを参照する）。

**(c) `CanvasLibrary` の照会2つ（状態を変えない。`#isBusy` に触れない。自動保存・切り替え・書き込みを起こさない）**
*   `describeContainer(containerId)`（同期）：読み込み中、または `getContainerKind(this.#tree, containerId)` が `null` なら `null`。それ以外は新しいオブジェクト `{ kind, id, name, rows }`。`name` は構成のプロジェクト／フォルダの名前。`rows` は `buildCanvasTreeRows({ tree: this.#tree, canvases: this.#namedCanvases(), collapsedIds: [], openCanvasId: this.#openCanvasId, projectId: resolveProjectId(this.#tree, containerId) })`（閉じている印に関係なく全部を開いた行。新しい配列）。`'unavailable'` でも答える（メモリ上の構成）。
*   `readCanvasDocument(id)`（非同期。reject しない）：`'unavailable'` なら保存先を呼ばずに `null`。`this.#storage.getRecord(id)` の例外・記録が無い（`null`）は `console.warn` して `null`。あれば `DocumentSerializer.deserialize(record.document)` の結果（`DeserializeResult`）をそのまま返す（`ok` が偽でもそのまま。`issue` を立てない）。JSDoc：ブラウザ内の記録を読むだけの口。開いているキャンバスの記録は画面より古いことがある（自動保存の前の編集を含まない）ので、開いているキャンバスの中身には使わず `model.getItems()` を使うこと（呼ぶ側の決まり）。読み込み中・処理中でも受ける（読むだけで、IndexedDB の読みのトランザクションは書き込みの順序の保証を崩さない）。
*   クラス JSDoc に「■ 読むだけの照会（`describeContainer`・`readCanvasDocument`）」を1項足す（上の決まりと、使い手は zip の手順 `CanvasZipExporter`）。先頭の責務定義は3行以内のまま「書き出しのための構成・記録の照会」を足す。import は増えない（`buildCanvasTreeRows`・`getContainerKind`・`resolveProjectId`・`DocumentSerializer` は今 import 済み）。

**(d) zip の手順（`CanvasZipExporter.exportContainer(request)`）**
*   依存（コンストラクタで注入）：`canvasLibrary`（`describeContainer`・`readCanvasDocument`・`getState` のみ使用）、`fileIO`（`toFolderName`・`toSpriteModuleFileName`・`toZipPathKey`・`downloadZip` のみ使用）。関数でない口の検査はしない（`main.js` は必ず渡す。今の `extentReader` などと同じ扱い）。
*   引数 `request`：`{ containerId, openCanvas: { id, items }, toModuleText }`。`openCanvas` は押した時点の開いているキャンバスの識別子と `model.getItems()`、`toModuleText(items)` は「出力（JS）」と同じ JS のテキストの組み立て（`CanvasFileOperations` が渡す）。
*   戻り値：`Promise<{ downloaded: boolean, incompleteNames: string[] }>`。例外・reject は捕捉しない（呼ぶ側 `CanvasFileOperations` が捕捉して知らせる）。
*   手順：
    1.  `const modifiedAt = new Date()`（押した時点。zip の名前の日付時間と中の各項目の更新日時に使う）。
    2.  `outline = canvasLibrary.describeContainer(containerId)`。`null` なら `{ downloaded: false, incompleteNames: [] }`。
    3.  `canvasLibrary.getState().issue === 'unavailable'` なら、`rows` をフォルダの行と `id === openCanvas.id` のキャンバスの行だけに絞る（ブラウザ内の記録を読めないので、メモリ上の構成のまま、開いているキャンバス1つだけのzipになる。ほかのキャンバスは知らせに出さない）。
    4.  `entries = listCanvasZipEntries({ container: outline, rows, toFolderName: (n) => fileIO.toFolderName(n), toCanvasFileName: (n) => fileIO.toSpriteModuleFileName(n), toPathKey: (p) => fileIO.toZipPathKey(p) })`。
    5.  開いているキャンバスが `entries` にあれば、**最初の `await` より前に** `toModuleText(openCanvas.items)` でその JS を作っておく（図形のインスタンスは編集で書き換わるため。押した後の編集を zip に入れない）。
    6.  `entries` を順に：フォルダは `{ path, content: null }`。開いているキャンバスは手順5の JS。ほかのキャンバスは `await canvasLibrary.readCanvasDocument(id)` → `classifyStoredCanvas`。`'unreadable'` は入れずに名前を控える。`'partial'` は名前を控えて `toModuleText(result.items)`。`'empty'`・`'all'` は `toModuleText(result.items)`。記録は1つずつ順に読む。
    7.  `fileIO.downloadZip(zipEntries, outline.name, modifiedAt)`。
    8.  `{ downloaded: true, incompleteNames: 控えた名前（zip の中の並び順） }`。
*   DOM に触れない。自動保存・切り替え・保存先への書き込みを起こさない（読むだけ）。図形一式・選択・履歴・ビュー変換・操作モードに触れない。

**(e) 受理・処理中・知らせ（`CanvasFileOperations`）**
*   `exportContainerZip(containerId)`（非同期。reject しない。リスナーの例外を除く）：
    1.  受理：開始時点の `getState()`（合成後）の `loading`・`busy` が偽（出力（JS）と同じ。`'unavailable'` でも受理）。不受理なら何も変えず `false`。
    2.  `#isProcessing = true`・`#notice = null`・通知（処理中は `busy` が真になり、メニューのファイルの項目・パレットの行のボタンが押せない）。
    3.  `await this.#zipExporter.exportContainer({ containerId, openCanvas: { id: state.openCanvasId, items: this.#model.getItems() }, toModuleText: (items) => CanvasFileOperations.#toModuleText(items) })`。
    4.  `downloaded` が偽 → 通知なしで `false`。`incompleteNames` が1件以上 → 知らせ `{ kind: 'zipIncomplete', fileName: null, skippedCount: 0, canvasNames: [...] }`、`true`。成功は知らせなしで `true`。
    5.  例外・reject → `console.warn('CanvasFileOperations: zipで保存できませんでした', error)` と知らせ `{ kind: 'zipExportFailed', fileName: null, skippedCount: 0 }`、`false`。
    6.  `finally`：`#isProcessing = false`・通知。
*   `exportProjectZip()`：`this.#canvasLibrary.getState().project` が `null` なら `false`（`Promise`）。それ以外は `exportContainerZip(project.id)`。
*   `FileNotice` の `kind` に `'zipExportFailed'|'zipIncomplete'`、任意のプロパティ `canvasNames`（`zipIncomplete` のときだけ。全部を入れられなかったキャンバスの名前を zip の中の並び順で）を足す。`CanvasPalette.js` の二重定義も同じにそろえる。解除条件はほかの知らせと同じ（次のファイル操作の開始時・キャンバスの切り替えの成功時）。
*   `#toModuleText(items)`（private static）：`CodeExporter.toModuleText(SpriteSerializer.serialize(items))`。`exportSprite`・`exportPng` の組み立てもこれを通す（振る舞いは変えない）。JSDoc：出力（JS）・出力（PNG）・zip の JS の組み立ての1か所。
*   コンストラクタの注入に任意の `zipExporter`（検査しない。`main.js` は必ず渡す）を足す。クラス JSDoc に「■ zipで保存（`exportContainerZip`・`exportProjectZip`）」を足し、受理条件・処理中・失敗で止めない・依存の制約の各項に zip を加える。

### 要件4: 読めないキャンバスと失敗
*   上の (b)・(d)・(e) のとおり。文言は `CanvasPalette` の `FILE_NOTICE_MESSAGES`：
    *   `zipExportFailed: () => 'zipで保存できませんでした。'`
    *   `zipIncomplete: (notice) => '読めなかったため、次のキャンバスはzipに全部を入れられませんでした：' + 名前の並び`
    *   名前の並び：`notice.canvasNames`（配列でなければ空）を「、」でつなぐ。6個以上なら先頭の5個を「、」でつなぎ、続けて「、ほかn個」（n＝残りの数）。例：`A、B、C、D、E、ほか2個`。5は定数（`ZIP_NOTICE_NAME_LIMIT`。このファイルだけ）。名前は今どおり `textContent` で出る。
*   zip の組み立ての例外（`ZipArchive` の上限超え・不正なパス）・ダウンロードの例外・JS の組み立ての例外は、すべて (e) の手順5に集まる。

### 要件5: 消去の確認の文面
*   `CanvasPalette.confirmEraseSavedData` の1回目を「ブラウザに保存しているキャンバス・プロジェクト・フォルダ・下絵・覚えている設定をすべて消去します。必要なプロジェクトは、先に「ファイル」→「開いているプロジェクトをzipで保存する」で、プロジェクトごとに書き出してください。消去しますか？」に直す。2回目・手順は変えない。メソッドの JSDoc とクラス JSDoc の「■ 操作」の該当行も直す。

### zip のバイト列（`ZipArchive`）
*   `buildZipArchive(entries, modifiedAt)` → `Uint8Array`。`entries`：`Array<{ path: string, content: string|Uint8Array|null }>`（`path` が `/` で終わればフォルダの項目で `content` は見ない。文字列は UTF-8 にする）。`modifiedAt`：`Date`（ローカルの年月日時分秒を DOS の日時にする。1980年より前は1980年1月1日 0:00、秒は2秒単位に切り捨て）。
*   形（すべてリトルエンディアン）：各項目の「ローカルヘッダー（`0x04034b50`）＋名前＋中身」を並べ、続けて「中央ディレクトリ（`0x02014b50`）」を項目の順に並べ、最後に「終わりの記録（`0x06054b50`）」。
    *   ローカルヘッダー：展開に要る版 20・汎用フラグ `0x0800`（ビット11＝名前が UTF-8）・方式 0（格納）・更新時刻・更新日・CRC-32・圧縮後の大きさ＝圧縮前の大きさ＝中身のバイト数・名前のバイト数・追加フィールド0。
    *   中央ディレクトリ：作った版 20（上位バイト0＝MS-DOS）・展開に要る版 20・汎用フラグ `0x0800`・方式 0・時刻・日・CRC-32・大きさ2つ・名前のバイト数・追加0・コメント0・ディスク番号0・内部属性0・外部属性（フォルダ `0x10`、ファイル 0）・ローカルヘッダーの位置。
    *   終わりの記録：ディスク番号0・中央ディレクトリの始まるディスク0・このディスクの項目数・全項目数・中央ディレクトリの大きさ・中央ディレクトリの位置・コメント0。
    *   フォルダの項目は CRC-32・大きさとも0。
*   CRC-32 はモジュール内の関数 `computeCrc32(bytes)`（**export しない**）→ 32ビットの符号なし整数（多項式 `0xEDB88320` の表引き。表は1回だけ作る）。`ZipArchive` の外から使う所が無いため、テストは `buildZipArchive` の出力のヘッダーの CRC-32 の値で確かめる（中身 `"123456789"` → `0xCBF43926`）。
*   投げる例外：`entries` が配列でない、`path` が空・文字列でない・`/` で始まる、項目数が 65535 を超える、中身・位置が `0xFFFFFFFF` 以上（ZIP64 は持たない）。
*   置き場所が `io/` の理由：ファイルの書き出しの形の組み立てで、DOM に触れず、キャラクターエディタの一式の書き出しからも使える（`edit/` の手順は `DocumentFileIO.downloadZip` を通して使う）。

### zip のファイル名とダウンロード（`DocumentFileIO`）
*   定数 `ZIP_ARCHIVE_EXTENSION = '.zip'`・`ZIP_ARCHIVE_MIME_TYPE = 'application/zip'`（唯一の定義箇所）。
*   `toFolderName(name)`：`toFileBaseName(name)`（使えない文字を `_`・前後の空白と末尾のピリオドを除く・先頭の `_` と空白を除く・空なら `無題`）。zip の中のフォルダの1段・包みのフォルダ名に使う。規則は `toFileBaseName` の1か所のまま（`toSpriteModuleFileName`・`toPngFileName`・`toCanvasNameKey` と同じ）。
*   `toZipFileName(containerName, date)`：`<YYMMDD_HHMM>_<toFileBaseName(containerName)>.zip`。日付時間は `date` のローカルの年（下2桁）・月・日・時・分を2桁でそろえる（例 2026年12月11日15時30分 → `261211_1530`）。日付時間の文字列はモジュール内の関数（export しない）に置き、`toZipFileName` を通してテストする。
*   `toZipPathKey(path)`（インスタンスメソッド。`toFolderName` と同じく注入の `fileIO` から呼べる形）：zip の中のパスが同じになるかの比べ方の元の文字列。末尾の `/` を1つ除き、小文字にした文字列を返す（例 `背景/Ship.js` と `背景/ship.js`、`A/` と `a` は同じ）。大文字と小文字を区別しないのは `toCanvasNameKey` と同じ理由（Windows のファイル名は区別しない）で、比べ方の規則はこのクラス（モジュール）だけに置く。使うのは `CanvasZipRules.listCanvasZipEntries`（`CanvasZipExporter` が引数 `toPathKey` として渡す）。JSDoc に `toCanvasNameKey` を参照させ、`toCanvasNameKey` の JSDoc にも zip のパスの比べ方は `toZipPathKey` である旨を1行足す。
*   `downloadZip(entries, containerName, date)`：`#downloadBlob(buildZipArchive(entries, date), this.toZipFileName(containerName, date), ZIP_ARCHIVE_MIME_TYPE)`。例外は捕捉しない。
*   先頭の責務定義（3行以内）とクラス JSDoc に、zip のファイル名・拡張子・MIMEタイプ・zip の中のパスの比べ方の元・ダウンロード（組み立ては `ZipArchive`）を足す。`#downloadBlob` の JSDoc の「スプライトのJS・PNGのダウンロードの手順」に zip を足す。

### 要件6: 変えないこと
*   出力（JS）・出力（PNG）は組み立てを private static の1か所へ寄せるだけで、呼ぶ順・知らせ・受理は変えない（今のテストがそのまま通ること）。開く・インポート（`#classifyRead` を含む）・保存データの消去の手順、作業データ・スプライトJSの形式と版、`CanvasStorage` の版、書き出すファイル名の規則（`toFileBaseName`・`toSpriteModuleFileName`・`toPngFileName`・`toCanvasNameKey`）、キャンバスの一覧の表示と操作、自動保存は変えない。
*   `CanvasLibrary` の「非同期保存と切り替えの順序の保証」「保存に失敗した変更の保持」「処理中の直列化」：新しい2つの照会は読むだけで、`#isBusy`・`#isSwitching`・保留・未保存・`issue` に触れない。zip の手順は自動保存・切り替え・書き込みを起こさない。

### タスクの分け方（各タスクの終わりで `node --test` が `fail 0`、`node tools/check-rules.js` が終了コード0、画面が起動時にエラーにならない）
*   下から積む：zip のバイト列（タスク1）→ ファイル名とダウンロード（タスク2）→ 中身の一覧と分類（タスク3）→ `CanvasLibrary` の照会（タスク4）→ zip の手順（タスク5）→ 受理・処理中・知らせ（タスク6）→ 文言と消去の確認（タスク7）→ メニューとつなぐ所（タスク8）→ 開発資料（タスク9）。
*   画面から呼べるのはタスク8から（それまでは新しい口が呼ばれないだけで、今の動きは変わらない）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/io/`（zip のバイト列・ファイル名とダウンロード）、`./js/edit/`（中身の一覧の規則・zip の手順・照会・受理と知らせ）、`./js/palette/`（文言）、`./js/core/`（メニューの定義の規則）、`./js/main.js`（つなぐ所）、`./test/`（テスト）
*   **関連する論理クラス**:
    *   `ZipArchive`（新規：`buildZipArchive`。CRC-32 はモジュール内の関数で export しない）
    *   `DocumentFileIO`（更新：`toFolderName`・`toZipFileName`・`toZipPathKey`・`downloadZip`・zip の定数・`ZipArchive` の import）
    *   `CanvasZipRules`（新規：`listCanvasZipEntries`・`classifyStoredCanvas`）
    *   `CanvasLibrary`（更新：`describeContainer`・`readCanvasDocument`・クラス JSDoc・先頭の責務定義）
    *   `CanvasZipExporter`（新規：`exportContainer`）
    *   `CanvasFileOperations`（更新：`exportContainerZip`・`exportProjectZip`・`#toModuleText`・注入 `zipExporter`・`FileNotice`）
    *   `CanvasPalette`（更新：`FILE_NOTICE_MESSAGES` の2種類・名前の並べ方・`FileNotice` の二重定義・`confirmEraseSavedData` の文面）
    *   `MenuItemRules`（更新：項目 `exportProjectZip`・押せる条件）
    *   `main.js`（更新：`DocumentFileIO` のインスタンスの共有・`CanvasZipExporter` の生成と注入・`commands.exportProjectZip`）

### 参照する責務
以後のタスク実行チャットは、この項目のみを責務情報源とする。
*   **憲法**：`.js` の先頭に単一の責務の JSDoc（3行以内）。編集で責務を逸脱しない（合わない機能は別ファイル）。クラス・関数・メソッド・データ構造に JSDoc（引数・戻り値）。ファイルをまたぐ決まりは守る側の JSDoc、複数ファイルに書き足す手順は一覧・表を持つファイルのコメントに書く（開発資料に書かない）。変更対象として明示されたファイル以外は変えない。外部ライブラリ・ビルドツール・`package.json`・グローバル変数を足さない。
*   **層の地図（開発資料1章）**：
    *   `edit/`：`io/`・`core/` の機能を組み合わせる手順。DOM・操作モードを知らず、状態を持つ依存は注入で受け取る（実体は `main.js` が与える）。`core/` から使うのは規則のファイルだけ。
    *   `io/`：作業データ形式の変換・スプライトの組み立て・保存先の読み書き・ファイルの読み書き（読み取り・ダウンロード）のみ。
    *   `palette/`：自己完結する UI 部品（DOM 操作専任）。受け取るのは注入された値とコールバックのみ。**何も import しない**。
    *   `core/`：状態を持たない規則の関数など。`core/` は `io/` を import しない。
*   **import してよい向き（表の該当行。本計画では表を変えない）**：`js/main.js -> js/edit/ js/io/ js/core/ js/palette/ js/wiring/`、`js/edit/ -> js/edit/`、`js/edit/ -> js/io/`（出元だけ：`CanvasFileOperations ShapeExtentReader CanvasLibrary ClipboardController ShapeInserter SnapshotAdapter`。**新しい `CanvasZipRules`・`CanvasZipExporter` は `io/` を import しない**）、`js/io/ -> js/io/ js/core/`、`js/palette/ -> なし`、`js/core/ -> js/core/`、`test/ -> js/ node:`。`edit/` 内の import は今、1件の操作の手順が規則を import する形・`CanvasLibrary` が `CanvasTreeRules`・`CanvasNameRules` を、`CanvasNameRules` が `CanvasTreeRules` を import する形など。本計画で `CanvasZipExporter` が `CanvasZipRules` を import する形が1つ増える（最終タスクで資料へ）。`CanvasZipRules`・`ZipArchive` は何も import しない。
*   **責務の持ち主（開発資料2章の該当行）**：
    *   キャンバスの一覧の木（親子・並び・既定のプロジェクトへのみなし・開いているプロジェクトの中身の行など）の規則 → `js/edit/CanvasTreeRules.js` だけ（構成の状態と、開いているプロジェクトの求め方は `js/edit/CanvasLibrary.js` だけが持つ）。zip の中身の一覧は親・並びを求め直さず、`buildCanvasTreeRows` の行を使う。
    *   キャンバス・プロジェクト・フォルダの名前の正規化と同じ名前の判定 → `js/edit/CanvasNameRules.js` だけ（書き出すファイル名が同じになるかの比べ方の元は `js/io/DocumentFileIO.js` の `toCanvasNameKey`。zip の中のパスが同じになるかの比べ方の元も `DocumentFileIO` の `toZipPathKey` に置き、`CanvasZipRules` は引数 `toPathKey` で受け取って自分で比べ方を持たない）。
    *   作業データの形式とその版 → `js/io/DocumentSerializer.js` だけ。スプライトデータ形式の識別子とその版 → `js/io/SpriteSerializer.js` だけ（本計画では変えない）。
    *   保存データをすべて消す手順 → `js/edit/SavedDataEraser.js` だけ（本計画では変えない。確認の文面だけ `CanvasPalette` で直す）。
    *   再描画・UI 同期のきっかけ → `js/main.js` の `renderCurrentState` と各 `sync*` 関数など（本計画では変えない。知らせの表示は今の `canvasFileOperations.onChange` の経路）。
*   **ファイルの責務（先頭の責務定義の要旨）**：
    *   `DocumentFileIO`：作業データファイル・スプライトのJSの読み取り・画像の読み取りと、スプライトのJS・PNGのダウンロード、ファイル名（拡張子・MIMEタイプを含む）とキャンバス名の変換、`toCanvasNameKey`。中身は解釈しない。状態を持たない。例外・reject は捕捉しない。スプライトのJS・PNGの拡張子・MIMEタイプ・ファイル名の規則の唯一の定義箇所（本計画で zip と、zip の中のパスの比べ方の元 `toZipPathKey` を加える）。
    *   `CanvasLibrary`：キャンバス一覧の管理と、プロジェクト・フォルダの構成の状態とその操作。DOM に触れない。import は `DocumentSerializer`・`DocumentFileIO`（`toCanvasNameKey`）・`CanvasNameRules`・`CanvasTreeRules` のみ。`setTimeout`/`clearTimeout`/`Date.now`/`Math.random` 以外のブラウザ API を使わない。判定・計算は規則の関数に置き、本クラスは手順だけを持つ。クラス JSDoc の「非同期保存と切り替えの順序の保証」「保存に失敗した変更の保持」「`#isSwitching`」「処理中の直列化」「公開メソッドの Promise（reject しない）」を守る。2100行あるため書き足しは照会2つだけにする。
    *   `CanvasTreeRules`：木の規則を状態を持たない関数として提供。DOM・保存先・名前の比べ方を知らず、何も import しない（本計画では変えない）。
    *   `CanvasFileOperations`：開く・インポート・出力の手順と、パレットの表示同期用の状態（`CanvasLibrary` の状態＋`busy`・`fileNotice` の合成）。DOM に触れない。import は `DocumentSerializer`・`SpriteSerializer`・`CodeExporter`・`FileContentReader` のみ（本計画でも増やさない）。`exportSprite` は例外を投げず、ほかの公開の非同期メソッドは reject しない（リスナーの例外を除く）。
    *   `CanvasPalette`：キャンバスパレットの DOM 操作を担う自己完結 UI 部品。文言の対応表（`ISSUE_MESSAGES`・`FILE_NOTICE_MESSAGES`・`TREE_NOTICE_MESSAGES`）はこのファイルにのみ持つ。名前は `textContent` のみで設定。`FileNotice` は `CanvasFileOperations.js` と二重定義（そろえる）。
    *   `MenuItemRules`（`core/`）：メニューの項目の定義と押せる/押せない・✓の規則。状態を持たず DOM に触れない。import は `ItemListRules` の `isListLocked` と `UnderlayToolRules` の `acceptsShapePaste` だけ。項目の並びはこの1か所。
    *   `main.js`：生成・注入コールバック・表示の同期・イベントの配線のみ。
    *   新規 `ZipArchive`（`io/`）：zip のバイト列の組み立て。状態を持たず、DOM に触れず、何も import しない。
    *   新規 `CanvasZipRules`（`edit/`）：zip の中身の一覧と記録の読み込み結果の分類を、状態を持たない関数として提供。DOM・保存先を知らず、何も import しない。名前の変え方とパスの比べ方は引数の関数で受け取る。
    *   新規 `CanvasZipExporter`（`edit/`）：プロジェクト・フォルダの zip の手順（照会 → 中身の一覧 → JS → ダウンロード）。DOM に触れない。import は `CanvasZipRules` だけ。受理・処理中・知らせは持たない（`CanvasFileOperations` が持つ）。
*   **テストの約束（開発資料3章）**：`node:test`・`node:assert/strict` だけ。命名 `<対象>[.<観点>].test.js`、置き場は `js/` の構成に合わせる。先頭に単一責務の JSDoc、補助関数にも JSDoc。公開 API だけを通す（テストのために `export` を足さない。`ZipArchive` の CRC-32 の関数は export せず、`buildZipArchive` の出力のヘッダーの値で確かめる）。`console.warn` の抑止は `t.mock.method(console, 'warn', () => {})`。`globalThis`・`window` に代入しない（例外は `test/core/MenuItemRules.test.js`・`test/palette/CanvasPalette.test.js` など資料の6ファイル）。`DocumentFileIO` の `download*` は `document` に依存するためテストしない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章の層の地図の `io/` の文言に zip を足す（案）：「…とファイルの読み書き（読み取り（画像のデコードを含む）・ダウンロード）と、複数のファイルをまとめる zip のバイト列の組み立てのみ」。
*   1章「表で照らせない、判断の要る向き」の `edit/` 内の import の行に、zip の手順 `CanvasZipExporter` が zip の中身の一覧の規則 `CanvasZipRules` を import する形を足す。
*   2章「責務の持ち主」に2行足す（案）：
    *   「zip のバイト列の形（格納・CRC-32・名前の UTF-8 の印・日時の形） → `js/io/ZipArchive.js` の `buildZipArchive` だけ（zip のファイル名・拡張子・MIMEタイプ・ダウンロードは `js/io/DocumentFileIO.js`）」
    *   「キャンバスを zip に入れるときのパスの一覧（包む／包まない・並びの使い方・名前の変え方の当て方・同じフォルダの合わせ方・ぶつかりの番号） → `js/edit/CanvasZipRules.js` の `listCanvasZipEntries` だけ（親・並びは `CanvasTreeRules` の行、名前の変え方とパスの比べ方の元（`toZipPathKey`）は `DocumentFileIO`）」
*   import の向きの表（`import-rules`）：変えない（本計画は表に収まる形）。

## 3. タスクリスト
*   [x] タスク1: zip のバイト列の組み立て（`io/ZipArchive.js` 新規）
    *   **監査** : あり（新しい仕組み。バイト列の形）
    *   **対象ファイル** :
        *   `./js/io/ZipArchive.js` :（新規）
        *   `./test/io/ZipArchive.test.js` :（新規）
    *   **作業内容** :
        *   2章「zip のバイト列（`ZipArchive`）」のとおり、`buildZipArchive(entries, modifiedAt)` だけを export する（CRC-32 の `computeCrc32(bytes)` はモジュール内の関数で export しない）。typedef `ZipEntry`（`path`・`content`）を書く。文字列の UTF-8 化は `TextEncoder`。値の書き込みは `DataView` のリトルエンディアン。CRC の表はモジュールの読み込み時に1回だけ作る。
        *   先頭の責務定義（3行以内）：zip（格納・方式0）のバイト列を組み立てる状態を持たない関数を提供する。DOM に触れず、何も import しない。キャラクターエディタの一式の書き出しなど、ほかの zip の書き出しもここを使う。
        *   各関数の JSDoc に、形（ヘッダーの並び・各値・UTF-8 の印・フォルダの項目・外部属性）、日時の変換（ローカル・1980年より前・2秒単位）、投げる例外を書く。
        *   テスト（`ZipArchive.test.js`）：CRC-32 は `buildZipArchive` の出力のヘッダーの値で確かめる（中身 `"123456789"` のファイルの項目 → ローカルヘッダー・中央ディレクトリとも `0xCBF43926`、中身が空文字のファイルの項目 → 0）。`buildZipArchive` の出力を `DataView` で読み、ファイル1つ（日本語のパス `背景/ship.js`）とフォルダ1つ（`背景/`）の zip で、ローカルヘッダーの署名・版・汎用フラグ `0x0800`・方式0・日時（`new Date(2026, 11, 11, 15, 30, 10)` → 時刻・日の値）・CRC-32・大きさ・名前（`TextDecoder` で戻して一致）・中身の位置、中央ディレクトリの署名・各値・外部属性（フォルダ `0x10`）・ローカルヘッダーの位置、終わりの記録の項目数・中央ディレクトリの大きさと位置・全体の長さ。項目0個の zip は終わりの記録だけ（22バイト）。`Uint8Array` の中身もそのまま入る。1980年より前の日時は1980年1月1日になる。例外（配列でない・空のパス・`/` で始まるパス・65535 を超える項目数）。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク1を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク2: zip のファイル名・フォルダ名とダウンロード（`DocumentFileIO`）
    *   **監査** : あり（ファイル名の規則の口の追加・ダウンロードの追加・io/ 内の import）
    *   **対象ファイル** :
        *   `./js/io/DocumentFileIO.js` :（更新）
        *   `./test/io/DocumentFileIO.test.js` :（更新）
    *   **作業内容** :
        *   2章「zip のファイル名とダウンロード（`DocumentFileIO`）」のとおり、定数2つ・`toFolderName`・`toZipFileName`・`toZipPathKey`・`downloadZip` と、日付時間の文字列を作るモジュール内の関数（export しない）を足し、`import { buildZipArchive } from './ZipArchive.js'` を足す。今の `toFileBaseName`・`#toBaseName`・ほかのメソッドの振る舞いは変えない。
        *   先頭の責務定義（3行以内のまま）・クラス JSDoc・`#downloadBlob` の JSDoc に zip を足す（zip の拡張子・MIMEタイプ・ファイル名の規則と zip の中のパスの比べ方の元もこのクラスが唯一の定義箇所。組み立ては `ZipArchive`）。`toCanvasNameKey` の JSDoc に、zip の中のパスの比べ方は `toZipPathKey`（同じく大文字小文字を区別しない）である旨を1行足す（関数の中身は変えない）。
        *   テスト（`DocumentFileIO.test.js`）：`toFolderName`（使えない文字・前後の空白・末尾のピリオド・先頭の `_`・空なら `無題`・文字列以外は `無題`。`toSpriteModuleFileName` から `.js` を除いたものと同じ）。`toZipFileName`（`new Date(2026, 11, 11, 15, 30)` と `バトリティア` → `261211_1530_バトリティア.zip`、1桁の月・日・時・分は0で2桁、2009年は `09`、名前の規則は `toFolderName` と同じ）。`toZipPathKey`（大文字小文字だけ違うパスは同じ値・末尾の `/` の有無だけ違うパスは同じ値・段の違うパスは別の値・日本語のパスはそのまま）。先頭の JSDoc の「download*はテストしない」は今のまま。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク2を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク3: zip の中身の一覧と記録の読み込み結果の分類（`edit/CanvasZipRules.js` 新規）
    *   **監査** : あり（新しい規則。名前・並び・ぶつかり）
    *   **対象ファイル** :
        *   `./js/edit/CanvasZipRules.js` :（新規）
        *   `./test/edit/CanvasZipRules.test.js` :（新規）
    *   **作業内容** :
        *   2章 要件2・3 の (a)・(b) のとおり、`listCanvasZipEntries({ container, rows, toFolderName, toCanvasFileName, toPathKey })` と `classifyStoredCanvas(result)` を export する。typedef `CanvasZipEntry`（`{ kind: 'folder', path }`／`{ kind: 'canvas', id, name, path }`）と `CanvasZipContainer`（`{ kind, id, name }`）を書く。行の型は `import('./CanvasTreeRules.js').CanvasTreeRow` の JSDoc の型参照で書く（実行時の import はしない）。引数を書き換えない。
        *   先頭の責務定義（3行以内）：キャンバスを zip に入れるときのパスの一覧（包む／包まない・名前の変え方の当て方・同じフォルダの合わせ方・ぶつかりの番号）と、ブラウザ内の記録の読み込み結果の分類を、状態を持たない関数として提供する。親・並びは `CanvasTreeRules` の行を使い、名前の変え方とパスの比べ方は引数で受け取る。何も import しない。
        *   `listCanvasZipEntries` の JSDoc に手順1〜5・例・「親・並びを求め直さない（`buildCanvasTreeRows` の行の順と `ancestorIds` を使う）」「名前の変え方の規則とパスの比べ方を持たない（`DocumentFileIO` の口 `toFolderName`・`toSpriteModuleFileName`・`toZipPathKey` を受け取る）」を書く。`classifyStoredCanvas` の JSDoc に判定の表と、言葉を `CanvasFileOperations` の「読み込みの判定の表」にそろえた旨を書く。
        *   テスト（`CanvasZipRules.test.js`）：行は実物の `buildCanvasTreeRows`（`collapsedIds: []`）で作り、名前の変え方とパスの比べ方は実物の `DocumentFileIO` の `toFolderName`・`toSpriteModuleFileName`・`toZipPathKey` を渡す。確かめること：プロジェクトは包まない（直下のフォルダ・キャンバスが一番上）・フォルダは `フォルダ名/` で包む・入れ子のフォルダのパス・並び（各段でフォルダが先に名前順、その下にキャンバスを名前順）・空のフォルダも項目になる・中身のあるフォルダも項目になる・ほかのプロジェクト／入れ物の外の行は入らない・置き場所の無いキャンバス（一番目のプロジェクトへのみなし）が入る・名前の変え方（使えない文字・空の名前 → `無題`）・同じパスのキャンバス（`ship` と `Ship`）→ `ship.js`・`Ship (2).js`、3つ目は ` (3)`・既にある `ship (2)` とのぶつかりは次の番号・同じパスのフォルダは合わせて項目を1つにし中身のぶつかりに番号・フォルダとファイルのぶつかり（キャンバス `a.js`…のように作れる組）に番号・`.` の無いファイル名・日本語の名前・`name` は元のキャンバス名。`classifyStoredCanvas` の5行の判定（`null`・`ok: false`・図形がすべて読めない・空・一部・全部）。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク3を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク4: `CanvasLibrary` の読むだけの照会（`describeContainer`・`readCanvasDocument`）
    *   **監査** : あり（状態の持ち主への口の追加。順序の保証に触れないことの確認）
    *   **対象ファイル** :
        *   `./js/edit/CanvasLibrary.js` :（更新）
        *   `./test/edit/CanvasLibrary.zip.test.js` :（新規）
    *   **作業内容** :
        *   2章 要件2・3 の (c) のとおり、公開メソッド `describeContainer(containerId)`（同期）と `readCanvasDocument(id)`（非同期・reject しない）を足す。import は増やさない。ほかのメソッド・private の状態は変えない。
        *   各メソッドの JSDoc に、戻り値・`null` になる場合・状態を変えないこと・`#isBusy` に触れないこと、`readCanvasDocument` は開いているキャンバスの中身に使わない（呼ぶ側の決まり）ことを書く。クラス JSDoc に「■ 読むだけの照会（`describeContainer`・`readCanvasDocument`）」を足す（使い手は zip の手順 `CanvasZipExporter`。自動保存・切り替え・書き込みを起こさず、順序の保証・保存に失敗した変更の保持・処理中の直列化に関わらない）。先頭の責務定義を3行以内のまま直す（「書き出しのための構成・記録を読むだけの照会」を加える）。
        *   テスト（`CanvasLibrary.zip.test.js` 新規。偽の保存先・作る関数は `CanvasLibrary.treeNodes.test.js` の形にならう）：`describeContainer`：読み込み中は `null`・プロジェクト／フォルダの `kind`・`name`・`rows`（閉じている印があっても全部が開いた行・別のプロジェクトのフォルダを渡すとそのプロジェクトの行）・キャンバスや無い識別子は `null`・返した値を書き換えても次の照会に影響しない。`readCanvasDocument`：記録があれば `deserialize` の結果（`items`・`shapes`）・記録が無い／`getRecord` の reject は `null` で reject しない（`console.warn` を抑止）・`ok: false` の記録はそのまま返す・`issue` が変わらない・`'unavailable'` では保存先を呼ばずに `null`・呼んでも保存先への書き込み（`putRecord`・`commitTreeChange` の回数）が増えず `busy` が変わらない。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク4を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク5: zip の手順（`edit/CanvasZipExporter.js` 新規）
    *   **監査** : あり（新しい手順。非同期の読み出しと開いているキャンバスの中身の取り方）
    *   **対象ファイル** :
        *   `./js/edit/CanvasZipExporter.js` :（新規）
        *   `./test/edit/CanvasZipExporter.test.js` :（新規）
    *   **作業内容** :
        *   2章 要件2・3 の (d) のとおり、クラス `CanvasZipExporter`（コンストラクタ `{ canvasLibrary, fileIO }`）と `exportContainer({ containerId, openCanvas, toModuleText })` を作る。import は `./CanvasZipRules.js`（`listCanvasZipEntries`・`classifyStoredCanvas`）だけ。typedef `ZipExportResult`（`downloaded`・`incompleteNames`）・`ZipExportRequest` を書く。
        *   先頭の責務定義（3行以内）：プロジェクト・フォルダの中のキャンバスを zip 1つにしてダウンロードする手順（照会 → 中身の一覧 → JS の組み立て → ダウンロード）を担う。DOM に触れない。受理・処理中・知らせは持たない（`CanvasFileOperations`）。
        *   クラス JSDoc に手順1〜8・「開いているキャンバスの JS は最初の `await` より前に作る理由」・「`'unavailable'` では開いているキャンバス1つだけ（フォルダはメモリ上の構成のまま。ほかのキャンバスは知らせに出さない）」・「例外・reject は捕捉しない」・「読むだけで自動保存・切り替え・書き込みを起こさない」・依存の制約（使う口の列挙）を書く。
        *   テスト（`CanvasZipExporter.test.js`）：偽の `canvasLibrary`（`describeContainer` は実物の `buildCanvasTreeRows` で作った行を返す・`readCanvasDocument` は識別子ごとの結果を返し呼ばれた順を記録・`getState` は `issue` を返す）、偽の `fileIO`（`toFolderName`・`toSpriteModuleFileName`・`toZipPathKey` は実物の `DocumentFileIO` へ渡し、`downloadZip` は引数を記録）、`toModuleText` は `items` の印を返す偽。確かめること：プロジェクトの zip の項目（パス・並び・フォルダの項目の `content` は `null`）と `downloadZip` の名前（プロジェクト名）・日時（`Date`）・1回だけ呼ぶ・フォルダの zip は包む・開いているキャンバスは `openCanvas.items` で作り `readCanvasDocument` を呼ばない・開いているキャンバスの JS は最初の `readCanvasDocument` より前に作られる（`toModuleText` と読み出しの呼ばれた順）・ほかのキャンバスは記録の `items` で作る・読めない（`null`・`ok: false`・図形がすべて読めない）は入らず名前が返る・一部だけ読めたは入って名前が返る・空は入って名前は返らない・名前は zip の中の並び順・`'unavailable'` では開いているキャンバスだけで `readCanvasDocument` を呼ばない・`describeContainer` が `null` なら `downloaded: false` で `downloadZip` を呼ばない・`toModuleText`／`downloadZip` の例外は reject になる。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク5を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク6: zip で保存の受理・処理中・知らせ（`CanvasFileOperations`）
    *   **監査** : あり（受理と処理中・知らせの形の変更・ファイルをまたぐ typedef）
    *   **対象ファイル** :
        *   `./js/edit/CanvasFileOperations.js` :（更新）
        *   `./js/palette/CanvasPalette.js` :（更新。typedef `FileNotice` のみ）
        *   `./test/edit/CanvasFileOperations.zip.test.js` :（新規）
    *   **作業内容** :
        *   2章 要件2・3 の (e) のとおり、`exportContainerZip(containerId)`・`exportProjectZip()`・private static `#toModuleText(items)`・注入 `zipExporter`（private `#zipExporter`。JSDoc：使う口は `exportContainer` のみ）を足す。`exportSprite`・`exportPng` の組み立ての式を `#toModuleText` の呼び出しに置き換える（振る舞いは変えない）。import は増やさない。
        *   typedef `FileNotice` の `kind` に `'zipExportFailed'|'zipIncomplete'`、`@property {string[]} [canvasNames]`（`zipIncomplete` のときだけ。zip の中の並び順）を足す。`fileName` の説明の「出力の失敗」に zip を含める。`CanvasPalette.js` の typedef `FileNotice` も同じ内容にそろえる（文言の表はタスク7）。
        *   先頭の責務定義（3行以内のまま）に、zip で保存の受理・処理中・知らせ（手順は `CanvasZipExporter`）を足す（今の「スプライトの出力（出力（JS）・出力（PNG））の組み立て」の並びに加える）。
        *   クラス JSDoc：冒頭の操作の列挙・「■ 操作と受理条件」（zip で保存：出力（JS）と同じ）・新しい「■ zipで保存（`exportContainerZip`・`exportProjectZip`）」（手順1〜6・手順は `zipExporter` に任せる・JS の組み立ては `#toModuleText` を渡す・図形一式・選択・履歴・ビュー変換・操作モード・自動保存に触れない）・「■ 通知の持ち方と解除条件」（zip の受理時に消す）・「■ 読み取り・出力（PNG）中の扱い」（zip で保存の開始から完了までも処理中）・「■ 失敗で止めない」（2つは reject しない）・「■ 依存の制約」（注入に `zipExporter` を足す）を直す。コンストラクタの JSDoc に `deps.zipExporter`（任意。ここでは検査しない）を足す。
        *   テスト（`CanvasFileOperations.zip.test.js` 新規。偽の作り方は `CanvasFileOperations.png.test.js` にならう）：受理（`loading`・`busy` なら `zipExporter` を呼ばず `false`・知らせを変えない・`'unavailable'` でも受理）・処理中（`exportContainer` の待ちの間 `busy` が真、終わると偽）・受理時に前の知らせが消える・`exportContainer` へ渡す値（`containerId`・`openCanvas.id` は押した時点の `openCanvasId`・`openCanvas.items` は `model.getItems()` の値・`toModuleText` が出力（JS）と同じテキストを返す）・`incompleteNames` があれば `zipIncomplete` と `canvasNames`・無ければ知らせなしで `true`・`downloaded: false` は知らせなしで `false`・reject／同期の例外で `console.warn`・`zipExportFailed`・`false`・reject しない・`exportProjectZip` は `project.id` を渡す・`project` が `null` なら呼ばずに `false`。今の `CanvasFileOperations.*.test.js` がそのまま通ること（出力（JS）・出力（PNG）の振る舞いが変わらない）。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク6を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク7: 知らせの文言と消去の確認の文面（`CanvasPalette`）
    *   **監査** : あり（名前の並べ方の小さな計算を含む）
    *   **対象ファイル** :
        *   `./js/palette/CanvasPalette.js` :（更新）
        *   `./test/palette/CanvasPalette.test.js` :（更新）
    *   **作業内容** :
        *   2章 要件4 のとおり、`FILE_NOTICE_MESSAGES` に `zipExportFailed`・`zipIncomplete` を足し、名前の並べ方をモジュール内の関数（export しない。JSDoc 付き）と定数 `ZIP_NOTICE_NAME_LIMIT = 5` に置く。
        *   2章 要件5 のとおり、`confirmEraseSavedData` の1回目の文面を直し、メソッドの JSDoc（「先に「出力（JS）」で書き出すこと」→ zip 保存の案内）とクラス JSDoc の「■ 操作」の該当行を直す。2回目・手順は変えない。
        *   先頭の責務定義の「新規作成・出力（JS）・出力（PNG）・開く・インポート・下絵を読み込むのボタンは持たず」に「開いているプロジェクトをzipで保存する」を加える（3行以内のまま）。
        *   テスト（`CanvasPalette.test.js`）：`zipExportFailed` の文言・`zipIncomplete` の文言（1個・5個はすべて「、」区切り、6個は5個と「、ほか1個」、7個は「、ほか2個」・`canvasNames` が配列でなければ名前なし）・`confirmEraseSavedData` の1回目の文面の期待値を新しい文面に直す（2回目は今のまま）。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク7を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク8: メニューの項目とつなぐ所（`MenuItemRules`・`main.js`）
    *   **監査** : あり（ファイルをまたぐ配線）
    *   **対象ファイル** :
        *   `./js/core/MenuItemRules.js` :（更新）
        *   `./js/main.js` :（更新）
        *   `./test/core/MenuItemRules.test.js` :（更新）
    *   **作業内容** :
        *   2章 要件1 のとおり、`MENU_DEFINITIONS` に項目 `exportProjectZip` を `exportPng` の直後に足し、`resolveMenuItemStates` に `exportProjectZip: listEnabled` を足す。`MENU_DEFINITIONS` の JSDoc の「ボタンを持たずメニューの項目だけで行う」の列挙と、`resolveMenuItemStates` の JSDoc（出力（JS）と同じ条件で押せる旨）に加える。
        *   `main.js`：`const documentFileIO = new DocumentFileIO();` を作り、`CanvasFileOperations` の `fileIO` に渡す（置き換えるのは `CanvasFileOperations` の生成の引数の `fileIO: new DocumentFileIO()`（今の749行）の直書きだけ。下絵の読み取りの `const underlayImageReader = new DocumentFileIO();`（今の143行）は変えない）。`const canvasZipExporter = new CanvasZipExporter({ canvasLibrary, fileIO: documentFileIO });` を `CanvasFileOperations` の生成の前に作り、`zipExporter: canvasZipExporter` を注入する。`import { CanvasZipExporter } from './edit/CanvasZipExporter.js';` を足す。`commands` に `exportProjectZip: () => canvasFileOperations.exportProjectZip()` を `exportSprite` の次に足す。生成の前のコメント（ファイル操作の列挙・zip の手順は `CanvasZipExporter`、受理・処理中・知らせは `CanvasFileOperations`）を直す。ほかの配線は変えない。
        *   テスト（`MenuItemRules.test.js`）：「ファイル」の項目の並びの期待値に `['exportProjectZip', '開いているプロジェクトをzipで保存する']` を `exportPng` の次に足す。`command` の列挙・`title` を持つ項目の列挙に `exportProjectZip` を足す。押せる条件（出力（JS）と同じ：読み込み中・処理中で押せない、`canManage` が偽でも押せる、見えている図形の数に関係しない）のテストを足す。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク8を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク9: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
    *   **監査** : なし（資料の反映。全タスクの後の通しの監査で見る）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   2章「開発資料の更新予定」の各項目（と各タスクで追記された項目）を確認し、資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方が変わる所だけ、今の形を書く。ファイルの責務・決まり・手順・Phase の番号・経緯は書かない）。`import-rules` の表は変えない。
        *   完了後、本RESの「4. 詳細作業内容」のタスク9を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: zip のバイト列の組み立て（`io/ZipArchive.js` 新規）
*   **作業内容** :
    *   `js/io/ZipArchive.js` を新規作成。`buildZipArchive(entries, modifiedAt)` だけを export（typedef `ZipEntry`）。CRC-32 の `computeCrc32`・表（読み込み時に1回）・DOS 日時の変換・項目の検査はモジュール内の関数で export しない。ローカルヘッダー・中央ディレクトリ・終わりの記録を DataView のリトルエンディアンで書く（汎用フラグ 0x0800・方式0・フォルダは CRC・大きさ0と外部属性 0x10）。例外：entries が配列でない・パス不正・項目数 65535 超・4GB 以上。
    *   `test/io/ZipArchive.test.js` を新規作成（ヘッダーの各値・日本語パス・フォルダ・項目0個＝22バイト・Uint8Array・1980年より前・CRC `0xCBF43926`／空は0・例外）。
    *   `node --test` は fail 0、`node tools/check-rules.js` は合格。先頭の責務定義は check-rules の決まりで「責務:」の語を使った。

### タスク2: zip のファイル名・フォルダ名とダウンロード（`DocumentFileIO`）
*   **作業内容** :
    *   `js/io/DocumentFileIO.js`：`import { buildZipArchive } from './ZipArchive.js'`、定数 `ZIP_ARCHIVE_EXTENSION`・`ZIP_ARCHIVE_MIME_TYPE`、モジュール内関数 `toDateTimeStamp`（export しない）、メソッド `toFolderName`・`toZipFileName`・`toZipPathKey`・`downloadZip` を追加。先頭の責務定義（3行）・クラス JSDoc・`#downloadBlob` の JSDoc（content の型に `Uint8Array` も追記）・`toCanvasNameKey` の JSDoc（zip のパスの比べ方は `toZipPathKey` の旨）を更新。既存メソッドの振る舞いは変えていない。
    *   `test/io/DocumentFileIO.test.js`：`toFolderName`・`toZipFileName`・`toZipPathKey` のテストを追加（先頭の「download*はテストしない」は今のまま）。
    *   `node --test` は fail 0（6257件合格）、`node tools/check-rules.js` は違反0。

### タスク3: zip の中身の一覧と記録の読み込み結果の分類（`edit/CanvasZipRules.js` 新規）
*   **作業内容** :
    *   `js/edit/CanvasZipRules.js` を新規作成（何も import しない）。`listCanvasZipEntries({ container, rows, toFolderName, toCanvasFileName, toPathKey })`・`classifyStoredCanvas(result)` を export。typedef `CanvasZipContainer`・`CanvasZipEntry`・`StoredCanvasClass`、行の型は `import('./CanvasTreeRules.js').CanvasTreeRow` の型参照。ぶつかりの番号を探す関数 `findFreeNumberedPath` はモジュール内（export しない）。
    *   `test/edit/CanvasZipRules.test.js` を新規作成（実物の `buildCanvasTreeRows`・`DocumentFileIO` を使用。包み・並び・入れ子・空フォルダ・外の行・みなし・名前の変え方・番号・フォルダの合わせ・フォルダとファイルのぶつかり・`.` 無し・分類5種）。
    *   `node --test` は fail 0（6279件合格）、`node tools/check-rules.js` は違反0。

### タスク4: `CanvasLibrary` の読むだけの照会（`describeContainer`・`readCanvasDocument`）
*   **作業内容** :
    *   `js/edit/CanvasLibrary.js`：公開メソッド `describeContainer(containerId)`（同期。読み込み中・入れ物でなければ `null`。`{ kind, id, name, rows }`、`rows` は `collapsedIds: []` の `buildCanvasTreeRows` の新しい配列）と `readCanvasDocument(id)`（非同期・reject しない。`'unavailable'` は保存先を呼ばず `null`、記録なし・`getRecord` の失敗は `console.warn` して `null`、あれば `deserialize` の結果をそのまま）を `resolveDropParent` の後ろに追加。import は増やしていない。先頭の責務定義（3行）とクラス JSDoc の「■ 読むだけの照会」を追加。
    *   `test/edit/CanvasLibrary.zip.test.js` を新規作成（12件。`describeContainer`：読み込み中・プロジェクト／フォルダ・閉じている印・別プロジェクト・キャンバス／無い識別子・書き換えの独立・unavailable。`readCanvasDocument`：結果・記録なし・reject・`ok: false`・unavailable・書き込み回数と `busy` が不変）。
    *   `node --test` は fail 0（6291件合格）、`node tools/check-rules.js` は違反0。

### タスク5: zip の手順（`edit/CanvasZipExporter.js` 新規）
*   **作業内容** :
    *   `js/edit/CanvasZipExporter.js` を新規作成（import は `CanvasZipRules` だけ）。クラス `CanvasZipExporter`（注入 `{ canvasLibrary, fileIO }`）と `exportContainer({ containerId, openCanvas, toModuleText })`、typedef `ZipExportResult`・`ZipExportRequest`。手順1〜8（`describeContainer` → `'unavailable'` ならフォルダの行と開いているキャンバスの行に絞る → `listCanvasZipEntries` → 開いているキャンバスの JS を最初の `await` より前に作る → 記録を1つずつ読んで `classifyStoredCanvas` → `fileIO.downloadZip`）。例外は捕捉しない。
    *   `test/edit/CanvasZipExporter.test.js` を新規作成（9件。偽の canvasLibrary・fileIO、実物の `buildCanvasTreeRows`・`DocumentFileIO` を使用）。
    *   `node --test` は fail 0（6300件合格）、`node tools/check-rules.js` は違反0。

### タスク6: zip で保存の受理・処理中・知らせ（`CanvasFileOperations`）
*   **作業内容** :
    *   `js/edit/CanvasFileOperations.js`：`exportContainerZip(containerId)`（受理→処理中・知らせ消去→`zipExporter.exportContainer`→`downloaded`／`incompleteNames`で分岐→例外は `zipExportFailed`→`finally` で処理中解除）・`exportProjectZip()`・private static `#toModuleText`（`exportSprite`・`exportPng` もこれを通す）・注入 `zipExporter`（`#zipExporter`）を追加。typedef `FileNotice` に `zipExportFailed`・`zipIncomplete`・`canvasNames` を追加。先頭の責務定義・クラス JSDoc（操作と受理条件・「■ zipで保存」・通知の解除条件・処理中・失敗で止めない・依存の制約）・コンストラクタ JSDoc を更新。`#classifyRead` の JSDoc に `CanvasZipRules.classifyStoredCanvas` への参照を1行追加（処理は変えていない）。import は増やしていない。
    *   `js/palette/CanvasPalette.js`：typedef `FileNotice` のみ同じ内容にそろえた（文言の表はタスク7）。
    *   `test/edit/CanvasFileOperations.zip.test.js` を新規作成（13件）。
    *   `node --test` は fail 0（6313件合格）、`node tools/check-rules.js` は違反0。

### タスク7: 知らせの文言と消去の確認の文面（`CanvasPalette`）
*   **作業内容** :
    *   `js/palette/CanvasPalette.js`：`FILE_NOTICE_MESSAGES` に `zipExportFailed`・`zipIncomplete` を追加。定数 `ZIP_NOTICE_NAME_LIMIT = 5` とモジュール内関数 `joinZipNoticeNames`（export しない。5個まで「、」区切り、6個以上は「、ほかn個」、配列でなければ空）を追加。`confirmEraseSavedData` の1回目の文面とそのメソッド JSDoc・クラス JSDoc の「■ 操作」の該当行を zip 保存の案内に直した（2回目・手順は不変）。先頭の責務定義に「開いているプロジェクトをzipで保存する」を加えた（行数は変えていない）。
    *   `test/palette/CanvasPalette.test.js`：`zipExportFailed`・`zipIncomplete`（1・5・6・7個・配列でない2種）のテストを追加し、`confirmEraseSavedData` の1回目の期待値を新文面に直した。
    *   `node --test` は fail 0（6315件合格）、`node tools/check-rules.js` は違反0。

### タスク8: メニューの項目とつなぐ所（`MenuItemRules`・`main.js`）
*   **作業内容** :
    *   `js/core/MenuItemRules.js`：`MENU_DEFINITIONS` の「ファイル」の `exportPng` の直後に項目 `exportProjectZip`（command `exportProjectZip`・title あり・キーなし）を追加。`enabledById` に `exportProjectZip: listEnabled` を追加。`MENU_DEFINITIONS` の JSDoc の列挙と `resolveMenuItemStates` の JSDoc に zip の項目を加えた。
    *   `js/main.js`：`CanvasZipExporter` を import。`documentFileIO = new DocumentFileIO()` を1つ作り、`CanvasZipExporter`（`{ canvasLibrary, fileIO: documentFileIO }`）と `CanvasFileOperations`（`fileIO: documentFileIO`・`zipExporter: canvasZipExporter`）で共有。`commands.exportProjectZip` を `exportSprite` の次に追加。生成前のコメントを直した。下絵の `underlayImageReader` は変えていない。
    *   `test/core/MenuItemRules.test.js`：ファイルの項目の並び・command（16個）・title（8個）・全項目数（41→42）の期待値を直し、zip の押せる条件のテストを追加。
    *   `node --test` は fail 0（6316件合格）、`node tools/check-rules.js` は違反0。

### タスク9: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` に2章「開発資料の更新予定」の4項目を反映した（`import-rules` の表は変更なし）。
        *   1章の層の地図の `io/` の行に「複数のファイルをまとめる zip のバイト列の組み立て」を追加。
        *   1章「表で照らせない、判断の要る向き」の `edit/` 内の import の行に `CanvasZipExporter` → `CanvasZipRules` の形を追加。
        *   2章「責務の持ち主」に2行（`ZipArchive` の `buildZipArchive`、`CanvasZipRules` の `listCanvasZipEntries`）を `CanvasNameRules` の行の次に追加。
    *   各タスクで追記された更新予定は無かった。

## 5. 懸念事項・要確認ポイント
*   **`'unavailable'` のときの zip（REQ の解釈）**：「メモリ上のプロジェクトの開いているキャンバス1つだけのzip（構成もメモリ上のもの）」を、フォルダの項目はメモリ上の構成のまま入れ、キャンバスは開いているもの1つだけ、ほかのキャンバスは知らせに出さない、と解釈した。起動時に保存先を開けなかったときは構成がプロジェクト1つ・キャンバス1つなので結果は同じ。保存データの消去に失敗した後（`failErase`）だけ、空に見えるフォルダが zip に入りうる。知らせに出すべき・フォルダも入れないべき、という判断であれば発注者の確認が要る。
*   **フォルダとファイルのパスのぶつかり**：REQ はキャンバスどうし（番号）とフォルダどうし（合わせる）だけを決めている。フォルダ名 `a.js` とキャンバス名 `a` のように、同じ段でフォルダとファイルのパスが同じになる組（Windows では置けない）は、後から来た方に ` (2)`… を付ける、と決めた（`CanvasZipRules` の手順3・4）。各段ではフォルダが先に並ぶため、ふつうはキャンバスの側に付く。
*   **フォルダの項目**：空のフォルダだけでなく、すべてのフォルダ（とフォルダの zip の包み）を `/` で終わる項目として入れる（展開の結果は同じ。項目の有無の場合分けを持たないため）。
*   **空のプロジェクト**：中身の無いプロジェクトの zip は項目0個（終わりの記録だけ）になる。Windows の「すべて展開」で空のフォルダができる想定（テストプレイで確認されたい）。
*   **UTF-8 の印**：REQ の決定どおり汎用フラグのビット11だけで日本語の名前を示す（Info-ZIP の Unicode Path の追加フィールドは入れない）。Windows 11 のエクスプローラーは解釈する想定だが、テストプレイの2で化けないことを確かめてほしい。
*   **ZIP64 は持たない**：項目数 65535 超・4GB 以上は `ZipArchive` が例外を投げ、「zipで保存できませんでした。」になる（JS は小さいため実用上は起きない想定）。
*   **分類の表が2つ**：開く・インポートの `CanvasFileOperations.#classifyRead`（変えない）と、zip の `CanvasZipRules.classifyStoredCanvas` は言葉と区切りを同じにした別の関数になる。開く・インポートの経路に触れないため1つにまとめなかった（JSDoc で互いを参照する）。
*   **`exportSprite`・`exportPng` の組み立ての置き換え**：zip と「同じ組み立て」を1か所にするため、`CanvasFileOperations` の2か所の式を private static `#toModuleText` の呼び出しに置き換える（振る舞いは変えない。今のテストで確かめる）。
*   **開いているキャンバスの中身の取り方**：`model.getItems()` の図形のインスタンスは処理中の編集で書き換わるため、`CanvasZipExporter` は開いているキャンバスの JS を最初の `await` より前に作る（REQ の「押した後の編集はzipに入らない」を満たすため）。
*   **タスク1の補足**：2107年より後の日時は DOS の日付で表せないため 2107年12月31日 23:59:58 に丸める（RES に規定がなく追加した判断。実用上は起きない）。開発資料への新たな影響はない（2章の更新予定のとおり）。
*   **読んだ範囲**：【関係する範囲】の項目のほか、`js/io/CanvasStorage.js` の `getRecord`・`CanvasRecord`、`js/io/DocumentSerializer.js` の `DeserializeResult`（`shapes` の有無の確認）、`js/main.js` の `CanvasLibrary`・`CanvasFileOperations` の生成と `commands`、`test/edit/CanvasLibrary.treeNodes.test.js` の先頭（偽の保存先の形）、`test/edit/CanvasFileOperations.png.test.js` のテスト名、`test/io/DocumentFileIO.test.js`・`test/core/MenuItemRules.test.js`・`test/palette/CanvasPalette.test.js` の該当箇所を読んだ。RES の書き方の確認のため `_log/res/261211_1028_RES_Interrupt_Canvas_Palette_Per_Project.md` の2〜3章の一部と、import の表を変えない前例として閉じた RES の該当行を検索した。
*   **タスク3の補足**：ファイル名の番号は最後の `.` が先頭でない（位置が1以上）ときだけその前に付け、それ以外は末尾に付ける（`.js` のような名前は `toSpriteModuleFileName` では来ない想定）。番号の探し方は「使われていない最小の番号」のため、`ship`・`ship (2)`・`SHIP` のように並びが `ship`→`SHIP`→`ship (2)` になる組では、先に `SHIP (2).js` が使われ、名前が `ship (2)` のキャンバスは `ship (2) (2).js` になる（仕様どおり。テストで固定）。開発資料への新たな影響はない。
