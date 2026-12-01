# PROJECT_ARCHITECTURE.md 表（3章 8.キャンバス管理〜11.結合）

* 元の資料：`./PROJECT_ARCHITECTURE.md`
* 表が覆う行の範囲：632〜704行（683行は空行）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| A3-1001 | 632「8.  **キャンバス管理」 | 節の見出しと、呼び出しの連なり（MenuBarWiring・CanvasPalette → main.js → CanvasLibrary → CanvasStorage・DocumentSerializer・VectorModel・HistoryManager） | 消す:ソース | `js/main.js`（コード。import・配線） |  |  |
| A3-1002 | 632「受理判定と処理本体は」 | キャンバスの受理判定と処理本体は CanvasLibrary が担う | 消す:ソース | `js/edit/CanvasLibrary.js` ファイル先頭の責務定義 |  |  |
| A3-1003 | 632「細則の正本は」 | 細則の正本は CanvasLibrary のクラス JSDoc、本節はモジュールをまたぐ流れを書く、という資料の位置づけの文 | 保留 | 正本の所在・本節の書き方を述べる文で、冒頭の記載基準に当たるか決められない（3章の引き方に置くか消すかは設計側で決める） |  |  |
| A3-1004 | 633「表示の同期」 | 開いているキャンバスの名前の表示・ページのタイトル・覆い要素は canvasLibrary.onChange の通知で getState() から同期する | 消す:ソース | `js/main.js` `syncCanvasNameDisplay`・`syncLoadingCover`（JSDoc） |  |  |
| A3-1005 | 633「キャンバスの一覧のパネルは」 | キャンバスの一覧のパネルは canvasFileOperations.onChange（canvasLibrary.onChange の転送を含む1経路）で getState() から同期する | 消す:ソース | `js/main.js` 「パレットの表示同期は、canvasLibrary.onChangeの転送を含むcanvasFileOperations.onChangeの1経路」のコメント |  |  |
| A3-1006 | 633「新規作成は「ファイル」」 | 新規作成は「ファイル」メニューの「新規」（MenuBarWiring → commands.createCanvas → canvasLibrary.createCanvas()）で行い、一覧の行（開く・✎・🗑）は CanvasPalette が持つ | 消す:ソース | `js/main.js`（コード。commands の配線）・`js/palette/CanvasPalette.js` ファイル先頭の責務定義 |  |  |
| A3-1007 | 633「キャンバスの管理のロック」 | キャンバスの管理のロック（新規・開くの項目と一覧の行のボタンの disabled）は MenuItemRules.isCanvasManageLocked の1か所で、main.js が CanvasPalette へ isManageLocked として注入する | 消す:ソース | `js/core/MenuItemRules.js` `isCanvasManageLocked`（JSDoc） | 74_MenuItemRules.md:12 |  |
| A3-1008 | 634「自動保存」 | 自動保存の小見出し | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 自動保存」） |  |  |
| A3-1009 | 635「契機は」 | 自動保存の契機は historyManager.onChange と、履歴によらない CanvasLibrary.requestSave()（折りたたみの変化。main.js が model.onCollapsedChange でつなぐ）だけで、model.onChange は使わない | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 自動保存」）・`requestSave`（JSDoc） | 14_edit.md:135 |  |
| A3-1010 | 635「Phase 11-04aで足した」 | requestSave を足した Phase の記録 | 消す:経緯 |  |  |  |
| A3-1011 | 635「`requestSave()`は`#scheduleSave()`を呼ぶだけで」 | requestSave は #scheduleSave() を呼ぶだけで、予約しない条件・保留・失敗の扱いは historyManager.onChange での予約と同じ | 消す:ソース | `js/edit/CanvasLibrary.js` `requestSave`（JSDoc） |  |  |
| A3-1012 | 635「選択の変更・ホバー・パン・ズーム」 | 選択の変更・ホバー・パン・ズーム・作成途中の図形の開始/破棄・ドラッグ中の途中経過では保存しない | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 自動保存」） |  |  |
| A3-1013 | 636 | 通知のたびに待ち時間を張り直し、最後の通知から待ち時間後に1回、開いているキャンバスの記録全体を書き込む | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 自動保存」）・`AUTOSAVE_DELAY_MS`（JSDoc） |  |  |
| A3-1014 | 637 | 予約しないのは、開いているキャンバスが無い・'unavailable'・#isSwitching のとき | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 自動保存」） |  |  |
| A3-1015 | 638 | 保存の作業データは書き込みの呼び出し時点で同期的に取得し、予約時点のキャンバスと開いているキャンバスが一致する場合のみ記録へ書く | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 非同期保存と切り替えの順序の保証」1.） |  |  |
| A3-1016 | 639「ページ非表示時の確定」 | main.js が visibilitychange（hidden）と pagehide で flushPendingSave() を呼び、CanvasLibrary 自体は document・window のイベントを購読しない。作業データの取得と書き込みの開始はハンドラ内で同期的に行われる | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 自動保存」ページ非表示時の確定）・`js/main.js`（visibilitychange・pagehide のコメント） | 14_edit.md:135 |  |
| A3-1017 | 640「保存に失敗した変更」 | 保存に失敗した変更は利用者が明示的に捨てない限り失わない | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 保存に失敗した変更の保持」守るべき動作） |  |  |
| A3-1018 | 640「（発注者の決定）」 | 方針を発注者が決めた旨の記録 | 消す:経緯 |  |  |  |
| A3-1019 | 641 | 失敗した変更は保留のまま残り、次の編集・切り替え・ページ非表示時に再試行する。タイマーでの自動再試行はしない | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 保存に失敗した変更の保持」再試行の契機） |  |  |
| A3-1020 | 642「失敗する限り」 | 失敗する限り、開く・開く（ファイル）・新規作成は切り替えを中止する | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 切り替え処理」手順2） |  |  |
| A3-1021 | 642「変更を捨てて移るための確認の小窓は無い」 | 変更を捨てて移るための確認の小窓は無い（存在しないもの） | 移す:JSDoc | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 保存に失敗した変更の保持」に足す） |  |  |
| A3-1022 | 642「逃げ道は」 | 保存に失敗し続けるときの逃げ道は、出力（JS）・再読み込み/タブを閉じるときのブラウザの確認・開いているキャンバスの削除（確認の小窓が明示的に捨てる操作に当たる） | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 保存に失敗した変更の保持」「利用者が明示的に捨てない限り失われない」「ページを離れる前に警告できる」「開いているキャンバスの削除の確認は明示的に捨てる操作」）・`hasUnsavedChanges`（JSDoc「main.jsの`beforeunload`が使う」）・`js/main.js`（beforeunload のコメント）・`js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc「■ 操作と受理条件」`'unavailable'`でも出力（JS）は受理） |  |  |
| A3-1023 | 642「（発注者の決定）」 | 確認の小窓を作らない方針を発注者が決めた旨の記録 | 消す:経緯 |  |  |  |
| A3-1024 | 643 | 再読み込み・タブを閉じるとき、main.js が window の beforeunload で hasUnsavedChanges() が真なら preventDefault() する | 消す:ソース | `js/main.js`（beforeunload のコメント）・`js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 保存に失敗した変更の保持」） | 02_main.md:20 |  |
| A3-1025 | 644「新規作成・開く（ファイル）で」 | 新しい記録を書けないとき CanvasLibrary が注入された confirmOpenUnsaved で確認し、「はい」は記録の無いまま開き保存できるまで別のキャンバスへは移れない。文言と window.confirm は CanvasPalette が持つ | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 開く（ファイル）」・「■ 切り替え処理」手順3）・`js/palette/CanvasPalette.js` `confirmOpenUnsaved`（JSDoc） | 02_main.md:79・13_palette.md:76 |  |
| A3-1026 | 644「「いいえ」は作らず」 | ファイルの中身はファイルに残る（「いいえ」で今のキャンバスのままでも失われない） | 移す:JSDoc | `js/edit/CanvasLibrary.js` `createCanvasFromShapes`（JSDoc に足す。ソースは「いいえ」で中止して今のキャンバスのまま・起動時・削除後は開く先が他に無いため確認しない理由まで。ファイルの中身はファイルに残ることは無い） |  |  |
| A3-1027 | 645「切り替え処理の順序」 | 切り替え処理は、開く・開く（ファイル）・新規作成・開いているキャンバスの削除後の切り替え・起動時の復元が共通して通る。起動時の復元・削除後の切り替えは読み込みから入り、確定手順を通らない | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 切り替え処理」） |  |  |
| A3-1028 | 645「手順の番号と細則は」 | 手順の番号と細則はクラス JSDoc「■ 切り替え処理」にある、という所在の案内 | 保留 | 正本の所在を述べる文で、冒頭の記載基準・3章のどちらに当たるか決められない |  |  |
| A3-1029 | 646「モジュールをまたぐ順序」 | prepareSwitch() → 切り替え前の保存の確定 → 切り替え先の読み込み → もう一度 prepareSwitch() と確定手順 → await を挟まずに model.replaceAllShapes → historyManager.clear() → resetView() → 開いているキャンバスの更新と変更通知。deserialize の result.items・createCanvasFromShapes から入るときは渡されたアイテムを入れる。描き込む先は無しになる | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 切り替え処理」手順1〜6・確定手順）・`js/core/VectorModel.js` `replaceAllShapes`（JSDoc。keepInsertTarget が偽なら描き込む先を無しにする） |  |  |
| A3-1030 | 646「Phase 11-03」 | 描き込む先が無しになる決まりを入れた Phase の記録 | 消す:経緯 |  |  |  |
| A3-1031 | 647 | 中止しても最初の prepareSwitch() の副作用（選択モードへの切り替え・選択解除・作成途中の図形の破棄）は残る | 移す:JSDoc | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 切り替え処理」手順1に足す。現状は「本体ドラッグ・ハンドル操作で動かした分は記録される」までで、中止後に副作用が残ることは無い） |  |  |
| A3-1032 | 648 | クリップボードには触れない | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 切り替え処理」末尾） |  |  |
| A3-1033 | 649「非同期保存と切り替えの順序の保証」 | 次の3点により、切り替え前の記録を切り替え後の内容で上書きすることも、切り替え後の記録へ切り替え前の内容を書くことも起きない | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 非同期保存と切り替えの順序の保証」4.） |  |  |
| A3-1034 | 650 | CanvasStorage はすべての書き込みのトランザクションを呼び出し時点で同期的に生成し、IndexedDB が生成順に実行するため、書き込みは呼び出し順に反映される | 消す:ソース | `js/io/CanvasStorage.js` `CanvasStorage`（クラスJSDoc。同期的にトランザクションを生成する旨）・`js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 非同期保存と切り替えの順序の保証」3.） |  |  |
| A3-1035 | 651 | 切り替え前の保存の確定と確定手順で、図形一式の入れ替え前に保留中の保存を確定する | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 非同期保存と切り替えの順序の保証」2.） |  |  |
| A3-1036 | 652 | 保存の作業データの同期取得と、予約時点のキャンバスとの一致の確認 | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 非同期保存と切り替えの順序の保証」1.） |  |  |
| A3-1037 | 653「名前の変更」 | 名前の変更は一覧の任意のキャンバスが対象。保存先へは名前のみを書き、最終更新日時は更新しない（一覧の並びが入れ替わると押そうとした行が動いて紛らわしいため） | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 名前の変更」）・`renameCanvas`（JSDoc） |  |  |
| A3-1038 | 654「削除」 | 削除は一覧の任意のキャンバスが対象で、確認の小窓は CanvasPalette が持つ | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 削除」） |  |  |
| A3-1039 | 655 | 開いていないキャンバスの削除は、開いているキャンバス・図形一式・履歴・自動保存に触れない | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 削除」） |  |  |
| A3-1040 | 656 | 開いているキャンバスの削除は、進行中の入力操作の中断 → 保留中の保存の破棄 → 予約の停止（#isSwitching）→ 記録の削除。成功したら残りを最終更新日時の新しい順に試して開く（無ければ新しい空のキャンバス）。失敗したら中止して開いているキャンバスのままとし自動保存を予約し直す | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 削除」(1)〜(5)） |  |  |
| A3-1041 | 657「記録の削除に成功してから」 | 削除に成功してから切り替えが完了するまで、openCanvasName は null | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibraryState`（typedef の openCanvasName） |  |  |
| A3-1042 | 657「`openCanvasId`は一覧に無い」 | 同じ間、openCanvasId は一覧に無い id を指す | 移す:JSDoc | `js/edit/CanvasLibrary.js` `CanvasLibraryState`（typedef の openCanvasId に足す） |  |  |
| A3-1043 | 658「Phase 11-02。28.」 | 一覧の操作の受け付けを入れた Phase の記録 | 消す:経緯 |  |  |  |
| A3-1044 | 658「図形の一覧の操作の受け付け」 | loading または busy の間、一覧の行の押下・カーソル・名前の編集の開始を受け付けない。busy は切り替え中のほか名前の変更・削除の間も真で、切り替えと区別しない | 消す:ソース | `js/core/ItemListRules.js` `isListLocked`（JSDoc「読み込み中・キャンバスの切り替え中など」）・`resolveRowPressAction`・`canSetInsertTargetByRow`・`canStartNameEdit`（JSDoc・コード。`isLocked`が真なら受け付けない）・`js/wiring/ItemListWiring.js` `ItemListWiring`（コード。`isListLocked(state)`を`isLocked`へ渡す）・`js/edit/CanvasLibrary.js` `CanvasLibraryState`（typedef の busy「名前の変更・削除…の処理中か」） | 48_ItemListRules.md:17 |  |
| A3-1045 | 658「ただし編集中の名前の確定」 | 編集中の名前の確定（blur）は止めない（打った名前を失わないため） | 移す:JSDoc | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDoc「名前の編集」。ロック中も確定は止めない旨と理由を足す） |  |  |
| A3-1046 | 658「切り替えの処理中に確定した変更」 | 切り替えの処理中に確定した変更は、確定手順で切り替え前のキャンバスに保存される | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 切り替え処理」確定手順） |  |  |
| A3-1047 | 658「`openCanvasId`が変わったときは」 | openCanvasId が変わったときは編集中の名前の欄を捨て、Shift の起点を忘れる | 消す:ソース | `js/wiring/ItemListWiring.js` `ItemListWiring`（canvasLibrary.onChange のコメント「起点を忘れる」「編集中の名前は捨てる」） |  |  |
| A3-1048 | 659「処理中の直列化」 | ファイルの読み取り中は CanvasFileOperations の処理中により一覧の行の全操作と「ファイル」メニューの項目が押せなくなる。処理中もキャンバスの編集は止めない（確定手順で整合を取る） | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc「■ 読み取り中の扱い」） |  |  |
| A3-1049 | 660「保存・読み込みの問題」 | アプリは停止せず最後に起きた問題を1つだけ保持する。種類と解除条件は typedef CanvasIssue | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasIssue`（typedef）・`CanvasLibraryState`（typedef の issue） |  |  |
| A3-1050 | 660「キャンバスの一覧のパネルの文言」 | 一覧のパネルの文言は CanvasPalette の ISSUE_MESSAGES、保存の問題（unavailable・writeFailed）ではステータスバーのキャンバス名の先頭に「⚠ 」を付ける | 消す:ソース | `js/palette/CanvasPalette.js` `ISSUE_MESSAGES`・`js/main.js` `syncCanvasNameDisplay`（JSDoc） |  |  |
| A3-1051 | 660「`'unavailable'`でも」 | 'unavailable' でも出力（JS）・インポートは使える（インポートは履歴に記録されるが保存されない） | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc「■ 操作と受理条件」）・`js/edit/CanvasLibrary.js` `CanvasIssue`（typedef の unavailable） |  |  |
| A3-1052 | 661「9.  **ファイル入出力」 | 節の見出しと、呼び出しの連なり（MenuBarWiring → CanvasPalette → main.js → CanvasFileOperations → DocumentFileIO・FileContentReader ほか） | 消す:ソース | `js/main.js`（コード。import・配線） |  |  |
| A3-1053 | 661「`CanvasFileOperations`（DOM」 | CanvasFileOperations（DOM に触れない）が手順の組み立てと通知の状態を担い、ブラウザ API（Blob・File）は DocumentFileIO に閉じる（注入。作業データの中身は解釈しない） | 消す:ソース | `js/edit/CanvasFileOperations.js` ファイル先頭の責務定義・`js/io/DocumentFileIO.js` ファイル先頭の責務定義 |  |  |
| A3-1054 | 661「読み込みの判定の表・通知の解除条件の正本は」 | 判定の表・通知の解除条件の正本は CanvasFileOperations のクラス JSDoc、という所在の案内 | 保留 | 正本の所在を述べる文で、冒頭の記載基準・3章のどちらに当たるか決められない |  |  |
| A3-1055 | 661「呼び出し元は「ファイル」メニュー」 | 呼び出し元は「ファイル」メニュー（MenuBarWiring → commands の exportSprite・openFile・importFile）で、非表示の input type=file の click() を項目の押下の中で同期的に呼んで小窓を開く | 消す:ソース | `js/palette/CanvasPalette.js` `openFilePicker`・`openImportPicker`（JSDoc）・`js/wiring/MenuBarWiring.js`（コード） |  |  |
| A3-1056 | 661「出力（JS）・インポートの押せる/押せない」 | 出力（JS）・インポートの押せる/押せないは isListLocked（loading・busy）、開くは isCanvasManageLocked | 消す:ソース | `js/core/MenuItemRules.js` `isCanvasManageLocked`・`resolveMenuItemStates`（コード） | 74_MenuItemRules.md:12 |  |
| A3-1057 | 662「複合パス（Phase 12-04。版5）」 | 複合パスの項目の見出しと、Phase 12-04・版5 の記録 | 消す:経緯 |  |  |  |
| A3-1058 | 662「出力（JS）は複合パスごとに」 | 出力（JS）は複合パスごとに描画要素 compoundPath を1つ書き（formatVersion: 5）、source は複合パスのフォルダの要素に compound: true を書く | 消す:ソース | `js/io/SpriteSerializer.js` `SpriteSerializer`（ファイル先頭の責務定義・描画要素の typedef・版5の記述）・`js/io/DocumentSerializer.js`（compound の記述） | 15_io.md:33 |  |
| A3-1059 | 662「開く・インポートでは」 | 開く・インポートでは、source のあるファイルは compound を読み、source の無い JS は compoundPath の要素を複合パスのフォルダとして読む（toCompoundPathShapeData → FileContentReader → deserializeShapeElements の第3引数 → DocumentSerializer がフォルダへ組み立て） | 消す:ソース | `js/io/FileContentReader.js` `FileContentReader`（クラスJSDoc「■ 規則」）・`js/io/DrawElementReader.js` `toCompoundPathShapeData` |  |  |
| A3-1060 | 662「版4以前の作業データ・版1〜4のJSは」 | 版4以前の作業データ・版1〜4のJS は開ける（版4以前の compound は移行で消える） | 消す:ソース | `js/io/SpriteSerializer.js` `checkFormat`（JSDoc。版1〜5を受理）・`js/io/DocumentSerializer.js`（版4→版5の移行） |  |  |
| A3-1061 | 662「今までどおり開ける」 | 版4以前・版1〜4が「今までどおり」開ける、という過去との比較 | 消す:経緯 |  |  |  |
| A3-1062 | 663「用語」 | 用語の見出し | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc） |  |  |
| A3-1063 | 663「出力（JS）」 | 出力（JS）＝開いているキャンバスをスプライトの JS（<名前>.js）としてダウンロードする。JS は復元用の source を含み、1つの JS で編集にも製品にも使う | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc「■ 出力（JS）」）・`js/io/SpriteSerializer.js`（source の typedef） |  |  |
| A3-1064 | 663「（作業ファイル（`.ozve.json`）」 | 作業ファイル（.ozve.json）の出力は無い（存在しないもの） | 消す:ソース | `js/io/DocumentFileIO.js` `DocumentFileIO`（クラスJSDoc「本アプリは書き出さない」） |  |  |
| A3-1065 | 663「Interrupt 261129_1347」 | 作業ファイルの出力を無くした Interrupt への参照 | 消す:経緯 |  |  |  |
| A3-1066 | 663「**開く（ファイル）**」 | 開く（ファイル）＝ファイルを新しいキャンバスとして一覧へ登録し開いているキャンバスと入れ替える（一覧の行を押す openCanvas とは別） | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 開く（ファイル）」） |  |  |
| A3-1067 | 663「**インポート**」 | インポート＝ファイルの図形を開いているキャンバスへ追加する | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc「■ インポート」） |  |  |
| A3-1068 | 664「出力（JS）の手順」 | 出力（JS）の手順の見出し | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc「■ 出力（JS）」） |  |  |
| A3-1069 | 664「形式を選ぶ小窓は出さない」 | 出力（JS）では形式を選ぶ小窓は出さない（存在しないもの） | 移す:JSDoc | `js/edit/CanvasFileOperations.js` `exportSprite`（JSDoc に足す） |  |  |
| A3-1070 | 664「受理条件は」 | 受理条件は loading・busy が偽（'unavailable' でも受理）、通知の消去は受理時 | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc「■ 操作と受理条件」「■ 通知の持ち方と解除条件」） |  |  |
| A3-1071 | 664「`SpriteSerializer.serialize(model.getItems())`」 | serialize → CodeExporter.toModuleText → DocumentFileIO.downloadSpriteModule の1回。組み立ての失敗ではダウンロードしない。失敗は通知 spriteExportFailed、成功時は通知を出さない | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc「■ 出力（JS）」1.・2.） |  |  |
| A3-1072 | 664「図形・選択集合・履歴・ビュー変換」 | 図形・選択集合・履歴・ビュー変換・操作モードに触れず、beginEdit/commitEdit も呼ばないため自動保存の契機にならない | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc「■ 出力（JS）」） |  |  |
| A3-1073 | 664「スプライトの形は2章」 | スプライトの形は2章「スプライト（書き出し形式）」を参照 | 消す:ソース | `js/io/SpriteSerializer.js` `SpriteSerializer`（ファイル先頭・typedef） |  |  |
| A3-1074 | 665「開く（ファイル）」 | 読み取り → deserializeFromText → 判定 → 読めた場合のみ createCanvasFromShapes(toCanvasName(ファイル名), result.items)。切り替え処理をすべて通り、編集操作として記録しない。issue は 'partialLoad' にせず一部が読めない旨は通知 partialRead | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc「■ 開く（ファイル）」）・`js/edit/CanvasLibrary.js` `createCanvasFromShapes`（JSDoc） |  |  |
| A3-1075 | 665「（メソッド名は」 | メソッド名が …FromShapes の「まま」で、渡すのはアイテムの入れ子であるという過去の名前との比較 | 消す:経緯 |  |  |  |
| A3-1076 | 666「インポート」 | 読み取り → deserializeFromText → 判定 → キャンバスの同一性の確認（canvasLibrary.getState() の値で判定）→ prepareInsert() → ShapeInserter.insertDocument(serialize(読めたアイテム), 0, 0)。追加先は描き込む先の場所（無ければ最前面） | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc「■ インポート」1.〜5.） |  |  |
| A3-1077 | 666「引数`place`・`asUnits`は渡さない」 | place・asUnits は渡さないため、インポートの後の選択は図形だけ | 消す:ソース | `js/edit/ShapeInserter.js` `insertDocument`（JSDoc の asUnits「偽（インポート）」） |  |  |
| A3-1078 | 666「今までどおり図形だけ」 | インポートの後の選択が「今までどおり」図形だけ、という過去との比較 | 消す:経緯 |  |  |  |
| A3-1079 | 666「Phase 11-03・11-04b」 | 描き込む先・フォルダの扱いを入れた Phase の記録 | 消す:経緯 |  |  |  |
| A3-1080 | 666「読めたアイテムを`serialize`し直して」 | 読めたアイテムを serialize し直して渡すのは、insertDocument 内の再 deserialize でスキップの console.warn が重複しないため | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc「■ インポート」5.） |  |  |
| A3-1081 | 666「失敗・図形0個では」 | 失敗・図形0個では図形一式・選択集合・履歴・操作モード・作成途中の図形に一切触れない | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc「■ インポート」2.） |  |  |
| A3-1082 | 667「折りたたみの扱い（Phase 11-04a）」 | 折りたたみの扱いの見出しと Phase 11-04a の記録 | 消す:経緯 |  |  |  |
| A3-1083 | 667「作業データと、書き出したJSの」 | 作業データと書き出した JS の source は閉じているフォルダの collapsed: true を含む（elements にはフォルダが無い） | 消す:ソース | `js/io/SpriteSerializer.js` `SpriteSerializer`（source の typedef。折りたたみを含む） |  |  |
| A3-1084 | 667「**開く（ファイル）**は」 | 開く（ファイル）は読んだ collapsed のままキャンバスを作り（replaceAllShapes）、閉じたまま開く | 移す:JSDoc | `js/edit/CanvasLibrary.js` `createCanvasFromShapes`（JSDoc。読んだ collapsed のまま開くことを足す。ソースは replaceAllShapes に渡すアイテムが collapsed を持つことまで） |  |  |
| A3-1085 | 667「**インポート**はフォルダを閉じたまま」 | インポートはフォルダを閉じたまま足す。addShapesWithNewIds が自動で開くのは変わる前の #items にあったフォルダだけで、インポートで入ったフォルダ自身は開かない（足した図形の選択は revealIds に載るが対象に入らない） | 消す:ソース | `js/core/VectorModel.js` `addShapesWithNewIds`（JSDoc (5)「変わる前にあった閉じたフォルダは開く」） |  |  |
| A3-1086 | 667「キャンバスの切り替え・開く（ファイル）は」 | キャンバスの切り替え・開く（ファイル）は replaceAllShapes のため onCollapsedChange を呼ばない（切り替え処理が保存を管理する） | 消す:ソース | `js/core/VectorModel.js` `onCollapsedChange`（JSDoc「replaceAllShapes・rearrangeItemsでは呼ばない」） |  |  |
| A3-1087 | 668「ファイル操作の通知」 | fileNotice は CanvasFileOperations が1つだけ保持し getState() で一覧のパネルへ渡す。CanvasLibrary の issue には種類を足さず（解除条件が異なるため）、互いに隠さず別々に表示する | 消す:ソース | `js/edit/CanvasFileOperations.js` `FileNotice`（typedef）・`CanvasFileOperations`（クラスJSDoc「■ 通知の持ち方と解除条件」） |  |  |
| A3-1088 | 669「読み取り中」 | 読み取り中は getState().busy が真になり、一覧の行の全操作と「ファイル」メニューの項目が押せなくなる。図形の編集は止めない | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc「■ 読み取り中の扱い」） |  |  |
| A3-1089 | 670「ファイル名とキャンバス名の変換」 | DocumentFileIO が拡張子（スプライト .js）と使えない文字・先頭の _ を扱う（開くときは .ozve.json・.json・.js を1回だけ除く） | 消す:ソース | `js/io/DocumentFileIO.js` `DocumentFileIO`（クラスJSDoc）・`toCanvasName`（JSDoc） |  |  |
| A3-1090 | 670「長さの切り詰め・空の場合の」 | 長さの切り詰め・空の場合の「無題 n」は CanvasLibrary が名前の変更と同じ規則で行う | 消す:ソース | `js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ 開く（ファイル）」名前） |  |  |
| A3-1091 | 671「アイテムを渡すこと（Phase 11-01）」 | アイテムを渡すことの見出しと Phase 11-01 の記録 | 消す:経緯 |  |  |  |
| A3-1092 | 671「保存・出力・復元・追加の経路は」 | 保存・出力・復元・追加の経路は必ず model.getItems()・result.items（アイテムの入れ子）を渡す。getShapes() を serialize 系・replaceAllShapes・addShapesWithNewIds へ渡すと例外にはならず名前の無い図形として扱われ、名前が振り直されフォルダが失われるため製品コードでは渡さない | 移す:JSDoc | `js/core/VectorModel.js` `replaceAllShapes`（JSDoc に「製品コードでは getShapes() の結果を渡さない」を足す。ソースは「素の図形は名前の無い図形として扱われ自動の名前が付く」「名前・フォルダを保つには getItems() や deserialize の items を渡す」まで） |  |  |
| A3-1093 | 671「`CanvasFileOperations`の件数の判定は」 | CanvasFileOperations の件数の判定は result.shapes・result.skipped で行う | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc「■ 読み込みの判定の表」） |  |  |
| A3-1094 | 671「のまま。フォルダだけで」 | 件数の判定が result.shapes・result.skipped の「まま」という過去との比較 | 消す:経緯 |  |  |  |
| A3-1095 | 671「フォルダだけで図形0個」 | フォルダだけで図形0個・読み飛ばし0件のファイルは「空」と判定される（開く＝空のキャンバスと同じ扱い、インポート＝noShapes） | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc「■ 読み込みの判定の表」の「図形が0個の正しいファイル（フォルダだけのファイルも空と同じ）」） |  |  |
| A3-1096 | 672「旧版のファイル」 | 読み込みは必ず FileContentReader.deserializeFromText を通し、作業データは DocumentSerializer.deserialize、source の無い JS は elements から DrawElementReader・deserializeShapeElements で読む | 消す:ソース | `js/io/FileContentReader.js` `FileContentReader`（クラスJSDoc「■ 判別の順序」「■ 規則」） |  |  |
| A3-1097 | 672「`DocumentFileIO`・`CanvasFileOperations`・」 | DocumentFileIO・CanvasFileOperations・CanvasLibrary・CanvasPalette は版の知識もスプライト形式の知識も持たない | 消す:ソース | `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（クラスJSDoc「■ 依存の制約」）・`js/io/DocumentFileIO.js` ファイル先頭（中身は解釈しない）・`js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc。document の中身を解釈しない） |  |  |
| A3-1098 | 673「書き出しと表示・ロック」 | 出力（JS）の elements・bounds は見えている図形だけ（SpriteSerializer.serialize が listVisibleShapes から求める）で隠した図形は書かない | 消す:ソース | `js/io/SpriteSerializer.js` `SpriteSerializer`（source・elements の typedef と描く単位を作る関数） |  |  |
| A3-1099 | 673「（Phase 11-05。2章」 | 書き出しと表示・ロックを入れた Phase 11-05 の記録 | 消す:経緯 |  |  |  |
| A3-1100 | 673「`source`は隠した図形も」 | source は隠した図形も名前・表示・ロック・フォルダも全部を書き、自動保存・ブラウザ内の保存も全部を書く | 消す:ソース | `js/io/SpriteSerializer.js` `SpriteSerializer`（source の typedef）・`js/edit/CanvasLibrary.js` `CanvasLibrary`（クラスJSDoc「■ キャンバス記録と保存しないもの」） |  |  |
| A3-1101 | 673「（Phase 11-06aで外し」 | source を Phase 11-06a で外し Interrupt で戻した記録 | 消す:経緯 |  |  |  |
| A3-1102 | 673「`source`の無いJSを開く・インポートすると」 | source の無い JS を開く・インポートすると、見えていた図形だけが自動の名前・表示あり・ロックなしで入る | 消す:ソース | `js/io/FileContentReader.js` `FileContentReader`（クラスJSDoc「■ 規則」。名前は自動、表示・ロックは既定） |  |  |
| A3-1103 | 673「`source`入りのJSは」 | source 入りの JS は source から隠した図形も表示・ロックの値も戻る | 消す:ソース | `js/io/FileContentReader.js` `FileContentReader`（クラスJSDoc「■ 規則」`source`のキーがあれば`source`だけを使う） |  |  |
| A3-1104 | 673「（作業データの版・書き出し形式の版は」 | 作業データの版・書き出し形式の版は「上げていない」という変更の有無の記録 | 消す:経緯 |  |  |  |
| A3-1105 | 673「⛶（全体を画面に収める）」 | ⛶（全体を画面に収める）の外枠は ShapeExtentReader.getAllBounds ＝見えている図形（ロックされた図形を含み、隠れた図形を含まない） | 消す:ソース | `js/edit/ShapeExtentReader.js` `getAllBounds`（JSDoc） | 14_edit.md:6 |  |
| A3-1106 | 673「すべて隠れているときは」 | すべて隠れているときは elements: []・bounds: null で、⛶は最初の表示へ戻る | 消す:ソース | `js/io/SpriteSerializer.js` `serialize`（JSDoc「すべて隠れていれば`elements`は空・`bounds`は`null`」）・`js/core/ViewFitRules.js` `computeFitView`（JSDoc「範囲が`null`（図形0個）なら、倍率1・原点が領域の中心になる値」）・`js/edit/ShapeExtentReader.js` `getAllBounds`（JSDoc「見えている図形が0個ならnull」） | 25_ViewFitRules.md:5 |  |
| A3-1107 | 673「`computeShapesBounds`・」 | computeShapesBounds・computeShapesGeometryBounds は図形の配列を受けるだけ | 消す:ソース | `js/io/SpriteSerializer.js` `computeShapesBounds`・`computeShapesGeometryBounds`（JSDoc） |  |  |
| A3-1108 | 673「変えていない」 | その2関数を「変えていない」という変更の有無の記録 | 消す:経緯 |  |  |  |
| A3-1109 | 674 | 書き出し・組み立て・開く・インポートの規則を node --test で確かめた、実ブラウザでのテストプレイが合格した、という確認の記録 | 消す:経緯 |  |  |  |
| A3-1110 | 675 | Interrupt の確認の状況（node --test・テストプレイの結果）の記録 | 消す:経緯 |  |  |  |
| A3-1111 | 676「10. **確認用ページ」 | 節の見出しと、呼び出しの連なり（SpriteCheckPage → SpriteCheckInspector・SpriteCheckCanvas・SpriteSerializer） | 消す:ソース | `js/check/SpriteCheckPage.js`（コード。import） |  |  |
| A3-1112 | 676「書き出したスプライトを」 | 書き出したスプライトを、エディタの状態とは無関係に「読み込み→描画」で確かめる別ページ | 消す:ソース | `js/check/SpriteCheckPage.js` ファイル先頭の責務定義 |  |  |
| A3-1113 | 676「`index.html`・`main.js`・`edit/`とは」 | index.html・main.js・edit/ とは状態を共有しない | 消す:ソース | `js/check/SpriteCheckPage.js` `SpriteCheckPage`（クラスJSDoc「エディタ本体とは状態を共有しない」） |  |  |
| A3-1114 | 676「ページの役割・要素・注意点は」 | ページの役割・要素・注意点は _doc/arch/17_sprite_check.md、という分冊への案内 | 保留 | 資料の構成を述べる文で、分冊を書き直した後に残すか決まらない（タスク1の4章の表と同じ扱い） |  |  |
| A3-1115 | 677「版5・`compoundPath`」 | 版5・compoundPath の項目の見出しと Phase 12-04 の記録 | 消す:経緯 |  |  |  |
| A3-1116 | 677「確認用ページはコードを変えずに」 | 確認用ページは版5を受け付け（SpriteSerializer.checkFormat が版1〜5を受理）、書き出した JS の draw（CodeExporter の DRAW_SOURCE）が compoundPath を描く | 消す:ソース | `js/io/SpriteSerializer.js` `checkFormat`（JSDoc）・`js/io/CodeExporter.js` `DRAW_SOURCE`（compoundPath を描く記述） |  |  |
| A3-1117 | 677「コードを変えずに」 | 確認用ページは「コードを変えずに」版5を受け付けたという変更の有無の記録 | 消す:経緯 |  |  |  |
| A3-1118 | 677「確認用ページは版の値を直書きしていない」 | 確認用ページは版の値を直書きしていない | 消す:ソース | `js/check/SpriteCheckInspector.js` `SpriteCheckInspector`（クラスJSDoc「識別子・版の条件は checkFormat に任せ、定数を重複して持たない」） |  |  |
| A3-1119 | 678「`source`と作業データの版」 | 書き出した JS の「作業データの版」を SpriteCheckInspector が source.version から読んで情報欄に出す | 消す:ソース | `js/check/SpriteCheckInspector.js` `SpriteSummary`（typedef の sourceVersion） |  |  |
| A3-1120 | 678「（Interrupt 261129_1347）」 | source を戻した Interrupt への参照 | 消す:経緯 |  |  |  |
| A3-1121 | 678「確認用ページはコードを変えず、」 | 確認用ページは「コードを変えず」に作業データの版が出るという変更の有無の記録 | 消す:経緯 |  |  |  |
| A3-1122 | 678「`SpriteSerializer`が`DocumentSerializer`を」 | SpriteSerializer が DocumentSerializer を import する（確認用ページはそれらを呼ばない） | 消す:ソース | `js/io/SpriteSerializer.js`（コード。import） |  |  |
| A3-1123 | 678「Phase 11-06aより前と同じに戻る」 | 確認用ページが読み込むモジュールの範囲が Phase 11-06a より前と「同じに戻る」という過去との比較 | 消す:経緯 |  |  |  |
| A3-1124 | 678「`notSprite`の文言は」 | notSprite の文言は作業ファイルを出力しない前提で書かれている（直した、という記録を除く） | 消す:ソース | `js/check/SpriteCheckPage.js` `FAILURE_MESSAGES`（コード。notSprite の文言） |  |  |
| A3-1125 | 678「に直した」 | notSprite の文言を「直した」という変更の記録 | 消す:経緯 |  |  |  |
| A3-1126 | 679「流れ」 | ファイル選択（選択直後に input の値を空に戻す）→ File.text() → parseText で JSON かを中身で判定 → JSON なら import せず notSprite／JS なら Blob URL の動的 import（finally で URL を解放）→ 既定の export を inspectModuleExport で判定 → summarize → 描画（背景 → 外枠 → 原点の印 → draw）と情報欄の表示 | 消す:ソース | `js/check/SpriteCheckPage.js`（コード。処理の中身）・`js/check/SpriteCheckInspector.js` `parseText`（JSDoc） |  |  |
| A3-1127 | 680「選び直しの競合」 | 読み込みごとに連番を振り、await の後で連番が最新でなければ結果を捨てる（遅れて終わった前のファイルの結果で新しい表示を上書きしない） | 消す:ソース | `js/check/SpriteCheckPage.js` `#sequence`（コメント「読み込みの連番（最新でない結果を捨てるため）」）・読み込みの`await`の後の連番の比較（コード） |  |  |
| A3-1128 | 681「失敗時」 | 失敗時はページを止めず、前の表示を消してファイル名と「読み込めませんでした：」＋理由を出す。理由の区分は readFailed・notSprite・unsupportedVersion・importFailed・drawFailed（文言の唯一の定義箇所は SpriteCheckPage）。詳細は console.warn | 消す:ソース | `js/check/SpriteCheckPage.js` `#showFailure`（JSDoc「絵・情報欄を消し、理由の文言を出す。例外の詳細は`console.warn`へ出す」。「読み込めませんでした：」＋理由はコード）・`FAILURE_MESSAGES`（JSDoc「このファイルが唯一の定義箇所」。理由の区分はキー（コード））・`#resetDisplay`（コード。ファイル名を出す）・`SpriteCheckPage`の読み込みの`catch`（コード。例外を`#showFailure`で受け、ページは止めない） |  |  |
| A3-1129 | 682「ウィンドウの大きさの変化」 | window の resize で描画領域の大きさを合わせ、表示中のスプライトがあれば draw をもう一度呼んで描き直す（draw が例外を投げたら drawFailed として表示を消す） | 消す:ソース | `js/check/SpriteCheckPage.js` `#handleResize`（JSDoc）・`SpriteCheckPage`（コード。draw が例外を投げたときの drawFailed） |  |  |
| A3-1130 | 684「11. **結合（選択中の線の結合）」 | 節の見出しと、呼び出しの連なり（メニューの「結合」・KeyboardShortcuts → main.js → PathJoiner → PathJoinRules・VectorModel・HistoryManager） | 消す:ソース | `js/main.js`（コード。performJoin の配線） |  |  |
| A3-1131 | 684「選択モードで選んだ線」 | 選択モードで選んだ線（直線・開いたパス・今の曲線・弧）を結合する | 消す:ソース | `js/edit/PathJoiner.js` ファイル先頭の責務定義 |  |  |
| A3-1132 | 684「開いたパス1本（頂点3つ以上）」 | 開いたパス1本（頂点3つ以上）と弧1本は閉じたパスになり、線2本は1本の開いたパスになる | 消す:ソース | `js/shapes/PathJoinRules.js` `classifyJoin`・`buildClosedPath`・`buildJoinedPath`（JSDoc） |  |  |
| A3-1133 | 685「流れ」 | メニューの「結合」／キー J → main.js の performJoin()（ドラッグ中は不受理。メニューの項目とキーは performJoin() のみを呼ぶ）→ PathJoiner.join() → planJoin → beginEdit → replaceShape → commitEdit | 消す:ソース | `js/main.js` `performJoin`（JSDoc）・`js/edit/PathJoiner.js` `join`（JSDoc「処理順」） | 02_main.md:16・14_edit.md:50 |  |
| A3-1134 | 685「結合できない選択では」 | 結合できない選択では何もせず記録しない | 消す:ソース | `js/edit/PathJoiner.js` `join`（JSDoc。計画が null なら何も呼ばず false） |  |  |
| A3-1135 | 685「結合は1件の編集操作で」 | Undo1回・Redo1回で往復する | 移す:JSDoc | `js/edit/PathJoiner.js` `join`（JSDoc に足す。ソースは「1件の編集操作」（ファイル先頭の責務定義）・`beginEdit`→`replaceShape`→`commitEdit`の処理順まで。Undo・Redo で往復することは無い） |  |  |
| A3-1136 | 686「押せる/押せないの求め方」 | メニューを開くとき・「結合」を押したときに MenuBarWiring が PathJoiner.canJoin() を集めて MenuItemRules が求める（model.onChange・viewTransform.onChange への登録で同期しない） | 消す:ソース | `js/wiring/MenuBarWiring.js`（コード。canJoin の照会）・`js/core/MenuItemRules.js` `resolveMenuItemStates`（JSDoc） |  |  |
| A3-1137 | 686「`canJoin`は`join()`と同じ計画の入口」 | canJoin は join() と同じ計画の入口 planJoin(...) !== null で、押せる見た目なら必ず何かが起き、何も起きないなら押せない見た目になる | 消す:ソース | `js/edit/PathJoiner.js` `PathJoiner`（クラスJSDoc）・`canJoin`（JSDoc） |  |  |
| A3-1138 | 686「両端の距離が画面上5pxをまたぐ」 | 両端の距離が画面上5pxをまたぐ形ではズームだけで押せる・押せないが変わるが、求めるのは開くとき・押したときの倍率のため J の結果と一致する（開いている間はズームできない） | 移す:JSDoc | `js/edit/PathJoiner.js` `canJoin`（JSDoc に足す。ソースは「小さな弧は偽」「表示倍率で換算した許容距離」まで） |  |  |
| A3-1139 | 687「発注者の決定」 | 「発注者の決定」という見出しの語（中身は以下の各項目の行） | 消す:経緯 |  |  |  |
| A3-1140 | 688「基準の線A」 | 基準の線 A＝重なり順で奥の図形。結果の向き・色・太さ・塗りは A のもの | 消す:ソース | `js/shapes/PathJoinRules.js` `buildJoinedPath`（JSDoc） |  |  |
| A3-1141 | 688「開いたパスを結合で閉じると」 | 開いたパスを結合で閉じると塗れる形になるため、持っていた塗りが現れる（直線の fillColor は描かれないが結果のパスに引き継がれる） | 消す:ソース | `js/shapes/PathJoinRules.js` `buildClosedPath`（JSDoc「開いたパスの塗りが閉じることで現れる」）・`js/shapes/Line.js` `Line`（constructor の fillColor「直線は塗れない形のため描かれないが保持する」） |  |  |
| A3-1142 | 689「2本の結合は、Aの位置に」 | 2本の結合は A の位置に新しい id で結果を置き B を除く。閉じるは元の id と位置を保つ | 消す:ソース | `js/shapes/PathJoinRules.js` `planJoin`（JSDoc） |  |  |
| A3-1143 | 689「結果の名前・表示・ロック・所属する」 | 結果の名前・表示・ロック・所属するフォルダは A の位置のものを引き継ぎ（新しい id でも同じ）、B の名前は消える。B が別のフォルダの中なら、そのフォルダは空になっても残る | 消す:ソース | `js/core/VectorModel.js` `replaceShape`（JSDoc (4)） |  |  |
| A3-1144 | 689「Phase 11-01」 | 名前・フォルダの引き継ぎを入れた Phase の記録 | 消す:経緯 |  |  |  |
| A3-1145 | 690 | 端点が重なっている＝画面上5px以内（ちょうどを含む）で、結合を行う時点の表示倍率でワールドの長さへ換算する（main.js が screenLengthToWorld を注入）。重なる端点は1つにまとめ、離れていればそのまま区間でつなぐ | 消す:ソース | `js/shapes/PathJoinRules.js` `JOIN_TOLERANCE_SCREEN_PX`・`buildJoinedPath`（JSDoc。tolerance 以下ならまとめる）・`js/edit/PathJoiner.js` `PathJoiner`（constructor の screenLengthToWorld） |  |  |
| A3-1146 | 691「結合後は結果の図形だけを選択する」 | 結合後は結果の図形だけを選択する（描き込む先も規則により結果の図形になる） | 消す:ソース | `js/core/VectorModel.js` `replaceShape`（JSDoc (5)「select が真なら選択集合を shape.id だけにする」） |  |  |
| A3-1147 | 692「フォルダとの関係（Phase 11-04a）」 | フォルダとの関係の見出しと Phase 11-04a の記録 | 消す:経緯 |  |  |  |
| A3-1148 | 692「結合は`model.replaceShape`で」 | 結合は図形のアイテムの shape だけを差し替えるため、フォルダをまたぐ2本の結合でも結果は奥の線 A の位置・名前・フォルダのもので、両方のフォルダが残る | 消す:ソース | `js/core/VectorModel.js` `replaceShape`（JSDoc (4)） |  |  |
| A3-1149 | 692「2本の結合（新しいid）は」 | 2本の結合（新しい id）は選択を結果の図形だけに選び直すため、選んでいたフォルダは外れ、結果を含む閉じたフォルダは開く | 消す:ソース | `js/core/VectorModel.js` `replaceShape`（JSDoc (5)「keepId が偽なら選んでいるフォルダは空」「閉じたフォルダを開く」） |  |  |
| A3-1150 | 692「**同じidのまま閉じる**」 | 同じ id のまま閉じる（keepId が真）は選択が変わらないため、フォルダを選んでいる状態は残り、閉じたフォルダも開かない | 消す:ソース | `js/core/VectorModel.js` `replaceShape`（JSDoc (5)「keepId が真なら今の値から不変条件で残るもの。選択が変わったときは開く」） |  |  |
| A3-1151 | 693「結合できる線」 | 結合できる線の見出し | 消す:ソース | `js/shapes/PathJoinRules.js` `isJoinableLine`（JSDoc） |  |  |
| A3-1152 | 693「Phase 09-01bで広げた」 | 結合できる線を広げた Phase 09-01b・09-03a・09-03b の記録 | 消す:経緯 |  |  |  |
| A3-1153 | 693「直線、開いたパス」 | 結合できる線は、直線・開いたパス（区間の種類によらない。曲線のパスを含む）・今の曲線（curve）・弧（arc。円は含めない） | 消す:ソース | `js/shapes/PathJoinRules.js` `isJoinableLine`（JSDoc） |  |  |
| A3-1154 | 693「`isJoinableLine`が`isDrawnLineShape`」 | isJoinableLine が isDrawnLineShape に今の曲線・弧を足した1か所の判定で、今の曲線・弧は続けて引く線の形ではない（作成途中の線にならない） | 消す:ソース | `js/shapes/PathJoinRules.js` `isDrawnLineShape`・`isJoinableLine`（JSDoc） |  |  |
| A3-1155 | 693「`classifyJoin`の2本の受け付けは」 | classifyJoin の2本の受け付けは isJoinableLine だけ | 消す:ソース | `js/shapes/PathJoinRules.js` `classifyJoin`（コード） |  |  |
| A3-1156 | 693「（図形種別の列挙`typeOk`はやめた」 | 図形種別の列挙 typeOk を「やめた」という変更と、結果が「今までと同じ」という記録 | 消す:経緯 |  |  |  |
| A3-1157 | 694「1本のとき（閉じる。Phase 12-02）」 | 1本のときの見出しと Phase 12-02 の記録 | 消す:経緯 |  |  |  |
| A3-1158 | 694「`classifyJoin`の1本は」 | classifyJoin の1本は isJoinableLine かつ頂点が3つ以上のとき 'close'、ほかは null | 消す:ソース | `js/shapes/PathJoinRules.js` `classifyJoin`（JSDoc） |  |  |
| A3-1159 | 694「開いたパス（頂点3つ以上）は今までどおり」 | 開いたパス（頂点3つ以上）・弧は頂点3つで 'close'、直線・今の曲線・頂点2つのパスは null、閉じたパス・矩形・円は isJoinableLine が偽で null | 消す:ソース | `js/shapes/PathJoinRules.js` `classifyJoin`・`buildClosedPath`（JSDoc） |  |  |
| A3-1160 | 694「今までどおり」 | 開いたパスが「今までどおり」閉じる、弧は閉じる形に「変わった」という過去との比較 | 消す:経緯 |  |  |  |
| A3-1161 | 694「`buildClosedPath`は」 | buildClosedPath は結合できる線で頂点3つ以上を受け付け、両端が許容距離以内なら最後の点を除き、離れていれば閉じる区間を足す（弧は頂点3つ・bezier ×2 に閉じる区間を足した半月形） | 消す:ソース | `js/shapes/PathJoinRules.js` `buildClosedPath`（JSDoc） |  |  |
| A3-1162 | 694「両端の距離が画面上5px以内の小さな弧」 | 両端の距離が画面上5px以内の小さな弧は、まとめると頂点が2つになり planJoin が null を返すため閉じず、ボタンも押せない | 消す:ソース | `js/edit/PathJoiner.js` `canJoin`（JSDoc）・`js/shapes/PathJoinRules.js` `buildClosedPath`（JSDoc「残りが3つ未満なら null」） |  |  |
| A3-1163 | 694「発注者の決定（2026-11-26」 | 閉じた形・押せる見た目の方針を発注者が決めた日付の記録 | 消す:経緯 |  |  |  |
| A3-1164 | 695「今の曲線の結合（Phase 09-03a）」 | 今の曲線の結合の見出しと Phase 09-03a の記録 | 消す:経緯 |  |  |  |
| A3-1165 | 695「今の曲線は`PathJoinRules.chainSourceOf`で」 | 今の曲線は chainSourceOf で頂点2つと曲がり方を持つ区間 bezier 1つの開いたパスに読み替えられる（2次→3次の式はその1か所。形は変わらない） | 消す:ソース | `js/shapes/PathJoinRules.js` `chainSourceOf`（JSDoc） | 12_shapes.md:13 |  |
| A3-1166 | 695「結合・描き足し・閉じる・端点のドラッグ」 | 結合・描き足し・閉じる・端点のドラッグ・ツールの接続のすべてが chainOf を通る | 消す:ソース | `js/shapes/PathJoinRules.js` `chainOf`（JSDoc「今の曲線・弧を区間として読むのはここを通る」）・`buildClosedPath`・`buildJoinedPath`・`buildJoinedPathAt`・`buildExtendedPath`（コード。`chainOf`の呼び出し） |  |  |
| A3-1167 | 695「区間の並びは区間の指定」 | 区間の並びは segmentSpecsOf で引っ張る点ごと運び、B を逆順にするときは引っ張る点を入れ替える（形は変わらない） | 消す:ソース | `js/shapes/PathJoinRules.js` `segmentSpecsOf`・`reverseSegmentSpec`・`reverseChain`（JSDoc） |  |  |
| A3-1168 | 695「今の曲線がAなら」 | 今の曲線が A なら今の曲線のスタイルが結果に引き継がれる | 消す:ソース | `js/shapes/PathJoinRules.js` `buildJoinedPath`（JSDoc「色・太さ・塗りはAのもの」） |  |  |
| A3-1169 | 695「**今の曲線1本は閉じない**」 | 今の曲線1本は閉じない（閉じたパスは頂点3つ以上。'close' と判定されるのは頂点3つ以上の開いたパスと弧だけ） | 消す:ソース | `js/shapes/PathJoinRules.js` `classifyJoin`（JSDoc） |  |  |
| A3-1170 | 695「今の曲線1本と直線1本」 | 今の曲線1本と直線1本・今の曲線2本の元の2本は 'join' で結合できる。buildJoinedPath がまとめるのはいちばん近い端点の組1つだけで、その組が許容距離以内なら頂点3つ、離れていれば間に直線の区間を入れて頂点4つの開いたパスになる | 消す:ソース | `js/shapes/PathJoinRules.js` `classifyJoin`（JSDoc「結合できる線2本（今の曲線・弧を含む）」は`'join'`）・`buildJoinedPath`（JSDoc「いちばん近い組から選ぶ」「距離が`tolerance`以下ならBの側のつなぐ端点を除く」「間を埋める区間は直線」。頂点が3つ・4つになることはコード） |  |  |
| A3-1171 | 695「両端の端点の組がどちらも重なる」 | 両端の端点の組がどちらも重なる（半月形・レンズ形の）2本は、頂点3つで始点と終点が重なる開いたパスになる（もう一方の組はまとめない） | 移す:JSDoc | `js/shapes/PathJoinRules.js` `buildJoinedPath`（JSDoc に足す。ソースは「選んだ組のBの端点を除く」まで） |  |  |
| A3-1172 | 695「何も起きないのは」 | 始点と終点が重なる頂点3つの開いたパスを閉じようとしても、まとめると頂点2つになり planJoin が null を返す。両端が画面上5pxより離れていればまとめずに閉じる区間を足して閉じるため押せる | 消す:ソース | `js/shapes/PathJoinRules.js` `buildClosedPath`（JSDoc「残りが3つ未満なら null」「離れているときは閉じる区間を足す」）・`js/edit/PathJoiner.js` `canJoin`（JSDoc） |  |  |
| A3-1173 | 695「（Phase 12-02から」 | この形で結合のボタンが押せない見た目になるのが Phase 12-02 から、という記録 | 消す:経緯 |  |  |  |
| A3-1174 | 695「**端点をまとめるとき、除いたBの」 | 端点をまとめるとき、除いた B の端点の側の引っ張る点は動かさない（B が今の曲線で端点が5px以内で離れていた場合だけ、その差の分端の近くの形が変わる。完全に重なっていれば元のまま）。結合後に頂点を動かしたときのふるまいは2章 path | 移す:JSDoc | `js/shapes/PathJoinRules.js` `assembleOpenPath`（JSDoc に足す。ソースは「除くのはBの端点だけ」まで。「引っ張る点を動かさないため端点がずれていると形が変わる」は無い） |  |  |
| A3-1175 | 695「発注者の決定（2026-11-19」 | 分け方・形を保つ・頂点を動かしたときの曲がり方の方針を発注者が決めた日付の記録 | 消す:経緯 |  |  |  |
| A3-1176 | 695「今の曲線の「曲線に」は」 | 今の曲線の「曲線に」は何もしない | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `planSegmentKindSwitch`（JSDoc「今の曲線の「曲線に」は何も変えない」）・`resolveSegmentSwitchAvailability`（JSDoc「今の曲線は…「曲線に」は空（何もしない）」） |  |  |
| A3-1177 | 696「弧の結合（Phase 09-03b）」 | 弧の結合の見出しと Phase 09-03b の記録 | 消す:経緯 |  |  |  |
| A3-1178 | 696「弧は`PathJoinRules.chainSourceOf`」 | 弧は chainSourceOf（→arcChainSourceOf）で頂点3つ（左端・頂上・右端）と曲がり方を持つ区間 bezier 2つの開いたパスに読み替えられる（近似の式と係数は2章 path。ずれは半径の約0.03%以内） | 消す:ソース | `js/shapes/PathJoinRules.js` `arcChainSourceOf`・`QUARTER_ELLIPSE_BEZIER_K`（JSDoc） |  |  |
| A3-1179 | 696「**Phase 10-02で弧の読み方を」 | 弧の読み方を u・w へ「広げた」という Phase 10-02 の記録と、今の約束の位置では「今までと同じ値」という比較 | 消す:経緯 |  |  |  |
| A3-1180 | 696「始点`中心 − u`」 | 弧の読み方は u＝右端−中心・w＝上端−中心で、始点 中心−u・頂上 中心+w・終点 中心+u。回した・裏返した弧も点のとおりに読み、左右に裏返した弧は始点が右側になる | 消す:ソース | `js/shapes/PathJoinRules.js` `arcChainSourceOf`（JSDoc） |  |  |
| A3-1181 | 696「結合・描き足し・閉じる・端点のドラッグ・ツールの接続のすべてが`chainOf`を通る（今の曲線と同じ1か所）」 | 結合・描き足し・閉じる・端点のドラッグ・ツールの接続のすべてが chainOf を通る（今の曲線と同じ1か所） | 消す:ソース | `js/shapes/PathJoinRules.js` `chainOf`（JSDoc「今の曲線・弧を区間として読むのはここを通る」）・`buildClosedPath`・`buildJoinedPath`・`buildJoinedPathAt`・`buildExtendedPath`（コード。`chainOf`の呼び出し） |  |  |
| A3-1182 | 696「**結合できる線の端点の読み方は」 | 結合できる線の端点の読み方は lineEndpointOf(data, end) の1か所で、弧は左端・右端（points の先頭の中心・末尾の終了角の制御点ではない）。buildJoinedPath・buildJoinedPathAt・buildExtendedPath の A の端点と EndpointSnapRules.findNearestEndpoint がこれで読む（B は chainOf の並びの先頭・末尾） | 消す:ソース | `js/shapes/PathJoinRules.js` `lineEndpointOf`（JSDoc） | 12_shapes.md:13 |  |
| A3-1183 | 696「端点のハンドルの頂点の番号の読み方は」 | 端点のハンドルの頂点の番号の読み方は endpointVertexIndexOf(data, end) | 消す:ソース | `js/shapes/PathJoinRules.js` `endpointVertexIndexOf`（JSDoc） | 12_shapes.md:21 |  |
| A3-1184 | 696「弧がAなら」 | 弧が A なら弧のスタイル（線の色・太さ・塗り）が結果に引き継がれる | 消す:ソース | `js/shapes/PathJoinRules.js` `buildJoinedPath`（JSDoc「色・太さ・塗りはAのもの」） |  |  |
| A3-1185 | 696「**弧1本は閉じる**」 | 弧1本は閉じた半月形になり、id・名前・位置を保つ。塗りの値があれば塗りが現れる | 消す:ソース | `js/shapes/PathJoinRules.js` `buildClosedPath`・`planJoin`（JSDoc。弧1本は半月形。close は同じ id を保つ） |  |  |
| A3-1186 | 696「（Phase 12-02で変えた」 | 弧が閉じる形に Phase 12-02 で「変えた」という記録 | 消す:経緯 |  |  |  |
| A3-1187 | 696「**半月形**は」 | 半月形は、弧1本と直線1本を結合（頂点4つで始点と終点が重なる開いたパス）した後にもう一度 J で閉じる（頂点3つの閉じたパス。塗れる） | 移す:JSDoc | `js/shapes/PathJoinRules.js` `buildClosedPath`（JSDoc に足す。ソースは弧1本から作る半月形まで） |  |  |
| A3-1188 | 696「**直線・曲線のツールで」 | 直線・曲線のツールで弧の一方の端から引き始め、途中に点を打たずに同じ弧のもう一方の端で終えると、planCloseOf → buildClosedPath(弧, tolerance, 描いた区間の種類) が弧を閉じる（足す区間はツールの種類。id を保つ）。途中に点を1つ以上打てば planCloseWithPoints で閉じる | 移す:JSDoc | `js/shapes/PathJoinRules.js` `planDrawnLineJoin`（JSDoc に足す。ソースは「同じ線の別の端点→打った途中の点を加えて閉じる」まで） |  |  |
| A3-1189 | 696「Phase 12-02。途中に点を1つ以上打てば今までどおり」 | 弧を閉じる動きを Phase 12-02 で入れた記録と、途中に点を打つ閉じ方・直線と今の曲線の同じ操作が「今までどおり」という比較 | 消す:経緯 |  |  |  |
| A3-1190 | 696「端点をまとめるとき除いたBの」 | 端点をまとめるとき除いた B の端点の側の引っ張る点を動かさないことは今の曲線と同じ | 移す:JSDoc | `js/shapes/PathJoinRules.js` `assembleOpenPath`（JSDoc に足す。695「端点をまとめるとき」と同じ事実） | PROJECT_ARCHITECTURE.md:695「端点をまとめるとき」 |  |
| A3-1191 | 696「結合した後の頂点の操作・角・区間の切り替えは」 | 結合した後の頂点の操作・角・区間の切り替えは曲がり方を持つ区間の約束どおりで、頂上の点・パスの途中になった弧の端の点は LINE_CORNER | 消す:ソース | `js/shapes/PathCornerRules.js` `CornerState`（LINE_CORNER の JSDoc） |  |  |
| A3-1192 | 696「結合しない限り弧の描画・ハンドル」 | 結合しない限り弧の描画・ハンドル・当たり判定・書き出しの ellipse・塗れないは「今のまま」という過去との比較 | 消す:経緯 |  |  |  |
| A3-1193 | 697「区間の種類（Phase 09-01b）」 | 区間の種類の見出しと Phase 09-01b の記録 | 消す:経緯 |  |  |  |
| A3-1194 | 697「結果は元の各区間の種類を保つ」 | 結果は元の各区間の種類を保つ。B を逆順にするときは区間の種類も逆順（形は変わらない）。端点が重なりまとめるときは、除いた端点につながっていた区間の種類を保つ | 消す:ソース | `js/shapes/PathJoinRules.js` `buildJoinedPath`・`assembleOpenPath`（JSDoc） |  |  |
| A3-1195 | 697「**間を埋める区間**の種類」 | 間を埋める区間の種類は、結合のボタン・J では直線（JOIN_GAP_SEGMENT_KIND。閉じる区間も直線）、線を描いて終えたとき（planDrawnLineJoin）は描いた区間の種類、端点のドラッグでは端点が重なるため生じない | 消す:ソース | `js/shapes/PathJoinRules.js` `JOIN_GAP_SEGMENT_KIND`・`planJoin`・`planDrawnLineJoin`・`planEndpointDragJoin`（JSDoc） | 12_shapes.md:13 |  |
| A3-1196 | 697「閉じる区間も直線。発注者の決定」 | 間を埋める区間を直線にする方針を発注者が決めた日付（2026-11-19）の記録 | 消す:経緯 |  |  |  |
| A3-1197 | 697「閉じるで両端が重なれば」 | 閉じるで両端が重なれば、閉じる区間は最後の区間の種類のまま（全区間が曲線なら1周なめらかな輪） | 消す:ソース | `js/shapes/PathJoinRules.js` `buildClosedPath`（JSDoc） |  |  |
| A3-1198 | 697「直線の区間と曲線の区間のつなぎ目は角」 | 直線の区間と曲線の区間のつなぎ目は角、曲線の区間どうしのつなぎ目はなめらか | 消す:ソース | `js/shapes/Path.js` `Path`（クラスJSDoc「角の点」「直線の区間との境目・開いたパスの端はもともと角」）・`js/shapes/PathJoinRules.js` `buildJoinedPath`（JSDoc「つないだ点・間を埋める区間の両端はなめらかな点（`corners`が偽）」） |  |  |
| A3-1199 | 697「（09-01aの決定）」 | つなぎ目の方針を決めた Phase 09-01a・発注者の決定（2026-11-19）への参照 | 消す:経緯 |  |  |  |
| A3-1200 | 698「角の点（Phase 09-02a）」 | 角の点の見出しと Phase 09-02a の記録 | 消す:経緯 |  |  |  |
| A3-1201 | 698「結合・描き足し・閉じるの結果は」 | 結合・描き足し・閉じるの結果は元の途中の角の点を角の点のまま保つ（B を逆順にするときは corners も頂点と一緒に逆順） | 消す:ソース | `js/shapes/PathJoinRules.js` `buildJoinedPath`・`buildJoinedPathAt`・`buildClosedPath`・`buildExtendedPath`（JSDoc） |  |  |
| A3-1202 | 698「**つながってできた点」 | つながってできた点（端点をまとめた点・間を埋める区間の両端・閉じたときの始点）はなめらかな点で、chainOf が開いた線の端の点の corners を常に偽にする唯一の箇所 | 消す:ソース | `js/shapes/PathJoinRules.js` `chainOf`（JSDoc） |  |  |
| A3-1203 | 698「組み立ては`assembleOpenPath`」 | 組み立ては assembleOpenPath・buildClosedPath・buildExtendedPath が points・kinds・corners を一緒に並べる | 消す:ソース | `js/shapes/PathJoinRules.js` `assembleOpenPath`（JSDoc「頂点・区間の種類・角の点の並べ方の規則はここだけに置く」） |  |  |
| A3-1204 | 698「角の点が無い入力の結果の」 | 角の点が無い入力の結果の toJSON() が「今までと同じ」という過去との比較 | 消す:経緯 |  |  |  |
| A3-1205 | 699「**やらないこと**」 | 自動で閉じない（2本の結合の結果の両端が重なっていても閉じない） | 消す:ソース | `js/shapes/PathJoinRules.js` `buildJoinedPathAt`（JSDoc「両端が重なっても閉じない」） |  |  |
| A3-1206 | 699「3本以上の結合」 | 3本以上の結合はしない | 消す:ソース | `js/shapes/PathJoinRules.js` `classifyJoin`（JSDoc。1本・2本だけを分類する） |  |  |
| A3-1207 | 699「矩形・円・閉じたパスの結合」 | 矩形・円・閉じたパスの結合はしない | 消す:ソース | `js/shapes/PathJoinRules.js` `isJoinableLine`（JSDoc） |  |  |
| A3-1208 | 699「（今の曲線の結合はPhase 09-03a」 | 今の曲線・弧の結合が Phase 09-03a・09-03b で可能になった記録 | 消す:経緯 |  |  |  |
| A3-1209 | 699「閉じたパスを開く（Phase 12-02で」 | 閉じたパスを開く専用のボタン・キーは無い（存在しないもの） | 移す:JSDoc | `js/shapes/PathSplitRules.js` `planSplitAtVertices`（JSDoc に足す。ソースは分割・区間の削除で閉じた形が開いたパスに分かれること（ファイル先頭の責務定義・`pieces`・`planSegmentDeletion`）まで。専用のボタン・キーが無いことは無い） |  |  |
| A3-1210 | 699「Phase 12-02で、閉じたパスを開く操作は」 | 閉じたパスを開く操作を Phase 12-02 で「分割」・「区間を消す」が兼ねることにした記録 | 消す:経緯 |  |  |  |
| A3-1211 | 700「**規則の詳細の正本**」 | 規則の詳細の正本は PathJoinRules.js の JSDoc（端点の組の優先順・まとめ方の手順）、という所在の案内 | 保留 | 正本の所在を述べる文で、冒頭の記載基準・3章のどちらに当たるか決められない |  |  |
| A3-1212 | 700「規則の関数は表示倍率を知らないため」 | 規則の関数は表示倍率を知らないため、tolerance は呼び出し側がワールドの長さへ換算して渡す | 消す:ソース | `js/shapes/PathJoinRules.js` ファイル先頭の責務定義 |  |  |
| A3-1213 | 700「`InputTracker`の`hitTolerance`は」 | InputTracker の hitTolerance は結合の許容距離と同じ5pxだが別の定義 | 移す:JSDoc | `js/core/InputTracker.js` `hitTolerance`（JSDoc に足す。ソースは値5とワールド換算まで） |  |  |
| A3-1214 | 701「端点を指定する入口（Phase 05-04）」 | 端点を指定する入口の見出しと Phase 05-04 の記録 | 消す:経緯 |  |  |  |
| A3-1215 | 701「公開の`buildJoinedPathAt`」 | buildJoinedPathAt・buildExtendedPath・canCloseByMergingEnds・planDrawnLineJoin・planEndpointDragJoin は、同じ規則・同じ組み立て関数で実装している（規則を二重に書かない）。planDrawnLineJoin は省ける第6引数 drawnKindSource で描いた区間の種類を読む作成途中の線を受け取る | 消す:ソース | `js/shapes/PathJoinRules.js`（コード。export）・`planDrawnLineJoin`（JSDoc） |  |  |
| A3-1216 | 701「`buildClosedPath`・`buildJoinedPathAt`・」 | buildClosedPath・buildJoinedPathAt・buildExtendedPath は間を埋める区間（描き足す区間）の種類を省ける末尾の引数で受け取る（既定は直線） | 消す:ソース | `js/shapes/PathJoinRules.js` `buildClosedPath`・`buildJoinedPathAt`・`buildExtendedPath`（JSDoc） |  |  |
| A3-1217 | 702「描き足しの規則」 | 描き足す区間は描いた区間の種類。元の id・色・太さ・塗り・重なり順の位置と、元の線の向きを保つ（描いた線の向きは使わない）。足す頂点が端点と重なる場合は何も起きない | 消す:ソース | `js/shapes/PathJoinRules.js` `buildExtendedPath`・`planDrawnLineJoin`（JSDoc） |  |  |
| A3-1218 | 703「吸い付きでの結合」 | 吸い付きでの結合でつなぐ端点は吸い付いた端点であり、いちばん近い端点の組ではない（planJoin の優先順とは別）。結果の扱い（基準の線 A・向き・色・太さ・塗り・id）は選択の結合と同じ | 消す:ソース | `js/shapes/PathJoinRules.js` `buildJoinedPathAt`・`planEndpointDragJoin`（JSDoc） |  |  |
| A3-1219 | 704「対象の図形（Phase 11-05）」 | 対象の図形の見出しと Phase 11-05 の記録 | 消す:経緯 |  |  |  |
| A3-1220 | 704「結合の対象は」 | 結合の対象は model.getEditableSelectedShapes()（PathJoiner）で、隠れている・ロックされている図形が選択に混ざっていても無視される | 消す:ソース | `js/edit/PathJoiner.js` `PathJoiner`（クラスJSDoc「前提（呼び出し側の責務）」） |  |  |
| A3-1221 | 704「結合の後の選択は」 | 結合の後の選択は結果の図形だけで、変えられない図形の選択は外れる | 消す:ソース | `js/core/VectorModel.js` `replaceShape`（JSDoc (5)） |  |  |
| A3-1222 | 704「今までどおり」 | 結合の後の選択が「今までどおり」結果の図形だけ、という過去との比較 | 消す:経緯 |  |  |  |
| A3-1223 | 695「は今までどおり何もしない」 | 今の曲線の「曲線に」が「今までどおり」何もしない、という過去との比較 | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:695「今の曲線の「曲線に」は」 |  |
| A3-1224 | 673「隠した図形・名前・フォルダ・ロック」 | 隠した図形・名前・フォルダ・ロックは戻らない | 消す:ソース | `js/io/FileContentReader.js` `FileContentReader`（クラスJSDoc「■ 規則」。`source`が無ければ`elements`から組み立てる） | PROJECT_ARCHITECTURE.md:673「`source`の無いJSを開く・インポートすると」 |  |
| A3-1225 | 673「ロックなし・フォルダなしで入り」 | フォルダなしで入る（資料の記述。実コードと食い違う、5章） | 消す:ソース | `js/io/FileContentReader.js` `FileContentReader`（クラスJSDoc「■ 規則」。`compoundPath`は複合パスのフォルダとして読む） | PROJECT_ARCHITECTURE.md:673「`source`の無いJSを開く・インポートすると」 | 相違 |
| A3-1226 | 671「（既存の呼び方を保つため）」 | getShapes() を渡しても例外にならないのは既存の呼び方を保つため、という過去の呼び出しとの互換の説明 | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:671「保存・出力・復元・追加の経路は」 |  |
| A3-1227 | 697「確定した瞬間につなぎ目の近くの形」 | 確定した瞬間につなぎ目の近くの形が少し変わるのは許容し、描いている間に元の線を含めた形を見せる仕組みは作らない | 移す:JSDoc | `js/shapes/PathJoinRules.js` `buildJoinedPath`（JSDoc に足す。ソースに許容する旨・見せる仕組みを作らない旨は無い） | PROJECT_ARCHITECTURE.md:697「直線の区間と曲線の区間のつなぎ目は角」 |  |
