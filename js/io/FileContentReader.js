/**
 * 責務: 開く・インポートで選ばれたファイルのテキストを中身で判別し（スプライトのJS・注入で受ける種類のファイル）、
 * 作業データ（スプライトはsource、無ければelementsから組み立てた図形データ）をDocumentSerializerへ渡す読み込みの入口を担う。JSは実行しない。DOMに依存しない。
 */
import { DocumentSerializer } from './DocumentSerializer.js';
import { SpriteSerializer } from './SpriteSerializer.js';
import { CodeExporter } from './CodeExporter.js';
import { DrawElementReader } from './DrawElementReader.js';

/**
 * @typedef {{status: string, formatVersion?: number}} FileKindReadResult
 *   （'ok' は読めた。ほかのキーは種類ごとの中身で、ここでは解釈しない。'unsupportedVersion' は新しい版で formatVersion を持つ。'notCharacter' はその種類のファイルではない）
 */

/**
 * スプライトのJS以外のファイルの種類の読み取り1件（注入で受ける。本ファイルは種類ごとの形を知らない）。
 *
 * ■ 種類を1つ足すときに書き足す所
 *   1. `main.js`が`CanvasFileOperations`へ渡す`fileKinds`の並びへの登録
 *   2. 読んだ後の受け口`edit/CanvasFileOperations`（開く・インポート・ドロップの`kind`の分岐）
 *   3. `edit/CanvasDropImporter`（`DropReadOutcome`の`kind`と手順の分岐）
 *
 * @typedef {Object} FileKindReader
 * @property {string} kind 種類の名前（`readFileText` の結果の `kind` になる。例：'character'）
 * @property {string} label 警告の文に使う呼び名（例：キャラクターファイル）
 * @property {(text: string) => FileKindReadResult} readText テキストを読む関数（例外を投げない）
 */

/**
 * `readFileText`の結果。ファイル名の頭の印ではなく中身で決まる。
 * - `kind: 'canvas'`：キャンバスのファイル（スプライトのJS）、または読み込めなかったファイル。`result`は`DocumentSerializer`と同じ形。
 * - `kind`が`FileKindReader.kind`（例：`'character'`）：その種類のファイル。`result`は`readText`の結果で、`status`は`'ok'`か`'unsupportedVersion'`（どの種類にも当たらなければ`'canvas'`の読み込み不可になる）。
 * @typedef {{ kind: 'canvas', result: import('./DocumentSerializer.js').DeserializeResult }
 *   | { kind: string, result: FileKindReadResult }} FileReadResult
 */

/**
 * 開く・インポートで選ばれたファイルのテキストから図形を復元する入口（静的メソッドのみ。状態を持たない）。
 * 呼び出し元は`CanvasFileOperations`（`readFileText`）、`tools/check-ozve`（`deserializeFromText`）。
 *
 * ■ 判別の順序（`readFileText`。`deserializeFromText`は1・2だけ）
 *   1. `CodeExporter.extractSpriteDataText(text)`でスプライトデータのJSONのテキストを取り出し
 *      （JSは実行しない。`import`・`eval`・`Function`を使わない）、`JSON.parse`して`data`とする。
 *      取り出せない・`JSON.parse`に失敗した場合は読み込み不可。
 *   2. `data`を`SpriteSerializer.checkFormat(data)`で判別する。
 *   3. （`readFileText`だけ）1で`extractSpriteDataText`が`null`（スプライトのデータが無い）のときに限り、
 *      渡された種類の読み取り（`fileKinds`）を順に`readText(text)`で見る。`'ok'`・`'unsupportedVersion'`ならその種類のファイル（`kind`はその`FileKindReader.kind`。
 *      `'unsupportedVersion'`は`console.warn`を1回）、ほかの`status`なら次の種類を見る。どれも当たらなければ1の読み込み不可（`kind: 'canvas'`）。
 *      3を最後に置く理由：スプライトの宣言の行があるテキストの判別の結果を、ほかの種類の判別が変えないようにするため
 *      （スプライトの宣言の行が無いテキストだけがほかの種類の判別を通る）。
 *
 *   | checkFormatの結果      | 結果                                                                        |
 *   | ---------------------- | --------------------------------------------------------------------------- |
 *   | 'notSprite'            | 読み込み不可                                                                |
 *   | 'unsupportedVersion'   | 読み込み不可                                                                |
 *   | 'supported'            | `source`のキーがあれば`DocumentSerializer.deserialize(data.source)`（`source`入りのJS：本アプリが書き出したJS）。無ければ`elements`から組み立てる（`source`のキーを持たないスプライトのJS：ほかが作ったJS） |
 *
 * ■ 規則
 *   - `source`のキーがあれば`source`だけを使い、`elements`・`bounds`は読まない（`null`・不正な値も読み込み不可。`elements`から組み立てない）。
 *   - `source`のキーが無ければ、`elements`が配列でない場合は読み込み不可、配列なら
 *     `DocumentSerializer.deserializeShapeElements(elements, DrawElementReader.toShapeData, DrawElementReader.toCompoundPathShapeData, DrawElementReader.toOpacity, DrawElementReader.toGroupLayer, DrawElementReader.toClipGroup)`で図形を組み立てる（図形1つの要素の不透明度は`toOpacity`で読み、行の属性にする。`group`の要素は`toGroupLayer`で読み、不透明度を持つフォルダにする。`clip`の要素は`toClipGroup`で読み、切り抜きのフォルダにする）
 *     （`bounds`は読まない。読めない要素は読み飛ばして`skipped`に記録。名前は自動、表示・ロックは既定）。
 *     `compoundPath`の要素は、輪郭ごとの図形データの並び（`DrawElementReader`）を`DocumentSerializer`が複合パスのフォルダに組み立てて読む。
 *   - 全体失敗の警告（`console.warn`）はどの経路でも1回（本クラス自身が判定した読み込み不可は本クラスが、
 *     `DocumentSerializer`の判定による失敗は`DocumentSerializer`が出す）。
 *   - 例外を投げない。引数・取り出した値を書き換えない。
 *   - 識別子・版の値は`SpriteSerializer`、JSの形は`CodeExporter`、ほかの種類のファイルの識別子・版・形は渡された`readText`の持ち主、
 *     描画要素→図形データの変換は`DrawElementReader`、作業データ・旧版の変換と読み飛ばしの記録は`DocumentSerializer`だけが知る。
 */
export class FileContentReader {
    /**
     * ファイルのテキストを中身で判別する（ファイル名は見ない）。例外を投げない。
     * 手順1・2の結果（`kind: 'canvas'`の`result`）は`deserializeFromText`と同じ。判別の順序は本クラスのJSDocの■を参照。
     * @param {string} text - ファイルのテキスト
     * @param {FileKindReader[]} [fileKinds] - スプライトのJS以外の種類の読み取り（並びの順に見る。省くとスプライトのJSだけを読む）
     * @returns {FileReadResult} 判別の結果
     */
    static readFileText(text, fileKinds = []) {
        if (CodeExporter.extractSpriteDataText(text) === null) {
            for (const fileKind of fileKinds) {
                const read = fileKind.readText(text);
                if (read.status === 'ok') {
                    return { kind: fileKind.kind, result: read };
                }
                if (read.status === 'unsupportedVersion') {
                    console.warn('FileContentReader: 新しい版の' + fileKind.label + 'のため読み込めません（版 ' + read.formatVersion + '）');
                    return { kind: fileKind.kind, result: read };
                }
            }
        }
        return { kind: 'canvas', result: FileContentReader.#deserializeFromModule(text) };
    }

    /**
     * ファイルのテキストを中身で判別し、アイテムの入れ子（`items`）と図形（`shapes`）を復元する。例外を投げない。
     * 本アプリが書き出した形から外れたJS（手で整形し直したJS等）は読み込まない（スプライトデータのJSONを取り出せず読み込み不可）。
     * `compoundPath`は複合パスのフォルダ（自動の名前「フォルダ n」・表示・ロックなし）の中に、輪郭ごとの図形（自動の名前。線・塗り・太さはすべて要素の値）として戻る。
     * `group`の要素は不透明度を持つフォルダ（自動の名前・表示・ロックなし）として戻り、中の要素を中身に読む（中の`compoundPath`はその中の複合パスのフォルダとして戻る。見た目は同じ）。
     * 内側のフォルダは書き出しに無いため戻らず、平らに外側の複合パスのフォルダ1つの中に並ぶ。隠れていた図形は戻らない。
     * 輪郭を変換できない要素は要素ごと1件の読み飛ばし、図形データとして不正な輪郭はその図形だけ読み飛ばす（フォルダと残りは入る）。
     * エディタが書き出すJSには、変換できない輪郭も不正な輪郭も現れない。
     * @param {string} text - ファイルのテキスト（スプライトのJS。それ以外は読み込み不可）
     * @returns {import('./DocumentSerializer.js').DeserializeResult} 結果オブジェクト（`DocumentSerializer`の結果と同じ形）
     */
    static deserializeFromText(text) {
        return FileContentReader.#deserializeFromModule(text);
    }

    /**
     * ファイルのテキストをスプライトのJSとして判別し図形を復元する。例外を投げない。
     * @param {string} text - ファイルのテキスト
     * @returns {import('./DocumentSerializer.js').DeserializeResult} 結果オブジェクト
     */
    static #deserializeFromModule(text) {
        let data;
        const dataText = CodeExporter.extractSpriteDataText(text);
        if (dataText === null) {
            return FileContentReader.#failure('テキストからスプライトのJSのデータを取り出せません');
        }
        try {
            data = JSON.parse(dataText);
        } catch (embeddedError) {
            return FileContentReader.#failure('スプライトのJSに埋め込まれたデータをJSONとして解析できません');
        }

        const check = SpriteSerializer.checkFormat(data);
        if (check === 'notSprite') {
            return FileContentReader.#failure('JSに埋め込まれたデータがスプライトではありません');
        }
        if (check === 'unsupportedVersion') {
            return FileContentReader.#failure('対応していないスプライトの書き出し形式の版です');
        }
        if (Object.hasOwn(data, 'source')) {
            return DocumentSerializer.deserialize(data.source);
        }
        if (!Array.isArray(data.elements)) {
            return FileContentReader.#failure('スプライトのelementsが配列ではありません');
        }
        return DocumentSerializer.deserializeShapeElements(
            data.elements,
            (element) => DrawElementReader.toShapeData(element),
            (element) => DrawElementReader.toCompoundPathShapeData(element),
            (element) => DrawElementReader.toOpacity(element),
            (element) => DrawElementReader.toGroupLayer(element),
            (element) => DrawElementReader.toClipGroup(element)
        );
    }

    /**
     * 本クラス自身が判定した読み込み不可の結果オブジェクトを生成し、console.warnで1回報告する。
     * @param {string} reason - 読み込み不可の理由
     * @returns {import('./DocumentSerializer.js').DeserializeResult} ok=false・items/shapes/skippedが空配列の結果オブジェクト
     */
    static #failure(reason) {
        console.warn('FileContentReader: ファイルを読み込めませんでした: ' + reason);
        return { ok: false, items: [], shapes: [], skipped: [], error: reason };
    }
}
