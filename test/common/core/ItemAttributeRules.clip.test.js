/**
 * 責務: ItemAttributeRules.resolveItems のフォルダの役割のキー（compound・clip）の補いを、公開APIのみで検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveItems } from '../../../js/common/core/ItemAttributeRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

/**
 * 図形のアイテムを作る。
 * @returns {Object} 図形のアイテム
 */
function s() {
    return { kind: 'shape', shape: new Rect(0, 0, 10, 10, '#000000', 1, '#ff0000') };
}

/**
 * フォルダのアイテムを作る。
 * @param {Object} attrs - compound・clipなど
 * @returns {Object} フォルダのアイテム
 */
function g(attrs) {
    return { kind: 'group', id: 'g', children: [s()], ...attrs };
}

describe('resolveItems: フォルダの役割のキー', () => {
    it('clip: true が残る', () => {
        const [item] = resolveItems([g({ clip: true })]);
        assert.equal(item.clip, true);
        assert.equal('compound' in item, false);
    });

    it('true でない clip は消える', () => {
        const [item] = resolveItems([g({ clip: 'true' })]);
        assert.equal('clip' in item, false);
    });

    it('compound: true と clip: true が両方あると両方消える', () => {
        const [item] = resolveItems([g({ compound: true, clip: true })]);
        assert.equal('clip' in item, false);
        assert.equal('compound' in item, false);
    });

    it('compound: true だけは今どおり残る', () => {
        const [item] = resolveItems([g({ compound: true })]);
        assert.equal(item.compound, true);
        assert.equal('clip' in item, false);
    });

    it('図形のアイテムに役割のキーを付けない', () => {
        const [item] = resolveItems([s()]);
        assert.equal('compound' in item, false);
        assert.equal('clip' in item, false);
    });
});
