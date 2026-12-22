/**
 * 責務: PathConvertEditorと実物のVectorModelを組み合わせ、変換しても行の値（名前・表示・ロック・不透明度・並び・フォルダ）と
 * 複合パス・切り抜きの中の位置が保たれることを検証する。偽の記録先で呼び出しの1対も確かめる。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PathConvertEditor } from '../../../js/vector/edit/PathConvertEditor.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { Path } from '../../../js/common/shapes/Path.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';

/**
 * 図形のアイテムを作る。
 * @param {Object} shape 図形
 * @param {string} id 代入するid
 * @param {Object} [extra] 行の値の追加・上書き
 * @returns {Object} 図形のアイテム
 */
function item(shape, id, extra = {}) {
    shape.id = id;
    return { kind: 'shape', shape, name: `名前-${id}`, visible: true, locked: false, ...extra };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id フォルダのid
 * @param {Array<Object>} children 中身
 * @param {Object} [extra] 行の値の追加（`compound`・`clip`）
 * @returns {Object} フォルダのアイテム
 */
function group(id, children, extra = {}) {
    return { kind: 'group', id, name: `フォルダ-${id}`, visible: true, locked: false, children, ...extra };
}

/**
 * モデルと編集操作を作る。
 * @param {Array<Object>} items モデルへ入れるアイテム
 * @param {Array<string>} selectedIds 選択する図形のid
 * @returns {{model: VectorModel, editor: PathConvertEditor, log: Array<string>}} 組み合わせた実物
 */
function setup(items, selectedIds) {
    const model = new VectorModel();
    model.replaceAllShapes(items);
    model.setSelection(selectedIds);
    const log = [];
    const editor = new PathConvertEditor({
        model,
        editRecorder: { beginEdit: () => { log.push('begin'); }, commitEdit: () => { log.push('commit'); } }
    });
    return { model, editor, log };
}

/**
 * アイテムの入れ子を、図形をidへ置き換えた素のオブジェクトに写す（行の値をすべて残す）。
 * @param {Array<Object>} items アイテムの入れ子
 * @returns {Array<Object>} 写した入れ子
 */
function outline(items) {
    return items.map((it) => {
        if (it.kind === 'group') {
            return { ...it, children: outline(it.children) };
        }
        const { shape, ...row } = it;
        return { ...row, shapeId: shape.id };
    });
}

test('行の値（名前・表示・ロック・不透明度・並び・フォルダ）が変わらない', () => {
    const { model, editor, log } = setup([
        item(new Rect(0, 0, 10, 10), 'a', { opacity: 40 }),
        group('g1', [
            item(new Ellipse(0, 0, 10, 20, 'circle'), 'b', { opacity: 70 }),
            item(new Rect(5, 5, 20, 20), 'c', { visible: false })
        ], { opacity: 55 }),
        item(new Ellipse(0, 0, 10, 20, 'arc'), 'd', { locked: true })
    ], ['a', 'b']);
    const before = outline(model.getItems());

    assert.equal(editor.convertSelected(), true);
    assert.deepEqual(outline(model.getItems()), before);
    assert.deepEqual(log, ['begin', 'commit']);
    assert.deepEqual(model.getShapes().map((s) => s.toJSON().type), ['path', 'path', 'rect', 'arc']);
});

test('複合パスのフォルダの中の円・四角を変えても、複合パスの中身（id）と一番下の図形が同じ', () => {
    const { model, editor } = setup([
        group('g1', [
            item(new Rect(0, 0, 100, 100), 'bottom'),
            item(new Ellipse(20, 20, 40, 60, 'circle'), 'hole')
        ], { compound: true })
    ], ['bottom', 'hole']);
    const idsOf = () => model.getCompoundPaths().map((c) => JSON.stringify(c, (key, value) => (key === 'shape' || key === 'shapes' ? undefined : value)));
    const shapeIdsOf = () => model.getCompoundPaths().flatMap((c) => (c.shapes ?? []).map((s) => s.id));
    const shapeIdsBefore = shapeIdsOf();
    const summaryBefore = idsOf();
    assert.ok(shapeIdsBefore.length > 0);

    assert.equal(editor.convertSelected(), true);
    assert.deepEqual(shapeIdsOf(), shapeIdsBefore);
    assert.deepEqual(idsOf(), summaryBefore);
    assert.deepEqual(model.getShapes().map((s) => s.id), ['bottom', 'hole']);
});

test('切り抜きのフォルダの一番下の四角・円を変えても、効いている切り抜きと一番下が同じ', () => {
    const { model, editor } = setup([
        group('clip-1', [
            item(new Ellipse(0, 0, 50, 50, 'circle'), 'base'),
            item(new Rect(10, 10, 80, 80), 'upper')
        ], { clip: true })
    ], ['base']);
    const summary = () => model.getClipLayers().map((layer) => ({
        groupId: layer.groupId,
        baseIds: layer.baseShapes.map((s) => s.id),
        shapeIds: layer.shapes.map((s) => s.id)
    }));
    const before = summary();
    assert.equal(before.length, 1);

    assert.equal(editor.convertSelected(), true);
    assert.deepEqual(summary(), before);
    assert.equal(model.getShapes()[0].toJSON().type, 'path');
    assert.equal(model.getShapes()[1].toJSON().type, 'rect');
});

test('変換した図形は閉じたパス・開いたパスのまま塗れるかが変わらない（四角・円は塗れる、弧は塗れない）', () => {
    const { model, editor } = setup([
        item(new Rect(0, 0, 10, 10, '#000000', 2, '#ff0000'), 'r'),
        item(new Ellipse(0, 0, 10, 20, 'circle', '#000000', 2, '#00ff00'), 'c'),
        item(new Ellipse(0, 0, 10, 20, 'arc'), 'a'),
        item(new Path([{ x: 0, y: 0 }, { x: 1, y: 1 }], false), 'p')
    ], ['r', 'c', 'a']);
    const fillable = () => model.getShapes().map((s) => s.isClosedOutline());
    const before = fillable();
    assert.equal(editor.convertSelected(), true);
    assert.deepEqual(fillable(), before);
});
