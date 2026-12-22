/**
 * 責務: CharacterSerializer（キャラクターの記録の読み取り・空の中身の作成）の振る舞いを検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyDocument, readRecord } from '../../../js/character/io/CharacterSerializer.js';

/**
 * 読める記録の見本を作る。
 * @param {Object} [override] 上書きする値
 * @returns {Object}
 */
function makeRaw(override = {}) {
    return {
        id: 'character-abc-12345678',
        name: 'キャラクター 1',
        projectId: 'p1',
        updatedAt: 123,
        document: { format: 'oz-vector-editor-character', version: 1, parts: [], anchors: [] },
        ...override
    };
}

test('createEmptyDocument: 現行版・パーツなし・呼ぶたびに別の物', () => {
    const a = createEmptyDocument();
    assert.deepEqual(a, { format: 'oz-vector-editor-character', version: 1, parts: [], anchors: [] });
    a.parts.push(1);
    assert.deepEqual(createEmptyDocument().parts, []);
});

test('readRecord: 正しい記録はそのまま読める', () => {
    const record = readRecord(makeRaw());
    assert.deepEqual(record, makeRaw());
});

test('readRecord: 記録がプレーンなオブジェクトでない → null', () => {
    for (const raw of [null, undefined, 'x', 1, [], true]) {
        assert.equal(readRecord(raw), null);
    }
});

test('readRecord: id・name が空でない文字列でない → null', () => {
    for (const value of [undefined, null, '', 1, {}]) {
        assert.equal(readRecord(makeRaw({ id: value })), null);
        assert.equal(readRecord(makeRaw({ name: value })), null);
    }
});

test('readRecord: document がプレーンなオブジェクトでない → null', () => {
    for (const value of [undefined, null, 'x', [], 1]) {
        assert.equal(readRecord(makeRaw({ document: value })), null);
    }
});

test('readRecord: format が違う → null', () => {
    assert.equal(readRecord(makeRaw({ document: { format: 'other', version: 1, parts: [] } })), null);
    assert.equal(readRecord(makeRaw({ document: { version: 1, parts: [] } })), null);
});

test('readRecord: version が整数でない・1未満・現行版より大きい → null', () => {
    for (const version of [undefined, '1', 1.5, 0, -1, 2, 100, NaN, null]) {
        const document = { format: 'oz-vector-editor-character', version, parts: [] };
        assert.equal(readRecord(makeRaw({ document })), null);
    }
});

test('readRecord: projectId が文字列でない → 空文字列', () => {
    for (const value of [undefined, null, 1, {}]) {
        assert.equal(readRecord(makeRaw({ projectId: value })).projectId, '');
    }
    assert.equal(readRecord(makeRaw({ projectId: '' })).projectId, '');
});

test('readRecord: updatedAt が有限の数でない → 0', () => {
    for (const value of [undefined, null, '1', NaN, Infinity, -Infinity]) {
        assert.equal(readRecord(makeRaw({ updatedAt: value })).updatedAt, 0);
    }
    assert.equal(readRecord(makeRaw({ updatedAt: 0 })).updatedAt, 0);
    assert.equal(readRecord(makeRaw({ updatedAt: -5 })).updatedAt, -5);
});

test('readRecord: parts が無い → 空の並び', () => {
    const document = { format: 'oz-vector-editor-character', version: 1 };
    assert.deepEqual(readRecord(makeRaw({ document })).document.parts, []);
});

test('readRecord: parts があって配列でない → null', () => {
    for (const parts of [null, {}, 'x', 1]) {
        const document = { format: 'oz-vector-editor-character', version: 1, parts };
        assert.equal(readRecord(makeRaw({ document })), null);
    }
});

test('readRecord: パーツの形の値は並びのまま持つ', () => {
    const parts = [
        { id: 'a', canvasId: 'c1', canvasName: 'n1', name: 'N', visible: false, x: 1, y: 2,
          rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false },
        { id: 'b', canvasId: 'c2', canvasName: '', name: null, visible: true, x: 0, y: -3,
          rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false }
    ];
    const document = { format: 'oz-vector-editor-character', version: 1, parts };
    assert.deepEqual(readRecord(makeRaw({ document })).document.parts, parts);
});

test('readRecord: 複製できない値を含む parts → null', () => {
    const document = { format: 'oz-vector-editor-character', version: 1, parts: [() => 1] };
    assert.equal(readRecord(makeRaw({ document })), null);
});

test('readRecord: 引数を書き換えず、読んだ値を変えても元が変わらない', () => {
    const raw = makeRaw({ document: { format: 'oz-vector-editor-character', version: 1, parts: [{ id: 'a', canvasId: 'c', extra: { y: 1 } }] } });
    const snapshot = JSON.parse(JSON.stringify(raw));
    const record = readRecord(raw);
    assert.deepEqual(raw, snapshot);
    record.document.parts[0].extra.y = 99;
    record.document.parts.push('added');
    record.name = 'changed';
    assert.deepEqual(raw, snapshot);
    assert.notEqual(record.document, raw.document);
});

test('readRecord: 余分なキーは持ち越さない', () => {
    const record = readRecord(makeRaw({ extra: 1, document: { format: 'oz-vector-editor-character', version: 1, parts: [], extra: 2 } }));
    assert.deepEqual(Object.keys(record), ['id', 'name', 'projectId', 'updatedAt', 'document']);
    assert.deepEqual(Object.keys(record.document), ['format', 'version', 'parts', 'anchors']);
});
