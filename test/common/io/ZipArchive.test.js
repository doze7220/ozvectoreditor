/**
 * 責務: buildZipArchive が組み立てる zip のバイト列（ヘッダー・CRC-32・日時・例外）を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildZipArchive } from '../../../js/common/io/ZipArchive.js';

const MODIFIED_AT = new Date(2026, 11, 11, 15, 30, 10);

/**
 * バイト列の DataView を作る。
 * @param {Uint8Array} bytes zip のバイト列
 * @returns {DataView} 読み取り用のビュー
 */
function toView(bytes) {
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

/**
 * 終わりの記録を読む。
 * @param {Uint8Array} bytes zip のバイト列
 * @returns {{ count: number, size: number, offset: number, position: number }} 項目数・中央ディレクトリの大きさと位置・終わりの記録の位置
 */
function readEnd(bytes) {
    const view = toView(bytes);
    const position = bytes.length - 22;
    assert.equal(view.getUint32(position, true), 0x06054b50);
    assert.equal(view.getUint16(position + 4, true), 0);
    assert.equal(view.getUint16(position + 6, true), 0);
    assert.equal(view.getUint16(position + 8, true), view.getUint16(position + 10, true));
    assert.equal(view.getUint16(position + 20, true), 0);
    return {
        count: view.getUint16(position + 10, true),
        size: view.getUint32(position + 12, true),
        offset: view.getUint32(position + 16, true),
        position
    };
}

describe('buildZipArchive 形', () => {
    it('項目0個は終わりの記録だけ（22バイト）', () => {
        const bytes = buildZipArchive([], MODIFIED_AT);
        assert.equal(bytes.length, 22);
        const end = readEnd(bytes);
        assert.equal(end.count, 0);
        assert.equal(end.size, 0);
        assert.equal(end.offset, 0);
    });

    it('ファイル1つとフォルダ1つのヘッダーが仕様どおり', () => {
        const encoder = new TextEncoder();
        const fileName = encoder.encode('背景/ship.js');
        const dirName = encoder.encode('背景/');
        const content = encoder.encode('export const a = 1;');
        const bytes = buildZipArchive([
            { path: '背景/ship.js', content: 'export const a = 1;' },
            { path: '背景/', content: null }
        ], MODIFIED_AT);
        const view = toView(bytes);
        const dosTime = (15 << 11) | (30 << 5) | 5;
        const dosDate = ((2026 - 1980) << 9) | (12 << 5) | 11;

        // ローカルヘッダー1（ファイル）
        assert.equal(view.getUint32(0, true), 0x04034b50);
        assert.equal(view.getUint16(4, true), 20);
        assert.equal(view.getUint16(6, true), 0x0800);
        assert.equal(view.getUint16(8, true), 0);
        assert.equal(view.getUint16(10, true), dosTime);
        assert.equal(view.getUint16(12, true), dosDate);
        assert.equal(view.getUint32(18, true), content.length);
        assert.equal(view.getUint32(22, true), content.length);
        assert.equal(view.getUint16(26, true), fileName.length);
        assert.equal(view.getUint16(28, true), 0);
        assert.equal(new TextDecoder().decode(bytes.subarray(30, 30 + fileName.length)), '背景/ship.js');
        const contentPos = 30 + fileName.length;
        assert.deepEqual(Array.from(bytes.subarray(contentPos, contentPos + content.length)), Array.from(content));

        // ローカルヘッダー2（フォルダ）
        const local2 = contentPos + content.length;
        assert.equal(view.getUint32(local2, true), 0x04034b50);
        assert.equal(view.getUint32(local2 + 14, true), 0);
        assert.equal(view.getUint32(local2 + 18, true), 0);
        assert.equal(view.getUint32(local2 + 22, true), 0);
        assert.equal(view.getUint16(local2 + 26, true), dirName.length);
        assert.equal(new TextDecoder().decode(bytes.subarray(local2 + 30, local2 + 30 + dirName.length)), '背景/');

        // 中央ディレクトリ
        const end = readEnd(bytes);
        assert.equal(end.count, 2);
        assert.equal(end.offset, local2 + 30 + dirName.length);
        const c1 = end.offset;
        assert.equal(view.getUint32(c1, true), 0x02014b50);
        assert.equal(view.getUint16(c1 + 4, true), 20);
        assert.equal(view.getUint16(c1 + 6, true), 20);
        assert.equal(view.getUint16(c1 + 8, true), 0x0800);
        assert.equal(view.getUint16(c1 + 10, true), 0);
        assert.equal(view.getUint16(c1 + 12, true), dosTime);
        assert.equal(view.getUint16(c1 + 14, true), dosDate);
        assert.equal(view.getUint32(c1 + 20, true), content.length);
        assert.equal(view.getUint32(c1 + 24, true), content.length);
        assert.equal(view.getUint16(c1 + 28, true), fileName.length);
        assert.equal(view.getUint16(c1 + 30, true), 0);
        assert.equal(view.getUint16(c1 + 32, true), 0);
        assert.equal(view.getUint16(c1 + 34, true), 0);
        assert.equal(view.getUint16(c1 + 36, true), 0);
        assert.equal(view.getUint32(c1 + 38, true), 0);
        assert.equal(view.getUint32(c1 + 42, true), 0);
        assert.equal(new TextDecoder().decode(bytes.subarray(c1 + 46, c1 + 46 + fileName.length)), '背景/ship.js');
        const c2 = c1 + 46 + fileName.length;
        assert.equal(view.getUint32(c2, true), 0x02014b50);
        assert.equal(view.getUint32(c2 + 38, true), 0x10);
        assert.equal(view.getUint32(c2 + 42, true), local2);
        assert.equal(view.getUint32(c2 + 16, true), 0);
        assert.equal(view.getUint32(c2 + 20, true), 0);

        // 終わりの記録
        assert.equal(end.size, c2 + 46 + dirName.length - c1);
        assert.equal(end.position, c1 + end.size);
        assert.equal(bytes.length, end.position + 22);
    });

    it('Uint8Array の中身はそのまま入る', () => {
        const bytes = buildZipArchive([{ path: 'a.bin', content: new Uint8Array([1, 2, 3]) }], MODIFIED_AT);
        assert.deepEqual(Array.from(bytes.subarray(30 + 5, 30 + 5 + 3)), [1, 2, 3]);
    });

    it('1980年より前の日時は1980年1月1日 0:00になる', () => {
        const bytes = buildZipArchive([{ path: 'a.txt', content: '' }], new Date(1970, 5, 15, 10, 20, 30));
        const view = toView(bytes);
        assert.equal(view.getUint16(10, true), 0);
        assert.equal(view.getUint16(12, true), (0 << 9) | (1 << 5) | 1);
    });
});

describe('buildZipArchive CRC-32', () => {
    it('"123456789" は 0xCBF43926（ローカルヘッダー・中央ディレクトリとも）', () => {
        const bytes = buildZipArchive([{ path: 'a.txt', content: '123456789' }], MODIFIED_AT);
        const view = toView(bytes);
        assert.equal(view.getUint32(14, true), 0xcbf43926);
        const end = readEnd(bytes);
        assert.equal(view.getUint32(end.offset + 16, true), 0xcbf43926);
    });

    it('空文字の中身は 0', () => {
        const bytes = buildZipArchive([{ path: 'a.txt', content: '' }], MODIFIED_AT);
        const view = toView(bytes);
        assert.equal(view.getUint32(14, true), 0);
        assert.equal(view.getUint32(18, true), 0);
    });
});

describe('buildZipArchive 例外', () => {
    it('entries が配列でなければ投げる', () => {
        assert.throws(() => buildZipArchive(null, MODIFIED_AT));
        assert.throws(() => buildZipArchive({}, MODIFIED_AT));
    });

    it('パスが空・文字列でない・/ で始まるなら投げる', () => {
        assert.throws(() => buildZipArchive([{ path: '', content: 'x' }], MODIFIED_AT));
        assert.throws(() => buildZipArchive([{ path: 1, content: 'x' }], MODIFIED_AT));
        assert.throws(() => buildZipArchive([{ path: '/a.txt', content: 'x' }], MODIFIED_AT));
    });

    it('項目数が 65535 を超えたら投げる', () => {
        const entries = new Array(65536).fill({ path: 'a/', content: null });
        assert.throws(() => buildZipArchive(entries, MODIFIED_AT));
    });
});
