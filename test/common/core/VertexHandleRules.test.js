/**
 * 責務: VertexHandleRules（頂点のハンドルの一覧、ハンドル名が頂点のハンドルかの判定、
 * 範囲に入る頂点を集めること、選んでいる頂点の範囲を求めること、線を引いている途中の点の一覧）の振る舞いを実物の図形クラスで検証する。
 */
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { collectDrawnLineHandles, collectVertexHandles, collectVertexHandlesInRect, computeVertexHandlesBounds, isVertexHandle } from '../../../js/common/core/VertexHandleRules.js';
import { OperationMode } from '../../../js/common/core/InputModes.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Path } from '../../../js/common/shapes/Path.js';

/**
 * 2点を結ぶ開いたパス（頂点2つ・`'bezier'`の区間1つ）を作る。引っ張る点は始点→終点を3等分する点（曲線の図形の例だった形と同じ）。
 * @param {number} x1 - 始点X
 * @param {number} y1 - 始点Y
 * @param {number} x2 - 終点X
 * @param {number} y2 - 終点Y
 * @param {string|null} [strokeColor='#000000'] - 線の色
 * @param {number} [strokeWidth=2] - 線の太さ
 * @param {string|null} [fillColor=null] - 塗りの色
 * @returns {Path} 開いたパス
 */
function makeBezierLine(x1, y1, x2, y2, strokeColor = '#000000', strokeWidth = 2, fillColor = null) {
    const segment = {
        kind: 'bezier',
        control1: { x: x1 + (x2 - x1) / 3, y: y1 + (y2 - y1) / 3 },
        control2: { x: x1 + (x2 - x1) * 2 / 3, y: y1 + (y2 - y1) * 2 / 3 },
    };
    return new Path([{ x: x1, y: y1 }, { x: x2, y: y2 }], false, strokeColor, strokeWidth, fillColor, [segment]);
}

/**
 * idを付けた図形を返す。
 * @param {Object} shape 図形
 * @param {string} id 図形id
 * @returns {Object} 同じ図形
 */
function withId(shape, id) {
    shape.id = id;
    return shape;
}

describe('collectVertexHandles', () => {
    const line = withId(new Line(0, 0, 10, 20), 'l');
    const curve = withId(makeBezierLine(0, 0, 10, 20), 'c');
    const rect = withId(new Rect(0, 0, 10, 20), 'r');
    const circle = withId(new Ellipse(0, 0, 10, 20), 'e');
    const path = withId(new Path([{ x: 0, y: 0 }, { x: 5, y: 5 }, { x: 9, y: 1 }]), 'p');
    const shapes = [line, curve, rect, circle, path];
    const all = ['l', 'c', 'r', 'e', 'p'];

    test('頂点の選択・作成モード以外は空配列', () => {
        assert.deepEqual(collectVertexHandles(OperationMode.SELECT, shapes, all, []), []);
        assert.deepEqual(collectVertexHandles(OperationMode.PAN, shapes, all, []), []);
        assert.deepEqual(collectVertexHandles(OperationMode.GRADIENT, shapes, all, []), []);
    });

    test('作成モードは頂点の選択モードと同じ一覧（頂点の選択を渡さなければselectedは偽）', () => {
        const create = collectVertexHandles(OperationMode.CREATE, shapes, all, []);
        assert.deepEqual(create, collectVertexHandles(OperationMode.VERTEX, shapes, all, []));
        assert.ok(create.length > 0);
        for (const entry of create) for (const h of entry.handles) assert.equal(h.selected, false);
    });

    test('5種別の一覧と位置（円・弧は含まれない）、描画順', () => {
        const result = collectVertexHandles(OperationMode.VERTEX, shapes, all, []);
        assert.deepEqual(result.map((r) => r.shapeId), ['l', 'c', 'r', 'p']);
        for (const entry of result) {
            const shape = shapes.find((s) => s.id === entry.shapeId);
            const names = shape.getVertexHandleNames();
            assert.equal(entry.handles.length, names.length);
            entry.handles.forEach((h, i) => {
                const pos = shape.getHandlePosition(names[i]);
                assert.deepEqual({ x: h.x, y: h.y }, { x: pos.x, y: pos.y });
                assert.equal(h.selected, false);
            });
        }
        assert.equal(result.find((r) => r.shapeId === 'p').handles.length, 3);
    });

    test('選択中でない図形は含まれない', () => {
        const result = collectVertexHandles(OperationMode.VERTEX, shapes, ['r'], []);
        assert.deepEqual(result.map((r) => r.shapeId), ['r']);
    });

    test('selectedは同じ組だけに付く', () => {
        const result = collectVertexHandles(OperationMode.VERTEX, shapes, ['l', 'r'], [{ shapeId: 'l', handle: 'end' }, { shapeId: 'x', handle: 'start' }]);
        assert.deepEqual(result[0].handles.map((h) => h.selected), [false, true]);
        assert.deepEqual(result[1].handles.map((h) => h.selected), [false, false, false, false]);
    });

    test('引数を書き換えない', () => {
        const ids = ['l'];
        const sel = [{ shapeId: 'l', handle: 'start' }];
        const list = [line];
        const before = JSON.stringify([ids, sel, list.map((s) => s.toJSON())]);
        collectVertexHandles(OperationMode.VERTEX, list, ids, sel);
        assert.equal(JSON.stringify([ids, sel, list.map((s) => s.toJSON())]), before);
    });
});

describe('collectDrawnLineHandles', () => {
    const source = withId(new Path([{ x: 0, y: 0 }, { x: 5, y: 5 }, { x: 9, y: 1 }]), 'src');
    const draft = new Path([{ x: 100, y: 100 }, { x: 110, y: 100 }, { x: 120, y: 100 }]);
    const names = ['vertex-0', 'vertex-1'];

    test('元の線の全部の点の後に作成途中の線の打った点（shapeIdはnull・selectedは偽）', () => {
        const result = collectDrawnLineHandles([source], draft, 'src', names);
        assert.equal(result.length, 2);
        assert.equal(result[0].shapeId, 'src');
        assert.equal(result[0].handles.length, 3);
        assert.equal(result[1].shapeId, null);
        assert.deepEqual(result[1].handles, [
            { x: 100, y: 100, selected: false },
            { x: 110, y: 100, selected: false },
        ]);
        for (const h of result[0].handles) assert.equal(h.selected, false);
    });

    test('元の線なし（null）は作成途中の線だけ', () => {
        const result = collectDrawnLineHandles([source], draft, null, names);
        assert.deepEqual(result.map((r) => r.shapeId), [null]);
    });

    test('sourceShapeIdがshapesに無いときは作成途中の線だけ', () => {
        const result = collectDrawnLineHandles([source], draft, 'none', names);
        assert.deepEqual(result.map((r) => r.shapeId), [null]);
    });

    test('draftがnullなら元の線だけ', () => {
        const result = collectDrawnLineHandles([source], null, 'src', names);
        assert.deepEqual(result.map((r) => r.shapeId), ['src']);
    });

    test('名前が空・draftもnullなら空配列', () => {
        assert.deepEqual(collectDrawnLineHandles([source], null, null, []), []);
        assert.deepEqual(collectDrawnLineHandles([source], draft, null, []), []);
    });

    test('位置がnullになる名前は飛ばす', () => {
        const result = collectDrawnLineHandles([], draft, null, ['vertex-0', 'vertex-99']);
        assert.equal(result.length, 1);
        assert.equal(result[0].handles.length, 1);
    });

    test('引数を書き換えない', () => {
        const nameList = ['vertex-0'];
        const before = JSON.stringify([[source.toJSON()], draft.toJSON(), nameList]);
        collectDrawnLineHandles([source], draft, 'src', nameList);
        assert.equal(JSON.stringify([[source.toJSON()], draft.toJSON(), nameList]), before);
    });
});

describe('isVertexHandle', () => {
    const line = new Line(0, 0, 10, 20);
    test('頂点のハンドルは真、moveと未知の名前は偽', () => {
        assert.equal(isVertexHandle(line, 'start'), true);
        assert.equal(isVertexHandle(line, 'move'), false);
        assert.equal(isVertexHandle(line, 'unknown'), false);
    });
    test('円は常に偽', () => {
        assert.equal(isVertexHandle(new Ellipse(0, 0, 10, 20), 'right'), false);
    });
    test('shapeがnull・undefined・一覧を持たないときも例外なく偽', () => {
        assert.equal(isVertexHandle(null, 'start'), false);
        assert.equal(isVertexHandle(undefined, 'start'), false);
        assert.equal(isVertexHandle({}, 'start'), false);
    });
});

describe('collectVertexHandlesInRect', () => {
    const line = withId(new Line(0, 0, 10, 20), 'l');
    const curve = withId(makeBezierLine(100, 100, 110, 120), 'c');
    const rect = withId(new Rect(0, 0, 10, 20), 'r');
    const circle = withId(new Ellipse(0, 0, 10, 20), 'e');
    const path = withId(new Path([{ x: 0, y: 0 }, { x: 5, y: 5 }, { x: 9, y: 1 }]), 'p');
    const shapes = [line, curve, rect, circle, path];
    const all = ['l', 'c', 'r', 'e', 'p'];

    test('矩形に全部入れば全頂点が入る（円は0件）。並びは図形の並び→ハンドル名の順', () => {
        const result = collectVertexHandlesInRect(shapes, ['l', 'e', 'p'], -1, -1, 50, 50);
        const expected = [];
        for (const s of [line, path]) {
            for (const name of s.getVertexHandleNames()) expected.push({ shapeId: s.id, handle: name });
        }
        assert.deepEqual(result, expected);
    });

    test('一部だけ入る', () => {
        const result = collectVertexHandlesInRect([line], ['l'], -1, -1, 5, 5);
        assert.deepEqual(result, [{ shapeId: 'l', handle: 'start' }]);
    });

    test('どれも入らなければ空配列', () => {
        assert.deepEqual(collectVertexHandlesInRect(shapes, all, 500, 500, 600, 600), []);
    });

    test('曲線・矩形・パスの頂点が入る', () => {
        const result = collectVertexHandlesInRect(shapes, all, 99, 99, 111, 121);
        assert.deepEqual(result.map((r) => r.shapeId).filter((v, i, a) => a.indexOf(v) === i), ['c']);
        const rectResult = collectVertexHandlesInRect([rect], ['r'], -1, -1, 11, 21);
        assert.equal(rectResult.length, rect.getVertexHandleNames().length);
        const pathResult = collectVertexHandlesInRect([path], ['p'], 4, 4, 6, 6);
        assert.equal(pathResult.length, 1);
        assert.equal(pathResult[0].shapeId, 'p');
    });

    test('円は0件', () => {
        assert.deepEqual(collectVertexHandlesInRect([circle], ['e'], -100, -100, 100, 100), []);
    });

    test('弧は0件', () => {
        const arc = withId(new Ellipse(0, 0, 10, 20, 'arc'), 'a');
        assert.deepEqual(collectVertexHandlesInRect([arc], ['a'], -100, -100, 100, 100), []);
    });

    test('選択中でない図形は対象外', () => {
        const result = collectVertexHandlesInRect(shapes, ['l'], -1, -1, 50, 50);
        assert.deepEqual([...new Set(result.map((r) => r.shapeId))], ['l']);
    });

    test('境界の上の頂点は入る', () => {
        const result = collectVertexHandlesInRect([line], ['l'], 0, 0, 10, 20);
        assert.deepEqual(result, [{ shapeId: 'l', handle: 'start' }, { shapeId: 'l', handle: 'end' }]);
    });

    test('面積0の矩形（1点）は、その点にある頂点だけが入る', () => {
        const result = collectVertexHandlesInRect([line], ['l'], 10, 20, 10, 20);
        assert.deepEqual(result, [{ shapeId: 'l', handle: 'end' }]);
    });

    test('毎回新しい配列を返し、引数を書き換えない', () => {
        const ids = ['l'];
        const list = [line];
        const before = JSON.stringify([ids, list.map((s) => s.toJSON())]);
        const a = collectVertexHandlesInRect(list, ids, -1, -1, 50, 50);
        const b = collectVertexHandlesInRect(list, ids, -1, -1, 50, 50);
        assert.notEqual(a, b);
        assert.equal(JSON.stringify([ids, list.map((s) => s.toJSON())]), before);
    });
});

describe('computeVertexHandlesBounds', () => {
    const line = withId(new Line(0, 0, 10, 20), 'l');
    const rect = withId(new Rect(30, 40, 50, 70), 'r');
    const circle = withId(new Ellipse(0, 0, 10, 20), 'e');
    const shapes = [line, rect, circle];

    test('頂点1つは最小と最大が同じ値', () => {
        const pos = line.getHandlePosition('end');
        assert.deepEqual(
            computeVertexHandlesBounds(shapes, [{ shapeId: 'l', handle: 'end' }]),
            { minX: pos.x, minY: pos.y, maxX: pos.x, maxY: pos.y }
        );
    });

    test('同じ図形の複数の頂点', () => {
        const a = line.getHandlePosition('start');
        const b = line.getHandlePosition('end');
        assert.deepEqual(
            computeVertexHandlesBounds(shapes, [{ shapeId: 'l', handle: 'start' }, { shapeId: 'l', handle: 'end' }]),
            { minX: Math.min(a.x, b.x), minY: Math.min(a.y, b.y), maxX: Math.max(a.x, b.x), maxY: Math.max(a.y, b.y) }
        );
    });

    test('複数の図形にまたがる頂点', () => {
        const a = line.getHandlePosition('start');
        const names = rect.getVertexHandleNames();
        const b = rect.getHandlePosition(names[0]);
        const result = computeVertexHandlesBounds(shapes, [
            { shapeId: 'l', handle: 'start' },
            { shapeId: 'r', handle: names[0] }
        ]);
        assert.deepEqual(result, {
            minX: Math.min(a.x, b.x), minY: Math.min(a.y, b.y), maxX: Math.max(a.x, b.x), maxY: Math.max(a.y, b.y)
        });
    });

    test('存在しない図形のidは飛ばす', () => {
        const pos = line.getHandlePosition('end');
        assert.deepEqual(
            computeVertexHandlesBounds(shapes, [{ shapeId: 'none', handle: 'end' }, { shapeId: 'l', handle: 'end' }]),
            { minX: pos.x, minY: pos.y, maxX: pos.x, maxY: pos.y }
        );
    });

    test('未知のハンドル名は飛ばす。全部そうなら null', () => {
        const pos = line.getHandlePosition('end');
        assert.deepEqual(
            computeVertexHandlesBounds(shapes, [{ shapeId: 'l', handle: 'nope' }, { shapeId: 'l', handle: 'end' }]),
            { minX: pos.x, minY: pos.y, maxX: pos.x, maxY: pos.y }
        );
        assert.equal(computeVertexHandlesBounds(shapes, [{ shapeId: 'l', handle: 'nope' }]), null);
    });

    test('0件で null', () => {
        assert.equal(computeVertexHandlesBounds(shapes, []), null);
    });

    test('円・弧は getVertexHandleNames が空で、渡されたハンドル名の位置も求まらない（null）', () => {
        assert.deepEqual(circle.getVertexHandleNames(), []);
        assert.equal(computeVertexHandlesBounds(shapes, [{ shapeId: 'e', handle: 'right' }]), null);
    });

    test('引数を書き換えない', () => {
        const vertices = [{ shapeId: 'l', handle: 'start' }, { shapeId: 'r', handle: rect.getVertexHandleNames()[0] }];
        const verticesBefore = JSON.stringify(vertices);
        const before = JSON.stringify([shapes.map((s) => s.id), shapes.map((s) => s.toJSON())]);
        computeVertexHandlesBounds(shapes, vertices);
        assert.equal(JSON.stringify(vertices), verticesBefore);
        assert.equal(JSON.stringify([shapes.map((s) => s.id), shapes.map((s) => s.toJSON())]), before);
    });
});
