# RES: 作業計画・作業レポート (Phase 14-02b) : 資料の中身を `js/shapes/`・`js/io/` のコメントへ移す
* 参照元REQ: `./_log/req/261201_2250_REQ_Phase14-02b_Shapes_IO_Comments.md`

## 1. 作業目的
開発資料（`PROJECT_ARCHITECTURE.md`・`_doc/arch/`）の中身のうち、`js/shapes/`・`js/io/` のファイルが担うものを、そのファイルのコメント（先頭の責務定義・JSDoc）へ移す。資料を入口の地図に作り替える途中で、資料から消す前に中身をソースへ移しきるのが目的である。あわせて `js/shapes/`・`js/io/` の既存のコメントに残る経緯の言い方と資料の章への参照を、今の形を述べる文に直す。**処理は一切変えない（差分はコメントだけ）。** 資料・`_doc/arch/`・行き先の表は読むだけで変えない。

## 2. アーキテクチャ設計
### 要件1: 対象の行の中身を、移し先のコメントに書く
*   **対象の行（計210行）**：
    *   (1) 行き先の表（`./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table/`）から次のコマンド（リポジトリのルートで）で取り出した208行（`js/shapes/` 117行・`js/io/` 91行。「移し先・相手」に最初に出る `js/shapes/`・`js/io/` のパスで数えた）。
        `grep -H -E "\| 移す:(先頭|JSDoc) \|" ./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table/*.md | grep -E "js/(shapes|io)/"`
    *   (2) 表では `保留` だが REQ が行き先を決めた2行（REQ の指定を正とする。表は書き換えない）：
        *   `A2-555`（`PROJECT_ARCHITECTURE.md` 432行「ブラウザ内に保存された版3の記録は」）→ `移す:JSDoc` `js/io/DocumentSerializer.js` `MIGRATIONS`：旧版の作業データは読み込むときに戻り値の上で現行版へ移行するだけで、入力のデータ・ブラウザ内の記録は書き換えない（記録が現行版になるのは次に保存されたとき。保存は常に現行版で書く）。`js/edit/CanvasLibrary.js` 側のコメントは書かない。
        *   `A2-557`（同433行「ブラウザ内に保存された版4の記録は」）→ `A2-555` と同じ事実なので書かない（詳細作業内容に「`A2-555` に書いた」と記録する）。
    *   扱わない行：`12-003`（表では `保留`。資料の1章に残すので、コメントに書かない）。
    *   表の「相違」の列に `相違` の印がある対象の行は無い（抽出結果を確かめた）。ただし資料・要旨と実コードが食い違うと分かったときは、下の手順4に従う。
*   **行ごとの手順（全実装タスク共通。各タスクの「作業内容」の(a)）**：
    1.  表の行を引く：`grep -H "| 〈番号〉 |" ./_log/res/261201_1435_RES_Survey_Phase14-01_Destination_Table/*.md`。表のファイルの冒頭の「元の資料」で元の資料のファイルを知る（`PROJECT_ARCHITECTURE_*` の表は `./PROJECT_ARCHITECTURE.md`、`NN_*` の表は `./_doc/arch/NN_*.md`）。
    2.  元の資料の「場所」の行（行番号。`「」` の語句の部分）を `Read` の offset/limit でその行（と前後数行）だけ読み、中身を確かめる（要旨だけで書かない）。**資料の本文・`_doc/arch/` を通して読まない。**
    3.  移し先のコメントと、対象の関数・型・定数の中身、呼び出し元（`js/` 全体を `Grep`。読むだけ）を読み、書く事実（何を返す・誰が呼ぶ・どの順に呼ぶ・何を変えない など）をコードで確かめる。
    4.  すでに同じことがコメントにあれば書き足さない（足りない部分だけ足す）。`js/core/` などほかのフォルダのコメントにすでにある事実も重ねて書かない。同じ事実を2つのファイル・2つの関数に書かない（ファイルをまたぐ決まりは、表が示す移し先＝決まりを守る側にだけ書く）。資料・要旨とコードが食い違う行は、**実コードの事実を書き**、5章に「表の番号・資料の記述・実コードの事実（`ファイル:行`）」を挙げる。コードは直さない。
    5.  表の移し先が実コードに合わない（関数が無い・担うのは別の関数）ときは `js/shapes/`・`js/io/` の中のより適切な関数・型へ書き、詳細作業内容に「表の移し先」と「実際に書いた先」を両方書く。担うのが `js/shapes/`・`js/io/` の外なら書かず、5章に「表の番号・担うファイル・理由」を挙げる（後のサブフェイズへの申し送り）。
    6.  「移し先・相手」に2つ以上のファイル・フォルダが挙がっている行は、`js/shapes/`・`js/io/` のファイルに書く分だけを書く。該当の行と扱い：
        *   `01-176`（主は `index.html` の `accept` のHTMLのコメント。後のサブフェイズ）：`.json` を作業データファイルとして読むことは `js/io/DocumentFileIO.js` `DocumentFileIO` のクラスの JSDoc にすでに書いてある（計画時点 60 行）。`accept` から外さない理由は `index.html` が担うので書かない。記録は「書かなかった」の形とし、理由を「`.json` を読むことはすでに書いてあった〈`js/io/DocumentFileIO.js` `DocumentFileIO`〉。`accept` から外さない理由は `index.html` が担う。懸念事項（申し送り）へ」とする（タスク4の欄の形のとおり）。5章に申し送る（`DocumentFileIO.js` の 60・123 行の「従来の」の書き直しは要件3として別に行い、`01-176` の書いた先にはしない）。
        *   `69-037`（主は `js/core/CompoundPathRules.js` `hitTestCompoundFill`。前のサブフェイズで書いた）：`js/shapes/Curve.js`・`js/shapes/Ellipse.js` の `isInsideOutline` に曲線を100分割の多角形で判定する記述があるかを確かめ、あれば「すでに書いてあった」とする。
        *   `A3-2526`（`js/core/InputTracker.js` `handleClick` の分は前のサブフェイズで書いた）：`js/shapes/Ellipse.js` のコンストラクタ（中心と半径＝`x2-x1`・`y2-y1` の絶対値から頂点を作る）の JSDoc に足りない分があるかを確かめる。
        *   `12-050`（`js/shapes/ShapeGeometry.js` 先頭と `js/shapes/ShapeDataValidation.js` `validateShapeData`）・`12-644`（`js/shapes/Curve.js` と `js/shapes/Ellipse.js` の `isInsideOutline`）・`12-599`（`js/shapes/Rect.js` `hitTestFill` とほか4クラスの `hitTestFill`）・`12-194`（`planDrawnLineJoin`・`planEndpointDragJoin`）：挙がっている先のうち、その事実を担う関数にだけ書き、同じ文を複数のクラスへ写さない（共通の契約は `Rect` のクラスの JSDoc の「共通メソッド契約」の段落と表の移し先に寄せ、各クラスの関数にはそのクラスに固有の事実だけを書く）。
*   **タスク間の注意**：場所は計画時点（コミット `2e69928`）の行番号。同じファイルを2つのタスクが触ること（タスク9 が `js/shapes/Ellipse.js`・`js/shapes/Path.js` の `hitTestFill`・`isInsideOutline` の JSDoc に触れる場合）があるので、前のタスクで行番号がずれていれば関数名・文言で探す。

### 要件2: コメントの書き方
*   先頭の責務定義は3行以内。収まらない中身は、そのファイルの主なクラス・関数の JSDoc に書く。責務定義を書き直すときも、今のコードがしている範囲を超えない。
*   今の形だけを書く。経緯（Phaseの番号、足した・変えた・変えていない・以前は・従来の・旧来の、旧称、予定、DIR・REQ・RES への参照）と、開発資料の章・節への参照（「2章」「3章13.」「`_doc/arch/…`」など）は書かない。今の動きを述べる文（「位置は 0 のまま」「足した点」など）は経緯に当たらない。
*   作業データ・スプライトの**データの版**ごとの違い（「版3で`bezierPath`が加わる」「版を上げた理由」など）は、今受理する版の中身の説明なので経緯に当たらない（`15-039`・`15-104` などは版を上げた理由を書く行である）。Phaseの番号とは区別する。ただし、版を変えずにした変更の経緯（「版4のまま〜を外した」「版5のまま〜を入れ直した」）や、以前の動きを過去形で述べる文（「〜として読み飛ばされていた」）は経緯に当たる。今のコードで確かめた事実（どの項目が版を決めないか・今の読み込みがどう扱うか）として書き直す。
*   既存の書きぶり（日本語、`@param`・`@returns` の形）に合わせる。理由が要る決まり（「ここだけで求める」「この順に呼ぶ」など）は理由も書く。

### 要件3: `js/shapes/`・`js/io/` の既存のコメントの経緯と資料への参照を直す
計画の最初に次の3つで検索し、目で確かめた結果（コミット `2e69928` 時点の行番号）。
`git grep -n -E "従来|旧来|Phase ?[0-9]|以前は|以前の|旧称|PROJECT_ARCHITECTURE|_doc/arch|[0-9]章|\b(REQ|RES|DIR)\b|今まで|これまで|もともと|将来|予定|まだ|足した|広げた|追加した|変えた|変更した|既存の呼び出し|新しい引数|後方互換" -- js/shapes js/io`
`git grep -n -E "当面|暫定|いずれ|今後|旧|新設|移した|置き換えた|以前|元は|かつて|これから|後で|サブフェイズ|本作業|本Phase|今回" -- js/shapes js/io`
`git grep -n -E "外した|入れ直|のまま|ていた" -- js/shapes js/io`
あわせて、ほかの言い方の経緯（「〜は変えない（…ため、本メソッドを別に持つ）」「（`draw`は変えない）」）を目で見つけた行も加えた。各行は、そのファイルを扱うタスクで直す（今の形を述べる文に書き直すか、要らなければ消す）。

| ファイル:行（計画時点） | 語句 | 扱うタスク |
| ---- | ---- | ---- |
| `js/io/SpriteSerializer.js:19` | `SPRITE_FORMAT_VERSION` の版4の説明の括弧書き「（`checkFormat`は版1〜4を受理する）」（今のコードと合わない：`checkFormat`（計画時点 340 行）は `version > SPRITE_FORMAT_VERSION` を弾き、`SPRITE_FORMAT_VERSION = 5` なので受理するのは版1〜5。`:21` にすでに「版1〜5を受理する」とある） | タスク1 |
| `js/io/SpriteSerializer.js:20` | `SPRITE_FORMAT_VERSION`「版4のまま、`source`と描画要素の`id`を外した（読む側が使っていない項目を外すだけで、古い読み手も正しく描けるため版を上げない）」（版を変えずにした変更の経緯） | タスク1 |
| `js/io/SpriteSerializer.js:22` | `SPRITE_FORMAT_VERSION`「版5のまま、`source`（作業データ）を入れ直した（エンジンも利用側も読まない項目を足すだけで、描く処理・`bounds`が変わらないため版を上げない）」（版を変えずにした変更の経緯） | タスク1 |
| `js/io/SpriteSerializer.js:188` | `ellipseRange` の上「（値も従来と同じ）」 | タスク1 |
| `js/io/SpriteSerializer.js:349` | `serialize`「そのほかの図形は今までどおり図形ごとの`toDrawElement()`」 | タスク1 |
| `js/io/DocumentSerializer.js:128` | `migrateVersion3To4`「版3以前の`type: 'group'`の要素は未知の図形種別として読み飛ばされていた」（過去形の経緯の言い方） | タスク2 |
| `js/io/CodeExporter.js:37`・`38` | `DRAW_SOURCE`「保守上の注意: 内容は開発資料（`PROJECT_ARCHITECTURE.md` 2章「スプライト（書き出し形式）」）の描画要素の表・描き方（塗りの規則を含む）と、…に揃えること」 | タスク3 |
| `js/io/DocumentFileIO.js:60` | 「（既定の拡張子`.ozve.json`。従来の`.json`も読む）」 | タスク4 |
| `js/io/DocumentFileIO.js:123` | 「従来の`.json`の作業データファイルも、スプライトのJSも開ける」 | タスク4 |
| `js/io/FileContentReader.js:27` | 「（`source`の無いJS：Phase 11-06aから本作業までの間に書き出したJS・ほかが作ったJS）」 | タスク4 |
| `js/io/FileContentReader.js:30` | 「`null`・不正な値も今までどおり読み込み不可」 | タスク4 |
| `js/shapes/PathJoinRules.js:11` | `JOIN_TOLERANCE_SCREEN_PX`「（Phase 05-04も使い回す）」 | タスク5 |
| `js/shapes/PathJoinRules.js:62` | 「（Phase 09-03a・09-03b。今の曲線・弧はこの関数では偽のまま）」 | タスク5 |
| `js/shapes/PathJoinRules.js:73`・`75`・`76` | `isJoinableLine`「Phase 09-01bで広げた」「Phase 09-03aで足した」「Phase 09-03bで足した」「（Phase 09-03bで弧を足した）」「Phase 05-04が吸い付く対象の判定として使い回す」 | タスク5 |
| `js/shapes/PathJoinRules.js:154` | 「今までと同じ値になる」 | タスク5 |
| `js/shapes/PathJoinRules.js:566` | 「呼び出し側が従来の確定を行う」 | タスク5 |
| `js/shapes/Ellipse.js:108` | `@param t`「将来のモーフィング機能用の予約引数（本Phaseでは未使用）」 | タスク8 |
| `js/shapes/Ellipse.js:160` | `drawOutline`「`draw`は変えない（`io/CodeExporter.js`の`DRAW_SOURCE`と手で揃えているため、本メソッドを別に持つ）」 | タスク8 |
| `js/shapes/Ellipse.js:225` | `#readGeometry`「今の式（`radiusX = …`・`radiusY = …`）のまま、`rotation`は0」（一般の枝を足す前の式を指す経緯の言い方） | タスク8 |
| `js/shapes/Ellipse.js:525` | `appendOutline`「（`draw`は変えない）」（`drawOutline` の4行と同じ経緯の言い方） | タスク8 |
| `js/shapes/Ellipse.js:661` | `toDrawElement`「ほかの値は従来と同じ」 | タスク8 |
| `js/shapes/Path.js:219` | 「命令の並びは従来のまま変わらない」 | タスク8 |
| `js/shapes/Path.js:232` | `#traceSubpath`「区間がすべて直線のパスの命令は`lineTo`（i=1…n-1）→`closePath`のまま」（219 行と同じく、曲線の区間を足す前と変わらないことを言う経緯の言い方） | タスク8 |
| `js/shapes/Path.js:321` | `@param t`「将来のモーフィング機能用の予約引数（未使用）」 | タスク8 |
| `js/shapes/Path.js:616` | `toJSON`「（今までと同じ）」 | タスク8 |
| `js/shapes/Curve.js:68` | `@param t`「将来のモーフィング機能用の予約引数（本Phaseでは未使用）」 | タスク9 |
| `js/shapes/Curve.js:321` | `drawOutline`「`draw`は変えない（`io/CodeExporter.js`の`DRAW_SOURCE`と手で揃えているため、本メソッドを別に持つ）」 | タスク9 |
| `js/shapes/Rect.js:62` | `@param t`「将来のモーフィング機能用の予約引数（本Phaseでは未使用）」 | タスク9 |
| `js/shapes/Rect.js:293` | `drawOutline`「`draw`は変えない（`io/CodeExporter.js`の`DRAW_SOURCE`と手で揃えているため、本メソッドを別に持つ）」 | タスク9 |
| `js/shapes/Line.js:237` | `drawHover`「（暫定デザイン）」（予定に当たる） | タスク9 |
| `js/shapes/Line.js:256` | `drawOutline`「`draw`は変えない（`io/CodeExporter.js`の`DRAW_SOURCE`と手で揃えているため、本メソッドを別に持つ）」 | タスク9 |

*   書き直しの例：「従来の`.json`も読む」→「拡張子`.json`の作業データファイルも読む」。「Phase 05-04も使い回す」→ 今の使い手（呼び出し元の関数・ファイル）を `Grep` で確かめて書くか、消す。「将来のモーフィング機能用の予約引数（本Phaseでは未使用）」→ 今の形（「使わない引数」など。呼び出し側が渡しているかを確かめる）。「Phase 11-06aから本作業までの間に書き出したJS」→ 今の形（`source` のキーを持たないスプライトのJS）。`CodeExporter.js:37` の資料の章への参照 → ソースの中の持ち主（`js/io/SpriteSerializer.js` の `DrawElement` の typedef＝描画要素の表、各図形の `draw`・`toDrawElement`）を指す形に直す。
*   `SpriteSerializer.js:19`・`:20`・`:22` の書き直しの方針（タスク1）：`:19` は括弧書き「（`checkFormat`は版1〜4を受理する）」だけを消す（受理する範囲は `:21` の「版1〜5を受理する」が今の事実。`checkFormat` の中身で確かめる）。`:20`・`:22` は「外した→入れ直した」の経緯をやめ、今のコードで確かめた事実だけを1つの今の形の文にまとめる。例：「`source`（作業データ）と描画要素の`id`の有無では版を変えない（描く処理・`bounds`は`source`を読まず、`checkFormat`も`source`を見ない。描画要素は`id`を持たず、`DrawElementReader`は`id`を読まない。`source`のキーが無いスプライトデータは`FileContentReader`が`elements`から読む）」。書く前に `serialize`・`checkFormat`・各図形の `toDrawElement`・`DrawElementReader.toShapeData`・`FileContentReader.deserializeFromText` の中身で各事実を確かめ、確かめられない事実（過去に書き出したファイルの中身など）は書かない。
*   `DocumentSerializer.js:128` の書き直しの方針（タスク2）：過去形の「読み飛ばされていた」をやめ、今のコードで確かめた事実として現在形で書く。例：「版3以前の作業データの形にフォルダは無く、`type: 'group'`は版3の図形種別ではない。そうした要素を版4でフォルダとして受理しないよう`children: null`を入れる」。`GROUP_TYPE`・`migrateVersion3To4`・`deserialize` の読み込み（フォルダの判定）の中身で確かめてから書く。
*   `Ellipse.js:225`・`Path.js:232` の書き直しの方針（タスク8）：「今の式…のまま」「…のまま」をやめ、今の式・命令の並びをそのまま述べる（例：「縦横に沿った枝：`radiusX = |points[1].x − xc|`・`radiusY = |points[2].y − yc|`、`rotation`は0」「区間がすべて直線のパスの命令は`lineTo`（i=1…n-1）→`closePath`になる」）。
*   `Curve.js:321`・`Ellipse.js:160`・`Line.js:256`・`Rect.js:293`（`drawOutline`）の書き直しの方針（タスク8・タスク9）：「`draw`は変えない」の経緯の言い方をやめ、今の決まりとして書く。例：「`draw`の描画命令は`io/CodeExporter.js`の`DRAW_SOURCE`と手で揃えるため、アウトラインは`draw`と別に本メソッドで描く」。4ファイルとも同じ言い方にそろえる。
*   `Ellipse.js:525`（`appendOutline`）の書き直しの方針（タスク8）：「（`draw`は変えない）」の経緯の言い方をやめ、今のコードで確かめた事実で今の形にする。例：「`draw`の描画命令にはこの`moveTo`が無い（`draw`は`beginPath`の直後に`ctx.ellipse`を呼ぶ）」。`draw`・`appendOutline` の中身で確かめてから書く。
*   直さないもの（経緯に当たらないと判断した一致）：
    *   データの版の説明：`js/io/SpriteSerializer.js:18`・`19`（括弧書きを除く本体）・`21`（各版で加わった描画要素・キーと、その版を上げた理由）、`js/io/DocumentSerializer.js:18`・`127`・`147`・`175`・`178`・`183`（旧版の作業データの扱い・移行の手順）。要件2のとおり今受理する版の説明。
    *   `js/io/CodeExporter.js:109`（「rotation の無い版3以前の要素も描ける」）は `DRAW_SOURCE` の文字列の中（書き出されるコード）なので変えない（要件4）。
    *   今の動きを述べる文：`js/shapes/Path.js:153`・`js/shapes/ShapeGeometry.js:134`（「もともと角」「もともと仮の点」＝その性質として）、`js/shapes/PathSegmentKindRules.js:130`（「まだ直線の区間の点」＝その時点の区間の種類）、`js/io/CanvasStorage.js:153`（「変更した場合`true`」）、「足した点」「描き足し」「消した」「旧版」「いずれか」などの一致。
    *   3つ目の検索の一致のうち、上の表に挙げた行（`SpriteSerializer.js:20`・`22`、`DocumentSerializer.js:128`、`Ellipse.js:225`、`Path.js:219`・`232`、`PathJoinRules.js:62`）を除くもの：「そのまま」「元のまま」「値のまま」「並びのまま」「写した位置のまま」「形の範囲のまま」など（入力・元の値を写す・変えないという今の動き）、`js/shapes/PathJoinRules.js:496`（「重なりの規則は`buildExtendedPath`の1か所のまま」＝規則の持ち主）、`js/shapes/Ellipse.js:229`（「今の約束の位置の弧は`[π, 2π]`のまま」＝正規化しても値が変わらないという今の動き）、「開いていた」（`js/io/CanvasStorage.js:2`・`13`・`185`・`196`。最後に開いていたキャンバスという今の記録の中身）・「つながっていた」（`js/shapes/PathJoinRules.js:291`・`361`。除く前の点との関係）・「ドラッグしていた」（`js/shapes/PathJoinRules.js:743`。操作の対象）。

### 要件4: コメントだけを変える（各タスクの「作業内容」の(b)）
*   差分はコメント（`/** … */`・`/* … */`・`//`）の行と、コメントだけの空行に限る。コード・名前・空白・ファイルの分け方・テストは変えない。
*   **`js/io/CodeExporter.js` の `DRAW_SOURCE`・`HEADER_COMMENT` など、文字列として書き出されるコードの中（`'…'` の行）は変えない**（書き出しの結果を変えるため）。その文字列の外の JSDoc だけを書く。
*   確かめ方（Git Bash。リポジトリのルートで。出力が空なら合格）：
    ```
    git diff -U0 -- js/shapes js/io | grep -E '^[+-]' | grep -v -E '^(\+\+\+|---) ' | sed -E 's/^[+-][[:space:]]*//' | grep -v -E '^(\*|/\*|//)' | grep -v -E '^$'
    ```
    文字列の中の行（`' * …',` のように `'` で始まる行）を変えるとこのコマンドで弾かれる。行末のコメントを書き換えた行（コードの後ろに `//` がある行）も弾かれるので、その行は個別に目で見てコード部分が同じことを確かめ、詳細作業内容に挙げる。このコマンドは空行を一律に通すので、コードの間の空行の増減を検出しない。そのため、`git diff -U0 -- js/shapes js/io | grep -n -E '^[+-][[:space:]]*$'` で空行の `+`・`-` の行を出し、出た行があれば1つずつ `git diff -- 〈ファイル〉` の前後の行で、その空行がコメント（`/** … */`・`/* … */`）の中か、隣接するコメントだけの空行（足した・消したコメントの塊の前後の区切り）であることを確かめる（コードの行どうしの間の空行を足した・消した差分は不合格）。確かめた空行は詳細作業内容に挙げる。あわせて `git diff --name-only` で、変わったファイルがそのタスクの対象ファイルと本RESだけであることを確かめる。
*   `node --test` が全件合格する。

### 要件5: 書いた先の記録（各タスクの「作業内容」の(c)）
*   各タスクの「4. 詳細作業内容」に、扱った表の行ごとに次の形で**1行ずつ**、漏れなく書く（最後の突き合わせタスクがこの形をスクリプトで数える。番号はバッククォートで囲み、直後に ` → ` を置く。ほかの箇所では「`番号` →」の形を使わない）：
    *   `` `12-151` → `js/shapes/PathJoinRules.js` `assembleOpenPath` ``
    *   `` `12-111` → `js/shapes/PathJoinRules.js` 先頭 ``
    *   `` `A2-557` → 書かなかった（理由：`A2-555` と同じ事実。`A2-555` に書いた（`js/io/DocumentSerializer.js` `MIGRATIONS`）） ``
    *   `` `番号` → 書かなかった（理由：すでに書いてあった（`ファイル` `関数`）） `` ／ `` → 書かなかった（理由：`index.html` が担う。5章へ） ``
    *   表の移し先と違う所へ書いたときは `` `番号` → `実際に書いた先`（表の移し先：`…`） ``
*   要件3で直した経緯の行は、別に「経緯：`ファイル` `関数`「直す前の語句」→ 直した／消した」の形で書く。

### 要件6: テストプレイ（発注者が行う）
*   エディタを開き、図形（直線・四角・円・弧・曲線・パス）を描く・選ぶ・動かす、保存して開き直す、スプライトのJSを出力する、出力したJSを開く（インポートする）、がこれまでどおりできる（コメントだけの変更なので、ふるまいは変わらない）。

### 関連フォルダと論理クラス
*   **対象フォルダ**:
    *   `./js/shapes/` - 図形クラス（`Line`・`Rect`・`Curve`・`Ellipse`・`Path`）と、図形の幾何・図形データの検証・線の結合／分割／頂点の追加削除／区間の種類／角／吸い付きの規則（状態を持たない関数）。
    *   `./js/io/` - 作業データ形式・スプライトデータ形式のシリアライズ、スプライトJSのテキスト、ファイルの読み取り、ブラウザ内保存（IndexedDB）。
    *   （コメントだけを変える）
*   **関連する論理クラス**: `Line`・`Rect`・`Curve`・`Ellipse`・`Path`・`DocumentSerializer`・`SpriteSerializer`・`CodeExporter`・`DrawElementReader`・`FileContentReader`・`DocumentFileIO`・`CanvasStorage` ほか、各タスクの対象ファイルの規則の関数。

### 参照する責務
*   各ファイルの責務は、そのファイルの先頭の責務定義（`head -4 〈ファイル〉`）を正とする。責務定義を書き直すときも、今のコードがしている範囲を超える責務を書かない。
*   主な対象の責務（先頭の責務定義から抜粋）：
    *   `Line`・`Rect`・`Curve`・`Ellipse`・`Path`：それぞれの図形のデータ保持・Canvasへの描画処理・当たり判定、図形データとの相互変換、描画要素（スプライトの書き出し用）への変換、変形を当てた新しい図形の生成。共通メソッド契約（20メソッド）を自律実装する（各クラスの JSDoc）。
    *   `ShapeGeometry`：図形クラスが共通に使う幾何の計算・点へのアフィン変換（変形の式の唯一の箇所）と、パスの曲線の区間の形の決め方（制御点）。`ShapeDataValidation`：`fromJSON` が共通に使う図形データの共通項目の検証と既定値の解決。
    *   `PathJoinRules`（線の結合・作成途中の線の点の並び）・`PathSplitRules`（分割と区間の削除）・`PathVertexRules`（輪郭の元への読み替え・頂点の追加と削除）・`PathSegmentKindRules`（区間の直線⇔曲線の切り替え）・`PathCornerRules`（角の状態）・`EndpointSnapRules`（端点への吸い付き）・`VertexSnapRules`（吸い付くだけ）：状態を持たない関数と定数。モデル・履歴・表示倍率を知らない。
    *   `DocumentSerializer`：作業データ形式のシリアライズ・デシリアライズと旧版からのマイグレーション、変換関数つきの図形の並びの読み込み。図形単位の変換は `ShapeFactory`・図形クラスへ委譲。
    *   `SpriteSerializer`：スプライトデータ形式の定義と判別、図形一式からのスプライトデータの組み立て・JSON文字列化、外枠の照会。DOMに依存しない。
    *   `CodeExporter`：スプライトJSのテキストの組み立てと、テキストからのスプライトデータの取り出し。DOMに依存しない。
    *   `DrawElementReader`：描画要素→図形データの変換の規則（その知識はここだけ）。`FileContentReader`：開く・インポートのテキストを中身で判別する読み込みの入口。`DocumentFileIO`：ファイルの読み取り・ダウンロードとファイル名⇔キャンバス名の変換。`CanvasStorage`：IndexedDB の読み書き（IndexedDB のAPIを呼ぶ唯一のモジュール。作業データの中身は解釈しない）。
*   開発資料（`PROJECT_ARCHITECTURE.md`）は冒頭の「記載基準」（1〜17行）と、表の行が指す行だけを読む。`_doc/arch/` も表の行が指す行だけを読む。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし（今回は資料・`_doc/arch/`・行き先の表を変えない。資料の書き直しは後のサブフェイズで行う）。

## 3. タスクリスト
各実装タスクの作業内容は、共通して次の(a)〜(e)を含む（手順の詳細は2章）。
(a) 扱う表の行ごとに、元の資料の該当する行を読み、移し先のコメントと対象の処理（中身と呼び出し元）を読んで、書く事実をコードで確かめてから書く（要件1・2）。(b) 差分がコメントだけであることを2章のコマンドで確かめ、`node --test` が全件合格することを確かめる（要件4）。(c) RESの詳細作業内容に、表の行ごとの書いた先を2章の形で漏れなく書く（要件5）。(d) コード修正完了後、JSDocコメントの記載漏れがないことを確認する（触れた関数・型の JSDoc に `@param`・`@returns` の欠けが無いこと）。(e) タスク完了後、作業レポート（本RESファイル）の詳細作業内容を記載し完成させ、タスクを [x] にする。

*   [x] タスク1: `SpriteSerializer`（スプライトデータの形・判別・組み立て・外枠）（28行）
    *   **対象ファイル** :
        *   `./js/io/SpriteSerializer.js` :（更新・コメントのみ。`SPRITE_FORMAT_VERSION`・`SpriteData`・`DrawElement` の typedef、`SHAPE_RANGE_BY_KIND`・`cubicAxisRange`・`bezierPathRange`・`ellipseRange`、`SpriteSerializer` のクラス・`serialize`・`stringify`・`checkFormat`・`computeShapesBounds`・`#computeBounds` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（28行）：
            *   `12_shapes_a.md`：`12-056`
            *   `12_shapes_c.md`：`12-1134`
            *   `15_io.md`：`15-074`・`15-157`・`15-170`・`15-187`・`15-215`・`15-218`・`15-219`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-815`・`A1-905`
            *   `PROJECT_ARCHITECTURE_2_b.md`：`A2-568`・`A2-577`・`A2-588`・`A2-589`・`A2-591`・`A2-593`・`A2-605`・`A2-612`・`A2-627`・`A2-628`・`A2-635`・`A2-639`・`A2-666`・`A2-669`・`A2-671`
            *   `PROJECT_ARCHITECTURE_3_g.md`：`A3-3046`
            *   `PROJECT_ARCHITECTURE_3_i.md`：`A3-4098`
        *   `A2-589` の単位・基準点・y軸は `js/io/CodeExporter.js` `HEADER_COMMENT`（文字列）にあるが、文字列の外の `SpriteData` の JSDoc には無ければ足してよい（同じ事実をJSDocに2か所書かない）。`A2-593` の `fillColor` は各図形の `toDrawElement` にあるので、`DrawElement` には要素の形としての項目だけを書く。`15-218` の「kindを足すときの複数のファイルに書き足す手順」は `SHAPE_RANGE_BY_KIND` の JSDoc（表の移し先）に書く。
        *   直す経緯（要件3）：`SpriteSerializer.js` の計画時点 19（括弧書き「（`checkFormat`は版1〜4を受理する）」を消す）・20・22（「版4のまま〜外した」「版5のまま〜入れ直した」を、`source`・`id` の有無では版を変えないという今のコードで確かめた事実の文に書き直す）・188・349 行（2章の表と書き直しの方針）。18 行・19 行の本体・21 行（各版で加わった描画要素・キーと版を上げた理由）は直さない。
        *   上の(a)〜(e)を行う。

*   [x] タスク2: `DocumentSerializer`（作業データの形・移行・読み込み）（27行）
    *   **対象ファイル** :
        *   `./js/io/DocumentSerializer.js` :（更新・コメントのみ。`GROUP_TYPE`・`DocumentData` の typedef、`migrateVersion1To2`・`migrateVersion2To3`・`migrateVersion3To4`・`migrateVersion4To5`・`MIGRATIONS`、`DocumentSerializer` のクラス・`serialize`・`deserialize`・`deserializeShapeElements`・`#itemToElement` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（25行＋REQ指定の2行）：
            *   `03_VectorModel.md`：`03-126`
            *   `15_io.md`：`15-009`・`15-039`・`15-053`・`15-078`・`15-080`・`15-083`・`15-084`・`15-093`・`15-104`
            *   `16_test_c.md`：`16-1144`
            *   `47_ItemAttributeRules.md`：`47-036`
            *   `PROJECT_ARCHITECTURE_1_c.md`：`A1-1127`
            *   `PROJECT_ARCHITECTURE_2_b.md`：`A2-503`・`A2-506`・`A2-516`・`A2-519`・`A2-527`・`A2-528`・`A2-532`・`A2-551`・`A2-552`・`A2-560`・`A2-659`・`A2-663`
            *   REQ指定（表では `保留`）：`A2-555`（→ `MIGRATIONS`。2章 要件1(2)の事実を書く。`deserialize` が入力を書き換えず戻り値の上で移行することは `deserialize` の中身と `MIGRATIONS` の各関数で確かめる）・`A2-557`（書かない。`A2-555` に書いたと記録する）
        *   `15-084`・`16-1144` はどちらも `MIGRATIONS` の「版を追加する手順」にテストを足す手順を足す行。同じ事実なら1か所にだけ書き、もう一方は「書かなかった（理由：すでに書いてあった（…））」とする。
        *   直す経緯（要件3）：`DocumentSerializer.js` の計画時点 128 行（`migrateVersion3To4`「…未知の図形種別として読み飛ばされていた」を、今のコードで確かめた事実として現在形に書き直す。2章の表と書き直しの方針）。18・127・147・175・178・183 行の版の説明は直さない。
        *   上の(a)〜(e)を行う。

*   [x] タスク3: `CodeExporter`（スプライトJSのテキスト）（21行）
    *   **対象ファイル** :
        *   `./js/io/CodeExporter.js` :（更新・コメントのみ。`DRAW_SOURCE` の定数の JSDoc（文字列の外）、`CodeExporter` の `toModuleText` の JSDoc。**`HEADER_COMMENT`・`DRAW_SOURCE` の文字列の中は変えない**）
    *   **作業内容** :
        *   扱う表の行（21行）：
            *   `15_io.md`：`15-226`・`15-249`・`15-312`
            *   `PROJECT_ARCHITECTURE_2_b.md`：`A2-569`・`A2-621`・`A2-674`・`A2-675`・`A2-677`・`A2-678`・`A2-683`・`A2-705`・`A2-706`・`A2-707`・`A2-708`・`A2-709`・`A2-710`・`A2-711`・`A2-712`・`A2-713`・`A2-714`・`A2-715`
        *   `A2-683`・`A2-705`〜`A2-715` は `toModuleText` の使い方の例。元の資料の例を読み、出力したJSの使い方（import・`draw(ctx)` の呼び方など）として `toModuleText` の JSDoc に短くまとめる（同じ事実の行は1つの文にまとめ、各番号の行はそれを指す）。例の中身が実コード（`HEADER_COMMENT`・`DRAW_SOURCE` の `export default` の形）と合うかを確かめる。
        *   `15-312`・`A2-621`・`A2-677`・`A2-678` は `DRAW_SOURCE` の定数の JSDoc（文字列の中の `draw` の JSDoc ではない）。
        *   直す経緯（要件3）：`CodeExporter.js` の計画時点 37・38 行（資料の章への参照。2章の表）。描画要素の表の持ち主（`js/io/SpriteSerializer.js` の `DrawElement`）と各図形の `draw`・`toDrawElement` を指す形に直す。109 行（文字列の中）は変えない。
        *   上の(a)〜(e)を行う。

*   [x] タスク4: 読み込みの入口・描画要素の変換・ファイル・保存（`DrawElementReader`・`FileContentReader`・`DocumentFileIO`・`CanvasStorage`）（17行）
    *   **対象ファイル** :
        *   `./js/io/DrawElementReader.js` :（更新・コメントのみ。`toShapeData`・`convertPolyline`・`convertBezierPath`・`convertQuadratic`・`convertEllipse`・`exactCosSin` の JSDoc）
        *   `./js/io/FileContentReader.js` :（更新・コメントのみ。`FileContentReader` の先頭・`deserializeFromText` の JSDoc）
        *   `./js/io/DocumentFileIO.js` :（更新・コメントのみ。`DocumentFileIO` のクラス・`toSpriteModuleFileName` ほかの JSDoc）
        *   `./js/io/CanvasStorage.js` :（更新・コメントのみ。`STORAGE_CONFIG`・`CanvasRecord`・`CanvasStorage` のクラスの JSDoc）
    *   **作業内容** :
        *   扱う表の行（17行）：
            *   `01_index_html_a.md`：`01-176`
            *   `15_io.md`：`15-127`・`15-278`・`15-280`・`15-291`・`15-293`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-810`・`A1-812`
            *   `PROJECT_ARCHITECTURE_2_b.md`：`A2-650`・`A2-652`・`A2-653`・`A2-655`・`A2-661`
            *   `PROJECT_ARCHITECTURE_2_c.md`：`A2-1007`・`A2-1014`・`A2-1018`・`A2-1019`
        *   `01-176` は主が `index.html`（2章 要件1 手順6）。`.json` を作業データファイルとして読むことは `DocumentFileIO` のクラスの JSDoc にすでに書いてあるので書き足さない。詳細作業内容には `01-176` を「→ 書かなかった（理由：`.json` を読むことはすでに書いてあった〈`js/io/DocumentFileIO.js` `DocumentFileIO`〉。`accept` から外さない理由は `index.html` が担う。懸念事項（申し送り）へ）」の形で記録し（番号はバッククォートで囲み、直後に ` → ` を置く2章 要件5の形で書く）、5章へ申し送る。下の経緯の書き直し（60・123 行の「従来の」）は要件3としてそのまま行い、`01-176` の書いた先にはしない。
        *   直す経緯（要件3）：`DocumentFileIO.js` の計画時点 60・123 行、`FileContentReader.js` の計画時点 27・30 行（2章の表）。
        *   上の(a)〜(e)を行う。

*   [x] タスク5: `PathJoinRules`（線の結合と作成途中の線の点の並び）（25行）
    *   **対象ファイル** :
        *   `./js/shapes/PathJoinRules.js` :（更新・コメントのみ。先頭、`JOIN_TOLERANCE_SCREEN_PX`、`isJoinableLine` ほか結合の条件、`arcChainSourceOf`・`assembleOpenPath`・`buildJoinedPath`・`buildJoinedPathAt`・`buildClosedPath`・`canCloseByMergingEnds`・`planDrawnLineJoin`・`planEndpointDragJoin`・`buildLineOrPath`・`drawnSegmentKind`・`buildDrawnDraft`・`buildFinishedDrawnLine`・`isOnLastDrawnPoint` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（25行）：
            *   `12_shapes_a.md`：`12-111`・`12-127`・`12-130`・`12-151`・`12-171`・`12-191`・`12-193`・`12-194`・`12-197`・`12-201`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-864`・`A1-865`・`A1-874`
            *   `PROJECT_ARCHITECTURE_2_a.md`：`A2-071`・`A2-163`
            *   `PROJECT_ARCHITECTURE_3_c.md`：`A3-1171`・`A3-1174`・`A3-1187`・`A3-1188`・`A3-1227`
            *   `PROJECT_ARCHITECTURE_3_d.md`：`A3-1524`
            *   `PROJECT_ARCHITECTURE_3_g.md`：`A3-3202`・`A3-3230`・`A3-3279`・`A3-3296`
        *   先頭の責務定義はすでに3行あるので、`12-111`・`12-127`・`12-130`（`移す:先頭`）で収まらない中身は主な関数（`isJoinableLine` など、その事実を担う関数）の JSDoc に書き、表の移し先と実際に書いた先を両方記録する。
        *   `12-194` は `planDrawnLineJoin`（`startSnap`・`endSnap` の `undefined`）と `planEndpointDragJoin`（`snap` の `undefined`）の2か所。どちらにも固有の引数の扱いなので、それぞれの `@param` に書く（1行の記録に2つの先を並べる）。
        *   直す経緯（要件3）：`PathJoinRules.js` の計画時点 11・62・73・75・76・154・566 行（2章の表）。Phaseの番号は、今の使い手を `Grep` で確かめて「〜も使う」の形にするか消す。
        *   上の(a)〜(e)を行う。

*   [x] タスク6: `PathSplitRules`・`PathCornerRules`（分割と区間の削除・角の状態）（22行）
    *   **対象ファイル** :
        *   `./js/shapes/PathSplitRules.js` :（更新・コメントのみ。先頭、`collectEntries`・`buildPieces`・`pieceToPath`・`planSplitAtVertices`・`planSegmentDeletion` の JSDoc）
        *   `./js/shapes/PathCornerRules.js` :（更新・コメントのみ。先頭、`CornerState`・`resolveCornerState` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（22行）：
            *   `12_shapes_a.md`：`12-299`・`12-304`
            *   `12_shapes_b.md`：`12-572`・`12-573`・`12-575`・`12-577`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-935`・`A1-937`
            *   `PROJECT_ARCHITECTURE_2_a.md`：`A2-146`
            *   `PROJECT_ARCHITECTURE_3_c.md`：`A3-1209`
            *   `PROJECT_ARCHITECTURE_3_h.md`：`A3-3507`
            *   `PROJECT_ARCHITECTURE_3_l.md`：`A3-5521`・`A3-5522`・`A3-5523`・`A3-5524`・`A3-5530`・`A3-5531`・`A3-5535`・`A3-5542`・`A3-5554`・`A3-5556`・`A3-5562`
        *   `A3-5524`（矩形を閉じた4点と読むことは `PathVertexRules.outlineSourceOf` にある）・`A3-5530`（フォルダが残ることは `js/edit/PathSplitEditor.js` にある）は、`PathSplitRules` に固有の結果の例だけを書く。`A3-1209` の「専用のボタン・キーが無い」は `PathSplitRules` が担う事実かを確かめ、担うのが `js/shapes/` の外なら5章へ。
        *   直す経緯（要件3）：無し。
        *   上の(a)〜(e)を行う。

*   [x] タスク7: `PathVertexRules`・`PathSegmentKindRules`（頂点の追加と削除・区間の種類の切り替え）（22行）
    *   **対象ファイル** :
        *   `./js/shapes/PathVertexRules.js` :（更新・コメントのみ。先頭、`outlineSourceOf`・`findNearestSegmentLocation`・`planVertexInsertion`・`planVertexRemoval`・`buildRemovedPath` の JSDoc）
        *   `./js/shapes/PathSegmentKindRules.js` :（更新・コメントのみ。先頭、`planSegmentKindSwitch`・`buildCurvedPath`・`changedSegmentIndexes` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（22行）：
            *   `12_shapes_a.md`：`12-336`・`12-339`・`12-340`
            *   `12_shapes_b.md`：`12-526`・`12-528`・`12-529`・`12-533`・`12-539`・`12-541`・`12-543`・`12-545`
            *   `12_shapes_c.md`：`12-1106`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-860`・`A1-877`
            *   `PROJECT_ARCHITECTURE_2_a.md`：`A2-136`・`A2-138`・`A2-192`
            *   `PROJECT_ARCHITECTURE_3_h.md`：`A3-3577`・`A3-3582`・`A3-3584`・`A3-3585`
            *   `PROJECT_ARCHITECTURE_3_k.md`：`A3-5166`
        *   `PathVertexRules` の先頭はすでに長い2行の本文なので、`12-539`・`12-541`（`移す:先頭`）で3行に収まらない中身は担う関数の JSDoc に書き、表の移し先と実際に書いた先を両方記録する。`A3-3584` の式（`Q0 = 2A − M`・`Q3 = B`）は `buildCurvedPath` の中身で確かめてから書く。
        *   直す経緯（要件3）：無し。
        *   上の(a)〜(e)を行う。

*   [x] タスク8: `Path`・`Ellipse`（図形クラス）（20行）
    *   **対象ファイル** :
        *   `./js/shapes/Path.js` :（更新・コメントのみ。`SMOOTH_SEGMENT_SAMPLE_COUNT`、`Path` のクラス（`corners`・`fillColor` を含む）・`draw`・`#tracePath`・`#traceSubpath`・`toJSON`・`toDrawElement` の JSDoc）
        *   `./js/shapes/Ellipse.js` :（更新・コメントのみ。`Ellipse` のクラス（`startAngle` の説明を含む）・コンストラクタ・`draw`・`drawOutline`・`#readGeometry`・`hitTest`・`#distanceToOutline`・`setVertex`・`appendOutline`・`isInsideOutline`・`toDrawElement`・`createTransformed` の JSDoc）
    *   **作業内容** :
        *   扱う表の行（20行）：
            *   `12_shapes_a.md`：`12-052`・`12-346`
            *   `12_shapes_b.md`：`12-645`・`12-676`
            *   `12_shapes_c.md`：`12-1029`・`12-1034`・`12-1038`・`12-1104`
            *   `15_io.md`：`15-313`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-872`・`A1-932`
            *   `PROJECT_ARCHITECTURE_2_a.md`：`A2-043`・`A2-158`・`A2-174`・`A2-181`
            *   `PROJECT_ARCHITECTURE_3_f.md`：`A3-2526`
            *   `PROJECT_ARCHITECTURE_3_h.md`：`A3-3540`・`A3-3541`
            *   `PROJECT_ARCHITECTURE_3_i.md`：`A3-4110`・`A3-4225`
        *   `A3-2526` は `js/core/InputTracker.js` `handleClick` の分を前のサブフェイズで書いた（2章 要件1 手順6）。`Ellipse` のコンストラクタの JSDoc に足りない分だけを書くか、すでにあれば「すでに書いてあった」とする。`12-1104` と `A2-174` はどちらも `Path` の `corners` の行。同じ事実なら1か所にだけ書く。
        *   直す経緯（要件3）：`Ellipse.js` の計画時点 108・160（`drawOutline`「`draw`は変えない（…）」）・225（`#readGeometry`「今の式（…）のまま」）・525（`appendOutline`「（`draw`は変えない）」。`draw`の描画命令にはこの`moveTo`が無いなど、`draw` の中身で確かめた事実で今の形にする）・661 行、`Path.js` の計画時点 219・232（`#traceSubpath`「…→`closePath`のまま」）・321・616 行（2章の表と書き直しの方針）。`Ellipse.js:160` はタスク9の `Curve.js`・`Line.js`・`Rect.js` の同じ文と同じ言い方にそろえる。
        *   上の(a)〜(e)を行う。

*   [x] タスク9: 小さな図形クラスと幾何・検証・吸い付き（`Curve`・`Line`・`Rect`・`ShapeGeometry`・`ShapeDataValidation`・`EndpointSnapRules`・`VertexSnapRules`）（28行）
    *   **対象ファイル** :
        *   `./js/shapes/Curve.js` :（更新・コメントのみ。`Curve` のクラス・`draw`・`drawOutline`・`isInsideOutline` の JSDoc）
        *   `./js/shapes/Line.js` :（更新・コメントのみ。`hitTestHandle`・`getHandlePosition`・`drawHover`・`drawOutline` の JSDoc）
        *   `./js/shapes/Rect.js` :（更新・コメントのみ。`Rect` のクラス（共通メソッド契約の段落）・`draw`・`drawOutline`・`hitTestFill`・`fromJSON` の JSDoc）
        *   `./js/shapes/ShapeGeometry.js` :（更新・コメントのみ。先頭、`computeSmoothSegmentControls`・`isPointInPolygonEvenOdd`・`cubicBezierPoint` の JSDoc）
        *   `./js/shapes/ShapeDataValidation.js` :（更新・コメントのみ。`validateShapeData` の JSDoc）
        *   `./js/shapes/EndpointSnapRules.js` :（更新・コメントのみ。先頭、`SNAP_TOLERANCE_SCREEN_PX`・`resolveEndpointHandle` の JSDoc）
        *   `./js/shapes/VertexSnapRules.js` :（更新・コメントのみ。先頭、`snapVerticesOf`・`findVertexSnapTarget` の JSDoc）
        *   `./js/shapes/Ellipse.js`・`./js/shapes/Path.js` :（`12-599`・`12-644` で、そのクラスに固有の事実が `hitTestFill`・`isInsideOutline` の JSDoc に欠けているときだけ更新・コメントのみ。欠けていなければ触れない）
    *   **作業内容** :
        *   扱う表の行（28行）：
            *   `12_shapes_a.md`：`12-016`・`12-027`・`12-050`・`12-238`・`12-242`・`12-248`・`12-267`・`12-270`
            *   `12_shapes_b.md`：`12-599`・`12-612`・`12-644`・`12-664`・`12-668`・`12-693`・`12-697`
            *   `12_shapes_c.md`：`12-1016`
            *   `69_CompoundPathRules.md`：`69-037`
            *   `PROJECT_ARCHITECTURE_1_b.md`：`A1-863`
            *   `PROJECT_ARCHITECTURE_1_c.md`：`A1-1259`
            *   `PROJECT_ARCHITECTURE_2_a.md`：`A2-009`・`A2-012`・`A2-044`・`A2-118`・`A2-193`
            *   `PROJECT_ARCHITECTURE_3_d.md`：`A3-1562`・`A3-1570`・`A3-1575`・`A3-1599`
        *   `12-050`・`12-599`・`12-644`・`69-037` は2つ以上の先が挙がる行（2章 要件1 手順6）。`12-645`（`Ellipse.isInsideOutline`）はタスク8で扱ったので、`12-644` の `Ellipse` の分はタスク8で書いた文と重ねない。`A2-009`・`A2-012` の共通メソッド契約は `Rect` のクラスの JSDoc（各クラスが同じ段落を持つ）の段落にだけ書き、ほかの4クラスへ写さない（写さないことを5章に挙げる）。`A3-1562` の `hitTolerance`（`js/core/InputTracker.js`）・表示の大きさの定数との別定義は、`SNAP_TOLERANCE_SCREEN_PX` の側に書く。
        *   直す経緯（要件3）：`Curve.js` の計画時点 68・321 行、`Rect.js` の計画時点 62・293 行、`Line.js` の計画時点 237・256 行（2章の表と書き直しの方針）。321・293・256 行は `drawOutline` の「`draw`は変えない（…）」で、タスク8で `Ellipse.js:160` に書いた言い方にそろえる。
        *   上の(a)〜(e)を行う。

*   [x] タスク10: 突き合わせ（固定タスク）
    *   **対象ファイル** :
        *   `./_log/res/261201_2254_RES_Phase14-02b_Shapes_IO_Comments.md` :（更新・結果の数を書く）
    *   **作業内容** :
        *   【前提】の抽出のコマンドをもう一度実行し、208行の番号と REQ 指定の2行（`A2-555`・`A2-557`）の計210の番号が、本RESの「4. 詳細作業内容」に「`` `番号` → ``」の形でそれぞれちょうど1回ずつ出ていることを、スクリプト（node。スクラッチの場所に置き、リポジトリには置かない）で機械的に確かめる（番号は前後を区切って照合し、`12-1134` と `12-113` のような部分一致で数えない）。不足・重複があれば番号を挙げ、該当タスクの欄を直す（コードは直さない）。
        *   計画のコミット（`git log --diff-filter=A --format=%h -- _log/res/261201_2254_RES_Phase14-02b_Shapes_IO_Comments.md`）を基準に、`git diff 〈計画のコミット〉 -- js/shapes js/io` がコメントだけであること（2章 要件4のコマンドの `git diff -U0 -- js/shapes js/io` を `git diff -U0 〈計画のコミット〉 -- js/shapes js/io` に替えて実行し、出力が空。空行の `+`・`-` の行の確かめも同じく基準のコミットに替えて行い、出た空行がコメントの中か隣接するコメントだけの空行であることを確かめる）と、`git diff --name-only 〈計画のコミット〉` に `js/shapes/`・`js/io/` のファイルと本RES以外が無いことを確かめる。
        *   `node --test` が全件合格することを確かめる。
        *   結果の数（対象の番号の数・1回ずつ出た数・不足と重複の数・変わった `js/shapes/`・`js/io/` のファイルの数・コメント以外の差分の行の数・`node --test` の合格数）を詳細作業内容に書く。
        *   開発資料（`PROJECT_ARCHITECTURE.md`）への反映は**行わない**（資料の書き直しは後のサブフェイズで行うため。今回は資料を変えない）。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。表の行ごとの書いた先は2章 要件5の形で書く。

### タスク1: `SpriteSerializer`（スプライトデータの形・判別・組み立て・外枠）
*   **作業内容** :
    *   `js/io/SpriteSerializer.js` のコメントだけを変更（コード・文字列・テストは不変）。
    *   `12-056` → `js/io/SpriteSerializer.js` `cubicAxisRange`
    *   `12-1134` → `js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION`
    *   `15-074` → `js/io/SpriteSerializer.js` `bezierPathRange`
    *   `15-157` → `js/io/SpriteSerializer.js` `SpriteSerializer.serialize`
    *   `15-170` → `js/io/SpriteSerializer.js` `SpriteSerializer`
    *   `15-187` → `js/io/SpriteSerializer.js` `ellipseRange`
    *   `15-215` → `js/io/SpriteSerializer.js` `SpriteSerializer.computeShapesBounds`
    *   `15-218` → `js/io/SpriteSerializer.js` `SHAPE_RANGE_BY_KIND`
    *   `15-219` → `js/io/SpriteSerializer.js` `SHAPE_RANGE_BY_KIND`
    *   `A1-815` → `js/io/SpriteSerializer.js` `stringify`
    *   `A1-905` → `js/io/SpriteSerializer.js` `serialize`
    *   `A2-568` → `js/io/SpriteSerializer.js` `SpriteData`
    *   `A2-577` → `js/io/SpriteSerializer.js` `SpriteData`
    *   `A2-588` → `js/io/SpriteSerializer.js` `SpriteData`
    *   `A2-589` → `js/io/SpriteSerializer.js` `SpriteData`
    *   `A2-591` → `js/io/SpriteSerializer.js` `DrawElement`
    *   `A2-593` → `js/io/SpriteSerializer.js` `DrawElement`（`fillColor`の項に「`source`には元の値が残る」を足した。塗れない形でnullになる点は各図形の`toDrawElement`とtypedefにすでにあった）
    *   `A2-605` → `js/io/SpriteSerializer.js` `DrawElement`
    *   `A2-612` → `js/io/SpriteSerializer.js` `DrawElement`
    *   `A2-627` → `js/io/SpriteSerializer.js` `SpriteData`
    *   `A2-628` → `js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION`
    *   `A2-635` → `js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION`
    *   `A2-639` → `js/io/SpriteSerializer.js` `SpriteSerializer.checkFormat`
    *   `A2-666` → `js/io/SpriteSerializer.js` `SpriteData`
    *   `A2-669` → `js/io/SpriteSerializer.js` `ellipseRange`
    *   `A2-671` → `js/io/SpriteSerializer.js` `SpriteSerializer.#computeBounds`
    *   `A3-3046` → `js/io/SpriteSerializer.js` `serialize`（`A1-905` と同じ一文）
    *   `A3-4098` → `js/io/SpriteSerializer.js` `ellipseRange`
    *   経緯：`js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION`「（`checkFormat`は版1〜4を受理する）」→ 消した
    *   経緯：`js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION`「版4のまま、`source`と描画要素の`id`を外した…」「版5のまま、`source`を入れ直した…」→ 1つの今の形の文「`source`と描画要素の`id`の有無では版を変えない（…）」に直した
    *   経緯：`js/io/SpriteSerializer.js` `ellipseRange`「（値も従来と同じ）」→ 「（弧の両端と軸上の端の点の最小・最大）」
    *   経緯：`js/io/SpriteSerializer.js` `serialize`「そのほかの図形は今までどおり図形ごとの`toDrawElement()`」→ 「今までどおり」を消した
    *   確認：コード差分なし（確認コマンドの出力は空）。空行の `+`・`-` は無し。`git diff --name-only` は `js/io/SpriteSerializer.js` のみ（RES更新前）。`node --test` 4457件全件合格。触れた関数・型の `@param`・`@returns` に欠けなし。
    *   確認した事実：`checkFormat` は `source` を見ない・`serialize` は `elements` から `bounds` を作る・`DrawElementReader` は `id` を読まない・`FileContentReader` は `source` のキーが無いと `elements` から読む・`CodeExporter` が `stringify` を埋め込みに使う・`toShapeData` は未知の `kind` で例外（`deserializeShapeElements` が図形単位で読み飛ばす）。

### タスク2: `DocumentSerializer`（作業データの形・移行・読み込み）
*   **作業内容** :
    *   `js/io/DocumentSerializer.js` のコメントだけを変更（コード・文字列・テストは不変）。
    *   `03-126` → `js/io/DocumentSerializer.js` `GROUP_TYPE`
    *   `15-009` → `js/io/DocumentSerializer.js` `DocumentSerializer`（クラスのJSDoc）
    *   `15-039` → `js/io/DocumentSerializer.js` `migrateVersion3To4`
    *   `15-053` → `js/io/DocumentSerializer.js` `DocumentSerializer.serialize`
    *   `15-078` → `js/io/DocumentSerializer.js` `DocumentSerializer.deserialize`
    *   `15-080` → `js/io/DocumentSerializer.js` `MIGRATIONS`
    *   `15-083` → `js/io/DocumentSerializer.js` `MIGRATIONS`
    *   `15-084` → `js/io/DocumentSerializer.js` `MIGRATIONS`（「版を追加する手順」の4.にテストを足す手順を足した）
    *   `15-093` → `js/io/DocumentSerializer.js` `DocumentSerializer.deserializeShapeElements`
    *   `15-104` → `js/io/DocumentSerializer.js` `migrateVersion4To5`
    *   `16-1144` → 書かなかった（理由：`15-084` と同じ事実。すでに書いてあった（`js/io/DocumentSerializer.js` `MIGRATIONS`））
    *   `47-036` → `js/io/DocumentSerializer.js` `DocumentSerializer.deserialize`
    *   `A1-1127` → `js/io/DocumentSerializer.js` `DocumentSerializer.deserializeShapeElements`
    *   `A2-503` → `js/io/DocumentSerializer.js` `DocumentData`（`03-126` の `GROUP_TYPE` にも同じ趣旨の1文。表の移し先どおり2か所）
    *   `A2-506` → `js/io/DocumentSerializer.js` `DocumentSerializer.#itemToElement`
    *   `A2-516` → `js/io/DocumentSerializer.js` `DocumentSerializer`（クラスのJSDoc）
    *   `A2-519` → `js/io/DocumentSerializer.js` `DocumentSerializer.#itemToElement`
    *   `A2-527` → `js/io/DocumentSerializer.js` `migrateVersion2To3`
    *   `A2-528` → `js/io/DocumentSerializer.js` `migrateVersion2To3`
    *   `A2-532` → `js/io/DocumentSerializer.js` `migrateVersion3To4`（`15-039` と同じ文）
    *   `A2-551` → `js/io/DocumentSerializer.js` `migrateVersion1To2`
    *   `A2-552` → `js/io/DocumentSerializer.js` `migrateVersion1To2`
    *   `A2-560` → `js/io/DocumentSerializer.js` `DocumentSerializer`（クラスのJSDoc）
    *   `A2-659` → `js/io/DocumentSerializer.js` `DocumentSerializer.deserializeShapeElements`（`15-093` と同じ文）
    *   `A2-663` → `js/io/DocumentSerializer.js` `DocumentSerializer.deserializeShapeElements`
    *   `A2-555` → `js/io/DocumentSerializer.js` `MIGRATIONS`
    *   `A2-557` → 書かなかった（理由：`A2-555` と同じ事実。`A2-555` に書いた（`js/io/DocumentSerializer.js` `MIGRATIONS`））
    *   経緯：`js/io/DocumentSerializer.js` `migrateVersion3To4`「版3以前の`type: 'group'`の要素は未知の図形種別として読み飛ばされていた」→ 「版3以前の作業データにフォルダは無く、`type: 'group'`は版3の図形種別ではない。…`children: null`を入れる（`deserialize`は…1件の読み飛ばしにする）」と現在形に直した（`GROUP_TYPE`・`migrateVersion3To4`・`#readElement` の中身で確かめた）
    *   確認：コード差分なし（確認コマンドの出力は空）。空行の `+`・`-` は無し。`git diff --name-only` は `js/io/DocumentSerializer.js` のみ（RES更新前）。`node --test` 4457件全件合格。触れた関数・型の `@param`・`@returns` に欠けなし（新しい関数・引数は無い）。
    *   確認した事実：`serialize` は `item.shape.toJSON()` を呼ぶので `toJSON` の無い要素で例外になる・`deserialize` は最初の移行に入力そのものを渡し、現行版は移行を通らず `documentData` をそのまま読む・`#readElement` の図形単位の捕捉は RangeError 以外の Error を吸収する・`serialize` の出力は `format`・`version`・`shapes` のみ・`deserializeShapeElements` の複合パスのフォルダは `children` が図形データの配列なので平ら・組み立てた図形の `id` は `ShapeFactory.fromJSON` 直後で `undefined`（`VectorModel` が採番）・`SnapshotAdapter` は履歴の凍結スナップショット（現行版）を `deserialize` に渡す・`Ellipse` は `points[3]`・`[4]` を形に使わない。

### タスク3: `CodeExporter`（スプライトJSのテキスト）
*   **作業内容** :
    *   `js/io/CodeExporter.js`（コメントのみ。`HEADER_COMMENT`・`DRAW_SOURCE`の文字列の中は無変更）
    *   `15-226` → `CodeExporter.toModuleText` のJSDoc（宣言の行の形を変えるときは`extractSpriteDataText`とテストも直す）
    *   `15-249` → `toModuleText` のJSDoc（利用者の入力はJSONの文字列としてのみ入る）
    *   `15-312` → `DRAW_SOURCE` のJSDoc（`toDrawElement`・`draw`・埋め込む描画処理のどれかを変えたら残りとテストを揃える）
    *   `A2-569` → `toModuleText` のJSDoc（利用側の使い方）
    *   `A2-621` → `DRAW_SOURCE` のJSDoc（塗りの分を明示設定に足さない・線の設定を明示する理由・明示しないもの）
    *   `A2-677` → `DRAW_SOURCE` のJSDoc（`A2-621` と同じ段落）
    *   `A2-678` → `DRAW_SOURCE` のJSDoc（`A2-621` と同じ段落）
    *   `A2-674` → `toModuleText` のJSDoc（既定のexportのみの理由・`this`を使わない・JSONを式として埋め込む）
    *   `A2-675` → `toModuleText` のJSDoc（`A2-674` と同じ段落）
    *   `A2-683` → `toModuleText` のJSDoc に使い方の例（`_hero.js`）を1つのコードブロックとして書いた。例は実コードの`export default { ...spriteData, draw }`の形と合う。
    *   `A2-705` → `toModuleText` のJSDoc（`A2-683` の使い方の例）
    *   `A2-706` → `toModuleText` のJSDoc（`A2-683` の使い方の例）
    *   `A2-707` → `toModuleText` のJSDoc（`A2-683` の使い方の例）
    *   `A2-708` → `toModuleText` のJSDoc（`A2-683` の使い方の例）
    *   `A2-709` → `toModuleText` のJSDoc（`A2-683` の使い方の例）
    *   `A2-710` → `toModuleText` のJSDoc（`A2-683` の使い方の例）
    *   `A2-711` → `toModuleText` のJSDoc（`A2-683` の使い方の例）
    *   `A2-712` → `toModuleText` のJSDoc（`A2-683` の使い方の例）
    *   `A2-713` → `toModuleText` のJSDoc（`A2-683` の使い方の例）
    *   `A2-714` → `toModuleText` のJSDoc（`A2-683` の使い方の例）
    *   `A2-715` → `toModuleText` のJSDoc（`A2-683` の使い方の例）
    *   経緯（要件3）：`DRAW_SOURCE`の37・38行の資料の章への参照を、描画要素の表の持ち主（`SpriteSerializer.js`の`DrawElement`）と各図形の`draw`・`toDrawElement`を指す形に直した。109行（文字列の中）は無変更。
    *   `HEADER_COMMENT`との重複：単位・基準点は`HEADER_COMMENT`（出力される文字列）にあるが、`toModuleText`のJSDocには書かなかった（重複させない）。
    *   確認：差分はコメントのみ（`git diff --numstat` は `js/io/CodeExporter.js` のみ。文字列の行に変更なし）。`node --test` 4457件全件合格。

### タスク4: 読み込みの入口・描画要素の変換・ファイル・保存（`DrawElementReader`・`FileContentReader`・`DocumentFileIO`・`CanvasStorage`）
*   **作業内容** :
    *   `js/io/DrawElementReader.js`・`FileContentReader.js`・`DocumentFileIO.js`・`CanvasStorage.js`（コメントのみ）
    *   `01-176` → 書かなかった（理由：`.json` を読むことはすでに書いてあった〈`js/io/DocumentFileIO.js` `DocumentFileIO`〉。`accept` から外さない理由は `index.html` が担う。懸念事項（申し送り）へ）
    *   `15-127` → `js/io/CanvasStorage.js` `STORAGE_CONFIG`（`onversionchange` が `js/` に無いことを Grep で確かめた）
    *   `15-278` → `js/io/DrawElementReader.js` `convertEllipse`
    *   `15-280` → `js/io/DrawElementReader.js` `exactCosSin`
    *   `15-291` → `js/io/FileContentReader.js` `FileContentReader.deserializeFromText`
    *   `15-293` → `js/io/FileContentReader.js` `FileContentReader.deserializeFromText`
    *   `A1-810` → `js/io/FileContentReader.js` `FileContentReader.deserializeFromText`
    *   `A1-812` → `js/io/DrawElementReader.js` `DrawElementReader.toShapeData`
    *   `A2-650` → `js/io/DrawElementReader.js` `convertPolyline`
    *   `A2-652` → `js/io/DrawElementReader.js` `convertBezierPath`
    *   `A2-653` → `js/io/DrawElementReader.js` `convertQuadratic`（`Curve.fromJSON` が `validateShapeData` の点の数 3 で断ることを確かめた）
    *   `A2-655` → `js/io/DrawElementReader.js` `convertEllipse`（`15-278` と同じ JSDoc にまとめた）
    *   `A2-661` → `js/io/DrawElementReader.js` `convertBezierPath`（`A2-652` と同じ JSDoc）
    *   `A2-1007` → `js/io/DocumentFileIO.js` `DocumentFileIO.toSpriteModuleFileName`
    *   `A2-1014` → `js/io/CanvasStorage.js` `CanvasRecord`
    *   `A2-1018` → `js/io/CanvasStorage.js` `CanvasStorage`（クラスのJSDoc）
    *   `A2-1019` → `js/io/CanvasStorage.js` `CanvasStorage`（クラスのJSDoc）
    *   経緯：`js/io/DocumentFileIO.js` `DocumentFileIO`「従来の`.json`も読む」→「拡張子`.json`の作業データファイルも読む」に直した
    *   経緯：`js/io/DocumentFileIO.js` `toCanvasName`「従来の`.json`の作業データファイルも、スプライトのJSも開ける」→「拡張子`.json`の…」に直した
    *   経緯：`js/io/FileContentReader.js` クラスのJSDocの表「Phase 11-06aから本作業までの間に書き出したJS・ほかが作ったJS」→「`source`のキーを持たないスプライトのJS：ほかが作ったJS」に直した
    *   経緯：`js/io/FileContentReader.js` 規則「今までどおり読み込み不可」→「読み込み不可」に直した
    *   確認：コード差分なし（確認コマンドの出力は空）。空行の `+`・`-` は無し（足した空行は ` *` のコメントの行のみ）。`git diff --name-only` は対象4ファイルのみ（RES更新前）。`node --test` 4457件全件合格。新しい関数・引数は無く `@param`・`@returns` の欠けなし。
    *   確かめた事実：`convertQuadratic` は点の数を見ない・`toShapeData` は半周でない弧・1周でない円を `convertEllipse` で例外にする・`extractSpriteDataText` は形から外れたJSを `null` にし得る。

### タスク5: `PathJoinRules`（線の結合と作成途中の線の点の並び）
*   **作業内容** :
    *   `js/shapes/PathJoinRules.js`（コメントのみ）
    *   `12-111` → `js/shapes/PathJoinRules.js` 先頭
    *   `12-127` → `js/shapes/PathJoinRules.js` 先頭
    *   `12-130` → `js/shapes/PathJoinRules.js` 先頭
    *   `12-151` → `js/shapes/PathJoinRules.js` `assembleOpenPath`
    *   `12-171` → `js/shapes/PathJoinRules.js` `planDrawnLineJoin`
    *   `12-191` → `js/shapes/PathJoinRules.js` `JOIN_TOLERANCE_SCREEN_PX`
    *   `12-193` → `js/shapes/PathJoinRules.js` `assembleOpenPath`
    *   `12-194` → `js/shapes/PathJoinRules.js` `planDrawnLineJoin`（`startSnap`・`endSnap` の `@param`）・`planEndpointDragJoin`（`snap` の `@param`）
    *   `12-197` → `js/shapes/PathJoinRules.js` `buildLineOrPath`
    *   `12-201` → `js/shapes/PathJoinRules.js` `drawnSegmentKind`
    *   `A1-864` → `js/shapes/PathJoinRules.js` `buildJoinedPath`
    *   `A1-865` → `js/shapes/PathJoinRules.js` `canCloseByMergingEnds`
    *   `A1-874` → `js/shapes/PathJoinRules.js` `arcChainSourceOf`
    *   `A2-071` → `js/shapes/PathJoinRules.js` `buildFinishedDrawnLine`
    *   `A2-163` → 書かなかった（理由：`12-151` と同じ事実。`12-151` に書いた（`js/shapes/PathJoinRules.js` `assembleOpenPath`）。`buildJoinedPathAt` は `assembleOpenPath` を呼ぶだけで、`buildJoinedPath` に書いた分と重ねない）
    *   `A3-1171` → `js/shapes/PathJoinRules.js` `buildJoinedPath`
    *   `A3-1174` → `js/shapes/PathJoinRules.js` `assembleOpenPath`
    *   `A3-1187` → `js/shapes/PathJoinRules.js` `buildClosedPath`
    *   `A3-1188` → `js/shapes/PathJoinRules.js` `planDrawnLineJoin`
    *   `A3-1227` → `js/shapes/PathJoinRules.js` `buildJoinedPath`（表の移し先。実際に書いたのは `planDrawnLineJoin`。描いて終えた線の結合は `planDrawnLineJoin` → `planJoinWithPoints` → `assembleOpenPath` で、`buildJoinedPath` を通らないため。`buildJoinedPath` には「まとめた端点の側の引っ張る点の扱いは `assembleOpenPath`」とだけ書いた）
    *   `A3-1524` → `js/shapes/PathJoinRules.js` `planEndpointDragJoin`
    *   `A3-3202` → `js/shapes/PathJoinRules.js` `buildFinishedDrawnLine`
    *   `A3-3230` → `js/shapes/PathJoinRules.js` `buildLineOrPath`（`12-197` と同じ JSDoc）
    *   `A3-3279` → `js/shapes/PathJoinRules.js` `buildDrawnDraft`
    *   `A3-3296` → `js/shapes/PathJoinRules.js` `isOnLastDrawnPoint`
    *   経緯：`js/shapes/PathJoinRules.js` `JOIN_TOLERANCE_SCREEN_PX`「（Phase 05-04も使い回す）」→「（`PathJoiner`・`EndpointSnapper`が使う）」に直した（`Grep` で使い手を確かめた）
    *   経緯：`js/shapes/PathJoinRules.js` `isDrawnLineShape`「（Phase 09-03a・09-03b。今の曲線・弧はこの関数では偽のまま）」→「（今の曲線・弧はこの関数では偽のまま）」に直した
    *   経緯：`js/shapes/PathJoinRules.js` `isJoinableLine`「Phase 09-01bで広げた」「Phase 09-03aで足した」「Phase 09-03bで足した」「（Phase 09-03bで弧を足した）」→ 消した。「Phase 05-04が吸い付く対象の判定として使い回す」→「端点への吸い付きの対象の判定（`EndpointSnapRules`）もこの関数を使う」に直した（`EndpointSnapRules.js` の `isJoinableLine` の使用を確かめた）
    *   経緯：`js/shapes/PathJoinRules.js` `arcChainSourceOf`「今までと同じ値になる」→ 消した
    *   経緯：`js/shapes/PathJoinRules.js` `planDrawnLineJoin`「呼び出し側が従来の確定を行う」→「呼び出し側が吸い付きなしの確定を行う」に直した
    *   確認：コード差分なし（確認コマンドの出力は空）。空行の `+`・`-` は無し。`git diff --name-only` は `js/shapes/PathJoinRules.js` のみ（RES更新前）。`node --test` 4457件全件合格。`PathJoinRules.js` に「Phase」「従来」「今まで」は残っていない。新しい関数・引数は無く、`@param`・`@returns` の欠けなし（`planEndpointDragJoin` の `snap` の型に `undefined` を足した）。
    *   確かめた事実：`planDrawnLineJoin` は `undefined` の `startSnap`/`endSnap` を `=== null` でしか見ないため、片方が `undefined` だと `snap.shapeId` で例外になる。`planEndpointDragJoin` は `snap === null || snap === undefined` で `null` を返す。
    *   `先頭` の責務定義は3行のまま（3行目に「`ViewTransform`・DOM・操作モードを知らない」を畳んだ）。`12-111`・`12-127`・`12-130` のうち、図形から読むのは `type`・`id`・`toJSON()` だけで内部プロパティを読まない分は `planDrawnLineJoin` に、結果が元の図形と配列・頂点を共有しない分は `assembleOpenPath` に書いた（3行以内の規則のため、表の移し先の先頭から移した）。

### タスク6: `PathSplitRules`・`PathCornerRules`（分割と区間の削除・角の状態）
*   **作業内容** :
    *   `js/shapes/PathSplitRules.js`・`js/shapes/PathCornerRules.js`（コメントのみ）
    *   `12-299` → `js/shapes/PathCornerRules.js` 先頭
    *   `12-304` → `js/shapes/PathCornerRules.js` `resolveCornerState`
    *   `12-572` → `js/shapes/PathSplitRules.js` 先頭
    *   `12-573` → `js/shapes/PathSplitRules.js` 先頭
    *   `12-575` → `js/shapes/PathSplitRules.js` `collectEntries`
    *   `12-577` → `js/shapes/PathSplitRules.js` `pieceToPath`
    *   `A1-935` → `js/shapes/PathSplitRules.js` `planSplitAtVertices`
    *   `A1-937` → `js/shapes/PathSplitRules.js` `planSplitAtVertices`
    *   `A2-146` → `js/shapes/PathSplitRules.js` `buildPieces`
    *   `A3-1209` → 書かなかった（理由：「閉じたパスを開く専用のボタン・キーが無い」は UI の有無で、`PathSplitRules` が担う事実ではない（閉じた形が開いたパスに分かれることは先頭の責務定義・`pieces`・`planSegmentDeletion` にすでにある）。担うのは `js/shapes/` の外。5章へ）
    *   `A3-3507` → `js/shapes/PathCornerRules.js` `CornerState`（`LINE_CORNER` の説明に、弧の結合でできた頂上の点・パスの途中になった弧の端の点が当たることを足した）
    *   `A3-5521` → `js/shapes/PathSplitRules.js` `planSplitAtVertices`
    *   `A3-5522` → `js/shapes/PathSplitRules.js` `planSplitAtVertices`
    *   `A3-5523` → `js/shapes/PathSplitRules.js` `planSplitAtVertices`
    *   `A3-5524` → `js/shapes/PathSplitRules.js` `planSplitAtVertices`（矩形の結果の例だけ。矩形を閉じた4点と読むことは `PathVertexRules.outlineSourceOf` を指した）
    *   `A3-5530` → `js/shapes/PathSplitRules.js` `planSegmentDeletion`（`pieces: []` になること。フォルダが残ることは `PathSplitEditor` が担うので「この関数の外で扱う」とだけ書いた）
    *   `A3-5531` → `js/shapes/PathSplitRules.js` `planSegmentDeletion`
    *   `A3-5535` → `js/shapes/PathSplitRules.js` `pieceToPath`
    *   `A3-5542` → `js/shapes/PathSplitRules.js` `pieceToPath`（表の移し先：`js/shapes/PathSplitRules.js` `planSplitAtVertices`。`12-577` と同じ事実で、分割と区間の削除が共有する `pieceToPath` に1か所だけ書いた）
    *   `A3-5554` → `js/shapes/PathSplitRules.js` `pieceToPath`
    *   `A3-5556` → `js/shapes/PathSplitRules.js` `collectEntries`（`12-575` と同じ文）
    *   `A3-5562` → `js/shapes/PathSplitRules.js` `planSplitAtVertices`
    *   経緯：無し（直す経緯の行は無い）
    *   確認：コード差分なし（確認コマンドの出力は空）。空行の `+`・`-` は無し。`git diff --name-only` は `js/shapes/PathSplitRules.js`・`js/shapes/PathCornerRules.js` のみ（RES更新前）。`node --test` 4457件全件合格。先頭の責務定義は本文3行以内（`PathSplitRules` は3行・`PathCornerRules` は3行）。新しい関数・引数は無く、`@param`・`@returns` の欠けなし。
    *   確かめた事実：直線・曲線・点2つのパスは点が両端だけで開いた線の端は切れない（`cutPointsOf`）。閉じた形1点で切ると `buildPieces` が `n+1` 点の1本を作る。閉じた形の1区間を消すと `n` 点の1本になる。矩形の対角2点は隣り合わず選んでいる区間が無い。`chainOf` は端の点の角を偽にする（`PathJoinRules.js`）。

### タスク7: `PathVertexRules`・`PathSegmentKindRules`（頂点の追加と削除・区間の種類の切り替え）
*   **作業内容** :
    *   `js/shapes/PathVertexRules.js`・`js/shapes/PathSegmentKindRules.js`（コメントのみ）
    *   `12-336` → `js/shapes/PathSegmentKindRules.js` 先頭（3行目に足した）
    *   `12-339` → `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`（`segmentKindsOf` は `changedSegmentIndexes` が使い、`buildCurvedPath` が使うのは `segmentSpecsOf` なので「区間の指定（`segmentSpecsOf`）」と書いた）
    *   `12-340` → `js/shapes/PathSegmentKindRules.js` `changedSegmentIndexes`
    *   `12-526` → `js/shapes/PathVertexRules.js` `planVertexRemoval`
    *   `12-528` → `js/shapes/PathVertexRules.js` `planVertexRemoval`
    *   `12-529` → `js/shapes/PathVertexRules.js` `buildRemovedPath`
    *   `12-533` → `js/shapes/PathVertexRules.js` `findNearestSegmentLocation`
    *   `12-539` → `js/shapes/PathVertexRules.js` `先頭`（3行目に足した。3行に収まった）
    *   `12-541` → `js/shapes/PathVertexRules.js` `先頭`（`12-539` と同じ3行目）
    *   `12-543` → `js/shapes/PathVertexRules.js` `outlineSourceOf`（実コードは `planVertexInsertion` も `type` の判定を持つので、「`switch`と `planVertexInsertion`・`planVertexRemoval` の `type` の判定を直す」と書いた）
    *   `12-545` → `js/shapes/PathVertexRules.js` `findNearestSegmentLocation`（`Curve.hitTest` が101個の点であることを `Curve.js` で確かめた）
    *   `12-1106` → `js/shapes/PathVertexRules.js` `planVertexInsertion`
    *   `A1-860` → `js/shapes/PathSegmentKindRules.js` `planSegmentKindSwitch`（`A3-3577` と同じ1文）
    *   `A1-877` → `js/shapes/PathSegmentKindRules.js` `planSegmentKindSwitch`（この関数の入力が選んだ点だけで、区間を直接指す入力などを持たないという形で書いた。UIにハンドルなどが無いこと自体は担うのが `js/shapes/` の外。5章へ）
    *   `A2-136` → `js/shapes/PathVertexRules.js` `planVertexRemoval`（`12-526` と同じ文）
    *   `A2-138` → `js/shapes/PathVertexRules.js` `buildRemovedPath`（`12-529` と同じ文。「閉じるには点が3つ以上要る」は `CLOSED_MIN_POINT_COUNT = 3` で確かめた）
    *   `A2-192` → `js/shapes/PathVertexRules.js` `planVertexRemoval`（`Path.fromJSON` の検証で、点の数・区間の数・`corners` の要素数を確かめた）
    *   `A3-3577` → `js/shapes/PathSegmentKindRules.js` `planSegmentKindSwitch`
    *   `A3-3582` → `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`
    *   `A3-3584` → `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`（`computeSmoothSegmentControls` の式で `Q0 = 2A − M`・`Q3 = B` と1/3・2/3を確かめた）
    *   `A3-3585` → `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`
    *   `A3-5166` → 書かなかった（理由：`12-545` と同じ事実。`12-545` に書いた（`js/shapes/PathVertexRules.js` `findNearestSegmentLocation`）。距離を測るのはそこで、`planVertexInsertion` はその結果を使うだけ）
    *   経緯：無し（直す経緯の行は無い）
    *   確認：コード差分なし（確認コマンドの出力は空）。空行の `+`・`-` は無し。`git diff --name-only` は `js/shapes/PathVertexRules.js`・`js/shapes/PathSegmentKindRules.js` のみ（RES更新前）。`node --test` 4457件全件合格。先頭の責務定義は本文3行以内（どちらも3行）。新しい関数・引数は無く、`@param`・`@returns` の欠けなし。
    *   確かめた事実：`planVertexRemoval` の結果の `Path` は、開いた線で点2つ以上・閉じた形で3点以上・区間数・`corners` の数が `Path.fromJSON` の条件に合う。`rect` の隣り合う2点（`0`と`3` の組を含む）は残る辺を持つ開いた線、向かい合う2点は `run` をつないだ1区間になる。

### タスク8: `Path`・`Ellipse`（図形クラス）
*   **作業内容** :
    *   `js/shapes/Path.js`・`js/shapes/Ellipse.js`（コメントのみ）
    *   `12-052` → `js/shapes/Ellipse.js` `#distanceToOutline`（`distanceToSegment` が `Math.sqrt`、本メソッドが `Math.hypot` であることを `ShapeGeometry.js` で確かめた）
    *   `12-346` → `js/shapes/Path.js` `SMOOTH_SEGMENT_SAMPLE_COUNT`（`Curve.js` の `CURVE_INTERSECT_SEGMENTS` = 100 を確かめた）
    *   `12-645` → `js/shapes/Ellipse.js` `isInsideOutline`
    *   `12-676` → `js/shapes/Ellipse.js` `toDrawElement`
    *   `12-1029` → `js/shapes/Ellipse.js` `hitTest`
    *   `12-1034` → `js/shapes/Ellipse.js` `setVertex`
    *   `12-1038` → `js/shapes/Ellipse.js` コンストラクタの `startAngle` プロパティの JSDoc（表の移し先：`Ellipse`（`startAngle`の説明）。クラスの JSDoc には書かず、`startAngle` の説明の行に足した）
    *   `12-1104` → `js/shapes/Path.js` `corners` プロパティの JSDoc（`setVertex` が頂点を `{ x, y }` で置き換えることを確かめた）
    *   `15-313` → `js/shapes/Ellipse.js` `toDrawElement`
    *   `A1-872` → `js/shapes/Ellipse.js` `Ellipse`（クラスの JSDoc。`hitTestHandle`・`getVertexHandleNames` が常に空・`null` であることを確かめた）
    *   `A1-932` → `js/shapes/Path.js` `Path`（クラスの JSDoc）
    *   `A2-043` → `js/shapes/Path.js` `fillColor` プロパティの JSDoc（表の移し先：`Path`（`fillColor`プロパティ）。コンストラクタ内のプロパティ）
    *   `A2-158` → `js/shapes/Path.js` `Path`（クラスの JSDoc）
    *   `A2-174` → `js/shapes/Path.js` `corners` プロパティの JSDoc（`12-1104` と同じ JSDoc に続けて書いた）
    *   `A2-181` → `js/shapes/Path.js` `Path`（クラスの JSDoc。`fromJSON`・コンストラクタが頂点の重複を検証しないことを確かめた）
    *   `A3-2526` → `js/shapes/Ellipse.js` コンストラクタ（`rx = |x2 − x1|`・`ry = |y2 − y1|` の絶対値から中心の右・上に頂点を作ることは JSDoc に無かったので説明の文を足した）
    *   `A3-3540` → `js/shapes/Path.js` `Path`（クラスの JSDoc。取り消し・やり直し・コピー＆ペースト・複製・キャンバスの切り替えが `DocumentSerializer.serialize`/`deserialize`（`toJSON`・`fromJSON`）を通ることを `js/edit/` で確かめた）
    *   `A3-3541` → `js/shapes/Path.js` `toDrawElement`
    *   `A3-4110` → `js/shapes/Ellipse.js` `hitTest`（`12-1029` と同じ文）
    *   `A3-4225` → `js/shapes/Ellipse.js` `createTransformed`（外枠の値の計算は `js/io/SpriteSerializer.js` が担うが、誤差の出どころの回転の行列の説明として本メソッドに1文で書いた）
    *   経緯：`js/shapes/Ellipse.js` `draw`「将来のモーフィング機能用の予約引数（本Phaseでは未使用）」→「使わない引数（契約の形を揃えるために受け取る。呼び出し側は渡さない）」に直した（`js/` の `draw(` の呼び出しが引数1つであることを `Grep` で確かめた）
    *   経緯：`js/shapes/Ellipse.js` `drawOutline`「`draw`は変えない（…ため、本メソッドを別に持つ）」→「`draw`の描画命令は`io/CodeExporter.js`の`DRAW_SOURCE`と手で揃えるため、アウトラインは`draw`と別に本メソッドで描く」に直した
    *   経緯：`js/shapes/Ellipse.js` `#readGeometry`「今の式（…）のまま、`rotation`は0」→「`radiusX = |points[1].x − xc|`・`radiusY = |points[2].y − yc|`、`rotation`は0」に直した
    *   経緯：`js/shapes/Ellipse.js` `appendOutline`「（`draw`は変えない）」→「（`draw`の描画命令にはこの`moveTo`が無い。`draw`は`beginPath`の直後に`ctx.ellipse`を呼ぶ）」に直した（`draw`の中身で確かめた）
    *   経緯：`js/shapes/Ellipse.js` `toDrawElement`「ほかの値は従来と同じ」→ 消した
    *   経緯：`js/shapes/Path.js` `#tracePath`「命令の並びは従来のまま変わらない」→ 消した
    *   経緯：`js/shapes/Path.js` `#traceSubpath`「…→`closePath`のまま」→「…→`closePath`になる」に直した
    *   経緯：`js/shapes/Path.js` `draw`「将来のモーフィング機能用の予約引数（未使用）」→ `Ellipse.js` と同じ「使わない引数（…）」に直した
    *   経緯：`js/shapes/Path.js` `toJSON`「（今までと同じ）」→ 消した
    *   確認：コード差分なし（確認コマンドの出力は空）。空行の `+`・`-` は無し。`git diff --name-only` は `js/shapes/Path.js`・`js/shapes/Ellipse.js` のみ（RES更新前）。`node --test` 4457件全件合格。`Path.js`・`Ellipse.js` に「Phase」「従来」「今まで」「将来」は残っていない。先頭の責務定義は変えていない（`Ellipse` 3行・`Path` 3行）。新しい関数・引数は無く、`@param`・`@returns` の欠けなし。
    *   確かめた事実：`Ellipse` の `hitTestHandle`・`getHandlePosition`・`getVertexIndexForHandle` は常に `null`、`getVertexHandleNames` は空配列。`setVertex(1)` は `x` だけ、`setVertex(2)` は `y` だけを読む。`Path.setVertex` は `points[i] = { x, y }` で頂点を置き換え、`corners` は別配列のまま。`69-037` は本タスクの対象の行に入っていない（タスク9で `Curve`・`Ellipse` の `isInsideOutline` を確かめる）。

### タスク9: 小さな図形クラスと幾何・検証・吸い付き（`Curve`・`Line`・`Rect`・`ShapeGeometry`・`ShapeDataValidation`・`EndpointSnapRules`・`VertexSnapRules`）
*   **作業内容** :
    *   `js/shapes/Curve.js`・`Line.js`・`Rect.js`・`ShapeGeometry.js`・`ShapeDataValidation.js`・`EndpointSnapRules.js`・`VertexSnapRules.js`、`Ellipse.js`（`isInsideOutline` に1文）（コメントのみ）
    *   `12-016` → `js/shapes/ShapeGeometry.js` `computeSmoothSegmentControls`
    *   `12-027` → `js/shapes/ShapeGeometry.js` `isPointInPolygonEvenOdd`
    *   `12-050` → `js/shapes/ShapeGeometry.js` 先頭（先頭の責務定義は3行のまま、行の折り方を変えて「式を変えると…全テストを確かめる」を入れた。`ShapeDataValidation.js` `validateShapeData` の分は `12-693` の文に含めた）
    *   `12-238` → `js/shapes/EndpointSnapRules.js` 先頭（3行のまま。`ViewTransform`・履歴・DOM・操作モード・図形idの形式を知らないことを足した）
    *   `12-242` → `js/shapes/EndpointSnapRules.js` `resolveEndpointHandle`（`endpointVertexIndexOf` が `points` の添字で返すことを確かめた）
    *   `12-248` → `js/shapes/EndpointSnapRules.js` `SNAP_TOLERANCE_SCREEN_PX`
    *   `12-267` → `js/shapes/VertexSnapRules.js` `snapVerticesOf`
    *   `12-270` → `js/shapes/VertexSnapRules.js` 先頭（3行のまま）
    *   `12-599` → `js/shapes/Rect.js` `hitTestFill`（`core/PointHitRules` の `findBodyHit` の規則で確かめた。ほか4クラスの `hitTestFill` には写さず、`Rect` の文に「`Line`・`Curve` は常に偽、`Ellipse`・`Path` は各クラスの式で、理由は共通」と1文で触れた）
    *   `12-612` → `js/shapes/Line.js` `getHandlePosition`（呼び出し元 `InputTracker` の押下時の基準位置で確かめた）
    *   `12-644` → `js/shapes/Curve.js` `isInsideOutline`（「呼ぶたびに作り、キャッシュしない」を足した。`js/shapes/Ellipse.js` `isInsideOutline` の弧にも1文「弧の多角形は呼ぶたびに作り、キャッシュしない」を足した）
    *   `12-664` → `js/shapes/Line.js` `hitTestHandle`
    *   `12-668` → `js/shapes/Line.js` `getHandlePosition`（`12-612` と同じ JSDoc に続けて書いた）
    *   `12-693` → `js/shapes/ShapeDataValidation.js` `validateShapeData`（全図形クラスの `fromJSON` が通ることを `Grep` で確かめた）
    *   `12-697` → `js/shapes/Rect.js` `fromJSON`（「将来」は使わず「加えるときは」と書いた）
    *   `12-1016` → `js/shapes/Rect.js` `Rect`（クラスの JSDoc）
    *   `69-037` → 書かなかった（理由：すでに書いてあった（`js/shapes/Curve.js` `isInsideOutline` の「`CURVE_INTERSECT_SEGMENTS`（100）分割の点の多角形」、`js/shapes/Ellipse.js` `isInsideOutline` の弧の「`ELLIPSE_INTERSECT_SEGMENTS`（100）分割…の多角形」。「毎回調べる」は `js/core/CompoundPathRules.js` `hitTestCompoundFill` に前のサブフェイズで書いてある））
    *   `A1-863` → `js/shapes/Curve.js` `Curve`（クラスの JSDoc。`setVertex` が番号0〜2以外を無視することを確かめた）
    *   `A1-1259` → `js/shapes/ShapeGeometry.js` `cubicBezierPoint`（`io/SpriteSerializer.js` に1次元の別の定義があること（同ファイルのコメントにすでに明記）を確かめ、「`shapes/`で唯一」と書いた）
    *   `A2-009` → `js/shapes/Rect.js` `Rect`（共通メソッド契約の段落。ほかの4クラスへ写していない）
    *   `A2-012` → `js/shapes/Rect.js` `Rect`（共通メソッド契約の段落。呼び出し元を `Grep` で確かめた）
    *   `A2-044` → `js/shapes/ShapeDataValidation.js` `validateShapeData`
    *   `A2-118` → `js/shapes/ShapeDataValidation.js` `validateShapeData`
    *   `A2-193` → `js/shapes/ShapeGeometry.js` `computeSmoothSegmentControls`（式の使い手は `Path.resolveSegmentControls` と `PathVertexRules` を `Grep` で確かめた）
    *   `A3-1562` → `js/shapes/EndpointSnapRules.js` `SNAP_TOLERANCE_SCREEN_PX`（`InputTracker.hitTolerance`・`CanvasManager` の `SNAP_INDICATOR_SIZE`・`VERTEX_HANDLE_SIZE` との別定義を足した）
    *   `A3-1570` → `js/shapes/VertexSnapRules.js` 先頭（3行のまま）
    *   `A3-1575` → `js/shapes/VertexSnapRules.js` `snapVerticesOf`（`12-267` と同じ文）
    *   `A3-1599` → `js/shapes/VertexSnapRules.js` `findVertexSnapTarget`（「`mousemove`・ドラッグの更新のたびに呼ばれる」のみ。「重さは確かめていない」は検証の状態なので書かない）
    *   経緯：`js/shapes/Curve.js`・`Rect.js` `draw`「将来のモーフィング機能用の予約引数（本Phaseでは未使用）」→「使わない引数（契約の形を揃えるために受け取る。呼び出し側は渡さない）」に直した（`Ellipse.js`・`Path.js` と同じ言い方）
    *   経緯：`js/shapes/Curve.js`・`Rect.js`・`Line.js` `drawOutline`「`draw`は変えない（…ため、本メソッドを別に持つ）」→「`draw`の描画命令は`io/CodeExporter.js`の`DRAW_SOURCE`と手で揃えるため、アウトラインは`draw`と別に本メソッドで描く」に直した（`Ellipse.js` と同じ）
    *   経緯：`js/shapes/Line.js` `drawHover`「（暫定デザイン）」→ 消した
    *   確認：コード差分なし（確認コマンドの出力は空）。空行の `+`・`-` は無し。`git diff --name-only` は `js/shapes/` の8ファイル（`Curve`・`Ellipse`・`EndpointSnapRules`・`Line`・`Rect`・`ShapeDataValidation`・`ShapeGeometry`・`VertexSnapRules`）のみ（RES更新前）。`node --test` 4457件全件合格。7ファイルに「Phase」「従来」「今まで」「将来」「暫定」は残っていない。先頭の責務定義は全ファイル3行以内（`Curve` 2・`Line` 1・`Rect` 2・`ShapeGeometry` 3・`ShapeDataValidation` 2・`EndpointSnapRules` 3・`VertexSnapRules` 3）。新しい関数・引数は無く、`@param`・`@returns` の欠けなし。
    *   確かめた事実：`Line`・`Curve`・`Rect` の `draw` は `t` を読まず `draw(ctx)` で呼ばれる。`computeSmoothSegmentControls` の呼び出し元は `Path.resolveSegmentControls` のみ。`Path.js` の `fromJSON` を含む全図形クラスが `validateShapeData` を通る。

### タスク10: 突き合わせ（固定タスク）
*   **作業内容** :
    *   突き合わせ（スクリプト：node。スクラッチの場所に置き、リポジトリには置かない）：抽出コマンドの結果 208行＋REQ指定 2行（`A2-555`・`A2-557`）＝対象の番号 210。4章の「番号バッククォート＋` → `」の形で、前後を区切って照合した。
    *   結果の数：対象の番号 210／1回ずつ出た 210／不足 0／重複 0／対象外の番号の混入 0。
    *   最初の実行では、タスク3の欄が `A2-621`・`A2-677`・`A2-678`（1行）、`A2-674`・`A2-675`（1行）、`A2-683`・`A2-705`〜`A2-715`（1行）と1行に束ねてあり、14の番号（`A2-621`・`A2-674`・`A2-677`・`A2-683`・`A2-705`〜`A2-714`）が「`番号` →」の形で出なかった。書いた先の中身は変えず、タスク3の欄を1番号1行に分け直した（コードは変えていない）。再実行で不足 0。
    *   差分の確認（基準：計画のコミット `7c43580`）：`git diff -U0 7c43580 -- js/shapes js/io` に要件4のコマンドをかけた出力は空（コメント以外の差分の行 0）。空行の `+`・`-` の行も 0。
    *   変わったファイル：`js/shapes/`・`js/io/` の 21 ファイル（`js/io/` 7・`js/shapes/` 14）と本RESのみ。それ以外のファイルは無い。
    *   `node --test`：4457 件中 4457 件合格（不合格 0）。
    *   開発資料（`PROJECT_ARCHITECTURE.md`）・`_doc/arch/`・行き先の表は変えていない。

## 5. 懸念事項・要確認ポイント
* 表で `相違` の印がある対象の行は無い。資料・要旨と実コードの食い違いを見つけたときは、担当タスクでここに「表の番号・資料の記述・実コードの事実（`ファイル:行`）」を挙げる。
* 移し先の主が `js/shapes/`・`js/io/` の外の対象の行：`01-176`（`index.html` の `accept`）。`69-037`（`js/core/CompoundPathRules.js`。前のサブフェイズで書いた）・`A3-2526`（`js/core/InputTracker.js` の分は前のサブフェイズで書いた）は、`js/shapes/` に書く分があるかだけを確かめる。担うのが外のファイルと分かった分は、担当タスクでここに「表の番号・担うファイル・理由」を挙げる（後のサブフェイズへの申し送り）。
* 経緯の判断：データの版ごとの違い（`SpriteSerializer.js:18`・`19`（括弧書きを除く本体）・`21` の、各版で加わった描画要素・キーとその版を上げた理由。`DocumentSerializer.js` の移行の説明）は今受理する版の説明として直さない（2章 要件2・要件3）。版を変えずにした変更の経緯（`SpriteSerializer.js:20`・`22`）、今のコードと合わない受理範囲の括弧書き（`SpriteSerializer.js:19`）、過去形の経緯（`DocumentSerializer.js:128`）は直す（タスク1・タスク2）。`CodeExporter.js:109`（「版3以前の要素も描ける」）は書き出される文字列の中なので変えない。
* 表では `保留` で今回扱わない行：`12-003`（図形クラスにオフセットは渡されない。資料の1章に残す）。
* 計画の数：対象の行 210（抽出 208＋REQ指定 2）。タスク1〜9 に 28・27・21・17・25・22・22・20・28 行を割り当てた（計210。漏れ・重複なし）。

* タスク1：`15-218` の手順⑤は「未知の`kind`として読み飛ばされる」を、コードで確かめた「`toShapeData`が例外を投げ、その要素は読み飛ばされる」と書いた。`A2-589` の単位・基準点は `HEADER_COMMENT`（文字列）にもあるが、`SpriteData` にも書いた（資料の指示どおり。タスク3で `HEADER_COMMENT` の重複を気にしないこと）。`A2-612` は見出しの行のため、資料451行（未知のキー・未知の`kind`）を要約して書いた。個別の規則は `CodeExporter` の `DRAW_SOURCE` 側（タスク3）。

* タスク2：`A2-503`（`DocumentData`）と `03-126`（`GROUP_TYPE`）は表の移し先が別々なので、`kind` が作業データに出ない事実を短く2か所に書いた。`15-083`（履歴のスナップショットは凍結）は `HistoryManager.#deepFreeze` と `SnapshotAdapter` の `deserialize` 呼び出しで確かめたが、凍結の担い手は `js/core/` のため `MIGRATIONS` には「現行版なので渡らない」の事実のみを書いた。`A2-527`・`A2-528`・`15-104` の「古いエディタ」の挙動は過去の版の読み手の説明（データの版を上げた理由）で、今のコードでは確かめられない（資料の記述のまま書いた）。目視推奨：`MIGRATIONS` の JSDoc の長さ。

* タスク4：`01-176` の `accept` から `.json` を外さない理由は `index.html` の `#canvas-open-file-input`・`#canvas-import-file-input` の HTML のコメントに書く（後のサブフェイズへの申し送り。`DocumentFileIO.js` には書かなかった）。`15-127` の `onversionchange` は `js/` に無いことを確認済み。`A2-1014` の「保存しないもの」の一覧は資料514行の項目名のまま JSDoc に並べ、Phase 番号は書かなかった。目視推奨：`convertEllipse`・`FileContentReader.deserializeFromText` の JSDoc の長さ。

* タスク5：`A3-1227`（つなぎ目の近くの形が少し変わるのを許容する旨）は、表の移し先は `buildJoinedPath` だが、描いて終えた線の結合は `planDrawnLineJoin` → `planJoinWithPoints` → `assembleOpenPath` で `buildJoinedPath` を通らないため、`planDrawnLineJoin` に書いた（タスク5の詳細作業内容に記載）。`A3-1174`・`12-151`・`A1-864` は同じ事実のため、全文は `assembleOpenPath`、`buildJoinedPath` には短く書いた。`A1-874` の「弧の角度の変更は無い」は `arcChainSourceOf` に「結合の計算の中だけの値」として書いた。目視推奨：`planDrawnLineJoin`・`buildFinishedDrawnLine` の JSDoc の長さ。
*   タスク6（`A3-1209`）：「閉じたパスを開く専用のボタン・キーは無い」は `PathSplitRules` が担う事実ではないため書かなかった。担うのは UI 側（`js/palette/OptionBarSplitGroup.js`・`js/main.js` など `js/shapes/` の外）。後のサブフェイズへの申し送り。
*   タスク6：`A3-5542` は表の移し先（`planSplitAtVertices`）でなく、`12-577` と同じ事実として `pieceToPath` にだけ書いた。「結合で閉じ直す」は資料の `J` キーを、キー名でなく操作の言い方にした（キーの割り当ては `js/shapes/` の外のため）。

*   タスク7：`A1-877`（引っ張る点のハンドル・区間をクリックして選ぶ仕組み・引きながらの切り替えが無いこと）はUIの有無で、担うのは `js/shapes/` の外（パレット・編集のファイル）。`planSegmentKindSwitch` には入力が選んだ点だけであることだけを書いた。後のサブフェイズへの申し送り。`12-543` の「`planVertexRemoval` の分岐」は、実コードでは `planVertexInsertion` も `type` の判定を持つので両方を挙げた（資料の記述より1つ多い）。`12-541`・`12-539` は先頭の責務定義の3行目に足した（3行に収まる）。`A3-5166` は `12-545` と同じ事実のため `planVertexInsertion` には書かなかった。目視推奨：`buildCurvedPath` の JSDoc の長さ。

*   タスク8：`A3-4225` の「弧の外枠の値」を計算するのは `js/io/SpriteSerializer.js`（外枠の計算）だが、誤差の出どころは回転の行列なので `Ellipse.createTransformed` に書いた。`12-1038`（弧が上半分なのは`◠`と揃えたため）は、表の移し先どおり `startAngle` の説明の行に足した。`12-1104`・`A2-174` は同じ `corners` プロパティの JSDoc に続けて書いた。目視推奨：`Path` のクラスの JSDoc・`corners` プロパティの JSDoc の長さ。

* タスク9：`A2-009`・`A2-012` の共通メソッド契約の段落は `Rect` のクラスの JSDoc にだけ書き、`Line`・`Curve`・`Ellipse`・`Path` へは写していない。`12-599` の理由も `Rect.hitTestFill` にだけ書いた。`12-050` の `ShapeGeometry` 先頭は3行に収めるため折り方を変えた（目視推奨：長い行）。`EndpointSnapRules` 先頭も同様。`A3-1599` の「重さは確かめていない」は検証の状態なのでコメントに書かず、ここに残す。`A1-1259` は `io/SpriteSerializer.js` に1次元の別定義があるため「`shapes/`で唯一」とした（資料の「この1か所だけ」と矛盾はしない）。
