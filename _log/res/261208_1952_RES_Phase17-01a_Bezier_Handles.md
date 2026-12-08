# RES: 作業計画・作業レポート (Phase 17-01a) : 曲線をヒゲの曲線にそろえる（その1：作業データの版8と移行・曲線のツール・曲線の図形と「角」のまとまりを消す）
* 参照元REQ: `./_log/req/261208_1821_REQ_Phase17-01_Bezier_Handles.md`

## 1. 作業目的
曲線をすべて、点から出るヒゲ（点`i`の前の区間の`control2`＝入る側、後の区間の`control1`＝出る側）で曲がり方を決める曲線にそろえ、頂点の選択でヒゲを引いて曲がり方を直せるようにする（REQ 要件1〜9）。

作業の量が大きいため、計画書を3本に分ける（REQ 作業手順4）。

| 計画書 | 中身 | 完了の時点でできていること |
| --- | --- | --- |
| **17-01a（本書）** | 点の種類の判定の置き場、作業データの版8と版7→8の移行、`quadratic`の読み替え、曲線のツールの作成途中と引き終え、曲線の図形（`Curve`）を消す、オプションバーの「角」のまとまりを消す、開発資料の反映 | 版7以前のファイル・ブラウザ内の記録・前の版のJSが同じ見た目のまま開き、すべての曲線が`'bezier'`の区間になって読み込まれる。曲線のツールで引き終えた線は`'bezier'`の区間のパスになる。曲線の図形と「角」のまとまり（`#option-corner-group`）は無い。点の種類の判定（`js/shapes/BezierHandle.js`の`isSmoothAnchor`）がある。**図形クラス・規則には`'smooth'`の区間と`corners`がまだ残る**（手で書いた版8のデータの`'smooth'`は読める）。ヒゲはまだ画面に出ない |
| 17-01b | `'smooth'`の区間と角の印`corners`を図形クラス・規則・資料から消す（点の削除のつなぎ方の新しい決まり、点の追加・分割・閉じる・結合でのヒゲと点の種類） | 版8で`'smooth'`は読めないデータになる。図形クラス・規則は`'line'`と`'bezier'`だけを扱う。持ち越し事項の確認のテストがある |
| 17-01c | ヒゲを出す・つかむ・引く（頂点の選択のモード） | 要件3のとおりヒゲを引いて曲がり方を直せる |

分け目は「データと今の操作をヒゲの曲線にそろえる（17-01a・17-01b）」と「ヒゲの画面の操作を足す（17-01c）」。17-01aと17-01bの分け目は、開発資料のimportの表の列挙（`PathCornerEditor`）を17-01aの最終タスクで直すため、`PathCornerEditor`を消すタスクを17-01aの実装の最後に置く所にある（2章「各タスクの終わりの検査」）。

## 2. アーキテクチャ設計

### 曲線・角の点に触れている箇所の一覧（REQ 作業手順2の1つ目）
`js/`・`test/`・`tools/`・`guide/OZVE_GUIDE.md`・`index.html`を`smooth`・`SEGMENT_KIND_SMOOTH`・`Curve`・`'curve'`・`corners`・`readCornerFlags`・`computeSmoothSegmentControls`・`CornerState`・`option-corner`で探した結果（2026-12-08、本書の作成時）。`CornerState`は0件。`tools/`は0件（`tools/check-ozve.js`は版の数を持たず`FileContentReader`へ任せるため、版8を変えずに扱える＝触れない）。
扱いの語：**消す**／**置き換え**＝ヒゲの曲線に置き換える／**移行**＝移行（版7→8）で使う／**作成途中**＝今回の曲線のツールの作成途中で使う／**触れない**。タスクの「a-」は本書、「b-」は17-01b、「c-」は17-01cのタスク番号。

**js/shapes/**

| 箇所 | 中身 | 扱い | タスク |
| --- | --- | --- | --- |
| `Path.js` 8行（import `computeSmoothSegmentControls`） | 点を通る曲線の式の読み込み | 消す | b-5 |
| `Path.js` 38〜42行 `SEGMENT_KIND_SMOOTH` | `'smooth'`の定義 | 消す | b-5 |
| `Path.js` 51〜57行 `SMOOTH_SEGMENT_SAMPLE_COUNT`のJSDoc | 「打った点の曲線の区間」「`Curve`の分割数とは別」の文 | 置き換え（JSDocの文だけ。名前は変えない＝`PathVertexRules`とテストのimportを動かさない） | a-7（`Curve`の文）・b-5（打った点の曲線の語） |
| `Path.js` 59〜65行 `ACCEPTED_SEGMENT_KINDS` | 受理する種類に`'smooth'` | 消す（`'smooth'`を除く） | b-5 |
| `Path.js` 67〜70行 区間の指定の型 | `'smooth'`の文字列の指定 | 置き換え | b-5 |
| `Path.js` 105〜115行 `readCornerFlags` | 角の印の読み方 | 消す | b-5 |
| `Path.js` 117〜135行 `resolveSegmentControls` | `'smooth'`の引っ張る点を式で求める分岐 | 置き換え（`'bezier'`の区間の値を返すだけ） | b-5 |
| `Path.js` 145〜165行 クラスのJSDoc | 区間の種類・角の点の説明 | 置き換え | b-5 |
| `Path.js` 181〜210行 コンストラクタ | `segmentKind`の`'smooth'`の説明・引数`corners`・`this.corners` | 消す | b-5（プロパティ）・b-6（引数） |
| `Path.js` 605〜608行 `toDrawElement`のJSDoc | `'smooth'`は`'cubic'`で書く・角の点が反映される | 置き換え | b-5 |
| `Path.js` 656〜670行 `toJSON` | `corners`を出す | 消す | b-5 |
| `Path.js` 683〜744行 `fromJSON` | `'smooth'`の受理・`corners`の検証・エラー文`'line'・'smooth'` | 消す（エラー文は`'line'・'bezier'`） | b-5 |
| `Path.js` 750〜771行 `createTransformed` | `corners`を渡す・`'smooth'`の制御点の説明 | 消す | b-5 |
| `ShapeGeometry.js` 135〜170行 `computeSmoothSegmentControls`・先頭の責務の「曲線の区間の形の決め方」 | 点を通る曲線の式（角の印つき） | 消す。式は**移行**（a-2で`DocumentSerializer`の非公開関数へ、角の印・隣の区間の扱いを含めて写す）と**作成途中**（a-3で`PathJoinRules`の非公開関数へ、角の印なしの形で写す）で使う | b-5 |
| `ShapeGeometry.js` `quadraticBezierPoint`・先頭の責務の「2次ベジェ曲線の点」 | 使うのは`Curve.js`だけ | 消す | a-7 |
| `Curve.js`（全体） | 曲線の図形 | 消す。2次→3次の式は**移行**（a-2で`DocumentSerializer`と`DrawElementReader`へ） | a-7 |
| `PathCornerRules.js`（全体） | 角の印の切り替え | 消す | a-8 |
| `PathSegmentKindRules.js`（全体） | 区間の直線⇔曲線の切り替え | 消す | a-8 |
| `PathJoinRules.js` 62〜87行 `isDrawnLineShape`・`isJoinableLine` | `'curve'`を結合できる線に入れる | 消す（`'curve'`の条件と文） | a-7 |
| `PathJoinRules.js` 89〜95行 `SegmentChain` | `corners`の並び | 消す | b-2 |
| `PathJoinRules.js` 97〜120行 `segmentKindsOf`・`segmentSpecsOf`のJSDoc | `PathSegmentKindRules`が使う・今の曲線は`chainSourceOf`を通す | 置き換え（コメント） | a-8・a-7 |
| `PathJoinRules.js` 122〜166行 `chainSourceOf`の`'curve'`の分岐 | 2次→3次の式 | 消す（式は移行で使う＝a-2で写す） | a-7 |
| `PathJoinRules.js` `arcChainSourceOf` | 弧を`'bezier'`の区間2つで読む | 触れない（弧の頂上のヒゲは一直線＝なめらかな点） | — |
| `PathJoinRules.js` `endpointVertexIndexOf`・`lineEndpointOf`の今の曲線の文 | 今の曲線の端点の番号 | 消す | a-7 |
| `PathJoinRules.js` 236〜280行 `chainOf`・`reverseChain` | 角の印の並べ替え・端の点を偽にする | 消す（角の印の扱い） | b-2 |
| `PathJoinRules.js` `classifyJoin`〜`canCloseByMergingEnds`のJSDoc・`corners`の受け渡し | 角の点を保つ・今の曲線・なめらかな輪 | 置き換え（今の曲線の文はa-7、角の点の文と受け渡しはb-2） | a-7・b-2 |
| `PathJoinRules.js` 528〜640行 `extendWithPoints`・`planCloseWithPoints`・`planJoinWithPoints`・`planDrawnLineJoin` | 足す区間の種類を1つの文字列で受ける（曲線のツールなら`'smooth'`） | 置き換え（描いた線の点だけから求めた区間の値の並びを受ける） | a-3 |
| `PathJoinRules.js` 645〜740行 `buildLineOrPath`・`drawnSegmentKind`・`buildDrawnDraft`・`addDrawnPoint`・`removeLastDrawnPoint`・`buildFinishedDrawnLine` | 作成途中・引き終えた線が`'smooth'`の区間 | 作成途中（作成途中の線は`'bezier'`の区間で、引っ張る点を点を通る曲線の式で毎回求め直す。引き終えた線も描いた点だけから求めた`'bezier'`） | a-3 |
| `PathVertexRules.js` 9・12行（import `SEGMENT_KIND_SMOOTH`・`readCornerFlags`） | — | 消す | b-3 |
| `PathVertexRules.js` 34行 輪郭の元の型の`corners` | — | 消す（`PathSplitRules.pieceToPath`が`outlineSourceOf`の`corners`を読むため、分割のタスクで除く） | b-4 |
| `PathVertexRules.js` 126〜140行 `outlineSourceOf`の`'curve'` | 今の曲線の読み替え | 消す（139行の`corners`の写しはb-4） | a-7・b-4 |
| `PathVertexRules.js` 163行 `outlineVertexIndexOf`の`'curve'` | 今の曲線の番号の読み替え | 消す | a-7 |
| `PathVertexRules.js` 230行 `projectOntoCurve` | 3次ベジェへの射影（名前の`Curve`は3次ベジェの意味） | 触れない | — |
| `PathVertexRules.js` 271行 コメント（`Curve.hitTest`との比較） | — | 置き換え（コメント） | a-7 |
| `PathVertexRules.js` 331〜382行 `planVertexInsertion` | `'smooth'`×2に分ける分岐・角の点の挿入・`'curve'`の種別の検査（343行） | 置き換え（`'smooth'`の分岐と角の点はb-3、`'curve'`はa-7） | a-7・b-3 |
| `PathVertexRules.js` 400〜421行 `connectRun` | 混ざれば`'smooth'`でつなぐ | 置き換え（前後のヒゲを残してつなぐ。要件4） | b-3 |
| `PathVertexRules.js` 431〜447行 `buildRemovedPath` | 角の点の並び | 消す | b-3 |
| `PathVertexRules.js` 496行 `buildRemovedCurve`・528〜539行の`'curve'`の分岐 | 今の曲線の点の削除 | 消す | a-7 |
| `PathVertexRules.js` 先頭の責務の`PathSegmentKindRules` | — | 置き換え（コメント） | a-8 |
| `PathSplitRules.js` 5行（import `readCornerFlags`）・213〜219行 `pieceToPath` | 角の印・`'smooth'`の端の扱い | 置き換え（区間の値を写すだけ） | b-4 |
| `PathSplitRules.js` 67行 `collectEntries`の`'curve'` | — | 消す | a-7 |
| `PathSplitRules.js` の`PathSegmentKindRules`のコメント | — | 置き換え（コメント） | a-8 |
| `EndpointSnapRules.js` 44〜49行 `isSnapDrawShapeType` | ツールの種別`'curve'`（曲線のツール） | 触れない（図形のデータの種別ではない） | — |
| `EndpointSnapRules.js` の今の曲線のコメント | — | 置き換え（コメント） | a-7 |
| `VertexSnapRules.js` 94〜97行 `isVertexSnapDrawStartShapeType` | ツールの種別`'curve'` | 触れない | — |
| `VertexSnapRules.js` の今の曲線のコメント | — | 置き換え（コメント） | a-7 |
| `Rect.js` 133・293行 | `Curve`と比べるコメント | 置き換え（コメント） | a-7 |

**js/core/・js/edit/・js/palette/・js/io/・js/main.js**

| 箇所 | 中身 | 扱い | タスク |
| --- | --- | --- | --- |
| `core/ShapeFactory.js` 35行（import `Curve`）・66行の`fromJSON`・117行の戻り値の型・先頭の手順の「5つの図形クラス」「2次ベジェの点」 | 曲線の図形の復元 | 消す（`'curve'`は読み込めない種別。4つの図形クラス） | a-7 |
| `core/ShapeFactory.js` 38行（import `SEGMENT_KIND_SMOOTH`）・47行・66行の`create`・56〜58行 | 曲線のツールの作成途中を`'smooth'`のパスで作る | 作成途中（`PathJoinRules`の作成途中の線の口で作る） | a-3 |
| `core/UnitSnapRules.js` 63行 | `Curve`を作らないコメント | 置き換え（コメント） | a-7 |
| `core/OptionBarGroupRules.js` | まとまりのキー`'corner'`・頂点の選択の`['position','corner','split']` | 消す | a-8 |
| `core/KeyboardShortcuts.js` 3・349・354・393行 | 「今当たるのは角のまとまりのチェックボックス」 | 置き換え（コメント。今は当たる部品が無い） | a-8 |
| `core/FocusKeyYieldRules.js` 47行 | 同上 | 置き換え（コメント） | a-8 |
| `core/VectorModel.js` 1216行 | `PathCornerEditor`の置き換えの説明 | 置き換え（コメント） | a-8 |
| `core/VertexTargetRules.js` 9・22行 | `PathCornerRules`・`PathSegmentKindRules`・`PathCornerEditor`と同じ形 | 置き換え（コメント） | a-8 |
| `core/CanvasManager.js` 282〜518行・`core/RotationRules.js`・`core/OpacityLayerRenderer.js`・`main.js` 299行の`corners` | 外枠の4つの角 | 触れない | — |
| `core/CursorShapeRules.js`・`core/UnderlayDragRules.js`の`'corner'` | 下絵の角のハンドル | 触れない | — |
| `edit/PathCornerEditor.js`（全体） | 角・区間の切り替えの編集操作 | 消す | a-8 |
| `palette/OptionBarCornerGroup.js`（全体） | 「角」のまとまりのUI部品 | 消す | a-8 |
| `palette/OptionBarSplitGroup.js` 28行 | `OptionBarCornerGroup`を引くコメント | 置き換え（コメント） | a-8 |
| `main.js` 59・61行（import）・947〜1003行（配線）・1216行（出す・隠す）・1518行（同期） | 「角」のまとまり | 消す | a-8 |
| `io/DocumentSerializer.js` 29行 `CURRENT_DOCUMENT_VERSION`・`MIGRATIONS` | 版7 | 移行（版8と`migrateVersion7To8`） | a-2 |
| `io/DocumentSerializer.js` 288行 `DocumentData`の`corners` | 角の点があれば`corners` | 消す | b-5 |
| `io/DrawElementReader.js` 170行 | 「角（`corners`）は推し量らない・なめらかにつなぎ直さない」 | 置き換え（コメント） | a-2 |
| `io/DrawElementReader.js` 192〜198行 `convertQuadratic` | `quadratic`→曲線の図形 | 置き換え（同じ形のパス。2次→3次の式はここに置く＝描画要素の読み替え） | a-2 |
| `io/CodeExporter.js` 163・173行（`DRAW_SOURCE`の`quadraticCurveTo`・`bezierCurveTo`） | 書き出したJSの`draw` | 触れない（書き出し形式の版7は`quadratic`を持ったまま。前の版のJSも同じ`draw`で描く） | — |
| `io/SpriteSerializer.js`の`quadratic`の範囲（検索語には当たらない） | 書き出し形式の`quadratic` | 触れない（同上。新しく`quadratic`を出す図形は無くなる） | — |

**index.html・guide/OZVE_GUIDE.md**

| 箇所 | 中身 | 扱い | タスク |
| --- | --- | --- | --- |
| `index.html` 1202〜1210行（CSS `.option-corner-label`・`#option-corner-toggle`）・1542〜1546行（`#option-corner-group`のHTML） | 「角」のまとまり | 消す | a-8 |
| `index.html` ツールバーの幅の見積もりのコメント（頂点の選択 ≈ 378px） | 角のまとまりの106px | 置き換え（約255px） | a-8 |
| `guide/OZVE_GUIDE.md` 51・77行（本文の版の数）・88・668・1175行（例の`version`） | 版7 | 移行（版8へ） | a-2 |
| `guide/OZVE_GUIDE.md` 225行（`corners`）・229行（`smooth`）・254〜280行（3.7節と例）・285行（3.8の`smooth`） | 点を通る曲線と角の点 | 消す（点の種類がヒゲの向きで決まること・版7以前のファイルが開けることを書く） | b-5 |
| `guide/OZVE_GUIDE.md` 287行（3.8の`curve`） | 曲線の図形も読める | 置き換え（版7以前の`curve`は開くとパスになる。版8では読めない） | a-7 |
| `guide/OZVE_GUIDE.md` 1023・1024・1147行・9.4.1節 | 描画の命令文の`quadraticCurveTo`・2次→3次の式 | 触れない（外のAIが命令文を書き直すときの式で、今も正しい） | — |

**test/**

| 箇所 | 扱い | タスク |
| --- | --- | --- |
| `test/shapes/Curve.test.js` | 消す | a-7 |
| `test/shapes/PathCornerRules.test.js`・`test/shapes/PathSegmentKindRules.test.js`・`test/edit/PathCornerEditor.test.js`・`.items.test.js`・`.segmentSwitch.test.js` | 消す | a-8 |
| `test/core/OptionBarGroupRules.test.js`の`'corner'` | 置き換え（期待値から除く） | a-8 |
| `test/edit/CanvasFileOperations.elements.test.js`・`InsertTarget.flow.test.js`・`ShapeOpacity.rebuild.flow.test.js`（`PathCornerEditor`を使う）、`test/io/DocumentSerializer.roundtrip.test.js`・`test/io/SpriteSerializer.test.js`・`test/shapes/FillGradient.inheritance.test.js`・`test/shapes/PathVertexRules.insert.test.js`・`.select.test.js`（`PathSegmentKindRules`・`PathCornerRules`を使う） | 置き換え（消すファイルを使わない形に） | a-8 |
| `Curve`を「種類の違う図形の例」として使うテスト（`new Curve(`は全体で142か所。`new Curve(`か`Curve.fromJSON(`を含む行は`grep -c`で164行で、うち`test/shapes/Curve.test.js`の66行はa-7で消し、a-8で消すテスト3本（`test/shapes/PathCornerRules.test.js`・`test/shapes/PathSegmentKindRules.test.js`・`test/edit/PathCornerEditor.segmentSwitch.test.js`）の4行はa-7で`Curve`のケースを消すだけ、`test/core/ShapeFactory.test.js`・`test/io/DocumentSerializer.errors.test.js`の各1行は下の行（a-7）、`test/io/FileContentReader.elements.test.js`の1行と、`test/io/SpriteRoundTrip.test.js` 162行・`test/io/DrawElementReader.compound.test.js` 238行の各1行はa-2（下の「`Curve`を書き出して`source`無しで読む・版1の`source`で読むケース」の行）。各行のタスクの欄の数は`grep -c`の行数で、そのうち曲線の図形の読み方そのものを確かめる所（下の行）はa-7に残す）：`test/core/`と`test/edit/` | 置き換え（同じ点の`'bezier'`の区間1つの開いたパス） | a-4（`test/core/{CompoundPathRules,ThumbnailRenderer,VertexHandleRules,VertexTargetRules}`の5行、`test/edit/{CanvasFileOperations,EndpointSnapper,PathJoiner,PathJoiner.close,PathVertexEditor,PathVertexEditor.items,StylePanelRules}`の9行） |
| 同上：`test/io/` | 置き換え（同上） | a-5（`test/io/{CodeExporter,CodeExporter.compound,DocumentSerializer.roundtrip,FileContentReader,SpriteRoundTrip,SpriteSerializer,SpriteSerializer.compound,SpriteSerializer.items,SpriteSerializer.strokeTips}`の37行。`SpriteRoundTrip` 162行・`DrawElementReader.compound` 238行はa-2で済む。`FileContentReader` 314行は`Curve`のままa-2で版1の期待値だけを直し、a-5で置き換える） |
| 同上：`test/shapes/` | 置き換え（同上） | a-6（`test/shapes/{EndpointSnapRules,FillGradient.inheritance,FillGradient.shapes,OutlineMethods,PathJoinRules,PathJoinRules.close,PathSplitRules.segments,PathSplitRules.split,PathVertexRules.insert,PathVertexRules.locate,PathVertexRules.remove,PathVertexRules.select,StrokeCapJoin,VertexSnapRules}`の38行） |
| 曲線の図形の読み方そのものを確かめるテスト（`test/core/ShapeFactory.test.js`の`'curve'`の復元、`test/io/DocumentSerializer.errors.test.js`・`.shapeElements.test.js`の`curve`、各規則のテストの今の曲線の分岐） | 消すか「版8で`'curve'`が読めない」のテストに置き換え | a-7 |
| `test/io/DocumentSerializer.migration.test.js` 29・127行（版1の`curve`）・66〜93行・253〜258行（29行の版1の`curve`を使い、移行の後の形と比べるケース。29行の`curve`を含む版1の図形一式`makeVersion1Shapes`を読み、移行の後の`toJSON()`と深く比べる） | 移行（版8では`path`になる期待値に） | a-2 |
| `test/io/DrawElementReader.test.js`の`quadratic`（178〜190行）、`test/io/FileContentReader.elements.test.js`の`Curve`を`source`無しで書き出して読む所（100行の`sampleShapes`の`Curve`を書き出した`quadratic`の要素を読むため、138行の種別の期待値`'curve'`・140行の`toJSON()`の比べ・146行の書き出し直した`elements`の比べが落ちる。このファイルに`quadratic`の文字は無い） | 置き換え（パスになる期待値に） | a-2 |
| `Curve`を書き出して`source`無しで読む・版1の`source`で読むケース（a-2の読み替え・移行で`'curve'`が`'path'`になって落ちる）：`test/io/SpriteRoundTrip.test.js`（162行の`buildShapeCases`の「今の曲線」の項。309〜315行の`exportAndRead`が`source`を消して読むため、364〜372行・389〜399行の往復と374〜387行（380行）の種別の期待値`'curve'`が落ちる）、`test/io/DrawElementReader.compound.test.js`（234〜250行。77〜80行の`exportModule`が`source`を消し、`Curve`を含む複合パスを読み戻して`elements`を深く比べる）、`test/io/FileContentReader.test.js`（381〜409行。314行の`sampleFilledShapes`の`Curve`を版1の`source`で読み、`shape.toJSON()`と深く比べる） | 移行（読み替え・移行の後のパスを期待値に） | a-2 |
| 版の値`7`を書いたテスト（`test/check/SpriteCheckInspector.test.js` 122行、`test/edit/{ItemStateEditor,PathSplitEditor.items,PathVertexEditor.items,TransformInputEditor}`、`test/io/DocumentSerializer.{collapsed,compound,items,migration,opacity,roundtrip}`、`test/io/SpriteSerializer{,.items,.source,.visibility}`の各`.test.js`）と、版8を「現行版より大きい版」として全体失敗にするケース（`test/io/DocumentSerializer.compound.test.js` 130〜132行・`.items.test.js` 346〜350行・`.migration.test.js` 386〜389行） | 移行（現行版の期待値は8。版7の入力として読ませる所は7のまま。全体失敗にする版は9） | a-2 |
| 曲線のツール・作成途中の`'smooth'`を確かめるテスト（`test/shapes/PathJoinRules.test.js`の作成途中の線、`test/shapes/PathJoinRules.close.test.js`の`planDrawnLineJoin`（197〜202行。曲線のツールの作成途中の線として`new Path(…, 'smooth')`を`drawn`に渡し、閉じる区間の種類`['bezier', 'bezier', 'smooth']`を期待する）、`test/edit/EndpointSnapper*.test.js`、`test/core/ShapeFactory.test.js`の`create('curve')`、`test/core/VectorModel.replaceDraft.test.js`） | 作成途中（`'bezier'`の作成途中・引き終えた形の期待値に） | a-3 |
| `'smooth'`・`corners`を形の入力に使うだけのテスト（`test/io/CodeExporter.gradient.test.js` 12・170行、`test/io/SpriteSerializer.source.test.js` 74・109行、`test/edit/CanvasFileOperations.source.test.js` 55・195・196行、`test/io/{DocumentSerializer.roundtrip,SpriteSerializer,SpriteRoundTrip,CodeExporter}`、`test/shapes/{FillGradient.inheritance,StrokeCapJoin,OutlineMethods}`ほか） | 置き換え | b-1 |
| `'smooth'`・`corners`のふるまいそのものを確かめるテスト（`test/shapes/{Path,ShapeGeometry,PathJoinRules,PathJoinRules.close,PathVertexRules.*,PathSplitRules.*}`） | 置き換え・消す | b-2（`PathJoinRules`・`PathJoinRules.close`）・b-3（`PathVertexRules.*`。`PathVertexRules.locate`の`outlineSourceOf`の`corners`の写しのケースはb-4）・b-4（`PathSplitRules.*`）・b-5（`Path`・`ShapeGeometry`） |
| ツールの種別`'curve'`を使い、a-3で変える作成途中の線・続けて引く線を通るテスト（`test/core/VectorModel.items.test.js`・`test/edit/CanvasFileOperations.export.test.js`は`ShapeFactory.create('curve', …)`・`startDraft(…, 'curve')`で作成途中の線を作る。`test/edit/EndpointSnapper.vertexSnap.test.js`は描き始めの吸い付きにツールの種別`'curve'`を渡し、続けて引く線の口も通る（a-3の対象の`./test/edit/EndpointSnapper.*.test.js`に入る）） | 作成途中（落ちるものの期待値を直す） | a-3 |
| ツールの種別`'curve'`（`test/core/{VectorModel.style,ItemAttributeRules}`、`test/shapes/Line.test.js` 286・354行） | 触れない | — |
| 偽の`ctx`のメソッド名の`quadraticCurveTo`・`bezierCurveTo`（`test/core/CompoundPathRenderer`・`test/io/CodeExporter.{assembly,clip,folderOpacity,gradient,opacity}`・`test/shapes/{FillGradient,StrokeCapJoin}.agreement`） | 触れない | — |
| 外枠の`corners`（`test/core/RotationRules.test.js`・`ScaleHandleRules.test.js`）・下絵の`'corner'`（`test/core/UnderlayDragRules.test.js`・`CursorShapeRules.test.js`） | 触れない | — |

### ヒゲの値が通る道筋（REQ 作業手順2の2つ目）
「点の種類」は要件2の判定（`BezierHandle.isSmoothAnchor`）の答え。

| 道筋 | ヒゲ（引っ張る点）をどう扱うか | 点の種類が保たれるか | タスク |
| --- | --- | --- | --- |
| 作業データの読み書き（版8） | `Path.toJSON`・`fromJSON`が`'bezier'`の区間の`control1`・`control2`（ワールド座標の絶対座標）をそのまま書き・読む。`'smooth'`・`'curve'`・`corners`は持たない | 保たれる（値がそのまま往復する） | b-5 |
| 作業データの読み書き（版7以前からの移行） | `migrateVersion7To8`が`'smooth'`の区間を、今の式（角の印・隣の区間の種類・閉じたパスの折り返しを含む）で求めた引っ張る点を持つ`'bezier'`にし、`corners`を除き、曲線の図形を頂点2つ・`'bezier'`1つのパスにする（2次→3次の式）。フォルダの中も同じ | v7で両側とも`'smooth'`・角の印なしだった点は、求めた2本のヒゲが同じ長さで反対向きの一直線（入る側＝点−d、出る側＝点＋d）になり、なめらかな点になる。角の印の点・`'bezier'`や直線とのつなぎ目・開いた線の端は、今の画面どおり角（一直線にならない。偶然一直線ならなめらかと判定される。形は同じ） | a-2 |
| 書き出し（描画要素`bezierPath`） | `toDrawElement`が`'bezier'`の区間を`cubic`の`control1`・`control2`に入れる（今と同じ）。曲線の図形が無くなるため`quadratic`は出なくなる（書き出し形式の版7は変えない） | 関係なし（書き出しは形だけ） | — |
| 描画要素からの組み立て（`DrawElementReader`） | `cubic`は`'bezier'`の区間へそのまま写す（今と同じ）。`quadratic`は同じ形のパス（2次→3次の式）にする | 書き出し→組み立てでヒゲの値がそのまま戻るので保たれる（`source`入りのJSは作業データの往復） | a-2 |
| 描画・当たり判定・範囲選択・塗りの内側 | `resolveSegmentControls`が区間の引っ張る点を返し、描画は`bezierCurveTo`、当たり・範囲選択・塗りの内側は`cubicBezierPoint`の100分割（今と同じ）。ヒゲの線は当たり・範囲選択の対象にならない（ヒゲの先の当たりは17-01cで頂点の選択のモードの押下だけに足す） | 読むだけで変えない | b-5（`'smooth'`の分岐を消す） |
| 頂点の移動・矢印キーの微調整 | `setVertex`がその点につながる`'bezier'`の区間の、その点の側の引っ張る点を同じだけ動かす（今の`#shiftControlsAt`）。前後のほかの区間は変わらない。矢印キーも`setVertex`・`translate` | 動かした点のヒゲは向き・長さが変わらないので保たれる。隣の点は自分のヒゲが変わらないので保たれる | 変えない |
| 変形（拡大縮小・回転・反転・位置と大きさの欄） | `createTransformed`がヒゲも同じアフィン変換で写す（今と同じ）。位置と大きさの欄も`createTransformed`・`translate` | アフィン変換は一直線と反対向きを保つ（せん断・縦横で違う倍率でも）ので保たれる。許容の角度は変換で少し広がり得る（5章） | 変えない |
| 点の追加（ダブルクリック） | 曲線の区間は`splitCubicBezier`（de Casteljau）でその位置で2つに分ける。足した点のヒゲは一直線、前後の点の向き側のヒゲは同じ向きで短くなる。直線の区間は直線2つ | 足した点：曲線の区間ならなめらか、直線の区間なら角。前後の点：ヒゲの向きが変わらないので保たれる | b-3 |
| 点の削除 | 消した点にかかる区間がすべて直線なら直線の区間、それ以外は1つの`'bezier'`の区間にし、残る前の点の出る側のヒゲ（前の区間が直線なら長さ0＝前の点の座標）と後の点の入る側のヒゲ（同じく長さ0＝後の点の座標）をそのまま使う | 前後の点の反対側のヒゲが変わらないので、元の向きのヒゲが残れば保たれる。直線の側が長さ0のヒゲになった点は角のまま | b-3 |
| 分割・区間の削除 | 残る区間の値（ヒゲ）をそのまま写す | 切った点は端になり角（片側のヒゲだけ）。残る点は保たれる。閉じ直すと元のヒゲに戻るので元の種類に戻る（持ち越し【Phase12-02】(b)） | b-4 |
| 閉じる・結合 | 区間の値をそのまま写す（逆順は`reverseSegmentSpec`で2つの引っ張る点を入れ替える）。まとめた端点は、残る点の座標と相手の区間の引っ張る点のまま。間を埋める区間は直線 | つないだ点は両側のヒゲのとおり（要件4。間を埋める直線の側はヒゲなしで角） | b-2（角の印を消す） |
| 描き足し・続けて引く線がつながる | 描き足した区間・間を埋める区間は、曲線のツールなら描いた点だけから点を通る曲線の式で求めた`'bezier'`の値、直線のツールなら直線。相手の線の区間は変えない | 描いた線の途中の点はなめらか。つないだ点は両側のヒゲのとおり | a-3 |
| 作成途中の置き換え | 作成途中の線（曲線のツール）は全区間`'bezier'`で、打った点＋付いてくる線の先から点を通る曲線の式で毎回求め直す（`replaceDraft`）。引き終えると、打った点だけから求め直した値の図形にする | 作成途中は判定しない。引き終えた線は上の行のとおり | a-3 |
| 複合パス・切り抜き | 中の図形のヒゲをそのまま描く・内側の判定に使う（`CompoundPathRules`・`ClipGroupRules`は変えない） | 変えない | 変えない |
| 吸い付き・スナップ | 吸い付き（結合する吸い付き・吸い付くだけ）の対象は点だけで、ヒゲの先は対象にならない。点を吸い付かせて動かすとヒゲも一緒に動く（`setVertex`）。ヒゲを引くときは吸い付かず、スナップだけが効く（17-01c） | 点の移動では保たれる。ヒゲを引くのは要件3のとおり変える | c-2・c-4 |
| コピーと貼り付け・複製・取り消しとやり直し | `DocumentSerializer.serialize`・`deserialize`（現行版はマイグレーションを通らない）と履歴のスナップショットで、ヒゲの値をそのまま写す | 保たれる | 変えない |
| PNG出力 | 書き出したJSの`draw`（`bezierCurveTo`）で描く。範囲は`SpriteSerializer`の`#computeBounds`の`bezierPath`の範囲 | 関係なし | 変えない |

### 要件1: データの形（本書の範囲：版8・版7→8の移行・`quadratic`の読み替え・曲線の図形を消す）
*   **ヒゲの持ち方**：今の`'bezier'`の区間の`control1`・`control2`をそのまま使う（データの形は足さない）。点`i`の入る側＝前の区間（閉じたパスの点0は最後の区間）の`control2`、出る側＝後の区間（閉じたパスの最後の点は最後の区間）の`control1`。直線の区間の側の点にはヒゲが無い。この決まりはa-1で`js/shapes/BezierHandle.js`の先頭のJSDocに書く（ヒゲを読むのはこのファイル）。
*   **版8**（a-2）：`CURRENT_DOCUMENT_VERSION`を8にし、`MIGRATIONS`に`7: migrateVersion7To8`を足す。`MIGRATIONS`のJSDocの「版を追加する手順」に従う（`guide/OZVE_GUIDE.md`の版の数と例を含む）。
*   **`migrateVersion7To8(doc)`**（a-2。`DocumentSerializer.js`の非公開関数。`shapes/`をimportしない）：
    *   要素を再帰でたどる（`type: 'group'`で`children`が配列なら中も移す。今の`migrateVersion5To6`などと同じたどり方）。引数を書き換えず、新しいオブジェクトを返す。
    *   `type: 'path'`：`corners`のキーを除く。`'smooth'`の区間を、今の`ShapeGeometry.computeSmoothSegmentControls`と`Path.readCornerFlags`・`resolveSegmentControls`の式をそのまま写した非公開関数（角の印・隣の区間が`'smooth'`かどうか・閉じたパスの折り返しを含む。式を変えない）で求めた`{ kind: 'bezier', control1, control2 }`にする。`'line'`・`'bezier'`の区間はそのまま写す。式に要る値（`points`が有限の座標の配列・`segments`が配列で数が合う・各区間がオブジェクト・`corners`が無いか点と同じ数の真偽値の配列）がそろわない要素はそのまま残す（読めないデータは今までどおり`fromJSON`が断る）。
    *   `type: 'curve'`：`points`が有限の座標3つなら、`{ ...元のキー（type・pointsを除く）, type: 'path', points: [始点, 終点], closed: false, segments: [{ kind: 'bezier', control1: 始点 + (制御点 − 始点)·2/3, control2: 終点 + (制御点 − 終点)·2/3 }] }`にする（計算の順は今の`chainSourceOf`と同じく「差に2を掛けてから3で割る」）。そろわなければそのまま残す。
    *   ほかの要素はそのまま写す。
    *   **旧版の知識の置き場**：点を通る曲線の式（角の印つき）と2次→3次の式は、移行の中だけに置く（図形クラス・規則には置かない）。今の式の写しが`ShapeGeometry`と並ぶのは17-01bのb-5で`ShapeGeometry`の式を消すまで。
*   **`quadratic`の読み替え**（a-2。`DrawElementReader.convertQuadratic`）：`points`が3点でなければErrorを投げ（今まで`Curve.fromJSON`が断っていたのと同じく、その要素は読み飛ばし）、3点なら上と同じ式の開いたパス（頂点2つ・`'bezier'`1つ）の図形データにする。点の値の検証は今どおり`ShapeFactory.fromJSON`に任せる。
*   **曲線の図形を消す**（a-4〜a-7）：`Curve.js`を消し、`ShapeFactory`の`'curve'`の項の`fromJSON`を`null`（作業データでは読めない種別）にする。`ShapeFactory.fromJSON`は`fromJSON`が`null`の種別をErrorにする（文：`作業データでは読めない図形種別です: curve`のように、今の「未知の図形種別です」と区別する）。`'curve'`の項はツール（`create`）として残す（ツールの種別・ボタン・キーは変えない）。`ShapeRegistryEntry`の型・先頭の手順の文も直す。
*   **書き出し形式**：版（7）と描画要素は変えない。曲線の図形が無くなるので、`quadratic`を出す図形は無くなる（`SpriteSerializer`・`CodeExporter`の`quadratic`の扱いは前の版のJSのために残す）。
*   **資料**：a-2で`guide/OZVE_GUIDE.md`の版の数（2.1・2.6）と例の`version`（3か所）を8にする。a-7で3.8の`curve`の文を直す。`smooth`・`corners`の説明・例を消し、点の種類と版7以前のファイルのことを書くのは17-01bのb-5（その時点まで`'smooth'`が読めるため、例を残しても`test/io/FileContentReader.guide.test.js`は通る）。

### 要件2: 点の種類（なめらか・角）（本書の範囲：判定の置き場）
*   **置き場**：新しい共通の関数のファイル`js/shapes/BezierHandle.js`（a-1）。`shapes/`の共通の関数（`ShapeGeometry`などと同じ種類）として置き、何もimportしない（17-01cで`Path.js`がこのファイルをimportするため、`Path.js`をimportしない＝循環を作らない）。
*   **口**：`isSmoothAnchor(data, index)`（`data`は`{ points, closed, segments }`＝パスの`toJSON()`の形。`segments`が無い図形データは常に偽）。ヒゲがある区間は「`control1`・`control2`を持つ区間の値」で読む（区間の種類の語`'bezier'`の定義は`Path.js`が持ち、このファイルはimportしないため、語を比べず引っ張る点の有無で読む。版8では引っ張る点を持つのは`'bezier'`の区間だけ）。
*   **判定**：両側にヒゲがあり、2本とも長さが`ZERO_HANDLE_LENGTH`より長く、入る側のヒゲ（点→入る側の先）と出る側のヒゲ（点→出る側の先）のなす角と180°の差が`SMOOTH_ANGLE_TOLERANCE_DEGREES`以下なら真（なめらか）。それ以外（片側だけ・直線の区間・長さ0・一直線でない・開いた線の端）は偽（角）。
*   **許容の値と理由**（ソースのコメントに書く）：
    *   `SMOOTH_ANGLE_TOLERANCE_DEGREES = 0.5`：外のAIが手で書いた値・小数第2位までに丸めた値（座標の誤差0.005）でも、ヒゲの長さが約1.2以上なら一直線とみなせる。0.5°以下の折れは画面で見分けられない。移行で求めたヒゲ・de Casteljauで分けたヒゲは計算の誤差（1e-12程度）しか持たない。
    *   `ZERO_HANDLE_LENGTH = 1e-9`（ワールド座標の長さ）：引っ張る点が点と同じ位置のヒゲ（点の削除で直線の側にできるヒゲ）を、`setVertex`の足し引きの誤差があっても長さ0とみなすため。
*   要件3のヒゲを引く操作（17-01c）とテストがこの関数を呼ぶ。ほかで点の種類を判定しない（判定を写さない）。

### 要件5: 今の曲線のツール（a-3）
*   **作成途中の持ち方**：作成途中の線（曲線のツール）は、全区間が`'bezier'`の開いたパスで、引っ張る点は`PathJoinRules`の非公開関数`drawnCurveSegments(points, closed)`（角の印なしの一様なCatmull-Romの式：区間`Pk→Pk+1`で`control1 = Pk + (Pk+1 − 前)/6`・`control2 = Pk+1 − (次 − Pk)/6`。前・次が無い端は`2Pk − Pk+1`・`2Pk+1 − Pk`の折り返し、閉じたときは1周を折り返す）で、打った点＋付いてくる線の先から作るたびに求め直す。作成途中の値は常に版8の正しいデータ（`'bezier'`）なので、どこに渡っても`'smooth'`は出ない。
*   点を通る曲線の式は、作成途中の見た目と引き終えた形を作るこの関数だけに置く（REQの例外）。`ShapeGeometry.computeSmoothSegmentControls`は呼ばない（17-01bで消す）。
*   **作成途中の口**：
    *   描き始め：`ShapeFactory`の`'curve'`の`create`は、`PathJoinRules`の新しい口`createDrawnCurve(x1, y1, x2, y2)`（頂点2つ・`'bezier'`の区間1つ。引っ張る点は`drawnCurveSegments`で求める）を呼ぶ。`ShapeFactory`の対応表の注記（56〜58行）を直す。
    *   付いてくる線の先：新しい口`moveDrawnTip(drawn, point)`（作成途中の線の末尾の頂点を`point`にした作成途中の線を組み立て直す。直線のツールなら今の`setVertex`と同じ形、曲線のツールなら引っ張る点を求め直す）。`EndpointSnapper`に`moveDrawnLineTip(point)`を足し（`model.replaceDraft(moveDrawnTip(作成途中の図形, point))`）、`InputTracker.handleMouseMove`の線を引いている途中の分岐（今の1183行`this.model.updateDraft(lineEnd.x, lineEnd.y)`）を`this.#snapAssist.moveDrawnLineTip(lineEnd)`に替える。`InputTracker`の`EndpointSnapAssist`の型と`NO_SNAP_ASSIST`（何もしない）に足す。直線・曲線のツールの別は`PathJoinRules`だけが作成途中の線の区間の種類から読む（`InputTracker`・`EndpointSnapper`へツールの種別を渡さない、今の決まりのまま）。
    *   点を打つ・最後の点を消す（`addDrawnPoint`・`removeLastDrawnPoint`）：今と同じ頂点の並びで組み立て直し、曲線のツールなら引っ張る点を求め直す（点を打つたびに前の区間の曲がりも描き直す見た目が保たれる）。
    *   `drawnSegmentKind`：作成途中の線の最後の区間の種類（`'line'`＝直線のツール、`'bezier'`＝曲線のツール）。曲線のツールの作成途中の線は`'bezier'`の区間だけを持つ、という約束をJSDocに書く。
*   **引き終え**：
    *   `buildFinishedDrawnLine(drawn, closed)`：打った点（付いてくる線の先を除く）だけから`drawnCurveSegments(points, closed)`で求めた区間の図形にする。閉じたときは1周を折り返して求める（始点もなめらか。今のJSDocのとおり始点付近の形は閉じる前と少し変わる）。開いたまま点2つなら今のまま`Line`。
    *   `planDrawnLineJoin`（描き足し・閉じる・つながる）：描いた線の点`D0..Dn`（`drawn`の点）から区間の値`s1..sn`（`sk`は`Dk−1→Dk`。曲線のツールなら`drawnCurveSegments(D, false)`、直線のツールなら`'line'`）を作り、今の1つの種類の文字列の代わりに区間の値を渡す。
        *   向きの決まり：区間の値は「つなぐ端点から描いた線を外へたどる向き」で作り（描き終えの側から足すときは`reverseSegmentSpec`で逆向き）、結果のパスの先頭の側（`'start'`）へ足すときはパスの向きが逆になるので、さらに`reverseSegmentSpec`で逆にする。描き足す点・閉じる区間・間を埋める区間のすべてにこの決まりを当てる。
        *   `extendWithPoints(shape, end, points, specs, tolerance)`：点ごとに区間の値を受ける。端点と重なって足さない点の区間の値は捨てる（次の点の区間の値はそのまま使う。端点の差は許容距離以内）。
        *   `planCloseOf`・`planCloseWithPoints`・`planJoinAt`・`planJoinWithPoints`：閉じる区間・間を埋める区間に、上の決まりで向きを合わせた描いた線の区間の値を渡す（`buildClosedPath`・`buildJoinedPathAt`・`buildExtendedPath`の区間の種類の引数は、`Path`のコンストラクタへそのまま渡るため今も区間の指定（文字列か区間の値）を受けられる。JSDocの型を直す）。
        *   相手の線の区間は変えない（`assembleOpenPath`のまま）。開いたまま終えたとき`drawn`が`Line`になる場合（点2つ）も、`drawnKindSource`で曲線のツールと分かれば点2つから求める（直線の形の`'bezier'`）。
    *   作成途中の値が保存・書き出し・取り消しの記録・コピーに出ないこと：作成途中の線はモデルの図形の並びに入らず、引き終えると上の口で打った点だけから作り直した図形に置き換わってから`commitDraft`・`replaceShape`される（今の`EndpointSnapper`の手順のまま）。作成途中の値そのものも版8の`'bezier'`なので、仮に出ても読めないデータにはならない。
*   **その後の点の移動**：引き終えた線は`'bezier'`の区間なので、`setVertex`の追従のまま（前後の曲がりは描き直さない）。
*   直線のツールは今のまま（`moveDrawnTip`は`Line`・直線の区間のパスの末尾の頂点を動かすだけ。今の`updateDraftEnd`と同じ結果）。
*   **吸い付きの補助を注入しないとき（`NO_SNAP_ASSIST`）の経路**（対処しない。理由をa-3で`NO_SNAP_ASSIST`のJSDocに書く）：
    *   経路：`NO_SNAP_ASSIST.isDrawingLine()`は常に偽なので、曲線のツールでも`InputTracker.handleMouseMove`は線を引いている途中の分岐に入らず、下の分岐の`this.model.updateDraft(end.x, end.y)`（今の1190行）→`VectorModel.updateDraft`→`Path.updateDraftEnd`→`setVertex(最後の点)`を通る。クリックは`commitDrawnLine`が偽を返すので、作成途中の図形をそのまま`commitDraft`する（今の2クリックの直線と同じ手順。`buildFinishedDrawnLine`を通らない）。a-3の後はこの作成途中の線が`'bezier'`なので、引っ張る点を求め直さない。
    *   結果：`VectorModel.startDraft`は`ShapeFactory.create(type, x, y, x, y)`（始点に重なった2点）で作るので、`createDrawnCurve`の引っ張る点は2つとも始点になり、`setVertex`は終点の側の`control2`だけを同じだけ動かす。確定する図形は（`setVertex`が終点の側の`control2`を差分だけ一緒に動かすので）`control1`＝始点・`control2`＝終点の`'bezier'`の区間1つのパスで、形は始点と終点を結ぶ直線（今の`'smooth'`の点2つのパスの見た目と同じ）。版8の正しいデータで、`'smooth'`は出ない。
    *   対処しない理由：本番では`main.js`が`EndpointSnapper`を補助として注入するので、テストの外では通らない。`InputTracker`を補助なしで作る所も無い（`new InputTracker`は`js/main.js`の1か所だけで、`EndpointSnapper`を渡す。`test/`には無い。`InputTracker`にはテストを置かない）。`Path.updateDraftEnd`に作成途中の線の引っ張る点を求め直す処理を足すと、点を通る曲線の式が`PathJoinRules`の外（図形クラス）へ出る（旧版の知識を図形クラスに残さない決まりに反する）。結果のデータは版8として正しく、形も直線で崩れない。

### 要件6: オプションバーの「角」のまとまりを消す（a-8）
*   消すファイル：`js/palette/OptionBarCornerGroup.js`、`js/edit/PathCornerEditor.js`、`js/shapes/PathCornerRules.js`、`js/shapes/PathSegmentKindRules.js`と、それぞれのテスト。
*   `index.html`：`#option-corner-group`のHTMLと`.option-corner-label`・`#option-corner-toggle`・`.option-corner-text`のCSSを消し、ツールバーの幅の見積もりのコメント（頂点の選択 ≈ 16＋位置154＋17＋分割68 ≈ 255px。ほかのツールの行は変わらない）を直す。
*   `main.js`：import 2つ・配線（947〜1003行）・`optionBarCornerGroup.setVisible(visibility.corner)`（1216行）・`syncOptionBarCornerGroup()`の呼び出しと定義（1518行ほか）を消す。
*   `core/OptionBarGroupRules.js`：`OPTION_BAR_GROUP_KEYS`の`'corner'`と、頂点の選択の`['position', 'corner', 'split']`の`'corner'`を消す。
*   コメントだけ直すファイル：`core/KeyboardShortcuts.js`・`core/FocusKeyYieldRules.js`（checkbox・colorのinputは今は1つも無い。判定は残す）、`core/VectorModel.js`、`core/VertexTargetRules.js`（共有するのは`PathVertexEditor`・`PathSplitEditor`の2つになる。「3つ目の写しを作らない」の文を合わせる）、`palette/OptionBarSplitGroup.js`、`shapes/PathVertexRules.js`・`PathSplitRules.js`・`PathJoinRules.js`の`PathSegmentKindRules`・`PathCornerRules`を引く文。
*   このタスクの後、点を角にする操作は17-01cの「`Alt`を押しながらヒゲを引く」だけになる（17-01cまでは無い）。

### 要件7・8（本書で見るもの）
*   要件7：版7以前の作業データ・ブラウザ内の記録・`source`入りの前の版のJSは`DocumentSerializer.deserialize`の移行を通る（a-2）。`source`の無いJSは`DrawElementReader`（`cubic`は今どおり、`quadratic`はa-2）を通る。どれも同じ見た目になる（移行のテストで引っ張る点の値を数で比べる）。
*   要件8【Phase11-06a】：JSから組み立てた曲線（`cubic`→`'bezier'`）は、ヒゲの曲線として要件2の点の種類で扱われる（17-01cでヒゲを引いて直せる）。本書では形を変えない。結果は17-01cで5章に書く。【Phase09-03a】【Phase12-02】は17-01bで扱う。

### 各タスクの終わりの検査（`node --test`・`node tools/check-rules.js`・画面が開くこと）
*   どのタスクも、終わりで`node --test`が全件合格し、画面が開く（消すファイルを使う所・テストは同じタスクで直す）。
*   import の向きは増えない（`core/ShapeFactory → shapes/PathJoinRules`は表の`js/core/ -> js/shapes/ 出元だけ: ShapeFactory`に入る。`shapes/`内・`edit/EndpointSnapper → shapes/`・`core/`内は今の表のとおり）。
*   **a-8の後だけ、`node tools/check-rules.js`が落ちる**：`js/edit/PathCornerEditor.js`を消すと、開発資料のimportの表の`js/edit/ -> js/core/`・`js/edit/ -> js/shapes/`の行の`出元だけ:`の`PathCornerEditor`が「列挙が古い: 出元だけ: のファイル js/edit/PathCornerEditor.js が無い」（2件）になる。個別のタスクでは資料を書き換えられないため、最終タスクa-9で直す。a-8の後の検査でこの2件のほかに違反が出たら、a-8の誤りとして直す。これを1回に抑えるため、`PathCornerEditor`を消すタスクを実装の最後に置いた。
*   **発注者の決定（2026-12-08）**：a-8（`PathCornerEditor.js`などを消すタスク）の後に`node tools/check-rules.js`が1回だけ落ちることを、発注者が認めた。条件：落ちる違反が、開発資料のimportの表の`PathCornerEditor.js`を挙げている2行（`js/edit/ -> js/core/`・`js/edit/ -> js/shapes/`）の「列挙が古い」の2件だけであること。a-8では検査の出力を詳細作業内容に書き、この条件を満たすことを示す。a-9（開発資料の反映）の後は終了コード0に戻す。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/shapes/`（図形ドメイン・図形をまたぐ規則・共通の関数）、`./js/io/`（作業データ形式・描画要素の読み替え）、`./js/core/`（図形種別の対応表・入力・オプションバーの規則）、`./js/edit/`（続けて引く線の手順・消す編集操作）、`./js/palette/`（消すUI部品）、`./js/main.js`、`./index.html`、`./guide/OZVE_GUIDE.md`、`./test/`
*   **関連する論理クラス**:
    *   新規：`BezierHandle`（`shapes/`の共通の関数。ヒゲの読み方と点の種類の判定）
    *   変更：`DocumentSerializer`（版8・`migrateVersion7To8`）、`DrawElementReader`（`convertQuadratic`）、`PathJoinRules`（作成途中の線・描いた線の区間の値・今の曲線の分岐を消す）、`PathVertexRules`・`PathSplitRules`（今の曲線の分岐を消す）、`ShapeFactory`（`'curve'`の`create`・`fromJSON`）、`EndpointSnapper`（`moveDrawnLineTip`）、`InputTracker`（線の先の追従の呼び先）、`OptionBarGroupRules`、`main.js`、`index.html`
    *   削除：`Curve`、`PathCornerRules`、`PathSegmentKindRules`、`PathCornerEditor`、`OptionBarCornerGroup`

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：
    *   `shapes/`：図形種別ごとのデータ保持・描画・当たり判定・図形データとの相互変換。図形クラス／図形クラスなどが使う共通の関数（ShapeGeometry・ShapeDataValidation・StrokePosition・StrokeCapJoin・FillGradient）／図形をまたぐ規則（shapes/ の外から使う）の3種類を置く。座標はワールド座標。基底クラスは無い。
    *   `core/`：横断的な処理・状態を持たない規則の関数・状態を持つ設定と表示専用の状態のクラス・状態を持たないレンダラー。
    *   `edit/`：io/・core/ の機能を組み合わせて図形一式を扱う手順。DOM・図形種別の分岐・図形固有のプロパティ名・操作モードを知らず、InputTracker に依存しない。状態を持つ依存は注入で受け取る。
    *   `io/`：作業データ形式の変換・スプライトの組み立て・開く／インポートの中身の判別ほか。
    *   `palette/`：自己完結するUI部品。オプションバーのまとまりごとに1ファイル。
    *   import の表（変えない。a-8の後だけ`PathCornerEditor`の列挙が古くなり、a-9で直す）：`js/edit/ -> js/core/ 出元だけ: …PathCornerEditor…`、`js/edit/ -> js/shapes/ 出元だけ: PathJoiner EndpointSnapper PathCornerEditor PathVertexEditor PathSplitEditor`、`js/io/ -> js/io/ js/core/`、`js/core/ -> js/shapes/ 出元だけ: ShapeFactory`、`js/shapes/ -> js/shapes/`、`js/palette/ -> なし`。`main.js`は`shapes/`をimportしない。
*   **責務の持ち主（同 2章）**：
    *   作業データの形式とその版 → `js/io/DocumentSerializer.js` だけ（版・移行・旧版の知識はここ。描画要素の読み替えは`DrawElementReader`）。
    *   スプライトデータ形式の識別子とその版 → `js/io/SpriteSerializer.js` だけ（変えない）。
    *   画面の配置の値 → `index.html`の`:root`・`body`だけ（幅の見積もりのコメントを直すだけ）。
    *   オプションバーのまとまりの出す・隠す → `js/core/OptionBarGroupRules.js`の`resolveOptionBarGroupVisibility`だけ（`main.js`・`palette/`・`index.html`は結果を当てるだけ）。
    *   再描画・UI同期のきっかけ → `js/main.js`の`renderCurrentState`と各`sync*`関数だけ。
    *   線を含む外枠の求め方 → `js/io/SpriteSerializer.js`の`#computeBounds`だけ（変えない）。
*   **各ファイルの先頭の責務定義（抜粋）**：
    *   `Path.js`：パス（頂点の並びと閉じているか・区間の並び・角の点を持つ線）のデータ保持・描画・当たり判定・図形データとの相互変換・描画要素への変換・変形を当てた新しい図形の生成。
    *   `ShapeGeometry.js`：図形クラスが共通に使う幾何の計算・点へのアフィン変換・パスの曲線の区間の形の決め方（制御点）。
    *   `PathJoinRules.js`：線の結合の規則（閉じる・2本の結合・描き足し・吸い付いた端点での計画）と、直線・曲線のツールで続けて引く作成途中の線の点の並びの規則（足す区間の種類は作成途中の線のもの。点2つの開いた線は直線）。表示倍率・モデル・履歴・DOM・操作モードを知らない。
    *   `PathVertexRules.js`：線・パスの輪郭の元への読み替えと、頂点の追加・削除の規則。モデル・履歴・選択・操作モード・表示倍率・DOM・idの形式・ハンドル名の形式を知らない。
    *   `PathSplitRules.js`：分割と区間の削除で切れる点・消える区間を決め、分かれた線と元の行を引き継ぐ1本を組み立てる規則と押せるかの判定。
    *   `ShapeFactory.js`：図形種別一覧の正本と、種別に応じた生成・図形データからの復元の振り分け。`shapes/`のみをimportする。`try/catch`を持たない。
    *   `DocumentSerializer.js`：作業データ形式のシリアライズ・デシリアライズと旧版からのマイグレーション。図形単位の変換は`ShapeFactory`・図形クラスへ委譲する。
    *   `DrawElementReader.js`：描画要素1つを図形データへ変換する規則（描画要素→図形データの知識はここだけ）。図形データの検証は`ShapeFactory.fromJSON`に任せる。
    *   `EndpointSnapper.js`：吸い付きの照会と、吸い付いた端点での描き足し・結合・閉じる操作、続けて引く線の点を打つ・最後の点を消す・終える操作のモデルへの反映を、規則に従って行う手順。DOMに触れない。
    *   `InputTracker.js`：ユーザー入力のModel・ビュー変換への反映とカーソルの適用（判定は規則の関数へ渡す）。`edit/`をimportしない（吸い付きの補助は注入）。
    *   `VectorModel.js`：図形・選択・作成中図形などの状態管理と更新通知。作成中の図形を作る・置き換えるのは`startDraft`と`replaceDraft`だけ。
    *   `OptionBarGroupRules.js`：オプションバーのまとまりの一覧と、今のツールから出すまとまりを求める規則。
    *   `main.js`：インスタンス化・依存の注入・イベントバインドと決められた順の呼び出し。判定ロジック・作業データの中身の解釈は持たない。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   **1章 層の地図の`shapes/`の行**：共通の関数の列挙に`BezierHandle`を足す（「（ShapeGeometry・ShapeDataValidation・StrokePosition・StrokeCapJoin・FillGradient・BezierHandle）」）。（a-1）
*   **1章 importの表**：`js/edit/ -> js/core/`と`js/edit/ -> js/shapes/`の行の`出元だけ:`から`PathCornerEditor`を除く（ファイルを消すため）。（a-8）
*   **2章 責務の持ち主**：1行足す。案「点の種類（なめらか・角）の判定（点の両側のヒゲの向きから決める） → `js/shapes/BezierHandle.js` の `isSmoothAnchor` だけ（ほかはこれを呼ぶ）」。理由：ヒゲを引く操作・点の追加・テストなど、どこにでも書けてしまい、許容の値が2か所に分かれると判定が食い違って壊れる概念で、REQが1か所に置くことを求めている。（a-1）

## 3. タスクリスト
各タスクの作業内容の最後の3項目（JSDocの確認・詳細作業内容の記入・開発資料の更新予定の追記）は、REQの「タスクごとの作業」で、どのタスクでも行う。

*   [x] タスク1: 点の種類の判定の置き場（`BezierHandle.js`）を作る（要件2）
    *   **監査** : あり（新しい判定の持ち主と許容の値）
    *   **対象ファイル** :
        *   `./js/shapes/BezierHandle.js` :（新規）
        *   `./test/shapes/BezierHandle.test.js` :（新規）
    *   **作業内容** :
        *   先頭に責務（パスのヒゲ＝点の両側の曲がり方を持つ区間の引っ張る点を読み、点の種類を判定する共通の関数。点の種類の判定の唯一の箇所）を3行以内で書く。importは持たない（`Path.js`をimportしない理由＝17-01cで`Path.js`から使うため循環を作らない、を書く）。
        *   先頭のJSDocに、ヒゲの持ち方（点`i`の入る側＝前の区間の`control2`、出る側＝後の区間の`control1`、閉じたパスの折り返し、直線の区間の側はヒゲなし、ヒゲがある区間は`control1`・`control2`を持つ区間の値で読むこと）を書く。
        *   定数`SMOOTH_ANGLE_TOLERANCE_DEGREES = 0.5`・`ZERO_HANDLE_LENGTH = 1e-9`（非公開）を置き、値と理由（2章 要件2）をJSDocに書く。
        *   `export function isSmoothAnchor(data, index)`を作る（2章 要件2の判定。引数を書き換えない。`segments`が無い・`index`が範囲外なら偽）。点の入る側・出る側のヒゲを読む非公開の関数を置く（17-01cで同じファイルの関数が使う）。
        *   テスト：反対向きの一直線（長さが違ってもなめらか）、許容の内（0.4°）・外（0.6°）、同じ向き（折り返し）は角、片側が直線の区間、片側が長さ0、開いた線の端（点0・最後の点）、閉じたパスの点0と最後の点（折り返し）、`segments`の無い図形データ。
        *   JSDoc（責務・関数・定数・引数・戻り値）の記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク1を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定：共通の関数の列挙・責務の持ち主の1行）。

*   [x] タスク2: 作業データの版8と版7→8の移行・`quadratic`の読み替え（要件1・7・9）
    *   **監査** : あり（作業データの形と版の変更・移行）
    *   **対象ファイル** :
        *   `./js/io/DocumentSerializer.js` :（更新）
        *   `./js/io/DrawElementReader.js` :（更新）
        *   `./guide/OZVE_GUIDE.md` :（更新。版の数と例の`version`だけ）
        *   `./test/io/DocumentSerializer.migration.test.js` :（更新）
        *   `./test/io/DrawElementReader.test.js`・`./test/io/FileContentReader.elements.test.js` :（更新）
        *   `./test/io/SpriteRoundTrip.test.js`・`./test/io/DrawElementReader.compound.test.js`・`./test/io/FileContentReader.test.js` :（更新。`Curve`を書き出して`source`無しで読む・版1の`source`で読むケースだけ。2章の一覧の同じ名前の行）
        *   版の値`7`を書いたテスト（2章の一覧の「版の値`7`を書いたテスト」の行のファイル。`./test/check/SpriteCheckInspector.test.js`を含む）:（更新。落ちるものだけ）
    *   **作業内容** :
        *   `CURRENT_DOCUMENT_VERSION`を8にし、そのJSDoc・`DocumentData`の型の「現行版7」「シリアライズは常に現行版の7」を8にする。
        *   `migrateVersion7To8`と、今の点を通る曲線の式を写した非公開関数（角の印つき。式を変えない）・2次→3次の非公開関数を足す（2章 要件1）。JSDocに、移す中身（`'smooth'`→`'bezier'`・`corners`を除く・曲線の図形→パス・フォルダの中・そろわない要素はそのまま・引数を書き換えない）と、旧版の知識をここに閉じる理由を書く。
        *   `MIGRATIONS`に`7: migrateVersion7To8`を足し、JSDocの「現時点の登録」に版7→版8を書く。
        *   `DrawElementReader.convertQuadratic`を、3点でなければErrorを投げ、同じ形の開いたパスの図形データを返すように変える。170行のコメント（角は推し量らない・なめらかにつなぎ直さない）を、組み立てた曲線はヒゲの曲線で点の種類はヒゲの向きで決まる、という今の形に直す。
        *   `guide/OZVE_GUIDE.md`：2.1の`version`の値・2.6の「現行版（7）」・例の`"version": 7`（88・668・1175行）を8にする（ほかの文は変えない）。
        *   テスト（`DocumentSerializer.migration.test.js`）：版7の作業データで、開いたパスの`'smooth'`の連なり（角の印1つを含む）・閉じたパスの全区間`'smooth'`・`'line'`・`'smooth'`・`'bezier'`が混ざったパス・曲線の図形・フォルダの中（入れ子）を移し、区間ごとの引っ張る点の値が期待値と一致すること（期待値は座標を6の倍数・3の倍数にした例で今の式を手で計算した数のリテラルで書く。作業中に、同じ例で今の`Path`（`'smooth'`）の`resolveSegmentControls`の値と一致することを確かめてからリテラルを決める。この確かめはテストに残さない）、`corners`のキーが残らないこと、移した図形が`ShapeFactory.fromJSON`で読めること、引数を書き換えないこと（移す前の写しと深く比べる）、そろわない要素はそのまま残ること、版1の`curve`（29・127行）が版8でパスになること。29行の版1の`curve`を使い、移行の後の形と比べるケース（66〜93行・253〜258行。`makeVersion1Shapes`を読み、移行の後の`toJSON()`を`expectedAfterVersion3(data[i])`・`data`と深く比べる）は、`curve`の位置（番号1）の期待値を、版7→8の移行の後の同じ形のパス（同じid・同じ線の色と太さ・頂点2つ・`'bezier'`の区間1つ・引っ張る点は2/3の式の値）に直す（ほかの図形の期待値は変えない）。
        *   テスト（`DrawElementReader`・`FileContentReader.elements`）：`quadratic`が開いたパス（頂点2つ・`'bezier'`1つ、引っ張る点が2/3の式の値）になること、3点でない`quadratic`が読み飛ばされること。`FileContentReader.elements.test.js`は`quadratic`を直接書かず、100行の`Curve`を`source`無しで書き出した`quadratic`の要素を読むので、138行の種別の期待値（番号1を`'path'`に）・140行の`toJSON()`の比べ（番号1は同じ形のパスの`toJSON()`と比べる）・146行の書き出し直した`elements`の比べ（番号1は`bezierPath`になる）を直す。
        *   版の値`7`の期待値（現行版として書き出した値。`test/check/SpriteCheckInspector.test.js` 122行の`sourceVersion`を含む）を8に直す。版7の入力として読ませる所は7のまま残し、移行を通って読めることを確かめる形にする。版8を「現行版より大きい版」として全体失敗にするケース（`DocumentSerializer.compound.test.js` 130〜132行・`.items.test.js` 346〜350行・`.migration.test.js` 386〜389行）は、版9を全体失敗にする形に直す（`.migration`は「版8は読め、版9は全体失敗」）。テスト名の版の数も合わせる。
        *   `migrateVersion7To8`は、オブジェクトでない要素（`null`など）・`shapes`が配列でない作業データ・`children`が配列でないフォルダもそのまま写す（`migrateVersion6To7`と同じ扱い）。版7以前の不正なデータの結果（読み飛ばし・全体失敗）を変えないため（`test/io/DocumentSerializer.items.test.js`の`doc(4, [null, …])`、`.compound.test.js`の`children: null`などが、変えずに通ること）。
        *   `Curve`の往復を確かめるケースの期待値を、読み替え・移行の後のパスに直す（2章の一覧の「`Curve`を書き出して`source`無しで読む・版1の`source`で読むケース」の行。同じ形のパス＝頂点2つ・`'bezier'`の区間1つ・引っ張る点は2/3の式の値）：
            *   `test/io/SpriteRoundTrip.test.js`：162行の`buildShapeCases`の「今の曲線」の項の`Curve`を、同じ点の同じ形のパスに替える（この項は364〜372行・389〜399行の往復で、組み立てた図形の`draw`（`bezierCurveTo`）と書き出したJSの`draw`（`quadraticCurveTo`）・書き出し直した`elements`（`bezierPath`と`quadratic`）を比べるため、`Curve`のままでは読み替えの後に成り立たない。タスク5の置き換えをこの項だけ前に行う。項の名前も直す）。380行の種別の期待値の`'curve'`を`'path'`にする。568行の`Curve`（端・角が要素→図形データ→図形で戻ること）は、読み替えの後もパスの`strokeCap`・`strokeJoin`として戻るので変えない（タスク5の対象）。`quadratic`がパスになる読み替えそのものは`DrawElementReader.test.js`・`FileContentReader.elements.test.js`で確かめる。
            *   `test/io/DrawElementReader.compound.test.js`：234〜250行の`c`（`Curve`）を同じ形のパスに替える（このケースは複合パスの書き出し→読み戻し→書き出し直しで`elements`・`bounds`が同じことを確かめるもので、元の図形が曲線の図形であることは確かめていない。`c`が`Curve`のままだと、読み戻した中の図形がパスになり`elements`の`quadratic`が`bezierPath`に変わる）。替えた後に`Curve`のimportが使われなくなれば外す。99〜107行の`quadratic`の輪郭のケース（`fillColor`だけを見る）は読み替えの後も通るので変えない。
            *   `test/io/FileContentReader.test.js`：314行の`sampleFilledShapes`の`Curve`は残し（現行版の`source`で読む357〜379行のケースは変えずに通る）、版1の`source`で読む381〜409行の2つのケースの期待値のうち、`Curve`の位置（番号5）の要素だけを、同じid・同じ線の色と太さ・`fillColor: null`の同じ形のパスの`toJSON()`にする（版1→版8の移行で`curve`がパスになることを、ここでも確かめる形）。
        *   `node --test`の全件合格（`test/io/FileContentReader.guide.test.js`を含む）を確かめる。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク2を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定なし）。

*   [x] タスク3: 曲線のツールの作成途中と引き終えをヒゲの曲線にする（要件5）
    *   **監査** : あり（新しい作成途中の持ち方・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/shapes/PathJoinRules.js` :（更新）
        *   `./js/core/ShapeFactory.js` :（更新。`'curve'`の`create`と注記だけ）
        *   `./js/edit/EndpointSnapper.js` :（更新）
        *   `./js/core/InputTracker.js` :（更新。線を引いている途中の追従の呼び先と`EndpointSnapAssist`・`NO_SNAP_ASSIST`だけ）
        *   `./test/shapes/PathJoinRules.test.js`・`./test/shapes/PathJoinRules.close.test.js` :（更新）
        *   `./test/edit/EndpointSnapper.test.js`ほか`./test/edit/EndpointSnapper.*.test.js` :（更新。落ちるもの・足すもの）
        *   `./test/core/ShapeFactory.test.js`・`./test/core/VectorModel.replaceDraft.test.js` :（更新。落ちるものだけ）
        *   `./test/edit/CanvasFileOperations.export.test.js`（`makeShape('curve', …)`＝`ShapeFactory.create('curve', …)`と`updateDraftEnd`で曲線のツールの作成途中の線を作る）・`./test/core/VectorModel.items.test.js`（`ShapeFactory.create('curve', 0, 0, 5, 5)`を`replaceDraft`に渡す・`makeShape('curve')`＝`startDraft(…, 'curve')`）:（更新。落ちるものだけ）
    *   **作業内容** :
        *   `PathJoinRules`に非公開関数`drawnCurveSegments(points, closed)`を足す（2章 要件5の式。JSDocに、作成途中の見た目と引き終えた形のためだけに使う点を通る曲線の式であること、角の印を持たないこと、ほかで使わないことを書く）。
        *   `createDrawnCurve(x1, y1, x2, y2)`・`moveDrawnTip(drawn, point)`を足し、`buildDrawnDraft`・`addDrawnPoint`・`removeLastDrawnPoint`・`buildFinishedDrawnLine`・`drawnSegmentKind`を、曲線のツールの作成途中・引き終えた線が`'bezier'`の区間になる形に変える（2章 要件5）。
        *   `planDrawnLineJoin`・`extendWithPoints`・`planCloseWithPoints`・`planJoinWithPoints`（と、区間の値を受ける所の`planCloseOf`・`planJoinAt`の呼び方）を、描いた線の点だけから求めた区間の値の並びを、向きの決まり（2章 要件5）で渡す形に変える。JSDocの「足す区間の種類」の説明と型（区間の指定）を直す。直線のツールの結果は変えない。
        *   ファイル先頭の責務の「足す区間の種類は作成途中の線のもの」を、作成途中の線の区間（直線のツールなら直線、曲線のツールなら点を通る曲線の式で求めた`'bezier'`）に合わせて直す。
        *   `ShapeFactory`の`'curve'`の`create`を`createDrawnCurve`にし、`SEGMENT_KIND_SMOOTH`のimportを外す（`Path`のimportは`'path'`の`fromJSON`に残る）。47行・56〜58行の注記を直す。`createDrawnCurve`のJSDocに、使う側は`ShapeFactory`の`'curve'`の`create`だけであること（`buildLineOrPath`のJSDocの「作り分けは`ShapeFactory`の入口にしない」は直線とパスの作り分けの話で、描き始めの曲線の作成途中はこの口で作ること）を書く。
        *   `EndpointSnapper.moveDrawnLineTip(point)`を足す（作成途中の図形が続けて引く線の形でなければ何もしない）。先頭の`model`の使うメソッドの列挙・呼び出し回数の表に足す。ファイル先頭の責務の「続けて引く線の点を打つ・最後の点を消す・終える操作」の並びに「付いてくる線の先を動かす」を足す（3行以内を保つ）。
        *   `InputTracker`：`handleMouseMove`の線を引いている途中の分岐の`this.model.updateDraft(lineEnd.x, lineEnd.y)`を`this.#snapAssist.moveDrawnLineTip(lineEnd)`に替え、そのJSDocを直す。`EndpointSnapAssist`に`moveDrawnLineTip`の項、`NO_SNAP_ASSIST`に何もしない項を足す（補助が無いときは`isDrawingLine`が偽で呼ばれない、と書く）。`NO_SNAP_ASSIST`のJSDocに、補助が無いときは曲線のツールの作成途中も`model.updateDraft`（`Path.updateDraftEnd`＝`setVertex`の追従）で動いて引っ張る点を求め直さないこと、確定する図形は`control1`＝始点・`control2`＝終点の直線の形の`'bezier'`のパス（版8の正しいデータ）になること、本番では`main.js`が補助を注入するので通らないことを書く（2章 要件5「吸い付きの補助を注入しないときの経路」。この経路のための処理は足さない）。
        *   テスト：作成途中の線の区間がすべて`'bezier'`で、引っ張る点が打った点＋付いてくる線の先から式で求めた値であること（点を打つ・消す・先を動かすたびに前の区間も変わること）、引き終えた開いた線・閉じた線の区間の値（閉じた線は全部の点が`isSmoothAnchor`で真）、点2つで終えると`Line`、描き足し・つながる・閉じるで、相手の線の区間が変わらず、描いた区間が描いた点だけから求めた値で向きが合っていること（描き始め・描き終えのどちらが吸い付いたか、相手の端点の`'start'`・`'end'`の組み合わせ）、直線のツールの結果が変わらないこと、`ShapeFactory.create('curve', …)`が`'bezier'`の区間1つのパスを返すこと、`EndpointSnapper.moveDrawnLineTip`が`replaceDraft`を1回呼ぶこと。
        *   今のテストの直し方（曲線のツールの作成途中の線を`'smooth'`のパスで作っているケース）：`test/shapes/PathJoinRules.close.test.js` 197〜202行の「曲線のツール（smooth のパス）＝閉じる区間 smooth」は、`drawn`を`new Path(…, 'smooth')`ではなく曲線のツールの作成途中の線（`createDrawnCurve(40, 200, 160, 200)`）で作り、期待値を閉じる区間の種類`['bezier', 'bezier', 'bezier']`と、閉じる区間の引っ張る点が描いた線の2点から`drawnCurveSegments`の式で求めた値（2章 要件5の向きの決まりどおり。点2つなら2点を結ぶ線分を3等分する点）になることに直す（テスト名も直す。値は作業中に計算してリテラルで書く）。`test/shapes/PathJoinRules.test.js`ほかで作成途中の線を`'smooth'`のパスで作って`planDrawnLineJoin`・`buildFinishedDrawnLine`などへ渡しているケースも、同じく作成途中の線の口（`createDrawnCurve`・`addDrawnPoint`）で作る形に直す。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク3を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定なし。`core/ShapeFactory → shapes/PathJoinRules`は今の表の行に入る）。

*   [x] タスク4: テストの「種類の違う図形の例」の曲線の図形をパスに置き換える（`test/core/`・`test/edit/`）（要件9の準備）
    *   **監査** : あり（期待値の置き換えで、形・確かめていることを変えないかの判断が要る）
    *   **対象ファイル** :
        *   2章の一覧の「`Curve`を『種類の違う図形の例』として使うテスト」の`test/core/`と`test/edit/`の行のファイル（`./test/core/{CompoundPathRules,ThumbnailRenderer,VertexHandleRules,VertexTargetRules}.test.js`、`./test/edit/{CanvasFileOperations,EndpointSnapper,PathJoiner,PathJoiner.close,PathVertexEditor,PathVertexEditor.items,StylePanelRules}.test.js`）:（更新）
    *   **作業内容** :
        *   ソースは変えない。`new Curve(…)`・`Curve.fromJSON(…)`を、図形の種類の例として使っているだけのテストで、同じ点の開いたパス（頂点2つ・`'bezier'`の区間1つ。引っ張る点は2/3の式の値）に置き換える（期待値の`type: 'curve'`・描画要素`quadratic`も、パス・`bezierPath`に直す）。テストが確かめていること（どの規則の、どのふるまいか）は変えない。
        *   次はこのタスクでは変えない：曲線の図形の読み方そのもの（`'curve'`の復元・今の曲線の分岐・`quadratic`の書き出し）を確かめるテスト（`./test/core/ShapeFactory.test.js`ほか。タスク7で扱う）、タスク8で消すテスト（`./test/edit/PathCornerEditor.segmentSwitch.test.js`。タスク7で`Curve`のケースを消すだけ）。
        *   置き換えの後も`Curve`をimportしている`test/core/`・`test/edit/`のテストファイルの一覧を、詳細作業内容に書く（タスク7の対象）。
        *   `node --test`の全件合格を確かめる（`Curve`を書き出して`source`無しで読む・版1の`source`で読む`test/io/`のケースはタスク2で直し済みで、`Curve.js`はまだあるので、ほかのフォルダのテストは変えずに通る）。
        *   テストの補助関数を足したら、JSDoc（`@param`・`@returns`）を書く。
        *   本RESの「4. 詳細作業内容」のタスク4を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定なし）。

*   [x] タスク5: テストの「種類の違う図形の例」の曲線の図形をパスに置き換える（`test/io/`）（要件9の準備）
    *   **監査** : あり（期待値の置き換えで、形・確かめていることを変えないかの判断が要る）
    *   **対象ファイル** :
        *   2章の一覧の「`Curve`を『種類の違う図形の例』として使うテスト」の`test/io/`の行のファイル（`./test/io/{CodeExporter,CodeExporter.compound,DocumentSerializer.roundtrip,FileContentReader,SpriteRoundTrip,SpriteSerializer,SpriteSerializer.compound,SpriteSerializer.items,SpriteSerializer.strokeTips}.test.js`）:（更新）
    *   **作業内容** :
        *   タスク4の1つ目の項と同じ置き換えを、`test/io/`の上のファイルに行う（ソースは変えない。確かめていることは変えない）。
        *   `Curve`を書き出して`source`無しで読む・版1の`source`で読むケースは、タスク2で済んでいる：`./test/io/SpriteRoundTrip.test.js`の`buildShapeCases`の「今の曲線」の項（162行）と種別の期待値（380行）、`./test/io/DrawElementReader.compound.test.js`の複合パスの往復（234〜250行。これで`Curve`は残らないので本タスクの対象に入れない）、`./test/io/FileContentReader.test.js`の版1の`source`の2つのケース（381〜409行）の期待値。本タスクではこれらを変えない。`FileContentReader.test.js` 314行の`Curve`を同じ形のパスに置き換えると、タスク2で直した版1のケースの番号5の期待値（同じ形のパスの`toJSON()`に`fillColor: null`）は、置き換えた図形の`toJSON()`に`fillColor: null`と同じ値になるので、そのまま成り立つ（変えない）。
        *   次はこのタスクでは変えない：曲線の図形の読み方そのもの（`curve`の往復・`quadratic`の書き出し）を確かめるケース（`./test/io/DocumentSerializer.errors.test.js`・`./test/io/DocumentSerializer.shapeElements.test.js`と、上のファイルの中のそのようなケース。タスク7で扱う）、タスク2で直した`./test/io/FileContentReader.elements.test.js`・`./test/io/DrawElementReader.test.js`。
        *   置き換えの後も`Curve`をimportしている`test/io/`のテストファイルの一覧を、詳細作業内容に書く（タスク7の対象）。
        *   `node --test`の全件合格を確かめる。
        *   テストの補助関数を足したら、JSDoc（`@param`・`@returns`）を書く。
        *   本RESの「4. 詳細作業内容」のタスク5を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定なし）。

*   [x] タスク6: テストの「種類の違う図形の例」の曲線の図形をパスに置き換える（`test/shapes/`）（要件9の準備）
    *   **監査** : あり（期待値の置き換えで、形・確かめていることを変えないかの判断が要る）
    *   **対象ファイル** :
        *   2章の一覧の「`Curve`を『種類の違う図形の例』として使うテスト」の`test/shapes/`の行のファイル（`./test/shapes/{EndpointSnapRules,FillGradient.inheritance,FillGradient.shapes,OutlineMethods,PathJoinRules,PathJoinRules.close,PathSplitRules.segments,PathSplitRules.split,PathVertexRules.insert,PathVertexRules.locate,PathVertexRules.remove,PathVertexRules.select,StrokeCapJoin,VertexSnapRules}.test.js`）:（更新）
    *   **作業内容** :
        *   タスク4の1つ目の項と同じ置き換えを、`test/shapes/`の上のファイルに行う（ソースは変えない。確かめていることは変えない）。
        *   次はこのタスクでは変えない：各規則の今の曲線の分岐（`chainSourceOf`の`'curve'`・`outlineSourceOf`・`buildRemovedCurve`・`collectEntries`の`'curve'`など）そのものを確かめるケース（タスク7で消すか同じ形のパスのテストに替える）、`./test/shapes/Curve.test.js`（タスク7で消す）、タスク8で消すテスト（`./test/shapes/PathCornerRules.test.js`・`./test/shapes/PathSegmentKindRules.test.js`。タスク7で`Curve`のケースを消すだけ）。
        *   置き換えの後も`Curve`をimportしている`test/shapes/`のテストファイルの一覧を、詳細作業内容に書く（タスク7の対象）。
        *   `node --test`の全件合格を確かめる。
        *   テストの補助関数を足したら、JSDoc（`@param`・`@returns`）を書く。
        *   本RESの「4. 詳細作業内容」のタスク6を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定なし）。

*   [x] タスク7: 曲線の図形（`Curve`）を消す（要件1）
    *   **監査** : あり（図形種別の削除・ファイルをまたぐ変更）
    *   **対象ファイル** :
        *   `./js/shapes/Curve.js` :（削除）
        *   `./test/shapes/Curve.test.js` :（削除）
        *   `./js/core/ShapeFactory.js` :（更新）
        *   `./js/shapes/ShapeGeometry.js` :（更新。`quadraticBezierPoint`を消す）
        *   `./js/shapes/PathJoinRules.js`・`./js/shapes/PathVertexRules.js`・`./js/shapes/PathSplitRules.js` :（更新）
        *   `./js/shapes/EndpointSnapRules.js`・`./js/shapes/VertexSnapRules.js`・`./js/shapes/Rect.js`・`./js/shapes/Path.js`・`./js/core/UnitSnapRules.js` :（更新。コメントだけ）
        *   `./guide/OZVE_GUIDE.md` :（更新。3.8の`curve`の文だけ）
        *   タスク4〜6の詳細作業内容に書いた、まだ`Curve`を使うテストファイル（`./test/core/ShapeFactory.test.js`・`./test/io/DocumentSerializer.errors.test.js`・`./test/io/DocumentSerializer.shapeElements.test.js`ほか）:（更新）
        *   `Curve`をimportしていて、タスク8で消すテスト3本：`./test/shapes/PathSegmentKindRules.test.js`・`./test/shapes/PathCornerRules.test.js`・`./test/edit/PathCornerEditor.segmentSwitch.test.js` :（更新。タスク8で消すので、`Curve`のケース（と`Curve`のimport）を消すだけにする。ほかのケースは直さない）
        *   （`./test/edit/PathCornerEditor.items.test.js`も同じくタスク8で消すが、`Curve`をimportせず`Curve`のケースも無い（本書の作成時に`grep`で確かめた）ので、このタスクでは変えない。作業の初めに`grep`で確かめ直す）
    *   **作業内容** :
        *   `Curve.js`と`Curve.test.js`を消す。
        *   `ShapeFactory`：`Curve`のimportを外し、`'curve'`の項の`fromJSON`を`null`にする。`ShapeRegistryEntry.fromJSON`の型を`((data) => Object) | null`にし、`null`は「作業データでは読めない種別（ツールとしてだけある）」と書く。`ShapeFactory.fromJSON`で`fromJSON`が`null`の種別をErrorにする（2章 要件1の文）。`fromJSON`の`@returns`の型から`Curve`を除く。先頭の「図形種別の追加手順」の「5つの図形クラス」を4つにし、「2次ベジェの点」を除く。
        *   `ShapeGeometry`：`quadraticBezierPoint`を消し、先頭の責務の「2次ベジェ曲線の点」を除く（ほかの使い手が無いことを`grep`で確かめる）。
        *   `PathJoinRules`：`isJoinableLine`の`'curve'`、`chainSourceOf`の`'curve'`の分岐（弧の分岐は残す）、今の曲線を書いたJSDoc・コメント（`isDrawnLineShape`・`segmentSpecsOf`・`lineEndpointOf`・`endpointVertexIndexOf`・`classifyJoin`・`buildClosedPath`・`buildJoinedPath`・`assembleOpenPath`ほか）を直す。先頭の責務の「今の曲線」を除く。
        *   `PathVertexRules`：`outlineSourceOf`・`outlineVertexIndexOf`の`'curve'`、`planVertexInsertion`・`planVertexRemoval`の種別の検査の`'curve'`、`buildRemovedCurve`を消し、271行のコメントを直す。
        *   `PathSplitRules`：`collectEntries`ほかの`'curve'`を消す。
        *   コメントだけ：`EndpointSnapRules`・`VertexSnapRules`の今の曲線の文（ツールの種別`'curve'`の判定は残す）、`Rect.js` 133・293行、`Path.js`の`SMOOTH_SEGMENT_SAMPLE_COUNT`のJSDocの`Curve`の文、`UnitSnapRules.js` 63行。
        *   `guide/OZVE_GUIDE.md`の3.8の`curve`の文を「版7以前のファイルの`curve`は開くと同じ形のパスになる。版8では読めない（新しく書かない。2次ベジェはパスの`bezier`に直す。9章の式）」の形に直す。
        *   テスト：`ShapeFactory.fromJSON`が`'curve'`をErrorにすること・`create('curve', …)`は今どおり作れること、`DocumentSerializer.deserialize`で版8の`'curve'`の図形がその図形だけ読み飛ばしになること（エラーの理由が分かること）、各規則の今の曲線の分岐のテストを消すか、同じ形のパスのテストに替える。タスク8で消すテスト3本は、`Curve`を使うケースと`Curve`のimportを消すだけにする（そのケースを別の形に替えない）。
        *   `grep`で`js/`・`test/`に`Curve`（`quadraticCurveTo`・`bezierCurveTo`・`projectOntoCurve`・`switchSegmentsToCurve`などのメソッド名・関数名を除く）と`Curve.js`のimportが残っていないことを確かめる。
        *   `node --test`の全件合格を確かめる。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク7を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定なし。資料に`Curve`の記載は無い）。

*   [x] タスク8: オプションバーの「角」のまとまりと、それだけが使う部品・規則・配線・テストを消す（要件6）
    *   **監査** : あり（ファイルの削除と画面の配線の変更がまたがる）
    *   **対象ファイル** :
        *   `./js/palette/OptionBarCornerGroup.js`・`./js/edit/PathCornerEditor.js`・`./js/shapes/PathCornerRules.js`・`./js/shapes/PathSegmentKindRules.js` :（削除）
        *   `./test/shapes/PathCornerRules.test.js`・`./test/shapes/PathSegmentKindRules.test.js`・`./test/edit/PathCornerEditor.test.js`・`./test/edit/PathCornerEditor.items.test.js`・`./test/edit/PathCornerEditor.segmentSwitch.test.js` :（削除）
        *   `./index.html` :（更新）
        *   `./js/main.js` :（更新）
        *   `./js/core/OptionBarGroupRules.js`・`./test/core/OptionBarGroupRules.test.js` :（更新）
        *   `./js/core/KeyboardShortcuts.js`・`./js/core/FocusKeyYieldRules.js`・`./js/core/VectorModel.js`・`./js/core/VertexTargetRules.js`・`./js/palette/OptionBarSplitGroup.js`・`./js/shapes/PathVertexRules.js`・`./js/shapes/PathSplitRules.js`・`./js/shapes/PathJoinRules.js` :（更新。コメントだけ）
        *   `./test/edit/CanvasFileOperations.elements.test.js`・`./test/edit/InsertTarget.flow.test.js`・`./test/edit/ShapeOpacity.rebuild.flow.test.js`・`./test/io/DocumentSerializer.roundtrip.test.js`・`./test/io/SpriteSerializer.test.js`・`./test/shapes/FillGradient.inheritance.test.js`・`./test/shapes/PathVertexRules.insert.test.js`・`./test/shapes/PathVertexRules.select.test.js` :（更新。消すファイルを使わない形に）
    *   **作業内容** :
        *   2章 要件6のとおり、ファイルを消し、`index.html`（HTML・CSS・幅の見積もりのコメント）・`main.js`（import・配線・出す・隠す・同期）・`OptionBarGroupRules`（キー`'corner'`）を直す。
        *   消すファイルを使うテストは、確かめていること（往復・塗りの受け継ぎ・点の追加など）を、消す規則を通さずに同じ入力の図形を直接作る形に直す。消す操作そのものを確かめるだけのケースは消す。
        *   コメントだけのファイルを直す（2章 要件6の一覧）。`KeyboardShortcuts`・`FocusKeyYieldRules`の判定（checkbox・colorのinputに譲る）は変えない。
        *   `grep`で`js/`・`test/`・`index.html`に`OptionBarCornerGroup`・`PathCornerEditor`・`PathCornerRules`・`PathSegmentKindRules`・`option-corner`・`'corner'`（下絵の角のハンドルを除く）が残っていないことを確かめる。
        *   画面が開くこと（起動時のエラーが無いこと）を、`main.js`の参照の消し残しが無いことで確かめる（DOMの配線にはテストを置かない）。
        *   `node --test`の全件合格を確かめる。`node tools/check-rules.js`は、開発資料のimportの表の`PathCornerEditor.js`を挙げている2行の「列挙が古い」（2件）だけで落ちる見込みで、発注者がこの1回だけの落ちを認めている（2章「各タスクの終わりの検査」の発注者の決定と条件）。それ以外の違反が無いことを確かめる。
        *   **`node tools/check-rules.js`の出力（違反の行すべてと終了コード）を、そのまま本RESの「4. 詳細作業内容」のタスク8に書く**（落ちる違反が条件の2件だけであることを示すため）。
        *   JSDoc・HTML・CSSのコメントの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク8を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定：importの表の`PathCornerEditor`を除く）。

*   [x] タスク9: 開発資料への反映（固定タスク）
    *   **監査** : あり（開発資料の反映。タスク8で落ちた検査をここで終了コード0に戻す）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確かめ、資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方が変わるときだけ、今の形を書く。Phaseの番号・経緯は書かない）。
        *   予定：1章 層の地図の`shapes/`の共通の関数の列挙に`BezierHandle`を足す／1章 importの表の`js/edit/ -> js/core/`・`js/edit/ -> js/shapes/`の行から`PathCornerEditor`を除く／2章 責務の持ち主に点の種類の判定の1行を足すか、記載基準（どこにでも書けてしまい、1か所に置かないと壊れる概念）に照らして判断して足す。
        *   反映の後、`node tools/check-rules.js`が終了コード0になること、`node --test`が全件合格することを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク9を記入する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 点の種類の判定の置き場（`BezierHandle.js`）を作る
*   **作業内容** :
    *   `js/shapes/BezierHandle.js`を新規作成。先頭に責務（3行）とヒゲの持ち方のJSDocを書き、importは持たない（`Path.js`をimportしない理由も記載）。
    *   非公開の定数`SMOOTH_ANGLE_TOLERANCE_DEGREES = 0.5`・`ZERO_HANDLE_LENGTH = 1e-9`を値と理由つきで置いた。
    *   非公開の`hasHandles`・`readHandleTips(data, index)`（入る側・出る側のヒゲの先を読む。閉じたパスは折り返し、開いた線の端は`null`。17-01cで同じファイルの関数が使う）と、公開の`isSmoothAnchor(data, index)`を作成。なす角は`atan2(外積, 内積)`で求め、180°との差が許容以下なら真。`segments`が無い・番号が範囲外・引数が不正なら偽。引数は書き換えない。
    *   `test/shapes/BezierHandle.test.js`を新規作成（8ケース：一直線・許容の内外0.4°/0.6°（両回り）・同じ向き・片側直線・長さ0・開いた線の端・閉じたパスの折り返し・`segments`無し/範囲外/引数不変）。`node --test`の当ファイルは8件合格、`node tools/check-rules.js`は合格。
    *   JSDoc（責務・関数・定数・引数・戻り値）の記載漏れ無しを確認。

### タスク2: 作業データの版8と版7→8の移行・`quadratic`の読み替え
*   **作業内容** :
    *   `js/io/DocumentSerializer.js`：`CURRENT_DOCUMENT_VERSION`を8に、JSDocの「現行版7」「常に現行版の7」を8に直し、版8の説明1行を足した。非公開関数`computeLegacySmoothControls`（`ShapeGeometry.computeSmoothSegmentControls`の式の写し。角の印・隣の区間・閉じたパスの折り返しを含み式は変えない）・`quadraticToCubicControls`（2次→3次。差に2を掛けてから3で割る）・`migratePathElementTo8`・`migrateCurveElementTo8`・`migrateVersion7To8`を足し、`MIGRATIONS`に`7: migrateVersion7To8`を足してJSDocの「現時点の登録」に版7→8を書いた。`migrateVersion7To8`は要素を再帰でたどり（フォルダの中も）、そろわない要素・オブジェクトでない要素・`children`が配列でないフォルダ・配列でない`shapes`はそのまま残し、引数を書き換えない。`'smooth'`も`corners`も持たないパス（`line`・`bezier`だけ）は元のオブジェクトをそのまま返す。
    *   `js/io/DrawElementReader.js`：`convertQuadratic`を、3点でない・点がオブジェクトでないときErrorを投げ、同じ形の開いたパス（頂点2つ・`'bezier'`1つ・引っ張る点は2/3の式の値）の図形データを返すように変えた。`convertBezierPath`のJSDoc（角は推し量らない）を、ヒゲの値をそのまま写し点の種類はヒゲの向きで決まる、という文に直した。点の値の検証は`ShapeFactory.fromJSON`に任せたまま（有限でない値は引っ張る点も有限でなくなり、そこで断られる）。
    *   `guide/OZVE_GUIDE.md`：2.1の`version`の値・2.6の「現行版（8）」・例の`"version": 8`（3か所）だけを直した。
    *   テスト：`DocumentSerializer.migration.test.js`に版7→8の10ケース（開いたパスの`smooth`の連なり＋角の印1つ・閉じたパスの全区間`smooth`・`line`/`smooth`/`bezier`の混在・`curve`・フォルダの入れ子・`smooth`を持たないパス・引数の不変・そろわない要素・不正な要素・書き出し直し）を足した。期待値は手計算（座標を6の倍数）の数のリテラルで、作業中に今の`Path`（`'smooth'`）の`resolveSegmentControls`の値と一致することを確かめてから決めた（確かめはテストに残していない）。`expectedAfterVersion3`に版1の`curve`→パスの期待値（`(3.3333333333333335, 6)`・`(6.666666666666666, 6)`）を足し、`'line','curve','rect'`の期待値を`'path'`にし、「版7の上限」のケースを「版8は読め、版9は全体失敗」にした。`DrawElementReader.test.js`の`quadratic`のケースをパス・2/3の式の丸め・3点でない・点がオブジェクトでない・点が有限でない、に置き換えた。`FileContentReader.elements.test.js`は種別の期待値（番号1は`'path'`）・`toJSON()`の比べ（番号1はパスの値）・書き出し直した`elements`（番号1は`bezierPath`で`cubic`の値を確かめる）を直した。`SpriteRoundTrip.test.js`は`buildShapeCases`の「今の曲線」を同じ点の同じ形のパス（名前も直した）に替え、全種類の種別の期待値の`'curve'`を`'path'`にした（568行付近の`Curve`は変えていない）。`DrawElementReader.compound.test.js`は`c`を同じ形のパスに替えて`Curve`のimportを`Path`に替えた。`FileContentReader.test.js`は版1の`source`で読む2つのケースの期待値を、`curve`の位置だけパスにする`expectedAfterVersion1`にした。
    *   版の値`7`の期待値（現行版として書き出した値）を8に直した：`test/check/SpriteCheckInspector.test.js`・`test/edit/{ItemStateEditor,PathSplitEditor.items,PathVertexEditor.items,TransformInputEditor}.test.js`・`test/io/DocumentSerializer.{collapsed,compound,items,opacity,roundtrip}.test.js`・`test/io/SpriteSerializer{,.items,.source,.visibility}.test.js`の`version`の値（`SpriteSerializer`の書き出し形式の`formatVersion`＝7は変えていない）。版8を全体失敗にしていた`DocumentSerializer.compound.test.js`・`.items.test.js`は版9を全体失敗にする形（テスト名も版9以上）にした。版7の入力として読ませる所は7のまま。
    *   `node --test`は全件合格（5825件）、`node tools/check-rules.js`は合格（違反0件）。JSDoc（新しい関数すべて）の記載漏れは無い。

### タスク3: 曲線のツールの作成途中と引き終えをヒゲの曲線にする
*   **作業内容** :
    *   `js/shapes/PathJoinRules.js`：非公開の`drawnCurveSegments(points, closed)`（角の印なしの一様なCatmull-Romの式。前・次が無い端は折り返し、閉じたときは1周）・`drawnSegmentSpecs(points, closed, kind)`（直線のツールなら`'line'`の並び、それ以外は`drawnCurveSegments`）を足し、公開の`createDrawnCurve(x1, y1, x2, y2)`・`moveDrawnTip(drawn, point)`を足した。`buildDrawnDraft`・`addDrawnPoint`（点を打つたびに全区間を求め直す）・`removeLastDrawnPoint`・`buildFinishedDrawnLine`（打った点だけから求め直す。閉じたときは1周。点2つの開いた線は`Line`のまま）を`'bezier'`の区間にした。`buildLineOrPath`の第4引数は区間の指定の並びにした。`drawnSegmentKind`は約束（曲線のツールの作成途中の線は`'bezier'`の区間だけ）をJSDocに書き、値は読まない。
    *   `planDrawnLineJoin`：描いた点`D0..Dn`から区間の指定`s1..sn`を作り、向きの決まりを`reverseSpecs`・`toPathDirection`（非公開）と`extendWithPoints`の中に集めた。`extendWithPoints`の引数は`(shape, end, points, specs, tolerance)`（`specs`は端点から外へたどる向き。`'start'`へ足すときは内部で`reverseSegmentSpec`。足さない点の区間の指定は捨てて次を使う）、`planCloseWithPoints`・`planJoinWithPoints`は`specs`（描き始め→描き終え）を受け、閉じる区間・間を埋める区間は`toPathDirection(最後の区間の指定, 基準の端)`で渡す。`planCloseOf`・`planJoinAt`・`buildClosedPath`・`buildJoinedPathAt`・`buildExtendedPath`のJSDocは区間の指定（文字列か区間の値）を受けると直した。直線のツールの結果は変わらない。ファイル先頭の責務の「足す区間の種類は作成途中の線のもの」を直した。
    *   `js/core/ShapeFactory.js`：`'curve'`の`create`を`createDrawnCurve`にし、`SEGMENT_KIND_SMOOTH`のimportを外して`createDrawnCurve`をimportした。`ShapeRegistryEntry`の注記・対応表の注記・`create`の戻り値の型を直した。
    *   `js/edit/EndpointSnapper.js`：`moveDrawnLineTip(point)`（`moveDrawnTip`の結果を`model.replaceDraft`で置き換える1回。作成途中が無い・続けて引く線の形でなければ何もしない）を足し、`model`の使うメソッドの列挙・通知の回数・前提・先頭の責務の文に足した。
    *   `js/core/InputTracker.js`：`handleMouseMove`の線を引いている途中の分岐の`this.model.updateDraft(...)`を`this.#snapAssist.moveDrawnLineTip(lineEnd)`に替え、`EndpointSnapAssist`に`moveDrawnLineTip`の項、`NO_SNAP_ASSIST`に何もしない項を足し、`NO_SNAP_ASSIST`のJSDocに補助なしのときの経路（`model.updateDraft`→`updateDraftEnd`・引っ張る点を求め直さない・本番では通らない）を書いた。
    *   diff監査の指摘で修正：`NO_SNAP_ASSIST`のJSDocに「始点に重なった2点から作るので引っ張る点は最初2つとも始点、`setVertex`が`control2`を終点の差分だけ動かすので確定時は`control2`＝終点」と明記（記述は元から正しく、`Path.setVertex`の`#shiftControlsAt`で確認済み）。5章の`replaceDraft`の項を「スタイルパネルの変更が次のマウス移動で反映される差」の目視確認の書き方に直した。
    *   テスト：`test/shapes/PathJoinRules.test.js`（`createDrawnCurve`・`moveDrawnTip`・`addDrawnPoint`・`removeLastDrawnPoint`・`buildFinishedDrawnLine`の値と、`planDrawnLineJoin`の描き始め／描き終えのどちらが吸い付いたか・相手の端点の`'start'`／`'end'`の組み合わせ・足さない点の区間の値を捨てること・相手の線の区間が変わらないこと・直線のツールの結果が変わらないことの新しい`describe`。向きの期待値はテストの側に式を別に写した`curveSegmentsOf`と`reverseSeg`で作る）、`test/shapes/PathJoinRules.close.test.js`（弧の両端の閉じる区間を`'bezier'`・描いた2点を3等分する点に）、`test/edit/EndpointSnapper.test.js`（曲線のツールの作成途中を`makeCurveDraft`で作り、期待値を`'bezier'`の値に。`moveDrawnLineTip`のケース3つ、閉じた線の全部の点が`isSmoothAnchor`で真）、`test/core/ShapeFactory.test.js`（`create('curve')`が`'bezier'`の区間1つ）を直した。`VectorModel.replaceDraft`・`VectorModel.items`・`CanvasFileOperations.export`のテストは落ちなかったので変えていない。
    *   `node --test`は全件合格（5842件）、`node tools/check-rules.js`は合格（違反0件）。JSDoc（新しい関数・直した関数）の記載漏れは無い。

### タスク4: テストの「種類の違う図形の例」の曲線の図形をパスに置き換える（`test/core/`・`test/edit/`）
*   **作業内容** :
    *   ソースは変えていない。各テストファイルに補助関数`makeBezierLine(x1, y1, x2, y2, strokeColor, strokeWidth, fillColor)`（頂点2つ・`'bezier'`の区間1つの開いたパス。引っ張る点は始点→終点を3等分する点＝`Curve`の2/3の式と同じ値。JSDoc付き）を足し、`new Curve(…)`を置き換えた。
    *   置き換えたファイル：`test/core/{CompoundPathRules,ThumbnailRenderer,VertexHandleRules,VertexTargetRules}.test.js`、`test/edit/{CanvasFileOperations,EndpointSnapper,PathJoiner,PathJoiner.close,StylePanelRules}.test.js`。`Curve`のimportは外し（`Path`のimportが無いファイルは足し）た。
    *   期待値の直し：`VertexTargetRules`は頂点の選択のハンドル名`'control'`を`'vertex-1'`に（番号1は同じ）。`CanvasFileOperations`は図形の名前`'曲線 1'`を`'パス 1'`に。`PathJoiner`は取り消し後の図形の種別`'curve'`・3点を`'path'`・2点に。`EndpointSnapper`の`resolveDragEndpoint`は`'start'`・`'end'`を`'vertex-0'`・`'vertex-1'`に、`setVertex(2, …)`を`setVertex(1, …)`に。
    *   判断：`EndpointSnapper.test.js`の`isDrawingLine`・`moveDrawnLineTip`の「続けて引く線の形でない図形」の例（3か所）は、パスにすると開いたパスで真になり確かめていること（形でない図形は偽・何もしない）が変わるため、同じ形でない図形の例として既にある`makeArc`（弧）に置き換えた（テスト名の「曲線」を「弧」に直した）。
    *   **このタスクで置き換えず`Curve`のまま残した**（今の曲線の点の削除＝`PathVertexRules`の`'curve'`の分岐そのものを確かめる。パスにすると結果が`Line`でなく2点のパスになり、確かめていることが変わるため。タスク7の対象）：`./test/edit/PathVertexEditor.test.js`（「今の曲線の点を1つ消すと直線になる」）・`./test/edit/PathVertexEditor.items.test.js`（「作業データの往復…」の`curve`の点を消して`line`になる所）。
    *   置き換えの後も`Curve`をimportしている`test/core/`・`test/edit/`のテストファイル（タスク7の対象）：`./test/core/ShapeFactory.test.js`・`./test/edit/PathVertexEditor.test.js`・`./test/edit/PathVertexEditor.items.test.js`・`./test/edit/PathCornerEditor.segmentSwitch.test.js`（タスク8で消す）。
    *   `node --test`は全件合格（5842件）、`node tools/check-rules.js`は合格（違反0件）。新しい補助関数のJSDocの記載漏れは無い。

### タスク5: テストの「種類の違う図形の例」の曲線の図形をパスに置き換える（`test/io/`）
*   **作業内容** :
    *   ソースは変えていない。対象9ファイルのうち`new Curve(…)`を使っていたもの（`CodeExporter`・`CodeExporter.compound`・`FileContentReader`・`SpriteRoundTrip`・`SpriteSerializer.{compound,items,strokeTips}`・`SpriteSerializer`・`DocumentSerializer.roundtrip`）に、タスク4と同じ補助関数`makeBezierLine`（JSDoc付き。引数は`Curve`と同じ並びで、8つ目に線の端・角を受ける）を足して置き換えた。`Curve`のimportは外した（`Path`のimportが無かった`SpriteSerializer.compound`には足した）。
    *   期待値の直し：`SpriteSerializer.items`は`EXPECTED_ELEMENTS`の曲線の要素を`bezierPath`（引っ張る点は`6.666666666666667`・`13.333333333333334`）に、種別の`'quadratic'`を`'bezierPath'`に、自動の名前の`'曲線 1'`を`'パス 2'`に（同じ並びのパスが2つあるため）。`SpriteSerializer.compound`は外側の要素の種別`'quadratic'`を`'bezierPath'`に。`FileContentReader`は`sampleShapesWithPaths`でパスだけを取り出す所の`closed`の並びを`[false, true, false]`に（置き換えたパスが入るため）。`DocumentSerializer.roundtrip`は種別の並びの`'curve'`を`'path'`に、`closed`の並び・名前（`'パス 1'`）・塗れない形の種別の並びを直した。
    *   曲がり方を持つ区間1つの開いたパスで置き換えた変換後の図形の例（`DocumentSerializer.roundtrip`の`makeTransformedShapes`・`SpriteSerializer`の`makeScaledShapes`）は、期待値を手計算で組み直した：`roundtrip`は元の引っ張る点(30,-80)・(70,120)→(40,90)・(-40,-10)の作業データ（`closed: false`・`segments`つき・キーの並びもパスの並びに）。`SpriteSerializer`は、外枠の極値が無理数にならないよう単調な引っ張る点(30,10)・(70,30)→(40,45)・(-40,35)にし、図形ごとの外枠は両端の点（geometry `{-100,30,100,50}`、線の太さ込み`{-101,29,101,51}`）、6種の和は`maxY` 66→50（線込み67→52）に直した。
    *   判断：`SpriteSerializer.test.js`の`makeCurve`（3点の`Curve`）を使うケース（`quadratic`の書き出し・極値で外枠を求める・`planJoin`・`SegmentKindSwitch`）と、`DocumentSerializer.roundtrip.test.js`の`curve`の往復（`statesFor('curve')`・今の曲線から変わった直線・今の曲線と直線の結合）は、今の曲線の形そのものを確かめる（置き換えると確かめていることが変わる）ので`Curve`のまま残した（タスク7の対象）。
    *   置き換えの後も`Curve`をimportしている`test/io/`のテストファイル（タスク7の対象）：`./test/io/DocumentSerializer.roundtrip.test.js`（`curve`の往復・今の曲線から変わった直線・今の曲線と直線の結合）・`./test/io/SpriteSerializer.test.js`（`makeCurve`のケース）・`./test/io/DocumentSerializer.errors.test.js`・`./test/io/FileContentReader.elements.test.js`（本タスクの対象外）。
    *   `node --test`は全件合格（5842件）、`node tools/check-rules.js`は合格（違反0件）。新しい補助関数のJSDocの記載漏れは無い。

### タスク6: テストの「種類の違う図形の例」の曲線の図形をパスに置き換える（`test/shapes/`）
*   **作業内容** :
    *   ソースは変えていない。14ファイルの`Curve`の使い方を1つずつ読み、「種類の違う図形の例」として使うだけの所だけを置き換えた。
    *   置き換えたもの：`test/shapes/StrokeCapJoin.test.js`（`resolveStrokeCapJoinUse`の図形ごとの判定の`new Curve(0, 0, 10, 10)`を、同じ判定結果になる頂点2つ・`'bezier'`の区間1つの開いたパス（引っ張る点は3等分）にし、`Curve`のimportを外した）。`test/shapes/PathJoinRules.close.test.js`（`classifyJoin`・`planJoin`・`buildClosedPath`の「1本では閉じない・押せる見た目と計画が一致する」の例の`new Curve(0, 0, 100, 100)`2か所を、補助関数`makeBezierLine(x1, y1, x2, y2)`〔JSDoc付き。タスク4・5と同じ形〕の同じ点のパスにし、テスト名の「今の曲線」を直し、`Curve`のimportを外した）。
    *   **置き換えず`Curve`のまま残した**（各規則の今の曲線の分岐・`Curve`クラスそのものを確かめ、パスにすると経路・確かめていることが変わるため。タスク7の対象）：
        *   `EndpointSnapRules.test.js`（今の曲線の吸い付きの`describe`全体。`isJoinableLine`の`'curve'`の分岐・制御点が`'control'`でnullになること）
        *   `FillGradient.inheritance.test.js`（`chainSourceOf`・`outlineSourceOf`・`planVertexInsertion`・`planVertexRemoval`〔直線になる〕・`planSegmentKindSwitch`の今の曲線の分岐）
        *   `FillGradient.shapes.test.js`（`OPEN_LINE_CASES`の`Curve`クラスのグラデーションの項。`Curve`クラスそのもの）
        *   `OutlineMethods.test.js`（`Curve`クラスの`appendOutline`・`isInsideOutline`）
        *   `PathJoinRules.test.js`（`makeUnjoinable('curve')`・`addDrawnPoint(new Curve(…))`がnull・`chainSourceOf`と「今の曲線の結合（Phase 09-03a）」の`makeCurve`）
        *   `PathSplitRules.segments.test.js`・`PathSplitRules.split.test.js`（`Curve`の3頂点＝制御点も頂点番号になる扱い）
        *   `PathVertexRules.insert.test.js`・`.locate.test.js`・`.remove.test.js`・`.select.test.js`（`planVertexInsertion`・`outlineSourceOf`・`planVertexRemoval`・`outlineVertexIndexOf`の`'curve'`の分岐）
        *   `VertexSnapRules.test.js`（今の曲線は始点・終点だけで制御点`points[1]`が入らない・吸い付かない）
    *   置き換えの後も`Curve`をimportしている`test/shapes/`のテストファイル（タスク7の対象。うち`PathCornerRules.test.js`・`PathSegmentKindRules.test.js`はタスク8で消すためタスク7では`Curve`のケースを消すだけ、`Curve.test.js`はタスク7で消す）：`./test/shapes/{Curve,EndpointSnapRules,FillGradient.inheritance,FillGradient.shapes,OutlineMethods,PathCornerRules,PathJoinRules,PathSegmentKindRules,PathSplitRules.segments,PathSplitRules.split,PathVertexRules.insert,PathVertexRules.locate,PathVertexRules.remove,PathVertexRules.select,VertexSnapRules}.test.js`。
    *   `node --test`は全件合格（5842件）、`node tools/check-rules.js`は合格（違反0件）。新しい補助関数のJSDocの記載漏れは無い。

### タスク7: 曲線の図形（`Curve`）を消す
*   **作業内容** :
    *   作業の初めに`grep -rl "Curve.js" test js`で数え直した（`js/core/ShapeFactory.js`と`test/`の23ファイル、うち`Curve.test.js`を除く22ファイルが残る）。タスク4・5・6に書いた一覧と食い違いは無く、一覧に無いが落ちたテストは`test/io/DocumentSerializer.shapeElements.test.js`（`curve`の図形データを使う。`Curve.js`はimportしない）の1本だけだった。`PathCornerEditor.items.test.js`は`Curve`をimportしないので変えていない（`grep`で確かめ直した）。
    *   ソース：`js/shapes/Curve.js`・`test/shapes/Curve.test.js`を消した。`ShapeFactory`（`Curve`のimportを外し、`'curve'`の項の`fromJSON`を`null`に。`ShapeRegistryEntry.fromJSON`の型を`((data) => Object) | null`にして`null`の意味を書いた。`ShapeFactory.fromJSON`は`fromJSON`が`null`の種別を`作業データでは読めない図形種別です: curve`のErrorにする。`@returns`・手順の「5つの図形クラス」→4つ・「2次ベジェの点」を直した）。`ShapeGeometry`（`quadraticBezierPoint`と責務の文言を消した。`js/`の使い手は`Curve`だけで、`test/shapes/PathJoinRules.test.js`の使い方はテスト側で外した）。`PathJoinRules`（`isJoinableLine`・`chainSourceOf`の`'curve'`の分岐を消し、`chainSourceOf`は弧だけを読み替える。責務・JSDoc・コメントの今の曲線の文を直した。`strokeCapJoinEntry`・`fillGradientEntry`・`SEGMENT_KIND_BEZIER`のimportは弧が使うので残る）。`PathVertexRules`（`outlineSourceOf`・`outlineVertexIndexOf`・`planVertexInsertion`・`planVertexRemoval`の`'curve'`、`buildRemovedCurve`、未使用になった`Line`・`chainSourceOf`のimport、JSDoc・コメントを直した）。`PathSplitRules`（`'curve'`の分岐と文言）。コメントだけ：`EndpointSnapRules`・`VertexSnapRules`・`Rect.js`・`Path.js`・`UnitSnapRules.js`。ツールの種別`'curve'`の判定（`isSnapDrawShapeType`・`isVertexSnapDrawStartShapeType`）は残した。`guide/OZVE_GUIDE.md`の3.8の`curve`の文を、指示の形（版7以前のファイルの`curve`は開くと同じ形のパスになる。版8では読めない…）に直した。
    *   テスト（ファイルごとに`node --test <ファイル>`で確かめながら進めた）：
        *   `ShapeFactory.test.js`：`curve`の図形データの復元のケースを、`fromJSON`が`作業データでは読めない図形種別です: curve`のErrorを投げるケースに替えた（`create('curve', …)`が曲線のパスを作る既存のケースはそのまま）。
        *   `DocumentSerializer.errors.test.js`：図形の例の`Curve`を曲線のパス（頂点2つ・`bezier`1つ）に、「頂点の過多」の例を`path`に替え、版8の`curve`の図形が読み飛ばしになるケース（`skipCases`）と、理由が`作業データでは読めない図形種別です: curve`であることを確かめるケースを足した。`DocumentSerializer.shapeElements.test.js`：`curveData()`を曲線のパスの図形データにし、自動の名前を`パス`にした。
        *   `FileContentReader.elements.test.js`：図形の例を曲線のパスに替え、前の版のJSの`quadratic`（`DrawElementReader`の読み替え）の確認は、その要素だけ文字どおりに書いて残した（期待値は変えていない）。
        *   `DocumentSerializer.roundtrip.test.js`：種別ごとの往復の`curve`（`Curve`直接）を外し（曲線のツールはパスを作り、パスの往復は別の所で確かめている）、「今の曲線から変わった直線」と「今の曲線と直線の結合」を曲線のパス（`makeBezierLine`）の同じ操作に替えた。
        *   `SpriteSerializer.test.js`：`quadratic`の外枠の確認は、`toDrawElement`だけを持つ図形の代わり（`makeQuadraticShape`。`computeShapesBounds`・`computeShapesGeometryBounds`に渡す）で残した。`serialize`が`curve`を`quadratic`で書き出すケースと、今の曲線を直線にするケースは消した。`bezierPath`の外枠と`quadratic`の外枠の一致、曲線と直線の結合の外枠は、曲線のパスで残した。
        *   規則の今の曲線の分岐のテスト：`PathJoinRules.test.js`は`makeCurve`を同じ形（2/3の式）の曲線のパスに替えて残し、`'curve'`の種別・変換の確認（`quadraticBezierPoint`を使うもの）・`Curve`のnullのケースを消した。`EndpointSnapRules.test.js`は曲線のパス（`vertex-0`・`vertex-1`）の吸い付きに替えた。`PathVertexRules.{insert,locate,remove,select}.test.js`・`PathSplitRules.{segments,split}.test.js`・`VertexSnapRules.test.js`・`OutlineMethods.test.js`・`FillGradient.{inheritance,shapes}.test.js`・`PathVertexEditor.test.js`・`PathVertexEditor.items.test.js`の`Curve`のケースは、同じ確認が曲線のパス・`Path`のケースで既にあるものを消し、`outlineSourceOf`・`outlineVertexIndexOf`が`type: 'curve'`の図形データをnullで返すことだけ足した（`PathVertexEditor.items.test.js`の往復は頂点3つの開いたパスに替え、結果の種別の並びを`['path', 'path']`に）。
        *   タスク8で消す3本（`PathSegmentKindRules.test.js`・`PathCornerRules.test.js`・`PathCornerEditor.segmentSwitch.test.js`）は、`Curve`を使うケースと`Curve`のimport・`makeCurve`だけを消した（ほかのケースは直していない）。
    *   `grep`で`js/`・`test/`に`Curve.js`のimportと`Curve`クラスの使い方が残っていないことを確かめた（残るのはメソッド名・関数名・変数名の`...Curve...`と`'curve'`の種別文字列だけ）。`node --test`は全件合格（5725件。曲線の図形に固有の確認を消したため、タスク6の5842件から減った）、`node tools/check-rules.js`は合格（違反0件）。JSDocの新しい関数（`makeCurve`の差し替え・`makeQuadraticShape`）の記載漏れは無い。

### タスク8: オプションバーの「角」のまとまりと、それだけが使う部品・規則・配線・テストを消す
*   **作業内容** :
    *   消したファイル：`js/palette/OptionBarCornerGroup.js`・`js/edit/PathCornerEditor.js`・`js/shapes/PathCornerRules.js`・`js/shapes/PathSegmentKindRules.js`、テスト5本（`test/shapes/PathCornerRules.test.js`・`PathSegmentKindRules.test.js`、`test/edit/PathCornerEditor.test.js`・`.items.test.js`・`.segmentSwitch.test.js`）。
    *   `index.html`：`#option-corner-group`（「直線に」「曲線に」「角」）のHTMLと`.option-corner-label`・`#option-corner-toggle`のCSSを消し、幅の見積もりの頂点の選択を「16＋位置約154＋17＋分割約68＝約255px」に直した。
    *   `js/main.js`：import 2つ・「7.12.」の配線のブロック（`pathCornerEditor`・`performCornerToggle`・`performSegmentKindSwitch`・`optionBarCornerGroup`・`syncOptionBarCornerGroup`と`model.onChange`の登録）・`setVisible(visibility.corner)`・起動時の`syncOptionBarCornerGroup()`を消した。970行付近の「今の曲線」のコメントは、そのブロックごと無くなった（注意事項の対応）。
    *   `js/core/OptionBarGroupRules.js`：`OPTION_BAR_GROUP_KEYS`・typedef・`GROUPS_BY_TOOL`の頂点の選択から`'corner'`を消した。`test/core/OptionBarGroupRules.test.js`も同じに合わせた。
    *   コメントだけ直した：`KeyboardShortcuts`・`FocusKeyYieldRules`（今当たる入力部品は無いと書いた。判定は変えない）・`VectorModel`・`VertexTargetRules`（共有するのは`PathVertexEditor`・`PathSplitEditor`の2つ）・`OptionBarSplitGroup`・`PathVertexRules`・`PathSplitRules`（写しは2つ目・2か所）・`PathJoinRules`。
    *   テストの直し：消す操作そのものを確かめるだけのケースは消した（`CanvasFileOperations.elements`の直線／曲線の切り替え、`InsertTarget.flow`の角の切り替え、`ShapeOpacity.rebuild.flow`の角・区間の切り替え、`FillGradient.inheritance`のdescribe、`PathVertexRules.insert`の「曲線に」のdescribe、`PathVertexRules.select`の「曲線に」「直線に」のdescribe）。往復・書き出しを確かめる`DocumentSerializer.roundtrip.test.js`・`SpriteSerializer.test.js`は、切り替えの規則を通さず、`'bezier'`の区間のパスを直接作る形に直した（点の数が切り替えの中点の分だけ減る。`SpriteSerializer`の閉じたパスの外枠は、とがった角の先が入る範囲に収まることを確かめる形にした）。
    *   `grep`：`js/`・`test/`・`index.html`に`OptionBarCornerGroup`・`PathCornerEditor`・`PathCornerRules`・`PathSegmentKindRules`・`option-corner`・`option-segment-to`・`'corner'`（下絵の角のハンドル`UnderlayDragRules`・`CursorShapeRules`のみ）は残っていない。
    *   `node --test`：全件合格（5611件、失敗0）。
    *   `node tools/check-rules.js`の出力（終了コード1。条件の2件だけ）：
        ```
        PROJECT_ARCHITECTURE.md:68 [import] 列挙が古い: 出元だけ: のファイル js/edit/PathCornerEditor.js が無い
        PROJECT_ARCHITECTURE.md:69 [import] 列挙が古い: 出元だけ: のファイル js/edit/PathCornerEditor.js が無い
        違反 2 件
        ```
    *   画面の起動：`main.js`の`OptionBarCornerGroup`・`PathCornerEditor`関連の参照を`grep`で消し残しなしと確かめた（実機の目視はしていない）。
    *   監査の指摘による修正：`SpriteSerializer.test.js`の「閉じた/開いた曲線のパス」の外枠の確認を、4辺すべてに4pxの余裕を許す形から、元のテストと同じ辺ごとの正確な値（1e-3）に戻した。閉じたパスは左（4/√5≒1.78885）と下（≒3.70156）だけ外枠が広がり、ほかの辺は出ない（この形・引っ張る点を実測した値）。開いたパスは広がり0。ソースは変えていない。

### タスク9: 開発資料への反映（固定タスク）
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md`：①1章 層の地図の`shapes/`の共通の関数の列挙に`BezierHandle`を足した。②importの表の`js/edit/ -> js/core/`・`js/edit/ -> js/shapes/`の`出元だけ:`から`PathCornerEditor`を除いた。③2章 責務の持ち主に「パスの頂点がなめらか/角かの判定 → `BezierHandle.js`の`isSmoothAnchor`だけ」の1行を足した（17-01b・cが別々に判定を書きうる概念のため足した）。`OptionBarCornerGroup`・`PathCornerRules`・`PathSegmentKindRules`の列挙は資料に無かった。
    *   `node tools/check-rules.js`は終了コード0（違反0件）、`node --test`は5611件全件合格。

## 5. 懸念事項・要確認ポイント
*   **関係する範囲の外で読んだもの（REQ 作業手順1）**：
    *   `js/core/InputModes.js`・`js/core/GradientToolRules.js`・`js/core/MoveDirectionRules.js`（先頭と口の名前）：17-01cのヒゲを引く操作の入力の状態と、引いた点の求め方（Shiftの45°・丸め）の手本を確かめるため。
    *   `js/core/FocusKeyYieldRules.js`（47行）：「角のまとまりのチェックボックス」に触れるコメントが`grep`で見つかったため。a-8でコメントだけ直す（REQの関係する範囲に無いファイルなので、対象ファイルとして明示した）。
    *   `js/palette/OptionBarSplitGroup.js`（28行）・`js/core/CursorShapeRules.js`・`js/core/UnderlayDragRules.js`：`OptionBarCornerGroup`・`'corner'`の`grep`に当たったため。前者はa-8でコメントだけ直す。後の2つは下絵の角のハンドルで触れない。
    *   `js/io/StrokeTipGeometry.js`（`grep`）：曲線の図形を`bezierPath`で書き出したときの線の端の向き（長さ0の接線の扱い）を確かめるため。
    *   `js/edit/ClipboardController.js`・`js/edit/CanvasLibrary.js`・`js/edit/SnapshotAdapter.js`・`js/edit/ShapeInserter.js`（`DocumentSerializer`の呼び出しの`grep`）：コピー・ブラウザ内の記録・履歴が移行・現行版の読み書きを通る道筋を確かめるため。
    *   `tools/check-rules.js`（先頭と「列挙が古い」の判定）：ファイルを消したときの検査の落ち方を確かめるため。
    *   過去のRES（`_log/res/closed/261204_1952_RES_Phase15-01_Color_Picker.md`・`_log/res/closed/261204_1608_RES_Interrupt_Png_Export.md`・`_log/res/closed/261204_1000_RES_Interrupt_Check_Command.md`）の該当行：importの表を変えずに各タスクの検査を通す書き方と、ファイルを消したときの列挙の古さの前例を確かめるため。
    *   `test/`の各ファイルは`grep`の当たりだけを読んだ（一覧の扱いはそれに基づく。タスク4〜8で、確かめていることを読んで置き換える）。
*   **a-8の後の`node tools/check-rules.js`**：2章「各タスクの終わりの検査」のとおり、a-8の後の検査は開発資料のimportの表の`PathCornerEditor`の列挙の古さ（2件）で落ち、a-9で解消する。個別のタスクで資料を書き換えない決まりと、ファイルを消すことの両立のため避けられない。オーケストレータの検査でこの2件だけなら、a-8の誤りではない（発注者が2026-12-08にこの条件で認めた。2章「各タスクの終わりの検査」の発注者の決定）。
*   **書き出したJSの`bounds`・PNG出力の範囲（要件7）**：
    *   点を通る曲線の区間は、今も`toDrawElement`で`resolveSegmentControls`の引っ張る点の`cubic`として書き出しているので、移行で同じ値の`'bezier'`になっても描画要素は同じで、`bounds`・PNGの範囲は変わらない（移行の式の写しが今の式と同じ順で計算すれば、値も同じ）。
    *   曲線の図形は、描画要素が`quadratic`から`bezierPath`（2/3の式の`cubic`）に変わる。2次ベジェと次数を上げた3次ベジェは同じ曲線なので、`#computeBounds`の外枠は数学的に同じで、差は浮動小数の丸め（1e-12程度。座標が3の倍数の差ならちょうど同じ値）だけ。線の端の向き（`StrokeTipGeometry`）も、`control1 − 始点 = 2/3·(制御点 − 始点)`で向きが同じなので、とがった角・四角の端の先も同じ。見た目は変わらない。
    *   書き出したJSのテキストは、曲線の図形の要素の`kind`が`quadratic`から`bezierPath`に変わる（エンジンは`bezierPath`を読める。書き出し形式の版は7のまま）。
*   **旧版の式の写しが一時的に2か所になる**：点を通る曲線の式は、a-2で移行の中（角の印つき）、a-3で`PathJoinRules`の作成途中（角の印なし）に写す。`ShapeGeometry.computeSmoothSegmentControls`と`Path`の`'smooth'`の分岐は17-01bのb-5で消すまで残る（17-01aの完了の時点で、手で書いた版8の`'smooth'`はまだ読める）。
*   **`isSmoothAnchor`は17-01aの時点ではテストだけが呼ぶ**：REQ 要件2が求める判定の置き場で、17-01bのテストと17-01cのヒゲを引く操作が呼ぶ予定の口。テストのためだけに足した`export`ではない。
*   **移行で「なめらか」「角」が今の画面と違って見える点**：移行の後の点の種類はヒゲの向きで決まるため、今の画面で角だった点（`'bezier'`とのつなぎ目・角の印の点）でも、求めたヒゲが偶然一直線なら「なめらか」と判定される。形は変わらず、17-01cでヒゲを引いたときに反対側が付いてくるかが変わるだけ。
*   **移行でそろわない要素をそのまま残すこと**：`corners`だけが不正（`'smooth'`の区間を持たない）なパスは、今は`fromJSON`が断るが、版8では`corners`が知らないキーとして読まれないため開けるようになる。読み飛ばしが減る向きの違いで、形は変わらない。
*   **変形での点の種類**：アフィン変換は一直線と反対向きを保つが、縦横で違う倍率・せん断では、許容（0.5°）の内で一直線から少しずれていたヒゲの角度の差が広がり、0.5°を超えると角と判定され得る（形は変わらない）。
*   **目視で確かめてほしい所**：曲線のツールで線を引いている途中の見た目が今と同じか（点を打つたびに前の区間の曲がりも変わる・付いてくる線の先を動かすと最後の2区間が変わる）、引き終えた形が引いている途中に見えていた形と同じか（閉じたときは始点付近が少し変わる）、版7以前のファイル・ブラウザ内の記録・前の版のJS（`source`入り・無し）が同じ見た目で開くか、オプションバーの頂点の選択の並びに隙間・崩れが無いか。
*   **（タスク2）移行の式の写しは今、`ShapeGeometry.computeSmoothSegmentControls`・`Path`の`'smooth'`の分岐・`DocumentSerializer.computeLegacySmoothControls`の3か所にある**（b-5で前2者を消すまで）。式を変えるとき（変えない決まり）は3か所をそろえること。
*   **（タスク2）`DocumentSerializer.js`の先頭の責務の文は変えていない**（旧版からのマイグレーションを担うため範囲内）。`migrateVersion7To8`は`type: 'path'`・`'curve'`・`'smooth'`の文字列リテラルで要素を読む（`shapes/`をimportしない決まりのため）。`SpriteSerializer`の書き出し形式の版（7）は変えていない。
*   **（タスク2）版7のブラウザ内の記録・手で書いた版7のデータは、読み込みで版8のパスになる**。`corners`だけが不正（点と数が違うなど）で`'smooth'`を持つパスは、移行がそのまま残して`fromJSON`が断る（今までと同じ読み飛ばし）。`corners`だけ不正で`'smooth'`を持たないパスは、移行がそのまま残し、版8の`fromJSON`が`corners`を今は検査するので断る（17-01bのb-5で`corners`の検査を消すまで）。
*   **（タスク2）`SpriteRoundTrip.test.js`・`DrawElementReader.compound.test.js`のCRLF**：作業コピーが混在した改行になっていたため、`DrawElementReader.compound.test.js`は元の混在のまま編集した（`git diff`は問題ない）。
*   **（タスク3）点を通る曲線の式の写しは今、`ShapeGeometry.computeSmoothSegmentControls`・`Path`の`'smooth'`の分岐・`DocumentSerializer.computeLegacySmoothControls`・`PathJoinRules.drawnCurveSegments`の4か所にある**（b-5で前2者を消すまで。`drawnCurveSegments`は角の印なしの形）。
*   **（タスク3）`drawnSegmentKind`が最後の区間の種類だけを読む**：曲線のツールの作成途中の線は`'bezier'`だけを持つ約束に頼る。直線のツール以外（`'line'`でない）はすべて曲線のツールとみなすため、手で作った`'smooth'`だけのパスを作成途中の線として渡しても`'bezier'`の線として扱われる（本番では作られない）。
*   **（タスク3）`moveDrawnLineTip`は毎回`replaceDraft`で図形を作り直す**：今までの`updateDraft`（インスタンスの座標を書き換える）と違い、マウスを動かすたびに新しい図形を作り、`VectorModel.replaceDraft`が直前に使った値（スタイル）を毎回当て直す。そのため、線を引いている途中にスタイルパネルを変えると、点を打つ前でも次のマウス移動で作成途中の線に反映される（今までの`updateDraft`では次に点を打つまで反映されなかった）。取り消しの記録には出ない（`replaceDraft`は履歴に触れない）。通知の回数は1回のまま。目視で、線を引いている途中にスタイルパネルを変えたとき、次のマウス移動で作成途中の線に反映されることを確認してほしい。
*   **（タスク3）補助なしの経路**（2章 要件5）：`InputTracker`を補助なしで作る所は本番に無いため、そのための処理は足していない（`NO_SNAP_ASSIST`のJSDocに書いた）。
*   『参照する責務』の記述と実コードの相違：`js/shapes/PathJoinRules.js`の先頭の責務の「足す区間の種類は作成途中の線のもの」は、a-3の後は「作成途中の線の区間（曲線のツールなら引っ張る点を毎回求め直す`'bezier'`）」の意味になる（a-3で直す）。
*   **（タスク7）対象ファイルに無いが今の曲線の文言が残るソース**：`js/edit/PathJoiner.js`の先頭（責務の「今の曲線」）・`js/main.js` 970行のコメント（「単独の直線・今の曲線を含む」）は、本タスクの対象ファイルに明示されていないため変えていない（動作には関係しないコメント）。`js/shapes/PathSegmentKindRules.js`の`'curve'`の分岐・`buildLineFromCurve`は、タスク8でファイルごと消すため触れていない（タスク7の後〜タスク8の前も、`type`が`'curve'`の図形は作られないので到達しない）。
*   **（タスク7）テストの置き換えの判断（目視・見直しの推奨）**：①`SpriteSerializer.test.js`の`quadratic`の外枠の確認は、図形クラスが無くなったので`toDrawElement`だけを持つ図形の代わり（`makeQuadraticShape`）を`computeShapesBounds`・`computeShapesGeometryBounds`に渡す形にした（`serialize`には渡せない。`serialize`が`quadratic`を書き出すケースは消えた）。前の版のJSの`quadratic`を読む側（`DrawElementReader`）の確認は`FileContentReader.elements.test.js`が文字どおりの要素で残している。②`DocumentSerializer.roundtrip.test.js`は`SHAPE_TYPES`のうち`curve`の往復を外した（曲線のツールが作るのはパスで、パスの往復は`makeBezierLine`を使う別のケースが確かめているため）。③`PathJoinRules.test.js`の「曲線のパスの結合」のdescribeは`makeCurve`（2/3の式のパス）のまま同じ期待値で残したため、期待値は`Curve`の時と同じ。2次→3次の式そのものを確かめるケース（`quadraticBezierPoint`と比べるもの）は、変換の関数が移行の中にだけあるので消した（式の確認は`DocumentSerializer.migration.test.js`が持つ）。
*   **（タスク7）タスク8で消すテストのうち`PathVertexEditor`・`PathCornerEditor.segmentSwitch.test.js`**：タスク8で`PathCornerEditor`を消すとき、`PathCornerEditor.segmentSwitch.test.js`は丸ごと消える。本タスクでは`Curve`のケース（今の曲線を直線にする）と`makeCurve`・`Curve`のimportだけを消した。
*   **（タスク8）開発資料の更新予定**：`PROJECT_ARCHITECTURE.md`のimportの表（68・69行目）の`js/edit/ -> js/core/`・`js/edit/ -> js/shapes/`の`出元だけ:`から`PathCornerEditor`を除く（タスク9）。層の地図などに`OptionBarCornerGroup`・`PathCornerRules`・`PathSegmentKindRules`の列挙があれば併せて除く（タスク9で確かめる）。
*   **（タスク8）テストの置き換えの判断（見直しの推奨）**：`SpriteSerializer.test.js`の閉じたパスの外枠は、切り替えの規則で作ったパスの比較から、形を囲む範囲に線幅の半分とがった角の先の量（左≒1.78885・下≒3.70156、測った値）を足した値との比較（1e-3）に直した。元のテストの2√2ではなく、引っ張る点が決め打ちの曲線のパスの実測値に変わっている。`DocumentSerializer.roundtrip.test.js`のdescribe名は「曲線の区間を持つパスの往復」に直した。ほかのファイルのテスト名・ケース名は変えていない。
*   **（タスク8）目視で確かめてほしい所**：頂点の選択でオプションバーが「位置」「分割」だけになり、隙間・崩れが無いこと。画面が起動時のエラー無く開くこと。
*   **（通しの監査の修正）** ソースのふるまいは変えず、コメント・テスト名だけを直した。①`PathJoinRules.js`の`chainSourceOf`のJSDocから「`PathVertexRules`からも使う」を除いた。②`FileContentReader.test.js`の`expectedAfterVersion1`から通らない`curve`の分岐を消し`({ ...shape.toJSON(), fillColor: null })`に戻した。③`EndpointSnapper`・`PathJoiner`・`CodeExporter`・`CodeExporter.compound`・`FileContentReader`・`DrawElementReader.compound`の各テストの「今の曲線」「curve」の名前・コメントを「2点の曲線のパス」等に直した（`DrawElementReader.compound`は`quadratic`の要素を指す名前）。④`PathJoiner.js`の責務定義から「今の曲線」を除いた。⑤`BezierHandle.js`の責務定義から「17-01c」の語を除いた。`node --test`全件合格・`check-rules`合格。
