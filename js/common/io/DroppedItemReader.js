/**
 * 責務: ドラッグ＆ドロップで落とした物（ファイル・フォルダ）の取り出しと、落としたフォルダの中身（入れ子のフォルダ・ファイル）の読み取りを担う。
 * DOMの型（instanceof）を使わず、渡されたオブジェクトのプロパティ（items・kind・webkitGetAsEntry・getAsFile・isDirectory・isFile・createReader・readEntries・file・name）だけを見る。
 * どのファイルを読むかは決めない（規則は edit/CanvasDropRules）。
 */
import { collectTransferFiles } from '../core/UnderlayTransferRules.js';

// 置き場所の理由：ブラウザのファイル系 API（DataTransferItem・FileSystemEntry）を扱うので、DOMを知らない edit/ には置かない。
// 使い手は main.js（wiring/FileDropWiring へ captureDroppedItems を、edit/CanvasDropImporter へ readDroppedFolder を注入）。
// instanceof を使わない理由：node --test でプレーンなオブジェクトの偽物で確かめるため。
// import は core/UnderlayTransferRules の collectTransferFiles だけ（js/common/io/ -> js/common/core/ は自由）。

/**
 * 落としたフォルダ1つ（中身は未読。読むのは `readDroppedFolder`）。
 * @typedef {Object} CapturedFolder
 * @property {string} name フォルダの名前
 * @property {Object} entry 中身を読むための FileSystemDirectoryEntry の形のオブジェクト（呼び出し側は中を見ない不透明な値）
 */

/**
 * `captureDroppedItems` の結果。
 * @typedef {Object} CapturedDrop
 * @property {Array<Object>} files 落とした物のうち、フォルダでないもの（File の形のオブジェクト）
 * @property {Array<CapturedFolder>} folders 落としたフォルダ（落とした順）
 */

/**
 * `readDroppedFolder` の結果（読み終えたフォルダの中身。並べ替えない）。
 * @typedef {Object} DroppedFolder
 * @property {string} name フォルダの名前
 * @property {Array<DroppedFolder>} folders 中のフォルダ
 * @property {Array<{ name: string, file: (Object|null) }>} files 中のファイル。`file` は File が得られなければ null
 * @property {boolean} incomplete 中身の一覧を最後まで読めなかったか（読めた分だけが入っている）
 */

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
 * 項目のエントリを取り出す。`webkitGetAsEntry` が関数でない・例外・結果がオブジェクトでないときは null。
 * @param {Object} item DataTransferItem の形のオブジェクト
 * @returns {Object|null} FileSystemEntry の形のオブジェクト。得られなければ null
 */
function getEntryOf(item) {
    if (typeof item.webkitGetAsEntry !== 'function') {
        return null;
    }
    try {
        const entry = item.webkitGetAsEntry();
        return entry !== null && typeof entry === 'object' ? entry : null;
    } catch (error) {
        return null;
    }
}

/**
 * 項目からファイルを取り出す。`getAsFile` が関数でない・例外・`null` のときは null。
 * @param {Object} item DataTransferItem の形のオブジェクト
 * @returns {Object|null} File の形のオブジェクト。得られなければ null
 */
function getFileOf(item) {
    if (typeof item.getAsFile !== 'function') {
        return null;
    }
    try {
        const file = item.getAsFile();
        return file !== null && typeof file === 'object' ? file : null;
    } catch (error) {
        return null;
    }
}

/**
 * 落とした物を取り出す。同期で、例外を投げない。
 * **`drop` のイベントの中で `await` を挟まずに呼ぶこと。** `DataTransferItem`（`webkitGetAsEntry`・`getAsFile`）は
 * イベントの処理が終わると使えなくなる。ここでフォルダのエントリとファイルを取り切り、中身の読み取り（非同期）は
 * その後に `readDroppedFolder` で行う。
 * どのファイルを読むかは決めない（取り出すだけ。規則は `edit/CanvasDropRules`）。
 * 1. `transfer` がオブジェクトでなければ空。
 * 2. `transfer.items` が配列風で1つ以上あれば、`kind === 'file'` の項目を順に見る。`webkitGetAsEntry` の結果が
 *    ディレクトリ（`isDirectory === true` かつ `createReader` が関数）なら `folders`、そうでなければ `getAsFile()`
 *    の結果を `files`（得られなければ飛ばす）。`kind` が `'string'` などの項目は飛ばす。
 * 3. `items` が使えなければ `collectTransferFiles(transfer)` を `files` にする（フォルダは読めない）。
 * @param {*} transfer DataTransfer の形のオブジェクト
 * @returns {CapturedDrop} 取り出した物（無ければ両方とも空）
 */
export function captureDroppedItems(transfer) {
    /** @type {CapturedDrop} */
    const captured = { files: [], folders: [] };
    if (transfer === null || typeof transfer !== 'object') {
        return captured;
    }
    if (!isArrayLike(transfer.items) || transfer.items.length < 1) {
        captured.files = collectTransferFiles(transfer);
        return captured;
    }
    for (const item of Array.from(transfer.items)) {
        if (item === null || typeof item !== 'object' || item.kind !== 'file') {
            continue;
        }
        const entry = getEntryOf(item);
        if (entry !== null && entry.isDirectory === true && typeof entry.createReader === 'function') {
            captured.folders.push({ name: String(entry.name), entry });
            continue;
        }
        const file = getFileOf(item);
        if (file !== null) {
            captured.files.push(file);
        }
    }
    return captured;
}

/**
 * `reader.readEntries` を Promise に包む（コールバックの API をこのモジュールの中に閉じ込める）。
 * @param {Object} reader FileSystemDirectoryReader の形のオブジェクト
 * @returns {Promise<Array<Object>>} 読めた束（配列風でなければ空）。失敗・例外は reject
 */
function readEntryBatch(reader) {
    return new Promise((resolve, reject) => {
        reader.readEntries((batch) => {
            resolve(isArrayLike(batch) ? Array.from(batch) : []);
        }, reject);
    });
}

/**
 * `entry.file` を Promise に包む。
 * @param {Object} entry FileSystemFileEntry の形のオブジェクト
 * @returns {Promise<Object>} File。失敗・例外は reject
 */
function readFileOfEntry(entry) {
    return new Promise((resolve, reject) => {
        entry.file(resolve, reject);
    });
}

/**
 * ディレクトリのエントリの直下の項目を、空の束が返るまで全部読む。
 * `readEntries` は一度にすべてを返すとは限らない（ブラウザは100件前後ずつ返す）ので、空になるまで繰り返す。
 * 失敗・例外は `console.warn` して、そこまでに読めた分を返す。
 * @param {Object} directoryEntry FileSystemDirectoryEntry の形のオブジェクト
 * @returns {Promise<{ entries: Array<Object>, incomplete: boolean }>} 読めた項目と、最後まで読めなかったか
 */
async function readAllEntries(directoryEntry) {
    const entries = [];
    try {
        const reader = directoryEntry.createReader();
        for (;;) {
            const batch = await readEntryBatch(reader);
            if (batch.length === 0) {
                break;
            }
            entries.push(...batch);
        }
    } catch (error) {
        console.warn('フォルダの中身の一覧を最後まで読めませんでした', error);
        return { entries, incomplete: true };
    }
    return { entries, incomplete: false };
}

/**
 * ディレクトリのエントリを再帰して読む。
 * @param {Object} directoryEntry FileSystemDirectoryEntry の形のオブジェクト
 * @param {string} name フォルダの名前
 * @returns {Promise<DroppedFolder>} 読んだ結果（reject しない）
 */
async function readDirectoryEntry(directoryEntry, name) {
    const { entries, incomplete } = await readAllEntries(directoryEntry);
    /** @type {DroppedFolder} */
    const result = { name, folders: [], files: [], incomplete };
    for (const entry of entries) {
        if (entry === null || typeof entry !== 'object') {
            continue;
        }
        if (entry.isDirectory === true) {
            result.folders.push(await readDirectoryEntry(entry, String(entry.name)));
        } else if (entry.isFile === true) {
            let file = null;
            try {
                file = await readFileOfEntry(entry);
            } catch (error) {
                console.warn('フォルダの中のファイルを取り出せませんでした', error);
            }
            result.files.push({ name: String(entry.name), file });
        }
    }
    return result;
}

/**
 * 落としたフォルダの中身（入れ子のフォルダとファイル）を読む。reject しない。
 * 項目は名前で絞らず（画像・`.json` なども `files` に入る）、並べ替えない。見分けと読む順は `edit/CanvasDropRules` が決める。
 * `isFile`・`isDirectory` のどちらでもない項目は飛ばす。`file()` の失敗は `file: null`、一覧を最後まで読めなかった
 * フォルダは `incomplete: true`（そこまでに読めた分は残る）。
 * @param {CapturedFolder} folder `captureDroppedItems` が返したフォルダ
 * @returns {Promise<DroppedFolder>} 読んだ結果
 */
export async function readDroppedFolder(folder) {
    const name = folder !== null && typeof folder === 'object' ? String(folder.name) : '';
    const entry = folder !== null && typeof folder === 'object' ? folder.entry : null;
    if (entry === null || typeof entry !== 'object') {
        return { name, folders: [], files: [], incomplete: true };
    }
    return readDirectoryEntry(entry, name);
}
