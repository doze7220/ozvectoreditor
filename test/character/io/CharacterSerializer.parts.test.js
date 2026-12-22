/**
 * 責務: CharacterSerializer のパーツの値（読み取り・既定の値・捨てる要素・createPart）の振る舞いを検証する。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPart, readFilePart, readRecord } from '../../../js/character/io/CharacterSerializer.js';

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
        id: 'a', canvasId: 'c', canvasName: 'n', name: null, visible: true, x: 1, y: 2,
        rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false
    });
});

test('readPart: 無いキーは既定の値で補う', () => {
    assert.deepEqual(readParts([{ id: 'a', canvasId: 'c' }]), [
        { id: 'a', canvasId: 'c', canvasName: '', name: null, visible: true, x: 0, y: 0,
            rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false }
    ]);
});

test('readPart: 変形の値は範囲へそろえ、壊れた値は既定の値で読む', () => {
    const base = { id: 'a', canvasId: 'c' };
    const [ok] = readParts([{ ...base, rotation: 190, scaleX: 500, scaleY: 0.001, flipX: true, flipY: true }]);
    assert.equal(ok.rotation, -170);
    assert.equal(ok.scaleX, 100);
    assert.equal(ok.scaleY, 0.01);
    assert.equal(ok.flipX, true);
    assert.equal(ok.flipY, true);
    const [bad] = readParts([{ ...base, rotation: '30', scaleX: 0, scaleY: -2, flipX: 1, flipY: 'true' }]);
    assert.equal(bad.rotation, 0);
    assert.equal(bad.scaleX, 1);
    assert.equal(bad.scaleY, 1);
    assert.equal(bad.flipX, false);
    assert.equal(bad.flipY, false);
    const [inf] = readParts([{ ...base, rotation: Infinity, scaleX: NaN, scaleY: Infinity }]);
    assert.equal(inf.rotation, 0);
    assert.equal(inf.scaleX, 1);
    assert.equal(inf.scaleY, 1);
    assert.equal(readParts([{ ...base, rotation: -180 }])[0].rotation, 180);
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

test('readFilePart: ファイルの値でパーツを作り、知らないキーを入れない', () => {
    const part = readFilePart({
        id: 'a', canvasId: 'c', canvasName: 'n',
        values: { name: '右腕', visible: false, x: 3, y: -4, rotation: 30, scaleX: 2, scaleY: 0.5, flipX: true, flipY: true, extra: 1 }
    });
    assert.deepEqual(part, {
        id: 'a', canvasId: 'c', canvasName: 'n', name: '右腕', visible: false, x: 3, y: -4,
        rotation: 30, scaleX: 2, scaleY: 0.5, flipX: true, flipY: true
    });
});

test('readFilePart: 壊れた値・範囲の外の値は readRecord で読んだパーツと同じ値になる', () => {
    const values = { name: '', visible: 'yes', x: Infinity, y: '5', rotation: 270, scaleX: 1000, scaleY: -2, flipX: 1, flipY: null };
    const expected = readParts([{ id: 'a', canvasId: 'c', canvasName: 'n', ...values }])[0];
    assert.deepEqual(readFilePart({ id: 'a', canvasId: 'c', canvasName: 'n', values }), expected);
    assert.equal(readFilePart({ id: 'a', canvasId: 'c', canvasName: 'n', values: {} }).scaleX, 1);
});

test('readFilePart: values がプレーンなオブジェクトでなければ既定の値', () => {
    for (const values of [null, undefined, [], 'x', 3]) {
        assert.deepEqual(readFilePart({ id: 'a', canvasId: 'c', canvasName: 'n', values }), createPart({ id: 'a', canvasId: 'c', canvasName: 'n', x: 0, y: 0 }));
    }
});

test('readFilePart: id・canvasId が空でない文字列でなければ null', () => {
    assert.equal(readFilePart({ id: '', canvasId: 'c', canvasName: 'n', values: {} }), null);
    assert.equal(readFilePart({ id: 'a', canvasId: '', canvasName: 'n', values: {} }), null);
    assert.equal(readFilePart({ id: 'a', canvasId: 3, canvasName: 'n', values: {} }), null);
});

test('readFilePart: 引数を書き換えない', () => {
    const values = { name: 'x', rotation: 270 };
    const snapshot = JSON.parse(JSON.stringify(values));
    readFilePart({ id: 'a', canvasId: 'c', canvasName: 'n', values });
    assert.deepEqual(values, snapshot);
});
