# `43_RotationRules.md`（`./_doc/arch/43_RotationRules.md` 1〜14行の項目の行き先）

元の資料: `./_doc/arch/43_RotationRules.md`
表が覆う行の範囲: 1〜14行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 43-001 | 1「js**：選択（`V`）の外枠の角の外側の」 | ファイルの責務：外枠の角の外側の回転の範囲の当たり・回転のカーソルの絵と向き・回した角度・回転の変換・回している間の外枠の位置の規則を、状態を持たない関数として提供する | 消す:ソース | `js/core/RotationRules.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:50 |  |
| 43-002 | 1「Phase 10-02で新設」 | Phase 10-02 で新設したという記録 | 消す:経緯 |  |  |  |
| 43-003 | 2「**公開**：定数`ROTATION_ZONE_SCREEN_PX`」 | 公開する定数（回転の範囲 20px・Shift の刻み 15°・ホットスポット 12,12 の凍結オブジェクト）・関数・typedef の一覧と各関数の戻り値の形 | 消す:ソース | `js/core/RotationRules.js` `ROTATION_ZONE_SCREEN_PX`・`ROTATION_SNAP_STEP`・`ROTATION_CURSOR_HOTSPOT`・各 export 関数の JSDoc と値（コード） |  |  |
| 43-004 | 2「Phase 10-03で第2引数を足した」 | `computeRotationCenter` に第2引数を Phase 10-03 で足した記録 | 消す:経緯 |  |  |  |
| 43-005 | 2「非公開（exportしない。JSDocあり）」 | 非公開の定数・関数の名前（`RIGHT_ANGLE_EPSILON`・`ROTATION_CURSOR_SVG`・`ROTATION_CURSOR_DEGREES`・`ROTATION_CURSORS`・`isPositiveFinite`・`normalizeZero`） | 消す:ソース | `js/core/RotationRules.js` 各非公開定数・関数の JSDoc（コード：export なし） |  |  |
| 43-006 | 2「オブジェクトを返す関数は新しいオブジェクトを返し」 | オブジェクトを返す関数は新しいオブジェクトを返し（`resolveDisplayedScaleFrame` は `rotationView` が null なら `frame` をそのまま返す）、いずれも引数を書き換えない | 消す:ソース | `js/core/RotationRules.js` `resolveDisplayedScaleFrame`・`toRotationTransform`・`rotateScaleFrame`・`computeRotationCenter` の JSDoc |  |  |
| 43-007 | 2「規則の詳細（各関数の手順）の正本はJSDoc」 | 各関数の手順の正本は JSDoc（ソースのどこを見れば正しい事実が分かるかの約束） | 残す:3章 |  | PROJECT_ARCHITECTURE.md:9 |  |
| 43-008 | 3「**`hitTestRotationZone`**：`frame`が`null`」 | 回転の範囲の当たりの規則：frame が null・viewScale 不正は null、外枠のハンドルの当たりの上は null（拡大縮小が優先）、外枠の矩形の内側・境界上は null、それ以外は角から範囲内で最も近い角の名前（同じ距離なら並びの先） | 消す:ソース | `js/core/RotationRules.js` `hitTestRotationZone` |  |  |
| 43-009 | 3「選択モード以外では`collectScaleFrame`が」 | 選択モード以外では `collectScaleFrame` が null を返すため当たらない（この関数は操作モードを知らない） | 移す:JSDoc | `js/core/RotationRules.js` `hitTestRotationZone` |  |  |
| 43-010 | 4「**`resolveRotationCursor`**（回転のカーソルの絵と向きの表の唯一の箇所）」 | `resolveRotationCursor` は回転のカーソルの絵と向きの表の唯一の箇所 | 消す:ソース | `js/core/RotationRules.js` `resolveRotationCursor` | 35_CursorShapeRules.md:3 |  |
| 43-011 | 4「角の名前ごとに、基準の絵（24×24のSVG。」 | 角ごとに基準の絵（24×24の SVG、白縁取りの上に黒の線）を ne=0°・se=90°・sw=180°・nw=270° 傾けた `url("data:image/svg+xml,…") 12 12, auto` の値を読み込み時に1回組み立て、4角以外・文字列以外・`Object.prototype` のキー名は null | 消す:ソース | `js/core/RotationRules.js` `ROTATION_CURSOR_SVG`・`ROTATION_CURSOR_DEGREES`・`ROTATION_CURSORS`・`resolveRotationCursor` |  |  |
| 43-012 | 5「**`computeRotationCenter`**：引き始めの外枠の上の基準点」 | 回転の中心は引き始めの外枠の上の基準点（`resolveReferencePointPosition(frame.bounds, referencePoint)` を返すだけ）で、基準点を省く・null・名前でない値は外枠の中心 | 消す:ソース | `js/core/RotationRules.js` `computeRotationCenter` | 44_ReferencePointRules.md:3 |  |
| 43-013 | 5「を返すだけ。Phase 10-03」 | 基準点の対応が Phase 10-03 という記録 | 消す:経緯 |  |  |  |
| 43-014 | 5「（今までの値。式は」 | 基準点が名前でないときの中心が『今までの値』という過去との比較 | 消す:経緯 |  |  |  |
| 43-015 | 5「式は`ScaleHandleRules.computeFrameCenter`」 | 中心の式は `ScaleHandleRules.computeFrameCenter` の1か所で、`ReferencePointRules` が呼ぶ | 残す:2章 | `js/core/ScaleHandleRules.js` `computeFrameCenter`（持ち主。ほかで中心の式を書かない） | 42_ScaleHandleRules.md:3「外枠の角の位置・中心の式を1か所にする」 |  |
| 43-016 | 5「`InputTracker`の`#beginRotateSelection`が第7引数の」 | `InputTracker` の `#beginRotateSelection` が入力の補助の `getReferencePoint()` の戻り値を検証せず `computeRotationCenter` の第2引数へ渡す | 消す:ソース | `js/core/InputTracker.js` `#beginRotateSelection`・コンストラクタの `inputAssist` の `getReferencePoint`（JSDoc） |  |  |
| 43-017 | 5「基準点が中心ならドラッグの回転は今までと同じ」 | 基準点が中心なら回転が今までと同じという過去との比較 | 消す:経緯 |  |  |  |
| 43-018 | 6「**`computeRotationAngle`**（回した角度を求める唯一の箇所）」 | `computeRotationAngle` は回した角度を求める唯一の箇所 | 消す:ソース | `js/core/RotationRules.js` `computeRotationAngle` |  |  |
| 43-019 | 6「画面は`y`が下向きのため」 | 角度の手順：y が下向きのため atan2 が増える向き＝時計回りが正、カーソルが中心に重なれば直前のまま、それ以外は押した位置との差を [−π, π] へ寄せて追従（何周でも）、snapToStep なら最も近い15°の倍数、座標のスナップは使わず、`raw` は次の `previousRaw` に渡す | 消す:ソース | `js/core/RotationRules.js` `computeRotationAngle`・`RotationAngle`（typedef） |  |  |
| 43-020 | 7「**`toRotationTransform`**：中心の周りに」 | 回転の変換 `{ a: cos, b: sin, c: −sin, d: cos, e, f }` の式（Canvas の `setTransform` と同じ並び）、90°の倍数から 1e-9 ラジアン以内ならちょうどの cos・sin、0なら恒等、-0 は 0 | 消す:ソース | `js/core/RotationRules.js` `toRotationTransform` |  |  |
| 43-021 | 8「**`rotateScaleFrame`・`resolveDisplayedScaleFrame`**：`rotateScaleFrame`は」 | `rotateScaleFrame` は外枠を変換で回した形（bounds の写し・4つの角を写した点・ハンドルの位置だけ写して名前と並びは同じ）を返し、点の写しは `applyAffineTransformToPoint` | 消す:ソース | `js/core/RotationRules.js` `rotateScaleFrame`・`RotatedScaleFrame`（typedef） |  |  |
| 43-022 | 8「`resolveDisplayedScaleFrame(frame, rotationView)`は」 | `resolveDisplayedScaleFrame` は表示する外枠を選ぶ唯一の箇所で、`rotationView` が null なら `frame` をそのまま返し、あれば引き始めの外枠を今の角度で回した形を返す（回している間は図形から求め直さない） | 消す:ソース | `js/core/RotationRules.js` `resolveDisplayedScaleFrame` |  |  |
| 43-023 | 8「`main.js`の`renderCurrentState`がこれを通して」 | `main.js` の `renderCurrentState` が `resolveDisplayedScaleFrame` を通して `CanvasManager.render` の `scaleFrame` を作る | 消す:ソース | `js/main.js` `renderCurrentState` | 42_ScaleHandleRules.md:8 |  |
| 43-024 | 9「importは`./ScaleHandleRules.js`の`SCALE_HANDLE_NAMES`」 | import は `ScaleHandleRules.js` の `SCALE_HANDLE_NAMES`・`hitTestScaleHandle`・`collectFrameCorners`、`ReferencePointRules.js` の `resolveReferencePointPosition`、`shapes/ShapeGeometry.js` の `applyAffineTransformToPoint` のみ | 消す:ソース | `js/core/RotationRules.js` import 文（コード）・先頭の責務定義 | PROJECT_ARCHITECTURE.md:50 |  |
| 43-025 | 9「はimportしなくなった」 | `computeFrameCenter` は import しなくなったという過去との比較（Phase 10-03） | 消す:経緯 |  |  |  |
| 43-026 | 9「**`import`文**。`core/`から`shapes/`を」 | `core/` から `shapes/` を `import` 文で import する例外のファイルは `core/ShapeFactory` と `core/RotationRules` | 残す:1章 |  | PROJECT_ARCHITECTURE.md:385 |  |
| 43-027 | 9「`AffineTransform`はJSDocの`import()`型参照でも」 | `AffineTransform` は JSDoc の `import()` 型参照でも参照する | 消す:ソース | `js/core/RotationRules.js` `toRotationTransform`・`rotateScaleFrame`（`@returns`・`@param`） |  |  |
| 43-028 | 9「`ScaleHandleRules`・`ReferencePointRules`・`ShapeGeometry`は」 | `ScaleHandleRules`・`ReferencePointRules`・`ShapeGeometry` は `RotationRules` を import しないため循環しない（`RotationRules → ReferencePointRules → ScaleHandleRules`） | 消す:ソース | `js/core/ReferencePointRules.js`・`js/core/ScaleHandleRules.js`・`js/shapes/ShapeGeometry.js` import 文（コード） |  |  |
| 43-029 | 10「**知らないこと**：DOM」 | DOM・図形・`VectorModel`・修飾キーの読み取り・座標のスナップを知らない（Shift は `snapToStep` の真偽値として受けるだけ。Alt・Ctrl は使わない） | 消す:ソース | `js/core/RotationRules.js` 先頭の責務定義・`RotationAngleInput`（typedef。`snapToStep`） |  |  |
| 43-030 | 10「図形種別・`VectorModel`・操作モード」 | 図形種別・操作モード・外枠の求め方・履歴を知らない | 移す:先頭 | `js/core/RotationRules.js` |  |  |
| 43-031 | 11「**使う側**：`core/InputTracker`」 | `core/InputTracker` が `hitTestRotationZone`・`computeRotationCenter`・`computeRotationAngle`・`toRotationTransform` を使う（`#findRotationZone`・`#beginRotateSelection`・`#applyRotateUpdate`） | 消す:ソース | `js/core/InputTracker.js` import 文（コード）・`#applyRotateUpdate` | 06_InputTracker.md:6 |  |
| 43-032 | 11「`core/CursorShapeRules`（`resolveRotationCursor`」 | `core/CursorShapeRules` が `resolveRotationCursor` を使う（カーソルの絵と向きの表を1か所にするため） | 消す:ソース | `js/core/CursorShapeRules.js` 先頭の責務定義 | 35_CursorShapeRules.md:3・4 |  |
| 43-033 | 11「`main.js`（`resolveDisplayedScaleFrame`」 | `main.js` の `renderCurrentState` が `resolveDisplayedScaleFrame` を使う | 消す:ソース | `js/main.js` `renderCurrentState` | 43_RotationRules.md:8 |  |
| 43-034 | 11「**`edit/TransformInputRules`**（`toRotationTransform`」 | `edit/TransformInputRules` が `toRotationTransform` で角度の数値入力の変換を作る（符号を変えて渡す） | 消す:ソース | `js/edit/TransformInputRules.js` import 文・`toRotationTransform` の呼び出し（コード） | PROJECT_ARCHITECTURE.md:143・14_edit.md:34 |  |
| 43-035 | 11「Phase 10-03。3章27.」 | `TransformInputRules` が使うようになったのが Phase 10-03 という記録 | 消す:経緯 |  |  |  |
| 43-036 | 11「`PressActionRules`は角の名前の意味を知らず」 | `PressActionRules` は角の名前の意味を知らず、第4引数の文字列かだけを見る | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction` |  |  |
| 43-037 | 12「**置き場所の理由**：判定・計算を」 | `core/` の状態を持たない規則に置く理由（`node --test` で確かめるため。`InputTracker` は `DragTracker`・DOM に依存、`CanvasManager` は位置を引数で受けるだけ、`main.js` は判定・計算を持たない） | 移す:先頭 | `js/core/RotationRules.js` |  |  |
| 43-038 | 12「へ足さず新しいファイルにした理由」 | `ScaleHandleRules` へ足さず新しいファイルにしたという作成時の判断の記録 | 消す:経緯 |  |  |  |
| 43-039 | 12「`ScaleHandleRules`の責務定義は拡大縮小の規則で」 | `ScaleHandleRules` の責務は拡大縮小の規則で、回転の角度・カーソルの絵・回した外枠は別の責務 | 消す:ソース | `js/core/ScaleHandleRules.js`・`js/core/RotationRules.js` 先頭の責務定義 |  |  |
| 43-040 | 12「外枠の角の位置・中心の式は`ScaleHandleRules`に1か所だけ持ち」 | 外枠の角の位置・中心の式は `ScaleHandleRules` の `collectFrameCorners`・`computeFrameCenter` に1か所だけ持ち、ここへ写さない | 残す:2章 | `js/core/ScaleHandleRules.js` `collectFrameCorners`・`computeFrameCenter`（持ち主。ほかで書かない） | 42_ScaleHandleRules.md:3「外枠の角の位置・中心の式を1か所にする」 |  |
| 43-041 | 12「`InputTracker`の再分離（状態の所有者設計）ではない」 | 『InputTracker の再分離ではない』という過去の設計との比較 | 消す:経緯 |  |  |  |
| 43-042 | 13「**注意**：回転のカーソルの絵・ホットスポット・向きを変えるときは」 | 回転のカーソルの絵・ホットスポット・向きを変えるときは `resolveRotationCursor` の表だけを変える（`CursorShapeRules` は表を持たない） | 消す:ソース | `js/core/RotationRules.js` `resolveRotationCursor`・`js/core/CursorShapeRules.js` 先頭の責務定義 |  |  |
| 43-043 | 13「回転にスナップを当てない」 | 回転にスナップを当てない | 消す:ソース | `js/core/RotationRules.js` `computeRotationAngle` |  |  |
| 43-044 | 13「（発注者の決定）」 | 回転にスナップを当てないのが発注者の決定という由来 | 消す:経緯 |  |  |  |
| 43-045 | 13「`Shift`の刻みを変えるときは`ROTATION_SNAP_STEP`」 | Shift の刻みを変えるときは `ROTATION_SNAP_STEP` だけを変える | 消す:ソース | `js/core/RotationRules.js` `ROTATION_SNAP_STEP` |  |  |
| 43-046 | 13「水平・垂直な直線の外枠では同じ位置の角が2つずつ重なり」 | 水平・垂直な直線の外枠では同じ位置の角が2つずつ重なり、`collectFrameCorners` の並びの先の角名が当たる（垂直な線は上端 `nw`・下端 `se`、高さ0の水平な線は左端 `nw`・右端 `ne`） | 移す:JSDoc | `js/core/RotationRules.js` `hitTestRotationZone` |  | 相違 |
| 43-047 | 14「（37件（Phase 10-03で」 | テストの件数（37件）と、Phase 10-03 で基準点の3件を追加した・既存のケースは変えていないという記録 | 消す:経緯 |  |  |  |
| 43-048 | 14「回転の範囲の当たり（外枠のハンドルの優先」 | テストが回転の範囲の当たり・カーソル・中心・角度・変換・回した外枠・表示する外枠の選び方を確かめている | 消す:ソース | `test/core/RotationRules.test.js` 各 `describe`（`hitTestRotationZone`・`resolveRotationCursor`・`computeRotationCenter`・`computeRotationAngle`・`toRotationTransform`・`rotateScaleFrame`・`resolveDisplayedScaleFrame`。コード） |  |  |
