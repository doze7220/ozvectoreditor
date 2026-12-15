/**
 * 責務: 操作モード・入力状態・当たり分類から、キャンバスに適用すべきCSS cursor値を決める規則を、状態を持たない関数として提供する。
 * 引数を書き換えない。DOMなし。importはInputModes.js・CursorSceneRules.js（場面の名前）・ScaleHandleRules.js（外枠のハンドルのカーソルの向きの表）・RotationRules.js（回転のカーソルの表）のみ。
 * 場面からcursor値への表`resolveSceneCursor`も持つ（場面の条件は持たない。場面の判定は`CursorSceneRules`）。
 */

import { InputState, OperationMode } from './InputModes.js';
import { CURSOR_SCENE } from './CursorSceneRules.js';
import { resolveScaleHandleCursor } from './ScaleHandleRules.js';
import { resolveRotationCursor } from './RotationRules.js';

/**
 * 場面の名前から`cursor`の値への表（`CURSOR_SCENE`の全部の値を持つ。抜けはテストで確かめる）。
 * 値が関数のものは、場面の`handle`・`corner`・`angle`から値を作る（知らない名前は`default`）。
 * 場面を足すときは、`CURSOR_SCENE`と本表の両方へ1エントリずつ足す。
 * @type {Readonly<Record<string, string | ((scene: import('./CursorSceneRules.js').CursorScene) => string)>>}
 */
const SCENE_CURSORS = Object.freeze({
    [CURSOR_SCENE.PANNING]: 'grabbing',
    [CURSOR_SCENE.PANNABLE]: 'grab',
    [CURSOR_SCENE.SELECT_PICK]: 'cell',
    [CURSOR_SCENE.SELECT_SCALE]: (scene) => resolveScaleHandleCursor(scene.handle) ?? 'default',
    [CURSOR_SCENE.SELECT_ROTATE]: (scene) => resolveRotationCursor(scene.corner) ?? 'default',
    [CURSOR_SCENE.SELECT_ROTATING]: (scene) => resolveRotationCursor(scene.corner, scene.angle ?? 0) ?? 'default',
    [CURSOR_SCENE.SELECT_DUPLICATE]: 'copy',
    [CURSOR_SCENE.SELECT_MOVE]: 'move',
    [CURSOR_SCENE.SELECT_SELECTABLE]: 'pointer',
    [CURSOR_SCENE.SELECT_EMPTY]: 'default',
    [CURSOR_SCENE.VERTEX_BEZIER_TIP]: 'move',
    [CURSOR_SCENE.VERTEX_CONVERT]: 'move',
    [CURSOR_SCENE.VERTEX_JOIN]: 'move',
    [CURSOR_SCENE.VERTEX_POINT]: 'move',
    [CURSOR_SCENE.VERTEX_INSERT]: 'pointer',
    [CURSOR_SCENE.VERTEX_BODY]: 'pointer',
    [CURSOR_SCENE.VERTEX_EMPTY]: 'default',
    [CURSOR_SCENE.DRAW_CONVERT]: 'crosshair',
    [CURSOR_SCENE.DRAW_EXTEND]: 'crosshair',
    [CURSOR_SCENE.DRAW_CLOSE]: 'crosshair',
    [CURSOR_SCENE.DRAW_JOIN]: 'crosshair',
    [CURSOR_SCENE.DRAW_FINISH]: 'crosshair',
    [CURSOR_SCENE.DRAW]: 'crosshair',
    [CURSOR_SCENE.FILL_PICK_FILL]: 'cell',
    [CURSOR_SCENE.FILL_PICK_STROKE]: 'cell',
    [CURSOR_SCENE.FILL_PAINT_STROKE]: 'crosshair',
    [CURSOR_SCENE.FILL_PAINT]: 'crosshair',
    [CURSOR_SCENE.GRADIENT_HANDLE]: 'move',
    [CURSOR_SCENE.GRADIENT_PLACE]: 'crosshair',
    [CURSOR_SCENE.UNDERLAY_SCALE]: (scene) => resolveScaleHandleCursor(scene.handle) ?? 'default',
    [CURSOR_SCENE.UNDERLAY_MOVE]: 'move',
    [CURSOR_SCENE.UNDERLAY_EMPTY]: 'default',
    [CURSOR_SCENE.UNKNOWN]: 'default',
});

/**
 * 場面から、キャンバスに適用すべきCSS cursor値を返す（場面から形への表の唯一の箇所。ハンドルの向きの矢印は`ScaleHandleRules`、回転の絵は`RotationRules`が作る）。
 * 場面の条件は持たない（場面の判定は`CursorSceneRules.resolveCursorScene`）。表に無い名前・`null`は`'default'`。引数を書き換えない。
 * @param {import('./CursorSceneRules.js').CursorScene|null} scene カーソルの場面
 * @returns {string} CSS cursor値（回転のカーソルは`url(…)`の文字列）
 */
export function resolveSceneCursor(scene) {
    if (!scene || !Object.prototype.hasOwnProperty.call(SCENE_CURSORS, scene.name)) {
        return 'default';
    }

    const entry = SCENE_CURSORS[scene.name];
    return typeof entry === 'function' ? entry(scene) : entry;
}

/**
 * 当たり分類の結果。型の正本はPointHitRules.jsのPointHit（JSDocの型参照のみで、import文は書かない）。
 * @typedef {import('./PointHitRules.js').PointHit} PointHit
 */

/**
 * resolveCursorShapeへ渡す入力。
 * isPickingShape・isSelectedは値ではなく関数で受ける。呼び出し元の短絡評価
 * （isPickingShape()は選択モードのときだけ、isSelected()は本体に当たったときだけ呼ぶ）を保ち、呼び出しの回数を増やさないため。
 * 値で受けると、呼ばれない場面でもisPickingShape()・isSelected()の評価が起きる（どちらも副作用のない照会）。
 * @typedef {Object} CursorShapeInput
 * @property {boolean} isPanning パンのドラッグ中か
 * @property {boolean} isSpacePressed スペース押下中か
 * @property {boolean} isLeftDragState 左ドラッグ状態（DRAGGING_HANDLE/MOVING_SELECTION/MARQUEE_SELECTING/SCALING_SELECTION/ROTATING_SELECTION/DRAGGING_GRADIENT_HANDLE/REDRAWING_GRADIENT/DRAGGING_UNDERLAY/DRAGGING_BEZIER_HANDLE）か
 * @property {string} mode 現在の操作モード（OperationMode）
 * @property {string} state 現在の入力状態（InputState）
 * @property {() => boolean} isPickingShape クリックした図形を外へ渡す待ち受け中かを返す関数
 * @property {PointHit | null} hit カーソル位置の当たり分類。座標が不明なときはnull
 * @property {(id: string) => boolean} isSelected 図形IDが選択集合内かを返す関数
 * @property {string|null} [scaleHandle] カーソル位置（拡大縮小のドラッグ中はドラッグしているハンドル）の外枠のハンドル名。省略・undefined・nullは外枠のハンドルなし（(3b)の分岐に入らない）
 * @property {string|null} [gradientHandle] カーソル位置のグラデーションのハンドル名（'start'・'end'）。省略・undefined・nullはハンドルなし。グラデーションのモードの(2b)だけが読む
 * @property {string|null} [rotationCorner] カーソル位置（回転のドラッグ中は押した角）の回転の範囲の角の名前。省略・undefined・nullは回転の範囲なし（(3c)の分岐に入らない）
 * @property {import('./UnderlayDragRules.js').UnderlayDragTarget|null} [underlayTarget] カーソル位置（下絵のドラッグ中は押した所）の下絵の当たり。省略・undefined・nullは当たりなし。下絵のモードの(2c)だけが読む
 * @property {boolean} [bezierHandle] カーソルの下にヒゲの先があるか。省略・falseはなし。頂点の選択モードの(2a)だけが読む
 */

/**
 * 現在の操作モード・入力状態・カーソル位置の当たり分類から、キャンバスに適用すべきCSS cursor値を判定する。
 * DOMには触れない純粋な判定関数。判定表を`node --test`で確かめるため、`InputTracker`だけが使う状態のない規則として`core/`に置く（`PointHitRules`と同じ形）。判定順序：
 * (0a)パンのドラッグ中 → 'grabbing'、
 * (0b)スペース押下中かつ左ドラッグ状態（DRAGGING_HANDLE/MOVING_SELECTION/MARQUEE_SELECTING/SCALING_SELECTION/ROTATING_SELECTION/DRAGGING_GRADIENT_HANDLE/REDRAWING_GRADIENT/DRAGGING_UNDERLAY/DRAGGING_BEZIER_HANDLE）でない → 'grab'
 * （左ドラッグ中はパンを開始しないため除外し、ドラッグ中のカーソルを維持）、
 * (1)図形作成モード・塗りつぶしツールのモード → 'crosshair'（作成途中を含む。塗りつぶしツールはどの状態・当たりでも同じ。(0a)(0b)が先）、
 * (2)キャンバス移動モード → 'grab'、
 * (2b)グラデーションのモード → DRAGGING_GRADIENT_HANDLE状態なら'move'、REDRAWING_GRADIENT状態なら'crosshair'、
 * gradientHandle（カーソルの下のグラデーションのハンドル名）が文字列なら'move'、それ以外は'crosshair'（isPickingShape・isSelected・hitは見ない）、
 * (2c)下絵のモード → stateがIDLEかDRAGGING_UNDERLAYでなければ'default'。underlayTarget（カーソル位置、下絵のドラッグ中は押した所の下絵の当たり）が
 * 角（kind === 'corner'）ならresolveScaleHandleCursor(handle)（外枠のハンドルと同じ向きの表。nullなら'default'）、本体（kind === 'body'）なら'move'、それ以外は'default'
 * （isPickingShape・isSelected・hitは見ない）、
 * (2a)頂点の選択モード（点のツールの間も同じ。ツールごとに形を変えない） → DRAGGING_HANDLE・DRAGGING_BEZIER_HANDLE・PULLING_ANCHOR_HANDLES状態なら'move'、bezierHandle（カーソルの下のヒゲの先）が真なら'move'（hitより先）、hit === nullなら'default'、hit.handle（頂点のハンドル上）なら'move'、
 * hit.bodyId（図形の本体上。選択中かは見ない）なら'pointer'、それ以外は'default'（isPickingShape・isSelectedは呼ばない）、
 * (3)選択モード・頂点の選択モード・グラデーションのモード以外のモード → 'default'（図形作成・塗りつぶしツール・キャンバス移動・グラデーション・下絵のモードは(1)(2)(2b)(2c)で返り、ここへ来るのは上の分岐に無いモードの値）、
 * (3a)クリックした図形を外へ渡す待ち受け中（isPickingShape()が真） → 'cell'（パン中・スペース押下中の
 * 'grabbing'・'grab'が先に判定される）、
 * (3b)stateがIDLEかSCALING_SELECTIONで、scaleHandle（外枠のハンドル名）があり、resolveScaleHandleCursor(scaleHandle)がnullでない
 * → その値（'nwse-resize'・'nesw-resize'・'ew-resize'・'ns-resize'。パン中・スペース押下中・待ち受け中が優先されるのは(0a)(0b)(3a)の順のとおり。
 * 頂点の選択モードでは使わない＝(2a)が先に返る。(3b)でもツールごとにカーソルを変えない）、
 * (3c)stateがIDLEかROTATING_SELECTIONで、rotationCorner（回転の範囲の角の名前）があり、resolveRotationCursor(rotationCorner)がnullでない
 * → その値（回転のカーソルの`url(…)`の文字列。(3b)の外枠のハンドルが優先。パン中・スペース押下中・待ち受け中が優先されるのは(0a)(0b)(3a)の順のとおり）、
 * (4)DRAGGING_HANDLE・MOVING_SELECTION状態 → 'move'（DRAGGING_HANDLEは選択モードでは状態に入る経路が無く、頂点の選択モードは(2a)で先に返る）、
 * (5)MARQUEE_SELECTING状態 → 'default'、
 * (6)当たり分類なし（hit === null。座標不明） → 'default'、
 * (7)選択集合内の図形の本体上（hit.bodyIdが選択集合内） → 'move'、
 * (8)それ以外の図形の本体上（hit.bodyId） → 'pointer'、
 * (9)それ以外 → 'default'。
 * ツールごとにカーソルの形を変えない（例外：(2b)のグラデーションのモードは、ハンドルの上で'move'・それ以外で'crosshair'。(2c)の下絵のモードは、角で拡大縮小の向き・本体で'move'。(1)の塗りつぶしツールのモードは常に'crosshair'）。ホバー・カーソルの形は修飾キー（Ctrl）で変えない（入力にも修飾キーを含まない）。
 * @param {CursorShapeInput} input 判定に必要な値（引数は書き換えない）
 * @returns {'grabbing'|'grab'|'crosshair'|'cell'|'move'|'pointer'|'default'|'nwse-resize'|'nesw-resize'|'ew-resize'|'ns-resize'|string} 適用すべきCSS cursor値（回転のカーソルは`url(…)`の文字列）
 */
export function resolveCursorShape(input) {
    const { isPanning, isSpacePressed, isLeftDragState, mode, state, isPickingShape, hit, isSelected, scaleHandle, rotationCorner, gradientHandle, underlayTarget, bezierHandle } = input;

    if (isPanning) {
        return 'grabbing';
    }

    if (isSpacePressed && !isLeftDragState) {
        return 'grab';
    }

    if (mode === OperationMode.CREATE || mode === OperationMode.FILL) {
        return 'crosshair';
    }

    if (mode === OperationMode.PAN) {
        return 'grab';
    }

    if (mode === OperationMode.GRADIENT) {
        if (state === InputState.DRAGGING_GRADIENT_HANDLE) {
            return 'move';
        }

        if (state === InputState.REDRAWING_GRADIENT) {
            return 'crosshair';
        }

        return typeof gradientHandle === 'string' ? 'move' : 'crosshair';
    }

    if (mode === OperationMode.UNDERLAY) {
        if (state !== InputState.IDLE && state !== InputState.DRAGGING_UNDERLAY) {
            return 'default';
        }

        if (typeof underlayTarget === 'object' && underlayTarget !== null) {
            if (underlayTarget.kind === 'corner') {
                const cornerCursor = resolveScaleHandleCursor(underlayTarget.handle);
                return cornerCursor !== null ? cornerCursor : 'default';
            }

            if (underlayTarget.kind === 'body') {
                return 'move';
            }
        }

        return 'default';
    }

    if (mode === OperationMode.VERTEX) {
        if (state === InputState.DRAGGING_HANDLE || state === InputState.DRAGGING_BEZIER_HANDLE || state === InputState.PULLING_ANCHOR_HANDLES) {
            return 'move';
        }

        if (bezierHandle === true) {
            return 'move';
        }

        if (hit === null) {
            return 'default';
        }

        if (hit.handle) {
            return 'move';
        }

        if (hit.bodyId) {
            return 'pointer';
        }

        return 'default';
    }

    if (mode !== OperationMode.SELECT) {
        return 'default';
    }

    if (isPickingShape()) {
        return 'cell';
    }

    if ((state === InputState.IDLE || state === InputState.SCALING_SELECTION) && typeof scaleHandle === 'string') {
        const scaleCursor = resolveScaleHandleCursor(scaleHandle);
        if (scaleCursor !== null) {
            return scaleCursor;
        }
    }

    if ((state === InputState.IDLE || state === InputState.ROTATING_SELECTION) && typeof rotationCorner === 'string') {
        const rotationCursor = resolveRotationCursor(rotationCorner);
        if (rotationCursor !== null) {
            return rotationCursor;
        }
    }

    if (state === InputState.DRAGGING_HANDLE || state === InputState.MOVING_SELECTION) {
        return 'move';
    }

    if (state === InputState.MARQUEE_SELECTING) {
        return 'default';
    }

    if (hit === null) {
        return 'default';
    }

    if (hit.bodyId && isSelected(hit.bodyId)) {
        return 'move';
    }

    if (hit.bodyId) {
        return 'pointer';
    }

    return 'default';
}
