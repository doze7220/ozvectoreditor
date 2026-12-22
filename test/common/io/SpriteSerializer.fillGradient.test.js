/**
 * 責務: SpriteSerializerの書き出しが描画要素の塗りのグラデーション（fillGradient）を持つこと・外枠を変えないこと、およびreadElementFillGradientの受理と写しを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SpriteSerializer, readElementFillGradient } from '../../../js/common/io/SpriteSerializer.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Path } from '../../../js/common/shapes/Path.js';

/**
 * 正しいグラデーションの値を作る。
 * @param {Object} [override] - 上書きするキー
 * @returns {Object} 値
 */
function makeGradient(override = {}) {
    return {
        type: 'linear',
        stops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#0000ff' }],
        origin: { x: 0, y: 0 },
        unitX: { x: 100, y: 0 },
        unitY: { x: 0, y: 100 },
        ...override,
    };
}

/**
 * 図形のアイテムを作る。
 * @param {object} shape - 図形
 * @returns {object} 図形のアイテム
 */
function s(shape) {
    return { kind: 'shape', shape };
}

/**
 * 複合パスのフォルダのアイテムを作る。
 * @param {Array<object>} children - 中身
 * @returns {object} フォルダのアイテム
 */
function compound(children) {
    return { kind: 'group', id: 'c', children, compound: true };
}

describe('SpriteSerializer 描画要素のfillGradient', () => {
    it('四角・円・閉じたパスの要素はfillColorの直後にfillGradientを持つ', () => {
        const rect = new Rect(0, 0, 100, 100, '#000000', 2, '#ff0000', undefined, {}, makeGradient());
        const circle = new Ellipse(0, 0, 100, 100, 'circle', '#000000', 2, '#ff0000', undefined, {}, makeGradient({ type: 'radial' }));
        const path = new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 80 }], true, '#000000', 2, '#ff0000', undefined, undefined, {}, makeGradient());
        const { elements } = SpriteSerializer.serialize([rect, circle, path]);
        for (const element of elements) {
            const keys = Object.keys(element);
            assert.equal(keys[keys.length - 1], 'fillGradient');
            assert.equal(keys[keys.length - 2], 'fillColor');
        }
        assert.deepEqual(elements[0].fillGradient, makeGradient());
        assert.equal(elements[1].fillGradient.type, 'radial');
    });

    it('塗りなしの要素には無い', () => {
        const noFill = new Rect(0, 0, 100, 100, '#000000', 2, null, undefined, {}, makeGradient());
        const openNoFill = new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 80 }], false, '#000000', 2, null, undefined, undefined, {}, makeGradient());
        const { elements } = SpriteSerializer.serialize([noFill, openNoFill]);
        for (const element of elements) {
            assert.equal('fillGradient' in element, false);
        }
    });

    it('塗りのある開いた形（弧・開いたパス）の要素にはfillColorの直後に書く', () => {
        const arc = new Ellipse(0, 0, 100, 100, 'arc', '#000000', 2, '#ff0000', undefined, {}, makeGradient());
        const open = new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 80 }], false, '#000000', 2, '#ff0000', undefined, undefined, {}, makeGradient());
        const { elements } = SpriteSerializer.serialize([arc, open]);
        for (const element of elements) {
            const keys = Object.keys(element);
            assert.equal(keys[keys.indexOf('fillColor') + 1], 'fillGradient');
            assert.deepEqual(element.fillGradient, makeGradient());
        }
    });

    it('複合パスは要素にfillGradientを持ち、outlinesには無い', () => {
        const base = new Rect(0, 0, 100, 100, '#000000', 2, '#ff0000', undefined, {}, makeGradient());
        const top = new Rect(20, 20, 40, 40, '#000000', 2, '#00ff00');
        const { elements } = SpriteSerializer.serialize([compound([s(base), s(top)])]);
        const el = elements[0];
        assert.equal(el.kind, 'compoundPath');
        const keys = Object.keys(el);
        assert.equal(keys[keys.length - 1], 'fillGradient');
        assert.equal(keys[keys.length - 2], 'fillColor');
        assert.deepEqual(el.fillGradient, makeGradient());
        for (const outline of el.outlines) {
            assert.equal('fillGradient' in outline, false);
        }
    });

    it('複合パスの一番下の図形が塗りなしなら無い', () => {
        const base = new Rect(0, 0, 100, 100, '#000000', 2, null, undefined, {}, makeGradient());
        const top = new Rect(20, 20, 40, 40, '#000000', 2, '#00ff00');
        const el = SpriteSerializer.serialize([compound([s(base), s(top)])]).elements[0];
        assert.equal('fillGradient' in el, false);
    });

    it('グラデーションの有無でboundsが変わらない', () => {
        const withGradient = new Rect(0, 0, 100, 100, '#000000', 4, '#ff0000', undefined, {}, makeGradient());
        const without = new Rect(0, 0, 100, 100, '#000000', 4, '#ff0000');
        assert.deepEqual(SpriteSerializer.serialize([withGradient]).bounds, SpriteSerializer.serialize([without]).bounds);
        assert.deepEqual(SpriteSerializer.computeShapesBounds([withGradient]), SpriteSerializer.computeShapesBounds([without]));
    });
});

describe('readElementFillGradient', () => {
    it('受理できる値は写し（別オブジェクト・キー順type, stops, origin, unitX, unitY・余分なキーなし）', () => {
        const value = { ...makeGradient(), extra: 1 };
        const copy = readElementFillGradient(value);
        assert.deepEqual(copy, makeGradient());
        assert.deepEqual(Object.keys(copy), ['type', 'stops', 'origin', 'unitX', 'unitY']);
        assert.notEqual(copy, value);
        assert.notEqual(copy.stops, value.stops);
        assert.notEqual(copy.origin, value.origin);
    });

    it('円形・潰れた軸の値も受理する', () => {
        assert.notEqual(readElementFillGradient(makeGradient({ type: 'radial' })), null);
        assert.notEqual(readElementFillGradient(makeGradient({ unitY: { x: 100, y: 0 } })), null);
    });

    it('受理できない値はnull', () => {
        const bad = [
            undefined, null, [], 'x', 1,
            makeGradient({ type: 'solid' }), makeGradient({ type: 'conic' }), makeGradient({ type: 'Linear' }), makeGradient({ type: '' }),
            makeGradient({ stops: null }),
            makeGradient({ stops: [{ offset: 0, color: '#fff' }] }),
            makeGradient({ stops: [{ offset: 0, color: '#fff' }, { offset: 0.5, color: '#000' }, { offset: 1, color: '#000' }] }),
            makeGradient({ stops: [{ offset: 0, color: '#fff' }, { offset: 0.5, color: '#000' }] }),
            makeGradient({ stops: [{ offset: 1, color: '#fff' }, { offset: 0, color: '#000' }] }),
            makeGradient({ stops: [{ offset: 0, color: 1 }, { offset: 1, color: '#000' }] }),
            makeGradient({ origin: undefined }),
            makeGradient({ unitX: { x: NaN, y: 0 } }),
            makeGradient({ unitY: { x: 0, y: Infinity } }),
            makeGradient({ origin: { x: '1', y: 0 } }),
        ];
        for (const value of bad) {
            assert.equal(readElementFillGradient(value), null);
        }
    });
});
