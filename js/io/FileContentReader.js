/**
 * 責務: 開く・インポートで選ばれたファイルのテキストを中身で判別し（作業データのJSON・スプライトのJS）、
 * 作業データ（スプライトはsource、無ければelementsから組み立てた図形データ）をDocumentSerializerへ渡す読み込みの入口を担う。JSは実行しない。DOMに依存しない。
 */
import { DocumentSerializer } from './DocumentSerializer.js';
import { SpriteSerializer } from './SpriteSerializer.js';
import { CodeExporter } from './CodeExporter.js';
import { DrawElementReader } from './DrawElementReader.js';

/**
 * 開く・インポートで選ばれたファイルのテキストから図形を復元する入口（静的メソッドのみ。状態を持たない）。
 * 呼び出し元は`CanvasFileOperations`（`edit/`）。
 *
 * ■ 判別の順序
 *   1. `JSON.parse(text)`を試す。成功すれば、その値を作業データとしてのみ扱い、`SpriteSerializer.checkFormat`を通さずに
 *      `DocumentSerializer.deserialize(data)`の結果を返す（「JSONから」）。スプライトのJSON（`format: "oz-vector-editor-sprite"`）も
 *      ここで作業データとして判定され、`DocumentSerializer`の形式違いで読み込み不可になる。
 *   2. 失敗したら`CodeExporter.extractSpriteDataText(text)`でスプライトデータのJSONのテキストを取り出し
 *      （JSは実行しない。`import`・`eval`・`Function`を使わない）、`JSON.parse`して`data`とする（「JSから」）。
 *      取り出せない・`JSON.parse`に失敗した場合は読み込み不可。
 *   3. 「JSから」の`data`だけを`SpriteSerializer.checkFormat(data)`で判別する。
 *
 *   | checkFormatの結果      | 「JSから」                                                                  |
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
 *     `DocumentSerializer`の判定による失敗は`DocumentSerializer`が出す。スプライトのJSONは後者）。
 *   - JSONの結果は`DocumentSerializer.deserializeFromString`と同じ分類になる
 *     （JSONとして解析できない場合の`error`の文字列と警告の出し手のみ異なる）。
 *   - 例外を投げない。引数・取り出した値を書き換えない。
 *   - 識別子・版の値は`SpriteSerializer`、JSの形は`CodeExporter`、描画要素→図形データの変換は`DrawElementReader`、
 *     作業データ・旧版の変換と読み飛ばしの記録は`DocumentSerializer`だけが知る。
 */
export class FileContentReader {
    /**
     * ファイルのテキストを中身で判別し、アイテムの入れ子（`items`）と図形（`shapes`）を復元する。例外を投げない。
     * 本アプリが書き出した形から外れたJS（手で整形し直したJS等）は読み込まない（スプライトデータのJSONを取り出せず読み込み不可）。
     * `compoundPath`は複合パスのフォルダ（自動の名前「フォルダ n」・表示・ロックなし）の中に、輪郭ごとの図形（自動の名前。線・塗り・太さはすべて要素の値）として戻る。
     * `group`の要素は不透明度を持つフォルダ（自動の名前・表示・ロックなし）として戻り、中の要素を中身に読む（中の`compoundPath`はその中の複合パスのフォルダとして戻る。見た目は同じ）。
     * 内側のフォルダは書き出しに無いため戻らず、平らに外側の複合パスのフォルダ1つの中に並ぶ。隠れていた図形は戻らない。
     * 輪郭を変換できない要素は要素ごと1件の読み飛ばし、図形データとして不正な輪郭はその図形だけ読み飛ばす（フォルダと残りは入る）。
     * エディタが書き出すJSには、変換できない輪郭も不正な輪郭も現れない。
     * @param {string} text - ファイルのテキスト（作業データのJSON・スプライトのJS。スプライトのJSONは作業データとして判定され読み込み不可）
     * @returns {import('./DocumentSerializer.js').DeserializeResult} 結果オブジェクト（`DocumentSerializer`の結果と同じ形）
     */
    static deserializeFromText(text) {
        let parsed;
        try {
            parsed = JSON.parse(text);
        } catch (jsonError) {
            return FileContentReader.#deserializeFromModule(text);
        }
        return DocumentSerializer.deserialize(parsed);
    }

    /**
     * JSONとして解析できなかったテキストを、スプライトのJSとして判別し図形を復元する。例外を投げない。
     * @param {string} text - ファイルのテキスト
     * @returns {import('./DocumentSerializer.js').DeserializeResult} 結果オブジェクト
     */
    static #deserializeFromModule(text) {
        let data;
        const dataText = CodeExporter.extractSpriteDataText(text);
        if (dataText === null) {
            return FileContentReader.#failure('JSONとして解析できず、スプライトのJSからも取り出せません');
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
