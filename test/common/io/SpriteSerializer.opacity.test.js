/**
 * 責務: SpriteSerializerの版7（図形1つの描画要素の`opacity`・`layerBounds`・`resolveElementOpacity`・`checkFormat`の版7の受理）を、実物の図形と公開APIのみで検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SpriteSerializer, resolveElementOpacity } from '../../../js/common/io/SpriteSerializer.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

/**
 * 図形のアイテムを作る。
 * @param {object} shape - 図形
 * @param {object} [attrs] - opacity・visibleなど
 * @returns {object} 図形のアイテム
 */
function s(shape, attrs = {}) {
    return { kind: 'shape', shape, ...attrs };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id - フォルダのid
 * @param {Array<object>} children - 中身
 * @param {object} [attrs] - compoundなど
 * @returns {object} フォルダのアイテム
 */
function g(id, children, attrs = {}) {
    return { kind: 'group', id, children, ...attrs };
}

/**
 * 線と塗りのある四角を作る。
 * @param {number} a - 左上のx・y
 * @param {number} b - 右下のx・y
 * @returns {Rect} 四角
 */
function rect(a, b) {
    return new Rect(a, a, b, b, '#000000', 4, '#ff0000');
}

describe('SpriteSerializer: 描画要素の不透明度（版7）', () => {
    it('100%（キーなし・100）の図形の要素は opacity・layerBounds を持たず、キー列が今までと同じ', () => {
        const shape = rect(0, 10);
        const expected = Object.keys(shape.toDrawElement());
        for (const attrs of [{}, { opacity: 100 }]) {
            const el = SpriteSerializer.serialize([s(shape, attrs)]).elements[0];
            assert.deepEqual(Object.keys(el), expected);
        }
    });

    it('50%の図形は最後に opacity・layerBounds をこの順で持ち、layerBounds は computeShapesBounds([図形]) と同じ', () => {
        const shape = rect(0, 10);
        const el = SpriteSerializer.serialize([s(shape, { opacity: 50 })]).elements[0];
        const keys = Object.keys(el);
        assert.deepEqual(keys.slice(-2), ['opacity', 'layerBounds']);
        assert.deepEqual(keys.slice(0, -2), Object.keys(shape.toDrawElement()));
        assert.equal(el.opacity, 50);
        assert.deepEqual(el.layerBounds, SpriteSerializer.computeShapesBounds([shape]));
    });

    it('0%も書く（99も書く）', () => {
        const data = SpriteSerializer.serialize([s(new Line(0, 0, 10, 10), { opacity: 0 }), s(new Line(0, 0, 5, 5), { opacity: 99 })]);
        assert.equal(data.elements[0].opacity, 0);
        assert.equal(data.elements[1].opacity, 99);
        assert.ok('layerBounds' in data.elements[0]);
    });

    it('複合パスの中の図形の値は compoundPath に出ない', () => {
        const data = SpriteSerializer.serialize([
            g('c', [s(rect(0, 10), { opacity: 30 }), s(rect(2, 8), { opacity: 60 })], { compound: true }),
        ]);
        assert.equal(data.elements.length, 1);
        assert.equal(data.elements[0].kind, 'compoundPath');
        assert.equal('opacity' in data.elements[0], false);
        assert.equal('layerBounds' in data.elements[0], false);
    });

    it('普通のフォルダの中の図形の値は効く', () => {
        const data = SpriteSerializer.serialize([g('f', [s(rect(0, 10), { opacity: 30 })])]);
        assert.equal(data.elements[0].opacity, 30);
    });

    it('最上位の bounds は不透明度で変わらない', () => {
        const withOpacity = SpriteSerializer.serialize([s(rect(0, 10), { opacity: 10 }), s(new Line(5, 5, 30, 40), { opacity: 0 })]);
        const without = SpriteSerializer.serialize([s(rect(0, 10)), s(new Line(5, 5, 30, 40))]);
        assert.deepEqual(withOpacity.bounds, without.bounds);
    });

    it('隠した図形は要素にならない', () => {
        const data = SpriteSerializer.serialize([s(rect(0, 10), { opacity: 50, visible: false }), s(rect(20, 30), { opacity: 40 })]);
        assert.equal(data.elements.length, 1);
        assert.equal(data.elements[0].opacity, 40);
    });

    it('source には作業データの opacity が残る', () => {
        const data = SpriteSerializer.serialize([s(rect(0, 10), { opacity: 25 })]);
        assert.equal(data.source.shapes[0].opacity, 25);
    });

    it('formatVersion は 8 で、checkFormat は版1〜8を受理し版9を受理しない', () => {
        const data = SpriteSerializer.serialize([]);
        assert.equal(data.formatVersion, 8);
        for (const formatVersion of [1, 2, 3, 4, 5, 6, 7, 8]) {
            assert.equal(SpriteSerializer.checkFormat({ ...data, formatVersion }), 'supported');
        }
        assert.equal(SpriteSerializer.checkFormat({ ...data, formatVersion: 9 }), 'unsupportedVersion');
    });
});

describe('SpriteSerializer: resolveElementOpacity', () => {
    it('0・50・100はそのまま', () => {
        assert.equal(resolveElementOpacity(0), 0);
        assert.equal(resolveElementOpacity(50), 50);
        assert.equal(resolveElementOpacity(100), 100);
    });

    it('受理しない値は100', () => {
        for (const value of [-1, 101, 50.5, '50', null, undefined, NaN, Infinity, {}, []]) {
            assert.equal(resolveElementOpacity(value), 100);
        }
    });
});
