/**
 * 責務: ドラッグ＆ドロップ・貼り付けで渡されたデータ（DataTransfer の形のオブジェクト）から、下絵にする画像のファイルを選ぶ規則を、状態を持たない関数として提供する。
 * DOMの型（instanceof）を使わず、渡されたオブジェクトのプロパティ（types・files・items・kind・getAsFile・type）だけを見る。
 */

// 置き場所の理由：DataTransfer・File の決まりを解釈するので、DOMを知らない edit/ には置かない。
// 使い手は wiring/UnderlayWiring、io/DroppedItemReader（collectTransferFiles）、wiring/FileDropWiring（hasDraggedFiles）、
// main.js（isImageFile を edit/CanvasDropImporter へ注入）。
// instanceof を使わない理由：node --test でプレーンなオブジェクトの偽物で確かめるため。import なし。

/**
 * 値が配列風（`length` が数）の null でないオブジェクトか。
 * @param {*} value 調べる値
 * @returns {boolean} 配列風なら true
 */
function isArrayLike(value) {
    return value !== null
        && typeof value === 'object'
        && typeof value.length === 'number';
}

/**
 * ドラッグ中のデータにファイルが含まれるかを返す。
 * `dragover` では `files` が空のため、`types` に `'Files'` があるかで見る。
 * @param {*} transfer DataTransfer の形のオブジェクト
 * @returns {boolean} ファイルを含むなら true
 */
export function hasDraggedFiles(transfer) {
    if (transfer === null || typeof transfer !== 'object') {
        return false;
    }
    if (!isArrayLike(transfer.types)) {
        return false;
    }
    return Array.from(transfer.types).includes('Files');
}

/**
 * 渡されたデータからファイルを集める。`files` が1つ以上あればそれ、無ければ `items` のうち
 * `kind === 'file'` のものの `getAsFile()` の結果（`null` は除く。貼り付けで `files` が空のブラウザに備える）。
 * 戻り値はいつも新しい配列で、引数は書き換えない。
 * @param {*} transfer DataTransfer の形のオブジェクト
 * @returns {Array<Object>} ファイルの配列（無ければ空）
 */
export function collectTransferFiles(transfer) {
    if (transfer === null || typeof transfer !== 'object') {
        return [];
    }
    if (isArrayLike(transfer.files) && transfer.files.length >= 1) {
        return Array.from(transfer.files);
    }
    if (!isArrayLike(transfer.items)) {
        return [];
    }
    const collected = [];
    for (const item of Array.from(transfer.items)) {
        if (item === null || typeof item !== 'object') {
            continue;
        }
        if (item.kind !== 'file' || typeof item.getAsFile !== 'function') {
            continue;
        }
        const file = item.getAsFile();
        if (file !== null && typeof file === 'object') {
            collected.push(file);
        }
    }
    return collected;
}

/**
 * ファイルが画像か。画像の判定の1か所（`pickFirstImageFile` と `edit/CanvasDropImporter` へ注入される判定）。
 * `image/*` の判定は `type` だけで行い、読めるかはデコード（`DocumentFileIO.readImage`）で決まる。
 * @param {*} file ファイルの形のオブジェクト
 * @returns {boolean} オブジェクトで `type` が文字列かつ `'image/'` で始まるなら true
 */
export function isImageFile(file) {
    return file !== null && typeof file === 'object'
        && typeof file.type === 'string' && file.type.startsWith('image/');
}

/**
 * ファイルの配列から、先頭の画像のファイルを返す。判定は `isImageFile`。
 * @param {*} files ファイルの配列
 * @returns {Object|null} 最初の画像のファイル。無ければ（配列でなければ）null
 */
export function pickFirstImageFile(files) {
    if (!Array.isArray(files)) {
        return null;
    }
    for (const file of files) {
        if (isImageFile(file)) {
            return file;
        }
    }
    return null;
}
