/**
 * 責務: SoundFileReader（音のファイルの中身の読み切り）のテスト。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readSoundContent } from '../../../js/sound/io/SoundFileReader.js';

/**
 * 偽の`File`（中身のバイトを持つ）。`bytes`は後から書き換えられる。
 * @param {Uint8Array} bytes - 中身
 * @returns {{ bytes: Uint8Array, text: () => Promise<string>, arrayBuffer: () => Promise<ArrayBuffer> }}
 */
function createFile(bytes) {
    return {
        bytes,
        async text() {
            return new TextDecoder().decode(this.bytes);
        },
        async arrayBuffer() {
            return this.bytes.slice().buffer;
        }
    };
}

/**
 * 読み取りに失敗する偽の`File`。
 * @returns {{ text: () => Promise<string>, arrayBuffer: () => Promise<ArrayBuffer> }}
 */
function createBrokenFile() {
    /** 読み取りの失敗を返す。@returns {Promise<never>} 常にreject */
    const fail = () => Promise.reject(new Error('read failed'));
    return { text: fail, arrayBuffer: fail };
}

test('readSoundContent: 中身が空なら empty', async () => {
    for (const kind of ['chip', 'mp3', 'wav']) {
        assert.deepEqual(await readSoundContent(createFile(new Uint8Array(0)), kind), { status: 'empty' }, kind);
    }
});

test('readSoundContent: 読み取りの失敗と知らない種類は failed（reject しない）', async () => {
    for (const kind of ['chip', 'mp3', 'wav']) {
        assert.deepEqual(await readSoundContent(createBrokenFile(), kind), { status: 'failed' }, kind);
        assert.deepEqual(await readSoundContent(null, kind), { status: 'failed' }, kind);
    }
    assert.deepEqual(await readSoundContent(createFile(new Uint8Array([1])), 'ogg'), { status: 'failed' });
});

test('readSoundContent: chip は日本語を含む文字列を返す', async () => {
    const text = '{"memo":"効果音の覚え書き\n2行目"}';
    const result = await readSoundContent(createFile(new TextEncoder().encode(text)), 'chip');
    assert.deepEqual(result, { status: 'ok', content: text });
});

test('readSoundContent: mp3・wav は種類を付けた Blob で、元のファイルに頼らない写しを返す', async () => {
    for (const [kind, type] of [['mp3', 'audio/mpeg'], ['wav', 'audio/wav']]) {
        const file = createFile(new Uint8Array([0, 1, 254, 255]));
        const result = await readSoundContent(file, kind);
        assert.equal(result.status, 'ok');
        assert.ok(result.content instanceof Blob);
        assert.equal(result.content.type, type);
        file.bytes.fill(9);
        file.arrayBuffer = () => Promise.reject(new Error('元のファイルは無い'));
        assert.deepEqual([...new Uint8Array(await result.content.arrayBuffer())], [0, 1, 254, 255]);
    }
});
