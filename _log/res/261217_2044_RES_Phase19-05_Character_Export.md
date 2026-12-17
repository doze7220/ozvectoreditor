# RES: 作業計画・作業レポート (Phase 19-05) : キャラクターの書き出し
* 参照元REQ: `./_log/req/261217_1154_REQ_Phase19-05_Character_Export.md`

## 1. 作業目的
キャラクターエディタで組んだキャラクターを、ゲームが `import` して `draw(ctx)` を1回呼ぶだけで表示できる JS のファイル（キャラクターファイル。例 `+hero.js`）として書き出す。書き出しは「キャラクターだけ」（行の📤・メニュー「出力（JS）」）・「一式」（メニュー「出力（キャラクター一式・zip）」）・「プロジェクトのzip」（両方のモード。キャラクターファイルを一番上に足す）の3つ。キャラクターファイルは、パーツのスプライトの JS を同じフォルダから `import` して奥から手前へ描き、外枠 `bounds` は読み込んだときにパーツの `bounds` から求める。次の作業でエディタで開き直せるだけの値（並び・名前・元のキャンバスの名前・表示・位置・角度・倍率・反転）をテキストから取り出せる JSON で持つ。あわせて、キャンバスの JS の名前から先頭の `+`・`#` を除く決まり、キャラクターの書き出していない変更の印、消去の確認への表示、コメントの `_hero.js` の直しを行う。

## 2. アーキテクチャ設計

### 設計0：キャラクターファイルの形（REQ 作業手順2の「最初に書くこと」）

#### (1) 書き出す JS の全文の例
パーツ3つ：「右腕」（キャンバス `arm`）、「左腕」（同じキャンバス `arm` の2回目・横に反転）、隠したパーツ（キャンバス `shield`。名前は未設定）。`import` は `arm.js` の1回だけ（隠したパーツは `import` しない）。改行・字下げ・コメントの文はこのとおりに組み立てる（JSDoc の文は実装で同じ意味のまま整えてよい）。

```js
/**
 * OZ Vector Editor が出力したキャラクター（ESモジュール）。
 * 同じフォルダに、下の import の行のパーツのJS（本アプリが出力したスプライトのJS）が要る（無いと import が失敗する）。
 * 既定のexportは、キャラクターのデータ（format・formatVersion・parts）と、読み込んだときに求める外枠 bounds と、
 * それを描く draw(ctx) を持つ1つのオブジェクト。座標の単位はpx、基準点は原点(0, 0)、y軸は下向き。
 * parts はパーツの並び（後ろほど手前）。rotation は度（画面で時計回りが正）、scaleX・scaleY は比（1が100%）。
 */
import sprite0 from "./arm.js";

const characterData = {"format":"oz-vector-editor-character-module","formatVersion":1,"parts":[{"name":"右腕","canvasName":"arm","visible":true,"x":12,"y":-30,"rotation":30,"scaleX":1,"scaleY":1,"flipX":false,"flipY":false,"sprite":0,"spriteBounds":{"minX":-4,"minY":-2,"maxX":4,"maxY":26}},{"name":"左腕","canvasName":"arm","visible":true,"x":-12,"y":-30,"rotation":-30,"scaleX":1,"scaleY":1,"flipX":true,"flipY":false,"sprite":0,"spriteBounds":{"minX":-4,"minY":-2,"maxX":4,"maxY":26}},{"name":null,"canvasName":"shield","visible":false,"x":-20,"y":-10,"rotation":0,"scaleX":0.8,"scaleY":0.8,"flipX":false,"flipY":false,"sprite":null,"spriteBounds":null}]};

/** パーツを描くスプライト（parts の sprite が指す番号の順。import の順と同じ）。 */
const SPRITES = [sprite0];

/**
 * 外枠の値が読めるとき（4つの有限の数で min <= max）だけ、新しいオブジェクトで返す。読めなければ null。
 * @param {*} value - 外枠の値
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null}
 */
function readBounds(value) {
    if (value === null || typeof value !== 'object') {
        return null;
    }
    const { minX, minY, maxX, maxY } = value;
    if (!Number.isFinite(minX) || !Number.isFinite(minY) || !Number.isFinite(maxX) || !Number.isFinite(maxY)) {
        return null;
    }
    if (minX > maxX || minY > maxY) {
        return null;
    }
    return { minX, minY, maxX, maxY };
}

/**
 * パーツを描くスプライトを返す。表示しない・sprite が整数でない・draw を持たないパーツは null。
 * @param {Object} part - parts の要素
 * @returns {Object|null}
 */
function resolveSprite(part) {
    if (part.visible !== true || !Number.isInteger(part.sprite)) {
        return null;
    }
    const sprite = SPRITES[part.sprite];
    return sprite && typeof sprite.draw === 'function' ? sprite : null;
}

/**
 * 描くパーツの外枠の和を求める（読み込んだときに1回）。パーツごとに、スプライトの bounds（読めなければ書き出したときの spriteBounds）の
 * 4つの角を、draw と同じ変換（位置・角度・反転と倍率）で写して足す。スプライトの bounds が null（図形0個）のパーツは足さない。
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null} 足す外枠が1つも無ければ null
 */
function computeBounds() {
    let result = null;
    for (const part of characterData.parts) {
        const sprite = resolveSprite(part);
        if (sprite === null || sprite.bounds === null) {
            continue;
        }
        let local = readBounds(sprite.bounds);
        if (local === null) {
            local = readBounds(part.spriteBounds);
        }
        if (local === null) {
            continue;
        }
        const angle = part.rotation * Math.PI / 180;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const gx = part.scaleX * (part.flipX ? -1 : 1);
        const gy = part.scaleY * (part.flipY ? -1 : 1);
        for (const [qx, qy] of [[local.minX, local.minY], [local.maxX, local.minY], [local.maxX, local.maxY], [local.minX, local.maxY]]) {
            const x = part.x + cos * gx * qx - sin * gy * qy;
            const y = part.y + sin * gx * qx + cos * gy * qy;
            if (result === null) {
                result = { minX: x, minY: y, maxX: x, maxY: y };
            } else {
                result = { minX: Math.min(result.minX, x), minY: Math.min(result.minY, y), maxX: Math.max(result.maxX, x), maxY: Math.max(result.maxY, y) };
            }
        }
    }
    return result;
}

/**
 * キャラクターを ctx へ描く。ctx の現在の変換の上に、原点(0, 0)を基準に、奥（parts の前）から手前へ描く。
 * パーツごとに save → translate(x, y) → rotate(rotation·π/180) → scale(反転で符号を変えた倍率) → スプライトの draw → restore。
 * 呼び出し前後で ctx の状態は変わらない（パーツの draw が例外を投げたときも restore してから投げ直す）。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 */
function draw(ctx) {
    for (const part of characterData.parts) {
        const sprite = resolveSprite(part);
        if (sprite === null) {
            continue;
        }
        ctx.save();
        try {
            ctx.translate(part.x, part.y);
            ctx.rotate(part.rotation * Math.PI / 180);
            ctx.scale(part.scaleX * (part.flipX ? -1 : 1), part.scaleY * (part.flipY ? -1 : 1));
            sprite.draw(ctx);
        } finally {
            ctx.restore();
        }
    }
}

export default { ...characterData, bounds: computeBounds(), draw };
```

*   描くパーツが0個なら `import` の行は無く、`const SPRITES = [];`、`bounds` は `null`（何も描かないファイル）。
*   `import` の名前（`sprite0`…）・`SPRITES`・関数名は固定の文字。利用者の入れた名前は、データの JSON の文字列（`JSON.stringify`）と `import` の文字列（`JSON.stringify` で囲む `"./<ファイル名>"`）にだけ入る。先頭のコメントに名前を入れない。
*   `import` の文字列のファイル名は `DocumentFileIO.toSpriteModuleFileName(今のキャンバスの名前)` の結果に、`%` → `%25`、`#` → `%23` の順で置き換えたもの（空白・日本語・`+`・`'` はそのまま。`\ / : * ? " < > |`・制御文字はファイル名の段階で `_` になっている）。
*   `export default { ...characterData, bounds: computeBounds(), draw }`：`draw` は `this` を使わず `characterData.parts` と `SPRITES` を読む（`const { draw } = character` でも動く）。
*   生成する描く・外枠のテキストの中で、`import`（先頭の行を除く）・テンプレート文字列・実行環境の外部の名前（`window`・`document` 等）・`??`・`?.` を使わない（ECMAScript の組み込み `Math`・`Number` は使ってよい）。

#### (2) データのキーと意味
データは `const characterData = ` で始まる1行の JSON（`JSON.stringify`。キーはこの順）。テキストのデータに `bounds` は無い（`bounds` は既定の export にだけあり、読み込んだときに求める）。

| キー | 場所 | 意味・単位 | 書く値 |
| --- | --- | --- | --- |
| `format` | 最上位 | 形式の識別子 `'oz-vector-editor-character-module'`（スプライトの `'oz-vector-editor-sprite'`・キャラクターの記録の中身の `'oz-vector-editor-character'` と別の値） | 定数 |
| `formatVersion` | 最上位 | 版（整数。現行は1） | 定数 |
| `parts` | 最上位 | パーツの並び（後ろほど手前。奥から描く） | 中身の `parts` の順（隠した・絵が無いパーツも残す） |
| `name` | `parts[]` | パーツの名前（`null` は元のキャンバスの名前で出す） | `part.name` |
| `canvasName` | `parts[]` | 元のキャンバスの名前 | 元のキャンバスが一覧にあれば一覧の今の名前、無ければ `part.canvasName`（控え） |
| `visible` | `parts[]` | 表示するか | `part.visible` |
| `x`・`y` | `parts[]` | 元のキャンバスの原点(0, 0)を置く位置（px） | `part.x`・`part.y` |
| `rotation` | `parts[]` | 角度（度。画面で時計回りが正。-180より大きく180以下） | `part.rotation`（欄の向きに直さない） |
| `scaleX`・`scaleY` | `parts[]` | 倍率（比。`1` が100%。0.01〜100） | `part.scaleX`・`part.scaleY`（％に直さない） |
| `flipX`・`flipY` | `parts[]` | 横・縦の反転 | `part.flipX`・`part.flipY` |
| `sprite` | `parts[]` | `SPRITES` の何番目で描くか（0から）。描かないパーツ（隠した・元のキャンバスが無い・読み込めない）は `null` | 書き出しが決める |
| `spriteBounds` | `parts[]` | 書き出したときのパーツのスプライトの外枠（元のキャンバスの座標。線の太さ・とがった角を含む。`SpriteSerializer.serialize` の `bounds` と同じ値）。パーツの JS の `bounds` が読めないときだけ使う。描かないパーツ・図形0個は `null` | 書き出しが読んだスプライトの `bounds` |

*   パーツの識別子 `id`・元のキャンバスの識別子 `canvasId` は書かない（ブラウザの中だけの値。開くときは並びの位置と `canvasName` で扱う）。
*   描く変換の値（位置・角度・倍率・反転）は `parts` の1か所にだけあり、`draw`・`computeBounds` がそれを読む（二重に持たない）。

#### (3) 識別子・版・版を上げる基準・知らないキー（`CHARACTER_MODULE_FORMAT_VERSION` の JSDoc に書く）
*   読む側（ゲーム・次の作業のエディタの「開く」）は、最上位・`parts[]` の知らないキーを無視する。エディタの開く側は版1〜現行版を受け、新しい版は読めない物として扱う（`CharacterSerializer.readRecord` と同じ考え方）。
*   版を上げない：知らないキーとして無視されても、今の値だけで同じ配置に描け、同じ配置に開き直せる足し方（例：当たり判定の形・動きの値のように、描く・置く変換に効かない値。`draw` の中で使う値でも、無いときに今と同じに描ける既定の値があるもの）。
*   版を上げる：既存のキーの意味・単位が変わる、または古い読み手が無視すると配置・描き方を誤る足し方（例：親子で位置が親の座標になる、アンカーで原点の意味が変わる、縁取りを描く値が必須になる）、既定の export の形・`draw` の約束が変わるとき。
*   版を上げる手順：定数を+1 → 開く側の読み取りに旧版の直しを足す → テストで確かめる。

#### (4) 持ち主のファイル
*   形式（識別子・版・データのキー・JS の形・`import` の文字列の書き方）：`js/io/CharacterModuleExporter.js`（新規）だけ。テキストからデータを取り出す口は、この作業では作らない（次の作業の「開く」で、このファイルに足す。今の作業のテストは、テストの中で `const characterData = ` の行を取り出して `JSON.parse` する）。
*   ファイル名の頭の印 `+`：`js/io/DocumentFileIO.js` の `CHARACTER_MODULE_FILE_PREFIX`（唯一の定義。理由をその JSDoc に書く）だけ。先頭から除く文字の正規表現は、この定数を文字の集合へ入れて組み立て、`+` をもう一度書かない。

#### (5) 開き直すのに要る値の確かめ（次の作業のため）
| 戻す物 | ファイルのどこにあるか | 備考 |
| --- | --- | --- |
| キャラクターの名前 | ファイル名（頭の `+` と `.js` を除く） | `toFileBaseName` で直した後の名前（使えない文字の `_`・先頭の `_`・`#`・`+`・空白は戻らない）。キャンバスの JS の名前と同じ扱い |
| パーツの並び（重なり順） | `parts` の順 | |
| 元のキャンバス | `parts[].canvasName` | 一式では同じフォルダの `toSpriteModuleFileName(canvasName)` の JS（隠したパーツの分も入っている）。書き出しで使うキャンバスのファイル名が重なるときは書き出さないので、名前からファイルが1つに決まる |
| パーツの名前 | `parts[].name` | `null` のまま（元のキャンバスの名前で出す） |
| 表示するか | `parts[].visible` | |
| 位置 | `parts[].x`・`y` | |
| 角度 | `parts[].rotation` | 度・時計回りが正のまま |
| 倍率 | `parts[].scaleX`・`scaleY` | 比のまま |
| 反転 | `parts[].flipX`・`flipY` | |
| パーツ・キャンバスの識別子 | 入れない | 開くときに新しく付ける／名前で探す |
| 絵 | 入れない | パーツの JS の `draw` を呼ぶだけ。キャンバスの JS は `source` を持つので開ける |

### 設計1：書き出しの手順の表（REQ 作業手順2の「次に書くこと」）
| | キャラクターだけ | 一式 | プロジェクトのzip |
| --- | --- | --- | --- |
| 押す所 | キャラクターの一覧の行の📤（開いていないキャラクターも開かずに）・メニュー「出力（JS）」（開いているキャラクター） | メニュー「出力（キャラクター一式・zip）」（開いているキャラクター） | メニュー「開いているプロジェクトをzipで保存する」（両方のモード） |
| 押した時点で取る物（最初の `await` の前） | 対象の記録（`listDocuments()` の識別子・名前・中身。中身は書き換えられない物なので参照を持てば写しになる）・キャンバスの一覧の名前（`canvasLibrary.getState().canvases`）・開いているキャンバスの `model.getItems()`（使うなら、その場で `buildSpriteModule` してスプライトにする） | 同左＋書き出した時点（`canvasLibrary.captureExportPoint()`）・押した日時 | 今のまま（開いているキャンバス・書き出した時点・日時）＋プロジェクトのキャラクターの記録（`listProjectDocuments`）・使うなら開いているキャンバスのスプライト |
| 読む物 | 表示するパーツの、一覧にある元のキャンバスの記録（`readCanvasDocument`。1つにつき1回。開いているキャンバスは読まない） | 表示するパーツと隠したパーツの元のキャンバス | 今のまま（プロジェクトのキャンバス全部）＋入れるキャラクターの表示するパーツの元のキャンバス（キャラクター側で、1つにつき1回） |
| 作る物 | `+hero.js` を1つ、zip にせずダウンロード | `YYMMDD_HHMM_hero.zip`。中に `YYMMDD_HHMM_hero/` が1つ、その直下に `+hero.js` と、使うキャンバス（隠したパーツの分も。読めた物）の JS（「出力（JS）」と同じ中身・同じファイル名）。使わないキャンバスは入れない | 今の中身＋zip の一番上に、プロジェクトの各キャラクターの `+名前.js`（同じパスは ` (2)` の番号。並びは名前順）。フォルダの zip には入れない |
| 書き出さないとき | 使うキャンバス（表示するパーツの物）にファイル名が同じになる物が2つ以上 → 何も作らない | 使うキャンバス（表示する・隠したパーツの物）に同じ名前 → 何も作らない | 同じ名前のあるキャラクターだけ入れない（ほかは入れる） |
| 知らせ | 書き出せない「同じ名前のキャンバスがあるため書き出せません：〈キャンバス名、…〉」／絵が無い「絵が無いため、描かれないパーツがあります：〈パーツ名、…〉」／失敗「キャラクターの書き出しに失敗しました。」 | 同左＋「読めなかったため、次のキャンバスはzipに全部を入れられませんでした：〈キャンバス名、…〉」 | 今の知らせ＋「同じ名前のキャンバスがあるため書き出せません：〈キャラクター名〉（〈キャンバス名、…〉）、…」・「絵が無いため、描かれないパーツがあります：〈キャラクター名〉（〈パーツ名、…〉）、…」 |
| 知らせの出る所 | キャラクターのパネルの `#character-file-notice`（新規） | 同左 | ベクター：`#canvas-file-notice`／キャラクター：`#character-file-notice`（キャンバスの側の知らせを写す） |
| 印（キャラクター） | 書き出したキャラクターの印が外れる（押した時点の名前と中身を控える） | 同左 | 入れたキャラクター全部の印が外れる（入れなかったキャラクターは変えない） |
| 印（キャンバス） | 変えない（書き出していない変更のあるキャンバスがあっても確認・知らせを出さない） | 全部を入れたキャンバス（開いているキャンバスと、`classifyStoredCanvas` が `'empty'`・`'all'` の物）の印が外れる（今のzipと同じ `canvasLibrary.markExported`） | 今のまま |
| 処理中 | `canvasFileOperations` の処理中（`busy`）を使う（`runExclusiveTask`）。止まる物と止め方：メニューのファイルの項目（ベクター：今の `canvasFileOperations.getState()` の `busy`／キャラクター：合成した状態 `characterFileOperations.getState()` の `busy`。設計10）・ベクターエディタの一覧の操作（今の `busy`）・キャラクターの一覧の＋・📤・🗑・名前の欄（合成した状態を `isManageLocked` へ渡す）・キャラクターを開く（一覧の名前のボタンの `onOpen` を `characterFileOperations.openCharacter` へ通し、合成した状態の `busy` が真なら断る。設計9）・キャラクターの側のプロジェクトの切り替え（▾の項目の `disabled` は合成した `canSwitchProject`。押したときは、パレットの `onSwitchProject` を `characterFileOperations.switchProject` へ通し、合成した状態の `busy` が真なら断る。設計9）・モードの切り替え（今の `canSwitchEditorMode` の `canvasState` が `canvasFileOperations.getState()`）・消去（今の `SavedDataEraser` の `getState` が `canvasFileOperations.getState()`）。パーツ・図形の編集は止めない | 同左 | 今のまま（`exportContainerZip` の処理中） |
| 失敗 | 例外・reject は `console.warn` と失敗の知らせ。印は変えない。アプリを止めない | 同左 | 今のまま（`zipExportFailed`） |

*   名前の比べ方（同じファイル名になるか）は `toCanvasNameKey`（`DocumentFileIO`）を注入で使う。絵が無いパーツの名前は `part.name`、`null` なら `canvasName`（設計0(2)の値）。並べる名前は5個まで、超えた分は「、ほかn個」（今の `joinZipNoticeNames` と同じ）。
*   書き出しはキャラクター・キャンバスの中身・画面・履歴を変えない（変えるのは印と、その保存先の控えだけ）。

### 設計2：ファイル名の決まり（`js/io/DocumentFileIO.js` 更新）
*   `CHARACTER_MODULE_FILE_PREFIX = '+'`（新規の定数。JSDoc に理由：GitHub Pages の標準の公開では頭が `_`・`#` のファイルが公開されず、`import` が失敗してゲーム全体が止まるため、公開の設定に頼らない印にする。キャンバスの JS の名前は先頭のこの印を除くのでぶつからない）。
*   先頭から除く文字の正規表現を `^[_#<印>\s]+`（`u`）にする（今の `LEADING_UNDERSCORES_AND_SPACES` を直す。印は定数から入れる）。`toFileBaseName` の手順は今のまま（置換 → trim → 末尾のピリオド・空白 → 先頭の `_`・`#`・`+`・空白 → 空なら `無題`）。`toCanvasNameKey`・`toSpriteModuleFileName`・`toPngFileName`・`toFolderName`・`toZipFileName` が同じ決まりになる。エディタの中の名前は変えない。
*   `toCharacterModuleFileName(characterName)`（新規）＝ `CHARACTER_MODULE_FILE_PREFIX + toFileBaseName(characterName) + '.js'`。`downloadCharacterModule(text, characterName)`（新規）＝ そのファイル名・`text/javascript` で `#downloadBlob`。
*   `toZipFolderName(containerName, date)`（新規）＝ `YYMMDD_HHMM_<名前>`（拡張子なし）。`toZipFileName` はこれに `.zip` を付ける形にする（日付と名前の決まりは1か所）。
*   JSDoc：`toSpriteModuleFileName` の規則3を「先頭の `_`・`#`・`+` と空白をすべて除く（`+` はキャラクターファイルの頭の印、`#` は頭に付いたファイルが GitHub Pages で公開されないため。`_` も同じ理由で除く）」に直す（組み立て用の JS の頭を `_` とする記述を消す）。`toCanvasNameKey` の例に「`+hero`・`#hero` と `hero`」を足す。クラスの JSDoc にキャラクターファイルの名前・ダウンロード・zip のフォルダ名の持ち主であることを足す。先頭の責務定義にキャラクターファイルのダウンロードと名前を足す（3行以内のまま）。
*   使い道・使い手を並べた JSDoc も、キャラクターファイルの名前・ダウンロードが加わるのに合わせて直す（古くならないように）：
    *   `toFileBaseName` の「スプライトのJS・PNGのファイル名と`toCanvasNameKey`の共通の規則」と、`#toBaseName` の「スプライトのJS・PNGのファイル名の共通の手順」に、キャラクターファイルの名前・zip のフォルダ名など、実際にそれを使う関数を足す（直した後の呼び出し元に合わせる）。
    *   `toCanvasNameKey` の使い手（今は `CanvasLibrary`・`CharacterLibrary`）に、`CharacterExporter`（注入。`CharacterExportRules` の関数へ `toNameKey` として渡す）を足す。
    *   `#downloadBlob` の「スプライトのJS・PNG・zipのダウンロードの手順」に、キャラクターファイルを足す。
*   ほかに「先頭の `_`・空白を除く」と書いた所も、`#`・`+` を含む形に直す（同じ決まりを言う所が古くならないように）：
    *   先頭から除く文字の正規表現の JSDoc（今の「先頭の`_`と空白の正規表現（スプライトのJSのファイル名で除く）」。正規表現の定数の名前を直すなら、その参照もこのファイルの中で直す）。
    *   `toFolderName` の JSDoc の「…先頭の`_`と空白を除く・空なら`無題`」を「…先頭の`_`・`#`・`+`と空白を除く・空なら`無題`」に。
    *   `toSpriteModuleFileName` の往復の説明「先頭の`_`・空白・使えない文字・末尾のピリオドを含まない名前は往復で変わらない」を「先頭の`_`・`#`・`+`・空白…」に直し、その後ろの「名前の頭の`_`は規則3で除かれ、開いても戻らない」も頭の `_`・`#`・`+` が外れる形に直す。
*   `CodeExporter.toModuleText` の JSDoc の例の `// _hero.js` を `// +hero.js` に直す（例はこの1行だけ。`DRAW_SOURCE`・形・版は変えない）。

### 設計3：キャラクターファイルの組み立て（`js/io/CharacterModuleExporter.js` 新規）
*   先頭の責務定義：「キャラクターファイル（ESモジュール）の形式（識別子・版・データのキー・JS の形・import の文字列）の定義と、テキストの組み立てを担う。DOM に依存せず、何も import しない。」の趣旨（テキストからの取り出しは書かない。次の作業で口を足すときに直す）。
*   定数：`CHARACTER_MODULE_FORMAT`・`CHARACTER_MODULE_FORMAT_VERSION`（設計0(3)の JSDoc）・宣言の開始 `const characterData = `・終わり `;`・先頭のコメント（設計0(1)。注意：`const characterData = ` で始まる行を置かない）・描く/外枠のテキスト（設計0(1)の `SPRITES` の行の後ろから `export default` の行まで）。
*   typedef `CharacterModulePart`：`{ part: {name, visible, x, y, rotation, scaleX, scaleY, flipX, flipY}, canvasName: string, spriteFileName: string|null, spriteBounds: SpriteBounds|null }`（`spriteFileName` が `null` のパーツは描かない・import しない。形の持ち主はこのファイル。`part` の形の持ち主は `io/CharacterSerializer` の `CharacterPart`）。
*   `static toModuleText({ parts })`：`spriteFileName` の重ならない物を最初に出た順に並べて `import spriteN from "./<符号化したファイル名>";`、パーツごとに `#toDataPart`（設計0(2)のキーをこの順で書く。キーを足すときはここ）で `sprite`（番号）・`spriteBounds` を当てる、宣言の行、`SPRITES` の行、描く/外枠のテキスト、末尾は改行。引数は書き換えない。
*   テキストからデータを取り出す口（`extractCharacterDataText` のような関数）は作らない（今の呼び出し元がテストだけになり、「テストのためにソースを変えない」とぶつかるため）。宣言の行は、行頭が `const characterData = ` で、その後ろが1行の JSON と `;` で終わる形を保ち、取り出せることはテストの中で確かめる（設計13）。
*   `CHARACTER_MODULE_FORMAT_VERSION` の JSDoc に、パーツの値のキーを足すとき・変換の値を足すときにここで直す所（`#toDataPart`・描く/外枠のテキストの変換）を書く。

### 設計4：書き足す所の一覧に加える（JSDoc のみ）
*   `js/core/CharacterPartRules.js` の `computePartTransform` の「変換の種類（値）を足すときの書き足す所」に、`io/CharacterModuleExporter` の `#toDataPart`（データのキー）と描く/外枠のテキスト（`draw` の `translate`→`rotate`→`scale` と `computeBounds` の式）を足す。
*   `js/io/CharacterSerializer.js` の `CHARACTER_FORMAT_VERSION` の「パーツの値のキーを足す手順」に、「キャラクターファイルに書くか決め、書くなら `io/CharacterModuleExporter` の `#toDataPart` に足し、描く・置く変換に効く値なら描く/外枠のテキストにも足して、`CHARACTER_MODULE_FORMAT_VERSION` の基準で版を上げるか決める」を足す。

### 設計5：書き出しの規則（`js/edit/CharacterExportRules.js` 新規。状態を持たない関数。何も import しない）
*   `planCharacterCanvases({ parts, canvases, includeHidden, toNameKey })` → `{ canvasIds, blockedCanvasNames }`：対象のパーツ（表示するパーツ。`includeHidden` なら隠したパーツも）の元のキャンバスのうち、`canvases`（`{id, name}` の並び）にある物の識別子を、並びの順に重ねず。`toNameKey(name)` が同じで識別子が違うキャンバスが2つ以上あれば、その全部の名前（`canvasIds` の順）を `blockedCanvasNames`。
*   `assembleCharacterModuleParts({ parts, canvases, sprites, toSpriteFileName })` → `{ moduleParts, missingPartNames }`：`sprites` は読めたキャンバスの識別子 → `{ bounds }` の `Map`。全パーツを並びのまま `CharacterModulePart` にする：表示する・`sprites` にある → `spriteFileName = toSpriteFileName(一覧の名前)`・`spriteBounds = bounds`、ほか → 両方 `null`。`canvasName` は設計0(2)。`missingPartNames` は表示するパーツで `sprites` に無い物の名前（並び順）。
*   `planProjectCharacters({ records, canvases, toNameKey })` → `{ included, blocked }`：記録ごとに `planCharacterCanvases`（表示するパーツだけ）を当て、`blockedCanvasNames` が空でない物を `blocked`（`{characterName, canvasNames}`）、ほかを `included`（記録の並びのまま）。
*   形の持ち主の書き方：パーツは `io/CharacterSerializer` の `CharacterPart`、出す物は `io/CharacterModuleExporter` の `CharacterModulePart`（JSDoc の型参照は `edit/ → io/` のフォルダの向きなので使ってよい。使わず読む項目を書くのでもよい）。

### 設計6：書き出しの手順（`js/edit/CharacterExporter.js` 新規）と、スプライトの組み立ての口（`js/edit/CanvasFileOperations.js` 更新）
*   `CanvasFileOperations` に足す口（どちらも持ち主に口を足す形）：
    *   `buildSpriteModule(items)` → `{ text, bounds }`（`SpriteSerializer.serialize` を1回して、`CodeExporter.toModuleText` の結果と `bounds`）。今の `#toModuleText` はこれの `text` を返す形にし、「出力（JS）・出力（PNG）・zipで保存・キャラクターの書き出しの JS の組み立ての1か所」と JSDoc に書く。
    *   `runExclusiveTask(task)` → `Promise<{accepted: boolean, value: *}>`：受理（開始時点の合成後の `loading`・`busy` が偽）→ `#isProcessing` を真にして通知 → `task()` を同じ同期区間で呼んで待つ → `finally` で偽にして通知。不受理なら `task` を呼ばず `{accepted: false}`。知らせ（`#notice`）に触れない。`task` は reject しないこと（したらそのまま投げる）。クラスの JSDoc の「■ 読み取り・…中の扱い」に、キャラクターの書き出しもこの処理中を使うことを足す。
    *   先頭の責務定義（今は出力・開く・zip・ドロップの受理と処理中まで）に、キャラクターの書き出しに貸す処理中（`runExclusiveTask`）とスプライトの JS の組み立て（`buildSpriteModule`）を足す（3行以内のまま）。
*   `CharacterExporter`（先頭の責務定義：キャラクターファイル・一式の zip を組み立ててダウンロードする手順と、プロジェクトのzipに入れるキャラクターファイルの組み立て。DOM に触れず、受理・処理中・知らせ・印は持たない。import は `CharacterExportRules`・`CanvasZipRules`（`classifyStoredCanvas`・`listCharacterSetZipEntries`）だけ。zip の中のパスは自分で組み立てず `listCharacterSetZipEntries` の項目を使う）。
    *   依存（注入）：`characterLibrary`（`listDocuments`・`listProjectDocuments`）、`canvasLibrary`（`getState` の `canvases`・`readCanvasDocument`）、`buildSpriteModule`（`canvasFileOperations.buildSpriteModule`）、`toCharacterModuleText`（`CharacterModuleExporter.toModuleText`）、`fileIO`（`toSpriteModuleFileName`・`toCharacterModuleFileName`・`toZipFolderName`・`downloadCharacterModule`・`downloadZip`）、`toNameKey`（`toCanvasNameKey`）。
    *   `async exportCharacter({ characterId, openCanvas })` → `{ downloaded, blockedCanvasNames, missingPartNames, exportedRecord }`：最初の `await` の前に、記録（無ければ `downloaded: false`）・`canvases`・計画（`includeHidden: false`）を取り、書き出せないなら `downloaded: false`。開いているキャンバスが計画にあれば `buildSpriteModule(openCanvas.items)`。ほかを `readCanvasDocument` で1つずつ順に読み `classifyStoredCanvas`（`'unreadable'` は入れない）、`buildSpriteModule(result.items)` の `bounds`。`assembleCharacterModuleParts` → `toCharacterModuleText` → `fileIO.downloadCharacterModule(text, 記録の名前)`。`exportedRecord` は押した時点の記録（印の控え用）。
    *   `async exportCharacterSet({ characterId, openCanvas })` → 上に加えて `{ incompleteCanvasNames, exportedCanvasIds }`：`modifiedAt = new Date()`、計画は `includeHidden: true`。読めたキャンバスの `text` も持ち、`listCharacterSetZipEntries`（設計7。`character` は記録の `{id, name}`、`canvases` は計画の順の読めた物の `{id, 一覧の名前}`、`toWrapFolderName` は `(name) => fileIO.toZipFolderName(name, modifiedAt)`、`toCharacterFileName`・`toCanvasFileName` は `fileIO` の関数）で項目の並びを受け、各項目のパスに中身（`{path, content}`。包みのフォルダは `content: null`・キャラクターはキャラクターファイルのテキスト・キャンバスはその `text`）を当てて `fileIO.downloadZip(項目, 記録の名前, modifiedAt)`。`incompleteCanvasNames` は `'partial'`・`'unreadable'` の名前（計画の順）、`exportedCanvasIds` は開いているキャンバスと `'empty'`・`'all'`。
    *   `planProject({ projectId, openCanvas })`（同期）→ 計画（`included`・`blocked`・読むキャンバスの識別子の和・`canvases`・開いているキャンバスのスプライト（使うなら、ここで作る））。`async buildProjectFiles(plan)` → `{ texts: Map<id, string>, missingParts: Array<{characterName, partNames}> }`（キャンバスは1つにつき1回読む）。
    *   例外・reject は捕まえない（呼ぶ側が捕まえる）。読むだけで、保存先への書き込み・切り替えを起こさない。図形一式・キャラクターの中身・選択・履歴に触れない。開いているキャンバスの中身に `readCanvasDocument` を使わない。
*   `CanvasLibrary` のクラスの JSDoc の「■ 読むだけの照会（`describeContainer(containerId)`・`readCanvasDocument(id)`。使い手はzipで保存の手順`CanvasZipExporter`）」の使い手を、今の使い手に合わせて直す（`CanvasZipExporter`、パーツの絵の控え `CanvasArtCache`（`readCanvasDocument`）、キャラクターの書き出しの手順 `CharacterExporter`（`readCanvasDocument`）。実装のときに呼び出し元を検索して確かめる）。この1行のコメントだけで、`CanvasLibrary` のコードは変えない（大きいファイルに積み増さない。使い手が増えて古くなる JSDoc を直すため）。

### 設計7：zip の中のキャラクターの項目（`CanvasZipRules`）と、プロジェクトのzipにキャラクターを入れる（`CanvasZipExporter`・`CanvasFileOperations`・`CanvasPalette` 更新）
*   zip の中のパスの一覧の持ち主は `CanvasZipRules` のまま（キャラクターの項目も、一式の zip の項目もここだけで組み立てる。`CharacterExporter`・`CanvasZipExporter` はパスを組み立てない）。`CanvasZipEntry` の typedef に `{kind: 'character', id, name, path}` を足す。先頭の責務定義を「キャンバスとキャラクターファイルを zip に入れるときのパスの一覧（プロジェクト・フォルダの zip と、キャラクター一式の zip）…」の趣旨に直す（3行以内のまま。何も import しない、は変えない）。
*   `CanvasZipRules.listCanvasZipEntries` に任意の引数 `characters`（`{id, name}` の並び。既定は空）・`toCharacterFileName`（実体 `toCharacterModuleFileName`）を足す。キャンバスの項目の後ろに、入れ物の一番上（プロジェクトは接頭辞 ''）へ `{kind: 'character', id, name, path}` を並びのまま出す。同じパスは今のキャンバスと同じ番号の付け方（` (2)`…。使われているパスの集合は共有）。`characters` が空・無いときは今と同じ並びを返す。
*   `CanvasZipRules.listCharacterSetZipEntries({ character, canvases, toWrapFolderName, toCharacterFileName, toCanvasFileName })`（新規）→ `CanvasZipEntry[]`：`character` は `{id, name}`、`canvases` は入れるキャンバスの `{id, name}` の並び。並びは `[{kind: 'folder', path: 包み+'/'}, {kind: 'character', id, name, path: 包み+'/'+toCharacterFileName(name)}, {kind: 'canvas', id, name, path: 包み+'/'+toCanvasFileName(name)}…（canvases の順）]`、包みは `toWrapFolderName(character.name)`（実体は `DocumentFileIO.toZipFolderName` に押した日時を当てた関数）。番号は付けない（キャンバスのファイル名が重ならないことは呼ぶ側の計画 `planCharacterCanvases` が保ち、キャンバスの JS の名前は頭の `+` を除くのでキャラクターファイルとぶつからない。この前提を JSDoc に書く）。引数を書き換えない。
*   `CanvasZipExporter`：依存に任意の `characterFiles`（`planProject`・`buildProjectFiles`。無ければ今のまま）と `fileIO.toCharacterModuleFileName` を足す。入れ物がプロジェクトで `characterFiles` があるとき、最初の `await` の前に `planProject({ projectId, openCanvas })` を取り、`included` を `listCanvasZipEntries` の `characters` へ渡す。キャンバスの読み込みの後に `buildProjectFiles` を待ち、キャラクターの項目を一覧の並びのまま入れる（今のループは `'folder'` 以外をキャンバスとして扱っているので、`'character'` を分ける）。結果に `exportedCharacters`（入れた記録の並び）・`blockedCharacters`・`missingParts` を足す（フォルダの zip・依存なしは空）。クラスの JSDoc の手順に足す。先頭の責務定義に、プロジェクトの zip にキャラクターファイルを入れること（組み立ては注入の `characterFiles`）を足す（3行以内のまま。import は `CanvasZipRules` だけ、は変えない）。
*   `CanvasFileOperations.exportContainerZip`：依存に任意の `characterMarks`（`markExported`）を足し、`downloaded` が真なら `characterMarks.markExported(result.exportedCharacters)` を呼ぶ（例外は `console.warn` のみ）。知らせ `zipIncomplete` を `incompleteNames`・`blockedCharacters`・`missingParts` のどれかが空でないときに出し、`blockedCharacters`・`missingParts` は空でないときだけキーを持つ。`FileNotice` の typedef（`CanvasFileOperations`・`CanvasPalette` の二重定義の両方）を直す。先頭の責務定義の「zipで保存の受理・処理中・知らせ」に、入れたキャラクターの印を注入の口で外すことを足す（3行以内のまま）。
*   `CanvasPalette` の `FILE_NOTICE_MESSAGES.zipIncomplete`：空でない並びの文を順に続ける（キャンバス → 同じ名前で除いたキャラクター → 絵が無いパーツ）。文どうしは「。」でつなぐ（末尾には付けない。キャンバスの文だけのときは今と同じ文）。並びが配列でない・空の文は出さない（今の「見出し＋空」は出さない。どれも出ないときは空の文）。キャラクターの文の形は設計1の表。

### 設計8：キャラクターの書き出していない変更の印（`CharacterMarkRules`・`CharacterExportMarks` 新規、`CharacterStorage`・`CharacterLibrary` 更新）
*   決め方：書き出したときの「名前と中身の `parts`」の控え（指紋）と、今の名前と中身を比べ、違えば印（控えが無い＝この作業の前に作った・新しく作ったキャラクターも印）。履歴の識別ではなく中身で比べる理由：キャラクターの中身は小さく、開いていないキャラクターの中身もキャンバスの名前の合わせ（`syncCanvasNames`）で替わるため、中身で比べると、名前を変える・中身が変わる・キャンバスの名前を変える（使っているキャラクターの `canvasName` が替わる）・取り消して書き出した時点に戻る、のすべてが1つの比べ方で決まり、キャンバスの絵を直しただけでは付かない。
*   `CharacterMarkRules`（edit/。状態を持たない。何も import しない）：`toExportFingerprint({ name, document })`（`JSON.stringify([name, parts])`。`parts` が配列でなければ空）・`readExportedFingerprints(raw)`（プレーンなオブジェクトの、文字列の値だけ → `Map`。ほかは空）・`isCharacterUnexported({ record, fingerprints, loaded })`（読み込み前は印あり）・`listUnexportedCharacters({ projects, listProjectDocuments, isUnexported })`（プロジェクトの順 → 各プロジェクトの中は `listProjectDocuments` が返した並びのまま使い、並べ直さない（キャラクターの並びの持ち主は `CharacterListRules`。`listProjectDocuments` の名前順はそれが決める）。`{projectName, characterName}`）。表の形の JSDoc（`UnexportedMarkRules` を手本）。
*   `CharacterExportMarks`（edit/。状態の持ち主）：依存 `storage`（`open`・`getExportedCharacterMarks`・`setExportedCharacterMarks`）・`characterLibrary`（`listDocuments`・`listProjectDocuments`・`getState` の `projects`）。`start()`（`open` → 読む → 読み込み済み → 通知。失敗は `console.warn` で控え無し＝全部に印。reject しない）、`listUnexportedIds()`（`Set`）、`listUnexportedCharacters()`（消去の確認用）、`markExported(records)`（押した時点の `{id, name, document}` の並びの指紋を控え、今ある記録の識別子だけに絞って全体を書く。書き込みは待たず失敗は `console.warn`。通知）、`onChange`。
*   `CharacterStorage`：`meta` の新しいキー `exportedCharacterMarks` と `getExportedCharacterMarks()`（無い・オブジェクトでない → `{}`）・`setExportedCharacterMarks(marks)`。データベースの版は上げない。先頭の責務定義・`STORAGE_CONFIG` の JSDoc を直す。`clearAll` は今のまま（`meta` ごと消える）。
*   `CharacterLibrary.listProjectDocuments(projectId)`（新規の口）：プロジェクトに属する（みなしを含む）、消している途中でない記録の `{id, name, document}` を名前順で返す（自分の読み込み中は空。`listProjectCharacters` を使う）。
*   印は、キャラクターの一覧の名前の頭の `*` とクラス `is-unexported`（キャンバスの行と同じ見た目。CSS は今の `.canvas-row-open.is-unexported`）。

### 設計9：キャラクターのファイル操作（`js/edit/CharacterFileOperations.js` 新規）
*   先頭の責務定義：キャラクターの書き出し（キャラクターだけ・一式・キャラクターエディタからのプロジェクトのzip）の受理・知らせ・印の当て方と、書き出しの処理中にキャラクターを開く・プロジェクトを切り替える操作を断る受け口（開く・切り替える手順と、ほかの受理は `CharacterLibrary`）と、キャラクターパレットの表示同期用の状態（`CharacterLibrary` の状態＋書き出しの処理中・印・知らせの合成）・変更通知。手順は注入の `CharacterExporter`・処理中は `canvasFileOperations.runExclusiveTask`。DOM に触れず、何も import しない。（3行以内のまま）
*   依存：`characterLibrary`（`getState`・`onChange`・`openCharacter`・`switchProject`）・`canvasFileOperations`（`getState`・`onChange`・`runExclusiveTask`・`exportProjectZip`）・`canvasLibrary`（`getState` の `openCanvasId`・`captureExportPoint`・`markExported`）・`model`（`getItems`）・`exporter`・`marks`（`listUnexportedIds`・`markExported`・`onChange`）。
*   購読：コンストラクタで `characterLibrary.onChange`・`canvasFileOperations.onChange`・`marks.onChange` を購読し、そのたびに自分の購読者へ通知する（`marks` の通知は、印の読み込み（`marks.start()`）の終わりと `markExported` の後に、一覧の `*` を描き直すため。`main.js` のパレットの描き直しは `characterFileOperations.onChange` を通して届く）。
*   `getState()`：`characterLibrary.getState()` に、`busy`＝自分の `busy` または `canvasFileOperations.getState().busy`、`canSwitchProject`＝`characterLibrary.getState().canSwitchProject` に加えて合成後の `busy` でない（下の `switchProject` の受理と同じ条件）、`characters[i].unexported`（`marks.listUnexportedIds()`）、`fileNotice` を合成した新しいオブジェクト。合成した状態の形は、このファイルの typedef（例：`CharacterFileOperationsState`。`CharacterLibraryState` の項目に、`characters[].unexported`・`fileNotice` を足し、`busy`・`canSwitchProject` の意味を上の合成に直した物）に書き、形の持ち主はこのファイルとする。`CharacterPalette` の `CharacterPaletteState` はその写し（設計11。`FileNotice` の二重定義（設計7）と同じ扱い）。
*   `openCharacter(id)` → `Promise<boolean>`（reject しない）：キャラクターの一覧の名前のボタン（開く）の受け口。合成後の `busy` が真なら `characterLibrary.openCharacter` を呼ばず `false`（書き出しの処理中にキャラクターを切り替えないため。`CharacterLibrary` の受理は自分の処理中と `CanvasLibrary` の処理中だけを見て、ファイル操作の処理中を見ないため）。偽なら `characterLibrary.openCharacter(id)` の結果をそのまま返す（ほかの受理（読み込み中・同じキャラクター・一覧に無い）は `CharacterLibrary` のまま。ここで重ねて判定しない）。`CharacterLibrary`（大きくしない）とパレット（判定を持たない）には足さない。
*   `switchProject(projectId)` → `Promise<boolean>`（reject しない）：キャラクターパレットのプロジェクトの一覧（▾）の項目の受け口。`openCharacter` と同じ形で、合成後の `busy` が真なら `characterLibrary.switchProject` を呼ばず `false`（書き出しの処理中にプロジェクトを切り替えないため。`CharacterLibrary.switchProject` の受理（`#canAcceptProjectSwitch`）は自分と `CanvasLibrary` の読み込み中・処理中と `CanvasLibrary` 側の `canManage` だけを見て、ファイル操作の処理中を見ず、その先の `CanvasLibrary.switchProject` の受理も自分の処理中だけを見るため。今は▾の項目の `disabled` で止めているだけ）。偽なら `characterLibrary.switchProject(projectId)` の結果をそのまま返す（ほかの受理（知らないプロジェクト・今のプロジェクト）と知らせ `projectSwitchFailed` は `CharacterLibrary` のまま。ここで重ねて判定しない）。
*   `exportCharacter(characterId)`・`exportOpenCharacter()`・`exportCharacterSet()`・`exportProjectZip()`（どれも reject しない）：受理＝合成後の `loading`・`busy` が偽（開いている物を使う2つは `openCharacterId` があること）。受理したら知らせを消し、`runExclusiveTask` の中の同期区間で `openCanvas = {id: openCanvasId, items: model.getItems()}`（一式は `captureExportPoint()` も）を取り、手順を呼ぶ。`downloaded` なら `marks.markExported([exportedRecord])`（一式はさらに `canvasLibrary.markExported(exportedCanvasIds, point)`）。知らせ：`characterExportBlocked`（`canvasNames`）・`characterExportIncomplete`（`missingPartNames`・`canvasNames`）・`characterExportFailed`。
*   `exportProjectZip()`：受理 → 知らせを消す → 前の `canvasFileOperations.getState().fileNotice` を控えて `await canvasFileOperations.exportProjectZip()` → 後の知らせが前と別のオブジェクトで、種類が `zipIncomplete`・`zipExportFailed` なら自分の知らせへ写す（同じオブジェクトなら写さない＝不受理）。
*   知らせを消す契機：次の書き出しの受理・開いているキャラクターが替わったとき。

### 設計10：メニュー（`CharacterMenuItemRules`・`MenuItemRules` 更新）
*   キャラクターエディタの「ファイル」：新規キャラクター・（区切り）・出力（JS）・出力（キャラクター一式・zip）・開いているプロジェクトをzipで保存する・（区切り）・保存データをすべて消去する。
*   キャラクターエディタだけの項目を2つ書く（`NEW_CHARACTER_ITEM` と同じ形）：`exportCharacter`（「出力（JS）」・`command: 'exportCharacter'`・`title`：「開いているキャラクターを、JS（.js）のファイル1つとしてダウンロードします（パーツのJSは含みません。同じフォルダに置いて使います）」）、`exportCharacterSet`（「出力（キャラクター一式・zip）」・`command: 'exportCharacterSet'`・`title`：「開いているキャラクターと、使っているキャンバスのJS（.js）を、フォルダ1つにまとめたzipでダウンロードします」）。`pickMenu` の項目の指定に項目の定義（`kind: 'item'`）をそのまま置けるようにする。
*   先頭の責務定義の「（ベクターエディタと同じ項目の取り出しと新規キャラクター）」を、キャラクターエディタだけの項目（新規キャラクター・出力（JS）・出力（キャラクター一式・zip））を含む形に直す（3行以内のまま）。`CHARACTER_MENU_DEFINITIONS` の JSDoc のファイルの並びを上の並びに直し、「新しく書く項目は`NEW_CHARACTER_ITEM`だけ」を、新しく書く項目が `NEW_CHARACTER_ITEM`・`exportCharacter`・`exportCharacterSet` の3つであることに直す。
*   押せる/押せない：2つは `characterState`（`characterFileOperations.getState()` の合成後の値）が読み込み中・処理中でなく、開いているキャラクターがあるとき。共通の `exportProjectZip` は今の判定に加えて `characterState` が読み込み中・処理中でないとき。facts の `characterState` に `openCharacterId` を足す。
*   `MenuItemRules` の `exportProjectZip` の `title` に「キャラクターのファイルもzipの一番上に入れます（エディタで開き直すための控えです。パーツがフォルダに分かれているので、そのままではゲームで読めません）」を足す（両方のモード）。
*   `MenuItemRules` の `isCanvasManageLocked` の JSDoc の使い道の並び（今は「`CharacterPalette`の＋キャラクター・🗑・名前の欄（`main.js`が`isManageLocked`へ注入）の1か所」）に、`CharacterPalette` の行の📤を足す（📤も同じ判定で止めるため。設計11）。判定は変えない。

### 設計11：キャラクターパレットの📤・印・知らせ（`js/palette/CharacterPalette.js`・`index.html` 更新）
*   行を［名前］［📤］［🗑］にする。📤は `tool-btn canvas-row-btn canvas-row-export`・`data-action="export"`・`title`「JS（.js）で書き出す」・押すと注入の `onExport(id)`（戻り値は待たない。`blur()` が先）。押せないのは `isManageLocked` が真のとき（🗑と同じ）。📤の上の押下は名前の欄の判定に入れない（🗑と同じ扱い）。
*   クラスの JSDoc の「■ 表示の規則」の「名前のボタン（開く）は`isManageLocked`では止めない（開くかの受理は`CharacterLibrary`）」を、「…（開くかの受理は注入の`onOpen`の先。書き出しの処理中は`CharacterFileOperations`、ほかは`CharacterLibrary`）」の趣旨に直す。パレットに判定は足さない（名前のボタンは押せるまま。押しても注入の先が断る）。
*   `character.unexported` が真なら名前のボタンの文字を `'*' + 名前`・クラス `is-unexported`（`title`・名前の欄の初めの値は名前のまま）。
*   知らせの欄 `#character-file-notice`（`index.html` に足す。`#character-name-notice` の後ろ・`canvas-notice` のクラス）に `fileNotice` の文言（設計1の表。`zipIncomplete`・`zipExportFailed` は `CanvasPalette` と同じ文。二重に持つので「揃えること」を両方の JSDoc に書く）。`CharacterPaletteState` の typedef に `characters[].unexported`・`fileNotice` を足す。先頭の責務定義に📤と書き出しの知らせを足す。`index.html` のパネルの説明コメントを直す。
*   `onOpen`・`onSwitchProject` の行き先と描く元が替わるのに合わせ、古くなる JSDoc を直す（判定・コードの形は上の項のとおり。ここは文だけ）：
    *   `CharacterPaletteActions` の `onOpen` の「（`main.js`が`CharacterLibrary.openCharacter`へ渡す）」を、行き先が `CharacterFileOperations.openCharacter` である形に直す（書き出しの処理中はそこで断り、ほかは `CharacterLibrary.openCharacter` へ渡す）。
    *   同じく `onSwitchProject` の「（`CharacterLibrary.switchProject`）」（今の :74 付近）を、行き先が `CharacterFileOperations.switchProject` である形に直す（書き出しの処理中はそこで断り、ほかは `CharacterLibrary.switchProject` へ渡す）。クラスの JSDoc の「■ プロジェクトの一覧（▾。…切り替えの規則・手順は`CharacterLibrary`）」も、書き出しの処理中に断るのは `CharacterFileOperations` である形に直す。
    *   クラスの JSDoc の「■ プロジェクトの一覧」の「開いているもの以外の項目の`disabled`は、`state.canSwitchProject`が偽の間（`CharacterLibrary.switchProject`の受理と同じ条件）」（今の :123 付近）の括弧書きを、「（注入の`onSwitchProject`の先の受理と同じ条件。`CharacterFileOperations.switchProject`が書き出しの処理中に断り、ほかは`CharacterLibrary.switchProject`の受理）」の趣旨に直す（`isManageLocked` を使わない理由の文は変えない）。
    *   `CharacterPaletteState` の typedef の「（`CharacterLibrary.getState()`の戻り値）」を「（`characterFileOperations.getState()` の合成した状態）」に、「`js/edit/CharacterLibrary.js`のtypedef`CharacterLibraryState`と同じ内容であり、形を変える場合は両方を揃えること」を「`js/edit/CharacterFileOperations.js` の typedef（設計9。例：`CharacterFileOperationsState`）の写しであり、形を変える場合は両方を揃えること」に直す。
    *   同じ typedef の `busy` の「自分か`CanvasLibrary`が処理中か」を、`CharacterLibrary`・`CanvasLibrary` の処理中に加えてファイル操作（書き出し・読み込み）の処理中も入る形に直す。`loading` の「自分か`CanvasLibrary`が読み込み中か」（今の :43 付近。写しの元が `CharacterFileOperations` になると「自分」が誰か分からない）を「`CharacterLibrary`か`CanvasLibrary`が読み込み中か」の形に直す。`canSwitchProject` の「プロジェクトの切り替えを受理できるか」（今の :46 付近）を、`CharacterLibrary` の受理に加えて書き出し・読み込みの処理中でないこと（`CharacterFileOperations.switchProject` の受理と同じ条件）である形に直す。「本クラスが直接読むのは…`notice`のみ」の並びに `fileNotice`（と行の `unexported`）を足す。
    *   `isManageLocked` の「＋キャラクター・行の🗑・名前の欄を押せない状態にするかを決める規則」と、クラスの JSDoc の「■ 表示の規則」の「各行の🗑と＋キャラクターを`disabled`属性で押せない状態にし」に、行の📤も止めることを足す（「■ プロジェクトの一覧」の「`isManageLocked`で止めるのは、＋キャラクター・🗑・名前の欄」と、「■ 操作」の行の形・`data-action` の並び（［名前のボタン］［🗑］・`'open'`・`'delete'`）も、📤が加わる形に直す）。

### 設計12：消去の確認（`js/palette/CanvasPalette.js` 更新）
*   `buildEraseUnexportedLead(unexported, unexportedCharacters)`：キャラクターが1件以上なら「編集後に書き出していないキャラクターがあります（m個）。」・「プロジェクト名 / キャラクター名」（10個まで）・「ほかk個」を、キャンバスの段の後ろに続ける（両方0件なら空）。`confirmEraseSavedData(unexported, unexportedCharacters)`。`main.js` の `confirmErase` に `characterExportMarks.listUnexportedCharacters()` を足す。

### 要件ごとの対応
*   要件1：設計0・2・3・4。要件2：設計0(1)の `computeBounds`・設計0(2)の `spriteBounds`・設計5。要件3：設計5・6（隠した・絵が無い → `sprite: null`・import しない・データに残る・知らせ）。要件4：設計1・6・7・9・10・11。要件5：設計2。要件6：設計8・9・11・12（キャンバスの印は今の `markExported`）。要件7：設計2。要件8：設計13（データをテキストから取り出せることは、テストの中で宣言の行を取り出して `JSON.parse` して確かめる）。

### 設計13：自動テスト
*   `test/io/DocumentFileIO.test.js`（更新）：先頭の `+`・`#`・`_`・空白の組（`'+hero'`→`hero.js`、`'#a'`→`a.js`、`'a#b'`→`a#b.js`、`'_+# x'`→`x.js`）、`toCanvasNameKey('+Hero') === toCanvasNameKey('hero')`、`toCharacterModuleFileName`（`'hero'`・`'+hero'`→`+hero.js`、空→`+無題.js`）、`toZipFolderName`・`toZipFileName` の一致。
*   `test/io/CodeExporter.assembly.test.js`（更新）：`_hero.js` を `+hero.js` に（ファイル名・責務・説明）。
*   `test/io/CharacterModuleExporter.test.js`（新規）：テキストの形（先頭のコメント・import の並びと重ならないこと・`SPRITES`・末尾の改行）、`import` の文字列の符号化（`#`・`%`）、データのキーの順と値（度・比のまま、隠した・絵が無いパーツの `sprite: null`・`spriteBounds: null`、`canvasName`）、利用者の名前（`*/`・`"`・`'`・改行に近い文字を含む名前）がデータの JSON と import の文字列の外に出ないこと、データをテキストから取り出せること（テストの中で、行頭が `const characterData = ` の行を1つだけ見つけ、その後ろから末尾の `;` を除いた文字を `JSON.parse` して、キー・値が設計0(2)のとおりであること。取り出しの補助関数はテストファイルの中に置き、ソースに口を足さない）、引数を書き換えないこと。
*   `test/io/CharacterModuleExporter.import.test.js`（新規。一時フォルダの実ファイルで `import`。`node:fs`・`node:os`・`node:path`・`node:url` を使う）：記録する偽の `ctx` で描く順（奥から）・掛ける変換（`translate`→`rotate`→`scale` の引数）・`save`/`restore` の数がそろうこと・パーツの `draw` が例外を投げても `restore` されて投げ直すこと、変換の行列を持つ偽の `ctx` でパーツの点の写り先が `CharacterPartRules.toPartWorldPoint` と一致すること（回転・別々の倍率・反転の組み合わせ。負の角度・180°・横だけ・縦だけの反転）、名前に空白・日本語・`#`・`%`・`'`・`+` を含むキャンバスの JS（`toSpriteModuleFileName` の名前で置く）を `import` できること、`bounds`（回した・反転した・拡大したパーツが収まる、既定の export の `bounds` が、描くパーツごとの `CharacterPartRules.transformPartBounds(パーツの値, スプライトの bounds)` の外枠の和と一致すること（回転・別々の倍率・反転の組み合わせ。小数の誤差は許す）、パーツの JS を大きい絵に差し替えると広がる（別の一時フォルダ）、`bounds` の無いパーツは `spriteBounds`、`bounds: null` のパーツは足さない、空のキャラクターは `null`）、隠したパーツ・絵が無いパーツは描かれず import もされない、同じキャンバスの2回使いは import が1回、本アプリのスプライトの JS（`CodeExporter`）を部品として描けること。
*   `test/edit/CharacterMarkRules.test.js`・`test/edit/CharacterExportMarks.test.js`（新規）：指紋・読み取り・印の付け外し（作った・名前を変えた・中身が変わった・キャンバスの名前の合わせで替わった・戻した）、保存先の控えの読み書きと絞り込み、読み込み前は印あり、読み込みの失敗、消去の確認の並び。
*   `test/edit/CharacterLibrary.documents.test.js`（更新）：`listProjectDocuments`（みなし・名前順・消している途中を除く・読み込み中は空）。
*   `test/edit/CharacterExportRules.test.js`（新規）、`test/edit/CharacterExporter.test.js`（新規）：キャラクターだけ・一式の中身の一覧（フォルダ名・ファイル名・隠したパーツのキャンバスを入れる・使わないキャンバスを入れない。一式のパスは `listCharacterSetZipEntries` の項目のとおり）、同じ名前で書き出さない、絵が無い・読めないパーツ、一部だけ読めたキャンバス、開いているキャンバスは最初の `await` の前に組み立て `readCanvasDocument` を使わない、同じキャンバスは1回だけ読む。
*   `test/edit/CanvasFileOperations.exclusive.test.js`（新規）：`buildSpriteModule`・`runExclusiveTask`（受理・`busy`・通知・知らせを変えない・不受理）。
*   `test/edit/CanvasZipRules.test.js`（更新）：`listCanvasZipEntries` のキャラクターの項目（一番上・並びのまま・キャンバスと同じパスの番号・`characters` が無いときは今と同じ並び）、`listCharacterSetZipEntries`（包みのフォルダ・キャラクターファイル・キャンバスの順とパス・引数を書き換えない）。
*   `test/edit/CanvasZipExporter.test.js`・`test/edit/CanvasFileOperations.zip.test.js`（更新）：プロジェクトのzipのキャラクターの項目・フォルダの zip に入れない・除いたキャラクター・知らせ・キャラクターの印。
*   `test/palette/CanvasPalette.test.js`（更新。zip の知らせ）：今の `zipIncomplete` のテストの `canvasNames` が `undefined`・`'A'` の場合を「その文を出さない（空の文）」に直す。同じ名前で除いたキャラクターの文・絵が無いパーツの文の文言（1個・5個・6個以上の「ほかn個」）と、3つの文が並ぶとき「。」でつながる順。
*   `test/edit/CharacterFileOperations.test.js`（新規）：受理・処理中・知らせの決まり・印の当て方・状態の合成・プロジェクトのzipの知らせの写し、`openCharacter`（合成後の `busy` が真なら `characterLibrary.openCharacter` を呼ばず `false`・偽なら結果をそのまま返す）、`switchProject`（合成後の `busy` が真なら `characterLibrary.switchProject` を呼ばず `false`・偽なら結果をそのまま返す。合成した `canSwitchProject` が書き出しの処理中に偽になること）、`marks` の通知で自分の購読者へ通知すること。
*   `test/core/CharacterMenuItemRules.test.js`・`test/core/MenuItemRules.test.js`（更新）。`test/palette/CanvasPalette.test.js`（更新。消去の確認）。

### main.js に足す行と理由（大きいファイルに積み増さないため、生成・注入・つなぎだけ）
*   import の4行（`CharacterModuleExporter`・`CharacterExporter`・`CharacterFileOperations`・`CharacterExportMarks`）：生成のため。
*   `new CanvasZipExporter` に `characterFiles`（後で宣言される `characterExporter` を呼ぶ2つの関数）、`new CanvasFileOperations` に `characterMarks`（後で宣言される `characterExportMarks.markExported` を呼ぶ関数）：プロジェクトのzipにキャラクターを入れ、印を外すため（呼ばれるのは起動後の利用者の操作だけ）。
*   8.2 に `characterExportMarks`・`characterExporter`・`characterFileOperations` の生成と、`characterExportMarks.start()`（`characterLibrary.start()` の直後）：持ち主の生成と起動。
*   キャラクターのメニューの `commands` に `exportCharacter`・`exportCharacterSet`・`exportProjectZip`（キャラクターの側）、`itemSource` の `characterState` を `characterFileOperations.getState()` の値に、`onChange` に `characterFileOperations.onChange`：メニューの項目の実体と押せる/押せないの照会。
*   `CharacterPalette` の `onOpen` を `characterFileOperations.openCharacter(id)` に：書き出しの処理中にキャラクターを切り替えないため（受理の判定は `CharacterFileOperations`。設計9）。
*   `CharacterPalette` の `onSwitchProject` を `characterFileOperations.switchProject(id)` に（今は `characterLibrary.switchProject(id)`）：書き出しの処理中にプロジェクトを切り替えないため。▾の項目の `disabled` だけに頼らず、開く操作と同じく受け口で断る（受理の判定は `CharacterFileOperations`。設計9）。
*   `CharacterPalette` の `onExport`、描く元を `characterFileOperations.getState()` にし、`characterFileOperations.onChange`・`characterPartEditor.onChange`・`canvasLibrary.onChange`（`syncCanvasNames` の購読より後）で描き直す：📤・印・知らせの表示（開いていないキャラクターの中身はキャンバスの名前の合わせで替わり、その通知が無いため、合わせの後に描く）。
*   キャラクターのパネルの高さの測り直し（今の `characterLibrary.onChange(() => characterSidePanelWiring.relayout())`）の登録を `characterFileOperations.onChange` へ移す（`characterFileOperations` は `characterLibrary.onChange` を中継するので、移せば一覧の変化と書き出しの知らせの出し入れの両方で測る。描き直しの登録より後に登録し、描いた後に測る）：書き出しの知らせ `#character-file-notice` の出し入れでパネルの固定の高さが変わるため（ベクターエディタの `canvasFileOperations.onChange(() => sidePanelWiring.relayout())` と同じ形）。
*   `confirmErase` に `characterExportMarks.listUnexportedCharacters()`：消去の確認にキャラクターを並べるため。
*   `CanvasPalette`（大きいファイル）に足すのは2か所だけ：`FILE_NOTICE_MESSAGES.zipIncomplete` の文（ベクターエディタで押したプロジェクトのzipの知らせ。プロジェクトのzipは両方のモードの機能で、知らせの欄がこのパネルにあるため）と、`buildEraseUnexportedLead`・`confirmEraseSavedData` の引数1つと文（消去の確認の小窓がこの部品にあるため。REQ の要件6）。キャラクターエディタの判定・計算・手順は書かない。`CanvasLibrary`（大きいファイル）は、クラスの JSDoc の「■ 読むだけの照会」の使い手の1行（コメントだけ。使い手に `CanvasArtCache`・`CharacterExporter` が加わって古くなるため。設計6）のほかは変えない。`InputTracker` は変えない。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./js/io/`（キャラクターファイルの形式・ファイル名・保存先）、`./js/edit/`（書き出しの規則・手順・受理と知らせ・印・zip の手順）、`./js/core/`（メニューの規則・変換の JSDoc）、`./js/palette/`（キャラクターパレット・キャンバスパレットの表示）、`./js/main.js`・`./index.html`、`./test/`。
*   **関連する論理クラス**: `CharacterModuleExporter`（新規）、`DocumentFileIO`、`CodeExporter`（JSDoc の例のみ）、`CharacterSerializer`（JSDoc のみ）、`CharacterStorage`、`CharacterExportRules`（新規）、`CharacterExporter`（新規）、`CharacterMarkRules`（新規）、`CharacterExportMarks`（新規）、`CharacterFileOperations`（新規）、`CharacterLibrary`、`CanvasLibrary`（JSDoc の1行のみ）、`CanvasFileOperations`、`CanvasZipExporter`、`CanvasZipRules`、`CharacterPartRules`（JSDoc のみ）、`CharacterMenuItemRules`、`MenuItemRules`、`CharacterPalette`、`CanvasPalette`。

### 参照する責務
*   層の地図：`main.js → edit/ → io/ → core/ → shapes/` の一方向。`js/main.js` は `edit/`・`io/`・`core/`・`palette/`・`wiring/` を import してよい。`edit/` は `edit/` を import してよい。`edit/ → io/` は `CanvasFileOperations`・`ShapeExtentReader`・`CanvasLibrary`・`ClipboardController`・`ShapeInserter`・`SnapshotAdapter` だけ（新しい `edit/` のファイルは `io/` を import しない。`io/` の働きは注入で受ける）。`edit/ → core/` は表の出元だけ（新しいファイルは `core/` を import しない）。`io/ → io/ core/`。`core/ → core/`（規則が別の規則を import する向き）。`palette/` は何も import しない。`test/ → js/ node:`。
*   `edit/`：DOM・図形種別・操作モードを知らず、状態を持つ依存は注入で受け取る。`palette/`：自己完結する UI 部品（DOM 操作専任。注入された値とコールバックだけ）。`io/`：書き出し形式の組み立て・保存先の読み書き・ファイルのダウンロード。
*   責務の持ち主（抜粋）：スプライトデータ形式の識別子とその版 → `SpriteSerializer` だけ（変えない）／線を含む外枠の求め方 → `SpriteSerializer` の `#computeBounds` だけ（キャラクターの書き出しは `serialize` の `bounds` を使い、自分で求めない）／キャラクターの中身の形式・パーツの値の形と既定の値 → `CharacterSerializer` だけ／パーツの値からパーツの変換を求める式と、その変換を点・外枠へ当てる計算 → `js/core/CharacterPartRules.js` の `computePartTransform` と同じファイルの内部の関数だけ（今の資料に例外は無い。書き出すキャラクターファイルの `draw`（変換の掛け方）と `computeBounds`（外枠の四隅を写す式。`transformPartBounds` の写し）はこの概念を持ち主の外に写す物なので、`DRAW_SOURCE` の前例（`drawWithOpacity`・`drawUnit` の行）と同じ形の例外を、この行に足すことを開発資料の更新予定に挙げ、一致テストで確かめる）／キャンバスを zip に入れるときのパスの一覧 → `CanvasZipRules.listCanvasZipEntries` だけ（キャラクターの項目・一式の zip の項目の一覧も同じファイルの関数で持ち、`CharacterExporter`・`CanvasZipExporter` はパスを組み立てない）／zip のバイト列 → `ZipArchive.buildZipArchive`、zip のファイル名・ダウンロード → `DocumentFileIO`／書き出すファイル名が同じになるかの比べ方の元 → `DocumentFileIO.toCanvasNameKey`／キャンバスの書き出していない変更の印 → `CanvasLibrary`（決め方は `UnexportedMarkRules`）／キャラクターの一覧・開いているキャラクター・保存の手順 → `CharacterLibrary`（並び・みなしは `CharacterListRules`）／保存データをすべて消す手順 → `SavedDataEraser`／再描画のきっかけ → `main.js` と `CharacterViewWiring`。
*   書き足す手順の置き場（開発資料3章「複数のファイルに書き足す手順」の行き先。責務の持ち主ではない）：キャラクターエディタのメニューの項目 → `js/core/CharacterMenuItemRules.js` の `CHARACTER_MENU_DEFINITIONS` の直前／キャラクターの中身のパーツの値のキーの追加 → `js/io/CharacterSerializer.js` の `CHARACTER_FORMAT_VERSION` の JSDoc／パーツの変換の値の種類の追加 → `js/core/CharacterPartRules.js` の `computePartTransform` の JSDoc。
*   先頭の責務定義（抜粋）：`CodeExporter` はスプライトJSのテキストの形（変える所は JSDoc の例だけ）。`DocumentFileIO` はファイル名とキャンバス名の変換・ダウンロード（中身は解釈しない）。`CanvasZipExporter` は zip の手順（受理・処理中・知らせは `CanvasFileOperations`、import は `CanvasZipRules` だけ）。`CanvasFileOperations` は出力の組み立てと受理・処理中・知らせ。`CharacterLibrary` はキャラクターの記録の唯一の持ち主（import は `CharacterListRules`・`CanvasNameRules` だけ）。`CharacterStorage` は記録と覚えの読み書き（中身の形式を知らない）。`CharacterPalette` は DOM 操作だけ。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   1章 層の地図：`io/` の行に「キャラクターファイル（書き出し形式）の組み立て」と、保存先の中に「キャラクターの書き出したときの中身の控え」を足す。
*   1章 表で照らせない向き：`edit/` 内の import に、書き出しの手順 `CharacterExporter` が規則 `CharacterExportRules` と `CanvasZipRules`（`classifyStoredCanvas`・`listCharacterSetZipEntries`）を、キャラクターの印の持ち主 `CharacterExportMarks` が規則 `CharacterMarkRules` を import する形を足す（`import-rules` の表は変えない）。
*   2章 責務の持ち主に足す：
    *   キャラクターファイルの形式（識別子・版・データのキー・JS の形・`import` の文字列の書き方） → `js/io/CharacterModuleExporter.js` だけ
    *   キャラクターファイルの名前の頭の印（`+`）と、キャンバスの JS の名前から除く先頭の文字 → `js/io/DocumentFileIO.js` の `CHARACTER_MODULE_FILE_PREFIX`・`toFileBaseName` だけ
    *   キャラクターの書き出していない変更の印（書き出したときの名前と中身の控え）の状態とその保存先への読み書き → `js/edit/CharacterExportMarks.js` だけ（決め方と消去の確認に並べる順は `js/edit/CharacterMarkRules.js`）
    *   ファイル操作の処理中（書き出し・読み込みの間の `busy`） → `js/edit/CanvasFileOperations.js` の処理中だけ（キャラクターの書き出しは `runExclusiveTask` で同じ処理中を使う）
*   2章 既存の行：「キャンバスを zip に入れるときのパスの一覧」に、プロジェクトのzipのキャラクターファイルのパスと、キャラクター一式の zip のパス（包みのフォルダ・キャラクターファイル・キャンバスの JS）も含むこと（持ち主は `js/edit/CanvasZipRules.js` の `listCanvasZipEntries` と `listCharacterSetZipEntries` だけ）を足す。
*   2章 既存の行：「パーツの値からパーツの変換を求める式と、その変換を点・外枠へ当てる計算」に、「書き出したキャラクターファイルの `draw`・外枠の式は `js/io/CharacterModuleExporter.js` に写し、一致テストで確かめる」を足す（`drawWithOpacity`・`drawUnit` の行の `DRAW_SOURCE` の書き方にそろえる）。
*   3章 複数のファイルに書き足す手順：「キャラクターファイルの版・データのキーの追加 → `js/io/CharacterModuleExporter.js` の `CHARACTER_MODULE_FORMAT_VERSION` の JSDoc」を足す。
*   3章 自動テストの書き方の例外：`test/io/CharacterModuleExporter.import.test.js` も `node:fs`・`node:os`・`node:path`・`node:url` を使うことを足す。
*   3章 エンジンとの約束の「書き出し形式の定義」：キャラクターファイルの定義は `js/io/CharacterModuleExporter.js` が正であることを足す（エンジンの資料は変えない）。
*   2章 責務の持ち主に足す（タスク14で確認して追記）：
    *   キャラクターのファイル操作の受理（書き出し・開く・プロジェクトの切り替えを、処理中・読み込み中に断る判定）と、キャラクターパネルへ渡す合成した状態・書き出しの知らせ → `js/edit/CharacterFileOperations.js` だけ
    *   キャラクターの書き出しの手順（キャラクターだけ・一式・プロジェクトのzipへ入れる分の組み立て） → `js/edit/CharacterExporter.js` だけ（何を書き出すかの規則は `js/edit/CharacterExportRules.js`）
*   1章 表で照らせない向き（タスク14で確認して追記）：`edit/` 内の import に、`CharacterExportMarks`・`CharacterExporter` 以外の追加は無い（`CharacterFileOperations` は何も import せず、依存は注入）。

## 3. タスクリスト
共通：どのタスクも、終わりに `node --test`（`fail 0`）と `node tools/check-rules.js`（終了コード0）を通し、画面が起動時にエラーにならない形で終える（新しい import は「参照する責務」の向きだけにし、`import-rules` の表に無い向きを足さない）。作る・変える関数・クラス・メソッド・typedef に JSDoc を書き（新しい `.js` の先頭行は「責務:」で始まる3行以内の責務定義）、決まりとその理由・書き足す手順はソースのコメントに書く。REQ・RES・Phase の番号をソースに書かない。テストのためにソースの `export` を足さない。`SpriteSerializer`・`CodeExporter` の `DRAW_SOURCE` の形・版・描き方を変えない。開発資料に影響が出るときは2章の「更新予定」へ追記する（資料本体は直さない）。終わったら4章の自分の欄を書き、3章の自分のタスクを [x] にする。

*   [x] タスク1: キャンバスの JS の名前から先頭の `+`・`#` を除く決まりと、キャラクターファイルの名前・ダウンロード・zip のフォルダ名（`DocumentFileIO`）、`_hero.js` の例の直し
    *   **監査** : あり（名前の比べ方・ファイル名の規則の変更）
    *   **対象ファイル** :
        *   `./js/io/DocumentFileIO.js` : 更新
        *   `./js/io/CodeExporter.js` : 更新（`toModuleText` の JSDoc の例の1行だけ）
        *   `./test/io/DocumentFileIO.test.js` : 更新
        *   `./test/io/CodeExporter.assembly.test.js` : 更新
    *   **作業内容** :
        *   設計2のとおり、`CHARACTER_MODULE_FILE_PREFIX`（理由の JSDoc）、先頭から除く文字の正規表現（印は定数から入れる）、`toCharacterModuleFileName`・`downloadCharacterModule`・`toZipFolderName` を足し、`toZipFileName` を `toZipFolderName` に `.zip` を付ける形にする。`toSpriteModuleFileName` の規則3・`toCanvasNameKey` の例・クラスの JSDoc・先頭の責務定義を直す。あわせて、先頭の `_`・空白を除くと書いた残りの3か所（先頭から除く文字の正規表現の JSDoc、`toFolderName` の JSDoc の規則の括弧、`toSpriteModuleFileName` の往復の説明とその後ろの「頭の`_`は…戻らない」）を、`#`・`+` も除く形に直す（設計2）。使い道・使い手を並べた JSDoc（`toFileBaseName`・`#toBaseName` の「スプライトのJS・PNGのファイル名の共通の…」、`toCanvasNameKey` の使い手に `CharacterExporter`、`#downloadBlob` の「スプライトのJS・PNG・zipのダウンロードの手順」にキャラクターファイル）も直す（設計2）。
        *   `CodeExporter.toModuleText` の JSDoc の例 `// _hero.js` を `// +hero.js` にする。
        *   テスト：設計13の `DocumentFileIO`・`CodeExporter.assembly` の項。

*   [x] タスク2: キャラクターファイルの形式と組み立て（`CharacterModuleExporter`）と、書き足す所の一覧の JSDoc
    *   **監査** : あり（新しい書き出し形式）
    *   **対象ファイル** :
        *   `./js/io/CharacterModuleExporter.js` : 新規
        *   `./js/io/CharacterSerializer.js` : 更新（`CHARACTER_FORMAT_VERSION` の JSDoc だけ）
        *   `./js/core/CharacterPartRules.js` : 更新（`computePartTransform` の JSDoc だけ）
        *   `./test/io/CharacterModuleExporter.test.js` : 新規
        *   `./test/io/CharacterModuleExporter.import.test.js` : 新規
    *   **作業内容** :
        *   設計0・設計3のとおり作る（先頭のコメント・描く/外枠のテキストは設計0(1)の全文。`CHARACTER_MODULE_FORMAT_VERSION` の JSDoc に設計0(3)の基準・知らないキー・版を上げる手順と、キー・変換を足すときに直す所）。何も import しない。
        *   設計4のとおり2つの JSDoc に足す。
        *   テキストからデータを取り出す口は作らない（設計3）。
        *   テスト：設計13の `CharacterModuleExporter` の2つの項（データの取り出しはテストファイルの中の補助関数で宣言の行を取り出して `JSON.parse`。import のテストはテストファイルの中で、記録する偽の `ctx`・行列を持つ偽の `ctx`・一時フォルダの補助関数を持ち、テストごとに新しい一時フォルダを使って終わりに消す。外枠は `transformPartBounds` の和との一致も確かめる）。

*   [x] タスク3: キャラクターの書き出していない変更の印（`CharacterMarkRules`・`CharacterExportMarks`）と、保存先の控え・プロジェクトの記録の照会の口
    *   **監査** : あり（新しい状態の持ち主・保存の形の追加）
    *   **対象ファイル** :
        *   `./js/edit/CharacterMarkRules.js` : 新規
        *   `./js/edit/CharacterExportMarks.js` : 新規
        *   `./js/io/CharacterStorage.js` : 更新
        *   `./js/edit/CharacterLibrary.js` : 更新（`listProjectDocuments` の口と JSDoc だけ）
        *   `./test/edit/CharacterMarkRules.test.js` : 新規
        *   `./test/edit/CharacterExportMarks.test.js` : 新規
        *   `./test/edit/CharacterLibrary.documents.test.js` : 更新
    *   **作業内容** :
        *   設計8のとおり作る。中身で比べる理由・控えの置き場所・書き込みの失敗の扱いを `CharacterExportMarks` のクラスの JSDoc に、表の形の決め方を `CharacterMarkRules` の JSDoc に書く。`main.js` にはまだつながない。
        *   テスト：設計13の印の項・`listProjectDocuments` の項（保存先は素のオブジェクトの偽物）。

*   [x] タスク4: 書き出しの規則（`CharacterExportRules`）
    *   **監査** : あり（新しい規則）
    *   **対象ファイル** :
        *   `./js/edit/CharacterExportRules.js` : 新規
        *   `./test/edit/CharacterExportRules.test.js` : 新規
    *   **作業内容** :
        *   設計5のとおり3つの関数を作る（何も import しない。名前の比べ方・ファイル名は引数で受ける）。
        *   テスト：同じキャンバスの2回使い・隠したパーツ（`includeHidden` の有無）・一覧に無いキャンバス・名前が同じになる2つのキャンバス・絵が無いパーツの名前（名前が `null` のとき）・`canvasName` の値・引数を書き換えないこと。

*   [x] タスク5: スプライトの組み立ての口と処理中の口（`CanvasFileOperations`）
    *   **監査** : あり（ファイルをまたぐ口）
    *   **対象ファイル** :
        *   `./js/edit/CanvasFileOperations.js` : 更新
        *   `./test/edit/CanvasFileOperations.exclusive.test.js` : 新規
    *   **作業内容** :
        *   設計6のとおり `buildSpriteModule`・`runExclusiveTask` を足し、`#toModuleText` を `buildSpriteModule` の `text` にする（今の出力・zip の働きは変えない）。クラスの JSDoc（「■ 読み取り・…中の扱い」・依存の制約）を直す。
        *   先頭の責務定義に、キャラクターの書き出しに貸す処理中（`runExclusiveTask`）とスプライトの JS の組み立て（`buildSpriteModule`）を足す（3行以内のまま。設計6）。
        *   テスト：設計13の `CanvasFileOperations.exclusive` の項。

*   [x] タスク6: zip の中のキャラクターの項目の一覧（`CanvasZipRules`）
    *   **監査** : あり（zip の中のパスの一覧の変更）
    *   **対象ファイル** :
        *   `./js/edit/CanvasZipRules.js` : 更新
        *   `./test/edit/CanvasZipRules.test.js` : 更新
    *   **作業内容** :
        *   設計7のとおり、`CanvasZipEntry` の typedef に `'character'` を足し、`listCanvasZipEntries` に任意の `characters`・`toCharacterFileName` を足し（無いときは今と同じ並び）、一式の zip の項目の一覧 `listCharacterSetZipEntries` を足す（番号を付けない前提を JSDoc に書く）。何も import しない、は変えない。
        *   先頭の責務定義を、キャラクターファイルの項目（プロジェクトのzip・キャラクター一式の zip）を含む形に直す（3行以内のまま。設計7）。
        *   テスト：設計13の `CanvasZipRules` の項。

*   [x] タスク7: 書き出しの手順（`CharacterExporter`）
    *   **監査** : あり（新しい手順）
    *   **対象ファイル** :
        *   `./js/edit/CharacterExporter.js` : 新規
        *   `./js/edit/CanvasLibrary.js` : 更新（クラスの JSDoc の「■ 読むだけの照会」の使い手の1行だけ。コードは変えない）
        *   `./test/edit/CharacterExporter.test.js` : 新規
    *   **作業内容** :
        *   設計6のとおり `CharacterExporter` を作る（`exportCharacter`・`exportCharacterSet`・`planProject`・`buildProjectFiles`）。import は `CharacterExportRules`（タスク4）と `CanvasZipRules` の `classifyStoredCanvas`・`listCharacterSetZipEntries`（タスク6）だけ。一式の zip のパスは `listCharacterSetZipEntries` の項目を使い、自分で組み立てない。`buildSpriteModule`（タスク5の口）は注入で受ける。最初の `await` の前に取る物と理由をクラスの JSDoc に書く。
        *   `CanvasLibrary` の「■ 読むだけの照会」の使い手を、設計6のとおり今の使い手（`CanvasZipExporter`・`CanvasArtCache`・`CharacterExporter`。呼び出し元を検索して確かめる）に直す（コメントの1行だけ）。
        *   テスト：設計13の `CharacterExporter` の項（依存は素のオブジェクトの偽物。`buildSpriteModule` の偽物は呼ばれた順を記録する）。

*   [x] タスク8: プロジェクトのzipにキャラクターファイルを入れる手順（`CanvasZipExporter`）
    *   **監査** : あり（zip の手順の変更）
    *   **対象ファイル** :
        *   `./js/edit/CanvasZipExporter.js` : 更新
        *   `./test/edit/CanvasZipExporter.test.js` : 更新
    *   **作業内容** :
        *   設計7の `CanvasZipExporter` の項のとおり（任意の依存 `characterFiles`・`fileIO.toCharacterModuleFileName`、タスク6の `listCanvasZipEntries` の `characters`、結果の `exportedCharacters`・`blockedCharacters`・`missingParts`）。依存が無いとき・フォルダの zip は今のままであることを JSDoc に書く。
        *   先頭の責務定義に、プロジェクトの zip にキャラクターファイルを入れること（組み立ては注入の `characterFiles`）を足す（3行以内のまま。import は `CanvasZipRules` だけ、は変えない）。
        *   テスト：キャラクターの項目が一番上に名前順で入る・同じパスの番号・フォルダの zip に入れない・同じ名前で除いたキャラクターと絵が無いパーツが結果に出る・依存なしは今のまま。

*   [x] タスク9: プロジェクトのzipのキャラクターの印と知らせ（`CanvasFileOperations`・`CanvasPalette` の zip の知らせ）
    *   **監査** : あり（知らせの形と印の当て方の変更）
    *   **対象ファイル** :
        *   `./js/edit/CanvasFileOperations.js` : 更新（`exportContainerZip`・依存の `characterMarks`・`FileNotice` の typedef・先頭の責務定義）
        *   `./js/palette/CanvasPalette.js` : 更新（`FILE_NOTICE_MESSAGES.zipIncomplete` と `FileNotice` の typedef だけ）
        *   `./test/edit/CanvasFileOperations.zip.test.js` : 更新
        *   `./test/palette/CanvasPalette.test.js` : 更新（`zipIncomplete` の文言のテストだけ）
    *   **作業内容** :
        *   設計7の `CanvasFileOperations.exportContainerZip` と `CanvasPalette` の項のとおり。2つの `FileNotice` の typedef をそろえて直す（同じタスクで直すのはこのため）。依存 `characterMarks` が無いときは今のままであることを JSDoc に書く。
        *   `CanvasFileOperations` の先頭の責務定義に、zipで保存の後に入れたキャラクターの印を注入の口で外すことを足す（3行以内のまま）。
        *   テスト：`CanvasFileOperations.zip`：入れたキャラクターだけ `characterMarks.markExported` に渡る・`downloaded` が偽・失敗では渡らない・`markExported` の例外は `console.warn` のみ・知らせの `blockedCharacters`・`missingParts` のキー（空ならキーなし）・依存なしは今のまま。`CanvasPalette`：設計13の `CanvasPalette`（zip の知らせ）の項（今の `undefined`・`'A'` の場合の期待を「その文を出さない（空の文）」に直し、キャラクターの2つの文の文言と「。」でつながる順を足す）。

*   [x] タスク10: キャラクターのファイル操作（`CharacterFileOperations`）
    *   **監査** : あり（新しい受理・処理中・知らせの持ち主）
    *   **対象ファイル** :
        *   `./js/edit/CharacterFileOperations.js` : 新規
        *   `./test/edit/CharacterFileOperations.test.js` : 新規
    *   **作業内容** :
        *   設計9のとおり作る。先頭の責務定義には、書き出しの受理・知らせ・印の当て方と表示同期用の合成した状態・変更通知に加えて、書き出しの処理中にキャラクターを開く・プロジェクトを切り替える操作を断る受け口（開く・切り替える手順と、ほかの受理は `CharacterLibrary`）を書く（3行以内のまま。設計9）。知らせの種類と形（`CharacterFileNotice` の typedef）・合成した状態の形（typedef。例：`CharacterFileOperationsState`。`CharacterPalette` の `CharacterPaletteState` はその写しであることを書く）・解除の契機・受理・プロジェクトのzipの知らせを写す決まり（前と同じオブジェクトなら写さない理由）をクラスの JSDoc に書く。
        *   キャラクターを開く受け口 `openCharacter(id)`（合成後の `busy` が真なら断る。理由と、ほかの受理は `CharacterLibrary` のままであることを JSDoc に書く）と、プロジェクトを切り替える受け口 `switchProject(projectId)`（`openCharacter` と同じ形。合成後の `busy` が真なら `characterLibrary.switchProject` を呼ばずに断り、ほかは渡して結果をそのまま返す。理由（`CharacterLibrary`・`CanvasLibrary` の切り替えの受理がファイル操作の処理中を見ないこと）と、合成した `canSwitchProject` がこの受理と同じ条件であることを JSDoc に書く）と、`characterLibrary`・`canvasFileOperations`・`marks` の `onChange` の購読（印の読み込みの終わり・`markExported` の後にも通知する）を、設計9のとおり作る。
        *   テスト：設計13の該当の項（`openCharacter`・`switchProject` の受け口を含む。`runExclusiveTask` の偽物は受理・不受理を切り替えられるもの。`marks` の偽物は `onChange` の購読者を呼べるもの）。

*   [x] タスク11: つなぎとメニュー（`main.js`・`CharacterMenuItemRules`・`MenuItemRules`）
    *   **監査** : あり（ファイルをまたぐ配線・メニューの規則）
    *   **対象ファイル** :
        *   `./js/main.js` : 更新
        *   `./js/core/CharacterMenuItemRules.js` : 更新
        *   `./js/core/MenuItemRules.js` : 更新（`exportProjectZip` の `title` と、`isCanvasManageLocked` の JSDoc だけ）
        *   `./test/core/CharacterMenuItemRules.test.js` : 更新
        *   `./test/core/MenuItemRules.test.js` : 更新（`title` を突き合わせていれば）
    *   **作業内容** :
        *   「main.js に足す行と理由」のうち、パレットと消去の確認を除く行を足す（import・`characterFiles`・`characterMarks`・3つの生成と `start()`・メニューの `commands`・`itemSource`）。8.2 の先頭のコメントの持ち主と生成の順に書き足す。
        *   設計10のとおりメニューの定義と押せる/押せないを直す（項目を足す手順の JSDoc に、キャラクターエディタだけの項目を `pickMenu` へそのまま置けることを書く）。`CharacterMenuItemRules` の先頭の責務定義と `CHARACTER_MENU_DEFINITIONS` の JSDoc（ファイルの並び・「新しく書く項目は`NEW_CHARACTER_ITEM`だけ」）を設計10のとおり直す。`MenuItemRules` は `exportProjectZip` の `title` と、`isCanvasManageLocked` の JSDoc の使い道の並びに `CharacterPalette` の📤を足す（設計10。判定は変えない）。
        *   テスト：ファイルのメニューの並び・2つの項目の押せる条件・`exportProjectZip` がキャラクターの側の処理中に押せないこと。

*   [x] タスク12: キャラクターパレットの📤・印・書き出しの知らせ（`CharacterPalette`・`index.html`・`main.js`）
    *   **監査** : あり（UI 部品と配線の変更）
    *   **対象ファイル** :
        *   `./js/palette/CharacterPalette.js` : 更新
        *   `./index.html` : 更新（`#character-file-notice` とパネルの説明コメント）
        *   `./js/main.js` : 更新（`onOpen`・`onSwitchProject`・`onExport`・描く元・描き直しとパネルの高さの測り直しの購読）
    *   **作業内容** :
        *   設計11のとおり（`zipIncomplete` の文はタスク9の `CanvasPalette` の文とそろえる。クラスの JSDoc の名前のボタン（開く）の受理の書き方も直す）。
        *   `onOpen`・`onSwitchProject` の行き先と描く元が替わって古くなる JSDoc を、設計11の最後の項のとおり直す（`onOpen`・`onSwitchProject` の行き先、「■ プロジェクトの一覧」の見出しの括弧と、項目の `disabled` の「（`CharacterLibrary.switchProject`の受理と同じ条件）」（:123 付近）の括弧書き、`CharacterPaletteState` の「（`CharacterLibrary.getState()`の戻り値）」と揃える相手（`CharacterFileOperations` の合成した状態の typedef の写しにする）、`loading`（:43 付近）・`busy`・`canSwitchProject`（:46 付近）の意味、「本クラスが直接読むのは…」の並びの `fileNotice`、`isManageLocked` とクラスの JSDoc の止める物の並びに📤）。
        *   `main.js` は「main.js に足す行と理由」のパレットの行（`onOpen` を `characterFileOperations.openCharacter(id)` に、`onSwitchProject` を `characterFileOperations.switchProject(id)` にする（どちらもタスク10の口）。`canvasLibrary.onChange` の描き直しは `syncCanvasNames` の購読より後に登録し、理由をコメントに書く。`characterSidePanelWiring.relayout()` の登録を `characterLibrary.onChange` から `characterFileOperations.onChange` へ移し（描き直しの登録より後）、書き出しの知らせの出し入れでも測り直す理由をコメントに書く）。テストは置かない（DOM。発注者のテストプレイ）。

*   [x] タスク13: 消去の確認にキャラクターを並べる（`CanvasPalette`・`main.js`）
    *   **監査** : あり（ファイルをまたぐ表示の変更）
    *   **対象ファイル** :
        *   `./js/palette/CanvasPalette.js` : 更新（`buildEraseUnexportedLead`・`confirmEraseSavedData` と JSDoc だけ）
        *   `./js/main.js` : 更新（`confirmErase` の1行とコメント）
        *   `./test/palette/CanvasPalette.test.js` : 更新
    *   **作業内容** :
        *   設計12のとおり。テスト：キャンバスだけ・キャラクターだけ・両方・上限を超える・0件。

*   [x] タスク14: JSDoc の記載漏れの確認と作業レポートの完成
    *   **監査** : なし（確認と記録のみ）
    *   **対象ファイル** :
        *   タスク1〜13で作った・変えた `.js`（直すのは漏れがあったときの JSDoc だけ）
        *   `./_log/res/261217_2044_RES_Phase19-05_Character_Export.md` : 更新
    *   **作業内容** :
        *   作った・変えた関数・クラス・メソッド・typedef の JSDoc の漏れと、先頭の責務定義が中身に合っているかを確かめる（`node tools/check-rules.js` の `jsdoc`・`header` も通す）。
        *   4章の各タスクの欄がそろっているかを確かめ、5章の懸念事項を整える。開発資料に影響が出る変更が「開発資料の更新予定」にそろっているかを確かめる（資料本体は直さない）。

*   [x] タスク15: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新
    *   **作業内容** :
        *   2章「開発資料の更新予定」（各タスクで足した分を含む）を、資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方だけ。ファイルの責務・決まり・手順・Phase の番号・経緯は書かない）。`import-rules` の表は変えない。

## 4. 詳細作業内容

### タスク1: キャンバスの JS の名前から先頭の `+`・`#` を除く決まりと、キャラクターファイルの名前・ダウンロード・zip のフォルダ名（`DocumentFileIO`）、`_hero.js` の例の直し
*   **作業内容** :
    *   `DocumentFileIO`：`CHARACTER_MODULE_FILE_PREFIX = '+'`（理由の JSDoc）、`LEADING_MARK_AND_SPACES`（`new RegExp('^[_#' + 定数 + '\\s]+', 'u')`。旧 `LEADING_UNDERSCORES_AND_SPACES` を改名）を追加。`toCharacterModuleFileName`・`downloadCharacterModule`・`toZipFolderName` を追加し、`toZipFileName` は `toZipFolderName` + `.zip` に変更。先頭の責務定義・クラスの JSDoc・`toFileBaseName`・`#toBaseName`・`toCanvasNameKey`・`toSpriteModuleFileName` 規則3と往復の説明・`toFolderName`・`#downloadBlob` の JSDoc を設計2のとおり直した。
    *   `CodeExporter.toModuleText` の JSDoc の例 `// _hero.js` を `// +hero.js` に変更（1行のみ）。
    *   テスト：`DocumentFileIO.test.js` に `+`・`#` の除去、`toZipFolderName`・`toZipFileName` の一致、`toCharacterModuleFileName`、`toCanvasNameKey` の `+`・`#` を追加。`CodeExporter.assembly.test.js` は `_hero` を `+hero` に変更。`node --test` fail 0、`node tools/check-rules.js` 合格。

### タスク2: キャラクターファイルの形式と組み立て（`CharacterModuleExporter`）と、書き足す所の一覧の JSDoc
*   **作業内容** :
    *   `js/io/CharacterModuleExporter.js` を新規作成（何も import しない）。定数 `CHARACTER_MODULE_FORMAT`・`CHARACTER_MODULE_FORMAT_VERSION`（JSDoc に版の基準・知らないキー・版を上げる手順・キー/変換を足すときに直す所）・宣言の開始/終わり・先頭コメント・`SPRITES` のコメント・描く/外枠のテキスト `BODY_SOURCE`（設計0(1)の全文）。typedef `CharacterModulePart`。`static toModuleText({ parts })` と `static #toDataPart`（キーの並びの持ち主）。`import` の文字列は `%`→`%25`、`#`→`%23` の順で符号化（内部関数 `encodeImportFileName`）。テキストから取り出す口は作らず。
    *   `js/core/CharacterPartRules.js` の `computePartTransform` の JSDoc の書き足す所に `io/CharacterModuleExporter` の `#toDataPart` と描く/外枠のテキストを足した。`js/io/CharacterSerializer.js` の `CHARACTER_FORMAT_VERSION` の JSDoc の「パーツの値のキーを足す手順」に、キャラクターファイルへ書くか決める手順を足した。
    *   テスト：`test/io/CharacterModuleExporter.test.js`（形・import の並びと符号化・キーの順と値・名前の扱い・宣言の行を取り出して `JSON.parse`・引数を書き換えない・生成テキストの禁止事項）、`test/io/CharacterModuleExporter.import.test.js`（一時フォルダで実 import。描く順と `translate`→`rotate`→`scale` の引数・`save`/`restore` の数・例外時の `restore` と投げ直し・`toPartWorldPoint` との一致・特殊な名前の import・隠した/絵が無いパーツ・2回使いで import 1回・`bounds` が `transformPartBounds` の和と一致・差し替えで広がる・`bounds` 無し/不正は `spriteBounds`・`null` は足さない・空は `null`・`CodeExporter` のスプライトを部品として描く）。`node --test`（fail 0）、`node tools/check-rules.js`（0件）合格。

### タスク3: キャラクターの書き出していない変更の印（`CharacterMarkRules`・`CharacterExportMarks`）と、保存先の控え・プロジェクトの記録の照会の口
*   **作業内容** :
    *   `js/edit/CharacterMarkRules.js`（新規・何も import しない）：`toExportFingerprint`・`readExportedFingerprints`・`isCharacterUnexported`・`listUnexportedCharacters`。中身で比べる理由と表の形を JSDoc に書いた。
    *   `js/edit/CharacterExportMarks.js`（新規・import は `CharacterMarkRules` だけ）：`start`・`listUnexportedIds`・`listUnexportedCharacters`・`markExported`・`onChange`。クラスの JSDoc に控えの置き場所・書き込みの失敗の扱い・絞り込みを書いた。
    *   `js/io/CharacterStorage.js`：`meta` のキー `exportedCharacterMarks`（`STORAGE_CONFIG.exportedMarksKey`）、`getExportedCharacterMarks`・`setExportedCharacterMarks`。版は上げず、責務定義・`STORAGE_CONFIG` の JSDoc を直した。
    *   `js/edit/CharacterLibrary.js`：`listProjectDocuments(projectId)` と、クラスの JSDoc の1行。
    *   テスト：`CharacterMarkRules.test.js`・`CharacterExportMarks.test.js`（新規）、`CharacterLibrary.documents.test.js`（`listProjectDocuments` を追加）。`node --test`（fail 0）、`node tools/check-rules.js`（0件）合格。`main.js` にはつないでいない。

### タスク4: 書き出しの規則（`CharacterExportRules`）
*   **作業内容** :
    *   `js/edit/CharacterExportRules.js`（新規・何も import しない）：`planCharacterCanvases`・`assembleCharacterModuleParts`・`planProjectCharacters`（設計5のとおり）。typedef（`ExportCanvasInfo`・`ExportPartInfo`・`CharacterCanvasPlan`・`AssembledCharacterParts`・`ProjectCharacterPlan`）と JSDoc を書いた。
    *   テスト：`test/edit/CharacterExportRules.test.js`（2回使い・`includeHidden` の有無・一覧に無いキャンバス・名前が同じになる2つ・絵が無いパーツの名前（`null` のとき）・`canvasName`・引数を書き換えない）。`node --test`（fail 0）、`node tools/check-rules.js`（0件）合格。

### タスク5: スプライトの組み立ての口と処理中の口（`CanvasFileOperations`）
*   **作業内容** :
    *   `js/edit/CanvasFileOperations.js`：インスタンスメソッド `buildSpriteModule(items)`（`{text, bounds}`。実体は private static `#buildSpriteModule`＝`serialize` 1回＋`CodeExporter.toModuleText`）と `async runExclusiveTask(task)`（受理＝合成後の `loading`・`busy` が偽 → `#isProcessing` 真・通知 → `task()` を同期区間で呼んで待つ → `finally` で偽・通知。不受理は `{accepted:false, value:undefined}`。`#notice` に触れない）を追加。`#toModuleText` は `#buildSpriteModule(items).text` を返す形に変更（出力・zip の働きは同じ）。クラスの JSDoc の「■ 読み取り…中の扱い」にキャラクターの書き出しの処理中を、「■ スプライトのJSの組み立て」の節を追加。先頭の責務定義に両口を足した（`check-rules` の「5行目までに閉じる」に合わせ、行を詰めて5行のまま）。
    *   テスト：`test/edit/CanvasFileOperations.exclusive.test.js`（新規。`buildSpriteModule` の text・bounds・図形0個・状態に触れない／`runExclusiveTask` の受理・`busy`・通知2回・同期区間・不受理・知らせ不変・reject の投げ直しと処理中の復帰）。`node --test`（fail 0）、`node tools/check-rules.js`（0件）合格。

### タスク6: zip の中のキャラクターの項目の一覧（`CanvasZipRules`）
*   **作業内容** :
    *   `CanvasZipEntry` の typedef に `'character'` を足し、先頭の責務定義をキャラクターファイルの項目を含む形（3行以内）に直した。
    *   `listCanvasZipEntries` に任意の `characters`（既定は空）・`toCharacterFileName` を足した。キャンバスの項目の後ろに、入れ物の接頭辞の直下（プロジェクトは ''）へ並びのまま出し、同じパスはキャンバスと同じ番号の付け方（使われているパスの集合は共有）。`characters` が無い・空のときは今と同じ並び。
    *   番号を付ける処理（最後の `.` の前に ` (2)`…）を非公開の `makeFreeFilePath` に切り出し、キャンバス・キャラクターで共有した（キャンバスの挙動は変わらない）。
    *   `listCharacterSetZipEntries` を新規に足した（包みのフォルダ → キャラクターファイル → キャンバスの順。番号は付けない前提と理由を JSDoc に記載。引数は書き換えない）。何も import していない。
    *   テスト：`CanvasZipRules.test.js` に、キャラクターの項目（並び・番号・フォルダの zip・`characters` 無しで同じ並び・引数を書き換えない）と `listCharacterSetZipEntries` を足した。`node --test` fail 0、`check-rules` 合格。

### タスク7: 書き出しの手順（`CharacterExporter`）
*   **作業内容** :
    *   `js/edit/CharacterExporter.js`（新規。import は `CharacterExportRules`・`CanvasZipRules` の `classifyStoredCanvas`・`listCharacterSetZipEntries` だけ）：`exportCharacter`・`exportCharacterSet`・`planProject`（同期）・`buildProjectFiles`。押した時点で取る物と理由をクラスの JSDoc に書いた。一式のパスは `listCharacterSetZipEntries` の項目を使い自分で組み立てない。キャンバスは1つにつき1回、開いているキャンバスは `readCanvasDocument` を使わず `buildSpriteModule` で同期区間に組み立てる。`'unreadable'` は入れず、`'partial'` は入れて `incompleteCanvasNames` に出す。
    *   `js/edit/CanvasLibrary.js`：クラスの JSDoc「■ 読むだけの照会」の使い手の1行だけ（`CanvasZipExporter`・`CanvasArtCache`・`CharacterExporter`。呼び出し元を検索して確認）。コードは変えていない。
    *   テスト：`test/edit/CharacterExporter.test.js`（キャラクターだけ・一式の中身の一覧とパス・隠したパーツのキャンバスを入れる・使わないキャンバスを入れない・同じ名前で書き出さない・絵が無い／一部だけ読めた・開いているキャンバスは同期区間で組み立てて読まない・1回だけ読む・`planProject`／`buildProjectFiles`・引数を書き換えない）。`node --test`（fail 0）、`node tools/check-rules.js`（0件）合格。

### タスク8: プロジェクトのzipにキャラクターファイルを入れる手順（`CanvasZipExporter`）
*   **作業内容** :
    *   `js/edit/CanvasZipExporter.js`：任意の依存 `characterFiles`（`planProject`・`buildProjectFiles`）を足した。入れ物がプロジェクトで `characterFiles` があるときだけ、最初の `await` の前に `planProject({projectId: containerId, openCanvas})` を取り、`included` を `listCanvasZipEntries` の `characters`・`toCharacterFileName`（`fileIO.toCharacterModuleFileName`）へ渡す。`'character'` の項目は内容を空にして並びのまま入れ、キャンバスの読み込みの後（入れるキャラクターが1件以上のときだけ）`buildProjectFiles` を待って内容を当てる。結果に `exportedCharacters`（入れた記録。zip の並び）・`blockedCharacters`・`missingParts` を足した（`describeContainer` が `null`・フォルダの zip・依存なしは空）。クラス・結果の JSDoc に手順と「依存なし・フォルダは今のまま」を書き、先頭の責務定義を直した（3行以内・import は `CanvasZipRules` だけのまま）。
    *   テスト：`test/edit/CanvasZipExporter.test.js`（既存の結果の期待に空の3項目を足し、`characterFiles` の偽でキャラクターの項目の並び・plan と build の順・番号・除いたキャラクター・フォルダの zip・0件・build の例外を足した）。`node --test`（fail 0）、`node tools/check-rules.js`（0件）合格。

### タスク9: プロジェクトのzipのキャラクターの印と知らせ（`CanvasFileOperations`・`CanvasPalette` の zip の知らせ）
*   **作業内容** :
    *   `js/edit/CanvasFileOperations.js`：任意の依存 `characterMarks`（`markExported`）を足した。`exportContainerZip` は `downloaded` が真のとき `characterMarks.markExported(result.exportedCharacters)`（配列でなければ空）を呼ぶ（私的メソッド `#markCharactersExported`。例外は `console.warn` のみ。依存なしは呼ばず今のまま）。知らせ `zipIncomplete` は `incompleteNames`・`blockedCharacters`・`missingParts` のどれかが空でないとき出し、`blockedCharacters`・`missingParts` は空でないときだけキーを持つ。`FileNotice` の typedef・クラスの JSDoc（■ zipで保存の手順4）・先頭の責務定義（3行のまま）を直した。
    *   `js/palette/CanvasPalette.js`：`FILE_NOTICE_MESSAGES.zipIncomplete` を新しい関数 `buildZipIncompleteMessage` へ（キャンバス → 除いたキャラクター → 絵が無いパーツの空でない文を「。」でつなぐ。どれも無ければ空の文）。補助の `joinZipNoticeCharacters`（「キャラクター名（名前、…）」を「、」でつなぐ）を足し、`FileNotice` の typedef をそろえた。
    *   テスト：`test/edit/CanvasFileOperations.zip.test.js`（印の渡し方・偽・失敗・例外・知らせのキー・依存なし）、`test/palette/CanvasPalette.test.js`（`undefined`・`'A'` を空の文に直し、キャラクターの2つの文と「。」の順を足した）。`node --test`（fail 0）、`node tools/check-rules.js`（0件）合格。

### タスク10: キャラクターのファイル操作（`CharacterFileOperations`）
*   **作業内容** :
    *   `js/edit/CharacterFileOperations.js`（新規・何も import しない）：typedef `CharacterFileNotice`・`CharacterFileOperationsState`（形の持ち主）。`getState`（`characterLibrary` の状態に `busy`・`canSwitchProject`・`characters[].unexported`・`fileNotice` を合成）、`onChange`、`openCharacter`・`switchProject`（合成後の `busy` が真なら呼ばず `false`、偽なら結果をそのまま返す）、`exportCharacter(id)`・`exportOpenCharacter()`・`exportCharacterSet()`・`exportProjectZip()`。書き出しの受理は合成後の `loading`・`busy` が偽のときだけ（受理したら知らせを消し、`runExclusiveTask` の中の同期区間で `openCanvas`（一式は `captureExportPoint` も）を取って手順を呼ぶ）。`downloaded` なら `marks.markExported([exportedRecord])`（一式はさらに `canvasLibrary.markExported`）。知らせ：`characterExportBlocked`・`characterExportIncomplete`・`characterExportFailed`、プロジェクトのzipは前後で別のオブジェクトの `zipIncomplete`・`zipExportFailed` だけ写す。`characterLibrary`・`canvasFileOperations`・`marks` の `onChange` を購読して中継し、開いているキャラクターが替わると知らせを消す。受理・知らせ・印・写しの決まりはクラスの JSDoc に書いた。
    *   テスト：`test/edit/CharacterFileOperations.test.js`（状態の合成・受け口・キャラクターだけ・一式・プロジェクトのzipの写し・知らせを消す契機・通知）。`node --test`（fail 0）、`node tools/check-rules.js`（0件）合格。`main.js` にはまだつないでいない。

### タスク11: つなぎとメニュー（`main.js`・`CharacterMenuItemRules`・`MenuItemRules`）
*   **作業内容** :
    *   `js/main.js`：import 4行（`CharacterModuleExporter`・`CharacterExporter`・`CharacterFileOperations`・`CharacterExportMarks`）。`CanvasZipExporter` に `characterFiles`（`characterExporter.planProject`・`buildProjectFiles` を呼ぶ2関数）、`CanvasFileOperations` に `characterMarks`（`characterExportMarks.markExported` を呼ぶ関数）を足した（どちらも後で宣言される物を、起動後にだけ呼ぶ形）。8.2 の `characterLibrary` の生成の直後に `characterExportMarks`・`characterExporter`・`characterFileOperations` を生成し、先頭のコメント（持ち主・生成の順・起動の読み込み）を書き足した。`characterExportMarks.start()` は `characterLibrary.start()` の直後。キャラクターのメニューの `commands` に `exportCharacter`（`exportOpenCharacter`）・`exportCharacterSet`・`exportProjectZip`（`characterFileOperations`）を足し、`itemSource` の `characterState` を `characterFileOperations.getState()`（`openCharacterId` も渡す）に、`onChange` の購読を `characterLibrary.onChange` から `characterFileOperations.onChange` に替えた。パレット・消去の確認・パネルの測り直しは触っていない（タスク12・13）。
    *   `js/core/CharacterMenuItemRules.js`：`EXPORT_CHARACTER_ITEM`・`EXPORT_CHARACTER_SET_ITEM` を足し、`pickMenu` が項目の定義（`kind: 'item'`）をそのまま受けるようにした（`withNewCharacterFirst` は不要になり削除）。ファイルのメニューは 新規キャラクター・区切り・出力（JS）・出力（キャラクター一式・zip）・開いているプロジェクトをzipで保存する・区切り・保存データをすべて消去する。押せる条件：2つは `characterState` が `isListLocked` でなく `openCharacterId` が空でない文字列、`exportProjectZip` は共通の判定に加えて `characterState` が `isListLocked` でない。先頭の責務定義・`CHARACTER_MENU_DEFINITIONS` の JSDoc（並び・新しく書く3項目・手順1）・`resolveCharacterMenuItemStates` の JSDoc・facts の型を直した。`ItemListRules.isListLocked` を import に足した（`core/` どうし）。
    *   `js/core/MenuItemRules.js`：`exportProjectZip` の `title` にキャラクターファイルの文を足し、`isCanvasManageLocked` の JSDoc の使い道に `CharacterPalette` の行の📤を足した（判定は変えない）。
    *   テスト：`test/core/CharacterMenuItemRules.test.js`（並び・2項目の定義・押せる条件・`exportProjectZip` がキャラクターの側の処理中・読み込み中に押せないこと）。`MenuItemRules.test.js` は `title` が文字列かだけを見ているため変更なし。`node --test`（fail 0）、`node tools/check-rules.js`（0件）合格。

### タスク12: キャラクターパレットの📤・印・書き出しの知らせ（`CharacterPalette`・`index.html`・`main.js`）
*   **作業内容** :
    *   `js/palette/CharacterPalette.js`：行を［名前］［📤］［🗑］にした（📤は `data-action="export"`・`canvas-row-export`・`title`「JS（.js）で書き出す」・`isManageLocked` で `disabled`・押すと `onExport(id)`（戻り値は待たない）。📤の上の押下は名前の欄の判定に入れない）。`character.unexported` が真なら名前のボタンの文字を `'*' + 名前`・クラス `is-unexported`（`title` は名前のまま）。`#character-file-notice` の表示（`FILE_NOTICE_MESSAGES`：`characterExportBlocked`・`characterExportIncomplete`・`characterExportFailed`・`zipExportFailed`・`zipIncomplete`。`zipIncomplete`・`zipExportFailed` は `CanvasPalette` と同じ文で、両方の JSDoc に「揃えること」を書いた）。コンストラクタに `onExport`（必須）と `#character-file-notice`（必須の要素）を足した。JSDoc を設計11のとおり直した（`onOpen`・`onSwitchProject` の行き先、プロジェクトの一覧の見出しと `disabled` の括弧、`CharacterPaletteState` の写しの元と `loading`・`busy`・`canSwitchProject` の意味と `fileNotice`・`unexported`、`FileNotice` の typedef を足した、`isManageLocked` と止める物の並びに📤、名前のボタン（開く）の受理の書き方、先頭の責務定義）。
    *   `index.html`：`#character-file-notice`（`canvas-notice`・`hidden`）を `#character-name-notice` の後ろに足し、パネルの説明コメントを直した。
    *   `js/main.js`：`onOpen` を `characterFileOperations.openCharacter`、`onSwitchProject` を `characterFileOperations.switchProject`、`onExport` を `characterFileOperations.exportCharacter` に。描く元を `characterFileOperations.getState()` にし、`characterFileOperations.onChange`・`canvasLibrary.onChange`（`syncCanvasNames` の購読より後）・`characterPartEditor.onChange` で描き直す（理由はコメント）。`characterSidePanelWiring.relayout()` の登録を `characterLibrary.onChange` から `characterFileOperations.onChange`（描き直しの登録より後）へ移した（理由はコメント）。
    *   テストは置かない（DOM。発注者のテストプレイ）。`node --test`（fail 0）、`node tools/check-rules.js`（0件）合格。

### タスク13: 消去の確認にキャラクターを並べる（`CanvasPalette`・`main.js`）
*   **作業内容** :
    *   `js/palette/CanvasPalette.js`：`buildEraseUnexportedLead(unexported, unexportedCharacters)` がキャンバスの段・キャラクターの段（1件以上ある段だけ。「編集後に書き出していないキャラクターがあります（n個）。」・「プロジェクト名 / キャラクター名」・「ほかm個」。上限10個）を `\n` でつなぐ形にした（段の行は内部関数 `buildEraseUnexportedSection` で共通化）。`confirmEraseSavedData(unexported, unexportedCharacters)` と JSDoc（クラスの説明・メソッド・戻り値の型）を直した。
    *   `js/main.js`：`confirmErase` に `characterExportMarks.listUnexportedCharacters()` を足し、コメントを直した。
    *   テスト：`test/palette/CanvasPalette.test.js` にキャラクターだけ・両方・上限超え（12件）・0件・不正な引数・`confirmEraseSavedData` の先頭への足し方を追加。`node --test`（fail 0）、`node tools/check-rules.js`（0件）合格。

### タスク14: JSDoc の記載漏れの確認と作業レポートの完成
*   **作業内容** :
    *   タスク1〜13で作った・変えた `.js`（`git log` の変更ファイル一覧の `js/` 配下21本）について、`node tools/check-rules.js`（`jsdoc`・`header` を含む。違反 0 件）と `node --test`（7696件・fail 0）が通ることを確かめた。ソースは変えていない（JSDoc の漏れの指摘が出なかったため）。
    *   4章のタスク1〜13の欄がそろっていることを確かめた。2章「開発資料の更新予定」に、`CharacterFileOperations`・`CharacterExporter` の責務の持ち主の行を追記した（タスク8・10の懸念事項の確認事項への対応）。資料本体は変えていない。

### タスク15: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **作業内容** :
    *   2章「開発資料の更新予定」の全項目を `PROJECT_ARCHITECTURE.md` へ反映した（1章の `io/` の行・`edit/` 内の import の形（`CharacterExporter`・`CharacterExportMarks`）、2章の責務の持ち主の新規5行（キャラクターファイルの形式・`CharacterFileOperations`・`CharacterExporter`・`CharacterExportMarks`・処理中）と名前の頭の印の行、既存の2行（zip のパスの一覧・パーツの変換の式）への追記、3章の書き足す手順・自動テストの例外・書き出し形式の定義）。`import-rules` の表は変えていない。経緯・Phase 番号は書いていない。

### 通しの監査の修正
*   **作業内容** :
    *   `PROJECT_ARCHITECTURE.md` の `CharacterFileOperations` の責務の持ち主の行を、実装と同じ範囲（書き出しの受理と、書き出しの処理中に開く・切り替えを断る受け口。ほかの受理は `CharacterLibrary`）に直した。
    *   キャラクターファイルの形の行の「（定義はこのファイルが正）」を消した（3章の書き出し形式の定義と重複のため）。
    *   処理中の行に、処理中の持ち主が `CanvasFileOperations` であることと、`CharacterFileOperations` の処理中は合成後の `busy` に足すだけであることを加えた。
    *   `js/io/CharacterModuleExporter.js` のコメント2か所から「次の作業の「開く」」の言い方を除き、今の形だけの文にした（意味は変えていない）。
    *   `node --test`・`node tools/check-rules.js` 合格。
    *   diff 監査の指摘で、処理中の行の括弧の中から「書き出し・読み込みを互いに断る処理中の持ち主は `CanvasFileOperations`。」を消した（同じ行の冒頭との重複のため）。`node tools/check-rules.js` 合格。

### テストプレイ
*   2026-12-17、発注者がテストプレイを行い、OKの回答（テストプレイ後の修正なし）。

## 5. 懸念事項・要確認ポイント
*   **キャラクターの印の決め方（採用した設計）**：キャンバスの印は取り消しの履歴の識別（`getStateToken`）で決めるが、キャラクターは「書き出したときの名前と中身の控え」と今を比べる形にする（設計8。理由もそこ）。REQ 要件6の付く・外れる条件（中身が変わる・名前を変える・新しく作る・前からあるキャラクター・取り消して書き出した時点に戻る・キャンバスの名前を変える・絵を直しただけでは付かない・開き直しても残る）はすべて満たすので、この設計のままとする。キャンバスと違い、手で元の値へ戻した・名前を元へ戻したときにも印が外れる。
*   **取り出しの口（持ち越し）**：キャラクターファイルのテキストからデータを取り出す口は、この作業では作らない（今の呼び出し元がテストだけになり、REQ の「テストのためにソースを変えない」とぶつかるため）。要件8の「データをテキストから取り出せること」は、テストの中で `const characterData = ` の行を取り出して `JSON.parse` して確かめる。取り出しの口は次の作業（開く）で、形式の持ち主の `js/io/CharacterModuleExporter.js` に作る（`CodeExporter.extractSpriteDataText` と同じ並び）。
*   **プロジェクトのzipの読み込みが2回**：プロジェクトのzipでは、キャンバスの JS の組み立て（今の `CanvasZipExporter`）とキャラクターの外枠のための読み込み（`CharacterExporter`）で、同じキャンバスの記録を2回読む（手順を分け、今の zip の手順と注入の形を変えないため。中身は処理中に変わらないので結果は同じ）。
*   **キャラクターエディタからのプロジェクトのzipの知らせ**：処理と知らせの持ち主は `CanvasFileOperations` のまま、キャラクターのパネルへは知らせを写す（設計9）。ベクターエディタへ戻ると、同じ知らせが `#canvas-file-notice` にも残る。`zipIncomplete`・`zipExportFailed` の文は `CanvasPalette` と `CharacterPalette` に二重に持つ（パレットは何も import できないため。両方の JSDoc に「揃えること」を書く）。
*   **知らせの文**：同じ名前・絵が無いパーツの、プロジェクトのzipでの文の形（キャラクター名の後ろに括弧で名前を並べる）は、REQ の文を元にこちらで決めた。
*   **前からある同じ名前のキャラクター**：`+hero` と `hero` のような前からある組は、プロジェクトのzipでは ` (2)` の番号で両方入る。キャラクターだけ・一式は、それぞれのキャラクターの名前のファイルで書き出す（同じ名前のファイルになる）。
*   **他のプロジェクトのキャンバスを使うパーツ**：パーツの元のキャンバスが別のプロジェクトにあっても、一覧にあれば描くパーツとして `import` する（プロジェクトのzipでは、そのキャンバスの JS は入らない。プロジェクトのzipのキャラクターファイルは、もともとそのままではゲームで読めない控え）。
*   **外枠の大きさが0**：パーツの外枠の和の幅・高さが0になる絵（エンジンの `CanvasCache.create` が受けない）は、スプライトの `bounds` と同じく、そのままの値を返す。
*   **`+hero.js` を開く・落とす**：今のエディタでキャラクターファイル・一式のフォルダを開く・落とすと、`+hero.js` は読めないファイルとして知らされる（開くのは次の作業）。
*   **関係する範囲の外で読んだ物**：`js/core/ItemListRules.js` の `isListLocked`（メニューの押せる条件）、`js/core/EditorModeRules.js` の `canSwitchEditorMode`（書き出しの処理中にモードを切り替えない確かめ）、`js/wiring/MenuBarWiring.js` の `commands` の検査（項目を足すタスクで `main.js` の `commands` を同時に足す分け方のため）、`js/io/SpriteSerializer.js` の `SpriteData` の JSDoc（`bounds` の約束）、`js/core/CanvasArtCache.js` の `readCanvasDocument` の依存の JSDoc（`CanvasLibrary` の読むだけの照会の使い手の確かめ）、`asset/sprite/ICONS.md` の `list-export`・`list-delete` の行（持ち越しの確かめ）。どれも読むだけで変えない（`isListLocked` は `CharacterMenuItemRules` から使ってよい。`core/` の規則どうし）。
*   **（タスク2）描く/外枠のテキストの書き方**：`BODY_SOURCE` は `CodeExporter` の `DRAW_SOURCE` と同じ行の配列だが、本文に単一引用符があるため各行を二重引用符の文字列で書いた。生成テキストは設計0(1)の全文と同じ並び（`import` の行は先頭コメントの直後、無いときは空行）。`toModuleText` は `spriteBounds` を `spriteFileName` が `null` のとき必ず `null` にする（描かないパーツに外枠を残さない）。`part.name` が `undefined` のときは `null` にする（`CharacterPart` は `null` を持つので通常は起きない）。
*   **書き出しの処理中のキャラクターを開く**：一覧の名前のボタンは処理中も押せる見た目のまま（`isManageLocked` で止めない今の決まりを変えない）で、押すと `CharacterFileOperations.openCharacter` が断る（設計9）。ボタンを押せなくする形は、名前のボタンに新しい判定を足すことになり、パレットが判定を持たない決まりとぶつかるため採らなかった。
*   **書き出しの処理中のプロジェクトの切り替え**：今の実コードでは、パレットの▾の `onSwitchProject` は `main.js` で `characterLibrary.switchProject(id)` へ直接つながり、`CharacterLibrary.switchProject` の受理（`#canAcceptProjectSwitch`）も、その先の `CanvasLibrary.switchProject` の受理（`#canAcceptOperation`）も、`CanvasFileOperations` の処理中を見ない（確かめた）。そのため表示（合成した `canSwitchProject` による `disabled`）だけでなく、開く操作と同じ形の受け口 `CharacterFileOperations.switchProject` を足して断る（設計9）。ベクターエディタの▾（`canvasLibrary.switchProject` へ直接つながる）は、この作業の範囲の外なので変えない。
*   **アイコンの一覧（持ち越し）**：`asset/sprite/ICONS.md` の `list-export` の「出る所」に、キャラクターの一覧の行が載らない（`list-delete` の行も、すでにキャラクターの行が載っていない）。REQ の範囲の外なので、この作業では変えない。次に一覧を直す作業で、両方の行をそろえて足す。
*   **前提の確かめ**：REQ の【前提】の「前の作業でできている前提のもの」は、今の実装と食い違いは見つからなかった。
*   **（タスク1）名前の規則の変更の影響**：先頭の `+`・`#` を除く決まりは `toCanvasNameKey` にも及ぶため、前からある `+hero` と `hero` のキャンバス名は同じ名前として比べられる（既存のキャンバスの名前は変えない。エディタの中の名前はそのまま）。正規表現の定数は `LEADING_UNDERSCORES_AND_SPACES` から `LEADING_MARK_AND_SPACES` に改名した（`DocumentFileIO` の中だけで参照）。開発資料への影響は、2章の更新予定の「キャラクターファイルの名前の頭の印」の行のとおり。
*   **（タスク3）読み込み前の書き込み**：`CharacterExportMarks.markExported` が `start()` の終わりより前に呼ばれたときは、保存先の控えを消さないよう、メモリにだけ控え、読み込みの終わりに保存先の控えと合わせて1回書く（設計8の「書き込みは待たず」の範囲の補い）。控えの絞り込みは、一覧の `listDocuments` の識別子に今回の記録の識別子を足した物で行う（一覧の読み込み中に空になって全部消えるのを防ぐため）。
*   **（タスク3）印の再計算**：`listUnexportedIds()` は呼ぶたびに全記録の指紋を JSON 化して比べる（キャラクターの中身は小さい前提）。一覧が大きくなる・描き直しが多い場合は、結果の使い回しを検討する。`main.js` にはまだつないでいない（タスク10以降）ので、画面での目視確認は不要。
*   **（タスク4）絵の有無の判定**：`assembleCharacterModuleParts` は、表示するパーツで元のキャンバスが一覧にあり `sprites` に識別子がある物だけを描く物にする（一覧に無いキャンバスが `sprites` にあっても描かない）。`bounds` が `undefined` なら `null`。`planProjectCharacters` は `document.parts` が配列でない記録を空のパーツとして扱い、`included` に入れる。
*   **（タスク7）開いているキャンバスの同期**：`exportCharacter`・`exportCharacterSet` は `async` 関数の先頭からの同期の部分（最初の `await` の前）で、記録・一覧・計画・開いているキャンバスのスプライトを取る。最初の `readCanvasDocument` の呼び出し自体も同じ同期区間で始まる（`await` の前に呼ばれる）ので、テストは「ログの先頭が `build:` であること」で確かめている。呼ぶ側（タスク10）は `runExclusiveTask` の中の同期区間でこれらを呼ぶこと。
*   **（タスク7）`exportedRecord`**：記録が見つかれば、書き出せずに終わったとき（同じ名前のキャンバスあり）も返す（`downloaded` が偽なら印は変えない、は呼ぶ側の決まり）。
*   **（タスク7）一式の zip の中身**：読めなかった（`'unreadable'`）キャンバスは zip に入れない。キャラクターファイルは、表示するパーツの絵が読めなかったときその分を描かない印（`sprite: null`）にし、`missingPartNames` に出す。隠したパーツのキャンバスが読めなかったときは `incompleteCanvasNames` にだけ出る。
*   **（タスク8）`exportedCharacters` の中身**：入れ物がプロジェクトでキャラクターが0件のとき `buildProjectFiles` は呼ばず、`missingParts` は空。タスク9の `markExported` へは `exportedCharacters`（`{id, name, document}`）をそのまま渡せる。`PROJECT_ARCHITECTURE.md` への影響は今のところ無し（`CanvasZipExporter` の責務の一文に「キャラクターファイルの追加」が増えた点のみ、タスク15で確認）。
*   **（タスク9）知らせの並べ方**：設計1の表は上限の対象を「名前」としか書いていないため、`〈キャラクター名〉（〈名前、…〉）` の括弧の中の名前の並びも、キャラクターの並びも、それぞれ5個まで（超えた分は「、ほかn個」）にした。キャラクターの並びの上限が意図と違う場合は `joinZipNoticeCharacters` を直す。目視：キャラクターのいるプロジェクトのzipで、同じ名前のキャンバスがある・絵が無いパーツがあるときの知らせの文。`main.js` への `characterMarks` の注入は後続のタスクで行う（今は未注入＝今のまま）。`PROJECT_ARCHITECTURE.md` への影響は無し。
*   **（タスク10）印を当てる前の `loading` の再確認**：`CharacterExportMarks.markExported` は一覧（`listDocuments()`）が空のとき（`CharacterLibrary` の読み込み中）に呼ぶと渡した記録以外の控えが消えるため、受理の条件（合成後の `loading` が偽）に加え、書き出しの後で印を当てる直前にも `loading` を確かめ、真なら当てない（印が付いたままになる側に倒す。設計9にない補い）。`characterLibrary.getState().loading` は `CanvasLibrary` の読み込み中も含む。
*   **（タスク10）自分の処理中**：`CharacterFileOperations` は自分の `#isProcessing`（合成後の `busy` の一部）を書き出しの受理から終わりまで真にする。`runExclusiveTask` の中の `canvasFileOperations` の処理中とは別で、`exportProjectZip` では `canvasFileOperations` が自分の処理中を持つ間も自分の分が重なる。通知は処理中の出し入れのたびに出るので、タスク11・12の描き直しは複数回呼ばれる。
*   **（タスク10）知らせの形**：`characterExportIncomplete` は `missingPartNames` と `canvasNames`（一式の `incompleteCanvasNames`。キャラクターだけは空）を両方持つ。`zipIncomplete` の写しは `canvasNames`（常に配列）・`blockedCharacters`・`missingParts`（空ならキーなし）だけ。目視確認はタスク12以降（画面につなぐため）。開発資料への影響は今のところ無し（`CharacterFileOperations` の新設はタスク15で責務の持ち主の行を確認）。
*   **（タスク11）つなぎ**：パレットはまだ `characterLibrary` の状態・`onOpen`・`onSwitchProject` のままなので、書き出しの処理中の開く・切り替えの断りと📤・印はタスク12で効く。メニューの `exportProjectZip`（キャラクターの側）は `characterFileOperations.exportProjectZip` を呼ぶ。目視確認：キャラクターエディタの「ファイル」の並び・開いているキャラクターが無いとき出力2つが灰色・書き出しの処理中に `exportProjectZip` が灰色になること、プロジェクトのzipの一番上にキャラクターファイルが入ること。ベクターエディタの `exportProjectZip` の `title` も長くなった（共通の項目のため）。
*   **（タスク12）知らせの並び**：`characterExportIncomplete` は「絵が無いパーツ」→「読めなかったキャンバス（一式のみ。文は `zipIncomplete` と同じ）」の順に「。」でつないだ。`characterExportBlocked` の名前の並びも5個まで（「、ほかn個」）。目視確認：📤の行・書き出していない変更の `*` と書き出し後に外れること・書き出しの処理中に📤と＋・🗑が灰色になり名前のボタン・▾の項目を押しても切り替わらないこと・知らせの出し入れでパネルの高さが合うこと・キャンバスの名前を変えたとき開いていないキャラクターの `*` が付くこと。開発資料への影響は今のところ無し（`CharacterPalette` の責務は既存の「DOM 操作」の範囲）。
*   **（タスク15）開発資料の反映**：書き出し形式の定義の行は、エンジンの資料は変えず、本資料の「正」の記述にキャラクターファイルを足しただけ。目視確認：`PROJECT_ARCHITECTURE.md` の2章の新しい行の並び（`CharacterModuleExporter` の行は `CharacterSerializer` の行の直後）。
