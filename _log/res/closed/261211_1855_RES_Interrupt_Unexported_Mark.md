# RES: 作業計画・作業レポート (Interrupt) : 書き出していない変更の印（変更したキャンバスは一覧で名前に`*`を付けて斜体にし、JS の書き出し（zip を含む）で消す。印はブラウザ内に覚える。取り消しで書き出したときの形まで戻したら外す。「保存データをすべて消去する」の確認で知らせる）
* 参照元REQ: `./_log/req/261211_1844_REQ_Interrupt_Unexported_Mark.md`

## 1. 作業目的
キャンバスはブラウザ内に自動で保存されるが、ゲームへ持っていく・ほかの PC へ移す・「保存データをすべて消去する」の後に戻すには、「出力（JS）」（または zip）で書き出したファイルが要る。どのキャンバスが、最後に書き出した（またはファイルから開いた）ときから変わっているかを、キャンバスの一覧で見て分かるようにする。
*   印のあるキャンバスの行は、名前の後ろに `*`、名前が斜体（プロジェクト・フォルダの行には出さない。名前の変更の欄・書き出すファイル名・名前のぶつかりの判定に `*` は出てこない）。
*   印が付く：取り消しの履歴に記録される編集（インポート・`Shift` のドロップのインポートを含む）・キャンバス名の変更・新しい空のキャンバス。
*   印が付かない：ファイルから開いた直後・ドロップで開いた直後・［上書き］の直後（［リネーム］でファイルと違う名前にしたときは付く）、キャンバスの一覧の移動・プロジェクト／フォルダの名前の変更・開閉、下絵、PNG の出力、図形の一覧のフォルダの開閉。
*   印が消える：出力（JS）・行の📤・zip（入れたキャンバスだけ。全部を入れられなかったキャンバスは消えない）。取り消し・やり直しで、書き出したとき（ファイルから開いたとき、印の無いキャンバスを開いたとき）の履歴の状態まで戻すと外れる。名前を変えた後は取り消しでは外れない。
*   印はブラウザ内に覚え、ページを開き直しても残る（開いていないプロジェクトのものも）。この機能を入れる前からあるキャンバスには印が付かない。「保存データをすべて消去する」で一緒に消える。
*   「保存データをすべて消去する」の1回目の確認で、印のあるキャンバスを「プロジェクト名 / キャンバス名」で知らせる。
*   変えないこと：`beforeunload` の確認、開く・インポート・ドロップ・出力（JS）・出力（PNG）・zip の中身とファイル名、自動保存、取り消し/やり直しのふるまい、データベースの版、作業データ・書き出しの形式と版、キャンバスの一覧の表示と操作（印のほか）。

## 2. アーキテクチャ設計

### 最初に決めること1：取り消しの履歴の上の状態の見分け方（`HistoryManager.getStateToken()`）
*   位置の数では見分けない。`HistoryManager` に**状態の識別（不透明な数）**の照会 `getStateToken()` を足す。記録・畳み方・上限・取り消し・やり直し・`clear` のふるまいと `onChange` の通知の条件は変えない（今の `HistoryManager.test.js` は変えずに通る）。
*   仕組み：
    *   `#nextSerial`（単調に増える数。`clear` をまたいで使い回さない）を持ち、エントリ（`Object.freeze({ before, after, serial })`）ごとに新しい番号を付ける。
    *   `#originSerial`：位置0（どのエントリも適用していない状態）の識別。生成時と `clear()` のたびに新しい番号にする（破棄する物が無くても新しくする。通知の条件は今のまま）。
    *   `getStateToken()` は「位置 > 0 なら `#entries[位置 - 1].serial`、位置 0 なら `#originSerial`」を返す。
    *   新しいエントリを足すとき（やり直しの履歴を捨ててから足す）：新しい番号。捨てたエントリの番号には二度と戻らない（**(1) 基準の位置まで取り消してから別の編集をした**ときに、同じ位置の数でも違う識別になる）。
    *   畳むとき（同じまとめの鍵で直前の1件の `after` を置き換える）：置き換えたエントリに**新しい番号**を付ける（`after` が変わるので、畳む前のその位置の状態にはもう戻れない。**(2)** の「基準の直後の編集が基準のエントリに畳まれたら、そのエントリでは基準に戻れない」）。往復して元へ戻りエントリを取り除いたときは、位置が1つ戻るので識別は1つ前のエントリ（または `#originSerial`）になる（その状態は取り除いたエントリの `before` と同じなので正しい）。
    *   上限 `HISTORY_LIMIT` で最古から捨てるとき：`#originSerial` を「捨てたうちで最後（一番新しい）のエントリの番号」にする（位置0の状態＝そのエントリの適用後の状態。**(3)** 位置の数がずれても、同じ状態は同じ識別のまま。捨てたエントリより前の状態には戻れないので、その識別には二度と戻らない）。
    *   取り消し・やり直しの適用が失敗したとき（`restore` が `false`）は位置が動かないので識別も変わらない（印を変えない）。
*   `core/` は `io/` を import しない・作業データの中身を解釈しない、を守る（番号を数えるだけ）。

### 最初に決めること2：印の状態の持ち主と置き場所
*   **持ち主は `CanvasLibrary` の1か所**。持つ状態は次の2つだけ：
    *   `#unexportedIds`（`Set<string>`）：印のあるキャンバスの識別子（開いていないキャンバスを含む）。
    *   `#exportBaseline`（`number|null`）：開いているキャンバスの基準＝「書き出したとき・ファイルから開いたとき・印の無いキャンバスを開いたとき」の `historyManager.getStateToken()` の値（メモリだけ。保存しない）。`null` は基準が無い（取り消しでは印が外れない）。
*   判定・計算は新しい状態を持たない関数のファイル **`js/edit/UnexportedMarkRules.js`**（新規）に置き、`CanvasLibrary` への書き足しは状態の保持と口の最小限にする。
*   書き出しの手順（`CanvasFileOperations`・`CanvasZipExporter`）とドロップの手順（`CanvasDropImporter`）は、`CanvasLibrary` の口を呼ぶだけ・値を渡すだけで、印を持たない。
*   **ブラウザ内の置き場所：`meta` ストアの1つのキー `unexportedCanvasIds`（印のあるキャンバスの識別子の配列）**。キャンバスの記録 `{id, name, updatedAt, document}` には持たせない。理由：
    *   自動保存（記録を丸ごと書く）と取り合わない（記録の形・自動保存の書き込みに触れない。「非同期保存と切り替えの順序の保証」「保存に失敗した変更の保持」は記録の書き込みだけの話なので、そのまま）。
    *   書き込みは毎回「メモリの印の集合の全体」を書く（`#saveCollapsed` と同じ形。完了は待たない）。`CanvasStorage` はトランザクションを呼び出し時点で同期的に作り、IndexedDB は生成順に実行するので、最後に作った書き込み＝最新のメモリの値が残る（古い値で新しい値を上書きしない）。
    *   起動時は `meta` の1キーを読むだけ（全部の記録の作業データを読み直さない）。データベースの版は上げない（`meta` ストアは版1からある）。`clearAll` は `meta` ストアを消すので一緒に消える。
    *   書き込みの失敗は `console.warn` だけ（`issue`・`'writeFailed'`・未保存（`hasUnsavedChanges`）に混ぜない。画面の印はメモリの値のまま）。`'unavailable'`（`#issue === 'unavailable'`）と保存データの消去中（`#isErasing`）は書かない（メモリだけ）。
    *   書くのは一覧にあるキャンバス（`#summaries` にある識別子）の印だけ。消したキャンバスの識別子は次の書き込みで落ちる。起動時に読んだ値は、検証を通った記録の識別子だけを残す（残っていても害が無い）。
    *   記録が無い（この機能を入れる前・初回）・配列でないときは空（＝印なし）と読む。
    *   起動時の読み出しの失敗は、ほかの `meta` の読み出し（開閉・プロジェクトごとの最後に開いていたキャンバス）と同じく `'unavailable'` とする（同じ読み出しの並びに入れる）。

### 要件1: 印の表示
*   一覧の行の形 `CanvasTreeRow`（`CanvasTreeRules.js`）に `unexported: boolean` を足す。`buildCanvasTreeRows` に引数 `unexportedIds`（`Iterable<string>`。省略時は空）を足し、キャンバスの行は `unexportedIds` にあれば真、フォルダの行は常に偽。`describeContainer`（zip 用）は渡さない（偽のまま。zip の手順は `unexported` を読まない）。
*   `CanvasLibrary.getState().rows` は `buildCanvasTreeRows` に `#unexportedIds` を渡して作る。行の `name` はキャンバス名のまま（`*` を入れない）。
*   `CanvasPalette`：キャンバスの行の名前のボタンは、`row.unexported` が真のとき、`textContent` を `名前 + '*'`、クラスに `is-unexported` を足す（`title` は名前のまま）。名前の変更の欄の初めの値は今のまま `row.name`（`*` なし）。プロジェクト・フォルダの行は今のまま。重複した typedef `CanvasTreeRow`（`CanvasPalette.js`）にも `unexported` を足して揃える。
*   `index.html`：`.canvas-row-open.is-unexported { font-style: italic; }` を `.canvas-row-open` の規則の近くに足す（色・寸法の値は持たない。行の高さ・並び・ボタンは変えない）。
*   すぐ（自動保存を待たずに）一覧の印が変わる：印が変わったら `CanvasLibrary` が `#notifyChange()` する。表示の同期は今の `canvasLibrary.onChange` → `canvasFileOperations.onChange` → `canvasPalette.render` の経路のまま（別の同期の経路を足さない）。

### 要件2・3: 印が付く・付かない・消える（`CanvasLibrary` の付け外し）
状態を持たない関数（`UnexportedMarkRules.js`）：
*   `resolveOpenCanvasMark({ baselineToken, currentToken })` → 印を付けるか。`baselineToken` が `null` なら真、そうでなければ `baselineToken !== currentToken`。
*   `resolveCreatedCanvasMark({ createdName, fileCanvasName })` → 作ったキャンバスに印を付けるか。`fileCanvasName` が `null`（新しい空のキャンバス）なら真、そうでなければ `createdName !== fileCanvasName`（ファイルから求めた名前と違う名前で作った＝［リネーム］・「残りも同じにする」の番号付きの名前）。`fileCanvasName` は呼ぶ側（`CanvasLibrary`）が `CanvasNameRules.normalizeName` で正規化して渡す。
*   `resolveExportedMark({ canvasId, openCanvasId, point, currentToken })` → 書き出したキャンバス1つをどう扱うか（`point` は `{ canvasId: string|null, historyToken: number }`＝書き出した時点。`currentToken` は今の `getStateToken()`）。戻り値は次の3通り（引数を書き換えない）：
    *   `canvasId === openCanvasId` かつ `canvasId === point.canvasId`（開いていて、書き出した時点のキャンバスと同じ）→ `{ action: 'setOpen', baselineToken: point.historyToken, unexported: resolveOpenCanvasMark({ baselineToken: point.historyToken, currentToken }) }`（基準を書き出した時点にし、印は今の状態で決める。zip を作る間に編集していれば付いたまま、取り消しでその時点へ戻れば外れる）。
    *   `canvasId !== openCanvasId` かつ `canvasId !== point.canvasId`（開いていない、書き出した時点でも開いていなかった）→ `{ action: 'clear' }`（印を外す。基準に触れない）。
    *   それ以外（開いているが `point.canvasId` と違う・`point.canvasId` だが今は開いていない）→ `{ action: 'keep' }`（変えない。防御。処理中は切り替え・名前の変更を受け付けないので通常は起きない）。

`CanvasLibrary` の口と付け外し（`#setCanvasMark(id, value)`：メモリを変え、変わったら `#saveUnexportedIds()` で書く。戻り値は変わったか。通知は呼ぶ側）：
*   **履歴の変化**（コンストラクタの `historyManager.onChange` の購読。今の `#scheduleSave()` に加えて `#refreshOpenCanvasMark()` を呼ぶ）：開いているキャンバスが無い・`#isSwitching` が真なら何もしない（切り替え中の `clear()` の通知で古いキャンバスに印を付けないため。削除の `await` 中の編集も含む）。それ以外は `resolveOpenCanvasMark({ baselineToken: #exportBaseline, currentToken: historyManager.getStateToken() })` を開いているキャンバスの印にし、変わったら通知する。`requestSave()`（図形の一覧のフォルダの開閉）は印に触れない（開閉は履歴の作業データに入らず、`commitEdit` も開閉だけの違いでは記録しない）。消去中もメモリの印は変える（書かない）。
*   **開く・切り替える・起動時の復元・削除後の切り替え**（`#enterCanvas` の手順6）：`clear()` の後に、入ったキャンバスに印が無ければ `#exportBaseline = historyManager.getStateToken()`、印があれば `null`。
*   **開いているキャンバスの削除に失敗したとき**（`#deleteOpenCanvases` の (4) の失敗）：今の `#scheduleSave()` の後に `#refreshOpenCanvasMark()` を呼ぶ（削除の `await` 中の編集の分）。
*   **名前の変更**（`renameCanvas`）：名前が実際に変わってメモリの要約を書き換えたときに、そのキャンバスの印を付ける（開いていないキャンバスも）。開いているキャンバスなら `#exportBaseline = null`（取り消しでは外れない）。同じ名前・ぶつかり・不受理では変えない。
*   **新しく作る**（`#createAndEnter` に引数 `fileCanvasName = null` を足す）：要約を登録した直後に `#setCanvasMark(summary.id, resolveCreatedCanvasMark({ createdName: summary.name, fileCanvasName: 正規化した値 or null }))`。作りかけで中止したとき（`#discardCreatedCanvas`）は印も除く。`'unavailable'` の起動のメモリ上の「無題 1」も印を付ける（メモリだけ）。
    *   `createCanvasFromShapes(rawName, items, options = {})`：`options.fileCanvasName`（文字列でなければ `null`）を `#createAndEnter` へ渡す。`createCanvas()` は今のまま `createCanvasFromShapes(null, [])`（＝印あり）。起動時・削除後・プロジェクトの切り替えで読めない・＋プロジェクトの「無題 n」は `fileCanvasName` を渡さない（＝印あり）。
    *   `createCanvasWithoutOpening(parentId, rawName, items, options = {})`：書けて要約へ入れたときに、同じ規則で印を決める（書けなければ何もしない）。
*   **上書き**：`overwriteCanvasFromShapes` は入れ替えた後（`#settleAndEnter` が真を返した直後、記録の書き込みの前）に、開いているキャンバスの印を外して `#exportBaseline = getStateToken()`（`#markOpenCanvasAsFile()`）。`overwriteCanvasInPlace`（開いていないキャンバス）は書けたときに印を外す。
*   **書き出し**（新しい公開の口）：
    *   `captureExportPoint()`（同期・照会）：`{ canvasId: #openCanvasId, historyToken: historyManager.getStateToken() }` を返す（型 `ExportPoint`）。書き出す中身（`model.getItems()`）を取るのと同じ同期区間で呼ぶ（呼ぶ側の決まり）。
    *   `markExported(canvasIds, point)`（同期）：読み込み中なら何もしない。`canvasIds` のうち一覧にあるものごとに、`resolveExportedMark({ canvasId, openCanvasId: #openCanvasId, point, currentToken: historyManager.getStateToken() })` の結果を当てるだけ（`'setOpen'` → `#exportBaseline = baselineToken` と `#setCanvasMark(canvasId, unexported)`、`'clear'` → `#setCanvasMark(canvasId, false)`、`'keep'` → 何もしない）。どのキャンバスをどう扱うかの分岐は `CanvasLibrary` に書かない。印が変わったら通知する。rejectしない・例外を投げない。
*   **消す**（`#forgetCanvases`）：消したキャンバスの印もメモリから除き、変わったら書く。
*   **保存データの消去**：`beginErase()` には触れない（消去中は書かない。成功で読み込み直す。`clearAll` が `meta` ごと消す）。

### 要件4: ブラウザ内に覚える
*   `CanvasStorage`：`STORAGE_CONFIG` に `unexportedCanvasIdsKey: 'unexportedCanvasIds'` を足し（`databaseVersion` は1のまま）、`getUnexportedCanvasIds()`（無ければ `null`。検証は呼ぶ側）と `setUnexportedCanvasIds(ids)` を足す（`getCollapsedNodeIds`・`setCollapsedNodeIds` と同じ形）。`clearAll` の JSDoc の「消すもの」に書き足す（処理は今の `meta` の `clear()` のまま）。
*   `CanvasLibrary.start()`：今の読み出しの並び（`getProjectLastOpenedIds` の後）で `getUnexportedCanvasIds()` を読み、`readUnexportedCanvasIds(raw, 検証を通った記録の識別子)`（`UnexportedMarkRules`。配列でなければ空、文字列で記録にある識別子だけ）を `#unexportedIds` にする。読み出しの失敗はほかと同じ `'unavailable'`。
*   `#saveUnexportedIds()`：`'unavailable'`・`#isErasing` なら書かない。`#summaries` にある識別子だけの配列を `setUnexportedCanvasIds` へ渡し、完了は待たない（`#saveCollapsed` と同じ形。同期の例外・reject は `console.warn` のみ）。

### 要件5: 「保存データをすべて消去する」の確認
*   `UnexportedMarkRules.listUnexportedCanvases({ tree, canvases, unexportedIds })` → `Array<{ projectName, canvasName }>`。並びは `CanvasTreeRules.listProjects` のプロジェクトの順 → 各プロジェクトの `buildCanvasTreeRows({ collapsedIds: [], openCanvasId: null, projectId })` のキャンバスの行の順（閉じている印に関係なく全部を開いた並び）。印のあるキャンバスだけ。
*   `CanvasLibrary.listUnexportedCanvases()`（照会。状態を変えない）：読み込み中は空、それ以外は上の関数に `#tree`・`#namedCanvases()`・`#unexportedIds` を渡した結果。
*   **文面の組み立ては状態を持たない関数**：`CanvasPalette.js` のモジュールに、`ZIP_NOTICE_NAME_LIMIT`・`joinZipNoticeNames`（`CanvasPalette.js:19-36`）と同じ形で、定数 `ERASE_UNEXPORTED_NAME_LIMIT = 10` と状態を持たない関数 `buildEraseUnexportedLead(unexported)` を置く（クラスの外。テストから直接 import できるよう名前付きで export する。`palette/` は何も import しないのは変わらない）。
    *   `buildEraseUnexportedLead(unexported)` → `string`。引数が配列でない・0件なら空文字列。1件以上なら次の行を `\n` でつないだ文字列（引数を書き換えない）：
    ```
    編集後に書き出していないキャンバスがあります（n個）。
    プロジェクト名 / キャンバス名      ← 1行に1つ。先頭から10個まで
    ほかm個                            ← 10個を超えたときだけ（m＝残りの数）
    ```
    *   名前は `textContent` ではないが `window.confirm` の文字列なので HTML として解釈されない。
*   `CanvasPalette.confirmEraseSavedData(unexported)`：`buildEraseUnexportedLead(unexported)` を呼び、空でなければ1回目の文面を「その戻り値 + `\n\n`（空行）+ 今の1回目の文面」にして `window.confirm` を出すだけ（10個に切る・「ほかm個」・行をつなぐ処理をメソッドの中に書かない）。空なら今の文面のまま。2回目は今のまま。
*   `main.js`：`SavedDataEraser` の `confirmErase` を `() => canvasPalette.confirmEraseSavedData(canvasLibrary.listUnexportedCanvases())` にする（`SavedDataEraser.js` は変えない。`confirmErase` は今のまま引数なしで呼ばれ、`true`/`false` を返す）。
*   判定・並べ方は `UnexportedMarkRules` のテスト、文面と10個の区切りは `CanvasPalette.test.js` で `buildEraseUnexportedLead` を直接 import して `node --test` で確かめる。`confirmEraseSavedData` は文面の先頭に付くこと・0件で今の文面のままを `window.confirm` の仮の値（既存の書き方）で確かめる。

### 書き出し・開く・ドロップの手順（口を呼ぶだけ）
*   `CanvasFileOperations.exportSprite()`：受理後、`model.getItems()` と同じ同期区間で `canvasLibrary.captureExportPoint()`。ダウンロードが例外なく返ったら（今の `return true` の前）、別の `try` で `canvasLibrary.markExported([point.canvasId], point)`（例外は `console.warn` のみで結果は `true` のまま。`point.canvasId` が `null` でも呼んでよい（`markExported` が無視する））。失敗時は呼ばない。行の📤（`exportCanvasSprite`）は `exportSprite()` を通るのでそのまま（開いた直後の状態が基準になる）。図形0個の空の JS も同じ。
*   `CanvasFileOperations.exportContainerZip()`：押した時点（`openCanvas: { id, items: model.getItems() }` を作るのと同じ所。最初の `await` より前）で `captureExportPoint()`。`result.downloaded` が真なら、別の `try` で `markExported(result.exportedCanvasIds（配列でなければ空）, point)`。`downloaded` が偽・例外では呼ばない。
*   `CanvasZipExporter`：結果 `ZipExportResult` に `exportedCanvasIds: string[]`（zip に全部を入れたキャンバスの識別子。zip の中の並び順）を足す：開いているキャンバスの項目と、`classifyStoredCanvas` が `'empty'`・`'all'` の項目。`'partial'`・`'unreadable'`・`'unavailable'` で絞られて一覧に無いキャンバスは入れない。`downloaded: false` のときは空。分け方は今の `classifyStoredCanvas` の結果をそのまま使う（数え直さない）。
*   `CanvasFileOperations.openFile()`：`const fileCanvasName = fileIO.toCanvasName(fileName)` を最初の候補にし（今の `candidate` の初めの値と同じ）、`createCanvasFromShapes(check.name, result.items, { fileCanvasName })` で渡す。上書きは今のまま（印は `CanvasLibrary` が外す）。
*   `CanvasDropImporter.#runCanvasStep`：同じく `fileCanvasName = fileIO.toCanvasName(fileIO.getFileName(step.file))` を最初の候補にし、`createCanvasWithoutOpening(parentId, check.name, outcome.items, { fileCanvasName })`。上書き・最後の1つを開くは今のまま。
*   `exportPng` は印に触れない（変えない）。

### 要件6: 変えないこと（確認）
*   `beforeunload`・`hasUnsavedChanges`・`issue`・自動保存の予約と書き込み・記録の形・`HistoryManager` のふるまい・作業データと書き出しの形式と版・データベースの版・zip の中身とファイル名・PNG の出力・下絵・ドロップの受け口は変えない。
*   各タスクの後に `node --test`（`fail 0`）と `node tools/check-rules.js`（終了コード0）が通ること。行の斜体・`*` の見た目と `window.confirm` の実際の表示は、REQ の「テストプレイで確かめること」1〜12で発注者が確かめる。

### タスクの分け方（各タスクの終わりで `node --test` が `fail 0`、`node tools/check-rules.js` が終了コード0）
*   下の層から：履歴の識別（タスク1）→ 行の形（タスク2）→ 印の規則（タスク3）→ 保存先（タスク4）→ テストの偽の保存先（タスク5。タスク6で `CanvasLibrary` が新しい口を呼ぶ前に足しておく）→ `CanvasLibrary`（タスク6〜9。書き出しの口はタスク8）→ zip（タスク10）→ ファイル操作（タスク11）→ ドロップ（タスク12）→ 表示（タスク13）→ つなぐ所（タスク14）→ 資料（タスク15）。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/core/` - `HistoryManager`（状態の識別の照会を足す）
    *   `./js/edit/` - `CanvasLibrary`（印の状態と基準の持ち主）、`UnexportedMarkRules`（新規。印の決め方・消去の確認の並べ方）、`CanvasTreeRules`（行の形に `unexported`）、`CanvasZipExporter`（zip に全部を入れたキャンバスの識別子を返す）、`CanvasFileOperations`（書き出しの後に口を呼ぶ・開く（ファイル）の名前を渡す）、`CanvasDropImporter`（ファイルから求めた名前を渡す）
    *   `./js/io/` - `CanvasStorage`（`meta` のキー `unexportedCanvasIds` の読み書き）
    *   `./js/palette/` - `CanvasPalette`（行の `*`・斜体、消去の確認の文面。文面の組み立てはモジュールの状態を持たない関数 `buildEraseUnexportedLead`）
    *   `./index.html` - `.canvas-row-open.is-unexported` の CSS
    *   `./js/main.js` - `confirmErase` の配線
    *   `./test/` - `test/core/HistoryManager.test.js`・`test/edit/UnexportedMarkRules.test.js`（新規）・`test/edit/CanvasTreeRules.test.js`・`test/edit/CanvasLibrary.mark.test.js`（新規）・`test/edit/CanvasLibrary.*.test.js` と `test/edit/InsertTarget.flow.test.js` の偽の保存先・`test/edit/CanvasZipExporter.test.js`・`test/edit/CanvasFileOperations.*.test.js`・`test/edit/CanvasDropImporter.test.js`・`test/palette/CanvasPalette.test.js`
*   **関連する論理クラス**: `HistoryManager`、`CanvasLibrary`、`CanvasStorage`、`CanvasFileOperations`、`CanvasZipExporter`、`CanvasDropImporter`、`CanvasPalette`、規則の関数のファイル `UnexportedMarkRules`・`CanvasTreeRules`・`CanvasZipRules`（読むだけ）・`CanvasNameRules`（`normalizeName` を使うだけ）

### 参照する責務
*   **層の地図・import の向き（`PROJECT_ARCHITECTURE.md` 1章から抜粋）**：
    *   本線は `main.js → edit/ → io/ → core/ → shapes/` の一方向。`js/edit/ -> js/edit/` は表で許される。`js/edit/ -> js/io/` は出元だけ `CanvasFileOperations ShapeExtentReader CanvasLibrary ClipboardController ShapeInserter SnapshotAdapter`。`js/edit/ -> js/core/` は出元が表に挙げたファイルだけ（`CanvasLibrary`・`UnexportedMarkRules` は挙がっていないので、`core/` を import しない。`HistoryManager` は注入で受け取る）。`js/core/ -> js/core/` のみ（`core/` は `io/` を import しない）。`js/palette/ -> なし`（何も import しない）。
    *   `edit/`：`io/`・`core/` の機能を組み合わせて図形一式を扱う手順。DOM・図形種別の分岐・図形固有のプロパティ名・図形のid形式・操作モードを知らない。状態を持つ依存（`VectorModel`・`HistoryManager`・`CanvasStorage` など）は注入で受け取る。
    *   `io/`：保存先（IndexedDB のキャンバスの記録・キャンバスの一覧の構成と下絵の記録・localStorage）の読み書きとすべて消す口など。
    *   `palette/`：自己完結するUI部品（DOM操作専任）。受け取るのは注入された値とコールバックのみ。
    *   `edit/` 内の import は、表で照らせない判断の要る向き（監査で見る）として形が列挙されている（`CanvasLibrary` が `CanvasTreeRules`・`CanvasNameRules` を、`CanvasZipExporter` が `CanvasZipRules` を、`CanvasDropImporter` が `CanvasDropRules` を、`CanvasDropRules`・`CanvasNameRules` が `CanvasTreeRules` を import する形など）。本計画で `CanvasLibrary` → `UnexportedMarkRules`、`UnexportedMarkRules` → `CanvasTreeRules` の形が増える（資料への反映はタスク15）。
*   **責務の持ち主（2章から抜粋）**：
    *   履歴の積み方 → `js/core/HistoryManager.js` の `beginEdit`・`commitEdit` だけ。
    *   画面の配置の値 → `index.html` の `:root`・`body` のカスタムプロパティだけ。画面の配色 → `index.html` の配色の定義だけ（本計画の CSS は `font-style` だけで、色・寸法の値を持たない）。
    *   作業データの形式とその版 → `DocumentSerializer` だけ。スプライトデータ形式 → `SpriteSerializer` だけ（どちらも変えない）。
    *   再描画・UI同期のきっかけ → `main.js` の `renderCurrentState` と各 `sync*` 関数など（パレットの同期は今の `canvasFileOperations.onChange` → `canvasPalette.render` の1経路）。
    *   キャンバスの一覧の木（親子・並び・一覧の行・プロジェクトの一覧の並びなど）の規則 → `js/edit/CanvasTreeRules.js` だけ（構成の状態は `CanvasLibrary` だけが持つ）。
    *   保存データをすべて消す手順 → `js/edit/SavedDataEraser.js` だけ。
    *   キャンバス・プロジェクト・フォルダの名前の正規化と同じ名前の判定 → `js/edit/CanvasNameRules.js` だけ（書き出すファイル名の比べ方の元は `DocumentFileIO.toCanvasNameKey`）。
    *   キャンバスを zip に入れるときのパスの一覧 → `js/edit/CanvasZipRules.js` の `listCanvasZipEntries` だけ（zip に入れる／入れない の分け方は `classifyStoredCanvas`）。
*   **各ファイルの先頭の責務定義（抜粋）**：
    *   `HistoryManager.js`：編集操作の履歴（スナップショットの前後の組の列・取り消し/やり直しの位置・上限）の保持と、記録・取り消し・やり直し・リセット・可否の照会。DOM・図形種別・作業データの中身を知らない。→ タスク1で「今の状態の識別の照会」を責務の行に足す。
    *   `CanvasLibrary.js`：キャンバス一覧の管理（起動時の復元・開く・新規作成・上書き・名前の変更・削除・切り替え処理・自動保存・保存失敗の状態）と、プロジェクト・フォルダの構成の状態とその操作、ドロップ読み込みのための口、書き出しのための照会。DOMに触れない。→ タスク6で「書き出していない変更の印（キャンバスごとの印・開いているキャンバスの基準）の状態と保存先への読み書き」を責務の行に足す（3行以内を守る）。
    *   `CanvasTreeRules.js`：キャンバスの一覧の木の規則（構成の読み取り・親・子孫・並び・一覧の行・プロジェクトの一覧・候補・落とし先・構成の変更）を、状態を持たない関数として提供。DOM・保存先・名前の比べ方を知らず、何も import しない。
    *   `UnexportedMarkRules.js`（新規）：書き出していない変更の印の決め方（開いているキャンバスの印・作ったキャンバスの印・書き出したキャンバスの印と基準の扱い）と、保存先から読んだ印の検証と、消去の確認に並べる印のあるキャンバスの並べ方を、状態を持たない関数として提供。DOM・保存先を知らず、import は `CanvasTreeRules` だけ。
    *   `CanvasStorage.js`：ブラウザ内保存先（IndexedDB）へのキャンバス記録・最後に開いていたキャンバス・構成と開閉の読み書き。importを持たない。→ タスク4で「書き出していない変更の印」を責務の行に足す。
    *   `CanvasFileOperations.js`：開く・インポート・出力（JS・PNG）の組み立て、zip・ドロップの受理・処理中・知らせ、パレットの状態の合成。DOMに触れない。import は `DocumentSerializer`・`SpriteSerializer`・`CodeExporter`・`FileContentReader` のみ（増やさない）。
    *   `CanvasZipExporter.js`：zip の手順。DOM に触れない。受理・処理中・知らせは持たない。import は `CanvasZipRules` だけ（増やさない）。
    *   `CanvasDropImporter.js`：ドロップの読み込みの手順。DOM に触れない。import は `CanvasDropRules` だけ（増やさない）。
    *   `SavedDataEraser.js`：保存データをすべて消去する手順。何も import しない（本計画では変えない）。
    *   `CanvasPalette.js`：キャンバスパレットの DOM 操作を担う自己完結UI部品。import を持たない。文言の対応表はこのファイルにだけ持つ。名前は `textContent` で設定し `innerHTML` を使わない。知らせの文面の組み立ては、クラスの外の状態を持たない関数（今は `ZIP_NOTICE_NAME_LIMIT`・`joinZipNoticeNames`）に置く形がある（タスク13で `buildEraseUnexportedLead` を同じ形で足す）。
*   **守る決まり（`CanvasLibrary` のクラスJSDocから抜粋）**：「非同期保存と切り替えの順序の保証」「保存に失敗した変更の保持」「処理中の直列化」「`#isSwitching`（自動保存の予約を止める区間）」「公開メソッドのPromise は reject しない」。印の書き込みはこれらの状態（`#pendingSaveCanvasId`・`#inFlightSave`・`#isSwitching`・`#hasUnsaved`・`#isBusy`・`#unplacedCanvasIds`・`issue`）に触れない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章の層の地図の `io/` の行：保存先の中身の括弧に「書き出していない変更の印」を足す（例：「保存先（IndexedDB のキャンバスの記録・キャンバスの一覧の構成（プロジェクト・フォルダ・置き場所・開閉）・書き出していない変更の印と下絵の記録・localStorage）」）。
*   1章の「表で照らせない、判断の要る向き」の `edit/` 内の import の項：「キャンバスの一覧の管理 `CanvasLibrary` が印の規則 `UnexportedMarkRules` を、`UnexportedMarkRules` が木の規則 `CanvasTreeRules` を import する形」を足す。`import-rules` の表は変えない（`js/edit/ -> js/edit/` は表で許されている）。
*   2章の責務の持ち主に1行足す（「概念 → 持ち主のファイル」の1行。持ち主が分かれる部分の参照だけを括弧に入れ、ファイルをまたぐ決まりは書かない）：「書き出していない変更の印（キャンバスごとの印・開いているキャンバスの基準）の状態とその保存先への読み書き → `js/edit/CanvasLibrary.js` だけ（印の決め方と消去の確認に並べる順は `js/edit/UnexportedMarkRules.js`、取り消しの履歴の上の今の状態の見分けは `js/core/HistoryManager.js` の `getStateToken`）」。

## 3. タスクリスト
*   [x] タスク1: 取り消しの履歴の上の今の状態の識別（`HistoryManager.getStateToken()`）
    *   **監査** : あり（`core/` の履歴の新しい仕組み。今のふるまいを変えないことの確認が要る）
    *   **対象ファイル** :
        *   `./js/core/HistoryManager.js` :（更新）
        *   `./test/core/HistoryManager.test.js` :（更新。テストを足す）
    *   **作業内容** :
        *   2章「最初に決めること1」のとおり、`#nextSerial`・`#originSerial`・エントリの `serial` と `getStateToken()` を足す。新しいエントリ・畳んだエントリは新しい番号、往復して取り除いたときは位置が戻るだけ、上限で捨てたら `#originSerial` を捨てたうちの最後の番号に、`clear()` は常に新しい `#originSerial`（通知の条件は今のまま）。
        *   記録・畳み方・上限・取り消し・やり直し・`clear` のふるまい、戻り値、`onChange` の通知の条件は変えない。既存の `HistoryManager.test.js` のテストは変えない。
        *   ファイル先頭の責務定義（3行以内）に「今の状態の識別の照会」を足す。`HistoryEntry` の typedef に `serial`、`getStateToken` の JSDoc に「何が同じなら同じ値か／二度と戻らない場合（やり直しの履歴を捨てた・畳んだ・上限で捨てた）／作業データを比べない」を書く。クラスJSDocの箇条に1行足す。
        *   テストを足す（偽の `capture`/`restore`）：記録で変わる・取り消しで前の値に戻る・やり直しで記録直後の値に戻る／(1)取り消してから別の編集をすると、同じ位置でも前と違う値／(2)同じまとめの鍵で畳むと値が変わり、取り消し・やり直しでも畳む前の値に戻らない、往復して取り除いたら1つ前の値／(3)`HISTORY_LIMIT`を超えて最古を捨てた後、全部取り消すと捨てた最後のエントリの値（基準が捨てた所より前なら戻らない）／`restore` が `false` のとき値が変わらない／`clear()` で新しい値（前のどの値とも違う）／記録しなかった `commitEdit`（前後が同じ）で値が変わらない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク2: 一覧の行に印（`CanvasTreeRules.buildCanvasTreeRows` の `unexportedIds`・行の `unexported`）
    *   **監査** : あり（一覧の行の形の変更）
    *   **対象ファイル** :
        *   `./js/edit/CanvasTreeRules.js` :（更新）
        *   `./test/edit/CanvasTreeRules.test.js` :（更新。テストを足す・行の形の変化で落ちるテストがあれば直す）
    *   **作業内容** :
        *   `CanvasTreeRow` の typedef に `unexported`（書き出していない変更の印があるか。フォルダは偽）を足す。`buildCanvasTreeRows` に引数 `unexportedIds`（`Iterable<string>`。省略時は空）を足し、キャンバスの行は含まれていれば真、フォルダの行は偽にする。JSDoc を直す。ほかの関数・並び・判定は変えない。
        *   テスト：印のあるキャンバスの行だけ `unexported` が真、フォルダの行は偽、省略時はすべて偽。
        *   `CanvasPalette.js` の重複した typedef は、タスク13で揃える（このタスクでは触れない）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク3: 印の規則（`edit/UnexportedMarkRules.js` 新規）
    *   **監査** : あり（新しい規則のファイル）
    *   **対象ファイル** :
        *   `./js/edit/UnexportedMarkRules.js` :（新規）
        *   `./test/edit/UnexportedMarkRules.test.js` :（新規）
    *   **作業内容** :
        *   先頭の責務定義（3行以内。2章「参照する責務」の `UnexportedMarkRules.js` の文）。import は `./CanvasTreeRules.js` の `listProjects`・`buildCanvasTreeRows` だけ。
        *   `resolveOpenCanvasMark({ baselineToken, currentToken })`・`resolveCreatedCanvasMark({ createdName, fileCanvasName })`・`resolveExportedMark({ canvasId, openCanvasId, point, currentToken })`（2章「要件2・3」。`resolveExportedMark` は `'setOpen'`・`'clear'`・`'keep'` の3通りを返し、`'setOpen'` の印は `resolveOpenCanvasMark` で決める。戻り値の typedef を置く）、`readUnexportedCanvasIds(raw, canvasIds)`（`raw` が配列でなければ空の `Set`。文字列で `canvasIds` にあるものだけ）、`listUnexportedCanvases({ tree, canvases, unexportedIds })`（2章「要件5」の並び）。どれも引数を書き換えない。各関数の JSDoc に判定の表・並びの決まりを書く（基準が無ければ印あり・中身を比べない、ファイルから求めた名前と違えば印あり、書き出したキャンバスの3通りの分け方、など）。
        *   テスト：基準が `null`／同じ／違う。`fileCanvasName` が `null`／同じ名前／違う名前。`resolveExportedMark`：開いていて `point.canvasId` と同じ（今の状態が `point.historyToken` と同じなら `unexported` 偽、違えば真。`baselineToken` は `point.historyToken`）／開いていなくて `point.canvasId` と違う（`'clear'`。`openCanvasId`・`point.canvasId` が `null` のときも）／開いているが `point.canvasId` と違う（`'keep'`）／`point.canvasId` だが今は開いていない（`'keep'`）／引数を書き換えない。`readUnexportedCanvasIds` の配列でない・文字列でない・記録に無い識別子。`listUnexportedCanvases` のプロジェクトの並び（名前順）→ 中の全部を開いた並び（フォルダの中・閉じている印に関係なく）、印の無いキャンバス・フォルダは出ない、空なら空。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する（`edit/` 内の import の形が増える。2章の更新予定に記載済み）。
*   [x] タスク4: 保存先に印の読み書き（`CanvasStorage`）
    *   **監査** : あり（保存の形の追加）
    *   **対象ファイル** :
        *   `./js/io/CanvasStorage.js` :（更新）
    *   **作業内容** :
        *   `STORAGE_CONFIG` に `unexportedCanvasIdsKey: 'unexportedCanvasIds'`（JSDoc の箇条と `@type` も）。`databaseVersion` は1のまま。
        *   `getUnexportedCanvasIds()`（無ければ `null`。検証は呼ぶ側）・`setUnexportedCanvasIds(ids)` を `getCollapsedNodeIds`・`setCollapsedNodeIds` と同じ形で足す（`#runTransaction` を通す。呼び出し時点で同期的にトランザクションを作る）。
        *   先頭の責務定義・`clearAll` の JSDoc の「消すもの」に「書き出していない変更の印」を足す（`clearAll` の処理は変えない）。
        *   `CanvasStorage` は `indexedDB` に依存するのでテストを置かない（資料3章の「テストを置かないもの」に準じる。既存も無い）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する（`io/` の行。記載済み）。
*   [x] タスク5: テストの偽の保存先に印の口を足す
    *   **監査** : あり（12ファイルをまたぐ変更で、各偽の保存先の形に合わせる判断が要る。タスク6より前に入れて、各タスクの後に `node --test` が通るようにする）
    *   **対象ファイル** :
        *   `./test/edit/CanvasLibrary.collapse.test.js`・`./test/edit/CanvasLibrary.drop.test.js`・`./test/edit/CanvasLibrary.erase.test.js`・`./test/edit/CanvasLibrary.items.test.js`・`./test/edit/CanvasLibrary.overwrite.test.js`・`./test/edit/CanvasLibrary.project.test.js`・`./test/edit/CanvasLibrary.tree.test.js`・`./test/edit/CanvasLibrary.treeCanvas.test.js`・`./test/edit/CanvasLibrary.treeNames.test.js`・`./test/edit/CanvasLibrary.treeNodes.test.js`・`./test/edit/CanvasLibrary.zip.test.js`・`./test/edit/InsertTarget.flow.test.js` :（更新）
    *   **作業内容** :
        *   各ファイルの偽の保存先（`createFakeStorage` など、`getCollapsedNodeIds` を持つオブジェクト）に、`getUnexportedCanvasIds: () => Promise.resolve(null)` と、渡された値を控えて解決する `setUnexportedCanvasIds(ids)` を足す（偽の保存先がほかの値を状態に持つ形なら同じ形に合わせる。既存のテストの中身・期待値は変えない）。足した関数にも JSDoc（`@param`・`@returns`）を付ける。
        *   `node --test` が今と同じ件数で `fail 0` のこと。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク6: `CanvasLibrary` の印の状態・保存・一覧の行・照会
    *   **監査** : あり（状態と保存の仕組みの追加）
    *   **対象ファイル** :
        *   `./js/edit/CanvasLibrary.js` :（更新）
        *   `./test/edit/CanvasLibrary.mark.test.js` :（新規）
    *   **作業内容** :
        *   `#unexportedIds`・`#exportBaseline`（タスク7・8で使う。ここでは `null` で宣言だけでもよい）を足す。import に `./UnexportedMarkRules.js`（`readUnexportedCanvasIds`・`listUnexportedCanvases`。タスク7で `resolveOpenCanvasMark`、タスク8で `resolveExportedMark`、タスク9で `resolveCreatedCanvasMark` を足す）。
        *   `start()`：今の読み出しの並び（`getProjectLastOpenedIds` の後）で `getUnexportedCanvasIds()` を読み、検証を通った記録の識別子で `readUnexportedCanvasIds` して `#unexportedIds` に入れる（読み出しの失敗は今の `catch` に入り `'unavailable'`）。
        *   `#setCanvasMark(id, value)`（変わったら `#saveUnexportedIds()`。戻り値は変わったか。通知は呼ぶ側）と `#saveUnexportedIds()`（2章「要件4」。`'unavailable'`・`#isErasing` では書かない。`#summaries` にある識別子だけ。完了は待たない。失敗は `console.warn` のみ）。
        *   `#forgetCanvases` で消したキャンバスの印もメモリから除き、変わったら書く。
        *   `getState().rows`：`buildCanvasTreeRows` に `unexportedIds: #unexportedIds` を渡す（`describeContainer` は渡さない）。
        *   公開の照会 `listUnexportedCanvases()`（読み込み中は空。状態を変えない）。
        *   クラスJSDocに「■ 書き出していない変更の印」の節を足す（2章の「最初に決めること2」「要件2・3」「要件4」の決まりのうち、このタスクで入れた所。持つ状態・置き場所（`meta` の1キー・全体を書く・書かない条件・失敗の扱い）・順序の保証を崩さない理由（記録の書き込み・自動保存の状態に触れない）・消したとき）。タスク7〜9で同じ節に書き足す。先頭の責務定義・「依存の制約」の import の列挙・`CanvasLibraryState` の `rows` の説明を直す。
        *   テスト（`test/edit/CanvasLibrary.mark.test.js`。実物の `VectorModel`・`SnapshotAdapter`・`HistoryManager` と偽の保存先（`getUnexportedCanvasIds` で値を返せ、`setUnexportedCanvasIds` の呼び出しを控える）を組み合わせる。既存の `CanvasLibrary.collapse.test.js` の `setup` の形に合わせる）：保存されていた印が `getState().rows` の `unexported` に出る（開いていないプロジェクトのキャンバスも `listUnexportedCanvases()` に出る）／印の記録が無ければ印なし／記録に無い識別子は無視／キャンバスを消すと印が消えて書かれる（書かれた値に消した識別子が無い）／`listUnexportedCanvases()` の並び。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク7: `CanvasLibrary` の基準と、履歴・名前の変更による付け外し
    *   **監査** : あり（順序の保証に関わる区間（`#isSwitching`・切り替え・削除）での新しい判定）
    *   **対象ファイル** :
        *   `./js/edit/CanvasLibrary.js` :（更新）
        *   `./test/edit/CanvasLibrary.mark.test.js` :（更新）
    *   **作業内容** :
        *   2章「要件2・3」の「履歴の変化」「開く・切り替える…」「開いているキャンバスの削除に失敗したとき」「名前の変更」を入れる：`#refreshOpenCanvasMark()`（コンストラクタの `historyManager.onChange` の購読で `#scheduleSave()` に加えて呼ぶ。印は `resolveOpenCanvasMark` で決める）、`#enterCanvas` の手順6で `#exportBaseline` を置く（`clear()` の後）、`#deleteOpenCanvases` の (4) の失敗で `#refreshOpenCanvasMark()`、`renameCanvas` で印を付け（開いているキャンバスなら `#exportBaseline = null`）。書き出しの口（`captureExportPoint`・`markExported`）はタスク8で入れる（このタスクでは触れない）。
        *   `#historyManager` の JSDoc（使うメソッドに `getStateToken`）・コンストラクタの `deps.historyManager` の説明・クラスJSDocの「■ 書き出していない変更の印」（基準・付け外しの表・`#isSwitching` の間は変えない理由・名前の変更の後は取り消しで外れない）・「■ 名前の変更」に印の1行を足す。`requestSave()` の JSDoc に「印に触れない」を足す。
        *   「非同期保存と切り替えの順序の保証」「保存に失敗した変更の保持」「処理中の直列化」に関わる状態（`#pendingSaveCanvasId`・`#inFlightSave`・`#isSwitching`・`#hasUnsaved`・`#isBusy`・`#unplacedCanvasIds`・`issue`）を読むのは `#isSwitching`・`#openCanvasId` の判定だけで、書き換えない。
        *   テスト（実物の履歴で `beginEdit`/`commitEdit` を呼ぶ。基準は印の無いキャンバスを開いた直後の状態）：印の無いキャンバスで編集 → 印、取り消し → 外れる、やり直し → 付く／**(1)** 基準まで取り消してから別の編集 → 付き、取り消しで基準に戻れば外れる（基準の位置の別の中身では外れない）／**(2)** 基準の直後に同じまとめの鍵の編集を2回（畳まれる）→ 付き、取り消し・やり直しで外れない／**(3)** 基準の後に `HISTORY_LIMIT` を超える編集 → 全部取り消しても外れない（基準が捨てた所より後なら戻ると外れる）／`requestSave()` だけでは付かない（`model` のフォルダの開閉）／名前の変更で付き（開いていないキャンバスも）、取り消しでは外れない、同じ名前では付かない／印のあるキャンバスを開き直すと取り消しで外れない、印の無いキャンバスを開いて編集 → 取り消しで外れる／印が変わると `onChange` が呼ばれる／書いた値（`setUnexportedCanvasIds`）が最新のメモリと同じ。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク8: `CanvasLibrary` の書き出しの口（`captureExportPoint`・`markExported`）
    *   **監査** : あり（書き出した時点の基準を置く新しい口。処理中の直列化に頼る前提がある）
    *   **対象ファイル** :
        *   `./js/edit/CanvasLibrary.js` :（更新）
        *   `./test/edit/CanvasLibrary.mark.test.js` :（更新）
    *   **作業内容** :
        *   2章「要件2・3」の「書き出し」を入れる：typedef `ExportPoint`（`{ canvasId: string|null, historyToken: number }`）、公開の口 `captureExportPoint()`（同期・照会。状態を変えない）・`markExported(canvasIds, point)`（同期）。import に `resolveExportedMark` を足す。
        *   `markExported` は、読み込み中なら何もしない。一覧にある識別子ごとに `resolveExportedMark({ canvasId, openCanvasId: #openCanvasId, point, currentToken: historyManager.getStateToken() })` を呼び、結果を当てるだけ（`'setOpen'` → `#exportBaseline = baselineToken` と `#setCanvasMark(canvasId, unexported)`、`'clear'` → `#setCanvasMark(canvasId, false)`、`'keep'` → 何もしない）。開いている／開いていない・`point.canvasId` と同じかの分岐を `CanvasLibrary` に書かない。印が変わったら1回通知する。rejectしない・例外を投げない。
        *   `captureExportPoint`・`markExported` の JSDoc に呼ぶ側の決まり（書き出す中身（`model.getItems()`）を取るのと同じ同期区間で `captureExportPoint` を呼ぶ、書き出しに成功したときだけ `markExported` を呼ぶ、処理中は切り替え・名前の変更を受け付けないことに頼る）を書く。クラスJSDocの「■ 書き出していない変更の印」に書き出しの行を足す。「順序の保証」に関わる状態（`#pendingSaveCanvasId`・`#inFlightSave`・`#isSwitching`・`#hasUnsaved`・`#isBusy`・`#unplacedCanvasIds`・`issue`）を書き換えない。
        *   テスト（`test/edit/CanvasLibrary.mark.test.js`）：書き出し（`captureExportPoint` → `markExported`）で外れ、続けて編集 → 付く、取り消し → 外れる／`captureExportPoint` の後 `markExported` の前に編集していれば印は残り、`point` の時点まで取り消すと外れる／開いていないキャンバスは `markExported` で外れる／`markExported([null], point)`（書き出した時点で開いているキャンバスが無かった）・一覧に無い識別子では何も変えない／`captureExportPoint` が状態を変えない／印が変わると `onChange` が呼ばれ、変わらなければ呼ばれない／書いた値（`setUnexportedCanvasIds`）が最新のメモリと同じ。分け方そのもの（3通り）はタスク3の `resolveExportedMark` のテストで確かめる。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク9: `CanvasLibrary` の作る・上書きの経路の印
    *   **監査** : あり（新規作成・開く（ファイル）・上書き・ドロップの口の手順の変更）
    *   **対象ファイル** :
        *   `./js/edit/CanvasLibrary.js` :（更新）
        *   `./test/edit/CanvasLibrary.mark.test.js` :（更新）
    *   **作業内容** :
        *   2章「要件2・3」の「新しく作る」「上書き」を入れる：`#createAndEnter` の引数 `fileCanvasName = null`（要約の登録の直後に `resolveCreatedCanvasMark` で印を決める。`#discardCreatedCanvas` で印も除く）、`createCanvasFromShapes(rawName, items, options = {})` の `options.fileCanvasName`、`createCanvasWithoutOpening(parentId, rawName, items, options = {})` の `options.fileCanvasName`（書けて要約へ入れたときだけ印を決める）、`'unavailable'` の起動のメモリ上の「無題 1」に印（`#issue` を `'unavailable'` にした後なので書かない）、`overwriteCanvasFromShapes` の入れ替えの直後に `#markOpenCanvasAsFile()`（印を外し `#exportBaseline = getStateToken()`）、`overwriteCanvasInPlace` の書けた後に印を外す。
        *   各メソッドの JSDoc（引数 `options`・印の扱い）とクラスJSDocの「■ 開く（ファイル）」「■ 上書き」「■ ドロップの読み込みの口」「■ 書き出していない変更の印」に印の行を足す。
        *   テスト：＋キャンバス（`createCanvas`）・＋プロジェクト・起動時に記録が無いときの「無題 1」・最後のキャンバスを消した後の「無題 n」に印／`createCanvasFromShapes(name, items, { fileCanvasName: name })` は印なしで、取り消しの基準は開いた直後（編集 → 取り消しで外れる）／`fileCanvasName` と違う名前は印あり／`createCanvasWithoutOpening` も同じ（作れなかったときは印の記録が増えない）／`overwriteCanvasFromShapes`（開いているキャンバス自身・別のキャンバス）で印が外れる／`overwriteCanvasInPlace`（開いていないキャンバス）で印が外れる、失敗では変わらない／確認で「いいえ」で中止したら印の集合に残らない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク10: zip に全部を入れたキャンバスの識別子（`CanvasZipExporter`）
    *   **監査** : あり（結果の形の変更）
    *   **対象ファイル** :
        *   `./js/edit/CanvasZipExporter.js` :（更新）
        *   `./test/edit/CanvasZipExporter.test.js` :（更新）
    *   **作業内容** :
        *   `ZipExportResult` に `exportedCanvasIds: string[]` を足す（2章「書き出し・開く・ドロップの手順」）。開いているキャンバスの項目と、`classifyStoredCanvas` が `'empty'`・`'all'` の項目の識別子を zip の中の並び順に。`downloaded: false` は空。手順の JSDoc（手順6・8）を直す。分け方は今の `classifyStoredCanvas` の結果だけを使う。
        *   テスト：結果を `deepEqual` で見ているテストを新しい形に直す。全部読めた・空・一部・読めない・開いているキャンバス・`'unavailable'` で絞られた場合の `exportedCanvasIds`。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク11: 書き出しの後に印を外す口を呼ぶ・開く（ファイル）の名前を渡す（`CanvasFileOperations`）
    *   **監査** : あり（ファイルをまたぐ手順の変更）
    *   **対象ファイル** :
        *   `./js/edit/CanvasFileOperations.js` :（更新）
        *   `./test/edit/CanvasFileOperations.export.test.js`・`./test/edit/CanvasFileOperations.rowExport.test.js`・`./test/edit/CanvasFileOperations.zip.test.js`・`./test/edit/CanvasFileOperations.elements.test.js`・`./test/edit/CanvasFileOperations.items.test.js`・`./test/edit/CanvasFileOperations.source.test.js`・`./test/edit/CanvasFileOperations.conflict.test.js`・`./test/edit/CanvasFileOperations.test.js`・`./test/edit/CanvasFileOperations.png.test.js` :（更新。偽の `canvasLibrary` に口を足す・テストを足す。必要なファイルだけ）
    *   **作業内容** :
        *   2章「書き出し・開く・ドロップの手順」の `exportSprite`・`exportContainerZip`・`openFile` を入れる。印を自分で持たない（`canvasLibrary.captureExportPoint()`・`markExported()` を呼ぶだけ）。成功の判定は今の `exportSprite`（ダウンロードの例外なし）・`exportContainerZip`（`downloaded`）のまま。`markExported` の例外は別の `try` で `console.warn` のみ（書き出しの結果・知らせを変えない）。`exportPng` は変えない。
        *   `#canvasLibrary` の JSDoc（使う口）・コンストラクタの `deps.canvasLibrary` の説明・クラスJSDocの「■ 出力（JS）」「■ 行からの出力（JS）」「■ zipで保存」「■ 開く（ファイル）」に印の行を足す（「自動保存の契機にならない」等の今の行は保つ）。
        *   テスト：偽の `canvasLibrary` に `captureExportPoint`（決まった値を返す）・`markExported`（呼び出しを控える）を足す（`exportSprite`・`exportCanvasSprite`・`exportContainerZip` を通るテストのファイル）。出力（JS）の成功で `markExported([開いている識別子], point)`、失敗・不受理で呼ばない、行の📤で開けなかったときに呼ばない／zip の `downloaded` 真で `exportedCanvasIds` を渡す、偽・例外で呼ばない、`point` は最初の `await` より前に取る／出力（PNG）で呼ばない／開く（ファイル）で `createCanvasFromShapes` の第3引数が `{ fileCanvasName: toCanvasName(ファイル名) }`（リネームの後も同じ値）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク12: ドロップで作るときにファイルから求めた名前を渡す（`CanvasDropImporter`）
    *   **監査** : あり（ファイルをまたぐ手順の変更）
    *   **対象ファイル** :
        *   `./js/edit/CanvasDropImporter.js` :（更新）
        *   `./test/edit/CanvasDropImporter.test.js` :（更新）
    *   **作業内容** :
        *   `#runCanvasStep` で `fileCanvasName = fileIO.toCanvasName(fileIO.getFileName(step.file))` を最初の候補にし、`createCanvasWithoutOpening(parentId, check.name, outcome.items, { fileCanvasName })` で渡す（2章「書き出し・開く・ドロップの手順」）。ほかの手順・上書き・最後の1つを開くは変えない。印を自分で持たない。
        *   `#runCanvasStep` の JSDoc とクラスJSDocの「依存の制約」（`createCanvasWithoutOpening` の第4引数）に1行足す。
        *   テスト：作るとき第4引数が `{ fileCanvasName: ファイルから求めた名前 }`（ぶつからない・［リネーム］・「残りも同じにする」の番号付きの名前のどれでも同じ値）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク13: 一覧の `*`・斜体と消去の確認の文面（`CanvasPalette`・`index.html`）
    *   **監査** : あり（表示と文面の変更）
    *   **対象ファイル** :
        *   `./js/palette/CanvasPalette.js` :（更新）
        *   `./index.html` :（更新。CSS 1規則）
        *   `./test/palette/CanvasPalette.test.js` :（更新）
    *   **作業内容** :
        *   2章「要件1」「要件5」のとおり：`#createRowParts` のキャンバスの名前のボタンに `row.unexported` で `*` と `is-unexported`（`title` は名前のまま。名前の欄の初めの値は今のまま）。重複した typedef `CanvasTreeRow` に `unexported`。
        *   消去の確認の文面：`ZIP_NOTICE_NAME_LIMIT`・`joinZipNoticeNames`（`CanvasPalette.js:19-36`）と同じ形で、モジュールに定数 `ERASE_UNEXPORTED_NAME_LIMIT = 10` と状態を持たない関数 `buildEraseUnexportedLead(unexported)`（クラスの外。名前付きで export する。配列でない・0件なら空文字列、1件以上なら「編集後に書き出していないキャンバスがあります（n個）。」・「プロジェクト名 / キャンバス名」を先頭から10個まで・10個を超えたときだけ「ほかm個」を `\n` でつないだ文字列。引数を書き換えない）を置く。JSDoc に文面の形・上限・空のときを書く。
        *   `confirmEraseSavedData(unexported)` は `buildEraseUnexportedLead(unexported)` を呼び、空でなければ1回目の文面を「戻り値 + `\n\n` + 今の1回目の文面」にして `window.confirm` を出すだけにする（切る・「ほかm個」・つなぐ処理をメソッドの中に書かない）。2回目は今のまま。JSDoc の引数を直し、クラスJSDocの「■ 表示の規則」「保存データをすべて消去するとき」の行を直す。
        *   `index.html`：`.canvas-row-open` の規則の近くに `.canvas-row-open.is-unexported { font-style: italic; }` と、その役割の CSS のコメント（色・寸法の値を持たない）。
        *   テスト：印のあるキャンバスの行の名前のボタンが `名前*`・`className` に `is-unexported`、`title` は名前のまま、印の無い行・フォルダの行は今のまま、名前の欄の初めの値に `*` が無い／`buildEraseUnexportedLead`（`import { CanvasPalette, buildEraseUnexportedLead }` で直接呼ぶ）：配列でない・空なら空文字列、1件・10件（「ほか」なし）・11件以上（先頭10個と `ほかm個`）の文面と並び、引数を書き換えない／`confirmEraseSavedData`（`window.confirm` の仮の値。既存の書き方）：引数なし・空なら今の文面（既存のテストはそのまま通る）、1件以上なら1回目の文面が `buildEraseUnexportedLead` の戻り値 + 空行 + 今の文面、1回目のキャンセルで2回目を出さない。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク14: つなぐ所（`main.js` の `confirmErase`）
    *   **監査** : あり（`CanvasLibrary.listUnexportedCanvases()` を `CanvasPalette.confirmEraseSavedData()` へ渡す、ファイルをまたぐつなぎ）
    *   **対象ファイル** :
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   `SavedDataEraser` の生成の `confirmErase` を `() => canvasPalette.confirmEraseSavedData(canvasLibrary.listUnexportedCanvases())` にし、直前のコメントに「印のあるキャンバスは CanvasLibrary の照会を渡すだけ」を足す。`model.onCollapsedChange(() => canvasLibrary.requestSave())` と `beforeunload` の配線は変えない（確認）。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。
        *   開発資料の記載に影響が出る場合は、資料本体は修正せず、その旨を『開発資料の更新予定』欄に追記する。
*   [x] タスク15: 開発資料の反映（固定タスク）
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確認し、開発資料（`PROJECT_ARCHITECTURE.md`）へ反映する。反映は資料冒頭の記載基準に従い、層の地図・責務の持ち主・ソースの引き方が変わるときだけ、今の形を書く（ファイルの責務・決まり・手順はソースのコメントに書き、Phaseの番号・経緯は書かない）。`import-rules` の表を変えないこと（`node tools/check-rules.js` が終了コード0のまま）。
        *   ※ 実装AIによる開発資料の書き換えは、本ワークフローにおいて原則禁止であるが、この最終タスクのみ明示的な例外とする。
        *   タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 取り消しの履歴の上の今の状態の識別（`HistoryManager.getStateToken()`）
*   **作業内容** :
    *   `HistoryManager` に `#nextSerial`（初期1）・`#originSerial`（初期0）を足し、エントリに `serial` を付けた（新規・畳みは新しい番号、`clear()` は常に新しい `#originSerial`、上限で捨てるときは捨てたうちの最後の番号を `#originSerial` に）。`getStateToken()` を追加（位置>0ならそのエントリの `serial`、0なら `#originSerial`）。
    *   責務定義・クラスJSDoc・`HistoryEntry` typedef・`getStateToken` のJSDocを更新。既存のふるまい・通知条件は変えていない。
    *   `test/core/HistoryManager.test.js` に `getStateToken` のテスト9件を追記（既存テストは未変更）。`node --test` fail 0、`node tools/check-rules.js` 終了コード0。

### タスク2: 一覧の行に印（`CanvasTreeRules.buildCanvasTreeRows` の `unexportedIds`・行の `unexported`）
*   **作業内容** :
    *   `CanvasTreeRow` typedef に `unexported` を追加。`buildCanvasTreeRows` に引数 `unexportedIds`（省略時 `[]`）を足し、キャンバスの行は `Set` に含まれれば真、フォルダの行は常に `false`。JSDoc 更新。並び・判定は未変更。
    *   `test/edit/CanvasTreeRules.test.js` にテスト1件追加（印のキャンバスだけ真・フォルダは偽・省略時すべて偽・Set も可）。`node --test` fail 0（6457件）、`node tools/check-rules.js` 終了コード0。`CanvasPalette.js` の typedef は触れていない（タスク13）。

### タスク3: 印の規則（`edit/UnexportedMarkRules.js` 新規）
*   **作業内容** :
    *   `js/edit/UnexportedMarkRules.js` を新規作成。責務定義3行以内、import は `CanvasTreeRules` の `listProjects`・`buildCanvasTreeRows`（と同ファイルの `NODE_KIND`。行の種類の判定用）。`resolveOpenCanvasMark`・`resolveCreatedCanvasMark`・`resolveExportedMark`（`'setOpen'`/`'clear'`/`'keep'`）・`readUnexportedCanvasIds`・`listUnexportedCanvases` を実装し、typedef `ExportedMarkPoint`・`ExportedMarkResolution`・`UnexportedCanvasItem` と判定表の JSDoc を付けた。
    *   `test/edit/UnexportedMarkRules.test.js` を新規作成（15件）。`node --test` fail 0（6472件）、`node tools/check-rules.js` 終了コード0。

### タスク4: 保存先に印の読み書き（`CanvasStorage`）
*   **作業内容** :
    *   `STORAGE_CONFIG` に `unexportedCanvasIdsKey: 'unexportedCanvasIds'`（JSDoc の箇条・`@type` も）を足した（版は1のまま）。`getUnexportedCanvasIds()`（無ければ `null`）・`setUnexportedCanvasIds(ids)` を `getCollapsedNodeIds`・`setCollapsedNodeIds` と同じ形で追加。先頭の責務定義と `clearAll` の JSDoc に「書き出していない変更の印」を足した（処理は未変更）。テストは置かない。

### タスク5: テストの偽の保存先に印の口を足す
*   **作業内容** :
    *   12ファイル（`CanvasLibrary.{collapse,drop,erase,items,overwrite,project,tree,treeCanvas,treeNames,treeNodes,zip}.test.js`・`InsertTarget.flow.test.js`）の偽の保存先の `getCollapsedNodeIds` の直後に、`getUnexportedCanvasIds: () => Promise.resolve(null)` と `setUnexportedCanvasIds(ids)`（JSDoc 付き）を足した。印の値は開閉の値と同じ持ち方にした：開閉を `let storedCollapsed` に持つ3ファイル（`collapse`・`items`・`InsertTarget.flow`）は `let storedUnexported = null;`、開閉を `state.collapsed` に持つ8ファイル（`drop`・`erase`・`overwrite`・`project`・`tree`・`treeCanvas`・`treeNodes`・`zip`）は `state.unexported: null`。`setUnexportedCanvasIds(ids)` は `ids` をその値に控えて `Promise.resolve()` を返し、`getUnexportedCanvasIds()` はその値を返す（初めは `null`）。`CanvasLibrary.treeNames.test.js` は開閉も控えない（`getCollapsedNodeIds: () => Promise.resolve(null)`・`setCollapsedNodeIds: () => Promise.resolve()`）ので、同じ形に合わせて控えない形（`getUnexportedCanvasIds: () => Promise.resolve(null)`、`setUnexportedCanvasIds` は `Promise.resolve()` を返すだけ）のままとした。既存テストの中身・期待値は未変更。`node --test` fail 0（6472件）、`node tools/check-rules.js` 終了コード0。

### タスク6: `CanvasLibrary` の印の状態・保存・一覧の行・照会
*   **作業内容** :
    *   `CanvasLibrary.js`：`#unexportedIds`（`Set`）・`#exportBaseline`（`null`で宣言だけ。タスク7〜9で使う）を足した。import に `./UnexportedMarkRules.js`（`readUnexportedCanvasIds`・`listUnexportedCanvases`）。`start()` の読み出しの並び（`getProjectLastOpenedIds` の後）で `getUnexportedCanvasIds()` を読み、検証を通った記録の識別子で `#unexportedIds` に入れた（失敗は既存の `catch` の `'unavailable'`）。
    *   `#setCanvasMark(id, value)`（変わったら `#saveUnexportedIds()`。戻り値は変わったか。通知は呼ぶ側）と `#saveUnexportedIds()`（`'unavailable'`・`#isErasing` では書かない。`#summaries` にある識別子だけ。完了は待たない。失敗は `console.warn` のみ）を追加。`#forgetCanvases` は消したキャンバスの印も除き、印が変わったときだけ書く。`getState().rows` に `unexportedIds` を渡した（`describeContainer` は未変更）。公開の照会 `listUnexportedCanvases()`（読み込み中は空）を追加。
    *   JSDoc：先頭の責務定義・「依存の制約」の import の列挙・`CanvasLibraryState.rows` の説明・クラスJSDocの「■ 書き出していない変更の印」の節（持つ状態・置き場所・書き込みの決まり・順序の保証を崩さない理由・起動時・消したとき）を足した。`#setCanvasMark` はこのタスクではまだ呼び出し元が無い（タスク7〜9で使う）。
    *   `test/edit/CanvasLibrary.mark.test.js` を新規作成（7件：保存された印が行・照会に出る／記録なしで印なし／配列でない・記録に無い識別子の無視／読み込み中は空／照会の並び／消すと印が消えて書かれる／印の無いキャンバスを消しても書かない）。`node --test` fail 0（6479件）、`node tools/check-rules.js` 終了コード0。

### タスク7: `CanvasLibrary` の基準と、履歴・名前の変更による付け外し
*   **作業内容** :
    *   `CanvasLibrary.js`：import に `resolveOpenCanvasMark`。`#refreshOpenCanvasMark()`（開いているキャンバスが無い・`#isSwitching` が真なら何もしない。それ以外は `resolveOpenCanvasMark` の結果を `#setCanvasMark` で当て、変わったら通知）を足し、コンストラクタの `historyManager.onChange` で `#scheduleSave()` の後に呼ぶ。`#enterCanvas` の手順6で `#openCanvasId` の更新の直後に `#exportBaseline`（印があれば `null`、無ければ `getStateToken()`。`clear()` の後）を置く。`#deleteOpenCanvases` の (4) の失敗で `#scheduleSave()` の後に `#refreshOpenCanvasMark()`。`renameCanvas` は名前が変わって要約を書き換えた直後にそのキャンバスの印を付け、開いているキャンバスなら `#exportBaseline = null`。書き出しの口（タスク8）には触れていない。順序の保証に関わる状態は `#isSwitching`・`#openCanvasId` を読むだけ。
    *   JSDoc：`#historyManager` の説明・コンストラクタの `deps.historyManager` に `getStateToken`、クラスJSDocの「■ 書き出していない変更の印」に基準・付け外し・`#isSwitching` の間は変えない理由・名前の変更の後は取り消しで外れないを、「■ 名前の変更」に印の1行を、`requestSave()` に「印に触れない」を足した。
    *   `test/edit/CanvasLibrary.mark.test.js`：`createEnv`（偽の保存先の口を差し替えられる）・`addRect`・`isOpenMarked` を足し、11件を追加（編集・取り消し・やり直し／(1)／(2)／(3)／`requestSave` だけでは付かない／名前の変更（開いていないキャンバスも・取り消しで外れない）／同じ名前では付かない／印のあるキャンバスを開き直す・印の無いキャンバスを開く／`onChange`／書いた値が最新のメモリと同じ／タスク6の監査の指摘の、印の書き込みが reject・同期の例外を投げても `issue`・`hasUnsavedChanges` が変わらない）。`node --test` fail 0（6490件）、`node tools/check-rules.js` 終了コード0。

### タスク8: `CanvasLibrary` の書き出しの口（`captureExportPoint`・`markExported`）
*   **作業内容** :
    *   `CanvasLibrary.js`：import に `resolveExportedMark`、typedef `ExportPoint`、公開の口 `captureExportPoint()`（`{ canvasId: #openCanvasId, historyToken: getStateToken() }` を返す照会）・`markExported(canvasIds, point)`（読み込み中・配列でない・`point` が不正なら何もしない。一覧にある識別子ごとに `resolveExportedMark` の結果を当てるだけ：`'setOpen'` → `#exportBaseline` と印、`'clear'` → 印を外す、`'keep'` → 何もしない。変わったら1回通知）を足した。クラスJSDocの「■ 書き出していない変更の印」に書き出しの行（呼ぶ側の決まり・処理中の直列化に頼ること）を足した。順序の保証に関わる状態は読み書きしていない（`#isLoading`・`#openCanvasId`・`#summaries` を読むだけ）。
    *   `test/edit/CanvasLibrary.mark.test.js`：describe を1つ足し7件（書き出しで外れ編集で付き取り消しで外れる／`capture` と `markExported` の間の編集は残り `point` まで取り消すと外れる／開いていないキャンバスが外れる／`[null]`・一覧に無い識別子は何も変えない（通知・書き込みも無し）／`captureExportPoint` が状態を変えない／`onChange` が変わったときだけ1回／書いた値が最新のメモリと同じ）。`node --test` fail 0（6497件）、`node tools/check-rules.js` 終了コード0。

### タスク9: `CanvasLibrary` の作る・上書きの経路の印
*   **作業内容** :
    *   `CanvasLibrary.js`：import に `resolveCreatedCanvasMark`。`#createAndEnter` に引数 `fileCanvasName = null` を足し、要約の登録の直後（`#enterCanvas` の基準より前）に `#setCanvasMark(summary.id, resolveCreatedCanvasMark({ createdName, fileCanvasName }))`。`#discardCreatedCanvas` で印も除く。`createCanvasFromShapes(rawName, items, options = {})` と `createCanvasWithoutOpening(parentId, rawName, items, options = {})` の `options.fileCanvasName`（静的な private `#readFileCanvasName(options)` が文字列なら `normalizeName` して返し、でなければ `null`）。`createCanvasWithoutOpening` は書けて要約へ入れた直後に印を決める。`'unavailable'` の起動のメモリ上の「無題 1」は `#issue` を立てた後に印を付ける（書かない）。`overwriteCanvasFromShapes` は `#settleAndEnter` が真の直後に `#markOpenCanvasAsFile()`（印を外し `#exportBaseline = getStateToken()`）。`overwriteCanvasInPlace` は `putRecord` が成功した後に印を外す。通知は各口の `finally` の `#notifyChange()` に任せた。
    *   JSDoc：各メソッドの `options`・印の扱い、クラスJSDocの「■ 開く（ファイル）」「■ ドロップの読み込みの口」の見出し、「■ 書き出していない変更の印」に「作る・上書き」の行を足した（「■ 上書き」の本文は、`overwriteCanvasFromShapes` のJSDocに印の1行を足して対応）。
    *   `test/edit/CanvasLibrary.mark.test.js`：`createEnv` に第3引数 `libraryOverrides` を足し、describe を1つ足して9件（＋キャンバス・＋プロジェクト・記録が無い起動・最後を消した後の印／`'unavailable'` の「無題 1」の印（書かない）／`fileCanvasName` 同名で印なし・基準は開いた直後／違う名前・文字列でない値で印あり／`createCanvasWithoutOpening` の規則／書けなかったとき印の記録が増えない／`overwriteCanvasFromShapes`（自身・別のキャンバス）／`overwriteCanvasInPlace`（成功・失敗）／確認「いいえ」の中止で印が残らない）。`node --test` fail 0（6507件）、`node tools/check-rules.js` 終了コード0。

### タスク10: zip に全部を入れたキャンバスの識別子（`CanvasZipExporter`）
*   **作業内容** :
    *   `CanvasZipExporter.js`：`ZipExportResult` に `exportedCanvasIds: string[]` を足し、`exportContainer` で開いているキャンバスの項目と `classifyStoredCanvas` が `'empty'`・`'all'` の項目の識別子を zip の中の並び順に控えて返す（`'partial'`・`'unreadable'`・絞られて一覧に無いものは入れない。`classifyStoredCanvas` の結果をそのまま使用）。`describeContainer` が `null` のとき（`downloaded: false`）は空配列。クラスJSDocの手順2・6・8と typedef・戻り値の説明を更新。import は増やしていない。
    *   `CanvasZipExporter.test.js`：結果を `deepEqual` で見ていた3件を新しい形に直し、読めない・一部・空・フォルダの zip（開いているキャンバスが一覧に無い）の `exportedCanvasIds` の assert を既存のテストへ足した。`node --test` fail 0（6507件）、`node tools/check-rules.js` 終了コード0。

### タスク11: 書き出しの後に印を外す口を呼ぶ・開く（ファイル）の名前を渡す（`CanvasFileOperations`）
*   **作業内容** :
    *   `CanvasFileOperations.js`：`exportSprite` は受理後の `try` の中で `model.getItems()` の直後（同じ同期区間）に `canvasLibrary.captureExportPoint()` を取り、`downloadSpriteModule` が例外なく返ったら private の `#markExported([point.canvasId], point)`（`markExported` を別の `try` で呼び、例外は `console.warn` のみで結果は `true` のまま）を呼ぶ。`exportContainerZip` は `openCanvas` を作るのと同じ所（最初の `await` より前）で `captureExportPoint()`、`result.downloaded` が真のとき `#markExported(配列でなければ空の result.exportedCanvasIds, point)`（偽・例外では呼ばない）。`openFile` は `fileCanvasName = fileIO.toCanvasName(fileName)` を最初の候補にし、`createCanvasFromShapes(check.name, result.items, { fileCanvasName })`（リネームの後も同じ値）。`exportCanvasSprite` は `exportSprite()` を通るのでそのまま、`exportPng`・上書きは変えない。印は持たない。
    *   JSDoc：クラスJSDocの「■ 出力（JS）」「■ 行からの出力（JS）」「■ zipで保存」「■ 開く（ファイル）」に印の行を足し、`#canvasLibrary` の説明・型・コンストラクタの `deps.canvasLibrary` に `captureExportPoint`・`markExported` を足した。
    *   テスト：`export`・`rowExport`・`zip`・`elements`・`items`・`source` の偽の `canvasLibrary` に `captureExportPoint`・`markExported` を足し、`export`（成功・図形0個で `markExported([開いている識別子], point)`／不受理・失敗で呼ばない／例外でも `true`・知らせなし・`console.warn` 1回）、`rowExport`（開いた後に呼ぶ／開けなかったら呼ばない）、`zip`（`point` が最初の `await` より前・`exportedCanvasIds` を渡す・配列でなければ空・`downloaded` 偽・例外で呼ばない・`markExported` の例外）、`conflict`（`createCanvasFromShapes` の第3引数が `{ fileCanvasName }`・リネームの後も同じ）、`png`（出力（PNG）で口を呼ばない）のテストを足した。`node --test` fail 0（6517件）、`node tools/check-rules.js` 終了コード0。

### タスク12: ドロップで作るときにファイルから求めた名前を渡す（`CanvasDropImporter`）
*   **作業内容** :
    *   `CanvasDropImporter.js`：`#runCanvasStep` で `fileCanvasName = fileIO.toCanvasName(fileIO.getFileName(step.file))` を最初の候補にし、`createCanvasWithoutOpening(parentId, check.name, outcome.items, { fileCanvasName })` で渡す（ぶつかりでの名前の変更の後も同じ値）。上書き・最後の1つを開く等は変えない。印は持たない。`#runCanvasStep` のJSDocとクラスJSDocの「依存の制約」に1行ずつ足した。
    *   `CanvasDropImporter.test.js`：偽の `createCanvasWithoutOpening` に第4引数を控えさせ、テストを1件足した（通常・［リネーム］＋「残りも同じにする」の番号付きの名前でも `{ fileCanvasName }` がファイルから求めた名前）。`node --test` fail 0（6518件）、`node tools/check-rules.js` 終了コード0。

### タスク13: 一覧の `*`・斜体と消去の確認の文面（`CanvasPalette`・`index.html`）
*   **作業内容** :
    *   `CanvasPalette.js`：`#createRowParts` でキャンバスの行（`row.unexported` が真）の名前のボタンを `名前*`・クラス `tool-btn canvas-row-open is-unexported`（`title`・名前の欄の初めの値は名前のまま。フォルダは変えない）。typedef `CanvasTreeRow` に `unexported`。モジュールに `ERASE_UNEXPORTED_NAME_LIMIT = 10` と export の `buildEraseUnexportedLead(unexported)` を足し、`confirmEraseSavedData(unexported)` は戻り値が空でなければ「戻り値 + `\n\n` + 今の1回目の文面」で `window.confirm`（2回目は今のまま）。JSDoc（クラスの「保存データをすべて消去するとき」「表示の規則」・各関数）を更新。
    *   `index.html`：`.canvas-row-open.is-unexported { font-style: italic; }` とコメントを `.canvas-row-open` の規則の直後に追加。
    *   `CanvasPalette.test.js`：`*`・`is-unexported`・`title`・名前の欄の値・フォルダ／印なしの行のテスト、`buildEraseUnexportedLead`（配列でない・空・1件・10件・11件・15件・引数不変）、`confirmEraseSavedData`（空は今の文面・1件以上は先頭に付く・1回目のキャンセルで2回目なし）を追加。`node --test` fail 0（6521件）、`node tools/check-rules.js` 終了コード0。

### タスク14: つなぐ所（`main.js` の `confirmErase`）
*   **作業内容** :
    *   `main.js`：`SavedDataEraser` の生成の `confirmErase` を `() => canvasPalette.confirmEraseSavedData(canvasLibrary.listUnexportedCanvases())` にし、直前のコメントに「印のあるキャンバスは CanvasLibrary の照会を渡すだけ」の1行を足した。`model.onCollapsedChange(() => canvasLibrary.requestSave())` と `beforeunload` の配線は変えていない（確認）。`main.js` 以外は未変更。開発資料の更新予定は追加なし。

### タスク15: 開発資料の反映
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` に3点反映：1章 `io/` の行の保存先の括弧に「書き出していない変更の印」、「表で照らせない、判断の要る向き」の `edit/` 内の import の項に `CanvasLibrary` → `UnexportedMarkRules`、`UnexportedMarkRules` → `CanvasTreeRules` の形、2章の責務の持ち主に印の1行。`import-rules` の表は未変更。`node tools/check-rules.js` 終了コード0。
    *   **通しの監査の指摘による修正**（コメント・型のみ、ふるまい不変）：`CanvasLibrary.js` のクラスJSDocの「処理中（`#isBusy`）」を「書き出しの処理中（`CanvasFileOperations` の `#isProcessing`。`getState().busy` に合成されて画面がロックされる）」に直した。`CanvasLibrary.js` の `ExportPoint` を `UnexportedMarkRules.js` の `ExportedMarkPoint` への import 参照の typedef に置き換えた。

## 5. 懸念事項・要確認ポイント
*   **【関係する範囲】の外で読んだもの**：`js/io/DocumentFileIO.js` の `toCanvasName`・`toFileBaseName`（ファイルから求めた名前の形と、空のときの扱いを確かめるため）、`js/edit/CanvasNameRules.js` の `normalizeName`（作った名前と比べる正規化を確かめるため）、`test/edit/CanvasLibrary.*.test.js`・`test/edit/InsertTarget.flow.test.js`・`test/edit/CanvasFileOperations.*.test.js`・`test/edit/CanvasZipExporter.test.js`・`test/palette/CanvasPalette.test.js` の偽物の作り方（新しい口でテストが落ちないタスクの順を決めるため）、`index.html` の `.canvas-row-open` の CSS（斜体の規則の置き場所と省略表示を確かめるため）。
*   **長い名前の `*`**：名前のボタンは `text-overflow: ellipsis` で省略表示するので、長い名前では末尾の `*` が「…」に隠れる（斜体は見える）。`*` を省略の外に出すには行の要素の組み方を変える必要があり、REQ の「行の高さ・並び・ボタンは変えない」に合わせて今回はしない。テストプレイで気になるときは別の REQ で判断してほしい。
*   **「ほかm個」の書き方**：REQ の「ほか n個」を、今の zip の知らせ（`ほか${n}個`）と「（n個）」に合わせて空白なしの `ほかm個` とした。空白を入れる場合は `buildEraseUnexportedLead` の文言だけを直せばよい。
*   **起動時に印の記録を読めないとき**：ほかの `meta` の読み出し（開閉・プロジェクトごとの最後に開いていたキャンバス）と同じく `'unavailable'` にする設計にした（読み出しの並びを1つにして、失敗の扱いを2通りにしないため）。印だけを読めない（ほかは読める）場合に「印なしで続ける」扱いにしたいなら、発注者の判断で変えられる。
*   **印の書き込みの失敗・複数のタブ**：書き込みは完了を待たず、失敗は `console.warn` だけ（REQ の決定どおり）。その場合、再読み込みで印が古い値に戻ることがある（作品は失われない）。複数のタブで同時に開いたときの印の整合は、ほかの保存と同じく扱わない（後から書いた側が残る）。
*   **ファイル名から求めた名前が空のとき**（例：`.js` という名前のファイル）：キャンバス名は「無題 n」になり、ファイルから求めた名前（空）と違うので印が付く。同じ名前のファイルは無いため、REQ の「その名前のファイルは無いので印を付ける」と同じ扱いとした。
*   **履歴の外で書き出しの中身を変える操作**：読んだ範囲では、履歴に入らず作業データを変えるのは図形の一覧のフォルダの開閉（`requestSave()` の経路。書き出しの絵は変わらない・印を付けない決定）だけで、ほかに見つからなかった（PNG の大きさの覚えは書き出しの JS に入らない）。`?dev` の復元は `beginEdit`/`commitEdit` を通るので印が付く。
*   **`markExported` の前提**：zip を作る間（`#isProcessing`）は処理中で、名前の変更・切り替えを受け付けないことに頼る（`captureExportPoint` から `markExported` までに名前を変えると、名前を変えた後の基準が書き出した時点の基準で上書きされうる）。防御として、捕まえたキャンバスが開いていないとき・開いているキャンバスが捕まえたものと違うときは印を変えない（この分け方は `UnexportedMarkRules.resolveExportedMark` が返す `'keep'`）。
*   **（タスク6）`#setCanvasMark`・`#exportBaseline` は未使用**：タスク6では呼び出し元・読み手が無い（タスク7〜9で使う。`#exportBaseline` は `#markOpenCanvasAsFile()` を含むタスク7〜9で使う）。`node tools/check-rules.js` は通っている。`#forgetCanvases` は「印が実際に変わったときだけ」書くので、印の無いキャンバスを消しても `meta` は書かない。
*   **（タスク7）印の書き込み失敗のテスト**：自動保存の書き込みに失敗の混入が無いことを、同じ編集をした印の書き込みが成功する対照のライブラリと `issue`・`hasUnsavedChanges` を比べて確かめた（偽の `renameRecord` は `true` を返さないと `'writeFailed'` になるため、そのテストでは `true` を返す偽に差し替えている）。
*   **（タスク13）クラスの付け方**：テストの偽の要素の `classList` は `toggle` しか持たないため、`is-unexported` は `classList.add` でなく `createButtonElement` へ渡す `className` の文字列で付けた。目視確認：行の斜体と末尾の `*`、`window.confirm` の改行・空行の見え方（REQ のテストプレイ）。開発資料の更新予定は追加なし。
*   **（タスク11）`captureExportPoint` の例外**：`exportSprite` では `captureExportPoint()` を `try` の中（`getItems()` の直後）に置いたので、これが例外を投げると出力（JS）の失敗（通知 `spriteExportFailed`）になる（`CanvasLibrary` の同期の照会で通常は投げない）。`markExported` だけが別の `try` で `console.warn` のみ。

### Interrupt 追記：書き出していない変更の印の `*` を名前の頭に付ける
* 参照元REQ（追加分）: チャット直接指示

#### 追加作業目的
* キャンバスの一覧で、印のある行の `*` を名前の末尾（`hero*`）から頭（`*hero`。空白なし）へ移す。長い名前が「…」で省略されても `*` が隠れないので、5章の「長い名前の `*`」の懸念が解ける。
* 斜体・クラス `is-unexported`・`title`（名前のまま）・名前の欄の初めの値（`*` なし）・フォルダとプロジェクトの行（印なし）は変えない。

#### 対象ファイル
* `./js/palette/CanvasPalette.js` : 更新（名前のボタンの表示の文字、`RowState` の `unexported`・クラスのJSDoc・行を描く所のコメント）
* `./test/palette/CanvasPalette.test.js` : 更新（印のテストの題と期待値）

#### 対応: `*` の位置だけを頭へ変更
* 名前のボタンの表示を `${row.name}*` から `*${row.name}` に変更。上記3か所のコメント・JSDocを「頭に付ける」へ更新（省略されても隠れない旨を追記）。
* テストは題を「*名前」、期待値を `'*A'` に変更。
* `node --test` は `fail 0`（6521件合格）、`node tools/check-rules.js` は終了コード0。
* 開発資料（`PROJECT_ARCHITECTURE.md`）への影響なし。
