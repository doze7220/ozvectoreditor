/**
 * 責務: CharacterPartTransformRulesの拡大縮小・回転・反転の計算（前の値から後の値）を、点を写して検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    PART_FLIP_AXIS,
    collectPartTransformFrame,
    resolvePartScaleDrag,
    resolvePartRotationDrag,
    resolvePartFlip,
} from '../../../js/character/core/CharacterPartTransformRules.js';
import { OperationMode } from '../../../js/common/core/InputModes.js';
import { CANVAS_ART_STATUS, MISSING_ART } from '../../../js/character/core/CanvasArtRules.js';
import { computePartTransform, rotatePointByDegrees } from '../../../js/character/core/CharacterPartRules.js';

/**
 * 外枠つきの絵の控えを作る。
 * @param {{minX: number, minY: number, maxX: number, maxY: number}} geometryBounds 線を含まない外枠
 * @returns {Object} 絵の控え
 */
function readyArt(geometryBounds) {
    return { status: CANVAS_ART_STATUS.READY, shapes: [], units: [], shapeOpacities: new Map(), compoundPaths: [], clipLayers: [], bounds: geometryBounds, geometryBounds };
}

/**
 * パーツを作る。
 * @param {string} id 識別子（キャンバスの識別子も同じ）
 * @param {Object} [overrides] 上書きする値
 * @returns {Object} パーツ
 */
function part(id, overrides = {}) {
    return { id, canvasId: id, canvasName: id, visible: true, x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false, ...overrides };
}

const SQUARE = { minX: 0, minY: 0, maxX: 10, maxY: 20 };
const SAMPLE_POINTS = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 20 }, { x: 3, y: 7 }];

/**
 * キャンバスの識別子から絵の控えを引く（`a`・`b`・`c` は外枠つき、ほかは見つからない）。
 * @param {string} id キャンバスの識別子
 * @returns {Object} 絵の控え
 */
function resolveArt(id) {
    return ['a', 'b', 'c'].includes(id) ? readyArt(SQUARE) : MISSING_ART;
}

/**
 * 値の組が表す変換で元のキャンバスの点を画面の点へ写す。
 * @param {Object} values 7つの値を持つオブジェクト
 * @param {{x: number, y: number}} q 元のキャンバスの点
 * @returns {{x: number, y: number}} 点
 */
function mapPoint(values, q) {
    const t = computePartTransform(values);
    return { x: t.a * q.x + t.c * q.y + t.e, y: t.b * q.x + t.d * q.y + t.f };
}

/**
 * 2点がほぼ同じかを確かめる。
 * @param {{x: number, y: number}} actual 実際の点
 * @param {{x: number, y: number}} expected 期待する点
 * @returns {void}
 */
function assertPointClose(actual, expected) {
    assert.ok(Math.abs(actual.x - expected.x) < 1e-9 && Math.abs(actual.y - expected.y) < 1e-9, `${JSON.stringify(actual)} != ${JSON.stringify(expected)}`);
}

/**
 * 操作の後の値から求めた点が、前の値から求めた点に画面の変換 `world` を当てた点と一致することを、いくつかの点で確かめる。
 * @param {Object} before 前の値
 * @param {Object} after 後の値
 * @param {function({x: number, y: number}): {x: number, y: number}} world 画面の変換
 * @returns {void}
 */
function assertMapsLike(before, after, world) {
    for (const q of SAMPLE_POINTS) {
        assertPointClose(mapPoint(after, q), world(mapPoint(before, q)));
    }
}

/**
 * 外枠を求める（選択のツール・表示倍率1）。
 * @param {Object[]} parts パーツ
 * @returns {Object} 外枠
 */
function frameOf(parts) {
    return collectPartTransformFrame({ mode: OperationMode.SELECT, parts, resolveArt, viewScale: 1 });
}

/**
 * 拡大縮小を呼ぶ。
 * @param {Object[]} parts 対象のパーツ
 * @param {Object} drag `handle`・`pointer` と省略できる引数
 * @returns {Object} 結果
 */
function scale(parts, drag) {
    return resolvePartScaleDrag({
        frame: frameOf(parts),
        parts,
        keepAspect: false,
        fromCenter: false,
        step: null,
        previous: { scaleX: 1, scaleY: 1 },
        ...drag,
    });
}

describe('resolvePartFlip', () => {
    it('1枚・横：原点を通る縦の線で写す。位置は変わらず、角度の符号と flipX が変わる', () => {
        const before = part('a', { x: 100, y: 50, rotation: 30, scaleX: 2, scaleY: 3 });
        const changes = resolvePartFlip({ parts: [before], resolveArt, viewScale: 1, axis: PART_FLIP_AXIS.HORIZONTAL });
        assert.equal(changes.length, 1);
        const after = changes[0].values;
        assert.equal(changes[0].id, 'a');
        assert.deepEqual({ x: after.x, y: after.y, rotation: after.rotation, flipX: after.flipX, flipY: after.flipY }, { x: 100, y: 50, rotation: -30, flipX: true, flipY: false });
        assert.equal(after.scaleX, 2);
        assertMapsLike(before, after, (w) => ({ x: 100 - (w.x - 100), y: w.y }));
    });

    it('1枚・縦：原点を通る横の線で写す', () => {
        const before = part('a', { x: 100, y: 50, rotation: 30, flipX: true });
        const after = resolvePartFlip({ parts: [before], resolveArt, viewScale: 1, axis: PART_FLIP_AXIS.VERTICAL })[0].values;
        assert.equal(after.flipY, true);
        assert.equal(after.rotation, -30);
        assertMapsLike(before, after, (w) => ({ x: w.x, y: 50 - (w.y - 50) }));
    });

    it('2回で元の値に戻る（180°は180のまま）', () => {
        for (const rotation of [30, 180, -90, 0]) {
            const before = part('a', { x: 5, y: 6, rotation, scaleX: 2 });
            const once = resolvePartFlip({ parts: [before], resolveArt, viewScale: 1, axis: PART_FLIP_AXIS.HORIZONTAL })[0].values;
            const twice = resolvePartFlip({ parts: [{ ...before, ...once }], resolveArt, viewScale: 1, axis: PART_FLIP_AXIS.HORIZONTAL })[0].values;
            assert.deepEqual(twice, { x: 5, y: 6, rotation, scaleX: 2, scaleY: 1, flipX: false, flipY: false });
        }
    });

    it('複数・横：全体の外枠の中心を通る縦の線で写す', () => {
        const parts = [part('a', { x: 0, y: 0, rotation: 20 }), part('b', { x: 100, y: 40, flipY: true })];
        // 外枠の和は各パーツの角（傾いたものも含む）の縦横の範囲。反転の軸の中心は同じ外枠で求めた値を使う。
        const frame = frameOf(parts);
        const cx = (frame.frame.bounds.minX + frame.frame.bounds.maxX) / 2;
        const changes = resolvePartFlip({ parts, resolveArt, viewScale: 1, axis: PART_FLIP_AXIS.HORIZONTAL });
        assert.deepEqual(changes.map((c) => c.id), ['a', 'b']);
        changes.forEach((change, i) => {
            assertMapsLike(parts[i], change.values, (w) => ({ x: 2 * cx - w.x, y: w.y }));
        });
    });

    it('複数・縦：全体の外枠の中心を通る横の線で写す', () => {
        const parts = [part('a', { x: 0, y: 0 }), part('b', { x: 100, y: 40, rotation: -45 })];
        const bounds = frameOf(parts).frame.bounds;
        const cy = (bounds.minY + bounds.maxY) / 2;
        const changes = resolvePartFlip({ parts, resolveArt, viewScale: 1, axis: PART_FLIP_AXIS.VERTICAL });
        changes.forEach((change, i) => {
            assertMapsLike(parts[i], change.values, (w) => ({ x: w.x, y: 2 * cy - w.y }));
        });
    });

    it('隠したパーツは対象にならない。表示しているものが0枚・未知の軸は null', () => {
        const hidden = part('a', { visible: false });
        assert.equal(resolvePartFlip({ parts: [hidden], resolveArt, viewScale: 1, axis: PART_FLIP_AXIS.HORIZONTAL }), null);
        assert.equal(resolvePartFlip({ parts: [], resolveArt, viewScale: 1, axis: PART_FLIP_AXIS.HORIZONTAL }), null);
        assert.equal(resolvePartFlip({ parts: [part('a')], resolveArt, viewScale: 1, axis: 'diagonal' }), null);
        const changes = resolvePartFlip({ parts: [hidden, part('b', { x: 3 })], resolveArt, viewScale: 1, axis: PART_FLIP_AXIS.HORIZONTAL });
        assert.deepEqual(changes.map((c) => c.id), ['b']);
    });

    it('複数で外枠が求まらないとき（読み込み中だけ）は null、ツールは見ない', () => {
        const parts = [part('x'), part('y')];
        assert.equal(resolvePartFlip({ parts, resolveArt: () => ({ status: CANVAS_ART_STATUS.LOADING }), viewScale: 1, axis: PART_FLIP_AXIS.HORIZONTAL }), null);
        assert.ok(resolvePartFlip({ parts: [part('a')], resolveArt, viewScale: 1, axis: PART_FLIP_AXIS.VERTICAL }));
    });
});

describe('resolvePartRotationDrag', () => {
    const origin = { x: 200, y: 50 };

    it('1枚：中心は原点の位置。時計回りに90°回すと角度が足され、位置は変わらない', () => {
        const before = part('a', { x: 100, y: 50, rotation: 30 });
        const result = resolvePartRotationDrag({ frame: frameOf([before]), parts: [before], origin, pointer: { x: 100, y: 150 }, previousRaw: 0, snapToStep: false });
        const after = result.changes[0].values;
        assert.ok(Math.abs(result.angle - Math.PI / 2) < 1e-12);
        assert.ok(Math.abs(after.rotation - 120) < 1e-9);
        assert.deepEqual({ x: after.x, y: after.y }, { x: 100, y: 50 });
        assertMapsLike(before, after, (w) => {
            const r = rotatePointByDegrees({ x: w.x - 100, y: w.y - 50 }, 90);
            return { x: 100 + r.x, y: 50 + r.y };
        });
    });

    it('角度は -180 より大きく 180 以下へそろう', () => {
        const before = part('a', { x: 100, y: 50, rotation: 170 });
        const result = resolvePartRotationDrag({ frame: frameOf([before]), parts: [before], origin, pointer: { x: 100, y: 150 }, previousRaw: 0, snapToStep: false });
        assert.ok(Math.abs(result.changes[0].values.rotation - (-100)) < 1e-9);
    });

    it('Shift：ちょうどの15°の倍数', () => {
        const before = part('a', { x: 100, y: 50 });
        const rad = (20 * Math.PI) / 180;
        const pointer = { x: 100 + 100 * Math.cos(rad), y: 50 + 100 * Math.sin(rad) };
        const result = resolvePartRotationDrag({ frame: frameOf([before]), parts: [before], origin, pointer, previousRaw: 0, snapToStep: true });
        assert.equal(result.changes[0].values.rotation, 15);
        assert.ok(result.raw > 0 && Math.abs(result.raw - rad) < 1e-9);
    });

    it('previousRaw を引き継ぐ（中心にカーソルが重なると直前のまま）', () => {
        const before = part('a', { x: 100, y: 50 });
        const result = resolvePartRotationDrag({ frame: frameOf([before]), parts: [before], origin, pointer: { x: 100, y: 50 }, previousRaw: 1, snapToStep: false });
        assert.equal(result.raw, 1);
    });

    it('複数：押した時点の外枠の中心のまわりに全体を回し、倍率・反転は同じ', () => {
        const parts = [part('a', { x: 0, y: 0, scaleX: 2 }), part('b', { x: 100, y: 40, rotation: 45, flipX: true })];
        const frame = frameOf(parts);
        const c = frame.pivot;
        const result = resolvePartRotationDrag({
            frame,
            parts,
            origin: { x: c.x + 100, y: c.y },
            pointer: { x: c.x, y: c.y + 100 },
            previousRaw: 0,
            snapToStep: false,
        });
        result.changes.forEach((change, i) => {
            assert.equal(change.values.scaleX, parts[i].scaleX);
            assert.equal(change.values.flipX, parts[i].flipX);
            assertMapsLike(parts[i], change.values, (w) => {
                const r = rotatePointByDegrees({ x: w.x - c.x, y: w.y - c.y }, 90);
                return { x: c.x + r.x, y: c.y + r.y };
            });
        });
    });
});

describe('resolvePartScaleDrag：1枚', () => {
    it('角度0・e のハンドル：横だけ拡大し、左の辺が動かない', () => {
        const before = part('a', { x: 100, y: 50 });
        const { changes, applied } = scale([before], { handle: 'e', pointer: { x: 120, y: 60 } });
        const after = changes[0].values;
        assert.equal(after.scaleX, 2);
        assert.equal(after.scaleY, 1);
        assert.deepEqual(applied, { scaleX: 2, scaleY: 1 });
        assertMapsLike(before, after, (w) => ({ x: 100 + 2 * (w.x - 100), y: w.y }));
    });

    it('傾いたパーツ：パーツの向きで引く。画面の変換は R(θ)∘(o+K(v−o))∘R(−θ)', () => {
        const before = part('a', { x: 100, y: 0, rotation: 90 });
        // 向きの座標の外枠は x:0..10, y:-100..-80。pointer を向きの座標の (20, -90) にする。
        const pointer = rotatePointByDegrees({ x: 20, y: -90 }, 90);
        const { changes } = scale([before], { handle: 'e', pointer });
        const after = changes[0].values;
        assert.ok(Math.abs(after.scaleX - 2) < 1e-9);
        assert.equal(after.scaleY, 1);
        assert.equal(after.rotation, 90);
        assertMapsLike(before, after, (w) => {
            const v = rotatePointByDegrees(w, -90);
            return rotatePointByDegrees({ x: 0 + 2 * (v.x - 0), y: v.y }, 90);
        });
    });

    it('任意の角度・縦横で違う倍率・fromCenter：点が画面の変換と一致する（ゆがまない）', () => {
        const before = part('a', { x: 30, y: 40, rotation: 33, scaleX: 1.5, scaleY: 0.7, flipY: true });
        const frame = frameOf([before]);
        const b = frame.frame.bounds;
        const pointerV = { x: b.maxX + 12, y: b.maxY + 5 };
        const pointer = rotatePointByDegrees(pointerV, 33);
        const { changes } = scale([before], { handle: 'se', pointer, fromCenter: true });
        const after = changes[0].values;
        const o = { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 };
        const kx = (pointerV.x - o.x) / (b.maxX - o.x);
        const ky = (pointerV.y - o.y) / (b.maxY - o.y);
        assertMapsLike(before, after, (w) => {
            const v = rotatePointByDegrees(w, -33);
            return rotatePointByDegrees({ x: o.x + kx * (v.x - o.x), y: o.y + ky * (v.y - o.y) }, 33);
        });
        assert.equal(after.rotation, 33);
    });

    it('反対側を越えると反転が切り替わり、倍率は正のまま', () => {
        const before = part('a', { x: 100, y: 50 });
        const { changes, applied } = scale([before], { handle: 'e', pointer: { x: 90, y: 60 } });
        const after = changes[0].values;
        assert.equal(after.flipX, true);
        assert.equal(after.scaleX, 1);
        assert.equal(applied.scaleX, -1);
        assertMapsLike(before, after, (w) => ({ x: 100 - (w.x - 100), y: w.y }));
    });

    it('Shift：角のハンドルは縦横を同じ大きさで拡大する', () => {
        const before = part('a', { x: 100, y: 50, scaleX: 2, scaleY: 0.5 });
        const frame = frameOf([before]);
        const b = frame.frame.bounds;
        const { changes } = scale([before], { handle: 'se', pointer: { x: b.minX + (b.maxX - b.minX) * 3, y: b.minY + 1 }, keepAspect: true });
        const after = changes[0].values;
        assert.ok(Math.abs(after.scaleX / before.scaleX - after.scaleY / before.scaleY) < 1e-9);
    });

    it('倍率の範囲の端で止まる。applied も収めた値（次の previous）', () => {
        const before = part('a', { x: 0, y: 0, scaleX: 50 });
        const { changes, applied } = scale([before], { handle: 'e', pointer: { x: 1e6, y: 0 } });
        assert.equal(changes[0].values.scaleX, 100);
        assert.equal(applied.scaleX, 2);
        const small = scale([part('a', { scaleX: 0.02 })], { handle: 'e', pointer: { x: 0.0001, y: 0 } });
        assert.equal(small.changes[0].values.scaleX, 0.01);
        assert.ok(Math.abs(small.applied.scaleX - 0.5) < 1e-12);
    });

    it('Shift の範囲：片方の軸が端に着いたら、もう片方も同じ割合で止まる', () => {
        const before = part('a', { scaleX: 50, scaleY: 1 });
        const b = frameOf([before]).frame.bounds;
        const { changes } = scale([before], { handle: 'se', pointer: { x: b.minX + (b.maxX - b.minX) * 10, y: b.minY + (b.maxY - b.minY) * 10 }, keepAspect: true });
        assert.equal(changes[0].values.scaleX, 100);
        assert.equal(changes[0].values.scaleY, 2);
    });

    it('刻み：90°の倍数のときだけ丸め、それ以外の角度では丸めない', () => {
        const flat = part('a', { x: 0, y: 0 });
        const snapped = scale([flat], { handle: 'e', pointer: { x: 17.3, y: 0 }, step: 5 });
        assert.equal(snapped.changes[0].values.scaleX, 1.5);
        const rotated = part('a', { x: 0, y: 0, rotation: 90 });
        const quarter = scale([rotated], { handle: 'e', pointer: rotatePointByDegrees({ x: 17.3, y: 0 }, 90), step: 5 });
        assert.equal(quarter.changes[0].values.scaleX, 1.5);
        const tilted = part('a', { x: 0, y: 0, rotation: 30 });
        const free = scale([tilted], { handle: 'e', pointer: rotatePointByDegrees({ x: 17.3, y: 0 }, 30), step: 5 });
        assert.ok(Math.abs(free.changes[0].values.scaleX - 1.73) < 1e-9);
    });
});

describe('resolvePartScaleDrag：複数', () => {
    const parts = [part('a', { x: 0, y: 0, rotation: 25, scaleX: 2 }), part('b', { x: 100, y: 40, rotation: 70, flipX: true })];

    /**
     * 複数の拡大縮小を呼び、全体の変換 `o + K·(w − o)` で点が一致することを確かめる。
     * @param {Object} drag 引数
     * @param {number} kx 期待する横の符号つきの倍率
     * @param {number} ky 期待する縦の符号つきの倍率
     * @param {{x: number, y: number}} o 動かない点
     * @returns {Object} 結果
     */
    function checkMulti(drag, kx, ky, o) {
        const result = scale(parts, drag);
        result.changes.forEach((change, i) => {
            assertMapsLike(parts[i], change.values, (w) => ({ x: o.x + kx * (w.x - o.x), y: o.y + ky * (w.y - o.y) }));
        });
        return result;
    }

    it('角を引いて拡大：比を保って全体を拡大する。反対側の角が動かない', () => {
        const b = frameOf(parts).frame.bounds;
        const result = checkMulti({ handle: 'se', pointer: { x: b.minX + (b.maxX - b.minX) * 2, y: b.minY + (b.maxY - b.minY) * 2 } }, 2, 2, { x: b.minX, y: b.minY });
        assert.equal(result.changes[0].values.scaleX, 4);
        assert.equal(result.changes[0].values.scaleY, 2);
        assert.equal(result.changes[0].values.rotation, 25);
    });

    it('辺を引いても縦横の比が保たれる', () => {
        const b = frameOf(parts).frame.bounds;
        const o = { x: b.minX, y: (b.minY + b.maxY) / 2 };
        checkMulti({ handle: 'e', pointer: { x: b.minX + (b.maxX - b.minX) * 1.5, y: 0 } }, 1.5, 1.5, o);
    });

    it('横に越える（Σ = H）：角度の符号と反転が切り替わる', () => {
        const b = frameOf(parts).frame.bounds;
        const o = { x: b.minX, y: b.minY };
        const result = checkMulti({ handle: 'se', pointer: { x: b.minX - (b.maxX - b.minX), y: b.minY + (b.maxY - b.minY) * 1 }, keepAspect: true }, -1, 1, o);
        assert.equal(result.changes[0].values.rotation, -25);
        assert.equal(result.changes[0].values.flipX, true);
    });

    it('縦に越える（Σ = V）・両方越える（Σ = −I）', () => {
        const b = frameOf(parts).frame.bounds;
        const o = { x: b.minX, y: b.minY };
        const w = b.maxX - b.minX;
        const h = b.maxY - b.minY;
        const vertical = checkMulti({ handle: 'se', pointer: { x: b.minX + w * 2, y: b.minY - h * 2 } }, 2, -2, o);
        assert.equal(vertical.changes[0].values.flipY, true);
        const both = checkMulti({ handle: 'se', pointer: { x: b.minX - w * 2, y: b.minY - h * 2 } }, -2, -2, o);
        assert.equal(both.changes[0].values.rotation, 25);
        assert.equal(both.changes[0].values.flipX, true);
        assert.equal(both.changes[0].values.flipY, true);
    });

    it('どれか1枚が端に着いたら全体が止まる', () => {
        const wide = [part('a', { scaleX: 90 }), part('b', { x: 200, scaleX: 1 })];
        const b = frameOf(wide).frame.bounds;
        const { changes, applied } = scale(wide, { handle: 'se', pointer: { x: b.minX + (b.maxX - b.minX) * 50, y: b.minY + (b.maxY - b.minY) * 50 } });
        assert.ok(Math.abs(changes[0].values.scaleX - 100) < 1e-9);
        assert.ok(Math.abs(changes[1].values.scaleX - 100 / 90) < 1e-9);
        assert.ok(Math.abs(applied.scaleX - 100 / 90) < 1e-9);
        assert.equal(applied.scaleX, applied.scaleY);
    });

    it('Alt（fromCenter）：外枠の中心が動かない', () => {
        const b = frameOf(parts).frame.bounds;
        const o = { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 };
        checkMulti({ handle: 'se', pointer: { x: o.x + (b.maxX - o.x) * 0.5, y: o.y + (b.maxY - o.y) * 0.5 }, fromCenter: true }, 0.5, 0.5, o);
    });
});
