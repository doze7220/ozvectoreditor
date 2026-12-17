/**
 * 責務：作業データファイル・スプライトのJS・下絵画像の読み取りと、スプライトのJS・キャラクターファイル・PNG・zipのダウンロード（Blob。zipの組み立ては`ZipArchive`）、
 * ファイル名（拡張子・MIMEタイプ・キャラクターファイルの名前・zipの名前と中のパスの比べ方の元を含む）とキャンバス名・キャラクター名の変換、
 * 書き出すファイル名が同じになるかの比べ方の元（`toCanvasNameKey`）を担う。中身は解釈しない。
 */
import { buildZipArchive } from './ZipArchive.js';

/**
 * スプライトのJS（ESモジュール）の拡張子。
 * @type {string}
 */
const SPRITE_MODULE_EXTENSION = '.js';

/**
 * スプライトのJSのBlobのMIMEタイプ。
 * @type {string}
 */
const SPRITE_MODULE_MIME_TYPE = 'text/javascript';

/**
 * PNG画像の拡張子（唯一の定義箇所）。
 * @type {string}
 */
const PNG_IMAGE_EXTENSION = '.png';

/**
 * PNG画像のBlobのMIMEタイプ（唯一の定義箇所）。
 * @type {string}
 */
const PNG_IMAGE_MIME_TYPE = 'image/png';

/**
 * zipの拡張子（唯一の定義箇所）。
 * @type {string}
 */
const ZIP_ARCHIVE_EXTENSION = '.zip';

/**
 * zipのBlobのMIMEタイプ（唯一の定義箇所）。
 * @type {string}
 */
const ZIP_ARCHIVE_MIME_TYPE = 'application/zip';

/**
 * ファイル名の変換結果が空になった場合の既定のファイル名（拡張子を除く）。
 * 新規キャンバスの接頭辞「無題」と揃える（連番は付けない）。
 * @type {string}
 */
const DEFAULT_FILE_BASE_NAME = '無題';

/**
 * オブジェクトURLを解放するまでの待ち時間（ミリ秒。唯一の定義箇所）。
 * ブラウザによってはダウンロードの開始が`click()`より後になるため、直後には解放しない。
 * @type {number}
 */
const OBJECT_URL_REVOKE_DELAY_MS = 10000;

/**
 * ファイル名に使えない文字（`\ / : * ? " < > |`と制御文字）の正規表現。
 * @type {RegExp}
 */
const INVALID_FILE_NAME_CHARS = /[\\/:*?"<>|\p{Cc}]/gu;

/**
 * 末尾のピリオドと空白の正規表現。
 * @type {RegExp}
 */
const TRAILING_DOTS_AND_SPACES = /[.\s]+$/u;

/**
 * キャラクターファイル（`+<名前>.js`）のファイル名の頭に付ける印（唯一の定義箇所）。
 *
 * 理由：GitHub Pages の標準の公開では、頭が`_`・`#`のファイルが公開されず、`import`が失敗してゲーム全体が止まる。
 * 公開の設定に頼らず、頭の印で見分けられるようにする。キャンバスのJSの名前は先頭の`+`を除く
 * （`LEADING_MARK_AND_SPACES`）ので、キャンバスのJSとキャラクターファイルの名前はぶつからない。
 * @type {string}
 */
const CHARACTER_MODULE_FILE_PREFIX = '+';

/**
 * 先頭の`_`・`#`・`CHARACTER_MODULE_FILE_PREFIX`（`+`）と空白の正規表現（スプライトのJS・PNGのファイル名・zipのフォルダ名・`toCanvasNameKey`で除く）。
 * `+`は定数から文字の集合へ入れて組み立て、ここへもう一度書かない。
 * @type {RegExp}
 */
const LEADING_MARK_AND_SPACES = new RegExp('^[_#' + CHARACTER_MODULE_FILE_PREFIX + '\\s]+', 'u');

/**
 * ファイル名末尾の拡張子（`.ozve.json`・`.json`・`.js`のいずれか、大文字小文字を区別しない）の正規表現。
 * `.ozve.json`があれば`.ozve`ごと除く。
 * 使い手は`toCanvasName`（拡張子を除く）と`isOpenableFileName`（開く・インポートで読む名前か）。この正規表現はここだけに持つ。
 * `g`フラグを付けない（`test`が前回の位置を引き継がないように）。
 * @type {RegExp}
 */
const FILE_EXTENSION_PATTERN = /(?:\.ozve)?\.json$|\.js$/i;

/**
 * 名前からファイル名の拡張子を除いた部分を求める
 * （スプライトのJS・PNGのファイル名・キャラクターファイルの名前・zipのフォルダ名・zipのファイル名と`toCanvasNameKey`の共通の規則）。
 * 手順：使えない文字を`_`へ → 前後の空白を除く → 末尾のピリオド・空白を除く → 先頭の`_`・`#`・`+`・空白を除く → 空なら`無題`。
 *
 * @param {string} canvasName キャンバス名（文字列以外は空として扱う）
 * @returns {string} ファイル名の拡張子を除いた部分（空なら既定の`無題`）
 */
function toFileBaseName(canvasName) {
    const source = typeof canvasName === 'string' ? canvasName : '';
    const base = source
        .replace(INVALID_FILE_NAME_CHARS, '_')
        .trim()
        .replace(TRAILING_DOTS_AND_SPACES, '')
        .replace(LEADING_MARK_AND_SPACES, '');
    return base || DEFAULT_FILE_BASE_NAME;
}

/**
 * 同じプロジェクトに同じ名前のキャンバスを置かない判定の、名前の比べ方の元を返す。
 *
 * 書き出すファイル名（拡張子を除く）が、大文字と小文字の違いを除いて同じなら同じ名前とする
 * （Windows のファイル名は大文字と小文字を区別しないため）。
 * 例：「Hero」と「hero」、「a/b」と「a_b」、「_hero」と「hero」、「+hero」・「#hero」と「hero」、「hero.」と「hero」は同じ。
 * 文字列以外・空は既定の`無題`として比べる。
 * 使うのは`CanvasLibrary`（`CanvasNameRules`の関数へ`toNameKey`として渡す）と`CharacterLibrary`（注入。`CharacterListRules`の関数へ`toNameKey`として渡す）と、
 * `CharacterExporter`（注入。`CharacterExportRules`の関数へ`toNameKey`として渡す）。
 * zipの中のパスが同じになるかの比べ方は、これではなく`DocumentFileIO.toZipPathKey`（同じく大文字と小文字を区別しない）。
 *
 * @param {string} canvasName キャンバス名（文字列以外は空として扱う）
 * @returns {string} 比べ方の元の文字列（ファイル名の拡張子を除いた部分を小文字にしたもの）
 */
export function toCanvasNameKey(canvasName) {
    return toFileBaseName(canvasName).toLowerCase();
}

/**
 * zipのファイル名に付ける日付時間の文字列`YYMMDD_HHMM`を作る（ローカルの年（下2桁）・月・日・時・分を2桁でそろえる）。
 * 例：2026年12月11日15時30分 → `261211_1530`。
 *
 * @param {Date} date 日付時間
 * @returns {string} `YYMMDD_HHMM`
 */
function toDateTimeStamp(date) {
    const two = (value) => String(value).padStart(2, '0');
    return two(date.getFullYear() % 100) + two(date.getMonth() + 1) + two(date.getDate())
        + '_' + two(date.getHours()) + two(date.getMinutes());
}

/**
 * 作業データファイルとスプライトのファイルの読み書き、および画像（下絵）の読み取り（デコード）を担うクラス。
 *
 * 作業データファイルは、開く・インポートで読み取るだけで、本アプリは書き出さない（既定の拡張子`.ozve.json`。拡張子`.json`の作業データファイルも読む）。
 * スプライトのファイルとは、スプライトのJS（`<名前>.js`）である。
 * スプライトのJSの拡張子（`.js`）・MIMEタイプ（`text/javascript`）・ファイル名の規則は本クラスが唯一の定義箇所である。
 * PNG画像の拡張子（`.png`）・MIMEタイプ（`image/png`）・ファイル名（スプライトのJSと同じ規則で拡張子だけ違う）・ダウンロードも本クラスが唯一の定義箇所である。
 * ファイルを開くときにキャンバス名から除く拡張子（`.ozve.json`・`.json`・`.js`）も本クラスが定める。
 * 開く・インポート・ドロップで読む名前の見分け（`isOpenableFileName`）とスプライトのJSの名前の見分け（`isSpriteModuleFileName`）も本クラスが定める。
 * zipの拡張子（`.zip`）・MIMEタイプ（`application/zip`）・ファイル名（`YYMMDD_HHMM_<名前>.zip`）・zipの中のフォルダ名の1段・
 * zipの中のパスが同じになるかの比べ方の元（`toZipPathKey`）・ダウンロード（`downloadZip`）も本クラスが唯一の定義箇所である（バイト列の組み立ては`ZipArchive`）。
 * キャラクターファイル（`+<名前>.js`）の名前の頭の印（`CHARACTER_MODULE_FILE_PREFIX`）・名前（`toCharacterModuleFileName`）・
 * ファイル名からのキャラクター名の元（`toCharacterName`。見分けには使わない）・ダウンロード（`downloadCharacterModule`）と、
 * zipの包みのフォルダ名（`toZipFolderName`）も本クラスが唯一の定義箇所である。
 * 書き出すファイル名が同じになるかの比べ方の元（モジュールの export 関数`toCanvasNameKey`）も本モジュールが定める。
 * 本クラスは作業データ・スプライトの形式・版・図形の知識を持たず、状態も持たない。
 * 例外・rejectは捕捉しない。呼び出し側で捕捉すること。
 */
export class DocumentFileIO {
    /**
     * テキストをスプライトのJS（`<名前>.js`）としてダウンロードする。
     *
     * @param {string} text ファイルの内容（スプライトのJSのテキスト。解釈しない）
     * @param {string} canvasName キャンバス名（ファイル名へ`toSpriteModuleFileName`で変換する）
     * @returns {void}
     */
    downloadSpriteModule(text, canvasName) {
        this.#downloadBlob(text, this.toSpriteModuleFileName(canvasName), SPRITE_MODULE_MIME_TYPE);
    }

    /**
     * テキストをキャラクターファイル（`+<名前>.js`）としてダウンロードする。
     *
     * @param {string} text ファイルの内容（キャラクターファイルのテキスト。解釈しない）
     * @param {string} characterName キャラクター名（ファイル名へ`toCharacterModuleFileName`で変換する）
     * @returns {void}
     */
    downloadCharacterModule(text, characterName) {
        this.#downloadBlob(text, this.toCharacterModuleFileName(characterName), SPRITE_MODULE_MIME_TYPE);
    }

    /**
     * `<canvas>`の絵をPNG（`<名前>.png`）としてダウンロードする。
     *
     * `canvas.toBlob`を`Promise`で包み、得た`Blob`を`#downloadBlob`へ渡す。`canvas`は解釈しない（`toBlob`を呼ぶだけ）。
     * `toBlob`が`null`を渡したらrejectする。例外・rejectは捕捉しない（呼び出し側で捕捉すること）。
     *
     * @param {HTMLCanvasElement} canvas PNGにする`<canvas>`
     * @param {string} canvasName キャンバス名（ファイル名へ`toPngFileName`で変換する）
     * @returns {Promise<void>} ダウンロードの開始後に解決する
     */
    async downloadPng(canvas, canvasName) {
        const blob = await new Promise((resolve, reject) => {
            canvas.toBlob((result) => {
                if (result === null) {
                    reject(new Error('DocumentFileIO: PNGのBlobを作れませんでした'));
                } else {
                    resolve(result);
                }
            }, PNG_IMAGE_MIME_TYPE);
        });
        this.#downloadBlob(blob, this.toPngFileName(canvasName), PNG_IMAGE_MIME_TYPE);
    }

    /**
     * 項目の並びをzip（`YYMMDD_HHMM_<名前>.zip`）にしてダウンロードする。
     *
     * `buildZipArchive`で組み立てたバイト列を`#downloadBlob`へ渡す。例外（zipの組み立ての上限超え・不正なパスなど）は捕捉しない。
     *
     * @param {Array<{path: string, content: (string|Uint8Array|null)}>} entries zipの項目（`ZipArchive`の`ZipEntry`。`/`で終わるパスはフォルダ）
     * @param {string} containerName zipの名前の元（プロジェクト名・フォルダ名。`toZipFileName`で変換する）
     * @param {Date} date zipの名前の日付時間と各項目の更新日時
     * @returns {void}
     */
    downloadZip(entries, containerName, date) {
        this.#downloadBlob(buildZipArchive(entries, date), this.toZipFileName(containerName, date), ZIP_ARCHIVE_MIME_TYPE);
    }

    /**
     * ファイルの内容をUTF-8のテキストとして読み取る（先頭のBOMは`Blob.text()`が除く）。
     * 失敗時はrejectする（呼び出し側で捕捉すること）。
     *
     * @param {File} file 読み取るファイル
     * @returns {Promise<string>} ファイルの内容
     */
    readText(file) {
        return file.text();
    }

    /**
     * 画像（ファイル・貼り付けた画像）をデコードして返す。中身は解釈しない。
     *
     * `<img>`ではなく`createImageBitmap`を使う（DOMの要素を作らずにデコードの成否が分かるため）。
     * 読めない・壊れた画像や、ブラウザがデコードできない形式（SVGなど）は`createImageBitmap`がrejectする。
     * 幅・高さが0の画像はrejectする。例外・rejectは捕捉しない（呼び出し側で捕捉すること）。
     *
     * @param {Blob} blob 読み取る画像（ファイル・貼り付けた画像）
     * @returns {Promise<{image: ImageBitmap, width: number, height: number}>} デコードした画像とその幅・高さ（画素）
     */
    async readImage(blob) {
        const image = await createImageBitmap(blob);
        if (!(image.width > 0 && image.height > 0)) {
            if (typeof image.close === 'function') {
                image.close();
            }
            throw new Error('DocumentFileIO: 画像の大きさが0です');
        }
        return { image, width: image.width, height: image.height };
    }

    /**
     * ファイルのファイル名を返す。
     *
     * @param {File} file 対象のファイル
     * @returns {string} ファイル名（拡張子を含む）
     */
    getFileName(file) {
        return file.name;
    }

    /**
     * キャンバス名をスプライトのJSのファイル名（`<名前>.js`）へ変換する。
     *
     * 規則：
     *   1. `\ / : * ? " < > |`と制御文字を`_`へ置換する。
     *   2. 前後の空白を除き、末尾のピリオドと空白を除く。
     *   3. 先頭の`_`・`#`・`+`と空白をすべて除く（`+`はキャラクターファイルの頭の印、`#`は頭に付いたファイルがGitHub Pagesで公開されないため。`_`も同じ理由で除く）。
     *   4. 結果が空なら既定の名前`無題`とする（連番は付けない）。
     *   5. 末尾に`.js`を付ける。
     * 開くときは`toCanvasName`が末尾の`.js`を1回だけ除くため、先頭の`_`・`#`・`+`・空白・使えない文字・末尾のピリオドを含まない名前は
     * 往復で変わらない（例：`a.json` → `a.json.js` → `a.json`）。
     * 名前の頭の`_`・`#`・`+`は規則3で除かれ、開いても戻らない（JSの往復で外れる。許容する判断）。
     *
     * @param {string} canvasName キャンバス名
     * @returns {string} ファイル名（拡張子`.js`を含む）
     */
    toSpriteModuleFileName(canvasName) {
        return this.#toBaseName(canvasName) + SPRITE_MODULE_EXTENSION;
    }

    /**
     * キャンバス名をPNGのファイル名（`<名前>.png`）へ変換する。
     * 規則は`toSpriteModuleFileName`と同じ（`#toBaseName`を共有）で、拡張子だけ`.png`。
     *
     * @param {string} canvasName キャンバス名
     * @returns {string} ファイル名（拡張子`.png`を含む）
     */
    toPngFileName(canvasName) {
        return this.#toBaseName(canvasName) + PNG_IMAGE_EXTENSION;
    }

    /**
     * キャラクター名をキャラクターファイルのファイル名（`+<名前>.js`）へ変換する。
     * 名前の規則は`toSpriteModuleFileName`と同じ（`#toBaseName`を共有）で、頭に`CHARACTER_MODULE_FILE_PREFIX`（`+`）を付ける。
     * 例：`hero`・`+hero` → `+hero.js`、空 → `+無題.js`。
     *
     * @param {string} characterName キャラクター名
     * @returns {string} ファイル名（頭の`+`と拡張子`.js`を含む）
     */
    toCharacterModuleFileName(characterName) {
        return CHARACTER_MODULE_FILE_PREFIX + this.#toBaseName(characterName) + SPRITE_MODULE_EXTENSION;
    }

    /**
     * 名前をzipの中のフォルダ名の1段・zipの包みのフォルダ名へ変換する。
     * 規則は`toFileBaseName`（使えない文字を`_`・前後の空白と末尾のピリオドを除く・先頭の`_`・`#`・`+`と空白を除く・空なら`無題`）の1か所で、
     * `toSpriteModuleFileName`と拡張子を除いて同じ。
     *
     * @param {string} name プロジェクト名・フォルダ名（文字列以外は空として扱う）
     * @returns {string} フォルダ名の1段（`/`を含まない）
     */
    toFolderName(name) {
        return this.#toBaseName(name);
    }

    /**
     * プロジェクト名・フォルダ名をzipのファイル名（`YYMMDD_HHMM_<名前>.zip`）へ変換する。
     * 名前の規則は`toFolderName`と同じ。日付時間は`date`のローカルの年（下2桁）・月・日・時・分（例 `261211_1530`）。
     *
     * @param {string} containerName プロジェクト名・フォルダ名
     * @param {Date} date 日付時間
     * @returns {string} ファイル名（拡張子`.zip`を含む）
     */
    toZipFileName(containerName, date) {
        return this.toZipFolderName(containerName, date) + ZIP_ARCHIVE_EXTENSION;
    }

    /**
     * 名前をzipの包みのフォルダ名（`YYMMDD_HHMM_<名前>`。拡張子なし）へ変換する。
     * 日付と名前の決まりはここの1か所で、`toZipFileName`はこれに`.zip`を付ける。名前の規則は`toFolderName`と同じ。
     *
     * @param {string} containerName プロジェクト名・フォルダ名・キャラクター名
     * @param {Date} date 日付時間
     * @returns {string} フォルダ名（`/`を含まない）
     */
    toZipFolderName(containerName, date) {
        return toDateTimeStamp(date) + '_' + this.#toBaseName(containerName);
    }

    /**
     * zipの中のパスが同じになるかの比べ方の元の文字列を返す。
     *
     * 末尾の`/`を1つ除き、小文字にする（例：`背景/Ship.js`と`背景/ship.js`、`A/`と`a`は同じ）。
     * 大文字と小文字を区別しないのは`toCanvasNameKey`と同じ理由（Windows のファイル名は区別しない）。
     * zipの中のパスの比べ方の規則は本メソッドだけに置く。使うのは`CanvasZipRules.listCanvasZipEntries`（`CanvasZipExporter`が`toPathKey`として渡す）。
     *
     * @param {string} path zipの中のパス（フォルダは末尾`/`付きでも可）
     * @returns {string} 比べ方の元の文字列
     */
    toZipPathKey(path) {
        const source = typeof path === 'string' ? path : '';
        return (source.endsWith('/') ? source.slice(0, -1) : source).toLowerCase();
    }

    /**
     * ファイル名をキャンバス名の元になる文字列へ変換する。
     *
     * 本メソッドは末尾の`.ozve.json`・`.json`・`.js`のいずれか（大文字小文字を区別しない）を1回だけ除く
     * （`.ozve.json`があれば`.ozve`ごと除く。拡張子`.json`の作業データファイルも、スプライトのJSも開ける）。
     * 例：`ship.js` → `ship`、`a.json.js` → `a.json`、`a.js.ozve.json` → `a.js`。
     * 前後の空白の除去・文字数の切り詰め・空の場合の命名は、`CanvasLibrary`が名前の規則（`edit/CanvasNameRules`の`normalizeName`・`nextUntitledCanvasName`）で行う。
     *
     * @param {string} fileName ファイル名
     * @returns {string} 末尾の拡張子を1回だけ除いた文字列
     */
    toCanvasName(fileName) {
        const source = typeof fileName === 'string' ? fileName : '';
        return source.replace(FILE_EXTENSION_PATTERN, '');
    }

    /**
     * キャラクターファイルのファイル名をキャラクター名の元になる文字列へ変換する。
     *
     * `toCanvasName`（末尾の拡張子を1回除く）の結果が`CHARACTER_MODULE_FILE_PREFIX`で始まれば、その1文字分を1回だけ除く。
     * 例：`+hero.js` → `hero`、`+hero (2).js` → `hero (2)`、`hero.js` → `hero`、`++a.js` → `+a`、文字列以外 → 空。
     * キャラクターファイルかどうかの見分けには使わない（見分けはファイルの中身。頭の印の有無で決めない）。
     * 前後の空白の除去・文字数の切り詰め・空の場合の命名は、`CharacterLibrary`が名前の規則（`normalizeName`・`nextCharacterName`）で行う。
     *
     * @param {string} fileName ファイル名
     * @returns {string} 末尾の拡張子と頭の印1つを除いた文字列
     */
    toCharacterName(fileName) {
        const name = this.toCanvasName(fileName);
        return name.startsWith(CHARACTER_MODULE_FILE_PREFIX) ? name.slice(CHARACTER_MODULE_FILE_PREFIX.length) : name;
    }

    /**
     * 開く・インポート（ドロップを含む）で読む名前か（末尾が`.ozve.json`・`.json`・`.js`のいずれか。大文字小文字を区別しない）。
     *
     * メニューの「開く」「インポート」の`accept`（`index.html`）と同じ範囲。
     * `toCanvasName`と同じ正規表現`FILE_EXTENSION_PATTERN`の1か所を使う。
     * 使い手は`edit/CanvasDropRules`の`planDropImport`（注入の`fileIO`経由）。
     *
     * @param {string} fileName ファイル名
     * @returns {boolean} 読む名前なら`true`（文字列以外は`false`）
     */
    isOpenableFileName(fileName) {
        return typeof fileName === 'string' && FILE_EXTENSION_PATTERN.test(fileName);
    }

    /**
     * スプライトのJSの名前か（末尾が`SPRITE_MODULE_EXTENSION`（`.js`）。大文字小文字を区別しない）。
     *
     * 使い手はフォルダの中の見分け（フォルダの中は`.js`だけを読む。`edit/CanvasDropRules`の`planDropImport`が注入の`fileIO`経由で呼ぶ）。
     *
     * @param {string} fileName ファイル名
     * @returns {boolean} スプライトのJSの名前なら`true`（文字列以外は`false`）
     */
    isSpriteModuleFileName(fileName) {
        return typeof fileName === 'string' && fileName.toLowerCase().endsWith(SPRITE_MODULE_EXTENSION);
    }

    /**
     * Blobを作成して`<a download>`でダウンロードする（スプライトのJS・キャラクターファイル・PNG・zipのダウンロードの手順）。
     *
     * 手順：Blobを作成しオブジェクトURLを得る → 非表示の`<a download>`を`document.body`へ追加して`click()` → 削除。
     * オブジェクトURLの解放は`try/finally`で必ず予約し、`OBJECT_URL_REVOKE_DELAY_MS`（10秒）後に行う。
     * 理由：ブラウザによってはダウンロードの開始が`click()`より後になり、直後に解放すると失敗するため。
     * ダウンロードの準備中の例外はそのまま投げる（呼び出し側で捕捉すること）。
     *
     * @param {string|Blob|Uint8Array} content ファイルの内容（文字列・Blob・バイト列）
     * @param {string} fileName ダウンロードのファイル名
     * @param {string} mimeType BlobのMIMEタイプ
     * @returns {void}
     */
    #downloadBlob(content, fileName, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        try {
            const link = document.createElement('a');
            link.href = url;
            link.download = fileName;
            link.hidden = true;
            document.body.appendChild(link);
            try {
                link.click();
            } finally {
                link.remove();
            }
        } finally {
            setTimeout(() => URL.revokeObjectURL(url), OBJECT_URL_REVOKE_DELAY_MS);
        }
    }

    /**
     * キャンバス名からファイル名の拡張子を除いた部分を求める（スプライトのJS・PNG・キャラクターファイルのファイル名・zipのフォルダ名・zipのファイル名の共通の手順）。
     *
     * @param {string} canvasName キャンバス名（文字列以外は空として扱う）
     * @returns {string} ファイル名の拡張子を除いた部分（空なら既定の`無題`）
     */
    #toBaseName(canvasName) {
        return toFileBaseName(canvasName);
    }
}
