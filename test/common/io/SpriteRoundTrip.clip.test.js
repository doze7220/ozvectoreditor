/**
 * 責務: 切り抜きのフォルダが、書き出したスプライト（`source`から・`source`の無い`elements`から）の読み込みで戻ることを、`FileContentReader`経由で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FileContentReader } from '../../../js/common/io/FileContentReader.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';

/**
 * 四角の図形のアイテムを作る。
 * @param {string} id - 図形のid
 * @param {number} x - 左上のx
 * @param {object} [extra] - 足すキー
 * @returns {object} 図形のアイテム
 */
function rectItem(id, x, extra = {}) {
    const rect = new Rect(x, 10, x + 40, 40, '#112233', 4, '#445566');
    rect.id = id;
    return { kind: 'shape', shape: rect, name: id, visible: true, locked: false, ...extra };
}

/**
 * 円の図形のアイテムを作る。
 * @param {string} id - 図形のid
 * @param {number} x - 左上のx
 * @returns {object} 図形のアイテム
 */
function circleItem(id, x) {
    const ellipse = new Ellipse(x, 5, x + 30, 35, 'circle', '#aa0000', 2, '#00bb00');
    ellipse.id = id;
    return { kind: 'shape', shape: ellipse, name: id, visible: true, locked: false };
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
 * sourceを除いたスプライトのJSを開き直し、もう一度書き出した`elements`・`bounds`を返す。
 * @param {Array<object>} items - アイテム
 * @returns {{original: object, again: object, result: object}} 元・開き直して書き出し直したスプライトデータと読み込みの結果
 */
function roundTrip(items) {
    const data = SpriteSerializer.serialize(items);
    const original = { elements: data.elements, bounds: data.bounds };
    delete data.source;
    const result = FileContentReader.deserializeFromText(CodeExporter.toModuleText(data));
    assert.equal(result.ok, true);
    assert.equal(result.skipped.length, 0);
    const again = SpriteSerializer.serialize(result.items);
    return { original, again: { elements: again.elements, bounds: again.bounds }, result };
}

describe('スプライトの往復での切り抜き（sourceなし）', () => {
    it('一番下が図形', () => {
        const { original, again, result } = roundTrip([groupItem('c', [rectItem('b', 0), circleItem('t1', 20), circleItem('t2', 40)], { clip: true })]);
        assert.equal(original.elements[0].kind, 'clip');
        assert.deepEqual(again, original);
        assert.equal(result.items[0].clip, true);
        assert.equal(result.items[0].children.length, 3);
    });

    it('一番下が複合パス', () => {
        const items = [groupItem('c', [
            groupItem('cp', [rectItem('a', 0), rectItem('b', 10)], { compound: true }),
            circleItem('t', 20),
        ], { clip: true })];
        const { original, again, result } = roundTrip(items);
        assert.equal(original.elements[0].base.kind, 'compoundPath');
        assert.deepEqual(again, original);
        assert.equal(result.items[0].children[0].compound, true);
    });

    it('一番下が不透明度のある複合パス', () => {
        const items = [groupItem('c', [
            groupItem('cp', [rectItem('a', 0), rectItem('b', 10)], { compound: true, opacity: 50 }),
            circleItem('t', 20),
        ], { clip: true })];
        const { original, again, result } = roundTrip(items);
        assert.equal(original.elements[0].base.kind, 'group');
        assert.deepEqual(again, original);
        const base = result.items[0].children[0];
        assert.equal(result.items[0].clip, true);
        assert.equal(base.compound, true);
        assert.equal(base.opacity, 50);
    });

    it('入れ子（切り抜きの中の切り抜き）', () => {
        const items = [groupItem('o', [
            rectItem('b', 0),
            groupItem('i', [circleItem('b2', 10), circleItem('t', 20)], { clip: true }),
        ], { clip: true })];
        const { original, again } = roundTrip(items);
        assert.equal(original.elements[0].elements[0].kind, 'clip');
        assert.deepEqual(again, original);
    });

    it('不透明度のある切り抜きのフォルダは、不透明度のフォルダの中に切り抜きのフォルダが入った2段で戻り、書き出し直した要素は同じ', () => {
        const items = [groupItem('c', [rectItem('b', 0), circleItem('t', 20)], { clip: true, opacity: 50 })];
        const { original, again, result } = roundTrip(items);
        assert.equal(original.elements[0].kind, 'group');
        assert.equal(original.elements[0].elements[0].kind, 'clip');
        assert.deepEqual(again, original);
        assert.equal(result.items[0].opacity, 50);
        assert.notEqual(result.items[0].clip, true);
        assert.equal(result.items[0].children[0].clip, true);
    });

    it('効かない切り抜き（中が1つ）はふつうのフォルダ（平らな要素）として書かれ、往復で変わらない', () => {
        const { original, again, result } = roundTrip([groupItem('c', [rectItem('b', 0)], { clip: true })]);
        assert.equal(original.elements[0].kind, 'polyline');
        assert.deepEqual(again, original);
        assert.notEqual(result.items[0]?.clip, true);
    });
});

describe('スプライトの往復での切り抜き（sourceあり）', () => {
    it('source入りのJSを開き直したときも役割が戻る', () => {
        const items = [groupItem('c', [rectItem('b', 0), circleItem('t', 20)], { clip: true })];
        const result = FileContentReader.deserializeFromText(CodeExporter.toModuleText(SpriteSerializer.serialize(items)));
        assert.equal(result.ok, true);
        assert.equal(result.items[0].clip, true);
        assert.equal(result.items[0].children.length, 2);
    });
});
