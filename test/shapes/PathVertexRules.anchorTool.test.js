/**
 * 責務: 点のツールが効く図形の判定（PathVertexRules.isAnchorToolShape）を、公開APIのみを通して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isAnchorToolShape } from '../../js/shapes/PathVertexRules.js';
import { Path } from '../../js/shapes/Path.js';
import { Line } from '../../js/shapes/Line.js';
import { Rect } from '../../js/shapes/Rect.js';
import { Ellipse } from '../../js/shapes/Ellipse.js';

describe('isAnchorToolShape', () => {
    it('直線の図形・パスは真', () => {
        assert.equal(isAnchorToolShape(new Line(0, 0, 10, 0)), true);
        assert.equal(isAnchorToolShape(new Path([{ x: 0, y: 0 }, { x: 5, y: 5 }])), true);
    });

    it('四角・円・弧は偽', () => {
        assert.equal(isAnchorToolShape(new Rect(0, 0, 10, 10)), false);
        assert.equal(isAnchorToolShape(new Ellipse(0, 0, 10, 10)), false);
        assert.equal(isAnchorToolShape(new Ellipse(0, 0, 10, 10, 'arc')), false);
    });
});
