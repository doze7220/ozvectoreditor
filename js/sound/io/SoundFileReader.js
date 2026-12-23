/**
 * 責務: 音のファイル（File）の中身を最後まで読み切り、保存できる値（文字列・Blob）にする。
 * 中身の形式は解釈しない。DOM・保存先を知らない。
 */

/**
 * `Blob`にする種類 → `Blob`の種類（MIME）。ここに無い`chip`は文字列にする。
 * @type {Readonly<Object<string, string>>}
 */
const BLOB_TYPES = Object.freeze({
    mp3: 'audio/mpeg',
    wav: 'audio/wav'
});

/**
 * 読み取りの結果。
 * @typedef {{ status: 'ok', content: string|Blob } | { status: 'empty' } | { status: 'failed' }} SoundReadResult
 */

/**
 * 音のファイルの中身を読み切る。`chip`は文字列、`mp3`・`wav`は読んだバイトから作り直した`Blob`にする
 * （元の`File`に頼らない写し。元のファイルが後で変わっても消えても、中身は変わらない）。
 * rejectしない。
 * @param {File} file - 読むファイル
 * @param {'chip'|'mp3'|'wav'} kind - 種類
 * @returns {Promise<SoundReadResult>} 中身が0バイト（`chip`は空の文字列）なら`empty`、読み取れない・知らない種類なら`failed`
 */
export async function readSoundContent(file, kind) {
    try {
        if (kind === 'chip') {
            const text = await file.text();
            return text.length > 0 ? { status: 'ok', content: text } : { status: 'empty' };
        }
        if (!Object.hasOwn(BLOB_TYPES, kind)) return { status: 'failed' };
        const buffer = await file.arrayBuffer();
        return buffer.byteLength > 0
            ? { status: 'ok', content: new Blob([buffer], { type: BLOB_TYPES[kind] }) }
            : { status: 'empty' };
    } catch {
        return { status: 'failed' };
    }
}
