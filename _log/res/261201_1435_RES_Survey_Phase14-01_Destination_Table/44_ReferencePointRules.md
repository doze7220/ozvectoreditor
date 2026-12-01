# `44_ReferencePointRules.md`（`./_doc/arch/44_ReferencePointRules.md` 1〜9行の項目の行き先）

元の資料: `./_doc/arch/44_ReferencePointRules.md`
表が覆う行の範囲: 1〜9行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 44-001 | 1「js**：基準点（外枠の四隅・辺の中央・中心の9か所）」 | ファイルの責務：基準点（外枠の四隅・辺の中央・中心の9か所）の名前の定義と、外枠の上の基準点の位置の求め方を、状態を持たない関数として提供する | 消す:ソース | `js/core/ReferencePointRules.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:51 |  |
| 44-002 | 1「Phase 10-03で新設」 | Phase 10-03 で新設したという記録 | 消す:経緯 |  |  |  |
| 44-003 | 2「**公開**：定数`REFERENCE_POINT`」 | 公開する定数（`REFERENCE_POINT` の9つの名前と値・凍結、`DEFAULT_REFERENCE_POINT`＝中心）・関数（`isReferencePoint`・`resolveReferencePointPosition`）の一覧と戻り値の形 | 消す:ソース | `js/core/ReferencePointRules.js` `REFERENCE_POINT`・`DEFAULT_REFERENCE_POINT`・`isReferencePoint`・`resolveReferencePointPosition`（コード・JSDoc） |  |  |
| 44-004 | 2「基準点の名前の唯一の定義」 | 基準点の名前の唯一の定義は `REFERENCE_POINT` | 残す:2章 | `js/core/ReferencePointRules.js` `REFERENCE_POINT`（持ち主。ほかで基準点の名前を定義しない） | PROJECT_ARCHITECTURE.md:51 |  |
| 44-005 | 2「四隅・辺の中央は`ScaleHandleRules.SCALE_HANDLE_NAMES`の値と同じ文字列」 | 四隅・辺の中央の名前は外枠のハンドル名と同じ文字列（外枠のハンドルの位置と同じ点）、中心は `'center'` | 消す:ソース | `js/core/ReferencePointRules.js` `REFERENCE_POINT`（JSDoc・コード） |  |  |
| 44-006 | 3「**`resolveReferencePointPosition`**（基準点の位置を求める唯一の箇所）」 | 基準点の位置を求める唯一の箇所は `resolveReferencePointPosition` | 残す:2章 | `js/core/ReferencePointRules.js` `resolveReferencePointPosition`（持ち主。ほかで基準点の位置を求めない） | PROJECT_ARCHITECTURE.md:51 |  |
| 44-007 | 3「非公開の表`REFERENCE_POINT_AXES`」 | 非公開の表 `REFERENCE_POINT_AXES`（名前 → 各軸の側 −1・0・+1）で引く | 消す:ソース | `js/core/ReferencePointRules.js` `REFERENCE_POINT_AXES`（JSDoc） |  |  |
| 44-008 | 3「**名前の文字を`includes`で読まない**」 | 名前の文字を `includes` で読まない理由：`'center'` が `'e'`・`'n'` を含むため | 移す:JSDoc | `js/core/ReferencePointRules.js` `REFERENCE_POINT_AXES` |  |  |
| 44-009 | 3「中心の軸は`ScaleHandleRules.computeFrameCenter`の値」 | 中心の軸は `computeFrameCenter` の値を使い、式を写さない | 残す:2章 | `js/core/ScaleHandleRules.js` `computeFrameCenter`（持ち主。ほかで中心の式を書かない） | 42_ScaleHandleRules.md:3「外枠の角の位置・中心の式を1か所にする」・43_RotationRules.md:5「式は`ScaleHandleRules.computeFrameCenter`」 |  |
| 44-010 | 3「`referencePoint`が`REFERENCE_POINT`の値でない」 | `referencePoint` が `REFERENCE_POINT` の値でない（null・undefined・未知の文字列）なら中心として扱う | 消す:ソース | `js/core/ReferencePointRules.js` `resolveReferencePointPosition` | 43_RotationRules.md:5 |  |
| 44-011 | 3「（今までの回転の中心と同じ値）」 | 中心として扱った値が今までの回転の中心と同じという過去との比較 | 消す:経緯 |  |  |  |
| 44-012 | 3「幅・高さが0の外枠も同じ式（両側が同じ値）」 | 幅・高さが0の外枠も同じ式（最小側・最大側が同じ値） | 消す:ソース | `js/core/ReferencePointRules.js` `resolveReferencePointPosition`（コード） |  |  |
| 44-013 | 3「検証はしない（`bounds`は有限の値を持つ前提）」 | 検証はしない（bounds は有限の値を持つ前提）。引数を書き換えず毎回新しいオブジェクトを返す | 消す:ソース | `js/core/ReferencePointRules.js` `resolveReferencePointPosition` |  |  |
| 44-014 | 4「**読むもの**：importは`./ScaleHandleRules.js`の」 | import は `ScaleHandleRules.js` の `SCALE_HANDLE_NAMES`・`computeFrameCenter` のみ | 消す:ソース | `js/core/ReferencePointRules.js` import 文（コード）・先頭の責務定義 | PROJECT_ARCHITECTURE.md:385 |  |
| 44-015 | 4「`ScaleHandleRules`は`ReferencePointRules`をimportしないため循環しない」 | `ScaleHandleRules` は `ReferencePointRules` を import しないため循環しない | 消す:ソース | `js/core/ScaleHandleRules.js` import 文（コード） |  |  |
| 44-016 | 4「規則どうしのimportの例外として1章の依存方向に列挙」 | 規則どうしの import の例外として `ReferencePointRules → ScaleHandleRules` を1章の依存方向に列挙する | 残す:1章 |  | PROJECT_ARCHITECTURE.md:385 |  |
| 44-017 | 5「**知らないこと**：DOM・図形」 | DOM・図形・`VectorModel` を知らない | 消す:ソース | `js/core/ReferencePointRules.js` 先頭の責務定義 |  |  |
| 44-018 | 5「操作モード・外枠の求め方（」 | 図形種別・操作モード・外枠の求め方を知らない（bounds は引数で、線を含まない外枠は呼び出し側が渡す） | 移す:先頭 | `js/core/ReferencePointRules.js` |  |  |
| 44-019 | 5「基準点が今どれか（持ち主は`TransformInputSettings`）」 | 基準点が今どれかの持ち主は `TransformInputSettings` で、`ReferencePointRules` は知らない | 残す:2章 | `js/core/TransformInputSettings.js` `TransformInputSettings`（持ち主。ほかで基準点の今の値を保持しない） | 45_TransformInputSettings.md:1 |  |
| 44-020 | 6「**使う側**：`core/RotationRules`（`computeRotationCenter`」 | `core/RotationRules` が `resolveReferencePointPosition` を `computeRotationCenter` で使う（ドラッグの回転の中心） | 消す:ソース | `js/core/RotationRules.js` import 文・`computeRotationCenter`（コード） | 43_RotationRules.md:5 |  |
| 44-021 | 6「`core/TransformInputSettings`（`DEFAULT_REFERENCE_POINT`」 | `core/TransformInputSettings` が `DEFAULT_REFERENCE_POINT`・`isReferencePoint` を使う | 消す:ソース | `js/core/TransformInputSettings.js` import 文（コード）・先頭の責務定義 | 45_TransformInputSettings.md:4 |  |
| 44-022 | 6「`edit/PositionInputEditor`（位置の欄」 | `edit/PositionInputEditor` が位置の欄で `DEFAULT_REFERENCE_POINT`・`resolveReferencePointPosition` を使う | 消す:ソース | `js/edit/PositionInputEditor.js` import 文（コード） | 14_edit.md:40 |  |
| 44-023 | 6「`edit/TransformInputEditor`（幅・高さ・角度・反転の動かない点」 | `edit/TransformInputEditor` が幅・高さ・角度・反転の動かない点で `DEFAULT_REFERENCE_POINT`・`resolveReferencePointPosition` を使う | 消す:ソース | `js/edit/TransformInputEditor.js` import 文（コード） | 14_edit.md:40 |  |
| 44-024 | 6「`index.html`の基準点のボタンの`data-reference-point`は」 | `index.html` の基準点のボタンの `data-reference-point` は `REFERENCE_POINT` の値と同じ文字列（二重定義。変えるときはそろえる） | 消す:ソース | `js/core/ReferencePointRules.js` `REFERENCE_POINT`（JSDoc） | PROJECT_ARCHITECTURE.md:51・01_index_html.md:19 |  |
| 44-025 | 7「**置き場所の理由**：`InputTracker`の注入（`core/`）と」 | `core/` に置く理由（`InputTracker` の注入（`core/`）と `edit/` の両方が使い、状態を持たない規則のため） | 移す:先頭 | `js/core/ReferencePointRules.js` |  |  |
| 44-026 | 7「の1か所のまま、」 | 外枠の中心の式が『1か所のまま』という過去との比較 | 消す:経緯 |  |  |  |
| 44-027 | 7「ここは呼ぶだけ」 | 外枠の中心の式は `ScaleHandleRules` の1か所で、ここは呼ぶだけ | 残す:2章 | `js/core/ScaleHandleRules.js` `computeFrameCenter`（持ち主。ほかで中心の式を書かない） | 42_ScaleHandleRules.md:3「外枠の角の位置・中心の式を1か所にする」 |  |
| 44-028 | 8「**注意**：基準点は名前だけを覚え、座標は覚えない」 | 基準点は名前だけを覚え、座標は覚えない（毎回今の外枠から求める） | 移す:JSDoc | `js/core/TransformInputSettings.js` `TransformInputSettings`（クラス） |  |  |
| 44-029 | 8「基準点を足す・名前を変えるときは」 | 基準点を足す・名前を変えるときは、`REFERENCE_POINT`・`REFERENCE_POINT_AXES`・`index.html` のボタンの `data-reference-point`・`title` を同時に直す | 移す:先頭 | `js/core/ReferencePointRules.js` |  |  |
| 44-030 | 9「（9件。」 | テストの件数（9件）の記録 | 消す:経緯 |  |  |  |
| 44-031 | 9「9つの値と凍結・既定が中心」 | テストが9つの値と凍結・既定が中心・`isReferencePoint`・9か所の位置・中心が `computeFrameCenter` と同じ値・null／未知の名前は中心・幅0・高さ0の外枠・引数を書き換えないことを確かめている | 消す:ソース | `test/core/ReferencePointRules.test.js` `describe('ReferencePointRules 定数')`・`describe('isReferencePoint')`・`describe('resolveReferencePointPosition')`（コード） |  |  |
