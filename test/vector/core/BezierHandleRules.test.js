/**
 * 責務: BezierHandleRules（出すヒゲの一覧・ヒゲの先の当たり・引いている先の位置）の公開APIを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { collectBezierHandles, hitTestBezierHandle, resolveBezierHandleDragPoint } from '../../../js/vector/core/BezierHandleRules.js';
import { OperationMode } from '../../../js/common/core/InputModes.js';

/**
 * 図形の共通メソッドだけを持つ偽の図形を作る。`getBezierHandles`の呼び出しは`calls`に残す。
 * @param {string} id 図形のid
 * @param {Array<{name: string, anchor: {x: number, y: number}, tip: {x: number, y: number}}>} handles 返すヒゲ
 * @returns {object} 偽の図形（`calls`に`getBezierHandles`の引数を記録）
 */
function makeShape(id, handles) {
    const calls = [];
    return {
        id,
        calls,
        getVertexIndexForHandle: (name) => {
            const match = /^vertex-(\d+)$/.exec(name);
            return match ? Number(match[1]) : null;
        },
        getBezierHandles: (indexes) => {
            calls.push(indexes);
            return handles;
        },
    };
}

const H1 = { name: 'bezier-out-0', anchor: { x: 0, y: 0 }, tip: { x: 10, y: 0 } };
const H2 = { name: 'bezier-in-1', anchor: { x: 20, y: 0 }, tip: { x: 15, y: 0 } };
const H3 = { name: 'bezier-out-2', anchor: { x: 5, y: 5 }, tip: { x: 5, y: 9 } };

describe('collectBezierHandles', () => {
    it('頂点の選択のモード以外は空配列', () => {
        const shape = makeShape('s1', [H1]);
        for (const mode of [OperationMode.SELECT, OperationMode.CREATE, OperationMode.PAN, OperationMode.GRADIENT, OperationMode.UNDERLAY]) {
            assert.deepEqual(collectBezierHandles(mode, [shape], ['s1'], [{ shapeId: 's1', handle: 'vertex-0' }]), []);
        }
        assert.deepEqual(shape.calls, []);
    });

    it('選んだ図形の選んだ点の番号を図形へ渡し、結果を{shapeId,name,anchor,tip}にする', () => {
        const shape = makeShape('s1', [H1, H2]);
        const selected = [{ shapeId: 's1', handle: 'vertex-0' }, { shapeId: 's1', handle: 'vertex-1' }];
        const result = collectBezierHandles(OperationMode.VERTEX, [shape], ['s1'], selected);
        assert.deepEqual(shape.calls, [[0, 1]]);
        assert.deepEqual(result, [
            { shapeId: 's1', ...H1 },
            { shapeId: 's1', ...H2 },
        ]);
    });

    it('選んでいない図形・頂点の選択に組が無い図形は出さず、図形を呼びもしない', () => {
        const a = makeShape('a', [H1]);
        const b = makeShape('b', [H2]);
        const c = makeShape('c', [H3]);
        const result = collectBezierHandles(OperationMode.VERTEX, [a, b, c], ['a', 'b'], [{ shapeId: 'a', handle: 'vertex-0' }]);
        assert.deepEqual(result.map((h) => h.shapeId), ['a']);
        assert.deepEqual(b.calls, []);
        assert.deepEqual(c.calls, []);
    });

    it('番号にならない名前の組は飛ばし、残りが無ければ図形を呼ばない', () => {
        const shape = makeShape('s1', [H1]);
        assert.deepEqual(collectBezierHandles(OperationMode.VERTEX, [shape], ['s1'], [{ shapeId: 's1', handle: 'move' }]), []);
        assert.deepEqual(shape.calls, []);
        collectBezierHandles(OperationMode.VERTEX, [shape], ['s1'], [{ shapeId: 's1', handle: 'move' }, { shapeId: 's1', handle: 'vertex-2' }]);
        assert.deepEqual(shape.calls, [[2]]);
    });

    it('描画の順（図形の並び→図形が返す並び）で並ぶ。selectedIdsはSetでも読める', () => {
        const a = makeShape('a', [H1, H2]);
        const b = makeShape('b', [H3]);
        const selected = [{ shapeId: 'b', handle: 'vertex-0' }, { shapeId: 'a', handle: 'vertex-0' }];
        const result = collectBezierHandles(OperationMode.VERTEX, [a, b], new Set(['b', 'a']), selected);
        assert.deepEqual(result.map((h) => `${h.shapeId}:${h.name}`), ['a:bezier-out-0', 'a:bezier-in-1', 'b:bezier-out-2']);
    });

    it('結果は新しい点で、図形の返した点を共有しない。ヒゲの無い図形は何も足さない', () => {
        const shape = makeShape('s1', [H1]);
        const result = collectBezierHandles(OperationMode.VERTEX, [shape], ['s1'], [{ shapeId: 's1', handle: 'vertex-0' }]);
        assert.notEqual(result[0].anchor, H1.anchor);
        assert.notEqual(result[0].tip, H1.tip);
        const none = makeShape('n', []);
        assert.deepEqual(collectBezierHandles(OperationMode.VERTEX, [none], ['n'], [{ shapeId: 'n', handle: 'vertex-0' }]), []);
    });
});

describe('hitTestBezierHandle', () => {
    const handles = [
        { shapeId: 'a', name: 'bezier-out-0', anchor: { x: 0, y: 0 }, tip: { x: 10, y: 0 } },
        { shapeId: 'a', name: 'bezier-in-1', anchor: { x: 20, y: 0 }, tip: { x: 12, y: 0 } },
    ];

    it('許容の内（ちょうども）は当たり、外は外れ', () => {
        assert.equal(hitTestBezierHandle(handles, { x: 10, y: 3 }, 3), handles[0]);
        assert.equal(hitTestBezierHandle(handles, { x: 10, y: 3.01 }, 3), null);
    });

    it('点（anchor）の上では当たらない（先だけを見る）', () => {
        assert.equal(hitTestBezierHandle(handles, { x: 0, y: 0 }, 3), null);
    });

    it('重なったときは手前（並びの後ろ）', () => {
        assert.equal(hitTestBezierHandle(handles, { x: 11, y: 0 }, 3), handles[1]);
    });

    it('一覧が空・配列でない・許容が不正なら null', () => {
        assert.equal(hitTestBezierHandle([], { x: 0, y: 0 }, 3), null);
        assert.equal(hitTestBezierHandle(null, { x: 0, y: 0 }, 3), null);
        assert.equal(hitTestBezierHandle(handles, { x: 10, y: 0 }, -1), null);
        assert.equal(hitTestBezierHandle(handles, { x: 10, y: 0 }, NaN), null);
    });

    it('引数を書き換えない', () => {
        const copy = JSON.parse(JSON.stringify(handles));
        hitTestBezierHandle(handles, { x: 10, y: 0 }, 3);
        assert.deepEqual(handles, copy);
    });
});

describe('resolveBezierHandleDragPoint', () => {
    const base = { anchor: { x: 0, y: 0 }, tip: { x: 10, y: 0 }, pressPoint: { x: 11, y: 1 } };

    it('そのまま：押下時の先＋（カーソル−押した所）', () => {
        const p = resolveBezierHandleDragPoint({ ...base, pointer: { x: 14, y: 6 }, constrain: false, step: null });
        assert.deepEqual(p, { x: 13, y: 5 });
    });

    it('スナップ：軸ごとに刻みの倍数へ丸める', () => {
        const p = resolveBezierHandleDragPoint({ ...base, pointer: { x: 14.4, y: 6.7 }, constrain: false, step: 5 });
        assert.deepEqual(p, { x: 15, y: 5 });
    });

    it('stepがnullなら丸めない', () => {
        const p = resolveBezierHandleDragPoint({ ...base, pointer: { x: 14.4, y: 6.7 }, constrain: false, step: null });
        assert.ok(Math.abs(p.x - 13.4) < 1e-9 && Math.abs(p.y - 5.7) < 1e-9);
    });

    it('Shift：点からの向きを45°刻みに限定する（横）', () => {
        const p = resolveBezierHandleDragPoint({ ...base, pointer: { x: 14, y: 2 }, constrain: true, step: null });
        // 目標(13,1)・点(0,0)からの向きは横
        assert.deepEqual(p, { x: 13, y: 0 });
    });

    it('Shift：斜めは|dx|=|dy|', () => {
        const p = resolveBezierHandleDragPoint({ ...base, pointer: { x: 11, y: 11 }, constrain: true, step: null });
        // 目標(10,10)
        assert.deepEqual(p, { x: 10, y: 10 });
    });

    it('Shiftと丸め：限定してから丸める（点を基準にする）', () => {
        const p = resolveBezierHandleDragPoint({
            anchor: { x: 3, y: 3 }, tip: { x: 13, y: 3 }, pressPoint: { x: 13, y: 3 },
            pointer: { x: 14.4, y: 14.6 }, constrain: true, step: 5,
        });
        // 目標(14.4,14.6)・点(3,3)：差(11.4,11.6)は斜め→s=11.5→丸め10→(13,13)
        assert.deepEqual(p, { x: 13, y: 13 });
    });

    it('引数を書き換えず新しいオブジェクトを返す', () => {
        const input = { ...base, pointer: { x: 14, y: 6 }, constrain: false, step: null };
        const copy = JSON.parse(JSON.stringify(input));
        const p = resolveBezierHandleDragPoint(input);
        assert.deepEqual(input, copy);
        assert.notEqual(p, input.tip);
    });
});

describe('resolveBezierHandleDragPoint（点の切り替えの引き出し：tip・pressPointとも点の座標）', () => {
    const anchor = { x: 3, y: 3 };
    const base = { anchor, tip: anchor, pressPoint: anchor };

    it('stepがnullなら結果はカーソルそのもの', () => {
        const p = resolveBezierHandleDragPoint({ ...base, pointer: { x: 14.4, y: 6.7 }, constrain: false, step: null });
        assert.ok(Math.abs(p.x - 14.4) < 1e-9 && Math.abs(p.y - 6.7) < 1e-9);
    });

    it('刻みがあればカーソルを丸めた値', () => {
        const p = resolveBezierHandleDragPoint({ ...base, pointer: { x: 14.4, y: 6.7 }, constrain: false, step: 5 });
        assert.deepEqual(p, { x: 15, y: 5 });
    });

    it('Shift：点からカーソルへの向きを45°刻みにした向き（横）', () => {
        const p = resolveBezierHandleDragPoint({ ...base, pointer: { x: 14, y: 4 }, constrain: true, step: null });
        assert.deepEqual(p, { x: 14, y: 3 });
    });

    it('Shift：点からカーソルへの向きが斜めなら|dx|=|dy|', () => {
        const p = resolveBezierHandleDragPoint({ ...base, pointer: { x: 13, y: 13 }, constrain: true, step: null });
        assert.deepEqual(p, { x: 13, y: 13 });
    });
});
