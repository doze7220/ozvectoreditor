/**
 * 責務: DimUnselectedRulesの薄くするかの判定（resolveFocusShapeIds）と単位のまとめ方（splitDimRuns）を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveFocusShapeIds, splitDimRuns } from '../../../js/common/core/DimUnselectedRules.js';

/** 単位の偽物を作る。 */
function unit(kind, ...ids) {
    return { kind, shapes: ids.map((id) => ({ id })) };
}

describe('resolveFocusShapeIds', () => {
    it('enabledがtrue以外ならnull', () => {
        for (const enabled of [false, 1, 'true', undefined]) {
            assert.equal(resolveFocusShapeIds({ enabled, selectedIds: ['a'], draftShape: {}, drawnLineHandles: [{ shapeId: 'p' }] }), null);
        }
    });

    it('何も選んでおらず描いてもいなければnull', () => {
        assert.equal(resolveFocusShapeIds({ enabled: true, selectedIds: [], draftShape: null, drawnLineHandles: [] }), null);
        assert.equal(resolveFocusShapeIds({ enabled: true }), null);
        assert.equal(resolveFocusShapeIds({ enabled: true, draftShape: undefined }), null);
    });

    it('選択だけなら選択のidのSet', () => {
        const result = resolveFocusShapeIds({ enabled: true, selectedIds: ['a', 'b'] });
        assert.deepEqual([...result], ['a', 'b']);
    });

    it('作成途中の図形だけ（shapeIdがnullの点）なら空のSet', () => {
        const result = resolveFocusShapeIds({ enabled: true, draftShape: {}, drawnLineHandles: [{ shapeId: null }] });
        assert.ok(result instanceof Set);
        assert.equal(result.size, 0);
    });

    it('作成途中の図形と描き足す元の線ならその線のid', () => {
        const result = resolveFocusShapeIds({ enabled: true, draftShape: {}, drawnLineHandles: [{ shapeId: 'p1' }, { shapeId: null }] });
        assert.deepEqual([...result], ['p1']);
    });

    it('選択と点の一覧のshapeIdが合わさる（重複は1つ）', () => {
        const result = resolveFocusShapeIds({ enabled: true, selectedIds: ['a', 'p1'], drawnLineHandles: [{ shapeId: 'p1' }, { shapeId: 'p2' }] });
        assert.deepEqual([...result].sort(), ['a', 'p1', 'p2']);
    });

    it('drawnLineHandlesを省略しても動く', () => {
        const result = resolveFocusShapeIds({ enabled: true, selectedIds: ['a'] });
        assert.deepEqual([...result], ['a']);
    });

    it('引数を書き換えず、呼ぶたびに別のSetを返す', () => {
        const selectedIds = ['a'];
        const handles = [{ shapeId: 'p' }];
        const first = resolveFocusShapeIds({ enabled: true, selectedIds, drawnLineHandles: handles });
        const second = resolveFocusShapeIds({ enabled: true, selectedIds, drawnLineHandles: handles });
        assert.notEqual(first, second);
        assert.deepEqual(selectedIds, ['a']);
        assert.deepEqual(handles, [{ shapeId: 'p' }]);
    });
});

describe('splitDimRuns', () => {
    it('nullなら薄くしない並び1つ（単位が空なら空）', () => {
        const units = [unit('shape', 'a'), unit('shape', 'b')];
        const runs = splitDimRuns(units, null);
        assert.equal(runs.length, 1);
        assert.equal(runs[0].dimmed, false);
        assert.deepEqual(runs[0].units, units);
        assert.notEqual(runs[0].units, units);
        assert.deepEqual(splitDimRuns([], null), []);
    });

    it('Setでない値もnullと同じ', () => {
        const units = [unit('shape', 'a')];
        assert.equal(splitDimRuns(units, ['a'])[0].dimmed, false);
    });

    it('空のSetなら全部が薄くする並び1つ', () => {
        const units = [unit('shape', 'a'), unit('shape', 'b')];
        const runs = splitDimRuns(units, new Set());
        assert.equal(runs.length, 1);
        assert.equal(runs[0].dimmed, true);
        assert.equal(runs[0].units.length, 2);
    });

    it('描画順のまま同じ値が続く単位をまとめる', () => {
        const [A, B, C, D] = [unit('shape', 'a'), unit('shape', 'b'), unit('shape', 'c'), unit('shape', 'd')];
        const runs = splitDimRuns([A, B, C, D], new Set(['b']));
        assert.deepEqual(runs.map((r) => r.dimmed), [true, false, true]);
        assert.deepEqual(runs.map((r) => r.units.length), [1, 1, 2]);
        assert.equal(runs[0].units[0], A);
        assert.equal(runs[1].units[0], B);
        assert.equal(runs[2].units[0], C);
        assert.equal(runs[2].units[1], D);
    });

    it('さわっている単位が続けば1つの並びにまとまる', () => {
        const runs = splitDimRuns([unit('shape', 'a'), unit('shape', 'b'), unit('shape', 'c')], new Set(['a', 'b']));
        assert.deepEqual(runs.map((r) => r.dimmed), [false, true]);
        assert.equal(runs[0].units.length, 2);
    });

    it('group・clip・compoundは中の図形の1つがさわっていれば薄くしない', () => {
        for (const kind of ['group', 'clip', 'compound']) {
            const u = unit(kind, 'x', 'y', 'z');
            assert.equal(splitDimRuns([u], new Set(['y']))[0].dimmed, false);
            assert.equal(splitDimRuns([u], new Set(['q']))[0].dimmed, true);
        }
    });

    it('渡した配列を書き換えない', () => {
        const units = [unit('shape', 'a'), unit('shape', 'b')];
        const copy = [...units];
        splitDimRuns(units, new Set(['a']));
        assert.deepEqual(units, copy);
        assert.equal(units[0], copy[0]);
    });
});
