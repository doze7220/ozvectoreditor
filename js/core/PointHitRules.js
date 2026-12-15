/**
 * 責務: 選択・頂点の選択のモード、ペンの`Alt`の入口、塗りつぶしツールの当たり分類の規則（ある点が頂点のハンドル・図形の本体・空白のどれに当たるか。
 * ペンの`Alt`の入口では選んでいない図形の頂点も対象）を、図形の公開メソッドと選択中かの照会だけで判定する、状態を持たない関数として提供する。
 * 複合パス内の塗った内側は複合パスの規則（CompoundPathRules）、切り抜かれる図形の見えている所の判定は切り抜きの規則（ClipGroupRules）に委ねる。
 */
import { isVertexHandle } from './VertexHandleRules.js';
import { mapCompoundsByShape, hitTestCompoundFill } from './CompoundPathRules.js';
import { mapClipLayersByShape, isShownThroughClips } from './ClipGroupRules.js';

/**
 * 当たり分類の結果。ホバー・押下・クリック・カーソル形状の判定で共通に用いる（正本。`InputTracker`はこれを参照する）。
 * handleもbodyIdもnullの場合は「空白」を表す。
 * @typedef {Object} PointHit
 * @property {{shapeId: string, handle: string} | null} handle
 *     選択集合の図形の頂点のハンドル（前面優先。頂点でないハンドルは当たりにしない。`includeHandles`が偽のときは常にnull）。shapeId：ハンドルが属する図形のid（単一）、handle：hitTestHandleの戻り値（その図形のgetVertexHandleNamesの名前）
 * @property {string | null} bodyId
 *     本体の図形のid（単一）。選択集合の図形の輪郭を優先し、それ以外は手前（図形配列の後ろ）から輪郭または塗った内側
 *     （塗った内側は`includeFill`が真のときだけ当たりに含める）
 */

/**
 * 頂点のハンドルの当たりを判定する。選択集合の図形だけを対象に、図形配列の後ろ（描画順で前面）から
 * `shape.hitTestHandle`を呼び、ハンドル名が返り、かつそれが頂点のハンドル（`isVertexHandle`）である最初の図形とハンドル名を返す。
 * 頂点でないハンドル名は当たりにせず、打ち切らずに次（奥）の図形へ進む（手前の頂点でないハンドルが奥の頂点を隠さないため）。
 * 頂点どうしが重なるときは手前の図形が優先される（`CanvasManager`が頂点のハンドルを図形配列の順にまとめて描くため、重なり順と一致する）。
 * 頂点のハンドル名だけに絞り込むこの`isVertexHandle`の判定は、「当たるのは頂点だけ」を保証する規則の側の唯一の箇所である。
 * この絞り込みは図形クラスの`hitTestHandle`の返す名前に頼らない（頂点でない名前を返す偽の図形を使うテストで固定している）。
 * `shapes`は読むだけで書き換えず、`isSelected`は呼ぶだけ。
 * @param {Array<{id: string, hitTestHandle: function(number, number, number): (string|null), getVertexHandleNames: function(): string[]}>} shapes - 図形の配列（描画順。後ろが手前）
 * @param {function(string): boolean} isSelected - 選択集合に含まれるかの照会
 * @param {number} x - 判定する点のX座標（ワールド座標）
 * @param {number} y - 判定する点のY座標（ワールド座標）
 * @param {number} tolerance - ハンドルの当たりの許容誤差（ワールドの長さ）
 * @returns {{shapeId: string, handle: string} | null} 当たった頂点のハンドル。なければnull
 */
function findHandleHit(shapes, isSelected, x, y, tolerance) {
    for (let i = shapes.length - 1; i >= 0; i--) {
        const shape = shapes[i];
        if (!isSelected(shape.id)) {
            continue;
        }
        const handleName = shape.hitTestHandle(x, y, tolerance);
        if (handleName && isVertexHandle(shape, handleName)) {
            return { shapeId: shape.id, handle: handleName };
        }
    }
    return null;
}

/**
 * 本体の当たりを判定する。
 * 規則：
 * 1. 選択集合の図形のうち、図形配列の後ろ（手前）から見て`hitTest`（輪郭の当たり）が真の最初の図形を採る。
 * 2. 1で決まらなければ、図形配列の後ろ（手前）から順に`hitTest || (includeFill && hitTestFill)`（輪郭、または`includeFill`が真のときの塗った内側）が真の最初の図形を採る。
 *    選択集合の図形の内側もこの順番の中で扱い、選択集合だからといって内側を優先しない。
 *    `includeFill`が偽のとき、塗った内側は空白として扱い、手前の塗った図形に隠れていた奥の図形の輪郭が選ばれる。
 *    複合パスの中の図形の塗った内側は、`hitTestFill`ではなく`hitTestCompoundFill(複合パス, 図形, x, y)`で判定する（穴は当たらない）。
 * 切り抜かれる図形は、その点が見えている（切り抜く形の内側）ときだけ、上の2つの段のどちらでも当たる。見えていない所は素通りして奥・一番下の図形へ進む。
 * 形が無い切り抜き（一番下を隠した）の上の図形は当たらない。判定は`ClipGroupRules`の`isShownThroughClips`に委ねる。
 * 図形種別の分岐・`isFillable()`・`fillColor`の読み取りは持たず、`hitTest`・`hitTestFill`のポリモーフィック呼び出しと複合パスの規則の呼び出しのみで判定する。
 * 塗られていない図形は`hitTestFill`が当たらないので、輪郭の当たりだけで選ばれる。
 * `shapes`は読むだけで書き換えず、`isSelected`は呼ぶだけ。
 * @param {Array<{id: string, hitTest: function(number, number, number): boolean, hitTestFill: function(number, number): boolean}>} shapes - 図形の配列（描画順。後ろが手前）
 * @param {function(string): boolean} isSelected - 選択集合に含まれるかの照会
 * @param {number} x - 判定する点のX座標（ワールド座標）
 * @param {number} y - 判定する点のY座標（ワールド座標）
 * @param {number} tolerance - 輪郭の当たりの許容誤差（ワールドの長さ）
 * @param {boolean} includeFill - 塗った内側を当たりに含めるか
 * @param {Map<Object, import('./CompoundPathRules.js').CompoundPath>} compoundByShape - 図形（インスタンス）→入っている複合パスの`Map`（空なら複合パスなし）
 * @param {Map<Object, Array<import('./CompoundPathRules.js').ClipLayer>>} clipsByShape - 図形（インスタンス）→それを切り抜く層の並びの`Map`（`mapClipLayersByShape`の結果。空なら切り抜きなし）
 * @returns {string | null} 本体の図形のid。どれにも当たらなければnull
 */
function findBodyHit(shapes, isSelected, x, y, tolerance, includeFill, compoundByShape, clipsByShape) {
    for (let i = shapes.length - 1; i >= 0; i--) {
        const shape = shapes[i];
        if (isSelected(shape.id) && isShownThroughClips(clipsByShape, shape, x, y) && shape.hitTest(x, y, tolerance)) {
            return shape.id;
        }
    }
    for (let i = shapes.length - 1; i >= 0; i--) {
        const shape = shapes[i];
        if (!isShownThroughClips(clipsByShape, shape, x, y)) {
            continue;
        }
        if (shape.hitTest(x, y, tolerance)) {
            return shape.id;
        }
        if (includeFill) {
            const compound = compoundByShape.get(shape);
            const filled = compound ? hitTestCompoundFill(compound, shape, x, y) : shape.hitTestFill(x, y);
            if (filled) {
                return shape.id;
            }
        }
    }
    return null;
}

/**
 * 指定した点の当たり分類を行う。`handle`と`bodyId`は独立に求める（ハンドルが当たっても`bodyId`を求める）。
 * 規則：頂点のハンドル（選択集合・手前優先。頂点でないハンドルは当たりにしない）→ 本体（選択集合の図形の輪郭・手前優先 → 手前から輪郭、または`includeFill`が真のときの塗った内側）。
 * `includeFill`が偽のとき塗った内側は空白になる（ハンドルと選択集合の図形の輪郭の優先は変わらない）。
 * 複合パス（`compoundPaths`。省略時は空）の中の図形の塗った内側は、複合パス全体の`evenodd`の塗られた所で、かつその図形が点を囲むときだけ当たる（穴は後ろの図形へ素通り）。
 * 複合パスの塗られた所は複合パスの中の図形（ロックされた図形も含む）で決まるので、点を囲む図形がロックされていても塗られた所は変わらない。
 * その場合は、その奥で点を囲む変えられる中の図形へ進み、無ければ複合パスの後ろの図形へ進む。
 * `includeHandles`が偽のときは`findHandleHit`を呼ばず`handle`を常にnullにする（`bodyId`・`includeFill`の意味は変わらない）。
 * 切り抜かれる図形（`clipLayers`。省略時は切り抜きなし）は、その点が見えている（切り抜く形の内側）ときだけ輪郭・塗りに当たる。見えていない所は素通りして奥・一番下の図形へ進む。
 * 形が無い切り抜きの上の図形は当たらない。頂点のハンドルの当たりは切り抜かれない。範囲選択（`InputTracker`の矩形選択）はこの規則を通らないので変わらない。
 * 渡された図形だけを見る（変えられる図形かどうかの判定は持たない）。使う図形のメンバーは`id`・`hitTestHandle`・`getVertexHandleNames`・`hitTest`・`hitTestFill`と、切り抜く図形の`isInsideOutline`（`ClipGroupRules`が呼ぶ）のみ。
 * `shapes`は読むだけで書き換えず、`isSelected`は呼ぶだけ。例外を投げない（図形が契約を満たす前提）。
 * 規則を置く場所：入力状態・カーソル・ホバーは`InputTracker`が持ち、この規則はここに置く。`InputTracker.js`は`DragTracker`・DOMに依存し、
 * ソースを書き換えないテストでは非公開メソッドを確かめられないので、規則を`node --test`で直接確かめるために置く。
 * importは`VertexHandleRules`の`isVertexHandle`と、`CompoundPathRules`の`mapCompoundsByShape`・`hitTestCompoundFill`と、`ClipGroupRules`の`mapClipLayersByShape`・`isShownThroughClips`のみ。
 * `VertexHandleRules`・`CompoundPathRules`・`ClipGroupRules`はこのファイルをimportしないので循環しない。
 * 塗りつぶしツールの当たり（`findFillToolHit`）も本体の当たり`findBodyHit`を使い、輪郭・塗った内側・複合パス・切り抜きの計算を別に持たない。
 * 守る決まり：
 * ・ハンドルの優先順位（図形配列の後ろ＝前面優先）は`CanvasManager`のハンドル描画順と一致させる。
 * ・当たり分類の規則を変えるときはこのファイルだけを変え、`InputTracker`の押下・クリックの分岐の表（`bodyId`が選択集合の内か外かで押下の振る舞いが決まる）と食い違わせない。
 * ・塗りつぶしツールの当たりは`findFillToolHit`だけで決め、`InputTracker`のホバーとクリックが同じ関数を呼ぶ（食い違わせない）。
 * ・頂点の選択を足す・変えるときは、`includeHandles`と`findHandleHit`の絞り込み・`VertexHandleRules`・`CursorSceneRules`の3か所の整合を保つ。
 * @param {Array<Object>} shapes - 図形の配列（描画順。後ろが手前。`model.getEditableShapes()`の戻り値＝隠れてもロックされてもいない図形だけ。隠れた・ロックされた図形は渡されないので素通りになる）
 * @param {function(string): boolean} isSelected - 選択集合に含まれるかの照会（変えられない図形も含めて答える。渡される`shapes`に変えられない図形は無いので、結果は変わらない）
 * @param {number} x - 判定する点のX座標（ワールド座標）
 * @param {number} y - 判定する点のY座標（ワールド座標）
 * @param {number} tolerance - 輪郭・ハンドルの当たりの許容誤差（ワールドの長さ）
 * @param {boolean} [includeFill=true] - 塗った内側を当たりに含めるか。省略時は含める
 * @param {boolean} [includeHandles=true] - ハンドルを当たりに含めるか。省略時は含める（偽ならhandleは常にnull）
 * @param {Array<import('./CompoundPathRules.js').CompoundPath>} [compoundPaths=[]] - 効いている複合パス（`model.getCompoundPaths()`の戻り値）。省略時は複合パスなし
 * @param {Array<import('./CompoundPathRules.js').ClipLayer>} [clipLayers=[]] - 効いている切り抜きの層（`model.getClipLayers()`の戻り値）。省略時は切り抜きなし
 * @returns {PointHit} 当たり分類の結果（handle・bodyIdともnullなら空白）
 */
export function classifyPointHit(shapes, isSelected, x, y, tolerance, includeFill = true, includeHandles = true, compoundPaths = [], clipLayers = []) {
    const compoundByShape = mapCompoundsByShape(compoundPaths);
    const clipsByShape = mapClipLayersByShape(clipLayers);
    return {
        handle: includeHandles ? findHandleHit(shapes, isSelected, x, y, tolerance) : null,
        bodyId: findBodyHit(shapes, isSelected, x, y, tolerance, includeFill, compoundByShape, clipsByShape),
    };
}

/**
 * ペンの`Alt`の入口の当たり分類を行う。`classifyPointHit`と同じ`PointHit`を返す。
 * 規則：
 * ・`handle`は、選んでいる図形の頂点を先に探し（`findHandleHit(shapes, isSelected, …)`）、無ければ選んでいない図形も含めた全図形の頂点を探す（`findHandleHit(shapes, () => true, …)`）。
 *   どちらも手前（図形配列の後ろ）から探し、頂点でないハンドルは当たりにしない。
 * ・`bodyId`は輪郭だけ（塗った内側は当たりに含めない）。選んでいる図形の輪郭が先、その後は手前から探す（`findBodyHit`。複合パスは使わない）。
 * ・切り抜かれる図形は、見えている所だけで輪郭に当たる（頂点のハンドルの当たりは切り抜かれない。`classifyPointHit`と同じ）。
 * 渡された図形だけを見る（変えられる図形だけを渡す。`model.getEditableShapes()`の戻り値）。`shapes`は読むだけで書き換えず、`isSelected`は呼ぶだけ。
 * @param {Array<Object>} shapes - 図形の配列（描画順。後ろが手前。`model.getEditableShapes()`の戻り値）
 * @param {function(string): boolean} isSelected - 選択集合に含まれるかの照会
 * @param {number} x - 判定する点のX座標（ワールド座標）
 * @param {number} y - 判定する点のY座標（ワールド座標）
 * @param {number} tolerance - 輪郭・ハンドルの当たりの許容誤差（ワールドの長さ）
 * @param {Array<import('./CompoundPathRules.js').ClipLayer>} [clipLayers=[]] - 効いている切り抜きの層（`model.getClipLayers()`の戻り値）。省略時は切り抜きなし
 * @returns {PointHit} 当たり分類の結果（handle・bodyIdともnullなら空白）
 */
export function classifyPenAltPointHit(shapes, isSelected, x, y, tolerance, clipLayers = []) {
    const handle = findHandleHit(shapes, isSelected, x, y, tolerance) ?? findHandleHit(shapes, () => true, x, y, tolerance);
    return {
        handle,
        bodyId: findBodyHit(shapes, isSelected, x, y, tolerance, false, new Map(), mapClipLayersByShape(clipLayers)),
    };
}

/**
 * 塗りつぶしツールの当たり。ホバーの強調（`bodyId`）と、塗る・変える・拾う先（`targetId`）。
 * @typedef {Object} FillToolHit
 * @property {string} bodyId - 当たった図形のid（ホバーの強調に使う。複合パスの中なら当たった中の図形）
 * @property {string} targetId - 塗る・線を変える・拾う先の図形のid（複合パスの中なら一番下の図形。複合パスの外なら`bodyId`と同じ）
 */

/**
 * 塗りつぶしツールの当たりを求める。ホバーとクリックが同じ関数を呼ぶので食い違わない（`InputTracker`が呼ぶ）。
 * 渡すのは見えている図形（`model.getVisibleShapes()`。ロックされた図形を含み、隠れた図形は含まない）と、変えられる図形（`model.getEditableShapes()`）。
 * 選択集合を優先しない（`findBodyHit`に何も選んでいない照会を渡し、手前から最初に当たる図形を採る）。輪郭・塗った内側・複合パスの塗られた所・切り抜きで見えている所の計算は`findBodyHit`のもの。
 * 隠れた図形（渡されない図形）は素通りする。最初に当たったのが変えられない図形なら、奥へ素通りせず`null`（何もしない）。
 * 当たった図形が複合パスの中なら、複合パスの一番下の図形（`compound.shapes[0]`）を`targetId`にし、一番下が変えられない（`baseEditable`が偽）なら`null`。
 * 複合パスの中のほかの図形のロックは見ない。複合パスの外なら、`editableShapes`に入っているときだけ`{bodyId, targetId: bodyId}`で、入っていなければ（ロック）`null`。
 * `shapes`・`editableShapes`は読むだけで書き換えない。例外を投げない（図形が契約を満たす前提）。
 * @param {Array<Object>} shapes - 見えている図形の配列（描画順。後ろが手前。ロックされた図形を含む）
 * @param {Array<Object>} editableShapes - 変えられる図形の配列（`model.getEditableShapes()`の戻り値）
 * @param {number} x - 判定する点のX座標（ワールド座標）
 * @param {number} y - 判定する点のY座標（ワールド座標）
 * @param {number} tolerance - 輪郭の当たりの許容誤差（ワールドの長さ）
 * @param {boolean} [includeFill=true] - 塗った内側を当たりに含めるか。省略時は含める
 * @param {Array<import('./CompoundPathRules.js').CompoundPath>} [compoundPaths=[]] - 効いている複合パス（`model.getCompoundPaths()`の戻り値）
 * @param {Array<import('./CompoundPathRules.js').ClipLayer>} [clipLayers=[]] - 効いている切り抜きの層（`model.getClipLayers()`の戻り値）
 * @returns {FillToolHit | null} 当たり。当たらない・変えられない図形なら`null`
 */
export function findFillToolHit(shapes, editableShapes, x, y, tolerance, includeFill = true, compoundPaths = [], clipLayers = []) {
    const compoundByShape = mapCompoundsByShape(compoundPaths);
    const clipsByShape = mapClipLayersByShape(clipLayers);
    const bodyId = findBodyHit(shapes, () => false, x, y, tolerance, includeFill, compoundByShape, clipsByShape);
    if (bodyId === null) {
        return null;
    }
    const body = shapes.find((shape) => shape.id === bodyId);
    const compound = compoundByShape.get(body);
    if (compound) {
        return compound.baseEditable ? { bodyId, targetId: compound.shapes[0].id } : null;
    }
    return new Set(editableShapes).has(body) ? { bodyId, targetId: bodyId } : null;
}
