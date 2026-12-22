/**
 * 責務: ShapeOpacityRulesの効く値・欄の対象（図形・フォルダ）・値の反映の5関数を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    readItemOpacity, collectShapeOpacities, listGroupOpacityLayers, selectOpacityTargets, applyItemOpacities
} from '../../../js/common/core/ShapeOpacityRules.js';
import { Line } from '../../../js/common/shapes/Line.js';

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

describe('listGroupOpacityLayers', () => {
    it('100%のフォルダ・キーなしは入らず、50・0は入る', () => {
        const layers = listGroupOpacityLayers([
            g('g100', [s('a')]),
            g('g50', [s('b')], { opacity: 50 }),
            g('g0', [s('c')], { opacity: 0 })
        ]);
        assert.deepEqual(layers.map((l) => [l.groupId, l.opacity]), [['g50', 50], ['g0', 0]]);
    });

    it('空のフォルダ・中がすべて隠れたフォルダ・隠れたフォルダ（外が隠れているものも）は入らない', () => {
        const layers = listGroupOpacityLayers([
            g('empty', [], { opacity: 50 }),
            g('allHidden', [s('a', { visible: false })], { opacity: 50 }),
            g('hidden', [s('b')], { opacity: 50, visible: false }),
            g('outerHidden', [g('inner', [s('c')], { opacity: 50 })], { visible: false })
        ]);
        assert.deepEqual(layers, []);
    });

    it('ロックしたフォルダは入る', () => {
        const layers = listGroupOpacityLayers([g('g1', [s('a')], { opacity: 50, locked: true })]);
        assert.deepEqual(layers.map((l) => l.groupId), ['g1']);
    });

    it('前順（外→内）で、shapes は見えている図形だけを描画順に持ち内側のフォルダの中も含む', () => {
        const a = s('a');
        const hid = s('hid', { visible: false });
        const b = s('b');
        const c = s('c');
        const layers = listGroupOpacityLayers([
            g('outer', [a, hid, g('inner', [b], { opacity: 20 }), c], { opacity: 50 })
        ]);
        assert.deepEqual(layers.map((l) => l.groupId), ['outer', 'inner']);
        assert.deepEqual(layers[0].shapes, [a.shape, b.shape, c.shape]);
        assert.deepEqual(layers[1].shapes, [b.shape]);
    });

    it('複合パスのフォルダ自身は入り、その中のフォルダは入らない', () => {
        const layers = listGroupOpacityLayers([
            g('cp', [s('a'), g('inCp', [s('b')], { opacity: 10 })], { compound: true, opacity: 40 })
        ]);
        assert.deepEqual(layers.map((l) => [l.groupId, l.opacity]), [['cp', 40]]);
        assert.equal(layers[0].shapes.length, 2);
    });

    it('複合パスのフォルダが100%ならその中のフォルダも入らず、引数は書き換えない', () => {
        const items = [g('cp', [g('inCp', [s('b')], { opacity: 10 })], { compound: true })];
        const snapshot = JSON.stringify(items);
        assert.deepEqual(listGroupOpacityLayers(items), []);
        assert.equal(JSON.stringify(items), snapshot);
    });
});

describe('selectOpacityTargets', () => {
    it('図形だけのまとまりは並びの順に返し、複合パスの中と入れ子に無いidを除く', () => {
        const a = s('a', { opacity: 10 });
        const b = s('b');
        const inC = s('c', { opacity: 5 });
        const items = [a, g('g', [inC], { compound: true }), b];
        const result = selectOpacityTargets(items, ['b', 'c', 'zzz', 'a']);
        assert.deepEqual(result, [
            { id: 'b', opacity: 100, shape: b.shape },
            { id: 'a', opacity: 10, shape: a.shape }
        ]);
    });

    it('フォルダだけのまとまりは shape が null で値を持つ。フォルダと外の図形も一緒に返す', () => {
        const x = s('x', { opacity: 20 });
        const items = [g('f', [s('in')], { opacity: 40 }), x];
        assert.deepEqual(selectOpacityTargets(items, ['f']), [{ id: 'f', opacity: 40, shape: null }]);
        assert.deepEqual(selectOpacityTargets(items, ['f', 'x']), [
            { id: 'f', opacity: 40, shape: null },
            { id: 'x', opacity: 20, shape: x.shape }
        ]);
    });

    it('変えられないフォルダ・図形は除く（自分のロック・表示が切・外のフォルダのロック・表示が切）', () => {
        const items = [
            g('lockedG', [s('a')], { locked: true }),
            g('hiddenG', [s('b')], { visible: false }),
            g('outerLocked', [g('innerG', [s('c')]), s('d')], { locked: true }),
            g('outerHidden', [g('innerH', [s('e')])], { visible: false }),
            s('lockedS', { locked: true }),
            s('hiddenS', { visible: false }),
            g('ok', [])
        ];
        const ids = ['lockedG', 'hiddenG', 'innerG', 'd', 'innerH', 'lockedS', 'hiddenS', 'ok'];
        assert.deepEqual(selectOpacityTargets(items, ids).map((t) => t.id), ['ok']);
    });

    it('複合パスのフォルダ自身は対象で、その中のフォルダ・図形は除く', () => {
        const items = [g('c', [g('inner', [s('x')], { opacity: 30 }), s('y')], { compound: true, opacity: 60 })];
        assert.deepEqual(selectOpacityTargets(items, ['c', 'inner', 'y']), [{ id: 'c', opacity: 60, shape: null }]);
    });
});

describe('applyItemOpacities', () => {
    it('値を当て、100でキーが消える', () => {
        const a = s('a');
        const b = s('b', { opacity: 40 });
        const next = applyItemOpacities([a, b], [{ id: 'a', opacity: 60 }, { id: 'b', opacity: 100 }]);
        assert.equal(next[0].opacity, 60);
        assert.equal('opacity' in next[1], false);
        assert.equal(next[0].shape, a.shape);
    });

    it('変わらなければ同じ参照を返す（無いid・受理しない値・同じ値）', () => {
        const items = [s('a', { opacity: 40 }), s('b')];
        assert.equal(applyItemOpacities(items, []), items);
        assert.equal(applyItemOpacities(items, [{ id: 'zzz', opacity: 10 }]), items);
        assert.equal(applyItemOpacities(items, [{ id: 'a', opacity: 40 }, { id: 'b', opacity: 100 }]), items);
        assert.equal(applyItemOpacities(items, [{ id: 'a', opacity: 101 }, { id: 'b', opacity: 1.5 }]), items);
    });

    it('元の入れ子を書き換えず、フォルダの中の行にも当たる', () => {
        const inner = s('in');
        const group = g('g', [inner]);
        const items = [group];
        const next = applyItemOpacities(items, [{ id: 'in', opacity: 25 }]);
        assert.equal(next[0].children[0].opacity, 25);
        assert.equal('opacity' in inner, false);
        assert.equal(group.children[0], inner);
        assert.notEqual(next, items);
        assert.notEqual(next[0], group);
    });

    it('フォルダのidに当たり、100でキーが消え、中の図形の値は変えない', () => {
        const inner = s('in', { opacity: 20 });
        const items = [g('f', [inner], { opacity: 70 }), g('h', [])];
        const next = applyItemOpacities(items, [{ id: 'f', opacity: 30 }, { id: 'h', opacity: 0 }]);
        assert.equal(next[0].opacity, 30);
        assert.equal(next[0].children[0], inner);
        assert.equal(next[1].opacity, 0);
        assert.equal('opacity' in applyItemOpacities(next, [{ id: 'f', opacity: 100 }])[0], false);
        assert.equal(items[0].opacity, 70);
    });

    it('フォルダとその中の図形の両方に当て、1つの写しにまとめる', () => {
        const inner = s('in');
        const items = [g('f', [inner])];
        const next = applyItemOpacities(items, [{ id: 'f', opacity: 50 }, { id: 'in', opacity: 25 }]);
        assert.equal(next[0].opacity, 50);
        assert.equal(next[0].children[0].opacity, 25);
        assert.equal(next[0].id, 'f');
        assert.equal('opacity' in inner, false);
        assert.equal(applyItemOpacities(next, [{ id: 'f', opacity: 50 }, { id: 'in', opacity: 25 }]), next);
    });
});
