# `42_ScaleHandleRules.md`（`./_doc/arch/42_ScaleHandleRules.md` 1〜11行の項目の行き先）

元の資料: `./_doc/arch/42_ScaleHandleRules.md`
表が覆う行の範囲: 1〜11行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 42-001 | 1「js**：選択（`V`）の外枠と」 | ファイルの責務：外枠・ハンドルの出し方・位置・当たり・カーソルの向きと、倍率・動かない点・スナップの当て方・変換の組み立てを、状態を持たない関数として提供する | 消す:ソース | `js/core/ScaleHandleRules.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:974 |  |
| 42-002 | 1「Phase 10-01で新設」 | Phase 10-01 で新設したという記録 | 消す:経緯 |  |  |  |
| 42-003 | 2「**公開**：定数`SCALE_HANDLE_NAMES`」 | 公開する定数（ハンドル名・当たりの半分 6px・辺のハンドルの下限 24px）・関数・typedef の一覧と、各関数の戻り値の形（`collectFrameCorners`・`computeFrameCenter` を含む） | 消す:ソース | `js/core/ScaleHandleRules.js` `SCALE_HANDLE_NAMES`・`SCALE_HANDLE_HIT_SCREEN_PX`・`SCALE_EDGE_HANDLE_MIN_SCREEN_PX`・各 export 関数の JSDoc と値（コード） |  |  |
| 42-004 | 2「幅0・高さ0でも4つ。Phase 10-02」 | `collectFrameCorners` を Phase 10-02 で足した記録 | 消す:経緯 |  |  |  |
| 42-005 | 2「/ 2`。Phase 10-02）」 | `computeFrameCenter` を Phase 10-02 で足した記録 | 消す:経緯 |  |  |  |
| 42-006 | 2「非公開（exportしない。JSDocあり）」 | 非公開の関数・typedef の名前（`isPositiveFinite`・`isFiniteBounds`・`readAxis`・`snapAxisScale`・`AxisState`） | 消す:ソース | `js/core/ScaleHandleRules.js` 各非公開関数・`AxisState` の JSDoc（コード：export なし） |  |  |
| 42-007 | 2「Phase 10-02で第6引数`center`を足した」 | `readAxis` に第6引数 `center` を Phase 10-02 で足した記録 | 消す:経緯 |  |  |  |
| 42-008 | 2「bounds)`を1回求めて渡す」 | `computeBoundsScale` が中心を1回求めて `readAxis` へ渡す | 消す:ソース | `js/core/ScaleHandleRules.js` `computeBoundsScale`（コード）・`readAxis`（`@param center`） |  |  |
| 42-009 | 2「いずれも新しいオブジェクトを返し」 | いずれの関数も新しいオブジェクトを返し、引数を書き換えない | 消す:ソース | `js/core/ScaleHandleRules.js` 先頭の責務定義 |  |  |
| 42-010 | 2「規則の詳細（各関数の手順）の正本はJSDoc」 | 各関数の手順の正本は JSDoc（ソースのどこを見れば正しい事実が分かるかの約束） | 残す:3章 |  | PROJECT_ARCHITECTURE.md:9 |  |
| 42-011 | 3「描画と当たりが共有する唯一の組み立て」 | `collectScaleFrame` は描画と当たりが共有する唯一の組み立て | 残す:2章 | `js/core/ScaleHandleRules.js` `collectScaleFrame`（持ち主。描画・当たりの外枠の組み立てをほかで書かない） | PROJECT_ARCHITECTURE.md:974 |  |
| 42-012 | 3「`mode`が選択（`Operation」 | 外枠を出さない条件（選択以外・bounds が null・viewScale 不正・bounds 非有限・幅も高さも0）、幅だけ0なら n・s、高さだけ0なら w・e、それ以外は角4つ常に・辺は長さ×表示倍率が24px以上のときだけ | 消す:ソース | `js/core/ScaleHandleRules.js` `collectScaleFrame` |  |  |
| 42-013 | 3「角のハンドルの位置は」 | 角のハンドルの位置は `collectFrameCorners`、辺のハンドルの位置は `computeFrameCenter` から作る | 消す:ソース | `js/core/ScaleHandleRules.js` `collectScaleFrame`（コード） |  |  |
| 42-014 | 3「外枠の角の位置・中心の式を1か所にする」 | 外枠の角の位置は `collectFrameCorners`、中心の式は `computeFrameCenter` の1か所で、`RotationRules`・`ReferencePointRules` は式を写さず呼ぶ | 残す:2章 | `js/core/ScaleHandleRules.js` `collectFrameCorners`・`computeFrameCenter`（持ち主。ほかで外枠の角の位置・中心の式を書かない） | PROJECT_ARCHITECTURE.md:989 | 相違 |
| 42-015 | 3「＝Phase 10-02。」 | 角の位置・中心の式を1か所にしたのが Phase 10-02 という記録 | 消す:経緯 |  |  |  |
| 42-016 | 3「`handles`の並びは辺→角で」 | `handles` の並びは辺→角で後ろほど優先（描画は前から、当たりは後ろから探す＝角が優先） | 消す:ソース | `js/core/ScaleHandleRules.js` `ScaleFrame`（typedef）・`collectScaleFrame` |  |  |
| 42-017 | 3「`bounds`は線を含まない外枠」 | `bounds` は線を含まない外枠 | 消す:ソース | `js/core/ScaleHandleRules.js` `collectScaleFrame`（`@param bounds`） |  |  |
| 42-018 | 3「規則は外枠を求めない（外枠は」 | 規則は外枠を求めず、外枠は `core/` が `io/`・`edit/` を import できないため引数で受ける | 移す:JSDoc | `js/core/ScaleHandleRules.js` `collectScaleFrame` | PROJECT_ARCHITECTURE.md:385 |  |
| 42-019 | 4「スナップの当て方の唯一の箇所」 | `computeBoundsScale` は倍率と動かない点の計算とスナップの当て方の唯一の箇所 | 消す:ソース | `js/core/ScaleHandleRules.js` `computeBoundsScale` |  |  |
| 42-020 | 4「手順1〜8はJSDocが正本」 | 手順1〜8の正本は JSDoc（ソースのどこを見れば正しい事実が分かるかの約束） | 残す:3章 |  | PROJECT_ARCHITECTURE.md:9 |  |
| 42-021 | 4「引くハンドルの軸（`'w'`を含めば」 | 引く軸ごとの動かない点（Alt＝中心・そうでなければ反対側の辺・引かない軸は中心）と丸めない倍率 raw の式、角で Shift なら外枠に対するカーソルの動きの割合が大きいほう（同じなら横）へ倍率の大きさをそろえる、長さ0の軸は倍率1 | 消す:ソース | `js/core/ScaleHandleRules.js` `computeBoundsScale`（JSDoc 手順1〜4） |  |  |
| 42-022 | 4「**スナップの当て方**：」 | step が非 null ならカーソル位置を `roundPointToUnit` で刻みの目へ丸めた絶対位置を目標にして倍率を割り算で求める | 消す:ソース | `js/core/ScaleHandleRules.js` `computeBoundsScale`（JSDoc 手順5） |  |  |
| 42-023 | 4「（動かした量を刻みの倍数にするのではなく」 | 動かした量を刻みの倍数にするのではなく、引いている辺・角そのものを目に乗せる（外枠の辺が半端な位置でも引くとすぐ目に乗る） | 移す:JSDoc | `js/core/ScaleHandleRules.js` `computeBoundsScale` |  |  |
| 42-024 | 4「丸める軸は、角で`Shift`なしは引く軸すべて」 | 丸める軸（角で Shift なしは引く軸すべて・角で Shift は倍率を決めた向きだけ・辺はその軸だけ）と、倍率を決めた向きの符号は丸めた後の値から、もう一方の符号はその向きの raw の符号から取る | 消す:ソース | `js/core/ScaleHandleRules.js` `computeBoundsScale`（JSDoc 手順5・7） |  |  |
| 42-025 | 4「**丸めた結果の倍率がちょうど0なら`previous`」 | 丸めた結果の倍率がちょうど0なら previous のまま（倍率0＝図形がつぶれる形にしない理由。符号は previous の符号） | 移す:JSDoc | `js/core/ScaleHandleRules.js` `snapAxisScale` |  |  |
| 42-026 | 4「辺で`Shift`のとき、もう一方の軸は」 | 辺で Shift のとき、もう一方の軸は引く軸の倍率の絶対値（裏返らない。動かない点は中心）で、直前の倍率が使われる場合も `previous.scaleY = \|previous.scaleX\|` が保たれる | 消す:ソース | `js/core/ScaleHandleRules.js` `computeBoundsScale`（JSDoc 手順7・コード） |  |  |
| 42-027 | 4「裏返りは倍率が負になる形で表す」 | 裏返りは倍率が負になる形で表す（引く辺が動かない点を越えたとき） | 消す:ソース | `js/core/ScaleHandleRules.js` `BoundsScale`（typedef。scaleX・scaleY は負なら裏返る） |  |  |
| 42-028 | 4「未知のハンドル名は`Error`」 | 未知のハンドル名は Error を投げる | 消す:ソース | `js/core/ScaleHandleRules.js` `computeBoundsScale`（`@throws`） |  |  |
| 42-029 | 4「精度：倍率は割り算で求めるため」 | 倍率は割り算で求めるため、ちょうど表せない値では引いた辺の位置が刻みの目から 1e-12 程度ずれることがある（許容） | 消す:ソース | `js/core/ScaleHandleRules.js` `computeBoundsScale`（JSDoc 精度の注意） |  |  |
| 42-030 | 5「**`toScaleTransform`**：」 | 変換は `{ a: scaleX, b: 0, c: 0, d: scaleY, e: originX − scaleX·originX, f: originY − scaleY·originY }`（動かない点を固定した縦横の拡大縮小・裏返し） | 消す:ソース | `js/core/ScaleHandleRules.js` `toScaleTransform` |  |  |
| 42-031 | 5「`b`・`c`は0なので円・弧の」 | b・c は0なので円・弧の `createTransformed` にも渡せる | 消す:ソース | `js/core/ScaleHandleRules.js` `toScaleTransform`（コード）・`js/shapes/Ellipse.js` `Ellipse.createTransformed`（任意のアフィン変換を受ける） |  |  |
| 42-032 | 6「importは`./InputModes.js`の`OperationMode`と」 | import は `InputModes.js` の `OperationMode` と `UnitSnapRules.js` の `roundPointToUnit` のみ（丸めは呼ぶだけで丸め方を持たない） | 消す:ソース | `js/core/ScaleHandleRules.js` import 文（コード）・先頭の責務定義 | PROJECT_ARCHITECTURE.md:385・30_UnitSnapRules.md:12・32_InputModes.md:4 |  |
| 42-033 | 6「`AffineTransform`はJSDocの」 | `AffineTransform` は JSDoc の `import()` 型参照だけで、import 文は書かない（実行時の依存は無い） | 消す:ソース | `js/core/ScaleHandleRules.js` `toScaleTransform`（`@returns`。コード：import 文なし） |  |  |
| 42-034 | 6「`core/ → shapes/`の型参照は本ファイルと」 | `core/` から `shapes/` への JSDoc 型参照の例外は `ScaleHandleRules`・`RotationRules` の2か所だけ | 残す:1章 |  | PROJECT_ARCHITECTURE.md:385 |  |
| 42-035 | 6「何もimportしないため循環しない」 | `UnitSnapRules`・`InputModes` は何も import しないため循環しない | 消す:ソース | `js/core/UnitSnapRules.js`・`js/core/InputModes.js`（コード：import 文なし） |  |  |
| 42-036 | 7「**知らないこと**：DOM」 | DOM・図形・`VectorModel`・修飾キーの読み取りを持たない（Shift・Alt は真偽値、Ctrl は step が null かどうかとして受けるだけ） | 消す:ソース | `js/core/ScaleHandleRules.js` 先頭の責務定義・`BoundsScaleInput`（typedef） |  |  |
| 42-037 | 7「・スナップの設定・外枠の求め方・履歴」 | スナップの設定・外枠の求め方・履歴を知らない | 移す:先頭 | `js/core/ScaleHandleRules.js` |  |  |
| 42-038 | 8「**使う側**：`core/InputTracker`」 | `core/InputTracker` が `collectScaleFrame`・`hitTestScaleHandle`・`computeBoundsScale`・`toScaleTransform` を使う（`#findScaleHandle`・`#applyScaleUpdate`） | 消す:ソース | `js/core/InputTracker.js` import 文（コード）・`#applyScaleUpdate` | 06_InputTracker.md:6 |  |
| 42-039 | 8「`core/CursorShapeRules`（`resolveScaleHandleCursor`」 | `core/CursorShapeRules` が `resolveScaleHandleCursor` を使う（カーソルの向きの表を1か所にするため） | 消す:ソース | `js/core/CursorShapeRules.js` 先頭の責務定義 | 35_CursorShapeRules.md:3・4 |  |
| 42-040 | 8「`main.js`（`collectScaleFrame`。」 | `main.js` の `renderCurrentState` が `collectScaleFrame` を `resolveDisplayedScaleFrame` 経由で `CanvasManager.render` の `scaleFrame` へ渡す | 消す:ソース | `js/main.js` `renderCurrentState` | 02_main.md:87・04_CanvasManager.md:2 |  |
| 42-041 | 8「**`core/RotationRules`**（`SCALE_HANDLE_NAMES`」 | `core/RotationRules` が `SCALE_HANDLE_NAMES`・`hitTestScaleHandle`・`collectFrameCorners` を使い、`ScaleHandleRules` は `RotationRules` を import しない | 消す:ソース | `js/core/RotationRules.js` import 文（コード）・`js/core/ScaleHandleRules.js` import 文（コード） |  |  |
| 42-042 | 8「Phase 10-02。`ScaleH」 | `RotationRules` が使うようになったのが Phase 10-02 という記録 | 消す:経緯 |  |  |  |
| 42-043 | 8「**`core/ReferencePointRules`**（」 | `core/ReferencePointRules` が `SCALE_HANDLE_NAMES`・`computeFrameCenter` を使い、`ScaleHandleRules` は `ReferencePointRules` を import しない | 消す:ソース | `js/core/ReferencePointRules.js` import 文（コード）・`js/core/ScaleHandleRules.js` import 文（コード） |  |  |
| 42-044 | 8「中心の式。Phase 10-03」 | `ReferencePointRules` が使うようになったのが Phase 10-03 という記録 | 消す:経緯 |  |  |  |
| 42-045 | 8「**`edit/TransformInputRules`**（`toScaleTransform`」 | `edit/TransformInputRules` が `toScaleTransform` で数値での幅・高さの変更と反転（倍率−1）の変換を作る | 消す:ソース | `js/edit/TransformInputRules.js` import 文（コード）・`toScaleTransform` の呼び出し（コード） | PROJECT_ARCHITECTURE.md:143・14_edit.md:34 |  |
| 42-046 | 8「Phase 10-03。3章27.」 | `TransformInputRules` が使うようになったのが Phase 10-03 という記録 | 消す:経緯 |  |  |  |
| 42-047 | 8「`PressActionRules`はハンドル名の意味を知らず」 | `PressActionRules` はハンドル名の意味を知らず、第3引数の文字列かだけを見る | 消す:ソース | `js/core/PressActionRules.js` `resolvePressAction` |  |  |
| 42-048 | 9「**置き場所の理由**：判定・計算を」 | `core/` の状態を持たない規則に置く理由（`node --test` で確かめるため。`InputTracker` は `DragTracker`・DOM に依存、`CanvasManager` は位置を引数で受けるだけ、`main.js` は判定・計算を持たないため置き場所がほかに無い） | 移す:先頭 | `js/core/ScaleHandleRules.js` |  |  |
| 42-049 | 9「`InputTracker`の再分離（状態の所有者設計）ではない」 | 『InputTracker の再分離ではない』という過去の設計との比較 | 消す:経緯 |  |  |  |
| 42-050 | 10「**注意**：外枠のハンドルは図形ごとのハンドル」 | 外枠のハンドルは図形ごとのハンドル（`hitTestHandle`）を使わず本規則で作る | 移す:JSDoc | `js/core/ScaleHandleRules.js` `collectScaleFrame` |  |  |
| 42-051 | 10「当時残していた到達不能の枝」 | 当時残していた到達不能の枝を Interrupt で消したという記録 | 消す:経緯 |  |  |  |
| 42-052 | 10「描画（`CanvasManager`の`#drawScaleFrame`）」 | ハンドルを足す・出し方を変えるときは、描画と当たりが `collectScaleFrame` の同じ結果を使う | 消す:ソース | `js/core/ScaleHandleRules.js` `collectScaleFrame`（描画と当たりが共有する唯一の組み立て） |  |  |
| 42-053 | 10「`CursorShapeRules`の(3b)・」 | ハンドルを足す・出し方を変えるときは、`CursorShapeRules` の(3b)・`InputTracker` の `#findScaleHandle` の整合を保つ | 移す:JSDoc | `js/core/ScaleHandleRules.js` `collectScaleFrame` |  |  |
| 42-054 | 11「（100件。Phase 10-02で」 | テストの件数（100件）と、Phase 10-02 で6件を足した・既存のケースは変えていないという記録 | 消す:経緯 |  |  |  |
| 42-055 | 11「`collectFrameCorners`（角の並びと値」 | テストが `collectFrameCorners`（角の並びと値・幅0高さ0でも4つ・新しいオブジェクト）と `computeFrameCenter`（値・丸めの入る値で厳密一致・新しいオブジェクト）を確かめている | 消す:ソース | `test/core/ScaleHandleRules.test.js` `describe('collectFrameCorners：外枠の角の位置')`・`describe('computeFrameCenter：外枠の中心')`（コード） |  |  |
| 42-056 | 11「既存のケースは変えていない」 | 既存のケースは変えていないという記録 | 消す:経緯 |  |  |  |
