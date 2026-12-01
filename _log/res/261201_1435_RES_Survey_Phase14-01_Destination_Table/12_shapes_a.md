# `12_shapes.md` 前半（shapes/の責務・共通モジュール〜PathSegmentKindRules.js）の行き先の表

* 元の資料: `./_doc/arch/12_shapes.md`
* 表が覆う行の範囲: 1〜45行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 12-001 | 1「図形種別ごとのデータ保持・描画」 | shapes/ フォルダの責務（図形種別ごとのデータ保持・描画・当たり判定・図形データとの相互変換） | 残す:1章 |  | PROJECT_ARCHITECTURE.md:379 |  |
| 12-002 | 1「図形クラスが扱う座標はすべてワールド座標」 | 図形クラスが扱う座標はすべてワールド座標 | 消す:ソース | `js/shapes/Line.js` `Line`（クラスのJSDoc「座標はすべてワールド座標」。ほかの図形クラスにも同じ記述） |  |  |
| 12-003 | 1「オフセットは渡されない」 | 図形クラスにはオフセットが渡されない（全図形クラスに共通の契約） | 保留 | 理由：全図形クラス（Line・Rect・Curve・Ellipse・Path）に共通の契約だが、5つのクラスのJSDocのどれにも「オフセットは渡されない」とは書かれていない。どのクラスのJSDocへ移すか、全クラスへ書くか決められない |  |  |
| 12-004 | 1「内部実装は各ファイルのJSDocを参照」 | 内部実装は各ファイルのJSDocを参照する（資料の読み方） | 残す:3章 |  | PROJECT_ARCHITECTURE.md:9 |  |
| 12-005 | 1「共通基底クラスは無い」 | 図形クラスに共通の基底クラスは無い（各クラスが共通メソッド契約を自律実装する） | 消す:ソース | `js/shapes/Line.js` `Line`（クラスのJSDoc「共通メソッド契約（20メソッド…）を自律実装する」。`js/shapes/` に `extends` が無い：コード） |  |  |
| 12-006 | 1「図形クラスの間で共通の幾何の計算」 | 図形クラスの間で共通の幾何の計算と図形データの検証は、共通モジュールの関数を呼ぶ（継承ではなく関数の切り出し） | 消す:ソース | `js/shapes/ShapeGeometry.js` `distanceToSegment`（先頭の責務定義「図形クラスが…共通に使う幾何の計算」）・`js/shapes/ShapeDataValidation.js` `validateShapeData`（先頭の責務定義「`fromJSON`が共通に使う…検証」） |  |  |
| 12-007 | 1「2026-11-09 発注者の決定」 | 共通モジュールへの切り出しを決めた日付と決定者の記録 | 消す:経緯 |  |  |  |
| 12-008 | 2「共通モジュール**（」 | shapes/ のファイルの種類分けのうち共通モジュール（`ShapeGeometry.js`・`ShapeDataValidation.js`） | 保留 | 理由：ファイルの種類（図形クラス／共通モジュール／図形をまたぐ規則）の分類で、1章（フォルダ単位の責務）に残すか、各ファイルの先頭へ移すか決められない（同じ分類は PROJECT_ARCHITECTURE.md:379 にもある） | PROJECT_ARCHITECTURE.md:379 |  |
| 12-009 | 2「状態を持たない`export`した関数の」 | 共通モジュールは状態を持たない export した関数のみで、クラスにしない | 消す:ソース | `js/shapes/ShapeGeometry.js`（先頭の責務定義「状態を持たない関数として提供する」。クラスが無い：コード）・`js/shapes/ShapeDataValidation.js`（先頭の責務定義「状態を持たない関数として提供する」） |  |  |
| 12-010 | 3「`distanceToSegment`」 | distanceToSegment は点と線分の距離 | 消す:ソース | `js/shapes/ShapeGeometry.js` `distanceToSegment`（JSDoc「点と線分との最短距離を求める」） |  |  |
| 12-011 | 3「（線分と矩形の交差）」 | segmentIntersectsRect は線分と矩形の交差 | 消す:ソース | `js/shapes/ShapeGeometry.js` `segmentIntersectsRect`（JSDoc「線分と軸平行矩形の交差判定」） |  |  |
| 12-012 | 3「quadraticBezierPoint」 | quadraticBezierPoint は2次ベジェの点 | 消す:ソース | `js/shapes/ShapeGeometry.js` `quadraticBezierPoint`（JSDoc） |  |  |
| 12-013 | 3「（3次ベジェの点。`Path`と」 | cubicBezierPoint は3次ベジェの点で、Path と PathVertexRules が使う | 消す:ソース | `js/shapes/ShapeGeometry.js` `cubicBezierPoint`（JSDoc。使う側は `js/shapes/Path.js`・`js/shapes/PathVertexRules.js` の import 文：コード） |  |  |
| 12-014 | 3「Phase 12-01から`shapes」 | PathVertexRules が cubicBezierPoint を使い始めたPhase | 消す:経緯 |  |  |  |
| 12-015 | 3「（パスの曲線の区間の制御点2つ。」 | computeSmoothSegmentControls はパスの曲線の区間の制御点2つを返す（Path が使う） | 消す:ソース | `js/shapes/ShapeGeometry.js` `computeSmoothSegmentControls`（JSDoc。使う側は `js/shapes/Path.js` の import 文：コード） |  |  |
| 12-016 | 3「形の決め方の式の唯一の箇所」 | パスの曲線の区間の形（制御点）を決める式の唯一の箇所は computeSmoothSegmentControls | 移す:JSDoc | `js/shapes/ShapeGeometry.js` `computeSmoothSegmentControls` | PROJECT_ARCHITECTURE.md:412・413 |  |
| 12-017 | 3「区間の種類の文字列を知らず」 | 区間の種類の文字列を知らず、区間ごとの「曲線の区間か」の真偽値の配列だけを受ける | 消す:ソース | `js/shapes/ShapeGeometry.js` `computeSmoothSegmentControls`（@param `smoothFlags`「区間ごとの「曲線の区間か」」） |  |  |
| 12-018 | 3「Phase 09-02aで省ける第4引数」 | 第4引数 cornerFlags を足したPhaseの記述 | 消す:経緯 |  |  |  |
| 12-019 | 3「頂点ごとの角の点か。`=== true`」 | cornerFlags は頂点ごとの角の点か（=== true の要素だけが角。省く・短い・true以外は角でない） | 消す:ソース | `js/shapes/ShapeGeometry.js` `computeSmoothSegmentControls`（@param `cornerFlags`） |  |  |
| 12-020 | 3「区間の始点が角の点なら`Q0`」 | 区間の始点が角の点なら Q0 は仮の点 2a − b、終点が角の点なら Q3 は仮の点 2b − a | 消す:ソース | `js/shapes/ShapeGeometry.js` `computeSmoothSegmentControls`（JSDoc「角の点（cornerFlags[k] === true の頂点k）：…」） |  |  |
| 12-021 | 3「省いた結果は今までと同じ」 | cornerFlags を省いた結果は今までと同じ（過去の形との比較） | 消す:経緯 |  |  |  |
| 12-022 | 3「引数を書き換えない。2章」 | 引数を書き換えない | 消す:ソース | `js/shapes/ShapeGeometry.js` `computeSmoothSegmentControls`（JSDoc「引数を書き換えず」） |  |  |
| 12-023 | 3「（多角形の内側の判定。nonzero」 | isPointInPolygonNonzero は多角形の内側の判定（nonzero・境界上の点は含めない・頂点3未満と面積0は偽）で、Rect・Path の hitTestFill が使う | 消す:ソース | `js/shapes/ShapeGeometry.js` `isPointInPolygonNonzero`（JSDoc。使う側は `js/shapes/Rect.js`・`js/shapes/Path.js` の import 文：コード） |  |  |
| 12-024 | 3「evenodd＝半直線との交差の数」 | isPointInPolygonEvenOdd は多角形の内側の判定（evenodd＝半直線との交差の数が奇数なら真・境界上の点は含めない・頂点3未満と面積0は偽。境界・引数の形は Nonzero と同じ）。Curve・Rect・Path・Ellipse（弧のみ）の isInsideOutline が使う | 消す:ソース | `js/shapes/ShapeGeometry.js` `isPointInPolygonEvenOdd`（JSDoc。使う側は `js/shapes/Curve.js`・`js/shapes/Rect.js`・`js/shapes/Path.js`・`js/shapes/Ellipse.js` の import 文：コード） |  |  |
| 12-025 | 3「`Line`は使わず常に偽」 | Line は evenodd の関数を使わず isInsideOutline が常に偽 | 消す:ソース | `js/shapes/Line.js` `isInsideOutline`（JSDoc「直線は面積0のため常に`false`」） |  |  |
| 12-026 | 3「`Ellipse`の円は独自の式」 | Ellipse の円は evenodd の関数を使わず独自の式で内外を判定する | 消す:ソース | `js/shapes/Ellipse.js` `isInsideOutline`（円の分岐：コード） |  |  |
| 12-027 | 3「evenoddの内外の式の唯一の箇所」 | evenodd の内外の式の唯一の箇所は isPointInPolygonEvenOdd | 移す:JSDoc | `js/shapes/ShapeGeometry.js` `isPointInPolygonEvenOdd` | PROJECT_ARCHITECTURE.md:392 |  |
| 12-028 | 3「Phase 12-04」 | isPointInPolygonEvenOdd を足したPhase | 消す:経緯 |  |  |  |
| 12-029 | 3「（アフィン変換を点に当てる。」 | applyAffineTransformToPoint はアフィン変換を点に当てる（変換の式の唯一の箇所） | 消す:ソース | `js/shapes/ShapeGeometry.js` `applyAffineTransformToPoint`（JSDoc「変換の式の唯一の箇所」） | PROJECT_ARCHITECTURE.md:394 |  |
| 12-030 | 3「`AffineTransform`＝」 | typedef AffineTransform は { a, b, c, d, e, f }で、点 (x, y) を (a·x + c·y + e, b·x + d·y + f) へ写す（Canvas の setTransform と同じ並び） | 消す:ソース | `js/shapes/ShapeGeometry.js` `AffineTransform`（typedef） |  |  |
| 12-031 | 3「新しいオブジェクトを返し、引数を」 | applyAffineTransformToPoint は新しいオブジェクトを返し、引数を書き換えず、例外を投げない | 消す:ソース | `js/shapes/ShapeGeometry.js` `applyAffineTransformToPoint`（JSDoc「引数を書き換えず、戻り値は新しいオブジェクト。例外は投げない」） |  |  |
| 12-032 | 3「`createTransformed`が」 | 各図形クラスの createTransformed が applyAffineTransformToPoint を使う | 消す:ソース | `js/shapes/Line.js` `createTransformed`（`applyAffineTransformToPoint` の呼び出し：コード。Rect・Curve・Ellipse・Path も同様） |  |  |
| 12-033 | 3「Phase 10-01」 | applyAffineTransformToPoint を足したPhase | 消す:経緯 |  |  |  |
| 12-034 | 3「Phase 10-02から」 | core/RotationRules も使い始めたPhase | 消す:経緯 |  |  |  |
| 12-035 | 3「回している間の外枠の角・ハンドルの位置」 | core/RotationRules は回している間の外枠の角・ハンドルの位置の変換に applyAffineTransformToPoint を使う | 消す:ソース | `js/core/RotationRules.js` `rotateScaleFrame`（JSDoc「点の写しは`applyAffineTransformToPoint`」。先頭の責務定義「`shapes/ShapeGeometry`（点への変換）だけをimportする」） | PROJECT_ARCHITECTURE.md:385 |  |
| 12-036 | 3「`core/`から`shapes/`への」 | core/ から shapes/ への import の例外は core/RotationRules | 残す:1章 |  | PROJECT_ARCHITECTURE.md:385 |  |
| 12-037 | 3「`isPlainObject`（`exp」 | isPlainObject を export し Path が使う（プレーンオブジェクトの判定） | 消す:ソース | `js/shapes/ShapeDataValidation.js` `isPlainObject`（JSDoc「`Path.fromJSON`の区間の要素の判定にも使う（`export`）」） |  |  |
| 12-038 | 3「`Path`が持っていた二重定義」 | Path が持っていた isPlainObject の二重定義を消してここへ寄せた | 消す:経緯 |  |  |  |
| 12-039 | 3「`fromJSON`の共通項目の検証」 | validateShapeData は fromJSON の共通項目の検証と、キーが無い項目の既定値の解決を行う | 消す:ソース | `js/shapes/ShapeDataValidation.js` `validateShapeData`（JSDoc） |  |  |
| 12-040 | 3「既定値解決済みの新しいオブジェクト」 | validateShapeData は検証に通った { strokeColor, strokeWidth, fillColor } を既定値解決済みの新しいオブジェクトとして返し、data は書き換えない | 消す:ソース | `js/shapes/ShapeDataValidation.js` `validateShapeData`（@returns `ShapeStyle`「毎回新しいオブジェクトで、`data`は書き換えない」） |  |  |
| 12-041 | 3「この戻り値をコンストラクタへ渡す」 | 各図形クラスの fromJSON は validateShapeData の戻り値をコンストラクタへ渡す | 消す:ソース | `js/shapes/Line.js` `fromJSON`（`style` をコンストラクタへ渡す：コード。ほかの図形クラスも同様） |  |  |
| 12-042 | 3「検査の順序は`strokeColor`」 | 検査の順序は strokeColor → strokeWidth → fillColor | 消す:ソース | `js/shapes/ShapeDataValidation.js` `validateShapeData`（JSDoc「検査の順序：…`strokeColor` → `strokeWidth` → `fillColor`」） |  |  |
| 12-043 | 3「キーが無ければ2px」 | strokeWidth のキーが無ければ2px | 消す:ソース | `js/shapes/ShapeDataValidation.js` `DEFAULT_STROKE_WIDTH`（値 2：コード。JSDoc「`strokeWidth`のキーが無い図形データを読み込むときの太さ（px）」） | PROJECT_ARCHITECTURE.md:404・405・15_io.md:31・32 |  |
| 12-044 | 3「`shapes/`内の唯一の定義」 | DEFAULT_STROKE_WIDTH（非公開定数）は shapes/ 内の唯一の定義で、io/SpriteSerializer.js の同名の定数と同じ値であるべき別の定義 | 消す:ソース | `js/shapes/ShapeDataValidation.js` `DEFAULT_STROKE_WIDTH`（JSDoc「`shapes/`内の唯一の定義。`io/SpriteSerializer.js`の`DEFAULT_STROKE_WIDTH`…と同じ値であるべき」） | PROJECT_ARCHITECTURE.md:404・405・15_io.md:31・32 |  |
| 12-045 | 3「キーが無ければ`null`」 | fillColor のキーが無ければ null | 消す:ソース | `js/shapes/ShapeDataValidation.js` `validateShapeData`（JSDoc「`fillColor`は`undefined`（キーなし）なら`null`として読み」） |  |  |
| 12-046 | 4「`shapes/`の図形クラスのみ」 | 共通モジュールを import するのは shapes/ の図形クラスのみ（io/ 等からは使わない） | 消す:ソース | `js/shapes/PathVertexRules.js` `js/core/RotationRules.js` `js/core/ShapeFactory.js` の import（コード） | PROJECT_ARCHITECTURE.md:385 | 相違 |
| 12-047 | 4「`core/ShapeFactory`が」 | core/ から shapes/ を import するのは core/ShapeFactory と core/RotationRules | 残す:1章 |  | PROJECT_ARCHITECTURE.md:385 |  |
| 12-048 | 4「Phase 10-02」 | core/RotationRules が使い始めたPhase | 消す:経緯 |  |  |  |
| 12-049 | 4「共通モジュールは`shapes/`の外お」 | 共通モジュールは shapes/ の外および互いを import しない | 消す:ソース | `js/shapes/ShapeGeometry.js`（import 文が無い：コード）・`js/shapes/ShapeDataValidation.js`（import 文が無い：コード） |  |  |
| 12-050 | 5 | 共通モジュールの式を変えると複数の図形の当たり判定・検証が同時に変わるため、変えるときは test/shapes/ の全テストを確かめる | 移す:先頭 | `js/shapes/ShapeGeometry.js`（同じ注意は `js/shapes/ShapeDataValidation.js` の `validateShapeData` にも当てはまる） |  |  |
| 12-051 | 6「置き換えなかった重複（やらないと決めたこ」 | 見出し：共通モジュールへ置き換えなかった重複の一覧（やらないと決めたこと） | 消す:経緯 |  |  |  |
| 12-052 | 6「`Ellipse.#distanceTo」 | Ellipse.#distanceToOutline は Math.hypot 版の点と線分の距離を自前で持つ（distanceToSegment と式が異なり、統一すると値が変わり得るため） | 移す:JSDoc | `js/shapes/Ellipse.js` `#distanceToOutline` |  |  |
| 12-053 | 6「`Curve`の分割数・サンプリングのル」 | Curve の分割数・サンプリングのループ・早期棄却は Curve 側にある | 消す:ソース | `js/shapes/Curve.js` `intersectsRect`（JSDoc「早期棄却として制御多角形…」）・`CURVE_INTERSECT_SEGMENTS`（JSDoc「輪郭サンプリングの分割数」） |  |  |
| 12-054 | 6「`hitTest`の分割数`100`の直」 | Curve.hitTest の分割数100の直書きと CURVE_INTERSECT_SEGMENTS は別に定義されている | 消す:ソース | `js/shapes/Curve.js` `hitTest`（`const segments = 100`：コード）・`CURVE_INTERSECT_SEGMENTS`（JSDoc「hitTestの100分割と同程度の計算量」） |  |  |
| 12-055 | 6「`io/SpriteSerializer」 | io/SpriteSerializer の3次ベジェの各軸の極値の計算（cubicAxisRange）は ShapeGeometry.cubicBezierPoint とは別の定義（io/ は shapes/ を import できない。quadraticAxisRange と同じ扱い） | 消す:ソース | `js/io/SpriteSerializer.js` `cubicAxisRange`（JSDoc「この3次ベジェの計算は`shapes/ShapeGeometry`の`cubicBezierPoint`とは別の定義（`io/`は`shapes/`をimportできない…）」） | PROJECT_ARCHITECTURE.md:460・15_io.md:33 |  |
| 12-056 | 6「極値は式の結果の制御点から求め」 | cubicAxisRange は極値を式の結果の制御点から求め、Catmull-Rom の式は持たない | 移す:JSDoc | `js/io/SpriteSerializer.js` `cubicAxisRange` |  |  |
| 12-057 | 6「`Path`の分割数`SMOOTH_SE」 | Path の分割数 SMOOTH_SEGMENT_SAMPLE_COUNT（100）は Path 内の唯一の定義 | 消す:ソース | `js/shapes/Path.js` `SMOOTH_SEGMENT_SAMPLE_COUNT`（値 100：コード。JSDoc「当たり判定・範囲選択・塗りの内側が共有する唯一の定義」） | PROJECT_ARCHITECTURE.md:408 |  |
| 12-058 | 7「PathJoinRules.js**：図」 | PathJoinRules の責務（線の結合と、直線・曲線のツールで続けて引く線の点の並びの規則） | 消す:ソース | `js/shapes/PathJoinRules.js`（先頭の責務定義） |  |  |
| 12-059 | 7「共通モジュールとも異なる第3の種類」 | PathJoinRules は図形クラスでも共通モジュールでもない第3の種類のファイル | 保留 | 理由：ファイルの種類（図形クラス／共通モジュール／図形をまたぐ規則）の分類で、1章（フォルダ単位の責務）に残すか、各ファイルの先頭へ移すか決められない | PROJECT_ARCHITECTURE.md:379 |  |
| 12-060 | 7「状態を持たない`export`した関数と」 | PathJoinRules は状態を持たない export した関数と定数のみ | 消す:ソース | `js/shapes/PathJoinRules.js`（先頭の責務定義「状態を持たない関数と定数として提供する」） |  |  |
| 12-061 | 7「規則の詳細の正本はJSDoc」 | 流れは3章、規則の詳細の正本は JSDoc（資料の読み方） | 残す:3章 |  | PROJECT_ARCHITECTURE.md:9 |  |
| 12-062 | 8「`JOIN_TOLERANCE_SCRE」 | 公開（export）は JOIN_TOLERANCE_SCREEN_PX・isJoinableLine・classifyJoin・buildClosedPath・buildJoinedPath・planJoin | 消す:ソース | `js/shapes/PathJoinRules.js`（export の並び：コード） |  |  |
| 12-063 | 8「Phase 05-04の追加」 | Phase 05-04で足した公開関数の記述 | 消す:経緯 |  |  |  |
| 12-064 | 8「`buildJoinedPathAt`・」 | 公開（export）は buildJoinedPathAt・buildExtendedPath・canCloseByMergingEnds・planDrawnLineJoin・planEndpointDragJoin と typedef EndpointRef | 消す:ソース | `js/shapes/PathJoinRules.js`（export の並びと typedef `EndpointRef`：コード・JSDoc） |  |  |
| 12-065 | 8「曲線のパスの追加（Phase 09-01」 | 曲線のパスの追加のPhaseの記述 | 消す:経緯 |  |  |  |
| 12-066 | 8「`isDrawnLineShape`（続」 | isDrawnLineShape は続けて引く線の形（直線、または区間の種類を問わない開いたパス）の判定で、作成途中の線の規則の受け付け条件と EndpointSnapper.isDrawingLine が使う | 消す:ソース | `js/shapes/PathJoinRules.js` `isDrawnLineShape`（JSDoc「『線を引いている途中か』（`EndpointSnapper.isDrawingLine`）と、作成途中の線の規則の関数の受け付け条件の唯一の箇所」） |  |  |
| 12-067 | 8「**`isJoinableLine`は」 | isJoinableLine は isDrawnLineShape(shape) \|\| type が 'curve' \|\| type が 'arc' の1か所 | 消す:ソース | `js/shapes/PathJoinRules.js` `isJoinableLine`（コード・JSDoc） |  |  |
| 12-068 | 8「（Phase 09-03aで今の曲線、0」 | 今の曲線・弧を結合できる線に足したPhaseの記述 | 消す:経緯 |  |  |  |
| 12-069 | 8「円は含めない」 | 結合できる線に円は含めない | 消す:ソース | `js/shapes/PathJoinRules.js` `isJoinableLine`（JSDoc「弧（…円は含めない）」） |  |  |
| 12-070 | 8「09-01bで曲線のパスを含むように広げ」 | 曲線のパスを含むように広げたPhaseの記述 | 消す:経緯 |  |  |  |
| 12-071 | 8「`isDrawnLineShape`は変」 | isDrawnLineShape は変わらないという過去の形との比較 | 消す:経緯 |  |  |  |
| 12-072 | 8「今の曲線・弧を含まない＝作成途中の線にな」 | isDrawnLineShape は今の曲線・弧を含まない＝作成途中の線にならない | 消す:ソース | `js/shapes/PathJoinRules.js` `isDrawnLineShape`（JSDoc「今の曲線・弧はこの関数では偽のまま」） |  |  |
| 12-073 | 8「弧でも`toJSON()`を呼ばずに真を」 | isJoinableLine は弧でも toJSON() を呼ばずに真を返す | 消す:ソース | `js/shapes/PathJoinRules.js` `isJoinableLine`（JSDoc「弧でも`toJSON()`を呼ばずに真を返す」） |  |  |
| 12-074 | 8「Phase 09-03bの追加：公開の」 | lineEndpointOf・endpointVertexIndexOf を足したPhaseの記述 | 消す:経緯 |  |  |  |
| 12-075 | 8「`lineEndpointOf(data」 | lineEndpointOf は結合できる線の端点の座標を新しいオブジェクトで返す（端点の読み方の唯一の箇所。chainSourceOf で読み替えた頂点の並びの先頭 start・末尾 end。直線・パスは points の先頭・末尾、今の曲線は始点・終点、弧は始点 中心 − u・終点 中心 + u） | 消す:ソース | `js/shapes/PathJoinRules.js` `lineEndpointOf`（JSDoc「端点の読み方の唯一の箇所」） |  |  |
| 12-076 | 8「`endpointVertexIndex」 | endpointVertexIndexOf は端点が図形データの何番目の頂点かを返す（弧は null、直線・パスは 0／points.length - 1、今の曲線は 0／2）。EndpointSnapRules.resolveEndpointHandle が使う | 消す:ソース | `js/shapes/PathJoinRules.js` `endpointVertexIndexOf`（JSDoc「端点のハンドルの判定（`EndpointSnapRules.resolveEndpointHandle`）の頂点の番号の読み方の唯一の箇所」） |  |  |
| 12-077 | 8「意味（結合の対象／続けて引く作業の線）が」 | isJoinableLine と isDrawnLineShape を分けて残すのは意味（結合の対象／続けて引く作業の線）が違うため | 消す:ソース | `js/shapes/PathJoinRules.js` `isJoinableLine`（JSDoc「2つの関数を分けて残すのは意味が違うため」） |  |  |
| 12-078 | 8「**Phase 12-02の変更（1本を」 | Phase 12-02の変更の見出し | 消す:経緯 |  |  |  |
| 12-079 | 8「`classifyJoin`の1本の分岐」 | classifyJoin の1本の分岐は isJoinableLine(shape) で、chainSourceOf の点が3つ以上なら close、ほかは null | 消す:ソース | `js/shapes/PathJoinRules.js` `classifyJoin`（コード・@returns） |  |  |
| 12-080 | 8「開いたパス（点3つ以上）は」 | 頂点3つ以上の開いたパスは close | 消す:ソース | `js/shapes/PathJoinRules.js` `classifyJoin`（@returns「頂点3つ以上の開いたパスと弧…を閉じる」） |  |  |
| 12-081 | 8「今までどおり`'close'`」 | 開いたパスは今までどおり close（過去の形との比較） | 消す:経緯 |  |  |  |
| 12-082 | 8「直線・今の曲線・点2つのパスは」 | 直線・今の曲線・点2つのパスは chainSourceOf の点が2つで null | 消す:ソース | `js/shapes/PathJoinRules.js` `classifyJoin`（@returns「直線・今の曲線・頂点2つのパスは頂点が2つでnull」） |  |  |
| 12-083 | 8「閉じたパス・矩形・円は」 | 閉じたパス・矩形・円は isJoinableLine が偽で null | 消す:ソース | `js/shapes/PathJoinRules.js` `isJoinableLine`（コード：type が line・curve・arc か開いたパスでなければ偽） |  |  |
| 12-084 | 8「弧は点3つで」 | 弧は点3つで close | 消す:ソース | `js/shapes/PathJoinRules.js` `classifyJoin`（@returns「頂点3つ以上の開いたパスと弧」） |  |  |
| 12-085 | 8「2本の分岐は変えていない」 | 2本の分岐は変えていない（過去の形との比較） | 消す:経緯 |  |  |  |
| 12-086 | 8「`buildClosedPath`の受け」 | buildClosedPath の受け付けは isJoinableLine(shape) で、chainOf の点が CLOSED_MIN_POINTS 未満なら null | 消す:ソース | `js/shapes/PathJoinRules.js` `buildClosedPath`（JSDoc「直線・今の曲線・頂点2つのパス…は`null`」） |  |  |
| 12-087 | 8「（残りの手順は今のまま）」 | 残りの手順は今のまま（過去の形との比較） | 消す:経緯 |  |  |  |
| 12-088 | 8「弧は`chainOf`（→`chainS」 | 弧は chainOf の点3つ・bezier2つに閉じる区間を足した半月形の閉じたパスになる | 消す:ソース | `js/shapes/PathJoinRules.js` `buildClosedPath`（JSDoc「弧1本は…半月形の閉じたパスになる」） |  |  |
| 12-089 | 8「（形の式は写さない）」 | 資料に形の式を書き写さない（同じ事実は1か所にだけ書く） | 残す:冒頭 |  |  |  |
| 12-090 | 8「`planCloseOf`（`planD」 | planCloseOf（planDrawnLineJoin の同じ弧の両端の間を途中の点なしで引いたとき・planEndpointDragJoin の弧の自分の端点どうし）も弧では閉じたパス（keepId: true）の計画になる | 消す:ソース | `js/shapes/PathJoinRules.js` `planCloseOf`（JSDoc「同じ線を閉じる計画を作る（非公開。弧も閉じたパスにする）。元のidと位置を保つ」） |  |  |
| 12-091 | 8「（弧は頂点のハンドルを持たないため」 | 弧は頂点のハンドルを持たないため planEndpointDragJoin のこの入力は実際の操作では起きない | 消す:ソース | `js/shapes/PathJoinRules.js` `endpointVertexIndexOf`（JSDoc「弧は頂点のハンドルを持たないためハンドル名から番号は得られない」） |  |  |
| 12-092 | 8「`classifyJoin`は表示倍率を」 | classifyJoin は表示倍率を見ない分類で、押せる・押せないは planJoin の結果で決まる（edit/PathJoiner.canJoin） | 消す:ソース | `js/shapes/PathJoinRules.js` `classifyJoin`（JSDoc「表示倍率は見ない。ボタンの押せる/押せないは…`planJoin`の結果で決まる（`PathJoiner.canJoin`）」） |  |  |
| 12-093 | 8「見ない分類のままだが」 | classifyJoin が表示倍率を見ない分類のままという過去の形との比較 | 消す:経緯 |  |  |  |
| 12-094 | 8「点3つの開いたパスで両端が許容距離以内だ」 | 点3つの開いたパスで両端が許容距離以内だと classifyJoin は close でも planJoin が null になる | 消す:ソース | `js/shapes/PathJoinRules.js` `buildClosedPath`（JSDoc「始点と終点の距離が`tolerance`以下なら最後の頂点を除く。残りが3つ未満ならnull」） |  |  |
| 12-095 | 8「Phase 09-03aの追加：公開の」 | segmentSpecsOf を足したPhaseの記述 | 消す:経緯 |  |  |  |
| 12-096 | 8「`segmentSpecsOf(data」 | segmentSpecsOf は toJSON() の値から区間の指定（SegmentSpec）の新しい配列を返す（直線は segmentKindsOf、それ以外は data.segments.slice()。曲がり方を持つ区間の引っ張る点ごと区間を運ぶ）。使う側は chainOf と PathSegmentKindRules | 消す:ソース | `js/shapes/PathJoinRules.js` `segmentSpecsOf`（JSDoc） |  |  |
| 12-097 | 8「の`typeOk`に`'curve'`を」 | classifyJoin の2本の分岐の typeOk に curve を足したPhaseの記述 | 消す:経緯 |  |  |  |
| 12-098 | 8「（Phase 09-03aの時点では1本」 | Phase 09-03a の時点の1本の分岐の記述とPhase 12-02で変わったこと | 消す:経緯 |  |  |  |
| 12-099 | 8「Phase 09-03bで`typeOk」 | typeOk をやめたPhaseの記述 | 消す:経緯 |  |  |  |
| 12-100 | 8「2本の受け付けを`isJoinableL」 | classifyJoin の2本の分岐の受け付けは isJoinableLine(a) && isJoinableLine(b) だけ | 消す:ソース | `js/shapes/PathJoinRules.js` `classifyJoin`（コード） |  |  |
| 12-101 | 8「結果は今の図形で同じ」 | 結果は今の図形で同じ、Phase 09-03b の時点では弧1本は閉じない、Phase 12-02 で変わったという記述 | 消す:経緯 |  |  |  |
| 12-102 | 8「曲線のパスも対象にし、結果は元の各区間の」 | classifyJoin・buildClosedPath・canCloseByMergingEnds・buildJoinedPath系・planDrawnLineJoin・planEndpointDragJoin は曲線のパスも対象にし、結果は元の各区間の種類を保つ | 消す:ソース | `js/shapes/PathJoinRules.js` `buildJoinedPath`（JSDoc「区間の種類・途中の角の点は元のまま保ち」。`buildClosedPath`・`buildJoinedPathAt`・`planDrawnLineJoin`・`planEndpointDragJoin` の JSDoc にも同じ記述） |  |  |
| 12-103 | 8「公開関数の引数の追加（Phase 09-」 | 公開関数の引数を足したPhaseの記述 | 消す:経緯 |  |  |  |
| 12-104 | 8「`buildClosedPath`・`b」 | buildClosedPath・buildJoinedPathAt の末尾に省ける gapSegmentKind（既定は直線） | 消す:ソース | `js/shapes/PathJoinRules.js` `buildClosedPath`（引数の並びと既定値：コード。@param `gapSegmentKind`）・`buildJoinedPathAt` |  |  |
| 12-105 | 8「`buildExtendedPath`の」 | buildExtendedPath の末尾に省ける segmentKind（既定は直線） | 消す:ソース | `js/shapes/PathJoinRules.js` `buildExtendedPath`（@param `segmentKind`「省くと直線」） |  |  |
| 12-106 | 8「`planDrawnLineJoin`の」 | planDrawnLineJoin の省ける第6引数 drawnKindSource（描いた区間の種類を読む作成途中の線。既定は drawn） | 消す:ソース | `js/shapes/PathJoinRules.js` `planDrawnLineJoin`（@param `drawnKindSource`「省くと`drawn`」） |  |  |
| 12-107 | 8「線を続けて引く作業の追加」 | 直線・曲線のツールで線を続けて引く作業の関数を足したPhaseの記述 | 消す:経緯 |  |  |  |
| 12-108 | 8「`addDrawnPoint`・`rem」 | 公開（export）は addDrawnPoint・removeLastDrawnPoint・buildFinishedDrawnLine・getLastDrawnPoint・isOnLastDrawnPoint・canCloseDrawnLine | 消す:ソース | `js/shapes/PathJoinRules.js`（export の並び：コード） |  |  |
| 12-109 | 8「作成途中の線＝頂点が」 | 作成途中の線は頂点が「打った点＋付いてくる線の先」の Line／開いた Path | 消す:ソース | `js/shapes/PathJoinRules.js` `addDrawnPoint`（JSDoc「作成途中の線の約束：…`toJSON().points`は打った点（先頭＝始点）＋付いてくる線の先（末尾）」） |  |  |
| 12-110 | 8「頂点2つ未満は約束外で`null`／`f」 | 作成途中の線の頂点が2つ未満は約束外で null／false | 消す:ソース | `js/shapes/PathJoinRules.js` `getLastDrawnPoint`（@returns「頂点が2つ未満ならnull」）・`isOnLastDrawnPoint`（@returns「頂点が2つ未満なら偽」） |  |  |
| 12-111 | 9「図形の`type`・公開プロパティ`id」 | PathJoinRules が図形から読むのは type・公開プロパティ id・toJSON() の図形データだけで、図形クラスの内部プロパティを読まない | 移す:先頭 | `js/shapes/PathJoinRules.js` |  |  |
| 12-112 | 9「importは`./Line.js`・`」 | PathJoinRules の import は Line.js と Path.js（Path・SEGMENT_KIND_LINE・SEGMENT_KIND_BEZIER・readCornerFlags）のみ | 消す:ソース | `js/shapes/PathJoinRules.js`（import 文：コード） |  |  |
| 12-113 | 9「共通モジュールはimportしない」 | PathJoinRules は共通モジュールを import しない | 消す:ソース | `js/shapes/PathJoinRules.js`（import 文：コード） |  |  |
| 12-114 | 9「結果は`Path`・`Line`のコンス」 | 結果は Path・Line のコンストラクタで作り、Path へは区間の指定（種類の文字列か曲がり方を持つ区間の値）の配列を渡す | 消す:ソース | `js/shapes/PathJoinRules.js` `segmentSpecsOf`（JSDoc「`Path`のコンストラクタの第6引数の要素＝`SegmentSpec`」）・`buildLineOrPath` |  |  |
| 12-115 | 9「`Line`のimportは`Shape」 | Line の import は ShapeGeometry・ShapeDataValidation だけで循環しない | 消す:ソース | `js/shapes/Line.js`（import 文：コード） |  |  |
| 12-116 | 10「**使う側**：`edit/PathJo」 | PathJoinRules を使う側は edit/PathJoiner・edit/EndpointSnapper・shapes/EndpointSnapRules・shapes/VertexSnapRules（lineEndpointOf だけ。弧の両端） | 消す:ソース | `js/edit/PathJoiner.js`（import 文：コード）・`js/edit/EndpointSnapper.js`（import 文：コード）・`js/shapes/EndpointSnapRules.js`（import 文：コード）・`js/shapes/VertexSnapRules.js`（import 文：コード）・`js/shapes/PathJoinRules.js` `lineEndpointOf`（JSDoc「使う側は…`EndpointSnapRules`（`findNearestEndpoint`）・`VertexSnapRules`（`snapVerticesOf`。弧の両端）」） |  |  |
| 12-117 | 10「Phase 12-03」 | VertexSnapRules が lineEndpointOf を使い始めたPhase | 消す:経緯 |  |  |  |
| 12-118 | 10「`core/`は使わない」 | core/ は PathJoinRules を使わない | 消す:ソース | `js/core/`（PathJoinRules を import するファイルが無い：コード） |  |  |
| 12-119 | 10「`InputTracker`は`Endp」 | InputTracker は EndpointSnapper を注入で呼ぶ | 消す:ソース | `js/edit/EndpointSnapper.js`（JSDoc「新しい照会…は`InputTracker`が呼ぶ」） |  |  |
| 12-120 | 10「`shapes/PathSplitRul」 | PathSplitRules は endpointVertexIndexOf を使い、開いた線の端の判定を写さない | 消す:ソース | `js/shapes/PathSplitRules.js`（import 文：コード。JSDoc「開いた線の端は`endpointVertexIndexOf`（図形の番号）で判定する」） |  |  |
| 12-121 | 10「（Phase 12-02。開いた線の」 | PathSplitRules が使い始めたPhaseと理由の記述 | 消す:経緯 |  |  |  |
| 12-122 | 10「`shapes/PathSegmentK」 | PathSegmentKindRules は segmentKindsOf・segmentSpecsOf を使う | 消す:ソース | `js/shapes/PathSegmentKindRules.js`（import 文：コード）・`js/shapes/PathJoinRules.js` `segmentKindsOf`（JSDoc「使う側は…`PathSegmentKindRules`」） |  |  |
| 12-123 | 10「（Phase 09-02b。`segme」 | 使い始めたPhaseの記述 | 消す:経緯 |  |  |  |
| 12-124 | 10「`shapes/PathVertexRu」 | PathVertexRules は segmentSpecsOf・chainSourceOf を使う | 消す:ソース | `js/shapes/PathVertexRules.js`（import 文：コード）・`js/shapes/PathJoinRules.js` `chainSourceOf`（JSDoc「`PathVertexRules`からも使う」） |  |  |
| 12-125 | 10「を使う（Phase 12-01）」 | 使い始めたPhaseの記述 | 消す:経緯 |  |  |  |
| 12-126 | 10「図形クラスは使わない」 | 図形クラスは PathJoinRules を使わない | 消す:ソース | `js/shapes/Line.js`（import 文に PathJoinRules が無い：コード。Rect・Curve・Ellipse・Path も同様） |  |  |
| 12-127 | 11「表示倍率・`ViewTransform`」 | PathJoinRules は ViewTransform・DOM・操作モードを知らず、id は不透明な値として読み写すだけ | 移す:先頭 | `js/shapes/PathJoinRules.js` |  |  |
| 12-128 | 11「許容距離はワールドの長さで引数に受け取る」 | 許容距離はワールドの長さで引数に受け取る | 消す:ソース | `js/shapes/PathJoinRules.js`（先頭の責務定義「ワールド座標の許容距離を引数で受け取る」） |  |  |
| 12-129 | 11「`try/catch`を持たない」 | PathJoinRules は try/catch を持たない | 消す:ソース | `js/shapes/PathJoinRules.js`（try/catch が無い：コード） |  |  |
| 12-130 | 11「結果は元の図形と配列・頂点を共有しない」 | 結合・閉じる・描き足しの結果は元の図形と配列・頂点を共有しない | 移す:先頭 | `js/shapes/PathJoinRules.js` |  |  |
| 12-131 | 12「結果の`fillColor`は基準の線A」 | 結果の fillColor は基準の線A（描き足し・閉じるは元の線）のもの | 消す:ソース | `js/shapes/PathJoinRules.js` `buildJoinedPath`（JSDoc「色・太さ・塗りはAのもの」）・`buildExtendedPath`（JSDoc「色・太さ・塗りは元の線のもの」） |  |  |
| 12-132 | 12「開いたパスを閉じると塗れる形になり」 | 開いたパスを閉じると塗れる形になり持っていた塗りが現れる | 消す:ソース | `js/shapes/PathJoinRules.js` `buildClosedPath`（JSDoc「開いたパスの塗りが閉じることで現れる」） |  |  |
| 12-133 | 12「直線の`fillColor`は描かれない」 | 直線の fillColor は描かれないが結果のパスに引き継がれる | 消す:ソース | `js/shapes/Line.js` `Line`（コンストラクタのJSDoc「直線は塗れない形のため描かれないが保持する」）・`js/shapes/PathJoinRules.js` `buildJoinedPath`（JSDoc「色・太さ・塗りはAのもの」） |  |  |
| 12-134 | 13「**区間の種類（Phase 09-01b」 | 区間の種類を扱う非公開関数を足したPhaseの見出し | 消す:経緯 |  |  |  |
| 12-135 | 13「非公開の`JOIN_GAP_SEGMEN」 | JOIN_GAP_SEGMENT_KIND は結合のボタン・J の間を埋める区間の種類（直線） | 消す:ソース | `js/shapes/PathJoinRules.js` `JOIN_GAP_SEGMENT_KIND`（JSDoc「結合（ボタン・`J`）で間を埋める区間の種類」・値 SEGMENT_KIND_LINE：コード） |  |  |
| 12-136 | 13「`segmentKindsOf`（」 | segmentKindsOf は「直線は直線の区間1つ」の唯一の定義箇所で、drawnSegmentKind はその最後の要素を返す | 消す:ソース | `js/shapes/PathJoinRules.js` `segmentKindsOf`（JSDoc「『`type`が`'line'`の図形は直線の区間1つ』という規則の唯一の定義箇所」）・`drawnSegmentKind`（JSDoc「`segmentKindsOf`の最後の要素」） |  |  |
| 12-137 | 13「**Phase 09-02bで`expo」 | segmentKindsOf を export にしたPhaseの記述 | 消す:経緯 |  |  |  |
| 12-138 | 13「直線とパス（開いた線・閉じたパス）の`t」 | segmentKindsOf には直線とパス（開いた線・閉じたパス）の toJSON() の値を渡す | 消す:ソース | `js/shapes/PathJoinRules.js` `segmentKindsOf`（@param `data`「直線かパス（開いた線・閉じたパス）の`toJSON()`の値」） |  |  |
| 12-139 | 13「使う側は`PathJoinRules`の」 | segmentKindsOf を使う側は PathJoinRules の中と PathSegmentKindRules | 消す:ソース | `js/shapes/PathJoinRules.js` `segmentKindsOf`（JSDoc「使う側は`PathJoinRules`の中（`segmentSpecsOf`・`drawnSegmentKind`）と`PathSegmentKindRules`（区間の切り替え）」） |  |  |
| 12-140 | 13「中身は変えていない。」 | segmentKindsOf の中身・ファイル先頭の責務定義は変えていない（過去の形との比較） | 消す:経緯 |  |  |  |
| 12-141 | 13「`chainOf`・`reverseCh」 | chainOf・reverseChain は頂点と区間の種類の並びの作成・逆順 | 消す:ソース | `js/shapes/PathJoinRules.js` `chainOf`・`reverseChain`（JSDoc） |  |  |
| 12-142 | 13「**今の曲線を区間として読む（Phase」 | 今の曲線を区間として読む仕組みを足したPhaseの見出し | 消す:経緯 |  |  |  |
| 12-143 | 13「Phase 12-01で`export`」 | chainSourceOf を export にしたPhaseの記述 | 消す:経緯 |  |  |  |
| 12-144 | 13「`PathVertexRules`が今の」 | PathVertexRules が今の曲線を区間として読むために chainSourceOf を使う | 消す:ソース | `js/shapes/PathJoinRules.js` `chainSourceOf`（JSDoc「`PathVertexRules`からも使う」） |  |  |
| 12-145 | 13「中身・2次→3次の式は変えていない」 | chainSourceOf の中身・2次→3次の式・ファイル先頭の責務定義は変えていない（過去の形との比較） | 消す:経緯 |  |  |  |
| 12-146 | 13「Phase 12-01の時点で、責務は」 | Phase 12-01 の時点で、責務は Phase 12-02 で変わったという記述 | 消す:経緯 |  |  |  |
| 12-147 | 13「が今の曲線の`toJSON()`の値を」 | chainSourceOf が今の曲線の toJSON() の値を「頂点2つ（始点・終点）と曲がり方を持つ区間1つ（SEGMENT_KIND_BEZIER）の開いたパス」の図形データに読み替える唯一の箇所 | 消す:ソース | `js/shapes/PathJoinRules.js` `chainSourceOf`（JSDoc「今の曲線・弧から区間への変換の唯一の箇所」「頂点2つ（始点・終点）と曲がり方を持つ区間1つの開いたパスの図形データに読み替えて返す」） |  |  |
| 12-148 | 13「2次→3次の式（`control1 = 」 | 2次→3次の式（control1 = s + (c - s) * 2 / 3、control2 = e + (c - e) * 2 / 3）の唯一の箇所は chainSourceOf（次数を上げただけで全 t で同じ形） | 消す:ソース | `js/shapes/PathJoinRules.js` `chainSourceOf`（JSDoc「2次から3次への変換の式はここ」「全`t`で同じ点を通る」） |  |  |
| 12-149 | 13「`chainOf`は先頭で`chainS」 | chainOf は先頭で chainSourceOf を通し、kinds を segmentSpecsOf で読む（SegmentChain.kinds は区間の指定の並び） | 消す:ソース | `js/shapes/PathJoinRules.js` `chainOf`（JSDoc「今の曲線・弧は`chainSourceOf`で…読む。区間は`segmentSpecsOf`で読む」）・`SegmentChain`（@property `kinds`） |  |  |
| 12-150 | 13「`reverseChain`は非公開の`」 | reverseChain は reverseSegmentSpec で曲がり方を持つ区間の control1・control2 を入れ替える（形は変わらない） | 消す:ソース | `js/shapes/PathJoinRules.js` `reverseSegmentSpec`（JSDoc「2つの引っ張る点を入れ替える」）・`reverseChain` |  |  |
| 12-151 | 13「端点をまとめるとき除いたBの端点」 | 端点をまとめるとき除いた B の端点の側の引っ張る点は動かさない（5px以内で離れていた場合だけ形がわずかに変わる） | 移す:JSDoc | `js/shapes/PathJoinRules.js` `assembleOpenPath` |  |  |
| 12-152 | 13「ほかのコードは変えていない」 | assembleOpenPath ほかのコードは変えていない（過去の形との比較） | 消す:経緯 |  |  |  |
| 12-153 | 13「今の曲線の変換は`chainOf`だけを」 | 今の曲線の変換は chainOf だけを通る | 消す:ソース | `js/shapes/PathJoinRules.js` `chainOf`（JSDoc「今の曲線・弧を区間として読むのはここを通る」） |  |  |
| 12-154 | 13「**弧を区間として読む（Phase 09」 | 弧を区間として読む仕組みを足したPhaseの見出し | 消す:経緯 |  |  |  |
| 12-155 | 13「先頭に弧（`type === 'arc'」 | chainSourceOf は先頭で弧（type が arc）を arcChainSourceOf の結果（頂点3つと曲がり方を持つ区間2つの開いたパス）に読み替える | 消す:ソース | `js/shapes/PathJoinRules.js` `chainSourceOf`（JSDoc「弧（`data.type`が`'arc'`）なら`arcChainSourceOf`の結果…を返す」） |  |  |
| 12-156 | 13「の分岐を足し、非公開の」 | 弧の分岐を足したPhaseの記述 | 消す:経緯 |  |  |  |
| 12-157 | 13「`arcChainSourceOf(da」 | arcChainSourceOf は弧の toJSON() の値を頂点3つ（始点 中心 − u・頂上 中心 + w・終点 中心 + u。今の約束の位置では左端・頂上・右端）と SEGMENT_KIND_BEZIER の区間2つの開いたパス（corners なし）に読み替える | 消す:ソース | `js/shapes/PathJoinRules.js` `arcChainSourceOf`（JSDoc「弧の`toJSON()`の値を開いたパスの図形データに読み替える」） |  |  |
| 12-158 | 13「**楕円の4分の1の近似の式の唯一の箇所」 | 楕円の4分の1の近似の式の唯一の箇所は arcChainSourceOf で、係数は QUARTER_ELLIPSE_BEZIER_K = 4 * (Math.SQRT2 - 1) / 3 の唯一の定義 | 消す:ソース | `js/shapes/PathJoinRules.js` `arcChainSourceOf`（JSDoc「楕円の4分の1の近似の式の唯一の箇所」）・`QUARTER_ELLIPSE_BEZIER_K`（JSDoc「唯一の定義箇所」・値：コード） | PROJECT_ARCHITECTURE.md:411 |  |
| 12-159 | 13「区間0＝`control1 = 始点」 | u = points[1] − points[0]・w = points[2] − points[0] とし、区間0 の control1 = 始点 + k·w・control2 = 頂上 − k·u、区間1 の control1 = 頂上 + k·u・control2 = 終点 + k·w | 消す:ソース | `js/shapes/PathJoinRules.js` `arcChainSourceOf`（コード：`control1`・`control2` の計算。JSDoc「`u = right - 中心`・`w = top - 中心`」） |  |  |
| 12-160 | 13「点を先に求めてから`k`倍のずれを足す計」 | 点を先に求めてから k 倍のずれを足す計算の順 | 消す:ソース | `js/shapes/PathJoinRules.js` `arcChainSourceOf`（JSDoc「点を先に求めてから`k`倍のずれを足す計算の順」） |  |  |
| 12-161 | 13「今の約束の位置では今までと同じ値」 | 今の約束の位置では今までと同じ値（過去の形との比較） | 消す:経緯 |  |  |  |
| 12-162 | 13「Phase 10-02で絶対値の半径」 | 絶対値の半径で読む形をやめ u・w で読む形に広げたPhaseの記述 | 消す:経緯 |  |  |  |
| 12-163 | 13「読むのは弧の`points[0]`（中心」 | arcChainSourceOf が読むのは弧の points[0]（中心）・[1]・[2] だけで、[3]・[4]・Ellipse の内部は読まない | 消す:ソース | `js/shapes/PathJoinRules.js` `arcChainSourceOf`（JSDoc「弧の`points`の約束だけから読む…`points[3]`・`[4]`…は読まない」） |  |  |
| 12-164 | 13「`Ellipse`の描画と同じ`u`・`」 | Ellipse の描画と同じ u・w の読み方で、回した・上下左右に裏返した・縦横別に伸ばした弧も点のとおりに読み、左右に裏返した弧は始点が右側になる | 消す:ソース | `js/shapes/PathJoinRules.js` `arcChainSourceOf`（JSDoc「`Ellipse`の読み方と同じ」「回した・裏返した・縦横別に伸ばした弧でも点のとおりに読む」「左右に裏返した弧（`u`が左向き）は始点が右側になる」） |  |  |
| 12-165 | 13「両端と頂上は弧の上にちょうど乗り接線も同」 | 両端と頂上は弧の上にちょうど乗り接線も同じで、ずれは最大で半径の約0.027% | 消す:ソース | `js/shapes/PathJoinRules.js` `QUARTER_ELLIPSE_BEZIER_K`（JSDoc「両端の点と中点…が楕円の上にちょうど乗り、両端の接線の向きが楕円と同じ」「外側へ最大で半径の約0.027%」） |  |  |
| 12-166 | 13「半径0の弧も同じ式で縮んだ形になる」 | 半径0の弧も同じ式で縮んだ形になる | 消す:ソース | `js/shapes/PathJoinRules.js` `arcChainSourceOf`（JSDoc「半径が0の弧…も同じ式で、縮んだ形になる」） |  |  |
| 12-167 | 13「のAの端点は`lineEndpointO」 | buildJoinedPath・buildJoinedPathAt・buildExtendedPath の A の端点は lineEndpointOf で読む（B は chainOf の並び） | 消す:ソース | `js/shapes/PathJoinRules.js` `buildJoinedPath`（JSDoc「端点は`lineEndpointOf`（Bは`chainOf`の並び）で読む」） |  |  |
| 12-168 | 13「`A`の頂点の変数は消えた」 | A の頂点の変数を消したという記述 | 消す:経緯 |  |  |  |
| 12-169 | 13「`buildClosedPath`・`c」 | buildClosedPath・canCloseByMergingEnds は変えていない、Phase 09-03b の時点の記述（弧1本は type !== 'path' で null／偽だった）、Phase 12-02 で isJoinableLine に変わり弧1本も閉じる | 消す:経緯 |  |  |  |
| 12-170 | 13「作成途中の線の関数（`addDrawnP」 | 作成途中の線の関数（addDrawnPoint 等）と planDrawnLineJoin の drawn.toJSON().points は作成途中の線の約束の読み方（先頭＝打った始点・末尾＝付いてくる線の先）で読む | 消す:ソース | `js/shapes/PathJoinRules.js` `addDrawnPoint`（JSDoc「作成途中の線の約束：…`toJSON().points`は打った点（先頭＝始点）＋付いてくる線の先（末尾）」）・`planDrawnLineJoin`（@param `drawn`「先頭＝描き始めの点、末尾＝描き終えの点」） |  |  |
| 12-171 | 13「結合できる線の端点の読み方ではないため」 | 作成途中の線の読み方は結合できる線の端点の読み方ではないため lineEndpointOf を使わない | 移す:JSDoc | `js/shapes/PathJoinRules.js` `planDrawnLineJoin` |  |  |
| 12-172 | 13「`classifyJoin`が`'clo」 | classifyJoin が close を返すのは結合できる線1本で頂点3つ以上（開いたパス・弧）のときだけ | 消す:ソース | `js/shapes/PathJoinRules.js` `classifyJoin`（@returns「結合できる線1本のうち、線として読んだ頂点が3つ以上のもの…を閉じる」） |  |  |
| 12-173 | 13「今の曲線1本は閉じない」 | 今の曲線1本は閉じない（頂点2つ） | 消す:ソース | `js/shapes/PathJoinRules.js` `classifyJoin`（@returns「直線・今の曲線・頂点2つのパスは頂点が2つでnull」） |  |  |
| 12-174 | 13「時点の記述で、Phase 12-02から」 | Phase 09-03b の時点の記述で、Phase 12-02 から弧1本も閉じるという記述 | 消す:経緯 |  |  |  |
| 12-175 | 13「今の曲線1本と直線1本・今の曲線2本の」 | 今の曲線1本と直線1本・今の曲線2本の元の2本を選ぶと join で結合は成功する（buildJoinedPath がまとめるのはいちばん近い端点の組1つだけで、その組が tolerance 以内なら頂点3つ、離れていれば間に直線の区間を入れて頂点4つ） | 消す:ソース | `js/shapes/PathJoinRules.js` `buildJoinedPath`（JSDoc「いちばん近い組から選ぶ」「選んだ組の距離が`tolerance`以下なら、Bの側のつなぐ端点を除く」）・`classifyJoin`（@returns「結合できる線2本（今の曲線・弧を含む）」） |  |  |
| 12-176 | 13「両端の端点の組がどちらも重なる」 | 両端の端点の組がどちらも重なる（半月形・レンズ形の）2本では、頂点3つで始点と終点が重なる開いたパスになる（もう一方の組はまとめない） | 消す:ソース | `js/shapes/PathJoinRules.js` `buildJoinedPath`（JSDoc「いちばん近い組から選ぶ」。選んだ1組だけを除く：コード） |  |  |
| 12-177 | 13「何も起きないのは、そうしてできた」 | 始点と終点が重なる頂点3つの開いたパスを閉じようとすると何も起きない（まとめると頂点2つで planJoin が null を返し、canJoin は偽でボタンは押せない見た目。直線2本の同じ形と同じ） | 消す:ソース | `js/shapes/PathJoinRules.js` `buildClosedPath`（JSDoc「残りが3つ未満ならnull」）・`js/edit/PathJoiner.js` `canJoin`（JSDoc「押せる見た目（`canJoin()`が真）なら必ず`join()`が計画を作って結合し、計画を作れないなら押せない」） |  |  |
| 12-178 | 13「Phase 12-02から`canJoi」 | canJoin が偽になったPhaseの記述 | 消す:経緯 |  |  |  |
| 12-179 | 13「それまでは押せる見た目で」 | それまでは押せる見た目で何も起きなかったという記述 | 消す:経緯 |  |  |  |
| 12-180 | 13「`assembleOpenPath`が開」 | assembleOpenPath は開いたパスへつなぐときに頂点と区間の種類を一緒に並べる唯一の箇所で、buildJoinedPath系・buildExtendedPath が共有する（buildClosedPath は使わない） | 消す:ソース | `js/shapes/PathJoinRules.js` `assembleOpenPath`（JSDoc「頂点・区間の種類・角の点の並べ方の規則はここだけに置く」「`buildJoinedPath`・`buildJoinedPathAt`・`buildExtendedPath`が共有する」。`buildClosedPath` が呼ばない：コード） |  |  |
| 12-181 | 13「`planEndpointDragJoi」 | planEndpointDragJoin は端点が重なるため間を埋める区間ができず、形式上 JOIN_GAP_SEGMENT_KIND を渡す | 消す:ソース | `js/shapes/PathJoinRules.js` `planEndpointDragJoin`（JSDoc「間を埋める区間はできない（形式上、既定の種類`JOIN_GAP_SEGMENT_KIND`を渡す）」） |  |  |
| 12-182 | 14「**角の点（Phase 09-02a）*」 | 角の点を足したPhaseの見出し | 消す:経緯 |  |  |  |
| 12-183 | 14「`SegmentChain`は`corn」 | SegmentChain は corners（頂点ごとの角の点か。points と同じ要素数）も持つ | 消す:ソース | `js/shapes/PathJoinRules.js` `SegmentChain`（@property `corners`） |  |  |
| 12-184 | 14「`chainOf`が`readCorne」 | chainOf は readCornerFlags の新しい配列の開いた線の端の点（先頭・末尾）を常に偽にする（つながってできた点はなめらかな点の唯一の箇所。端の点は結果でも端の点のままか、つながってできた点になるかのどちらか） | 消す:ソース | `js/shapes/PathJoinRules.js` `chainOf`（JSDoc「開いた線の端の点（先頭・末尾）は常に偽にする（『つながってできた点はなめらかな点』の唯一の箇所…）」） |  |  |
| 12-185 | 14「`reverseChain`は`corn」 | reverseChain は corners も逆順にする | 消す:ソース | `js/shapes/PathJoinRules.js` `reverseChain`（JSDoc「区間・角の点の並びも逆順にする」） |  |  |
| 12-186 | 14「`assembleOpenPath`は頂」 | assembleOpenPath は頂点・区間の種類と一緒に corners を並べる | 消す:ソース | `js/shapes/PathJoinRules.js` `assembleOpenPath`（JSDoc「頂点・区間の種類・角の点の並べ方の規則はここだけに置く」） |  |  |
| 12-187 | 14「`buildExtendedPath`は」 | buildExtendedPath は足す点を corners: [false] にする | 消す:ソース | `js/shapes/PathJoinRules.js` `buildExtendedPath`（JSDoc「足した点・元の端の点はなめらかな点」） |  |  |
| 12-188 | 14「`buildClosedPath`は`c」 | buildClosedPath は chainOf から points・kinds・corners の写しを取り、始点と終点が重なるときは points と corners の末尾を一緒に除く | 消す:ソース | `js/shapes/PathJoinRules.js` `buildClosedPath`（JSDoc「始点と終点の距離が`tolerance`以下なら最後の頂点を除く」「途中の角の点は元のまま保つ」。写しを取る・末尾を除く：コード） |  |  |
| 12-189 | 14「計画の関数・作成途中の線の組み立てのコー」 | 計画の関数・作成途中の線の組み立てのコードは変えていない（過去の形との比較） | 消す:経緯 |  |  |  |
| 12-190 | 14「角の点が無い入力の結果の`toJSON(」 | 角の点が無い入力の結果の toJSON() は今までと同じ（過去の形との比較） | 消す:経緯 |  |  |  |
| 12-191 | 15「`JOIN_TOLERANCE_SCRE」 | JOIN_TOLERANCE_SCREEN_PX と InputTracker の hitTolerance は同じ5pxだが別の定義（どちらを変えても他方は変わらない） | 移す:JSDoc | `js/shapes/PathJoinRules.js` `JOIN_TOLERANCE_SCREEN_PX` | PROJECT_ARCHITECTURE.md:726 |  |
| 12-192 | 15「頂点の並べ方・まとめ方は非公開の組み立て」 | 頂点の並べ方・まとめ方は非公開の組み立て関数が共有しているため、規則を変えると buildJoinedPath・buildJoinedPathAt・buildExtendedPath が同時に変わる | 消す:ソース | `js/shapes/PathJoinRules.js` `assembleOpenPath`（JSDoc「`buildJoinedPath`・`buildJoinedPathAt`・`buildExtendedPath`が共有する」） |  |  |
| 12-193 | 15「`test/shapes/PathJoi」 | 組み立ての規則を変えるときは test/shapes/PathJoinRules.test.js の全ケースで確かめる | 移す:JSDoc | `js/shapes/PathJoinRules.js` `assembleOpenPath` |  |  |
| 12-194 | 15「`planDrawnLineJoin`の」 | planDrawnLineJoin の startSnap/endSnap は null で渡す前提（undefined は未対応）、planEndpointDragJoin の snap だけ undefined も null として扱う | 移す:JSDoc | `js/shapes/PathJoinRules.js` `planDrawnLineJoin`（`startSnap`・`endSnap` の undefined の扱い）・`planEndpointDragJoin`（`snap` の undefined の扱い） |  |  |
| 12-195 | 15「同じ線を閉じる計画は`planDrawn」 | 同じ線を閉じる計画は planDrawnLineJoin と planEndpointDragJoin が非公開の planCloseOf で共有する | 消す:ソース | `js/shapes/PathJoinRules.js` `planCloseOf`（両関数が呼ぶ：コード。JSDoc「同じ線を閉じる計画を作る」） |  |  |
| 12-196 | 15「**直線とパスの作り分け（点2つの開いた」 | 直線とパスの作り分け（点2つの開いた線は Line、それ以外は Path）は非公開の buildLineOrPath の唯一の箇所 | 消す:ソース | `js/shapes/PathJoinRules.js` `buildLineOrPath`（JSDoc「直線とパスの作り分けの唯一の箇所」） | PROJECT_ARCHITECTURE.md:406・10_ShapeFactory.md:6 |  |
| 12-197 | 15「（`ShapeFactory`へは置かな」 | 直線とパスの作り分けを ShapeFactory へは置かない（置かない理由は3章22.） | 移す:JSDoc | `js/shapes/PathJoinRules.js` `buildLineOrPath` | PROJECT_ARCHITECTURE.md:406・10_ShapeFactory.md:6 |  |
| 12-198 | 15「`buildLineOrPath`は第4」 | buildLineOrPath は第4引数で足す区間の種類を受ける（曲線のツールの線は smooth の区間を持つ Path、点2つで終えたときは曲線のツールでも Line） | 消す:ソース | `js/shapes/PathJoinRules.js` `buildLineOrPath`（@param `segmentKind`・JSDoc「`closed`が偽で頂点が`LINE_POINT_COUNT`個なら`Line`（区間の種類によらない）」） |  |  |
| 12-199 | 15「作成途中の線の組み立ては非公開の`bui」 | 作成途中の線の組み立ては非公開の buildDrawnDraft（点を打つ・最後の点を消す） | 消す:ソース | `js/shapes/PathJoinRules.js` `buildDrawnDraft`（JSDoc「作成途中の線を組み立てる」） |  |  |
| 12-200 | 15「`buildFinishedDrawnL」 | buildFinishedDrawnLine は drawnSegmentKind で作成途中の線の区間の種類を読み取って buildLineOrPath へ渡す（足す区間の種類は作成途中の線が持つ） | 消す:ソース | `js/shapes/PathJoinRules.js` `drawnSegmentKind`（JSDoc「作成途中の線の区間はすべて同じ種類」）・`buildFinishedDrawnLine`（コード） |  |  |
| 12-201 | 15「`InputTracker`・`Endp」 | InputTracker・EndpointSnapper へツールの種別を渡さない（足す区間の種類は作成途中の線が持つ） | 移す:JSDoc | `js/shapes/PathJoinRules.js` `drawnSegmentKind` |  |  |
| 12-202 | 15「非公開の`extendWithPoint」 | extendWithPoints は buildExtendedPath を点ごとに繰り返し（端点と重なる点は足さない）、planCloseWithPoints・planJoinWithPoints は途中の点があるときの閉じる・つながるの計画 | 消す:ソース | `js/shapes/PathJoinRules.js` `extendWithPoints`（JSDoc「`buildExtendedPath`がnullを返した点…は足さずに次の点へ進む」）・`planCloseWithPoints`・`planJoinWithPoints` |  |  |
| 12-203 | 15「の頂点が3つ以上（途中の点がある）へ拡張」 | planDrawnLineJoin を drawn の頂点が3つ以上（途中の点がある）へ拡張したPhaseの記述 | 消す:経緯 |  |  |  |
| 12-204 | 15「描き始めだけが端点＝描き始め側へ描き足し」 | planDrawnLineJoin は描き始めだけが端点＝描き始め側へ描き足し、描き終えだけ＝描き終え側へ描き足し、同じ線の両端＝閉じる、別の線の両端＝つながる | 消す:ソース | `js/shapes/PathJoinRules.js` `planDrawnLineJoin`（JSDoc「始点側のみ吸い付き→…描き足す／終点側のみ→…／同じ線の別の端点→…閉じる／…別の線の端点→…結合」） |  |  |
| 12-205 | 15「途中の点が無い（頂点2つ）場合は従来の」 | 途中の点が無い（頂点2つ）場合は planCloseOf・planJoinAt・単点の描き足しを同じ入力のまま呼ぶ | 消す:ソース | `js/shapes/PathJoinRules.js` `planDrawnLineJoin`（`interior.length === 0` の分岐：コード） |  |  |
| 12-206 | 15「結果は従来と同じ」 | 結果は従来と同じ（過去の形との比較） | 消す:経緯 |  |  |  |
| 12-207 | 15「作成途中の線の組み立てはいずれも引数を書」 | 作成途中の線の組み立てはいずれも引数を書き換えず、結果は引数と頂点を共有しない | 消す:ソース | `js/shapes/PathJoinRules.js` `addDrawnPoint`（JSDoc「`drawn`を書き換えず、結果は`drawn`と配列・頂点を共有しない」。`removeLastDrawnPoint`・`buildFinishedDrawnLine` も同じ） |  |  |
| 12-208 | 16「EndpointSnapRules.js」 | EndpointSnapRules の責務（端点への吸い付き＝結合する吸い付き。吸い付く先の点の走査と距離の測り方を吸い付くだけの規則 VertexSnapRules と共有） | 消す:ソース | `js/shapes/EndpointSnapRules.js`（先頭の責務定義） |  |  |
| 12-209 | 16「Phase 12-03から、」 | 吸い付く先の点の走査と距離の測り方を VertexSnapRules と共有し始めたPhase | 消す:経緯 |  |  |  |
| 12-210 | 16「と同じ第3の種類で、状態を持たない」 | EndpointSnapRules は PathJoinRules と同じ第3の種類のファイル | 保留 | 理由：ファイルの種類（図形クラス／共通モジュール／図形をまたぐ規則）の分類で、1章（フォルダ単位の責務）に残すか、各ファイルの先頭へ移すか決められない | PROJECT_ARCHITECTURE.md:379 |  |
| 12-211 | 16「状態を持たない`export`した関数と」 | EndpointSnapRules は状態を持たない export した関数と定数のみ | 消す:ソース | `js/shapes/EndpointSnapRules.js`（先頭の責務定義「状態を持たない関数と定数として提供する」） |  |  |
| 12-212 | 16「規則の詳細の正本はJSDoc」 | 流れは3章、規則の詳細の正本は JSDoc（資料の読み方） | 残す:3章 |  | PROJECT_ARCHITECTURE.md:9 |  |
| 12-213 | 17「`SNAP_TOLERANCE_SCRE」 | 公開（export）は SNAP_TOLERANCE_SCREEN_PX・isSnapDrawShapeType・resolveEndpointHandle・findSnapTarget と typedef SnapTarget | 消す:ソース | `js/shapes/EndpointSnapRules.js`（export の並びと typedef `SnapTarget`：コード・JSDoc） |  |  |
| 12-214 | 17「（`'line'`・`'curve'`で」 | isSnapDrawShapeType は line・curve で真で、吸い付く種別の唯一の定義箇所 | 消す:ソース | `js/shapes/EndpointSnapRules.js` `isSnapDrawShapeType`（JSDoc「『直線・曲線のツールで描くときだけ吸い付く』の規則の唯一の定義箇所」・@returns「`'line'`・`'curve'`のときだけ真」） |  |  |
| 12-215 | 17「線を続けて引く作業の追加」 | 直線・曲線のツールで線を続けて引く作業の関数を足したPhaseの記述 | 消す:経緯 |  |  |  |
| 12-216 | 17「`DRAWN_START_SNAP_KI」 | 公開（export）は DRAWN_START_SNAP_KIND（drawnStart）・isDrawnStartSnap・findDrawnLineSnapTarget と typedef DrawnStartSnap | 消す:ソース | `js/shapes/EndpointSnapRules.js`（export の並びと typedef `DrawnStartSnap`：コード・JSDoc） |  |  |
| 12-217 | 17「（始点への吸い付きの結果は`kind`で」 | 始点への吸い付きの結果は kind で端点への吸い付きと区別する | 消す:ソース | `js/shapes/EndpointSnapRules.js` `DrawnStartSnap`（JSDoc「`SnapTarget`とは`kind`の有無で区別する」） |  |  |
| 12-218 | 17「`findDrawnLineSnapTa」 | findDrawnLineSnapTarget は描き始めの端点を候補から除き、描き始めが端点でなく打った点が3つ以上のとき自分の始点も候補にし、同距離なら端点を優先する | 消す:ソース | `js/shapes/EndpointSnapRules.js` `findDrawnLineSnapTarget`（JSDoc「`startSnap`が`null`でなければ、その図形のその端点だけを対象にしない」「始点：…同距離なら端点が残る」） |  |  |
| 12-219 | 17「作成途中の線は直線・曲線のツールとも結合」 | 作成途中の線は直線・曲線のツールとも結合できる線のため、既存の線の端点を走査する | 消す:ソース | `js/shapes/EndpointSnapRules.js` `findDrawnLineSnapTarget`（JSDoc「作成途中の線は…常に結合できる線…のため、直線・曲線のツールのどちらでも既存の端点を候補にする」） |  |  |
| 12-220 | 17「（Phase 09-01b。始点の候補の」 | 既存の線の端点を走査するようにしたPhaseと、始点の候補の条件・同距離の優先は不変という記述 | 消す:経緯 |  |  |  |
| 12-221 | 17「`findSnapTarget`・`re」 | findSnapTarget・resolveEndpointHandle の対象は結合できる線（直線・開いたパス・今の曲線の始点・終点・弧の左端・右端。今の曲線の制御点・弧の中心・頂上は対象でなく、弧のハンドルはどれも resolveEndpointHandle の対象にならず null） | 消す:ソース | `js/shapes/EndpointSnapRules.js` `findSnapTarget`（JSDoc「対象は`shapes`のうち結合できる線…の始点・終点だけ」）・`resolveEndpointHandle`（JSDoc「弧…端点として解決しない＝null」） |  |  |
| 12-222 | 17「＝Phase 09-03a」 | 今の曲線の始点・終点を対象に含めたPhaseの記述 | 消す:経緯 |  |  |  |
| 12-223 | 17「＝Phase 09-03b（中心・頂上に」 | 弧の左端・右端に吸い付くようにしたPhaseの記述 | 消す:経緯 |  |  |  |
| 12-224 | 17「走査は`findSnapTarget`と」 | 走査は findSnapTarget と findDrawnLineSnapTarget が非公開の findNearestEndpoint で共有する | 消す:ソース | `js/shapes/EndpointSnapRules.js` `findNearestEndpoint`（JSDoc「`findSnapTarget`と`findDrawnLineSnapTarget`が共有する（候補の選び方の唯一の箇所）」） |  |  |
| 12-225 | 17「（`findSnapTarget`の名前」 | findSnapTarget の名前・引数・結果は不変（過去の形との比較） | 消す:経緯 |  |  |  |
| 12-226 | 17「Phase 12-03で公開に足した2つ」 | snapDistance・findNearestSnapPoint を公開に足したPhaseの記述 | 消す:経緯 |  |  |  |
| 12-227 | 17「`snapDistance(a, b)`」 | snapDistance は吸い付きの距離の測り方（Math.hypot(a.x - b.x, a.y - b.y)）の唯一の箇所で、findNearestSnapPoint・findDrawnLineSnapTarget の始点の判定・VertexSnapRules が使う | 消す:ソース | `js/shapes/EndpointSnapRules.js` `snapDistance`（JSDoc「吸い付きの距離の測り方（2点間の距離）の唯一の箇所。使う側はこのファイルの走査と`VertexSnapRules`」・式：コード） | PROJECT_ARCHITECTURE.md:97・707・731 |  |
| 12-228 | 17「`findNearestSnapPoin」 | findNearestSnapPoint は吸い付く先の点の走査の唯一の箇所（shapes を末尾（前面）から先頭へ、各図形は pointsOf が返す点の順に調べ、tolerance 以下で最小より厳密に小さいときだけ更新する。戻り値は { shape, candidate, distance }） | 消す:ソース | `js/shapes/EndpointSnapRules.js` `findNearestSnapPoint`（JSDoc） |  |  |
| 12-229 | 17「非公開の`findNearestEndp」 | findNearestEndpoint は結合できる線の端点（start → end の順）を返す pointsOf で findNearestSnapPoint を呼ぶ | 消す:ソース | `js/shapes/EndpointSnapRules.js` `findNearestEndpoint`（JSDoc「走査は`findNearestSnapPoint`に任せる…始点→終点の順」） |  |  |
| 12-230 | 17「を呼ぶ形に書き換えた（名前・引数・戻り値」 | findNearestEndpoint を findNearestSnapPoint を呼ぶ形に書き換えたPhaseの記述（名前・引数・戻り値・走査の順・同距離の扱いは不変） | 消す:経緯 |  |  |  |
| 12-231 | 17「吸い付くだけの結果の種類・頂点の読み方は」 | EndpointSnapRules は吸い付くだけの結果の種類・頂点の読み方を持たない（VertexSnapRules が持つ） | 消す:ソース | `js/shapes/VertexSnapRules.js` `VERTEX_SNAP_KIND`（JSDoc「吸い付くだけの結果の種類の値。唯一の定義箇所」）・`snapVerticesOf`（JSDoc「吸い付く先の頂点を図形から読む唯一の箇所」） |  |  |
| 12-232 | 18「図形の`type`（`isJoinabl」 | EndpointSnapRules が図形から読むのは type（isJoinableLine 経由）・id・toJSON()・getVertexIndexForHandle | 消す:ソース | `js/shapes/EndpointSnapRules.js` `resolveEndpointHandle`（@param `shape`「`type`・`toJSON()`・`getVertexIndexForHandle`を持つ」）・`SnapTarget`（@property `shapeId`「図形のid」） |  |  |
| 12-233 | 18「importは`./PathJoinRu」 | EndpointSnapRules の import は PathJoinRules.js のみ（isJoinableLine・canCloseByMergingEnds・canCloseDrawnLine・lineEndpointOf・endpointVertexIndexOf） | 消す:ソース | `js/shapes/EndpointSnapRules.js`（import 文：コード） |  |  |
| 12-234 | 18「後ろの2つはPhase 09-03bで足」 | lineEndpointOf・endpointVertexIndexOf を import に足したPhaseの記述 | 消す:経緯 |  |  |  |
| 12-235 | 18「`resolveEndpointHand」 | resolveEndpointHandle は頂点の番号の読み方を endpointVertexIndexOf に任せ（弧は null のため弧のハンドルはどれも端点として解決しない）、findNearestEndpoint は端点を lineEndpointOf で読む | 消す:ソース | `js/shapes/EndpointSnapRules.js` `resolveEndpointHandle`（JSDoc「端点の頂点の番号は`endpointVertexIndexOf`に任せる」）・`findNearestEndpoint`（JSDoc「端点は`lineEndpointOf`で読む」） |  |  |
| 12-236 | 19「**使う側**：`edit/Endpoi」 | EndpointSnapRules を使う側は edit/EndpointSnapper と、snapDistance・findNearestSnapPoint を使う shapes/VertexSnapRules | 消す:ソース | `js/edit/EndpointSnapper.js`（import 文：コード）・`js/shapes/VertexSnapRules.js`（import 文：コード）・`js/shapes/EndpointSnapRules.js` `snapDistance`（JSDoc「使う側はこのファイルの走査と`VertexSnapRules`」） |  |  |
| 12-237 | 19「（Phase 12-03）」 | VertexSnapRules が使い始めたPhase | 消す:経緯 |  |  |  |
| 12-238 | 20「表示倍率・`ViewTransform`」 | EndpointSnapRules は ViewTransform・履歴・DOM・操作モード・id の形式を知らない（表示倍率・モデルを知らないことは先頭に既出） | 移す:先頭 | `js/shapes/EndpointSnapRules.js` |  |  |
| 12-239 | 20「吸い付くだけ（`VertexSnap`）」 | EndpointSnapRules は吸い付くだけの種類・頂点の読み方を知らない | 消す:ソース | `js/shapes/VertexSnapRules.js` `VertexSnap`（JSDoc「吸い付くだけの結果」）・`snapVerticesOf` |  |  |
| 12-240 | 20「許容距離はワールドの長さで引数に受け取る」 | 許容距離はワールドの長さで引数に受け取る | 消す:ソース | `js/shapes/EndpointSnapRules.js` `findSnapTarget`（@param `tolerance`「ワールド座標の許容距離（長さ。表示倍率の換算は呼び出し側）」） |  |  |
| 12-241 | 20「`try/catch`を持たない」 | EndpointSnapRules は try/catch を持たない | 消す:ソース | `js/shapes/EndpointSnapRules.js`（try/catch が無い：コード） |  |  |
| 12-242 | 21「`resolveEndpointHand」 | resolveEndpointHandle は「頂点の番号 i＝図形データの points[i]」に依る。結合できる線の種類を足すとき、Line・Path の頂点の番号の約束を変えるときは見直す | 移す:JSDoc | `js/shapes/EndpointSnapRules.js` `resolveEndpointHandle` |  |  |
| 12-243 | 21「（今の曲線も`points[0]`＝始点」 | 今の曲線も points[0]＝始点・points[length − 1]＝終点で成り立つ | 消す:ソース | `js/shapes/PathJoinRules.js` `endpointVertexIndexOf`（JSDoc「今の曲線は0／2（制御点の番号1は端点でない）」） |  |  |
| 12-244 | 21「Phase 09-03a。番号の読み方は」 | 今の曲線に端点の番号の約束が成り立つPhaseの記述 | 消す:経緯 |  |  |  |
| 12-245 | 21「番号の読み方は`PathJoinRule」 | 番号の読み方は PathJoinRules.endpointVertexIndexOf の1か所で、弧は null | 消す:ソース | `js/shapes/PathJoinRules.js` `endpointVertexIndexOf`（JSDoc「頂点の番号の読み方の唯一の箇所」「弧は`null`」） |  |  |
| 12-246 | 21「Phase 09-03b）」 | 弧の端点の番号を null にしたPhaseの記述 | 消す:経緯 |  |  |  |
| 12-247 | 21「弧の端点（左端・右端）は`points`」 | 弧の端点（左端・右端）は points の位置ではなく中心と半径から求めた点で、弧の points[3]・[4] の位置には吸い付かない | 消す:ソース | `js/shapes/PathJoinRules.js` `lineEndpointOf`（JSDoc「弧は始点`P(π)`・終点`P(2π)`…（弧の`points`の先頭の中心・末尾の終了角の制御点ではない）」） |  |  |
| 12-248 | 21「`SNAP_TOLERANCE_SCRE」 | SNAP_TOLERANCE_SCREEN_PX（8）は JOIN_TOLERANCE_SCREEN_PX（5）とも InputTracker の hitTolerance とも別の定義 | 移す:JSDoc | `js/shapes/EndpointSnapRules.js` `SNAP_TOLERANCE_SCREEN_PX` | PROJECT_ARCHITECTURE.md:726・731・14_edit.md:54 |  |
| 12-249 | 22「VertexSnapRules.js**」 | VertexSnapRules の責務（吸い付くだけ＝ほかの図形の頂点への吸い付き。結合しない。吸い付く先の頂点の読み方・いちばん近い頂点・描くツールごとに働く点・結合する吸い付きとの選び方） | 消す:ソース | `js/shapes/VertexSnapRules.js`（先頭の責務定義） |  |  |
| 12-250 | 22「Phase 12-03）」 | VertexSnapRules を足したPhase | 消す:経緯 |  |  |  |
| 12-251 | 22「と同じ第3の種類で、状態を持たない」 | VertexSnapRules は PathJoinRules・EndpointSnapRules と同じ第3の種類のファイル | 保留 | 理由：ファイルの種類（図形クラス／共通モジュール／図形をまたぐ規則）の分類で、1章（フォルダ単位の責務）に残すか、各ファイルの先頭へ移すか決められない | PROJECT_ARCHITECTURE.md:379 |  |
| 12-252 | 22「状態を持たない`export`した関数と」 | VertexSnapRules は状態を持たない export した関数と定数のみ | 消す:ソース | `js/shapes/VertexSnapRules.js`（先頭の責務定義「状態を持たない関数と定数として提供する」） |  |  |
| 12-253 | 22「規則の詳細の正本はJSDoc」 | 流れは3章、規則の詳細の正本は JSDoc（資料の読み方） | 残す:3章 |  | PROJECT_ARCHITECTURE.md:9 |  |
| 12-254 | 23「`VERTEX_SNAP_KIND`（`」 | VERTEX_SNAP_KIND（vertex）は吸い付くだけの結果の種類の値の唯一の定義箇所 | 消す:ソース | `js/shapes/VertexSnapRules.js` `VERTEX_SNAP_KIND`（JSDoc「吸い付くだけの結果の種類の値。唯一の定義箇所」） |  |  |
| 12-255 | 23「typedef`VertexSnap`（」 | typedef VertexSnap は { kind: 'vertex', x, y } で、shapeId・end を持たず EndpointRef を満たさない＝結合の計画へ渡せない | 消す:ソース | `js/shapes/VertexSnapRules.js` `VertexSnap`（JSDoc「`shapeId`・`end`を持たないため…`EndpointRef`を満たさない」「結合として渡してはならない」） |  |  |
| 12-256 | 23「`isVertexSnap(snap)`」 | isVertexSnap は吸い付くだけかの判定の唯一の箇所（null・undefined は偽、SnapTarget・DrawnStartSnap も偽） | 消す:ソース | `js/shapes/VertexSnapRules.js` `isVertexSnap`（JSDoc「判定の唯一の箇所」・@returns） |  |  |
| 12-257 | 23「`snapVerticesOf(shap」 | snapVerticesOf は吸い付く先の頂点を図形から読む唯一の箇所で、図形の種類ごとの分岐はここだけ | 消す:ソース | `js/shapes/VertexSnapRules.js` `snapVerticesOf`（JSDoc「図形の種類ごとの分岐はここだけ」） |  |  |
| 12-258 | 23「`findVertexSnapTarge」 | 公開（export）は findVertexSnapTarget・chooseSnapTarget・isVertexSnapDrawStartShapeType・isVertexSnapDrawEndShapeType | 消す:ソース | `js/shapes/VertexSnapRules.js`（export の並びと引数の並び：コード） |  |  |
| 12-259 | 24 | snapVerticesOf は shape.toJSON() を1回読み、直線＝両端・矩形＝4つの角・今の曲線＝始点・終点（制御点は入らない）・パス＝points のすべて（引っ張る点は入らない）・弧＝lineEndpointOf の始点・終点と中心（頂上・points[1]〜[4] は入らない）・円＝中心・それ以外は空。戻り値は図形の点と共有しない新しい配列・オブジェクト | 消す:ソース | `js/shapes/VertexSnapRules.js` `snapVerticesOf`（JSDoc「直線＝両端、矩形＝4つの角、今の曲線＝始点・終点（制御点は入らない）、パス＝`points`のすべて…」） |  |  |
| 12-260 | 25 | findVertexSnapTarget は findNearestSnapPoint へ「excludedShapeIds に含まれる id の図形は空、それ以外は snapVerticesOf」を渡し、いちばん近い1つを新しい { kind: 'vertex', x, y } で返す（無ければ null）。shapes は model.getEditableShapes() の並び（奥が先）を想定 | 消す:ソース | `js/shapes/VertexSnapRules.js` `findVertexSnapTarget`（JSDoc「走査は`findNearestSnapPoint`…`excludedShapeIds`に含まれるidの図形の点は候補にしない」） |  |  |
| 12-261 | 26 | chooseSnapTarget は結合する吸い付きと吸い付くだけの選び方の唯一の箇所（片方が null なら他方、両方あれば distance(結合) <= distance(吸い付くだけ) なら結合する吸い付き、そうでなければ吸い付くだけ。許容距離は見ない。引数をそのまま返す） | 消す:ソース | `js/shapes/VertexSnapRules.js` `chooseSnapTarget`（JSDoc「結合する吸い付きと吸い付くだけの選び方の唯一の箇所」・比較式：コード） |  |  |
| 12-262 | 27「`isVertexSnapDrawSta」 | isVertexSnapDrawStartShapeType は描き始め（1点目）で line・curve・rect・arc・circle が真（path・未知の値は偽） | 消す:ソース | `js/shapes/VertexSnapRules.js` `isVertexSnapDrawStartShapeType`（@returns） |  |  |
| 12-263 | 27「`isVertexSnapDrawEnd」 | isVertexSnapDrawEndShapeType は弧・矩形・円のツールの2つ目の点（DRAWING の mousemove）で rect だけ真（円・弧の2つ目の点は外接する四角の角に当たり、頂点に合わせても円がその頂点を通らないため吸い付かせない） | 消す:ソース | `js/shapes/VertexSnapRules.js` `isVertexSnapDrawEndShapeType`（JSDoc「`'rect'`だけ真。円・弧の2つ目の点は外接する四角の角に当たり…吸い付かせない」） |  |  |
| 12-264 | 27「発注者の決定、2026-11-27」 | 吸い付かせない決定の日付と決定者の記録 | 消す:経緯 |  |  |  |
| 12-265 | 28「図形の`type`・公開プロパティ`id」 | VertexSnapRules が図形から読むのは type・公開プロパティ id・toJSON() の値だけ | 消す:ソース | `js/shapes/VertexSnapRules.js` `snapVerticesOf`（JSDoc「`shape.toJSON()`を1回読む」）・`findVertexSnapTarget`（`excludedShapeIds` と図形の id の比較：コード） |  |  |
| 12-266 | 28「importは`./EndpointSn」 | VertexSnapRules の import は EndpointSnapRules.js（findNearestSnapPoint・snapDistance）・PathJoinRules.js（lineEndpointOf）・PathVertexRules.js（outlineSourceOf）のみで、この3つはこのファイルを import しないため循環しない | 消す:ソース | `js/shapes/VertexSnapRules.js`（import 文：コード） |  |  |
| 12-267 | 28「図形クラスの共通メソッドは足さない」 | 吸い付く先の頂点のために図形クラスの共通メソッドは足さない（VertexSnapRules が toJSON() の値から読む） | 移す:JSDoc | `js/shapes/VertexSnapRules.js` `snapVerticesOf` |  |  |
| 12-268 | 28「（20メソッド契約のまま）」 | 図形クラスの共通メソッド契約が20メソッドのままという過去の形との比較 | 消す:経緯 |  |  |  |
| 12-269 | 29「**使う側**：`edit/Endpoi」 | VertexSnapRules を使う側は edit/EndpointSnapper のみ（照会の手順と、結合への関門 #toUsableSnap で isVertexSnap を使う。core/ は使わず、結果の種類は EndpointSnapper.isVertexSnap 経由で問い合わせる） | 消す:ソース | `js/edit/EndpointSnapper.js`（先頭の責務定義「吸い付くだけの結果は結合として扱わない関門`#toUsableSnap`を持つ」・JSDoc「新しい照会（…`isVertexSnap`）は`InputTracker`が呼ぶ」。import 文：コード） |  |  |
| 12-270 | 30「表示倍率・`ViewTransform`」 | VertexSnapRules は ViewTransform・履歴・DOM・除く図形の決め方（excludedShapeIds は引数で受け取るだけ）・id の形式を知らない（表示倍率・モデル・操作モードを知らないことは先頭に既出） | 移す:先頭 | `js/shapes/VertexSnapRules.js` |  |  |
| 12-271 | 30「許容距離はワールドの長さで引数に受け取る」 | 許容距離はワールドの長さで引数に受け取る | 消す:ソース | `js/shapes/VertexSnapRules.js` `findVertexSnapTarget`（@param `tolerance`「ワールド座標の許容距離（長さ。表示倍率の換算は呼び出し側）」） |  |  |
| 12-272 | 30「`try/catch`を持たない」 | VertexSnapRules は try/catch を持たない | 消す:ソース | `js/shapes/VertexSnapRules.js`（try/catch が無い：コード） |  |  |
| 12-273 | 30「引数を書き換えない」 | VertexSnapRules の関数は引数を書き換えない | 消す:ソース | `js/shapes/VertexSnapRules.js` `findVertexSnapTarget`（JSDoc「引数を書き換えない」） |  |  |
| 12-274 | 31「**注意**：吸い付くだけの結果は`Pa」 | 吸い付くだけの結果は PathJoinRules の結合の計画へ渡さない（EndpointSnapper の関門が null と同じに扱う） | 消す:ソース | `js/shapes/VertexSnapRules.js` `VertexSnap`（JSDoc「結合として渡してはならない（呼び出し側の`EndpointSnapper`が`isVertexSnap`で先に外す）」） |  |  |
| 12-275 | 31「`SnapTarget`には`kind`」 | SnapTarget には kind を足さない（DrawnStartSnap と同じく kind の有無と値で区別する） | 消す:ソース | `js/shapes/VertexSnapRules.js` `VertexSnap`（JSDoc「`SnapTarget`には`kind`を足さない」） |  |  |
| 12-276 | 31「図形の種類を足すとき（吸い付く先の頂点を」 | 図形の種類を足すとき（吸い付く先の頂点を持つ図形を増やすとき）は snapVerticesOf の分岐を直す | 消す:ソース | `js/shapes/VertexSnapRules.js` `snapVerticesOf`（JSDoc「図形の種類ごとの分岐はここだけ」） |  |  |
| 12-277 | 32「`test/shapes/VertexS」 | テスト test/shapes/VertexSnapRules.test.js は吸い付くだけの規則を検証する | 消す:ソース | `test/shapes/VertexSnapRules.test.js`（先頭の責務定義「吸い付くだけの規則（VertexSnapRules）を、実物の図形を使い公開APIのみを通して検証する」） |  |  |
| 12-278 | 32「（37件）」 | テスト件数の記録 | 消す:経緯 |  |  |  |
| 12-279 | 32「`test/shapes/Endpoin」 | テスト test/shapes/EndpointSnapRules.scan.test.js は snapDistance・findNearestSnapPoint を検証する | 消す:ソース | `test/shapes/EndpointSnapRules.scan.test.js`（先頭の責務定義「吸い付く先の点の走査（findNearestSnapPoint）と距離の測り方（snapDistance）を、公開APIのみを通して検証する」） |  |  |
| 12-280 | 33「PathCornerRules.js**」 | PathCornerRules の責務（パスの点の角・なめらかの判定と、「角」のチェックボックスの表示内容・切り替えた新しいパスの組み立て） | 消す:ソース | `js/shapes/PathCornerRules.js`（先頭の責務定義） |  |  |
| 12-281 | 33「Phase 09-02a）」 | PathCornerRules を足したPhase | 消す:経緯 |  |  |  |
| 12-282 | 33「と同じ第3の種類で、状態を持たない」 | PathCornerRules は PathJoinRules・EndpointSnapRules と同じ第3の種類のファイル | 保留 | 理由：ファイルの種類（図形クラス／共通モジュール／図形をまたぐ規則）の分類で、1章（フォルダ単位の責務）に残すか、各ファイルの先頭へ移すか決められない | PROJECT_ARCHITECTURE.md:379 |  |
| 12-283 | 33「状態を持たない`export`した関数と」 | PathCornerRules は状態を持たない export した関数と定数のみ | 消す:ソース | `js/shapes/PathCornerRules.js`（先頭の責務定義「状態を持たない関数と定数として提供する」） |  |  |
| 12-284 | 33「規則の詳細の正本はJSDoc」 | 流れは3章、規則の詳細の正本は JSDoc（資料の読み方） | 残す:3章 |  | PROJECT_ARCHITECTURE.md:9 |  |
| 12-285 | 34「`CornerState`（`CORNE」 | CornerState は CORNER・SMOOTH・LINE_CORNER・NONE の値の唯一の定義 | 消す:ソース | `js/shapes/PathCornerRules.js` `CornerState`（JSDoc「点の角の状態の値。唯一の定義箇所」） |  |  |
| 12-286 | 34「`resolveCornerState(」 | resolveCornerState は角の状態の判定の唯一の箇所 | 消す:ソース | `js/shapes/PathCornerRules.js` `resolveCornerState`（JSDoc「判定の唯一の箇所」） |  |  |
| 12-287 | 34「`resolveCornerToggle」 | resolveCornerToggleView はチェックの見た目の唯一の箇所 | 消す:ソース | `js/shapes/PathCornerRules.js` `resolveCornerToggleView`（JSDoc「見た目の決め方の唯一の箇所」） |  |  |
| 12-288 | 34「`planCornerToggle(ta」 | planCornerToggle は押したときの結果の唯一の箇所 | 消す:ソース | `js/shapes/PathCornerRules.js` `planCornerToggle`（JSDoc「結果の決め方の唯一の箇所」） |  |  |
| 12-289 | 34「typedef`CornerTarget」 | typedef CornerTarget・CornerToggleView（palette/OptionBarCornerGroup.js の typedef と同じ内容の二重定義）・CornerTogglePlanItem | 消す:ソース | `js/shapes/PathCornerRules.js` `CornerToggleView`（JSDoc「`palette/OptionBarCornerGroup.js`のtypedef`CornerToggleView`と同じ内容の二重定義（互いに存在を書く）」）・`CornerTarget`・`CornerTogglePlanItem` |  |  |
| 12-290 | 35「図形の`type`・公開プロパティ`id」 | PathCornerRules が図形から読むのは type・公開プロパティ id・toJSON() だけ | 消す:ソース | `js/shapes/PathCornerRules.js` `CornerTarget`（@property `shape`「`type`・`id`・`toJSON()`だけを読む」） |  |  |
| 12-291 | 35「図形クラスの内部プロパティ（`point」 | 図形クラスの内部プロパティ（points・segments・corners）を読み書きしない | 消す:ソース | `js/shapes/PathCornerRules.js` `dataOf`（JSDoc「図形のデータを`toJSON()`で読む」。内部プロパティに触れない：コード） |  |  |
| 12-292 | 35「importは`./Path.js`（`」 | PathCornerRules の import は Path.js（Path・SEGMENT_KIND_SMOOTH・readCornerFlags）のみ | 消す:ソース | `js/shapes/PathCornerRules.js`（import 文：コード） |  |  |
| 12-293 | 35「（`PathJoinRules`・`En」 | PathJoinRules・EndpointSnapRules は import しないので循環しない | 消す:ソース | `js/shapes/PathCornerRules.js`（import 文：コード） |  |  |
| 12-294 | 35「`planCornerToggle`の結」 | planCornerToggle の結果は new Path(...) の id が null（第6引数は data.segments＝区間の値の配列で、曲がり方を持つ区間は引っ張る点ごと元のまま残る）で、targetId に元の図形の id を持ち、引数と配列・頂点を共有しない | 消す:ソース | `js/shapes/PathCornerRules.js` `planCornerToggle`（JSDoc「新しいパスは頂点・閉じているか・区間（曲がり方を持つ区間の引っ張る点を含む）・スタイルを元のままにし、idは`null`。結果は引数と配列・頂点を共有せず」）・`CornerTogglePlanItem`（@property `targetId`） |  |  |
| 12-295 | 35「Phase 09-03a）」 | 曲がり方を持つ区間を元のまま残すようにしたPhaseの記述 | 消す:経緯 |  |  |  |
| 12-296 | 36「**使う側**：`edit/PathCo」 | PathCornerRules を使う側は edit/PathCornerEditor と shapes/PathSegmentKindRules（resolveCornerState・CornerState だけ） | 消す:ソース | `js/edit/PathCornerEditor.js`（import 文：コード）・`js/shapes/PathSegmentKindRules.js`（`resolveCornerState`・`CornerState` の import 文：コード） |  |  |
| 12-297 | 36「両端の点の角の情報の決め方で角の判定を写」 | PathSegmentKindRules は「曲線に」の両端の点の角の情報を決めるとき resolveCornerState に任せ、角の判定を写さない | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`（JSDoc「`resolveCornerState`が`CORNER`か`SMOOTH`…なら角の点にする」） |  |  |
| 12-298 | 36「Phase 09-02b」 | PathSegmentKindRules が使い始めたPhase | 消す:経緯 |  |  |  |
| 12-299 | 37「表示倍率・`VectorModel`・履」 | PathCornerRules は表示倍率・VectorModel・履歴・DOM・操作モード・id の形式を知らない | 移す:先頭 | `js/shapes/PathCornerRules.js` |  |  |
| 12-300 | 37「`try/catch`を持たない」 | PathCornerRules は try/catch を持たない | 消す:ソース | `js/shapes/PathCornerRules.js`（try/catch が無い：コード） |  |  |
| 12-301 | 37「引数を書き換えない」 | PathCornerRules の関数は引数を書き換えない | 消す:ソース | `js/shapes/PathCornerRules.js` `planCornerToggle`（JSDoc「引数を書き換えない」） |  |  |
| 12-302 | 38「角を操作できる点は」 | 角を操作できる点は両側とも曲線の区間（smooth）の点だけ（直線の区間・曲がり方を持つ区間との境目は LINE_CORNER＝チェックありの見た目で押せない。開いたパスの端・パス以外の図形は NONE で、どちらも変えない） | 消す:ソース | `js/shapes/PathCornerRules.js` `resolveCornerState`（JSDoc「両側とも打った点の曲線の区間なら角の情報で`CORNER`／`SMOOTH`、どちらかが…でない…なら`LINE_CORNER`」）・`planCornerToggle`（JSDoc「直線の角の点・角の考えがない点は変えない」） |  |  |
| 12-303 | 38「`cornerStateOfData`の」 | cornerStateOfData のコードは09-03aでも変えていない（過去の形との比較） | 消す:経緯 |  |  |  |
| 12-304 | 38「`Path`に区間の種類を足すとき」 | Path に区間の種類（SEGMENT_KIND_SMOOTH 以外の曲線の種類）を足すときは resolveCornerState の「両側が曲線か」の判定を見直す | 移す:JSDoc | `js/shapes/PathCornerRules.js` `resolveCornerState` |  |  |
| 12-305 | 39「PathSegmentKindRules」 | PathSegmentKindRules の責務（区間の直線⇔曲線の切り替えで、切り替える区間・押せるか・切り替えた新しい図形と元の点の番号から新しい点の番号への対応を決める） | 消す:ソース | `js/shapes/PathSegmentKindRules.js`（先頭の責務定義） |  |  |
| 12-306 | 39「Phase 09-02b）」 | PathSegmentKindRules を足したPhase | 消す:経緯 |  |  |  |
| 12-307 | 39「と同じ第3の種類で、状態を持たない」 | PathSegmentKindRules は PathJoinRules・EndpointSnapRules・PathCornerRules と同じ第3の種類のファイル | 保留 | 理由：ファイルの種類（図形クラス／共通モジュール／図形をまたぐ規則）の分類で、1章（フォルダ単位の責務）に残すか、各ファイルの先頭へ移すか決められない | PROJECT_ARCHITECTURE.md:379 |  |
| 12-308 | 39「状態を持たない`export`した関数と」 | PathSegmentKindRules は状態を持たない export した関数と定数のみ | 消す:ソース | `js/shapes/PathSegmentKindRules.js`（先頭の責務定義「状態を持たない関数と定数として提供する」） |  |  |
| 12-309 | 39「規則の詳細の正本はJSDoc」 | 流れは3章、規則の詳細の正本は JSDoc（資料の読み方） | 残す:3章 |  | PROJECT_ARCHITECTURE.md:9 |  |
| 12-310 | 40「`SegmentKindSwitch`（」 | SegmentKindSwitch は TO_LINE・TO_CURVE の値の唯一の定義 | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `SegmentKindSwitch`（JSDoc「区間の切り替えの操作の値。唯一の定義箇所」） |  |  |
| 12-311 | 40「`resolveSegmentSwitc」 | resolveSegmentSwitchAvailability は押せるかの唯一の入口 | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `resolveSegmentSwitchAvailability`（JSDoc「押せるかの決め方の唯一の入口」） |  |  |
| 12-312 | 40「`planSegmentKindSwit」 | planSegmentKindSwitch は押したときの結果の唯一の入口で、operation が不正なら targets が空でもまず Error | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `planSegmentKindSwitch`（JSDoc「結果の唯一の入口」・@throws「`operation`が`SegmentKindSwitch`の値でないとき」） |  |  |
| 12-313 | 40「typedef`SegmentSwitc」 | typedef SegmentSwitchTarget は PathCornerRules の CornerTarget と同じ形で、どちらも PathCornerEditor が core/VertexTargetRules.collectVertexTargets で集めた結果を受ける（この関係は互いの JSDoc に書かれている） | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `SegmentSwitchTarget`（JSDoc「`PathCornerRules`のtypedef`CornerTarget`と同じ形（どちらも`PathCornerEditor`が集めた同じ結果を受ける）」）・`js/edit/PathCornerEditor.js`（`collectVertexTargets` の呼び出し：コード）・`js/shapes/PathCornerRules.js` `CornerTarget` |  |  |
| 12-314 | 40「（Phase 12-02まで`#coll」 | Phase 12-02 まで #collectTargets の結果だったという記述 | 消す:経緯 |  |  |  |
| 12-315 | 40「`SegmentSwitchAvaila」 | typedef SegmentSwitchAvailability は palette/OptionBarCornerGroup.js の typedef と同じ内容の二重定義 | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `SegmentSwitchAvailability`（JSDoc「`palette/OptionBarCornerGroup.js`のtypedef`SegmentSwitchAvailability`と同じ内容の二重定義（互いに存在を書く）」） |  |  |
| 12-316 | 40「`SegmentSwitchPlanIt」 | typedef SegmentSwitchPlanItem は { targetId, shape, vertexIndexMap } で、vertexIndexMap は元の点の番号から新しい点の番号への対応（対応先の無い点は null） | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `SegmentSwitchPlanItem`（@property `vertexIndexMap`） |  |  |
| 12-317 | 41「図形の`type`・公開プロパティ`id」 | PathSegmentKindRules が図形から読むのは type・公開プロパティ id・toJSON() だけで、図形クラスの内部プロパティを読み書きしない | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `SegmentSwitchTarget`（@property `shape`「`type`・`id`・`toJSON()`だけを読む」）・`dataOf`（JSDoc「図形のデータを`toJSON()`で読む」） |  |  |
| 12-318 | 41「importは`./Path.js`（`」 | PathSegmentKindRules の import は Path.js・Line.js・PathJoinRules.js（segmentKindsOf・segmentSpecsOf のみ）・PathCornerRules.js（resolveCornerState・CornerState のみ） | 消す:ソース | `js/shapes/PathSegmentKindRules.js`（import 文：コード） |  |  |
| 12-319 | 41「`PathJoinRules`は`Lin」 | PathJoinRules は Line・Path のみ、PathCornerRules は Path のみ import し、どちらもこの規則を import しないため循環しない | 消す:ソース | `js/shapes/PathJoinRules.js`（import 文：コード）・`js/shapes/PathCornerRules.js`（import 文：コード） |  |  |
| 12-320 | 41「結果は`Path`・`Line`のコンス」 | 結果は Path・Line のコンストラクタで作り（id は null）、引数と配列・頂点を共有しない | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `planSegmentKindSwitch`（JSDoc「結果は引数と配列・頂点を共有せず」）・`SegmentSwitchPlanItem`（@property `shape`「`Path`または`Line`。idは`null`」） |  |  |
| 12-321 | 42「**使う側**：`edit/PathCo」 | PathSegmentKindRules を使う側は edit/PathCornerEditor のみ | 消す:ソース | `js/edit/PathCornerEditor.js`（import 文：コード） |  |  |
| 12-322 | 42「**Phase 12-02の変更**」 | Phase 12-02 の変更の見出し | 消す:経緯 |  |  |  |
| 12-323 | 42「非公開の`collectSwitchEn」 | collectSwitchEntries は「両端の点が選ばれている区間」の判定を PathVertexRules.selectedSegmentIndexesOf に任せる（判定の唯一の箇所を共有する） | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `collectSwitchEntries`（JSDoc「両端の点が選ばれている区間の判定は`PathVertexRules.selectedSegmentIndexesOf`に任せ」） |  |  |
| 12-324 | 42「の1行に置き換えた」 | collectSwitchEntries の区間の判定を1行に置き換えたPhaseの記述 | 消す:経緯 |  |  |  |
| 12-325 | 42「`dataOf`が矩形・円・弧を対象外に」 | dataOf は矩形・円・弧を対象外にする | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `dataOf`（JSDoc「`type`が`'path'`・`'line'`・`'curve'`以外の図形は`null`を返す」） |  |  |
| 12-326 | 42「今のまま。結果は今と同じ」 | 矩形・円・弧を対象外にするのは今のまま、結果は今と同じ（過去の形との比較） | 消す:経緯 |  |  |  |
| 12-327 | 42「importに`./PathVertex」 | PathSegmentKindRules の import に PathVertexRules.js（selectedSegmentIndexesOf のみ）がある | 消す:ソース | `js/shapes/PathSegmentKindRules.js`（import 文：コード） |  |  |
| 12-328 | 42「を足した（`PathVertexRule」 | PathVertexRules.js の import を足したPhaseの記述 | 消す:経緯 |  |  |  |
| 12-329 | 42「`PathVertexRules`は`P」 | PathVertexRules は PathSegmentKindRules を import しないため循環しない | 消す:ソース | `js/shapes/PathVertexRules.js`（import 文：コード） |  |  |
| 12-330 | 43「**曲がり方を持つ区間（Phase 09」 | 曲がり方を持つ区間を足したPhaseの見出し | 消す:経緯 |  |  |  |
| 12-331 | 43「`changedSegmentIndex」 | changedSegmentIndexes は変わる区間の決め方の唯一の箇所で、「曲線に」＝直線の区間、「直線に」＝直線の区間でない区間（smooth・bezier） | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `changedSegmentIndexes`（JSDoc「変わる区間の決め方の唯一の箇所（押せるかと押したときの結果が共有する）」「『曲線に』なら直線の区間、『直線に』なら直線の区間でない区間」） |  |  |
| 12-332 | 43「`buildCurvedPath`・`b」 | buildCurvedPath・buildStraightenedPath は区間の並びを segmentSpecsOf で読み、変わらない曲がり方を持つ区間は引っ張る点ごと残し、変わる曲がり方を持つ区間は直線の区間にして引っ張る点を捨てる | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`・`buildStraightenedPath`（JSDoc「区間の指定は`segmentSpecsOf`で読む」「変わらない曲がり方を持つ区間は引っ張る点ごと残り、変わる曲がり方を持つ区間の引っ張る点は捨てる」） |  |  |
| 12-333 | 43「曲がり方を持つ区間に接する点は」 | 曲がり方を持つ区間に接する点は「曲線に」でも角の情報が元のまま（resolveCornerState が LINE_CORNER を返すため） | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`（JSDoc「それ以外（…曲がり方を持つ区間に接する点…）は元の値のまま」） |  |  |
| 12-334 | 43「`buildLineFromCurve`」 | buildLineFromCurve は今の曲線の「直線に」 | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildLineFromCurve`（JSDoc「『直線に』（今の曲線）で、始点と終点を結ぶ直線を組み立てる」） |  |  |
| 12-335 | 43「ほかは変えていない」 | buildLineFromCurve ほかは変えていない（過去の形との比較） | 消す:経緯 |  |  |  |
| 12-336 | 44「表示倍率・`VectorModel`・履」 | PathSegmentKindRules は表示倍率・VectorModel・履歴・DOM・操作モード・id の形式・ハンドル名の形式を知らない | 移す:先頭 | `js/shapes/PathSegmentKindRules.js` |  |  |
| 12-337 | 44「`try/catch`を持たない」 | PathSegmentKindRules は try/catch を持たない | 消す:ソース | `js/shapes/PathSegmentKindRules.js`（try/catch が無い：コード） |  |  |
| 12-338 | 44「引数を書き換えない」 | PathSegmentKindRules の関数は引数を書き換えない | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `planSegmentKindSwitch`（JSDoc「引数を書き換えない」） |  |  |
| 12-339 | 44「形の決め方の式（`ShapeGeomet」 | PathSegmentKindRules は、形の決め方の式（ShapeGeometry）・角の状態の判定（resolveCornerState）・corners の読み方（readCornerFlags）・「直線は直線の区間1つ」（segmentKindsOf）を写さず、それぞれに任せる | 移す:JSDoc | `js/shapes/PathSegmentKindRules.js` `buildCurvedPath` | 12_shapes.md:45 |  |
| 12-340 | 45「区間の種類を足すときは非公開の`chan」 | 区間の種類を足すときは changedSegmentIndexes と buildCurvedPath／buildStraightenedPath を直す | 移す:JSDoc | `js/shapes/PathSegmentKindRules.js` `changedSegmentIndexes` |  |  |
| 12-341 | 45「角の状態は`resolveCornerS」 | 角の状態は resolveCornerState に任せ写さない | 移す:JSDoc | `js/shapes/PathSegmentKindRules.js` `buildCurvedPath` | 12_shapes.md:44 |  |
| 12-342 | 45「今の曲線の頂点の並び（始点0・制御点1・」 | 今の曲線の頂点の並び（始点0・制御点1・終点2）は toJSON().points の約束から読んでいる | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildLineFromCurve`（@param `data`「`points[0]`＝始点・`[1]`＝制御点・`[2]`＝終点」） |  |  |
| 12-343 | 45「角を操作できる点にならない両端の点の角の」 | 「曲線に」で角を操作できる点にならない両端の点の角の情報は元の値のまま | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`（JSDoc「それ以外（片側がまだ直線の区間の点・曲がり方を持つ区間に接する点・端の点）は元の値のまま」） |  |  |
| 12-344 | 45「Phase 09-03aの発注者の決定で」 | 今の曲線の「曲線に」を何もしないと決めたPhaseと決定者の記録 | 消す:経緯 |  |  |  |
| 12-345 | 45「今までどおり何もしない」 | 今の曲線の「曲線に」は何もしない | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `changedSegmentIndexes`（JSDoc「今の曲線は…『曲線に』は空（何もしない）」） |  |  |
| 12-346 | 6「`Path`の分割数`SMOOTH_SE」 | Path の分割数 SMOOTH_SEGMENT_SAMPLE_COUNT は Curve の分割数（CURVE_INTERSECT_SEGMENTS・hitTest の100分割）とは別の定義 | 移す:JSDoc | `js/shapes/Path.js` `SMOOTH_SEGMENT_SAMPLE_COUNT` | PROJECT_ARCHITECTURE.md:408 |  |
| 12-347 | 3「`core/`から`shapes/`への」 | core/RotationRules が shapes/ から import するのは ShapeGeometry の applyAffineTransformToPoint だけ | 消す:ソース | `js/core/RotationRules.js`（import 文：コード。先頭の責務定義「`shapes/ShapeGeometry`（点への変換）だけをimportする」） | PROJECT_ARCHITECTURE.md:385 |  |
| 12-348 | 4「`core/ShapeFactory`が」 | core/RotationRules が shapes/ から import するのは ShapeGeometry の applyAffineTransformToPoint だけ | 消す:ソース | `js/core/RotationRules.js`（import 文：コード。先頭の責務定義「`shapes/ShapeGeometry`（点への変換）だけをimportする」） | PROJECT_ARCHITECTURE.md:385 |  |
| 12-349 | 4「`shapes/`の図形クラスのみ」 | shapes/PathVertexRules も ShapeGeometry の cubicBezierPoint を import する（図形クラス以外の例外） | 消す:ソース | `js/shapes/PathVertexRules.js`（import 文：コード） | PROJECT_ARCHITECTURE.md:385 |  |
