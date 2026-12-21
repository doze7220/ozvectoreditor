/**
 * 責務: CharacterSerializer のアンカー（`anchors`）の読み取り・作成の振る舞いを検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCharacterAnchor, createEmptyDocument, readRecord } from '../../js/io/CharacterSerializer.js';

/**
 * 記録の見本を作る。
 * @param {Object} document 中身に足すキー
 * @returns {Object}
 */
function makeRaw(document) {
    return {
        id: 'character-a', name: 'c', projectId: 'p', updatedAt: 1,
        document: { format: 'oz-vector-editor-character', version: 1, ...document }
    };
}

const PART = { id: 'part-1', canvasId: 'cv' };

test('anchors が無い記録は空の並びで読める', () => {
    assert.deepEqual(readRecord(makeRaw({ parts: [] })).document.anchors, []);
});

test('anchors が配列でない・複製できない値を含む → null', () => {
    assert.equal(readRecord(makeRaw({ parts: [], anchors: {} })), null);
    assert.equal(readRecord(makeRaw({ parts: [], anchors: [{ id: 'a', name: 'n', f() {} }] })), null);
});

test('壊れた要素・重なる識別子は捨てる', () => {
    const anchors = [
        null,
        { id: '', name: 'n' },
        { id: 'a1' },
        { id: 'part-1', name: 'n' },
        { id: 'a2', name: 'n2' },
        { id: 'a2', name: 'dup' }
    ];
    const read = readRecord(makeRaw({ parts: [PART], anchors })).document.anchors;
    assert.deepEqual(read.map((a) => a.id), ['a2']);
    assert.deepEqual(read[0], { id: 'a2', name: 'n2', parentId: null, x: 0, y: 0, angle: 0 });
});

test('parentId は今のパーツの識別子ならそのまま、なければ null', () => {
    const anchors = [
        { id: 'a1', name: 'n', parentId: 'part-1', x: 5, y: -6, angle: 30 },
        { id: 'a2', name: 'n', parentId: 'gone' },
        { id: 'a3', name: 'n', parentId: 3 }
    ];
    const read = readRecord(makeRaw({ parts: [PART], anchors })).document.anchors;
    assert.deepEqual(read.map((a) => a.parentId), ['part-1', null, null]);
    assert.equal(read[0].x, 5);
    assert.equal(read[0].y, -6);
});

test('角度は範囲へそろえ、有限でない値は既定の値、知らないキーは残す', () => {
    const anchors = [
        { id: 'a1', name: 'n', angle: 270, x: Infinity, y: 'z', extra: 7 },
        { id: 'a2', name: 'n', angle: NaN },
        { id: 'a3', name: 'n', angle: -180 }
    ];
    const read = readRecord(makeRaw({ parts: [], anchors })).document.anchors;
    assert.equal(read[0].angle, -90);
    assert.equal(read[0].x, 0);
    assert.equal(read[0].y, 0);
    assert.equal(read[0].extra, 7);
    assert.equal(read[1].angle, 0);
    assert.equal(read[2].angle, 180);
});

test('createCharacterAnchor は値をそのまま並べる・createEmptyDocument は anchors を持つ', () => {
    const values = { id: 'a', name: 'anchor1', parentId: null, x: 1, y: 2, angle: 3 };
    assert.deepEqual(createCharacterAnchor(values), values);
    assert.notEqual(createCharacterAnchor(values), values);
    assert.deepEqual(createEmptyDocument().anchors, []);
});

test('読み直してもアンカーが残り、元は書き換えない', () => {
    const raw = makeRaw({ parts: [PART], anchors: [{ id: 'a1', name: 'n', parentId: 'part-1', x: 1, y: 2, angle: 10, k: { z: 1 } }] });
    const snapshot = structuredClone(raw);
    const once = readRecord(raw);
    assert.deepEqual(raw, snapshot);
    assert.deepEqual(readRecord(once), once);
    assert.notEqual(once.document.anchors[0].k, raw.document.anchors[0].k);
});
