/**
 * 責務: VectorModelの切り抜きの照会`getClipLayers`を公開APIで検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { VectorModel } from '../../../js/common/core/VectorModel.js';
import { listClipLayers } from '../../../js/common/core/ClipGroupRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

/**
 * idを直接代入した四角の図形のアイテムを作る。
 * @param {string} id 代入するid
 * @returns {Object} 図形のアイテム
 */
function s(id) {
    const rect = new Rect(0, 0, 10, 10, '#123456', 3, '#ff0000');
    rect.id = id;
    return { kind: 'shape', shape: rect };
}

describe('VectorModel.getClipLayers', () => {
    it('listClipLayers(getItems())と同じ中身を返し、役割を変えると変わる', () => {
        const model = new VectorModel();
        model.replaceAllShapes([{ kind: 'group', id: 'c', children: [s('a'), s('b')] }]);
        assert.deepEqual(model.getClipLayers(), []);
        assert.equal(model.setGroupRole('c', 'clip'), true);
        const layers = model.getClipLayers();
        assert.equal(layers.length, 1);
        assert.deepEqual(layers, listClipLayers(model.getItems()));
        assert.deepEqual(layers[0].baseShapes.map((shape) => shape.id), ['a']);
        assert.deepEqual(layers[0].shapes.map((shape) => shape.id), ['b']);
        assert.equal(model.setGroupRole('c', 'compound'), true);
        assert.deepEqual(model.getClipLayers(), []);
    });
});
