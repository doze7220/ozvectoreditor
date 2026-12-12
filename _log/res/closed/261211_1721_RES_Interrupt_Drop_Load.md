# RES: 作業計画・作業レポート (Interrupt) : JS・`.ozve.json`・フォルダをドラッグ＆ドロップで読み込む（ウィンドウのどこへ落としても、ファイルは「開く」／`Shift`で「インポート」、画像は下絵、フォルダは構成ごと読み込む。名前のぶつかりの小窓に「残りも同じにする」、読めなかったファイルは読み終えてから1つの小窓で一覧）
* 参照元REQ: `./_log/req/261211_1637_REQ_Interrupt_Drop_Load.md`

## 1. 作業目的
エクスプローラーから JS・`.ozve.json`・画像・フォルダを、ウィンドウのどこへ落としても読み込めるようにする。
*   バラのファイル：ふつうに落とすと「開く（ファイル）」と同じ（開いているキャンバスと同じ場所に新しいキャンバス）、`Shift` を押しながら落とすと「インポート」と同じ（開いているキャンバスへ図形を足す。取り消しはファイルごとに1件）。画像は `Shift` によらず下絵（名前順で先頭の1枚だけ）。バラのファイルが11個以上なら読み込む前に確認する。
*   フォルダ：構成ごと（空のフォルダも）入れる先へ読み込み、入れる先（と各段）に同じ名前のフォルダがあればそこへ合わせる。中の `.js` だけを読む。`Shift` は見ない。確認は出さない。
*   名前がぶつかったら今の［上書き］［リネーム］［キャンセル］の小窓を出し、後にまだ読むキャンバスのファイルがあるときは「残りも同じにする」を出す（✓して答えると残りにも同じ答え。［リネーム］は入力欄を出さず番号を付けた名前）。メニューの「開く（ファイル）」の小窓は今のまま。
*   読み込みの途中で画面のキャンバスを切り替えず、作った・上書きしたキャンバスのうち最後の1つだけを開く（インポートを行ったときは開き直さない）。下絵は表に出ているキャンバスに付く。
*   読み終えてから、知らせることがあれば区分ごとに1つの小窓で出す（フォルダの中はパスで）。
*   ファイルを引いている間、画面の上側の帯に「開く」「インポート（`Shift`）」のどちらになるかを出す。読み込み中・処理中・小窓が開いている間は読み込まない（ブラウザがファイルを開いて画面が切り替わることは無い）。
*   メニューの「開く（ファイル）」「インポート」「下絵を読み込む」・`Ctrl`+`V` の下絵の貼り付け・出力（JS）・出力（PNG）・zipで保存・保存データの消去・自動保存、作業データ・スプライトJSの形式と版、書き出すファイル名の規則、キャンバスの一覧の表示と操作は変えない。

## 2. アーキテクチャ設計

### 最初に決めること1：import の向きの表（`import-rules`）を変えない置き方
*   `tools/check-rules.js` は `PROJECT_ARCHITECTURE.md` の `import-rules` の表で照らし、表は最終タスクでしか変えられない。本計画は**表に収まる形**にする（前例：zip の RES）。
    *   新しい `edit/` のファイル（`CanvasDropRules`・`CanvasDropImporter`）は **`io/`・`core/` を import しない**（`js/edit/ -> js/io/`・`js/edit/ -> js/core/` は「出元だけ」の列挙に入っていないため）。`io/` の働き（ファイル名の見分け・ファイルの読み取り・フォルダの中身の読み取り）と `core/` の画像の判定は、注入（`fileIO`・`readDroppedFolder`・`isImageFile`）と、`CanvasFileOperations` が渡す関数（`readFile`・`importItems`）で使う。JSDoc の型参照 `import('../io/DroppedItemReader.js').DroppedFolder` はフォルダの向き（`edit/ -> io/`）だけで照らされるので使ってよい（前例：`CanvasLibrary` の `import('../io/CanvasStorage.js')`）。
    *   `CanvasDropRules` は `CanvasTreeRules` の `compareNodeNames` を import し、`CanvasDropImporter` は `CanvasDropRules` を import する（`js/edit/ -> js/edit/` は表で自由。資料の「判断の要る向き」の文章に形が増える → 最終タスクで反映）。
    *   新しい `io/DroppedItemReader` は `core/UnderlayTransferRules` の `collectTransferFiles` を import する（`js/io/ -> js/core/` は表で自由）。
    *   新しい `wiring/FileDropWiring` は `core/FileDropRules`・`core/UnderlayTransferRules` を import する（`js/wiring/ -> js/core/` は表で自由）。`io/` の取り出し（`captureDroppedItems`）は `main.js` が関数で注入する（`wiring/ -> io/` は無いため）。
    *   新しい `core/FileDropRules` は `core/ItemListRules` の `isListLocked` を import する（`js/core/ -> js/core/`。規則が別の規則を import する形）。
    *   新しい `palette/` のファイル（`DropReportDialog`・`FileDropBand`）は何も import しない。

### 最初に決めること2：置き場所と役割の分け方
| 置き場所 | 新規／更新 | 持つもの |
|---|---|---|
| `js/core/FileDropRules.js` | 新規 | ドロップを受け付けるか（`acceptsFileDrop`）と、開く／インポートのどちらになるか（`resolveFileDropMode`）。状態を持たない関数。DOM に触れない |
| `js/core/UnderlayTransferRules.js` | 更新 | 画像のファイルの判定 `isImageFile(file)` を export し、`pickFirstImageFile` はそれを使う（画像の判定の1か所） |
| `js/io/DocumentFileIO.js` | 更新 | 名前の見分け2つ：開く・インポートで読む名前か（`isOpenableFileName`。`FILE_EXTENSION_PATTERN` の1か所）、スプライトのJSの名前か（`isSpriteModuleFileName`。`SPRITE_MODULE_EXTENSION` の1か所） |
| `js/io/DroppedItemReader.js` | 新規 | 落とした物の取り出し（`drop` のイベントの中で同期に `webkitGetAsEntry`・`getAsFile`）と、落としたフォルダの中身の読み取り（`readEntries` を空になるまで・`file()`）。DOM の型（instanceof）を使わずプロパティだけを見る |
| `js/edit/CanvasDropRules.js` | 新規 | 読み込みの計画（ファイルの見分け・読む順・パス・下絵にする1枚・一覧の区分のうち読む前に決まるもの）・数の確認の要否・後にキャンバスのファイルがあるか・「残りも同じにする」の答えの当て方・一覧の形。状態を持たない関数 |
| `js/edit/CanvasLibrary.js` | 更新（最小限） | 口を4つ：入れる先の照会 `getCreationParentId`、同じ名前のフォルダを探す／無ければ作る `ensureFolder`、開かずに作る `createCanvasWithoutOpening`、開かずに上書きする `overwriteCanvasInPlace`（開いているキャンバスは今の `overwriteCanvasFromShapes` へ渡す） |
| `js/edit/CanvasDropImporter.js` | 新規 | ドロップの手順（確認 → フォルダを読む → 計画 → フォルダを作る・合わせる → 読む → 名前のぶつかり → 作る・上書きする・インポートする → 最後の1つを開く → 下絵 → 一覧）。DOM に触れない。受理・処理中は持たない |
| `js/edit/CanvasFileOperations.js` | 更新 | 受理・処理中 `#isProcessing`（今の持ち主）。`importDrop(captured, shiftKey)` を足し、手順は注入の `dropImporter` へ任せる。読み取り＋判定（`#classifyRead` の1か所）とインポートの追加（今の `importFile` と同じ経路）を private の1か所にして、`importFile` とドロップが同じ関数を通る |
| `js/palette/CanvasNameConflictDialog.js` | 更新 | 「残りも同じにする」のチェックを出す口 `askWithApplyToRest`（`ask` は今のまま） |
| `js/palette/DropReportDialog.js` | 新規 | 一覧の小窓（区分ごとの見出しと名前の並び・［OK］・`Esc`・開いている間のキーを後ろへ渡さない）と区分の文言 |
| `js/palette/FileDropBand.js` | 新規 | 引いている間の帯の表示・隠すと文言 |
| `js/palette/CanvasPalette.js` | 更新 | 11個以上のときの確認 `confirmDropFiles`（`window.confirm`。今の削除・消去の確認と同じ出し方） |
| `js/wiring/FileDropWiring.js` | 新規 | 受け口：`document` の `dragenter`・`dragover`・`dragleave`・`drop` の購読・`preventDefault`・`dropEffect`・帯の出し入れ（子要素の出入りで点滅しない数え方）・受理の照会・`drop` の中での取り出し → 注入の `onDrop` |
| `js/wiring/UnderlayWiring.js` | 更新 | キャンバスの `dragover`・`drop` の購読を除き、`paste` だけにする（受け口を1か所にする） |
| `js/main.js` | 更新 | 生成と注入（`DropReportDialog`・`CanvasDropImporter`・`FileDropBand`・`FileDropWiring`、`CanvasFileOperations` への `dropImporter`、`UnderlayWiring` の引数） |
| `index.html` | 更新 | 小窓のチェック・一覧の小窓・帯の要素と CSS、`:root` の寸法 |

*   受理・処理中は `CanvasFileOperations` に置く（`getState().busy` の合成の持ち主がここだけのため。前例：zip）。書き足しは受理・処理中の約30行と、読み取り＋判定・インポートの追加を private の1か所へ寄せる分に留め、手順の本体は新しい `CanvasDropImporter` に置く。
*   構成と開いているキャンバスの状態の持ち主は `CanvasLibrary` の1か所のまま。フォルダを合わせる先は `CanvasLibrary.ensureFolder` が構成 `#tree` と `CanvasNameRules.findFolderNameConflict` で決める（構成を外へ書き写さない）。名前のぶつかりは今の `checkNewCanvasName` をそのまま使う。

### 要件1: 受け口と引いている間の表示
**(a) 受け付けるか・どちらになるか（`core/FileDropRules.js`。新規）**
*   `acceptsFileDrop({ fileState, isDialogOpen })` → `boolean`：`!isListLocked(fileState ?? {}) && isDialogOpen !== true`。`fileState` は `CanvasFileOperations.getState()`（合成後。`loading`・`busy` を読む）。`'unavailable'`（`canManage` が偽）でも受け付ける（開くは一覧の小窓へ回し、インポート・下絵は働くため。インポートと同じ受理）。JSDoc：メニューのインポートと同じ `isListLocked` の1か所を使うこと、小窓（`<dialog>`）が開いている間は受け付けないこと、受け付けないときも呼ぶ側はファイルを含むドラッグを `preventDefault` すること、帯を出すかもこの結果で決めること。
*   `resolveFileDropMode(shiftKey)` → `'open'|'import'`：`shiftKey === true` なら `'import'`、それ以外（`undefined` を含む。`shiftKey` を持たないブラウザ）は `'open'`。キーを `Shift` にした理由（Windows の `Ctrl`＝コピー・`Alt`＝ショートカットの作成と紛れない）を JSDoc に書く。
*   先頭の責務定義：ファイルのドラッグ＆ドロップの受け付けと、開く／インポートのどちらになるかの規則を、状態を持たない関数として提供する。DOM に触れない。import は `ItemListRules` の `isListLocked` だけ。使い手は `wiring/FileDropWiring`。

**(b) 受け口（`wiring/FileDropWiring.js`。新規）**
*   コンストラクタ `{ band, getFileState, captureDrop, onDrop }`：`band`＝`{ show(mode), hide() }`（`palette/FileDropBand`）、`getFileState()`＝`CanvasFileOperations.getState()`、`captureDrop(transfer)`＝`io/DroppedItemReader.captureDroppedItems`、`onDrop(captured, shiftKey)`＝`CanvasFileOperations.importDrop`。`band` が無い・関数でない依存は `Error` を投げる。公開メソッドは無い。
*   `document` の `dragenter`・`dragover`・`dragleave`・`drop` を購読する（bubble。ほかにドラッグ＆ドロップを購読する所は無い（`UnderlayWiring` のキャンバスの購読はタスク11で除く））。どの購読も、`hasDraggedFiles(event.dataTransfer)`（`core/UnderlayTransferRules`）が偽なら何もしない（ページの中の文字のドラッグなどを妨げない）。
    *   `dragenter`：`preventDefault()`・`dataTransfer.dropEffect = 'copy'`・入った数 `#depth` を1足す・帯を当て直す。
    *   `dragover`：`preventDefault()`・`dropEffect = 'copy'`（`Shift` を押しても「移動」にしない。元のファイルは動かない・消えない）・帯を当て直す（`Shift` の押し離しで切り替わる）。
    *   `dragleave`：`#depth` を1引く（0 未満にしない）。0 になったら `band.hide()`（ウィンドウの外へ出た・ドラッグをやめた。子要素の出入りは入る方が先に数えられるので点滅しない）。
    *   `drop`：`preventDefault()`・`#depth = 0`・`band.hide()`。受け付けるなら（下）、**`await` を挟まずに** `captureDrop(event.dataTransfer)` で取り出し、`onDrop(取り出した物, event.shiftKey === true)` を呼ぶ（戻り値は待たない）。受け付けないなら何も読まない（知らせも出さない）。
    *   帯を当て直す：`acceptsFileDrop({ fileState: getFileState(), isDialogOpen: document.querySelector('dialog[open]') !== null })` が真なら `band.show(resolveFileDropMode(event.shiftKey))`、偽なら `band.hide()`。
*   `dropEffect` の代入・`querySelector` の例外は考えない（標準の API）。`shiftKey` が無いブラウザでは帯は「開く」のまま切り替わらない。
*   先頭の責務定義：ファイル・フォルダのドラッグ＆ドロップの受け口（`document` の購読・`preventDefault`・`dropEffect`・引いている間の帯の出し入れ）と、受け付けたドロップを注入の取り出し・読み込みへ渡す配線。判定は `core/FileDropRules`・`core/UnderlayTransferRules`、帯の DOM は `palette/FileDropBand`、取り出しは注入（`io/DroppedItemReader`）。保存しない一時的な値（`#depth`）だけを持つ。

**(c) 帯（`palette/FileDropBand.js`。新規。何も import しない）**
*   コンストラクタ `(element)`：`#file-drop-band` とその子 `#file-drop-band-action`・`#file-drop-band-note`。欠けたら `console.warn` して何もしない部品になる。
*   `show(mode)`：`#file-drop-band-action` の `textContent` を、`'import'` なら「離すと今のキャンバスへインポート」、それ以外は「離すと開く（Shift：今のキャンバスへインポート）」。`#file-drop-band-note` は「画像は下絵に、フォルダは構成ごと読み込みます」。`hidden` を外す。`hide()`：`hidden` を付ける。文言の表はこのファイルだけに持つ。
*   `index.html`：`<div id="file-drop-band" class="file-drop-band" hidden>` の中に上の2つの `<div>`（中身は空。JS が書く）。CSS：`position: fixed`、上端はキャンバスの領域の上端から `--file-drop-band-gap`、左右はキャンバスの領域の中央（`left: calc(var(--canvas-area-left) + var(--canvas-area-width) / 2)`・`transform: translateX(-50%)`）、`pointer-events: none`（クリック・ドロップを妨げない）、`z-index: 2000000`（メニューを開いている間の `1000000` より手前。小窓は最上位の層なのでさらに手前）、地 `--color-frame-background`・文字 `--color-text`・枠 `--color-accent`・影 `--color-shadow`、2行目は `--color-text-muted`。`:root` に `--file-drop-band-gap: 8px`。帯の直前の CSS のコメントに、出し入れは `wiring/FileDropWiring`・文言は `palette/FileDropBand` が持つことを書く。

**(d) 下絵の受け口の付け替え（`wiring/UnderlayWiring.js`）**
*   キャンバスの `dragover`・`drop` の購読を除く（ドロップの画像は `CanvasDropImporter` が `loadUnderlay` へ渡す）。`paste` の購読と判定は今のまま。コンストラクタは `{ getMode, loadImage }`（`canvas` を受け取らない。要素が無いときの `console.warn` も除く）。先頭の責務定義・クラス JSDoc を「貼り付け（`paste`）を下絵の読み込みへつなぐ配線。落とした画像は `FileDropWiring` → `CanvasDropImporter` の経路」に直す。import から `hasDraggedFiles` を除く。

### 要件2・3: バラのファイル・フォルダ
**(a) 名前の見分け（`io/DocumentFileIO.js`）**
*   `isOpenableFileName(fileName)`：`FILE_EXTENSION_PATTERN`（`.ozve.json`・`.json`・`.js`。大文字小文字を区別しない）に当たるか。文字列以外は偽。メニューの「開く」「インポート」の `accept`（`index.html`）と同じ範囲である旨と、`toCanvasName` と同じ正規表現の1か所を使う旨を JSDoc に書く。`FILE_EXTENSION_PATTERN` の JSDoc に使い手を足す。
*   `isSpriteModuleFileName(fileName)`：名前の末尾が `SPRITE_MODULE_EXTENSION`（`.js`）か（大文字小文字を区別しない。文字列以外は偽）。使い手はフォルダの中の見分け。
*   どちらもインスタンスメソッド（注入の `fileIO` から呼べる形。`toCanvasName` と同じ）。

**(b) 取り出しと読み取り（`io/DroppedItemReader.js`。新規。import は `core/UnderlayTransferRules` の `collectTransferFiles` だけ）**
*   typedef：
    *   `CapturedDrop`：`{ files: Array<File>, folders: Array<{ name: string, entry: Object }> }`（`files` は落とした物のうちフォルダでないもの、`folders` は落としたフォルダ。`entry` は不透明）。
    *   `DroppedFolder`：`{ name: string, folders: DroppedFolder[], files: Array<{ name: string, file: (File|null) }>, incomplete: boolean }`（並べ替えない。`file` は得られなければ `null`、`incomplete` は中身の一覧を最後まで読めなかったか）。
*   `captureDroppedItems(transfer)` → `CapturedDrop`（同期。例外を投げない。**`drop` のイベントの中で `await` を挟まずに呼ぶこと**。`DataTransferItem` はイベントの後に使えなくなるため）：
    1.  `transfer` がオブジェクトでなければ空。
    2.  `transfer.items` が配列風で1つ以上なら、`items` を順に：オブジェクトで `kind === 'file'` のものだけ。`webkitGetAsEntry` が関数なら呼ぶ（例外は `null`）。結果が `isDirectory === true` で `createReader` が関数なら `folders` へ `{ name: String(entry.name), entry }`。そうでなければ `getAsFile()`（関数でなければ・例外・`null` は飛ばす）を `files` へ。
    3.  `items` が使えなければ `collectTransferFiles(transfer)` を `files` にする（`webkitGetAsEntry` が無いブラウザ・`items` の無い形。フォルダは読まない）。
*   `readDroppedFolder(folder)` → `Promise<DroppedFolder>`（reject しない）：`folder.entry` を読む。
    *   `entry.createReader()` の `readEntries(成功, 失敗)` を、空の配列が返るまで繰り返す（一度にすべてが返るとは限らない）。失敗・例外は `console.warn` して `incomplete = true` にし、そこまでに読めた分で続ける。
    *   中の項目：`isDirectory === true` は同じ読み方で再帰して `folders` へ、`isFile === true` は `file(成功, 失敗)` で `File` を得て `files` へ `{ name: String(entry.name), file }`（失敗・例外は `file: null`）。どちらでもない項目は飛ばす。名前の見分け（`.js` だけ）はしない（規則は `edit/CanvasDropRules`）。
*   先頭の責務定義：ドラッグ＆ドロップで落とした物（ファイル・フォルダ）の取り出しと、落としたフォルダの中身（入れ子のフォルダ・ファイル）の読み取りを担う。DOM の型（instanceof）を使わず、渡されたオブジェクトのプロパティ（`items`・`kind`・`webkitGetAsEntry`・`getAsFile`・`isDirectory`・`isFile`・`createReader`・`readEntries`・`file`・`name`）だけを見る。どのファイルを読むかは決めない。

**(c) 画像の判定（`core/UnderlayTransferRules.js`）**
*   `isImageFile(file)` を export：オブジェクトで `type` が文字列かつ `'image/'` で始まる。`pickFirstImageFile` は `files.find(isImageFile)` 相当に直す（振る舞いは変えない）。先頭のコメントの使い手に `io/DroppedItemReader`（`collectTransferFiles`）・`wiring/FileDropWiring`（`hasDraggedFiles`）・`main.js`（`isImageFile` を `CanvasDropImporter` へ注入）を足す。

**(d) 読み込みの計画（`edit/CanvasDropRules.js`。新規。import は `CanvasTreeRules` の `compareNodeNames` だけ）**
*   `DROP_CONFIRM_FILE_COUNT = 10`（export。唯一の定義箇所）・`needsDropConfirm(looseFileCount)`：整数で `DROP_CONFIRM_FILE_COUNT` を超えるとき真（10個は、まちがえてフォルダの中身を全部落としたときの歯止めで、技術の上での限界ではない旨を JSDoc に書く）。数えるのはバラのファイル（種類によらない）だけで、フォルダの中身は数えない。
*   typedef `DropStep`（読む順の手順1つ）：
    *   `{ kind: 'folder', folderIndex: number, parentFolderIndex: (number|null), name: string, label: string }`（`parentFolderIndex` が `null` は入れる先の直下。`label` は `英雄/武器/` の形）
    *   `{ kind: 'canvas', parentFolderIndex: (number|null), file: File, label: string }`（開く。バラのファイルは `parentFolderIndex: null`）
    *   `{ kind: 'import', file: File, label: string }`（`Shift` のバラのファイル）
*   typedef `DropReport`（一覧の小窓の中身。`palette/DropReportDialog.js` に同じ形の二重定義を置き、互いの JSDoc で「揃えること」）：`{ unreadable: string[], partial: Array<{ label: string, skippedCount: number }>, noShapes: string[], unusedImages: string[], unavailable: string[], saveFailed: string[] }`。`createEmptyDropReport()`・`isDropReportEmpty(report)`（どの配列も空なら真）。
*   `planDropImport({ files, folders, shiftKey, canManage, getFileName, isImageFile, isOpenableFileName, isSpriteModuleFileName })` → `{ steps: DropStep[], underlayFile: (File|null), report: DropReport }`（引数を書き換えない）。名前の比べ方（並び）は `compareNodeNames({ id: '', name })` を使い、同じ名前は元の順（安定な並べ替え）。
    1.  フォルダ（`folders`：`DroppedFolder[]`）を名前順に、各フォルダを次の順でたどる（深さ優先）：
        *   `path` は落としたフォルダの名前から始まる元の名前を `/` でつないだもの。
        *   `canManage` なら `folder` の手順を出す（`folderIndex` は出した順の通し番号）。
        *   `incomplete` なら `report.unreadable` に `path + '/'`。
        *   中のフォルダを名前順にたどり（上にまとめる）、その後に中のファイルを名前順に：`isSpriteModuleFileName(name)` が偽なら数えず一覧にも出さない（画像・`.ozve.json` などを黙って読み飛ばす）。真なら `label = path + '/' + name` で、`canManage` でなければ `report.unavailable`、`file` が `null` なら `report.unreadable`、それ以外は `canvas` の手順（`parentFolderIndex` はそのフォルダ）。
        *   `canManage` でないとき、フォルダの手順は出さない（作れないため）。
    2.  バラのファイルを名前順（`getFileName`）に：`isImageFile(file)` なら、最初の1枚を `underlayFile`、ほかは `report.unusedImages` にファイル名。それ以外で `isOpenableFileName(名前)` なら、`shiftKey === true` は `import` の手順、そうでなく `canManage` でなければ `report.unavailable`、それ以外は `canvas` の手順（`parentFolderIndex: null`）。どれでもなければ `report.unreadable`（読まない種類のファイル）。
    3.  読む順は「フォルダ（名前順）→ バラのファイル（名前順）」。「最後のもの」「名前順で先頭の画像」もこの順で決まる。
*   `hasLaterCanvasStep(steps, index)`：`index` より後に `kind === 'canvas'` の手順があれば真（「残りも同じにする」を出すか。インポートは数えない）。
*   `resolveConflictAnswer(remembered, response)` → `{ action: ('overwrite'|'rename'|'renameWithSuggestion'|'cancel'), remembered: ('overwrite'|'rename'|'cancel'|null) }`：
    *   `remembered` が `null` でなければ（✓して答えた後）小窓を出さずに同じ答え：`'rename'` → `'renameWithSuggestion'`（入力欄を出さず `suggestion` の名前）、ほかはそのまま。`remembered` は変えない。
    *   `remembered` が `null` なら `response`（`{ answer, applyToRest }`。小窓の答え）の `answer` を `action` にする（`'overwrite'|'rename'|'cancel'` 以外・`response` が無いときは `'cancel'`）。`applyToRest === true` ならその `answer` を `remembered` にする（そのファイル自身は今どおり。［リネーム］ならそのファイルは入力欄を出し、2つ目からは出さない）。
*   先頭の責務定義：ドロップの読み込みの計画（ファイルの見分け・読む順・パス・下絵にする1枚・読む前に決まる一覧の区分）と、数の確認の要否・「残りも同じにする」の答えの当て方を、状態を持たない関数として提供する。名前の見分けと画像の判定は引数の関数で受け取り、`io/`・`core/` を知らない。

### 要件4・5: 名前のぶつかりと「残りも同じにする」、1枚ずつ画面に開かない
**(a) `CanvasLibrary` の口（状態の持ち主。書き足しはこの4つだけ。import は増えない）**
*   `getCreationParentId()`（照会。状態を変えない）：`#resolveCreationParentId()` を返す（開く（ファイル）・新規作成と同じ1か所。ドロップの入れる先）。
*   `ensureFolder(parentId, rawName)` → `Promise<string|null>`（reject しない）：
    *   受理：`#canAcceptOperation()` かつ `getContainerKind(#tree, parentId) !== null`。外れれば `null`（状態に触れない）。
    *   名前：`normalizeName(rawName)`、空なら `nextFolderName(#tree, parentId)`。
    *   `findFolderNameConflict({ tree: #tree, parentId, name })` があれば、その識別子を返す（書かない・通知しない。同じ名前のフォルダに合わせる。比べ方は今のフォルダの名前の変更のぶつかりと同じ `toNodeNameKey`）。
    *   無ければ `createFolder` と同じ手順：知らせを消す・`#isBusy = true`・通知 → `#commitTreeOnly(addFolder(#tree, { id: #issueNodeId('folder'), name, parentId }))` → 書けたら `#expandContainers(parentId)` して識別子、書けなければ `null`（`'writeFailed'` は `#commitTreeOnly` が立てる。メモリは元のまま）→ `finally` で `#isBusy = false`・通知。予期しない例外は `console.warn` して `null`。
*   `createCanvasWithoutOpening(parentId, rawName, items)` → `Promise<string|null>`（reject しない）：
    *   受理：`#canAcceptOperation()` かつ `getContainerKind(#tree, parentId) !== null`。外れれば `null`。
    *   名前：`normalizeName(rawName)`、空なら `nextUntitledCanvasName`（`parentId` の属するプロジェクトで数える）。`findCanvasNameConflict`（`parentId` の属するプロジェクト・`toCanvasNameKey`）でぶつかれば、作らず `null`（知らせは立てない。呼ぶ側は先に `checkNewCanvasName` で確かめる。防御）。
    *   知らせを消す・`#isBusy = true`・通知。要約 `{ id: #issueCanvasId(), name, updatedAt: Date.now() }`・記録 `{ id, name, updatedAt, document: DocumentSerializer.serialize(items) }`・`nextTree = moveNode(#tree, id, parentId)` を作り、`await #storage.commitTreeChange({ tree: nextTree, putRecords: [記録] })`（**記録と置き場所を1つのトランザクションで書く**）。
    *   成功したら `#summaries` へ登録・`#tree = nextTree`・`#expandContainers(parentId)` して識別子。失敗は `console.warn`＋`'writeFailed'` で `null`（**書けてからメモリへ入れるので、一覧にも構成にも残らない**）。`finally` で `#isBusy = false`・通知。
    *   **開いているキャンバス・図形一式・履歴・ビュー・自動保存（`#pendingSaveCanvasId`・`#inFlightSave`・`#isSwitching`・`#hasUnsaved`）・`#unplacedCanvasIds` に触れない**。書くのは新しい識別子の記録と構成だけで、開いているキャンバス宛ての書き込みは今の経路（自動保存）だけ。構成は `createFolder` などと同じくメモリの構成全体を書く（開いているキャンバスの置き場所もメモリの値のまま入る）。
*   `overwriteCanvasInPlace(id, items)` → `Promise<boolean>`（reject しない）：
    *   `id === #openCanvasId` なら `return this.overwriteCanvasFromShapes(id, items)`（**開いているキャンバス自身の上書きは今の経路だけ**。確定手順の後に書くので、上書きした中身が自動保存で元に戻らない。履歴はリセットされる）。
    *   受理：`#canAcceptOperation()` かつ `#summaries.has(id)` かつ `!#unplacedCanvasIds.has(id)`（置き場所がまだ書かれていないのは開いているキャンバスだけなので来ない。防御）。外れれば `false`。
    *   知らせを消す・`#isBusy = true`・通知。記録 `{ id, name: 要約の名前, updatedAt: Date.now(), document: serialize(items) }` を `await #storage.putRecord(記録)`。成功したら要約の `updatedAt` を更新して `true`、失敗は `console.warn`＋`'writeFailed'` で `false`。`finally` で `#isBusy = false`・通知。**識別子・名前・置き場所・下絵はそのまま**。開いていないキャンバスの記録だけを書くので、開いているキャンバスの自動保存と取り合わない。
*   クラス JSDoc に「■ ドロップの読み込みの口（`getCreationParentId`・`ensureFolder`・`createCanvasWithoutOpening`・`overwriteCanvasInPlace`。使い手は `CanvasDropImporter`）」を足す（上の決まりと、なぜ順序の保証・保存に失敗した変更の保持を崩さないか：開いているキャンバスの状態に触れず、開いているキャンバス宛ての書き込みは今の経路だけ、`#isBusy` で直列化）。「処理中の直列化」の列挙と `CanvasLibraryState.busy` の説明に、フォルダを探す／作る・開かずに作る・開かずに上書きするを足す。先頭の責務定義は3行以内のまま「開かずに作る・上書きする」を加える。

**(b) ドロップの手順（`edit/CanvasDropImporter.js`。新規。import は `CanvasDropRules` だけ）**
*   コンストラクタの依存（検査しない。`main.js` は必ず渡す。前例 `CanvasZipExporter`）：`canvasLibrary`（`getState`・`getCreationParentId`・`checkNewCanvasName`・`ensureFolder`・`createCanvasWithoutOpening`・`overwriteCanvasInPlace`・`openCanvas` のみ）、`fileIO`（`getFileName`・`toCanvasName`・`isOpenableFileName`・`isSpriteModuleFileName` のみ）、`readDroppedFolder(folder)`（`io/DroppedItemReader`）、`isImageFile(file)`（`core/UnderlayTransferRules`）、`confirmFileCount({ count, isImport })`（`CanvasPalette.confirmDropFiles`）、`askNameConflict({ projectName, canvasName, canApplyToRest })` → `Promise<{ answer, applyToRest }>`（`CanvasNameConflictDialog.askWithApplyToRest`）、`promptCanvasName(initialName)`（`CanvasPalette.promptCanvasName`）、`loadUnderlay(file)`（`UnderlayController.loadImage`）、`showReport(report)` → `Promise`（`DropReportDialog.show`）。
*   `run({ captured, shiftKey, readFile, importItems })` → `Promise<DropReport|null>`：
    *   `captured`：`CapturedDrop`。`readFile(file)` → `Promise<{ kind: 'unreadable'|'empty'|'partial'|'all', skippedCount: number, items: Array }>`（reject しない。`CanvasFileOperations` の読み取り＋判定の1か所）。`importItems(items)` → `{ inserted: boolean, skippedCount: number }`（同期。`CanvasFileOperations` のインポートの追加の1か所）。
    1.  `files`（`captured.files`。配列でなければ空）の数で `needsDropConfirm` なら `confirmFileCount({ count, isImport: shiftKey === true })`（例外は `console.warn` して「いいえ」）。「いいえ」なら何も読まず（フォルダも読まず）一覧も出さずに `null`。
    2.  `captured.folders` を順に `await readDroppedFolder(folder)`（例外・reject は `console.warn` し、`{ name, folders: [], files: [], incomplete: true }` として続ける）。
    3.  `canManage = canvasLibrary.getState().canManage === true`、`targetParentId = canvasLibrary.getCreationParentId()`（落とした時点の入れる先。途中で開いているキャンバスが替わらないので変わらない）。
    4.  `plan = planDropImport({ files, folders, shiftKey, canManage, getFileName: (file) => fileIO.getFileName(file), isImageFile, isOpenableFileName: (name) => fileIO.isOpenableFileName(name), isSpriteModuleFileName: (name) => fileIO.isSpriteModuleFileName(name) })`、`report = plan.report`。
    5.  手順を順に（各手順を `try` で包み、予期しない例外は `console.warn` して、`canvas`・`import` は `report.unreadable` に `label`、`folder` は作れなかったものとして扱い、残りを続ける）。フォルダの手順で得た識別子は `folderIndex` → 識別子の表に、作れなかったものは集合に控える。親は `parentFolderIndex` が `null` なら `targetParentId`、それ以外は表の値。
        *   `folder`：親が作れなかったなら自分も作れなかったものにする。それ以外は `await canvasLibrary.ensureFolder(親, name)`。`null` なら作れなかったもの。
        *   `canvas`：親が作れなかったなら `report.saveFailed` に `label`（中身を読まない）。それ以外は `await readFile(file)`。`'unreadable'` は `report.unreadable`。読めたら候補名 `fileIO.toCanvasName(fileIO.getFileName(file))` で次を繰り返す：
            *   `check = canvasLibrary.checkNewCanvasName(候補)`。ぶつからなければ `await createCanvasWithoutOpening(親, check.name, 読めた items)`。識別子なら作れたもの、`null` なら `report.saveFailed`。終わる。
            *   ぶつかれば、控えた答え（`remembered`）が無いときだけ `await askNameConflict({ projectName: check.projectName, canvasName: check.conflict.name, canApplyToRest: hasLaterCanvasStep(plan.steps, i) })`（例外は `'cancel'`）。`resolveConflictAnswer(remembered, 答え)` で `action` と新しい `remembered` を得る。
            *   `'overwrite'` → `await overwriteCanvasInPlace(check.conflict.id, items)`。真なら作れたもの（識別子は `check.conflict.id`）、偽なら `report.saveFailed`。終わる。
            *   `'renameWithSuggestion'` → 候補を `check.suggestion` にして繰り返す（入力欄を出さない）。
            *   `'rename'` → `promptCanvasName(check.suggestion)`。文字列でなければ（欄のキャンセル）そのファイルを読まずに終わる（一覧に出さない）。文字列ならそれを候補にして繰り返す。
            *   `'cancel'` → そのファイルを読まずに終わる（一覧に出さない）。
            *   作れたもの（作った・上書きした）なら最後のキャンバスの識別子として控え、`'partial'` なら `report.partial` に `{ label, skippedCount }`。`'empty'` は空のキャンバスとして作る（メニューの「開く」と同じ）。
        *   `import`：`await readFile(file)`。`'unreadable'` は `report.unreadable`、`'empty'` は `report.noShapes`（足さない）。それ以外は `importItems(items)`：`inserted` が偽なら `report.unreadable`。真ならインポートを行ったと控え、`readFile` の `skippedCount` と `importItems` の `skippedCount` の合計が1以上なら `report.partial`。取り消しはファイルごとに1件（`importItems` が `insertDocument` を1回呼ぶ）。
    6.  最後の1つを開く：インポートを1つも行っておらず（`inserted` が真のものが無く）、控えた最後のキャンバスがあり、それが `canvasLibrary.getState().openCanvasId` でなければ `await canvasLibrary.openCanvas(識別子)`（今の切り替えの経路。開けなかったときは作ったキャンバスは一覧に残り、開いているキャンバスのまま。理由は今の `issue` が示す。一覧には出さない）。
    7.  下絵：`plan.underlayFile` があれば `loadUnderlay(underlayFile)` を呼ぶ（待たない。表に出ているキャンバスに付く。失敗の知らせは今の知らせ欄の `underlayReadFailed`・`underlaySaveFailed`。同期の例外・reject は `console.warn`）。
    8.  一覧：`isDropReportEmpty(report)` でなければ `await showReport(report)`（例外は `console.warn`）。`report` を返す。
*   クラス JSDoc に手順1〜8と、決まり（1枚ずつ画面に開かない理由・入れる先を最初に1回だけ求める理由・「残りも同じにする」はそのドロップの間だけ覚える・どちらのキャンセルもドロップの残りは続けて一覧にも出さない・ドロップの知らせはこの小窓だけ（パレットの `readFailed`・`partialRead`・`noShapes` は使わない）・下絵の知らせだけは今の知らせ欄・依存の制約）を書く。
*   先頭の責務定義：ドラッグ＆ドロップで落としたファイル・フォルダを読み込む手順（確認 → フォルダを読む → 計画 → フォルダを作る・合わせる → 読む → 名前のぶつかり → 作る・上書きする・インポートする → 最後の1つを開く → 下絵 → 一覧）を担う。DOM に触れない。受理・処理中は持たない（`CanvasFileOperations`）。import は `CanvasDropRules` だけ。

**(c) 受理・処理中（`CanvasFileOperations`）**
*   `importDrop(captured, shiftKey)` → `Promise<boolean>`（reject しない。リスナーの例外を除く）：
    1.  受理：開始時点の `getState()`（合成後）の `loading`・`busy` が偽（インポートと同じ。`'unavailable'` でも受理）。不受理なら何も変えず `false`。
    2.  `#isProcessing = true`・`#notice = null`（次のファイル操作の開始時に消す、と同じ）・通知（処理中は `busy` が真になり、メニューのファイルの項目・パレットの操作が押せない。キャンバスの編集は止めない）。`startCanvasId = 開始時点の openCanvasId`。
    3.  `await this.#dropImporter.run({ captured, shiftKey: shiftKey === true, readFile: (file) => this.#readForDrop(file), importItems: (items) => this.#insertItems(items, startCanvasId) })`。`true`。
    4.  例外・reject は `console.warn` して `false`（知らせ欄は使わない）。
    5.  `finally`：`#isProcessing = false`・通知。
*   private の1か所へ寄せる（振る舞いは変えない。今のテストがそのまま通ること）：
    *   `#readResult(file)`：`readText` → `FileContentReader.deserializeFromText`。例外は `console.warn('CanvasFileOperations: ファイルを読み取れませんでした', …)` して `null`。`#runReadOperation` はこれを呼ぶ。
    *   `#readForDrop(file)`：`#readResult` → `#classifyRead` → `{ kind, skippedCount, items }`（`'unreadable'` は `items: []`）。型は JSDoc の型参照 `import('./CanvasDropImporter.js').DropReadOutcome`（typedef は `CanvasDropImporter.js` だけに書き、ここに同じ形を二重に定義しない）。
    *   `#insertItems(items, startCanvasId)` → `{ inserted, skippedCount }`（型は JSDoc の型参照 `import('./CanvasDropImporter.js').DropInsertOutcome`。二重に定義しない）：今の `importFile` の手順3〜5（キャンバスの同一性の確認（`canvasLibrary.getState()` の値で。合成後の `busy` を使わない）・`prepareInsert()`・`insertDocument(DocumentSerializer.serialize(items), 0, 0)`・結果の確かめ。`console.warn` の文言も今のまま）。`skippedCount` は `insertDocument` の `skipped` の数。`importFile` はこれを呼び、`inserted` が偽なら `readFailed`、真なら `result.skipped.length + skippedCount` が1以上で `partialRead`（今のまま）。同一性の確認から追加までは `await` を挟まない。
*   コンストラクタの注入に任意の `dropImporter`（検査しない。`main.js` は必ず渡す）を足す。クラス JSDoc に「■ ドロップの読み込み（`importDrop`）」を足し、受理条件の表・処理中・失敗で止めない・依存の制約の各項にドロップを加える。先頭の責務定義（3行以内のまま）に「ドロップの読み込みの受理・処理中（手順は注入の `CanvasDropImporter`）」を足す。import は増やさない。

**(d) 名前がぶつかったときの小窓（`palette/CanvasNameConflictDialog.js`・`index.html`）**
*   `askWithApplyToRest({ projectName, canvasName, canApplyToRest })` → `Promise<{ answer: CanvasNameConflictAnswer, applyToRest: boolean }>`（reject しない）：開くときチェック `#canvas-conflict-apply-rest` を外し（初めは✓なし）、その `<label id="canvas-conflict-apply-rest-label">` を `canApplyToRest === true` のときだけ出す（`hidden` を外す）。答えたとき `applyToRest` は「出していて✓が付いている」とき真。配線していない・開いているときは直ちに `{ answer: 'cancel', applyToRest: false }`。
*   `ask(options)` は `askWithApplyToRest({ ...options, canApplyToRest: false })` の `answer` を返す（メニューの「開く（ファイル）」の小窓には出さない。今のまま）。
*   要素が欠けたとき（チェック・その `label` を含む）は今どおり `console.warn` して配線しない。キーの扱い（capture の `keydown`）・`cancel` イベント・初めのフォーカス（［キャンセル］）は今のまま（チェックの上の `Space` は標準の動作で切り替わる）。
*   `index.html`：メッセージの `<p>` とボタンの間に `<label id="canvas-conflict-apply-rest-label" class="canvas-conflict-apply-rest" hidden><input type="checkbox" id="canvas-conflict-apply-rest">残りも同じにする</label>`。CSS `.canvas-conflict-apply-rest`（`display: flex`・`align-items: center`・`gap`・`margin`・`font-size: 13px`）と `[hidden]` の非表示。直前の HTML のコメントに、ドロップの読み込みでも使うこと・「残りも同じにする」は後にまだ読むキャンバスのファイルがあるときだけ出すことを足す。先頭の責務定義とクラス JSDoc を直す。

### 要件6: 一覧の小窓・数の確認
**(a) 一覧の小窓（`palette/DropReportDialog.js`。新規。何も import しない）**
*   `show(report)` → `Promise<void>`（reject しない）：`#drop-report-body` を作り直し（`replaceChildren`）、区分の表の順に、空でない区分ごとに見出し（`<div class="drop-report-section-title">`）と名前の並び（`<ul class="drop-report-list">` の `<li>`。名前は `textContent` のみ）を入れ、`showModal()`・［OK］へフォーカス。［OK］・`Esc`・`cancel` イベント（`preventDefault`）で閉じて解決する。配線していない・開いているときは直ちに解決。
*   区分の表（この順。文言はこのファイルだけに持つ）：
    *   `unreadable`：「読めなかったファイル（本アプリで出力したJS（.js）・作業ファイル（.ozve.json）か確認してください）」
    *   `partial`：「一部の図形を読めなかったファイル」（各行は `名前（n個）`）
    *   `noShapes`：「追加できる図形がなかったファイル」
    *   `unusedImages`：「使わなかった画像（下絵は1キャンバスに1枚です）」
    *   `unavailable`：「ブラウザに保存できないため開けなかったファイル」
    *   `saveFailed`：「保存できなかったファイル」
*   小窓の見出しは「読み込みの結果」。キーの扱いは `CanvasNameConflictDialog` と同じ（`document` の capture の `keydown`：開いていない→何もしない／`Alt`→何もしない／ほかは `stopPropagation()`／変換中でない `Escape` は `preventDefault()` して閉じる。`Enter` は標準の動作）。モーダル（`showModal()`）。
*   typedef `DropReport` の二重定義（`edit/CanvasDropRules.js` と揃える）。要素（`#drop-report-dialog`・`#drop-report-body`・`#drop-report-ok`）が欠けたら `console.warn` して配線しない。
*   `index.html`：`#canvas-conflict-dialog` の後に `<dialog id="drop-report-dialog" class="drop-report-dialog" aria-labelledby="drop-report-title">`（見出し `#drop-report-title`・中身 `#drop-report-body`（空。JS が書く）・ボタンの帯 `.drop-report-buttons` の［OK］`#drop-report-ok`）。CSS は名前がぶつかったときの小窓と同じ配色・形（地 `--color-frame-background`・枠 `--color-divider`・影 `--color-shadow`・覆い `--color-modal-backdrop`・見出しの地 `--color-panel-header-background`）。寸法は `:root` に `--drop-report-dialog-width: 380px`・`--drop-report-body-max-height: 50vh`（中身は `max-height` と `overflow-y: auto` でスクロール）。名前は `overflow-wrap: anywhere`。直前の HTML のコメントに、開閉・文言は `palette/DropReportDialog`、中身の区分は `edit/CanvasDropRules` の `DropReport` であることを書く。

**(b) 数の確認（`palette/CanvasPalette.js`）**
*   `confirmDropFiles({ count, isImport })` → `boolean`：`window.confirm`（今のキャンバスの削除・保存データの消去の確認と同じ出し方）。文面は `isImport === true` なら「n個のファイルを今のキャンバスへインポートします。よろしいですか？」、それ以外は「n個のファイルを開きます。よろしいですか？」（n は `count`）。配線の有無によらず動く。クラス JSDoc の「■ 操作」に1項足す。

### 要件7: 変えないこと（確認）
*   メニューの「開く（ファイル）」（`openFile`。小窓は `ask` のまま「残りも同じにする」を出さない）・「インポート」（`importFile`。private の1か所へ寄せるだけで判定・通知・経路は同じ）・「下絵を読み込む」・`Ctrl`+`V` の下絵の貼り付け（`UnderlayWiring` の `paste` は今のまま）・出力（JS）・出力（PNG）・zipで保存・保存データの消去・自動保存、作業データ・スプライトJSの形式と版（`DocumentSerializer`・`SpriteSerializer`・`CodeExporter`・`DrawElementReader`・`FileContentReader` の中身は変えない）、`CanvasStorage`・`UnderlayStorage` のデータベースの版、書き出すファイル名の規則、キャンバスの一覧の表示と操作は変えない。
*   `CanvasLibrary` の「非同期保存と切り替えの順序の保証」「保存に失敗した変更の保持」「処理中の直列化」：新しい口は開いているキャンバスの状態（図形一式・`#pendingSaveCanvasId`・`#inFlightSave`・`#isSwitching`・`#hasUnsaved`）に触れず、開いているキャンバス自身の上書きは今の `overwriteCanvasFromShapes` を通し、最後の1つを開くのは今の `openCanvas` を通す。どれも `#isBusy` で直列化する。
*   ブラウザの確かめ：`webkitGetAsEntry` が無い・`readEntries` が働かない・`shiftKey` を持たないブラウザでは、フォルダを読まない（`incomplete` として一覧に出るか、ファイルとして読めないファイルに出る）・帯が切り替わらないだけで、バラのファイルの読み込みは働く（例外でアプリを止めない）。

### タスクの分け方（各タスクの終わりで `node --test` が `fail 0`、`node tools/check-rules.js` が終了コード0、画面が起動時にエラーにならない）
*   下から積む：`core/` の規則（タスク1）→ `io/` の名前の見分け（タスク2）→ `io/` の取り出しと読み取り（タスク3）→ `edit/` の計画の規則（タスク4）→ `CanvasLibrary` の口（タスク5）→ ドロップの手順（タスク6）→ 受理・処理中（タスク7）→ 名前のぶつかりの小窓（タスク8）→ 一覧の小窓と数の確認（タスク9）→ 帯と受け口（タスク10）→ つなぐ所と下絵の受け口の付け替え（タスク11）→ 開発資料（タスク12）。
*   画面から使えるのはタスク11から（それまでは新しい口が呼ばれないだけで、今の動きは変わらない。タスク8の小窓の変更は `ask` の振る舞いを変えない）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`（受け付け・開く／インポートの規則、画像の判定）、`./js/io/`（名前の見分け・落とした物の取り出しとフォルダの中身の読み取り）、`./js/edit/`（計画の規則・ドロップの手順・`CanvasLibrary` の口・受理と処理中）、`./js/palette/`（小窓・帯・確認）、`./js/wiring/`（受け口・下絵の受け口の付け替え）、`./js/main.js`・`./index.html`（つなぐ所・要素と CSS）、`./test/`（テスト）
*   **関連する論理クラス**:
    *   `FileDropRules`（新規：`acceptsFileDrop`・`resolveFileDropMode`）
    *   `UnderlayTransferRules`（更新：`isImageFile`）
    *   `DocumentFileIO`（更新：`isOpenableFileName`・`isSpriteModuleFileName`）
    *   `DroppedItemReader`（新規：`captureDroppedItems`・`readDroppedFolder`）
    *   `CanvasDropRules`（新規：`planDropImport`・`needsDropConfirm`・`hasLaterCanvasStep`・`resolveConflictAnswer`・`createEmptyDropReport`・`isDropReportEmpty`）
    *   `CanvasLibrary`（更新：`getCreationParentId`・`ensureFolder`・`createCanvasWithoutOpening`・`overwriteCanvasInPlace`）
    *   `CanvasDropImporter`（新規：`run`）
    *   `CanvasFileOperations`（更新：`importDrop`・`#readResult`・`#readForDrop`・`#insertItems`・注入 `dropImporter`）
    *   `CanvasNameConflictDialog`（更新：`askWithApplyToRest`）
    *   `DropReportDialog`（新規：`show`）
    *   `FileDropBand`（新規：`show`・`hide`）
    *   `CanvasPalette`（更新：`confirmDropFiles`）
    *   `FileDropWiring`（新規）
    *   `UnderlayWiring`（更新：ドロップの購読を除く）
    *   `main.js`（更新：生成と注入）

### 参照する責務
以後のタスク実行チャットは、この項目のみを責務情報源とする。
*   **憲法**：`.js` の先頭に単一の責務の JSDoc（3行以内）。編集で責務を逸脱しない（合わない機能は別ファイル）。クラス・関数・メソッド・データ構造に JSDoc（引数・戻り値）。ファイルをまたぐ決まりは守る側の JSDoc、複数ファイルに書き足す手順は一覧・表を持つファイルのコメントに書く（開発資料に書かない）。変更対象として明示されたファイル以外は変えない。外部ライブラリ・ビルドツール・`package.json`・グローバル変数を足さない。
*   **層の地図（開発資料1章）**：
    *   `core/`：横断的な処理・状態を持たない規則の関数・DOM の購読を含む小さな部品など。`core/` は `io/` を import しない。規則どうしの import は、使われる側が使う側を import しない一方向。
    *   `io/`：作業データ形式の変換・保存先の読み書き・ファイルの読み書き（読み取り・ダウンロード）のみ（本計画で「落とした物の取り出しとフォルダの中身の読み取り」を加える → 最終タスクで資料へ）。
    *   `edit/`：`io/`・`core/` の機能を組み合わせる手順。DOM・操作モードを知らず、状態を持つ依存は注入で受け取る（実体は `main.js` が与える）。`core/` から使うのは規則のファイルだけ（`edit/ -> core/` は出元だけの列挙に限る）。
    *   `palette/`：自己完結する UI 部品（DOM 操作専任）。受け取るのは注入された値とコールバックのみ。**何も import しない**。
    *   `wiring/`：DOM の取得・購読の登録・同期の配線。判定・計算の規則は持たず、`core/` の規則と部品・`palette/` の UI 部品・`edit/` の照会・注入された関数へ渡すだけ。保存しない一時的な値は持ってよい（前例 `ItemListWiring`）。
*   **import してよい向き（表の該当行。本計画では表を変えない）**：`js/main.js -> js/edit/ js/io/ js/core/ js/palette/ js/wiring/`、`js/edit/ -> js/edit/`、`js/edit/ -> js/io/`（出元だけ：`CanvasFileOperations ShapeExtentReader CanvasLibrary ClipboardController ShapeInserter SnapshotAdapter`。**新しい `CanvasDropRules`・`CanvasDropImporter` は `io/` を import しない**）、`js/edit/ -> js/core/`（出元だけの列挙。**新しい2つは `core/` を import しない**）、`js/io/ -> js/io/ js/core/`、`js/core/ -> js/core/`、`js/wiring/ -> js/core/ js/edit/ js/palette/`、`js/palette/ -> なし`、`test/ -> js/ node:`。JSDoc の型参照はフォルダの向きだけで照らされる。
*   **責務の持ち主（開発資料2章の該当行）**：
    *   キャンバスの一覧の木（親子・並び・落とし先など）の規則 → `js/edit/CanvasTreeRules.js` だけ（構成の状態と、開いているプロジェクトの求め方は `js/edit/CanvasLibrary.js` だけが持つ）。読む順の比べ方は `compareNodeNames` を使い、構成は `CanvasLibrary` の口で変える。
    *   キャンバス・プロジェクト・フォルダの名前の正規化と同じ名前の判定・新しい名前の付け方 → `js/edit/CanvasNameRules.js` だけ（書き出すファイル名が同じになるかの比べ方の元は `js/io/DocumentFileIO.js` の `toCanvasNameKey`）。フォルダを合わせる比べ方は `findFolderNameConflict`、キャンバスの名前のぶつかりは `checkNewCanvasName`（`CanvasLibrary`）を使い、ほかに持たない。
    *   作業データの形式とその版 → `js/io/DocumentSerializer.js` だけ。スプライトデータ形式の識別子とその版 → `js/io/SpriteSerializer.js` だけ（本計画では変えない）。
    *   履歴の積み方 → `js/core/HistoryManager.js` の `beginEdit`・`commitEdit` だけ（インポートは今の `ShapeInserter.insertDocument` の経路のまま。ファイルごとに1件）。
    *   下絵の状態とその保存先への読み書きの手順 → `js/edit/UnderlayController.js` だけ（ドロップの画像は `loadImage` を呼ぶだけ）。
    *   画面の配置の値（領域の寸法・幅・高さ） → `index.html` の `:root`・`body` のカスタムプロパティだけ。画面の配色 → `index.html` の配色の定義だけ（帯・小窓は既にある色の名前を `var()` で使い、値を直接書かない）。
    *   再描画・UI 同期のきっかけ → `js/main.js` の `renderCurrentState` と各 `sync*` 関数など（本計画では変えない。パレットの表示は今の `canvasFileOperations.onChange` の経路。例外：`js/wiring/` の配線のうち表示を同期するものは担当の表示を同期する購読を持つ＝帯）。
*   **ファイルの責務（先頭の責務定義の要旨）**：
    *   `UnderlayTransferRules`（`core/`）：DataTransfer の形のオブジェクトから下絵にする画像のファイルを選ぶ規則。DOM の型を使わずプロパティだけを見る。import なし。
    *   `MenuItemRules`（`core/`）・`ItemListRules`（`core/`）：`isListLocked({ loading, busy })` は `loading`・`busy` のどちらかが真なら真（メニューのインポート・出力の押せる条件。本計画では変えない）。
    *   `DocumentFileIO`（`io/`）：ファイルの読み取り・ダウンロード、ファイル名（拡張子・MIMEタイプ）とキャンバス名の変換。中身は解釈しない。状態を持たない。例外・reject は捕捉しない。拡張子の正規表現 `FILE_EXTENSION_PATTERN`・`SPRITE_MODULE_EXTENSION` はここだけ。
    *   `FileContentReader`（`io/`）：開く・インポートで選ばれたファイルのテキストを判別して作業データを読む入口（本計画では変えない）。
    *   `CanvasStorage`（`io/`）：IndexedDB の読み書き。トランザクションは呼び出し時点で同期的に作られ、生成順に実行される。`commitTreeChange({ tree, putRecords, deleteRecordIds })` は記録と構成を1つのトランザクションで書く。`putRecord(record)`。記録の形 `CanvasRecord { id, name, updatedAt, document }`（本計画では変えない）。
    *   `CanvasLibrary`（`edit/`）：キャンバス一覧の管理と構成の状態とその操作。DOM に触れない。import は `DocumentSerializer`・`DocumentFileIO`（`toCanvasNameKey`）・`CanvasNameRules`・`CanvasTreeRules` のみ（本計画でも増えない）。判定・計算は規則の関数に置き、本クラスは手順だけを持つ。クラス JSDoc の「非同期保存と切り替えの順序の保証」「保存に失敗した変更の保持」「`#isSwitching`」「処理中の直列化」「公開メソッドの Promise（reject しない）」を守る。2168行あるため書き足しは口4つだけにする。
    *   `CanvasFileOperations`（`edit/`）：開く・インポート・出力の手順と、パレットの表示同期用の状態（`CanvasLibrary` の状態＋`busy`・`fileNotice` の合成）。DOM に触れない。import は `DocumentSerializer`・`SpriteSerializer`・`CodeExporter`・`FileContentReader` のみ（増やさない）。公開の非同期メソッドは reject しない（リスナーの例外を除く）。読み込みの判定の表は `#classifyRead` の1か所。
    *   `UnderlayController`（`edit/`）：下絵の状態の持ち主。`loadImage(blob)` は reject せず、開いているキャンバスが無ければ `false`。読み込みの始めに知らせを消し（`reportNotice(null)`）、失敗は `underlayReadFailed`（本計画では変えない）。開いているキャンバスの切り替えは `canvasLibrary.onChange` → `handleCanvasLibraryChange` で同期に追う。
    *   `CanvasNameConflictDialog`（`palette/`）：名前がぶつかったときの小窓の開閉・文言・答えの返しと、開いている間のキーを後ろへ渡さないこと（capture の `keydown`）。名前の判定・上書き・リネームの処理は持たない。
    *   `CanvasPalette`（`palette/`）：キャンバスパレットの DOM 操作。文言の対応表はこのファイルにのみ持つ。確認は `window.confirm`、リネームの欄は `window.prompt`（`promptCanvasName`）。
    *   `UnderlayWiring`（`wiring/`）：今はキャンバスの `dragover`・`drop` と `paste` を下絵の読み込みへつなぐ（本計画で `paste` だけにする）。判定は `UnderlayToolRules`・`UnderlayTransferRules`・`FocusKeyYieldRules`。
    *   `main.js`：生成・注入コールバック・表示の同期・イベントの配線のみ。
    *   新規の5つ＋2つは、上の「最初に決めること2」の表と各要件の「先頭の責務定義」のとおり。
*   **テストの約束（開発資料3章）**：`node:test`・`node:assert/strict` だけ。命名 `<対象>[.<観点>].test.js`、置き場は `js/` の構成に合わせる。先頭に単一責務の JSDoc、補助関数にも JSDoc。公開 API だけを通す（テストのために `export` を足さない・private を公開しない）。注入される依存は素のオブジェクトの偽物。`console.warn` の抑止は `t.mock.method(console, 'warn', () => {})`。`globalThis`・`window` に代入しない（例外は資料の6ファイル。うち `test/palette/CanvasPalette.test.js` は `installGlobal('window', …)` を使ってよい）。`js/wiring/` と DOM に依存する palette の小窓・帯（`CanvasNameConflictDialog`・`DropReportDialog`・`FileDropBand`）にはテストを置かず、テストプレイで確かめる。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章の層の地図の `io/` の文言（案）：「…とファイルの読み書き（読み取り（画像のデコードを含む）・ダウンロード）と、ドラッグ＆ドロップで落とした物（ファイル・フォルダ）の取り出しと中身の読み取りと、複数のファイルをまとめる zip のバイト列の組み立てのみ」。
*   1章「表で照らせない、判断の要る向き」の `edit/` 内の import の行に、ドロップの手順 `CanvasDropImporter` がドロップの計画の規則 `CanvasDropRules` を、`CanvasDropRules` が木の規則 `CanvasTreeRules` を import する形を足す。
*   2章「責務の持ち主」に足す（案）：
    *   「ファイル・フォルダのドラッグ＆ドロップの受け口（`document` の `dragenter`・`dragover`・`dragleave`・`drop` の購読と `preventDefault`・`dropEffect`） → `js/wiring/FileDropWiring.js` だけ（下絵の貼り付け `paste` は `js/wiring/UnderlayWiring.js`）」
    *   「落とした物の見分けと読む順（開く・インポート・下絵・読まない・フォルダの中の `.js` だけ） → `js/edit/CanvasDropRules.js` の `planDropImport` だけ（名前の見分けは `js/io/DocumentFileIO.js`、画像の判定は `js/core/UnderlayTransferRules.js` の `isImageFile`）」
*   import の向きの表（`import-rules`）：変えない（本計画は表に収まる形）。

## 3. タスクリスト
※ 全タスク共通：各タスクの JSDoc・コメントで、後のタスクで作るファイル・口の名前（使い手・依存の出元・二重定義の相手・規則の持ち主など）を RES の2章のとおりに先に書くのはフライングではない（diff 監査はこれを指摘しない）。ただしその口を呼ぶコード・import は、作るタスクまで書かない。

*   [x] タスク1: 受け付け・開く／インポートの規則と画像の判定（`core/FileDropRules.js` 新規・`UnderlayTransferRules.isImageFile`）
    *   **監査** : あり（新しい規則。受け付けの条件をメニューと揃える）
    *   **対象ファイル** :
        *   `./js/core/FileDropRules.js` :（新規）
        *   `./js/core/UnderlayTransferRules.js` :（更新）
        *   `./test/core/FileDropRules.test.js` :（新規）
        *   `./test/core/UnderlayTransferRules.test.js` :（更新）
    *   **作業内容** :
        *   2章 要件1 (a) のとおり `acceptsFileDrop`・`resolveFileDropMode` を export する（import は `./ItemListRules.js` の `isListLocked` だけ）。先頭の責務定義と各関数の JSDoc（受け付けない場合・`'unavailable'` でも受け付ける理由・呼ぶ側は受け付けないときも `preventDefault` すること・帯もこの結果で出すこと・`Shift` にした理由）を書く。
        *   2章 要件2・3 (c) のとおり `isImageFile` を export し、`pickFirstImageFile` を `isImageFile` で判定する形に直す（振る舞いは変えない）。先頭のコメントの使い手を直す（使い手の `io/DroppedItemReader`・`wiring/FileDropWiring`・`main.js` の注入は後のタスク（3・10・11）で作るが、名前を先に書く。RES の2章のとおりで、フライングではない）。
        *   テスト：`acceptsFileDrop`（`loading`・`busy`・小窓が開いている → 偽、どれも無い → 真、`canManage: false` でも真、`fileState` が無い（`undefined`・`null`）→ 真（`loading`・`busy` が無いものとして扱う。`isDialogOpen` が偽のとき）、`isDialogOpen` が `true` 以外の値（`undefined`・`1`・`'true'`）→ 真（小窓は開いていないものとして扱う。`fileState` の `loading`・`busy` が偽のとき））。`resolveFileDropMode`（`true` → `'import'`、`false`・`undefined`・`1` → `'open'`）。`isImageFile`（`image/png` → 真、`text/javascript`・`''`・`type` が無い・`null` → 偽）と、`pickFirstImageFile` の今のテストがそのまま通ること。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク1を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク2: 開く・インポートで読む名前とスプライトのJSの名前の見分け（`DocumentFileIO`）
    *   **監査** : あり（判定の口2つの追加。既にある正規表現・定数の1か所を使うことの確認）
    *   **対象ファイル** :
        *   `./js/io/DocumentFileIO.js` :（更新）
        *   `./test/io/DocumentFileIO.test.js` :（更新）
    *   **作業内容** :
        *   2章 要件2・3 (a) のとおり `isOpenableFileName`・`isSpriteModuleFileName` を足す。`FILE_EXTENSION_PATTERN` の JSDoc に使い手（`toCanvasName`・`isOpenableFileName`）を足し、クラス JSDoc に「開く・インポート・ドロップで読む名前の見分け」を加える。ほかのメソッドは変えない。
        *   テスト：`isOpenableFileName`（`a.js`・`A.JS`・`a.json`・`a.ozve.json`・`a.OZVE.JSON` → 真、`a.txt`・`a.png`・`a.js.txt`・`ajs`・`''`・文字列以外 → 偽）。`isSpriteModuleFileName`（`a.js`・`a.JS`・`a.json.js` → 真、`a.json`・`a.ozve.json`・`a.png`・`''`・文字列以外 → 偽）。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク2を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク3: 落とした物の取り出しとフォルダの中身の読み取り（`io/DroppedItemReader.js` 新規）
    *   **監査** : あり（新しい仕組み。イベントの間しか使えない API と非同期の読み取り）
    *   **対象ファイル** :
        *   `./js/io/DroppedItemReader.js` :（新規）
        *   `./test/io/DroppedItemReader.test.js` :（新規）
    *   **作業内容** :
        *   2章 要件2・3 (b) のとおり、`captureDroppedItems(transfer)`・`readDroppedFolder(folder)` と typedef `CapturedDrop`・`DroppedFolder` を書く。import は `../core/UnderlayTransferRules.js` の `collectTransferFiles` だけ。コールバックの API（`readEntries`・`file`）は `Promise` に包むモジュール内の関数（export しない）にする。
        *   先頭の責務定義と JSDoc に、`captureDroppedItems` は `drop` のイベントの中で `await` を挟まずに呼ぶこと（理由）、`readEntries` を空になるまで繰り返す理由、失敗の扱い（`incomplete`・`file: null`）、どのファイルを読むかは決めないこと（規則は `edit/CanvasDropRules`。タスク4で作るが、名前を先に書く）、DOM の型を使わないこと（テストで偽物を渡すため）を書く。
        *   テスト（偽の `items`・entry は素のオブジェクト。`readEntries` は呼ばれるたびに次の束を返す）：フォルダとファイルを混ぜた `items` の取り出し（フォルダは `folders`、ファイルは `getAsFile` の結果、`kind` が `'string'` の項目は飛ばす、`webkitGetAsEntry` が無い・例外・`null` のときは `getAsFile`）、`items` が無ければ `files`（`collectTransferFiles`）、オブジェクトでなければ空。`readDroppedFolder`：束が2回に分かれて返る（3回目に空）中身を全部読む・入れ子のフォルダ・空のフォルダ（`folders`・`files` が空）・`file()` の失敗は `file: null`・`readEntries` の失敗は `incomplete: true` でそれまでの分を残し reject しない（`console.warn` を抑止）・`isFile`・`isDirectory` のどちらでもない項目は飛ばす・名前で絞らない（画像・`.json` も `files` に入る）。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク3を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク4: ドロップの読み込みの計画の規則（`edit/CanvasDropRules.js` 新規）
    *   **監査** : あり（新しい規則。見分け・読む順・パス・答えの当て方）
    *   **対象ファイル** :
        *   `./js/edit/CanvasDropRules.js` :（新規）
        *   `./test/edit/CanvasDropRules.test.js` :（新規）
    *   **作業内容** :
        *   2章 要件2・3 (d) のとおり、`DROP_CONFIRM_FILE_COUNT`・`needsDropConfirm`・`planDropImport`・`hasLaterCanvasStep`・`resolveConflictAnswer`・`createEmptyDropReport`・`isDropReportEmpty` と typedef `DropStep`・`DropReport`・`DropPlan` を書く。import は `./CanvasTreeRules.js` の `compareNodeNames` だけ。フォルダの型は `import('../io/DroppedItemReader.js').DroppedFolder` の JSDoc の型参照で書く（実行時の import はしない）。引数を書き換えない。
        *   先頭の責務定義と各関数の JSDoc に、読む順（フォルダ → バラのファイル、各段で中のフォルダが上・名前順）・パスの形（`英雄/武器/sword.js`・フォルダは末尾 `/`）・見分けの順（画像 → 開ける名前 → それ以外）・`canManage` が偽のときの扱い・名前の見分けと画像の判定は引数で受け取ること・`DropReport` は `palette/DropReportDialog.js` と二重定義（揃える。`DropReportDialog.js` はタスク9で作るが、名前を先に書く）・確認の数え方（バラのファイルだけ。10個は歯止め）・「残りも同じにする」の当て方（そのファイル自身は今どおり、［リネーム］は2つ目から `suggestion`）を書く。
        *   テスト（ファイルは `{ name, type }` の素のオブジェクト、見分けの関数は実物の `DocumentFileIO` の `isOpenableFileName`・`isSpriteModuleFileName` と実物の `isImageFile` を渡す）：`needsDropConfirm`（10 → 偽、11 → 真、整数でない → 偽）。`planDropImport`：JS 2つ・画像2枚・テキスト1つ（名前順の先の画像が `underlayFile`、もう1枚が `unusedImages`、テキストが `unreadable`、JS が名前順の `canvas` の手順）・`Shift` で `import` の手順になり画像は `Shift` によらず下絵・`.ozve.json`・大文字の拡張子・フォルダ2つ（名前順）の中の入れ子（中のフォルダが上、`folderIndex`・`parentFolderIndex`・`label` のパス）・フォルダの中の画像・`.ozve.json` は手順にも一覧にも出ない・空のフォルダも `folder` の手順・`file: null` の JS は `unreadable`・`incomplete` のフォルダは `unreadable` に `…/`・フォルダ → バラのファイルの順・`canManage: false` でバラの JS とフォルダの JS は `unavailable`（フォルダの手順は出ない）、`Shift` のバラの JS は `import` のまま・名前の数え順（「a 2」が「a 10」より前）・引数を書き換えない。`hasLaterCanvasStep`（後に `canvas` がある／`import` だけ・最後）。`resolveConflictAnswer`（覚えが無い：答えがそのまま `action`、✓なしは覚えない、✓ありは覚える、［リネーム］＋✓は `action: 'rename'`・覚えは `'rename'`、不正な答え・`null` は `'cancel'`／覚えがある：`'rename'` → `'renameWithSuggestion'`、`'overwrite'`・`'cancel'` はそのまま、覚えは変わらない）。`isDropReportEmpty`。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク4を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク5: `CanvasLibrary` のドロップの読み込みの口（入れる先・フォルダを探す／作る・開かずに作る・開かずに上書きする）
    *   **監査** : あり（状態の持ち主への口の追加。順序の保証・保存に失敗した変更の保持を崩さないことの確認）
    *   **対象ファイル** :
        *   `./js/edit/CanvasLibrary.js` :（更新）
        *   `./test/edit/CanvasLibrary.drop.test.js` :（新規）
    *   **作業内容** :
        *   2章 要件4・5 (a) のとおり、公開メソッド `getCreationParentId()`・`ensureFolder(parentId, rawName)`・`createCanvasWithoutOpening(parentId, rawName, items)`・`overwriteCanvasInPlace(id, items)` を足す。import は増やさない（使う規則の関数は import 済み）。ほかのメソッド・private の状態は変えない。
        *   各メソッドの JSDoc に、受理条件・戻り値・`null`／`false` になる場合・書き込みの形（1つのトランザクション・書けてからメモリへ）・開いているキャンバスの状態に触れないこと（開いているキャンバスの上書きは `overwriteCanvasFromShapes` へ渡すこと）・`#isBusy` で直列化すること・置き場所を開くことを書く。クラス JSDoc に「■ ドロップの読み込みの口」を足し（使い手の `CanvasDropImporter` は後のタスク6で作るが、名前を先に書く。RES の2章のとおりで、フライングではない）、「処理中の直列化」と `CanvasLibraryState.busy` の説明に加える。先頭の責務定義を3行以内のまま直す。
        *   テスト（`CanvasLibrary.drop.test.js` 新規。偽の保存先・作る関数は `CanvasLibrary.treeNodes.test.js`・`CanvasLibrary.overwrite.test.js` の形にならう）：`getCreationParentId`（開いているキャンバスの実際の親。フォルダの中のキャンバスを開いていればそのフォルダ）。`ensureFolder`：同じ名前（大文字小文字・前後の空白違い）のフォルダがあればその識別子で `commitTreeChange` を呼ばない・別の親の同じ名前は合わせない・無ければ1回書いて行に出て識別子を返し、親が閉じていれば開く・書き込みの失敗は `null`・`'writeFailed'`・構成は元のまま・空白だけの名前は「フォルダ n」・`'unavailable'`・処理中・入れ物でない親は `null` で書かない。`createCanvasWithoutOpening`：`commitTreeChange` を1回、`putRecords` に記録（名前・`document`）と `tree` に置き場所・一覧に出る・`openCanvasId` が変わらず `model.replaceAllShapes`・`historyManager.clear` を呼ばない・その後の `checkNewCanvasName` がぶつかる・書き込みの失敗は `null` で一覧にも構成にも残らず `'writeFailed'`・同じプロジェクトにぶつかる名前は書かずに `null`・空の名前は「無題 n」・呼んでいる間 `busy` が真。`overwriteCanvasInPlace`：開いていないキャンバスは `putRecord` に同じ識別子・名前・新しい `document`、最終更新日時が進み、開いているキャンバス・図形一式は変わらない・失敗は `false`・`'writeFailed'`・開いているキャンバスは `overwriteCanvasFromShapes` の経路（`replaceAllShapes` に図形が渡り、その後に `putRecord`）・一覧に無い識別子は `false`。どの口も保留中の自動保存（開いているキャンバスの編集の後）を書き換えない（偽のタイマーか `flushPendingSave` で、開いているキャンバスの記録が開いているキャンバスの図形で書かれること）。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク5を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク6: ドロップの読み込みの手順（`edit/CanvasDropImporter.js` 新規）
    *   **監査** : あり（新しい手順。名前のぶつかり・最後の1つを開く・一覧）
    *   **対象ファイル** :
        *   `./js/edit/CanvasDropImporter.js` :（新規）
        *   `./test/edit/CanvasDropImporter.test.js` :（新規）
    *   **作業内容** :
        *   2章 要件4・5 (b) のとおり、クラス `CanvasDropImporter`（コンストラクタの依存は同節の列挙）と `run({ captured, shiftKey, readFile, importItems })` を作る。import は `./CanvasDropRules.js` だけ。typedef `DropRequest`・`DropReadOutcome`（`readFile` の結果の形）・`DropInsertOutcome`（`importItems` の結果の形）を書く（この2つの形の唯一の定義。タスク7で `CanvasFileOperations` が型参照で使う）。
        *   先頭の責務定義とクラス JSDoc（手順1〜8と決まり・依存の制約）を書く。依存の出元のうち `CanvasNameConflictDialog.askWithApplyToRest`（タスク8）・`CanvasPalette.confirmDropFiles`・`DropReportDialog.show`（タスク9）は後のタスクで作るが、名前を先に書く。
        *   テスト（偽の `canvasLibrary`（`checkNewCanvasName` は作った名前を覚えてぶつかりを返す・呼ばれた口と引数を順に記録）・偽の `fileIO`（実物の `DocumentFileIO` の名前の口へ渡す）・偽の `readDroppedFolder`・`readFile`（ファイルごとの分類を返す）・`importItems`・小窓・欄・確認・`loadUnderlay`・`showReport`）：JS 2つ・画像2枚・テキストで、2つ作られ名前順の後のものが `openCanvas` され、`loadUnderlay` は名前順の先の画像で `openCanvas` の後、一覧に `unusedImages`・`unreadable`・`showReport` は最後・確認は11個以上で出て「いいえ」なら何も呼ばず `null`、フォルダだけなら確認を出さない・フォルダの手順は `ensureFolder` を親の順に呼び、中の JS は得た識別子の下に作る・フォルダを作れなければ中の JS は `saveFailed` で読まない・ぶつかり：✓なし［上書き］は `overwriteCanvasInPlace`、［キャンセル］はそのファイルを読まず一覧にも出さずに続ける、［リネーム］は欄の初めの値が `suggestion`・欄のキャンセルで読まない、✓あり［上書き］は2つ目から小窓を出さずに上書き、✓あり［リネーム］は1つ目は欄・2つ目から欄を出さずに `suggestion`、✓あり［キャンセル］は2つ目から読まない・`canApplyToRest` は後にキャンバスのファイルがあるときだけ真・作れなかった（`null`）・上書きできなかった（`false`）は `saveFailed`・一部読めたは `partial`（個数）・`Shift`：ファイルごとに `importItems` を1回、空は `noShapes`、`inserted: false` は `unreadable`、インポートを行ったら `openCanvas` を呼ばない、インポートが全部失敗ならフォルダで作った最後を開く・最後が開いているキャンバス（上書き）なら `openCanvas` を呼ばない・`canManage: false` では作らず `unavailable` に出し下絵・インポートは働く・知らせることが無ければ `showReport` を呼ばない・`readDroppedFolder` の reject・手順の中の例外で止まらない（`console.warn` を抑止）。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク6を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク7: ドロップの読み込みの受理・処理中（`CanvasFileOperations`）
    *   **監査** : あり（受理と処理中・読み取りとインポートの経路の寄せ・ファイルをまたぐ typedef）
    *   **対象ファイル** :
        *   `./js/edit/CanvasFileOperations.js` :（更新）
        *   `./test/edit/CanvasFileOperations.drop.test.js` :（新規）
    *   **作業内容** :
        *   2章 要件4・5 (c) のとおり、`importDrop(captured, shiftKey)`・`#readResult`・`#readForDrop`・`#insertItems`・注入 `dropImporter` を足し、`#runReadOperation`・`importFile` を寄せた private のメソッドを通す形に直す（判定・通知・`console.warn` の文言・同期区間は変えない）。`#readForDrop`・`#insertItems` の戻り値の型は、同じ形を二重に定義せず、JSDoc の型参照 `import('./CanvasDropImporter.js').DropReadOutcome`・`import('./CanvasDropImporter.js').DropInsertOutcome` を使う（`CanvasDropImporter.js` は変えない。`edit/ -> edit/` は表で自由で、型参照はフォルダの向きだけで照らされる）。
        *   クラス JSDoc（受理条件の表・「■ ドロップの読み込み（`importDrop`）」・処理中・失敗で止めない・依存の制約・通知の解除の契機）と先頭の責務定義（3行以内）を直す。
        *   テスト（`CanvasFileOperations.drop.test.js` 新規。偽の `dropImporter` は `run` の引数を記録する）：受理（`loading`・`busy` なら `run` を呼ばず `false`、`canManage: false` でも受理）・`run` を待つ間 `getState().busy` が真で、終われば偽・受理で `fileNotice` が消える・`run` の reject で `false` を返し reject しない（`console.warn` を抑止）・`shiftKey` は `true` だけが真・渡した `readFile` が実物の読み取り＋判定（読めない・空・一部（個数）・全部の4つと、`readText` の reject は `'unreadable'`）・渡した `importItems` が `prepareInsert` の後に `insertDocument` を1回呼び（`(作業データ, 0, 0)`）、`skipped` の数を返す・開始時と開いているキャンバスが違えば足さず `inserted: false`。今の `importFile`・`openFile` のテスト（`CanvasFileOperations.test.js` ほか）がそのまま通ること。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク7を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク8: 名前がぶつかったときの小窓の「残りも同じにする」（`CanvasNameConflictDialog`・`index.html`）
    *   **監査** : あり（UI 部品の口の追加。今の `ask` を変えないことの確認）
    *   **対象ファイル** :
        *   `./js/palette/CanvasNameConflictDialog.js` :（更新）
        *   `./index.html` :（更新。`#canvas-conflict-dialog` の中のチェックとその CSS・直前のコメント）
    *   **作業内容** :
        *   2章 要件4・5 (d) のとおり `askWithApplyToRest` を足し、`ask` をそれへの委譲にする（`ask` の戻り値・振る舞いは今のまま）。チェックとその `label` を要素の欠けの確かめに加える。先頭の責務定義・クラス JSDoc（使い方・「残りも同じにする」の出し方と初めの値）を直す。
        *   `index.html` に 2章 要件4・5 (d) の `<label>` と CSS を足す。色・寸法は既にある名前を `var()` で使う。
        *   テストは置かない（DOM に依存する UI 部品。今もテストは無い）。テストプレイで確かめる項目は5章に書く。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク8を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク9: 一覧の小窓と数の確認（`palette/DropReportDialog.js` 新規・`CanvasPalette.confirmDropFiles`・`index.html`）
    *   **監査** : あり（新しい UI 部品とモーダルのキーの扱い）
    *   **対象ファイル** :
        *   `./js/palette/DropReportDialog.js` :（新規）
        *   `./js/palette/CanvasPalette.js` :（更新。`confirmDropFiles` とクラス JSDoc の「■ 操作」の1項のみ）
        *   `./index.html` :（更新。`#drop-report-dialog` とその CSS・`:root` の寸法・直前のコメント）
        *   `./test/palette/CanvasPalette.test.js` :（更新）
    *   **作業内容** :
        *   2章 要件6 (a) のとおり `DropReportDialog`（`show(report)`・区分の表・typedef `DropReport` の二重定義・capture の `keydown`・`cancel` イベント）を作る。先頭の責務定義：ドロップの読み込みの結果の一覧の小窓（`#drop-report-dialog`）の開閉・区分ごとの見出しと名前の表示と、開いている間のキーを後ろへ渡さないことを担う自己完結 UI 部品。読み込みの判定・区分の決め方は持たない。
        *   2章 要件6 (b) のとおり `CanvasPalette.confirmDropFiles` を足し、クラス JSDoc の「■ 操作」に1項足す。
        *   `index.html` に 2章 要件6 (a) の要素・CSS・`:root` の `--drop-report-dialog-width`・`--drop-report-body-max-height` を足す。
        *   テスト（`CanvasPalette.test.js`）：`confirmDropFiles` が `window.confirm` へ開く／インポートの文面（個数入り）を渡し、結果をそのまま返す（今の `confirmEraseSavedData` のテストの形）。`DropReportDialog` はテストを置かない。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク9を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク10: 引いている間の帯と受け口（`palette/FileDropBand.js`・`wiring/FileDropWiring.js` 新規・`index.html`）
    *   **監査** : あり（新しい受け口。`preventDefault` の条件・帯の出し入れ）
    *   **対象ファイル** :
        *   `./js/palette/FileDropBand.js` :（新規）
        *   `./js/wiring/FileDropWiring.js` :（新規）
        *   `./index.html` :（更新。`#file-drop-band` とその CSS・`:root` の `--file-drop-band-gap`・直前のコメント）
    *   **作業内容** :
        *   2章 要件1 (c) のとおり `FileDropBand`（`show(mode)`・`hide()`・文言の表）を作り、`index.html` に要素・CSS・`:root` の寸法を足す。
        *   2章 要件1 (b) のとおり `FileDropWiring` を作る（import は `../core/FileDropRules.js`・`../core/UnderlayTransferRules.js` の `hasDraggedFiles` だけ）。クラス JSDoc に、どの購読で何をするか・ファイルを含むドラッグは受け付けないときも必ず `preventDefault` する理由（ブラウザがファイルを開いて画面が切り替わらないため）・`dropEffect` をいつも `'copy'` にする理由・`drop` の中で `await` を挟まずに取り出す理由・帯の数え方（子要素の出入りで点滅しない）・判定を持たないことを書く。
        *   まだ `main.js` から生成しない（タスク11）。テストは置かない（`wiring/` と DOM に依存する UI 部品）。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク10を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク11: つなぐ所と下絵の受け口の付け替え（`main.js`・`UnderlayWiring`）
    *   **監査** : あり（ファイルをまたぐ配線。受け口を1か所にする）
    *   **対象ファイル** :
        *   `./js/main.js` :（更新）
        *   `./js/wiring/UnderlayWiring.js` :（更新）
    *   **作業内容** :
        *   2章 要件1 (d) のとおり `UnderlayWiring` からキャンバスの `dragover`・`drop` の購読と `canvas` の引数を除き、`paste` だけにする（判定・`paste` の扱いは今のまま）。先頭の責務定義・クラス JSDoc を直す。
        *   `main.js`：7.6. の `canvasConflictDialog`・`documentFileIO` の後に `const dropReportDialog = new DropReportDialog(document.getElementById('drop-report-dialog'))` と `const canvasDropImporter = new CanvasDropImporter({ canvasLibrary, fileIO: documentFileIO, readDroppedFolder, isImageFile, confirmFileCount: (info) => canvasPalette.confirmDropFiles(info), askNameConflict: (info) => canvasConflictDialog.askWithApplyToRest(info), promptCanvasName: (name) => canvasPalette.promptCanvasName(name), loadUnderlay: (file) => underlayController.loadImage(file), showReport: (report) => dropReportDialog.show(report) })` を作り、`CanvasFileOperations` に `dropImporter: canvasDropImporter` を渡す（`canvasPalette` は後で宣言されるが呼ばれるのは起動後の利用者の操作のみ、の旨は今のコメントに合わせる）。7.6.1. の `new UnderlayWiring({ canvas, … })` を `new UnderlayWiring({ getMode: …, loadImage: … })` にし、続けて `new FileDropWiring({ band: new FileDropBand(document.getElementById('file-drop-band')), getFileState: () => canvasFileOperations.getState(), captureDrop: (transfer) => captureDroppedItems(transfer), onDrop: (captured, shiftKey) => { void canvasFileOperations.importDrop(captured, shiftKey); } })`（インスタンスは保持しない）。import を足す（`DropReportDialog`・`FileDropBand`・`FileDropWiring`・`CanvasDropImporter`・`captureDroppedItems`・`readDroppedFolder`・`isImageFile`）。7.6. と 7.6.1. のコメントに、ドロップの読み込みの受け口は `FileDropWiring`・手順は `CanvasDropImporter`・受理と処理中は `CanvasFileOperations` が持つこと、ここは生成と注入のみであることを足す。
        *   テストは置かない（`main.js`・`wiring/`）。`node --test`・`node tools/check-rules.js` が通り、画面が起動時にエラーにならないこと。テストプレイで確かめる項目は5章のとおり。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク11を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク12: 開発資料の反映（固定タスク）
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確認し、開発資料へ反映する。反映は資料冒頭の記載基準に従い、層の地図・責務の持ち主・ソースの引き方が変わるところ（1章の `io/` の文言、「判断の要る向き」の `edit/` 内の import の形、2章の責務の持ち主の2行など）だけ、今の形を書く（ファイルの責務・決まり・手順はソースのコメントに書き、Phase の番号・経緯は書かない）。import の向きの表は、各タスクで変える必要が生じていなければ変えない。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止であるが、この最終タスクのみ明示的な例外とする（後続タスクが無く、資料の変更で他タスクの前提が動く危険がないため）。
        *   反映後、`node --test`（`fail 0`）と `node tools/check-rules.js`（終了コード0）が通ることを確かめる。完了後、本RESの「4. 詳細作業内容」のタスク12を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 受け付け・開く／インポートの規則と画像の判定
*   **作業内容** :
    *   `js/core/FileDropRules.js` を新規作成：`acceptsFileDrop`（`!isListLocked(fileState ?? {}) && isDialogOpen !== true`）・`resolveFileDropMode`（`shiftKey === true` のみ `'import'`）。import は `isListLocked` のみ。JSDoc に受け付けない場合・`'unavailable'` でも受け付ける理由・`preventDefault` と帯の注意・`Shift` の理由を記載。
    *   `UnderlayTransferRules.js`：`isImageFile` を export、`pickFirstImageFile` はそれで判定（振る舞い不変）。使い手のコメントを追記。
    *   テスト：`test/core/FileDropRules.test.js` 新規、`UnderlayTransferRules.test.js` に `isImageFile` を追加。`node --test`（該当2ファイル 12件）合格、`node tools/check-rules.js` 合格。
    *   開発資料への影響：2章に記載済みの内容のとおり（タスク12で反映）。追記なし。

### タスク2: 開く・インポートで読む名前とスプライトのJSの名前の見分け
*   **作業内容** :
    *   `js/io/DocumentFileIO.js`：インスタンスメソッド `isOpenableFileName`（`FILE_EXTENSION_PATTERN.test`、文字列以外は偽）・`isSpriteModuleFileName`（小文字化して `SPRITE_MODULE_EXTENSION` で終わるか）を追加。`FILE_EXTENSION_PATTERN` の JSDoc に使い手（`toCanvasName`・`isOpenableFileName`）、クラス JSDoc に見分けの2口を追記。他メソッドは不変。
    *   `test/io/DocumentFileIO.test.js`：2メソッドのテストを追加。`node --test` fail 0、`node tools/check-rules.js` 終了コード0。
    *   開発資料への影響：追記なし。

### タスク3: 落とした物の取り出しとフォルダの中身の読み取り
*   **作業内容** :
    *   `js/io/DroppedItemReader.js` を新規作成：`captureDroppedItems`（同期。`items` を `kind === 'file'` だけ見て、ディレクトリのエントリは `folders`、他は `getAsFile` で `files`。`items` が無い・空なら `collectTransferFiles`）、`readDroppedFolder`（`readEntries` を空になるまで繰り返し、入れ子を再帰、`file()` 失敗は `file: null`、一覧の失敗は `incomplete: true` で `console.warn`・reject しない、名前で絞らない）。typedef `CapturedDrop`・`DroppedFolder`（補助に `CapturedFolder`）。コールバック API は module 内の `readEntryBatch`・`readFileOfEntry` で Promise に包む（非 export）。import は `collectTransferFiles` のみ。JSDoc に `drop` 内で `await` を挟まない理由等を記載。
    *   `test/io/DroppedItemReader.test.js` 新規（10件）。`node --test` 全件合格（fail 0）、`node tools/check-rules.js` 終了コード0。
    *   開発資料への影響：追記なし（2章記載のとおり、タスク12で反映）。

### タスク4: ドロップの読み込みの計画の規則
*   **作業内容** :
    *   `js/edit/CanvasDropRules.js` を新規作成：`DROP_CONFIRM_FILE_COUNT`・`needsDropConfirm`・`planDropImport`（フォルダ深さ優先・中のフォルダが上・名前順、バラは画像 → 開ける名前 → それ以外）・`hasLaterCanvasStep`・`resolveConflictAnswer`・`createEmptyDropReport`・`isDropReportEmpty`、typedef `DropStep`・`DropReport`・`DropPlan`。実行時の import は `compareNodeNames` のみ（フォルダの型は JSDoc の型参照）。引数は複製してから並べ替え、書き換えない。
    *   `test/edit/CanvasDropRules.test.js` 新規（13件。見分けは実物の `DocumentFileIO`・`isImageFile`）。`node --test` 全件合格（fail 0）、`node tools/check-rules.js` 合格。
    *   開発資料への影響：追記なし（2章記載のとおり、タスク12で反映）。

### タスク5: `CanvasLibrary` のドロップの読み込みの口
*   **作業内容** :
    *   `js/edit/CanvasLibrary.js`：公開メソッド `getCreationParentId`・`ensureFolder`・`createCanvasWithoutOpening`・`overwriteCanvasInPlace` を `overwriteCanvasFromShapes` の後に追加（import 増なし）。`ensureFolder` は同名フォルダ（`findFolderNameConflict`）に合わせ、無ければ `#commitTreeOnly` で作って親の連なりを開く。`createCanvasWithoutOpening` は `commitTreeChange` 1回（記録＋置き場所）で書けてから要約・構成へ入れる。`overwriteCanvasInPlace` は開いているキャンバスなら `overwriteCanvasFromShapes` へ渡し、そうでなければ `putRecord` のみ。いずれも開いているキャンバスの状態・自動保存に触れず、`#isBusy` で直列化。
    *   JSDoc：各メソッド、クラス JSDoc に「■ ドロップの読み込みの口」を追加、「処理中の直列化」・`CanvasLibraryState.busy`・先頭の責務定義（3行以内）を更新。
    *   `test/edit/CanvasLibrary.drop.test.js` 新規（18件）。`node --test` 全件 6412 合格（fail 0）、`node tools/check-rules.js` 終了コード0。
    *   開発資料への影響：追記なし（2章記載のとおり、タスク12で反映）。

### タスク6: ドロップの読み込みの手順
*   **作業内容** :
    *   `js/edit/CanvasDropImporter.js` を新規作成：クラス `CanvasDropImporter`（依存9つ。検査しない）と `run({ captured, shiftKey, readFile, importItems })`（手順1〜8）。typedef `DropRequest`・`DropReadOutcome`・`DropInsertOutcome`。import は `CanvasDropRules` のみ。手順1〜8・決まり・依存の制約をクラス JSDoc に記載。
    *   `test/edit/CanvasDropImporter.test.js` 新規（21件）。`node --test` 全件 6433 合格（fail 0）、`node tools/check-rules.js` 終了コード0。
    *   開発資料への影響：追記なし（2章記載のとおり、タスク12で反映）。

### タスク7: ドロップの読み込みの受理・処理中
*   **作業内容** :
    *   `js/edit/CanvasFileOperations.js`：`importDrop(captured, shiftKey)`（受理＝`loading`・`busy` が偽。`#isProcessing`・通知の消去・注入 `dropImporter.run` へ `readFile`＝`#readForDrop`・`importItems`＝`#insertItems` を渡す・例外は `console.warn` して `false`）を追加。private の `#readResult`（`#runReadOperation` が呼ぶ形に寄せた）・`#readForDrop`・`#insertItems`（`importFile` の同一性確認〜追加を移した。`importFile` はこれを呼び、`inserted` 偽なら `readFailed`、真なら `result.skipped.length + skippedCount` で `partialRead`）を追加。戻り値の型は `import('./CanvasDropImporter.js').DropReadOutcome`・`DropInsertOutcome` の型参照。コンストラクタに任意の `dropImporter`。クラス JSDoc（受理条件・「■ ドロップの読み込み」・処理中・失敗で止めない・依存の制約・通知の解除の契機）と先頭の責務定義を更新。
    *   `test/edit/CanvasFileOperations.drop.test.js` 新規（13件）。`node --test` 全件 6446 合格（fail 0）、`node tools/check-rules.js` 終了コード0。既存の `importFile`・`openFile` のテストは無修正で通る。
    *   開発資料への影響：追記なし（2章記載のとおり、タスク12で反映）。

### タスク8: 名前がぶつかったときの小窓の「残りも同じにする」
*   **作業内容** :
    *   `js/palette/CanvasNameConflictDialog.js`：`askWithApplyToRest({ projectName, canvasName, canApplyToRest })`（`Promise<{ answer, applyToRest }>`）を追加。開くたびにチェックを外し、`canApplyToRest === true` のときだけ `label` の `hidden` を外す。`applyToRest` は出していて✓のときだけ真。配線なし・開いている間は直ちに `{ answer: 'cancel', applyToRest: false }`。`ask` は `canApplyToRest: false` での委譲で `answer` だけ返す。チェックと `label` を要素の欠けの確かめに追加。typedef 2つ・先頭の責務定義・クラス JSDoc を更新。
    *   `index.html`：`#canvas-conflict-apply-rest-label`（`hidden`）と `#canvas-conflict-apply-rest` を追加、CSS `.canvas-conflict-apply-rest`（と `[hidden]`）、直前の HTML コメントを更新。
    *   テストは置かない（計画どおり）。開発資料への影響：追記なし（タスク12で反映）。

### タスク9: 一覧の小窓と数の確認
*   **作業内容** :
    *   `js/palette/DropReportDialog.js` を新規作成：`show(report)`（`Promise<void>`。空でない区分ごとに見出し `div.drop-report-section-title` と `ul.drop-report-list > li`（`textContent`）を `replaceChildren` で入れ、`showModal()`・［OK］へフォーカス。［OK］・`Esc`・`cancel` で閉じて解決。配線なし・開いている間は直ちに解決）。区分の表（6区分・文言はこのファイルだけ。`partial` は `名前（n個）`）、typedef `DropReport` の二重定義、`document` の capture の `keydown`（`CanvasNameConflictDialog` と同じ判定順）。要素欠けは `console.warn` して配線しない。import なし。
    *   `js/palette/CanvasPalette.js`：`confirmDropFiles({ count, isImport })`（`window.confirm`）と、クラス JSDoc「■ 操作」に1項を追加。
    *   `index.html`：`#drop-report-dialog`（見出し・`#drop-report-body`・［OK］`#drop-report-ok`）と直前の HTML コメント、CSS（`.drop-report-*`）、`:root` に `--drop-report-dialog-width: 380px`・`--drop-report-body-max-height: 50vh`。
    *   `test/palette/CanvasPalette.test.js`：`confirmDropFiles` のテストを追加。`DropReportDialog` のテストは置かない（計画どおり）。
    *   開発資料への影響：追記なし（2章記載のとおり、タスク12で反映）。

### タスク10: 引いている間の帯と受け口
*   **作業内容** :
    *   `js/palette/FileDropBand.js` を新規作成：`show(mode)`（`'import'` なら「離すと今のキャンバスへインポート」、それ以外は「離すと開く（Shift：今のキャンバスへインポート）」、2行目の注記を入れて `hidden` を外す）・`hide()`。文言の表 `BAND_TEXTS` はこのファイルだけ。要素・子が欠けたら `console.warn` して何もしない部品。import なし。
    *   `js/wiring/FileDropWiring.js` を新規作成：`document` の `dragenter`・`dragover`・`dragleave`・`drop` を購読（要件1(b)のとおり。`#depth` で帯の点滅を防ぐ・ファイルを含むドラッグは受け付けないときも `preventDefault`・`dropEffect` は常に `'copy'`・`drop` で `await` を挟まず `captureDrop` → `onDrop(captured, shiftKey === true)`）。依存が欠けると `Error`。import は `FileDropRules`（`acceptsFileDrop`・`resolveFileDropMode`）と `UnderlayTransferRules`（`hasDraggedFiles`）。クラス JSDoc に購読ごとの動作・各理由・帯の数え方・判定を持たないことを記載。まだ `main.js` から生成しない。
    *   `index.html`：`#file-drop-band`（`hidden`・子 `#file-drop-band-action`・`#file-drop-band-note`）と直前の HTML コメント、CSS `.file-drop-band`（`position: fixed`・`pointer-events: none`・`z-index: 2000000`・`[hidden]` 別記・`-note` は `--color-text-muted`）と直前のコメント、`:root` に `--file-drop-band-gap: 8px`。
    *   テストは置かない（計画どおり）。`node --test` 6447 合格（fail 0）、`node tools/check-rules.js` 終了コード0。
    *   開発資料への影響：追記なし（2章記載のとおり、タスク12で反映）。

### タスク11: つなぐ所と下絵の受け口の付け替え
*   **作業内容** :
    *   `js/wiring/UnderlayWiring.js`：キャンバスの `dragover`・`drop` の購読と `canvas` の引数（要素が無いときの `console.warn` も）を除き `paste` だけにした。先頭の責務定義・クラス JSDoc を直し、import から `hasDraggedFiles` を除いた。
    *   `js/main.js`：import 7つを追加。7.6. で `dropReportDialog`・`canvasDropImporter` を生成して `CanvasFileOperations` に `dropImporter` を渡し、7.6.1. で `new UnderlayWiring({ getMode, loadImage })` に続けて `new FileDropWiring({ band: new FileDropBand(...), getFileState, captureDrop, onDrop })` を生成（インスタンスは保持しない）。7.6.・7.6.1. のコメントに受け口・手順・受理と処理中の持ち主と「ここは生成と注入のみ」を追記。
    *   `node --test` 6447 合格（fail 0）、`node tools/check-rules.js` 終了コード0、`node --check js/main.js` 通過。ブラウザでの起動確認は未実施（5章のテストプレイ項目）。
    *   開発資料への影響：追記なし（2章記載のとおり、タスク12で反映）。

### タスク12: 開発資料の反映
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` に『開発資料の更新予定』のとおり反映：1章の `io/` の文言にドロップした物の取り出し・中身の読み取りを追記、「判断の要る向き」の `edit/` 内の import に `CanvasDropImporter -> CanvasDropRules -> CanvasTreeRules` の形を追記、2章の責務の持ち主に2行（`FileDropWiring` の受け口・`planDropImport` の見分けと読む順）を追加。import の向きの表は変更なし。
    *   `node --test` 6447 合格（fail 0）、`node tools/check-rules.js` 終了コード0。

### 通しの監査の修正
*   コメント（JSDoc）のみの修正（ふるまいは不変）。`node --test` fail 0、`node tools/check-rules.js` 終了コード0。
    *   `js/edit/CanvasDropRules.js` 8行目：タスク番号の経緯を外し、「palette/DropReportDialog.js に DropReport と同じ形の二重定義がある（揃えること）。」に置き換え。
    *   `js/edit/CanvasLibrary.js` `#resolveCreationParentId` の「使い手：」に `getCreationParentId` を追加。
    *   `js/edit/CanvasLibrary.js` `#canAcceptOperation` の受理する操作に、ドロップの読み込みの口（`ensureFolder`・`createCanvasWithoutOpening`・`overwriteCanvasInPlace`。いずれも `#canAcceptOperation` を使うことをコードで確認）を追加。

## 5. 懸念事項・要確認ポイント
*   タスク4：`resolveConflictAnswer` は、覚えが無く答えが不正のときは `applyToRest` が真でも覚えない（`remembered: null`）。`incomplete` のフォルダは `canManage` が偽でも `unreadable` に `path/` を出す（フォルダの手順だけ出さない）。
*   タスク5：`createCanvasWithoutOpening` が書く構成はメモリの構成全体（開いているキャンバスが未配置の場合その置き場所もメモリの値で入る。計画どおり）。`ensureFolder` が既存フォルダに合わせるときは受理条件を満たしても `#isBusy` を立てず通知もしない（書かないため）。`overwriteCanvasInPlace` の失敗時は要約の `updatedAt` を変えない。
*   タスク6：ぶつかりで［リネーム］の入力欄に渡す初めの値は `check.suggestion`。✓あり［リネーム］の1つ目の欄で入れた名前がまたぶつかれば、覚えが効いて `suggestion` で入る。`renameWithSuggestion` で `suggestion` が文字列でないときは防御として `saveFailed`。フォルダの `readDroppedFolder` が失敗したときの代わりは `incomplete: true` の空のフォルダ（一覧には `名前/` が出る）。
*   タスク7：`#insertItems` の失敗時の `console.warn` は `importFile` とドロップで同じ文言（今のまま）。`#readForDrop` は `getFileName` を呼ばない（ファイル名の見分けはドロップの手順側）。`importDrop` は `dropImporter` が未注入だと `run` の TypeError を捕まえて `false`（`main.js` は必ず渡す）。
*   **【関係する範囲】の外に読んだもの**：`js/core/ItemListRules.js` の `isListLocked`（`MenuItemRules.isCanvasManageLocked` が使う受け付けの式で、ドロップの受け付けをメニューのインポートと揃えるため）と、`index.html` の `z-index` を持つ CSS（帯をメニュー・パネルより手前に出す値を決めるため）を読んだ。書式の確かめのため、過去の作業計画書 `_log/res/261211_1232_RES_Interrupt_Zip_Export.md` を読んだ（ソースではない）。
*   **計画で決めたこと（REQ に書かれていない細部）**：
    *   落としたフォルダの中身の一覧を最後まで読めなかった（`readEntries` の失敗）ときは、読めた分は読み込み、そのフォルダを「読めなかったファイル」に `英雄/武器/` の形（末尾 `/`）で出す。
    *   「残りも同じにする」に✓して［リネーム］を選んだとき、そのファイル自身は今どおり入力欄を出し、2つ目から入力欄を出さずに `suggestion` の名前で入れる（テストプレイ6の「2つ目からは小窓・入力欄が出ずに」に合わせた）。そのファイルの入力欄で入れた名前がまたぶつかったときは、覚えた［リネーム］が効いて、その名前の `suggestion` で入る。
    *   「インポートを1つでも行ったときは開き直さない」の「行った」は、図形を足せた（`inserted` が真）ファイルが1つ以上あるとき。`Shift` でインポートが全部失敗し、フォルダで作ったキャンバスがあれば、その最後を開く。
    *   ドロップで記録・構成を書けなかったときは、一覧の小窓の「保存できなかったファイル」に加え、今の構成の操作と同じく `issue` の `'writeFailed'` も立つ（パレットの保存の知らせ欄にも出る。次に自動保存が成功すると消える）。
    *   開かずに作ったキャンバス・作ったフォルダの置き場所の上の連なりは、＋フォルダ・新規作成と同じく開く（閉じていたフォルダが開き、開閉の記録を書く）。
    *   引いている間の帯は、`dragenter`・`dragleave` の数で出し入れする。ブラウザが `dragleave` を出さない場合（まれ）は、次に落とす・入り直して出るまで帯が残ることがある。
    *   小窓が開いているかは `document.querySelector('dialog[open]')` で見る（今の小窓はどれも `showModal()` で開く）。
    *   バラのファイルの確認は `window.confirm`（`CanvasPalette.confirmDropFiles`。今のキャンバスの削除・保存データの消去の確認と同じ出し方）。
*   **今と変わるふるまい**：画像のドロップは、今はキャンバスの上で、処理中・小窓の有無によらず下絵になっていた。本計画では落とし先がウィンドウのどこでもよくなる代わりに、読み込み中・処理中・小窓が開いている間は読まない（REQ の「受け付けないとき」のとおり）。画像のドロップも受け付けると一瞬処理中（`busy`）になり、パレットの知らせ欄は消える（次のファイル操作の開始時に消す、と同じ）。
*   **開いているキャンバス自身の上書き**：今の `overwriteCanvasFromShapes` を通すため、そのキャンバスの取り消しの履歴は消え、ビューは初期表示に戻る（メニューの「開く（ファイル）」の［上書き］と同じ）。
*   **テストプレイで確かめる項目（`node --test` で確かめられない DOM の部分）**：REQ の「テストプレイで確かめること」1〜11 に加えて、
    *   `Shift` の押し離しで帯の1行目が「離すと開く（Shift：今のキャンバスへインポート）」「離すと今のキャンバスへインポート」に切り替わり、2行目が「画像は下絵に、フォルダは構成ごと読み込みます」。帯の上でもクリック・ドロップが妨げられない。メニューを開いている間・右のパネルの上でも帯が見える。
    *   名前のぶつかりの小窓（ドロップで2つ以上ぶつかるとき）に「残りも同じにする」が出て、初めは✓なし。`Space` で✓が切り替わる。ぶつかるのが最後の1つのときは出ない。
    *   一覧の小窓が区分ごとに見出しと名前を並べ、多いときは中でスクロールし、［OK］・`Esc` で閉じる。開いている間のキー（`Delete`・`Ctrl`+`Z` など）がキャンバスへ届かない。
    *   小窓（PNG出力・カラーピッカー・一覧の小窓など）を開いたままファイルを落としても何も読まれず、ブラウザがファイルを開いて画面が切り替わらない。
    *   `'unavailable'`（ブラウザに保存できない）では、JS を落とすと一覧の小窓の「ブラウザに保存できないため開けなかったファイル」に出て、`Shift` のインポートと画像の下絵は働く。
*   タスク10：帯の `top` は `--canvas-area-top` ＋ `--file-drop-band-gap`。`FileDropWiring` は `drop` で受理を `acceptsFileDrop` で再確認してから取り出す（帯の当て直しと同じ式の重複は2か所のみ）。この時点では `main.js` が生成しないため画面では動かない（タスク11）。
*   タスク8：`ask` は `async` になり内部で `askWithApplyToRest` を呼ぶ（`showModal()` は呼び出しと同期に走るので、開く・開いている間は `'cancel'` を返す振る舞いは変わらない）。CSS の `gap`・`margin` は同じファイルの既存の小窓に倣い px の直値（新しい変数は足していない）。
*   タスク11：`canvasDropImporter` は `underlayController`（7.6. より前に宣言済み）と、後で宣言される `canvasPalette` を呼ぶ関数で包んで注入（呼ばれるのは起動後のみ）。画面での起動・ドロップの動作は目視確認が必要（この時点から画面で動く）。
