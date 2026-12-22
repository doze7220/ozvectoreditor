/**
 * 責務: VectorModel の図形スタイルのグラデーション（fillGradient）の代入・新しく描く図形と作成途中の図形が単色であることを検証する。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { SHAPE_TYPES } from '../../../js/common/core/ShapeFactory.js';
import { Line } from '../../../js/common/shapes/Line.js';

/**
 * テスト用の線形グラデーションの値を作る。
 * @returns {Object} グラデーションの値
 */
function createGradient() {
    return {
        type: 'linear',
        stops: [{ offset: 0, color: '#ff0000' }, { offset: 1, color: '#0000ff' }],
        origin: { x: 0, y: 0 },
        unitX: { x: 10, y: 0 },
        unitY: { x: 0, y: 10 },
    };
}

/**
 * 図形種別を指定して作成途中の図形を作り、確定する。
 * @param {VectorModel} model 対象のモデル
 * @param {string} type 図形種別
 * @returns {Object} 確定した図形
 */
function drawAndCommit(model, type) {
    model.startDraft(0, 0, type);
    model.updateDraft(20, 20);
    model.commitDraft();
    const shapes = model.getShapes();
    return shapes[shapes.length - 1];
}

test('updateShapeStylesでfillGradientを代入でき、nullで単色に戻せる', () => {
    const model = new VectorModel();
    const shape = drawAndCommit(model, SHAPE_TYPES[0]);
    const gradient = createGradient();
    assert.equal(model.updateShapeStyles([{ id: shape.id, style: { fillGradient: gradient } }]), 1);
    assert.equal(model.getShapes()[0].fillGradient, gradient);
    assert.equal(model.updateShapeStyles([{ id: shape.id, style: { fillGradient: null } }]), 1);
    assert.equal(model.getShapes()[0].fillGradient, null);
});

test('updateShapeStylesでfillGradientのキーが無ければ今の値のまま', () => {
    const model = new VectorModel();
    const shape = drawAndCommit(model, SHAPE_TYPES[0]);
    const gradient = createGradient();
    model.updateShapeStyles([{ id: shape.id, style: { fillGradient: gradient } }]);
    model.updateShapeStyles([{ id: shape.id, style: { strokeWidth: 5 } }]);
    assert.equal(model.getShapes()[0].fillGradient, gradient);
});

test('startDraftの図形のfillGradientはnull', () => {
    const model = new VectorModel();
    model.startDraft(0, 0, SHAPE_TYPES[0]);
    assert.equal(model.getDraftShape().fillGradient, null);
});

test('replaceDraftで置き換えた図形のfillGradientはnull（グラデーションを持つ図形を渡しても）', () => {
    const model = new VectorModel();
    model.startDraft(0, 0, SHAPE_TYPES[0]);
    const line = new Line(0, 0, 10, 10, '#000000', 2);
    line.fillGradient = createGradient();
    assert.equal(model.replaceDraft(line), true);
    assert.equal(model.getDraftShape().fillGradient, null);
});

test('updateNewShapeStyleで作成途中の図形のfillGradientはnullのまま', () => {
    const model = new VectorModel();
    model.startDraft(0, 0, 'rect');
    assert.equal(model.updateNewShapeStyle({ fillEnabled: true, fillColor: '#123456' }), true);
    const draft = model.getDraftShape();
    assert.equal(draft.fillColor, '#123456');
    assert.equal(draft.fillGradient, null);
});

test('getNewShapeStyleにfillGradientのキーが無い', () => {
    const model = new VectorModel();
    assert.equal(Object.prototype.hasOwnProperty.call(model.getNewShapeStyle(), 'fillGradient'), false);
    model.updateNewShapeStyle({ fillGradient: createGradient() });
    assert.equal(Object.prototype.hasOwnProperty.call(model.getNewShapeStyle(), 'fillGradient'), false);
});

test('今の塗りのグラデーションfillGradientTemplateは既定でnullで、updateNewShapeStyleで変わり通知は1回', () => {
    const model = new VectorModel();
    assert.equal(model.getNewShapeStyle().fillGradientTemplate, null);
    let count = 0;
    model.onChange(() => { count++; });
    const template = { type: 'linear', startColor: '#ff0000', endColor: '#0000ff' };
    assert.equal(model.updateNewShapeStyle({ fillGradientTemplate: template }), true);
    assert.equal(count, 1);
    assert.equal(model.getNewShapeStyle().fillGradientTemplate, template);
    assert.equal(model.updateNewShapeStyle({ fillGradientTemplate: template }), false);
    assert.equal(count, 1);
    assert.equal(model.updateNewShapeStyle({ fillGradientTemplate: null }), true);
    assert.equal(model.getNewShapeStyle().fillGradientTemplate, null);
});

test('fillGradientTemplateを持たせても作成途中の図形のfillGradientはnull（startDraft・replaceDraft・updateNewShapeStyle）', () => {
    const model = new VectorModel();
    const template = { type: 'radial', startColor: '#ff0000', endColor: '#0000ff' };
    model.updateNewShapeStyle({ fillGradientTemplate: template, fillEnabled: true, fillColor: '#ff0000' });
    model.startDraft(0, 0, 'rect');
    assert.equal(model.getDraftShape().fillGradient, null);
    const line = new Line(0, 0, 10, 10, '#000000', 2);
    line.fillGradient = createGradient();
    assert.equal(model.replaceDraft(line), true);
    assert.equal(model.getDraftShape().fillGradient, null);
    model.updateNewShapeStyle({ fillGradientTemplate: { type: 'linear', startColor: '#00ff00', endColor: '#000000' } });
    assert.equal(model.getDraftShape().fillGradient, null);
});
