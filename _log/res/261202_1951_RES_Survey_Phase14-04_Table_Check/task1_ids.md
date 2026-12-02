# タスク1 の番号の一覧：資料 冒頭と1章（構成図）

* 列：番号／要件／表の行き先／表の要旨／相手（要件2：番号・相手の行き先・相手の要旨）／記録の書いた先（要件2は相手の記録。`RES略号 タスク L行 → 書いた先` をすべて。` ／ ` で区切る。番号が行頭に来ない記録・補足の記録は、書いた先の代わりに `（補足）` とその行の全文）／書いた先のファイル（タスク分けに使った、最初の記録の書いた先）／相違の印／表のほかの場所
* RES略号：`02a`＝`./_log/res/261201_2107_RES_Phase14-02a_Core_Comments.md`・`02b`＝`./_log/res/261201_2254_RES_Phase14-02b_Shapes_IO_Comments.md`・`02c`＝`./_log/res/261202_1013_RES_Phase14-02c_Edit_Comments.md`・`02d`＝`./_log/res/261202_1327_RES_Phase14-02d_UI_Test_Comments.md`・`03`＝`./_log/res/261202_1727_RES_Phase14-03_Doc_Rewrite.md`
* 番号の数：72

| 番号 | 要件 | 表の行き先 | 表の要旨 | 相手 | 記録の書いた先 | 書いた先のファイル | 相違 | ほかの場所 |
| ---- | ---- | ---------- | -------- | ---- | -------------- | ------------------ | ---- | ---------- |
| `12-001` | 要件1 | 残す:1章 | shapes/ フォルダの責務（図形種別ごとのデータ保持・描画・当たり判定・図形データとの相互変換） |  | 03 タスク2 L282 → 1章（構成図：`shapes/` の行） | PROJECT_ARCHITECTURE.md#1章 |  | PROJECT_ARCHITECTURE.md:379 |
| `13-001` | 要件1 | 残す:1章 | palette/ は自己完結するUI部品で、DOM操作専任。VectorModel・図形データ・選択状態に関与せず、受け取るのは注入された値とコールバックのみ |  | 03 タスク2 L283 → 1章（構成図：`palette/` の行） | PROJECT_ARCHITECTURE.md#1章 |  | PROJECT_ARCHITECTURE.md:378 |
| `A1-001` | 要件1 | 残す:1章 | 1章の見出し「プロジェクトフォルダ構造」 |  | 03 タスク2 L284 → 書かなかった（理由：見出しは雛形の「1. 層の地図」にそろえるため、元の見出し文言は書かない） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-002` | 要件1 | 残す:1章 | 新規にファイルを作成・ログを記録する際はこの構造に準拠する |  | 03 タスク2 L285 → 1章（導入の文） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-003` | 要件1 | 残す:1章 | ファイル単位の責務の正を示す一文（書き直した後は「各ファイルの先頭の責務定義を正とし、ここには書かない」に変わる） |  | 03 タスク2 L286 → 1章（導入の文：「ファイル単位の責務は各ファイルの先頭の責務定義を正とし、ここには書かない」） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-004` | 要件1 | 残す:1章 | 構成図のルートフォルダ `/oz-vector-editor/` |  | 03 タスク2 L287 → 1章（構成図：ルートの行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-049` | 要件1 | 残す:1章 | 構成図の `js/` フォルダ |  | 03 タスク2 L288 → 1章（構成図：`js/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-051` | 要件1 | 残す:1章 | 構成図の `core/` フォルダ |  | 03 タスク2 L289 → 1章（構成図：`core/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-170` | 要件1 | 残す:1章 | 構成図の `shapes/` フォルダ |  | 03 タスク2 L290 → 1章（構成図：`shapes/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-175` | 要件1 | 残す:1章 | 図形クラスは種別ごとに1ファイルにする（shapes/ の構成の約束） |  | 03 タスク2 L291 → 1章（構成図：`shapes/` の行の「図形クラス（種別ごとに1ファイル）」） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-233` | 要件1 | 残す:1章 | `ShapeGeometry`・`ShapeDataValidation` の2つは図形クラスではない（`shapes/` には図形クラスではないファイルも置く） |  | 03 タスク2 L292 → 1章（構成図：`shapes/` の行の種類分け） | PROJECT_ARCHITECTURE.md#1章 |  | PROJECT_ARCHITECTURE.md:95 |
| `A1-181` | 要件1 | 残す:1章 | `core/RotationRules` は `shapes/ShapeGeometry` の `applyAffineTransformToPoint` をimportする（依存方向の例外） |  | 03 タスク2 L293 → 1章（import の向き：`core/ → shapes/` の例外） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-234` | 要件1 | 残す:1章 | 図形クラスではない、図形をまたぐ規則 |  | 03 タスク2 L294 → 1章（構成図：`shapes/` の行の「図形をまたぐ規則」） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-235` | 要件1 | 残す:1章 | 図形クラスではない、図形をまたぐ規則 |  | 03 タスク2 L295 → 1章（構成図：`shapes/` の行の「図形をまたぐ規則」） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-236` | 要件1 | 残す:1章 | 図形クラスではない、図形をまたぐ規則 |  | 03 タスク2 L296 → 1章（構成図：`shapes/` の行の「図形をまたぐ規則」） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-237` | 要件1 | 残す:1章 | 図形クラスではない、図形をまたぐ規則 |  | 03 タスク2 L297 → 1章（構成図：`shapes/` の行の「図形をまたぐ規則」） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-238` | 要件1 | 残す:1章 | 図形クラスではない、図形をまたぐ規則 |  | 03 タスク2 L298 → 1章（構成図：`shapes/` の行の「図形をまたぐ規則」） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-239` | 要件1 | 残す:1章 | 図形クラスではない、図形をまたぐ規則 |  | 03 タスク2 L299 → 1章（構成図：`shapes/` の行の「図形をまたぐ規則」） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-240` | 要件1 | 残す:1章 | 図形クラスではない、図形をまたぐ規則 |  | 03 タスク2 L300 → 1章（構成図：`shapes/` の行の「図形をまたぐ規則」） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-197` | 要件1 | 残す:1章 | 構成図の `palette/` フォルダ |  | 03 タスク2 L301 → 1章（構成図：`palette/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-203` | 要件1 | 残す:1章 | オプションバーのまとまりごとに1ファイルにする（palette/ の構成の約束） |  | 03 タスク2 L302 → 1章（構成図：`palette/` の行の「オプションバーのまとまりごとに1ファイル」） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-226` | 要件1 | 残す:1章 | palette/ には自己完結するUI部品を追加する（palette/ の構成の約束） |  | 03 タスク2 L303 → 1章（構成図：`palette/` の行の「自己完結するUI部品はここに追加する」） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `12-008` | 要件1 | 保留 | shapes/ のファイルの種類分けのうち共通モジュール（`ShapeGeometry.js`・`ShapeDataValidation.js`） |  | 03 タスク2 L304 → 1章（構成図：`shapes/` の行の種類分け） | PROJECT_ARCHITECTURE.md#1章 |  | PROJECT_ARCHITECTURE.md:379 |
| `12-059` | 要件2 | 保留 | PathJoinRules は図形クラスでも共通モジュールでもない第3の種類のファイル | `12-008`（保留）shapes/ のファイルの種類分けのうち共通モジュール（`ShapeGeometry.js`・`ShapeDataValidation.js`） | 03 タスク2 L304 → 1章（構成図：`shapes/` の行の種類分け） | PROJECT_ARCHITECTURE.md#1章 |  | PROJECT_ARCHITECTURE.md:379 |
| `12-210` | 要件2 | 保留 | EndpointSnapRules は PathJoinRules と同じ第3の種類のファイル | `12-008`（保留）shapes/ のファイルの種類分けのうち共通モジュール（`ShapeGeometry.js`・`ShapeDataValidation.js`） | 03 タスク2 L304 → 1章（構成図：`shapes/` の行の種類分け） | PROJECT_ARCHITECTURE.md#1章 |  | PROJECT_ARCHITECTURE.md:379 |
| `12-251` | 要件2 | 保留 | VertexSnapRules は PathJoinRules・EndpointSnapRules と同じ第3の種類のファイル | `12-008`（保留）shapes/ のファイルの種類分けのうち共通モジュール（`ShapeGeometry.js`・`ShapeDataValidation.js`） | 03 タスク2 L304 → 1章（構成図：`shapes/` の行の種類分け） | PROJECT_ARCHITECTURE.md#1章 |  | PROJECT_ARCHITECTURE.md:379 |
| `12-282` | 要件2 | 保留 | PathCornerRules は PathJoinRules・EndpointSnapRules と同じ第3の種類のファイル | `12-008`（保留）shapes/ のファイルの種類分けのうち共通モジュール（`ShapeGeometry.js`・`ShapeDataValidation.js`） | 03 タスク2 L304 → 1章（構成図：`shapes/` の行の種類分け） | PROJECT_ARCHITECTURE.md#1章 |  | PROJECT_ARCHITECTURE.md:379 |
| `12-307` | 要件2 | 保留 | PathSegmentKindRules は PathJoinRules・EndpointSnapRules・PathCornerRules と同じ第3の種類のファイル | `12-008`（保留）shapes/ のファイルの種類分けのうち共通モジュール（`ShapeGeometry.js`・`ShapeDataValidation.js`） | 03 タスク2 L304 → 1章（構成図：`shapes/` の行の種類分け） | PROJECT_ARCHITECTURE.md#1章 |  | PROJECT_ARCHITECTURE.md:379 |
| `12-502` | 要件2 | 保留 | `PathJoinRules`・`EndpointSnapRules`・`PathCornerRules`・`PathSegmentKindRules`と同じ「第3の種類」の規則ファイルという分類 | `12-008`（保留）shapes/ のファイルの種類分けのうち共通モジュール（`ShapeGeometry.js`・`ShapeDataValidation.js`） | 03 タスク2 L304 → 1章（構成図：`shapes/` の行の種類分け） | PROJECT_ARCHITECTURE.md#1章 |  | 12_shapes.md:58「などと同じ第3の種類で」 |
| `12-553` | 要件2 | 保留 | `PathJoinRules`・`PathVertexRules`などと同じ「第3の種類」 | `12-008`（保留）shapes/ のファイルの種類分けのうち共通モジュール（`ShapeGeometry.js`・`ShapeDataValidation.js`） | 03 タスク2 L304 → 1章（構成図：`shapes/` の行の種類分け） | PROJECT_ARCHITECTURE.md#1章 |  | 12_shapes.md:46「同じ第3の種類で、」 |
| `A3-3516` | 要件2 | 保留 | PathCornerRules を「第3の種類の規則」と分類する記述 | `12-008`（保留）shapes/ のファイルの種類分けのうち共通モジュール（`ShapeGeometry.js`・`ShapeDataValidation.js`） | 03 タスク2 L304 → 1章（構成図：`shapes/` の行の種類分け） | PROJECT_ARCHITECTURE.md#1章 |  | PROJECT_ARCHITECTURE.md:379「第3の種類」・PROJECT_ARCHITECTURE.md:959「第3の種類の規則」 |
| `A3-3564` | 要件2 | 保留 | PathSegmentKindRules を「第3の種類の規則」と分類する記述 | `12-008`（保留）shapes/ のファイルの種類分けのうち共通モジュール（`ShapeGeometry.js`・`ShapeDataValidation.js`） | 03 タスク2 L304 → 1章（構成図：`shapes/` の行の種類分け） | PROJECT_ARCHITECTURE.md#1章 |  | PROJECT_ARCHITECTURE.md:379「第3の種類」・PROJECT_ARCHITECTURE.md:945「第3の種類の規則」 |
| `12-003` | 要件1 | 保留 | 図形クラスにはオフセットが渡されない（全図形クラスに共通の契約） |  | 03 タスク2 L305 → 1章（構成図：`shapes/` の行のワールド座標・オフセットの約束） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `14-001` | 要件1 | 残す:1章 | edit/ フォルダの責務：io/・core/ の機能を組み合わせて図形一式を扱う手順 |  | 03 タスク3 L310 → 1章（構成図：`edit/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `14-002` | 要件1 | 残す:1章 | edit/ 全体は DOM・図形種別の分岐・図形固有のプロパティ名・図形のid形式・操作モードを知らず、InputTracker に依存しない |  | 03 タスク3 L311 → 1章（構成図：`edit/` の行の「知らないこと」） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `14-003` | 要件1 | 残す:1章 | 知らないことの例外のファイル名：StylePanelRules・ShapeStyleEditor |  | 03 タスク3 L312 → 1章（構成図：`edit/` の行の例外のファイル名） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `15-001` | 要件1 | 残す:1章 | io/フォルダの責務は、作業データ形式の変換・スプライト（書き出し形式）の組み立て・開く／インポートで選ばれたファイルの中身の判別・保存先とファイルへの読み書きのみ。 |  | 03 タスク3 L313 → 1章（構成図：`io/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `16-001` | 要件1 | 残す:1章 | test/ はプロジェクトの自動テストを置くフォルダ。依存は test/ → js/ の一方向。 |  | 03 タスク3 L314 → 1章（構成図：`test/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `40-001` | 要件1 | 残す:1章 | asset/sprite/はツールのアイコンのスプライトJSを置くフォルダ（本アプリ自身のUI用）。 |  | 03 タスク3 L315 → 1章（構成図：`asset/sprite/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `40-014` | 要件1 | 残す:1章 | 2本は手で書き換えない。 |  | 03 タスク3 L316 → 1章（構成図：`asset/sprite/` の行の「手で書き換えない」。3章には書かない） | PROJECT_ARCHITECTURE.md#1章 |  | PROJECT_ARCHITECTURE.md:168 |
| `A1-501` | 要件1 | 残す:1章 | wiring/ フォルダの行（構成図） |  | 03 タスク3 L317 → 1章（構成図：`wiring/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-530` | 要件1 | 残す:1章 | edit/ フォルダの行（構成図） |  | 03 タスク3 L318 → 1章（構成図：`edit/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-585` | 要件1 | 残す:1章 | io/ フォルダの行（構成図） |  | 03 タスク3 L319 → 1章（構成図：`io/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-593` | 要件1 | 残す:1章 | check/ フォルダの行（構成図） |  | 03 タスク3 L320 → 1章（構成図：`check/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-597` | 要件1 | 残す:1章 | asset/ フォルダの行（構成図） |  | 03 タスク3 L321 → 1章（構成図：`asset/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-598` | 要件1 | 残す:1章 | asset/icon/ の責務（WEBアイコンの置き場。4つのPNG）。フォルダ単位の責務 |  | 03 タスク3 L322 → 1章（構成図：`asset/icon/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-601` | 要件1 | 残す:1章 | asset/sprite/ の責務（ツールのアイコンのスプライトJSの置き場。select-arrow.js・vertex-arrow.js）。フォルダ単位の責務 |  | 03 タスク3 L323 → 1章（構成図：`asset/sprite/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-604` | 要件1 | 残す:1章 | test/ の責務（自動テストの置き場。node --testでのみ実行。index.html・js/からは参照しない。中はjs/の構成に合わせる） |  | 03 タスク3 L324 → 1章（構成図：`test/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-795` | 要件1 | 残す:1章 | 構成図の区切りの縦線（空の行） |  | 03 タスク3 L325 → 1章（構成図：区切りの縦線の空の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-796` | 要件1 | 残す:1章 | PROJECT_CONSTITUTION.md（リポジトリ直下のファイル） |  | 03 タスク3 L326 → 1章（構成図：リポジトリ直下の `PROJECT_CONSTITUTION.md` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-797` | 要件1 | 残す:1章 | PROJECT_ARCHITECTURE.md（リポジトリ直下のファイル） |  | 03 タスク3 L327 → 1章（構成図：リポジトリ直下の `PROJECT_ARCHITECTURE.md` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-798` | 要件1 | 残す:1章 | 構成図の区切りの縦線（空の行） |  | 03 タスク3 L328 → 1章（構成図：区切りの縦線の空の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-799` | 要件1 | 残す:1章 | _doc/ フォルダの行（構成図） |  | 03 タスク3 L329 → 1章（構成図：`_doc/` の行。責務の注記は書かず、読む約束は3章のタスクで扱う） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-802` | 要件1 | 残す:1章 | 構成図の区切りの縦線（空の行） |  | 03 タスク3 L330 → 1章（構成図：区切りの縦線の空の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-803` | 要件1 | 残す:1章 | _log/ フォルダの行（構成図） |  | 03 タスク3 L331 → 1章（構成図：`_log/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-804` | 要件1 | 残す:1章 | _log/req/ フォルダの行（構成図） |  | 03 タスク3 L332 → 1章（構成図：`_log/req/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-805` | 要件1 | 残す:1章 | _log/req/closed/ の責務（アーカイブ済みREQの退避先） |  | 03 タスク3 L333 → 1章（構成図：`_log/req/closed/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-806` | 要件1 | 残す:1章 | _log/res/ フォルダの行（構成図） |  | 03 タスク3 L334 → 1章（構成図：`_log/res/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A1-807` | 要件1 | 残す:1章 | _log/res/closed/ の責務（アーカイブ済みRESの退避先） |  | 03 タスク3 L335 → 1章（構成図：`_log/res/closed/` の行） | PROJECT_ARCHITECTURE.md#1章 |  |  |
| `A0-001` | 要件1 | 残す:冒頭 | 資料の題（PROJECT_ARCHITECTURE.md） |  | 03 タスク1 L264 → 冒頭（題） | PROJECT_ARCHITECTURE.md#冒頭 |  |  |
| `A0-002` | 要件1 | 残す:冒頭 | 副題（OZ Vector Editor 全体仕様および実装定義書） |  | 03 タスク1 L265 → 冒頭（副題を「OZ Vector Editor 入口の地図」にした） | PROJECT_ARCHITECTURE.md#冒頭 |  |  |
| `A0-003` | 要件1 | 残す:冒頭 | 読者はこのリポジトリのコードを読めるAI |  | 03 タスク1 L266 → 冒頭（読者） | PROJECT_ARCHITECTURE.md#冒頭 |  |  |
| `A0-004` | 要件1 | 残す:冒頭 | 見出し「記載基準」 |  | 03 タスク1 L267 → 冒頭（記載基準の見出し） | PROJECT_ARCHITECTURE.md#冒頭 |  |  |
| `A0-005` | 要件1 | 残す:冒頭 | 本資料はソースを読み始めるための入口の地図。ファイルの責務・関数の中身・ファイルをまたぐ決まり・書き足す手順はソースに書いてあり直接読む |  | 03 タスク1 L268 → 冒頭（記載基準の1段落目） | PROJECT_ARCHITECTURE.md#冒頭 |  | PROJECT_ARCHITECTURE.md:10 |
| `A0-006` | 要件1 | 残す:冒頭 | 第一の目的はハルシネーション防止、第二がコンテキスト削減。第二のために第一を犠牲にしない |  | 03 タスク1 L269 → 冒頭（記載基準：第一・第二の目的） | PROJECT_ARCHITECTURE.md#冒頭 |  |  |
| `A0-007` | 要件1 | 残す:冒頭 | 書くのは層の地図・責務の持ち主・ソースの引き方の3つだけ。大きさは文字数で縛らず中身で判断する |  | 03 タスク1 L270 → 冒頭（記載基準：書くのは3つだけ） | PROJECT_ARCHITECTURE.md#冒頭 |  |  |
| `A0-008` | 要件1 | 残す:冒頭 | ソースに書くもの（責務定義・JSDoc・ファイルをまたぐ決まり・書き足す手順の置き場）。本資料・_doc/arch/には書かない |  | 03 タスク1 L271 → 冒頭（記載基準：ソースに書くもの。「本資料には書かない」にした） | PROJECT_ARCHITECTURE.md#冒頭 |  | PROJECT_ARCHITECTURE.md:7 |
| `A0-009` | 要件1 | 残す:冒頭 | 経緯（Phase・まだ変えていないこと・旧称・予定・DIR/REQ/RES参照）は書かず、今の形だけを書く。いつ・なぜ変えたかはDIR・REQ・RESとgit履歴で辿る |  | 03 タスク1 L272 → 冒頭（記載基準：経緯は書かない） | PROJECT_ARCHITECTURE.md#冒頭 |  |  |
| `A0-010` | 要件1 | 残す:冒頭 | 同じ事実は1か所にだけ書き、ほかからは参照する。ソースに書いてあることは本資料に書かない |  | 03 タスク1 L273 → 冒頭（記載基準：重複させない） | PROJECT_ARCHITECTURE.md#冒頭 |  |  |
| `A0-011` | 要件1 | 残す:冒頭 | 誤った記述は長さに関係なく直すか消す |  | 03 タスク1 L274 → 冒頭（記載基準：誤った記述は直すか消す） | PROJECT_ARCHITECTURE.md#冒頭 |  |  |
| `A0-013` | 要件1 | 残す:冒頭 | 書き足す・書き換える行はこの基準で書く |  | 03 タスク1 L275 → 冒頭（記載基準：書き足す・書き換える行はこの基準で書く） | PROJECT_ARCHITECTURE.md#冒頭 |  |  |
| `12-089` | 要件1 | 残す:冒頭 | 資料に形の式を書き写さない（同じ事実は1か所にだけ書く） |  | 03 タスク1 L276 → 書かなかった（理由：記載基準の「重複させない」の一般文に含まれる個別の例で、資料には個別に書かない。形の式を資料に写さない） | PROJECT_ARCHITECTURE.md#冒頭 |  |  |
