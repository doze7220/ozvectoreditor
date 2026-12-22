/**
 * 責務：VertexTargetRules（頂点の選択から図形と頂点の番号の組を集める規則）の公開APIを検証する。
 * 図形は実物の`Path`・`Line`・`Ellipse`（曲線の例は頂点2つ・`'bezier'`の区間1つのパス）で作る。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { collectVertexTargets } from '../../../js/vector/core/VertexTargetRules.js';
import { OperationMode } from '../../../js/common/core/InputModes.js';
import { Path } from '../../../js/common/shapes/Path.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';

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
 * idを付けた図形を作る補助。
 * @param {Object} shape 図形
 * @param {string} id 図形id
 * @returns {Object} idを付けた図形
 */
function withId(shape, id) {
    shape.id = id;
    return shape;
}

/**
 * テスト用の図形一式を作る。
 * @returns {{ path: Path, line: Line, curve: Path, circle: Ellipse, shapes: Object[] }} 図形
 */
function makeShapes() {
    const path = withId(new Path([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], false), 'P');
    const line = withId(new Line(0, 0, 5, 5), 'L');
    const curve = withId(makeBezierLine(0, 0, 10, 0), 'C');
    const circle = withId(new Ellipse(0, 0, 10, 10, 'circle'), 'E');
    return { path, line, curve, circle, shapes: [path, line, curve, circle] };
}

describe('collectVertexTargets', () => {
    it('VERTEXでは頂点の選択の順に { shape, vertexIndex } が並ぶ', () => {
        const { path, line, curve, shapes } = makeShapes();
        const selected = [
            { shapeId: 'C', handle: 'vertex-1' },
            { shapeId: 'P', handle: 'vertex-2' },
            { shapeId: 'L', handle: 'end' },
            { shapeId: 'P', handle: 'vertex-0' }
        ];
        const result = collectVertexTargets(OperationMode.VERTEX, [], selected, shapes);
        assert.equal(result.length, 4);
        assert.deepEqual(result.map((t) => t.vertexIndex), [1, 2, 1, 0]);
        assert.equal(result[0].shape, curve);
        assert.equal(result[1].shape, path);
        assert.equal(result[2].shape, line);
        assert.equal(result[3].shape, path);
    });

    it('SELECT・CREATE・PANでは空', () => {
        const { shapes } = makeShapes();
        const selected = [{ shapeId: 'P', handle: 'vertex-0' }];
        for (const mode of [OperationMode.SELECT, OperationMode.CREATE, OperationMode.PAN]) {
            assert.deepEqual(collectVertexTargets(mode, ['P'], selected, shapes), []);
        }
    });

    it('VERTEXで頂点の選択が空なら空', () => {
        const { shapes } = makeShapes();
        assert.deepEqual(collectVertexTargets(OperationMode.VERTEX, ['P'], [], shapes), []);
    });

    it('図形が無い組・番号が null の組（円のハンドル名・知らない名前）は飛ばす', () => {
        const { path, shapes } = makeShapes();
        const selected = [
            { shapeId: 'none', handle: 'vertex-0' },
            { shapeId: 'E', handle: 'start' },
            { shapeId: 'P', handle: 'unknown' },
            { shapeId: 'P', handle: 'vertex-1' }
        ];
        const result = collectVertexTargets(OperationMode.VERTEX, [], selected, shapes);
        assert.equal(result.length, 1);
        assert.equal(result[0].shape, path);
        assert.equal(result[0].vertexIndex, 1);
    });

    it('同じ組が2回あれば2回並ぶ', () => {
        const { shapes } = makeShapes();
        const selected = [{ shapeId: 'P', handle: 'vertex-1' }, { shapeId: 'P', handle: 'vertex-1' }];
        const result = collectVertexTargets(OperationMode.VERTEX, [], selected, shapes);
        assert.deepEqual(result.map((t) => t.vertexIndex), [1, 1]);
    });

    it('引数の配列を書き換えない', () => {
        const { shapes } = makeShapes();
        const selected = [{ shapeId: 'P', handle: 'vertex-1' }, { shapeId: 'L', handle: 'start' }];
        const ids = ['P'];
        const selectedCopy = JSON.parse(JSON.stringify(selected));
        const shapesCopy = [...shapes];
        collectVertexTargets(OperationMode.VERTEX, ids, selected, shapes);
        assert.deepEqual(selected, selectedCopy);
        assert.deepEqual(ids, ['P']);
        assert.deepEqual(shapes, shapesCopy);
    });
});
