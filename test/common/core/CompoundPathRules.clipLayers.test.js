/**
 * 責務: CompoundPathRules.buildDrawUnits の第4引数（clipLayers）による`clip`の単位・入れ子の作り方・形の無い層の扱いを、実物の規則と図形で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildDrawUnits, listCompoundPaths, DRAW_UNIT_KIND } from '../../../js/common/core/CompoundPathRules.js';
import { listGroupOpacityLayers } from '../../../js/common/core/ShapeOpacityRules.js';
import { listClipLayers } from '../../../js/common/core/ClipGroupRules.js';
import { listVisibleShapes } from '../../../js/common/core/ItemStateRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

let nextId = 0;

/**
 * 図形のアイテムを作る。
 * @param {Object} [attrs] - visible・lockedなど
 * @returns {Object} 図形のアイテム
 */
function s(attrs = {}) {
    nextId += 1;
    const shape = new Rect(0, 0, 10, 10, '#000000', 2, '#ff0000');
    shape.id = `s${nextId}`;
    return { kind: 'shape', shape, ...attrs };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id - フォルダのid
 * @param {Object[]} children - 中身
 * @param {Object} [extra] - 足すキー
 * @returns {Object} フォルダ
 */
const g = (id, children, extra = {}) => ({ kind: 'group', id, children, ...extra });

/**
 * 実物の材料4つで描く単位を作る。
 * @param {Object[]} items - アイテムの入れ子
 * @returns {Object[]} 描く単位
 */
function build(items) {
    return buildDrawUnits(listVisibleShapes(items), listCompoundPaths(items), listGroupOpacityLayers(items), listClipLayers(items));
}

/**
 * 第4引数なしで描く単位を作る。
 * @param {Object[]} items - アイテムの入れ子
 * @returns {Object[]} 描く単位
 */
function buildWithout(items) {
    return buildDrawUnits(listVisibleShapes(items), listCompoundPaths(items), listGroupOpacityLayers(items));
}

describe('buildDrawUnits clipLayers', () => {
    it('第4引数なし・空は今と同じ単位', () => {
        const items = [s(), g('f', [s(), s()], { opacity: 50 }), g('cp', [s(), s()], { compound: true })];
        const base = buildWithout(items);
        assert.deepEqual(buildDrawUnits(listVisibleShapes(items), listCompoundPaths(items), listGroupOpacityLayers(items), []), base);
        assert.deepEqual(build(items), base);
    });

    it('切り抜きのフォルダ1つが clip の単位1つで、前後の図形は外に並ぶ', () => {
        const a = s(), b = s(), c = s(), d = s(), e = s();
        const items = [a, g('c', [b, c, d], { clip: true }), e];
        const units = build(items);
        assert.equal(units.length, 3);
        assert.equal(units[0].kind, DRAW_UNIT_KIND.SHAPE);
        assert.equal(units[2].kind, DRAW_UNIT_KIND.SHAPE);
        const clip = units[1];
        assert.deepEqual(Object.keys(clip), ['kind', 'groupId', 'shapes', 'base', 'clipShapes', 'units']);
        assert.equal(clip.kind, DRAW_UNIT_KIND.CLIP);
        assert.equal(clip.groupId, 'c');
        assert.deepEqual(clip.base, { kind: 'shape', shapes: [b.shape] });
        assert.deepEqual(clip.clipShapes, [b.shape]);
        assert.deepEqual(clip.units.map((u) => u.shapes[0]), [c.shape, d.shape]);
        assert.deepEqual(clip.shapes, [b.shape, c.shape, d.shape]);
    });

    it('効かない切り抜き（中が1つ）はふつうと同じ平らな単位', () => {
        const items = [g('c', [s()], { clip: true })];
        assert.deepEqual(build(items), buildWithout(items));
        assert.equal(build(items)[0].kind, DRAW_UNIT_KIND.SHAPE);
    });

    it('不透明度のある切り抜きのフォルダは group の中に clip 1つ', () => {
        const items = [g('c', [s(), s()], { clip: true, opacity: 40 })];
        const units = build(items);
        assert.equal(units.length, 1);
        assert.equal(units[0].kind, DRAW_UNIT_KIND.GROUP);
        assert.equal(units[0].units.length, 1);
        assert.equal(units[0].units[0].kind, DRAW_UNIT_KIND.CLIP);
        assert.equal(units[0].units[0].units.length, 1);
    });

    it('切り抜きの中の切り抜きは外の clip の units に内側の clip（内側の一番下も外の形で切り抜く）', () => {
        const a = s(), b = s(), c = s(), d = s();
        const items = [g('outer', [a, g('inner', [b, c, d], { clip: true })], { clip: true })];
        const units = build(items);
        assert.equal(units.length, 1);
        const outer = units[0];
        assert.equal(outer.kind, DRAW_UNIT_KIND.CLIP);
        assert.deepEqual(outer.clipShapes, [a.shape]);
        assert.equal(outer.units.length, 1);
        const inner = outer.units[0];
        assert.equal(inner.kind, DRAW_UNIT_KIND.CLIP);
        assert.equal(inner.groupId, 'inner');
        assert.deepEqual(inner.base.shapes, [b.shape]);
        assert.deepEqual(inner.units.map((u) => u.shapes[0]), [c.shape, d.shape]);
        assert.deepEqual(outer.shapes, [a.shape, b.shape, c.shape, d.shape]);
    });

    it('切り抜きの中の不透明度のフォルダは clip の units に group', () => {
        const a = s(), b = s(), c = s();
        const items = [g('c', [a, g('f', [b, c], { opacity: 50 })], { clip: true })];
        const clip = build(items)[0];
        assert.equal(clip.kind, DRAW_UNIT_KIND.CLIP);
        assert.equal(clip.units.length, 1);
        assert.equal(clip.units[0].kind, DRAW_UNIT_KIND.GROUP);
        assert.deepEqual(clip.units[0].units.map((u) => u.shapes[0]), [b.shape, c.shape]);
    });

    it('一番下が複合パスなら base が複合パスの単位', () => {
        const items = [g('c', [g('cp', [s(), s()], { compound: true }), s()], { clip: true })];
        const clip = build(items)[0];
        assert.equal(clip.kind, DRAW_UNIT_KIND.CLIP);
        assert.equal(clip.base.kind, DRAW_UNIT_KIND.COMPOUND);
        assert.equal(clip.base.groupId, 'cp');
        assert.equal(clip.clipShapes.length, 2);
        assert.equal(clip.units.length, 1);
        assert.equal(clip.units[0].kind, DRAW_UNIT_KIND.SHAPE);
    });

    it('一番下が不透明度のある複合パスなら base が group の中に複合パス', () => {
        const items = [g('c', [g('cp', [s(), s()], { compound: true, opacity: 30 }), s()], { clip: true })];
        const clip = build(items)[0];
        assert.equal(clip.kind, DRAW_UNIT_KIND.CLIP);
        assert.equal(clip.base.kind, DRAW_UNIT_KIND.GROUP);
        assert.equal(clip.base.groupId, 'cp');
        assert.equal(clip.base.units.length, 1);
        assert.equal(clip.base.units[0].kind, DRAW_UNIT_KIND.COMPOUND);
        assert.equal(clip.units.length, 1);
    });

    it('不透明度のフォルダの中の切り抜きは group の units に clip', () => {
        const items = [g('f', [s(), g('c', [s(), s()], { clip: true })], { opacity: 50 })];
        const group = build(items)[0];
        assert.equal(group.kind, DRAW_UNIT_KIND.GROUP);
        assert.equal(group.units.length, 2);
        assert.equal(group.units[0].kind, DRAW_UNIT_KIND.SHAPE);
        assert.equal(group.units[1].kind, DRAW_UNIT_KIND.CLIP);
    });

    it('中が切り抜きのフォルダ1つだけの不透明度のフォルダは group が外', () => {
        const items = [g('f', [g('c', [s(), s()], { clip: true })], { opacity: 50 })];
        const units = build(items);
        assert.equal(units.length, 1);
        assert.equal(units[0].kind, DRAW_UNIT_KIND.GROUP);
        assert.equal(units[0].groupId, 'f');
        assert.equal(units[0].units.length, 1);
        assert.equal(units[0].units[0].kind, DRAW_UNIT_KIND.CLIP);
    });

    it('形が無い切り抜きの上の図形は単位にならず group の shapes からも除かれ、図形が残らない group は作られない', () => {
        const a = s({ visible: false }), b = s(), c = s();
        const x = s(), y = s();
        const items = [
            g('c', [a, b, c], { clip: true }),
            g('f', [g('c2', [s({ visible: false }), x], { clip: true }), y], { opacity: 50 })
        ];
        const units = build(items);
        // 1つ目の切り抜きの上（b・c）は描かない。f の中は y だけが残る
        assert.equal(units.length, 1);
        assert.equal(units[0].kind, DRAW_UNIT_KIND.GROUP);
        assert.deepEqual(units[0].shapes, [y.shape]);
        assert.deepEqual(units[0].units.map((u) => u.shapes[0]), [y.shape]);
        const onlyHidden = [g('f', [g('c', [s({ visible: false }), s()], { clip: true })], { opacity: 50 })];
        assert.deepEqual(build(onlyHidden), []);
    });
});
