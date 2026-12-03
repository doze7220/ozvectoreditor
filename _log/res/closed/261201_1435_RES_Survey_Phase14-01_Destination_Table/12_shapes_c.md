# 12_shapes.md 後半（Line.js〜Path.js）の行き先の表

* 元の資料: `./_doc/arch/12_shapes.md`
* 表が覆う行の範囲: 103〜127行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 12-1001 | 103「**Line.js**：直線。」 | 直線は`points`配列を持たず始点`x1, y1`・終点`x2, y2`で保持する | 消す:ソース | `js/shapes/Line.js` `Line`（クラスのJSDoc） |  |  |
| 12-1002 | 103「図形データでは`points`2点」 | 図形データでは`points`2点[始点, 終点]へ変換する | 消す:ソース | `js/shapes/Line.js` `Line.toJSON` |  |  |
| 12-1003 | 103「`hitTestHandle`の戻り値は」 | `hitTestHandle`の戻り値は`'start'`・`'end'`・`null` | 消す:ソース | `js/shapes/Line.js` `Line.hitTestHandle` |  |  |
| 12-1004 | 103「（中点のハンドル`move`は」 | 中点のハンドル`move`をInterruptで消した記録 | 消す:経緯 |  |  |  |
| 12-1005 | 103「`getVertexHandleNames()`は`['start', 'end']`」 | `getVertexHandleNames()`は始点・終点の2つ | 消す:ソース | `js/shapes/Line.js` `Line.getVertexHandleNames` |  |  |
| 12-1006 | 104「**Curve.js**：2次ベジェ曲線。」 | 2次ベジェ曲線は3頂点（始点・制御点・終点） | 消す:ソース | `js/shapes/Curve.js` `Curve`（クラスのJSDoc） |  |  |
| 12-1007 | 104「`hitTestHandle`の戻り値は」 | `hitTestHandle`の戻り値は`'start'`・`'end'`・`'control'`・`null` | 消す:ソース | `js/shapes/Curve.js` `Curve.hitTestHandle` |  |  |
| 12-1008 | 104「`move`ハンドルは持たない。」 | `move`ハンドルは持たない | 消す:ソース | `js/shapes/Curve.js` `Curve.hitTestHandle`（コード） |  |  |
| 12-1009 | 104「`getVertexHandleNames()`は`['start', 'control', 'end']`」 | `getVertexHandleNames()`は始点・制御点・終点の3つ | 消す:ソース | `js/shapes/Curve.js` `Curve.getVertexHandleNames` |  |  |
| 12-1010 | 105「**Rect.js**：矩形。」 | 矩形は4頂点（topLeft・topRight・bottomRight・bottomLeft） | 消す:ソース | `js/shapes/Rect.js` `Rect`（クラスのJSDoc） |  |  |
| 12-1011 | 105「`hitTestHandle`の戻り値はこの4名か」 | `hitTestHandle`の戻り値は4つの角の名前か`null` | 消す:ソース | `js/shapes/Rect.js` `Rect.hitTestHandle` |  |  |
| 12-1012 | 105「`move`ハンドルは持たない。」 | `move`ハンドルは持たない | 消す:ソース | `js/shapes/Rect.js` `Rect.hitTestHandle`（コード） |  |  |
| 12-1013 | 105「`getVertexHandleNames()`は`['topLeft'」 | `getVertexHandleNames()`は4つの角 | 消す:ソース | `js/shapes/Rect.js` `Rect.getVertexHandleNames` |  |  |
| 12-1014 | 106「コンストラクタは対角2点から4点を算出するのみで」 | コンストラクタは対角2点から4点を算出するのみで矩形維持の正規化は行わず4隅の自由変形が可能 | 消す:ソース | `js/shapes/Rect.js` `Rect`（コード）・`Rect.setVertex`・`Rect.fromJSON` |  |  |
| 12-1015 | 106「`fromJSON`も4頂点を独立に採用する」 | `fromJSON`も4頂点を独立に採用する | 消す:ソース | `js/shapes/Rect.js` `Rect.fromJSON` |  |  |
| 12-1016 | 107「`topLeft`等は論理名で」 | `topLeft`等は論理名で見た目の位置を保証しない（右下から左上へ作図すると`points[0]`は見た目の右下） | 移す:JSDoc | `js/shapes/Rect.js` `Rect`（クラスのJSDoc） |  |  |
| 12-1017 | 108「**Ellipse.js**：円・楕円・弧。」 | 円・楕円・弧は5頂点（中心・右端・上端・開始角・終了角の制御点） | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse`（クラスのJSDoc） |  |  |
| 12-1018 | 108「Phase 10-02で読み方を広げた：」 | Phase 10-02で読み方を広げたという記録 | 消す:経緯 |  |  |  |
| 12-1019 | 108「`u = points[1] − points[0]`」 | `u`・`w`を共役な半径として読み、回した・縦横別に伸ばした・裏返した形も5つの点で表す | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse`（クラスのJSDoc） |  |  |
| 12-1020 | 108「**読み方の唯一の箇所は非公開の`#readGeometry()`**」 | 読み方の唯一の箇所は`#readGeometry`。形の値の型`EllipseGeometry`、縦横に沿った枝と一般の枝（特異値分解）の分け方 | 消す:ソース | `js/shapes/Ellipse.js` `#readGeometry`・`EllipseGeometry` | PROJECT_ARCHITECTURE.md:394 |  |
| 12-1135 | 108「は今の式のまま・一般の枝は特異値分解」 | 縦横に沿った枝の式が今までと同じという記録 | 消す:経緯 |  |  |  |
| 12-1021 | 108「`draw`・`drawHover`・`drawOutline`は`ctx.ellipse(」 | `draw`・`drawHover`・`drawOutline`は`ctx.ellipse`に形を渡し、`toDrawElement`は`#readGeometry`から読む | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse.drawOutline`・`Ellipse.toDrawElement`・`Ellipse.draw`（コード） |  |  |
| 12-1022 | 108「非公開の`#toLocalPoint(g, x, y)`」 | `#toLocalPoint`は中心を原点に`rotation`だけ逆に回した局所座標を返す | 消す:ソース | `js/shapes/Ellipse.js` `#toLocalPoint` |  |  |
| 12-1023 | 108「`#pointOnOutline(g, theta)`」 | `#pointOnOutline`は輪郭の点を返す | 消す:ソース | `js/shapes/Ellipse.js` `#pointOnOutline` |  |  |
| 12-1024 | 108「`#distanceToOutline(x, y, g)`」 | `#distanceToOutline`は輪郭の折れ線までの距離。平均半径の近似・縮退分岐・早期`return`の順 | 消す:ソース | `js/shapes/Ellipse.js` `#distanceToOutline`・`Ellipse.hitTest`（コード） |  |  |
| 12-1025 | 108「は今のまま）を足した」 | 非公開の3関数を「足した」「今のまま」という記録 | 消す:経緯 |  |  |  |
| 12-1026 | 108「`hitTest`・`hitTestFill`・`intersectsRect`は`#readGeometry`の値で読み」 | `hitTest`・`hitTestFill`・`intersectsRect`は`#readGeometry`の値で読む | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse.hitTest`・`Ellipse.hitTestFill`・`Ellipse.intersectsRect` |  |  |
| 12-1027 | 108「弧の角度の判定は縦横に沿った枝で」 | 弧の角度の判定は縦横に沿った枝で`atan2(ly, lx)`、一般の枝で媒介変数の角度を`(endAngle − 2π, endAngle]`へ写して`startAngle`未満を除外する | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse.hitTest` |  |  |
| 12-1028 | 108「（一般の枝で`rotation`がちょうど0になる形」 | 一般の枝で`rotation`がちょうど0になる形も`axisAligned`が偽のため媒介変数の角度で判定する | 消す:ソース | `js/shapes/Ellipse.js` `EllipseGeometry`・`Ellipse.hitTest`（コード） |  |  |
| 12-1029 | 108「回した弧の範囲の端（開始・終了角ちょうどの点）は」 | 回した弧の範囲の端（開始・終了角ちょうどの点）は丸めにより当たりが不定。縦横に沿った枝は軸上の端点が厳密 | 移す:JSDoc | `js/shapes/Ellipse.js` `Ellipse.hitTest` |  |  |
| 12-1030 | 108「分解の取り方で同じ形の」 | 分解の取り方で同じ形の`rotation`・半径の並び・開始角が等価な別の値になることがある | 消す:ソース | `js/shapes/Ellipse.js` `#readGeometry`・`Ellipse.toDrawElement` |  |  |
| 12-1031 | 109「ハンドルと頂点は別物。」 | 円・弧は頂点のハンドルを持たず`hitTestHandle`・`getHandlePosition`・`getVertexIndexForHandle`は常に`null`（引数は使わない） | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse.hitTestHandle`・`Ellipse.getHandlePosition`・`Ellipse.getVertexIndexForHandle` |  |  |
| 12-1032 | 109「Interrupt `261123_1213`で5つの」 | 5つのハンドルの式をInterruptで消した記録 | 消す:経緯 |  |  |  |
| 12-1033 | 109「`getVertexHandleNames()`は`[]`」 | `getVertexHandleNames()`は`[]`（円・弧は頂点の選択の対象外） | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse.getVertexHandleNames` |  |  |
| 12-1034 | 110「`setVertex`が受けるのは0〜2のみで」 | `setVertex`は3・4を受けても何もせず、`setVertex(1)`はyを・`setVertex(2)`はxを無視する | 移す:JSDoc | `js/shapes/Ellipse.js` `Ellipse.setVertex` |  |  |
| 12-1035 | 111「`type`（`'circle'`\|`'arc'`）で振る舞いも分岐する」 | `type`（円・弧）で振る舞いが分岐し、`isFillable`は円が真・弧が偽 | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse`（クラスのJSDoc）・`Ellipse.isFillable` |  |  |
| 12-1036 | 111「開始角・終了角は`type`から決まる固定値のため」 | 開始角・終了角は`type`から決まる固定値で図形データに保存しない。弧の角度編集を実装する際は保存対象へ加え版を上げる | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse.toJSON` |  |  |
| 12-1037 | 112「新しく作る弧は画面の上半分を描く」 | 新しく作る弧は画面の上半分を描く（`startAngle`=π・`endAngle`=2π）。`hitTest`・`intersectsRect`も同じ | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse`（コンストラクタの`startAngle`・`endAngle`） |  |  |
| 12-1038 | 112「発注者の決定。ボタンの絵`◠`と揃えた」 | 弧が上半分なのは、ボタンの絵`◠`と揃えたため | 移す:JSDoc | `js/shapes/Ellipse.js` `Ellipse`（`startAngle`の説明） |  |  |
| 12-1039 | 112「Phase 10-02から、回した・上下左右に」 | Phase 10-02から読み方が変わったという記録 | 消す:経緯 |  |  |  |
| 12-1040 | 112「`#readGeometry`が開始角・終了角を取り直して」 | 回した・上下左右に裏返した弧は`#readGeometry`が開始角・終了角を取り直して読む（上下に裏返すと下半分の弧） | 消す:ソース | `js/shapes/Ellipse.js` `#readGeometry` |  |  |
| 12-1041 | 112「保存済みの弧（作業データの版2）は」 | 保存済みの弧（版2）は版2→3の変換で5つの点が約束の位置にそろい見た目は変わらない | 消す:ソース | `js/io/DocumentSerializer.js` `migrateVersion2To3` |  |  |
| 12-1042 | 113「回転・傾き・上下左右の裏返しは`u`・`w`の読み方で表せる」 | 回転・傾き・上下左右の裏返しは`u`・`w`の読み方で表せ、`rotation`は`#readGeometry`が求め、回していない円・弧は0 | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse`（クラスのJSDoc）・`EllipseGeometry` |  |  |
| 12-1043 | 113「。Phase 10-02）」 | 回転の読み方をPhase 10-02で入れた記録 | 消す:経緯 |  |  |  |
| 12-1044 | 114「**`createTransformed`（Phase 10-01。Phase 10-02で作り直し。2章）**：」 | `createTransformed`をPhase 10-01で足しPhase 10-02で作り直した記録 | 消す:経緯 |  |  |  |
| 12-1045 | 114「新しい中心（`points[0]`を変換で写した点）で図形を作り」 | `createTransformed`は`points`を5点とも写し`id`を入れるだけで、種別で分岐しない。拡大縮小・回転・弧の上下の裏返しを同じ入口で表す | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse.createTransformed` |  |  |
| 12-1046 | 114「`type`は変わらず、開始角・終了角は」 | `type`は変わらず、開始角・終了角も`type`から決まるため変わらない | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse.createTransformed` |  |  |
| 12-1047 | 114「Phase 10-01の`b !== 0 \|\| c !== 0`の`Error`と」 | Phase 10-01の`Error`と`d < 0`の処理を削除した記録 | 消す:経緯 |  |  |  |
| 12-1048 | 114「`points[1]`〜`[4]`は約束の位置へそろえ直さない」 | `points[1]`〜`[4]`は約束の位置へそろえ直さず、写した位置のまま | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse.createTransformed` |  |  |
| 12-1049 | 114「非公開の`#updatePointsFromRadii`は」 | `#updatePointsFromRadii`は`setVertex`・`updateDraftEnd`が使う | 消す:ソース | `js/shapes/Ellipse.js` `#updatePointsFromRadii` |  |  |
| 12-1050 | 115「（Phase 09-03b）」 | 弧が結合できる線になったのはPhase 09-03bという記録 | 消す:経緯 |  |  |  |
| 12-1051 | 115「Phase 12-02から弧1本も」 | Phase 12-02から弧1本も閉じられるようになった記録 | 消す:経緯 |  |  |  |
| 12-1052 | 115「`PathJoinRules`が弧を「頂点3つ（始点・頂上・終点）」 | 結合すると`PathJoinRules`が弧を頂点3つと曲がり方を持つ区間2つの開いたパスとして読み、`VectorModel.replaceShape`で`Path`に置き換わる。弧1本もJ・線を引く経路で閉じる | 消す:ソース | `js/shapes/PathJoinRules.js` `arcChainSourceOf`・`buildClosedPath`・`planCloseOf`（弧も閉じる）・`planDrawnLineJoin`（同じ線の別の端点で閉じる。コード）・`js/edit/PathJoiner.js` `PathJoiner`（`replaceShape`・閉じる（開いたパス・弧1本）） |  |  |
| 12-1053 | 115「（`Ellipse`のコードは変えていない）」 | `Ellipse`のコードは変えていないという記録 | 消す:経緯 |  |  |  |
| 12-1054 | 115「弧の始点・終点は、今の約束の位置では」 | 弧の始点・終点は今の約束の位置では左端・右端（`points`の先頭の中心・末尾の終了角の制御点ではない） | 消す:ソース | `js/shapes/PathJoinRules.js` `lineEndpointOf` |  |  |
| 12-1055 | 115「弧は頂点のハンドルを持たず端点のハンドルとして」 | 弧は頂点のハンドルを持たず端点のハンドルとして解決されない | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse.getVertexIndexForHandle` |  |  |
| 12-1056 | 115「結合しない限り描画・ハンドル・当たり判定・書き出しの」 | 結合しない限り描画・ハンドル・当たり判定・書き出し・塗れないは今のまま | 消す:経緯 |  |  |  |
| 12-1057 | 115「円は結合できない。」 | 円は結合できない | 消す:ソース | `js/shapes/PathJoinRules.js` `isJoinableLine` |  |  |
| 12-1058 | 116「`hitTest`は他4クラス（`Path`を含む）と異なり」 | `Ellipse.hitTest`は`strokeWidth/2`を許容誤差に足し、他4クラス（`Path`を含む）は足さない | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse.hitTest`・`js/shapes/Path.js` `Path.hitTest` |  |  |
| 12-1059 | 117「弧の塗り（弓形・扇形）を入れるときは」 | 弧の塗りを入れるときは`hitTestFill`の式と`isFillable()`を見直す | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse.hitTestFill` |  |  |
| 12-1060 | 117「回した円も対応済み。Phase 10-02」 | 回した円の対応をPhase 10-02で入れた記録 | 消す:経緯 |  |  |  |
| 12-1061 | 118「**ハンドルの式（Phase 10-02は到達不能の枝として残していた。」 | ハンドルの式をPhase 10-02は残しInterruptで決着した記録 | 消す:経緯 |  |  |  |
| 12-1062 | 118「`hitTestHandle`・`getHandlePosition`・`getVertexIndexForHandle`は常に`null`を返す。」 | `hitTestHandle`・`getHandlePosition`・`getVertexIndexForHandle`は常に`null` | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse.hitTestHandle`・`Ellipse.getHandlePosition`・`Ellipse.getVertexIndexForHandle` |  |  |
| 12-1063 | 118「`drawHandles`・`PressActionRules`の`dragHandle`・」 | `drawHandles`・`dragHandle`・`CursorShapeRules`の(7)・`showHandles`を消した記録 | 消す:経緯 |  |  |  |
| 12-1064 | 118「`setVertex`は今の約束の位置を前提にした式のまま」 | `setVertex`は今の約束の位置を前提にした式で、回した・裏返した円・弧では正しくない。本番の経路は無くテストが組み立てに使う | 消す:ソース | `js/shapes/Ellipse.js` `Ellipse.setVertex` |  |  |
| 12-1136 | 118「前提にした式のまま（回した・裏返した」 | `setVertex`の式が今までと同じという記録 | 消す:経緯 |  |  |  |
| 12-1065 | 118「旨をJSDocに書いた」 | JSDocに書いた・残したという記録 | 消す:経緯 |  |  |  |
| 12-1066 | 119「**Path.js**：パス（直線の区間・曲線の区間・」 | パスは直線の区間・曲線の区間・曲がり方を持つ区間を持てる | 消す:ソース | `js/shapes/Path.js` `Path`（クラスのJSDoc） |  |  |
| 12-1067 | 119「頂点数可変の`points`・`closed`・`segments`と角の情報`corners`」 | `points`・`closed`・`segments`・`corners`で保持し、`corners`は1つ以上あるときだけ`toJSON()`に出る（約束は2章「図形データ」） | 消す:ソース | `js/shapes/Path.js` `Path`（クラスのJSDoc）・`Path.toJSON` |  |  |
| 12-1068 | 119「。Phase 09-02a）で保持する」 | `corners`をPhase 09-02aで足した記録 | 消す:経緯 |  |  |  |
| 12-1069 | 119「`ShapeFactory.create`では`curve`の作成途中の図形」 | `ShapeFactory.create`は`curve`で頂点2つ・区間1つ`'smooth'`のパスを作り、`path`の`create`は`null`（読み込み専用） | 消す:ソース | `js/core/ShapeFactory.js` `ShapeFactory`・`SHAPE_TYPES` |  |  |
| 12-1070 | 119「作る操作は結合・描き足し・閉じる・」 | パスを作る操作は結合・描き足し・閉じる・点を3つ以上打って終える（`PathJoinRules`がコンストラクタで作る） | 消す:ソース | `js/shapes/Path.js` `Path`（クラスのJSDoc） |  |  |
| 12-1071 | 119「点を打って頂点が3つ以上になった作成途中の線」 | 点が3つ以上の作成途中の線は`PathJoinRules`の`buildDrawnDraft`・`buildLineOrPath`が作る | 消す:ソース | `js/shapes/PathJoinRules.js` `buildDrawnDraft`・`buildLineOrPath` |  |  |
| 12-1072 | 119「角の切り替え（`PathCornerRules`の`planCornerToggle`。」 | 角の切り替えは`PathCornerRules`の`planCornerToggle`が新しい`Path`を作る | 消す:ソース | `js/shapes/PathCornerRules.js` `planCornerToggle` |  |  |
| 12-1073 | 119「Phase 09-02a。3章23.」 | 角の切り替えをPhase 09-02aで足した記録 | 消す:経緯 |  |  |  |
| 12-1074 | 119「区間の切り替え（`PathSegmentKindRules`がコンストラクタで作る。」 | 区間の切り替えは`PathSegmentKindRules`が新しい`Path`を作り、単独の直線の「曲線に」は点を3つ持つ開いたパスになる | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `planSegmentKindSwitch` |  |  |
| 12-1075 | 119「Phase 09-02b。3章24.」 | 区間の切り替えをPhase 09-02bで足した記録 | 消す:経緯 |  |  |  |
| 12-1076 | 119「区間の種類の定数`SEGMENT_KIND_LINE`」 | 区間の種類の定数3つは`export`で、`PathJoinRules`・`ShapeFactory`・`PathCornerRules`・`PathSegmentKindRules`が使う | 消す:ソース | `js/shapes/Path.js` `SEGMENT_KIND_LINE`・`SEGMENT_KIND_SMOOTH`・`SEGMENT_KIND_BEZIER`（コード。使い手は各ファイルのimportの並びから読める） |  | 相違 |
| 12-1077 | 119「コンストラクタの第6引数は全区間へ当てる区間の種類」 | コンストラクタの第6引数は全区間の種類（既定は直線）または区間ごとの配列で、要素数は検証せず呼び出し側の責任 | 消す:ソース | `js/shapes/Path.js` `Path`（コンストラクタのJSDoc） |  |  |
| 12-1078 | 119「Phase 09-01b。要素数は」 | 区間ごとの配列をPhase 09-01bで足した記録 | 消す:経緯 |  |  |  |
| 12-1079 | 119「Phase 09-03aで要素は区間の指定」 | Phase 09-03aで配列の要素が区間の指定になった記録 | 消す:経緯 |  |  |  |
| 12-1080 | 119「（typedef`SegmentSpec`。」 | 区間の指定は`SegmentSpec`（種類の文字列か区間の値）で、`copySegment`が区間の写しの唯一の箇所（コンストラクタ・`toJSON`・`fromJSON`が使う） | 消す:ソース | 置き場は`Path.js`の1つしか考えられず2章の定義に当たらない。そのうえでソースに全部ある：`js/shapes/Path.js` `SegmentSpec`・`copySegment` |  |  |
| 12-1081 | 119「文字列の`'bezier'`・文字列の第6引数に」 | 文字列の`'bezier'`は渡さない（引っ張る点が無い） | 消す:ソース | `js/shapes/Path.js` `SegmentSpec` |  |  |
| 12-1082 | 119「**曲線の区間による分岐の置き場所**」 | 制御点は`#segmentControls`が求め、区間の種類による分岐はこの1か所。描画・当たり判定・範囲選択・塗りの内側・`toDrawElement`が共有する | 消す:ソース | 置き場は`Path.js`の1つしか考えられず2章の定義に当たらない。そのうえでソースに全部ある：`js/shapes/Path.js` `resolveSegmentControls`・`Path.#segmentControls` | PROJECT_ARCHITECTURE.md:379・408 |  |
| 12-1083 | 119「受理する区間の種類は`ACCEPTED_SEGMENT_KINDS`」 | 受理する区間の種類は`ACCEPTED_SEGMENT_KINDS`で、`fromJSON`の検証もこれ | 消す:ソース | `js/shapes/Path.js` `ACCEPTED_SEGMENT_KINDS` | PROJECT_ARCHITECTURE.md:411 |  |
| 12-1084 | 120「`hitTestHandle`の戻り値は`'vertex-<i>'`」 | `hitTestHandle`の戻り値は`'vertex-<i>'`か`null`で、番号の小さい順の先着1件 | 消す:ソース | `js/shapes/Path.js` `Path.hitTestHandle` |  |  |
| 12-1085 | 120「`move`ハンドルは持たない（本体のドラッグで移動）」 | `move`ハンドルは持たない（本体のドラッグで移動） | 消す:ソース | `js/shapes/Path.js` `Path.hitTestHandle` |  |  |
| 12-1086 | 120「`getVertexIndexForHandle`は`'vertex-<i>'`を」 | `getVertexIndexForHandle`は`'vertex-<i>'`を範囲内の番号へ解決し、それ以外は`null` | 消す:ソース | `js/shapes/Path.js` `Path.getVertexIndexForHandle` |  |  |
| 12-1087 | 120「`setVertex`は範囲外・整数でない番号では何もしない」 | `setVertex`は範囲外・整数でない番号では何もしない | 消す:ソース | `js/shapes/Path.js` `Path.setVertex` |  |  |
| 12-1088 | 120「`updateDraftEnd`は最後の頂点を動かす」 | `updateDraftEnd`は最後の頂点を動かす（`VectorModel.updateDraft`経由） | 消す:ソース | `js/shapes/Path.js` `Path.updateDraftEnd` |  |  |
| 12-1089 | 120「`getVertexHandleNames()`は頂点の数だけ」 | `getVertexHandleNames()`は頂点の数だけ`'vertex-0'`〜（頂点0個で`[]`） | 消す:ソース | `js/shapes/Path.js` `Path.getVertexHandleNames` |  |  |
| 12-1090 | 121「`hitTest`は`strokeWidth`を許容誤差に足さない。」 | `hitTest`は`strokeWidth`を許容誤差に足さない | 消す:ソース | `js/shapes/Path.js` `Path.hitTest` |  |  |
| 12-1091 | 121「閉じたパスは終点→始点の区間も描画・当たり判定・範囲選択の対象」 | 閉じたパスは終点→始点の区間も描画・当たり判定・範囲選択の対象 | 消す:ソース | `js/shapes/Path.js` `Path.hitTest`・`Path.intersectsRect`・`Path.draw` |  |  |
| 12-1092 | 122「曲線の区間は実施済み（Phase 09-01a）：」 | 曲線の区間を実施済み（Phase 09-01a）という記録 | 消す:経緯 |  |  |  |
| 12-1093 | 122「`hitTestFill`は`#fillPolygon`（曲線の区間を折れ線で近似した並び）」 | `hitTestFill`は`#fillPolygon`、`#tracePath`・`#someSegment`・`toDrawElement`も同じ制御点`#segmentControls`を使う | 消す:ソース | `js/shapes/Path.js` `Path.#fillPolygon`・`Path.#segmentControls` |  |  |
| 12-1094 | 122「区間の種類による分岐は`#segmentControls`の1か所」 | 区間の種類による分岐は`#segmentControls`の1か所で、4か所は結果を共有する側 | 消す:ソース | 置き場は`Path.js`の1つしか考えられず2章の定義に当たらない。そのうえでソースに全部ある：`js/shapes/Path.js` `resolveSegmentControls` | PROJECT_ARCHITECTURE.md:379・408 |  |
| 12-1095 | 122「Phase 09-03aで`'bezier'`を足したときもこの1か所だけ」 | Phase 09-03aで`'bezier'`を足したときもこの1か所だけという記録 | 消す:経緯 |  |  |  |
| 12-1096 | 122「**Phase 12-01で、`#segmentControls`の本体を」 | Phase 12-01で`#segmentControls`の本体を`resolveSegmentControls`へ移した記録 | 消す:経緯 |  |  |  |
| 12-1097 | 122「`data`＝`Path`のインスタンスか`toJSON()`の値」 | `resolveSegmentControls(data)`は`Path`か`toJSON()`の値を受け、角は`readCornerFlags(data)`、閉じているかは`data.closed === true`で読む | 消す:ソース | 置き場は`Path.js`の1つしか考えられず2章の定義に当たらない。そのうえでソースに全部ある：`js/shapes/Path.js` `resolveSegmentControls` | PROJECT_ARCHITECTURE.md:379・408 |  |
| 12-1098 | 122「（`#segmentControls()`は`return resolveSegmentControls(this);`だけ。」 | `#segmentControls()`は`resolveSegmentControls(this)`を返すだけで、分岐の唯一の箇所は`resolveSegmentControls`となり`PathVertexRules`が共有する | 消す:ソース | 置き場は`Path.js`の1つしか考えられず2章の定義に当たらない。そのうえでソースに全部ある：`js/shapes/Path.js` `Path.#segmentControls`・`resolveSegmentControls` | PROJECT_ARCHITECTURE.md:379・408 |  |
| 12-1099 | 122「計算・結果は今までとビット単位で同じ」 | 計算・結果は今までとビット単位で同じという記録 | 消す:経緯 |  |  |  |
| 12-1100 | 122「あわせて折れ線の近似の分割数」 | 折れ線の近似の分割数`SMOOTH_SEGMENT_SAMPLE_COUNT`（100）は`export`で、`PathVertexRules`が区間の上の最も近い位置の許容幅を`Path.hitTest`と同じ測り方で判定するため使う | 消す:ソース | `js/shapes/Path.js` `SMOOTH_SEGMENT_SAMPLE_COUNT` | PROJECT_ARCHITECTURE.md:408・412 |  |
| 12-1101 | 122「値・唯一の定義の箇所は変えていない」 | 分割数の値・唯一の定義の箇所は変えていないという記録 | 消す:経緯 |  |  |  |
| 12-1102 | 123「区間の要素数の不変条件は、頂点の追加・削除・」 | 区間の要素数の不変条件（開いたパス`n - 1`・閉じたパス`n`）を頂点の追加・削除・閉じる/開く操作で保つ | 消す:ソース | `js/shapes/Path.js` `Path`（クラスのJSDoc・コンストラクタ） |  |  |
| 12-1103 | 123「**`corners`も同じ**」 | `corners`も`points`と同じ並び・同じ要素数 | 消す:ソース | `js/shapes/Path.js` `Path`（`corners`プロパティのJSDoc） |  |  |
| 12-1104 | 123「`corners`は頂点のオブジェクトと別の配列のため」 | `corners`は頂点のオブジェクトと別の配列のため`setVertex`・`translate`・`updateDraftEnd`では失われない | 移す:JSDoc | `js/shapes/Path.js` `Path`（`corners`プロパティのJSDoc） |  |  |
| 12-1105 | 123「頂点の追加・削除はPhase 12-01で」 | 頂点の追加・削除がPhase 12-01で入った記録 | 消す:経緯 |  |  |  |
| 12-1106 | 123「`shapes/PathVertexRules`（規則）が新しい`Path`を組み立てる形」 | 頂点の追加・削除は`PathVertexRules`が新しい`Path`を組み立て、`points`・`segments`・`corners`を同じ並び・同じ要素数にそろえる（`Path`に追加・削除のメソッドは無い） | 移す:JSDoc | `js/shapes/PathVertexRules.js` `planVertexInsertion`（`planVertexRemoval`も同じ並びで組み立てる） |  |  |
| 12-1107 | 123「（`Path`に追加・削除のメソッドは足していない。」 | 追加・削除のメソッドを足していない・メソッド数が当時18で今は20という記録 | 消す:経緯 |  |  |  |
| 12-1108 | 124「**曲がり方を持つ区間（Phase 09-03a。2章`path`）**：」 | 曲がり方を持つ区間をPhase 09-03aで足した記録 | 消す:経緯 |  |  |  |
| 12-1109 | 124「区間は`{ kind: 'bezier', control1, control2 }`」 | 曲がり方を持つ区間は`{ kind: 'bezier', control1, control2 }`（絶対座標。頂点ではなくハンドルにならない） | 消す:ソース | `js/shapes/Path.js` `Path`（クラスのJSDoc） |  |  |
| 12-1110 | 124「`setVertex`は置き換える前との差を求めて」 | `setVertex`は差を求めて`#shiftControlsAt`を呼び、その頂点が始点の`'bezier'`の`control1`・終点の`control2`を同じだけ動かす | 消す:ソース | `js/shapes/Path.js` `Path.setVertex`・`Path.#shiftControlsAt` |  |  |
| 12-1111 | 124「（反対側は動かない・まっすぐにならない。」 | 反対側は動かない。`updateDraftEnd`も`setVertex`経由で同じ | 消す:ソース | `js/shapes/Path.js` `Path.#shiftControlsAt`・`Path.updateDraftEnd` |  |  |
| 12-1112 | 124「`translate`はすべての引っ張る点も動かす」 | `translate`はすべての引っ張る点も動かす | 消す:ソース | `js/shapes/Path.js` `Path.translate` |  |  |
| 12-1113 | 124「`fromJSON`は`control1`・`control2`のx・yが有限の数値の」 | `fromJSON`は`control1`・`control2`がx・yを有限の数値で持つオブジェクトかを検証する（エラー文） | 消す:ソース | `js/shapes/Path.js` `Path.fromJSON`（コード） |  |  |
| 12-1114 | 124「未知の区間の種類のエラー文は既存のテストの文面を保つため」 | 未知の区間の種類のエラー文は`ACCEPTED_SEGMENT_KINDS`から`'bezier'`を除いて作り、`'bezier'`は文面に挙がらない | 消す:ソース | `js/shapes/Path.js` `ACCEPTED_SEGMENT_KINDS` | PROJECT_ARCHITECTURE.md:411 |  |
| 12-1115 | 124「当時の18メソッドは増やしていない（今は20）。」 | メソッド数を増やしていないという記録 | 消す:経緯 |  |  |  |
| 12-1116 | 124「ファイル先頭の責務定義に曲がり方を持つ区間を含む。」 | ファイル先頭の責務定義に曲がり方を持つ区間を含む | 消す:ソース | `js/shapes/Path.js` ファイル先頭の責務定義 |  |  |
| 12-1117 | 124「作業データの版は当時の2のまま」 | 作業データの版が当時2のままで古いエディタではそのパスだけスキップされた記録 | 消す:経緯 |  |  |  |
| 12-1118 | 125「**角の点（Phase 09-02a。2章`path`）**：」 | 角の点をPhase 09-02aで足した記録 | 消す:経緯 |  |  |  |
| 12-1119 | 125「公開プロパティ`corners`（`boolean[]`。」 | 公開プロパティ`corners`は`points`と同じ要素数の`boolean[]`で、初めはすべて`false` | 消す:ソース | `js/shapes/Path.js` `Path`（`corners`プロパティのJSDoc） |  |  |
| 12-1120 | 125「コンストラクタの省ける第7引数`corners`」 | コンストラクタの省ける第7引数`corners`は保持せず写し、要素数を`points`にそろえ`true`以外は`false`、検証しない | 消す:ソース | `js/shapes/Path.js` `Path`（コンストラクタのJSDoc） |  |  |
| 12-1121 | 125「公開関数`readCornerFlags(data)`」 | `readCornerFlags(data)`は図形データから角の点の配列を新しく作り、キーが無ければすべて`false`。この読み方の唯一の箇所で、`Path.fromJSON`・`PathJoinRules`・`PathCornerRules`・`PathSegmentKindRules`が使う | 消す:ソース | 置き場は`Path.js`の1つしか考えられず2章の定義に当たらない。そのうえでソースに全部ある：`js/shapes/Path.js` `readCornerFlags`（JSDoc。使い手は各ファイルのimportの並び（コード）） | PROJECT_ARCHITECTURE.md:413 | 相違 |
| 12-1122 | 125「`#segmentControls`が`this.corners`を第4引数で渡すため」 | `#segmentControls`が`this.corners`を渡すため描画・当たり判定・範囲選択・塗りの内側・`toDrawElement`に角の点が反映される | 消す:ソース | `js/shapes/Path.js` `resolveSegmentControls` |  |  |
| 12-1123 | 125「`toJSON`は角の点が1つ以上あるときだけ」 | `toJSON`は角の点が1つ以上あるときだけ`segments`の直後に`corners`を出す | 消す:ソース | `js/shapes/Path.js` `Path.toJSON` |  |  |
| 12-1124 | 125「`fromJSON`は`segments`の検査の後に`corners`を検証する」 | `fromJSON`は`segments`の検査の後に`corners`を検証する（エラー文・キー無しは角なし） | 消す:ソース | `js/shapes/Path.js` `Path.fromJSON` |  |  |
| 12-1125 | 125「当時の18メソッドは増やしていない（今は20）。」 | メソッド数を増やしていないという記録 | 消す:経緯 |  |  |  |
| 12-1126 | 126「曲線のパス（`'smooth'`）は作業データに制御点を持たない」 | `'smooth'`の区間は作業データに制御点を持たず、頂点を動かすと形が自動で決まり直す | 消す:ソース | `js/shapes/Path.js` `Path`（クラスのJSDoc） |  |  |
| 12-1127 | 126「（頂点の選択・移動・微調整・整列・位置の数値入力は」 | 頂点の選択・移動・微調整・整列・位置の数値入力は既存の共通メソッドで働く | 消す:ソース | `js/shapes/Path.js` `Path`（クラスのJSDocの共通メソッド契約） |  |  |
| 12-1128 | 126「区間の直線⇔曲線の切り替えは実施済み」 | 区間の直線⇔曲線の切り替えをPhase 09-02bで実施した記録 | 消す:経緯 |  |  |  |
| 12-1129 | 126「＝`Path`のコードは変えていない」 | `Path`のコードは変えていないという記録 | 消す:経緯 |  |  |  |
| 12-1130 | 126「「曲線に」は`points`・`segments`・`corners`を同じ並びで増やし」 | 「曲線に」は`points`・`segments`・`corners`を同じ並びで増やし、「直線に」は`segments`の`kind`だけを書き換えた新しい`Path`を作る | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `planSegmentKindSwitch` |  |  |
| 12-1131 | 126「連なりの外の区間が変わらないことは」 | 連なりの外の区間が変わらないことは`PathSegmentKindRules.test.js`で確かめている | 消す:ソース | `test/shapes/PathSegmentKindRules.test.js`（近い題：`test/shapes/PathSegmentKindRules.test.js:287,296,306`の`it`「既に曲線の区間と隣り合っても隣の曲線の区間の制御点が変わらない」ほか） |  |  |
| 12-1132 | 127「書き出しの描画要素の`kind`は`'bezierPath'`」 | 書き出しの描画要素の`kind`は`'bezierPath'`、区間の種類は`'line'`・`'cubic'`で、作業データの`'smooth'`とは別の語彙 | 消す:ソース | `js/shapes/Path.js` `Path.toDrawElement`・`SEGMENT_KIND_BEZIER` |  |  |
| 12-1133 | 127「（Catmull-Romの規則を書き出しに出さない）」 | Catmull-Romの規則を書き出しに出さない（書き出しは3次ベジェの制御点） | 消す:ソース | `js/shapes/Path.js` `Path.toDrawElement` |  |  |
| 12-1134 | 127「新しい区間の種類で`bezierPath`でも表せなくなるときは」 | 新しい区間の種類で`bezierPath`でも表せなくなるときは、新しい`kind`と書き出し形式の版の判断（エンジンへの連絡票）が要る | 移す:JSDoc | `js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION` |  |  |
