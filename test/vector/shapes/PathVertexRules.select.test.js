/**
 * 責務: PathVertexRules のうち、選んだ点の番号の読み替え（outlineVertexIndexOf）と選んでいる区間の判定（selectedSegmentIndexesOf）を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { outlineVertexIndexOf, selectedSegmentIndexesOf } from '../../../js/vector/shapes/PathVertexRules.js';
import { Path, SEGMENT_KIND_LINE } from '../../../js/common/shapes/Path.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';

/** 座標の点を作る。
 * @param {number} x - X座標
 * @param {number} y - Y座標
 * @returns {{x: number, y: number}} 点
 */
const P = (x, y) => ({ x, y });
/** 点4つの開いたパスを作る。
 * @returns {object} パス
 */
const openPath = () => new Path([P(0, 0), P(10, 0), P(20, 0), P(30, 0)], false, '#000000', 2, null, SEGMENT_KIND_LINE);
/** 点4つの閉じたパスを作る。
 * @returns {object} パス
 */
const closedPath = () => new Path([P(0, 0), P(10, 0), P(10, 10), P(0, 10)], true, '#000000', 2, null, SEGMENT_KIND_LINE);

describe('outlineVertexIndexOf', () => {
    it('直線・矩形・パスは同じ番号', () => {
        const line = new Line(0, 0, 10, 0).toJSON();
        assert.equal(outlineVertexIndexOf(line, 0), 0);
        assert.equal(outlineVertexIndexOf(line, 1), 1);
        const rect = new Rect(0, 0, 10, 10).toJSON();
        for (let i = 0; i < 4; i++) assert.equal(outlineVertexIndexOf(rect, i), i);
        const path = openPath().toJSON();
        for (let i = 0; i < 4; i++) assert.equal(outlineVertexIndexOf(path, i), i);
    });

    it('円・弧・読めない種類（版7以前の曲線の図形curve）・範囲外・整数でない値はnull', () => {
        assert.equal(outlineVertexIndexOf({ type: 'curve', points: [P(0, 0), P(1, 1), P(2, 0)] }, 0), null);
        assert.equal(outlineVertexIndexOf(new Ellipse(0, 0, 10, 10).toJSON(), 0), null);
        assert.equal(outlineVertexIndexOf({ type: 'arc', points: [P(0, 0), P(1, 1), P(2, 0)] }, 0), null);
        const path = openPath().toJSON();
        assert.equal(outlineVertexIndexOf(path, -1), null);
        assert.equal(outlineVertexIndexOf(path, 4), null);
        assert.equal(outlineVertexIndexOf(path, 1.5), null);
        assert.equal(outlineVertexIndexOf(path, NaN), null);
        assert.equal(outlineVertexIndexOf(path, '1'), null);
    });
});

describe('selectedSegmentIndexesOf', () => {
    it('開いたパス：隣り合う2点・3点続き・始点と終点だけは区間なし', () => {
        const data = openPath().toJSON();
        assert.deepEqual(selectedSegmentIndexesOf(data, [1, 2]), [1]);
        assert.deepEqual(selectedSegmentIndexesOf(data, [0, 1, 2]), [0, 1]);
        assert.deepEqual(selectedSegmentIndexesOf(data, [0, 3]), []);
        assert.deepEqual(selectedSegmentIndexesOf(data, [0, 2]), []);
        assert.deepEqual(selectedSegmentIndexesOf(data, []), []);
    });

    it('閉じたパス：最後の点と始点は最後の区間', () => {
        const data = closedPath().toJSON();
        assert.deepEqual(selectedSegmentIndexesOf(data, [3, 0]), [3]);
        assert.deepEqual(selectedSegmentIndexesOf(data, [0, 1, 2, 3]), [0, 1, 2, 3]);
    });

    it('矩形：隣り合う角は区間・対角だけは空・4つの角で4区間', () => {
        const data = new Rect(0, 0, 10, 10).toJSON();
        assert.deepEqual(selectedSegmentIndexesOf(data, [0, 1]), [0]);
        assert.deepEqual(selectedSegmentIndexesOf(data, [3, 0]), [3]);
        assert.deepEqual(selectedSegmentIndexesOf(data, [0, 2]), []);
        assert.deepEqual(selectedSegmentIndexesOf(data, [0, 1, 2, 3]), [0, 1, 2, 3]);
    });

    it('直線：両端で区間0', () => {
        const data = new Line(0, 0, 10, 0).toJSON();
        assert.deepEqual(selectedSegmentIndexesOf(data, [0, 1]), [0]);
        assert.deepEqual(selectedSegmentIndexesOf(data, [0]), []);
    });

    it('円・弧は空', () => {
        assert.deepEqual(selectedSegmentIndexesOf(new Ellipse(0, 0, 10, 10).toJSON(), [0, 1]), []);
        assert.deepEqual(selectedSegmentIndexesOf({ type: 'arc', points: [P(0, 0), P(1, 1), P(2, 0)] }, [0, 1, 2]), []);
    });

    it('同じ点の重複は1つ・Setも受け付ける・引数を書き換えない', () => {
        const data = openPath().toJSON();
        const before = JSON.stringify(data);
        const indexes = [1, 2, 2, 1];
        assert.deepEqual(selectedSegmentIndexesOf(data, indexes), [1]);
        assert.deepEqual(indexes, [1, 2, 2, 1]);
        assert.deepEqual(selectedSegmentIndexesOf(data, new Set([2, 3])), [2]);
        assert.equal(JSON.stringify(data), before);
    });
});
