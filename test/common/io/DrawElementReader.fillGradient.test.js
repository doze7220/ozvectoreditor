/**
 * 責務: DrawElementReaderが描画要素の塗りのグラデーション（fillGradient）を図形データへ写すこと・写さない場合を、公開APIと`ShapeFactory.fromJSON`を通して検証する（書き出しからの往復を含む）。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DrawElementReader } from '../../../js/common/io/DrawElementReader.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { ShapeFactory } from '../../../js/common/core/ShapeFactory.js';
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
 * 閉じた`polyline`要素を作る。
 * @param {Object} [override] - 上書きするキー
 * @returns {Object} 描画要素
 */
function polyline(override = {}) {
    return {
        kind: 'polyline',
        points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 80 }],
        closed: true,
        strokeColor: '#000000',
        strokeWidth: 2,
        fillColor: '#ff0000',
        fillGradient: makeGradient(),
        ...override,
    };
}

/**
 * 閉じた`bezierPath`要素を作る。
 * @param {Object} [override] - 上書きするキー
 * @returns {Object} 描画要素
 */
function bezierPath(override = {}) {
    return {
        kind: 'bezierPath',
        points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 80 }],
        segments: [
            { kind: 'cubic', control1: { x: 20, y: -10 }, control2: { x: 80, y: -10 } },
            { kind: 'line' },
            { kind: 'line' },
        ],
        closed: true,
        strokeColor: '#000000',
        strokeWidth: 2,
        fillColor: '#ff0000',
        fillGradient: makeGradient(),
        ...override,
    };
}

/**
 * 円（閉じた1周）の`ellipse`要素を作る。
 * @param {Object} [override] - 上書きするキー
 * @returns {Object} 描画要素
 */
function ellipse(override = {}) {
    return {
        kind: 'ellipse',
        x: 50,
        y: 50,
        radiusX: 40,
        radiusY: 40,
        rotation: 0,
        startAngle: 0,
        endAngle: Math.PI * 2,
        closed: true,
        strokeColor: '#000000',
        strokeWidth: 2,
        fillColor: '#ff0000',
        fillGradient: makeGradient({ type: 'radial' }),
        ...override,
    };
}

describe('DrawElementReader 描画要素のfillGradient', () => {
    it('閉じたpolyline・bezierPath・ellipse（円）のfillGradientが図形データへ写り、図形になる', () => {
        const cases = [
            [polyline(), makeGradient()],
            [bezierPath(), makeGradient()],
            [ellipse(), makeGradient({ type: 'radial' })],
        ];
        for (const [element, expected] of cases) {
            const data = DrawElementReader.toShapeData(element);
            assert.deepEqual(data.fillGradient, expected);
            assert.notEqual(data.fillGradient, element.fillGradient);
            const keys = Object.keys(data);
            assert.equal(keys[keys.indexOf('fillColor') + 1], 'fillGradient');
            const shape = ShapeFactory.fromJSON(data);
            assert.deepEqual(shape.fillGradient, expected);
            assert.equal(shape.fillColor, '#ff0000');
        }
    });

    it('開いた要素（開いたpolyline・直線・開いたbezierPath）も塗りがあればfillGradientが写る', () => {
        const open = [
            polyline({ closed: false }),
            bezierPath({ closed: false, segments: [{ kind: 'line' }, { kind: 'line' }] }),
            polyline({ points: [{ x: 0, y: 0 }, { x: 10, y: 10 }], closed: false }),
        ];
        for (const element of open) {
            const data = DrawElementReader.toShapeData(element);
            assert.deepEqual(data.fillGradient, makeGradient());
            assert.deepEqual(ShapeFactory.fromJSON(data).fillGradient, makeGradient());
        }
    });

    it('fillColorがnullの要素・受理しないfillGradientの要素では写らない', () => {
        const noGradient = [
            polyline({ fillColor: null }),
            ellipse({ fillColor: null }),
            polyline({ fillGradient: makeGradient({ type: 'conic' }) }),
            polyline({ fillGradient: 'x' }),
            polyline({ fillGradient: null }),
            bezierPath({ fillGradient: makeGradient({ stops: [] }) }),
            ellipse({ fillGradient: makeGradient({ origin: { x: Infinity, y: 0 } }) }),
        ];
        for (const element of noGradient) {
            const data = DrawElementReader.toShapeData(element);
            assert.equal('fillGradient' in data, false);
            assert.equal(ShapeFactory.fromJSON(data).fillGradient, null);
        }
    });

    it('弧（開いた半周）の要素も塗りがあればfillGradientが写る', () => {
        const arc = ellipse({ closed: false, startAngle: 0, endAngle: Math.PI });
        const data = DrawElementReader.toShapeData(arc);
        assert.equal(data.type, 'arc');
        assert.deepEqual(data.fillGradient, makeGradient({ type: 'radial' }));
    });

    it('compoundPathは全輪郭へ写る', () => {
        const element = {
            kind: 'compoundPath',
            outlines: [
                { kind: 'polyline', points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 80 }], closed: true },
                { kind: 'polyline', points: [{ x: 10, y: 10 }, { x: 20, y: 10 }, { x: 15, y: 20 }], closed: true },
                { kind: 'polyline', points: [{ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 20, y: 0 }], closed: false },
            ],
            strokeColor: '#000000',
            strokeWidth: 2,
            fillColor: '#ff0000',
            fillGradient: makeGradient(),
        };
        const list = DrawElementReader.toCompoundPathShapeData(element);
        assert.equal(list.length, 3);
        for (const data of list) {
            assert.deepEqual(data.fillGradient, makeGradient());
            assert.notEqual(data.fillGradient, element.fillGradient);
            assert.equal(data.fillColor, '#ff0000');
        }
    });

    it('compoundPathでfillColorがnull・受理しない値・キーなしなら輪郭に残らない', () => {
        const base = {
            kind: 'compoundPath',
            outlines: [{ kind: 'polyline', points: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 80 }], closed: true }],
            strokeColor: '#000000',
            strokeWidth: 2,
            fillColor: '#ff0000',
        };
        const variants = [
            { ...base, fillColor: null, fillGradient: makeGradient() },
            { ...base, fillGradient: makeGradient({ type: 'conic' }) },
            { ...base },
        ];
        for (const element of variants) {
            for (const data of DrawElementReader.toCompoundPathShapeData(element)) {
                assert.equal('fillGradient' in data, false);
            }
        }
    });

    it('書き出し→sourceを除いた要素からの組み立てでグラデーションの値が元と同じ', () => {
        const rect = new Rect(0, 0, 100, 100, '#000000', 2, '#ff0000', undefined, {}, makeGradient());
        const circle = new Ellipse(0, 0, 100, 100, 'circle', '#000000', 2, '#ff0000', undefined, {}, makeGradient({ type: 'radial' }));
        const path = new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 80 }], true, '#000000', 2, '#ff0000', undefined, undefined, {}, makeGradient());
        const { elements } = SpriteSerializer.serialize([rect, circle, path]);
        const expected = [makeGradient(), makeGradient({ type: 'radial' }), makeGradient()];
        elements.forEach((element, i) => {
            const { source, ...rest } = element;
            const shape = ShapeFactory.fromJSON(DrawElementReader.toShapeData(rest));
            assert.deepEqual(shape.fillGradient, expected[i]);
        });
    });
});
