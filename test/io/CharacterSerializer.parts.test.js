/**
 * 責務: CharacterSerializer のパーツの値（読み取り・既定の値・捨てる要素・createPart）の振る舞いを検証する。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPart, readRecord } from '../../js/io/CharacterSerializer.js';

/**
 * パーツの並びを持つ記録を読み、読んだ後のパーツの並びを返す。
 * @param {Array<*>} parts 生のパーツの並び
 * @returns {Array<Object>}
 */
function readParts(parts) {
    const raw = {
        id: 'character-1',
        name: 'キャラクター 1',
        projectId: 'p1',
        updatedAt: 1,
        document: { format: 'oz-vector-editor-character', version: 1, parts }
    };
    return readRecord(raw).document.parts;
}

test('createPart: 既定の形の値を返す', () => {
    assert.deepEqual(createPart({ id: 'a', canvasId: 'c', canvasName: 'n', x: 1, y: 2 }), {
        id: 'a', canvasId: 'c', canvasName: 'n', name: null, visible: true, x: 1, y: 2
    });
});

test('readPart: 無いキーは既定の値で補う', () => {
    assert.deepEqual(readParts([{ id: 'a', canvasId: 'c' }]), [
        { id: 'a', canvasId: 'c', canvasName: '', name: null, visible: true, x: 0, y: 0 }
    ]);
});

test('readPart: 壊れた値は既定の値で読む', () => {
    const [part] = readParts([{ id: 'a', canvasId: 'c', canvasName: 5, name: '', visible: 'yes', x: NaN, y: Infinity }]);
    assert.equal(part.canvasName, '');
    assert.equal(part.name, null);
    assert.equal(part.visible, true);
    assert.equal(part.x, 0);
    assert.equal(part.y, 0);
    assert.equal(readParts([{ id: 'a', canvasId: 'c', name: 7 }])[0].name, null);
    assert.equal(readParts([{ id: 'a', canvasId: 'c', x: '3' }])[0].x, 0);
});

test('readPart: 捨てる要素（オブジェクトでない・id/canvasId が無い・同じ id）', () => {
    const parts = readParts([
        'x', 3, null, [1],
        { canvasId: 'c' },
        { id: 'a' },
        { id: '', canvasId: 'c' },
        { id: 'a', canvasId: '' },
        { id: 'ok', canvasId: 'c1' },
        { id: 'ok', canvasId: 'c2' },
        { id: 'ok2', canvasId: 'c3' }
    ]);
    assert.deepEqual(parts.map((p) => [p.id, p.canvasId]), [['ok', 'c1'], ['ok2', 'c3']]);
});

test('readPart: 知らないキーはそのまま残す', () => {
    const [part] = readParts([{ id: 'a', canvasId: 'c', angle: 30, extra: { k: [1] } }]);
    assert.equal(part.angle, 30);
    assert.deepEqual(part.extra, { k: [1] });
});

test('readPart: 引数を書き換えず、元と構造を共有しない', () => {
    const source = [{ id: 'a', canvasId: 'c', extra: { k: 1 } }];
    const snapshot = JSON.parse(JSON.stringify(source));
    const parts = readParts(source);
    assert.deepEqual(source, snapshot);
    parts[0].extra.k = 9;
    assert.deepEqual(source, snapshot);
});
