/**
 * 責務: 不透明度が、書き出したスプライト（`source`から・`source`の無い`elements`から）の読み込みで戻ることを、`FileContentReader`経由で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FileContentReader } from '../../../js/common/io/FileContentReader.js';
import { SpriteSerializer } from '../../../js/common/io/SpriteSerializer.js';
import { CodeExporter } from '../../../js/common/io/CodeExporter.js';
import { Line } from '../../../js/common/shapes/Line.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

/**
 * 図形のアイテムを作る。
 * @param {object} shape - 図形
 * @param {string} id - 図形のid
 * @param {number} [opacity] - 不透明度（省くとキーなし）
 * @returns {object} 図形のアイテム
 */
function item(shape, id, opacity) {
    shape.id = id;
    const row = { kind: 'shape', shape, name: id, visible: true, locked: false };
    if (opacity !== undefined) row.opacity = opacity;
    return row;
}

/**
 * 読み込み結果の行の不透明度（キーなしは100）を並べる。
 * @param {Array<object>} items - アイテム
 * @returns {Array<number>} 不透明度
 */
function opacitiesOf(items) {
    return items.map((row) => (row.opacity === undefined ? 100 : row.opacity));
}

describe('スプライトの往復での不透明度', () => {
    const items = () => [
        item(new Line(0, 0, 10, 10), 'a', 0),
        item(new Rect(0, 0, 20, 20, '#000000', 2, '#ff0000'), 'b', 50),
        item(new Line(5, 5, 30, 8), 'c'),
    ];

    it('source入りのJSから値が戻る', () => {
        const text = CodeExporter.toModuleText(SpriteSerializer.serialize(items()));
        const result = FileContentReader.deserializeFromText(text);
        assert.equal(result.ok, true);
        assert.deepEqual(opacitiesOf(result.items), [0, 50, 100]);
    });

    it('sourceの無いデータのelementsから値が戻る', () => {
        const data = SpriteSerializer.serialize(items());
        delete data.source;
        const result = FileContentReader.deserializeFromText(CodeExporter.toModuleText(data));
        assert.equal(result.ok, true);
        assert.deepEqual(opacitiesOf(result.items), [0, 50, 100]);
        assert.equal('opacity' in result.items[2], false);
    });

    it('版6のスプライトデータ（opacityなし）は100%', () => {
        const data = SpriteSerializer.serialize(items());
        delete data.source;
        data.formatVersion = 6;
        data.elements = data.elements.map(({ opacity, layerBounds, ...rest }) => rest);
        const result = FileContentReader.deserializeFromText(CodeExporter.toModuleText(data));
        assert.equal(result.ok, true);
        assert.deepEqual(opacitiesOf(result.items), [100, 100, 100]);
    });
});
