/**
 * 責務: ClipGroupRules（効いている切り抜きの判定・形の内側・下線を引く行）を、実物の図形と公開APIのみで検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    isClipGroup, collectClipGroupIds, listClipLayers, collectClipBaseIds,
    mapClipLayersByShape, isInsideClipShape, isShownThroughClips
} from '../../../js/common/core/ClipGroupRules.js';
import { ITEM_KIND } from '../../../js/common/core/ItemTreeRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Path } from '../../../js/common/shapes/Path.js';

let nextId = 0;

/**
 * idを公開プロパティへ直接代入した図形のアイテムを作る。
 * @param {Object} shape - 図形
 * @param {Object} [attrs] - visible・lockedなど
 * @returns {Object} 図形のアイテム
 */
function s(shape, attrs = {}) {
    nextId += 1;
    shape.id = `s${nextId}`;
    return { kind: ITEM_KIND.SHAPE, shape, ...attrs };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id - フォルダのid
 * @param {Object[]} children - 中身
 * @param {Object} [attrs] - clip・compound・visibleなど
 * @returns {Object} フォルダのアイテム
 */
function g(id, children, attrs = {}) {
    return { kind: ITEM_KIND.GROUP, id, children, ...attrs };
}

/**
 * 塗りありの四角を作る。
 * @param {number} a - 左上の座標（x・y共通）
 * @param {number} b - 右下の座標（x・y共通）
 * @param {string|null} [fill] - 塗りの色
 * @returns {Rect} 四角
 */
function rect(a, b, fill = '#ff0000') {
    return new Rect(a, a, b, b, '#000000', 2, fill);
}

/**
 * 閉じたパスを作る。
 * @returns {Path} 閉じた三角形のパス
 */
function closedPath() {
    return new Path([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 10 }], true, '#000000', 2, '#ff0000');
}

/**
 * 開いたパスを作る。
 * @returns {Path} 開いたパス
 */
function openPath() {
    return new Path([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 10 }], false, '#000000', 2, null);
}

/**
 * 切り抜きのフォルダを作る。
 * @param {string} id - フォルダのid
 * @param {Object[]} children - 中身
 * @param {Object} [attrs] - visibleなど
 * @returns {Object} 切り抜きのフォルダ
 */
function clipG(id, children, attrs = {}) {
    return g(id, children, { clip: true, ...attrs });
}

describe('効く', () => {
    it('一番下が四角: baseShapesが四角1つ・shapesが上の見えている図形（描画順）', () => {
        const base = s(rect(0, 100));
        const a = s(rect(10, 20));
        const hiddenOne = s(rect(30, 40), { visible: false });
        const b = s(rect(50, 60));
        const layers = listClipLayers([clipG('c', [base, a, hiddenOne, b])]);
        assert.equal(layers.length, 1);
        assert.equal(layers[0].groupId, 'c');
        assert.deepEqual(layers[0].baseShapes, [base.shape]);
        assert.deepEqual(layers[0].shapes, [a.shape, b.shape]);
        assert.deepEqual([...collectClipBaseIds([clipG('c', [base, a])])], [base.shape.id]);
    });

    it('塗りOFFの四角・閉じたパス・円も形を貸す', () => {
        for (const shape of [rect(0, 100, null), closedPath(), new Ellipse(0, 0, 50, 50, 'circle', '#000000', 2, null)]) {
            const base = s(shape);
            const up = s(rect(1, 2));
            const layers = listClipLayers([clipG('c', [base, up])]);
            assert.equal(layers.length, 1);
            assert.deepEqual(layers[0].baseShapes, [shape]);
        }
    });

    it('一番下が複合パスのフォルダ: baseShapesが中の見えている図形すべて・下線はフォルダのid', () => {
        const outer = s(rect(0, 100));
        const hole = s(rect(20, 80));
        const hiddenInner = s(rect(30, 40), { visible: false });
        const up = s(rect(10, 20));
        const items = [clipG('c', [g('cp', [outer, hole, hiddenInner], { compound: true }), up])];
        const layers = listClipLayers(items);
        assert.equal(layers.length, 1);
        assert.deepEqual(layers[0].baseShapes, [outer.shape, hole.shape]);
        assert.deepEqual([...collectClipBaseIds(items)], ['cp']);
    });

    it('上にふつうのフォルダ・不透明度のフォルダ・切り抜きのフォルダがあるとき、shapesに中の葉の図形が入る', () => {
        const base = s(rect(0, 100));
        const a = s(rect(1, 2));
        const b = s(rect(3, 4));
        const c = s(rect(5, 6));
        const d = s(rect(7, 8));
        const e = s(rect(9, 10));
        const layers = listClipLayers([clipG('c', [
            base,
            g('n', [a]),
            g('o', [b], { opacity: 50 }),
            clipG('inner', [c, d, e], { visible: true })
        ])]);
        assert.equal(layers[0].groupId, 'c');
        assert.deepEqual(layers[0].shapes, [a.shape, b.shape, c.shape, d.shape, e.shape]);
        // 内側の切り抜きは、一番下が四角なので内側でも効く（外が先）
        assert.deepEqual(layers.map((layer) => layer.groupId), ['c', 'inner']);
        assert.deepEqual(layers[1].baseShapes, [c.shape]);
        assert.deepEqual(layers[1].shapes, [d.shape, e.shape]);
    });

    it('一番下が塗りのある開いたパス: 効き、始点と終点を結んだ形の内側だけが見える', () => {
        const base = s(new Path([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 100 }], false, '#000000', 2, '#ff0000'));
        const up = s(rect(1, 2));
        const items = [clipG('c', [base, up])];
        const layers = listClipLayers(items);
        assert.equal(layers.length, 1);
        assert.deepEqual(layers[0].baseShapes, [base.shape]);
        assert.deepEqual([...collectClipBaseIds(items)], [base.shape.id]);
        assert.equal(isInsideClipShape(layers[0], 50, 30), true);
        assert.equal(isInsideClipShape(layers[0], 5, 90), false);
        assert.equal(isInsideClipShape(layers[0], 200, 30), false);
    });

    it('一番下が塗りのある弧: 効き、弦で閉じた弓形の内側だけが見える', () => {
        const arc = new Ellipse(0, 0, 100, 100, 'arc', '#000000', 2, '#ff0000');
        const base = s(arc);
        const up = s(rect(1, 2));
        const layers = listClipLayers([clipG('c', [base, up])]);
        assert.equal(layers.length, 1);
        assert.deepEqual(layers[0].baseShapes, [arc]);
        let inside = 0;
        let outside = 0;
        for (let y = -95; y < 100; y += 10) {
            for (let x = -95; x < 100; x += 10) {
                if (isInsideClipShape(layers[0], x, y)) {
                    inside += 1;
                    assert.equal(arc.isInsideOutline(x, y), true);
                } else {
                    outside += 1;
                }
            }
        }
        assert.ok(inside > 0);
        assert.ok(outside > 0);
        assert.equal(isInsideClipShape(layers[0], 500, 500), false);
    });

    it('一番下が塗りのある直線: 効くが、面積0なので内側は無い', () => {
        const base = s(new Line(0, 0, 100, 100, '#000000', 2, '#ff0000'));
        const up = s(rect(1, 2));
        const items = [clipG('c', [base, up])];
        const layers = listClipLayers(items);
        assert.equal(layers.length, 1);
        assert.deepEqual(layers[0].baseShapes, [base.shape]);
        assert.deepEqual([...collectClipBaseIds(items)], [base.shape.id]);
        assert.equal(isInsideClipShape(layers[0], 50, 50), false);
        assert.equal(isInsideClipShape(layers[0], 50, 40), false);
    });

    it('ロックした一番下も形を貸す', () => {
        const base = s(rect(0, 100), { locked: true });
        const up = s(rect(1, 2));
        const layers = listClipLayers([clipG('c', [base, up])]);
        assert.deepEqual(layers[0].baseShapes, [base.shape]);
    });

    it('引数を書き換えない', () => {
        const items = [clipG('c', [s(rect(0, 100)), s(rect(1, 2))])];
        const copy = JSON.stringify(items.map((item) => ({ ...item, children: item.children.map((child) => child.kind) })));
        listClipLayers(items);
        collectClipBaseIds(items);
        assert.equal(JSON.stringify(items.map((item) => ({ ...item, children: item.children.map((child) => child.kind) }))), copy);
        assert.equal(items[0].children.length, 2);
    });
});

describe('効かない', () => {
    /**
     * 効かないことを確かめる（listClipLayersにもcollectClipBaseIdsにも入らない）。
     * @param {Object[]} items - アイテムの入れ子
     * @returns {void}
     */
    function assertNoEffect(items) {
        assert.deepEqual(listClipLayers(items), []);
        assert.equal(collectClipBaseIds(items).size, 0);
    }

    it('一番下が直線・開いたパス', () => {
        assertNoEffect([clipG('c', [s(new Line(0, 0, 10, 10)), s(rect(1, 2))])]);
        assertNoEffect([clipG('c', [s(openPath()), s(rect(1, 2))])]);
    });

    it('一番下が塗りのない弧・直線（塗りのない開いたパスは上で確認）', () => {
        assertNoEffect([clipG('c', [s(new Ellipse(0, 0, 50, 50, 'arc')), s(rect(1, 2))])]);
        assertNoEffect([clipG('c', [s(new Line(0, 0, 10, 10, '#000000', 2, null)), s(rect(1, 2))])]);
    });

    it('一番下がふつうのフォルダ・切り抜きのフォルダ（外は効かない。内側は内側で効く）', () => {
        assertNoEffect([clipG('c', [g('n', [s(rect(0, 100))]), s(rect(1, 2))])]);
        const innerBase = s(rect(0, 100));
        const innerUp = s(rect(1, 2));
        const items = [clipG('c', [clipG('inner', [innerBase, innerUp]), s(rect(3, 4))])];
        const layers = listClipLayers(items);
        assert.deepEqual(layers.map((layer) => layer.groupId), ['inner']);
        assert.deepEqual([...collectClipBaseIds(items)], [innerBase.shape.id]);
    });

    it('中が1つだけ・空', () => {
        assertNoEffect([clipG('c', [s(rect(0, 100))])]);
        assertNoEffect([clipG('c', [])]);
    });

    it('外の複合パスの中の切り抜きのフォルダ', () => {
        assertNoEffect([g('cp', [clipG('c', [s(rect(0, 100)), s(rect(1, 2))]), s(rect(3, 4))], { compound: true })]);
    });

    it('役割がふつう・複合パス', () => {
        assertNoEffect([g('n', [s(rect(0, 100)), s(rect(1, 2))])]);
        assertNoEffect([g('cp', [s(rect(0, 100)), s(rect(1, 2))], { compound: true })]);
    });
});

describe('形が無い', () => {
    it('一番下を隠した: baseShapesが空・shapesは上の見えている図形・下線は引かない（表示に戻すと入る）', () => {
        const base = s(rect(0, 100), { visible: false });
        const up = s(rect(1, 2));
        const items = [clipG('c', [base, up])];
        const layers = listClipLayers(items);
        assert.equal(layers.length, 1);
        assert.deepEqual(layers[0].baseShapes, []);
        assert.deepEqual(layers[0].shapes, [up.shape]);
        assert.equal(collectClipBaseIds(items).size, 0);
        base.visible = true;
        assert.deepEqual([...collectClipBaseIds(items)], [base.shape.id]);
    });

    it('一番下の複合パスの中がすべて隠れた・空: 形が無い。下線は引かない', () => {
        const up = s(rect(1, 2));
        const hiddenAll = [clipG('c', [g('cp', [s(rect(0, 100), { visible: false })], { compound: true }), up])];
        assert.deepEqual(listClipLayers(hiddenAll)[0].baseShapes, []);
        assert.equal(collectClipBaseIds(hiddenAll).size, 0);
        const empty = [clipG('c', [g('cp', [], { compound: true }), up])];
        assert.deepEqual(listClipLayers(empty)[0].baseShapes, []);
        assert.equal(collectClipBaseIds(empty).size, 0);
    });

    it('形が無い内側の切り抜きのshapesは、外の形のある層のshapesから除かれ、残りが0なら外の層は入らない', () => {
        const innerBase = s(rect(0, 100), { visible: false });
        const innerUp = s(rect(1, 2));
        const outerUp = s(rect(3, 4));
        const outerBase = s(rect(0, 200));
        const withOuterUp = [clipG('o', [outerBase, clipG('i', [innerBase, innerUp]), outerUp])];
        const layers = listClipLayers(withOuterUp);
        assert.deepEqual(layers.map((layer) => layer.groupId), ['o', 'i']);
        assert.deepEqual(layers[0].shapes, [outerUp.shape]);
        assert.deepEqual(layers[1].baseShapes, []);
        // 外の上のアイテムが内側の切り抜きだけのとき、外の層は入らない
        const onlyInner = [clipG('o', [outerBase, clipG('i', [innerBase, innerUp])])];
        assert.deepEqual(listClipLayers(onlyInner).map((layer) => layer.groupId), ['i']);
    });

    it('一番下を隠した外の中の形のある内側の切り抜き: 内側の層は入らず、外の層だけが入る（形のある層のshapesは形の無い層のshapesと重ならない）', () => {
        const outerBase = s(rect(0, 200), { visible: false });
        const innerBase = s(rect(0, 100));
        const innerUp = s(rect(1, 2));
        const layers = listClipLayers([clipG('o', [outerBase, clipG('i', [innerBase, innerUp])])]);
        assert.deepEqual(layers.map((layer) => layer.groupId), ['o']);
        assert.deepEqual(layers[0].baseShapes, []);
        assert.deepEqual(layers[0].shapes, [innerBase.shape, innerUp.shape]);
    });
});

describe('隠れたとき・前順・id', () => {
    it('上のアイテムがすべて隠れているとき: listClipLayersに入らないが、collectClipBaseIdsには一番下のidが入る', () => {
        const base = s(rect(0, 100));
        const items = [clipG('c', [base, s(rect(1, 2), { visible: false })])];
        assert.deepEqual(listClipLayers(items), []);
        assert.deepEqual([...collectClipBaseIds(items)], [base.shape.id]);
    });

    it('切り抜きのフォルダ自身が隠れているとき: どちらにも入らない', () => {
        const items = [clipG('c', [s(rect(0, 100)), s(rect(1, 2))], { visible: false })];
        assert.deepEqual(listClipLayers(items), []);
        assert.equal(collectClipBaseIds(items).size, 0);
    });

    it('前順（外の切り抜きが先）・入れ子の切り抜き', () => {
        const items = [
            clipG('a', [s(rect(0, 100)), g('n', [clipG('b', [s(rect(0, 50)), s(rect(1, 2))])]), s(rect(3, 4))]),
            clipG('d', [s(rect(0, 10)), s(rect(1, 2))])
        ];
        assert.deepEqual(listClipLayers(items).map((layer) => layer.groupId), ['a', 'b', 'd']);
    });

    it('isClipGroup・collectClipGroupIds: 効かないもの・隠れたもの・入れ子の中も入る', () => {
        const items = [
            clipG('a', [s(rect(0, 100))]),
            g('n', [clipG('b', [s(rect(0, 100)), s(rect(1, 2))], { visible: false })]),
            g('cp', [s(rect(0, 1))], { compound: true }),
            g('both', [], { clip: true, compound: true })
        ];
        assert.deepEqual([...collectClipGroupIds(items)].sort(), ['a', 'b']);
        assert.equal(isClipGroup(items[0]), true);
        assert.equal(isClipGroup(items[2]), false);
        assert.equal(isClipGroup(items[3]), false);
        assert.equal(isClipGroup(s(rect(0, 1))), false);
    });
});

describe('当たり', () => {
    it('mapClipLayersByShape: 図形→層の並び（外→内）', () => {
        const innerUp = s(rect(1, 2));
        const outerUp = s(rect(3, 4));
        const layers = listClipLayers([clipG('o', [s(rect(0, 100)), clipG('i', [s(rect(0, 50)), innerUp]), outerUp])]);
        const map = mapClipLayersByShape(layers);
        assert.deepEqual(map.get(innerUp.shape).map((layer) => layer.groupId), ['o', 'i']);
        assert.deepEqual(map.get(outerUp.shape).map((layer) => layer.groupId), ['o']);
        assert.equal(map.get(layers[0].baseShapes[0]), undefined);
        assert.deepEqual(map.get(layers[1].baseShapes[0]).map((layer) => layer.groupId), ['o']);
    });

    it('isInsideClipShape: 四角の内側・外側・境界', () => {
        const layer = listClipLayers([clipG('c', [s(rect(0, 100)), s(rect(1, 2))])])[0];
        assert.equal(isInsideClipShape(layer, 50, 50), true);
        assert.equal(isInsideClipShape(layer, 150, 50), false);
        assert.equal(isInsideClipShape(layer, 0, 50), false);
    });

    it('isInsideClipShape: 複合パスの穴の中は偽', () => {
        const items = [clipG('c', [g('cp', [s(rect(0, 100)), s(rect(40, 60))], { compound: true }), s(rect(1, 2))])];
        const layer = listClipLayers(items)[0];
        assert.equal(isInsideClipShape(layer, 20, 20), true);
        assert.equal(isInsideClipShape(layer, 50, 50), false);
    });

    it('isInsideClipShape: baseShapesが空なら偽', () => {
        const layer = listClipLayers([clipG('c', [s(rect(0, 100), { visible: false }), s(rect(1, 2))])])[0];
        assert.equal(isInsideClipShape(layer, 50, 50), false);
    });

    it('isShownThroughClips: 入れ子で外の形の外は偽、切り抜かれていない図形は真', () => {
        const innerUp = s(rect(1, 2));
        const free = s(rect(5, 6));
        const layers = listClipLayers([clipG('o', [s(rect(0, 100)), clipG('i', [s(rect(50, 150)), innerUp])])]);
        const map = mapClipLayersByShape(layers);
        assert.equal(isShownThroughClips(map, innerUp.shape, 70, 70), true);
        assert.equal(isShownThroughClips(map, innerUp.shape, 120, 120), false);
        assert.equal(isShownThroughClips(map, innerUp.shape, 20, 20), false);
        assert.equal(isShownThroughClips(map, free.shape, 500, 500), true);
    });
});
