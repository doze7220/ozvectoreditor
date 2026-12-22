/**
 * 責務: `SpriteSerializer.serialize`が、不透明度が100%未満のフォルダを描画要素`group`で書くこと（形・キー順・書かないとき・`bounds`）を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { buildDrawUnits, listCompoundPaths } from '../../../js/common/core/CompoundPathRules.js';
import { listGroupOpacityLayers } from '../../../js/common/core/ShapeOpacityRules.js';
import { listVisibleShapes } from '../../../js/common/core/ItemStateRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

/**
 * 図形のアイテムを作る。
 * @param {string} id - 図形のid
 * @param {number} x - 左上のx
 * @param {object} [extra] - 足すキー
 * @returns {object} 図形のアイテム
 */
function shapeItem(id, x, extra = {}) {
    const rect = new Rect(x, 10, 40, 30, '#112233', 4, '#445566');
    rect.id = id;
    return { kind: 'shape', shape: rect, ...extra };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id - フォルダのid
 * @param {Array<object>} children - 中身
 * @param {object} [extra] - 足すキー
 * @returns {object} フォルダのアイテム
 */
function groupItem(id, children, extra = {}) {
    return { kind: 'group', id, children, ...extra };
}

/**
 * 同じ図形を描く単位にして外枠を求める（`group`の要素の`layerBounds`の期待値用）。
 * @param {Array<object>} items - アイテムの入れ子
 * @returns {Array<object>} 描く単位
 */
function unitsOf(items) {
    return buildDrawUnits(listVisibleShapes(items), listCompoundPaths(items), listGroupOpacityLayers(items));
}

describe('SpriteSerializer.serialize: フォルダの不透明度（group要素）', () => {
    it('100%のフォルダ（キーなし）だけの絵は、フォルダを除いて平らにしたものと同じ', () => {
        const nested = [shapeItem('a', 0), groupItem('g', [shapeItem('b', 10), groupItem('h', [shapeItem('c', 30)])]), shapeItem('d', 60)];
        const flat = [shapeItem('a', 0), shapeItem('b', 10), shapeItem('c', 30), shapeItem('d', 60)];
        const withFolder = SpriteSerializer.serialize(nested);
        const without = SpriteSerializer.serialize(flat);
        assert.deepStrictEqual(withFolder.elements, without.elements);
        assert.deepStrictEqual(withFolder.bounds, without.bounds);
        assert.equal(withFolder.elements.some((element) => element.kind === 'group'), false);
    });

    it('50%のフォルダはgroup要素1つ（キー順・elements・layerBounds）で、前後の図形は外に並ぶ', () => {
        const items = [shapeItem('a', 0), groupItem('g', [shapeItem('b', 10), shapeItem('c', 30)], { opacity: 50 }), shapeItem('d', 60)];
        const { elements } = SpriteSerializer.serialize(items);
        assert.equal(elements.length, 3);
        assert.equal(elements[0].kind, 'polyline');
        assert.equal(elements[2].kind, 'polyline');
        const group = elements[1];
        assert.deepStrictEqual(Object.keys(group), ['kind', 'elements', 'opacity', 'layerBounds']);
        assert.equal(group.kind, 'group');
        assert.equal(group.opacity, 50);
        assert.equal(group.elements.length, 2);
        const plain = SpriteSerializer.serialize([shapeItem('b', 10), shapeItem('c', 30)]).elements;
        assert.deepStrictEqual(group.elements, plain);
        const unit = unitsOf(items).find((u) => u.kind === 'group');
        assert.deepStrictEqual(group.layerBounds, SpriteSerializer.computeDrawUnitBounds(unit));
    });

    it('入れ子のフォルダはgroupの中にgroupを持つ', () => {
        const items = [groupItem('o', [shapeItem('a', 0), groupItem('i', [shapeItem('b', 20)], { opacity: 20 })], { opacity: 50 })];
        const { elements } = SpriteSerializer.serialize(items);
        assert.equal(elements.length, 1);
        assert.equal(elements[0].opacity, 50);
        assert.equal(elements[0].elements.length, 2);
        const inner = elements[0].elements[1];
        assert.deepStrictEqual(Object.keys(inner), ['kind', 'elements', 'opacity', 'layerBounds']);
        assert.equal(inner.opacity, 20);
        assert.equal(inner.elements.length, 1);
    });

    it('50%の図形を入れた50%のフォルダは、内側の図形の要素がopacity・layerBoundsを持つ', () => {
        const items = [groupItem('g', [shapeItem('a', 0, { opacity: 50 }), shapeItem('b', 30)], { opacity: 50 })];
        const { elements } = SpriteSerializer.serialize(items);
        const [first, second] = elements[0].elements;
        assert.equal(first.opacity, 50);
        assert.ok(first.layerBounds);
        assert.equal('opacity' in second, false);
        assert.equal('layerBounds' in second, false);
    });

    it('複合パスのフォルダが50%ならgroupの中にcompoundPath1つ（compoundPathはopacityを持たない）', () => {
        const items = [groupItem('cp', [shapeItem('a', 0), shapeItem('b', 20)], { compound: true, opacity: 50 })];
        const { elements } = SpriteSerializer.serialize(items);
        assert.equal(elements.length, 1);
        assert.equal(elements[0].kind, 'group');
        assert.equal(elements[0].opacity, 50);
        assert.equal(elements[0].elements.length, 1);
        assert.equal(elements[0].elements[0].kind, 'compoundPath');
        assert.equal('opacity' in elements[0].elements[0], false);
        assert.equal('layerBounds' in elements[0].elements[0], false);
    });

    it('複合パスのフォルダの中の50%のフォルダはgroupにならない', () => {
        const items = [groupItem('cp', [groupItem('in', [shapeItem('a', 0), shapeItem('b', 20)], { opacity: 50 })], { compound: true })];
        const { elements } = SpriteSerializer.serialize(items);
        assert.equal(elements.length, 1);
        assert.equal(elements[0].kind, 'compoundPath');
    });

    it('0%のフォルダはopacity: 0で書く', () => {
        const { elements } = SpriteSerializer.serialize([groupItem('g', [shapeItem('a', 0)], { opacity: 0 })]);
        assert.equal(elements.length, 1);
        assert.equal(elements[0].kind, 'group');
        assert.equal(elements[0].opacity, 0);
    });

    it('空のフォルダ・中がすべて隠れたフォルダ・隠れたフォルダは要素を作らない', () => {
        const items = [
            groupItem('e', [], { opacity: 50 }),
            groupItem('h', [shapeItem('a', 0, { visible: false })], { opacity: 50 }),
            groupItem('v', [shapeItem('b', 10)], { opacity: 50, visible: false }),
        ];
        const data = SpriteSerializer.serialize(items);
        assert.deepStrictEqual(data.elements, []);
        assert.equal(data.bounds, null);
    });

    it('最上位のboundsは、フォルダのopacityを除いた同じ絵のboundsと同じ', () => {
        const make = (opacity) => [
            shapeItem('a', 0),
            groupItem('g', [shapeItem('b', 10, { opacity: 30 }), shapeItem('c', 90)], opacity === undefined ? {} : { opacity }),
        ];
        const withOpacity = SpriteSerializer.serialize(make(50));
        const without = SpriteSerializer.serialize(make(undefined));
        assert.deepStrictEqual(withOpacity.bounds, without.bounds);
    });
});
