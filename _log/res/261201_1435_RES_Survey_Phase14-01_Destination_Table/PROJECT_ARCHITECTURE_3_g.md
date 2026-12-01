# 行き先の表: PROJECT_ARCHITECTURE_3_g

* 元の資料: `./PROJECT_ARCHITECTURE.md`
* 表が覆う行の範囲: 867〜939行（本体3章 19.矢印キーでの微調整〜22.線を続けて引く）

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| A3-3001 | 867「19. **矢印キーでの微調整」 | 見出し「矢印キーでの微調整」と、キー入力から動かす対象の決定・移動・履歴までの呼び出しの連鎖 | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor`（クラスJSDoc）・`js/core/KeyboardShortcuts.js` `nudgeSelection`（typedefのJSDoc） |  |  |
| A3-3002 | 867「（Phase 08-03）」 | 導入したPhaseの番号 | 消す:経緯 |  |  |  |
| A3-3003 | 867「選んでいる図形、または選んでいる頂点を、矢印キーで1px」 | 選んでいる図形または頂点を矢印キーで1px（`Shift`併用で10px）ずつ動かす | 消す:ソース | `js/core/KeyboardShortcuts.js` `NUDGE_STEPS`（JSDoc）・`js/edit/NudgeEditor.js` `NudgeEditor`（クラスJSDoc） |  |  |
| A3-3004 | 867「新しい経路を作らず」 | 既存のキーの対応表と受理判定・既存の移動の入口（`moveShapes`・`updateVertices`）・既存の履歴の入口（`beginEdit`／`commitEdit`）に載せる | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor`（クラスJSDoc「依存の制約」）・`js/core/KeyboardShortcuts.js` `NUDGE_DIRECTIONS` | PROJECT_ARCHITECTURE.md:867「新しい経路を作らず」 |  |
| A3-3005 | 867「作業データ形式・書き出し形式・履歴のエントリの形は変えない」 | 作業データ形式・書き出し形式・履歴のエントリの形は変えない。版は当時の2のまま（今は5） | 消す:経緯 |  |  |  |
| A3-3006 | 867「`InputTracker`・`VectorModel`・図形クラスは変更していない」 | `InputTracker`・`VectorModel`・図形クラスは変更していない | 消す:経緯 |  |  |  |
| A3-3007 | 868「**流れ**：矢印キーの`keydown`」 | 矢印キーの`keydown`から`KeyboardShortcuts`の対応表（8エントリ）・注入コールバック`nudgeSelection`・`NudgeEditor.nudge`（対象の決定・鍵の組み立て・`beginEdit`→移動→`commitEdit`）までの流れ。対象が無ければ`false`で記録先に触れない | 消す:ソース | `js/edit/NudgeEditor.js` `nudge`・`#applyMove`（JSDoc）・`js/main.js`（コード `nudgeSelection: (delta) => nudgeEditor.nudge(...)`）・`js/core/KeyboardShortcuts.js`（コード 矢印キーの対応表） |  |  |
| A3-3008 | 868「再描画・ステータスバー・ボタンの同期は既存の」 | 再描画・ステータスバー・ボタンの同期は既存の`model.onChange`・`historyManager.onChange`の経路のみで、微調整専用の経路は無い | 消す:ソース | `js/main.js`（`// 7.9.`のコメント）・`js/edit/NudgeEditor.js` `NudgeEditor`（クラスJSDoc「再描画・UI同期を自分で呼ばない」） |  |  |
| A3-3009 | 868「キーの購読は`KeyboardShortcuts`の既存の1つのまま」 | キーの購読は`KeyboardShortcuts`の既存の1つのまま（過去の形との比較） | 消す:経緯 |  |  |  |
| A3-3010 | 869「動く量（1px・`Shift`で10px）と4方向」 | 動く量（1px・`Shift`で10px）と4方向の符号の定義は`NUDGE_STEPS`・`NUDGE_DIRECTIONS`の1か所だけで、ほかに同じ値を書かない | 移す:JSDoc | `js/core/KeyboardShortcuts.js` `NUDGE_STEPS`・`NUDGE_DIRECTIONS`（非公開定数。「矢印キーのエントリの組み立てでのみ用いる」まではJSDocにある。「ほかに同じ値を書かない」が未記載） |  |  |
| A3-3011 | 869「対象の決定とまとめの鍵の組み立て＝`core/NudgeTargetRules`」 | 対象の決定とまとめの鍵の組み立ては`core/NudgeTargetRules`（状態なし） | 消す:ソース | `js/core/NudgeTargetRules.js`（ファイル先頭の責務定義） |  |  |
| A3-3012 | 869「1件の編集操作の手順＝`edit/NudgeEditor`」 | 1件の編集操作の手順は`edit/NudgeEditor` | 消す:ソース | `js/edit/NudgeEditor.js`（ファイル先頭の責務定義） |  |  |
| A3-3013 | 869「まとめの鍵を畳む記録＝`HistoryManager`（6.）」 | まとめの鍵を畳む記録は`HistoryManager` | 消す:ソース | `js/core/HistoryManager.js` `commitEdit`（JSDoc） |  |  |
| A3-3014 | 869「配線＝`main.js`（生成・注入・受け渡しだけ」 | 配線は`main.js`で、生成・注入・受け渡しだけを行い判定を持たない | 消す:ソース | `js/main.js`（`// 7.9.`のコメント） |  |  |
| A3-3015 | 869「Phase 08-04：」 | `NudgeEditor`の呼び出し元が2つになった（Phaseの記録） | 消す:経緯 |  |  |  |
| A3-3016 | 869「矢印キー＝`nudge`＝まとめの鍵あり」 | `NudgeEditor`の呼び出し元は2つ（矢印キー＝`nudge`＝鍵あり／位置の数値入力＝`nudgeWithoutGrouping`＝鍵なし）で、対象の決め方・移動の手順は共通、違うのは`commitEdit`へ鍵を渡すかだけ | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor`（クラスJSDoc）・`#applyMove` | PROJECT_ARCHITECTURE.md:880 |  |
| A3-3017 | 870「**対象の決め方**：操作モードが選択」 | 操作モードが選択（`V`）なら選んでいる図形のうち変えられるもの、頂点の選択（`A`）なら選んでいる頂点が対象で、他方の選択は見ない。作成・キャンバス移動のモードでは対象なし | 消す:ソース | `js/core/NudgeTargetRules.js` `resolveNudgeTarget`（JSDoc）・`js/edit/NudgeEditor.js` `NudgeEditor`（クラスJSDoc「`getEditableSelectedIds`」） |  |  |
| A3-3018 | 870「頂点の位置は各図形の`getVertexIndexForHandle`」 | 頂点の位置は各図形の`getVertexIndexForHandle`・`getHandlePosition`の今の位置に移動量を足した絶対座標で`updateVertices`へ渡す。位置か頂点インデックスが求まらない組は飛ばし、1件も残らなければ対象なしと同じ扱い | 消す:ソース | `js/edit/NudgeEditor.js` `#buildVertexUpdates`（JSDoc）・`#applyMove` |  |  |
| A3-3019 | 871「**対象がないときは受理しない**：コールバックが`false`を返し」 | 対象がないときはコールバックが`false`を返し、`preventDefault()`せずブラウザ既定の動き（スクロール等）を妨げない。`beginEdit`も呼ばず履歴・通知に触れない | 消す:ソース | `js/core/KeyboardShortcuts.js` `nudgeSelection`（typedefのJSDoc）・`js/edit/NudgeEditor.js` `nudge`（JSDoc） |  |  |
| A3-3020 | 872「**まとめの区切り（続けて押した分が取り消し1件になる条件）**：鍵は」 | 鍵は`JSON.stringify`した対象（種類・図形idの並び・頂点の並び）で、同じ対象を続けて動かしたときだけ同じ鍵になる（区切り文字を自前で決めず、idやハンドル名の文字との衝突を避けるため） | 消す:ソース | `js/core/NudgeTargetRules.js` `buildNudgeGroupKey`（JSDoc） |  |  |
| A3-3021 | 872「(1)**別の編集操作**（鍵なし」 | 別の編集操作（鍵なし・別の鍵での記録）は区切りになる | 消す:ソース | `js/core/HistoryManager.js` `#lastGroupKey`・`commitEdit`（JSDoc） |  |  |
| A3-3022 | 872「(2)**選ぶ対象の変更**」 | 選ぶ対象の変更（次の微調整の鍵が変わる）は区切りになる | 消す:ソース | `js/core/NudgeTargetRules.js` `buildNudgeGroupKey`（JSDoc「対象が変わると別の鍵になる」） |  |  |
| A3-3023 | 872「(3)**取り消し/やり直し**」 | 取り消し/やり直し（`undo`・`redo`が鍵を忘れる）は区切りになる | 消す:ソース | `js/core/HistoryManager.js` `#lastGroupKey`（JSDoc「`undo`・`redo`・`clear`・鍵なしの記録で必ず忘れる」） |  |  |
| A3-3024 | 872「(4)**キャンバスの切り替え**」 | キャンバスの切り替え（切り替え処理が`HistoryManager.clear()`で履歴と鍵を空にする）は区切りになる | 消す:ソース | `js/core/HistoryManager.js` `clear`（JSDoc「呼び出し元は`CanvasLibrary`の切り替え処理のみ」）・`#lastGroupKey` |  |  |
| A3-3025 | 872「**パン・ズーム・表示の切り替えでは区切らない**」 | パン・ズーム・表示の切り替えは履歴に触れないため区切りにならない | 移す:JSDoc | `js/core/HistoryManager.js` `commitEdit`（JSDoc。この記述が未記載） |  |  |
| A3-3026 | 872「注意：(2)は「次の微調整の時点で対象が違うこと」で判定し」 | (2)は「次の微調整の時点で対象が違うこと」で判定し、選択の変更そのものは`HistoryManager`に届かない。間に別の編集操作が挟まらない限り、いったん別の対象を選んでから同じ対象を選び直して動かすと直前の微調整のまとまりへ畳まれる | 移す:JSDoc | `js/core/NudgeTargetRules.js` `buildNudgeGroupKey`（JSDocに「同じ対象を続けて動かしたときだけ同じ鍵」はあるが、選択の変更が記録先に届かないことと選び直しで畳まれることが未記載） |  |  |
| A3-3027 | 872「往復して元へ戻ったときはエントリが消える（6.）」 | 往復して元へ戻ったときは畳んだ結果のエントリが消える | 消す:ソース | `js/core/HistoryManager.js` `commitEdit`（JSDoc「往復して元へ戻った…そのエントリを取り除き」） |  |  |
| A3-3028 | 873「**スナップ・端点への吸い付きと無関係**：移動量は」 | 移動量はワールド座標のpx（表示倍率・スクロールを読まない）で、`UnitSnapRules`・`UnitSnapSettings`を読まず、動かした後に刻みへ丸めない（座標が小数の図形は小数のまま）。端点への吸い付きも働かせない | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor`（クラスJSDoc「スナップ（丸め）・端点への吸い付きを通さない」「依存の制約」） |  |  |
| A3-3029 | 874「**キーリピート**：押しっぱなしで連続して動く」 | 押しっぱなしで連続して動く（対応表の`repeatable: true`） | 消す:ソース | `js/core/KeyboardShortcuts.js`（矢印キーのエントリのコメントとコード `repeatable: true`） |  |  |
| A3-3030 | 874「1回ごとに作業データの直列化と前後の比較が走るが」 | 1回ごとに作業データの直列化と前後の比較が走るが、既存の編集操作1件と同じ仕組み | 消す:ソース | `js/core/HistoryManager.js` `commitEdit`（JSDoc「`JSON.stringify`の結果で比較する」） |  |  |
| A3-3031 | 874「性能の改善を目的とした変更は行っていない」 | 性能の改善を目的とした変更は行っていない | 消す:経緯 |  |  |  |
| A3-3032 | 875「**キーの受理**：矢印キーは`ctrl: false`のエントリのみ」 | 矢印キーは`ctrl: false`のエントリのみで、`Ctrl`・`Alt`付きは一致せずブラウザ・OSの操作を通す。`Shift`なしが`FORBIDDEN`で1px、`Shift`ありが`REQUIRED`で10px | 消す:ソース | `js/core/KeyboardShortcuts.js`（矢印キーのエントリのコメントとコード `ctrl: false`・`ShiftRule`・`NUDGE_STEPS`） |  |  |
| A3-3033 | 875「本作業の`Shift`は「10px動かす」の意味だけを持ち」 | `Shift`は「10px動かす」の意味だけを持ち、移動方向の限定（`Shift`+ドラッグ）とは別 | 移す:JSDoc | `js/core/KeyboardShortcuts.js` `NUDGE_STEPS`（JSDoc。10pxは記載済みだが、方向の限定とは別という点が未記載） | PROJECT_ARCHITECTURE.md:876 |  |
| A3-3034 | 875「入力欄にフォーカスがある間・ドラッグ中は既存の受理判定」 | 入力欄にフォーカスがある間・ドラッグ中は既存の受理判定（手順2・4・5）で動かない | 消す:ソース | `js/core/KeyboardShortcuts.js` `#handleKeyDown`（JSDoc「処理順」2・4・5） |  |  |
| A3-3035 | 876「発注者の決定（2026-11-17。」 | 発注者の決定の日付と「実装側の判断で変えてはならない」の注意書き | 消す:経緯 |  |  |  |
| A3-3036 | 876「(1) 動く量はスナップの設定に関係なく」 | 動く量はスナップの設定に関係なく1px、`Shift`と一緒なら10px。動かした後に刻みへ丸めない | 消す:ソース | `js/core/KeyboardShortcuts.js` `NUDGE_STEPS`（JSDoc）・`js/edit/NudgeEditor.js` `NudgeEditor`（クラスJSDoc） | PROJECT_ARCHITECTURE.md:873 |  |
| A3-3037 | 876「(2) まとめの区切りは別の編集操作」 | まとめの区切りは別の編集操作・選ぶ対象の変更・取り消し/やり直しのいずれか（キャンバスの切り替えも`clear()`で区切り）。パン・ズーム・表示の切り替えでは区切らない | 消す:ソース | `js/core/HistoryManager.js` `#lastGroupKey`（JSDoc）・`js/core/NudgeTargetRules.js` `buildNudgeGroupKey`（JSDoc） | PROJECT_ARCHITECTURE.md:872 |  |
| A3-3038 | 876「(3) 動かす対象がないときは何もせず」 | 動かす対象がないときは何もせず、ブラウザ側の既定の動きを妨げない | 消す:ソース | `js/core/KeyboardShortcuts.js` `nudgeSelection`（typedefのJSDoc） | PROJECT_ARCHITECTURE.md:871 |  |
| A3-3039 | 876「(4) 矢印キーの押しっぱなしで連続して動く」 | 矢印キーの押しっぱなしで連続して動く | 消す:ソース | `js/core/KeyboardShortcuts.js`（矢印キーのエントリのコメント `repeatable: true`） | PROJECT_ARCHITECTURE.md:874 |  |
| A3-3040 | 876「(5) `Shift`は」 | `Shift`は「10px動かす」の意味だけを持つ | 移す:JSDoc | `js/core/KeyboardShortcuts.js` `NUDGE_STEPS`（JSDoc。方向の限定とは別という点が未記載） | PROJECT_ARCHITECTURE.md:875 |  |
| A3-3041 | 877「**やらないこと**：整列と分布（Phase 08-05で入った」 | 整列と分布はPhase 08-05で入った（予定・導入の記録） | 消す:経緯 |  |  |  |
| A3-3042 | 877「拡大縮小・回転・反転・外枠のハンドル」 | 拡大縮小・回転・反転・外枠のハンドル、頂点の追加・削除ほかは、この機能の範囲に入れなかった（作業範囲の記録） | 消す:経緯 |  |  |  |
| A3-3043 | 877「`Ctrl`＋矢印・`Alt`＋矢印への割り当て」 | `Ctrl`＋矢印・`Alt`＋矢印への割り当てはしない | 消す:ソース | `js/core/KeyboardShortcuts.js`（矢印キーのエントリのコメント「Ctrl（⌘）付きのエントリは作らず…Alt付きは#findBindingが常に不一致」） |  |  |
| A3-3044 | 877「微調整でのスナップの丸め・端点への吸い付き」 | 微調整でのスナップの丸め・端点への吸い付きはしない | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor`（クラスJSDoc「スナップ（丸め）・端点への吸い付きを通さない」） | PROJECT_ARCHITECTURE.md:873 |  |
| A3-3045 | 877「ボタンの追加、性能の改善」 | ボタンの追加・性能の改善はこの機能の範囲に入れなかった（作業範囲の記録） | 消す:経緯 |  |  |  |
| A3-3046 | 877「書き出しの際の座標の丸め」 | 書き出しの際の座標の丸めはしない | 移す:JSDoc | `js/io/SpriteSerializer.js` `SpriteSerializer.serialize`（JSDoc。`serialize`は`elements`・`bounds`を組み立てるが、座標を丸めない旨の記述も処理も無い。この記述が未記載） |  |  |
| A3-3047 | 877「（Phase 08-04で」 | 位置の数値入力はPhase 08-04で入った（導入の記録） | 消す:経緯 |  |  |  |
| A3-3048 | 878「矢印キーの受理判定（`event.code`での一致・」 | 矢印キーの受理判定（`event.code`での一致・`Shift`の分かれ方・キーリピート・入力欄とドラッグ中の見送り・`preventDefault()`の有無）は`document`・`KeyboardEvent`に依存し`node --test`で確かめられない | 消す:ソース | `test/core/KeyboardShortcuts.keydown.test.js`（ファイル先頭のコメント。仮の`document`を置いてkeydownハンドラの受理判定を検証している） |  | 相違 |
| A3-3049 | 878「`main.js`の`// 7.9.`の配線は`node --test`で確かめられない」 | `main.js`の`// 7.9.`の配線は`node --test`で確かめられない（テスト状況の記録） | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:938 |  |
| A3-3050 | 878「実際のキー操作は、発注者のテストプレイ」 | 実際のキー操作は発注者のテストプレイ（2026-11-17）で確認項目のすべてが問題なしだった | 消す:経緯 |  |  |  |
| A3-3051 | 878「自動テストの件数は`_doc/arch/16_test.md`」 | 自動テストの件数の記録（tests 1457） | 消す:経緯 |  |  |  |
| A3-3052 | 879「**対象**（Phase 11-05）」 | Phase 11-05の記録 | 消す:経緯 |  |  |  |
| A3-3053 | 879「矢印キーでの移動の対象は`getEditableSelectedIds()`」 | 矢印キーでの移動の対象は`getEditableSelectedIds()`で、変えられない図形が選択に混ざっていても動かない | 消す:ソース | `js/edit/NudgeEditor.js` `NudgeEditor`（クラスJSDoc「`model`は`getEditableSelectedIds`…図形の対象は変えられる図形に限る」） |  |  |
| A3-3054 | 879「頂点の選択モードの対象（選んだ頂点）は変えていない」 | 頂点の選択モードの対象（選んだ頂点）は変えていない（頂点の選択が変えられる図形だけのため） | 消す:経緯 |  |  |  |
| A3-3055 | 879「頂点のid引きの`getShapes()`は全部のまま」 | 頂点のid引きは`getShapes()`（全図形）を使う | 消す:ソース | `js/edit/NudgeEditor.js` `#buildVertexUpdates`（コード `this.#model.getShapes()`）・`NudgeEditor`（クラスJSDoc「`model`は…`getShapes`」） |  |  |
| A3-3056 | 879「は全部のまま」 | 頂点のid引きの`getShapes()`が「全部のまま」という過去の形との比較 | 消す:経緯 |  |  |  |
| A3-3057 | 880「20. **位置の数値入力」 | 見出し「位置の数値入力」と、オプションバーの欄から移動・履歴までの呼び出しの連鎖 | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor`（ファイル先頭の責務定義）・`js/palette/OptionBarPositionGroup.js`（ファイル先頭の責務定義） |  |  |
| A3-3058 | 880「（Phase 08-04）」 | 導入したPhaseの番号 | 消す:経緯 |  |  |  |
| A3-3059 | 880「選んでいる図形、または選んでいる頂点の位置を、ツールバー」 | 選んでいる図形または頂点の位置を、オプションバーの「位置」のまとまり（`#option-position-group`）のX・Yの数値の欄で指定する | 消す:ソース | `js/palette/OptionBarPositionGroup.js`（ファイル先頭の責務定義）・`js/edit/PositionInputEditor.js`（ファイル先頭の責務定義） |  |  |
| A3-3060 | 880「マウスでの移動（16.）・矢印キーでの微調整（19.）に続く」 | 「狙った位置に置く」入口としてマウスでの移動・矢印キーでの微調整に続く（導入順の記述） | 消す:経緯 |  |  |  |
| A3-3061 | 880「新しい判定・外枠の求め方・同期の経路を作らず」 | 既存のオプションバーの部品の作りと既存の移動・履歴の仕組みに載せる | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor`（クラスJSDoc「記録は`NudgeEditor.nudgeWithoutGrouping`に任せ…`HistoryManager`を持たない」） | PROJECT_ARCHITECTURE.md:880「新しい判定・外枠の求め方・同期の経路を作らず」 |  |
| A3-3062 | 880「作業データ形式・書き出し形式・履歴のエントリの形は変えない」 | 作業データ形式・書き出し形式・履歴のエントリの形は変えない（版はどちらも当時の2のまま。今は5） | 消す:経緯 |  |  |  |
| A3-3063 | 880「。欄の値は保存しない）」 | 欄の値は保存しない | 移す:JSDoc | `js/palette/OptionBarPositionGroup.js` `OptionBarPositionGroup`（クラスJSDoc。図形データ・選択状態に関与しない旨はあるが、欄の値を保存しない旨が未記載） | PROJECT_ARCHITECTURE.md:893 |  |
| A3-3064 | 880「`InputTracker`・`KeyboardShortcuts`・`FocusKeyYieldRules`」 | `InputTracker`・`KeyboardShortcuts`・`FocusKeyYieldRules`・`SpriteSerializer`・`ShapeExtentReader`・`VectorModel`・図形クラスは変更していない | 消す:経緯 |  |  |  |
| A3-3065 | 881「**流れ（表示）**：`model.onChange`」 | `model.onChange`から`syncOptionBarPositionGroup()`（起動時にも1回）・`getPositionView()`・`render(view)`の順に表示を同期する。選択の変更・モードの切り替え・移動・取り消し／やり直し・線の太さの変更・キャンバスの切り替えは`model.onChange`の通知で追従する | 消す:ソース | `js/main.js` `syncOptionBarPositionGroup`（JSDoc）・`// 7.10.`のコメント「表示の同期はmodel.onChangeのみで行う」 |  |  |
| A3-3066 | 881「基準点のボタンを押したときだけは図形が変わらず」 | 基準点のボタンを押したときだけは図形が変わらず`model.onChange`が来ないため、`transformInputSettings.onChange`も同じ`syncOptionBarPositionGroup`を呼ぶ | 消す:ソース | `js/main.js`（`// 7.10.`の`transformInputSettings.onChange(syncOptionBarPositionGroup)`の直前のコメント） |  |  |
| A3-3067 | 881「（Phase 10-03。27.）」 | Phase 10-03の記録 | 消す:経緯 |  |  |  |
| A3-3068 | 881「（位置の欄専用の再描画経路・`document`の購読は無い）」 | 位置の欄専用の再描画経路・`document`の購読は無い | 消す:ソース | `js/main.js`（`// 7.10.`のコメント「機能専用の同期経路は足さない」） |  |  |
| A3-3069 | 882「**流れ（入力）**：X・Yの欄の`change`」 | X・Yの欄の`change`から`onPositionChange(軸, 欄の文字列)`・`main.js`のコールバック・`PositionInputEditor.setPosition`（対象の決定・範囲の算出・`resolvePositionDelta`・`NudgeEditor.nudgeWithoutGrouping`）までの流れ。図形は線を含まない外枠の上の基準点の0×0の範囲、頂点は`computeVertexHandlesBounds` | 消す:ソース | `js/edit/PositionInputEditor.js` `setPosition`・`#resolveTargetAndBounds`（JSDoc）・`js/palette/OptionBarPositionGroup.js`（typedef `OptionBarPositionGroupActions` の `onPositionChange`） |  |  |
| A3-3070 | 882「Phase 10-03で図形の範囲を線を含む外枠の左上から変えた」 | Phase 10-03で図形の範囲を線を含む外枠の左上から変えた | 消す:経緯 |  |  |  |
| A3-3071 | 882「`false`が返ると（受理しない・対象なし・移動量0）」 | `false`が返ると（受理しない・対象なし・移動量0）`OptionBarPositionGroup`が最後に表示した内容で欄を書き戻す | 消す:ソース | `js/palette/OptionBarPositionGroup.js`（typedef `OptionBarPositionGroupActions` の `onPositionChange`） |  |  |
| A3-3072 | 883「**モジュールの分担**：DOM＝`palette/OptionBarPositionGroup`」 | DOMは`palette/OptionBarPositionGroup`（表示と通知のみ。importなし） | 消す:ソース | `js/palette/OptionBarPositionGroup.js`（ファイル先頭の責務定義・`OptionBarPositionGroup`のクラスJSDoc「importを持たず」） |  |  |
| A3-3073 | 883「規則＝`edit/PositionInputRules`」 | 規則は`edit/PositionInputRules`（欄に出す内容と移動量。状態なし） | 消す:ソース | `js/edit/PositionInputRules.js`（ファイル先頭の責務定義） |  |  |
| A3-3074 | 883「手順＝`edit/PositionInputEditor`」 | 手順は`edit/PositionInputEditor`（対象と範囲の解決、規則の呼び出し、`NudgeEditor`への受け渡し。`HistoryManager`を持たない） | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor`（クラスJSDoc） |  |  |
| A3-3075 | 883「移動と記録＝`edit/NudgeEditor`（`nudgeWithoutGrouping`）」 | 移動と記録は`edit/NudgeEditor`の`nudgeWithoutGrouping` | 消す:ソース | `js/edit/NudgeEditor.js` `nudgeWithoutGrouping`（JSDoc） |  |  |
| A3-3076 | 883「対象の決定＝`core/NudgeTargetRules.resolveNudgeTarget`」 | 対象の決定は`core/NudgeTargetRules.resolveNudgeTarget`（矢印キーの微調整と同じ規則） | 消す:ソース | `js/core/NudgeTargetRules.js` `resolveNudgeTarget`（JSDoc） |  |  |
| A3-3077 | 883「頂点の範囲＝`core/VertexHandleRules.computeVertexHandlesBounds`」 | 頂点の範囲は`core/VertexHandleRules.computeVertexHandlesBounds` | 消す:ソース | `js/core/VertexHandleRules.js` `computeVertexHandlesBounds`（JSDoc） |  |  |
| A3-3078 | 883「配線＝`main.js`の`// 7.10.`（生成・注入・同期のみ。」 | 配線は`main.js`の`// 7.10.`（生成・注入・同期のみ。判定を持たない）。`ShapeExtentReader`は`// 4.`で生成した同じインスタンスを受け、生成は`wiring/DisplayWiring`の内部と合わせて2か所 | 消す:ソース | `js/main.js`（`// 7.10.`のコメント）・`js/edit/ShapeExtentReader.js` `ShapeExtentReader`（クラスJSDoc「main.jsの`// 4.`とwiring/DisplayWiringの内部の2か所で生成する」） |  |  |
| A3-3079 | 884「（Phase 10-03で書き換え。Phase 08-04の定義は」 | Phase 10-03で書き換えた・Phase 08-04の定義は「発注者の決定」の注にある（Phaseの記録） | 消す:経緯 |  |  |  |
| A3-3080 | 884「図形（`V`）は**選択集合のうち変えられる図形全体の線を含まない外枠」 | 図形（`V`）の位置は、選択集合のうち変えられる図形全体の線を含まない外枠の上の基準点（9か所から1つ。初期は中心）。`getSelectedGeometryBounds()`の外枠を`resolveReferencePointPosition`で点にする | 消す:ソース | `js/edit/PositionInputEditor.js` `#resolveTargetAndBounds`（JSDoc）・`js/edit/ShapeExtentReader.js` `getSelectedGeometryBounds`（JSDoc）・`js/core/ReferencePointRules.js`（ファイル先頭の責務定義「外枠の四隅・辺の中央・中心の9か所」） |  |  |
| A3-3081 | 884「このため**線の太さを変えても図形の位置の表示は変わらない**」 | 外枠が線を含まないため、線の太さを変えても図形の位置の表示は変わらない | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor`（クラスJSDoc「図形は線を含まない外枠の上の基準点」） |  |  |
| A3-3082 | 884「ステータスバーの`W:`・`H:`・整列・分布・書き出しの`bounds`は」 | ステータスバーの`W:`・`H:`・整列・分布・書き出しの`bounds`は線を含む外枠を使う | 残す:2章 | `js/io/SpriteSerializer.js` `computeShapesBounds`（線を含む外枠の求め方の持ち主。どの図の機能にも書けてしまい、2通りにすると壊れる概念） | PROJECT_ARCHITECTURE.md:902 |  |
| A3-3083 | 884「は今のまま線を含む外枠」 | 線を含む外枠は「今のまま」という過去の形との比較 | 消す:経緯 |  |  |  |
| A3-3084 | 884「頂点（`A`）は**選んだ頂点全体の範囲の左上**」 | 頂点（`A`）の位置は選んだ頂点全体の範囲の左上（頂点の位置だけを囲む。線の太さは無関係・基準点によらない）。複数の頂点・図形は位置関係を保ったまま全部が動く | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor`（クラスJSDoc）・`js/core/VertexHandleRules.js` `computeVertexHandlesBounds`（JSDoc「線の太さは見ない」） |  |  |
| A3-3085 | 884「円・弧も外枠の上の基準点で表し」 | 円・弧も外枠の上の基準点で表し、座標の規則に図形種別の分岐を持たせない | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor`（クラスJSDoc「図形種別の分岐を持たない」） |  |  |
| A3-3086 | 884「指定しなかった軸は動かない」 | 指定しなかった軸は動かない（Xに入れたらX方向だけ動く） | 消す:ソース | `js/edit/PositionInputRules.js` `resolvePositionDelta`（JSDoc「指定した軸だけ動かし」） |  |  |
| A3-3087 | 884「基準点を変えると表示だけが変わり図形は変わらない」 | 基準点を変えると表示だけが変わり図形は変わらない | 消す:ソース | `js/main.js`（`// 7.10.`の`transformInputSettings.onChange`の直前のコメント「図形が変わらなくても…位置の欄を基準点の位置に直す」） |  |  |
| A3-3088 | 885「**数字の形と丸め**：欄に出す数字は」 | 欄に出す数字は`StatusReadoutRules.formatReadoutNumber`（小数第1位。`-0`・`-0.04`は`0.0`。ステータスバーの座標と同じ正本） | 消す:ソース | `js/edit/PositionInputRules.js` `buildPositionInputView`（JSDoc「丸めは`formatReadoutNumber`に任せ」）・`js/core/StatusReadoutRules.js` `formatReadoutNumber`（JSDoc） |  |  |
| A3-3089 | 885「入力は小数・負の値をそのまま受け付ける」 | 入力は小数・負の値をそのまま受け付ける | 消す:ソース | `js/edit/PositionInputRules.js` `resolvePositionDelta`（コード `Number(text)`） |  |  |
| A3-3090 | 885「**表示の丸めを移動量へ持ち込まない**：移動量は」 | 表示の丸めを移動量へ持ち込まない。移動量は「入れた値 − 範囲の左上（丸める前の実値）」 | 消す:ソース | `js/edit/PositionInputRules.js` `resolvePositionDelta`（JSDoc「欄の表示は小数第1位へ丸めるが、移動量は丸めない」） |  |  |
| A3-3091 | 885「座標が`10.04`の図形に`10`を入れると」 | 座標が`10.04`の図形に`10`を入れると`0.04`動く。表示は`10.0`のままだが実際には位置が変わるため取り消しが1件増える（仕様） | 移す:JSDoc | `js/edit/PositionInputRules.js` `resolvePositionDelta`（JSDoc。丸めない旨はあるが、この例と取り消しが1件増えることが未記載） |  |  |
| A3-3092 | 885「スナップ（刻みへの丸め。17.）・端点への吸い付き（12.）は」 | スナップ・端点への吸い付きは位置の欄に働かせない（`UnitSnapSettings`を読まない） | 消す:ソース | `js/edit/PositionInputRules.js` `resolvePositionDelta`（JSDoc）・`js/edit/PositionInputEditor.js` `PositionInputEditor`（クラスJSDoc「スナップ…を通さない」） |  |  |
| A3-3093 | 886「**確定の契機**：`change`（`Enter`・欄から出たとき」 | 確定は`change`だけ（`Enter`・欄から出たとき・欄の上下の矢印の操作）。`input`は購読せず、1文字打つごとに図形が動いたり取り消しの記録が増えないようにする | 消す:ソース | `js/palette/OptionBarPositionGroup.js` `OptionBarPositionGroup`（クラスJSDoc「■ 操作の通知」） |  |  |
| A3-3094 | 886「欄はフォーカスがある間は`model.onChange`で書き換えず」 | 欄はフォーカスがある間は`model.onChange`で書き換えず（打ち込み途中の値が消えないため）、`blur`で最後の表示へ書き戻す | 消す:ソース | `js/palette/OptionBarPositionGroup.js` `OptionBarPositionGroup`（クラスJSDoc「■ 表示の規則」） |  |  |
| A3-3095 | 886「受理されなかった入力（空・数値でない・同じ値）は」 | 受理されなかった入力（空・数値でない・同じ値）は図形を変えず、欄を実際の値へ戻す | 消す:ソース | `js/edit/PositionInputRules.js` `resolvePositionDelta`（JSDoc）・`js/palette/OptionBarPositionGroup.js`（typedef `OptionBarPositionGroupActions` の `onPositionChange`） |  |  |
| A3-3096 | 886「欄の矢印は`step="any"`のためブラウザ既定（1px）で」 | 欄の矢印は`step="any"`のためブラウザ既定（1px）で動き、1回ごとに確定される | 移す:JSDoc | `js/palette/OptionBarPositionGroup.js` `OptionBarPositionGroup`（クラスJSDoc。欄の矢印の操作で`change`が呼ばれる旨はあるが、`step="any"`でブラウザ既定の1pxになることが未記載。`step="any"`は`index.html`にある） |  |  |
| A3-3097 | 887「**確定1回が取り消し1件**：`nudgeWithoutGrouping`は」 | `nudgeWithoutGrouping`は`commitEdit()`を引数なしで呼び、まとめの鍵を渡さない。続けて確定しても畳まれず1回ごとに1件（矢印キーが畳むのとは別） | 消す:ソース | `js/edit/NudgeEditor.js` `nudgeWithoutGrouping`（JSDoc） |  |  |
| A3-3098 | 888「**欄を押せない見た目になる条件**：動かす対象がないとき」 | 動かす対象がないとき（何も選んでいない／`A`で頂点を1つも選んでいない／`P`・`H`のモード）、または範囲が求まらないとき、欄は`disabled`で空になる。`getPositionView`と`setPosition`が同じ対象の解決を共有する | 消す:ソース | `js/edit/PositionInputRules.js` `buildPositionInputView`（JSDoc）・`js/edit/PositionInputEditor.js` `#resolveTargetAndBounds`（JSDoc）・`js/core/NudgeTargetRules.js` `resolveNudgeTarget` |  |  |
| A3-3099 | 888「有限でない値（`formatReadoutNumber`が`—`を返す場合）は」 | 有限でない値（`formatReadoutNumber`が`—`を返す場合）は数値の欄に入れられないため、`PositionInputRules`が先に弾いて空＋押せないにする | 消す:ソース | `js/edit/PositionInputRules.js` `buildPositionInputView`（JSDoc「有限でない値は`formatReadoutNumber`が`—`を返すが…ここで先に弾いて空＋押せないにする」） |  |  |
| A3-3100 | 889「**キーとの関係**：位置の欄は`<input type="number">`で」 | 位置の欄は`<input type="number">`で、`FocusKeyYieldRules.isTextInputElement`の一覧に`number`があるためテキスト入力扱いになり、欄にフォーカスがある間は`KeyboardShortcuts`の受理判定の手順2により全ショートカットが働かない | 消す:ソース | `js/core/FocusKeyYieldRules.js` `TEXT_INPUT_TYPES`（コード 一覧に`number`）・`isTextInputElement`（JSDoc）、`js/core/KeyboardShortcuts.js` `#handleKeyDown`（JSDoc「処理順」2） |  |  |
| A3-3101 | 889「（`KeyboardShortcuts`・`FocusKeyYieldRules`・`InputTracker`は変更していない。」 | `KeyboardShortcuts`・`FocusKeyYieldRules`・`InputTracker`は変更していない。判定を足していない | 消す:経緯 |  |  |  |
| A3-3102 | 889「欄にフォーカスが残ったままの`Ctrl`+`Z`は」 | 欄にフォーカスが残ったままの`Ctrl`+`Z`はアプリの取り消しではなくブラウザの欄の文字の取り消しになる（アプリの取り消しはキャンバスのクリック等で欄の外へフォーカスを出してから） | 移す:JSDoc | `js/palette/OptionBarPositionGroup.js` `OptionBarPositionGroup`（クラスJSDoc。この記述が未記載） |  |  |
| A3-3103 | 890「**ドラッグ中は拒まない**：`main.js`のコールバックも」 | `main.js`のコールバックも`PositionInputEditor`も`inputTracker.isDragging()`を見ない（太さの欄と同じ判断）。拒むと打ち込んだ値が失われるため | 消す:ソース | `js/main.js`（`// 7.10.`のコメント「isDragging()は見ない。見ると打ち込んだ値が失われる」） |  |  |
| A3-3104 | 890「ドラッグ中に`Tab`で欄へフォーカスを移して確定すると」 | ドラッグ中に`Tab`で欄へフォーカスを移して確定すると、ドラッグの編集操作の`beginEdit`と対を崩し得る。通常のマウス操作では起こりにくく、対処していない | 移す:JSDoc | `js/edit/PositionInputEditor.js` `PositionInputEditor`（クラスJSDoc。この残る経路が未記載） |  |  |
| A3-3105 | 891「発注者の決定（2026-11-17。」 | 発注者の決定の日付と「実装側の判断で変えてはならない」の注意書き | 消す:経緯 |  |  |  |
| A3-3106 | 891「(1) 〔Phase 10-03で置き換え。上の」 | 図形の位置は線を含む外枠の左上という決定は、Phase 10-03で置き換えられた（今は線を含まない外枠の上の基準点） | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:884 |  |
| A3-3107 | 891「(2) 頂点を複数選んでいるときは頂点全体の範囲の左上」 | 頂点を複数選んでいるときは頂点全体の範囲の左上で、位置関係を保って全部が動く | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor`（クラスJSDoc） | PROJECT_ARCHITECTURE.md:884 |  |
| A3-3108 | 891「(3) 〔Phase 10-03で置き換え〕円・弧も外枠の左上」 | 円・弧も外枠の左上という決定は、Phase 10-03で置き換えられた | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:884 |  |
| A3-3109 | 891「(4) 欄の数字は小数第1位まで」 | 欄の数字は小数第1位まで、入力は小数・負の値をそのまま受け付ける | 消す:ソース | `js/edit/PositionInputRules.js` `buildPositionInputView`・`resolvePositionDelta`（JSDoc） | PROJECT_ARCHITECTURE.md:885 |  |
| A3-3110 | 891「(5) 動かす対象がないときは欄を押せない見た目にして空にする」 | 動かす対象がないときは欄を押せない見た目にして空にする | 消す:ソース | `js/edit/PositionInputRules.js` `buildPositionInputView`（JSDoc） | PROJECT_ARCHITECTURE.md:888 |  |
| A3-3111 | 891「(6) 数値の確定1回が取り消し1件」 | 数値の確定1回が取り消し1件（まとめの鍵を使わない） | 消す:ソース | `js/edit/NudgeEditor.js` `nudgeWithoutGrouping`（JSDoc） | PROJECT_ARCHITECTURE.md:887 |  |
| A3-3112 | 892「**発注者の決定（2026-11-22）**：2行目の位置〜大きさの並びを」 | 2行目の位置〜大きさの並びを`X: Y: │ W: 🔒 H: px`にするため、位置のまとまりの`px`の`<span>`を`index.html`から消した（変更の記録と日付） | 消す:経緯 |  |  |  |
| A3-3113 | 892「単位は大きさのまとまりの`px`1つ」 | 単位は大きさのまとまりの`px`1つ | 消す:ソース | `index.html`（コード 大きさのまとまりの`px`の`<span class="option-unit">`） |  |  |
| A3-3114 | 892「`OptionBarPositionGroup`は`#option-position-x`・」 | `OptionBarPositionGroup`は`#option-position-x`・`#option-position-y`だけを読む | 消す:ソース | `js/palette/OptionBarPositionGroup.js` `OptionBarPositionGroup`（コード 要素の解決） |  |  |
| A3-3115 | 892「まとまり・UI部品・ブロックの分け方は変えていない」 | まとまり・UI部品・ブロックの分け方は変えていない | 消す:経緯 |  |  |  |
| A3-3116 | 893「整列と分布（Phase 08-05で入った。21.）」 | 整列と分布はPhase 08-05で入った（導入の記録） | 消す:経緯 |  |  |  |
| A3-3117 | 893「（大きさ・角度の数値の欄・基準点の指定はPhase 10-03で入った。27.）」 | 大きさ・角度の数値の欄・基準点の指定はPhase 10-03で入った（導入の記録） | 消す:経緯 |  |  |  |
| A3-3118 | 893「変形（Phase 10-01・10-02・10-03で入った。25.〜27.）」 | 変形はPhase 10-01・10-02・10-03で入った（導入の記録） | 消す:経緯 |  |  |  |
| A3-3119 | 893「頂点の追加・削除、位置の」 | 頂点の追加・削除は、この機能の範囲に入れなかった（作業範囲の記録） | 消す:経緯 |  |  |  |
| A3-3120 | 893「位置の欄でのスナップの丸め・端点への吸い付き」 | 位置の欄でのスナップの丸め・端点への吸い付きはしない | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor`（クラスJSDoc「スナップ…を通さない」） | PROJECT_ARCHITECTURE.md:885 |  |
| A3-3121 | 893「欄の値の保存」 | 欄の値の保存はしない | 移す:JSDoc | `js/palette/OptionBarPositionGroup.js` `OptionBarPositionGroup`（クラスJSDoc。欄の値を保存しない旨が未記載） | PROJECT_ARCHITECTURE.md:880「。欄の値は保存しない）」 |  |
| A3-3122 | 894「**確認の状況**：`OptionBarPositionGroup`（DOM）・」 | `OptionBarPositionGroup`（DOM）・`main.js`の`// 7.10.`の配線・`index.html`の見た目と1280px幅での収まり・`type="number"`の`change`／`blur`／矢印の操作は`node --test`で確かめられない（確認状況の記録） | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:938 |  |
| A3-3123 | 894「確認項目を発注者へ提示済み」 | 確認項目を発注者へ提示済み（テストプレイで確かめる範囲） | 消す:経緯 |  |  |  |
| A3-3124 | 894「規則・手順は自動テストで確かめている」 | 規則・手順は自動テストで確かめている（件数は`_doc/arch/16_test.md`。tests 1496） | 消す:経緯 |  |  |  |
| A3-3125 | 895「**対象**（Phase 11-05）」 | Phase 11-05の記録 | 消す:経緯 |  |  |  |
| A3-3126 | 895「位置の欄に出す内容と動かす対象は、選んでいる中の変えられる図形」 | 位置の欄に出す内容と動かす対象は、選んでいる中の変えられる図形（`getEditableSelectedIds()`）と選んだ頂点。図形の外枠は`getSelectedGeometryBounds()`の線を含まない外枠 | 消す:ソース | `js/edit/PositionInputEditor.js` `PositionInputEditor`（クラスJSDoc「図形の対象は変えられる図形に限る」）・`#resolveTargetAndBounds` |  |  |
| A3-3127 | 895「変えられないものだけを選んでいるときは欄は空」 | 変えられないものだけを選んでいるときは欄は空（選択なしと同じ） | 消す:ソース | `js/edit/PositionInputEditor.js` `#resolveTargetAndBounds`（コード 対象なしで両方`null`）・`js/edit/PositionInputRules.js` `buildPositionInputView`（JSDoc） |  |  |
| A3-3128 | 897「21. **整列・分布 (」 | 見出し「整列・分布」と、ボタンから規則・移動・履歴までの呼び出しの連鎖 | 消す:ソース | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（ファイル先頭の責務定義）・`js/palette/OptionBarAlignGroup.js`（ファイル先頭の責務定義） |  |  |
| A3-3129 | 897「（Phase 08-05）」 | 導入したPhaseの番号 | 消す:経緯 |  |  |  |
| A3-3130 | 897「選んでいる複数の図形の位置を」 | 選んでいる複数の図形の位置を、オプションバーの「整列・分布」のまとまり（`#option-align-group`）の8つのボタンでそろえる（整列6種＝左・左右中央・右・上・上下中央・下、分布2種＝横方向に均等・縦方向に均等） | 消す:ソース | `js/palette/OptionBarAlignGroup.js`（ファイル先頭の責務定義）・`js/edit/ShapeAlignRules.js` `ShapeAlignOperation`（JSDoc） |  |  |
| A3-3131 | 897「マウスでの移動（16.）・矢印キーの微調整（19.）・位置の数値入力（20.）に続く」 | 「狙った位置に置く」4つめの入口として、マウスでの移動・矢印キーの微調整・位置の数値入力に続く（導入順の記述） | 消す:経緯 |  |  |  |
| A3-3132 | 897「新しい外枠の求め方・同期の経路は作らず、14.」 | 重なり順と同じ3層（規則＋編集操作＋DOM専任のUI部品）に、既存の移動の入口と履歴の入口に載せる | 消す:ソース | `js/edit/ShapeAlignRules.js`・`js/edit/ShapeAlignEditor.js`・`js/palette/OptionBarAlignGroup.js`（各ファイル先頭の責務定義） | PROJECT_ARCHITECTURE.md:897「新しい外枠の求め方・同期の経路は作らず、14.」 |  |
| A3-3133 | 897「Phase 11-03でUI部品はなくした」 | 重なり順のUI部品はPhase 11-03でなくした（変更の記録） | 消す:経緯 |  |  |  |
| A3-3134 | 897「作業データ形式・書き出し形式・履歴のエントリの形は変えない」 | 作業データ形式・書き出し形式・履歴のエントリの形は変えない（版はどちらも当時の2のまま。今は5） | 消す:経緯 |  |  |  |
| A3-3135 | 897「結果は図形の座標そのものに入り」 | 結果は図形の座標そのものに入り、別のデータを持たない | 移す:JSDoc | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（クラスJSDoc。この記述が未記載） |  |  |
| A3-3136 | 897「`InputTracker`・`KeyboardShortcuts`・`FocusKeyYieldRules`・`HistoryManager`」 | `InputTracker`・`KeyboardShortcuts`・`FocusKeyYieldRules`・`HistoryManager`・`SpriteSerializer`・図形クラス・`DisplayWiring`は変更していない | 消す:経緯 |  |  |  |
| A3-3137 | 898「**流れ（表示）**：`model.onChange` → `syncOptionBarAlignGroup()`」 | `model.onChange`から`syncOptionBarAlignGroup()`（起動時にも1回）・`ShapeAlignEditor.getAvailability()`（外枠の照会を1回だけ求め8操作それぞれ`canApplyAlign`）・`OptionBarAlignGroup.render(availability)`（8ボタンの`disabled`を当てるだけ）の順に表示を同期する | 消す:ソース | `js/main.js` `syncOptionBarAlignGroup`（JSDoc）・`js/edit/ShapeAlignEditor.js` `getAvailability`（JSDoc）・`js/palette/OptionBarAlignGroup.js` `render`（JSDoc） |  |  |
| A3-3138 | 898「選択の変更・移動・取り消し／やり直し・線の太さの変更・」 | 選択の変更・移動・取り消し／やり直し・線の太さの変更・キャンバスの切り替えは既存の`model.onChange`で追従し、専用の再描画経路・`document`の購読は無い | 消す:ソース | `js/main.js`（`// 7.11.`のコメント「表示の同期はmodel.onChangeのみで行う（機能専用の同期経路は足さない）」） |  |  |
| A3-3139 | 899「**流れ（入力）**：ボタンの`click`」 | ボタンの`click`から`onAlign(操作の文字列)`・`performShapeAlign`（ドラッグ中は不受理）・`ShapeAlignEditor.apply`（外枠の照会・`canApplyAlign`が偽なら`false`・未知の操作は`Error`・`computeAlignMoves`・`beginEdit`→`moveShapesBy`→`commitEdit`）までの流れ | 消す:ソース | `js/edit/ShapeAlignEditor.js` `apply`（JSDoc「処理順」）・`js/main.js` `performShapeAlign`（JSDoc）・`js/palette/OptionBarAlignGroup.js`（typedef `OptionBarAlignGroupActions` の `onAlign`） |  |  |
| A3-3140 | 900「**モジュールの分担**：規則＝`edit/ShapeAlignRules`」 | 規則は`edit/ShapeAlignRules`（操作の値の唯一の定義・移動量・押せるかの判定。状態なし・DOMなし・importなし。受け取るのは`id`と外枠の数値だけ） | 消す:ソース | `js/edit/ShapeAlignRules.js`（ファイル先頭の責務定義）・`ShapeAlignOperation`（JSDoc「操作の値の唯一の定義」） |  |  |
| A3-3141 | 900「手順＝`edit/ShapeAlignEditor`（操作モードを知らない・DOMなし）」 | 手順は`edit/ShapeAlignEditor`（操作モードを知らない・DOMなし） | 消す:ソース | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（クラスJSDoc「操作モードの知識を持たない」） |  |  |
| A3-3142 | 900「外枠の照会＝`edit/ShapeExtentReader.getSelectedBoundsPerShape`」 | 外枠の照会は`edit/ShapeExtentReader.getSelectedBoundsPerShape`（選択中の変えられる図形1つずつ。描画順） | 消す:ソース | `js/edit/ShapeExtentReader.js` `getSelectedBoundsPerShape`（JSDoc） |  |  |
| A3-3143 | 900「移動の反映＝`VectorModel.moveShapesBy`」 | 移動の反映は`VectorModel.moveShapesBy`（図形ごとに違う移動量をまとめて当てる。`shape.translate`へ委譲し、通知は1回） | 消す:ソース | `js/core/VectorModel.js` `moveShapesBy`（JSDoc） |  |  |
| A3-3144 | 900「DOM＝`palette/OptionBarAlignGroup`」 | DOMは`palette/OptionBarAlignGroup` | 消す:ソース | `js/palette/OptionBarAlignGroup.js`（ファイル先頭の責務定義） |  |  |
| A3-3145 | 900「配線＝`main.js`の`// 7.11.`（生成・注入・同期と」 | 配線は`main.js`の`// 7.11.`（生成・注入・同期と、`performShapeAlign`のドラッグ中の受理判定。そのほかの判定・計算を持たない） | 消す:ソース | `js/main.js`（`// 7.11.`のコメント）・`performShapeAlign`（JSDoc） |  |  |
| A3-3146 | 900「typedef`ShapeAlignAvailability`は`ShapeAlignEditor.js`と」 | typedef `ShapeAlignAvailability`は`ShapeAlignEditor.js`と`OptionBarAlignGroup.js`の二重定義。操作の値（文字列）は`ShapeAlignRules`・`ShapeAlignAvailability`のキー・`OptionBarAlignGroup`の対応表の3か所で同じ文字列で、変えるときはそろえる（ずれるとボタンが黙って押せない表示になる） | 消す:ソース | `js/edit/ShapeAlignEditor.js` `ShapeAlignAvailability`（typedefのJSDoc）・`js/edit/ShapeAlignRules.js` `ShapeAlignOperation`（JSDoc）・`js/palette/OptionBarAlignGroup.js`（対応表のJSDoc） |  |  |
| A3-3147 | 901「**整列の基準は選択全体の外枠**：全体の範囲は」 | 全体の範囲は`ShapeAlignRules`の中で各図形の外枠の和として求める（別の引数で受け取らない。`getSelectedBounds()`と同じ値） | 消す:ソース | `js/edit/ShapeAlignRules.js` `computeAlignMoves`（JSDoc「全体の範囲は`items`の外枠の和として本関数の中で求める」） |  |  |
| A3-3148 | 901「基準にする図形・キャンバスを基準にする仕組みは作らない」 | 基準にする図形・キャンバスを基準にする仕組みは作らない | 移す:JSDoc | `js/edit/ShapeAlignRules.js` `computeAlignMoves`（JSDoc。この記述が未記載） | PROJECT_ARCHITECTURE.md:911 |  |
| A3-3149 | 901「左・右・上・下は各図形の端を全体の端へ」 | 左・右・上・下は各図形の端を全体の端へ、左右中央・上下中央は各図形の中央を全体の中央へ動かす | 消す:ソース | `js/edit/ShapeAlignRules.js` `computeAlignMoves`（JSDoc「整列: 最小端＝…最大端＝…中央＝…」） |  |  |
| A3-3150 | 902「**外枠に線の太さを含める**：整列・分布・書き出しの`bounds`」 | 整列・分布・書き出しの`bounds`・ステータスバーの「大きさ」が使う線を含む外枠の求め方の正本は`SpriteSerializer.computeShapesBounds`（線を描く図形は線の太さの半分だけ外側へ広げる）で、2通りにしない | 残す:2章 | `js/io/SpriteSerializer.js` `computeShapesBounds`（線を含む外枠の求め方の持ち主） | PROJECT_ARCHITECTURE.md:884「ステータスバーの`W:`・`H:`・整列・分布・書き出しの`bounds`は」 |  |
| A3-3151 | 902「線を含まない外枠（`ShapeExtentReader.getSelectedGeometryBounds`。」 | 線を含まない外枠（`ShapeExtentReader.getSelectedGeometryBounds`。外枠のハンドル・回転・基準点・位置の欄・幅と高さの欄）は別で、`SpriteSerializer`の線を含まない求め方に任せる | 残す:2章 | `js/io/SpriteSerializer.js` `computeShapesGeometryBounds`（線を含まない外枠の求め方の持ち主） | PROJECT_ARCHITECTURE.md:884「図形（`V`）は**選択集合のうち変えられる図形全体の線を含まない外枠」 |  |
| A3-3152 | 902「（Phase 10-03から）」 | 位置の欄が線を含まない外枠を使うのはPhase 10-03からという記録 | 消す:経緯 |  |  |  |
| A3-3153 | 902「線の太さが違う図形を混ぜると「線の外側」がそろう（仕様）」 | 線の太さが違う図形を混ぜると「線の外側」がそろう（仕様） | 移す:JSDoc | `js/edit/ShapeAlignRules.js` `computeAlignMoves`（JSDoc。この記述が未記載） |  |  |
| A3-3154 | 902「円・弧・パス・曲線も外枠でそろえ、中心にしない」 | 円・弧・パス・曲線も外枠でそろえ、中心にしない（規則に図形種別の分岐を持たない） | 消す:ソース | `js/edit/ShapeAlignRules.js`（ファイル先頭の責務定義「図形は`id`と外枠の数値だけで扱う」）・`js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（クラスJSDoc「図形種別の分岐…を持たない」） |  |  |
| A3-3155 | 903「**分布は外枠どうしのすき間をそろえる（中心の間隔ではない）**：」 | 分布は外枠どうしのすき間をそろえる（中心の間隔ではない）。軸の`min`の昇順（同じ値は元の順）に並べ、すき間＝（全体の長さ − 各図形の長さの合計）÷（件数 − 1）。先頭は全体の端に置き、以降は直前の図形の置いた後の端＋すき間に置く | 消す:ソース | `js/edit/ShapeAlignRules.js` `computeAlignMoves`（JSDoc「分布: 軸のminの昇順…」） |  |  |
| A3-3156 | 903「したがって**並べた先頭は動かず、末尾の右端（下端）が」 | 並べた先頭は動かず、末尾の右端（下端）が全体の右端（下端）にそろう | 消す:ソース | `js/edit/ShapeAlignRules.js` `computeAlignMoves`（コード すき間の式と置き方。JSDocの「先頭は全体.minに置き、以降は直前の図形の置いた後のmax＋すき間」から導かれる） |  |  |
| A3-3157 | 903「重なっていてすき間が負でも同じ手順で計算する」 | 重なっていてすき間が負でも同じ手順で計算する（異常として扱わない） | 消す:ソース | `js/edit/ShapeAlignRules.js` `computeAlignMoves`（JSDoc「すき間が負（重なり）でも特別扱いしない」） |  |  |
| A3-3158 | 903「入れ子などで`max`が最大の図形が並べた末尾でないときは」 | 入れ子などで`max`が最大の図形が並べた末尾でないときは、末尾の図形が動いて右端が全体の右端にそろい、`max`が最大だった図形が動く場合がある（図形が横に並んでいる通常の場合は両端の図形が動かない） | 移す:JSDoc | `js/edit/ShapeAlignRules.js` `computeAlignMoves`（JSDoc。この記述が未記載） |  |  |
| A3-3159 | 904「**押せない条件**：その操作で**1pxも動く図形が無い**とき」 | その操作で1pxも動く図形が無いとき、または図形の数が足りないとき（整列は2つ未満、分布は3つ未満）は、そのボタンが`disabled` | 消す:ソース | `js/edit/ShapeAlignRules.js` `computeAlignMoves`・`canApplyAlign`（JSDoc）・`MIN_ITEMS_FOR_ALIGN`・`MIN_ITEMS_FOR_DISTRIBUTE`（コード 下限の値） |  |  |
| A3-3160 | 904「判定は`canApplyAlign`（`computeAlignMoves(...).length > 0`）の1か所で」 | 判定は`canApplyAlign`の1か所で、表示と手順の「何もしない」が同じ判定を共有する | 消す:ソース | `js/edit/ShapeAlignRules.js` `canApplyAlign`（JSDoc「押せる・押せないの判定と、手順の「何もしない」の判定はこの関数だけで行う」） |  |  |
| A3-3161 | 904「移動量0は許容量`1e-9`で判定する」 | 移動量0は許容量`1e-9`で判定する（分布は割り算・累積の足し算を使い、すでに均等でも誤差で極小の移動量が出るため）。含める移動量は計算した値のまま丸めない | 消す:ソース | `js/edit/ShapeAlignRules.js` `ZERO_MOVE_EPSILON`（JSDoc） |  |  |
| A3-3162 | 904「ボタンは`disabled`で始まる」 | ボタンは`disabled`で始まる | 消す:ソース | `index.html`（コード 整列・分布の8つのボタンの`disabled`属性） |  |  |
| A3-3163 | 905「**操作1回＝取り消し1件**：`commitEdit()`へまとめの鍵を渡さない」 | `commitEdit()`へまとめの鍵を渡さない。続けて2回そろえれば取り消しも2回必要で、動く図形が無い操作は`beginEdit`も呼ばず履歴に触れない | 消す:ソース | `js/edit/ShapeAlignEditor.js` `apply`（JSDoc「処理順」2・4） |  |  |
| A3-3164 | 906「**スナップ・端点への吸い付き・表示倍率と無関係**：」 | 移動量はワールド座標のpxで、`UnitSnapSettings`を読まず、そろえた結果の座標を刻みへ丸めない。端点への吸い付きも働かせず、表示倍率・スクロールを読まない | 消す:ソース | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（クラスJSDoc「ビュー変換（表示倍率・スクロール）・スナップの設定を読まない（値はワールド座標のpx）」）・`js/edit/ShapeAlignRules.js` `computeAlignMoves`（JSDoc「座標は丸めない」） |  |  |
| A3-3165 | 907「**ドラッグ中は受理しない**：`performShapeAlign`が」 | `performShapeAlign`が`inputTracker.isDragging()`を見て`false`を返す | 消す:ソース | `js/main.js` `performShapeAlign`（JSDoc）・`js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（クラスJSDoc「前提（呼び出し側の責務）ドラッグ中でないこと」） |  |  |
| A3-3166 | 907「ドラッグが開いている編集操作と」 | 重なり順と同じ。ドラッグが開いている編集操作と`beginEdit`／`commitEdit`の対を崩さないため。位置の欄・スタイルのように拒まない方針とは異なる | 移す:JSDoc | `js/main.js` `performShapeAlign`（JSDoc。ドラッグ中に不受理とする理由が未記載） |  |  |
| A3-3167 | 908「**操作モードを見ない**：`ShapeAlignEditor`は`getMode`を持たず」 | `ShapeAlignEditor`は`getMode`を持たず、選択中の変えられる図形の集合だけを対象にする | 消す:ソース | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（クラスJSDoc「操作モードの知識を持たない」「前提（呼び出し側の責務）」） |  |  |
| A3-3168 | 908「頂点の選択（`A`）でも、変えられる図形を選んでいれば押せる」 | 頂点の選択（`A`）でも変えられる図形を選んでいれば押せる（`A`へ切り替えた直後は`InputTracker.setMode`が選択を空にするため押せない。`A`のまま`Ctrl`+クリックで図形を2つ以上選べば押せる） | 移す:JSDoc | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（クラスJSDocの「前提」に、選択モード・頂点の選択モード以外では何もしない旨はあるが、`A`での押せる条件が未記載） |  |  |
| A3-3169 | 908「頂点（`A`で選んだ頂点）をそろえる機能は作らない」 | 頂点（`A`で選んだ頂点）をそろえる機能は作らない | 移す:JSDoc | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（クラスJSDoc。この記述が未記載） | PROJECT_ARCHITECTURE.md:911 |  |
| A3-3170 | 908「（後のPhaseで足せる作り）」 | 頂点をそろえる機能は後のPhaseで足せる作り（予定の記述） | 消す:経緯 |  |  |  |
| A3-3171 | 909「**キーを割り当てない**：ボタンだけ」 | キーを割り当てない（ボタンだけ） | 消す:ソース | `js/main.js`（`// 7.11.`のコメント「キーボードショートカットは割り当てない（ボタンのみ）」） |  |  |
| A3-3172 | 909「`FocusKeyYieldRules`は変更していない」 | `KeyboardShortcuts`・`InputTracker`・`FocusKeyYieldRules`は変更していない | 消す:経緯 |  |  |  |
| A3-3173 | 909「ボタンの`title`にキーを書かない」 | ボタンの`title`にキーを書かない | 消す:ソース | `index.html`（コード 整列・分布のボタンの`title`） |  |  |
| A3-3174 | 910「発注者の決定（2026-11-17。」 | 発注者の決定の日付と「実装側の判断で変えてはならない」の注意書き | 消す:経緯 |  |  |  |
| A3-3175 | 910「(1) 間隔を均等にするのは外枠どうしのすき間をそろえること」 | 間隔を均等にするのは外枠どうしのすき間をそろえること（両端の図形を動かさず、間の図形を動かす） | 消す:ソース | `js/edit/ShapeAlignRules.js` `computeAlignMoves`（JSDoc） | PROJECT_ARCHITECTURE.md:903 |  |
| A3-3176 | 910「(2) 対象は図形だけ（頂点の選択をそろえる機能は作らない）」 | 対象は図形だけ（頂点の選択をそろえる機能は作らない） | 移す:JSDoc | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（クラスJSDoc。頂点をそろえない旨が未記載） | PROJECT_ARCHITECTURE.md:908 |  |
| A3-3177 | 910「(3) すでにそろっていて1pxも動かない操作」 | すでにそろっていて1pxも動かない操作、図形の数が足りない操作のボタンは押せない見た目 | 消す:ソース | `js/edit/ShapeAlignRules.js` `canApplyAlign`（JSDoc） | PROJECT_ARCHITECTURE.md:904 |  |
| A3-3178 | 910「(4) キーボードショートカットは割り当てない」 | キーボードショートカットは割り当てない | 消す:ソース | `js/main.js`（`// 7.11.`のコメント） | PROJECT_ARCHITECTURE.md:909 |  |
| A3-3179 | 910「(5) 整列の基準は選択全体の外枠」 | 整列の基準は選択全体の外枠 | 消す:ソース | `js/edit/ShapeAlignRules.js` `computeAlignMoves`（JSDoc） | PROJECT_ARCHITECTURE.md:901 |  |
| A3-3180 | 910「（2026-11-16の決定）」 | 整列の基準を決めた日付の記録 | 消す:経緯 |  |  |  |
| A3-3181 | 910「(6) 操作1回が取り消し1件」 | 操作1回が取り消し1件 | 消す:ソース | `js/edit/ShapeAlignEditor.js` `apply`（JSDoc） | PROJECT_ARCHITECTURE.md:905 |  |
| A3-3182 | 911「**やらないこと**：頂点をそろえる機能」 | 頂点をそろえる機能はしない | 移す:JSDoc | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（クラスJSDoc。この記述が未記載） | PROJECT_ARCHITECTURE.md:908 |  |
| A3-3183 | 911「基準にする図形・キャンバスを基準にした整列」 | 基準にする図形・キャンバスを基準にした整列、指定した間隔の分布、中心の間隔をそろえる分布はしない | 移す:JSDoc | `js/edit/ShapeAlignRules.js` `computeAlignMoves`（JSDoc。この記述が未記載） | PROJECT_ARCHITECTURE.md:901・903 |  |
| A3-3184 | 911「、キー、大きさ・角度の欄、基準点、変形」 | キーを割り当てない | 消す:ソース | `js/main.js`（`// 7.11.`のコメント） | PROJECT_ARCHITECTURE.md:909 |  |
| A3-3185 | 911「大きさ・角度の欄、基準点、変形、頂点の追加・削除」 | 大きさ・角度の欄、基準点、変形、頂点の追加・削除は、この機能の範囲に入れなかった（作業範囲の記録） | 消す:経緯 |  |  |  |
| A3-3186 | 911「結果へのスナップの丸め・端点への吸い付き」 | 結果へのスナップの丸め・端点への吸い付きはしない | 消す:ソース | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（クラスJSDoc「スナップの設定を読まない」） | PROJECT_ARCHITECTURE.md:906 |  |
| A3-3187 | 912「**確認の状況**：`OptionBarAlignGroup`（DOM）・」 | `OptionBarAlignGroup`（DOM）・`main.js`の`// 7.11.`の配線・`index.html`の見た目と1280px幅での収まり（約1138px）は`node --test`で確かめられない（確認状況の記録） | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:938 |  |
| A3-3188 | 912「記号の見分けやすさ（記号は`⬅ ↔ ➡ ⬆ ↕ ⬇ ⋯ ⋮`の仮で」 | 記号は`⬅ ↔ ➡ ⬆ ↕ ⬇ ⋯ ⋮`の仮で、`index.html`のボタンの中身の1か所ずつで差し替えられる。環境によって絵文字表示になり大きさがそろわない可能性がある | 移す:先頭 | `index.html`（整列・分布のまとまり`#option-align-group`の8つのボタン（1023〜1030行付近）の直前へ、記号が仮であることと環境による表示の注意を書くHTMLコメントとして新設。記号はボタンの中身にだけあり、`index.html`にこのコメントが無い） |  |  |
| A3-3189 | 912「確認項目を発注者へ提示済み」 | 確認項目を発注者へ提示済み（テストプレイで確かめる範囲） | 消す:経緯 |  |  |  |
| A3-3190 | 912「規則・手順・`moveShapesBy`・外枠の照会は自動テストで確かめている」 | 規則・手順・`moveShapesBy`・外枠の照会は自動テストで確かめている（件数は`_doc/arch/16_test.md`。tests 1543） | 消す:経緯 |  |  |  |
| A3-3191 | 913「**対象**（Phase 11-05）」 | Phase 11-05の記録 | 消す:経緯 |  |  |  |
| A3-3192 | 913「整列・分布の対象は図形ごとの外枠」 | 整列・分布の対象は図形ごとの外枠（`getSelectedBoundsPerShape()`）の結果に従い、隠れている・ロックされている図形は対象に入らない | 消す:ソース | `js/edit/ShapeExtentReader.js` `getSelectedBoundsPerShape`（JSDoc「隠れている・ロックされている図形は含まない」） |  |  |
| A3-3193 | 913「（`ShapeAlignEditor`は変えていない）」 | `ShapeAlignEditor`は変えていない | 消す:経緯 |  |  |  |
| A3-3194 | 915「22. **直線・曲線のツールで線を続けて引く (」 | 見出し「直線・曲線のツールで線を続けて引く」と、入力から規則・モデル・履歴までの呼び出しの連鎖 | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（ファイル先頭の責務定義）・`js/shapes/PathJoinRules.js`（ファイル先頭の責務定義） |  |  |
| A3-3195 | 915「（Interrupt。2026-11-18。12.の端点への吸い付きに載せた別の流れ）」 | 追加した経緯（Interrupt・日付）と、12.の端点への吸い付きに載せた別の流れという位置づけ | 消す:経緯 |  |  |  |
| A3-3196 | 915「直線のツール（`1`）は、クリックごとに点を打ち」 | 直線のツール（`1`）は、クリックごとに点を打ち、決まった操作で終える。点2つで終えれば直線（`line`）、3つ以上ならパス（区間はすべて`'line'`の`path`。開いたまま終えれば開いたパス、始点に吸い付いて終えれば閉じたパス） | 消す:ソース | `js/shapes/PathJoinRules.js`（ファイル先頭の責務定義「点2つの開いた線は直線」）・`buildFinishedDrawnLine`（JSDoc） |  |  |
| A3-3197 | 915「新しい図形種別・履歴のエントリの形は無い」 | 新しい図形種別・履歴のエントリの形は無い（区間の種類・版は2章）（追加時の変更範囲の記録） | 消す:経緯 |  |  |  |
| A3-3198 | 915「弧・矩形・円のツール・選択（`V`）」 | 弧・矩形・円のツール・選択（`V`）・頂点の選択（`A`）・キャンバス移動（`H`）はこの流れを通らない | 消す:ソース | `js/edit/EndpointSnapper.js` `isDrawingLine`（JSDoc「弧・矩形・円の作成途中の図形は当たらない」）・`js/core/InputTracker.js`（クラスJSDoc「直線・曲線のツールで線を引いている途中」） |  |  |
| A3-3199 | 916「**曲線のツール**：曲線のツール（〜・`2`）も同じ操作・同じ流れで」 | 曲線のツール（〜・`2`）も同じ操作・同じ流れで、足す区間の種類だけが違う（`'smooth'`＝曲線の区間） | 消す:ソース | `js/shapes/PathJoinRules.js`（ファイル先頭の責務定義「足す区間の種類は作成途中の線のもの」）・`drawnSegmentKind`（JSDoc） |  |  |
| A3-3200 | 916「作成途中の線は`ShapeFactory.create('curve', …)`が作る」 | 作成途中の線は`ShapeFactory.create('curve', …)`が作る頂点2つ・区間1つ（`'smooth'`）の開いたパスから始まり（点1つの間は両側が仮の点で直線と同じ形）、足す区間の種類は作成途中の線の区間が持つ（`buildDrawnDraft`・`drawnSegmentKind`） | 消す:ソース | `js/core/ShapeFactory.js`（コード `curve`のエントリの`create`）・`js/shapes/PathJoinRules.js` `buildDrawnDraft`・`drawnSegmentKind`（JSDoc） |  |  |
| A3-3201 | 916「点2つで終えたら直線（`line`）、3つ以上なら曲線のパス」 | 点2つで終えたら直線（`line`）、3つ以上なら曲線のパス（全区間`'smooth'`の開いた／始点で閉じた） | 消す:ソース | `js/shapes/PathJoinRules.js` `buildFinishedDrawnLine`（JSDoc） |  |  |
| A3-3202 | 916「閉じたパスは1周がひとつの連なりで」 | 閉じたパスは1周がひとつの連なりで始点のところもなめらかになるため、始点へ吸い付いている間の形と閉じた後の形は始点付近で少し変わる | 移す:JSDoc | `js/shapes/PathJoinRules.js` `buildFinishedDrawnLine`（JSDoc。この記述が未記載） |  |  |
| A3-3203 | 916「曲線のパスも、直線のツールの線と同じ操作で既存の線とつながる」 | 曲線のパスも直線のツールの線と同じ操作で既存の線とつながる（描き足し・つながる・閉じるで描いた区間は曲線の区間）。描き始めが端点で点2つで開いたまま終えたときは、`line`を作らず元の線に曲線の区間を1つ描き足す | 消す:ソース | `js/shapes/PathJoinRules.js` `planDrawnLineJoin`（JSDoc「描き足す区間・間を埋める区間・閉じる区間は描いた区間の種類…`drawnKindSource`」）・`js/edit/EndpointSnapper.js` `finishDrawnLine`（JSDoc） |  |  |
| A3-3204 | 916「今の曲線（`curve`）は新しく作られず」 | 今の曲線（`curve`）は新しく作られず、読み込んだものだけが残る | 消す:ソース | `js/core/ShapeFactory.js`（コード `curve`のエントリの`create`が`Path`を作り、`fromJSON`が`Curve`を返す） |  |  |
| A3-3205 | 916「続けて引く線の形（`isDrawnLineShape`）は今の曲線を含まない」 | 続けて引く線の形（`isDrawnLineShape`）は今の曲線を含まない（結合できる線`isJoinableLine`だけが今の曲線を足す） | 消す:ソース | `js/shapes/PathJoinRules.js` `isDrawnLineShape`・`isJoinableLine`（JSDoc） |  |  |
| A3-3206 | 916「作成途中の線の組み立て・最後の点の操作は今のまま」 | 作成途中の線の組み立て・最後の点の操作は今のまま（過去の形との比較） | 消す:経緯 |  |  |  |
| A3-3207 | 916「今の曲線の端点から引き始める・今の曲線の端点で終えるとつながり」 | 今の曲線の端点から引き始める・端点で終えるとつながり（描き足し・結合。`chainOf`が今の曲線を読み替える）、描いた区間は描いた区間の種類、今の曲線の部分は曲がり方を持つ区間になる | 消す:ソース | `js/shapes/PathJoinRules.js` `chainOf`・`chainSourceOf`（JSDoc） |  |  |
| A3-3208 | 916「弧の端点（左端・右端）から引き始める」 | 弧の端点（左端・右端）から引き始める・端点で終えるとも同じようにつながり（`chainOf`が弧を頂点3つ・曲がり方を持つ区間2つに読み替える）、続けて引く線の形（`isDrawnLineShape`）は弧を含まない | 消す:ソース | `js/shapes/PathJoinRules.js` `chainSourceOf`・`arcChainSourceOf`・`isDrawnLineShape`（JSDoc） |  |  |
| A3-3209 | 916「同じ弧の両端の間を途中の点なしで引くと弧を閉じる」 | 同じ弧の両端の間を途中の点なしで引くと弧を閉じる（足す区間は描いた区間の種類。途中に点を1つ以上打っても閉じた形になる） | 消す:ソース | `js/shapes/PathJoinRules.js` `planCloseOf`・`planCloseWithPoints`・`buildClosedPath`（JSDoc「弧1本は…閉じたパスになる」） | PROJECT_ARCHITECTURE.md:932 |  |
| A3-3210 | 916「（Phase 12-02で変えた。」 | Phase 12-02で変えた（変更の記録） | 消す:経緯 |  |  |  |
| A3-3211 | 917「**線を引いている途中**＝直線・曲線のツールで1点目を打ってから」 | 線を引いている途中＝直線・曲線のツールで1点目を打ってから終えるまで（`DRAWING`で、作成途中の図形が続けて引く線の形＝直線・開いたパスのとき） | 消す:ソース | `js/edit/EndpointSnapper.js` `isDrawingLine`（JSDoc）・`js/shapes/PathJoinRules.js` `isDrawnLineShape`（JSDoc） |  |  |
| A3-3212 | 917「**曲線の区間**＝区間の種類`'smooth'`の区間」 | 曲線の区間＝区間の種類`'smooth'`の区間、直線の区間＝`'line'`の区間 | 消す:ソース | `js/shapes/Path.js` `SEGMENT_KIND_SMOOTH`・`SEGMENT_KIND_LINE`（JSDoc） |  |  |
| A3-3213 | 917「**曲線のパス**＝曲線の区間を1つ以上持つパス」 | 曲線のパス＝曲線の区間を1つ以上持つパス | 消す:ソース | `js/shapes/PathJoinRules.js` `isJoinableLine`・`segmentKindsOf`（JSDoc「曲線のパスを含む」） |  |  |
| A3-3214 | 917「**今の曲線**＝図形種別`curve`」 | 今の曲線＝図形種別`curve`（1本の2次の曲線。結合できる線だが続けて引く線の形ではない） | 消す:ソース | `js/shapes/PathJoinRules.js` `isJoinableLine`（JSDoc） |  |  |
| A3-3215 | 917「**打った点**＝クリックで確定した点」 | 打った点＝クリックで確定した点（1点目＝始点を含む。最後に打った点＝最後の点） | 消す:ソース | `js/shapes/PathJoinRules.js` `addDrawnPoint`・`getLastDrawnPoint`（JSDoc「打った点（先頭＝始点）＋付いてくる線の先（末尾）」） |  |  |
| A3-3216 | 917「**付いてくる線**＝最後の点からカーソルまでの未確定の区間」 | 付いてくる線＝最後の点からカーソルまでの未確定の区間、その先の点＝付いてくる線の先 | 消す:ソース | `js/shapes/PathJoinRules.js` `addDrawnPoint`・`isOnLastDrawnPoint`（JSDoc「付いてくる線の先（末尾）」） |  |  |
| A3-3217 | 917「**開いたまま終える**＝打った点だけで確定」 | 開いたまま終える＝打った点だけで確定（付いてくる線は捨てる） | 消す:ソース | `js/edit/EndpointSnapper.js` `finishDrawnLine`（JSDoc）・`js/shapes/PathJoinRules.js` `buildFinishedDrawnLine`（JSDoc） |  |  |
| A3-3218 | 917「**始点への吸い付き**＝作成途中の線の自分の始点への端点への吸い付き」 | 始点への吸い付き＝作成途中の線の自分の始点への端点への吸い付き（12.と同じ表示・距離で、結果の種類`kind: 'drawnStart'`で区別する。スナップとは別） | 消す:ソース | `js/shapes/EndpointSnapRules.js` `findDrawnLineSnapTarget`・`DRAWN_START_SNAP_KIND`・typedef `DrawnStartSnap`（JSDoc） |  |  |
| A3-3219 | 918「**状態の持ち主（二重に持たない）**：打った点の並びは」 | 打った点の並びは`VectorModel`の作成途中の図形（`#draftShape`）だけが持つ（二重に持たない） | 残す:2章 | `js/core/VectorModel.js` `#draftShape`（作成途中の図形。打った点の並びの持ち主。`InputTracker`などほかに点の並びを持たない） | PROJECT_ARCHITECTURE.md:919 |  |
| A3-3220 | 918「打った点が`k`個のとき頂点は`k + 1`個」 | 打った点が`k`個のとき頂点は`k + 1`個（末尾＝付いてくる線の先）。`k = 1`は`Line`（曲線のツールでは頂点2つの曲線のパス）、`k ≥ 2`は開いた`Path`（曲線のツールでは全区間が曲線の区間） | 消す:ソース | `js/shapes/PathJoinRules.js` `addDrawnPoint`・`buildDrawnDraft`（JSDoc） |  |  |
| A3-3221 | 918「付いてくる線の先の追従は既存の`model.updateDraft`」 | 付いてくる線の先の追従は`model.updateDraft` → 図形の`updateDraftEnd`（`Path`では最後の頂点を動かす） | 消す:ソース | `js/shapes/Path.js` `updateDraftEnd`（JSDoc「付いてくる線の先（最後の頂点）を動かす。呼ぶのは`VectorModel.updateDraft`」） |  |  |
| A3-3222 | 918「`InputTracker`は点の並びも吸い付きの新しい作業用フィールドも持たない」 | `InputTracker`は点の並びも吸い付きの新しい作業用フィールドも持たず、既存の`#drawStartSnap`（描き始めの端点）・`#drawEndSnap`（直前の`mousemove`の照会結果）だけを使う | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスJSDoc「点の並びはVectorModelの作成途中の図形だけが持ち、作業用フィールドも足さない」） |  |  |
| A3-3223 | 918「描画（アウトライン表示を含む）は`CanvasManager`が」 | 描画（アウトライン表示を含む）は`CanvasManager`が作成途中の図形をポリモーフィックに描く | 消す:ソース | `js/core/CanvasManager.js` `render`（JSDoc「(3)作成中の図形」を描く） |  |  |
| A3-3224 | 918「ポリモーフィックに描くため変更なし」 | 描画側は「変更なし」という変更範囲の記録 | 消す:経緯 |  |  |  |
| A3-3225 | 919「**モジュールの分担**：点の並びの規則＝`PathJoinRules`」 | 点の並びの規則は`PathJoinRules`（作成途中の線から点を打った線・最後の点を消した線・終えた線を組み立てる） | 消す:ソース | `js/shapes/PathJoinRules.js`（ファイル先頭の責務定義） |  |  |
| A3-3226 | 919「**直線とパスの作り分けは非公開の`buildLineOrPath`の1箇所**」 | 直線とパスの作り分けは非公開の`buildLineOrPath`の1箇所（第4引数で足す区間の種類を受ける）。作成途中の線の組み立ては`buildDrawnDraft`、足す区間の種類の取り出しは`drawnSegmentKind` | 消す:ソース | `js/shapes/PathJoinRules.js` `buildLineOrPath`・`buildDrawnDraft`・`drawnSegmentKind`（JSDoc） |  |  |
| A3-3227 | 919「最後の点の照会・付いてくる線の先が最後の点と重なるかの判定」 | 最後の点の照会・付いてくる線の先が最後の点と重なるかの判定・閉じられるか（打った点が3つ以上か）の判定 | 消す:ソース | `js/shapes/PathJoinRules.js` `getLastDrawnPoint`・`isOnLastDrawnPoint`・`canCloseDrawnLine`（JSDoc） |  |  |
| A3-3228 | 919「`planDrawnLineJoin`は途中の点が複数の線へ広がり」 | `planDrawnLineJoin`は途中の点が複数の線へ広がる | 消す:ソース | `js/shapes/PathJoinRules.js` `planDrawnLineJoin`（JSDoc「打った途中の点を加えて」） |  |  |
| A3-3229 | 919「頂点2つでは従来と同じ結果」 | 頂点2つでは従来と同じ結果（過去の形との比較） | 消す:経緯 |  |  |  |
| A3-3230 | 919「**置き場所の理由**：作り分けを使うのは`edit/EndpointSnapper`だけで」 | 置き場所の理由：作り分けを使うのは`edit/EndpointSnapper`だけで`PathJoinRules`は既にimport済み（`ShapeFactory`へ入口を足すと`edit/ → core/ShapeFactory`の例外の追加か、`VectorModel`が点の並びを読む＝図形固有の構造を知ることになる）／閉じたパスの頂点数の下限・結合できる線の判定・描き足しの組み立てを同じファイルで共有し二重定義を避ける。`ShapeFactory`は作り分けの入口にしない | 移す:JSDoc | `js/shapes/PathJoinRules.js` `buildLineOrPath`（JSDoc「直線とパスの作り分けの唯一の箇所」はあるが、置き場所の理由が未記載） | PROJECT_ARCHITECTURE.md:936「直線とパスの作り分けの置き場所は`PathJoinRules`」 |  |
| A3-3231 | 919「結合する吸い付きの規則＝`EndpointSnapRules.findDrawnLineSnapTarget`」 | 結合する吸い付きの規則は`EndpointSnapRules.findDrawnLineSnapTarget`（描き始めの端点を除いた端点＋条件を満たせば始点。`findSnapTarget`と走査を共有） | 消す:ソース | `js/shapes/EndpointSnapRules.js` `findDrawnLineSnapTarget`（JSDoc） |  |  |
| A3-3232 | 919「吸い付くだけの規則＝`VertexSnapRules`」 | 吸い付くだけの規則は`VertexSnapRules` | 消す:ソース | `js/shapes/VertexSnapRules.js`（ファイル先頭の責務定義） |  |  |
| A3-3233 | 919「丸め＝`UnitSnapRules.roundConstrainedPointFromOriginToUnit`」 | 丸めは`UnitSnapRules.roundConstrainedPointFromOriginToUnit`、向きの限定は`MoveDirectionRules.constrainMoveDirection` | 消す:ソース | `js/core/InputTracker.js` `#resolveDrawnLineEnd`（JSDoc） |  |  |
| A3-3234 | 919「作成途中の図形の置き換え＝`VectorModel.replaceDraft(shape)`」 | 作成途中の図形の置き換えは`VectorModel.replaceDraft(shape)`（呼び出し元は`edit/EndpointSnapper`のみ） | 消す:ソース | `js/core/VectorModel.js` `replaceDraft`（JSDoc「終えた線の組み立て直しで、edit/EndpointSnapperが呼ぶ」） |  |  |
| A3-3235 | 919「手順＝`EndpointSnapper`（`isDrawingLine`・」 | 手順は`EndpointSnapper`（`isDrawingLine`・`findDrawnLinePointSnap`・`findDrawnLineSnap`・`getDrawnLineLastPoint`・`clickDrawnLine`・`finishDrawnLine`・`removeDrawnLinePoint`。判定は規則の関数を呼ぶだけ） | 消す:ソース | `js/edit/EndpointSnapper.js`（ファイル先頭の責務定義・`EndpointSnapper`のクラスJSDoc） |  |  |
| A3-3236 | 919「配線＝`InputTracker`（注入された補助へ`isDrawingLine()`で照会するだけで」 | 配線は`InputTracker`（注入された補助へ`isDrawingLine()`で照会するだけで図形種別を知らない。補助が注入されない既定値では常に偽）・`main.js`・`KeyboardShortcuts` | 消す:ソース | `js/core/InputTracker.js`（クラスJSDoc・typedef の `isDrawingLine`「既定は常にfalse」） |  |  |
| A3-3237 | 919「で従来の2クリックの直線のまま」 | 補助が注入されない既定値では従来の2クリックの直線のまま（過去の形との比較） | 消す:経緯 |  |  |  |
| A3-3238 | 920「**操作ごとの流れ**：」 | 見出し「操作ごとの流れ」（以下の7項目の見出し） | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（クラスJSDoc）・`js/core/InputTracker.js`（クラスJSDoc） |  |  |
| A3-3239 | 921「1点目（描き始め）のクリック：従来のまま」 | 1点目（描き始め）のクリックは従来のまま（12.の「流れ（直線・曲線の描き始め）」を参照） | 消す:経緯 |  |  |  |
| A3-3240 | 922「`mousemove`：`Ctrl`の間は照会せず`null`」 | `mousemove`では、`Ctrl`の間は照会せず`null`、それ以外は`findDrawnLinePointSnap`で照会して`#drawEndSnap`へ保持・表示し、付いてくる線の先を吸い付けばその座標、吸い付かず`Shift`なら最後の点を基準に限定して丸めた位置にする | 消す:ソース | `js/core/InputTracker.js` `handleMouseMove`・`#resolveDrawnLineEnd`（JSDoc） |  |  |
| A3-3241 | 922「。Phase 12-03）」 | 結合する吸い付きと吸い付くだけの照会はPhase 12-03の記録 | 消す:経緯 |  |  |  |
| A3-3242 | 922「それ以外は従来どおり`roundPointToUnit`」 | 吸い付かず`Shift`もないときは従来どおり`roundPointToUnit`（過去の形との比較） | 消す:経緯 |  |  |  |
| A3-3243 | 923「クリック：`EndpointSnapper.clickDrawnLine`の判定の順（下）」 | クリックは`EndpointSnapper.clickDrawnLine`の判定の順に従う。終えたなら`IDLE`へ戻して`#resetSnapState()`、点を打ったなら`#drawEndSnap`を`null`・表示を消して続ける | 消す:ソース | `js/core/InputTracker.js` `handleClick`（JSDoc「線を引いている途中は…補助のclickDrawnLineへ委ねる」） |  |  |
| A3-3244 | 924「`Esc`（`cancelDraftOrClearSelection`の`DRAWING`の枝）」 | `Esc`では、線を引いている途中なら`finishDrawnLine`（開いたまま終える。始点だけなら何も残らない） | 消す:ソース | `js/core/InputTracker.js` `cancelDraftOrClearSelection`（JSDoc） |  |  |
| A3-3245 | 924「（弧・矩形・円）は従来どおり破棄」 | 直線・曲線以外のツール（弧・矩形・円）は`Esc`で作成途中の図形を破棄する | 消す:ソース | `js/core/InputTracker.js` `cancelDraftOrClearSelection`（JSDoc） |  |  |
| A3-3246 | 924「直線・曲線以外のツール（弧・矩形・円）は従来どおり破棄」 | 直線・曲線以外のツールは従来どおり破棄（過去の形との比較） | 消す:経緯 |  |  |  |
| A3-3247 | 925「`Backspace`/`Delete`・`Ctrl`+`Z`（・メニューの「取り消し」）」 | `Backspace`/`Delete`・`Ctrl`+`Z`（・メニューの「取り消し」）は最後の点を消す（`removeDrawnLinePoint`。始点だけなら引くのをやめる）。`Backspace`/`Delete`は`deleteLastLinePointOrSelection()`（引いていなければ選択（`V`）等は`deleteSelection()`、頂点の選択では点の削除）、`Ctrl`+`Z`は`performUndo`の取り消しの経路 | 消す:ソース | `js/core/InputTracker.js` `removeLastLinePoint`・`deleteLastLinePointOrSelection`（JSDoc）・`js/main.js` `performUndo`（JSDoc） |  |  |
| A3-3248 | 925「点を消した後、付いてくる線の先は消す前の位置のまま」 | 点を消した後、付いてくる線の先は消す前の位置のまま（照会結果と表示は消す）。キーのイベントはカーソル位置を持たないため | 移す:JSDoc | `js/core/InputTracker.js` `removeLastLinePoint`（JSDoc。照会結果と表示を消す旨はあるが、付いてくる線の先が消す前の位置のままである点と理由が未記載） |  |  |
| A3-3249 | 925「。Phase 12-01。29.」 | Phase 12-01の記録 | 消す:経緯 |  |  |  |
| A3-3250 | 926「ツールの切り替え（`V`・`A`・`P`・`H`・`I`・数字キー・」 | ツールの切り替えでは、`main.js`の`selectModeTool`・`selectShapeTool`・`startEyedropper`が先に`inputTracker.finishLineDrawing()`（線を引いている途中なら開いたまま終える）を呼んでから切り替える | 消す:ソース | `js/core/InputTracker.js` `finishLineDrawing`（JSDoc「呼び出し元はmain.jsのツールの切り替えの経路だけ」）・`js/main.js`（`selectModeTool`などのJSDoc） |  |  |
| A3-3251 | 926「**ドラッグ中（中ボタンのパン中）でも終える**」 | ドラッグ中（中ボタンのパン中）でも終える（終えないと続く`setMode`の中断が線を捨てるため）。パンのドラッグそのものは中断せず、記録は1件のまま。図形作成モードのまま図形のツールを選ぶ経路は`applyMode`を呼ばずパンは離すまで続く | 消す:ソース | `js/core/InputTracker.js` `finishLineDrawing`（JSDoc「ドラッグ中かは見ない…パンのドラッグそのものは中断しない」） |  |  |
| A3-3252 | 926「`ensureSelectMode`の経路（全選択・貼り付け・」 | `ensureSelectMode`の経路（全選択・貼り付け・同じ位置に貼り付け・選択の反転）・`prepareSwitch`・`prepareInsert`・`performRedo`・`onImport`は`finishLineDrawing`を通らず、`setMode`・`abortOngoingOperation`が線を捨てる | 移す:JSDoc | `js/core/InputTracker.js` `finishLineDrawing`（JSDocに「ほかの中断（setMode・abortOngoingOperation）は今までどおり捨てる」はあるが、`finishLineDrawing`を通らない経路の一覧が未記載） |  |  |
| A3-3253 | 926「従来どおり`setMode`・」 | `setMode`・`abortOngoingOperation`が線を捨てるのは従来どおり（過去の形との比較） | 消す:経緯 |  |  |  |
| A3-3254 | 927「パン・ズーム：従来のまま`DRAWING`を保つ」 | パン・ズームでも`DRAWING`を保つ | 消す:ソース | `js/core/InputTracker.js` `finishLineDrawing`（JSDoc「線を引いている途中のドラッグはDRAWINGを保ったままのパンだけ」） |  |  |
| A3-3255 | 927「パン・ズーム：従来のまま」 | パン・ズームは従来のまま（過去の形との比較） | 消す:経緯 |  |  |  |
| A3-3256 | 928「**クリックの判定の順（`clickDrawnLine`）**：1. `#drawEndSnap`が」 | クリックの判定の順：1. `#drawEndSnap`が始点への吸い付きで閉じられる（打った点が3つ以上）→閉じて終える。2. 付いてくる線の先が最後の点と重なる（距離は`JOIN_TOLERANCE_SCREEN_PX`の画面上5pxをワールドへ換算）→開いたまま終える（点が1つならやめる）。3. `#drawEndSnap`が端点への吸い付き→その線とつながって終える（`commitDrawnLine`）。4. それ以外→点を打つ（記録しない） | 消す:ソース | `js/edit/EndpointSnapper.js` `clickDrawnLine`（JSDoc「処理順」）・`js/shapes/PathJoinRules.js` `JOIN_TOLERANCE_SCREEN_PX`（コード） |  |  |
| A3-3257 | 928「「同じ位置で2回クリック」＝ダブルクリックはこれ」 | 「同じ位置で2回クリック」＝ダブルクリックは判定2.に当たる。`handleDoubleClick`は`resolveDoubleClickInsertTarget`が頂点の選択のモードでIDLEのときだけ図形のidを返し図形作成モードでは何もしないため、線を引いている途中のダブルクリックは2回の`click`として扱う | 消す:ソース | `js/core/InputTracker.js` `handleDoubleClick`（クラスJSDoc）・`js/core/VertexEditRules.js` `resolveDoubleClickInsertTarget`（JSDoc） |  |  |
| A3-3258 | 928「**吸い付くだけ（□。Phase 12-03）の`#drawEndSnap`は」 | 吸い付くだけ（□）の`#drawEndSnap`は`#toUsableSnap`で`null`と同じになるため、1.・3.に当たらず、2.を先に見て、4.で点を打つ（付いてくる線の先は直前の`mousemove`で吸い付いた頂点の座標へ動かしてあるため、その位置に点が打たれる） | 消す:ソース | `js/edit/EndpointSnapper.js` `#toUsableSnap`・`clickDrawnLine`（JSDoc）・`js/core/InputTracker.js` `handleMouseMove`（JSDoc「吸い付いていれば吸い付いた点の座標をそのまま」） |  |  |
| A3-3259 | 928「Phase 12-03）の`#drawEndSnap`は」 | 吸い付くだけ（□）はPhase 12-03の記録 | 消す:経緯 |  |  |  |
| A3-3260 | 928「□の位置で終えるには、同じ位置でもう一度クリック」 | □の位置で終えるには、同じ位置でもう一度クリックする（2.）・`Esc`・ツールの切り替え（開いたまま終える） | 移す:JSDoc | `js/edit/EndpointSnapper.js` `clickDrawnLine`（JSDoc。吸い付くだけの位置で終える操作の案内が未記載） |  |  |
| A3-3261 | 928「描き始めが□の線は描き始めの吸い付きが無い新しい線として扱われ」 | 描き始めが□の線は描き始めの吸い付きが無い新しい線として扱われ（`findDrawnLineSnap`・`clickDrawnLine`・`finishDrawnLine`とも）、打った点が3つ以上なら自分の始点に吸い付ける | 消す:ソース | `js/edit/EndpointSnapper.js` `findDrawnLineSnap`・`clickDrawnLine`・`finishDrawnLine`（JSDoc「`startSnap`…吸い付くだけ…は`null`と同じ扱い」） |  |  |
| A3-3262 | 928「この番号は`EndpointSnapper.js`のJSDocの「処理順」」 | この番号は`EndpointSnapper.js`のJSDocの「処理順」（先頭に「作成途中の図形が無ければ`false`」が入り2.〜5.になる）とずれる | 保留 | 資料自身の番号とJSDocの処理順のずれを述べる資料についての文。書き直した資料の冒頭の記載基準（`残す:冒頭`）にも、ソースへ移す先にも当たらないため、設計側が決める |  |  |
| A3-3263 | 929「**記録（取り消し1件）**：終えるたびに」 | 終えるたびに`EndpointSnapper`の中で`beginEdit`/`commitEdit`の1組。点を打つ・消すは`model.replaceDraft`（点が1つで消したときは`cancelDraft`）だけで記録先に触れず選択集合も変えない。5点打って終えた線は`Ctrl`+`Z`1回で丸ごと消え、`Ctrl`+`Y`で丸ごと戻る | 消す:ソース | `js/edit/EndpointSnapper.js` `#commitDrawnShape`（JSDoc「記録は1件」。「5点打って終えた線はCtrl+Z1回で丸ごと消え、Ctrl+Yで丸ごと戻る」の例は、記録が1件であることから導ける事実）・`removeDrawnLinePoint`・`clickDrawnLine`（JSDoc）・`js/core/VectorModel.js` `replaceDraft`（JSDoc「選択集合…に触れない」） |  |  |
| A3-3264 | 930「（Phase 11-03。2章」 | Phase 11-03の記録 | 消す:経緯 |  |  |  |
| A3-3265 | 930「終えた線が入る位置は、`EndpointSnapper.#commitDrawnShape`」 | 終えた線が入る位置は、`#commitDrawnShape`の`model.commitDraft({ atInsertTarget: true })`により描き込む先の場所（行の上・フォルダの中の一番上・フォルダの一番下。無ければ最前面） | 消す:ソース | `js/edit/EndpointSnapper.js` `#commitDrawnShape`（JSDoc）・`js/core/VectorModel.js` `commitDraft`（JSDoc） |  |  |
| A3-3266 | 930「Phase 11-04bで3つの形へ」 | 描き込む先をPhase 11-04bで3つの形にした（変更の記録） | 消す:経緯 |  |  |  |
| A3-3267 | 930「無ければ最前面）。以前の」 | 以前の「末尾（最前面）へ追加」ではない（過去の形との比較） | 消す:経緯 |  |  |  |
| A3-3268 | 930「描き込む先は終えるたびに終えた線になるため」 | 描き込む先は終えるたびに終えた線になるため、続けて引くと前の線のすぐ上へ次の線が入る | 消す:ソース | `js/core/VectorModel.js` `commitDraft`（JSDoc「確定した図形のすぐ上が新しい描き込む先になる」） |  |  |
| A3-3269 | 930「既存の線とつながって終える（描き足し・つながる・閉じるで」 | 既存の線とつながって終えるときは、結果は置き換える元の線の位置に入り（`replaceShape`。描き込む先のすぐ上へは動かさない）、描き込む先が結果の図形になる | 消す:ソース | `js/core/VectorModel.js` `replaceShape`（JSDoc「(4)`targetId`の位置の図形のアイテムの`shape`だけを…置き換え」「描き込む先は、`select`が偽で…結果の図形のすぐ上になる」）・`js/edit/EndpointSnapper.js` `#reflectDrawnJoin`（JSDoc） |  |  |
| A3-3270 | 930「点を打つ・最後の点を消す・`Esc`は`replaceDraft`」 | 点を打つ・最後の点を消す・`Esc`は`replaceDraft`・`cancelDraft`だけで描き込む先に触れない（`Esc`で開いたまま終えれば確定の1回） | 消す:ソース | `js/edit/EndpointSnapper.js`（クラスJSDoc「通知の回数」）・`js/core/VectorModel.js` `replaceDraft`（JSDoc） |  |  |
| A3-3271 | 930「**線を引いている途中に一覧の行を押す・ドラッグしても」 | 線を引いている途中に一覧の行を押す・ドラッグしても作成途中の線は残る。行の押下は`setInsertTarget`の経路で、`InputTracker`の`DRAWING`は保たれ、離した後に続きの点を打てる | 移す:JSDoc | `js/core/VectorModel.js` `setInsertTarget`（JSDoc。「図形・選択・作成中の図形・履歴には触れない」はあるが、行の押下の経路と`DRAWING`が保たれ離した後に続きの点を打てることが未記載） |  |  |
| A3-3272 | 930「行のドラッグは`ShapeOrderEditor.moveTo`（`#items`の入れ子だけを変え」 | 行のドラッグは`ShapeOrderEditor.moveTo`（`#items`の入れ子だけを変え`#draftShape`は`#items`に無い）ため、ドラッグしても作成途中の線は残る | 移す:JSDoc | `js/edit/ShapeOrderEditor.js` `moveTo`（JSDoc。作成途中の図形が`#items`に無く影響されない点が未記載） |  |  |
| A3-3273 | 930「確定時の描き込む先は、そのとき（途中で変えた後）の値で決まる」 | 確定時の描き込む先は、そのとき（途中で変えた後）の値で決まる | 消す:ソース | `js/core/VectorModel.js` `commitDraft`（JSDoc「位置は、この呼び出しで描き込む先を書き換える前の値」） |  |  |
| A3-3274 | 931「**`replaceDraft`の約束**：作成途中の図形があるときだけ働き」 | `replaceDraft`は、作成途中の図形があるときだけ働き（無い／`#shapes`の図形のときは何もしない）、渡された図形のidを`null`にし、直前に使った値（スタイル3つ）を当て、`#shapes`へは入れず、通知は1回 | 消す:ソース | `js/core/VectorModel.js` `replaceDraft`（JSDoc） |  |  |
| A3-3275 | 932「**既存の線とつながる・閉じる**：開いた線の端点から引き始め」 | 開いた線の端点から引き始め点を打って終えると、その線の続きとして伸びた1本（元のid・色・太さ・塗り・位置を保つ）。別の線の端点で終えるとつながった1本、両端とも別の線なら3本が1本 | 消す:ソース | `js/shapes/PathJoinRules.js` `planDrawnLineJoin`（JSDoc） |  |  |
| A3-3276 | 932「同じ線のもう一方の端点で終えると閉じる（頂点が3つ以上の開いたパスなら」 | 同じ線のもう一方の端点で終えると閉じる。頂点が3つ以上の開いたパスは途中の点なしでも閉じ、頂点2つの線・今の曲線・弧は途中の点なしでは閉じない | 消す:ソース | `js/shapes/PathJoinRules.js` `buildClosedPath`・`classifyJoin`・`planCloseOf`・`planCloseWithPoints`（JSDoc「弧1本は…閉じたパスになる」） | PROJECT_ARCHITECTURE.md:916 | 相違 |
| A3-3277 | 932「計画は`planDrawnLineJoin`（途中の点を足すときは端点と重なる点を足さない）」 | 計画は`planDrawnLineJoin`（途中の点を足すときは端点と重なる点を足さない） | 消す:ソース | `js/shapes/PathJoinRules.js` `planDrawnLineJoin`（JSDoc「足す頂点が端点と重なる場合は足さない」） |  |  |
| A3-3278 | 932「結果は元の区間の種類を保ち、足す区間・間を埋める区間は」 | 結果は元の区間の種類を保ち、足す区間・間を埋める区間は描いた区間の種類 | 消す:ソース | `js/shapes/PathJoinRules.js` `planDrawnLineJoin`（JSDoc「元の線の区間の種類は保つ」） |  |  |
| A3-3279 | 933「**角の点**：作成途中の線（`buildLineOrPath`・」 | 作成途中の線（`buildLineOrPath`・`buildDrawnDraft`・`addDrawnPoint`ほか）は角の点を持たない。終えた線が既存の線とつながる・閉じるときの角の点の扱いは11. | 移す:JSDoc | `js/shapes/PathJoinRules.js` `buildDrawnDraft`（JSDoc。作成途中の線は角の点を持たない旨が未記載） |  |  |
| A3-3280 | 934「**発注者の決定（2026-11-19）**：」 | 発注者の決定の日付 | 消す:経緯 |  |  |  |
| A3-3281 | 934「曲線の区間どうしのつなぎ目はなめらか／結合（ボタン・`J`）の間を埋める区間は直線」 | 曲線の区間どうしのつなぎ目はなめらか。結合（ボタン・`J`）の間を埋める区間は直線 | 消す:ソース | `js/shapes/PathJoinRules.js` `buildJoinedPath`（JSDoc「つないだ点・間を埋める区間の両端はなめらかな点…間を埋める区間は直線（発注者の決定）」）・`JOIN_GAP_SEGMENT_KIND`（コード） |  |  |
| A3-3282 | 935「**発注者の決定（2026-11-18）**：点が2つなら直線」 | 発注者の決定の日付 | 消す:経緯 |  |  |  |
| A3-3283 | 935「点が2つなら直線・3つ以上ならパス」 | 点が2つなら直線・3つ以上ならパス | 消す:ソース | `js/shapes/PathJoinRules.js` `buildFinishedDrawnLine`（JSDoc） | PROJECT_ARCHITECTURE.md:915 |  |
| A3-3284 | 935「終え方は「最後の点を」 | 終え方は「最後の点をもう1回クリック」「始点で閉じる」「`Esc`」「ほかのツールへの切り替え」 | 消す:ソース | `js/edit/EndpointSnapper.js` `clickDrawnLine`・`finishDrawnLine`（JSDoc）・`js/core/InputTracker.js` `cancelDraftOrClearSelection`・`finishLineDrawing`（JSDoc） | PROJECT_ARCHITECTURE.md:928 |  |
| A3-3285 | 935「`Shift`は線を引いている途中の付いてくる線の先も限定する」 | `Shift`は線を引いている途中の付いてくる線の先も限定する | 消す:ソース | `js/core/InputTracker.js` `#resolveDrawnLineEnd`（JSDoc） | PROJECT_ARCHITECTURE.md:922 |  |
| A3-3286 | 935「既存の線の端点から引き始めたときは自分の始点に吸い付かない」 | 既存の線の端点から引き始めたときは自分の始点に吸い付かない。始点への吸い付きは打った点が3つ以上のとき | 消す:ソース | `js/shapes/EndpointSnapRules.js` `findDrawnLineSnapTarget`（JSDoc「`startSnap`が`null`で`canCloseDrawnLine(drawn)`のときだけ…始点を候補にする」） |  |  |
| A3-3287 | 935「ツールを切り替えたら描いた分を残す」 | ツールを切り替えたら描いた分を残す | 消す:ソース | `js/core/InputTracker.js` `finishLineDrawing`（JSDoc） | PROJECT_ARCHITECTURE.md:926 |  |
| A3-3288 | 936「**現場設計セッションが決めた点**：」 | 現場設計セッションが決めたことを示す見出し（誰が決めたかの記録） | 消す:経緯 |  |  |  |
| A3-3289 | 936「直線とパスの作り分けの置き場所は`PathJoinRules`（上記）」 | 直線とパスの作り分けの置き場所は`PathJoinRules` | 移す:JSDoc | `js/shapes/PathJoinRules.js` `buildLineOrPath`（JSDoc。置き場所の理由が未記載） | PROJECT_ARCHITECTURE.md:919「**置き場所の理由**：作り分けを使うのは`edit/EndpointSnapper`だけで」 |  |
| A3-3290 | 936「線を引いているかの判定は「作成途中の図形が続けて引く線の形か」」 | 線を引いているかの判定は「作成途中の図形が続けて引く線の形か」（`isDrawingLine`＝`isDrawnLineShape`。直線・開いたパスで、区間の種類を問わない。図形種別の文字列を新たに比べない） | 消す:ソース | `js/edit/EndpointSnapper.js` `isDrawingLine`・`js/shapes/PathJoinRules.js` `isDrawnLineShape`（JSDoc） |  |  |
| A3-3291 | 936「結合できる線（`isJoinableLine`）はこれに今の曲線・弧を足した別の条件」 | 結合できる線（`isJoinableLine`）はこれに今の曲線・弧を足した別の条件 | 消す:ソース | `js/shapes/PathJoinRules.js` `isJoinableLine`（JSDoc） |  |  |
| A3-3292 | 937「**注意**：(a) クリックの判定の順により」 | (a) クリックの判定の順により、`Ctrl`で吸い付きを止めて端点の上に点を打った直後、`Ctrl`を離して少し動かしその点でクリックすると、つながらず開いたまま終わる（2.が3.より先） | 移す:JSDoc | `js/edit/EndpointSnapper.js` `clickDrawnLine`（JSDoc。この注意が未記載） |  |  |
| A3-3293 | 937「(b) 閉じる・つながるの1回目で終わった後のダブルクリックの2回目は」 | (b) 閉じる・つながるの1回目で終わった後のダブルクリックの2回目は、新しい線の描き始めになる | 移す:JSDoc | `js/edit/EndpointSnapper.js` `clickDrawnLine`（JSDoc。この注意が未記載） |  |  |
| A3-3294 | 937「（従来の直線の描き終えと同じ）」 | 従来の直線の描き終えと同じ（過去の形との比較） | 消す:経緯 |  |  |  |
| A3-3295 | 937「(c) 最後の点を消した直後にマウスを動かさずクリックすると」 | (c) 最後の点を消した直後にマウスを動かさずクリックすると、その位置に点が打たれる（吸い付かない） | 移す:JSDoc | `js/core/InputTracker.js` `removeLastLinePoint`（JSDoc。この注意が未記載） |  |  |
| A3-3296 | 937「(d) 打った点の間隔が狭いまま縮小すると」 | (d) 打った点の間隔が狭いまま縮小すると、点を打つつもりのクリックが「最後の点と重なる」で終わることがある | 移す:JSDoc | `js/shapes/PathJoinRules.js` `isOnLastDrawnPoint`（JSDoc。この注意が未記載） |  |  |
| A3-3297 | 937「(e) `Ctrl`+`Z`を押し続けると点が1つずつ消え」 | (e) `Ctrl`+`Z`を押し続けると点が1つずつ消え、始点だけで引くのをやめた後は続くリピートで履歴の取り消しが進む | 移す:JSDoc | `js/main.js` `performUndo`（JSDoc。この注意が未記載） |  |  |
| A3-3298 | 937「(f) 表示倍率・パンの扱いは12.の注意と同じ」 | (f) 表示倍率・パンの扱いは12.の注意と同じ | 保留 | 12.の注意（パン／ズームの後。表示倍率に応じた扱い）への参照だけで、12.の注意の行き先が決まるまで決められない | PROJECT_ARCHITECTURE.md:727 |  |
| A3-3299 | 938「**確認の状況**：`InputTracker`・`main.js`の配線・」 | `InputTracker`・`main.js`の配線・カーソルの追従と表示・ダブルクリック・`Shift`/`Ctrl`の読み取り・パン・ズームとの組み合わせは自動テストの対象外（確認状況の記録） | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:938 |  |
| A3-3300 | 938「（`InputTracker`・`main.js`はテストを置かない）」 | `InputTracker`・`main.js`はテストを置かない（テスト全体の書き方の約束） | 残す:3章 |  | PROJECT_ARCHITECTURE.md:878・894・912 |  |
| A3-3301 | 938「規則・手順は`test/shapes/`・`test/core/`・`test/edit/`のテストで確かめた」 | 規則・手順は`test/shapes/`・`test/core/`・`test/edit/`のテストで確かめた（確認状況の記録） | 消す:経緯 |  |  |  |
| A3-3302 | 939「**やらないこと**：ドラッグによるフリーハンドの線・`Enter`」 | ドラッグによるフリーハンドの線・`Enter`・`Ctrl`＋クリックでの線の終了・やり直しで点を戻す仕組みはしない | 移す:JSDoc | `js/edit/EndpointSnapper.js` `EndpointSnapper`（クラスJSDoc。この記述が未記載） |  |  |
| A3-3303 | 867「新しい経路を作らず」 | 新しい経路を作らなかった（作業時の変更範囲の記録） | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:867 |  |
| A3-3304 | 880「新しい判定・外枠の求め方・同期の経路を作らず」 | 新しい判定・外枠の求め方・同期の経路を作らなかった（作業時の変更範囲の記録） | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:880 |  |
| A3-3305 | 897「新しい外枠の求め方・同期の経路は作らず、14.」 | 新しい外枠の求め方・同期の経路を作らなかった（作業時の変更範囲の記録） | 消す:経緯 |  | PROJECT_ARCHITECTURE.md:897 |  |
