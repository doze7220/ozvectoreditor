/**
 * 責務：UnderlayDragRules（下絵を引くときの角の位置・押下の当たり・引いたときの変化）の公開APIを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    collectUnderlayCorners,
    hitTestUnderlay,
    resolveUnderlayDragChange
} from '../../../js/common/core/UnderlayDragRules.js';

const RECT = Object.freeze({ x: 10, y: 20, width: 100, height: 50 });

/**
 * 当たりの検証用の描く内容を作る。
 * @param {Object} [overrides] 上書きする欄
 * @returns {Object} 描く内容（`frame`が真で`handles`付き）
 */
function makeView(overrides = {}) {
    return { ...RECT, frame: true, handles: collectUnderlayCorners(RECT), ...overrides };
}

describe('collectUnderlayCorners', () => {
    it('四隅をnw・ne・se・swの順に返す', () => {
        assert.deepEqual(collectUnderlayCorners({ x: 10, y: 20, width: 100, height: 50 }), [
            { name: 'nw', x: 10, y: 20 },
            { name: 'ne', x: 110, y: 20 },
            { name: 'se', x: 110, y: 70 },
            { name: 'sw', x: 10, y: 70 }
        ]);
    });
});

describe('hitTestUnderlay：当たらない条件', () => {
    it('viewがnull・undefined・frameが偽・幅0なら null', () => {
        assert.equal(hitTestUnderlay(null, { x: 50, y: 40 }, 1), null);
        assert.equal(hitTestUnderlay(undefined, { x: 50, y: 40 }, 1), null);
        assert.equal(hitTestUnderlay(makeView({ frame: false }), { x: 50, y: 40 }, 1), null);
        assert.equal(hitTestUnderlay(makeView({ width: 0 }), { x: 10, y: 40 }, 1), null);
    });

    it('viewScaleが0・NaN・負なら null', () => {
        assert.equal(hitTestUnderlay(makeView(), { x: 50, y: 40 }, 0), null);
        assert.equal(hitTestUnderlay(makeView(), { x: 50, y: 40 }, NaN), null);
        assert.equal(hitTestUnderlay(makeView(), { x: 50, y: 40 }, -1), null);
    });

    it('座標・大きさが有限でなければ null', () => {
        assert.equal(hitTestUnderlay(makeView({ x: NaN }), { x: 50, y: 40 }, 1), null);
        assert.equal(hitTestUnderlay(makeView({ height: Infinity }), { x: 50, y: 40 }, 1), null);
    });
});

describe('hitTestUnderlay：角・本体・外', () => {
    it('角の中心ちょうどは corner と名前を返す', () => {
        assert.deepEqual(hitTestUnderlay(makeView(), { x: 10, y: 20 }, 1), { kind: 'corner', handle: 'nw' });
        assert.deepEqual(hitTestUnderlay(makeView(), { x: 110, y: 20 }, 1), { kind: 'corner', handle: 'ne' });
        assert.deepEqual(hitTestUnderlay(makeView(), { x: 110, y: 70 }, 1), { kind: 'corner', handle: 'se' });
        assert.deepEqual(hitTestUnderlay(makeView(), { x: 10, y: 70 }, 1), { kind: 'corner', handle: 'sw' });
    });

    it('四角の外側でも6/viewScale以内なら角に当たる', () => {
        assert.deepEqual(hitTestUnderlay(makeView(), { x: 4, y: 14 }, 1), { kind: 'corner', handle: 'nw' });
        assert.equal(hitTestUnderlay(makeView(), { x: 3.9, y: 14 }, 1), null);
    });

    it('角の内側の点は本体より角が優先される', () => {
        assert.deepEqual(hitTestUnderlay(makeView(), { x: 13, y: 23 }, 1), { kind: 'corner', handle: 'nw' });
    });

    it('viewScaleが2なら許容は3になる', () => {
        assert.deepEqual(hitTestUnderlay(makeView(), { x: 7, y: 17 }, 2), { kind: 'corner', handle: 'nw' });
        assert.equal(hitTestUnderlay(makeView(), { x: 6.9, y: 17 }, 2), null);
        assert.deepEqual(hitTestUnderlay(makeView(), { x: 15, y: 25 }, 2), { kind: 'body', handle: null });
    });

    it('内側と境界の上は body', () => {
        assert.deepEqual(hitTestUnderlay(makeView(), { x: 60, y: 45 }, 1), { kind: 'body', handle: null });
        assert.deepEqual(hitTestUnderlay(makeView(), { x: 60, y: 20 }, 1), { kind: 'body', handle: null });
        assert.deepEqual(hitTestUnderlay(makeView(), { x: 110, y: 45 }, 1), { kind: 'body', handle: null });
    });

    it('外は null', () => {
        assert.equal(hitTestUnderlay(makeView(), { x: 200, y: 200 }, 1), null);
        assert.equal(hitTestUnderlay(makeView(), { x: 60, y: 10 }, 1), null);
    });

    it('handlesが無いviewは角に当たらず本体だけ当たる', () => {
        const view = { ...RECT, frame: true };
        assert.deepEqual(hitTestUnderlay(view, { x: 10, y: 20 }, 1), { kind: 'body', handle: null });
        assert.equal(hitTestUnderlay(view, { x: 4, y: 14 }, 1), null);
    });

    it('引数を書き換えない', () => {
        const view = Object.freeze({ ...RECT, frame: true, handles: Object.freeze(collectUnderlayCorners(RECT)) });
        const point = Object.freeze({ x: 10, y: 20 });
        assert.deepEqual(hitTestUnderlay(view, point, 1), { kind: 'corner', handle: 'nw' });
    });
});

describe('resolveUnderlayDragChange：本体の移動', () => {
    const body = { kind: 'body', handle: null };
    const rect = { x: 0, y: 0, width: 100, height: 50 };

    it('constrainが偽なら押した所からカーソルまでの移動量そのまま', () => {
        const change = resolveUnderlayDragChange({
            target: body, rect, pressPoint: { x: 10, y: 10 }, pointer: { x: 25, y: 14 }, constrain: false, fromCenter: false
        });
        assert.deepEqual(change, { kind: 'move', dx: 15, dy: 4 });
    });

    it('constrainが真なら横・縦へ限定する', () => {
        const press = { x: 0, y: 0 };
        assert.deepEqual(
            resolveUnderlayDragChange({ target: body, rect, pressPoint: press, pointer: { x: 10, y: 2 }, constrain: true, fromCenter: false }),
            { kind: 'move', dx: 10, dy: 0 }
        );
        assert.deepEqual(
            resolveUnderlayDragChange({ target: body, rect, pressPoint: press, pointer: { x: 2, y: 10 }, constrain: true, fromCenter: false }),
            { kind: 'move', dx: 0, dy: 10 }
        );
    });
});

describe('resolveUnderlayDragChange：角の拡大縮小', () => {
    const rect = Object.freeze({ x: 0, y: 0, width: 100, height: 50 });
    const press = { x: 100, y: 50 };

    /**
     * 角のドラッグの変化を求める補助。
     * @param {string} handle 角のハンドル名
     * @param {{x: number, y: number}} pointer カーソル位置
     * @param {boolean} [fromCenter] 中心を動かさないか
     * @returns {Object} 変化
     */
    function drag(handle, pointer, fromCenter = false) {
        return resolveUnderlayDragChange({
            target: { kind: 'corner', handle }, rect, pressPoint: press, pointer, constrain: false, fromCenter
        });
    }

    it('seを外へ引くと対角nwが動かない', () => {
        assert.deepEqual(drag('se', { x: 200, y: 100 }), { kind: 'scale', factor: 2, originX: 0, originY: 0 });
    });

    it('nwを外へ引くと対角seが動かない', () => {
        assert.deepEqual(drag('nw', { x: -100, y: -50 }), { kind: 'scale', factor: 2, originX: 100, originY: 50 });
    });

    it('fromCenterが真なら動かない点は中心', () => {
        assert.deepEqual(drag('se', { x: 150, y: 75 }, true), { kind: 'scale', factor: 2, originX: 50, originY: 25 });
    });

    it('比は変化の大きい向き（横）で決まる', () => {
        const change = drag('se', { x: 300, y: 60 });
        assert.equal(change.factor, 3);
    });

    it('動かない点を越えたら factor は0', () => {
        assert.equal(drag('se', { x: -10, y: -10 }).factor, 0);
    });

    it('動かない点にちょうど重なったら factor は0', () => {
        assert.equal(drag('se', { x: 0, y: 0 }).factor, 0);
    });

    it('片方の軸だけ越えたら factor は0', () => {
        assert.equal(drag('se', { x: 300, y: -10 }).factor, 0);
    });

    it('引数を書き換えない', () => {
        const target = Object.freeze({ kind: 'corner', handle: 'se' });
        const pressPoint = Object.freeze({ x: 100, y: 50 });
        const pointer = Object.freeze({ x: 200, y: 100 });
        const change = resolveUnderlayDragChange({ target, rect, pressPoint, pointer, constrain: false, fromCenter: false });
        assert.equal(change.factor, 2);
        assert.deepEqual(rect, { x: 0, y: 0, width: 100, height: 50 });
    });
});
