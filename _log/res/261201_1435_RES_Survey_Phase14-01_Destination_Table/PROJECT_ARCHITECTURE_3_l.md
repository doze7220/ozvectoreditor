# 表: PROJECT_ARCHITECTURE.md 3章 30.線の分割と区間の削除・31.複合パス
* 元の資料: `./PROJECT_ARCHITECTURE.md`
* 覆う行の範囲: 1068〜1088行

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| A3-5501 | 1068「30. **線の分割と区間の削除」 | 見出しと、操作・規則・配線の担当モジュールを結ぶ流れの括弧（OptionBarSplitGroup・main.js・PathSplitEditor・PathSplitRules・VertexTargetRules・VectorModel・HistoryManager・InputTracker） | 消す:ソース | `js/main.js` `// 7.17.`のコメント（配線の担当）・`js/edit/PathSplitEditor.js` `PathSplitEditor`（クラスJSDoc。importは（コード）） | `02_main.md:74・75` |  |
| A3-5502 | 1068「**（Phase 12-02）」 | 足したPhaseの番号 | 消す:経緯 |  |  |  |
| A3-5503 | 1068「線・パスを切り分け（「分割」）」 | 頂点の選択で選んだ点・区間を使って、線・パスを切り分け、区間を消せる | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（クラスJSDoc「分割」「区間の削除」の説明） |  |  |
| A3-5504 | 1068「開いた線（弧を含む）を閉じられる」 | 開いた線（弧を含む）を閉じられる | 消す:ソース | `js/shapes/PathJoinRules.js` `classifyJoin`・`buildClosedPath`（JSDoc。弧1本も閉じたパスになる） |  |  |
| A3-5505 | 1068「分割・区間の削除はオプションバー2行目」 | 分割・区間の削除は、オプションバーの `#option-split-group` の2つのボタン「分割」「区間を消す」で行う | 消す:ソース | `js/palette/OptionBarSplitGroup.js` `OptionBarSplitGroup`（クラスJSDoc「まとまりの構成」）・`index.html`（コード。`#option-split-group`・ボタンのid・記号） | `13_palette.md:68` |  |
| A3-5506 | 1068「で行い、キーは割り当てない」 | 分割・区間の削除のキーは割り当てない | 消す:ソース | `js/main.js` `// 7.17.`のコメント（キーボードショートカットは割り当てない） |  |  |
| A3-5507 | 1068「分かれた線は元の行のすぐ上に」 | 分かれた線は元の行のすぐ上に同じ名前で入る | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（クラスJSDoc「入る場所の順」） |  |  |
| A3-5508 | 1068「1回の操作は取り消し1件」 | 1回の操作は取り消し1件 | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（クラスJSDoc） |  |  |
| A3-5509 | 1068「作業データ・書き出し形式の版は上げない」 | 作業データ・書き出し形式の版を上げなかったこと（当時の版との比較） | 消す:経緯 |  |  |  |
| A3-5510 | 1068「Phase 12-01の点の追加・削除」 | Phase 12-01の機能の結果を変えなかったこと | 消す:経緯 |  |  |  |
| A3-5511 | 1069 | 表示の流れ。`model.onChange`で`syncOptionBarSplitGroup`が`getAvailability()`の結果を`OptionBarSplitGroup.render`へ渡し、操作モードの切り替えは選択の解除の通知で追従する | 消す:ソース | `js/main.js` `syncOptionBarSplitGroup`（JSDoc・`// 7.17.`のコメント）・`js/edit/PathSplitEditor.js` `getAvailability`（JSDoc） |  |  |
| A3-5512 | 1070 | 入力の流れ。ボタンのclick→`performPathSplit`（ドラッグ中は不受理）→`PathSplitEditor`の`#apply`の手順（計画が空なら触れない・選択を控える・`beginEdit`〜`commitEdit`・`visible`・`locked`を渡さない理由・通知の回数） | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（クラスJSDocの「手順」「表示・ロックの引き継ぎ」「通知の回数」）・`js/main.js` `performPathSplit`（JSDoc） | `02_main.md:75` |  |
| A3-5513 | 1071「規則＝`shapes/PathSplitRules」 | 規則は`PathSplitRules`（状態なし。ピースを作る唯一の箇所`buildPieces`、引き継ぐ1本の決め方`orderPieces`。輪郭の元・番号・選んでいる区間・端の判定は他の規則へ任せ写さない。import3つ） | 消す:ソース | `js/shapes/PathSplitRules.js` `buildPieces`・`orderPieces`（JSDoc）・ファイル先頭の責務定義・import（コード） | `12_shapes.md:58` |  |
| A3-5514 | 1071「対象の集め方＝`core/VertexTargetRules」 | 頂点の選択から対象を集める`collectVertexTargets`は、`PathCornerEditor`・`PathVertexEditor`・`PathSplitEditor`が共有する唯一の箇所 | 移す:JSDoc | `js/core/VertexTargetRules.js` `collectVertexTargets`（共有する3つの編集操作と、ここだけで集める決まり） |  |  |
| A3-5515 | 1071「手順＝`edit/PathSplitEditor」 | 手順は`PathSplitEditor`（持たないもの・import・注入。`VectorModel`・`HistoryManager`は注入） | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（クラスJSDoc「依存の制約」） | `02_main.md:74` |  |
| A3-5516 | 1071「DOM＝`palette/OptionBarSplitGroup」 | DOMは`OptionBarSplitGroup`（表示とコールバックの通知のみ。importなし。要素が欠ければ`console.warn`して配線しない。`blur`しない・`aria-pressed`を付けない） | 消す:ソース | `js/palette/OptionBarSplitGroup.js` `OptionBarSplitGroup`（クラスJSDoc・constructor） | `13_palette.md:68・71` |  |
| A3-5517 | 1071「配線＝`main.js`の`// 7」 | 配線は`main.js`の`// 7.17.`（生成・注入・同期とドラッグ中の受理判定のみ） | 消す:ソース | `js/main.js` `// 7.17.`のコメント | `02_main.md:75` |  |
| A3-5518 | 1071「Phase 12-02で変えないもの」 | Phase 12-02で変えなかったモジュールの一覧 | 消す:経緯 |  |  |  |
| A3-5519 | 1072「最初の表の要約（表A」 | 「最初の表」（REQの表A・B・C）の要約という位置づけ | 消す:経緯 |  |  |  |
| A3-5520 | 1072「分かれた線はすべて開いたパス。」 | 分割で分かれた線はすべて開いたパス | 消す:ソース | `js/shapes/PathSplitRules.js` `planSplitAtVertices`（JSDoc） |  |  |
| A3-5521 | 1072「直線・今の曲線・点2つのパス・円・弧は切れる点が無く押せない」 | 直線・今の曲線・点2つのパス・円・弧は切れる点が無く、「分割」は押せない | 移す:JSDoc | `js/shapes/PathSplitRules.js` `planSplitAtVertices`（どの図形が切れないか） |  |  |
| A3-5522 | 1072「開いたパス（点`n`≥3）は途中の点（両端を除く）で切り」 | 開いたパス（点n≥3）は途中の点で切り、切った点c1〜ckでk+1本になる（`[0..c1]`が元の行を引き継ぎ、残りが新しい線） | 移す:JSDoc | `js/shapes/PathSplitRules.js` `planSplitAtVertices`（切った点の数と本数・点の並びの例） |  |  |
| A3-5523 | 1072「閉じたパスは1点`c`で切ると」 | 閉じたパスは1点cで切ると`[c,…,n−1,0,…,c]`の点n+1個の1本（新しい線は無い）、2点以上ならk本 | 移す:JSDoc | `js/shapes/PathSplitRules.js` `planSplitAtVertices`（閉じたパスの切り方） |  |  |
| A3-5524 | 1072「矩形は閉じた4点として読み」 | 矩形は閉じた4点として読む。1点なら点5つ・`line`×4の1本、4点すべてなら点2つの線が4本 | 移す:JSDoc | `js/shapes/PathSplitRules.js` `planSplitAtVertices`（矩形の結果の例。矩形を閉じた4点と読むことは`PathVertexRules.outlineSourceOf`のJSDocにある） |  |  |
| A3-5525 | 1072「複数の図形は図形ごと（最初に現れた順）」 | 複数の図形は図形ごとに、最初に現れた順に計画する | 消す:ソース | `js/shapes/PathSplitRules.js` `planSplitAtVertices`（JSDoc） |  |  |
| A3-5526 | 1072「表B：区間を消す（選んでいる」 | 区間を消すは選んでいる区間をすべて消す | 消す:ソース | `js/shapes/PathSplitRules.js` `planSegmentDeletion`（JSDoc） |  |  |
| A3-5527 | 1072「選んでいる区間は両端の点がどちらも選ばれている区間」 | 選んでいる区間は両端の点がどちらも選ばれている区間（閉じた形は最後の点と始点の組を含み、開いた線は折り返さない） | 消す:ソース | `js/shapes/PathVertexRules.js` `selectedSegmentIndexesOf`（JSDoc） |  |  |
| A3-5528 | 1072「今の曲線は始点と終点）」 | 今の曲線で選んでいる区間は始点と終点の組 | 消す:ソース | `js/shapes/PathVertexRules.js` `outlineSourceOf`・`selectedSegmentIndexesOf`（JSDoc。今の曲線は`chainSourceOf`の結果を輪郭の元にする） |  |  |
| A3-5529 | 1072「消した区間で分けたピースのうち点2つ以上のものが残り」 | 消した区間で分けたピースのうち点2つ以上のものが残り、点が1つだけのピースは消える。すべて消えると図形ごと消える | 消す:ソース | `js/shapes/PathSplitRules.js` `buildPieces`・`planSegmentDeletion`（JSDoc） |  |  |
| A3-5530 | 1072「（直線・今の曲線・点2つの線は両端を選ぶと消える」 | 直線・今の曲線・点2つの線は両端を選ぶと図形ごと消える。入っていたフォルダは空になっても残る | 移す:JSDoc | `js/shapes/PathSplitRules.js` `planSegmentDeletion`（直線・今の曲線・点2つの線は両端を選ぶと`pieces: []`になる。フォルダが残ることは`PathSplitEditor`のクラスJSDocにある） |  |  |
| A3-5531 | 1072「閉じたパス・矩形の1区間は点`n`個の1本の開いた線になる」 | 閉じたパス・矩形の1区間を消すと点n個の1本の開いた線になる。矩形の対角の2点だけでは区間が無く押せない | 移す:JSDoc | `js/shapes/PathSplitRules.js` `planSegmentDeletion`（閉じた形の1区間の結果と矩形の対角の2点の例） |  |  |
| A3-5532 | 1072「（`id`・名前・表示・ロック・位置・フォルダの所属を保つ）」 | 元の行を引き継ぐ1本は`id`・名前・表示・ロック・位置・フォルダの所属を保つ | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（クラスJSDoc「表示・ロックの引き継ぎ」。`replaceShape(…, { keepId: true })`は（コード）） |  |  |
| A3-5533 | 1072「`start`が0のピース、無ければ点0を含むピース」 | 引き継ぐ1本の決め方：`start`が0のピース、無ければ点0を含むピース、無ければ`start`が最小のピース | 消す:ソース | `js/shapes/PathSplitRules.js` `orderPieces`（JSDoc） |  |  |
| A3-5534 | 1072「新しい線は`start`の小さい順に元の行のすぐ上へ入る」 | 新しい線は`start`の小さい順に元の行のすぐ上へ入る（後のものほど上） | 消す:ソース | `js/shapes/PathSplitRules.js` `orderPieces`（JSDoc）・`js/edit/PathSplitEditor.js` `PathSplitEditor`（クラスJSDoc「入る場所の順」） |  |  |
| A3-5535 | 1072「`fillColor`は開いた線でも値を保つ」 | `fillColor`は開いた線でも値を保つ（描かれないが、`J`で閉じ直すと塗りが戻る） | 移す:JSDoc | `js/shapes/PathSplitRules.js` `pieceToPath`（スタイル3つは元のままの注記はあるが、開いた線で塗りが描かれず閉じ直すと戻ることは無い） |  |  |
| A3-5536 | 1072「**表C：1本の結合**は11.」 | 表Cの1本の結合は、資料内の11.の「1本のとき」を見る、という節の参照だけの文 | 保留 | 資料内の別の節（11.）を指すだけの文。11.が書き直し後に残るか・参照を残すかが決まるまで決められない |  |  |
| A3-5537 | 1073「元の選択（消えた図形を除く）に新しくできた線を足したもの」 | 操作の後は、元の選択（消えた図形を除く）に新しくできた線を足したものが選ばれ、頂点の選択は空になる | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（クラスJSDoc「操作の後は」） |  |  |
| A3-5538 | 1073「選んでいたフォルダも保つ」 | 選んでいたフォルダも保つ | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（クラスJSDoc手順3の`setSelection(…, { groupIds: 元の選んでいるフォルダ })`） |  |  |
| A3-5539 | 1073「取り消し・やり直しの後は頂点の選択が外れ」 | 取り消し・やり直しの後は頂点の選択が外れ、図形の選択だけが戻る（頂点の選択は履歴に入らない） | 消す:ソース | `js/core/VectorModel.js` `replaceAllShapes`（JSDoc(5)「選択集合・選んでいるフォルダ・頂点の選択…をクリアする」）・`#selectedVertices`（JSDoc「履歴に入れない」）・`js/edit/SnapshotAdapter.js` `restore`（JSDoc「記録時点の選択集合とフォルダの選択を復元する」） |  |  |
| A3-5540 | 1074「発注者の決定（2026-11-26。」 | 発注者の決定という出どころと日付・「実装側の判断で変えてはならない」の注意書き | 消す:経緯 |  |  |  |
| A3-5541 | 1074「(1) 分割は頂点の選択（`A`）で」 | 分割は頂点の選択で選んだ点＋オプションバーのボタンで行い、選んだ切れる点のすべてで切る | 消す:ソース | `js/edit/PathSplitEditor.js` `splitAtSelectedVertices`（JSDoc） |  |  |
| A3-5542 | 1074「(2) `smooth`の区間の端になった点」 | `smooth`の区間の端になった点の近くの曲がり方が少し変わることは許す | 移す:JSDoc | `js/shapes/PathSplitRules.js` `planSplitAtVertices`（`smooth`の区間の端になった点の近くの曲がり方が変わりうること） |  |  |
| A3-5543 | 1074「(3) 区間を消すは、頂点の選択で」 | 区間を消すは、頂点の選択で隣り合う2点を選んでオプションバーのボタンで行う | 消す:ソース | `js/edit/PathSplitEditor.js` `deleteSelectedSegments`（JSDoc） |  |  |
| A3-5544 | 1074「(4) 分かれた新しい線は元の行のすぐ上」 | 分かれた新しい線は元の行のすぐ上（同じフォルダの中）に同じ名前で入る | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（クラスJSDoc「入る場所の順」・手順3） |  |  |
| A3-5545 | 1074「(5) キーは割り当てない」 | 分割・区間の削除にキーは割り当てない | 消す:ソース | `js/main.js` `// 7.17.`のコメント |  |  |
| A3-5546 | 1074「(6) 閉じた形は点3つ以上」 | 閉じた形は点3つ以上（点2つの閉じたパスは作らない） | 消す:ソース | `js/shapes/PathJoinRules.js` `CLOSED_MIN_POINTS`（JSDoc「閉じたパスの頂点数の下限」） |  |  |
| A3-5547 | 1074「結合のボタンは「押せる見た目なら必ず何かが起き」 | 結合は、押せる見た目なら必ず何かが起き、何も起きないなら押せない見た目にそろえる | 消す:ソース | `js/edit/PathJoiner.js` `PathJoiner`（クラスJSDoc「押せる見た目（`canJoin()`が真）なら必ず`join()`が…」） |  |  |
| A3-5548 | 1075「計画で決めたこと（REQの文言から」 | 「計画で決めたこと」という出どころの注記（REQの文言から決まらなかった点・発注者の確認を推奨） | 消す:経緯 |  |  |  |
| A3-5549 | 1075「(a) 分割・区間の削除に関わらなかった図形も」 | 分割・区間の削除に関わらなかった図形も選んでいたときは、それらも選ばれたままにする | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（クラスJSDoc手順3の`setSelection([...元の選択, ...新しいid]`） |  |  |
| A3-5550 | 1075「Phase 12-01の点の削除と同じ」 | Phase 12-01の点の削除と同じ、という過去の機能との比較 | 消す:経緯 |  |  |  |
| A3-5551 | 1075「(b) 閉じた形の新しい線の並びは」 | 閉じた形の新しい線の並びは、ピースの最初の点の番号（`start`）の小さい順 | 消す:ソース | `js/shapes/PathSplitRules.js` `orderPieces`（JSDoc） |  |  |
| A3-5552 | 1075「(c) 元の始点が1点だけになって消えるときは」 | 元の始点が1点だけになって消えるときは、`start`がいちばん小さいピースが元の行を引き継ぐ | 消す:ソース | `js/shapes/PathSplitRules.js` `orderPieces`（JSDocの(c)） |  |  |
| A3-5553 | 1075「(d) 切った点・端になった点の`corners`の値は」 | 切った点・端になった点の`corners`の値は元のまま写す | 消す:ソース | `js/shapes/PathSplitRules.js` `pieceToPath`（JSDoc「角は元の値を点と同じ並びで写す」） |  |  |
| A3-5554 | 1075「端の点では形に効かない」 | 端の点では角の値は形に効かない。`J`で閉じ直すと`chainOf`が端の点の角を偽にするため、角だった切った点は閉じ直すとなめらかな点になる | 移す:JSDoc | `js/shapes/PathSplitRules.js` `pieceToPath`（端の点で角が形に効かないことと、閉じ直したときの結果） |  |  |
| A3-5555 | 1075「(e) 新しい線の表示・ロックは値を読まずに」 | 新しい線の表示・ロックは値を読まずに補う値にする（対象は必ず変えられる図形のため元の行と同じ） | 消す:ソース | `js/edit/PathSplitEditor.js` `PathSplitEditor`（クラスJSDoc「表示・ロックの引き継ぎ」） |  |  |
| A3-5556 | 1075「(f) 選んだ点を図形ごとに束ねる手順」 | 選んだ点を図形ごとに束ねる手順`collectEntries`は`PathVertexRules.planVertexRemoval`・`PathSegmentKindRules.collectSwitchEntries`に続く3つ目の写しで、3か所で違いがあり括らず、承知のうえで残した | 移す:JSDoc | `js/shapes/PathSplitRules.js` `collectEntries`（写しを括らない理由。現在のJSDocは入力の作り方のみ） |  |  |
| A3-5557 | 1075「番号を輪郭の番号・選んでいる区間へ読み替える判定は」 | 番号を輪郭の番号・選んでいる区間へ読み替える判定は`outlineVertexIndexOf`・`selectedSegmentIndexesOf`の1か所に括った | 消す:ソース | `js/shapes/PathVertexRules.js` `outlineVertexIndexOf`・`selectedSegmentIndexesOf`（JSDocの「唯一の箇所」） |  |  |
| A3-5558 | 1075「「呼び出し側が選択モードであること」は古かった」 | `VectorModel`の`replaceShape`・`addShapesWithNewIds`のJSDocの前提の書き方が古かったという訂正の経緯 | 消す:経緯 |  |  |  |
| A3-5559 | 1075「選択集合の不変条件は「選択モード・」 | 選択集合の不変条件は「選択モード・頂点の選択モード以外では空」で、頂点の選択から呼んでも崩さない | 消す:ソース | `js/core/VectorModel.js` `replaceShape`・`addShapesWithNewIds`（JSDocの前提） | `03_VectorModel.md:19` |  |
| A3-5560 | 1075「Phase 12-02では`VectorModel.js`を変えず」 | Phase 12-02ではVectorModel.jsを変えず資料に正しい記述を残し、JSDocはInterruptで直した、という作業の記録 | 消す:経緯 |  |  |  |
| A3-5561 | 1075「(h) 結合のボタンが表示倍率で変わる」 | 結合が押せるかは表示倍率で変わる（画面上5pxの許容距離をワールド座標へ換算して判定する） | 消す:ソース | `js/edit/PathJoiner.js` `canJoin`（JSDoc「表示倍率で換算した許容距離で作れるか」）・`js/shapes/PathJoinRules.js` `JOIN_TOLERANCE_SCREEN_PX`（コード。値は5） |  | 相違 |
| A3-5562 | 1075「(i) 分割した直後は切った点の位置に」 | 分割した直後は切った点の位置に2本の線の端の点が重なる | 移す:JSDoc | `js/shapes/PathSplitRules.js` `planSplitAtVertices`（分割の結果で端の点が重なること。JSDocに無い） |  |  |
| A3-5563 | 1075「少しだけドラッグして離すともう一方の端点へ吸い付いて結合し直る」 | 少しだけドラッグして離すと、もう一方の端点へ吸い付いて結合し直る | 消す:ソース | `js/edit/EndpointSnapper.js` `EndpointSnapper`（クラスJSDoc。吸い付く距離は`js/shapes/EndpointSnapRules.js` `SNAP_TOLERANCE_SCREEN_PX`（コード）） |  |  |
| A3-5564 | 1075「今の端点への吸い付き。変えない。」 | 今の端点への吸い付きを変えない、という過去との比較 | 消す:経緯 |  |  |  |
| A3-5565 | 1075「離したまま動かすときは8pxより遠くへ」 | 8pxより遠くへ動かすか`Ctrl`を押したままドラッグすると吸い付かない | 消す:ソース | `js/shapes/EndpointSnapRules.js` `SNAP_TOLERANCE_SCREEN_PX`（コード）・`js/core/InputTracker.js` `InputTracker`（クラスJSDoc。Ctrlの間は吸い付きを照会しない） |  |  |
| A3-5566 | 1076 | 既存のテスト6件の値を変えたことの一覧と、ほかの既存テストは変えていないこと | 消す:経緯 |  |  |  |
| A3-5567 | 1077「判定・計算・手順は`node --test`で確かめた」 | 判定・計算・手順を`node --test`で確かめた対象の一覧 | 消す:経緯 |  |  |  |
| A3-5568 | 1077「Phase 12-02のタスク7の時点で3910件すべて合格」 | Phase 12-02のタスク7の時点の全件数と合格の記録 | 消す:経緯 |  |  |  |
| A3-5569 | 1077「`OptionBarSplitGroup`（DOM）・`main.js`」 | `OptionBarSplitGroup`（DOM）・`main.js`の`// 7.17.`・`index.html`の見た目などは`node --test`で確かめられない（テストを置かない） | 残す:3章 |  | `PROJECT_ARCHITECTURE.md:938` |  |
| A3-5570 | 1077「1280px幅での収まり（見積もり約1111px）」 | 1280px幅での収まりの見積もり値の記録 | 消す:経緯 |  |  |  |
| A3-5571 | 1077「テストプレイの範囲。確認項目は」 | テストプレイの範囲と、確認項目がRESの5章末尾にあるという参照 | 消す:経緯 |  |  |  |
| A3-5572 | 1078「同じ`main.js`の`performPathSplit`を」 | メニューの「分割」「区間を消す」は、オプションバーのボタンと同じ`performPathSplit`を`commands.splitAtVertices`・`deleteSegments`が呼ぶ | 消す:ソース | `js/main.js` `performPathSplit`・`commands`の`splitAtVertices`・`deleteSegments`（コード） |  |  |
| A3-5573 | 1078「押せる/押せないは同じ`PathSplitEditor.getAvailability()」 | 押せる/押せないは同じ`getAvailability()`を`MenuBarWiring`が集めて`MenuItemRules`が求める | 消す:ソース | `js/wiring/MenuBarWiring.js` `pathSplitEditor.getAvailability()`（コード）・`js/core/MenuItemRules.js` `splitAtVertices`・`deleteSegments`（コード） |  |  |
| A3-5574 | 1078「オプションバーのボタンと`syncOptionBarSplitGroup`は変えない」 | オプションバーのボタンと同期は変えないという過去との比較 | 消す:経緯 |  |  |  |
| A3-5575 | 1079「31. **複合パス（フォルダを複合パスに」 | 見出しと、複合パスの担当モジュールを結ぶ流れの括弧（CompoundPathRules・CompoundPathRenderer・CompoundPathEditor・GroupCommandRules・ItemListWiring・ItemListPanel） | 消す:ソース | `js/core/CompoundPathRules.js` ファイル先頭の責務定義・import（コード）・`js/edit/CompoundPathEditor.js` ファイル先頭の責務定義 | `PROJECT_ARCHITECTURE.md:1191・1192` |  |
| A3-5576 | 1079「（Phase 12-04）」 | 足したPhaseの番号 | 消す:経緯 |  |  |  |
| A3-5577 | 1080「**複合パスのフォルダ**＝」 | 複合パスのフォルダ＝フォルダのアイテムが`compound: true`を持つもの | 消す:ソース | `js/core/CompoundPathRules.js` `isCompoundGroup`（JSDoc） |  |  |
| A3-5578 | 1080「**効いている複合パス**＝」 | 効いている複合パス＝複合パスのフォルダのうち、上のフォルダのどれも複合パスでないもの | 消す:ソース | `js/core/CompoundPathRules.js` `listCompoundPaths`（JSDoc） |  |  |
| A3-5579 | 1080「以下で単に「複合パス」と書いたときはこれ。」 | 以下で単に「複合パス」と書いたら効いている複合パスを指す、という資料内の用語の約束 | 保留 | 資料内の用語の略記の約束。書き直した後の資料に用語の節が残るかが決まるまで決められない |  |  |
| A3-5580 | 1080「**複合パスの中の図形（中の図形）**＝」 | 中の図形＝効いている複合パスの子孫（中のフォルダの中・内側の複合パスのフォルダの中も含む）の図形のうち、見えているもの（描画順） | 消す:ソース | `js/core/CompoundPathRules.js` `listCompoundPaths`（JSDoc「見えている（隠れていない）子孫の図形で、内側の複合パスは外側に入る」） |  |  |
| A3-5581 | 1080「ロックされた図形も入る」 | ロックされた図形も中の図形に入る | 移す:JSDoc | `js/core/CompoundPathRules.js` `listCompoundPaths`（隠れているかだけを見て、ロックは問わないこと） |  |  |
| A3-5582 | 1080「**一番下の図形**＝」 | 一番下の図形＝中の図形の先頭（描画順で最初＝一覧でいちばん下） | 消す:ソース | `js/core/CompoundPathRules.js` `CompoundPath`（typedefの`shapes`「先頭が一番下の図形」） |  |  |
| A3-5583 | 1080「中の図形が無い（空・すべて隠れている）複合パスは」 | 中の図形が無い（空・すべて隠れている）複合パスは描く単位を作らない | 消す:ソース | `js/core/CompoundPathRules.js` `listCompoundPaths`（JSDoc「中の図形が1つも無い複合パスは返さない」） |  |  |
| A3-5584 | 1080「**複合パスのスタイル**＝」 | 複合パスのスタイル＝一番下の図形の`strokeColor`・`strokeWidth`・`fillColor`をそのまま写したもの（`isFillable()`は見ない） | 消す:ソース | `js/core/CompoundPathRules.js` `CompoundStyle`（typedef） |  |  |
| A3-5585 | 1080「**輪郭の内側**＝」 | 輪郭の内側＝図形クラスの`isInsideOutline` | 消す:ソース | `js/shapes/Curve.js` `isInsideOutline`（JSDoc。ほかの図形クラスにも同じJSDocがある） | `12_shapes.md:78` |  |
| A3-5586 | 1080「**複合パスの塗られた所**＝」 | 複合パスの塗られた所＝スタイルの`fillColor`が文字列で、中の図形の輪郭の内側の数が奇数の所（`evenodd`） | 消す:ソース | `js/core/CompoundPathRules.js` `isInsideCompoundFill`（JSDoc） |  |  |
| A3-5587 | 1080「**穴**＝塗りがあり偶数の所」 | 穴＝塗りがあり、輪郭の内側の数が偶数の所 | 移す:JSDoc | `js/core/CompoundPathRules.js` `isInsideCompoundFill`（偶数の所を穴と呼ぶことと、塗られた所に入らないこと） |  |  |
| A3-5588 | 1081「**最初の表の要約**：」 | 「最初の表」（REQの表）の要約という位置づけ | 消す:経緯 |  |  |  |
| A3-5589 | 1081「普通のフォルダ・フォルダの外の図形の描画」 | 普通のフォルダ・フォルダの外の図形の描画・当たり判定・スタイル・書き出し、旧版の読み込み、折りたたみ、キーの対応表は変わらないという過去との比較 | 消す:経緯 |  |  |  |
| A3-5590 | 1081「(1)描画＝中の図形の輪郭を」 | 描画＝中の図形の輪郭を1つのパスにまとめて一番下の図形のスタイルで`evenodd`に描く（アウトライン表示では図形ごと） | 消す:ソース | `js/core/CompoundPathRenderer.js` `drawCompoundPath`（JSDoc）・`js/core/CanvasManager.js` `CanvasManager.render`（JSDoc。outlineが偽のときだけ複合パスとして描く） | `04_CanvasManager.md:5` |  |
| A3-5591 | 1081「（アウトライン表示・範囲選択は図形ごとのまま）」 | アウトライン表示・範囲選択は複合パスを知らず図形ごと | 保留 | 範囲選択が複合パスを知らないという否定の記述。持ち主（`InputTracker`か選択の規則か）が1つに決められない |  |  |
| A3-5592 | 1081「(2)クリック＝線の上は」 | クリックで、線の上の当たりは図形ごと | 消す:ソース | `js/core/PointHitRules.js` `findBodyHit`（JSDoc規則1・2） |  |  |
| A3-5593 | 1081「今までどおり図形ごと、塗られた所は」 | 線の上は今までどおり、という過去との比較 | 消す:経緯 |  |  |  |
| A3-5594 | 1081「塗られた所は中の変えられる図形のうち」 | 塗られた所は中の変えられる図形のうち、その点を自分の輪郭で囲む一番手前の図形に当たり、穴は素通りする | 消す:ソース | `js/core/PointHitRules.js` `classifyPointHit`・`findBodyHit`（JSDoc） | `06_InputTracker.md:17` |  |
| A3-5595 | 1081「(3)オプションバー・スポイト＝中の図形は」 | オプションバー・スポイトでは、中の図形を一番下の図形へ読み替える | 消す:ソース | `js/core/CompoundPathRules.js` `resolveStyleTargets`（JSDoc）・`js/edit/StyleEyedropper.js` ファイル先頭の責務定義 | `14_edit.md:126` |  |
| A3-5596 | 1081「(4)一覧＝フォルダの絵で見分け・下端のボタンで切り替え」 | 一覧では、複合パスのフォルダの絵で見分け、下端のボタンで切り替える | 消す:ソース | `js/palette/ItemListPanel.js` `ItemListPanel`（クラスJSDoc。`#item-list-compound`・`is-compound`・`renderCompoundButton`） |  |  |
| A3-5597 | 1081「(5)保存＝フォルダの要素の`compound: true」 | 保存は、フォルダの要素の`compound: true`（作業データの版5） | 消す:ソース | `js/io/DocumentSerializer.js` ファイル先頭の責務定義・`CURRENT_DOCUMENT_VERSION`（コード） | `15_io.md:15` |  |
| A3-5598 | 1081「(6)書き出し＝輪郭を複数持つ描画要素」 | 書き出しは、輪郭を複数持つ描画要素`compoundPath`（書き出し形式の版5） | 消す:ソース | `js/io/SpriteSerializer.js` `DrawElement`（typedef）・`buildCompoundPathElement`（JSDoc） | `15_io.md:37` |  |
| A3-5599 | 1081「(7)書き出したJSを開くと複合パスのフォルダに戻る」 | 書き出したJSを開くと複合パスのフォルダに戻る | 消す:ソース | `js/io/FileContentReader.js` ファイル先頭のJSDoc（`compoundPath`の要素は複合パスのフォルダに組み立てて読む）・`js/io/DrawElementReader.js` `toCompoundPathShapeData`（JSDoc） |  |  |
| A3-5600 | 1081「入れ子の複合パスは外側が効く」 | 入れ子の複合パスは外側が効き、内側の値は残るが効かない | 消す:ソース | `js/core/CompoundPathRules.js` `listCompoundPaths`（JSDoc）・`js/core/ItemRowRules.js` `compound`（コード。内側のフォルダも`isCompoundGroup(item)`で行の値を持つため、内側の値が残ることはコードから読める） |  |  |
| A3-5601 | 1081「一番下の図形が隠れていれば見えている最初の図形が」 | 一番下の図形が隠れていれば、見えている最初の図形が一番下になる | 消す:ソース | `js/core/CompoundPathRules.js` `listCompoundPaths`（JSDoc「見えている（隠れていない）子孫の図形」。先頭を取る処理は（コード）） |  |  |
| A3-5602 | 1081「塗れない形（直線・曲線・弧・開いたパス）」 | 塗れない形（直線・曲線・弧・開いたパス）が一番下でも、`fillColor`が文字列なら塗られる | 消す:ソース | `js/core/CompoundPathRules.js` `CompoundStyle`（typedefの`fillColor`「`isFillable()`を問わず、文字列なら塗る」） |  |  |
| A3-5603 | 1082「`shapes/`＝図形クラス5つの」 | `shapes/`は図形クラス5つの`appendOutline`・`isInsideOutline`と`ShapeGeometry.isPointInPolygonEvenOdd`を持ち、フォルダ・複合パス・スタイルの読み替えは知らない | 消す:ソース | `js/shapes/Curve.js` `appendOutline`・`isInsideOutline`（JSDoc。ほかの図形クラスにも同じJSDocがある）・`js/shapes/ShapeGeometry.js` `isPointInPolygonEvenOdd`（JSDoc） | `12_shapes.md:77・78` |  |
| A3-5604 | 1082「`core/CompoundPathRules`＝状態なし」 | `CompoundPathRules`は状態なし・DOMなし・引数を書き換えない規則の関数群。図形→複合パスの引きは`mapCompoundsByShape`だけで、ほかはそれを使う | 消す:ソース | `js/core/CompoundPathRules.js` ファイル先頭の責務定義・`mapCompoundsByShape`（JSDoc「ここだけに置く」）・export（コード） |  |  |
| A3-5605 | 1082「図形は`isInsideOutline`・`isFillable`と」 | 図形は`isInsideOutline`・`isFillable`と共通プロパティのスタイル3つだけを読み、種別の分岐を持たない | 移す:先頭 | `js/core/CompoundPathRules.js`（先頭の責務定義に、図形から読むものと種別の分岐を持たないことを足す） |  |  |
| A3-5606 | 1082「`core/CompoundPathRenderer`＝複合パス1つの描き方」 | `CompoundPathRenderer`は複合パス1つの描き方 | 消す:ソース | `js/core/CompoundPathRenderer.js` ファイル先頭の責務定義 | `12_shapes.md:77` |  |
| A3-5607 | 1082「`core/CanvasManager`＝描く単位ごとの呼び分け」 | `CanvasManager`は描く単位ごとの呼び分け | 消す:ソース | `js/core/CanvasManager.js` `CanvasManager.render`（JSDoc） | `04_CanvasManager.md:5` |  |
| A3-5608 | 1082「`core/PointHitRules`＝塗りの当たりの呼び分け」 | `PointHitRules`は塗りの当たりの呼び分け | 消す:ソース | `js/core/PointHitRules.js` ファイル先頭の責務定義 |  |  |
| A3-5609 | 1082「`core/VectorModel`＝`setGroupCompound」 | `VectorModel`は`setGroupCompound`・`getCompoundPaths` | 消す:ソース | `js/core/VectorModel.js` `setGroupCompound`・`getCompoundPaths`（JSDoc） | `03_VectorModel.md:9・11` |  |
| A3-5610 | 1082「`core/InputTracker`＝`#classifyPoint`の第8引数」 | `InputTracker`は`#classifyPoint`の第8引数の受け渡しだけ | 消す:ソース | `js/core/InputTracker.js` `#classifyPoint`（JSDoc「第8引数にmodel.getCompoundPaths()を渡して」） | `06_InputTracker.md:17` |  |
| A3-5611 | 1082「`core/ItemAttributeRules`＝不備の補い」 | `ItemAttributeRules`は不備の補い | 消す:ソース | `js/core/ItemAttributeRules.js` ファイル先頭の責務定義（複合パスの値の規則・不備の補い） |  |  |
| A3-5612 | 1082「`core/ItemRowRules`＝行の`compound`」 | `ItemRowRules`は行の`compound` | 消す:ソース | `js/core/ItemRowRules.js` `compound`（typedefのJSDoc） |  |  |
| A3-5613 | 1082「`core/GroupCommandRules`＝ボタンの状態」 | `GroupCommandRules`は複合パスのボタンの状態 | 消す:ソース | `js/core/GroupCommandRules.js` `resolveCompoundButtonState`（JSDoc） |  |  |
| A3-5614 | 1082「`edit/CompoundPathEditor`＝切り替えの1件の編集操作」 | `CompoundPathEditor`は切り替えの1件の編集操作（受理の判定は持たない） | 消す:ソース | `js/edit/CompoundPathEditor.js` `CompoundPathEditor`（クラスJSDoc「依存の制約」）・ファイル先頭の責務定義 | `14_edit.md:162` |  |
| A3-5615 | 1082「`edit/ShapeStyleEditor`・`StylePanelRules`」 | `ShapeStyleEditor`が反映先・表示の対象を`resolveStyleTargets`で読み替える | 消す:ソース | `js/edit/ShapeStyleEditor.js` `#styleTargets`（JSDoc「複合パスの中の図形は一番下の図形へ」。`resolveStyleTargets`を呼ぶ。`ShapeStyleEditor.js:305-311`） | `14_edit.md:126` |  |
| A3-5616 | 1082「`StyleEyedropper`＝反映先・表示の対象・手本の読み替え」 | `StyleEyedropper`は手本の読み替え | 消す:ソース | `js/edit/StyleEyedropper.js` ファイル先頭の責務定義（手本の図形が複合パスの中なら複合パスのスタイル） |  |  |
| A3-5617 | 1082「`io/DocumentSerializer`・`SpriteSerializer`」 | `DocumentSerializer`・`SpriteSerializer`・`CodeExporter`・`DrawElementReader`・`FileContentReader`は版5・`compound`の読み書き・移行・`compoundPath`の組み立て・外枠・`draw`・開くときの組み立て | 消す:ソース | `js/io/DocumentSerializer.js`・`js/io/SpriteSerializer.js`・`js/io/CodeExporter.js`・`js/io/DrawElementReader.js`・`js/io/FileContentReader.js` の各ファイル先頭の責務定義・JSDoc | `15_io.md:15・37・45` |  |
| A3-5618 | 1082「`palette/ItemListPanel`・`wiring/ItemListWiring」 | `ItemListPanel`・`ItemListWiring`・`main.js`・`index.html`は、ボタン・絵のDOMと配線（判定・計算を書かない） | 消す:ソース | `js/palette/ItemListPanel.js` ファイル先頭の責務定義・`js/wiring/ItemListWiring.js` `ItemListWiring`（クラスJSDoc） |  |  |
| A3-5619 | 1083 | 切り替えの流れ。一覧でフォルダの行を1つだけ選ぶ→`ItemListWiring.sync`がボタン状態を渡す→押す→`canToggleCompound`が真なら`CompoundPathEditor.toggle`→`model.onChange`で再描画・一覧の同期。取り消し1回で戻る | 消す:ソース | `js/wiring/ItemListWiring.js` `toggleCompound`・`#resolveCompoundButtonState`（JSDoc）・`js/core/GroupCommandRules.js` `canToggleCompound`（JSDoc）・`js/edit/CompoundPathEditor.js` `toggle`（JSDoc） | `14_edit.md:164・167` |  |
| A3-5620 | 1084「描画＝`renderCurrentState`が」 | 描画は、`renderCurrentState`が`model.getCompoundPaths()`を渡し、`CanvasManager`が`buildDrawUnits`の単位ごとに描く | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc「複合パスは`model.getCompoundPaths()`を`compoundPaths`として渡す」）・`js/core/CanvasManager.js` `CanvasManager.render`（JSDoc） | `02_main.md:98` |  |
| A3-5621 | 1084「当たり＝`classifyPointHit`の第8引数」 | 当たりは`classifyPointHit`の第8引数で渡す | 消す:ソース | `js/core/PointHitRules.js` `classifyPointHit`（JSDocの`compoundPaths`） |  |  |
| A3-5622 | 1084「スタイル・スポイト＝`resolveStyleTargets`」 | スタイル・スポイトは`resolveStyleTargets`・`findCompoundOf`を使う | 消す:ソース | `js/core/CompoundPathRules.js` `resolveStyleTargets`・`findCompoundOf`（JSDoc） |  |  |
| A3-5623 | 1084「保存＝`DocumentSerializer`（作業データの版5」 | 保存は`DocumentSerializer`（作業データの版5） | 消す:ソース | `js/io/DocumentSerializer.js` ファイル先頭の責務定義・`CURRENT_DOCUMENT_VERSION`（コード） |  |  |
| A3-5624 | 1084「書き出し＝`SpriteSerializer.serialize`が複合パスの単位を」 | 書き出しは`SpriteSerializer.serialize`が複合パスの単位を描画要素`compoundPath`にする（`buildCompoundPathElement`。外枠は`compoundPathRange`を`SHAPE_RANGE_BY_KIND`に登録） | 消す:ソース | `js/io/SpriteSerializer.js` `buildCompoundPathElement`・`compoundPathRange`（JSDoc）・`SHAPE_RANGE_BY_KIND`（コード） | `15_io.md:37` |  |
| A3-5625 | 1084「書き出したJSの`draw`は`CodeExporter`の」 | 書き出したJSの`draw`は`CodeExporter`の`DRAW_SOURCE`の`drawCompoundPath`（`canTrace`・`traceElement`・`drawElement`とともに） | 消す:ソース | `js/io/CodeExporter.js` `DRAW_SOURCE`の`drawCompoundPath`（JSDoc） | `15_io.md:45` |  |
| A3-5626 | 1084「既存の`kind`の命令の順は変えていない」 | 既存の`kind`の命令の順は変えていないという過去との比較 | 消す:経緯 |  |  |  |
| A3-5627 | 1084「開く＝2章「エディタで開くときの規則」」 | 開くときの規則は2章「エディタで開くときの規則」を見る | 消す:ソース | `js/io/FileContentReader.js` ファイル先頭のJSDoc（開くときの組み立て） |  |  |
| A3-5628 | 1085「**計画で決めたこと**（REQの文言から」 | 「計画で決めたこと」という出どころの注記（REQの文言から決まらなかった点・発注者の確認を推奨） | 消す:経緯 |  |  |  |
| A3-5629 | 1085「(a)ボタンの見た目にドラッグ中・ロック中を含めない」 | ボタンの見た目にドラッグ中・ロック中を含めない（押せるかは`canToggleCompound`が判定） | 消す:ソース | `js/core/GroupCommandRules.js` `resolveCompoundButtonState`・`canToggleCompound`（JSDoc） |  |  |
| A3-5630 | 1085「(b)一番下の図形がロックされた複合パスは」 | 一番下の図形がロックされた複合パスは、スタイルの表示・反映から外す（読み替えた対象が空なら選択なしと同じ） | 消す:ソース | `js/core/CompoundPathRules.js` `resolveStyleTargets`（JSDoc「`baseEditable`が偽の複合パスは飛ばす」） |  |  |
| A3-5631 | 1085「(c)囲む図形がロックされているときの」 | 囲む図形がロックされているときの塗られた所のクリックは素通りし、その奥で囲む変えられる中の図形（無ければ後ろ）へ進む | 消す:ソース | `js/core/PointHitRules.js` `classifyPointHit`（JSDoc「隠れた・ロックされた図形は渡されないので素通りになる」） |  |  |
| A3-5632 | 1085「(d)`compoundPath`の輪郭が1つでも足りなければ」 | `compoundPath`の輪郭が1つでも描けなければ要素ごと描かない | 消す:ソース | `js/io/CodeExporter.js` `DRAW_SOURCE`の`drawCompoundPath`（JSDoc「一部だけ描くと穴が塗られた形になり…何も描かない」） | `15_io.md:45` |  |
| A3-5633 | 1085「(e)内側の複合パスのフォルダも一覧では」 | 内側の複合パスのフォルダも一覧では複合パスの絵（値を持つため） | 消す:ソース | `js/core/ItemRowRules.js` `compound`（JSDoc「フォルダの絵を複合パスの絵にする」。`isCompoundGroup(item)`は（コード）） |  |  |
| A3-5634 | 1085「(f)選択の外枠・⛶の外枠は図形ごとの太さのまま」 | 選択の外枠・⛶の外枠は図形ごとの太さを使う | 保留 | 「選択の外枠」と「⛶（全体表示）の外枠」の2つの持ち主（`CanvasManager`の選択枠と`DisplayWiring`・`SpriteSerializer`の外枠）に分かれ、1つの移し先に決められない |  |  |
| A3-5635 | 1085「(g)塗れない形が一番下でも`fillColor`が文字列なら塗る」 | 塗れない形が一番下でも`fillColor`が文字列なら塗る | 消す:ソース | `js/core/CompoundPathRules.js` `CompoundStyle`（typedefの`fillColor`） |  |  |
| A3-5636 | 1085「（図形の`draw`は変えない）」 | 図形の`draw`は変えないという過去との比較 | 消す:経緯 |  |  |  |
| A3-5637 | 1085「(h)開いた輪郭は塗りでは始点と終点を結んで」 | 開いた輪郭は塗りでは始点と終点を結んで数に入り、線は開いたまま | 消す:ソース | `js/io/CodeExporter.js` `DRAW_SOURCE`の`drawCompoundPath`（JSDoc「開いた輪郭も塗りでは始点と終点を結んだ形として数える」）・`js/shapes/Curve.js` `isInsideOutline`（JSDoc） |  |  |
| A3-5638 | 1086「**やらないこと**：1章「存在しないもの」」 | やらないことは、1章「存在しないもの」のPhase 12-04の項（塗り方の規則の切り替え・形の計算・複合パスを作る1回の操作とキー・サムネイルの色・PNG出力・OZ Engineへの連絡等）を見る、という参照 | 保留 | 1章の「存在しないもの」の項への参照だけの文。参照先（375行）の判定と、書き直し後に「存在しないもの」が残るかが決まるまで決められない | `PROJECT_ARCHITECTURE.md:375` |  |
| A3-5639 | 1086「書き出し形式の版5の連絡はPhase 12-05で済んだ」 | 書き出し形式の版5の連絡をPhase 12-05で済ませた記録 | 消す:経緯 |  |  |  |
| A3-5640 | 1087「規則・手順は`node --test`で確かめた」 | 規則・手順を`node --test`で確かめた対象の一覧（通しのテストを含む） | 消す:経緯 |  |  |  |
| A3-5641 | 1087「全件`node --test`は4199件すべて合格」 | 全件の件数と合格の記録 | 消す:経緯 |  |  |  |
| A3-5642 | 1087「`ItemListPanel`・`ItemListWiring`・`main.js`・`index.html`のCSS」 | `ItemListPanel`・`ItemListWiring`・`main.js`・`index.html`のCSS・ブラウザでの見た目・操作はテストを置かない（DOM） | 残す:3章 |  | `PROJECT_ARCHITECTURE.md:938` |  |
| A3-5643 | 1087「発注者がブラウザで確かめる手順は」 | 発注者がブラウザで確かめる手順は作業計画書RESの確認項目にある、という参照 | 消す:経緯 |  |  |  |
| A3-5644 | 1088「`commands.toggleCompound`＝`itemListWiring.toggleCompound()」 | メニューの`commands.toggleCompound`は`itemListWiring.toggleCompound()`を呼ぶ（下端のボタンと同じ受理判定と`CompoundPathEditor.toggle`。`main.js`が関数にくるんで注入し、インスタンスは渡さない） | 消す:ソース | `js/wiring/ItemListWiring.js` `toggleCompound`・`isCompoundToggleAvailable`（JSDoc）・`js/main.js` `commands.toggleCompound`（コード） |  |  |
| A3-5645 | 1088「押せる/押せないは`itemListWiring.isCompoundToggleAvailable()」 | 押せる/押せないは`itemListWiring.isCompoundToggleAvailable()`（判定と下端のボタンとの違いは33.の「計画で決めたこと」(d)） | 消す:ソース | `js/wiring/ItemListWiring.js` `isCompoundToggleAvailable`（JSDoc）・`js/main.js` `canToggleCompound`（コード） |  |  |
| A3-5646 | 1088「✓は付けない。」 | メニューの「複合パス」に✓は付けない | 消す:ソース | `js/core/MenuItemRules.js` `item('compound', …)`（コード。`checkable`を指定しない） |  |  |
| A3-5647 | 1081「範囲選択は図形ごとのまま」 | 範囲選択は図形ごと、という過去との比較（「のまま」） | 消す:経緯 |  |  |  |
| A3-5648 | 1085「図形ごとの太さのまま」 | 選択の外枠・⛶の外枠は図形ごとの太さ、という過去との比較（「のまま」） | 消す:経緯 |  |  |  |
| A3-5649 | 1075「Phase 12-01の手順を書き換える」 | 括ると書き換えることになる手順が、Phase 12-01のものだという出どころ | 消す:経緯 |  |  |  |
| A3-5650 | 1075「その点を押すと手前（新し」 | 重なった点を押すと手前の図形の頂点が優先される（新しい線は元の行のすぐ上に入るため手前） | 消す:ソース | `js/core/PointHitRules.js` `findHandleHit`（JSDoc「頂点どうしが重なるときは手前の図形が優先される」）・`js/edit/PathSplitEditor.js` `PathSplitEditor`（クラスJSDoc「入る場所の順」） |  |  |
| A3-5651 | 1082「`StylePanelRules`」 | `StylePanelRules`も反映先・表示の対象を読み替える、という記述（実コードでは読み替えは`ShapeStyleEditor`が担う） | 消す:ソース | `js/edit/ShapeStyleEditor.js` `#styleTargets`（JSDoc。`js/edit/StylePanelRules.js`に複合パスの記述は無い） | `14_edit.md:126` | 相違 |
