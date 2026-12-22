/**
 * 責務: 線の端・角の値の判定・既定値の解決・データのキーの出し方・端と角が効く図形の判定を、公開APIのみを通して検証する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    STROKE_CAP,
    STROKE_JOIN,
    isStrokeCap,
    isStrokeJoin,
    resolveStrokeCap,
    resolveStrokeJoin,
    strokeCapJoinEntry,
    resolveStrokeCapJoinUse
} from '../../../js/common/shapes/StrokeCapJoin.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Path, SEGMENT_KIND_LINE } from '../../../js/common/shapes/Path.js';
import { Line } from '../../../js/common/shapes/Line.js';

const BAD_VALUES = ['Round', '', null, undefined, 1, 0, {}, []];

test('isStrokeCap: 3つの値は真、それ以外は偽', () => {
    for (const value of ['butt', 'round', 'square']) {
        assert.equal(isStrokeCap(value), true);
    }
    for (const value of [...BAD_VALUES, 'miter', 'bevel']) {
        assert.equal(isStrokeCap(value), false);
    }
});

test('isStrokeJoin: 3つの値は真、それ以外は偽', () => {
    for (const value of ['miter', 'round', 'bevel']) {
        assert.equal(isStrokeJoin(value), true);
    }
    for (const value of [...BAD_VALUES, 'butt', 'square']) {
        assert.equal(isStrokeJoin(value), false);
    }
});

test('定数は凍結され、値がCanvasの文字列と同じ', () => {
    assert.equal(Object.isFrozen(STROKE_CAP), true);
    assert.equal(Object.isFrozen(STROKE_JOIN), true);
    assert.deepEqual(Object.values(STROKE_CAP), ['butt', 'round', 'square']);
    assert.deepEqual(Object.values(STROKE_JOIN), ['miter', 'round', 'bevel']);
});

test('resolveStrokeCap・resolveStrokeJoin: 受理する値はそのまま、不正な値は初期値', () => {
    for (const value of ['butt', 'round', 'square']) {
        assert.equal(resolveStrokeCap(value), value);
    }
    for (const value of ['miter', 'round', 'bevel']) {
        assert.equal(resolveStrokeJoin(value), value);
    }
    for (const value of [...BAD_VALUES, 'miter']) {
        assert.equal(resolveStrokeCap(value), 'butt');
    }
    for (const value of [...BAD_VALUES, 'square']) {
        assert.equal(resolveStrokeJoin(value), 'miter');
    }
});

test('strokeCapJoinEntry: 初期値・不正な値・キーなしは空', () => {
    assert.deepEqual(strokeCapJoinEntry({}), {});
    assert.deepEqual(strokeCapJoinEntry({ strokeCap: 'butt', strokeJoin: 'miter' }), {});
    assert.deepEqual(strokeCapJoinEntry({ strokeCap: 'x', strokeJoin: null }), {});
});

test('strokeCapJoinEntry: 非初期値はキーあり、並びは端・角、呼ぶたびに新しいオブジェクト', () => {
    assert.deepEqual(strokeCapJoinEntry({ strokeCap: 'round' }), { strokeCap: 'round' });
    assert.deepEqual(strokeCapJoinEntry({ strokeJoin: 'bevel' }), { strokeJoin: 'bevel' });
    const both = strokeCapJoinEntry({ strokeJoin: 'round', strokeCap: 'square' });
    assert.deepEqual(Object.keys(both), ['strokeCap', 'strokeJoin']);
    const source = { strokeCap: 'round' };
    assert.notEqual(strokeCapJoinEntry(source), strokeCapJoinEntry(source));
});

test('resolveStrokeCapJoinUse: 図形ごとの判定', () => {
    const pts2 = [{ x: 0, y: 0 }, { x: 10, y: 0 }];
    const pts3 = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
    const use = (shape) => resolveStrokeCapJoinUse(shape);

    assert.deepEqual(use(new Rect(0, 0, 10, 10)), { cap: false, join: true });
    assert.deepEqual(use(new Ellipse(0, 0, 10, 10, 'circle')), { cap: false, join: false });
    assert.deepEqual(use(new Ellipse(0, 0, 10, 10, 'arc')), { cap: true, join: false });
    assert.deepEqual(use(new Line(0, 0, 10, 10)), { cap: true, join: false });
    assert.deepEqual(use(new Path(pts2, false, '#000000', 2, null, [{ kind: 'bezier', control1: { x: 10 / 3, y: 0 }, control2: { x: 20 / 3, y: 0 } }])), { cap: true, join: false });
    assert.deepEqual(use(new Path(pts2, false, '#000000', 2, null, SEGMENT_KIND_LINE)), { cap: true, join: false });
    assert.deepEqual(use(new Path(pts3, false, '#000000', 2, null, SEGMENT_KIND_LINE)), { cap: true, join: true });
    assert.deepEqual(use(new Path(pts3, false, '#000000', 2, null, [
        { kind: 'bezier', control1: { x: 10 / 3, y: 0 }, control2: { x: 25 / 3, y: -5 / 3 } },
        { kind: 'bezier', control1: { x: 35 / 3, y: 5 / 3 }, control2: { x: 10, y: 20 / 3 } },
    ])), { cap: true, join: true });
    assert.deepEqual(use(new Path(pts3, true, '#000000', 2, null, SEGMENT_KIND_LINE)), { cap: false, join: true });
});
