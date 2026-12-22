/**
 * 責務: CharacterPartRulesのパーツの変換・点の行き来・外枠・外枠の和・印の四角の範囲・落とす位置を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    PART_MARK_SIZE_PX,
    PART_ORIGIN_SNAP_PX,
    computePartTransform,
    toPartWorldPoint,
    toPartLocalPoint,
    toPartWorldVector,
    toPartLocalVector,
    transformPartBounds,
    computePartMarkRect,
    resolvePartDropPoint,
    computePartsBounds,
    computePartFrameCorners,
    rotatePointByDegrees,
    computePartOrientedBounds,
    computePartLinearScale,
} from '../../../js/character/core/CharacterPartRules.js';
import { CANVAS_ART_STATUS, LOADING_ART, MISSING_ART } from '../../../js/character/core/CanvasArtRules.js';

/**
 * 外枠つきの絵の控えを作る。
 * @param {Object} bounds 外枠
 * @returns {Object} 絵の控え
 */
function readyArt(bounds) {
    return { status: CANVAS_ART_STATUS.READY, shapes: [], units: [], shapeOpacities: new Map(), compoundPaths: [], clipLayers: [], bounds };
}

/**
 * 変換の値の既定（回転なし・等倍・反転なし）を持つパーツの値を作る。
 * @param {Object} values 上書きする値（`x`・`y` ほか）
 * @returns {Object} パーツの値
 */
function values(values) {
    return { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false, ...values };
}

/**
 * パーツを作る。
 * @param {string} canvasId キャンバスの識別子
 * @param {number} x X
 * @param {number} y Y
 * @param {boolean} [visible=true] 表示
 * @returns {Object} パーツ
 */
function part(canvasId, x, y, visible = true) {
    return { id: `p-${canvasId}`, canvasId, canvasName: canvasId, visible, x, y, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false };
}

describe('CanvasArtRules の状態の値', () => {
    it('状態の値は凍結され、読み込み中・無いの控えは空', () => {
        assert.deepEqual({ ...CANVAS_ART_STATUS }, { LOADING: 'loading', READY: 'ready', EMPTY: 'empty', MISSING: 'missing' });
        assert.ok(Object.isFrozen(CANVAS_ART_STATUS));
        for (const art of [LOADING_ART, MISSING_ART]) {
            assert.ok(Object.isFrozen(art));
            assert.equal(art.shapes.length, 0);
            assert.equal(art.units.length, 0);
            assert.equal(art.shapeOpacities.size, 0);
            assert.equal(art.bounds, null);
        }
        assert.equal(LOADING_ART.status, 'loading');
        assert.equal(MISSING_ART.status, 'missing');
    });
});

describe('パーツの変換と点の行き来', () => {
    it('computePartTransform は位置の平行移動', () => {
        assert.deepEqual(computePartTransform(values({ x: 10, y: -5 })), { a: 1, b: 0, c: 0, d: 1, e: 10, f: -5 });
    });

    it('キャンバスの座標からキャラクターの座標へ写し、往復で元へ戻る', () => {
        const p = values({ x: 30, y: 40 });
        assert.deepEqual(toPartWorldPoint(p, { x: 1, y: 2 }), { x: 31, y: 42 });
        assert.deepEqual(toPartLocalPoint(p, { x: 31, y: 42 }), { x: 1, y: 2 });
        const back = toPartLocalPoint(p, toPartWorldPoint(p, { x: -7.5, y: 3.25 }));
        assert.deepEqual(back, { x: -7.5, y: 3.25 });
    });

    it('掛ける順は 反転と拡大縮小 → 回転 → 位置（点 (1, 2) で確かめる）', () => {
        const near = (actual, expected) => {
            assert.ok(Math.abs(actual.x - expected.x) < 1e-9 && Math.abs(actual.y - expected.y) < 1e-9, `${JSON.stringify(actual)} != ${JSON.stringify(expected)}`);
        };
        // 90度・横2倍・縦3倍・横反転・位置 (10, 20)：G(1, 2) = (-2, 6) → R(90)(-2, 6) = (-6, -2) → +p
        const p = values({ x: 10, y: 20, rotation: 90, scaleX: 2, scaleY: 3, flipX: true });
        assert.deepEqual(toPartWorldPoint(p, { x: 1, y: 2 }), { x: 4, y: 18 });
        const q = values({ x: 10, y: 20, rotation: 30, scaleX: 2, scaleY: 0.5, flipY: true });
        const g = { x: 2 * 1, y: -0.5 * 2 };
        const c = Math.cos(Math.PI / 6);
        const sn = Math.sin(Math.PI / 6);
        near(toPartWorldPoint(q, { x: 1, y: 2 }), { x: 10 + c * g.x - sn * g.y, y: 20 + sn * g.x + c * g.y });
        near(toPartLocalPoint(q, toPartWorldPoint(q, { x: 3, y: -4 })), { x: 3, y: -4 });
    });

    it('90度の倍数ではちょうどの値（-0 を出さない）', () => {
        assert.deepEqual(computePartTransform(values({ rotation: 90 })), { a: 0, b: 1, c: -1, d: 0, e: 0, f: 0 });
        assert.deepEqual(computePartTransform(values({ rotation: 180, flipX: true })), { a: 1, b: 0, c: 0, d: -1, e: 0, f: 0 });
        assert.ok(Object.is(computePartTransform(values({ flipX: true })).b, 0));
    });

    it('左右対称の翼：同じキャンバスを2回置き片方を flipX にすると、原点の縦線で点が対称', () => {
        const left = values({ x: 100, y: 50 });
        const right = values({ x: 100, y: 50, flipX: true });
        const point = { x: 12, y: -7 };
        const a = toPartWorldPoint(left, point);
        const b = toPartWorldPoint(right, point);
        assert.equal(a.x - 100, -(b.x - 100));
        assert.equal(a.y, b.y);
    });

    it('rotatePointByDegrees は画面の原点のまわりに時計回りで回す（90度でちょうど）', () => {
        assert.deepEqual(rotatePointByDegrees({ x: 1, y: 0 }, 90), { x: 0, y: 1 });
        assert.deepEqual(rotatePointByDegrees({ x: 1, y: 0 }, -90), { x: 0, y: -1 });
        assert.deepEqual(rotatePointByDegrees({ x: 3, y: 4 }, 180), { x: -3, y: -4 });
        assert.deepEqual(rotatePointByDegrees({ x: 3, y: 4 }, 0), { x: 3, y: 4 });
    });

    it('computePartLinearScale は √(scaleX·scaleY)', () => {
        assert.equal(computePartLinearScale(values({})), 1);
        assert.equal(computePartLinearScale(values({ scaleX: 4, scaleY: 1 })), 2);
        assert.equal(computePartLinearScale(values({ scaleX: 3, scaleY: 3, flipX: true })), 3);
    });

    it('外枠を写す', () => {
        assert.deepEqual(
            transformPartBounds(values({ x: 10, y: 20 }), { minX: -5, minY: -6, maxX: 7, maxY: 8 }),
            { minX: 5, minY: 14, maxX: 17, maxY: 28 },
        );
    });
});

describe('toPartWorldVector・toPartLocalVector', () => {
    const near = (actual, expected) => {
        assert.ok(Math.abs(actual.x - expected.x) < 1e-9 && Math.abs(actual.y - expected.y) < 1e-9, `${JSON.stringify(actual)} != ${JSON.stringify(expected)}`);
    };

    it('位置は足さない', () => {
        assert.deepEqual(toPartWorldVector(values({ x: 100, y: -50 }), { x: 3, y: 4 }), { x: 3, y: 4 });
        assert.deepEqual(toPartLocalVector(values({ x: 100, y: -50 }), { x: 3, y: 4 }), { x: 3, y: 4 });
    });

    it('回転は時計回り（90度でちょうど）', () => {
        assert.deepEqual(toPartWorldVector(values({ rotation: 90 }), { x: 1, y: 0 }), { x: 0, y: 1 });
        assert.deepEqual(toPartLocalVector(values({ rotation: 90 }), { x: 0, y: 1 }), { x: 1, y: 0 });
    });

    it('左右反転は向きも鏡写し、縦の反転は縦だけ', () => {
        assert.deepEqual(toPartWorldVector(values({ flipX: true }), { x: 1, y: 0 }), { x: -1, y: 0 });
        assert.deepEqual(toPartWorldVector(values({ flipX: true }), { x: 1, y: 2 }), { x: -1, y: 2 });
        assert.deepEqual(toPartWorldVector(values({ flipY: true }), { x: 1, y: 2 }), { x: 1, y: -2 });
    });

    it('縦横で違う倍率では向きが傾く（scaleX 2・scaleY 1 で (1, 1) は (2, 1)）', () => {
        assert.deepEqual(toPartWorldVector(values({ scaleX: 2 }), { x: 1, y: 1 }), { x: 2, y: 1 });
        const w = toPartWorldVector(values({ scaleX: 2 }), { x: Math.cos(Math.PI / 4), y: Math.sin(Math.PI / 4) });
        assert.ok(Math.abs((Math.atan2(w.y, w.x) * 180) / Math.PI - 26.565051177) < 1e-6);
    });

    it('往復で元へ戻る（回転・反転・倍率の組み合わせ）', () => {
        const p = values({ x: 7, y: 9, rotation: 30, scaleX: 2, scaleY: 0.5, flipX: true, flipY: true });
        near(toPartLocalVector(p, toPartWorldVector(p, { x: 3, y: -4 })), { x: 3, y: -4 });
        near(toPartWorldVector(p, toPartLocalVector(p, { x: -1, y: 5 })), { x: -1, y: 5 });
    });

    it('逆にできなければ toPartLocalVector は null', () => {
        assert.equal(toPartLocalVector(values({ scaleX: Infinity }), { x: 1, y: 0 }), null);
        assert.equal(toPartLocalVector(values({ scaleX: 0 }), { x: 1, y: 0 }), null);
    });

    it('点の変換と矛盾しない：toPartWorldPoint(P, q) - toPartWorldPoint(P, 原点) が向きの写し', () => {
        const p = values({ x: 10, y: 20, rotation: 45, scaleX: 3, scaleY: 2, flipX: true });
        const o = toPartWorldPoint(p, { x: 0, y: 0 });
        const q = toPartWorldPoint(p, { x: 5, y: -3 });
        near(toPartWorldVector(p, { x: 5, y: -3 }), { x: q.x - o.x, y: q.y - o.y });
    });
});

describe('computePartOrientedBounds', () => {
    const bounds = { minX: 0, minY: 0, maxX: 10, maxY: 20 };
    const art = { ...readyArt(bounds), geometryBounds: bounds };

    it('角度0では位置と倍率を足した縦横の外枠、反転では小さい方〜大きい方に並べ直す', () => {
        assert.deepEqual(computePartOrientedBounds(values({ x: 5, y: 6, scaleX: 2 }), art), { minX: 5, minY: 6, maxX: 25, maxY: 26 });
        assert.deepEqual(computePartOrientedBounds(values({ x: 5, y: 6, flipX: true, flipY: true }), art), { minX: -5, minY: -14, maxX: 5, maxY: 6 });
    });

    it('向きの座標は位置を R(-θ) で回したもの（90度）', () => {
        // R(-90)(10, 0) = (0, -10)
        assert.deepEqual(computePartOrientedBounds(values({ x: 10, y: 0, rotation: 90 }), art), { minX: 0, minY: -10, maxX: 10, maxY: 10 });
    });

    it('ready で geometryBounds が無い・ほかの状態は null', () => {
        assert.equal(computePartOrientedBounds(values({}), readyArt(bounds)), null);
        assert.equal(computePartOrientedBounds(values({}), LOADING_ART), null);
        assert.equal(computePartOrientedBounds(values({}), MISSING_ART), null);
    });
});

describe('computePartMarkRect', () => {
    it('パーツの位置が中心・一辺が PART_MARK_SIZE_PX / viewScale', () => {
        const r1 = computePartMarkRect(values({ x: 100, y: 50 }), 1);
        assert.deepEqual(r1, { x: 100 - PART_MARK_SIZE_PX / 2, y: 50 - PART_MARK_SIZE_PX / 2, width: PART_MARK_SIZE_PX, height: PART_MARK_SIZE_PX });
        const r2 = computePartMarkRect(values({ x: 100, y: 50 }), 2);
        assert.equal(r2.width, PART_MARK_SIZE_PX / 2);
        assert.equal(r2.height, PART_MARK_SIZE_PX / 2);
        assert.equal(r2.x + r2.width / 2, 100);
        assert.equal(r2.y + r2.height / 2, 50);
    });
});

describe('computePartsBounds', () => {
    const arts = {
        a: readyArt({ minX: 0, minY: 0, maxX: 10, maxY: 10 }),
        e: { ...LOADING_ART, status: CANVAS_ART_STATUS.EMPTY },
        m: MISSING_ART,
        l: LOADING_ART,
    };
    const resolveArt = (id) => arts[id];

    it('ready は写した外枠の和', () => {
        assert.deepEqual(
            computePartsBounds({ parts: [part('a', 0, 0), part('a', 100, 50)], resolveArt }),
            { minX: 0, minY: 0, maxX: 110, maxY: 60 },
        );
    });

    it('印・読み込み中は原点の点を入れる', () => {
        assert.deepEqual(
            computePartsBounds({ parts: [part('a', 0, 0), part('m', -20, 30), part('e', 5, 5), part('l', 40, -40)], resolveArt }),
            { minX: -20, minY: -40, maxX: 40, maxY: 30 },
        );
        assert.deepEqual(computePartsBounds({ parts: [part('m', 3, 4)], resolveArt }), { minX: 3, minY: 4, maxX: 3, maxY: 4 });
    });

    it('隠したパーツは入れず、表示するパーツが無ければ null', () => {
        assert.deepEqual(
            computePartsBounds({ parts: [part('a', 0, 0), part('a', 500, 500, false)], resolveArt }),
            { minX: 0, minY: 0, maxX: 10, maxY: 10 },
        );
        assert.equal(computePartsBounds({ parts: [part('a', 0, 0, false)], resolveArt }), null);
        assert.equal(computePartsBounds({ parts: [], resolveArt }), null);
    });

    it('ready でも外枠が無ければ原点の点', () => {
        const noBounds = () => readyArt(null);
        assert.deepEqual(computePartsBounds({ parts: [part('a', 2, 3)], resolveArt: noBounds }), { minX: 2, minY: 3, maxX: 2, maxY: 3 });
    });
});

describe('resolvePartDropPoint', () => {
    it('グリッドの刻みへ丸める', () => {
        assert.deepEqual(resolvePartDropPoint({ world: { x: 123.4, y: -56.7 }, viewScale: 1, activeStep: 10, ctrl: false }), { x: 120, y: -60 });
        assert.deepEqual(resolvePartDropPoint({ world: { x: 123.4, y: -56.7 }, viewScale: 1, activeStep: 1, ctrl: false }), { x: 123, y: -57 });
    });

    it('スナップOFF（刻みが null）なら丸めない', () => {
        assert.deepEqual(resolvePartDropPoint({ world: { x: 123.4, y: -56.7 }, viewScale: 1, activeStep: null, ctrl: false }), { x: 123.4, y: -56.7 });
    });

    it('原点から画面上 PART_ORIGIN_SNAP_PX 以内なら (0, 0)（倍率を変えて画面上の距離で判定）', () => {
        const near = { x: 6, y: 0 };
        assert.deepEqual(resolvePartDropPoint({ world: near, viewScale: 1, activeStep: null, ctrl: false }), { x: 0, y: 0 });
        assert.deepEqual(resolvePartDropPoint({ world: near, viewScale: 2, activeStep: null, ctrl: false }), { x: 6, y: 0 });
        assert.deepEqual(resolvePartDropPoint({ world: { x: 4, y: 0 }, viewScale: 2, activeStep: null, ctrl: false }), { x: 0, y: 0 });
        assert.equal(PART_ORIGIN_SNAP_PX, 8);
        assert.deepEqual(resolvePartDropPoint({ world: { x: 8, y: 0 }, viewScale: 1, activeStep: null, ctrl: false }), { x: 0, y: 0 });
        assert.deepEqual(resolvePartDropPoint({ world: { x: 9, y: 0 }, viewScale: 1, activeStep: null, ctrl: false }), { x: 9, y: 0 });
    });

    it('Ctrl なら丸めず原点にも合わせず、新しいオブジェクトを返す', () => {
        const world = { x: 3.3, y: 1.1 };
        const result = resolvePartDropPoint({ world, viewScale: 1, activeStep: 10, ctrl: true });
        assert.deepEqual(result, { x: 3.3, y: 1.1 });
        assert.notEqual(result, world);
    });
});

describe('computePartFrameCorners', () => {
    const geometryArt = (geometryBounds) => ({ ...readyArt(null), geometryBounds });

    it('ready は線を含まない外枠の4隅（左上・右上・右下・左下）を変換で写す', () => {
        const art = geometryArt({ minX: 0, minY: 0, maxX: 100, maxY: 50 });
        assert.deepEqual(computePartFrameCorners(part('a', 200, 100), art, 1), [
            { x: 200, y: 100 }, { x: 300, y: 100 }, { x: 300, y: 150 }, { x: 200, y: 150 },
        ]);
    });

    it('geometryBounds が無い ready は null', () => {
        assert.equal(computePartFrameCorners(part('a', 0, 0), geometryArt(null), 1), null);
    });

    it('empty・missing は印の四角の4隅（倍率で大きさが変わる）', () => {
        const half = PART_MARK_SIZE_PX / 2;
        const expected = [{ x: 10 - half, y: 20 - half }, { x: 10 + half, y: 20 - half }, { x: 10 + half, y: 20 + half }, { x: 10 - half, y: 20 + half }];
        assert.deepEqual(computePartFrameCorners(part('a', 10, 20), MISSING_ART, 1), expected);
        assert.deepEqual(computePartFrameCorners(part('a', 10, 20), { ...LOADING_ART, status: CANVAS_ART_STATUS.EMPTY }, 1), expected);
        const c2 = computePartFrameCorners(part('a', 10, 20), MISSING_ART, 2);
        assert.equal(c2[1].x - c2[0].x, PART_MARK_SIZE_PX / 2);
    });

    it('loading は null', () => {
        assert.equal(computePartFrameCorners(part('a', 0, 0), LOADING_ART, 1), null);
    });
});
