# 行き先の表：`18_PointHitRules.md`
* 元の資料：`./_doc/arch/18_PointHitRules.md`
* 表が覆う行の範囲：1〜11行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`18-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 18-001 | 1「PointHitRules.js」 | PointHitRules.js は選択モード・頂点の選択モードの当たり分類の規則（ある点がハンドル・本体・空白のどれに当たるか）を、図形の公開メソッドと選択中かの照会だけで判定する状態を持たない関数として提供する | 消す:ソース | `js/core/PointHitRules.js` 先頭の責務定義 |  |  |
| 18-002 | 1「（Phase 06-03で新設）」 | PointHitRules.js を新設したPhase番号 | 消す:経緯 |  |  |  |
| 18-003 | 2「**公開**」 | 公開は classifyPointHit(shapes, isSelected, x, y, tolerance, includeFill = true, includeHandles = true, compoundPaths = []) と typedef PointHit。includeFill は塗った内側を当たりに含めるか、includeHandles が偽なら findHandleHit を呼ばず handle を常に null にする、compoundPaths は効いている複合パス（model.getCompoundPaths() の戻り値） | 消す:ソース | `js/core/PointHitRules.js` `classifyPointHit` のJSDoc | PROJECT_ARCHITECTURE.md:554 |  |
| 18-004 | 2「第8引数`compoundPaths`はPhase 12-04で追加」 | 引数 compoundPaths・includeFill・includeHandles を足したPhase番号と、省略時は従来と同じ結果・bodyId の求め方・includeFill の意味は変えないという過去との比較 | 消す:経緯 |  |  |  |
| 18-005 | 2「typedef`PointHit`」 | typedef PointHit（handle: {shapeId, handle} または null・bodyId: string または null。両方 null は空白）の正本はこのファイルで、InputTracker は import() 型の別名で参照する | 消す:ソース | `js/core/PointHitRules.js` `PointHit` のtypedef・`js/core/InputTracker.js` `PointHit` のtypedef |  |  |
| 18-006 | 2「非公開の補助関数に分けている」 | 非公開の補助関数（findHandleHit・findBodyHit）に分けている | 消す:ソース | `js/core/PointHitRules.js` `findHandleHit`・`findBodyHit`（コード） |  |  |
| 18-007 | 3「**読むもの**」 | 図形の公開プロパティ id と hitTestHandle・hitTest・hitTestFill、getVertexHandleNames（isVertexHandle 経由）、引数の isSelected を読む。引数 shapes は model.getEditableShapes() の戻り値で、隠れている・ロックされている図形は渡されず素通りになる。この規則はそのことを知らず渡された並びを走査するだけ | 消す:ソース | `js/core/PointHitRules.js` `classifyPointHit` のJSDoc（`shapes`・「使う図形のメンバーは…のみ」）・`js/core/PointHitRules.js` `findHandleHit` のJSDoc | PROJECT_ARCHITECTURE.md:554 |  |
| 18-008 | 3「Phase 11-05。隠れている図形」 | shapes を getEditableShapes() の戻り値にしたPhase番号 | 消す:経緯 |  |  |  |
| 18-009 | 3「`isSelected`は変えられない図形も含む選択の照会」 | isSelected は変えられない図形も含む選択の照会のままだが、渡る shapes に変えられない図形が無いので結果に影響しない | 移す:JSDoc | `js/core/PointHitRules.js` `classifyPointHit`（isSelected の引数の説明に、変えられない図形を含む照会でも渡る shapes に無いので影響しないことを足す） |  |  |
| 18-010 | 3「importは`core/VertexHandleRules`の`isVertexHandle`」 | import は VertexHandleRules の isVertexHandle と、CompoundPathRules の mapCompoundsByShape・hitTestCompoundFill のみ。規則どうしの一方向で、VertexHandleRules・CompoundPathRules は PointHitRules を import しないので循環しない | 移す:先頭 | `js/core/PointHitRules.js` |  |  |
| 18-011 | 3「（Interrupt `261123_1213`で足した。」 | isVertexHandle の import を足したInterrupt番号、Phase 12-04 で CompoundPathRules の import を足したという記録 | 消す:経緯 |  |  |  |
| 18-012 | 4「**使う側**」 | 使う側は core/InputTracker の #classifyPoint のみ。注入された照会 isFillHitExcluded の否定を includeFill として、「頂点の選択モードか」を includeHandles として渡す（選択モードではハンドルを当たりに含めない）。ホバー・押下・クリック・カーソルの4箇所は #classifyPoint の結果を共用する。#classifyPoint は shapes に model.getEditableShapes() を渡す | 消す:ソース | `js/core/InputTracker.js` `InputTracker` の `#classifyPoint` のJSDoc・コード・`#isFillHitExcluded` のJSDoc | PROJECT_ARCHITECTURE.md:554 |  |
| 18-013 | 4「頂点のハンドルだけを当たりにする絞り込みは」 | 頂点のハンドルだけを当たりにする絞り込みは PointHitRules の findHandleHit の中にあり、InputTracker は絞り込まない | 消す:ソース | `js/core/PointHitRules.js` `findHandleHit` のJSDoc・`js/core/InputTracker.js` `InputTracker` クラスのJSDoc（「頂点のハンドルだけに絞り込むのはPointHitRulesの側」） |  |  |
| 18-014 | 4「（Interrupt `261123_1213`で`InputTracker`から移した）」 | 絞り込みを InputTracker から移したInterrupt番号と、Phase 11-05 で shapes を getEditableShapes() にしたという記録 | 消す:経緯 |  |  |  |
| 18-015 | 5「**知らないこと**」 | PointHitRules はアウトライン表示・表示の状態（includeFill の真偽が何で決まるかは使う側の事情）・図形種別・isFillable()・fillColor・VectorModel・ViewTransform・表示倍率（許容誤差はワールドの長さで受け取る）・DOM を知らない | 消す:ソース | `js/core/PointHitRules.js` 先頭の責務定義・`js/core/PointHitRules.js` `findBodyHit` のJSDoc（「`isFillable()`・`fillColor`の読み取りは持たず」）・`js/core/PointHitRules.js` `classifyPointHit` の引数（コード） |  |  |
| 18-016 | 6「**規則の要約（正本はJSDoc）**」 | 規則の要約：(1)ハンドルは後ろ（手前）から選択集合の図形だけ hitTestHandle を呼び、名前が返り isVertexHandle が真の最初（偽なら次の図形へ）。(2)本体は選択集合の図形の輪郭（hitTest）を後ろから最初。(3)本体は(2)で決まらなければ後ろから hitTest または includeFill が真のときの hitTestFill の最初。(1)(2)は includeFill の影響を受けない。handle と bodyId は独立に求める | 消す:ソース | `js/core/PointHitRules.js` `findHandleHit`・`js/core/PointHitRules.js` `findBodyHit`・`js/core/PointHitRules.js` `classifyPointHit` のJSDoc | PROJECT_ARCHITECTURE.md:554 |  |
| 18-017 | 7「**複合パスの塗られた所（Phase 12-04。」 | 複合パスの塗られた所を足したPhase番号と、資料への参照 | 消す:経緯 |  |  |  |
| 18-018 | 7「`classifyPointHit`は呼び出しごとに」 | classifyPointHit は呼び出しごとに mapCompoundsByShape(compoundPaths) で図形インスタンス→複合パスの Map を1回作って findBodyHit へ渡す。(3)の塗りの部分だけが変わる：includeFill が真のとき、複合パスに入っている図形は hitTestCompoundFill、入っていなければ hitTestFill。穴は中の図形のどれも当たらず後ろへ進む。(1)(2)・(3)の hitTest は複合パスの影響を受けない | 消す:ソース | `js/core/PointHitRules.js` `classifyPointHit`・`js/core/PointHitRules.js` `findBodyHit` のJSDoc・コード | PROJECT_ARCHITECTURE.md:555 |  |
| 18-019 | 7「複合パスのスタイルの`fillColor`が`null`なら」 | 複合パスのスタイルの fillColor が null なら塗りの内側では当たらない。塗りの有無の判断（スタイルの fillColor）は CompoundPathRules が持つ | 移す:JSDoc | `js/core/CompoundPathRules.js` `hitTestCompoundFill`（複合パスのスタイルの fillColor が null なら当たらないことを足す） |  |  |
| 18-020 | 7「`shapes`は`getEditableShapes()`のため」 | shapes は getEditableShapes() のため、ロックされた中の図形は当たらず素通りで、複合パスの shapes（ロックも含む）で塗られた所を決めるので、囲む図形がロックされていても塗られた所は変わらず、その奥で点を囲む変えられる中の図形、無ければ複合パスの後ろの図形へ進む | 移す:JSDoc | `js/core/PointHitRules.js` `classifyPointHit`（ロックされた囲む図形があるときの複合パスの塗られた所の扱いを足す） |  |  |
| 18-021 | 7「アウトライン表示の間は`includeFill`が偽のため」 | アウトライン表示の間は includeFill が偽のため塗りの内側を含めない。compoundPaths が空なら結果は今と同じ | 消す:ソース | `js/core/PointHitRules.js` `classifyPointHit` のJSDoc（`includeFill`・`compoundPaths`） |  |  |
| 18-022 | 8「**置き場所の理由**」 | 規則を node --test で確かめるため（InputTracker.js は DragTracker・DOM に依存し、ソースを書き換えないテストの規則では非公開メソッドを確かめられない）。状態・入力状態・カーソル・ホバーは InputTracker に残る | 移す:先頭 | `js/core/PointHitRules.js` |  |  |
| 18-023 | 8「`InputTracker`の再分離（状態の所有者設計）ではない」 | 再分離ではないという過去の設計との比較 | 消す:経緯 |  |  |  |
| 18-024 | 9「**注意**」 | ハンドルの優先順位（図形配列の後ろ＝前面優先）は CanvasManager のハンドル描画順と一致させること。当たり分類の規則を変えるときはこのファイルだけを変え、InputTracker の押下・クリックの分岐の表（bodyId が選択集合内か外かで押下の振る舞いが決まる）と食い違わないこと | 移す:JSDoc | `js/core/PointHitRules.js` `classifyPointHit`（ハンドルの優先順位を CanvasManager の描画順と揃えること、規則変更時に InputTracker の分岐の表と食い違わないことを足す） |  |  |
| 18-025 | 9「`includeHandles`が偽のときハンドルの枝は通らない」 | includeHandles が偽のときハンドルの枝は通らない | 消す:ソース | `js/core/PointHitRules.js` `classifyPointHit` のJSDoc・コード |  |  |
| 18-026 | 9「選択モードのハンドルの枝は」 | PressActionRules・CursorShapeRules の選択モードのハンドルの枝を Interrupt 261123_1213 で消したという記録 | 消す:経緯 |  |  |  |
| 18-027 | 9「`findHandleHit`の絞り込みは」 | findHandleHit の絞り込みは、図形クラスの hitTestHandle が頂点の名前しか返さなくなった後も残す（「A で当たるのは頂点だけ」を保証する規則の側の唯一の箇所。図形クラスの実装に頼らず、偽の図形を使うテストで固定している） | 移す:JSDoc | `js/core/PointHitRules.js` `findHandleHit`（絞り込みが規則の側の唯一の箇所で、図形クラスの実装に頼らずテストで固定していることを足す） |  |  |
| 18-028 | 10「**テスト**」 | PointHitRules のテストは test/core/PointHitRules.test.js にある | 消す:ソース | `test/core/PointHitRules.test.js` 先頭の責務定義 |  |  |
| 18-029 | 10「（36件。Phase 07-03で`includeFill`の6件」 | テストの件数（36件）と、Phase 07-03・08-02a・Interrupt 261123_1213 で足した件数の記録 | 消す:経緯 |  |  |  |
| 18-030 | 11「**複合パスのテスト（Phase 12-04）**」 | 複合パスのテストを足したPhase番号 | 消す:経緯 |  |  |  |
| 18-031 | 11「`test/core/PointHitRules.compound.test.js`」 | 複合パスの対応のテストは test/core/PointHitRules.compound.test.js にあり、実物の VectorModel で入れ子を作って、塗られた所のクリックの各場合（普通のフォルダ・輪と穴の素通り・輪郭の上・選択集合の輪郭の優先・塗りなし・includeFill が偽・一番下を隠したとき・入れ子・開いたパス／弧の弦の内側・図形1つの複合パス・囲む図形がロックされているとき・手前の普通の図形が先に当たる）を確かめる | 消す:ソース | `test/core/PointHitRules.compound.test.js` 先頭の責務定義・各 `it`（コード） |  |  |
| 18-032 | 11「（13件。実物の`VectorModel`で入れ子を作り」 | テストの件数（13件）と、既存の PointHitRules.test.js は変更なしで全件合格という記録 | 消す:経緯 |  |  |  |
