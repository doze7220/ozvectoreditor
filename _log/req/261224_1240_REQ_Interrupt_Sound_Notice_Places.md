# 作業指示書 REQ: Interrupt : サウンドの知らせを出す場所の直し
* ルール: `./PROJECT_CONSTITUTION.md`

## 【作業手順（厳守事項）】
本プロンプトは「サウンドの知らせを出す場所の直し」のInterruptである。必ず以下の順序で作業を行うこと。

1. ルール（`PROJECT_CONSTITUTION.md`）を熟読・把握すること。
2. 本REQの【今の実装】・【関連する責務】を把握すること。作業に必要な責務情報はすべてここに記載されている。開発資料（`PROJECT_ARCHITECTURE.md`）は、記載外の責務を確認する必要が生じた場合にのみ参照すること。
3. 対象のコードを読み、【今の実装】・【関連する責務】に**記述されている内容と実コードが矛盾する**場合は、修正に着手せず、相違点を報告して指示を待つこと。記述にない事項の存在は相違とみなさない。
4. 相違がなければ、【実装要件】に従ってソースコードの修正を実行すること。
5. 修正が完了したら、`node --test` が `fail 0`、`node tools/check-rules.js` が `検査に合格（違反 0 件）` になることを確かめること。
6. Interrupt作業レポートテンプレート（`./_log/TEMPLATE_RES_Interrupt.md`）を元に、作業レポート（`./_log/res/YYMMDD_HHMM_RES_Interrupt_Sound_Notice_Places.md`）を新規作成して出力すること。RES冒頭に、参照元REQのファイル名（`261224_1240_REQ_Interrupt_Sound_Notice_Places.md`）を必ず記載すること。
7. 開発資料（`PROJECT_ARCHITECTURE.md`）の内容に影響がある場合は、資料本体は修正せず、その旨を作業レポートの『開発資料の更新予定』欄に明記すること。
8. すべての作業が完了したら、チャットにて「実装が完了しました。ビルド・動作確認をお願いします」と報告すること。

## 【目的】
サウンドに関わる2つの問題を、利用者がその場で分かるようにする。
1. 音の保存先を開けないとき、サウンドの右のパネルに何も出ず、音が消えたように見える。
2. プロジェクトは消せたが中の音の記録だけ消せなかったとき、知らせがサウンドの右のパネルにだけ出て、削除の操作をしたベクターエディタでは見えない。

## 【今の実装】（現場設計が実コードと、ブラウザでの再現で確かめた事実）
* **保存先を開けないとき**
  * `js/sound/edit/SoundLibrary.js` の `getState().issue` は `'unavailable'` になる。なるのは次の3つの場合：音の保存先を開けない・読めない／キャンバスの保存先が使えない（`#effectiveIssue`）／保存データの消去に失敗した後（`failErase`）。
  * `js/sound/palette/SoundPalette.js` は `issue` を読んでいない。知らせの欄は `#sound-notice` の1つだけで、`notice`（読み込みの結果・削除と消去の失敗）に使っている。
  * 手本：`js/vector/palette/CanvasPalette.js` と `js/character/palette/CharacterPalette.js` は、`issue` 用の欄（`#canvas-notice`・`#character-notice`）を知らせの欄と別に持ち、文の表 `ISSUE_MESSAGES` をパレットの中に置き、`render` のたびに文と `hidden` を書く。欄の見た目はどれも `.canvas-notice`。
* **プロジェクトの削除**
  * プロジェクトを消せる所は、ベクターエディタのキャンバスの一覧の、プロジェクトの行の🗑だけ（キャラクターエディタとサウンドには、プロジェクトの🗑が無い）。
  * 音の記録を消すのは `SoundLibrary.deleteNodeWithSounds`。注入の `deleteNode` の成功の後、`deleteSounds` に失敗すると、知らせ `projectSoundsDeleteFailed` を立てる。この時点で、開くキャンバスの切り替えは終わっている。
  * ベクターエディタの右のパネルの欄 `#canvas-file-notice` は、`js/common/edit/CanvasFileOperations.js` の `#notice`（`getState().fileNotice`）を出す。ほかの持ち主が知らせを出す口の手本は `reportSavedDataEraseFailed()`。`#notice` は、次のファイル操作の開始時と、開いているキャンバスが切り替わったときに消える。
  * `js/sound/SoundEditorSetup.js` の `createSoundEditor` は `canvasFileOperations` を受け取っていて、`SoundLibrary` への注入もここで行う。

## 【実装要件】

### 要件1：サウンドの右のパネルに、保存先を開けないことを出す
* `index.html`：`#sound-list` と `#sound-notice` の間に、`<p id="sound-issue-notice" class="canvas-notice" hidden></p>` を足す。直前の HTML のコメント（サウンドの右のパネルの列の説明）の、知らせの欄の記述も今の形に直す。
* `js/sound/palette/SoundPalette.js`：
  * 文の表 `ISSUE_MESSAGES` を足す。`unavailable` の文は次のとおり（上の3つの場合のどれでも正しい文にしてある。変えない）。
    > 音をブラウザに保存できません。音の読み込みはできず、前に読み込んだ音が一覧に出ないことがあります。
  * `render` で、`state.issue` の文を `#sound-issue-notice` に出す。問題が無い・表に無い値なら空にして隠す。出し方（`Object.hasOwn` での引き方・`textContent`・`hidden`）は `CharacterPalette` に合わせる。
  * `#sound-notice` の出し方は変えない。2つは独立で、両方あれば両方出る（例：保存データの消去に失敗した後）。
  * `SoundPaletteState` に `issue` を足し、要素の検査・ファイル先頭の責務定義など、欄を挙げている説明を今の形に直す。
* `SoundLibrary` の `issue` の決め方と、読み込み・削除の受理は変えない。

### 要件2：音の記録を消せなかったことを、ベクターエディタの右のパネルにも出す
* `js/common/edit/CanvasFileOperations.js`：
  * 知らせの種類 `projectSoundsDeleteFailed` を `FileNotice` に足す（`fileName` は `null`、`skippedCount` は `0`）。
  * 知らせを出す口 `reportProjectSoundsDeleteFailed()` を、`reportSavedDataEraseFailed()` と同じ形で足す（同期。`busy` に触れない。消える条件もほかの知らせと同じ）。クラスの JSDoc「通知の持ち方と解除条件」にも足す。
* `js/vector/palette/CanvasPalette.js`：`FILE_NOTICE_MESSAGES` に `projectSoundsDeleteFailed` を足す。文は `SoundPalette` の同じ種類の文と同じにする。
  > プロジェクトは削除しましたが、中の音を削除できませんでした。残った音は一番目のプロジェクトに表示されます。
  * 文を二重に持つことになるので、変えるときは両方を揃えることを、`CanvasPalette` と `SoundPalette` の両方の表の JSDoc に書く。
  * `FileNotice` の typedef は `CanvasFileOperations` と二重定義なので、両方を揃える。
* `js/sound/edit/SoundLibrary.js`：
  * コンストラクタの依存に `reportProjectSoundsDeleteFailed: () => void`（プロジェクトの中の音の記録を消せなかったことを、削除の操作をした画面へ知らせる口）を足す。
  * `deleteNodeWithSounds` で `projectSoundsDeleteFailed` を立てるときに、1回だけ呼ぶ。ほかの場合（成功・プロジェクトを消せなかった・フォルダ）は呼ばない。
  * この口が例外を投げても、`console.warn` だけにして、戻り値（`true`）と処理中の解除を変えない（公開メソッドは reject しない決まりのため）。
  * サウンドのパネルの知らせ（`#notice`）は今までどおり立てる。
* `js/sound/SoundEditorSetup.js`：`SoundLibrary` の生成で `canvasFileOperations.reportProjectSoundsDeleteFailed()` を呼ぶ関数を渡す。
* `js/main.js` は変えない。

### 要件3：自動テスト
今あるテストのファイルに足す（新しいファイルは作らない）。
* `test/sound/palette/SoundPalette.test.js`：偽の要素に `#sound-issue-notice` を足す。`issue` が `'unavailable'` なら文が出る／`null` なら隠れる／`notice` と同時にあれば両方出る。
* `test/sound/edit/SoundLibrary.erase.test.js`：記録を消せなければ口が1回呼ばれる／成功・`deleteNode` の失敗・フォルダでは呼ばれない／口が例外を投げても `true` を返し、処理中が解ける。
* `test/common/edit/CanvasFileOperations.test.js`：`reportProjectSoundsDeleteFailed()`（`reportSavedDataEraseFailed` のテストと同じ観点）。
* `test/vector/palette/CanvasPalette.test.js`：`projectSoundsDeleteFailed` の文。
* `SoundLibrary` を作るほかのテスト（`test/sound/edit/SoundLibrary.test.js`・`test/sound/edit/SoundImporter.test.js`）は、新しい依存を渡す必要があるときだけ直す。

### 対象ファイル
* 変更：`index.html`・`js/sound/palette/SoundPalette.js`・`js/sound/edit/SoundLibrary.js`・`js/sound/SoundEditorSetup.js`・`js/common/edit/CanvasFileOperations.js`・`js/vector/palette/CanvasPalette.js`・要件3のテスト
* 新規：作業レポート

## 【関連する責務】
* `SoundLibrary`（`js/sound/edit/`）：音の一覧・選んでいる音・知らせの状態と、操作の受理・保存の手順の持ち主。DOM と文言を知らず、保存先やほかの部品は注入で受ける。
* `SoundPalette`（`js/sound/palette/`）：サウンドの右のパネルの DOM 操作だけ。文言の表を持つ。何も import しない。
* `SoundEditorSetup`（`js/sound/`）：サウンドの部品の生成・注入・つなぎだけ。判定を書かない。
* `CanvasFileOperations`（`js/common/edit/`）：ファイル操作の手順と処理中、ファイル操作の知らせ（`fileNotice`）の持ち主。文言を知らない。`js/common/` はどのエディタも import しない（型参照も）。
* `CanvasPalette`（`js/vector/palette/`）：ベクターエディタのキャンバスの一覧の DOM 操作だけ。文言の表を持つ。何も import しない。
* エディタどうし（`js/vector/`・`js/character/`・`js/sound/`）は import しない（型参照も）。

## 【今回やらないこと】
* 残った音の記録の扱い（一番目のプロジェクトに現れる）を変えること。
* 音の鳴らし方・保存の形式・`oz/` の変更。
* サウンドの中央の案内（「音がありません。…読み込めます」）の変更。保存先を開けないときも今のまま出る。
* 全消去の確認の文の、zipの案内の変更。
* 別のタブで差し替えた音の知らせ。
* キャラクターの記録を消せなかったときの知らせの変更。

## 【絶対遵守ルール (Constraints)】
* **`oz/` に触れない** : 編集しない。`oz/src/` は読まない（コマンドでの表示・検索も）。
* **今の形だけを書く** : コメントに、経緯（「以前は出なかった」など）やREQ・RESの番号を書かない。
* **行末を保つ** : 作業ツリーでは `CanvasFileOperations.js`・`CanvasPalette.js` とその2つのテストが CRLF、ほかの対象ファイルは LF。書き換える前に `git ls-files --eol <ファイル>` で測って保つ。

## 【発注者のテストプレイ】
どちらの問題も普段の操作では起きないので、Chrome のシークレットウィンドウの中で起こして確かめる。シークレットウィンドウの保存先は普段のウィンドウと別で、閉じると消えるので、普段の作業データには影響しない（下の手順は、今のアプリをブラウザで動かし、2つの問題がどちらも起きることを確かめてある）。

**注意：手順3の1行は、必ずシークレットウィンドウで実行する。普段のウィンドウで実行すると、そのブラウザに保存した音を開けなくなる。**

準備
1. ほかのシークレットウィンドウをすべて閉じてから、新しいシークレットウィンドウを開き、いつものアドレスでアプリを開く。普段のキャンバスが出ず、「プロジェクト 1」と「無題 1」だけなら、保存先は別になっている。
2. ベクターエディタで、プロジェクトの一覧（▾）の「プロジェクト新規作成」を押して「プロジェクト 2」を作る。サウンドに切り替え、「プロジェクト 2」に音のファイルを2つほど読み込む。パネルに出る知らせは「2件を読み込みました」だけ。

プロジェクトは消せて、音の記録だけ消せない場合（要件2）
3. `F12` を押して開発者ツールの「コンソール」（Console）を開き、次の1行を貼って `Enter` を押す（貼り付けを止められたら、画面の案内のとおり `allow pasting` と打ってから貼る）。**ページは再読み込みしない。**
   ```js
   indexedDB.open('oz-vector-editor-sounds', 2)
   ```
4. ベクターエディタに切り替え、「プロジェクト 2」の行の🗑を押して、確認で［OK］を押す。
   * プロジェクトは消え、「プロジェクト 1」に切り替わる。
   * **そのまま右のキャンバスのパネルに、「プロジェクトは削除しましたが、中の音を削除できませんでした。残った音は一番目のプロジェクトに表示されます。」が出る。**
5. サウンドに切り替える。同じ文が今までどおり右のパネルに出て、残った音が「プロジェクト 1」に並んでいる。
6. ベクターエディタに戻り、「＋キャンバス」でキャンバスを作ると、右のパネルの文が消える。

音の保存先を開けない場合（要件1）
7. 同じシークレットウィンドウで、ページを再読み込みし、サウンドに切り替える。
   * 音の一覧は空で、**右のパネルに「音をブラウザに保存できません。音の読み込みはできず、前に読み込んだ音が一覧に出ないことがあります。」が出る。**
8. 音のファイルを読み込もうとすると、今までどおり保存できなかったことが小窓で知らされ、右のパネルの文は出たまま。

片付けと、普段の動き
9. シークレットウィンドウをすべて閉じる（試したデータはここで消える）。
10. 普段のウィンドウで強制再読み込み（`Ctrl`+`F5`）をして、サウンドの右のパネルに新しい文が出ず、音が今までどおり並んで鳴ることを確かめる。
