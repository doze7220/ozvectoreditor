/**
 * 責務：GradientToolRules（グラデーションのツールの当たり・引いている点・引き直しの線・ハンドルを描くか）の公開APIを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { OperationMode } from '../../../js/common/core/InputModes.js';
import {
    hitTestGradientHandle,
    resolveGradientHandleDragPoint,
    resolveGradientRedrawLine,
    resolveGradientHandleView,
} from '../../../js/vector/core/GradientToolRules.js';

/**
 * 線形のハンドルの位置を作る。
 * @returns {{start: {x: number, y: number}, end: {x: number, y: number}, startMovesAll: boolean}} ハンドルの位置
 */
function linearHandles() {
    return { start: { x: 0, y: 0 }, end: { x: 100, y: 0 }, startMovesAll: false };
}

/**
 * 円形のハンドルの位置を作る。
 * @returns {{start: {x: number, y: number}, end: {x: number, y: number}, startMovesAll: boolean}} ハンドルの位置
 */
function radialHandles() {
    return { start: { x: 50, y: 50 }, end: { x: 80, y: 50 }, startMovesAll: true };
}

describe('hitTestGradientHandle', () => {
    it('handlesがnull・undefinedならnull', () => {
        assert.equal(hitTestGradientHandle(null, { x: 0, y: 0 }, 5), null);
        assert.equal(hitTestGradientHandle(undefined, { x: 0, y: 0 }, 5), null);
    });

    it('始点だけ・終点だけ・外れ', () => {
        const h = linearHandles();
        assert.equal(hitTestGradientHandle(h, { x: 2, y: 2 }, 5), 'start');
        assert.equal(hitTestGradientHandle(h, { x: 98, y: 1 }, 5), 'end');
        assert.equal(hitTestGradientHandle(h, { x: 50, y: 0 }, 5), null);
    });

    it('両方当たるときは近い方', () => {
        const h = { start: { x: 0, y: 0 }, end: { x: 4, y: 0 }, startMovesAll: false };
        assert.equal(hitTestGradientHandle(h, { x: 1, y: 0 }, 5), 'start');
        assert.equal(hitTestGradientHandle(h, { x: 3, y: 0 }, 5), 'end');
    });

    it('同じ距離なら終点', () => {
        const h = { start: { x: 0, y: 0 }, end: { x: 0, y: 0 }, startMovesAll: false };
        assert.equal(hitTestGradientHandle(h, { x: 1, y: 0 }, 5), 'end');
        const h2 = { start: { x: 0, y: 0 }, end: { x: 4, y: 0 }, startMovesAll: false };
        assert.equal(hitTestGradientHandle(h2, { x: 2, y: 0 }, 5), 'end');
    });

    it('ちょうどtoleranceは当たり', () => {
        assert.equal(hitTestGradientHandle(linearHandles(), { x: 3, y: 4 }, 5), 'start');
    });

    it('toleranceが負・NaN・非数ならnull', () => {
        const h = linearHandles();
        assert.equal(hitTestGradientHandle(h, { x: 0, y: 0 }, -1), null);
        assert.equal(hitTestGradientHandle(h, { x: 0, y: 0 }, NaN), null);
        assert.equal(hitTestGradientHandle(h, { x: 0, y: 0 }, Infinity), null);
        assert.equal(hitTestGradientHandle(h, { x: 0, y: 0 }, '5'), null);
    });
});

describe('resolveGradientHandleDragPoint', () => {
    it('つかんだずれを保つ', () => {
        const p = resolveGradientHandleDragPoint({
            handles: linearHandles(), handle: 'end', pressPoint: { x: 102, y: 3 }, pointer: { x: 112, y: 13 },
            constrain: false, step: null,
        });
        assert.deepEqual(p, { x: 110, y: 10 });
    });

    it('step=10で丸める・nullで丸めない', () => {
        const base = { handles: linearHandles(), handle: 'end', pressPoint: { x: 100, y: 0 }, pointer: { x: 113, y: 4 }, constrain: false };
        assert.deepEqual(resolveGradientHandleDragPoint({ ...base, step: 10 }), { x: 110, y: 0 });
        assert.deepEqual(resolveGradientHandleDragPoint({ ...base, step: null }), { x: 113, y: 4 });
    });

    it('線形の終点をShiftで斜めへ引くと45度（基準点は始点）', () => {
        const p = resolveGradientHandleDragPoint({
            handles: linearHandles(), handle: 'end', pressPoint: { x: 100, y: 0 }, pointer: { x: 150, y: 120 },
            constrain: true, step: null,
        });
        assert.equal(Math.abs(p.x), Math.abs(p.y));
        assert.ok(p.x > 0 && p.y > 0);
    });

    it('線形の始点のShiftの基準点は終点', () => {
        const p = resolveGradientHandleDragPoint({
            handles: linearHandles(), handle: 'start', pressPoint: { x: 0, y: 0 }, pointer: { x: 20, y: 70 },
            constrain: true, step: null,
        });
        // 終点(100,0)からの移動が45度: |x-100| === |y|
        assert.equal(Math.abs(p.x - 100), Math.abs(p.y));
    });

    it('円形の始点のShiftは押下時の始点からの移動を限定する', () => {
        const h = radialHandles();
        const horizontal = resolveGradientHandleDragPoint({
            handles: h, handle: 'start', pressPoint: { x: 50, y: 50 }, pointer: { x: 90, y: 55 }, constrain: true, step: null,
        });
        assert.deepEqual(horizontal, { x: 90, y: 50 });
        const vertical = resolveGradientHandleDragPoint({
            handles: h, handle: 'start', pressPoint: { x: 50, y: 50 }, pointer: { x: 55, y: 90 }, constrain: true, step: null,
        });
        assert.deepEqual(vertical, { x: 50, y: 90 });
        const diagonal = resolveGradientHandleDragPoint({
            handles: h, handle: 'start', pressPoint: { x: 50, y: 50 }, pointer: { x: 90, y: 86 }, constrain: true, step: null,
        });
        assert.equal(Math.abs(diagonal.x - 50), Math.abs(diagonal.y - 50));
    });

    it('Shiftと丸めの同時でも45度が崩れず基準点が刻みの倍数なら結果も倍数', () => {
        const p = resolveGradientHandleDragPoint({
            handles: linearHandles(), handle: 'end', pressPoint: { x: 100, y: 0 }, pointer: { x: 137, y: 120 },
            constrain: true, step: 10,
        });
        assert.equal(Math.abs(p.x), Math.abs(p.y));
        assert.equal(p.x % 10, 0);
        assert.equal(p.y % 10, 0);
    });

    it('引数を書き換えない', () => {
        const handles = linearHandles();
        const pressPoint = { x: 100, y: 0 };
        const pointer = { x: 130, y: 20 };
        resolveGradientHandleDragPoint({ handles, handle: 'end', pressPoint, pointer, constrain: true, step: 10 });
        assert.deepEqual(handles, linearHandles());
        assert.deepEqual(pressPoint, { x: 100, y: 0 });
        assert.deepEqual(pointer, { x: 130, y: 20 });
    });
});

describe('resolveGradientRedrawLine', () => {
    it('startは丸めた押した所、endは丸める', () => {
        const line = resolveGradientRedrawLine({ pressPoint: { x: 12, y: 18 }, pointer: { x: 47, y: 33 }, constrain: false, step: 10 });
        assert.deepEqual(line, { start: { x: 10, y: 20 }, end: { x: 50, y: 30 } });
    });

    it('step=nullで丸めない', () => {
        const line = resolveGradientRedrawLine({ pressPoint: { x: 12, y: 18 }, pointer: { x: 47, y: 33 }, constrain: false, step: null });
        assert.deepEqual(line, { start: { x: 12, y: 18 }, end: { x: 47, y: 33 } });
    });

    it('Shiftで45度に限定する', () => {
        const line = resolveGradientRedrawLine({ pressPoint: { x: 0, y: 0 }, pointer: { x: 60, y: 50 }, constrain: true, step: null });
        assert.equal(Math.abs(line.end.x - line.start.x), Math.abs(line.end.y - line.start.y));
        const h = resolveGradientRedrawLine({ pressPoint: { x: 0, y: 0 }, pointer: { x: 60, y: 5 }, constrain: true, step: null });
        assert.deepEqual(h.end, { x: 60, y: 0 });
    });

    it('Shiftと丸めの同時で結果が刻みの倍数', () => {
        const line = resolveGradientRedrawLine({ pressPoint: { x: 3, y: 4 }, pointer: { x: 57, y: 48 }, constrain: true, step: 10 });
        assert.deepEqual(line.start, { x: 0, y: 0 });
        assert.equal(Math.abs(line.end.x), Math.abs(line.end.y));
        assert.equal(line.end.x % 10, 0);
    });
});

describe('resolveGradientHandleView', () => {
    it('グラデーションのモードでは照会の結果を返す', () => {
        const view = { line: true };
        assert.equal(resolveGradientHandleView(OperationMode.GRADIENT, () => view), view);
    });

    it('ほかの全モードではnullで照会を呼ばない', () => {
        for (const mode of Object.values(OperationMode)) {
            if (mode === OperationMode.GRADIENT) {
                continue;
            }
            let called = 0;
            const result = resolveGradientHandleView(mode, () => {
                called += 1;
                return { line: true };
            });
            assert.equal(result, null, mode);
            assert.equal(called, 0, mode);
        }
    });
});
