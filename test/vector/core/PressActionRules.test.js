/**
 * 責務：PressActionRules（押下点の当たり分類から、始める操作を決める規則）の公開APIを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolvePressAction, resolveVertexPressAction, resolveGradientPressAction, resolvePenPressAction } from '../../../js/vector/core/PressActionRules.js';

/**
 * 選択集合（Set）を引く照会関数と、呼び出しの記録を作る。
 * @param {string[]} ids 選択中の図形ID
 * @returns {{isSelected: (id: string) => boolean, calls: string[]}} 照会関数と引数の記録
 */
function makeIsSelected(ids) {
    const set = new Set(ids);
    const calls = [];
    return {
        isSelected: (id) => {
            calls.push(id);
            return set.has(id);
        },
        calls,
    };
}

describe('resolvePressAction：本体・空白', () => {
    it('本体が選択集合内ならmoveSelection', () => {
        const { isSelected } = makeIsSelected(['s1']);
        assert.deepEqual(resolvePressAction({ handle: null, bodyId: 's1' }, isSelected), { type: 'moveSelection' });
    });

    it('本体が選択集合外ならnull', () => {
        const { isSelected } = makeIsSelected(['s2']);
        assert.equal(resolvePressAction({ handle: null, bodyId: 's1' }, isSelected), null);
    });

    it('空白（bodyIdがnull）ならmarquee', () => {
        const { isSelected } = makeIsSelected(['s1']);
        assert.deepEqual(resolvePressAction({ handle: null, bodyId: null }, isSelected), { type: 'marquee' });
    });

    it('本体の判定ではisSelectedをhit.bodyIdで1回だけ呼ぶ', () => {
        const { isSelected, calls } = makeIsSelected(['s1']);
        resolvePressAction({ handle: null, bodyId: 's1' }, isSelected);
        assert.deepEqual(calls, ['s1']);
    });

    it('空白のときisSelectedを呼ばない', () => {
        const { isSelected, calls } = makeIsSelected(['s1']);
        resolvePressAction({ handle: null, bodyId: null }, isSelected);
        assert.deepEqual(calls, []);
    });
});

describe('resolvePressAction：引数不変・新しいオブジェクト', () => {
    it('hitを書き換えない', () => {
        const { isSelected } = makeIsSelected(['s1']);
        const hit = { handle: { shapeId: 's1', handle: 'v0' }, bodyId: 's1' };
        const snapshot = JSON.parse(JSON.stringify(hit));
        resolvePressAction(hit, isSelected);
        assert.deepEqual(hit, snapshot);
    });

    it('moveSelection・marqueeは呼ぶたびに新しいオブジェクト', () => {
        const { isSelected } = makeIsSelected(['s1']);
        const hit = { handle: null, bodyId: 's1' };
        assert.notEqual(resolvePressAction(hit, isSelected), resolvePressAction(hit, isSelected));
        const blank = { handle: null, bodyId: null };
        assert.notEqual(resolvePressAction(blank, isSelected), resolvePressAction(blank, isSelected));
    });
});

/**
 * 頂点の選択状態（組のSet）を引く照会関数と、呼び出しの記録を作る。
 * @param {Array<[string, string]>} pairs 選択中の頂点（[shapeId, handle]）
 * @returns {{isVertexSelected: (shapeId: string, handle: string) => boolean, calls: Array<[string, string]>}} 照会関数と引数の記録
 */
function makeIsVertexSelected(pairs) {
    const set = new Set(pairs.map(([s, h]) => `${s}|${h}`));
    const calls = [];
    return {
        isVertexSelected: (shapeId, handle) => {
            calls.push([shapeId, handle]);
            return set.has(`${shapeId}|${handle}`);
        },
        calls,
    };
}

describe('resolveVertexPressAction：ハンドルあり', () => {
    it('選ばれている頂点 → dragSelectedVertices（additiveに関わらず）', () => {
        const hit = { handle: { shapeId: 's1', handle: 'start' }, bodyId: 's1' };
        for (const additive of [false, true]) {
            const { isVertexSelected } = makeIsVertexSelected([['s1', 'start']]);
            const action = resolveVertexPressAction(hit, isVertexSelected, additive);
            assert.deepEqual(action, { type: 'dragSelectedVertices', target: hit.handle });
            assert.equal(action.target, hit.handle);
        }
    });

    it('選ばれていない・additive偽 → selectVertexAndDrag', () => {
        const hit = { handle: { shapeId: 's1', handle: 'end' }, bodyId: 's1' };
        const { isVertexSelected } = makeIsVertexSelected([['s1', 'start']]);
        const action = resolveVertexPressAction(hit, isVertexSelected, false);
        assert.deepEqual(action, { type: 'selectVertexAndDrag', target: hit.handle });
        assert.equal(action.target, hit.handle);
    });

    it('選ばれていない・additive真 → null', () => {
        const hit = { handle: { shapeId: 's1', handle: 'end' }, bodyId: 's1' };
        const { isVertexSelected } = makeIsVertexSelected([]);
        assert.equal(resolveVertexPressAction(hit, isVertexSelected, true), null);
    });

    it('別の図形の同名の頂点は選ばれていない扱い', () => {
        const { isVertexSelected } = makeIsVertexSelected([['s1', 'start']]);
        const other = { handle: { shapeId: 's2', handle: 'start' }, bodyId: 's2' };
        assert.equal(resolveVertexPressAction(other, isVertexSelected, false).type, 'selectVertexAndDrag');
    });

    it('isVertexSelectedは1回だけ、hit.handleの組で呼ぶ', () => {
        const hit = { handle: { shapeId: 's1', handle: 'end' }, bodyId: 's1' };
        const { isVertexSelected, calls } = makeIsVertexSelected([]);
        resolveVertexPressAction(hit, isVertexSelected, false);
        assert.deepEqual(calls, [['s1', 'end']]);
    });
});

describe('resolveVertexPressAction：ハンドルなし', () => {
    it('本体の上・空白のどちらでも marquee（additiveに関わらず）で、isVertexSelectedは呼ばない', () => {
        const hits = [
            { handle: null, bodyId: 's1' },
            { handle: null, bodyId: null },
        ];
        for (const hit of hits) {
            for (const additive of [false, true]) {
                const { isVertexSelected, calls } = makeIsVertexSelected([['s1', 'start']]);
                assert.deepEqual(resolveVertexPressAction(hit, isVertexSelected, additive), { type: 'marquee' });
                assert.equal(calls.length, 0);
            }
        }
    });
});

describe('resolvePressAction：外枠のハンドル（第3引数）', () => {
    it('外枠のハンドル名があればscaleSelection（空白の上でも）', () => {
        const { isSelected } = makeIsSelected([]);
        assert.deepEqual(
            resolvePressAction({ handle: null, bodyId: null }, isSelected, 'se'),
            { type: 'scaleSelection', handle: 'se' },
        );
    });

    it('本体が選択集合内の上でもscaleSelection', () => {
        const { isSelected } = makeIsSelected(['s1']);
        assert.deepEqual(
            resolvePressAction({ handle: null, bodyId: 's1' }, isSelected, 'n'),
            { type: 'scaleSelection', handle: 'n' },
        );
    });

    it('選択集合外の本体の上でもscaleSelection', () => {
        const { isSelected } = makeIsSelected([]);
        assert.deepEqual(
            resolvePressAction({ handle: null, bodyId: 's2' }, isSelected, 'w'),
            { type: 'scaleSelection', handle: 'w' },
        );
    });

    it('図形ごとのハンドル（moveと頂点）より優先される', () => {
        const { isSelected } = makeIsSelected([]);
        assert.deepEqual(
            resolvePressAction({ handle: { shapeId: 's1', handle: 'move' }, bodyId: 's1' }, isSelected, 'nw'),
            { type: 'scaleSelection', handle: 'nw' },
        );
        assert.deepEqual(
            resolvePressAction({ handle: { shapeId: 's1', handle: 'v0' }, bodyId: 's1' }, isSelected, 'ne'),
            { type: 'scaleSelection', handle: 'ne' },
        );
    });

    it('isSelectedを呼ばない', () => {
        const { isSelected, calls } = makeIsSelected(['s1']);
        resolvePressAction({ handle: null, bodyId: 's1' }, isSelected, 'e');
        assert.deepEqual(calls, []);
    });

    it('nullと省略は従来と同じ結果（本体・空白・isSelectedの呼び出し）', () => {
        const a = makeIsSelected(['s1']);
        assert.deepEqual(resolvePressAction({ handle: null, bodyId: 's1' }, a.isSelected, null), { type: 'moveSelection' });
        assert.deepEqual(a.calls, ['s1']);
        const b = makeIsSelected([]);
        assert.equal(resolvePressAction({ handle: null, bodyId: 's2' }, b.isSelected, null), null);
        assert.deepEqual(b.calls, ['s2']);
        assert.deepEqual(resolvePressAction({ handle: null, bodyId: null }, b.isSelected), { type: 'marquee' });
    });

    it('空文字は外枠のハンドルなしの扱い', () => {
        const { isSelected } = makeIsSelected([]);
        assert.deepEqual(resolvePressAction({ handle: null, bodyId: null }, isSelected, ''), { type: 'marquee' });
    });
});

describe('resolveVertexPressAction：引数不変・新しいオブジェクト', () => {
    it('hitを書き換えない', () => {
        const { isVertexSelected } = makeIsVertexSelected([]);
        const hit = { handle: { shapeId: 's1', handle: 'start' }, bodyId: 's1' };
        const snapshot = JSON.parse(JSON.stringify(hit));
        resolveVertexPressAction(hit, isVertexSelected, false);
        assert.deepEqual(hit, snapshot);
    });

    it('marqueeは呼ぶたびに新しいオブジェクト', () => {
        const { isVertexSelected } = makeIsVertexSelected([]);
        const hit = { handle: null, bodyId: null };
        assert.notEqual(
            resolveVertexPressAction(hit, isVertexSelected, false),
            resolveVertexPressAction(hit, isVertexSelected, false),
        );
    });
});

describe('resolvePressAction：回転の範囲（第4引数）', () => {
    it('回転の範囲あり・空白はrotateSelection（角の名前をそのまま返す）', () => {
        const { isSelected } = makeIsSelected([]);
        assert.deepEqual(
            resolvePressAction({ handle: null, bodyId: null }, isSelected, null, 'nw'),
            { type: 'rotateSelection', corner: 'nw' },
        );
    });

    it('図形の本体・図形ごとのハンドルより優先され、isSelectedを呼ばない', () => {
        const b = makeIsSelected(['s1']);
        assert.deepEqual(
            resolvePressAction({ handle: null, bodyId: 's1' }, b.isSelected, null, 'se'),
            { type: 'rotateSelection', corner: 'se' },
        );
        assert.deepEqual(
            resolvePressAction({ handle: { shapeId: 's1', handle: 'v0' }, bodyId: 's1' }, b.isSelected, null, 'ne'),
            { type: 'rotateSelection', corner: 'ne' },
        );
        assert.deepEqual(b.calls, []);
    });

    it('外枠のハンドルが回転の範囲より優先される', () => {
        const { isSelected } = makeIsSelected([]);
        assert.deepEqual(
            resolvePressAction({ handle: null, bodyId: null }, isSelected, 'e', 'nw'),
            { type: 'scaleSelection', handle: 'e' },
        );
    });

    it('空文字・null・省略は回転の範囲なしの扱い（今と同じ結果・同じisSelectedの呼び出し）', () => {
        const hit = { handle: null, bodyId: 's1' };
        for (const args of [[''], [null], [undefined], []]) {
            const b = makeIsSelected(['s1']);
            assert.deepEqual(resolvePressAction(hit, b.isSelected, null, ...args), { type: 'moveSelection' });
            assert.deepEqual(b.calls, ['s1']);
        }
        const { isSelected } = makeIsSelected([]);
        assert.deepEqual(resolvePressAction({ handle: null, bodyId: null }, isSelected, null, ''), { type: 'marquee' });
    });

    it('呼ぶたびに新しいオブジェクト・hitを書き換えない', () => {
        const { isSelected } = makeIsSelected([]);
        const hit = Object.freeze({ handle: null, bodyId: null });
        const a = resolvePressAction(hit, isSelected, null, 'sw');
        assert.notEqual(a, resolvePressAction(hit, isSelected, null, 'sw'));
        assert.deepEqual(hit, { handle: null, bodyId: null });
    });
});

describe('resolveGradientPressAction：グラデーションのモードの押下', () => {
    it('始点・終点のハンドルならdragGradientHandle', () => {
        assert.deepEqual(resolveGradientPressAction('start'), { type: 'dragGradientHandle', handle: 'start' });
        assert.deepEqual(resolveGradientPressAction('end'), { type: 'dragGradientHandle', handle: 'end' });
    });

    it('ハンドルがあればbodyIdがあってもdragGradientHandle', () => {
        assert.deepEqual(resolveGradientPressAction('start', 'a'), { type: 'dragGradientHandle', handle: 'start' });
        assert.deepEqual(resolveGradientPressAction('end', 'a'), { type: 'dragGradientHandle', handle: 'end' });
    });

    it('ハンドルなし・bodyIdありなら、そのidをtargetIdにしたredrawGradient', () => {
        assert.deepEqual(resolveGradientPressAction(null, 'shape-1'), { type: 'redrawGradient', targetId: 'shape-1' });
        assert.deepEqual(resolveGradientPressAction(undefined, 'shape-2'), { type: 'redrawGradient', targetId: 'shape-2' });
        assert.deepEqual(resolveGradientPressAction('nw', 'shape-3'), { type: 'redrawGradient', targetId: 'shape-3' });
    });

    it('ハンドルなし・bodyIdがnull・省略・空文字ならtargetIdはnullのredrawGradient', () => {
        assert.deepEqual(resolveGradientPressAction(null), { type: 'redrawGradient', targetId: null });
        assert.deepEqual(resolveGradientPressAction(undefined), { type: 'redrawGradient', targetId: null });
        assert.deepEqual(resolveGradientPressAction('nw'), { type: 'redrawGradient', targetId: null });
        assert.deepEqual(resolveGradientPressAction(null, null), { type: 'redrawGradient', targetId: null });
        assert.deepEqual(resolveGradientPressAction(null, undefined), { type: 'redrawGradient', targetId: null });
        assert.deepEqual(resolveGradientPressAction(null, ''), { type: 'redrawGradient', targetId: null });
    });

    it('毎回新しいオブジェクトを返す', () => {
        assert.notEqual(resolveGradientPressAction(null), resolveGradientPressAction(null));
        assert.notEqual(resolveGradientPressAction('end'), resolveGradientPressAction('end'));
        assert.notEqual(resolveGradientPressAction(null, 'a'), resolveGradientPressAction(null, 'a'));
    });
});

describe('resolveVertexPressAction：ヒゲの先（第4引数）', () => {
    const tipHit = { shapeId: 's1', name: 'bezier-out-0', anchor: { x: 0, y: 0 }, tip: { x: 5, y: 5 } };

    it('ヒゲの先があれば、頂点の当たり・選択・additiveによらず dragBezierHandle（targetはそのもの）', () => {
        const hits = [
            { handle: { shapeId: 's1', handle: 'vertex-0' }, bodyId: 's1' },
            { handle: null, bodyId: 's1' },
            { handle: null, bodyId: null },
        ];
        for (const hit of hits) {
            for (const additive of [false, true]) {
                for (const selected of [false, true]) {
                    const { isVertexSelected, calls } = makeIsVertexSelected(selected ? [['s1', 'vertex-0']] : []);
                    const action = resolveVertexPressAction(hit, isVertexSelected, additive, tipHit);
                    assert.deepEqual(action, { type: 'dragBezierHandle', target: tipHit });
                    assert.equal(action.target, tipHit);
                    assert.deepEqual(calls, []);
                }
            }
        }
    });

    it('ヒゲの先が無い（省略・null）なら今の表のまま', () => {
        const hit = { handle: { shapeId: 's1', handle: 'vertex-0' }, bodyId: 's1' };
        const { isVertexSelected } = makeIsVertexSelected([]);
        assert.equal(resolveVertexPressAction(hit, isVertexSelected, false, null).type, 'selectVertexAndDrag');
        assert.equal(resolveVertexPressAction(hit, isVertexSelected, true), null);
        assert.deepEqual(resolveVertexPressAction({ handle: null, bodyId: null }, isVertexSelected, false, null), { type: 'marquee' });
    });
});

describe('resolveVertexPressAction：Alt（第5引数convert）', () => {
    const handle = { shapeId: 's1', handle: 'vertex-0' };
    const bezier = { shapeId: 's1', handle: 'bezier-out-0' };

    it('点・convertが真 → convertAnchor（selects: true。isVertexSelectedを呼ばない）', () => {
        let called = 0;
        const action = resolveVertexPressAction({ handle, bodyId: 's1' }, () => { called++; return true; }, true, null, true);
        assert.deepEqual(action, { type: 'convertAnchor', target: handle, selects: true });
        assert.equal(action.target, handle);
        assert.equal(called, 0);
    });

    it('ヒゲの先はconvertが真でも先頭の行（dragBezierHandle）', () => {
        const action = resolveVertexPressAction({ handle, bodyId: null }, () => false, false, bezier, true);
        assert.deepEqual(action, { type: 'dragBezierHandle', target: bezier });
    });

    it('区間・空白はconvertが真でも今のまま', () => {
        assert.deepEqual(resolveVertexPressAction({ handle: null, bodyId: 's1' }, () => false, false, null, true), { type: 'marquee' });
        assert.deepEqual(resolveVertexPressAction({ handle: null, bodyId: null }, () => false, false, null, true), { type: 'marquee' });
    });

    it('convert省略・偽は今のふるまい', () => {
        assert.equal(resolveVertexPressAction({ handle, bodyId: 's1' }, () => true, false).type, 'dragSelectedVertices');
        assert.equal(resolveVertexPressAction({ handle, bodyId: 's1' }, () => false, false, null, false).type, 'selectVertexAndDrag');
    });
});

describe('resolvePenPressAction', () => {
    const handle = { shapeId: 's1', handle: 'vertex-0' };
    const point = { handle, bodyId: 's1' };

    it('Alt・idle・点・canConvertが真 → convertAnchor（selects: false）。canConvertは1回、点の引数で呼ぶ', () => {
        const calls = [];
        const action = resolvePenPressAction(true, true, point, (s, h) => { calls.push([s, h]); return true; });
        assert.deepEqual(action, { type: 'convertAnchor', target: handle, selects: false });
        assert.equal(action.target, handle);
        assert.deepEqual(calls, [['s1', 'vertex-0']]);
    });

    it('canConvertが偽（パスでない点）→ penPress', () => {
        assert.deepEqual(resolvePenPressAction(true, true, point, () => false), { type: 'penPress' });
    });

    it('点に当たらない所 → penPress（canConvertを呼ばない）', () => {
        let called = 0;
        assert.deepEqual(resolvePenPressAction(true, true, { handle: null, bodyId: 's1' }, () => { called++; return true; }), { type: 'penPress' });
        assert.equal(called, 0);
    });

    it('Altなし・線を引いている途中（idleが偽）→ penPress（canConvertを呼ばない）', () => {
        let called = 0;
        const can = () => { called++; return true; };
        assert.deepEqual(resolvePenPressAction(false, true, point, can), { type: 'penPress' });
        assert.deepEqual(resolvePenPressAction(true, false, point, can), { type: 'penPress' });
        assert.equal(called, 0);
    });
});

describe('resolveVertexPressAction：区間を押して点を入れる（第6引数insertion）', () => {
    const location = { point: { x: 1, y: 2 }, tangent: { x: 1, y: 0 } };

    /**
     * 照会の材料と呼び出しの記録を作る。
     * @param {string[]} selectedIds 選択中の図形ID
     * @param {Object|null} result locateの結果
     * @returns {{insertion: Object, isSelectedCalls: string[], locateCalls: string[]}} 材料と記録
     */
    function makeInsertion(selectedIds, result = location) {
        const isSelectedCalls = [];
        const locateCalls = [];
        return {
            insertion: {
                isSelected: (id) => { isSelectedCalls.push(id); return selectedIds.includes(id); },
                locate: (id) => { locateCalls.push(id); return result; },
            },
            isSelectedCalls,
            locateCalls,
        };
    }
    const segmentHit = { handle: null, bodyId: 's1' };
    const never = () => { throw new Error('呼ばれない'); };

    it('点なし・選んでいる図形の区間・additive偽・locateあり → insertVertex（locationはそのもの）', () => {
        const { insertion, isSelectedCalls, locateCalls } = makeInsertion(['s1']);
        const action = resolveVertexPressAction(segmentHit, never, false, null, false, insertion);
        assert.deepEqual(action, { type: 'insertVertex', shapeId: 's1', location });
        assert.equal(action.location, location);
        assert.deepEqual(isSelectedCalls, ['s1']);
        assert.deepEqual(locateCalls, ['s1']);
    });

    it('additive真は marquee で isSelected・locate を呼ばない', () => {
        const { insertion, isSelectedCalls, locateCalls } = makeInsertion(['s1']);
        assert.deepEqual(resolveVertexPressAction(segmentHit, never, true, null, false, insertion), { type: 'marquee' });
        assert.deepEqual(isSelectedCalls, []);
        assert.deepEqual(locateCalls, []);
    });

    it('選んでいない図形は marquee で locate を呼ばない', () => {
        const { insertion, isSelectedCalls, locateCalls } = makeInsertion([]);
        assert.deepEqual(resolveVertexPressAction(segmentHit, never, false, null, false, insertion), { type: 'marquee' });
        assert.deepEqual(isSelectedCalls, ['s1']);
        assert.deepEqual(locateCalls, []);
    });

    it('locate が null なら marquee', () => {
        const { insertion, locateCalls } = makeInsertion(['s1'], null);
        assert.deepEqual(resolveVertexPressAction(segmentHit, never, false, null, false, insertion), { type: 'marquee' });
        assert.deepEqual(locateCalls, ['s1']);
    });

    it('bodyId なし（空白）は marquee で isSelected・locate を呼ばない', () => {
        const { insertion, isSelectedCalls, locateCalls } = makeInsertion(['s1']);
        assert.deepEqual(resolveVertexPressAction({ handle: null, bodyId: null }, never, false, null, false, insertion), { type: 'marquee' });
        assert.deepEqual(isSelectedCalls, []);
        assert.deepEqual(locateCalls, []);
    });

    it('ヒゲの先・点の行が先で、isSelected・locate を呼ばない', () => {
        const handle = { shapeId: 's1', handle: 'vertex-0' };
        const bezier = { shapeId: 's1', handle: 'bezier-out-0' };
        const { insertion, isSelectedCalls, locateCalls } = makeInsertion(['s1']);
        assert.equal(resolveVertexPressAction({ handle, bodyId: 's1' }, () => true, false, bezier, false, insertion).type, 'dragBezierHandle');
        assert.equal(resolveVertexPressAction({ handle, bodyId: 's1' }, () => true, false, null, true, insertion).type, 'convertAnchor');
        assert.equal(resolveVertexPressAction({ handle, bodyId: 's1' }, () => true, false, null, false, insertion).type, 'dragSelectedVertices');
        assert.equal(resolveVertexPressAction({ handle, bodyId: 's1' }, () => false, false, null, false, insertion).type, 'selectVertexAndDrag');
        assert.equal(resolveVertexPressAction({ handle, bodyId: 's1' }, () => false, true, null, false, insertion), null);
        assert.deepEqual(isSelectedCalls, []);
        assert.deepEqual(locateCalls, []);
    });

    it('convert（Alt）が真でも区間は insertVertex', () => {
        const { insertion } = makeInsertion(['s1']);
        const action = resolveVertexPressAction(segmentHit, never, false, null, true, insertion);
        assert.equal(action.type, 'insertVertex');
    });

    it('insertion の省略・null は今のふるまい（marquee）', () => {
        assert.deepEqual(resolveVertexPressAction(segmentHit, never, false), { type: 'marquee' });
        assert.deepEqual(resolveVertexPressAction(segmentHit, never, false, null, false, null), { type: 'marquee' });
    });

    it('新しいオブジェクトを返し、hit を書き換えない', () => {
        const { insertion } = makeInsertion(['s1']);
        const hit = { handle: null, bodyId: 's1' };
        const copy = JSON.parse(JSON.stringify(hit));
        const a = resolveVertexPressAction(hit, never, false, null, false, insertion);
        const b = resolveVertexPressAction(hit, never, false, null, false, insertion);
        assert.notEqual(a, b);
        assert.deepEqual(hit, copy);
    });
});
