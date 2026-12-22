/**
 * 責務: カーソルの場面から、カーソルの絵のスプライトJSのファイル名・落ちる順・絵の向き（度）を求める規則を、状態を持たない関数として提供する。
 * 絵の読み込み・描画・`cursor`の値の組み立ては持たない（絵を引く関数は呼び出し側から渡される）。DOMなし。importは`CursorSceneRules`・`ScaleHandleRules`・`RotationRules`のみ。
 */

import { CURSOR_SCENE } from './CursorSceneRules.js';
import { SCALE_HANDLE_NAMES } from './ScaleHandleRules.js';
import { resolveRotationCursorDegrees } from './RotationRules.js';

/**
 * 向きに合わせて回して使う絵（拡大縮小の矢印）のファイル名。
 * @type {string}
 */
const SCALE_SPRITE = 'cursor-scale';

/**
 * 向きに合わせて回して使う絵（回転）のファイル名。
 * @type {string}
 */
const ROTATE_SPRITE = 'cursor-rotate';

/**
 * 拡大縮小のハンドル名から、`cursor-scale`（横向きの矢印。右の辺のハンドルの向き）を時計回りに回す度への表。
 * @type {Readonly<Record<string, number>>}
 */
const SCALE_HANDLE_DEGREES = Object.freeze({
    [SCALE_HANDLE_NAMES.E]: 0,
    [SCALE_HANDLE_NAMES.SE]: 45,
    [SCALE_HANDLE_NAMES.S]: 90,
    [SCALE_HANDLE_NAMES.SW]: 135,
    [SCALE_HANDLE_NAMES.W]: 180,
    [SCALE_HANDLE_NAMES.NW]: 225,
    [SCALE_HANDLE_NAMES.N]: 270,
    [SCALE_HANDLE_NAMES.NE]: 315,
});

/**
 * 場面から候補のファイル名の並び（前ほど優先。無ければ次、全部無ければ今の形）への表A（作る場面以外。場面→ファイル名・落ちる順の唯一の置き場の半分）。
 * 作るツールの場面（`draw*`）は表Bが持つ。`unknown`は持たない（今の形のまま）。
 * 複数のツールにまたがる・向きや別のツールの意味を持つ場面（拡大縮小・回転・パン・スポイトの待ち受け・塗りつぶしの`Alt`）は、ツールの絵へ落とさない。
 * 場面・ファイル名を足すときは、本表（または表B）と`asset/sprite/CURSORS.md`の表の両方へ足す（食い違いは`test/common/core/CursorSpriteRules.list.test.js`が見つける）。
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const NON_DRAW_SCENE_SPRITES = Object.freeze({
    [CURSOR_SCENE.PANNING]: Object.freeze(['cursor-panning', 'cursor-pan']),
    [CURSOR_SCENE.PANNABLE]: Object.freeze(['cursor-pan']),
    [CURSOR_SCENE.SELECT_PICK]: Object.freeze(['cursor-eyedropper']),
    [CURSOR_SCENE.SELECT_SCALE]: Object.freeze([SCALE_SPRITE]),
    [CURSOR_SCENE.SELECT_ROTATE]: Object.freeze([ROTATE_SPRITE]),
    [CURSOR_SCENE.SELECT_ROTATING]: Object.freeze([ROTATE_SPRITE]),
    [CURSOR_SCENE.SELECT_DUPLICATE]: Object.freeze(['cursor-select-duplicate', 'cursor-select']),
    [CURSOR_SCENE.SELECT_MOVE]: Object.freeze(['cursor-select-move', 'cursor-select']),
    [CURSOR_SCENE.SELECT_SELECTABLE]: Object.freeze(['cursor-select-selectable', 'cursor-select']),
    [CURSOR_SCENE.SELECT_EMPTY]: Object.freeze(['cursor-select']),
    [CURSOR_SCENE.VERTEX_BEZIER_TIP]: Object.freeze(['cursor-vertex-bezier', 'cursor-vertex']),
    [CURSOR_SCENE.VERTEX_CONVERT]: Object.freeze(['cursor-vertex-convert', 'cursor-vertex']),
    [CURSOR_SCENE.VERTEX_JOIN]: Object.freeze(['cursor-vertex-join', 'cursor-vertex']),
    [CURSOR_SCENE.VERTEX_POINT]: Object.freeze(['cursor-vertex-point', 'cursor-vertex']),
    [CURSOR_SCENE.VERTEX_INSERT]: Object.freeze(['cursor-vertex-insert', 'cursor-vertex']),
    [CURSOR_SCENE.VERTEX_BODY]: Object.freeze(['cursor-vertex-body', 'cursor-vertex']),
    [CURSOR_SCENE.VERTEX_EMPTY]: Object.freeze(['cursor-vertex']),
    [CURSOR_SCENE.FILL_PICK_FILL]: Object.freeze(['cursor-fill-pick-fill', 'cursor-eyedropper']),
    [CURSOR_SCENE.FILL_PICK_STROKE]: Object.freeze(['cursor-fill-pick-stroke', 'cursor-eyedropper']),
    [CURSOR_SCENE.FILL_PAINT_STROKE]: Object.freeze(['cursor-fill-stroke', 'cursor-fill']),
    [CURSOR_SCENE.FILL_PAINT]: Object.freeze(['cursor-fill']),
    [CURSOR_SCENE.GRADIENT_HANDLE]: Object.freeze(['cursor-gradient-handle', 'cursor-gradient']),
    [CURSOR_SCENE.GRADIENT_PLACE]: Object.freeze(['cursor-gradient']),
    [CURSOR_SCENE.UNDERLAY_SCALE]: Object.freeze([SCALE_SPRITE]),
    [CURSOR_SCENE.UNDERLAY_MOVE]: Object.freeze(['cursor-underlay-move', 'cursor-underlay']),
    [CURSOR_SCENE.UNDERLAY_EMPTY]: Object.freeze(['cursor-underlay']),
});

/**
 * 作るツールの識別子（`TOOL_IDS`の図形のツール。図形種別の意味は解釈せず、ファイル名の一部として書く）から、
 * 作る場面（`draw*`）→候補のファイル名の並びへの表B。`asset/sprite/CURSORS.md` の表にある組だけを持ち、無い組は今の形のまま。
 * 場面の絵が無ければそのツールの絵（`cursor-<識別子>`）へ落ちる。
 * @type {Readonly<Record<string, Readonly<Record<string, ReadonlyArray<string>>>>>}
 */
const DRAW_SCENE_SPRITES = Object.freeze({
    pen: Object.freeze({
        [CURSOR_SCENE.DRAW]: Object.freeze(['cursor-pen']),
        [CURSOR_SCENE.DRAW_CONVERT]: Object.freeze(['cursor-pen-convert', 'cursor-pen']),
        [CURSOR_SCENE.DRAW_EXTEND]: Object.freeze(['cursor-pen-extend', 'cursor-pen']),
        [CURSOR_SCENE.DRAW_CLOSE]: Object.freeze(['cursor-pen-close', 'cursor-pen']),
        [CURSOR_SCENE.DRAW_JOIN]: Object.freeze(['cursor-pen-join', 'cursor-pen']),
        [CURSOR_SCENE.DRAW_FINISH]: Object.freeze(['cursor-pen-finish', 'cursor-pen']),
    }),
    freehand: Object.freeze({
        [CURSOR_SCENE.DRAW]: Object.freeze(['cursor-freehand']),
        [CURSOR_SCENE.DRAW_EXTEND]: Object.freeze(['cursor-freehand-extend', 'cursor-freehand']),
        [CURSOR_SCENE.DRAW_CLOSE]: Object.freeze(['cursor-freehand-close', 'cursor-freehand']),
        [CURSOR_SCENE.DRAW_JOIN]: Object.freeze(['cursor-freehand-join', 'cursor-freehand']),
    }),
    curve: Object.freeze({
        [CURSOR_SCENE.DRAW]: Object.freeze(['cursor-curve']),
        [CURSOR_SCENE.DRAW_EXTEND]: Object.freeze(['cursor-curve-extend', 'cursor-curve']),
        [CURSOR_SCENE.DRAW_CLOSE]: Object.freeze(['cursor-curve-close', 'cursor-curve']),
        [CURSOR_SCENE.DRAW_JOIN]: Object.freeze(['cursor-curve-join', 'cursor-curve']),
        [CURSOR_SCENE.DRAW_FINISH]: Object.freeze(['cursor-curve-finish', 'cursor-curve']),
    }),
    arc: Object.freeze({
        [CURSOR_SCENE.DRAW]: Object.freeze(['cursor-arc']),
    }),
    rect: Object.freeze({
        [CURSOR_SCENE.DRAW]: Object.freeze(['cursor-rect']),
    }),
    circle: Object.freeze({
        [CURSOR_SCENE.DRAW]: Object.freeze(['cursor-circle']),
    }),
});

/** 空の候補の並び（一覧に無い組の戻り値。凍結済みで共有する）。 */
const NO_SPRITES = Object.freeze([]);

/**
 * 場面から、カーソルの絵の候補のファイル名の並び（前ほど優先）を返す。
 * 一覧に無い組（`unknown`・`null`・知らない名前・表Bに無い作るツールと場面の組）は空の配列。引数を書き換えない。
 * @param {import('./CursorSceneRules.js').CursorScene|null} scene カーソルの場面
 * @returns {ReadonlyArray<string>} 凍結した候補のファイル名の並び（`.js`は付けない）
 */
export function listSceneCursorSprites(scene) {
    if (!scene || typeof scene.name !== 'string') {
        return NO_SPRITES;
    }
    if (Object.hasOwn(NON_DRAW_SCENE_SPRITES, scene.name)) {
        return NON_DRAW_SCENE_SPRITES[scene.name];
    }
    if (typeof scene.tool === 'string' && Object.hasOwn(DRAW_SCENE_SPRITES, scene.tool)) {
        const byScene = DRAW_SCENE_SPRITES[scene.tool];
        if (Object.hasOwn(byScene, scene.name)) {
            return byScene[scene.name];
        }
    }
    return NO_SPRITES;
}

/**
 * 読みにいくカーソルの絵のファイル名の一覧（表Aと表Bに出てくる名前を重複なく、出てきた順に集めたもの）。
 * `asset/sprite/CURSORS.md`の表の写しと集まりが同じであることを、テストが確かめる。
 * @returns {Array<string>} ファイル名（`.js`は付けない）。呼ぶたびに新しい配列
 */
export function listCursorSpriteNames() {
    const names = new Set();
    for (const list of Object.values(NON_DRAW_SCENE_SPRITES)) {
        for (const name of list) {
            names.add(name);
        }
    }
    for (const byScene of Object.values(DRAW_SCENE_SPRITES)) {
        for (const list of Object.values(byScene)) {
            for (const name of list) {
                names.add(name);
            }
        }
    }
    return [...names];
}

/**
 * 向きに合わせて回して使う絵（`cursor-scale`・`cursor-rotate`）か判定する。
 * @param {*} name ファイル名
 * @returns {boolean} 回して使う絵なら true
 */
export function isTurnedCursorSprite(name) {
    return name === SCALE_SPRITE || name === ROTATE_SPRITE;
}

/**
 * 場面から、向きに合わせて回す絵を描くときの回転の度（時計回り）を返す。
 * 拡大縮小の場面（`selectScale`・`underlayScale`）はハンドル名ごとの度（`e` 0・`se` 45・`s` 90・`sw` 135・`w` 180・`nw` 225・`n` 270・`ne` 315）、
 * 回転の場面（`selectRotate`・`selectRotating`）は`RotationRules.resolveRotationCursorDegrees`（角ごとの向きと回した角度）、ほかの場面は0。
 * @param {import('./CursorSceneRules.js').CursorScene|null} scene カーソルの場面
 * @returns {number|null} 度。知らないハンドル名・角、場面が`null`のときは`null`
 */
export function resolveCursorSpriteDegrees(scene) {
    if (!scene) {
        return null;
    }
    if (scene.name === CURSOR_SCENE.SELECT_SCALE || scene.name === CURSOR_SCENE.UNDERLAY_SCALE) {
        if (typeof scene.handle !== 'string' || !Object.hasOwn(SCALE_HANDLE_DEGREES, scene.handle)) {
            return null;
        }
        return SCALE_HANDLE_DEGREES[scene.handle];
    }
    if (scene.name === CURSOR_SCENE.SELECT_ROTATE || scene.name === CURSOR_SCENE.SELECT_ROTATING) {
        return resolveRotationCursorDegrees(scene.corner, scene.angle ?? 0);
    }
    return 0;
}

/**
 * 場面のカーソルの絵を選ぶ。候補を前から`findImage(ファイル名, 度)`へ渡し、最初に`null`でなかった値を、後ろに予備の形をつないで返す。
 * 候補が無い・全部`null`・向きに合わせて回す絵なのに向きが決まらないときは`baseCursor`をそのまま返す（1つも絵が無いときは今の形と同じ文字列）。
 * 回さない絵には度0を渡す。
 * @param {import('./CursorSceneRules.js').CursorScene|null} scene カーソルの場面
 * @param {string} baseCursor 今の形（`resolveSceneCursor`の戻り値）。絵の値の後ろの予備にもなる
 * @param {(name: string, degrees: number) => (string|null)} findImage ファイル名と度から`cursor`の絵の値（`url(…) x y`など）を返す。使えなければ`null`
 * @returns {string} CSSの`cursor`の値
 */
export function resolveSceneSpriteCursor(scene, baseCursor, findImage) {
    const candidates = listSceneCursorSprites(scene);
    if (candidates.length === 0) {
        return baseCursor;
    }
    const sceneDegrees = resolveCursorSpriteDegrees(scene);
    for (const name of candidates) {
        let degrees = 0;
        if (isTurnedCursorSprite(name)) {
            if (sceneDegrees === null) {
                return baseCursor;
            }
            degrees = sceneDegrees;
        }
        const image = findImage(name, degrees);
        if (image !== null) {
            return `${image}, ${baseCursor}`;
        }
    }
    return baseCursor;
}
