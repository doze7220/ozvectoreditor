/**
 * 責務: CharacterAnchorTransformRulesのアンカーの操作（動かす・矢印キー・回す・付け直す）の後の値を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    resolveCharacterAnchorMoveDrag,
    resolveCharacterAnchorOffset,
    resolveCharacterAnchorRotationDrag,
    resolveCharacterAnchorRelink,
} from '../../../js/character/core/CharacterAnchorTransformRules.js';
import { resolveCharacterAnchorPose, toCharacterAnchorWorldPose } from '../../../js/character/core/CharacterAnchorRules.js';
import { CANVAS_ART_STATUS, MISSING_ART } from '../../../js/character/core/CanvasArtRules.js';

const EPS = 1e-9;

/**
 * 数がほぼ等しいと確かめる。
 * @param {number} actual 実際の値
 * @param {number} expected 期待する値
 */
function near(actual, expected) {
    assert.ok(Math.abs(actual - expected) < EPS, `${actual} != ${expected}`);
}

/**
 * パーツを作る。
 * @param {string} id 識別子
 * @param {Object} [values] 上書きする値
 * @returns {Object} パーツ
 */
function part(id, values = {}) {
    return { id, canvasId: `c-${id}`, canvasName: id, visible: true, x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false, ...values };
}

/**
 * アンカーを作る。
 * @param {string|null} parentId 親
 * @param {number} x 相対x
 * @param {number} y 相対y
 * @param {number} angle 相対角度
 * @returns {Object} アンカー
 */
function anchor(parentId, x, y, angle) {
    return { id: 'a', name: 'a', parentId, x, y, angle, extra: 1 };
}

/** 空の印（四角で当たる）の絵の控え。 */
const EMPTY_ART = Object.freeze({ ...MISSING_ART, status: CANVAS_ART_STATUS.EMPTY });

/**
 * どのキャンバスも空の印の絵の控えを返す。
 * @returns {Object} 絵の控え
 */
function resolveArt() {
    return EMPTY_ART;
}

/** 親が回転・反転・縦横で違う倍率のパーツ。 */
const SKEWED = part('p', { x: 40, y: -10, rotation: 30, scaleX: 2, scaleY: 0.5, flipX: true });

/**
 * 結果の値を適用したアンカーのキャラ全体の位置・角度を求める。
 * @param {Object} base 元のアンカー
 * @param {Object} values 後の値
 * @param {Object[]} parts パーツの並び
 * @returns {{x: number, y: number, angle: number}} キャラ全体の値
 */
function worldAfter(base, values, parts) {
    return resolveCharacterAnchorPose({ ...base, ...values }, parts);
}

describe('resolveCharacterAnchorMoveDrag', () => {
    const base = { anchor: anchor(null, 10, 20, 45), parts: [], pressWorld: { x: 10, y: 20 }, constrained: false, activeStep: null, ctrl: false };

    it('親が原点なら引いた量だけ動き、角度は前のまま', () => {
        const values = resolveCharacterAnchorMoveDrag({ ...base, pointer: { x: 15, y: 17 } });
        assert.deepEqual(values, { x: 15, y: 17, angle: 45 });
    });

    it('Shift で横・縦・斜め45°に限定する', () => {
        const values = resolveCharacterAnchorMoveDrag({ ...base, pointer: { x: 30, y: 21 }, constrained: true });
        assert.deepEqual(values, { x: 30, y: 20, angle: 45 });
    });

    it('刻みがあればアンカーの位置を刻みの目に乗せ、Ctrl なら丸めない', () => {
        const snapped = resolveCharacterAnchorMoveDrag({ ...base, pointer: { x: 13, y: 24 }, activeStep: 10 });
        assert.deepEqual(snapped, { x: 10, y: 20, angle: 45 });
        const free = resolveCharacterAnchorMoveDrag({ ...base, pointer: { x: 13, y: 24 }, activeStep: 10, ctrl: true });
        assert.deepEqual(free, { x: 13, y: 24, angle: 45 });
    });

    it('親が回転・反転・縦横で違う倍率でも、画面の位置が引いた量だけ動き、親は変わらない', () => {
        const target = anchor('p', 12, -7, 20);
        const parts = [SKEWED];
        const before = resolveCharacterAnchorPose(target, parts);
        const values = resolveCharacterAnchorMoveDrag({ ...base, anchor: target, parts, pressWorld: { x: 0, y: 0 }, pointer: { x: 30, y: -14 } });
        const after = worldAfter(target, values, parts);
        near(after.x, before.x + 30);
        near(after.y, before.y - 14);
        near(after.angle, before.angle);
        assert.equal(values.angle, 20);
        assert.deepEqual(target, anchor('p', 12, -7, 20));
    });

    it('親の変換が逆にできなければ null', () => {
        const parts = [part('p', { scaleX: 0 })];
        assert.equal(resolveCharacterAnchorMoveDrag({ ...base, anchor: anchor('p', 1, 1, 0), parts, pointer: { x: 5, y: 5 } }), null);
    });
});

describe('resolveCharacterAnchorOffset', () => {
    it('キャラ全体の位置へずらす量を足す（丸めない）', () => {
        assert.deepEqual(resolveCharacterAnchorOffset({ anchor: anchor(null, 1, 2, 90), parts: [], delta: { dx: 0.5, dy: -3 } }), { x: 1.5, y: -1, angle: 90 });
    });

    it('親が回転・反転・縦横で違う倍率でも画面の位置がずらした量だけ動く', () => {
        const target = anchor('p', 5, 6, 10);
        const parts = [SKEWED];
        const before = resolveCharacterAnchorPose(target, parts);
        const values = resolveCharacterAnchorOffset({ anchor: target, parts, delta: { dx: 8, dy: 8 } });
        const after = worldAfter(target, values, parts);
        near(after.x, before.x + 8);
        near(after.y, before.y + 8);
        near(after.angle, before.angle);
    });

    it('-0 を 0 にする', () => {
        const values = resolveCharacterAnchorOffset({ anchor: anchor(null, 1, 0, 0), parts: [], delta: { dx: -1, dy: 0 } });
        assert.ok(Object.is(values.x, 0));
        assert.ok(Object.is(values.y, 0));
    });
});

describe('resolveCharacterAnchorRotationDrag', () => {
    const base = { anchor: anchor(null, 10, 10, 0), parts: [], snapToStep: false };

    it('カーソルの方を向く（下は90度・左は180度）', () => {
        assert.deepEqual(resolveCharacterAnchorRotationDrag({ ...base, pointer: { x: 10, y: 50 } }), { x: 10, y: 10, angle: 90 });
        assert.deepEqual(resolveCharacterAnchorRotationDrag({ ...base, pointer: { x: -30, y: 10 } }), { x: 10, y: 10, angle: 180 });
    });

    it('Shift でキャラ全体の角度が15度の倍数になる', () => {
        const values = resolveCharacterAnchorRotationDrag({ ...base, pointer: { x: 10 + 100, y: 10 + 100 * Math.tan((22 * Math.PI) / 180) }, snapToStep: true });
        near(values.angle, 15);
        const second = resolveCharacterAnchorRotationDrag({ ...base, pointer: { x: 10 + 100, y: 10 + 100 * Math.tan((23 * Math.PI) / 180) }, snapToStep: true });
        near(second.angle, 30);
    });

    it('アンカーの位置に重なると null', () => {
        assert.equal(resolveCharacterAnchorRotationDrag({ ...base, pointer: { x: 10, y: 10 } }), null);
    });

    it('親が回転・反転・縦横で違う倍率でも、キャラ全体の向きがカーソルの方を向き、位置と親は変わらない', () => {
        const target = anchor('p', 5, 6, 10);
        const parts = [SKEWED];
        const world = resolveCharacterAnchorPose(target, parts);
        const pointer = { x: world.x + 20, y: world.y + 20 };
        const values = resolveCharacterAnchorRotationDrag({ anchor: target, parts, pointer, snapToStep: false });
        const after = worldAfter(target, values, parts);
        near(after.angle, 45);
        near(after.x, world.x);
        near(after.y, world.y);
        assert.equal(values.x, 5);
        assert.equal(values.y, 6);
    });

    it('Shift で親が回転・反転していてもキャラ全体の角度が15度の倍数', () => {
        const target = anchor('p', 5, 6, 10);
        const parts = [SKEWED];
        const world = resolveCharacterAnchorPose(target, parts);
        const values = resolveCharacterAnchorRotationDrag({ anchor: target, parts, pointer: { x: world.x + 30, y: world.y + 11 }, snapToStep: true });
        const after = worldAfter(target, values, parts);
        near(Math.abs(after.angle / 15 - Math.round(after.angle / 15)), 0);
    });
});

describe('resolveCharacterAnchorRelink', () => {
    const parts = [part('A', { x: 100, y: 0 }), part('B', { x: 0, y: 100, rotation: 90, scaleX: 2, scaleY: 3, flipY: true }), part('H', { x: 300, y: 300, visible: false })];
    const base = { parts, resolveArt, viewScale: 1, tolerancePx: 4 };

    it('パーツに当てるとそのパーツが新しい親で、画面の位置と向きが保たれる', () => {
        const target = anchor(null, 50, 60, 30);
        const result = resolveCharacterAnchorRelink({ ...base, anchor: target, point: { x: 0, y: 100 } });
        assert.equal(result.parentId, 'B');
        const world = resolveCharacterAnchorPose(target, parts);
        const back = toCharacterAnchorWorldPose(parts[1], result);
        near(back.x, world.x);
        near(back.y, world.y);
        near(back.angle, world.angle);
    });

    it('隠したパーツには当たらない', () => {
        assert.equal(resolveCharacterAnchorRelink({ ...base, anchor: anchor('A', 1, 1, 0), point: { x: 300, y: 300 } }), null);
    });

    it('原点の近く（画面の上で8px以内）なら原点が新しい親になる', () => {
        const target = anchor('A', 5, 6, 40);
        const result = resolveCharacterAnchorRelink({ ...base, anchor: target, point: { x: 3, y: 4 } });
        const world = resolveCharacterAnchorPose(target, parts);
        assert.equal(result.parentId, null);
        near(result.x, world.x);
        near(result.y, world.y);
        near(result.angle, world.angle);
    });

    it('表示倍率が大きいと原点の近くの範囲がキャラクターの座標で狭くなる', () => {
        assert.equal(resolveCharacterAnchorRelink({ ...base, viewScale: 4, anchor: anchor('A', 5, 6, 0), point: { x: 3, y: 4 } }), null);
        assert.equal(resolveCharacterAnchorRelink({ ...base, viewScale: 4, anchor: anchor('A', 5, 6, 0), point: { x: 1, y: 1 } }).parentId, null);
    });

    it('どのパーツにも原点にも当たらなければ null', () => {
        assert.equal(resolveCharacterAnchorRelink({ ...base, anchor: anchor('A', 1, 1, 0), point: { x: 500, y: 500 } }), null);
    });

    it('今の親と同じなら null（親が見つからないアンカーは原点が今の親）', () => {
        assert.equal(resolveCharacterAnchorRelink({ ...base, anchor: anchor('A', 1, 1, 0), point: { x: 100, y: 0 } }), null);
        assert.equal(resolveCharacterAnchorRelink({ ...base, anchor: anchor('GONE', 1, 1, 0), point: { x: 1, y: 1 } }), null);
        assert.equal(resolveCharacterAnchorRelink({ ...base, anchor: anchor(null, 1, 1, 0), point: { x: 1, y: 1 } }), null);
    });

    it('親の変換が逆にできなければ null', () => {
        const flat = [part('Z', { x: 100, y: 0, scaleX: 0 })];
        assert.equal(resolveCharacterAnchorRelink({ ...base, parts: flat, anchor: anchor(null, 5, 5, 0), point: { x: 100, y: 0 } }), null);
    });
});
