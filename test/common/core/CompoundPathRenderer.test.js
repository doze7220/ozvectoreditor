/**
 * 責務: CompoundPathRenderer.drawCompoundPath の命令の順・スタイルの出所・線の位置（内側・外側・中央）の描き分け・何も描かない条件を、命令を記録する偽のctxと実物の図形で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { drawCompoundPath } from '../../../js/common/core/CompoundPathRenderer.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Path } from '../../../js/common/shapes/Path.js';

/**
 * 命令と代入を記録する偽のctxを作る。
 * @returns {{ctx: Object, calls: Array<Array<*>>}} ctxと記録
 */
function makeCtx() {
    const calls = [];
    const ctx = {};
    for (const name of ['beginPath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'ellipse', 'closePath', 'fill', 'stroke', 'save', 'restore', 'clip', 'rect']) {
        ctx[name] = (...args) => { calls.push([name, ...args]); };
    }
    for (const prop of ['fillStyle', 'strokeStyle', 'lineWidth']) {
        Object.defineProperty(ctx, prop, { set(v) { calls.push([prop, v]); }, get() { return undefined; } });
    }
    return { ctx, calls };
}

/**
 * 一番下の図形のスタイルを写した複合パスを作る。
 * @param {Object[]} shapes - 中の図形
 * @returns {Object} 複合パス
 */
function makeCompound(shapes) {
    const base = shapes[0];
    return {
        groupId: 'g1',
        shapes,
        style: { strokeColor: base.strokeColor, strokeWidth: base.strokeWidth, strokePosition: base.strokePosition, fillColor: base.fillColor },
        baseEditable: true
    };
}

describe('drawCompoundPath', () => {
    it('大きな円＋小さな円: beginPath1回→各輪郭→fillStyle→fill(evenodd)→strokeStyle→lineWidth→stroke', () => {
        const big = new Ellipse(0, 0, 100, 100, 'circle', '#112233', 4, '#aabbcc');
        const small = new Ellipse(25, 25, 75, 75, 'circle', '#ff0000', 9, '#00ff00');
        const { ctx, calls } = makeCtx();
        drawCompoundPath(ctx, makeCompound([big, small]));
        const names = calls.map((c) => c[0]);
        assert.deepEqual(names, [
            'beginPath',
            'moveTo', 'ellipse', 'closePath',
            'moveTo', 'ellipse', 'closePath',
            'fillStyle', 'fill', 'strokeStyle', 'lineWidth', 'stroke'
        ]);
        assert.equal(calls.filter((c) => c[0] === 'beginPath').length, 1);
        assert.deepEqual(calls[names.indexOf('fillStyle')], ['fillStyle', '#aabbcc']);
        assert.deepEqual(calls[names.indexOf('fill')], ['fill', 'evenodd']);
        assert.deepEqual(calls[names.indexOf('strokeStyle')], ['strokeStyle', '#112233']);
        assert.deepEqual(calls[names.indexOf('lineWidth')], ['lineWidth', 4]);
    });

    it('塗りなし(fillColor: null)は fill を呼ばない', () => {
        const a = new Ellipse(0, 0, 100, 100, 'circle', '#112233', 4, null);
        const b = new Ellipse(25, 25, 75, 75, 'circle', '#112233', 4, '#00ff00');
        const { ctx, calls } = makeCtx();
        drawCompoundPath(ctx, makeCompound([a, b]));
        const names = calls.map((c) => c[0]);
        assert.ok(!names.includes('fill'));
        assert.ok(!names.includes('fillStyle'));
        assert.deepEqual(names.slice(-3), ['strokeStyle', 'lineWidth', 'stroke']);
    });

    it('線なしは線の3つを呼ばない', () => {
        const a = new Ellipse(0, 0, 100, 100, 'circle', null, 4, '#aabbcc');
        const { ctx, calls } = makeCtx();
        drawCompoundPath(ctx, makeCompound([a]));
        const names = calls.map((c) => c[0]);
        assert.ok(names.includes('fill'));
        assert.ok(!names.includes('strokeStyle'));
        assert.ok(!names.includes('lineWidth'));
        assert.ok(!names.includes('stroke'));
    });

    it('塗りも線もない・shapesが空は何も呼ばない', () => {
        const a = new Ellipse(0, 0, 100, 100, 'circle', null, 4, null);
        const none = makeCtx();
        drawCompoundPath(none.ctx, makeCompound([a]));
        assert.deepEqual(none.calls, []);
        const empty = makeCtx();
        drawCompoundPath(empty.ctx, { groupId: 'g', shapes: [], style: { strokeColor: '#000000', strokeWidth: 2, fillColor: '#ffffff' }, baseEditable: true });
        assert.deepEqual(empty.calls, []);
    });

    it('一番下が塗れない形（直線・開いたパス）でも fillColor が文字列なら fill(evenodd)', () => {
        const line = new Line(0, 0, 10, 10, '#000000', 2, '#123456');
        const { ctx, calls } = makeCtx();
        drawCompoundPath(ctx, makeCompound([line]));
        assert.deepEqual(calls.find((c) => c[0] === 'fill'), ['fill', 'evenodd']);
        assert.deepEqual(calls.find((c) => c[0] === 'fillStyle'), ['fillStyle', '#123456']);

        const open = new Path([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], false, '#000000', 2, '#654321');
        const second = makeCtx();
        drawCompoundPath(second.ctx, makeCompound([open]));
        assert.deepEqual(second.calls.find((c) => c[0] === 'fill'), ['fill', 'evenodd']);
    });

    it('図形1つでも同じ形・図形のdrawを呼ばず図形を書き換えない', () => {
        const a = new Ellipse(0, 0, 100, 100, 'circle', '#112233', 4, '#aabbcc');
        const before = JSON.stringify(a.toDrawElement());
        let drawn = 0;
        a.draw = () => { drawn++; };
        const { ctx, calls } = makeCtx();
        drawCompoundPath(ctx, makeCompound([a]));
        assert.equal(drawn, 0);
        assert.deepEqual(calls.map((c) => c[0]), ['beginPath', 'moveTo', 'ellipse', 'closePath', 'fillStyle', 'fill', 'strokeStyle', 'lineWidth', 'stroke']);
        delete a.draw;
        assert.equal(JSON.stringify(a.toDrawElement()), before);
    });
});

describe('drawCompoundPath: 線の位置', () => {
    const makeShapes = (position) => [
        new Ellipse(0, 0, 100, 100, 'circle', '#112233', 4, '#aabbcc', position),
        new Ellipse(25, 25, 75, 75, 'circle', '#ff0000', 9, '#00ff00')
    ];

    it('内側: 塗りの後にsave→clip(evenodd)→strokeStyle→lineWidth(太さ×2)→stroke→restore', () => {
        const { ctx, calls } = makeCtx();
        drawCompoundPath(ctx, makeCompound(makeShapes('inside')));
        const names = calls.map((c) => c[0]);
        assert.deepEqual(names.slice(names.indexOf('fill') + 1), ['save', 'clip', 'strokeStyle', 'lineWidth', 'stroke', 'restore']);
        assert.deepEqual(calls[names.indexOf('clip')], ['clip', 'evenodd']);
        assert.deepEqual(calls[names.indexOf('lineWidth')], ['lineWidth', 8]);
        assert.equal(calls.filter((c) => c[0] === 'beginPath').length, 1);
    });

    it('外側: save→rect(-1e6, -1e6, 2e6, 2e6)→clip(evenodd)→beginPath→各輪郭をもう一度→strokeStyle→lineWidth(太さ×2)→stroke→restore', () => {
        const { ctx, calls } = makeCtx();
        drawCompoundPath(ctx, makeCompound(makeShapes('outside')));
        const names = calls.map((c) => c[0]);
        assert.deepEqual(names.slice(names.indexOf('fill') + 1), [
            'save', 'rect', 'clip', 'beginPath',
            'moveTo', 'ellipse', 'closePath', 'moveTo', 'ellipse', 'closePath',
            'strokeStyle', 'lineWidth', 'stroke', 'restore'
        ]);
        assert.deepEqual(calls[names.indexOf('rect')], ['rect', -1e6, -1e6, 2e6, 2e6]);
        assert.deepEqual(calls[names.indexOf('clip')], ['clip', 'evenodd']);
        assert.deepEqual(calls[names.indexOf('lineWidth')], ['lineWidth', 8]);
    });

    it('strokePositionがnull・\'center\'・未指定は中央の命令（save・clip・rectを呼ばない）', () => {
        for (const position of [null, 'center', undefined]) {
            const { ctx, calls } = makeCtx();
            const compound = makeCompound(makeShapes('center'));
            compound.style.strokePosition = position;
            drawCompoundPath(ctx, compound);
            const names = calls.map((c) => c[0]);
            assert.deepEqual(names.slice(names.indexOf('fill') + 1), ['strokeStyle', 'lineWidth', 'stroke']);
            assert.deepEqual(calls[names.indexOf('lineWidth')], ['lineWidth', 4]);
        }
    });

    it('塗りなしの内側でも線だけ描く', () => {
        const { ctx, calls } = makeCtx();
        const compound = makeCompound(makeShapes('inside'));
        compound.style.fillColor = null;
        drawCompoundPath(ctx, compound);
        assert.deepEqual(calls.map((c) => c[0]).slice(-6), ['save', 'clip', 'strokeStyle', 'lineWidth', 'stroke', 'restore']);
    });
});

/**
 * 端・角の設定も記録する偽のctxを作る（`lineCap`・`lineJoin`を含む）。
 * @returns {{ctx: Object, calls: Array<Array<*>>}} ctxと記録
 */
function makeCapCtx() {
    const { ctx, calls } = makeCtx();
    for (const prop of ['lineCap', 'lineJoin']) {
        Object.defineProperty(ctx, prop, { set(v) { calls.push([prop, v]); }, get() { return undefined; } });
    }
    return { ctx, calls };
}

describe('drawCompoundPath: 線の端・角', () => {
    const makeCapShapes = (position) => [
        new Ellipse(0, 0, 100, 100, 'circle', '#112233', 4, '#aabbcc', position, { strokeCap: 'round', strokeJoin: 'bevel' }),
        new Ellipse(25, 25, 75, 75, 'circle', '#ff0000', 9, '#00ff00', undefined, { strokeCap: 'square', strokeJoin: 'round' })
    ];
    const makeCapCompound = (position) => {
        const shapes = makeCapShapes(position);
        const compound = makeCompound(shapes);
        compound.style.strokeCap = shapes[0].strokeCap;
        compound.style.strokeJoin = shapes[0].strokeJoin;
        return compound;
    };
    /** 塗りより後の、線に関わる命令だけを名前と値で返す。 */
    const afterFill = (calls) => {
        const index = calls.findIndex((c) => c[0] === 'fill');
        return calls.slice(index + 1).filter((c) => ['save', 'restore', 'clip', 'lineCap', 'lineJoin', 'strokeStyle', 'lineWidth', 'stroke'].includes(c[0]));
    };

    it('中央: lineCap→lineJoin→strokeStyle→lineWidth→stroke→既定値へ戻す（一番下の図形の値）', () => {
        const { ctx, calls } = makeCapCtx();
        drawCompoundPath(ctx, makeCapCompound('center'));
        assert.deepEqual(afterFill(calls), [
            ['lineCap', 'round'], ['lineJoin', 'bevel'], ['strokeStyle', '#112233'], ['lineWidth', 4], ['stroke'],
            ['lineCap', 'butt'], ['lineJoin', 'miter']
        ]);
    });

    it('内側: save→clip→lineCap→lineJoin→strokeStyle→…→restore（戻しなし）', () => {
        const { ctx, calls } = makeCapCtx();
        drawCompoundPath(ctx, makeCapCompound('inside'));
        assert.deepEqual(afterFill(calls), [
            ['save'], ['clip', 'evenodd'], ['lineCap', 'round'], ['lineJoin', 'bevel'],
            ['strokeStyle', '#112233'], ['lineWidth', 8], ['stroke'], ['restore']
        ]);
    });

    it('外側: 輪郭をもう一度組み立てた後・strokeStyleの前に設定する', () => {
        const { ctx, calls } = makeCapCtx();
        drawCompoundPath(ctx, makeCapCompound('outside'));
        const after = calls.slice(calls.findIndex((c) => c[0] === 'fill') + 1);
        const names = after.map((c) => c[0]);
        assert.deepEqual(names, [
            'save', 'rect', 'clip', 'beginPath',
            'moveTo', 'ellipse', 'closePath', 'moveTo', 'ellipse', 'closePath',
            'lineCap', 'lineJoin', 'strokeStyle', 'lineWidth', 'stroke', 'restore'
        ]);
        assert.deepEqual(after[names.indexOf('lineCap')], ['lineCap', 'round']);
        assert.deepEqual(after[names.indexOf('lineJoin')], ['lineJoin', 'bevel']);
    });
});

/**
 * 命令と代入を記録し、グラデーションの作成・`addColorStop`・`transform`も記録する偽のctxを作る。グラデーションの代入は'gradient'で表す。
 * @param {string[]} [throwColors] - `addColorStop`が例外を投げる色
 * @returns {{ctx: Object, calls: Array<Array<*>>}} ctxと記録
 */
function makeGradientCtx(throwColors = []) {
    const calls = [];
    const ctx = {};
    for (const name of ['beginPath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'ellipse', 'closePath', 'fill', 'stroke', 'save', 'restore', 'clip', 'rect', 'transform']) {
        ctx[name] = (...args) => { calls.push([name, ...args]); };
    }
    for (const prop of ['strokeStyle', 'lineWidth']) {
        Object.defineProperty(ctx, prop, { set(v) { calls.push([prop, v]); }, get() { return undefined; } });
    }
    const makeGradient = (name) => (...args) => {
        calls.push([name, ...args]);
        return {
            isGradient: true,
            addColorStop(offset, color) {
                calls.push(['addColorStop', offset, color]);
                if (throwColors.includes(color)) {
                    throw new Error('unreadable color');
                }
            }
        };
    };
    ctx.createLinearGradient = makeGradient('createLinearGradient');
    ctx.createRadialGradient = makeGradient('createRadialGradient');
    Object.defineProperty(ctx, 'fillStyle', {
        set(v) { calls.push(['fillStyle', v !== null && typeof v === 'object' && v.isGradient ? 'gradient' : v]); },
        get() { return undefined; }
    });
    return { ctx, calls };
}

/**
 * 複合パスのグラデーションの値を作る。
 * @param {'linear'|'radial'} type - 種類
 * @param {Object} [overrides] - 差し替える点
 * @returns {Object} グラデーション
 */
function makeGradient(type, overrides = {}) {
    return {
        type,
        stops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#0000ff' }],
        origin: { x: 10, y: 20 },
        unitX: { x: 110, y: 20 },
        unitY: { x: 10, y: 70 },
        ...overrides
    };
}

/**
 * グラデーションを持つ複合パスを作る（線なし・図形1つ）。
 * @param {Object} fillGradient - 塗りのグラデーション
 * @returns {Object} 複合パス
 */
function makeGradientCompound(fillGradient) {
    const shape = new Ellipse(0, 0, 100, 100, 'circle', null, 4, '#aabbcc');
    return { groupId: 'g1', shapes: [shape], style: { strokeColor: null, strokeWidth: 4, fillColor: '#aabbcc', fillGradient }, baseEditable: true };
}

describe('drawCompoundPath: 塗りのグラデーション', () => {
    it('線形: save→transform→createLinearGradient→addColorStop×2→fillStyle→fill(evenodd)→restore', () => {
        const { ctx, calls } = makeGradientCtx();
        drawCompoundPath(ctx, makeGradientCompound(makeGradient('linear')));
        const i = calls.findIndex((c) => c[0] === 'save');
        assert.deepEqual(calls.slice(i), [
            ['save'],
            ['transform', 100, 0, 0, 50, 10, 20],
            ['createLinearGradient', 0, 0, 1, 0],
            ['addColorStop', 0, '#ff0000'],
            ['addColorStop', 1, '#0000ff'],
            ['fillStyle', 'gradient'],
            ['fill', 'evenodd'],
            ['restore']
        ]);
    });

    it('円形: createRadialGradient(0, 0, 0, 0, 0, 1)', () => {
        const { ctx, calls } = makeGradientCtx();
        drawCompoundPath(ctx, makeGradientCompound(makeGradient('radial')));
        assert.deepEqual(calls.find((c) => c[0] === 'createRadialGradient'), ['createRadialGradient', 0, 0, 0, 0, 0, 1]);
        assert.ok(!calls.some((c) => c[0] === 'createLinearGradient'));
        const names = calls.map((c) => c[0]);
        assert.deepEqual(names.slice(-3), ['fillStyle', 'fill', 'restore']);
    });

    it('fillGradient が null・undefined なら従来の fillStyle→fill(evenodd) だけ', () => {
        for (const value of [null, undefined]) {
            const { ctx, calls } = makeGradientCtx();
            drawCompoundPath(ctx, makeGradientCompound(value));
            const names = calls.map((c) => c[0]);
            assert.deepEqual(names.slice(-2), ['fillStyle', 'fill']);
            assert.ok(!names.includes('save') && !names.includes('transform'));
            assert.deepEqual(calls.at(-2), ['fillStyle', '#aabbcc']);
        }
    });

    it('潰れたグラデーションは save・transform なしで始まりの色→fill(evenodd)', () => {
        const flats = [{ unitY: { x: 10, y: 20 } }, { unitX: { x: 10, y: 20 }, unitY: { x: 10, y: 20 } }, { unitX: { x: Infinity, y: 20 } }];
        for (const overrides of flats) {
            const { ctx, calls } = makeGradientCtx();
            drawCompoundPath(ctx, makeGradientCompound(makeGradient('linear', overrides)));
            assert.deepEqual(calls.slice(-2), [['fillStyle', '#ff0000'], ['fill', 'evenodd']]);
            assert.ok(!calls.some((c) => ['save', 'transform', 'restore', 'createLinearGradient'].includes(c[0])));
        }
    });

    it('addColorStop が例外を投げる色は飛ばして、残りの addColorStop→fillStyle→fill(evenodd)→restore まで続く', () => {
        for (const [color, other] of [['#ff0000', ['addColorStop', 1, '#0000ff']], ['#0000ff', ['addColorStop', 0, '#ff0000']]]) {
            const { ctx, calls } = makeGradientCtx([color]);
            drawCompoundPath(ctx, makeGradientCompound(makeGradient('linear')));
            const stops = calls.filter((c) => c[0] === 'addColorStop');
            assert.equal(stops.length, 2);
            assert.ok(stops.some((c) => c[0] === other[0] && c[1] === other[1] && c[2] === other[2]));
            assert.deepEqual(calls.slice(-3), [['fillStyle', 'gradient'], ['fill', 'evenodd'], ['restore']]);
        }
    });
});
