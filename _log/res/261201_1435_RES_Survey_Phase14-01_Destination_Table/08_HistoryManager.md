# 行き先の表：`08_HistoryManager.md`
* 元の資料：`./_doc/arch/08_HistoryManager.md`
* 表が覆う行の範囲：1〜15行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`08-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 08-001 | 1「HistoryManager.js」 | HistoryManager.js は編集操作の履歴（前後の組の列・位置・上限）の保持と、記録・取り消し・やり直し・リセット・可否の照会を担う | 消す:ソース | `js/core/HistoryManager.js` 先頭の責務定義 |  |  |
| 08-002 | 2「公開メソッド」 | 公開メソッドの一覧（beginEdit・commitEdit・undo・redo・canUndo・canRedo・clear・onChange）と export HISTORY_LIMIT が唯一の定義箇所 | 消す:ソース | `js/core/HistoryManager.js` `HistoryManager`（コード）、`js/core/HistoryManager.js` `HISTORY_LIMIT`（JSDoc「唯一の定義箇所」） | PROJECT_ARCHITECTURE.md:607 |  |
| 08-003 | 3「まとめの鍵（Phase 08-03。」 | まとめの鍵を足したPhase番号と3章への参照 | 消す:経緯 |  |  |  |
| 08-004 | 3「同じ鍵で続けて記録された」 | 同じ鍵で続けて記録された編集操作を新しいエントリを足さず直前の1件へ畳む（beforeは据え置き、afterだけ更新）。鍵の中身は解釈しない | 消す:ソース | `js/core/HistoryManager.js` `HistoryManager` クラスのJSDoc・`js/core/HistoryManager.js` `HistoryManager.commitEdit` のJSDoc（鍵は完全一致の比較のみ＝コード） | PROJECT_ARCHITECTURE.md:604 |  |
| 08-005 | 4「畳む条件」 | 畳む条件は groupKey が空でない文字列・直前の鍵と同じ・位置が0より大。省略・空文字列は畳まず1件記録する | 消す:ソース | `js/core/HistoryManager.js` `HistoryManager.commitEdit` のJSDoc | PROJECT_ARCHITECTURE.md:604 |  |
| 08-006 | 5「往復で消える」 | 畳んだ結果 before と after の作業データが同一ならエントリを取り除き、位置を1つ戻し、鍵を忘れる（残すと次の同じ鍵が無関係な前のエントリへ畳まれるため） | 消す:ソース | `js/core/HistoryManager.js` `HistoryManager.commitEdit` のJSDoc・コード内コメント | PROJECT_ARCHITECTURE.md:604 |  |
| 08-007 | 6「鍵を忘れる契機」 | undo・redo・clear・鍵なし／別の鍵での記録・往復で取り除いたとき鍵を忘れる。鍵を覚えている間は位置＝エントリ数で、畳む処理は履歴の破棄・上限の判定をしない。前後が同じで記録しなかった commitEdit は鍵を変えない | 消す:ソース | `js/core/HistoryManager.js` `HistoryManager` の非公開フィールド `#lastGroupKey` のJSDoc・`js/core/HistoryManager.js` `HistoryManager.commitEdit` のJSDoc | PROJECT_ARCHITECTURE.md:607 |  |
| 08-008 | 7「通知と戻り値」 | 畳んだとき・往復で取り除いたときも変更通知する。commitEdit の戻り値は履歴に記録として残ったか（新しい・畳んで残った＝true、前後が同じ・往復で消えた・beginEdit なし＝false） | 消す:ソース | `js/core/HistoryManager.js` `HistoryManager.commitEdit` のJSDoc（@returns） |  |  |
| 08-009 | 7「既存の呼び出し元は戻り値を使わない」 | commitEdit の戻り値は既存の呼び出し元が使っていない | 消す:ソース | `js/core/HistoryManager.js` `HistoryManager.commitEdit` の各呼び出し元のコード（コード） |  |  |
| 08-010 | 8「テスト」 | HistoryManager のテストは test/core/HistoryManager.test.js にある | 消す:ソース | `test/core/HistoryManager.test.js` 先頭の責務定義 |  |  |
| 08-011 | 9「スナップショットの項目（Phase 11-04a）」 | スナップショットの項目を足したPhase番号 | 消す:経緯 |  |  |  |
| 08-012 | 9「を足した（JSDocのみ。コードは変えていない」 | Snapshot に省略可の項目を足した・JSDoc のみでコードは変えていないという記録 | 消す:経緯 |  |  |  |
| 08-013 | 9「typedef`Snapshot`に省略可」 | Snapshot の省略可の項目 selectedGroupIds（選んでいるフォルダのid）・collapsedGroupIds（閉じているフォルダのid）。本クラスは中身を解釈せず、記録時の比較は document の JSON.stringify だけ | 消す:ソース | `js/core/HistoryManager.js` `Snapshot` のtypedef・`js/core/HistoryManager.js` `HistoryManager.commitEdit` のJSDoc |  |  |
| 08-014 | 9「`SnapshotAdapter.capture`は`document`」 | SnapshotAdapter.capture は document から折りたたみ collapsed を外すので、折りたたみの変更だけでは前後が同じで記録されず、まとめの鍵の往復の判定も折りたたみで変わらない。フォルダの選択・閉じているフォルダは restore の入力として運ばれるだけで比較に入らない | 消す:ソース | `js/edit/SnapshotAdapter.js` `SnapshotAdapter.capture` のJSDoc（「collapsedを含まないため、履歴の比較・まとめの鍵の結果は折りたたみで変わらない」）・`js/core/HistoryManager.js` `Snapshot` のtypedef | PROJECT_ARCHITECTURE.md:576 |  |
| 08-015 | 10「知らないこと」 | HistoryManager は DOM・図形種別・図形固有のプロパティ名・作業データの中身を知らず、import を持たない | 消す:ソース | `js/core/HistoryManager.js` 先頭の責務定義・`js/core/HistoryManager.js` `HistoryManager` クラスのJSDoc・import の無さ（コード） |  |  |
| 08-016 | 11「スナップショットの取得・適用は」 | スナップショットの取得・適用はコンストラクタで注入される { capture, restore } へ委譲する。実体は edit/SnapshotAdapter | 消す:ソース | `js/core/HistoryManager.js` `HistoryCallbacks` のtypedef・`js/edit/SnapshotAdapter.js` 先頭の責務定義 |  |  |
| 08-017 | 11「`core/`から`io/`をimportしないため」 | capture・restore を注入にするのは core/ から io/ を import しないため（理由） | 移す:JSDoc | `js/core/HistoryManager.js` `HistoryCallbacks`（typedef のJSDocに、注入にする理由を足す） |  |  |
| 08-018 | 12「呼び出し元」 | beginEdit/commitEdit の呼び出し元の一覧（InputTracker・GroupEditor・main.js・ShapeInserter・PathJoiner・EndpointSnapper・ShapeStyleEditor・ShapeOrderEditor・NudgeEditor・ShapeAlignEditor・CompoundPathEditor） | 消す:ソース | `js/edit/GroupEditor.js` ほか各呼び出し元の `beginEdit`・`commitEdit` の呼び出し（コード） |  | 相違 |
| 08-019 | 12「Phase 11-04aから`ClipboardController」 | 切り取り・削除の記録の挟み方の変更、各エディタの機能を足したPhase番号（Phase 11-04a・12-04） | 消す:経緯 |  |  |  |
| 08-020 | 12「**まとめの鍵を渡すのは`NudgeEditor`だけ**」 | commitEdit へまとめの鍵を渡す呼び出し元は NudgeEditor だけ | 移す:JSDoc | `js/core/HistoryManager.js` `HistoryManager.commitEdit`（groupKey を渡す呼び出し元は `NudgeEditor` だけであることを足す） | PROJECT_ARCHITECTURE.md:589 |  |
| 08-021 | 12「`InputTracker`・`ShapeInserter`・`PathJoiner`」 | InputTracker・ShapeInserter・PathJoiner・EndpointSnapper・ShapeStyleEditor・ShapeOrderEditor・NudgeEditor・ShapeAlignEditor・GroupEditor・CompoundPathEditor へは EditRecorder として注入され、いずれも HistoryManager.js を import しない | 消す:ソース | `js/core/InputTracker.js` `EditRecorder` のtypedef（「HistoryManager.jsをimportせず、この2メソッドのみを呼ぶ」） |  |  |
| 08-022 | 12「`undo`/`redo`は`performUndo`」 | undo/redo は main.js の performUndo/performRedo のみが呼ぶ。clear は CanvasLibrary の切り替え処理のみ。onChange は main.js のボタン同期と CanvasLibrary の自動保存の契機 | 消す:ソース | `js/main.js` `performUndo`・`performRedo`（コード）、`js/core/HistoryManager.js` `HistoryManager.clear` のJSDoc（呼び出し元は CanvasLibrary のみ）、`js/edit/CanvasLibrary.js` 先頭付近の説明（契機は historyManager.onChange） |  |  |
| 08-023 | 13「変更通知」 | 変更通知は記録時（畳んだ・取り除いたときを含む）・適用成功時・clear() で実際に破棄したときのみ。beginEdit()・不記録の commitEdit() では通知しない。restore が false なら位置を動かさず通知しない | 消す:ソース | `js/core/HistoryManager.js` `HistoryManager.onChange` のJSDoc・`js/core/HistoryManager.js` `HistoryManager.undo` のJSDoc |  |  |
| 08-024 | 14「保存しない」 | 履歴はメモリ上のみ。進行中の入力操作の中断は呼び出し側の責務 | 消す:ソース | `js/core/HistoryManager.js` `HistoryManager` クラスのJSDoc |  |  |
| 08-025 | 15「注意」 | 記録ごとに serialize と JSON.stringify による比較が走り、最大100件×2のスナップショットを保持する。図形数が極端に多い場合は遅延・メモリを確認する | 移す:JSDoc | `js/core/HistoryManager.js` `HistoryManager.commitEdit`（記録ごとの比較の負荷と保持量の注意を足す） |  |  |
| 08-026 | 12「`ShapeOrderEditor`（重なり順の変更。」 | ShapeOrderEditor の apply は rearrangeItems を1件の編集操作（beginEdit/commitEdit）で挟む | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor.apply` のJSDoc（処理順3） |  |  |
| 08-027 | 12「色の欄はピッカー操作の確定時に1件」 | ShapeStyleEditor の色の欄はピッカー操作の確定時に1件として記録する | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor` クラスのJSDoc（ピッカー操作中の記録の方式） |  |  |
| 08-028 | 12「`ShapeAlignEditor`（整列・分布。鍵なし）」 | ShapeAlignEditor（整列・分布）は鍵を渡さない | 消す:ソース | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor.apply` のJSDoc（「まとめの鍵は渡さない」） |  |  |
| 08-029 | 12「鍵なし。スナップショットの`document`が」 | CompoundPathEditor（フォルダの複合パスの切り替え）は鍵を渡さない | 消す:ソース | `js/edit/CompoundPathEditor.js` `CompoundPathEditor.toggle`（`commitEdit()` を引数なしで呼ぶ。コード） |  |  |
| 08-030 | 12「取り消し1回で戻る」 | スナップショットの document が compound を含むため、複合パスの切り替えは取り消し1回で戻る | 移す:JSDoc | `js/edit/CompoundPathEditor.js` `CompoundPathEditor.toggle`（取り消し1回で戻る理由を足す） |  |  |
| 08-031 | 12「`ShapeInserter`（貼り付け・複製・インポート）」 | ShapeInserter（貼り付け・複製・インポート）が beginEdit/commitEdit を呼ぶ | 消す:ソース | `js/edit/ShapeInserter.js` 先頭の責務定義・`js/edit/ShapeInserter.js` `ShapeInserter` の `insertDocument` 周辺のJSDoc（「beginEdit/commitEditで1回だけ挟む」） |  |  |
| 08-032 | 12「`main.js`（`?dev`の復元）」 | main.js は ?dev の復元で beginEdit/commitEdit を1件の編集操作として呼ぶ | 消す:ソース | `js/main.js` `onImport` 前のコメント（「復元は1件の編集操作として履歴に記録する」） |  |  |
