# RES: 作業計画・作業レポート (Interrupt) : キャンバスパレットをプロジェクト単位で開く（一覧に開いているプロジェクトだけを出し、上の行で切り替える。「保存データをすべて消去する」を足す）
* 参照元REQ: `./_log/req/261211_1024_REQ_Interrupt_Canvas_Palette_Per_Project.md`

## 1. 作業目的
キャンバスパレットをプロジェクト単位で開く形にする。見出し「キャンバス」のすぐ下に開いているプロジェクトの行［▾ プロジェクト名］［✎］［🗑］を置き、一覧（木）には開いているプロジェクトの直下のフォルダ・キャンバスだけを一番上の階層として並べる。▾ でプロジェクトの一覧（名前順・✓）を開いて切り替え、切り替えたときは、そのプロジェクトで最後に開いていたキャンバス（ブラウザ内に覚える）→ 最終更新日時の新しい順に読めたもの → 無ければ「無題 n」を作って開く。＋プロジェクトは作ったプロジェクトへ切り替える。削除の後に開くキャンバスは同じプロジェクトから選ぶ（開いているプロジェクトを消したときは名前順の先頭のプロジェクトへ切り替える）。ドラッグで移せるのは開いているプロジェクトの中だけにする。
あわせて「ファイル」メニューの末尾に「保存データをすべて消去する」を足し、2段階の確認の後、ブラウザ内に覚えているもの全部（キャンバスの記録・構成・開閉・最後に開いていたキャンバス（全体とプロジェクトごと）・下絵・PNG出力の幅と高さ）を消してページを読み込み直す。消去を始めた後の保存が消したものを書き戻さないこと、読み込み直すときに「ページを離れますか」の確認を出さないことを守る。
作業データ・スプライトJS・PNG出力の中身・書き出すファイル名の規則・取り消し/やり直し・図形の一覧・下絵の働き・インポート、`DocumentSerializer`・`HistoryManager`・`CanvasStorage` と `UnderlayStorage` のデータベースの版は変えない。

## 2. アーキテクチャ設計

### 最初に決めること1：開いているプロジェクトと、その照会
*   **開いているプロジェクト**は状態として持たず、`CanvasLibrary` の private `#resolveOpenProjectId()` が毎回求める：`resolveProjectId(#tree, #resolveCreationParentId())`（開いているキャンバスが一覧にあればその属するプロジェクト、無ければ一番目のプロジェクト。プロジェクトが無ければ `null`）。新規作成・＋フォルダ・開く（ファイル）の置き場所（`#resolveCreationParentId`）と同じ1か所から出るので、置き場所と一覧に出るプロジェクトが食い違わない。
*   `getState()` に2つ足す（読み込み中は `null`・空）：
    *   `project`：`{ id, name, deletable } | null`（開いているプロジェクト。`deletable` は `canDeleteContainer`）。
    *   `projects`：`Array<{ id, name, isOpen, deletable }>`（プロジェクトの一覧。名前順）。
*   `rows`（一覧の行）は `buildCanvasTreeRows` に `projectId`（開いているプロジェクト）を渡し、そのプロジェクトの中身だけにする。

### 最初に決めること2：規則の置き場（状態を持たない関数・`node --test`）
すべて `js/edit/CanvasTreeRules.js` に置く（REQ：プロジェクトの一覧の並びも同じファイル。並べ方を二重に持たない）。
*   `buildCanvasTreeRows({ tree, canvases, collapsedIds, openCanvasId, projectId })`：`projectId` のプロジェクトの直下のフォルダ・キャンバスを一番上（深さ0）として木の行にする。プロジェクトの行は出さない。`projectId` がプロジェクトでなければ空。`projectId` 自身の閉じた印（`collapsedIds` に残っている前からの印）は無視して直下を出す（閉じた印を見るのはフォルダだけ。プロジェクトの行が無く開き直せないため）。並び・閉じた入れ物の中を出さない・`ancestorIds`（直接の親が先頭、プロジェクトが最後）・`isOpen`・`draggable`・`deletable` の決まりは今のまま。
*   `listProjects({ tree, openProjectId })`：プロジェクトを `compareNodeNames` の順に並べ、`{ id, name, isOpen: id === openProjectId, deletable: canDeleteContainer(tree, id) }` にする。
*   `orderOpenCandidates({ tree, canvasIds, projectId, preferredId })`：`canvasIds`（試す順＝呼ぶ側が最終更新日時の新しい順に並べたもの）のうち、`projectId` が文字列なら `resolveProjectId(tree, id) === projectId` のものを順のまま残し（`projectId` が `null` なら絞らない）、`preferredId` が残した中にあれば先頭へ出す。起動時・切り替え・削除の後の「開くキャンバスの候補の並べ方」の1か所。起動時の今の並べ方（最後に開いていたキャンバスを先頭にし、残りは新しい順。`CanvasLibrary.start()` の中に直接書いてある）も、`projectId: null` でこの関数を呼ぶ形に置き換える（同じ「先頭へ出す」処理を2か所に持たない。動きは今と同じ）。最終更新日時の並べ方は今の `CanvasLibrary.#sortedSummaries` に残す（並べ方を二重に持たない）。
*   `resolveDropParent`：今の判定に「落とし先の属するプロジェクトが、動かす物の属するプロジェクトと違えば `null`」を足す。`CanvasLibrary.moveNode` はこの照会が `parentId` と同じときだけ移すので、別のプロジェクトへの移動は規則の1か所で止まる。

### 要件1: プロジェクトの行と一覧
*   `index.html` の `#canvas-list-panel` の中、`#canvas-list` の直前に、プロジェクトの行 `#canvas-project-bar`（`div`）を置く：［`#canvas-project-name`（▾ と名前の2つの `span`。押すとプロジェクトの一覧を開く）］［`#canvas-project-rename`（✎）］［`#canvas-project-delete`（🗑）］。行の高さは今の行と同じ `--canvas-row-height`（新しい寸法が要るときは `:root` に足す）。サイドパネルの「スクロールする部分の外に高さの変わらない行を置いてよい」の約束（`#side-panel-column` の直前の HTML のコメント）に沿う。
*   `CanvasPalette.render(state)` が `state.project` から行を作る：名前は `textContent`（と `title`）だけで設定。`project` が `null`（読み込み中）なら名前を空にし、3つのボタンを押せない。
*   ✎・🗑 は今のプロジェクトの行の ✎・🗑 と同じ小窓・同じ文言・同じコールバック（`onRenameNode(projectId, text)`・`onDeleteNode(projectId)`）。押せないのは `isManageLocked(state)` が真のとき、🗑 はさらに `deletable` が偽のとき。
*   **小窓と文言は一覧の行と共通にする**（同じ文言・処理を2か所に持たない）：今 `#handleListClick` の中に書いてある「名前の変更の小窓（`RENAME_PROMPTS[kind]`）→ キャンセルでなければ `onRename`／`onRenameNode`」と「削除の確認（キャンバス／フォルダ・プロジェクトの文言）→ OK なら `onDelete`／`onDeleteNode`」を、private の2つのメソッド（例 `#requestRename(id, kind, name)`・`#requestDelete(id, kind, name, deletable)`）へ移し、一覧の行の ✎・🗑（`kind` は `'folder'`・`'canvas'`）と上のプロジェクトの行の ✎・🗑（`kind` は `'project'`）の両方がこれを呼ぶ。`RENAME_PROMPTS.project` と確認の文言の `'project'` の分岐は、上のプロジェクトの行から使われる。
*   一覧の行は `rows` のまま作る（プロジェクトの行が来なくなる）。`#createRow` の使われなくなるプロジェクト向けの分岐（`row.kind === 'project'` の入れ物の判定・プロジェクトの絵 `canvas-row-project-icon` の選び分け）は消し、入れ物はフォルダだけにする。CSS の `.canvas-row-project-icon` は下端の帯の ＋プロジェクト が使うので残す。一覧の行の種類（typedef `CanvasTreeRow` の `kind`）は `'folder'|'canvas'` に狭める。

### 要件2: プロジェクトの切り替え
*   **▾ の一覧**（`CanvasPalette` の中。DOM の開閉だけを持つ）：
    *   `index.html` に `#canvas-project-menu`（クラス `menu-dropdown canvas-project-menu`。見た目はメニューのプルダウンにそろえる）と、覆い `#canvas-project-backdrop`（画面全体・透明。前例は `.menu-backdrop`・`.fill-settings-backdrop`）を `#canvas-list-panel` の中に置く。
    *   `#canvas-project-name` の `click` で開く／閉じる。開くときは `state.projects` から項目（`button.menu-item` ＝［`.menu-item-check`（開いているものに ✓）］［`.menu-item-label`（名前を `textContent`）］、`data-project-id`）を作り、位置は `#canvas-project-bar` の `getBoundingClientRect()` から `position: fixed` の `top`（行の下端）・`left`・`min-width` を書く（表示の計算だけ。`:root` の寸法の値は書かない）。
    *   項目を押す：開いているプロジェクトなら閉じるだけ。ほかなら閉じてから `onSwitchProject(id)`（新しいコールバック）。覆いの `mousedown`（`preventDefault()`。押下はキャンバスへ届かない）・`Esc` で切り替えずに閉じる。`Esc` は `FillSettingsPanel` と同じく `document` の capture の `keydown` で受け、開いている間だけ `preventDefault()`・`stopPropagation()`（`KeyboardShortcuts` の取りやめへ届かない）。`event.isComposing`・`<dialog>` の中・`defaultPrevented` は見送る。
    *   ロック中（`isManageLocked(state)` が真。読み込み中・処理中・`'unavailable'`）：▾ は押せる（開いて見られる）が、開いているもの以外の項目は `disabled`（`.menu-item:disabled` の見た目）。読み込み中（`project` が `null`）は ▾ も押せない。`render` のとき開いていれば項目を作り直し、`project` が `null` になったら閉じる。
    *   重なり：右のパネルの列（`z-index: 8`）の中にあるため、開いている間だけパネル（`#canvas-list-panel`）にクラス `is-project-menu-open` を付け、CSS の `.side-panel-column:has(#canvas-list-panel.is-project-menu-open)` で列の重なりを上げる（前例 `.toolbar.is-menu-open { z-index: 1000000 }`）。覆いは列の中で `position: fixed; inset: 0`、一覧はその手前。
    *   ドラッグ中は開かない：行のドラッグ中は `CanvasListRowDrag` が `window` の capture の `mousedown` を止め、動かした後の `click` を抑止するので、▾ の `click` は起きない（追加の判定は持たない）。ドラッグを始める押下は覆いの外（一覧）では起きない（開いている間は覆いが前面）。
*   **切り替えの手順**（`CanvasLibrary.switchProject(projectId)`）：今の「開く」と同じ手順に乗せる。
    1. 受理：`#canAcceptOperation()`（読み込み中・処理中・`'unavailable'` でない）、`projectId` が構成のプロジェクトで、開いているプロジェクトでない。受理したら知らせを消し `#isBusy = true`。
    2. `#prepareLeave()`（手順1〜2。保存に失敗していれば中止して `false`）。
    3. 候補 ＝ `orderOpenCandidates({ tree, canvasIds: #sortedSummaries() の id, projectId, preferredId: プロジェクトごとの最後に開いていたキャンバス[projectId] })`。
    4. `#openFirstLoadable(候補, 保存先から読む, projectId, { isUserOperation: true })`：読めた最初の1枚を `#settleAndEnter`（確定手順＋手順4〜6）で開く。読めるものが無ければ `#createAndEnter(loadIssue, projectId, null, [], true)`（今の新規作成と同じ。記録を書けないときの確認の小窓・確定手順を通る）。
    *   `#openFirstLoadable` に省略可の引数 `{ isUserOperation = false }` と戻り値（開いたか）を足す。偽（起動時・削除後）の動きは今のまま（`#enterCanvas`・確認しない作成）。真のときだけ `#settleAndEnter`・確認する作成を使う。

### 要件3: プロジェクトの作成・名前の変更・削除
*   `createProject()`：受理 → `#prepareLeave()`（失敗なら作らず `false`）→ `#commitTreeOnly(addProject(...))`（失敗なら `'writeFailed'` で `false`）→ `#createAndEnter(null, 新しいプロジェクト, null, [], true)` で「無題 1」を作って開く。戻り値は「作って切り替えたか」。作成の後に切り替えが中止された（確認の小窓で「いいえ」・確定手順の失敗）ときは、空のプロジェクトは残り、今のキャンバスのまま `false`（次にそのプロジェクトへ切り替えると「無題 1」が作られる）。
*   名前の変更：`renameNode` のまま（呼ぶのがプロジェクトの行の ✎ になるだけ）。
*   削除：`deleteNode(開いているプロジェクト)` は今の「開いているキャンバスを含む削除」（`#deleteOpenCanvases`）を通り、残ったプロジェクトのうち名前順の先頭（`resolveFirstProjectId(nextTree)`）へ、「切り替えたときに開くキャンバス」の決まり（そのプロジェクトの最後に開いていたキャンバスを先頭にした候補）で切り替える。最後のプロジェクトは今のまま `canDeleteContainer` で消せない。

### 要件4: 削除の後に開くキャンバス
*   `#deleteOpenCanvases(canvasIds, nextTree, fallbackParentId)` を `#deleteOpenCanvases(canvasIds, nextTree, { projectId, preferredId, fallbackParentId })` にし、手順(5)の候補を `#sortedSummaries()` 全部から `orderOpenCandidates({ tree: nextTree, canvasIds: …, projectId, preferredId })` に変える。
    *   キャンバス・フォルダの削除：`projectId` ＝ 消す物の属するプロジェクト（消す前の構成で求める）、`preferredId` ＝ `null`、`fallbackParentId` は今のまま（消した物の実際の親）。
    *   開いているプロジェクトの削除：`projectId` ＝ `resolveFirstProjectId(nextTree)`、`preferredId` ＝ そのプロジェクトの最後に開いていたキャンバス、`fallbackParentId` ＝ 同じプロジェクト（今と同じ）。
*   削除の書き込み・`#isSwitching`・保留と未保存の破棄と復元・確認しない作成（起動時・削除後の形）は今のまま。

### 要件5: ドラッグ
*   別のプロジェクトへ移せないのは `resolveDropParent` の規則（最初に決めること2）。上のプロジェクトの行へ落とす：`#canvas-project-bar` に `data-node-id`（開いているプロジェクトの識別子）を持たせ、`CanvasPalette.findRowIdAt` が一覧の中の行に加えてこの行も返す。`resolveDropParent(動かす物, プロジェクト)` はプロジェクトの直下を返す（今のプロジェクトの行へ落とすのと同じ。すでに直下なら `null`）。
*   `showDropTarget(id)` の `drop-target` をこの行にも当てる（`#applyDragClasses` が行の要素に加えて見る）。見た目は `.canvas-row.drop-target` と同じ（CSS に `#canvas-project-bar.drop-target` を足す）。
*   `CanvasListRowDrag` は変えない（照会の結果をそのまま使う）。
*   `CanvasNameRules.findMoveConflict` とその `canvas` の理由・知らせ `moveCanvasNameTaken`・`CanvasPalette` の文言は**残す**（将来、別のプロジェクトへの移動を足すときに使う。今は `resolveDropParent` が先に止めるので通らない）。`findMoveConflict` の JSDoc にその旨を書く。同じ親に同じ名前のフォルダの `moveFolderNameTaken` は今のまま。

### 要件6: プロジェクトごとの最後に開いていたキャンバス
*   保存の形：`CanvasStorage` の `meta` の新しいキー `projectLastOpenedKey: 'projectLastOpenedCanvasIds'`。値は「プロジェクトの識別子 → キャンバスの識別子」のオブジェクト（データベースの版は上げない）。口：`getProjectLastOpenedIds()`（無ければ `null`。検証は呼ぶ側）・`setProjectLastOpenedIds(ids)`。
*   `CanvasLibrary`：
    *   private `#projectLastOpenedIds`（`Map<string, string>`）。`start()` の読み出し（`getAllRecords` などと同じ `try`）で読み、失敗は他の読み出しと同じ `'unavailable'`。値は、プレーンなオブジェクトの自分のキーで値が文字列のものだけを使う（それ以外は空。検証は private static で持つ）。
    *   `#enterCanvas` の手順6で、入ったキャンバスの属するプロジェクトの値をメモリで更新し、`'unavailable'` でなければ書く（完了を待たない。失敗は `console.warn` だけで `issue` を立てない。REQ の指定）。書くのは構成にあるプロジェクトの値だけ（消したプロジェクトの値はここで落ちる）。消したキャンバスの値は、読むとき（`orderOpenCandidates` が一覧に無い識別子を候補にしない）に無視される。
    *   作業データ・取り消し/やり直し・書き出しには入れない。

### 要件7: 保存データをすべて消去する
*   **消し方**：データベースは消さず、ストアの中身を消す（`objectStore.clear()`）。理由：(1) データベースの削除はほかのタブの接続（`CanvasStorage` は `onversionchange` を扱わない）があると待たされ続ける。中身の消去は待たされない。(2) 版は1のまま残るので、開き直しの版の扱いが要らない。消した後の起動は「記録0件・構成無し・最後に開いていたキャンバス無し」で、今の起動の手順が「プロジェクト 1」と「無題 1」を作る（初めて開いたときと同じ）。
*   **保存先ごとの消す口**（保存先のモジュールに置く。IndexedDB・`localStorage` を呼ぶモジュールを増やさない）：
    *   `CanvasStorage.clearAll()`：`canvases`・`meta` の2つのストアを1つの readwrite のトランザクションで `clear()` する。`#db` が開いていれば**呼び出し時点で同期的に**トランザクションを作る（それより前に作られた書き込みは先に実行され、まとめて消える）。トランザクションを作ると同時に、この保存先を**閉じた**状態にし、以後の読み書き（`#runTransaction` を通るもの全部）は reject する（消した後に記録・構成・開閉・最後に開いていたキャンバスを書き戻させない保証の1か所）。`#db` が無い（起動時に開けなかった）ときは、先に閉じた状態にしてから `open()` を試し、開ければ同じく消す。`indexedDB` が使えない環境は、消すものが無いので閉じた状態にして成功とする。2回目の呼び出し（失敗の後の再試行）も消しにいく（消す処理は閉じた判定を通らない内部の口で行う）。失敗は reject。
    *   `UnderlayStorage.clearAll()`：同じ形（`underlays` のストア）。閉じた後の読み書きは reject（`UnderlayController` の書き込みは `await storage.open()` の後に口を呼ぶので、消去の後に呼ばれた書き込みは reject され、書き戻さない）。
    *   `PngSizeStorage.clear()`：`removeItem(PNG_SIZE_STORAGE_KEY)`。例外を投げず、消せたかを返す（失敗は `console.warn`）。
*   **`CanvasLibrary` の口**（書き足しは2つのメソッドと1つの印だけにする）：
    *   `beginErase()`：読み込み中・処理中なら `false`（`'unavailable'` でも受ける）。受けたら `#isBusy = true`・`#isErasing = true`・知らせを消し、保留中の自動保存（タイマーと `#pendingSaveCanvasId`）を破棄し、`#hasUnsaved = false`（消去は変更を捨てる明示の操作）にして通知、`true`。`#isErasing` の間は、`#scheduleSave` は何もしない（予約も未保存の印も立てない）、`#isCurrentWrite` は偽（書き込み中だった保存の結果で `'writeFailed'`・未保存を立てない）。処理中なので開く・新規作成などは受け付けない。ページ非表示時の `flushPendingSave()` は保留が無いので書かない。`hasUnsavedChanges()` は偽なので、読み込み直すときに `beforeunload` の確認が出ない（`main.js` は変えない）。
    *   `failErase()`：消去に失敗したときだけ呼ぶ。`#isErasing = false`・`#isBusy = false`・`issue` を `'unavailable'`（保存先は閉じていて、以後何も保存できないため。メモリ上だけで編集を続け、出力（JS）・出力（PNG）・インポート・もう一度の消去はできる）・`#hasUnsaved = true`（メモリ上の内容が保存先に残っているとは限らないため。離れるときに確認を出す）にして通知。
    *   成功のときは呼ばない（ページを読み込み直すまで消去中のまま）。
*   **消去の手順の持ち主**：新しいファイル `js/edit/SavedDataEraser.js`（DOM に触れず、何も import しない。依存は注入）。`eraseAll()`：
    1. 受理：注入の `getState()`（`canvasFileOperations.getState()`。ファイル操作の処理中を含む）の `loading`・`busy` が偽。でなければ何もせず `false`。
    2. 注入の `confirmErase()`（`CanvasPalette.confirmEraseSavedData()`。2段階の `window.confirm`。両方 OK で `true`）が真でなければ `false`（例外は `console.warn` して取りやめ）。
    3. `canvasLibrary.beginErase()` が偽なら `false`。
    4. **`await` を挟まずに** `canvasStorage.clearAll()` を呼ぶ（`beginErase` の後、同じ同期区間で消去のトランザクションを作る）。続けて `underlayStorage.clearAll()` と `pngSizeStorage.clear()` も呼ぶ（**各保存先の消去を最後まで試す**。キャンバスの記録の消去が失敗しても、下絵・幅と高さの消去は試す。REQ の「`'unavailable'` でも押せる。消せる物だけ消す」のため。`'unavailable'` はたいてい起動時に `CanvasStorage` を開けなかったときで、消去でも開けずに reject するが、`localStorage` の幅と高さや下絵は消せることがある）。呼び出しの同期の例外も、その保存先の失敗として扱い、残りの消去は続ける。
    5. 3つの結果をすべて待つ（`canvasStorage.clearAll()`・`underlayStorage.clearAll()` は reject なら失敗、`pngSizeStorage.clear()` は偽なら失敗）。1つでも失敗なら全体を失敗とする。
    6. 失敗なら（読み込み直さない）`canvasLibrary.failErase()` → 注入の `reportFailure()`（`canvasFileOperations.reportSavedDataEraseFailed()`）で `false`。すべて成功なら注入の `reloadPage()`（`window.location.reload()`）で `true`。reject しない。
    *   消した後の書き戻しを止める仕組み（`CanvasLibrary.beginErase`・`#isErasing` と、各保存先の閉じた状態）・消す順・失敗の扱いは、開発資料には書かず、それぞれの守る側のソースの JSDoc（`SavedDataEraser` のクラス JSDoc・`CanvasLibrary.beginErase`／`failErase`・各保存先の `clearAll`）に書く（憲法3章「決まりと手順はソースに書く」）。
*   **知らせ**：`FileNotice` の種類に `savedDataEraseFailed` を足す（`CanvasFileOperations` と `CanvasPalette` の2つの typedef をそろえる）。`CanvasFileOperations.reportSavedDataEraseFailed()` が立てて通知する（解除条件は今の通知と同じ）。文言「保存データを消去できませんでした。」は `CanvasPalette` の `FILE_NOTICE_MESSAGES` に足す。
*   **確認の小窓**：`CanvasPalette.confirmEraseSavedData()`（配線の有無によらず動く。`confirmOpenUnsaved` と同じ形）。1回目「ブラウザに保存しているキャンバス・プロジェクト・フォルダ・下絵・覚えている設定をすべて消去します。必要なキャンバスは、先に「出力（JS）」で書き出してください。消去しますか？」、OK なら2回目「本当に消去しますか？この操作は取り消せません。」。
*   **メニュー**：`MENU_DEFINITIONS` の「ファイル」の末尾に `SEPARATOR` と `item('eraseSavedData', '保存データをすべて消去する', null, null, undefined, { command: 'eraseSavedData', title: 'ブラウザに保存しているキャンバス・プロジェクト・フォルダ・下絵・覚えている設定をすべて消去します（取り消せません）' })`。押せる条件はインポートと同じ（`!isListLocked(fileState)`。`canManage` は見ない）。`MenuBarWiring` は定義の `command` が `commands` に無いと例外を投げるので、`main.js` の `commands.eraseSavedData` と同じタスクで足す。
*   **下絵（`UnderlayController`）**：変えない。消去の成功で読み込み直すので、メモリ上の下絵は初めに戻る。消去中・後の書き込みは保存先が閉じて reject される。失敗のとき（`'unavailable'` で続けるとき）は、下絵の書き込みが失敗すると今の通知 `underlaySaveFailed` が出る。

### 要件8: 変えないこと
*   新規作成・開く（ファイル）の置き場所（`#resolveCreationParentId`）、開く（ファイル）の［上書き］［リネーム］［キャンセル］、同じプロジェクトに同じ名前のキャンバスを置けない決まり、作業データ・スプライトJS・PNG出力・インポートの経路は触らない。図形の一覧のドラッグ（`ItemListRowDrag`・`ListDragRules`）は触らない。

### タスクの分け方（各タスクの終わりで `node --test` が `fail 0`、`node tools/check-rules.js` が終了コード0、画面が起動時にエラーにならない）
*   規則（タスク1・2）→ 覚え方（タスク3）→ 切り替え（タスク4）→ 作成・削除の後（タスク5）→ 表示（タスク6・7）→ 消去の口（タスク8・9）→ 消去の手順（タスク10）→ メニューとつなぐ所（タスク11）→ 開発資料（タスク12）。
*   規則・状態の形を変えるタスクは、それで落ちる既存のテストを同じタスクで直す。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/edit/`（手順・規則）、`./js/io/`（保存先）、`./js/palette/`（表示）、`./js/core/`（メニューの定義の規則）、`./js/main.js`（つなぐ所）、`./index.html`（画面・CSS）、`./test/`（テスト）
*   **関連する論理クラス**:
    *   `CanvasTreeRules`（更新：`buildCanvasTreeRows` の `projectId`（一覧の行の `kind` は `'folder'|'canvas'`）・`listProjects`・`orderOpenCandidates`・`resolveDropParent` の同じプロジェクトの判定）
    *   `CanvasNameRules`（JSDoc のみ：`findMoveConflict` の `canvas` の理由は今は通らない旨）
    *   `CanvasLibrary`（更新：`getState` の `project`・`projects`・`rows`、`#resolveOpenProjectId`、`#projectLastOpenedIds`、`switchProject`、`createProject` の切り替え、起動時・削除の後の候補（`orderOpenCandidates`）、`beginErase`・`failErase`）
    *   `CanvasStorage`（更新：`meta` の新しいキーの口・`clearAll`）、`UnderlayStorage`（更新：`clearAll`）、`PngSizeStorage`（更新：`clear`）
    *   `SavedDataEraser`（新規：消去の手順）
    *   `CanvasFileOperations`（更新：知らせ `savedDataEraseFailed`・`reportSavedDataEraseFailed`、typedef の注記）
    *   `CanvasPalette`（更新：プロジェクトの行・名前の変更と削除の小窓の共通化（一覧の行とプロジェクトの行）・`#createRow` のプロジェクト向けの分岐の削除・▾ の一覧・落とし先・`confirmEraseSavedData`・文言・typedef）
    *   `MenuItemRules`（更新：項目 `eraseSavedData`・押せる条件・ロックの説明）
    *   `main.js`（更新：`onSwitchProject`・保存先のインスタンスの保持・`SavedDataEraser` の生成・`commands.eraseSavedData`）
    *   `index.html`（更新：プロジェクトの行・▾ の一覧・覆いの HTML と CSS、`#canvas-list-panel` の直前のコメント、字下げの変数のコメント）

### 参照する責務
以後のタスク実行チャットは、この項目のみを責務情報源とする。
*   **憲法**：`.js` の先頭に単一の責務の JSDoc（3行以内）。編集で責務を逸脱しない（合わない機能は別ファイル）。クラス・関数・メソッド・データ構造に JSDoc。ファイルをまたぐ決まりは守る側の JSDoc、複数ファイルに書き足す手順は一覧・表を持つファイルのコメントに書く（開発資料に書かない）。変更対象として明示されたファイル以外は変えない。外部ライブラリ・ビルドツール・グローバル変数を足さない。
*   **層の地図（開発資料1章）**：
    *   `edit/`：`io/`・`core/` の機能を組み合わせる手順。DOM・操作モードを知らず、状態を持つ依存は注入で受け取る（実体は `main.js` が与える）。`core/` から使うのは規則のファイルだけ。
    *   `io/`：保存先（IndexedDB のキャンバスの記録・キャンバスの一覧の構成（プロジェクト・フォルダ・置き場所・開閉）と下絵の記録・`localStorage`）とファイルの読み書きのみ。
    *   `palette/`：自己完結する UI 部品（DOM 操作専任）。受け取るのは注入された値とコールバックのみ。**何も import しない**。
    *   `wiring/`：DOM の取得・購読の登録・同期の配線。判定・計算の規則は持たない。
    *   `core/`：状態を持たない規則の関数など。`core/` は `io/` を import しない。
*   **import してよい向き（表の該当行）**：`js/main.js -> js/edit/ js/io/ js/core/ js/palette/ js/wiring/`、`js/edit/ -> js/edit/`、`js/edit/ -> js/io/`（出元だけ：`CanvasFileOperations ShapeExtentReader CanvasLibrary ClipboardController ShapeInserter SnapshotAdapter`）、`js/io/ -> js/io/ js/core/`、`js/palette/ -> なし`、`js/wiring/ -> js/core/ js/edit/ js/palette/`。`edit/` 内の import は、`CanvasLibrary` が `CanvasTreeRules`・`CanvasNameRules` を、`CanvasNameRules` が `CanvasTreeRules` を import する形（ほかに1件の操作の手順が規則を import する形など）。**新しい `SavedDataEraser` は何も import しない**（表を変えない）。
*   **責務の持ち主（開発資料2章の該当行）**：
    *   キャンバスの一覧の木（プロジェクト・フォルダ・キャンバスの親子・並び・既定のプロジェクトへのみなし・落とし先）の規則 → `js/edit/CanvasTreeRules.js` だけ（構成の状態は `js/edit/CanvasLibrary.js` だけが持つ）。
    *   キャンバス・プロジェクト・フォルダの名前の正規化と同じ名前の判定・新しい名前の付け方 → `js/edit/CanvasNameRules.js` だけ。
    *   下絵の状態（どのキャンバスのものか・画像・位置・倍率・不透明度）とその保存先への読み書きの手順 → `js/edit/UnderlayController.js` だけ。
    *   画面の配置の値（領域の寸法・幅・高さ）→ `index.html` の `:root`・`body` のカスタムプロパティだけ。画面の配色（色の値）→ `index.html` の配色の定義（色だけを持つ `:root` のカスタムプロパティ）だけ。
    *   再描画・UI 同期のきっかけ → `js/main.js` の `renderCurrentState` と各 `sync*` 関数など（`wiring/` の配線のうち表示を同期するものは担当の表示を同期する購読を持つ）。
*   **ファイルの責務（先頭の責務定義の要旨）**：
    *   `CanvasLibrary`：キャンバス一覧の管理（起動時の復元・開く・新規作成・上書き・名前の変更・削除・切り替え処理・自動保存・保存失敗の状態）と、プロジェクト・フォルダの構成（置き場所・開閉）の状態とその操作。DOM に触れない。import は `DocumentSerializer`・`DocumentFileIO`（`toCanvasNameKey`）・`CanvasNameRules`・`CanvasTreeRules` のみ。`setTimeout`/`clearTimeout`/`Date.now`/`Math.random` 以外のブラウザ API を使わない。クラス JSDoc の「非同期保存と切り替えの順序の保証」「保存に失敗した変更の保持」「`#isSwitching`」「処理中の直列化」「公開メソッドの Promise（reject しない）」を守る。
    *   `CanvasTreeRules`：キャンバスの一覧の木の規則を状態を持たない関数として提供。DOM・保存先・名前の比べ方を知らず、何も import しない。構成の状態の持ち主は `CanvasLibrary`。
    *   `CanvasNameRules`：名前の規則を状態を持たない関数として提供。import は `CanvasTreeRules` だけ。
    *   `CanvasStorage`：IndexedDB へのキャンバス記録・最後に開いていたキャンバスの識別子・構成と開閉の読み書き。IndexedDB の API を呼ぶのは本モジュールと `UnderlayStorage` だけ。import を持たない。すべての読み書きは呼び出し時点で同期的にトランザクションを作る（書き込み順序の保証）。版を上げない。
    *   `UnderlayStorage`：下絵の記録（別のデータベース）の読み書き。import を持たない。
    *   `PngSizeStorage`：PNG 出力の幅・高さの `localStorage` への読み書き。`localStorage` の API を呼ぶ唯一のモジュール。例外を投げない。
    *   `UnderlayController`：下絵の状態の持ち主（本 REQ では変えない）。
    *   `CanvasFileOperations`：開く・インポート・出力の手順と、パレットの表示同期用の状態（`CanvasLibrary` の状態＋`busy`・`fileNotice` の合成）。DOM に触れない。
    *   `CanvasPalette`：キャンバスパレットの DOM 操作を担う自己完結 UI 部品。操作の実行・ロックの判定は注入されたコールバック・規則の関数へ委譲。文言の対応表（`ISSUE_MESSAGES`・`FILE_NOTICE_MESSAGES`・`TREE_NOTICE_MESSAGES`）はこのファイルにのみ持つ。名前は `textContent` のみで設定。
    *   `CanvasListRowDrag`（`wiring/`）：一覧の行のドラッグの進行。判定・計算は規則と注入された照会へ渡すだけ（本 REQ では変えない）。
    *   `MenuItemRules`（`core/`）：メニューの項目の定義と押せる/押せない・✓の規則、キャンバスの管理のロック（`isCanvasManageLocked`）。状態を持たず DOM に触れない。
*   **前例**：`Esc` と覆い → `js/palette/FillSettingsPanel.js` のクラス JSDoc の「■ 押下と覆い」「■ Esc」。プルダウンの見た目 → `index.html` の `.menu-dropdown`・`.menu-item`・`.menu-backdrop`・`.toolbar.is-menu-open`。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   2章「責務の持ち主」の木の規則の行を、今の形に合わせて直す（案）：「キャンバスの一覧の木（プロジェクト・フォルダ・キャンバスの親子・並び・既定のプロジェクトへのみなし・開いているプロジェクトの中身の行・プロジェクトの一覧の並び・開くキャンバスの候補の絞り込みと先頭への出し方・落とし先）の規則 → `js/edit/CanvasTreeRules.js` だけ（構成の状態と、開いているプロジェクトの求め方・プロジェクトごとの最後に開いていたキャンバスの覚え・候補の最終更新日時の新しい順の並べ方（`#sortedSummaries`）は `js/edit/CanvasLibrary.js` だけが持つ）」。
*   2章に1行足す（案）：「保存データをすべて消去する手順（受理・確認・消す順・失敗の扱い・読み込み直し） → `js/edit/SavedDataEraser.js`」。消去中の保存の止め方・閉じた状態などの仕組みは書かない（各ファイルの JSDoc に書く。タスク8〜10）。
*   1章の層の地図の `io/` の文言に、保存先のすべて消す口を足す（案）：「…保存先（…）の読み書きとすべて消す口とファイルの読み書き…」。
*   import の向きの表：変えない（`SavedDataEraser` は何も import しない。`edit/` 内の import の記述も変わらない）。

## 3. タスクリスト
*   [x] タスク1: 木の規則に照会を足し、落とし先を同じプロジェクトに限る（`listProjects`・`orderOpenCandidates`・`resolveDropParent`）
    *   **監査** : あり（規則の変更。移動の受理が変わる）
    *   **対象ファイル** :
        *   `./js/edit/CanvasTreeRules.js` :（更新）
        *   `./js/edit/CanvasNameRules.js` :（更新。JSDoc のみ）
        *   `./js/edit/CanvasLibrary.js` :（更新。JSDoc のみ）
        *   `./test/edit/CanvasTreeRules.test.js` :（更新）
        *   `./test/edit/CanvasLibrary.treeNodes.test.js` :（更新）
    *   **作業内容** :
        *   `listProjects({ tree, openProjectId })` を足す：`tree.projects` を `compareNodeNames` の順に並べ、`{ id, name, isOpen: id === openProjectId, deletable: canDeleteContainer(tree, id) }` の新しい配列を返す（引数を書き換えない）。typedef `CanvasProjectItem`（`id`・`name`・`isOpen`・`deletable`）を足す。JSDoc：プロジェクトの一覧（▾ の一覧・プロジェクトの行）の並びの1か所。
        *   `orderOpenCandidates({ tree, canvasIds, projectId, preferredId })` を足す：`canvasIds` を順のまま、`projectId` が文字列なら `resolveProjectId(tree, id) === projectId` のものだけ残し（`null` なら絞らない。起動時に使う）、`preferredId`（文字列でなければ無視）が残した中にあれば先頭へ移した新しい配列を返す。JSDoc：起動時・切り替えたとき・削除の後に開くキャンバスの候補の並べ方の1か所（起動時は `projectId: null`）。`canvasIds` は試す順（呼ぶ側が最終更新日時の新しい順に並べる。並べ方は `CanvasLibrary.#sortedSummaries`）。一覧に無い `preferredId`（消したキャンバス）は候補にならない。
        *   `resolveDropParent`：落とし先 `destination` を求めた後、`resolveProjectId(tree, destination) !== resolveProjectId(tree, draggedId)` なら `null` を足す（判定の順と JSDoc の「`null` になる場合」に「属するプロジェクトが違う（別のプロジェクトへは移せない）」を足す）。
        *   先頭の責務定義を3行以内のまま直す（「開いているプロジェクトの一覧の行・プロジェクトの一覧・開くキャンバスの候補」を加える。今の3行目「後のキャラクターエディタ…`listSubtree`」の趣旨は残す）。
        *   `CanvasNameRules.findMoveConflict` の JSDoc に「2. 属するプロジェクトが変わるとき」は、`CanvasTreeRules.resolveDropParent` が別のプロジェクトへの移動を落とせない判定にするため、今は `CanvasLibrary.moveNode` から通らない（将来別のプロジェクトへの移動を足すときのために残す）旨を書く（コードは変えない）。
        *   `CanvasLibrary.js` の JSDoc（クラス JSDoc の「■ プロジェクト・フォルダの操作」の「移動」と `moveNode` の JSDoc）に、別のプロジェクトへは移せない（`resolveDropParent` が `null`）ため `moveCanvasNameTaken` は今は立たない旨を書く（コードは変えない）。
        *   テスト（`CanvasTreeRules.test.js`）：`listProjects` の並び（名前順・数字は数として・同名は id 順）・`isOpen`・`deletable`（1つなら偽・2つ以上なら真）・引数を書き換えない。`orderOpenCandidates` の絞り込み（フォルダの中・置き場所の無いキャンバスのみなしを含む）・順を保つ・`preferredId` が先頭・別のプロジェクトの／一覧に無い／文字列でない `preferredId` は無視・該当が無ければ空・`projectId` が `null` なら絞らずに `preferredId` だけ先頭へ（起動時の今の並べ方と同じ結果）。`resolveDropParent` の別のプロジェクトのフォルダ・キャンバスの行・プロジェクトの上は `null`、同じプロジェクトの中は今のまま。
        *   テスト（`CanvasLibrary.treeNodes.test.js`）：「フォルダを別のプロジェクトへ移すと、中のキャンバスの場所も移る」「別のプロジェクトに同じ名前のキャンバスがあると移らず知らせ」を、別のプロジェクトへの `moveNode` は `false` で書かれず知らせも立たない（`resolveDropParent` も `null`）テストに直す。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク1を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク2: 一覧の行を開いているプロジェクトの中身だけにし、状態にプロジェクトの行と一覧を足す（`buildCanvasTreeRows`・`getState`）
    *   **監査** : あり（状態の形の変更・ファイルをまたぐ typedef）
    *   **対象ファイル** :
        *   `./js/edit/CanvasTreeRules.js` :（更新）
        *   `./js/edit/CanvasLibrary.js` :（更新）
        *   `./js/edit/CanvasFileOperations.js` :（更新。typedef の注記のみ）
        *   `./js/palette/CanvasPalette.js` :（更新。typedef のみ）
        *   `./test/edit/CanvasTreeRules.test.js` :（更新）
        *   `./test/edit/CanvasLibrary.tree.test.js`・`./test/edit/CanvasLibrary.treeCanvas.test.js`・`./test/edit/CanvasLibrary.treeNodes.test.js`・`./test/edit/CanvasLibrary.treeNames.test.js`・`./test/edit/CanvasLibrary.collapse.test.js` :（更新。`rows` を見ているもの・`project`／`projects` のテストを足すもの）
    *   **作業内容** :
        *   `buildCanvasTreeRows` に必須の `projectId` を足す：`projectId` がプロジェクトでなければ空配列。プロジェクトの行は出さず、そのプロジェクトの直下のフォルダ（名前順）→ キャンバス（名前順）を深さ0として、今の `emit` の決まり（閉じた入れ物の中を出さない・`ancestorIds` は直接の親が先頭でプロジェクトが最後・`isOpen`・`draggable`・`deletable`）で並べる。ほかのプロジェクトの中身は出さない。`projectId` 自身が `collapsedIds` にあっても無視して直下を出す（閉じた印を見るのはフォルダだけ。今の `emit` はプロジェクトにも `if (isCollapsed) return;` を当てるので、そのまま流用しない。`toggleNodeCollapsed` はプロジェクトを受け付けるので印が残るデータは実在しうるが、プロジェクトの行が無く開き直せない。REQ の「今覚えているプロジェクトの閉じた印は、残っていても害がない（使われないだけ）」）。JSDoc にこの旨を書く。typedef `CanvasTreeRow` の `depth`（開いているプロジェクトの直下が0）・`kind`（一覧の行にプロジェクトは来ないので `'folder'|'canvas'` に狭める）を直す。
        *   `CanvasLibrary`：private `#resolveOpenProjectId()` を足す（`resolveProjectId(this.#tree, this.#resolveCreationParentId())`。プロジェクトが無ければ `null`。JSDoc：開いているプロジェクトの1か所。別に状態を持たない理由）。`getState()` の `rows` に `projectId: this.#resolveOpenProjectId()` を渡し、`project`（`listProjects` の結果のうち `isOpen` の項目の `{ id, name, deletable }`。無ければ `null`）と `projects`（`listProjects` の結果）を足す（読み込み中は `null`・空配列）。typedef `CanvasLibraryState` に2つを足す。クラス JSDoc の「■ プロジェクト・フォルダの構成」に、一覧に出すのは開いているプロジェクトの中身だけで、開いているプロジェクトは開いているキャンバスの属するプロジェクト（状態を持たない）である旨を足す。
        *   `CanvasPalette.js` の typedef `CanvasLibraryState`・`CanvasTreeRow` を同じ内容にそろえる（`project`・`projects` を足す。`CanvasTreeRow` の `kind` を `'folder'|'canvas'` に狭める。「本クラスが直接読むのは」の列挙と、`#createRow` のプロジェクト向けの分岐の削除はタスク6で行う）。`CanvasFileOperations.js` の typedef `CanvasFileOperationsState` の「上記以外のプロパティ」の列挙に `project`・`projects` を足す。
        *   テスト（`CanvasTreeRules.test.js`）：今の `buildCanvasTreeRows` のテストを `projectId` 付きに直す（深さ0から・プロジェクトの行が無い・別のプロジェクトの中身が出ない・置き場所の無いキャンバスは一番目のプロジェクトのときだけ出る・`projectId` がプロジェクトでなければ空）。「閉じた印のあるプロジェクトでも中身が出る」テスト（`collapsedIds` に `projectId` を入れても直下のフォルダ・キャンバスが出る。中のフォルダの閉じた印は今のまま効く）を足す。
        *   テスト（`CanvasLibrary.*.test.js`）：`rows` を見ているテストを、開いているプロジェクトの中身だけ・深さ0からの期待値に直す（意図は変えない）。`project`・`projects`（名前順・`isOpen`・`deletable`・読み込み中は `null`・空）と、開くキャンバスを別のプロジェクトのものにすると `rows`・`project` がそのプロジェクトになるテストを足す。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク2を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク3: プロジェクトごとの最後に開いていたキャンバスを覚える（`CanvasStorage` の `meta` の新しいキー・`CanvasLibrary` の読み書き）
    *   **監査** : あり（保存の形の追加・起動時の読み出し）
    *   **対象ファイル** :
        *   `./js/io/CanvasStorage.js` :（更新）
        *   `./js/edit/CanvasLibrary.js` :（更新）
        *   `./test/edit/CanvasLibrary.collapse.test.js`・`./test/edit/CanvasLibrary.items.test.js`・`./test/edit/CanvasLibrary.overwrite.test.js`・`./test/edit/CanvasLibrary.tree.test.js`・`./test/edit/CanvasLibrary.treeCanvas.test.js`・`./test/edit/CanvasLibrary.treeNames.test.js`・`./test/edit/CanvasLibrary.treeNodes.test.js`・`./test/edit/InsertTarget.flow.test.js` :（更新。偽の保存先に2つの口を足すだけ）
        *   `./test/edit/CanvasLibrary.project.test.js` :（新規）
    *   **作業内容** :
        *   `CanvasStorage`：`STORAGE_CONFIG` に `projectLastOpenedKey: 'projectLastOpenedCanvasIds'` を足し（`databaseVersion` は1のまま）、JSDoc と型の注記に足す。`getProjectLastOpenedIds()`（`meta` の値。無ければ `null`。検証は呼ぶ側）・`setProjectLastOpenedIds(ids)`（`Object<string, string>` を書く）を足す（どちらも `#runTransaction` を通す）。先頭の責務定義（3行以内）に「プロジェクトごとの最後に開いていたキャンバス」を足す。
        *   `CanvasLibrary`：
            *   private `#projectLastOpenedIds = new Map()` を足す（JSDoc：プロジェクトの識別子 → そのプロジェクトで最後に開いていたキャンバスの識別子。消したプロジェクト・キャンバスの値が残っていても害が無い理由）。
            *   `start()` の読み出しの `try` に `getProjectLastOpenedIds()` を足す（失敗は他と同じ `'unavailable'`）。値は private static（例 `#readProjectLastOpenedIds(raw)`）で、プレーンなオブジェクトの自分のキーのうち値が文字列のものだけの `Map` にする（それ以外は空）。
            *   `#enterCanvas` の手順6で、`resolveProjectId(this.#tree, summary.id)` が `null` でなければその値を `summary.id` に更新し、`'unavailable'` でなければ private `#saveProjectLastOpened()`（`#saveCollapsed` と同じ形：構成にあるプロジェクトの値だけのオブジェクトを書く。完了を待たない。失敗は `console.warn` だけで `issue` を立てない）を呼ぶ。手順6の JSDoc・クラス JSDoc の「■ 切り替え処理」の手順6・「■ 起動時の復元」・「■ プロジェクト・フォルダの構成」の保存の形（`meta` の3キー目）を直す。
        *   8つのテストファイルの偽の保存先に `getProjectLastOpenedIds`（保持している値を返す。初めは `null`）・`setProjectLastOpenedIds`（保持する）を足す（既存のテストの期待値は変えない）。
        *   テスト（`CanvasLibrary.project.test.js` 新規。先頭に単一責務の JSDoc、偽の保存先・作る関数は今の `CanvasLibrary.treeNodes.test.js` の形にならう）：起動で開いたキャンバスのプロジェクトの値が書かれる・開く（`openCanvas`）で別のプロジェクトのキャンバスへ移るとそのプロジェクトの値が書かれ、元のプロジェクトの値も残る・書くのは構成にあるプロジェクトだけ・書き込みの失敗は `issue` を立てない・`'unavailable'` では書かない・起動時の読み出しの失敗は `'unavailable'`・壊れた値（配列・数・値が文字列でない項目）は使わない。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク3を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク4: プロジェクトの切り替え（`CanvasLibrary.switchProject`）
    *   **監査** : あり（切り替え処理の新しい入口。順序の保証に関わる）
    *   **対象ファイル** :
        *   `./js/edit/CanvasLibrary.js` :（更新）
        *   `./test/edit/CanvasLibrary.project.test.js` :（更新）
    *   **作業内容** :
        *   `#openFirstLoadable(candidates, loadDocument, fallbackParentId, { isUserOperation = false } = {})` にし、戻り値を `Promise<boolean>`（開いたか）にする。`isUserOperation` が偽なら今のまま（`#enterCanvas` で開き、読めなければ `#createAndEnter(loadIssue, fallbackParentId)`。常に `true`）。真なら、読めた候補は `return await this.#settleAndEnter(current, result.items, loadIssue)`、読めなければ `return await this.#createAndEnter(loadIssue, fallbackParentId, null, [], true)`。JSDoc を直す（真のときは呼ぶ側が先に `#prepareLeave` を済ませること・確定手順を通ること）。
        *   `switchProject(projectId)` を足す：
            *   受理：`#canAcceptOperation()`、`getContainerKind(this.#tree, projectId) === 'project'`（`NODE_KIND.PROJECT`）、`projectId !== this.#resolveOpenProjectId()`。受理しなければ何もせず `false`。
            *   `this.#treeNotice = null`・`#isBusy = true`・通知 → `#prepareLeave()` が偽なら `false` → 候補 `orderOpenCandidates({ tree: this.#tree, canvasIds: this.#sortedSummaries().map((s) => s.id), projectId, preferredId: this.#projectLastOpenedIds.get(projectId) ?? null })` を要約へ戻し → `#openFirstLoadable(候補, 保存先の getRecord で読む, projectId, { isUserOperation: true })` の結果を返す。例外は `console.warn` で `false`、`finally` で `#isBusy = false`・通知（`openCanvas` と同じ形）。reject しない。
            *   JSDoc：受理条件・中止条件（保存の失敗・確定手順の失敗・新しい記録を書けずに「いいえ」）・開くキャンバスの決まり（最後に開いていたキャンバス → 最終更新日時の新しい順に読めたもの → 無ければ直下に「無題 n」）・読めなかった候補があれば `'loadFailed'` を残す。
        *   `start()` の候補の並べ方（今は `lastOpened` を先頭にして残りを `#sortedSummaries()` の順に並べる3行）を、`orderOpenCandidates({ tree: this.#tree, canvasIds: this.#sortedSummaries().map((s) => s.id), projectId: null, preferredId: lastOpenedId })` を要約へ戻す形に置き換える（「先頭へ出す」処理を2か所に持たない。最後に開いていたキャンバスは全プロジェクトから選ぶ今の動きのまま。`lastOpenedId` が文字列でない・一覧に無いときに先頭へ出さないのも今と同じ）。「■ 起動時の復元」の JSDoc に、候補の並べ方は `orderOpenCandidates` である旨を足す。
        *   クラス JSDoc に「■ プロジェクトの切り替え（`switchProject`）」を足し、「■ 切り替え処理」の見出しの列挙（共通して通る操作）・「■ 処理中の直列化」・`#canAcceptOperation` の JSDoc・`#isBusy` の JSDoc にプロジェクトの切り替えを足す。
        *   テスト（`CanvasLibrary.project.test.js`）：最後に開いていたキャンバスへ切り替わる（要件6の流れ：A の a2 → B → A で a2）・覚えが無い／そのキャンバスが無い／読めないときは最終更新日時の新しいものから読めたもの（`'loadFailed'` が残る）・キャンバスが無いプロジェクトでは直下に「無題 1」ができる・記録を書けないときは確認し「いいえ」なら切り替えない・保存に失敗している間（`'writeFailed'` の保留）は切り替えない・開いているプロジェクト・プロジェクトでない識別子・読み込み中・処理中・`'unavailable'` は `false`・知らせが消える・切り替えた先のプロジェクトの値が覚えられる。起動時の候補の並べ方の置き換えは、該当する既存のテストが無い（起動時の復元のテストは `test/edit/CanvasLibrary.items.test.js` の1件だけで、記録1件・`lastOpenedId` が `null`）ため、起動時のテストを `CanvasLibrary.project.test.js` に足して確かめる：(a) 最後に開いていたキャンバスが最終更新日時の新しい順の先頭でなくても、それを先に開く、(b) それが別のプロジェクト（一番目のプロジェクトでない）のものでも開く（起動時は全プロジェクトから選ぶ）、(c) それが読めないときは新しい順に読めたものを開いて `'loadFailed'` が残る。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク4を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク5: ＋プロジェクトで作って切り替え、削除の後に開くキャンバスを同じプロジェクトから選ぶ（`createProject`・`deleteCanvas`・`deleteNode`）
    *   **監査** : あり（作成・削除の手順の変更）
    *   **対象ファイル** :
        *   `./js/edit/CanvasLibrary.js` :（更新）
        *   `./test/edit/CanvasLibrary.treeNodes.test.js` :（更新）
        *   `./test/edit/CanvasLibrary.treeCanvas.test.js` :（更新）
        *   `./test/edit/CanvasLibrary.project.test.js` :（更新）
    *   **作業内容** :
        *   `createProject()`：受理・知らせを消す・`#isBusy` のまま、`#prepareLeave()` が偽なら作らず `false` → `#commitTreeOnly(addProject(…))` が偽なら `false` → `#createAndEnter(null, 新しいプロジェクトの識別子, null, [], true)` の結果を返す。JSDoc・クラス JSDoc の「■ プロジェクト・フォルダの操作」を直す（作ったプロジェクトへ切り替えて「無題 1」を開く。切り替えが中止されたら空のプロジェクトは残り `false`）。
        *   `#deleteOpenCanvases(canvasIds, nextTree, { projectId, preferredId, fallbackParentId })` にし、手順(5)の候補を `orderOpenCandidates({ tree: nextTree, canvasIds: this.#sortedSummaries().map(…), projectId, preferredId })` から作る（`#openFirstLoadable` は今のまま `isUserOperation` 偽）。
        *   `deleteCanvas(id)` の開いているキャンバス：`{ projectId: resolveProjectId(this.#tree, id), preferredId: null, fallbackParentId: resolveParentId(this.#tree, id) }`（どちらも消す前の構成で求める）。
        *   `deleteNode(id)` の開いているキャンバスを含む場合：フォルダは `{ projectId: resolveProjectId(this.#tree, id), preferredId: null, fallbackParentId: resolveParentId(this.#tree, id) }`、プロジェクトは `const target = resolveFirstProjectId(nextTree)` で `{ projectId: target, preferredId: this.#projectLastOpenedIds.get(target) ?? null, fallbackParentId: target }`。
        *   JSDoc（`deleteCanvas`・`deleteNode`・`#deleteOpenCanvases`・クラス JSDoc の「■ 削除」）を直す：残りのキャンバスは同じプロジェクトの中から選び、別のプロジェクトへは飛ばない。開いているプロジェクトを消したときは名前順の先頭のプロジェクトへ、そのプロジェクトの最後に開いていたキャンバスを先頭にした候補で切り替える。
        *   テスト：`treeNodes` の「＋プロジェクト」のテストを「作って切り替え、そのプロジェクトに「無題 1」が開く・プロジェクトの書き込みと新しいキャンバスの書き込み」に直し、保存の失敗で作らない・プロジェクトの書き込みの失敗・確認の「いいえ」で空のプロジェクトが残り切り替えないを足す。`treeNodes` の「開いているキャンバスを含むフォルダ／プロジェクトを消すと…」を新しい決まりに直す（フォルダ：同じプロジェクトの残りの新しいもの。別のプロジェクトに新しいキャンバスがあってもそちらへ行かない。プロジェクト：名前順の先頭のプロジェクトの最後に開いていたキャンバス）。`treeCanvas` の「開いているキャンバスの削除で残りへ切り替わる」「何も残らなければ…」を、同じプロジェクトの中から選ぶ・同じプロジェクトに残らなければ（別のプロジェクトにキャンバスがあっても）消したキャンバスの親に「無題 n」ができる、に直す（または足す）。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク5を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク6: プロジェクトの行（表示・✎・🗑・落とし先）
    *   **監査** : あり（新しい画面の部品・ドラッグの落とし先）
    *   **対象ファイル** :
        *   `./index.html` :（更新）
        *   `./js/palette/CanvasPalette.js` :（更新）
        *   `./test/palette/CanvasPalette.test.js` :（更新）
    *   **作業内容** :
        *   `index.html`：`#canvas-list` の直前に `<div id="canvas-project-bar" class="canvas-project-bar">` ＝ `<button type="button" id="canvas-project-name" class="tool-btn canvas-project-name" aria-haspopup="menu" aria-expanded="false"><span class="canvas-project-caret">▾</span><span id="canvas-project-label" class="canvas-project-label"></span></button>`・`<button type="button" id="canvas-project-rename" class="tool-btn canvas-row-btn" title="名前の変更">✎</button>`・`<button type="button" id="canvas-project-delete" class="tool-btn canvas-row-btn" title="削除">🗑</button>` を置く。CSS：行は `.canvas-row` と同じ高さ（`--canvas-row-height`）・横並び・`flex: none`、名前のボタンは残りの幅・長い名前は省略（`.canvas-row-open` と同じ）・太字、`#canvas-project-bar.drop-target` は `.canvas-row.drop-target` と同じ見た目（色は既存の配色の変数だけを使う）。`#canvas-list-panel` の直前の HTML のコメントを今の形に直し（上にプロジェクトの行、一覧は開いているプロジェクトの中身だけの木＝フォルダ・キャンバスの2種類）、`:root` の `--canvas-row-indent-step` のコメントと `.canvas-row` の CSS のコメントの「プロジェクト0・その直下1…」を「開いているプロジェクトの直下0…」に直す。
        *   `CanvasPalette`：
            *   コンストラクタで `#canvas-project-bar`・`#canvas-project-name`・`#canvas-project-label`・`#canvas-project-rename`・`#canvas-project-delete` を解決する（欠ければ今と同じく `console.warn` に名前を足して配線しない）。✎・🗑 の `click` を配線する：押されたボタンを `blur()` し、`#projectInfo`（直近の `render` の `state.project` の控え。`null` なら何もしない）について、✎ は `#requestRename(id, 'project', 名前)`、🗑 は `#requestDelete(id, 'project', 名前, deletable)` を呼ぶ（下の共通のメソッド。今の一覧のプロジェクトの行と同じ文言・同じコールバック）。
            *   名前の変更と削除の小窓を共通にする（2章「要件1」）：`#handleListClick` の `'rename'`・`'delete'` の中身を、private の `#requestRename(id, kind, name)`（`window.prompt(RENAME_PROMPTS[kind] ?? RENAME_PROMPTS.canvas, name)` がキャンセルでなければ、キャンバスは `onRename(id, text)`、プロジェクト・フォルダは `onRenameNode(id, text)`）と `#requestDelete(id, kind, name, deletable)`（キャンバスは `キャンバス「<名前>」を削除しますか？この操作は取り消せません。` で OK なら `onDelete(id)`、プロジェクト・フォルダは `deletable` のときだけ今の `'project'`／フォルダの文言で OK なら `onDeleteNode(id)`）へ移し、一覧の行の ✎・🗑 も上のプロジェクトの行の ✎・🗑 もこの2つだけを呼ぶ（文言・小窓の処理を2か所に持たない）。文言は今のまま変えない。
            *   `#createRow` の使われなくなるプロジェクト向けの分岐を消す：入れ物の判定を `row.kind === 'folder'` にし、絵は `item-row-folder-icon` だけにする（`canvas-row-project-icon` の選び分けを消す。CSS の `.canvas-row-project-icon` は下端の帯の ＋プロジェクト が使うので残す）。`#createRow` の JSDoc・`CanvasPaletteActions` の `onToggle`・`onRenameNode`・`onDeleteNode`・`isManageLocked` の JSDoc の「プロジェクト・フォルダの行」の書き方を、一覧の行はフォルダ・キャンバスだけ、`onRenameNode`・`onDeleteNode` は一覧のフォルダの行と上のプロジェクトの行から呼ばれる、に直す。クラス JSDoc の「■ 操作」の `data-node-kind` の列挙（`'folder'`・`'canvas'`）と `'toggle'` の説明（フォルダの名前部分）も直す。
            *   `render(state)`：`state.project` から、ラベルの `textContent`・名前のボタンの `title` に名前（`null` なら空）、`#canvas-project-bar` の `dataset.nodeId`（`null` なら消す）、名前のボタンの `disabled`（`project` が `null` のとき真。▾ の一覧はタスク7）、✎ の `disabled`（ロック中か `project` が `null`）、🗑 の `disabled`（ロック中・`project` が `null`・`deletable` が偽）を書く。
            *   `findRowIdAt`：見つけた `[data-node-id]` の要素が一覧の中にあるか、`#canvas-project-bar` そのものなら、その識別子を返す。`#applyDragClasses`：`#canvas-project-bar` の `drop-target` を `dataset.nodeId === #dropTargetId` で当てる（`dragging` は当てない）。
            *   先頭の責務定義（3行以内）・クラス JSDoc（■ 操作・■ 行のドラッグの表示・■ 表示の規則）・typedef `CanvasLibraryState` の「本クラスが直接読むのは」の列挙（`project` を足す）を直す。
        *   テスト：偽のルートの `SELECTORS` に5つを足し（偽の要素に `dataset` を足す）、欠けると配線しない・名前を `textContent` で出す・`null` のときの空と押せない・ロック中と `deletable` 偽の 🗑・✎ の小窓のキャンセルで呼ばない／確定で `onRenameNode(projectId, text)`・🗑 の確認で `onDeleteNode(projectId)`・`findRowIdAt` がプロジェクトの行を返す（`document.elementFromPoint` の仮の値で）・`showDropTarget(projectId)` で行に `drop-target`、を確かめる。一覧の行にプロジェクトの行（`kind: 'project'`）を渡している今のテスト（行の子の並びに `canvas-row-project-icon` を期待するもの・プロジェクトの行の ✎・🗑 の小窓と文言・ドラッグできない行の例に使っているもの）は、フォルダの行に置き換えるか、同じ確かめを上のプロジェクトの行のテストへ移す（プロジェクトの行の名前の変更の小窓の文言「プロジェクト名を入力してください」と削除の確認の文言は、上のプロジェクトの行のテストで確かめる）。それ以外の今のテストの期待値は変えない。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク6を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク7: プロジェクトの一覧（▾）と切り替えのつなぎ
    *   **監査** : あり（新しい開閉の部品・キーの扱い・つなぐ所）
    *   **対象ファイル** :
        *   `./index.html` :（更新）
        *   `./js/palette/CanvasPalette.js` :（更新）
        *   `./js/main.js` :（更新）
        *   `./test/palette/CanvasPalette.test.js` :（更新）
    *   **作業内容** :
        *   `index.html`：`#canvas-list-panel` の中に `<div id="canvas-project-menu" class="menu-dropdown canvas-project-menu" role="menu" hidden></div>` と `<div id="canvas-project-backdrop" class="canvas-project-backdrop" hidden></div>` を置く。CSS：`.canvas-project-backdrop`（`position: fixed; inset: 0;`、`[hidden]` で `display: none`。前例 `.menu-backdrop`）、`.canvas-project-menu`（覆いより手前の `z-index`。`top`・`left`・`min-width` は JS が書く旨のコメント）、`.side-panel-column:has(#canvas-list-panel.is-project-menu-open) { z-index: 1000000; }`（開いている間だけ列の重なりを上げ、覆いが画面全体の押下を受ける。前例 `.toolbar.is-menu-open`）。HTML のコメントに一覧・覆いの役割を足す。
        *   `CanvasPalette`：
            *   `CanvasPaletteActions` に `onSwitchProject(id)`（必須。関数でなければ `Error`）を足す。
            *   コンストラクタで `#canvas-project-menu`・`#canvas-project-backdrop` を解決し（欠ければ配線しない）、名前のボタンの `click`（`blur()` してから開閉を反転）、覆いの `mousedown`（`preventDefault()` して閉じる）、一覧の `click` の委譲（`button[data-project-id]`。`disabled` は無視。開いているプロジェクトなら閉じるだけ、ほかは閉じてから `onSwitchProject(id)`）、`document` の capture の `keydown`（開いていない・`event.defaultPrevented`・`event.target` が `<dialog>` の中・`event.isComposing`・`Escape` 以外は何もしない。それ以外は `preventDefault()`・`stopPropagation()` して閉じる）を配線する。
            *   開いているか（`#isProjectMenuOpen`）を持つ。開く：直近の `render` の `state.projects` とロックから項目を作り（`button.menu-item[data-project-id]` ＝ `.menu-item-check`（`isOpen` なら ✓）＋ `.menu-item-label`（名前を `textContent`）。ロック中は `isOpen` 以外を `disabled`）、`#canvas-project-bar.getBoundingClientRect()` から `style.top`（下端）・`style.left`・`style.minWidth` を書き、一覧と覆いの `hidden` を外し、ルートに `is-project-menu-open`、名前のボタンに `aria-expanded="true"`。閉じる：その逆（一覧の中にフォーカスがあれば `blur()`）。
            *   `render`：開いていれば項目を作り直す。`state.project` が `null` なら閉じる。
            *   クラス JSDoc に「■ プロジェクトの一覧（▾）」（開閉・覆い・`Esc`・ロック中の見せ方・ドラッグ中は `click` が起きないので開かない）を足す。先頭の責務定義（3行以内）を直す。
        *   `main.js`：`new CanvasPalette(…, { … })` に `onSwitchProject: (id) => canvasLibrary.switchProject(id)` を足し、直前のコメントにプロジェクトの切り替えも `CanvasLibrary` へ渡すだけである旨を足す。
        *   テスト：偽の `document` に `addEventListener`（capture の `keydown` を記録）を足し、`onSwitchProject` が欠けると `Error`・2つの要素が欠けると配線しない・▾ で開いて項目が名前順で ✓ が開いているものだけ・ロック中は開いているもの以外が `disabled`・ほかの項目で閉じて `onSwitchProject(id)`・開いているものでは呼ばずに閉じる・覆いの `mousedown` で閉じる（`preventDefault`）・`Esc` で閉じて `preventDefault`／`stopPropagation`・閉じているときの `Esc` は何もしない・`isComposing` は見送る・`project` が `null` の `render` で閉じる、を確かめる。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク7を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク8: 保存先ごとのすべて消す口（`CanvasStorage.clearAll`・`UnderlayStorage.clearAll`・`PngSizeStorage.clear`）
    *   **監査** : あり（保存先の新しい口・閉じた後の読み書きの扱い）
    *   **対象ファイル** :
        *   `./js/io/CanvasStorage.js` :（更新）
        *   `./js/io/UnderlayStorage.js` :（更新）
        *   `./js/io/PngSizeStorage.js` :（更新）
        *   `./test/io/PngSizeStorage.test.js` :（更新）
    *   **作業内容** :
        *   `CanvasStorage`：private `#isClosed = false` を足す。`#runTransaction` の本体を、閉じた判定を持たない private の口（例 `#transact(storeNames, mode, operate)`。今の `#db` の判定・同期的なトランザクションの生成・Promise への包みはそのまま）へ移し、`#runTransaction` は「`#isClosed` なら reject（`CanvasStorage: すべて消去した後の読み書きは行えません。` の趣旨）」を足してそれを呼ぶ。`clearAll()` を足す：`indexedDB` が使えなければ `#isClosed = true` で resolve。`#db` があれば `#transact([canvasStoreName, metaStoreName], 'readwrite', …clear() を2つ)` を**同期的に**作ってから `#isClosed = true` にしてその Promise を返す。`#db` が無ければ `#isClosed = true` にしてから `open()`（`open()` は閉じた判定を見ない。接続を開くだけで書かない）の後に同じく作る（開けなければ reject）。2回目以降の呼び出しも同じく消しにいく。JSDoc：消すもの（記録・構成・開閉・最後に開いていたキャンバス（全体とプロジェクトごと））、データベースは消さず版は1のまま、閉じた後の読み書きの reject が消した後に書き戻させない保証であること、呼び出し時点で同期的にトランザクションを作るので先に作られた書き込みは先に実行されて消えること、使い手は `SavedDataEraser`（ほかの保存先の消去が失敗しても本メソッドは呼ばれ、本メソッドが失敗してもほかの保存先の消去は試される）。クラス JSDoc の「書き込み順序の保証」に1文足す。消した後の書き戻しを止める仕組み（閉じた状態）は開発資料に書かないので、この JSDoc に書くこと。
        *   `UnderlayStorage`：同じ形で `#isClosed`・`#transact`・`clearAll()`（`underlays` のストアの `clear()`）を足す。JSDoc も `CanvasStorage.clearAll` と同じ趣旨（消すもの・閉じた後の読み書きの reject が書き戻させない保証・使い手）を書く。`onversionchange` の扱いは変えない（閉じた後に `open()` し直されても `#runTransaction` が reject する）。
        *   `PngSizeStorage`：`clear()` を足す：`this.#getStorage().removeItem(PNG_SIZE_STORAGE_KEY)` を `try` の中で呼び、成功で `true`、例外は `console.warn` して `false`（投げない）。コンストラクタの `getStorage` の型に `removeItem` を足す。
        *   テスト（`PngSizeStorage.test.js`）：`clear` の後に `load` が512×512・`removeItem` が例外でも投げず `console.warn` して `false`・`getStorage` 自体が例外でも `false`。`CanvasStorage`・`UnderlayStorage` はテストを置かない（`indexedDB` に依存。今もテストは無い）。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク8を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク9: `CanvasLibrary` の消去の開始と失敗の戻し（`beginErase`・`failErase`）
    *   **監査** : あり（自動保存の止め方・保存に失敗した変更の扱いに関わる）
    *   **対象ファイル** :
        *   `./js/edit/CanvasLibrary.js` :（更新）
        *   `./test/edit/CanvasLibrary.erase.test.js` :（新規）
    *   **作業内容** :
        *   private `#isErasing = false` を足す（JSDoc：保存データの消去中か。真の間は自動保存を予約せず、書き込みの結果を状態へ反映しない）。
        *   `beginErase()` を足す（同期）：`#isLoading` か `#isBusy` なら `false`（`'unavailable'` でも受ける）。受けたら `#isBusy = true`・`#isErasing = true`・`#treeNotice = null`、保留中のタイマーを解除し `#pendingSaveCanvasId = null`・`#hasUnsaved = false`、通知して `true`。JSDoc：呼んだ直後（`await` を挟まずに）`CanvasStorage.clearAll()` を呼ぶこと（使い手は `SavedDataEraser`）、成功のときはページを読み込み直すまで消去中のままであること、`hasUnsavedChanges()` が偽なので読み込み直すときに `beforeunload` の確認が出ないこと。消去中に保存を止める仕組み（`#isErasing`）は開発資料に書かないので、この JSDoc とクラス JSDoc に書くこと。
        *   `failErase()` を足す（同期）：`#isErasing` でなければ何もしない。`#isErasing = false`・`#isBusy = false`・`#setIssue('unavailable')`・`#hasUnsaved = true`、通知。JSDoc：消去に失敗したとき（一部だけ消えたときを含む）だけ呼ぶ。保存先は閉じていて以後何も保存できないため `'unavailable'`（メモリ上だけで続け、出力・インポート・もう一度の消去はできる）。
        *   `#scheduleSave`：`#isErasing` なら何もしない（先頭の判定に足す）。`#isCurrentWrite`：`#isErasing` なら偽を足す。それぞれの JSDoc を直す。
        *   クラス JSDoc に「■ 保存データの消去（`beginErase`・`failErase`）」を足し、`CanvasIssue` の `'unavailable'` の説明に「保存データの消去に失敗した後」を足す。「■ 自動保存」の予約しない条件・「■ 保存に失敗した変更の保持」の未保存が偽に戻る条件／真になる条件・「■ 処理中の直列化」に消去を足す。`#isSwitching` の真にする箇所は変えない。
        *   テスト（`CanvasLibrary.erase.test.js` 新規。偽の保存先と作る関数は `CanvasLibrary.treeNodes.test.js` の形にならい、タスク3の2つの口も持たせる）：読み込み中・処理中は `false`・`'unavailable'` では受ける・受けたら `busy` が真で開く等を受け付けない・編集の直後（タイマー待ち）に受けるとその保存が書かれない（タイマーを進めても `putRecord` が呼ばれない）・受けた後の編集も保存しない・`hasUnsavedChanges()` が偽（保存に失敗していた変更があっても）・書き込み中だった保存が失敗しても `'writeFailed'` にならない・`flushPendingSave()` が書かない・`failErase` で `busy` 偽・`issue` が `'unavailable'`・`canManage` 偽・`hasUnsavedChanges()` 真・通知される・`failErase` を消去中でないときに呼んでも何もしない。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク9を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク10: 消去の手順（`SavedDataEraser` 新規）と、知らせ・確認の小窓
    *   **監査** : あり（新しい手順のファイル・ファイルをまたぐ順序）
    *   **対象ファイル** :
        *   `./js/edit/SavedDataEraser.js` :（新規）
        *   `./test/edit/SavedDataEraser.test.js` :（新規）
        *   `./js/edit/CanvasFileOperations.js` :（更新）
        *   `./test/edit/CanvasFileOperations.test.js` :（更新）
        *   `./js/palette/CanvasPalette.js` :（更新）
        *   `./test/palette/CanvasPalette.test.js` :（更新）
    *   **作業内容** :
        *   `SavedDataEraser`（先頭の責務定義：保存データをすべて消去する手順（受理・確認・消す順・失敗の扱い・読み込み直し）。DOM に触れず、何も import しない。依存は注入）：
            *   コンストラクタ `{ getState, canvasLibrary, canvasStorage, underlayStorage, pngSizeStorage, confirmErase, reloadPage, reportFailure }`（関数でない・オブジェクトでないものは `Error`）。
            *   `eraseAll()`（`Promise<boolean>`。reject しない）：2章「要件7」の手順1〜6のとおり。手順3の `beginErase()` と手順4の `canvasStorage.clearAll()` の呼び出しの間に `await` を挟まない（JSDoc に理由：消去を始めた後に作られる書き込みを残さない。`CanvasLibrary` の消去中は自動保存を予約しないが、保留を破棄してから消去のトランザクションを作るまでに書き込みを作らせないため同じ同期区間で行う）。続けて `underlayStorage.clearAll()`・`pngSizeStorage.clear()` も呼び、**各保存先の消去を最後まで試す**（キャンバスの記録の消去が reject しても、下絵・幅と高さの消去は試す。理由：REQ の「`'unavailable'` でも押せる。消せる物だけ消す」。`'unavailable'` はたいてい起動時に `CanvasStorage` を開けなかったときで、`canvasStorage.clearAll()` は開けずに reject するが、ほかは消せることがある）。それぞれの呼び出しの同期の例外もその保存先の失敗として扱い、残りは続ける。3つの結果をすべて待ち、1つでも失敗（reject・`clear()` の偽）なら全体を失敗とする（読み込み直さない）。失敗した保存先ごとに `console.warn`。
            *   クラス JSDoc：消す範囲（キャンバスの記録・構成・開閉・最後に開いていたキャンバス（全体とプロジェクトごと）・下絵の画像と位置・倍率・不透明度・PNG 出力の幅と高さ）・消した後の書き戻しを止める仕組み（`CanvasLibrary.beginErase` と各保存先の閉じた状態）・成功で読み込み直す理由（メモリ上の状態をすべて初めに戻し、初めて開いたときと同じ起動の手順で「プロジェクト 1」と「無題 1」を作らせる）・消す順と、どれかが失敗しても残りを試す理由・失敗の扱い（1つでも失敗なら読み込み直さず `failErase`＋知らせ。一部だけ消えた状態のまま `'unavailable'` で続け、もう一度の消去で残りを消しにいける。利用者が読み込み直したときの一部だけ消えた状態の扱いは5章の結論の要旨）・ほかのタブは扱わない。この仕組み・決まりは開発資料に書かない（開発資料には持ち主の行だけ）ので、このクラス JSDoc に書くこと。
        *   テスト（`SavedDataEraser.test.js`）：偽物で、読み込み中・処理中は確認も出さず `false`・確認のキャンセル（と例外）で何も呼ばず `false`・`beginErase` が偽なら消さない・`beginErase` の直後に同期的に `canvasStorage.clearAll` が呼ばれる（`beginErase` の偽物が印を立て、`clearAll` の偽物が呼ばれた時点で同じ同期区間かを確かめる。例：`beginErase` の後にマイクロタスクで立つ印がまだ立っていないこと）・成功で3つとも消して `reloadPage` を1回、`failErase`・`reportFailure` は呼ばない・キャンバスの消去の失敗（reject）でも下絵・幅と高さの消去は呼ばれ、`failErase`→`reportFailure`、`reloadPage` は呼ばない・キャンバスの消去の呼び出しが同期の例外を投げても下絵・幅と高さの消去は呼ばれて失敗・下絵の失敗でも幅と高さは消して失敗・幅と高さの失敗で失敗・どの失敗でも `failErase`・`reportFailure` は1回ずつ・どの失敗でも reject しない。
        *   `CanvasFileOperations`：typedef `FileNotice` の `kind` に `'savedDataEraseFailed'` を足し、`reportSavedDataEraseFailed()` を足す（`#notice = { kind: 'savedDataEraseFailed', fileName: null, skippedCount: 0 }` で通知。`busy` には触れない）。クラス JSDoc の「■ 通知の持ち方と解除条件」に1文足す。先頭の責務定義は3行以内のまま必要なら直す。
        *   `CanvasPalette`：`FILE_NOTICE_MESSAGES` に `savedDataEraseFailed: () => '保存データを消去できませんでした。'`、typedef `FileNotice` をそろえる。公開メソッド `confirmEraseSavedData()` を足す（配線の有無によらず動く。1回目「ブラウザに保存しているキャンバス・プロジェクト・フォルダ・下絵・覚えている設定をすべて消去します。必要なキャンバスは、先に「出力（JS）」で書き出してください。消去しますか？」が OK のときだけ2回目「本当に消去しますか？この操作は取り消せません。」を出し、両方 OK で `true`）。クラス JSDoc の「■ 操作」に足す。
        *   テスト：`CanvasFileOperations.test.js` に `reportSavedDataEraseFailed` で `fileNotice` が立ち通知されること、`CanvasPalette.test.js` に文言と、`window.confirm` の仮の値で2回の確認（1回目のキャンセルで2回目を出さず `false`・2回目のキャンセルで `false`・両方 OK で `true`・文面）を足す。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク10を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク11: メニューの「保存データをすべて消去する」とつなぐ所
    *   **監査** : あり（メニューの定義の追加とつなぐ所。`MenuBarWiring` が `commands` を確かめる）
    *   **対象ファイル** :
        *   `./js/core/MenuItemRules.js` :（更新）
        *   `./test/core/MenuItemRules.test.js` :（更新）
        *   `./js/main.js` :（更新）
    *   **作業内容** :
        *   `MenuItemRules`：「ファイル」の末尾に `SEPARATOR` と `item('eraseSavedData', '保存データをすべて消去する', null, null, undefined, { command: 'eraseSavedData', title: 'ブラウザに保存しているキャンバス・プロジェクト・フォルダ・下絵・覚えている設定をすべて消去します（取り消せません）' })` を足す。`resolveMenuItemStates` の `enabledById` に `eraseSavedData: listEnabled` を足し、JSDoc に「保存データをすべて消去するはインポートと同じ（読み込み中・処理中でない。`canManage` は見ない）」を足す。先頭の責務定義・`isCanvasManageLocked` の JSDoc の、ロックを共有する所の列挙に「キャンバスパレットのプロジェクトの行の ✎・🗑・プロジェクトの一覧の切り替え」を足す（先頭は3行以内のまま）。`MENU_DEFINITIONS` の JSDoc の「ボタンを持たずメニューの項目だけで行う」列挙に足す。
        *   テスト：「ファイル」の並び（末尾に区切りと `eraseSavedData`）・`command` の名前の数と並び（`eraseSavedData` を足す）・`command` を持つ項目の `title` の列挙・押せる条件（`isListLocked(fileState)` の否定と一致。`canManage` が偽でも押せる）を直す・足す。
        *   `main.js`：
            *   `new CanvasStorage()`・`new UnderlayStorage()`・`new PngSizeStorage()` を、それぞれ定数（例 `canvasStorage`・`underlayStorage`・`pngSizeStorage`）に入れてから今の注入先へ渡す（渡す先・順は変えない）。
            *   `PngExportWiring` の生成の後（`canvasPalette`・`canvasFileOperations` の後）に `const savedDataEraser = new SavedDataEraser({ getState: () => canvasFileOperations.getState(), canvasLibrary, canvasStorage, underlayStorage, pngSizeStorage, confirmErase: () => canvasPalette.confirmEraseSavedData(), reloadPage: () => window.location.reload(), reportFailure: () => canvasFileOperations.reportSavedDataEraseFailed() })` を足し、`import` を足す。コメント：手順の持ち主は `SavedDataEraser`、ここは生成と注入だけ。読み込み直すときの `beforeunload` の確認は、消去中の `hasUnsavedChanges()` が偽なので出ない（`beforeunload` の配線は変えない）。
            *   `MenuBarWiring` の `commands` に `eraseSavedData: () => savedDataEraser.eraseAll()` を足す。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク11を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク12: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
    *   **監査** : なし（資料の反映。全タスクの後の通しの監査で見る）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   本RESの「開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定」に記録した項目（各タスクで追記されたものを含む）を確認し、資料冒頭の記載基準に従って反映する。層の地図・責務の持ち主・ソースの引き方が変わるところだけ今の形を書き、ファイルの責務・決まり・手順・Phase の番号・経緯は書かない。import の向きの表を変えた場合は `node tools/check-rules.js` で確かめる。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止であるが、この最終タスクのみ明示的な例外とする（後続タスクが無く、資料の変更で他タスクの前提が動く危険が無いため）。
        *   完了後、本RESの「4. 詳細作業内容」のタスク12を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 木の規則に照会を足し、落とし先を同じプロジェクトに限る（`listProjects`・`orderOpenCandidates`・`resolveDropParent`）
*   **作業内容** :
    *   `CanvasTreeRules.js`：`listProjects`・`orderOpenCandidates`・typedef `CanvasProjectItem` を追加。`resolveDropParent` に「属するプロジェクトが違えば `null`」を追加（JSDoc も更新）。先頭の責務定義（3行以内）に「プロジェクトの一覧・開くキャンバスの候補」を追加。
    *   `CanvasNameRules.js`（`findMoveConflict` の JSDoc のみ）・`CanvasLibrary.js`（クラス JSDoc と `moveNode` の JSDoc のみ）：別のプロジェクトへは移せず `moveCanvasNameTaken` は今は立たない旨を記載。
    *   テスト：`CanvasTreeRules.test.js` に `listProjects`・`orderOpenCandidates` を追加、`resolveDropParent` の別プロジェクトのケースを直して追加。`CanvasLibrary.treeNodes.test.js` の別プロジェクトへの移動のテスト2件を「移せない・書かない・知らせなし」の1件に置き換え、別プロジェクトへ移していた2件（開いたまま・閉じたフォルダへ移す）は同じプロジェクト内の移動に直した。
    *   `node --test` は fail 0（pass 6145）、`node tools/check-rules.js` は合格。

### タスク2: 一覧の行を開いているプロジェクトの中身だけにし、状態にプロジェクトの行と一覧を足す（`buildCanvasTreeRows`・`getState`）
*   **作業内容** :
    *   `CanvasTreeRules.js`：`buildCanvasTreeRows` に `projectId` を追加。プロジェクトの行は出さず、直下のフォルダ→キャンバスを深さ0で並べる（`emit` を `emitChildren`／`emitFolder` に分け、プロジェクトの閉じた印は見ない）。プロジェクトでなければ空。typedef `CanvasTreeRow` の `kind`・`depth`・`ancestorIds`・`draggable`・`deletable` の記述を更新。
    *   `CanvasLibrary.js`：private `#resolveOpenProjectId()` を追加。`getState()` の `rows` に `projectId` を渡し、`project`・`projects` を追加（読み込み中は `null`・空）。typedef・クラス JSDoc（「■ プロジェクト・フォルダの構成」）を更新。`listProjects` を import。
    *   `CanvasPalette.js`（typedef のみ）・`CanvasFileOperations.js`（typedef の注記のみ）を更新。
    *   テスト：`CanvasTreeRules.test.js` の `buildCanvasTreeRows` を `projectId` 付きに書き直し（プロジェクトの閉じた印を無視する・別プロジェクトが出ない・置き場所の無いキャンバスは一番目のプロジェクトのみ・非プロジェクトで空）。`CanvasLibrary.tree.test.js` の期待値を深さ0・プロジェクトの行なしに直し、`project`／`projects` のテストを追加。`CanvasLibrary.treeNodes.test.js` の `rows` のプロジェクト数の確認を `projects` に直した（`treeCanvas`・`treeNames`・`collapse` は修正不要）。
    *   `node --test` は fail 0（pass 6148）、`node tools/check-rules.js` は合格。

### タスク3: プロジェクトごとの最後に開いていたキャンバスを覚える（`CanvasStorage` の `meta` の新しいキー・`CanvasLibrary` の読み書き）
*   **作業内容** :
    *   `CanvasStorage.js`：`STORAGE_CONFIG.projectLastOpenedKey: 'projectLastOpenedCanvasIds'` を追加（版は1のまま）。`getProjectLastOpenedIds()`・`setProjectLastOpenedIds(ids)` を追加（どちらも `#runTransaction`）。先頭の責務定義・JSDoc・型の注記を更新。
    *   `CanvasLibrary.js`：private `#projectLastOpenedIds`（`Map`）・`#saveProjectLastOpened()`（構成にあるプロジェクトの値だけを書く。完了を待たず、失敗は `console.warn` のみ）・private static `#readProjectLastOpenedIds(raw)`（プレーンなオブジェクトの自分のキーで値が文字列のものだけ）を追加。`start()` の読み出し `try` に `getProjectLastOpenedIds()` を追加（失敗は `'unavailable'`）。`#enterCanvas` の手順6で、入ったキャンバスの属するプロジェクトの値を更新し、`'unavailable'` でなければ書く。クラス JSDoc（構成の保存の形・切り替え処理の手順6・起動時の復元）・`#enterCanvas` の JSDoc を更新。
    *   テスト：8つのテストファイルの偽の保存先に2つの口を追加（既存の期待値は変更なし）。`CanvasLibrary.project.test.js` を新規作成（9件：起動・開くでの書き込み・元のプロジェクトの値の保持・構成にあるプロジェクトだけ・書き込みの失敗（非同期・同期例外）で `issue` なし・読み出しの失敗で `'unavailable'`・`'unavailable'` では書かない・壊れた値は使わない・正しい値の引き継ぎ）。
    *   `node --test` は fail 0（pass 6157）、`node tools/check-rules.js` は合格。

### タスク4: プロジェクトの切り替え（`CanvasLibrary.switchProject`）
*   **作業内容** :
    *   `CanvasLibrary.js`：`#openFirstLoadable` に `{ isUserOperation = false }` と戻り値 `Promise<boolean>` を追加（真なら `#settleAndEnter`・確認する `#createAndEnter(..., true)`、偽は今のまま常に `true`）。`switchProject(projectId)` を追加（受理 → `#prepareLeave` → 候補 → `#openFirstLoadable(..., { isUserOperation: true })`。`openCanvas` と同じ `try/catch/finally`）。private `#orderCandidates(projectId, preferredId)` を追加（`#sortedSummaries` の id を `orderOpenCandidates` で並べ要約へ戻す。起動時と切り替えの共通の1か所）。`start()` の候補の直書き3行を `#orderCandidates(null, lastOpenedId)` に置き換えた。`orderOpenCandidates` を import。クラス JSDoc に「■ プロジェクトの切り替え」を追加し、切り替え処理の列挙・「■ 起動時の復元」・「■ 処理中の直列化」・`#isBusy`・`#canAcceptOperation` の JSDoc を更新。
    *   テスト（`CanvasLibrary.project.test.js`）：偽の保存先の作り方に `createLibraryParts`・`createSwitchStorage` を追加。起動時（先頭でなくても開く・別プロジェクトでも開く・読めないとき・一覧に無い／無いとき）4件、`switchProject` 17件（最後に開いていたキャンバス・値の記録・覚えが無い／一覧に無い・覚えが読めない・先頭が読めない・全部読めない・空のプロジェクトで「無題 1」・書けず「いいえ」・書けず「はい」・保存失敗の保留で中止・編集の保存・受理しない場合・読み込み中・処理中・`'unavailable'`・知らせが消える・変更通知）を追加。
    *   `node --test` は fail 0（pass 6178）、`node tools/check-rules.js` は合格。

### タスク5: ＋プロジェクトで作って切り替え、削除の後に開くキャンバスを同じプロジェクトから選ぶ（`createProject`・`deleteCanvas`・`deleteNode`）
*   **作業内容** :
    *   `CanvasLibrary.js`：`createProject()` を「`#prepareLeave`（失敗なら作らず `false`）→ `#commitTreeOnly(addProject)`（失敗なら `false`）→ `#createAndEnter(null, 新プロジェクト, null, [], true)`」に変更。`#deleteOpenCanvases` の第3引数を `{ projectId, preferredId, fallbackParentId }` にし、候補をタスク4の `#orderCandidates(projectId, preferredId)`（内部で `orderOpenCandidates`）から作る。`deleteCanvas`・`deleteNode`（フォルダ）は消す前の構成の `resolveProjectId`、`deleteNode`（プロジェクト）は `resolveFirstProjectId(nextTree)` と `#projectLastOpenedIds` を渡す。各メソッドの JSDoc とクラス JSDoc（「プロジェクト・フォルダの操作」「削除」）を更新。
    *   テスト：`treeNodes`（＋プロジェクトを切り替え・書き込み2回に直し、プロジェクトの書き込み失敗・確認「いいえ」で空のプロジェクトが残る、フォルダ／プロジェクトの削除を新しい決まりに直し別プロジェクトへ飛ばない・最後に開いていたキャンバスが先頭になる、処理中のテストを2回目の書き込みに合わせて修正）、`treeCanvas`（同じプロジェクトから選ぶ・同じプロジェクトに残らなければ別プロジェクトにあっても親に「無題 1」）、`project`（保存失敗の保留で作らない・作ったプロジェクトの覚え・プロジェクトの削除先・フォルダの削除で別プロジェクトへ飛ばない）を追加。
    *   `node --test` は fail 0（pass 6188）、`node tools/check-rules.js` は合格。

### タスク6: プロジェクトの行（表示・✎・🗑・落とし先）
*   **作業内容** :
    *   `index.html`：`#canvas-list` の直前にプロジェクトの行 `#canvas-project-bar`（`#canvas-project-name`＝▾＋`#canvas-project-label`、`#canvas-project-rename`、`#canvas-project-delete`）を追加。CSS（`.canvas-project-bar`・`.canvas-project-name`・`.canvas-project-caret`・`.canvas-project-label`・`#canvas-project-bar.drop-target`）を追加し、使われなくなった `.canvas-row[data-node-kind="project"] .canvas-row-open` を削除（`.canvas-row-project-icon` は残す）。パネル直前の HTML のコメント・`.canvas-row` の CSS コメント・`--canvas-row-indent-step` のコメントを今の形に直した。
    *   `CanvasPalette.js`：プロジェクトの行の5要素を解決（欠ければ `console.warn` で配線しない）。✎・🗑 の `click` は `blur()` の後、`#projectInfo`（直近の `state.project` の控え）があれば共通の private `#requestRename`・`#requestDelete`（一覧の行の ✎・🗑 から移した小窓・文言）を `'project'` で呼ぶ。`#renderProjectBar` で名前（`textContent`・`title`）・`data-node-id`・3つのボタンの `disabled` を書く（▾ の一覧はタスク7）。`findRowIdAt` はプロジェクトの行も返し、`#applyDragClasses` は行へ `drop-target` を当てる。`#createRow` のプロジェクト向けの分岐を削除。先頭の責務定義・クラス JSDoc・typedef・各コールバックの JSDoc を直した。
    *   テスト（`CanvasPalette.test.js`）：偽の要素に `dataset`・`title`・`classList` を足し、5つの要素を `SELECTORS` へ。一覧の行のテストをフォルダ・キャンバスだけ（深さ0から）に直し、プロジェクトの行のテスト（欠けると配線しない・名前と `null` の空・ロックと `deletable`・✎ の小窓・🗑 の確認と `deletable` 偽・`project` が `null`・`drop-target`・`findRowIdAt`）を追加。
    *   `node --test` は fail 0（pass 6195）、`node tools/check-rules.js` は合格。

### タスク7: プロジェクトの一覧（▾）と切り替えのつなぎ
*   **作業内容** :
    *   `index.html`：`#canvas-project-backdrop`・`#canvas-project-menu`（`menu-dropdown canvas-project-menu`）を `#canvas-list-panel` の中（プロジェクトの行と一覧の間）に置き、CSS `.canvas-project-backdrop`（`fixed`・`inset: 0`・`[hidden]` で非表示）・`.canvas-project-menu`（`z-index: 2`）・`.side-panel-column:has(#canvas-list-panel.is-project-menu-open) { z-index: 1000000 }` を追加。パネル直前の HTML コメントに役割を追記。
    *   `CanvasPalette.js`：`onSwitchProject` を必須コールバックに追加（typedef・`@throws`・エラー文言）。2要素を解決（欠ければ警告して配線しない）。名前のボタンの `click`（`blur()` の後に開閉を反転）・覆いの `mousedown`（`preventDefault()` して閉じる）・一覧の `click` 委譲（`#handleProjectMenuClick`。`disabled` 無視、開いているものは閉じるだけ、ほかは閉じてから `onSwitchProject(id)`）を配線。private の `#openProjectMenu`・`#closeProjectMenu`・`#renderProjectMenuItems` と状態（`#isProjectMenuOpen`・`#projects`・`#isLocked`・`#rootElement`）を追加。`render` で開いていれば項目を作り直し、`project` が `null` なら閉じる。クラス JSDoc に「■ プロジェクトの一覧（▾）」を追加、先頭の責務定義（3行）を直した。
    *   `Esc` の受け手は、計画の「コンストラクタで配線」から変更し、**開くときに `document` の capture の `keydown` へ登録し、閉じるときに外す**形にした（常時購読を持たない。`document` が無い環境のテストが増えないため）。判定の中身（`defaultPrevented`・`<dialog>` の中・`isComposing`・`Escape` 以外は見送り、他は `preventDefault()`・`stopPropagation()` して閉じる）は計画どおり。
    *   `main.js`：`onSwitchProject: (id) => canvasLibrary.switchProject(id)` とコメントを追加。
    *   テスト（`CanvasPalette.test.js`）：偽の要素に `setAttribute`・`style`・`children`・`contains`・`getBoundingClientRect`、偽のルートに `classList`、`SELECTORS` に2要素、`createActions` に `onSwitchProject` を追加。新しい describe「プロジェクトの一覧（▾）」で、必須コールバックの欠け・2要素の欠け・開く（名前順・✓・位置・覆い・クラス）・閉じる・ロック中の `disabled`・項目の切り替え／開いているものは閉じるだけ／`disabled` 無視・覆いの `mousedown`・`Esc`（閉じる・見送り4種）・`render` の作り直しと `project` が `null` で閉じる・`project` が `null` のとき開かない、を確認。
    *   `node --test` は fail 0（pass 6205）、`node tools/check-rules.js` は合格。

### タスク8: 保存先ごとのすべて消す口（`CanvasStorage.clearAll`・`UnderlayStorage.clearAll`・`PngSizeStorage.clear`）
*   **作業内容** :
    *   `CanvasStorage`・`UnderlayStorage`：private `#isClosed` と、閉じた判定を持たない `#transact`（旧 `#runTransaction` の本体）を追加。`#runTransaction` は閉じていれば reject して `#transact` を呼ぶ形に変更。`clearAll()` を追加（`indexedDB` 無し→閉じて成功／`#db` あり→同期的に消去のトランザクションを作ってから閉じる／`#db` 無し→先に閉じて `open()` の後に消す）。JSDoc（消すもの・版1のまま・閉じた状態が書き戻させない保証・同期生成の順序・使い手 `SavedDataEraser`）とクラス JSDoc の「書き込み順序の保証」に1文を追記。
    *   `PngSizeStorage`：`clear()` を追加（`removeItem`、例外は `console.warn` して `false`）。`getStorage` の型に `removeItem` を追加。
    *   テスト（`PngSizeStorage.test.js`）：偽の保存先に `removeItem` を追加し、`clear` 後の `load` が512×512・`removeItem` 例外で `false`＋警告・`getStorage` 例外で `false` を追加。
    *   `node --test` は fail 0（pass 6208）、`node tools/check-rules.js` は合格。

### タスク9: `CanvasLibrary` の消去の開始と失敗の戻し（`beginErase`・`failErase`）
*   **作業内容** :
    *   `CanvasLibrary.js`：private `#isErasing` を追加。`beginErase()`（読み込み中・処理中なら `false`、受けたら `#isBusy`・`#isErasing`・知らせ消去・タイマーと `#pendingSaveCanvasId` の破棄・`#hasUnsaved = false`・通知）と `failErase()`（消去中でなければ何もしない。`#isErasing`・`#isBusy` を解き、`'unavailable'`・未保存を真にして通知）を追加。`#scheduleSave` は `#isErasing` なら何もせず、`#isCurrentWrite` は `#isErasing` なら偽。JSDoc（各メソッド・クラス JSDoc の「■ 保存データの消去」・自動保存の予約しない条件・未保存の条件・処理中の直列化・`CanvasIssue` の `'unavailable'`）を更新。
    *   テスト：`CanvasLibrary.erase.test.js` を新規作成（12件：読み込み中・処理中は `false`・`'unavailable'` で受ける・busy で他の操作を受けない・タイマー待ちの保存が書かれない・受けた後の編集を保存しない・未保存が偽・書き込み中の保存の失敗で `writeFailed` にならない・`flushPendingSave()` が書かない・`failErase` の状態と通知・失敗後に再度受ける・消去中でないときの `failErase` は何もしない）。
    *   `node --test` は fail 0（pass 6220）、`node tools/check-rules.js` は合格。

### タスク10: 消去の手順（`SavedDataEraser` 新規）と、知らせ・確認の小窓
*   **作業内容** :
    *   `SavedDataEraser.js` 新規：コンストラクタで依存8つを検査。`eraseAll()` は受理→確認（例外は `console.warn` して取りやめ）→`beginErase()`→`await` を挟まず3つの保存先の消去を呼ぶ（private `#attempt` が同期の例外・reject を失敗に畳み、各保存先を最後まで試す）→全結果を待つ→失敗なら `failErase()`＋`reportFailure()`、成功なら `reloadPage()`。`beginErase` 以降の予期しない例外（`reloadPage` が投げた等）は最外の `catch` が `failErase()`（private `#recoverFromUnexpected`。例外は `console.warn` に留める）と、未通知なら `reportFailure()` を呼んで `false`（reject しない）。クラス JSDoc に消す範囲・書き戻しを止める仕組み・読み込み直す理由・消す順と失敗時も試す理由・失敗の扱い・ほかのタブを扱わないことを記載。
    *   `CanvasFileOperations`：`FileNotice.kind` に `'savedDataEraseFailed'`、`reportSavedDataEraseFailed()` を追加（クラス JSDoc の通知の解除条件にも1文）。
    *   `CanvasPalette`：`FILE_NOTICE_MESSAGES.savedDataEraseFailed`・typedef・`confirmEraseSavedData()`（2段階 `window.confirm`）・クラス JSDoc「■ 操作」を追加。
    *   テスト：`SavedDataEraser.test.js` 新規（13件）、`CanvasFileOperations.test.js`・`CanvasPalette.test.js` に追加。
    *   `node --test` は fail 0（pass 6234）、`node tools/check-rules.js` は合格。

### タスク11: メニューの「保存データをすべて消去する」とつなぐ所
*   **作業内容** :
    *   `MenuItemRules.js`：「ファイル」の末尾に `SEPARATOR` と `eraseSavedData` の項目（`command: 'eraseSavedData'`・`title`）を追加。`resolveMenuItemStates` の `enabledById` に `eraseSavedData: listEnabled`。JSDoc（押せる条件・`MENU_DEFINITIONS` の「ボタンを持たない」列挙・`isCanvasManageLocked` の共有先の列挙・先頭の責務定義（3行のまま））を更新。
    *   `main.js`：`canvasStorage`・`underlayStorage`・`pngSizeStorage` の定数を追加して今の注入先へ渡した。`canvasPalette` の生成の後に `savedDataEraser`（`SavedDataEraser`）を生成（コメント付き）、`import` を追加、`commands.eraseSavedData: () => savedDataEraser.eraseAll()` を追加。
    *   テスト（`MenuItemRules.test.js`）：「ファイル」の並び・項目数（40→41）・`command` の名前（15個）・`title` の列挙（7つ）を直し、`eraseSavedData` の押せる条件（全8通りで `!isListLocked`、`canManage` 偽でも押せる）を追加。
    *   `node --test` は fail 0（pass 6237）、`node tools/check-rules.js` は合格。

### タスク12: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` に『開発資料の更新予定』の3項目を反映：(1) 1章 `io/` の文言に「すべて消す口」を追加。(2) 2章の木の規則の行を、開いているプロジェクトの中身の行・プロジェクトの一覧の並び・候補の絞り込みと先頭への出し方を含む形にし、`CanvasLibrary` が持つものに開いているプロジェクトの求め方・プロジェクトごとの最後に開いていたキャンバスの覚え・候補の最終更新日時順の並べ方を追加。(3) 2章に `SavedDataEraser` の行を追加（仕組みの詳細は書かず、各ファイルの JSDoc に任せた）。import の向きの表は変更なし。

### 通しの監査の指摘の修正（動きは変えない。コメント・JSDoc・テスト名・資料・RESのみ）
*   `SavedDataEraser.test.js` のテスト名を中身（failEraseの2回目は何もしない・reportFailureは1回だけ）に合わせた。タスク10の件数を13件に訂正。
*   `PROJECT_ARCHITECTURE.md`：木の規則の行の「候補の絞り込みと先頭への出し方」を「候補の選び方」に縮め、`SavedDataEraser` の行の括弧を消した。
*   `CanvasLibrary.js`・`CanvasPalette.js` のJSDoc：`#settleAndEnter`・`#openFirstLoadable`・`#createAndEnter`・`busy` の列挙にプロジェクトの切り替え・＋プロジェクト・保存データの消去を足した（呼び出し元を確認し、`#openFirstLoadable` には＋プロジェクトは通らないと明記）。`switchProject` の「空の切り替え先は構成に残らない」を、残らないのは新しい「無題 n」でプロジェクトは残る、と読める書き方に直した。`CanvasFileOperations.js` に同じ typedef の転送は無かった。
*   `index.html` のCSSコメント2か所（`.canvas-row`・行のドラッグ）を今の形に直した。

## 5. 懸念事項・要確認ポイント
*   **【関係する範囲】の外で読んだもの（計画立案時）**：`js/palette/FillSettingsPanel.js` のクラス JSDoc（`Esc` の capture の受け方と覆いの前例を、▾ の一覧の設計に使うため）、`js/palette/MenuBar.js` の覆いの JSDoc と `js/wiring/MenuBarWiring.js` の `commands` の確かめ（メニューの項目を足すときに `main.js` の `commands` を同じタスクで足す必要があるかを確かめるため）、`index.html` の `z-index` の CSS（右のパネルの列の重なりと前例の `.toolbar.is-menu-open` を確かめるため）、`test/edit/InsertTarget.flow.test.js` の偽の保存先（`CanvasLibrary` を生成するため、起動時の読み出しを足すと直す必要があるかを確かめるため）。
*   **別のプロジェクトへの移動の処理を残す**：`CanvasNameRules.findMoveConflict` の `canvas` の理由・知らせ `moveCanvasNameTaken`・`CanvasPalette` の文言は残し、別のプロジェクトへの移動は `CanvasTreeRules.resolveDropParent` が落とせない判定にして止める（REQ の「残すなら resolveDropParent の側で確かめる」に従う）。将来、別のプロジェクトへの移動を足すときにそのまま使える。今は通らないコードになる。
*   **プロジェクトごとの最後に開いていたキャンバスの書き込みの失敗**：REQ の指定どおり `console.warn` だけで `issue` を立てない。今の「最後に開いていたキャンバスの識別子」の書き込みの失敗は `'writeFailed'` を立てており、扱いが違う（覚えが古くても、切り替えたときに最終更新日時の新しいものが開くだけで、作品は失われないため）。起動時の読み出しの失敗は、ほかの読み出しと同じ `'unavailable'` にした。
*   **（タスク6）目視確認の推奨**：プロジェクトの行の見た目（名前の太字・長い名前の省略・▾ の位置・高さが一覧の行と同じか・行と一覧の間の隙間）と、行をプロジェクトの行へドラッグしたときの `drop-target` の見た目。▾ を押しても今は何も開かない（タスク7）。
*   **（タスク6）注意点**：プロジェクトの行に `data-node-id` を持たせたため `findRowIdAt` がこの行を返す（`CanvasListRowDrag` は変更なし）。この行の `mousedown` は `onRowPress` を呼ばない。タスク7で足す覆い・▾ の項目には `data-node-id` を使わないこと（項目は `data-project-id`）。
*   **消し方**：データベースは消さず、ストアの中身を消す（理由は2章「要件7」）。消した後もデータベース（版1・空）は残る。
*   **一部だけ消えた状態（今の結論）**：消す順は キャンバスの記録・構成など（`CanvasStorage`）→ 下絵 → PNG 出力の幅と高さ。**どれかの消去に失敗しても、残りの消去は最後まで試す**（REQ の「`'unavailable'` でも押せる。消せる物だけ消す」。`'unavailable'` はたいてい起動時に `CanvasStorage` を開けなかったときで、消去でも開けずに失敗するが、下絵や `localStorage` の幅と高さは消せることがある）。1つでも失敗したら読み込み直さず、知らせ「保存データを消去できませんでした。」を出し、`CanvasLibrary` を `'unavailable'`（メモリ上だけで続ける）にする。保存先は閉じたままなので、そのタブでは以後何も保存されない（出力（JS）で書き出すことはできる）。もう一度「保存データをすべて消去する」を押せば、残った物を消しにいく（各保存先の消去は2回目も消しにいく）。利用者が読み込み直したときの扱い：キャンバスの記録が消えて下絵だけ残った場合は、起動時の掃除（`UnderlayController` の一覧に無いキャンバスの下絵を消す働き）で消える。キャンバスの記録だけ残って下絵・幅と高さが消えた場合は、残ったキャンバスが下絵の無い状態・幅と高さが初期値で開く（消すよう求められた物が消えているだけで、キャンバスの記録は食い違わない）。幅と高さだけが残る場合はそのまま残る。どの組み合わせでも、読み込み直した後に壊れた状態にはならない。
    *   失敗の後に `'unavailable'` の文言「このブラウザでは保存できません。再読み込みすると編集内容は失われます。」が消去の失敗の知らせと並んで出る（理由の言い方が実際と少し違う）。保存できない状態であることは事実のため、**今の文言のままとする**。目で見た並び方は下の「目視確認の推奨」で確かめてほしい。
*   **消去中の編集**：消去を始めてから読み込み直すまで（短い間）に行った編集は保存しない（消去は変更を捨てる明示の操作のため）。読み込み直しの `beforeunload` の確認は出ない。
*   **▾ の一覧の重なり**：右のパネルの列の重なりを上げるのに CSS の `:has()` を使う（今の主要なブラウザは対応）。使えない古いブラウザでは、覆いがツールバーなど列より手前の物を覆えず、そこを押しても一覧が閉じないことがある（一覧の項目・`Esc`・列の中の押下では閉じる）。
*   **開いているキャンバスを消してから切り替えが終わるまで**：開いているプロジェクトは開いているキャンバスから求めるため、この間に `getState()` が呼ばれると一番目のプロジェクトが出る（今もこの間はキャンバス名が「読み込み中…」になる区間で、通知はこの区間では起きない）。目で見て問題が無いか、テストプレイで確かめてほしい。
*   **`'unavailable'` のときの ▾**：一覧は開けるが、プロジェクトはメモリ上の「プロジェクト 1」だけなので、選べる物は無い（ほかの項目があっても押せない見せ方にする）。
*   **（タスク3）** プロジェクトごとの値は覚えるだけで、まだ使われない（`orderOpenCandidates` への接続はタスク4・5）。起動時の候補の並べ方も今のまま（タスク4以降で `orderOpenCandidates` に置き換える）。偽の保存先の2つの口は `this` の自分のプロパティ `projectLastOpenedIds` で値を保持する形にした（各ファイルの `state` に手を入れないため）。
*   **（タスク4）** `switchProject` は呼ぶ口がまだ無い（つなぎはタスク7）。`getContainerKind` の比較は `NODE_KIND` を import せず文字列 `'project'` で行った（`NODE_KIND.PROJECT` と同じ値）。`switchProject` の読めた候補は `#settleAndEnter`（確定手順）を通るため、「読めない候補があって開けた」ときの `'loadFailed'` は `#enterCanvas` の `loadIssue` で残る。
*   **プロジェクトの閉じた印**：プロジェクトの行が木から無くなるため使われなくなる。覚えている印はそのまま残る（害は無い）。害が無いように、`buildCanvasTreeRows` は開いているプロジェクト自身の閉じた印を無視して直下を出す（今の `emit` を流用すると一覧が空になり、開き直す三角も無いため。タスク2）。
*   **（タスク7）目視確認の推奨**：▾ を押して一覧が名前順・開いているものに ✓ で出るか、一覧の位置（プロジェクトの行の真下・幅が行以上）、覆いが画面全体（ツールバー・キャンバス・ステータスバー）の押下を受けて閉じるか、`Esc` で閉じるか（選択解除などが起きないか）、重なり（右のパネルの列より手前に一覧が出るか）、ロック中（処理中）の項目の見え方。
*   **（タスク7）注意点**：`Esc` の購読は開いている間だけ（開くと登録・閉じると解除）。項目は `data-project-id` を使い `data-node-id` を使わない。`switchProject` の戻りは待たない（`onSwitchProject` は `void` で呼ぶ）。
*   **（タスク9）** `beginErase()` は呼ぶ所がまだ無い（つなぎはタスク10・11）。`failErase()` 後の `#isBusy` は偽に戻るが `'unavailable'` なので `#canAcceptOperation` は偽のまま（もう一度の消去は `beginErase()` が受ける）。消去中に書き込み中の保存が成功した場合も `#isCurrentWrite` が偽なので `#hasUnsaved` は触れない（`beginErase` で既に偽）。
*   **ほかのタブ**：同時に開いているほかのタブの保存が、消去の後に書き戻すことは扱わない（今の方針どおり）。
*   **使われなくなるプロジェクトの行向けの分岐**：一覧からプロジェクトの行がなくなるため、`CanvasPalette.#createRow` のプロジェクト向けの分岐（入れ物の判定・プロジェクトの絵）は消す（タスク6）。名前の変更の小窓の `RENAME_PROMPTS.project` と削除の確認の `'project'` の分岐は、一覧の行と上のプロジェクトの行で共通の private メソッドへ移し、上のプロジェクトの行から使う（同じ文言・処理を2か所に持たない）。`CanvasLibrary` の `renameNode`・`deleteNode` のプロジェクトの分岐は、上のプロジェクトの行から呼ばれるのでそのまま。下端の帯の ＋プロジェクト がプロジェクトの絵（`.canvas-row-project-icon`）を使うので、その CSS は残す。
*   **起動時の候補の並べ方を共通にする**：起動時の「最後に開いていたキャンバスを先頭にし、残りは新しい順」は、新しい `orderOpenCandidates` の `projectId: null`（絞らない）と同じ結果になるので、`CanvasLibrary.start()` の直書きをこの関数の呼び出しに置き換える（タスク4。該当する既存のテストが無いため、起動時のテストを `CanvasLibrary.project.test.js` に足して確かめる）。起動時は今までどおり全プロジェクトから選ぶ（最後に開いていたキャンバスのプロジェクトが開く。REQ の「起動時は今までどおり」）。
*   **目視確認の推奨（テストプレイ）**：①上のプロジェクトの行の見た目（太字・長い名前の省略・✎・🗑 の並び）と、▾ の一覧がメニューのプルダウンと同じ見た目で行のすぐ下に開くこと・ツールバーや他のパネルの手前に出ること。②上のプロジェクトの行へのドラッグで落とし先が目立つこと。③開いているキャンバスを消してから次のキャンバスが開くまでの一瞬の見え方（上の「開いているキャンバスを消してから切り替えが終わるまで」）。④保存データの消去に失敗したときの知らせ欄で、「保存データを消去できませんでした。」と `'unavailable'` の文言「このブラウザでは保存できません。再読み込みすると編集内容は失われます。」が並んで出る見え方（ふだんは起こしにくい。ブラウザの設定でサイトの保存を禁じたときなど、起動時に `'unavailable'` になる状態で消去を押すと出ることがある）。
*   **（タスク10）** `SavedDataEraser` を呼ぶ所・`confirmErase`/`reloadPage`/`reportFailure` の注入はタスク11（`main.js`）。`beginErase` の後に予期しない例外が出た場合（通知リスナー・`reloadPage`・失敗時の `failErase`／`reportFailure` が投げた等）は、最外の `catch` で `failErase()` を呼んで消去中のまま固まらないようにし（消去中でなければ何もしない）、まだ知らせていなければ `reportFailure()` も呼ぶ（二重には呼ばない）。これらの呼び出し自体の例外は `console.warn` に留め、`eraseAll` は reject せず `false`。
*   **（タスク11）目視確認の推奨**：「ファイル」メニューの末尾に区切りと「保存データをすべて消去する」が出るか、処理中・読み込み中に押せないか、押して2段階の確認の後にページが読み込み直され（「ページを離れますか」が出ない）、プロジェクト 1・無題 1 から始まるか。`SavedDataEraser` はコンストラクタで依存を検査するため、`main.js` の注入の名前を変えるときは合わせること。
