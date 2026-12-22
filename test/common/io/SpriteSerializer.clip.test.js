/**
 * 責務: `SpriteSerializer.serialize`が、効いている切り抜きのフォルダを描画要素`clip`で書くこと（形・キー順・入れ子・書かないとき・`bounds`・隠したときの扱い）を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Line } from '../../../js/common/shapes/Line.js';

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
    return { kind: 'shape', shape: rect, ...extra };
}

/**
 * 円の図形のアイテムを作る。
 * @param {string} id - 図形のid
 * @param {number} x - 左上のx
 * @param {object} [extra] - 足すキー
 * @returns {object} 図形のアイテム
 */
function circleItem(id, x, extra = {}) {
    const ellipse = new Ellipse(x, 5, x + 30, 35, 'circle', '#aa0000', 2, '#00bb00');
    ellipse.id = id;
    return { kind: 'shape', shape: ellipse, ...extra };
}

/**
 * 直線の図形のアイテムを作る（塗りの範囲を持たない図形）。
 * @param {string} id - 図形のid
 * @param {object} [extra] - 足すキー
 * @returns {object} 図形のアイテム
 */
function lineItem(id, extra = {}) {
    const line = new Line(0, 0, 50, 50, '#000000', 2);
    line.id = id;
    return { kind: 'shape', shape: line, ...extra };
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
 * 図形1つの輪郭（スタイルの7キーを除いたもの）を求める。
 * @param {object} shape - 図形
 * @returns {object} 輪郭
 */
function outlineOf(shape) {
    const { strokeColor, strokeWidth, strokePosition, strokeCap, strokeJoin, fillColor, fillGradient, ...outline } = shape.toDrawElement();
    return outline;
}

/**
 * 役割のキー（`clip`・`compound`）を再帰で外した写しを返す（役割をふつうにした絵）。
 * @param {Array<object>} items - アイテムの入れ子
 * @returns {Array<object>} 役割をふつうにしたアイテム
 */
function plainItems(items) {
    return items.map((item) => {
        if (item.kind !== 'group') {
            return item;
        }
        const { clip, ...rest } = item;
        return { ...rest, children: plainItems(item.children) };
    });
}

describe('SpriteSerializer.serialize: clip要素', () => {
    it('切り抜きのフォルダがclip要素になる（キー順・base・outlines・elements）', () => {
        const items = [groupItem('c', [rectItem('b', 0), circleItem('t1', 20), circleItem('t2', 40)], { clip: true })];
        const { elements } = SpriteSerializer.serialize(items);
        assert.equal(elements.length, 1);
        const clip = elements[0];
        assert.deepStrictEqual(Object.keys(clip), ['kind', 'base', 'outlines', 'elements']);
        assert.equal(clip.kind, 'clip');
        assert.deepStrictEqual(clip.base, items[0].children[0].shape.toDrawElement());
        assert.deepStrictEqual(clip.outlines, [outlineOf(items[0].children[0].shape)]);
        assert.deepStrictEqual(clip.elements, [items[0].children[1].shape.toDrawElement(), items[0].children[2].shape.toDrawElement()]);
        assert.equal('opacity' in clip, false);
        assert.equal('layerBounds' in clip, false);
    });

    it('切り抜きを使わない絵のelements・boundsは変わらない', () => {
        const items = [rectItem('a', 0), groupItem('g', [circleItem('b', 20), rectItem('c', 50)])];
        const data = SpriteSerializer.serialize(items);
        assert.deepStrictEqual(data.elements, [
            items[0].shape.toDrawElement(),
            items[1].children[0].shape.toDrawElement(),
            items[1].children[1].shape.toDrawElement(),
        ]);
    });

    it('効かない切り抜き（一番下が直線・中が1つ・外の複合パスの中）は役割をふつうにした絵と同じ', () => {
        const cases = [
            [groupItem('c', [lineItem('b'), circleItem('t', 20)], { clip: true })],
            [groupItem('c', [rectItem('b', 0)], { clip: true })],
            [groupItem('c', [], { clip: true })],
            [groupItem('cp', [
                groupItem('c', [rectItem('b', 0), circleItem('t', 20)], { clip: true }),
                rectItem('o', 60),
            ], { compound: true })],
        ];
        for (const items of cases) {
            const actual = SpriteSerializer.serialize(items);
            const plain = SpriteSerializer.serialize(plainItems(items));
            assert.deepStrictEqual(actual.elements, plain.elements);
            assert.deepStrictEqual(actual.bounds, plain.bounds);
            assert.equal(JSON.stringify(actual.elements).includes('"clip"'), false);
        }
    });

    it('boundsは役割をふつうにした絵と同じ（切り抜かれて見えない部分を含む）', () => {
        const items = [groupItem('c', [rectItem('b', 0), circleItem('t', 100)], { clip: true })];
        const actual = SpriteSerializer.serialize(items);
        const plain = SpriteSerializer.serialize(plainItems(items));
        assert.deepStrictEqual(actual.bounds, plain.bounds);
        assert.ok(actual.bounds.maxX > 100);
    });

    it('不透明度のある切り抜きのフォルダはgroupの中にclip', () => {
        const items = [groupItem('c', [rectItem('b', 0), circleItem('t', 20)], { clip: true, opacity: 50 })];
        const { elements } = SpriteSerializer.serialize(items);
        assert.equal(elements.length, 1);
        assert.equal(elements[0].kind, 'group');
        assert.deepStrictEqual(Object.keys(elements[0]), ['kind', 'elements', 'opacity', 'layerBounds']);
        assert.equal(elements[0].opacity, 50);
        assert.equal(elements[0].elements.length, 1);
        assert.equal(elements[0].elements[0].kind, 'clip');
    });

    it('切り抜きの中の切り抜き・不透明度のフォルダが入れ子になる', () => {
        const items = [groupItem('c', [
            rectItem('b', 0),
            groupItem('g', [circleItem('t1', 10), circleItem('t2', 25)], { opacity: 50 }),
            groupItem('i', [rectItem('ib', 5), circleItem('it', 15)], { clip: true }),
        ], { clip: true })];
        const { elements } = SpriteSerializer.serialize(items);
        const clip = elements[0];
        assert.equal(clip.kind, 'clip');
        assert.deepStrictEqual(clip.elements.map((element) => element.kind), ['group', 'clip']);
        assert.deepStrictEqual(Object.keys(clip.elements[1]), ['kind', 'base', 'outlines', 'elements']);
        assert.equal(clip.elements[1].outlines.length, 1);
    });

    it('一番下が不透明度のある複合パスならbaseはgroupの中にcompoundPath', () => {
        const items = [groupItem('c', [
            groupItem('cp', [rectItem('a', 0), circleItem('h', 10)], { compound: true, opacity: 50 }),
            circleItem('t', 20),
        ], { clip: true })];
        const { elements } = SpriteSerializer.serialize(items);
        const clip = elements[0];
        assert.equal(clip.kind, 'clip');
        assert.equal(clip.base.kind, 'group');
        assert.equal(clip.base.opacity, 50);
        assert.equal(clip.base.elements.length, 1);
        assert.equal(clip.base.elements[0].kind, 'compoundPath');
        assert.deepStrictEqual(clip.outlines, [outlineOf(items[0].children[0].children[0].shape), outlineOf(items[0].children[0].children[1].shape)]);
    });

    it('一番下が複合パス（不透明度なし）ならbaseはcompoundPath', () => {
        const items = [groupItem('c', [
            groupItem('cp', [rectItem('a', 0), circleItem('h', 10)], { compound: true }),
            circleItem('t', 20),
        ], { clip: true })];
        const clip = SpriteSerializer.serialize(items).elements[0];
        assert.equal(clip.base.kind, 'compoundPath');
        assert.equal(clip.outlines.length, 2);
    });

    it('一番下が50%の図形ならbaseにopacity・layerBoundsが付く', () => {
        const items = [groupItem('c', [rectItem('b', 0, { opacity: 50 }), circleItem('t', 20)], { clip: true })];
        const clip = SpriteSerializer.serialize(items).elements[0];
        assert.equal(clip.base.opacity, 50);
        assert.ok(clip.base.layerBounds);
        assert.equal('opacity' in clip, false);
    });

    it('一番下を隠すと一番下も上のアイテムも要素にならない', () => {
        const items = [groupItem('c', [rectItem('b', 0, { visible: false }), circleItem('t', 20)], { clip: true }), rectItem('o', 80)];
        const data = SpriteSerializer.serialize(items);
        assert.deepStrictEqual(data.elements, [items[1].shape.toDrawElement()]);
        assert.deepStrictEqual(data.bounds, SpriteSerializer.serialize([items[1]]).bounds);
    });

    it('切り抜きのフォルダを隠すと要素にならない', () => {
        const items = [groupItem('c', [rectItem('b', 0), circleItem('t', 20)], { clip: true, visible: false })];
        const data = SpriteSerializer.serialize(items);
        assert.deepStrictEqual(data.elements, []);
        assert.equal(data.bounds, null);
    });

    it('上のアイテムをすべて隠すと切り抜かれるものが無いので一番下だけの要素になる（clipは作らない）', () => {
        const items = [groupItem('c', [rectItem('b', 0), circleItem('t', 20, { visible: false })], { clip: true })];
        const data = SpriteSerializer.serialize(items);
        assert.equal(JSON.stringify(data.elements).includes('"clip"'), false);
        assert.deepStrictEqual(data.elements, [items[0].children[0].shape.toDrawElement()]);
    });
});
