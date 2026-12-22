/**
 * 責務: CharacterPartTransformRulesの変形の外枠・当たり・表示の外枠・カーソルの向きの直し方を検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    PART_FLIP_AXIS,
    collectPartTransformFrame,
    hitTestPartTransformFrame,
    resolvePartTransformFrameView,
    orientPartCursorScene,
} from '../../../js/character/core/CharacterPartTransformRules.js';
import { OperationMode } from '../../../js/common/core/InputModes.js';
import { CANVAS_ART_STATUS, LOADING_ART, MISSING_ART } from '../../../js/character/core/CanvasArtRules.js';
import { CURSOR_SCENE } from '../../../js/common/core/CursorSceneRules.js';
import { PART_MARK_SIZE_PX } from '../../../js/character/core/CharacterPartRules.js';
import { resolveDisplayedScaleFrame } from '../../../js/common/core/RotationRules.js';

/**
 * 外枠つきの絵の控えを作る。
 * @param {{minX: number, minY: number, maxX: number, maxY: number}|null} geometryBounds 線を含まない外枠
 * @returns {Object} 絵の控え
 */
function readyArt(geometryBounds) {
    return { status: CANVAS_ART_STATUS.READY, shapes: [], units: [], shapeOpacities: new Map(), compoundPaths: [], clipLayers: [], bounds: geometryBounds, geometryBounds };
}

/** 空の絵の控え。 */
const EMPTY_ART = Object.freeze({ status: CANVAS_ART_STATUS.EMPTY, shapes: [], units: [], shapeOpacities: new Map(), compoundPaths: [], clipLayers: [], bounds: null, geometryBounds: null });

/**
 * パーツを作る。
 * @param {string} id 識別子（キャンバスの識別子も同じ）
 * @param {Object} [overrides] 上書きする値
 * @returns {Object} パーツ
 */
function part(id, overrides = {}) {
    return { id, canvasId: id, canvasName: id, visible: true, x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false, ...overrides };
}

/**
 * 識別子から絵の控えを引く関数を作る。
 * @param {Record<string, Object>} arts 識別子と絵の控え
 * @returns {function(string): Object} 引く関数
 */
function resolver(arts) {
    return (id) => arts[id] ?? MISSING_ART;
}

const SQUARE = { minX: 0, minY: 0, maxX: 10, maxY: 20 };

/**
 * 外枠の引数を作って呼ぶ。
 * @param {Object[]} parts パーツ
 * @param {Record<string, Object>} arts 絵の控え
 * @param {Object} [options] `mode`・`viewScale`
 * @returns {Object|null} 変形の外枠
 */
function collect(parts, arts, options = {}) {
    return collectPartTransformFrame({ mode: options.mode ?? OperationMode.SELECT, parts, resolveArt: resolver(arts), viewScale: options.viewScale ?? 1 });
}

describe('PART_FLIP_AXIS', () => {
    it('反転の軸の値', () => {
        assert.deepEqual({ ...PART_FLIP_AXIS }, { HORIZONTAL: 'horizontal', VERTICAL: 'vertical' });
        assert.ok(Object.isFrozen(PART_FLIP_AXIS));
    });
});

describe('collectPartTransformFrame：1枚', () => {
    it('角度0：外枠は元の外枠を位置だけずらした縦横の枠。rotation 0・pivot は原点の位置', () => {
        const frame = collect([part('a', { x: 100, y: 50 })], { a: readyArt(SQUARE) });
        assert.equal(frame.kind, 'single');
        assert.deepEqual(frame.partIds, ['a']);
        assert.deepEqual(frame.frame.bounds, { minX: 100, minY: 50, maxX: 110, maxY: 70 });
        assert.equal(frame.rotation, 0);
        assert.deepEqual(frame.pivot, { x: 100, y: 50 });
    });

    it('傾いたパーツ：外枠は向きの座標（回し戻した縦横の枠）で、rotation は角度', () => {
        const frame = collect([part('a', { x: 100, y: 0, rotation: 90 })], { a: readyArt(SQUARE) });
        assert.deepEqual(frame.frame.bounds, { minX: 0, minY: -100, maxX: 10, maxY: -80 });
        assert.equal(frame.rotation, 90);
        assert.deepEqual(frame.pivot, { x: 100, y: 0 });
    });

    it('倍率・反転は外枠に入る（e のハンドルはいつも向きの座標の右）', () => {
        const frame = collect([part('a', { scaleX: 3, scaleY: 2, flipX: true })], { a: readyArt({ minX: 0, minY: 0, maxX: 10, maxY: 20 }) }, { viewScale: 1 });
        assert.deepEqual(frame.frame.bounds, { minX: -30, minY: 0, maxX: 0, maxY: 40 });
        const east = frame.frame.handles.find((h) => h.name === 'e');
        assert.deepEqual({ x: east.x, y: east.y }, { x: 0, y: 20 });
    });

    it('印（empty・missing）：印の四角が外枠・ハンドルは空・rotation 0', () => {
        for (const art of [EMPTY_ART, MISSING_ART]) {
            const frame = collect([part('a', { x: 10, y: 20, rotation: 45, scaleX: 5 })], { a: art }, { viewScale: 2 });
            const half = PART_MARK_SIZE_PX / 2 / 2;
            assert.deepEqual(frame.frame.bounds, { minX: 10 - half, minY: 20 - half, maxX: 10 + half, maxY: 20 + half });
            assert.deepEqual(frame.frame.handles, []);
            assert.equal(frame.rotation, 0);
            assert.deepEqual(frame.pivot, { x: 10, y: 20 });
        }
    });

    it('読み込み中・外枠が無い・大きさが0なら null', () => {
        assert.equal(collect([part('a')], { a: LOADING_ART }), null);
        assert.equal(collect([part('a')], { a: readyArt(null) }), null);
        assert.equal(collect([part('a')], { a: readyArt({ minX: 5, minY: 5, maxX: 5, maxY: 5 }) }), null);
    });

    it('選択のツールでないとき・対象が無いときは null', () => {
        const arts = { a: readyArt(SQUARE) };
        assert.equal(collect([part('a')], arts, { mode: OperationMode.PAN }), null);
        assert.equal(collect([part('a')], arts, { mode: OperationMode.CREATE }), null);
        assert.equal(collect([], arts), null);
    });

    it('隠したパーツは対象にならない', () => {
        const arts = { a: readyArt(SQUARE), b: readyArt(SQUARE) };
        assert.equal(collect([part('a', { visible: false })], arts), null);
        const frame = collect([part('a', { visible: false }), part('b', { x: 5 })], arts);
        assert.equal(frame.kind, 'single');
        assert.deepEqual(frame.partIds, ['b']);
    });
});

describe('collectPartTransformFrame：複数', () => {
    it('各パーツの角の縦横の範囲の和・rotation 0・pivot は外枠の中心', () => {
        const arts = { a: readyArt(SQUARE), b: readyArt(SQUARE) };
        const frame = collect([part('a'), part('b', { x: 100, y: 100 })], arts);
        assert.equal(frame.kind, 'multi');
        assert.deepEqual(frame.partIds, ['a', 'b']);
        assert.deepEqual(frame.frame.bounds, { minX: 0, minY: 0, maxX: 110, maxY: 120 });
        assert.equal(frame.rotation, 0);
        assert.deepEqual(frame.pivot, { x: 55, y: 60 });
    });

    it('傾いたパーツは回した角の範囲が外枠に入る', () => {
        const arts = { a: readyArt({ minX: 0, minY: 0, maxX: 10, maxY: 20 }), b: readyArt(SQUARE) };
        const frame = collect([part('a', { rotation: 90 }), part('b', { x: 100 })], arts);
        // a は 90 度で (x, y) -> (-y, x)：x は -20..0、y は 0..10。
        assert.deepEqual(frame.frame.bounds, { minX: -20, minY: 0, maxX: 110, maxY: 20 });
    });

    it('印は印の四角で和に入り、読み込み中は和に入らないが partIds には入る', () => {
        const arts = { a: readyArt(SQUARE), m: MISSING_ART, l: LOADING_ART };
        const frame = collect([part('a'), part('m', { x: 100 }), part('l', { x: 1000 })], arts);
        assert.deepEqual(frame.partIds, ['a', 'm', 'l']);
        assert.deepEqual(frame.frame.bounds, { minX: 0, minY: -16, maxX: 116, maxY: 20 });
    });

    it('読み込み中だけなら null', () => {
        assert.equal(collect([part('a'), part('b')], { a: LOADING_ART, b: LOADING_ART }), null);
    });

    it('隠したパーツは和にも partIds にも入らない', () => {
        const arts = { a: readyArt(SQUARE), b: readyArt(SQUARE), c: readyArt(SQUARE) };
        const frame = collect([part('a'), part('b', { x: 1000, visible: false }), part('c', { x: 100 })], arts);
        assert.deepEqual(frame.partIds, ['a', 'c']);
        assert.equal(frame.frame.bounds.maxX, 110);
    });
});

describe('hitTestPartTransformFrame', () => {
    const arts = { a: readyArt({ minX: 0, minY: 0, maxX: 100, maxY: 100 }) };

    it('frame が null なら両方 null', () => {
        assert.deepEqual(hitTestPartTransformFrame(null, { x: 0, y: 0 }, 1), { handle: null, corner: null });
    });

    it('角度0：ハンドル → 回転の範囲 → 外れ', () => {
        const frame = collect([part('a')], arts);
        assert.deepEqual(hitTestPartTransformFrame(frame, { x: 100, y: 50 }, 1), { handle: 'e', corner: null });
        assert.deepEqual(hitTestPartTransformFrame(frame, { x: 110, y: 110 }, 1), { handle: null, corner: 'se' });
        assert.deepEqual(hitTestPartTransformFrame(frame, { x: 50, y: 50 }, 1), { handle: null, corner: null });
        assert.deepEqual(hitTestPartTransformFrame(frame, { x: 300, y: 300 }, 1), { handle: null, corner: null });
    });

    it('傾いたパーツ：ハンドルは画面で傾いた位置にある（向きの座標へ戻して当てる）', () => {
        // 位置 (200, 0)・90度。向きの座標の外枠は x 0..100、y -200..-100。e のハンドルは向きの座標の (100, -150) → 画面の (150, 100)。
        const frame = collect([part('a', { x: 200, y: 0, rotation: 90 })], arts);
        assert.deepEqual(frame.frame.bounds, { minX: 0, minY: -200, maxX: 100, maxY: -100 });
        assert.deepEqual(hitTestPartTransformFrame(frame, { x: 150, y: 100 }, 1), { handle: 'e', corner: null });
        assert.deepEqual(hitTestPartTransformFrame(frame, { x: 100, y: 150 }, 1), { handle: null, corner: null });
    });

    it('傾いたパーツ：回転の範囲は傾いた角の外側', () => {
        // 向きの座標の se の角は (100, -100) → 画面の (100, 100)。そこから外へ少し離れた画面の点。
        const frame = collect([part('a', { x: 200, y: 0, rotation: 90 })], arts);
        assert.deepEqual(hitTestPartTransformFrame(frame, { x: 90, y: 110 }, 1), { handle: null, corner: 'se' });
    });

    it('回転の範囲の大きさは画面上のpxで一定（倍率の大きい・小さいパーツでも）', () => {
        const big = collect([part('a', { scaleX: 10, scaleY: 10 })], { a: readyArt({ minX: 0, minY: 0, maxX: 10, maxY: 10 }) });
        // 外枠は 0..100。画面上 19px（viewScale 1）は範囲内、21px は範囲外。
        assert.equal(hitTestPartTransformFrame(big, { x: 100 + 13, y: 100 + 13 }, 1).corner, 'se');
        assert.equal(hitTestPartTransformFrame(big, { x: 100 + 16, y: 100 + 16 }, 1).corner, null);
    });

    it('印のパーツ：ハンドルは無く、角の外側で回転の範囲が働く', () => {
        const frame = collect([part('m', { x: 100, y: 100 })], { m: MISSING_ART });
        assert.deepEqual(hitTestPartTransformFrame(frame, { x: 116, y: 100 }, 1), { handle: null, corner: null });
        assert.deepEqual(hitTestPartTransformFrame(frame, { x: 125, y: 125 }, 1), { handle: null, corner: 'se' });
    });
});

describe('resolvePartTransformFrameView', () => {
    const arts = { a: readyArt({ minX: 0, minY: 0, maxX: 100, maxY: 100 }), b: readyArt(SQUARE) };

    it('frame が null なら null', () => {
        assert.equal(resolvePartTransformFrameView(null, null), null);
    });

    it('角度0の1枚：外枠はそのまま、pivot は原点の位置（写し）', () => {
        const frame = collect([part('a', { x: 5, y: 6 })], arts);
        const view = resolvePartTransformFrameView(frame, null);
        assert.equal(view.scaleFrame, frame.frame);
        assert.deepEqual(view.pivot, { x: 5, y: 6 });
        assert.notEqual(view.pivot, frame.pivot);
    });

    it('傾いた1枚：向きの座標の外枠を画面へ写す（角とハンドルの位置が傾く）', () => {
        const frame = collect([part('a', { x: 200, y: 0, rotation: 90 })], arts);
        const view = resolvePartTransformFrameView(frame, null);
        assert.deepEqual(view.scaleFrame.corners, [
            { x: 200, y: 0 },
            { x: 200, y: 100 },
            { x: 100, y: 100 },
            { x: 100, y: 0 },
        ]);
        const east = view.scaleFrame.handles.find((h) => h.name === 'e');
        assert.deepEqual({ x: east.x, y: east.y }, { x: 150, y: 100 });
        assert.deepEqual(view.pivot, { x: 200, y: 0 });
    });

    it('複数：外枠はそのまま・pivot は null', () => {
        const frame = collect([part('a'), part('b', { x: 200 })], arts);
        const view = resolvePartTransformFrameView(frame, null);
        assert.equal(view.scaleFrame, frame.frame);
        assert.equal(view.pivot, null);
    });

    it('複数を回している間：押した時点の外枠を回した形・pivot は null', () => {
        const frame = collect([part('a'), part('b', { x: 200 })], arts);
        const rotationView = { frame: frame.frame, center: frame.pivot, angle: Math.PI / 2 };
        const view = resolvePartTransformFrameView(frame, rotationView);
        assert.deepEqual(view.scaleFrame, resolveDisplayedScaleFrame(frame.frame, rotationView));
        assert.equal(view.pivot, null);
    });
});

describe('orientPartCursorScene', () => {
    const scene = (name, fields = {}) => ({ name, tool: null, handle: null, corner: null, angle: null, ...fields });

    it('rotation が0なら同じ場面を返す', () => {
        const s = scene(CURSOR_SCENE.SELECT_SCALE, { handle: 'e' });
        assert.equal(orientPartCursorScene(s, 0), s);
        assert.equal(orientPartCursorScene(null, 90), null);
    });

    it('拡大縮小：ハンドル名を画面の向きの最も近い45°刻みの名前に直す', () => {
        const cases = [
            ['e', 90, 's'], ['e', 45, 'se'], ['e', -90, 'n'], ['e', 180, 'w'], ['e', 20, 'e'], ['e', 30, 'se'],
            ['nw', 90, 'ne'], ['nw', 180, 'se'], ['n', 90, 'e'], ['s', 90, 'w'], ['se', 45, 's'], ['sw', -45, 's'],
        ];
        for (const [handle, rotation, expected] of cases) {
            const out = orientPartCursorScene(scene(CURSOR_SCENE.SELECT_SCALE, { handle }), rotation);
            assert.equal(out.handle, expected, `${handle} を ${rotation} 度`);
            assert.equal(out.name, CURSOR_SCENE.SELECT_SCALE);
        }
    });

    it('拡大縮小：元の場面を書き換えない・知らない名前はそのまま', () => {
        const s = scene(CURSOR_SCENE.SELECT_SCALE, { handle: 'e' });
        const out = orientPartCursorScene(s, 90);
        assert.notEqual(out, s);
        assert.equal(s.handle, 'e');
        assert.equal(orientPartCursorScene(scene(CURSOR_SCENE.SELECT_SCALE, { handle: 'zz' }), 90).handle, 'zz');
    });

    it('回転：angle に rotation のラジアンを足す（null は0）', () => {
        const waiting = orientPartCursorScene(scene(CURSOR_SCENE.SELECT_ROTATE, { corner: 'se' }), 90);
        assert.equal(waiting.angle, Math.PI / 2);
        assert.equal(waiting.corner, 'se');
        const dragging = orientPartCursorScene(scene(CURSOR_SCENE.SELECT_ROTATING, { corner: 'se', angle: 1 }), 180);
        assert.equal(dragging.angle, 1 + Math.PI);
    });

    it('ほかの場面は同じ場面を返す', () => {
        const s = scene(CURSOR_SCENE.SELECT_MOVE);
        assert.equal(orientPartCursorScene(s, 90), s);
    });
});
