/**
 * 責務：VertexEditRules（ダブルクリックで切り替える点・点が入る位置の印を出すかの決定と削除の入口の振り分け）の公開APIを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DELETE_ROUTE, resolveDeleteRoute, resolveDoubleClickInsertTarget, resolveDoubleClickToggleTarget, resolveInsertionMarker } from '../../js/core/VertexEditRules.js';
import { InputState, OperationMode } from '../../js/core/InputModes.js';

/**
 * 足せる条件がそろった引数を作る補助。
 * @param {Object} [override] 上書きする項目
 * @returns {Object} resolveDoubleClickInsertTargetの引数
 */
function params(override = {}) {
    return {
        mode: OperationMode.VERTEX,
        state: InputState.IDLE,
        isDragging: false,
        clickSuppressed: false,
        hit: { handle: null, bodyId: 'shape-1' },
        ...override
    };
}

describe('VertexEditRules.resolveDeleteRoute', () => {
    it('VERTEXはVERTICES', () => {
        assert.equal(resolveDeleteRoute(OperationMode.VERTEX), DELETE_ROUTE.VERTICES);
    });
    it('SELECT・CREATE・PAN・未知の値はITEMS', () => {
        assert.equal(resolveDeleteRoute(OperationMode.SELECT), DELETE_ROUTE.ITEMS);
        assert.equal(resolveDeleteRoute(OperationMode.CREATE), DELETE_ROUTE.ITEMS);
        assert.equal(resolveDeleteRoute(OperationMode.PAN), DELETE_ROUTE.ITEMS);
        assert.equal(resolveDeleteRoute('unknown'), DELETE_ROUTE.ITEMS);
    });
    it('DELETE_ROUTEは凍結されている', () => {
        assert.ok(Object.isFrozen(DELETE_ROUTE));
        assert.equal(DELETE_ROUTE.ITEMS, 'items');
        assert.equal(DELETE_ROUTE.VERTICES, 'vertices');
    });
});

describe('VertexEditRules.resolveDoubleClickInsertTarget', () => {
    it('条件がそろえば本体のidを返す', () => {
        assert.equal(resolveDoubleClickInsertTarget(params()), 'shape-1');
    });
    it('VERTEX以外の4モードのうち3つ（SELECT・CREATE・PAN）はnull', () => {
        for (const mode of [OperationMode.SELECT, OperationMode.CREATE, OperationMode.PAN, 'unknown']) {
            assert.equal(resolveDoubleClickInsertTarget(params({ mode })), null);
        }
    });
    it('IDLEでない入力状態はnull', () => {
        for (const state of [
            InputState.DRAWING,
            InputState.DRAGGING_HANDLE,
            InputState.MOVING_SELECTION,
            InputState.MARQUEE_SELECTING,
            InputState.SCALING_SELECTION,
            InputState.ROTATING_SELECTION
        ]) {
            assert.equal(resolveDoubleClickInsertTarget(params({ state })), null);
        }
    });
    it('ドラッグ中はnull', () => {
        assert.equal(resolveDoubleClickInsertTarget(params({ isDragging: true })), null);
    });
    it('直前のクリックが抑止されたらnull', () => {
        assert.equal(resolveDoubleClickInsertTarget(params({ clickSuppressed: true })), null);
    });
    it('頂点のハンドルの上ならbodyIdがあってもnull', () => {
        const hit = { handle: { shapeId: 'shape-1', handle: 'p0' }, bodyId: 'shape-1' };
        assert.equal(resolveDoubleClickInsertTarget(params({ hit })), null);
    });
    it('空白（両方null）・hitがnullはnull', () => {
        assert.equal(resolveDoubleClickInsertTarget(params({ hit: { handle: null, bodyId: null } })), null);
        assert.equal(resolveDoubleClickInsertTarget(params({ hit: null })), null);
    });
    it('点のツール（anchorToolがnullでない）ではnull', () => {
        for (const anchorTool of ['add-anchor', 'delete-anchor', 'convert-anchor']) {
            assert.equal(resolveDoubleClickInsertTarget(params({ anchorTool })), null);
        }
    });
    it('anchorToolが省略・nullなら今のまま本体のidを返す', () => {
        assert.equal(resolveDoubleClickInsertTarget(params({ anchorTool: null })), 'shape-1');
        assert.equal(resolveDoubleClickInsertTarget(params()), 'shape-1');
    });
    it('引数を書き換えない', () => {
        const p = params();
        const copy = JSON.parse(JSON.stringify(p));
        resolveDoubleClickInsertTarget(p);
        assert.deepEqual(p, copy);
    });
});

/**
 * 切り替えられる条件がそろった引数を作る補助。
 * @param {Object} [override] 上書きする項目
 * @returns {Object} resolveDoubleClickToggleTargetの引数
 */
function toggleParams(override = {}) {
    return {
        mode: OperationMode.VERTEX,
        state: InputState.IDLE,
        isDragging: false,
        clickSuppressed: false,
        hit: { handle: { shapeId: 's1', handle: 'vertex-1' }, bodyId: 's1' },
        presses: [
            { vertex: { shapeId: 's1', handle: 'vertex-1' } },
            { vertex: { shapeId: 's1', handle: 'vertex-1' } }
        ],
        ...override
    };
}

describe('VertexEditRules.resolveDoubleClickToggleTarget', () => {
    it('条件がそろえば hit.handle の写しを返す（新しいオブジェクト）', () => {
        const p = toggleParams();
        const result = resolveDoubleClickToggleTarget(p);
        assert.deepEqual(result, { shapeId: 's1', handle: 'vertex-1' });
        assert.notEqual(result, p.hit.handle);
    });
    it('VERTEX以外のモードはnull', () => {
        for (const mode of [OperationMode.SELECT, OperationMode.CREATE, OperationMode.PAN, 'unknown']) {
            assert.equal(resolveDoubleClickToggleTarget(toggleParams({ mode })), null);
        }
    });
    it('IDLEでない入力状態はnull', () => {
        for (const state of [InputState.DRAWING, InputState.DRAGGING_HANDLE, InputState.MOVING_SELECTION, InputState.MARQUEE_SELECTING]) {
            assert.equal(resolveDoubleClickToggleTarget(toggleParams({ state })), null);
        }
    });
    it('ドラッグ中・直前のクリックの抑止はnull', () => {
        assert.equal(resolveDoubleClickToggleTarget(toggleParams({ isDragging: true })), null);
        assert.equal(resolveDoubleClickToggleTarget(toggleParams({ clickSuppressed: true })), null);
    });
    it('hitがnull・hit.handleがnullはnull', () => {
        assert.equal(resolveDoubleClickToggleTarget(toggleParams({ hit: null })), null);
        assert.equal(resolveDoubleClickToggleTarget(toggleParams({ hit: { handle: null, bodyId: 's1' } })), null);
    });
    it('押下の控えが2件未満はnull', () => {
        assert.equal(resolveDoubleClickToggleTarget(toggleParams({ presses: [] })), null);
        assert.equal(resolveDoubleClickToggleTarget(toggleParams({ presses: [{ vertex: { shapeId: 's1', handle: 'vertex-1' } }] })), null);
    });
    it('最後の2件のどちらかの vertex が null ならnull', () => {
        const v = { shapeId: 's1', handle: 'vertex-1' };
        assert.equal(resolveDoubleClickToggleTarget(toggleParams({ presses: [{ vertex: null }, { vertex: v }] })), null);
        assert.equal(resolveDoubleClickToggleTarget(toggleParams({ presses: [{ vertex: v }, { vertex: null }] })), null);
    });
    it('最後の2件が hit.handle と違う点ならnull（shapeId・handle どちらも）', () => {
        const v = { shapeId: 's1', handle: 'vertex-1' };
        assert.equal(resolveDoubleClickToggleTarget(toggleParams({ presses: [{ vertex: { shapeId: 's1', handle: 'vertex-2' } }, { vertex: v }] })), null);
        assert.equal(resolveDoubleClickToggleTarget(toggleParams({ presses: [{ vertex: v }, { vertex: { shapeId: 's2', handle: 'vertex-1' } }] })), null);
    });
    it('3件以上でも最後の2件だけを見る', () => {
        const v = { shapeId: 's1', handle: 'vertex-1' };
        assert.deepEqual(resolveDoubleClickToggleTarget(toggleParams({ presses: [{ vertex: null }, { vertex: v }, { vertex: v }] })), { shapeId: 's1', handle: 'vertex-1' });
    });
    it('引数を書き換えない', () => {
        const p = toggleParams();
        const copy = JSON.parse(JSON.stringify(p));
        resolveDoubleClickToggleTarget(p);
        assert.deepEqual(p, copy);
    });
});

/**
 * 印が出る条件がそろった引数を作る補助。
 * @param {Object} [override] 上書きする項目
 * @returns {Object} resolveInsertionMarkerの引数
 */
function markerParams(override = {}) {
    return {
        mode: OperationMode.VERTEX,
        state: InputState.IDLE,
        isDragging: false,
        isSpacePressed: false,
        action: { type: 'insertVertex', shapeId: 's1', location: { point: { x: 1, y: 2 }, tangent: { x: 0, y: 1 } } },
        ...override
    };
}

describe('VertexEditRules.resolveInsertionMarker', () => {
    it('条件がそろえば point・tangent の写しを返す（新しいオブジェクト）', () => {
        const p = markerParams();
        const result = resolveInsertionMarker(p);
        assert.deepEqual(result, { point: { x: 1, y: 2 }, tangent: { x: 0, y: 1 } });
        assert.notEqual(result.point, p.action.location.point);
        assert.notEqual(result.tangent, p.action.location.tangent);
    });
    it('VERTEX以外のモードはnull', () => {
        for (const mode of [OperationMode.SELECT, OperationMode.CREATE, OperationMode.PAN, 'unknown']) {
            assert.equal(resolveInsertionMarker(markerParams({ mode })), null);
        }
    });
    it('IDLEでない入力状態・ドラッグ中・Space はnull', () => {
        assert.equal(resolveInsertionMarker(markerParams({ state: InputState.DRAGGING_HANDLE })), null);
        assert.equal(resolveInsertionMarker(markerParams({ isDragging: true })), null);
        assert.equal(resolveInsertionMarker(markerParams({ isSpacePressed: true })), null);
    });
    it('action が insertVertex でない（marquee・null・ほか）はnull', () => {
        assert.equal(resolveInsertionMarker(markerParams({ action: { type: 'marquee' } })), null);
        assert.equal(resolveInsertionMarker(markerParams({ action: null })), null);
        assert.equal(resolveInsertionMarker(markerParams({ action: { type: 'selectVertexAndDrag', target: {} } })), null);
    });
    it('tangent が null ならnull', () => {
        const action = { type: 'insertVertex', shapeId: 's1', location: { point: { x: 1, y: 2 }, tangent: null } };
        assert.equal(resolveInsertionMarker(markerParams({ action })), null);
    });
    it('引数を書き換えない', () => {
        const p = markerParams();
        const copy = JSON.parse(JSON.stringify(p));
        resolveInsertionMarker(p);
        assert.deepEqual(p, copy);
    });
});
