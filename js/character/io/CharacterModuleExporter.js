/**
 * 責務: キャラクターファイル（ESモジュール）の形式（識別子・版・データのキー・JSの形・importの文字列の書き方）の定義と、テキストの組み立て、テキストからデータを取り出して読むこと（JSは実行しない）を担う。
 * DOMに依存せず、importは`core/CharacterAnchorNameRules`だけ。キャラクターの中身・キャンバス・ファイル名の決まりは知らない（引数で受ける）。
 */

import { isValidCharacterAnchorName, hasCharacterAnchorName } from '../core/CharacterAnchorNameRules.js';

/**
 * キャラクターファイルの形式の識別子。データの`format`に書く
 * （スプライトの`'oz-vector-editor-sprite'`・キャラクターの記録の中身の`'oz-vector-editor-character'`とは別の値）。
 * @type {string}
 */
const CHARACTER_MODULE_FORMAT = 'oz-vector-editor-character-module';

/**
 * キャラクターファイルの形式の現行版（唯一の定義箇所。整数）。データの`formatVersion`に書く。
 *
 * 読む側（ゲーム・エディタの「開く」）は、最上位と`parts[]`の知らないキーを無視する。
 * エディタの開く側は版1〜現行版を受け、新しい版は読めない物として扱う（`CharacterSerializer.readRecord`と同じ考え方）。
 *
 * 版を上げない足し方: 知らないキーとして無視されても、今の値だけで同じ配置に描け、同じ配置に開き直せるもの
 * （例: 当たり判定の形・動きの値のように、描く・置く変換に効かない値。`draw`の中で使う値でも、無いときに今と同じに描ける既定の値があるもの）。
 * 版を上げる足し方: 既存のキーの意味・単位が変わる、または古い読み手が無視すると配置・描き方を誤るもの
 * （例: 親子で位置が親の座標になる、アンカーで原点の意味が変わる、縁取りを描く値が必須になる）。既定のexportの形・`draw`の約束が変わるときも上げる。
 * 版を上げる手順: 1. 本定数を+1する → 2. `readModuleText`に旧版の直しを足す → 3. テストで確かめる。
 *
 * データの`anchors`（キャラクターのアンカー）を足したときも版は上げない（1のまま）。理由: 最上位の新しいキーで、読む側は知らない最上位のキーを無視し、
 * 無視されても`parts`の値だけで同じ配置に描け、同じ配置（パーツ）に開き直せる（`draw`・`bounds`は`anchors`を読まない）。
 * 既存のキーの意味・単位・原点の意味は変わらず、既定のexportは既存のキーと`draw`の約束を変えずにキーが1つ増えるだけ。
 * そのため`anchors`の無い版1のファイルはそのまま開け（アンカーの無いキャラクターになる）、新しいファイルを古いエディタで開くとアンカーだけが落ちる。
 *
 * アンカーの値のキーを足す・変えるときにここで直す所:
 *   - データのキー（書き出しの側）: `CharacterModuleExporter.#toDataCharacterAnchor`（キーを書く所）と、組み立ての入力の typedef `CharacterModuleCharacterAnchor`。
 *   - データのキー（読む側）: `CharacterModuleExporter.#fromDataCharacterAnchors`（キーを読む所）と、読み取りの結果の typedef `CharacterModuleReadCharacterAnchor`。
 *   - ファイルから読んだ値の読み取り: `io/CharacterSerializer`の`readFileCharacterAnchor`（キーを並べる所）。
 *
 * パーツの値のキーを足すとき・変換の値を足すときにここで直す所:
 *   - データのキー: `CharacterModuleExporter.#toDataPart`（キーを書く所。足したキーを書くか決める）と`#fromDataPart`（キーを読む所）。両方を直す。
 *   - 描く・置く変換に効く値なら、描く/外枠のテキスト（`BODY_SOURCE`）の`draw`（`translate`→`rotate`→`scale`の並び）と`computeBounds`（四隅を写す式）も直す。
 *     この2つは`core/CharacterPartRules`の`computePartTransform`・`transformPartBounds`の写しなので、`test/character/io/CharacterModuleExporter.import.test.js`の一致テストを確認する。
 * @type {number}
 */
const CHARACTER_MODULE_FORMAT_VERSION = 1;

/**
 * キャラクターのデータの宣言の開始（行頭から、JSONのテキストの直前まで）。
 * 組み立て（`toModuleText`）と取り出し（`extractCharacterDataText`）の両方が使う。
 * 宣言の行の形を変えるときは、組み立てと取り出しとテストを一緒に直す。
 * @type {string}
 */
const CHARACTER_DATA_DECLARATION_START = 'const characterData = ';

/**
 * キャラクターのデータの宣言の終わり（JSONのテキストの直後）。取り出しでは、これに改行が続く位置を終わりとする。
 * 組み立て（`toModuleText`）と取り出し（`extractCharacterDataText`）の両方が使う。
 * @type {string}
 */
const CHARACTER_DATA_DECLARATION_END = ';';

/**
 * 書き出すJSの先頭に置く固定の説明コメント（キャラクター名等の利用者の入力は含めない）。
 * 注意: `const characterData = `で始まる行を置かないこと（宣言の開始を探す目印のため）。
 * @type {string}
 */
const HEADER_COMMENT = [
    "/**",
    " * OZ Vector Editor が出力したキャラクター（ESモジュール）。",
    " * 同じフォルダに、下の import の行のパーツのJS（本アプリが出力したスプライトのJS）が要る（無いと import が失敗する）。",
    " * 既定のexportは、キャラクターのデータ（format・formatVersion・parts・anchors）と、読み込んだときに求める外枠 bounds と、",
    " * それを描く draw(ctx) を持つ1つのオブジェクト。座標の単位はpx、基準点は原点(0, 0)、y軸は下向き。",
    " * parts はパーツの並び（後ろほど手前）。rotation は度（画面で時計回りが正）、scaleX・scaleY は比（1が100%）。",
    " * anchors はアンカー（名前をキーにしたオブジェクト。例 character.anchors.vulcan_l）。",
    " * x・y・angle はキャラ全体の座標（原点から。パーツの位置・角度・倍率・反転を当てた後）。",
    " * angle は度で、画面で時計回りが正、0度は右（+x）向き、-180より大きく180以下。",
    " * ゲームが読むのは x・y・angle。parent と local… はエディタが開き直すための値。",
    " */",
].join('\n');

/**
 * `SPRITES`の宣言の直前に置く固定の説明コメント。
 * @type {string}
 */
const SPRITES_COMMENT = "/** パーツを描くスプライト（parts の sprite が指す番号の順。import の順と同じ）。 */";

/**
 * 書き出すJSへそのまま埋め込む、外枠を求める・描くテキスト（`SPRITES`の行の後ろから`export default`の行まで）。
 * `characterData.parts`と`SPRITES`を読み、`this`を使わない（`const { draw } = character`でも動く）。
 * 保守上の注意: `draw`の変換の掛け方（`translate`→`rotate`→`scale`）と`computeBounds`の式（四隅を写す式）は、
 * `core/CharacterPartRules.js`の`computePartTransform`・`transformPartBounds`と同じ変換の写し（正本はエディタ側）。
 * 変えるときは`test/character/io/CharacterModuleExporter.import.test.js`の一致テストを確認する。
 * このテキストの中で`import`（先頭の行を除く）・テンプレート文字列・実行環境の外部の名前（`window`・`document`等）・`??`・`?.`を使わない
 * （ECMAScriptの組み込みの`Math`・`Number`は使ってよい）。
 * @type {string}
 */
const BODY_SOURCE = [
    "/**",
    " * 外枠の値が読めるとき（4つの有限の数で min <= max）だけ、新しいオブジェクトで返す。読めなければ null。",
    " * @param {*} value - 外枠の値",
    " * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null}",
    " */",
    "function readBounds(value) {",
    "    if (value === null || typeof value !== 'object') {",
    "        return null;",
    "    }",
    "    const { minX, minY, maxX, maxY } = value;",
    "    if (!Number.isFinite(minX) || !Number.isFinite(minY) || !Number.isFinite(maxX) || !Number.isFinite(maxY)) {",
    "        return null;",
    "    }",
    "    if (minX > maxX || minY > maxY) {",
    "        return null;",
    "    }",
    "    return { minX, minY, maxX, maxY };",
    "}",
    "",
    "/**",
    " * パーツを描くスプライトを返す。表示しない・sprite が整数でない・draw を持たないパーツは null。",
    " * @param {Object} part - parts の要素",
    " * @returns {Object|null}",
    " */",
    "function resolveSprite(part) {",
    "    if (part.visible !== true || !Number.isInteger(part.sprite)) {",
    "        return null;",
    "    }",
    "    const sprite = SPRITES[part.sprite];",
    "    return sprite && typeof sprite.draw === 'function' ? sprite : null;",
    "}",
    "",
    "/**",
    " * 描くパーツの外枠の和を求める（読み込んだときに1回）。パーツごとに、スプライトの bounds（読めなければ書き出したときの spriteBounds）の",
    " * 4つの角を、draw と同じ変換（位置・角度・反転と倍率）で写して足す。スプライトの bounds が null（図形0個）のパーツは足さない。",
    " * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null} 足す外枠が1つも無ければ null",
    " */",
    "function computeBounds() {",
    "    let result = null;",
    "    for (const part of characterData.parts) {",
    "        const sprite = resolveSprite(part);",
    "        if (sprite === null || sprite.bounds === null) {",
    "            continue;",
    "        }",
    "        let local = readBounds(sprite.bounds);",
    "        if (local === null) {",
    "            local = readBounds(part.spriteBounds);",
    "        }",
    "        if (local === null) {",
    "            continue;",
    "        }",
    "        const angle = part.rotation * Math.PI / 180;",
    "        const cos = Math.cos(angle);",
    "        const sin = Math.sin(angle);",
    "        const gx = part.scaleX * (part.flipX ? -1 : 1);",
    "        const gy = part.scaleY * (part.flipY ? -1 : 1);",
    "        for (const [qx, qy] of [[local.minX, local.minY], [local.maxX, local.minY], [local.maxX, local.maxY], [local.minX, local.maxY]]) {",
    "            const x = part.x + cos * gx * qx - sin * gy * qy;",
    "            const y = part.y + sin * gx * qx + cos * gy * qy;",
    "            if (result === null) {",
    "                result = { minX: x, minY: y, maxX: x, maxY: y };",
    "            } else {",
    "                result = { minX: Math.min(result.minX, x), minY: Math.min(result.minY, y), maxX: Math.max(result.maxX, x), maxY: Math.max(result.maxY, y) };",
    "            }",
    "        }",
    "    }",
    "    return result;",
    "}",
    "",
    "/**",
    " * キャラクターを ctx へ描く。ctx の現在の変換の上に、原点(0, 0)を基準に、奥（parts の前）から手前へ描く。",
    " * パーツごとに save → translate(x, y) → rotate(rotation·π/180) → scale(反転で符号を変えた倍率) → スプライトの draw → restore。",
    " * 呼び出し前後で ctx の状態は変わらない（パーツの draw が例外を投げたときも restore してから投げ直す）。",
    " * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト",
    " */",
    "function draw(ctx) {",
    "    for (const part of characterData.parts) {",
    "        const sprite = resolveSprite(part);",
    "        if (sprite === null) {",
    "            continue;",
    "        }",
    "        ctx.save();",
    "        try {",
    "            ctx.translate(part.x, part.y);",
    "            ctx.rotate(part.rotation * Math.PI / 180);",
    "            ctx.scale(part.scaleX * (part.flipX ? -1 : 1), part.scaleY * (part.flipY ? -1 : 1));",
    "            sprite.draw(ctx);",
    "        } finally {",
    "            ctx.restore();",
    "        }",
    "    }",
    "}",
    "",
    "export default { ...characterData, bounds: computeBounds(), draw };",
].join('\n');

/**
 * 書き出すキャラクターファイルの1パーツ分の入力。形の持ち主はこのファイル。
 * `spriteFileName`が`null`のパーツは描かない（`import`しない。データの`sprite`・`spriteBounds`は`null`）。
 * `part`の形の持ち主は`io/CharacterSerializer`の`CharacterPart`（ここは書き出す項目だけを持つ）。
 * @typedef {Object} CharacterModulePart
 * @property {{name: (string|null), visible: boolean, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}} part パーツの値
 * @property {string} canvasName 元のキャンバスの名前（データの`canvasName`に書く）
 * @property {string|null} spriteFileName `import`するスプライトのJSのファイル名（フォルダを含まない。符号化は組み立てが行う）。描かないパーツは`null`
 * @property {{minX: number, minY: number, maxX: number, maxY: number}|null} spriteBounds 書き出したときのスプライトの外枠（元のキャンバスの座標）。描かない・図形0個は`null`
 */

/**
 * 書き出すキャラクターファイルの1アンカー分の入力。形の持ち主はこのファイル。
 * 親のパーツの番号は`CharacterModuleCharacterAnchor`を作る側が、`parts`（書き出すデータの`parts`と同じ並び）の中の番号で渡す。
 * @typedef {Object} CharacterModuleCharacterAnchor
 * @property {string} name アンカーの名前（データの`anchors`のキー）
 * @property {{x: number, y: number, angle: number}} world キャラ全体の位置と角度（丸めない）
 * @property {number|null} parentPartIndex 親のパーツの、データの`parts`の中の番号（0から）。原点の子は`null`
 * @property {{x: number, y: number, angle: number}} local 親からの相対の位置と角度（`parentPartIndex`が`null`のときは`world`と同じ値）
 */

/**
 * ファイルから読んだ1パーツ分。形の持ち主はこのファイル。`values`はファイルの値のまま（意味・範囲・既定の値は`io/CharacterSerializer`の`readFilePart`が決める）。
 * @typedef {Object} CharacterModuleReadPart
 * @property {string} canvasName 元のキャンバスの名前（空でない文字列）
 * @property {{name: *, visible: *, x: *, y: *, rotation: *, scaleX: *, scaleY: *, flipX: *, flipY: *}} values パーツの値（ファイルの値のまま）
 */

/**
 * ファイルから読んだ1アンカー分。形の持ち主はこのファイル。値はファイルのまま（意味・範囲・既定の値は`io/CharacterSerializer`の`readFileCharacterAnchor`が決める）。
 * @typedef {Object} CharacterModuleReadCharacterAnchor
 * @property {string} name アンカーの名前（名前の決まりに合う物）
 * @property {number|null} parentPartIndex 親のパーツの、読み取りの結果の`parts`の中の番号。親が無い・読めずに捨てたパーツを指す・範囲の外などは`null`
 * @property {{x: *, y: *, angle: *}} local 親からの相対の位置と角度（ファイルの`localX`・`localY`・`localAngle`のまま）
 * @property {{x: *, y: *, angle: *}} world キャラ全体の位置と角度（ファイルの`x`・`y`・`angle`のまま）
 */

/**
 * キャラクターファイルの読み取りの結果。形の持ち主はこのファイル。
 * `notCharacter`＝キャラクターファイルではない／`unsupportedVersion`＝現行版より新しい版／`ok`＝読めた（`droppedCount`＝パーツとして読めずに捨てた要素の数、
 * `characterAnchors`＝読めたアンカーの並び、`droppedCharacterAnchorCount`＝アンカーとして読めずに捨てた数）。
 * @typedef {{status: 'notCharacter'}|{status: 'unsupportedVersion', formatVersion: number}|{status: 'ok', parts: Array<CharacterModuleReadPart>, droppedCount: number, characterAnchors: Array<CharacterModuleReadCharacterAnchor>, droppedCharacterAnchorCount: number}} CharacterModuleReadResult
 */

/**
 * `import`の文字列に入れるファイル名を符号化する（`%`→`%25`、`#`→`%23`の順。空白・日本語・`+`・`'`はそのまま）。
 * `import`の指定は相対URLとして読まれ、`%`・`#`がそのままだと別の文字・フラグメントになるため。
 * @param {string} fileName ファイル名
 * @returns {string} 符号化したファイル名
 */
function encodeImportFileName(fileName) {
    return fileName.replace(/%/g, '%25').replace(/#/g, '%23');
}

/**
 * キャラクターファイル（ESモジュール）のテキストの組み立てと、テキストからのデータの取り出し・読み取り（実行しない）を行う静的メソッド群。
 * 状態を持たず、DOMにも依存しない。パーツのJS（スプライト）は`import`し、外枠`bounds`は読み込んだときに求める。
 * 呼び出し元: `edit/CharacterExporter`（`toCharacterModuleText`として注入）、`CharacterEditorSetup`（`readModuleText`を呼ぶ`readCharacterFileText`を返し、`main.js`がそれを`CanvasFileOperations`の`fileKinds`へ渡して、`FileContentReader`が呼ぶ）。
 */
export class CharacterModuleExporter {
    /**
     * パーツの並びから、キャラクターファイル（ESモジュール）のテキストを組み立てる。
     * `spriteFileName`が重ならない物を最初に出た順に並べて`import spriteN from "./<符号化したファイル名>";`にし、
     * パーツごとに`sprite`（その番号。描かないパーツは`null`）・`spriteBounds`を当てたデータを1行のJSONで埋め込む。
     * 利用者の入力（名前）はデータのJSONの文字列と`import`の文字列（`JSON.stringify`で囲む）にだけ入り、コードとして解釈されない。
     * 宣言の行（`const characterData = <JSON>;`）は、行頭が宣言の開始で、後ろが1行のJSONと`;`で終わる形を保つ
     * （`extractCharacterDataText`がこの形に頼るため。形を変えるときは取り出しとテストも同時に直す）。
     * データは`{ format, formatVersion, parts, anchors }`の順。`anchors`はアンカーの名前をキーにしたオブジェクトで、値は
     * `{ x, y, angle, parent, localX, localY, localAngle }`の順（`x`・`y`・`angle`＝キャラ全体の値、`parent`＝データの`parts`の番号か`null`、
     * `local…`＝親からの相対の値）。キーの並びは`characterAnchors`の並びの順（使える名前は英字か`_`で始まり、整数の形のキーにならないので並びが保たれる）。
     * アンカーが無い・省いたときは`{}`を書く。組み立ては`Object.fromEntries`（どんな文字列でもプロトタイプを変えない）。
     * 名前の決まりに合わない名前（`isValidCharacterAnchorName`）と、前に書いた名前と同じ名前のアンカーは書かない
     * （書き出したJSのオブジェクトのリテラルで`__proto__`などが特別な意味を持たないようにするため）。
     * 引数は書き換えない。
     * @param {{parts: Array<CharacterModulePart>, characterAnchors?: Array<CharacterModuleCharacterAnchor>}} args
     *   `parts`＝パーツの並び（後ろほど手前。隠した・絵が無いパーツも含める）、`characterAnchors`＝アンカーの並び（省くとアンカー無し）
     * @returns {string} JSのテキスト（末尾は改行）
     */
    static toModuleText({ parts, characterAnchors = [] }) {
        const fileNames = [];
        for (const modulePart of parts) {
            if (modulePart.spriteFileName !== null && !fileNames.includes(modulePart.spriteFileName)) {
                fileNames.push(modulePart.spriteFileName);
            }
        }
        const imports = fileNames.map((fileName, index) => 'import sprite' + index + ' from ' + JSON.stringify('./' + encodeImportFileName(fileName)) + ';');
        const characterData = {
            format: CHARACTER_MODULE_FORMAT,
            formatVersion: CHARACTER_MODULE_FORMAT_VERSION,
            parts: parts.map((modulePart) => CharacterModuleExporter.#toDataPart(modulePart, fileNames)),
            anchors: CharacterModuleExporter.#toDataCharacterAnchors(characterAnchors),
        };
        const spriteNames = fileNames.map((fileName, index) => 'sprite' + index);
        return [
            HEADER_COMMENT,
            ...imports,
            '',
            CHARACTER_DATA_DECLARATION_START + JSON.stringify(characterData) + CHARACTER_DATA_DECLARATION_END,
            '',
            SPRITES_COMMENT,
            'const SPRITES = [' + spriteNames.join(', ') + '];',
            '',
            BODY_SOURCE,
            '',
        ].join('\n');
    }

    /**
     * `toModuleText`が書き出したJSのテキストから、埋め込まれたキャラクターのデータのJSONのテキストを取り出す。
     * JSを実行せず（`import`・`eval`・`Function`を使わない）、`JSON.parse`もしない（`readModuleText`が行う）。例外を投げない。
     *
     * 手順: 文字列でなければ`null` → 改行コードを`\n`へそろえる → 行頭の宣言の開始（テキストの先頭、または`\n`の直後の最初の出現。無ければ`null`）
     * → その直後から、最初の宣言の終わり＋改行までをJSONのテキストとして返す（見つからなければ`null`）。
     *
     * この手順が正しい理由: `JSON.stringify`の出力は、文字列の値の中に改行を生のまま含まず（`\n`等へエスケープされる）、
     * 宣言の終わりの文字は文字列の値の中にしか現れない。そのため宣言の開始の後の最初の「終わりの文字＋改行」が宣言の終わりである。
     * 先頭の説明コメント（`HEADER_COMMENT`）には宣言の開始で始まる行を置かないこと。
     * 本アプリが書き出した形から外れたJS（手で整形し直した物等）は`null`になり得る。
     * @param {*} moduleText JSのテキスト（文字列以外は`null`を返す）
     * @returns {string|null} データのJSONのテキスト。取り出せなければ`null`
     */
    static extractCharacterDataText(moduleText) {
        if (typeof moduleText !== 'string') {
            return null;
        }
        const text = moduleText.replace(/\r\n?/g, '\n');
        let start;
        if (text.startsWith(CHARACTER_DATA_DECLARATION_START)) {
            start = CHARACTER_DATA_DECLARATION_START.length;
        } else {
            const found = text.indexOf('\n' + CHARACTER_DATA_DECLARATION_START);
            if (found === -1) {
                return null;
            }
            start = found + 1 + CHARACTER_DATA_DECLARATION_START.length;
        }
        const end = text.indexOf(CHARACTER_DATA_DECLARATION_END + '\n', start);
        if (end === -1) {
            return null;
        }
        return text.slice(start, end);
    }

    /**
     * キャラクターファイルのテキストを、実行せずに読み取る（形式・版の持ち主）。例外を投げず、警告を出さず（警告は呼ぶ側）、引数を書き換えない。
     *
     * 読み取りの決まり:
     *   - 取り出せない・`JSON.parse`に失敗・プレーンなオブジェクトでない・`format`が違う・`formatVersion`が整数でないか1未満・`parts`が配列でない → `'notCharacter'`
     *   - `formatVersion`が現行版より大きい → `'unsupportedVersion'`（`parts`は見ない）
     *   - ほか → `'ok'`。`parts`の要素ごとに`#fromDataPart`で読み、読めない要素（`null`）の数を`droppedCount`にする。最上位・`parts[]`の知らないキーは無視する
     *   - `'ok'`の`anchors`は`#fromDataCharacterAnchors`で読み、`characterAnchors`（読めた並び）と`droppedCharacterAnchorCount`（読めずに捨てた数）にする。
     *     `anchors`の形が悪くても`'notCharacter'`にしない。`anchors`が無いファイル（この項を足す前の版1）はアンカー無しで読める。
     *     名前の決まりに合わない名前・値がオブジェクトでないアンカーは捨てて数える。JSONで同じキーが2回あると後ろの値の1つになり、数えない
     * 呼び出し元: `CharacterEditorSetup`（`readModuleText`を呼ぶ`readCharacterFileText`を返し、`main.js`がそれを`CanvasFileOperations`の`fileKinds`へ渡して、`FileContentReader`が呼ぶ）。
     * @param {*} moduleText JSのテキスト
     * @returns {CharacterModuleReadResult}
     */
    static readModuleText(moduleText) {
        const json = CharacterModuleExporter.extractCharacterDataText(moduleText);
        if (json === null) {
            return { status: 'notCharacter' };
        }
        let data;
        try {
            data = JSON.parse(json);
        } catch (error) {
            void error;
            return { status: 'notCharacter' };
        }
        if (typeof data !== 'object' || data === null || Array.isArray(data) || data.format !== CHARACTER_MODULE_FORMAT) {
            return { status: 'notCharacter' };
        }
        const version = data.formatVersion;
        if (!Number.isInteger(version) || version < 1 || !Array.isArray(data.parts)) {
            return { status: 'notCharacter' };
        }
        if (version > CHARACTER_MODULE_FORMAT_VERSION) {
            return { status: 'unsupportedVersion', formatVersion: version };
        }
        const parts = [];
        const readPartIndexes = [];
        let droppedCount = 0;
        for (const element of data.parts) {
            const part = CharacterModuleExporter.#fromDataPart(element);
            if (part === null) {
                droppedCount++;
                readPartIndexes.push(null);
            } else {
                readPartIndexes.push(parts.length);
                parts.push(part);
            }
        }
        const { characterAnchors, droppedCharacterAnchorCount } = CharacterModuleExporter.#fromDataCharacterAnchors(data.anchors, readPartIndexes);
        return { status: 'ok', parts, droppedCount, characterAnchors, droppedCharacterAnchorCount };
    }

    /**
     * データの`anchors`を読む。データのアンカーの値のキーを読む所（`#toDataCharacterAnchor`と対。キーを足すときは、
     * 読み取りの結果`CharacterModuleReadCharacterAnchor`と`io/CharacterSerializer`の`readFileCharacterAnchor`も一緒に直す）。
     * `anchors`がプレーンなオブジェクトでない（無い・配列・`null`・数など）ときはアンカー無し（捨てた数も0で、知らせない）。
     * `Object.entries`の順に、名前が`isValidCharacterAnchorName`に合わない（`JSON.parse`は`__proto__`のキーも自分のプロパティにするので、ここで捨てる）・
     * 前に読んだ名前と同じ（`hasCharacterAnchorName`）・値がプレーンなオブジェクトでないアンカーは捨てて数える。
     * 注意: JSONのテキストで同じキーが2回あると`JSON.parse`が後ろの値の1つにまとめるので、ファイルからは同じ名前の2つ目は届かない（数えられない）。
     * 同じ名前の判定は、名前の決まりの持ち主の口を通す形として残している。
     * 値（`x`・`y`・`angle`・`localX`…）の意味・範囲・既定の値は読まない（`readFileCharacterAnchor`が決める）。
     * `parent`は、整数で0以上・ファイルの`parts`の長さ未満で、その要素が読めて残っていれば、読み取りの結果の`parts`の番号（`parentPartIndex`）に直し、そうでなければ`null`にする。
     * @param {*} dataCharacterAnchors データの`anchors`
     * @param {Array<number|null>} readPartIndexes ファイルの`parts`の番号 → 読み取りの結果の`parts`の番号（捨てた要素は`null`）
     * @returns {{characterAnchors: Array<CharacterModuleReadCharacterAnchor>, droppedCharacterAnchorCount: number}}
     */
    static #fromDataCharacterAnchors(dataCharacterAnchors, readPartIndexes) {
        const characterAnchors = [];
        let droppedCharacterAnchorCount = 0;
        if (typeof dataCharacterAnchors !== 'object' || dataCharacterAnchors === null || Array.isArray(dataCharacterAnchors)) {
            return { characterAnchors, droppedCharacterAnchorCount };
        }
        const read = [];
        for (const [name, value] of Object.entries(dataCharacterAnchors)) {
            if (!isValidCharacterAnchorName(name)
                || hasCharacterAnchorName({ anchors: read, name })
                || typeof value !== 'object' || value === null || Array.isArray(value)) {
                droppedCharacterAnchorCount++;
                continue;
            }
            read.push({ id: name, name });
            const parent = value.parent;
            const parentPartIndex = Number.isInteger(parent) && parent >= 0 && parent < readPartIndexes.length ? readPartIndexes[parent] : null;
            characterAnchors.push({
                name,
                parentPartIndex,
                local: { x: value.localX, y: value.localY, angle: value.localAngle },
                world: { x: value.x, y: value.y, angle: value.angle },
            });
        }
        return { characterAnchors, droppedCharacterAnchorCount };
    }

    /**
     * データのパーツ（`parts[]`の要素）を読む。データのキーを読む所（`#toDataPart`と対。キーを足すときは両方を直す）。
     * 読むのは`canvasName`と値の9つのキーだけ（`sprite`・`spriteBounds`は描くための値で読まない）。値の意味・範囲は読まない（`readFilePart`が決める）。
     * @param {*} element `parts[]`の要素
     * @returns {CharacterModuleReadPart|null} プレーンなオブジェクトでない・`canvasName`が空でない文字列でない要素は`null`
     */
    static #fromDataPart(element) {
        if (typeof element !== 'object' || element === null || Array.isArray(element)) {
            return null;
        }
        if (typeof element.canvasName !== 'string' || element.canvasName.length === 0) {
            return null;
        }
        const { name, visible, x, y, rotation, scaleX, scaleY, flipX, flipY } = element;
        return { canvasName: element.canvasName, values: { name, visible, x, y, rotation, scaleX, scaleY, flipX, flipY } };
    }

    /**
     * データの`anchors`（名前をキーにしたオブジェクト）を作る。名前の決まりに合わない・前に書いた名前と同じアンカーは書かない。
     * @param {Array<CharacterModuleCharacterAnchor>} characterAnchors アンカーの並び
     * @returns {Object} データの`anchors`
     */
    static #toDataCharacterAnchors(characterAnchors) {
        const written = [];
        const entries = [];
        for (const characterAnchor of characterAnchors) {
            if (!isValidCharacterAnchorName(characterAnchor.name) || hasCharacterAnchorName({ anchors: written, name: characterAnchor.name })) {
                continue;
            }
            written.push({ id: characterAnchor.name, name: characterAnchor.name });
            entries.push([characterAnchor.name, CharacterModuleExporter.#toDataCharacterAnchor(characterAnchor)]);
        }
        return Object.fromEntries(entries);
    }

    /**
     * 1アンカー分のデータ（`anchors`の値）を作る。データのアンカーの値のキーを書く所（キーを足すときは、組み立ての入力`CharacterModuleCharacterAnchor`と
     * `io/CharacterSerializer`の`readFileCharacterAnchor`も一緒に直す）。
     * @param {CharacterModuleCharacterAnchor} characterAnchor アンカーの入力
     * @returns {{x: number, y: number, angle: number, parent: (number|null), localX: number, localY: number, localAngle: number}}
     */
    static #toDataCharacterAnchor(characterAnchor) {
        return {
            x: characterAnchor.world.x,
            y: characterAnchor.world.y,
            angle: characterAnchor.world.angle,
            parent: characterAnchor.parentPartIndex,
            localX: characterAnchor.local.x,
            localY: characterAnchor.local.y,
            localAngle: characterAnchor.local.angle,
        };
    }

    /**
     * 1パーツ分のデータ（`parts[]`の要素）を作る。データのキーを書く所（キーを足すときは、読む所の`#fromDataPart`も一緒に直す）。
     * @param {CharacterModulePart} modulePart パーツの入力
     * @param {Array<string>} fileNames 重ならない`spriteFileName`の並び（`sprite`の番号の元）
     * @returns {Object} データのパーツ
     */
    static #toDataPart(modulePart, fileNames) {
        const { part, spriteFileName, spriteBounds } = modulePart;
        const drawn = spriteFileName !== null;
        return {
            name: part.name === undefined ? null : part.name,
            canvasName: modulePart.canvasName,
            visible: part.visible,
            x: part.x,
            y: part.y,
            rotation: part.rotation,
            scaleX: part.scaleX,
            scaleY: part.scaleY,
            flipX: part.flipX,
            flipY: part.flipY,
            sprite: drawn ? fileNames.indexOf(spriteFileName) : null,
            spriteBounds: drawn && spriteBounds
                ? { minX: spriteBounds.minX, minY: spriteBounds.minY, maxX: spriteBounds.maxX, maxY: spriteBounds.maxY }
                : null,
        };
    }
}
