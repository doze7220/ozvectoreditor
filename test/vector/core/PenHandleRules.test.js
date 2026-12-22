/**
 * 【責務】PenHandleRules（ペンのヒゲの向き・長さ・描くヒゲの一覧）の単体テスト。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolvePenHandles, penHandleViewOf } from '../../../js/vector/core/PenHandleRules.js';
import { isSmoothAnchor } from '../../../js/common/shapes/BezierHandle.js';

const anchor = { x: 100, y: 100 };

/** 既定の引数に上書きを足して呼ぶ補助。 */
function resolve(overrides) {
    return resolvePenHandles({
        anchor,
        pressPoint: anchor,
        pointer: { x: 130, y: 100 },
        constrain: false,
        step: null,
        breakSmooth: false,
        previous: null,
        ...overrides,
    });
}

test('なめらか：出る側は引いた向き、入る側は点対称で同じ長さ', () => {
    const h = resolve({ pointer: { x: 130, y: 120 } });
    assert.deepEqual(h.out, { x: 130, y: 120 });
    assert.deepEqual(h.in, { x: 70, y: 80 });
    assert.equal(h.broken, false);
    assert.equal(Math.hypot(h.out.x - 100, h.out.y - 100), Math.hypot(h.in.x - 100, h.in.y - 100));
});

test('なめらか：点の種類の判定（isSmoothAnchor）でなめらかになる', () => {
    const h = resolve({ pointer: { x: 130, y: 120 } });
    const p0 = { x: 0, y: 0 };
    const p2 = { x: 200, y: 200 };
    const smooth = {
        points: [p0, anchor, p2],
        closed: false,
        segments: [
            { kind: 'bezier', control1: p0, control2: h.in },
            { kind: 'bezier', control1: h.out, control2: p2 },
        ],
    };
    assert.equal(isSmoothAnchor(smooth, 1), true);
    const broken = resolve({ pointer: { x: 130, y: 120 }, breakSmooth: true, previous: resolve({ pointer: { x: 110, y: 100 } }) });
    const corner = {
        points: [p0, anchor, p2],
        closed: false,
        segments: [
            { kind: 'bezier', control1: p0, control2: broken.in },
            { kind: 'bezier', control1: broken.out, control2: p2 },
        ],
    };
    assert.equal(isSmoothAnchor(corner, 1), false);
});

test('押した所がずれていても、押した所からの動きで出る側が決まる', () => {
    const h = resolve({ pressPoint: { x: 100, y: 100 }, pointer: { x: 110, y: 95 } });
    assert.deepEqual(h.out, { x: 110, y: 95 });
    assert.deepEqual(h.in, { x: 90, y: 105 });
});

test('Altで角：以降は出る側だけが動き、入る側はその時点の位置のまま', () => {
    const first = resolve({ pointer: { x: 130, y: 100 } });
    const alt = resolve({ pointer: { x: 140, y: 110 }, breakSmooth: true, previous: first });
    assert.equal(alt.broken, true);
    assert.deepEqual(alt.in, first.in);
    assert.deepEqual(alt.out, { x: 140, y: 110 });
    const moved = resolve({ pointer: { x: 160, y: 130 }, breakSmooth: true, previous: alt });
    assert.deepEqual(moved.in, first.in);
    assert.deepEqual(moved.out, { x: 160, y: 130 });
});

test('Altを離しても角のまま戻らない', () => {
    const first = resolve({ pointer: { x: 130, y: 100 } });
    const alt = resolve({ pointer: { x: 140, y: 110 }, breakSmooth: true, previous: first });
    const released = resolve({ pointer: { x: 150, y: 90 }, breakSmooth: false, previous: alt });
    assert.equal(released.broken, true);
    assert.deepEqual(released.in, first.in);
    assert.deepEqual(released.out, { x: 150, y: 90 });
});

test('最初の移動からAltなら入る側は点と同じ位置（長さ0）', () => {
    const h = resolve({ pointer: { x: 130, y: 120 }, breakSmooth: true });
    assert.equal(h.broken, true);
    assert.deepEqual(h.in, anchor);
    assert.deepEqual(h.out, { x: 130, y: 120 });
});

test('Shiftで出る側は点からの45度刻み、入る側はその反対', () => {
    const h = resolve({ pointer: { x: 150, y: 110 }, constrain: true });
    assert.deepEqual(h.out, { x: 150, y: 100 });
    assert.deepEqual(h.in, { x: 50, y: 100 });
    const d = resolve({ pointer: { x: 140, y: 150 }, constrain: true });
    assert.ok(Math.abs(d.out.x - 100) > 0 && Math.abs(Math.abs(d.out.x - 100) - Math.abs(d.out.y - 100)) < 1e-9);
    assert.deepEqual(d.in, { x: 200 - d.out.x, y: 200 - d.out.y });
});

test('丸め：stepありで丸め、nullで丸めない', () => {
    const rounded = resolve({ pointer: { x: 134, y: 117 }, step: 10 });
    assert.deepEqual(rounded.out, { x: 130, y: 120 });
    assert.deepEqual(rounded.in, { x: 70, y: 80 });
    const free = resolve({ pointer: { x: 134, y: 117 }, step: null });
    assert.deepEqual(free.out, { x: 134, y: 117 });
});

test('Shiftと丸め：45度刻みにしてから丸める', () => {
    const h = resolve({ pointer: { x: 147, y: 104 }, constrain: true, step: 10 });
    assert.deepEqual(h.out, { x: 150, y: 100 });
    assert.deepEqual(h.in, { x: 50, y: 100 });
});

test('引数を書き換えない・新しいオブジェクトを返す', () => {
    const previous = { out: { x: 1, y: 2 }, in: { x: 3, y: 4 }, broken: true };
    const params = {
        anchor: { x: 100, y: 100 },
        pressPoint: { x: 100, y: 100 },
        pointer: { x: 120, y: 110 },
        constrain: false,
        step: null,
        breakSmooth: false,
        previous,
    };
    const snapshot = JSON.parse(JSON.stringify(params));
    const h = resolvePenHandles(params);
    assert.deepEqual(JSON.parse(JSON.stringify(params)), snapshot);
    assert.notEqual(h.in, previous.in);
    assert.notEqual(h.out, params.pointer);
    assert.notEqual(h.in, params.anchor);
});

test('penHandleViewOf：2本を出る側・入る側の順で返す', () => {
    const handles = resolve({ pointer: { x: 130, y: 120 } });
    const view = penHandleViewOf(anchor, handles);
    assert.deepEqual(view, [
        { anchor: { x: 100, y: 100 }, tip: { x: 130, y: 120 } },
        { anchor: { x: 100, y: 100 }, tip: { x: 70, y: 80 } },
    ]);
});

test('penHandleViewOf：先が点と同じ座標のヒゲは出さない', () => {
    const handles = resolve({ pointer: { x: 130, y: 120 }, breakSmooth: true });
    const view = penHandleViewOf(anchor, handles);
    assert.equal(view.length, 1);
    assert.deepEqual(view[0].tip, { x: 130, y: 120 });
    assert.deepEqual(penHandleViewOf(anchor, { out: anchor, in: anchor, broken: false }), []);
});

test('penHandleViewOf：nullなら空配列、引数を書き換えない', () => {
    assert.deepEqual(penHandleViewOf(anchor, null), []);
    const handles = { out: { x: 130, y: 120 }, in: { x: 70, y: 80 }, broken: false };
    const snapshot = JSON.parse(JSON.stringify(handles));
    const view = penHandleViewOf(anchor, handles);
    assert.deepEqual(handles, snapshot);
    assert.notEqual(view[0].anchor, anchor);
});
