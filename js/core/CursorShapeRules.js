/**
 * 責務: 場面（CursorSceneRules.resolveCursorSceneの結果）からキャンバスに適用すべきCSS cursor値への表を、状態を持たない関数として提供する。
 * 場面の条件は持たない（場面の判定は`CursorSceneRules`）。引数を書き換えない。DOMなし。
 * importはCursorSceneRules.js（場面の名前）・ScaleHandleRules.js（外枠のハンドルのカーソルの向きの表）・RotationRules.js（回転のカーソルの表）のみ。
 */

import { CURSOR_SCENE } from './CursorSceneRules.js';
import { SCALE_HANDLE_NAMES, resolveScaleHandleCursor } from './ScaleHandleRules.js';
import { resolveRotationCursor } from './RotationRules.js';

/**
 * 場面の名前から`cursor`の値への表（`CURSOR_SCENE`の全部の値を持つ。抜けはテストで確かめる）。
 * 値が関数のものは、場面の`handle`・`corner`・`angle`から値を作る（知らない名前は`default`）。回転の場面（`selectRotate`・`selectRotating`）は`angle`（`null`なら0）だけ絵の向きを回す（`selectRotate`の`angle`は外枠の向きが傾いているときだけ入る）。
 * `characterAnchorRotate`（アンカーの矢印の先）は、回転の絵の基準が右上の角（向き−45°）なので、矢印の向き`angle`に+45°（`Math.PI / 4`）足して回す（矢印の向きに絵を合わせる）。
 * 値は絵（スプライト）が無いときの形で、絵があるときは絵の値の後ろに付く予備の形にもなる。
 * 場面を足すときに直す所の全部は`CursorSceneRules`の`CURSOR_SCENE`のJSDocを見る（本表と`CURSOR_SCENE`の両方へ1エントリずつ足すほか、`CursorSpriteRules`の表・`CURSORS.md`）。
 * @type {Readonly<Record<string, string | ((scene: import('./CursorSceneRules.js').CursorScene) => string)>>}
 */
const SCENE_CURSORS = Object.freeze({
    [CURSOR_SCENE.PANNING]: 'grabbing',
    [CURSOR_SCENE.PANNABLE]: 'grab',
    [CURSOR_SCENE.SELECT_PICK]: 'cell',
    [CURSOR_SCENE.SELECT_SCALE]: (scene) => resolveScaleHandleCursor(scene.handle) ?? 'default',
    [CURSOR_SCENE.SELECT_ROTATE]: (scene) => resolveRotationCursor(scene.corner, scene.angle ?? 0) ?? 'default',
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
    [CURSOR_SCENE.CHARACTER_ANCHOR]: 'crosshair',
    [CURSOR_SCENE.CHARACTER_ANCHOR_MOVE]: 'move',
    [CURSOR_SCENE.CHARACTER_ANCHOR_ROTATE]: (scene) => resolveRotationCursor(SCALE_HANDLE_NAMES.NE, (scene.angle ?? 0) + Math.PI / 4) ?? 'default',
    [CURSOR_SCENE.CHARACTER_ANCHOR_LINK]: 'grab',
    [CURSOR_SCENE.CHARACTER_ANCHOR_LINKING]: 'grabbing',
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
