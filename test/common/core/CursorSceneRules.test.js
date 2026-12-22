/**
 * 責務：CursorSceneRules（場面の判定）と、場面から形への表（CursorShapeRules.resolveSceneCursor）の公開APIを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CURSOR_SCENE, resolveCursorScene, resolveHasLeftLastPoint } from '../../../js/common/core/CursorSceneRules.js';
import { resolveSceneCursor } from '../../../js/common/core/CursorShapeRules.js';
import { InputState, OperationMode, CharacterOperationMode } from '../../../js/common/core/InputModes.js';
import { resolvePressAction, resolveVertexPressAction, resolveGradientPressAction, resolvePenPressAction } from '../../../js/vector/core/PressActionRules.js';
import { resolveFillClickAction } from '../../../js/vector/core/FillToolRules.js';
import { DRAWN_LINE_PRESS_ACTION } from '../../../js/common/shapes/DrawnLinePressRules.js';
import { resolveRotationCursor } from '../../../js/common/core/RotationRules.js';

/**
 * 既定（選択モード・IDLE・押す所の情報なし）の入力を作り、overridesで上書きする。
 * @param {object} [overrides] 上書きする項目
 * @returns {object} resolveCursorSceneへ渡す入力
 */
function makeInput(overrides = {}) {
    return {
        isPanning: false,
        isSpacePressed: false,
        isLeftDragState: false,
        mode: OperationMode.SELECT,
        state: InputState.IDLE,
        tool: null,
        isPickingShape: () => false,
        press: null,
        underlayTarget: null,
        fillAction: null,
        lineClick: null,
        hasLeftLastPoint: false,
        drag: null,
        heldScene: null,
        ...overrides,
    };
}

/**
 * 押す所の情報を作る。
 * @param {object} action 押下の表の戻り値（nullも可）
 * @param {object} [overrides] 上書きする項目
 * @returns {object} press
 */
function makePress(action, overrides = {}) {
    return { action, bodyId: null, duplicates: false, converts: false, extendsLine: false, ...overrides };
}

/**
 * 入力から場面の名前と形を返す。
 * @param {object} input 入力
 * @returns {{name: string, cursor: string}} 場面の名前と形
 */
function resolve(input) {
    const scene = resolveCursorScene(input);
    return { name: scene.name, cursor: resolveSceneCursor(scene) };
}

/**
 * 図形IDが選択集合内かを返す（テスト用。'sel'だけが選択中）。
 * @param {string} id 図形ID
 * @returns {boolean} 選択中か
 */
function isSelected(id) {
    return id === 'sel';
}
const NO_HIT = { handle: null, bodyId: null };

describe('resolveCursorScene：共通', () => {
    it('パン中はpanning/grabbing（すべてに優先）', () => {
        assert.deepEqual(resolve(makeInput({ isPanning: true, mode: OperationMode.CREATE })), { name: 'panning', cursor: 'grabbing' });
    });

    it('Space押下中で左ドラッグ状態でなければpannable/grab、左ドラッグ状態なら進む', () => {
        assert.deepEqual(resolve(makeInput({ isSpacePressed: true, mode: OperationMode.FILL })), { name: 'pannable', cursor: 'grab' });
        assert.deepEqual(
            resolve(makeInput({ isSpacePressed: true, isLeftDragState: true, state: InputState.MOVING_SELECTION, drag: { duplicates: false } })),
            { name: 'selectMove', cursor: 'move' },
        );
    });

    it('キャンバス移動のモードはpannable', () => {
        assert.deepEqual(resolve(makeInput({ mode: OperationMode.PAN })), { name: 'pannable', cursor: 'grab' });
    });

    it('知らない操作モードはunknown/default', () => {
        assert.deepEqual(resolve(makeInput({ mode: 'zzz' })), { name: 'unknown', cursor: 'default' });
    });

    it('heldSceneがあればそれ（モード別の判定より先。Spaceのパンよりは後）', () => {
        const heldScene = { name: CURSOR_SCENE.DRAW_CONVERT, tool: 'pen', handle: null, corner: null, angle: null };
        assert.equal(resolveCursorScene(makeInput({ mode: OperationMode.CREATE, state: InputState.DRAWING_FREEHAND, heldScene })), heldScene);
        assert.equal(resolveCursorScene(makeInput({ isSpacePressed: true, heldScene })).name, 'pannable');
    });

    it('該当しない項目はnull', () => {
        assert.deepEqual(resolveCursorScene(makeInput()), { name: 'selectEmpty', tool: null, handle: null, corner: null, angle: null });
    });
});

describe('resolveCursorScene：選択', () => {
    const select = (overrides = {}) => makeInput({ mode: OperationMode.SELECT, ...overrides });
    const pressOf = (hit, scaleHandle = null, rotationCorner = null, extra = {}) =>
        makePress(resolvePressAction(hit, isSelected, scaleHandle, rotationCorner), { bodyId: hit.bodyId, ...extra });

    it('待ち受け中はselectPick/cell（当たりより先。外枠・回転・図形の上でも）', () => {
        const isPickingShape = () => true;
        assert.deepEqual(resolve(select({ isPickingShape })), { name: 'selectPick', cursor: 'cell' });
        assert.equal(resolve(select({ isPickingShape, press: pressOf(NO_HIT, 'nw') })).cursor, 'cell');
        assert.equal(resolve(select({ isPickingShape, press: pressOf(NO_HIT, null, 'nw') })).cursor, 'cell');
        assert.equal(resolve(select({ isPickingShape, press: pressOf({ handle: null, bodyId: 'sel' }) })).cursor, 'cell');
    });

    it('ドラッグ中は待ち受け中でもドラッグの種類の場面（MOVING_SELECTION＋待ち受け中はselectMove/move）', () => {
        const isPickingShape = () => true;
        assert.deepEqual(
            resolve(select({ isPickingShape, state: InputState.MOVING_SELECTION, isLeftDragState: true, drag: { duplicates: false } })),
            { name: 'selectMove', cursor: 'move' },
        );
    });

    it('待機中の外枠のハンドルはselectScaleで向きの矢印', () => {
        const scene = resolveCursorScene(select({ press: pressOf(NO_HIT, 'nw') }));
        assert.equal(scene.name, 'selectScale');
        assert.equal(scene.handle, 'nw');
        assert.equal(resolveSceneCursor(scene), 'nwse-resize');
        assert.equal(resolve(select({ press: pressOf(NO_HIT, 'e') })).cursor, 'ew-resize');
    });

    it('知らないハンドル名・角はdefault', () => {
        assert.equal(resolve(select({ press: pressOf(NO_HIT, 'zz') })).cursor, 'default');
        assert.equal(resolve(select({ press: pressOf(NO_HIT, null, 'zz') })).cursor, 'default');
    });

    it('待機中の回転の範囲はselectRotate、回転の絵', () => {
        const scene = resolveCursorScene(select({ press: pressOf(NO_HIT, null, 'se') }));
        assert.equal(scene.name, 'selectRotate');
        assert.equal(scene.corner, 'se');
        assert.equal(resolveSceneCursor(scene), resolveRotationCursor('se'));
    });

    it('選択の本体はselectMove/move、AltならselectDuplicate/copy', () => {
        const hit = { handle: null, bodyId: 'sel' };
        assert.deepEqual(resolve(select({ press: pressOf(hit) })), { name: 'selectMove', cursor: 'move' });
        assert.deepEqual(resolve(select({ press: pressOf(hit, null, null, { duplicates: true }) })), { name: 'selectDuplicate', cursor: 'copy' });
    });

    it('選択外の図形の上はselectSelectable/pointer、空白はselectEmpty/default', () => {
        assert.deepEqual(resolve(select({ press: pressOf({ handle: null, bodyId: 'other' }) })), { name: 'selectSelectable', cursor: 'pointer' });
        assert.deepEqual(resolve(select({ press: pressOf(NO_HIT) })), { name: 'selectEmpty', cursor: 'default' });
    });

    it('pressがnull（位置・当たり不明）はselectEmpty', () => {
        assert.deepEqual(resolve(select()), { name: 'selectEmpty', cursor: 'default' });
    });

    it('ドラッグ中：拡大縮小・回転（角度つき）・移動・複製・範囲選択', () => {
        const scale = resolveCursorScene(select({ state: InputState.SCALING_SELECTION, drag: { handle: 'ne' } }));
        assert.equal(scale.name, 'selectScale');
        assert.equal(resolveSceneCursor(scale), 'nesw-resize');

        const rotating = resolveCursorScene(select({ state: InputState.ROTATING_SELECTION, drag: { corner: 'nw', angle: Math.PI / 2 } }));
        assert.equal(rotating.name, 'selectRotating');
        assert.equal(rotating.corner, 'nw');
        assert.equal(rotating.angle, Math.PI / 2);
        assert.equal(resolveSceneCursor(rotating), resolveRotationCursor('nw', Math.PI / 2));

        assert.equal(resolve(select({ state: InputState.MOVING_SELECTION, drag: { duplicates: true } })).cursor, 'copy');
        assert.equal(resolve(select({ state: InputState.MOVING_SELECTION, drag: { duplicates: false } })).cursor, 'move');
        assert.equal(resolve(select({ state: InputState.MARQUEE_SELECTING })).name, 'selectEmpty');
    });

    it('isPickingShapeは選択の待機中だけ呼ぶ（ドラッグ中・ほかのモードでは呼ばない）', () => {
        let calls = 0;
        const isPickingShape = () => { calls += 1; return false; };
        resolveCursorScene(select({ isPickingShape, state: InputState.MOVING_SELECTION, drag: {} }));
        resolveCursorScene(makeInput({ isPickingShape, mode: OperationMode.VERTEX }));
        resolveCursorScene(makeInput({ isPickingShape, mode: OperationMode.CREATE }));
        assert.equal(calls, 0);
        resolveCursorScene(select({ isPickingShape }));
        assert.equal(calls, 1);
    });
});

describe('resolveCursorScene：頂点の選択', () => {
    const vertex = (overrides = {}) => makeInput({ mode: OperationMode.VERTEX, ...overrides });
    const handle = { shapeId: 'a', handle: 'p0' };
    const vp = (hit, { selected = false, additive = false, bezier = null, convert = false, insertion = null } = {}, extra = {}) =>
        makePress(resolveVertexPressAction(hit, () => selected, additive, bezier, convert, insertion), { bodyId: hit.bodyId, ...extra });

    it('ヒゲの先はvertexBezierTip/move', () => {
        assert.deepEqual(resolve(vertex({ press: vp(NO_HIT, { bezier: { id: 1 } }) })), { name: 'vertexBezierTip', cursor: 'move' });
        assert.equal(resolve(vertex({ state: InputState.DRAGGING_BEZIER_HANDLE })).name, 'vertexBezierTip');
    });

    it('点の上はvertexPoint/move（選んでいる・選んでいない・additive＋選んでいない＝actionがnull）', () => {
        const hit = { handle, bodyId: null };
        assert.deepEqual(resolve(vertex({ press: vp(hit, { selected: true }) })), { name: 'vertexPoint', cursor: 'move' });
        assert.equal(resolve(vertex({ press: vp(hit) })).name, 'vertexPoint');
        const ctrl = vp(hit, { additive: true });
        assert.equal(ctrl.action, null);
        assert.equal(resolve(vertex({ press: ctrl })).name, 'vertexPoint');
    });

    it('Altの点の切り替えはconvertsが真ならvertexConvert、偽ならvertexPoint', () => {
        const hit = { handle, bodyId: null };
        assert.deepEqual(resolve(vertex({ press: vp(hit, { convert: true }, { converts: true }) })), { name: 'vertexConvert', cursor: 'move' });
        assert.equal(resolve(vertex({ press: vp(hit, { convert: true }, { converts: false }) })).name, 'vertexPoint');
    });

    it('区間を押して点を入れるはvertexInsert/pointer', () => {
        const insertion = { isSelected: () => true, locate: () => ({ point: { x: 0, y: 0 }, tangent: null }) };
        assert.deepEqual(
            resolve(vertex({ press: vp({ handle: null, bodyId: 'a' }, { insertion }) })),
            { name: 'vertexInsert', cursor: 'pointer' },
        );
    });

    it('本体の上はvertexBody/pointer、空白はvertexEmpty/default、pressがnullもvertexEmpty', () => {
        assert.deepEqual(resolve(vertex({ press: vp({ handle: null, bodyId: 'a' }) })), { name: 'vertexBody', cursor: 'pointer' });
        assert.deepEqual(resolve(vertex({ press: vp(NO_HIT) })), { name: 'vertexEmpty', cursor: 'default' });
        assert.deepEqual(resolve(vertex()), { name: 'vertexEmpty', cursor: 'default' });
    });

    it('ドラッグ中：点の切り替え・つながる・範囲選択', () => {
        assert.equal(resolve(vertex({ state: InputState.PULLING_ANCHOR_HANDLES, drag: { converts: true } })).name, 'vertexConvert');
        assert.equal(resolve(vertex({ state: InputState.PULLING_ANCHOR_HANDLES, drag: { converts: false } })).name, 'vertexPoint');
        assert.equal(resolve(vertex({ state: InputState.DRAGGING_HANDLE, drag: { joins: true } })).name, 'vertexJoin');
        assert.deepEqual(resolve(vertex({ state: InputState.DRAGGING_HANDLE, drag: { joins: false } })), { name: 'vertexPoint', cursor: 'move' });
        assert.deepEqual(resolve(vertex({ state: InputState.MARQUEE_SELECTING })), { name: 'vertexEmpty', cursor: 'default' });
    });
});

describe('resolveCursorScene：作るツール', () => {
    const create = (overrides = {}) => makeInput({ mode: OperationMode.CREATE, tool: 'pen', ...overrides });

    it('どの場面もcrosshairで、toolをそのまま持つ', () => {
        const cases = [
            [{ state: InputState.PULLING_ANCHOR_HANDLES }, 'drawConvert'],
            [{ state: InputState.DRAWING, lineClick: 'close' }, 'drawClose'],
            [{ state: InputState.DRAWING, lineClick: 'join' }, 'drawJoin'],
            [{ state: InputState.DRAWING, lineClick: 'finish', hasLeftLastPoint: true }, 'drawFinish'],
            [{ state: InputState.DRAWING, lineClick: 'finish', hasLeftLastPoint: false }, 'draw'],
            [{ state: InputState.DRAWING, lineClick: 'addPoint' }, 'draw'],
            [{ state: InputState.DRAWING_FREEHAND, lineClick: 'join' }, 'drawJoin'],
            [{ state: InputState.DRAWING_FREEHAND, lineClick: null }, 'draw'],
            [{ press: makePress({ type: 'convertAnchor', target: {}, selects: false }) }, 'drawConvert'],
            [{ press: makePress(resolvePenPressAction(false, true, NO_HIT, () => true), { extendsLine: true }) }, 'drawExtend'],
            [{ press: makePress({ type: 'penPress' }) }, 'draw'],
            [{}, 'draw'],
        ];
        for (const [overrides, name] of cases) {
            const scene = resolveCursorScene(create(overrides));
            assert.equal(scene.name, name);
            assert.equal(scene.tool, 'pen');
            assert.equal(resolveSceneCursor(scene), 'crosshair');
        }
    });

    it('点の切り替えが描き足しより先（IDLE）', () => {
        const press = makePress({ type: 'convertAnchor', target: {}, selects: false }, { extendsLine: true });
        assert.equal(resolveCursorScene(create({ press })).name, 'drawConvert');
    });

    it('close・join・addPointはhasLeftLastPointの値で変わらない', () => {
        for (const hasLeftLastPoint of [true, false]) {
            assert.equal(resolveCursorScene(create({ state: InputState.DRAWING, lineClick: 'close', hasLeftLastPoint })).name, 'drawClose');
            assert.equal(resolveCursorScene(create({ state: InputState.DRAWING, lineClick: 'join', hasLeftLastPoint })).name, 'drawJoin');
            assert.equal(resolveCursorScene(create({ state: InputState.DRAWING, lineClick: 'addPoint', hasLeftLastPoint })).name, 'draw');
        }
    });
});

describe('resolveHasLeftLastPoint', () => {
    it('lineClickがnullなら前の値のまま', () => {
        assert.equal(resolveHasLeftLastPoint(true, null), true);
        assert.equal(resolveHasLeftLastPoint(false, null), false);
    });

    it('finish以外（close・join・addPoint）ならtrue', () => {
        for (const lineClick of ['close', 'join', 'addPoint']) {
            assert.equal(resolveHasLeftLastPoint(true, lineClick), true);
            assert.equal(resolveHasLeftLastPoint(false, lineClick), true);
        }
    });

    it('finishなら前の値のまま', () => {
        assert.equal(resolveHasLeftLastPoint(true, 'finish'), true);
        assert.equal(resolveHasLeftLastPoint(false, 'finish'), false);
    });
});

describe('resolveCursorScene：塗りつぶし・グラデーション・下絵', () => {
    it('塗りつぶしは本物のresolveFillClickActionの結果から場面と形が決まる', () => {
        const fill = (shift, alt) => resolve(makeInput({ mode: OperationMode.FILL, fillAction: resolveFillClickAction(shift, alt) }));
        assert.deepEqual(fill(false, false), { name: 'fillPaint', cursor: 'crosshair' });
        assert.deepEqual(fill(true, false), { name: 'fillPaintStroke', cursor: 'crosshair' });
        assert.deepEqual(fill(false, true), { name: 'fillPickFill', cursor: 'cell' });
        assert.deepEqual(fill(true, true), { name: 'fillPickStroke', cursor: 'cell' });
        assert.equal(resolve(makeInput({ mode: OperationMode.FILL })).name, 'fillPaint');
    });

    it('グラデーションのハンドルの上・ドラッグ中はgradientHandle/move、それ以外はgradientPlace/crosshair', () => {
        const gradient = (overrides = {}) => makeInput({ mode: OperationMode.GRADIENT, ...overrides });
        const press = (handle) => makePress(resolveGradientPressAction(handle, null));
        assert.deepEqual(resolve(gradient({ press: press('start') })), { name: 'gradientHandle', cursor: 'move' });
        assert.deepEqual(resolve(gradient({ press: press(null) })), { name: 'gradientPlace', cursor: 'crosshair' });
        assert.equal(resolve(gradient()).name, 'gradientPlace');
        assert.equal(resolve(gradient({ state: InputState.DRAGGING_GRADIENT_HANDLE })).name, 'gradientHandle');
        assert.equal(resolve(gradient({ state: InputState.REDRAWING_GRADIENT, press: press('end') })).name, 'gradientPlace');
    });

    it('下絵：角はunderlayScale（向きの矢印）、本体はunderlayMove、なしはunderlayEmpty', () => {
        const underlay = (overrides = {}) => makeInput({ mode: OperationMode.UNDERLAY, ...overrides });
        const scene = resolveCursorScene(underlay({ underlayTarget: { kind: 'corner', handle: 'sw' } }));
        assert.equal(scene.name, 'underlayScale');
        assert.equal(scene.handle, 'sw');
        assert.equal(resolveSceneCursor(scene), 'nesw-resize');
        assert.deepEqual(resolve(underlay({ underlayTarget: { kind: 'body', handle: null } })), { name: 'underlayMove', cursor: 'move' });
        assert.deepEqual(resolve(underlay()), { name: 'underlayEmpty', cursor: 'default' });
        assert.equal(resolve(underlay({ underlayTarget: { kind: 'corner', handle: 'zz' } })).cursor, 'default');
    });

    it('下絵のドラッグ中は押した所（drag.underlayTarget）で決まる', () => {
        const input = makeInput({
            mode: OperationMode.UNDERLAY,
            state: InputState.DRAGGING_UNDERLAY,
            underlayTarget: null,
            drag: { underlayTarget: { kind: 'corner', handle: 'nw' } },
        });
        assert.deepEqual(resolve(input), { name: 'underlayScale', cursor: 'nwse-resize' });
    });
});

describe('アンカーのツール（キャラクターエディタだけの操作モード）', () => {
    const anchor = (overrides = {}) => makeInput({ mode: CharacterOperationMode.CHARACTER_ANCHOR, ...overrides });

    it('場面は characterAnchor、形は crosshair', () => {
        assert.deepEqual(resolve(anchor()), { name: 'characterAnchor', cursor: 'crosshair' });
    });

    it('画面の移動中・Spaceは先に効く', () => {
        assert.equal(resolve(anchor({ isPanning: true })).name, 'panning');
        assert.equal(resolve(anchor({ isSpacePressed: true })).name, 'pannable');
    });

    it('押す所の情報があっても場面は変わらない', () => {
        const press = makePress(resolvePressAction({ handle: null, bodyId: 'sel' }, isSelected));
        assert.equal(resolve(anchor({ press })).name, 'characterAnchor');
    });
});

describe('選択のツールのアンカーの当たり（characterAnchorTarget）', () => {
    const target = (kind, extra = {}) => ({ kind, dragging: false, angle: 0, ...extra });

    it('印は characterAnchorMove（move）', () => {
        assert.deepEqual(resolve(makeInput({ characterAnchorTarget: target('mark') })), { name: 'characterAnchorMove', cursor: 'move' });
    });

    it('矢印の先は characterAnchorRotate で、矢印の向きを angle に持つ', () => {
        const scene = resolveCursorScene(makeInput({ characterAnchorTarget: target('arrow', { angle: 1.25 }) }));
        assert.equal(scene.name, 'characterAnchorRotate');
        assert.equal(scene.angle, 1.25);
    });

    it('親のリンクの端は characterAnchorLink（grab）、引いている間は characterAnchorLinking（grabbing）', () => {
        assert.deepEqual(resolve(makeInput({ characterAnchorTarget: target('link') })), { name: 'characterAnchorLink', cursor: 'grab' });
        assert.deepEqual(resolve(makeInput({ characterAnchorTarget: target('link', { dragging: true }) })), { name: 'characterAnchorLinking', cursor: 'grabbing' });
    });

    it('画面の移動・Space・heldScene は先に効く', () => {
        assert.equal(resolve(makeInput({ characterAnchorTarget: target('mark'), isPanning: true })).name, 'panning');
        assert.equal(resolve(makeInput({ characterAnchorTarget: target('mark'), isSpacePressed: true })).name, 'pannable');
        const held = { name: 'draw', tool: 'pen', handle: null, corner: null, angle: null };
        assert.equal(resolveCursorScene(makeInput({ characterAnchorTarget: target('mark'), heldScene: held })), held);
    });

    it('アンカーの当たりは press より先に決まる', () => {
        const press = makePress(resolvePressAction({ handle: null, bodyId: 'sel' }, isSelected));
        assert.equal(resolve(makeInput({ characterAnchorTarget: target('mark'), press })).name, 'characterAnchorMove');
    });

    it('選択のモード以外・当たりが null・知らない種類は今までの場面', () => {
        assert.equal(resolve(makeInput({ mode: OperationMode.VERTEX, characterAnchorTarget: target('mark') })).name, 'vertexEmpty');
        assert.equal(resolve(makeInput({ characterAnchorTarget: null })).name, 'selectEmpty');
        assert.equal(resolve(makeInput({ characterAnchorTarget: target('zzz') })).name, 'selectEmpty');
        assert.equal(resolve(makeInput()).name, 'selectEmpty');
    });
});

describe('定義の一致', () => {
    it('lineClickの文字列はDRAWN_LINE_PRESS_ACTIONの値と同じ', () => {
        assert.equal(DRAWN_LINE_PRESS_ACTION.CLOSE, 'close');
        assert.equal(DRAWN_LINE_PRESS_ACTION.JOIN, 'join');
        assert.equal(DRAWN_LINE_PRESS_ACTION.FINISH, 'finish');
        assert.equal(DRAWN_LINE_PRESS_ACTION.ADD_POINT, 'addPoint');
    });

    it('押下の表の戻り値のtypeの文字列を規則が読める（本物の表で確かめ済みの値）', () => {
        assert.equal(resolvePressAction({ handle: null, bodyId: 'sel' }, isSelected).type, 'moveSelection');
        assert.equal(resolveGradientPressAction('start').type, 'dragGradientHandle');
        assert.equal(resolvePenPressAction(true, true, { handle: { shapeId: 'a', handle: 'p' }, bodyId: null }, () => true).type, 'convertAnchor');
    });
});

describe('resolveSceneCursor：表', () => {
    const expected = {
        panning: 'grabbing',
        pannable: 'grab',
        selectPick: 'cell',
        selectDuplicate: 'copy',
        selectMove: 'move',
        selectSelectable: 'pointer',
        selectEmpty: 'default',
        vertexBezierTip: 'move',
        vertexConvert: 'move',
        vertexJoin: 'move',
        vertexPoint: 'move',
        vertexInsert: 'pointer',
        vertexBody: 'pointer',
        vertexEmpty: 'default',
        drawConvert: 'crosshair',
        drawExtend: 'crosshair',
        drawClose: 'crosshair',
        drawJoin: 'crosshair',
        drawFinish: 'crosshair',
        draw: 'crosshair',
        fillPickFill: 'cell',
        fillPickStroke: 'cell',
        fillPaintStroke: 'crosshair',
        fillPaint: 'crosshair',
        gradientHandle: 'move',
        gradientPlace: 'crosshair',
        underlayMove: 'move',
        underlayEmpty: 'default',
        characterAnchor: 'crosshair',
        characterAnchorMove: 'move',
        characterAnchorLink: 'grab',
        characterAnchorLinking: 'grabbing',
        unknown: 'default',
    };
    const scene = (name, fields = {}) => ({ name, tool: null, handle: null, corner: null, angle: null, ...fields });

    it('場面の名前ごとの形（引数なしで決まるもの）', () => {
        for (const [name, cursor] of Object.entries(expected)) {
            assert.equal(resolveSceneCursor(scene(name)), cursor, name);
        }
    });

    it('向きの矢印・回転の絵（知らない名前はdefault）', () => {
        assert.equal(resolveSceneCursor(scene('selectScale', { handle: 'se' })), 'nwse-resize');
        assert.equal(resolveSceneCursor(scene('selectScale', { handle: 'x' })), 'default');
        assert.equal(resolveSceneCursor(scene('underlayScale', { handle: 'n' })), 'ns-resize');
        assert.equal(resolveSceneCursor(scene('underlayScale', { handle: null })), 'default');
        assert.equal(resolveSceneCursor(scene('selectRotate', { corner: 'ne' })), resolveRotationCursor('ne'));
        assert.equal(resolveSceneCursor(scene('selectRotate', { corner: 'x' })), 'default');
        assert.equal(resolveSceneCursor(scene('selectRotating', { corner: 'ne', angle: 0.5 })), resolveRotationCursor('ne', 0.5));
        assert.equal(resolveSceneCursor(scene('selectRotating', { corner: 'x', angle: 0.5 })), 'default');
        assert.equal(resolveSceneCursor(scene('characterAnchorRotate', { angle: 0.5 })), resolveRotationCursor('ne', 0.5 + Math.PI / 4));
        assert.equal(resolveSceneCursor(scene('characterAnchorRotate')), resolveRotationCursor('ne', Math.PI / 4));
    });

    it('CURSOR_SCENEの全部の値が表にあり、抜けがない', () => {
        const handled = new Set([...Object.keys(expected), 'selectScale', 'selectRotate', 'selectRotating', 'underlayScale', 'characterAnchorRotate']);
        for (const name of Object.values(CURSOR_SCENE)) {
            assert.ok(handled.has(name), `${name} がテストの表にない`);
        }
        assert.equal(handled.size, Object.values(CURSOR_SCENE).length);
    });

    it('表に無い名前・nullはdefault。prototypeの名前を拾わない', () => {
        assert.equal(resolveSceneCursor(scene('zzz')), 'default');
        assert.equal(resolveSceneCursor(scene('toString')), 'default');
        assert.equal(resolveSceneCursor(null), 'default');
    });
});
