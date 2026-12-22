/**
 * 責務: CursorSpriteImageRules（絵の切り取り・描くときの変換・空の判定・`cursor`の値の文字列・`image-set`の名前の選択）の規則を確かめる。
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    CURSOR_SPRITE_SIZE,
    resolveCursorSpriteFrame,
    computeCursorSpriteTransform,
    hasVisiblePixel,
    toCursorImageValue,
    resolveImageSetName,
} from '../../../js/common/core/CursorSpriteImageRules.js';

/**
 * 外枠を作る補助。
 * @param {number} minX
 * @param {number} minY
 * @param {number} maxX
 * @param {number} maxY
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}}
 */
function box(minX, minY, maxX, maxY) {
    return { minX, minY, maxX, maxY };
}

/**
 * 変換で点を写す補助。
 * @param {{a: number, b: number, c: number, d: number, e: number, f: number}} t
 * @param {number} x
 * @param {number} y
 * @returns {{x: number, y: number}}
 */
function apply(t, x, y) {
    return { x: t.a * x + t.c * y + t.e, y: t.b * x + t.d * y + t.f };
}

/**
 * 2点がほぼ等しいことを確かめる補助。
 * @param {{x: number, y: number}} actual
 * @param {{x: number, y: number}} expected
 */
function assertNear(actual, expected) {
    assert.ok(Math.abs(actual.x - expected.x) < 1e-9, `x: ${actual.x} != ${expected.x}`);
    assert.ok(Math.abs(actual.y - expected.y) < 1e-9, `y: ${actual.y} != ${expected.y}`);
}

test('CURSOR_SPRITE_SIZE は 32', () => {
    assert.equal(CURSOR_SPRITE_SIZE, 32);
});

test('resolveCursorSpriteFrame: 矢印の先を原点に描いた絵は押す点が (0, 0)', () => {
    assert.deepEqual(resolveCursorSpriteFrame(box(0, 0, 12, 20), false), { left: 0, top: 0, hotspot: { x: 0, y: 0 } });
});

test('resolveCursorSpriteFrame: 十字の中心を原点に描いた絵は押す点が中心', () => {
    assert.deepEqual(resolveCursorSpriteFrame(box(-10, -10, 10, 10), false), { left: -10, top: -10, hotspot: { x: 10, y: 10 } });
});

test('resolveCursorSpriteFrame: 小数は切り下げる', () => {
    assert.deepEqual(resolveCursorSpriteFrame(box(-10.5, -3.2, 5, 5), false), { left: -11, top: -4, hotspot: { x: 11, y: 4 } });
});

test('resolveCursorSpriteFrame: -31 より左・上は -31 に収める', () => {
    assert.deepEqual(resolveCursorSpriteFrame(box(-100, -32, 5, 5), false), { left: -31, top: -31, hotspot: { x: 31, y: 31 } });
});

test('resolveCursorSpriteFrame: 原点より右・下から始まる外枠は 0 に収める（-0 にしない）', () => {
    const frame = resolveCursorSpriteFrame(box(5, 7.5, 20, 30), false);
    assert.deepEqual(frame, { left: 0, top: 0, hotspot: { x: 0, y: 0 } });
    assert.ok(Object.is(frame.left, 0) && Object.is(frame.top, 0));
    assert.ok(Object.is(frame.hotspot.x, 0) && Object.is(frame.hotspot.y, 0));
});

test('resolveCursorSpriteFrame: bounds が使えないふつうの絵は null', () => {
    const bad = [
        null, undefined, 5, 'x', {},
        box(NaN, 0, 1, 1), box(0, Infinity, 1, 1), box('0', 0, 1, 1),
        box(0, 0, 1, undefined), box(2, 0, 1, 1), box(0, 2, 1, 1),
    ];
    for (const b of bad) {
        assert.equal(resolveCursorSpriteFrame(b, false), null);
    }
});

test('resolveCursorSpriteFrame: 回す絵は bounds によらず中心が原点', () => {
    const expected = { left: -16, top: -16, hotspot: { x: 16, y: 16 } };
    for (const b of [null, undefined, {}, box(0, 0, 1, 1), box(-100, -100, 100, 100), box(NaN, 0, 1, 1)]) {
        assert.deepEqual(resolveCursorSpriteFrame(b, true), expected);
    }
});

test('computeCursorSpriteTransform: 0° 倍率1 は切り取りの左上を引くだけ', () => {
    const frame = resolveCursorSpriteFrame(box(-10, -4, 10, 10), false);
    assert.deepEqual(computeCursorSpriteTransform(frame, 0, 1), { a: 1, b: 0, c: 0, d: 1, e: 10, f: 4 });
});

test('computeCursorSpriteTransform: 原点は 押す点×倍率 に写る', () => {
    const frames = [
        resolveCursorSpriteFrame(box(-10, -4, 10, 10), false),
        resolveCursorSpriteFrame(box(0, 0, 10, 10), false),
        resolveCursorSpriteFrame(null, true),
    ];
    for (const frame of frames) {
        for (const degrees of [0, 45, 90, 315]) {
            for (const scale of [1, 2, 35 / 32]) {
                const t = computeCursorSpriteTransform(frame, degrees, scale);
                assertNear(apply(t, 0, 0), { x: frame.hotspot.x * scale, y: frame.hotspot.y * scale });
            }
        }
    }
});

test('computeCursorSpriteTransform: 90° で右が下へ向く', () => {
    const frame = resolveCursorSpriteFrame(null, true);
    const t = computeCursorSpriteTransform(frame, 90, 1);
    assertNear(apply(t, 10, 0), { x: 16, y: 26 });
    assertNear(apply(t, 0, 10), { x: 6, y: 16 });
});

test('computeCursorSpriteTransform: 45° は右が右下へ、315° は右が右上へ向く', () => {
    const frame = resolveCursorSpriteFrame(null, true);
    const r = Math.SQRT1_2 * 10;
    assertNear(apply(computeCursorSpriteTransform(frame, 45, 1), 10, 0), { x: 16 + r, y: 16 + r });
    assertNear(apply(computeCursorSpriteTransform(frame, 315, 1), 10, 0), { x: 16 + r, y: 16 - r });
});

test('computeCursorSpriteTransform: 倍率は回した後に掛かる', () => {
    const frame = resolveCursorSpriteFrame(null, true);
    const t = computeCursorSpriteTransform(frame, 90, 2);
    assertNear(apply(t, 10, 0), { x: 32, y: 52 });
});

test('computeCursorSpriteTransform: 値に -0 を含まない', () => {
    const frame = resolveCursorSpriteFrame(box(0, 0, 5, 5), false);
    for (const degrees of [0, 90, 180, 270]) {
        const t = computeCursorSpriteTransform(frame, degrees, 1);
        for (const v of Object.values(t)) {
            assert.ok(!Object.is(v, -0));
        }
    }
});

test('hasVisiblePixel: 空・全部透明は偽、1画素だけでも真', () => {
    assert.equal(hasVisiblePixel([]), false);
    assert.equal(hasVisiblePixel(new Uint8ClampedArray(32 * 32 * 4)), false);
    const one = new Uint8ClampedArray(32 * 32 * 4);
    one[one.length - 1] = 1;
    assert.equal(hasVisiblePixel(one), true);
    const rgbOnly = new Uint8ClampedArray(8);
    rgbOnly[0] = 255;
    rgbOnly[1] = 255;
    rgbOnly[2] = 255;
    assert.equal(hasVisiblePixel(rgbOnly), false);
});

test('toCursorImageValue: 等倍は url(…) x y', () => {
    assert.equal(
        toCursorImageValue({ dataUrl: 'data:image/png;base64,AAA', hotspot: { x: 3, y: 4 }, scale: 1, imageSetName: 'image-set' }),
        'url("data:image/png;base64,AAA") 3 4'
    );
});

test('toCursorImageValue: 2倍は image-set(url(…) 2x) x y', () => {
    assert.equal(
        toCursorImageValue({ dataUrl: 'D', hotspot: { x: 0, y: 31 }, scale: 2, imageSetName: 'image-set' }),
        'image-set(url("D") 2x) 0 31'
    );
    assert.equal(
        toCursorImageValue({ dataUrl: 'D', hotspot: { x: 0, y: 31 }, scale: 2, imageSetName: '-webkit-image-set' }),
        '-webkit-image-set(url("D") 2x) 0 31'
    );
});

test('toCursorImageValue: 小数の倍率は丸めた後の scale を書く', () => {
    assert.equal(
        toCursorImageValue({ dataUrl: 'D', hotspot: { x: 16, y: 16 }, scale: 35 / 32, imageSetName: 'image-set' }),
        'image-set(url("D") 1.09375x) 16 16'
    );
});

test('toCursorImageValue: image-set の名前が無ければ倍率が1以外でも url(…)', () => {
    assert.equal(
        toCursorImageValue({ dataUrl: 'D', hotspot: { x: 1, y: 2 }, scale: 2, imageSetName: null }),
        'url("D") 1 2'
    );
});

test('resolveImageSetName: image-set が通ればそれ', () => {
    assert.equal(resolveImageSetName(() => true), 'image-set');
});

test('resolveImageSetName: image-set が通らず -webkit-image-set が通れば後者', () => {
    assert.equal(resolveImageSetName((value) => value.startsWith('-webkit-image-set(')), '-webkit-image-set');
});

test('resolveImageSetName: どちらも通らなければ null', () => {
    assert.equal(resolveImageSetName(() => false), null);
});

test('resolveImageSetName: 照会へ渡る値は予備のキーワード（, auto）で終わる cursor の値全体', () => {
    const seen = [];
    resolveImageSetName((value) => {
        seen.push(value);
        return false;
    });
    assert.equal(seen.length, 2);
    assert.ok(seen[0].startsWith('image-set(url("'));
    assert.ok(seen[1].startsWith('-webkit-image-set(url("'));
    for (const value of seen) {
        assert.ok(value.endsWith(', auto'));
        assert.ok(value.includes(' 2x) 0 0'));
    }
});
