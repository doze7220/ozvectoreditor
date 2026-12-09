# RES: 作業計画・作業レポート (Phase 17-01b) : 曲線をヒゲの曲線にそろえる（その2：点を通る曲線の区間と角の印を消す・今の操作でヒゲと点の種類を保つ）
* 参照元REQ: `./_log/req/261208_1821_REQ_Phase17-01_Bezier_Handles.md`

## 1. 作業目的
REQの要件を3本の計画書に分けた2本目（分け方の表は`./_log/res/261208_1952_RES_Phase17-01a_Bezier_Handles.md`の1章）。

*   **前の計画書（17-01a）の完了の時点でできていること**：作業データは版8で、版7→8の移行（`'smooth'`→`'bezier'`・`corners`を除く・曲線の図形→パス）がある。`quadratic`の描画要素は同じ形のパスになる。曲線のツールの作成途中・引き終えた線は`'bezier'`の区間。曲線の図形（`Curve`）と「角」のまとまり（`PathCornerEditor`・`PathCornerRules`・`PathSegmentKindRules`・`OptionBarCornerGroup`）は無い。点の種類の判定`js/shapes/BezierHandle.js`の`isSmoothAnchor`がある。開発資料は反映済み。**まだ残るもの**：図形クラス`Path`・`ShapeGeometry`・規則`PathJoinRules`・`PathVertexRules`・`PathSplitRules`の`'smooth'`の区間と角の印`corners`（手で書いた版8の`'smooth'`は読める）、`guide/OZVE_GUIDE.md`の`smooth`・`corners`の説明と例。
*   **本書（17-01b）の完了の時点でできていること**：図形クラス・規則は`'line'`と`'bezier'`の区間だけを扱い、`corners`を持たない。版8の`'smooth'`の区間は読めないデータ（その図形は読み飛ばし）。点の追加・削除・分割・区間の削除・閉じる・結合で、ヒゲと点の種類が要件2・4のとおりになる（テストで確かめる）。`Path`のコンストラクタから角の印の引数が無くなる。資料は版8の書き方だけになる。ヒゲはまだ画面に出ない。
*   **次の計画書（17-01c）**：ヒゲを出す・つかむ・引く（頂点の選択のモード）。

## 2. アーキテクチャ設計

### 本書で扱う箇所（17-01aの「曲線・角の点に触れている箇所の一覧」のうち、タスクが「b-」の行）
一覧の正本は17-01aの2章。本書のタスクの対象は次のとおり（扱いの語は17-01aと同じ）。

| 箇所 | 扱い | タスク |
| --- | --- | --- |
| `js/shapes/PathJoinRules.js`：import `readCornerFlags`、`SegmentChain`の`corners`、`chainOf`・`reverseChain`の角の印、`buildClosedPath`・`assembleOpenPath`の角の印の受け渡し、各JSDocの「角の点を保つ」「つないだ点はなめらかな点」「全区間が曲線なら1周なめらかな輪」の文 | 消す・置き換え | b-2 |
| `js/shapes/PathVertexRules.js`：import `SEGMENT_KIND_SMOOTH`・`readCornerFlags`、`planVertexInsertion`の`'smooth'`の分岐と角の点の挿入、`connectRun`、`buildRemovedPath`の角の印 | 消す・置き換え | b-3 |
| `js/shapes/PathVertexRules.js`：輪郭の元の型の`corners`、`outlineSourceOf`の`corners`の写し（`PathSplitRules.pieceToPath`が読むため、分割のタスクで除く） | 消す | b-4 |
| `js/shapes/PathSplitRules.js`：import `readCornerFlags`、`pieceToPath`の角の印と`smooth`の端の説明 | 置き換え | b-4 |
| `js/shapes/Path.js`：`SEGMENT_KIND_SMOOTH`・`ACCEPTED_SEGMENT_KINDS`の`'smooth'`・区間の指定の型・`readCornerFlags`・`resolveSegmentControls`の`'smooth'`の分岐・クラスのJSDoc・`this.corners`・`toDrawElement`のJSDoc・`toJSON`の`corners`・`fromJSON`の`'smooth'`と`corners`の検証・`createTransformed`の`corners`・`SMOOTH_SEGMENT_SAMPLE_COUNT`のJSDocの「打った点の曲線」の語・先頭の責務 | 消す・置き換え | b-5 |
| `js/shapes/Path.js`：コンストラクタの引数`corners` | 消す | b-6 |
| `js/shapes/ShapeGeometry.js`：`computeSmoothSegmentControls`と先頭の責務の「パスの曲線の区間の形の決め方」 | 消す（式は17-01aで移行と作成途中に写し済み） | b-5 |
| `js/io/DocumentSerializer.js` `DocumentData`の型の`corners` | 消す | b-5 |
| `guide/OZVE_GUIDE.md` 225行（`corners`）・229行（`smooth`）・254〜280行（3.7節と例）・285行（3.8の`smooth`） | 消す（点の種類がヒゲの向きで決まること、版7以前のファイルが開けることを書く） | b-5 |
| `'smooth'`・`corners`を形の入力に使うだけのテスト（`shapes/`の`Path`・`ShapeGeometry`・`PathJoinRules`・`PathVertexRules`・`PathSplitRules`のテスト以外） | 置き換え | b-1 |
| `test/shapes/{PathJoinRules,PathJoinRules.close}.test.js` | 置き換え・消す | b-2 |
| `test/shapes/PathVertexRules.*.test.js` | 置き換え・消す | b-3 |
| `test/shapes/PathSplitRules.*.test.js` | 置き換え・消す（分割と結合の両方を使う【Phase12-02】(b)のテストもここ） | b-4 |
| `test/shapes/{Path,ShapeGeometry}.test.js` | 置き換え・消す | b-5 |
| `new Path(`で第7引数以降を渡す呼び出し（`js/`の`Path.js`・`PathJoinRules.js`・`PathVertexRules.js`・`PathSplitRules.js`ほか、`test/`の約110か所） | 置き換え（引数を詰める） | b-6 |

### ヒゲの値が通る道筋（本書で変える行）
表の正本は17-01aの2章。本書で変えるのは次の行。

| 道筋 | ヒゲ（引っ張る点）をどう扱うか | 点の種類が保たれるか | タスク |
| --- | --- | --- | --- |
| 作業データの読み書き（版8） | `toJSON`・`fromJSON`は`'line'`・`'bezier'`だけ。`'smooth'`はErrorで、その図形は読み飛ばし。`corners`は知らないキーとして読まない | 保たれる | b-5 |
| 描画・当たり判定・範囲選択・塗りの内側 | `resolveSegmentControls`は`'bezier'`の区間の値を返すだけ | 変えない | b-5 |
| 点の追加 | 直線の区間は直線2つ、それ以外（`'bezier'`）は`splitCubicBezier`で2つ | 足した点：曲線ならなめらか・直線なら角。前後の点は保たれる | b-3 |
| 点の削除 | すべて直線なら直線、それ以外は`'bezier'`1つで、前の点の出る側のヒゲ（前の区間が直線なら長さ0）と後の点の入る側のヒゲ（同じく）をそのまま使う | 前後の点は反対側のヒゲが変わらない | b-3 |
| 分割・区間の削除 | 区間の値をそのまま写す（角の印は持たない） | 切った点は端（角）。閉じ直すと元のヒゲで元の種類 | b-4 |
| 閉じる・結合・描き足し | 区間の値をそのまま写し、角の印を並べ替えない | つないだ点は両側のヒゲのとおり | b-2 |

### 要件1: データの形（本書の範囲：`'smooth'`と`corners`を図形クラスから消す）
*   `Path`は`'line'`と`'bezier'`の区間だけを持つ。`SEGMENT_KIND_SMOOTH`・`readCornerFlags`・`this.corners`を消す（b-5）。
*   `Path.fromJSON`：受理する種類は`'line'`・`'bezier'`。エラー文は`segments[i]のkindが'line'・'bezier'ではありません（…）`（今の「既存のテストの文面を保つため`'bezier'`を並べない」決まりは、`'smooth'`が無くなるので並べる形に改める）。`corners`のキーは検証せず読まない（知らないキー。作業データの型の「知らないキーは読まない」の決まりのまま）。
*   `Path.toJSON`は`corners`を出さない。`createTransformed`は角の印を渡さない。
*   `resolveSegmentControls(data)`は、区間ごとに`'bezier'`なら`{ control1, control2 }`、それ以外は`null`を返す（今の戻り値の形のまま。区間の種類の分岐の唯一の箇所であることも保つ）。
*   コンストラクタの引数`corners`（第7引数）はb-5では受け取って使わず（JSDocに「使わない。b-6で除く」と書く）、b-6で除いて呼び出しを詰める。新しい引数の並びは`(points, closed, strokeColor, strokeWidth, fillColor, segmentKind, strokePosition, strokeCapJoin, fillGradient)`。2つのタスクに分けるのは、`'smooth'`のふるまいの変更と、約120か所の呼び出しの機械的な詰め直しを別々に確かめるため（詰め直しで引数が1つずれると、線の位置・線の端・角・グラデーションが黙って既定値になり得る）。
*   `ShapeGeometry.computeSmoothSegmentControls`を消す（式は17-01aで移行の中と`PathJoinRules`の作成途中に写し済み）。
*   `guide/OZVE_GUIDE.md`（b-5）：3.6の`corners`のキーと`{ "kind": "smooth" }`の区間を消し、区間は2種類（`line`・`bezier`）にする。3.7を「ヒゲと点の種類」の節に替える（点`i`のヒゲは前の区間の`control2`と後の区間の`control1`／両側にヒゲがあり長さが0でなく、反対向きの一直線（角度の差0.5°以内）なら「なめらかな点」、それ以外は「角の点」／なめらかにしたい点は2本のヒゲを点をはさんで一直線に書く、の説明と、なめらかな点を含む`bezier`の例1つ（版8で読める例））。3.8の`smooth`の文を消す。7.1（作業データの開き方）に「版7以前のファイルの`smooth`の区間・`corners`・`curve`は、開くと同じ形の`bezier`の区間・パスになる（保存すると版8になる）」を足す。版8で`smooth`を書くとその図形は読めないことを2.6の読み飛ばしの例か3.6に書く。

### 要件2: 点の種類（本書の範囲：今の操作でヒゲが保たれる＝点の種類が保たれることをテストで示す）
*   判定は17-01aで作った`BezierHandle.isSmoothAnchor`だけを使う（テストからも呼ぶ。規則のファイルは判定を持たない）。
*   ヒゲを保つ操作では、点の種類を規則で決め直さない（区間の値を写すだけで、点の種類はヒゲの結果として決まる）。

### 要件4: 点を動かす・今の操作（b-2〜b-4。閉じる・結合・描き足しはb-2、点の追加・削除はb-3、分割・区間の削除はb-4）
*   **点の追加（`planVertexInsertion`）**：直線の区間なら直線2つ（足した点は角）。それ以外の区間は、区間の引っ張る点（`resolveSegmentControls`の値）で`splitCubicBezier`により2つの`'bezier'`に分ける（足した点のヒゲは一直線＝なめらか。前後の点のこちら側のヒゲは同じ向きで短くなる＝前後の点の種類は保たれる）。`'smooth'`の分岐・角の点の挿入を消す（b-3からb-5の間に手で書いた版8の`'smooth'`が来ても、引っ張る点で分けるので`'bezier'`になる）。
*   **点の削除（`connectRun(run, start, end)`）**：「つなぐ区間の種類」の規則の唯一の箇所として、`run`が1つならその写し、すべて直線なら直線、それ以外は`{ kind: 'bezier', control1: 先頭の区間が'bezier'ならその control1、でなければ start の写し, control2: 末尾の区間が'bezier'ならその control2、でなければ end の写し }`。`start`・`end`は残る前の点・後の点の座標（`buildRemovedPath`が渡す。閉じたパスの折り返し・残り2点の場合も同じ点を渡す）。JSDocに、前後のヒゲを残してつなぐこと・直線の側は長さ0のヒゲ（点の座標）になること・形は変わり得ること（点の削除は形を保つ操作ではない）を書く。
*   **`buildRemovedPath`・`outlineSourceOf`**：角の印の並びを作らない（`buildRemovedPath`。b-3）・写さない（`outlineSourceOf`。`PathSplitRules.pieceToPath`がその`corners`を読むため、b-4で`pieceToPath`と一緒に除く）。
*   **分割・区間の削除（`pieceToPath`）**：区間の値をそのまま写し、角の印を写さない。JSDocの「角だった切った点は閉じ直すとなめらかな点になる」「`smooth`の区間は端の近くで曲がり方が変わる」を、「区間の値（ヒゲ）を写すので形は変わらず、閉じ直すと元のヒゲで元の点の種類に戻る」に直す。
*   **閉じる・結合・描き足し（`PathJoinRules`）**：`SegmentChain`から`corners`を除き、`chainOf`・`reverseChain`・`buildClosedPath`・`assembleOpenPath`は頂点と区間だけを並べる。つないだ点の種類はつないだ両側のヒゲで決まる、とJSDocに書く（「つないだ点はなめらかな点」「端の点は常に偽にする」の決まりを消す）。
*   変形・頂点の移動・矢印キーは今のまま（`setVertex`・`translate`・`createTransformed`はヒゲも動かす・写す）。

### 要件8: 持ち越し事項（本書で確かめるもの）
*   【Phase09-03a】結合した曲線の端の点を動かすと、その点の側の曲がりが一緒に動く：要件4の「ヒゲは点と一緒に動く」として正とする。`setVertex`のふるまいは変えない（今のテストのまま）。
*   【Phase12-02】(b) 角だった点で分割してから閉じ直すとなめらかな点になる：b-4（分割と結合の両方の規則を直し終えた後のタスク）で、角の点（ヒゲが一直線でない点）で分割→その2本を結合（閉じ直し）して、その点のヒゲが元の値で`isSmoothAnchor`が偽のままであることをテストする。(d) 分割した所の近くの曲がり方が少し変わる：b-4で、分割の結果の区間の値が元の区間の値と同じことをテストする。
*   結果は本書の5章に書く（タスクの完了時に記入）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/shapes/`（図形クラス・共通の関数・図形をまたぐ規則）、`./js/io/`（作業データの型のコメント）、`./guide/OZVE_GUIDE.md`、`./test/`
*   **関連する論理クラス**: `Path`（区間の種類・角の印・コンストラクタ）、`ShapeGeometry`（点を通る曲線の式を消す）、`PathJoinRules`・`PathVertexRules`・`PathSplitRules`（角の印・`'smooth'`の扱いを消す・点の削除のつなぎ方）、`BezierHandle`（呼ぶだけ）、`DocumentSerializer`（型のコメントだけ）

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：`shapes/`は図形種別ごとのデータ保持・描画・当たり判定・図形データとの相互変換。図形クラス／図形クラスなどが使う共通の関数（ShapeGeometry・ShapeDataValidation・StrokePosition・StrokeCapJoin・FillGradient・BezierHandle（17-01aの反映後））／図形をまたぐ規則の3種類を置く。座標はワールド座標。importの表は`js/shapes/ -> js/shapes/`（本書でimportの向きは変わらない）。
*   **責務の持ち主（同 2章）**：作業データの形式とその版 → `js/io/DocumentSerializer.js`だけ（図形クラスは現行版（版8）だけを扱い、旧版の知識は`MIGRATIONS`に閉じる）。点の種類（なめらか・角）の判定 → `js/shapes/BezierHandle.js`の`isSmoothAnchor`だけ（ほかはこれを呼ぶ）。この1行を開発資料の責務の持ち主に足すかは17-01aのタスク9で判断する。足したならその行を参照し、足さなかったなら`js/shapes/BezierHandle.js`先頭の責務（点の種類の判定の唯一の箇所）を参照する。どちらでも、ほかで判定を写さない決まりは同じ。
*   **各ファイルの先頭の責務定義（抜粋）**：
    *   `Path.js`：パスのデータ保持・Canvasへの描画処理・当たり判定、図形データとの相互変換・描画要素への変換・変形を当てた新しい図形の生成（b-5で、区間は直線と曲がり方を持つ区間の2種類、角の印を持たない形に直す）。
    *   `ShapeGeometry.js`：図形クラスが当たり判定・範囲選択で共通に使う幾何の計算と点へのアフィン変換（b-5で「パスの曲線の区間の形の決め方」を除く）。式を変えるときは`test/shapes/`の全テストを確かめる。
    *   `PathJoinRules.js`：線の結合の規則（閉じる・2本の結合・描き足し・吸い付いた端点での計画）と続けて引く作成途中の線の点の並びの規則（b-2で「途中の角の点を保つ」を除く）。
    *   `PathVertexRules.js`：線・パスの輪郭の元への読み替えと、頂点の追加・削除の規則。
    *   `PathSplitRules.js`：分割と区間の削除で切れる点・消える区間を決め、分かれた線を組み立てる規則と押せるかの判定。
    *   `BezierHandle.js`：パスのヒゲを読み、点の種類を判定する共通の関数（点の種類の判定の唯一の箇所）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし（ファイルの追加・削除・importの向きの変更は無い。`ShapeGeometry`・`Path`の中身の変更は資料に書かない）。

## 3. タスクリスト
各タスクの作業内容の最後の3項目（JSDocの確認・詳細作業内容の記入・開発資料の更新予定の追記）は、REQの「タスクごとの作業」で、どのタスクでも行う。

*   [x] タスク1: `'smooth'`・`corners`を形の入力に使うだけのテストを、同じ形の`'bezier'`の入力に置き換える（要件9の準備）
    *   **監査** : あり（期待値の置き換えで、形・確かめていることを変えないかの判断が要る）
    *   **対象ファイル** :
        *   `test/`のうち、`SEGMENT_KIND_SMOOTH`・`'smooth'`・`corners`を使い、`test/shapes/{Path,ShapeGeometry,PathJoinRules,PathJoinRules.close,PathVertexRules.*,PathSplitRules.*}.test.js`以外のファイル（作業の初めに`grep`で一覧を作り、詳細作業内容に書く。17-01aの時点の当たり：`test/io/{CodeExporter,CodeExporter.gradient,DocumentSerializer.roundtrip,SpriteSerializer,SpriteSerializer.source,SpriteRoundTrip}`、`test/edit/CanvasFileOperations.source`、`test/shapes/{FillGradient.inheritance,StrokeCapJoin,OutlineMethods}`ほか）:（更新）
    *   **作業内容** :
        *   ソースは変えない。`'smooth'`の区間・`corners`を図形の入力として使っているだけのテストを、同じ形の`'bezier'`の区間（引っ張る点は、今の`Path`の`resolveSegmentControls`の値を作業中に読んで決めたリテラル）に置き換える。期待値の`'smooth'`・`corners`・`cubic`の値も合わせる。テストが確かめていること（往復・書き出し・塗りの受け継ぎなど）は変えない。
        *   `'smooth'`・`corners`の往復そのもの（`source`の中に`"corners"`が出ることなど）を確かめるケースは、`'bezier'`の往復を確かめる形に替える（`'smooth'`・`corners`が版8で読めないことのテストはb-5で足す）。
        *   テストの補助関数を足したら、JSDoc（`@param`・`@returns`）を書く。
        *   本RESの「4. 詳細作業内容」のタスク1を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定なし）。

*   [x] タスク2: 結合の規則（`PathJoinRules`）から角の印を除き、つないだ点の種類をヒゲのとおりにする（要件2・4・9）
    *   **監査** : あり（規則のロジックの変更）
    *   **対象ファイル** :
        *   `./js/shapes/PathJoinRules.js` :（更新）
        *   `./test/shapes/PathJoinRules.test.js`・`./test/shapes/PathJoinRules.close.test.js` :（更新）
        *   `./test/edit/PathJoiner*.test.js` :（更新。落ちるものだけ）
        *   上のほか、結合・閉じる・描き足しの規則を通るテスト（`./test/edit/EndpointSnapper*.test.js`・`./test/shapes/FillGradient.inheritance.test.js`ほか。作業の初めに`grep`で一覧を作り、詳細作業内容に書く）:（更新。落ちるものだけ）
    *   **作業内容** :
        *   `PathJoinRules`：`readCornerFlags`のimport、`SegmentChain.corners`、`chainOf`・`reverseChain`・`buildClosedPath`・`assembleOpenPath`の角の印を除く（`Path`のコンストラクタの第7引数には`undefined`を渡す。b-6で詰める）。各JSDocの角の点・なめらかな点・なめらかな輪の文を、2章 要件4のとおり直す。先頭の責務の「途中の角の点を保つ」を除く。
        *   `PathVertexRules`・`PathSplitRules`は変えない（b-3・b-4。どちらも`PathJoinRules`の`SegmentChain`の角の印を読まない）。
        *   テスト：`PathJoinRules.test.js`・`PathJoinRules.close.test.js`の、結合・閉じる・描き足しの結果の角の印（`corners`・`cornersOf`）を確かめるケースを消すか、`'bezier'`のケースに替える。次を足す（点の種類は`BezierHandle.isSmoothAnchor`で確かめる）：
            *   閉じる・結合：つないだ点の種類がつないだ両側のヒゲのとおり（一直線なら真・そうでなければ偽・間を埋める直線の側は偽）。逆順に並べたときも同じ。途中の点の区間の値が元のまま（角の印を並べ替えない）。
        *   分割と結合の両方を使う【Phase12-02】(b)のテストはb-4に置く（本タスクでは足さない）。
        *   `node --test`の全件合格を確かめる。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク2を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定なし）。

*   [x] タスク3: 点の追加と削除の規則（`PathVertexRules`）から`'smooth'`と角の印を除き、ヒゲと点の種類を保つ（要件2・4・9）
    *   **監査** : あり（規則のロジックの変更・点の削除のつなぎ方の新しい決まり）
    *   **対象ファイル** :
        *   `./js/shapes/PathVertexRules.js` :（更新）
        *   `./test/shapes/PathVertexRules.insert.test.js`・`.remove.test.js`・`.select.test.js`・`.locate.test.js` :（更新）
        *   `./test/edit/PathVertexEditor*.test.js` :（更新。落ちるものだけ）
        *   上のほか、点の追加・削除の規則を通るテスト（`./test/shapes/FillGradient.inheritance.test.js`・`./test/edit/ShapeOpacity.rebuild.flow.test.js`ほか。作業の初めに`grep`で一覧を作り、詳細作業内容に書く）:（更新。落ちるものだけ）
    *   **作業内容** :
        *   `PathVertexRules`：`SEGMENT_KIND_SMOOTH`・`readCornerFlags`のimportを除く（`readCornerFlags`は`planVertexInsertion`・`buildRemovedPath`の角の印だけで使う。ほかに残る使い手があれば残す）。`planVertexInsertion`を2章 要件4のとおり直す（JSDocの`smooth`×2の文・角の文も直す。`Path`のコンストラクタの第7引数には`undefined`を渡す。b-6で詰める）。`connectRun(run, start, end)`を2章 要件4の決まりにし、`buildRemovedPath`から角の印を除いて`start`・`end`を渡す。
        *   **`outlineSourceOf`の`corners`の写しと、輪郭の元の型（`OutlineSource`）の`corners`は本タスクでは残す**（b-4で除く）。`PathSplitRules`の`collectEntries`は`outlineSourceOf`の結果を`pieceToPath`へ渡し、`pieceToPath`がその`corners`を`readCornerFlags`で読むため、本タスクで写しを除くと`test/shapes/PathSplitRules.split.test.js`・`.segments.test.js`の角の印の期待値が落ちる。
        *   テスト：今の`'smooth'`・`corners`を確かめる点の追加・削除のケースを消すか、`'bezier'`のケースに替える（`PathVertexRules.locate.test.js`の`outlineSourceOf`の`corners`の写しのケース（139行）はb-4まで変えない）。点の削除のつなぎ方の新しい決まりのテストは本タスクに置く。次を足す（点の種類は`BezierHandle.isSmoothAnchor`で確かめる）：
            *   点の追加：曲線の区間に足した点がなめらか・前後の点の種類が変わらない・形が同じ（分けた2つの区間の上の点が元の区間の上にある）。直線の区間に足した点が角。
            *   点の削除：両側とも直線→直線の区間、片側が曲線→`'bezier'`で、前の点の出る側・後の点の入る側のヒゲが元の値、直線の側が点の座標（長さ0）、前後の点の種類（反対側のヒゲが残る点）が変わらない。閉じたパスの折り返し・残り2点の場合。
        *   `node --test`の全件合格を確かめる。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク3を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定なし）。

*   [x] タスク4: 分割の規則（`PathSplitRules`）と輪郭の元から角の印を除き、分割・閉じ直しでヒゲと点の種類を保つ（要件2・4・8・9）
    *   **監査** : あり（規則のロジックの変更・持ち越し事項の確認）
    *   **対象ファイル** :
        *   `./js/shapes/PathSplitRules.js` :（更新）
        *   `./js/shapes/PathVertexRules.js` :（更新。`outlineSourceOf`の`corners`の写しと輪郭の元の型の`corners`だけ）
        *   `./test/shapes/PathSplitRules.split.test.js`・`.segments.test.js` :（更新）
        *   `./test/shapes/PathVertexRules.locate.test.js` :（更新。`outlineSourceOf`の`corners`の写しのケースだけ）
        *   `./test/edit/PathSplitEditor*.test.js` :（更新。落ちるものだけ）
        *   上のほか、分割・区間の削除の規則を通るテスト（`./test/shapes/FillGradient.inheritance.test.js`・`./test/edit/ShapeOpacity.rebuild.flow.test.js`ほか。作業の初めに`grep`で一覧を作り、詳細作業内容に書く）:（更新。落ちるものだけ）
    *   **作業内容** :
        *   `PathSplitRules`：`readCornerFlags`のimportと`pieceToPath`の角の印を除き（`Path`のコンストラクタの第7引数には`undefined`を渡す。b-6で詰める）、JSDocを2章 要件4のとおり直す。
        *   `PathVertexRules`：`outlineSourceOf`の`corners`の写しと、輪郭の元の型の`corners`を除く（b-3で残したもの。使い手が`pieceToPath`だけだったことを`grep`で確かめる）。`readCornerFlags`のimportがb-3で残っていれば、ここで使い手が無くなるので除く。
        *   テスト：`PathSplitRules.split.test.js`・`.segments.test.js`の`'smooth'`・`corners`（分かれた線の角の印）を確かめるケースを消すか、`'bezier'`のケースに替える。`PathVertexRules.locate.test.js`の`outlineSourceOf`の`corners`の写しのケース（139行）を、`corners`を写さないことの確かめに替える。次を足す（点の種類は`BezierHandle.isSmoothAnchor`で確かめる）：
            *   分割・区間の削除：分かれた線の区間の値が元の区間の値と同じ（【Phase12-02】(d)）、切った点が端になる、残る点の種類が変わらない。
            *   分割と結合の両方を使う【Phase12-02】(b)：角の点（ヒゲが一直線でない点）で分割して、その2本を`PathJoinRules`の結合で閉じ直すと、その点のヒゲが元の値で種類が角のまま。逆順に並べたときも同じ（`PathJoinRules`はb-2で直し済み。`./test/shapes/PathSplitRules.split.test.js`に置き、`PathJoinRules`をimportする）。
        *   `node --test`の全件合格を確かめる。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク4を記入し、5章に持ち越し事項（【Phase09-03a】【Phase12-02】(b)(d)）の結果を書く。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定なし）。

*   [x] タスク5: `Path`・`ShapeGeometry`から点を通る曲線の区間と角の印を消し、資料を版8の書き方にする（要件1・9）
    *   **監査** : あり（図形クラスの作業データの受理の変更）
    *   **対象ファイル** :
        *   `./js/shapes/Path.js` :（更新）
        *   `./js/shapes/ShapeGeometry.js` :（更新）
        *   `./js/io/DocumentSerializer.js` :（更新。`DocumentData`の型のコメントだけ）
        *   `./guide/OZVE_GUIDE.md` :（更新）
        *   `./test/shapes/Path.test.js`・`./test/shapes/ShapeGeometry.test.js` :（更新）
        *   `./test/io/DocumentSerializer.errors.test.js`・`./test/io/DocumentSerializer.roundtrip.test.js` :（更新）
        *   `test/`のうち`SEGMENT_KIND_SMOOTH`・`readCornerFlags`・`computeSmoothSegmentControls`をまだimportしているファイル :（更新。落ちるものだけ）
    *   **作業内容** :
        *   `Path.js`：2章 要件1のとおり、`SEGMENT_KIND_SMOOTH`・`readCornerFlags`・`this.corners`・`toJSON`の`corners`・`fromJSON`の`'smooth'`と`corners`の検証・`createTransformed`の`corners`を消し、`ACCEPTED_SEGMENT_KINDS`・区間の指定の型・`resolveSegmentControls`・エラー文・クラスのJSDoc・`toDrawElement`のJSDoc・`SMOOTH_SEGMENT_SAMPLE_COUNT`のJSDoc・先頭の責務を直す。コンストラクタの第7引数は受け取って使わない（JSDocに書く）。`computeSmoothSegmentControls`のimportを外す。
        *   `ShapeGeometry.js`：`computeSmoothSegmentControls`と先頭の責務の該当の文を消す（`grep`で使い手が無いことを確かめる）。
        *   `DocumentSerializer.js`：`DocumentData`の型の「角の点があるときだけ`corners`も加わる」を除く。
        *   `guide/OZVE_GUIDE.md`：2章 要件1の資料の項のとおり直す。新しい例は`ozve-shape`か`ozve-document`のフェンスで書き、`test/io/FileContentReader.guide.test.js`で読めることを確かめる。
        *   テスト：`Path.test.js`・`ShapeGeometry.test.js`の`'smooth'`・`corners`・`computeSmoothSegmentControls`のケースを消すか`'bezier'`のケースに替える。`Path.fromJSON`が`'smooth'`の区間を新しいエラー文で断ること、`corners`のキーがあっても読めて`toJSON`に出ないこと、`DocumentSerializer.deserialize`で版8の`'smooth'`のパスがその図形だけ読み飛ばしになること、版7の`'smooth'`・`corners`のパスは今どおり移行で読めること（17-01aの移行のテストが通ること）。
        *   `grep`で`js/`・`test/`・`guide/`に`SEGMENT_KIND_SMOOTH`・`readCornerFlags`・`computeSmoothSegmentControls`・`'smooth'`・`"smooth"`・`corners`（外枠の4つの角を除く）が、`DocumentSerializer`の移行・移行のテスト・`PathJoinRules`の作成途中の説明・資料の版7以前の説明・`test/io/DrawElementReader.test.js`の168行（描画要素の区間の種類として不正な`'smooth'`がErrorになることの確かめ）と143・154行（組み立てた図形データに`corners`を付けないことの確かめ。143行はテスト名）の外に残っていないことを確かめる。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク5を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定なし）。

*   [x] タスク6: `Path`のコンストラクタから角の印の引数を除き、呼び出しを詰める（要件1）
    *   **監査** : あり（約120か所の引数の位置が動き、ずれると線の位置・線の端・角・グラデーションが黙って変わる）
    *   **対象ファイル** :
        *   `./js/shapes/Path.js` :（更新）
        *   `js/`の`new Path(`で第7引数以降を渡すファイル（`./js/shapes/PathJoinRules.js`・`./js/shapes/PathVertexRules.js`・`./js/shapes/PathSplitRules.js`ほか。作業の初めに数え、詳細作業内容に書く）:（更新）
        *   `test/`の`new Path(`で第7引数以降を渡すファイル（同上）:（更新）
    *   **作業内容** :
        *   コンストラクタの引数を`(points, closed, strokeColor, strokeWidth, fillColor, segmentKind, strokePosition, strokeCapJoin, fillGradient)`にし、JSDocの`@param`を直す。`fromJSON`・`createTransformed`の呼び出しを詰める。
        *   作業の初めに、`js/`・`test/`の`new Path(`の呼び出しを、渡している引数の数ごとに数える（`node`の使い捨てのスクリプトでよい。リポジトリには置かない）。7つ以上渡す呼び出しの第7引数を除く。作業の後にもう一度数え、引数の数ごとの件数が「作業前に7つ以上だった呼び出しがそれぞれ1つ減った」形で移っていること（作業前の`k`個（`k`≧7）の件数が、作業後の`k−1`個の件数に入る）を、作業前後の件数とともに詳細作業内容に書く。
        *   `node --test`の全件合格を確かめる。
        *   JSDocの記載漏れが無いことを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク6を記入する。
        *   開発資料に影響があれば『開発資料の更新予定』へ追記する（予定なし）。

*   [x] タスク7: 開発資料への反映（固定タスク）
    *   **監査** : なし（資料の反映だけ）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新。『開発資料の更新予定』が「特になし」のままなら変えない）
    *   **作業内容** :
        *   各タスクで記録した『開発資料の更新予定』を確かめる。予定があれば資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方が変わるときだけ、今の形を書く）。「特になし」のままなら資料を変えず、その旨を詳細作業内容に書く。
        *   `node tools/check-rules.js`が終了コード0、`node --test`が全件合格であることを確かめる。
        *   本RESの「4. 詳細作業内容」のタスク7を記入する。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: `'smooth'`・`corners`を形の入力に使うだけのテストを、同じ形の`'bezier'`の入力に置き換える
*   **作業内容** :
    *   ソース（`js/`）は変えていない。作業の初めに`grep`で`SEGMENT_KIND_SMOOTH`・`'smooth'`・`corners`を使うテストを探し、対象外（`shapes/`の`Path`・`ShapeGeometry`・`PathJoinRules*`・`PathVertexRules.*`・`PathSplitRules.*`のテスト）と、版7→8の移行の入力として`'smooth'`・`corners`を使う`io/DocumentSerializer.migration.test.js`・読み取り側が`'smooth'`を断ることを確かめる`io/DrawElementReader.test.js`・無関係な`core/`（四隅の意味の`corners`）を除いた次の17ファイルを置き換えた。
        *   `test/edit/`：`CanvasFileOperations.source`・`EndpointSnapper`・`InsertTarget.flow`・`PathJoiner`
        *   `test/io/`：`CodeExporter`・`CodeExporter.compound`・`CodeExporter.gradient`・`DocumentSerializer.errors`・`DocumentSerializer.roundtrip`・`FileContentReader`・`SpriteRoundTrip`・`SpriteSerializer`・`SpriteSerializer.source`
        *   `test/shapes/`：`EndpointSnapRules`・`FillGradient.shapes`・`OutlineMethods`・`StrokeCapJoin`
    *   置き換えの形：`'smooth'`の区間の入力は、同じ形になる`'bezier'`の区間（式は版7の`'smooth'`の式＝一様なCatmull-Romの3次ベジェ、`corners`は両側の連なりを切る）に直した。入力が1〜2か所のファイル（`CanvasFileOperations.source`・`SpriteSerializer.source`・`OutlineMethods`・`StrokeCapJoin`）は、作業中に`Path`の値で求めたリテラルを書いた。入力が多いファイルは、テストのファイル内に補助関数`curveSegments(points, closed, kinds, corners)`（`EndpointSnapper`・`InsertTarget.flow`・`PathJoiner`は同じ式で`'bezier'`だけの`curveSegmentsThrough(points, closed)`）を置き、JSDocを書いた。テストのファイルはほかのテストのファイルをimportしない決まり（資料のimportの表に`test/ -> test/`が無い）ので、補助関数は共有せず各ファイルに置いた。
    *   期待値：`'smooth'`の区間の期待値は`'bezier'`にした（点の種類・区間の数・形は同じ）。結合・閉じるの結果（`EndpointSnapper`・`PathJoiner`）の区間の種類は、今の規則の出力（曲線の区間をつなぐと`'bezier'`、間を埋める区間と直線の区間は`'line'`）に合わせ、元の区間は`toJSON().segments`と比べる形にした。
    *   往復・書き出しを確かめるケース：`corners`の往復（`DocumentSerializer.roundtrip`の「角の点を含むパスの往復」・`SpriteRoundTrip`の角の点のケース・`SpriteSerializer`の角の点のパス・`CodeExporter`の角の点のパス）は、ヒゲが一直線でない点を含む`'bezier'`の区間の往復・書き出しの一致に替え、「`corners`のキーが出ない」ことを確かめる形にした。`SpriteSerializer.source`の`"corners"`が出ることの確認は、`"bezier"`が出て`"corners"`が出ないことの確認にした。`DocumentSerializer.roundtrip`の`curvedPath`（09-02b）は`corners`の引数・`expectCorners`・キー順の`corners`を除いた。
    *   消したテスト：`io/DocumentSerializer.errors.test.js`の「不正な corners のスキップ（Phase 09-02a）」の群（4ケース）は、`corners`の検証そのものを確かめるもので、`'bezier'`の入力に置き換えると確かめる対象が無くなる（b-5で`corners`は知らないキーとして読まない）ため消した。`corners`を読まないことのテストはb-5で足す。
    *   `node --test`：5607件すべて合格。`node tools/check-rules.js`：違反0件。
    *   JSDocの確認：足した補助関数にはすべて`@param`・`@returns`を書いた。
    *   開発資料の更新予定：なし。

### タスク2: 結合の規則（`PathJoinRules`）から角の印を除き、つないだ点の種類をヒゲのとおりにする
*   **作業内容** :
    *   `js/shapes/PathJoinRules.js`：`readCornerFlags`のimport、`SegmentChain.corners`、`chainOf`の端の点を偽にする処理、`reverseChain`・`buildClosedPath`・`assembleOpenPath`・`buildExtendedPath`の角の印の受け渡しを除いた。`Path`のコンストラクタの第7引数には`undefined`を渡した（b-6で詰める）。先頭の責務と各JSDocの「角の点を保つ」「つないだ点はなめらかな点」を、「区間の値（ヒゲ）を保ち、つないだ点の種類はつないだ両側のヒゲで決まる」に直した。
    *   テスト：`test/shapes/PathJoinRules.test.js`の「角の点を保つ（Phase 09-02a）」の群を、全区間`'bezier'`の入力（補助関数`makeHandlePath`・`smoothOf`をJSDoc付きで追加。`makeCornerPath`・`cornersOf`は削除）で`BezierHandle.isSmoothAnchor`を使って確かめる群に置き換えた。確かめること：結合（離れている・重なる・Bが逆順・B＋A・端点指定）・閉じる（重なる・離れる）・描き足し・`planDrawnLineJoin`・`planEndpointDragJoin`で、途中の区間の値が元のまま（逆順は引っ張る点の入れ替え）、つないだ点の種類が両側のヒゲのとおり（一直線ならなめらか・曲がっていれば角・間を埋める直線の側は角）、`toJSON()`に`corners`が出ない。`PathJoinRules.close.test.js`は`corners`が出ないことの確認に替えた。
    *   ほかのテスト（`PathJoiner*`・`EndpointSnapper*`・`FillGradient.inheritance`ほか）は落ちなかったため変更していない。
    *   `node --test`：5605件すべて合格。`node tools/check-rules.js`：違反0件。
    *   JSDocの確認：足した補助関数に`@param`・`@returns`を書いた。
    *   開発資料の更新予定：なし。

### タスク3: 点の追加と削除の規則（`PathVertexRules`）から`'smooth'`と角の印を除き、ヒゲと点の種類を保つ
*   **作業内容** :
    *   `js/shapes/PathVertexRules.js`：`SEGMENT_KIND_SMOOTH`・`readCornerFlags`のimportを除いた（ほかに使い手は無い）。`planVertexInsertion`は、直線の区間は`line`×2、それ以外は`resolveSegmentControls`の引っ張る点を`splitCubicBezier`で分けた`bezier`×2にし、`'smooth'`の分岐・角の印の挿入を除いた（`Path`の第7引数は`undefined`。b-6で詰める）。`connectRun(run, start, end)`を要件4の決まり（1つ＝写し、すべて直線＝直線、それ以外＝先頭が`bezier`ならその`control1`でなければ`start`、末尾が`bezier`ならその`control2`でなければ`end`の`bezier`）にし、`buildRemovedPath`は角の印を作らず`start`・`end`（残る前後の点の座標）を渡す。JSDoc（`planVertexInsertion`・`connectRun`・`buildRemovedPath`・`planVertexRemoval`・`findNearestSegmentLocation`の`smooth`・角の語）を直した。`outlineSourceOf`の`corners`の写しと`OutlineSource.corners`は指示どおり残した（b-4）。
    *   テスト：`PathVertexRules.insert.test.js`の`smooth`の群を「ヒゲと点の種類」の群（曲線の区間に足した点がなめらか・前後の点の種類と反対側のヒゲが変わらない・角の点は角のまま・閉じたパスの最後の区間・直線に足した点は角・形が同じ）に置き換え、`corners`の期待値を除いた。`PathVertexRules.remove.test.js`の`smooth`を期待するケースを新しいつなぎ方（前後の点の座標が直線側のヒゲ）に直し、前後の点の種類が保たれるケース・直線側が長さ0のヒゲで角になるケースを足し、`corners`の期待値を除いた。`locate`・`select`・`PathVertexEditor*`・`FillGradient.inheritance`ほかは落ちなかったため変更していない（`locate`の`corners`の写しのケースはb-4まで残す）。
    *   `node --test`：5607件すべて合格。`node tools/check-rules.js`：違反0件。
    *   JSDocの確認：`connectRun`に`start`・`end`の`@param`を足した。テストに補助関数は足していない。
    *   開発資料の更新予定：なし。

### タスク4: 分割の規則（`PathSplitRules`）と輪郭の元から角の印を除き、分割・閉じ直しでヒゲと点の種類を保つ
*   **作業内容** :
    *   `js/shapes/PathSplitRules.js`：`readCornerFlags`のimportと`pieceToPath`の角の印を除いた。`Path`のコンストラクタは第7引数（角の印）と第8引数（線の位置）がどちらも`undefined`なので`undefined`を2つ渡す（b-6で第7引数の分を詰める。1つだけ除くと線の端・角の引数が1つずれるため注意）。JSDoc（`pieceToPath`・`planSplitAtVertices`・`planSegmentDeletion`）を「区間の値（ヒゲ）を写すので形は変わらず、点の種類はヒゲの向きで決まり、切った点は端になり、閉じ直すと元のヒゲで元の種類に戻る」に直した。
    *   `js/shapes/PathVertexRules.js`：`outlineSourceOf`の`path`の`corners`の写しと`OutlineSource.corners`を除いた。`grep`で`js/`の使い手は`pieceToPath`（除いた）だけで、`readCornerFlags`の使い手は`PathSplitRules`の1か所だけだったことを確かめた（`Path.js`の定義はb-5で消す）。なお`outlineSourceOf`の`path`は`...data`で写すので、`toJSON()`に`corners`が出る間（b-5まで）は`data.corners`がそのまま入る（b-5で`toJSON`から出なくなる）。
    *   テスト：`PathSplitRules.split.test.js`・`.segments.test.js`の`open5`・`closed5`から角の引数を除き、`'smooth'`・`corners`のケースを`'bezier'`のケース（区間の値が元と同じ・分かれた線に`corners`が出ない）に替えた。足したもの（点の種類は`isSmoothAnchor`）：切った点が端になり残る点の種類が変わらない（分割・区間の削除）、角の点で分割して`buildJoinedPath`（A・Bを入れ替えた2通り）・`buildJoinedPathAt`（2通り）で結合するとヒゲが元の値で角のまま・なめらかな点で切るとなめらかのまま（【Phase12-02】(b)。`PathJoinRules`をimport）、閉じたパスを1点で切って`buildClosedPath`で閉じ直すと全点の種類が元のまま。`PathVertexRules.locate.test.js`の`corners`の写しのケースは、角の引数を除いた`'bezier'`のパスで`corners`のキーが`source`に無いことの確かめに替えた。補助定数`HANDLE_SEGMENTS`にJSDocを書いた。落ちた他のテストは無し。
    *   `node --test`：5610件すべて合格。`node tools/check-rules.js`：違反0件。
    *   JSDocの確認：足した定数にJSDocを書いた。足した関数は無い。
    *   開発資料の更新予定：なし。

### タスク5: `Path`・`ShapeGeometry`から点を通る曲線の区間と角の印を消し、資料を版8の書き方にする
*   **作業内容** :
    *   `js/shapes/Path.js`：`SEGMENT_KIND_SMOOTH`・`readCornerFlags`・`this.corners`（とその説明のJSDoc）・`toJSON`の`corners`・`fromJSON`の`'smooth'`の受理と`corners`の検証・`createTransformed`の`corners`の写しを消した。`ACCEPTED_SEGMENT_KINDS`は`['line', 'bezier']`で、`fromJSON`のエラー文は並び全体から作る（`segments[i]のkindが'line'・'bezier'ではありません（…）`）。`resolveSegmentControls`は`'bezier'`なら引っ張る点の新しい写し、それ以外は`null`を返すだけ（`computeSmoothSegmentControls`のimportを外した。引数の型から`points`・`closed`・`corners`も除いた）。先頭の責務・クラスのJSDoc・区間の指定の型・`toDrawElement`・`toJSON`・`fromJSON`・`createTransformed`・`SMOOTH_SEGMENT_SAMPLE_COUNT`・`ACCEPTED_SEGMENT_KINDS`のJSDocを直した（クラスのJSDocに「点の種類は図形に持たず、ヒゲの向きで決まる（判定は`BezierHandle.isSmoothAnchor`）」を足した）。コンストラクタの第7引数`corners`は受け取って使わず、JSDocに「使わない。b-6で除く」と書いた。`fromJSON`・`createTransformed`は`new Path`の第7引数に`undefined`を渡す（b-6で詰める）。
    *   `js/shapes/ShapeGeometry.js`：`computeSmoothSegmentControls`と先頭の責務の該当の文を消した。`grep`で`js/`・`test/`に使い手が無いことを確かめた（`DocumentSerializer`は自前の`computeLegacySmoothControls`を持つ）。
    *   `js/io/DocumentSerializer.js`：`DocumentData`の型のコメントの「角の点があるときだけ`corners`も加わる」を除いた。
    *   `guide/OZVE_GUIDE.md`：3.6の`corners`のキーと`smooth`の区間を消し、区間は2種類にした（`smooth`の区間と`corners`は版8では書かず、`smooth`を書くとそのパスは読み飛ばしになることを3.6に書いた）。3.7を「ヒゲと点の種類」の節に替え（点のヒゲ・なめらかな点の判定（0.5°以内）・一直線に書く説明・なめらかな点を含む`bezier`の例1つ（`ozve-shape`））、3.8の`smooth`の文を消し、7.1に版7以前の`smooth`・`corners`・`curve`が開くと`bezier`になることを足した。`test/io/FileContentReader.guide.test.js`が通る（新しい例が読める）ことを確かめた。
    *   テスト：`Path.test.js`は`SEGMENT_KIND_SMOOTH`・`readCornerFlags`・`computeSmoothSegmentControls`のimportを外し、`'smooth'`の入力をテストの補助関数`curveSegments`（`'bezier'`の区間の値を作る。式は版7の式の写し）の値に替えた。「角の点（Phase 09-02a）」の群は「角の印を持たない（Phase 17-01b）」の群に置き換え、`corners`のキーを（不正な値でも）読まず`toJSON`に出ないこと・`'smooth'`の区間を新しいエラー文で断ること・`cubic`の制御点と`bezierCurveTo`が区間の値そのものであること・`setVertex`・`translate`の後も`corners`が出ないことを確かめる。`'smooth'`の区間を前提にした2つのテスト（隣の打った点の曲線との一致・`setVertex`・`translate`が今までと同じ）は消した。`ShapeGeometry.test.js`は`computeSmoothSegmentControls`の3つの群を消した。`DocumentSerializer.errors.test.js`に、版8の`'smooth'`のパスがその図形だけ読み飛ばしになること・`corners`のキーが読み飛ばしにならず`toJSON`に出ないことを足した（版7の`'smooth'`・`corners`の移行は17-01aのテストがそのまま通る）。落ちた他のテストは、`PathJoinRules.test.js`（`makeKindPath`・`makeKindsPath`・`makeMixedPath`が`'smooth'`の代わりに`curveSegments`の`'bezier'`の区間を作り、間を埋める・描き足す区間の指定は`GAP_BEZIER`（区間の値）に替え、「曲線の区間どうしがつながるとなめらか」は「区間の値が保たれる」に替えた）・`PathVertexRules.locate`（`bezierSegment`の値）・`PathVertexRules.select`（使っていないimportを除いた）・`PathVertexRules.remove`（消える区間の`'smooth'`を`'line'`に）を直した。
    *   `grep`の確認：`js/`・`test/`・`guide/`に`SEGMENT_KIND_SMOOTH`・`readCornerFlags`・`computeSmoothSegmentControls`は残っていない。`'smooth'`・`corners`が残るのは、`DocumentSerializer`の移行・移行のテスト・`PathJoinRules`の作成途中の説明・資料の版7以前の説明・`DrawElementReader.test.js`のほか、「無いこと・読まないこと」を確かめるテストと、テストの補助関数`curveSegments`の引数名`corners`・外枠の4つの角（`core/`）・`PathSplitRules`のテストの四角の頂点を入れる変数`corners`（指示どおり変えない）・`Path`のコンストラクタの`corners`の引数（b-6で除く）・`Path.js`のJSDocの「`'smooth'`は受理しない」の説明。
    *   `node --test`：5585件すべて合格。`node tools/check-rules.js`：違反0件。
    *   JSDocの確認：足した補助関数（`curveSegments`・`bezierSegment`・`transformedSegments`・`makeCurved`・`makeCurvedData`）と定数`GAP_BEZIER`にJSDocを書いた。
    *   開発資料の更新予定：なし。

### タスク6: `Path`のコンストラクタから角の印の引数を除き、呼び出しを詰める
*   **作業内容** :
    *   `js/shapes/Path.js`：コンストラクタを`(points, closed, strokeColor, strokeWidth, fillColor, segmentKind, strokePosition, strokeCapJoin, fillGradient)`にし、`@param`の`corners`を消した。`fromJSON`・`createTransformed`の呼び出しを詰めた。
    *   呼び出しの詰め直し：使い捨てのスクリプト（括弧と区切りを数える。リポジトリには置かない）で`js/`・`test/`・`tools/`の`new Path(`を引数の数ごとに数え、7つ以上の呼び出しの第7引数を除いた。変えたファイルは`js/shapes/{Path,PathJoinRules,PathVertexRules,PathSplitRules}.js`と`test/`の22ファイル（`io/`・`shapes/`）。`PathSplitRules.pieceToPath`は第7・第8引数の`undefined`2つのうち1つだけを除き、残りの`undefined`が`strokePosition`の位置に来る形にした（`PathVertexRules.buildRemovedPath`も同様に1つ除いた）。
    *   件数（引数の数：件数）。作業前：1:13、2:26、3:4、4:45、5:64、6:165、7:4、8:10、9:37、10:22。作業後：1:13、2:26、3:4、4:45、5:64、6:169、7:10、8:37、9:22。7つ以上だった呼び出しが1つずつ減った形（7→6の4件が6に加わり、8→7の10件・9→8の37件・10→9の22件がそれぞれ移った）で、前後の合計も同じ。
    *   `...STYLE`（3つの値を広げる）を渡す呼び出しは、スクリプトの数えでは1つになるため、数えどおりでは直らなかった。`PathSplitRules.segments`・`PathSplitRules.split`のテストの4か所（`[], undefined, CJ`）と2か所（`[], 'inside'`）を手で直した（`[]`を除いた）。上の作業後の件数は、この手直しの前の数えを元にしている（手で直した2か所＝広げて実質8のものが、数えでは6のままで、6の件数は変わらない）。
    *   JSDocの`b-6`の記述：`Path.js`のコンストラクタの`@param`と`PathVertexRules.planVertexInsertion`のJSDocから消した。`grep -rn "b-6" js test tools`は0件。
    *   `node --test`：5585件すべて合格。`node tools/check-rules.js`：違反0件。
    *   JSDocの確認：足した関数・クラスは無い。
    *   開発資料の更新予定：なし。

### タスク7: 開発資料への反映（固定タスク）
*   **作業内容** :
    *   タスク1〜6の『開発資料の更新予定』はすべて「なし」で、2章の更新予定も「特になし」のままだったため、`PROJECT_ARCHITECTURE.md`は変えていない。
    *   `node tools/check-rules.js`：終了コード0（違反0件）。`node --test`：5585件すべて合格。

## 5. 懸念事項・要確認ポイント
*   **関係する範囲の外で読んだもの**：17-01aの5章のとおり（本書の作成で、それ以外は読んでいない）。
*   **規則のタスクの分け方（b-2〜b-4）**：結合（b-2）・点の追加と削除（b-3）・分割（b-4）の規則ごとに1タスクにした。`Path`はb-5まで`'smooth'`と`corners`を持つので、どの規則を先に直しても残りの規則・テストはそのまま通る。例外は`PathVertexRules.outlineSourceOf`の`corners`の写しで、`PathSplitRules.pieceToPath`がそれを読むため、写しを除くのは分割のタスク（b-4）にした。分割と結合の両方を使う【Phase12-02】(b)のテストも、両方の規則を直し終えるb-4に置いた。
*   **b-3からb-5の間の手で書いた版8の`'smooth'`**：b-3の後、b-5の前は、`Path`が`'smooth'`を読めるのに点の追加・削除の規則は`'smooth'`を特別に扱わない（点の追加は引っ張る点で分けて`'bezier'`にする、点の削除は`'bezier'`でつなぐ）。保存されたデータに`'smooth'`が出るのは手で書いた版8のデータだけで、b-5で読めなくなる。各タスクの終わりの`node --test`・画面の起動には影響しない。
*   **点の削除で形が変わる**：前後のヒゲを残してつなぐため、消した点の両側が曲線だった所は、元の2つの区間とは違う形の1つの曲線になる（REQの「形を変えない」の例外＝点の削除）。直線の側は長さ0のヒゲになるので、その側の端は直線に近い向きで出る。
*   **持ち越し事項の結果**（タスク4の完了時に記入）：
    *   【Phase09-03a】結合した曲線の端の点を動かすと、その点の側の曲がりが一緒に動く：要件4の「ヒゲは点と一緒に動く」として正とした。`setVertex`のふるまいは変えていない（タスク4で確かめたのは結合までで、`setVertex`のテストは今のまま通る）。
    *   【Phase12-02】(b)：角の点（ヒゲが一直線でない点）で分割し、`PathJoinRules`の結合（4通りの並べ方）で閉じ直すと、その点の区間の値が元のままで`isSmoothAnchor`が偽（角）のまま、なめらかな点で切ればなめらかのままであることを`PathSplitRules.split.test.js`でテストした（閉じたパスの1点分割→`buildClosedPath`の閉じ直しも）。
    *   【Phase12-02】(d)：分割・区間の削除の結果の区間の値（種類・引っ張る点）が元の区間の値と同じことを`PathSplitRules.split.test.js`・`.segments.test.js`でテストした（形が変わらない。`smooth`の区間が端の近くで曲がり方を変える挙動は`'smooth'`ごと無くなった）。
*   **目視で確かめてほしい所**：点の削除で前後がつながった形が、前後のヒゲのとおりになっているか。分割・閉じ直し・結合で形が変わらないか。
*   『参照する責務』の記述と実コードの相違：特になし（本書の作成時点）。
*   **タスク3で気づいたこと**：点の削除は、`run`に手で書いた版8の`'smooth'`が混ざっても`bezier`の区間以外は`start`・`end`を使う（`'smooth'`の区間のヒゲは見ない）。b-5で`'smooth'`が読めなくなるので影響しない。目視：点の削除で直線に挟まれた曲線の端が、直線の側で長さ0のヒゲになる形。
*   **タスク1（テストの置き換え）で気づいたこと**：テストの補助関数`curveSegments`は版7の`'smooth'`の式の写しで、式は`js/`ではなくテストのファイルに置いてある（ソースの式は17-01aで移行・作成途中に写し済みで、b-5で`ShapeGeometry.computeSmoothSegmentControls`を消す）。b-5以降、これらの補助関数の式を直す必要は無い（入力の値を作るだけ）。`DocumentSerializer.errors`の不正`corners`のスキップ群は消した（上記）。
*   **タスク5で気づいたこと**：版8で手書きの`'smooth'`の区間を含むパスは、`Path.fromJSON`が断り`DocumentSerializer`がその図形だけ読み飛ばす。`Path`のコンストラクタは区間の種類を検証しないので、コードから`'smooth'`を渡すと`resolveSegmentControls`が`null`（直線の形）にする（b-6以降も呼び出し側の責任）。`Path.test.js`・`PathJoinRules.test.js`の補助関数`curveSegments`の式は入力の値を作るだけで、`js/`の式ではない。目視：なめらかな点を含む`bezier`の例（`guide`の3.7）がエディタで開いて、真ん中の点が角にならず滑らかな曲線になること。
*   **通しの監査の修正**：`js/shapes/Path.js`のJSDocだけを直した（ふるまいは変えていない）。消えた`'smooth'`を指す「打った点の曲線の区間」（`#traceSubpath`）と、他の種類があるように読める「曲線の区間（曲がり方を持つ区間を含む）」（3か所）を「曲線の区間（曲がり方を持つ区間）」に直した。ほかの「打った点」「点を通る」「なめらかにつなぐ」の残りはなし。
