/**
 * 責務: ShapeFactoryの種別一覧（SHAPE_TYPES）・生成（create）・図形データからの復元の振り分け（fromJSON）を、
 * 公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ShapeFactory, SHAPE_TYPES } from '../../js/core/ShapeFactory.js';
import { Path } from '../../js/shapes/Path.js';

/**
 * 正常なパスの図形データを新しく作る。
 * @param {boolean} closed - 閉じたパスにするか
 * @returns {Object} パスの図形データ（idを入れたtoJSON()の戻り値）
 */
function makePathData(closed) {
    const path = new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }], closed, '#ff0000', 3);
    path.id = 'path-1';
    return path.toJSON();
}

describe('SHAPE_TYPES', () => {
    it('5種・従来の並びで、pathを含まない', () => {
        assert.deepEqual([...SHAPE_TYPES], ['line', 'curve', 'arc', 'rect', 'circle']);
        assert.equal(SHAPE_TYPES.includes('path'), false);
    });

    it('凍結されている', () => {
        assert.equal(Object.isFrozen(SHAPE_TYPES), true);
    });
});

describe('ShapeFactory.create', () => {
    it('curve以外のSHAPE_TYPESの各種別でtypeが一致する図形を返す', () => {
        for (const type of SHAPE_TYPES.filter((t) => t !== 'curve')) {
            const shape = ShapeFactory.create(type, 0, 0, 10, 10);
            assert.equal(shape.type, type);
        }
    });

    it("curveは頂点2つ・'bezier'の区間1つの開いたPath（引っ張る点は2点を結ぶ線分を3等分する点）を返す", () => {
        const shape = ShapeFactory.create('curve', 0, 0, 30, 60);
        assert.ok(shape instanceof Path);
        assert.equal(shape.type, 'path');
        assert.equal(shape.closed, false);
        assert.deepEqual(shape.toJSON().points, [{ x: 0, y: 0 }, { x: 30, y: 60 }]);
        assert.deepEqual(shape.segments, [{ kind: 'bezier', control1: { x: 10, y: 20 }, control2: { x: 20, y: 40 } }]);
    });

    it('pathは作れず、未知の種別と同じ形のErrorをthrowする', () => {
        assert.throws(
            () => ShapeFactory.create('path', 0, 0, 10, 10),
            { name: 'Error', message: 'ShapeFactory: unknown shape type "path"' }
        );
        assert.throws(
            () => ShapeFactory.create('triangle', 0, 0, 10, 10),
            { name: 'Error', message: 'ShapeFactory: unknown shape type "triangle"' }
        );
    });
});

describe('ShapeFactory.fromJSON', () => {
    it("curveの図形データは作業データでは読めない種別としてErrorになる（未知の種別とは文が違う）", () => {
        const data = { type: 'curve', points: [{ x: 0, y: 0 }, { x: 50, y: 40 }, { x: 100, y: 40 }], strokeColor: '#000000', strokeWidth: 1, fillColor: null };
        assert.throws(
            () => ShapeFactory.fromJSON(data),
            { name: 'Error', message: 'ShapeFactory.fromJSON: 作業データでは読めない図形種別です: curve' }
        );
    });

    it('開いたパスの図形データからPathを復元する', () => {
        const data = makePathData(false);
        const shape = ShapeFactory.fromJSON(data);
        assert.ok(shape instanceof Path);
        assert.deepEqual(shape.toJSON(), data);
    });

    it('閉じたパスの図形データからPathを復元する', () => {
        const data = makePathData(true);
        const shape = ShapeFactory.fromJSON(data);
        assert.ok(shape instanceof Path);
        assert.deepEqual(shape.toJSON(), data);
    });

    it('不正なパスの図形データではPath.fromJSONのErrorがそのまま伝わる', () => {
        const data = makePathData(false);
        data.closed = 1;
        assert.throws(
            () => ShapeFactory.fromJSON(data),
            { name: 'Error', message: 'Path.fromJSON: closedが真偽値ではありません' }
        );
    });

    it('オブジェクトでない入力・未知の種別は従来どおりのエラー文', () => {
        assert.throws(
            () => ShapeFactory.fromJSON(null),
            { name: 'Error', message: 'ShapeFactory.fromJSON: 図形データがオブジェクトではありません' }
        );
        assert.throws(
            () => ShapeFactory.fromJSON({ type: 'triangle' }),
            { name: 'Error', message: 'ShapeFactory.fromJSON: 未知の図形種別です: triangle' }
        );
    });
});

describe('ShapeFactory.getTypeLabel', () => {
    it('6種それぞれの呼び名を返す', () => {
        assert.equal(ShapeFactory.getTypeLabel('line'), '直線');
        assert.equal(ShapeFactory.getTypeLabel('curve'), '曲線');
        assert.equal(ShapeFactory.getTypeLabel('arc'), '弧');
        assert.equal(ShapeFactory.getTypeLabel('rect'), '矩形');
        assert.equal(ShapeFactory.getTypeLabel('circle'), '円');
        assert.equal(ShapeFactory.getTypeLabel('path'), 'パス');
    });

    it('未知の種別・不正な値は例外にせず「図形」を返す', () => {
        assert.equal(ShapeFactory.getTypeLabel('unknown'), '図形');
        assert.equal(ShapeFactory.getTypeLabel('toString'), '図形');
        assert.equal(ShapeFactory.getTypeLabel('__proto__'), '図形');
        assert.equal(ShapeFactory.getTypeLabel(undefined), '図形');
        assert.equal(ShapeFactory.getTypeLabel(null), '図形');
    });
});
