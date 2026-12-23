# RES: 作業計画・作業レポート (Phase 22-01) : サウンドのモードと音の一覧
* 参照元REQ: `./_log/req/261223_2310_REQ_Phase22-01_Sound_Mode_And_List.md`

## 1. 作業目的
3つ目のモード「サウンド」を足し、音のファイル（`.chip.json`・mp3・wav）を開いているプロジェクトに読み込んで残せるようにする。この作業では音は鳴らない（`oz/` は import しない・読まない。`AudioContext`・`<audio>` を使わない）。
今ある作業データ（キャンバス・下絵・キャラクター・設定）を失わないことを最優先にし、ベクターエディタ・キャラクターエディタの見た目・操作・保存・書き出しは、要件に書いたもののほかは変えない。

### エディタを足す手順（`EDITOR_MODE` の JSDoc）との突き合わせ
1.  **フォルダ**：行う（タスク4〜9）。`js/sound/` に `core/`・`edit/`・`io/`・`palette/` を作る。`shapes/`・`wiring/` は作らない（図形を持たない。DOMの取得と購読は `SoundEditorSetup` の数行で足りる）。
2.  **組み立てと `main.js`**：行う（タスク9で部品の生成と起動〔最後の `start()` を含む〕、タスク11でモードとしてのつなぎ）。
    *   `cursorSpriteWiring` の `requestCursorRefresh`：今回は要らない（サウンドにはキャンバスが無く、カーソルの絵を当てる物が無いので、絵を読み終えたときに当て直す物も無い）。
3.  **モードの登録**：行う。【要書き直し】はタスク1〜3で直し、サウンドの値を足すのはタスク11。
    *   `EDITOR_MODE`・`isEditorMode`・`getEditorModeLabel`・`resolveStoredEditorMode`：【要書き直し】→ タスク2。値ごとの表示名の表 `EDITOR_MODE_NAMES` を1つ置き、一覧・判定は `Object.values(EDITOR_MODE)` から求める。知らない値は今までどおりベクターエディタ。
    *   `resolveNextEditorMode`：【要書き直し】→ タスク2で消す（一覧から選ぶので「次のモード」が無くなる。使い手は `EditorModeWiring` だけ）。代わりに一覧の中身 `listEditorModeItems(currentMode)` を足す。
    *   `canSwitchEditorMode`：【要書き直し】→ タスク2で `{ states, draggings }`（どちらも並び）を受ける形にする。エディタを足すときは `main.js` の並びに1件足すだけになる。
    *   `EditorModeState`：【要書き直し】→ タスク2でコンストラクタを `isEditorMode(initialMode) ? initialMode : EDITOR_MODE.VECTOR` にする。`isSound()` はタスク11。
    *   `EditorModeWiring` の `CHARACTER_MODE_CLASS`・`#sync`：【要書き直し】→ タスク1で `body` の属性 `data-editor-mode="<モードの値>"` に替える。
    *   `EditorModeWiring` の `#handleClick`：【要書き直し】→ タスク2で一覧を開く・閉じるに替える（切り替えの手順 `switchTo` は変えない）。
    *   `index.html` の出し分けの CSS の2つのルール：【要書き直し】→ タスク1でモードごとの1ルールに替える。
    *   `KeyboardShortcuts` の `BOTH_MODES`：【要書き直し】→ タスク3で `CANVAS_EDITOR_MODES`（キャンバスを持つ2つのエディタ）に名前と意味を直す。サウンドのキーはタスク11。
    *   `leaveHandlers`・`titleSources`・`canSwitch` に渡す値：タスク11。
    *   `InputModes` のツールの値・入力の部品（`CharacterInputTracker` に当たる物）：今回は要らない（ツールとキャンバスの操作が無い）。
4.  **メニュー**：行う（項目の定義・規則とメニューバーの要素はタスク8、`MenuBarWiring` の生成はタスク9）。
5.  **保存**：行う。保存先はタスク5、プロジェクトへの追いつきはタスク6、すべて消すはタスク10。プロジェクトのzip（書き出し・読み込み・書き出した印）は今回は要らない（音はzipに入れない決定）。別のエディタのデータへのつながりも要らない。
6.  **画面を隠す・閉じるとき**：今回は要らない（開いて編集しないので、遅れて書く自動保存も、保存していない変更も無い。読み込み・削除はその場で書く）。
7.  **削除と、確認に出す数・名前**：プロジェクトの削除・音の数は行う（タスク10）。`describeCanvasUsage` と、書き出していない物の名前は今回は要らない（音はキャンバスを使わず、書き出しも無い）。
8.  **ファイルの種類と、ファイル操作の知らせ**：今回は要らない（音は「開く」・`FileContentReader` を通らず、読み込みの口と知らせの欄をサウンドのパネルが自分で持つ）。
9.  **ファイルのドロップ**：行う。【要書き直し】（`isCharacterMode` で渡している6か所）→ タスク3。サウンドの帯・行き先はタスク11、ほかのモードで落とした音の区分はタスク12。
10. **検査の表**：行う（その import を足すタスク4・5・8・9の中で行を足す。足す行は各タスクに書いた）。
11. **資料とテスト**：行う。テストは各タスク、`README.md` のフォルダの図はタスク13、`PROJECT_ARCHITECTURE.md` はタスク14。

### 音の保存の形
1.  **データベース**：新しい `oz-vector-editor-sounds`（版 1）。ストアは2つで、どちらも `keyPath: 'id'`。識別子は `sound-<Date.now()の36進>-<Math.randomの36進8文字>`。
    *   `sounds`（軽い値）：`{ id, projectId, name, kind, revision }`。`kind` は `'chip' | 'mp3' | 'wav'`、`name` は拡張子まで含むファイル名。`revision` は中身を書くたびに1増える数（追加は1）で、同じ識別子でも中身が新しくなったことが分かる値。
    *   `contents`（中身）：`{ id, content }`。`chip` は文字列、`mp3`・`wav` は `Blob`（`audio/mpeg`・`audio/wav`）。
2.  **分け方と読むとき**：起動のときに読むのは `sounds` だけ（全件）。`contents` は、`.chip.json` を選んだとき（覚え書きのため）と、中身を取り出す口 `SoundLibrary.readContent(id)` が呼ばれたときに、その1件だけを読む。モードの切り替えでは何も読まない。`contents` を全件読む口（`getAll`）は作らない。`readContent` は2つのストアを1つの `readonly` トランザクションで読み、`revision` と中身が食い違わないようにする。
3.  **差し替えの失敗**：追加・差し替え・削除は、2つのストアを1つの `readwrite` トランザクションで書く。途中で失敗（容量があふれたなど）すると全体が取り消され、前の音の軽い値と中身がそろって残る。`SoundLibrary` は、トランザクションの `complete` を待ってから手元の一覧を差し替える。
4.  **今ある保存先は変えない**：`CanvasStorage`・`UnderlayStorage`・`CharacterStorage` のデータベースの版・ストア・記録の形、`localStorage` のキーは変えない。`localStorage` の `oz-vector-editor.editorMode` に入りうる値として `sound` が増えるだけ（形は同じ）。

## 2. アーキテクチャ設計
### 要件1: モードの切り替え
*   **出し分けの仕組み**：`EditorModeWiring` が `body` に `data-editor-mode` を書く（`index.html` の初期値は `vector`）。要素の属性 `data-mode-only`・`data-mode-only-keep-size` は、値を空白区切りで複数書けるようにする。CSS はモードごとに1行ずつで、「自分のモードの名前を含まない物を隠す」。
    ```css
    body[data-editor-mode="vector"] [data-mode-only]:not([data-mode-only~="vector"]),
    body[data-editor-mode="character"] [data-mode-only]:not([data-mode-only~="character"]) { display: none; }
    body[data-editor-mode="vector"] [data-mode-only-keep-size]:not([data-mode-only-keep-size~="vector"]),
    body[data-editor-mode="character"] [data-mode-only-keep-size]:not([data-mode-only-keep-size~="character"]) { visibility: hidden; }
    ```
    4つ目のエディタは、2つのルールにセレクタを1つずつ足すだけになる。共用だった物のうちサウンドで出さない物には `"vector character"` を付ける。属性を付けない物は全部のモードで出る。
*   **一覧**：`js/common/palette/EditorModeMenu.js`（新規。DOMだけ）が、ボタン・一覧・覆いを持つ。中身（モード・名前・今のモードか）と「閉じる・後ろを止める」の判定は `EditorModeRules` の関数の結果を注入で受ける。`EditorModeWiring` が生成し、選ばれたら閉じてから `switchTo(mode)` を呼ぶ（今のモードを選んだときは `switchTo` が何もしない）。
    *   見た目は今のメニューのプルダウンの部品（`.menu-dropdown`・`.menu-item`・`.menu-item-check`・`.menu-item-label`）を使う。新しい色は足さない。
    *   ボタンの文字は `getEditorModeLabel(mode)`（「モード：サウンド」）と、別の `span`（`aria-hidden`）の `▾`。
    *   覆い `#editor-mode-backdrop` は `.menu-bar`（重なり2）より手前の3、一覧は4。開いている間は `header#toolbar` に `is-mode-menu-open` を付け、`.toolbar.is-menu-open` と同じ重なりに上げる。覆いの `mousedown` で閉じる。ボタンも覆いの下になるので、もう一度押すと閉じるだけになる。
    *   ボタン・項目は押した後に `blur()` する。
*   **開いている間のキー**：`DropReportDialog` と同じく、`document` の capture の `keydown` で受けて後ろへ届かせない。判定は純粋関数 `resolveModeMenuKey(event)` で、次の順に見る。`'pass'` は `stopPropagation` だけを行う。
    *   `Alt`（`event.key === 'Alt'`、または `altKey`）→ `'ignore'`（`AltKeyGuard` を効かせるため触らない）
    *   IME の変換中（`event.isComposing`）→ `'pass'`（`Escape` でも閉じない。変換の取りやめなので `preventDefault` もしない。`DropReportDialog` と同じ）
    *   `Escape` → `'close'`（閉じて `preventDefault`・`stopPropagation`）
    *   `F1`〜`F12`、`Ctrl`／`⌘`＋`R` → `'pass'`（ブラウザの再読み込みなどを妨げない）
    *   ほか → `'block'`（`preventDefault`・`stopPropagation`。`Ctrl`＋`V` の `paste` が下絵へ届くことと、`Tab` でフォーカスが動くことも防ぐ）
*   **切り替えの受理**：`canSwitchEditorMode({ states, draggings })`。`states` のどれかが `loading`・`busy`、または `draggings` のどれかが真なら偽。音の読み込み・削除は `CanvasFileOperations` の処理中を借りるので `busy` に出る。音の一覧の `loading` と、プロジェクトの削除・全消去の間の `busy` は `SoundLibrary.getState()` に出る。
*   **覚えた値**：`EditorModeStorage` は `isEditorMode`・`resolveStoredEditorMode` を使うだけなので変えない。

### 要件2: サウンドの画面
*   右の列 `#sound-side-panel-column`（`data-mode-only-keep-size="sound"`）に、パネル1枚 `#sound-list-panel`。`SidePanelWiring` をもう1つ作る（パネル1枚・境目0本でも動く形になっている）。
*   中央 `#sound-detail`（`data-mode-only="sound"`）は、`position: fixed`、`top: var(--toolbar-height)`・`left: 0`・`right: var(--item-list-width)`・`bottom: var(--statusbar-height)`。`--canvas-area-*` は使わず、変えもしない（`Tab` で値が変わることと、隠れたキャンバスの大きさが変わることを避ける）。
*   サウンドで出さない共用の物に `"vector character"` を付ける：`#ruler-corner`（keep-size）、`#canvas-loading-cover`・`#view-toggle-group`・`#unit-snap-group`（only）。
*   上端の2行目には、空の `<div class="toolbar-row" data-mode-only="sound">` を置く。無いと1行目が帯の高さいっぱいに伸びるため。ステータスバーの帯は高さが固定なので、中身が無くても変わらない。
*   `Tab`：キーの表の `Tab` のエントリにサウンドを足さない。`body.float-windows-hidden .side-panel-column` は `:not(#sound-side-panel-column)` を付けて音の列に当てない。`DisplayState` は変えないので、ほかのモードに戻ると隠した状態のまま。
*   タイトル：`titleSources[SOUND].getName` は選んでいる音の名前（読み込み中・選んでいなければ `null`）。`resolveDocumentTitle` は変えない。
*   メニュー：`js/sound/core/SoundMenuItemRules.js`。ファイル（音を読み込む・区切り・保存データをすべて消去する）と編集（削除）。「保存データをすべて消去する」は `MENU_DEFINITIONS` から取り出す。「削除」は、共通の定義の `command`（ベクターエディタの頂点の削除）が要らないので、名前とキーだけを取り出して `command: null` にする（押すとキーと同じ `deleteSelection` が動く）。

### 要件3: 音の一覧
*   `js/sound/edit/SoundListRules.js`（状態を持たない関数。`compareNodeNames` だけを import する）
    *   `resolveSoundProjectId(sound, projects)`：属するプロジェクト。`projectId` のプロジェクトが無ければ、一番目（`projects` は名前順なので先頭）の物とみなす。
    *   `listProjectSounds(sounds, projects, projectId)`：そのプロジェクトの音を名前順で返す。一覧・数・プロジェクトの削除で消す物は、全部この関数で求める。
    *   `toSoundNameKey(name)`：同じ名前かの比べ方。ファイル名全体の `toLowerCase()`。`toCanvasNameKey` は使わない（先頭の `_`・`#`・`+` を除くので、`_se.wav` と `se.wav` を同じ名前とみなして別の音を差し替えてしまう）。
    *   `findSoundByName(projectSounds, name)`／`resolveSoundAfterDelete(ids, deletedId)`（次、無ければ前、無ければ `null`）／`resolveSoundByArrow(ids, selectedId, direction)`（端で止まる。何も選んでいなければ `↓` は先頭・`↑` は末尾）／`resolveSelectionAfterImport({ ids, selectedId, importedIds })`／`resolveSelectionAfterProjectChange(previousProjectId, nextProjectId, selectedId)`。
*   `js/sound/palette/SoundPalette.js`（DOMだけ。import なし）：プロジェクトの行と▾の一覧（切り替えだけ）、音の行（名前・種類の札 `CHIP`／`MP3`／`WAV`・🗑）、知らせの欄（知らせの種類ごとの文の表 `NOTICE_MESSAGES` を持つ）、隠れた `<input type="file" multiple>`。見た目は今の `.canvas-project-bar`・`.canvas-project-menu`・`.canvas-row`・`.canvas-notice` を使う。名前の行に `title` を付け、名前の欄は作らない。
*   プロジェクトの切り替えは `SoundLibrary.switchProject(id)` を通る。受理（読み込み中・処理中でなく、`canManage` が真）は `SoundLibrary` が決め、受理したときだけ注入の `switchProject`（実体は `canvasLibrary.switchProject`）を呼ぶ。▾の項目を押せるかは、同じ判定の結果 `getState().canSwitchProject` を使う。

### 要件4: 読み込む
*   **見分け**：`js/common/core/SoundFileRules.js` の `resolveSoundFileKind(fileName)` → `'chip' | 'mp3' | 'wav' | null`（大文字と小文字を区別しない。`.json` だけの名前・拡張子の前が空の名前は `null`）。2つ以上のエディタで使う（サウンドの読み込みと、ほかのモードで音を落としたときの案内）ので `common/`。
*   **読む順と除き方**：`js/sound/edit/SoundImportRules.js` の `planSoundImport({ files, folders, getFileName })`。名前順は `CanvasTreeRules.compareNodeNames`、同じ名前かは `SoundListRules.toSoundNameKey`、見分けは `resolveSoundFileKind` を使う。
    1.  バラのファイルを名前順（同じ名前は渡された順）。音でなければ `soundNotAudio`。
    2.  落としたフォルダを名前順に。1つのフォルダの中は、上の段から（幅優先）、同じ段ではフォルダの名前順、フォルダの中は名前順。音でない物は黙って飛ばす。
    3.  `toSoundNameKey` が同じ物は、最初の1つだけを残し、ほかは `soundDuplicates`（`効果音/武器/shot.wav` の形）。
    4.  中身を最後まで読めなかったフォルダは `soundUnreadable`（末尾 `/`）、音が1つも無かった（最後まで読めた）落としたフォルダは `soundlessFolders`。
*   **手順**：`js/sound/edit/SoundImporter.js`。`importDrop(captured)` と `importFiles(files)` は同じ手順を通る。
    1.  `SoundLibrary.canImport()` が偽なら、何も読まずに終える（受理の判定は `SoundLibrary` が持ち、`SoundImporter` は `loading`・`busy` を自分で見ない）。真なら、`await` を挟まずに `canvasFileOperations.runExclusiveTask` で処理中を借りる（受理されなければ、同じく何も読まずに終える）。この間、モードとプロジェクトの切り替え・ほかのファイル操作・もう一度のドロップは断られる。
    2.  フォルダを読む（`readDroppedFolder`）→ `planSoundImport`。数の確認は出さない。
    3.  1件ずつ、中身を読み切って（`js/sound/io/SoundFileReader.js`。`chip` は文字列、ほかは `ArrayBuffer` から作り直した `Blob`）→ `SoundLibrary.putSound`。1件ずつなので、数MBの物が何本あっても一度に全部をメモリに持たない。空・読み取れない物は `soundUnreadable`、保存できない物は `soundSaveFailed` に入れて次へ進む。JSON の誤りは見ない。`putSound` が返した `id`（`failed` 以外）を集めて `finishImport` の `importedIds` に渡し、`result` の並びを `countReplacedSounds` に渡して `replacedCount` を得る。
    4.  `SoundLibrary.finishImport` で選択と知らせを決める。処理中を返してから、報告が空でなければ小窓を出す。
    *   `runExclusiveTask` に渡す関数は reject しないようにする（1件ごとに例外を受け、外側でも受ける）。
*   **知らせ**：「5件を読み込みました（うち差し替え 2件）」（差し替えが0なら括弧を出さない。0件のときは出さず、小窓だけ）。次の操作（読み込み・削除・プロジェクトの切り替え）で消える。
*   **小窓**：今の `DropReportDialog` の `REPORT_SECTIONS` に区分を足す（`soundNotAudio`・`soundDuplicates`・`soundUnreadable`・`soundSaveFailed`・`soundlessFolders`）。見出しの文はこの表だけに置く。
*   **ファイルの選択**：`accept=".json,.mp3,.wav,application/json,audio/*"`。見分けは `SoundFileRules` で行う。
*   **帯**：`FileDropBand` の `BAND_TEXTS` に「離すと音を読み込む」「音のファイル（.chip.json・.mp3・.wav）とフォルダを読み込みます」。

### 要件5: ほかのモード・ほかの種類のファイル
*   **ドロップの動作を値で渡す**：`FileDropRules.resolveFileDropMode(shiftKey, editorMode)` が、モードごとに `'open' | 'import' | 'character' | 'sound'`、知らないモードは `null` を返す。`FileDropWiring` は `getEditorMode` の照会を受け、`onDrop(captured, dropMode)` を呼ぶ。`null` は受け付けない（帯も出さない）ので、「キャラクターエディタでなければベクターエディタ」の判定が残らない。
*   **行き先**：`main.js` の `onDrop` が、`'sound'` なら `soundEditor.importDrop(captured)`、ほかは今の `canvasFileOperations.importDrop`。音の読み込みは `CanvasDropImporter` を通らない。
*   **下流の真偽**：`CanvasFileOperations.importDrop`・`CanvasDropImporter.run`・`CanvasDropRules.planDropImport` の `isCharacterMode` は、実際には「画像を下絵にしない」だけに使っているので、`skipsImages` に名前と意味を直す。値を決めるのは `main.js`（`dropMode === 'character'`）。動きは変わらない。
*   **ほかのモードの音**：`planDropImport` に注入の `isSoundFileName` を足し、バラのファイルの見分けの順を「画像 → 音 → 開ける名前 → それ以外」にする。音は新しい区分 `soundFiles`「読まなかった音のファイル（「サウンド」のモードで読み込めます）」へ。`Shift` によらない。フォルダの中は今のまま（`.js` 以外を黙って飛ばす）。
*   サウンドのモードで音でないバラのファイルは `soundNotAudio`「音のファイルではないため読まなかったファイル」へ。

### 要件6: 選ぶ・詳細を見る
*   選択の持ち主は `SoundLibrary`（保存しない。モードの切り替えでは残り、プロジェクトの切り替えで外れ、起動時は `null`）。
*   キー：表に `moveSoundSelection`（`ArrowUp` は `-1`、`ArrowDown` は `1`。押しっぱなしで続く。サウンドだけ）を足し、`cancel`・`deleteSelection` をサウンドでも働かせる。`cancel` は、開いているメニューを `Esc` で閉じるのに表のエントリが要るため（コールバックは常に `false`）。
*   行の送りは、選択が変わったときに `scrollIntoView({ block: 'nearest' })`。
*   覚え書き：`js/sound/edit/SoundMemoRules.js` の `extractSoundMemo(text)`（JSON として読めない・一番外側が普通のオブジェクトでない・`memo` が文字列でなければ `null`）。覚え書き以外の値は見ない（音のデータの検査を書き直さない）。
*   `js/sound/edit/SoundDetail.js`：選んでいる音の識別子と `revision` が変わったとき、`chip` なら `readContent` で中身を読んで覚え書きを求める。読み終えたときに選択か `revision` が変わっていれば捨てる。
*   `js/sound/palette/SoundDetailView.js`（DOMだけ）：ファイル名・種類・覚え書き（`textContent`、`white-space: pre-wrap`）と、音が1つも無いときの案内。

### 要件7: 消す
*   行の🗑・キー・メニューは、どれも `SoundLibrary.requestDelete(id, confirmDelete)` を通る。受理（読み込み中・処理中でなく、`id` が今の一覧にある）は `SoundLibrary` が決め、受理できない間は `confirmDelete` を呼ばない（確認を出さない）。`SoundEditorSetup` は `confirmDelete` に `SoundPalette.confirmDelete(name)` を渡すだけで、判定を書かない。確認の文：「音「shot.wav」を一覧から削除しますか？元のファイルは消えません。この操作は取り消せません。」
*   確認で「はい」なら、受理から `await` を挟まずに `runExclusiveTask` を借り、その中で消す。保存先から消えてから一覧と選択を直す。失敗したら一覧に残して知らせる。

### 要件8: 保存
*   **`js/sound/edit/SoundLibrary.js`**：一覧・選択・知らせ・保存の手順の持ち主。`CharacterLibrary` から写すのは、プロジェクトへの追いつき・プロジェクトの削除・全消去の3つの約束だけ。遅れて書く自動保存・書き直しの控え・印・開く手順は持たない。
    *   `start()`（reject しない。必ず `loading` を終える）／`handleFileStateChange(state)`（`canvasFileOperations.getState()` を受ける。`projects`・`project`・`loading`・`busy`・`canManage` を控える。`canManage` はキャンバスの一覧の読み込みが終わってから、`CharacterLibrary` と同じ読み方をして受理に使う）／`getState()`／`onChange(listener)`
    *   `select(id)`・`moveSelection(direction)`／`canImport()` → 読み込みを受理できるか（読み込み中・処理中でなければ真。保存先を開けないとき・`canManage` が偽のときも真で、読み込みは1件ごとに保存できない物になる）／`putSound({ name, kind, content })` → `{ result: 'added' | 'replaced' | 'failed', id: string | null }`（`failed` のとき `id` は `null`）／`finishImport({ importedIds, replacedCount })`／`requestDelete(id, confirmDelete)` → 消したか／`switchProject(id)` → 切り替えたか／`readContent(id)`
    *   `countProjectSounds(projectId)`（読み込み中・処理中は `null`）／`deleteNodeWithSounds(nodeId, deleteNode)`／`beginErase()`・`failErase()`
    *   `getState()`：`{ loading, busy, canSwitchProject, projects, project, sounds, selectedId, selectedSound, issue, notice }`。`selectedSound` は `{ id, name, kind, revision }`。
    *   `notice` は1つだけ持つ：読み込みの結果、削除の失敗、プロジェクトの削除で音の記録を消せなかったこと、保存データの消去の失敗（`{ kind: 'savedDataEraseFailed' }`）。どれも次の操作（読み込み・削除・プロジェクトの切り替え）と `beginErase` で消える。文は `SoundPalette` の `NOTICE_MESSAGES` だけに置く。
    *   操作の受理の判定（選ぶ・切り替える・消す・読み込む）はこのクラスが持つ。読み込むは `canImport()` で答え、`SoundImporter` が始める前に1回だけ聞く。`putSound`・`finishImport` は、`SoundImporter` が処理中を借りている間に呼ばれるので、`busy` では断らない。`SoundEditorSetup` は生成・注入・つなぎだけを行い、判定・計算を書かない（`CharacterEditorSetup` と同じ）。
*   **保存先を開けないとき**：`issue: 'unavailable'` で一覧は空。読み込みは全部 `soundSaveFailed`。`loading` は終わるので、ほかの2つのモードの切り替え・操作は止まらない。`canManage` が偽（キャンバスの保存先が使えず、プロジェクトの識別子がその場限り）のときも、読み込みは保存できない物として扱う。
*   **プロジェクトの削除**：`main.js` で入れ子にする。`characterLibrary.deleteNodeWithCharacters(id, (nodeId) => soundLibrary.deleteNodeWithSounds(nodeId, deleteNode))`。`deleteNodeWithSounds` は、プロジェクトでなければ `deleteNode` をそのまま呼ぶ。プロジェクトなら、消す音を先に求めて一覧から隠し、`deleteNode` が成功したときだけ音の記録を消す。`deleteNode` が偽なら元に戻す。音の記録を消せなかったら、一覧に戻して知らせる（失わない側に倒す）。
*   **すべて消す**：`SavedDataEraser` に `soundLibrary`・`soundStorage` を足す。受理に音の `loading`・`busy`、`beginErase` はキャラクターの後、`clearAll` は同じ同期区間、`#recover` にも足す（`failErase` の順はキャンバス → キャラクター → 音）。`beginErase` は断らず、処理中にし、選択と知らせを外して通知する。
*   **すべて消すのに失敗したとき**：`SoundLibrary.failErase()` は、消去中でなければ何もしない。消去中なら処理中を解き、`issue` を `'unavailable'`、知らせを `{ kind: 'savedDataEraseFailed' }` にして通知する。`SoundPalette` は知らせの欄に「保存データを消去できませんでした。」と出す。`main.js` の `reportFailure`（`canvasFileOperations.reportSavedDataEraseFailed`）の知らせはキャンバスの一覧のパネルに出て、サウンドのモードでは見えないため、これとは別に要る（`reportFailure` は変えない）。
*   **文**：全消去の確認の文とメニューの説明の「キャラクター」の後に「音」を足し、確認の文に「音はzipに入りません（元のファイルを残しておいてください）」を足す。プロジェクトの削除の確認は、キャラクターと音の数を並べる（例：「キャラクター 2件・音 5件も消えます。」。0件の物は出さない）。

### 要件9: 足す手順の JSDoc
タスク1〜3・10〜12では、直した所の行だけをその場で今の形に直す（古い説明を残さない）。全体の見直しはタスク13で行い、次の「要らない場合」を書く：6は遅れて書く保存が無いエディタ、5のzipと8は書き出し・「開く」が無いエディタ、3のツール・入力の部品はキャンバスを持たないエディタ。

### 要件10: 自動テスト
各タスクに書いた。保存先・`File`・DOM は偽物をテストファイルの中に書く。テストのためだけの `export`・公開は足さない。IndexedDB と実際の見た目は `node --test` で確かめられず、発注者のテストプレイで確かめる。

### 次の作業のために残す形
音の識別子 `id`、中身が新しくなったことが分かる `revision`、中身の口 `SoundLibrary.readContent(id)`（`{ id, revision, kind, content }`。`chip` は文字列、ほかは `Blob`）、変化の通知 `SoundLibrary.onChange`（差し替え・削除・プロジェクトの切り替え・全消去で `selectedSound` か `sounds` が変わる）と `EditorModeState.onChange`（モードの切り替え）。鳴らすための物は作らない。

### 大きいファイルに足す行と理由
*   `js/common/edit/CanvasLibrary.js`：変えない。
*   `js/common/edit/CanvasFileOperations.js`：`isCharacterMode` → `skipsImages` の置き換えだけ（JSDoc を含めて4行ほど。行は増えない）。
*   `js/vector/VectorEditorSetup.js`：`countProjectSounds` の受け渡しだけ（2つの typedef・2つの分割代入・`connectCanvasFiles` からの受け渡し・`CanvasPalette` への注入の、計6行ほど）。音の数は `main.js` しか知らないため。
*   `js/vector/palette/CanvasPalette.js`：コールバック `countProjectSounds`（typedef・検査の3か所）、`#requestDelete` の数の照会と文（5行ほど）、全消去の文1行。確認の文の持ち主がこのファイルのため。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/sound/`（新規。サウンドだけが使うもの）、`./js/common/core/`・`./js/common/palette/`・`./js/common/wiring/`・`./js/common/edit/`、`./js/vector/`（受け渡しと文だけ）、`./index.html`、`./test/`
*   **新しく作る論理クラス・関数**:
    *   `js/common/palette/EditorModeMenu.js`（モードの一覧のDOM）
    *   `js/common/core/SoundFileRules.js`（音のファイルの見分け）
    *   `js/sound/SoundEditorSetup.js`（組み立て）
    *   `js/sound/core/SoundMenuItemRules.js`（メニューの定義と押せるかの規則）
    *   `js/sound/edit/SoundListRules.js`・`SoundImportRules.js`・`SoundMemoRules.js`（規則）
    *   `js/sound/edit/SoundLibrary.js`（一覧・選択・保存の手順）・`SoundImporter.js`（読み込みの手順）・`SoundDetail.js`（選んだ音の覚え書き）
    *   `js/sound/io/SoundStorage.js`（IndexedDB）・`SoundFileReader.js`（`File` の中身を読み切る）
    *   `js/sound/palette/SoundPalette.js`（右のパネル）・`SoundDetailView.js`（中央）
*   **変える論理クラス**: `EditorModeRules`・`EditorModeState`・`EditorModeWiring`・`KeyboardShortcuts`・`FileDropRules`・`FileDropWiring`・`FileDropBand`・`DropReportDialog`・`CanvasDropRules`・`CanvasDropImporter`・`CanvasFileOperations`・`SavedDataEraser`・`MenuItemRules`・`CanvasPalette`・`VectorEditorSetup`・`main.js`

### 参照する責務
*   **層**：本線は `main.js → 各エディタの組み立て → edit/ → io/ → core/ → shapes/` の一方向。`palette/` は何も import しない（DOMだけ。値とコールバックは注入）。`wiring/` は配線だけで判定を持たない。`edit/` は `io/` の実体を注入で受け、DOMに触れない。
*   **`js/common/`**：2つ以上のエディタが実際に使うものだけを置く。どのエディタも import しない（型参照も）。各エディタは、自分の中と `js/common/` だけを使い、ほかのエディタを import しない。
*   **今のモード** → `EditorModeState` だけ。**画面の出し分けのきっかけとページのタイトル** → `EditorModeWiring` だけ。**どの要素がどのモードの物か** → `index.html` の `data-mode-only`・`data-mode-only-keep-size` だけ（JSは要素を1つずつ隠さない）。**切り替えの受理の規則** → `canSwitchEditorMode` だけ。
*   **画面の配置の値・配色** → `index.html` のカスタムプロパティだけ。
*   **キーと操作の対応** → `KeyboardShortcuts` の `SHORTCUT_BINDINGS` だけ。同じモードの中で、同じキーに一致するエントリを2件作らない。そのモードで働くエントリの action と `isDragging`・`isCancelableDrag` は全部注入が要る。
*   **メニューの項目** → 共通は `MENU_DEFINITIONS`、エディタごとの並びはそのエディタの `core/`。
*   **ドロップの受け口** → `FileDropWiring` だけ。**落とした物の見分けと読む順**（開く・インポート・下絵）→ `CanvasDropRules` だけ。
*   **ファイル操作の処理中** → `CanvasFileOperations` の処理中だけ。ほかの所は `runExclusiveTask(task)`（`{ accepted, value }`。`task` は reject しない）で借りる。
*   **プロジェクトの一覧・開いているプロジェクト** → `CanvasLibrary` だけ。`canvasFileOperations.getState()` は、その状態に処理中と知らせを合わせた物で、`canvasFileOperations.onChange` は `CanvasLibrary` の変化も中継する。
*   **名前の並び** → `CanvasTreeRules.compareNodeNames`（数字は数として比べ、大文字と小文字を区別しない）。
*   **保存データをすべて消す手順** → `SavedDataEraser` だけ。受理 → 確認 → 各 `beginErase` → 各 `clearAll` を、確認の後は `await` を挟まずに行う。
*   **データベース** → 保存先ごとに別。手本は `CharacterStorage`（`open`・トランザクションの `complete` で解決・`abort` で reject・`versionchange` で閉じる・`clearAll` と同時に以後の書き込みを断る）。
*   **コメント**：先頭に3行以内の責務定義、すべてのクラス・関数・型に JSDoc。REQ・RES・Phase の番号をソースに書かない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章のフォルダの図に `js/sound/`（サウンドだけが使うもの。直下の `SoundEditorSetup.js` は組み立て。`shapes/`・`wiring/` は無い）と、役割のフォルダの図の見出しに `js/sound/` を足す。本線の文の「各エディタの組み立て」に `SoundEditorSetup` を足す。
*   1章の役割のフォルダの図の `io/` の行：保存先の列挙に、音の記録（軽い値と中身）を足す。ファイルの読み書きの列挙に、音のファイルの中身の読み切りを足す（`SoundStorage`・`SoundFileReader`）。
*   1章の役割のフォルダの図の `edit/` の行：注入の実体を与える組み立てのファイルの列挙に `SoundEditorSetup` を足す。
*   1章「表で照らせない、判断の要る向き」：
    *   役割のフォルダの間の決まりが当たる範囲（`common/`・`vector/`・`character/`、`js/vector/`・`js/character/` から `js/common/` へまたぐ向き）に、`sound/`・`js/sound/` を足す。
    *   「`edit/` 内の import は、…する形だけ」の列挙に、次を足す（この列挙は `import-rules` の表の外なので、各タスクでは足さず、最終タスクのタスク14で、実際の import と照らして足す）：音の一覧の規則 `SoundListRules` が木の規則 `CanvasTreeRules` を、音の一覧の管理 `SoundLibrary` が `SoundListRules` を、音を読む順の規則 `SoundImportRules` が `SoundListRules`・`CanvasTreeRules` を、読み込みの手順 `SoundImporter` が `SoundImportRules` を、選んだ音の詳細 `SoundDetail` が覚え書きの規則 `SoundMemoRules` を import する形。
*   1章の `import-rules` の表：タスク4・5・8・9で足した行を確かめる（足す行は各タスク）。
*   2章「今のモード」の行：きっかけを `body` の `data-editor-mode` に、「どちらのモードの物か」を「どのモードの物か」に直す。
*   2章に足す行の案：
    *   音の一覧・選んでいる音・知らせ（読み込みの結果・削除と消去の失敗）の状態と、操作の受理・保存の手順 → `js/sound/edit/SoundLibrary.js` だけ（属するプロジェクトのみなし・並び・同じ名前の比べ方・選択の移り方は `js/sound/edit/SoundListRules.js`）
    *   音の保存の形（データベース・軽い値と中身のストアの分け方） → `js/sound/io/SoundStorage.js` だけ
    *   音のファイルの見分け（名前から種類） → `js/common/core/SoundFileRules.js` だけ
    *   落とした・選んだ音のファイルを読む順と、同じ名前の除き方 → `js/sound/edit/SoundImportRules.js` だけ
*   2章「再描画・UI同期のきっかけ」に、サウンドの側は `js/sound/SoundEditorSetup.js` だけ、を足す。
*   2章「ファイル操作の処理中」の行に、音の読み込み・削除も `runExclusiveTask` で同じ処理中を使うことを足す。
*   2章「落とした物の見分けと読む順」の行を、キャンバス・キャラクターの側の話と分かるように直し、ほかのモードの音の区分を足す。
*   3章「テストを置かないもの」に `js/sound/SoundEditorSetup.js`・`js/sound/io/SoundStorage.js` を足す。
*   3章「自動テスト」の「`globalThis`・`window`」の行：代入してよい例外の列挙と件数（今は6ファイル）に、`globalThis` に仮の値（`document` など）を置く新しいテストを足す。候補は `test/common/palette/EditorModeMenu.test.js`（タスク2）・`test/sound/palette/SoundPalette.test.js`・`test/sound/palette/SoundDetailView.test.js`（タスク8）で、実際に置いたファイルだけを足し、件数もそれに合わせる。
*   2章に足す行の案（タスク2）：モードの一覧の中身と、開いている間のキーの扱いの判定 → `js/common/core/EditorModeRules.js` だけ（`listEditorModeItems`・`resolveModeMenuKey`）。一覧のDOMと開閉 → `js/common/palette/EditorModeMenu.js`。
*   3章「`globalThis`・`window`」の行（タスク2）：`test/common/palette/EditorModeMenu.test.js` を置いた（例外に足す）。
*   2章「落とした物の見分けと読む順」の行（タスク3）：ドロップの動作（モードと `Shift` から決まる値。知らないモードは受け付けない）の持ち主が `js/common/core/FileDropRules.js` であることは、上の行の直しと合わせて確かめる。
*   3章「`globalThis`・`window`」の行（タスク8）：例外に足すのは `test/sound/palette/SoundPalette.test.js` だけ（`SoundDetailView.test.js` は置いていない）。
*   （各タスクで影響が判明したら、ここへ追記する）

## 3. タスクリスト
各タスクの共通の作業（全タスクに含む）：
*   コード修正の後、変えた・作ったファイルの JSDoc（責務定義・引数・戻り値・型）の記載漏れが無いことを確かめる。
*   本RESの「4. 詳細作業内容」の自分の欄を書き、チェックを付ける。
*   開発資料に影響が出たら、資料本体は直さず（`import-rules` の表の、そのタスクに書いた行だけは例外）、「開発資料の更新予定」に追記する。
*   終わりに `node --test` が全件合格し、`node tools/check-rules.js` が終了コード0であることを確かめる。

*   [x] タスク1: 画面の出し分けをモードの値で行う形に直す
    *   **監査** : あり（2つのモードの全部の要素の出し分けに関わるため）
    *   **対象ファイル** :
        *   `./index.html` : 更新
        *   `./js/common/wiring/EditorModeWiring.js` : 更新
        *   `./js/common/core/EditorModeRules.js` : 更新（足す手順の JSDoc の該当する行だけ）
        *   `./js/main.js` : 更新（コメントだけ）
    *   **作業内容** :
        *   `body` に初期値 `data-editor-mode="vector"` を書く。CSS の塊「モードごとの出し分け」の2つのルールを、要件1の形に替える。直前のコメントを、値を空白区切りで複数書けること・属性を付けない物は全部のモードで出ること・モードを足すときは各ルールにセレクタを1つ足すことに直す。`<body>` の直後の HTML のコメント（「body のクラス is-character-mode で出し分ける」）も属性の話に直す。
        *   `#ruler-corner` に `data-mode-only-keep-size="vector character"`、`#canvas-loading-cover`・`#view-toggle-group`・`#unit-snap-group` に `data-mode-only="vector character"` を付ける。
        *   `EditorModeWiring`：`CHARACTER_MODE_CLASS` を消し、`#sync` で `document.body.dataset.editorMode = mode` を書く。先頭の責務定義の「`body`のクラス`is-character-mode`」も直す。`is-character-mode` を参照する所がリポジトリの `js/`・`test/`・`index.html` に残っていないことを検索で確かめる。
        *   `js/main.js` のコメントのうち、モードを `body` のクラスで出すと述べた所を、属性 `data-editor-mode` の話に直す：`editorModeStorage` の生成の直前の「画面へ出す（bodyのクラス・…）」と、`EditorModeWiring` の生成の直前の「（ボタン・bodyのクラス・document.title）」「（bodyのクラスが付く）」「クラスの有無で…」。`toggleFloatWindows` のコメントの「bodyのクラス」は `float-windows-hidden` のことなので変えない。コードは変えない。
        *   **要素の一覧で確かめる**：変える前と後で、下の表の要素が、2つのモードで表のとおり（出る＝○、`display: none`＝消、`visibility: hidden`＝隠）になることを、属性の値と CSS のセレクタを1行ずつ照らして確かめ、結果を詳細作業内容に書く。`index.html` を `data-mode-only` で検索し、表に無い要素が無いことも確かめる。

            | 要素 | 属性（変えた後） | ベクター | キャラクター |
            | --- | --- | --- | --- |
            | `#editor-canvas`・`#ruler-horizontal`・`#ruler-vertical`・`#left-toolbar`・`#side-panel-column`・`#window-dev-panel` | keep-size `vector`（今のまま） | ○ | 隠 |
            | `#character-canvas`・`#character-ruler-horizontal`・`#character-ruler-vertical`・`#character-toolbar`・`#character-side-panel-column` | keep-size `character`（今のまま） | 隠 | ○ |
            | `#menu-bar`・2行目のオプションバーの `.toolbar-row`・1つ目の `.status-bar-left`・`#view-outline-toggle`・`#view-underlay-toggle`・`#view-fit` のある `.status-bar-group` | only `vector`（今のまま） | ○ | 消 |
            | `#character-empty-notice`・`#character-menu-bar`・`#character-option-row`・2つ目の `.status-bar-left`・`#character-view-fit` のある `.status-bar-group` | only `character`（今のまま） | 消 | ○ |
            | `#ruler-corner` | keep-size `vector character`（新しく付ける） | ○ | ○ |
            | `#canvas-loading-cover`・`#view-toggle-group`・`#unit-snap-group` | only `vector character`（新しく付ける） | ○ | ○ |
            | `header#toolbar`・`#editor-mode-switch`・`footer#status-bar`・各 `<dialog>`・`#file-drop-band` | 無し（今のまま） | ○ | ○ |

            （`hidden` 属性・`Tab` で隠れる決まりは、今のままそれぞれに重なる）
*   [x] タスク2: モードの規則を並びで持つ形に直し、モードのボタンを一覧にする
    *   **監査** : あり（新しい部品・受理の規則の形の変更）
    *   **対象ファイル** :
        *   `./js/common/core/EditorModeRules.js` : 更新
        *   `./js/common/core/EditorModeState.js` : 更新
        *   `./js/common/palette/EditorModeMenu.js` : 新規
        *   `./js/common/wiring/EditorModeWiring.js` : 更新
        *   `./js/main.js` : 更新（`canSwitch` に渡す値の形だけ）
        *   `./index.html` : 更新（一覧・覆いの要素と CSS）
        *   `./test/common/core/EditorModeRules.test.js`・`./test/common/core/EditorModeState.test.js` : 更新
        *   `./test/common/palette/EditorModeMenu.test.js` : 新規（今ある `palette/` のテストと同じ、偽の要素で確かめられる範囲だけ）
    *   **作業内容** :
        *   `EditorModeRules`：表示名の表（本ファイルの中だけ）、`isEditorMode`・`getEditorModeLabel`・`resolveStoredEditorMode` を表と値の並びから求める形に。`listEditorModeItems(currentMode)`（`{ mode, name, isCurrent }` の並び。`EDITOR_MODE` の順）・`resolveModeMenuKey(event)` を足す。`resolveNextEditorMode` を消す。`canSwitchEditorMode({ states, draggings })` にする。
        *   `resolveNextEditorMode` を消すのに合わせて、`EditorModeRules.js`（2行目）と `EditorModeWiring.js`（3行目）の先頭の責務定義の「次のモード」の語を、一覧の中身（と、一覧を開いている間のキーの判定）の話に直す（責務定義は3行以内のまま）。`EditorModeWiring` のクラスと `#handleClick` の JSDoc、`EditorModeRules.test.js` の先頭の責務定義にある同じ語も直し、`js/`・`test/` を「次のモード」「`resolveNextEditorMode`」で検索して残っていないことを確かめる。
        *   `EditorModeState` のコンストラクタを `isEditorMode` で判定する形に直す。
        *   `EditorModeMenu`：`render({ label, items })`・`open()`・`close()`・`isOpen()`。`onSelect(mode)`・`resolveKey` を注入で受ける。要素が欠けていれば `console.warn` して何もしない。
        *   `EditorModeWiring`：`#handleClick` を `blur()` → 開閉に替え、選ばれたら閉じて `switchTo(mode)`。`#sync` で `render` を呼ぶ。`switchTo` の手順・`leaveHandlers`・`titleSources` の検査は変えない。
        *   この時点で一覧に並ぶのは2つ（サウンドはまだ出ない）。
        *   テスト：表示名・一覧の中身と順・知らない値・受理（並びのどれか1つだけ真でも偽になる。空の並び・欠けた状態）・キーの判定（`Esc`・IME の変換中の `Esc` は閉じない・`Alt`・`F5`・`Ctrl`＋`R`・`Ctrl`＋`V`・`Tab`・文字）。`EditorModeMenu.test.js` で `globalThis` に仮の値を置いたかを、詳細作業内容に書く。
*   [x] タスク3: ドロップとキーの表を、モードの値で決まる形に直す
    *   **監査** : あり（ファイルをまたぐ受け渡しの変更）
    *   **対象ファイル** :
        *   `./js/common/core/FileDropRules.js`・`./js/common/wiring/FileDropWiring.js`・`./js/common/edit/CanvasFileOperations.js`・`./js/common/edit/CanvasDropImporter.js`・`./js/common/edit/CanvasDropRules.js`・`./js/common/core/KeyboardShortcuts.js`・`./js/main.js` : 更新
        *   `./js/common/core/EditorModeRules.js` : 更新（足す手順の JSDoc の該当する行だけ）
        *   `./test/common/core/FileDropRules.test.js`・`./test/common/edit/CanvasDropRules.test.js`・`./test/common/edit/CanvasDropImporter.character.test.js`・`./test/common/edit/CanvasFileOperations.drop.test.js` : 更新
    *   **作業内容** :
        *   要件5の「ドロップの動作を値で渡す」「下流の真偽」のとおりに直す。この時点の動作は `'open'`・`'import'`・`'character'` と、知らないモードの `null`。
        *   `FileDropWiring` は `null` のとき帯を出さず、落とされても `onDrop` を呼ばない（`preventDefault` は今のまま行う）。
        *   `js/main.js` のコメントのうち `isCharacterMode` の照会・受け渡しを述べた所（`editorModeStorage` の生成の直前と、`FileDropWiring` の生成の直前）を、直した後の形に合わせる。
        *   `KeyboardShortcuts` の `BOTH_MODES` を `CANVAS_EDITOR_MODES` にし、JSDoc を「キャンバスを持つエディタのモード」に直す。エントリの働くモードは変えない。
        *   テスト：今までの期待値を、引数の形だけ直して全部残す。知らないモードが `null` になることを足す。
*   [x] タスク4: 音の規則（見分け・一覧・読む順・覚え書き）を作る
    *   **監査** : あり（差し替え・除き方の判定で、音を失わないことに関わるため）
    *   **対象ファイル** :
        *   `./js/common/core/SoundFileRules.js`・`./js/sound/edit/SoundListRules.js`・`./js/sound/edit/SoundImportRules.js`・`./js/sound/edit/SoundMemoRules.js` : 新規
        *   `./test/common/core/SoundFileRules.test.js`・`./test/sound/edit/SoundListRules.test.js`・`./test/sound/edit/SoundImportRules.test.js`・`./test/sound/edit/SoundMemoRules.test.js` : 新規
        *   `./PROJECT_ARCHITECTURE.md` : 更新（`import-rules` の表に次の2行だけ）
            ```text
            js/sound/edit/         -> js/sound/edit/ js/common/edit/
            js/sound/edit/         -> js/common/core/    出元だけ: SoundImportRules  先だけ: SoundFileRules
            ```
    *   **作業内容** :
        *   要件3・4・6の関数を作る。型 `SoundSummary`（`{ id, projectId, name, kind, revision }`）は `SoundListRules`、`SoundImportReport`（5つの区分）と `createEmptySoundImportReport`・`isSoundImportReportEmpty`・知らせの数の決め方は `SoundImportRules` に置く。
        *   読み終えたフォルダの型（`{ name, folders, files: [{ name, file }], incomplete }`。`file` は `null` のことがある）は `SoundImportRules` に typedef として書き、`js/common/io/DroppedItemReader.js` の `DroppedFolder` と同じ形の二重定義であること（そろえること）を JSDoc に書く。`import('…/DroppedItemReader.js')` の型参照は書かない（`js/sound/edit/` から `js/common/io/` への向きは表に無く、型参照でも `node tools/check-rules.js` で落ちるため。表の行は足さない）。
        *   テスト：見分け（大文字の拡張子・`.json` だけ・`.chip.json`・拡張子の無い名前・拡張子だけの名前・文字列でない値）、並び、みなし、同じ名前（大文字と小文字・先頭の `_` の違いは別の名前）、選択の移り方の全部（空の一覧・1件・端・選んだ物が一覧に無い）、読む順（バラ → フォルダ、上の段から、同じ入力なら渡す順を変えても同じ結果）、同名の除き方（バラとフォルダ・別々のフォルダ）、音の無いフォルダ・最後まで読めなかったフォルダ、覚え書き（改行・文字列でない `memo`・配列・壊れた JSON・空）。
*   [x] タスク5: 音の保存先と、ファイルの中身を読み切る部品を作る
    *   **監査** : あり（新しい保存の形）
    *   **対象ファイル** :
        *   `./js/sound/io/SoundStorage.js`・`./js/sound/io/SoundFileReader.js` : 新規
        *   `./test/sound/io/SoundFileReader.test.js` : 新規
        *   `./PROJECT_ARCHITECTURE.md` : 更新（`import-rules` の表に次の1行だけ）
            ```text
            js/sound/io/           -> なし
            ```
    *   **作業内容** :
        *   `SoundStorage`：「音の保存の形」のとおり。`open()`・`getAllSummaries()`・`putSound(summary, content)`・`getSoundWithContent(id)`・`deleteSounds(ids)`・`clearAll()`。形とトランザクションの扱いは `CharacterStorage` にそろえる。保存する値の型は本ファイルに書き、`SoundListRules` の `SoundSummary` と二重定義であること（そろえること）を両方の JSDoc に書く。データベースを分ける理由・2つのストアに分ける理由・全件の中身を読む口を作らないことを JSDoc に書く。
        *   `SoundFileReader`：`readSoundContent(file, kind)` → `{ status: 'ok', content } | { status: 'empty' } | { status: 'failed' }`（reject しない）。
        *   テスト：`SoundFileReader`（空・読み取りの失敗・`Blob` の種類と中身・日本語の文字列・元の `File` に頼らない写しであること）。`SoundStorage` は IndexedDB に依存するのでテストを置かず、`SoundLibrary` のテストで偽の保存先を使う。
*   [x] タスク6: 音の一覧の持ち主 `SoundLibrary` を作る
    *   **監査** : あり（状態と保存の手順）
    *   **対象ファイル** :
        *   `./js/sound/edit/SoundLibrary.js` : 新規
        *   `./test/sound/edit/SoundLibrary.test.js`・`./test/sound/edit/SoundLibrary.erase.test.js`（プロジェクトの削除・全消去） : 新規
    *   **作業内容** :
        *   要件7・8のとおりに作る。依存は `storage`・`runExclusiveTask`・`switchProject`・識別子を作る関数の既定値。`storage` の型は本ファイルに使う口の形で書く（`js/sound/edit/` から `js/sound/io/` への型参照も表に無いため）。判定は `SoundListRules` を呼ぶだけにする。
        *   `putSound` は、書く時点の一覧で同じ名前を探し、あれば同じ識別子・`revision + 1`・新しい名前・開いているプロジェクトの `projectId` で書く。書けてから一覧を直す。戻り値は `{ result, id }`（要件8）。
        *   `handleFileStateChange` では `loading` も控え、`getState().loading` と受理に合わせる。
        *   プロジェクトの切り替えは、`project` の識別子が前の（`null` でない）値と変わったときだけ選択を外す。途中の `null` では外さない。
        *   テスト（偽の保存先）：起動（成功・開けない・読めない）、追加、差し替え（識別子が同じ・`revision` が増える・名前が新しくなる）、**差し替えの失敗で前の軽い値と中身が残る**、削除と選択、削除の失敗、`requestDelete` の受理できない間・一覧に無い `id` では確認を呼ばないことと、確認で「いいえ」なら何も消さないこと、読み込み後の選択、プロジェクトの切り替え（追いつきと、`switchProject` の受理・`canSwitchProject` が同じ答えになること・注入の `switchProject` の偽と例外で一覧と選択が変わらないこと）、処理中・読み込み中の受理、`canImport`（読み込み中・処理中・消去中は偽、ほかは真。保存先を開けないとき・`canManage` が偽のときも真）と、処理中でも `putSound`・`finishImport` が働くこと、みなし、プロジェクトの削除（成功・`deleteNode` が偽・記録の削除の失敗・フォルダ・数が `null` になる間）、`beginErase`（処理中・選択と知らせが外れる）・`failErase`（処理中が解け、`issue` が `'unavailable'`、知らせが `savedDataEraseFailed` になる。次の操作で知らせが消える。消去中でなければ何もしない）、`readContent` の `revision`、リスナーの例外で残りを止めない。
*   [x] タスク7: 読み込みの手順と、選んだ音の覚え書きを作る
    *   **監査** : あり（読み込み・処理中の貸し借り）
    *   **対象ファイル** :
        *   `./js/sound/edit/SoundImporter.js`・`./js/sound/edit/SoundDetail.js` : 新規
        *   `./js/common/palette/DropReportDialog.js` : 更新（区分の表に5行と、受ける型の説明）
        *   `./js/sound/edit/SoundImportRules.js` : 更新（`SoundImportReport` の JSDoc だけ）
        *   `./test/sound/edit/SoundImporter.test.js`・`./test/sound/edit/SoundDetail.test.js` : 新規
    *   **作業内容** :
        *   要件4・6のとおりに作る。`SoundImporter` の依存は `soundLibrary`・`runExclusiveTask`・`readDroppedFolder`・`readSoundContent`・`getFileName`・`showReport`。読み込みの受理は `soundLibrary.canImport()` に聞くだけにし、判定を書かない。`putSound` の戻り値 `{ result, id }` の `id`（`failed` 以外）を `finishImport` の `importedIds` に、`result` の並びを `countReplacedSounds` に渡す。小窓は処理中を返した後に出す。落とした物・フォルダの型は `SoundImportRules` の typedef を使うか本ファイルに書き、`js/common/io/`・`js/sound/io/` への型参照を書かない（タスク4と同じ理由）。
        *   テスト：順に1件ずつ読んで書くこと（次を読む前に書き終わる）、数と差し替えの数、空・読み取りの失敗・保存の失敗が混ざっても残りを読むこと、`canImport()` が偽なら `runExclusiveTask` を呼ばず何も読まないこと、`runExclusiveTask` に受理されないときも何も読まないこと、保存先が使えないとき全部が `soundSaveFailed`、報告が空なら小窓を出さないこと、途中の例外でも処理中が返ること。`SoundDetail` は、遅れて届いた前の音の中身を捨てること・差し替えで読み直すこと・mp3 で中身を読まないこと。
*   [x] タスク8: サウンドのメニューの規則と、画面の部品・要素を作る（まだ出ない）
    *   **監査** : あり（新しい画面）
    *   **対象ファイル** :
        *   `./js/sound/core/SoundMenuItemRules.js`・`./js/sound/palette/SoundPalette.js`・`./js/sound/palette/SoundDetailView.js` : 新規
        *   `./index.html` : 更新（右の列・中央・メニューバーと覆い・空の2行目・CSS。`body.float-windows-hidden .side-panel-column` と、プロジェクトの一覧を開いている間の `:has(:is(…))` に音のパネルを足す）
        *   `./test/sound/core/SoundMenuItemRules.test.js`・`./test/sound/palette/SoundPalette.test.js`・`./test/sound/palette/SoundDetailView.test.js` : 新規
        *   `./js/sound/edit/SoundImportRules.js` : 更新（`SoundImportReport` の JSDoc の二重定義の1行を `@typedef` の前に移すだけ）
        *   `./PROJECT_ARCHITECTURE.md` : 更新（`import-rules` の表に次の2行だけ）
            ```text
            js/sound/core/         -> js/common/core/
            js/sound/palette/      -> なし
            ```
    *   **作業内容** :
        *   足す要素は全部 `data-mode-only="sound"`・`data-mode-only-keep-size="sound"` を付ける。`body` の値が `sound` になることはまだ無いので、2つのモードでは出ない（タスク1のルールで隠れる）。出し分けの2つのルールに `sound` のセレクタを足す。
        *   このタスクでは部品を生成しない（どこからも import されない）。生成とつなぎはタスク9。
        *   メニューの押せる／押せない：音を読み込む・保存データをすべて消去するは読み込み中・処理中でないとき、削除は加えて音を選んでいるとき。
        *   `SoundPalette` の知らせの欄は、`NOTICE_MESSAGES` から文を選ぶ：読み込みの結果（要件4）、削除の失敗、プロジェクトの削除で音の記録を消せなかったこと、`savedDataEraseFailed`「保存データを消去できませんでした。」。知らない種類・`null` なら欄を隠す。▾の項目を押せるかは `canSwitchProject` を使う。
        *   テスト：メニューの並び・`command` の名前・押せるかの全部の組み合わせ・ベクターエディタだけの `command` が残っていないこと。UI 部品は偽の要素で確かめられる範囲（行の並び・`title`・種類の札・名前を HTML として解釈しない・🗑と行のクリックの呼び分け・処理中に押せない・`input` の `value` を空にすること・知らせの種類ごとの文〔`savedDataEraseFailed` を含む〕と、知らせが無いときに欄が隠れること）。`globalThis` に仮の値を置いたテストのファイル名を、詳細作業内容に書く。
*   [x] タスク9: サウンドの部品を組み立て、起動する（まだ選べない）
    *   **監査** : あり（ファイルをまたぐ組み立て）
    *   **対象ファイル** :
        *   `./js/sound/SoundEditorSetup.js` : 新規
        *   `./js/main.js` : 更新（`createSoundEditor` の生成と `soundEditor.start()`。`createCharacterEditor` の後、`SavedDataEraser` の前。起動は `characterEditor.start()` の後）
        *   `./PROJECT_ARCHITECTURE.md` : 更新（`import-rules` の表に次の3行だけ）
            ```text
            js/main.js             -> js/sound/          先だけ: SoundEditorSetup
            js/sound/SoundEditorSetup.js -> js/sound/core/ js/sound/edit/ js/sound/io/ js/sound/palette/
            js/sound/SoundEditorSetup.js -> js/common/core/ js/common/edit/ js/common/io/ js/common/wiring/
            ```
    *   **作業内容** :
        *   `SoundEditorSetup` の先頭に、生成・注入・つなぎだけを行うこと（判定・計算を書かない）と、生成の順を書く：保存先 → `SoundLibrary` → `SoundImporter`・`SoundDetail` → 右の列 `SidePanelWiring` → 2つの UI 部品 → `MenuBarWiring` → 購読と1回の同期。`KeyboardShortcuts` はタスク11で足す。
        *   操作の受理は書かない：🗑・メニューの「削除」は `soundLibrary.requestDelete(id, (name) => soundPalette.confirmDelete(name))`、プロジェクトの切り替えは `soundLibrary.switchProject(id)`、読み込みは `soundImporter` の `importDrop(captured)`・`importFiles(files)` を呼ぶだけにする。
        *   `soundLibrary` は `canvasFileOperations.onChange` の1つだけを購読してプロジェクトと処理中に追いつく。
        *   返り値：`soundLibrary`・`soundStorage`・`importDrop(captured)`・`isDragging()`・`start()`。
        *   `cursorSpriteWiring` の `requestCursorRefresh` は変えない（足す手順の2の突き合わせのとおり）。
        *   組み立てのファイルにはテストを置かない（`CharacterEditorSetup` と同じ）。`node --test`・検査の合格と、今までの2つのモードの生成・購読の順が変わっていないことを差分で確かめる。
*   [x] タスク10: プロジェクトの削除と「保存データをすべて消去する」を音につなぐ
    *   **監査** : あり（データを消す手順）
    *   **対象ファイル** :
        *   `./js/common/edit/SavedDataEraser.js`・`./js/vector/palette/CanvasPalette.js`・`./js/vector/VectorEditorSetup.js`・`./js/common/core/MenuItemRules.js`（`eraseSavedData` の `title`）・`./js/main.js` : 更新
        *   `./js/common/core/EditorModeRules.js` : 更新（足す手順の JSDoc の該当する行だけ）
        *   `./test/common/edit/SavedDataEraser.test.js`・`./test/vector/palette/CanvasPalette.test.js` : 更新
    *   **作業内容** :
        *   要件8の「プロジェクトの削除」「すべて消す」「文」のとおりにつなぐ。`SavedDataEraser`・`CanvasPalette`・`VectorEditorSetup` の JSDoc は `js/sound/` の型を参照せず、使う関数の形で書く（`js/common/`・`js/vector/` から `js/sound/` への型参照も禁止のため）。足す行は「大きいファイルに足す行と理由」の範囲に収める。
        *   テスト：消す順（キャンバス → 下絵 → キャラクター → 音 → 設定）、3つの `beginErase` から最初の `clearAll` まで `await` を挟まないこと、音の側だけが読み込み中・処理中なら確認も出さないこと、音の消去の失敗で3つの `failErase` と `reportFailure` を呼ぶこと、`failErase` の1つが例外でもほかを呼ぶこと。確認の文（キャラクターだけ・音だけ・両方・どちらも0・どちらかが `null` なら消させない）と全消去の文。
*   [x] タスク11: サウンドをモードとして選べるようにする
    *   **監査** : あり（3つ目のモードの有効化）
    *   **対象ファイル** :
        *   `./js/common/core/EditorModeRules.js`（`SOUND: 'sound'` と表示名）・`./js/common/core/EditorModeState.js`（`isSound()`）・`./js/common/core/KeyboardShortcuts.js`・`./js/common/core/FileDropRules.js`・`./js/common/palette/FileDropBand.js`・`./js/sound/SoundEditorSetup.js`・`./js/main.js` : 更新
        *   `./js/common/wiring/EditorModeWiring.js` : 更新（`leaveHandlers`・`titleSources` の型の JSDoc だけ）
        *   `./js/common/wiring/FileDropWiring.js` : 更新（JSDoc の動作の値だけ。実装統括の判断で追加）
        *   `./test/common/core/EditorModeRules.test.js`・`./test/common/core/EditorModeState.test.js`・`./test/common/io/EditorModeStorage.test.js`・`./test/common/core/KeyboardShortcuts.keydown.test.js`・`./test/common/core/MenuItemRules.test.js`・`./test/common/core/FileDropRules.test.js` : 更新
    *   **作業内容** :
        *   値・キー・ドロップの動作 `'sound'`・`KeyboardShortcuts`（`mode: SOUND`、`isActive: isSound()`）・`main.js` の `onDrop`／`canSwitch`（音の状態と `isDragging`）／`leaveHandlers`（空の関数）／`titleSources` を、同じタスクで足す。`EDITOR_MODE` の全部の値の分が無いと起動時に `Error` になるため、分けない。
        *   キーは `cancel`・`deleteSelection` の `modes` にサウンドを足し、`moveSoundSelection` の2件を足す。ほかのエントリにはサウンドを足さない。`deleteSelection` は、選んでいる音の識別子で、タスク9のメニューの「削除」と同じ関数を呼ぶ（受理は `SoundLibrary`）。その関数の結果は待たず、キーのコールバックは常に `true` を返す。
        *   `js/main.js` の、モードを2つとして述べているコメント（`editorModeState` の生成の直前など）を、3つの形に直す。
        *   `js/` を `isCharacter(`・`isVector(`・`EDITOR_MODE.` で検索し、「キャラクターエディタでなければベクターエディタ」とみなす所が残っていないことを確かめて、結果を詳細作業内容に書く。
        *   テスト：3つの値・表示名・覚えた値、サウンドで働くキー（`↑`・`↓`・`Delete`・`Backspace`・`Esc`）と、サウンドで働かないこと（表の残りのキー全部。`Tab`・`Ctrl`＋`Z`・`Ctrl`＋`V`・ツールのキー・`←`・`→` を含む）、ほかの2つのモードのキーの表が今までと同じこと、サウンドのメニューの項目とキーの突き合わせ、`Shift` を押しても `'sound'`。
        *   画面で確かめることを「5. 懸念事項」の一覧と照らす。
*   [x] タスク12: ベクターエディタ・キャラクターエディタで落とした音のファイルを案内する
    *   **監査** : あり（今のドロップの見分けの順に1段足すため）
    *   **対象ファイル** :
        *   `./js/common/edit/CanvasDropRules.js`・`./js/common/edit/CanvasDropImporter.js`・`./js/common/palette/DropReportDialog.js`・`./js/main.js` : 更新
        *   `./test/common/edit/CanvasDropRules.test.js`・`./test/common/edit/CanvasDropImporter.test.js`・`./test/common/edit/CanvasDropImporter.character.test.js` : 更新
    *   **作業内容** :
        *   要件5の「ほかのモードの音」のとおり。`isSoundFileName` は `main.js` が `resolveSoundFileKind(name) !== null` として `CanvasDropImporter` へ注入する（`edit/` は `core/` を import しない）。`DropReport` の型（二重定義の両方）・`createEmptyDropReport`・`isDropReportEmpty` に `soundFiles` を足す。
        *   `CanvasDropImporter` を自分で組み立てているテスト（`CanvasDropImporter.test.js` の2か所と `CanvasDropImporter.character.test.js` の1か所）の依存と、`CanvasDropRules.test.js` の `planDropImport` の引数に `isSoundFileName` を足す。渡さないと、画像でないバラのファイルで例外になるため。`CanvasFileOperations.drop.test.js` は `dropImporter` を偽物で渡すので変えない。
        *   テスト：音だけ・JS と画像と音の混在・`Shift`・キャラクターエディタ・フォルダの中の音（今までどおり黙って飛ばす）・`.json` だけのファイルは今までどおり `unreadable`。今までのテストの期待値は、空の区分 `soundFiles` が増えることのほかは変えない。
*   [x] タスク13: 足す手順の JSDoc と `README.md` を今の形に直す
    *   **監査** : なし（コメントと文書だけ。通しの監査で見る）
    *   **対象ファイル** :
        *   `./js/common/core/EditorModeRules.js`（JSDoc だけ） : 更新
        *   `./README.md`（フォルダの図） : 更新
    *   **作業内容** :
        *   「新しいエディタを足す手順」の1〜11を、3つのモードを前提に見直す。【要書き直し】の印が残っていないこと、1件足すだけで済む所をそう書くこと、「要らない場合」（要件9）を項ごとに書くこと、名前を挙げた関数・ファイルが今もあることを確かめる。
        *   `README.md`：`js/sound/`（サウンド）の行と、`sound/` に `shapes/`・`wiring/` が無いことを足す。
*   [x] タスク14（最終固定タスク）: 開発資料 `PROJECT_ARCHITECTURE.md` への反映
    *   **監査** : なし（資料の反映だけ。通しの監査で見る）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新（このタスクだけの例外）
    *   **作業内容** :
        *   「開発資料の更新予定」（各タスクの追記を含む）を確かめ、資料の冒頭の記載基準に従って、層の地図・責務の持ち主・ソースの引き方が変わる所だけを今の形で書く。`js/sound/` のフォルダの図、「今のモード」の行、`io/`・`edit/` の責務の行、「`edit/` 内の import は、…する形だけ」の列挙、音の一覧・選択・保存の形の持ち主、「テストを置かないもの」、「`globalThis`・`window`」の例外の列挙と件数を見直す（例外は、`test/` を `globalThis` で検索し、仮の値を実際に置いているファイルと照らす）。Phase の番号・経緯は書かない。
        *   `import-rules` の表の行が、実際の import と過不足なく合うことを `node tools/check-rules.js` で確かめる。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 画面の出し分けをモードの値で行う形に直す
*   **作業内容** :
    *   `index.html`：`<body data-editor-mode="vector">` にし、「モードごとの出し分け」の2つのルールを要件1の形（モードごとのセレクタ）に替えた。直前のCSSのコメントと `<body>` 直後のHTMLのコメントを属性の話に直した。`#ruler-corner` に keep-size `vector character`、`#canvas-loading-cover`・`#view-toggle-group`・`#unit-snap-group` に only `vector character` を付けた。
    *   `EditorModeWiring`：`CHARACTER_MODE_CLASS` を消し、`#sync` で `document.body.dataset.editorMode = mode` を書く形にした。責務定義・クラスのJSDoc・`#sync` の JSDoc も直した。
    *   `EditorModeRules`：足す手順の `EditorModeWiring` の行（残るのは `#handleClick`）と、`index.html` の出し分けの行だけを直した。
    *   `js/main.js`：`editorModeStorage`・`EditorModeWiring` の生成の直前のコメントだけを直した。
    *   `is-character-mode`・`CHARACTER_MODE_CLASS` は `js/`・`test/`・`index.html` の検索で0件。
    *   **要素の一覧の確認**（属性の値と CSS のセレクタの照合。ブラウザでの表示は見ていない）。変える前は「`body.is-character-mode` の有無と属性の値の一致」、変えた後は「属性の値に今のモードが含まれるか」で決まり、どちらでも表のとおりになる。

        | 要素 | 変える前の属性 | 変えた後の属性 | ベクター（前→後） | キャラクター（前→後） |
        | --- | --- | --- | --- | --- |
        | `#editor-canvas`・`#ruler-horizontal`・`#ruler-vertical`・`#left-toolbar`・`#side-panel-column`・`#window-dev-panel` | keep-size `vector` | 同じ | ○→○ | 隠→隠 |
        | `#character-canvas`・`#character-ruler-horizontal`・`#character-ruler-vertical`・`#character-toolbar`・`#character-side-panel-column` | keep-size `character` | 同じ | 隠→隠 | ○→○ |
        | `#menu-bar`・2行目の `.toolbar-row`・1つ目の `.status-bar-left`・`#view-outline-toggle`・`#view-underlay-toggle`・`#view-fit` の `.status-bar-group` | only `vector` | 同じ | ○→○ | 消→消 |
        | `#character-empty-notice`・`#character-menu-bar`・`#character-option-row`・2つ目の `.status-bar-left`・`#character-view-fit` の `.status-bar-group` | only `character` | 同じ | 消→消 | ○→○ |
        | `#ruler-corner` | 無し | keep-size `vector character` | ○→○ | ○→○ |
        | `#canvas-loading-cover`・`#view-toggle-group`・`#unit-snap-group` | 無し | only `vector character` | ○→○ | ○→○ |
        | `header#toolbar`・`#editor-mode-switch`・`footer#status-bar`・各 `<dialog>`・`#file-drop-band` | 無し | 無し | ○→○ | ○→○ |

        `index.html` を `data-mode-only` で検索し、表に無い要素は無い。
    *   `node --test` は8167件すべて合格、`node tools/check-rules.js` は終了コード0。

### タスク2: モードの規則を並びで持つ形に直し、モードのボタンを一覧にする
*   **作業内容** :
    *   `EditorModeRules`：表示名の表 `EDITOR_MODE_NAMES`（ファイル内だけ）を置き、`isEditorMode`・`getEditorModeLabel`・`resolveStoredEditorMode` を表と値の並びから求める形にした。`listEditorModeItems`・`resolveModeMenuKey` を足し、`resolveNextEditorMode` を消し、`canSwitchEditorMode({ states, draggings })`（どちらも省略は空の並び）にした。責務定義と、足す手順の JSDoc の該当する行も直した（`EditorModeWiring` の行は、直す所が無くなったので消した）。
    *   `EditorModeState`：コンストラクタを `isEditorMode` で判定する形にした。
    *   `EditorModeMenu`（新規）：コンストラクタは `(header#toolbar, { onSelect, resolveKey })`。ボタンの文字（文字の `span` と `▾` の `span`）・一覧・覆い・`is-mode-menu-open`・ボタンの `aria-expanded` を書く。ボタンの `click` は購読せず、`EditorModeWiring` が今までどおり受けて、`blur()` の後に `open`・`close` を呼ぶ。
    *   `EditorModeWiring`：`EditorModeMenu` を生成し、選ばれたら閉じて `switchTo(mode)`。`#sync` で `render` を呼ぶ。`switchTo`・`leaveHandlers`・`titleSources` の検査は変えていない。
    *   `js/main.js`：`canSwitch` に渡す値の形だけ直した。
    *   `index.html`：ボタンと同じ `.toolbar-group` に `#editor-mode-menu`（`.menu-dropdown`）を、覆い `#editor-mode-backdrop`（`.menu-backdrop`）を `header#toolbar` に置いた。CSS は覆いの重なり3・一覧4・`.toolbar.is-mode-menu-open`・`▾` の左の余白4px。新しい色は足していない。
    *   テスト：`EditorModeRules.test.js` を直し、`test/common/palette/EditorModeMenu.test.js` を新規に作った（`globalThis` に仮の `document` を置き、`after` で戻す）。`EditorModeState.test.js` は今の内容がそのまま通るため変えていない。
    *   `js/`・`test/` の「次のモード」「`resolveNextEditorMode`」の検索は0件。`node --test` は8176件すべて合格、`node tools/check-rules.js` は終了コード0。ブラウザでの表示と操作は確かめていない。

### タスク3: ドロップとキーの表を、モードの値で決まる形に直す
*   **作業内容** :
    *   `FileDropRules`：`resolveFileDropMode(shiftKey, editorMode)` にした。ベクターは `'open'`／`'import'`、キャラクターは `'character'`、知らない値（省略を含む）は `null`。`EditorModeRules` の `EDITOR_MODE` を import し、責務定義を合わせた。
    *   `FileDropWiring`：`getEditorMode`（省くとベクターエディタ）を受け、`onDrop(captured, dropMode)` を呼ぶ。帯と `drop` は `resolveAcceptedMode` の同じ結果を使い、`null` なら帯を隠し、取り出さない。`preventDefault`・`dropEffect` は変えていない。
    *   `js/main.js`：`onDrop` が `dropMode` から `importDrop(captured, dropMode === 'import', { skipsImages: dropMode === 'character' })` を呼ぶ。コメント2か所を直した。
    *   `CanvasFileOperations`・`CanvasDropImporter`・`CanvasDropRules`：`isCharacterMode` を `skipsImages` に直した（JSDoc を含む）。
    *   `KeyboardShortcuts`：`BOTH_MODES` を `CANVAS_EDITOR_MODES` にした。働くモードは変えていない。
    *   `EditorModeRules`：足す手順の3のキーの行と、9のドロップの行だけを直した。
    *   テスト：4ファイルを引数の形だけ直した。`FileDropRules.test.js` の「省略・true 以外は今までと同じ」の項は、引数が真偽でなくなったので、知らないモードが `null` の項に置き換えた（`open`・`import` の期待値はベクターの項に残る）。
    *   `node --test` は8176件すべて合格、`node tools/check-rules.js` は終了コード0。`js/`・`test/` の `BOTH_MODES` は0件、`isCharacterMode` は `CanvasArtCache.handleModeChange` の引数だけ（ドロップとは別の物で、対象外）。ブラウザでの操作は確かめていない。

### タスク4: 音の規則（見分け・一覧・読む順・覚え書き）を作る
*   **作業内容** :
    *   `SoundFileRules`：`resolveSoundFileKind`。拡張子の表はファイル内の `SOUND_EXTENSIONS`。
    *   `SoundListRules`：型 `SoundSummary` と要件3の関数。`projects` は名前順で渡される前提で、先頭を一番目とする（並べ直さない）。`resolveSelectionAfterImport` の `ids` は読み込んだ後の名前順の並び。
    *   `SoundImportRules`：`planSoundImport({ files, folders, getFileName })` は `{ items, report }` を返す。`items` は読む順の `{ name, kind, file, label }`。型 `SoundImportReport`・`SoundDroppedFolder`、`createEmptySoundImportReport`・`isSoundImportReportEmpty`。知らせの差し替えた数は `countReplacedSounds(results)`（`putSound` の結果の並びから数える）。`soundlessFolders` の名前は末尾 `/` を付ける。
    *   `SoundMemoRules`：`extractSoundMemo`。
    *   テスト4ファイルを新規に作った。`import-rules` の表に指定の2行を足した。
    *   `node --test` は8198件すべて合格、`node tools/check-rules.js` は終了コード0。

### タスク5: 音の保存先と、ファイルの中身を読み切る部品を作る
*   **作業内容** :
    *   `SoundStorage`（新規）：データベース `oz-vector-editor-sounds`（版 1）、ストア `sounds`・`contents`。`open`・`getAllSummaries`・`putSound(summary, content)`・`getSoundWithContent(id)`（`{ summary, content }`、どちらかが無ければ `null`）・`deleteSounds(ids)`・`clearAll`。形とトランザクションの扱いは `CharacterStorage` にそろえた。軽い値は型 `SoundStorageSummary` の項目だけを書く。
    *   `SoundFileReader`（新規）：`readSoundContent(file, kind)`。知らない種類は `failed`。
    *   `SoundListRules`：二重定義であることを `SoundSummary` の JSDoc に1行足しただけ（作業内容の「両方の JSDoc に書く」のため）。
    *   テスト `test/sound/io/SoundFileReader.test.js` を新規に作った。`import-rules` の表に指定の1行を足した。
    *   `node --test` は8202件すべて合格、`node tools/check-rules.js` は終了コード0。`SoundStorage` の IndexedDB の読み書きは確かめていない。

### タスク6: 音の一覧の持ち主 `SoundLibrary` を作る
*   **作業内容** :
    *   `SoundLibrary`（新規）：要件7・8の口を作った。依存は `storage`・`runExclusiveTask`・`switchProject`・`createId`（既定値あり）。
    *   `putSound` は `{ result, id }` を返す。`finishImport` の知らせの読み込んだ数は `importedIds` の件数。
    *   `handleFileStateChange` は `loading` も控える。`canManage` が偽（読み込みの後）なら `issue` は `'unavailable'`、切り替えは受理せず、`putSound` は `failed`。
    *   知らせの種類は `imported`（`importedCount`・`replacedCount`）・`deleteFailed`・`projectSoundsDeleteFailed`・`savedDataEraseFailed`。切り替えの失敗の知らせは無い。
    *   選ぶ（`select`・`moveSelection`）も、読み込み中・処理中は受理しない。`countProjectSounds`・`deleteNodeWithSounds` の「読み込み中・処理中」は、キャンバスの側の値を合わせて見る。
    *   `start()` は、形の崩れた値（項目が欠けた・型が違う物）を一覧に出さない（保存先からは消さない）。`kind` は文字列であることだけを確かめる（種類の表は `SoundFileRules` の1か所で、ここに写さない）。
    *   テスト2ファイルを新規に作った。`node --test` は8229件すべて合格、`node tools/check-rules.js` は終了コード0。

### タスク7: 読み込みの手順と、選んだ音の覚え書きを作る
*   **作業内容** :
    *   `SoundImporter`（新規）：依存は指定の6つ。口は `importDrop(captured)` と `importFiles(files)`（どちらも reject しない `Promise<void>`）。`finishImport` は処理中の間に呼び、小窓は処理中を返した後に出す。フォルダを読む例外は、読み切れなかったフォルダ（`soundUnreadable`）にする。
    *   `SoundDetail`（新規）：依存は `readContent` だけ。口は `handleLibraryChange(state)`・`getMemo()`・`onChange(listener)`。
    *   `DropReportDialog`：区分の表の末尾に音の5行を足し、型 `SoundDropReport`（`SoundImportReport` との二重定義）を足した。責務定義とクラスの JSDoc は「読み込みの結果の一覧の小窓」に直した。
    *   `SoundImportRules`：`SoundImportReport` の JSDoc に、`DropReportDialog` の型・区分の表と揃える（二重定義）の1行を足しただけ。
    *   テスト2ファイルを新規に作った。`node --test` は8242件すべて合格、`node tools/check-rules.js` は終了コード0。

### タスク8: サウンドのメニューの規則と、画面の部品・要素を作る（まだ出ない）
*   **作業内容** :
    *   `SoundMenuItemRules`（新規）：`SOUND_MENU_DEFINITIONS` と `resolveSoundMenuItemStates({ loading, busy, selectedId })`。`command` は `importSound`・`eraseSavedData` の2つ。「削除」は `command: null`（キーと同じ `deleteSelection`）。
    *   `SoundPalette`（新規）：`new SoundPalette(#sound-list-panel, { onSelect, onDelete, onSwitchProject, onImportFiles })`。口は `render(state)`（`SoundLibrary.getState()`）・`openFilePicker()`・`confirmDelete(name)`。表に無い種類の札は `?`。🗑は処理中は押せない（読み込み中は行を出さない）。
    *   `SoundDetailView`（新規）：`new SoundDetailView(#sound-detail)`。口は `render(state, memo)`。
    *   `index.html`：`#sound-detail`・`#sound-side-panel-column`・`#sound-menu-bar`・`#sound-menu-backdrop`・空の2行目・CSS を足し、出し分けの2つのルールに `sound` を足した。`Tab` のルールと `:has(:is(…))` を指定どおり直した。幅の見積もりと小窓のコメントを今の形に直した。
    *   `SoundImportRules`：JSDoc の1行を `@typedef` の前に移した。`import-rules` の表に指定の2行を足した。
    *   テスト3ファイルを新規に作った。`globalThis` に仮の値を置くのは `test/sound/palette/SoundPalette.test.js` だけ（`document`・`window`）。`SoundDetailView.test.js` は要素を注入するので置かない。
    *   `node --test` は8258件すべて合格、`node tools/check-rules.js` は終了コード0。画面の見た目は確かめていない。

### タスク9: サウンドの部品を組み立て、起動する（まだ選べない）
*   **作業内容** :
    *   `js/sound/SoundEditorSetup.js`（新規）：`createSoundEditor({ canvasLibrary, canvasFileOperations, fileIO, showReport, eraseSavedData })`。返り値は指定の5つ。小窓（`js/common/palette/`）は `import-rules` の向きに無いので `showReport` として注入し、`readDroppedFolder` は `js/common/io/` から import する。
    *   購読は、`soundLibrary.onChange`（描画と列の `relayout`）・`soundDetail.onChange`（中央だけ描き直す）・`canvasFileOperations.onChange` の1つ。最後に `handleFileStateChange` を1回呼ぶ。
    *   メニューの「削除」が呼ぶ実体は `soundShortcutActions`（`isDragging`・`deleteSelection`）。`deleteSelection` は結果を待たず `true` を返す。
    *   `js/main.js`：`createSoundEditor` を `createCharacterEditor` の後・`SavedDataEraser` の前に、`soundEditor.start()` を `characterEditor.start()` の後に足した。冒頭のコメントにサウンドの組み立てを足した。今までの2つのモードの生成・購読の行は変えていない。
    *   `PROJECT_ARCHITECTURE.md`：`import-rules` の表に指定の3行を足した。
    *   `node --test` は8258件すべて合格、`node tools/check-rules.js` は終了コード0。ブラウザでの起動は確かめていない。

### タスク10: プロジェクトの削除と「保存データをすべて消去する」を音につなぐ
*   **作業内容** :
    *   `SavedDataEraser`：依存に `soundLibrary`・`soundStorage` を足した。受理は3つの側の `loading`・`busy`、`beginErase` はキャンバス → キャラクター → 音、消す順はキャンバス → 下絵 → キャラクター → 音 → 設定、`failErase` はキャンバス → キャラクター → 音。
    *   `js/main.js`：`deleteNodeWithCharacters` の中に `soundLibrary.deleteNodeWithSounds` を入れ子にし、`countProjectSounds` と `SavedDataEraser` の依存を渡した。
    *   `CanvasPalette`：`countProjectSounds` を足し、プロジェクトの削除の確認はキャラクターと音の数を並べる（どちらかが `null` なら確認も削除もしない）。全消去の確認の文に「音」と、音はzipに入らないことを足した。`MenuItemRules` の `eraseSavedData` の `title` にも「音」を足した。
    *   `VectorEditorSetup`：`countProjectSounds` の受け渡しと、削除の説明のコメントを直した。`EditorModeRules`：足す手順の7の行を直した。
    *   テスト2ファイルを更新した。`node --test` は8263件すべて合格、`node tools/check-rules.js` は終了コード0。ブラウザでの操作は確かめていない。

### タスク11: サウンドをモードとして選べるようにする
*   **作業内容** :
    *   `EditorModeRules`：`EDITOR_MODE.SOUND`（`@type` を含む）と表示名「サウンド」。`EditorModeState`：`isSound()`。
    *   `KeyboardShortcuts`：`ALL_EDITOR_MODES` を置き、`cancel`・`deleteSelection` をサウンドでも働かせた。`moveSoundSelection` の2件（↑は-1・↓は1、Shiftなし、リピート可）を足した。`ShortcutActions`・対応表の JSDoc も直した。
    *   `FileDropRules`：サウンドは `'sound'`。`FileDropBand`：`soundAction`・`soundNote`。`EditorModeWiring`：`leaveHandlers`・`titleSources` の型に `sound` を足し、クラスの JSDoc の「どちらのモード」を「どのモード」にした。
    *   `SoundEditorSetup`：依存に `editorModeState` を足し、`MenuBarWiring` の後に `KeyboardShortcuts`（`mode: SOUND`）を作る。`cancel` は常に `false`、`moveSoundSelection` は端で移らなくても常に `true`（画面の送りを起こさないため）。
    *   `main.js`：`onDrop` の振り分け、`createSoundEditor` への `editorModeState`、`canSwitch` の `states`・`draggings`、`leaveHandlers`、`titleSources`（選んでいる音の名前）を足し、モードを2つとして述べたコメントを直した。
    *   **`js/` の検索**（`isCharacter(`・`isVector(`・`EDITOR_MODE.`）：使う所はどれも「そのモードか」の肯定の判定か、モードの値を指定する表・切り替え先で、「キャラクターエディタでなければベクターエディタ」とみなす所は無い。`CanvasArtCache.handleModeChange(isCharacter())` は偽で何もしないので、サウンドでも動きは変わらない。
    *   テスト6ファイルを更新した。`node --test` は8271件すべて合格、`node tools/check-rules.js` は終了コード0。ブラウザでの表示と操作は確かめていない。
    *   「5. 懸念事項」の画面で確かめる所（モードの一覧、サウンドの上端と下の帯の高さ、`Tab` で隠したままの切り替え、読み込みと開き直し、削除・全消去の確認、タスク8・10の目視の所）は、このタスクで画面から確かめられるようになった。一覧に無い物はタスク11の欄の下に足した。
    *   監査の指摘の修正（コメント・JSDoc だけ）：`ShortcutActions` の `cancel` の説明を分断していたサウンドの行を説明の後ろへ移した。`EditorModeRules` の足す手順のキーの項に `ALL_EDITOR_MODES` への追加を足した。`FileDropWiring` の JSDoc の動作の値（3か所）に `'sound'` を足した。

### タスク12: ベクターエディタ・キャラクターエディタで落とした音のファイルを案内する
*   **作業内容** :
    *   `CanvasDropRules.planDropImport`：引数 `isSoundFileName` を足し、バラのファイルの見分けの順を「画像 → 音 → 開ける名前 → それ以外」にした。音は `Shift`・`canManage`・`skipsImages` によらず `soundFiles` に入れる。`DropReport`・`createEmptyDropReport`・`isDropReportEmpty`・関連する JSDoc とコメントも直した。
    *   `CanvasDropImporter`：依存 `isSoundFileName` を足し、`planDropImport` へ渡す。`DropReportDialog`：型と `REPORT_SECTIONS` に `soundFiles`（`characterModeImages` の次）。`main.js`：`resolveSoundFileKind(name) !== null` を注入。
    *   テスト3ファイルに依存を足し、要件のテストを追加した。`node --test` は8275件すべて合格、`node tools/check-rules.js` は終了コード0。ブラウザでの表示は確かめていない。

### タスク13: 足す手順の JSDoc と `README.md` を今の形に直す
*   **作業内容** :
    *   `EditorModeRules`（`EDITOR_MODE` の JSDoc だけ）：手順の1〜11を今の実コードと突き合わせた。【要書き直し】の前書きを消し、サウンドが手本になる場合の1行を足した。
    *   足した・直した所：組み立ての手本と順の決まり（2）、`EditorModeWiring` の型・`index.html` の2行目・`Tab`・`:has` のルール（3）、`canvasFileOperations.onChange` で追いつく形（5）、全消去の文2か所（7）、ドロップの動作の値を並べた JSDoc・`REPORT_SECTIONS`・型の二重定義・ほかのモードでの案内（9）。
    *   「要らない場合」：2のカーソル、3のツール・入力の部品、5のzip、6、7の名前と `describeCanvasUsage`、8に書いた。1件足すだけで直さない所（`EditorModeMenu`・`EditorModeStorage`）も書いた。
    *   `README.md`：`js/sound/` の行と、`sound/` に `shapes/`・`wiring/` が無いことを足した。
    *   `node --test` は8275件すべて合格、`node tools/check-rules.js` は終了コード0。

### タスク14（最終固定タスク）: 開発資料 `PROJECT_ARCHITECTURE.md` への反映
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` に「開発資料の更新予定」の全項目を反映した。
        *   1章：フォルダの図と役割のフォルダの見出しに `js/sound/`、`edit/`・`io/` の行、本線の `SoundEditorSetup`、「判断の要る向き」の当たる範囲と `edit/` 内の import の列挙。
        *   2章：再描画のきっかけ、今のモード（`data-editor-mode`・モードの一覧の判定）、音の4行（一覧・保存の形・見分け・読む順）、処理中の行、ドロップの動作の行（新規）と見分けの行。
        *   3章：テストを置かないもの（2ファイル）、`globalThis` の例外（6件→8件。`EditorModeMenu.test.js`・`SoundPalette.test.js` を足した）。
    *   `import` の列挙は `js/sound/` の実際の `import` 文と照らした。`import-rules` の表の `sound` の行は実際の import と過不足がなく、直していない。
    *   `node --test` は8275件すべて合格、`node tools/check-rules.js` は終了コード0。

### 通しの監査の後の修正
*   **作業内容** :
    *   `SoundFileRules`：`SOUND_EXTENSIONS` の JSDoc に、音の種類を足すときに書き足す所を並べた。`PROJECT_ARCHITECTURE.md` の3章の「書き足す手順」に、音の種類の追加とサウンドのメニューの項目を足した。
    *   読み込んだ数は `SoundLibrary.finishImport` だけが求める形にした。`SoundImportRules` の関数は差し替えた数だけを返す `countReplacedSounds` にし、`SoundImporter`・テスト・JSDoc を揃えた。
    *   `PROJECT_ARCHITECTURE.md` の2章の、落としたときの動作の行から、関数の中身の記述を消した。
    *   `node --test` は8275件すべて合格、`node tools/check-rules.js` は終了コード0。

## 5. 懸念事項・要確認ポイント
* **REQの文を次のように読んだ所**（違っていれば、タスク4の前に直す）
    *   読む順の「バラのファイル」：名前順にする（同じ名前は渡された順）。落とした順はブラウザと選び方で変わり、「毎回同じ」にならないため。
    *   読む順の「上の段から」：落としたフォルダごとに、そのフォルダの上の段から読む（全部のフォルダの1段目 → 全部の2段目、ではない）。
    *   同じ名前の最初の1つが空・読み取れない物だったときも、残りは「同じ名前が複数ある」として読まない（代わりに2つ目を読むことはしない）。
    *   拡張子だけの名前（`.wav`・`.chip.json`）は、音のファイルとみなさない。
* **全消去の確認の文**：先にzipで保存する案内は「ファイル」メニューの項目を指すが、サウンドのメニューにはその項目が無い。文は3つのモードで共通なので、タスク10では音の説明だけを足し、案内の文は変えない。
* **みなしの規則の重なり**：「無いプロジェクトの物は一番目のプロジェクトの物とみなす」が、`CharacterListRules` と `SoundListRules` の2か所になる。エディタ同士は import できず、`CharacterListRules` は変えない指定のため。1か所にするなら `CanvasTreeRules` に移す別の作業になる。
* **削除できなかった音の記録**：プロジェクトは消えて音の記録だけ消せなかったとき、その音は一番目のプロジェクトに現れる（キャラクターと同じみなし）。失わない側に倒した結果で、知らせを出す。
* **処理中の表示**：大きいファイルを何本も読む間、ボタンは押せなくなるが、進み具合は出さない（REQに無いため）。
* **【関係する範囲】の外で読んだ物と理由**：`js/vector/wiring/DisplayWiring.js`（`float-windows-hidden` を付ける所。音の列に当てないため）、`js/common/palette/SidePanelColumn.js`・`js/common/core/SidePanelLayoutRules.js`（パネル1枚でも動くか）、`js/common/palette/MenuBar.js`（`is-menu-open` の付け方。モードの一覧の重なりのため）、`js/common/core/AltKeyGuard.js` ほか `document` の `keydown`・`paste` を購読する所の一覧（モードの一覧を開いている間に後ろへ届くキーを調べるため）、`tools/check-rules.js`（表の書式）。`oz/` と `_log/dir/`・`_doc/` は読んでいない。
* **出し分けのルールの詳細度（タスク1）**：新しいセレクタは `body[data-editor-mode="…"] [属性]:not([属性~="…"])` で、前の形より詳細度が高い。属性を持つ要素に `display`・`visibility` を指定するルールを足しても、IDセレクタで指定しない限り、隠す側が勝つ（出し分けのセレクタの詳細度は (0,3,1)。IDセレクタで `display`・`visibility` を指定しないこと）。モードを足すときは、各ルールへのセレクタの追加を忘れると、そのモードでは全部の要素が出る。
* **発注者のテストプレイで確かめてほしい所**（`node --test` では確かめられない）
    *   前の版で作ったキャンバス・下絵・キャラクター・設定が、そのまま開けること。
    *   ベクターエディタ・キャラクターエディタの見た目が、モードのボタンのほか変わらないこと（タスク1の表の要素。`Tab` で隠したとき・`?dev` のときも）。
    *   モードの一覧：外を押す・`Esc`・ボタンをもう一度押すで閉じること、線を引いている途中に開いて `Esc` で閉じても線が消えないこと、開いている間に `Ctrl`＋`V` で下絵が貼られないこと。
    *   サウンドで、上端の2行と下の帯の高さが変わらないこと、`Tab` で隠したまま切り替えても音の一覧が出ること。
    *   数MBの mp3 を何本も読み込み、開き直しても残ること、起動とモードの切り替えが遅くならないこと。
    *   プロジェクトの削除・全消去の確認の文と、音が消えること。
*   **モードの一覧と小窓の重なり（タスク2）**：一覧を開いている間にファイルを落とすと、読み込みの結果の小窓などが一覧の上に開く。同じ `document` の capture の購読は互いに止まらないので、このとき `Enter` は一覧の側が止め（［OK］は押せばよい）、`Escape` は両方を閉じる。
*   **目視で確かめてほしい所（タスク2）**：一覧がボタンの左端の下に出ること、ボタンの `▾` の間隔、今のモードの ✓、一覧が定規・左のツールバーより手前に出ること。
*   **足す手順の JSDoc の前書き（タスク3）**：`EDITOR_MODE` の JSDoc から【要書き直し】の印の付いた行は無くなったが、前書きの「【要書き直し】は…」の1行は残っている。タスク13の見直しで消す。
*   **目視で確かめてほしい所（タスク3）**：2つのモードで、引いている間の帯の文言（ベクターは `Shift` で切り替わる）と、落としたときの動き（キャラクターでは画像が下絵にならない）が変わらないこと。`FileDropWiring` にはテストが無い。
*   **読む順の細部（タスク4）**：「上の段から」は幅優先で、同じ段は上の段の順、その中でフォルダの名前順にした（段全体をフォルダ名で並べ直さない）。大文字と小文字だけが違う名前のバラのファイル・フォルダは、文字コードの順にして渡す順によらないようにした。全く同じ名前どうしは渡された順。
*   **保存先の口の形（タスク5。タスク6で合わせる）**：`getSoundWithContent(id)` は `{ summary, content } | null` を返す（`readContent` の `{ id, revision, kind, content }` への組み替えは `SoundLibrary` の側）。`getAllSummaries()` は保存されている値を検証せずに返す。`SoundStorage` はテストが無いので、読み込み・開き直し・削除・全消去はテストプレイで確かめる。
*   **知らせの種類（タスク6。タスク8の `NOTICE_MESSAGES` で合わせる）**：`imported`・`deleteFailed`・`projectSoundsDeleteFailed`・`savedDataEraseFailed` の4つ。`getState().sounds` の要素と `selectedSound` は `{ id, name, kind, revision }`。
*   **処理中の扱い（タスク6）**：`SoundLibrary` の削除と読み込みは自分の処理中を持たず、`canvasFileOperations` の処理中が `handleFileStateChange` で届くことに頼る。タスク9でこの購読をつながないと、受理の判定が働かない。`countProjectSounds`・`deleteNodeWithSounds` はキャンバスの側の処理中でも断る（`CharacterLibrary` は自分の値だけを見る。ここは違う）。
*   **保存データの消去に失敗した後（タスク6）**：手元の一覧は残る。保存先は閉じているので、読み込み・削除は失敗として知らせる。
*   **タスク9でのつなぎ（タスク7）**：`soundLibrary.onChange` のたびに `soundDetail.handleLibraryChange(soundLibrary.getState())` を呼んでから描く。覚え書きが消えるとき（選択・版の変化）は `SoundDetail` は通知せず、読み終えて得られたときだけ `onChange` で知らせる。`SoundDetail` には `readContent: (id) => soundLibrary.readContent(id)` を渡す。
*   **報告の型の二重定義（タスク7）**：区分を足すときは、`SoundImportRules` の `SoundImportReport`・`createEmptySoundImportReport` と、`DropReportDialog` の `SoundDropReport`・`REPORT_SECTIONS` を揃える。この決まりは `SoundImportReport` の JSDoc にも書いた。
*   **目視で確かめてほしい所（タスク7）**：小窓の音の区分の見出し5つの文（実装で決めた）。
*   **タスク9でのつなぎ（タスク8）**：`MenuBarWiring` には `barSelector: '#sound-menu-bar'`・`backdropSelector: '#sound-menu-backdrop'`・`commands: { importSound, eraseSavedData }`・`menus: SOUND_MENU_DEFINITIONS`・項目の状態は `resolveSoundMenuItemStates(soundLibrary.getState())`。`importSound` は `soundPalette.openFilePicker()` を同期的に呼ぶ。`SidePanelWiring` の列は `#sound-side-panel-column`。描画は `soundPalette.render(state)` と `soundDetailView.render(state, soundDetail.getMemo())`。
*   **保存先の問題の表示（タスク8）**：`getState().issue`（`unavailable`）は画面に出していない（指定の知らせの種類だけを出す）。保存先を開けないときは、読み込んで初めて「保存できなかった」と分かる。
*   **種類の札の表の二重定義（タスク8）**：`SoundPalette` と `SoundDetailView` の `KIND_LABELS`（パレットは import しないため）。種類を足すときは両方と `SoundFileRules` を直す。
*   **目視で確かめてほしい所（タスク8。タスク11の後）**：音の行の札と🗑の並び、中央の案内・ファイル名・長い覚え書きのスクロール、実装で決めた文（中央の案内、`projectSoundsDeleteFailed`、「音を読み込む」の `title`）、1行目の幅の見積もりの `▾` の幅（実測していない）。2つのモードで何も増えていないこと。
*   **タスク11でのつなぎ（タスク9）**：`KeyboardShortcuts` には `SoundEditorSetup` の `soundShortcutActions` を渡し、`cancel`・`moveSoundSelection` の実体を足す（`KeyboardShortcuts` は `MenuBarWiring` より後に生成し、`isMenuOpen`・`closeMenu` のために `new MenuBarWiring` の戻り値を控える）。`main.js` の `soundEditor` は、まだ `start()` だけを使っている。
*   **目視で確かめてほしい所（タスク9）**：起動のときにコンソールにエラーが出ないこと、2つのモードの見た目・操作が変わらないこと（ブラウザでは確かめていない。組み立てのファイルにはテストが無い）。
*   **削除の入れ子（タスク10）**：`js/main.js` の入れ子にはテストが無い。音の一覧の読み込み中は `countProjectSounds` が `null` なので、プロジェクトの🗑は何もしない。
*   **音の記録を消せなかったときの知らせ（タスク10）**：`projectSoundsDeleteFailed` はサウンドのパネルにだけ出る。プロジェクトを消す操作はキャンバスの一覧（ベクターエディタ）で行うので、その場では見えず、サウンドのモードで次の操作（読み込み・削除・プロジェクトの切り替え）をする前に開いたときだけ見える。
*   **目視で確かめてほしい所（タスク10）**：音のあるプロジェクトの削除の確認の文と削除後の一覧（音を読み込めるのはタスク11の後）、「保存データをすべて消去する」の確認の文・メニューの説明と、消去の後に音が残らないこと。
*   **後で直す候補（タスク10の監査）**：`js/character/edit/CharacterLibrary.js` の先頭コメント「保存データの消去」の「両方の側」は、消去の受理が3つの側（キャンバス・キャラクター・音）になった今の形とずれる。このファイルはREQで変えない指定のため、直していない。
*   **目視で確かめてほしい所（タスク11）**：モードの一覧に「サウンド」が出て選べること、再読み込みでサウンドのまま始まること、タブの題名が選んだ音の名前になること、サウンドで引いている間の帯の文、↑・↓（押しっぱなしを含む）・`Delete`・`Backspace`・メニューを開いて `Esc`、サウンドで落とした音が読み込まれること。`main.js` のつなぎにはテストが無い。
*   **サウンドのキーの受理（タスク11）**：パネルのボタンにフォーカスがある間も、↑・↓は音の選択を移す（`preventDefault` するので、中央の長い覚え書きは矢印キーでは送れない）。
*   **目視で確かめてほしい所（タスク12）**：ベクターエディタ・キャラクターエディタで音のファイルを落としたときの小窓の区分（JS・画像と一緒に落としたときを含む）。音だけを入れたフォルダを落とすと、今までどおり何も知らせない（空のフォルダはできる）。`main.js` の注入にはテストが無い。
*   **足す手順の JSDoc（タスク13）**：タスク3の「前書きの1行」は消した。組み立てのファイルの順の見出しは、`SoundEditorSetup` だけ「生成の順」で、ほかの2つは「守る順」（手順には両方の名前を書いた。`SoundEditorSetup` は対象外なので変えていない）。
*   **開発資料に書かなかったこと（タスク14）**：層の地図のフォルダの図には `oz/` の行が無い（今回の更新予定に無く、`js/` からまだ import していないので足していない。音を鳴らす作業で `oz/` を使うときに足す）。
*   **後で直す候補（通しの監査の後の修正）**：`js/common/wiring/MenuBarWiring.js` の JSDoc の「■ 2つのメニューバー」「同じクラスを2つ作る」は、サウンドの分だけ今の形とずれる。このREQの対象外のファイルなので、直していない。
*   **後で直す候補（通しの監査の後の修正）**：`js/common/wiring/SidePanelWiring.js` の `columnElement` の説明に `#sound-side-panel-column` が無い。このREQの対象外のファイルなので、直していない。
