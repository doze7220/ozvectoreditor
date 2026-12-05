/**
 * 責務: shapes/FillGradient.js の公開関数（受理の判定・写し・変形・平行移動）を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isFillGradient, resolveFillGradient, fillGradientEntry, fillGradientElementEntry, transformFillGradient, translateFillGradient } from '../../js/shapes/FillGradient.js';
import { applyAffineTransformToPoint } from '../../js/shapes/ShapeGeometry.js';

/**
 * 正しいグラデーションの値を作る。
 * @param {Object} [override] - 上書きするキー
 * @returns {Object} 値
 */
function make(override = {}) {
    return {
        type: 'linear',
        stops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#ff000000' }],
        origin: { x: 10, y: 20 },
        unitX: { x: 110, y: 20 },
        unitY: { x: 10, y: 120 },
        ...override,
    };
}

describe('isFillGradient', () => {
    it('線形・円形の正しい値は真', () => {
        assert.equal(isFillGradient(make()), true);
        assert.equal(isFillGradient(make({ type: 'radial' })), true);
    });

    it('種類の候補の表', () => {
        const table = [['linear', true], ['radial', true], ['solid', false], ['conic', false], ['Linear', false], ['', false], [null, false], [undefined, false]];
        for (const [type, expected] of table) {
            assert.equal(isFillGradient(make({ type })), expected, String(type));
        }
    });

    it('偽になる値', () => {
        const bad = [
            null, [], 'linear', undefined, 5,
            make({ stops: null }),
            make({ stops: [{ offset: 0, color: '#fff' }] }),
            make({ stops: [{ offset: 0, color: '#fff' }, { offset: 1, color: '#000' }, { offset: 1, color: '#000' }] }),
            make({ stops: [{ offset: 0, color: '#fff' }, { offset: 0.5, color: '#000' }] }),
            make({ stops: [{ offset: 1, color: '#fff' }, { offset: 0, color: '#000' }] }),
            make({ stops: [{ offset: 0, color: 1 }, { offset: 1, color: '#000' }] }),
            make({ stops: [{ offset: 0, color: '#fff' }, { offset: 1, color: null }] }),
            make({ origin: undefined }),
            make({ unitX: { x: NaN, y: 0 } }),
            make({ unitY: { x: 0, y: Infinity } }),
            make({ origin: { x: '1', y: 0 } }),
        ];
        for (const value of bad) {
            assert.equal(isFillGradient(value), false);
        }
    });

    it('平行な軸・余分なキーは真', () => {
        assert.equal(isFillGradient(make({ unitX: { x: 10, y: 20 }, unitY: { x: 10, y: 20 } })), true);
        assert.equal(isFillGradient(make({ extra: 1 })), true);
    });
});

describe('resolveFillGradient', () => {
    it('深い写しを作り、余分なキーを落とし、キー順をそろえる', () => {
        const source = make({ extra: 1 });
        const copy = resolveFillGradient(source);
        assert.deepEqual(Object.keys(copy), ['type', 'stops', 'origin', 'unitX', 'unitY']);
        assert.deepEqual(copy, make());
        source.stops[0].color = '#000000';
        source.origin.x = 999;
        assert.equal(copy.stops[0].color, '#ff0000');
        assert.equal(copy.origin.x, 10);
        assert.notEqual(copy.stops, source.stops);
    });

    it('受理できない値・undefined は null', () => {
        assert.equal(resolveFillGradient(undefined), null);
        assert.equal(resolveFillGradient(null), null);
        assert.equal(resolveFillGradient(make({ type: 'solid' })), null);
    });
});

describe('fillGradientEntry / fillGradientElementEntry', () => {
    it('null・受理できない値は {}', () => {
        assert.deepEqual(fillGradientEntry({ fillGradient: null }), {});
        assert.deepEqual(fillGradientEntry({}), {});
        assert.deepEqual(fillGradientEntry({ fillGradient: make({ type: 'x' }) }), {});
    });

    it('値があれば写しを持つ', () => {
        const source = { fillGradient: make() };
        const entry = fillGradientEntry(source);
        assert.deepEqual(entry, { fillGradient: make() });
        assert.notEqual(entry.fillGradient, source.fillGradient);
    });

    it('要素の fillColor が文字列のときだけ書く', () => {
        const source = { fillGradient: make() };
        assert.deepEqual(fillGradientElementEntry('#ffffff', source), { fillGradient: make() });
        assert.deepEqual(fillGradientElementEntry(null, source), {});
        assert.deepEqual(fillGradientElementEntry(undefined, source), {});
        assert.deepEqual(fillGradientElementEntry('#ffffff', { fillGradient: null }), {});
    });
});

describe('transformFillGradient', () => {
    const transforms = {
        scale: { a: 2, b: 0, c: 0, d: 3, e: 0, f: 0 },
        rotate: { a: 0, b: 1, c: -1, d: 0, e: 5, f: 6 },
        flip: { a: -1, b: 0, c: 0, d: 1, e: 100, f: 0 },
        move: { a: 1, b: 0, c: 0, d: 1, e: 7, f: -9 },
    };

    for (const [name, transform] of Object.entries(transforms)) {
        it(`${name}: 3つの点に変換を当て、type・stops は同じ`, () => {
            const gradient = make({ type: 'radial' });
            const result = transformFillGradient(gradient, transform);
            for (const key of ['origin', 'unitX', 'unitY']) {
                assert.deepEqual(result[key], applyAffineTransformToPoint(transform, gradient[key]));
            }
            assert.equal(result.type, 'radial');
            assert.deepEqual(result.stops, gradient.stops);
        });
    }

    it('null は null、引数は書き換えない', () => {
        assert.equal(transformFillGradient(null, transforms.scale), null);
        const gradient = make();
        const result = transformFillGradient(gradient, transforms.scale);
        assert.deepEqual(gradient, make());
        assert.notEqual(result, gradient);
    });
});

describe('translateFillGradient', () => {
    it('3つの点が (dx, dy) だけ動く', () => {
        const result = translateFillGradient(make(), 5, -3);
        assert.deepEqual(result.origin, { x: 15, y: 17 });
        assert.deepEqual(result.unitX, { x: 115, y: 17 });
        assert.deepEqual(result.unitY, { x: 15, y: 117 });
        assert.equal(translateFillGradient(null, 1, 1), null);
    });
});
