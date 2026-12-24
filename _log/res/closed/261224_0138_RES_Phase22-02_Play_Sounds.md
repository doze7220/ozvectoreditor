# RES: 作業計画・作業レポート (Phase 22-02) : 鳴らす・止める・誤りを見せる
* 参照元REQ: `./_log/req/261223_2315_REQ_Phase22-02_Play_Sounds.md`（ファイル名: `261223_2315_REQ_Phase22-02_Play_Sounds.md`）

## 1. 作業目的
サウンドのモードの一覧にある音（`.chip.json`・mp3・wav）を、音のエンジン（`oz/sound.js` の `Assets`・`Sound`）で鳴らす・流す・止められるようにし、`.chip.json` の種類と誤りの理由を画面で読めるようにする。音量も変えられるようにする。
エンジンの内部（`oz/src/`）は読まず、資料（`oz/ENGINE_API.md` 20章・21章・28章）に書かれた動きだけを使う。ベクターエディタ・キャラクターエディタの見た目・操作・保存・書き出しは変えない。

### 前の作業によってある前提の確認（2026-12-24、今のコードで確かめた）
| REQの前提 | 今のコード | 結果 |
| --- | --- | --- |
| 組み立て `createSoundEditor`、`soundShortcutActions.cancel` は常に `false` | `js/sound/SoundEditorSetup.js` | ある |
| `SoundLibrary.getState()` の `sounds`・`selectedSound` は `{ id, name, kind, revision }`、差し替えで `revision` が1増え `id` は同じ、`onChange` は中身を渡さない | `js/sound/edit/SoundLibrary.js` | ある |
| `readContent(id)` は `{ id, revision, kind, content }` か `null`。reject しない。起動では中身を読まない | 同上 | ある（`revision` と中身は、保存先から一度に読んだ組） |
| 読み込み中・処理中は選べない。受理は `SoundLibrary` が持つ | 同上 `#canAcceptItemOperation` | ある |
| 覚え書きは `SoundDetail` が持ち、遅れた結果を捨てる | `js/sound/edit/SoundDetail.js` | ある |
| 一覧の行は通知のたびに全部作り直す。`palette/` は何も import しない。`KIND_LABELS` は2か所 | `SoundPalette`・`SoundDetailView` | ある |
| `.sound-detail-body` は `margin: auto` | `index.html` | ある |
| サウンドの `leaveHandlers` は空の関数。`EditorModeState.onChange` は初めのモードでは来ない | `js/main.js`・`EditorModeState` | ある |
| サウンドのオプションバーの行は空 | `index.html` | ある |
| `SavedDataEraser` は設定の保存先を1つずつ注入で受ける | `js/common/edit/SavedDataEraser.js` | ある |
| `js/` から `oz/` への import は無い。`import-rules` の表にもフォルダの図にも `oz/` は無い | 検索で0件 | ある |

違う点は無い。計画を作る前の `node --test` は8275件すべて合格、`node tools/check-rules.js` は違反0件。

## 2. アーキテクチャ設計
### 全体の形
```text
SoundEditorSetup（生成・注入・購読だけ）
 ├ io/SoundEngine          oz/sound.js を import する唯一のファイル。Assets・Sound を薄く包む（判断・状態なし）
 ├ edit/SoundPlayRules     規則（押せるボタン・Space の動き・行の印・中央の表示）。状態なし
 ├ edit/SoundChipInspector .chip.json の種類と誤りを1件ずつ調べて覚える
 ├ edit/SoundLoader        エンジンの1つの名前に、今どの音が入っているかを持ち、必要なときだけロードする
 ├ edit/SoundPlayer        鳴っている音・待っている要求の状態と、鳴らす手順
 ├ core/PaintWait          画面が描かれるまで待つ小さな部品
 ├ core/SoundVolumeRules・core/SoundVolumeSettings・io/SoundVolumeStorage・palette/SoundVolumeField  音量
 └ palette/SoundPalette（印・ダブルクリック）・palette/SoundDetailView（ボタン・状況・誤り）
```
*   **エンジンの包み** `createSoundEngine()`（`js/sound/io/SoundEngine.js`）が返す口は次の7つだけ。`node --test` では同じ形の偽物を渡す。
    | 口 | 呼ぶエンジンの関数 | 根拠の節 |
    | --- | --- | --- |
    | `load(name, source)` | `Assets.load({ sounds: { [name]: source } })` | 20章「`Assets.load`」「`sounds` の値」 |
    | `inspectChip(data)` | `Assets.chipInfo(data)` | 20章「データを調べる（`Assets.chipInfo`）」 |
    | `playOnce(name)` | `Sound.playSe(name)` | 21章「SE」 |
    | `stopOnce()` | `Sound.stopSe()` | 21章「SE」 |
    | `playLoop(name, options)` | `Sound.playBgm(name, options)` | 21章「BGM」「ループの終わりの手前から鳴らす」 |
    | `stopLoop()` | `Sound.stopBgm()` | 21章「BGM」 |
    | `setVolume(ratio)` | `Sound.masterVolume = ratio` | 21章「音量」 |
*   **起動のときに読み込む**：`main.js` → `SoundEditorSetup` → `SoundEngine` → `oz/sound.js` を、ふつうの `import` でつなぐ。動的 import は使わない。
*   **エンジンに渡す名前は1つだけ**（`SOUND_NAME = 'sound'`）。別の音を鳴らすときは、同じ名前をロードし直して置き換えるので、前に聞いた音の分のメモリは増え続けない（20章「`Assets.load`」：後に始めたロードの結果に置き換わる）。今どの音が入っているかは `id` と `revision` の組で見分ける。別のプロジェクトの同じ名前の音は `id` が違い、差し替えた音は `revision` が違うので、どちらもロードし直す。この決まりは `SoundLoader` の先頭のコメントに書く。
*   **非同期の結果を使ってよいかの確かめ**：要求（鳴らす操作1回）ごとに新しい要求のオブジェクトを作り、`SoundPlayer` の「今の要求か」の1つの関数で比べる。`SoundLoader` には、その関数を `isStillNeeded` として渡す。種類の調べは、結果を「中身と一度に読んだ `revision`」と組で覚え、今の一覧の `revision` と同じときだけ使う。別のタブが同じ音を差し替えると、保存先の `revision` だけが進み、このタブには通知が来ない。中身の `revision` が一覧より新しいと分かったら、通知を待たずに要求を終える（ロードは `'dropped'`、種類の調べは `'outdated'` で `SoundPlayer` に伝わる）。

### 鳴らす手順の表
記号（エンジンの呼び出しと順）：
*   **[止]** = `stopOnce()`（`Sound.stopSe`）→ `stopLoop()`（`Sound.stopBgm`）。何も鳴っていなくても必ず両方を呼ぶ（21章「SE」：何も鳴っていなければ何もしない、「BGM」：流れていないときの `stopBgm` は何もしない）。
*   **[読]** = 中身を読む（`readContent`）→ 画面が描かれるまで待つ → `load(SOUND_NAME, 値)` → 解決した後に `blob:` のURLを解放。その音がもうロードしてあれば、[読]は丸ごと省く（同じ操作の中で続けて鳴らす）。値は、`.chip.json` が `JSON.parse` したオブジェクト、mp3・wavが `blob:` のURL（20章「`sounds` の値」「手元の音声ファイルを渡す」）。
*   **[1回]** = `playOnce`。**[頭]** = `playLoop(SOUND_NAME, {})`。**[3秒]** = `playLoop(SOUND_NAME, { beforeLoopEndMs: 3000 })`。
*   [止]を必ず先に呼ぶのは、流れている曲と同じ名前の `playBgm` が何もしないため（21章「BGM」「ループの終わりの手前から鳴らす」）。

状態：**無** 何も鳴らしていない／**1回後** 1回鳴らした後（鳴り終わりは分からないので、次の操作まで続く）／**同ループ** その音をループ中／**別ループ** 別の音をループ中／**調べ中** 押した音の種類と誤りを調べている途中（鳴らす要求が待っている）／**読込中** ロードの途中。

| 操作 | 無 | 1回後 | 同ループ | 別ループ | 調べ中 | 読込中 | 根拠の節 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1回鳴らす | [止][読][1回] → 1回後 | [止][1回] → 1回後（重ならない） | [止][1回] → 1回後（印は消える） | [止][読][1回] → 1回後 | 待っている要求を捨て、[止][読][1回] | 前の要求を捨て、[止]。同じ音のロードがエンジンで始まっていればその終わりを待ち、違えば[読] → [1回] | 21章「SE」、20章「`Assets.load`」 |
| ループで流す | [止][読][頭] → 同ループ | [止]（別の音なら[読]）[頭] | [止] → 無 | [止][読][頭] → 同ループ | 待っている要求を捨て、[止][読][頭] | 上と同じ考えで → [頭] | 21章「BGM」 |
| つなぎ目を聞く | [止][読][3秒] → 同ループ | [止]（別の音なら[読]）[3秒] | [止][3秒] → 同ループ（聞き直し） | [止][読][3秒] → 同ループ | 待っている要求を捨て、[止][読][3秒] | 上と同じ考えで → [3秒] | 21章「ループの終わりの手前から鳴らす」（3秒より短い音は頭から） |
| 止める・`Esc` | [止] → 無 | [止] → 無 | [止] → 無 | [止] → 無 | 待っている要求を捨て、[止] → 無 | 要求を捨て、[止] → 無（ロードが終わっても鳴らさない） | 21章「SE」「BGM」 |
| `Space`・ダブルクリック（種類が分かっていて誤りなし） | 曲は「ループで流す」、ほかは「1回鳴らす」と同じ | 同左 | [止] → 無（処理中でも効く） | 曲・ほかを「別ループ」の行と同じに | 同左（要求を入れ替える） | 同左（要求を入れ替える） | 21章「ピコピコ音のデータ」 |
| `Space`・ダブルクリック（`.chip.json` をまだ調べ終えていない） | 要求を待たせる → 調べ中。調べ終わって誤りが無ければ上の行 | 同左。**前の音は止めずに待つ**（誤りと分かったら、鳴っている音をそのままにするため） | — （その音をループ中なら調べ終わっている） | 1回後と同じ | 要求を入れ替える | 前の要求を捨て、待たせる → 調べ中 | 20章「データを調べる」 |
| `Space`・ダブルクリック（誤りのある音） | 何もしない | 何もしない（鳴っている音もそのまま） | — | 何もしない | 何もしない（待っている要求もそのまま） | 何もしない | — |
| 別の音を鳴らす | 上の各行（「別ループ」・「1回後の別の音」）。必ず[止]してから新しい音へ | | | | 後に押した音だけが残る | 後に押した音だけが残る。古い要求は `load` を呼ぶ前に確かめて捨てるので、`load` を始める順は要求の順と同じになる | 20章「`Assets.load`」（後に始めたロードの結果に置き換わる） |
| 別の音を選ぶだけ | 変わらない | 変わらない | 変わらない（印は流れている音の行に残る） | 変わらない | 変わらない | 変わらない | — |
| モードの切り替え（離れる） | [止] → 無 | [止] → 無 | [止] → 無 | [止] → 無 | 要求を捨て、[止] | 要求を捨て、[止] | 21章「SE」「BGM」 |
| プロジェクトの切り替え・消す・差し替え（組が一覧から消えた） | 何もしない | 鳴らした音の組が消えていれば[止] → 無 | [止] → 無 | 流れている音の組が消えていれば[止] → 無 | 待っている音の組が消えていれば、その要求だけを捨てる。鳴っている音は自分の組で決める | 要求を捨てる（[止]は済んでいる） | 20章「`Assets.load`」（ロードし直しても流れている音は続くので、自分で止める） |
| 全消去を始めたとき（`getState().erasing`） | [止] → 無 | [止] → 無 | [止] → 無 | [止] → 無 | 要求を捨て、[止] | 要求を捨て、[止] | 21章「SE」「BGM」 |
| 音量 | `setVolume(値 / 100)`。状態は変わらない | 同左 | 同左（すぐ効く） | 同左 | 同左 | 同左 | 21章「音量」（ロードの前から設定できる・再生中の音にもすぐ効く） |

*   中身を取り出せなかったとき（読込中に `readContent` が `null`）：要求が今も有効なら、鳴らさずに「読み出せなかった音」の組を控える。取りやめた・追い越された要求なら何もしない。
*   中身の `revision` が一覧と違ったとき（同じタブの差し替えの通知が来る前と、別のタブが差し替えたとき）：読込中（`load` が `'dropped'`）も調べ中（結果が `'outdated'`）も、要求が今も有効なら、鳴らさずに要求を終える（「読み込み中…」も消える。読み出せなかった音としては控えない）。調べ中に終えたときは、鳴っている音はそのまま。
*   ロードの途中で要求を捨てたとき：エンジンで始まったロードはそのまま終わらせ、終わったら「入っている音」として覚える（次に同じ音を鳴らすときにロードし直さない）。エンジンでまだ始めていなければ、始めない。
*   読み込み中・処理中（`loading`・`busy`）の間：新しく鳴らす操作は受けない。止める・`Esc`・その音をループ中の `Space`・ダブルクリックは効く。処理中になる前に受けた要求は続ける。

### 要件1: 鳴らすボタン
*   **中央の作り**（`index.html`）：`#sound-detail` の一番上に、ボタンの帯 `.sound-play-bar`（`#sound-play-once`・`#sound-play-loop`・`#sound-play-seam`・`#sound-play-stop`）と、高さを決めた状況の1行 `#sound-play-status` を置く。その下の `.sound-detail-scroll` だけをスクロールさせ、案内・名前・種類・誤り・覚え書きをその中へ移す。`.sound-detail` は `overflow: hidden` にする。ボタンの位置が、選んだ音・文の長さ・スクロールバー・状況の文で動かない。
    *   `.sound-detail-body` は `margin: 0 auto` にし、中身を上から並べる。案内は今のまま真ん中。
    *   押し込みの太字（`.tool-btn.active` の `font-weight: bold`）で幅が変わると隣のボタンが動くので、帯の中では太字にしない。
*   **「ループで流す」の押し込みは `.active` クラスで出し、`aria-pressed` は付けない**。`InputTracker`・`CharacterInputTracker` の `keyup` は、`aria-pressed` のあるボタンでだけ `Space` の `click` を止めない（`isSpaceYieldedElement`）。付けると、`Tab` でフォーカスして `Space` を押したとき、`keydown` の `Space` の操作と `click` の2回が働く。付けなければ `keyup` が止められて1回だけになり、`FocusKeyYieldRules` の判定は変えなくてよい。
*   **押せるか**は規則 `resolveSoundPlayButtons` の1か所で決め、`SoundDetailView` は結果を当てるだけ。`SoundPlayer` の操作も同じ関数で受理を確かめる。
    | 選んでいる音 | 1回鳴らす | ループで流す・つなぎ目を聞く | 止める |
    | --- | --- | --- | --- |
    | 無い／読み込み中・処理中 | × | × | ○ |
    | mp3・wav | ○ | ○ | ○ |
    | `.chip.json`・曲 | ○ | ○ | ○ |
    | `.chip.json`・効果音 | ○ | × | ○ |
    | `.chip.json`・まだ調べ終えていない／中身を取り出せなかった／中身が一覧より新しい（`'outdated'`）／誤りがある | × | × | ○ |
*   「ループで流す」の押し込みは、流れている音の組が選んでいる音の組と同じときだけ（「つなぎ目を聞く」で流しているときも同じ）。

### 要件2: 鳴る音は1つだけ
*   `SoundPlayer` は、鳴らす前に必ず[止]を呼ぶ（上の表）。
*   鳴らした音と待っている音の `id` と `revision` の組を持ち、`soundLibrary.onChange` のたびに `handleLibraryChange()` で今の一覧（`getState().sounds`）にあるかを確かめる。無ければ止める・捨てる。1回鳴らした音も同じ。
*   全消去は一覧が残ったまま始まるので、一覧の組では分からない。`SoundLibrary.getState()` に `erasing`（`beginErase()` から失敗か読み込み直しまで `true`）を足し、`true` なら止める。
*   モードを離れるとき：`SoundEditorSetup` が返す口に `leave()` を足し、`main.js` の `leaveHandlers[EDITOR_MODE.SOUND]` から呼ぶ。

### 要件3: ループの表示
*   一覧の行に、流れている音の印「▶」を足す（強調の色）。行の印は規則 `resolveSoundRowMark` が決め、`SoundPalette` は当てるだけ。
*   1回鳴らした音の印は出さない。

### 要件4: 一覧とキーからの操作
*   **キー**：`SHORTCUT_BINDINGS` に、サウンドだけの `Space`（`action: 'toggleSoundPlay'`・`repeatable: false`・`modes: [EDITOR_MODE.SOUND]`）を足す。`Esc` は今の `cancel` のエントリのまま、`soundShortcutActions.cancel` が[止]を呼んで `true` を返すようにする。
    *   「Spaceは含めない」の決まりの JSDoc を「画面の移動（スペースパン）は `InputTracker`・`CharacterInputTracker` が持つので、キャンバスを持つモードには含めない。サウンドにはキャンバスが無く、取り合わないのでサウンドだけのエントリを持つ」に直す。
    *   押し続けたとき、繰り返しの `keydown` が画面の送り（スクロール）を起こさないよう、対応表のエントリに省ける値 `preventsDefaultWhenSkipped`（手順5・6で実行しなかったときも `preventDefault()` だけ行う）を足し、このエントリだけに付ける。ほかのエントリの動きは変わらない。
    *   メニューを開いている間は、今の手順2bのまま `Space` は無効、`Esc` は閉じるだけ。モードの一覧とプロジェクトの一覧（▾）は、`document` の capture で `Esc` を受けて後ろへ届かせないので、閉じるだけになる（今の仕組みのまま。変えない）。
*   **ダブルクリック**：`SoundPalette` が `#sound-list` の `mousedown`（左ボタンだけ）で押下の記録 `{ id, time, x, y }` を作り、注入の `isDoublePress`（`js/common/core/DoublePressRules.js`）で直前と比べる。真なら `onActivate(id)` を呼んで記録を捨てる。🗑の上の押下では記録を捨てて何もしない（🗑を2回押しても鳴らない）。1回目の `click` で選択が移った後に2回目の `mousedown` が来るので、選ばれてから鳴る。
*   **`Space`・ダブルクリックの動き**は規則 `resolveSoundActivation` の1か所：その音をループ中なら `'stop'`（処理中でも）→ 処理中・一覧に無いなら `'none'` → mp3・wavは `'once'` → `.chip.json` は、誤りがあれば `'none'`、曲は `'loop'`、ほかは `'once'`、まだ分からなければ `'inspect'`（待たせる）。
*   **ボタン・スライダーにキーを取られない**：ボタンは `click` で `blur()`。スライダーは `ShapeOpacityField` と同じく、ポインタで動かした後に `blur()`。数字の欄は、増減のつまみをCSSで消し（マウスで動かすのはスライダーだけになる）、`Enter` で確定したら `blur()` する。

### 要件5: 読み込み中
*   `SoundLoader.load(sound, isStillNeeded)` の手順：
    1.  今入っている音と同じ組なら、すぐ `'ready'`。
    2.  同じ組のロードがエンジンで始まっていて、それが最後に始めたロードなら、その終わりを待つ。
    3.  `readContent(id)` → `isStillNeeded()` が偽なら `'dropped'`。`null` なら `'unreadable'`。中身の `revision` が違えば `'dropped'`（通知が後から来るとは限らないので、要求は `SoundPlayer` が `'dropped'` を受けて終える）。
    4.  画面が描かれるまで待つ → もう一度 `isStillNeeded()`。偽なら `'dropped'`（エンジンを呼ばない）。
    5.  値を作り（`.chip.json` は `JSON.parse`、ほかは `createObjectUrl`）、入っている音の控えを消してから `engine.load(SOUND_NAME, 値)` を呼ぶ。
    6.  解決した後（失敗でも）に `revokeObjectUrl`。最後に始めたロードなら、入っている音として控える → `'ready'`。
*   **止まる前に表示を出す**：要求を受けたときに同期で通知して「読み込み中…」を書き、`core/PaintWait` の `createPaintWaiter({ requestFrame, setTimer })` が返す関数で、描かれるまで待ってから `load` を呼ぶ。`requestAnimationFrame` の後に `setTimeout(0)` を待つ。タブが裏のときは `requestAnimationFrame` が来ないので、100ミリ秒の `setTimeout` でも先へ進む。
*   「読み込み中…」は、要求が待っている（調べ中）間とロードの間、選んでいる音によらず出す。
*   「音の中身を読み出せませんでした」は、読み出せなかった音を選んでいる間、状況の1行に出す。次に鳴らす・流す・止めるの操作をしたとき、その音が一覧から消えたときに消える。

### 要件6: 種類と誤り
*   `SoundChipInspector` は、開いているプロジェクトの `.chip.json` のうち、まだ調べていない物を1件ずつ調べる。順は、鳴らす要求が待っている音 → 選んでいる音 → 一覧の順。1件ごとに今の状態を見て次を決める。
    *   働くのは、サウンドのモードで、一覧が読み込み中でも全消去中でもないときだけ（注入の `isActive()` と `getState()` で見る）。モードを離れたら、今の1件を終えて止まる。モードを開いたとき（`editorModeState.onChange`）と、一覧が変わったとき（`soundLibrary.onChange`）に `update()` を呼ぶ。初めのモードがサウンドのときは、起動時の一覧の読み込みの通知で始まる。
    *   1件の手順：`readContent` → `JSON.parse`（失敗したら誤り。理由は `JSON として読めません: <ブラウザの理由>`）→ `engine.inspectChip(data)` → `{ kind, error }` をそのまま使う（`kind` を自分で読んで決めない）。
    *   結果は `id` ごとに1つ、`{ revision, status: 'ok', chipKind }`・`{ revision, status: 'error', reason }`・`{ revision, status: 'unreadable' }`・`{ revision, status: 'outdated' }` のどれか。`revision` は中身と一度に読んだ値を使う。今の一覧より古い結果は使わず、調べ直す。
    *   中身の `revision` が今の一覧より新しいときは、種類と誤りを調べずに `'outdated'` とだけ覚えて通知する。一覧の `revision` が追いつくまでは調べ直さず、追いついたら調べ直す（このタブの差し替えが同じ番号になることがあるので、先に読んだ中身の結果を使い回さない）。`SoundPlayer` は、この通知で待っている要求を終える。
    *   中身を取り出せなかった物と `'outdated'` の物は自動では調べ直さない（`'outdated'` は、一覧が追いついたときを除く）。その音の `Space`・ダブルクリックで、もう一度調べる（`request(id)`）。一時的な失敗で、ページを開き直すまで鳴らせなくなるのを避けるため。
*   **表示**：種類の文字は `KIND_LABELS`（`SoundPalette`・`SoundDetailView` の両方）に `se: '効果音'`・`song: '曲'` を足す。どの札を出すかは規則が決める（調べ終わっていない・誤り・取り出せなかった・`'outdated'` のときは `chip`）。一覧の誤りの印は「誤り」の札（`--color-notice-text`）。
*   **行を作り直さずに印だけを書き換える**：調べた結果・鳴らす状態の変化では、`SoundPalette.renderMarks(marks)` が今ある行の札と印だけを書き換える。行を作り直すと、押してから離すまでの間に行が入れ替わり、`.chip.json` が多いときにクリックが取りこぼされるため。行を作り直すのは、今までどおり一覧の通知のときだけ。
*   **誤りの理由**は `#sound-detail-error`（覚え書きより上）に `textContent` で出す。`SoundDetailView` は、値が変わったときだけ `textContent` を書く（調べの途中の描き直しで、選んだ文字の選択が外れないように）。選んだ音が変わったときは、スクロールを一番上に戻す。

### 要件7: 音量
*   値の決まりは `core/SoundVolumeRules.js`（0〜100の整数・初期値100・入力の直し方・保存の文字列の形・エンジンへ渡す割合）。今の値は `core/SoundVolumeSettings.js`、保存先は `io/SoundVolumeStorage.js`（`localStorage` の `oz-vector-editor.soundVolume`）。`FreehandToleranceRules`・`FreehandToleranceSettings`・`FreehandToleranceStorage` と同じ分け方。
*   表示は `palette/SoundVolumeField.js`（スライダーと数字の欄。`ShapeOpacityField` を手本にし、`document` を使わずフォーカスは `focus`・`blur` のイベントで控える）。`index.html` のサウンドの2行目に、まとまり `#sound-volume-group` を置く。
*   起動時に保存した値をエンジンへ1回渡し、変わるたびに、エンジン・保存・表示へ渡す。
*   `SavedDataEraser` に `soundVolumeStorage`（`clear()`）を足す。消した後は読み込み直しで100になる。確認の文は「覚えている設定」を含むので変えない。

### 要件8: 自動テスト
*   エンジン・読み取り・URL・待つ関数は、すべて偽物を注入する。`oz/sound.js` は `window` が要るので `node --test` から import しない（`SoundEngine` と `SoundEditorSetup` にはテストを置かない）。
*   各タスクに、そのタスクで足すテストを書いた。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/sound/`（`core/`・`edit/`・`io/`・`palette/`・組み立て）、`./js/common/core/`（キーの表、音の種類・ダブルクリックの使い手・スライダーの JSDoc）、`./js/common/edit/`（全消去）、`./js/main.js`、`./index.html`、`./README.md`、`./test/`
*   **新しく作る論理クラス**: `io/SoundEngine`、`edit/SoundPlayRules`、`edit/SoundChipInspector`、`edit/SoundLoader`、`edit/SoundPlayer`、`core/PaintWait`、`core/SoundVolumeRules`、`core/SoundVolumeSettings`、`io/SoundVolumeStorage`、`palette/SoundVolumeField`
*   **更新する論理クラス**: `SoundLibrary`（`erasing`）、`SoundPalette`、`SoundDetailView`、`SoundEditorSetup`、`KeyboardShortcuts`、`SavedDataEraser`、`SoundFileRules`・`DoublePressRules`・`FocusKeyYieldRules`（この3つはコメントだけ）、`main.js`

### 参照する責務
*   `js/sound/`：サウンドだけが使うもの。使ってよいのは自分の中と `common/` だけ。`palette/` は何も import しない（受け取るのは注入された値とコールバックだけ）。`edit/` は DOM を知らず、状態を持つ依存は注入で受け、`core/` から使うのは規則のファイルだけ。`io/` は保存先とファイルの読み書き。
*   `SoundEditorSetup`：生成・注入・購読と、決められた順に呼ぶ連携だけ。判定・計算を書かない。
*   `SoundLibrary`：音の一覧・選んでいる音・知らせの状態、操作の受理、保存の手順の持ち主。DOM を知らない。
*   `SoundDetail`：選んでいる音の覚え書きを持つ（変えない）。
*   `SoundPalette`：右のパネルの DOM。操作の受理と実行はコールバックへ委ねる。
*   `SoundDetailView`：中央の DOM 表示の自己完結UI部品（ボタンのコールバックを足すので、責務定義の文を合わせて直す）。
*   `KeyboardShortcuts`：キー→操作の対応表と受理判定だけ。操作の実体は注入。モードごとのキーはエントリの `modes`。
*   `FocusKeyYieldRules`：キーを部品に譲る要素の判定（判定は変えない。`TEXT_INPUT_TYPES` の JSDoc だけ直す）。
*   `DoublePressRules`：ダブルクリックの判定（判定は変えない。注入で渡す。使い手を挙げている先頭のコメントだけ直す）。
*   `SavedDataEraser`：保存データをすべて消す手順。何も import せず、依存はすべて注入。
*   `EditorModeState`：今のモードの持ち主（変えない）。
*   憲法3章「音のエンジン」：`oz/sound.js` からだけ使う。`oz/src/` を読まない。`oz/` を変えない。`AudioContext` を作らない。音のデータの検証・波形の計算を書かない。資料どおりに動かないときは回避策を書かずに止める。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   **1章のフォルダの図**：`├── oz/  # 音のエンジン（OZ Engine の音の部分の写し）。編集しない。js/ から使うのは oz/sound.js だけ（使い方は oz/ENGINE_API.md 20章・21章・28章、更新は oz/SETUP.md 9章）` を足す。`js/sound/` の行に、音のエンジンを使ってよいことを足す。
*   **import の表**（先に足す行は、そのタスクの中で足す）：
    *   タスク5：`js/sound/io/SoundEngine.js -> oz/sound.js` を足す。
    *   タスク8：`js/sound/io/ -> なし` を `js/sound/io/ -> js/sound/core/  出元だけ: SoundVolumeStorage  先だけ: SoundVolumeRules` に書き換える。`js/sound/core/ -> js/common/core/` を `js/sound/core/ -> js/sound/core/ js/common/core/` に書き換える。
*   **`edit/` 内の import の形**（「表で照らせない、判断の要る向き」の項）：鳴らす手順 `SoundPlayer` が規則 `SoundPlayRules` を import する形を足す。ロードする `SoundLoader` が `SoundPlayRules`（`isSameSoundKey`）を import する形も足す（タスク3で import した）。`SoundPlayer` が `SoundLoader`（定数 `SOUND_NAME`）を import する形も足す（タスク4で import した）。
*   **2章の責務の持ち主**に足す：
    *   音のエンジンを呼ぶ所（`oz/sound.js` の import） → `js/sound/io/SoundEngine.js` だけ（判断・状態を持たない）
    *   鳴っている音・鳴らす要求の状態と、鳴らす・止める手順 → `js/sound/edit/SoundPlayer.js` だけ（押せるボタン・`Space` の動き・行と中央の表示の規則は `js/sound/edit/SoundPlayRules.js`）
    *   エンジンに渡す名前と、今どの音がロードされているか → `js/sound/edit/SoundLoader.js` だけ
    *   `.chip.json` の種類と誤りの結果（ページを開いている間だけの控え）と、調べる順 → `js/sound/edit/SoundChipInspector.js` だけ
    *   音量の値の決まり → `js/sound/core/SoundVolumeRules.js` だけ（今の値は `SoundVolumeSettings`、保存先は `js/sound/io/SoundVolumeStorage.js`）
*   **3章**：「テストを置かないもの」に `js/sound/io/SoundEngine.js`（`oz/sound.js` が `window` を要るため）を足す。「エンジン（OZ Engine）との約束」に、音のエンジンの写しの項（使うのは `oz/sound.js` だけ・資料は `oz/ENGINE_API.md`・更新は `oz/SETUP.md` 9章・不足は連絡票で伝える）を足す。

## 3. タスクリスト
各タスクの共通の作業（全タスクに含む）：
*   コード修正の後、変えた・作ったファイルの JSDoc（責務定義・引数・戻り値・型）の記載漏れが無いことを確かめる。REQ・RES・Phaseの番号をソースに書かない。
*   本RESの「4. 詳細作業内容」の自分の欄を書き、チェックを付ける。
*   開発資料に影響が出たら、資料本体は直さず（`import-rules` の表の、そのタスクに書いた行だけは例外）、「開発資料の更新予定」に追記する。
*   終わりに `node --test` が全件合格し、`node tools/check-rules.js` が終了コード0であることを確かめる。
*   エンジンが資料どおりに動かない・必要な機能が無いと分かったら、回避策を書かずに止め、懸念事項に書く。`oz/src/` は読まない・検索しない。`oz/` は変えない。

*   [x] タスク1: 鳴らす規則 `SoundPlayRules` を作る
    *   **監査** : あり（押せるか・何をするかの判定の正本になるため）
    *   **対象ファイル** :
        *   `./js/sound/edit/SoundPlayRules.js` : 新規
        *   `./test/sound/edit/SoundPlayRules.test.js` : 新規
    *   **作業内容** :
        *   import なし。状態なし。次を `export` する。
            *   型 `SoundInspection`：`{status: 'ok', chipKind: string} | {status: 'error', reason: string} | {status: 'unreadable'} | {status: 'outdated'} | null`（`null` は、まだ調べていない・`.chip.json` でない。`'outdated'` は、保存先の中身が一覧より新しく、一覧の音としては使えない）。
            *   型 `SoundKey`：`{id: string, revision: number}`。
            *   `LOOP_SEAM_LEAD_MS = 3000`（「つなぎ目を聞く」の手前の長さ）。
            *   `isSameSoundKey(a, b)`：どちらも `null` でなく、`id` と `revision` が同じか。
            *   `resolveSoundPlayButtons({ sound, inspection, isLocked })` → `{ once, loop, seam }`（真偽値）。要件1の表のとおり。`isLocked` は `loading || busy`。知らない `kind`（表の外）は1回鳴らすだけ押せる。知らない `chipKind`（エンジンが種類を増やしたとき）も同じ。
            *   `resolveSoundActivation({ sound, inspection, isLooping, isLocked })` → `'stop'|'none'|'once'|'loop'|'inspect'`。要件4の順。`unreadable`・`outdated` は `'inspect'`（調べ直す）。
            *   `resolveInspectedAction(inspection)` → `'once'|'loop'|null`（調べ終わった要求をどう鳴らすか。誤り・取り出せない・`outdated` は `null`）。
            *   `resolveSoundRowMark({ sound, inspection, loopingSound })` → `{ displayKind, hasError, isLooping }`。`displayKind` は、調べ終わった `.chip.json` なら `chipKind`、ほかは `sound.kind`。
            *   `resolveSoundPlayView({ state, inspection, player })` → 中央の表示 `{ buttons, isLoopPressed, displayKind, errorReason, status }`。`status` は `'loading'`（`player.isLoading`）・`'unreadable'`（選んでいる音の組が `player.unreadableSound` と同じか、`inspection.status === 'unreadable'`）・`null`。`'loading'` を先に見る。`outdated` では何も出さない（`null`）。選んでいなければ `displayKind`・`errorReason` は `null`。
        *   テスト：種類（mp3・wav・効果音・曲・調べ中・誤り・取り出せない・`outdated`・知らない種類）×処理中か×ループ中かの表、行の印、中央の表示。

*   [x] タスク2: 種類と誤りを調べる `SoundChipInspector` を作り、`SoundLibrary` に消去中の値を足す
    *   **監査** : あり（非同期の新しい仕組み・状態の値の追加のため）
    *   **対象ファイル** :
        *   `./js/sound/edit/SoundLibrary.js` : 更新
        *   `./js/sound/edit/SoundChipInspector.js` : 新規
        *   `./test/sound/edit/SoundLibrary.erase.test.js` : 更新
        *   `./test/sound/edit/SoundChipInspector.test.js` : 新規
    *   **作業内容** :
        *   `SoundLibrary.getState()` に `erasing: boolean`（`#isErasing`）を足し、型 `SoundLibraryState` の JSDoc に「全消去の間は一覧が残るので、鳴っている音を止める側はこれを見る」と書く。ほかの動きは変えない。
        *   `SoundChipInspector` のコンストラクタ `{ getState, isActive, readContent, inspectChip }`。公開メソッド：
            *   `update()`：働ける条件（要件6）なら、動いていなければ調べ始める。reject しない。
            *   `getInspection(sound)`：`.chip.json` でない・まだ・結果の `revision` が `sound.revision` と違うときは `null`。ただし `'outdated'` は、その `revision` が `sound.revision` より新しい間だけ返し、追いついたら `null`（調べ直す）。
            *   `request(id)`：その音を次に調べる。`unreadable`・`outdated` の結果は消して調べ直す（消したら通知する）。
            *   `onChange(listener)`：1件の結果が決まるたびに呼ぶ（1つの例外で残りを止めない）。
        *   1件ずつの進め方・優先の順・`revision` の扱い・`unreadable` を自動で調べ直さない理由・`kind` を自分で読まない理由を、クラスの JSDoc に書く。`readContent` が `null` でも、その音がもう一覧に無い・消去中・モードを離れたなら、結果にしない。`inspectChip` の想定外の例外は `console.warn` して `unreadable` にする（同じ物を調べ続けないように）。中身の `revision` が今の一覧より新しいときは、`inspectChip` を呼ばずに `'outdated'` と覚えて通知する（要件6。一覧が追いつくまで繰り返さず、待っている要求は `SoundPlayer` がこの結果で終える）。別のタブの差し替えは通知が来ないことも、理由として JSDoc に書く。
        *   テスト：1件ずつ順に調べる（前の1件が終わるまで次を読まない）、選んでいる音と `request` した音が先、モードの外では読まない・途中で離れたら次へ進まない、差し替わったとき古い結果を使わず調べ直す、同じ物を調べ直さない、JSON として読めないときの文、`kind` と `error` をそのまま使う、中身が `null` のとき・`request` での調べ直し、mp3・wavは調べない、別のプロジェクトの音は調べない、中身の `revision` が一覧より新しいときは `outdated` を返して1回通知し、一覧が変わらない間は読み直さず、`request` か一覧が追いついたときに調べ直す。`SoundLibrary` は `beginErase`・`failErase` での `erasing`。

*   [x] タスク3: 描かれるまで待つ `PaintWait` と、ロードする `SoundLoader` を作る
    *   **監査** : あり（エンジンのロードの順・URLの解放に関わるため）
    *   **対象ファイル** :
        *   `./js/sound/core/PaintWait.js` : 新規
        *   `./js/sound/edit/SoundLoader.js` : 新規
        *   `./test/sound/core/PaintWait.test.js` : 新規
        *   `./test/sound/edit/SoundLoader.test.js` : 新規
    *   **作業内容** :
        *   `createPaintWaiter({ requestFrame, setTimer })` → `() => Promise<void>`。要件5のとおり。既定値は持たず、組み立てから渡す。待つ理由と、裏のタブでも進む理由を JSDoc に書く。
        *   `SoundLoader` のコンストラクタ `{ engine, readContent, waitForPaint, createObjectUrl, revokeObjectUrl }`（`engine` は `load` だけを使う）。公開：`SOUND_NAME`（定数の `export`）、`isLoaded(key)`、`load(sound, isStillNeeded)` → `Promise<'ready'|'unreadable'|'dropped'>`。要件5の手順1〜6のとおり。`'dropped'` は「要らなくなった」と「中身の `revision` が一覧と違う」の両方で返ることを JSDoc に書く。
        *   先頭のコメントに書く：名前を1つだけ使い回す理由（メモリ）、`id` と `revision` の組で見分けること、`load` を始める直前に要求を確かめる理由（後に始めたロードの結果に置き換わるので、古い要求のロードを後から始めると、新しい音が置き換えられてしまう）、`blob:` のURLを解決の後に解放する理由。資料は章と節の名前で指す。
        *   エンジンの `load` が reject したときは、入っている音の控えを空のままにし、URL を解放して、例外を呼び出し元へ渡す。
        *   テスト：同じ組は `readContent`・`load` を呼ばずに `ready`、`revision` か `id` が違えば `load` し直す、`load` を呼ぶのは待った後、待っている間に要らなくなったら `load` を呼ばない、A の読み取りより B のロードが先に始まったとき A の `load` を後から呼ばない、始まったロードへの同じ音の相乗り、要求を捨てた後も終わったロードを覚える、`chip` は `JSON.parse` した値・mp3 は URL、URL の解放が `load` の解決の後（reject でも）、中身が `null`・`revision` 違い。`PaintWait` は枠の後・タイマーだけの2つの経路。

*   [x] タスク4: 鳴らす手順 `SoundPlayer` を作る
    *   **監査** : あり（この作業の中心の状態と手順のため）
    *   **対象ファイル** :
        *   `./js/sound/edit/SoundPlayer.js` : 新規
        *   `./test/sound/edit/SoundPlayer.test.js` : 新規
        *   `./test/sound/edit/SoundPlayer.race.test.js` : 新規
    *   **作業内容** :
        *   コンストラクタ `{ engine, loader, getState, getInspection, requestInspection }`（`getState` は `soundLibrary.getState`）。`js/sound/edit/SoundPlayRules.js` を import する。
        *   状態：鳴らした音（組と、ループか）、今の要求（組・鳴らし方・`'inspecting'` か `'loading'`）、読み出せなかった音の組。`getState()` は `{ loopingSound, isLoading, unreadableSound }`（毎回新しいオブジェクト）。
        *   公開メソッド：`playOnce()`・`toggleLoop()`・`playSeam()`（選んでいる音。受理は `resolveSoundPlayButtons`）、`activate(id)`（`Space`・ダブルクリック。`resolveSoundActivation`）、`stopAll()`、`handleLibraryChange()`、`handleInspectionChange()`、`onChange(listener)`。どれも reject・例外を外へ出さない。
        *   動きは「鳴らす手順の表」のとおり。クラスの JSDoc に、表の要点（鳴らす前に必ず両方を止める理由、待っている間は前の音を止めない理由、要求が今のものかを確かめる1か所、鳴り終わりを知らないこと）を書く。
        *   ロードしてある音は、同じ呼び出しの中（同期）で鳴らす。
        *   `load` が `'dropped'` を返したとき、要求が今も有効なら、鳴らさずに要求を終えて通知する（中身の `revision` が一覧と違う。別のタブの差し替えでは通知が来ないので、`handleLibraryChange()` を待たない）。今の要求でなければ何もしない。
        *   `handleInspectionChange()` は、待っている要求の音の `getInspection` を見る。`null` なら待ち続け、`resolveInspectedAction` が鳴らし方を返せば鳴らす手順へ進み、`null` を返せば（誤り・取り出せない・`'outdated'`）鳴らさずに要求を終えて通知する（鳴っている音はそのまま）。
        *   エンジンの想定外の例外は `console.warn` し、要求を終えて「読み込み中」のまま残さない。
        *   テスト（偽のエンジンの呼び出しの並びを `deepEqual` で確かめる）：表の全部の操作×状態、ロードし直さない・差し替えの後と別のプロジェクトの同じ名前ではロードし直す、処理中に効く操作・効かない操作、誤りのある音で何も呼ばない（鳴っている音もそのまま）、調べている途中の `Space`（前の音を止めずに待ち、調べ終わってから止めて鳴らす・誤りなら前の音のまま）。`race` では：追い越し（後の音だけが鳴る）、取りやめ（止める・`Esc`・組が消える・消去中）、中身が `null` のときの控えと、取りやめた後の `null` では控えないこと、今も有効な要求に `'dropped'` が返ったら鳴らさず `isLoading` が `false` に戻り `unreadableSound` も付かないこと、追い越された要求の `'dropped'` では今の要求が残ること、待っている音の結果が `'outdated'` なら要求が終わり、鳴っている音はそのままであること。

*   [x] タスク5: エンジンを包み、組み立て・キー・モードの切り替えにつなぐ
    *   **監査** : あり（初めて音が鳴る。ファイルをまたぐつなぎのため）
    *   **対象ファイル** :
        *   `./js/sound/io/SoundEngine.js` : 新規
        *   `./js/sound/SoundEditorSetup.js` : 更新
        *   `./js/common/core/KeyboardShortcuts.js` : 更新
        *   `./js/main.js` : 更新
        *   `./PROJECT_ARCHITECTURE.md` : 更新（`import-rules` の表に `js/sound/io/SoundEngine.js -> oz/sound.js` の1行だけ。`js/sound/io/ -> なし` の行の前に置く）
        *   `./test/common/core/KeyboardShortcuts.keydown.test.js` : 更新
    *   **作業内容** :
        *   `SoundEngine.js`：`import { Assets, Sound } from '../../../oz/sound.js';`。`createSoundEngine()` は「全体の形」の表の7つの口だけを返す。先頭のコメントに、`oz/sound.js` を import してよいのはこのファイルだけであること、起動のときに読み込む形（ふつうの `import`）にする理由（それより前の入力が数えられず、最初の1回が鳴らないおそれ。21章「最初の入力まで」）、判断・状態を置かないことを書く。
        *   `SoundEditorSetup`：エンジン・`createPaintWaiter`（`requestAnimationFrame`・`setTimeout` を関数で包んで渡す）・`SoundLoader`（`createObjectUrl`・`revokeObjectUrl` に、`URL.createObjectURL`・`URL.revokeObjectURL` を関数で包んで渡す）・`SoundChipInspector`・`SoundPlayer` を生成してつなぐ。
            *   `renderSound` の先頭で、`soundPlayer.handleLibraryChange()` → `soundInspector.update()` を呼ぶ。`soundInspector.onChange` で `soundPlayer.handleInspectionChange()` を呼ぶ。`editorModeState.onChange` で `soundInspector.update()` を呼ぶ。
            *   `soundShortcutActions`：`toggleSoundPlay`（選んでいる音があれば `soundPlayer.activate(id)`。常に `true`）を足し、`cancel` を `soundPlayer.stopAll()` を呼んで `true` を返す形にする。
            *   返す口に `leave()`（`soundPlayer.stopAll()`）を足す。`SoundEditorDeps` の `editorModeState` の型に `onChange` を足す。先頭のコメントの持ち主・生成の順を直す。
        *   `KeyboardShortcuts`：要件4のエントリと `preventsDefaultWhenSkipped`。直す JSDoc は、`ShortcutBinding`・`ShortcutActions`（`toggleSoundPlay` を足し、`cancel` のサウンドの文を直す）・`SHORTCUT_BINDINGS`（「Spaceは含めない」・「サウンドで働くのは」）・`#handleKeyDown`（手順7の後の `preventDefault()` の例外）。`FocusKeyYieldRules` は変えない。
        *   `main.js`：`leaveHandlers[EDITOR_MODE.SOUND]` で `soundEditor.leave()` を呼び、その JSDoc と直前のコメント（「サウンドを離れるときに行う処理は今は無い」）を直す。
        *   テスト：`SOUND_KEY_TABLE` に `Space` を足す。`Space` のキーリピートは何も呼ばず `preventDefault` だけされる。`Shift`＋`Space`・`Ctrl`＋`Space`・`Alt`＋`Space` は一致しない。ベクターエディタ・キャラクターエディタの `Space` は、今までどおり何も呼ばず `preventDefault` もしない。両モードの `Esc` は変わらない。メニューを開いている間の `Space` は呼ばれず、`Esc` は閉じるだけ。コールバックの有無の検査の名前に `toggleSoundPlay` を足す。

*   [x] タスク6: 一覧に印とダブルクリックを足す
    *   **監査** : あり（行の作り直しと押下の見分けに関わるため）
    *   **対象ファイル** :
        *   `./js/sound/palette/SoundPalette.js` : 更新
        *   `./js/sound/SoundEditorSetup.js` : 更新
        *   `./js/common/core/DoublePressRules.js` : 更新（先頭のコメントだけ）
        *   `./index.html` : 更新（行の印の見た目だけ）
        *   `./test/sound/palette/SoundPalette.test.js` : 更新
    *   **作業内容** :
        *   `KIND_LABELS` に `se`・`song` を足す。行に、流れている印「▶」（`.sound-row-playing`。`title` は「ループで流しています」）と誤りの札「誤り」（`.sound-row-error`）を、いつも作って `hidden` で出し入れする。並びは［名前］［▶］［誤り］［種類］［🗑］。
        *   `render(state, marks)`・`renderMarks(marks)`：`marks` は `id` → `{ displayKind, hasError, isLooping }`。`renderMarks` は今ある行だけを書き換え、行を作り直さない・スクロールしない。行の要素の控えは `render` で作り直す。印の無い行は、今までの札（`sound.kind`）で出す。
        *   アクションに `onActivate(id)`・`isDoublePress(previous, current)` を足す（関数でなければ `Error`）。要件4の `mousedown` の手順。行を作り直さない理由と、`dblclick` を使わない理由（`DoublePressRules` の JSDoc を指す）を書く。
        *   組み立て：規則 `resolveSoundRowMark` で印を作る関数を1つ置き、`renderSound` では `render`、`soundPlayer.onChange`・`soundInspector.onChange` では `renderMarks` へ渡す。`isDoublePress` は `js/common/core/DoublePressRules.js` から注入する。
        *   `DoublePressRules`：先頭のコメントの使い手に、サウンドの一覧の行のダブルクリック（`SoundEditorSetup` が `SoundPalette` へ注入する）を足す。判定と値は変えない。
        *   テスト：札の文字、誤り・流れている印、`renderMarks` で行の要素が同じままであること、ダブルクリックで `onActivate` が1回・3回続けて押しても1回・別の行・間が空いた・右ボタンでは呼ばない、1回目の後に行が作り直されても効く、🗑を2回押しても呼ばない。

*   [x] タスク7: 中央にボタン・状況・誤りの理由を出す
    *   **監査** : あり（中央の作りの変更のため）
    *   **対象ファイル** :
        *   `./index.html` : 更新
        *   `./js/sound/palette/SoundDetailView.js` : 更新
        *   `./js/sound/SoundEditorSetup.js` : 更新
        *   `./test/sound/palette/SoundDetailView.test.js` : 更新
    *   **作業内容** :
        *   `index.html`：要件1の作りにし、`.sound-detail` の直前のコメントを直す。`#sound-detail-error` は `white-space: pre-wrap`・`overflow-wrap: anywhere`・`text-align: left`・色 `--color-notice-text`。色と寸法は、今あるカスタムプロパティを使う（新しい色を足さない）。ボタンの初めの状態は、止めるのほかを `disabled` にする。
        *   `SoundDetailView(rootElement, { onPlayOnce, onToggleLoop, onPlaySeam, onStop })`。ボタンは `click` で `blur()` してから呼ぶ。`render(state, memo, playView)`：`playView`（`resolveSoundPlayView` の結果）を当てる。「ループで流す」の押し込みは `.active`（`aria-pressed` を使わない理由を JSDoc に書く）。文字は変わったときだけ書く。選んだ音の `id` が変わったら `.sound-detail-scroll` の `scrollTop` を0にする。状況の文「読み込み中…」「音の中身を読み出せませんでした」はこのファイルが持つ。`KIND_LABELS` に `se`・`song` を足す。責務定義をボタンを含む文に直す。
        *   組み立て：`renderPlayback()`（印と中央の描き直し）にまとめ、`renderSound`・`soundPlayer.onChange`・`soundInspector.onChange`・`soundDetail.onChange` から使う。4つのボタンを `soundPlayer` につなぐ。
        *   テスト：押せる・押し込み・状況・誤りの理由と `hidden`・種類の文字、`click` で `blur` してからコールバック、同じ値では `textContent` を書かない、選んだ音が変わったときだけスクロールを戻す、音が無いときもボタンの帯は隠さない。

*   [x] タスク8: 音量の値の決まり・今の値・保存先を作る
    *   **監査** : あり（保存の形を足すため）
    *   **対象ファイル** :
        *   `./js/sound/core/SoundVolumeRules.js`・`./js/sound/core/SoundVolumeSettings.js`・`./js/sound/io/SoundVolumeStorage.js` : 新規
        *   `./PROJECT_ARCHITECTURE.md` : 更新（`import-rules` の表の2行の書き換えだけ。「開発資料の更新予定」のタスク8の行）
        *   `./test/sound/core/SoundVolumeRules.test.js`・`./test/sound/core/SoundVolumeSettings.test.js`・`./test/sound/io/SoundVolumeStorage.test.js` : 新規
    *   **作業内容** :
        *   `SoundVolumeRules`：`SOUND_VOLUME_MIN`・`SOUND_VOLUME_MAX`・`DEFAULT_SOUND_VOLUME`・`isValidSoundVolume`（0〜100の整数）・`resolveSoundVolumeInput(text, previous)`（範囲の外は端へ、小数は四捨五入、空・数でなければ直前の値）・`resolveStoredSoundVolume(text)`（正しくなければ100）・`formatStoredSoundVolume(value)`・`toSoundVolumeRatio(value)`（0〜1）。
        *   `SoundVolumeSettings`・`SoundVolumeStorage`：手本（`js/vector/core/FreehandToleranceSettings.js`・`js/vector/io/FreehandToleranceStorage.js`）と同じ形。キーは `oz-vector-editor.soundVolume`。例外を投げない。
        *   テスト：手本のテストと同じ観点（往復・壊れた値・範囲外・保存先の例外・`clear`・変わったときだけ通知）と、割合。

*   [x] タスク9: 音量をオプションバーに出し、エンジンと全消去につなぐ
    *   **監査** : あり（全消去の手順に保存先を足すため）
    *   **対象ファイル** :
        *   `./js/sound/palette/SoundVolumeField.js` : 新規
        *   `./js/sound/SoundEditorSetup.js`・`./js/main.js`・`./js/common/edit/SavedDataEraser.js`・`./index.html` : 更新
        *   `./js/common/core/FocusKeyYieldRules.js` : 更新（`TEXT_INPUT_TYPES` の JSDoc だけ）
        *   `./test/sound/palette/SoundVolumeField.test.js` : 新規
        *   `./test/common/edit/SavedDataEraser.test.js` : 更新
    *   **作業内容** :
        *   `index.html`：サウンドの2行目に `<div id="sound-volume-group" class="toolbar-group">`（「音量:」・`#sound-volume-slider`・`#sound-volume-number`・「%」）を置く。その行の直前のコメントと、「各行の幅の見積もり」のサウンドの行を直す。数字の欄は `user-select: text` の一覧に加え、増減のつまみを消す（理由をコメントに書く）。
        *   `SoundVolumeField(rootElement, { onInput })`：スライダーの `input` と数字の欄の `change` で `onInput(文字列)`。`render(value)` は、数字の欄にフォーカスがある間は数字を書かない。`change`・`blur` で最後に表示した値を書き戻す。スライダーはポインタで動かした後だけ `blur()`（キーボードで動かしたときは残す）。数字の欄は `Enter` で `blur()`。理由は `ShapeOpacityField` と同じ項目の形で JSDoc に書く。
        *   `FocusKeyYieldRules`：`TEXT_INPUT_TYPES` の JSDoc の「今当たるのは図形のパネルの不透明度のスライダー」に、サウンドの音量のスライダーを足す。判定は変えない。
        *   組み立て：`SoundVolumeStorage` → `SoundVolumeSettings(load())` → エンジンへ1回渡す。`onChange` で、エンジンへ渡す・保存・表示。返す口に `soundVolumeStorage` を足す。
        *   `SavedDataEraser`：`soundVolumeStorage` を、消す順の最後（`editorModeStorage` の次）に足す。型・クラスの JSDoc（消す範囲・消す順・失敗の扱い・残ったとき）も直す。`main.js` で注入する。
        *   テスト：スライダー・数字の欄・書き戻し・`blur` の条件・`Enter`。`SavedDataEraser` は、消す順・偽を返したときの失敗・依存の検査に音量を足す。

*   [x] タスク10: 足す手順の JSDoc と `README.md` を今の形に直す
    *   **監査** : なし（コメントと図だけ）
    *   **対象ファイル** :
        *   `./js/common/core/SoundFileRules.js` : 更新（`SOUND_EXTENSIONS` の JSDoc だけ）
        *   `./README.md` : 更新（フォルダの図に `oz/` を1行）
        *   `./js/common/io/EditorModeStorage.js` : 更新（先頭の責務定義の保存先の一覧だけ）
        *   `./js/vector/io/PngSizeStorage.js` : 更新（先頭の責務定義の保存先の一覧だけ）
    *   **作業内容** :
        *   音の種類を足すときに書き足す所へ、`edit/SoundPlayRules.js`（押せるボタンと `Space` の動き）・`edit/SoundLoader.js`（エンジンに渡す値の作り方）・`edit/SoundChipInspector.js`（調べる種類）と、`KIND_LABELS` の `se`・`song` の扱いを足す。
        *   `README.md` の図に「`oz/` — OZ Engine の音の部分の写し（編集しない）」を足す。
        *   `EditorModeStorage`・`PngSizeStorage` の責務定義の「localStorage のAPIを呼ぶのは io/ の保存先（…）だけ」の括弧の一覧に、`SoundVolumeStorage`（`js/sound/io/`）を足す。コードと、ほかの文は変えない。

*   [x] タスク11（最終固定タスク）: 開発資料 `PROJECT_ARCHITECTURE.md` への反映
    *   **監査** : なし（資料の反映。全タスクの後の通しの監査で見る）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新（このタスクだけは、資料の書き換えの明示的な例外）
    *   **作業内容** :
        *   「開発資料の更新予定」（各タスクで追記した分を含む）を見直し、資料の冒頭の記載基準に従って今の形だけを書く。REQの【固定タスク】が挙げた所（1章の図の `oz/`、エンジンを呼ぶ唯一のファイル、鳴っている音の状態の持ち主、3章の「エンジンとの約束」「テストを置かないもの」）を必ず見直す。Phaseの番号・経緯は書かない。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 鳴らす規則 `SoundPlayRules` を作る
*   **作業内容** :
    *   `js/sound/edit/SoundPlayRules.js`（新規、import なし・状態なし）を作り、タスクに挙げた型・定数・関数を `export` した。型は、ほかに `SoundPlayTarget`・`SoundPlayButtons`・`SoundRowMark`・`SoundPlayerState`・`SoundPlayView` を同じファイルに定義した。
    *   `resolveSoundPlayView` の `player` は `{ loopingSound, isLoading, unreadableSound }`（タスク4の `getState()` の形）。
    *   `inspection` は `sound.kind` が `chip` のときだけ見る。知らない `kind` の `resolveSoundActivation` は `once`（ボタンに合わせた）。
    *   `test/sound/edit/SoundPlayRules.test.js`（新規、11件）。`node --test` は8286件すべて合格、`node tools/check-rules.js` は違反0件。

### タスク2: 種類と誤りを調べる `SoundChipInspector` を作り、`SoundLibrary` に消去中の値を足す
*   **作業内容** :
    *   `SoundLibrary.getState()` と型 `SoundLibraryState` に `erasing` を足した。ほかの動きは変えていない。
    *   `js/sound/edit/SoundChipInspector.js`（新規、実行時の import なし）を作った。`update()` は調べ終わり（または働けなくなった時）に解決する Promise を返す。調べている間に呼ぶと同じ Promise を返し、調べ始めは次のマイクロタスク。
    *   `request(id)` は、結果を消して通知した後、自分で `update()` も呼ぶ。指定した音は、結果が1件決まるまで最優先。
    *   読んでいる間に差し替わって中身が一覧より古くなったときは、覚えず・通知せずに読み直す。
    *   `test/sound/edit/SoundChipInspector.test.js`（新規）と、`SoundLibrary.erase.test.js` の `erasing` の1件を足した。`node --test` は8301件すべて合格、`node tools/check-rules.js` は違反0件。

### タスク3: 描かれるまで待つ `PaintWait` と、ロードする `SoundLoader` を作る
*   **作業内容** :
    *   `js/sound/core/PaintWait.js`（新規、import なし）の `createPaintWaiter({ requestFrame, setTimer })` を作った。`setTimer` は `(callback, 遅延ミリ秒)` の形で呼ぶ（枠の後に0、枠が来ないとき用に100）。組み立てでは `(callback) => requestAnimationFrame(callback)` と `(callback, ms) => setTimeout(callback, ms)` のように関数で包んで渡す。
    *   `js/sound/edit/SoundLoader.js`（新規）を作った。`SoundPlayRules` から `isSameSoundKey` を import する。中身の種類は `readContent` の戻り値の `kind` を使う。
    *   後に始めたロードに置き換わったロードは、終わっても控えず `'dropped'` を返す（相乗りした呼び出しも同じ結果）。
    *   `test/sound/core/PaintWait.test.js`（新規、2件）と `test/sound/edit/SoundLoader.test.js`（新規、13件）を足した。`node --test` は8316件すべて合格、`node tools/check-rules.js` は違反0件。

### タスク4: 鳴らす手順 `SoundPlayer` を作る
*   **作業内容** :
    *   `js/sound/edit/SoundPlayer.js`（新規）を作った。`SoundPlayRules` のほか、名前の定数 `SOUND_NAME` を `SoundLoader.js` から import する。
    *   `engine` は `playOnce`・`stopOnce`・`playLoop`・`stopLoop` だけを使う。`loader` は `isLoaded`・`load` を使う。
    *   `handleLibraryChange()` は状態が変わったときだけ通知する。全消去中は、何も鳴らしていなくても[止]を呼ぶ（通知はしない）。`stopAll()` はいつも通知する。
    *   読み出せなかった音の控えは、受けた鳴らす・流す・止めるの操作（調べを待つ `Space` を含む）と、一覧から消えたときに消す。押せないボタン・誤りの音の `Space` では消さない。
    *   `test/sound/edit/SoundPlayer.test.js`・`SoundPlayer.race.test.js`（新規、計35件。ロードは本物の `SoundLoader` を通す）。`node --test` は8351件すべて合格、`node tools/check-rules.js` は違反0件。

### タスク5: エンジンを包み、組み立て・キー・モードの切り替えにつなぐ
*   **作業内容** :
    *   `js/sound/io/SoundEngine.js`（新規）の `createSoundEngine()` が、7つの口だけを返す。
    *   `SoundEditorSetup.js` でエンジン・`createPaintWaiter`・`SoundLoader`・`SoundChipInspector`・`SoundPlayer` を生成してつなぎ、`toggleSoundPlay`・`cancel`（`stopAll()`）・返す口の `leave()` を足した。`soundPlayer.onChange` の購読はまだ無い（画面に出すタスクで足す）。
    *   `KeyboardShortcuts.js` に、サウンドだけの `Space` のエントリと省ける値 `preventsDefaultWhenSkipped` を足した。
    *   `main.js` の `leaveHandlers[EDITOR_MODE.SOUND]` で `soundEditor.leave()` を呼ぶ。
    *   `PROJECT_ARCHITECTURE.md` の `import-rules` の表に `js/sound/io/SoundEngine.js -> oz/sound.js` の1行を足した。
    *   `KeyboardShortcuts.keydown.test.js` に `Space` の確認を足した。`node --test` は8355件すべて合格、`node tools/check-rules.js` は違反0件。

### タスク6: 一覧に印とダブルクリックを足す
*   **作業内容** :
    *   `SoundPalette.js` に、流れている印「▶」（`.sound-row-playing`）・誤りの札（`.sound-row-error`）・`renderMarks(marks)`・`mousedown` でのダブルクリックの見分け（`onActivate`・`isDoublePress` の注入）を足した。`marks` は `Map`（音の識別子 → 印）。`KIND_LABELS` に `se`・`song` を足した。
    *   `SoundEditorSetup.js` で、`resolveSoundRowMark` から印を作る関数を置き、`renderSound` では `render`、`soundPlayer.onChange`・`soundInspector.onChange` では `renderMarks` へ渡す。
    *   `DoublePressRules.js` は先頭のコメントの使い手だけを直した。`index.html` は行の印の見た目の2ルールだけを足した。
    *   `SoundPalette.test.js` に印とダブルクリックの確認を足した。`node --test` は8361件すべて合格、`node tools/check-rules.js` は違反0件。

### タスク7: 中央にボタン・状況・誤りの理由を出す
*   **作業内容** :
    *   `index.html` の `#sound-detail` を、ボタンの帯 `.sound-play-bar`・状況の1行 `#sound-play-status`・スクロールする `.sound-detail-scroll`（案内・名前・種類・誤り・覚え書き）の作りにした。`.sound-detail` は `overflow: hidden`、`.sound-detail-body` は `margin: 0 auto`。
    *   `SoundDetailView.js` のコンストラクタに `{ onPlayOnce, onToggleLoop, onPlaySeam, onStop }` を足し、`render(state, memo, playView)` にした。文字は変わったときだけ書き、選んだ音の `id` が変わったらスクロールを0にする。`KIND_LABELS` に `se`・`song` を足した。
    *   `SoundEditorSetup.js` に、`resolveSoundPlayView` で値を作る `renderDetail` を置き、`renderSound`・`soundDetail.onChange`・`soundInspector.onChange`・`soundPlayer.onChange` から呼ぶ。
    *   `SoundDetailView.test.js` にボタン・状況・誤り・描き直しの確認を足した。`node --test` は8365件すべて合格、`node tools/check-rules.js` は違反0件。

### タスク8: 音量の値の決まり・今の値・保存先を作る
*   **作業内容** :
    *   `js/sound/core/SoundVolumeRules.js`（範囲0〜100の整数・初期値100・入力の直し方・保存の文字列の形・割合 `toSoundVolumeRatio`）、`js/sound/core/SoundVolumeSettings.js`（`getVolume`・`applyInput`・`onChange`）、`js/sound/io/SoundVolumeStorage.js`（`load`・`save`・`clear`、キー `oz-vector-editor.soundVolume`）を足した。
    *   `PROJECT_ARCHITECTURE.md` の `import-rules` の表の `js/sound/io/`・`js/sound/core/` の2行を書き換えた。
    *   テスト3ファイルを足した。`node --test` は8384件すべて合格、`node tools/check-rules.js` は違反0件。

### タスク9: 音量をオプションバーに出し、エンジンと全消去につなぐ
*   **作業内容** :
    *   `js/sound/palette/SoundVolumeField.js`（スライダー `input`・数字の欄 `change` を `onInput` へ、`render`、書き戻し、ポインタ操作後と `Enter` の `blur()`）を足した。
    *   `index.html` のサウンドの2行目に `#sound-volume-group` を置き、数字の欄の文字の選択の許可と、増減のつまみを消す指定を足した。行の直前のコメントと幅の見積もりを直した。
    *   `SoundEditorSetup` で保存先・今の値・欄を作り、エンジンへ起動時に1回と変更のたびに渡し、変更のたびに保存と表示をする。返す口に `soundVolumeStorage` を足した。
    *   `SavedDataEraser` の消す順の最後に `soundVolumeStorage` を足し、`main.js` で注入した。`FocusKeyYieldRules` は `TEXT_INPUT_TYPES` の JSDoc だけ直した。
    *   `SoundVolumeField.test.js` を足し、`SavedDataEraser.test.js` に音量を足した。`node --test` は8394件すべて合格、`node tools/check-rules.js` は違反0件。

### タスク10: 足す手順の JSDoc と `README.md` を今の形に直す
*   **作業内容** :
    *   `SoundFileRules.js` の `SOUND_EXTENSIONS` の JSDoc の、音の種類を足すときに書き足す所に、`edit/SoundPlayRules.js`・`edit/SoundLoader.js`・`edit/SoundChipInspector.js` を足し、`KIND_LABELS` の `se`・`song` はファイルの種類でないことを書いた。
    *   `README.md` のフォルダの図に `oz/` の行を足した。
    *   `EditorModeStorage.js`・`PngSizeStorage.js` の責務定義の保存先の一覧に `SoundVolumeStorage` を足した。
    *   変更はコメントと図だけ。`node --test` は全件合格、`node tools/check-rules.js` は違反0件。

### タスク11（最終固定タスク）: 開発資料 `PROJECT_ARCHITECTURE.md` への反映
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` を更新した。1章の図に `oz/` を足し、`js/sound/` の行と `io/` の役割の説明に音のエンジンを足した。`edit/` の役割の説明に音を鳴らす手順を足した。`edit/` 内の import の形に `SoundPlayer`・`SoundLoader` の分を足した。
    *   2章に、責務の持ち主を5行足した（`SoundEngine`・`SoundPlayer`・`SoundLoader`・`SoundChipInspector`・音量の値の決まり）。
    *   3章の「テストを置かないもの」に `js/sound/io/SoundEngine.js` を、「エンジン（OZ Engine）との約束」に音のエンジンの写しの項を足した。
    *   3章の「ファイルの一覧と責務」のコマンドを、`oz/` を含まない形に直した（`git ls-files "*.js"` のままだと `oz/src/` の先頭3行を表示し、憲法3章に反するため）。
    *   import の表は、タスク5・タスク8で足した行のままで、変えていない。
    *   `node --test` は8394件すべて合格、`node tools/check-rules.js` は違反0件。

### 修正タスク: 通しの監査の指摘と、動作確認の記録
*   **作業内容** :
    *   全11タスクの後の通しの監査の結果は「要修正」（開発資料の軽微な指摘3件。コードの指摘は無し）。次の3か所の文を削った（`PROJECT_ARCHITECTURE.md`）。
        *   「音のエンジンの写し」の項の「使うのは `oz/sound.js` だけ。」（1章の図と重複）。
        *   `SoundEngine.js` の責務の持ち主の行の「（判断・状態を持たない）」。
        *   `SoundChipInspector.js` の責務の持ち主の行の「（ページを開いている間だけの控え）」。
    *   `js/sound/edit/SoundPlayer.js` の `handleLibraryChange` の中の `isListed`・`isGone` に JSDoc を付けた（処理は変えていない）。
    *   発注者の指示（2026-12-24）「クローズ終了まで完全に自動で進める。承認は自動でOK。質問は推奨で対応」により、発注者のテストプレイを待たずに進めた。代わりに、実装統括AIがアプリの内蔵ブラウザ（新品の保存先。発注者の作業データとは別）で確かめた。音の開始・停止は Web Audio の `AudioBufferSourceNode` の `start`・`stop` の呼び出しの記録で確かめたもので、**耳では聞いていない**。
*   **内蔵ブラウザで期待どおりだった項目** :
    *   種類の札（効果音・曲・WAV・MP3）、誤りの札、誤りの理由の表示（`.chip.json` の値の誤り・JSON として読めない物）と、理由の文を選択できること。理由・長い覚え書きの有無でボタンの位置が変わらないこと。
    *   「1回鳴らす」「ループで流す」「つなぎ目を聞く」「止める」、行のダブルクリック、`Space`・`Esc`・`↓`→`Space`。押し直すと前の音を止めてから鳴り直すこと。曲・wav・mp3 のループとつなぎ目（終わりの3秒手前から。3秒より短い音は頭から）。
    *   6MB の mp3 の「読み込み中…」と、読み込み中の停止・`Esc`・別の音への切り替え。2回目は読み込み直さないこと。
    *   誤りのある音で `Space` を押しても何も起きず、流れている音が残ること。
    *   流している音の差し替え・削除、プロジェクトの切り替え、モードの切り替えで止まること。切り替えた先の同じ名前の音は、その音自身の中身で鳴ること。
    *   メニューを開いている間の `Space`・`Esc`、🗑のダブルクリックで音が始まらない・止まらないこと。
    *   音量（スライダー・数字の欄・範囲の外の値・空・直後のキー操作）と、ページを開き直しても残ること。
    *   ページを開き直した直後の、最初のダブルクリックと最初の `Space`（音を選んだ後）で再生が始まること。
    *   キャラクターエディタの `Space`・`Esc` で音の動作が起きないこと、ベクターエディタの `Space`＋ドラッグの画面移動が今までどおりなこと。
    *   「保存データをすべて消去する」は確認の文を見てキャンセルした（音が残り、流れたままなこと）。**実際の消去は画面では行っていない**（自動テストだけ）。
    *   コンソールの404は、起点のコミットから変わっていない `asset/` の未作成アイコンの分だけで、今回の変更によるエラーは無い。

## 5. 懸念事項・要確認ポイント
* **REQに書かれていないので計画で決めた所**（違っていれば、タスク1の前に直す）
    *   調べている途中に `Space`・ダブルクリックを受けたとき、前に鳴っていた音はすぐには止めず、誤りが無いと分かってから止める。「誤りのある音では、鳴っている音もそのまま」を守るため。
    *   mp3・wav・調べ終わった `.chip.json` は、押したときにすぐ前の音を止めてから読む。このため、中身を取り出せなかったときは、前の音は止まったままになる。
    *   中身を取り出せなかった `.chip.json` は、鳴らす3つのボタンは押せないまま。`Space`・ダブルクリックは、もう一度調べてから鳴らす。
    *   「音の中身を読み出せませんでした」は、読み出せなかった音を選んでいる間だけ出す。読んでいる間に別の音を選んだときは、その音に戻ると出る。
    *   読み込み中に、同じ音の `Space` をもう一度押しても取りやめにはならない（取りやめるのは「止める」・`Esc`）。「ループで流す」も同じ。
    *   鳴らす要求を受けた後に音のファイルの読み込み・削除が始まっても、その要求は続ける（その音が差し替わる・消えるときは鳴らない）。
    *   エンジンに置く音は1つだけなので、2つの曲を交互に鳴らすと、そのたびにロードし直す（同じ音を続けて鳴らすときはし直さない）。
    *   音量は整数だけ（小数は四捨五入）。
    *   別のタブで同じ音を差し替えたときは、このタブの一覧が古いままなので、ページを開き直すまでその音は鳴らないことがある（要求は終わり、「読み込み中…」は消える）。画面に知らせは出さない。
* **エンジンの使い方で、資料だけでは確かめられない所**：`AudioContext` は最初のロードのときに作られ（21章「AudioContext」）、このアプリでは最初の操作の後にロードが始まる。読み込みを待ってから `playSe`・`playBgm` を呼ぶので、入力への反応の「中」では呼ばない。資料は「入力より前の分は捨てる」と書いており、入力の後なら鳴る読み方にした。最初の1回が鳴らなければ、回避策を書かずに止めて報告する。
* **既知の割り切り（REQの【今回やらないこと】）**：壊れた mp3・wav は無音のままで、「ループで流す」の印が出ることがある。
* **`#sound-list` の行と▾の一覧**：プロジェクトの一覧（▾）を開いている間も、`Space` は選んでいる音を鳴らす（今の `↑`・`↓` と同じ。REQが▾について決めているのは `Esc` だけ）。
* **数字の欄・スライダーにキーボードでフォーカスしている間**は、`Space`・`Esc`・`↑`・`↓` は欄の操作になる（`FocusKeyYieldRules` の今の決まり）。
* **【関係する範囲】の外で読んだ物と理由**：`js/vector/core/InputTracker.js` と `js/character/core/CharacterInputTracker.js` の `Space` の `keydown`・`keyup`（ボタンの `click` が止まるか）、`js/common/core/EditorModeState.js`・`js/common/wiring/EditorModeWiring.js`・`js/common/palette/EditorModeMenu.js`・`js/common/core/EditorModeRules.js`（モードの合図と、一覧を開いている間の `Esc`）、`js/common/core/SoundFileRules.js`（種類を足す手順）、`js/common/palette/MenuBar.js` の `blur` の所と `js/common/core/MenuBarRules.js` の一部（メニューの後のフォーカス）、`js/vector/core/FreehandToleranceSettings.js`・`js/vector/palette/OptionBarFreehandGroup.js`（値の持ち方と欄の書き戻しの手本）、`js/vector/palette/CanvasPalette.js` の全消去の確認の文（音量を足すと文も変える必要があるか）、`tools/check-rules.js` の `checkImports` まわり（`なし` の行と、同じフォルダのファイルの行を一緒に書けるか）、前の作業のRES（書き方）。`oz/src/`・`oz/SETUP.md`・`_log/dir/`・`_doc/` は読んでいない。
* **発注者の確認が未実施**：発注者のテストプレイで必ず確かめること（`node --test` では確かめられない。内蔵ブラウザで確かめた分は4章の修正タスク。耳では聞いていないので、音の聞こえ方はどれも確かめていない）
    1.  ページを開き直した直後の、最初のクリック（ボタン・ダブルクリック）と、最初の `Space` で鳴ること。発注者の Chrome で、ページを開いた直後の最初の1回が聞こえること。
    2.  次のそれぞれで、1回鳴らす・ループで流す・つなぎ目を聞く・止める・音量：効果音の `.chip.json`（ループとつなぎ目は押せない）、曲の `.chip.json`（`oz/ENGINE_API.md` 28章の例をファイルにした物）、wav（`D:\ozlab\battlitaire\assets\sounds\`）、mp3（`D:\ozlab\battlitaire\assets\bgm\`。6MBの物を含む）。実際に音が聞こえること、押し直しで重ならずに聞こえること、曲・wav・mp3 のループとつなぎ目の聞こえ方、音量の聞こえ方（鳴っている間の変化を含む）、効果音・曲・wav・mp3 の音質、止めたときの聞こえ方も。
    3.  流している途中で、別の音を鳴らす・同じ名前で落とし直す・削除・モードの切り替え・プロジェクトの切り替え・全消去。長い曲の読み込み中に、止める・`Esc`・別の音を鳴らす。長い曲で、画面が止まる前に「読み込み中…」が目に見えること。
    4.  誤りのある `.chip.json`・JSON として読めない `.chip.json` の印と理由（文を選んで `Ctrl`＋`C` でコピーできること）。直して落とし直すと、印と理由が消えること。
    5.  長い覚え書き・長い誤りの理由のある音とない音を行き来しても、ボタンの位置が動かないこと。「ループで流す」の押し込みで隣のボタンが動かないこと。
    6.  `.chip.json` がたくさんあるときに、一覧の種類が順に出て、その間も行を選ぶ・ダブルクリックで鳴らすができること。
    7.  ボタンを押した直後・マウスで音量を動かした直後の `Space`・`↑`・`↓`。`Space` を押し続けても繰り返し鳴らず、画面も送られないこと。`Tab` で「ループで流す」にフォーカスして `Space` を押したとき、流す・止めるが2回働かないこと。
    8.  メニュー・モードの一覧・プロジェクトの一覧（▾）を開いているときの `Esc` が閉じるだけで、音が止まらないこと。🗑をダブルクリックしても鳴らないこと。
    9.  音量がページを開き直しても残ること、全消去で100に戻ること。「保存データをすべて消去する」を実際に行ったときに、音が止まり、ページが読み込み直された後の音量が100になること。
    10. ベクターエディタ・キャラクターエディタの見た目と、`Space` での画面の移動・`Esc` が変わらないこと。
* **`Tab` と `Space`**：`Tab` で「止める」にフォーカスして `Space` を押すと、「止める」ではなく選んでいる音の鳴らす操作が働く（`Enter` なら止まる。設計どおり）。
* **`.chip.json` の中身が JSON の文字列だけのとき**：エンジンの `chipInfo` にパスとして渡る（まれで、実害は小さい。今回は直していない）。
* **タスク1の注意点**：`SoundPlayRules` は、調べた結果の `revision` を比べない。呼ぶ側は、今の一覧の `revision` と同じ結果だけを渡し、古い結果は `null` にする。中身が一覧より新しいと分かった `'outdated'` は例外で、一覧が追いつくまで渡す（`null` にすると、待っている要求が終わらない）（型 `SoundInspection` の JSDoc に書いた）。
* **タスク2で決めた所（計画に無い）**：読み始める前の一覧より中身の `revision` が古いとき（別のタブが古い一覧のまま差し替えたときに起こり得る）は、読み直しを繰り返さないように `'unreadable'` として覚える。`request` か次の差し替えで調べ直す。
* **タスク4の注意点**：`SoundChipInspector.request(id)` は、結果を消す通知を同期で呼ぶことがある。待っている要求を控えてから呼び、通知で結果が `null` のときは待ち続ける。モードの外・読み込み中・全消去中は、`request` しても調べない（`update()` が次に呼ばれるまで待つ）。
* **タスク3の注意点**：
    *   `SoundLoader.load` は、エンジンの `load` の reject と値を作る例外（`JSON.parse`・`createObjectUrl`）を呼び出し元へ渡すので、`SoundPlayer` で受ける。相乗りした呼び出しにも同じ reject が伝わる。
    *   同じ音への相乗りは、呼んだ時点でエンジンのロードが始まっている場合だけ。読み取り・描画待ちの段階の要求には相乗りしないので、`SoundPlayer` は前の要求の `isStillNeeded` が偽になるようにしてから次の `load` を呼ぶ。
    *   エンジンの `load` は読み込みの失敗でも解決する（20章「読み込みの失敗」）ので、壊れた音も「入っている音」として覚える。差し替えれば `revision` が変わり、ロードし直す。
    *   `PaintWait` が実際に表示の後で進むか（「読み込み中…」が止まる前に出るか）は `node --test` では確かめられないので、長い曲で目視する。
* **タスク4の注意点**：
    *   `SoundPlayer.handleLibraryChange()` は状態が変わらなければ通知しないので、`renderSound` の先頭で呼んでも、`onChange` からの描き直しは繰り返さない。これを「いつも通知する」に変えると再帰になり得る。
    *   `SoundPlayer` は一覧と調べた結果の変化を自分では知らない。組み立てで `handleLibraryChange()`・`handleInspectionChange()` をつなぎ、モードを離れるときに `stopAll()` を呼ぶ（タスク5）。
    *   `handleInspectionChange()` は処理中かを見ない（処理中になる前に受けた要求は続けるため）。
* **タスク5の注意点**：
    *   ブラウザでの動作は未確認。最初の操作が `Space` のときとクリックのときの両方で鳴ること、モードの切り替えで止まることを目視する。画面のボタンはまだ無いので、この時点で鳴らせるのは `Space` と `Esc` だけ（`.chip.json` は `Space` で調べてから鳴る）。
    *   `renderSound` の先頭の `handleLibraryChange()` → `soundInspector.update()` の呼び出しは、後のタスクで描画を足すときも残す。
* **タスク6の注意点**：
    *   ブラウザでの見た目と動作は未確認。▶・「誤り」の札の見え方、長い名前の行、ダブルクリックで札の文字が選択されないことを目視する。
    *   中央の表示（`SoundDetailView`）の `KIND_LABELS` はまだ `se`・`song` を持たない。中央の表示を足すタスクで揃える。
    *   行の子要素の並びは［名前］［▶］［誤り］［種類］［🗑］。テストは位置で参照している。
* **タスク7の注意点**：
    *   ブラウザでの見た目と動作は未確認。長い覚え書き・誤りの理由のある音とない音を行き来してもボタンが動かないこと、「ループで流す」の押し込みで隣のボタンが動かないこと、誤りの理由を選んでコピーできること、ウィンドウを狭めたときの帯の折り返しを目視する。
    *   帯のボタンは `.tool-btn` の見た目のまま（普段は枠も地も無い）。状況の文は、読み出せなかったときも薄い文字の色（知らせの色は誤りの理由だけ）。状況の1行の高さは20pxを直接書いた（合うカスタムプロパティが無い）。
    *   `SoundDetailView` は `palette/` なので、`playView` の型は `import()` で参照せず JSDoc に直接書いた（検査が型参照も import と数える）。`SoundPlayView` の形を変えるときは両方を直す。
* **タスク8の注意点**：
    *   3つのファイルは、まだ組み立て・全消去につないでいない（タスク9）。保存は `SoundVolumeSettings.onChange` から組み立てが `save(getVolume())` し、エンジンへは `toSoundVolumeRatio` を通して渡す。
    *   `toSoundVolumeRatio` は、正しくない値を初期値（割合1）とみなす。
* **タスク9の注意点**：
    *   ブラウザでの見た目と動作は未確認。数字の欄の増減のつまみが出ないこと、`Enter` で確定した後とマウスでスライダーを動かした直後に `Space`・`↑`・`↓` が画面の操作になること、キーボードの矢印でスライダーを続けて動かせること、再読み込み後に値が残ることを目視する。
    *   `Enter` は `keydown` で `blur()` し、値の確定はブラウザが `blur` の前に出す `change` に任せている（偽の要素のテストではこの順は確かめられない）。
    *   スライダーの範囲は `index.html` に書かず、`type=range` の既定（0〜100）を使っている。`SoundVolumeRules` の範囲を変えるときは、欄に `min`・`max` を当てる必要がある。
    *   幅の見積もりの約245pxは計算で出した値（実測していない）。
*   **タスク10の注意点**：
    *   計画の対象に無かった2ファイル（`EditorModeStorage.js`・`PngSizeStorage.js`）のコメントを、発注者の「質問は推奨で対応」の指示に沿って足した（動きは変わらない）。
    *   localStorage を呼ぶ保存先の一覧は、この2ファイルの責務定義に二重に書いてある。保存先を足すときは両方を直す。
*   **タスク11の注意点**：`js/` の外に `.js` を置くフォルダを足すときは、`PROJECT_ARCHITECTURE.md` 3章の「ファイルの一覧と責務」のコマンドのパス指定にも足す（`oz/` は足さない）。
