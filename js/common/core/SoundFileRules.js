/**
 * 責務: 音のファイルの見分け（ファイル名から音の種類）を、状態を持たない関数として提供する。
 * 読み込みと、ほかのモードで音を落としたときの案内は、この見分けを使う。
 */

/**
 * 音の種類。
 * @typedef {'chip'|'mp3'|'wav'} SoundFileKind
 */

/**
 * 拡張子（小文字）と種類の対応。
 *
 * 音の種類を足すときに書き足す所（この表だけに足すと、`readSoundContent` が `failed` を返して読み込めない）：
 *   - このファイル：この表と、型 `SoundFileKind`。
 *   - `io/SoundFileReader.js`：`BLOB_TYPES`（文字列で持つ種類なら `readSoundContent` の読み分け）と、`readSoundContent` の JSDoc（`@param` を含む）。
 *   - `io/SoundStorage.js`：型の説明（`kind` と、中身の形）。
 *   - `palette/SoundPalette.js` と `palette/SoundDetailView.js`：`KIND_LABELS`（両方。無い種類の札は `?`）。
 *   - `index.html`：`#sound-file-input` の `accept` と、`#sound-detail-empty` の案内の文。
 *   - `common/palette/FileDropBand.js`：`soundNote`。
 *   - `core/SoundMenuItemRules.js`：「音を読み込む」の `title`。
 *   - 覚え書きを持つ種類なら `edit/SoundDetail.js`（今は `chip` だけ中身を読む）と `edit/SoundMemoRules.js`。
 * @type {ReadonlyArray<{ extension: string, kind: SoundFileKind }>}
 */
const SOUND_EXTENSIONS = [
    { extension: '.chip.json', kind: 'chip' },
    { extension: '.mp3', kind: 'mp3' },
    { extension: '.wav', kind: 'wav' }
];

/**
 * ファイル名から音の種類を見分ける。拡張子の大文字と小文字は区別しない。
 * 拡張子の前が空の名前（`.wav`・`.chip.json`）と、`.chip.json` でない `.json` は音とみなさない。
 * @param {*} fileName - ファイル名
 * @returns {SoundFileKind|null} 音のファイルでなければ（文字列でない値を含む） `null`
 */
export function resolveSoundFileKind(fileName) {
    if (typeof fileName !== 'string') return null;
    const lower = fileName.toLowerCase();
    const found = SOUND_EXTENSIONS.find(
        ({ extension }) => lower.length > extension.length && lower.endsWith(extension)
    );
    return found === undefined ? null : found.kind;
}
