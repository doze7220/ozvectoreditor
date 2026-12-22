/**
 * 責務：UnexportedMarkRules（書き出していない変更の印の規則）の公開APIを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    resolveOpenCanvasMark,
    resolveCreatedCanvasMark,
    resolveExportedMark,
    readUnexportedCanvasIds,
    listUnexportedCanvases
} from '../../../js/common/edit/UnexportedMarkRules.js';

describe('resolveOpenCanvasMark', () => {
    it('基準が null なら印あり', () => {
        assert.equal(resolveOpenCanvasMark({ baselineToken: null, currentToken: 3 }), true);
    });
    it('基準と同じなら印なし、違えば印あり', () => {
        assert.equal(resolveOpenCanvasMark({ baselineToken: 3, currentToken: 3 }), false);
        assert.equal(resolveOpenCanvasMark({ baselineToken: 3, currentToken: 4 }), true);
    });
});

describe('resolveCreatedCanvasMark', () => {
    it('fileCanvasName が null なら印あり', () => {
        assert.equal(resolveCreatedCanvasMark({ createdName: '無題 1', fileCanvasName: null }), true);
    });
    it('同じ名前なら印なし、違う名前なら印あり', () => {
        assert.equal(resolveCreatedCanvasMark({ createdName: 'a', fileCanvasName: 'a' }), false);
        assert.equal(resolveCreatedCanvasMark({ createdName: 'a 2', fileCanvasName: 'a' }), true);
    });
});

describe('resolveExportedMark', () => {
    const point = { canvasId: 'c1', historyToken: 5 };
    it('開いていて書き出した時点と同じキャンバス：今の状態が同じなら印なし', () => {
        assert.deepEqual(
            resolveExportedMark({ canvasId: 'c1', openCanvasId: 'c1', point, currentToken: 5 }),
            { action: 'setOpen', baselineToken: 5, unexported: false }
        );
    });
    it('開いていて書き出した時点と同じキャンバス：違えば印あり（基準は書き出した時点）', () => {
        assert.deepEqual(
            resolveExportedMark({ canvasId: 'c1', openCanvasId: 'c1', point, currentToken: 7 }),
            { action: 'setOpen', baselineToken: 5, unexported: true }
        );
    });
    it('開いていなくて書き出した時点でも違う：clear（null が絡んでも）', () => {
        assert.deepEqual(resolveExportedMark({ canvasId: 'c2', openCanvasId: 'c1', point, currentToken: 5 }), { action: 'clear' });
        assert.deepEqual(resolveExportedMark({ canvasId: 'c2', openCanvasId: null, point, currentToken: 5 }), { action: 'clear' });
        assert.deepEqual(
            resolveExportedMark({ canvasId: 'c2', openCanvasId: null, point: { canvasId: null, historyToken: 1 }, currentToken: 1 }),
            { action: 'clear' }
        );
    });
    it('開いているが書き出した時点のキャンバスと違う：keep', () => {
        assert.deepEqual(resolveExportedMark({ canvasId: 'c2', openCanvasId: 'c2', point, currentToken: 5 }), { action: 'keep' });
    });
    it('書き出した時点のキャンバスだが今は開いていない：keep', () => {
        assert.deepEqual(resolveExportedMark({ canvasId: 'c1', openCanvasId: 'c2', point, currentToken: 5 }), { action: 'keep' });
        assert.deepEqual(resolveExportedMark({ canvasId: 'c1', openCanvasId: null, point, currentToken: 5 }), { action: 'keep' });
    });
    it('引数を書き換えない', () => {
        const input = { canvasId: 'c1', openCanvasId: 'c1', point: { canvasId: 'c1', historyToken: 5 }, currentToken: 6 };
        const copy = JSON.parse(JSON.stringify(input));
        resolveExportedMark(input);
        assert.deepEqual(input, copy);
    });
});

describe('readUnexportedCanvasIds', () => {
    it('配列でなければ空', () => {
        assert.equal(readUnexportedCanvasIds(null, ['a']).size, 0);
        assert.equal(readUnexportedCanvasIds('a', ['a']).size, 0);
        assert.equal(readUnexportedCanvasIds({ 0: 'a' }, ['a']).size, 0);
    });
    it('文字列で記録にある識別子だけを残す', () => {
        const raw = ['a', 1, null, 'x', 'b'];
        const result = readUnexportedCanvasIds(raw, ['a', 'b', 'c']);
        assert.deepEqual([...result].sort(), ['a', 'b']);
        assert.deepEqual(raw, ['a', 1, null, 'x', 'b']);
    });
});

describe('listUnexportedCanvases', () => {
    const tree = {
        projects: [{ id: 'p2', name: 'B' }, { id: 'p1', name: 'A' }],
        folders: [
            { id: 'f1', name: 'zeta', parentId: 'p1' },
            { id: 'f2', name: 'inner', parentId: 'f1' }
        ],
        canvasParents: { c1: 'p1', c2: 'f1', c3: 'f2', c4: 'p2', c5: 'p1' }
    };
    const canvases = [
        { id: 'c1', name: 'one' },
        { id: 'c2', name: 'two' },
        { id: 'c3', name: 'three' },
        { id: 'c4', name: 'four' },
        { id: 'c5', name: 'five' }
    ];
    it('プロジェクトの名前順 → 全部を開いた並びで、印のあるものだけを返す', () => {
        const result = listUnexportedCanvases({ tree, canvases, unexportedIds: ['c4', 'c3', 'c1', 'c2'] });
        assert.deepEqual(result, [
            { projectName: 'A', canvasName: 'three' },
            { projectName: 'A', canvasName: 'two' },
            { projectName: 'A', canvasName: 'one' },
            { projectName: 'B', canvasName: 'four' }
        ]);
    });
    it('印の無いキャンバス・フォルダは出ない。印が無ければ空', () => {
        assert.deepEqual(listUnexportedCanvases({ tree, canvases, unexportedIds: ['c5'] }), [{ projectName: 'A', canvasName: 'five' }]);
        assert.deepEqual(listUnexportedCanvases({ tree, canvases, unexportedIds: [] }), []);
        assert.deepEqual(listUnexportedCanvases({ tree, canvases, unexportedIds: ['f1', 'p1'] }), []);
    });
    it('引数を書き換えない', () => {
        const treeCopy = JSON.parse(JSON.stringify(tree));
        const canvasesCopy = JSON.parse(JSON.stringify(canvases));
        listUnexportedCanvases({ tree, canvases, unexportedIds: ['c1'] });
        assert.deepEqual(tree, treeCopy);
        assert.deepEqual(canvases, canvasesCopy);
    });
});
