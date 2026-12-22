/**
 * 責務: 線の端・角の受理する値の一覧について、正本（shapes/StrokeCapJoin.js）と別に持つ3か所
 * （SpriteSerializerのresolveElementStroke*・書き出したJSのstrokeOutline・StylePanelRulesのisStroke*）の一致を確かめる。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    STROKE_CAP,
    STROKE_JOIN,
    isStrokeCap as canonIsStrokeCap,
    isStrokeJoin as canonIsStrokeJoin,
    resolveStrokeCap,
    resolveStrokeJoin
} from '../../../js/common/shapes/StrokeCapJoin.js';
import { resolveElementStrokeCap, resolveElementStrokeJoin, SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { isStrokeCap, isStrokeJoin } from '../../../js/vector/edit/StylePanelRules.js';
import { Line } from '../../../js/common/shapes/Line.js';

const CAP_VALUES = Object.values(STROKE_CAP);
const JOIN_VALUES = Object.values(STROKE_JOIN);
const INVALID_VALUES = ['Round', 'Butt', 'MITER', '', null, undefined, 0, true, {}];

/**
 * 書き出したJSの`draw`が、1つの線の要素に設定した`lineCap`・`lineJoin`を返す。
 * @param {*} strokeCap - 要素の`strokeCap`（`undefined`ならキーを置かない）
 * @param {*} strokeJoin - 要素の`strokeJoin`（`undefined`ならキーを置かない）
 * @returns {Promise<{cap: *, join: *}>} 要素の線を描く前に最後に設定された`lineCap`・`lineJoin`
 */
async function exportedCapJoin(strokeCap, strokeJoin) {
    const data = SpriteSerializer.serialize([new Line(0, 0, 10, 10)]);
    const element = data.elements[0];
    delete element.strokeCap;
    delete element.strokeJoin;
    if (strokeCap !== undefined) {
        element.strokeCap = strokeCap;
    }
    if (strokeJoin !== undefined) {
        element.strokeJoin = strokeJoin;
    }
    const text = CodeExporter.toModuleText(data);
    const module = await import('data:text/javascript,' + encodeURIComponent(text));
    const log = [];
    const ctx = {};
    for (const name of ['beginPath', 'moveTo', 'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'ellipse', 'closePath', 'fill', 'stroke', 'save', 'restore', 'clip', 'rect', 'setLineDash']) {
        ctx[name] = (...args) => {
            log.push([name, ...args]);
        };
    }
    for (const name of ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit']) {
        Object.defineProperty(ctx, name, {
            set(value) {
                log.push([`set:${name}`, value]);
            },
            get() {
                return undefined;
            }
        });
    }
    module.default.draw(ctx);
    const strokeIndex = log.findIndex((entry) => entry[0] === 'stroke');
    assert.ok(strokeIndex >= 0, '線が描かれる');
    const before = log.slice(0, strokeIndex);
    const lastOf = (key) => before.filter((entry) => entry[0] === key).pop()[1];
    return { cap: lastOf('set:lineCap'), join: lastOf('set:lineJoin') };
}

describe('線の端の値の一覧の一致', () => {
    it('正本の各値を3か所が受理し、同じ値で読み・描く', async () => {
        for (const value of CAP_VALUES) {
            assert.equal(canonIsStrokeCap(value), true);
            assert.equal(isStrokeCap(value), true, `StylePanelRules.isStrokeCap(${value})`);
            assert.equal(resolveElementStrokeCap(value), value, `resolveElementStrokeCap(${value})`);
            assert.equal((await exportedCapJoin(value, undefined)).cap, value, `書き出したJSの${value}`);
        }
    });

    it('受理しない値は初期値（edit/は不受理）にする', async () => {
        for (const value of INVALID_VALUES) {
            assert.equal(canonIsStrokeCap(value), false);
            assert.equal(resolveStrokeCap(value), 'butt');
            assert.equal(isStrokeCap(value), false, `StylePanelRules.isStrokeCap(${String(value)})`);
            assert.equal(resolveElementStrokeCap(value), 'butt', `resolveElementStrokeCap(${String(value)})`);
            assert.equal((await exportedCapJoin(value, undefined)).cap, 'butt', `書き出したJSの${String(value)}`);
        }
        for (const value of JOIN_VALUES.filter((v) => !CAP_VALUES.includes(v))) {
            assert.equal(isStrokeCap(value), false);
            assert.equal(resolveElementStrokeCap(value), 'butt');
            assert.equal((await exportedCapJoin(value, undefined)).cap, 'butt');
        }
    });
});

describe('線の角の値の一覧の一致', () => {
    it('正本の各値を3か所が受理し、同じ値で読み・描く', async () => {
        for (const value of JOIN_VALUES) {
            assert.equal(canonIsStrokeJoin(value), true);
            assert.equal(isStrokeJoin(value), true, `StylePanelRules.isStrokeJoin(${value})`);
            assert.equal(resolveElementStrokeJoin(value), value, `resolveElementStrokeJoin(${value})`);
            assert.equal((await exportedCapJoin(undefined, value)).join, value, `書き出したJSの${value}`);
        }
    });

    it('受理しない値は初期値（edit/は不受理）にする', async () => {
        for (const value of INVALID_VALUES) {
            assert.equal(canonIsStrokeJoin(value), false);
            assert.equal(resolveStrokeJoin(value), 'miter');
            assert.equal(isStrokeJoin(value), false, `StylePanelRules.isStrokeJoin(${String(value)})`);
            assert.equal(resolveElementStrokeJoin(value), 'miter', `resolveElementStrokeJoin(${String(value)})`);
            assert.equal((await exportedCapJoin(undefined, value)).join, 'miter', `書き出したJSの${String(value)}`);
        }
        for (const value of CAP_VALUES.filter((v) => !JOIN_VALUES.includes(v))) {
            assert.equal(isStrokeJoin(value), false);
            assert.equal(resolveElementStrokeJoin(value), 'miter');
            assert.equal((await exportedCapJoin(undefined, value)).join, 'miter');
        }
    });
});
