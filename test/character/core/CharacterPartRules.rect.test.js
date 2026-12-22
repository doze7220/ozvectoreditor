/**
 * 責務: CharacterPartRules.findPartsInRectの範囲の当たり（位置・輪郭だけ・切り抜き・印・隠した・読み込み中・逆向きの矩形・並びの順）を、実物の図形で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { findPartsInRect } from '../../../js/character/core/CharacterPartRules.js';
import { CANVAS_ART_STATUS, LOADING_ART, MISSING_ART } from '../../../js/character/core/CanvasArtRules.js';
import { listVisibleShapes } from '../../../js/common/core/ItemStateRules.js';
import { listCompoundPaths } from '../../../js/common/core/CompoundPathRules.js';
import { listClipLayers } from '../../../js/common/core/ClipGroupRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';

/**
 * 塗った四角のアイテムを作る。
 * @param {string} id 図形のid
 * @param {number} x1 左
 * @param {number} y1 上
 * @param {number} x2 右
 * @param {number} y2 下
 * @returns {Object} アイテム
 */
function rect(id, x1, y1, x2, y2) {
    const shape = new Rect(x1, y1, x2, y2, '#000000', 2, '#00ff00');
    shape.id = id;
    return { kind: 'shape', shape };
}

/**
 * アイテムの入れ子から `ready` の絵の控えを作る。
 * @param {Array<Object>} items アイテムの入れ子
 * @returns {Object} 絵の控え
 */
function artOf(items) {
    return {
        status: CANVAS_ART_STATUS.READY,
        shapes: listVisibleShapes(items),
        units: [],
        shapeOpacities: new Map(),
        compoundPaths: listCompoundPaths(items),
        clipLayers: listClipLayers(items),
        bounds: null,
        geometryBounds: null,
    };
}

/**
 * パーツを作る。
 * @param {string} id パーツの識別子
 * @param {string} canvasId キャンバスの識別子
 * @param {number} x X
 * @param {number} y Y
 * @param {boolean} [visible=true] 表示
 * @returns {Object} パーツ
 */
function part(id, canvasId, x, y, visible = true) {
    return { id, canvasId, canvasName: canvasId, visible, x, y, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false };
}

/**
 * 範囲の当たりを求める。
 * @param {Array<Object>} parts パーツの並び
 * @param {Object} arts キャンバスの識別子→絵の控え
 * @param {number} x1 点1のX
 * @param {number} y1 点1のY
 * @param {number} x2 点2のX
 * @param {number} y2 点2のY
 * @param {number} [viewScale=1] 表示倍率
 * @returns {Array<string>} 当たったパーツの識別子
 */
function inRect(parts, arts, x1, y1, x2, y2, viewScale = 1) {
    return findPartsInRect({ parts, resolveArt: (id) => arts[id], rect: { x1, y1, x2, y2 }, viewScale });
}

describe('findPartsInRect 絵', () => {
    const arts = { sq: artOf([rect('r', 0, 0, 100, 100)]) };

    it('輪郭に掛かる矩形で当たる', () => {
        assert.deepEqual(inRect([part('p', 'sq', 0, 0)], arts, -10, 40, 10, 60), ['p']);
    });

    it('位置をずらしたパーツはずらした先の輪郭で当たり、元の位置では当たらない', () => {
        const parts = [part('p', 'sq', 200, 100)];
        assert.deepEqual(inRect(parts, arts, 190, 90, 210, 110), ['p']);
        assert.deepEqual(inRect(parts, arts, -10, -10, 10, 10), []);
    });

    it('輪郭だけで当たる（内側に収まる矩形は当たらない）', () => {
        assert.deepEqual(inRect([part('p', 'sq', 0, 0)], arts, 20, 20, 80, 80), []);
    });

    it('対角2点が逆向きでも同じ結果', () => {
        assert.deepEqual(inRect([part('p', 'sq', 0, 0)], arts, 10, 60, -10, 40), ['p']);
    });

    it('切り抜きで見えていない所の図形の輪郭でも当たる（図形ごと）', () => {
        const clipArts = { c: artOf([{ kind: 'group', id: 'c', clip: true, children: [rect('base', 0, 0, 100, 100), rect('top', 50, 50, 200, 200)] }]) };
        assert.deepEqual(inRect([part('p', 'c', 0, 0)], clipArts, 195, 195, 205, 205), ['p']);
    });

    it('隠したパーツは当たらない', () => {
        assert.deepEqual(inRect([part('p', 'sq', 0, 0, false)], arts, -10, 40, 10, 60), []);
    });

    it('並びの順（奥から）で返す', () => {
        const parts = [part('a', 'sq', 0, 0), part('b', 'sq', 0, 0), part('c', 'sq', 500, 0)];
        assert.deepEqual(inRect(parts, arts, -10, 40, 10, 60), ['a', 'b']);
    });
});

describe('findPartsInRect 変形したパーツ', () => {
    const arts = { sq: artOf([rect('r', 0, 0, 100, 100)]) };

    it('回転・反転・倍率を掛けた輪郭で当たる', () => {
        const base = part('p', 'sq', 0, 0);
        // 90度：四角は x が -100〜0、輪郭の左辺（元の下辺）は x = -100 付近
        assert.deepEqual(inRect([{ ...base, rotation: 90 }], arts, -110, 40, -90, 60), ['p']);
        assert.deepEqual(inRect([{ ...base, rotation: 90 }], arts, 90, 40, 110, 60), []);
        // 縦反転：y が -100〜0
        assert.deepEqual(inRect([{ ...base, flipY: true }], arts, 40, -110, 60, -90), ['p']);
        assert.deepEqual(inRect([{ ...base, flipY: true }], arts, 40, 90, 60, 110), []);
        // 倍率3：右辺が x = 300
        assert.deepEqual(inRect([{ ...base, scaleX: 3 }], arts, 290, 40, 310, 60), ['p']);
        assert.deepEqual(inRect([{ ...base, scaleX: 3 }], arts, 90, 40, 110, 60), []);
    });
});

describe('findPartsInRect 印・読み込み中', () => {
    const emptyArt = { ...LOADING_ART, status: CANVAS_ART_STATUS.EMPTY };

    it('empty・missing は印の四角と重なれば当たる（縁を含む）', () => {
        const parts = [part('pe', 'e', 0, 0), part('pm', 'm', 200, 0)];
        const arts = { e: emptyArt, m: MISSING_ART };
        assert.deepEqual(inRect(parts, arts, 10, 10, 30, 30), ['pe']);
        assert.deepEqual(inRect(parts, arts, 16, 16, 30, 30), ['pe']);
        assert.deepEqual(inRect(parts, arts, 190, -5, 210, 5), ['pm']);
        assert.deepEqual(inRect(parts, arts, 17, 17, 30, 30), []);
    });

    it('印の大きさは倍率で変わる', () => {
        const arts = { m: MISSING_ART };
        assert.deepEqual(inRect([part('pm', 'm', 0, 0)], arts, 10, 10, 30, 30, 1), ['pm']);
        assert.deepEqual(inRect([part('pm', 'm', 0, 0)], arts, 10, 10, 30, 30, 2), []);
    });

    it('隠した印・loading は当たらない', () => {
        assert.deepEqual(inRect([part('pm', 'm', 0, 0, false)], { m: MISSING_ART }, -50, -50, 50, 50), []);
        assert.deepEqual(inRect([part('pl', 'l', 0, 0)], { l: LOADING_ART }, -50, -50, 50, 50), []);
    });
});
