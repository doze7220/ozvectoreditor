/**
 * 責務: zip（格納・方式0）のバイト列を組み立てる、状態を持たない関数を提供する。
 * DOM に触れず、何も import しない。キャラクターエディタの一式の書き出しなど、ほかの zip の書き出しもここを使う。
 */

/** ローカルヘッダーの署名。 */
const LOCAL_HEADER_SIGNATURE = 0x04034b50;
/** 中央ディレクトリの項目の署名。 */
const CENTRAL_HEADER_SIGNATURE = 0x02014b50;
/** 終わりの記録の署名。 */
const END_RECORD_SIGNATURE = 0x06054b50;
/** 展開に要る版・作った版（2.0。作った版の上位バイト0＝MS-DOS）。 */
const ZIP_VERSION = 20;
/** 汎用フラグ。ビット11＝名前が UTF-8。 */
const FLAG_UTF8 = 0x0800;
/** 圧縮方式。0＝格納（圧縮しない）。 */
const METHOD_STORED = 0;
/** 外部属性：フォルダ（MS-DOS のディレクトリ属性）。 */
const EXTERNAL_ATTRIBUTE_DIRECTORY = 0x10;
/** 項目数の上限（ZIP64 は持たない）。 */
const MAX_ENTRY_COUNT = 0xffff;
/** 大きさ・位置の上限（これ以上は ZIP64 が要るので例外にする）。 */
const MAX_SIZE = 0xffffffff;
/** ローカルヘッダーの固定部分のバイト数。 */
const LOCAL_HEADER_FIXED_SIZE = 30;
/** 中央ディレクトリの項目の固定部分のバイト数。 */
const CENTRAL_HEADER_FIXED_SIZE = 46;
/** 終わりの記録のバイト数。 */
const END_RECORD_SIZE = 22;

/**
 * zip に入れる1項目。
 * @typedef {Object} ZipEntry
 * @property {string} path zip の中のパス（`/` 区切り・`/` で始まらない）。`/` で終われば
 *   フォルダの項目で、`content` は見ない。
 * @property {string|Uint8Array|null} content 中身。文字列は UTF-8 にして入れる。フォルダの項目では無視する。
 */

/**
 * CRC-32 の表（多項式 0xEDB88320）。モジュールの読み込み時に1回だけ作る。
 * @type {Uint32Array}
 */
const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) {
            c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        }
        table[n] = c >>> 0;
    }
    return table;
})();

/**
 * バイト列の CRC-32 を求める（このモジュールの外へは出さない）。
 * @param {Uint8Array} bytes 対象のバイト列。
 * @returns {number} 32ビットの符号なし整数。
 */
function computeCrc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
        crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
}

/**
 * 日時を DOS の時刻・日の値にする。ローカルの年月日時分秒を使い、
 * 1980年より前は1980年1月1日 0:00、秒は2秒単位に切り捨てる（2107年より後は2107年12月31日 23:59:58）。
 * @param {Date} date 変換する日時。
 * @returns {{ time: number, date: number }} DOS の時刻（時<<11 | 分<<5 | 秒/2）と日（(年-1980)<<9 | 月<<5 | 日）。
 */
function toDosDateTime(date) {
    const year = date.getFullYear();
    if (!(year >= 1980)) {
        return { time: 0, date: (0 << 9) | (1 << 5) | 1 };
    }
    if (year > 2107) {
        return { time: (23 << 11) | (59 << 5) | 29, date: (127 << 9) | (12 << 5) | 31 };
    }
    return {
        time: (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1),
        date: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
    };
}

/**
 * 項目の入力を検査し、名前と中身のバイト列にする。
 * @param {ZipEntry} entry 項目。
 * @param {TextEncoder} encoder 文字列を UTF-8 にするエンコーダー。
 * @returns {{ nameBytes: Uint8Array, contentBytes: Uint8Array, isDirectory: boolean }}
 * @throws {Error} path が空・文字列でない・`/` で始まる場合。
 */
function prepareEntry(entry, encoder) {
    const path = entry ? entry.path : undefined;
    if (typeof path !== 'string' || path === '' || path.startsWith('/')) {
        throw new Error('ZipArchive: 項目のパスが不正です');
    }
    const isDirectory = path.endsWith('/');
    let contentBytes = new Uint8Array(0);
    if (!isDirectory && entry.content !== null && entry.content !== undefined) {
        contentBytes = typeof entry.content === 'string'
            ? encoder.encode(entry.content)
            : entry.content;
    }
    return { nameBytes: encoder.encode(path), contentBytes, isDirectory };
}

/**
 * zip（格納＝方式0）のバイト列を組み立てる。
 *
 * 形（すべてリトルエンディアン）：各項目の「ローカルヘッダー（0x04034b50）＋名前＋中身」を並べ、
 * 続けて「中央ディレクトリ（0x02014b50）」を項目の順に並べ、最後に「終わりの記録（0x06054b50）」。
 * - ローカルヘッダー：展開に要る版20・汎用フラグ 0x0800（ビット11＝名前が UTF-8）・方式0・更新時刻・更新日・
 *   CRC-32・圧縮後の大きさ＝圧縮前の大きさ＝中身のバイト数・名前のバイト数・追加フィールド0。
 * - 中央ディレクトリ：作った版20（上位バイト0＝MS-DOS）・展開に要る版20・汎用フラグ 0x0800・方式0・時刻・日・
 *   CRC-32・大きさ2つ・名前のバイト数・追加0・コメント0・ディスク番号0・内部属性0・
 *   外部属性（フォルダ 0x10、ファイル 0）・ローカルヘッダーの位置。
 * - 終わりの記録：ディスク番号0・中央ディレクトリの始まるディスク0・このディスクの項目数・全項目数・
 *   中央ディレクトリの大きさ・位置・コメント0。
 * - フォルダの項目（path が `/` で終わる）は CRC-32・大きさとも0。
 * - 日時：`modifiedAt` のローカルの年月日時分秒を DOS の日時にする（1980年より前は1980年1月1日 0:00、秒は2秒単位に切り捨て）。
 *
 * @param {ZipEntry[]} entries 入れる項目（この並びのまま入る）。
 * @param {Date} modifiedAt 各項目の更新日時。
 * @returns {Uint8Array} zip のバイト列。
 * @throws {Error} entries が配列でない・path が空／文字列でない／`/` で始まる・項目数が 65535 を超える・
 *   中身や位置が 0xFFFFFFFF 以上（ZIP64 は持たない）の場合。
 */
export function buildZipArchive(entries, modifiedAt) {
    if (!Array.isArray(entries)) {
        throw new Error('ZipArchive: entries は配列で渡してください');
    }
    if (entries.length > MAX_ENTRY_COUNT) {
        throw new Error('ZipArchive: 項目数が多すぎます');
    }
    const encoder = new TextEncoder();
    const dos = toDosDateTime(modifiedAt);
    const prepared = entries.map((entry) => prepareEntry(entry, encoder));

    let total = END_RECORD_SIZE;
    for (const p of prepared) {
        total += LOCAL_HEADER_FIXED_SIZE + p.nameBytes.length + p.contentBytes.length;
        total += CENTRAL_HEADER_FIXED_SIZE + p.nameBytes.length;
        if (p.contentBytes.length >= MAX_SIZE || p.nameBytes.length > 0xffff) {
            throw new Error('ZipArchive: 項目が大きすぎます');
        }
    }
    if (total >= MAX_SIZE) {
        throw new Error('ZipArchive: zip が大きすぎます');
    }

    const out = new Uint8Array(total);
    const view = new DataView(out.buffer);
    let pos = 0;
    const localOffsets = [];
    const crcs = [];

    for (const p of prepared) {
        const crc = p.isDirectory ? 0 : computeCrc32(p.contentBytes);
        const size = p.isDirectory ? 0 : p.contentBytes.length;
        crcs.push(crc);
        localOffsets.push(pos);
        view.setUint32(pos, LOCAL_HEADER_SIGNATURE, true);
        view.setUint16(pos + 4, ZIP_VERSION, true);
        view.setUint16(pos + 6, FLAG_UTF8, true);
        view.setUint16(pos + 8, METHOD_STORED, true);
        view.setUint16(pos + 10, dos.time, true);
        view.setUint16(pos + 12, dos.date, true);
        view.setUint32(pos + 14, crc, true);
        view.setUint32(pos + 18, size, true);
        view.setUint32(pos + 22, size, true);
        view.setUint16(pos + 26, p.nameBytes.length, true);
        view.setUint16(pos + 28, 0, true);
        pos += LOCAL_HEADER_FIXED_SIZE;
        out.set(p.nameBytes, pos);
        pos += p.nameBytes.length;
        if (size > 0) {
            out.set(p.contentBytes, pos);
            pos += size;
        }
    }

    const centralStart = pos;
    prepared.forEach((p, index) => {
        const size = p.isDirectory ? 0 : p.contentBytes.length;
        view.setUint32(pos, CENTRAL_HEADER_SIGNATURE, true);
        view.setUint16(pos + 4, ZIP_VERSION, true);
        view.setUint16(pos + 6, ZIP_VERSION, true);
        view.setUint16(pos + 8, FLAG_UTF8, true);
        view.setUint16(pos + 10, METHOD_STORED, true);
        view.setUint16(pos + 12, dos.time, true);
        view.setUint16(pos + 14, dos.date, true);
        view.setUint32(pos + 16, crcs[index], true);
        view.setUint32(pos + 20, size, true);
        view.setUint32(pos + 24, size, true);
        view.setUint16(pos + 28, p.nameBytes.length, true);
        view.setUint16(pos + 30, 0, true);
        view.setUint16(pos + 32, 0, true);
        view.setUint16(pos + 34, 0, true);
        view.setUint16(pos + 36, 0, true);
        view.setUint32(pos + 38, p.isDirectory ? EXTERNAL_ATTRIBUTE_DIRECTORY : 0, true);
        view.setUint32(pos + 42, localOffsets[index], true);
        pos += CENTRAL_HEADER_FIXED_SIZE;
        out.set(p.nameBytes, pos);
        pos += p.nameBytes.length;
    });
    const centralSize = pos - centralStart;

    view.setUint32(pos, END_RECORD_SIGNATURE, true);
    view.setUint16(pos + 4, 0, true);
    view.setUint16(pos + 6, 0, true);
    view.setUint16(pos + 8, prepared.length, true);
    view.setUint16(pos + 10, prepared.length, true);
    view.setUint32(pos + 12, centralSize, true);
    view.setUint32(pos + 16, centralStart, true);
    view.setUint16(pos + 20, 0, true);

    return out;
}
