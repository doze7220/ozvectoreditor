/**
 * 責務: ShapeOpacityRulesの効く値・欄の対象・値の反映の4関数を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    readItemOpacity, collectShapeOpacities, selectOpacityTargets, applyShapeOpacities
} from '../../js/core/ShapeOpacityRules.js';
import { Line } from '../../js/shapes/Line.js';

/**
 * 図形のアイテムを作る。
 * @param {string} id 図形のid
 * @param {Object} [extra] 足すキー
 * @returns {Object} 図形のアイテム
 */
function s(id, extra = {}) {
    const line = new Line(0, 0, 10, 0, '#000000', 1);
    line.id = id;
    return { kind: 'shape', shape: line, ...extra };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id フォルダのid
 * @param {Object[]} children 中身
 * @param {Object} [extra] 足すキー
 * @returns {Object} フォルダのアイテム
 */
const g = (id, children, extra = {}) => ({ kind: 'group', id, children, ...extra });

describe('readItemOpacity', () => {
    it('キーなしは100、受理する値はその値、受理しない値は100', () => {
        assert.equal(readItemOpacity(s('a')), 100);
        assert.equal(readItemOpacity(s('a', { opacity: 50 })), 50);
        assert.equal(readItemOpacity(s('a', { opacity: 0 })), 0);
        assert.equal(readItemOpacity(s('a', { opacity: 150 })), 100);
        assert.equal(readItemOpacity(s('a', { opacity: '50' })), 100);
    });
});

describe('collectShapeOpacities', () => {
    it('100の図形は入らず、0・50は入る（隠した・ロックした図形も）', () => {
        const a = s('a');
        const b = s('b', { opacity: 0 });
        const c = s('c', { opacity: 50, visible: false });
        const d = s('d', { opacity: 20, locked: true });
        const map = collectShapeOpacities([a, b, c, d]);
        assert.equal(map.has(a.shape), false);
        assert.equal(map.get(b.shape), 0);
        assert.equal(map.get(c.shape), 50);
        assert.equal(map.get(d.shape), 20);
    });

    it('普通のフォルダの中は入り、複合パスのフォルダの中は奥まで入らない', () => {
        const inNormal = s('n', { opacity: 30 });
        const inCompound = s('c', { opacity: 30 });
        const deep = s('d', { opacity: 30 });
        const map = collectShapeOpacities([
            g('g1', [inNormal]),
            g('g2', [inCompound, g('g3', [deep])], { compound: true }),
        ]);
        assert.equal(map.get(inNormal.shape), 30);
        assert.equal(map.has(inCompound.shape), false);
        assert.equal(map.has(deep.shape), false);
    });
});

describe('selectOpacityTargets', () => {
    it('shapesの並びの順に返し、複合パスの中と items に無い図形を除く', () => {
        const a = s('a', { opacity: 10 });
        const b = s('b');
        const inC = s('c', { opacity: 5 });
        const outside = s('x');
        const items = [a, g('g', [inC], { compound: true }), b];
        const result = selectOpacityTargets(items, [b.shape, inC.shape, outside.shape, a.shape]);
        assert.deepEqual(result, [{ shape: b.shape, opacity: 100 }, { shape: a.shape, opacity: 10 }]);
    });
});

describe('applyShapeOpacities', () => {
    it('値を当て、100でキーが消える', () => {
        const a = s('a');
        const b = s('b', { opacity: 40 });
        const next = applyShapeOpacities([a, b], [{ id: 'a', opacity: 60 }, { id: 'b', opacity: 100 }]);
        assert.equal(next[0].opacity, 60);
        assert.equal('opacity' in next[1], false);
        assert.equal(next[0].shape, a.shape);
    });

    it('変わらなければ同じ参照を返す（無いid・受理しない値・同じ値）', () => {
        const items = [s('a', { opacity: 40 }), s('b')];
        assert.equal(applyShapeOpacities(items, []), items);
        assert.equal(applyShapeOpacities(items, [{ id: 'zzz', opacity: 10 }]), items);
        assert.equal(applyShapeOpacities(items, [{ id: 'a', opacity: 40 }, { id: 'b', opacity: 100 }]), items);
        assert.equal(applyShapeOpacities(items, [{ id: 'a', opacity: 101 }, { id: 'b', opacity: 1.5 }]), items);
    });

    it('元の入れ子を書き換えず、フォルダの中の行にも当たる', () => {
        const inner = s('in');
        const group = g('g', [inner]);
        const items = [group];
        const next = applyShapeOpacities(items, [{ id: 'in', opacity: 25 }]);
        assert.equal(next[0].children[0].opacity, 25);
        assert.equal('opacity' in inner, false);
        assert.equal(group.children[0], inner);
        assert.notEqual(next, items);
        assert.notEqual(next[0], group);
    });
});
