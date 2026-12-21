# RES: 作業計画・作業レポート (Phase 20-03) : アンカーの書き出しと読み込み
* 参照元REQ: `./_log/req/261221_1352_REQ_Phase20-03_Anchor_Export_Import.md`

## 1. 作業目的
キャラクターのアンカーをキャラクターファイルに書き出し、開き直すと同じアンカー（名前・親・相対の位置と角度・並び）に戻るようにする。ゲームは既定の export から `character.anchors.<名前>` で1回で引け、キャラを置いた変換をかけるだけで、キャラ全体の座標の位置 `x`・`y` と角度 `angle`（エディタの画面のアンカーの位置・向きと同じ値）を使える。書き出したファイルの `draw(ctx)`・`bounds` は変えない。読み込んだアンカーには、同じキャラクターのパーツ・ほかのアンカーと重ならない新しい識別子を振る。アンカーだけを変えても書き出していない変更の `*` が付くようにし、アンカーの無いキャラクターの印は今のまま変えない。

## 2. アーキテクチャ設計

### 設計0：ファイルのデータの形と版の判断（REQ 作業手順2の「最初に書くこと」）
*   **(1) データに足す `anchors` の形**：キャラクターファイルのデータ（`const characterData = <1行のJSON>;`）を `{ format, formatVersion, parts, anchors }` にする（キーの順もこのとおり。`anchors` は `parts` の後ろ）。
    *   `anchors` はアンカーの名前をキーにしたオブジェクト。値は `{ x, y, angle, parent, localX, localY, localAngle }`（キーの順もこのとおり）。キーの並びはキャラクターの中身のアンカーの並びの順。アンカーが無くても `{}` を書く。
    *   `x`・`y`・`angle`：キャラ全体の位置と角度（丸めない）。`parent`：親のパーツの、同じデータの `parts` の中の番号（0から）。原点、または親が今のパーツに無いアンカーは `null`。`localX`・`localY`・`localAngle`：親からの相対の値（`parent` が `null` のときはキャラ全体の値と同じ）。
    *   キーの並びが保たれる理由（JSDoc に書く）：使える名前は英字か `_` で始まる（`isValidCharacterAnchorName`）ので、整数の形のキー（オブジェクトのキーの並びで先へ出る）にならない。
    *   オブジェクトの組み立ては `Object.fromEntries`（自分のプロパティとして作るので、どんな文字列でもプロトタイプを変えない）。組み立て（`toModuleText`）は、名前の決まりに合わない名前・前に書いた名前と同じ名前のアンカーを書かない（`isValidCharacterAnchorName`・`hasCharacterAnchorName`。書き出したJSのオブジェクトのリテラルで `__proto__` などが特別な意味を持たないようにするため。エディタが作る名前は決まりに合うので、ふつうは起きない）。名前はデータのJSONのキーにだけ入り、コードとして解釈されない（今の組み立ての決まりのまま）。
    *   既定の export（`{ ...characterData, bounds, draw }`）の行・`BODY_SOURCE`・宣言の行の形は変えない（`anchors` はデータに入るので、既定の export にそのまま出る）。
    *   先頭の固定の説明コメント（`HEADER_COMMENT`）に、`anchors` の意味（名前で引く（例 `character.anchors.vulcan_l`）・キャラ全体の座標（原点から。パーツの位置・角度・倍率・反転を当てた後）・角度は度で画面で時計回りが正、0度は右（+x）向き、-180より大きく180以下・ゲームが読むのは `x`・`y`・`angle`・`parent` と `local…` はエディタが開き直すための値）を足す。データの列挙「format・formatVersion・parts」に `anchors` を足す。`const characterData = ` で始まる行を置かない（今の注意のまま）。
*   **(2) 版（`CHARACTER_MODULE_FORMAT_VERSION`）は上げない（1のまま）**。理由（`CHARACTER_MODULE_FORMAT_VERSION` の JSDoc の基準による）：
    *   最上位の新しいキーで、読む側（ゲーム・エディタの「開く」）は最上位の知らないキーを無視する。無視されても `parts` の値だけで同じ配置に描け、同じ配置（パーツ）に開き直せる（`draw`・`bounds` は `anchors` を読まない）。これは基準の「版を上げない足し方」（描く・置く変換に効かない値）に当たる。
    *   既存のキー（`format`・`formatVersion`・`parts` とその要素）の意味・単位は変わらず、原点の意味も変わらない（基準の「上げる」例の「アンカーで原点の意味が変わる」には当たらない）。既定の export は既存のキーと `draw` の約束を変えずにキーが1つ増えるだけ。
    *   その結果、この作業より前に書き出したファイル（`anchors` が無い版1）はそのまま開け（アンカーの無いキャラになる）、新しいファイルを古いエディタで開くとアンカーだけが落ちる（パーツは正しく開ける。`CHARACTER_FORMAT_VERSION` の JSDoc の、中身の `anchors` を版を上げずに足した考え方と同じ）。
    *   JSDoc の「ここで直す所」に、アンカーの値のキーを足す・変えるときに直す所と、版を上げずに `anchors` を足した理由を書く。直す所はタスクごとに、その時点で存在する物だけを書き足す：タスク2で書き出しの側（`#toDataCharacterAnchor`・組み立ての入力 `CharacterModuleCharacterAnchor`・`io/CharacterSerializer` の `readFileCharacterAnchor`（タスク1で足す））と版を上げない理由を書き、タスク3で読む側（`#fromDataCharacterAnchors`・読み取りの結果 `CharacterModuleReadCharacterAnchor`）を足す。
*   **(3) キャラ全体の位置と角度を求める所と口**：`edit/CharacterExportRules.js` に足す `assembleModuleCharacterAnchors`（状態を持たない規則。何も import しない）が、引数で受けた `core/CharacterAnchorRules` の `findCharacterAnchorParentPart`（親が今のパーツに無いアンカーは原点の子として扱う判定）と `toCharacterAnchorWorldPose`（キャラ全体の位置・角度の口）を呼んで求める。これはエディタの画面の印・オプションバーの全体の欄と同じ口（`resolveCharacterAnchorPose` は `toCharacterAnchorWorldPose(findCharacterAnchorParentPart(parts, anchor.parentId), anchor)` そのもの。今のコードの名前のまま）で、式を書き写さない。
    *   2つの関数は `main.js` が `CharacterExporter` へ注入し（`edit/ → core/` は表の「出元だけ」に `CharacterExporter` が無いので import しない）、`CharacterExporter` が規則へ渡す。import の表は変えない（`main.js -> js/core/` は今の行）。
    *   `parts` は記録の全パーツ（隠した・絵が無いパーツを含む）の並びで、`assembleCharacterModuleParts` が返す `moduleParts` と同じ順（全パーツを並びのまま返す）なので、`parts.indexOf(親のパーツ)` が書き出すデータの `parts` の番号になる。隠したパーツ・絵が無いパーツに付けたアンカーもパーツの値から求めて書く。

### 設計1：読み込みでファイルのパーツの番号を新しいパーツへ対応させる方法（REQ 作業手順2の「次に書くこと」）
捨てる所が2段（`readModuleText` の `#fromDataPart` が `null`＝`droppedCount`、`CharacterImporter` の `readFilePart` が `null`）あるので、それぞれの段が自分の段の番号の対応を持つ。
*   **1段目（`io/CharacterModuleExporter.readModuleText`）**：ファイルの `parts` を読みながら「ファイルの番号 → 読み取りの結果の `parts` の番号（捨てた要素は `null`）」の並びを作る。アンカーの `parent` は、整数で 0 以上・ファイルの `parts` の長さ未満で、その要素が捨てられていなければ、読み取りの結果の `parts` の番号（`parentPartIndex`）に直し、そうでなければ `null` にする。
*   **2段目（`edit/CharacterImporter.#buildDocument`）**：読み取りの結果の `parts` を `readFilePart` で読みながら「読み取りの結果の番号 → 新しいパーツの識別子（`null` を返して捨てた物は `null`）」の並びを作る。アンカーの親は、`parentPartIndex` が番号ならその並びの識別子（無ければ `null`）、`null` なら `null`。
*   親が見つかったアンカーは相対の値（`localX`・`localY`・`localAngle`）、親が見つからない（`parent` が番号でない・範囲の外・そのパーツが1段目か2段目で捨てられた・`null`）アンカーは原点の子にして、キャラ全体の値（`x`・`y`・`angle`）を相対の値として読む。どちらの値も `readFileCharacterAnchor`（保存したキャラを読むときと同じ決まり：位置は有限の数でなければ0、角度は有限の数なら範囲へそろえ、そうでなければ0）で読み、直しは知らせない。

### 設計2：読み込んだアンカーの識別子を振る所と口（REQ 作業手順2の「あわせて書くこと」）
*   持ち主の `edit/CharacterAnchorEditor.js` に、公開の口 `createCharacterAnchorIdIssuer(parts)` を足す。返す関数は呼ぶたびに識別子を1つ発行し、`parts` の識別子と、これまでにその関数が出した識別子のどちらとも重ならない。中では今の `#issueCharacterAnchorId(parts, 出した物の並び)` を呼ぶので、識別子の形（`anchor-…`）は private のメソッドに閉じたまま（`CharacterPartEditor.createPartIdIssuer` と同じ形の口）。
*   `CharacterImporter` は注入の `characterAnchorEditor`（使う口は `createCharacterAnchorIdIssuer` だけ）を受け、`#buildDocument` でパーツを読み終えた後に、新しいパーツの並びを渡して発行の関数を作り、読み込むアンカーごとに1つ振る。`main.js` が `characterAnchorEditor`（`CharacterImporter` より前に生成済み）を注入する。
*   これで、読み込んだアンカーの識別子は、同じキャラクターのパーツの識別子とも、ほかのアンカーとも重ならない（記録の読み取り `readRecord` の `readCharacterAnchors` が知らせずに捨てる条件に当たらない）。

### 設計3：読み取り（`io/CharacterModuleExporter`・`io/CharacterSerializer`）
*   `CharacterModuleExporter` は `core/CharacterAnchorNameRules.js` の `isValidCharacterAnchorName`・`hasCharacterAnchorName` を import する（`js/io/ -> js/io/ js/core/` は表の今の行。`CharacterAnchorNameRules` は何も import しないので循環しない）。先頭の責務定義の「何もimportしない」を「import は `core/CharacterAnchorNameRules` だけ」に直す。
*   `readModuleText` の `'ok'` の結果に `characterAnchors`（`CharacterModuleReadCharacterAnchor` の並び）と `droppedCharacterAnchorCount`（アンカーとして読めずに捨てた数）を足す。`'notCharacter'`・`'unsupportedVersion'` の決まりは変えない（`anchors` の形が悪くても `'notCharacter'` にしない）。
*   `#fromDataCharacterAnchors(dataCharacterAnchors, readPartIndexes)`（データのキーを読む所。`#toDataCharacterAnchor` と対）：
    *   `anchors` がプレーンなオブジェクトでない（無い・配列・`null`・数など）→ アンカー無し、捨てた数0（知らせない）。
    *   `Object.entries` の順に、名前（キー）が `isValidCharacterAnchorName` に合わない（`__proto__` を含む。`JSON.parse` は `__proto__` のキーも自分のプロパティにするので、ここで捨てる）・前に読んだアンカーと同じ名前（`hasCharacterAnchorName`）・値がプレーンなオブジェクトでない → 捨てて数える。
    *   読めた物は `{ name, parentPartIndex, local: { x: localX, y: localY, angle: localAngle }, world: { x, y, angle } }`（値はファイルのまま。意味・範囲・既定の値は `readFileCharacterAnchor` が決める）。
    *   注意（JSDoc に書く）：JSON のテキストで同じキーが2回あると、`JSON.parse` が後ろの値の1つにまとめるので、ファイルからは「同じ名前の2つ目」は届かない（数えられない）。同じ名前の判定は、名前の決まりの持ち主の口を通す形として残す。
*   `CharacterSerializer` に `readFileCharacterAnchor({ id, name, parentId, values })` を足す（`readFilePart` と同じ形）：`values`（`{x, y, angle}`。プレーンなオブジェクトでなければ空として扱う）を並べ、内部の `readCharacterAnchor` で読む（`parentId` はそのまま使う。親を確かめるのは呼ぶ側）。`id`・`name` が空でない文字列でなければ `null`。知らないキーは入れない。既定の値はここに持たない（`readCharacterAnchor` の決まり）。
    *   `parentId` をそのまま残す渡し方：`readCharacterAnchor(characterAnchor, partIds)` は `partIds` に無い `parentId` を `null` にする（`js/io/CharacterSerializer.js` の `readCharacterAnchor`）。そこで `readFileCharacterAnchor` の中で、第2引数に `parentId` だけを入れた集合（`parentId` が文字列なら `new Set([parentId])`、そうでなければ空の `Set`）を作って渡す。これで文字列の `parentId` はそのまま残り、`null`（文字列でない値）は `null` になる。呼ぶ側（`CharacterImporter`）は集合を渡さず、`parentId` に新しいパーツの識別子か `null` を渡すだけ（引数の形は変えない）。`readCharacterAnchor`・`readCharacterAnchors`・`readRecord` は変えない。

### 設計4：読み込みの手順（`edit/CharacterImporter`）
*   `#buildDocument` が返す中身を `{ ...createEmptyDocument(), parts, anchors: characterAnchors }` にする（`anchors` は中身のキー。読んだアンカーの並びを持つ局所の変数は `characterAnchors`。ファイルにアンカーが無ければ空の並び）。上書き（`overwriteCharacterFromFile`）も作る（`createCharacterFromFile`）もこの中身を丸ごと使うので、上書き前のアンカーは残らない（`CharacterLibrary` は中身を解釈せず入れ替える。変えない）。
*   `read.characterAnchors` が配列でなければ空、`read.droppedCharacterAnchorCount` が数でなければ0として扱う（偽の読み取り結果・前の形の結果でも動く）。
*   結果 `CharacterImportOutcome` の `'imported'` に `droppedCharacterAnchorCount` を足す（`read.droppedCharacterAnchorCount` のまま）。
*   印の控え（`#markImported`）は今のまま（控えは読み込んだ記録の中身から求めるので、アンカーを含む指紋になり印は付かない）。
*   先頭の責務定義とクラスの JSDoc に、アンカーの読み取り（親の番号の対応・識別子の発行・値の選び方）を足す。import は `CharacterCanvasRules` だけのまま。

### 設計5：知らせ（`edit/CharacterFileOperations`・`palette/CharacterPalette`）
*   `openCharacterFile` は、`missingPartNames`・`droppedCount`・`droppedCharacterAnchorCount` のどれかがあれば `characterReadIncomplete` を立て、知らせに `droppedCharacterAnchorCount`（無ければ0）を足す（形：`{ kind, missingPartNames, droppedCount, droppedCharacterAnchorCount }`）。typedef `CharacterFileNotice` と、写しの `CharacterPalette` の `FileNotice` に `droppedCharacterAnchorCount`（読めずに捨てたアンカーの数。`characterReadIncomplete` のみ）を足す。
*   `CharacterPalette` の `buildCharacterReadIncompleteMessage` に、パーツとは分けた文「読めないアンカー（n個）を読み込みませんでした。」を、読めないパーツの文の後に足す。今の文の並び（見つからないパーツ → 読めないパーツ）と、今ある場合の出る文字列は変えず、パーツとアンカーの両方を捨てたときに「。」が重ならないようにする（例：文の終わりの「。」を各文に持たせず「。」でつなぎ、捨てた文が1つでもあれば最後に「。」を付ける。今の場合の文字列が今と同じになることを確かめる）。

### 設計6：書き出していない変更の印（`edit/CharacterMarkRules`・`edit/CharacterExportMarks`（コメント））
*   `toExportFingerprint` を、アンカーの並び（`document.anchors`。配列でなければ空）が空なら今と同じ `JSON.stringify([name, parts])`、空でなければ `JSON.stringify([name, parts, characterAnchors])` にする（`characterAnchors` は `document.anchors` を読んだ局所の変数）。アンカーの無いキャラクターの指紋の文字列は今と同じなので、この作業の前に書き出したキャラクターに、アップデートだけで `*` が付かない。
*   アンカーを置く・動かす・回す・名前を変える・付け直す・複製する・消すは、どれも中身の `anchors` を書き換えるので指紋が変わって `*` が付き、書き出すと控えが今の中身になって消え、取り消して書き出した時点の中身に戻ると同じ指紋で消える（中身で比べる今の考え方のまま）。
*   `CharacterMarkRules` の typedef `MarkedCharacterRecord`（「`parts` だけを見る」）と関数の JSDoc、`CharacterExportMarks` のクラスの JSDoc の「名前と中身の `parts`」を「名前と中身の `parts`・`anchors`」に直す（コメントだけ）。

### 設計7：書き出しの手順（`edit/CharacterExportRules`・`edit/CharacterExporter`・`main.js`）
*   `CharacterExportRules.assembleModuleCharacterAnchors({ parts, characterAnchors, findCharacterAnchorParentPart, toCharacterAnchorWorldPose })`：アンカーの並び `characterAnchors` の順に、1件 `characterAnchor` ごとに `parent = findCharacterAnchorParentPart(parts, characterAnchor.parentId)`、`world = toCharacterAnchorWorldPose(parent, characterAnchor)` を求め、
    *   親があれば `{ name: characterAnchor.name, world, parentPartIndex: parts.indexOf(parent), local: { x: characterAnchor.x, y: characterAnchor.y, angle: characterAnchor.angle } }`、
    *   親が無ければ `{ name: characterAnchor.name, world, parentPartIndex: null, local: world と同じ値 }` を返す（形の持ち主は `io/CharacterModuleExporter` の `CharacterModuleCharacterAnchor`。型参照しない）。引数は書き換えない。名前の検査はしない（書く所の組み立てが持つ）。
*   `CharacterExporter`：注入に `findCharacterAnchorParentPart`・`toCharacterAnchorWorldPose` を足し、`#assembleText` で `assembleModuleCharacterAnchors` を呼んで `toCharacterModuleText({ parts: moduleParts, characterAnchors })` に渡す。キャラクターだけ・一式・プロジェクトのzipのどれも `#assembleText` を通るので、3つとも同じく入る。記録のアンカーの並びは、`listParts` と同じ形の内部の関数 `listCharacterAnchors(record)`（配列でなければ空）で取る。
*   `CharacterModuleExporter.toModuleText({ parts, characterAnchors = [] })`：`characterAnchors` を省くとアンカーの無いキャラ（`anchors: {}`）。`#toDataCharacterAnchor` が1件の値 `{ x, y, angle, parent, localX, localY, localAngle }` を作る（データのキーを書く所はここだけ）。

### 要件ごとの対応
*   要件1（書き出すデータの形）：設計0・設計7（タスク2・タスク4）。
*   要件2（読み込み）：設計1〜4（タスク1・3・5・6）。知らせはタスク7。
*   要件3（印）：設計6（タスク8）。
*   要件4（版）：設計0 (2)（タスク2で JSDoc に書き、読む側の直す所はタスク3で足す。上げないので旧版の読み取りは足さず、`anchors` の無いファイルが開けることをテストで確かめる）。
*   要件5（自動テスト）：各タスクのテスト。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/io/`（キャラクターファイルの形と読み取り・キャラクターの中身の読み取り）、`./js/edit/`（書き出し・読み込みの手順と規則・アンカーの識別子の発行の口・知らせ・印の決め方）、`./js/palette/`（知らせの文）、`./js/main.js`（注入）、`./test/`。
*   **関連する論理クラス**: `CharacterSerializer`（`readFileCharacterAnchor` を足す）・`CharacterModuleExporter`（`anchors` の書き出しと読み取り）・`CharacterExportRules`（`assembleModuleCharacterAnchors` を足す）・`CharacterExporter`・`CharacterAnchorEditor`（`createCharacterAnchorIdIssuer` を足す）・`CharacterImporter`・`CharacterFileOperations`・`CharacterPalette`・`CharacterMarkRules`・`CharacterExportMarks`（コメント）。新しいファイル（ソース）は作らない。
*   **新しいテストファイル**: `./test/io/CharacterModuleExporter.characterAnchors.test.js`・`./test/edit/CharacterImporter.characterAnchors.test.js`。

### 参照する責務
*   **層の地図（`PROJECT_ARCHITECTURE.md` 1章）**：`io/`＝作業データ形式の変換・キャラクターファイル（書き出し形式）の組み立てとテキストからの読み取り・保存先の読み書きなど（`io/ -> io/ core/` を import してよい）／`edit/`＝`io/`・`core/` の機能を組み合わせた手順。DOM を知らず、状態を持つ依存と `core/` の計算は注入で受ける。`edit/ → core/` は表の「出元だけ」のファイルだけ（`CharacterExporter`・`CharacterExportRules`・`CharacterImporter`・`CharacterAnchorEditor`・`CharacterFileOperations`・`CharacterMarkRules`・`CharacterExportMarks` は無い）、`edit/ → io/` も「出元だけ」のファイルだけ（同じく無い）／`palette/`＝自己完結するUI部品（何も import しない）／`core/`＝状態を持たない規則の関数など／`main.js`＝生成・注入（`main.js -> edit/ io/ core/ palette/ wiring/`）。`main.js` に足すのは注入の数行だけ。
*   **import の向き**：表（`import-rules`）は変えない。新しい import は `io/CharacterModuleExporter → core/CharacterAnchorNameRules`（`js/io/ -> js/core/` の今の行）と、`main.js → core/CharacterAnchorRules` の名前の追加（今の import の行に足す）だけ。`edit/` 内の import は今のまま（`CharacterExporter → CharacterExportRules`・`CanvasZipRules`、`CharacterImporter → CharacterCanvasRules`、`CharacterAnchorEditor → CharacterAnchorEditRules`、`CharacterExportMarks → CharacterMarkRules`）。`js/` の実行時の import に循環を作らない。
*   **責務の持ち主（2章）から**：
    *   キャラクターの中身の形式とその版・記録の読み取り・パーツの値の形と既定の値（`createPart`）・アンカーの値の形と既定の値（`createCharacterAnchor`）・ファイルから読んだパーツの値の読み取り（`readFilePart`） → `io/CharacterSerializer.js` だけ（ファイルから読んだアンカーの値の読み取り `readFileCharacterAnchor` もここに足す）。
    *   キャラクターファイル（書き出し形式）の形（識別子・版・データのキー・JS の形・`import` の文字列の書き方）と、テキストからの取り出しと読み取り（`extractCharacterDataText`・`readModuleText`） → `io/CharacterModuleExporter.js` だけ（`anchors` のキー・値のキーもここだけに書く）。
    *   キャラクターのアンカーのキャラ全体の位置・角度の求め方と相対の値への戻し方・角度と向きの換算・親が今のパーツに無いアンカーは原点の子として扱う判定（`findCharacterAnchorParentPart`） → `core/CharacterAnchorRules.js` だけ（書き写さない。書き出しも注入で受けたその口を呼ぶ）。
    *   パーツの値からパーツの変換を求める式と点・外枠への当て方 → `core/CharacterPartRules.js` だけ（書き写さない。書き出したファイルの `draw`・外枠の式は `CharacterModuleExporter` の写しで、変えない）。
    *   キャラクターのアンカーの名前の決まり（使える文字・長さ・同じ名前の判定） → `core/CharacterAnchorNameRules.js` だけ（ファイルの名前の検査も `isValidCharacterAnchorName`・`hasCharacterAnchorName` を使う）。
    *   キャラクターの中身へアンカーの並びを書く所 → `edit/CharacterPartEditor.js` の `commitCharacterAnchors`・`deleteSelected` だけ（識別子の発行は `edit/CharacterAnchorEditor.js`。形 `anchor-…` は `#issueCharacterAnchorId` の外で書かない）。パーツの識別子の形 `part-…` は `edit/CharacterPartEditor.js` の外で書かない（ファイルからの読み込みでは `createPartIdIssuer()` が返す関数で振る）。
    *   キャラクターファイルの読み込みの手順（名前のぶつかり・パーツのつなぎ先・作る／上書き・印の控え） → `edit/CharacterImporter.js` だけ。
    *   キャラクターの書き出しの手順 → `edit/CharacterExporter.js` だけ（何を書き出すかの規則は `edit/CharacterExportRules.js`）。
    *   キャラクターの書き出していない変更の印の状態 → `edit/CharacterExportMarks.js` だけ（決め方は `edit/CharacterMarkRules.js`）。
    *   キャラクターファイルを開いたときの知らせ → `edit/CharacterFileOperations.js` だけ（文言は `palette/CharacterPalette.js` の表。typedef `FileNotice` は `CharacterFileNotice` の写し）。
    *   キャラクターの一覧・開いているキャラクターの状態と保存の手順 → `edit/CharacterLibrary.js` だけ（変えない）。
*   **複数のファイルに書き足す手順（3章）から**：キャラクターファイルの版・データのキーの追加 → `io/CharacterModuleExporter.js` の `CHARACTER_MODULE_FORMAT_VERSION` の JSDoc／キャラクターの中身のパーツ・アンカーの値のキーの追加 → `io/CharacterSerializer.js` の `CHARACTER_FORMAT_VERSION` の JSDoc。
*   **用語の使い分け（3章）**：キャラクターのアンカーを指す名前は `CharacterAnchor`・`characterAnchor`・`CHARACTER_ANCHOR`・`character-anchor` を含める（例外は中身のキー `anchors` とキャラクターファイルのデータのキー `anchors`）。パスの点（`isSmoothAnchor`・`retractAnchorAt`）と一覧の `Shift` の起点（`anchorId`・`getAnchorId`）を、この意味で使わない。
*   **関係するファイルの先頭の責務定義（要約）**：`CharacterModuleExporter`＝キャラクターファイルの形式の定義・テキストの組み立て・取り出して読むこと（JS を実行しない。DOM に依存しない）／`CharacterSerializer`＝キャラクターの記録と中身の形・版・読み取り（import は `core/CharacterPartValueRules` だけ）／`CharacterAnchorRules`＝相対の値とキャラ全体の値の行き来ほか（読むだけ）／`CharacterAnchorNameRules`＝名前の決まり（何も import しない。読むだけ）／`CharacterAnchorEditor`＝アンカーの手順と並びの照会（import は `CharacterAnchorEditRules` だけ）／`CharacterPartEditor`＝パーツの照会と変更の手順（読むだけ）／`CharacterExporter`＝キャラクターファイル・一式の zip を組み立ててダウンロードする手順とプロジェクトのzipに入れるファイルの組み立て（import は `CharacterExportRules`・`CanvasZipRules` だけ）／`CharacterExportRules`＝書き出しの規則（何も import しない。名前の比べ方・ファイル名は引数で受ける）／`CharacterImporter`＝キャラクターファイルから読んだデータで作る・上書きする手順（import は `CharacterCanvasRules` だけ）／`CharacterFileOperations`＝書き出し・開くの受理・知らせ・印の当て方（何も import しない）／`CharacterPalette`＝キャラクターのパネル（知らせの文の表を持つ）／`CharacterMarkRules`＝印の決め方（何も import しない）／`CharacterExportMarks`＝印の状態と保存先への読み書き（import は `CharacterMarkRules` だけ）／`FileContentReader`＝ファイルの中身の判別（読むだけ。変えない）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章：`import-rules` の表は変えない。表で照らせない向きの列挙も変えない（新しい import は `io/ → core/` の今の行の中。`edit/` 内の import は変えない）。
*   2章「責務の持ち主」：
    *   `CharacterSerializer` の行の「ファイルから読んだパーツの値の読み取り（`readFilePart`）」を「ファイルから読んだパーツ・アンカーの値の読み取り（`readFilePart`・`readFileCharacterAnchor`）」に直す。
    *   `CharacterAnchorRules` の行の括弧の「描く・一覧・選ぶ・付け直す・欄・複製・置く手順・パーツの手順はその結果を使う」に「書き出し」を足す。
    *   「キャラクターの中身へアンカーの並びを書く所」の行の括弧の「識別子の発行」を「識別子の発行（ファイルから読んだアンカーに振る口 `createCharacterAnchorIdIssuer` も）」に直す。
*   3章：変えない（キャラクターファイルのデータのキーの追加の手順は、今の行が指す `CHARACTER_MODULE_FORMAT_VERSION` の JSDoc に書く）。
*   （タスクの実行中に影響が見つかったら、ここへ追記する。）

## 3. タスクリスト
共通：どのタスクも、終わりに `node --test`（`fail 0`）と `node tools/check-rules.js`（終了コード0）を通す（注入を足すときは、受ける側と `main.js` と、その依存を偽物で作るテストを同じタスクで直す）。作る・変える関数・メソッド・typedef に JSDoc を書き、決まりとその理由はソースのコメントに書く（REQ・RES・Phase の番号をソースに書かない）。`edit/` の引数のアンカー・パーツの型は `io/CharacterSerializer` を型参照せず、読む項目だけを書いて「形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`（`CharacterPart`）。表の都合で型参照しない」と添える。キャラクターのアンカーを指す新しい名前は `CharacterAnchor`・`characterAnchor`・`CHARACTER_ANCHOR`・`character-anchor` を含める（例外は中身のキー `anchors` とキャラクターファイルのデータのキー `anchors` の2つだけで、引数・局所の変数も決まりの対象。新しく作る引数・局所の変数は、並びを `characterAnchors`、1件を `characterAnchor` にする。計画に書いた名前はこの形にそろえてある。今のコードにある既存の名前は変えない）。パーツの変換の式・アンカーのキャラ全体の値の計算・名前の決まり・親が無いアンカーの判定・識別子の形を書き写さない。テストのためにソースの `export` を足さない。開発資料に影響が出るときは2章の「更新予定」へ追記する（資料本体は直さない）。終わったら4章の自分の欄を書き、3章の自分のタスクを [x] にする。

*   [x] タスク1: ファイルから読んだアンカーの値の読み取り（`CharacterSerializer.readFileCharacterAnchor`）
    *   **監査** : あり（読み取りの決まりの持ち主に口を足す）
    *   **対象ファイル** :
        *   `./js/io/CharacterSerializer.js` :（更新）
        *   `./test/io/CharacterSerializer.characterAnchors.test.js` :（更新）
    *   **作業内容** :
        *   設計3の `readFileCharacterAnchor({ id, name, parentId, values })` を足す（JSDoc：`readFilePart` と同じ形で、`readCharacterAnchor` の決まりで読む・`parentId` はそのまま使い確かめるのは呼ぶ側・直しは知らせない・知らないキーは入れない・引数を書き換えない・`id`・`name` が空でない文字列でなければ `null`）。
        *   中では `readCharacterAnchor` の第2引数に、`parentId` だけを入れた集合（文字列なら `new Set([parentId])`、そうでなければ空の `Set`）を渡す（設計3。`readCharacterAnchor` は `partIds` に無い `parentId` を `null` にするため）。`readCharacterAnchor` 自体は変えない。並べて渡すオブジェクトの局所の変数を作るなら `characterAnchor` などの決まりに合う名前にする。
        *   `CHARACTER_FORMAT_VERSION` の JSDoc の「アンカーの値のキーを足す手順」に `readFileCharacterAnchor` を足す（キーを並べる所。既定の値は持たない）。typedef `CharacterAnchor` の「アンカーを新しく作る所は `createCharacterAnchor` だけ」に「ファイルから読んだ値で作るのは `readFileCharacterAnchor`」を足す。
        *   テスト：読めた値はそのまま・壊れた位置は0・角度は範囲へそろう（540 → 180、-180 → 180 など保存したキャラを読む `readRecord` の結果と同じ）・`values` がオブジェクトでなければ既定の値・`parentId` は `null` も文字列もそのまま・知らないキーを入れない・`id`・`name` が空なら `null`・引数を書き換えない。

*   [x] タスク2: キャラクターファイルへ `anchors` を書く（`CharacterModuleExporter` の組み立て）
    *   **監査** : あり（書き出し形式のデータの形の変更・版の判断）
    *   **対象ファイル** :
        *   `./js/io/CharacterModuleExporter.js` :（更新）
        *   `./test/io/CharacterModuleExporter.test.js` :（更新。データのキーの並びの期待に `anchors` を足す）
        *   `./test/io/CharacterModuleExporter.import.test.js` :（更新）
        *   `./test/io/CharacterModuleExporter.characterAnchors.test.js` :（新規）
    *   **作業内容** :
        *   設計0の (1)・(2) と設計7の `toModuleText` の部分。typedef `CharacterModuleCharacterAnchor`（`{ name: string, world: {x, y, angle}, parentPartIndex: number|null, local: {x, y, angle} }`。形の持ち主はこのファイル）を足し、`toModuleText({ parts, characterAnchors = [] })` と `#toDataCharacterAnchor` を作る。名前の検査のため `core/CharacterAnchorNameRules.js` の `isValidCharacterAnchorName`・`hasCharacterAnchorName` を import し、先頭の責務定義の import の記述を直す。
        *   `HEADER_COMMENT` に `anchors` の説明を足す。`CHARACTER_MODULE_FORMAT_VERSION` の JSDoc に、版を上げずに `anchors` を足した理由と、アンカーの値のキーを足す・変えるときに直す所のうち書き出しの側（`#toDataCharacterAnchor`・`CharacterModuleCharacterAnchor`・`io/CharacterSerializer` の `readFileCharacterAnchor`。設計0 (2)）を書く。読む側（`#fromDataCharacterAnchors`・`CharacterModuleReadCharacterAnchor`）はこの時点で存在しないので書かない（タスク3で足す）。`toModuleText` の JSDoc に `anchors` の形・並び・空の `{}`・書かない名前を書く。
        *   テスト（`CharacterModuleExporter.characterAnchors.test.js`）：データのキーの順が `format`・`formatVersion`・`parts`・`anchors`、`anchors` の値のキーの順と値（丸めない）、キーの並びがアンカーの並びの順、アンカー無し・省いたときは `{}`、名前の決まりに合わない名前（`__proto__`・数字で始まる・空）と2つ目の同じ名前は書かない（`Object.getPrototypeOf` が変わらない）、宣言の行の形が変わらず `extractCharacterDataText` で取り出せる、引数を書き換えない。
        *   テスト（`CharacterModuleExporter.import.test.js` に足す）：書き出したファイルを import すると `character.anchors.<名前>` で値が引けること、同じパーツでアンカーの有無だけが違う2つのファイルの `draw(ctx)` の命令と `bounds` が同じであること。今の一致テスト・既定の export のテストの説明（「format・formatVersion・parts」）を今の形に合わせる。

*   [x] タスク3: キャラクターファイルの `anchors` を読む（`CharacterModuleExporter.readModuleText`）
    *   **監査** : あり（読み取りの決まり・番号の対応）
    *   **対象ファイル** :
        *   `./js/io/CharacterModuleExporter.js` :（更新）
        *   `./test/io/CharacterModuleExporter.characterAnchors.test.js` :（更新）
    *   **作業内容** :
        *   設計1の1段目と設計3の `readModuleText` の部分。typedef `CharacterModuleReadCharacterAnchor`（`{ name: string, parentPartIndex: number|null, local: {x: *, y: *, angle: *}, world: {x: *, y: *, angle: *} }`。値はファイルのまま）を足し、`CharacterModuleReadResult` の `'ok'` に `characterAnchors`・`droppedCharacterAnchorCount` を足す。`#fromDataCharacterAnchors` を作り、`readModuleText` でファイルの番号 → 読み取りの結果の番号の並びを作って渡す。`readModuleText` の JSDoc の読み取りの決まりに `anchors` の項（設計3。JSON の同じキーの注意を含む）を足す。`CHARACTER_MODULE_FORMAT_VERSION` の JSDoc の「ここで直す所」（タスク2で書き出しの側を書いた所）に、読む側の `#fromDataCharacterAnchors`・`CharacterModuleReadCharacterAnchor` を足す（設計0 (2)）。
        *   テスト：書き出したテキストを読み戻すと名前・並び・`parentPartIndex`・`local`・`world` が戻る、パーツとして読めない要素がファイルの `parts` の前・間にあっても `parentPartIndex` が読めたパーツの番号を指す、`parent` が番号でない・負・範囲の外・読めずに捨てた要素を指すときは `null`、名前の決まりに合わない名前（`__proto__`（テキストで直接書いた物）・数字で始まる・65文字）と値がオブジェクトでないアンカーを捨てて数える、JSON のテキストで同じキーが2回あるときは1つ（後ろの値）になり数えない、`anchors` がオブジェクトでない（配列・`null`・数）・無いときはアンカー無しで数えない、この作業より前の形のファイル（`anchors` のキーが無い版1）が `'ok'` で読める、`'unsupportedVersion'`・`'notCharacter'` の結果が今のまま。

*   [x] タスク4: 書き出しの手順でアンカーの値を組み立てる（`CharacterExportRules`・`CharacterExporter`・`main.js`）
    *   **監査** : あり（ファイルをまたぐ変更・注入の追加）
    *   **対象ファイル** :
        *   `./js/edit/CharacterExportRules.js` :（更新）
        *   `./js/edit/CharacterExporter.js` :（更新）
        *   `./js/main.js` :（更新。`CharacterAnchorRules` の import に2つの名前を足し、`CharacterExporter` の注入に2行足すだけ）
        *   `./test/edit/CharacterExportRules.test.js` :（更新）
        *   `./test/edit/CharacterExporter.test.js` :（更新）
    *   **作業内容** :
        *   設計0 (3)・設計7。`assembleModuleCharacterAnchors` を足し（JSDoc：引数の関数の出元と、それがエディタの画面と同じ口であること・`parts` は全パーツで `assembleCharacterModuleParts` の `moduleParts` と同じ順なので番号が `parts` のデータの番号になること・親が無いアンカーは原点の子として書くこと・返す形の持ち主）、先頭の責務定義に「アンカーの書き出す値の組み立て」を足す。
        *   `CharacterExporter` の注入（`findCharacterAnchorParentPart`・`toCharacterAnchorWorldPose`）と `#assembleText`・`listCharacterAnchors` を直し、クラスの JSDoc の手順と依存の制約に足す。`main.js` で注入する。
        *   テスト（`CharacterExportRules.test.js`。`core/CharacterAnchorRules` の実物の関数を渡す）：`world` が `resolveCharacterAnchorPose` と同じ値（親が原点・動かした・回した・縦横で違う倍率・左右反転・隠した・絵が無いパーツ）、`parentPartIndex` が `parts` の並びの番号、親が今のパーツに無い（識別子が無い）アンカーは `null` で `local` が `world` と同じ、並びの順のまま、引数を書き換えない。
        *   テスト（`CharacterExporter.test.js`）：記録のアンカーが、キャラクターだけ・一式・プロジェクトのzipの3つの道で `toCharacterModuleText` の `characterAnchors` に同じく渡ること、アンカーの無い記録では空の並びが渡り、注入の2つの関数が呼ばれないこと。

*   [x] タスク5: 読み込んだアンカーの識別子を振る口（`CharacterAnchorEditor.createCharacterAnchorIdIssuer`）
    *   **監査** : あり（識別子の持ち主に口を足す）
    *   **対象ファイル** :
        *   `./js/edit/CharacterAnchorEditor.js` :（更新）
        *   `./test/edit/CharacterAnchorEditor.test.js` :（更新）
    *   **作業内容** :
        *   設計2の `createCharacterAnchorIdIssuer(parts)` を足す（JSDoc：使い手は `CharacterImporter`・`parts` の識別子とこれまでに出した物と重ならない・形は `#issueCharacterAnchorId` に閉じる・今のアンカーの並びは見ない（呼ぶ側が新しい中身に使う））。`#issueCharacterAnchorId` の JSDoc の使い手と、先頭の責務定義に「ファイルから読んだアンカーの識別子の発行の口」を足す。
        *   テスト：何度呼んでも重ならない、渡したパーツの識別子と重ならない、今の置く・複製の識別子の形と同じ形で始まる（形の文字列を書き写さず、置いたアンカーの識別子の接頭辞と比べる）、別々に作った関数でもそれぞれ動く。

*   [x] タスク6: 読み込みの手順でアンカーを作る（`CharacterImporter`・`main.js`）
    *   **監査** : あり（読み込みの手順の変更・注入の追加）
    *   **対象ファイル** :
        *   `./js/edit/CharacterImporter.js` :（更新）
        *   `./js/main.js` :（更新。`CharacterImporter` の注入に2行足すだけ）
        *   `./test/edit/CharacterImporter.test.js` :（更新。偽の依存に `characterAnchorEditor`・`readFileCharacterAnchor` を足す）
        *   `./test/edit/CharacterImporter.roundtrip.test.js` :（更新。同じ）
        *   `./test/edit/CharacterImporter.marks.test.js` :（更新。同じ）
        *   `./test/edit/CharacterImporter.characterAnchors.test.js` :（新規）
    *   **作業内容** :
        *   設計1の2段目・設計2・設計4。注入に `characterAnchorEditor`（`createCharacterAnchorIdIssuer`）と `readFileCharacterAnchor`（`io/CharacterSerializer.readFileCharacterAnchor`）を足し、`#buildDocument` でパーツの番号 → 新しい識別子の並びを作ってアンカーを読み、中身のキー `anchors` に局所の変数 `characterAnchors` を入れる（`readFileCharacterAnchor` の `parentId` には、見つかった新しいパーツの識別子か `null` を渡す。集合は渡さない。設計3）。結果に `droppedCharacterAnchorCount` を足す。先頭の責務定義・クラスの JSDoc（■ アンカー の項）・typedef `CharacterImportOutcome`・`importCharacter` の `read` の型を直す。`main.js` で注入する。
        *   テスト（`CharacterImporter.characterAnchors.test.js`。実物の `CharacterModuleExporter`・`FileContentReader`・`CharacterExportRules`・`core/CharacterAnchorRules`・`CharacterSerializer`・`CharacterAnchorEditor` の発行の口と、偽の一覧で往復する）：書き出して読み込むと名前・親（同じ番号のパーツ）・相対の値・並びが戻る（隠した・絵が無いパーツの子も）、もう一度書き出すと同じテキストになる、読めないパーツがファイルの `parts` にあって番号がずれても正しい親に付く、親が見つからない（`parent` が範囲の外・番号でない・読めずに捨てた要素を指す）アンカーは `x`・`y`・`angle` を相対の値にした原点の子になり、それも壊れていれば既定の値、壊れた相対の値・範囲の外の角度は保存したキャラを読むときと同じ値に直る、名前の合わないアンカーを捨てて `droppedCharacterAnchorCount` に数える、`anchors` の無いファイル（この作業より前の形）はアンカーの無いキャラになる、上書きでもアンカーはファイルの物になり（無ければ空）上書き前のアンカーが残らない、読み込んだアンカーの識別子がパーツの識別子ともほかのアンカーとも重ならない、読み込んだ中身を `readRecord` に通してもアンカーが減らない。
        *   今の3つのテストの偽の依存を直し、今の結果のまま通ることを確かめる。

*   [x] タスク7: 読めずに捨てたアンカーの知らせ（`CharacterFileOperations`・`CharacterPalette`）
    *   **監査** : あり（ファイルをまたぐ知らせの形の変更）
    *   **対象ファイル** :
        *   `./js/edit/CharacterFileOperations.js` :（更新）
        *   `./js/palette/CharacterPalette.js` :（更新）
        *   `./test/edit/CharacterFileOperations.open.test.js` :（更新）
    *   **作業内容** :
        *   設計5。`openCharacterFile` の知らせの条件と形、typedef `CharacterFileNotice` と写しの `FileNotice`（両方をそろえる）、`characterReadIncomplete` の説明、`buildCharacterReadIncompleteMessage` と JSDoc を直す。
        *   テスト：アンカーだけを捨てたときも `characterReadIncomplete` が立ち `droppedCharacterAnchorCount` が入る、今の知らせの期待（`missingPartNames`・`droppedCount`）に `droppedCharacterAnchorCount: 0` が足された形になる、どれも無ければ立たない、結果に `droppedCharacterAnchorCount` が無い（前の形の）結果でも0として動く。`palette/` の文はテストを置かない（DOM の部品。今の場合の文字列が今と同じになることは監査とテストプレイで確かめる）。

*   [x] タスク8: アンカーの変更で書き出していない変更の印を付ける（`CharacterMarkRules`・`CharacterExportMarks`（コメント））
    *   **監査** : あり（印の決め方の変更）
    *   **対象ファイル** :
        *   `./js/edit/CharacterMarkRules.js` :（更新）
        *   `./js/edit/CharacterExportMarks.js` :（更新。コメントだけ）
        *   `./test/edit/CharacterMarkRules.test.js` :（更新）
        *   `./test/edit/CharacterExportMarks.test.js` :（更新）
    *   **作業内容** :
        *   設計6。`toExportFingerprint` と JSDoc（アンカーの無い中身の指紋を変えない理由）、typedef `MarkedCharacterRecord`、`CharacterExportMarks` のクラスの JSDoc の「名前と中身の `parts`」を直す。
        *   テスト：アンカーの無い中身（`anchors` が空・無い・配列でない）の指紋が今と同じ文字列 `JSON.stringify([name, parts])`、アンカーだけが違うと指紋が違い印が付く、同じアンカーに戻すと同じ指紋で印が外れる、`markExported` の後にアンカーを変えると印が付き、書き出した時点の中身に戻すと外れる（`CharacterExportMarks`）、`keepMarks` がアンカーのある中身でも今の表のとおりに動く。

*   [x] タスク9: JSDoc の記載漏れの確認と作業レポートの完成
    *   **監査** : なし（確認と記録だけ）
    *   **対象ファイル** :
        *   タスク1〜8で作成・変更した `.js`（記載漏れがあれば JSDoc だけを直す）
        *   `./_log/res/261221_2311_RES_Phase20-03_Anchor_Export_Import.md` :（更新）
    *   **作業内容** :
        *   作成・変更した関数・クラス・メソッド・typedef の JSDoc と、新しいテストファイルの先頭の責務定義を確かめる（`node tools/check-rules.js` の `jsdoc`・`header` と目視）。キャラクターのアンカーを指す新しい名前が用語の決まりに合うことを確かめる。
        *   4章の各タスクの欄がそろっているかを確かめ、5章に気づいた点を足す。2章の「開発資料の更新予定」を実装の結果に合わせて直す。

*   [x] タスク10: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` :（更新）
    *   **作業内容** :
        *   2章の「開発資料の更新予定」を、資料冒頭の記載基準に従って反映する（今の形だけを書き、Phase の番号・経緯は書かない。ファイルの責務・決まり・手順はソースに書いてあるので写さない）。反映の後に `node tools/check-rules.js` を通す。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: ファイルから読んだアンカーの値の読み取り（`CharacterSerializer.readFileCharacterAnchor`）
*   **作業内容** :
    *   `js/io/CharacterSerializer.js` に `readFileCharacterAnchor({ id, name, parentId, values })` を足した。`values` を `x`・`y`・`angle` だけ並べて `readCharacterAnchor` へ渡す（`parentId` が文字列ならそれだけを入れた `Set` を第2引数にして残す）。`values` がオブジェクトでなければ空として扱う。
    *   `CHARACTER_FORMAT_VERSION` の JSDoc の手順と typedef `CharacterAnchor` の「新しく作る所」に `readFileCharacterAnchor` を足した。
    *   `test/io/CharacterSerializer.characterAnchors.test.js` にテスト5件を足した。`node --test` は fail 0、`node tools/check-rules.js` は終了コード0。

### タスク2: キャラクターファイルへ `anchors` を書く（`CharacterModuleExporter` の組み立て）
*   **作業内容** :
    *   `js/io/CharacterModuleExporter.js`：`core/CharacterAnchorNameRules` の2関数を import（責務定義を直した）。typedef `CharacterModuleCharacterAnchor`、`toModuleText({ parts, characterAnchors = [] })`、`#toDataCharacterAnchors`（名前の決まりに合わない・重複を書かず `Object.fromEntries` で組む）、`#toDataCharacterAnchor` を足した。`HEADER_COMMENT` に `anchors` の説明を足した。`CHARACTER_MODULE_FORMAT_VERSION` の JSDoc に版を上げない理由と書き出しの側の直す所を書いた（読む側はタスク3）。
    *   テスト：`CharacterModuleExporter.test.js` のキーの並び・`.import.test.js` の説明を直し、import テスト（`character.anchors.<名前>`・有無で `draw`・`bounds` 同じ）を足した。新規 `CharacterModuleExporter.characterAnchors.test.js` を作った。`node --test` fail 0、`check-rules` 終了コード0。
    *   同じ名前の判定は `hasCharacterAnchorName` が `{id, name}` の並びを要るので、書いた名前の並びを `{ id: 名前, name: 名前 }` で持って渡している。

### タスク3: キャラクターファイルの `anchors` を読む（`CharacterModuleExporter.readModuleText`）
*   **作業内容** :
    *   `js/io/CharacterModuleExporter.js`：typedef `CharacterModuleReadCharacterAnchor` を足し、`CharacterModuleReadResult` の `'ok'` に `characterAnchors`・`droppedCharacterAnchorCount` を足した。`readModuleText` で「ファイルの番号 → 読み取りの結果の番号（捨てた要素は `null`）」の並び `readPartIndexes` を作り、`#fromDataCharacterAnchors` へ渡す。`readModuleText` の JSDoc に `anchors` の項（JSON の同じキーの注意を含む）、`CHARACTER_MODULE_FORMAT_VERSION` の JSDoc の直す所に読む側を足した。
    *   テスト：`CharacterModuleExporter.characterAnchors.test.js` に読み取りのテスト8件を足した。`node --test` fail 0、`check-rules` 終了コード0。
    *   `parent` が小数・文字列のときも `null`（整数でないため）。値の中の数が壊れたアンカーは捨てず、値をファイルのまま（`undefined` を含む）渡す。

### タスク4: 書き出しの手順でアンカーの値を組み立てる（`CharacterExportRules`・`CharacterExporter`・`main.js`）
*   **作業内容** :
    *   `js/edit/CharacterExportRules.js`：`assembleModuleCharacterAnchors` と typedef `AssembledModuleCharacterAnchor` を足し、先頭の責務定義に「アンカーの書き出す値の組み立て」を足した（import は増やさず、2つの関数は引数で受ける）。
    *   `js/edit/CharacterExporter.js`：注入 `findCharacterAnchorParentPart`・`toCharacterAnchorWorldPose` を受け、`#assembleText` で `assembleModuleCharacterAnchors` を呼んで `toCharacterModuleText` へ `characterAnchors` を渡す。内部の関数 `listCharacterAnchors` を足し、クラスの JSDoc の手順・依存の制約に書いた。
    *   `js/main.js`：`CharacterAnchorRules` の import に2つの名前を足し、`CharacterExporter` の注入に2行足した。
    *   テスト：`CharacterExportRules.test.js` に5件（実物の `core/CharacterAnchorRules` の関数。`resolveCharacterAnchorPose` との一致・番号・親無しは `null`・順と不変・空）、`CharacterExporter.test.js` に2件（3つの道で同じアンカーが渡る・アンカー無しでは空の並びで注入の関数を呼ばない）。`node --test` fail 0、`check-rules` 終了コード0。
    *   監査指摘の修正：`CharacterExportRules.test.js` 先頭の責務定義に「アンカーの書き出す値の組み立て」を足した。

### タスク5: 読み込んだアンカーの識別子を振る口（`CharacterAnchorEditor.createCharacterAnchorIdIssuer`）
*   **作業内容** :
    *   `js/edit/CharacterAnchorEditor.js`：`createCharacterAnchorIdIssuer(parts)` を足した（出した識別子を控えて `#issueCharacterAnchorId(parts, 出した物)` を呼ぶ。今のアンカーの並びは見ない）。`#issueCharacterAnchorId` の JSDoc に使い手を、先頭の責務定義に識別子の発行の口を足した。
    *   `test/edit/CharacterAnchorEditor.test.js`：3件（200回呼んで重ならない・パーツの識別子と重ならない／置いたアンカーの識別子の接頭辞と同じ形／別々の関数でも動く）。`node --test` fail 0、`check-rules` 終了コード0。

### タスク6: 読み込みの手順でアンカーを作る（`CharacterImporter`・`main.js`）
*   **作業内容** :
    *   `js/edit/CharacterImporter.js`：注入 `characterAnchorEditor`・`readFileCharacterAnchor` を受け、`#buildDocument` で「読み取りの結果の番号 → 新しいパーツの識別子（捨てた物は `null`）」の並び `newPartIds` を作り、新設の `#buildCharacterAnchors` でアンカーを読んで中身の `anchors` に入れる（親が見つかれば `local`、見つからなければ `world` を相対の値にして、`parentId` は識別子か `null`。識別子は `createCharacterAnchorIdIssuer(parts)`）。結果 `'imported'` に `droppedCharacterAnchorCount`（数でなければ0）を足した。先頭の責務定義・クラスの JSDoc（■ アンカー）・typedef・`importCharacter` の `read` の型を直した。
    *   `js/main.js`：`CharacterImporter` の注入に `characterAnchorEditor`・`readFileCharacterAnchor` の2行を足した。
    *   テスト：`CharacterImporter.test.js`・`.roundtrip.test.js`・`.marks.test.js` の偽の依存を直し（`.test.js` の結果の期待に `droppedCharacterAnchorCount: 0`）、新規 `CharacterImporter.characterAnchors.test.js` に9件（往復・再書き出し・番号のずれ・親が見つからない・壊れた値・名前の合わないアンカー・`anchors` 無し・上書き・識別子と `readRecord`）。`node --test` fail 0、`check-rules` 終了コード0。
    *   `readFileCharacterAnchor` が `null` を返したアンカー（`id`・`name` が空でない文字列でない場合。名前は読み取りで検査済みなので通常起きない）は、数えずに読まない。

### タスク7: 読めずに捨てたアンカーの知らせ（`CharacterFileOperations`・`CharacterPalette`）
*   **作業内容** :
    *   `CharacterFileOperations.openCharacterFile`：`outcome.droppedCharacterAnchorCount`（数でなければ0）を読み、3つのどれかがあれば `characterReadIncomplete` を立て、知らせに `droppedCharacterAnchorCount` を足した。typedef `CharacterFileNotice`・写しの `FileNotice`・`characterReadIncomplete` の説明を直した。
    *   `CharacterPalette.buildCharacterReadIncompleteMessage`：「読めないアンカー（n個）を読み込みませんでした。」を足した。各文から「。」を外して「。」でつなぎ、捨てた文（パーツ・アンカー）が1つでもあれば最後に「。」を付ける形にした（見つからないパーツだけのときは今と同じく「。」無し）。
    *   テスト：`CharacterFileOperations.open.test.js` の期待に `droppedCharacterAnchorCount: 0` を足し、アンカーだけ捨てた・どれも無い・前の形の結果の3観点を足した。`node --test` fail 0、`check-rules` 終了コード0。

### タスク8: アンカーの変更で書き出していない変更の印を付ける（`CharacterMarkRules`・`CharacterExportMarks`（コメント））
*   **作業内容** :
    *   `js/edit/CharacterMarkRules.js`：`toExportFingerprint` を、`document.anchors`（配列でなければ空）が空なら今と同じ `JSON.stringify([name, parts])`、空でなければ `JSON.stringify([name, parts, characterAnchors])` にした。JSDoc（空のとき文字列を変えない理由）と typedef `MarkedCharacterRecord` を直した。
    *   `js/edit/CharacterExportMarks.js`：クラスの JSDoc の「名前と中身の `parts`・`anchors`」に直した（コメントだけ）。
    *   テスト：`CharacterMarkRules.test.js` に2件（アンカー無し・空・配列でないで今と同じ文字列／アンカーだけ違うと指紋が違い印が付き、戻すと外れる）、`CharacterExportMarks.test.js` に2件（書き出し後にアンカーを変えると印が付き戻すと外れる／`keepMarks` がアンカーのある中身でも印の有無を保つ）。`node --test` fail 0（8173件）、`check-rules` 終了コード0。

### タスク9: JSDoc の記載漏れの確認と作業レポートの完成
*   **作業内容** :
    *   `node tools/check-rules.js`（`jsdoc`・`header` を含む）が違反0件で合格。新規テスト3ファイルの先頭の責務定義、タスク1〜8の変更ソースの新しい名前（`characterAnchors`・`characterAnchor`、例外は `anchors` のキーのみ）を目視で確認した。この時点では記載漏れは無いとしたが、通しの監査で局所の変数 `readAnchor`・`issuedAnchors` の名前の決まり違反が見つかった（下の「通しの監査の指摘の修正」で直した）。
    *   4章の各タスクの欄はそろっている。2章「開発資料の更新予定」は実装の結果と一致しており追記不要。

### タスク10: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` 2章「責務の持ち主」の3行を更新予定どおりに直した（`CharacterSerializer` の行に `readFileCharacterAnchor`、`CharacterAnchorRules` の行の括弧に「書き出し」、アンカーの並びを書く所の行に `createCharacterAnchorIdIssuer`）。1章・3章は変えない。`node tools/check-rules.js` 合格。

### 通しの監査の指摘の修正
*   **作業内容** :
    *   `js/edit/CharacterImporter.js` の局所の変数 `readAnchor` を `fileCharacterAnchor` に改名した。
    *   `js/edit/CharacterAnchorEditor.js` の局所の変数 `issuedAnchors` を `issuedCharacterAnchors` に改名した。
    *   `js/edit/CharacterMarkRules.js` の指紋の JSDoc の「この作業の前に書き出した」を、何と同じかを書く言い方（アンカーの無いキャラクターは、アンカーを指紋に入れる前と同じ文字列になる）に直した。
    *   タスク1の欄末尾の「（未記入）」の行を消し、タスク9の欄の記述を上に合わせて直した。
    *   `node --test` と `node tools/check-rules.js` が合格。

## 5. 懸念事項・要確認ポイント
*   **【要確認】「同じ名前のアンカーを捨てて数を知らせる」はファイルからは起きない**：`anchors` は名前をキーにしたオブジェクトなので、JSON のテキストに同じキーが2回あっても `JSON.parse` が後ろの値の1つにまとめ、読み取りには同じ名前の2つ目が届かない（数えられない）。本計画では、同じ名前の判定（`hasCharacterAnchorName`）は読み取りに残し、テストは「同じキーが2回あるテキストは1つ（後ろの値）になり数えない」を確かめる形にした（REQ 要件5の「同じ名前のアンカーを捨てて数を知らせること」は、この形に読み替えている）。数える必要があるなら、JSON を自前で読む・形を並びにする等の別の判断が要る。
*   **ドロップ・プロジェクトのzipの読み込みの報告に、捨てたアンカーの数は出ない**：一式のフォルダのドロップ・プロジェクトのzipの読み込みは `CanvasDropImporter` が結果の `droppedCount` を報告の一覧（`CanvasDropRules` の `DropReport.droppedParts`・`palette/DropReportDialog`）へ当てる。これらは REQ の【関係する範囲】に無いので変えず、ドロップでは捨てたアンカーの数を知らせない（アンカー自体は同じ読み込みを通って戻る）。要るなら別の作業で報告の区分を足す。
*   **書き出しで書かない名前**：組み立ては、名前の決まりに合わない・同じ名前のアンカーを、知らせずに書かない（設計0 (1)）。エディタが作る名前（置いたばかり・名前の変更・複製）はどれも決まりに合い重ならないので、壊れた記録のときだけ起きる。書き出しの知らせは足さない。
*   **値がオブジェクトでないアンカーの扱い**：REQ は「名前が合わない・同じ名前」を捨てる条件に挙げ、値が壊れたときは既定の値にするとしている。キーの値そのものがオブジェクトでない（`null`・数・文字列・配列）アンカーは、パーツの「読めない要素」と同じく捨てて数える判断にした（設計3）。値がオブジェクトで中の数が壊れているときは捨てず、既定の値で読む。
*   **版を上げない判断の帰結**：新しいファイルを古いエディタで開くとアンカーだけが落ちる（知らせは出ない）。基準の「版を上げない足し方」に当たるための帰結で、記録の中身に `anchors` を足したときと同じ考え方。
*   **エンジンとの約束**：エンジンの資料は利用側が読んでよいキーを `draw(ctx)` と `bounds` に限っている（REQ の【今回やらないこと】のとおり、連絡票は別の作業）。
*   **REQ の【関係する範囲】の外で読んだ所と理由**：`js/edit/CanvasDropImporter.js` の 540〜577 行（読み込みの結果の `droppedCount` がドロップの報告へどう渡るかを確かめるため。上の懸念の根拠）、`js/edit/CharacterLibrary.js` の `createCharacterFromFile`・`overwriteCharacterFromFile`・`readRecord` の呼び出しの周りを検索で（上書きで中身が丸ごと入れ替わり、変えなくてよいことを確かめるため）、`tools/check-rules.js` の先頭（検査の内容の確認）、`js/edit/CharacterPartEditor.js` の `createPartIdIssuer`・`#issuePartId`・`#createIdIssuer`（識別子の発行の口の形を合わせるため。【関係する範囲】の識別子の発行の範囲）。
*   **今のテストの期待を直す所**：データのキーの並び（`test/io/CharacterModuleExporter.test.js`）、既定の export のテストの説明（`test/io/CharacterModuleExporter.import.test.js`）、知らせの形（`test/edit/CharacterFileOperations.open.test.js`）、読み込みの偽の依存（`test/edit/CharacterImporter*.test.js` の3つ）。どれも形を足したことに合わせるだけで、今の振る舞いの期待は変えない。
