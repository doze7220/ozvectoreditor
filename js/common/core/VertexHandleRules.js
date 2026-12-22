/**
 * 責務: 頂点の選択モードと作成モード（ペン・曲線ツール・フリーハンドで選んだパス）で描く頂点のハンドルの一覧、線を引いている途中に出す点の一覧、
 * ハンドル名が頂点のハンドルかの判定、範囲に入る頂点を集めること、選んでいる頂点の範囲を求めることを、図形の共通メソッドだけを使う状態を持たない関数として提供する。DOMに触れない。
 * `CanvasManager`は状態・図形を知らず、`main.js`は判定・計算を持たず、`InputTracker`は図形種別を知らないため、この3つを満たす置き場所として`core/`に置く（ハンドル名の一覧の読み取りもここ1か所）。
 */
import { OperationMode } from './InputModes.js';

/**
 * 図形の、指定したハンドル名の並びから、表示の1項目（`shapeId`と位置つきのハンドルの並び）を組み立てる非公開の補助。
 * 名前の順に`getHandlePosition(name)`で位置を求め（`null`は飛ばす）、`isSelected(name)`が真なら`selected: true`にする。
 * ハンドルが0個なら`null`を返す（呼び出し側は結果に含めない）。引数は書き換えない。
 * @param {Object} shape 図形
 * @param {string|null} shapeId 表示の項目に入れる図形id（作成途中の線は`null`）
 * @param {Array<string>} names ハンドル名の並び
 * @param {(name: string) => boolean} isSelected ハンドル名が選ばれているかの判定
 * @returns {{shapeId: (string|null), handles: Array<{x: number, y: number, selected: boolean}>}|null} 1項目。ハンドルが0個なら`null`
 */
function buildHandleEntry(shape, shapeId, names, isSelected) {
    const handles = [];
    for (const name of names) {
        const position = shape.getHandlePosition(name);
        if (!position) continue;
        handles.push({ x: position.x, y: position.y, selected: isSelected(name) });
    }
    return handles.length > 0 ? { shapeId, handles } : null;
}

/**
 * 頂点の選択モードと作成モードで描く頂点のハンドルを、図形ごとに集める。引数は書き換えず、例外も投げない前提で共通メソッドを呼ぶ。
 * `mode`が`OperationMode.VERTEX`でも`OperationMode.CREATE`でもなければ空配列。そうであれば`shapes`の並び（描画順）のうち`selectedIds`に含まれる図形について、
 * `getVertexHandleNames()`の順に`getHandlePosition(name)`で位置を求め（`null`は飛ばす）、`selectedVertices`に同じ組があれば`selected: true`にする。
 * ハンドルが0個の図形は結果に含めない。
 * 作成モードで選択集合が空でないのはペン・曲線ツール・フリーハンドの間だけ（`InputTracker`が持ち替えの規則`SelectionKeepRules`で保つ）で、作成モードを含めるのは、描き終えて選ばれたパスの点を出すため。
 * 作成モードでは頂点の選択は空なので、`selected`はすべて偽になる（外枠・ヒゲは別の規則が選択モード・頂点の選択のモードだけで出す）。
 * `shapes`を走査するだけで、図形が変えられるかは知らない。`selectedIds`には`getSelectedIds()`（変えられないものを含む選択）を渡せる。
 * @param {string} mode 今働くツール（`OperationMode`の値。`InputTracker.getEffectiveMode()`。`Ctrl`の間は選択と頂点の選択が入れ替わる）
 * @param {Array<Object>} shapes 図形の並び（描画順）
 * @param {Iterable<string>|Array<string>} selectedIds 選択中の図形のid
 * @param {Array<{shapeId: string, handle: string}>} selectedVertices 選ばれている頂点の組
 * @returns {Array<{shapeId: string, handles: Array<{x: number, y: number, selected: boolean}>}>} 新しい配列
 */
export function collectVertexHandles(mode, shapes, selectedIds, selectedVertices) {
    if (mode !== OperationMode.VERTEX && mode !== OperationMode.CREATE) return [];
    const idSet = new Set(selectedIds);
    const result = [];
    for (const shape of shapes) {
        if (!idSet.has(shape.id)) continue;
        const entry = buildHandleEntry(
            shape,
            shape.id,
            shape.getVertexHandleNames(),
            (name) => selectedVertices.some((pair) => pair.shapeId === shape.id && pair.handle === name)
        );
        if (entry) result.push(entry);
    }
    return result;
}

/**
 * 線を引いている途中に出す点（描き足す元の線の全部の点と、作成途中の線の打った点）の一覧を組み立てる。引数は書き換えない。
 * 元の線（`shapes`の中で`id`が`sourceShapeId`の図形。`null`・`undefined`・見つからなければ飛ばす）の`getVertexHandleNames()`の全部の点を先に、
 * 作成途中の線（`draft`。`null`・`undefined`なら飛ばす）の`placedHandleNames`の点を後に（`shapeId: null`）並べる。
 * 位置は`getHandlePosition(name)`で求め（`null`は飛ばす）、`selected`はすべて偽。ハンドルが0個の項目は含めない。
 * 打った点と付いてくる線の先の見分けは`PathJoinRules.listDrawnPointHandleNames`が済ませた名前を受け取るだけで、ここでは見分けない。
 * 使う側：`InputTracker.getDrawnLineAnchorView` → `wiring/VectorViewWiring`の`renderCurrentState` → `CanvasManager.render`の`draftVertexHandles`。
 * @param {Array<Object>} shapes 図形の並び
 * @param {Object|null|undefined} draft 作成途中の図形
 * @param {string|null|undefined} sourceShapeId 描き足す元の線のid
 * @param {Array<string>} placedHandleNames 作成途中の線の打った点のハンドル名
 * @returns {Array<{shapeId: (string|null), handles: Array<{x: number, y: number, selected: boolean}>}>} 新しい配列
 */
export function collectDrawnLineHandles(shapes, draft, sourceShapeId, placedHandleNames) {
    const result = [];
    if (sourceShapeId !== null && sourceShapeId !== undefined) {
        const source = shapes.find((s) => s.id === sourceShapeId);
        if (source) {
            const entry = buildHandleEntry(source, source.id, source.getVertexHandleNames(), () => false);
            if (entry) result.push(entry);
        }
    }
    if (draft) {
        const entry = buildHandleEntry(draft, null, placedHandleNames, () => false);
        if (entry) result.push(entry);
    }
    return result;
}

/**
 * ハンドル名が、その図形の頂点のハンドルかを返す。`shape`が`null`・`undefined`でも例外を投げない。
 * 表示（`collectVertexHandles`）と当たりの絞り込み（`PointHitRules`の`findHandleHit`）が同じ一覧（`getVertexHandleNames`）を読むため、表示と当たりが食い違わない。
 * @param {Object|null|undefined} shape 図形
 * @param {string} handleName ハンドル名
 * @returns {boolean} `shape`が`getVertexHandleNames`を持ち、その一覧に`handleName`が含まれるときだけ`true`
 */
export function isVertexHandle(shape, handleName) {
    if (!shape || typeof shape.getVertexHandleNames !== 'function') return false;
    return shape.getVertexHandleNames().includes(handleName);
}

/**
 * 矩形の中にある頂点を、選択中の図形から集める。対象は`selectedIds`に含まれる図形だけ（頂点が出ている図形）。
 * `shapes`の並び（描画順）→ その図形の`getVertexHandleNames()`の順に`getHandlePosition(name)`で位置を求め（`null`は飛ばす）、
 * 境界の上も含めて`minX <= x <= maxX`かつ`minY <= y <= maxY`なら集める。
 * 図形の当たり（`intersectsRect`）ではなく頂点の位置で判定するため、`intersectsRect`は使わない（`intersectsRect`は線が矩形にかかれば真になり、頂点が矩形の外でも選ばれてしまう）。
 * `collectVertexHandles`とは集める条件（表示は操作モードが`VERTEX`・`CREATE`のときの選択中の図形すべて、ここは矩形に入る頂点だけ）と戻り値の形（図形ごとのハンドルの配列と、頂点の組の配列）が違うため、走査を共有しない（共通化すると`collectVertexHandles`の本体を書き換えることになる）。
 * 矩形の正規化はここでは行わない。正規化済み（`min <= max`）の値を受け取る前提（正規化は`InputTracker`の範囲選択の確定が行う）。
 * 引数は書き換えず、例外も投げない前提で共通メソッドを呼ぶ。
 * @param {Array<Object>} shapes 図形の並び（描画順）
 * @param {Iterable<string>|Array<string>} selectedIds 選択中の図形のid
 * @param {number} minX 矩形の左端（正規化済み）
 * @param {number} minY 矩形の上端（正規化済み）
 * @param {number} maxX 矩形の右端（正規化済み）
 * @param {number} maxY 矩形の下端（正規化済み）
 * @returns {Array<{shapeId: string, handle: string}>} 矩形に入った頂点の組（新しい配列）
 */
export function collectVertexHandlesInRect(shapes, selectedIds, minX, minY, maxX, maxY) {
    const idSet = new Set(selectedIds);
    const result = [];
    for (const shape of shapes) {
        if (!idSet.has(shape.id)) continue;
        for (const name of shape.getVertexHandleNames()) {
            const position = shape.getHandlePosition(name);
            if (!position) continue;
            if (position.x >= minX && position.x <= maxX && position.y >= minY && position.y <= maxY) {
                result.push({ shapeId: shape.id, handle: name });
            }
        }
    }
    return result;
}

/**
 * 選んでいる頂点（図形idとハンドル名の組）の位置の範囲（最小・最大のX・Y）を求める。
 * 各組について`shapes`から`id`が一致する図形を引き（無ければ飛ばす）、`getHandlePosition(handle)`で位置を求め（`null`は飛ばす）、
 * 位置が求まった組だけから最小・最大を求める。線の太さは見ない（頂点の位置だけ）。頂点1つなら最小と最大が同じ値になる。
 * ハンドルが頂点として扱えるかの判定はしない（選択の時点で済んでいる前提）。
 * `collectVertexHandles`・`collectVertexHandlesInRect`とは集める条件と戻り値の形が違うため、走査を共有しない。
 * `shapes`は全部の図形でよい（`PositionInputEditor`は`getShapes()`を渡す）。選んだ頂点のidで図形を引くだけで、頂点の選択は変えられる図形だけなので結果は変わらない。
 * 引数は書き換えない。
 * @param {Array<Object>} shapes 図形の配列（並びは結果に影響しない）
 * @param {Array<{shapeId: string, handle: string}>} vertices 選んでいる頂点の組
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null} 範囲。位置が求まる組が1つも無ければ`null`
 */
export function computeVertexHandlesBounds(shapes, vertices) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let found = false;
    for (const pair of vertices) {
        const shape = shapes.find((s) => s.id === pair.shapeId);
        if (!shape) continue;
        const position = shape.getHandlePosition(pair.handle);
        if (!position) continue;
        found = true;
        minX = Math.min(minX, position.x);
        minY = Math.min(minY, position.y);
        maxX = Math.max(maxX, position.x);
        maxY = Math.max(maxY, position.y);
    }
    return found ? { minX, minY, maxX, maxY } : null;
}
