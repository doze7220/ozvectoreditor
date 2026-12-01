# 行き先の表：`07_KeyboardShortcuts.md`
* 元の資料：`./_doc/arch/07_KeyboardShortcuts.md`
* 表が覆う行の範囲：1〜26行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`07-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 07-001 | 1「**KeyboardShortcuts」 | KeyboardShortcuts.js はキー→操作の対応表（`SHORTCUT_BINDINGS`）と `keydown` の受理判定のみを担う | 消す:ソース | `js/core/KeyboardShortcuts.js` 先頭の責務定義 |  |  |
| 07-002 | 1「判定順序と`preventDefault()`の規則は」 | 判定順序・キー識別と修飾キー・コールバックの契約は、それぞれ `#handleKeyDown`・`#findBinding`・`ShortcutActions` の JSDoc を正とする（ソースの引き方の約束） | 残す:3章 |  | PROJECT_ARCHITECTURE.md:9 |  |
| 07-003 | 2「**公開メソッド**：なし（」 | 公開メソッドはなく、コンストラクタのみ。`main.js` がインスタンスを保持しない | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts`（クラス定義はコード）・`js/main.js` `new KeyboardShortcuts(`（代入しない呼び方はコード） |  |  |
| 07-004 | 2「コンストラクタは`(actions, 」 | コンストラクタは `(actions, menuKeyGate)`。`menuKeyGate`（`MenuKeyGate`＝`{ isMenuOpen, closeMenu }`）は省略可で、省くと `isMenuOpen` は常に偽・`closeMenu` は何もしない。オブジェクトでない値・関数でない `isMenuOpen`・`closeMenu` は `Error` | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.constructor`・typedef `MenuKeyGate`（JSDoc） |  |  |
| 07-005 | 2「モジュールのexportはクラス」 | モジュールの export はクラス `KeyboardShortcuts` と関数 `findCancelableDragBinding` | 消す:ソース | `js/core/KeyboardShortcuts.js` export の並び（コード） |  |  |
| 07-006 | 2「。回転はPhase 10-02。」 | `findCancelableDragBinding` を足したPhase | 消す:経緯 |  |  |  |
| 07-007 | 3「新しいショートカットは対応表へ」 | 新しいショートカットは対応表へのエントリ追加（＋必要なら注入コールバックの追加）で対応する | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc） |  |  |
| 07-008 | 3「規則は必ず`ShiftRule`の値を」 | Shift規則は必ず `ShiftRule` の値を指定する（`ANY`・`REQUIRED` 以外の値は書き忘れも含めて `FORBIDDEN` として扱われる） | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#matchesShiftRule`（JSDoc） |  |  |
| 07-009 | 3「図形種別のエントリは`SHAPE_TY」 | 図形種別のエントリは `SHAPE_TYPES` の並びから生成する | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc） |  |  |
| 07-010 | 3「`Space`は対応表に含めない」 | `Space` は対応表に含めない | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc） |  |  |
| 07-011 | 3「ShiftRule.REQUIRED`の」 | `ShiftRule.REQUIRED` のエントリは `Ctrl`+`Shift`+`Z`・`Ctrl`+`Shift`+`V`・`Ctrl`+`Shift`+`G`・`Shift`+矢印キー・`Shift`+`H`・`Shift`+`V` だけ | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`・`ShiftRule`（JSDoc の REQUIRED の一覧） |  |  |
| 07-012 | 3「位置に貼り付け。Phase 07-04」 | 同じ位置に貼り付けを足したPhase | 消す:経緯 |  |  |  |
| 07-013 | 3「group`。Phase 11-04a」 | `ungroup` を足したPhase | 消す:経緯 |  |  |  |
| 07-014 | 3「微調整の4つ。Phase 08-03」 | 10px微調整の4つを足したPhase | 消す:経緯 |  |  |  |
| 07-015 | 3「の2つ。Phase 10-03。以前は」 | 反転の2つを足したPhase、以前は `Shift`+`V` 等も予約として一致しなかったが、反転に使うため予約でなくなった | 消す:経緯 |  |  |  |
| 07-016 | 3「予約している（一致しない）」 | `Ctrl`+`Shift`+`C`・`Ctrl`+`Shift`+`H` 等は一致しない | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc の REQUIRED の一覧・対応表の並びはコード） |  |  |
| 07-017 | 3「将来のShift併用操作のために」 | 将来のShift併用操作のために予約している（予定） | 消す:経緯 |  |  |  |
| 07-018 | 3「`J`（結合。`join`）は修飾」 | `J`（結合。`join`）は修飾キーなし・`Shift` 不可・キーリピートでは実行しない | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（KeyJ のエントリとコメントはコード） |  |  |
| 07-019 | 3「コールバックは結合した場合のみ」 | `join` のコールバックは結合した場合のみ `true` を返す | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`（typedef の `join`） |  |  |
| 07-020 | 3「`Ctrl`+`J`はブラウザの標準動作」 | `Ctrl`+`J` はブラウザの標準動作のまま（対応表にエントリが無く奪わない） | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（コード） |  |  |
| 07-021 | 3「`Shift`+`J`は`join`を」 | `Shift`+`J` は `join` を実行しない | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（コード） |  |  |
| 07-022 | 3「同じく将来のShift併用操作のために」 | `Shift`+`J` も将来のShift併用操作のために予約している（予定） | 消す:経緯 |  |  |  |
| 07-023 | 4「**重なり順のキー**：`Home`」 | `Home`（`bringToFront`）・`PageUp`（`bringForward`）・`PageDown`（`sendBackward`）・`End`（`sendToBack`）は修飾キーなし・`Shift` 不可。前へ・後ろへのみキーリピートで実行する | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（エントリとコメントはコード） |  |  |
| 07-024 | 4「コールバックは並びを変えた場合のみ」 | 重なり順のコールバックは並びを変えた場合のみ `true` を返す | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`（typedef の `bringToFront` など4つ） |  |  |
| 07-025 | 4「Phase 11-03でオプションバーの」 | オプションバーの重なり順の4ボタンをなくしたPhase、対応表・判定・注入は変えていない | 消す:経緯 |  |  |  |
| 07-026 | 4「重なり順を変える手段はこのキーと」 | 重なり順を変える手段はこのキーと一覧の行のドラッグ | 消す:ソース | `js/core/MenuItemRules.js` `bringToFront`・`sendToBack` のメニュー項目（コード。メニューからも変えられる） |  | 相違 |
| 07-027 | 4「actionを4つに分けたのは、」 | actionを4つに分けたのは、`core/` が `edit/` の操作の値（`ShapeOrderOperation`）を知らないため。`main.js` が `performShapeOrder` へつなぐ | 移す:JSDoc | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（重なり順のエントリのコメント） | 07_KeyboardShortcuts.md:14 |  |
| 07-028 | 5「切り替えのキー（Phase 07-03）」 | 表示の切り替えのキーを足したPhase | 消す:経緯 |  |  |  |
| 07-029 | 5「の4エントリを対応表の末尾に足した」 | 4エントリを対応表の末尾に足した | 消す:経緯 |  |  |  |
| 07-030 | 5「`Z`（`toggleOutline`）」 | `Z`（`toggleOutline`）・`X`（`toggleBackground`）・`C`（`toggleGrid`）・`Tab`（`toggleFloatWindows`）の4エントリが対応表の末尾にある | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（エントリはコード） |  |  |
| 07-031 | 5「アクション名は旧来のまま。Phase」 | アクション名は旧来のまま、Phase 13-01から意味が変わった（旧称・経緯） | 消す:経緯 |  |  |  |
| 07-032 | 5「左のツールバー・右のパネルの列・」 | `toggleFloatWindows` は左のツールバー・右のパネルの列・`?dev` のウィンドウをまとめて隠す/出す | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`（typedef の `toggleFloatWindows`） |  |  |
| 07-033 | 5「いずれも修飾キーなし（`ctrl:」 | 表示の切り替えの4エントリはいずれも修飾キーなし・`Shift` 不可・キーリピートでは実行しない | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（エントリとコメントはコード） |  |  |
| 07-034 | 5「コールバックは表示の状態を」 | コールバックは表示の状態を切り替えるだけで常に `true` を返す（`main.js` が `displayState` の `toggleOutline` 等を呼ぶ） | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`（typedef の `toggleOutline`・`toggleBackground`・`toggleGrid`・`toggleFloatWindows`） |  |  |
| 07-035 | 5「KeyZ`・`KeyX`・`KeyC`は」 | `KeyZ`・`KeyX`・`KeyC` は既存の `Ctrl`+`Z`・`Ctrl`+`X`・`Ctrl`+`C` と `ctrl` の値で排他的に区別される（`#findBinding` は `binding.ctrl === ctrlPressed` で照合） | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc）・`KeyboardShortcuts.#findBinding`（コード） |  |  |
| 07-036 | 5「`Tab`は、テキスト入力扱いの」 | `Tab` はテキスト入力扱いの欄・色の欄にフォーカスがあるときはブラウザのフォーカスの移動のまま、ボタン・フォーカスなしでは実行して `preventDefault()` する（ボタンからボタンへフォーカスを移せなくなる）。`Alt`+`Tab` は `#findBinding` が `null` | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc の `Tab` の項） |  |  |
| 07-037 | 5「`Shift`+`Tab`は`FORB」 | `Shift`+`Tab` は `FORBIDDEN` で一致せずブラウザのフォーカスの移動、`Ctrl`+`Tab` は `ctrl` が一致しない | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc の `Tab` の項） |  |  |
| 07-038 | 5「ドラッグ中は手順5で実行されず、」 | ドラッグ中は手順5で実行されず、`ctrl: false` の `Tab` は `preventDefault()` もされない | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（JSDoc） |  |  |
| 07-039 | 5「（Phase 13-01から、注入の」 | 注入の `isDragging` に右のパネルの列の境目のドラッグ中が加わったPhase | 消す:経緯 |  |  |  |
| 07-040 | 5「右のパネルの列の境目のドラッグ中＝」 | `isDragging` に右のパネルの列の境目のドラッグ中（`sidePanelWiring.isDragging()`）が含まれる | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`（typedef の `isDragging`）・`js/main.js` `shortcutActions`（コード） |  |  |
| 07-041 | 5「には含めないため、境目のドラッグ中は」 | 境目のドラッグ中は `isCancelableDrag` に含めないため `Esc` でも中断しない | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`（typedef の `isCancelableDrag`）・`js/main.js` `shortcutActions`（`isCancelableDrag` の式はコード） |  |  |
| 07-042 | 5「のコードは変えていない」 | `KeyboardShortcuts.js` のコードは変えていない | 消す:経緯 |  |  |  |
| 07-043 | 6「操作のキー（Phase 07-04）」 | 選択と移動の操作のキーを足したPhase | 消す:経緯 |  |  |  |
| 07-044 | 6「対応表の`duplicate`の直後に」 | `pasteInPlace`・`invertSelection` は `duplicate` の直後、`resetColors`・`startEyedropper` は末尾（`Tab` の後）にある | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（並びはコード） |  |  |
| 07-045 | 6「の4エントリを足した。」 | 4エントリを足した | 消す:経緯 |  |  |  |
| 07-046 | 6「いずれもキーリピートでは実行しない」 | `pasteInPlace`・`invertSelection`・`resetColors`・`startEyedropper` はいずれもキーリピートでは実行しない | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（エントリはコード） |  |  |
| 07-047 | 6「コールバックは常に`true`を返す」 | コールバックは常に `true` を返す（ブラウザ標準の動作を起こさないため。`main.js` が注入） | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`（typedef の `pasteInPlace`・`invertSelection`・`resetColors`・`startEyedropper`） |  |  |
| 07-048 | 7「`pasteInPlace`：`KeyV`」 | `pasteInPlace` は `KeyV`・`ctrl: true`・`ShiftRule.REQUIRED`。`KeyV` の他のエントリと `ctrl`・`shift` の組で排他的に区別される | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（エントリはコード・JSDoc の `KeyV` の4通り） |  |  |
| 07-049 | 8「`invertSelection`：」 | `invertSelection`（`KeyI`・`ctrl: true`）・`resetColors`（`KeyD`・`ctrl: false`）・`startEyedropper`（`KeyI`・`ctrl: false`）はいずれも `FORBIDDEN`。`Ctrl` 付きの対とは `ctrl` の値で区別される | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（エントリのコメントと JSDoc の `KeyI`・`KeyD` の項） |  |  |
| 07-050 | 9「手順4（色の欄）では`ctrl:」 | 手順4（色の欄）では `ctrl: false` の `D`・`I` は実行せず `preventDefault()` もしない。`Ctrl` 付きは実行する。手順2では全て働かない。手順5・6で実行しない `ctrl: true` のエントリは `preventDefault()` だけ行い、`ctrl: false` のエントリはしない | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（JSDoc の手順2・4・5・6と preventDefault の原則） |  |  |
| 07-051 | 10「`Alt`の単独押下でメニューへ」 | `Alt` の単独押下でメニューへフォーカスが移る動作の抑止は `core/AltKeyGuard` が行う | 消す:ソース | `js/core/AltKeyGuard.js` 先頭の責務定義 |  |  |
| 07-052 | 10「は`keyup`を購読しない」 | `KeyboardShortcuts` は `keyup` を購読しない | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts`（クラスの JSDoc） |  |  |
| 07-053 | 10「「`Alt`押下中は常に不一致」の規則」 | `Alt` 押下中は常に不一致 | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#findBinding`（JSDoc） |  |  |
| 07-054 | 10「常に不一致」の規則も変えない」 | `keyup` を購読しない・`Alt` 押下中は常に不一致の規則を変えない（過去との比較） | 消す:経緯 |  |  |  |
| 07-055 | 11「選択のキー（Phase 08-02a）」 | 頂点の選択のキーを足したPhase | 消す:経緯 |  |  |  |
| 07-056 | 11「{ codes: ['KeyA'],」 | `KeyA`・`ctrl: false`・`FORBIDDEN`・`setMode`・`OperationMode.VERTEX` のエントリが `KeyH` の次にある | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（エントリはコード） |  |  |
| 07-057 | 11「VERTEX }`を1エントリ足した」 | 1エントリ足した | 消す:経緯 |  |  |  |
| 07-058 | 11「新しいactionは足さず、既存の」 | 新しい action は足さず既存の `setMode` を使う、`ShortcutActions` の typedef は変えていない | 消す:経緯 |  |  |  |
| 07-059 | 11「`KeyA`は既存の`Ctrl`+`A`」 | `KeyA` は既存の `Ctrl`+`A`（`selectAll`・`ctrl: true`）と `ctrl` の値で排他的に分かれる | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc の `KeyA` の項） |  |  |
| 07-060 | 11「テキスト入力扱いの欄ではすべての」 | テキスト入力扱いの欄ではすべてのショートカットが働かず、色の欄（手順4）では `ctrl: false` の `A` も実行しない | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（JSDoc の手順2・4） |  |  |
| 07-061 | 11「ボタン`#tool-vertex`の」 | ボタン `#tool-vertex` の `title`（`頂点の選択 (A)`）と手動で同期する | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc の `index.html` の各ボタンの `title` 属性は手動で一致） |  |  |
| 07-062 | 12「微調整のキー（Phase 08-03。」 | 矢印キーでの微調整のキーを足したPhase | 消す:経緯 |  |  |  |
| 07-063 | 12「対応表の末尾（`startEye」 | 8エントリは対応表の末尾（`startEyedropper` の後）にある | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（並びはコード） |  |  |
| 07-064 | 12「に8エントリを足した」 | 8エントリを足した | 消す:経緯 |  |  |  |
| 07-065 | 12「の4方向ごとに、`Shift`なし」 | `ArrowLeft`・`ArrowRight`・`ArrowUp`・`ArrowDown` の4方向ごとに `Shift` なし（`FORBIDDEN`）が1px・`Shift` あり（`REQUIRED`）が10px。すべて `ctrl: false`・`repeatable: true`・`action: 'nudgeSelection'` で、移動量は凍結した `arg: { dx, dy }` | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`・`NUDGE_STEPS`・`NUDGE_DIRECTIONS`（JSDoc とエントリのコメント） | PROJECT_ARCHITECTURE.md:869 |  |
| 07-066 | 12「**動く量（1px・10px）と」 | 動く量（1px・10px）と4方向の符号の定義は `NUDGE_STEPS`・`NUDGE_DIRECTIONS` の1か所だけで、エントリは `flatMap` でそこから作る | 消す:ソース | `js/core/KeyboardShortcuts.js` `NUDGE_STEPS`・`NUDGE_DIRECTIONS`（JSDoc） | PROJECT_ARCHITECTURE.md:869 |  |
| 07-067 | 12「`Ctrl`（⌘）付きのエントリは作らず」 | `Ctrl`（⌘）付きのエントリは作らず、`Alt` 付きは `#findBinding` が常に不一致のため、`Ctrl`＋矢印・`Alt`＋矢印はブラウザ・OSの操作のまま通る | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（矢印キーのエントリのコメントと JSDoc） |  |  |
| 07-068 | 12「コールバックは動かしたときだけ」 | `nudgeSelection` のコールバックは動かしたときだけ `true`（動かす対象がなければ `false` で `preventDefault()` せずスクロール等を妨げない） | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`（typedef の `nudgeSelection`） |  |  |
| 07-069 | 12「`ctrl: false`のため手順4」 | `ctrl: false` のため手順4・手順2では動かず、手順5（ドラッグ中）でも動かない（`preventDefault()` もしない） | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（JSDoc） |  |  |
| 07-070 | 12「矢印キーの受理判定そのものは」 | 矢印キーの受理判定そのものは `node --test` で確かめられない（確認の状況の記録） | 消す:経緯 |  | 07_KeyboardShortcuts.md:15 |  |
| 07-071 | 13「のキー（Phase 11-04a。流れは」 | フォルダのキーを足したPhase | 消す:経緯 |  |  |  |
| 07-072 | 13「{ codes: ['KeyG'],」 | `KeyG`・`ctrl: true` で `group`（`FORBIDDEN`・`Ctrl`+`G`）と `ungroup`（`REQUIRED`・`Ctrl`+`Shift`+`G`）の2エントリが `invertSelection` の直後（表示の切り替えの前）にある。キーリピートでは実行しない | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（エントリとコメントはコード） |  |  |
| 07-073 | 13「に2エントリを足した：」 | 2エントリを足した | 消す:経緯 |  |  |  |
| 07-074 | 13「`KeyG`は今までの対応表に無く」 | `KeyG` は今までの対応表に無かった（過去との比較） | 消す:経緯 |  |  |  |
| 07-075 | 13「2エントリは`Shift`規則で排他的」 | 2エントリは `Shift` 規則で排他的（`G` 単体・`Shift`+`G` は一致しない） | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc の `KeyG` の項） |  |  |
| 07-076 | 13「group`・`ungroup`を足した」 | `ShortcutActions` に `group`・`ungroup` を足した | 消す:経緯 |  |  |  |
| 07-077 | 13「コンストラクタは対応表の全action名が」 | コンストラクタは対応表の全 action 名が関数でないと `Error` を投げる | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.constructor`（JSDoc） |  |  |
| 07-078 | 13「main.js`の注入と同じタスクで足した」 | `main.js` の注入と同じタスクで足した | 消す:経緯 |  |  |  |
| 07-079 | 13「の注入は`performGroupCom」 | `main.js` の注入は `performGroupCommand(run)`（キャンバスのドラッグ中は実行せず、実行後も結果によらず常に `true`）で、ブラウザの標準の動作（`Ctrl`+`G` のページ内検索等）を起こさない | 消す:ソース | `js/main.js` `performGroupCommand`（JSDoc）・`js/core/KeyboardShortcuts.js` `ShortcutActions`（typedef の `group`・`ungroup`） |  |  |
| 07-080 | 13「キーリピート・ドラッグ中は、」 | キーリピート・ドラッグ中は `ctrl: true` の既存の例外で、操作は実行せず `preventDefault()` だけされる | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（JSDoc の preventDefault の原則の例外） |  |  |
| 07-081 | 13「JSDocの列挙に`G`を足した」 | JSDoc の列挙に `G` を足した | 消す:経緯 |  |  |  |
| 07-082 | 13「判定の関数・手順は変えていない」 | 判定の関数・手順は変えていない | 消す:経緯 |  |  |  |
| 07-083 | 13「テスト：`test/core/Keybo」 | フォルダのキーのテストは `test/core/KeyboardShortcuts.group.test.js` | 消す:ソース | `test/core/KeyboardShortcuts.group.test.js` 先頭の責務定義 |  |  |
| 07-084 | 13「group.test.js`（8件）」 | テストの件数（8件）の記録 | 消す:経緯 |  |  |  |
| 07-085 | 14「反転のキー（Phase 10-03。」 | 反転のキーを足したPhase | 消す:経緯 |  |  |  |
| 07-086 | 14「に2エントリを足した：」 | 2エントリを足した | 消す:経緯 |  |  |  |
| 07-087 | 14「{ codes: ['KeyH'],」 | `KeyH`・`ctrl: false`・`REQUIRED` で `flipHorizontal`（横に反転）、`KeyV` で `flipVertical`（縦に反転）の2エントリが対応表の末尾（矢印キーの8エントリの後）にある | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（エントリとコメントはコード） |  |  |
| 07-088 | 14「既存のエントリ・`#handleKey」 | 既存のエントリ・`#handleKeyDown`・`#findBinding`・`findCancelableDragBinding` のコードは変えていない | 消す:経緯 |  |  |  |
| 07-089 | 14「だけを直した＝`KeyV`は」 | JSDoc の言い回しと対応表のコメントの修飾キー規則だけを直した | 消す:経緯 |  |  |  |
| 07-090 | 14「KeyV`は`V`・`Ctrl`+`V`」 | `KeyV` は `V`・`Ctrl`+`V`・`Ctrl`+`Shift`+`V`・`Shift`+`V` の4通り、`KeyH` は `H`・`Shift`+`H` の2通り | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc の `KeyV`・`KeyH` の項） |  |  |
| 07-091 | 14「`H`（`setMode`／`PAN`。」 | `H`・`V` とは `shift` の規則で、`Ctrl`+`V`・`Ctrl`+`Shift`+`V` とは `ctrl` の値で排他的に区別される | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（反転のエントリのコメント） |  |  |
| 07-092 | 14「Shift`+`H`は一致しない（」 | `Ctrl`+`Shift`+`H` は一致しない（ブラウザの操作のまま） | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc の `KeyH` の項） |  |  |
| 07-093 | 14「actionを2つに分けたのは、」 | action を2つに分けたのは、`core/` が `edit/` の `FLIP_AXIS` を知らないため（重なり順の4つの action と同じ理由。`main.js` が `performFlip` へつなぐ） | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（反転のエントリのコメント） | 07_KeyboardShortcuts.md:4 |  |
| 07-094 | 14「）を足した（コンストラクタの」 | `ShortcutActions` に `flipHorizontal`・`flipVertical` を足した | 消す:経緯 |  |  |  |
| 07-095 | 14「必須名は対応表から自動で増え」 | `flipHorizontal`・`flipVertical`（`() => boolean`）は `ShortcutActions` の typedef にあり、コンストラクタの必須名は対応表から自動で増え、欠けると `Error` | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`（typedef の `flipHorizontal`・`flipVertical`）・`KeyboardShortcuts.constructor`（JSDoc） |  |  |
| 07-096 | 14「コールバックは反転した場合のみ」 | `flipHorizontal`・`flipVertical` のコールバックは反転した場合のみ `true`（選択（V）で図形を選んでいない・外枠が求まらない・ドラッグ中は `false` で `preventDefault()` しない） | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`（typedef の `flipHorizontal`・`flipVertical`） |  |  |
| 07-097 | 14「のため手順4（色の欄にフォーカス）」 | `ctrl: false` のため手順4（色の欄）・手順2（テキスト入力扱いの欄）では動かず、手順5（ドラッグ中）・手順6（キーリピート）でも動かない | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（JSDoc） |  |  |
| 07-098 | 14「ボタン`#option-flip-hor」 | ボタン `#option-flip-horizontal`・`#option-flip-vertical` の `title`（`横に反転 (Shift+H)`・`縦に反転 (Shift+V)`）と手動で同期する | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc の `index.html` の各ボタンの `title` 属性は手動で一致） |  |  |
| 07-099 | 15「を通したテスト（Phase 10-03」 | `#handleKeyDown` を通したテストを足したPhase | 消す:経緯 |  |  |  |
| 07-100 | 15「11-03で2件追加し計11件」 | テストを2件追加し計11件にした件数の記録 | 消す:経緯 |  |  |  |
| 07-101 | 15「がともに真のとき、`Delete`・」 | `isDragging`・`isCancelableDrag` がともに真のとき `Delete`・`Ctrl`+`Z`・`V`・`Home`・矢印は実行されず、`Esc`（修飾キーなし・`Shift`・`Alt`・`Ctrl`）は `cancel` が1回呼ばれ `preventDefault()` される | 消す:ソース | `test/core/KeyboardShortcuts.keydown.test.js`（`it('行のドラッグ中（isDraggingとisCancelableDragがともに真）…')` と `it('行のドラッグ中のEscは…')`・コード） |  |  |
| 07-102 | 15「`globalThis.docum」 | テストは `globalThis.document`・`HTMLInputElement`・`HTMLTextAreaElement`・`HTMLElement` の仮の値を `before` で置いて `after` で元に戻し、コンストラクタが登録したハンドラを偽のイベントで直接呼ぶ（ソースは変えない） | 消す:ソース | `test/core/KeyboardShortcuts.keydown.test.js` 先頭の責務定義・`installGlobal`（コード） |  |  |
| 07-103 | 15「はファイルごとに別のプロセスで動く」 | `node --test` はファイルごとに別のプロセスで動く（テストの実行のしかた） | 残す:3章 |  |  |  |
| 07-104 | 15「Phase 10-03の9件：」 | 反転のキーのテストの件数（9件）の記録 | 消す:経緯 |  |  |  |
| 07-105 | 15「Shift`+`H`・`Shift`+`V`の受」 | `Shift`+`H`・`Shift`+`V` の受理（`preventDefault` あり。コールバックが `false` ならなし）・`H`・`V`・`Ctrl`+`V`・`Ctrl`+`Shift`+`V` が反転を呼ばない・`Ctrl`/`Meta`/`Alt` 併用の不一致・キーリピート・ドラッグ中・IME変換中を確かめる | 消す:ソース | `test/core/KeyboardShortcuts.keydown.test.js`（`it(…)` の一覧・コード） |  |  |
| 07-106 | 15「には`flipHorizontal`だけ」 | `KeyboardShortcuts.test.js` に `flipHorizontal` だけ・`flipVertical` だけを欠く配線検証がある | 消す:ソース | `test/core/KeyboardShortcuts.test.js`（`it(…)` のコード） |  |  |
| 07-107 | 15「配線検証の2件を足した（既存のケース」 | 配線検証の2件を足した、既存のケースは変えていない | 消す:経緯 |  |  |  |
| 07-108 | 15「ここだけは`document`に依存する」 | `document` に依存する受理判定のうち反転のキーは自動テストで確かめている | 消す:ソース | `test/core/KeyboardShortcuts.keydown.test.js` 先頭の責務定義 |  |  |
| 07-109 | 15「上の矢印キー・色の欄・」 | 矢印キー・色の欄の受理判定は自動テストで確かめておらず、テストプレイで確かめる（確認の状況の記録） | 消す:経緯 |  | 07_KeyboardShortcuts.md:12 |  |
| 07-110 | 15「引き続き`node --test`では」 | 引き続き確かめておらず（過去との比較） | 消す:経緯 |  |  |  |
| 07-111 | 15「修飾キー付きの`Esc`を通した確認は」 | 修飾キー付きの `Esc` を `#handleKeyDown` を通して確かめることは `node --test` では確かめていない | 消す:ソース | `test/core/KeyboardShortcuts.keydown.test.js`（`it('行のドラッグ中のEscは…')`。実際は確かめている・コード） |  | 相違 |
| 07-112 | 16「Phase 11-03で、一覧の行のドラッグ」 | 一覧の行のドラッグ中も同じ例外が働くようにしたPhase。コードは変えず JSDoc・コメントに足しただけ | 消す:経緯 |  |  |  |
| 07-113 | 16「注入する式が変わる＝下の」 | 注入する式が変わる（過去との比較） | 消す:経緯 |  |  |  |
| 07-114 | 16「Phase 10-02で回転のドラッグも」 | 回転のドラッグも同じ例外に加えたが、コードは変えず JSDoc・コメントを直しただけ。`git diff` でコメント行だけの変更 | 消す:経緯 |  |  |  |
| 07-115 | 16「一覧の行のドラッグ中も同じ例外が働く」 | 拡大縮小・回転・一覧の行のドラッグ中は `cancel`（`Esc`）の例外が働く | 消す:ソース | `js/core/KeyboardShortcuts.js` `findCancelableDragBinding`（JSDoc）・`KeyboardShortcuts`（クラスの JSDoc） |  |  |
| 07-116 | 16「発注者の決定（追加）：」 | 発注者の決定（追加）の記録 | 消す:経緯 |  |  |  |
| 07-117 | 16「を押したままでも`Esc`で中断する」 | `Shift`・`Alt`・`Ctrl`（Meta）を押したままでも `Esc` で中断する | 消す:ソース | `js/core/KeyboardShortcuts.js` `findCancelableDragBinding`（JSDoc） |  |  |
| 07-118 | 16「ドラッグ中は`Esc`（`cancel`」 | ドラッグ中は `Esc`（`cancel`）も手順5で実行されず `cancelDraftOrClearSelection` まで届かない | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（JSDoc の手順5） |  |  |
| 07-119 | 16「`Esc`で中断する経路が無かった」 | ドラッグを `Esc` で中断する経路が無かった（過去の状態） | 消す:経緯 |  |  |  |
| 07-120 | 16「回転のドラッグ中だけ`cancel`を通す」 | 拡大縮小・回転のドラッグ中だけ `cancel` を通す | 消す:ソース | `js/core/KeyboardShortcuts.js` `findCancelableDragBinding`（JSDoc） |  |  |
| 07-121 | 16「規則は変えない**（`cancel`」 | 対応表・`#findBinding`・`#matchesShiftRule`・`Alt` 押下中の規則は変えない（過去との比較） | 消す:経緯 |  |  |  |
| 07-122 | 16「ントリは`ctrl: false`・`Sh」 | `cancel` のエントリは `ctrl: false`・`ShiftRule.FORBIDDEN`・`repeatable: false` | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（エントリはコード）・`CANCEL_BINDING`（JSDoc） |  |  |
| 07-123 | 16「より前の手順3に置く」 | 例外は `#findBinding` より前の手順3に置く | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（JSDoc の手順3） |  |  |
| 07-124 | 17「受理判定専用の照会（`Esc`」 | `isCancelableDrag` は受理判定専用の照会（`Esc` で中断できるドラッグ＝拡大縮小・回転のドラッグ、一覧の行のドラッグの最中か。閾値以前を含む） | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`（typedef の `isCancelableDrag`） |  |  |
| 07-125 | 17「コンストラクタの必須名に加わり、」 | `isCancelableDrag` はコンストラクタの必須名で、欠けると `Error`（`isDragging` と同じ扱い） | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.constructor`（JSDoc・必須名の並びはコード） |  |  |
| 07-126 | 17「実体は`main.js`が注入する」 | 実体は `main.js` が注入する `() => inputTracker.isScalingSelection() または itemListWiring.isRowDragging()`。一覧の行のドラッグ中は押下から真になる | 消す:ソース | `js/main.js` `shortcutActions`（`isCancelableDrag` の式とコメントはコード） |  |  |
| 07-127 | 17「Phase 11-03で、一覧の行のド」 | 一覧の行のドラッグ中も真になるようにしたPhase | 消す:経緯 |  |  |  |
| 07-128 | 17「行のドラッグ中の`Esc`で`cancel」 | 行のドラッグ中の `Esc` で `cancel` が `itemListWiring.cancelRowDrag()` を先に呼び、行のドラッグを取りやめる | 消す:ソース | `js/main.js` `shortcutActions`（`cancel` の式はコード）・`js/wiring/ItemListWiring.js` `ItemListWiring.cancelRowDrag`（JSDoc） |  |  |
| 07-129 | 17「同時に`isDragging`の注入も」 | `isDragging` の注入も `() => inputTracker.isDragging() または itemListWiring.isRowDragging()` で、行のドラッグ中は手順5が `Esc` 以外のキーを実行しない | 消す:ソース | `js/main.js` `shortcutActions`（`isDragging` の式はコード）・`js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（JSDoc の手順5） |  |  |
| 07-130 | 17「Phase 10-02で`isSc」 | `isScalingSelection()` が回転のドラッグ中も真になるようにしたPhase | 消す:経緯 |  |  |  |
| 07-131 | 17「DRAG_STATES`＝拡大縮小」 | `isScalingSelection()` は `InputModes.CANCELABLE_DRAG_STATES`（拡大縮小・回転の入力状態の一覧）への所属で判定し、回転のドラッグ中も真になる | 消す:ソース | `js/core/InputTracker.js` `InputTracker.isScalingSelection`（JSDoc）・`js/core/InputModes.js` `CANCELABLE_DRAG_STATES`（コード） |  |  |
| 07-132 | 18「`CANCEL_BINDING`**（非」 | `CANCEL_BINDING`（非 export の定数）は `SHORTCUT_BINDINGS` の `cancel` のエントリそのもので、キー（`'Escape'`）をコードに書き写さずこのエントリの `codes` から取る | 消す:ソース | `js/core/KeyboardShortcuts.js` `CANCEL_BINDING`（JSDoc） |  |  |
| 07-133 | 19「`findCancelableDr」 | `findCancelableDragBinding(event, isCancelableDrag)` は `event.code` が `CANCEL_BINDING.codes` に含まれなければ `null`（照会は呼ばない）、含まれれば照会を1回呼び、真なら `CANCEL_BINDING`、偽なら `null`。修飾キーと `repeat` は読まず、`document` に触れない | 消す:ソース | `js/core/KeyboardShortcuts.js` `findCancelableDragBinding`（JSDoc） |  |  |
| 07-134 | 19「クラス以外の公開名はこれだけ」 | export する状態なしの関数で、クラス以外の公開名はこれだけ | 消す:ソース | `js/core/KeyboardShortcuts.js` export の並び（コード） |  |  |
| 07-135 | 19「で確かめるためにexportする」 | `findCancelableDragBinding` は `node --test` で確かめるために export する | 移す:JSDoc | `js/core/KeyboardShortcuts.js` `findCancelableDragBinding` |  |  |
| 07-136 | 19「呼び出し元は`#handleKeyDo」 | 呼び出し元は `#handleKeyDown` とテストだけで、対応表そのものは export しない | 消す:ソース | `js/core/KeyboardShortcuts.js` `findCancelableDragBinding`・`SHORTCUT_BINDINGS`（呼び出しと export の有無はコード） |  |  |
| 07-137 | 20「#handleKeyDown`の手順**」 | 手順3は `findCancelableDragBinding` の結果を先に取り、`null` なら `#findBinding` で探す。手順5は例外が当たったときは `isDragging()` を見ずに進む。手順1・2・4・6は例外のときも `cancel` のエントリの値のまま効く | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（JSDoc の手順3・5） |  |  |
| 07-138 | 20「色の欄にフォーカスがある間は」 | 色の欄にフォーカスがある間は拡大縮小・回転のドラッグ中でも `Esc` で中断しない | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（JSDoc の手順3・4・5） |  |  |
| 07-139 | 20「（今の`Esc`と同じ。」 | 今の `Esc` と同じ（過去との比較） | 消す:経緯 |  |  |  |
| 07-140 | 20「ウィンドウのフォーカスが外れれば」 | ウィンドウのフォーカスが外れれば `blur` の中断で元に戻る | 消す:ソース | `js/core/DragTracker.js` 先頭の責務定義（blur 時の中断） |  |  |
| 07-141 | 20「照合は今のまま（ドラッグ中は」 | ドラッグ中以外の `Esc`・`Shift`+`Esc`・`Ctrl`+`Esc` の照合は今のまま（過去との比較） | 消す:経緯 |  |  |  |
| 07-142 | 20「手順5で不実行、」 | ドラッグ中は `Esc`・`Shift`+`Esc`・`Ctrl`+`Esc` は手順5で不実行、`Shift`・`Ctrl` 付きは `#findBinding` で一致しない | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`・`#findBinding`（JSDoc） |  |  |
| 07-143 | 21「**テスト**：`findCancel」 | `findCancelableDragBinding` は `test/core/KeyboardShortcuts.test.js` で確かめる（16通りの修飾キーで照会が真なら `cancel` のエントリ・偽なら `null`、`Escape` 以外は照会を呼ばず `null`、照会は1回、`event` を書き換えない。`isCancelableDrag` だけを欠く配線検証も） | 消す:ソース | `test/core/KeyboardShortcuts.test.js` 先頭の責務定義（ケースは `it(…)` のコード） |  |  |
| 07-144 | 21「Phase 10-02で1件追加：」 | テストを1件追加したPhase | 消す:経緯 |  |  |  |
| 07-145 | 21「TING_SELECTION`を含むかを」 | `CANCELABLE_DRAG_STATES` が `ROTATING_SELECTION` を含むかを照会として渡すと、修飾キー16通りすべてで `cancel` のエントリが返る | 消す:ソース | `test/core/KeyboardShortcuts.test.js`（`it(…)` のコード） |  |  |
| 07-146 | 21「計7件（`findCancelableDr」 | テストの計7件（6件と配線検証1件）の件数の記録 | 消す:経緯 |  |  |  |
| 07-147 | 21「が一覧を使うことそのものは今はテストが無く」 | `isScalingSelection()` が一覧を使うことそのものは今はテストが無く、テストプレイで確かめる（記録） | 消す:経緯 |  |  |  |
| 07-148 | 21「通した修飾キー付きの`Esc`は今は」 | `#handleKeyDown` を通した修飾キー付きの `Esc` は今はテストが無く、テストプレイで確かめる | 消す:ソース | `test/core/KeyboardShortcuts.keydown.test.js`（`it('行のドラッグ中のEscは…')`。実際は確かめている・コード） | 07_KeyboardShortcuts.md:15 | 相違 |
| 07-149 | 21「Windowsでは`Ctrl`+`Esc`・」 | Windows では `Ctrl`+`Esc`・`Alt`+`Esc`・`Ctrl`+`Shift`+`Esc` を OS が先に使いページに `keydown` が届かないことがある。その場合はウィンドウのフォーカスが外れ、`DragTracker` の `blur` の中断で引き始めの形に戻る | 移す:JSDoc | `js/core/KeyboardShortcuts.js` `findCancelableDragBinding` |  |  |
| 07-150 | 22「メニューを開いている間のキー（手順2b」 | 手順2bは `#handleKeyDown` の手順2の直後にあり、注入の `isMenuOpen()` が真の間だけ働く。`#findBinding` で一致エントリを探し、一致なしは何もしない。`cancel` のエントリ（`Esc`）なら `closeMenu()`、それ以外は何も呼ばず（`BLOCK`）、どちらも `preventDefault()` して手順3以降へ進まない。閉じている間は何もしない | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（JSDoc の手順2b） | PROJECT_ARCHITECTURE.md:1108 |  |
| 07-151 | 22「のエントリは変わらない」 | `SHORTCUT_BINDINGS` のエントリは変わらない（過去との比較） | 消す:経緯 |  |  |  |
| 07-152 | 22「メニューの項目の右に出すキーの表記は」 | メニューの項目の右に出すキーの表記は `core/MenuItemRules` の `keyLabel` が持ち、`test/core/KeyboardShortcuts.menu.test.js` が対応表と突き合わせる | 消す:ソース | `js/core/KeyboardShortcuts.js` `SHORTCUT_BINDINGS`（JSDoc。突き合わせるテストは `MenuItemRules.test.js`）・`js/core/MenuItemRules.js` `keyLabel`（JSDoc） |  | 相違 |
| 07-153 | 22「IME変換中（手順1）・テキスト」 | IME変換中（手順1）・テキスト入力の欄にフォーカスがある間（手順2）は手順2bより先に返るため、その間は `Esc` でメニューが閉じない | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（手順の並びはコード） |  |  |
| 07-154 | 23「メニューの開閉の状態（持ち主は」 | メニューの開閉の状態の持ち主は `wiring/MenuBarWiring` で、KeyboardShortcuts は注入の `isMenuOpen`・`closeMenu` を呼ぶだけ | 消す:ソース | `js/wiring/MenuBarWiring.js` 先頭の責務定義・`js/core/KeyboardShortcuts.js` typedef `MenuKeyGate`（JSDoc） |  |  |
| 07-155 | 23「表示の状態（`DisplayState`・」 | 表示の状態（`DisplayState`）・`VectorModel`・`ViewTransform`・`InputTracker` インスタンス・DOMのボタン要素を知らない | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts`（クラスの JSDoc）・import の並び（コード） |  |  |
| 07-156 | 23「importするのは、`InputM」 | import するのは `InputModes.js` の `OperationMode`・`ShapeFactory.js` の `SHAPE_TYPES`・`FocusKeyYieldRules.js` の `isTextInputElement`・`isSpaceOperatedInputElement`・`MenuBarRules.js` の `MENU_KEY_ACTION`・`resolveMenuOpenKey` のみ | 消す:ソース | `js/core/KeyboardShortcuts.js` import の並び（コード） |  |  |
| 07-157 | 23「nputTracker.js`はimport」 | `InputTracker.js` は import しない | 消す:ソース | `js/core/KeyboardShortcuts.js` import の並び（コード） |  |  |
| 07-158 | 23「importしない。Phase 08-01」 | `InputTracker.js` を import しなくなったPhase | 消す:経緯 |  |  |  |
| 07-159 | 23「ype`が`checkbox`・`color`」 | `type` が `checkbox`・`color` の `input`（色の欄）にフォーカスがあるときは、一致したエントリが `ctrl: false` なら実行せず `preventDefault()` もしない（手順4） | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（JSDoc の手順4） |  |  |
| 07-160 | 23「`Ctrl`付きは従来どおり実行する」 | `Ctrl` 付きは従来どおり実行する（過去との比較） | 消す:経緯 |  |  |  |
| 07-161 | 23「ON/OFFのボタン（`aria-pre」 | ON/OFFのボタン（`aria-pressed` を持つ `button`）は手順4の対象外で、フォーカスがあっても `Ctrl` なしのショートカットが働く | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown`（JSDoc の手順4） |  |  |
| 07-162 | 23「2026-11-13 発注者の決定」 | 発注者の決定の日付の記録 | 消す:経緯 |  |  |  |
| 07-163 | 23「`Space`の扱いは`InputTr」 | `Space` の扱いは `InputTracker` が決める | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスの JSDoc の「Space以外のキー（ショートカット）は解釈しない」） |  |  |
| 07-164 | 23「`keyup`は購読しない。」 | `keyup` は購読しない | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts`（クラスの JSDoc） |  |  |
| 07-165 | 23「操作の実体は注入されたコールバックへ」 | 操作の実体は注入されたコールバックへ委譲する | 消す:ソース | `js/core/KeyboardShortcuts.js` 先頭の責務定義 |  |  |
| 07-166 | 23「コンストラクタで全action名の注入を」 | コンストラクタで全 action 名の注入を検証し、欠落時は `Error` を throw する | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.constructor`（JSDoc） |  |  |
| 07-167 | 24「Phase 09-01aで曲線のツール」 | 曲線のツールにも当てはまることを JSDoc へ反映したPhase。コードは変えていない。3章22.への参照 | 消す:経緯 |  |  |  |
| 07-168 | 24「のコールバックの名前と数は変えていない」 | 対応表・`ShortcutActions` のコールバックの名前と数は変えていない | 消す:経緯 |  |  |  |
| 07-169 | 24「線を引いている途中だけ広がった」 | 線を引いている途中だけ意味が広がった | 消す:経緯 |  |  |  |
| 07-170 | 24「cancel`（`Esc`）・`delete」 | 線を引いている途中は、`cancel` は線を開いたまま終え、`deleteSelection` は最後の点を消し、`undo` は先に最後の点を消し、`setMode`・`setShapeType` は先に線を終えてから切り替える（`main.js` が `deleteLastLinePointOrSelection()`・`finishLineDrawing()` を注入） | 消す:ソース | `js/core/KeyboardShortcuts.js` `ShortcutActions`（typedef の `cancel`・`deleteSelection`・`undo`・`setMode`・`setShapeType`）・`js/main.js` `shortcutActions`（コード） |  |  |
| 07-171 | 24「実体の側で変えた」 | 実体の側で変えた | 消す:経緯 |  |  |  |
| 07-172 | 24「typedefのJSDocが契約の正本」 | `ShortcutActions` の typedef の JSDoc が契約の正本（ソースの引き方の約束） | 残す:3章 |  | PROJECT_ARCHITECTURE.md:9 |  |
| 07-173 | 24「は線を引いているかを知らない」 | `KeyboardShortcuts` は線を引いているかを知らない（action 名によるコールバック呼び出しのみ） | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts`（クラスの JSDoc） |  |  |
| 07-174 | 25「点の削除（Phase 12-01。」 | 頂点の選択での点の削除を足したPhase。3章29.への参照 | 消す:経緯 |  |  |  |
| 07-175 | 25「名前と数・受理判定は変えていない」 | 対応表・`ShortcutActions` のコールバックの名前と数・受理判定は変えていない | 消す:経緯 |  |  |  |
| 07-176 | 25「の意味だけが、頂点の選択のときに」 | 注入の実体の意味が頂点の選択のときに広がった | 消す:経緯 |  |  |  |
| 07-177 | 25「線を引いている途中でなければ」 | `deleteSelection` の注入の実体 `deleteLastLinePointOrSelection()` は、線を引いている途中でなければ `deleteSelectionOrVertices()` を通り、頂点の選択では選んだ点を消し、それ以外のモードでは `deleteSelection()` と同じ | 消す:ソース | `js/core/InputTracker.js` `InputTracker.deleteLastLinePointOrSelection`（JSDoc） |  |  |
| 07-178 | 25「typedefのJSDocに「頂点の選択では」 | typedef の JSDoc に1行を足した（ほかは変えていない） | 消す:経緯 |  |  |  |
| 07-179 | 25「`cut`（`Ctrl`+`X`）は`Clip」 | `cut`（`Ctrl`+`X`）は `ClipboardController` が `deleteSelection()` を呼ぶため、頂点の選択では何もしない | 消す:ソース | `js/main.js` `shortcutActions`（`cut` の注入の前のコメント） |  |  |
| 07-180 | 25「では今までどおり何もしない」 | 頂点の選択では今までどおり何もしない（過去との比較） | 消す:経緯 |  |  |  |
| 07-181 | 25「は頂点の選択・点の削除を知らない」 | `KeyboardShortcuts` は頂点の選択・点の削除を知らない | 消す:ソース | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts`（クラスの JSDoc） |  |  |
| 07-182 | 26 | ショートカット専用のUI同期・再描画は持たない（3章「同期の経路」） | 消す:ソース | `js/main.js` `shortcutActions`（コメント） |  |  |
| 07-183 | 15「受理判定を自動テストで確かめている」 | 行のドラッグ中のキーも自動テストで確かめている | 移す:先頭 | `test/core/KeyboardShortcuts.keydown.test.js` |  |  |
| 07-184 | 20「ドラッグを始めた時点でフォーカスが」 | 色の欄にフォーカスがある間は中断しない状況は、ドラッグを始めた時点でフォーカスが色の欄に残っている場合に起こり得る | 移す:JSDoc | `js/core/KeyboardShortcuts.js` `KeyboardShortcuts.#handleKeyDown` |  |  |
