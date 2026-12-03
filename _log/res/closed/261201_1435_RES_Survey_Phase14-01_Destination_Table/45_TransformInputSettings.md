# `45_TransformInputSettings.md`（`./_doc/arch/45_TransformInputSettings.md` 1〜9行の項目の行き先）

元の資料: `./_doc/arch/45_TransformInputSettings.md`
表が覆う行の範囲: 1〜9行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 45-001 | 1「js**：基準点と、幅と高さの比率の鍵の設定の保持」 | ファイルの責務：基準点と、幅と高さの比率の鍵の設定の保持・切り替え・変更通知のみを担う | 消す:ソース | `js/core/TransformInputSettings.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:51 |  |
| 45-002 | 1「`UnitSnapSettings`と同じ形」 | `UnitSnapSettings` と同じ形（`getState`・`onChange` などの保持・切り替え・変更通知の形） | 消す:ソース | `js/core/TransformInputSettings.js` `TransformInputSettings`・`js/core/UnitSnapSettings.js` `UnitSnapSettings`（コード） |  |  |
| 45-003 | 1「Phase 10-03で新設」 | Phase 10-03 で新設したという記録 | 消す:経緯 |  |  |  |
| 45-004 | 2「**公開**：typedef`TransformInputSettingsSnapshot`」 | 公開する typedef・クラス・メソッド（`getState` は呼ぶたびに新しいプレーンオブジェクトを返し、書き換えても内部は変わらない）と初期値（基準点＝中心・鍵＝外れている） | 消す:ソース | `js/core/TransformInputSettings.js` `TransformInputSettingsSnapshot`・`TransformInputSettings`（各メソッドの JSDoc・フィールドの初期値） |  |  |
| 45-005 | 3「**契約**：`setReferencePoint`は」 | `setReferencePoint` は基準点の名前でなければ `console.warn` して何もしない、`setAspectLocked` は真偽値でなければ同様、どちらも値が変わらなければ通知せず変われば1回通知、`toggleAspectLock` は反転して1回通知、`onChange` は関数以外を無視し通知は引数なしで登録順、基準点と鍵は互いに影響しない | 消す:ソース | `js/core/TransformInputSettings.js` `setReferencePoint`・`setAspectLocked`・`toggleAspectLock`・`onChange`（JSDoc・コード） |  |  |
| 45-006 | 4「**読むもの**：importは`./ReferencePointRules.js`の」 | import は `ReferencePointRules.js` の `DEFAULT_REFERENCE_POINT`・`isReferencePoint` のみで、DOM・`VectorModel`・`InputTracker`・図形を知らない | 消す:ソース | `js/core/TransformInputSettings.js` import 文（コード）・先頭の責務定義 | 44_ReferencePointRules.md:6 |  |
| 45-007 | 4「（状態を持つクラスが状態を持たない規則をimportする向き）」 | 状態を持つクラスが状態を持たない規則を import する向き | 消す:重なる | A1-1223 | PROJECT_ARCHITECTURE.md:385 |  |
| 45-008 | 5「**使う側**：`main.js`だけが1つ生成して持つ」 | `main.js` だけが1つ生成して持つ（`InputTracker` より前に生成） | 消す:ソース | `js/main.js`（`// 3.4.` のコメント・`new TransformInputSettings()`）・`js/core/TransformInputSettings.js` `TransformInputSettings`（クラスの JSDoc） | 02_main.md:12 |  |
| 45-009 | 5「`InputTracker`へは注入する照会」 | `InputTracker` へは照会 `getReferencePoint: () => transformInputSettings.getReferencePoint()` を注入する | 消す:ソース | `js/main.js`（`// 4.` の入力の補助の `getReferencePoint`。コード）・`js/core/InputTracker.js` コンストラクタの `inputAssist`（`getReferencePoint` の JSDoc） | 06_InputTracker.md:46 |  |
| 45-010 | 5「`edit/PositionInputEditor`・`edit/TransformInputEditor`へは」 | `edit/PositionInputEditor`・`edit/TransformInputEditor` へは `getReferencePoint`（`// 7.10.`・`// 7.13.`）と `isAspectLocked`（`// 7.13.`）の照会だけを渡し、クラスを知らせない | 消す:ソース | `js/main.js`（`// 7.10.`・`// 7.13.` の配線。コード） |  |  |
| 45-011 | 5「基準点のボタン・🔒のコールバックが」 | 基準点のボタン・🔒のコールバックが `setReferencePoint`・`toggleAspectLock` を呼ぶ（`// 7.14.`・`// 7.13.`） | 消す:ソース | `js/main.js`（`// 7.13.`・`// 7.14.` の配線。コード） |  |  |
| 45-012 | 5「通知`transformInputSettings.onChange` → `syncOptionBarPositionGroup`」 | 通知 `transformInputSettings.onChange` で `syncOptionBarPositionGroup`・`syncOptionBarSizeGroup`・`syncOptionBarTransformGroup` を呼ぶ（キャンバスは再描画しない） | 消す:ソース | `js/main.js` `syncOptionBarPositionGroup`・`syncOptionBarSizeGroup`・`syncOptionBarTransformGroup` の登録（コード・コメント） |  |  |
| 45-013 | 6「**知らないこと／知られないこと**：`VectorModel`」 | `VectorModel`・`CanvasManager`・`CanvasLibrary`・`SnapshotAdapter`・`HistoryManager`・`DocumentSerializer`・`SpriteSerializer`・`InputTracker`・`edit/` の手順はこのクラスを知らない（import しない） | 消す:ソース | `js/core/TransformInputSettings.js` を import するのは `js/main.js` だけ（コード） |  |  |
| 45-014 | 6「作業データ・スナップショット・書き出し・保存先に含まれず」 | 作業データ・スナップショット・書き出し・保存先に含まれず、履歴（取り消し/やり直し）の対象でもなく、キャンバスの切り替え・選択の変更・取り消し/やり直しでは触れないため保たれ、ページを開き直すと初期値に戻る | 消す:ソース | `js/core/TransformInputSettings.js` `TransformInputSettings`（クラスの JSDoc）・`js/main.js`（`// 3.4.` のコメント） |  |  |
| 45-015 | 7「へ足さず別のクラスにした」 | 『UnitSnapSettings へ足さず別のクラスにした』という作成時の判断の記録 | 消す:経緯 |  |  |  |
| 45-016 | 7「スナップは入力の座標の丸めで」 | スナップは入力の座標の丸めで、基準点・比率の鍵は変形の入力の設定という別の責務 | 消す:ソース | `js/core/TransformInputSettings.js`・`js/core/UnitSnapSettings.js` 先頭の責務定義 |  |  |
| 45-017 | 7「`core/`に置くのは、`InputTracker`（`core/`）の注入と」 | `core/` に置く理由（`InputTracker`（`core/`）の注入と `edit/` の両方が照会で使うため） | 移す:先頭 | `js/core/TransformInputSettings.js` |  |  |
| 45-018 | 8「**注意**：項目を足すときは」 | 項目を足すときは `TransformInputSettingsSnapshot` を直し、`main.js` の同期関数の登録（`transformInputSettings.onChange`）が必要な表示を網羅するかを確かめる | 移す:JSDoc | `js/core/TransformInputSettings.js` `TransformInputSettingsSnapshot`（typedef） |  |  |
| 45-019 | 9「（12件。」 | テストの件数（12件）の記録 | 消す:経緯 |  |  |  |
| 45-020 | 9「初期値・`getState`の独立・基準点の通知」 | テストが初期値・`getState` の独立・基準点の通知／同値／未知値の warn・鍵の通知／非真偽値の warn／トグル・相互に影響しない・`onChange` の関数以外の無視と登録順を確かめている | 消す:ソース | `test/core/TransformInputSettings.test.js` `describe('TransformInputSettings 初期値')`・`'… 基準点'`・`'… 比率の鍵'`・`'… onChange'`（コード） |  |  |
