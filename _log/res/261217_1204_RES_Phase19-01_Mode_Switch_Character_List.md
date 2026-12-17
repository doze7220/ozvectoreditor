# RES: 作業計画・作業レポート (Phase 19-01) : モードの切り替えとキャラクターの一覧
* 参照元REQ: `./_log/req/261217_1150_REQ_Phase19-01_Mode_Switch_Character_List.md`

## 1. 作業目的
ベクターエディタと、キャンバスを組み合わせて1つのキャラクターを作る「キャラクターエディタ」を、モードとして切り分ける。この作業では、モードの切り替え・キャラクターエディタの空の画面・プロジェクトの共有・キャラクターの一覧（作る・開く・名前の変更・削除）・ブラウザ内への保存までを作る。パーツを置く機能は後の作業で足すので、足す場所がひと目で分かる形にする。今ある作業データの保存先・形式・版には手を入れない。

## 2. アーキテクチャ設計

### 最初に決めること：2つのモードの分け方

#### (1) キャンバス要素は分ける（`<canvas id="character-canvas">` を別に置く）

| 材料 | 分ける（採用） | `#editor-canvas` を共用する |
| --- | --- | --- |
| マウスの購読 | `InputTracker`（`mousemove`・`mousedown`・`click`・`dblclick`・`mouseleave`・`wheel`）と `CanvasCursorTracker` は自分の要素にだけ付く。隠した要素へはマウスが届かないので、止める仕組みが要らない | 2つの入力の部品が同じ要素を取り合う。全ハンドラに門が要る |
| モードを戻したとき | それぞれのモデル・`ViewTransform`・キャンバスがそのまま残り、何も戻さなくてよい | 戻るたびに描き直し、カーソルの形（`style.cursor`）も当て直す |
| 大きさ | `visibility: hidden` で隠せば `clientWidth` が保たれる。キャラクターエディタの間のプロジェクトの切り替えでも、`resetViewToCenter` の中心がずれない | 問題にならない |
| 手間 | 定規2本も別に置く | 描画の呼び分けが `main.js` に入る |

*   定規も同じ理由で別に置く（共用すると、キャラクターエディタの間のプロジェクトの切り替え → `resetView` → `renderRulers` が、出ている定規を上書きする）。左上の角 `#ruler-corner` は何も描かないので共用。
*   読み込み中の覆い `#canvas-loading-cover` は共用し、`syncLoadingCover` は変えない（切り替えられるのは読み込みの後だけ）。

#### (2) 今のモードでないほうの購読を働かせない仕組み
今のモードの持ち主 `EditorModeState` の照会を、`document`・`window` を購読する部品へ `() => boolean` で注入する。部品はモードの名前を知らず「今、自分が働いてよいか」だけを聞く。

| 購読 | 扱い |
| --- | --- |
| `KeyboardShortcuts`（`keydown`） | モードごとに1つずつ生成する（計2つ）。第3引数 `{ mode, isActive }`。`isActive()` が偽なら `#handleKeyDown` の一番初めで返る（`preventDefault` もしない） |
| `InputTracker` の `keydown`（`Space`） | 第7引数の補助 `isEditorActive` が偽なら何もしない |
| `InputTracker` の `keyup`（`Space`）・`blur`・`mouseup` | **止めない**。押したまま切り替えて切り替え先で離すと、止めた側に「押している」が残るため。離す側の処理は控えを解くだけ |
| `DragTracker` の `window` の購読 | 止めない。セッションの無い間は何もしない。ドラッグ中は切り替わらない |
| `ModifierKeyTracker`・`AltKeyGuard` | 止めない。キーの物理的な状態の控えと、ブラウザのメニューへフォーカスが移るのを防ぐもので、どちらのモードにも要る |
| `UnderlayWiring`（`paste`） | `isActive` が偽なら何もしない（`preventDefault` もしない） |
| `FileDropWiring` | `isActive` が偽でも `preventDefault` は今のまま行い（ブラウザがファイルを開くのを防ぐ）、帯を出さず・取り出さず・読まない |
| キャンバス要素の購読 | 要素を分けて隠すので止めない |
| キャラクター側の `CharacterInputTracker`（`Space`） | 同じ形（`keydown` だけ `isActive` を見る。`keyup`・`blur` は見ない） |

*   ボタン・欄のクリックは、隠した要素に届かないので止めない。描き直しの購読（`displayState.onChange`・`resize`）も止めない（隠れている間も最新にしておき、戻ったときに直す物を無くす）。

#### (3) 画面の出し分け
*   **今のモードの持ち主**：`js/core/EditorModeState.js` だけ。**出し分けのきっかけ**：`js/wiring/EditorModeWiring.js` が `body` のクラス `is-character-mode` を付け外しする1か所だけ（呼ばれるのは、生成のときの1回と `EditorModeState.onChange`）。JSは要素を1つずつ隠さない。
*   **どちらのモードの物か**は `index.html` の要素の属性に書き、CSSの塊1つで隠す。

| 属性 | 隠し方 | 付ける物 |
| --- | --- | --- |
| `data-mode-only="vector"`／`"character"` | `display: none`（場所を詰める） | `#menu-bar`、オプションバーの行、ステータスバーの左側、`#view-outline-toggle`・`#view-underlay-toggle`、倍率のまとまり、キャラクター側の同じ物、案内 |
| `data-mode-only-keep-size="vector"`／`"character"` | `visibility: hidden`（大きさを保つ） | 2つのキャンバス、定規4本、左のツールバー2つ、右のパネルの列2つ、`#window-dev-panel`（ベクターだけ） |

```css
body.is-character-mode [data-mode-only="vector"], body:not(.is-character-mode) [data-mode-only="character"] { display: none; }
body.is-character-mode [data-mode-only-keep-size="vector"], body:not(.is-character-mode) [data-mode-only-keep-size="character"] { visibility: hidden; }
```

*   右のパネルの列を `visibility` で隠すのは、`SidePanelWiring` の高さの実測・折りたたみ・スクロール位置を保つため（`Tab` の前例と同じ）。
*   共用する物：上端の `header#toolbar`、ステータスバーの背景・グリッドのボタン（`#view-toggle-group`）・スナップ（`#unit-snap-group`）。この3つの設定は2つのモードで共通なので、今の `DisplayWiring` がそのまま同期する。名前・座標・グリッドの間隔・倍率・リセットは値がモードごとに違うので、要素を分ける。

### 次に決めること：キャラクターの保存の形と手順

#### 保存先と記録の形
*   `js/io/CharacterStorage.js`。データベース `oz-vector-editor-characters`（版1）。今の2つのデータベースには触れない（版を上げると、`onversionchange` を扱わない古いタブの自動保存を巻き込む。`UnderlayStorage` と同じ理由）。
    *   ストア `characters`（`keyPath: 'id'`）：記録1件ずつ。
    *   ストア `meta`：キー `lastOpenedCharacterIds`（プロジェクトの識別子 → 最後に開いていたキャラクターの識別子のオブジェクト）。
*   記録：`{ id, name, projectId, updatedAt, document }`。`id` は `character-<Date.now()の36進>-<乱数8文字>`。
*   中身 `document`：`{ format: 'oz-vector-editor-character', version: 1, parts: [] }`。形・版・読み取りの持ち主は `js/io/CharacterSerializer.js` だけ。

| 記録の値 | 読み取り（`CharacterSerializer.readRecord`） |
| --- | --- |
| 記録・`document` がプレーンなオブジェクトでない、`id`・`name` が空でない文字列でない | 読めない（`null`） |
| `document.format` が違う、`version` が整数でない・1未満・1より大きい | 読めない（新しい版の記録を古いエディタが壊さないため） |
| `projectId` が文字列でない | 空文字列で読む（構成に無いので一番目のプロジェクトのものになる） |
| `updatedAt` が有限の数でない | 0 で読む |
| `parts` が無い | 空の並びで読む |
| `parts` があって配列でない | 読めない |
| `parts` の要素 | この作業では中身を解釈せず、並びのまま持つ |

読めない記録は `console.warn` して一覧に出さず、保存先からは消さない・書き換えない。

#### メモリの持ち方（`js/edit/CharacterLibrary.js`）
*   読めた記録は `document` ごとメモリに持つ（中身はパーツの並びだけで小さい）。これで、プロジェクトの切り替えに追いつくときに保存先の読み出しを待たずに済み、保存に失敗した中身もメモリに残るので、どの切り替えでも変更を失わない。
*   持つ状態：`#records`（Map）・`#openId`・`#enteredProjectId`・`#lastOpenedIds`・`#projects`／`#projectId`（`CanvasLibrary` の状態の控え）・`#dirtyIds`（まだ書いていない変更のある識別子）・`#failedIds`（書き込みに失敗して、まだ書けていない識別子）・`#writing`（書き込み中）・`#removingIds`（消している途中）・`#isLoading`・`#isBusy`・`#isErasing`・`#isEraseFailed`・`#issue`・`#notice`。
*   `getState()` の `loading`・`busy` は、自分の値と `CanvasLibrary` の値のどちらかが真なら真（外へ見せる値）。自分だけの値（`#isLoading`・`#isBusy`）は、下の `#reconcile()`・`deleteNodeWithCharacters` の判断に使う（その間は `CanvasLibrary` 側も処理中になることがあるため、合わせた値では判断しない）。
*   `hasUnsavedChanges()` は、`#failedIds` が空でないか `#isEraseFailed` が真のとき真。タイマーを待っているだけの変更は含めない（`pagehide` で書かれるため。キャンバスと同じ）。
*   開いているプロジェクトは自分では決めない。`main.js` が `canvasLibrary.onChange` のたびに `characterLibrary.handleCanvasLibraryChange(canvasLibrary.getState())` を呼ぶ（`UnderlayController` と同じ形）。`CanvasLibrary` に足す口は無い。
*   **みなし**：`projectId` が `projects` に無ければ `projects` の先頭（名前順の一番目）のもの。記録の `projectId` は書き直さない。**プロジェクトが無くなったことを理由に、自動で記録を消すことはしない**（下絵の起動時の掃除と違う）。

#### 手順の順序

| 手順 | 順序 |
| --- | --- |
| 起動 `start()` | `main.js` が `canvasLibrary.start()` の直後に呼ぶ（待たない・rejectしない）。`open` → `getAllRecords` → `getLastOpenedIds` → `readRecord` で読む → 読み込み完了（保存先が開けない・読み出せないときも、`issue` を立てて**読み込みは終わった扱い**にする）→ 追いつく（次の行）。`CanvasLibrary` の読み込みとどちらが先に終わってもよい |
| プロジェクトに追いつく `#reconcile()` | 呼ぶ所は、`handleCanvasLibraryChange`・読み込みの完了・**自分の処理（開く・作る・名前の変更・削除・プロジェクトの削除）の終わり**（成否によらず `finally` で `#isBusy` を偽にした後、通知の前）。自分の読み込みが済み、`CanvasLibrary` も読み込み済みのときだけ動く。**自分の処理中は何もせず、処理の終わりの呼び出しに任せる**（`CanvasLibrary` の状態の控えと通知は延ばさない）。消去中も何もしない。`state.openCanvasName` が `null` の間（開いているキャンバスの削除の途中。`project` が一時的に一番目になる）は、プロジェクトを変えない。プロジェクトが同じで、開いているキャラクターがまだそこにあれば何もしない。違えば `flushPendingSave()` を呼び（書き込みは呼んだ時点で作られる。待たない）、**同じ同期区間で**次のキャラクターへ入る。次 ＝ そのプロジェクトで最後に開いていたもの → 名前順の先頭 → 無ければ `null` |
| 開く `openCharacter(id)` | 受理 → 知らせを消す → `await flushPendingSave()`。偽なら中止（今のまま）→ 入る（`#openId`・最後に開いていたものを変えて通知。`meta` は待たずに書く） |
| 作る `createCharacter()` | 受理 → `await flushPendingSave()`（偽なら中止）→ 名前「キャラクター n」→ `putRecord` → 成功したらメモリへ足して入る。属するプロジェクトは受理したときの物に決める（待つ間にプロジェクトが替わっても、記録は押したときのプロジェクトに入り、画面は処理の終わりの `#reconcile()` が今のプロジェクトの物へ直す） |
| 名前の変更 `renameCharacter(id, rawName)` | 受理 → `normalizeName`（空・同じなら何もしない）→ 同じ名前の判定（ぶつかれば知らせだけ）→ メモリの名前を変えて通知 → 記録の全体を `putRecord`（`updatedAt` は変えない） |
| 削除 `deleteCharacter(id)` | 確認は呼ぶ側 → 受理 → 次に開くものを消す前の並びから求める → `#removingIds` に入れる（保存の対象から外す）→ `deleteRecords([id])` → 成功したらメモリから除き、開いていたなら次へ入る |
| 中身の変化 `updateOpenDocument(document)` | メモリの記録の `document` を替え、`#dirtyIds` に入れ、タイマーを張り直す。500ミリ秒後に `flushPendingSave()`。消去中は予約しない |
| 確定 `flushPendingSave()` | タイマーを解き、`#dirtyIds`（`#removingIds` を除く）の全部を**同期で** `putRecord` し、書き込み中の物すべての完了を待って成否を返す。書くときに `updatedAt` を今にする |
| ページを隠す・離れる | `main.js` の `visibilitychange`・`pagehide` で `characterLibrary.flushPendingSave()`。`beforeunload` は、`canvasLibrary` か `characterLibrary` の `hasUnsavedChanges()` のどちらかが真なら確認を出す |
| プロジェクトの削除 `deleteNodeWithCharacters(nodeId, deleteNode)` | 下の「要件6」 |
| 消去の受理 | `SavedDataEraser` が、消し始める前に**両方の側**を確かめる：`getState()`（ファイル操作を含むキャンバスの側）と `characterLibrary.getState()` の `loading`・`busy` が、どれも偽のときだけ受ける。どちらかが真なら、確認の文も出さず、どちらの `beginErase()` も呼ばずに `false` |
| 消去 | 受理 → 確認（`window.confirm`。同期）→ `canvasLibrary.beginErase()`（偽ならここでやめる。キャラクターの側には触れていない）→ `characterLibrary.beginErase()` → 全保存先の消去を呼ぶ。受理から最初の `clearAll()` まで `await` を挟まないので、受理で見た状態は途中で変わらない |
| 消去を始める `characterLibrary.beginErase()` | 同期。**断らない**（戻り値なし。受理は呼ぶ側が済ませている。断る形にすると、キャンバスの側が消去中になった後で止まり、戻す口が無いため）。直前の `canvasLibrary.beginErase()` の通知で `CanvasLibrary` は処理中になっているので、`getState().busy` を見て断ってもいけない。`#isBusy`・`#isErasing` を真にし、知らせを消し、**タイマーを解き、`#dirtyIds`・`#failedIds`・`#isEraseFailed`・`#writing` を空に（偽に）して** `hasUnsavedChanges()` を偽にし、通知する（読み込み直すときに離れる確認を出さないため） |
| 消去中（`#isErasing` が真の間） | 保存を予約しない（`updateOpenDocument` はメモリだけ替える）。`flushPendingSave()` は何も書かず真を返す。`meta` も書かない。プロジェクトに追いつかない。**進行中だった書き込み**は、消去より先にトランザクションが作られているので消去が後から消す。その結果は、成功も失敗も状態（`#dirtyIds`・`#failedIds`・`issue`）に反映しない（`#writing` を空にしたので「最新の書き込み」に当たらない。失敗は `console.warn` だけ） |

受理（開く・作る・名前の変更・削除）：`getState()` の `loading`・`busy` が偽（自分と `CanvasLibrary` の両方）・`canManage` が真・プロジェクトが決まっている。

受理（プロジェクトの切り替え `switchProject`）：`getState()` の `loading`・`busy` が偽（自分と `CanvasLibrary` の両方）・**`CanvasLibrary` 側の** `canManage` が真。自分の保存先の可否（自分の `canManage`・`issue`）は見ない（キャラクターの保存先だけが開けないときに止めるのは、作成・名前の変更・削除だけのため）。この判定は `CharacterLibrary` の1か所で求め、結果を `getState()` の `canSwitchProject` に出す（`canManage` は2つの保存先を合わせた値なので、見分けられない）。パネルのプロジェクトの一覧の項目も、この値で押せなくする。

#### 失敗したときの扱い

| 失敗 | 扱い |
| --- | --- |
| 開けない・記録を読み出せない | `issue = 'unavailable'`、`canManage = false`（＋キャラクター・🗑・名前の欄・メニューの新規キャラクターを止める）。一覧は空で知らせを出す。案内は出さない。書き込みをしない。読み込みは終わった扱いなので、モードの切り替え・プロジェクトの切り替え・プロジェクトの削除・消去は止まらない。ベクターエディタは今までどおり |
| `CanvasLibrary` が `'unavailable'`（`canManage` が偽） | プロジェクトの識別子がその場限りなので、キャラクターの管理も（`canManage = false`）、プロジェクトの切り替えも（`canSwitchProject = false`）止める。出すだけで、`meta` も書かない。知らせは `getState()` の `issue` を `unavailable` にして、自分の保存先が開けないときと同じ文（「キャラクターをブラウザに保存できません。キャラクターの作成・名前の変更・削除はできません。」）を出す（新しい文は足さない。押せない理由はこれで伝わる）。自分の `#issue` は書き換えず、`getState()` で合わせる |
| 中身の保存の失敗 | `#dirtyIds` へ戻し、`#failedIds` に入れ、`issue = 'writeFailed'`。`hasUnsavedChanges()` が真。次の変化・切り替え・ページを隠すときに書き直し、書けたら `#failedIds` から除く。空になり、書き込みに成功したら `'writeFailed'` を解く。古い書き込みの結果は状態に反映しない（識別子ごとに最新の書き込みかを見る） |
| 開く・作る前の確定の失敗 | 中止。今のキャラクターのまま（キャンバスと同じ） |
| プロジェクトに追いつくときの保存の失敗 | 追いつくのは止めない（両方のモードで同じプロジェクトにするため）。中身はメモリと `#dirtyIds` に残り、書き直す |
| 作る書き込みの失敗 | 作らない。`'writeFailed'` |
| 名前の書き込みの失敗 | メモリの名前は新しいまま（キャンバスと同じ）。中身の保存の失敗と同じ扱いで書き直す |
| 削除の失敗 | 消さない。`#removingIds` から戻し、`'writeFailed'`。開いているものもそのまま |
| `meta` の書き込みの失敗 | `console.warn` だけ（次に開くものの覚えだけのため） |
| 消去を受理できない（どちらかの側が読み込み中・処理中） | 何も始めず `false`。どちらの側も消去中にならない（途中で止まる状態を作らない） |
| 消去の失敗 `failErase()` | `SavedDataEraser` が `canvasLibrary.failErase()` → `characterLibrary.failErase()` → `reportFailure()` の順に呼ぶ（片方の例外でもう片方を飛ばさない）。キャラクターの側は、消去中でなければ何もしない。消去中なら `#isErasing`・`#isBusy` を偽に、`#isEraseFailed` を真にし（未保存が真になる）、`'unavailable'`・知らせ `savedDataEraseFailed`（キャラクターエディタで消去したときも見えるように） |
| プロジェクトの削除を受理できない（キャラクターの読み込みの途中・キャラクターの側の処理中） | 確認の文も出さず、プロジェクトも消さない（数を知らせずに中のキャラクターを消さないため）。「要件6」 |
| 処理の途中でプロジェクトが替わった | モードを切り替えられないので普通は起きない（「要件1」の受理）。起きても、処理の終わりの `#reconcile()` が今のプロジェクトの物へ直す |
| プロジェクトの切り替えの失敗（ベクターエディタの保存の失敗など） | `CanvasLibrary` の知らせはキャラクターエディタから見えないので、知らせ `projectSwitchFailed` を出す |
| リスナーの例外 | 1件ずつ捕捉して `console.warn`（`CanvasLibrary` と同じ） |

### 要件1: モードの切り替え
*   `js/core/EditorModeRules.js`（状態なし）：`EDITOR_MODE`（`VECTOR: 'vector'`・`CHARACTER: 'character'`）、`getEditorModeLabel(mode)`（「モード：ベクターエディタ」など）、`resolveNextEditorMode(mode)`、`resolveStoredEditorMode(text)`（知らない値・`null` はベクター）、`canSwitchEditorMode({ canvasState, characterState, isVectorDragging, isCharacterDragging })`、`resolveDocumentTitle(name)`（`null` なら「OZ Vector Editor」、ほかは「〈名前〉 - OZ Vector Editor」）。
*   `js/core/EditorModeState.js`：今のモード・切り替え・通知だけ（`DisplayState` と同じ位置づけ）。`getMode()`・`isVector()`・`isCharacter()`・`setMode(mode)`・`onChange(callback)`。初めの値はコンストラクタで受ける。
*   `js/io/EditorModeStorage.js`：`localStorage` のキー `oz-vector-editor.editorMode`。`load()`・`save(mode)`・`clear()`（`PngSizeStorage` と同じ形。`load()` は読んだ文字列を `resolveStoredEditorMode` に通した値を返す）。モードが変わったときに書く（つなぐのは `main.js`。`wiring/` は `io/` を import しないため）。
*   `js/wiring/EditorModeWiring.js`：ボタン `#editor-mode-switch` の `click`、ボタンの文字、`body` のクラス、`document.title`。
    *   **生成のときに、今のモードで `body` のクラス・ボタンの文字・`document.title` を1回同期する**。`EditorModeState` の初めの値はコンストラクタで受けるので通知が来ず、`onChange` だけでは、覚えたモードがキャラクターエディタでもクラスが付かないため。`onChange` のときと同じ同期の関数を呼ぶ。
    *   押したとき：`blur()` → 注入の `canSwitch()` が偽なら何もしない → フォーカスが残る欄があれば `document.activeElement.blur()`（隠れた欄がキーを奪わないように）→ 注入の `leaveHandlers[今のモード]()` → `setMode(次)`。
    *   `document.title` を書くのはここだけにし、`main.js` の `syncCanvasNameDisplay` の `document.title` の行を除く（キャラクターエディタの間もキャンバスの通知が来て、タイトルを書き戻すため）。名前は `titleSources[モード] = { getName, onChange }` で受ける。
*   **最後に使っていたモードで始める手順**（`main.js`）：
    1. `DisplayState` の生成の隣（`InputTracker` より前）で、`EditorModeStorage` を作る → `load()`（中で `resolveStoredEditorMode`）→ 戻り値を初めの値にして `EditorModeState` を作る → `editorModeState.onChange` に `editorModeStorage.save(editorModeState.getMode())` をつなぐ。初めの値では通知が来ないので、起動しただけでは書かない。早く作るのは、後に作る部品が `isActive`・`isEditorActive` の照会で参照するため（`UnitSnapSettings` と同じ理由）。
    2. 2つのモードの部品を、どちらのモードで始まるときも同じ順で全部作る。この間 `body` のクラスはまだ付いていない。
    3. `EditorModeWiring` を作る（ここで1回同期し、クラスが付く）→ 起動の最後の同期 → `canvasLibrary.start()` → `characterLibrary.start()`。
    *   この順で無理が無い理由：クラスの有無で、実測する物の大きさが変わらない。2つのキャンバス・定規・右のパネルの列は `visibility` で隠すので、`CharacterViewWiring` の生成のときの大きさの同期・`resetView()` と `SidePanelWiring` の生成のときの高さの実測は、クラスが付く前でも後でも同じ値になる。上端の2行は高さが固定（`--toolbar-height`）なので、中の行を `display: none` で入れ替えてもキャンバスの領域は動かない。起動の読み込みの後の `resetView` も同じ理由で、どちらのモードでも中央になる。よって、クラスを付けた後に測り直す手順は要らない。1〜3は1つの同期区間なので、途中の状態は画面に出ない。
*   ベクターエディタを離れる処理（`main.js` の注入）：`inputTracker.finishLineDrawing()` → `inputTracker.abortOngoingOperation()`（作成途中の矩形などは、ツールの切り替えと同じく捨てる）→ `styleEyedropper.stop()`。`setMode` は呼ばない（ツール・選択を残すため）。
*   切り替えの受理（`canSwitchEditorMode`。合わせる判定も規則に置き、`main.js` は値を渡すだけ）：`canvasFileOperations.getState()` と `characterLibrary.getState()` の `loading`・`busy` の4つと、両方のモードの `isDragging` が、どれも偽。押せない間もボタンの見た目は変えない。
    *   キャラクターの側も見る理由：キャラクターの作成・削除の書き込みを待つ間にベクターエディタへ戻ってプロジェクトを変えると、処理の終わりに別のプロジェクトのキャラクターが開くため。さらに、処理の終わりに `#reconcile()` を呼び、別の道で替わっても今のプロジェクトの物へ直す（二重の守り）。
    *   キャラクターの保存先が開けないときは読み込みが終わった扱いなので、切り替えは止まらない。
*   ボタンの置き場所：1行目の初めに `<div class="toolbar-group">`。`.toolbar-group` どうしの区切りの線が、ボタンとメニューの間に出る。メニュー・プロジェクトの一覧・小パネルを開いている間は、その覆いの下になるので押せず、押下は閉じるだけ（今の仕組みのまま）。

### 要件2: キャラクターエディタの画面

#### メニューとキー
*   **キーの表は1つのまま**、`SHORTCUT_BINDINGS` のエントリに `modes`（働くモードの並び。省くとベクターだけ）を足す。`KeyboardShortcuts` は第3引数の `mode`（省くとベクター）のエントリだけを使い、コールバックの有無の検査もその範囲で行う。引数を2つまでしか渡さない今のテスト・配線は変わらない。
    *   両方：`setMode` の選択（`V`）・キャンバス移動（`H`）、`resetView`、`zoomStep` の2つ、`cancel`（メニューを開いている間に `Esc` で閉じるため。キャラクターの実体は今は常に `false`）、`toggleBackground`、`toggleGrid`、`toggleFloatWindows`。
    *   別の表を作らない理由：同じキーの決まり（`code`・修飾キー・繰り返し）を2か所に書かないため。後の作業でキーを足すときは、`modes` へ足すか、キャラクターだけのエントリを足す（この手順を表のJSDocに書く）。
*   **メニューの定義**は `js/core/CharacterMenuItemRules.js`。`CHARACTER_MENU_DEFINITIONS` は、ベクターエディタと同じ項目を `MENU_DEFINITIONS` から `id` で取り出して使い（名前・キー・`title` を書き写さない）、新しく書くのは `newCharacter`（新規キャラクター。`command: 'createCharacter'`）だけ。項目の状態も、共通の項目は `resolveMenuItemStates` の結果から取り出し、`newCharacter` は `!isCanvasManageLocked(キャラクターの状態)`。項目を足す手順は定義の直前に書く。
*   **`MenuBarWiring`・`MenuBar` は使い回す**（開閉・外の押下・項目の押下の手順を写さない）。`MenuBar` に `barSelector`・`backdropSelector`（省くと `#menu-bar`・`#menu-backdrop`）、`MenuBarWiring` に同じ2つと `itemSource`（`{ menus, resolveItemStates, onChange }`。省くと今のベクターエディタの定義と照会）を足す。`canToggleCompound`・`hasUnderlay` の検査は `itemSource` の無いときだけ。

#### 画面の移動・拡大縮小・カーソル（使い回し方の比較）

| 物 | 今ある所 | 使い回し方 |
| --- | --- | --- |
| 表示の変換・背景・グリッド・原点・定規・カーソルの位置・ドラッグ | `ViewTransform`・`CanvasManager.render([], …)`・`RulerRenderer`・`CanvasCursorTracker`・`DragTracker` | 2つめのインスタンスを作る。動きは変えない（古くなるコメントだけ直す） |
| スクリーン座標の求め方 | `InputTracker.getScreenCoordinate` | 式を `js/core/CanvasInputRules.js` の `toCanvasScreenPoint(canvas, event)` へ移し、`InputTracker` はそれを呼ぶ |
| ホイールの刻みと向き | `InputTracker` の `WHEEL_ZOOM_STEP` と `handleWheel` の中 | 定数と `resolveWheelZoomFactor(deltaY)`（0なら `null`）を同じファイルへ移す |
| 左・中ボタンの押下が画面の移動になるか | `InputTracker.handleMouseDown` の中 | `isPanPress({ button, isSpacePressed, mode })` を同じファイルへ置き、両方が使う |
| `Space` を部品に譲るか | `FocusKeyYieldRules` | そのまま使う |
| カーソルの形と絵 | `resolveCursorScene`・`resolveSceneCursor`・`CursorSpriteWiring.resolveCursor` | そのまま使う（`mode` に `OperationMode.SELECT`／`PAN`、`isPickingShape: () => false`、`press: null`）。同じ場面になるので見た目も同じ |
| 座標の表示の丸め | `resolveUnitSnapStep`・`roundPointToUnit`・`ModeSwapRules.isReadoutSnapSuppressed` | そのまま使う |
| 倍率の文字 | `main.js` の `syncZoomDisplay` の式 | `StatusReadoutRules.formatZoomReadout(scale)` へ移し、両方が使う |
| `InputTracker` そのもの | — | 使い回さない。`VectorModel`・図形・吸い付き・記録先を前提にした4,223行で、キャラクターの選択・変形は別の決まりになる |

*   `js/core/CharacterInputTracker.js`：キャラクターのキャンバスの入力（画面の移動・ホイール・`Space`・ツール・カーソルの形）。ツールは `OperationMode.SELECT`／`PAN` の値で持つ。選択で左ボタンを押しても何も起きない。後の作業のパーツの選択・変形は、ここの `mousedown` の「画面の移動でない左の押下」の所から始める（コメントに書く）。
*   `js/core/CharacterToolRules.js`：`CHARACTER_TOOL_IDS`（`character-select`・`character-pan`）と、操作モードとの行き来。ボタンのidは `tool-<識別子>` の約束どおり `tool-character-select`・`tool-character-pan` になり、`ToolPalette` をそのまま使える。
*   `js/wiring/CharacterViewWiring.js`：キャラクターエディタの描画・表示の同期・大きさを使う計算の1か所。キャンバスと定規の描画、`resize`、`resetView()`・`zoomStep(direction)`・`selectTool(mode)`、左のツールバーの押し込み、座標・グリッドの間隔・倍率・名前の表示、案内の出し入れ、リセットのボタン。`resetView()` を呼ぶ契機は、生成のとき・開いているキャラクターが替わったとき（無くなったときを含む。キャンバスの切り替えと同じ）・リセットのボタン・キー・メニュー。
    *   **生成のときの順**：キャンバスと定規の大きさの同期 → `resetView()` を1回 → 表示の同期（描画・座標・間隔・倍率・名前・案内・押し込み）を1回。`ViewTransform` の初期値はオフセット(0, 0)なので、呼ばないと、キャラクターが1つも無い状態で始まったとき（開いているキャラクターが替わる契機が来ない）に原点が左上の角に出る。隠れている間も `visibility: hidden` で大きさが保たれるので、どちらのモードで始まっても中央になる。
*   名前の表示：読み込み中は「読み込み中…」、無ければ「（キャラクターなし）」、`issue` があれば頭に `⚠ `。

#### アイコン
*   `data-sprite-icon` は「値＝ボタンのid・重複なし」を `SpriteIconRules.list.test.js` が確かめているので、同じ絵を2つのボタンに出せない。`tool-select` は中身が空で絵だけで出るボタンなので、キャラクター側にも同じ絵が要る。
*   別の属性 `data-sprite-icon-from="<元のボタンのdata-sprite-iconの値>"` を足し、`ToolIconWiring` が同じ絵を描く（ファイルは名前ごとに1回だけ読む）。使うのは `tool-character-select`（`tool-select`）・`tool-character-pan`（`tool-pan`）・`character-view-reset`（`view-reset`）。新しいファイル名は作らない。

#### 右のパネルの列
*   `<aside id="character-side-panel-column" class="side-panel-column">` に、パネル `#character-list-panel` を1枚。`SidePanelColumn`・`SidePanelWiring`・`SidePanelLayoutRules` の動きは変えず（前の2つは、列を1つとしているコメントだけ直す）、2つめのインスタンスを作る（ソースを読んだ限り、パネル1枚でも、子の数が奇数の約束と高さの規則が成り立つ）。
*   一覧 `#character-list` はクラス `canvas-list character-list side-panel-scroll`。`.canvas-list` は高さ5行の固定で、1枚だけのパネルでは余りが「見出し以外の固定の高さ」に数えられてしまうので、一番下のパネルの間は `flex: 1 1 0; height: auto` で上書きする（`.side-panel:last-child` の中の `.character-list`）。下にパネルを足せば、自動で5行の初期の高さになる。

### 要件3: プロジェクト
*   行（▾）を押すと `characterLibrary.switchProject(id)` → 注入の `canvasLibrary.switchProject(id)`。受理は上の「受理（プロジェクトの切り替え）」のとおりで、キャラクターの保存先だけが開けないときも切り替えられる。キャラクターの側は `canvasLibrary.onChange` から追いつくので、どちらのモードで切り替えても同じ道を通る。
*   一覧の項目はプロジェクトだけ（「プロジェクト新規作成」・📤・🗑・名前の欄は出さない）。ベクターエディタの一覧は変えない。

### 要件4: キャラクターの一覧
*   規則は `js/edit/CharacterListRules.js`（状態なし）：`resolveCharacterProjectId`（みなし）・`listProjectCharacters`（名前順。`compareNodeNames`）・`findCharacterNameConflict`（`toNameKey` は引数）・`nextCharacterName`・`resolveOpenCharacterId`・`resolveCharacterAfterDelete`。
*   番号の探し方は `CanvasNameRules` の `findFirstFreeNumberedName` が唯一の定義なので、`export` して使う。正規化は `normalizeName`。
*   `toCanvasNameKey`（`io/`）は、`main.js` が `CharacterLibrary` へ `toNameKey` として注入する（`edit/` の新しいファイルが `io/`・`core/` を import すると、import の表の「出元だけ」の追加が要り、それまで検査が通らないため）。
*   表示は `js/palette/CharacterPalette.js`。**`CanvasPalette` の部品化との比較**：名前の欄・名前のダブルクリック・プロジェクトの一覧の開閉は、`CanvasPalette`（1,516行・テスト2,045行）の中で、フォルダ・行のドラッグ・欄を出したままの作り直しと絡んでいる。切り出すとベクターエディタの動きを変えかねず、`palette/` どうしは import できないので部品の注入も増える。**切り出さず**、判定の規則（`resolveNameEditKey`・`isDoublePress`・`isCanvasManageLocked`）を同じ物の注入で使い、見た目は同じCSSのクラスを使う。写すのはDOMの出し入れだけ。
*   欄を出している間の作り直しは、行を動かさず、欄を閉じるまで一覧の作り直しを延ばす（対象の行が無くなったら欄を取りやめる）。フォルダとドラッグが無いので、これで足りる。
*   案内は `#character-empty-notice`（キャンバスの領域の中央。`pointer-events: none`）。読み込みが済み、`canManage` が真で、キャラクターが無いときだけ出す。

### 要件5: 保存
上の「キャラクターの保存の形と手順」のとおり。

### 要件6: 一緒に消えるもの
*   **プロジェクトの削除**：`CanvasPalette` の `onDeleteNode` を `(id) => characterLibrary.deleteNodeWithCharacters(id, (nodeId) => canvasLibrary.deleteNode(nodeId))` にする。
    1. `id` がプロジェクトでない（フォルダ）なら、`deleteNode(id)` をそのまま返す。
    2. 自分の読み込みが済んでいない（`#isLoading`）か、自分の処理中（`#isBusy`）なら、`deleteNode` を呼ばずに `false`（受理しない）。読み込みの終わりを待って続けることはしない（確認の文に数を出せないまま、中のキャラクターを消すことになるため）。
    3. `#isBusy` を真にし、そのプロジェクトのキャラクター（みなしを含む。一覧に見えている物・確認の文の数と同じ）を `#removingIds` に入れる。プロジェクトが消えた瞬間に、別のプロジェクトの物として出る・開くのを防ぐため。
    4. `await deleteNode(id)`。偽・例外なら `#removingIds` から戻して `false`（1件も消さない）。
    5. 真なら `deleteRecords(ids)` を1つのトランザクションで行い、メモリから除く（0件なら呼ばない）。失敗したら戻して `'writeFailed'`（一番目のプロジェクトの物として残る）。
    6. 終わりに `#isBusy` を偽にして `#reconcile()` を呼び、通知する。
    *   保存先が開けないときは、読み込みが終わった扱いで0件なので、`deleteNode(id)` だけが働く（ベクターエディタのプロジェクトの削除は今までどおり。読めなかったキャラクターの記録は消さない）。
    *   4と5の間にページが閉じられた場合も、キャラクターは残る側に倒れる。
*   確認の文の数は、`CanvasPalette` の新しいコールバック `countProjectCharacters(projectId)`（必須。プロジェクトのときだけ呼ぶ）で求める。戻り値は数か `null`。
    *   1件以上なら「キャラクター n件も消えます。」を足す。0件なら今の文のまま。
    *   `null`（自分の読み込みが済んでいない・自分の処理中。上の2と同じ条件）なら、確認の文を出さず何もしない。**数を知らせられない間は、プロジェクトを消させない。** 待つのは起動の初めの短い間だけなので、🗑の見た目は変えない。
    *   確認の文（`window.confirm`）は同期なので、数えた物と消す物は食い違わない。
*   **消去**：`SavedDataEraser` に `characterLibrary`（`getState`・`beginErase`・`failErase`）・`characterStorage`・`editorModeStorage` を足す。受理・始め方・失敗の戻し方は、上の手順の表と失敗の表のとおり（両方の側が受理できると分かってから消し始める）。順は キャンバス → 下絵 → キャラクター → PNGの大きさ → フリーハンドの精度 → モード。確認の1回目の文は「キャンバス・キャラクター・プロジェクト・…」。メニューの項目の `title` も同じ並びにする。

### 要件7: 自動テスト
*   新しいテスト：`test/core/` の `EditorModeRules`・`EditorModeState`・`CanvasInputRules`・`CharacterToolRules`・`CharacterMenuItemRules`、`test/io/` の `EditorModeStorage`・`CharacterSerializer`、`test/edit/` の `CharacterListRules`・`CharacterLibrary`（`.test.js`・`.save.test.js`・`.project.test.js`・`.erase.test.js`）。
*   `globalThis` に仮の値を置くテストは6ファイルに限られているので、キャラクターのメニューのキーと対応表の突き合わせは `MenuItemRules.test.js` に、モードごとのキーの受理は `KeyboardShortcuts.keydown.test.js` に足す。
*   `CharacterStorage`（`indexedDB`）・`CharacterInputTracker`・`CharacterViewWiring`・`EditorModeWiring`・`CharacterPalette`（DOM）にはテストを置かない（開発資料の「自動テスト」の項と同じ理由）。

### `main.js`・大きいファイルに足す行と理由

| ファイル | 足す・変える行 | 理由 |
| --- | --- | --- |
| `js/main.js` | キャラクターエディタの部品の生成と注入（1つのブロックに集める）／覚えたモードの読み取り・`EditorModeState` の生成・`save` のつなぎ／`isActive`・`isEditorActive` の注入／ページを隠す・離れるときの1行ずつ／`document.title` の行を除く／`WHEEL_ZOOM_STEP` の import 元と倍率の文字／キャラクター用のキーの実体 | 入口の責務（生成・注入・つなぎ）。判定は規則へ置く |
| `js/core/InputTracker.js` | 補助 `isEditorActive`（typedef・既定・受け取り・`handleKeyDown` の1条件）。座標・ホイール・画面の移動の式は `CanvasInputRules` を呼ぶ形へ（減る） | 2つのモードの `Space` の取り合いを止める。同じ決まりを書き写さない |
| `js/palette/CanvasPalette.js` | コールバック `countProjectCharacters`、プロジェクトの削除の確認の文、消去の確認の文 | 要件6 |
| `js/edit/CanvasLibrary.js` | なし | 今の `getState()`・`deleteNode`・`switchProject`・`beginErase`・`failErase`・`onChange` で足りる |

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/core/`・`./js/edit/`・`./js/io/`・`./js/palette/`・`./js/wiring/`・`./js/main.js`・`./index.html`・`./asset/sprite/ICONS.md`・`./test/`
*   **新しい論理クラス・規則**: `EditorModeRules`・`EditorModeState`・`EditorModeStorage`・`EditorModeWiring`・`CanvasInputRules`・`CharacterToolRules`・`CharacterMenuItemRules`・`CharacterInputTracker`・`CharacterSerializer`・`CharacterStorage`・`CharacterListRules`・`CharacterLibrary`・`CharacterPalette`・`CharacterViewWiring`
*   **変える論理クラス**: `InputTracker`・`KeyboardShortcuts`・`StatusReadoutRules`・`MenuItemRules`（`title` 1つと、使い手のコメント）・`MenuBar`・`MenuBarWiring`・`ToolIconWiring`・`UnderlayWiring`・`FileDropWiring`・`CanvasNameRules`（`export` 1つ）・`SavedDataEraser`・`CanvasPalette`
*   **コメントだけ直す**（使い手・対象の要素を並べている所が事実と違うものになるため。動きは変えない）: `PngSizeStorage`・`DocumentFileIO`・`DragTracker`・`FocusKeyYieldRules`・`InputModes`・`GridSpacingRules`・`CanvasManager`・`CanvasCursorTracker`・`ToolPalette`・`DoublePressRules`・`ItemListRules`・`SidePanelColumn`・`SidePanelWiring`
*   **使うだけ（変えない）**: `CanvasLibrary`・`CanvasTreeRules`・`CanvasStorage`・`UnderlayStorage`・`DocumentSerializer`・`SpriteSerializer`・`RulerRenderer`・`ViewTransform`・`DisplayState`・`UnitSnapSettings`・`DisplayWiring`・`SidePanelLayoutRules`・`CursorSpriteWiring`・`CursorSceneRules`・`CursorShapeRules`

### 参照する責務
*   `core/`：横断的な処理・状態を持たない規則・状態を持つ設定と表示専用の状態・DOMの購読を含む小さな部品。規則は状態を持つクラスを import しない。規則どうしは使われる側が使う側を import しない。
*   `edit/`：`io/`・`core/` の機能を組み合わせる手順。DOM・操作モードを知らない。状態を持つ依存は注入で受ける。`edit/ → io/`・`edit/ → core/` は import の表の「出元だけ」にあるファイルだけ（新しいファイルは入っていないので、`edit/` の中だけを import する）。
*   `io/`：形式の変換・保存先の読み書き。`io/`・`core/` だけを import する。
*   `palette/`：自己完結するUI部品。何も import しない。受け取るのは値とコールバックだけ。
*   `wiring/`：DOMの取得・購読の登録・同期の配線。判定・計算を持たない。`core/`・`edit/`・`palette/` を import する。ほかの `wiring/` と `io/` は import しない（JSDocの型参照も）。`core/` の状態を持つ部品は注入で受ける。
*   `main.js`：生成・注入・イベントバインドと、決められた順に呼ぶ連携だけ。判定を持たない。
*   責務の持ち主（守る物）：画面の配置の値・配色 → `index.html` の `:root`・`body`／一覧のアイコンの対応 → `index.html` の塊「一覧のアイコンの絵」／再描画・UI同期のきっかけ → `main.js` の決まった関数（例外：`wiring/` の配線は担当の表示を同期する購読を持つ）／保存データをすべて消す手順 → `SavedDataEraser`／キャンバスの一覧の木の規則 → `CanvasTreeRules`／名前の正規化と番号 → `CanvasNameRules`／ドロップの受け口 → `FileDropWiring`／カーソルの場面・形・絵 → `CursorSceneRules`・`CursorShapeRules`・`CursorSpriteRules`／キャンバス要素の大きさを使う計算 → `main.js` の3関数と `DisplayWiring`（例外は各 `resize` と座標の取得）。
*   `CanvasStorage`・`UnderlayStorage`：呼び出した時点で同期的にトランザクションを作るので、書き込みは呼んだ順に反映される。`clearAll()` の後の読み書きは reject する。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章（構成図）：`io/` の行の保存先に「キャラクターの記録」を足す。ほかのフォルダの行は変えない。
*   1章（import の表）：**変えない**（足す向きは無い）。
*   1章（表で照らせない向き）：
    *   `edit/` 内の import に「キャラクターの一覧の管理 `CharacterLibrary` が `CharacterListRules`・`CanvasNameRules` を、`CharacterListRules` が `CanvasTreeRules`・`CanvasNameRules` を import する形」を足す。
    *   `core/` 内の import に「`CharacterInputTracker` が生成して持つ `DragTracker` を import する向き」を足す。
*   2章（責務の持ち主）に足す：
    *   今のモード → `js/core/EditorModeState.js` だけ。画面の出し分けのきっかけ（`body` の `is-character-mode`）とページのタイトル → `js/wiring/EditorModeWiring.js` だけ。どの要素がどちらのモードの物か → `index.html` の `data-mode-only`・`data-mode-only-keep-size` だけ。
    *   キャラクターの中身の形式とその版・記録の読み取り → `js/io/CharacterSerializer.js` だけ。
    *   キャラクターの一覧・開いているキャラクターの状態と保存の手順 → `js/edit/CharacterLibrary.js` だけ（属するプロジェクトのみなし・並び・同じ名前・次に開くものの規則は `js/edit/CharacterListRules.js`）。
*   2章（責務の持ち主）を直す：
    *   ボタンとアイコンのファイル名の対応：同じ絵を使う別のボタンは `data-sprite-icon-from` で元の名前を指す。
    *   再描画・UI同期のきっかけ：キャラクターエディタの側は `js/wiring/CharacterViewWiring.js` だけ。
    *   名前の正規化と新しい名前の付け方：キャラクターの名前は `CharacterListRules` が `CanvasNameRules` の関数を使う。
    *   キャンバス要素の大きさを使う計算：`js/wiring/CharacterViewWiring.js` の `resetView`・`zoomStep` を足し、例外の `InputTracker` の `getScreenCoordinate` を `js/core/CanvasInputRules.js` の `toCanvasScreenPoint` に替える。
*   3章（ソースの引き方）の「複数のファイルに書き足す手順」に足す：キャラクターエディタのメニューの項目 → `js/core/CharacterMenuItemRules.js` の `CHARACTER_MENU_DEFINITIONS` の直前、モードごとのキー → `js/core/KeyboardShortcuts.js` の `SHORTCUT_BINDINGS` の JSDoc、モードごとに出す要素 → `index.html` のCSSの塊「モードごとの出し分け」の直前。
*   3章（自動テスト）の「テストを置かないもの」に、`js/io/CharacterStorage.js`・`js/core/CharacterInputTracker.js` を足す。

## 3. タスクリスト
各タスクの終わりで `node --test` の全件合格と `node tools/check-rules.js` の合格を確かめる。タスク11までは、画面はベクターエディタのまま変わらない。
各タスクに共通の作業：コード修正の後、JSDocの記載漏れ（ファイル先頭の責務定義3行以内・関数・引数・戻り値・typedef）が無いことを確かめる／本RESの「4. 詳細作業内容」を書き、タスクを `[x]` にする／開発資料に影響が出る場合は、資料本体は直さず『開発資料の更新予定』へ追記する。

*   [x] タスク1: 今のモードの規則・状態・保存先
    *   **監査** : あり（新しい仕組み）
    *   **対象ファイル** :
        *   `./js/core/EditorModeRules.js`・`./js/core/EditorModeState.js`・`./js/io/EditorModeStorage.js`（新規）
        *   `./js/io/PngSizeStorage.js`（更新。先頭のコメントの「localStorage のAPIを呼ぶのは」の並びに `EditorModeStorage` を足すだけ）
        *   `./test/core/EditorModeRules.test.js`・`./test/core/EditorModeState.test.js`・`./test/io/EditorModeStorage.test.js`（新規）
    *   **作業内容** :
        *   「要件1」の3つを作る。`EditorModeState` は知らないモードなら `console.warn` して何もせず、値が変わらなければ通知しない。
        *   `EditorModeStorage` は例外を投げず、`getStorage` を注入できる形にする（`PngSizeStorage` と同じ）。`load()` は `resolveStoredEditorMode` を通した値を返す（読めないときもベクター）。
        *   テスト：表示する名前・次のモード・覚えた文字列の読み取り（知らない値・`null`）・切り替えの受理（キャンバスの側・キャラクターの側の `loading`・`busy` と、2つのドラッグ中の、どれか1つでも真なら偽）・タイトル・通知の有無・保存先が例外を投げるとき。

*   [x] タスク2: 画面の移動・拡大縮小の決まりを共用できる形へ分ける
    *   **監査** : あり（`InputTracker` から式を移す。動きを変えないことの確認）
    *   **対象ファイル** :
        *   `./js/core/CanvasInputRules.js`（新規）
        *   `./js/core/InputTracker.js`・`./js/core/StatusReadoutRules.js`・`./js/main.js`（更新）
        *   `./test/core/CanvasInputRules.test.js`（新規）・`./test/core/StatusReadoutRules.test.js`（更新）
    *   **作業内容** :
        *   `WHEEL_ZOOM_STEP`（JSDocごと）・`resolveWheelZoomFactor`・`toCanvasScreenPoint`・`isPanPress` を作る。`isPanPress` は、中ボタンなら真、左ボタンは `Space` を押しているか `mode` がキャンバス移動のとき真。
        *   `InputTracker`：`getScreenCoordinate` は `toCanvasScreenPoint(this.canvas, event)` を返すだけ、`handleWheel` は `resolveWheelZoomFactor` を使う。`handleMouseDown` は、左ボタンの画面の移動の条件だけを `isPanPress` に替え、中ボタンの枝・判定の順・`#pressMode = null` は変えない。`hasCtrlModifier` は動かさない。
        *   `StatusReadoutRules`：`formatZoomReadout(scale)` を足し、先頭の責務定義の「座標・大きさ・グリッドの表示の文字列」に倍率を足す（3行以内のまま）。
        *   `main.js`：`WHEEL_ZOOM_STEP` の import 元を替え、`syncZoomDisplay` は `formatZoomReadout` を使う。
        *   テスト：偽の要素（`getBoundingClientRect`・`clientWidth`・`clientHeight`）で座標、ホイールの向きと0、画面の移動の押下の表、倍率の文字。

*   [x] タスク3: キャラクターエディタの画面の要素とモードごとの出し分け
    *   **監査** : あり（ファイルをまたぐ変更。ベクターエディタの見た目を変えないことの確認）
    *   **対象ファイル** :
        *   `./index.html`・`./js/wiring/ToolIconWiring.js`・`./asset/sprite/ICONS.md`（更新）
        *   `./test/core/SpriteIconRules.list.test.js`（更新）
    *   **作業内容** :
        *   CSSの塊「モードごとの出し分け」（上の2つのルール）と、直前のコメントに、要素の足し方（どちらの属性を使うか・`is-character-mode` を付けるのは `EditorModeWiring` だけ）を書く。今の要素へ属性を付ける。
        *   足す要素：`#character-canvas`、`#character-empty-notice`、`#character-ruler-horizontal`・`#character-ruler-vertical`、`#character-menu-bar`・`#character-menu-backdrop`、空のオプションバーの行、`#character-toolbar`（`.left-toolbar`。`tool-character-select`・`tool-character-pan`）、`#character-side-panel-column` と `#character-list-panel`（`#character-project-bar`・`#character-project-name`・`#character-project-label`・`#character-project-backdrop`・`#character-project-menu`・`#character-list`・`#character-notice`・`#character-name-notice`・`#character-list-add`）、ステータスバーの左側（`#character-name-display`・`#character-cursor-readout`・`#character-grid-size-readout`）と倍率のまとまり（`#character-zoom-display`・`#character-view-reset`）。
        *   `#character-list-add` は「＋」と「キャラクター」の文字を出す。クラスは今の物（`canvas-project-bar`・`canvas-project-name`・`canvas-project-caret`・`canvas-project-label`・`canvas-project-backdrop`・`menu-dropdown canvas-project-menu`・`canvas-list`・`canvas-notice`・`item-list-footer canvas-list-footer`・`item-list-add-group`）を使う。
        *   id で書いている今のCSSのルール（`#editor-canvas`・`#ruler-horizontal`・`#ruler-vertical`・`#cursor-readout`・`#grid-size-readout`・`:has(#canvas-list-panel.is-project-menu-open)`）に、キャラクター側の id を並べる。色は今の配色の変数だけを使う。
        *   モードのボタンは**まだ置かない**（押しても働かないため。タスク12で置く）。
        *   `ToolIconWiring` に `data-sprite-icon-from` を足す。名前ごとに1回読んで、同じ名前のボタン全部へ描く。描き直し・失敗の扱いは今のまま。`ICONS.md` に説明を1行（表には足さない）。
        *   テスト：`data-sprite-icon-from` の値がすべて `data-sprite-icon` の値の中にあること。

*   [x] タスク4: モードごとのメニューとキー
    *   **監査** : あり（ファイルをまたぐ変更。今の表が変わっていないことの確認）
    *   **対象ファイル** :
        *   `./js/core/CharacterMenuItemRules.js`（新規）
        *   `./js/core/KeyboardShortcuts.js`・`./js/wiring/MenuBarWiring.js`・`./js/palette/MenuBar.js`（更新）
        *   `./js/core/MenuItemRules.js`（更新。先頭コメントの使い手の追記だけ）
        *   `./test/core/CharacterMenuItemRules.test.js`（新規）・`./test/core/MenuItemRules.test.js`・`./test/core/KeyboardShortcuts.keydown.test.js`（更新）
    *   **作業内容** :
        *   「メニューとキー」のとおり。`KeyboardShortcuts` の `isActive` は省くと常に真、関数でなければ `Error`。`mode` が知らない値なら `Error`。表のJSDocの「一致するエントリが2件以上ない」の決まりは「同じモードの中で」に直し、キーを足す手順（`modes`）を書く。
        *   `MenuBar`・`MenuBarWiring` は、新しい値を省いたときの動きを変えない。
        *   `MenuItemRules` の先頭コメントの「`wiring/MenuBarWiring`・`main.js` から使う」の並びに `CharacterMenuItemRules` を足す（定義・規則は変えない）。
        *   テスト：キャラクターのメニューの項目・順・区切り・状態（8通りのロック）・✓、共通の項目の名前とキーがベクターエディタと同じこと、キャラクターのメニューのキーが対応表の `CHARACTER` のエントリに当たること、キャラクターのモードでは図形のツール・塗り・下絵などのキーが働かず `preventDefault` もされないこと、`isActive` が偽なら何も起きないこと、`mode` を省いたときに全部のキーとコールバックが今と同じこと（表を書いて突き合わせる）。

*   [x] タスク5: キャラクターの形式と保存先
    *   **監査** : あり（保存の形の新設）
    *   **対象ファイル** :
        *   `./js/io/CharacterSerializer.js`・`./js/io/CharacterStorage.js`（新規）
        *   `./test/io/CharacterSerializer.test.js`（新規）
    *   **作業内容** :
        *   `CharacterSerializer`：`createEmptyDocument()`・`readRecord(raw)`（上の表）。版の定数のJSDocに、パーツの値を足すときの決まり（無いキーは既定の値で読む・古い記録が開けるなら版を上げない・上げるときの手順）を書く。引数を書き換えない。
        *   `CharacterStorage`：`open`・`getAllRecords`・`putRecord`・`deleteRecords(ids)`（1つのトランザクション）・`getLastOpenedIds`・`setLastOpenedIds`・`clearAll`。同期でトランザクションを作る形・閉じた状態・`onversionchange` の扱いは `UnderlayStorage` と同じ。別のデータベースにした理由を設定のJSDocに書く。
        *   テスト：読み取りの表の全行、知らない版、無いキー、読んだ値を変えても元が変わらないこと。

*   [x] タスク6: キャラクターの一覧の規則
    *   **監査** : あり（新しい規則）
    *   **対象ファイル** :
        *   `./js/edit/CharacterListRules.js`（新規）・`./js/edit/CanvasNameRules.js`（更新。`findFirstFreeNumberedName` の `export` と、コメントの追記だけ）
        *   `./test/edit/CharacterListRules.test.js`（新規）
    *   **作業内容** :
        *   `CanvasNameRules` のコメント：先頭の責務定義・`NAME_MAX_LENGTH`・`normalizeName`・`findFirstFreeNumberedName` の「キャンバス・プロジェクト・フォルダ」の所に、キャラクターの名前（`CharacterListRules`・`CharacterLibrary`）も使うことを足す。
        *   「要件4」の6つの関数。新しい名前の接頭辞「キャラクター 」はこのファイルの1か所。
        *   テスト：番号の空き、別のプロジェクトの名前を数えない、`toCanvasNameKey` を渡した同じ名前の判定（大文字と小文字・記号）、名前順（2 と 10）、みなし、次に開くもの（覚えあり・なし・別のプロジェクト）、消した後（次・前・無し）。

*   [x] タスク7: キャラクターの一覧の管理と保存の手順
    *   **監査** : あり（保存の手順。この作業の中心）
    *   **対象ファイル** :
        *   `./js/edit/CharacterLibrary.js`（新規）
        *   `./js/io/DocumentFileIO.js`（更新。`toCanvasNameKey` のJSDocの「使うのは」に `CharacterLibrary`（注入）を足すだけ）
        *   `./test/edit/CharacterLibrary.test.js`・`./test/edit/CharacterLibrary.save.test.js`・`./test/edit/CharacterLibrary.project.test.js`・`./test/edit/CharacterLibrary.erase.test.js`（新規）
    *   **作業内容** :
        *   「キャラクターの保存の形と手順」と「要件6」のとおり。手順・失敗の扱い・順序の保証をクラスのJSDocに書く。import は `CharacterListRules`・`CanvasNameRules` だけ。依存は `storage`・`serializer`・`toNameKey`・`switchProject` の注入。
        *   自動保存の待ち時間は `CharacterLibrary.js` の定数（500ミリ秒）。同じ値が `js/edit/CanvasLibrary.js` の `AUTOSAVE_DELAY_MS`（`export` しない）にもあるので、定数のJSDocに「キャンバスの自動保存と同じ値にそろえる。キャンバス側は `js/edit/CanvasLibrary.js` の `AUTOSAVE_DELAY_MS`。どちらかを変えるときは両方を変える」と書く。`CanvasLibrary.js` は変えない。
        *   `beginErase()` のJSDocに、断らないこと・受理は呼ぶ側（`SavedDataEraser`）が両方の側について済ませること・捨てる物（タイマー・`#dirtyIds`・`#failedIds`・`#writing`）・進行中だった書き込みの結果を反映しないことを書く。
        *   `countProjectCharacters(projectId)` は数か `null`（「要件6」）。`deleteNodeWithCharacters` が受理しない条件と同じ1つの判定から求める。
        *   公開：`start`・`handleCanvasLibraryChange`・`openCharacter`・`createCharacter`・`renameCharacter`・`deleteCharacter`・`switchProject`・`updateOpenDocument`・`getOpenDocument`・`flushPendingSave`・`hasUnsavedChanges`・`countProjectCharacters`・`deleteNodeWithCharacters`・`beginErase`・`failErase`・`getState`・`onChange`。
        *   `getState()`：`{ loading, busy, canManage, canSwitchProject, openCharacterId, openCharacterName, characters: [{ id, name, isOpen }], project, projects, issue, notice }`。`loading`・`busy` は `CanvasLibrary` の値を合わせた値。`issue` は、`CanvasLibrary` の `canManage` が偽のとき（読み込みの後）も `unavailable`。`canSwitchProject` は `switchProject` の受理と同じ1つの判定から求める（自分の保存先の可否を見ないこととその理由をJSDocに書く）。
        *   テスト（偽の保存先と偽のタイマー）：起動（2つの読み込みのどちらが先でも）、保存先が開けない（`loading` が偽になる・`canManage` が偽）、`CanvasLibrary` が `unavailable` のとき（`issue`・`canManage`・`meta` を書かない）、予約と500ミリ秒、確定、切り替えの前の確定と失敗での中止、失敗の後の書き直し、古い書き込みの結果を反映しない、名前の変更・作る・削除の成功と失敗、開いているものを消した後、プロジェクトに追いつく・追いつくときの保存の失敗・開いているキャンバスが無い間は動かない、みなし。
        *   テスト（プロジェクトの切り替えの受理）：キャラクターの保存先だけが開けないときも `switchProject` は通る（注入の `switchProject` が呼ばれ、`canSwitchProject` が真・`canManage` が偽で、`CanvasLibrary` の通知の後に `project` が替わる）こと、自分か `CanvasLibrary` の `loading`・`busy` が真のときと `CanvasLibrary` の `canManage` が偽のときは、`canSwitchProject` が偽で、注入の `switchProject` を呼ばずに `false` を返すこと。
        *   テスト（処理の途中でプロジェクトが替わる）：作成の `putRecord`・削除の `deleteRecords` を待つ間に `handleCanvasLibraryChange` で別のプロジェクトになったとき、処理の終わりに今のプロジェクトのキャラクターが開いていること、作った記録の `projectId` が押したときのプロジェクトのままであること、処理中の `getState().busy` が真であること。
        *   テスト（プロジェクトの削除）：成功・失敗・記録の削除の失敗、途中で別のプロジェクトの物として出ないこと、読み込みの途中・自分の処理中は `countProjectCharacters` が `null` で `deleteNodeWithCharacters` が `deleteNode` を呼ばずに `false`、保存先が開けないときは0件で `deleteNode` だけが呼ばれること、フォルダは読み込みの途中でもそのまま `deleteNode` へ渡ること。
        *   テスト（消去）：`beginErase()` の後に、タイマーが動いても・`flushPendingSave()` を呼んでも・`updateOpenDocument` を呼んでも書き込みが起きないこと、書き直し待ちがあっても `hasUnsavedChanges()` が偽になること、進行中だった書き込みが後から成功・失敗しても `issue`・`hasUnsavedChanges()` が変わらないこと、`CanvasLibrary` の処理中の通知が先に来ていても消去中に入ること、`failErase()` の後の `unavailable`・未保存・知らせ、消去中でないときの `failErase()` は何もしないこと。

*   [x] タスク8: キャラクターのキャンバスの入力
    *   **監査** : あり（新しい仕組み）
    *   **対象ファイル** :
        *   `./js/core/CharacterToolRules.js`・`./js/core/CharacterInputTracker.js`（新規）
        *   `./js/core/DragTracker.js`・`./js/core/FocusKeyYieldRules.js`・`./js/core/InputModes.js`（更新。コメントの使い手の追記だけ）
        *   `./test/core/CharacterToolRules.test.js`（新規）
    *   **作業内容** :
        *   `CharacterInputTracker(canvas, viewTransform, { isActive, resolveCursorValue })`。公開：`getMode`・`setMode(mode)`（選択・キャンバス移動だけ。ドラッグ中なら中断してから替える）・`isDragging`・`getScreenCoordinate(event)`・`refreshCursor()`・`onModeChange(callback)`。
        *   購読：要素の `mousedown`・`wheel`（`passive: false`）、`document` の `keydown`・`keyup`（`Space`）、`window` の `blur`。`Space` の扱い（譲る要素・`preventDefault`・繰り返し）は `InputTracker` と同じ。中ボタンは `preventDefault` する。
        *   ドラッグは `DragTracker`（閾値0）で、差分を `panBy` へ渡す。
        *   コメントの使い手の追記：`DragTracker` のクラスのJSDocの「使う側は…の4つ」、`FocusKeyYieldRules` の先頭の責務定義の「共有する」の並び、`InputModes` の「値だけを使う側」の並びに、`CharacterInputTracker`（`InputModes` は `CharacterToolRules` も）を足す。

*   [x] タスク9: キャラクターエディタの描画と表示の配線
    *   **監査** : あり（新しい仕組み。大きさを使う計算の持ち主）
    *   **対象ファイル** :
        *   `./js/wiring/CharacterViewWiring.js`（新規）
        *   `./js/palette/ToolPalette.js`・`./js/core/GridSpacingRules.js`・`./js/core/CanvasManager.js`・`./js/core/CanvasCursorTracker.js`（更新。コメントだけ）
    *   **作業内容** :
        *   「要件2」のとおり。部品（`canvas`・`canvasManager`・`rulerRenderer`・`viewTransform`・`inputTracker`・`cursorTracker`・`displayState`・`unitSnapSettings`・`characterLibrary`）は注入で受け、生成するのは `ToolPalette` だけ。`io/` の型を参照しない。
        *   生成のときに、キャンバスと定規の大きさを同期した後、表示の同期の前に、`resetView()` を1回呼ぶ（キャラクターが1つも無い状態で始まっても、原点が中央に出るようにするため。理由をコメントに書く）。`ViewTransform.reset` の引数は `clientWidth / 2`・`clientHeight / 2`（`main.js` の `resetViewToCenter` と同じ）。
        *   `clientWidth`・`clientHeight` を使うのは `resetView`・`zoomStep` の2つだけ。`resize` の順は今の `resizeAndRenderViews` と同じ（キャンバス → 定規 → 描画）。
        *   `displayState.onChange` の登録は `DisplayWiring` の生成の後に行われる前提（`body` のクラスを付けた後に測るため）であることをJSDocに書く。
        *   コメントの直し：`ToolPalette` の先頭の責務定義と引数のJSDoc（`#left-toolbar`・識別子の正本 `TOOL_IDS` に、`#character-toolbar`・`CHARACTER_TOOL_IDS` を並べる）、`GridSpacingRules.computeGridSpacing`（ステータスバーの使い手に `CharacterViewWiring`）、`CanvasManager.resize` の呼び出し元と背景色の注記（`#character-canvas` も同じ）、`CanvasCursorTracker` の `isReadoutSnapSuppressed` を呼ぶ側の記述。

*   [x] タスク10: キャラクターのパネル
    *   **監査** : あり（新しいUI部品）
    *   **対象ファイル** :
        *   `./js/palette/CharacterPalette.js`（新規）
        *   `./js/core/DoublePressRules.js`・`./js/core/ItemListRules.js`・`./js/core/MenuItemRules.js`（更新。コメントの使い手の追記だけ）
    *   **作業内容** :
        *   `render(state)`（`CharacterLibrary.getState()` の形）と、コールバック `onOpen`・`onRename`・`onDelete`・`onCreate`・`onSwitchProject`・`isManageLocked`・`resolveNameEditKey`・`isDoublePress`。要素が欠ければ `console.warn` して配線しない。
        *   行：`.canvas-row`（開いている物は `.current`）に、名前のボタンと🗑。名前は `textContent` と `title` だけで書く。ボタンは押したら `blur()`。🗑は確認の文（「キャラクター「名前」を削除しますか？この操作は取り消せません。」）の後に `onDelete`。
        *   名前の欄・ダブルクリック・開く処理の終わりを待つ扱い・`Enter`／`Esc` の伝播を止める所は `CanvasPalette` と同じ操作にする。プロジェクトの一覧の開閉（覆い・`Esc`・位置）も同じ。
        *   プロジェクトの一覧の項目は、`state.canSwitchProject` が偽の間、開いているもの以外を `disabled` にする（`switchProject` の受理と同じ条件。`isManageLocked` は使わない。`CanvasPalette` は `isManageLocked` で止めているが、写すとキャラクターの保存先だけが開けないときに切り替えられなくなる。理由をコメントに書く）。`isManageLocked` で止めるのは、＋キャラクター・🗑・名前の欄。▾は `CanvasPalette` と同じく `project` が `null` のときだけ押せない。
        *   コメントの使い手の追記（`main.js` が `CharacterPalette` へ注入する）：`DoublePressRules` の先頭の責務定義、`ItemListRules` の `resolveNameEditKey` のJSDoc、`MenuItemRules` の先頭の責務定義のロックの共有の並びと `isCanvasManageLocked` のJSDoc。
        *   知らせの文：`unavailable`（キャラクターの保存先が開けないときと、ベクターエディタの保存先が開けないときの両方）「キャラクターをブラウザに保存できません。キャラクターの作成・名前の変更・削除はできません。」／`writeFailed`「保存に失敗しました。最新の変更は保存されていない可能性があります。」／`characterNameTaken`「同じプロジェクトに同じ名前のキャラクターがあります。」／`projectSwitchFailed`「プロジェクトを切り替えられませんでした。」／`savedDataEraseFailed`「保存データを消去できませんでした。」

*   [x] タスク11: モードを聞く受け口の追加
    *   **監査** : あり（ベクターエディタの入力の部品を変える。省いたときに動きが変わらないことの確認）
    *   **対象ファイル** :
        *   `./js/core/InputTracker.js`（更新。補助 `isEditorActive`）
        *   `./js/wiring/UnderlayWiring.js`・`./js/wiring/FileDropWiring.js`（更新。依存 `isActive`）
    *   **作業内容** :
        *   「働かせない仕組み」の表のとおり、「今、自分が働いてよいか」を聞く受け口だけを足す。`main.js` からはまだ渡さない（渡すのはタスク12）。**省くと常に真**で、このタスクだけを入れても動きは変わらない。
        *   `InputTracker`：第7引数の補助に `isEditorActive`（typedef・`NO_INPUT_ASSIST` の既定・受け取り）を足し、`handleKeyDown` の初めの1条件にする。`keyup`・`blur`・`mouseup` では見ない（理由をコメントに書く）。
        *   `UnderlayWiring`：`isActive` が偽なら、`paste` で何もしない（`preventDefault` もしない）。
        *   `FileDropWiring`：`isActive` が偽でも `preventDefault`・`dropEffect`・`#depth` の数え方は今のまま行い、帯を出さず・取り出さず・読まない。受け付けるかの2か所（帯・`drop`）で同じ結果を使う。
        *   `isActive` は、渡されて関数でなければ `Error`（2つの配線の今の依存の検査と同じ）。`isEditorActive` は、関数でなければ既定（ほかの補助と同じ）。
        *   DOMの購読なのでテストは足さない（「要件7」）。

*   [x] タスク12: モードの切り替えの配線と起動
    *   **監査** : あり（ファイルをまたぐ変更。初めて画面に出る）
    *   **対象ファイル** :
        *   `./js/wiring/EditorModeWiring.js`（新規）
        *   `./js/main.js`・`./index.html`（モードのボタンとその見た目）（更新）
        *   `./js/palette/SidePanelColumn.js`・`./js/wiring/SidePanelWiring.js`（更新。コメントだけ）
    *   **作業内容** :
        *   `EditorModeWiring` と、上の「働かせない仕組み」の表の注入（受け口はタスク4・8・11で足したもの）。
        *   `EditorModeWiring` は、生成のときに、今のモードで `body` のクラス・ボタンの文字・`document.title` を1回同期する（理由をコメントに書く）。
        *   `main.js`：「最後に使っていたモードで始める手順」のとおり、`DisplayState` の生成の隣（`InputTracker` より前）で、`EditorModeStorage.load()`（中で `resolveStoredEditorMode`）→ `EditorModeState` の初めの値、の順に作り、`editorModeState.onChange` で `editorModeStorage.save(editorModeState.getMode())` を呼ぶ。
        *   `canSwitch` の注入は、`canvasFileOperations.getState()`・`characterLibrary.getState()`・2つの `isDragging()` を `canSwitchEditorMode` へ渡すだけ（`main.js` で合わせない）。
        *   コメントの直し：`SidePanelColumn`（先頭の責務定義・構成・引数）と `SidePanelWiring`（引数）の `#side-panel-column` を、`#character-side-panel-column` にも使う書き方にする。
        *   `main.js`：キャラクターエディタの部品を1つのブロックで生成してつなぐ。順は、キャラクターの保存先 → `CharacterLibrary` → 表示の部品（`DisplayWiring` より後）→ パネル・列 → メニュー → `KeyboardShortcuts`（キャラクター）→ `EditorModeWiring`（生成のときに1回同期。大きさの実測と `resetView()` はその前に済んでいてよい。理由は「要件1」）→ 起動の最後の `canvasLibrary.start()` の直後に `characterLibrary.start()`。`canvasLibrary.onChange` に `handleCanvasLibraryChange`。定規の色は読み取った1つの値を2つの `RulerRenderer` へ渡す。カーソルの絵が読めたら `characterInputTracker.refreshCursor()` も呼ぶ。知らせの出し入れの後に `characterSidePanelWiring.relayout()`。
        *   キャラクターのキーの実体：背景・グリッド・パネルを隠すは今の `shortcutActions` の同じ関数、`setMode`・`zoomStep`・`resetView` は `CharacterViewWiring`、`isCancelableDrag` と `cancel` は常に `false`。`isDragging` は `() => characterInputTracker.isDragging() || characterSidePanelWiring.isDragging()`（画面の移動と、キャラクターの列の境目のドラッグ。`characterSidePanelWiring` は `#character-side-panel-column` の `SidePanelWiring`）。キャラクターの `KeyboardShortcuts`・`MenuBarWiring` と、上の `canSwitch` の `isCharacterDragging` へ、この同じ1つを渡す（ベクターエディタの側は今の `shortcutActions.isDragging`）。
        *   `visibilitychange`・`pagehide`・`beforeunload` にキャラクターの分を足す。`syncCanvasNameDisplay` の `document.title` を除き、JSDocを直す。

*   [x] タスク13: 一緒に消えるもの（プロジェクトの削除・保存データの消去）
    *   **監査** : あり（消す手順）
    *   **対象ファイル** :
        *   `./js/edit/SavedDataEraser.js`・`./js/palette/CanvasPalette.js`・`./js/core/MenuItemRules.js`（`title` の並びだけ）・`./js/main.js`（更新）
        *   `./test/edit/SavedDataEraser.test.js`・`./test/palette/CanvasPalette.test.js`（更新）
    *   **作業内容** :
        *   「要件6」と手順の表のとおり。受理は、`getState()` と `characterLibrary.getState()` の `loading`・`busy` の4つがどれも偽のときだけ（確認の文の前に、1か所で見る）。
        *   `beginErase()` は キャンバス（偽ならやめる）→ キャラクター（断らない）の順。受理から最初の `clearAll()` までに `await` を挟まない。失敗・予期しない例外のときは、両方の `failErase()` を呼ぶ（片方が例外を投げても、もう片方と `reportFailure()` を呼ぶ）。クラスのJSDoc（受理・消す範囲・順・書き戻しを止める仕組み・失敗の扱い）を直す。
        *   `CanvasPalette`：プロジェクトの🗑では、確認の文の前に `countProjectCharacters` を呼び、`null` なら何もしない。フォルダ・キャンバスでは呼ばない。`main.js` は `characterLibrary.countProjectCharacters` を渡す。
        *   テスト：受理（キャラクターの側だけが読み込み中・処理中のとき、確認の文も `beginErase`・`clearAll` も1つも呼ばれず、後でもう一度消去できること）、`canvasLibrary.beginErase()` が偽のときにキャラクターの側を呼ばないこと、`beginErase` の2つから最初の `clearAll` まで同じ同期区間であること、消す順、新しい保存先の失敗・例外、両方の `failErase`（片方が例外のとき・予期しない例外のときを含む）、確認の文（キャラクターが0件・1件以上・`null`（確認も削除も呼ばれない）・フォルダ（数を聞かない））、消去の確認の文。

*   [x] タスク14: 開発資料への反映（固定タスク）
    *   **監査** : なし（更新予定の反映だけ）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md`（更新）
    *   **作業内容** :
        *   『開発資料の更新予定』の各項（各タスクで追記した分を含む）を、資料の冒頭の記載基準に従って反映する。今の形だけを書き、Phaseの番号・経緯・REQ/RESへの参照は書かない。ソースに書いてある決まりの中身は書き写さない。
        *   反映の後に `node tools/check-rules.js` が通ることを確かめる（import の表を読むため）。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 今のモードの規則・状態・保存先
*   **作業内容** :
    *   `js/core/EditorModeRules.js` 新規：`EDITOR_MODE`・`isEditorMode`（補助。状態・保存先が知らない値を弾くため）・`getEditorModeLabel`・`resolveNextEditorMode`・`resolveStoredEditorMode`・`canSwitchEditorMode`・`resolveDocumentTitle`。
    *   `js/core/EditorModeState.js` 新規：`getMode`・`isVector`・`isCharacter`・`setMode`（知らない値は警告のみ・同値は通知なし）・`onChange`。リスナーの例外は1件ずつ捕捉。
    *   `js/io/EditorModeStorage.js` 新規：キー `oz-vector-editor.editorMode`、`load`・`save`・`clear`、`getStorage` 注入、例外を投げない。
    *   `js/io/PngSizeStorage.js`：先頭コメントの並びに `EditorModeStorage` を足しただけ。
    *   テスト新規：`test/core/EditorModeRules.test.js`・`test/core/EditorModeState.test.js`・`test/io/EditorModeStorage.test.js`。
    *   `node --test` 全件合格（7038件）、`node tools/check-rules.js` 合格。

### タスク2: 画面の移動・拡大縮小の決まりを共用できる形へ分ける
*   **作業内容** :
    *   `js/core/CanvasInputRules.js` 新規：`WHEEL_ZOOM_STEP`（JSDocごと移動）・`resolveWheelZoomFactor`・`toCanvasScreenPoint`・`isPanPress`。
    *   `js/core/InputTracker.js`：`WHEEL_ZOOM_STEP` の定義を除き、`getScreenCoordinate`・`handleWheel`・`handleMouseDown`（左ボタンの画面の移動の条件のみ）が `CanvasInputRules` を呼ぶ形へ。中ボタンの枝・判定の順・`#pressMode = null` は不変。`WHEEL_ZOOM_STEP` の再エクスポートはしていない。
    *   `js/core/StatusReadoutRules.js`：`formatZoomReadout` を足し、先頭の責務定義へ倍率を追記。
    *   `js/main.js`：`WHEEL_ZOOM_STEP` の import 元を `CanvasInputRules.js` に替え、`syncZoomDisplay` は `formatZoomReadout` を使う（import を足した）。
    *   テスト：`test/core/CanvasInputRules.test.js` 新規、`test/core/StatusReadoutRules.test.js` に倍率の文字を追記。
    *   `node --test` 全件合格（7046件）、`node tools/check-rules.js` 合格。

### タスク3: キャラクターエディタの画面の要素とモードごとの出し分け
*   **作業内容** :
    *   `index.html` のCSS：末尾に塊「モードごとの出し分け」（2つのルールと、直前のコメントに2つの属性の使い分け・`is-character-mode` を付けるのは `EditorModeWiring` だけ）を足した。`#editor-canvas`・`#ruler-horizontal`・`#ruler-vertical`・`#cursor-readout`・`#grid-size-readout`・`:has(#canvas-list-panel.is-project-menu-open)` のルールにキャラクター側の id を並べた（`:has(:is(#canvas-list-panel, #character-list-panel).is-project-menu-open)`）。`.side-panel:last-child .character-list`（`flex: 1 1 0; height: auto`）と `.character-empty-notice`（`z-index: 2`・`pointer-events: none`・`[hidden]` の非表示を明示）を足した。
    *   `index.html` の要素：`#character-canvas`・`#character-empty-notice`（`hidden` で始める）・`#character-ruler-horizontal`・`#character-ruler-vertical`・`#character-menu-backdrop`・`#character-menu-bar`（1行目に `#menu-bar` と並べる）・`#character-option-row`（空の行）・`#character-toolbar`（`tool-character-select`・`tool-character-pan`。`data-sprite-icon-from`）・`#character-side-panel-column`/`#character-list-panel`（要件どおりの id 一式）・ステータスバーの左側（`#character-name-display`・`#character-cursor-readout`・`#character-grid-size-readout`）・右側の倍率のまとまり（`#character-zoom-display`・`#character-view-reset`）。
    *   属性：ベクター側 `data-mode-only="vector"`＝`#menu-bar`・2行目のオプションバーの行・ステータスバーの左側・`#view-outline-toggle`・`#view-underlay-toggle`・倍率のまとまり。`data-mode-only-keep-size="vector"`＝`#editor-canvas`・定規2本・`#left-toolbar`・`#side-panel-column`・`#window-dev-panel`。キャラクター側は同じ形。モードのボタンは置いていない。
    *   `js/wiring/ToolIconWiring.js`：`data-sprite-icon-from` に対応。名前ごとに1回だけ読み、同じ名前を指す全ボタンへ描く（`loadAndDrawIcons`・`collectButtonsByName`）。描き直し・失敗の扱いは同じ。`asset/sprite/ICONS.md` に説明を1行（表には足さない）。
    *   `test/core/SpriteIconRules.list.test.js`：`data-sprite-icon-from` の値がすべて `data-sprite-icon` の値の中にあるテストを足した。
    *   `node --test` 全件合格（7047件）、`node tools/check-rules.js` 合格。

### タスク4: モードごとのメニューとキー
*   **作業内容** :
    *   `js/core/CharacterMenuItemRules.js` 新規：`CHARACTER_MENU_DEFINITIONS`（ファイル：新規キャラクター・区切り・保存データをすべて消去する／表示：背景（黒）・グリッド・区切り・拡大・縮小・表示のリセット・区切り・パネルを隠す）。共通の項目は `MENU_DEFINITIONS` から `id` で取り出し（`pickMenu`。無ければ `Error`）、新しく書くのは `newCharacter`（`command: 'createCharacter'`）だけ。`resolveCharacterMenuItemStates({ fileState, display, characterState })`：共通の項目は `resolveMenuItemStates` の結果から取り出し、`newCharacter` は `!isCanvasManageLocked(characterState)`。項目を足す手順は定義の直前のJSDocに書いた。
    *   `js/core/KeyboardShortcuts.js`：`SHORTCUT_BINDINGS` のエントリに `modes`（省くとベクターのみ）を足し、両方で働く9エントリ（V・H・`resetView`・`zoomStep`2つ・`cancel`・X・C・Tab）に `modes: BOTH_MODES`。コンストラクタの第3引数 `{ mode, isActive }`（`mode` が知らない値・`isActive` が関数でないと `Error`。コールバックの有無の検査は `mode` のエントリの範囲）。`#handleKeyDown` の最初に `isActive()` が偽なら返る。表のJSDocの「2件以上ない」を「同じモードの中で」に直し、`modes` の手順を書いた。
    *   `js/palette/MenuBar.js`：オプション `barSelector`・`backdropSelector`（省くと `#menu-bar`・`#menu-backdrop`）。
    *   `js/wiring/MenuBarWiring.js`：オプション `barSelector`・`backdropSelector`・`itemSource`（`{ menus, resolveItemStates, onChange }`）。`itemSource` があるときは `canToggleCompound`・`hasUnderlay`・`canvasFileOperations` を検査せず・使わない。`isDragging`・`runShortcutAction` は常に必須。省いたときの動きは不変。
    *   `js/core/MenuItemRules.js`：先頭コメントの使い手に `CharacterMenuItemRules` を足しただけ。
    *   テスト：`test/core/CharacterMenuItemRules.test.js` 新規（項目・順・区切り・共通項目が同じ定義・8通りのロック・✓）。`MenuItemRules.test.js` にキャラクターのメニューのキー6件とモード `character` の `KeyboardShortcuts` の突き合わせ。`KeyboardShortcuts.keydown.test.js` にモードごとのキー（表を書いて省略時が今と同じこと、キャラクターのモードで図形・塗り・下絵などが働かず `preventDefault` もされないこと、`isActive` が偽なら何も起きないこと、コールバックの有無・不正値）。
    *   `node --test` 全件合格（7069件）、`node tools/check-rules.js` 合格。

### タスク5: キャラクターの形式と保存先
*   **作業内容** :
    *   `js/io/CharacterSerializer.js` 新規：`createEmptyDocument()`・`readRecord(raw)`（読み取りの表のとおり。`parts` は `structuredClone` で複製し、引数を書き換えず元と構造を共有しない。複製できない値を含む `parts` は `null`）。版の定数のJSDocに、パーツの値を足すときの決まり（無いキーは既定の値・古い記録が開けるなら版を上げない・上げる手順）を書いた。
    *   `js/io/CharacterStorage.js` 新規：`open`・`getAllRecords`・`putRecord`・`deleteRecords(ids)`（1トランザクション）・`getLastOpenedIds`・`setLastOpenedIds`・`clearAll`。同期でトランザクションを作る形・閉じた状態・`onversionchange` は `UnderlayStorage` と同じ。`meta` ストアは `keyPath: 'key'` の `{ key, value }`。別のデータベースにした理由は設定のJSDocに書いた。
    *   テスト新規：`test/io/CharacterSerializer.test.js`（読み取りの表の全行・知らない版・無いキー・元が変わらないこと）。
    *   `node --test` 全件合格（7084件）、`node tools/check-rules.js` 合格。

### タスク6: キャラクターの一覧の規則
*   **作業内容** :
    *   `js/edit/CharacterListRules.js` 新規：`resolveCharacterProjectId(recordProjectId, projects)`・`listProjectCharacters`・`findCharacterNameConflict`・`nextCharacterName`・`resolveOpenCharacterId`・`resolveCharacterAfterDelete`。引数はオブジェクト（`characters`・`projects`・`projectId`…）。`projects` は `[{id, name}]`（構成の木は受けない）。接頭辞「キャラクター 」はこのファイルの1か所。import は `CanvasTreeRules`（`compareNodeNames`）・`CanvasNameRules`（`findFirstFreeNumberedName`・`normalizeName`）だけ。
    *   `js/edit/CanvasNameRules.js`：`findFirstFreeNumberedName` を `export`。先頭の責務定義・`NAME_MAX_LENGTH`・`normalizeName`・`findFirstFreeNumberedName` のコメントにキャラクターも使うことを追記しただけ。
    *   テスト新規：`test/edit/CharacterListRules.test.js`（番号の空き・別プロジェクトを数えない・`toCanvasNameKey` での同じ名前・名前順・みなし・次に開くもの・消した後）。
    *   `node --test` 全件合格（7109件）、`node tools/check-rules.js` 合格。

### タスク7: キャラクターの一覧の管理と保存の手順
*   **作業内容** :
    *   `js/edit/CharacterLibrary.js` 新規：公開は計画どおり（`start`・`handleCanvasLibraryChange`・`openCharacter`・`createCharacter`・`renameCharacter`・`deleteCharacter`・`switchProject`・`updateOpenDocument`・`getOpenDocument`・`flushPendingSave`・`hasUnsavedChanges`・`countProjectCharacters`・`deleteNodeWithCharacters`・`beginErase`・`failErase`・`getState`・`onChange`）。import は `CharacterListRules`・`CanvasNameRules` だけ。手順・失敗の扱い・順序の保証・消去・プロジェクトの削除はクラスのJSDoc、`AUTOSAVE_DELAY_MS`（500）にはキャンバス側とそろえる決まりを書いた。受理の判定は `#canAcceptManage`・`#canAcceptProjectSwitch`（`canSwitchProject` と同じ）・`#canCountProjectCharacters`（`countProjectCharacters` と `deleteNodeWithCharacters` 共通）の各1か所。
    *   `js/io/DocumentFileIO.js`：`toCanvasNameKey` のJSDocの「使うのは」に `CharacterLibrary`（注入）を足しただけ。
    *   テスト新規：`test/edit/CharacterLibrary.test.js`（起動・保存先が使えない・開く/作る・名前の変更・削除・追いつきとみなし）、`.save.test.js`（自動保存・確定・失敗・古い結果）、`.project.test.js`（切り替えの受理・処理の途中の切り替え・プロジェクトの削除と数）、`.erase.test.js`（消去）。
    *   `node --test` 全件合格（7170件）、`node tools/check-rules.js` 合格。
    *   指摘の修正（`CharacterLibrary.js` と `.save.test.js` のみ）：(1) 作成・削除の書き込みに成功したときも `#failedIds` が空なら `'writeFailed'` を解く（`createCharacter` と `#forgetRecords` で `#clearWriteIssueIfSettled()`）。(2) 中身に未保存の変更（`#dirtyIds`）がある識別子の `renameCharacter` は `updatedAt` を今にする（名前だけなら変えない）。(3) 削除に失敗して `#removingIds` から戻すとき（`deleteCharacter`・`deleteNodeWithCharacters` の2か所）、戻した物に `#dirtyIds` の物があり書き込みができるなら、`#restoreRemoving` が `#scheduleSave`（タイマーを張る1か所。`updateOpenDocument` も使う）で張り直す。JSDoc とテスト（`.save.test.js` 末尾）もそろえた。

### タスク8: キャラクターのキャンバスの入力
*   **作業内容** :
    *   `js/core/CharacterToolRules.js` 新規：`CHARACTER_TOOL_IDS`（`character-select`・`character-pan`）・`resolveCharacterTool(mode)`・`resolveCharacterToolMode(toolId)`（一覧外は `null`）。ツールを足す手順を先頭のコメントに書いた。
    *   `js/core/CharacterInputTracker.js` 新規：`getMode`・`setMode`（選択・キャンバス移動以外は警告のみ。`DragTracker.cancel()` で中断してから替える。替わったときだけ通知）・`isDragging()`（メソッド）・`getScreenCoordinate`（`toCanvasScreenPoint`）・`refreshCursor`（`resolveCursorScene`→`resolveSceneCursor`→注入の `resolveCursorValue`。前の値と違うときだけ当てる）・`onModeChange`。購読は要素の `mousedown`・`wheel`（`passive: false`）、`document` の `keydown`・`keyup`、`window` の `blur`。`keydown` の `Space` だけ `isActive()` を見る（`keyup`・`blur` は止めない）。中ボタンは `preventDefault`。画面の移動は `DragTracker`（閾値0・click抑止 `always`）で `panBy`。「画面の移動でない左の押下」の所に、後の作業の入口のコメントを置いた。
    *   コメントの使い手の追記：`DragTracker`（4つ→5つ）・`FocusKeyYieldRules`・`InputModes`。
    *   テスト新規：`test/core/CharacterToolRules.test.js`。
    *   `node --test` 全件合格（7183件）、`node tools/check-rules.js` 合格。

### タスク9: キャラクターエディタの描画と表示の配線
*   **作業内容** :
    *   `js/wiring/CharacterViewWiring.js` 新規：注入は `canvas`・`canvasManager`・`rulerRenderer`・`viewTransform`・`inputTracker`・`cursorTracker`・`displayState`・`unitSnapSettings`・`characterLibrary`。生成するのは `ToolPalette`（`#character-toolbar`・`CHARACTER_TOOL_IDS`）だけ。公開は `resize()`・`resetView()`・`zoomStep(direction)`・`selectTool(mode)`。生成の順は 大きさの同期 → `resetView()` 1回 → 表示の同期1回（理由はクラスのJSDoc）。`clientWidth`・`clientHeight` を読むのは `resetView`・`zoomStep` だけ。`resize` の順は キャンバス → 定規 → 描画。`displayState.onChange` は `DisplayWiring` の生成の後に登録される前提をJSDocに書いた。開いているキャラクターの識別子が替わったとき（無くなったときを含む）に `resetView()`。名前の表示（読み込み中・（キャラクターなし）・`⚠ `）・案内（`#character-empty-notice`）・座標・グリッド間隔・倍率・ツールの押し込みを同期。座標の丸めは `isReadoutSnapSuppressed`（`ModeSwapRules`）を `baseMode` だけ今のツールで呼ぶ。
    *   コメントだけ直した：`ToolPalette`（責務定義・引数）、`GridSpacingRules.computeGridSpacing`、`CanvasManager`（背景色の注記・`resize` の呼び出し元）、`CanvasCursorTracker`。
    *   `node --test` 全件合格（7183件）、`node tools/check-rules.js` 合格。

### タスク10: キャラクターのパネル
*   **作業内容** :
    *   `js/palette/CharacterPalette.js` 新規（import なし）：`render(state)`（`CharacterLibrary.getState()` の形）と、コールバック `onOpen`・`onRename`・`onDelete`・`onCreate`・`onSwitchProject`・`isManageLocked`・`resolveNameEditKey`・`isDoublePress`（関数でなければ `Error`。要素が欠ければ `console.warn` して配線しない）。行は `.canvas-row`（開いている物は `.current`）に名前のボタンと🗑（確認の文は計画どおり）。名前は `textContent`・`title` のみ。名前の欄・ダブルクリック（`mousedown`/`mouseup` と開く処理の終わりの待ち）・`Enter`／`Esc` の伝播停止・プロジェクトの一覧の開閉（覆い・`Esc`・位置）は `CanvasPalette` と同じ操作。欄を出している間は一覧の作り直しだけ延ばし（`#deferredState`）、閉じるとき最後の状態で作り直す（対象の行が無くなった・`loading` なら欄を取りやめてから作り直す）。プロジェクトの一覧の項目は `canSwitchProject` が偽の間、開いているもの以外を `disabled`（`isManageLocked` は使わない理由をJSDocに書いた）。`isManageLocked` で止めるのは＋キャラクター・🗑・名前の欄、▾は `project` が `null` のときだけ押せない。知らせの文は計画の5種（`#character-notice`＝`issue`、`#character-name-notice`＝`notice`）。
    *   コメントの使い手の追記のみ：`DoublePressRules` の先頭の責務定義、`ItemListRules.resolveNameEditKey` のJSDoc、`MenuItemRules` の先頭の責務定義と `isCanvasManageLocked` のJSDoc。
    *   `node --test` 全件合格（7183件）、`node tools/check-rules.js` 合格。

### タスク11: モードを聞く受け口の追加
*   **作業内容** :
    *   `js/core/InputTracker.js`：補助 `InputAssist` に `isEditorActive`（typedef・`NO_INPUT_ASSIST` の既定＝常に真・受け取り。関数でなければ既定）を足し、`handleKeyDown` の初めの1条件にした。`keyup`・`blur`・`mouseup` では見ない（理由は typedef に記載）。
    *   `js/wiring/UnderlayWiring.js`：依存 `isActive`（省くと常に真・渡されて関数でなければ `Error`）。偽なら `paste` で何もしない（`preventDefault` もしない）。
    *   `js/wiring/FileDropWiring.js`：依存 `isActive`（同上）。受け付けるかを `isAccepted()`（`isActive()` かつ `acceptsFileDrop`）の1か所にし、帯（`refreshBand`）と `drop` で使う。`preventDefault`・`dropEffect`・`#depth` は今のまま。
    *   `main.js` からはまだ渡していない。テストは足していない（DOMの購読）。
    *   `node --test` 全件合格（7183件）、`node tools/check-rules.js` 合格。

### タスク12: モードの切り替えの配線と起動
*   **作業内容** :
    *   `js/wiring/EditorModeWiring.js` 新規：`#editor-mode-switch` の `click`（`blur()` → `canSwitch()` が偽なら何もしない → 残るフォーカスを `blur()` → `leaveHandlers[今のモード]()` → `setMode(次)`）。`#sync()`（`body` の `is-character-mode`・ボタンの文字・`document.title`）を生成のときに1回と `EditorModeState.onChange` で呼ぶ（理由はクラスのJSDoc）。`document.title` を書くのはここだけで、名前は `titleSources[モード] = { getName, onChange }`。公開メソッドは無い。
    *   `index.html`：1行目の初めに `<div class="toolbar-group"><button id="editor-mode-switch" class="tool-btn"></button></div>`（文字の初期値は書かない）。
    *   `js/main.js`：`DisplayState` の隣（3.2.1.）で `EditorModeStorage.load()` → `EditorModeState` の初めの値・`onChange` で `save`。`InputTracker` の補助 `isEditorActive`、`UnderlayWiring`・`FileDropWiring` の `isActive`、ベクターの `KeyboardShortcuts` の第3引数 `{ mode, isActive }`。定規の色は1つの値 `rulerColors` を2つの `RulerRenderer` へ。`requestCursorRefresh` から `characterInputTracker.refreshCursor()` も呼ぶ。`visibilitychange`・`pagehide`・`beforeunload` にキャラクターの分。`syncCanvasNameDisplay` の `document.title` を除きJSDocを直した。「// 8.2.」に、キャラクターの保存先 → `CharacterLibrary`（`canvasLibrary.onChange` と生成の直後に `handleCanvasLibraryChange`）→ 表示の部品 → パネル・列（`characterLibrary.onChange` で `render`・`relayout`）→ メニュー → `KeyboardShortcuts`（キャラクター）→ `EditorModeWiring` の順で集めた。起動の最後は `canvasLibrary.start()` の直後に `characterLibrary.start()`。
    *   キャラクターのキーの実体 `characterShortcutActions`（背景・グリッド・パネルを隠すは `shortcutActions` の同じ関数、`setMode`・`zoomStep`・`resetView` は `CharacterViewWiring`、`cancel`・`isCancelableDrag` は偽、`isDragging` は `characterInputTracker.isDragging() || characterSidePanelWiring.isDragging()`）を、キャラクターの `KeyboardShortcuts`・`MenuBarWiring`・`canSwitchEditorMode` の `isCharacterDragging` へ渡す。
    *   コメントだけ直した：`SidePanelColumn`（先頭の責務定義・構成・引数）・`SidePanelWiring`（引数）。
    *   `node --test` 全件合格（7183件）、`node tools/check-rules.js` 合格。

### タスク13: 一緒に消えるもの（プロジェクトの削除・保存データの消去）
*   **作業内容** :
    *   `SavedDataEraser`：依存に `characterLibrary`・`characterStorage`・`editorModeStorage` を足した。受理は `getState()` と `characterLibrary.getState()` の `loading`・`busy` の4つを確認の前に1か所で見る。`canvasLibrary.beginErase()`（偽ならやめる）→ `characterLibrary.beginErase()` の順で、最初の `clearAll()` まで `await` を挟まない。消す順は キャンバス → 下絵 → キャラクター → PNGの大きさ → フリーハンドの精度 → モード。失敗・予期しない例外は1つの `#recover()`（`canvasLibrary.failErase()` → `characterLibrary.failErase()` → `reportFailure()`。1つずつ例外を捕捉して続ける）を通る。クラスのJSDocを直した。
    *   `CanvasPalette`：必須のコールバック `countProjectCharacters` を足し、`#requestDelete` のプロジェクトのときだけ確認の前に呼ぶ（`null` なら確認も削除もしない。1件以上なら「…中身ごと削除しますか？キャラクター n件も消えます。この操作は取り消せません。」）。消去の確認の1回目の文に「キャラクター」を足した。`MenuItemRules` の「保存データをすべて消去する」の `title` も同じ並びにした。
    *   `main.js`：`onDeleteNode` を `characterLibrary.deleteNodeWithCharacters(id, (nodeId) => canvasLibrary.deleteNode(nodeId))` に、`countProjectCharacters` を `characterLibrary.countProjectCharacters` にした。`SavedDataEraser` の生成は、`characterLibrary`・`characterStorage` の宣言の後（8.2 のブロックの `characterLibrary` の直後）へ移した。
    *   テスト：`SavedDataEraser.test.js`（キャラクターの側だけの読み込み中・処理中の受理と再度の消去、`beginErase` が偽のときにキャラクターの側を呼ばないこと、2つの `beginErase` から最初の `clearAll` まで同じ同期区間、消す順、新しい保存先の失敗・例外、両方の `failErase`（片方の例外・予期しない例外））・`CanvasPalette.test.js`（0件・1件以上・`null`・フォルダ/キャンバスで数を聞かない・消去の確認の文）を更新。
    *   `node --test` 全件合格（7192件）、`node tools/check-rules.js` 合格。

### タスク14: 開発資料への反映（固定タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` を、更新予定の各項どおりに反映した。1章：`io/` の行の保存先に「キャラクターの記録」、「表で照らせない向き」の `edit/` 内の import に `CharacterLibrary`・`CharacterListRules` の形、`core/` 内の import に `CharacterInputTracker` の `DragTracker`。2章：今のモード・画面の出し分け・タイトル・要素の属性、キャラクターの中身の形式、キャラクターの一覧の状態の3行を足し、アイコンの対応（`data-sprite-icon-from`）・再描画のきっかけ（`CharacterViewWiring`）・名前の正規化（`CharacterListRules`）・キャンバス要素の大きさを使う計算（`CharacterViewWiring` の `resetView`・`zoomStep`、例外を `CanvasInputRules` の `toCanvasScreenPoint` へ）を直した。3章：「複数のファイルに書き足す手順」に3件、「テストを置かないもの」に `CharacterStorage`・`CharacterInputTracker`。
    *   実コードと照合した（`CharacterLibrary`・`CharacterListRules`・`CharacterInputTracker` の import、`toCanvasScreenPoint` が `clientWidth` を使うこと、`InputTracker.getScreenCoordinate` が `toCanvasScreenPoint` を呼ぶだけであること、各コメントの置き場）。import の表は変えていない。

### 通しの監査の後の修正
*   `js/main.js` の `syncCanvasNameDisplay` のJSDocの「`<キャンバス名> - OZ Vector Editor`とし」を「キャンバス名とし」に直した（コメントだけ）。
*   `index.html` のCSSコメントの「1行目はメニューバーだけ・左端がメニューバー」を、モードの切り替えのボタンとメニューバーの形に直した（`.toolbar`・`.toolbar-row`・`.menu-bar` のコメント）。ツールバーの幅の見積もりの1行目は、ボタン約178px（キャラクターエディタは約204px）＋区切り17px＋メニューバーを足して約441px（キャラクターエディタは約363px）に直し、どちらも1280pxに収まることを1行足した。
*   `CharacterLibrary.updateOpenDocument`：削除の書き込みを待つ間（`#removingIds`）も `#dirtyIds` に入れる（タイマーは張らない）。削除に失敗して戻したとき `#restoreRemoving` が張り直し、成功したら `#forgetRecords` が除く。クラスのJSDocと `updateOpenDocument` のJSDocをそろえた。
*   テスト（`CharacterLibrary.save.test.js`）：削除を待つ間に替えた中身が、削除に失敗した500ミリ秒後に書かれること、削除に成功したら何も書かれないことを足した。

### テストプレイ
*   2026-12-17、発注者がテストプレイを行い、OKの回答（テストプレイ後の修正なし）。

## 5. 懸念事項・要確認ポイント
* **計画のときの状態**：`node --test` は 7,021 件合格・失敗 0、`node tools/check-rules.js` は違反 0 件。
* **REQの【関係する範囲】の外で読んだもの**：`CursorSpriteWiring`・`CursorSceneRules`・`CursorShapeRules`（カーソルの見た目をそろえられるか）、`CanvasFileOperations` の状態と知らせ（切り替えの受理・消去の失敗の知らせ）、`UnderlayController.handleCanvasLibraryChange`（`CanvasLibrary` に追いつく形の手本）、`FileDropRules`・`UnderlayToolRules`・`UnderlayTransferRules`（止め方）、`SidePanelLayoutRules`（パネル1枚で成り立つか）、`AltKeyGuard`・`ModifierKeyTracker`（止めてよいか）、`InputModes`、`ListIconWiring`、`FreehandToleranceStorage`、`DocumentSerializer`・`SpriteSerializer` の識別子の行（名付けをそろえる）、`asset/sprite/ICONS.md` と一覧の突き合わせのテスト、`tools/check-rules.js` の先頭。
* **REQに無く、計画で決めたこと**（違えば直す）：
    *   別のキャラクターを開いたときは、画面の位置と倍率を初めの表示に戻す（キャンバスの切り替えと同じ）。モードの切り替えだけなら変わらない。
    *   プロジェクトの切り替えに追いつくときは、前のキャラクターの保存の完了を待たずに次を開く（保存に失敗しても、変更はメモリと `#dirtyIds` に残り、書き直すので失われない）。
    *   ベクターエディタの保存先が開けないとき（その場限りのプロジェクトのとき）は、キャラクターの保存先が開けても、管理とプロジェクトの切り替えを止める。
    *   プロジェクトの切り替えに失敗したときの知らせを、キャラクターのパネルに足す（ベクターエディタの知らせが見えないため）。
    *   メニュー「保存データをすべて消去する」の `title` の並びにも「キャラクター」を足す（確認の文と食い違わせないため）。
    *   キャラクターが無いときの名前の表示は「（キャラクターなし）」、タイトルは「OZ Vector Editor」。
    *   モードの切り替えは、キャラクターの読み込み中・処理中も受け付けない。
    *   キャラクターの読み込みが終わるまで（起動の初めの短い間）は、ベクターエディタのプロジェクトの🗑を押しても何も起きない。キャラクターの保存先が開けないときは読み込みが終わった扱いなので、今までどおり消せる。
    *   「保存データをすべて消去する」は、キャラクターの側の読み込み中・処理中も受け付けない。
    *   ベクターエディタの保存先が開けないときも、キャラクターのパネルには、キャラクターの保存先が開けないときと同じ知らせを出す。
    *   `?dev` の確認用ウィンドウは、ベクターエディタの図形を扱う物なので、キャラクターエディタの間は隠す。
* **古くなるコメント**：`js/io/CanvasStorage.js` の先頭の「IndexedDBのAPIを呼ぶのは本モジュールと、（中略）`UnderlayStorage`だけ」は、`CharacterStorage` を足すと事実と違う。REQが「変えない」とするファイルなので、この計画では触れない。コメントの1行だけ直してよいかの判断が要る。
* **複数のタブ**：同時に開いたタブの間の整合は、キャンバスと同じく扱わない（後から書いた側が残る）。
* **自動保存の待ち時間**：500ミリ秒が `CanvasLibrary.js` と `CharacterLibrary.js` の2か所になる（`CanvasLibrary.js` を変えないため）。そろえる決まりは `CharacterLibrary` 側の定数のJSDocに書く。
* **テストプレイで見てほしい所**：キャラクターが1つも無い状態で始めたとき（どちらのモードで始めても）、キャラクターエディタの原点が画面の中央に出ること／ベクターエディタの見た目がボタンと区切りの線のほか変わらないこと／線を引いている途中・スポイトの待ち受け中・`Space` を押したままの切り替え／キャラクターエディタの間にプロジェクトを切り替えて戻ったときの、ベクターエディタの表示の中心／`Tab` で隠したままの切り替え／2つのモードのカーソル・グリッド・定規の見た目が同じこと／キャラクターエディタでファイルを落としてもページが変わらないこと／右の列のパネル1枚の高さ（窓の大きさを変えたとき・折りたたみ）／幅の狭い画面でのステータスバー。
* **タスク3で判断した点**：
    *   1行目の `#menu-bar` と `#character-menu-bar` は同じ行に並べ、行ごとは隠していない（タスク12でモードのボタンを1行目の初めに置いたとき、ボタンが両モードで共用できるため）。キャラクターモードでは `#menu-bar` が `display: none` でも、兄弟の区切りの線の規則（`~`）が効き、`#character-menu-bar` の左に線が出る。ボタンを足した後は意図どおりの線になる（ボタンが無い間のキャラクターモードでは線だけが先に出る。画面は今はベクターエディタのまま）。
    *   `#character-empty-notice` は `hidden` で始める（`CharacterViewWiring` の生成のときの同期で出し入れを決める。タスク9）。文言は REQ 要件4が決めた「キャラクターがありません。「＋キャラクター」で作れます」（句点なし）とする。
    *   `#character-list-add` の中身は `<span>キャラクター</span>`（クラス無し）。`.canvas-panel-body` は CSS に定義が無いクラスなので、キャラクターのパネルの中身には付けていない。
    *   目視確認の推奨：ベクターエディタの見た目が変わらないこと（特に上端の2行の高さ・ステータスバー・右の列の高さ）。キャラクター側の要素は今は `body` のクラスが付かないので全部隠れている。
* **タスク4で判断した点**：
    *   `resolveCharacterMenuItemStates` の引数は、`resolveMenuItemStates` の `facts` の部分（`fileState`・`display`）に `characterState` を足した形。「保存データをすべて消去する」は `fileState`（`canvasFileOperations`）で判定し、キャラクターの側は見ない（計画の「共通の項目は結果から取り出す」のとおり）。受理の本体は `SavedDataEraser`（タスク13）が両方の側を確かめる。タスク12で `itemSource.resolveItemStates` を作るとき、この形で値を渡すこと。
    *   `MenuBar`・`MenuBarWiring` を2つ作る場合、どちらも `hostElement`（`header#toolbar`）の `is-menu-open` を付け外しする。片方が開いている間にもう片方は開かない（隠れているため）ので問題は出ないが、目視で確認したい。
    *   キャラクターのモードの `KeyboardShortcuts` の `setMode` の引数は `OperationMode.SELECT`／`PAN` のまま。キャラクター用の `setMode` の実体（`CharacterViewWiring.selectTool`）への注入はタスク12。
* **タスク5で判断した点**：
    *   `parts` が `null` のときは「あって配列でない」として読めない（`undefined` だけを「無い」とする）。`document.version` の読み取り結果は記録の版のまま持つ（現行版が1のみなので1）。
    *   `meta` の値の形（`{ key, value }`）は `CharacterStorage` の内側に閉じており、`getLastOpenedIds` は覚えが無い・オブジェクトでない値のとき空のオブジェクトを返す。
    *   `CharacterStorage` は `indexedDB` に依存するためテストを置かない（計画どおり）。開発資料の「テストを置かないもの」への追記はタスク14の更新予定に既にある。
* **タスク6**：`resolveCharacterAfterDelete` の `characters` は「消す前の全キャラクター」、`deletedId` が並びに無ければ `null`。`resolveCharacterProjectId` は記録の `projectId`（文字列）を直接取る（キャラクターのオブジェクトではない）。タスク7の `CharacterLibrary` はこの形で呼ぶこと。
* **タスク7で判断した点**：
    *   `getState().notice` の形：`{ kind: 'characterNameTaken', name }`（名前は変えようとした名前）・`{ kind: 'projectSwitchFailed' }`・`{ kind: 'savedDataEraseFailed' }`。タスク10のパネルの文言はこの3種で作る。
    *   `getState().project` と `characters` は「入っているプロジェクト」（`#enteredProjectId`）の物で、`CanvasLibrary` のプロジェクトと食い違うのは、処理の途中から終わりの `#reconcile()` までの間だけ。
    *   `openCharacter` は、開いている物と同じ識別子・一覧に無い識別子では何もせず `false`（処理中にならない）。`switchProject` は、今のプロジェクト・知らないプロジェクトでは注入の関数を呼ばずに `false`（`CanvasLibrary` が同じプロジェクトに `false` を返しても、偽の「失敗」の知らせが出ないため）。
    *   `deleteNodeWithCharacters` は、プロジェクトの削除に成功したが記録の削除に失敗したときも `true`（プロジェクトは消えたため。`'writeFailed'` が出る）。プロジェクトかどうかは `CanvasLibrary` の `projects` の控えで判定する（読み込みの前はフォルダ扱いで素通り）。
    *   `renameCharacter` は書き込みの間 `#isBusy` を真にする（終わりに `#reconcile()` を呼ぶ「自分の処理」に含めたため）。書き込みの失敗でも `true`（メモリの名前は変わっている）。
    *   `updateOpenDocument` は渡された `document` をそのままメモリに持つ（複製しない）。タスク8以降の呼び出し側は、渡した後に中身を書き換えず、新しい物を渡すこと（JSDocに書いた）。
    *   最後に開いていたキャラクターの `meta` は、値が同じなら書かない（起動のたびに書かないため）。
    *   タスク12で `main.js` が `characterLibrary.handleCanvasLibraryChange` を呼ぶのは `canvasLibrary.onChange` からだけでなく、生成の直後にも1回呼ぶのが安全（`CanvasLibrary` の通知を取りこぼしても、最初の通知が来るまで `loading` が真のままなので）。
    *   目視確認の推奨：保存先が開けない状態（プライベートブラウズ等）でのモード・プロジェクトの切り替え、キャラクターを作った直後にプロジェクトを替えたときの一覧。
* **タスク8で判断した点**：
    *   `isDragging` は `InputTracker` と同じくメソッド `isDragging()`（タスク12の `canSwitchEditorMode` へは呼んだ結果を渡す）。`CharacterInputTracker` の `isActive`・`resolveCursorValue` は省くと `() => true`・形そのままになる（`main.js` では必ず渡すこと。`resolveCursorValue` は `CursorSpriteWiring.resolveCursor` を渡す想定）。
    *   `setMode` の同じツールの再指定は通知しない（`onModeChange` は替わったときだけ）。ドラッグ中の `setMode` は `DragTracker.cancel()` の `onCancel` で控えを解く。
    *   `click` は購読しないため、`DragTracker` のclick抑止フラグは使われない（残っても害は無い）。
    *   目視確認の推奨：キャラクターエディタでのホイールのズーム・中ボタンと `Space`＋左ドラッグの画面の移動・キャンバス移動のツール・カーソルの形（`grab`/`grabbing`）、押したまま `Space` を押してモードを切り替えたときに控えが残らないこと（タスク9〜12の配線後）。
* **タスク9で判断した点**：
    *   `resetView()` を呼ぶ「開いているキャラクターが替わった」判定は、`characterLibrary.onChange` のたびに `openCharacterId` を前の値と比べる（生成のときに初めの値を控える）。
    *   座標の丸め：`isReadoutSnapSuppressed` に `baseMode`＝今のツール、`isPickingShape`・`isLeftDragging`・`isSwapCtrlHeld`＝偽を渡す（選択は丸めたまま、キャンバス移動は `Ctrl` で止める。ベクターエディタと同じ結果）。後の作業でツールやドラッグが増えたら、この呼び出しを見直すこと。
    *   `CharacterViewWiring` は `resize`・`resetView`・`zoomStep`・`selectTool` を公開する。タスク12で `main.js` が `commands.resetView`・`zoomStep`・`setMode` のキャラクター側の実体へ注入し、`displayState.onChange` の登録順（`DisplayWiring` の後）を守ること。`characterLibrary.onChange` は名前・案内の同期もここで行うので、`main.js` は重ねて同期しない。
    *   タイトル（`document.title`）はここでは書かない（`EditorModeWiring` だけ）。
    *   目視確認の推奨：キャラクターが1つも無い状態で始めたときの原点の位置（どちらのモードで始めても中央）、`Tab` での隠し・出しでキャンバスの大きさが追従すること、ステータスバーの名前・案内の出し入れ。
* **タスク10で判断した点**：
    *   `CharacterPalette` の名前のボタン（開く）は `isManageLocked` で止めない（計画のとおり。`isManageLocked` で止めるのは＋キャラクター・🗑・名前の欄）。開けるかの受理は `CharacterLibrary.openCharacter`。`CanvasPalette` は名前のボタンも止めているが、写していない。
    *   `notice` の3種（`characterNameTaken`・`projectSwitchFailed`・`savedDataEraseFailed`）は `#character-name-notice` に出し、`issue` は `#character-notice` に出す（`index.html` の既存の要素のまま）。`characterNameTaken` の文言に名前は入れない（計画の文のまま）。
    *   プロジェクトの一覧の✓は `state.project.id` との一致で決める（`state.projects` の要素に `isOpen` が無いため）。名前のダブルクリックの見分けはキャラクターの行だけ（プロジェクトの名前の欄は無い）。
    *   `main.js`（タスク12）が渡すもの：`isManageLocked` は `isCanvasManageLocked`、`resolveNameEditKey` は `ItemListRules`、`isDoublePress` は `DoublePressRules` のもの。`render` は `characterLibrary.getState()` をそのまま渡す。
    *   指摘の修正：`#startNameEdit` は、編集中の欄の確定（`#finishNameEdit(true)`）が一覧を作り直して行の要素を取り替えるため、確定を先に呼び、その後でロック（`#isLocked`）と対象の行（`#rowsById`・`#rowNameButtons`）を取り直してから欄を出す順にした（配線していないときに何もしないのは変えていない）。理由を JSDoc に1文で書いた。
    *   目視確認の推奨：名前の欄を出したまま別のキャラクターが開く・消えるとき、プロジェクトの一覧の開閉・`Esc`、キャラクターの保存先だけが開けないときにプロジェクトを切り替えられること（タスク12の配線後）。
* **タスク12で判断した点**：
    *   `EditorModeWiring` は、`titleSources` の `onChange` を両方のモード分登録し、通知元のモードが今のモードのときだけタイトルを書き直す（隠れているモードの通知で今のモードのタイトルを書き換えないため）。名前の `getName` は読み込み中は `null`（`main.js` で `loading` を見て返す）。
    *   キャラクターエディタを離れる処理 `leaveHandlers.character` は今は空の関数（計画に処理の指定が無いため。ドラッグ中は切り替えを受理しないので控えは残らない）。
    *   キャラクターのメニューの `fileState`・`characterState` は、ベクターのメニューの照会と同じく `loading`・`busy`・`canManage` の3つに絞って渡す。`itemSource.onChange` は `canvasFileOperations.onChange` と `characterLibrary.onChange` の両方へ同じコールバックを登録する。
    *   「保存データをすべて消去する」のコマンド `eraseSavedData` は `savedDataEraser.eraseAll()` をそのまま呼ぶ（キャラクターの側を含む受理・消す範囲はタスク13）。そのため、タスク13までは、キャラクターエディタで消去してもキャラクターの保存先・モードの記録は消えない。
    *   `characterLibrary` を `visibilitychange`・`pagehide`・`beforeunload` の中で参照する行は、「// 8.2.」より前の位置にある（呼ばれるのは起動完了後。既存の前方参照と同じ扱い）。`characterInputTracker` を `requestCursorRefresh` の中で参照する行も同じ（絵の読み込みは非同期）。
    *   目視確認の推奨：モードのボタンの位置・区切りの線、押すたびの切り替え、再読み込みで最後のモードで始まること（どちらのモードでも原点が中央）、キャラクターの作成・名前の変更・削除・プロジェクトの切り替え、`Space` を押したままの切り替え、線を引いている途中・スポイト中の切り替え、キャラクターエディタの間の `V`・`H`・`X`・`C`・`Tab`・`Ctrl+0`・`Ctrl++`/`Ctrl+-`・`Esc`、タイトルの出し分け、2つのメニューバー（開いている間のホバー・外の押下）。
* **タスク13で判断した点**：
    *   `SavedDataEraser` の生成を `characterLibrary` の後へ移したのは、コンストラクタが依存を受け取る時点で宣言済みである必要があるため（`canvasPalette` のコールバックと `eraseSavedData` のコマンドは呼ばれるのが起動後なので前方参照のまま）。
    *   失敗時の `failErase()` の呼び出し回数が変わった：以前は `reportFailure` が例外のとき `failErase` が2回呼ばれていたが、失敗の扱いと予期しない例外を `#recover()` に一本化したため、各1回になる（テストを直した）。
    *   消去の確認の文・メニューの `title` の並びは「キャンバス・キャラクター・プロジェクト・フォルダ・下絵・覚えている設定」。
    *   目視確認の推奨：キャラクターのあるプロジェクトの🗑の確認の文、キャラクターエディタからの「保存データをすべて消去する」（キャラクターと最後のモードも消え、再読み込み後にベクターエディタで始まること）。
