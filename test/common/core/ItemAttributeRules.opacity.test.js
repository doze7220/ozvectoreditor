/**
 * 責務: ItemAttributeRulesの不透明度の値の規則（`isItemOpacity`・`OPACITY_FULL`・`resolveItems`の補い）を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { OPACITY_FULL, isItemOpacity, resolveItems } from '../../../js/common/core/ItemAttributeRules.js';
import { Line } from '../../../js/common/shapes/Line.js';

/**
 * 直線の図形のアイテムを作る。
 * @param {string} id 図形のid
 * @param {Object} [extra] 足すキー
 * @returns {Object} 図形のアイテム
 */
function shapeItem(id, extra = {}) {
    const line = new Line(0, 0, 10, 0, '#000000', 1);
    line.id = id;
    return { kind: 'shape', shape: line, ...extra };
}

describe('isItemOpacity', () => {
    it('0〜100の整数は真', () => {
        assert.equal(OPACITY_FULL, 100);
        for (const v of [0, 50, 100]) {
            assert.equal(isItemOpacity(v), true);
        }
    });

    it('範囲外・整数でない・数でない値は偽', () => {
        for (const v of [-1, 101, 50.5, '50', NaN, null, undefined]) {
            assert.equal(isItemOpacity(v), false);
        }
    });
});

describe('resolveItems の不透明度の補い', () => {
    it('図形の行の0・99は残る', () => {
        const items = resolveItems([shapeItem('a', { opacity: 0 }), shapeItem('b', { opacity: 99 })]);
        assert.equal(items[0].opacity, 0);
        assert.equal(items[1].opacity, 99);
    });

    it('100・受理しない値はキーが消える', () => {
        for (const v of [100, -1, 101, 50.5, '50', null]) {
            const [item] = resolveItems([shapeItem('a', { opacity: v })]);
            assert.equal('opacity' in item, false, String(v));
        }
    });

    it('キーなしはキーなしのまま', () => {
        const [item] = resolveItems([shapeItem('a')]);
        assert.equal('opacity' in item, false);
    });

    it('フォルダの行も図形と同じ補い（0・99は残る。入れ子・複合パスのフォルダの中も）', () => {
        const items = resolveItems([
            { kind: 'group', id: 'g1', opacity: 50, children: [
                { kind: 'group', id: 'g2', opacity: 30, compound: true, children: [shapeItem('a', { opacity: 40 })] },
            ] },
            { kind: 'group', id: 'g3', opacity: 0, children: [] },
            { kind: 'group', id: 'g4', opacity: 99, children: [] },
        ]);
        assert.equal(items[0].opacity, 50);
        assert.equal(items[0].children[0].opacity, 30);
        assert.equal(items[0].children[0].compound, true);
        assert.equal(items[0].children[0].children[0].opacity, 40);
        assert.equal(items[1].opacity, 0);
        assert.equal(items[2].opacity, 99);
    });

    it('フォルダの行の100・受理しない値はキーが消え、キーなしはキーなしのまま', () => {
        for (const v of [100, -1, 101, 50.5, '50', null]) {
            const [group] = resolveItems([{ kind: 'group', id: 'g', opacity: v, children: [] }]);
            assert.equal('opacity' in group, false, String(v));
        }
        const [plain] = resolveItems([{ kind: 'group', id: 'g', children: [] }]);
        assert.equal('opacity' in plain, false);
    });

    it('フォルダの名前・表示・ロック・collapsed・compound の補いは今までどおり', () => {
        const [open, closed] = resolveItems([
            { kind: 'group', id: 'g1', opacity: 20, collapsed: false, compound: false, children: [] },
            { kind: 'group', id: 'g2', opacity: 20, collapsed: true, compound: true, name: ' X ', visible: false, locked: true, children: [] },
        ]);
        assert.equal(open.name, 'フォルダ 1');
        assert.equal(open.visible, true);
        assert.equal(open.locked, false);
        assert.equal('collapsed' in open, false);
        assert.equal('compound' in open, false);
        assert.equal(closed.name, 'X');
        assert.equal(closed.visible, false);
        assert.equal(closed.locked, true);
        assert.equal(closed.collapsed, true);
        assert.equal(closed.compound, true);
    });

    it('名前・表示・ロックの補いは今までどおり', () => {
        const [item] = resolveItems([shapeItem('a', { opacity: 10 })]);
        assert.equal(item.visible, true);
        assert.equal(item.locked, false);
        assert.equal(item.name, '直線 1');
    });

    it('引数を書き換えない', () => {
        const source = shapeItem('a', { opacity: 100 });
        resolveItems([source]);
        assert.equal(source.opacity, 100);
    });
});
