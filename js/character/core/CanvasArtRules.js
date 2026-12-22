/**
 * 責務: キャラクターエディタがパーツとして描くキャンバスの絵の控え（状態の値・描く単位・不透明度・外枠）の形と、
 * 見えている図形から控えを組み立てる規則を、状態を持たない関数と定数として提供する（読み込みの状態は持たない）。
 */

import { listVisibleShapes } from '../../common/core/ItemStateRules.js';
import { listCompoundPaths, buildDrawUnits } from '../../common/core/CompoundPathRules.js';
import { collectShapeOpacities, listGroupOpacityLayers } from '../../common/core/ShapeOpacityRules.js';
import { listClipLayers } from '../../common/core/ClipGroupRules.js';

/**
 * 絵の控えの状態の値（凍結）。
 * loading＝読み込み中（印も出さない）、ready＝描ける、empty＝見えている図形が無い、missing＝元のキャンバスが無い・読めない。
 * @readonly
 * @enum {string}
 */
export const CANVAS_ART_STATUS = Object.freeze({
    LOADING: 'loading',
    READY: 'ready',
    EMPTY: 'empty',
    MISSING: 'missing',
});

/**
 * 外枠（線を含む。キャンバスの座標）。形は `SpriteSerializer` の `SpriteBounds` と同じ（`core/` は `io/` の型を型参照できないため写さずに書く）。
 * @typedef {{minX: number, minY: number, maxX: number, maxY: number}} CanvasArtBounds
 */

/**
 * キャンバス1つ分の絵の控え。パーツを描く・当てる・外枠を求めるために必要な値だけを持つ（保存・履歴に入れない）。
 * @typedef {Object} CanvasArt
 * @property {string} status `CANVAS_ART_STATUS` のどれか
 * @property {Array<Object>} shapes 見えている図形（描画順。当たりの判定に使う）
 * @property {Array<Object>} units 描く単位（`CompoundPathRules.buildDrawUnits` の結果）
 * @property {Map<Object, number>} shapeOpacities 図形ごとの効く不透明度（`ShapeOpacityRules.collectShapeOpacities` の結果）
 * @property {Array<Object>} compoundPaths 効いている複合パス（`CompoundPathRules.listCompoundPaths` の結果）
 * @property {Array<Object>} clipLayers 効いている切り抜きの層（`ClipGroupRules.listClipLayers` の結果）
 * @property {CanvasArtBounds|null} bounds 線を含む外枠（無ければ `null`）
 * @property {CanvasArtBounds|null} geometryBounds 線を含まない外枠（無ければ `null`）。選択の枠（`CharacterPartRules.computePartFrameCorners`）の元。線を含む `bounds` とは別
 */

/**
 * 図形・フォルダの並び（`VectorModel.getItems()` と同じ形）から、パーツとして描く絵の控え（`ready` か `empty`）を組み立てる。
 * 手本は `SpriteSerializer.serialize` の組み立ての順。描く単位の作り方は `CompoundPathRules.buildDrawUnits` に任せ、ここで数え直さない。
 * 見えている図形が0個なら `empty`（ほかは空）。外枠は注入された `measureShapesBounds` の結果（`core/` は `io/` を import できないため）。
 * @param {Array<Object>} items 図形・フォルダの並び（引数は書き換えない）
 * @param {function(Array<Object>): (CanvasArtBounds|null)} measureShapesBounds 線を含む外枠を求める関数（`ShapeExtentReader.getShapesBounds`）
 * @param {function(Array<Object>): (CanvasArtBounds|null)} measureShapesGeometryBounds 線を含まない外枠を求める関数（`ShapeExtentReader.getShapesGeometryBounds`）
 * @returns {CanvasArt} 新しい絵の控え
 */
export function buildCanvasArt(items, measureShapesBounds, measureShapesGeometryBounds) {
    const shapes = listVisibleShapes(items);
    if (shapes.length === 0) {
        return {
            status: CANVAS_ART_STATUS.EMPTY,
            shapes: [],
            units: [],
            shapeOpacities: new Map(),
            compoundPaths: [],
            clipLayers: [],
            bounds: null,
            geometryBounds: null,
        };
    }
    const compoundPaths = listCompoundPaths(items);
    const clipLayers = listClipLayers(items);
    const units = buildDrawUnits(shapes, compoundPaths, listGroupOpacityLayers(items), clipLayers);
    return {
        status: CANVAS_ART_STATUS.READY,
        shapes,
        units,
        shapeOpacities: collectShapeOpacities(items),
        compoundPaths,
        clipLayers,
        bounds: measureShapesBounds(shapes),
        geometryBounds: measureShapesGeometryBounds(shapes),
    };
}

/**
 * 読み込み中の絵の控え（凍結。配列・`Map` は空、`bounds`・`geometryBounds` は `null`）。
 * @type {CanvasArt}
 */
export const LOADING_ART = Object.freeze({
    status: CANVAS_ART_STATUS.LOADING,
    shapes: Object.freeze([]),
    units: Object.freeze([]),
    shapeOpacities: new Map(),
    compoundPaths: Object.freeze([]),
    clipLayers: Object.freeze([]),
    bounds: null,
    geometryBounds: null,
});

/**
 * 元のキャンバスが無い・読めないときの絵の控え（凍結。配列・`Map` は空、`bounds`・`geometryBounds` は `null`）。
 * @type {CanvasArt}
 */
export const MISSING_ART = Object.freeze({
    status: CANVAS_ART_STATUS.MISSING,
    shapes: Object.freeze([]),
    units: Object.freeze([]),
    shapeOpacities: new Map(),
    compoundPaths: Object.freeze([]),
    clipLayers: Object.freeze([]),
    bounds: null,
    geometryBounds: null,
});
