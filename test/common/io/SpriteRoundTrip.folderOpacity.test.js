/**
 * 責務: フォルダの不透明度が、書き出したスプライト（`source`から・`source`の無い`elements`から）の読み込みで戻ることを、`FileContentReader`経由で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FileContentReader } from '../../../js/common/io/FileContentReader.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

/**
 * 図形のアイテムを作る。
 * @param {string} id - 図形のid
 * @param {number} x - 左上のx
 * @param {number} [opacity] - 不透明度
 * @returns {object} 図形のアイテム
 */
function shapeItem(id, x, opacity) {
    const rect = new Rect(x, 10, 40, 30, '#112233', 4, '#445566');
    rect.id = id;
    const row = { kind: 'shape', shape: rect, name: id, visible: true, locked: false };
    if (opacity !== undefined) row.opacity = opacity;
    return row;
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id - フォルダのid
 * @param {Array<object>} children - 中身
 * @param {object} [extra] - 足すキー
 * @returns {object} フォルダのアイテム
 */
function groupItem(id, children, extra = {}) {
    return { kind: 'group', id, name: id, visible: true, locked: false, children, ...extra };
}

/**
 * sourceを除いたスプライトのJSを開き直し、もう一度書き出した`elements`を返す。
 * @param {Array<object>} items - アイテム
 * @returns {{original: Array<object>, again: Array<object>}} 元の`elements`と開き直して書き出し直した`elements`
 */
function roundTrip(items) {
    const data = SpriteSerializer.serialize(items);
    const original = data.elements;
    delete data.source;
    const result = FileContentReader.deserializeFromText(CodeExporter.toModuleText(data));
    assert.equal(result.ok, true);
    assert.equal(result.skipped.length, 0);
    return { original, again: SpriteSerializer.serialize(result.items).elements };
}

describe('スプライトの往復でのフォルダの不透明度（sourceなし）', () => {
    it('50%のフォルダ', () => {
        const { original, again } = roundTrip([shapeItem('a', 0), groupItem('g', [shapeItem('b', 10), shapeItem('c', 30)], { opacity: 50 })]);
        assert.equal(original[1].kind, 'group');
        assert.deepEqual(again, original);
    });

    it('入れ子のフォルダ', () => {
        const { original, again } = roundTrip([groupItem('o', [shapeItem('a', 0), groupItem('i', [shapeItem('b', 20)], { opacity: 20 })], { opacity: 50 })]);
        assert.deepEqual(again, original);
    });

    it('50%の図形を入れた50%のフォルダ', () => {
        const { original, again } = roundTrip([groupItem('g', [shapeItem('a', 0, 50), shapeItem('b', 20)], { opacity: 50 })]);
        assert.equal(original[0].elements[0].opacity, 50);
        assert.deepEqual(again, original);
    });

    it('複合パスのフォルダ（50%）', () => {
        const { original, again } = roundTrip([groupItem('cp', [shapeItem('a', 0), shapeItem('b', 20)], { compound: true, opacity: 50 })]);
        assert.equal(original[0].kind, 'group');
        assert.equal(original[0].elements[0].kind, 'compoundPath');
        assert.deepEqual(again, original);
    });

    it('0%のフォルダ', () => {
        const { original, again } = roundTrip([groupItem('g', [shapeItem('a', 0)], { opacity: 0 })]);
        assert.equal(original[0].opacity, 0);
        assert.deepEqual(again, original);
    });
});

describe('スプライトの往復でのフォルダの不透明度（sourceあり）', () => {
    it('source入りのJSを開き直したときもフォルダの値が戻る', () => {
        const items = [groupItem('g', [shapeItem('a', 0), groupItem('h', [shapeItem('b', 20)], { opacity: 0 })], { opacity: 50 })];
        const result = FileContentReader.deserializeFromText(CodeExporter.toModuleText(SpriteSerializer.serialize(items)));
        assert.equal(result.ok, true);
        assert.equal(result.items[0].opacity, 50);
        assert.equal(result.items[0].children[1].opacity, 0);
    });
});
