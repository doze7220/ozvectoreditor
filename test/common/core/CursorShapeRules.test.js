/**
 * 責務：CursorShapeRules（モード・入力状態・当たり分類からCSS cursor値を決める規則）の公開APIを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveSceneCursor } from '../../../js/common/core/CursorShapeRules.js';
import { CURSOR_SCENE, resolveCursorScene } from '../../../js/common/core/CursorSceneRules.js';
import { resolvePressAction, resolveVertexPressAction, resolveGradientPressAction } from '../../../js/vector/core/PressActionRules.js';
import { InputState, OperationMode } from '../../../js/common/core/InputModes.js';
import { resolveRotationCursor } from '../../../js/common/core/RotationRules.js';

/**
 * 場面の規則の入力を、前の`resolveCursorShape`の入力（当たり分類・外枠のハンドル・回転の角・グラデーションのハンドル・下絵の当たり・ヒゲの先）から作り、
 * `resolveCursorScene`→`resolveSceneCursor`の合成で形を返す（移した前のテストと同じ状況を、本物の押下の表を通して確かめる）。
 * `InputTracker`と同じく、押したら始まること（press）の照会は待機中（IDLE）でパン中でないときだけ行う（isSelectedの呼ばれ方を前と同じに保つ）。
 * @param {object} input makeInputの形の入力
 * @returns {string} 適用すべきCSS cursor値
 */
function resolveCursorShape(input) {
    const { isPanning, isSpacePressed, isLeftDragState, mode, state, isPickingShape, hit, isSelected, scaleHandle, rotationCorner, gradientHandle, underlayTarget, bezierHandle } = input;
    const hasScale = typeof scaleHandle === 'string';
    const hasCorner = typeof rotationCorner === 'string';
    let press = null;
    if (!isPanning && state === InputState.IDLE) {
        const blank = { handle: null, bodyId: null };
        if (mode === OperationMode.SELECT && (hit || hasScale || hasCorner)) {
            const h = hit ?? blank;
            press = { action: resolvePressAction(h, isSelected, scaleHandle, rotationCorner), bodyId: h.bodyId, duplicates: false, converts: false, extendsLine: false };
        } else if (mode === OperationMode.VERTEX && (hit || bezierHandle === true)) {
            const h = hit ?? blank;
            press = { action: resolveVertexPressAction(h, () => false, false, bezierHandle === true ? {} : null, false, null), bodyId: h.bodyId, duplicates: false, converts: false, extendsLine: false };
        } else if (mode === OperationMode.GRADIENT) {
            press = { action: resolveGradientPressAction(gradientHandle ?? null, hit?.bodyId ?? null), bodyId: hit?.bodyId ?? null, duplicates: false, converts: false, extendsLine: false };
        }
    }
    const scene = resolveCursorScene({
        isPanning,
        isSpacePressed,
        isLeftDragState,
        mode,
        state,
        tool: null,
        isPickingShape,
        press,
        underlayTarget: underlayTarget ?? null,
        fillAction: null,
        lineClick: null,
        drag: { handle: scaleHandle ?? null, corner: rotationCorner ?? null, angle: 0, underlayTarget: underlayTarget ?? null, duplicates: false, converts: true, joins: false },
        heldScene: null,
    });
    return resolveSceneCursor(scene);
}

/**
 * 既定（選択モード・IDLE・当たりなし）の入力を作り、overridesで上書きする。
 * @param {object} [overrides] 上書きする項目
 * @returns {object} resolveCursorShapeへ渡す入力
 */
function makeInput(overrides = {}) {
    return {
        isPanning: false,
        isSpacePressed: false,
        isLeftDragState: false,
        mode: OperationMode.SELECT,
        state: InputState.IDLE,
        isPickingShape: () => false,
        hit: { handle: null, bodyId: null },
        isSelected: () => false,
        ...overrides,
    };
}

describe('resolveCursorShape：パン・スペース', () => {
    it('パン中はgrabbing', () => {
        assert.equal(resolveCursorShape(makeInput({ isPanning: true })), 'grabbing');
    });

    it('パン中は他のすべての条件より優先される', () => {
        const input = makeInput({
            isPanning: true,
            isSpacePressed: true,
            mode: OperationMode.CREATE,
            isPickingShape: () => true,
            hit: { handle: { shapeId: 's1', handle: 'move' }, bodyId: 's1' },
        });
        assert.equal(resolveCursorShape(input), 'grabbing');
    });

    it('スペース押下中はgrab（左ドラッグ状態でない）', () => {
        assert.equal(resolveCursorShape(makeInput({ isSpacePressed: true })), 'grab');
    });

    it('スペース押下中はCREATEモードのcrosshairより優先される', () => {
        assert.equal(resolveCursorShape(makeInput({ isSpacePressed: true, mode: OperationMode.CREATE })), 'grab');
    });

    it('スペース押下中でも左ドラッグ状態ならgrabにならず、状態の判定へ進む', () => {
        const input = makeInput({
            isSpacePressed: true,
            isLeftDragState: true,
            state: InputState.MOVING_SELECTION,
        });
        assert.equal(resolveCursorShape(input), 'move');
    });

    it('スペース押下中の左ドラッグ状態（MARQUEE_SELECTING）はdefault', () => {
        const input = makeInput({
            isSpacePressed: true,
            isLeftDragState: true,
            state: InputState.MARQUEE_SELECTING,
        });
        assert.equal(resolveCursorShape(input), 'default');
    });
});

describe('resolveCursorShape：モード', () => {
    it('CREATEモードはcrosshair', () => {
        assert.equal(resolveCursorShape(makeInput({ mode: OperationMode.CREATE })), 'crosshair');
    });

    it('CREATEモードは作成途中（DRAWING）でもcrosshair', () => {
        const input = makeInput({ mode: OperationMode.CREATE, state: InputState.DRAWING });
        assert.equal(resolveCursorShape(input), 'crosshair');
    });

    it('PANモードはgrab', () => {
        assert.equal(resolveCursorShape(makeInput({ mode: OperationMode.PAN })), 'grab');
    });

    it('未知のモードはdefault', () => {
        assert.equal(resolveCursorShape(makeInput({ mode: 'unknown' })), 'default');
    });

    it('選択モード以外では待ち受け中でもcellにならず、当たり分類も見ない', () => {
        const input = makeInput({
            mode: 'unknown',
            isPickingShape: () => true,
            hit: { handle: { shapeId: 's1', handle: 'move' }, bodyId: 's1' },
        });
        assert.equal(resolveCursorShape(input), 'default');
    });
});

describe('resolveCursorShape：選択モード', () => {
    it('待ち受け中はcell', () => {
        assert.equal(resolveCursorShape(makeInput({ isPickingShape: () => true })), 'cell');
    });

    it('ドラッグ中は待ち受け中より優先される（ドラッグの種類の形になる。待ち受け中でも当たり分類より優先されるのはIDLEのとき）', () => {
        const input = makeInput({
            isPickingShape: () => true,
            state: InputState.MOVING_SELECTION,
            hit: { handle: { shapeId: 's1', handle: 'move' }, bodyId: 's1' },
        });
        assert.equal(resolveCursorShape(input), 'move');
        assert.equal(resolveCursorShape({ ...input, state: InputState.IDLE }), 'cell');
    });

    it('パン中・スペース押下中は待ち受け中より優先される', () => {
        assert.equal(resolveCursorShape(makeInput({ isPickingShape: () => true, isPanning: true })), 'grabbing');
        assert.equal(resolveCursorShape(makeInput({ isPickingShape: () => true, isSpacePressed: true })), 'grab');
    });

    it('DRAGGING_HANDLEはmove', () => {
        assert.equal(resolveCursorShape(makeInput({ state: InputState.DRAGGING_HANDLE })), 'move');
    });

    it('MOVING_SELECTIONはmove（当たり分類がnullでも）', () => {
        assert.equal(resolveCursorShape(makeInput({ state: InputState.MOVING_SELECTION, hit: null })), 'move');
    });

    it('MARQUEE_SELECTINGはdefault（ハンドル上でも）', () => {
        const input = makeInput({
            state: InputState.MARQUEE_SELECTING,
            hit: { handle: { shapeId: 's1', handle: 'move' }, bodyId: 's1' },
        });
        assert.equal(resolveCursorShape(input), 'default');
    });

    it('当たり分類がnullならdefault', () => {
        assert.equal(resolveCursorShape(makeInput({ hit: null })), 'default');
    });

    it('選択集合内の図形の本体上はmove', () => {
        const input = makeInput({
            hit: { handle: null, bodyId: 's1' },
            isSelected: (id) => id === 's1',
        });
        assert.equal(resolveCursorShape(input), 'move');
    });

    it('選択集合外の図形の本体上はpointer', () => {
        const input = makeInput({ hit: { handle: null, bodyId: 's2' } });
        assert.equal(resolveCursorShape(input), 'pointer');
    });

    it('何にも当たらなければdefault', () => {
        assert.equal(resolveCursorShape(makeInput()), 'default');
    });
});

describe('resolveCursorShape：頂点の選択モード', () => {
    const vertexInput = (overrides = {}) => makeInput({ mode: OperationMode.VERTEX, ...overrides });

    it('DRAGGING_HANDLEはmove（hitがnullでも）', () => {
        assert.equal(resolveCursorShape(vertexInput({ state: InputState.DRAGGING_HANDLE, hit: null })), 'move');
    });

    it('hitがnullならdefault', () => {
        assert.equal(resolveCursorShape(vertexInput({ hit: null })), 'default');
    });

    it('頂点のハンドル上はmove', () => {
        const hit = { handle: { shapeId: 's1', handle: 'v0' }, bodyId: 's1' };
        assert.equal(resolveCursorShape(vertexInput({ hit })), 'move');
    });

    it('図形の本体上はpointer（選択中でも）', () => {
        const hit = { handle: null, bodyId: 's1' };
        assert.equal(resolveCursorShape(vertexInput({ hit, isSelected: () => true })), 'pointer');
    });

    it('何にも当たらなければdefault', () => {
        assert.equal(resolveCursorShape(vertexInput()), 'default');
    });

    it('パン中はgrabbing、スペース押下中はgrab', () => {
        assert.equal(resolveCursorShape(vertexInput({ isPanning: true })), 'grabbing');
        assert.equal(resolveCursorShape(vertexInput({ isSpacePressed: true })), 'grab');
    });

    it('isPickingShape・isSelectedを呼ばない', () => {
        let calls = 0;
        const fn = () => { calls++; return true; };
        resolveCursorShape(vertexInput({ isPickingShape: fn, isSelected: fn, hit: { handle: null, bodyId: 's1' } }));
        resolveCursorShape(vertexInput({ isPickingShape: fn, isSelected: fn, hit: { handle: { shapeId: 's1', handle: 'v0' }, bodyId: 's1' } }));
        assert.equal(calls, 0);
    });
});

describe('resolveCursorShape：外枠のハンドル（scaleHandle）', () => {
    it('選択モード・IDLEで4方向のresizeを返す', () => {
        assert.equal(resolveCursorShape(makeInput({ scaleHandle: 'nw' })), 'nwse-resize');
        assert.equal(resolveCursorShape(makeInput({ scaleHandle: 'se' })), 'nwse-resize');
        assert.equal(resolveCursorShape(makeInput({ scaleHandle: 'ne' })), 'nesw-resize');
        assert.equal(resolveCursorShape(makeInput({ scaleHandle: 'sw' })), 'nesw-resize');
        assert.equal(resolveCursorShape(makeInput({ scaleHandle: 'e' })), 'ew-resize');
        assert.equal(resolveCursorShape(makeInput({ scaleHandle: 'w' })), 'ew-resize');
        assert.equal(resolveCursorShape(makeInput({ scaleHandle: 'n' })), 'ns-resize');
        assert.equal(resolveCursorShape(makeInput({ scaleHandle: 's' })), 'ns-resize');
    });

    it('SCALING_SELECTION状態でも返す', () => {
        assert.equal(
            resolveCursorShape(makeInput({ state: InputState.SCALING_SELECTION, isLeftDragState: true, scaleHandle: 'e' })),
            'ew-resize',
        );
    });

    it('ハンドルの下に本体・図形のハンドルがあってもresizeが優先される', () => {
        const hit = { handle: { shapeId: 's1', handle: 'move' }, bodyId: 's1' };
        assert.equal(resolveCursorShape(makeInput({ hit, isSelected: () => true, scaleHandle: 'n' })), 'ns-resize');
    });

    it('パン中はgrabbing、スペース押下中はgrab、待ち受け中はcellが優先される', () => {
        assert.equal(resolveCursorShape(makeInput({ isPanning: true, scaleHandle: 'n' })), 'grabbing');
        assert.equal(resolveCursorShape(makeInput({ isSpacePressed: true, scaleHandle: 'n' })), 'grab');
        assert.equal(resolveCursorShape(makeInput({ isPickingShape: () => true, scaleHandle: 'n' })), 'cell');
    });

    it('スペース押下中でも拡大縮小のドラッグ中（左ドラッグ状態）はresizeを維持する', () => {
        assert.equal(
            resolveCursorShape(makeInput({ isSpacePressed: true, isLeftDragState: true, state: InputState.SCALING_SELECTION, scaleHandle: 'sw' })),
            'nesw-resize',
        );
    });

    it('MOVING_SELECTION・DRAGGING_HANDLE・MARQUEE_SELECTINGでは使わない', () => {
        assert.equal(resolveCursorShape(makeInput({ state: InputState.MOVING_SELECTION, scaleHandle: 'e' })), 'move');
        assert.equal(resolveCursorShape(makeInput({ state: InputState.DRAGGING_HANDLE, scaleHandle: 'e' })), 'move');
        assert.equal(resolveCursorShape(makeInput({ state: InputState.MARQUEE_SELECTING, scaleHandle: 'e' })), 'default');
    });

    it('頂点の選択・作成・キャンバス移動のモードでは使わない', () => {
        assert.equal(resolveCursorShape(makeInput({ mode: OperationMode.VERTEX, scaleHandle: 'e' })), 'default');
        assert.equal(resolveCursorShape(makeInput({ mode: OperationMode.CREATE, scaleHandle: 'e' })), 'crosshair');
        assert.equal(resolveCursorShape(makeInput({ mode: OperationMode.PAN, scaleHandle: 'e' })), 'grab');
    });

    it('scaleHandleが省略・undefined・nullなら従来と同じ', () => {
        const hit = { handle: null, bodyId: 's1' };
        assert.equal(resolveCursorShape(makeInput({ hit, isSelected: () => true })), 'move');
        assert.equal(resolveCursorShape(makeInput({ hit, isSelected: () => true, scaleHandle: undefined })), 'move');
        assert.equal(resolveCursorShape(makeInput({ hit, isSelected: () => true, scaleHandle: null })), 'move');
        assert.equal(resolveCursorShape(makeInput({ scaleHandle: null })), 'default');
    });

    it('未知のハンドル名は無視して今の判定へ進む', () => {
        assert.equal(resolveCursorShape(makeInput({ scaleHandle: 'zz' })), 'default');
    });
});

describe('resolveCursorShape：短絡評価と引数不変', () => {
    it('パン中はisPickingShape・isSelectedを呼ばない', () => {
        let calls = 0;
        const input = makeInput({
            isPanning: true,
            isPickingShape: () => { calls++; return false; },
            isSelected: () => { calls++; return false; },
            hit: { handle: null, bodyId: 's1' },
        });
        resolveCursorShape(input);
        assert.equal(calls, 0);
    });

    it('選択モード以外ではisPickingShapeを呼ばない', () => {
        let calls = 0;
        resolveCursorShape(makeInput({
            mode: OperationMode.CREATE,
            isPickingShape: () => { calls++; return false; },
        }));
        assert.equal(calls, 0);
    });

    it('選択モードではisPickingShapeを1回だけ呼ぶ', () => {
        let calls = 0;
        resolveCursorShape(makeInput({ isPickingShape: () => { calls++; return false; } }));
        assert.equal(calls, 1);
    });

    it('isSelectedは本体に当たったときだけ、bodyIdを引数に1回呼ぶ', () => {
        const args = [];
        const isSelected = (id) => { args.push(id); return false; };
        resolveCursorShape(makeInput({ hit: { handle: null, bodyId: 's1' }, isSelected }));
        assert.deepEqual(args, ['s1']);
    });

    it('isSelectedは本体なし・hitがnull・ドラッグ状態では呼ばない', () => {
        let calls = 0;
        const isSelected = () => { calls++; return false; };
        resolveCursorShape(makeInput({ hit: { handle: null, bodyId: null }, isSelected }));
        resolveCursorShape(makeInput({ hit: null, isSelected }));
        resolveCursorShape(makeInput({ state: InputState.MOVING_SELECTION, hit: { handle: null, bodyId: 's1' }, isSelected }));
        assert.equal(calls, 0);
    });

    it('入力オブジェクトとhitを書き換えない', () => {
        const hit = Object.freeze({ handle: null, bodyId: 's1' });
        const input = Object.freeze(makeInput({ hit, isSelected: () => true }));
        assert.equal(resolveCursorShape(input), 'move');
        assert.deepEqual(hit, { handle: null, bodyId: 's1' });
    });
});

describe('resolveCursorShape：回転のカーソル(3c)', () => {
    it('IDLEで回転の範囲の上は回転のカーソル（角ごとに別の値）', () => {
        const values = ['nw', 'ne', 'se', 'sw'].map((rotationCorner) => {
            const value = resolveCursorShape(makeInput({ rotationCorner }));
            assert.equal(value, resolveRotationCursor(rotationCorner));
            assert.ok(value.startsWith('url("data:image/svg+xml,'));
            return value;
        });
        assert.equal(new Set(values).size, 4);
    });

    it('ROTATING_SELECTIONでも回転のカーソル（左ドラッグ状態・スペース押下中でも）', () => {
        assert.equal(
            resolveCursorShape(makeInput({ state: InputState.ROTATING_SELECTION, isLeftDragState: true, isSpacePressed: true, rotationCorner: 'se' })),
            resolveRotationCursor('se'),
        );
    });

    it('外枠のハンドルが優先される', () => {
        assert.equal(resolveCursorShape(makeInput({ scaleHandle: 'nw', rotationCorner: 'nw' })), 'nwse-resize');
    });

    it('パン中・スペース押下中・待ち受け中が優先される', () => {
        assert.equal(resolveCursorShape(makeInput({ isPanning: true, rotationCorner: 'nw' })), 'grabbing');
        assert.equal(resolveCursorShape(makeInput({ isSpacePressed: true, rotationCorner: 'nw' })), 'grab');
        assert.equal(resolveCursorShape(makeInput({ isPickingShape: () => true, rotationCorner: 'nw' })), 'cell');
    });

    it('頂点の選択モード・ほかの状態では出ない', () => {
        assert.equal(resolveCursorShape(makeInput({ mode: OperationMode.VERTEX, rotationCorner: 'nw' })), 'default');
        assert.equal(resolveCursorShape(makeInput({ state: InputState.MOVING_SELECTION, rotationCorner: 'nw' })), 'move');
        assert.equal(resolveCursorShape(makeInput({ state: InputState.SCALING_SELECTION, rotationCorner: 'nw' })), 'default');
        assert.equal(resolveCursorShape(makeInput({ state: InputState.MARQUEE_SELECTING, rotationCorner: 'nw' })), 'default');
    });

    it('未知の角の名前・null・省略は回転の範囲なしの扱い', () => {
        assert.equal(resolveCursorShape(makeInput({ rotationCorner: 'x' })), 'default');
        assert.equal(resolveCursorShape(makeInput({ rotationCorner: null })), 'default');
        assert.equal(resolveCursorShape(makeInput({ hit: { handle: null, bodyId: 's1' } })), 'pointer');
    });
});

describe('resolveCursorShape：グラデーションのモード(2b)', () => {
    const gradient = (overrides = {}) => makeInput({ mode: OperationMode.GRADIENT, ...overrides });

    it('IDLEで当たりなし・図形の上はcrosshair（選択中かは見ない）', () => {
        assert.equal(resolveCursorShape(gradient()), 'crosshair');
        assert.equal(resolveCursorShape(gradient({ hit: null })), 'crosshair');
        assert.equal(resolveCursorShape(gradient({ hit: { handle: null, bodyId: 's1' }, isSelected: () => true })), 'crosshair');
    });

    it('ハンドルの上（gradientHandleが文字列）はmove', () => {
        assert.equal(resolveCursorShape(gradient({ gradientHandle: 'start' })), 'move');
        assert.equal(resolveCursorShape(gradient({ gradientHandle: 'end' })), 'move');
        assert.equal(resolveCursorShape(gradient({ gradientHandle: null })), 'crosshair');
    });

    it('DRAGGING_GRADIENT_HANDLEはmove、REDRAWING_GRADIENTはcrosshair', () => {
        assert.equal(resolveCursorShape(gradient({ state: InputState.DRAGGING_GRADIENT_HANDLE, isLeftDragState: true })), 'move');
        assert.equal(resolveCursorShape(gradient({ state: InputState.REDRAWING_GRADIENT, isLeftDragState: true, gradientHandle: 'start' })), 'crosshair');
    });

    it('パン中はgrabbing、スペース押下はgrab（左ドラッグ中を除く）', () => {
        assert.equal(resolveCursorShape(gradient({ isPanning: true })), 'grabbing');
        assert.equal(resolveCursorShape(gradient({ isSpacePressed: true })), 'grab');
        assert.equal(resolveCursorShape(gradient({ isSpacePressed: true, isLeftDragState: true, state: InputState.DRAGGING_GRADIENT_HANDLE })), 'move');
        assert.equal(resolveCursorShape(gradient({ isSpacePressed: true, isLeftDragState: true, state: InputState.REDRAWING_GRADIENT })), 'crosshair');
    });

    it('待ち受け中でもcellにならない。選択モードではgradientHandleを渡しても結果は変わらない', () => {
        assert.equal(resolveCursorShape(gradient({ isPickingShape: () => true })), 'crosshair');
        assert.equal(resolveCursorShape(makeInput({ gradientHandle: 'start' })), 'default');
        assert.equal(resolveCursorShape(makeInput({ gradientHandle: 'end', hit: { handle: null, bodyId: 's1' } })), 'pointer');
    });
});

describe('resolveCursorShape：塗りつぶしツールのモード(1)', () => {
    const fill = (overrides = {}) => makeInput({ mode: OperationMode.FILL, ...overrides });

    it('当たりなし・図形の上・選択中の図形の上・待ち受け中のどれもcrosshair', () => {
        assert.equal(resolveCursorShape(fill()), 'crosshair');
        assert.equal(resolveCursorShape(fill({ hit: null })), 'crosshair');
        assert.equal(resolveCursorShape(fill({ hit: { handle: null, bodyId: 's1' }, isSelected: () => true })), 'crosshair');
        assert.equal(resolveCursorShape(fill({ isPickingShape: () => true })), 'crosshair');
    });

    it('パン中はgrabbing、スペース押下中はgrabが先', () => {
        assert.equal(resolveCursorShape(fill({ isPanning: true })), 'grabbing');
        assert.equal(resolveCursorShape(fill({ isSpacePressed: true })), 'grab');
    });
});

describe('resolveCursorShape：下絵のモード(2c)', () => {
    const underlay = (overrides = {}) => makeInput({ mode: OperationMode.UNDERLAY, ...overrides });
    const corner = (handle) => ({ kind: 'corner', handle });
    const body = { kind: 'body', handle: null };

    it('IDLEで当たりなし（省略・null）はdefault', () => {
        assert.equal(resolveCursorShape(underlay()), 'default');
        assert.equal(resolveCursorShape(underlay({ underlayTarget: null })), 'default');
    });

    it('角は外枠のハンドルと同じ向き（nw・seはnwse-resize、ne・swはnesw-resize）', () => {
        assert.equal(resolveCursorShape(underlay({ underlayTarget: corner('nw') })), 'nwse-resize');
        assert.equal(resolveCursorShape(underlay({ underlayTarget: corner('se') })), 'nwse-resize');
        assert.equal(resolveCursorShape(underlay({ underlayTarget: corner('ne') })), 'nesw-resize');
        assert.equal(resolveCursorShape(underlay({ underlayTarget: corner('sw') })), 'nesw-resize');
    });

    it('本体はmove', () => {
        assert.equal(resolveCursorShape(underlay({ underlayTarget: body })), 'move');
    });

    it('DRAGGING_UNDERLAYでも角は向きの形・本体はmove', () => {
        const drag = { state: InputState.DRAGGING_UNDERLAY, isLeftDragState: true };
        assert.equal(resolveCursorShape(underlay({ ...drag, underlayTarget: corner('nw') })), 'nwse-resize');
        assert.equal(resolveCursorShape(underlay({ ...drag, underlayTarget: corner('ne') })), 'nesw-resize');
        assert.equal(resolveCursorShape(underlay({ ...drag, underlayTarget: body })), 'move');
    });

    it('ほかの状態ではdefault', () => {
        assert.equal(resolveCursorShape(underlay({ state: InputState.MARQUEE_SELECTING, underlayTarget: body })), 'default');
    });

    it('パン中はgrabbing、スペース押下はgrab（左ドラッグ状態を除く）', () => {
        assert.equal(resolveCursorShape(underlay({ isPanning: true, underlayTarget: body })), 'grabbing');
        assert.equal(resolveCursorShape(underlay({ isSpacePressed: true, underlayTarget: body })), 'grab');
        assert.equal(resolveCursorShape(underlay({
            isSpacePressed: true,
            isLeftDragState: true,
            state: InputState.DRAGGING_UNDERLAY,
            underlayTarget: corner('se'),
        })), 'nwse-resize');
    });

    it('isPickingShape・isSelectedを呼ばず、待ち受け中でもcellにならない', () => {
        const called = [];
        const input = underlay({
            underlayTarget: body,
            isPickingShape: () => { called.push('pick'); return true; },
            isSelected: () => { called.push('sel'); return true; },
        });
        assert.equal(resolveCursorShape(input), 'move');
        assert.deepEqual(called, []);
    });

    it('選択モードではunderlayTargetを渡しても結果は変わらない', () => {
        assert.equal(resolveCursorShape(makeInput({ underlayTarget: body })), 'default');
    });
});

describe('resolveCursorShape：頂点の選択モードのヒゲの先', () => {
    const vertex = (overrides = {}) => makeInput({ mode: OperationMode.VERTEX, ...overrides });

    it('DRAGGING_BEZIER_HANDLE状態はmove（ヒゲの先・当たりによらない）', () => {
        assert.equal(resolveCursorShape(vertex({ state: InputState.DRAGGING_BEZIER_HANDLE, isLeftDragState: true, hit: null })), 'move');
        assert.equal(resolveCursorShape(vertex({ state: InputState.DRAGGING_BEZIER_HANDLE, isLeftDragState: true })), 'move');
    });

    it('PULLING_ANCHOR_HANDLES状態はmove（当たりによらない。スペース押下中でも）', () => {
        assert.equal(resolveCursorShape(vertex({ state: InputState.PULLING_ANCHOR_HANDLES, isLeftDragState: true, hit: null })), 'move');
        assert.equal(resolveCursorShape(vertex({ state: InputState.PULLING_ANCHOR_HANDLES, isLeftDragState: true, hit: { handle: null, bodyId: null } })), 'move');
        assert.equal(resolveCursorShape(vertex({ isSpacePressed: true, isLeftDragState: true, state: InputState.PULLING_ANCHOR_HANDLES })), 'move');
    });

    it('作成モードはPULLING_ANCHOR_HANDLES状態でもcrosshair', () => {
        assert.equal(resolveCursorShape(makeInput({ mode: OperationMode.CREATE, state: InputState.PULLING_ANCHOR_HANDLES })), 'crosshair');
    });

    it('スペース押下中でもヒゲのドラッグ中はmove', () => {
        assert.equal(resolveCursorShape(vertex({ isSpacePressed: true, isLeftDragState: true, state: InputState.DRAGGING_BEZIER_HANDLE })), 'move');
    });

    it('ヒゲの先の上はmove（本体上・空白・当たりなしより先）', () => {
        assert.equal(resolveCursorShape(vertex({ bezierHandle: true, hit: { handle: null, bodyId: null } })), 'move');
        assert.equal(resolveCursorShape(vertex({ bezierHandle: true, hit: { handle: null, bodyId: 's1' } })), 'move');
        assert.equal(resolveCursorShape(vertex({ bezierHandle: true, hit: null })), 'move');
    });

    it('ヒゲの先が無ければ今のとおり', () => {
        assert.equal(resolveCursorShape(vertex({ bezierHandle: false, hit: { handle: null, bodyId: 's1' } })), 'pointer');
        assert.equal(resolveCursorShape(vertex({ hit: { handle: null, bodyId: null } })), 'default');
    });

    it('頂点の選択モード以外ではヒゲの先を見ない', () => {
        assert.equal(resolveCursorShape(makeInput({ mode: OperationMode.SELECT, bezierHandle: true })), 'default');
    });
});

describe('resolveSceneCursor：場面から形への表', () => {
    const scene = (name, fields = {}) => ({ name, tool: null, handle: null, corner: null, angle: null, ...fields });

    it('CURSOR_SCENEの全部の値で空でない文字列を返す（抜けがない）', () => {
        for (const name of Object.values(CURSOR_SCENE)) {
            const value = resolveSceneCursor(scene(name, { handle: 'nw', corner: 'nw', angle: 0 }));
            assert.equal(typeof value, 'string', name);
            assert.notEqual(value, '', name);
        }
    });

    it('変わる形：複製はcopy・塗りつぶしの拾うはcell・回している間は角度つきの絵', () => {
        assert.equal(resolveSceneCursor(scene(CURSOR_SCENE.SELECT_DUPLICATE)), 'copy');
        assert.equal(resolveSceneCursor(scene(CURSOR_SCENE.FILL_PICK_FILL)), 'cell');
        assert.equal(resolveSceneCursor(scene(CURSOR_SCENE.FILL_PICK_STROKE)), 'cell');
        assert.equal(
            resolveSceneCursor(scene(CURSOR_SCENE.SELECT_ROTATING, { corner: 'se', angle: 1 })),
            resolveRotationCursor('se', 1),
        );
    });

    it('回転の場面（待機中）はangleだけ絵の向きを回す（nullなら0と同じ）', () => {
        assert.equal(
            resolveSceneCursor(scene(CURSOR_SCENE.SELECT_ROTATE, { corner: 'se', angle: Math.PI / 2 })),
            resolveRotationCursor('se', Math.PI / 2),
        );
        assert.notEqual(
            resolveSceneCursor(scene(CURSOR_SCENE.SELECT_ROTATE, { corner: 'se', angle: Math.PI / 2 })),
            resolveSceneCursor(scene(CURSOR_SCENE.SELECT_ROTATE, { corner: 'se' })),
        );
        assert.equal(resolveSceneCursor(scene(CURSOR_SCENE.SELECT_ROTATE, { corner: 'se' })), resolveRotationCursor('se'));
    });

    it('アンカーの場面：印はmove・親のリンクの端はgrab・引いている間はgrabbing・矢印の先は向きに合わせた回転の絵', () => {
        assert.equal(resolveSceneCursor(scene(CURSOR_SCENE.CHARACTER_ANCHOR_MOVE)), 'move');
        assert.equal(resolveSceneCursor(scene(CURSOR_SCENE.CHARACTER_ANCHOR_LINK)), 'grab');
        assert.equal(resolveSceneCursor(scene(CURSOR_SCENE.CHARACTER_ANCHOR_LINKING)), 'grabbing');
        assert.equal(
            resolveSceneCursor(scene(CURSOR_SCENE.CHARACTER_ANCHOR_ROTATE, { angle: 1 })),
            resolveRotationCursor('ne', 1 + Math.PI / 4),
        );
        assert.equal(
            resolveSceneCursor(scene(CURSOR_SCENE.CHARACTER_ANCHOR_ROTATE)),
            resolveRotationCursor('ne', Math.PI / 4),
        );
    });

    it('表に無い名前はdefault', () => {
        assert.equal(resolveSceneCursor(scene('zzz')), 'default');
    });
});
