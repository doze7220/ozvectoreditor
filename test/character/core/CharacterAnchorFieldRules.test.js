/**
 * 責務: CharacterAnchorFieldRules（アンカーの欄の表示・入力からの後の値）の振る舞いを検証する。
 */
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import {
    CHARACTER_ANCHOR_FIELD,
    buildCharacterAnchorFieldView,
    resolveCharacterAnchorFieldInput,
} from '../../../js/character/core/CharacterAnchorFieldRules.js';
import { resolveCharacterAnchorPose } from '../../../js/character/core/CharacterAnchorRules.js';

/**
 * テスト用のパーツを作る。
 * @param {string} id 識別子
 * @param {Object} [overrides] 上書きする値
 * @returns {Object}
 */
function makePart(id, overrides = {}) {
    return { id, x: 100, y: 50, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false, visible: true, ...overrides };
}

/**
 * テスト用のアンカーを作る。
 * @param {Object} [overrides] 上書きする値
 * @returns {Object}
 */
function makeAnchor(overrides = {}) {
    return { id: 'a1', name: 'a1', parentId: null, x: 10, y: 20, angle: 30, ...overrides };
}

/**
 * 2つの数がほぼ等しいことを確かめる。
 * @param {number} actual 実際の値
 * @param {number} expected 期待する値
 */
function near(actual, expected) {
    assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`);
}

describe('buildCharacterAnchorFieldView', () => {
    test('アンカーが無ければ押せず全部空', () => {
        const view = buildCharacterAnchorFieldView({ anchor: null, parts: [] });
        assert.equal(view.disabled, true);
        for (const key of Object.values(CHARACTER_ANCHOR_FIELD)) {
            assert.deepEqual(view[key], { text: '' });
        }
    });

    test('親が原点なら全体と相対は同じ数', () => {
        const view = buildCharacterAnchorFieldView({ anchor: makeAnchor({ x: 1.234, angle: -45 }), parts: [] });
        assert.equal(view.disabled, false);
        assert.deepEqual(view.worldX, { text: '1.23' });
        assert.deepEqual(view.x, { text: '1.23' });
        assert.deepEqual(view.worldY, view.y);
        assert.deepEqual(view.worldAngle, { text: '-45' });
        assert.deepEqual(view.angle, { text: '-45' });
    });

    test('親がパーツなら全体は親を通した値、相対はアンカーの値', () => {
        const parts = [makePart('p', { x: 100, y: 50 })];
        const view = buildCharacterAnchorFieldView({ anchor: makeAnchor({ parentId: 'p' }), parts });
        assert.deepEqual(view.x, { text: '10' });
        assert.notDeepEqual(view.worldX, view.x);
    });

    test('親が今のパーツに無ければ原点の子として同じ数', () => {
        const view = buildCharacterAnchorFieldView({ anchor: makeAnchor({ parentId: 'gone' }), parts: [makePart('p')] });
        assert.deepEqual(view.worldX, view.x);
        assert.deepEqual(view.worldAngle, view.angle);
    });
});

describe('resolveCharacterAnchorFieldInput', () => {
    const anchor = makeAnchor();

    test('数でない・空・知らない欄・アンカー無しは null', () => {
        for (const text of ['', '  ', 'abc', 'Infinity']) {
            assert.equal(resolveCharacterAnchorFieldInput({ field: CHARACTER_ANCHOR_FIELD.X, text, anchor, parts: [] }), null);
        }
        assert.equal(resolveCharacterAnchorFieldInput({ field: 'unknown', text: '1', anchor, parts: [] }), null);
        assert.equal(resolveCharacterAnchorFieldInput({ field: CHARACTER_ANCHOR_FIELD.X, text: '1', anchor: null, parts: [] }), null);
    });

    test('相対のX・Y・角度はその値（角度は範囲へそろえ、-0は0）', () => {
        const x = resolveCharacterAnchorFieldInput({ field: CHARACTER_ANCHOR_FIELD.X, text: '7', anchor, parts: [] });
        assert.deepEqual(x, { x: 7, y: 20, angle: 30 });
        const y = resolveCharacterAnchorFieldInput({ field: CHARACTER_ANCHOR_FIELD.Y, text: '-0', anchor, parts: [] });
        assert.ok(Object.is(y.y, 0));
        const angle = resolveCharacterAnchorFieldInput({ field: CHARACTER_ANCHOR_FIELD.ANGLE, text: '190', anchor, parts: [] });
        assert.deepEqual(angle, { x: 10, y: 20, angle: -170 });
    });

    test('前と同じ値は null', () => {
        assert.equal(resolveCharacterAnchorFieldInput({ field: CHARACTER_ANCHOR_FIELD.X, text: '10', anchor, parts: [] }), null);
        assert.equal(resolveCharacterAnchorFieldInput({ field: CHARACTER_ANCHOR_FIELD.ANGLE, text: '30', anchor, parts: [] }), null);
        assert.equal(resolveCharacterAnchorFieldInput({ field: CHARACTER_ANCHOR_FIELD.WORLD_X, text: '10', anchor, parts: [] }), null);
        assert.equal(resolveCharacterAnchorFieldInput({ field: CHARACTER_ANCHOR_FIELD.WORLD_ANGLE, text: '30', anchor, parts: [] }), null);
    });

    test('親が原点なら全体の欄は相対の欄と同じ結果', () => {
        const world = resolveCharacterAnchorFieldInput({ field: CHARACTER_ANCHOR_FIELD.WORLD_X, text: '7', anchor, parts: [] });
        assert.deepEqual(world, { x: 7, y: 20, angle: 30 });
        const angle = resolveCharacterAnchorFieldInput({ field: CHARACTER_ANCHOR_FIELD.WORLD_ANGLE, text: '-90', anchor, parts: [] });
        assert.deepEqual(angle, { x: 10, y: 20, angle: -90 });
    });

    test('全体の欄に入れた値が、そのまま画面の位置・角度になる（親が回転・反転・縦横で違う倍率）', () => {
        const parents = [
            makePart('p', { rotation: 40 }),
            makePart('p', { flipX: true, rotation: 25 }),
            makePart('p', { scaleX: 2, scaleY: 0.5, rotation: 60 }),
            makePart('p', { flipY: true, scaleX: 1.5, scaleY: 3, rotation: -75 }),
        ];
        for (const parent of parents) {
            const parts = [parent];
            const base = makeAnchor({ parentId: 'p' });
            const world = resolveCharacterAnchorPose(base, parts);
            const cases = [
                [CHARACTER_ANCHOR_FIELD.WORLD_X, '321.5', (w) => { near(w.x, 321.5); near(w.y, world.y); near(w.angle, world.angle); }],
                [CHARACTER_ANCHOR_FIELD.WORLD_Y, '-88.25', (w) => { near(w.x, world.x); near(w.y, -88.25); near(w.angle, world.angle); }],
                [CHARACTER_ANCHOR_FIELD.WORLD_ANGLE, '120', (w) => { near(w.x, world.x); near(w.y, world.y); near(w.angle, 120); }],
            ];
            for (const [field, text, check] of cases) {
                const change = resolveCharacterAnchorFieldInput({ field, text, anchor: base, parts });
                assert.ok(change, field);
                check(resolveCharacterAnchorPose({ ...base, ...change }, parts));
            }
        }
    });

    test('全体のXを替えても向き（相対の角度）は変わらない、全体の角度を替えても相対の位置は変わらない', () => {
        const parts = [makePart('p', { rotation: 40 })];
        const base = makeAnchor({ parentId: 'p' });
        const moved = resolveCharacterAnchorFieldInput({ field: CHARACTER_ANCHOR_FIELD.WORLD_X, text: '500', anchor: base, parts });
        assert.equal(moved.angle, 30);
        const turned = resolveCharacterAnchorFieldInput({ field: CHARACTER_ANCHOR_FIELD.WORLD_ANGLE, text: '120', anchor: base, parts });
        assert.equal(turned.x, 10);
        assert.equal(turned.y, 20);
    });

    test('親の変換が逆にできなければ全体の欄は null', () => {
        const parts = [makePart('p', { scaleX: 0 })];
        const base = makeAnchor({ parentId: 'p' });
        assert.equal(resolveCharacterAnchorFieldInput({ field: CHARACTER_ANCHOR_FIELD.WORLD_X, text: '5', anchor: base, parts }), null);
    });

    test('相互の表示：入れた全体の値が表示に戻る', () => {
        const parts = [makePart('p', { rotation: 40, scaleX: 2 })];
        const base = makeAnchor({ parentId: 'p' });
        const change = resolveCharacterAnchorFieldInput({ field: CHARACTER_ANCHOR_FIELD.WORLD_Y, text: '12.5', anchor: base, parts });
        const view = buildCharacterAnchorFieldView({ anchor: { ...base, ...change }, parts });
        assert.equal(view.worldY.text, '12.5');
    });
});
