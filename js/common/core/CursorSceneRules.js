/**
 * 責務: キャンバスの上のカーソルの場面（ツールと、ここで押したら起きることの組）を、渡された照会の結果から1つ決める規則を、状態を持たない関数として提供する。
 * 形（cursorの値）・当たりの計算・図形種別の解釈を持たない。引数を書き換えない。DOMなし。importはInputModes.jsのみ。
 */

import { InputState, OperationMode, CharacterOperationMode } from './InputModes.js';

/**
 * 場面の名前の一覧（唯一の定義箇所）。値は名前と同じ文字列。場面から形への表（`CursorShapeRules.resolveSceneCursor`）はこの全部の値を持つ。
 * 場面を足すときに直す所（全部）：
 * 1. ここへ1エントリを足す。
 * 2. `CursorShapeRules`の`SCENE_CURSORS`へ今の形（絵が無いときの形、絵の後ろの予備の形）を足す。
 * 3. `CursorSpriteRules`の表（作る場面以外は表A、作る場面は表B）へ、絵の候補のファイル名の並びを足す（絵を持たない場面は足さない）。
 * 4. 絵を足すなら、`asset/sprite/CURSORS.md`の表へファイル名を足す（`test/common/core/CursorSpriteRules.list.test.js`が表との食い違いを見つける）。
 * 抜けは`CursorShapeRules`・`CursorSpriteRules`のテストが見つける。
 * @readonly
 * @enum {string}
 */
export const CURSOR_SCENE = Object.freeze({
    PANNING: 'panning',
    PANNABLE: 'pannable',
    SELECT_PICK: 'selectPick',
    SELECT_SCALE: 'selectScale',
    SELECT_ROTATE: 'selectRotate',
    SELECT_ROTATING: 'selectRotating',
    SELECT_DUPLICATE: 'selectDuplicate',
    SELECT_MOVE: 'selectMove',
    SELECT_SELECTABLE: 'selectSelectable',
    SELECT_EMPTY: 'selectEmpty',
    VERTEX_BEZIER_TIP: 'vertexBezierTip',
    VERTEX_CONVERT: 'vertexConvert',
    VERTEX_JOIN: 'vertexJoin',
    VERTEX_POINT: 'vertexPoint',
    VERTEX_INSERT: 'vertexInsert',
    VERTEX_BODY: 'vertexBody',
    VERTEX_EMPTY: 'vertexEmpty',
    DRAW_CONVERT: 'drawConvert',
    DRAW_EXTEND: 'drawExtend',
    DRAW_CLOSE: 'drawClose',
    DRAW_JOIN: 'drawJoin',
    DRAW_FINISH: 'drawFinish',
    DRAW: 'draw',
    FILL_PICK_FILL: 'fillPickFill',
    FILL_PICK_STROKE: 'fillPickStroke',
    FILL_PAINT_STROKE: 'fillPaintStroke',
    FILL_PAINT: 'fillPaint',
    GRADIENT_HANDLE: 'gradientHandle',
    GRADIENT_PLACE: 'gradientPlace',
    UNDERLAY_SCALE: 'underlayScale',
    UNDERLAY_MOVE: 'underlayMove',
    UNDERLAY_EMPTY: 'underlayEmpty',
    CHARACTER_ANCHOR: 'characterAnchor',
    CHARACTER_ANCHOR_MOVE: 'characterAnchorMove',
    CHARACTER_ANCHOR_ROTATE: 'characterAnchorRotate',
    CHARACTER_ANCHOR_LINK: 'characterAnchorLink',
    CHARACTER_ANCHOR_LINKING: 'characterAnchorLinking',
    UNKNOWN: 'unknown',
});

/**
 * カーソルの場面。該当しない項目は`null`。
 * - `name`：`CURSOR_SCENE`の値。
 * - `tool`：作るツールの場面（`draw*`）だけ、渡された`tool`（今の図形種別の文字列）をそのまま入れる。規則は中身を解釈せず、ツールの別を見分けるために持つ。
 * - `handle`：`selectScale`・`underlayScale`の外枠のハンドル名。
 * - `corner`：`selectRotate`・`selectRotating`の回転の範囲の角の名前。
 * - `angle`：`characterAnchorRotate`の矢印の向き（ラジアン。`CursorSceneInput.characterAnchorTarget.angle`）。`selectRotating`の今当てている角度（ラジアン）。`selectRotate`でも、外枠が傾いているとき（キャラクターエディタのパーツの外枠）は外枠の向き（ラジアン）を入れてよい（`resolveCursorScene`は今のまま`null`を入れ、入力側が直す）。
 * @typedef {Object} CursorScene
 * @property {string} name
 * @property {string|null} tool
 * @property {string|null} handle
 * @property {string|null} corner
 * @property {number|null} angle
 */

/**
 * カーソル位置で押したら始まること。位置・当たりが不明なときは入力側が`null`を渡す。
 * - `action`：今の押下の表（`resolvePressAction`・`resolveVertexPressAction`・`resolveGradientPressAction`・`resolvePenPressAction`）の戻り値をそのまま（`type`を読むだけ）。`null`もありうる。
 * - `bodyId`：当たりの本体の図形ID。なければ`null`。
 * - `duplicates`：`Alt`を押しているか。
 * - `converts`：`action`が`convertAnchor`のとき`canConvertAnchorAt`の結果。
 * - `extendsLine`：描き始めの吸い付きが描き足しになるか。
 * @typedef {Object} CursorPress
 * @property {{type: string}|null} action
 * @property {string|null} bodyId
 * @property {boolean} duplicates
 * @property {boolean} converts
 * @property {boolean} extendsLine
 */

/**
 * ドラッグ中の控え。
 * @typedef {Object} CursorDrag
 * @property {string|null} handle 拡大縮小で引いているハンドル名
 * @property {string|null} corner 回転で押した角の名前
 * @property {number} angle 回転で今当てている角度（ラジアン）
 * @property {{kind: string, handle?: string}|null} underlayTarget 下絵のドラッグで押した所
 * @property {boolean} duplicates 複製のドラッグか
 * @property {boolean} converts 点の切り替えのドラッグか
 * @property {boolean} joins 引いている端点がつながる状態か
 */

/**
 * resolveCursorSceneへ渡す入力。
 * `isPickingShape`は値ではなく関数で受ける。呼ぶのは選択のモードの待機中だけ（ドラッグ中・ほかのモードでは呼ばない。副作用のない照会）。
 * @typedef {Object} CursorSceneInput
 * @property {boolean} isPanning パンのドラッグ中か
 * @property {boolean} isSpacePressed スペース押下中か
 * @property {boolean} isLeftDragState 左ドラッグ状態か（`Space`でパンにならない状態）
 * @property {string} mode 操作モード（OperationMode）
 * @property {string} state 入力状態（InputState）
 * @property {string|null} tool 作るツールの図形種別（解釈せずそのまま場面へ入れる）
 * @property {() => boolean} isPickingShape クリックした図形を外へ渡す待ち受け中かを返す関数
 * @property {CursorPress|null} press カーソル位置で押したら始まること。不明なら`null`
 * @property {{kind: string, handle?: string}|null} underlayTarget カーソル位置の下絵の当たり（`hitTestUnderlay`の結果）か`null`
 * @property {{type: string}|null} fillAction 塗りつぶしツールのクリックの動作（`resolveFillClickAction`の結果）
 * @property {'close'|'join'|'finish'|'addPoint'|null} lineClick 線を引いている間にクリックしたら起きること（`DRAWN_LINE_PRESS_ACTION`の値と同じ文字列。`core/`は`shapes/`の値をimportできないので文字列で受ける。一致は`test/`で確かめる）
 * @property {boolean} hasLeftLastPoint 最後に点を打った後、クリックすると終える所から一度外れたか（`resolveHasLeftLastPoint`で入力側が更新した控え）。`lineClick`が`'finish'`のときだけ読む
 * @property {CursorDrag|null} drag ドラッグ中の控え
 * @property {CursorScene|null} heldScene ペンの押したまま引く操作の、押した時点の場面（その間だけ。ほかは`null`）
 * @property {{kind: 'mark'|'arrow'|'link', dragging: boolean, angle: number}|null} [characterAnchorTarget] キャラクターエディタの選択のツールで、カーソル位置（引いている間は押した所）のアンカーの当たり。`angle`は矢印の向き＝キャラ全体の角度（ラジアン）。省くか`null`ならアンカーの場面にならない（ベクターエディタは渡さない）
 */

/**
 * 場面を作る。該当しない項目は`null`。
 * @param {string} name 場面の名前
 * @param {Object} [fields] `tool`・`handle`・`corner`・`angle`のうち持つもの
 * @returns {CursorScene} 新しい場面
 */
function makeScene(name, fields = {}) {
    return {
        name,
        tool: fields.tool ?? null,
        handle: fields.handle ?? null,
        corner: fields.corner ?? null,
        angle: fields.angle ?? null,
    };
}

/**
 * 線を引いている間の「最後に点を打った後、クリックすると終える所から一度外れたか」の控えを、今の`lineClick`で更新した値を返す。
 * `lineClick`が`null`（線を引いていない・不明）なら前の値のまま、`'finish'`以外（閉じる・つながる・点を打つ）なら`true`、`'finish'`なら前の値のまま。
 * 入力側が、線を引いている途中に場面を決めるたびに呼んで控えへ入れ、`CursorSceneInput.hasLeftLastPoint`として渡す。控えを`false`に戻す出来事は入力側が持つ。
 * @param {boolean} hasLeftLastPoint 前の値
 * @param {'close'|'join'|'finish'|'addPoint'|null} lineClick 線を引いている間にクリックしたら起きること
 * @returns {boolean} 新しい値
 */
export function resolveHasLeftLastPoint(hasLeftLastPoint, lineClick) {
    if (lineClick === null) {
        return hasLeftLastPoint;
    }
    if (lineClick !== 'finish') {
        return true;
    }
    return hasLeftLastPoint;
}

/**
 * 作るツールのモードの場面を決める。
 * 「場面は、そこで押したら起きることと一致させる」決まりのただ1つの例外：`lineClick`が`'finish'`でも、最後に点を打った後に一度も外れていない間
 * （`hasLeftLastPoint`が偽）は`drawFinish`でなく`draw`にする。点を打った直後は、カーソルがまだその点の上にあるだけで、「終える」の絵を出すと打った直後に絵が切り替わって紛らわしいため。
 * クリックの処理（実際に起きること）は`hasLeftLastPoint`を見ず、打った直後のクリックは今のとおり終える。
 * @param {CursorSceneInput} input 入力
 * @returns {CursorScene} 場面
 */
function resolveCreateScene(input) {
    const { state, tool, press, lineClick, hasLeftLastPoint } = input;
    const named = (name) => makeScene(name, { tool });

    if (state === InputState.PULLING_ANCHOR_HANDLES) {
        return named(CURSOR_SCENE.DRAW_CONVERT);
    }

    if (state === InputState.DRAWING || state === InputState.DRAWING_FREEHAND) {
        if (lineClick === 'close') {
            return named(CURSOR_SCENE.DRAW_CLOSE);
        }
        if (lineClick === 'join') {
            return named(CURSOR_SCENE.DRAW_JOIN);
        }
        if (lineClick === 'finish' && hasLeftLastPoint) {
            return named(CURSOR_SCENE.DRAW_FINISH);
        }
        return named(CURSOR_SCENE.DRAW);
    }

    if (state === InputState.IDLE && press) {
        if (press.action && press.action.type === 'convertAnchor') {
            return named(CURSOR_SCENE.DRAW_CONVERT);
        }
        if (press.extendsLine) {
            return named(CURSOR_SCENE.DRAW_EXTEND);
        }
    }

    return named(CURSOR_SCENE.DRAW);
}

/**
 * 塗りつぶしツールのモードの場面を決める。
 * @param {CursorSceneInput} input 入力
 * @returns {CursorScene} 場面
 */
function resolveFillScene(input) {
    const type = input.fillAction ? input.fillAction.type : null;
    if (type === 'pickFill') {
        return makeScene(CURSOR_SCENE.FILL_PICK_FILL);
    }
    if (type === 'pickStroke') {
        return makeScene(CURSOR_SCENE.FILL_PICK_STROKE);
    }
    if (type === 'paintStroke') {
        return makeScene(CURSOR_SCENE.FILL_PAINT_STROKE);
    }
    return makeScene(CURSOR_SCENE.FILL_PAINT);
}

/**
 * グラデーションのモードの場面を決める。
 * @param {CursorSceneInput} input 入力
 * @returns {CursorScene} 場面
 */
function resolveGradientScene(input) {
    const { state, press } = input;
    if (state === InputState.DRAGGING_GRADIENT_HANDLE) {
        return makeScene(CURSOR_SCENE.GRADIENT_HANDLE);
    }
    if (state === InputState.IDLE && press && press.action && press.action.type === 'dragGradientHandle') {
        return makeScene(CURSOR_SCENE.GRADIENT_HANDLE);
    }
    return makeScene(CURSOR_SCENE.GRADIENT_PLACE);
}

/**
 * 下絵のモードの場面を決める。下絵の当たり（ドラッグ中は押した所）が角なら拡大縮小、本体なら移動、なければ空。
 * @param {CursorSceneInput} input 入力
 * @returns {CursorScene} 場面
 */
function resolveUnderlayScene(input) {
    const { state, drag, underlayTarget } = input;
    let target = null;
    if (state === InputState.DRAGGING_UNDERLAY) {
        target = drag ? drag.underlayTarget : null;
    } else if (state === InputState.IDLE) {
        target = underlayTarget;
    }

    if (target && target.kind === 'corner') {
        return makeScene(CURSOR_SCENE.UNDERLAY_SCALE, { handle: target.handle });
    }
    if (target && target.kind === 'body') {
        return makeScene(CURSOR_SCENE.UNDERLAY_MOVE);
    }
    return makeScene(CURSOR_SCENE.UNDERLAY_EMPTY);
}

/**
 * 頂点の選択のモードの場面を決める。
 * 待機中（と、一覧に無い状態）は`press.action`から決める。`action`が`null`になるのは`Shift`＋選んでいない点だけで、点の上なので`vertexPoint`。
 * @param {CursorSceneInput} input 入力
 * @returns {CursorScene} 場面
 */
function resolveVertexScene(input) {
    const { state, press, drag } = input;
    const dragInfo = drag || {};

    if (state === InputState.DRAGGING_BEZIER_HANDLE) {
        return makeScene(CURSOR_SCENE.VERTEX_BEZIER_TIP);
    }
    if (state === InputState.PULLING_ANCHOR_HANDLES) {
        return makeScene(dragInfo.converts ? CURSOR_SCENE.VERTEX_CONVERT : CURSOR_SCENE.VERTEX_POINT);
    }
    if (state === InputState.DRAGGING_HANDLE) {
        return makeScene(dragInfo.joins ? CURSOR_SCENE.VERTEX_JOIN : CURSOR_SCENE.VERTEX_POINT);
    }
    if (state === InputState.MARQUEE_SELECTING) {
        return makeScene(CURSOR_SCENE.VERTEX_EMPTY);
    }

    if (!press) {
        return makeScene(CURSOR_SCENE.VERTEX_EMPTY);
    }

    const action = press.action;
    if (!action) {
        return makeScene(CURSOR_SCENE.VERTEX_POINT);
    }
    switch (action.type) {
        case 'dragBezierHandle':
            return makeScene(CURSOR_SCENE.VERTEX_BEZIER_TIP);
        case 'convertAnchor':
            return makeScene(press.converts ? CURSOR_SCENE.VERTEX_CONVERT : CURSOR_SCENE.VERTEX_POINT);
        case 'dragSelectedVertices':
        case 'selectVertexAndDrag':
            return makeScene(CURSOR_SCENE.VERTEX_POINT);
        case 'insertVertex':
            return makeScene(CURSOR_SCENE.VERTEX_INSERT);
        case 'marquee':
            return makeScene(press.bodyId ? CURSOR_SCENE.VERTEX_BODY : CURSOR_SCENE.VERTEX_EMPTY);
        default:
            return makeScene(CURSOR_SCENE.VERTEX_EMPTY);
    }
}

/**
 * キャラクターエディタの選択のツールの、アンカーの当たりの場面を決める。印は`characterAnchorMove`、矢印の先は`characterAnchorRotate`（`angle`は矢印の向き）、
 * 親のリンクの端は引いていれば`characterAnchorLinking`、そうでなければ`characterAnchorLink`。知らない種類は`null`（今までの判定へ進む）。
 * @param {{kind: string, dragging: boolean, angle: number}} target アンカーの当たり
 * @returns {CursorScene|null} 場面。当てはまらなければ`null`
 */
function resolveCharacterAnchorScene(target) {
    switch (target.kind) {
        case 'mark':
            return makeScene(CURSOR_SCENE.CHARACTER_ANCHOR_MOVE);
        case 'arrow':
            return makeScene(CURSOR_SCENE.CHARACTER_ANCHOR_ROTATE, { angle: target.angle });
        case 'link':
            return makeScene(target.dragging ? CURSOR_SCENE.CHARACTER_ANCHOR_LINKING : CURSOR_SCENE.CHARACTER_ANCHOR_LINK);
        default:
            return null;
    }
}

/**
 * 選択のモードの場面を決める。ドラッグの種類が分かる状態はそれを先に見る（待ち受け中でもドラッグの種類の場面）。
 * 待機中（と、一覧に無い状態）は、待ち受け中を当たりより先に見て、続けて`press.action`から決める。
 * @param {CursorSceneInput} input 入力
 * @returns {CursorScene} 場面
 */
function resolveSelectScene(input) {
    const { state, press, drag, isPickingShape } = input;
    const dragInfo = drag || {};

    if (state === InputState.SCALING_SELECTION) {
        return makeScene(CURSOR_SCENE.SELECT_SCALE, { handle: dragInfo.handle });
    }
    if (state === InputState.ROTATING_SELECTION) {
        return makeScene(CURSOR_SCENE.SELECT_ROTATING, { corner: dragInfo.corner, angle: dragInfo.angle });
    }
    if (state === InputState.MOVING_SELECTION) {
        return makeScene(dragInfo.duplicates ? CURSOR_SCENE.SELECT_DUPLICATE : CURSOR_SCENE.SELECT_MOVE);
    }
    if (state === InputState.DRAGGING_HANDLE) {
        return makeScene(CURSOR_SCENE.SELECT_MOVE);
    }
    if (state === InputState.MARQUEE_SELECTING) {
        return makeScene(CURSOR_SCENE.SELECT_EMPTY);
    }

    if (isPickingShape()) {
        return makeScene(CURSOR_SCENE.SELECT_PICK);
    }

    if (!press) {
        return makeScene(CURSOR_SCENE.SELECT_EMPTY);
    }

    const action = press.action;
    if (action && action.type === 'scaleSelection') {
        return makeScene(CURSOR_SCENE.SELECT_SCALE, { handle: action.handle });
    }
    if (action && action.type === 'rotateSelection') {
        return makeScene(CURSOR_SCENE.SELECT_ROTATE, { corner: action.corner });
    }
    if (action && action.type === 'moveSelection') {
        return makeScene(press.duplicates ? CURSOR_SCENE.SELECT_DUPLICATE : CURSOR_SCENE.SELECT_MOVE);
    }
    if (!action && press.bodyId) {
        return makeScene(CURSOR_SCENE.SELECT_SELECTABLE);
    }
    return makeScene(CURSOR_SCENE.SELECT_EMPTY);
}

/**
 * 照会の結果から、カーソルの場面を1つ決める。呼び出し側は結果を渡すだけで、場面を決めない。判定の順（上ほど優先）：
 * 1. パンのドラッグ中 → `panning`。
 * 2. `Space`押下中で左ドラッグ状態でない → `pannable`。キャンバス移動のモード → `pannable`（`Space`の優先順位は今のまま）。
 * 3. `heldScene`があればそれ（ペンの押したまま引く操作は、押した時点の場面を保つ）。
 * 4. 選択のモードで`characterAnchorTarget`があれば、アンカーの場面（`resolveCharacterAnchorScene`。印→`characterAnchorMove`、矢印の先→`characterAnchorRotate`、親のリンクの端→`characterAnchorLink`（引いている間は`characterAnchorLinking`））。
 * 5. モードごと：作る（`resolveCreateScene`）・塗りつぶし・グラデーション・下絵・頂点の選択・選択・アンカー（キャラクターエディタだけの`CharacterOperationMode`。`characterAnchor`）。
 *    ドラッグ中の形はドラッグの種類で決まるので、選択のモードでは、ドラッグ中は待ち受け中より先に見る。
 * 一覧に無い操作モードは`unknown`。一覧に無いモードと状態の組は、待機中と同じ判定へ落とす。
 * 押下の表の戻り値は`type`を読むだけで、表・当たりを写さない。
 * 場面は押したら起きることと一致させるが、ただ1つの例外がある：作るツールで線を引いている間の`drawFinish`は、最後に点を打った後に一度外れて戻ったときだけ
 * （`hasLeftLastPoint`が真のときだけ）出す（理由は`resolveCreateScene`）。
 * @param {CursorSceneInput} input 判定に必要な値（引数は書き換えない）
 * @returns {CursorScene} 場面（新しいオブジェクト。`heldScene`があるときはそれ）
 */
export function resolveCursorScene(input) {
    const { isPanning, isSpacePressed, isLeftDragState, mode, heldScene } = input;

    if (isPanning) {
        return makeScene(CURSOR_SCENE.PANNING);
    }

    if (isSpacePressed && !isLeftDragState) {
        return makeScene(CURSOR_SCENE.PANNABLE);
    }

    if (mode === OperationMode.PAN) {
        return makeScene(CURSOR_SCENE.PANNABLE);
    }

    if (heldScene) {
        return heldScene;
    }

    if (mode === OperationMode.SELECT && input.characterAnchorTarget) {
        const characterAnchorScene = resolveCharacterAnchorScene(input.characterAnchorTarget);
        if (characterAnchorScene) {
            return characterAnchorScene;
        }
    }

    switch (mode) {
        case OperationMode.CREATE:
            return resolveCreateScene(input);
        case OperationMode.FILL:
            return resolveFillScene(input);
        case OperationMode.GRADIENT:
            return resolveGradientScene(input);
        case OperationMode.UNDERLAY:
            return resolveUnderlayScene(input);
        case OperationMode.VERTEX:
            return resolveVertexScene(input);
        case OperationMode.SELECT:
            return resolveSelectScene(input);
        case CharacterOperationMode.CHARACTER_ANCHOR:
            return makeScene(CURSOR_SCENE.CHARACTER_ANCHOR);
        default:
            return makeScene(CURSOR_SCENE.UNKNOWN);
    }
}
