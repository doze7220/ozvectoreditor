/**
 * 責務: PathConvertEditorの照会（canConvert）と変換（convertSelected）を、実物のVectorModel・図形クラスと呼び出しを記録する偽の記録先で検証する。
 * 変える図形の選び方・記録の1対・図形の選択と頂点の選択の扱いを確かめる。行の値の引き継ぎは`PathConvertEditor.items.test.js`が確かめる。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PathConvertEditor } from '../../../js/vector/edit/PathConvertEditor.js';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { Path } from '../../../js/common/shapes/Path.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';
import { Line } from '../../../js/common/shapes/Line.js';

/**
 * 呼び出しを記録する偽の記録先を作る。
 * @param {Array<string>} log 呼び出しの名前を足していく配列
 * @returns {{beginEdit: Function, commitEdit: Function}} 偽の記録先
 */
function makeRecorder(log) {
    return {
        beginEdit: () => { log.push('begin'); },
        commitEdit: () => { log.push('commit'); }
    };
}

/**
 * idを代入した図形のアイテムを作る。
 * @param {Object} shape 図形
 * @param {string} id 代入するid
 * @param {Object} [extra] 行の値の上書き（`visible`・`locked`）
 * @returns {Object} 図形のアイテム
 */
function item(shape, id, extra = {}) {
    shape.id = id;
    return { kind: 'shape', shape, name: id, visible: true, locked: false, ...extra };
}

/**
 * 開いたパスを作る。
 * @returns {Path} パス
 */
function makePath() {
    return new Path([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }], false, '#000000', 2, null, 'line');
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
    const editor = new PathConvertEditor({ model, editRecorder: makeRecorder(log) });
    return { model, editor, log };
}

test('canConvert: 何も選ばない・パスだけ・隠れた四角だけ・ロックされた円だけは偽', () => {
    const { editor, model } = setup([
        item(makePath(), 'p'),
        item(new Rect(0, 0, 10, 10), 'r', { visible: false }),
        item(new Ellipse(0, 0, 10, 20, 'circle'), 'c', { locked: true })
    ], []);
    assert.equal(editor.canConvert(), false);
    model.setSelection(['p']);
    assert.equal(editor.canConvert(), false);
    model.setSelection(['r']);
    assert.equal(editor.canConvert(), false);
    model.setSelection(['c']);
    assert.equal(editor.canConvert(), false);
});

test('canConvert: 四角・円・弧・直線のどれか1つで真、パスとの混在でも真', () => {
    const shapes = [
        new Rect(0, 0, 10, 10),
        new Ellipse(0, 0, 10, 20, 'circle'),
        new Ellipse(0, 0, 10, 20, 'arc'),
        new Line(0, 0, 10, 10)
    ];
    const items = [item(makePath(), 'p'), ...shapes.map((s, i) => item(s, `s${i}`))];
    const { editor, model } = setup(items, []);
    for (let i = 0; i < shapes.length; i++) {
        model.setSelection([`s${i}`]);
        assert.equal(editor.canConvert(), true, `s${i}`);
        model.setSelection(['p', `s${i}`]);
        assert.equal(editor.canConvert(), true, `p+s${i}`);
    }
});

test('convertSelected: 四角と円とパスを選ぶと四角・円だけがパスになり、パスは同じインスタンスのまま、記録は1対', () => {
    const path = makePath();
    const { model, editor, log } = setup([
        item(new Rect(0, 0, 10, 10), 'r'),
        item(path, 'p'),
        item(new Ellipse(0, 0, 10, 20, 'circle'), 'c')
    ], ['r', 'p', 'c']);

    assert.equal(editor.convertSelected(), true);
    assert.deepEqual(log, ['begin', 'commit']);
    const shapes = model.getShapes();
    assert.deepEqual(shapes.map((s) => s.id), ['r', 'p', 'c']);
    assert.deepEqual(shapes.map((s) => s.toJSON().type), ['path', 'path', 'path']);
    assert.equal(shapes[1], path);
    assert.equal(shapes[0].toJSON().closed, true);
    assert.equal(shapes[0].toJSON().points.length, 4);
    assert.equal(shapes[2].toJSON().segments.length, 4);
    assert.deepEqual([...model.getSelectedIds()].sort(), ['c', 'p', 'r']);
});

test('convertSelected: 変えられないとき（パスだけ・何も選ばない）は記録先とモデルに触れず偽', () => {
    const { model, editor, log } = setup([item(makePath(), 'p'), item(new Rect(0, 0, 10, 10), 'r')], ['p']);
    let notified = 0;
    model.onChange(() => { notified++; });
    assert.equal(editor.convertSelected(), false);
    model.setSelection([]);
    const afterSelect = notified;
    assert.equal(editor.convertSelected(), false);
    assert.equal(notified, afterSelect);
    assert.deepEqual(log, []);
    assert.equal(model.getShapes()[1].toJSON().type, 'rect');
});

test('convertSelected: 選択に含まれない・隠れた・ロックされた図形は変えない', () => {
    const { model, editor } = setup([
        item(new Rect(0, 0, 10, 10), 'r1'),
        item(new Rect(0, 0, 10, 10), 'r2'),
        item(new Rect(0, 0, 10, 10), 'r3', { visible: false }),
        item(new Rect(0, 0, 10, 10), 'r4', { locked: true })
    ], ['r1', 'r3', 'r4']);
    assert.equal(editor.convertSelected(), true);
    assert.deepEqual(model.getShapes().map((s) => s.toJSON().type), ['path', 'rect', 'rect', 'rect']);
});

test('convertSelected: 頂点の選択を点の番号で読み替え、ほかの図形の組はそのまま（並びも保つ）', () => {
    const path = makePath();
    const { model, editor } = setup([
        item(new Rect(0, 0, 10, 10), 'r'),
        item(new Line(0, 0, 10, 10), 'l'),
        item(path, 'p')
    ], ['r', 'l', 'p']);
    const rect = model.getShapes()[0];
    const rectNames = rect.getVertexHandleNames();
    const line = model.getShapes()[1];
    const lineNames = line.getVertexHandleNames();
    model.setSelectedVertices([
        { shapeId: 'r', handle: rectNames[2] },
        { shapeId: 'p', handle: 'vertex-1' },
        { shapeId: 'l', handle: lineNames[1] },
        { shapeId: 'r', handle: rectNames[0] }
    ]);
    const expectedRectIndexes = [rect.getVertexIndexForHandle(rectNames[2]), rect.getVertexIndexForHandle(rectNames[0])];
    const lineIndex = line.getVertexIndexForHandle(lineNames[1]);

    assert.equal(editor.convertSelected(), true);
    const after = model.getSelectedVertices();
    assert.equal(after.length, 4);
    const newRect = model.getShapes()[0];
    const newLine = model.getShapes()[1];
    assert.deepEqual(after.map((p) => p.shapeId), ['r', 'p', 'l', 'r']);
    assert.equal(after[1].handle, 'vertex-1');
    assert.equal(newRect.getVertexIndexForHandle(after[0].handle), expectedRectIndexes[0]);
    assert.equal(newRect.getVertexIndexForHandle(after[3].handle), expectedRectIndexes[1]);
    assert.equal(newLine.getVertexIndexForHandle(after[2].handle), lineIndex);
    assert.ok(newRect.getVertexHandleNames().includes(after[0].handle));
});

test('convertSelected: 置き換えの通知の時点で、変える図形の古いハンドル名の組が残っていない', () => {
    const { model, editor } = setup([item(new Rect(0, 0, 10, 10), 'r'), item(new Line(0, 0, 10, 10), 'l')], ['r', 'l']);
    const rectNames = model.getShapes()[0].getVertexHandleNames();
    const lineNames = model.getShapes()[1].getVertexHandleNames();
    model.setSelectedVertices([
        { shapeId: 'r', handle: rectNames[0] },
        { shapeId: 'l', handle: lineNames[0] }
    ]);
    const seen = [];
    model.onChange(() => {
        const types = new Map(model.getShapes().map((s) => [s.id, s]));
        for (const pair of model.getSelectedVertices()) {
            const shape = types.get(pair.shapeId);
            seen.push(shape.getVertexHandleNames().includes(pair.handle));
        }
    });
    assert.equal(editor.convertSelected(), true);
    assert.ok(seen.every((ok) => ok), '通知のどの時点でも、頂点の選択は今の図形のハンドル名');
    assert.equal(model.getSelectedVertices().length, 2);
});

test('convertSelected: 変える図形の頂点を選んでいないときは頂点の選択に触れない', () => {
    const { model, editor } = setup([item(makePath(), 'p'), item(new Rect(0, 0, 10, 10), 'r')], ['p', 'r']);
    model.setSelectedVertices([{ shapeId: 'p', handle: 'vertex-2' }]);
    const calls = [];
    const originalClear = model.clearSelectedVertices.bind(model);
    const originalSet = model.setSelectedVertices.bind(model);
    model.clearSelectedVertices = () => { calls.push('clear'); originalClear(); };
    model.setSelectedVertices = (pairs) => { calls.push('set'); originalSet(pairs); };

    assert.equal(editor.convertSelected(), true);
    assert.deepEqual(calls, []);
    assert.deepEqual(model.getSelectedVertices(), [{ shapeId: 'p', handle: 'vertex-2' }]);
});
