# RES: 作業計画・作業レポート (Interrupt) : キャンバスの一覧のプロジェクトとフォルダ（キャンバスの一覧を、ゲームごとのプロジェクトと入れ子のフォルダで整理する）
* 参照元REQ: `./_log/req/261211_0214_REQ_Interrupt_Canvas_Projects_Folders.md`

## 1. 作業目的
ブラウザ内のキャンバスの一覧（右のパネルの列の「キャンバス」のパネル）を、プロジェクト → フォルダ（入れ子・深さの上限なし）→ キャンバスの木の形で表示し、プロジェクト・フォルダを作る・名前を変える・中身ごと消す・開閉する、キャンバス・フォルダをドラッグで別のフォルダ・別のプロジェクトへ移す、ができるようにする。キャンバスはどれか1つのプロジェクトに必ず属する。
同じプロジェクトの中に、書き出すファイル名（拡張子を除く。大文字と小文字の違いを除く）が同じになるキャンバスを、新規作成・名前の変更・移動・開く（ファイル）のどの経路でも作らせない（今ある重複は触らない）。開く（ファイル）でぶつかったときは［上書き］［リネーム］［キャンセル］の小窓を出す。
プロジェクト・フォルダの構成（名前・親・置き場所）と開閉は、キャンバスの記録のデータベースの版を上げずに、補助情報のストア（`meta`）の新しいキーに覚える。作業データ・スプライトJS・PNG出力・書き出すファイル名の規則・取り消し/やり直し・図形の一覧・下絵の働き・インポートは変えない。プロジェクト・フォルダの木の規則は、後のキャラクターエディタが同じ規則で「このフォルダ・プロジェクトのキャンバス」を引けるよう、状態を持たない関数として1か所に置き、`node --test` で確かめる（照会の画面・機能は作らない）。

## 2. アーキテクチャ設計

### 最初に決めること1：構成の保存の形（データベースの版は上げない）
*   **キャンバスの置き場所（親）はキャンバスの記録に足さず、構成の側に持つ**。理由：記録に足すと、自動保存の記録全体の `put`（`#saveOpenCanvasNow` が要約から組み立てる）と移動の書き込みが取り合い、移動の `await` 中に作られた自動保存が古い親で上書きし得る。構成の側に持てば、自動保存（記録だけを書く）は親に一切触れない。今のキャンバスの記録は一切書き換えない。
*   `meta` ストアに2つのキーを足す（`CanvasStorage` の `STORAGE_CONFIG`）。
    *   `canvasTree`：構成 `CanvasTree`＝`{ projects: [{ id, name }], folders: [{ id, name, parentId }], canvasParents: { <キャンバスの識別子>: <親の識別子> } }`。`parentId`・`canvasParents` の値はプロジェクトかフォルダの識別子。プロジェクト・フォルダの識別子は `project-<Date.nowの36進>-<Math.randomの36進8文字>`・`folder-…`（`CanvasLibrary` が採番。形式は `CanvasLibrary` に閉じる）。
    *   `canvasTreeCollapsed`：閉じているプロジェクト・フォルダの識別子の配列。構成とは別のキーにする（開閉は表示だけの状態で、構成を書き換える操作の `await` 中にも開閉できるようにし、取り合わないため）。
*   **複数の記録をまとめて変える操作は1つのトランザクション**：`CanvasStorage.commitTreeChange({ tree, putRecords, deleteRecordIds })` が `canvases` と `meta` の2つのストアにまたがる readwrite のトランザクションを呼び出し時点で同期的に作り、記録の削除・記録の書き込み・構成の書き込みをまとめて行う（中身ごとの削除・新規作成・キャンバスの削除・構成だけの変更のすべてがこれを通る）。IndexedDB は範囲が重なる readwrite を生成順に実行するので、今の「書き込み順序の保証」はそのまま成り立つ。
*   **置き場所がまだ書かれていないキャンバス（新しい記録を書けずに「保存しないまま開く」を選んだキャンバス）**：新規作成は記録と構成（置き場所を入れたもの）を `commitTreeChange` の1回で書くので、それが失敗して記録の無いまま開いたキャンバスは、置き場所がメモリの構成にだけある。このキャンバスの識別子を `CanvasLibrary` の `#unplacedCanvasIds`（`Set<string>`）に控え、後でその記録を書く保存（自動保存・切り替え前の確定・ページ非表示時。どれも `#saveOpenCanvasNow` の1か所を通る）は、`putRecord` の代わりに `CanvasStorage.putRecordWithTreeUpdate(record, updateTree)` で、記録と置き場所を同じトランザクションで書く。
    *   `putRecordWithTreeUpdate` は `[canvases, meta]` の readwrite のトランザクションを呼び出し時点で同期的に作り、記録を書き、同じトランザクションの中で保存されている構成を読み、`updateTree(読んだ値)` の戻り値（`null` なら構成は書かない）を書く（読み→書きは今の `renameRecord` と同じ形。`updateTree` が例外を投げたらトランザクションを中断し、記録も書かれない）。
    *   `updateTree` は `CanvasTreeRules.placeCanvasIfMissing(raw, canvasId, parentId)`（状態を持たない関数）：保存されている構成が読めない（`readCanvasTree` が `null`）なら `null`（書かない）、その構成の `canvasParents` にそのキャンバスがすでにあれば `null`（書かない）、無ければそれを足した構成を返す。`parentId` は保存を呼んだ時点のメモリの構成の実際の親。
    *   「無ければ足すだけ」にする理由：構成を変えるほかの操作（作る・移す・消す）はメモリの構成から作った構成全体を書くので、このキャンバスの置き場所も一緒に書く。それが先に書かれていれば、その値（同じか、より新しい置き場所）を残し、古い置き場所で上書きしない。先に生成された構成の書き込みが失敗していれば、保存されている構成にはまだ無いので、呼んだ時点のメモリの置き場所（失敗した操作はメモリを変えないので、これが正しい）を足す。保存されている構成を読み直してから足すので、書き込み中のほかの操作の構成を古い構成全体で上書きすることもない。
    *   保存されている構成が読めないとき（移行の構成を書けなかった）に書かない理由：その間は構成を変える操作が1つも成功していないので、メモリの構成は移行の「プロジェクト 1」1つだけで、このキャンバスはその直下にある。再読み込みすると同じ移行がやり直され、同じ所に出る（食い違わない）。
    *   記録と置き場所が書けたら（`#isCurrentWrite` によらず、書き込みの成功で）`#unplacedCanvasIds` から除く。失敗は今の自動保存の失敗と同じ扱い（保留・未保存・`'writeFailed'`。控えも残る）。そのキャンバスを消したときも除く。`'unavailable'` では保存先へ書かないので控えない。
    *   今の決まりは崩れない：トランザクションは呼び出し時点で同期的に生成する（「非同期保存と切り替えの順序の保証」の3）、作業データは呼び出し時点で同期的に取得し予約時点のidの記録へ書く（同1）、失敗の扱いと `#isCurrentWrite`・`#inFlightSave` は今の `putRecord` の経路と同じ（「保存に失敗した変更の保持」）。
*   **移行**：起動時に `canvasTree` が無い（または形が読めない）ときは、プロジェクト「プロジェクト 1」を作り、今あるキャンバス（検証を通った記録）をすべてその直下（`canvasParents` に全件）に入れた構成を作って書く。書き込みの失敗は `console.warn` だけ（構成はメモリ上にあり、次の構成の書き込みで一緒に書かれる。書かれないまま再読み込みしても同じ移行がやり直されるだけ）。
*   **親が見つからないもの**：`canvasParents` に無いキャンバス・親が無い（または入れ子が輪になった）フォルダは、消さずに「一番目のプロジェクト（名前順の先頭）」の直下にあるとみなす（`CanvasTreeRules.resolveParentId` の1か所）。記録は書き換えない。

### 最初に決めること2：規則・状態・表示の置き場
*   **木の規則（状態を持たない関数）→ 新しい `js/edit/CanvasTreeRules.js`**：構成の読み取りと検証・最初の構成・名前の並び（人の感覚に合う順）・実際の親（みなしを含む）・属するプロジェクト・上の連なり・子孫（中身）・一覧の行の組み立て・落とし先・ドラッグを始めてよいか・構成の変更（足す・名前を変える・移す・消す。新しい構成を返す）。`edit/` に置く理由：`import-rules` の表で `edit/ → core/` は列挙したファイルしか使えず、`CanvasLibrary` は新しい `core/` のファイルを import できない（表の変更は最終タスクでしかできず、途中のタスクで `node tools/check-rules.js` が通らなくなる）。`wiring/` からは `edit/` の規則を import できる（前例：`ColorPickerWiring` → `edit/ColorRules`）。
*   **名前の規則（状態を持たない関数）→ 新しい `js/edit/CanvasNameRules.js`**（`CanvasTreeRules` を import する）：名前の正規化（今の `CanvasLibrary.#normalizeName` と `CANVAS_NAME_MAX_LENGTH` をここへ移す。二重に持たない）・プロジェクト／フォルダの名前の比べ方・同じ名前の判定（キャンバス・フォルダ・プロジェクト・移動）・新しい名前（「無題 n」「プロジェクト n」「フォルダ n」）・番号を足した名前（「hero 2」）。
*   **書き出すファイル名の比べ方の元 → `js/io/DocumentFileIO.js` の新しい export 関数 `toCanvasNameKey(canvasName)`**＝`#toBaseName` と同じ規則の結果を `toLowerCase()` したもの（`#toBaseName` の本体をモジュールの関数へ移し、`#toBaseName` もそれを呼ぶ。規則を二重に持たない）。`CanvasNameRules` は `io/` を import できない（表の都合）ため、キャンバス名を比べる関数は引数 `toNameKey` で比べ方を受け取り、`CanvasLibrary`（`edit/ → io/` の表に載っている）が `toCanvasNameKey` を import して渡す。
*   **状態の持ち主 → `js/edit/CanvasLibrary.js` の1か所**：構成 `#tree`・閉じている識別子 `#collapsedIds`・知らせ `#treeNotice` を持ち、表示・ドラッグ・ファイル操作は `getState()` と公開メソッドだけを使う。`CanvasLibrary` に置く理由：中身ごとの削除・新規作成・上書きは、今の「切り替え処理」「保存に失敗した変更の保持」「`#isSwitching`」「処理中の直列化」と同じ private 状態を同期区間で読み書きするため（分けると順序の保証が崩れやすい。クラスの JSDoc「1クラスにまとめている理由」と同じ）。判定・計算はすべて上の2つの規則のファイルへ置き、`CanvasLibrary` には手順だけを足す。
*   **表示 → `js/palette/CanvasPalette.js`**（何も import しない）：行（プロジェクト・フォルダ・キャンバス）・開閉の三角・絵・字下げ・✎・🗑・下端のボタンの帯・知らせ・ドラッグ中の見た目（クラスを書くだけ）。字下げの寸法は `index.html` の `:root`（`--canvas-row-indent-step`・`--canvas-row-indent-max`）、パレットは行に深さ（`--canvas-row-depth`）を書くだけ。
*   **ドラッグの進行 → 新しい `js/wiring/CanvasListRowDrag.js`**（`core/DragTracker` を1つ生成して持つ。しきい値・自動スクロール・動かす行は `core/ListDragRules`、始めてよいかは `edit/CanvasTreeRules.canStartNodeDrag`、落とし先は `CanvasLibrary.resolveDropParent` の照会、移すのは `CanvasLibrary.moveNode`）。図形の一覧の `ItemListRowDrag` は、しきい値の定数を `ListDragRules` の export へ移すだけで動きは変えない（この切り出しは、キャンバスの一覧のドラッグより前の独立したタスクにし、図形の一覧の動きが変わらないことを単独で監査できるようにする）。
*   **名前がぶつかったときの小窓 → 新しい `js/palette/CanvasNameConflictDialog.js`**（`PngExportDialog` と同じ形の自前の `<dialog>`）。リネームの欄は、✎ と同じ `window.prompt`（`CanvasPalette.promptCanvasName`）。順序（読み取り→判定→名前の確かめ→小窓→作成／上書き／もう一度）は `js/edit/CanvasFileOperations.js` の `openFile` が持ち、小窓と欄は注入で受け取る。

### 要件1: 木の表示
*   `CanvasLibrary.getState()` に `rows`（`CanvasTreeRules.buildCanvasTreeRows` の結果。読み込み中は空）を足す。行 `CanvasTreeRow`＝`{ id, kind: 'project'|'folder'|'canvas', name, depth, ancestorIds, collapsed, isEmpty, isOpen, draggable, deletable }`。並び：プロジェクトは名前順。各階層ではフォルダを上にまとめて名前順、その下にキャンバスを名前順。名前順は `Intl.Collator('ja', { numeric: true, sensitivity: 'accent' })`（数字は数として比べ「無題 2」が「無題 10」より前。大文字と小文字は区別しない）、同じならidの順。閉じたプロジェクト・フォルダの中の行は出さない。`getState().canvases`（最終更新日時の新しい順。下絵の片付け等が使う）は今のまま残す。
*   行の見た目：プロジェクトの行＝［三角］［プロジェクトの絵（フォルダの絵の形で色を `--color-project-icon`）］［名前のボタン（太字）］［✎］［🗑］。フォルダの行＝［三角］［フォルダの絵（図形の一覧と同じ `.item-row-folder-icon`）］［名前のボタン］［✎］［🗑］。キャンバスの行＝［名前のボタン］［✎］［🗑］。字下げは深さ（プロジェクト0、その直下1…）×段の幅（上限あり）。三角は図形の一覧と同じ `▸`／`▾` で、中身が空なら見えない（`visibility: hidden`）。名前は `textContent`・`title` だけで書く。開いているキャンバスの行は今の `.current`。
*   プロジェクト・フォルダの行の三角か名前を押すと開閉（`CanvasLibrary.toggleNodeCollapsed`）。開閉のボタンはロック中（`'unavailable'`・処理中）でも押せる（表示だけの操作）。開閉は `canvasTreeCollapsed` に書く（`'unavailable'` では書かず、メモリ上だけ）。書き込みの失敗は `console.warn` だけ（表示だけの状態のため `issue` は立てない）。開閉の変化は自動保存の契機にしない。

### 要件2: 作る
*   パネルの下端（知らせの欄の下）に、図形の一覧の下端と同じ形の帯（`.item-list-footer`）を足し、「＋プロジェクト」（`#canvas-list-add-project`、`title="プロジェクトを作る"`、＋とプロジェクトの絵）・「＋フォルダ」（`#canvas-list-add-folder`、`title="フォルダを作る"`、＋とフォルダの絵）を置く。見た目は図形の一覧の「＋フォルダ」（`.item-list-add-group`）にそろえる。ロック中は押せない。
*   新しく作る物の置き場所（`CanvasLibrary` の1か所 `#resolveCreationParentId`）：開いているキャンバスの実際の親（無ければ一番目のプロジェクト）。新規作成（メニューの「新規」）・開く（ファイル）で作るキャンバスと「＋フォルダ」のフォルダがここへ入る。作った後、その置き場所と上の連なりを開く（閉じていれば開いて見えるようにする）。
*   新しい名前：「プロジェクト n」（すべてのプロジェクトとぶつからない最小のn）・「フォルダ n」（同じ親のフォルダとぶつからない最小のn）・「無題 n」（同じプロジェクトのキャンバスと書き出すファイル名がぶつからない最小のn）。作った直後に名前の小窓は出さない。

### 要件3: 名前の変更
*   キャンバス（今の `renameCanvas`）：同じプロジェクトのほかのキャンバスと同じ名前（`toCanvasNameKey` が同じ）なら受け付けず、知らせ `canvasNameTaken`。自分自身との比べは除く（「hero」→「Hero」は通る）。
*   プロジェクト・フォルダ（新しい `renameNode`）：名前の正規化はキャンバスと同じ。プロジェクトはほかのプロジェクトと、フォルダは同じ親のほかのフォルダと、前後の空白を除き大文字と小文字の違いを除いて比べ、ぶつかれば受け付けず知らせ `projectNameTaken`／`folderNameTaken`。小窓は `window.prompt`（「プロジェクト名を入力してください」「フォルダ名を入力してください」）。
*   知らせは `CanvasLibrary` の `#treeNotice`（`{ kind, name }`。`getState().treeNotice`）。パネルの新しい知らせの欄 `#canvas-tree-notice` に文言を出す（文言の表はパレットの `TREE_NOTICE_MESSAGES` だけ）：`canvasNameTaken`「同じプロジェクトに同じ名前のキャンバスがあります。」／`folderNameTaken`「同じ場所に同じ名前のフォルダがあります。」／`projectNameTaken`「同じ名前のプロジェクトがあります。」／`moveCanvasNameTaken`「移し先のプロジェクトに同じ名前のキャンバスがあります（<name>）。」／`moveFolderNameTaken`「移し先に同じ名前のフォルダがあります（<name>）。」。消すのは、次の管理の操作（開く・新規作成・開く（ファイル）・上書き・名前の変更・削除・移動・＋プロジェクト・＋フォルダ）を受け付けたときと、切り替えの成功時（開閉では消さない）。

### 要件4: 削除
*   プロジェクト・フォルダ（新しい `deleteNode`）は中身（子孫のフォルダ・キャンバス）ごと消す。確認の小窓はパレット（`window.confirm`。「フォルダ「<名前>」を中身ごと削除しますか？この操作は取り消せません。」「プロジェクト「<名前>」を中身ごと削除しますか？この操作は取り消せません。」。空でも同じ）。
*   最後のプロジェクトは消せない：行の `deletable` が偽なら 🗑 を押せず、`deleteNode` も受け付けない。
*   書き込みは `commitTreeChange({ tree: 消した後の構成, deleteRecordIds: 中のキャンバス })` の1回。成功してからメモリの一覧・構成を変える（失敗は `'writeFailed'` でメモリは元のまま）。開いているキャンバスが中に含まれるときは、今の「開いているキャンバスの削除」と同じ手順（`prepareSwitch`・保留と未保存の破棄・`#isSwitching`・失敗時の戻し・成功後に残りのうち最終更新の新しいものから読めるものを開く）に乗せる。1枚も残らない・読めないときは新しい空のキャンバスを、消した物の親（残っていれば。プロジェクトを消したときは一番目のプロジェクト）に作る。キャンバスの削除（今の `deleteCanvas`）も同じ1回の書き込みで構成からも除く。
*   下絵の記録は、今の `UnderlayController.handleCanvasLibraryChange`（一覧から消えた識別子の下絵を消す・起動時の片付け）がそのまま消す（変更なし）。

### 要件5: ドラッグで移す
*   キャンバスの行・フォルダの行（`draggable`）を、左ボタン・修飾キーなし・ロック中でない・ほかのドラッグ中でないときに押して、しきい値（図形の一覧と同じ3px）を超えて動かすとドラッグ。プロジェクトの行はドラッグしない。✎・🗑 の上の押下は始めない。
    *   ほかのドラッグ中（キャンバスの左ドラッグ・パン、図形の一覧の行のドラッグ、右のパネルの列の境目のドラッグ）にキャンバスの一覧の行を押したときは、ドラッグを始めない（前例の `canStartRowDrag` の `isDragging` と同じ扱い。押下がドラッグにならないだけで、click の扱いは今のまま）。判定は `CanvasTreeRules.canStartNodeDrag` の引数 `isDragging` で行い、その値は `main.js` が `inputTracker.isDragging() || itemListWiring.isRowDragging() || sidePanelWiring.isDragging()` を注入する。逆に、キャンバスの一覧の行のドラッグ中は `window` の capture の `mousedown` を止めるので、ほかのドラッグは始まらない（図形の一覧の行のドラッグと同じ。図形の一覧の側は変えない）。
*   落とし先（`CanvasTreeRules.resolveDropParent`。`CanvasLibrary.resolveDropParent` が照会の口）：ポインターの下の行（`CanvasPalette.findRowIdAt` が `document.elementFromPoint` で求める）が、プロジェクト・フォルダの行 → その中（直下）、キャンバスの行 → そのキャンバスの実際の親。行が無い・自分自身・自分の中（フォルダの子孫）・今の親と同じ → 何もしない（`null`）。ドラッグ中は、落とし先になるプロジェクト・フォルダの行を目立たせ（`.drop-target`。図形の一覧の「中へ入れる」と同じ配色）、動かす行とその中の行をうすくする（`.dragging`）。
*   動かさずに離せば今までどおりの押下（clickが届き、キャンバスを開く・開閉）。動かしたときは続くclickを抑止する（`DragTracker` の `suppressClick: 'whenMoved'`。パレットはclickの最初に注入の `consumeSuppressedClick()` を聞く）。`Esc` で取りやめ（`main.js` の `shortcutActions.cancel`・`isDragging`・`isCancelableDrag` に足す）。一覧の上端・下端で自動スクロール（`ListDragRules.resolveAutoScrollTop`）。行のドラッグ中はキャンバスのマウス押下を止める（`ItemListRowDrag` と同じ captureの`mousedown`）。
*   移動（`CanvasLibrary.moveNode`）：別のプロジェクトへ移すとき、移す物（フォルダならその中のキャンバスすべて）に移し先のプロジェクトのキャンバスと同じ名前（`toCanvasNameKey`）があれば、やめて知らせ `moveCanvasNameTaken`（name は移す側のキャンバス名）。フォルダを移すとき、移し先の親に同じ名前のフォルダがあれば、やめて知らせ `moveFolderNameTaken`。書き込みは `commitTreeChange({ tree })`、成功してからメモリを変える。最終更新日時は変えない。開いているキャンバスは開いたまま。

### 要件6: 開く（ファイル）で名前がぶつかったとき
*   `CanvasFileOperations.openFile` の流れ（読み取り→判定のあと）：`canvasLibrary.checkNewCanvasName(名前)`（`{ name: 正規化した名前（空なら「無題 n」）, conflict: { id, name }|null, projectName, suggestion }`。開いているキャンバスのプロジェクトで判定）→ ぶつからなければ今どおり `createCanvasFromShapes(name, items)`。ぶつかれば注入の `askNameConflict({ projectName, canvasName: conflict.name })`（`CanvasNameConflictDialog.ask`。「プロジェクト「X」に同じ名前のキャンバス「hero」があります。」と［上書き］［リネーム］［キャンセル］）。
    *   上書き → `canvasLibrary.overwriteCanvasFromShapes(conflict.id, items)`。
    *   リネーム → 注入の `promptCanvasName(suggestion)`（`window.prompt`。初めの値は「hero 2」のようなぶつからない名前）。`null`（欄のキャンセル）なら開くのをやめる。文字列なら、その名前で最初からもう一度確かめる（ぶつかれば同じ小窓をもう一度出す）。
    *   キャンセル → 何もしない（通知も出さない）。
*   上書き（`CanvasLibrary.overwriteCanvasFromShapes(id, items)`）：受理条件は新規作成と同じ＋`id` が一覧にある。手順：切り替え処理の手順1〜2（`#prepareLeave`）→ 確定手順と手順4〜6（`#settleAndEnter(summary, items, null)`。開いているキャンバス自身でもよい）→ 抜けた直後に `#pendingSaveCanvasId = id` として `#saveOpenCanvasNow()` で今の図形一式（＝ファイルの図形）をその記録へ書く（最終更新日時も更新）。識別子・名前・置き場所・下絵はそのまま。履歴はリセット（取り消しはできない）。書き込みの失敗は自動保存の失敗と同じ（保留・未保存・`'writeFailed'`）。順序の理由：確定手順を抜けた時点で切り替え前（上書き先が自身なら古い中身）の保存はすべて確定済みで、入れ替えた後にそのidへ書かれる保存は新しい中身だけになる（記録を先に書くと、確定手順で古い中身が後から書かれて上書きを消すため、先に書かない）。
*   上書きの戻り値と知らせ（`createCanvasFromShapes` の「記録を書けずに開いた」場合と同じ考え方）：
    *   `false`：受け付けない（読み込み中・処理中・`'unavailable'`・`id` が一覧に無い）、または入れ替える前に中止した（手順2・確定手順の保存の失敗。`'writeFailed'` は `#saveOpenCanvasNow` が設定済み。予期しない例外は `console.warn` のみで `issue` を立てない）。画面の図形は入れ替わっていない。
    *   `true`：入れ替えた（中身はファイルの図形になった）。入れ替えた後の記録の書き込みに失敗しても `true`（入れ替えは済んでおり、失敗は自動保存の失敗と同じく保留・未保存・`'writeFailed'` としてパレットが示す。保存できるまで別のキャンバスへは移れない）。
    *   これにより、開く（ファイル）の流れの「`false` のとき `issue` が `'writeFailed'` なら通知を出さず、それ以外なら `readFailed`。`true` で一部なら `partialRead`」を作成・上書きで同じ1つの扱いにできる（入れ替え後の書き込みの失敗は `true` 側なので `readFailed` は出ず、`'writeFailed'` はパレットが出す）。
*   一部が読めないときの `partialRead` は作成・上書きのどちらでも今どおり出す。

### 要件7・8・9
*   要件7：新規作成（`#createAndEnter` の名前）・名前の変更・移動・開く（ファイル。`createCanvasFromShapes` も防御として同じ判定をし、ぶつかれば作らず `false`＋知らせ）のすべてが `CanvasNameRules` の同じ関数で判定する。今ある重複は確かめない（これから行う操作だけにかける）。
*   要件8：構成・開閉・置き場所は `meta` の2つのキーに覚え、起動時に読む（読み出しの失敗は今と同じ `'unavailable'`）。`'unavailable'` のときはメモリ上の「プロジェクト 1」に「無題 1」を見せる。
*   要件9：`DocumentSerializer`・`HistoryManager`・`CanvasStorage` のデータベースの版・`SpriteSerializer`・`CodeExporter`・PNG出力・`toSpriteModuleFileName`／`toPngFileName` の結果・図形の一覧（`ItemListRowDrag` はしきい値の置き場所だけ変える）・インポート・下絵は変えない。

### タスクの分け方（各タスクの終わりで `node --test` が `fail 0`、`node tools/check-rules.js` が終了コード0、画面が起動時にエラーにならない）
*   タスク1〜4は下回り（保存先の口・比べ方の元・2つの規則のファイル）。タスク5〜8は `CanvasLibrary`（構成の状態（5）→キャンバスの名前の決まり（6a）→キャンバスの置き場所と削除（6b）→名前の確かめと上書き（7）→プロジェクト・フォルダの操作（8））。タスク9は一覧の表示。タスク10は図形の一覧のしきい値の共有（図形の一覧の動きを変えないことを単独で監査する）、タスク11は一覧の行のドラッグ。タスク12〜13は開く（ファイル）の小窓と流れ。タスク14は開発資料の反映。
*   依存の順序：タスク4はタスク2・3、タスク5はタスク1・3・4、タスク6aはタスク2・5、タスク6bはタスク6a、タスク7はタスク6b、タスク8はタスク6b、タスク9はタスク8、タスク11はタスク9・10、タスク13はタスク7・12の後。
*   タスク5の時点では、新規作成のキャンバスは構成に入らず一番目のプロジェクトにあるとみなされる（タスク6bで置き場所に入る。タスク6aの時点でも同じで、「無題 n」・名前のぶつかりは置き場所のプロジェクトで判定するが、作ったキャンバスは一番目のプロジェクトにあるとみなされる）。タスク5〜8の間は画面の一覧が今の形のまま（`rows` はまだ使わない）。タスク7の `checkNewCanvasName`・`overwriteCanvasFromShapes` はタスク13まで呼ばれない（テストだけが使う）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/io/`（保存先・ファイル名の規則）、`./js/edit/`（構成の状態と手順・木と名前の規則・ファイル操作の流れ）、`./js/palette/`（一覧の表示・名前がぶつかったときの小窓）、`./js/wiring/`（一覧の行のドラッグの進行）、`./js/core/`（ドラッグのしきい値の共有・JSDocのみの更新）、`./js/main.js`・`./index.html`（つなぐ所・画面）、`./test/`。
*   **関連する論理クラス**:
    *   `CanvasStorage`（更新。`meta` の2キー・まとめた書き込み `commitTreeChange`・記録と置き場所の書き込み `putRecordWithTreeUpdate`）
    *   `DocumentFileIO`（更新。export 関数 `toCanvasNameKey`）
    *   `CanvasTreeRules`（新規。木の規則）
    *   `CanvasNameRules`（新規。名前の規則）
    *   `CanvasLibrary`（更新。構成の状態・開閉・置き場所・名前の判定・上書き・プロジェクト／フォルダの操作・移動）
    *   `CanvasFileOperations`（更新。開く（ファイル）で名前がぶつかったときの流れ）
    *   `CanvasPalette`（更新。木の表示・帯・知らせ・ドラッグの見た目・リネームの欄）
    *   `CanvasNameConflictDialog`（新規。［上書き］［リネーム］［キャンセル］の小窓）
    *   `CanvasListRowDrag`（新規。一覧の行のドラッグの進行）
    *   `ListDragRules`（更新。しきい値の export、先頭の責務定義（しきい値・使う側）と `resolveDraggedRowIds` の引数の型の JSDoc）・`ItemListRowDrag`（更新。しきい値を import するだけ）・`DragTracker`・`MenuItemRules`・`KeyboardShortcuts`・`UnderlayController`（JSDocのみ）

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**
    *   `edit/`：io/・core/ の機能を組み合わせて図形一式を扱う手順。DOM・操作モードを知らず、InputTracker に依存しない。状態を持つ依存は注入で受け取る。`core/` から使うのは規則のファイルだけ。
    *   `io/`：作業データ形式の変換…保存先（IndexedDB のキャンバスの記録と下絵の記録・localStorage）とファイルの読み書きのみ。
    *   `palette/`：自己完結するUI部品（DOM操作専任）。受け取るのは注入された値とコールバックのみ。何も import しない。
    *   `wiring/`：DOMの取得・購読の登録・同期の配線。判定・計算の規則は持たず、core/ の規則と部品・palette/ のUI部品・edit/ の照会・注入された関数へ渡すだけ。
    *   `core/`：状態を持たない規則の関数・状態を持つ部品など。`core/` は `io/` を import しない。
*   **import してよい向き（表。`tools/check-rules.js` が照らす。本REQでは表を変えずに済む形にした）**
    *   `js/edit/ -> js/edit/`（自由）、`js/edit/ -> js/io/ 出元だけ: CanvasFileOperations ShapeExtentReader CanvasLibrary ClipboardController ShapeInserter SnapshotAdapter`（→ 新しい `CanvasTreeRules`・`CanvasNameRules` は `io/` を import しない。`CanvasLibrary` は `DocumentFileIO` を import してよい）、`js/edit/ -> js/core/` は列挙したファイルだけ（→ 新しい `edit/` のファイル・`CanvasLibrary` は `core/` を import しない）。
    *   `js/wiring/ -> js/core/ js/edit/ js/palette/`（→ `CanvasListRowDrag` は `core/DragTracker`・`core/ListDragRules`・`edit/CanvasTreeRules` を import してよい）、`js/wiring/ -> js/wiring/ 出元だけ: ItemListWiring 先だけ: ItemListRowDrag`（→ `CanvasListRowDrag` はほかの `wiring/` を import しない。`main.js` が生成する）。
    *   `js/palette/ -> なし`、`js/main.js -> js/edit/ js/io/ js/core/ js/palette/ js/wiring/`、`test/ -> js/ node:`。
*   **判断の要る向き（監査で見る）**：`wiring/` が `core/` の状態を持つ部品を生成して持つのは、今は `ItemListRowDrag` と `SidePanelWiring` の `DragTracker` の2つだけ（本REQで `CanvasListRowDrag` の `DragTracker` が加わる。最終タスクで資料へ反映）。`edit/` 内の import は、手順・UIの手順がその規則を import する形など列挙した形だけ（本REQで「`CanvasLibrary` が `CanvasTreeRules`・`CanvasNameRules` を、`CanvasNameRules` が `CanvasTreeRules` を import する形」が加わる。最終タスクで反映）。
*   **責務の持ち主（2章）**：画面の配置の値（寸法）→ `index.html` の `:root`・`body` のカスタムプロパティだけ。画面の配色 → `index.html` の配色の定義の `:root` だけ（色を足すときはそこに役割の名前を足す）。再描画・UI同期のきっかけ → `main.js` の同期関数と各 `onChange`（例外：`wiring/` の表示を同期する購読）。下絵の状態とその保存先への読み書き → `js/edit/UnderlayController.js` だけ。持ち主の外で書かない。
*   **関連ファイルの先頭の責務定義（抜粋）**
    *   `CanvasStorage`：IndexedDB へのキャンバス記録と最後に開いていたキャンバスの識別子の読み書き。作業データの中身は解釈しない。import を持たない。すべての読み書きは呼び出し時点で同期的にトランザクションを生成する。
    *   `CanvasLibrary`：キャンバス一覧の管理（起動時の復元・開く・新規作成・名前の変更・削除・切り替え処理・自動保存・保存失敗の状態）。DOMに触れない。import は今 `DocumentSerializer` のみ。クラスの JSDoc の「非同期保存と切り替えの順序の保証」「保存に失敗した変更の保持」「`#isSwitching`」「処理中の直列化」「公開メソッドのPromise（rejectしない）」を新しい操作でも守る。
    *   `CanvasFileOperations`：開く・インポート・出力の手順とパレットの表示同期用の状態の合成。DOMに触れない。依存は注入で受け取る。
    *   `DocumentFileIO`：ファイルの読み書きとファイル名とキャンバス名の変換。スプライトのJSのファイル名の規則の唯一の定義箇所。状態を持たない。
    *   `CanvasPalette`：キャンバスパレットのDOM操作を担う自己完結UI部品。操作の実行・行のロックの判定は注入されたコールバック・規則の関数へ委譲する。名前は `textContent` だけで設定する。
    *   `PngExportDialog`：小窓の開閉・ボタンの通知・開いている間のキーを後ろ（documentのbubbleの購読）へ渡さない自己完結UI部品（前例）。
    *   `ItemListRowDrag`：一覧の行のドラッグの進行（押下・閾値・移動・離す・取りやめ・自動スクロール）。判定・計算は `ListDragRules` へ渡す（前例）。`ListDragRules`：行のドラッグの規則（状態を持たない）。`DragTracker`：1回のドラッグのライフサイクル（ドラッグの意味は知らない）。
    *   `MenuItemRules.isCanvasManageLocked`：キャンバスの管理のロックの判定の1か所（`isListLocked` が真、または `canManage` が真でない）。
    *   `UnderlayController.handleCanvasLibraryChange`：一覧の識別子の差で下絵の記録を消す（起動時は一覧に無い記録をまとめて消す）。
    *   `SidePanelColumn`／`SidePanelWiring`：パネルの見出し以外の固定の高さ（ボタンの帯・知らせの欄）は実測の差で求まる（パネルを足す・帯を足すときに3つは変えない）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章の層の地図の `io/` の行：「保存先（IndexedDB のキャンバスの記録と下絵の記録・localStorage）」を「保存先（IndexedDB のキャンバスの記録・キャンバスの一覧の構成（プロジェクト・フォルダ・置き場所・開閉）と下絵の記録・localStorage）」にする。
*   1章「表で照らせない、判断の要る向き」：
    *   「`wiring/` が `core/` の状態を持つ部品を生成して持つのは、`ItemListRowDrag` の `DragTracker` と `SidePanelWiring` の `DragTracker` の2つだけ」を「…`ItemListRowDrag`・`CanvasListRowDrag`・`SidePanelWiring` の `DragTracker` の3つだけ」にする。
    *   「`edit/` 内の import は…だけ」の列挙に「キャンバスの一覧の管理 `CanvasLibrary` が木の規則 `CanvasTreeRules`・名前の規則 `CanvasNameRules` を、`CanvasNameRules` が `CanvasTreeRules` を import する形」を足す。
*   2章 責務の持ち主に2行足す：
    *   「キャンバスの一覧の木（プロジェクト・フォルダ・キャンバスの親子・並び・既定のプロジェクトへのみなし・落とし先）の規則 → `js/edit/CanvasTreeRules.js` だけ（構成の状態は `js/edit/CanvasLibrary.js` だけが持つ）」
    *   「キャンバス・プロジェクト・フォルダの名前の正規化と同じ名前の判定・新しい名前の付け方 → `js/edit/CanvasNameRules.js` だけ（書き出すファイル名が同じになるかの比べ方の元は `js/io/DocumentFileIO.js` の `toCanvasNameKey`）」
*   import の向きの表（`import-rules`）は変えない（本計画の形では表の範囲で収まる）。各タスクで影響が判明したら、この欄へ追記する。

## 3. タスクリスト
*   [x] タスク1: 保存先に構成の口を足す（`CanvasStorage` の `meta` の2キー・まとめた書き込み）
    *   **監査** : あり（保存の形の変更・トランザクションの新しい口）
    *   **対象ファイル** :
        *   `./js/io/CanvasStorage.js` :（更新）
    *   **作業内容** :
        *   `STORAGE_CONFIG` に `canvasTreeKey: 'canvasTree'`・`collapsedNodeIdsKey: 'canvasTreeCollapsed'` を足す（`databaseVersion` は1のまま。`#handleUpgrade` は変えない）。JSDoc の説明に2キーを足す。
        *   typedef `CanvasTreeData`（構成。本モジュールは中身を解釈しない不透明な値。形の正本は `edit/CanvasTreeRules.js` の `CanvasTree`）を足す。
        *   公開メソッドを足す（すべて `#runTransaction` を通し、呼び出し時点で同期的にトランザクションを作る）：
            *   `getCanvasTree()`：`meta` の `canvasTree` の値を返す（無ければ `null`。検証は呼び出し側）。
            *   `getCollapsedNodeIds()`：`meta` の `canvasTreeCollapsed` の値を返す（無ければ `null`。検証は呼び出し側）。
            *   `setCollapsedNodeIds(ids)`：`canvasTreeCollapsed` に書く。
            *   `commitTreeChange({ tree, putRecords = [], deleteRecordIds = [] })`：`[canvasStoreName, metaStoreName]` の readwrite の1つのトランザクションで、`deleteRecordIds` の記録を消し、`putRecords` の記録を書き、`tree` を `canvasTree` に書く（どれかが失敗すれば全体が中断され reject。一部だけ変わった状態を残さない）。
            *   `putRecordWithTreeUpdate(record, updateTree)`：`[canvasStoreName, metaStoreName]` の readwrite の1つのトランザクションで、`record` を書き、`meta` の `canvasTree` を読み（`renameRecord` と同じく要求の `onsuccess` の中で）、`updateTree(読んだ値。無ければ null)` の戻り値が `null` でなければそれを `canvasTree` に書く。`updateTree` が例外を投げたら `transaction.abort()` で全体を中断する（記録も書かれず reject）。本モジュールは構成の中身を解釈しない（`updateTree` は呼び出し側の関数）。JSDoc に、使い手（置き場所がまだ書かれていないキャンバスの記録を書く `CanvasLibrary` の自動保存）と、記録と置き場所を同じトランザクションで書くためにある旨を書く。
        *   先頭の責務定義（3行以内）を「キャンバス記録・最後に開いていたキャンバスの識別子・キャンバスの一覧の構成（プロジェクト・フォルダ・置き場所）と開閉の読み書き」に直す。クラスの JSDoc の「書き込み順序の保証」に、2つのストアにまたがるトランザクションも生成順に実行される旨を1文足す。
        *   テストは置かない（`indexedDB` に依存。今も `CanvasStorage` のテストは無い）。`node --test`・`node tools/check-rules.js` が通ることを確かめる。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク1を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク2: 書き出すファイル名の比べ方の元（`DocumentFileIO.toCanvasNameKey`）
    *   **監査** : あり（ファイル名の規則の切り出し。書き出すファイル名を変えないこと）
    *   **対象ファイル** :
        *   `./js/io/DocumentFileIO.js` :（更新）
        *   `./test/io/DocumentFileIO.test.js` :（更新）
    *   **作業内容** :
        *   `#toBaseName` の本体を、モジュールの（export しない）関数 `toFileBaseName(canvasName)` へ移し、`#toBaseName` はそれを呼ぶだけにする（規則・結果は変えない）。
        *   export 関数 `toCanvasNameKey(canvasName)` を足す：`toFileBaseName(canvasName).toLowerCase()`。JSDoc：同じプロジェクトに同じ名前のキャンバスを置かない判定の比べ方の元（書き出すファイル名（拡張子を除く）が大文字と小文字の違いを除いて同じなら同じ名前。Windows のファイル名は大文字と小文字を区別しないため）。例：「Hero」と「hero」、「a/b」と「a_b」、「_hero」と「hero」、「hero.」と「hero」は同じ。使うのは `CanvasLibrary`（`CanvasNameRules` の関数へ `toNameKey` として渡す）。
        *   先頭の責務定義・クラスの JSDoc に「書き出すファイル名が同じになるかの比べ方の元（`toCanvasNameKey`）も本モジュールが定める」旨を足す（3行以内を守る）。
        *   `toCanvasName` の JSDoc はこのタスクでは直さない（タスク4・6aで作る関数を参照するため、それらがそろうタスク6aで直す）。
        *   テスト：`toCanvasNameKey` の上の例、空・文字列以外（「無題」の比べ方になる）、`toSpriteModuleFileName`・`toPngFileName` の既存のテストがそのまま通ること。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク2を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク3: 木の規則（`CanvasTreeRules` 新規）
    *   **監査** : あり（新しい規則のファイル。後のキャラクターエディタの土台）
    *   **対象ファイル** :
        *   `./js/edit/CanvasTreeRules.js` :（新規）
        *   `./test/edit/CanvasTreeRules.test.js` :（新規）
    *   **作業内容** :
        *   先頭の責務定義：キャンバスの一覧の木（プロジェクト → 入れ子のフォルダ → キャンバス）の規則（構成の読み取り・実際の親とみなし・子孫・並び・一覧の行・落とし先・構成の変更）を状態を持たない関数として提供する。DOM・保存先・名前の比べ方を知らず、何も import しない。
        *   typedef：`CanvasTree`（`{ projects: Array<{id, name}>, folders: Array<{id, name, parentId}>, canvasParents: Object<string, string> }`。保存の形の正本。2章「最初に決めること1」の説明を JSDoc に書く）・`CanvasTreeCanvas`（`{ id, name }`。キャンバスの要約）・`CanvasTreeRow`（`{ id, kind, name, depth, ancestorIds, collapsed, isEmpty, isOpen, draggable, deletable }`）。定数 `NODE_KIND`（`PROJECT: 'project'`・`FOLDER: 'folder'`・`CANVAS: 'canvas'`）。
        *   関数（すべて引数を書き換えず、新しい値を返す。JSDoc に引数・戻り値・決まりを書く）：
            *   `readCanvasTree(raw)`：保存先から読んだ値を検証して `CanvasTree` を返す。オブジェクトでない・有効なプロジェクトが1つも無いなら `null`。`id`・`name` が文字列でない項目・空の `id`・プロジェクトとフォルダを通して重複した `id`（先のものを残す）は除く。`parentId` が文字列でないフォルダは除く。`canvasParents` は値が文字列の自分のキーだけ残す。
            *   `createInitialTree(projectId, projectName, canvasIds)`：プロジェクト1つと、その直下に `canvasIds` をすべて入れた構成。
            *   `compareNodeNames(a, b)`：名前の並び（`Intl.Collator('ja', { numeric: true, sensitivity: 'accent' })` をモジュールで1回だけ作って使う）。
            *   `resolveFirstProjectId(tree)`：名前順（同じならid順）の先頭のプロジェクト。無ければ `null`。
            *   `getContainerKind(tree, id)`：`'project'`・`'folder'`・`null`（キャンバスはここでは見ない）。
            *   `resolveParentId(tree, id)`：フォルダ・キャンバスの実際の親。フォルダは「親が今あるプロジェクトかフォルダで、親をたどって自分へ戻らない」ならその親、そうでなければ一番目のプロジェクト。キャンバスは `canvasParents` の値が今あるプロジェクトかフォルダならそれ、そうでなければ一番目のプロジェクト。プロジェクトは `null`。たどる回数はフォルダの数で打ち切る（輪で止まらない）。
            *   `resolveProjectId(tree, id)`：属するプロジェクト（プロジェクトは自分）。
            *   `listContainerChainIds(tree, containerId)`：その入れ物と上の連なり（`[自分, 親, …, プロジェクト]`）。作った物を見えるように開くときに使う。
            *   `isSameOrInside(tree, id, containerId)`：`id` が `containerId` 自身か、その中（実際の親をたどって）か。
            *   `listSubtree(tree, canvasIds, containerId)`：中のフォルダの識別子と中のキャンバスの識別子（`canvasIds` のうち）を `{ folderIds, canvasIds }` で返す（自分は含めない）。後のキャラクターエディタの「このフォルダ・プロジェクトのキャンバス」の照会にも使える。
            *   `buildCanvasTreeRows({ tree, canvases, collapsedIds, openCanvasId })`：2章 要件1の並びで行を返す（閉じた入れ物の中は出さない）。`depth` はプロジェクト0、`ancestorIds` は上の入れ物の識別子（近い順でなくてよいが JSDoc に順を書く）、`collapsed` は入れ物が閉じているか（キャンバスは偽）、`isEmpty` は中に何も無いか（キャンバスは真）、`isOpen` は開いているキャンバスか、`draggable` はフォルダ・キャンバスで真、`deletable` はプロジェクトが2つ以上あるとき（フォルダ・キャンバスは常に真）。
            *   `resolveDropParent({ tree, canvasIds, draggedId, targetId })`：2章 要件5の落とし先（入れ物の識別子か `null`）。動かす物がフォルダ・キャンバス（`canvasIds` にある）でない・`targetId` が `null`・一覧に無い・自分自身・自分の中・今の実際の親と同じなら `null`。
            *   `canStartNodeDrag({ button, hasModifier, isDragging, isLocked, draggable })`：`button === 0 && !hasModifier && !isDragging && !isLocked && draggable === true`。`isDragging` はほかのドラッグ（キャンバスの左ドラッグ・パン、図形の一覧の行のドラッグ、右のパネルの列の境目のドラッグ）の最中か（前例の `ItemListRules.canStartRowDrag` の `isDragging` と同じ扱い。2章 要件5）。
            *   `placeCanvasIfMissing(raw, canvasId, parentId)`：置き場所がまだ書かれていないキャンバスの記録を書くときの構成の更新（2章「最初に決めること1」）。`readCanvasTree(raw)` が `null` なら `null`（書かない）、その構成の `canvasParents` に `canvasId` があれば `null`（書かない。先に書かれた値を残す）、無ければ `canvasParents[canvasId] = parentId` を足した新しい構成を返す。JSDoc に「無ければ足すだけ」にする理由を書く。
            *   構成の変更：`addProject(tree, { id, name })`・`addFolder(tree, { id, name, parentId })`・`renameContainer(tree, id, name)`・`moveNode(tree, id, parentId)`（フォルダなら `parentId`、それ以外はキャンバスとして `canvasParents[id]`）・`removeCanvases(tree, canvasIds)`（`canvasParents` から除く）・`removeContainer(tree, containerId, canvasIds)`（自分・中のフォルダ・中のキャンバスの `canvasParents` を除く）。
        *   テスト：読み取りの検証（不正な項目・重複id・プロジェクト0個で `null`）・最初の構成・名前の並び（「無題 2」<「無題 10」、大文字小文字を区別しない、同じならid順）・一番目のプロジェクト・みなし（`canvasParents` に無い・親が無い・輪になったフォルダ）・属するプロジェクト・上の連なり・子孫・行の並び（フォルダが上・閉じた中は出ない・深さ・`deletable`）・落とし先の表（入れ物の上・キャンバスの上・自分・自分の中・今の親と同じ・行なし・プロジェクトを動かす）・`canStartNodeDrag`（ほかのドラッグ中は偽を含む）・`placeCanvasIfMissing`（読めない値で `null`・すでにあれば `null`・無ければ足す・引数を書き換えない）・各変更が引数を書き換えないこと。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク3を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク4: 名前の規則（`CanvasNameRules` 新規）と、名前の正規化を `CanvasLibrary` から移す
    *   **監査** : あり（新しい規則のファイル・同じ名前の判定・規則の移動）
    *   **対象ファイル** :
        *   `./js/edit/CanvasNameRules.js` :（新規）
        *   `./js/edit/CanvasLibrary.js` :（更新。正規化の置き換えのみ）
        *   `./test/edit/CanvasNameRules.test.js` :（新規）
    *   **作業内容** :
        *   先頭の責務定義：キャンバス・プロジェクト・フォルダの名前の規則（正規化・同じ名前の判定・新しい名前・番号を足した名前）を状態を持たない関数として提供する。import は `CanvasTreeRules` だけ。キャンバス名の比べ方は引数 `toNameKey`（呼ぶ側が `io/DocumentFileIO` の `toCanvasNameKey` を渡す）で受け取り、`io/` を import しない。
        *   定数（export しない）：名前の最大文字数 `NAME_MAX_LENGTH = 100`（`Array.from` で数える）、新しいプロジェクトの接頭辞 `'プロジェクト '`、新しいフォルダの接頭辞 `'フォルダ '`。
        *   関数：
            *   `normalizeName(rawName)`：今の `CanvasLibrary.#normalizeName` と同じ（前後の空白を除き、100文字を超えれば先頭から切り詰め（サロゲートペアを分断しない）、切り詰めで末尾に残った空白も除く。文字列でない・空白のみなら `''`）。キャンバス・プロジェクト・フォルダの共通の唯一の規則。
            *   `toNodeNameKey(name)`：プロジェクト・フォルダの名前の比べ方（`normalizeName(name).toLowerCase()`）。
            *   `findCanvasNameConflict({ tree, canvases, projectId, name, excludeId = null, toNameKey })`：`projectId` のプロジェクトに属するキャンバス（`excludeId` を除く）のうち、`toNameKey(name)` が同じ最初の1つ（名前順）を返す。無ければ `null`。
            *   `findFolderNameConflict({ tree, parentId, name, excludeId = null })`：実際の親が `parentId` のフォルダ（`excludeId` を除く）のうち `toNodeNameKey` が同じもの。無ければ `null`。
            *   `findProjectNameConflict({ tree, name, excludeId = null })`：同じくプロジェクトどうし。
            *   `findMoveConflict({ tree, canvases, nodeId, parentId, toNameKey })`：移すとやめる理由（`{ kind: 'folder'|'canvas', name }`）か `null`。フォルダを移すとき移し先 `parentId` の直下に同じ名前のフォルダ（自分を除く）があれば `folder`（name は移すフォルダの名前）。属するプロジェクトが変わるとき、移す物（キャンバスなら自分、フォルダなら中のキャンバスすべて）のうち移し先のプロジェクトのキャンバスと `toNameKey` が同じものがあれば `canvas`（name は移す側のキャンバスの名前。名前順で最初）。移す物どうしの重複は見ない（今ある重複は触らない）。
            *   `nextProjectName(tree)`：「プロジェクト n」（ほかのプロジェクトと `toNodeNameKey` がぶつからない最小の正の整数）。`nextFolderName(tree, parentId)`：「フォルダ n」（同じ親のフォルダとぶつからない最小）。番号の探し方は内部の1つの関数で共有する。
            *   `suggestNumberedName(name, isTaken)`：`normalizeName(name)` に「 2」「 3」…を足した、`isTaken` が偽になる最初の名前。足した結果が100文字を超えるときは、元の名前を切り詰めて（末尾の空白も除いて）100文字に収める。
        *   `CanvasLibrary`：`CANVAS_NAME_MAX_LENGTH` と `#normalizeName` を消し、`CanvasNameRules` の `normalizeName` を import して同じ所で使う（動きは変えない）。クラスの JSDoc・メソッドの JSDoc の「`CANVAS_NAME_MAX_LENGTH`」「`#normalizeName`」の参照を `CanvasNameRules.normalizeName` に直す。「依存の制約」の import の列挙に `CanvasNameRules` を足す。`UNTITLED_NAME_PREFIX`・`#nextUntitledName` はタスク6aで移すので、ここでは触らない。
        *   テスト：`normalizeName`（今の名前の変更のテストと同じ例・100文字・サロゲートペア）・`toNodeNameKey`・各ぶつかりの判定（`toNameKey` に実物の `toCanvasNameKey` を渡し、「Hero」/「hero」・「a/b」/「a_b」がぶつかる、別のプロジェクトならぶつからない、`excludeId`）・移動の判定（同じプロジェクトの中のキャンバスの移動はぶつからない、別のプロジェクトへのフォルダの移動で中のキャンバスがぶつかる、移し先の親のフォルダ名）・新しい名前（1が空いていれば1、大文字小文字違いもぶつかる）・番号を足した名前（「hero」→「hero 2」、「hero 2」が使われていれば「hero 3」、100文字）。既存の `CanvasLibrary` のテストがそのまま通ること。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク4を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク5: `CanvasLibrary` に構成の状態を持たせる（起動時の読み込みと移行・開閉・`getState` の行と知らせ）
    *   **監査** : あり（状態の持ち主・保存の移行・起動の手順）
    *   **対象ファイル** :
        *   `./js/edit/CanvasLibrary.js` :（更新）
        *   `./js/edit/CanvasFileOperations.js` :（更新。typedef `CanvasFileOperationsState` の JSDoc のみ）
        *   `./test/edit/CanvasLibrary.tree.test.js` :（新規）
        *   `./test/edit/CanvasLibrary.collapse.test.js`・`./test/edit/CanvasLibrary.items.test.js`・`./test/edit/InsertTarget.flow.test.js` :（更新。偽の保存先に新しい口を足すだけ）
    *   **作業内容** :
        *   `CanvasTreeRules`・`CanvasNameRules` から必要な関数を import する。クラスの JSDoc「依存の制約」の import の列挙に `CanvasTreeRules` を足す（`CanvasNameRules` はタスク4で足し済み）。
        *   先頭の責務定義（3行以内）に「プロジェクト・フォルダの構成（置き場所・開閉）の状態とその操作」と「上書き」を足す（扱う操作の列挙。上書きはタスク7、プロジェクト・フォルダの作成・名前の変更・中身ごとの削除・移動はタスク8で足すが、先頭の責務定義はここでまとめて直す）。
        *   private 状態を足す：`#tree`（`CanvasTree`。初期値は空の構成）・`#collapsedIds`（`Set<string>`）・`#treeNotice`（`TreeNotice|null`。typedef `TreeNotice`＝`{ kind: 'canvasNameTaken'|'folderNameTaken'|'projectNameTaken'|'moveCanvasNameTaken'|'moveFolderNameTaken', name: string }` を足す。知らせを立てるのはタスク6a・8）。
        *   `#issueNodeId(prefix)`：`'project'`／`'folder'` の識別子を採番（`<prefix>-<Date.nowの36進>-<Math.randomの36進8文字>`。構成に同じidがあれば採り直す。形式はこのメソッドに閉じる）。
        *   `start()`：`open`・`getAllRecords`・`getLastOpenedId` に続けて `getCanvasTree`・`getCollapsedNodeIds` を同じ `try` で読む（失敗は今と同じ `'unavailable'`）。記録の検証の後、`readCanvasTree(raw)` が `null` なら（`raw` があれば `console.warn`）`createInitialTree(#issueNodeId('project'), nextProjectName(空の構成), 検証を通った記録のid)` で移行の構成を作り `commitTreeChange({ tree })` を `await` で書く（失敗は `console.warn` のみ。2章「最初に決めること1」）。開閉は文字列の配列なら `Set` に、それ以外は空。そのあとの候補の決め方・開き方は今のまま。`'unavailable'` の経路では、メモリ上の「無題 1」の要約を作ったあと `createInitialTree(id, nextProjectName(空), [その要約のid])` をメモリにだけ持つ（書かない）。
        *   `toggleNodeCollapsed(id)`：受理条件は読み込み中でない・`id` が構成のプロジェクトかフォルダ（`'unavailable'`・処理中でも受け付ける）。`#collapsedIds` を反転して通知し、`'unavailable'` でなければ `#saveCollapsed()` を呼ぶ。戻り値は変えたか。`#saveCollapsed()`：構成にある識別子だけの配列を `setCollapsedNodeIds` へ渡し、完了は待たず、失敗は `console.warn` のみ（`issue` を立てない。表示だけの状態のため）。`#expandContainers(containerId)`（`listContainerChainIds` の識別子を `#collapsedIds` から除き、変わったら `#saveCollapsed()`。使うのはタスク6b・8）もここで足す。
        *   `getState()` に `rows`（読み込み中は `[]`。それ以外は `buildCanvasTreeRows({ tree: #tree, canvases: 要約, collapsedIds, openCanvasId })`）と `treeNotice` を足す。typedef `CanvasLibraryState` に2つを足す（`rows` の要素の型は `CanvasTreeRules` の `CanvasTreeRow` を参照）。`CanvasFileOperations.getState()` は `CanvasLibrary.getState()` の値をそのまま含むので、`js/edit/CanvasFileOperations.js` の typedef `CanvasFileOperationsState` の「上記以外のプロパティ」の列挙（25行付近）にも `rows`・`treeNotice` を足す（JSDoc のみ。処理は変えない）。パレット側の typedef `CanvasLibraryState` の写し（`js/palette/CanvasPalette.js`）は、パレットが `rows`・`treeNotice` を読み始めるタスク9でそろえる。
        *   クラスの JSDoc に「■ プロジェクト・フォルダの構成」を足す：持つ状態、保存の形（2キー・記録に親を持たない理由）、移行、みなし、開閉の扱い（`'unavailable'` で書かない・失敗は `console.warn`・自動保存の契機にしない）、構成を変える操作は成功してからメモリを変える（新規作成だけは要約と同時。タスク6b）。「■ 起動時の復元」に構成と開閉の読み込みを足す。
        *   既存の3つのテストの偽の保存先に `getCanvasTree`（`null`）・`getCollapsedNodeIds`（`null`）・`setCollapsedNodeIds`・`commitTreeChange`（`putRecords` を記録へ入れ、`deleteRecordIds` を記録から消し、`tree` を控える）・`putRecordWithTreeUpdate`（記録を入れ、控えた構成に `updateTree` を当て、`null` でなければ控え直す。使うのはタスク6b）を足す（ほかは変えない）。
        *   テスト（`CanvasLibrary.tree.test.js`）：構成のキーが無い起動で「プロジェクト 1」に全キャンバスが名前順で並び、構成が1回書かれ、記録は書き換えられない／構成がある起動で、フォルダが上・名前順・深さの行になる／`canvasParents` に無いキャンバス・親の無いフォルダが一番目のプロジェクトの直下に出る／開閉で行が隠れ、`setCollapsedNodeIds` に書かれ、再起動（同じ偽の保存先で新しい `CanvasLibrary`）で戻る／`'unavailable'`（`open` の失敗）で「プロジェクト 1」の中に「無題 1」の行が出て、開閉はできるが保存先へ書かない／読み込み中は `rows` が空／構成の書き込みの失敗でも起動は続く。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク5を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク6a: `CanvasLibrary` のキャンバスの名前の決まり（「無題 n」・新規作成と名前の変更のぶつかりの判定・知らせ）
    *   **監査** : あり（名前の決まりの経路・知らせの状態・規則の移動）
    *   **対象ファイル** :
        *   `./js/edit/CanvasLibrary.js` :（更新）
        *   `./js/edit/CanvasNameRules.js` :（更新。「無題 n」を足す）
        *   `./js/io/DocumentFileIO.js` :（更新。`toCanvasName` の JSDoc のみ）
        *   `./test/edit/CanvasNameRules.test.js` :（更新）
        *   `./test/edit/CanvasLibrary.treeNames.test.js` :（新規）
        *   既存の `CanvasLibrary` を使うテスト（タスク5の3つ） :（必要なときだけ更新。同じプロジェクトに同じ名前を作っている所があれば名前を変える）
    *   **作業内容** :
        *   `CanvasNameRules` に `nextUntitledCanvasName({ tree, canvases, projectId, toNameKey })` を足す（「無題 n」。そのプロジェクトのキャンバスと `toNameKey` がぶつからない最小の正の整数。番号の探し方はタスク4の内部の1つの関数を使う。接頭辞 `'無題 '` の定数はここへ移す）。テストを足す（別のプロジェクトの「無題 1」は数えない、「無題 1」と大文字小文字・書き出すファイル名が同じになる名前もぶつかる）。
        *   `CanvasLibrary` の `UNTITLED_NAME_PREFIX`・`#nextUntitledName` を消し、`nextUntitledCanvasName` を使う：
            *   `#createAndEnter` の名前は `normalizeName(rawName)` が空なら `nextUntitledCanvasName`。数えるプロジェクトは、この時点では `#resolveCreationParentId()` の属するプロジェクト（`resolveProjectId`）。タスク6bで `#createAndEnter` に足す置き場所の引数のプロジェクトに替える（この時点では新しいキャンバスは構成に入らず、一番目のプロジェクトにあるとみなされる。2章「タスクの分け方」）。
            *   `'unavailable'` のメモリ上のキャンバス：プロジェクトの識別子（`#issueNodeId('project')`）を先に採番し、`canvases: []` とその識別子で求める（「無題 1」になる。構成はタスク5のとおりその識別子で `createInitialTree` する）。
        *   `io/DocumentFileIO.js` の `toCanvasNameKey` を import し、名前の判定に `toNameKey` として渡す。クラスの JSDoc「依存の制約」の import の列挙に `DocumentFileIO`（`toCanvasNameKey`。書き出すファイル名の比べ方の元）を足す。
        *   `io/DocumentFileIO.js`（JSDoc のみ。処理は変えない）：`toCanvasName` の JSDoc の「前後の空白の除去・文字数の切り詰め・空の場合の命名は`CanvasLibrary`が名前の変更と同じ規則で行う」を「前後の空白の除去・文字数の切り詰め・空の場合の命名は、`CanvasLibrary` が名前の規則（`edit/CanvasNameRules` の `normalizeName`・`nextUntitledCanvasName`）で行う」に直す（`normalizeName` はタスク4、`nextUntitledCanvasName` は本タスクで `CanvasNameRules` にそろうため、ここで直す）。
        *   `#resolveCreationParentId()`：開いているキャンバスが一覧にあればその実際の親（`resolveParentId`）、無ければ一番目のプロジェクト。JSDoc に「新しく作る物の置き場所の1か所」である旨を書く（使い手：本タスクの名前の判定、タスク6bの新規作成の置き場所、タスク7の `checkNewCanvasName`、タスク8の `createFolder`）。
        *   `createCanvasFromShapes(rawName, items)`：受理したら知らせを消す。判定するプロジェクトは `#resolveCreationParentId()` の属するプロジェクト。正規化した名前が空でなく、そのプロジェクトにぶつかるキャンバス（`findCanvasNameConflict`）があれば、作らずに知らせ `canvasNameTaken`（name は入れようとした名前）で `false`（`#prepareLeave` より前。副作用なし）。JSDoc の「（重複は許す）」を直す（置き場所へ入れること・作った後に開くことはタスク6bで足す）。
        *   `renameCanvas(id, rawName)`：受理したら知らせを消す。そのキャンバスのプロジェクトに、自分を除いて `toNameKey` が同じキャンバスがあれば（`findCanvasNameConflict` の `excludeId`）、書かずに知らせ `canvasNameTaken` で `false`。それ以外は今のまま。
        *   `openCanvas(id)`：受理したら知らせを消す（2章 要件3）。`#enterCanvas` の手順6でも知らせ（`#treeNotice`）を消す（切り替えの成功時）。
        *   クラスの JSDoc：「■ プロジェクト・フォルダの構成」に知らせ（`#treeNotice`。立てる操作と消す契機＝管理の操作を受け付けたとき・切り替えの成功時。開閉では消さない。2章 要件3）を足す。「■ 名前の変更」の「名前の重複は許す」を「同じプロジェクトのほかのキャンバスと同じ名前（`toCanvasNameKey` が同じ）は受け付けず知らせる。自分自身との比べは除く。今ある重複は確かめない」に直す。「■ 新規キャンバスの命名規則」を「同じプロジェクトの中で」に直し、規則の置き場所を `CanvasNameRules.nextUntitledCanvasName` と書く。
        *   テスト（`CanvasLibrary.treeNames.test.js`）：「無題 n」が置き場所のプロジェクトのキャンバスだけで数えられる（別のプロジェクトの「無題 1」は数えない。この時点では名前だけを確かめ、置き場所はタスク6bで確かめる）／開く（ファイル）の名前がぶつかると作らず知らせ（「Hero」と「hero」、「a/b」と「a_b」）、切り替え前の保存も起きない、別のプロジェクトなら作れる／名前の変更がぶつかると断られ知らせ、自分の大文字小文字だけの変更は通る、今ある重複の片方の名前の変更（ぶつからない名前へ）は通る／知らせが、次に受け付けた名前の変更・切り替えの成功で消える／`'unavailable'` のメモリ上のキャンバスが「無題 1」。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク6aを記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク6b: `CanvasLibrary` のキャンバスの置き場所と削除（新規作成の置き場所・置き場所がまだ書かれていないキャンバスの保存・削除の書き込み）
    *   **監査** : あり（切り替えの手順・順序の保証・自動保存の書き込みの経路の変更）
    *   **対象ファイル** :
        *   `./js/edit/CanvasLibrary.js` :（更新）
        *   `./test/edit/CanvasLibrary.treeCanvas.test.js` :（新規）
        *   既存の `CanvasLibrary` を使うテスト（タスク5の3つ） :（必要なときだけ更新。削除が `deleteRecord` ではなく `commitTreeChange` を通るようになるため、削除の書き込みを確かめている所があれば偽の保存先の見方を直す）
    *   **作業内容** :
        *   private 状態 `#unplacedCanvasIds`（`Set<string>`。置き場所がまだ書かれていないキャンバス。2章「最初に決めること1」）を足す。
        *   `#createAndEnter` に置き場所の引数（`parentId`）を足す：「無題 n」を数えるプロジェクトを `parentId` の属するプロジェクトに替える（タスク6aの `#resolveCreationParentId()` からの置き換え）。要約の登録と同時にメモリの構成へ置き場所を入れ（`moveNode`）、記録は `commitTreeChange({ tree: 新しい構成, putRecords: [記録] })` で書く。書けなかったとき（`'writeFailed'`）：記録の無いまま開く経路（起動時・削除後、利用者の操作で「はい」）では `#unplacedCanvasIds` に控える（`#enterCanvas` の前）。「いいえ」で中止・確定手順で中止したときは要約と構成の置き場所の両方を除き（控えたなら控えも除く）、書き込み済みなら `commitTreeChange({ tree: 除いた構成, deleteRecordIds: [id] })` で消す（失敗は `console.warn` のみ）。
        *   `createCanvasFromShapes`（新規作成 `createCanvas` もこれへ委譲する）：置き場所 `#resolveCreationParentId()` を `#createAndEnter` へ渡し、作って開けたら `#expandContainers(置き場所)`。JSDoc に置き場所と開くことを足す。
        *   `#saveOpenCanvasNow()`：書く先のキャンバスが `#unplacedCanvasIds` にあれば、`putRecord(record)` の代わりに `putRecordWithTreeUpdate(record, (raw) => placeCanvasIfMissing(raw, canvasId, 呼んだ時点のメモリの構成でのそのキャンバスの実際の親))` を呼ぶ（記録の組み立て・呼び出しは今と同じく同期。トランザクションは呼び出し時点で生成される）。成功したら（`#isCurrentWrite` によらず）`#unplacedCanvasIds` から除く。成功・失敗のそれ以外の扱い（`#isCurrentWrite`・`#finishInFlightSave`・保留・未保存・`'writeFailed'`）は今の `putRecord` の経路と同じ1つの続きを通す（分岐は書き込みの呼び出しだけにする）。
        *   `#openFirstLoadable` に新しい空のキャンバスを作るときの置き場所の引数を足す。起動時は一番目のプロジェクト。
        *   `deleteCanvas(id)`：受理したら知らせを消す。開いていないキャンバス・開いているキャンバスの両方で、記録の削除を `commitTreeChange({ tree: removeCanvases(構成, [id]), deleteRecordIds: [id] })` に替え、成功してから要約と構成を変え、`#unplacedCanvasIds` からも除く。手順はタスク8でも使える形の private メソッドにまとめる（今の `#deleteClosedCanvas`・`#deleteOpenCanvas` を置き換える）：`#deleteClosedCanvases(canvasIds, nextTree)`（書く→成功で要約を除き構成を `nextTree` に）・`#deleteOpenCanvases(canvasIds, nextTree, fallbackParentId)`（今の `#deleteOpenCanvas` の (1)〜(5) と同じ。(4) の書き込みが上のまとめた書き込み、(5) の成功で要約を除き構成を `nextTree` にし、新しい空のキャンバスを作るときの置き場所は `fallbackParentId`）。キャンバス1枚の削除の `fallbackParentId` は消したキャンバスの実際の親。
        *   クラスの JSDoc：「■ プロジェクト・フォルダの構成」に新規作成の置き場所と、置き場所がまだ書かれていないキャンバスの扱い（`#unplacedCanvasIds`・`putRecordWithTreeUpdate` で記録と同じトランザクションで書く・「無ければ足すだけ」の理由・構成が読めないとき書かない理由）を足す。「■ 保存に失敗した変更の保持」「■ 非同期保存と切り替えの順序の保証」に、この書き込みも呼び出し時点で同期的にトランザクションを生成し、失敗の扱いは今の自動保存と同じである旨を1文ずつ足す。「■ 削除」に、記録の削除と構成からの除去を1回の書き込み（`commitTreeChange`）で行い、成功してからメモリを変える旨と、新しい空のキャンバスの置き場所（消したキャンバスの実際の親）を足す。
        *   テスト（`CanvasLibrary.treeCanvas.test.js`）：新規作成・開く（ファイル）の作成が開いているキャンバスのフォルダへ入り、閉じていたそのフォルダとプロジェクトが開く／「無題 n」が置き場所のプロジェクトで数えられ、作ったキャンバスがそのプロジェクトの中に出る／削除が記録と構成を1回で書き、失敗でメモリが元のまま／開いているキャンバスの削除で残りへ切り替わる、何も残らなければ消したキャンバスの親に新しい空のキャンバスができる／置き場所がまだ書かれていないキャンバス：新規作成の書き込みが失敗して「はい」で開いたあと、自動保存（`flushPendingSave()`）が成功すると、偽の保存先の構成にそのキャンバスがフォルダの中の置き場所で入り、同じ偽の保存先で起動し直すとそのフォルダの中に出る／その自動保存より前に構成を変える操作が成功して構成が書かれていれば、自動保存はその構成を上書きしない（ほかの変更が残る）／その自動保存が失敗すると今の自動保存の失敗と同じく保留・未保存・`'writeFailed'` で、構成も記録も書かれず、次の保存の成功で両方が書かれる／保存されている構成が無いとき（移行の書き込みの失敗）は記録だけが書かれる／「いいえ」で中止したとき要約と構成の置き場所の両方が除かれる。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク6bを記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク7: `CanvasLibrary` の名前の確かめと上書き（`checkNewCanvasName`・`overwriteCanvasFromShapes`）
    *   **監査** : あり（新しい上書きの手順・切り替えの手順と順序の保証）
    *   **対象ファイル** :
        *   `./js/edit/CanvasLibrary.js` :（更新）
        *   `./test/edit/CanvasLibrary.overwrite.test.js` :（新規）
    *   **作業内容** :
        *   `checkNewCanvasName(rawName)`（照会。状態を変えない）：`{ name, conflict, projectName, suggestion }`。`name` は正規化した名前（空なら置き場所のプロジェクトの「無題 n」）、`conflict` は置き場所（`#resolveCreationParentId()`）のプロジェクトでぶつかるキャンバス `{ id, name }` か `null`、`projectName` はそのプロジェクトの名前、`suggestion` はぶつかるとき `suggestNumberedName(name, そのプロジェクトでぶつかるか)`（ぶつからなければ `null`）。使うのはタスク13の開く（ファイル）の流れ。
        *   `overwriteCanvasFromShapes(id, items)`：2章 要件6の「上書き」のとおり。受理条件：読み込み中・処理中・`'unavailable'` でない、`id` が一覧にある。`#isBusy` で直列化し、受理したら知らせを消し、rejectしない。`'partialLoad'` は立てない。戻り値は2章 要件6の「上書きの戻り値と知らせ」のとおり（受け付けない・入れ替える前の中止は `false`、入れ替えたら、その後の記録の書き込みに失敗しても `true`）。書く先が `#unplacedCanvasIds` にあるときも `#saveOpenCanvasNow()` の1か所を通るので、タスク6bの扱いがそのまま働く。
        *   クラスの JSDoc に「■ 上書き」を足し（手順・戻り値・順序の理由（記録を先に書かない理由））、「■ 切り替え処理」「■ 処理中の直列化」「■ 公開メソッドのPromise」の列挙と `CanvasIssue` の `'writeFailed'` の説明の操作の列挙に上書きを足す。
        *   テスト（`CanvasLibrary.overwrite.test.js`）：`checkNewCanvasName` の結果（ぶつからない・ぶつかる（大文字小文字違い）・「hero 2」、「hero 2」も使われていれば「hero 3」・空なら「無題 n」・置き場所のプロジェクトで判定）／上書き：識別子・名前・置き場所はそのまま、記録の作業データが置き換わり最終更新日時が進み、履歴が空、上書き先が開いているキャンバス自身でも保留中の古い編集が後から上書きを消さない／切り替え前の保存の失敗で `false`・図形は入れ替わらない／入れ替え後の記録の書き込みの失敗で `true`・`'writeFailed'`・未保存・保留／受け付けない条件（読み込み中・処理中・`'unavailable'`・一覧に無い `id`）で `false`。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク7を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク8: `CanvasLibrary` のプロジェクト・フォルダの操作と移動（作る・名前の変更・中身ごとの削除・移す・落とし先の照会）
    *   **監査** : あり（中身ごとの削除と切り替えの手順・まとめた書き込み）
    *   **対象ファイル** :
        *   `./js/edit/CanvasLibrary.js` :（更新）
        *   `./js/edit/UnderlayController.js` :（更新。`handleCanvasLibraryChange` の JSDoc の文言のみ）
        *   `./test/edit/CanvasLibrary.treeNodes.test.js` :（新規）
    *   **作業内容** :
        *   公開メソッドを足す（どれも受理条件は読み込み中・処理中・`'unavailable'` でない＝`isCanvasManageLocked` と同じ。`#isBusy` で直列化し、受理したら知らせを消し、rejectしない。構成の書き込みは `commitTreeChange`、成功してからメモリを変えて通知、失敗は `console.warn`＋`'writeFailed'` でメモリは元のまま）：
            *   `createProject()`：「プロジェクト n」の空のプロジェクトを足す。
            *   `createFolder()`：`#resolveCreationParentId()` の直下に「フォルダ n」を足し、成功したら `#expandContainers(その親)`。
            *   `renameNode(id, rawName)`：プロジェクト・フォルダの名前の変更（2章 要件3）。文字列でない・正規化して空・今の名前と同じなら `false`（書かない）。ぶつかれば知らせ `projectNameTaken`／`folderNameTaken` で `false`。
            *   `deleteNode(id)`：プロジェクト・フォルダを中身ごと消す（2章 要件4）。プロジェクトが1つだけなら `false`。`listSubtree` で中のキャンバスを求め、`removeContainer` の構成で、開いているキャンバスが中にあれば `#deleteOpenCanvases(中のキャンバス, 新しい構成, 置き場所)`（置き場所：フォルダならその実際の親、プロジェクトなら新しい構成の一番目のプロジェクト）、無ければ `#deleteClosedCanvases(中のキャンバス, 新しい構成)`（中が空でも構成を書く）。成功したら消した識別子を `#collapsedIds` から除く（消したキャンバスは `#unplacedCanvasIds` からも除く。タスク6bの2つのメソッドが行う）。
            *   `moveNode(id, parentId)`：フォルダ・キャンバスを移す（2章 要件5）。移せるかの判定は `CanvasLibrary` の中に書かず、`CanvasTreeRules.resolveDropParent({ tree: #tree, canvasIds: 一覧のキャンバスのid, draggedId: id, targetId: parentId })` の結果が `parentId` と同じときだけ受け付け、それ以外（`null`、または `parentId` がキャンバスの識別子で結果がその親になる場合など）は `false`（動かす物がフォルダ・キャンバスで、`parentId` が入れ物で、自分・自分の中・今の親でないことは、この1つの規則の関数が判定する）。`findMoveConflict` が理由を返せば知らせ `moveFolderNameTaken`／`moveCanvasNameTaken`（name は理由の name）で `false`。最終更新日時は変えない。
            *   `resolveDropParent(draggedId, targetId)`（照会。状態を変えない）：`CanvasTreeRules.resolveDropParent` に構成と一覧のキャンバスのidを渡した結果。
        *   クラスの JSDoc：「■ プロジェクト・フォルダの操作」を足し、「■ 削除」に中身ごとの削除（開いているキャンバスを含むときの手順・新しい空のキャンバスの置き場所）を足し、「■ 処理中の直列化」「■ 公開メソッドのPromise」の列挙に新しい操作を足す。`CanvasIssue` の `'writeFailed'`・`'unavailable'` の説明の操作の列挙にも足す。`CanvasLibraryState.busy` の説明も同じ（パレット側の写しの `busy` の説明はタスク9でこの形にそろえる）。
        *   `UnderlayController.handleCanvasLibraryChange` の JSDoc の「一覧から識別子が消えるのは削除の成功…だけ」に、プロジェクト・フォルダの中身ごとの削除を含む旨を足す（処理は変えない）。
        *   テスト（`CanvasLibrary.treeNodes.test.js`）：＋プロジェクトで「プロジェクト 2」、＋フォルダが開いているキャンバスの場所に「フォルダ 1」「フォルダ 2」、閉じた親が開く／プロジェクト・フォルダの名前の変更とぶつかり（大文字小文字・前後の空白）／最後のプロジェクトは消せない／フォルダを中身ごと消すと記録と構成が1回で書かれ、閉じた識別子からも消える／開いているキャンバスを含むフォルダ・プロジェクトを消すと残りへ切り替わる・何も残らなければ親（プロジェクトなら一番目のプロジェクト）に新しい空のキャンバス／書き込みの失敗で `'writeFailed'` とメモリが元のまま（開いているキャンバスを含む削除の失敗で開いたまま・自動保存が予約し直される）／移動：フォルダの中へ・プロジェクトの直下へ・別のプロジェクトへ、別のプロジェクトに同じ名前のキャンバスがあると移らず知らせ、同じ親に同じ名前のフォルダがあると移らず知らせ、自分の中へは移らない、今の親と同じ・`parentId` がキャンバスの識別子のときは `false` で書かない、開いているキャンバスを移しても開いたまま・最終更新日時は変わらない／`'unavailable'`・処理中は受け付けない。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク8を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク9: 一覧の木の表示と操作（`CanvasPalette`・`index.html`・`main.js`）
    *   **監査** : あり（UI部品の契約の変更・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/palette/CanvasPalette.js` :（更新）
        *   `./index.html` :（更新）
        *   `./js/main.js` :（更新）
        *   `./js/core/MenuItemRules.js` :（更新。JSDoc の文言のみ）
        *   `./test/palette/CanvasPalette.test.js` :（更新）
    *   **作業内容** :
        *   `index.html`：
            *   寸法の `:root` に `--canvas-row-indent-step`（1段の字下げ。例 16px）・`--canvas-row-indent-max`（字下げの上限。例 96px）を足す。配色の定義の `:root` に `--color-project-icon`（プロジェクトの絵の色。フォルダの絵と見分けが付く色）を足す。
            *   `#canvas-list-panel` の中身：`#canvas-file-notice` の後に `<p id="canvas-tree-notice" class="canvas-notice" hidden></p>`、その後（パネルの下端）にボタンの帯 `<div class="item-list-footer canvas-list-footer">` と2つのボタン（`#canvas-list-add-project`：`class="item-list-add-group"`・`title="プロジェクトを作る"`・中身は `＋` の `span.item-list-add-group-plus` と `span.canvas-row-project-icon`／`#canvas-list-add-folder`：`title="フォルダを作る"`・中身は `＋` と `span.item-row-folder-icon`）。
            *   CSS：行の字下げ（`.canvas-row` の左の余白を `min(var(--canvas-row-depth, 0) × 段, 上限)`）・三角のボタン（`.canvas-row-toggle`。`.item-row-toggle` と同じ見た目で、地・枠は透明。空なら `visibility: hidden`）・行の中のフォルダの絵の位置・プロジェクトの絵 `.canvas-row-project-icon`（フォルダの絵と同じ形で色が `--color-project-icon`）・プロジェクトの行の名前を太字・名前のボタンを左寄せ・帯の2つめのボタンの左の間 `margin-left: 6px`・帯のボタンの押せない見た目（`opacity: 0.4`）。書き方の決まり：色は配色の `:root` の var() だけで書く。寸法のうち役割の名前を持つ値（字下げの段・上限）は寸法の `:root` の var() で書き、ボタンの間（6px）・押せない見た目の不透明度のような帯の中の小さな値は、隣の図形の一覧の帯（`.item-list-compound` の `margin-left: 6px` 等。index.html の図形の一覧の帯の CSS）と同じく直接書く（図形の一覧の帯とそろえるため）。
            *   キャンバスの一覧のパネルの直前の HTML のコメントに、行の種類と帯・知らせの欄を足す。
            *   `.canvas-notice` の直前の CSS のコメント（「保存・読み込みの問題（#canvas-notice）とファイル操作の通知（#canvas-file-notice）の短い文言」）に、名前の決まりの知らせ（#canvas-tree-notice）を足す（3つの欄が同じ見た目を使う旨）。
        *   `CanvasPalette`：
            *   要素：`#canvas-tree-notice`・`#canvas-list-add-project`・`#canvas-list-add-folder` を足す（欠ければ今と同じく `console.warn` して配線しない）。帯の2つのボタンの `click` で `blur()` してから `onCreateProject()`／`onCreateFolder()`。
            *   コールバック（`CanvasPaletteActions`）に `onToggle(id)`・`onRenameNode(id, name)`・`onDeleteNode(id)`・`onCreateProject()`・`onCreateFolder()` を足す（関数でなければ `Error`）。
            *   `render(state)`：`state.rows` から行を作る（2章 要件1の見た目。行に `data-node-id`・`data-node-kind`、深さを `--canvas-row-depth` に書く）。ボタンの `data-action`：名前（キャンバス `'open'`、プロジェクト・フォルダ `'toggle'`）・三角 `'toggle'`・✎ `'rename'`・🗑 `'delete'`。ロック中（注入の `isManageLocked(state)`）は、開く・✎・🗑・帯の2つのボタンを `disabled`（三角とプロジェクト・フォルダの名前のボタンは押せるまま）。`deletable` が偽の 🗑 は `disabled`。`treeNotice` に応じた文言（`TREE_NOTICE_MESSAGES`。名前は `textContent` で）を `#canvas-tree-notice` へ出し、無ければ `hidden`。直近の行の名前・種類・`deletable` を控える（小窓の文言に使う）。
            *   クリック：`'toggle'` → `onToggle(id)`、`'rename'` → 種類ごとの `window.prompt`（キャンバスは今のまま、プロジェクト「プロジェクト名を入力してください」、フォルダ「フォルダ名を入力してください」）で確定したら `onRename`（キャンバス）／`onRenameNode`（ほか）、`'delete'` → 種類ごとの `window.confirm`（キャンバスは今のまま、ほかは2章 要件4の文言）で OK なら `onDelete`／`onDeleteNode`。
            *   typedef `CanvasLibraryState` の写し（39〜50行付近）の全体を、タスク8の後の `CanvasLibrary` 側の typedef `CanvasLibraryState` とそろえる（39行の「形を変える場合は両方を揃えること」に従う）：`rows`・`treeNotice` を足し、`CanvasTreeRow`・`TreeNotice` の写しを足す（`CanvasLibrary`・`CanvasTreeRules` と同じ内容で、形を変える場合は揃える旨を書く）。`busy` の説明（43行付近）を、タスク8で直した `CanvasLibrary` 側の説明と同じ文言にする。「本クラスが直接読むのは`loading`・`canvases`・`issue`・`fileNotice`のみ」（40行付近）を、このタスクの後の実際（`loading`・`rows`・`issue`・`treeNotice`・`fileNotice`。行の表示に `canvases` を使わなくなるなら `canvases` を除く）に直す。`canvases` の説明の「本クラスはこの順のまま表示する」（48行付近）を、表示は `rows` の並びで行い本クラスは `canvases` を表示に使わない旨に直す（並びの説明は `CanvasLibrary` 側の「最終更新日時の新しい順。同値はid順」にそろえる）。先頭の責務定義・クラスの JSDoc（■ 操作・■ 表示の規則・「パネルにボタンの段は無い」の記述）を直す。
        *   `main.js`：`CanvasPalette` の生成に `onToggle: (id) => canvasLibrary.toggleNodeCollapsed(id)`・`onRenameNode: (id, name) => canvasLibrary.renameNode(id, name)`・`onDeleteNode: (id) => canvasLibrary.deleteNode(id)`・`onCreateProject: () => canvasLibrary.createProject()`・`onCreateFolder: () => canvasLibrary.createFolder()` を足す（判定は書かない）。周りのコメントを直す。
        *   `MenuItemRules`：先頭の責務定義と `isCanvasManageLocked` の JSDoc の「一覧の行のボタン」の説明に、プロジェクト・フォルダの行の ✎・🗑 と帯の＋プロジェクト・＋フォルダを含む旨を足す（式は変えない。一覧の行のドラッグはタスク11で足す）。
        *   テスト：要素・コールバックの列挙の更新、行の種類ごとのボタン・`data-action`・深さ、ロック中に三角とプロジェクト・フォルダの名前は押せて ✎・🗑・開く・帯は押せない、`deletable` が偽の 🗑、知らせの文言5種類、種類ごとの prompt・confirm の文言と呼ぶコールバック、帯のボタンのクリック。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク9を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク10: 一覧の行のドラッグのしきい値の共有（`ListDragRules` の export・`ItemListRowDrag` の import。図形の一覧の動きは変えない）
    *   **監査** : あり（図形の一覧のドラッグの定数の置き場所の変更。図形の一覧の動きが変わらないことを単独で確かめる）
    *   **対象ファイル** :
        *   `./js/core/ListDragRules.js` :（更新。しきい値の export と、先頭の責務定義の列挙へのしきい値の追加のみ）
        *   `./js/wiring/ItemListRowDrag.js` :（更新。しきい値を import するだけ）
        *   `./test/core/ListDragRules.test.js` :（更新）
    *   **作業内容** :
        *   `ListDragRules`：`export const ROW_DRAG_THRESHOLD_PX = 3` を足す（JSDoc：一覧の行のドラッグが始まったとみなす移動量（px。クライアント座標）。キャンバスのドラッグと同じ値。一覧の行のドラッグの進行が共有する定数）。値は今の `ItemListRowDrag` の `DRAG_THRESHOLD_PX` と同じ 3 にする。先頭の責務定義（2行目）の求めるものの列挙（「動かすもの・ドロップ位置（場所）・線と目立たせる行・自動スクロールの量を求める」）に、ドラッグが始まったとみなすしきい値を持つ旨を足す（3行以内を守る。ほかの文言は変えない。キャンバスの一覧が使う旨はタスク11で足す）。
        *   `ItemListRowDrag`：`DRAG_THRESHOLD_PX` の定義（16行付近）を消し、`ListDragRules` の既存の import の列挙に `ROW_DRAG_THRESHOLD_PX` を足して、今 `DRAG_THRESHOLD_PX` を使っている所（`DragTracker.begin` の `threshold`。101行付近）で使う。値・判定・動きは変えない。ほかのファイル（`DragTracker` を含む）は `DRAG_THRESHOLD_PX` の名前を参照していないので触らない。
        *   テスト：`ROW_DRAG_THRESHOLD_PX` が 3 であること（1件）。図形の一覧の既存のテスト（`ListDragRules`・`ItemListRowDrag`・`ItemListWiring` 等）がそのまま通ること。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク10を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク11: キャンバスの一覧の行のドラッグ（`CanvasListRowDrag` 新規・パレットのドラッグの見た目・`Esc`）
    *   **監査** : あり（新しい仕組み・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/wiring/CanvasListRowDrag.js` :（新規）
        *   `./js/core/ListDragRules.js` :（更新。先頭の責務定義と `resolveDraggedRowIds` の JSDoc のみ）
        *   `./js/core/DragTracker.js` :（更新。JSDoc の使う側の列挙のみ）
        *   `./js/core/MenuItemRules.js` :（更新。JSDoc の文言のみ）
        *   `./js/core/KeyboardShortcuts.js` :（更新。typedef の `cancel` の説明の JSDoc のみ）
        *   `./js/palette/CanvasPalette.js` :（更新）
        *   `./index.html` :（更新。CSS）
        *   `./js/main.js` :（更新）
        *   `./test/palette/CanvasPalette.test.js` :（更新）
    *   **作業内容** :
        *   `ListDragRules`（JSDoc のみ。式は変えない）：先頭の責務定義に、しきい値（`ROW_DRAG_THRESHOLD_PX`）・自動スクロールの量（`resolveAutoScrollTop`）・うすく見せる行（`resolveDraggedRowIds`）をキャンバスの一覧の行のドラッグ（`wiring/CanvasListRowDrag`）も使う旨を足す（3行以内）。`resolveDraggedRowIds` の引数 `rows` の型を `Array<import('./ItemRowRules.js').ItemRow>` から、使う項目だけの形 `Array<{id: string, ancestorIds: Array<string>}>` に直し、説明に「図形の一覧の行（`ItemRowRules` の `ItemRow`）と、キャンバスの一覧の行（`edit/CanvasTreeRules` の `CanvasTreeRow`）のどちらも渡せる」と書く（`core/` から `edit/` の型を import しない）。
        *   `DragTracker` のクラスの JSDoc「使う側は…3つ」に `wiring/CanvasListRowDrag`（クライアント座標・しきい値 `ROW_DRAG_THRESHOLD_PX`）を足す。
        *   `MenuItemRules`（JSDoc のみ。式は変えない）：先頭の責務定義と `isCanvasManageLocked` の JSDoc の使い手の列挙（「メニューの新規・開くの項目の判定と、`CanvasPalette` の行のボタンの `disabled`…の1か所」）に、キャンバスの一覧の行のドラッグ（`main.js` が `CanvasListRowDrag` の `isLocked` へ注入）を足す。
        *   `KeyboardShortcuts`（JSDoc のみ。処理・対応表は変えない）：typedef の `cancel` の説明の「一覧の行のドラッグ中も同じく呼ばれ、並びを変えずに取りやめる」を、図形の一覧の行のドラッグ（並べ替え）とキャンバスの一覧の行のドラッグ（移す）の両方を含む書き方（例：「一覧の行のドラッグ（図形の一覧の並べ替え・キャンバスの一覧の移動）中も同じく呼ばれ、並び・置き場所を変えずに取りやめる」）に直す。
        *   `CanvasListRowDrag`（新規。先頭の責務定義：キャンバスの一覧の行のドラッグ（移す）の進行（押下・しきい値・移動・離す・取りやめ・自動スクロールの毎フレーム）。判定・計算は `ListDragRules`・`CanvasTreeRules`・注入された照会へ渡し、結果をパレット・注入された関数へ渡すだけ）：
            *   import：`core/DragTracker`・`core/ListDragRules`（`ROW_DRAG_THRESHOLD_PX`・`resolveAutoScrollTop`・`resolveDraggedRowIds`）・`edit/CanvasTreeRules`（`canStartNodeDrag`）。
            *   依存（コンストラクタ）：`palette`（`setDraggedRows`・`showDropTarget`・`getListArea`・`setScrollTop`・`findRowIdAt`）・`getRows()`（`canvasLibrary.getState().rows`）・`isLocked()`・`isOtherDragging()`（ほかのドラッグの最中か）・`resolveDropParent(draggedId, targetId)`・`applyMove(id, parentId)`。
            *   公開：`press(id, event)`（`clearSuppressedClick` の後、`canStartNodeDrag`（`hasModifier` は `ctrlKey`・`metaKey`・`shiftKey`・`altKey`、`isDragging` は `isOtherDragging()`、`draggable` は `getRows()` のその行）が真なら `DragTracker.begin`（`threshold: ROW_DRAG_THRESHOLD_PX`・`suppressClick: 'whenMoved'`））・`cancel()`（`suppressClick: true` で取りやめ。取りやめる対象があれば真）・`isActive()`・`consumeSuppressedClick()`。
            *   しきい値を超えたとき：行が今もあれば、動かす行とその中の行を `palette.setDraggedRows(resolveDraggedRowIds({ rows, draggedIds: [id] }))` でうすくし、自動スクロールの `requestAnimationFrame` を始める。動くたび・毎フレーム：ポインターの下の行を `palette.findRowIdAt` で求め、`resolveDropParent` の結果を `palette.showDropTarget` へ（`null` なら消す）。毎フレーム `resolveAutoScrollTop` でスクロールする。離したとき：後始末の後、始まっていれば離した位置で落とし先を求め直し、`null` でなければ `applyMove(id, parentId)`。取りやめ・後始末で見た目・控え・フレームを消す。行のドラッグ中は `window` の captureの `mousedown` を止める（`ItemListRowDrag` と同じ。これでキャンバスの一覧のドラッグ中にほかのドラッグは始まらない）。
            *   クラスの JSDoc に、ほかのドラッグ中は始めない扱い（2章 要件5）を書く。
        *   `CanvasPalette`：
            *   コールバックに `onRowPress(id, event)`・`consumeSuppressedClick()` を足す（関数でなければ `Error`）。一覧の `mousedown` で、`draggable` の行の上（✎・🗑 のボタンの上を除く）なら `onRowPress(id, event)`（`preventDefault()` しない）。一覧の `click` の最初に `consumeSuppressedClick()` が真なら何もしない。
            *   公開メソッドを足す：`setDraggedRows(ids)`（行の `dragging`）・`showDropTarget(id)`（行の `drop-target`。`null` で消す）・`getListArea()`（`{ left, right, top, height, scrollTop, maxScrollTop, rowHeight }`。配線していなければ0）・`setScrollTop(top)`・`findRowIdAt(clientX, clientY)`（`document.elementFromPoint` の要素から一覧の中の行の `data-node-id`。無ければ `null`）。うすくする行・目立たせる行の控えを持ち、`render` で行を作り直したときも当て直す。
            *   クラスの JSDoc に「■ 行のドラッグの表示」を足す（クラスを書くだけ・進行は `wiring/CanvasListRowDrag`）。
        *   `index.html` の CSS：`.canvas-row.dragging`（うすく）・`.canvas-row.drop-target`（地 `--color-drop-inside-background`・枠 `--color-accent`。図形の一覧の `.item-row.drop-inside` と同じ見せ方）。色は配色の `:root` の var() だけで書き、うすさ（不透明度）は図形の一覧の `.item-row.dragging` と同じ値（`opacity: 0.4`）を直接書く。
        *   `main.js`：`canvasListRowDrag = new CanvasListRowDrag({ palette: canvasPalette, getRows: () => canvasLibrary.getState().rows, isLocked: () => isCanvasManageLocked(canvasFileOperations.getState()), isOtherDragging: () => inputTracker.isDragging() || itemListWiring.isRowDragging() || sidePanelWiring.isDragging(), resolveDropParent: (id, targetId) => canvasLibrary.resolveDropParent(id, targetId), applyMove: (id, parentId) => canvasLibrary.moveNode(id, parentId) })` をパレットの後に生成する（`itemListWiring`・`sidePanelWiring` が後で宣言されていても、呼ばれるのは利用者の操作のとき。コメントに書く）。パレットの `onRowPress`・`consumeSuppressedClick` は `canvasListRowDrag` へ渡す（パレットより後で宣言されるが、呼ばれるのは利用者の操作のとき）。`shortcutActions` の `isDragging`・`isCancelableDrag` に `canvasListRowDrag.isActive()` を、`cancel` の先頭に `canvasListRowDrag.cancel() ||` を足し、周りのコメント（「一覧の行のドラッグ」にキャンバスの一覧を含む旨）を直す。
        *   テスト：パレットの `onRowPress` を呼ぶ行・呼ばない所（プロジェクトの行・✎・🗑）、`consumeSuppressedClick` が真のときクリックが何も呼ばない、`setDraggedRows`・`showDropTarget` のクラスが `render` の後も残る。図形の一覧の既存のテストがそのまま通ること（`ListDragRules`・`MenuItemRules`・`DragTracker`・`KeyboardShortcuts` は JSDoc だけの変更なので、既存のテストがそのまま通ること）。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク11を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する（`wiring/` が `DragTracker` を生成して持つ数が3つになる件は更新予定に記載済み）。

*   [x] タスク12: 名前がぶつかったときの小窓（`CanvasNameConflictDialog` 新規・`index.html`）
    *   **監査** : あり（新しいUI部品・キーの扱い）
    *   **対象ファイル** :
        *   `./js/palette/CanvasNameConflictDialog.js` :（新規）
        *   `./index.html` :（更新）
    *   **作業内容** :
        *   `index.html`：`#png-export-dialog` の後に `<dialog id="canvas-conflict-dialog" class="canvas-conflict-dialog" aria-labelledby="canvas-conflict-title">`（見出し `#canvas-conflict-title`「同じ名前のキャンバス」・文言の欄 `<p id="canvas-conflict-message">`・ボタン ［上書き］`#canvas-conflict-overwrite`・［リネーム］`#canvas-conflict-rename`・［キャンセル］`#canvas-conflict-cancel`（`class="tool-btn"`））と直前の HTML のコメント（開閉は `palette/CanvasNameConflictDialog`、`<form>` は使わない）。CSS は `.png-export-dialog` と同じ配色・形（地・枠・影・`::backdrop`・見出し・ボタンの並び）を var() で書き、幅は寸法の `:root` に `--canvas-conflict-dialog-width`（例 300px）を足して使う。文言は折り返す。
        *   `CanvasNameConflictDialog`（先頭の責務定義：開く（ファイル）で名前がぶつかったときの小窓の開閉・文言の表示・選んだ答えの返し・開いている間のキーを後ろへ渡さないこと。何も import しない）：
            *   コンストラクタ：`<dialog>` と中の要素を解決（欠ければ `console.warn` して配線しない）。3つのボタンの `click`・`dialog` の `cancel`（`preventDefault()` して［キャンセル］と同じ）・`document` の captureの `keydown` を登録。
            *   `ask({ projectName, canvasName })`：`Promise<'overwrite'|'rename'|'cancel'>`。文言「プロジェクト「<projectName>」に同じ名前のキャンバス「<canvasName>」があります。」を `textContent` で書き、`showModal()`、［キャンセル］にフォーカス。ボタン・`Escape`・閉じる要求で閉じて答えを返す。配線していない・すでに開いているときは直ちに `'cancel'`。
            *   キーの扱い（`PngExportDialog` と同じ形）：開いていなければ何もしない／`Alt` は何もしない／ほかは `stopPropagation()`／`isComposing` でなく `Escape` なら `preventDefault()` して `'cancel'`。`Enter` は標準の動き（フォーカスのあるボタンが押される）のまま。
            *   クラスの JSDoc（■ キーの扱い・■ モーダル・■ 要素が欠けたとき）。
        *   この時点では `main.js` で生成しない（タスク13でつなぐ）。テストは置かない（前例の `PngExportDialog` と同じく、DOM の小窓は発注者のテストプレイで確かめる）。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク12を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク13: 開く（ファイル）で名前がぶつかったときの流れ（`CanvasFileOperations`・リネームの欄・つなぐ所）
    *   **監査** : あり（ファイル操作の手順の変更・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/edit/CanvasFileOperations.js` :（更新）
        *   `./js/palette/CanvasPalette.js` :（更新。`promptCanvasName` を足す）
        *   `./js/main.js` :（更新）
        *   `./test/edit/CanvasFileOperations.conflict.test.js` :（新規）
        *   `./test/edit/CanvasFileOperations.test.js`・`./test/edit/CanvasFileOperations.elements.test.js`・`./test/edit/CanvasFileOperations.items.test.js`・`./test/edit/CanvasFileOperations.source.test.js`・`./test/edit/CanvasFileOperations.export.test.js` :（`openFile` を通すものだけ更新。偽の `canvasLibrary` に、ぶつからない `checkNewCanvasName` を足す）
        *   `./test/palette/CanvasPalette.test.js` :（更新）
    *   **作業内容** :
        *   `CanvasFileOperations`：
            *   依存に `askNameConflict({ projectName, canvasName })`（`Promise<'overwrite'|'rename'|'cancel'>`）・`promptCanvasName(initialName)`（`string|null`）を足す（`extentReader`・`pngRenderer` と同じく、ここでは検査しない。`main.js` は必ず渡す）。`#canvasLibrary` の使う口の列挙に `checkNewCanvasName`・`overwriteCanvasFromShapes` を足す。
            *   `openFile` の `apply`：分類が読み込み不可なら今どおり。それ以外は、名前の候補 `fileIO.toCanvasName(fileName)` で次を繰り返す：`checkNewCanvasName(候補)` → `conflict` が `null` なら `createCanvasFromShapes(check.name, items)` → ぶつかれば `askNameConflict` → `'overwrite'` なら `overwriteCanvasFromShapes(conflict.id, items)`、`'rename'` なら `promptCanvasName(check.suggestion)`（`null` なら `false` で終わり、通知なし）の文字列を候補にして繰り返す、`'cancel'` なら `false`（通知なし）。
            *   作成・上書きの結果の扱いは、今の作成の扱いを両方に同じ1つの形で当てる：結果が `false` のとき、`issue` が `'writeFailed'` なら通知を出さない（パレットが示す）、それ以外は `readFailed`。結果が `true` で一部が読めなければ `partialRead`。上書きの戻り値はタスク7（2章 要件6「上書きの戻り値と知らせ」）のとおりで、入れ替えた後の記録の書き込みの失敗は `true` 側（`readFailed` は出ず、`'writeFailed'` はパレットが示す。作成で記録を書けずに開いた場合と同じ）、入れ替える前の保存の失敗は `false` かつ `'writeFailed'`（通知を出さない）、不受理・予期しない例外は `false`（`readFailed`）になり、矛盾しない。小窓のキャンセル・欄のキャンセルはこの扱いを通さない（通知なし）。小窓を待つ間も `#isProcessing` は真のまま。
            *   クラスの JSDoc「■ 開く（ファイル）」に名前の確かめと小窓・欄の流れ・上書きの結果の扱いを、「■ 依存の制約」に新しい注入を足す（typedef `CanvasFileOperationsState` の列挙の `rows`・`treeNotice` はタスク5で足し済み）。
        *   `CanvasPalette`：公開メソッド `promptCanvasName(initialName)` を足す（`window.prompt('キャンバス名を入力してください', initialName)` の結果を返す。配線の有無によらず動く。`confirmOpenUnsaved` と同じ形）。クラスの JSDoc の ■ 操作に足す。
        *   `main.js`：`canvasConflictDialog = new CanvasNameConflictDialog(document.getElementById('canvas-conflict-dialog'))` を生成し、`CanvasFileOperations` に `askNameConflict: (info) => canvasConflictDialog.ask(info)`・`promptCanvasName: (name) => canvasPalette.promptCanvasName(name)` を渡す（`canvasPalette` は後で宣言されるが、呼ばれるのは利用者の操作のとき。コメントに書く）。
        *   テスト（`CanvasFileOperations.conflict.test.js`）：ぶつからなければ小窓を出さず作成／上書きで `overwriteCanvasFromShapes` に識別子と図形が渡る（一部読めなければ `partialRead`）／上書きが `true`（入れ替え後の書き込みの失敗を模した `issue: 'writeFailed'` を含む）なら `readFailed` を出さない、`false` で `issue` が `'writeFailed'` なら通知なし、`false` でそれ以外なら `readFailed`／リネーム → 欄の初めの値が `suggestion` → 確定した名前もぶつかれば小窓がもう一度出る → ぶつからなければその名前で作成／欄のキャンセル・小窓のキャンセルで何も作らず通知なし／小窓の間は `getState().busy` が真。既存の `openFile` のテストの偽の `canvasLibrary` に `checkNewCanvasName`（`{ name, conflict: null, projectName: '', suggestion: null }`）を足す。パレットの `promptCanvasName` のテスト（偽の `window.prompt` の引数と戻り値）。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク13を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク14: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
    *   **監査** : なし（資料の反映。全タスクの後の通しの監査で見られる）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   本RESの『開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定』（各タスクで追記された分を含む）を確認し、資料冒頭の記載基準に従って、層の地図・責務の持ち主・ソースの引き方が変わる所だけを今の形で書く（ファイルの責務・決まり・手順はソースのコメントにあるので書かない。Phaseの番号・経緯・REQ／RESへの参照は書かない）。
        *   `import-rules` の表を変えない場合でも、`node tools/check-rules.js` が終了コード0、`node --test` が `fail 0` であることを確かめる。
        *   完了後、本RESの「4. 詳細作業内容」のタスク14を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 保存先に構成の口を足す（`CanvasStorage` の `meta` の2キー・まとめた書き込み）
*   **作業内容** :
    *   `js/io/CanvasStorage.js` のみ変更。`STORAGE_CONFIG` に `canvasTreeKey: 'canvasTree'`・`collapsedNodeIdsKey: 'canvasTreeCollapsed'` を足し（版は1のまま、`#handleUpgrade` は不変）、JSDoc・typedef `CanvasTreeData`（不透明な値）を足した。
    *   公開メソッド `getCanvasTree`・`getCollapsedNodeIds`・`setCollapsedNodeIds`・`commitTreeChange({ tree, putRecords, deleteRecordIds })`（削除→記録の書き込み→構成の書き込みを1トランザクション）・`putRecordWithTreeUpdate(record, updateTree)`（記録を書き、同じトランザクション内で構成を読み、`updateTree` の戻り値が `null` でなければ書く。例外時は `transaction.abort()`）を足した。すべて `#runTransaction` 経由で同期的にトランザクションを生成する。
    *   先頭の責務定義を直し、クラスJSDocの「書き込み順序の保証」に2ストアにまたがる旨を足した。
    *   `node --test`：5885件 pass・fail 0。`node tools/check-rules.js`：終了コード0。

### タスク2: 書き出すファイル名の比べ方の元（`DocumentFileIO.toCanvasNameKey`）
*   **作業内容** :
    *   `js/io/DocumentFileIO.js`：`#toBaseName` の本体をモジュールの非 export 関数 `toFileBaseName` へ移し、`#toBaseName` はそれを呼ぶだけにした（規則・結果は不変）。export 関数 `toCanvasNameKey(canvasName)`（`toFileBaseName(...).toLowerCase()`）を足し、JSDoc に使い手と例を書いた。先頭の責務定義・クラスJSDocに比べ方の元も本モジュールが定める旨を足した。`toCanvasName` の JSDoc は未変更（タスク6aで直す）。
    *   `test/io/DocumentFileIO.test.js`：`toCanvasNameKey` のテスト（大文字小文字・`a/b`と`a_b`・`_hero`・`hero.`・空/null/非文字列が「無題」・書き出すファイル名との一致）を追加。既存テストは無変更で通る。
    *   `node --test`：5892件 pass・fail 0。`node tools/check-rules.js`：終了コード0。

### タスク3: 木の規則（`CanvasTreeRules` 新規）
*   **作業内容** :
    *   `js/edit/CanvasTreeRules.js` を新規作成（何も import しない。先頭の責務定義・typedef `CanvasTree`／`CanvasTreeCanvas`／`CanvasTreeRow`・`NODE_KIND`）。計画どおりの関数を export：`readCanvasTree`・`createInitialTree`・`compareNodeNames`・`resolveFirstProjectId`・`getContainerKind`・`resolveParentId`・`resolveProjectId`・`listContainerChainIds`・`isSameOrInside`・`listSubtree`・`buildCanvasTreeRows`・`resolveDropParent`・`canStartNodeDrag`・`placeCanvasIfMissing`・`addProject`・`addFolder`・`renameContainer`・`moveNode`・`removeCanvases`・`removeContainer`。すべて引数を書き換えない。
    *   `ancestorIds` の順は「直接の親が先頭、プロジェクトが最後」（JSDoc に明記）。`buildCanvasTreeRows` の `collapsedIds` は反復可能なもの（配列・Set）を受ける。
    *   `test/edit/CanvasTreeRules.test.js` を新規作成（39件）。
    *   `node --test`：5931件 pass・fail 0。`node tools/check-rules.js`：終了コード0。

### タスク4: 名前の規則（`CanvasNameRules` 新規）と、名前の正規化を `CanvasLibrary` から移す
*   **作業内容** :
    *   `js/edit/CanvasNameRules.js` を新規作成（import は `CanvasTreeRules` のみ）。export：`normalizeName`・`toNodeNameKey`・`findCanvasNameConflict`・`findFolderNameConflict`・`findProjectNameConflict`・`findMoveConflict`・`nextProjectName`・`nextFolderName`・`suggestNumberedName`。非 export：定数 `NAME_MAX_LENGTH`・2つの接頭辞、番号の探し方の内部関数 `findFirstFreeNumberedName`。typedef `NamedCanvas`・`NameKeyFunction` を足した。
    *   `findMoveConflict` は先にフォルダの名前（移し先の直下）を見て、次に別のプロジェクトへ移るときだけキャンバスを見る（移す側を名前順で最初に見つかったもの）。プロジェクトを渡すと `null`。
    *   `js/edit/CanvasLibrary.js`：`CANVAS_NAME_MAX_LENGTH`・`#normalizeName` を削除し `normalizeName` を import して使用（動き不変）。JSDoc の参照とimportの制約を直した。`UNTITLED_NAME_PREFIX`・`#nextUntitledName` は未変更。
    *   `test/edit/CanvasNameRules.test.js` を新規作成。
    *   `node --test`：5970件 pass・fail 0。`node tools/check-rules.js`：終了コード0。

### タスク5: `CanvasLibrary` に構成の状態を持たせる（起動時の読み込みと移行・開閉・`getState` の行と知らせ）
*   **作業内容** :
    *   `js/edit/CanvasLibrary.js`：先頭の責務定義を直し、`CanvasTreeRules`・`nextProjectName` を import。private 状態 `#tree`・`#collapsedIds`・`#treeNotice`、typedef `TreeNotice`、`#issueNodeId`・`#loadTree`（検証・移行・書き込み失敗は `console.warn`）・`#saveCollapsed`・`#expandContainers`（使うのはタスク6b・8。現時点は呼び出し元なし）を足した。`start()` は `getCanvasTree`・`getCollapsedNodeIds` を同じ `try` で読み、`'unavailable'` ではメモリ上の「プロジェクト 1」に「無題 1」を持つ（書かない）。公開 `toggleNodeCollapsed(id)`、`getState()` に `rows`（読み込み中は空）・`treeNotice` を足した。クラスの JSDoc に「■ プロジェクト・フォルダの構成」、「■ 起動時の復元」「依存の制約」を追記。
    *   `js/edit/CanvasFileOperations.js`：typedef `CanvasFileOperationsState` の列挙に `rows`・`treeNotice` を足した（JSDoc のみ）。
    *   テスト：`test/edit/CanvasLibrary.tree.test.js` を新規作成（8件）。`CanvasLibrary.collapse.test.js`・`CanvasLibrary.items.test.js`・`InsertTarget.flow.test.js` の偽の保存先に新しい口を足した。
    *   `node --test`：5978件 pass・fail 0。`node tools/check-rules.js`：終了コード0。

### タスク6a: `CanvasLibrary` のキャンバスの名前の決まり（「無題 n」・新規作成と名前の変更のぶつかりの判定・知らせ）
*   **作業内容** :
    *   `js/edit/CanvasNameRules.js`：export `nextUntitledCanvasName({ tree, canvases, projectId, toNameKey })` と非 export の接頭辞定数を足した（番号の探し方は内部の `findFirstFreeNumberedName`）。
    *   `js/edit/CanvasLibrary.js`：`UNTITLED_NAME_PREFIX`・`#nextUntitledName` を削除。`toCanvasNameKey`（`DocumentFileIO`）・`nextUntitledCanvasName`・`findCanvasNameConflict`・`resolveFirstProjectId`・`resolveParentId`・`resolveProjectId` を import。`#resolveCreationParentId()`・`#namedCanvases()` を足した。`#createAndEnter` の「無題 n」は置き場所のプロジェクトで数える。`'unavailable'` は先に採番したプロジェクトの識別子と `canvases: []` で「無題 1」。`createCanvasFromShapes` は受理で知らせを消し、空でない名前がぶつかれば `#prepareLeave` の前に知らせ `canvasNameTaken` を立てて `false`。`renameCanvas` は空でない名前を受理した時点で知らせを消し（現在名と同じ場合も）、自分を除いてぶつかれば書かずに知らせ＋`false`。`openCanvas` は受理で知らせを消し、`#enterCanvas` の手順6でも消す。クラス・メソッドの JSDoc（知らせ・名前の変更・命名規則・依存の制約・開く（ファイル））を直した。
    *   `js/io/DocumentFileIO.js`：`toCanvasName` の JSDoc のみ直した。
    *   テスト：`test/edit/CanvasNameRules.test.js` に `nextUntitledCanvasName` を追加、`test/edit/CanvasLibrary.treeNames.test.js` を新規作成（11件）。既存テストは無変更で通った。
    *   `node --test`：5994件 pass・fail 0。`node tools/check-rules.js`：終了コード0。

### タスク6b: `CanvasLibrary` のキャンバスの置き場所と削除（新規作成の置き場所・置き場所がまだ書かれていないキャンバスの保存・削除の書き込み）
*   **作業内容** :
    *   `js/edit/CanvasLibrary.js`：`moveNode`・`removeCanvases`・`placeCanvasIfMissing` を import。private 状態 `#unplacedCanvasIds` を足した。`#createAndEnter(loadIssue, parentId, rawName, items, isUserOperation)` に置き場所の引数を足し、「無題 n」を `parentId` のプロジェクトで数え、要約の登録と同時にメモリの構成へ置き場所を入れ、記録と構成を `commitTreeChange({ tree, putRecords })` の1回で書く。書けなかったとき、起動時・削除後と利用者の「はい」では `#unplacedCanvasIds` に控えてから開く。「いいえ」・確定手順の中止は新設の `#discardCreatedCanvas`（要約・構成の置き場所・控えを除く）で戻し、書き込み済みなら `commitTreeChange({ tree, deleteRecordIds })` で消す（失敗は `console.warn`）。
    *   `createCanvasFromShapes`：置き場所 `#resolveCreationParentId()` を呼び出しの最初に1回だけ求め、名前の判定と `#createAndEnter` の両方へ同じ値を使う（6aの懸念の解消）。作って開けたら `#expandContainers(置き場所)`。
    *   `#saveOpenCanvasNow()`：書く先が `#unplacedCanvasIds` にあれば `putRecordWithTreeUpdate(record, (raw) => placeCanvasIfMissing(raw, canvasId, 呼んだ時点の実際の親))`、無ければ `putRecord`。成功の続きの先頭（`#isCurrentWrite` の判定の外）で控えから除く。ほかは1つの続きのまま。
    *   `deleteCanvas`：受理で知らせを消し、`#deleteClosedCanvases(canvasIds, nextTree)`・`#deleteOpenCanvases(canvasIds, nextTree, fallbackParentId)`（今の `#deleteClosedCanvas`・`#deleteOpenCanvas` の置き換え。書き込みは `commitTreeChange({ tree: nextTree, deleteRecordIds })` の1回、成功してから要約・構成・控えを変える。共通の除去は `#forgetCanvases`）。`fallbackParentId` は消したキャンバスの実際の親。`#openFirstLoadable` に `fallbackParentId` の引数を足した（起動時は `resolveFirstProjectId`）。
    *   クラス・メソッドの JSDoc（構成・保存に失敗した変更の保持・順序の保証・削除・`createCanvasFromShapes`・`#createAndEnter`）を直した。
    *   テスト：`test/edit/CanvasLibrary.treeCanvas.test.js` を新規作成（16件）。既存テストは無変更で通った（偽の保存先がすでに `commitTreeChange`・`putRecordWithTreeUpdate` を持っていたため）。
    *   `node --test`：6010件 pass・fail 0。`node tools/check-rules.js`：終了コード0。

### タスク7: `CanvasLibrary` の名前の確かめと上書き（`checkNewCanvasName`・`overwriteCanvasFromShapes`）
*   **作業内容** :
    *   `js/edit/CanvasLibrary.js`：`suggestNumberedName` を import。公開 `checkNewCanvasName(rawName)`（照会。`#resolveCreationParentId()` のプロジェクトで判定。`{ name, conflict, projectName, suggestion }`。状態・知らせ・通知に触れない）と `overwriteCanvasFromShapes(id, items)`（受理条件・知らせを消す・`#isBusy` で直列化。`#prepareLeave` → `#settleAndEnter(summary, items, null)` → `#pendingSaveCanvasId = id` で `#saveOpenCanvasNow()`。入れ替える前の中止は `false`、入れ替えたら書き込みの失敗でも `true`。予期しない例外は `console.warn` のみで `false`）を足した。
    *   クラスの JSDoc に「■ 上書き」を足し、「■ 切り替え処理」「■ 処理中の直列化」「■ 公開メソッドのPromise」と `CanvasIssue` の `'writeFailed'` の列挙に上書きを足した。
    *   テスト：`test/edit/CanvasLibrary.overwrite.test.js` を新規作成（15件）。既存テストは無変更。
    *   `node --test`：6025件 pass・fail 0。`node tools/check-rules.js`：終了コード0。

### タスク8: `CanvasLibrary` のプロジェクト・フォルダの操作と移動（作る・名前の変更・中身ごとの削除・移す・落とし先の照会）
*   **作業内容** :
    *   `js/edit/CanvasLibrary.js`：公開 `createProject()`・`createFolder()`（置き場所は `#resolveCreationParentId()`、成功で `#expandContainers`）・`renameNode(id, rawName)`・`deleteNode(id)`・`moveNode(id, parentId)`・照会 `resolveDropParent(draggedId, targetId)` を足した。構成だけを書く操作（作る・名前の変更・移す）は新設の private `#commitTreeOnly(nextTree)`（`commitTreeChange({ tree })` の成功後にメモリを変えて通知。失敗は `console.warn`＋`'writeFailed'`）を通る。`deleteNode` は消す前の構成から `listSubtree` で中のキャンバスを求め、開いているキャンバスが中なら `#deleteOpenCanvases`（置き場所：フォルダはその実際の親、プロジェクトは消した後の構成の一番目のプロジェクト）、無ければ `#deleteClosedCanvases`。成功したら消した識別子を `#collapsedIds` から除いて保存。`moveNode` は `resolveDropParent` の結果が `parentId` と同じときだけ受理し、`findMoveConflict` の理由で知らせ。
    *   クラスの JSDoc：「■ プロジェクト・フォルダの操作」を新設、「■ 削除」・「■ 処理中の直列化」・「■ 公開メソッドのPromise」・知らせの説明・`CanvasIssue` の `'unavailable'`／`'writeFailed'`・`CanvasLibraryState.busy` に新しい操作を足した。
    *   `js/edit/UnderlayController.js`：`handleCanvasLibraryChange` の JSDoc の文言のみ（中身ごとの削除を含む旨）。
    *   監査の指摘で JSDoc の文言のみ修正：`CanvasLibrary` の「■ プロジェクト・フォルダの操作」に落とせない移動・空の名前は知らせに触れない旨を足し、`UnderlayController.handleCanvasLibraryChange` の括弧書きの崩れた文を直した（処理は無変更）。
    *   テスト：`test/edit/CanvasLibrary.treeNodes.test.js` を新規作成（28件）。既存テストは無変更。
    *   `node --test`：6053件 pass・fail 0。`node tools/check-rules.js`：終了コード0。

### タスク9: 一覧の木の表示と操作（`CanvasPalette`・`index.html`・`main.js`）
*   **作業内容** :
    *   `index.html`：寸法の `:root` に `--canvas-row-indent-step`（16px）・`--canvas-row-indent-max`（96px）、配色の `:root` に `--color-project-icon`（#d07bd0）を足した。`#canvas-tree-notice`（`#canvas-file-notice` の後）と下端の帯 `.item-list-footer.canvas-list-footer`（`#canvas-list-add-project`・`#canvas-list-add-folder`）を足した。CSS：`.canvas-row` の字下げ（`min(深さ×段, 上限)`）・`.canvas-row-toggle`（空は `.is-empty` で `visibility: hidden`）・`.canvas-row-project-icon`・プロジェクトの行の名前を太字（`[data-node-kind="project"]`）・名前のボタンを左寄せ・帯の2つめのボタンの `margin-left: 6px`・帯のボタンの `:disabled`（`opacity: 0.4`）。パネル直前の HTML のコメントと `.canvas-notice` 直前の CSS のコメントを直した。
    *   `js/palette/CanvasPalette.js`：新しい3要素を解決（欠ければ `console.warn` して配線しない）、新しい5コールバック（関数でなければ `Error`）、帯の2つのボタンの `click`（`blur()` → コールバック）。`render` は `state.rows` から行を作る（`data-node-id`・`data-node-kind`・`--canvas-row-depth`、三角 `▸`／`▾`、プロジェクト・フォルダの名前は `data-action="toggle"`）。ロック中は開く・✎・🗑・帯の2つを `disabled`（三角とプロジェクト・フォルダの名前は押せる）、`deletable` 偽の 🗑 は `disabled`。`TREE_NOTICE_MESSAGES`・`RENAME_PROMPTS` を足し、`treeNotice` を `#canvas-tree-notice` へ出す。typedef `CanvasLibraryState` の写しを `rows`・`treeNotice`・`CanvasTreeRow`・`TreeNotice` の写しを含めてそろえ（`busy` の説明・「直接読むのは」・`canvases` の説明も直した）、先頭の責務定義・クラスの JSDoc（■ 操作・■ 表示の規則）を直した。
    *   `js/main.js`：`CanvasPalette` の生成に `onToggle`・`onRenameNode`・`onDeleteNode`・`onCreateProject`・`onCreateFolder` を足し、コメントを直した。
    *   `js/core/MenuItemRules.js`：先頭の責務定義と `isCanvasManageLocked` の JSDoc の文言のみ（式は不変）。
    *   `test/palette/CanvasPalette.test.js`：偽の要素・コールバックの更新、新しいコールバック・要素の欠け、知らせ5種類、行の種類ごとのボタン・深さ、ロック中の押せる/押せない、`deletable`、`onToggle`／`onOpen`、種類ごとの prompt・confirm と呼ぶコールバック、帯のボタンのクリックを追加。
    *   `node --test`：6063件 pass・fail 0。`node tools/check-rules.js`：終了コード0。

### タスク10: 一覧の行のドラッグのしきい値の共有（`ListDragRules` の export・`ItemListRowDrag` の import。図形の一覧の動きは変えない）
*   **作業内容** :
    *   `js/core/ListDragRules.js`：`export const ROW_DRAG_THRESHOLD_PX = 3`（JSDoc付き）を足し、先頭の責務定義の列挙に「ドラッグが始まったとみなすしきい値を持つ」旨を足した（3行以内のまま）。
    *   `js/wiring/ItemListRowDrag.js`：`DRAG_THRESHOLD_PX` の定義を消し、`ListDragRules` の import に `ROW_DRAG_THRESHOLD_PX` を足して `DragTracker.begin` の `threshold` で使う（値・動きは不変）。
    *   `test/core/ListDragRules.test.js`：`ROW_DRAG_THRESHOLD_PX` が 3 のテスト1件を追加。
    *   `node --test`：6064件 pass・fail 0。`node tools/check-rules.js`：終了コード0。

### タスク11: キャンバスの一覧の行のドラッグ（`CanvasListRowDrag` 新規・パレットのドラッグの見た目・`Esc`）
*   **作業内容** :
    *   `js/wiring/CanvasListRowDrag.js`（新規）：`DragTracker` を1つ持ち、`press(id, event)`（`clearSuppressedClick`→`canStartNodeDrag`→`begin`。`threshold: ROW_DRAG_THRESHOLD_PX`・`suppressClick: 'whenMoved'`）・`cancel()`・`isActive()`・`consumeSuppressedClick()`。しきい値超えで `resolveDraggedRowIds` の結果を `setDraggedRows`、毎フレーム `resolveAutoScrollTop`、動く・毎フレームで `findRowIdAt`→`resolveDropParent`→`showDropTarget`、離したとき後始末の後に落とし先を求め直して `applyMove`。`window` の capture の `mousedown` を行のドラッグ中は止める。
    *   `js/palette/CanvasPalette.js`：コールバック `onRowPress`・`consumeSuppressedClick`（関数でなければ `Error`）、一覧の `mousedown`（`draggable` の行の上、✎・🗑 の上を除く。`preventDefault` しない）、`click` の最初の `consumeSuppressedClick()`、公開 `setDraggedRows`・`showDropTarget`・`getListArea`・`setScrollTop`・`findRowIdAt`。控え（`#draggedIds`・`#dropTargetId`）と行の要素の対応（`#rowElements`）を持ち、`render` で作り直した後に当て直す。クラスの JSDoc に「■ 行のドラッグの表示」、typedef の `draggable` の説明を直した。
    *   `index.html`：`.canvas-row.dragging`（`opacity: 0.4`）・`.canvas-row.drop-target`（`--color-drop-inside-background`・`--color-accent` の枠）。
    *   `js/main.js`：`CanvasListRowDrag` を import し、パレットの後に生成（`isLocked` は `isCanvasManageLocked(canvasFileOperations.getState())`、`isOtherDragging` は `inputTracker.isDragging() || itemListWiring.isRowDragging() || sidePanelWiring.isDragging()`）。パレットの `onRowPress`・`consumeSuppressedClick` を渡す。`shortcutActions` の `isDragging`・`isCancelableDrag` に `canvasListRowDrag.isActive()`、`cancel` の先頭に `canvasListRowDrag.cancel() ||`、コメントを直した。
    *   JSDoc のみ：`ListDragRules`（先頭の責務定義・`resolveDraggedRowIds` の `rows` の型を `Array<{id, ancestorIds}>` に）、`DragTracker`（使う側を4つに）、`MenuItemRules`（先頭・`isCanvasManageLocked`）、`KeyboardShortcuts`（`cancel` の説明）。
    *   テスト：`test/palette/CanvasPalette.test.js` に、必須コールバック2つの追加、`onRowPress` を呼ぶ行・呼ばない所（プロジェクト・✎・🗑）、`consumeSuppressedClick` が真のときの click、`setDraggedRows`・`showDropTarget` のクラス（`render` の後も残る）、`findRowIdAt` を追加。
    *   `node --test`：6069件 pass・fail 0。`node tools/check-rules.js`：終了コード0。

### タスク12: 名前がぶつかったときの小窓（`CanvasNameConflictDialog` 新規・`index.html`）
*   **作業内容** :
    *   `index.html`：寸法の `:root` に `--canvas-conflict-dialog-width`（300px）、CSS `.canvas-conflict-dialog`（`.png-export-dialog` と同じ配色・形・`::backdrop`）・`-title`・`-message`（折り返す）・`-buttons`、`#png-export-dialog` の後に `<dialog id="canvas-conflict-dialog">`（見出し・`#canvas-conflict-message`・［上書き］［リネーム］［キャンセル］）と直前の HTML のコメントを足した。
    *   `js/palette/CanvasNameConflictDialog.js`（新規。何も import しない）：`ask({ projectName, canvasName })` が `Promise<'overwrite'|'rename'|'cancel'>`（rejectしない）。3つのボタン・`dialog` の `cancel`・captureの `keydown`（Alt は素通り、ほかは `stopPropagation`、`Escape` で［キャンセル］）。配線していない・開いている間の `ask` は直ちに `'cancel'`。初めのフォーカスは［キャンセル］。クラスの JSDoc に ■ 使い方・■ キーの扱い・■ モーダル・■ cancelイベント・■ 要素が欠けたとき。
    *   `main.js` では生成していない（タスク13）。テストは置いていない（前例どおり）。
    *   `node --test`：6069件 pass・fail 0。`node tools/check-rules.js`：終了コード0。

### タスク13: 開く（ファイル）で名前がぶつかったときの流れ（`CanvasFileOperations`・リネームの欄・つなぐ所）
*   **作業内容** :
    *   `js/edit/CanvasFileOperations.js`：依存に `askNameConflict`・`promptCanvasName` を足し（ここでは検査しない）、`openFile` の `apply` を `checkNewCanvasName` → ぶつからなければ `createCanvasFromShapes(check.name, items)`／ぶつかれば `askNameConflict` → `'overwrite'` は `overwriteCanvasFromShapes(conflict.id, items)`・`'rename'` は `promptCanvasName(suggestion)`（`null` は `false`・通知なし、文字列は候補にして繰り返し）・`'cancel'` は `false`・通知なし、にした。作成・上書きの結果（`false` で `issue` が `'writeFailed'` 以外なら `readFailed`、`true` で一部なら `partialRead`）は同じ1つの形。クラスの JSDoc（■ 開く（ファイル）・■ 依存の制約・`#canvasLibrary` の口の列挙・コンストラクタ）を更新。
    *   `js/palette/CanvasPalette.js`：公開 `promptCanvasName(initialName)`（`window.prompt('キャンバス名を入力してください', initialName)` の結果を返す）と JSDoc の ■ 操作を追加。
    *   `js/main.js`：`CanvasNameConflictDialog` を import・生成し、`askNameConflict`・`promptCanvasName` を注入。
    *   テスト：`test/edit/CanvasFileOperations.conflict.test.js`（新規9件）、既存5ファイルの偽の `canvasLibrary` に `checkNewCanvasName` を追加、`CanvasPalette.test.js` に `promptCanvasName` を1件追加。
    *   `node --test`：6079件 pass・fail 0。`node tools/check-rules.js`：終了コード0。

### タスク14: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` を『開発資料の更新予定』のとおり反映した：1章 `io/` の行の保存先、1章「判断の要る向き」の `DragTracker` を生成して持つ数（3つ）と `edit/` 内の import の形（`CanvasLibrary` → `CanvasTreeRules`・`CanvasNameRules`、`CanvasNameRules` → `CanvasTreeRules`）、2章 責務の持ち主に2行（木の規則・名前の規則）。`import-rules` の表は変えていない。各タスクの追記による追加の更新はなかった。
    *   `node --test`：6079件 pass・fail 0。`node tools/check-rules.js`：終了コード0。

### 通しの監査の修正
*   **作業内容** :
    *   ソースのコメントに残っていた「タスクN」「本タスク」の語を `CanvasLibrary.js` から消した（`js/`・`test/` を grep して他に無いことを確認）。
    *   `renameCanvas` の「最終更新日時は更新しない」の理由の文を、名前順の並びに合わせて直した。`#canAcceptOperation` の JSDoc に上書きとプロジェクト／フォルダの操作（作成・名前の変更・削除・移動）を足した。
    *   使われなくなった `CanvasStorage.deleteRecord` を削除し、テストの偽のキャンバス保存先の `deleteRecord`（8ファイル）も削除した（`UnderlayStorage` の `deleteRecord` は残した）。
    *   `CanvasTreeRules.canDeleteContainer(tree, id)` を足し（プロジェクトは2つ以上のとき真・フォルダは一覧にあれば真・それ以外は偽）、`buildCanvasTreeRows` の `deletable` と `CanvasLibrary.deleteNode` の受理条件の両方から呼ぶ形にした。動きは変えていない。`CanvasTreeRules.test.js` にテストを足した。
    *   `getState().rows` の材料を `#namedCanvases()` にし、`CanvasPalette.promptCanvasName` の文言を `RENAME_PROMPTS.canvas` にした。
    *   発注者の決定：`CanvasLibrary.moveNode` は構成の書き込み成功後に `#expandContainers(parentId)` を呼び、移し先と上の入れ物を開く（失敗時は呼ばない。開閉の変化は自動保存の契機にしない）。クラスと `moveNode` の JSDoc に追記し、`CanvasLibrary.treeNodes.test.js` にテストを1件足した。5章の該当記述も直した。
    *   `#expandContainers` の JSDoc の使い手の説明を、呼び手に `moveNode` が加わったことに合わせて「新しい物を作った後・移した後に見えるようにする操作」に直した（文言のみ）。

## 5. 懸念事項・要確認ポイント
*   **タスク5の判断・注意**：
    *   `#expandContainers` はタスク6b・8が使うまで呼び出し元の無い private メソッド（check-rules は通過）。`#treeNotice` も立てる所はタスク6a・8。
    *   `start()` の `'unavailable'` 経路の `#issueNodeId('project')` は空の構成に対して採番する（衝突しない）。
    *   開閉の保存は、構成にある識別子だけを書く。起動時に読んだ開閉の配列は構成に無い識別子も `#collapsedIds` に残る（次の `#saveCollapsed` で落ちる）。
    *   構成が読めず移行したとき、`readCanvasTree` が `null` になる全ての形（`raw` が空でない場合）で `console.warn` を出す。
*   **タスク6aの判断・注意**：
    *   `renameCanvas` は現在名と同じ名前（`false`）でも知らせを消す（空の名前は受理前なので消さない）。`createCanvasFromShapes` は `#prepareLeave` の前に判定するので、ぶつかりの判定時点の置き場所と、`#createAndEnter` で数える時点の置き場所は、`await` の間に開いているキャンバスが変わると食い違い得る（タスク6bで `#createAndEnter` が置き場所の引数を受け取るので、そのとき判定と作成の置き場所を同じ値にそろえること）。
    *   名前のぶつかりを判定するのは今は名前が空でない場合だけ。名前が空なら `#createAndEnter` が「無題 n」（ぶつからない）を付ける。
    *   `'unavailable'` では操作を受け付けないので、知らせは立たない。
*   **タスク6bの判断・注意**：
    *   `#createAndEnter` の第2引数に `parentId` を足したため、呼び出し（`createCanvasFromShapes`・`#openFirstLoadable`）の引数の順が変わった。`parentId` が `null`（プロジェクトが1つも無い）なら構成へ入れない（通常は起きない）。
    *   「いいえ」・確定手順の中止の戻しは `removeCanvases(this.#tree, [id])`（メモリの構成から置き場所だけを除く）。確定手順の中止で書き込み済みの記録を消す `commitTreeChange` の `tree` は、除いた後のメモリの構成。
    *   削除の失敗時、開いているキャンバスの削除は6a以前と同じく未保存を戻して自動保存を予約し直す（`#deleteOpenCanvases`）。`deleteCanvas` の知らせ消しは受理後（`#isBusy` を立てた後の `try` の先頭）に置いた。
    *   タスク8の `deleteNode` は `#deleteClosedCanvases`・`#deleteOpenCanvases` をそのまま使える。`#expandContainers` はタスク6bで使い始めた（タスク8も使う）。
    *   目視確認の推奨：保存先を失敗させた状態での新規作成（「はい」で開く）後に保存が回復したとき、再読み込みで同じフォルダに出ること（テストは偽の保存先で確認済み）。
*   **タスク7の判断・注意**：
    *   `overwriteCanvasFromShapes` は `#prepareLeave` と `#settleAndEnter` の2回、切り替え前の保存を確定する（`#settleAndEnter` の確定手順が保留・書き込み中を残さないことを保証）。`#settleAndEnter` の後の `await` の再開から `#saveOpenCanvasNow()` までの間に `await` は無い。
    *   `#enterCanvas` が `false` 以外で例外を投げた場合（図形の入れ替え中の例外など）は `false`（`console.warn` のみ）。この時点で入れ替えが済んでいる可能性はあるが、`createCanvasFromShapes` と同じ扱い。
    *   `checkNewCanvasName` は `#resolveCreationParentId()` が `null`（プロジェクトが1つも無い。通常は起きない）のとき `projectName` が空文字になる。
    *   タスク13の呼び出し側は、`checkNewCanvasName` の `conflict` と `overwriteCanvasFromShapes` の間に `await`（小窓）が入るため、小窓の間に開いているキャンバス（＝置き場所）が変わり得る点に注意（`overwriteCanvasFromShapes` は `id` が一覧にあれば受理する）。
*   **タスク8の判断・注意**：
    *   `deleteNode` の「最後のプロジェクト」判定はプロジェクトのときだけ（フォルダは常に消せる）。知らせは、`deleteNode`・`createProject`・`createFolder` は受理で消し、`renameNode` は空でない名前を受理した時点、`moveNode` は `resolveDropParent` を通った後で消す（落とせない `moveNode` は知らせに触れない）。
    *   `moveNode` は記録がまだ書かれていない（`#unplacedCanvasIds` の）キャンバスも移せる。置き場所が構成に先に入るだけで、後の `placeCanvasIfMissing` は既にある置き場所を保つため実害は無い。
    *   発注者の決定で、`moveNode` は移した後に移し先（と上の入れ物）を開く（通しの監査の修正）。
    *   目視確認の推奨：開いているキャンバスを含むプロジェクト・フォルダを消したときの切り替えと、下絵の記録が消えること（`UnderlayController` は処理変更なし）。
    *   開発資料の更新予定への追加はなし。
*   **タスク9の判断・注意**：
    *   `CanvasPalette` は `state.canvases` を表示に使わなくなった（行は `rows` のみ）。発注者の決定で、`moveNode` は移した後に移し先を開くので、移した行は閉じたフォルダの中に隠れない（通しの監査の修正）。
    *   `deletable` 偽の 🗑 は `disabled` のため click は届かないが、念のため `#handleListClick` でも `deletable` を見てから confirm を出す。
    *   `.canvas-row` に `align-items: center` を足した（三角・絵を縦中央にそろえるため。名前・✎・🗑 の `.tool-btn` は `height: 100%` のまま）。プロジェクトの絵の色（#d07bd0）は目安。
    *   目視確認の推奨：字下げ（深さ1〜7以上で上限の96pxで止まること）・三角の開閉・＋プロジェクト／＋フォルダの帯の収まり（パネル幅223px）・プロジェクトの絵とフォルダの絵の見分け・知らせの欄の表示・パネルの高さ配分（`SidePanelColumn` は実測で求まるので変更なしの想定）。
*   **タスク11の判断・注意**：
    *   `CanvasListRowDrag` は `DragTracker`・`ListDragRules`・`CanvasTreeRules` だけを import（ほかの `wiring/` は import しない）。`CanvasListRowDrag` には単体テストを置いていない（`DragTracker` が `window` の購読に依存するため。`ItemListRowDrag` と同じ扱い）。
    *   行を押した時点の `draggable` の判定は、`CanvasPalette` が `rows` の `draggable` で呼ぶ・呼ばないを決め、`CanvasListRowDrag.press` が `canStartNodeDrag` で再度判定する（二重だが、パレットは「押下を知らせる行」の絞りだけ、規則の判定は `CanvasTreeRules` の1か所）。
    *   離したときの `applyMove` は、離した位置で `resolveDropParent` を求め直した結果（`moveNode` 側も `resolveDropParent` の結果と一致するときだけ受理する）。
    *   目視確認の推奨：キャンバス・フォルダのドラッグ（しきい値 3px、動かさずに離すと今までどおり開く・開閉）、落とし先の行の強調とうすい表示、一覧の端での自動スクロール、`Esc` での取りやめ、ほかのドラッグ（図形の一覧・列の境目・キャンバスのパン）中は始まらないこと、ロック中は始まらないこと、移した後に移し先が開くこと。
    *   開発資料の更新予定への追加はなし（`wiring/` が `DragTracker` を生成して持つ数が3つになる件は記載済み）。ただし `DragTracker` の使う側が `InputTracker`・`ItemListRowDrag`・`CanvasListRowDrag`・`SidePanelWiring` の4つになった（コード側の JSDoc は直した）。
*   **タスク13の判断・注意**：
    *   `promptCanvasName` の戻りが文字列以外（`null`・`undefined`）なら欄のキャンセルとして開くのをやめる。
    *   小窓・欄の間に開いているキャンバス（置き場所）が変わっても、`conflict.id` で上書きする（タスク7の注意どおり）。リネーム後は最初から `checkNewCanvasName` で確かめ直すのでその時点の置き場所で判定される。
    *   目視確認の推奨：同名のファイルを開いて［上書き］［リネーム］［キャンセル］の各流れ（リネームで再びぶつかる名前を入れたとき小窓がもう一度出ること、小窓の間にメニュー等が押せないこと、上書き後に取り消しができないこと）。
    *   開発資料の更新予定への追加はなし。
*   **【関係する範囲】の外で読んだもの（REQ 作業手順1）**：
    *   `js/edit/UnderlayController.js` の先頭・クラスの JSDoc・`handleCanvasLibraryChange`（中身ごとの削除で下絵の記録が今の仕組みで消えるかを確かめるため。消える。JSDoc の文言だけタスク8で直す）。
    *   `js/wiring/ItemListWiring.js` の `canvasLibrary`・`rowDrag` を使う箇所（検索のみ。`getState()` の呼ばれ方と、行のドラッグの取りやめ・click抑止のつなぎ方の前例を確かめるため）。`js/core/ItemListRules.js` の `canStartRowDrag`（始めてよいかの判定の前例）。`js/core/ItemRowRules.js` の `resolveRowIndent`（字下げの前例）。`js/core/KeyboardShortcuts.js` の `isDragging`・`isCancelableDrag`・`cancel` の typedef の箇所（検索のみ。`Esc` の取りやめのつなぎ方を確かめるため。処理は変えず、`cancel` の説明の JSDoc だけタスク11で直す）。
    *   `test/edit/CanvasLibrary.collapse.test.js`・`CanvasLibrary.items.test.js`・`InsertTarget.flow.test.js`・`CanvasFileOperations*.test.js`・`test/palette/CanvasPalette.test.js` の偽の依存の作り方（新しい口でこわれる所を見積もるため）。
    *   計画の修正のときに読んだもの：`js/io/CanvasStorage.js` の `renameRecord`・`#runTransaction`（同じトランザクションの中で読んでから書く前例を確かめるため）、`js/edit/CanvasLibrary.js` の `#saveOpenCanvasNow`・`#createAndEnter`・`#enterCanvas` と保存・切り替えの JSDoc（置き場所がまだ書かれていないキャンバスの直し方が順序の保証を崩さないか確かめるため）、`js/wiring/ItemListWiring.js` の `#handleRowPress` と `js/main.js` の `isDragging` の注入（ほかのドラッグ中の扱いの前例）、`js/wiring/ItemListRowDrag.js` のしきい値の定数と `js/core/DragTracker.js` の使う側の JSDoc、`js/core/ListDragRules.js` の先頭と `resolveDraggedRowIds`、`js/core/MenuItemRules.js` の先頭と `isCanvasManageLocked`、`index.html` の図形の一覧の帯と `.item-row.dragging` の CSS。
    *   計画の2回目の修正のときに読んだもの：`js/edit/CanvasLibrary.js` の先頭の責務定義・クラスの JSDoc「依存の制約」・`createCanvas`／`createCanvasFromShapes` と private メソッドの一覧（タスク6を6a・6bに分ける境目を確かめるため）、`js/io/DocumentFileIO.js` の先頭と `toCanvasName` の JSDoc、`index.html` の `.canvas-notice` の直前の CSS のコメント、`js/core/KeyboardShortcuts.js` の先頭と typedef の `isDragging`・`isCancelableDrag`・`cancel`（JSDoc を直す所を確かめるため）。
    *   計画の3回目の修正のときに読んだもの：`js/palette/CanvasPalette.js` の typedef `CanvasLibraryState` の写し、`js/edit/CanvasLibrary.js` の typedef `CanvasLibraryState`、`js/edit/CanvasFileOperations.js` の先頭と typedef `CanvasFileOperationsState`、`js/core/ListDragRules.js` の先頭の責務定義、`js/io/DocumentFileIO.js` の `toCanvasName` の付近（typedef の写しをそろえるタスク・JSDoc を直すタスクの置き場所を確かめるため）。
    *   `_log/res/closed/261207_1438_RES_Interrupt_Underlay_Load.md` の一部（RES の書き方と、「`import-rules` の表は最終タスクでしか変えられないため、新しい `edit/` のファイルは `core/`・`io/` を import しない形にする」という前例を確かめるため）。
*   **発注者に確かめたい判断（計画で決めたもの）**：
    *   ドラッグ中に目立たせる「落とし先になる行」は、ポインターの下の行ではなく、入る先のプロジェクト・フォルダの行にした（キャンバスの行の上では、そのキャンバスが入っている入れ物の行が光る）。
    *   ぶつかったときのリネームで確定した名前もぶつかったら、［上書き］［リネーム］［キャンセル］の小窓をもう一度出す（欄だけをもう一度出すのではない）。小窓の初めのフォーカスは［キャンセル］（`Enter` で上書きが起きないように）。
    *   プロジェクトの行の見分け方：フォルダの絵と同じ形で別の色（`--color-project-icon`）の絵＋名前を太字。キャンバスの名前のボタンを左寄せにする（木の字下げを読みやすくするため。今の中央寄せから見た目が変わる）。
    *   開閉の書き込みの失敗は `console.warn` だけで、知らせを出さない（表示だけの状態のため）。移行の構成の書き込みの失敗も `console.warn` だけ。
    *   ほかのドラッグ（キャンバスの左ドラッグ・パン、図形の一覧の行のドラッグ、右のパネルの列の境目のドラッグ）の最中にキャンバスの一覧の行を押しても、ドラッグを始めない（図形の一覧の行のドラッグと同じ扱い）。
    *   開く（ファイル）の上書きで、入れ替えた後の記録の書き込みに失敗したときは、中身はファイルの図形に入れ替わったまま「保存できていない」の知らせ（今の自動保存の失敗と同じ）を出す（ファイルを読めなかった知らせは出さない）。
*   **置き場所がまだ書かれていないキャンバス（計画の監査の指摘で直した所）**：はじめの計画では「許容」としていたが、REQ【前提】の「一部だけ変わった状態を残さない」「書けた状態と食い違わない」に合わせ、その記録を後で書く保存が記録と置き場所を同じトランザクションで書く形にした（2章「最初に決めること1」・タスク1・3・5・6b）。自動保存の書き込みの呼び出しが `putRecord` と `putRecordWithTreeUpdate` の2通りになるが、分岐は書き込みの呼び出しだけで、組み立て・同期の取得・成功と失敗の扱いは1つの経路のまま（「非同期保存と切り替えの順序の保証」「保存に失敗した変更の保持」を崩さない）。
    *   残る形：記録を書けないまま、ほかの構成の操作が成功すると、保存されている構成の `canvasParents` に記録の無いキャンバスの識別子が残ることがある（そのまま再読み込みすると、そのキャンバスは今の決まりどおり保存されていないので一覧に出ず、残った識別子は一覧の行の組み立てで使われない）。表示・置き場所の食い違いは起きないので、片付ける仕組みは足さない。
*   **名前の比べ方**：大文字と小文字の違いは `toLowerCase()` で除く（Windows の比べ方と細部（一部の記号・トルコ語の i など）が違う可能性はあるが、ゲームの部品名の範囲では問題にならないと判断）。名前の並びは `Intl.Collator('ja', …)` に依存する（Node.js とブラウザで同じ結果になる想定。テストは Node.js の ICU で確かめる）。
*   **`CanvasLibrary` の大きさ**：手順（構成の状態・プロジェクト／フォルダの操作・上書き）が足され、さらに大きくなる。判定・計算は2つの規則のファイルへ出したが、中身ごとの削除・新規作成・上書きが切り替え・保存の順序の private 状態を同期区間で使うため、手順は分けなかった（分けると REQ の「今の順序の保証を崩さない」を守りにくい）。
*   **`getState()` の計算**：`rows` を `getState()` のたびに組み立てる（並べ替えを含む）。`getState()` は図形の一覧のロックの判定などで何度も呼ばれるが、キャンバスの数は多くても数百の想定で、目に見える遅さにはならないと判断した（性能のためだけの仕組みは足さない）。
*   **テストを置かないもの**：`CanvasStorage` の新しい口（`indexedDB`）・`CanvasListRowDrag`（`window` の購読・`requestAnimationFrame`）・`CanvasNameConflictDialog`（`<dialog>`）・`findRowIdAt`（`elementFromPoint`）は `node --test` で確かめられず、発注者のテストプレイ（REQ の1〜10）で確かめる。
*   **タスク1の追記**：`putRecordWithTreeUpdate` は IndexedDB の `onsuccess` 内で `updateTree` の例外を捕捉して `transaction.abort()` するので、reject は `onabort` 経由（`transaction.error` は `null` のことがあり、その場合は既定の Error になる）。実ブラウザでの2ストアのトランザクションは発注者のテストプレイで確認を推奨（`CanvasStorage` にテストは無い）。開発資料の更新予定への追加はなし。
*   **タスク3で判断した点**：`canvasParents` のキー（キャンバスの識別子）が `__proto__` などでも安全なよう、書き込みは `Object.defineProperty`、複製は展開（`{...}`）にした。`removeContainer` は、渡す前の構成の実際の親（みなしを含む）で中を求めるので、一番目のプロジェクトを消すと、置き場所の無いキャンバスは次の一番目のプロジェクトへみなされる（タスク8で消す手順を組むとき、消す前に中のキャンバスを `listSubtree` で求める前提）。
*   **タスク4で判断した点**：`findCanvasNameConflict`・`findMoveConflict` は `resolveProjectId`（みなしを含む）で属するプロジェクトを決めるので、置き場所の無いキャンバスは一番目のプロジェクトとして比べる。`findMoveConflict` の `canvas` の `name` は「移す側のキャンバス名」。`suggestNumberedName` は元の名前そのもの（番号なし）が使われているかは見ず、「 2」から探す（呼ぶ側が元の名前のぶつかりを確かめた後に呼ぶ前提）。開発資料の更新予定への追加はなし。
