/**
 * 責務: CharacterPartRules.findPartAtの点の当たり（手前・位置・切り抜き・複合パス・隠したパーツ・印・読み込み中・許容誤差）を、実物の図形で検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { findPartAt, computePartMarkRect } from '../../../js/character/core/CharacterPartRules.js';
import { CANVAS_ART_STATUS, LOADING_ART, MISSING_ART } from '../../../js/character/core/CanvasArtRules.js';
import { listVisibleShapes } from '../../../js/common/core/ItemStateRules.js';
import { listCompoundPaths } from '../../../js/common/core/CompoundPathRules.js';
import { listClipLayers } from '../../../js/common/core/ClipGroupRules.js';
import { Rect } from '../../../js/common/shapes/Rect.js';
import { Ellipse } from '../../../js/common/shapes/Ellipse.js';

const TOL_PX = 5;

/**
 * 図形のアイテムを作る。
 * @param {string} id 図形のid
 * @param {Object} shape 図形
 * @returns {Object} アイテム
 */
function s(id, shape) {
    shape.id = id;
    return { kind: 'shape', shape };
}

/**
 * フォルダのアイテムを作る。
 * @param {string} id フォルダのid
 * @param {Array<Object>} children 中身
 * @param {Object} [extra] `compound`・`clip`
 * @returns {Object} アイテム
 */
function g(id, children, extra = {}) {
    return { kind: 'group', id, children, ...extra };
}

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
    return s(id, new Rect(x1, y1, x2, y2, '#000000', 2, '#00ff00'));
}

/**
 * 塗った円のアイテムを作る。
 * @param {string} id 図形のid
 * @param {number} cx 中心X
 * @param {number} cy 中心Y
 * @param {number} r 半径
 * @returns {Object} アイテム
 */
function circle(id, cx, cy, r) {
    return s(id, new Ellipse(cx, cy, cx + r, cy + r, 'circle', '#000000', 2, '#ff0000'));
}

/**
 * アイテムの入れ子から `ready` の絵の控えを作る（当たりに要る項目だけ）。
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
    return { id, canvasId, canvasName: `name-${canvasId}`, visible, x, y, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false };
}

/**
 * 当たりを求める。
 * @param {Array<Object>} parts パーツの並び
 * @param {Object} arts キャンバスの識別子→絵の控え
 * @param {number} x X
 * @param {number} y Y
 * @param {number} [viewScale=1] 表示倍率
 * @param {function(string): boolean} [isSelected] 選んでいるかの照会
 * @returns {Object|null} 当たり
 */
function hit(parts, arts, x, y, viewScale = 1, isSelected) {
    return findPartAt({ parts, resolveArt: (id) => arts[id], point: { x, y }, viewScale, tolerancePx: TOL_PX, isSelected });
}

describe('findPartAt 絵', () => {
    const arts = { sq: artOf([rect('r', 0, 0, 100, 100)]) };

    it('当たると partId・canvasId・canvasName・kind・openable を返す', () => {
        assert.deepEqual(hit([part('p1', 'sq', 0, 0)], arts, 50, 50), { partId: 'p1', canvasId: 'sq', canvasName: 'name-sq', kind: 'art', openable: true });
    });

    it('外れる所・何も無い所は null', () => {
        assert.equal(hit([part('p1', 'sq', 0, 0)], arts, 300, 300), null);
        assert.equal(hit([], arts, 50, 50), null);
    });

    it('重なる所は並びの後ろ（手前）が当たる', () => {
        assert.equal(hit([part('back', 'sq', 0, 0), part('front', 'sq', 0, 0)], arts, 50, 50).partId, 'front');
    });

    it('位置をずらしたパーツはキャンバスの座標へ戻して当たる', () => {
        const parts = [part('p1', 'sq', 200, 100)];
        assert.equal(hit(parts, arts, 250, 150).partId, 'p1');
        assert.equal(hit(parts, arts, 50, 50), null);
    });

    it('手前のパーツが外れれば奥のパーツへ進む', () => {
        const parts = [part('back', 'sq', 0, 0), part('front', 'sq', 500, 0)];
        assert.equal(hit(parts, arts, 50, 50).partId, 'back');
    });

    it('隠したパーツは当たらず、奥へ進む', () => {
        assert.equal(hit([part('back', 'sq', 0, 0), part('front', 'sq', 0, 0, false)], arts, 50, 50).partId, 'back');
        assert.equal(hit([part('only', 'sq', 0, 0, false)], arts, 50, 50), null);
    });

    it('許容誤差は倍率で変わる（画面上のpx）', () => {
        const parts = [part('p1', 'sq', 0, 0)];
        // 辺の外側 4 の所。線の太さの影響を避けるため塗りの外の点で見る。
        assert.equal(hit(parts, arts, 104, 50, 1)?.partId, 'p1');
        assert.equal(hit(parts, arts, 104, 50, 4), null);
    });
});

describe('findPartAt 変形したパーツ', () => {
    const arts = { sq: artOf([rect('r', 0, 0, 100, 100)]) };

    /**
     * 変形の値を足したパーツを作る。
     * @param {Object} values 上書きする値
     * @returns {Object} パーツ
     */
    function shaped(values) {
        return { ...part('p', 'sq', 0, 0), ...values };
    }

    it('回転・反転・倍率を戻して当たる（90度回すと元の右下の角は左下へ）', () => {
        // 90度：(100, 0) → (0, 100)、(100, 100) → (-100, 100)。四角は x が -100〜0 になる。
        const parts = [shaped({ rotation: 90 })];
        assert.equal(hit(parts, arts, -50, 50)?.partId, 'p');
        assert.equal(hit(parts, arts, 50, 50), null);
        // 横反転：x が -100〜0
        assert.equal(hit([shaped({ flipX: true })], arts, -50, 50)?.partId, 'p');
        assert.equal(hit([shaped({ flipX: true })], arts, 50, 50), null);
        // 倍率2：0〜200
        assert.equal(hit([shaped({ scaleX: 2, scaleY: 2 })], arts, 150, 150)?.partId, 'p');
    });

    it('当たりの幅は画面上で一定（大きく拡大しても縮小しても、辺から画面上のpx以内で当たる）', () => {
        const big = [shaped({ scaleX: 10, scaleY: 10 })];
        // 辺は x = 1000。辺から画面上 TOL_PX 以内で当たる（拡大しても幅は変わらない）。
        assert.equal(hit(big, arts, 1000 + TOL_PX - 1, 500)?.partId, 'p');
        assert.equal(hit(big, arts, 1000 + TOL_PX + 1, 500), null);
        const small = [shaped({ scaleX: 0.1, scaleY: 0.1 })];
        // 辺は x = 10。縮小しても幅は変わらない。
        assert.equal(hit(small, arts, 10 + TOL_PX - 1, 5)?.partId, 'p');
        assert.equal(hit(small, arts, 10 + TOL_PX + 1, 5), null);
    });
});

describe('findPartAt 切り抜き・複合パス', () => {
    it('切り抜かれて見えない所は当たらず奥へ進む', () => {
        const clipItems = [
            rect('back', -100, -100, 400, 400),
            g('c', [rect('base', 0, 0, 100, 100), rect('top', 50, 50, 200, 200)], { clip: true }),
        ];
        const arts = { clip: artOf(clipItems), wide: artOf([rect('w', -1000, -1000, 1000, 1000)]) };
        assert.equal(hit([part('p', 'clip', 0, 0)], arts, 75, 75).partId, 'p');
        // 形の外（150,150）は上の図形に当たらず、奥の全面の四角に当たる
        assert.equal(hit([part('p', 'clip', 0, 0)], arts, 350, 350).partId, 'p');
        const onlyClip = { clip: artOf([g('c', [rect('base', 0, 0, 100, 100), rect('top', 50, 50, 200, 200)], { clip: true })]), wide: arts.wide };
        assert.equal(hit([part('back', 'wide', 0, 0), part('front', 'clip', 0, 0)], onlyClip, 150, 150).partId, 'back');
    });

    it('複合パスの穴は当たらず奥へ進む', () => {
        const donut = g('d', [circle('big', 50, 50, 50), circle('small', 50, 50, 10)], { compound: true });
        const arts = { donut: artOf([donut]), sq: artOf([rect('r', 0, 0, 100, 100)]) };
        const parts = [part('back', 'sq', 0, 0), part('front', 'donut', 0, 0)];
        assert.equal(hit(parts, arts, 20, 50).partId, 'front');
        assert.equal(hit(parts, arts, 50, 50).partId, 'back');
    });
});

describe('findPartAt 印・読み込み中', () => {
    const emptyArt = { ...LOADING_ART, status: CANVAS_ART_STATUS.EMPTY };

    it('empty・missing は印の四角の内側（縁を含む）で当たり、openable は empty だけ真', () => {
        const parts = [part('pe', 'e', 0, 0), part('pm', 'm', 200, 0)];
        const arts = { e: emptyArt, m: MISSING_ART };
        assert.deepEqual(hit(parts, arts, 5, 5), { partId: 'pe', canvasId: 'e', canvasName: 'name-e', kind: 'empty', openable: true });
        assert.deepEqual(hit(parts, arts, 205, 5), { partId: 'pm', canvasId: 'm', canvasName: 'name-m', kind: 'missing', openable: false });
        const rect1 = computePartMarkRect(parts[0], 1);
        assert.equal(hit(parts, arts, rect1.x, rect1.y)?.partId, 'pe');
        assert.equal(hit(parts, arts, rect1.x + rect1.width, rect1.y + rect1.height)?.partId, 'pe');
        assert.equal(hit(parts, arts, rect1.x + rect1.width + 0.5, 0), null);
    });

    it('印の四角は倍率で画面上の大きさを保つ', () => {
        const parts = [part('pm', 'm', 0, 0)];
        const arts = { m: MISSING_ART };
        assert.equal(hit(parts, arts, 12, 0, 1)?.partId, 'pm');
        assert.equal(hit(parts, arts, 12, 0, 2), null);
        assert.equal(hit(parts, arts, 6, 0, 2)?.partId, 'pm');
    });

    it('隠した印は当たらない', () => {
        assert.equal(hit([part('pm', 'm', 0, 0, false)], { m: MISSING_ART }, 0, 0), null);
    });

    it('loading は当たらない', () => {
        assert.equal(hit([part('pl', 'l', 0, 0)], { l: LOADING_ART }, 0, 0), null);
    });
});

describe('findPartAt 選んでいるパーツの輪郭が先', () => {
    const arts = { sq: artOf([rect('r', 0, 0, 100, 100)]), e: { ...LOADING_ART, status: CANVAS_ART_STATUS.EMPTY } };
    const only = (...ids) => (id) => ids.includes(id);

    it('奥のパーツを選んでいると、その輪郭の上では奥が当たる（塗った内側では手前が当たる）', () => {
        const parts = [part('back', 'sq', 0, 0), part('front', 'sq', -50, -50)];
        // (0, 25) は奥の輪郭の上で、手前の塗った内側
        assert.equal(hit(parts, arts, 0, 25).partId, 'front');
        assert.equal(hit(parts, arts, 0, 25, 1, only('back')).partId, 'back');
        // (25, 25) は奥の内側（輪郭ではない）で手前の塗った内側 → 選んでいても手前
        assert.equal(hit(parts, arts, 25, 25, 1, only('back')).partId, 'front');
    });

    it('選んでいない・省略のときは今までと同じ結果', () => {
        const parts = [part('back', 'sq', 0, 0), part('front', 'sq', -50, -50)];
        assert.equal(hit(parts, arts, 0, 25, 1, only('front')).partId, 'front');
        assert.equal(hit(parts, arts, 0, 25, 1, only()).partId, 'front');
    });

    it('選んでいる印のパーツは、手前の絵と重なっても印の四角で当たる', () => {
        const parts = [part('pe', 'e', 0, 0), part('front', 'sq', 0, 0)];
        assert.equal(hit(parts, arts, 5, 5).partId, 'front');
        assert.equal(hit(parts, arts, 5, 5, 1, only('pe')).partId, 'pe');
    });

    it('選んでいても隠したパーツは当たらない', () => {
        const parts = [part('back', 'sq', 0, 0, false), part('front', 'sq', -50, -50)];
        assert.equal(hit(parts, arts, 0, 25, 1, only('back')).partId, 'front');
    });

    it('位置をずらした選んでいるパーツも輪郭で当たる', () => {
        const parts = [part('back', 'sq', 300, 0), part('front', 'sq', 250, -50)];
        assert.equal(hit(parts, arts, 300, 25, 1, only('back')).partId, 'back');
        assert.equal(hit(parts, arts, 0, 25, 1, only('back')), null);
    });
});
