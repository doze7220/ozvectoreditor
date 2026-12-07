# RES: 作業計画・作業レポート (Interrupt) : 下絵（その1）（画像を読み込んで図形の後ろに表示し、キャンバスごとにブラウザ内へ覚え、「下絵」ツールの数値の欄で位置・倍率・不透明度を合わせる）
* 参照元REQ: `./_log/req/261207_1333_REQ_Interrupt_Underlay_Load.md`

## 1. 作業目的
画像・写真をなぞって絵を描くために、PNG・JPEG などの画像を「下絵」として図形の後ろ（背景の塗りの上・グリッドの下）に、ワールド座標でパン・ズームに追従させて表示する。下絵は作業データではなく（作業データ・取り消し/やり直し・自動保存のキャンバスの記録・書き出したJS・PNG出力・図形の一覧に入らない）、作業データとは別の IndexedDB のデータベースに、キャンバスの内部の識別子ごとに画像（`Blob`のまま）と位置（左上のワールド座標）・倍率・不透明度を覚える。
読み込みは3経路（「ファイル」メニューの「下絵を読み込む」・キャンバスへのドラッグ＆ドロップ・「下絵」ツール中の`Ctrl`+`V`）。「下絵」ツール（`U`）を選んでいる間だけオプションバーに X・Y・倍率・不透明度の数値の欄と［外す］を出し、下絵の外周に枠を描く。表示/非表示はステータスバーのボタン・「表示」メニュー・`B`で切り替える（覚えない）。キャンバスの切り替えで、そのキャンバスの下絵へ替わる。キャンバスを消すとその下絵も消え、起動時に一覧に無いキャンバスの下絵を消す。
本REQはその1で、キャンバスの上のドラッグでの移動・拡大縮小（その2）は作らないが、位置・倍率を変える口は1か所（`UnderlayController.setPlacement`）にまとめておく。

## 2. アーキテクチャ設計

### 最初に決めること1：下絵の状態の持ち主と、値・判定の置き場
*   **状態の持ち主は新しい`js/edit/UnderlayController.js`の1か所**。持つもの：開いているキャンバスの識別子・下絵（`Blob`・デコードした画像・画像の幅高さ・左上のX・Y・倍率（%）・不透明度（%））。描画（`main.js`の`renderCurrentState`）・オプションバー・メニューは照会（`getDrawSource`・`getFieldView`・`hasUnderlay`）だけを使い、変更は公開メソッド（`loadImage`・`setPlacement`・`setPosition`・`setScale`・`setOpacity`・`remove`・`handleCanvasLibraryChange`）だけを通す。`edit/`に置く理由：DOMに触れず操作モードを知らない手順で、保存先・画像のデコード・画面の中心の照会・表示の切り替え・通知は注入で受け取れるため（`CanvasFileOperations`と同じ形）。
*   **位置・倍率を変える口は`setPlacement({x, y, scale})`の1つ**。欄の`setPosition`・`setScale`はこれを呼ぶ。その2のドラッグもこれを呼ぶ。
*   **値と欄の判定（状態を持たない関数）は新しい`js/edit/UnderlayRules.js`**。`import-rules`の表で`js/edit/ -> js/core/`は「出元だけ」の列挙のファイルに限られ、新しい`edit/`のファイルは`core/`をimportできない（表の変更は最終タスクでしかできず、途中のタスクで`node tools/check-rules.js`が通らなくなる）。そのため規則は`edit/`に置き、位置の欄の受け付け・表示は`edit/PositionInputRules.js`（`buildPositionInputView`・`resolvePositionDelta`。数字の形の正本`formatReadoutNumber`を通る）、不透明度の受け付けは`edit/OpacityFieldRules.js`（`parseOpacityInput`）を`edit/`内でimportして使い回す（REQ「範囲：X・Y は位置の欄と同じ」「欄の受け付け方は位置のまとまり・不透明度の欄に合わせる」を、写さずに同じ関数で満たす）。`UnderlayRules`はDOMの決まり（`DataTransfer`・`File`の形）を解釈する関数を持たない（`edit/`はDOMを知らない層のため。次の次の項の`core/UnderlayTransferRules`に置く）。
*   **操作モードに依る判定は新しい`js/core/UnderlayToolRules.js`**（`edit/`は操作モードを知らないため）。中身：図形の貼り付けのキーを受け付けるか（`acceptsShapePaste(mode)`）、ブラウザの`paste`イベントを下絵にするか（`acceptsUnderlayPaste(mode, isTextInputFocused)`。フォーカスが文字の入力欄にあるかは真偽値で受け取り、`FocusKeyYieldRules.isTextInputElement(document.activeElement)`は使い手の`wiring/UnderlayWiring`が呼んで結果を渡す。`isTextInputElement`は`instanceof HTMLInputElement`を使うため、規則の中で呼ぶとNodeのテストで呼べず、`globalThis`への代入（資料3章の6ファイル以外は禁止）なしにテストが書けないため）、描く内容（`resolveUnderlayDrawView(source, visible, mode)`。ツール中だけ枠）。import は`InputModes`だけ。`main.js`・`wiring/`・`core/MenuItemRules`から使う。
*   **落とした・貼り付けたデータから下絵にする画像のファイルを選ぶ規則は新しい`js/core/UnderlayTransferRules.js`**（`hasDraggedFiles`・`collectTransferFiles`・`pickFirstImageFile`）。`DataTransfer`の`types`・`files`・`items[].kind`・`getAsFile()`と`File`の`type`というDOMの決まりを解釈するため、DOMを知らない`edit/`には置かない。DOMの型（`instanceof`）は使わず、渡されたオブジェクトのプロパティだけを見る（Nodeのテストでプレーンなオブジェクトの偽物で確かめられる）。import なし。使い手は`wiring/UnderlayWiring`（`wiring/ → core/`は表で許されている）。
*   `import-rules`の表は変えない（新しいimportは、`edit/`内の手順→規則・規則→規則、`core/`内の規則→規則（`MenuItemRules`→`UnderlayToolRules`）・規則→`InputModes`、`wiring/ → core/`（`UnderlayWiring`は`edit/`を import しない）、`main.js → io/・edit/・core/・palette/・wiring/`と、`edit/UnderlayRules`から`io/UnderlayStorage`の`UnderlayRecord`へのJSDocの型参照だけで、どれも表の行に収まる。型参照は、`(型参照)`の行の無いフォルダの組（`js/edit/`→`js/io/`）ではフォルダの向きだけで照らされ、`出元だけ:`の列挙は当たらない（資料1章の表の凡例））。

### 最初に決めること2：保存先
*   **新しい`js/io/UnderlayStorage.js`**（REQの決定どおり）。データベース名`oz-vector-editor-underlay`・版1・オブジェクトストア`underlays`（`keyPath: 'canvasId'`）。`CanvasStorage`のデータベース（`oz-vector-editor`）とその版・キャンバスの記録の形は変えない。importを持たず、DOM・作業データの形式を知らず、キャンバスの識別子・画像（`Blob`）を不透明に扱う。開き方・トランザクションの包み方は`CanvasStorage`にならう（呼び出し時点で同期的にトランザクションを生成し、生成順に反映される）。新しいモジュールでは、ほかのタブが版を上げたときに自タブの接続を閉じる`onversionchange`を最初から持つ。
*   **下絵の記録**：`{ canvasId, blob, x, y, scale, opacity }`（`x`・`y`は画像の左上のワールド座標、`scale`は倍率の%（1〜10000）、`opacity`は不透明度の%（0〜100の整数））。`blob`は読み込んだファイル・貼り付けた画像の`Blob`をそのまま（描き直さない）。
*   **書き込み**は、位置・倍率・不透明度を変えるたびに記録全体を`putRecord`で書く（画像も一緒に書き直す。片方だけ書けて食い違うことを避ける）。
*   **消し方**：(a)`CanvasLibrary`の一覧からキャンバスの識別子が消えたとき（削除の成功）に`deleteRecord`、(b)起動時（`loading`が偽になった最初の通知）に、一覧に無い識別子の記録を`deleteRecordsExcept(一覧の識別子)`で消す。どちらも`UnderlayController.handleCanvasLibraryChange`が`canvasLibrary.getState()`の差から行い、**`CanvasLibrary`は変えない**（その複雑な順序保証に触れないため。一覧から識別子が消えるのは削除の成功と、新規作成・開く（ファイル）の中止で新しい要約を除くとき（`#createAndEnter`。`createCanvas`も`createCanvasFromShapes`経由でここを通る）だけで、後者は下絵の記録を持たない）。`canManage`が偽（`'unavailable'`。一覧はメモリ上の1枚だけ）のときは(b)を行わない（ほかのキャンバスの下絵を消さないため）。
*   失敗の扱い：書き込み（`putRecord`・［外す］の`deleteRecord`・開く）の失敗は`console.warn`＋通知「下絵をブラウザに保存できませんでした。」、読み出しの失敗は`console.warn`だけ（下絵なしで続ける）、(a)(b)の失敗は`console.warn`だけ。

### 最初に決めること3：画像のデコード
*   `js/io/DocumentFileIO.js`に`readImage(blob)`を足す（`createImageBitmap(blob)`でデコードし、`{ image, width, height }`を返す。幅・高さが0なら reject）。io/は「ファイルの読み取り」を担うため。先頭の責務定義に画像の読み取りを足す。`UnderlayController`は`decodeImage`の注入で受け取る（`main.js`が`DocumentFileIO`のインスタンスの`readImage`を渡す）。

### 最初に決めること4：「下絵」ツールの形
*   **操作モードを1つ足す**（`OperationMode.UNDERLAY = 'underlay'`）。ツールの識別子は操作モードの値（`ToolRules`の約束どおり）。`TOOL_IDS`はグラデーションの次・図形の前。オプションバーのまとまり`'underlay'`を`OPTION_BAR_GROUP_KEYS`の末尾に足し、`GROUPS_BY_TOOL[OperationMode.UNDERLAY] = ['underlay']`。
*   `InputTracker`はコードを変えない：`handleMouseDown`は選択・頂点の選択・グラデーション以外のモードで左ボタンの押下を何もせず返し（`Space`・中ボタンのパンは先に判定済み）、`handleMouseMove`のホバー・`handleClick`・`handleDoubleClick`も新しいモードでは何もしない（実コードで確認済み）。`setMode`は`Object.values(OperationMode)`で受け付けるので自動で通る。JSDocの型の列挙と(5b)の説明だけ直す。
*   図形への操作のキー・メニューは、`SELECT`・`VERTEX`・`GRADIENT`・`CREATE`を見る今の規則のまま、キャンバス移動ツールと同じ扱いになる（`ensureSelectMode`の経路も同じ）。例外は貼り付けの2つ（最初に決めること5）。
*   ツールを選ぶ経路：`main.js`に`startUnderlayTool()`（`selectModeTool(OperationMode.UNDERLAY)`の後に`displayState.setUnderlayVisible(true)`）を置き、ボタン（`toolActions`）と`U`キー（新しいアクション`startUnderlayTool`。スポイトの`startEyedropper`と同じ形）の両方がこれを呼ぶ（「ツールを選んだときは表示にする」を1か所にするため）。

### 最初に決めること5：貼り付けの振り分け
*   `Ctrl`+`V`：`shortcutActions.paste`は「下絵」ツール中（`acceptsShapePaste(mode)`が偽）なら何もせず`false`を返す（`KeyboardShortcuts`は`preventDefault`しない）→ ブラウザの`paste`イベントが届き、`wiring/UnderlayWiring`が`clipboardData`の画像を下絵にする（画像が無ければ何もしない・通知もしない）。ほかのツールでは今までどおり`performPaste`。
*   `Ctrl`+`Shift`+`V`：「下絵」ツール中は何もせず`true`を返す（`preventDefault`して、書式なし貼り付けの`paste`イベントで下絵にならないようにする）。
*   メニューの「貼り付け」「同じ位置に貼り付け」：`MenuItemRules`が`facts.mode`で`acceptsShapePaste`が偽なら押せない。
*   `paste`イベントは「下絵」ツール中で、フォーカスが文字の入力欄に無いときだけ扱う。`UnderlayWiring`が`isTextInputElement(document.activeElement)`（`core/FocusKeyYieldRules`）を呼び、その真偽値を今の操作モードと一緒に`acceptsUnderlayPaste(mode, isTextInputFocused)`へ渡す（規則はDOMの型に触れず、真偽値だけで決める）。画像のファイルの取り出しは`core/UnderlayTransferRules`の`collectTransferFiles`・`pickFirstImageFile`。

### 最初に決めること6：描き方・通知・入口
*   `CanvasManager.render`に引数`underlay`（`{ image, x, y, width, height, opacity, frame } | null`）を足し、背景の塗りの後・グリッドの前で`globalAlpha = opacity / 100`・`drawImage(image, x, y, width, height)`で描く（`save`/`restore`で戻す。補間は既定のまま）。`frame`が真なら図形の描画の後（頂点のハンドルの前）に外周の枠を`strokeRect`で描く（線幅は`1 / view.scale`で画面上一定）。**枠の色は配色の定義から**（REQ要件2）：定規の前例（`index.html`の配色の定義の`:root`に`--color-ruler-*`を置き、`main.js`が起動時に1回読んで`RulerRenderer`へ渡す）にならい、`index.html`の配色の定義の`:root`に`--color-underlay-frame`（値は`var(--color-accent)`。同じ値は1回だけ書く決まりのため既にある名前を指す）を足し、`main.js`が起動時に1回`getComputedStyle(document.documentElement).getPropertyValue('--color-underlay-frame').trim()`で読んで定数に持ち、`renderCurrentState`が`render`の引数`underlayFrameColor`（文字列）で毎回渡す。`CanvasManager`は枠の色を定数にも状態にも持たない（空文字・文字列でないときは枠を描かない）。配色の定義のコメントの「キャンバスの中の色（core/CanvasManager）は対象外」には、下絵の枠の色だけは配色の定義に置いて引数で渡す旨を足す。状態は持たない。
*   値の流れ：`UnderlayController.getDrawSource()`（`buildUnderlayDrawSource`：幅・高さ＝画像の幅・高さ×倍率÷100）→ `main.js`の`renderCurrentState`で`resolveUnderlayDrawView(source, display.underlayVisible, inputTracker.getMode())`（非表示なら`null`、ツール中なら`frame: true`）→ `canvasManager.render(…, { underlay, underlayFrameColor })`（`underlayFrameColor`は`main.js`が起動時に配色の定義から読んだ定数）。
*   通知：`CanvasFileOperations`に`reportUnderlayNotice(kind)`（`'underlayReadFailed'`・`'underlaySaveFailed'`・`null`）を足し、`FileNotice`の種類に2つ足す（ファイル操作の通知と同じ欄・同じ解除条件）。文言は`CanvasPalette`の`FILE_NOTICE_MESSAGES`（「画像を読み込めませんでした。」「下絵をブラウザに保存できませんでした。」）。`UnderlayController`は`reportNotice`の注入で呼ぶ。下絵の読み込みの受け付け時に通知を消す（「次のファイル操作の開始時に消す」に合わせる）。
*   「下絵を読み込む」のファイル選択：`CanvasPalette`に3つ目の非表示の`input type="file"`（`#canvas-underlay-file-input`・`accept="image/*"`）と`openUnderlayPicker()`・コールバック`onUnderlayFile`を足す（「開く」「インポート」と同じ形）。
*   ドラッグ＆ドロップ・`paste`イベントの購読：新しい`js/wiring/UnderlayWiring.js`（判定は`core/UnderlayTransferRules`・`core/UnderlayToolRules`・`core/FocusKeyYieldRules`、読み込みは注入の`loadImage`）。

### 最初に決めること7：画面の中心とキャンバスの切り替え
*   画面の中心（ワールド座標）は`main.js`の新しい関数`getCanvasCenterWorld()`（`viewTransform.screenToWorld(canvas.clientWidth / 2, canvas.clientHeight / 2)`）で求める。キャンバス要素の大きさを使う計算は開発資料2章の持ち主の一覧に限られるため、最終タスクでその一覧へ足す。
*   置く位置：`computeCenteredPlacement(center, 画像の幅, 画像の高さ)`＝左上を`Math.round(center.x − 幅/2)`・`Math.round(center.y − 高さ/2)`（倍率100%で画像の1画素がワールド座標の整数に乗るよう整数へ丸める）、倍率100、不透明度50。
*   非同期の読み込みの取り違えを防ぐ印（`UnderlayController`の中だけ）：キャンバスの切り替えのたびに変わる`#canvasToken`、利用者の操作で下絵を置き換える・外すたびに増える`#stateVersion`、利用者の読み込みの通し番号`#loadSeq`。保存されていた下絵の読み直しは「開始時の`#canvasToken`と`#stateVersion`が今も同じ」ときだけ当てる（読み込み中に新しい画像を置いたら古い記録で上書きしない）。利用者の読み込みは「開始時の`#canvasToken`が同じで、自分が最後に始めた読み込み」のときだけ当てる。

### 要件1: 読み込み（3経路）
*   「ファイル」メニュー：`MENU_DEFINITIONS`の`file`の「出力（PNG）」の後に区切り・`loadUnderlay`「下絵を読み込む」（`command: 'loadUnderlay'`→`canvasPalette.openUnderlayPicker()`）・`removeUnderlay`「下絵を外す」（`command: 'removeUnderlay'`→`underlayController.remove()`）。押せる条件：読み込む＝読み込み中・処理中でない（`isListLocked`が偽。インポートと同じ）、外す＝`facts.hasUnderlay`。
*   ドラッグ＆ドロップ：`UnderlayWiring`が`<canvas>`の`dragover`（ファイルを含むときだけ`preventDefault`・`dropEffect = 'copy'`）・`drop`（ファイルを含むときは必ず`preventDefault`し、最初の画像のファイルがあれば`loadImage`）を購読する。どのツールでも働く。
*   `Ctrl`+`V`：最初に決めること5。
*   どの経路も`UnderlayController.loadImage(blob)`へ集まる：受け付け（開いているキャンバスがある）→ 通知を消す → デコード（失敗なら今の下絵を残して通知`underlayReadFailed`）→ 画面の中心に倍率100%・不透明度50%で置き換え → 表示を「表示」にする → 変更通知 → ブラウザ内に覚える。

### 要件2: 表示
*   最初に決めること6。`CanvasManager`は図形一式・当たり判定・一覧に下絵を入れない（`VectorModel`に入らないので、クリック・範囲選択・当たり判定・図形の一覧・「全体を画面に収める」・書き出し・PNG出力には出ない）。
*   枠は「下絵」ツール中で、下絵が表示されているときだけ（非表示なら画像も枠も描かない）。

### 要件3: 表示の切り替え
*   `DisplayState`に`underlayVisible`（初めは`true`。覚えない）・`setUnderlayVisible`・`toggleUnderlay`を足す。`ViewToggleGroup`に4つ目のボタン`#view-underlay-toggle`（`▣`、`title`「下絵の表示 (B)」）、`DisplayWiring`がつなぐ。`MenuItemRules`の`view`の「グリッド」の次に`underlay`「下絵」（`B`・`toggleUnderlay`・✓）。`KeyboardShortcuts`に`KeyB`→`toggleUnderlay`。

### 要件4: 「下絵」ツールと数値の欄
*   最初に決めること4。新しい`js/palette/OptionBarUnderlayGroup.js`（`#option-underlay-group`：X・Y・倍率・不透明度の`input type="number"`と［外す］）。欄の扱いは`OptionBarPositionGroup`と同じ（`change`で通知し`false`なら書き戻す・`blur`で書き戻す・フォーカス中は書き換えない・`input`は購読しない）。
*   受け付けの判定（`UnderlayRules`）：X・Y＝`resolvePositionDelta`（空でない文字列で`Number`が有限。同じ値なら受け付けない）、倍率＝有限の数を1〜10000へ収める（丸めない。表示は小数第2位までで末尾の0を除く）、不透明度＝`parseOpacityInput`（四捨五入して0〜100）。倍率を変えるときは左上（X・Y）を動かさない。
*   確定するたびに表示（変更通知→再描画・欄の同期）に反映し、記録を書く。取り消し/やり直しには入れない（`HistoryManager`・`beginEdit`/`commitEdit`を呼ばない）。下絵が無いときは欄と［外す］を押せない（`buildUnderlayFieldView(null)`の`disabled: true`）。［外す］とメニューの「下絵を外す」は確かめずに消し、記録も消す。

### 要件5: 覚え方
*   最初に決めること2・7。キャンバスの名前ではなく識別子にひも付けるので名前の変更で外れない。表示/非表示は`DisplayState`にあり保存しない。

### 要件6: 変えないこと
*   `DocumentSerializer`・`HistoryManager`・`CanvasStorage`のデータベースの版とキャンバスの記録の形・`SpriteSerializer`・`CodeExporter`・PNG出力・図形の一覧・`ClipboardController`の中身・定規は変えない。`CanvasStorage`は先頭の1文だけ直す。下絵の操作は`canvasLibrary.requestSave`・自動保存・未保存の印に触れない。

### タスクの分け方（各タスクの終わりで`node --test`が全件合格し、`node tools/check-rules.js`が通り、画面が起動時にエラーにならない）
1.  T1：保存先`UnderlayStorage`（新規）と`CanvasStorage`の先頭の1文。まだ誰も使わない。
2.  T2：`DocumentFileIO.readImage`。まだ誰も使わない。
3.  T3：値と欄の規則`UnderlayRules`（新規）とテスト。
4.  T4：状態の持ち主`UnderlayController`（新規）とテスト（偽の依存）。まだ`main.js`から使わない。
5.  T5：通知の2種類（`CanvasFileOperations.reportUnderlayNotice`・`CanvasPalette`の文言）とテスト。
6.  T6：操作モード・ツール・オプションバーのまとまりの値（`InputModes`・`ToolRules`・`OptionBarGroupRules`・`InputTracker`のJSDoc）と`index.html`のツールのボタン。ボタンはまだ押しても何もしない（`toolActions`はT14）。
7.  T7：`core/`の下絵の規則：ツールに依る規則`UnderlayToolRules`（新規）と、落とした・貼り付けたデータから画像のファイルを選ぶ規則`UnderlayTransferRules`（新規）とテスト。
8.  T8：`CanvasManager`の下絵と枠の描画（枠の色は引数）。まだ`main.js`から渡さない。
9.  T9：表示の状態`DisplayState`に下絵の表示を足す（とテスト）。まだ誰も使わない。
10. T10：表示の切り替えの配線（`ViewToggleGroup`・`DisplayWiring`・`KeyboardShortcuts`の`B`・`MenuItemRules`の「表示」の項目・`main.js`の`toggleUnderlay`・`index.html`のステータスバーのボタン）。まだ描く下絵が無いので状態だけ切り替わる。
11. T11：つなぐ所その1：`main.js`で保存先・状態の持ち主を作り、描画（枠の色を配色の定義から読んで渡す。`index.html`の`:root`に`--color-underlay-frame`）・キャンバスの切り替えにつなぎ、`UnderlayWiring`（新規。ドラッグ＆ドロップ・`paste`イベント）を作る。`FocusKeyYieldRules`の先頭の使い手に`UnderlayWiring`を足す。ここでドラッグ＆ドロップで下絵が出るようになる。
12. T12：つなぐ所その2：「ファイル」メニューの2項目（`MenuItemRules`・`MenuBarWiring`）・`CanvasPalette`のファイル選択・`index.html`の非表示の入力欄・`main.js`の`commands`。
13. T13：オプションバーの部品`OptionBarUnderlayGroup`（新規）。まだ配線しない。
14. T14：「下絵」ツールをつなぐ（`main.js`の`startUnderlayTool`・`toolActions`・まとまりの配線・`KeyboardShortcuts`の`U`・`index.html`のまとまりとCSS）。
15. T15：「下絵」ツール中の貼り付けの振り分け（`main.js`の`paste`・`pasteInPlace`・`MenuItemRules`の`facts.mode`・`MenuBarWiring`・`KeyboardShortcuts`のJSDoc）。ここで`Ctrl`+`V`で下絵になる。
16. T16：開発資料の反映（固定タスク）。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/io/` - 保存先（`UnderlayStorage` 新規・`CanvasStorage` 先頭の1文）・ファイルの読み取り（`DocumentFileIO`）
    *   `./js/edit/` - 下絵の状態の持ち主（`UnderlayController` 新規）・値と欄の規則（`UnderlayRules` 新規）・通知（`CanvasFileOperations`）
    *   `./js/core/` - 操作モード（`InputModes`）・ツール（`ToolRules`）・オプションバーのまとまり（`OptionBarGroupRules`）・ツールに依る規則（`UnderlayToolRules` 新規）・落とした・貼り付けたデータから画像のファイルを選ぶ規則（`UnderlayTransferRules` 新規）・表示の状態（`DisplayState`）・メニュー（`MenuItemRules`）・キー（`KeyboardShortcuts`）・描画（`CanvasManager`）・入力（`InputTracker` JSDocのみ）・フォーカス（`FocusKeyYieldRules` 先頭の使い手の列挙のみ）
    *   `./js/palette/` - オプションバーの下絵のまとまり（`OptionBarUnderlayGroup` 新規）・表示の切り替え（`ViewToggleGroup`）・キャンバスパレット（`CanvasPalette`）
    *   `./js/wiring/` - ドラッグ＆ドロップ・`paste`イベント（`UnderlayWiring` 新規）・表示の配線（`DisplayWiring`）・メニュー（`MenuBarWiring`）
    *   `./js/main.js`・`./index.html`（ツールのボタン・ステータスバーのボタン・非表示の入力欄・オプションバーのまとまりとCSS・配色の定義の`:root`の`--color-underlay-frame`）
    *   `./test/` - 上記の規則・部品のテスト
*   **関連する論理クラス**: `UnderlayStorage`（新規）, `UnderlayController`（新規）, `UnderlayRules`（新規・関数群）, `UnderlayToolRules`（新規・関数群）, `UnderlayTransferRules`（新規・関数群）, `OptionBarUnderlayGroup`（新規）, `UnderlayWiring`（新規）, `CanvasStorage`, `DocumentFileIO`, `CanvasFileOperations`, `CanvasPalette`, `DisplayState`, `ViewToggleGroup`, `DisplayWiring`, `MenuItemRules`, `MenuBarWiring`, `KeyboardShortcuts`, `InputModes`, `ToolRules`, `OptionBarGroupRules`, `CanvasManager`, `InputTracker`, `FocusKeyYieldRules`

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `core/`：横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー・DOMの購読を含む小さな部品。`core/`は`io/`を import しない。`core/`内の import は、処理・レンダラー・小さな部品・状態を持つクラスが規則を import する向き／規則が別の規則を import する向き／`InputModes`を import する向きなど。規則どうしは使われる側が使う側を import しない一方向。フォルダ・一覧の規則以外の規則が import するのは`InputModes`の値・`ShapeFactory`か、ほかの規則のファイルだけ。
    *   `palette/`：自己完結するUI部品（DOM操作専任）。`VectorModel`・図形データ・選択状態に関与せず、受け取るのは注入された値とコールバックのみ。オプションバーのまとまりごとに1ファイル。**何も import しない**。
    *   `wiring/`：DOMの取得・購読の登録・同期の配線。判定・計算の規則は持たず、`core/`の規則と部品・`palette/`のUI部品・`edit/`の照会・注入された関数・`core/`の状態を持つクラスのメソッドへ渡すだけ。import してよい先は`core/`・`edit/`・`palette/`。
    *   `edit/`：`io/`・`core/`の機能を組み合わせて図形一式を扱う手順。DOM・操作モードを知らず、`InputTracker`に依存しない。状態を持つ依存は注入で受け取る（実体は`main.js`が与える）。`edit/ → core/`・`edit/ → io/`の実行時の import は表の「出元だけ」の列挙のファイルだけ（新しいファイルは列挙に無い）。JSDocの`import('…')`の型参照は、`(型参照)`の行の無いフォルダの組ではフォルダの向きだけで照らされ、「出元だけ」は当たらない（資料1章の表の凡例）。`edit/`内の import は、手順・UIの手順が規則を import する形と、規則の`StylePanelRules`・`FillGradientRules`→`ColorRules`、`StylePanelRules`→`FillGradientRules`だけ（本計画で`UnderlayRules`→`PositionInputRules`・`OpacityFieldRules`が加わる。最終タスクで資料へ反映）。
    *   `io/`：作業データ形式の変換・…・保存先（IndexedDB・localStorage）とファイルの読み書き（読み取り・ダウンロード）のみ。import してよい先は`io/`・`core/`。
    *   `main.js`：エントリポイント。各モジュールのインスタンス化・依存の注入・イベントバインドと、決められた順に呼ぶ連携。判定ロジックは持たない。import してよい先は`edit/`・`io/`・`core/`・`palette/`・`wiring/`。
    *   `test/`：`node --test`でのみ実行。`node:test`・`node:assert/strict`だけを使う。`globalThis`・`window`へ代入しない（例外の6ファイルは資料3章）。テストのためにソースを変えない。DOM・Canvas・`indexedDB`に依存する`main.js`・`wiring/`・`InputTracker`・`CanvasManager`にはテストを置かない。
*   **責務の持ち主（同 2章）**：
    *   画面の配置の値 → `index.html`の`:root`・`body`のカスタムプロパティだけ。画面の配色（色の値） → `index.html`の配色の定義だけ（その定義のコメントにより、キャンバスの中の色（`core/CanvasManager`）は対象外。ただしREQ要件2「枠の色は配色の定義から」により、下絵の枠の色は定規の色と同じく配色の定義に置き、`main.js`が読んで`CanvasManager.render`の引数で渡す。コメントの対象外の項にその旨を足す）。
    *   作業データの形式とその版 → `DocumentSerializer`だけ。履歴の積み方 → `HistoryManager`の`beginEdit`・`commitEdit`だけ（本計画では呼ばない）。
    *   再描画・UI同期のきっかけ → `main.js`の`renderCurrentState`と各`sync*`関数・`applyMode`・`applyShapeType`だけ（例外：`wiring/`の表示を同期する配線）。
    *   オプションバーのまとまりの出す・隠す → `core/OptionBarGroupRules.js`の`resolveOptionBarGroupVisibility`だけ（`main.js`・`palette/`・`index.html`は照会の結果を当てるだけ）。
    *   キャンバス要素の大きさ（`clientWidth`・`clientHeight`）を使う計算 → `main.js`の`resetViewToCenter`・`zoomAtCanvasCenter`と`DisplayWiring`の`#fitViewToShapes`だけ（本計画で`main.js`の`getCanvasCenterWorld`を足し、最終タスクで一覧へ反映）。
    *   まとめて薄くする描き方 → `OpacityLayerRenderer.drawWithOpacity`だけ（図形・フォルダの不透明度の話。下絵の`globalAlpha`は`CanvasManager`の下絵の段で掛け、`drawWithOpacity`は使わない）。
    *   アルファと不透明度の%の換算 → `edit/ColorRules.js`だけ（色の文字列のアルファ0〜255の話。下絵の`opacity / 100`を`globalAlpha`にするのは`OpacityLayerRenderer`と同じく描画側の掛け方で、これに当たらない）。
*   **関連ファイルの先頭の責務定義（抜粋）**：
    *   `io/CanvasStorage`：ブラウザ内保存先（IndexedDB）へのキャンバス記録と最後に開いていたキャンバスの識別子の読み書き。IndexedDBのAPIを呼ぶ唯一のモジュール（→本計画で直す）。作業データの中身は解釈しない。
    *   `io/PngSizeStorage`：PNG出力の幅・高さの localStorage への読み書き。例外を投げない。
    *   `io/DocumentFileIO`：作業データファイル・スプライトのJSのブラウザ内での読み取りと、JS・PNGのダウンロード、ファイル名とキャンバス名の変換。中身は解釈しない。状態を持たない。
    *   `edit/CanvasLibrary`：キャンバス一覧の管理（起動時の復元・開く・新規作成・名前の変更・削除・切り替え・自動保存）。DOMに触れない（本計画では変えない。`getState()`の`loading`・`canManage`・`openCanvasId`・`canvases`と`onChange`だけを使う）。
    *   `edit/CanvasFileOperations`：ファイル操作の手順と、キャンバスパレットの表示同期用の状態（CanvasLibraryの状態＋busy・fileNoticeの合成）・変更通知。DOMに触れない。
    *   `edit/PositionInputRules`・`edit/OpacityFieldRules`：位置の欄・不透明度の欄の表示と受け付けの規則（状態を持たない）。
    *   `core/InputModes`：入力の状態と操作モードの値の定義だけ。
    *   `core/ToolRules`：ツールの識別子と押し込みにするツールを求める規則（先頭のコメントに「新しいツールの足し方」）。
    *   `core/OptionBarGroupRules`：まとまりの一覧と今のツールから出すまとまりを求める規則（`GROUPS_BY_TOOL`の直前に足し方）。
    *   `core/DisplayState`：表示の状態の保持・切り替え・変更通知のみ（表示専用。保存しない）。
    *   `core/MenuItemRules`：メニューの項目の定義と、押せる/押せない・✓の規則。状態を持たずDOMに触れない。
    *   `core/KeyboardShortcuts`：キー→操作の対応表と keydown の受理判定。操作の実体は注入されたコールバック。
    *   `core/FocusKeyYieldRules`：フォーカスしている要素がキーを部品に譲るべきかの判定（`InputTracker`・`KeyboardShortcuts`・`AltKeyGuard`が共有。本計画で使い手に`UnderlayWiring`を足す）。DOMの型（`instanceof HTMLInputElement`等）に依存し、`node --test`では関数を呼べない。
    *   `core/CanvasManager`：Canvas要素への純粋な描画処理。配色は引数で選ばれた配色の組（モジュール定数）から毎フレーム設定し、状態は保持しない（本計画の下絵の枠の色は配色の組に含めず、引数`underlayFrameColor`で受け取る）。
    *   `core/InputTracker`：ユーザー入力の解釈（本計画ではJSDocだけ直す）。
    *   `palette/OptionBarPositionGroup`：位置のまとまりの表示とX・Yの欄の操作の通知。出す・隠す（`hidden`）も担う。
    *   `palette/ViewToggleGroup`：ステータスバーの表示の切り替えのボタンの押し込みの表示と押下の通知。
    *   `palette/CanvasPalette`：キャンバスパレット（一覧・名前の変更・削除・ファイルを選ぶ小窓の入口・保存状態とファイル操作の通知の表示）のDOM操作。
    *   `palette/ToolPalette`：左のツールバーのボタンの選択要求と押し込みの排他制御（`TOOL_IDS`と`#tool-<識別子>`で照合。変えない）。
    *   `wiring/DisplayWiring`：ステータスバー・表示の切り替え等の配線。判定・計算の規則は持たない。
    *   `wiring/MenuBarWiring`：メニューバーの配線と開閉の状態の保持。項目の状態は照会を集めて`resolveMenuItemStates`へ渡すだけ。
    *   `main.js`：インスタンス化・注入・イベントバインドと連携。判定ロジックは持たない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   **1章 層の地図の`io/`**：「保存先（IndexedDB・localStorage）とファイルの読み書き（読み取り・ダウンロード）のみ」を「保存先（IndexedDB のキャンバスの記録と下絵の記録・localStorage）とファイルの読み書き（読み取り（画像のデコードを含む）・ダウンロード）のみ」に直す（案）。
*   **1章 表で照らせない向き**の`edit/`内の import の項：「`UnderlayRules`が`PositionInputRules`・`OpacityFieldRules`を import する形」を足す（T3で確かめてから）。→T3で`node tools/check-rules.js`が通ることを確認済み。反映してよい。
*   **2章 責務の持ち主**に足す（案）：「下絵の状態（どのキャンバスのものか・画像・位置・倍率・不透明度）とその保存先への読み書きの手順 → `js/edit/UnderlayController.js` だけ（描画・オプションバー・メニューは照会の結果を使い、位置・倍率の変更は `setPlacement` を通す）」。
*   **2章**の「キャンバス要素の大きさを使う計算」の行に`main.js`の`getCanvasCenterWorld`を足す。
*   **3章「テストを置かないもの」**に`js/io/UnderlayStorage.js`（`indexedDB`に依存）を足す。
*   `import-rules`の表は変えない（T16で`node tools/check-rules.js`が通ることを確かめる）。
*   （各タスクの実行時に影響が判明した場合は、この欄へ追記する）

## 3. タスクリスト
*   [x] タスク1: 下絵の保存先（`UnderlayStorage`新規・`CanvasStorage`の先頭の1文）
    *   **監査** : あり（新しい保存の形・新しいデータベース）
    *   **対象ファイル** :
        *   `./js/io/UnderlayStorage.js` :（新規）
        *   `./js/io/CanvasStorage.js` :（更新。先頭の責務定義の「IndexedDBのAPIを呼ぶ唯一のモジュール」の文言だけ）
    *   **作業内容** :
        *   4章のとおり`UnderlayStorage`（`open`・`getRecord`・`putRecord`・`deleteRecord`・`deleteRecordsExcept`）を作り、設定・記録の typedef・順序の保証・`onversionchange`をJSDocに書く。`CanvasStorage`の先頭の1文を直す。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク2: 画像の読み取り（`DocumentFileIO.readImage`）
    *   **監査** : あり（新しい読み取りの口）
    *   **対象ファイル** :
        *   `./js/io/DocumentFileIO.js` :（更新）
    *   **作業内容** :
        *   4章のとおり`readImage(blob)`を足し、先頭の責務定義・クラスのJSDocを直す。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク3: 下絵の値と欄の規則（`UnderlayRules`新規）
    *   **監査** : あり（新しい規則・`edit/`内の規則→規則の import）
    *   **対象ファイル** :
        *   `./js/edit/UnderlayRules.js` :（新規）
        *   `./test/edit/UnderlayRules.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり定数・typedef・関数を作り、テストを書く。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク4: 下絵の状態の持ち主（`UnderlayController`新規）
    *   **監査** : あり（新しい状態の持ち主・非同期の順序・保存の手順）
    *   **対象ファイル** :
        *   `./js/edit/UnderlayController.js` :（新規）
        *   `./test/edit/UnderlayController.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおりクラスを作り、決まり（持ち主・1か所の口・取り違えの印・消し方・失敗の扱い・依存の制約）をクラスとメソッドのJSDocに書く。偽の依存でテストを書く。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク5: 下絵の通知の2種類（`CanvasFileOperations.reportUnderlayNotice`・`CanvasPalette`の文言）
    *   **監査** : あり（ファイルをまたぐ通知の種類の追加と新しい口）
    *   **対象ファイル** :
        *   `./js/edit/CanvasFileOperations.js` :（更新）
        *   `./js/palette/CanvasPalette.js` :（更新。文言の表と typedef だけ）
        *   `./test/edit/CanvasFileOperations.test.js` :（更新）
        *   `./test/palette/CanvasPalette.test.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク6: 「下絵」の操作モード・ツール・オプションバーのまとまりの値（`InputModes`・`ToolRules`・`OptionBarGroupRules`・`InputTracker`のJSDoc・`index.html`のツールのボタン）
    *   **監査** : あり（ファイルをまたぐ値の追加。新しいモードで入力が図形に効かないことの確認）
    *   **対象ファイル** :
        *   `./js/core/InputModes.js` :（更新）
        *   `./js/core/ToolRules.js` :（更新）
        *   `./js/core/OptionBarGroupRules.js` :（更新）
        *   `./js/core/InputTracker.js` :（更新。JSDocだけ）
        *   `./index.html` :（更新。左のツールバーのボタン1つ）
        *   `./test/core/ToolRules.test.js` :（更新）
        *   `./test/core/OptionBarGroupRules.test.js` :（更新）
        *   `./test/core/InputModes.test.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク7: `core/`の下絵の規則（`UnderlayToolRules`新規・`UnderlayTransferRules`新規）
    *   **監査** : あり（新しい規則・DOMの決まりを`instanceof`なしで解釈する形）
    *   **対象ファイル** :
        *   `./js/core/UnderlayToolRules.js` :（新規）
        *   `./js/core/UnderlayTransferRules.js` :（新規）
        *   `./test/core/UnderlayToolRules.test.js` :（新規）
        *   `./test/core/UnderlayTransferRules.test.js` :（新規）
    *   **作業内容** :
        *   4章のとおり。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク8: 下絵と枠の描画（`CanvasManager`。枠の色は引数）
    *   **監査** : あり（描画の段の追加）
    *   **対象ファイル** :
        *   `./js/core/CanvasManager.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク9: 表示の状態に下絵の表示を足す（`DisplayState`）
    *   **監査** : あり（状態を持つクラスへの状態と口の追加）
    *   **対象ファイル** :
        *   `./js/core/DisplayState.js` :（更新）
        *   `./test/core/DisplayState.test.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク10: 下絵の表示の切り替えの配線（`ViewToggleGroup`・`DisplayWiring`・`KeyboardShortcuts`の`B`・`MenuItemRules`の「表示」の項目・`main.js`・`index.html`）
    *   **監査** : あり（ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/palette/ViewToggleGroup.js` :（更新）
        *   `./js/wiring/DisplayWiring.js` :（更新）
        *   `./js/core/KeyboardShortcuts.js` :（更新）
        *   `./js/core/MenuItemRules.js` :（更新）
        *   `./js/main.js` :（更新）
        *   `./index.html` :（更新。ステータスバーのボタン1つ）
        *   `./test/core/MenuItemRules.test.js` :（更新）
        *   （`KeyboardShortcuts`の既存のテストが新しいエントリで落ちる場合はそのテストファイル）
    *   **作業内容** :
        *   4章のとおり。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク11: つなぐ所その1（`main.js`の保存先・状態の持ち主・描画・枠の色・キャンバスの切り替え、`UnderlayWiring`新規）
    *   **監査** : あり（新しい配線・生成順の制約・キャンバス要素の大きさを使う新しい計算・配色の定義の追加）
    *   **対象ファイル** :
        *   `./js/wiring/UnderlayWiring.js` :（新規）
        *   `./js/main.js` :（更新）
        *   `./js/core/FocusKeyYieldRules.js` :（更新。先頭の責務定義の使い手の列挙だけ）
        *   `./index.html` :（更新。配色の定義の`:root`の`--color-underlay-frame`1行と、その直前のコメント）
    *   **作業内容** :
        *   4章のとおり。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク12: つなぐ所その2（「ファイル」メニューの2項目・ファイル選択の小窓）
    *   **監査** : あり（ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/core/MenuItemRules.js` :（更新）
        *   `./js/wiring/MenuBarWiring.js` :（更新）
        *   `./js/palette/CanvasPalette.js` :（更新）
        *   `./js/main.js` :（更新）
        *   `./index.html` :（更新。非表示の入力欄1つ）
        *   `./test/core/MenuItemRules.test.js` :（更新）
        *   `./test/palette/CanvasPalette.test.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク13: オプションバーの下絵のまとまりの部品（`OptionBarUnderlayGroup`新規）
    *   **監査** : あり（新しいUI部品）
    *   **対象ファイル** :
        *   `./js/palette/OptionBarUnderlayGroup.js` :（新規）
    *   **作業内容** :
        *   4章のとおり。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク14: 「下絵」ツールをつなぐ（`main.js`・`KeyboardShortcuts`の`U`・`index.html`のまとまりとCSS）
    *   **監査** : あり（ファイルをまたぐ配線）
    *   **対象ファイル** :
        *   `./js/main.js` :（更新）
        *   `./js/core/KeyboardShortcuts.js` :（更新）
        *   `./index.html` :（更新）
        *   （`KeyboardShortcuts`の既存のテストが新しいエントリで落ちる場合はそのテストファイル）
    *   **作業内容** :
        *   4章のとおり。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク15: 「下絵」ツール中の貼り付けの振り分け（`main.js`・`MenuItemRules`・`MenuBarWiring`・`KeyboardShortcuts`のJSDoc）
    *   **監査** : あり（キーの受理とブラウザの既定の動作の振り分け）
    *   **対象ファイル** :
        *   `./js/main.js` :（更新）
        *   `./js/core/MenuItemRules.js` :（更新）
        *   `./js/wiring/MenuBarWiring.js` :（更新）
        *   `./js/core/KeyboardShortcuts.js` :（更新。typedef`ShortcutActions`のJSDocだけ）
        *   `./test/core/MenuItemRules.test.js` :（更新）
    *   **作業内容** :
        *   4章のとおり。
        *   `node --test`全件合格・`node tools/check-rules.js`が通ること。
        *   コード修正完了後、JSDocコメントの記載漏れがないことを確認する。
        *   作業レポート（本RES）の詳細作業内容を記載する。開発資料に影響が出る場合は、資料本体は修正せず『開発資料の更新予定』欄に追記する。
*   [x] タスク16: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確認し、資料冒頭の記載基準に従って、層の地図・責務の持ち主・ソースの引き方が変わる所だけ今の形で書く（ファイルの責務・決まり・手順・Phaseの番号・経緯は書かない）。
        *   ※ 実装AIによる開発資料の書き換えは原則禁止だが、この最終タスクのみ明示的な例外とする。
        *   `node tools/check-rules.js`が通ること（`import-rules`の表は変えない）。
        *   作業レポート（本RES）の詳細作業内容を記載する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。各見出しの「指示」は計画時の詳細な指示で、「作業内容」は実行時に記入する。共通：新しい`.js`の先頭行は単一責務のJSDoc（`/**`から始め、中身3行以内）。クラス・関数・メソッド・typedefにJSDocを書く。テストは`node:test`・`node:assert/strict`だけを使い、先頭行に単一責務のJSDoc（3行以内）、補助関数にもJSDoc（`@param`・`@returns`）を書く。`globalThis`・`window`へ代入しない。`console.warn`の抑止は`t.mock.method(console, 'warn', () => {})`。テストのためにソースを変えない。コメント・JSDocにタスク番号・Phase・REQ/RESの名前を書かない。

### タスク1: 下絵の保存先（`UnderlayStorage`新規・`CanvasStorage`の先頭の1文）
*   **指示** :
    *   新規`js/io/UnderlayStorage.js`（importなし）：
        *   先頭の責務定義（3行以内）：ブラウザ内保存先（IndexedDB。キャンバスの記録とは別のデータベース）への下絵の記録（キャンバスの識別子ごとの画像と位置・倍率・不透明度）の読み書きを担う。DOM・作業データの形式を知らず、識別子・画像は不透明に扱う。
        *   設定の定数（exportしない。`CanvasStorage`の`STORAGE_CONFIG`と同じ形）：`databaseName: 'oz-vector-editor-underlay'`・`databaseVersion: 1`・`storeName: 'underlays'`。JSDocに「`CanvasStorage`のデータベース（`oz-vector-editor`）とは別にしている理由（あちらの版を上げると、`onversionchange`を扱わない古いタブの自動保存を巻き込むため）」「版を上げる手順（版を+1・`#handleUpgrade`に旧版からの移行を足す）」を書く。
        *   typedef `UnderlayRecord`：`canvasId: string`（キャンバスの識別子。形式を解釈しない）・`blob: Blob`（読み込んだ画像そのまま。描き直さない）・`x: number`・`y: number`（画像の左上のワールド座標）・`scale: number`（倍率の%）・`opacity: number`（不透明度の%）。値の受理は呼び出し側（`edit/UnderlayRules`）の責務で、本モジュールは検証しないと書く。
        *   クラス`UnderlayStorage`（公開APIはPromiseを返し、失敗時はreject。`open()`の完了前の読み書きはreject）：
            *   `open()`：`CanvasStorage.open`と同じ形（2回目以降は同じPromise、失敗したら`#openPromise`を`null`へ戻す、`indexedDB`が無ければreject、`onupgradeneeded`で`#handleUpgrade`、`onblocked`で`console.warn`）。成功時に`db.onversionchange = () => { db.close(); this.#db = null; this.#openPromise = null; }`を付ける（ほかのタブが版を上げるときに自タブの接続を閉じ、次の呼び出しで開き直す）。
            *   `getRecord(canvasId)`：`Promise<UnderlayRecord|null>`（無ければ`null`）。
            *   `putRecord(record)`：`Promise<void>`（新規・上書き兼用）。
            *   `deleteRecord(canvasId)`：`Promise<void>`（無くても成功）。
            *   `deleteRecordsExcept(keepIds)`：1つのreadwriteトランザクションで`store.getAllKeys()`を読み、その`onsuccess`で`keepIds`（配列）に無いキーを`store.delete`する。`Promise<number>`（消した数）。
            *   `#handleUpgrade(db, event)`：ストアが無ければ`db.createObjectStore('underlays', { keyPath: 'canvasId' })`。
            *   `#runTransaction(storeNames, mode, operate)`：`CanvasStorage.#runTransaction`と同じ形（呼び出し時点で同期的にトランザクションを生成し、`oncomplete`で解決・`onerror`/`onabort`でreject）。
        *   クラスのJSDocに：書き込み順序の保証（呼び出し時点で同期的にトランザクションを生成し、IndexedDBが生成順に実行するため呼び出し順に反映される）、オリジン単位であること、複数のタブの整合は扱わないこと、依存の制約（importなし・DOM・作業データ形式を知らない）。
    *   `js/io/CanvasStorage.js`：先頭の責務定義の2行目「IndexedDBのAPIを呼ぶ唯一のモジュール。作業データの中身は解釈しない。」を「IndexedDBのAPIを呼ぶのは本モジュールと、下絵の記録（別のデータベース）の`UnderlayStorage`だけ。作業データの中身は解釈しない。」に直す。ほかは一切変えない（`STORAGE_CONFIG`・版・記録の形・メソッド）。
    *   テスト：置かない（`indexedDB`に依存。開発資料の更新予定に記載済み）。
*   **作業内容** :
    *   `js/io/UnderlayStorage.js`を新規作成（importなし）。設定（`oz-vector-editor-underlay`・版1・`underlays`）、typedef `UnderlayRecord`、`open`（成功時に`onversionchange`で接続を閉じ`#db`・`#openPromise`を`null`へ）・`getRecord`・`putRecord`・`deleteRecord`・`deleteRecordsExcept`（1つのreadwriteトランザクションで`getAllKeys`→`onsuccess`で対象外のキーを`delete`、削除数を返す）・`#handleUpgrade`・`#runTransaction`を`CanvasStorage`にならって実装。別データベースにした理由・版を上げる手順・書き込み順序の保証・依存の制約をJSDocに記載。
    *   `js/io/CanvasStorage.js`は先頭の責務定義の1文だけを指示どおり直した（ほかは無変更）。
    *   `node --test`は5680件全件合格、`node tools/check-rules.js`は違反0件。テストは置いていない（`indexedDB`依存）。

### タスク2: 画像の読み取り（`DocumentFileIO.readImage`）
*   **指示** :
    *   `js/io/DocumentFileIO.js`に公開メソッド`async readImage(blob)`を足す：`const image = await createImageBitmap(blob);` → `image.width > 0 && image.height > 0`でなければ`image.close()`（関数があれば）のうえ`throw new Error('DocumentFileIO: 画像の大きさが0です')` → `return { image, width: image.width, height: image.height }`。例外・rejectは捕捉しない（呼び出し側で捕捉する。読めない・壊れた画像は`createImageBitmap`がrejectする）。JSDoc：引数`Blob`（ファイル・貼り付けた画像。中身は解釈しない）、戻り値`Promise<{image: ImageBitmap, width: number, height: number}>`、`<img>`でなく`createImageBitmap`を使う理由（DOMの要素を作らずにデコードの成否が分かるため）、SVGなどブラウザによってデコードできない形式はrejectになること。
    *   先頭の責務定義（3行以内に収める）に「画像（下絵）の読み取り（デコード）」を足す。クラスのJSDocの「作業データファイルとスプライトのファイルの読み書きを担うクラス」に画像の読み取りを足す（状態を持たない・例外を捕捉しない点はそのまま）。
    *   テスト：足さない（`createImageBitmap`はNodeに無く、`globalThis`へ代入できないため）。既存の`test/io/DocumentFileIO.test.js`は変えない。
*   **作業内容** :
    *   `js/io/DocumentFileIO.js`に`async readImage(blob)`を足した（`createImageBitmap`でデコードし、幅・高さが0なら`close()`のうえreject、`{ image, width, height }`を返す。例外は捕捉しない）。JSDocに`createImageBitmap`を使う理由・SVGなどデコードできない形式はrejectになることを記載。先頭の責務定義とクラスのJSDocに画像（下絵）の読み取りを足した（責務定義は3行以内）。テストは足していない。
    *   `node --test`全件合格・`node tools/check-rules.js`が通ることを確認する。

### タスク3: 下絵の値と欄の規則（`UnderlayRules`新規）
*   **指示** :
    *   新規`js/edit/UnderlayRules.js`。import は`./PositionInputRules.js`（`POSITION_AXIS`・`buildPositionInputView`・`resolvePositionDelta`）と`./OpacityFieldRules.js`（`parseOpacityInput`）だけ。先頭の責務定義：下絵の位置・倍率・不透明度の値の決まり（初めの値・範囲・欄の受け付けと表示・画面の中心に置く位置・保存した記録の受理・描く大きさ）を、状態を持たない関数として提供する。DOM・操作モード・保存先を知らない（落とした・貼り付けたデータからの画像のファイルの選び方はDOMの決まりなので`core/UnderlayTransferRules`が持つ。ここには置かない）。先頭の責務定義の下のコメントに、位置・不透明度の受け付けを`PositionInputRules`・`OpacityFieldRules`に任せる理由（「位置の欄と同じ」「不透明度の欄に合わせる」を写さずに同じ関数で満たす）を書く。
    *   定数（export）：`UNDERLAY_DEFAULTS = Object.freeze({ scale: 100, opacity: 50 })`、`UNDERLAY_SCALE_RANGE = Object.freeze({ min: 1, max: 10000 })`。
    *   typedef：`UnderlayPlacement`（`x`・`y`・`scale`）、`Underlay`（`blob`・`image`・`imageWidth`・`imageHeight`・`x`・`y`・`scale`・`opacity`。`UnderlayController`が持つ形）、`UnderlayFieldView`（`x`・`y`・`scale`・`opacity`はどれも欄に入れる文字列、`disabled: boolean`。「`palette/OptionBarUnderlayGroup.js`と二重定義」と書く）、`UnderlayDrawSource`（`image`・`x`・`y`・`width`・`height`・`opacity`）。記録の typedef は`io/UnderlayStorage.js`の`UnderlayRecord`を正とし、ここでは書き写さず、`readUnderlayRecord`の引数・`toUnderlayRecord`の戻り値をJSDocの型参照`import('../io/UnderlayStorage.js').UnderlayRecord`で書く（型参照は実行時の import ではない。表に`js/edit/`→`js/io/`の`(型参照)`の行は無いので、フォルダの向き（`js/edit/ -> js/io/`の行）だけで照らされ、`出元だけ:`の列挙は当たらない（資料1章の表の凡例）。`node tools/check-rules.js`が通ることで確かめる）。`readUnderlayRecord`の引数は保存先から読んだ未検証の値なので、型参照の後に「（形は受理するまで保証されない）」と添える。
    *   関数（すべてexport・引数を書き換えない）：
        *   `computeCenteredPlacement(center, imageWidth, imageHeight)`：`center`の`x`・`y`と幅・高さが有限で、幅・高さが正なら`{ x: Math.round(center.x - imageWidth / 2), y: Math.round(center.y - imageHeight / 2), scale: UNDERLAY_DEFAULTS.scale }`、それ以外は`null`。JSDocに整数へ丸める理由（倍率100%で画像の1画素をワールド座標の整数に乗せる）。
        *   `isValidPlacement(placement)`：オブジェクトで、`x`・`y`が有限、`scale`が有限で`UNDERLAY_SCALE_RANGE`の範囲内なら`true`。
        *   `isValidOpacity(value)`：0以上100以下の整数なら`true`。
        *   `resolvePositionInput(axis, text, placement)`：`resolvePositionDelta(axis, text, { minX: placement.x, minY: placement.y })`が`null`なら`null`、そうでなければ`{ x: placement.x + dx, y: placement.y + dy, scale: placement.scale }`。`placement`が無効なら`null`。
        *   `resolveScaleInput(text, placement)`：`text`が文字列で前後の空白を除いて空でなく、`Number(text)`が有限なら`UNDERLAY_SCALE_RANGE`へ収める（丸めない）。今の`scale`と同じなら`null`。それ以外（受け付けない・`placement`が無効）も`null`。受け付けたら`{ x: placement.x, y: placement.y, scale: 収めた値 }`（左上を動かさない、とJSDocに書く）。
        *   `parseOpacityText(text)`：`parseOpacityInput(text)`を返す（0〜100の整数か`null`）。
        *   `readUnderlayRecord(record, canvasId)`：`record`がオブジェクトで、`record.canvasId === canvasId`、`record.blob`が`null`でないオブジェクト、`isValidPlacement(record)`、`isValidOpacity(record.opacity)`なら`{ blob, x, y, scale, opacity }`（新しいオブジェクト）、それ以外は`null`。
        *   `toUnderlayRecord(canvasId, underlay)`：`{ canvasId, blob: underlay.blob, x, y, scale, opacity }`。
        *   `buildUnderlayFieldView(underlay)`：`underlay`が`null`なら`{ x: '', y: '', scale: '', opacity: '', disabled: true }`。あれば、X・Yは`buildPositionInputView(underlay, { minX: underlay.x, minY: underlay.y })`の`x`・`y`（数字の形は位置の欄と同じ）、倍率は`String(Math.round(underlay.scale * 100) / 100)`（小数第2位まで・末尾の0なし）、不透明度は`String(underlay.opacity)`、`disabled: false`。
        *   `buildUnderlayDrawSource(underlay)`：`null`なら`null`。あれば`{ image, x, y, width: imageWidth * scale / 100, height: imageHeight * scale / 100, opacity }`。
        *   （`hasDraggedFiles`・`collectTransferFiles`・`pickFirstImageFile`はここに置かない。タスク7の`core/UnderlayTransferRules`）
    *   新規`test/edit/UnderlayRules.test.js`：上の各関数（中心に置く位置の丸め・不正な引数で`null`、範囲の境目（倍率1・10000・0.5→1・20000→10000）、同じ値で`null`、X・Yの受け付け（空・`'abc'`・`'Infinity'`で`null`、同じ値で`null`、`'12.5'`で`x`だけ変わる）、不透明度（`'50.4'`→50・`'-3'`→0・`'101'`→100・空で`null`）、記録の受理（識別子の不一致・`blob`が無い・範囲外・正しい記録）、欄の表示（`null`・`x: 10.04`→`'10.0'`・倍率`37.5`→`'37.5'`・`100`→`'100'`・`33.333`→`'33.33'`）、描く大きさ（幅200・倍率50→100）、`toUnderlayRecord`の形）。偽の`Blob`は`{ type: 'image/png' }`の素のオブジェクトでよい。
*   **作業内容** :
    *   `js/edit/UnderlayRules.js`を新規作成。import は`PositionInputRules`（`buildPositionInputView`・`resolvePositionDelta`）と`OpacityFieldRules`（`parseOpacityInput`）だけ（`POSITION_AXIS`は規則の中で使わないためimportしていない）。定数`UNDERLAY_DEFAULTS`・`UNDERLAY_SCALE_RANGE`、typedef 4つ、指示の関数10個を実装。記録の型は`import('../io/UnderlayStorage.js').UnderlayRecord`の型参照。
    *   `test/edit/UnderlayRules.test.js`を新規作成（指示の観点を網羅）。
    *   `node --test`は5697件全件合格、`node tools/check-rules.js`は違反0件（`edit/`内の規則→規則のimportと`edit/`→`io/`の型参照が通ることを確認）。

### タスク4: 下絵の状態の持ち主（`UnderlayController`新規）
*   **指示** :
    *   新規`js/edit/UnderlayController.js`。import は`./UnderlayRules.js`だけ。先頭の責務定義（3行以内）：開いているキャンバスの下絵の状態（どのキャンバスのものか・画像・位置・倍率・不透明度）の持ち主として、読み込み・合わせる・外す・キャンバスの切り替えでの読み直しと、ブラウザ内の保存先（注入）への読み書きの手順を担う。DOMに触れず、操作モードを知らない。
    *   コンストラクタ`constructor({ storage, decodeImage, getViewCenter, showUnderlay, reportNotice })`（`storage`は`open`・`getRecord`・`putRecord`・`deleteRecord`・`deleteRecordsExcept`を持つ`UnderlayStorage`。ほかの4つが関数でなければ`Error`）：
        *   `decodeImage(blob) => Promise<{image, width, height}>`（実体は`DocumentFileIO.readImage`）、`getViewCenter() => {x, y}`（今見ている画面の中心のワールド座標。実体は`main.js`の`getCanvasCenterWorld`）、`showUnderlay() => void`（表示を「表示」にする。実体は`displayState.setUnderlayVisible(true)`）、`reportNotice(kind) => void`（`'underlayReadFailed'`・`'underlaySaveFailed'`・`null`。実体は`canvasFileOperations.reportUnderlayNotice`）。
    *   非公開の状態：`#canvasId`（`string|null`。初めは`null`）、`#underlay`（`Underlay|null`）、`#knownCanvasIds`（`Set<string>|null`。起動時の掃除の前は`null`）、`#canvasToken`（数。切り替えのたびに+1）、`#stateVersion`（数。利用者の操作で下絵を置き換える・外すたびに+1）、`#loadSeq`（数。利用者の読み込みの通し番号）、`#listeners`。
    *   公開メソッド：
        *   `handleCanvasLibraryChange(state)`：`state`が無い、または`state.loading`なら何もしない。`ids = state.canvases.map((c) => c.id)`。`#knownCanvasIds === null`なら（起動時の復元の完了の最初の通知）`#knownCanvasIds = new Set(ids)`とし、`state.canManage === true`のときだけ`#runInBackground(() => storage.deleteRecordsExcept(ids))`。そうでなければ`#knownCanvasIds`にあって`ids`に無い識別子ごとに`#runInBackground(() => storage.deleteRecord(id))`し、`#knownCanvasIds = new Set(ids)`。最後に`state.openCanvasId !== #canvasId`なら`#switchTo(state.openCanvasId)`。JSDocに：呼ぶのは`main.js`の`canvasLibrary.onChange`、一覧から識別子が消えるのは削除の成功（と新規作成・開く（ファイル）の中止で新しい要約を除くとき。記録は無い）だけであること、`'unavailable'`では起動時の掃除をしない理由、`CanvasLibrary`を変えずに差で行う理由。
        *   `async loadImage(blob)`：`#canvasId === null`なら`false`。`reportNotice(null)`。`token = #canvasToken`・`seq = ++#loadSeq`。`decoded = await decodeImage(blob)`（例外なら、`token === #canvasToken && seq === #loadSeq`のときだけ`console.warn`＋`reportNotice('underlayReadFailed')`。`false`）。`token !== #canvasToken || seq !== #loadSeq`なら`false`（古い読み込みは捨てる）。`placement = computeCenteredPlacement(getViewCenter(), decoded.width, decoded.height)`が`null`なら読めなかったのと同じ扱い。`#underlay = { blob, image: decoded.image, imageWidth: decoded.width, imageHeight: decoded.height, x, y, scale, opacity: UNDERLAY_DEFAULTS.opacity }`・`#stateVersion++` → `showUnderlay()` → `#notifyChange()` → `#persist()` → `true`。rejectしない。
        *   `setPlacement(placement)`：位置・倍率を変える唯一の口（JSDocに「欄の`setPosition`・`setScale`もキャンバスの上のドラッグもここを通す」）。`#underlay`が無い、または`isValidPlacement(placement)`が偽なら`false`。`x`・`y`・`scale`がすべて今と同じなら`false`。変えて`#notifyChange()`・`#persist()`・`true`。
        *   `setPosition(axis, text)`：`#underlay`が無ければ`false`。`resolvePositionInput(axis, text, #underlay)`が`null`なら`false`、そうでなければ`setPlacement(結果)`。
        *   `setScale(text)`：同じく`resolveScaleInput`→`setPlacement`。
        *   `setOpacity(text)`：`#underlay`が無い、`parseOpacityText(text)`が`null`、今と同じなら`false`。変えて`#notifyChange()`・`#persist()`・`true`。
        *   `remove()`：`#underlay`が無ければ`false`。`id = #canvasId`・`#underlay = null`・`#stateVersion++`・`#notifyChange()`・`#write(() => storage.deleteRecord(id))`・`true`。確かめない・取り消しできないとJSDocに書く。
        *   `hasUnderlay()`・`getFieldView()`（`buildUnderlayFieldView(#underlay)`）・`getDrawSource()`（`buildUnderlayDrawSource(#underlay)`）・`onChange(listener)`（関数以外は無視）。
    *   非公開メソッド：
        *   `#switchTo(canvasId)`：`#canvasId = canvasId`・`#canvasToken++`・`#underlay = null`・`#notifyChange()`。`canvasId !== null`なら`void #loadStored(canvasId, #canvasToken, #stateVersion)`。
        *   `async #loadStored(canvasId, token, version)`：`await storage.open()`・`record = await storage.getRecord(canvasId)`（例外は`console.warn`して終わる）→ 古ければ（`token !== #canvasToken || version !== #stateVersion`）終わる → `record === null`なら終わる → `stored = readUnderlayRecord(record, canvasId)`が`null`なら`console.warn`して終わる（記録は消さない）→ `decoded = await decodeImage(stored.blob)`（例外は`console.warn`して終わる）→ 古ければ終わる → `#underlay = {...}`・`#notifyChange()`（保存はしない。表示は変えない）。
        *   `#persist()`：`#underlay`と`#canvasId`から`toUnderlayRecord`を作り`#write(() => storage.putRecord(record))`（記録は呼んだ時点で同期的に作る）。
        *   `async #write(operate)`：`try { await storage.open(); await operate(); } catch (error) { console.warn(...); reportNotice('underlaySaveFailed'); }`。rejectしない。
        *   `async #runInBackground(operate)`：`#write`と同じだが失敗は`console.warn`だけ（起動時の掃除・キャンバスの削除に伴う削除）。
        *   `#notifyChange()`：リスナーを順に呼ぶ。
    *   クラスのJSDocに：持ち主であること（描画・オプションバー・メニューは照会だけ）、1か所の口、取り違えの印（`#canvasToken`・`#stateVersion`・`#loadSeq`の意味と、それぞれの読み込みが当てる条件）、保存の順序（どの書き込みも`await storage.open()`の後に同期的に`storage`の口を呼ぶので、`UnderlayStorage`の生成順の保証により呼んだ順に反映される）、消し方（起動時の掃除・削除の差）、失敗の扱い（書き込みは`console.warn`＋通知、読み出しと掃除は`console.warn`だけ）、取り消し/やり直し・自動保存・作業データに触れないこと、依存の制約（importは`UnderlayRules`だけ、`storage`・デコード・画面の中心・表示・通知は注入、DOMに触れない、操作モードを知らない、`window`へ公開しない）。
    *   新規`test/edit/UnderlayController.test.js`（偽の`storage`は呼び出しを記録し、`getRecord`の戻り値・失敗を差し替えられる素のオブジェクト。`decodeImage`は`{ image: {}, width, height }`を返す・rejectする偽物。非同期の完了は`await`で待つ）：
        *   `loadImage`：開いているキャンバスが無いと`false`で何もしない／中心`{x: 100, y: 50}`・画像200×100で`x: 0`・`y: 0`・倍率100・不透明度50、`showUnderlay`が1回、通知、`putRecord`の記録の形、`reportNotice(null)`が先に呼ばれる／デコード失敗で今の下絵が残り`reportNotice('underlayReadFailed')`／読み込み中に別のキャンバスへ切り替わると捨てる／2つ重なると後に始めた方だけが残る。
        *   `handleCanvasLibraryChange`：`loading`の間は何もしない／最初の通知で`canManage: true`なら`deleteRecordsExcept(一覧)`が1回、`false`なら呼ばない／2回目以降は呼ばない／一覧から消えた識別子に`deleteRecord`／開いているキャンバスが変わると下絵が消えて保存された記録を読み直す／読み直しの途中で利用者が読み込んだら古い記録を当てない／記録が壊れている・読み出し失敗・デコード失敗は下絵なし（`console.warn`は抑止して回数を確かめる）。
        *   `setPosition`・`setScale`・`setOpacity`・`setPlacement`：受け付けた値で変わり`putRecord`、受け付けない・同じ値・下絵なしで`false`、倍率で左上が動かない。
        *   `remove`：下絵が消え`deleteRecord`、下絵なしで`false`。
        *   保存の失敗（`putRecord`・`open`がreject）で`reportNotice('underlaySaveFailed')`。
        *   取り消し/やり直しの口を持たない（コンストラクタに履歴を渡さない形で動く）こと自体はテストしなくてよい。
*   **作業内容** :
    *   `js/edit/UnderlayController.js`を新規作成（importは`UnderlayRules`だけ）。指示どおりのコンストラクタ・公開メソッド（`handleCanvasLibraryChange`・`loadImage`・`setPlacement`・`setPosition`・`setScale`・`setOpacity`・`remove`・`hasUnderlay`・`getFieldView`・`getDrawSource`・`onChange`）・非公開メソッド（`#switchTo`・`#loadStored`・`#persist`・`#write`・`#runInBackground`・`#notifyChange`）を実装。持ち主・1か所の口・取り違えの印・保存の順序・消し方・失敗の扱い・依存の制約はクラスのJSDocに記載。
    *   `test/edit/UnderlayController.test.js`を新規作成（偽の保存先・偽のデコード。指示の観点を網羅）。
    *   `node --test`は5715件全件合格、`node tools/check-rules.js`は違反0件。
    *   前タスクの監査の指摘に従い、タスク3の作業内容の「関数11個」を「10個」に直した。

### タスク5: 下絵の通知の2種類（`CanvasFileOperations.reportUnderlayNotice`・`CanvasPalette`の文言）
*   **指示** :
    *   `js/edit/CanvasFileOperations.js`：
        *   typedef`FileNotice`の`kind`に`'underlayReadFailed'|'underlaySaveFailed'`を足す（`fileName`は`null`、`skippedCount`は0と書く）。
        *   公開メソッド`reportUnderlayNotice(kind)`：`kind`が`'underlayReadFailed'`・`'underlaySaveFailed'`なら`#notice = { kind, fileName: null, skippedCount: 0 }`として`#notifyChange()`。`null`なら、`#notice`が`null`でないときだけ`null`にして`#notifyChange()`。それ以外の値は何もしない。JSDoc：呼ぶのは下絵の状態の持ち主（`main.js`が注入）、下絵の読み込みの受け付けで`null`（「次のファイル操作の開始時に消す」に合わせる）、解除条件はほかの通知と同じ（次のファイル操作の開始時・キャンバスの切り替えの成功時）、`busy`には触れない。
        *   クラスのJSDocの「■ 通知の持ち方と解除条件」に下絵の2種類が同じ欄に出ることを1行足す。先頭の責務定義は変えなくてよい（「fileNoticeの合成・変更通知の提供」に含まれる）。
    *   `js/palette/CanvasPalette.js`：`FILE_NOTICE_MESSAGES`に`underlayReadFailed: () => '画像を読み込めませんでした。'`・`underlaySaveFailed: () => '下絵をブラウザに保存できませんでした。'`を足す。typedef`FileNotice`の`kind`を`CanvasFileOperations`とそろえる。ほかは変えない（入力欄はタスク12）。
    *   テスト：`test/edit/CanvasFileOperations.test.js`に`reportUnderlayNotice`（2種類で`getState().fileNotice`が入り通知1回、`null`で消える・もともと`null`なら通知しない、未知の値で何もしない、キャンバスの切り替えで消える）。`test/palette/CanvasPalette.test.js`に2種類の文言の表示を足す（既存の文言のテストの形にならう）。
*   **作業内容** :
    *   `CanvasFileOperations`：typedef`FileNotice`の`kind`に2種類を足し、`reportUnderlayNotice(kind)`を追加（2種類は`#notice`に入れて変更通知、`null`は通知があるときだけ消して変更通知、ほかは何もしない。`busy`に触れない）。クラスのJSDocの「■ 通知の持ち方と解除条件」に1行足した。
    *   `CanvasPalette`：`FILE_NOTICE_MESSAGES`に2つの文言を足し、typedef`FileNotice`の`kind`をそろえた。
    *   テスト：`CanvasFileOperations.test.js`に`reportUnderlayNotice`の4件（偽のキャンバス一覧を切り替えられる専用の小さな準備関数を同ファイル末尾に追加）、`CanvasPalette.test.js`に文言の1件。
    *   `node --test`は5720件全件合格、`node tools/check-rules.js`は違反0件。

### タスク6: 「下絵」の操作モード・ツール・オプションバーのまとまりの値
*   **指示** :
    *   `js/core/InputModes.js`：`OperationMode`に`UNDERLAY: 'underlay'`を末尾に足す。JSDocに「UNDERLAY: 下絵のモード（キャンバスの上の左ボタンの押下・ドラッグで何もしない＝図形を選ばない・動かさない・描かない。`Space`＋ドラッグ・中ボタンのパン・ホイールのズームは働く。下絵の数値の欄はオプションバーに出る）」と、ツールパレットの「下絵」のボタンに対応することを足す。
    *   `js/core/ToolRules.js`：`TOOL_IDS`をグラデーションの次・`SHAPE_TYPES`の前に`OperationMode.UNDERLAY`を入れた並びにする。`resolveActiveTool`に`mode === OperationMode.UNDERLAY`なら`OperationMode.UNDERLAY`の分岐（グラデーションの次）。先頭の責務定義・`TOOL_IDS`と`resolveActiveTool`のJSDoc（並び・識別子の約束・図形種別に`'underlay'`を足さない）を直す。
    *   `js/core/OptionBarGroupRules.js`：`OPTION_BAR_GROUP_KEYS`の末尾に`'underlay'`、typedef`OptionBarGroupVisibility`に`underlay`（下絵）、`GROUPS_BY_TOOL`に`[OperationMode.UNDERLAY]: Object.freeze(['underlay'])`。JSDocの「ツールの識別子（…）」の列挙を直す。
    *   `js/core/InputTracker.js`：コードは変えない。JSDocの操作モードの型の列挙（`currentMode`の`@type`・`setMode`の`@param`・`getMode`の`@returns`）に`'underlay'`を足し、`handleMouseDown`のJSDocの(5b)を「頂点の選択・グラデーションのモードと選択モード以外（図形作成モード・下絵のモード等）なら何もしない」にする。
    *   `index.html`：左のツールバーの1つ目の`.tool-palette-group`の`#tool-gradient`の次に`<button type="button" id="tool-underlay" class="tool-btn icon-btn" title="下絵 (U)">🖼</button>`。（押しても`toolActions`に無いので何もしない。タスク14でつなぐ）
    *   テスト：`ToolRules.test.js`（並びの期待に`'underlay'`、`OperationMode.UNDERLAY`が6番目、下絵のモードは図形種別によらず`'underlay'`、全モード×全種別の網羅は今のテストのまま通ること）、`OptionBarGroupRules.test.js`（キーの並び・期待の表に`underlay`のツールは`['underlay']`、ほかのツールで`underlay`は出ない）、`InputModes.test.js`（`UNDERLAY`の値が`'underlay'`）。
*   **作業内容** :
    *   （実施内容）
    *   `InputModes`：`OperationMode.UNDERLAY: 'underlay'`を末尾に足し、JSDocに説明を足した。
    *   `ToolRules`：`TOOL_IDS`をグラデーションの次・`SHAPE_TYPES`の前に`OperationMode.UNDERLAY`を入れた並びにし、`resolveActiveTool`にUNDERLAYの分岐を足した。先頭の責務定義・JSDocを直した。
    *   `OptionBarGroupRules`：キーの末尾に`'underlay'`、typedef・`GROUPS_BY_TOOL`・JSDocを直した。
    *   `InputTracker`：JSDocのみ（操作モードの型の列挙3か所・(5b)）。コードは変えていない。
    *   `index.html`：`#tool-gradient`の次に`#tool-underlay`のボタン（押しても`toolActions`に無いので何も起きない）。
    *   テスト：`ToolRules`・`OptionBarGroupRules`・`InputModes`を更新。`node --test`は5723件全件合格、`node tools/check-rules.js`は違反0件。

### タスク7: `core/`の下絵の規則（`UnderlayToolRules`新規・`UnderlayTransferRules`新規）
*   **指示** :
    *   新規`js/core/UnderlayToolRules.js`。import は`./InputModes.js`（`OperationMode`）だけ（`FocusKeyYieldRules`は import しない）。先頭の責務定義：「下絵」ツール（操作モード）に依る規則（図形の貼り付けのキーの受け付け・ブラウザの貼り付けを下絵にするか・下絵の描く内容（ツール中だけ枠））を、状態を持たない関数として提供する。DOMに触れない（フォーカスが文字の入力欄にあるかは真偽値で受け取る）。置き場所の理由（`edit/`は操作モードを知らないため`core/`）をその下のコメントに書く。
    *   関数（export）：
        *   `acceptsShapePaste(mode)`：`mode !== OperationMode.UNDERLAY`。JSDocに：偽のとき`Ctrl`+`V`は受理せず（`false`）ブラウザの`paste`イベントを届かせ、`Ctrl`+`Shift`+`V`は何もせず受理する（`true`）こと（使い手は`main.js`の注入とメニューの規則）。
        *   `acceptsUnderlayPaste(mode, isTextInputFocused)`：`mode === OperationMode.UNDERLAY && isTextInputFocused === false`（真偽値でない値は受け付けない側に倒す）。JSDocに：`isTextInputFocused`はフォーカスしている要素が文字の入力欄か（`FocusKeyYieldRules.isTextInputElement(document.activeElement)`の結果。使い手の`wiring/UnderlayWiring`が呼んで渡す）、真なら入力欄への文字の貼り付けを妨げないため下絵にしないこと、要素を受け取らない理由（`isTextInputElement`はDOMの型（`instanceof`）を使い`node --test`で呼べないため、規則は真偽値だけで決める）。
        *   `resolveUnderlayDrawView(source, visible, mode)`：`source`が無い（`null`・`undefined`）か`visible !== true`なら`null`。そうでなければ`{ ...source, frame: mode === OperationMode.UNDERLAY }`（新しいオブジェクト）。typedef`UnderlayDrawView`（`image`・`x`・`y`・`width`・`height`・`opacity`・`frame`）を書き、「`CanvasManager.render`の`underlay`の形」と書く。
    *   新規`js/core/UnderlayTransferRules.js`（importなし）。先頭の責務定義：ドラッグ＆ドロップ・貼り付けで渡されたデータ（`DataTransfer`の形のオブジェクト）から、下絵にする画像のファイルを選ぶ規則を、状態を持たない関数として提供する。DOMの型（`instanceof`）を使わず、渡されたオブジェクトのプロパティ（`types`・`files`・`items`・`kind`・`getAsFile`・`type`）だけを見る。その下のコメントに置き場所の理由（`DataTransfer`・`File`の決まりを解釈するのでDOMを知らない`edit/`には置かない。使い手は`wiring/UnderlayWiring`）と、`instanceof`を使わない理由（`node --test`でプレーンなオブジェクトの偽物で確かめるため）を書く。
    *   関数（すべてexport・引数を書き換えない）：
        *   `hasDraggedFiles(transfer)`：`transfer`が`null`でないオブジェクトで、`transfer.types`が配列風（`length`が数）で、`Array.from(transfer.types)`に`'Files'`を含めば`true`。それ以外は`false`。JSDocに：`dragover`では`files`が空のため`types`で見る。
        *   `collectTransferFiles(transfer)`：`transfer`が`null`でないオブジェクトでなければ`[]`。`transfer.files`が配列風で1つ以上あれば`Array.from(transfer.files)`。無ければ`transfer.items`（配列風。無ければ空とみなす）のうち、`kind === 'file'`で`getAsFile`が関数のものについて`getAsFile()`を呼び、`null`でないオブジェクトの結果だけを集めた配列（貼り付けで`files`が空のブラウザに備える）。戻り値はいつも新しい配列。
        *   `pickFirstImageFile(files)`：配列（配列でなければ`null`）の先頭から、`null`でないオブジェクトで`type`が文字列かつ`'image/'`で始まる最初の要素。無ければ`null`。JSDocに：`image/*`の判定は`type`だけで行い、読めるかはデコード（`DocumentFileIO.readImage`）で決まる。
    *   新規`test/core/UnderlayToolRules.test.js`：`acceptsShapePaste`（全`OperationMode`で`UNDERLAY`だけ偽）、`acceptsUnderlayPaste`（下絵のモードで`false`なら真・`true`なら偽・`undefined`・`null`・`0`・`'false'`なら偽、ほかのモードは`false`でも偽）、`resolveUnderlayDrawView`（`null`・非表示で`null`、表示で下絵のモードなら`frame: true`・ほかのモードは`false`、元の`source`を書き換えない）。DOMの要素・`globalThis`は使わない。
    *   新規`test/core/UnderlayTransferRules.test.js`（偽物はすべてプレーンなオブジェクト。DOMの型・`instanceof`・`globalThis`への代入を使わない）：`hasDraggedFiles`（`{ types: ['Files'] }`で真、`{ types: ['text/plain'] }`・`{}`・`null`・`undefined`で偽、配列風の`{ types: { 0: 'Files', length: 1 } }`で真）、`collectTransferFiles`（`files`に2つあればその2つ（新しい配列で元を書き換えない）、`files`が空で`items`に`{ kind: 'file', getAsFile: () => ({ type: 'image/png' }) }`と`{ kind: 'string', getAsFile: … }`があればファイルの1つだけ、`getAsFile()`が`null`のものは除く、`files`・`items`がどちらも無い・`null`で`[]`）、`pickFirstImageFile`（先頭が`{ type: 'text/plain' }`で2番目が`{ type: 'image/png' }`なら2番目、画像なしで`null`、`type`が空・文字列でない要素は飛ばす、配列でないと`null`）。
*   **作業内容** :
    *   `js/core/UnderlayToolRules.js`（新規）：`acceptsShapePaste`・`acceptsUnderlayPaste`・`resolveUnderlayDrawView`と typedef`UnderlayDrawView`。import は`InputModes`だけ。
    *   `js/core/UnderlayTransferRules.js`（新規・importなし）：`hasDraggedFiles`・`collectTransferFiles`・`pickFirstImageFile`（`instanceof`を使わず、プロパティだけを見る）。
    *   テスト：`test/core/UnderlayToolRules.test.js`・`test/core/UnderlayTransferRules.test.js`（プレーンなオブジェクトの偽物のみ）。
    *   4ファイルとも先頭のコメントに「責務:」を入れた（`check-rules`の header 検査のため）。
    *   `node --test`は5733件全件合格、`node tools/check-rules.js`は違反0件。

### タスク8: 下絵と枠の描画（`CanvasManager`。枠の色は引数）
*   **指示** :
    *   `js/core/CanvasManager.js`（importは今のまま）：
        *   定数を足す：`UNDERLAY_FRAME_LINE_WIDTH = 1`（画面上のpx。`÷ view.scale`して画面上一定）だけ。**枠の色の定数は足さない**（色は`render`の引数`underlayFrameColor`で受け取る。正本は`index.html`の配色の定義の`--color-underlay-frame`で、`main.js`が起動時に読んで渡す。タスク11）。`COLOR_SCHEMES`のJSDocの「この組に含めず、白黒どちらの組でも同じ固定色で描く」の列挙には足さず、その次に「下絵の枠の色はこの組にも固定色にも含めず、`render`の引数`underlayFrameColor`で受け取る（正本は`index.html`の配色の定義の`--color-underlay-frame`。`main.js`が読んで渡す）」の1文を足す。
        *   `render`の分割代入に`underlay = null`・`underlayFrameColor = ''`を足す。手順：「2. 描画変換の設定」の直後・「3. 背景グリッド」の前に「2-2. 下絵」として`if (underlay) { this.#drawUnderlayImage(underlay); }`。「4. 描く単位ごとの描画」の後・「5. 頂点のハンドル」の前に「4-2. 下絵の枠」として`if (underlay && underlay.frame && typeof underlayFrameColor === 'string' && underlayFrameColor !== '') { this.#drawUnderlayFrame(underlay, view.scale, underlayFrameColor); }`。
        *   `#drawUnderlayImage(underlay)`：`ctx.save()` → `ctx.globalAlpha = underlay.opacity / 100` → `ctx.drawImage(underlay.image, underlay.x, underlay.y, underlay.width, underlay.height)` → `ctx.restore()`。`imageSmoothingEnabled`には触れない（ブラウザの既定のなめらかな補間）。
        *   `#drawUnderlayFrame(underlay, viewScale, strokeColor)`：`ctx.save()` → `strokeStyle = strokeColor`・`lineWidth = UNDERLAY_FRAME_LINE_WIDTH / viewScale`・`setLineDash([])` → `strokeRect(x, y, width, height)` → `ctx.restore()`。
        *   `render`のJSDoc：描画順に「背景の塗り → 下絵（`underlay`があれば。不透明度を掛けて画像を描く。アウトライン表示・背景の黒でもそのまま描く）→ 背景グリッド …」と「(1)描く単位の後 → 下絵の枠（`underlay.frame`が真で`underlayFrameColor`が空でないとき）→ (2)頂点のハンドル」を足し、`@param {{image: CanvasImageSource, x: number, y: number, width: number, height: number, opacity: number, frame: boolean}|null} [state.underlay]`（ワールド座標の左上・描く幅と高さ・不透明度の%（0〜100）・枠を描くか。値は引数で受け取り、下絵の状態を持たない。省略時・`null`は描かない）と`@param {string} [state.underlayFrameColor]`（下絵の枠の線の色。CSSの色の文字列。呼び出し側が配色の定義から読んで渡す。省略時・空文字は枠を描かない）を足す。先頭の責務定義（3行以内）の描画の列挙に「下絵の画像と枠」を足し、3行目の「配色は引数で選ばれた配色の組（モジュール定数）から」に「（下絵の枠の色は引数の色の値）」を添える（3行以内のまま）。
    *   テスト：置かない（`CanvasManager`は資料3章のとおりテストを置かない）。`main.js`はまだ`underlay`・`underlayFrameColor`を渡さないので見た目は変わらない。
*   **作業内容** :
    *   `js/core/CanvasManager.js`：定数`UNDERLAY_FRAME_LINE_WIDTH = 1`を足した（枠の色の定数は無し）。`render`の引数に`underlay = null`・`underlayFrameColor = ''`を足し、「2-2. 下絵」（背景の塗り・描画変換の後、グリッドの前）と「4-2. 下絵の枠」（描く単位の後、頂点のハンドルの前。`frame`が真で色が空でない文字列のときだけ）を足した。非公開メソッド`#drawUnderlayImage`・`#drawUnderlayFrame`（倍率が正の有限値でなければ描かない）を足した。
    *   JSDoc：`render`の描画順・`@param`2つ、`COLOR_SCHEMES`のJSDocに枠の色は引数で受け取る旨の1文、先頭の責務定義（3行以内のまま）を直した。
    *   `node --test`は5733件全件合格、`node tools/check-rules.js`は違反0件。`main.js`はまだ`underlay`を渡さないので見た目は変わらない。

### タスク9: 表示の状態に下絵の表示を足す（`DisplayState`）
*   **指示** :
    *   `js/core/DisplayState.js`：`#underlayVisible = true`、スナップショットに`underlayVisible`（typedefに「下絵を表示しているか」）、`setUnderlayVisible(value)`（真偽値でなければ警告して何もしない・同じ値なら通知しない。ほかの`set…`と同じ形）、`toggleUnderlay()`（通知1回）。先頭の責務定義・クラスのJSDocの列挙に「下絵の表示」を足す（3行以内のまま）。クラスのJSDocに「下絵の表示は、新しく下絵を読み込んだとき・『下絵』ツールを選んだときに`setUnderlayVisible(true)`で表示にされる（呼ぶのは`main.js`と下絵の状態の持ち主への注入）」を足す。ページを開いたときは表示（`true`）で、保存しない（ほかの表示の状態と同じ）。
    *   テスト：`test/core/DisplayState.test.js`（初期値の`deepEqual`に`underlayVisible: true`、`SETTERS`に`{ setter: 'setUnderlayVisible', toggle: 'toggleUnderlay', key: 'underlayVisible', initial: true }`）。
    *   ほかのファイルは変えない（使い手はタスク10・11・14）。スナップショットに`underlayVisible`が増えることで既存のテスト（スナップショットを`deepEqual`で比べるものなど）が落ちる場合は、`DisplayState.test.js`以外は直さずに作業を止めて報告する（このタスクの対象ファイルは2つだけ）。
*   **作業内容** :
    *   `js/core/DisplayState.js`：`#underlayVisible = true`、スナップショット・typedefに`underlayVisible`、`setUnderlayVisible`（真偽値以外は警告して無視・同値は通知しない）、`toggleUnderlay`を足した。先頭の責務定義（3行以内のまま）・クラスのJSDocに下絵の表示と`setUnderlayVisible(true)`で表示にされる旨を足した。
    *   `test/core/DisplayState.test.js`：初期値の`deepEqual`に`underlayVisible: true`、`SETTERS`に下絵の1行（コメントの「4つ」を「5つ」に）。
    *   `node --test`は5737件全件合格、`node tools/check-rules.js`は違反0件。ほかのテストは落ちなかった。

### タスク10: 下絵の表示の切り替えの配線
*   **指示** :
    *   `js/core/DisplayState.js`はタスク9で足した`underlayVisible`・`setUnderlayVisible`・`toggleUnderlay`を使い、ここでは変えない。
    *   `js/palette/ViewToggleGroup.js`：`TOGGLE_BUTTONS`の末尾に`{ key: 'underlayVisible', id: '#view-underlay-toggle', action: 'onToggleUnderlay' }`、typedef`ViewToggleView`に`underlayVisible`、`ViewToggleGroupActions`に`onToggleUnderlay`（「下絵の表示」ボタンの`click`）。先頭の責務定義とJSDocの「3つ」を「4つ」に直す。
    *   `js/wiring/DisplayWiring.js`：`ViewToggleGroup`の生成に`onToggleUnderlay: () => this.#displayState.toggleUnderlay()`。コメント・JSDocの「▢◐▦」「キー（Z・X・C）」「3つのボタン」を「▢◐▦▣」「キー（Z・X・C・B）」「4つのボタン」に直す。
    *   `js/core/KeyboardShortcuts.js`：`SHORTCUT_BINDINGS`の表示の切り替えの3行の次に`{ codes: ['KeyB'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, action: 'toggleUnderlay' }`（コメント「表示の切り替え」の列挙に下絵を足す）。typedef`ShortcutActions`に`toggleUnderlay`（下絵の表示を切り替える。表示の状態を切り替えるだけで常に`true`）。`SHORTCUT_BINDINGS`のJSDocにKeyBの説明（B単体＝下絵の表示の切り替え。Ctrl+Bは一致しない）を足す。
    *   `js/core/MenuItemRules.js`：`view`の`grid`の次に`item('underlay', '下絵', 'B', 'toggleUnderlay', undefined, { checkable: true })`。`enabledById.underlay: true`・`checkedById.underlay: display.underlayVisible === true`。typedef`MenuItemFacts`の`display`に`underlayVisible`（`displayState.getState()`の5つ）、`resolveMenuItemStates`のJSDocの「常に押せる」の列挙に「下絵」を足す。
    *   `js/main.js`：`shortcutActions`の`toggleGrid`の次に`toggleUnderlay: () => { displayState.toggleUnderlay(); return true; }`（コメントは今の表示の切り替えと同じ形）。`resizeAndRenderViews`のJSDocの「`Z`・`X`・`C`」に`B`を足す。ほかは変えない（描く下絵はまだ無い）。
    *   `index.html`：ステータスバーの`#view-grid-toggle`の次に`<button type="button" id="view-underlay-toggle" class="tool-btn icon-btn" title="下絵の表示 (B)">▣</button>`（押し込みの初期状態は書かない。`DisplayWiring.syncAll`が付ける）。
    *   テスト：`MenuItemRules.test.js`（`EXPECTED_LAYOUT`の`view`に`['underlay', '下絵']`、項目数35→36、checkableの列挙に`underlay`、`createFacts`の`display`に`underlayVisible`、✓の値のテスト）。キーの突き合わせのテストは`B`で`toggleUnderlay`が呼ばれることを今の仕組みで確かめる。`KeyboardShortcuts`の既存テストが落ちたら直す（必須のアクション名の列挙など）。
*   **作業内容** :
    *   `ViewToggleGroup`：`TOGGLE_BUTTONS`に`underlayVisible`・`#view-underlay-toggle`・`onToggleUnderlay`、typedef・責務定義・JSDocの「3つ」を「4つ」に。`DisplayWiring`：`onToggleUnderlay`を注入、コメント・JSDocを▢◐▦▣・Z・X・C・B・4つに直した。
    *   `KeyboardShortcuts`：`KeyB`→`toggleUnderlay`（ctrl偽・Shift禁止・リピートなし）、`ShortcutActions`・表のJSDoc・コメントを更新。`MenuItemRules`：「表示」に`underlay`「下絵」（B・✓。常に押せる）、`display`のtypedefを5つに、JSDoc更新。`main.js`：`shortcutActions.toggleUnderlay`、`resizeAndRenderViews`のJSDocに`B`。`index.html`：`#view-underlay-toggle`（▣）。
    *   テスト：`MenuItemRules.test.js`（レイアウト・項目数36・checkable5・✓・`createFacts`の`underlayVisible`・keyLabelの突き合わせ件数26→27）。`KeyboardShortcuts`の既存テストは変更不要。
    *   `node --test`は5737件全件合格、`node tools/check-rules.js`は違反0件。

### タスク11: つなぐ所その1（`main.js`・`UnderlayWiring`新規・枠の色の配色の定義）
*   **指示** :
    *   新規`js/wiring/UnderlayWiring.js`。import は`../core/UnderlayToolRules.js`（`acceptsUnderlayPaste`）・`../core/UnderlayTransferRules.js`（`hasDraggedFiles`・`collectTransferFiles`・`pickFirstImageFile`）・`../core/FocusKeyYieldRules.js`（`isTextInputElement`）だけ（`edit/`は import しない）。先頭の責務定義：キャンバスへの画像ファイルのドラッグ＆ドロップと、ブラウザの貼り付け（`paste`イベント）を下絵の読み込みへつなぐ配線（購読の登録と、規則の結果を注入の関数へ渡す）。判定・計算の規則は持たない。
        *   クラス`UnderlayWiring`、`constructor({ canvas, getMode, loadImage })`（`getMode`・`loadImage`が関数でなければ`Error`、`canvas`が無ければ`console.warn`して購読しない）。
        *   `canvas`の`dragover`：`hasDraggedFiles(event.dataTransfer)`が偽なら何もしない。真なら`event.preventDefault()`・`event.dataTransfer.dropEffect = 'copy'`。
        *   `canvas`の`drop`：`hasDraggedFiles`が偽なら何もしない。真なら必ず`event.preventDefault()`（画像でないファイルでもブラウザがファイルを開いて画面が切り替わらないように）し、`pickFirstImageFile(collectTransferFiles(event.dataTransfer))`があれば`void loadImage(file)`。
        *   `document`の`paste`：`acceptsUnderlayPaste(getMode(), isTextInputElement(document.activeElement))`が偽なら何もしない（入力欄への文字の貼り付けを妨げない。フォーカスの要素の判定はここで呼び、規則には真偽値だけを渡す）。真なら`pickFirstImageFile(collectTransferFiles(event.clipboardData))`が無ければ何もしない（通知も出さない）。あれば`event.preventDefault()`・`void loadImage(file)`。
        *   クラスのJSDocに：どのツールでもドロップは働くこと、貼り付けは「下絵」ツール中だけ（`Ctrl`+`V`は`KeyboardShortcuts`が受理しないので`paste`イベントが届く。`Ctrl`+`Shift`+`V`は受理されて届かない）、公開メソッドは無い（インスタンスを保持しなくてよい）、判定は`core/`の規則（`UnderlayTransferRules`・`UnderlayToolRules`・`FocusKeyYieldRules`）が持ち、ここは結果を渡すだけ。
    *   `js/core/FocusKeyYieldRules.js`：先頭の責務定義の「InputTracker・KeyboardShortcuts・AltKeyGuardが共有する判定」を「InputTracker・KeyboardShortcuts・AltKeyGuard・UnderlayWiringが共有する判定」に直す（3行以内のまま）。関数は変えない。
    *   `index.html`（配色の定義）：
        *   配色の定義の`:root`の`--color-ruler-label`の行の次に`--color-underlay-frame: var(--color-accent); /* 下絵の枠（「下絵」ツール中に下絵の外周に描く線。main.jsが読む） */`を足す（同じ値を1回だけ書く決まりのため、強調の青の名前を指す）。
        *   配色の定義の直前のコメント：「・index.htmlのCSSの色と、定規の目盛り・数字・カーソル位置の印の色は」を「・index.htmlのCSSの色と、定規の目盛り・数字・カーソル位置の印の色と、下絵の枠の色は」に直す。「・定規の3色（…）はjs/main.jsが起動時に1回読んでcore/RulerRendererへ渡す（…）。」の次に「・下絵の枠の色（--color-underlay-frame）はjs/main.jsが起動時に1回読んで、描画のたびにcore/CanvasManagerのrenderへ引数で渡す（名前を変えるときはmain.jsも直す。読み直さない）。」を足す。「キャンバスの中の色（core/CanvasManager）とスプライトの絵（asset/sprite/）は対象外。」を「キャンバスの中の色（core/CanvasManager。下絵の枠の色は除き、上のとおりここに置く）とスプライトの絵（asset/sprite/）は対象外。」に直す。ほかは変えない。
    *   `js/main.js`：
        *   import：`UnderlayStorage`（`./io/UnderlayStorage.js`）・`UnderlayController`（`./edit/UnderlayController.js`）・`UnderlayWiring`（`./wiring/UnderlayWiring.js`）・`resolveUnderlayDrawView`（`./core/UnderlayToolRules.js`）。
        *   枠の色：「// 2. View」のブロックの`rulerRenderer`の生成の次に`const underlayFrameColor = rootStyle.getPropertyValue('--color-underlay-frame').trim();`（コメント：下絵の枠の色。定規の色と同じく、index.htmlの配色の定義（:rootの--color-underlay-frame）から起動時に1回だけ読み、`renderCurrentState`が`canvasManager.render`へ渡す。`CanvasManager`は色を持たない）。`rootStyle`は定規の色で既にある変数を使う。
        *   生成（`renderCurrentState`の最初の呼び出しより前に置く必要がある。`model.onChange(renderCurrentState)`の登録より前の、「// 3.4. TransformInputSettings」のブロックの直後に「// 3.4.1. 下絵」のブロックとして置く）：
            `const underlayController = new UnderlayController({ storage: new UnderlayStorage(), decodeImage: (blob) => underlayImageReader.readImage(blob), getViewCenter: () => getCanvasCenterWorld(), showUnderlay: () => displayState.setUnderlayVisible(true), reportNotice: (kind) => canvasFileOperations.reportUnderlayNotice(kind) });`
            直前に`const underlayImageReader = new DocumentFileIO();`（状態を持たないので、ファイル操作に渡すものとは別のインスタンスでよい）。コメントに：下絵の状態の持ち主であること、`renderCurrentState`が照会するためこの位置で生成すること、`canvasFileOperations`は後で宣言されるが`reportNotice`が呼ばれるのは利用者の操作の後だけであること、`getCanvasCenterWorld`は関数宣言（巻き上げ）であること。
        *   `getCanvasCenterWorld()`：`resetViewToCenter`の次に関数宣言で置く。`return viewTransform.screenToWorld(canvas.clientWidth / 2, canvas.clientHeight / 2);`。JSDocに：今見ている画面（キャンバスの領域）の中心のワールド座標、キャンバス要素の大きさを使う計算をここに集める（`resetViewToCenter`・`zoomAtCanvasCenter`と同じ）、使い手は下絵の置く位置（`underlayController`への注入）だけ。`resetViewToCenter`のJSDocの「この関数（とzoomAtCanvasCenter）に集める」を「この関数・zoomAtCanvasCenter・getCanvasCenterWorldに集める」に直す。
        *   `renderCurrentState`：`canvasManager.render`の引数に`underlay: resolveUnderlayDrawView(underlayController.getDrawSource(), display.underlayVisible, inputTracker.getMode())`と`underlayFrameColor`（上の定数）を足す。JSDocに：枠の色は配色の定義から起動時に読んだ定数を渡すこと、下絵は`underlayController.getDrawSource()`（描く位置・大きさは`UnderlayRules`が求める）を、表示の状態・今の操作モードと一緒に`resolveUnderlayDrawView`へ渡したもの（非表示なら`null`、「下絵」ツール中だけ枠）で、判定・計算は書かないこと、再描画の経路に`underlayController.onChange`が加わること（「4経路」→「5経路」）。
        *   登録：`displayState.onChange(renderCurrentState);`の次に`underlayController.onChange(renderCurrentState);`（コメント：下絵の読み込み・合わせる・外す・キャンバスの切り替えで同じ経路で再描画する）。
        *   「// 7.6.」の`canvasLibrary`の生成の後（`model.onCollapsedChange`の登録の次あたり）に`canvasLibrary.onChange(() => underlayController.handleCanvasLibraryChange(canvasLibrary.getState()));`（コメント：開いているキャンバスの切り替えで下絵を読み直し、削除・起動時に一覧に無いキャンバスの下絵を消す。判定は`UnderlayController`）。
        *   「// 7.6.」のブロックの最後（`beforeunload`の登録の後）に「// 7.6.1. 下絵の読み込み（ドラッグ＆ドロップ・貼り付け）配線」として`new UnderlayWiring({ canvas, getMode: () => inputTracker.getMode(), loadImage: (blob) => underlayController.loadImage(blob) });`（インスタンスは保持しない。`AltKeyGuard`と同じ）。
        *   ほかは変えない（メニュー・ツール・オプションバーはタスク12〜15）。
    *   テスト：置かない（`main.js`・`wiring/`。`FocusKeyYieldRules`・`index.html`はコメント・配色の1行だけ）。手で確かめる所を作業内容に書く：画像をキャンバスに落とすと中心に等倍・半透明で出る、テキストのファイルでは何も起きず画面も切り替わらない、ページの再読み込みで戻る、キャンバスを切り替えると替わる、`B`・▣で表示/非表示。（枠は「下絵」ツールがつながるタスク14の後に確かめる）
*   **作業内容** :
    *   指示どおり実施。`js/wiring/UnderlayWiring.js`新規（ドロップ・`paste`の購読）、`js/main.js`（import・枠の色の定数・「// 3.4.1.」で`UnderlayController`生成・`getCanvasCenterWorld`・`renderCurrentState`に`underlay`/`underlayFrameColor`・`underlayController.onChange`登録・`canvasLibrary.onChange`から`handleCanvasLibraryChange`・「// 7.6.1.」で`UnderlayWiring`生成）、`index.html`（`--color-underlay-frame`と配色の定義のコメント3か所）、`FocusKeyYieldRules`の先頭の使い手に`UnderlayWiring`。
    *   `node --test`全件合格・`node tools/check-rules.js`合格・`node --check js/main.js`通過。
    *   手で確かめる所：画像をキャンバスに落とすと中心に等倍・半透明で出る／テキストのファイルでは何も起きず画面も切り替わらない／ページの再読み込みで戻る／キャンバスを切り替えると替わる／`B`・▣で表示/非表示。枠はタスク14の後に確かめる。

### タスク12: つなぐ所その2（「ファイル」メニューの2項目・ファイル選択の小窓）
*   **指示** :
    *   `js/core/MenuItemRules.js`：`file`の`exportPng`の後に`SEPARATOR`、`item('loadUnderlay', '下絵を読み込む', null, null, undefined, { command: 'loadUnderlay', title: '画像（PNG・JPEGなど）を下絵として、図形の後ろに表示します' })`、`item('removeUnderlay', '下絵を外す', null, null, undefined, { command: 'removeUnderlay', title: '開いているキャンバスの下絵を消します（取り消せません）' })`。`enabledById.loadUnderlay: listEnabled`・`removeUnderlay: facts.hasUnderlay === true`。typedef`MenuItemFacts`に`hasUnderlay`（開いているキャンバスに下絵があるか）。`MENU_DEFINITIONS`のJSDocの「ボタンを持たずメニューの項目だけで行う」の列挙に「下絵を読み込む・下絵を外す」を足す。`resolveMenuItemStates`のJSDocに「下絵を読み込むはインポートと同じ（読み込み中・処理中でない）、下絵を外すは下絵があるとき」を足す。
    *   `js/wiring/MenuBarWiring.js`：typedef`MenuBarWiringOptions`に`hasUnderlay: () => boolean`、コンストラクタの関数の検査に`hasUnderlay`を足す（エラーの文言も）、`#collectFacts`に`hasUnderlay: hasUnderlay()`。
    *   `js/palette/CanvasPalette.js`：
        *   非表示の`input type="file"`の3つ目`#canvas-underlay-file-input`を`#underlayFileInput`として解決し（欠けたら今の警告に名前を足して配線しない）、`#bindFileInput(underlayFileInput, (file) => this.#actions.onUnderlayFile(file))`。
        *   `CanvasPaletteActions`に`onUnderlayFile`（「下絵を読み込む」（メニューの項目）で画像が選ばれたとき。`file`は不透明に渡す）を足し、コンストラクタの関数の検査とエラーの文言に足す。
        *   公開メソッド`openUnderlayPicker()`（`openFilePicker`と同じ形）。
        *   先頭の責務定義の「新規作成・出力（JS）・出力（PNG）・開く・インポートのボタンは持たず」に「下絵を読み込む」を足す（3行以内のまま）。クラスのJSDocの「■ 操作」の`input`の説明に3つ目を足す（どの項目から開いた小窓かを覚える状態を持たないため分ける、の理由はそのまま当てはまる）。
    *   `index.html`：`#canvas-import-file-input`の次に`<input type="file" id="canvas-underlay-file-input" accept="image/*" hidden>`。直前のコメントに「下絵の入力欄は画像だけを選ぶ」を足す。
    *   `js/main.js`：`canvasPalette`の生成に`onUnderlayFile: (file) => underlayController.loadImage(file)`、`menuBarWiring`の生成に`hasUnderlay: () => underlayController.hasUnderlay()`、`commands`に`loadUnderlay: () => canvasPalette.openUnderlayPicker()`・`removeUnderlay: () => underlayController.remove()`。
    *   テスト：`MenuItemRules.test.js`（`EXPECTED_LAYOUT`の`file`に区切りと2項目、項目数36→38、`command`の列挙に`loadUnderlay`・`removeUnderlay`、`title`を持つ項目の列挙に2つ、`loadUnderlay`は`loading`・`busy`の8通りで`isListLocked`が偽のときだけ押せる（`canManage`によらない）、`removeUnderlay`は`hasUnderlay`のときだけ）。`CanvasPalette.test.js`（偽のルートに`#canvas-underlay-file-input`を足す、`onUnderlayFile`が欠けると`Error`、要素が欠けると配線しない、`openUnderlayPicker`で`click`、`change`で`onUnderlayFile`が呼ばれ`value`が空になる）。
*   **作業内容** :
    *   指示どおり実施。`MenuItemRules`（「ファイル」に区切り・「下絵を読み込む」「下絵を外す」・`hasUnderlay`・JSDoc）、`MenuBarWiring`（`hasUnderlay`の注入・検査・`#collectFacts`）、`CanvasPalette`（`#canvas-underlay-file-input`・`onUnderlayFile`・`openUnderlayPicker()`・責務定義とJSDoc）、`index.html`（非表示の入力欄とコメント）、`main.js`（`onUnderlayFile`・`hasUnderlay`・`commands`の2つ）。
    *   追記の依頼：`CanvasPalette.js`のtypedef`FileNotice`の`fileName`の説明を`CanvasFileOperations`側に合わせて「出力の失敗・下絵の通知は`null`」に直した。
    *   テスト：`MenuItemRules.test.js`（配置・38項目・command12個・title6個・`loadUnderlay`の8通り・`removeUnderlay`）、`CanvasPalette.test.js`（要素・`onUnderlayFile`欠け・要素欠けで配線しない・`openUnderlayPicker`・`change`）。
    *   `node --test`全件合格（5743）・`node tools/check-rules.js`合格・`node --check js/main.js`通過。
    *   手で確かめる所：「ファイル」メニューの「下絵を読み込む」で画像の選択小窓が開き、選ぶと下絵になる（キャンセルでは何も起きない）、下絵が無いときは「下絵を外す」が押せず、あれば押して消える、読み込み中・処理中は「下絵を読み込む」が押せない。

### タスク13: オプションバーの下絵のまとまりの部品（`OptionBarUnderlayGroup`新規）
*   **指示** :
    *   新規`js/palette/OptionBarUnderlayGroup.js`（importなし）。先頭の責務定義：ツールバーのオプションバーの「下絵」のまとまり（`#option-underlay-group`）の表示と、X・Y・倍率・不透明度の数値の欄と［外す］の操作のコールバックへの通知を担う。下絵の状態・判定には関与しない。DOM操作専任。まとまりの出す・隠す（`hidden`）も担う。
    *   typedef`UnderlayFieldView`（`x`・`y`・`scale`・`opacity`の文字列・`disabled`。「`edit/UnderlayRules.js`と二重定義」と書く）、`OptionBarUnderlayGroupActions`：`onPositionChange(axis, text) => boolean`・`onScaleChange(text) => boolean`・`onOpacityChange(text) => boolean`（戻り値が`false`なら最後に表示した内容で書き戻す）・`onRemove() => *`。軸の値`'x'`・`'y'`は`OptionBarPositionGroup`と同じ二重定義（コメントに書く）。
    *   要素：`#option-underlay-x`・`#option-underlay-y`・`#option-underlay-scale`・`#option-underlay-opacity`・`#option-underlay-remove`。1つでも欠ければ`console.warn`して配線しない（以後の`render`・`setVisible`は何もしない）。コールバックが関数でなければ`Error`。
    *   振る舞いは`OptionBarPositionGroup`にならう：4つの欄の`change`で各コールバック（`false`ならその欄を書き戻す）、`blur`で書き戻す、`input`は購読しない、`render(view)`は`disabled`を5つすべてに当て、フォーカス中の欄の値は書き換えない、`#lastView`を持つ、`setVisible(visible)`（隠すときにまとまりの中にフォーカスがあれば先に`blur()`）。［外す］の`click`では押したボタンを`blur()`してから`onRemove()`（`Enter`での押し直しを防ぎ、キーをキャンバスへ返す）。
    *   クラスのJSDocに：表示の規則・操作の通知（`change`のみで確定。取り消しの記録は増えない＝下絵は履歴に入らない）・キーとの関係（数値の欄は`isTextInputElement`が真で、ショートカットに取られない）・保存しない・出す・隠す。
    *   テスト：置かない（既存のオプションバーの部品と同じく、DOMの部品はテストを置かない）。まだどこからも生成しない。
*   **作業内容** :
    *   指示どおり実施。`js/palette/OptionBarUnderlayGroup.js`新規（importなし。責務定義・typedef`UnderlayFieldView`・`OptionBarUnderlayGroupActions`・軸の二重定義・要素5つの解決（欠ければ`console.warn`して配線しない）・4つの欄の`change`/`blur`・［外す］の`click`（`blur()`してから`onRemove()`）・`render`・`setVisible`・クラスのJSDoc）。まだどこからも生成しない。テストは置かない。
    *   `node --test`全件合格（5743）・`node tools/check-rules.js`合格・`node --check`通過。
    *   実装上の判断：4つの欄の`change`/`blur`は1つのループにまとめ、書き戻しは`view[key]`で行う（`OptionBarPositionGroup`の軸ごとの分岐の代わり）。

### タスク14: 「下絵」ツールをつなぐ
*   **指示** :
    *   `js/core/KeyboardShortcuts.js`：`SHORTCUT_BINDINGS`のスポイト（`KeyI`の`startEyedropper`）の次に`{ codes: ['KeyU'], ctrl: false, shift: ShiftRule.FORBIDDEN, repeatable: false, action: 'startUnderlayTool' }`（コメント：「下絵」ツールを選ぶ。キーリピートでは実行しない）。typedef`ShortcutActions`に`startUnderlayTool`（「下絵」ツールを選び、下絵を表示にする。左のツールバーの「下絵」のボタンと同一経路。常に`true`）。`SHORTCUT_BINDINGS`のJSDocにKeyU（U単体のみ。Ctrl+Uは一致しない）を足す。
    *   `js/main.js`：
        *   import：`OptionBarUnderlayGroup`（`./palette/OptionBarUnderlayGroup.js`）。
        *   `startEyedropper`の次に関数宣言`startUnderlayTool()`：`selectModeTool(OperationMode.UNDERLAY); displayState.setUnderlayVisible(true);`。JSDoc：左のツールバーの「下絵」のボタンとキー`U`の同一経路、ツールを選んだら表示にする（決まりはここ1か所）、判定は持たない。
        *   `toolActions`に`[OperationMode.UNDERLAY]: () => startUnderlayTool()`（グラデーションの次）。`toolActions`のJSDocの経路の説明に足す。
        *   `shortcutActions`の`startEyedropper`の次に`startUnderlayTool: () => { startUnderlayTool(); return true; }`。
        *   「// 7.17.」のブロックの後・「// 7.17.1.」の前に「// 7.17.0. オプションバー（下絵のまとまり）配線」のブロック：表示は`OptionBarUnderlayGroup`（palette/）、状態と手順は`underlayController`（edit/）、判定は`UnderlayRules`（edit/）が持ち、ここは生成・注入・同期のみ。
            `const optionBarUnderlayGroup = new OptionBarUnderlayGroup(document.getElementById('option-underlay-group'), { onPositionChange: (axis, text) => underlayController.setPosition(axis, text), onScaleChange: (text) => underlayController.setScale(text), onOpacityChange: (text) => underlayController.setOpacity(text), onRemove: () => { underlayController.remove(); } });`
            `function syncOptionBarUnderlayGroup() { optionBarUnderlayGroup.render(underlayController.getFieldView()); }`（JSDocは他の`sync*`と同じ形。`underlayController.onChange`のコールバックとして登録し、起動時にも1回呼ぶ）
            `underlayController.onChange(syncOptionBarUnderlayGroup);`
        *   `syncOptionBarGroupVisibility`に`optionBarUnderlayGroup.setVisible(visibility.underlay);`を足し、JSDocの「上の7つのまとまり」を「8つ」に直す。
        *   起動時の同期の並び（`syncOptionBarTransformGroup();`の次）に`syncOptionBarUnderlayGroup();`（コメント：下絵のまとまりも同様に実値で1回同期する）。
        *   JSDocの操作モードの型の列挙（`applyMode`・`selectModeTool`の`@param`）に`'underlay'`を足す。`applyMode`のJSDocの呼び出し元の列挙に「下絵」のボタンとキー`U`（`startUnderlayTool`経由）を足す。
    *   `index.html`：
        *   2行目の`#option-split-group`の次に：
            `<div id="option-underlay-group" class="toolbar-group">` `<span class="option-unit">X:</span><input type="number" id="option-underlay-x" step="any" title="下絵の左上のX座標">` `<span class="option-unit">Y:</span><input type="number" id="option-underlay-y" step="any" title="下絵の左上のY座標">` `<span class="option-unit">倍率:</span><input type="number" id="option-underlay-scale" min="1" max="10000" step="any" title="下絵の倍率（1〜10000%。左上を動かさずに大きさを変える）"><span class="option-unit">%</span>` `<span class="option-unit">不透明度:</span><input type="number" id="option-underlay-opacity" min="0" max="100" step="1" title="下絵の不透明度（0〜100%）"><span class="option-unit">%</span>` `<button type="button" id="option-underlay-remove" class="tool-btn" title="下絵を外す（確かめずに消します。取り消せません）" disabled>外す</button>` `</div>`（`value`は書かない。押せない状態で始まるボタンの`disabled`は今の例外どおり）。
        *   オプションバーの説明のコメント2か所（「オプションバーのまとまり（スタイルから分割まで…）」「オプションバー（スタイルから分割までのまとまり）」）を「スタイルから下絵まで」に直す。
        *   CSSの欄の幅のセレクタ（`#option-stroke-width, #option-position-x, …, #option-angle`）に`#option-underlay-x`・`#option-underlay-y`・`#option-underlay-scale`・`#option-underlay-opacity`を足し、直前のコメントに「下絵の欄」を足す。
        *   「ツールバーの各行の幅の見積もり」のコメントに「下絵＝16＋下絵約454（X:約15px＋欄56px＋Y:約15px＋欄56px＋倍率:約36px＋欄56px＋%約12px＋不透明度:約60px＋欄56px＋%約12px＋［外す］約40px＋gap4px×10）＝約470px」を足す（見積もりは正本でない旨は今のまま）。
    *   テスト：`KeyboardShortcuts`の既存テストが落ちたら直す。新しいテストは不要（`main.js`・`index.html`）。手で確かめる所を作業内容に書く：ボタン・`U`で「下絵」ツールになり押し込みが付き、オプションバーに下絵のまとまりだけが出る、下絵の外周に枠、欄で動く・大きくなる・薄くなる、下絵なしで欄・［外す］が押せない、キャンバスをクリック・ドラッグしても図形が選ばれない・動かない・描かれない、`Space`＋ドラッグでパン、ほかのツールに替えると枠とまとまりが消える。
*   **作業内容** :
    *   指示どおり実施。`KeyboardShortcuts`に`KeyU`→`startUnderlayTool`（対応表・`ShortcutActions`・JSDoc）。`main.js`に`startUnderlayTool()`・`toolActions`の下絵・`shortcutActions.startUnderlayTool`・「7.17.0.」の`OptionBarUnderlayGroup`の生成と`syncOptionBarUnderlayGroup`（`underlayController.onChange`に登録・起動時に1回）・`syncOptionBarGroupVisibility`の`visibility.underlay`・JSDoc（モードの型・`applyMode`の呼び出し元・「8つ」）。`index.html`に`#option-underlay-group`・コメント2か所・欄の幅のセレクタ・幅の見積もり。
    *   `node --test`全件合格（5743）・`node tools/check-rules.js`合格・`node --check`通過。既存テストの修正は不要。
    *   手で確かめる所：ボタン・`U`で「下絵」ツールになり押し込みが付き、オプションバーに下絵のまとまりだけが出る／下絵の外周に枠／欄で動く・大きくなる・薄くなる／下絵なしで欄・［外す］が押せない／キャンバスをクリック・ドラッグしても図形が選ばれない・動かない・描かれない／`Space`＋ドラッグでパン／ほかのツールに替えると枠とまとまりが消える。

### タスク15: 「下絵」ツール中の貼り付けの振り分け
*   **指示** :
    *   `js/main.js`：import に`acceptsShapePaste`（`./core/UnderlayToolRules.js`。タスク11の import の行に足す）。`shortcutActions`の`paste`を`() => (acceptsShapePaste(inputTracker.getMode()) ? performPaste(() => clipboardController.paste()) : false)`、`pasteInPlace`を`() => (acceptsShapePaste(inputTracker.getMode()) ? performPaste(() => clipboardController.pasteInPlace()) : true)`にする。コメント：「下絵」ツール中は図形を貼らない。`Ctrl`+`V`は`false`（`preventDefault`しない）でブラウザの`paste`イベントを届かせ、画像があれば`UnderlayWiring`が下絵にする。`Ctrl`+`Shift`+`V`は`true`（何もせず、書式なし貼り付けの`paste`イベントも起こさない）。判定は`UnderlayToolRules`。`performPaste`は変えない。
    *   `js/core/KeyboardShortcuts.js`：typedef`ShortcutActions`の`paste`・`pasteInPlace`のJSDocに上の振る舞い（「下絵」ツール中の戻り値と理由）を足す。対応表・`#handleKeyDown`は変えない。
    *   `js/core/MenuItemRules.js`：import に`acceptsShapePaste`（`./UnderlayToolRules.js`）。typedef`MenuItemFacts`に`mode`（今の操作モード。`inputTracker.getMode()`）。`pasteEnabled`を`facts.isClipboardEmpty === false && acceptsShapePaste(facts.mode)`にする。先頭の責務定義の「importは`ItemListRules`の`isListLocked`だけ」を「importは`ItemListRules`の`isListLocked`と`UnderlayToolRules`の`acceptsShapePaste`だけ」に直す（3行以内のまま）。`resolveMenuItemStates`のJSDocに「貼り付け・同じ位置に貼り付けは『下絵』ツール中は押せない」を足す。
    *   `js/wiring/MenuBarWiring.js`：`#collectFacts`に`mode: inputTracker.getMode()`。typedef`MenuBarWiringOptions`の`inputTracker`の説明に`getMode()`の照会を足す。
    *   テスト：`MenuItemRules.test.js`（`mode: 'underlay'`ではクリップボードが空でなくても`paste`・`pasteInPlace`が押せない、ほかのモード・`mode`なしは今どおり）。
    *   手で確かめる所を作業内容に書く：ブラウザで画像をコピーし「下絵」ツール中に`Ctrl`+`V`で下絵になる、文字だけのクリップボードでは何も起きない、`Ctrl`+`Shift`+`V`では下絵にならない、選択ツールの`Ctrl`+`V`は今どおり（図形のクリップボードが空なら何も起きない）、「下絵」ツール中は「編集」メニューの「貼り付け」「同じ位置に貼り付け」が押せない、入力欄にフォーカスがあるときの`Ctrl`+`V`は欄への文字の貼り付けになる。
*   **作業内容** :
    *   指示どおり実施。`main.js`：import に`acceptsShapePaste`（既存の`UnderlayToolRules`の import の行へ）、`shortcutActions.paste`は「下絵」ツール中`false`、`pasteInPlace`は`true`（コメント付き）。`KeyboardShortcuts`の`ShortcutActions`の`paste`・`pasteInPlace`のJSDocに戻り値と理由を追記（対応表・`#handleKeyDown`は不変）。`MenuItemRules`：`acceptsShapePaste`の import・`MenuItemFacts.mode`・`pasteEnabled`・先頭の責務定義（3行以内）・`resolveMenuItemStates`のJSDoc。`MenuBarWiring`：`#collectFacts`に`mode: inputTracker.getMode()`・`inputTracker`の説明。`MenuItemRules.test.js`に`mode: 'underlay'`で2項目が押せない／`select`・`mode`なしは押せるテストを追加。
    *   `node --test`全件合格（5744）・`node tools/check-rules.js`合格・`node --check`通過。
    *   手で確かめる所：ブラウザで画像をコピーし「下絵」ツール中に`Ctrl`+`V`で下絵になる／文字だけのクリップボードでは何も起きない／`Ctrl`+`Shift`+`V`では下絵にならない／選択ツールの`Ctrl`+`V`は今どおり（図形のクリップボードが空なら何も起きない）／「下絵」ツール中は「編集」メニューの「貼り付け」「同じ位置に貼り付け」が押せない／入力欄にフォーカスがあるときの`Ctrl`+`V`は欄への文字の貼り付けになる。
    *   `performPaste`は変えていない。`MenuItemRules`は`mode`が無い（`undefined`）ときも`acceptsShapePaste`が真になるため、従来のテストの`facts`はそのまま通る。

### タスク16: 開発資料（`PROJECT_ARCHITECTURE.md`）へ『開発資料の更新予定』を反映する（固定タスク）
*   **指示** :
    *   2章「開発資料の更新予定」の各項と、各タスクで追記された項目を、資料冒頭の記載基準に従って反映する：1章の`io/`の文言、1章「表で照らせない向き」の`edit/`内の import の項（`UnderlayRules`→`PositionInputRules`・`OpacityFieldRules`）、2章「責務の持ち主」の下絵の状態の持ち主の行（足すかを記載基準で判断し、足すならこの1行）、2章の「キャンバス要素の大きさを使う計算」の行に`getCanvasCenterWorld`、3章「テストを置かないもの」に`js/io/UnderlayStorage.js`。Phaseの番号・経緯は書かない。`import-rules`の表は変えない。
    *   `node tools/check-rules.js`が通ることを確かめる。判断の結果を作業内容に書く。
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`に反映：1章`io/`の文言（キャンバスの記録と下絵の記録・画像のデコードを含む読み取り）、1章「表で照らせない向き」の`edit/`内の import の項（`UnderlayRules`→`PositionInputRules`・`OpacityFieldRules`）、2章「責務の持ち主」に下絵の状態の持ち主の1行（`setPlacement`を通すこと。位置・倍率の変更が散らばると壊れるため足す判断）、2章「キャンバス要素の大きさを使う計算」に`getCanvasCenterWorld`、3章「テストを置かないもの」に`js/io/UnderlayStorage.js`。Phase・経緯は書いていない。`import-rules`の表は変えていない。
    *   `node tools/check-rules.js`合格（違反0件）。
    *   `CanvasManager`の枠の色の配色の定義の件は資料に影響しない（コメントはソース側）ため反映していない。

## 5. 懸念事項・要確認ポイント
*   **関係する範囲の外で読んだもの**（REQの作業手順1）：
    *   `js/edit/PositionInputRules.js`・`js/edit/OpacityFieldRules.js`（全体）：位置・不透明度の欄の受け付けを写さずに使い回せるかを確かめるため（変えない）。
    *   `js/core/StatusReadoutRules.js`の`formatReadoutNumber`：欄の数字の形の正本を確かめるため（変えない）。
    *   `js/core/ViewTransform.js`の`screenToWorld`：画面の中心のワールド座標の求め方を確かめるため（変えない）。
    *   `js/edit/ColorRules.js`の先頭・`js/core/OpacityLayerRenderer.js`の`globalAlpha`の行：「アルファと不透明度の%の換算」の持ち主に下絵の`opacity / 100`が当たらないことを確かめるため（変えない）。
    *   `js/core/ItemListRules.js`の`resolveRowPressAction`・`js/core/CursorShapeRules.js`の`resolveCursorShape`：キャンバス移動のモードを名指しする所が新しいモードでどうなるかを確かめるため（変えない。次項）。
    *   `js/core/InputTracker.js`の`setMode`・`handleMouseMove`・`handleMouseDown`・`handleClick`（範囲内）と、`js/`全体の`OperationMode.PAN`・`'pan'`の検索：新しいモードで入力が図形に効かないこと・PANを名指しする所の確認。
    *   `_log/res/closed/261206_2321_RES_Phase16-03_Clipping.md`・`_log/res/closed/261204_1952_RES_Phase15-01_Color_Picker.md`：計画書の書き方と、`import-rules`の表を途中で変えられないため規則を`edit/`に置いた前例を確かめるため。
    *   `tools/check-rules.js`の型参照の照らし方（`(型参照)`の行の解釈と、許すかの判定のJSDoc）：`edit/UnderlayRules`から`io/UnderlayStorage`への型参照が、表の`js/edit/ -> js/io/`の行のフォルダの向きだけで照らされる（`出元だけ:`が当たらない）ことを確かめるため（変えない）。
    *   `js/main.js`の定規の色の読み取り（`rootStyle.getPropertyValue('--color-ruler-*')`）・`index.html`の配色の定義とその直前のコメント（範囲内）・`js/core/CanvasManager.js`の先頭と`COLOR_SCHEMES`のJSDoc（範囲内）：下絵の枠の色を配色の定義から渡す形を、定規の前例にそろえるため。
*   **キャンバス移動のモードと違う所（変えない判断）**：図形の一覧の行の押下は、キャンバス移動では選択ツールへ切り替えて選ぶ（`resolveRowPressAction`が`PAN`を名指し）が、「下絵」ツールでは何もしない（`NONE`）。カーソルはキャンバス移動の`grab`でなく`default`。REQは「図形への操作のキー・メニュー」をキャンバス移動と同じにするとしており、一覧の行・カーソルは範囲外（図形の一覧は「関係しない」）のため変えない。キャンバス移動と同じにしたいときは`ItemListRules.resolveRowPressAction`へ1行足す別の作業になる。
*   **「下絵を読み込む」の押せる条件**：REQの「「開く」と同じ（読み込み中・処理中でない）」の括弧の中に合わせ、インポートと同じ`isListLocked`だけで決める（`canManage`は見ない）。保存先が使えない（`'unavailable'`）ときも読み込めてそのセッションの間は表示・調整でき、書き込みの失敗の通知が出る。「開く」と完全に同じ（`'unavailable'`で押せない）にしたい場合は`isCanvasManageLocked`へ替える。
*   **置く位置の丸め**：画面の中心から求めた左上を整数へ丸める（倍率100%で画像の画素をワールド座標の整数に合わせ、なぞりやすくするため）。中心から最大0.5ずれる。
*   **倍率の扱い**：1〜10000%へ収める（範囲外の数は端の値として受け付ける。不透明度の欄の前例に合わせた）。小数は丸めずに持ち、欄には小数第2位まで出す。倍率を変えるときは左上を動かさない（X・Yの欄が左上を表すため）。中心を保ちたい要望があれば、その2のドラッグと合わせて検討する。
*   **その2への備え**：位置・倍率を変える口は`UnderlayController.setPlacement`の1つで、呼ぶたびに記録全体（画像を含む）を書く。キャンバスの上のドラッグで`mousemove`ごとに呼ぶと書き込みが多くなるため、その2では「途中は表示だけ、離したときに覚える」口を足す必要があるかもしれない（その2の計画で決める）。
*   **書き込みのたびに画像も書く**：欄を確定するたびに記録全体（`Blob`を含む）を`putRecord`する。大きな写真では書き込みに時間がかかる可能性があるが、位置と画像が食い違わないことを優先した。性能の改善だけを目的とした変更はしない。
*   **画像のデコード**：`createImageBitmap`を使うため、ブラウザによってはSVGなどが読めず「画像を読み込めませんでした。」になる。EXIFの向きは今のブラウザの既定（`imageOrientation: 'from-image'`）に従う。デコードした画像は置き換えのときに明示的に解放しない（ガベージコレクションに任せる）。`readImage`は`createImageBitmap`に依存するため自動テストを置かず、テストプレイで確かめる。
*   **`paste`イベントが届くこと**：「下絵」ツール中の`Ctrl`+`V`は`preventDefault`しないことで、フォーカスが文字の入力欄に無くてもブラウザが`document`へ`paste`イベントを送る前提（今の Chrome・Edge・Firefox）。クリップボードの画像は`clipboardData.files`、無ければ`items`の`getAsFile()`から取る。目視で確かめてほしい。
*   **読み込み中のドロップ**：起動時の読み込み中は覆い要素（`#canvas-loading-cover`）が`<canvas>`の上にあり、ドロップは覆い要素に届くため下絵にならず、ブラウザの既定の動作（ファイルを開く）が起きうる。読み込みはふつう短いため今回は扱わない。
*   **削除の途中の書き込み**：開いているキャンバスの削除の成功から切り替えの完了までの間に下絵を合わせると、消したキャンバスの識別子で記録が書かれうる。その記録は次の起動時の掃除で消える。
*   **途中のタスクの見え方**：T6〜T13の間は、ツールのボタンを押しても何もしない・`U`が効かない・オプションバーにまとまりが出ないなど、機能がそろわない時期がある（各タスクの終わりで起動時にエラーにならないことは保つ）。T11の後はドラッグ＆ドロップで下絵が出る（枠はT14の後）。
*   **枠の色**：REQ要件2「枠の色は配色の定義から」に合わせ、定規の色の前例どおり`index.html`の配色の定義に`--color-underlay-frame`を置き、`main.js`が起動時に1回読んで`CanvasManager.render`の引数で渡す（`CanvasManager`は色を定数にも状態にも持たない）。値は強調の青（`var(--color-accent)`）を指す。配色の定義のコメントの「キャンバスの中の色（core/CanvasManager）は対象外」には、下絵の枠の色だけを除く旨を足す。
*   **DOMの決まりの置き場**：`DataTransfer`・`File`の形を解釈する`hasDraggedFiles`・`collectTransferFiles`・`pickFirstImageFile`は、DOMを知らない`edit/`でなく`core/UnderlayTransferRules`に置く（`instanceof`を使わずプロパティだけを見るので、Nodeのテストはプレーンなオブジェクトで書ける）。フォーカスの要素の判定（`isTextInputElement`。`instanceof`を使う）は`wiring/UnderlayWiring`で呼び、規則`acceptsUnderlayPaste`には真偽値だけを渡す。
*   **目視で確かめてほしい所**：下絵が背景の塗りの上・グリッドの下に見えること、背景の黒・アウトライン表示でも描かれること、拡大・縮小での補間の見え方、枠の色（強調の青）が白黒どちらの背景でも見えること、オプションバーの1行に収まること（幅は見積もりで、実測ではない）。
*   **（T4）`UnderlayController`の実装上の判断**：`handleCanvasLibraryChange`は`state.canvases`が配列でないときも何もしない（指示の「stateが無い、またはloading」に加えた防御）。`openCanvasId`が文字列でなければ`null`として扱う。`loadImage`でデコードできても`computeCenteredPlacement`が`null`のとき（幅高さが不正）は読み込み失敗と同じ通知にした。依存の`storage`などは公開フィールド（`this.storage`など）として持つ（`CanvasFileOperations`と同じ作り）。欄のX・Yは位置の欄と同じ形（小数第1位まで。例`'30.0'`）で出る。`setPlacement`は`#stateVersion`を増やさない（置き換え・外すだけが印を増やす）ため、読み直しの途中で位置だけ合わせても、古い記録が当たる前に`#underlay`が無ければ何も合わせられないので問題ない。
*   **通しの監査の指摘の修正**：`PROJECT_ARCHITECTURE.md`の「責務の持ち主」の下絵の行から、JSDocと重複する括弧書きを消した。`js/main.js`の表示の状態の列挙3か所に「下絵の表示」を足した。`js/wiring/UnderlayWiring.js`のJSDocに、`canvas`が無いときは`paste`も購読しない旨を足した（いずれもコメント・資料の文言のみ）。
