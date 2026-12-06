/**
 * 責務: VectorModelの不透明度の照会`getShapeOpacities`・`getOpacityTargets`と変更`setShapeOpacities`を公開APIで検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { VectorModel } from '../../js/core/VectorModel.js';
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

/**
 * モデルを作り、アイテムを入れて通知の回数を数える。
 * @param {Object[]} items 入れるアイテム
 * @returns {{ model: VectorModel, count: () => number }} モデルと通知回数
 */
function setup(items) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    let n = 0;
    model.onChange(() => { n++; });
    return { model, count: () => n };
}

describe('VectorModel の不透明度', () => {
    it('setShapeOpacities で getShapeOpacities が変わり1回通知する', () => {
        const { model, count } = setup([s('a'), s('b')]);
        assert.equal(model.getShapeOpacities().size, 0);
        assert.equal(model.setShapeOpacities([{ id: 'a', opacity: 30 }, { id: 'b', opacity: 0 }]), true);
        assert.equal(count(), 1);
        const [a, b] = model.getShapes();
        assert.equal(model.getShapeOpacities().get(a), 30);
        assert.equal(model.getShapeOpacities().get(b), 0);
    });

    it('同じ値なら false で通知しない', () => {
        const { model, count } = setup([s('a', { opacity: 30 })]);
        assert.equal(model.setShapeOpacities([{ id: 'a', opacity: 30 }]), false);
        assert.equal(model.setShapeOpacities([{ id: 'zzz', opacity: 10 }]), false);
        assert.equal(count(), 0);
    });

    it('選択は保つ', () => {
        const { model } = setup([s('a'), s('b')]);
        model.setSelection(['a']);
        model.setShapeOpacities([{ id: 'a', opacity: 10 }]);
        assert.deepEqual([...model.getSelectedIds()], ['a']);
    });

    it('getOpacityTargets は選択中で変えられる図形から複合パスの中を除く', () => {
        const { model } = setup([
            s('a', { opacity: 20 }),
            s('hidden', { visible: false }),
            s('locked', { locked: true }),
            g('c', [s('inC')], { compound: true }),
            g('n', [s('inN', { opacity: 70 })]),
        ]);
        model.setSelection(['a', 'hidden', 'locked', 'inC', 'inN']);
        const targets = model.getOpacityTargets();
        assert.deepEqual(targets.map((t) => [t.shape.id, t.opacity]), [['a', 20], ['inN', 70]]);
    });

    it('replaceShape・replaceShapesKeepingIds の後も値が残る', () => {
        const { model } = setup([s('a', { opacity: 40 }), s('b', { opacity: 60 })]);
        const next = new Line(1, 1, 20, 1, '#111111', 2);
        const newId = model.replaceShape('a', next);
        assert.equal(model.getShapeOpacities().get(next), 40);
        assert.equal(typeof newId, 'string');
        const again = new Line(2, 2, 30, 2, '#222222', 2);
        model.replaceShapesKeepingIds([{ id: 'b', shape: again }]);
        assert.equal(model.getShapeOpacities().get(again), 60);
    });

    it('commitDraft の新しい図形は100（getShapeOpacities に入らない）', () => {
        const model = new VectorModel();
        model.startDraft(0, 0, 'rect');
        model.updateDraft(20, 20);
        model.commitDraft();
        assert.equal(model.getShapes().length, 1);
        assert.equal(model.getShapeOpacities().size, 0);
    });
});
