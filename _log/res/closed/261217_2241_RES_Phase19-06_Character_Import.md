# RES: 作業計画・作業レポート (Phase 19-06) : キャラクターの読み込み
* 参照元REQ: `./_log/req/261217_1155_REQ_Phase19-06_Character_Import.md`

## 1. 作業目的
書き出したキャラクターファイル（例 `+hero.js`）を、エディタの「開く」（両方のモードのメニュー）とファイル・フォルダのドロップ（両方のモード）で読み込み、同じ配置（並び・位置・角度・倍率・反転・表示・パーツの名前）のキャラクターに戻して、編集を続けられるようにする。キャラクターファイルかどうかはファイル名の頭の印ではなく中身（形式の識別子）で見分け、JS は実行しない。パーツは開いているプロジェクトの同じ名前のキャンバスにつなぎ（一緒に読み込んだキャンバスを優先）、見つからないパーツは「絵が無い」印で出して知らせ、後から同じ名前のキャンバスができたら、キャラクターエディタでそのキャラクターを出したときに自動でつなぐ（取り消しの1件にせず、書き出していない変更の印の有無を変えない）。キャンバスのファイルの読み込みの今までのふるまいは変えない。

## 2. アーキテクチャ設計

### 設計0：読み込みの入口の一覧（REQ 作業手順2の「最初に書くこと」）
「キャラクターファイル」は中身が本アプリのキャラクターファイルの形（`CharacterModuleExporter.readModuleText` が `'ok'` か `'unsupportedVersion'` を返す物）のファイル、「キャンバスのファイル」は作業データ（JSON）・スプライトのJS。見分けはどちらもファイル名によらず中身（`FileContentReader.readFileText`。設計5）。

| 入口 | モード | キャラクターファイル | キャンバスのファイル | 画像 | そのほかのファイル | 最後にどのモードで何が開くか |
| --- | --- | --- | --- | --- | --- | --- |
| 開く（メニュー） | ベクター | キャラクターとして読む（設計11）。同じ名前はキャラクターの文言の小窓（［上書き］［リネーム］［キャンセル］）。見つからないパーツ・捨てた要素は `#character-file-notice`。新しい版・キャラクターの保存先が使えない・保存の失敗は `#canvas-file-notice` | 今までどおり（新しいキャンバス・キャンバスの小窓・知らせ） | 「読み込めません」（`readFailed`。選ぶ小窓の `accept` は今のまま） | `readFailed`（今のまま） | キャラクターを開いたら、処理中が終わった後にキャラクターエディタへ切り替わり、そのキャラクターが開いている。キャンバスならベクターエディタのままそのキャンバス（今まで）。読めない・キャンセルは何も変えない |
| 開く（メニュー） | キャラクター | 同上（知らせはすべて `#character-file-notice`） | キャンバスを作って（ベクターの側で）開く。同じ名前はキャンバスの小窓。知らせはキャンバスの側の知らせを `#character-file-notice` へ写す | `readFailed`（写す） | `readFailed`（写す） | モードはそのまま。キャラクターなら開いたキャラクター。キャンバスならキャラクターエディタのまま、キャンバスの一覧に増え、ベクターエディタへ戻るとそのキャンバスが開いている |
| インポート（メニュー） | ベクター | キャラクターを作らずに「キャラクターのファイルのため、キャンバスへインポートできません」（`characterNotImportable`。新しい版も同じ） | 今までどおり | `readFailed`（今のまま） | `readFailed`（今のまま） | ベクターエディタのまま。開いているキャンバスは変わらない |
| インポート（メニュー） | キャラクター | メニューに無い（今のまま） | 同左 | 同左 | 同左 | — |
| バラのファイルのドロップ | ベクター | キャンバスの手順を全部終えた後に、キャラクターとして読む（設計1）。同じ名前はキャラクターの文言の小窓、「残りも同じにする」はキャラクターだけで覚える。新しい版・見つからないパーツ・捨てた要素・保存できない・保存の失敗は一覧の小窓 | 今までどおり（開く） | 今までどおり（名前順の先頭1枚が下絵、ほかは「使わなかった画像」） | 「読めなかったファイル」（今まで） | 最後のキャンバスを開く（今まで）。キャラクターを1つ以上作った・上書きしたら、最後の1つを開き、処理中が終わった後にキャラクターエディタへ切り替わる |
| `Shift` を押したバラのファイルのドロップ | ベクター | 読んで中身で見分け、キャラクターを作らずに一覧の小窓の「キャンバスへはインポートできないキャラクターのファイル」（新しい版も同じ） | 今までどおり（インポート） | 今までどおり（下絵） | 「読めなかったファイル」 | ベクターエディタのまま（インポートしたキャンバス）。インポートを1つでも行ったドロップでは、フォルダから作ったキャンバス・キャラクターも開かない（作る・上書きはする。今のキャンバスの決まりと同じ） |
| バラのファイルのドロップ | キャラクター | ベクターと同じ | ベクターと同じ（ベクターの側で作り、最後の1つを開く） | 読まずに一覧の小窓の「読まなかった画像（キャラクターエディタでは下絵にしません）」（下絵にしない） | 「読めなかったファイル」 | モードはそのまま。最後のキャンバスをベクターの側で開き、キャラクターがあれば最後の1つを開く |
| `Shift` を押したバラのファイルのドロップ | キャラクター | `Shift` を見ない（上の行と同じ。帯の文言も「開く」） | 同左 | 同左 | 同左 | 同左 |
| フォルダのドロップ | ベクター | フォルダの中の `.js` を読んで中身で見分け、キャンバスの手順の後に読む（バラのファイルと同じ）。空のフォルダを残さない決まり（設計1(5)） | 今までどおり（構成ごと。フォルダはキャンバスを読む前に作る・合わせる） | 今までどおり（フォルダの中は `.js` だけを読み、ほかは黙って飛ばす） | 同左（`.js` で読めない物は「読めなかったファイル」） | バラのファイルのドロップと同じ |
| `Shift` を押したフォルダのドロップ | ベクター | フォルダは `Shift` によらず上の行と同じ（今まで。REQ 要件3の読み方は5章の懸念事項） | 同左 | 同左 | 同左 | 同左（バラのファイルを `Shift` でインポートしたときは開かない） |
| フォルダのドロップ（`Shift` の有無によらない） | キャラクター | ベクターと同じ | ベクターと同じ | 黙って飛ばす（今のフォルダの決まりのまま） | 同左 | バラのファイルのドロップ（キャラクター）と同じ |

*   ブラウザに保存できない状態：キャンバスの側が `'unavailable'`（`canManage` が偽）のときは、今までどおり「開く」は押せず、ドロップの開く・フォルダの中の `.js` は読まずに「ブラウザに保存できないため開けなかったファイル」（キャラクターファイルも中身を読まないのでここに入る）。キャラクターの保存先だけが使えない（`characterLibrary.getState().canManage` が偽）ときは、キャンバスは今までどおり読み、キャラクターファイルは「開く」なら `characterUnavailable` の知らせ、ドロップなら「ブラウザに保存できないため開けなかったファイル」。
*   読めないキャラクターファイル：宣言の行が無い・JSON として読めない・識別子が違う・版が整数でないか1未満・`parts` が配列でない物は、キャラクターとして扱わず、今のキャンバスの判別の失敗（`readFailed`・「読めなかったファイル」。文言も警告も今と同じ）になる。今より新しい版は、キャラクターを作らず「新しい版のため読めません」の知らせ（開く：`characterVersionUnsupported`、ドロップ：一覧の「新しい版のため読めなかったキャラクターのファイル」）。
*   モードの切り替えは、処理中（`CanvasFileOperations` の `busy`）が終わった後でないと `canSwitchEditorMode` が断るので、`CanvasFileOperations` が `openFile`・`importDrop` の処理中を終えた直後に `CharacterImporter.showOpenedCharacter()` を呼び、その操作でキャラクターを開いていたときだけ切り替える（設計11・13・15）。

### 設計1：読む順とつなぎ方（REQ 作業手順2の「次に書くこと」）

#### (1) ドロップの読む順（`CanvasDropImporter.run`。今の手順1〜8に、キャラクターの段を足す）
| 順 | 手順 | 今との違い |
| --- | --- | --- |
| 1 | バラのファイルの数の確認 | 変えない（`isImport` は渡された `shiftKey`。キャラクターエディタでは `FileDropWiring` が偽で渡す） |
| 2 | 落としたフォルダの中身を読む | 変えない |
| 3 | 入れる先を1回求める。キャラクターの口があるときだけ、入れる先の属するプロジェクトの今のフォルダの識別子を控える（`describeContainer(入れる先).rows` のフォルダの行。作ったフォルダの見分け用） | 控えを足す |
| 4 | `planDropImport`（`isCharacterMode` を足す。キャラクターエディタでは画像を下絵にせず `characterModeImages` へ） | 引数を足す |
| 5 | 手順を順に行う。`folder`：今までどおり（作ったフォルダを控える）。`canvas`：読む → 中身がキャラクター（`'character'`・`'newerCharacter'`）なら作らずに控え（新しい版は一覧へ）、親のフォルダを控える → キャンバスなら今までどおり作る・上書きする（作れた・上書けたキャンバスを「一緒に読み込んだキャンバス」として、ファイルから求めた名前と識別子で控える。作ったときは親のフォルダを「キャンバスが入った」と控える）。`import`：中身がキャラクターなら「キャンバスへはインポートできない」、ほかは今までどおり | キャラクターを控える・控えを足す |
| 5.1 | 空のフォルダの片付け（下の(5)） | 足す |
| 6 | 最後のキャンバスを開く（インポートを1つも行っていないときだけ） | 変えない |
| 6.1 | 控えたキャラクターを控えた順（手順の順＝フォルダ（名前順）→ バラのファイル（名前順））に `characterImporter.importCharacter` で作る・上書きする（開かない）。この順の決まり（キャラクターと分かったファイルは、キャンバスの手順の後で、手順の順に読む）の持ち主は `CanvasDropRules.planDropImport`（`DropPlan`）の JSDoc で（設計14）、`CanvasDropImporter.run` はそれに従うだけ。つなぎ先は(2)、名前のぶつかりは(3)、失敗は(4) | 足す |
| 6.2 | 作った・上書きしたキャラクターがあり、インポートを1つも行っていなければ、最後の1つを `characterImporter.openImported` で開く | 足す |
| 7 | 下絵（キャラクターエディタでは下絵にする1枚が無い） | 変えない |
| 8 | 一覧の小窓（新しい区分を足す。設計14） | 区分を足す |
| 9 | （`CanvasFileOperations.importDrop` が処理中を終えた後）`showOpenedCharacter()`：6.2 で開いていればキャラクターエディタへ切り替える | 足す |

*   キャンバスを先に読み、キャラクターを後に読む理由：パーツのつなぎ先に、同じドロップで読み込んだキャンバス（リネーム・上書き・キャンセルの答えを当てた後の物）を使うため（この理由も `planDropImport` の JSDoc に書く）。ファイルの中身は手順5で1回だけ読み、キャラクターの分は読んだデータを控えて手順6.1で使う（2回読まない）。
*   開く（メニュー）は1つのファイルなので、読む → 中身がキャラクターなら `CharacterFileOperations.openCharacterFile`（作る・上書きする → 開く → 知らせ）→ 処理中を終えた後に `showOpenedCharacter()`。一緒に読み込んだキャンバスは無い。

#### (2) パーツのつなぎ先（`CharacterCanvasRules.resolveImportedPartLinks`。比べ方は `toCanvasNameKey`、フォルダの場所は問わない）
パーツごとに、ファイルの `canvasName` の比べ方の元で次の順に探し、最初に見つかった物につなぐ（つなぐパーツの `canvasName` の控えは、つなぐキャンバスの今の名前にする）。

| 同じ名前のキャンバスのファイルを同じドロップで読んだときの答え | つなぐ先 |
| --- | --- |
| ぶつからずに作った | 作ったキャンバス |
| ［上書き］（前からある場所のまま中身が替わる） | 上書きしたキャンバス（前からある識別子） |
| ［リネーム］（欄に入れた名前・「残りも同じにする」の番号付きの名前） | リネームして作ったキャンバス（ファイルから求めた名前で控えてあるので、名前が替わっても読み込んだほうにつながる） |
| ［キャンセル］・リネームの欄のキャンセル | 開いているプロジェクトに前からある同じ名前のキャンバス（無ければ「絵が無い」） |
| 読めなかった・作れなかった・保存できなかった | 同上 |
| 同じドロップで読んでいない（開く（メニュー）を含む） | 開いているプロジェクトの同じ名前のキャンバス（一覧の行の並びで最初の物。無ければ「絵が無い」） |

*   「一緒に読み込んだキャンバス」は、作れた・上書けたキャンバスの `{ fileCanvasName（ファイルから求めた名前。リネームの前）, id }` の並び。同じ比べ方の元のファイルが2つ以上あれば、後に読んだ物を使う。その識別子が開いているプロジェクトのキャンバスに無ければ使わない（防御）。
*   見つからないパーツ（「絵が無い」）：`canvasName` はファイルの値のまま、`canvasId` はどのキャンバスも指さない値（パーツの識別子と同じ採り方の新しい値。設計9）。開いたときに「見つからないパーツがあります：〈名前、…〉」（開く：`characterReadIncomplete`、ドロップ：一覧の「見つからないパーツがあるキャラクターのファイル」）。名前はパーツの名前、無ければ `canvasName`。
*   後からつなぐ（`CharacterCanvasRules.linkMissingParts`。設計10）：元のキャンバスの識別子が一覧（全プロジェクトの `canvases`）に無いパーツだけを、開いているプロジェクトの同じ名前のキャンバスにつなぐ。キャラクターエディタで開いているキャラクターを出しているときだけ。

#### (3) キャラクターの名前のぶつかり（`CharacterImporter.importCharacter`。照会は `CharacterLibrary.checkNewCharacterName`）
| 答え | すること | 書き出していない変更の印 |
| --- | --- | --- |
| ぶつからない | ファイルから求めた名前（`toCharacterName`。拡張子と頭の `+` を1つ除く）で作る | 付けない（作った直後の中身を控える） |
| ［上書き］ | 前からあるキャラクター（識別子・名前・プロジェクトはそのまま）の中身を入れ替える。開いているキャラクターなら取り消しの履歴を空にする | 付けない |
| ［リネーム］ | 開く：欄（`promptCharacterName(suggestion)`）の名前で、もう一度確かめ直す。ドロップの「残りも同じにする」：2つ目から欄を出さず `suggestion` | 付く（キャンバスと同じ。ファイルから求めた名前と作った名前が違う） |
| ［キャンセル］・欄のキャンセル・小窓の例外 | 作らない（知らせない） | — |

*   ドロップの「残りも同じにする」はキャラクターだけで覚える（`remembered` をキャンバスと別に持つ）。✓を出すのは、後にまだキャラクターの控えがあるとき。

#### (4) 途中で失敗したとき
| 場面 | 扱い |
| --- | --- |
| キャンバスを読んだ後で、キャラクターの記録の書き込みに失敗した | 読めたキャンバスは残る。キャラクターは作らない（`CharacterLibrary` の `'writeFailed'`）。開く：`characterOpenFailed`、ドロップ：一覧の「保存できなかったファイル」。残りのキャラクターは続ける |
| 上書きの書き込みに失敗した | メモリの中身は新しいまま（名前の変更と同じく `'writeFailed'` で書き直す）。上書けた扱い |
| 作れたが開けなかった（確定の失敗など） | キャラクターは一覧に残る。開く：`characterOpenFailed`。モードは切り替えない |
| キャラクターの保存先が使えない・一覧の読み込み中・処理中 | 作らない。使えない：`characterUnavailable`／「ブラウザに保存できないため開けなかったファイル」、読み込み中・処理中：`characterOpenFailed`／「保存できなかったファイル」 |
| 予期しない例外 | `console.warn` して、そのファイルを「保存できなかったファイル」（ドロップ）・`characterOpenFailed`（開く）にし、残りを続ける（reject しない） |
| 空のフォルダの片付けの失敗 | `console.warn` だけ（フォルダが残る） |
| 印の控えの失敗 | `console.warn` だけ（印が付いたまま） |

#### (5) 空のフォルダを残さない決まり（`CanvasDropRules.planEmptyFolderRemoval`）
*   当てるのは、落としたフォルダ（一番上。`parentFolderIndex` が `null` の `folder` の手順）の直下に、中身がキャラクターファイル（新しい版を含む）のファイルがあったときだけ。キャラクターの無いフォルダのドロップは今までと変わらない（片付けない）。
*   そのフォルダの木のうち、このドロップで作った（手順3の控えに無かった）フォルダで、その下（自分と子孫）にこのドロップでキャンバスを作っていない物を消す（上書きしたキャンバスは前からある場所にあるので数えない）。消すのは一番上の物だけ（`deleteNode` が中身ごと消す）。合わせた（前からある）フォルダは消さない。
*   一式を同じプロジェクトに読み直し、パーツが全部［上書き］になったときは、包みのフォルダ（`YYMMDD_HHMM_〈名前〉`）がまるごと消える。プロジェクトのzipを解凍したフォルダも同じ決まりで、キャンバスを作らなかったフォルダだけが消える。

### 設計2：キャラクターの名前（`js/io/DocumentFileIO.js` 更新）
*   `toCharacterName(fileName)`（新規）：`toCanvasName(fileName)`（末尾の拡張子を1回除く）の結果が `CHARACTER_MODULE_FILE_PREFIX` で始まれば、その1文字分を1回だけ除いて返す。例：`+hero.js` → `hero`、`+hero (2).js` → `hero (2)`、`hero.js` → `hero`、`++a.js` → `+a`、文字列でない → `''`。前後の空白・文字数・空のときの名前は `CharacterLibrary`（`normalizeName`・`nextCharacterName`）が決める（`toCanvasName` と同じ分け方）。頭の印の文字は定数だけを使い、`+` をもう一度書かない。キャラクターファイルかどうかの見分けには使わない（中身で見分ける。JSDoc に書く）。
*   クラスの JSDoc（キャラクターファイルの名前の持ち主の段）と先頭の責務定義（「ファイル名…とキャンバス名の変換」に「キャラクター名」を足す。3行以内のまま）を直す。

### 設計3：キャラクターファイルの取り出しと読み取り（`js/io/CharacterModuleExporter.js` 更新）
*   `static extractCharacterDataText(moduleText)`（新規）→ `string|null`：`CodeExporter.extractSpriteDataText` と同じ手順（文字列でなければ `null` → 改行コードを `\n` へ → 行頭の `CHARACTER_DATA_DECLARATION_START`（テキストの先頭、または `\n` の直後の最初の出現）→ その直後から最初の `CHARACTER_DATA_DECLARATION_END`＋改行まで）。JS を実行せず（`import`・`eval`・`Function` を使わない）、`JSON.parse` もしない。例外を投げない。この手順が正しい理由（`JSON.stringify` の出力は文字列の中に生の改行を含まない・先頭のコメントに宣言の開始で始まる行を置かない）を JSDoc に書く。
*   typedef `CharacterModuleReadPart`：`{ canvasName: string, values: {name, visible, x, y, rotation, scaleX, scaleY, flipX, flipY} }`（`values` はファイルの値のまま。意味・範囲・既定の値は `io/CharacterSerializer` の `readFilePart` が決める）。typedef `CharacterModuleReadResult`：`{ status: 'notCharacter' }` ｜ `{ status: 'unsupportedVersion', formatVersion: number }` ｜ `{ status: 'ok', parts: CharacterModuleReadPart[], droppedCount: number }`。形の持ち主はこのファイル。
*   `static readModuleText(moduleText)`（新規）→ `CharacterModuleReadResult`：`extractCharacterDataText` → `null`・`JSON.parse` の失敗・プレーンなオブジェクトでない・`format` が `CHARACTER_MODULE_FORMAT` でない・`formatVersion` が整数でないか1未満・`parts` が配列でない → `'notCharacter'`／`formatVersion` が `CHARACTER_MODULE_FORMAT_VERSION` より大きい → `'unsupportedVersion'`（`parts` は見ない）／ほか → `'ok'`（要素ごとに `#fromDataPart`、`null` の数が `droppedCount`）。最上位・`parts[]` の知らないキーは無視。例外を投げず、警告を出さず（警告は呼ぶ側の `FileContentReader`）、引数を書き換えない。
*   `static #fromDataPart(element)`（新規）：プレーンなオブジェクトで `canvasName` が空でない文字列なら `{ canvasName, values: { name, visible, x, y, rotation, scaleX, scaleY, flipX, flipY } }`（この9つのキーだけを読む。`sprite`・`spriteBounds` は描くための値で読まない）。ほかは `null`（パーツとして読めない要素）。`#toDataPart` と対になる、データのキーを読む所（キーを足すときは両方を直すことを両方の JSDoc に書く）。
*   定数・JSDoc の直し：`CHARACTER_DATA_DECLARATION_START`（「取り出す口はこのファイルに無い…」を「組み立て（`toModuleText`）と取り出し（`extractCharacterDataText`）の両方が使う。宣言の行の形を変えるときは、組み立てと取り出しとテストを一緒に直す」に）・`CHARACTER_DATA_DECLARATION_END`（同じく両方が使う。取り出しでは、これに改行が続く位置を終わりとする）・`toModuleText`（「取り出す側」を `extractCharacterDataText` と書く）・`CHARACTER_MODULE_FORMAT_VERSION`（版を上げる手順の2を「`readModuleText` に旧版の直しを足す」に、データのキーを足すときに直す所に `#fromDataPart` を足す）・クラスの JSDoc（呼び出し元に `FileContentReader`（`readModuleText`）を足す）。先頭の責務定義に「テキストからデータを取り出して読むこと（JS は実行しない）」を足す（3行以内のまま）。書き出しの形式（テキスト・キー・版）は変えない。

### 設計4：ファイルから読んだパーツの値（`js/io/CharacterSerializer.js` 更新）と、書き足す所の一覧
*   `export function readFilePart({ id, canvasId, canvasName, values })` → `CharacterPart|null`：`{ id, canvasId, canvasName, name: values.name, visible: values.visible, x: values.x, y: values.y, rotation: values.rotation, scaleX: values.scaleX, scaleY: values.scaleY, flipX: values.flipX, flipY: values.flipY }` を作り（知らないキーを入れない）、`readPart` で読む（範囲の外の角度・倍率は範囲へ、壊れた値は既定の値へ。範囲・既定の値を別に持たない）。`values` がプレーンなオブジェクトでなければ空のオブジェクトとして扱う。`id`・`canvasId` が空でない文字列でなければ `null`（呼ぶ側は空でない値を渡す）。この直しは知らせない（保存したキャラクターを読むときと同じ扱い）ことを JSDoc に書く。引数を書き換えない。
*   JSDoc の直し：`CharacterPart` の「パーツを新しく作る所は`createPart`だけ」に、ファイルから読んだ値で作る `readFilePart` を足す。`createPart` の JSDoc の「新しいパーツを作る所はここだけ」を「既定の値で新しいパーツを作る所はここだけ（ファイルから読んだ値で作るのは `readFilePart`）」に、「キーと既定の値の持ち主はここと`readPart`だけ」を、既定の値とキーを分けて「既定の値の持ち主はここと`readPart`だけ。キーを並べる所はここ・`readPart`・`readFilePart`（`readFilePart` はキーを並べて `readPart` で読むので既定の値を持たない）」に直す。`CHARACTER_FORMAT_VERSION` の「パーツの値のキーを足す手順」の括弧「（キーと既定の値の持ち主はこの2つだけ）」も同じく分けて「（既定の値の持ち主は`createPart`と`readPart`だけ。キーを並べる所は`createPart`・`readPart`・`readFilePart`）」に直し、その手順に `readFilePart` に足すこと（`readPart` を通るので既定の値は書かない）と、キャラクターファイルに書くなら `io/CharacterModuleExporter` の `#toDataPart` と `#fromDataPart` の両方に足すことを足す。
*   `js/core/CharacterPartRules.js` の `computePartTransform` の「変換の種類（値）を足すときの書き足す所」に、`io/CharacterSerializer` の `readFilePart` と `io/CharacterModuleExporter` の `#fromDataPart`（キャラクターファイルから読むキー）を足す（JSDoc だけ）。

### 設計5：中身での判別（`js/io/FileContentReader.js` 更新）
*   typedef `FileReadResult`：`{ kind: 'canvas', result: DeserializeResult }` ｜ `{ kind: 'character', result: CharacterModuleReadResult（status は 'ok' か 'unsupportedVersion'） }`。
*   `static readFileText(text)`（新規）→ `FileReadResult`。例外を投げない。判別の順（今の順を変えず、最後に1つ足す）：
    1.  `JSON.parse(text)` が成功 → `{ kind: 'canvas', result: DocumentSerializer.deserialize(値) }`（今の「JSONから」）。
    2.  失敗し、`CodeExporter.extractSpriteDataText(text)` が `null` でない → `{ kind: 'canvas', result: #deserializeFromModule(text) }`（今の「JSから」）。
    3.  スプライトのデータが無ければ `CharacterModuleExporter.readModuleText(text)`：`'ok'`・`'unsupportedVersion'` → `{ kind: 'character', result }`（`'unsupportedVersion'` は `console.warn` を1回）。`'notCharacter'` → `{ kind: 'canvas', result: #deserializeFromModule(text) }`（今と同じ失敗の結果・警告・文）。
*   キャラクターの判別をスプライトの後に置く理由：キャンバスのファイルの判別の結果を1つも変えないため（スプライトのJSと作業データは今と同じ経路を通り、宣言の行の無いテキストだけが新しい判別を通る）。
*   `deserializeFromText` は変えない（`tools/check-ozve.js` とテストが使う。キャラクターファイルは今までどおり読み込み不可）。`readFileText` の手順1・2の結果は `deserializeFromText` と同じであることを JSDoc に書く。
*   クラスの JSDoc（■ 判別の順序に4を足す・識別子と形式の持ち主の並びに `CharacterModuleExporter` を足す・呼び出し元を「`CanvasFileOperations`（`readFileText`）、`tools/check-ozve`（`deserializeFromText`）」に）と先頭の責務定義（キャラクターファイルの判別を足す。3行以内のまま）を直す。import に `CharacterModuleExporter` を足す（`io/ → io/`）。

### 設計6：つなぎ方の規則（`js/edit/CharacterCanvasRules.js` 更新。状態を持たない関数）
*   `resolveImportedPartLinks({ canvasNames, loadedCanvases, projectCanvases, toNameKey })` → `Array<{id: string, name: string}|null>`（`canvasNames` と同じ長さ・同じ順）：設計1(2)の順。`loadedCanvases` は `{fileCanvasName, id}` の並び（後の物を優先）、`projectCanvases` は開いているプロジェクトのキャンバス `{id, name}`（一覧の行の並び）。読み込んだ物は `projectCanvases` にある識別子だけを使い、名前は `projectCanvases` の今の名前。見つからなければ `null`。引数を書き換えない。
*   `linkMissingParts({ parts, canvasIds, projectCanvases, toNameKey })` → 並び：`canvasIds`（一覧の全部のキャンバスの識別子。`Set` か配列）に `canvasId` が無いパーツだけ、`projectCanvases` で `toNameKey(part.canvasName)` が同じ最初の物を探し、あれば `{...part, canvasId, canvasName: その今の名前}`。1つも変わらなければ同じ配列、変われば新しい配列（変わったパーツだけ新しいオブジェクト）。`syncPartCanvasNames` と同じ形。
*   先頭の責務定義に「パーツのつなぎ先の決め方（ファイルから読んだパーツ・絵が無いパーツ）」を足す（3行以内のまま。import は `CanvasTreeRules` だけ、は変えない）。パーツの形は型参照せず、読む項目だけを書く（今の形）。

### 設計7：印の有無を変えない控えの付け直し（`CharacterMarkRules`・`CharacterExportMarks` 更新）
*   手当ての仕方の決定：**指紋の比べ方は変えず、`CharacterExportMarks` に、自動の書き直しの前後で印の有無を保つ口 `keepMarks` を足す**。理由：指紋（名前と `parts`。`canvasId`・`canvasName` を含む）を変えると、前の作業で決めた付く・外れる条件（キャンバスの名前を変える・取り消して書き出した時点に戻る、など）を全部確かめ直す必要があり、`canvasId` を比べから外すと「名前は同じで別のキャンバスへつながった」ことを区別できなくなるため。`markExported` で付け直す形も考えたが、つなぐ前に印があったキャラクターの印を外してしまうので採らない（`keepMarks` は印があったときは控えを変えない）。
*   `CharacterMarkRules.carryExportedFingerprint({ exported, before, after })` → `string|undefined`（新しい控え。`undefined` は控えを消す）：`exported`（今の控え。無ければ `undefined`）・`before`・`after`（書き直しの前後の指紋）の表：控えが無い → `undefined`（印のまま）／控え＝`before`（印が無かった）→ `after`（印が無いまま）／控え≠`before`（印があった）→ 控え＝`after` なら `undefined`（印を残すため消す）、ほかは `exported` のまま。表の形の JSDoc にする。
*   `CharacterExportMarks.isLoaded()`（新規）：控えを読み終えたか。`keepMarks(changes)`（新規）→ `boolean`（控えを変えたか）：`changes` は `{ id, name, before, after }`（`before`・`after` は書き直しの前後の中身）の並び。読み終える前は何もせず `false`（つなぐ前の印の有無が分からないため。呼ぶ側は `isLoaded()` が真のときだけ呼ぶ）。指紋は `toExportFingerprint` で求め、`carryExportedFingerprint` の結果で控えを置き換える・消す。変えたら保存先へ全体を書き（`markExported` と同じ鎖・待たない・失敗は `console.warn`）、通知する。控えの絞り込み（今ある記録だけ）はしない（一覧の読み込み中に呼ばれても控えを消さないため）。クラスの JSDoc に「■ 自動の書き直し」として決まりを書く。

### 設計8：キャラクターの一覧の口（`js/edit/CharacterLibrary.js` 更新）
*   `checkNewCharacterName(rawName)`（新規・照会。状態を変えず知らせも立てない）→ `{ name, conflict: {id, name}|null, projectName, suggestion: string|null }`：入っているプロジェクト（`#enteredProjectId`）で、`name` は `normalizeName(rawName)`（空なら `nextCharacterName`）、`conflict` は `findCharacterNameConflict`、`suggestion` はぶつかるときだけ `suggestNumberedName`（`CanvasNameRules`）。`CanvasLibrary.checkNewCanvasName` と同じ形。
*   `createCharacterFromFile(rawName, document)`（新規）→ `Promise<string|null>`：開かずに作る。受理は `#canAcceptManage`（`createCharacter` と同じ）。名前は上と同じ決め方で、ぶつかる名前は作らず `null`（呼ぶ側が先に確かめる前提の防御）。`#isBusy` で直列化し、`putRecord` が書けてからメモリへ入れて識別子を返す（失敗は `'writeFailed'` で `null`）。プロジェクトは受理したときの `#enteredProjectId`。開いているキャラクターは替えない。`document` は解釈せずそのまま持つ。
*   `overwriteCharacterFromFile(id, document)`（新規）→ `Promise<boolean>`：前からあるキャラクターの中身を入れ替える（識別子・名前・プロジェクトはそのまま）。受理は `#canAcceptManage` と、`id` が消している途中でない記録であること。`#isBusy` で直列化し、メモリの `document` を替えてから `#launchWrite(id, true)` を待つ。書き込みの失敗でもメモリは新しいまま（`'writeFailed'` で書き直す）で `true`。開いているキャラクターの履歴は空にしない（呼ぶ側が `CharacterPartEditor.handleDocumentReplaced` を呼ぶ）。
*   クラスの JSDoc の「■ 手順の順序」に、ファイルから作る・上書きする手順と受理を足す。import に `CanvasNameRules` の `suggestNumberedName` を足す（今の組の中）。先頭の責務定義に「ファイルから読んだ中身で作る・上書きする」を足す（3行以内のまま）。

### 設計9：パーツの変更の口（`js/edit/CharacterPartEditor.js` 更新）
*   `createPartIdIssuer()`（新規）→ `() => string`：呼ぶたびに、これまでに出した物と重ならない新しいパーツの識別子を返す関数（`#issuePartId` を使う。識別子の形式はこのクラスに閉じたまま）。使い手は `CharacterImporter`（ファイルから読んだパーツの識別子と、見つからないパーツの、どのキャンバスも指さない `canvasId`）。後者に使ってよい理由（パーツの識別子とキャンバスの識別子は採る所も形も別で、重ならない。つなぐ判定は一覧に識別子があるかだけを見る）を JSDoc に書く。
*   `handleDocumentReplaced()`（新規）：開いているキャラクターの中身が外から入れ替わったとき（ファイルからの上書き）に呼ぶ。キャラクターを替えたときと同じく、引いている途中・選択・履歴を捨てて通知する。
*   `linkMissingParts({ projectCanvases, toNameKey })`（新規）→ `{ characterId, before, after }|null`：`canPlace()` が `null`・開いている中身が無い・一覧が読み込み中なら `null`。一覧の全部のキャンバス（`#readCanvasState().canvases`）に元のキャンバスが無いパーツが無ければ `null`（`projectCanvases()` を呼ばない）。`CharacterCanvasRules.linkMissingParts` を当て、変わったら `updateOpenDocument`（履歴に積まない。`syncCanvasNames` と同じ扱い）して通知し、前後の中身を返す。`projectCanvases` は関数（要るときだけ求めるため）。
*   クラスの JSDoc の「■ 履歴」に「絵が無いパーツのつなぎ（`linkMissingParts`）は履歴に積まない」と、ファイルからの上書きで履歴を空にすることを足す。先頭の責務定義に「絵が無いパーツのつなぎ」を足す（3行以内のまま）。

### 設計10：後からつなぐ手順と照会（`js/edit/CharacterCanvasLink.js` 更新）
*   `listProjectCanvases()`（新規・照会）→ `Array<{id, name}>`：開いているプロジェクトの全部の行（`#listAllRows()`）のうちキャンバスの行を、行の並びで返す。
*   依存を足す（どれも任意。無ければ `linkMissingParts` は何もしない）：`partEditor`（`linkMissingParts`）・`marks`（`isLoaded`・`keepMarks`）・`toNameKey`・`isShown`（キャラクターエディタを出しているか）。
*   `linkMissingParts()`（新規）→ `boolean`：依存が無い・`isShown()` が偽・`marks.isLoaded()` が偽・つないでいる途中（入れ子の通知）なら何もせず `false`。`partEditor.linkMissingParts({ projectCanvases: () => this.listProjectCanvases(), toNameKey })` が変えたら、`marks.keepMarks([{ id, name: characterLibrary.getState().openCharacterName, before, after }])`。呼ぶきっかけは `main.js` の購読（キャンバスの一覧・キャラクターの一覧・パーツの中身・モード・印の控えの変化。設計18）。決まり（キャラクターエディタで出したときだけ・取り消しの1件にしない・印の有無を変えない・控えを読み終えるまでつながない理由）をクラスの JSDoc に書く。
*   依存の型の JSDoc（`#characterLibrary` の `getState` を使うこと）と先頭の責務定義（「絵が無いパーツを後からつなぐ手順」を足す。3行以内のまま。import は `CharacterCanvasRules` だけ、は変えない）を直す。

### 設計11：キャラクターファイルの読み込みの手順（`js/edit/CharacterImporter.js` 新規）
*   先頭の責務定義：キャラクターファイルから読んだデータで、キャラクターを作る・上書きする手順（名前の決め方とぶつかり・パーツのつなぎ先と見つからないパーツ・パーツの値の読み取り・印の控え）と、読み込んだキャラクターを開いて処理中の後にキャラクターエディタを出す手順を担う。DOM・形式を知らず、import は `CharacterCanvasRules` だけ（ほかは注入）。
*   依存（注入）：`characterLibrary`（`getState`・`checkNewCharacterName`・`createCharacterFromFile`・`overwriteCharacterFromFile`・`openCharacter`・`listDocuments`）、`canvasLink`（`listProjectCanvases`）、`partEditor`（`createPartIdIssuer`・`syncCanvasNames`・`handleDocumentReplaced`）、`marks`（`markExported`）、`fileIO`（`toCharacterName`）、`toNameKey`、`readFilePart`・`createEmptyDocument`（`CharacterSerializer`）、`switchToCharacter`（`EditorModeWiring.switchTo` を包んだ物）。
*   `async importCharacter({ fileName, read, loadedCanvases = [], resolveConflict })` → `CharacterImportOutcome`（reject しない）：
    1.  `characterLibrary.getState()`：`canManage` が偽 → `{status: 'unavailable'}`、`loading`・`busy` → `{status: 'saveFailed'}`。
    2.  `fileCharacterName = fileIO.toCharacterName(fileName)`、`check = checkNewCharacterName(fileCharacterName)`、`nameFromFile = check.name`。
    3.  ぶつかる間：`resolved = await resolveConflict(check)`（例外は `'cancel'`）。`'overwrite'` → 上書きへ、`'rename'`（`name`）→ `check = checkNewCharacterName(name)` で確かめ直す、`'cancel'` → `{status: 'canceled'}`。
    4.  中身を組み立てる（名前が決まった後。設計1(2)）：`links = resolveImportedPartLinks({ canvasNames: read.parts の canvasName, loadedCanvases, projectCanvases: canvasLink.listProjectCanvases(), toNameKey })`、`issue = partEditor.createPartIdIssuer()`、パーツごとに `readFilePart({ id: issue(), canvasId: links[i] ? links[i].id : issue(), canvasName: links[i] ? links[i].name : read の canvasName, values })`、`document = { ...createEmptyDocument(), parts }`。見つからないパーツの名前（`name ?? canvasName`）を並びの順に集める。
    5.  作る：`id = await createCharacterFromFile(check.name, document)`（`null` → 今の `canManage` が偽なら `'unavailable'`、ほかは `'saveFailed'`）。上書き：`await overwriteCharacterFromFile(conflict.id, document)`（偽 → `'saveFailed'`）、それが開いているキャラクターなら `partEditor.handleDocumentReplaced()`。
    6.  印：上書きしたとき、または作った名前が `nameFromFile` と同じとき、`partEditor.syncCanvasNames()` の後に（名前の控えの書き直しが済んだ状態で）、`loading` が偽なら `listDocuments()` のその記録で `marks.markExported([記録])`（例外は `console.warn`）。リネームしたときは控えない（印が付く）。
    7.  `{ status: 'imported', id, name, overwritten, missingPartNames, droppedCount: read.droppedCount }`。予期しない例外は `console.warn` して `'saveFailed'`。
    *   `resolveConflict(check)` の約束：`Promise<{action: 'overwrite'}|{action: 'rename', name: string}|{action: 'cancel'}>`。小窓・欄は呼ぶ側（開く：`CharacterFileOperations`、ドロップ：`CanvasDropImporter`）が持つ。
*   `async openImported(id)` → `boolean`：開いているキャラクターなら開かずに真、ほかは `characterLibrary.openCharacter(id)`（例外は偽）。真なら「出す予定」（`#showPending`）を立てる。`CharacterLibrary` の `openCharacter` を直接呼び、`CharacterFileOperations` の受け口（ファイル操作の処理中は `openCharacter` を断る）を通さない。理由（この呼び出しは `CanvasFileOperations` の `openFile`・`importDrop` の処理中に走るので、受け口を通すと必ず断られる。処理中の受理は呼ぶ側の `CanvasFileOperations` で済んでいる）を `openImported` の JSDoc に書く。
*   `showOpenedCharacter()` → `boolean`：出す予定が無ければ何もせず偽。あれば下ろして `switchToCharacter()`（例外は `console.warn`。今キャラクターエディタなら何も起きない）。呼ぶのは `CanvasFileOperations` が `openFile`・`importDrop` の処理中を終えた直後だけ（処理中は `canSwitchEditorMode` が断るため。理由を JSDoc に書く）。
*   typedef `CharacterImportOutcome`：`{status: 'imported', id, name, overwritten, missingPartNames, droppedCount}` ｜ `{status: 'canceled'}` ｜ `{status: 'unavailable'}` ｜ `{status: 'saveFailed'}`。`read` の形の持ち主は `io/CharacterModuleExporter` の `CharacterModuleReadResult`（型参照してよい。`edit/ → io/` のフォルダの向き）。`values` は解釈せずに `readFilePart` へ渡す。

### 設計12：キャラクターのファイル操作（`js/edit/CharacterFileOperations.js` 更新）
*   依存を足す：`importer`（`importCharacter`・`openImported`）・`askNameConflict`（`CanvasNameConflictDialog.ask`）・`promptCharacterName`（`CharacterPalette.promptCharacterName`）。`canvasFileOperations` に `openFile` を使うことを足す。
*   `openCharacterFile({ fileName, read })`（新規）→ `Promise<'opened'|'canceled'|'unavailable'|'failed'>`（reject しない）：`CanvasFileOperations.openFile` の処理中から呼ばれる口（受理は呼ぶ側で済んでいるので、ここでは見ない）。`importer.importCharacter({ fileName, read, loadedCanvases: [], resolveConflict })` → `'imported'` なら `importer.openImported(id)`（偽なら `'failed'`）→ 見つからないパーツか捨てた要素があれば知らせ `characterReadIncomplete`（`missingPartNames`・`droppedCount`。開いた後に立てるので、開いているキャラクターが替わったときの消去で消えない）→ `'opened'`。`resolveConflict` は `askNameConflict({ projectName, canvasName: conflict.name, itemKind: 'character' })`（例外は `'cancel'`）→ `'overwrite'`／`'rename'` は `promptCharacterName(suggestion)`（文字列でなければ `'cancel'`）／ほかは `'cancel'`。
*   `openFile(file)`（新規）→ `Promise<boolean>`：キャラクターエディタの「開く」の受け口。受理は合成後の `loading`・`busy` が偽。受理したら知らせを消し、前の `canvasFileOperations.getState().fileNotice` を控えて `await canvasFileOperations.openFile(file)`（例外は偽）、後の知らせが前と別のオブジェクトで種類が `readFailed`・`partialRead`・`characterVersionUnsupported`・`characterUnavailable`・`characterOpenFailed` なら自分の知らせへ写す（`fileName`・`skippedCount`。プロジェクトのzipの写しと同じ考え方）。
*   typedef `CharacterFileNotice` に `characterReadIncomplete`（`missingPartNames`・`droppedCount`）と写す5つ（`fileName`・`skippedCount`）を足す。`CharacterPalette` の写し（`CharacterPaletteState` の `fileNotice`・知らせの文）とそろえる。クラスの JSDoc（■ 開く・■ 知らせ・依存の制約）と先頭の責務定義（「開く（キャラクターエディタの開く・キャラクターファイルを開いたときの知らせ）」を足す。3行以内のまま。何も import しない、は変えない）を直す。

### 設計13：開く・インポート（`js/edit/CanvasFileOperations.js` 更新）
*   `#readResult(file)` を `FileContentReader.readFileText` の結果 `FileReadResult` を返す形にする（読み取りの例外は `{ kind: 'canvas', result: null }`）。ファイルの読み取りの1か所のまま。
*   `openFile`：`kind` が `'character'` なら、`'unsupportedVersion'` → 知らせ `characterVersionUnsupported`・偽。注入の `characterReader` が無い → `readFailed`・偽（今と同じ）。ある → `characterReader.openCharacterFile({ fileName, read: result })`（例外は `'failed'`）：`'opened'` → 真（キャンバスの知らせは出さない）、`'canceled'` → 偽（知らせなし）、`'unavailable'` → `characterUnavailable`、ほか → `characterOpenFailed`。`'canvas'` は今の手順のまま。`#runReadOperation` が処理中を終えた後に `#showOpenedCharacter()`（`characterReader.showOpenedCharacter()`。無ければ何もしない。例外は `console.warn`）。
*   `importFile`：`kind` が `'character'`（新しい版も）なら知らせ `characterNotImportable`・偽（図形一式に触れない）。`'canvas'` は今のまま。
*   `#readForDrop`：この段では、`'character'` は今と同じ `'unreadable'` にする（ドロップでキャラクターを読むのは設計15。途中のタスクで空のキャンバスを作らないため）。
*   `FileNotice` の typedef（このファイルと `CanvasPalette` の二重定義の両方）に `characterVersionUnsupported`・`characterUnavailable`・`characterOpenFailed`・`characterNotImportable` を足す（`fileName` を持つ）。`CanvasPalette.FILE_NOTICE_MESSAGES` に4つの文を足す：
    *   `characterVersionUnsupported`：「〈ファイル名〉 は新しい版のキャラクターのファイルのため、読み込めません。エディタを新しくしてください。」
    *   `characterUnavailable`：「ブラウザに保存できないため、〈ファイル名〉 のキャラクターを開けません。」
    *   `characterOpenFailed`：「〈ファイル名〉 のキャラクターを開けませんでした。」
    *   `characterNotImportable`：「〈ファイル名〉 はキャラクターのファイルのため、キャンバスへインポートできません（「開く」で開けます）。」
*   依存に任意の `characterReader`（`openCharacterFile`・`showOpenedCharacter`。無ければ今のまま）を足す。クラスの JSDoc（■ 開く（ファイル）・■ インポート・■ 読み込みの判定の表にキャラクターの行・依存の制約）と先頭の責務定義（キャラクターファイルを開く口へ渡すこと。3行以内・5行目までに閉じる）を直す。import は変えない（`FileContentReader` の新しい口を使うだけ）。

### 設計14：ドロップの計画と一覧の区分（`js/edit/CanvasDropRules.js`・`js/palette/DropReportDialog.js` 更新）
*   `planDropImport` に任意の `isCharacterMode`（既定は偽）：真ならバラの画像を全部 `report.characterModeImages` に入れ、`underlayFile` は `null`。`shiftKey` は渡された値のまま使う（`Shift` の意味は `FileDropRules` が決め、キャラクターエディタでは偽が来る）。ほかは今のまま。
*   読む順の決まりの持ち主を1か所に保つため、`planDropImport`（と `DropPlan` の `steps`）の JSDoc の読む順の段に「`canvas` の手順のファイルのうち、読んで中身がキャラクターファイルと分かった物は、その場では読み込まず、全部の手順（キャンバスの読み込み）の後で、手順の順に読む。理由：パーツのつなぎ先に、同じドロップで読み込んだキャンバスを使うため」を書く（手順の並びは変えない。決まりを書くだけ）。`CanvasDropImporter.run` の手順6.1はこれに従うだけで、順を別に決めない（`CanvasDropImporter` の JSDoc には「読む順は `planDropImport` の決まりに従う」とだけ書く）。
*   `DropReport` に5つの区分を足す（両方の二重定義）：`newerVersion`（`string[]`）・`notImportable`（`string[]`）・`missingParts`（`Array<{label, partNames}>`）・`droppedParts`（`Array<{label, droppedCount}>`）・`characterModeImages`（`string[]`）。`createEmptyDropReport`・`isDropReportEmpty` を直す。
*   `planEmptyFolderRemoval({ steps, createdFolderIndexes, filledFolderIndexes, characterFolderIndexes })`（新規）→ `number[]`（消すフォルダの `folderIndex`。手順の順。設計1(5)）。引数を書き換えない。
*   `DropReportDialog` の区分の表（`REPORT_SECTIONS`）に足す（並び：読めなかった → 新しい版 → インポートできない → 一部の図形 → 捨てたパーツ → 見つからないパーツ → 追加できる図形が無い → 使わなかった画像 → 読まなかった画像 → 保存できない → 保存できなかった）。見出し：「新しい版のため読めなかったキャラクターのファイル（エディタを新しくしてください）」・「キャンバスへはインポートできないキャラクターのファイル（Shiftを押さずに落とすと開けます）」・「読めないパーツを読み込まなかったキャラクターのファイル」（各行 `〈名前〉（n個）`）・「見つからないパーツがあるキャラクターのファイル」（各行 `〈名前〉（〈パーツ名〉、…）`）・「読まなかった画像（キャラクターエディタでは下絵にしません）」。行の文字の作り方を区分ごとに表に持つ（今の `partial` の特別扱いを表の値にする）。
*   `CanvasDropRules` の先頭の責務定義に、モードごとの扱いと空のフォルダの片付けの決め方を足す（3行以内のまま。import は `CanvasTreeRules` だけ、は変えない）。

### 設計15：ドロップの手順（`js/edit/CanvasDropImporter.js`・`js/edit/CanvasFileOperations.js` 更新）
*   `CanvasDropImporter` の依存に任意の `characterImporter`（`importCharacter`・`openImported`）・`promptCharacterName` を足す。無いときは今のまま（キャラクターを見分けず `'character'` も `'unreadable'`、片付けもしない）。`canvasLibrary` に `describeContainer`・`deleteNode` を使うことを足す（キャラクターの口があるときだけ呼ぶ）。
*   `DropRequest` に `isCharacterMode`、`DropReadOutcome` の `kind` に `'character'`（`character`：`CharacterModuleReadResult`（`'ok'`））・`'newerCharacter'` を足す。
*   手順は設計1(1)。状態に `existingFolderIds`・`createdFolderIndexes`・`filledFolderIndexes`・`characterFolderIndexes`・`loadedCanvases`・`characterSteps`・`rememberedCharacter`・`lastCharacterId` を足す。キャラクターの答えの当て方は `resolveConflictAnswer`（`remembered` はキャラクターの物）で、小窓は `askNameConflict({ projectName, canvasName, canApplyToRest: 後にキャラクターの控えがあるか, itemKind: 'character' })`、リネームの欄は `promptCharacterName`。結果の当て方：`'imported'` → `lastCharacterId`、見つからないパーツ → `missingParts`、捨てた要素 → `droppedParts`／`'unavailable'` → `unavailable`／`'saveFailed'`・例外 → `saveFailed`／`'canceled'` → 何もしない。
*   `CanvasFileOperations.importDrop(captured, shiftKey, options = {})`：`options.isCharacterMode` を `run` へ（`true` だけが真）。処理中を終えた後に `#showOpenedCharacter()`。`#readForDrop` は `'character'`（`'ok'`）→ `{kind: 'character', skippedCount: 0, items: [], character: result}`、`'unsupportedVersion'` → `{kind: 'newerCharacter', skippedCount: 0, items: []}`。
*   クラスの JSDoc（■ 手順・■ 決まり・■ 依存の制約）と先頭の責務定義（キャラクターの段と片付けを足す。3行以内。import は `CanvasDropRules` だけ、は変えない）を直す。`CanvasLibrary` のクラスの JSDoc の「■ 読むだけの照会」の使い手の1行に、`describeContainer` の使い手 `CanvasDropImporter`・`CharacterCanvasLink` を足す（コメントの1行だけ。今ある使い手 `CharacterCanvasLink` も載っていないため、同じ行で一緒に直す）。

### 設計16：受け口と帯（`js/core/FileDropRules.js`・`js/wiring/FileDropWiring.js`・`js/palette/FileDropBand.js` 更新）
*   `resolveFileDropMode(shiftKey, isCharacterMode = false)` → `'open'|'import'|'character'`：`isCharacterMode === true` なら `'character'`（`Shift` を見ない。決まりはこの1か所）、ほかは今のまま。
*   `FileDropWiring`：任意の依存 `isCharacterMode`（既定は常に偽）を足す。帯は `band.show(resolveFileDropMode(event.shiftKey, isCharacterMode()))`、`drop` は同じ値の `mode` で `onDrop(captured, mode === 'import', mode === 'character')`（第2引数は今の `shiftKey` と同じ意味。ベクターエディタでは今と同じ値）。受け付けるかは今のまま（`isActive` と `acceptsFileDrop`）。クラスの JSDoc（■ 判定は持たない・依存の説明）を直す。
*   `FileDropBand.show('character')`：1行目「離すと開く」、2行目「キャラクター・キャンバスのファイルとフォルダを読み込みます（画像は読みません）」（文言の表に足す）。`'open'`・`'import'` の文は変えない。

### 設計17：画面の部品（`CanvasNameConflictDialog`・`CharacterPalette`・`index.html`・メニュー）
*   `CanvasNameConflictDialog`：`ask`・`askWithApplyToRest` の引数に任意の `itemKind`（`'canvas'`（既定）｜`'character'`）。見出し（`#canvas-conflict-title`）と文を文言の表から入れる：キャンバス「同じ名前のキャンバス」・「プロジェクト「P」に同じ名前のキャンバス「N」があります。」（今と同じ）、キャラクター「同じ名前のキャラクター」・「プロジェクト「P」に同じ名前のキャラクター「N」があります。」。`canvasName` は「ぶつかった既存の物の名前」と JSDoc を直す。見出しの要素を要る要素に足す（`index.html` にある）。先頭の責務定義を「キャンバス・キャラクターの名前がぶつかったとき」に直す。
*   `CharacterPalette`：「開く」の非表示の `input type="file"`（`#character-open-file-input`。`accept` はキャンバスの「開く」と同じ）と `openFilePicker()`（`CanvasPalette` と同じ形）、注入の `onOpenFile(file)`（必須）、`promptCharacterName(initialName)`（`window.prompt('キャラクター名を入力してください', initialName)`）、`FILE_NOTICE_MESSAGES` に `characterReadIncomplete`（「見つからないパーツがあります：〈名前、…〉」（5個まで・「、ほかn個」）と「読めないパーツ（n個）を読み込みませんでした。」を「。」でつなぐ）と写す5つ（`CanvasPalette` と同じ文。両方の JSDoc に「揃えること」）。`CharacterPaletteState` の `fileNotice` の写しを直す。先頭の責務定義に「開く（ファイルを選ぶ欄）・名前の入力」を足す（3行以内のまま）。
*   `index.html`：`#character-list-panel` に `#character-open-file-input`（`hidden`）を足し、パネルの説明コメントを直す。
*   `CharacterMenuItemRules`：ファイルのメニューを 新規キャラクター・開く・（区切り）・出力（JS）・出力（キャラクター一式・zip）・開いているプロジェクトをzipで保存する・（区切り）・保存データをすべて消去する にする（「開く」は `MENU_DEFINITIONS` の `openFile` を取り出す）。押せるのは共通の判定に加えて `characterState` が読み込み中・処理中でないとき。`CHARACTER_MENU_DEFINITIONS`・`resolveCharacterMenuItemStates` の JSDoc を直す。
*   `MenuItemRules` の `openFile` の `title` を「本アプリで出力したJS（.js）、または作業ファイル（.ozve.json）を開きます（キャンバスは新しいキャンバスとして、キャラクターのファイルはキャラクターとして開きます）」に（両方のモード。判定は変えない）。

### 設計18：main.js に足す行と理由（大きいファイルに積み増さないため、生成・注入・つなぎだけ）
*   import の1行（`CharacterImporter`）：生成のため。
*   `new CanvasDropImporter` に `characterImporter`（後で宣言される `characterImporter` の `importCharacter`・`openImported` を呼ぶ2つの関数）と `promptCharacterName`（後で宣言される `characterPalette.promptCharacterName`）：ドロップでキャラクターを読むため（呼ばれるのは起動後の利用者の操作だけ）。
*   `new CanvasFileOperations` に `characterReader`（`characterFileOperations.openCharacterFile` と `characterImporter.showOpenedCharacter` を呼ぶ2つの関数）：開く（メニュー）でキャラクターを読み、処理中の後にキャラクターエディタを出すため。
*   `new FileDropWiring` の `isActive: () => editorModeState.isVector()` を `isCharacterMode: () => editorModeState.isCharacter()` に替え、`onDrop` を `(captured, shiftKey, isCharacterMode) => { void canvasFileOperations.importDrop(captured, shiftKey, { isCharacterMode }); }` に：キャラクターエディタでもドロップを受けるため。7.6.1 のコメント（「どちらも、今のモードがベクターエディタのときだけ働く」）を、下絵の貼り付けだけがベクターエディタのときだけ働く形に直す。
*   `new CharacterFileOperations` に `importer`（後で宣言される `characterImporter` を呼ぶ2つの関数）・`askNameConflict`（`canvasConflictDialog.ask`）・`promptCharacterName`（`characterPalette.promptCharacterName`）：キャラクターを開く手順と名前のぶつかり。
*   `characterCanvasLink` の生成に `partEditor`・`marks`・`toNameKey`・`isShown: () => editorModeState.isCharacter()`、その直後に `characterImporter` の生成（`switchToCharacter` は後で宣言される `editorModeWiring.switchTo(EDITOR_MODE.CHARACTER)`）と、後からつなぐ購読5行（`canvasLibrary.onChange`・`characterLibrary.onChange`・`characterPartEditor.onChange`・`editorModeState.onChange`・`characterExportMarks.onChange` → `characterCanvasLink.linkMissingParts()`。`syncCanvasNames` の購読より後に登録する）：持ち主の生成と、絵が無いパーツを後からつなぐきっかけ。
*   `CharacterPalette` の `onOpenFile: (file) => characterFileOperations.openFile(file)`、キャラクターのメニューの `commands` に `openFile: () => characterPalette.openFilePicker()`：キャラクターエディタの「開く」。
*   8.2 の先頭のコメント（持ち主・生成の順）に `CharacterImporter` を書き足す。
*   ほかの大きいファイル：`CanvasLibrary` はクラスの JSDoc の1行（設計15。コメントだけ）のほかは変えない。`CanvasPalette` に足すのは `FILE_NOTICE_MESSAGES` の4つの文と `FileNotice` の typedef の種類だけ（ベクターエディタで開く・インポートしたときの知らせの欄がこのパネルにあるため）。`InputTracker` は変えない。キャラクターエディタの判定・計算・手順はこれらに書かない。

### 要件ごとの対応
*   要件1（開く）：設計0・1(3)・2・5・8・9（上書きの履歴）・11・12・13・17・18。印：設計11の6。
*   要件2（つなぎ方）：設計1(2)・6・7・9・10・11・15。
*   要件3（ドロップ）：設計0・1(1)(5)・14・15・16・18。
*   要件4（読めないファイル）：設計3・4・5・13・14（新しい版・捨てた数・保存できない状態）。
*   要件5（自動テスト）：設計19。

### 設計19：自動テスト
*   `test/io/DocumentFileIO.test.js`（更新）：`toCharacterName`（`+hero.js`・`+hero (2).js`・`hero.js`・`++a.js`・`+hero.ozve.json`・文字列でない）。
*   `test/io/CharacterModuleExporter.read.test.js`（新規）：取り出し（組み立てたテキストから取り出して `JSON.parse` した値が、組み立てに渡した値（設計0の表のキー）と同じ・`CRLF`・宣言の行が無い・終わりの無いテキストは `null`）、`readModuleText`（往復の値・知らないキーの無視・`sprite`・`spriteBounds` を読まない・宣言の行が無い／JSON として読めない／識別子が違う／版が整数でない・0／`parts` が配列でない → `'notCharacter'`・新しい版 → `'unsupportedVersion'`・プレーンなオブジェクトでない／`canvasName` が無い・空の要素だけを数えて捨てる・壊れた値の要素は捨てない・引数を書き換えない）。テキストは `toModuleText` で組み立てて書き換えて作り、宣言の開始の文字をテストに書かない。`test/io/CharacterModuleExporter.test.js`（更新）：テストの中の取り出しの補助関数と宣言の開始の文字の定数を、新しい口 `extractCharacterDataText` に置き換える（確かめる中身は変えない）。
*   `test/io/CharacterSerializer.parts.test.js`（更新）：`readFilePart`（壊れた値・範囲の外の値（角度・倍率・反転・位置・表示・名前）が `readRecord` で読んだパーツと同じ値になる・知らないキーを持たない・`id`・`canvasId` が空なら `null`）。
*   `test/io/FileContentReader.character.test.js`（新規）：判別（作業データ・スプライトのJS（`source` 入り・無し）は今の `deserializeFromText` と同じ結果、キャラクターファイル → `'character'`、新しい版 → `'character'` の `'unsupportedVersion'` と警告1回、宣言はあるが JSON として読めない・識別子が違う → `'canvas'` の読み込み不可（今と同じ `error`）、壊れた値のキャラクター → `'ok'`）。
*   `test/edit/CharacterCanvasRules.test.js`（更新）：`resolveImportedPartLinks`（つなぎ方の表：前からある・一緒に読んだ（後の物を優先・プロジェクトに無い識別子は使わない）・リネーム（ファイルから求めた名前で引ける・今の名前が入る）・キャンセル（前からある物）・見つからない・大文字小文字と頭の `+`）、`linkMissingParts`（一覧にある物は変えない・無い物だけつなぐ・同じ配列を返す・引数を書き換えない）。
*   `test/edit/CharacterMarkRules.test.js`・`test/edit/CharacterExportMarks.test.js`（更新）：`carryExportedFingerprint` の表、`isLoaded`・`keepMarks`（読み終える前は何もしない・印が無い→無い・ある→ある（控えが後と同じになる場合も）・書き込み・通知・絞り込まない）。
*   `test/edit/CharacterLibrary.import.test.js`（新規）：`checkNewCharacterName`（正規化・空は「キャラクター n」・ぶつかり・`suggestion`・別のプロジェクトは見ない）、`createCharacterFromFile`（開かずに作る・受理・ぶつかりは `null`・書き込みの失敗は作らない）、`overwriteCharacterFromFile`（識別子・名前を保つ・書き込みの失敗でもメモリは新しい・受理）。保存先は素のオブジェクトの偽物。
*   `test/edit/CharacterPartEditor.link.test.js`（新規）：`createPartIdIssuer`（重ならない）、`handleDocumentReplaced`（履歴・選択が空になる）、`linkMissingParts`（履歴に積まない・取り消しの数が増えない・動かしている途中・読み込み中は何もしない・`projectCanvases` を要るときだけ呼ぶ・前後の中身を返す）。
*   `test/edit/CharacterCanvasLink.link.test.js`（新規）：`listProjectCanvases`、`linkMissingParts`（出していない・控えを読み終えていない・依存が無い・入れ子は何もしない、変えたら `keepMarks` に前後の中身と開いているキャラクターの名前を渡す）。
*   `test/edit/CharacterImporter.test.js`（新規。依存は偽物）：名前（ファイル名から）・ぶつかりの答え（上書き・リネーム・確かめ直し・キャンセル・例外）・つなぎ方の表（前からある・一緒に読んだ・リネーム・キャンセル・見つからない）と見つからないパーツの名前・捨てた数・保存できない・作れない・上書きで開いているキャラクターなら `handleDocumentReplaced`・印（作った名前がファイルの名前と同じ・上書き → `syncCanvasNames` の後に `markExported`、リネーム → 呼ばない）・`openImported`・`showOpenedCharacter`（開いたときだけ切り替える・1回だけ）。
*   `test/edit/CharacterImporter.roundtrip.test.js`（新規）：往復（同じキャンバスの2回使い・隠した・変形した（負の角度・180°・別々の倍率・反転）・名前を付けた・絵が無い）を `CharacterExportRules.assembleCharacterModuleParts` → `CharacterModuleExporter.toModuleText` で書き出し、`FileContentReader.readFileText` → `CharacterImporter.importCharacter`（偽の一覧）で開いて、並び・名前・表示・位置・角度・倍率・反転・`canvasName` が同じ値に戻ること、もう一度書き出すと同じテキストになること。壊れた値・範囲の外の値のパーツが捨てられず、保存したキャラクター（`readRecord`）と同じ値に直り、`droppedCount` に数えられないこと。パーツとして読めない要素だけが捨てられて数えられること。
*   `test/edit/CharacterImporter.marks.test.js`（新規。実物の `CharacterLibrary`・`CharacterPartEditor`・`HistoryManager`・`CharacterExportMarks`・`CharacterCanvasLink` と偽の保存先・キャンバスの一覧）：開いた直後は印が無い（ファイルの `canvasName` が一覧の名前と大文字小文字だけ違い、名前の控えの書き直しが起きる場合も）・リネームして開くと印が付く・上書きで開くと印が無い（上書きした開いているキャラクターの取り消しの履歴が空）・後からつないでも印の有無が変わらない（つなぐ前に無い／ある）・つないだ後に中身を変えると印が付く・つないだ後に取り消して書き出した時点へ戻ると印が外れる。
*   `test/edit/CharacterFileOperations.open.test.js`（新規）：`openCharacterFile`（結果の対応・知らせ `characterReadIncomplete` が開いた後に立つ・小窓の `itemKind`・リネームの欄）、`openFile`（受理・知らせの写し（5つの種類だけ・同じオブジェクトは写さない））。
*   `test/edit/CanvasFileOperations.character.test.js`（新規）：開く（キャラクター → 口へ渡す・結果ごとの知らせ・新しい版・口が無いときは `readFailed`・処理中を終えた後に `showOpenedCharacter`）、判別（ファイル名の頭の印が無いキャラクター・頭の印が付いているのに中身がスプライト → キャンバス `+hero`）、インポート（キャラクター → `characterNotImportable` で図形に触れない）、キャンバスのファイルの開く・インポートは今までと同じ（今のテストがそのまま通ることでも確かめる）。
*   `test/palette/CanvasPalette.test.js`（更新）：4つの新しい知らせの文。
*   `test/edit/CanvasDropRules.test.js`（更新）：`isCharacterMode`（画像は全部 `characterModeImages`・下絵なし・開ける名前は `canvas`）、新しい区分の空の判定、`planEmptyFolderRemoval`（キャラクターが直接入っていないフォルダは消さない・作ったフォルダで中にキャンバスを作っていない一番上だけ・合わせたフォルダは消さない・子のフォルダだけ消す）。
*   `test/edit/CanvasDropImporter.character.test.js`（新規）：読む順（キャンバスの後にキャラクター・控えた順）、モードごと（`Shift` のキャラクターは `notImportable`・キャラクターエディタの画像）、一式のフォルダ（包みのフォルダにキャンバスが入りキャラクターができて開く）、プロジェクトの控え（一番上のキャラクターとフォルダの構成のキャンバス）、空のフォルダを残さない決まり（全部［上書き］で包みのフォルダを消す・キャラクターの無いフォルダは今まで）、つなぎ先に読み込んだキャンバス（リネーム・キャンセル）を渡す、「残りも同じにする」はキャンバスとキャラクターで別、キャラクターが2つ以上なら最後の1つを開く、インポートしたドロップでは開かない、新しい版・見つからない・捨てた・保存できない・保存の失敗の区分、キャンバスを読んだ後でキャラクターの保存に失敗してもキャンバスは残る、キャラクターの口が無いときは今まで。`test/edit/CanvasDropImporter.test.js`・`test/edit/CanvasFileOperations.drop.test.js` の今のテストがそのまま通ること（`CanvasFileOperations.drop` には `isCharacterMode` の受け渡しと `showOpenedCharacter` を足す）。
*   `test/core/FileDropRules.test.js`（更新）：`resolveFileDropMode` の `isCharacterMode`（`Shift` によらず `'character'`。省略は今と同じ）。
*   `test/core/CharacterMenuItemRules.test.js`（更新）：ファイルのメニューの並びと「開く」の押せる条件。
*   どれも `node:test`・`node:assert/strict` だけを使い、`globalThis` に代入しない（`CanvasPalette.test.js` は今の例外のまま）。DOM・配線（`main.js`・`wiring/`・`palette/` の `CharacterPalette`・`CanvasNameConflictDialog`・`FileDropBand`・`DropReportDialog`・`index.html`）にはテストを置かない（発注者のテストプレイ）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/io/`（キャラクターファイルの取り出しと読み取り・パーツの値の読み取り・中身での判別・キャラクター名）、`./js/edit/`（読み込みの手順・つなぎ方の規則・印の付け直し・一覧の口・パーツの口・後からつなぐ手順・ファイル操作の受理と知らせ・ドロップの計画と手順）、`./js/core/`（ドロップの動作の規則・メニューの規則・変換の JSDoc）、`./js/wiring/`（ドロップの受け口）、`./js/palette/`（名前のぶつかりの小窓・一覧の小窓・帯・キャラクターパレット・キャンバスパレットの知らせ）、`./js/main.js`・`./index.html`、`./test/`。
*   **関連する論理クラス**: `CharacterImporter`（新規）、`CharacterModuleExporter`、`CharacterSerializer`、`FileContentReader`、`DocumentFileIO`、`CharacterCanvasRules`、`CharacterCanvasLink`、`CharacterMarkRules`、`CharacterExportMarks`、`CharacterLibrary`、`CharacterPartEditor`、`CharacterFileOperations`、`CanvasFileOperations`、`CanvasDropRules`、`CanvasDropImporter`、`CanvasLibrary`（JSDoc の1行のみ）、`FileDropRules`、`FileDropWiring`、`FileDropBand`、`DropReportDialog`、`CanvasNameConflictDialog`、`CanvasPalette`（知らせの文のみ）、`CharacterPalette`、`CharacterMenuItemRules`、`MenuItemRules`（`title` のみ）、`CharacterPartRules`（JSDoc のみ）。

### 参照する責務
*   層の地図：`main.js → edit/ → io/ → core/ → shapes/` の一方向。`js/main.js` は `edit/`・`io/`・`core/`・`palette/`・`wiring/` を import してよい。`edit/ → edit/` は自由。`edit/ → io/` は `CanvasFileOperations`・`ShapeExtentReader`・`CanvasLibrary`・`ClipboardController`・`ShapeInserter`・`SnapshotAdapter` だけ（新しい `edit/` のファイル `CharacterImporter` は `io/` を import しない。`io/` の働きは注入で受ける。JSDoc の型参照は `edit/ → io/` のフォルダの向きなので使ってよい）。`edit/ → core/` は表の出元だけ（新しいファイルは `core/` を import しない）。`io/ → io/ core/`。`core/ → core/`。`wiring/ → core/ edit/ palette/`。`palette/` は何も import しない。`test/ → js/ node:`。`tools/` の `check-ozve` は `FileContentReader` だけを import する（`deserializeFromText` を変えない）。
*   表で照らせない向き（今の形）：`edit/` 内の import は、決まった組だけ（`CanvasDropImporter` → `CanvasDropRules`、`CanvasDropRules` → `CanvasTreeRules`、`CharacterLibrary` → `CharacterListRules`・`CanvasNameRules`、`CharacterPartEditor`・`CharacterCanvasLink` → `CharacterCanvasRules`、`CharacterCanvasRules` → `CanvasTreeRules`、`CharacterExportMarks` → `CharacterMarkRules` など）。新しく `CharacterImporter` → `CharacterCanvasRules` を足す（開発資料の更新予定）。`edit/ → core/` で import するのは `core/` の状態を持たない規則のファイルのみ。
*   `edit/`：DOM・図形種別・操作モードを知らず、状態を持つ依存は注入で受け取る。`palette/`：自己完結する UI 部品（DOM 操作専任。注入された値とコールバックだけ）。`wiring/`：DOM の取得・購読の登録・同期の配線（判定・計算の規則は持たない）。`io/`：書き出し形式の組み立て・開く／インポートで選ばれたファイルの中身の判別・保存先・ファイルの読み書き。`core/`：状態を持たない規則の関数。
*   責務の持ち主（抜粋）：キャラクターの中身の形式・記録の読み取り・パーツの値の形と既定の値 → `js/io/CharacterSerializer.js` だけ（ファイルから読んだパーツの値も `readPart` の決まりで読む）／キャラクターファイル（書き出し形式）の形（識別子・版・データのキー・JS の形）→ `js/io/CharacterModuleExporter.js` だけ（宣言の開始の文字は、このファイルの定数だけ）／パーツの値からパーツの変換を求める式 → `js/core/CharacterPartRules.js` の `computePartTransform`（値を足す所の一覧はその JSDoc）／キャラクターの一覧・開いているキャラクターの状態と保存の手順 → `js/edit/CharacterLibrary.js` だけ（同じ名前・次に開くものの規則は `CharacterListRules`）／キャラクターの書き出していない変更の印の状態と保存先への読み書き → `js/edit/CharacterExportMarks.js` だけ（決め方は `CharacterMarkRules`）／キャラクターの書き出しの受理と…知らせ → `js/edit/CharacterFileOperations.js` だけ／ファイル操作の処理中 → `js/edit/CanvasFileOperations.js` の処理中だけ／キャンバス・プロジェクト・フォルダの名前の正規化と同じ名前の判定・新しい名前の付け方 → `js/edit/CanvasNameRules.js` だけ（書き出すファイル名が同じになるかの比べ方の元は `DocumentFileIO.toCanvasNameKey`）／キャラクターファイルの名前の頭の印（`+`）→ `js/io/DocumentFileIO.js` の `CHARACTER_MODULE_FILE_PREFIX` だけ／ファイル・フォルダのドラッグ＆ドロップの受け口 → `js/wiring/FileDropWiring.js` だけ／落とした物の見分けと読む順 → `js/edit/CanvasDropRules.js` の `planDropImport` だけ（名前の見分けは `DocumentFileIO`、画像の判定は `UnderlayTransferRules.isImageFile`）／今のモード → `js/core/EditorModeState.js` だけ、切り替えの手順 → `js/wiring/EditorModeWiring.js`（受理は `EditorModeRules.canSwitchEditorMode`）／再描画・UI同期のきっかけ → `main.js` と `CharacterViewWiring`／キャンバスの一覧の木の規則 → `CanvasTreeRules`（構成の状態は `CanvasLibrary` だけ）。
*   書き足す手順の置き場：パーツの変換の値の種類の追加 → `js/core/CharacterPartRules.js` の `computePartTransform` の JSDoc／キャラクターの中身のパーツの値のキーの追加 → `js/io/CharacterSerializer.js` の `CHARACTER_FORMAT_VERSION` の JSDoc／キャラクターファイルの版・データのキーの追加 → `js/io/CharacterModuleExporter.js` の `CHARACTER_MODULE_FORMAT_VERSION` の JSDoc／キャラクターエディタのメニューの項目 → `js/core/CharacterMenuItemRules.js` の `CHARACTER_MENU_DEFINITIONS` の直前。
*   先頭の責務定義（抜粋）：`FileContentReader` は中身での判別（JS は実行しない）。`CodeExporter` はスプライトの JS の形（`extractSpriteDataText` は変えない）。`DocumentFileIO` はファイル名と名前の変換（中身は解釈しない）。`CharacterCanvasLink` はキャラクターエディタとキャンバスの一覧をつなぐ照会と手順（import は `CharacterCanvasRules` だけ）。`CharacterPartEditor` は開いているキャラクターのパーツの照会と変更（import は `CharacterCanvasRules`・`CharacterPartEditRules` だけ）。`CharacterLibrary` はキャラクターの記録の唯一の持ち主（import は `CharacterListRules`・`CanvasNameRules` だけ）。`CharacterFileOperations` は何も import しない。`CanvasDropImporter` は DOM に触れず、受理・処理中は持たない（import は `CanvasDropRules` だけ）。`FileDropWiring` は判定を持たず `core/FileDropRules` の結果を渡すだけ。`CharacterPalette`・`CanvasNameConflictDialog`・`DropReportDialog`・`FileDropBand` は DOM 操作だけ（判定を持たない）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章 層の地図：`io/` の行の「キャラクターファイル（書き出し形式）の組み立て」を「キャラクターファイル（書き出し形式）の組み立てとテキストからの読み取り」に、「開く／インポートで選ばれたファイルの中身の判別」はそのまま（キャラクターファイルも中身で見分けることは `FileContentReader` の JSDoc）。
*   1章 表で照らせない向き：`edit/` 内の import の形に、キャラクターファイルの読み込みの手順 `CharacterImporter` が規則 `CharacterCanvasRules` を import する形を足す（`import-rules` の表は変えない）。
*   2章 責務の持ち主に足す：
    *   キャラクターファイルの読み込みの手順（名前のぶつかり・パーツのつなぎ先・作る／上書き・印の控え・開いて処理中の後にキャラクターエディタを出す） → `js/edit/CharacterImporter.js` だけ（つなぎ先の決め方は `js/edit/CharacterCanvasRules.js`）
    *   絵が無いパーツを後からつなぐ手順 → `js/edit/CharacterCanvasLink.js` の `linkMissingParts` だけ（中身へ当てるのは `CharacterPartEditor.linkMissingParts`、印の付け直しは `CharacterExportMarks.keepMarks`）。呼ぶきっかけは既存の「再描画・UI同期のきっかけ → `main.js`」の行のまま（この行に書かない）。決まり（キャラクターエディタで出しているときだけ・取り消しの1件にしない・印の有無を変えない）は `CharacterCanvasLink` のクラスの JSDoc に書き、資料には書かない。
*   2章 既存の行：
    *   「キャラクターの中身の形式とその版・記録の読み取り・パーツの値の形と既定の値（`createPart`）」に、ファイルから読んだパーツの値の読み取り（`readFilePart`）を足す。
    *   「キャラクターファイル（書き出し形式）の形」に、テキストからの取り出しと読み取り（`extractCharacterDataText`・`readModuleText`）も持ち主はこのファイルだけであることを足す。
    *   「キャラクターの書き出しの受理と…」の `CharacterFileOperations` の行に、キャラクターエディタの「開く」の受け口と、キャラクターファイルを開いたときの知らせを足す。
    *   「落とした物の見分けと読む順」に、モードごとの扱い（キャラクターエディタの画像）と空のフォルダの片付けの決め方（`planEmptyFolderRemoval`）を足し、キャラクターファイルかの見分けは中身（`FileContentReader.readFileText`）であることを足す。読む順の持ち主は、キャラクターの段（キャンバスの後に手順の順で読む）を含めて `planDropImport` のまま（決まりはその JSDoc。`CanvasDropImporter` は従うだけ）。「ファイル・フォルダのドラッグ＆ドロップの受け口」の行は変えない（`Shift` の意味は `FileDropRules`）。
*   3章：変えない見込み（新しいテストは `node:test`・`node:assert/strict` だけを使い、例外の一覧に足す物は無い）。各タスクで影響が判明したらこの欄へ追記する。

## 3. タスクリスト
共通：どのタスクも、終わりに `node --test`（`fail 0`）と `node tools/check-rules.js`（終了コード0）を通し、画面が起動時にエラーにならない形で終える（新しい import は「参照する責務」の向きだけにし、`import-rules` の表に無い向きを足さない。新しい依存は任意にして、つなぐまでは今と同じに動く形にする）。作る・変える関数・クラス・メソッド・typedef に JSDoc を書き（新しい `.js` の先頭行は「責務:」で始まる3行以内の責務定義。5行目までに閉じる）、決まりとその理由・書き足す手順はソースのコメントに書く。REQ・RES・Phase の番号をソースに書かない。テストのためにソースの `export` を足さない。キャラクターファイルかどうかをファイル名の頭の印で決めない（中身で見分ける）。読み込む JS を実行しない（`import`・`eval`・`Function` を使わない）。宣言の開始の文字（`const characterData = `）を `CharacterModuleExporter.js` の定数のほかに書かない（テストにも書かない）。書き出していない変更の印の状態・控えを `CharacterExportMarks` の外で持たない。キャンバスのファイルの読み込みの手順・知らせ・今のテストを変えない（今のテストは変えずに通す。変えるときは理由を4章に書く）。書き出しの形式を変えない。開発資料に影響が出るときは2章の「更新予定」へ追記する（資料本体は直さない）。終わったら4章の自分の欄を書き、3章の自分のタスクを [x] にする。

*   [x] タスク1: キャラクター名（`DocumentFileIO.toCharacterName`）
    *   **監査** : あり（ファイル名の規則の追加）
    *   **対象ファイル** :
        *   `./js/io/DocumentFileIO.js` : 更新
        *   `./test/io/DocumentFileIO.test.js` : 更新
    *   **作業内容** :
        *   設計2のとおり `toCharacterName` を足す（頭の印は `CHARACTER_MODULE_FILE_PREFIX` だけを使う。見分けに使わないことと、正規化は `CharacterLibrary` であることを JSDoc に書く）。クラスの JSDoc と先頭の責務定義（3行以内）を直す。
        *   テスト：設計19の `DocumentFileIO` の項。

*   [x] タスク2: キャラクターファイルの取り出しと読み取り（`CharacterModuleExporter`）と、ファイルから読んだパーツの値（`CharacterSerializer.readFilePart`）、書き足す所の一覧
    *   **監査** : あり（形式の持ち主への新しい読み取り・パーツの値の読み取りの口）
    *   **対象ファイル** :
        *   `./js/io/CharacterModuleExporter.js` : 更新
        *   `./js/io/CharacterSerializer.js` : 更新
        *   `./js/core/CharacterPartRules.js` : 更新（`computePartTransform` の JSDoc だけ）
        *   `./test/io/CharacterModuleExporter.read.test.js` : 新規
        *   `./test/io/CharacterModuleExporter.test.js` : 更新（取り出しの補助関数を新しい口に置き換えるだけ）
        *   `./test/io/CharacterSerializer.parts.test.js` : 更新
    *   **作業内容** :
        *   設計3のとおり `extractCharacterDataText`・`readModuleText`・`#fromDataPart`・typedef を足し、宣言の開始・終わりの定数・`toModuleText`・`CHARACTER_MODULE_FORMAT_VERSION`・クラスの JSDoc と先頭の責務定義（3行以内）を直す。何も import しない、は変えない。組み立てのテキストは変えない。
        *   設計4のとおり `readFilePart` を足し（`readPart` を通す。範囲・既定の値を書かない）、`CharacterPart`・`CHARACTER_FORMAT_VERSION` の JSDoc と、`createPart` の JSDoc（「新しいパーツを作る所はここだけ」「キーと既定の値の持ち主はここと`readPart`だけ」を `readFilePart` に合わせる）を直す。`createPart`（`CharacterSerializer.js` の173行付近）と `CHARACTER_FORMAT_VERSION`（同29行付近の「この2つだけ」も直す対象）の両方で、「既定の値の持ち主は `createPart` と `readPart` だけ。キーを並べる所は `createPart`・`readPart`・`readFilePart`」のように既定の値とキーを分けて書く（設計4）。`computePartTransform` の書き足す所の一覧に `readFilePart`・`#fromDataPart` を足す。
        *   テスト：設計19の `CharacterModuleExporter.read`・`CharacterModuleExporter`（補助関数の置き換え）・`CharacterSerializer.parts` の項。

*   [x] タスク3: 中身での判別（`FileContentReader.readFileText`）
    *   **監査** : あり（判別の順への入口の追加）
    *   **対象ファイル** :
        *   `./js/io/FileContentReader.js` : 更新
        *   `./test/io/FileContentReader.character.test.js` : 新規
    *   **作業内容** :
        *   設計5のとおり `readFileText` と typedef `FileReadResult` を足す（判別の順は今の1・2を変えず、3としてキャラクターを足す。`'notCharacter'` は今の失敗の経路へ）。`deserializeFromText` は変えない。クラスの JSDoc（判別の順序・持ち主・呼び出し元）と先頭の責務定義（3行以内）を直す。
        *   テスト：設計19の `FileContentReader.character` の項（今の `FileContentReader` のテストはそのまま通す）。

*   [x] タスク4: つなぎ方の規則（`CharacterCanvasRules`）
    *   **監査** : あり（新しい規則）
    *   **対象ファイル** :
        *   `./js/edit/CharacterCanvasRules.js` : 更新
        *   `./test/edit/CharacterCanvasRules.test.js` : 更新
    *   **作業内容** :
        *   設計6のとおり `resolveImportedPartLinks`・`linkMissingParts` を足す（比べ方は引数の `toNameKey`。表の形の JSDoc。引数を書き換えない）。先頭の責務定義（3行以内・import は `CanvasTreeRules` だけ）を直す。
        *   テスト：設計19の `CharacterCanvasRules` の項。

*   [x] タスク5: 印の有無を変えない控えの付け直し（`CharacterMarkRules`・`CharacterExportMarks`）
    *   **監査** : あり（印の状態の持ち主への新しい口）
    *   **対象ファイル** :
        *   `./js/edit/CharacterMarkRules.js` : 更新
        *   `./js/edit/CharacterExportMarks.js` : 更新
        *   `./test/edit/CharacterMarkRules.test.js` : 更新
        *   `./test/edit/CharacterExportMarks.test.js` : 更新
    *   **作業内容** :
        *   設計7のとおり `carryExportedFingerprint`（表の形の JSDoc）・`isLoaded`・`keepMarks` を足す。指紋の比べ方（`toExportFingerprint`・`isCharacterUnexported`）は変えない。手当ての仕方を選んだ理由（比べ方を変えない・`markExported` で付け直さない）をクラスの JSDoc の「■ 自動の書き直し」に書く。
        *   テスト：設計19の印の項。

*   [x] タスク6: キャラクターの一覧の口（`CharacterLibrary`：名前の確かめ・ファイルから作る・上書きする）
    *   **監査** : あり（記録の持ち主への新しい手順）
    *   **対象ファイル** :
        *   `./js/edit/CharacterLibrary.js` : 更新
        *   `./test/edit/CharacterLibrary.import.test.js` : 新規
    *   **作業内容** :
        *   設計8のとおり `checkNewCharacterName`・`createCharacterFromFile`・`overwriteCharacterFromFile` を足す（受理・直列化・書き込みの順と失敗の扱いは今の `createCharacter`・`renameCharacter` の形に合わせる）。クラスの JSDoc（■ 手順の順序）と先頭の責務定義（3行以内）を直す。`main.js` にはまだつながない。
        *   テスト：設計19の `CharacterLibrary.import` の項。

*   [x] タスク7: パーツの変更の口（`CharacterPartEditor`：識別子の発行・上書きの後始末・絵が無いパーツのつなぎ）
    *   **監査** : あり（履歴に積まない中身の書き直し）
    *   **対象ファイル** :
        *   `./js/edit/CharacterPartEditor.js` : 更新
        *   `./test/edit/CharacterPartEditor.link.test.js` : 新規
    *   **作業内容** :
        *   設計9のとおり `createPartIdIssuer`・`handleDocumentReplaced`・`linkMissingParts` を足す（`linkMissingParts` は `CharacterCanvasRules.linkMissingParts` を当てるだけ。履歴に積まない）。クラスの JSDoc（■ 履歴）と先頭の責務定義（3行以内）を直す。
        *   テスト：設計19の `CharacterPartEditor.link` の項。

*   [x] タスク8: 後からつなぐ手順と照会（`CharacterCanvasLink`）
    *   **監査** : あり（ファイルをまたぐ手順・印の付け直しの呼び方）
    *   **対象ファイル** :
        *   `./js/edit/CharacterCanvasLink.js` : 更新
        *   `./test/edit/CharacterCanvasLink.link.test.js` : 新規
    *   **作業内容** :
        *   設計10のとおり `listProjectCanvases`・`linkMissingParts` と任意の依存（`partEditor`・`marks`・`toNameKey`・`isShown`）を足す（依存が無いときは何もしない＝今のまま）。決まりと理由をクラスの JSDoc に書く。先頭の責務定義（3行以内）を直す。`main.js` にはまだつながない。
        *   テスト：設計19の `CharacterCanvasLink.link` の項（今の `CharacterCanvasLink` のテストはそのまま通す）。

*   [x] タスク9: キャラクターファイルの読み込みの手順（`CharacterImporter`）
    *   **監査** : あり（新しい手順）
    *   **対象ファイル** :
        *   `./js/edit/CharacterImporter.js` : 新規
        *   `./test/edit/CharacterImporter.test.js` : 新規
        *   `./test/edit/CharacterImporter.roundtrip.test.js` : 新規
        *   `./test/edit/CharacterImporter.marks.test.js` : 新規
    *   **作業内容** :
        *   設計11のとおり作る（import は `CharacterCanvasRules` だけ。形式を知らず、`values` は解釈せずに `readFilePart` へ渡す）。名前のぶつかり・つなぎ方・失敗の扱い・印を控える時（名前の控えの書き直しの後）・処理中の後に出す理由をクラスの JSDoc に書く。`openImported` が `CharacterFileOperations` の受け口を通さず `characterLibrary.openCharacter` を直接呼ぶ理由（`CanvasFileOperations` の処理中に走るので、受け口を通すと必ず断られる）を `openImported` の JSDoc に書く。`main.js` にはまだつながない。
        *   テスト：設計19の `CharacterImporter` の3つの項（往復は実物の `CharacterExportRules`・`CharacterModuleExporter`・`FileContentReader`・`CharacterSerializer` を使う。印は実物の部品を組み合わせる）。

*   [x] タスク10: キャラクターの「開く」の受け口と知らせ（`CharacterFileOperations`）
    *   **監査** : あり（受理・知らせの持ち主の変更）
    *   **対象ファイル** :
        *   `./js/edit/CharacterFileOperations.js` : 更新
        *   `./test/edit/CharacterFileOperations.open.test.js` : 新規
    *   **作業内容** :
        *   設計12のとおり `openCharacterFile`・`openFile` と依存（`importer`・`askNameConflict`・`promptCharacterName`。任意）・知らせの種類を足す。知らせを写す決まり（5つの種類・同じオブジェクトは写さない）と、`characterReadIncomplete` を開いた後に立てる理由をクラスの JSDoc に書く。先頭の責務定義（3行以内・何も import しない）を直す。
        *   テスト：設計19の `CharacterFileOperations.open` の項（今の `CharacterFileOperations` のテストはそのまま通す）。

*   [x] タスク11: 開く・インポートでのキャラクターファイル（`CanvasFileOperations`）とキャンバスの知らせの文（`CanvasPalette`）
    *   **監査** : あり（読み込みの判定の入口の変更）
    *   **対象ファイル** :
        *   `./js/edit/CanvasFileOperations.js` : 更新
        *   `./js/palette/CanvasPalette.js` : 更新（`FILE_NOTICE_MESSAGES` の4つの文と `FileNotice` の typedef だけ）
        *   `./test/edit/CanvasFileOperations.character.test.js` : 新規
        *   `./test/palette/CanvasPalette.test.js` : 更新（新しい知らせの文だけ）
    *   **作業内容** :
        *   設計13のとおり、`#readResult` を `readFileText` の結果にし、`openFile`・`importFile` のキャラクターの分岐と任意の依存 `characterReader`・処理中の後の `#showOpenedCharacter` を足す。`#readForDrop` はこのタスクでは `'character'` を `'unreadable'` にする（今と同じ結果）。2つの `FileNotice` の typedef をそろえて直し、`CanvasPalette` に4つの文を足す。クラスの JSDoc（■ 開く（ファイル）・■ インポート・■ 読み込みの判定の表・依存の制約）と先頭の責務定義を直す。
        *   テスト：設計19の `CanvasFileOperations.character`・`CanvasPalette` の項（今の `CanvasFileOperations.*` のテストはそのまま通す）。

*   [x] タスク12: ドロップの計画と一覧の区分（`CanvasDropRules`・`DropReportDialog`）
    *   **監査** : あり（ドロップの計画の規則の変更）
    *   **対象ファイル** :
        *   `./js/edit/CanvasDropRules.js` : 更新
        *   `./js/palette/DropReportDialog.js` : 更新
        *   `./test/edit/CanvasDropRules.test.js` : 更新
    *   **作業内容** :
        *   設計14のとおり、`planDropImport` の `isCharacterMode`・`DropReport` の5つの区分（2つの二重定義をそろえる）・`createEmptyDropReport`・`isDropReportEmpty`・`planEmptyFolderRemoval` を足し、`DropReportDialog` の区分の表と行の文字の作り方を直す。`planDropImport`・`DropPlan` の JSDoc に、キャラクターと分かったファイルはキャンバスの手順の後で手順の順に読む決まりとその理由を書く（設計14。手順の並びは変えない）。先頭の責務定義（3行以内）を直す。
        *   テスト：設計19の `CanvasDropRules` の項（今のテストはそのまま通す）。

*   [x] タスク13: ドロップの手順（`CanvasDropImporter`・`CanvasFileOperations` のドロップ）
    *   **監査** : あり（ドロップの手順の変更）
    *   **対象ファイル** :
        *   `./js/edit/CanvasDropImporter.js` : 更新
        *   `./js/edit/CanvasFileOperations.js` : 更新（`importDrop`・`#readForDrop` と JSDoc だけ）
        *   `./js/edit/CanvasLibrary.js` : 更新（クラスの JSDoc の「■ 読むだけの照会」の使い手の1行だけ。コードは変えない）
        *   `./test/edit/CanvasDropImporter.character.test.js` : 新規
        *   `./test/edit/CanvasFileOperations.drop.test.js` : 更新（`isCharacterMode` の受け渡しと `showOpenedCharacter` を足すだけ）
    *   **作業内容** :
        *   設計15・設計1(1)(5)のとおり、キャラクターの控えと段（6.1・6.2）・空のフォルダの片付け（5.1）・一緒に読み込んだキャンバスの控え・任意の依存（`characterImporter`・`promptCharacterName`）を足す。キャラクターの段の読む順は `planDropImport` の JSDoc の決まり（タスク12）に従うだけにし、`CanvasDropImporter` の JSDoc には順を別に書かず「`planDropImport` の決まりに従う」とだけ書く。キャラクターの口が無いときは今のままであることを JSDoc に書く。`CanvasFileOperations` の `importDrop` の `options` と `#readForDrop` のキャラクターの結果・処理中の後の `#showOpenedCharacter` を足す。`CanvasLibrary` の使い手の1行を直す（呼び出し元を検索して確かめる）。
        *   テスト：設計19の `CanvasDropImporter.character` の項（今の `CanvasDropImporter`・`CanvasFileOperations.drop` のテストはそのまま通す）。

*   [x] タスク14: ドロップの動作の規則・受け口・帯（`FileDropRules`・`FileDropWiring`・`FileDropBand`）
    *   **監査** : あり（受け口の配線の変更）
    *   **対象ファイル** :
        *   `./js/core/FileDropRules.js` : 更新
        *   `./js/wiring/FileDropWiring.js` : 更新
        *   `./js/palette/FileDropBand.js` : 更新
        *   `./test/core/FileDropRules.test.js` : 更新
    *   **作業内容** :
        *   設計16のとおり。`isCharacterMode` は任意で、渡されないときは今と同じ（`main.js` はまだ変えないので、このタスクの後もキャラクターエディタではドロップを受けない）。
        *   テスト：設計19の `FileDropRules` の項。

*   [x] タスク15: 名前のぶつかりの小窓とキャラクターパレットの「開く」（`CanvasNameConflictDialog`・`CharacterPalette`・`index.html`・`main.js`）
    *   **監査** : あり（UI 部品と配線の変更）
    *   **対象ファイル** :
        *   `./js/palette/CanvasNameConflictDialog.js` : 更新
        *   `./js/palette/CharacterPalette.js` : 更新
        *   `./index.html` : 更新（`#character-open-file-input` とパネルの説明コメントだけ）
        *   `./js/main.js` : 更新（`CharacterPalette` の `onOpenFile` だけ）
    *   **作業内容** :
        *   設計17の `CanvasNameConflictDialog`・`CharacterPalette`・`index.html` の項のとおり（`itemKind` が無いときは今と同じ文言）。`CharacterPalette` の知らせの文は `CanvasPalette`（タスク11）とそろえる。
        *   `main.js` は `CharacterPalette` の `onOpenFile: (file) => characterFileOperations.openFile(file)`（必須の口になるため、このタスクで足す）。テストは置かない（DOM。発注者のテストプレイ）。

*   [x] タスク16: 「開く」のつなぎとメニュー（`main.js`・`CharacterMenuItemRules`・`MenuItemRules`）
    *   **監査** : あり（ファイルをまたぐ配線・メニューの規則）
    *   **対象ファイル** :
        *   `./js/main.js` : 更新
        *   `./js/core/CharacterMenuItemRules.js` : 更新
        *   `./js/core/MenuItemRules.js` : 更新（`openFile` の `title` だけ）
        *   `./test/core/CharacterMenuItemRules.test.js` : 更新
    *   **作業内容** :
        *   設計18のうち開くの行（`CharacterImporter` の import と生成（`switchToCharacter` を含む）、`CanvasFileOperations` の `characterReader`、`CharacterFileOperations` の `importer`・`askNameConflict`・`promptCharacterName`、キャラクターのメニューの `commands` の `openFile`、8.2 の先頭のコメント）を足す。`characterImporter` の生成は `characterCanvasLink` の生成の直後（`canvasLink`・`partEditor`・`marks` を受けるため）。
        *   設計17のメニューの項のとおり `CharacterMenuItemRules`（「開く」と押せる条件・JSDoc）と `MenuItemRules` の `title` を直す（`MenuBarWiring` が `commands` を確かめるので、項目と `commands` を同じタスクで足す）。
        *   テスト：設計19の `CharacterMenuItemRules` の項。

*   [x] タスク17: ドロップと後からつなぐのつなぎ（`main.js`）
    *   **監査** : あり（ファイルをまたぐ配線）
    *   **対象ファイル** :
        *   `./js/main.js` : 更新
    *   **作業内容** :
        *   設計18のうち残りの行（`CanvasDropImporter` の `characterImporter`・`promptCharacterName`、`FileDropWiring` の `isCharacterMode` と `onDrop`（`isActive` を外す）と 7.6.1 のコメント、`characterCanvasLink` の `partEditor`・`marks`・`toNameKey`・`isShown` と、後からつなぐ購読5行（`syncCanvasNames` の購読より後））を足す。購読の順の理由をコメントに書く。テストは置かない（配線。発注者のテストプレイ）。

*   [x] タスク18: JSDoc の記載漏れの確認と作業レポートの完成
    *   **監査** : なし（確認と記録のみ）
    *   **対象ファイル** :
        *   タスク1〜17で作った・変えた `.js`（直すのは漏れがあったときの JSDoc だけ）
        *   `./_log/res/261217_2241_RES_Phase19-06_Character_Import.md` : 更新
    *   **作業内容** :
        *   作った・変えた関数・クラス・メソッド・typedef の JSDoc の漏れと、先頭の責務定義が中身に合っているかを確かめる（`node tools/check-rules.js` の `jsdoc`・`header` も通す）。二重定義（`FileNotice`・`DropReport`・`CharacterFileNotice` と `CharacterPaletteState`・知らせの文）がそろっているかを確かめる。
        *   4章の各タスクの欄がそろっているかを確かめ、5章の懸念事項を整える。開発資料に影響が出る変更が「開発資料の更新予定」にそろっているかを確かめる（資料本体は直さない）。

*   [x] タスク19: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新
    *   **作業内容** :
        *   2章「開発資料の更新予定」（各タスクで足した分を含む）を、資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方だけ。ファイルの責務・決まり・手順・Phase の番号・経緯は書かない）。`import-rules` の表は変えない。

## 4. 詳細作業内容

### タスク1: キャラクター名（`DocumentFileIO.toCharacterName`）
*   **作業内容** :
    *   `js/io/DocumentFileIO.js`：`toCharacterName(fileName)` を `toCanvasName` の後に追加（`toCanvasName` の結果が `CHARACTER_MODULE_FILE_PREFIX` で始まれば1文字分だけ除く。頭の印は定数の長さで除き、`+` を書き足していない）。JSDoc に、見分けには使わないこと・正規化は `CharacterLibrary` が行うことを記載。先頭の責務定義（3行）に「キャラクター名」を足し、クラスの JSDoc のキャラクターファイルの名前の段に `toCharacterName` を足した。
    *   `test/io/DocumentFileIO.test.js`：`toCharacterName` の describe を追加（`+hero.js`・`+hero (2).js`・`+hero.ozve.json`・`hero.js`・`++a.js`・文字列以外）。
    *   `node --test`：7700件 fail 0、`node tools/check-rules.js`：終了コード0。

### タスク2: キャラクターファイルの取り出しと読み取り（`CharacterModuleExporter`）と、ファイルから読んだパーツの値（`CharacterSerializer.readFilePart`）、書き足す所の一覧
*   **作業内容** :
    *   `js/io/CharacterModuleExporter.js`：`extractCharacterDataText`・`readModuleText`・`#fromDataPart`・typedef（`CharacterModuleReadPart`・`CharacterModuleReadResult`）を追加。宣言の開始・終わりの定数・`toModuleText`・`#toDataPart`・`CHARACTER_MODULE_FORMAT_VERSION`・クラスの JSDoc・先頭の責務定義（3行）を設計3のとおり直した。書き出しの形は変えていない。
    *   `js/io/CharacterSerializer.js`：`readFilePart` を追加（キーを並べて `readPart` に通すだけ。範囲・既定の値は持たない）。`CharacterPart`・`CHARACTER_FORMAT_VERSION`・`createPart` の JSDoc を、既定の値の持ち主とキーを並べる所に分けて直した。
    *   `js/core/CharacterPartRules.js`：`computePartTransform` の JSDoc の書き足す所に `readFilePart`・`#fromDataPart` を追加（JSDoc だけ）。
    *   テスト：`test/io/CharacterModuleExporter.read.test.js` 新規、`CharacterModuleExporter.test.js` は補助関数を `extractCharacterDataText` に置き換え（宣言の開始の文字をテストから除いた）、`CharacterSerializer.parts.test.js` に `readFilePart` を追加。
    *   `node --test`：7715件 fail 0、`node tools/check-rules.js`：終了コード0。

### タスク3: 中身での判別（`FileContentReader.readFileText`）
*   **作業内容** :
    *   `js/io/FileContentReader.js`：`readFileText(text)` と typedef `FileReadResult` を追加。JSON として読めれば `canvas`（作業データ）、読めず `extractSpriteDataText` が `null` でなければ今の「JSから」の経路、`null` のときだけ `CharacterModuleExporter.readModuleText` を見て `'ok'`・`'unsupportedVersion'`（警告1回）なら `character`、`'notCharacter'` は今と同じ `#deserializeFromModule` の失敗。`deserializeFromText` は変えていない。クラスの JSDoc（判別の順序に4・持ち主・呼び出し元）と先頭の責務定義（3行）を直し、`CharacterModuleExporter` を import（`io/ → io/`）。
    *   `test/io/FileContentReader.character.test.js` 新規（作業データ・スプライトJS（source 有り無し）は `deserializeFromText` と同じ結果、キャラクター `ok`、壊れた値 `ok`、新しい版と警告1回、識別子違い・JSON 不可は `canvas` の読み込み不可）。
    *   `node --test`：7724件 fail 0、`node tools/check-rules.js`：終了コード0。

### タスク4: つなぎ方の規則（`CharacterCanvasRules`）
*   **作業内容** :
    *   `js/edit/CharacterCanvasRules.js`：`resolveImportedPartLinks`（設計1(2)の表の形の JSDoc。一緒に読んだ物は後の物を優先・`projectCanvases` に無い識別子は使わない・名前は今の名前）と `linkMissingParts`（`syncPartCanvasNames` と同じ形。変わらなければ同じ配列）を追加。先頭の責務定義（3行）を直した。import は `CanvasTreeRules` だけのまま。
    *   `test/edit/CharacterCanvasRules.test.js`：両関数のテストを追加（テスト内の補助関数 `key` に JSDoc を付けた）。
    *   `node --test`：7730件 fail 0、`node tools/check-rules.js`：終了コード0。

### タスク5: 印の有無を変えない控えの付け直し（`CharacterMarkRules`・`CharacterExportMarks`）
*   **作業内容** :
    *   `js/edit/CharacterMarkRules.js`：`carryExportedFingerprint({ exported, before, after })` を追加（表の形の JSDoc。指紋の比べ方は変えていない）。
    *   `js/edit/CharacterExportMarks.js`：`isLoaded()`・`keepMarks(changes)` を追加（読み終える前は何もせず `false`、控えを変えたら `markExported` と同じ鎖で全体を書き、通知。絞り込みなし）。クラスの JSDoc に「■ 自動の書き直し」（手当ての仕方を選んだ理由）を追加。
    *   テスト：`CharacterMarkRules.test.js` に `carryExportedFingerprint` の表、`CharacterExportMarks.test.js` に `isLoaded`・`keepMarks`（読み込み前・印が無い→無い・ある→ある・控え無しは変えない・書き込みと通知・絞り込まない）を追加。
    *   `node --test`：7740件 fail 0、`node tools/check-rules.js`：終了コード0。

### タスク6: キャラクターの一覧の口（`CharacterLibrary`：名前の確かめ・ファイルから作る・上書きする）
*   **作業内容** :
    *   `js/edit/CharacterLibrary.js`：`checkNewCharacterName`（照会。`CanvasLibrary.checkNewCanvasName` と同じ形）・`createCharacterFromFile`（`#canAcceptManage` で受理、ぶつかれば `null`、`#isBusy` で直列化、`putRecord` が書けてからメモリへ入れる。失敗は `'writeFailed'` で `null`。開かない）・`overwriteCharacterFromFile`（受理と消している途中でない記録、メモリを替えて `#launchWrite(id, true)` を待つ。書き込みの失敗でも `true`）を追加。`suggestNumberedName` を `CanvasNameRules` の import に足した。クラスの JSDoc（■ 手順の順序）と先頭の責務定義（3行のまま）を直した。`main.js` にはつないでいない。
    *   `test/edit/CharacterLibrary.import.test.js` 新規（正規化・空の名前・ぶつかりと `suggestion`・別プロジェクト・照会が状態を変えないこと、作る（開かない・ぶつかりは `null`・受理・書き込みの失敗）、上書き（識別子・名前を保つ・開いているキャラクター・書き込みの失敗でもメモリは新しい・受理））。
    *   `node --test`：7757件 fail 0、`node tools/check-rules.js`：終了コード0。

### タスク7: パーツの変更の口（`CharacterPartEditor`：識別子の発行・上書きの後始末・絵が無いパーツのつなぎ）
*   **作業内容** :
    *   `js/edit/CharacterPartEditor.js`：`createPartIdIssuer()`（`#createIdIssuer([])` を返す。キャンバスの識別子と重ならず `canvasId` に使ってよい理由を JSDoc に記載）・`handleDocumentReplaced()`（引いている途中・選択・履歴を捨てて通知）・`linkMissingParts({ projectCanvases, toNameKey })`（`canPlace()`・開いている中身・一覧の読み込み中を見て、元のキャンバスが一覧に無いパーツが無ければ `projectCanvases()` を呼ばず `null`。`CharacterCanvasRules.linkMissingParts` を当て、履歴に積まず `updateOpenDocument` して通知し `{characterId, before, after}` を返す）を追加。クラスの JSDoc（■ 履歴）と先頭の責務定義（2行）を直した。import は `CharacterCanvasRules` の `linkMissingParts` を足しただけ。
    *   `test/edit/CharacterPartEditor.link.test.js` 新規（識別子が重ならない・履歴と選択が空になる・動かす途中も捨てる・つなぐ／履歴に積まない／取り消しの数が増えない・`projectCanvases` を要るときだけ呼ぶ・動かしている途中と読み込み中は何もしない）。
    *   `node --test`：7766件 fail 0、`node tools/check-rules.js`：終了コード0。

### タスク8: 後からつなぐ手順と照会（`CharacterCanvasLink`）
*   **作業内容** :
    *   `js/edit/CharacterCanvasLink.js`：`listProjectCanvases()`（`listNodeCanvases(全行, project.id)` で全キャンバスを行の並びで返す）・`linkMissingParts()`（依存の欠け・`isShown()` 偽・`marks.isLoaded()` 偽・入れ子は `false`。`partEditor.linkMissingParts` が変えたら `marks.keepMarks` に前後の中身と `getState().openCharacterName` を渡す）を追加。任意の依存 `partEditor`・`marks`・`toNameKey`・`isShown` をコンストラクタに追加。クラスの JSDoc に「■ 絵が無いパーツを後からつなぐ」の決まりを書き、先頭の責務定義（2行）を直した。import は `CharacterCanvasRules` だけのまま。`main.js` にはつないでいない。
    *   `test/edit/CharacterCanvasLink.link.test.js` 新規（照会・keepMarks の引数・変わらない・出していない・控え未読・依存欠け・入れ子）。既存の `CharacterCanvasLink.test.js` は変えずに通る。
    *   `node --test`：7774件 fail 0、`node tools/check-rules.js`：終了コード0。

### タスク9: キャラクターファイルの読み込みの手順（`CharacterImporter`）
*   **作業内容** :
    *   `js/edit/CharacterImporter.js` 新規：`importCharacter`（受理 → 名前の確かめ → ぶつかりの答え（上書き・リネームの確かめ直しの繰り返し・キャンセル・例外）→ つなぎ先を `resolveImportedPartLinks` で求めて中身を組み立て → 作る／上書き → 開いているキャラクターを上書きしたら `handleDocumentReplaced` → 上書き・ファイルの名前のまま作ったときだけ `syncCanvasNames` の後に `markExported`）・`openImported`・`showOpenedCharacter`。import は `CharacterCanvasRules` だけ。名前のぶつかり・つなぎ方・失敗・印を控える時・処理中の後に出す理由はクラスの JSDoc、`openImported` が受け口を通さない理由は `openImported` の JSDoc に記載。`main.js` にはつないでいない。
    *   テスト新規：`CharacterImporter.test.js`（偽の依存）・`CharacterImporter.roundtrip.test.js`（実物の `assembleCharacterModuleParts`・`toModuleText`・`readFileText`・`readFilePart`）・`CharacterImporter.marks.test.js`（実物の `CharacterLibrary`・`CharacterPartEditor`・`HistoryManager`・`CharacterExportMarks`・`CharacterCanvasLink`）。
    *   `node --test`：7814件 fail 0、`node tools/check-rules.js`：終了コード0。

### タスク10: キャラクターの「開く」の受け口と知らせ（`CharacterFileOperations`）
*   **作業内容** :
    *   `js/edit/CharacterFileOperations.js`：任意の依存 `importer`・`askNameConflict`・`promptCharacterName` を追加。`openCharacterFile({ fileName, read })`（`importCharacter`（`loadedCanvases: []`）→ `'imported'` なら `openImported` → 見つからないパーツ・捨てた要素があれば `characterReadIncomplete` を開いた後に立てる。結果は `'opened'|'canceled'|'unavailable'|'failed'`、例外・`importer` 無しは `'failed'`）と `openFile(file)`（合成後の `loading`・`busy` が偽のときだけ受理 → 知らせを消す → `canvasFileOperations.openFile` → 前と別のオブジェクトで5つの種類の知らせだけ `fileName`・`skippedCount` を写す）を追加。`resolveConflict` は `askNameConflict({ projectName, canvasName: conflict.name, itemKind: 'character' })`、`'rename'` は `promptCharacterName(suggestion)`（文字列でなければ `'cancel'`）。typedef `CharacterFileNotice`・クラスの JSDoc（■ 開く・依存の制約）・先頭の責務定義（3行）を直した。import は無いまま。`main.js` にはつないでいない。
    *   `test/edit/CharacterFileOperations.open.test.js` 新規（結果の対応・知らせが開いた後に立つ・キャラクターが替わると消える・小窓の `itemKind`・リネームの欄・受理・知らせの写し）。今の `CharacterFileOperations.test.js` は変えずに通る。
    *   `node --test`：7826件 fail 0、`node tools/check-rules.js`：終了コード0。

### タスク11: 開く・インポートでのキャラクターファイル（`CanvasFileOperations`）とキャンバスの知らせの文（`CanvasPalette`）
*   **作業内容** :
    *   `js/edit/CanvasFileOperations.js`：`#readResult` を `FileContentReader.readFileText` の結果（読み取りの例外は `{kind:'canvas', result:null}`）に。`#runReadOperation` の `apply` は `FileReadResult` を受け、処理中を終えた後（`finally` の外）に `#showOpenedCharacter()`。`openFile` はキャラクターなら `#openCharacterRead`（新しい版 → `characterVersionUnsupported`、口なし → `readFailed`、結果 `opened`/`canceled`/`unavailable`/ほか → 真／知らせなし／`characterUnavailable`／`characterOpenFailed`）。`importFile` はキャラクター（新しい版も）なら `characterNotImportable`。`#readForDrop` はキャラクターを `'unreadable'`（今と同じ）。任意の依存 `characterReader` を追加。`FileNotice` の typedef・クラスの JSDoc・先頭の責務定義を直した。`importDrop` は変えていない（タスク13）。
    *   `js/palette/CanvasPalette.js`：`FILE_NOTICE_MESSAGES` に4つの文と `FileNotice` の typedef の種類を追加。
    *   テスト：`test/edit/CanvasFileOperations.character.test.js` 新規、`test/palette/CanvasPalette.test.js` に4つの文を追加。今の `CanvasFileOperations.*` のテストは変えずに通る。
    *   `node --test`：7841件 fail 0、`node tools/check-rules.js`：終了コード0。

### タスク12: ドロップの計画と一覧の区分（`CanvasDropRules`・`DropReportDialog`）
*   **作業内容** :
    *   `CanvasDropRules`：`planDropImport` に `isCharacterMode`（既定偽。真なら画像を全部 `characterModeImages`、`underlayFile` は `null`）。`DropReport` に5区分（`newerVersion`・`notImportable`・`missingParts`・`droppedParts`・`characterModeImages`）を足し、`createEmptyDropReport`・`isDropReportEmpty` を直した。`planDropImport` と `DropPlan.steps` の JSDoc に、キャラクターと分かったファイルはキャンバスの手順の後で手順の順に読む決まりと理由を書いた（手順の並びは不変）。`planEmptyFolderRemoval({ steps, createdFolderIndexes, filledFolderIndexes, characterFolderIndexes })` を新規（`Iterable` で受ける。一番上のフォルダが `characterFolderIndexes` にある木だけ、作った・中にキャンバスを作っていない一番上のフォルダだけを手順の順で返す。合わせたフォルダは消さず子だけを見る）。先頭の責務定義を3行以内で直した。
    *   `DropReportDialog`：`DropReport` の二重定義をそろえ、`REPORT_SECTIONS` を設計14の並びにして `formatEntry`（行の文字の作り方）を表に持たせた（`partial` の特別扱いを表の値にした）。
    *   テスト：`CanvasDropRules.test.js` に新区分の空の判定・`isCharacterMode`・`planEmptyFolderRemoval` を追加。`node --test`：7848件 fail 0、`node tools/check-rules.js`：終了コード0。

### タスク13: ドロップの手順（`CanvasDropImporter`・`CanvasFileOperations` のドロップ）
*   **作業内容** :
    *   `js/edit/CanvasDropImporter.js`：任意の依存 `characterImporter`（`importCharacter`・`openImported`）・`promptCharacterName` を追加。`run` に `isCharacterMode`（`planDropImport` へ渡す）。口があるときだけ、入れる先のプロジェクトの前からあるフォルダの控え（`describeContainer`。求められなければ片付けない）、`canvas` でキャラクターと分かった物を作らずに控える（新しい版は `newerVersion`）、`import` でキャラクターなら `notImportable`、作れた・上書けたキャンバスを `{fileCanvasName, id}` で控える（`#finishCanvas` の引数をまとめた）、手順5.1（`planEmptyFolderRemoval` → `deleteNode`）、6.1（控えた順に `importCharacter`。「残りも同じにする」は `rememberedCharacter` で別に覚える・欄は `promptCharacterName`）、6.2（インポートを行っていなければ最後の1つを `openImported`）。口が無いときはキャラクターを `unreadable`・片付けなし（今まで）。読む順は `planDropImport` の決まりに従うとだけ JSDoc に書いた。
    *   `js/edit/CanvasFileOperations.js`：`importDrop(captured, shiftKey, options = {})`（`isCharacterMode` は `true` だけ真。処理中を終えた後に `#showOpenedCharacter()`。不受理では呼ばない）、`#readForDrop` のキャラクターは `{kind:'character', character}`・新しい版は `{kind:'newerCharacter'}`。JSDoc と先頭の責務定義（3行のまま）を直した。
    *   `js/edit/CanvasLibrary.js`：「■ 読むだけの照会」の使い手の1行だけ（`describeContainer` の使い手に `CanvasDropImporter`・`CharacterCanvasLink` を足した。コードは変えていない）。
    *   テスト：`test/edit/CanvasDropImporter.character.test.js` 新規（17件）、`test/edit/CanvasFileOperations.drop.test.js` に `isCharacterMode` の受け渡し・キャラクターの読み取り結果・`showOpenedCharacter` を追加。今の `CanvasDropImporter.test.js` は変えずに通る。
    *   `node --test`：7870件 fail 0、`node tools/check-rules.js`：終了コード0。
    *   **監査指摘の修正（軽微）**：`characterFolderIndexes` には、キャラクターファイルの直接の親が一番上のフォルダ（手順の `parentFolderIndex` が `null` の `folder` 手順）のときだけ、その `folderIndex` を入れる（`#runCanvasStep` で `steps` から親のフォルダの手順を引いて判定。新しい決まりは作っていない）。state の説明コメントを合わせた。`CanvasDropImporter.character.test.js` に入れ子（`pack/sub/+hero.js`）のテストを1件足した（片付けの対象にならず、`deleteNode` なし）。

### タスク14: ドロップの動作の規則・受け口・帯（`FileDropRules`・`FileDropWiring`・`FileDropBand`）
*   **作業内容** :
    *   `js/core/FileDropRules.js`：`resolveFileDropMode(shiftKey, isCharacterMode = false)`。`isCharacterMode === true` のときだけ `Shift` を見ずに `'character'`（決まりはこの1か所。JSDoc に記載）。
    *   `js/wiring/FileDropWiring.js`：任意の依存 `isCharacterMode`（既定は常に偽）を追加。帯は `resolveFileDropMode(event.shiftKey, isCharacterMode())`、`drop` は同じ値の `mode` で `onDrop(captured, mode === 'import', mode === 'character')`（ベクターエディタでは第2引数は今の `shiftKey === true` と同じ値）。クラスの JSDoc（依存・■ 判定は持たない）を直した。`isActive` の説明は「ベクターエディタが」→「ドロップを受け付けてよいか」に直した（タスク17で `main.js` が替えるため）。受け付けの判定（`isActive`＋`acceptsFileDrop`）は変えていない。
    *   `js/palette/FileDropBand.js`：`show('character')` の文言（1行目「離すと開く」、2行目「キャラクター・キャンバスのファイルとフォルダを読み込みます（画像は読みません）」）を文言の表に追加。`'open'`・`'import'` の文は不変。
    *   テスト：`FileDropRules.test.js` に `isCharacterMode`（`Shift` によらず `'character'`・省略／`true` 以外は今と同じ）を追加。
    *   `node --test`：7873件 fail 0、`node tools/check-rules.js`：終了コード0。`main.js` は未変更（ドロップの受け付けはまだベクターエディタのみ）。

### タスク15: 名前のぶつかりの小窓とキャラクターパレットの「開く」（`CanvasNameConflictDialog`・`CharacterPalette`・`index.html`・`main.js`）
*   **作業内容** :
    *   `js/palette/CanvasNameConflictDialog.js`：`ask`・`askWithApplyToRest` に任意の `itemKind`（`'canvas'` 既定・`'character'`）。見出し（`#canvas-conflict-title`）と文を文言の表 `ITEM_KIND_TEXTS` から入れる（未知の種類・省略は今のキャンバスの文言）。見出しの要素を要る要素に加えた（`index.html` に元からある）。責務定義・JSDoc を直した。
    *   `js/palette/CharacterPalette.js`：`#character-open-file-input` と `openFilePicker()`・`change` の配線（`CanvasPalette` と同じ形）、必須の注入 `onOpenFile(file)`、`promptCharacterName(initialName)`（`window.prompt('キャラクター名を入力してください', initialName)`）、`FILE_NOTICE_MESSAGES` に `characterReadIncomplete`（見つからないパーツ（5個まで・「、ほかn個」）と「読めないパーツ（n個）を読み込みませんでした。」を「。」でつなぐ）と写す5つ（`readFailed`・`partialRead`・`characterVersionUnsupported`・`characterUnavailable`・`characterOpenFailed`。`CanvasPalette` と同じ文）。`FileNotice` の typedef・先頭の責務定義・クラスの JSDoc を直した。
    *   `index.html`：`#character-list-panel` に `#character-open-file-input`（`hidden`、`accept` はキャンバスの「開く」と同じ）とパネルの説明コメント。
    *   `js/main.js`：`CharacterPalette` の `onOpenFile: (file) => characterFileOperations.openFile(file)` だけ。
    *   テストは置かない（DOM）。`node --test`：7873件 fail 0、`node tools/check-rules.js`：終了コード0。

### タスク16: 「開く」のつなぎとメニュー（`main.js`・`CharacterMenuItemRules`・`MenuItemRules`）
*   **作業内容** :
    *   `js/main.js`：`CharacterImporter` の import、`characterCanvasLink` の生成の直後に `characterImporter` の生成（`switchToCharacter` は後で宣言される `editorModeWiring.switchTo(EDITOR_MODE.CHARACTER)`）。`CanvasFileOperations` に `characterReader`（`openCharacterFile`・`showOpenedCharacter`）、`CharacterFileOperations` に `importer`（`importCharacter`・`openImported`）・`askNameConflict`（`canvasConflictDialog.ask`）・`promptCharacterName`（`characterPalette.promptCharacterName`）、キャラクターのメニューの `commands` に `openFile: () => characterPalette.openFilePicker()`、8.2 の先頭のコメントに読み込みの持ち主を追記。後から宣言される物は遅れて参照する形（呼ばれるのは起動後の操作のみ）。
    *   `js/core/CharacterMenuItemRules.js`：ファイルのメニューを 新規キャラクター・開く（`MENU_DEFINITIONS` の `openFile` を取り出し）・区切り・… に。「開く」は共通の判定に加えて `characterState` が読み込み中・処理中でないとき押せる（`exportProjectZip` と同じ分岐）。JSDoc を直した。
    *   `js/core/MenuItemRules.js`：`openFile` の `title` だけを設計17の文言に。
    *   テスト：`CharacterMenuItemRules.test.js` に並び・全項目のid・共通項目の数（22）・「開く」の押せる条件（fileState×characterState の全組み合わせ）を更新・追加。`node --test`：7874件 fail 0、`node tools/check-rules.js`：終了コード0。

### タスク17: ドロップと後からつなぐのつなぎ（`main.js`）
*   **作業内容** :
    *   `js/main.js`：`CanvasDropImporter` に `characterImporter`（`importCharacter`・`openImported` を遅れて呼ぶ2つの関数）と `promptCharacterName`（`characterPalette.promptCharacterName`）。`FileDropWiring` の `isActive` を外し `isCharacterMode: () => editorModeState.isCharacter()` を足し、`onDrop` を `(captured, shiftKey, isCharacterMode) => importDrop(captured, shiftKey, { isCharacterMode })` に。7.6.1 のコメントを、下絵の貼り付け（`UnderlayWiring`）だけがベクターエディタのときだけ働く形に直した。
    *   `characterCanvasLink` の生成に `partEditor`・`marks`・`toNameKey`・`isShown: () => editorModeState.isCharacter()` を足し、直後に購読5行（`canvasLibrary`・`characterLibrary`・`characterPartEditor`・`editorModeState`・`characterExportMarks` の `onChange` → `characterCanvasLink.linkMissingParts()`）を追加。`syncCanvasNames` の購読（`canvasLibrary.onChange`）より後に登録する理由をコメントに書いた。
    *   テストは置かない（配線）。`node --test`：7874件 fail 0、`node tools/check-rules.js`：終了コード0。

### タスク18: JSDoc の記載漏れの確認と作業レポートの完成
*   **作業内容** :
    *   `js/palette/CanvasPalette.js`：`FileNotice` の typedef の `fileName` の説明に「キャラクターのファイルの4つの通知は持つ」を足し、`js/edit/CanvasFileOperations.js` 側の同じ typedef とそろえた（JSDoc のみ）。`FILE_NOTICE_MESSAGES` の JSDoc に、`CharacterPalette` と同じ文を二重に持つこと・変えるときは両方を揃えることを足した（5章のタスク15の注意に書いた「両方の JSDoc に揃えること」の `CanvasPalette` 側が抜けていた）。
    *   `js/edit/CharacterFileOperations.js`：`CharacterFileNotice` の JSDoc に、`CharacterPalette` の `FileNotice` が写しであることを足した（`CharacterPalette` 側には元からあった）。
    *   `js/core/FileDropRules.js`：先頭の責務定義の「開く／インポートのどちらになるかを決める規則」を、`'character'` を足した今の中身に合わせて「開く／インポート／キャラクターエディタの開くのどれになるかを決める規則」に直した。
    *   確かめたファイル：`git diff b649476f --name-only -- js/` の27ファイルすべて。先頭5行の責務定義は27ファイルとも読んで中身と照らした（上の `FileDropRules` のほかは直す所なし）。関数・メソッドの `@param` は、簡易のスクリプトで数と名前を突き合わせ、出た指摘を読んだ。残りは分割代入の引数（`{ a, b }` の中身）・コンストラクタの引数の記法・スクリプトの分割の誤りで、実際の漏れは見つからなかった。クラス・関数・メソッドの JSDoc の有無は `node tools/check-rules.js` の `jsdoc`（違反0件）に頼った。確かめていないこと：typedef の `@property` の1つ1つの正しさ、すべての関数の `@returns`、分割代入の引数の中身の1つ1つの説明、本文の細かい言い回し。
    *   二重定義の確認：`FileNotice`（`CanvasFileOperations.js` と `CanvasPalette.js`）は種類の列挙・各項目の形・説明が同じ（上の `fileName` の1か所をそろえた）。`DropReport`（`CanvasDropRules.js` と `DropReportDialog.js`。定義はこの2つだけ）は11区分の名前・形・順が同じで、両方に「揃えること」の注記がある。`CharacterFileNotice`（`CharacterFileOperations.js`）と `CharacterPalette.js` の `FileNotice`・`CharacterPaletteState` と `CharacterFileOperationsState` は、種類の列挙・各項目の形が同じ（`CharacterPalette` の `FileNotice` には元から注記があり、反対側の注記を足した）。知らせの文は、`CanvasPalette` と `CharacterPalette` の `readFailed`・`partialRead`・`characterVersionUnsupported`・`characterUnavailable`・`characterOpenFailed` が文字まで同じ（`zipIncomplete`・`zipExportFailed` は同じ関数 `buildZipIncompleteMessage` と文を各ファイルに持つ。こちらは目で読んだ範囲では同じで、タスク18では文字の突き合わせをしていない）。文を直す必要はなく、「どちらが正か」の判断は要らなかった。
    *   4章の欄：タスク1〜17がそろっている（タスク14の欄もある。作業内容・テスト・`node --test`・`node tools/check-rules.js` の結果の記載あり）。3章のタスク1〜18は `[x]`（タスク19が `[ ]`。いずれもタスク18の時点の状態）。5章は、タスクの順に並べ直し、同じ内容の重複をまとめた（「開発資料の更新予定」の各行を1行に、目視確認を1行に。タスク13の注意の古くなった記述は4章の監査指摘の修正に合わせて直した）。並べ直しの後、diff 監査の指摘を受けて HEAD の5章の削除行と追加行を1行ずつ突き合わせ、消えていた次を戻した：「キャラクターエディタで開いたキャンバスの知らせ」の項目（元の文のまま、タスク11の注意の後へ）、タスク17の目視確認の「キャラクターエディタでキャラクターファイルを落とす」（目視確認の行へ）、タスク11の更新予定の「2章の更新予定の範囲内」（まとめた行で「落とした物の見分けと読む順」に狭めて書いていたのを元の範囲へ）。ほかの削除行の内容は、並べ直した行・まとめた行に残っている。2章「開発資料の更新予定」に足りない影響は見つからなかった。資料本体は変更していない。
    *   `node --test`・`node tools/check-rules.js`：`node --test`：7874件 fail 0、`node tools/check-rules.js`：終了コード0（違反0件。JSDoc を直した後に実行）。

### タスク19: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` のみ変更。1章：`io/` の行を「キャラクターファイル（書き出し形式）の組み立てとテキストからの読み取り」に、「表で照らせない向き」の `edit/` 内の import に `CharacterImporter` → `CharacterCanvasRules` を足した（`import-rules` の表は変えていない）。
    *   2章：責務の持ち主に「キャラクターファイルの読み込みの手順 → `CharacterImporter`」「絵が無いパーツを後からつなぐ手順 → `CharacterCanvasLink.linkMissingParts`」の2行を足した。既存の行は、`CharacterSerializer`（`readFilePart`）・`CharacterModuleExporter`（`extractCharacterDataText`・`readModuleText`）・`CharacterFileOperations`（「開く」の受け口と開いたときの知らせ）・「落とした物の見分けと読む順」（モードごとの扱い・`planEmptyFolderRemoval`・中身での見分けは `FileContentReader.readFileText`）に足した。3章は変えていない。経緯・Phase 番号は書いていない。
    *   `node --test`・`node tools/check-rules.js`：資料のみの変更のため実行していない。

### 通しの監査の指摘の修正
*   **作業内容** :
    *   `js/main.js`：3.2.1 のコメントの「FileDropWiringの`isActive`」を、今の渡し方に合わせて「`isCharacterMode`」に直した（コメントのみ）。
    *   `js/edit/CanvasFileOperations.js`：`#openCharacterRead` の JSDoc に、`openCharacterFile` の結果と戻り値・知らせの対応（`'opened'`→真・知らせなし、`'canceled'`→偽・知らせなし、`'unavailable'`→偽・`characterUnavailable`、ほか→偽・`characterOpenFailed`）を書いた（JSDoc のみ。実コードと監査の見立ては一致）。
    *   `test/io/FileContentReader.character.test.js`：識別子違いのテストで、`readFileText` の直後に警告1回を確かめ、`deserializeFromText` の後に合計2回を確かめる形にし、テスト名を「警告は各呼び出しで1回」に直した（期待するふるまいは同じ）。
    *   `test/edit/CharacterCanvasLink.link.test.js`：`setup` に `keepThrows` を足し、`keepMarks` が例外を出しても `linkMissingParts` が真を返し `console.warn` が1回呼ばれるテストを1件足した。
    *   `node --test`：7875件 fail 0、`node tools/check-rules.js`：終了コード0。

### テストプレイ
*   2026-12-18、発注者がテストプレイを行い、OKの回答（テストプレイ後の修正なし。`Shift` を押したフォルダのドロップの中のキャラクターファイルは、5章の読み方のまま）。

## 5. 懸念事項・要確認ポイント
*   **前提の確かめ**：REQ の【前提】の「前の作業でできている前提のもの」は、今の実装と食い違いは見つからなかった（宣言の開始の定数 `CHARACTER_DATA_DECLARATION_START`・取り出す口が無いこと・`format`・`formatVersion`・`parts[]` のキー・`markExported(records)`・`syncCanvasNames`・`runExclusiveTask`・`#character-file-notice`・`CHARACTER_MODULE_FILE_PREFIX`）。
*   **関係する範囲の外で読んだ物**：`js/edit/CharacterCanvasLink.js`・`js/edit/CharacterCanvasRules.js`（パーツのつなぎ先と後からつなぐ手順の置き場を決めるため。どちらもこの計画で更新する）、`js/edit/CharacterListRules.js` の関数の一覧と `findCharacterNameConflict`（名前のぶつかりの照会の材料）、`js/edit/UnexportedMarkRules.js` の `resolveCreatedCanvasMark`（「リネームしたときは印が付く」をキャンバスと同じ決まりにするため）、`js/core/EditorModeRules.js` の `canSwitchEditorMode` と `js/wiring/EditorModeWiring.js` の `switchTo`（処理中はモードを切り替えられないことの確かめ）、`js/core/HistoryManager.js` の `undo`・`redo` の `#restore` の呼び方（取り消しの中でつなぎが走ることの確かめ）、`tools/check-rules.js` の先頭（検査の種類）、`test/edit/CanvasDropImporter.test.js`・`test/edit/CanvasDropRules.test.js`・`test/core/FileDropRules.test.js`・`test/io/CharacterModuleExporter.test.js` の一部（今のテストがそのまま通る分け方と、テストに宣言の開始の文字があることの確かめ）、`_log/res/261217_2044_RES_Phase19-05_Character_Export.md`（前の作業の形式の決定と計画書の書き方の確かめ）。どれも読むだけ。
*   **見つからないパーツの `canvasId`**：ファイルから開いた「絵が無い」パーツの元のキャンバスの識別子は、保存したキャラクターを読むときに捨てられないよう空でない値が要るため、パーツの識別子と同じ採り方の新しい値（`CharacterPartEditor.createPartIdIssuer`）にする。キャンバスの識別子とは採る所も形も別で重ならず、つなぐ判定は一覧にその識別子があるかだけを見るので、後から同じ名前のキャンバスができればつながる。キャンバスの識別子の形式には頼らない。
*   **「残りも同じにする」のキャンバスの✓**：ドロップの手順5では、`.js` を読むまでキャラクターかどうか分からないため、キャンバスの小窓の「残りも同じにする」は、後の `.js` がキャラクターファイルだけでも出ることがある（今の `hasLaterCanvasStep` のまま）。キャラクターの小窓の✓は、控えた数で正しく決まる。
*   **`Shift` を押したフォルダのドロップの中のキャラクターファイル（要確認）**：REQ 要件3の「ベクターエディタで`Shift`を押して落とした・「インポート」で選んだキャラクターファイルは、読まずに、キャンバスへは入れられないことを知らせる」は、対象をバラのファイルに限るとは書いていないが、今のフォルダのドロップは `Shift` を見ない（`Shift` のインポートはバラのファイルだけ）ので、それにそろえて「`Shift` のフォルダの中のキャラクターファイルは知らせずに読む（キャラクターとして作る・上書きする。開くかは設計0の表のとおり）」と読んだ。フォルダの中のキャラクターファイルも `notImportable` にするべきなら、発注者の確かめを受けて直す。
*   **キャラクターエディタでのドロップの受け付け**：受け付けるかは今のまま `canvasFileOperations.getState()`（キャンバスの側の読み込み中・処理中）で決める。キャラクターの一覧が読み込み中・処理中のときに落としたキャラクターファイルは、作らずに「保存できなかったファイル」になる（起動の直後などのまれな場合）。受け付けの判定にキャラクターの側の状態を足すと、ベクターエディタのドロップの受け付けも変わるため足さない。
*   **取り消しの中のつなぎ**：取り消し・やり直し（`restore`）の通知の中で、後からつなぐ手順が中身を書き直す（履歴には触れない）。`HistoryManager` は `#restore` の後に履歴の位置を動かすだけで、中身の書き直しを見ないので、取り消しの並びは崩れない。つなぐ前の中身の記録へ取り消すと、もう一度つながり（印は `keepMarks` で保つ）、書き出した時点の中身へ戻ったときは印が外れる。
*   **モードの切り替えが断られるとき**：処理中を終えた直後に、キャラクターエディタやベクターエディタでドラッグ中などで `canSwitchEditorMode` が偽なら、切り替えずに終わる（キャラクターは開いている。切り替えの予定は捨てる）。
*   **ベクターエディタの見た目の変化**：「開く」の `title` の文が両方のモードで長くなる。キャラクターファイルを「開く」「インポート」・`Shift` で落としたときの知らせ・一覧の区分が増える。ほかのベクターエディタの見た目・操作・保存・書き出しは変えない。帯の文言（ベクター）は変えない。
*   **目視確認（テストプレイ）**：両方のモードの「開く」で `+hero.js` を開く（名前のぶつかりの小窓の文言・上書き・リネーム・キャンセル・切り替わり・知らせ）、一式のzipを解凍したフォルダ・プロジェクトのzipを解凍したフォルダを両方のモードで落とす（包みのフォルダ・キャラクターの一覧・開くキャラクター・同じプロジェクトへ読み直したときに空のフォルダが残らないこと）、キャラクターエディタで画像を落とす・`Shift` を押して落とす（帯の文言）、ベクターエディタで `Shift` を押してキャラクターファイルを落とす・インポートで選ぶ、絵が無いパーツのあるキャラクターを開いた後に同じ名前のキャンバスを読み込む・作る・名前を変える（キャラクターエディタで出したときにつながり、`*` の有無が変わらないこと）。「開く」のメニューは、キャラクターエディタの「ファイル → 開く」でファイル選択が出てキャラクター・キャンバスのファイルが開けること、ベクターエディタの「開く」のツールチップの文も見る。取り消しの数が増えないことも見る（絵が無いパーツのつなぎ）。キャラクターエディタでキャラクターファイルを落とすことも見る。
*   **タスク6の注意（`CharacterLibrary`）**：`createCharacterFromFile` は `createCharacter` と違い `flushPendingSave` を待たず、開いているキャラクターに触れない（開いている物の自動保存と干渉しないため）。`overwriteCharacterFromFile` で開いているキャラクターを上書きすると、自動保存の印（`#dirtyIds`）は `#launchWrite` が外す。開いているキャラクターの履歴・選択を空にするのは呼ぶ側（タスク7の `handleDocumentReplaced`・タスク9）の仕事。2つの口は処理中（`busy`）を一時的に真にして通知するので、呼ぶ側（ドロップの手順）が連続して呼んでも直列に終わるのを待つこと。上書き・作成は知らせ（`notice`）を消す。
*   **タスク7の注意（`CharacterPartEditor`）**：`linkMissingParts` の「開いているキャラクターが無い」場合の単体テストは置いていない（テストの `setup` が必ずキャラクターを1つ開くため。`canPlace()` が `null` を返す条件は既存の `canPlace` のテストで確かめている）。`createPartIdIssuer` は今のパーツとの重なりを見ない（呼ぶ側のタスク9が新しい中身に使う前提）。
*   **タスク8の注意（`CharacterCanvasLink`）**：`keepMarks` の例外は `console.warn` だけにして、つないだ結果（真）は返す。`openCharacterName` が取れないときの名前は `''`（`keepMarks` は名前を指紋に使うため、`characterLibrary.getState` を持つ実物を前提とする）。
*   **タスク9の注意（`CharacterImporter`）**：`fileIO` は `DocumentFileIO` のインスタンス（`toCharacterName` はインスタンスメソッド）を渡す。`readFilePart` が `null` を返したパーツ（呼ぶ側が空でない識別子を渡すので起きない）は黙って飛ばし、`droppedCount` には数えない。`showOpenedCharacter` は切り替えを試みたら（例外でも）真を返す。リネームの答えの名前でもぶつかるときは、`resolveConflict` をもう一度呼ぶ（ドロップの「残りも同じにする」で同じ名前を返し続けると、番号付きの名前を返す `suggestion` の側で解決する前提）。上書きの名前は前からあるキャラクターの名前（`conflict.name`）を返す。
*   **タスク10の注意（`CharacterFileOperations`）**：`openFile` は自分の処理中（`#isProcessing`）を立てない（処理中は `canvasFileOperations.openFile` が持つ `busy` が合成後の `busy` に出るため）。`characterReadIncomplete` の `canvasNames` 等は持たない。`askNameConflict` が無いときの名前のぶつかりは `'cancel'`。`askNameConflict` の `canApplyToRest` は渡さない（開くは1ファイル）。
*   **タスク11の注意（`CanvasFileOperations`）**：`#showOpenedCharacter` は `#runReadOperation` の全操作（`importFile` を含む）の後に呼ぶが、インポートでは `openCharacterFile` が呼ばれず「出す予定」が立たないため切り替えは起きない。`#readForDrop` のキャラクターは設計13のとおり暫定で `unreadable`（タスク13で置き換える）。`characterVersionUnsupported` の `console.warn` は `FileContentReader` が1回出す。
*   **キャラクターエディタで開いたキャンバスの知らせ**：キャラクターエディタの「開く」でキャンバスのファイルを開いたときの知らせ（一部が読めない等）は、キャンバスの側の知らせを `#character-file-notice` へ写す。キャンバスの側の `#canvas-file-notice` にも同じ知らせが残り、ベクターエディタへ戻ると見える（プロジェクトのzipの写しと同じ）。
*   **タスク13の注意（`CanvasDropImporter`）**：`characterFolderIndexes` には、4章のタスク13の「監査指摘の修正」のとおり、キャラクターファイルの直接の親が一番上のフォルダのときだけ入れる（初めは親のフォルダを一番上かによらず入れ、`planEmptyFolderRemoval` に任せていたが、直した）。前からあるフォルダの控え（`describeContainer`）が取れない・例外のときは片付けをしない（前からあるフォルダを誤って消さないため）。`importCharacter` へ渡す `loadedCanvases` は呼ぶたびに複製して渡す。`openImported` は最後の1つだけ（`state.imported` が真なら開かない）。キャラクターの小窓の `canApplyToRest` は後に控えたキャラクターがあるか。キャラクターの［リネーム］の2つ目以降（覚えた物）で `suggestion` が無いときは `'cancel'`。`#readForDrop` はキャラクターの口の有無を知らないので、口が無いときの `unreadable` への振り替えは `CanvasDropImporter` が行う。
*   **タスク15の注意**：「開く」の `openFilePicker()` はメニューにまだつながっていない（タスク16）。`characterReadIncomplete` の文の「見つからないパーツ」と「読めないパーツ」は、どちらも無ければ空文字列（知らせは出ない）。`CharacterPalette` の写しの文5つは `CanvasPalette` と二重に持つ（両方の JSDoc に「揃えること」を書いた。`CanvasPalette` 側はタスク18で足した）。
*   **タスク16の注意**：`characterCanvasLink` にはまだ `partEditor`・`marks` 等を渡していない（タスク17）。ドロップの受け付け（`FileDropWiring`）も未変更。
*   **タスク17の注意**：購読5行は `characterCanvasLink` の生成直後（`characterCanvasLink` と `syncCanvasNames` の購読の後）にある。`editorModeState` は冒頭で生成済み、`characterExportMarks` は `characterCanvasLink` より前に宣言済みなので参照は遅れない。`linkMissingParts` 側が依存・`isShown`・`isLoaded` で自分で絞る。ドロップの受け付けは `acceptsFileDrop`（キャンバスの側の状態）だけになり、キャラクターエディタでも受ける。
*   **開発資料の更新予定（タスクごとの確認）**：タスク6・7・8・9・10・11・13・15・16・17 は影響なし（2章の「開発資料の更新予定」の各行の範囲内。タスク6は責務の持ち主の行「キャラクターの一覧・開いているキャラクターの状態と保存の手順 → `CharacterLibrary`」、タスク7はタスク8の行、タスク8は「絵が無いパーツを後からつなぐ手順」、タスク9は `CharacterImporter` の行、タスク10は `CharacterFileOperations` の行、タスク11は2章の更新予定の範囲、タスク13は「落とした物の見分けと読む順」の範囲）。タスク12・14 も新しい持ち主は増えない（`DropReportDialog` の区分は表の中身、`resolveFileDropMode` の `isCharacterMode` は2章の更新予定の「`Shift` の意味は `FileDropRules`」の範囲）。タスク1〜5 は、5章に個別の行が無い。2章の更新予定の既存の行（`CharacterModuleExporter`・`CharacterSerializer`・`FileContentReader`・「頭の印は `DocumentFileIO`」・`CharacterCanvasRules`・`CharacterMarkRules`・`CharacterExportMarks` の持ち主の行）のもとの内容で足りると読み、新しい持ち主は増えないと判断した（`toCharacterName` の追加は、持ち主の行「頭の印（`+`）→ `DocumentFileIO`」の範囲）。
*   **タスク18の確認の範囲**：JSDoc の確認は、`@param` の数と名前を機械で突き合わせた（簡易のスクリプト。分割代入の引数は見ていない）上で、分割代入の引数・先頭の責務定義・二重定義（`FileNotice`・`DropReport`・`CharacterFileNotice` と `CharacterPaletteState`・知らせの文）を目で確かめた。typedef の `@property` の1つ1つと、すべての関数の `@returns` までは確かめていない。二重定義の文の写し（`CanvasPalette` と `CharacterPalette` の5つの文）は文字が同じで、直す文は無かった（どちらが正かの判断は要らなかった）。
