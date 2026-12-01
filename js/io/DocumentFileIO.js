/**
 * 責務：作業データファイル・スプライトのJSのブラウザ内での読み取り（Fileの読み取り）と、スプライトのJSのダウンロード（Blob）、
 * ファイル名とキャンバス名の変換を担う。中身は解釈しない（文字列として受け渡す）。
 */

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
 * 先頭の`_`と空白の正規表現（スプライトのJSのファイル名で除く）。
 * @type {RegExp}
 */
const LEADING_UNDERSCORES_AND_SPACES = /^[_\s]+/u;

/**
 * ファイル名末尾の拡張子（`.ozve.json`・`.json`・`.js`のいずれか、大文字小文字を区別しない）の正規表現。
 * `.ozve.json`があれば`.ozve`ごと除く。
 * @type {RegExp}
 */
const FILE_EXTENSION_PATTERN = /(?:\.ozve)?\.json$|\.js$/i;

/**
 * 作業データファイルとスプライトのファイルの読み書きを担うクラス。
 *
 * 作業データファイルは、開く・インポートで読み取るだけで、本アプリは書き出さない（既定の拡張子`.ozve.json`。拡張子`.json`の作業データファイルも読む）。
 * スプライトのファイルとは、スプライトのJS（`<名前>.js`）である。
 * スプライトのJSの拡張子（`.js`）・MIMEタイプ（`text/javascript`）・ファイル名の規則は本クラスが唯一の定義箇所である。
 * ファイルを開くときにキャンバス名から除く拡張子（`.ozve.json`・`.json`・`.js`）も本クラスが定める。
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
     *   3. 先頭の`_`と空白をすべて除く（組み立て用のJSは名前の頭に`_`を付け、パーツのJSは付けないため）。
     *   4. 結果が空なら既定の名前`無題`とする（連番は付けない）。
     *   5. 末尾に`.js`を付ける。
     * 開くときは`toCanvasName`が末尾の`.js`を1回だけ除くため、先頭の`_`・空白・使えない文字・末尾のピリオドを含まない名前は
     * 往復で変わらない（例：`a.json` → `a.json.js` → `a.json`）。
     * 名前の頭の`_`は規則3で除かれ、開いても戻らない（JSの往復で外れる。許容する判断）。
     *
     * @param {string} canvasName キャンバス名
     * @returns {string} ファイル名（拡張子`.js`を含む）
     */
    toSpriteModuleFileName(canvasName) {
        return this.#toBaseName(canvasName) + SPRITE_MODULE_EXTENSION;
    }

    /**
     * ファイル名をキャンバス名の元になる文字列へ変換する。
     *
     * 本メソッドは末尾の`.ozve.json`・`.json`・`.js`のいずれか（大文字小文字を区別しない）を1回だけ除く
     * （`.ozve.json`があれば`.ozve`ごと除く。拡張子`.json`の作業データファイルも、スプライトのJSも開ける）。
     * 例：`ship.js` → `ship`、`a.json.js` → `a.json`、`a.js.ozve.json` → `a.js`。
     * 前後の空白の除去・文字数の切り詰め・空の場合の命名は`CanvasLibrary`が名前の変更と同じ規則で行う。
     *
     * @param {string} fileName ファイル名
     * @returns {string} 末尾の拡張子を1回だけ除いた文字列
     */
    toCanvasName(fileName) {
        const source = typeof fileName === 'string' ? fileName : '';
        return source.replace(FILE_EXTENSION_PATTERN, '');
    }

    /**
     * Blobを作成して`<a download>`でダウンロードする（スプライトのJSのダウンロードの手順）。
     *
     * 手順：Blobを作成しオブジェクトURLを得る → 非表示の`<a download>`を`document.body`へ追加して`click()` → 削除。
     * オブジェクトURLの解放は`try/finally`で必ず予約し、`OBJECT_URL_REVOKE_DELAY_MS`（10秒）後に行う。
     * 理由：ブラウザによってはダウンロードの開始が`click()`より後になり、直後に解放すると失敗するため。
     * ダウンロードの準備中の例外はそのまま投げる（呼び出し側で捕捉すること）。
     *
     * @param {string} text ファイルの内容
     * @param {string} fileName ダウンロードのファイル名
     * @param {string} mimeType BlobのMIMEタイプ
     * @returns {void}
     */
    #downloadBlob(text, fileName, mimeType) {
        const blob = new Blob([text], { type: mimeType });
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
     * キャンバス名からスプライトのJSのファイル名の拡張子を除いた部分を求める（スプライトのJSのファイル名の手順）。
     *
     * @param {string} canvasName キャンバス名（文字列以外は空として扱う）
     * @returns {string} ファイル名の拡張子を除いた部分（空なら既定の`無題`）
     */
    #toBaseName(canvasName) {
        const source = typeof canvasName === 'string' ? canvasName : '';
        const base = source
            .replace(INVALID_FILE_NAME_CHARS, '_')
            .trim()
            .replace(TRAILING_DOTS_AND_SPACES, '')
            .replace(LEADING_UNDERSCORES_AND_SPACES, '');
        return base || DEFAULT_FILE_BASE_NAME;
    }
}
