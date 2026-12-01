# 表: `_doc/arch/14_edit.md` 49〜117行（PathJoiner.js〜PathSplitEditor.js）

* 元の資料: `./_doc/arch/14_edit.md`
* 覆う行の範囲: 49〜117行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 14-501 | 49「**PathJoiner.js**」 | PathJoinerは選択中の変えられる線を結合の規則の計画でモデルへ反映する1件の編集操作と、結合できる選択かの照会を担う（流れは3章11.）。 | 消す:ソース | `js/edit/PathJoiner.js` `PathJoiner`（先頭の責務定義） |  |  |
| 14-502 | 49「Phase 09-01bからコード」 | 曲線のパス・今の曲線・弧がいつから結合の対象になったかの記録。 | 消す:経緯 |  |  |  |
| 14-503 | 49「図形種別の分岐を持たず」 | 図形種別の分岐を持たず、今の曲線・弧の読み替えは`PathJoinRules`の`chainOf`の中で行う。 | 消す:ソース | `js/edit/PathJoiner.js` `PathJoiner`（依存の制約「図形種別の分岐…を持たない」）と`js/shapes/PathJoinRules.js` `chainOf`（今の曲線・弧は`chainSourceOf`で読む） |  |  |
| 14-504 | 50「**公開メソッド**」 | 公開メソッドは`canJoin`・`join`。 | 消す:ソース | `js/edit/PathJoiner.js` `PathJoiner`（コード） |  |  |
| 14-505 | 50「呼び出し元は`main.js`の`performJoin`」 | `join`の呼び出し元は`main.js`の`performJoin`（メニューの「結合」とキー`J`の共通経路）。 | 消す:ソース | `js/edit/PathJoiner.js` `PathJoiner`（クラスの JSDoc「`main.js`の`performJoin`とキー`J`の共通の手順」） | PROJECT_ARCHITECTURE.md:686 |  |
| 14-506 | 50「`wiring/MenuBarWiring`の`canJoin()`の照会」 | `canJoin()`はメニューの「結合」の押せる/押せないの照会に使われ、メニューを開くとき・項目を押したときに求める。 | 消す:ソース | `js/wiring/MenuBarWiring.js` `MenuBarWiring`（`#collectFacts`・typedef の`pathJoiner`「`canJoin()`の照会」） |  |  |
| 14-507 | 51「**依存**：`model`は」 | `model`は`getEditableSelectedShapes`・`replaceShape`のみ使う（図形一式と選択集合を保持するモデル）。 | 消す:ソース | `js/edit/PathJoiner.js` `PathJoiner`（`#model`の JSDoc） |  |  |
| 14-508 | 51「（Phase 11-05で`getShapes`・」 | `model`の使うメソッドを変えた時期の記録。 | 消す:経緯 |  |  |  |
| 14-509 | 51「隠れている・ロックされている線が」 | 隠れている・ロックされている線が選択に混ざっていても結合の対象にならない。 | 消す:ソース | `js/edit/PathJoiner.js` `PathJoiner`（前提「変えられない図形が選択に混ざっていても無視する」） |  |  |
| 14-510 | 51「結合の後の選択は」 | 結合の後の選択は結果の図形だけ。 | 消す:ソース | `js/core/VectorModel.js` `replaceShape`（`select`の既定が真で結果の図形だけを選択） |  |  |
| 14-511 | 51「今までどおり結果の図形だけ」 | 結合の後の選択が以前と同じであることの記録。 | 消す:経緯 |  |  |  |
| 14-512 | 51「`editRecorder`（実体`historyManager`）と」 | `editRecorder`と`screenLengthToWorld`（表示倍率による画面上の長さのワールド換算）は注入で受け取る。 | 消す:ソース | `js/edit/PathJoiner.js` `PathJoiner`（`constructor`） |  |  |
| 14-513 | 52「**契約**：結合できない選択では」 | 結合できない選択では何もせず記録しない。履歴へは1件記録する。 | 消す:ソース | `js/edit/PathJoiner.js` `join` |  |  |
| 14-514 | 52「ドラッグ中でないことは呼び出し側」 | ドラッグ中でないことは呼び出し側（`performJoin`）の責務。 | 消す:ソース | `js/edit/PathJoiner.js` `PathJoiner`（前提） |  |  |
| 14-515 | 52「進行中の入力操作の中断・モード切り替えは」 | 進行中の入力操作の中断・モード切り替えは行わない（選択モード以外では選択集合が空のため何もしない）。 | 消す:ソース | `js/edit/PathJoiner.js` `PathJoiner`（前提） |  |  |
| 14-516 | 52「`canJoin`は`planJoin(」 | `canJoin`は`planJoin(選択中の変えられる図形, screenLengthToWorld(JOIN_TOLERANCE_SCREEN_PX)) !== null`。 | 消す:ソース | `js/edit/PathJoiner.js` `canJoin`（コード） |  |  |
| 14-517 | 52「（Phase 12-02。」 | `canJoin`の定義をPhase 12-02で変えた記録。 | 消す:経緯 |  |  |  |
| 14-518 | 52「`join()`と同じ計画の入口」 | `canJoin`は`join()`と同じ計画の入口で、表示倍率で換算した許容距離で計画を作れるかを見る。押せる見た目なら必ず結合でき、計画ができないなら押せない。 | 消す:ソース | `js/edit/PathJoiner.js` `canJoin` |  |  |
| 14-519 | 52「点3つの開いたパスで両端が」 | 点3つの開いたパスで両端が画面上5px以内だと`planJoin`が`null`で押せない。 | 消す:ソース | `js/edit/PathJoiner.js` `canJoin`（JSDoc「両端が重なってまとめると頂点が2つになるパスは偽」）と`js/shapes/PathJoinRules.js` `JOIN_TOLERANCE_SCREEN_PX`（コード。値は5） |  |  |
| 14-520 | 52「importから`classifyJoin`を外した」 | importから`classifyJoin`を外した記録。 | 消す:経緯 |  |  |  |
| 14-521 | 52「`join()`は変えていない」 | `join()`を変えていない記録。 | 消す:経緯 |  |  |  |
| 14-522 | 52「結果として弧1本も`canJoin`が真」 | 弧1本も`canJoin`が真で、結合すると閉じた半月形のパスにする。 | 消す:ソース | `js/edit/PathJoiner.js` `canJoin`（JSDoc「弧の1本…のとき真」）と`js/shapes/PathJoinRules.js` `buildClosedPath`（弧1本は半月形の閉じたパスになる） |  |  |
| 14-523 | 53「**EndpointSnapper.js**」 | EndpointSnapperは吸い付きの照会（結合する吸い付きと、吸い付くだけ）と、吸い付いた端点での描き足し・結合・閉じる操作のモデルへの反映（規則は`EndpointSnapRules`・`PathJoinRules`・`VertexSnapRules`）を担い、吸い付くだけの結果を結合として扱わない関門`#toUsableSnap`を持つ（流れは3章12.）。 | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（先頭の責務定義） | PROJECT_ARCHITECTURE.md:928 |  |
| 14-524 | 53「対象は変えられる図形の端点だけ」 | 吸い付く先・結合の対象は変えられる図形の端点だけ。 | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（依存の制約「吸い付く先・結合の対象は変えられる図形だけ」） |  |  |
| 14-525 | 53「＝Phase 11-05。」 | 変えられる図形だけを対象にした時期の記録。 | 消す:経緯 |  |  |  |
| 14-526 | 53「Phase 12-03から、」 | 吸い付くだけを足した時期の記録。 | 消す:経緯 |  |  |  |
| 14-527 | 53「吸い付くだけ＝ほかの図形の頂点への吸い付き」 | 吸い付くだけ＝ほかの図形の頂点への吸い付きで、結合しない。描くツール・頂点のハンドルのドラッグ（動かす点の数によらず）で働く。 | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（責務定義と依存の制約「吸い付くだけは結合に使わない」）と`js/edit/EndpointSnapper.js` `findVertexDragSnap`（動かす点が2つ以上でも吸い付くだけは照会する） |  |  |
| 14-528 | 53「今の曲線の端点も吸い付き・結合の対象」 | 今の曲線の端点も吸い付き・結合の対象で、規則の結果に従うだけ。結合の結果は引っ張る点ごと曲がり方を持つ区間を保つ。 | 消す:ソース | `js/shapes/PathJoinRules.js` `isJoinableLine`（結合・吸い付きの対象は今の曲線・弧を含む）と`js/shapes/PathJoinRules.js` `chainOf`（今の曲線・弧は曲がり方を持つ区間の開いたパスとして読む） |  |  |
| 14-529 | 53「（Phase 09-03a。コードの変更なし」 | 今の曲線を結合の対象にした時期とコードの変更の有無の記録。 | 消す:経緯 |  |  |  |
| 14-530 | 53「弧の左端・右端も吸い付き・結合・描き足しの対象」 | 弧の左端・右端も吸い付き・結合・描き足しの対象。 | 消す:ソース | `js/shapes/PathJoinRules.js` `lineEndpointOf`（弧は始点・終点＝左端・右端）と`js/shapes/PathJoinRules.js` `isJoinableLine` |  |  |
| 14-531 | 53「（Phase 09-03b。コードの変更なし）」 | 弧を対象にした時期とコードの変更の有無の記録。 | 消す:経緯 |  |  |  |
| 14-532 | 53「弧自身のハンドルのドラッグは」 | 弧自身のハンドルのドラッグは`resolveDragEndpoint`が`null`を返し吸い付かない（`resolveEndpointHandle`が弧で`null`）。 | 消す:ソース | `js/shapes/EndpointSnapRules.js` `resolveEndpointHandle`（弧は端点として解決しない＝null）と`js/edit/EndpointSnapper.js` `resolveDragEndpoint` |  |  |
| 14-533 | 53「加えて、直線・曲線のツールで線を続けて引く手順」 | 直線・曲線のツールで線を続けて引く手順（点を打つ・最後の点を消す・開いたまま／閉じて／つながって終える）を担い、判定は規則の関数を呼ぶだけ。足す区間の種類は作成途中の線が持つ（流れは3章22.）。 | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（先頭の責務定義）と`js/edit/EndpointSnapper.js` `finishDrawnLine`（描いた区間の種類は作成途中の線から読む） |  |  |
| 14-534 | 53「曲線のツールの線も既存の端点を候補にする」 | 曲線のツールの線も既存の端点を吸い付きの候補にする。 | 消す:ソース | `js/edit/EndpointSnapper.js` `findDrawSnap`（`isSnapDrawShapeType`が真の直線・曲線のツール） |  |  |
| 14-535 | 53「（Phase 09-01b）」 | 曲線のツールの線を端点の候補にした時期の記録。 | 消す:経緯 |  |  |  |
| 14-536 | 54「**公開メソッド**：`findDrawSnap`」 | 公開メソッドは`findDrawSnap`・`resolveDragEndpoint`・`findDragSnap`・`commitDrawnLine`・`joinDraggedEndpoint`。 | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（コード） |  |  |
| 14-537 | 54「吸い付くだけの追加（Phase 12-03。」 | 吸い付くだけの照会を足した時期の記録（見出し）。 | 消す:経緯 |  |  |  |
| 14-538 | 54「照会だけで、モデル・記録先を変えず通知しない」 | 吸い付くだけの照会はモデル・記録先を変えず通知しない。許容距離は`screenLengthToWorld(SNAP_TOLERANCE_SCREEN_PX)`、図形は`getEditableShapes()`。 | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（「通知の回数（照会）」）と`js/edit/EndpointSnapper.js` `findDrawEndSnap`（コード） |  |  |
| 14-539 | 54「`findDrawStartSnap(shapeType, point)`」 | `findDrawStartSnap`は描き始めの吸い付きで、`findDrawSnap`の結果と吸い付くだけを`chooseSnapTarget`で選ぶ。`isVertexSnapDrawStartShapeType`が偽なら`findDrawSnap`の結果のまま。 | 消す:ソース | `js/edit/EndpointSnapper.js` `findDrawStartSnap` |  |  |
| 14-540 | 54「`findDrawEndSnap(shapeType, point)`」 | `findDrawEndSnap`は弧・矩形・円のツールの2つ目の点で、矩形だけ吸い付くだけを返し、それ以外は`null`で`screenLengthToWorld`も呼ばない。 | 消す:ソース | `js/edit/EndpointSnapper.js` `findDrawEndSnap` |  |  |
| 14-541 | 54「`findDrawnLinePointSnap(startSnap, point)`」 | `findDrawnLinePointSnap`は線を引いている途中で`findDrawnLineSnap`の結果と吸い付くだけを選ぶ。描き始めが結合する吸い付きのときはその線を候補から除く。作成途中の図形が無ければ`null`。 | 消す:ソース | `js/edit/EndpointSnapper.js` `findDrawnLinePointSnap` |  |  |
| 14-542 | 54「`findVertexDragSnap(dragged, movingShapeIds, point)`」 | `findVertexDragSnap`は頂点のハンドルのドラッグの更新で、`dragged`が`null`でなければ`findDragSnap`の結果と吸い付くだけを選び、`null`（2つ以上・端点でない点）は結合する吸い付きを照会しない。動かしている点を持つ図形は候補から除く。 | 消す:ソース | `js/edit/EndpointSnapper.js` `findVertexDragSnap` |  |  |
| 14-543 | 54「`isVertexSnap(snap)`（表示を□にするか」 | `isVertexSnap(snap)`は表示を□にするかの照会で、`InputTracker`が結果の種類を解釈しないための受け渡し。 | 消す:ソース | `js/edit/EndpointSnapper.js` `isVertexSnap` |  |  |
| 14-544 | 54「今の`findDrawSnap`・`findDragSnap`」 | `findDrawSnap`・`findDragSnap`・`findDrawnLineSnap`は結合する吸い付きだけの照会として、新しい照会の中で使われる。 | 消す:ソース | `js/edit/EndpointSnapper.js` `findDrawSnap`（JSDoc「`InputTracker`は`findDrawStartSnap`を呼び、その中で使われる」） |  |  |
| 14-545 | 54「名前・引数・結果を変えず」 | 既存の照会の名前・引数・結果を変えていない記録。 | 消す:経緯 |  |  |  |
| 14-546 | 54「（`InputTracker`は呼ばなくなった）」 | `InputTracker`が既存の照会を呼ばなくなった記録。 | 消す:経緯 |  |  |  |
| 14-547 | 54「線を引く手順の追加：`isDrawingLine`」 | `isDrawingLine`は作成途中の図形が続けて引く線の形（直線・開いたパス。区間の種類を問わず、直線・曲線のツールの両方で真）かを返す。図形種別の文字列を比べない（判定は`PathJoinRules.isDrawnLineShape`）。 | 消す:ソース | `js/edit/EndpointSnapper.js` `isDrawingLine`と`js/shapes/PathJoinRules.js` `isDrawnLineShape` |  |  |
| 14-548 | 54「Phase 09-01aで「結合できる」 | `isDrawingLine`を「結合できる線か」から置き換えた時期の記録。 | 消す:経緯 |  |  |  |
| 14-549 | 54「`findDrawnLineSnap`・`getDrawnLineLastPoint`」 | 線を引く手順の`findDrawnLineSnap`・`getDrawnLineLastPoint`・`clickDrawnLine`（判定の順は3章22.）。 | 消す:ソース | `js/edit/EndpointSnapper.js` `clickDrawnLine`（処理順の JSDoc） |  |  |
| 14-550 | 54「`finishDrawnLine`（開いたまま終える。」 | `finishDrawnLine`は開いたまま終える（吸い付きなし＝`replaceDraft`＋`commitDraft`、描き始めが端点＝`cancelDraft`＋`replaceShape`、点が始点だけ＝`cancelDraft`のみ）。描き始めが端点のときは作成途中の線を描いた区間の種類の読み先として渡す（点2つで終えた線は`Line`で区間の種類を持たないため）。 | 消す:ソース | `js/edit/EndpointSnapper.js` `finishDrawnLine`と`js/edit/EndpointSnapper.js` `#reflectDrawnJoin`（`drawnKindSource`） |  |  |
| 14-551 | 54「`commitDrawnLine`からの」 | `commitDrawnLine`からの`#reflectDrawnJoin`の呼び出しは3引数。 | 消す:ソース | `js/edit/EndpointSnapper.js` `commitDrawnLine`（コード） |  |  |
| 14-552 | 54「呼び出しは3引数のまま」 | `#reflectDrawnJoin`の呼び出しを3引数のまま変えていない記録。 | 消す:経緯 |  |  |  |
| 14-553 | 54「・`removeDrawnLinePoint`」 | `removeDrawnLinePoint`は最後の点を消す手順。 | 消す:ソース | `js/edit/EndpointSnapper.js` `removeDrawnLinePoint` |  |  |
| 14-554 | 54「呼び出し元は`InputTracker`のみ」 | 呼び出し元は`InputTracker`のみ（`main.js`が生成して第5引数に注入する）。 | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（クラスの JSDoc「`main.js`が生成して`InputTracker`へ注入する」）と`js/core/InputTracker.js` `InputTracker`（`constructor`の引数の並び。コード）と、呼び出し元が`InputTracker`のみであること（`js/`全体の import 検索。コード） |  |  |
| 14-555 | 54「`core/`は`edit/`をimportしない」 | `core/`は`edit/`をimportしない。 | 残す:1章 |  | PROJECT_ARCHITECTURE.md:385 |  |
| 14-556 | 55「**依存**：`model`は`getEditableShapes`」 | `model`は`getEditableShapes`・`getShapes`（`#toUsableSnap`の判定だけ）・`getDraftShape`・`cancelDraft`・`replaceShape`に加え、線を引く手順で`replaceDraft`・`commitDraft`を使う。 | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（依存の制約） |  |  |
| 14-557 | 55「Phase 11-05で、照会・計画の6か所の」 | 照会・計画の6か所を`getShapes()`から`getEditableShapes()`へ変えた時期の記録。 | 消す:経緯 |  |  |  |
| 14-558 | 55「隠れている・ロックされている線の端点には」 | 隠れている・ロックされている線の端点には吸い付かず、つながらない。 | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（依存の制約「隠れている・ロックされている図形の端点・頂点には吸い付かず、結合・描き足しもしない」） |  |  |
| 14-559 | 55「`editRecorder`（実体`historyManager`）と`screenLengthToWorld`は」 | `editRecorder`と`screenLengthToWorld`は注入で受け取る。 | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（`constructor`） |  |  |
| 14-560 | 55「`try/catch`を持たない。Phase 12-03で」 | `try/catch`を持たない。 | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（依存の制約） |  |  |
| 14-561 | 55「Phase 12-03で`shapes/VertexSnapRules`の」 | `shapes/VertexSnapRules`の`isVertexSnap`・`findVertexSnapTarget`・`chooseSnapTarget`・`isVertexSnapDrawStartShapeType`・`isVertexSnapDrawEndShapeType`をimportする。 | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（import の並び。コード） |  |  |
| 14-562 | 55「（`model`が使うメソッドは変わらない）」 | 吸い付くだけを足しても`model`が使うメソッドが変わらない記録。 | 消す:経緯 |  |  |  |
| 14-563 | 55「候補の選び方・距離・図形種別の分岐は持たない」 | 候補の選び方・距離・図形種別の分岐は持たず、描く図形種別は不透明な値として規則へ渡し、除く図形のidは不透明な値で扱う。 | 消す:ソース | `js/edit/EndpointSnapper.js` `findDrawSnap`（`shapeType`は不透明な値として規則へ渡す）と`js/edit/EndpointSnapper.js` `EndpointSnapper`（依存の制約） |  |  |
| 14-564 | 56「**契約**：`commitDrawnLine`は」 | `commitDrawnLine`は描き始め・描き終えの結果が両方`null`なら何もせず`false`（従来の確定は呼び出し側）。それ以外は`cancelDraft`の後に計画を反映し、計画が何も起こさなければ記録せず、起こすなら`beginEdit`→`replaceShape`（`select: false`）→`commitEdit`の1件。 | 消す:ソース | `js/edit/EndpointSnapper.js` `commitDrawnLine`と`js/edit/EndpointSnapper.js` `#reflectDrawnJoin` |  |  |
| 14-565 | 56「**線を引く手順の記録**」 | 線を引く手順は終え方ごとに1回`beginEdit`→反映→`commitEdit`の1件で記録する（吸い付きなし・始点で閉じる＝`replaceDraft`→`beginEdit`→`commitDraft`→`commitEdit`、描き足し・つながり・既存の線を閉じる＝`cancelDraft`→`beginEdit`→`replaceShape`→`commitEdit`）。 | 消す:ソース | `js/edit/EndpointSnapper.js` `#commitDrawnShape`と`js/edit/EndpointSnapper.js` `#reflectDrawnJoin` |  |  |
| 14-566 | 56「（Phase 11-03：`#commitDrawnShape`の」 | 確定した線を描き込む先（行の上・フォルダの中の一番上・一番下。無ければ末尾）へ入れる（`commitDraft`に`atInsertTarget: true`を渡す）。 | 消す:ソース | `js/edit/EndpointSnapper.js` `#commitDrawnShape`と`js/core/VectorModel.js` `commitDraft`（`atInsertTarget`） |  |  |
| 14-567 | 56「（Phase 11-03：」 | 描き込む先へ入れるようにした時期の記録。 | 消す:経緯 |  |  |  |
| 14-568 | 56「描き終えた線は描き込む先になり」 | 描き終えた線は描き込む先になり、描き足し・つなげる・閉じる（`replaceShape`・`select: false`）では選択集合が空なら結果の図形が描き込む先になる。位置は元のまま。 | 消す:ソース | `js/core/VectorModel.js` `commitDraft`（確定した図形のすぐ上が新しい描き込む先）と`js/core/VectorModel.js` `replaceShape`（`select`が偽で選択集合が空なら結果の図形のすぐ上が描き込む先） |  |  |
| 14-569 | 56「`commitDrawnLine`の中身は非公開`#reflectDrawnJoin`へ切り出したが」 | `commitDrawnLine`の中身を`#reflectDrawnJoin`へ切り出したが、ふるまい・順序・戻り値は不変であるという記録。 | 消す:経緯 |  |  |  |
| 14-570 | 56「点を打つ（`replaceDraft`）」 | 点を打つ（`replaceDraft`）・最後の点を消す（`replaceDraft`、点が1つなら`cancelDraft`）は記録先に触れない。何も起きない計画（点が1つ・重なって足す点が無い等）は記録しない。 | 消す:ソース | `js/edit/EndpointSnapper.js` `clickDrawnLine`（点を打つ。記録先に触れない）・`removeDrawnLinePoint`（記録先に触れない）・`#reflectDrawnJoin`（計画が`null`なら記録しない） |  |  |
| 14-571 | 56「`joinDraggedEndpoint`は記録しない」 | `joinDraggedEndpoint`は記録しない（呼び出し側がドラッグの開始で開いた編集操作の中で呼び、確定も呼び出し側）。冒頭で`#toUsableSnap`を通すため、吸い付くだけを渡されたら`planEndpointDragJoin`が`null`になり`false`を返してモデルに触れない。 | 消す:ソース | `js/edit/EndpointSnapper.js` `joinDraggedEndpoint` |  |  |
| 14-572 | 56「Phase 12-03から冒頭で」 | `joinDraggedEndpoint`が`#toUsableSnap`を通すようにした時期の記録。 | 消す:経緯 |  |  |  |
| 14-573 | 56「`commitDrawnLine`の両方が吸い付くだけ」 | `commitDrawnLine`は両方が吸い付くだけ（または`null`）なら何もせず`false`（弧・矩形・円のツールの描き終えは`InputTracker`が`commitDraft`する）。 | 消す:ソース | `js/edit/EndpointSnapper.js` `commitDrawnLine` |  |  |
| 14-574 | 56「今までどおり`commitDraft`する」 | 弧・矩形・円のツールの確定が以前と同じである記録。 | 消す:経緯 |  |  |  |
| 14-575 | 56「作成モードでは選択しない」 | 作成モードでは選択しない（`select: false`）、ドラッグでは結果だけを選択する（`select: true`）。 | 消す:ソース | `js/edit/EndpointSnapper.js` `#reflectDrawnJoin`と`js/edit/EndpointSnapper.js` `joinDraggedEndpoint` |  |  |
| 14-576 | 56「操作モード・図形種別の分岐・図形固有」 | 操作モード・図形種別の分岐・図形固有のプロパティ名を知らない（図形種別の判定は`EndpointSnapRules`、端点のハンドルの判定は`resolveDragEndpoint`経由）。 | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（依存の制約） |  |  |
| 14-577 | 57「**注意**：`resolveDragEndpoint`は」 | `resolveDragEndpoint`は図形が`getEditableShapes()`に無ければ`null`（隠れている・ロックされている図形の端点のハンドルは対象外）。 | 消す:ソース | `js/edit/EndpointSnapper.js` `resolveDragEndpoint` |  |  |
| 14-578 | 57「Phase 11-05。隠れている・」 | `resolveDragEndpoint`の対象を変えた時期の記録。 | 消す:経緯 |  |  |  |
| 14-579 | 57「**引き始めた後で、描き始めの線が」 | 引き始めた後で描き始めの線が変えられなくなったとき、引いた線が消えないよう、非公開`#toUsableSnap`が`commitDrawnLine`・`clickDrawnLine`・`finishDrawnLine`・`findDrawnLineSnap`・`findDrawnLinePointSnap`・`joinDraggedEndpoint`の冒頭で、吸い付くだけなら`null`にし（吸い付くだけを結合として扱わない唯一の関門）、`getShapes()`にあるのに`getEditableShapes()`に無い図形の端点の吸い付きを`null`にする。結果、端点につながらず新しい線として残る。 | 消す:ソース | `js/edit/EndpointSnapper.js` `#toUsableSnap`と`js/edit/EndpointSnapper.js` `EndpointSnapper`（先頭の責務定義・依存の制約） | PROJECT_ARCHITECTURE.md:928 |  |
| 14-580 | 57「Phase 12-03で足した`joinDraggedEndpoint`」 | `joinDraggedEndpoint`を`#toUsableSnap`の対象に足した時期の記録。 | 消す:経緯 |  |  |  |
| 14-581 | 57「`null`と同じに扱われるため、`clickDrawnLine`では」 | 吸い付くだけは`null`と同じに扱われるため、`clickDrawnLine`では始点で閉じる・端点につながって終えるに当たらず、最後の点と重なる判定の後で点を打つ。描き始めが吸い付くだけの線は新しい線として扱う。 | 消す:ソース | `js/edit/EndpointSnapper.js` `clickDrawnLine`（処理順） |  |  |
| 14-582 | 57「`replaceShape`の戻り値は見ない」 | `#reflectDrawnJoin`は`replaceShape`の戻り値を見ない（計画が有効なら`null`にならないため）。 | 移す:JSDoc | `js/edit/EndpointSnapper.js` `#reflectDrawnJoin` |  |  |
| 14-583 | 58「**StylePanelRules.js**」 | StylePanelRulesはオプションバーに出す値の算出の規則。状態を持たない`export`した関数と定数のみ（流れは3章13.）。 | 消す:ソース | `js/edit/StylePanelRules.js` `StylePanelRules`（先頭の責務定義・`export`の並び。コード） |  |  |
| 14-584 | 59「**公開**：`STROKE_WIDTH_MIN`」 | 公開は`STROKE_WIDTH_MIN`・`STROKE_WIDTH_MAX`・`toColorInputValue`・`parseStrokeWidthInput`・`nextEnabledOnToggle`（ONならOFF、OFFまたはそろっていない（`null`）ならON）・`buildStylePanelView`と typedef`StylePanelView`ほか。 | 消す:ソース | `js/edit/StylePanelRules.js` `nextEnabledOnToggle`（JSDoc）と`js/edit/StylePanelRules.js` `StylePanelRules`（export の並び。コード） |  |  |
| 14-585 | 59「（`StylePanelView`は`stroke`」 | `StylePanelView`は`stroke`・`strokeWidth`・`fill`のみ。 | 消す:ソース | `js/edit/StylePanelRules.js` `StylePanelView`（typedef） |  |  |
| 14-586 | 59「`source`・`selectedCount`はPhase 07-02で削除」 | `StylePanelView`から`source`・`selectedCount`を削除した記録。 | 消す:経緯 |  |  |  |
| 14-587 | 60「**読むもの**：図形の共通プロパティ」 | 読むのは図形の共通プロパティのスタイル3つと`isFillable()`。importなし・DOMに触れない・図形種別の分岐なし。 | 消す:ソース | `js/edit/StylePanelRules.js` `buildStylePanelView`（JSDoc「読むのは図形の共通プロパティ…と`isFillable()`だけ」）と`js/edit/StylePanelRules.js` `StylePanelRules`（先頭の責務定義「importを持たない」） |  |  |
| 14-588 | 60「色名の解釈にはDOMが要るため」 | 色名の解釈にはDOMが要るため、`#rrggbb`・`#rgb`以外の色は変換しない（`null`）。 | 消す:ソース | `js/edit/StylePanelRules.js` `toColorInputValue` |  |  |
| 14-589 | 61「**Phase 07-04の追加**」 | Phase 07-04で追加した項目の見出し。 | 消す:経緯 |  |  |  |
| 14-590 | 61「`RESET_COLORS_STYLE`（`D`の値」 | `RESET_COLORS_STYLE`は`D`の値（線あり黒・塗りあり白・太さを含まない凍結したオブジェクト）で唯一の定義箇所。`core/VectorModel`の`DEFAULT_NEW_SHAPE_STYLE`（起動時の既定）とは色の値が重なるだけの別の定義。 | 消す:ソース | `js/edit/StylePanelRules.js` `RESET_COLORS_STYLE` | PROJECT_ARCHITECTURE.md:746 |  |
| 14-591 | 61「`sampleStyleFromShape(shape)`（スポイトの」 | `sampleStyleFromShape(shape)`はスポイトの手本の図形から取り込む値（線の色・太さ、`isFillable()`が真のときだけ塗りの色）を返す。検証・変換をせず、図形を書き換えず、新しいオブジェクトを返す。 | 消す:ソース | `js/edit/StylePanelRules.js` `sampleStyleFromShape` |  |  |
| 14-592 | 61「・typedef`StyleApplication`」 | typedef`StyleApplication`は`sampleStyleFromShape`が返し`applyStyle`へ渡す値の形。 | 消す:ソース | `js/edit/StylePanelRules.js` `StyleApplication`（typedef） |  |  |
| 14-593 | 62「**使う側**：`ShapeStyleEditor`と」 | 使う側は`ShapeStyleEditor`と`StyleEyedropper`（`sampleStyleFromShape`のみ）。 | 消す:ソース | `js/edit/StyleEyedropper.js` `StyleEyedropper`（`sampleStyleFromShape`の import。コード）と`js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（import。コード） |  |  |
| 14-594 | 63「**Phase 12-04の追加（」 | Phase 12-04で追加した項目の見出し。 | 消す:経緯 |  |  |  |
| 14-595 | 63「`fillableShapes`を足した」 | `buildStylePanelView`に省ける引数`fillableShapes`を足した記録。 | 消す:経緯 |  |  |  |
| 14-596 | 63「塗りの欄の有効・値はこの並びで決める」 | 塗りの欄の有効・値は`fillableShapes`の並びで決める。省くと`selectedShapes.filter(isFillable)`。 | 消す:ソース | `js/edit/StylePanelRules.js` `buildStylePanelView`（`fillableShapes`の JSDoc） |  |  |
| 14-597 | 63「結果は変わらない。複合パス」 | `fillableShapes`を省いたときの結果が以前と変わらない記録。 | 消す:経緯 |  |  |  |
| 14-598 | 63「複合パスの中の図形を読み替えたとき」 | 複合パスの中の図形を読み替えたとき、一番下の図形は`isFillable()`を問わず塗りの対象になるため、呼び出し側（`ShapeStyleEditor`）が`resolveStyleTargets`の`fillShapes`を渡す。 | 消す:ソース | `js/core/CompoundPathRules.js` `resolveStyleTargets`（一番下の図形は塗りの対象にも入れる）と`js/edit/ShapeStyleEditor.js` `getPanelView`（`fillableShapes`を渡す。コード） | PROJECT_ARCHITECTURE.md:756 |  |
| 14-599 | 63「ほかは変えていない。importなしのまま」 | ほかは変えていない・importなしのままという記録。 | 消す:経緯 |  |  |  |
| 14-600 | 64「**ShapeStyleEditor.js**」 | ShapeStyleEditorはオプションバーでの変更を選択中の変えられる図形（または直前に使った値）へ反映する1件の編集操作の手順と、オプションバーが覚えている色の保持を担う（規則は`StylePanelRules`。流れと設計判断は3章13.）。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（先頭の責務定義） |  |  |
| 14-601 | 64「Phase 11-05。隠れている・」 | 変えられる図形だけを対象にした時期の記録。 | 消す:経緯 |  |  |  |
| 14-602 | 64「識別子の「Panel」は」 | 識別子の「Panel」は表示の部品一般を指す名前として残している（実体はオプションバー）。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（クラスの JSDoc）と`js/edit/StylePanelRules.js` `StylePanelRules`（先頭の責務定義） |  |  |
| 14-603 | 65「**公開メソッド**：`getPanelView`」 | 公開メソッドは`getPanelView`・`setStrokeEnabled`・`setFillEnabled`・`toggleStrokeEnabled`・`toggleFillEnabled`・`setStrokeWidth`・`previewColor`・`commitColor`・`finishColorPreview`。ON/OFFのボタン用の`toggle*`はピッカー操作中の記録を確定してから`getPanelView()`の有無に`nextEnabledOnToggle`を当てて`setStrokeEnabled`・`setFillEnabled`と同じ経路で反映する。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `#toggleEnabled`（JSDoc）と`js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（メソッドの並び。コード） |  |  |
| 14-604 | 65「`setStrokeEnabled`・`setFillEnabled`は公開のまま残す」 | `setStrokeEnabled`・`setFillEnabled`を公開のまま残している記録。 | 消す:経緯 |  |  |  |
| 14-605 | 65「呼び出し元は`main.js`のコールバック」 | 呼び出し元は`main.js`のコールバック（`OptionBarStyleGroup`経由）と表示の同期（`syncOptionBarStyleGroup`が`getPanelView`を呼ぶ）。 | 消す:ソース | `js/main.js` `syncOptionBarStyleGroup`（JSDoc「`shapeStyleEditor.getPanelView()`…に同期する」）と、`new OptionBarStyleGroup`の注入のコールバック（コメント「コールバックはshapeStyleEditorのメソッドを呼ぶだけ」・コード） | PROJECT_ARCHITECTURE.md:744 |  |
| 14-606 | 65「各変更メソッドは受理したか」 | 各変更メソッドは受理したか（`boolean`）を返す。`finishColorPreview`はピッカー操作中の記録を確定するだけで戻り値は無い。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（各メソッドの`@returns`・`finishColorPreview`） |  |  |
| 14-607 | 66「**依存**：`model`は`getShapes`」 | `model`は`getShapes`（プレビューした図形が残っているかの判定だけ）・`getEditableSelectedShapes`（図形への反映の対象）・`getNewShapeStyle`・`updateNewShapeStyle`・`updateShapeStyles`のみ使う。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（依存の制約・`constructor`） |  | 相違 |
| 14-608 | 66「（Phase 11-05で`getShapes`・」 | `getEditableSelectedShapes`に変えた時期の記録。 | 消す:経緯 |  |  |  |
| 14-609 | 66「`editRecorder`（実体`historyManager`）は」 | `editRecorder`は注入で受け取る。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（依存の制約） |  |  |
| 14-610 | 66「importは`./StylePanelRules.js`のみ」 | importは`./StylePanelRules.js`のみ。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（依存の制約） |  | 相違 |
| 14-611 | 66「DOMなし・`try/catch`なし」 | DOMなし・`try/catch`なし・ドラッグ中の判定なし（判定すると太さの欄に打ち込んで`Enter`を押さずにキャンバスを押したときに入力が失われるため）。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（依存の制約「知らないこと：DOM」・前提「ドラッグ中を判定しない」）・`try/catch`なし（コード） |  |  |
| 14-612 | 67「**契約**：図形への書き換えは」 | 図形への書き換えは`model.updateShapeStyles`へ渡すだけ（直接代入しない）。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（クラスの JSDoc） |  |  |
| 14-613 | 67「選択中の変えられる図形が無いとき」 | 選択中の変えられる図形が無いとき（変えられないものだけを選んでいるときを含む）は直前に使った値だけを変え、履歴に記録しない。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（クラスの JSDoc） |  |  |
| 14-614 | 67「色の欄はピッカー操作中」 | 色の欄はピッカー操作中（`previewColor`）は履歴を開かずに図形へ反映し、確定（`commitColor`・`finishColorPreview`・他の変更メソッドの冒頭）で開始時の色へ戻してから`beginEdit`→最後の色→`commitEdit`の1件にする。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（ピッカー操作中の記録の方式）と`js/edit/ShapeStyleEditor.js` `#finishPreview` |  |  |
| 14-615 | 67「記録した図形インスタンスが」 | 記録した図形インスタンスが`model.getShapes()`（全部。`getEditableShapes()`ではない）から1つでも無くなっていれば記録せず捨てる（ピッカーを開いたまま一覧でその図形をロックしても、変えられる間に付けた色を1件として記録し終えるため）。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `#finishPreview` |  |  |
| 14-616 | 67「（全部。Phase 11-05：」 | `getShapes()`で見るようにした時期の記録。 | 消す:経緯 |  |  |  |
| 14-617 | 67「**`getPanelView()`は覚えている色を更新する」 | `getPanelView()`は覚えている色を更新するため純粋な照会ではなく、`main.js`の表示の同期と`ShapeStyleEditor`の内部以外から呼ばない。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `getPanelView` | PROJECT_ARCHITECTURE.md:744 |  |
| 14-618 | 67「直前に使った値を更新するのはこのクラスだけ」 | 新しく描く図形の直前に使った値を更新するのは`ShapeStyleEditor`だけ。 | 保留 | 2章（概念「新しく描く図形の直前に使った値の更新」の持ち主`ShapeStyleEditor`）に当たるか、`applyStyle`の JSDoc の記述だけでよいか決められない |  |  |
| 14-619 | 67「`COLOR_ITEMS`の`shapeKey`は」 | `COLOR_ITEMS`の`shapeKey`は直前に使った値（`NewShapeStyle`）の色のキー名と同じ前提で、項目を足すときは両方をそろえる。 | 移す:JSDoc | `js/edit/ShapeStyleEditor.js` `COLOR_ITEMS`（JSDoc に「項目を足すときは`NewShapeStyle`のキーとそろえる」を足す。「同じ名前」はすでにある） |  |  |
| 14-620 | 68「**`applyStyle`・`resetColors`（Phase 07-04。」 | `applyStyle`・`resetColors`を足した時期の記録（見出し）。 | 消す:経緯 |  |  |  |
| 14-621 | 68「呼び出し元は`D`のコールバック」 | 呼び出し元は`D`のコールバックと`StyleEyedropper`が注入する`applyStyle`。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（クラスの JSDoc「`D`・スポイトが使う」） |  |  |
| 14-622 | 68「`applyStyle(style)`は`StyleApplication`の」 | `applyStyle(style)`は`StyleApplication`の自身のプロパティとして持つ項目だけを、選択中の変えられる図形（線の色・太さは全図形、塗りの色は塗れる形だけ）へ1件の編集操作で反映し、選択の有無によらず直前に使った値へ`updateNewShapeStyle`の1回で写す。冒頭でピッカー操作中の記録を確定する。3項目のどれも持たなければ`false`。値の検証・変換をしない。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `applyStyle` |  |  |
| 14-623 | 68「`resetColors()`は`applyStyle(RESET_COLORS_STYLE)`」 | `resetColors()`は`applyStyle(RESET_COLORS_STYLE)`（常に`true`）（流れと設計判断は3章13.・16.）。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `resetColors` |  |  |
| 14-624 | 69「**複合パスの読み替え（Phase 12-04。」 | 複合パスの読み替えを足した時期の記録（見出し）。 | 消す:経緯 |  |  |  |
| 14-625 | 69「反映先・表示の対象は、非公開の`#styleTargets()`が」 | 反映先・表示の対象は、非公開の`#styleTargets()`が`resolveStyleTargets(model.getEditableSelectedShapes(), model.getCompoundPaths())`で求めた`{ shapes, fillShapes }`。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `#styleTargets` |  |  |
| 14-626 | 69「（従来の「選択中の変えられる図形」を置き換えた）」 | 反映先を従来の「選択中の変えられる図形」から置き換えた記録。 | 消す:経緯 |  |  |  |
| 14-627 | 69「複合パスの中の図形は、その複合パスの一番下の図形へ読み替え」 | 複合パスの中の図形は、その複合パスの一番下の図形へ読み替え（同じ複合パスは最初の1回だけ・並びは最初に出た順）、一番下の図形は`isFillable()`を問わず塗りの対象に入る。そうでない図形はそのまま（塗りの対象は`isFillable()`が真のものだけ）。 | 消す:ソース | `js/core/CompoundPathRules.js` `resolveStyleTargets` | PROJECT_ARCHITECTURE.md:756 |  |
| 14-628 | 69「`COLOR_ITEMS`の`selectTargets`は」 | `COLOR_ITEMS`の`selectTargets`は線＝`targets.shapes`・塗り＝`targets.fillShapes`。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `COLOR_ITEMS`（コード・JSDoc） |  |  |
| 14-629 | 69「`getPanelView`は`selectedShapes: targets.shapes」 | `getPanelView`は`selectedShapes`・`fillableShapes`に読み替えた対象を渡し、`setStrokeWidth`・`applyStyle`・`previewColor`・`#setEnabled`も読み替えた対象を使う。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `getPanelView`（コード） |  |  |
| 14-630 | 69「（`#finishPreview`は変えない）」 | `#finishPreview`は変えていない記録。 | 消す:経緯 |  |  |  |
| 14-631 | 69「**一番下の図形がロックされた複合パスは」 | 一番下の図形がロックされた複合パスは反映先からも表示からも外す（`baseEditable`が偽）。読み替えた対象が空なら選択なしと同じ表示＝直前に使った値だけ。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（クラスの JSDoc「一番下がロックされた複合パスの分は外す」「選択なしと同じ」）と`js/core/CompoundPathRules.js` `resolveStyleTargets`（`baseEditable`が偽の複合パスは飛ばす） |  |  |
| 14-632 | 69「表示だけ一番下の値を出すと」 | 外す理由は、表示だけ一番下の値を出すと、変えても変わらない値が出るため。 | 移す:JSDoc | `js/edit/ShapeStyleEditor.js` `#styleTargets`（JSDoc に理由を足す） |  |  |
| 14-633 | 69「複合パスが無ければ今までと同じ値・同じ呼び出し」 | 複合パスが無ければ以前と同じ値・同じ呼び出しである記録。 | 消す:経緯 |  |  |  |
| 14-634 | 69「依存の`model`は`getCompoundPaths`も使う」 | `model`は`getCompoundPaths`も使い、importは`./StylePanelRules.js`と`../core/CompoundPathRules.js`の`resolveStyleTargets`。 | 消す:ソース | `js/edit/ShapeStyleEditor.js` `ShapeStyleEditor`（依存の制約） |  |  |
| 14-635 | 69「`test/edit/CompoundStyle.test.js`（15件。」 | 複合パスの中の図形へのスタイル変更（`ShapeStyleEditor`）とスポイトが一番下の図形へ読み替えられることを確かめるテストが`test/edit/CompoundStyle.test.js`にある。 | 消す:ソース | `test/edit/CompoundStyle.test.js` `CompoundStyle.test.js`（先頭の責務定義） |  |  |
| 14-636 | 69「（15件。`16_test.md`）」 | テストの件数の記録。 | 消す:経緯 |  |  |  |
| 14-637 | 70「**ShapeOrderRules.js**」 | ShapeOrderRulesは選択中の要素の重なり順の変更の規則を、状態を持たない`export`した関数と定数のみで担う（流れは3章14.）。 | 消す:ソース | `js/edit/ShapeOrderRules.js` `ShapeOrderRules`（先頭の責務定義・`export`の並び。コード） |  |  |
| 14-638 | 71「**公開**：`ShapeOrderOperation`」 | 公開は`ShapeOrderOperation`（4操作の値の唯一の定義）・`reorderSelected`・`canReorderSelected`。 | 消す:ソース | `js/edit/ShapeOrderRules.js` `ShapeOrderOperation`（JSDoc「操作の値の唯一の定義」） |  |  |
| 14-639 | 72「**読むもの**：並びと選択の有無のみ」 | 読むのは並びと選択の有無のみ。importなし・DOMに触れない・要素を不透明に扱い（`===`でのみ比べる）図形の形・種別・プロパティを読まない。未知の操作は`Error`。 | 消す:ソース | `js/edit/ShapeOrderRules.js` `reorderSelected`（`@param`・`@throws`）と`js/edit/ShapeOrderRules.js` `ShapeOrderRules`（先頭の責務定義） |  |  |
| 14-640 | 72「`canReorderSelected`は`reorderSelected`の結果との比較」 | `canReorderSelected`は`reorderSelected`の結果との比較で、手順の「何もしない」の判定をこの1か所に保つ。 | 消す:ソース | `js/edit/ShapeOrderRules.js` `canReorderSelected` | PROJECT_ARCHITECTURE.md:759 |  |
| 14-641 | 72「（Phase 11-03で押せる/押せないの表示がなくなり」 | 押せる/押せないの表示がなくなった時期の記録。 | 消す:経緯 |  |  |  |
| 14-642 | 72「`ShapeOrderEditor.apply`だけが使う」 | `canReorderSelected`は`ShapeOrderEditor.apply`だけが使う。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `#resolveOrderPlan`（コード） |  | 相違 |
| 14-643 | 73「**使う側**：`ShapeOrderEditor`と」 | 使う側は`ShapeOrderEditor`と`main.js`（定数のみ）。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（import。コード）・`js/main.js`（import。コード）・`js/wiring/MenuBarWiring.js` `MenuBarWiring`（import。コード） |  | 相違 |
| 14-644 | 74「**ShapeOrderEditor.js**」 | ShapeOrderEditorは選んでいるまとまり（図形・フォルダ）の重なり順を、規則で求めた兄弟の並びごとの並びを履歴の記録で挟んで`VectorModel`へ渡す1件の編集操作の手順を担う（流れと設計判断は3章14.）。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（先頭の責務定義） |  |  |
| 14-645 | 74「Phase 11-03で、オプションバーの重なり順のボタンを」 | 押せる/押せないの照会`getAvailability`と型`ShapeOrderAvailability`を消した記録。 | 消す:経緯 |  |  |  |
| 14-646 | 74「Phase 11-04bで、一覧の行のドラッグの手順を」 | 行のドラッグの手順を`moveTo`へ置き換え、`applyOrder`・`#commitOrder`を消した記録。 | 消す:経緯 |  |  |  |
| 14-647 | 75「**公開メソッド**：`apply`・`moveTo」 | 公開メソッドは`apply`・`moveTo`・`canApply(operation)`。`canApply`は`apply(operation)`が並びを変えうるかを、記録先を呼ばず何も変えずに返す照会で、`apply`と同じ`#resolveOrderPlan`で決めるため結果は`apply`が何かするかと一致する。未知の操作は`Error`。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `canApply` |  |  |
| 14-648 | 75「（Phase 11-04b）」 | `moveTo`を足した時期の記録。 | 消す:経緯 |  |  |  |
| 14-649 | 75「テスト：`test/edit/ShapeOrderEditor.availability.test.js`」 | `canApply`が`apply`の結果と一致することを確かめるテストが`test/edit/ShapeOrderEditor.availability.test.js`にある。 | 消す:ソース | `test/edit/ShapeOrderEditor.availability.test.js` `ShapeOrderEditor.availability.test.js`（先頭の責務定義） |  |  |
| 14-650 | 75「呼び出し元は`main.js`（`apply`は」 | 呼び出し元は`main.js`（`apply`は`performShapeOrder`＝キーとメニューの重なり順の4項目、`moveTo`は`ItemListWiring`へ注入する`applyRowDrop`）と、`wiring/MenuBarWiring`（`canApply`＝メニューの重なり順の4項目の押せる/押せない）。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（クラスの JSDoc「`apply`はキー（`performShapeOrder`）の手順、`moveTo`は一覧の行のドラッグの手順」）と`js/wiring/MenuBarWiring.js` `MenuBarWiring`（typedef の`shapeOrderEditor`「`canApply(operation)`の照会」） |  |  |
| 14-651 | 76「**`apply(operation)`の手順（Phase 11-04a）**」 | `apply(operation)`の手順を足した時期の記録（見出し）。 | 消す:経緯 |  |  |  |
| 14-652 | 76「`model.getItems()`から`listSiblingLists`で」 | `apply`は`model.getItems()`から兄弟の並びを作り、選んでいるまとまりのidを求める。どの並びでも`canReorderSelected`が偽なら何も呼ばずに`false`（`beginEdit`も呼ばない。未知の操作の`Error`は`beginEdit`より前）。1つでも真なら`beginEdit`→`rearrangeItems(…)`→`commitEdit`で1件、戻り値は`rearrangeItems`の結果。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `apply` |  |  |
| 14-653 | 76「動くのは兄弟の並びごとで」 | 動くのは兄弟の並びごとで、隣のフォルダの中へは入らない。フォルダは並びの1要素として動き、選んでいるフォルダの中の並びには「選択中」が無いため動かない。フォルダの無い絵では並びが1つ。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `apply`（JSDoc）と`js/core/GroupTreeRules.js` `listSiblingLists`（コード） |  |  |
| 14-654 | 76「（`ShapeOrderRules`の関数へは要素そのもの＋`isUnit`を渡す。」 | `ShapeOrderRules`の関数へは要素そのもの＋`isUnit`を渡し、`ShapeOrderRules`は変えていない。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `apply`（`reorderSelected(list, isUnit, operation)`。コード） |  |  |
| 14-655 | 76「`ShapeOrderRules`は変えていない」 | `ShapeOrderRules`を変えていない記録。 | 消す:経緯 |  |  |  |
| 14-656 | 76「結果は今と同じ」 | フォルダの無い絵での結果が以前と同じである記録。 | 消す:経緯 |  |  |  |
| 14-657 | 76「テスト：`test/edit/ShapeOrderEditor.groups.test.js`」 | 重なり順のキーが、まとまりを単位に兄弟の並びごとに動くことを確かめるテストが`test/edit/ShapeOrderEditor.groups.test.js`にある。 | 消す:ソース | `test/edit/ShapeOrderEditor.groups.test.js` `ShapeOrderEditor.groups.test.js`（先頭の責務定義） |  |  |
| 14-658 | 76「（13件）」 | テストの件数の記録。 | 消す:経緯 |  |  |  |
| 14-659 | 77「**`moveTo(ids, place)`**（Phase 11-04b。」 | `moveTo`を足した時期の記録（見出し）。 | 消す:経緯 |  |  |  |
| 14-660 | 77「→ boolean：`nextItems = moveItems(」 | `moveTo(ids, place)`は`moveItems`で新しい入れ子を求め、`null`か`isSameTree`が真なら何も呼ばず`false`（`beginEdit`も呼ばない）。そうでなければ`beginEdit`→`rearrangeItems`→`commitEdit`で1件、戻り値は`rearrangeItems`の戻り値。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `moveTo` |  |  |
| 14-661 | 77「（`ItemPlaceRules`＝`62_ItemPlaceRules.md`。」 | `ItemPlaceRules`の説明が`62_ItemPlaceRules.md`にあるという分冊への案内。 | 保留 | 分冊への案内文で、書き直し後の資料に分冊が残るか未定のため決められない |  |  |
| 14-662 | 77「選択・選んでいるフォルダは`rearrangeItems`の既定」 | 選択・選んでいるフォルダは`rearrangeItems`の既定（今の値を候補に、不変条件で絞る）に任せ、折りたたみは変えない（開かない）。選択が空でも働く。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `moveTo`（JSDoc）と`js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（前提「`moveTo`は選択が空でも働く」） |  |  |
| 14-663 | 77「空になったフォルダは残る」 | 行のドラッグで動かして空になったフォルダは残る。 | 移す:JSDoc | `js/edit/ShapeOrderEditor.js` `moveTo`（JSDoc に足す） |  |  |
| 14-664 | 77「ドラッグ中でないことは呼び出し側（一覧の行のドラッグの配線）が守る」 | ドラッグ中でないことは呼び出し側（一覧の行のドラッグの配線）が守る。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（前提） |  |  |
| 14-665 | 77「入れられない場所かどうかの判定は」 | 入れられない場所かどうかの判定は`ItemPlaceRules.canMoveItems`（`moveItems`の中でも見るが、表示・離したときの判定は`ItemListRowDrag`が注入された`canDrop`で先に行う）。 | 消す:ソース | `js/core/ItemPlaceRules.js` `canMoveItems`（「唯一の判定箇所」）と`js/wiring/ItemListRowDrag.js` `ItemListRowDrag`（`canDrop`。コード） |  |  |
| 14-666 | 77「テスト：`test/edit/ShapeOrderEditor.move.test.js」 | `moveTo`の振る舞いを確かめるテストが`test/edit/ShapeOrderEditor.move.test.js`にある。 | 消す:ソース | `test/edit/ShapeOrderEditor.move.test.js` `ShapeOrderEditor.move.test.js`（先頭の責務定義） |  |  |
| 14-667 | 77「（15件）」 | テストの件数の記録。 | 消す:経緯 |  |  |  |
| 14-668 | 78「**依存**：`model`は`getItems`」 | `model`は`getItems`・`isSelected`・`getSelectedGroupIds`・`rearrangeItems`のみ使い、`editRecorder`は注入で受け取る。importは`./ShapeOrderRules.js`と`core/GroupTreeRules`・`core/GroupSelectionRules`・`core/ItemPlaceRules`のみ。DOMなし・`try/catch`なし。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（依存の制約） |  |  |
| 14-669 | 78「（Phase 11-04bで`getShapes`・」 | `getShapes`・`reorderShapes`を使わなくなった記録。 | 消す:経緯 |  |  |  |
| 14-670 | 78「**Phase 11-05：表示・ロックの影響を受けない**」 | 隠れている・ロックされているまとまりも、キー・行のドラッグで並べ替え・出し入れできる。選んでいるまとまりは`isSelected`・`getSelectedGroupIds()`＝全部の選択から求める。 | 移す:JSDoc | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（クラスの JSDoc に「表示・ロックの影響を受けない」を足す） |  |  |
| 14-671 | 78「変えていない）。DOMなし」 | 表示・ロックの扱いを変えていない記録。 | 消す:経緯 |  |  |  |
| 14-672 | 78「Phase 11-05：」 | 表示・ロックの影響を受けない扱いを決めた時期の記録。 | 消す:経緯 |  |  |  |
| 14-673 | 79「**契約**：並びが変わらない操作では」 | 並びが変わらない操作では何もせず（`beginEdit`も呼ばず）記録しない。履歴へは1件記録する。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `apply`・`moveTo` |  |  |
| 14-674 | 79「ドラッグ中でないことは呼び出し側（`apply`は」 | ドラッグ中でないことは呼び出し側（`apply`は`performShapeOrder`、`moveTo`は一覧の行のドラッグの配線）の責務。進行中の入力操作の中断・モード切り替えは行わない（選択モード以外では選択集合が空のため何もしない）。 | 消す:ソース | `js/edit/ShapeOrderEditor.js` `ShapeOrderEditor`（前提） |  |  |
| 14-675 | 80「**ShapeAlignRules.js**」 | ShapeAlignRulesは選んでいる中の変えられる図形の外枠の整列・分布の規則で、状態を持たない`export`した関数と定数のみ（流れと設計判断は3章21.）。 | 消す:ソース | `js/edit/ShapeAlignRules.js` `ShapeAlignRules`（先頭の責務定義・`export`の並び。コード） |  |  |
| 14-676 | 80「（Phase 08-05で新設。」 | `ShapeAlignRules`を新設した時期と`ShapeOrderRules`との並びの記録。 | 消す:経緯 |  |  |  |
| 14-677 | 81「**公開**：`ShapeAlignOperation`」 | 公開は`ShapeAlignOperation`（8操作の値の唯一の定義。凍結）・`computeAlignMoves(items, operation)`（`items`＝`{ id, bounds }`の配列→動く図形だけの`{ id, dx, dy }`の配列）・`canApplyAlign(items, operation)`（`computeAlignMoves(...).length > 0`）。 | 消す:ソース | `js/edit/ShapeAlignRules.js` `computeAlignMoves`・`canApplyAlign`・`ShapeAlignOperation`（コード・JSDoc） | PROJECT_ARCHITECTURE.md:899 |  |
| 14-678 | 82「**読むもの**：`id`と外枠の数値だけ」 | 読むのは`id`と外枠の数値だけ。importなし・DOMに触れない。 | 消す:ソース | `js/edit/ShapeAlignRules.js` `ShapeAlignRules`（先頭の責務定義「図形は`id`と外枠の数値だけで扱う（importなし）」） |  |  |
| 14-679 | 82「**全体の範囲は関数の中で」 | 全体の範囲は関数の中で`items`の外枠の和として求める（別の引数で受け取らない）。外枠の値が有限であることは呼び出し側の前提で検証しない。 | 消す:ソース | `js/edit/ShapeAlignRules.js` `computeAlignMoves` |  |  |
| 14-680 | 83「**契約**：未知の操作は計算の前に」 | 未知の操作は計算の前に`Error`（`items`が空でも）。件数が下限未満（整列2・分布3）は空配列。 | 消す:ソース | `js/edit/ShapeAlignRules.js` `computeAlignMoves`・`MIN_ITEMS_FOR_ALIGN`・`MIN_ITEMS_FOR_DISTRIBUTE` |  |  |
| 14-681 | 83「分布は`items`のコピーを軸の`min`の昇順」 | 分布は`items`のコピーを軸の`min`の昇順（安定）に並べ、先頭を全体の端に置いて外枠どうしのすき間を等しくする（すき間が負でも同じ手順）。 | 消す:ソース | `js/edit/ShapeAlignRules.js` `computeAlignMoves`（規則の JSDoc）と`js/edit/ShapeAlignRules.js` `computeAxisMoves` |  |  |
| 14-682 | 83「移動量0の判定は許容量`1e-9`」 | 移動量0の判定は許容量`1e-9`（誤差で極小の移動量が出る分布で「押せるのに変わらない」ボタンを残さないため）で、含める移動量は計算した値のまま（丸めない）。 | 消す:ソース | `js/edit/ShapeAlignRules.js` `ZERO_MOVE_EPSILON`・`computeAlignMoves` |  |  |
| 14-683 | 83「結果は`items`の元の順（描画順）で」 | 結果は`items`の元の順（描画順）で、毎回新しい配列・新しいオブジェクト。引数は書き換えない。XとYは軸のキーを引数にした共通の関数1つで扱う。 | 消す:ソース | `js/edit/ShapeAlignRules.js` `computeAlignMoves`・`computeAxisMoves` |  |  |
| 14-684 | 83「**押せる/押せないと手順の「何もしない」の判定は」 | 押せる/押せないと手順の「何もしない」の判定は`canApplyAlign`の1か所。 | 消す:ソース | `js/edit/ShapeAlignRules.js` `canApplyAlign` | PROJECT_ARCHITECTURE.md:899 |  |
| 14-685 | 84「**二重定義**：`ShapeAlignOperation`の値は」 | `ShapeAlignOperation`の値は`ShapeAlignEditor`の typedef`ShapeAlignAvailability`のキーと`palette/OptionBarAlignGroup`の対応表の操作の文字列と同じ文字列で、変えるときは3か所をそろえる。 | 消す:ソース | `js/edit/ShapeAlignRules.js` `ShapeAlignOperation`（JSDoc） | PROJECT_ARCHITECTURE.md:900 |  |
| 14-686 | 84「typedef`AlignItem`は」 | typedef`AlignItem`は`ShapeExtentReader`の`ShapeBoundsEntry`と同じ形。 | 消す:ソース | `js/edit/ShapeAlignRules.js` `AlignItem`（typedef） |  |  |
| 14-687 | 85「**使う側**：`ShapeAlignEditor`のみ」 | 使う側は`ShapeAlignEditor`のみ。 | 消す:ソース | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（import。コード） |  |  |
| 14-688 | 86「**テスト**：`test/edit/ShapeAlignRules.test.js`」 | `ShapeAlignRules`の公開APIを素の外枠の数値で確かめるテストが`test/edit/ShapeAlignRules.test.js`にある。 | 消す:ソース | `test/edit/ShapeAlignRules.test.js` `ShapeAlignRules.test.js`（先頭の責務定義） |  |  |
| 14-689 | 87「**ShapeAlignEditor.js**」 | ShapeAlignEditorは選んでいる中の変えられる図形の整列・分布を、規則で求めた図形ごとの移動量を履歴の記録で挟んで`VectorModel`へ渡す1件の編集操作の手順と、8操作それぞれで動く図形があるかの照会を担う（流れと設計判断は3章21.）。対象は`ShapeExtentReader.getSelectedBoundsPerShape`の結果に従う。 | 消す:ソース | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（先頭の責務定義・依存の制約） |  |  |
| 14-690 | 87「（Phase 11-05。対象は」 | 対象を`getSelectedBoundsPerShape`の結果に従うようにした時期と、このクラスを変えていない記録。 | 消す:経緯 |  |  |  |
| 14-691 | 87「（Phase 08-05で新設。`ShapeOrderEditor`と同じ位置づけ）」 | `ShapeAlignEditor`を新設した時期と`ShapeOrderEditor`との並びの記録。 | 消す:経緯 |  |  |  |
| 14-692 | 88「**公開メソッド**：`apply(operation)」 | 公開メソッドは`apply(operation)`・`getAvailability()`。呼び出し元は`main.js`（`performShapeAlign`・`syncOptionBarAlignGroup`）。 | 消す:ソース | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（クラスの JSDoc「ボタン（`performShapeAlign`）の手順であり、押せる/押せないの同期（`getAvailability`）にも使う」） |  |  |
| 14-693 | 89「**依存**：コンストラクタ`{ model」 | コンストラクタは`{ model, editRecorder, shapeExtentReader }`。`model`は`moveShapesBy`のみ、`editRecorder`は`beginEdit`・`commitEdit`のみ、`shapeExtentReader`は`getSelectedBoundsPerShape`のみ使う（いずれも注入）。importは`./ShapeAlignRules.js`のみ。DOMなし・`try/catch`なし・操作モードを知らない・ビュー変換とスナップの設定を読まない。 | 消す:ソース | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（依存の制約・`constructor`） |  |  |
| 14-694 | 90「**契約**：`apply`は外枠を1回求め」 | `apply`は外枠を1回求め、`canApplyAlign`が偽なら`false`（記録先に一切触れない。未知の操作はここで`Error`）、真なら`computeAlignMoves`→`beginEdit()`→`moveShapesBy`（通知1回）→`commitEdit()`（鍵なし）→`true`。1回の操作が取り消し1件。 | 消す:ソース | `js/edit/ShapeAlignEditor.js` `apply` |  |  |
| 14-695 | 90「`getAvailability`は純粋な照会」 | `getAvailability`は純粋な照会（外枠の照会は1回だけで8操作に使い回す。図形・選択集合・履歴を変えない）。 | 消す:ソース | `js/edit/ShapeAlignEditor.js` `getAvailability` |  |  |
| 14-696 | 90「ドラッグ中でないことは呼び出し側（`performShapeAlign`）の責務」 | ドラッグ中でないことは呼び出し側（`performShapeAlign`）の責務。進行中の入力操作の中断・モード切り替えは行わない。 | 消す:ソース | `js/edit/ShapeAlignEditor.js` `ShapeAlignEditor`（前提） |  |  |
| 14-697 | 91「**二重定義**：typedef`ShapeAlignAvailability`は」 | typedef`ShapeAlignAvailability`は`palette/OptionBarAlignGroup.js`と同じ内容を持ち、形を変える場合は両方を揃える。 | 消す:ソース | `js/edit/ShapeAlignEditor.js` `ShapeAlignAvailability`（typedef） | PROJECT_ARCHITECTURE.md:900 |  |
| 14-698 | 92「**テスト**：`test/edit/ShapeAlignEditor.test.js`」 | 整列・分布の手順・照会・履歴の呼び出し・通知を確かめるテストが`test/edit/ShapeAlignEditor.test.js`にある。 | 消す:ソース | `test/edit/ShapeAlignEditor.test.js` `ShapeAlignEditor.test.js`（先頭の責務定義） |  |  |
| 14-699 | 93「**PathCornerEditor.js**」 | PathCornerEditorは頂点の選択で選んでいる点を対象に、角・なめらかの切り替え（規則`PathCornerRules`）と区間の直線⇔曲線の切り替え（規則`PathSegmentKindRules`）を行う1件の編集操作の手順と、「角」のまとまりの表示内容の照会を担う（流れと設計判断は3章23.・24.）。 | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（先頭の責務定義） |  |  |
| 14-700 | 93「（規則`shapes/PathSegmentKindRules`。Phase 09-02b）」 | 区間の切り替えを足した時期の記録。 | 消す:経緯 |  |  |  |
| 14-701 | 93「（Phase 09-02aで新設。」 | `PathCornerEditor`を新設した時期と`ShapeOrderEditor`・`ShapeAlignEditor`との並びの記録。 | 消す:経緯 |  |  |  |
| 14-702 | 93「**名前（Corner）と中身（角＋区間の切り替え）がずれる**」 | クラス名（Corner）と中身（角＋区間の切り替え）がずれるのは、対象の点の集め方`#collectTargets`を1か所で共有するため同じクラスに置いたから。 | 移す:JSDoc | `js/edit/PathCornerEditor.js` `PathCornerEditor`（クラスの JSDoc に理由を足す） |  |  |
| 14-703 | 93「（名前は変えず責務を広げた。」 | 名前は変えず責務を広げた記録。 | 消す:経緯 |  |  |  |
| 14-704 | 93「Phase 12-02から`#collectTargets`は」 | `#collectTargets`は`core/VertexTargetRules.collectVertexTargets`を呼ぶだけで、写しは無い。 | 消す:ソース | `js/edit/PathCornerEditor.js` `#collectTargets` |  |  |
| 14-705 | 93「Phase 12-02から」 | `#collectTargets`を`collectVertexTargets`を呼ぶだけにした時期の記録。 | 消す:経緯 |  |  |  |
| 14-706 | 94「**公開メソッド**：`getView()」 | 公開メソッドは`getView()`・`toggle()`・`getSegmentSwitchAvailability()`・`switchSegmentsToLine()`・`switchSegmentsToCurve()`。呼び出し元は`main.js`（`performCornerToggle`・`performSegmentKindSwitch`・`syncOptionBarCornerGroup`）。 | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（メソッドの並び。コード。前提「`main.js`の`performCornerToggle`」「`performSegmentKindSwitch`」） |  |  |
| 14-707 | 94「（後の3つはPhase 09-02b）」 | 後ろの3つのメソッドを足した時期の記録。 | 消す:経緯 |  |  |  |
| 14-708 | 95「**依存**：コンストラクタ`{ model」 | コンストラクタは`{ model, editRecorder, getMode }`。`model`は`getSelectedIds`・`getSelectedVertices`・`getShapes`・`replaceShape`・`setSelectedVertices`のみ、`editRecorder`は`beginEdit`・`commitEdit`のみ使う（いずれも注入）。 | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（依存の制約・`constructor`） |  |  |
| 14-709 | 95「`getMode`は値を解釈せず」 | `getMode`は値を解釈せず`core/VertexTargetRules.collectVertexTargets`（中で`resolveNudgeTarget`へ渡す）へ渡すだけ（`NudgeEditor`・`PositionInputEditor`と同じ約束）。 | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（依存の制約「操作モードの値は解釈せず」）と`js/core/VertexTargetRules.js` `collectVertexTargets` |  |  |
| 14-710 | 95「importは`../core/VertexTargetRules.js」 | importは`core/VertexTargetRules`の`collectVertexTargets`・`shapes/PathCornerRules`の`resolveCornerToggleView`・`planCornerToggle`・`shapes/PathSegmentKindRules`の`SegmentKindSwitch`・`resolveSegmentSwitchAvailability`・`planSegmentKindSwitch`のみ。 | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（依存の制約・import の並び） |  |  |
| 14-711 | 95「（`collectVertexTargets`。Phase 12-02で」 | `collectVertexTargets`へ替えた時期の記録。 | 消す:経緯 |  |  |  |
| 14-712 | 95「（`edit/ → shapes/`・」 | `edit/ → shapes/`・`edit/ → core/`の依存の例外。 | 残す:1章 |  | PROJECT_ARCHITECTURE.md:385 |  |
| 14-713 | 95「例外に加わった。1章）」 | 例外に加わった時期の記録。 | 消す:経緯 |  |  |  |
| 14-714 | 95「DOMなし・`try/catch`なし・操作モードを知らない」 | DOMなし・`try/catch`なし・操作モードを知らない・図形種別・ハンドル名の形式を解釈しない。 | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（依存の制約） |  |  |
| 14-715 | 96「**契約**：対象は`collectVertexTargets`」 | 対象は`collectVertexTargets`で、`resolveNudgeTarget`が`'vertices'`のときだけ集める。選んだ頂点だけを見て、`getShapes()`に図形が無い組・`getVertexIndexForHandle`が`null`の組は飛ばす。 | 消す:ソース | `js/core/VertexTargetRules.js` `collectVertexTargets`と`js/edit/PathCornerEditor.js` `#collectTargets` |  |  |
| 14-716 | 96「頂点の選択が変えられる図形だけになるため」 | 頂点の選択が変えられる図形だけになるため、隠れている・ロックされている図形は対象にならない。 | 消す:ソース | `js/core/VectorModel.js` `VectorModel`（頂点の選択のフィールドの JSDoc「変えられる図形の組だけを含む」） |  |  |
| 14-717 | 96「＝Phase 11-05で変えていない」 | Phase 11-05で変えていない記録。 | 消す:経緯 |  |  |  |
| 14-718 | 96「（中の`resolveNudgeTarget`が」 | Phase 12-02で`collectVertexTargets`へ括り、それまでは`#collectTargets`の中身だった記録。 | 消す:経緯 |  |  |  |
| 14-719 | 96「`getView()`はモデル・履歴を変えない。`toggle()`は」 | `getView()`はモデル・履歴を変えない。`toggle()`は`planCornerToggle`が空なら記録先・モデルに一切触れず`false`、そうでなければ`beginEdit()`→計画の各要素を`replaceShape`（`keepId: true`・`select: false`）→`commitEdit()`（鍵なし）→`true`。 | 消す:ソース | `js/edit/PathCornerEditor.js` `getView`・`toggle` |  |  |
| 14-720 | 96「変わる図形が`k`個なら通知が`k`回」 | 変わる図形が`k`個なら通知が`k`回で、取り消しは1件。選択・id・重なり順・スタイル・頂点の位置は変わらない。 | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（クラスの JSDoc） |  |  |
| 14-721 | 97「**区間の切り替え（Phase 09-02b。3章24.）**」 | 区間の切り替えを足した時期の記録（見出し）。 | 消す:経緯 |  |  |  |
| 14-722 | 97「`getSegmentSwitchAvailability()`は対象を集めて」 | `getSegmentSwitchAvailability()`は対象を集めて`resolveSegmentSwitchAvailability`の結果を返すだけ（モデル・履歴を変えない）。 | 消す:ソース | `js/edit/PathCornerEditor.js` `getSegmentSwitchAvailability` |  |  |
| 14-723 | 97「`switchSegmentsToLine()`・`switchSegmentsToCurve()`は」 | `switchSegmentsToLine()`・`switchSegmentsToCurve()`は共通の非公開`#switchSegments`へ`SegmentKindSwitch`の値を渡す。手順は、対象を集める→`planSegmentKindSwitch`が空なら記録先・モデルに一切触れず`false`→置き換える前に選んでいた点の付け替え先を求める→`beginEdit()`→`replaceShape`→`setSelectedVertices`→`commitEdit()`（鍵なし）→`true`。 | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（区間の切り替えの手順）と`js/edit/PathCornerEditor.js` `#switchSegments` |  |  |
| 14-724 | 97「変わる図形が`k`個なら通知は」 | 変わる図形が`k`個なら通知は`k`回＋`setSelectedVertices`の0か1回で、途中の通知の時点でハンドル名が新しい図形に合わないが例外・残る誤表示は無い。取り消しは1件。 | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（クラスの JSDoc「通知は…」） |  |  |
| 14-725 | 98「**前提（呼び出し側の責務）**」 | ドラッグ中でないこと（`performCornerToggle`・`performSegmentKindSwitch`が判定する）。進行中の入力操作の中断・モード切り替え・再描画・UI同期を自分で行わない。 | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（前提・依存の制約） |  |  |
| 14-726 | 99「**テスト**：`test/edit/PathCornerEditor.test.js」 | 角の切り替え・区間の切り替えの手順・照会・履歴の単位を確かめるテストが`test/edit/PathCornerEditor.test.js`・`test/edit/PathCornerEditor.segmentSwitch.test.js`にある。 | 消す:ソース | `test/edit/PathCornerEditor.test.js` `PathCornerEditor.test.js`（先頭の責務定義）と`test/edit/PathCornerEditor.segmentSwitch.test.js` `PathCornerEditor.segmentSwitch.test.js`（先頭の責務定義） |  |  |
| 14-727 | 100「**PathVertexEditor.js**」 | PathVertexEditorは頂点の選択での点の追加（ダブルクリック）と、選んだ点の削除（`Delete`・`Backspace`・メニューの「削除」）を、履歴の記録で挟む1件の編集操作の手順と、削除できるかの照会を担う（規則は`shapes/PathVertexRules`。流れは3章29.）。 | 消す:ソース | `js/edit/PathVertexEditor.js` `PathVertexEditor`（先頭の責務定義） |  |  |
| 14-728 | 100「（Phase 12-01で新設。」 | `PathVertexEditor`を新設した時期の記録。 | 消す:経緯 |  |  |  |
| 14-729 | 100「`PathCornerEditor`と同じ形の手順のクラス」 | `PathCornerEditor`と同じ形の手順のクラスであるという比較。 | 保留 | 他クラスとの類似を述べる文で、ソースへ移す・消すのどちらの定義にも当たらず決められない |  |  |
| 14-730 | 101「**公開メソッド**：`insertAt(shapeId, point, tolerance)」 | 公開メソッドは`insertAt(shapeId, point, tolerance)`・`canRemoveSelectedVertices()`・`removeSelectedVertices()`。 | 消す:ソース | `js/edit/PathVertexEditor.js` `PathVertexEditor`（メソッドの並び。コード） |  |  |
| 14-731 | 101「呼び出し元は`main.js`が`InputTracker`の第7引数」 | 呼び出し元は`main.js`が`InputTracker`の第7引数`inputAssist`へ注入する3項目（`insertVertexAt`・`hasRemovableVertices`・`removeSelectedVertices`）だけ。 | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（`constructor`の`inputAssist`の JSDoc「実体は`main.js`が注入する」。第7引数はコード）と`js/edit/PathVertexEditor.js` `PathVertexEditor`（前提） |  |  |
| 14-732 | 102「**依存**：コンストラクタ`{ model」 | コンストラクタは`{ model, editRecorder, getMode }`。`model`は`getEditableShapes`・`getShapes`・`getSelectedIds`・`getSelectedVertices`・`replaceShape`・`setSelectedVertices`・`clearSelectedVertices`・`deleteShapes`のみ、`editRecorder`は`beginEdit`・`commitEdit`のみ使う（いずれも注入）。`getMode`は値を解釈せず規則へ渡すだけ。 | 消す:ソース | `js/edit/PathVertexEditor.js` `PathVertexEditor`（依存の制約・`constructor`） |  |  |
| 14-733 | 102「importは`core/VertexTargetRules」 | importは`core/VertexTargetRules`の`collectVertexTargets`・`shapes/PathVertexRules`の`planVertexInsertion`・`planVertexRemoval`のみ。 | 消す:ソース | `js/edit/PathVertexEditor.js` `PathVertexEditor`（依存の制約・import の並び） |  |  |
| 14-734 | 102「（`collectVertexTargets`。Phase 12-02で」 | `collectVertexTargets`へ替えた時期の記録。 | 消す:経緯 |  |  |  |
| 14-735 | 102「と`edit/ → core/`の例外。1章「依存方向」」 | `edit/ → shapes/`と`edit/ → core/`の依存の例外。 | 残す:1章 |  | PROJECT_ARCHITECTURE.md:385 |  |
| 14-736 | 103「**`insertAt`**：」 | `insertAt`は`getEditableShapes()`から図形を探し（無ければ`false`）、`planVertexInsertion`が`null`なら記録先・モデルに触れず`false`。足した点のハンドル名は`getVertexIndexForHandle(名前) === insertedIndex`のもの（ハンドル名の形式を知らない）。`beginEdit`→`replaceShape(…, { keepId: true, select: true })`（名前・表示・ロック・一覧での位置・フォルダの所属・`id`を引き継ぎ、その図形だけが選ばれる）→`setSelectedVertices`（足した点だけ）→`commitEdit()`→`true`。 | 消す:ソース | `js/edit/PathVertexEditor.js` `insertAt`と`js/edit/PathVertexEditor.js` `PathVertexEditor`（追加の手順） |  |  |
| 14-737 | 104「**`removeSelectedVertices`**：」 | `removeSelectedVertices`は`planVertexRemoval`が空なら記録先・モデルに触れず`false`。それ以外は`beginEdit`→`clearSelectedVertices()`（先に空にして途中の通知で古いハンドル名が残らないようにする）→図形の組ごとに`replaceShape`（`select: false`）→図形ごと消える組があれば`deleteShapes`（図形のアイテムだけを除き、フォルダは空になっても残す）→`commitEdit()`（鍵なし。複数の図形でも取り消し1件）→`true`。消した後の頂点の選択は空、残った図形は選ばれたまま、消えた図形は選択から外れる。 | 消す:ソース | `js/edit/PathVertexEditor.js` `removeSelectedVertices`と`js/edit/PathVertexEditor.js` `PathVertexEditor`（削除の手順） |  |  |
| 14-738 | 104「対象は非公開の`#collectTargets()`」 | `#collectTargets()`は`collectVertexTargets`を呼ぶだけで、図形が無い組・番号が得られない組は飛ばす。`canRemoveSelectedVertices()`は`planVertexRemoval(#collectTargets()).length > 0`（モデル・履歴を変えない純粋な照会）。 | 消す:ソース | `js/edit/PathVertexEditor.js` `#collectTargets`・`canRemoveSelectedVertices` |  |  |
| 14-739 | 104「Phase 12-01の時点では」 | `#collectTargets`が`PathCornerEditor.#collectTargets`と同じ手順の写しだったが、Phase 12-02で`core/VertexTargetRules`の1か所に括った記録。 | 消す:経緯 |  |  |  |
| 14-740 | 105「**契約**：何も変わらないとき（計画が空・`null`）は」 | 何も変わらないとき（計画が空・`null`）は`beginEdit`も呼ばない。 | 消す:ソース | `js/edit/PathVertexEditor.js` `insertAt`・`removeSelectedVertices` |  |  |
| 14-741 | 105「取り消し・やり直しの後は頂点の選択が外れ」 | 取り消し・やり直しの後は頂点の選択が外れ図形の選択だけが戻る（スナップショットは頂点の選択を含まない）。 | 消す:ソース | `js/core/VectorModel.js` `VectorModel`（頂点の選択のフィールドの JSDoc「表示専用で保存しない（作業データ・履歴・書き出しに入れない）」） |  |  |
| 14-742 | 105「頂点の選択は`VectorModel`が変えられる図形の組しか持たず」 | 頂点の選択は`VectorModel`が変えられる図形の組しか持たず、ダブルクリックは`getEditableShapes()`の当たり＋`insertAt`の確認で対象になるため、隠れた・ロックされた図形は点を足せず消せない。 | 消す:ソース | `js/core/VectorModel.js` `VectorModel`（頂点の選択のフィールドの JSDoc）と`js/edit/PathVertexEditor.js` `insertAt`（`getEditableShapes()`から探す） |  |  |
| 14-743 | 105「作業データ・書き出し形式の版は変えない」 | 作業データ・書き出し形式の版を変えていない記録。 | 消す:経緯 |  |  |  |
| 14-744 | 105「（結果は今の`path`・`line`の形）」 | 結果は今の`path`・`line`の形。 | 消す:ソース | `js/shapes/PathVertexRules.js` `planVertexInsertion`・`planVertexRemoval`（結果の図形の形） |  |  |
| 14-745 | 106「**前提（呼び出し側の責務）**」 | ドラッグ中でないこと・頂点の選択のモードであること（`InputTracker`の`handleDoubleClick`・`deleteSelectionOrVertices`が判定する。`insertAt`は操作モードを見ない）。進行中の入力操作の中断・モード切り替え・再描画・UI同期を自分で行わない。 | 消す:ソース | `js/edit/PathVertexEditor.js` `PathVertexEditor`（前提・依存の制約） |  |  |
| 14-746 | 107「**知らないこと**」 | DOM・図形種別の分岐・図形固有のプロパティ名・ハンドル名の形式・操作モードの意味を知らない。`try/catch`を持たない。 | 消す:ソース | `js/edit/PathVertexEditor.js` `PathVertexEditor`（依存の制約） |  |  |
| 14-747 | 108「**テスト**：`test/edit/PathVertexEditor.test.js」 | 点の追加・削除の手順・照会・履歴の単位と、取り消し/やり直し・名前・表示・ロック・フォルダ・一覧での位置の引き継ぎを確かめるテストが`test/edit/PathVertexEditor.test.js`・`test/edit/PathVertexEditor.items.test.js`にある。 | 消す:ソース | `test/edit/PathVertexEditor.test.js` `PathVertexEditor.test.js`（先頭の責務定義）と`test/edit/PathVertexEditor.items.test.js` `PathVertexEditor.items.test.js`（先頭の責務定義） |  |  |
| 14-748 | 108「（15件。実物の`VectorModel`」」 | テストの件数の記録。 | 消す:経緯 |  |  |  |
| 14-749 | 109「**PathSplitEditor.js**」 | PathSplitEditorは頂点の選択で選んだ点・区間を対象に、線・パスの分割と区間の削除を、履歴の記録で挟む1件の編集操作の手順と、押せるかの照会を担う（規則は`shapes/PathSplitRules`。流れは3章30.）。 | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（先頭の責務定義） |  |  |
| 14-750 | 109「（Phase 12-02で新設。」 | `PathSplitEditor`を新設した時期の記録。 | 消す:経緯 |  |  |  |
| 14-751 | 109「`PathCornerEditor`・`PathVertexEditor`と同じ形の手順のクラス」 | `PathCornerEditor`・`PathVertexEditor`と同じ形の手順のクラスであるという比較。 | 保留 | 他クラスとの類似を述べる文で、ソースへ移す・消すのどちらの定義にも当たらず決められない |  |  |
| 14-752 | 110「**公開メソッド**：`getAvailability()」 | 公開メソッドは`getAvailability()`（`resolveSplitAvailability(#collectTargets())`。純粋な照会）・`splitAtSelectedVertices()`（`#apply(planSplitAtVertices(...))`）・`deleteSelectedSegments()`（`#apply(planSegmentDeletion(...))`）。呼び出し元は`main.js`（`performPathSplit`・`syncOptionBarSplitGroup`）。 | 消す:ソース | `js/edit/PathSplitEditor.js` `getAvailability`・`splitAtSelectedVertices`・`deleteSelectedSegments`（JSDoc・コード）と`js/edit/PathSplitEditor.js` `PathSplitEditor`（前提「`main.js`の配線が判定する」） |  |  |
| 14-753 | 111「**依存**：コンストラクタ`{ model」 | コンストラクタは`{ model, editRecorder, getMode }`。`model`は`getShapes`・`getSelectedIds`・`getSelectedVertices`・`getSelectedGroupIds`・`getItems`・`clearSelectedVertices`・`replaceShape`・`addShapesWithNewIds`・`deleteShapes`・`setSelection`のみ、`editRecorder`は`beginEdit`・`commitEdit`のみ使う（いずれも注入）。`getMode`は値を解釈せず規則へ渡すだけ。 | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（依存の制約・`constructor`） |  |  |
| 14-754 | 111「importは`core/VertexTargetRules」 | importは`core/VertexTargetRules`の`collectVertexTargets`・`core/ItemTreeRules`の`ITEM_KIND`・`listShapeItems`・`core/ItemPlaceRules`の`PLACE_KIND`・`shapes/PathSplitRules`のみ。 | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（依存の制約・import の並び） |  |  |
| 14-755 | 111「のみ（`edit/ → shapes/`と`edit/ → core/`の例外。」 | `edit/ → shapes/`と`edit/ → core/`の依存の例外。 | 残す:1章 |  | PROJECT_ARCHITECTURE.md:385 |  |
| 14-756 | 112「**`#apply(plan)`の手順**：」 | `#apply(plan)`の手順。①計画が空なら記録先・モデルに触れず`false`。②置き換える前に元の選択・選んでいるフォルダと図形のアイテムの並びを控える。③`beginEdit`→`clearSelectedVertices()`→計画の図形ごとにピースが空なら消す図形のidへ控える／そうでなければ`replaceShape(targetId, pieces[0], { keepId: true, select: false })`、ピースが2つ以上なら`addShapesWithNewIds`で`pieces[1..]`を元のアイテムの名前のまま元の行のすぐ上（`PLACE_KIND.ABOVE`）へ入れる→消す図形があれば`deleteShapes`→`setSelection([...元の選択, ...新しいid], { groupIds })`（現存しないidは`VectorModel`が落とす）→`commitEdit()`（鍵なし。複数の図形でも1件）。④`true`。 | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（クラスの JSDoc「手順」）と`js/edit/PathSplitEditor.js` `#apply` |  |  |
| 14-757 | 113「**表示・ロック・入る場所・通知**：」 | 新しいアイテムには`visible`・`locked`を渡さない（`VectorModel`が`true`・`false`を補う）。対象の図形は変えられる図形で同じフォルダの中に入るため、元の行の値と同じになる。`edit/`で`visible`・`locked`の値を読まない約束を保つ。`PLACE_KIND.ABOVE`は「その行のすぐ上」で渡した順に並ぶため、後のピースほど上（手前）。`replaceShape`・`addShapesWithNewIds`・`deleteShapes`・`setSelection`がそれぞれ1回ずつ通知する（途中の通知の時点でも状態は正しい。取り消しは1件）。 | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（クラスの JSDoc「表示・ロックの引き継ぎ」「入る場所の順」「通知の回数」） |  |  |
| 14-758 | 114「**契約**：何も変わらないとき（計画が空）は」 | 何も変わらないとき（計画が空）は`beginEdit`も呼ばない。取り消し・やり直しの後は頂点の選択が外れ図形の選択だけが戻る（スナップショットは頂点の選択を含まない）。頂点の選択は`VectorModel`が変えられる図形の組しか持たないため、隠れた・ロックされた図形の点は対象にならない。 | 消す:ソース | `js/edit/PathSplitEditor.js` `#apply`と`js/core/VectorModel.js` `VectorModel`（頂点の選択のフィールドの JSDoc） |  |  |
| 14-759 | 114「作業データ・書き出し形式の版は変えない」 | 作業データ・書き出し形式の版を変えていない記録。 | 消す:経緯 |  |  |  |
| 14-760 | 114「（結果は今の`path`の形）」 | 結果は今の`path`の形。 | 消す:ソース | `js/shapes/PathSplitRules.js` `planSplitAtVertices`・`planSegmentDeletion`（結果のピースの形） |  |  |
| 14-761 | 114「`VectorModel`に公開操作は足していない」 | `VectorModel`に公開操作を足していない記録（今ある`replaceShape`・`addShapesWithNewIds`・`deleteShapes`・`setSelection`・`clearSelectedVertices`の組み合わせ）。 | 消す:経緯 |  |  |  |
| 14-762 | 114「`replaceShape`・`addShapesWithNewIds`のJSDocの」 | `replaceShape`・`addShapesWithNewIds`の JSDoc の「呼び出し側が選択モードであること」が選択集合の不変条件より狭い古い記述だったのをInterruptで直した記録。 | 消す:経緯 |  |  |  |
| 14-763 | 114「頂点の選択から呼んでも不変条件は崩れない」 | 頂点の選択から`replaceShape`・`addShapesWithNewIds`を呼んでも選択集合の不変条件は崩れない。 | 消す:ソース | `js/core/VectorModel.js` `replaceShape`（前提「`select`が真のときは選択モードまたは頂点の選択モード」） |  |  |
| 14-764 | 115「**前提（呼び出し側の責務）**」 | ドラッグ中でないこと（`main.js`の`performPathSplit`が判定する）。進行中の入力操作の中断・モード切り替え・再描画・UI同期を自分で行わない。 | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（前提・依存の制約） |  |  |
| 14-765 | 116「**知らないこと**」 | DOM・図形種別の分岐・図形固有のプロパティ名・ハンドル名の形式・操作モードの意味・`visible`・`locked`の値を知らない。`try/catch`を持たない。 | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（先頭の責務定義・依存の制約） |  |  |
| 14-766 | 117「**テスト**：`test/edit/PathSplitEditor.test.js」 | 分割・区間の削除の手順・照会・履歴の単位と、取り消し/やり直し・名前・並び・フォルダ・選択の引き継ぎを確かめるテストが`test/edit/PathSplitEditor.test.js`・`test/edit/PathSplitEditor.items.test.js`にある。 | 消す:ソース | `test/edit/PathSplitEditor.test.js` `PathSplitEditor.test.js`（先頭の責務定義）と`test/edit/PathSplitEditor.items.test.js` `PathSplitEditor.items.test.js`（先頭の責務定義） |  |  |
| 14-767 | 117「（17件。実物の`VectorModel`と偽の記録先）」 | テストの件数の記録。 | 消す:経緯 |  |  |  |
| 14-768 | 58「Editor`と分けた規則」 | StylePanelRulesは手順の`ShapeStyleEditor`と分けた規則（`PathJoinRules`と`PathJoiner`の分け方に合わせたもの）。 | 移す:先頭 | `js/edit/StylePanelRules.js` `StylePanelRules` |  |  |
| 14-769 | 67「`へ寄せるとプレビュー中に」 | `getEditableShapes()`へ寄せるとプレビュー中にロックした色が戻らなくなる。 | 移す:JSDoc | `js/edit/ShapeStyleEditor.js` `#finishPreview`（JSDoc に「`getEditableShapes()`にしない」とあるが、寄せたときの結果は無い） |  |  |
| 14-772 | 70「Editor`と分けた規則」 | ShapeOrderRulesは手順の`ShapeOrderEditor`と分けた規則（`StylePanelRules`と同じ分け方）。 | 移す:先頭 | `js/edit/ShapeOrderRules.js` `ShapeOrderRules` |  |  |
| 14-773 | 80「が求めたもの）の整列」 | 外枠は`ShapeAlignEditor`が求めたもの。ShapeAlignRulesは手順の`ShapeAlignEditor`と分けた規則（`ShapeOrderRules`と同じ分け方）。 | 移す:先頭 | `js/edit/ShapeAlignRules.js` `ShapeAlignRules` |  |  |
| 14-771 | 82「図形固有のプロパティ名を持たない」 | 図形・履歴・操作モードを知らず、図形種別の分岐・図形固有のプロパティ名を持たない。 | 消す:ソース | `js/edit/ShapeAlignRules.js` `computeAlignMoves`・`canApplyAlign`（`id`と外枠の数値だけを読む処理。コード） |  |  |
| 14-770 | 106「UI同期・カーソルの更新を」 | カーソルの更新を自分で行わない。 | 移す:JSDoc | `js/edit/PathVertexEditor.js` `PathVertexEditor`（クラスの JSDoc は「再描画・UI同期を自分で呼ばない」までで、カーソルが無い） |  |  |
