# RES: 作業計画・作業レポート (Interrupt) : キャンバスパレットの行のボタン（キャンバスの行の ✎ を「開いてから出力（JS）と同じ書き出し」の 📤 に、フォルダ・プロジェクトの行の ✎ を zip の書き出しの 📤 にし、名前の変更はどの行も名前のダブルクリックで出る行の中の欄にそろえる）
* 参照元REQ: `./_log/req/261211_1428_REQ_Interrupt_Canvas_Palette_Row_Buttons.md`

## 1. 作業目的
キャンバスパレットの行は今［名前］［✎］［🗑］で、たくさんのキャンバスを直して書き出すとき、1つずつ開いて「ファイル」→「出力（JS）」を押すのが手間だった。行の ✎ を書き出しのボタン（`📤`）に替え、行から直接書き出せるようにする。
*   キャンバスの行の 📤：開いていなければ今の `openCanvas` で開いてから、「出力（JS）」と同じ `<名前>.js` を書き出す（開いたまま）。開けなければ書き出さない。
*   フォルダの行・上のプロジェクトの行の 📤：前の Interrupt の `CanvasFileOperations.exportContainerZip(containerId)` をその識別子で呼ぶ（中身・名前・知らせは zip の処理のまま）。
*   名前の変更は、キャンバス・フォルダ・プロジェクトのどの行も名前のダブルクリックで行い、`window.prompt` ではなく行の中の名前の欄（図形の一覧と同じ。`Enter`・フォーカスが外れたら確定、`Esc` で取りやめ、変換中の `Enter`・`Esc` は無視、欄にフォーカスがある間はショートカットが働かない）で入れる。
*   ロックの規則（`isCanvasManageLocked`）の式・名前の変更の受理の決まり・zip と出力（JS）の中身・作業データと書き出し形式とデータベースの版は変えない。

## 2. アーキテクチャ設計

### 全体の置き場（層の地図に合わせる）
| 何を | どこに | 理由 |
|---|---|---|
| キャンバスの行の書き出しの手順（開いていなければ開く → 出力（JS）と同じ書き出し） | `js/edit/CanvasFileOperations.js` の新しい公開メソッド `exportCanvasSprite(canvasId)` | ファイル操作の受理・知らせの持ち主。`palette/`・`main.js` に手順を持たせない。`CanvasLibrary` には手順・状態を足さず、今ある口 `openCanvas`・`getState` を使う |
| ダブルクリックの見分け（同じ物を、近い所で、短い間に2回押したか） | `js/core/DoublePressRules.js`（新規。状態を持たない関数と定数。何も import しない） | 判定・計算は `node --test` で確かめられる関数にする。`palette/` は何も import できないので、`main.js` が import して `CanvasPalette` へ注入する（`isCanvasManageLocked` と同じ形） |
| 名前の欄のキーの判定（確定・取りやめ・無関係） | 今の `js/core/ItemListRules.js` の `resolveNameEditKey` を使い回す | 同じ判定を2か所に書かない。`main.js` が import して `CanvasPalette` へ注入する（図形の一覧は `ItemListWiring` が注入している） |
| 行の中の名前の欄・押下の記録・ダブルクリックの見分けの呼び出し・自分の開く処理を待つこと・📤 の配線 | `js/palette/CanvasPalette.js` | DOM 操作と UI の表示の状態だけ。判定は注入の関数、操作は注入のコールバックへ渡す |
| 見た目（名前の欄・押せない名前のボタンの押下の通し方・📤 のボタン） | `index.html` | 画面の部品と CSS |
| つなぐ所 | `js/main.js` | 生成と注入だけ |

import の向きの表（`import-rules`）は変えない（`main.js → core/` は今もある向き。`palette/` は何も import しない）。

### 要件1: キャンバスの行の書き出し（`CanvasFileOperations.exportCanvasSprite(canvasId)`）
非同期・`Promise<boolean>`（書き出したか）。reject しない（リスナー（表示同期）の例外を除く。ほかのメソッドと同じ保証）。
1. 受理：開始時点の `this.getState()`（合成後）の `loading`・`busy` が偽（出力（JS）と同じ。`'unavailable'` でも受理するが、行の 📤 は `isCanvasManageLocked` で押せないので UI からは来ない）。不受理なら何も変えず `false`。
2. `state.openCanvasId === canvasId` なら手順3へ（開く処理を通らない）。違えば `await this.#canvasLibrary.openCanvas(canvasId)`。結果が `true` でなければ `false`（書き出さず、知らせを足さない。開けなかった理由は `CanvasLibrary` の `issue` の知らせがそのまま出る）。`openCanvas` が万一 reject したら `console.warn` して `false`（知らせは足さない）。`true` でも `this.#canvasLibrary.getState().openCanvasId !== canvasId` なら `false`（防御）。
3. `return this.exportSprite();`（今の出力（JS）そのもの。中身・ファイル名 `<名前>.js`・図形0個でも空のJSを書く・失敗の知らせ `spriteExportFailed`・受理時に知らせを消す、はすべて今のまま）。
*   `#isProcessing` は使わない（開く間の処理中は `openCanvas` 自身の `busy`。手順2の `await` の後から手順3までは同期で、間に利用者の操作は入らない）。
*   キャンバスの切り替えは今の `openCanvas` だけを通す（別の切り替えの道を作らない。順序の保証・保存に失敗した変更の保持・処理中の直列化は `CanvasLibrary` のまま）。書き出し自体は自動保存・保存先への書き込みを起こさない（開く処理の中の切り替え前の保存は今の `openCanvas` の手順）。
*   `#canvasLibrary` の JSDoc の「使う口」に `openCanvas` を足す。クラス JSDoc に「■ 行からの出力（JS）（`exportCanvasSprite`。非同期）」を足し、「■ 操作と受理条件」「■ 失敗で止めない」に加える。

### 要件2: フォルダ・プロジェクトの行の zip の書き出し
*   `CanvasPalette` の新しいコールバック `onExportContainer(id)` を、`main.js` が `(id) => canvasFileOperations.exportContainerZip(id)` で注入する。フォルダの行の 📤 はその行の識別子、上のプロジェクトの行の 📤 は直近の `render` の `state.project.id`（`#projectInfo.id`）で呼ぶ。`project` が `null` なら呼ばない。
*   `exportContainerZip` の受理・処理中・知らせは今のまま（変えない）。開いているキャンバスは切り替わらない。プロジェクトの行の 📤 はメニューの「開いているプロジェクトをzipで保存する」（`exportProjectZip`）と同じ結果になる。

### 要件1・2 共通: 📤 のボタン（`CanvasPalette`・`index.html`）
*   行の並び：キャンバス＝［名前］［📤］［🗑］、フォルダ＝［三角］［フォルダの絵］［名前］［📤］［🗑］、上のプロジェクトの行＝［▾名前］［📤］［🗑］。✎ はどこにも無くなる。
*   一覧の行の 📤：`#createButtonElement('tool-btn canvas-row-btn', 'export', '📤', title, isLocked)`。`data-action` は `'export'`。`title` はキャンバスの行「JS（.js）で書き出す」、フォルダの行「zipで書き出す」。
*   上のプロジェクトの行の 📤：`index.html` のボタンを `<button type="button" id="canvas-project-export" class="tool-btn canvas-row-btn" title="zipで書き出す">📤</button>` にする（`id` を中身に合う `#canvas-project-export` に改める）。`CanvasPalette` の控えは `#projectExportButton`。
*   押せる/押せない：今の ✎ と同じ（一覧の行は `isLocked`、上のプロジェクトの行は `isLocked || !project`）。ロックの式は持たない（注入の `isManageLocked`）。
*   一覧の `click` の委譲：`'export'` で、行の種類がキャンバスなら `onExportCanvas(id)`、フォルダなら `onExportContainer(id)`。押したボタンの `blur()` は今の委譲のまま先に行う。上のプロジェクトの行の 📤 の `click` は `blur()` してから `#projectInfo` があれば `onExportContainer(#projectInfo.id)`。
*   一覧の `mousedown`：今の ✎・🗑 と同じく、📤・🗑 の上の押下では `onRowPress` を呼ばない。
*   新しいコールバック：`onExportCanvas(id)`（`main.js` は `(id) => canvasFileOperations.exportCanvasSprite(id)`）・`onExportContainer(id)`。どちらも必須（関数でなければ `Error`）。戻り値は待たない。

### 要件3: 行の中の名前の欄（`CanvasPalette`）
図形の一覧の `ItemListPanel.startNameEdit`・`#finishNameEdit` を前例にする（読むだけで変えない）。
*   控え：`#nameEdit = null | { id, kind: 'canvas'|'folder'|'project', input: HTMLInputElement, nameElement: HTMLElement }`（`nameElement` は隠している名前のボタン。一覧の行は行の名前のボタン `.canvas-row-open`、プロジェクトは `#canvas-project-name`）。一覧の行の名前のボタンは `render` のたびに `#rowNameButtons: Map<string, HTMLButtonElement>`（識別子→名前のボタン）に控える。
*   出す（private `#startNameEdit(id, kind)`）：配線していない・直近の `render` のロック（`#isLocked`）が真なら何もしない。一覧の行は `#rowsById`・`#rowNameButtons` にその識別子が無ければ、プロジェクトは `#projectInfo` が無いか識別子が違えば何もしない。編集中の欄があれば先に確定する。`document.createElement('input')`・`type = 'text'`・`className = 'canvas-row-name-input'`・`spellcheck = false`・`autocomplete = 'off'`・`value` は今の名前（`maxlength` は付けない。長さは `CanvasLibrary` の受理の決まり）。名前のボタンを `hidden` にし、その直後（`nameElement.after(input)`）に欄を入れ、控えを置いてから `focus()`・`select()`。
*   キー：欄の `keydown` で注入の `resolveNameEditKey(event.key, event.isComposing)` を呼び、`null` なら何もしない。`'commit'`／`'cancel'` なら `preventDefault()`・`stopPropagation()`（`KeyboardShortcuts` の取りやめへ届かせない。`ItemListPanel` と同じ理由）してから終える。
*   フォーカスが外れたら確定：欄の `blur` で、控えが自分の欄のときだけ確定する。
*   唯一の出口（private `#finishNameEdit(shouldCommit)`）：控えを先に `null` にし（欄を除いたときの `blur` で二重に確定しない）、欄の `value` を取ってから欄を除き、名前のボタンの `hidden` を外す。確定なら未加工の文字列を、キャンバスは `onRename(id, text)`、フォルダ・プロジェクトは `onRenameNode(id, text)` へ渡す（戻り値は待たない）。取りやめでは何も呼ばない。空・空白だけ・長すぎる・同じ名前の扱いは `CanvasLibrary` のまま。
*   欄にフォーカスがある間はショートカットが働かない：`input type="text"` なので `FocusKeyYieldRules.isTextInputElement` が真になる（新しい判定は足さない）。
*   `render` で欄と入力中の文字を消さない（今の一覧は状態の変化のたびに行をすべて作り直す。図形の一覧は差分で持ち回る作り。こちらは「編集中の行の要素だけを動かさない」形にする）：
    *   一覧の行を編集中で、`state.loading` が偽かつ新しい `rows` にその識別子があるとき：編集中の行の要素は DOM の中で動かさない（除かない・入れ直さない。フォーカスが外れるため）。一覧の子は、編集中の行の要素のほかを除き、新しい行を並びどおり編集中の行の前・後へ入れる。編集中の行の要素は、行のクラス（`current`）・`--canvas-row-depth` を書き直し、子は欄のほかを除いて、新しい行と同じ作り方で作った子を欄の前（三角・絵・名前のボタン）と後（📤・🗑）へ入れ直す（名前のボタンは `hidden` のまま。控えの `nameElement` を新しい名前のボタンに替える）。行の作り方は1か所にする（`#createRow` を「行の要素」と「子の並び」を作る関数に分け、編集中の行もその子の並びを使う。作り方を2か所に書かない）。
    *   その行が新しい `rows` に無い・`state.loading` が真なら、先に `#finishNameEdit(false)`（確定しない）してから今どおり作り直す。
    *   プロジェクトを編集中で、`state.project` が `null` か識別子が違えば `#finishNameEdit(false)`。同じなら欄はそのまま（`#canvas-project-label` の文字は今どおり書き換えてよい。名前のボタンは隠れている）。
    *   入力中の文字は欄の `value` にあり、欄の要素を作り直さないので消えない。
*   欄の中の押下：一覧の `mousedown` で対象が欄（`.canvas-row-name-input`）の中なら、何もしない（`onRowPress` を呼ばない。押下の記録も消すだけ）。欄の中のクリックは、`button[data-action]` に当たらないので今の委譲で何も起きない。
*   CSS（`index.html`）：`.canvas-row-name-input`（`flex: 1; min-width: 0; box-sizing: border-box; height: 100%; font-size: 13px; user-select: text;`。図形の一覧の `.item-row-name-input` と同じ考え）。`.canvas-project-name` は `display: flex` を持ち `hidden` 属性が効かないので、`.canvas-row-open[hidden], .canvas-project-name[hidden] { display: none; }` を足す。色の値は書かない。
*   `RENAME_PROMPTS`（✎ の小窓の文言）は無くし、`promptCanvasName` が使う文言だけを定数 `CANVAS_NAME_PROMPT = 'キャンバス名を入力してください'` に残す（開く（ファイル）の［リネーム］の小窓は今の `window.prompt` のまま）。`#requestRename` は無くす。

### 要件3: 名前のダブルクリックの見分け（`CanvasPalette` ＋ `core/DoublePressRules`）
ブラウザの `dblclick` は使わない。理由：キャンバスを開く処理の間は処理中で名前のボタンが `disabled` になり、1回目と2回目のクリックの間に `render` が行を作り直すため、`dblclick` が届かない・届く先の要素が変わっている。`disabled` のボタンにはクリックの類のイベントが届かないブラウザがある。そこで次の形にする。
*   規則（`js/core/DoublePressRules.js` 新規）：`DOUBLE_PRESS_INTERVAL_MS = 500`・`DOUBLE_PRESS_DISTANCE_PX = 4`・typedef `PressRecord`（`{ id: string, time: number, x: number, y: number }`。`time` は押下の `event.timeStamp`、`x`・`y` はクライアント座標）・`isDoublePress(previous, current)`：`previous` が `null`／`undefined` なら偽。`id` が違えば偽。`current.time - previous.time` が 0 未満か `DOUBLE_PRESS_INTERVAL_MS` を超えれば偽。x・y のどちらかの差の絶対値が `DOUBLE_PRESS_DISTANCE_PX` を超えれば偽。それ以外は真。引数を書き換えない。`main.js` が import して `CanvasPalette` の `isDoublePress` へ注入する（必須）。
*   押せない名前のボタンにも押下を届ける：`index.html` に `.canvas-row-open:disabled { pointer-events: none; }`。押せないキャンバスの名前のボタンの上の押下は、その下の行の要素（`.canvas-row`。`data-node-id` を持つ）へ届き、一覧の委譲の `mousedown`・`mouseup` で受けられる（`click` は今どおり `button[data-action]` に当たらず何もしない）。押せない間は名前の `title` は出ない（懸念事項）。
*   「名前の押下」：一覧の `mousedown` で、左ボタン（`event.button === 0`）かつ、次のどちらかのとき。
    *   対象を含む `button[data-action]` が名前のボタン（クラス `canvas-row-open`。キャンバスの `'open'`・フォルダの名前の `'toggle'`）。
    *   対象が行の要素そのもの（`.canvas-row`）で、かつその行の名前のボタン（`#rowNameButtons.get(id)`）が押せない（`disabled`）とき。押せない名前のボタンの上の押下が `pointer-events: none` で行の要素へ届く場合を拾うためだけの扱い。名前のボタンが押せる行で対象が行の要素そのもの（ボタンとボタンの間の隙間など）の押下は名前の押下にしない（REQ は「名前のダブルクリック」のため）。
    *   三角（`canvas-row-toggle`）・フォルダの絵・📤・🗑・欄の上は名前の押下ではない。上のプロジェクトの行は `#canvas-project-name` の `mousedown`（左ボタン・`#projectInfo` があるとき）。
*   控え：`#lastNamePress`（直前の名前の押下の `PressRecord`。一覧の行は行の識別子、プロジェクトはプロジェクトの識別子）・`#pendingNameEdit`（`{ id, kind }`。一覧の行のダブルクリックを見分けた押下から、続く `mouseup` まで）・`#openingCanvas`（`{ id, promise }`。名前のクリックで呼んだ `onOpen` の戻り値。終わったら消す）・`#waitingNameEditId`（自分の開く処理の終わりを待って欄を出す行の識別子）・`#ignoreProjectNameClick`（真偽。`#canvas-project-name` の `mousedown` でダブルクリックと見分けたとき真にし、続く1回の `click` を一覧の開閉に使わないための控え。下の「上のプロジェクトの行」）。
*   一覧の `mousedown`（`#handleListMouseDown`）の順：
    1. `#pendingNameEdit`・`#waitingNameEditId` を `null` にする。
    2. 対象が欄の中・📤・🗑 の上・行の外なら、`#lastNamePress = null` にして終わる（`onRowPress` を呼ばない。行の外は今どおり何もしない）。
    3. 名前の押下なら `PressRecord` を作り、`#lastNamePress` と注入の `isDoublePress` で比べる。真なら `event.preventDefault()`（フォーカスを名前のボタンへ移さない・文字を選ばない）・`#lastNamePress = null`・`#pendingNameEdit = { id, kind }` にして終わる（`onRowPress` を呼ばない。ダブルクリックは行のドラッグにしない）。偽なら `#lastNamePress` をこの押下にする。名前の押下でなければ `#lastNamePress = null`。
    4. 今どおり、`draggable` の行なら `onRowPress(id, event)`。
*   一覧の `mouseup`（新規の委譲 `#handleListMouseUp`）：`#pendingNameEdit` が無ければ何もしない。あれば取り出して消し、左ボタンで、対象を含む行（`[data-node-id]`。一覧の中）の識別子が同じときだけ続ける（行が作り直されていても識別子で比べる）。
    *   キャンバスで、`#openingCanvas` の識別子が同じ（1回目のクリックで呼んだ開く処理がまだ終わっていない）とき：`#waitingNameEditId = id` にし、その `promise` が終わったら（`then(f, f)`。成功・失敗・`false` のどれでも）、`#waitingNameEditId` がまだ同じ識別子なら `null` にして `#startNameEdit(id, 'canvas')`。開けなかったときも欄を出す（そのとき開いているキャンバスは元のまま）。待つ間に一覧・プロジェクトの名前・覆いで押下があれば待ちを捨てる（手順1と下の2つの `mousedown`）。開く処理の `finally` の通知で `render` は同期で走るので、待ちの後の `#isLocked` は開き終えた状態を表す。ほかの理由でロックされていれば欄は出ない。
    *   それ以外は `#startNameEdit(id, kind)`（ロック中・行が無ければ何もしない）。
    *   欄を `mouseup` で出すのは、続く2回目の `click` を今どおり働かせるため（フォルダの名前は2回目の `click` で2回目の開閉が起きて元に戻る。`mousedown`・`mouseup` は同じ名前のボタンなので `click` はそのボタンへ届く。`render` は編集中の行を残す）。開いているキャンバスの名前の2回目の `click` の `onOpen` は、`openCanvas` が開いているキャンバス自身を受理しないので何も起きない。
*   一覧の `mouseleave`：`#pendingNameEdit = null`（押したまま一覧の外で離したとき、後の別の `mouseup` で欄を出さない）。
*   1回目のクリックの動き（今のまま。反応を遅らせない）：`'open'` の `click` で `const result = onOpen(id)` を呼び、`#openingCanvas = { id, promise: Promise.resolve(result) }` を控え、その `promise` が終わったら（`then(clear, clear)`）、控えがまだ同じ `promise` なら `null` にする。`'toggle'` は今どおり `onToggle(id)`。
*   上のプロジェクトの行：
    *   1回目：`#canvas-project-name` の `mousedown` で押下を記録し、`click` で今どおりプロジェクトの一覧（▾）が開く。
    *   2回目は一覧の覆い（`#canvas-project-backdrop`。画面全体）に当たる。覆いの `mousedown` は今どおり `preventDefault()` して一覧を閉じ、加えて `#pendingNameEdit`・`#waitingNameEditId` を `null` にし、左ボタンで `#projectInfo` があれば `PressRecord`（`id` はプロジェクトの識別子）を作って `#lastNamePress` と比べ、`#lastNamePress = null` にしてから、真なら `#startNameEdit(#projectInfo.id, 'project')`（`mousedown` の既定は止めてあるので、欄のフォーカスは外れない。距離の判定で、押した所がプロジェクトの名前の上だと分かる）。
    *   2回目が名前のボタンそのものに当たったとき（一覧が開いていなかった場合）：名前のボタンの `mousedown` は、まず `#ignoreProjectNameClick = false`・`#pendingNameEdit`・`#waitingNameEditId` を `null` にしてから、同じく比べる。真なら `preventDefault()`・`#lastNamePress = null`・`#ignoreProjectNameClick = true`・一覧が開いていれば閉じて・`#startNameEdit(#projectInfo.id, 'project')`（ロック中で欄が出なくても控えは真にする。この押下はダブルクリックの2回目で、続く `click` で一覧を開かない）。偽なら `#lastNamePress` をこの押下にする。
    *   名前のボタンの `click`（今の処理に足す）：`blur()` の後、`#ignoreProjectNameClick` が真なら偽に戻して、開閉せずに終わる。ただしキーボードからの `click`（`event` があって `event.detail === 0`。`event` が無いときはキーボードとみなさない。今のテストは引数なしで `click` を呼ぶ）は控えを偽に戻したうえで今どおり開閉する（ダブルクリックの続く `click` がボタンに届かずに控えが残った場合に、キーボードの操作を取りこぼさないため）。偽なら今どおり開閉する。こうして、2回目の押下で欄を出した直後の `click` が一覧（▾）を開かない。控えは次の名前のボタンの `mousedown` の始めにも偽に戻すので、続く `click` が名前のボタンに届かない（欄を出して名前のボタンが隠れ、`click` が共通の親へ届くなど）ブラウザでも、次のクリックは今どおり働く。
*   ロック：欄を出すのは `#startNameEdit` が `#isLocked` を見るので、今の ✎ が押せる状態のときだけ。例外はキャンバスの1回目で、自分の開く処理の間は待ってから出す（上の `mouseup`）。
*   ドラッグとの兼ね合い：ダブルクリックと見分けた押下・欄の中・📤・🗑 の上では `onRowPress` を呼ばない。ほかは今どおり（動かさない押下はしきい値でドラッグにならない）。`CanvasListRowDrag` は変えない（押下のたびに click 抑止の残りを消す決まりは、`onRowPress` を呼ばない押下では働かないが、ダブルクリックの間に動かしたドラッグの抑止が残ることは無い）。
*   コールバックの typedef：`onOpen` の戻り値（`Promise`）は「ダブルクリックの2回目で名前の欄を出すのを、開く処理の終わりまで待つためだけに使う」と書く（typedef の「戻り値は待たない」の例外として明記）。

### 要件4: 押せる/押せないとドラッグ
*   📤 と名前の欄のロックは上のとおり今の ✎ と同じ（注入の `isManageLocked` ＝ `isCanvasManageLocked`。式は変えない）。`'unavailable'` では行から書き出せない（メニューは今どおり）。
*   📤 の上・欄の中の押下は行のドラッグを始めない。名前のダブルクリックは行を動かさない。

### 要件5: 変えないこと
🗑・開閉・プロジェクトの一覧での切り替え・＋プロジェクト・＋フォルダ・行のドラッグ・メニューの「出力（JS）」「開いているプロジェクトをzipで保存する」・zip の中身・出力（JS）の中身とファイル名・名前の変更の受理の決まり（`renameCanvas`・`renameNode`）・開く（ファイル）の名前の小窓（`promptCanvasName`）・作業データ・書き出し形式・データベースの版。`CanvasLibrary.js`・`CanvasListRowDrag.js`・`ItemListPanel.js`・`ItemListWiring.js`・`FocusKeyYieldRules.js` は変えない。

### コメントの直し（✎ を挙げている所）
`js/core/MenuItemRules.js` の先頭と `isCanvasManageLocked` の JSDoc（✎ → 📤・名前のダブルクリックの欄）、`index.html` の CSS・HTML のコメント（プロジェクトの行・行のボタン・キャンバスの一覧のパネルの直前）、`CanvasPalette` の先頭の責務定義・typedef・クラス JSDoc、`main.js` の `CanvasPalette` の生成の前のコメント。

### タスクの分け方（各タスクの終わりで `node --test` が `fail 0`、`node tools/check-rules.js` が終了コード0、画面が起動時にエラーにならない）
`CanvasPalette` の必須のコールバックを足すタスクは、同じタスクで `main.js` の注入も足す（足さないと生成で `Error` になる）。名前の欄を先に作り（タスク3は今の ✎ から出す）、次にダブルクリックで出せるようにし（タスク4）、最後に ✎ を 📤 に替える（タスク5）。こうすると、どのタスクの後も名前を変える手段が残る。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/core/` - 状態を持たない規則（`DoublePressRules` 新規、`ItemListRules` の JSDoc、`MenuItemRules` のコメント）
    *   `./js/edit/` - ファイル操作の手順（`CanvasFileOperations`）
    *   `./js/palette/` - キャンバスパレットの UI 部品（`CanvasPalette`）
    *   `./js/main.js` - 生成と注入
    *   `./index.html` - 画面の部品と CSS
    *   `./test/core/`・`./test/edit/`・`./test/palette/` - 自動テスト
*   **関連する論理クラス**: `CanvasPalette`（UI）、`CanvasFileOperations`（行からの出力（JS）の手順・zip の受理）、`CanvasLibrary`（`openCanvas`・`renameCanvas`・`renameNode`・`getState`。呼ぶだけで変えない）、規則 `isDoublePress`（新規）・`resolveNameEditKey`（使い回し）・`isCanvasManageLocked`（式は変えない）、`CanvasListRowDrag`（変えない）。

### 参照する責務
*   層の地図（`PROJECT_ARCHITECTURE.md` 1章）：
    *   `palette/`：自己完結するUI部品（DOM操作専任）。受け取るのは注入された値とコールバックのみ。何も import しない（`js/palette/ -> なし`）。
    *   `edit/`：io/・core/ の機能を組み合わせて図形一式を扱う手順。DOM・操作モードを知らない。状態を持つ依存は注入で受け取る（実体は main.js）。`CanvasFileOperations` は `edit/ -> io/` を使ってよい出元。
    *   `core/`：状態を持たない規則の関数など。規則どうしの import は一方向。新しい `DoublePressRules` は何も import しない。
    *   `wiring/`：判定・計算の規則を持たない（今回は変えない）。
    *   `main.js -> js/edit/ js/io/ js/core/ js/palette/ js/wiring/`（`core/` の規則を import して `palette/` へ注入してよい）。
*   責務の持ち主（同2章）：今回足す・動かす持ち主は無い。キャンバスの一覧の木の規則は `CanvasTreeRules`、名前の正規化・同じ名前の判定は `CanvasNameRules`（どちらも触らない）。
*   ファイルの先頭の責務定義（抜粋）：
    *   `CanvasPalette`：キャンバスパレット（開いているプロジェクトの行とプロジェクトの一覧・木の一覧・開閉・名前の変更・削除・帯・ファイルを選ぶ小窓の入口・知らせの表示）の DOM 操作を担う自己完結UI部品。操作の実行・行のロックの判定は注入されたコールバック・規則の関数へ委譲する。
    *   `CanvasFileOperations`：開く・インポートの手順と、スプライトの出力（出力（JS）・出力（PNG））の組み立てと、zipで保存の受理・処理中・知らせ、パレットの表示同期用の状態（`busy`・`fileNotice` の合成）・変更通知。DOM に触れない。
    *   `CanvasLibrary`：キャンバスの一覧の管理（今回は `openCanvas`・`getState` を呼ぶだけで変えない。非同期保存と切り替えの順序の保証・保存に失敗した変更の保持・処理中の直列化はここが持つ）。
    *   `ItemListRules`：図形の一覧の行の操作の判定の規則。状態を持たず DOM に触れない。`resolveNameEditKey` はその1つ（キャンバスパレットも使い回す旨を JSDoc に書く）。
    *   `MenuItemRules`：メニューの項目の定義と押せる/押せない、キャンバスの管理のロック（`isCanvasManageLocked`。メニューの新規・開く・パレットの行のボタン・行のドラッグが共有する）。
    *   `FocusKeyYieldRules`：テキストの欄にフォーカスがある間はショートカットが働かない判定（`isTextInputElement`。変えない）。
    *   `CanvasListRowDrag`：行のドラッグの進行（変えない）。
*   決まり（REQ の制約）：名前は `textContent` と `value` だけで書く。外部ライブラリ・ビルドツール・`package.json` を入れない。テストのためにソースを変えない（公開 API・注入した偽物・偽の要素で確かめる）。`globalThis`・`window` へ代入してよいテストは `test/palette/CanvasPalette.test.js` など既定の6ファイルだけ（キャンバスパレットのテストは今の `CanvasPalette.test.js` に足し、新しいファイルを作らない）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし（新しいファイル `js/core/DoublePressRules.js` は `core/` の状態を持たない規則で、何も import しない。`main.js → core/` は今もある向きで、`import-rules` の表・層の地図・責務の持ち主・ソースの引き方は変わらない。ファイルの責務・決まりはソースの先頭と JSDoc に書く）。
*   各タスクの実行時に影響が判明した場合は、この欄へ追記する（反映はタスク7）。

## 3. タスクリスト
*   [x] タスク1: ダブルクリックの見分けの規則（`core/DoublePressRules.js` 新規）
    *   **監査** : あり（新しい規則のファイル）
    *   **対象ファイル** :
        *   `./js/core/DoublePressRules.js` :（新規）
        *   `./test/core/DoublePressRules.test.js` :（新規）
    *   **作業内容** :
        *   2章「名前のダブルクリックの見分け」の規則のとおり、`DOUBLE_PRESS_INTERVAL_MS`（500）・`DOUBLE_PRESS_DISTANCE_PX`（4）・typedef `PressRecord`・`isDoublePress(previous, current)` を export する。何も import しない。DOM に触れない。
        *   先頭の責務定義（3行以内）：2回の押下が1回のダブルクリック（同じ物を、近い所で、短い間に2回押した）かの判定と、その間・距離の値を、状態を持たない関数・定数として提供する。DOM に触れず、何も import しない。使い手はキャンバスパレットの名前のダブルクリック（`main.js` が `CanvasPalette` へ注入）。
        *   `isDoublePress` の JSDoc に判定の順（`previous` が無い・`id` が違う・間が負か上限超え・x/y のどちらかの差が上限超え → 偽）と、ブラウザの `dblclick` を使わない理由（押下の間に行が作り直される・押せないボタンにクリックの類のイベントが届かないブラウザがある）を書く。定数の JSDoc に値の意味（ミリ秒・クライアント座標のpx。上限ちょうどは真）を書く。
        *   テスト：同じ `id`・間と距離が範囲内で真／間がちょうど500で真・501で偽／x・y の差がちょうど4で真・5で偽（x・y それぞれ）／負の座標差（絶対値で比べる）／`id` が違えば偽／`previous` が `null`・`undefined` で偽／間が負で偽／引数を書き換えない。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク1を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク2: キャンバスの行からの出力（JS）の手順（`CanvasFileOperations.exportCanvasSprite`）
    *   **監査** : あり（新しい手順。切り替えの道と受理の確認）
    *   **対象ファイル** :
        *   `./js/edit/CanvasFileOperations.js` :（更新）
        *   `./test/edit/CanvasFileOperations.rowExport.test.js` :（新規）
    *   **作業内容** :
        *   2章 要件1 のとおり、公開メソッド `async exportCanvasSprite(canvasId)` を `exportSprite` の後に足す。import は増やさない。`exportSprite`・`exportContainerZip`・ほかのメソッドの振る舞いは変えない。`#isProcessing` は使わない。
        *   `#canvasLibrary` の JSDoc（使う口の列挙と型）に `openCanvas` を足す。コンストラクタの JSDoc の `deps.canvasLibrary` も合わせる。
        *   先頭の責務定義（3行以内のまま）の出力（JS）に「キャンバスの一覧の行から、開いていなければ開いてから出す手順」を加える。クラス JSDoc：冒頭の操作の列挙に足し、「■ 操作と受理条件」（行からの出力（JS）：出力（JS）と同じ。開く処理の受理は `openCanvas` 自身）、新しい「■ 行からの出力（JS）（`exportCanvasSprite`。非同期）」（手順1〜3・切り替えは `openCanvas` だけを通す・開けなければ知らせを足さない・図形0個でも書く・自動保存の契機にしない・`#isProcessing` を使わない理由）、「■ 失敗で止めない」（reject しない）を直す。
        *   テスト（新規。偽の作り方は `CanvasFileOperations.export.test.js` にならう。偽の `canvasLibrary.openCanvas(id)` は呼ばれた順を記録し、`true` を返すときは状態の `openCanvasId`・`openCanvasName` と偽の `model` の図形を替える）：開いているキャンバスの識別子なら `openCanvas` を呼ばずに `downloadSpriteModule` を1回（名前は今の名前）で `true`／ほかの識別子なら `openCanvas(id)` を1回呼んでから、開いた後の名前と開いた後の図形の JS（`CodeExporter.toModuleText(SpriteSerializer.serialize(items))` と同じ）で1回書き出して `true`（呼ばれた順を確かめる）／`openCanvas` が `false` なら書き出さず `false`・知らせは `null` のまま／`openCanvas` が `true` でも `openCanvasId` が替わらなければ書き出さず `false`／`openCanvas` が reject したら `console.warn`・`false`・reject しない／`loading`・`busy` なら何も呼ばず `false`・前の知らせが残る／図形0個のキャンバスも書き出す／ダウンロードの例外は `spriteExportFailed`（`exportSprite` と同じ）で `false`。今の `CanvasFileOperations.*.test.js` がそのまま通ること。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク2を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク3: 行の中の名前の欄（今の ✎ から出す。`window.prompt` の名前の変更をやめる）
    *   **監査** : あり（新しい仕組み。render の作り直しの変更・ファイルをまたぐ注入）
    *   **対象ファイル** :
        *   `./js/palette/CanvasPalette.js` :（更新）
        *   `./js/main.js` :（更新）
        *   `./js/core/ItemListRules.js` :（更新。`resolveNameEditKey` の JSDoc のみ）
        *   `./index.html` :（更新。CSS のみ）
        *   `./test/palette/CanvasPalette.test.js` :（更新）
    *   **作業内容** :
        *   2章 要件3「行の中の名前の欄」のとおり、`#nameEdit`・`#rowNameButtons`・`#startNameEdit(id, kind)`・`#finishNameEdit(shouldCommit)` を足し、`render`・`#renderProjectBar` を編集中の欄を残す形に直す（編集中の行の要素は DOM の中で動かさない。行の作り方は `#createRow` を分けて1か所にする）。このタスクでは欄を今の ✎ から出す：一覧の行の ✎（`'rename'`）の `click` と上のプロジェクトの行の ✎ の `click` は、今の `#requestRename` の代わりに `#startNameEdit(id, kind)` を呼ぶ。`#requestRename` を消し、`RENAME_PROMPTS` を `CANVAS_NAME_PROMPT` にする（`promptCanvasName` の文言・振る舞いは今のまま）。一覧の `mousedown` で対象が欄の中なら `onRowPress` を呼ばない。
        *   `CanvasPaletteActions` に `resolveNameEditKey`（`(key: string, isComposing: boolean) => ('commit'|'cancel'|null)`。必須。`main.js` が `core/ItemListRules.resolveNameEditKey` を渡す）を足し、コンストラクタの検査・`@throws`・エラーの文言に加える。`onRename`・`onRenameNode` の説明を「名前の欄で確定した文字列（未加工）」に直す。
        *   先頭の責務定義（3行以内のまま）の「名前の変更」を「名前の変更（行の中の名前の欄）」にする。クラス JSDoc の「■ 操作」の名前の変更の項を、欄の出し方・キー・確定・取りやめ・唯一の出口・ショートカットが働かない理由・`render` で欄を残す決まり（編集中の行の要素を動かさない・行が無くなれば確定せずに終える・プロジェクトが替われば終える）に書き直す。プロジェクトの行の項の「✎・🗑は一覧の行の✎・🗑と同じ小窓…」も直す。`promptCanvasName` の「✎と同じ文言」の記述を直す。
        *   `index.html`：2章のとおり `.canvas-row-name-input` と `.canvas-row-open[hidden], .canvas-project-name[hidden]` の CSS を、`.canvas-row-open` の近くにコメント付きで足す（色の値は書かない）。
        *   `main.js`：`import { resolveNameEditKey } from './core/ItemListRules.js';` を足し、`CanvasPalette` の生成に `resolveNameEditKey` を注入する。生成の前のコメントに「名前の欄のキーの判定は図形の一覧と同じ規則 `resolveNameEditKey` を注入する」を足す。ほかの配線は変えない。
        *   `ItemListRules.js`：`resolveNameEditKey` の JSDoc に「キャンバスパレットの名前の欄も同じ関数を使う（`main.js` が `CanvasPalette` へ注入する。判定を2か所に書かない）」を足す（関数の中身・先頭の責務定義は変えない）。
        *   テスト（`CanvasPalette.test.js`）：今の「✎：種類ごとのprompt…」「プロジェクトの行の✎：prompt…」のテストを、欄のテストに書き換える（偽の `document.createElement('input')`・要素の `after`・`remove`・`focus`・`select`・一覧の子の除き方と入れ方などは、テストファイルの中の補助関数・偽の要素を広げて作る）。確かめること：✎ で欄が出る（`value` は今の名前・名前のボタンが `hidden`・名前のボタンの直後に入る・`focus`・`select`）／`Enter` で未加工の文字列のまま `onRename`（キャンバス）・`onRenameNode`（フォルダ・プロジェクト）を1回、欄が除かれ名前のボタンが戻る、`preventDefault`・`stopPropagation`／`Esc` で何も呼ばない／`blur` で確定、確定・取りやめの後の `blur` では二重に呼ばない／`isComposing` の `Enter`・`Esc` では何も起きない／ロック中は出ない／編集中に同じ行がある状態で `render` しても、同じ欄の要素・同じ行の要素が残り（除かれず入れ直されず）、ほかの行は新しく作られ並びどおり／`render` でその行が無くなる・`loading` なら欄を除き何も呼ばない／プロジェクトの編集中に `project` が `null`・別の識別子の `render` で終わり何も呼ばない、同じ識別子なら残る／欄の中の `mousedown` で `onRowPress` を呼ばない／`resolveNameEditKey` が欠けると `Error`。`createActions` に `resolveNameEditKey` を足す。今のほかのテストが通ること（`promptCanvasName` のテストは今のまま）。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク3を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク4: 名前のダブルクリックで欄を出す（自分の開く処理の終わりを待つことを含む）
    *   **監査** : あり（新しい仕組み。押下・離す・非同期の待ち・ドラッグとの兼ね合い）
    *   **対象ファイル** :
        *   `./js/palette/CanvasPalette.js` :（更新）
        *   `./js/main.js` :（更新）
        *   `./index.html` :（更新。CSS のみ）
        *   `./test/palette/CanvasPalette.test.js` :（更新）
    *   **作業内容** :
        *   2章 要件3「名前のダブルクリックの見分け」のとおり、`#lastNamePress`・`#pendingNameEdit`・`#openingCanvas`・`#waitingNameEditId`・`#ignoreProjectNameClick` を足し、一覧の `mousedown`（`#handleListMouseDown` の順を2章の1〜4に。名前の押下の判定は2章の定義のとおり、行の要素そのものへの押下はその行の名前のボタンが `disabled` のときだけ）・新しい一覧の `mouseup`・`mouseleave` の委譲、`'open'` の `click` での `onOpen` の戻り値の控え、`#canvas-project-name` の `mousedown`、`#canvas-project-name` の `click` の控えの確かめ（ダブルクリックと見分けた押下に続く1回の `click` では開閉しない。キーボードからの `click` は除く）、覆いの `mousedown` の追加の処理を足す。欄は `#startNameEdit`（タスク3）で出す。ブラウザの `dblclick` は購読しない。このタスクでは ✎ はまだ残す（✎ から欄を出す道も今のまま）。2章の `mousedown` の手順2の「📤・🗑 の上」は、このタスクでは「✎・🗑 の上」と読む（タスク5で ✎ を 📤 に替える）。
        *   `CanvasPaletteActions` に `isDoublePress`（`(previous: PressRecord, current: PressRecord) => boolean`。必須。`main.js` が `core/DoublePressRules.isDoublePress` を渡す）を足し、コンストラクタの検査・`@throws`・エラーの文言に加える。`CanvasPalette.js` の中に `PressRecord` と同じ形の typedef を書き、`js/core/DoublePressRules.js` の typedef と同じ内容である旨（形を変えるときは両方をそろえる）を書く（今の `CanvasTreeRow` などと同じ書き方）。`onOpen` の説明に、戻り値（`Promise`）はダブルクリックの欄を開く処理の終わりまで待つためだけに使う旨を書き、typedef の冒頭の「戻り値は待たない」に例外として書く。`isManageLocked` の説明に「名前のダブルクリックで欄を出すか」を加える。`onRowPress` の説明に「ダブルクリックと見分けた押下・名前の欄の中では呼ばない」を加える。
        *   クラス JSDoc：「■ 操作」に名前のダブルクリックの項（名前の押下の定義・控え・押下と離すの順・`dblclick` を使わない理由・押せない名前のボタンの押下が行の要素へ届く CSS・キャンバスは自分の開く処理を待つ（開けなくても出す）・フォルダは2回目の `click` の開閉の後も欄が残る・プロジェクトは覆いの押下で一覧を閉じて出す・名前のボタンの押下2回で出したときは続く `click` で一覧を開かない・ロック）を書き、「■ 行のドラッグの表示」の `mousedown` の項と「■ プロジェクトの一覧」の覆いの項に加える。
        *   `index.html`：`.canvas-row-open:disabled { pointer-events: none; }` を、理由（押せない名前のボタンの上の押下を行の要素へ届け、開く処理の間の2回目の押下を見分けるため。押せない間は `title` が出ない）のコメント付きで足す。
        *   `main.js`：`import { isDoublePress } from './core/DoublePressRules.js';` を足し、`CanvasPalette` の生成に `isDoublePress` を注入する。生成の前のコメントに「名前のダブルクリックの見分けは規則 `isDoublePress` を注入する」を足す。ほかの配線は変えない。
        *   テスト（`CanvasPalette.test.js`。`isDoublePress` は呼ばれた引数を記録し、テストごとに真偽を決める偽物を注入する。イベントは `target`・`button`・`timeStamp`・`clientX`・`clientY`・`preventDefault` を持つ素のオブジェクト）：キャンバスの名前の押下2回（2回目で `isDoublePress` が真）で2回目に `preventDefault`・`onRowPress` を呼ばず、続く `mouseup` で欄が出る／`isDoublePress` に渡す値（1回目・2回目の `id`・`time`・`x`・`y`）／名前のボタンが押せない（`disabled`）行で、対象が行の要素そのものの押下は名前の押下になる／名前のボタンが押せる行で、対象が行の要素そのもの（ボタンの間の隙間）の押下は名前の押下にならない（2回続けても `isDoublePress` を呼ばず欄が出ない・`#lastNamePress` が消える・`onRowPress` は今どおり呼ぶ）／三角・フォルダの絵・📤 相当（このタスクでは ✎）・🗑 の上の押下は名前の押下にならず `#lastNamePress` が消える（その後の名前の押下は1回目として扱う）／2回目と見分けた後の3回目は1回目として扱う／`mouseup` の行の識別子が違う・`mouseleave` の後は欄が出ない／ロック中は出ない／1回目の `'open'` の `onOpen` が終わっていない `Promise` を返すとき、`mouseup` では出ず、`resolve(true)`・`resolve(false)`・`reject` のどれでも終わった後に出る（`await` で待つ）／待つ間に一覧で押下があれば終わっても出ない／フォルダの名前の2回目の `click` で `onToggle` が2回目も呼ばれ、その後の `render` でも欄が残る／上のプロジェクトの行：名前のボタンの `mousedown` の後に覆いの `mousedown` で `isDoublePress` が真なら一覧を閉じて欄が出る、偽なら閉じるだけ／名前のボタンの `mousedown` 2回で真なら `preventDefault` して欄が出る／その後の名前のボタンの `click`（`detail` が 1 以上のイベント）で一覧が開かない（`#canvas-project-menu` の `hidden` が真のまま・`aria-expanded` が `'true'` にならない）、さらにその次の名前のボタンの `mousedown`（`isDoublePress` が偽）と `click` では今どおり一覧が開く／控えが真のままでもキーボードからの `click`（`detail` が 0）は今どおり一覧を開閉する／`isDoublePress` が欠けると `Error`。`createActions` に `isDoublePress`（既定は偽）を足す。今のほかのテストが通ること。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク4を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク5: ✎ を書き出しのボタン（📤）に替える
    *   **監査** : あり（ファイルをまたぐ配線・画面の部品の id の変更）
    *   **対象ファイル** :
        *   `./js/palette/CanvasPalette.js` :（更新）
        *   `./js/main.js` :（更新）
        *   `./index.html` :（更新）
        *   `./test/palette/CanvasPalette.test.js` :（更新）
    *   **作業内容** :
        *   2章「要件1・2 共通: 📤 のボタン」のとおり、一覧の行の ✎ を 📤（`data-action="export"`・行の種類ごとの `title`）に替え、`click` の委譲の `'rename'` を `'export'`（キャンバスは `onExportCanvas(id)`、フォルダは `onExportContainer(id)`）にし、`mousedown` で `onRowPress` を呼ばないボタンを 📤・🗑 にする。上のプロジェクトの行の ✎（`#canvas-project-rename`・`#projectRenameButton`）を 📤（`#canvas-project-export`・`#projectExportButton`。`click` で `blur()` してから `onExportContainer(#projectInfo.id)`）に替える。✎ から名前の欄を出す道を消す（名前の欄はダブルクリックだけで出る）。`#createButtonElement` の `action` の型を `'open'|'toggle'|'export'|'delete'` にする。
        *   `CanvasPaletteActions` に `onExportCanvas`（`(id: string) => *`。キャンバスの行の 📤）・`onExportContainer`（`(id: string) => *`。フォルダの行・上のプロジェクトの行の 📤）を足し（必須）、コンストラクタの検査・`@throws`・エラーの文言・要素の照会と欠けたときの `console.warn` の文言（`#canvas-project-export`）を直す。`isManageLocked`・`onRowPress` の説明の ✎ を 📤 にする。
        *   先頭の責務定義（3行以内のまま）：「書き出しのボタン（📤。キャンバスの行は JS、フォルダ・プロジェクトの行は zip。注入のコールバックを呼ぶだけ）」を加え、「新規作成・出力（JS）・出力（PNG）・開いているプロジェクトをzipで保存する・開く・インポート・下絵を読み込むのボタンは持たず」の並びを今の形（行の 📤 は持つ。メニューの項目のボタンは持たない）に直す。クラス JSDoc の ✎ を挙げているすべての所（「■ 操作」の `data-action` の列挙・プロジェクトの行の並び・「■ 行のドラッグの表示」・「■ 表示の規則」の行の並びとロック）を 📤・名前のダブルクリックの形に直し、📤 の項（押したときに呼ぶもの・`title`・押せない条件）を足す。`#createRow`・`#renderProjectBar`・`#handleListMouseDown`・`#handleListClick` の JSDoc も直す。
        *   `index.html`：上のプロジェクトの行のボタンを `<button type="button" id="canvas-project-export" class="tool-btn canvas-row-btn" title="zipで書き出す">📤</button>` にする。プロジェクトの行の CSS のコメント（［▾名前］［📤］［🗑］）・`.canvas-row-btn` のコメント（書き出し（📤）・削除（🗑）の小さなボタン）・キャンバスの一覧のパネルの直前の HTML のコメント（行の並び。名前の変更は名前のダブルクリックで出る行の中の欄）を直す。
        *   `main.js`：`CanvasPalette` の生成に `onExportCanvas: (id) => canvasFileOperations.exportCanvasSprite(id)`・`onExportContainer: (id) => canvasFileOperations.exportContainerZip(id)` を足す。生成の前のコメントの「新規作成・出力（JS）・出力（PNG）はメニューから呼ぶ」を、行の 📤 は `CanvasFileOperations` の `exportCanvasSprite`・`exportContainerZip` へ渡すだけ、の形に直す。ほかの配線は変えない。
        *   テスト（`CanvasPalette.test.js`）：`SELECTORS` の `#canvas-project-rename` を `#canvas-project-export` にする。行の並びの期待値（フォルダ `['toggle', 'item-row-folder-icon', 'toggle', 'export', 'delete']`、キャンバス `['open', 'export', 'delete']`）・📤 の文字と `title`（キャンバス「JS（.js）で書き出す」・フォルダ「zipで書き出す」）／📤 の `click` でキャンバスは `onExportCanvas(id)`、フォルダは `onExportContainer(id)`、`blur` する／ロック中は 📤 が押せない／上のプロジェクトの行の 📤：`click` で `blur` してから `onExportContainer(projectId)`、ロック中・`project` が `null` で押せず、`null` なら呼ばない／📤 の上の `mousedown` で `onRowPress` を呼ばない／プロジェクトの行の要素が欠けたときのテストの id を直す／`onExportCanvas`・`onExportContainer` が欠けると `Error`。✎ を使っていたテスト（ロック・mousedown・タスク3の欄のテストの出し方）は 📤・名前のダブルクリック（タスク4の形）に書き換える。`createActions` に2つを足す。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク5を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク6: ほかで ✎ を挙げているコメントを直す（`MenuItemRules`）
    *   **監査** : なし（コメントだけ。式は変えない）
    *   **対象ファイル** :
        *   `./js/core/MenuItemRules.js` :（更新。コメントのみ）
    *   **作業内容** :
        *   先頭の責務定義（3行以内のまま）の「プロジェクトの行の✎・🗑…プロジェクト・フォルダの行の✎・🗑」と、`isCanvasManageLocked` の JSDoc の「一覧の行の開く/✎/🗑（プロジェクト・フォルダの行の✎・🗑を含む）・上のプロジェクトの行の✎・🗑」を、📤・🗑 と「名前のダブルクリックで出す名前の欄」の形に直す。`isCanvasManageLocked` の式・ほかの関数・`test/core/MenuItemRules.test.js` は変えない。
        *   リポジトリの `js/`・`index.html`・`test/` に ✎ が残っていないことを確かめる（検索）。残っていれば、それが本計画の対象ファイルなら直し、対象外なら懸念事項に書く。
        *   コード修正完了後、JSDoc の記載漏れがないことを確認する。完了後、本RESの「4. 詳細作業内容」のタスク6を記載する。開発資料に影響が出る場合は資料本体は修正せず『開発資料の更新予定』欄に追記する。

*   [x] タスク7: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
    *   **監査** : なし（資料の反映。全タスクの後の通しの監査で見る）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新。更新予定が「特になし」のままなら変えない）
    *   **作業内容** :
        *   2章「開発資料の更新予定」の各項目（と各タスクで追記された項目）を確認し、反映すべきものがあれば資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方が変わる所だけ、今の形を書く。ファイルの責務・決まり・手順・Phase の番号・経緯は書かない）。「特になし」のままなら資料を変えずに完了とする。`import-rules` の表は変えない。
        *   完了後、本RESの「4. 詳細作業内容」のタスク7を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: ダブルクリックの見分けの規則（`core/DoublePressRules.js` 新規）
*   **作業内容** :
    *   `js/core/DoublePressRules.js` を新規作成。`DOUBLE_PRESS_INTERVAL_MS`（500）・`DOUBLE_PRESS_DISTANCE_PX`（4）・typedef `PressRecord`・`isDoublePress(previous, current)` を export。何も import せず DOM に触れない。JSDoc に判定の順と `dblclick` を使わない理由・上限ちょうどは真を記載。
    *   `test/core/DoublePressRules.test.js` を新規作成（RES 指定の全ケース＋定数・引数不変）。補助関数 `press` に JSDoc を付けた（check-rules 対応）。
    *   `node --test` pass 6326 / fail 0、`node tools/check-rules.js` 終了コード0。開発資料への影響なし。

### タスク2: キャンバスの行からの出力（JS）の手順（`CanvasFileOperations.exportCanvasSprite`）
*   **作業内容** :
    *   `js/edit/CanvasFileOperations.js` に `async exportCanvasSprite(canvasId)` を `exportSprite` の後へ追加（受理→開いていなければ `openCanvas`→防御の確認→`exportSprite()`。`#isProcessing` 不使用・import 増なし）。先頭の責務定義・クラス JSDoc（操作と受理条件・新節「行からの出力（JS）」・失敗で止めない）・`#canvasLibrary` と `deps.canvasLibrary` の JSDoc（`openCanvas` を追加）を更新。
    *   `test/edit/CanvasFileOperations.rowExport.test.js` を新規作成（9ケース：開いている識別子／別の識別子で順序・開いた後の名前と図形／false／true だが替わらない／reject／loading／busy＋前の知らせ残り／図形0個／ダウンロード例外）。
    *   `node --test` pass 6335 / fail 0、`node tools/check-rules.js` 終了コード0。開発資料への影響なし。

### タスク3: 行の中の名前の欄（今の ✎ から出す。`window.prompt` の名前の変更をやめる）
*   **作業内容** :
    *   `js/palette/CanvasPalette.js`：`#nameEdit`・`#rowNameButtons`・`#startNameEdit(id, kind)`・`#finishNameEdit(shouldCommit)` を追加。✎（一覧の行・上のプロジェクトの行）の `click` は `#startNameEdit` を呼ぶ。`#requestRename` を削除し、`RENAME_PROMPTS` を `CANVAS_NAME_PROMPT` に替えた（`promptCanvasName` は今のまま）。`CanvasPaletteActions` に `resolveNameEditKey` を追加（必須・コンストラクタの検査・`@throws`・文言）。typedef `NameEdit` を追加。
    *   `render`：先頭で `#settleNameEdit`（編集中の行が新しい `rows` に無い・`loading`・プロジェクトが替わる→確定せず欄を除く）。残すときは `#renderRowsKeepingEdit`（編集中の行の要素は動かさず、ほかを除いて新しい行を前・後へ `before`/`after` で入れ、行のクラス・深さ・欄のほかの子だけ書き直す）。欄が無いときの作り直しは従来どおり `replaceChildren(fragment)`。`#createRow` を `#applyRowAttributes`（クラス・深さ）・`#createRowParts`（子の並び。名前のボタンまでの `before`・`nameButton`・`after`）に分けて1か所にし、`#createRow` は `{ element, nameButton }` を返す。行の控えは `#registerRow` にまとめた。
    *   一覧の `mousedown`：対象が `.canvas-row-name-input` の中なら `onRowPress` を呼ばない。先頭の責務定義・クラス JSDoc（名前の変更・行のドラッグの表示・✎ の項）・各 JSDoc を更新。
    *   `js/main.js`：`resolveNameEditKey`（`core/ItemListRules.js`）を import して `CanvasPalette` へ注入、生成前のコメントを追加。`js/core/ItemListRules.js`：`resolveNameEditKey` の JSDoc に使い回す旨を追記（中身は不変）。`index.html`：`.canvas-row-name-input` と `.canvas-row-open[hidden], .canvas-project-name[hidden]` の CSS をコメント付きで追加。
    *   `test/palette/CanvasPalette.test.js`：偽の `createElement` を広げ（`before`・`after`・`remove`・`addEventListener`・`focus`・`select`・`hidden`・`value`）、`createActions` に `resolveNameEditKey` を追加。✎ の `prompt` のテスト2件を欄のテスト（出る・Enter・Esc・blur・二重確定なし・変換中・先に確定・ロック・`render` で行の要素が残る・行が無くなる／`loading`・プロジェクトの編集中の `render`・欄の中の `mousedown`・`resolveNameEditKey` 欠け）に書き換え。
    *   `node --test` pass 6344 / fail 0、`node tools/check-rules.js` 終了コード0。開発資料への影響なし。

### タスク4: 名前のダブルクリックで欄を出す（自分の開く処理の終わりを待つことを含む）
*   **作業内容** :
    *   `js/palette/CanvasPalette.js`：控え `#lastNamePress`・`#pendingNameEdit`・`#openingCanvas`・`#waitingNameEditId`・`#ignoreProjectNameClick` と typedef `PressRecord` を追加。`#handleListMouseDown` を2章の1〜4の順に書き直し（名前の押下＝左ボタンで、対象を含むボタンが `#rowNameButtons` の名前のボタンと同じ要素、または対象が行の要素そのものでその名前のボタンが `disabled`）、新しい `#handleListMouseUp`・一覧の `mouseleave`・`#handleProjectNameMouseDown`・静的 `#createPressRecord` を追加。`'open'` の `click` は `onOpen` の戻り値を `Promise.resolve` で `#openingCanvas` に控える。`#canvas-project-name` の `click` は `#ignoreProjectNameClick` を見て（`event.detail === 0` のキーボードは除く）開閉し、覆いの `mousedown` に待ちの破棄とダブルクリックの見分け・欄を出す処理を追加。`CanvasPaletteActions` に `isDoublePress` を追加（必須・検査・`@throws`・文言）し、`onOpen`・`onRowPress`・`isManageLocked` の説明とクラス JSDoc（名前のダブルクリックの項・行のドラッグの表示・覆い）を更新。`dblclick` は購読しない。✎ の道はそのまま。
    *   `js/main.js`：`isDoublePress`（`core/DoublePressRules.js`）を import して注入、生成前のコメントを追加。`index.html`：`.canvas-row-open:disabled { pointer-events: none; }` を理由のコメント付きで追加。
    *   `test/palette/CanvasPalette.test.js`：`createActions` に `isDoublePress`（既定は偽）を追加し、木の行の describe の偽 `document` に `addEventListener`・`removeEventListener`・`activeElement` を追加。新しいテスト13件（isDoublePress 欠け／2回目で欄・引数の記録／3回目は1回目／フォルダ／押せない行の行の要素の押下／押せる行の隙間は名前の押下でない／三角・✎・🗑・絵の上で記録が消える／mouseup の識別子違い・mouseleave・ロック・左以外／開く処理の待ち（成功・false・失敗）／終わっていれば即・待つ間の押下で破棄／フォルダの2回目の click と render 後の欄／プロジェクトの覆い／プロジェクトの名前のボタン2回と続く click・キーボード click・ロック）。
    *   `node --test` pass 6358 / fail 0、`node tools/check-rules.js` 終了コード0。開発資料への影響なし。

### タスク5: ✎ を書き出しのボタン（📤）に替える
*   **作業内容** :
    *   `js/palette/CanvasPalette.js`：一覧の行の ✎ を 📤（`data-action="export"`・`title` はキャンバス「JS（.js）で書き出す」・フォルダ「zipで書き出す」）に替え、`#handleListClick` の `'rename'` を `'export'`（フォルダは `onExportContainer(id)`、キャンバスは `onExportCanvas(id)`）に、`#handleListMouseDown` の `onRowPress` を呼ばないボタンを 📤・🗑 に変更。プロジェクトの行の ✎（`#canvas-project-rename`・`#projectRenameButton`）を 📤（`#canvas-project-export`・`#projectExportButton`。`click` で `blur()` → `onExportContainer(#projectInfo.id)`。`project` が `null` なら呼ばない）に替えた。✎ から欄を出す道は消した（欄はダブルクリックだけ）。`CanvasPaletteActions` に `onExportCanvas`・`onExportContainer`（必須・検査・`@throws`・エラー文言・要素欠けの `console.warn` 文言）を追加。先頭の責務定義（3行）・typedef・クラス JSDoc（操作・📤 の項・行のドラッグの表示・表示の規則）・各 private メソッドの JSDoc の ✎ を直した。
    *   `js/main.js`：`onExportCanvas: (id) => canvasFileOperations.exportCanvasSprite(id)`・`onExportContainer: (id) => canvasFileOperations.exportContainerZip(id)` を注入し、生成前のコメントを直した。`index.html`：ボタンを `#canvas-project-export`（📤・`title="zipで書き出す"`）にし、CSS・HTML のコメントの ✎ を直した。
    *   `test/palette/CanvasPalette.test.js`：`SELECTORS` 等の id を直し、`createActions` に2つを追加。名前の欄を出す補助（`openNameEdit`・`openProjectNameEdit`）を、`renderTree` の既定の `isDoublePress`（`forceDoublePress` で押下1回だけ真）を使う名前のダブルクリックに書き換えた。行の並び・📤 の文字と `title`・📤 の `click`（キャンバス・フォルダ・プロジェクトの行・`blur`・ロック・`project` が `null`）・📤 の上の `mousedown` で `onRowPress` を呼ばない・2つのコールバック欠けの `Error` のテストを追加・書き換えた。
    *   `node --test` pass 6361 / fail 0、`node tools/check-rules.js` 終了コード0。開発資料への影響なし。

### タスク6: ほかで ✎ を挙げているコメントを直す（`MenuItemRules`）
*   **作業内容** :
    *   `js/core/MenuItemRules.js` の先頭の責務定義（3行以内のまま）と `isCanvasManageLocked` の JSDoc の ✎ を 📤 に直し、「名前のダブルクリックで出す名前の欄」を加えた（コメントのみ。式・ほかの関数・テストは不変）。
    *   `js/`・`index.html`・`test/` を検索し、✎ が残っていないことを確認した（修正前は上記2か所のみ）。開発資料への影響なし。

### タスク7: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
*   **作業内容** :
    *   2章「開発資料の更新予定」は「特になし」のまま（タスク1〜6でも追記なし）。`PROJECT_ARCHITECTURE.md` を検索し、✎・DoublePress・名前の変更・prompt の記述が無いことを確認した。層の地図・責務の持ち主・ソースの引き方・`import-rules` の表は変わらないため、資料は変更しなかった。

### 通しの監査の後の修正
*   **作業内容** （コメントのみ。式・テストは不変）:
    *   `js/edit/CanvasFileOperations.js` のクラス JSDoc 冒頭の操作の列挙に「行からの出力（JS）」を足した（タスク2の積み残し）。
    *   `js/palette/CanvasPalette.js` のクラス JSDoc の「名前のダブルクリックでも欄を出す」を「名前のダブルクリックで欄を出す」に直した（✎ を無くし、欄を出す手段がダブルクリックだけになったため）。

## 5. 懸念事項・要確認ポイント
*   **関係する範囲の外で読んだもの**：なし（REQ の【関係する範囲】のファイルと、RES の書式の参考に前の RES `_log/res/261211_1232_RES_Interrupt_Zip_Export.md` のタスクリストだけを読んだ）。`CanvasListRowDrag.js`・`FocusKeyYieldRules.js`・`test/core/MenuItemRules.test.js`・`tools/check-rules.js` は読んだうえで、変える必要が無いと判断した（`MenuItemRules.test.js` は ✎ を挙げていない。`check-rules.js` は `main.js → core/` を今の表で通す）。
*   **ブラウザごとの押下・クリックの届き方（テストプレイで確かめてほしい）**：ダブルクリックは `dblclick` を使わず、`mousedown` で見分けて `mouseup` で欄を出す。2回目の `click` が名前のボタンへ届く前提（フォルダの2回目の開閉）と、押せない名前のボタンに `pointer-events: none` を当てて押下を行の要素へ届ける前提は、`node --test` では確かめられない。上のプロジェクトの名前のボタンの押下2回で欄を出したとき、続く `click` は名前のボタン（隠れた後）か共通の親のどちらへ届くかがブラウザで違いうるが、ボタンへ届けば控え `#ignoreProjectNameClick` で開閉せず、届かなければ控えは次の名前のボタンの押下で消えるので、どちらでも一覧は開かない。テストプレイの4（開いていないキャンバス・フォルダ・プロジェクト）を Chrome・Edge（と使うなら Firefox）で見てほしい。
*   **押せない間の名前の `title`**：`.canvas-row-open:disabled` に `pointer-events: none` を当てるため、読み込み中・処理中・`'unavailable'` の間はキャンバスの名前にマウスを乗せても全体の名前（`title`）が出ない。
*   **押せない間のボタンの間の押下**：行の要素そのものへの押下を名前の押下として扱うのは、その行の名前のボタンが `disabled` のときだけにした（ボタンが押せる行のボタンの間の隙間は名前の押下にしない）。ただし名前のボタンが `disabled` の間は、名前のボタンの上の押下とボタンの間の隙間の押下がどちらも行の要素に届いて見分けられないため、隙間のダブルクリックも名前のダブルクリックとして扱う（自分の開く処理を待つ場合を除き、ロック中は欄が出ないので、実際に欄が出るのはキャンバスの1回目のクリックで開く処理の間に2回目が隙間に当たった場合だけ）。
*   **欄を出したまま、ほかの行のボタンを押したとき**：押下で欄のフォーカスが外れて確定し、名前が変わっていれば `renameCanvas`／`renameNode` の処理中で行が作り直されるため、その押下の `click`（別のキャンバスを開く・📤・🗑）が届かないことがある（もう一度押せば働く）。名前が変わっていなければ（同じ名前）処理中にならないので起きない。
*   **欄を出している間にほかの処理（メニューからの zip など）でロックされたとき**：欄はそのまま残り、確定しても `CanvasLibrary` の受理の決まり（処理中は受け付けない）で名前が変わらないことがある（受理の決まりは変えない約束のため、そのままにした）。
*   **ダブルクリックの間の長さ**：OS の設定は読めないため、`DOUBLE_PRESS_INTERVAL_MS = 500`（Windows の既定）に固定した。
*   **（タスク3）編集中の行を残す `render` の目視確認**：編集中の行の要素を動かさない形（`before`/`after`）はテストでは偽の要素で確かめた。実ブラウザで、欄に入力中に別の更新（保存状態の知らせなど）で `render` が走っても欄・フォーカス・入力中の文字が消えないことを見てほしい。今の段階では ✎ から欄を出す（ダブルクリックはタスク4）。
*   **（タスク4）目視確認**：ダブルクリックの欄出しは偽の要素のテストで確かめた。実ブラウザで、キャンバス（開いている・開いていない）・フォルダ・プロジェクトの名前のダブルクリックで欄が出ること、開いていないキャンバスの2回目が開く処理の間に当たっても終わり後に欄が出ること、フォルダの2回目の開閉の後も欄が残ることを見てほしい。`isDoublePress` は1回目の押下でも `previous = null` で呼ぶ（規則側が偽にする）。待ちの確認（`#waitingNameEditId`）は識別子だけで比べるため、待つ間に同じ行で別のダブルクリックの待ちが始まると古い待ちも通りうる（実害は欄が先に出るだけ）。
*   **`resolveNameEditKey` の置き場**：図形の一覧の規則のファイル `ItemListRules.js` にあるまま使い回す（REQ の「使い回せるなら使い回す」に従い、ファイルを動かさない）。使い手が2つになった旨はその JSDoc に書く。
*   **（タスク5）目視確認**：📤 が3種類の行（キャンバス・フォルダ・上のプロジェクトの行）に出て、押すと書き出しが走ること（キャンバスは開いてから `<名前>.js`、フォルダ・プロジェクトは zip）、名前の変更はダブルクリックの欄だけであること（✎ は無い）を実ブラウザで見てほしい。テストの補助 `openNameEdit` は `renderTree` の既定の `isDoublePress` を使うため、`isDoublePress` を上書きしたパレットでは使えない。
