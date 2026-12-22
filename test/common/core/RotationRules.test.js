/**
 * 責務: RotationRules（回転の範囲の当たり・カーソル・回した角度・回転の変換・回している間の外枠）の規則を検証する。
 */
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import {
    ROTATION_ZONE_SCREEN_PX,
    ROTATION_SNAP_STEP,
    hitTestRotationZone,
    resolveRotationCursor,
    resolveRotationCursorDegrees,
    computeRotationCenter,
    computeRotationAngle,
    toRotationTransform,
    rotateScaleFrame,
    resolveDisplayedScaleFrame
} from '../../../js/common/core/RotationRules.js';
import { collectScaleFrame, computeFrameCenter } from '../../../js/common/core/ScaleHandleRules.js';
import { applyAffineTransformToPoint } from '../../../js/common/shapes/ShapeGeometry.js';
import { OperationMode } from '../../../js/common/core/InputModes.js';

/**
 * 矩形からスケール枠を作る（選択モード）。
 * @param {number} minX 左端
 * @param {number} minY 上端
 * @param {number} maxX 右端
 * @param {number} maxY 下端
 * @param {number} scale 表示倍率（省略時は 1）
 * @returns {object|null} collectScaleFrame の結果
 */
const frameOf = (minX, minY, maxX, maxY, scale = 1) => collectScaleFrame(OperationMode.SELECT, { minX, minY, maxX, maxY }, scale);
/**
 * 2つの数が許容誤差内で等しいことを表明する。
 * @param {number} actual 実際の値
 * @param {number} expected 期待値
 * @param {number} eps 許容誤差（省略時は 1e-9）
 * @returns {void} なし（外れると表明が失敗する）
 */
const close = (actual, expected, eps = 1e-9) => assert.ok(Math.abs(actual - expected) <= eps, `${actual} != ${expected}`);
const DEG = Math.PI / 180;

describe('hitTestRotationZone', () => {
    const frame = frameOf(0, 0, 100, 100);
    test('4つの角の外側で各角の名前', () => {
        assert.equal(hitTestRotationZone(frame, { x: -10, y: -10 }, 1), 'nw');
        assert.equal(hitTestRotationZone(frame, { x: 110, y: -10 }, 1), 'ne');
        assert.equal(hitTestRotationZone(frame, { x: 110, y: 110 }, 1), 'se');
        assert.equal(hitTestRotationZone(frame, { x: -10, y: 110 }, 1), 'sw');
    });
    test('外枠の内側・境界は null', () => {
        assert.equal(hitTestRotationZone(frame, { x: 50, y: 50 }, 1), null);
        assert.equal(hitTestRotationZone(frame, { x: 100, y: 50 }, 1), null);
        assert.equal(hitTestRotationZone(frame, { x: 50, y: 0 }, 1), null);
    });
    test('角のハンドルの上(6px以内)・辺のハンドルの上は null', () => {
        assert.equal(hitTestRotationZone(frame, { x: -6, y: -6 }, 1), null);
        assert.equal(hitTestRotationZone(frame, { x: 50, y: -6 }, 1), null);
        assert.equal(hitTestRotationZone(frame, { x: 106, y: 50 }, 1), null);
    });
    test('20pxちょうどは当たり・超えると null', () => {
        assert.equal(hitTestRotationZone(frame, { x: -20, y: 0 }, 1), 'nw');
        assert.equal(hitTestRotationZone(frame, { x: -20.001, y: 0 }, 1), null);
        assert.equal(ROTATION_ZONE_SCREEN_PX, 20);
    });
    test('範囲が重なる小さい外枠では近い角', () => {
        const small = frameOf(0, 0, 10, 10);
        assert.equal(hitTestRotationZone(small, { x: 20, y: 4 }, 1), 'ne');
        assert.equal(hitTestRotationZone(small, { x: 20, y: 6 }, 1), 'se');
        assert.equal(hitTestRotationZone(small, { x: 4, y: -12 }, 1), 'nw');
    });
    test('幅0・高さ0の外枠の両端の外側(線分の上は null)', () => {
        const vertical = frameOf(0, 0, 0, 100);
        assert.equal(hitTestRotationZone(vertical, { x: 0, y: -10 }, 1), 'nw');
        assert.equal(hitTestRotationZone(vertical, { x: 0, y: 110 }, 1), 'se');
        assert.equal(hitTestRotationZone(vertical, { x: 0, y: 50 }, 1), null);
        const horizontal = frameOf(0, 0, 100, 0);
        assert.equal(hitTestRotationZone(horizontal, { x: -10, y: 0 }, 1), 'nw');
        assert.equal(hitTestRotationZone(horizontal, { x: 110, y: 0 }, 1), 'ne');
        assert.equal(hitTestRotationZone(horizontal, { x: 50, y: 0 }, 1), null);
    });
    test('表示倍率で範囲の広さがワールドで変わる', () => {
        const f2 = frameOf(0, 0, 100, 100, 2);
        assert.equal(hitTestRotationZone(f2, { x: -10, y: 0 }, 2), 'nw');
        assert.equal(hitTestRotationZone(f2, { x: -10.5, y: 0 }, 2), null);
        const f05 = frameOf(0, 0, 100, 100, 0.5);
        assert.equal(hitTestRotationZone(f05, { x: -40, y: 0 }, 0.5), 'nw');
        assert.equal(hitTestRotationZone(f05, { x: -41, y: 0 }, 0.5), null);
    });
    test('frame が null・viewScale が不正なら null', () => {
        assert.equal(hitTestRotationZone(null, { x: -10, y: -10 }, 1), null);
        for (const bad of [0, -1, NaN, Infinity, undefined, '1']) {
            assert.equal(hitTestRotationZone(frame, { x: -10, y: -10 }, bad), null);
        }
    });
    test('引数を書き換えない', () => {
        const snapshot = JSON.stringify(frame);
        hitTestRotationZone(frame, { x: -10, y: -10 }, 1);
        assert.equal(JSON.stringify(frame), snapshot);
    });
});

describe('resolveRotationCursor', () => {
    const corners = ['nw', 'ne', 'se', 'sw'];
    test('4つの角で別の値・形式', () => {
        const values = corners.map((corner) => resolveRotationCursor(corner));
        assert.equal(new Set(values).size, 4);
        for (const v of values) {
            assert.ok(v.startsWith('url("data:image/svg+xml,'));
            assert.ok(v.endsWith('") 12 12, auto'));
        }
    });
    test('各値に rotate(0・90・180・270 のどれかが入る', () => {
        const expected = { ne: 'rotate(0 ', se: 'rotate(90 ', sw: 'rotate(180 ', nw: 'rotate(270 ' };
        for (const corner of corners) {
            const decoded = decodeURIComponent(resolveRotationCursor(corner));
            assert.ok(decoded.includes(expected[corner]), corner);
        }
    });
    test('未知の名前・null・constructor は null', () => {
        for (const name of ['n', 'e', '', 'x', 'constructor', 'toString', '__proto__', null, undefined, 1]) {
            assert.equal(resolveRotationCursor(name), null);
            assert.equal(resolveRotationCursor(name, 1), null);
        }
    });
    /**
     * 値に入っている rotate の角度（度）を取り出す。
     * @param {string} value cursor の値
     * @returns {number} 度
     */
    const degreesOf = (value) => Number(/rotate\((\d+) /.exec(decodeURIComponent(value))[1]);
    test('angle 0・省略は同じ値（4つの角の基準の向き）', () => {
        const base = { ne: 0, se: 90, sw: 180, nw: 270 };
        for (const corner of corners) {
            assert.equal(resolveRotationCursor(corner, 0), resolveRotationCursor(corner));
            assert.equal(degreesOf(resolveRotationCursor(corner)), base[corner]);
        }
    });
    test('15°刻みと90°で正確な角度', () => {
        for (let k = 0; k < 24; k += 1) {
            assert.equal(degreesOf(resolveRotationCursor('ne', k * ROTATION_SNAP_STEP)), (k * 15) % 360, `k=${k}`);
        }
        assert.equal(degreesOf(resolveRotationCursor('ne', Math.PI / 2)), 90);
        assert.equal(degreesOf(resolveRotationCursor('se', Math.PI / 2)), 180);
        assert.equal(degreesOf(resolveRotationCursor('nw', Math.PI / 2)), 0);
    });
    test('負の角度と1周を超える角度は0〜357にそろう', () => {
        assert.equal(degreesOf(resolveRotationCursor('ne', -30 * DEG)), 330);
        assert.equal(degreesOf(resolveRotationCursor('ne', 390 * DEG)), 30);
        assert.equal(resolveRotationCursor('ne', 2 * Math.PI), resolveRotationCursor('ne', 0));
        assert.equal(resolveRotationCursor('ne', -10 * Math.PI), resolveRotationCursor('ne', 0));
    });
    test('3°刻みの境目で丸める', () => {
        assert.equal(degreesOf(resolveRotationCursor('ne', 1.4 * DEG)), 0);
        assert.equal(degreesOf(resolveRotationCursor('ne', 1.6 * DEG)), 3);
        assert.equal(degreesOf(resolveRotationCursor('ne', 4.4 * DEG)), 3);
        assert.equal(degreesOf(resolveRotationCursor('ne', 4.6 * DEG)), 6);
        assert.equal(degreesOf(resolveRotationCursor('ne', -1.6 * DEG)), 357);
        assert.equal(degreesOf(resolveRotationCursor('ne', 358.6 * DEG)), 0);
    });
    test('1周で120種類の値（異なる）', () => {
        const set = new Set();
        for (let i = 0; i < 120; i += 1) {
            set.add(resolveRotationCursor('ne', i * 3 * DEG));
        }
        assert.equal(set.size, 120);
    });
    test('有限でない angle は 0 とみなす', () => {
        for (const bad of [NaN, Infinity, -Infinity, undefined, null, '1']) {
            assert.equal(resolveRotationCursor('se', bad), resolveRotationCursor('se', 0));
        }
    });
    test('同じ入力は同じ文字列（呼ぶたびに作らない）', () => {
        assert.equal(resolveRotationCursor('sw', 0.7), resolveRotationCursor('sw', 0.7));
    });
});

describe('resolveRotationCursorDegrees', () => {
    test('4つの角の向き（角度省略・0）', () => {
        assert.equal(resolveRotationCursorDegrees('ne'), 0);
        assert.equal(resolveRotationCursorDegrees('se', 0), 90);
        assert.equal(resolveRotationCursorDegrees('sw'), 180);
        assert.equal(resolveRotationCursorDegrees('nw'), 270);
    });
    test('角の向きに角度を足し、3°刻みに丸める', () => {
        assert.equal(resolveRotationCursorDegrees('ne', 30 * DEG), 30);
        assert.equal(resolveRotationCursorDegrees('se', Math.PI / 2), 180);
        assert.equal(resolveRotationCursorDegrees('nw', Math.PI / 2), 0);
        assert.equal(resolveRotationCursorDegrees('ne', 1.4 * DEG), 0);
        assert.equal(resolveRotationCursorDegrees('ne', 1.6 * DEG), 3);
        assert.equal(resolveRotationCursorDegrees('ne', 4.6 * DEG), 6);
    });
    test('負・1周超えは 0〜357 にそろえる', () => {
        assert.equal(resolveRotationCursorDegrees('ne', -30 * DEG), 330);
        assert.equal(resolveRotationCursorDegrees('ne', -1.6 * DEG), 357);
        assert.equal(resolveRotationCursorDegrees('ne', 390 * DEG), 30);
        assert.equal(resolveRotationCursorDegrees('ne', 2 * Math.PI), 0);
    });
    test('有限でない angle は 0 とみなす', () => {
        for (const bad of [NaN, Infinity, -Infinity, undefined, null, '1']) {
            assert.equal(resolveRotationCursorDegrees('se', bad), 90);
        }
    });
    test('知らない名前は null', () => {
        for (const name of [null, undefined, 'n', 'e', '', 'toString', 'constructor', 1]) {
            assert.equal(resolveRotationCursorDegrees(name), null);
        }
    });
    test('resolveRotationCursor の絵の rotate(…) の度と同じ', () => {
        for (const corner of ['ne', 'se', 'sw', 'nw']) {
            for (let k = 0; k < 130; k += 1) {
                const angle = (k * 7 - 40) * DEG;
                const decoded = decodeURIComponent(resolveRotationCursor(corner, angle));
                const match = /rotate\((\d+) 12 12\)/.exec(decoded);
                assert.equal(Number(match[1]), resolveRotationCursorDegrees(corner, angle), `${corner} k=${k}`);
            }
        }
    });
});

describe('computeRotationCenter', () => {
    test('外枠の中心・新しいオブジェクト', () => {
        const frame = frameOf(10, 20, 50, 100);
        const c = computeRotationCenter(frame);
        assert.deepEqual(c, { x: 30, y: 60 });
        assert.notEqual(c, computeRotationCenter(frame));
    });

    test('9か所の基準点の位置', () => {
        const frame = frameOf(10, 20, 50, 100);
        const expected = {
            nw: { x: 10, y: 20 }, n: { x: 30, y: 20 }, ne: { x: 50, y: 20 },
            w: { x: 10, y: 60 }, center: { x: 30, y: 60 }, e: { x: 50, y: 60 },
            sw: { x: 10, y: 100 }, s: { x: 30, y: 100 }, se: { x: 50, y: 100 }
        };
        for (const [name, position] of Object.entries(expected)) {
            assert.deepEqual(computeRotationCenter(frame, name), position, name);
        }
    });

    test('第2引数を省く・null・未知の名前は外枠の中心', () => {
        const frame = frameOf(10, 20, 50, 100);
        const center = computeFrameCenter(frame.bounds);
        assert.deepEqual(computeRotationCenter(frame), center);
        assert.deepEqual(computeRotationCenter(frame, null), center);
        assert.deepEqual(computeRotationCenter(frame, 'unknown'), center);
    });

    test('左上を基準点にした回転で左上の角が動かない', () => {
        const frame = frameOf(10, 20, 50, 100);
        const transform = toRotationTransform(computeRotationCenter(frame, 'nw'), 90 * DEG);
        const moved = applyAffineTransformToPoint(transform, { x: 10, y: 20 });
        assert.deepEqual(moved, { x: 10, y: 20 });
        const other = applyAffineTransformToPoint(transform, { x: 50, y: 20 });
        assert.deepEqual(other, { x: 10, y: 60 });
    });
});

describe('computeRotationAngle', () => {
    const center = { x: 0, y: 0 };
    const origin = { x: 10, y: 0 };
    const run = (pointer, previousRaw = 0, snapToStep = false) => computeRotationAngle({ center, origin, pointer, previousRaw, snapToStep });
    const at = (deg) => ({ x: 10 * Math.cos(deg * DEG), y: 10 * Math.sin(deg * DEG) });
    test('時計回り(画面の下へ)は正', () => {
        const r = run({ x: 0, y: 10 });
        close(r.raw, Math.PI / 2);
        close(r.angle, Math.PI / 2);
    });
    test('反時計回りは負', () => {
        close(run({ x: 0, y: -10 }).raw, -Math.PI / 2);
    });
    test('動かさなければ 0', () => {
        assert.equal(run({ x: 10, y: 0 }).raw, 0);
    });
    test('±180°の境目をまたいでも跳ねない', () => {
        let raw = 0;
        for (const deg of [30, 90, 150, 179, 181, 210]) {
            raw = run(at(deg), raw).raw;
            close(raw, deg * DEG);
        }
        for (const deg of [179, 150]) {
            raw = run(at(deg), raw).raw;
            close(raw, deg * DEG);
        }
    });
    test('3周回す', () => {
        let raw = 0;
        for (let deg = 10; deg <= 1080; deg += 10) {
            raw = run(at(deg), raw).raw;
        }
        close(raw, 1080 * DEG);
    });
    test('Shift の15°刻み', () => {
        const r = run(at(22), 0, true);
        close(r.raw, 22 * DEG);
        close(r.angle, 15 * DEG);
        close(run(at(-38), 0, true).angle, -45 * DEG);
        assert.equal(ROTATION_SNAP_STEP, Math.PI / 12);
    });
    test('Shift の中間は0から遠い側・-0は0', () => {
        close(run(at(7.5 + 1e-6), 0, true).angle, 15 * DEG);
        close(run(at(-(7.5 + 1e-6)), 0, true).angle, -15 * DEG);
        const small = run(at(3), 0, true);
        assert.equal(Object.is(small.angle, 0), true);
        const negSmall = run(at(-3), 0, true);
        assert.equal(Object.is(negSmall.angle, 0), true);
    });
    test('カーソルが中心に重なるときは previousRaw のまま', () => {
        const r = run({ x: 0, y: 0 }, 1.234);
        assert.equal(r.raw, 1.234);
        assert.equal(r.angle, 1.234);
        const s = run({ x: 0, y: 0 }, 1.234, true);
        assert.equal(s.raw, 1.234);
        close(s.angle, 15 * DEG * Math.round(1.234 / (15 * DEG)));
    });
    test('raw と angle の別', () => {
        const r = run(at(50), 0, true);
        close(r.raw, 50 * DEG);
        close(r.angle, 45 * DEG);
    });
    test('引数を書き換えない', () => {
        const input = { center: { x: 1, y: 2 }, origin: { x: 5, y: 2 }, pointer: { x: 1, y: 8 }, previousRaw: 0, snapToStep: false };
        const snapshot = JSON.stringify(input);
        computeRotationAngle(input);
        assert.equal(JSON.stringify(input), snapshot);
    });
});

describe('toRotationTransform', () => {
    const center = { x: 10, y: 20 };
    const origin = { x: 0, y: 0 };
    test('90°・180°・270°でちょうどの値', () => {
        const t90 = toRotationTransform(origin, Math.PI / 2);
        assert.deepEqual([t90.a, t90.b, t90.c, t90.d, t90.e, t90.f], [0, 1, -1, 0, 0, 0]);
        const t180 = toRotationTransform(origin, Math.PI);
        assert.deepEqual([t180.a, t180.b, t180.c, t180.d], [-1, 0, 0, -1]);
        const t270 = toRotationTransform(origin, (3 * Math.PI) / 2);
        assert.deepEqual([t270.a, t270.b, t270.c, t270.d], [0, -1, 1, 0]);
        const tNeg = toRotationTransform(origin, -Math.PI / 2);
        assert.deepEqual([tNeg.a, tNeg.b, tNeg.c, tNeg.d], [0, -1, 1, 0]);
        const tFull = toRotationTransform(origin, 4 * Math.PI);
        assert.deepEqual([tFull.a, tFull.b, tFull.c, tFull.d], [1, 0, 0, 1]);
    });
    test('90°の倍数の許容量内はちょうどの値・外は三角関数', () => {
        const near = toRotationTransform(origin, Math.PI + 1e-10);
        assert.deepEqual([near.a, near.b], [-1, 0]);
        const far = toRotationTransform(origin, Math.PI + 1e-7);
        assert.equal(far.b, Math.sin(Math.PI + 1e-7));
    });
    test('90°で座標に誤差が入らない', () => {
        const t = toRotationTransform(center, Math.PI / 2);
        const p = { x: 20, y: 20 };
        assert.equal(t.a * p.x + t.c * p.y + t.e, 10);
        assert.equal(t.b * p.x + t.d * p.y + t.f, 30);
    });
    test('中心が動かない', () => {
        for (const angle of [0.3, 1, 2.5, -1.7, Math.PI / 2, Math.PI]) {
            const t = toRotationTransform(center, angle);
            close(t.a * center.x + t.c * center.y + t.e, center.x);
            close(t.b * center.x + t.d * center.y + t.f, center.y);
        }
    });
    test('一般の角度は時計回り(画面)', () => {
        const t = toRotationTransform(origin, 30 * DEG);
        close(t.a, Math.cos(30 * DEG));
        close(t.b, Math.sin(30 * DEG));
        close(t.c, -Math.sin(30 * DEG));
        close(t.d, Math.cos(30 * DEG));
    });
    test('0° で恒等・-0 が出ない', () => {
        const t = toRotationTransform(center, 0);
        assert.deepEqual(t, { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
        for (const angle of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
            for (const v of Object.values(toRotationTransform(origin, angle))) {
                assert.equal(Object.is(v, -0), false);
            }
        }
    });
});

describe('rotateScaleFrame', () => {
    const frame = frameOf(0, 0, 100, 60);
    test('90°で corners と handles の位置が回る', () => {
        const rotated = rotateScaleFrame(frame, toRotationTransform({ x: 50, y: 30 }, Math.PI / 2));
        assert.deepEqual(rotated.corners, [
            { x: 80, y: -20 },
            { x: 80, y: 80 },
            { x: 20, y: 80 },
            { x: 20, y: -20 }
        ]);
        assert.equal(rotated.handles.length, frame.handles.length);
        for (let i = 0; i < frame.handles.length; i++) {
            assert.equal(rotated.handles[i].name, frame.handles[i].name);
        }
        const n = rotated.handles.find((h) => h.name === 'n');
        assert.deepEqual({ x: n.x, y: n.y }, { x: 80, y: 30 });
    });
    test('bounds は写し・引数を書き換えない', () => {
        const snapshot = JSON.stringify(frame);
        const rotated = rotateScaleFrame(frame, toRotationTransform({ x: 50, y: 30 }, 1));
        assert.deepEqual(rotated.bounds, frame.bounds);
        assert.notEqual(rotated.bounds, frame.bounds);
        assert.equal(JSON.stringify(frame), snapshot);
    });
    test('恒等の変換では位置が同じ', () => {
        const rotated = rotateScaleFrame(frame, toRotationTransform({ x: 5, y: 5 }, 0));
        assert.deepEqual(rotated.handles, frame.handles);
        assert.deepEqual(rotated.corners.map((c) => [c.x, c.y]), [[0, 0], [100, 0], [100, 60], [0, 60]]);
    });
});

describe('resolveDisplayedScaleFrame', () => {
    const frame = frameOf(0, 0, 100, 60);
    test('rotationView が null なら同じオブジェクト', () => {
        assert.equal(resolveDisplayedScaleFrame(frame, null), frame);
        assert.equal(resolveDisplayedScaleFrame(null, null), null);
    });
    test('あれば引き始めの外枠を回した外枠', () => {
        const other = frameOf(500, 500, 600, 600);
        const view = { frame, center: { x: 50, y: 30 }, angle: Math.PI / 2 };
        const shown = resolveDisplayedScaleFrame(other, view);
        assert.deepEqual(shown, rotateScaleFrame(frame, toRotationTransform(view.center, view.angle)));
        assert.equal(shown.corners.length, 4);
    });
});
