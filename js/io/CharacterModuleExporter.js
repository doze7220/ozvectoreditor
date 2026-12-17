/**
 * 責務: キャラクターファイル（ESモジュール）の形式（識別子・版・データのキー・JSの形・importの文字列の書き方）の定義と、テキストの組み立てを担う。
 * DOMに依存せず、何もimportしない。キャラクターの中身・キャンバス・ファイル名の決まりは知らない（引数で受ける）。
 */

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
 * 版を上げる手順: 1. 本定数を+1する → 2. 開く側の読み取りに旧版の直しを足す → 3. テストで確かめる。
 *
 * パーツの値のキーを足すとき・変換の値を足すときにここで直す所:
 *   - データのキー: `CharacterModuleExporter.#toDataPart`（キーの並びの持ち主。足したキーを書くか決める）。
 *   - 描く・置く変換に効く値なら、描く/外枠のテキスト（`BODY_SOURCE`）の`draw`（`translate`→`rotate`→`scale`の並び）と`computeBounds`（四隅を写す式）も直す。
 *     この2つは`core/CharacterPartRules`の`computePartTransform`・`transformPartBounds`の写しなので、`test/io/CharacterModuleExporter.import.test.js`の一致テストを確認する。
 * @type {number}
 */
const CHARACTER_MODULE_FORMAT_VERSION = 1;

/**
 * キャラクターのデータの宣言の開始（行頭から、JSONのテキストの直前まで）。
 * テキストからデータを取り出す口はこのファイルに無い。取り出す口を足すときは、組み立てと同じ定数を使う。
 * @type {string}
 */
const CHARACTER_DATA_DECLARATION_START = 'const characterData = ';

/**
 * キャラクターのデータの宣言の終わり（JSONのテキストの直後）。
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
    " * 既定のexportは、キャラクターのデータ（format・formatVersion・parts）と、読み込んだときに求める外枠 bounds と、",
    " * それを描く draw(ctx) を持つ1つのオブジェクト。座標の単位はpx、基準点は原点(0, 0)、y軸は下向き。",
    " * parts はパーツの並び（後ろほど手前）。rotation は度（画面で時計回りが正）、scaleX・scaleY は比（1が100%）。",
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
 * 変えるときは`test/io/CharacterModuleExporter.import.test.js`の一致テストを確認する。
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
 * `import`の文字列に入れるファイル名を符号化する（`%`→`%25`、`#`→`%23`の順。空白・日本語・`+`・`'`はそのまま）。
 * `import`の指定は相対URLとして読まれ、`%`・`#`がそのままだと別の文字・フラグメントになるため。
 * @param {string} fileName ファイル名
 * @returns {string} 符号化したファイル名
 */
function encodeImportFileName(fileName) {
    return fileName.replace(/%/g, '%25').replace(/#/g, '%23');
}

/**
 * キャラクターファイル（ESモジュール）のテキストを組み立てる静的メソッド群。
 * 状態を持たず、DOMにも依存しない。パーツのJS（スプライト）は`import`し、外枠`bounds`は読み込んだときに求める。
 * 呼び出し元: `edit/CharacterExporter`（`toCharacterModuleText`として注入）。
 */
export class CharacterModuleExporter {
    /**
     * パーツの並びから、キャラクターファイル（ESモジュール）のテキストを組み立てる。
     * `spriteFileName`が重ならない物を最初に出た順に並べて`import spriteN from "./<符号化したファイル名>";`にし、
     * パーツごとに`sprite`（その番号。描かないパーツは`null`）・`spriteBounds`を当てたデータを1行のJSONで埋め込む。
     * 利用者の入力（名前）はデータのJSONの文字列と`import`の文字列（`JSON.stringify`で囲む）にだけ入り、コードとして解釈されない。
     * 宣言の行（`const characterData = <JSON>;`）は、行頭が宣言の開始で、後ろが1行のJSONと`;`で終わる形を保つ
     * （テキストから取り出す側がこの形に頼るため。形を変えるときは取り出しとテストも同時に直す）。
     * 引数は書き換えない。
     * @param {{parts: Array<CharacterModulePart>}} args `parts`＝パーツの並び（後ろほど手前。隠した・絵が無いパーツも含める）
     * @returns {string} JSのテキスト（末尾は改行）
     */
    static toModuleText({ parts }) {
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
     * 1パーツ分のデータ（`parts[]`の要素）を作る。データのキーとその並びの持ち主はここだけ（キーを足すときはここ）。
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
