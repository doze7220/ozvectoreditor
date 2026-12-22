/**
 * 責務: shapes/FillGradient.js の公開関数（受理の判定・写し・変形・平行移動・今のパスの塗り）を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isFillGradient, resolveFillGradient, fillGradientEntry, fillGradientElementEntry, transformFillGradient, translateFillGradient, fillCurrentPath } from '../../../js/common/shapes/FillGradient.js';
import { applyAffineTransformToPoint } from '../../../js/common/shapes/ShapeGeometry.js';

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

/**
 * 命令を記録する偽の ctx を作る。
 * @param {string[]} [badColors] - addColorStop が例外を投げる色
 * @returns {{ctx: Object, log: Array, gradients: Array}} ctx・記録・作ったグラデーション
 */
function makeRecorder(badColors = []) {
    const log = [];
    const gradients = [];
    const ctx = {
        save() { log.push(['save']); },
        restore() { log.push(['restore']); },
        transform(...args) { log.push(['transform', ...args]); },
        fill(...args) { log.push(['fill', ...args]); },
        createLinearGradient(...args) {
            const g = makeGradient('linear', args);
            gradients.push(g);
            log.push(['createLinearGradient', ...args]);
            return g;
        },
        createRadialGradient(...args) {
            const g = makeGradient('radial', args);
            gradients.push(g);
            log.push(['createRadialGradient', ...args]);
            return g;
        },
        set fillStyle(value) { log.push(['set:fillStyle', value]); },
    };
    /**
     * 偽のグラデーションを作る。
     * @param {string} kind - 種類
     * @param {Array} args - 作成時の引数
     * @returns {Object} 偽のグラデーション
     */
    function makeGradient(kind, args) {
        return {
            kind,
            args,
            addColorStop(offset, color) {
                if (badColors.includes(color)) throw new Error('bad color');
                log.push(['addColorStop', offset, color]);
            },
        };
    }
    return { ctx, log, gradients };
}

describe('fillCurrentPath', () => {
    it('単色は fillStyle → fill だけ', () => {
        for (const gradient of [null, undefined]) {
            const { ctx, log } = makeRecorder();
            fillCurrentPath(ctx, '#123456', gradient);
            assert.deepEqual(log, [['set:fillStyle', '#123456'], ['fill']]);
        }
    });

    it('線形は save → transform → createLinearGradient → addColorStop×2 → fillStyle → fill → restore', () => {
        const { ctx, log, gradients } = makeRecorder();
        fillCurrentPath(ctx, '#000000', make());
        assert.deepEqual(log, [
            ['save'],
            ['transform', 100, 0, 0, 100, 10, 20],
            ['createLinearGradient', 0, 0, 1, 0],
            ['addColorStop', 0, '#ff0000'],
            ['addColorStop', 1, '#ff000000'],
            ['set:fillStyle', gradients[0]],
            ['fill'],
            ['restore'],
        ]);
    });

    it('円形は createRadialGradient(0, 0, 0, 0, 0, 1)', () => {
        const { ctx, log, gradients } = makeRecorder();
        fillCurrentPath(ctx, '#000000', make({ type: 'radial' }));
        assert.deepEqual(log, [
            ['save'],
            ['transform', 100, 0, 0, 100, 10, 20],
            ['createRadialGradient', 0, 0, 0, 0, 0, 1],
            ['addColorStop', 0, '#ff0000'],
            ['addColorStop', 1, '#ff000000'],
            ['set:fillStyle', gradients[0]],
            ['fill'],
            ['restore'],
        ]);
    });

    it('潰れた値（軸が平行・長さ0）は始まりの色の単色', () => {
        const flats = [
            make({ unitX: { x: 110, y: 20 }, unitY: { x: 210, y: 20 } }),
            make({ unitX: { x: 10, y: 20 }, unitY: { x: 10, y: 20 } }),
            make({ unitX: { x: Infinity, y: 20 } }),
        ];
        for (const flat of flats) {
            const { ctx, log } = makeRecorder();
            fillCurrentPath(ctx, '#000000', flat);
            assert.deepEqual(log, [['set:fillStyle', '#ff0000'], ['fill']]);
        }
    });

    it('addColorStop が例外を投げる色は飛ばして続ける', () => {
        const first = makeRecorder(['#ff0000']);
        fillCurrentPath(first.ctx, '#000000', make());
        assert.deepEqual(first.log.filter((entry) => entry[0] === 'addColorStop'), [['addColorStop', 1, '#ff000000']]);
        assert.deepEqual(first.log.at(-2), ['fill']);
        assert.deepEqual(first.log.at(-1), ['restore']);

        const second = makeRecorder(['#ff000000']);
        fillCurrentPath(second.ctx, '#000000', make());
        assert.deepEqual(second.log.filter((entry) => entry[0] === 'addColorStop'), [['addColorStop', 0, '#ff0000']]);
        assert.deepEqual(second.log.at(-2), ['fill']);
        assert.deepEqual(second.log.at(-1), ['restore']);
    });
});
