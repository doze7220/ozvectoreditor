/**
 * 責務: キャラクターエディタのパーツの値から変換を求め、その変換を通した点・外枠・落とす位置・点の当たり・範囲の当たり・選択の枠の角・印の四角の範囲を求める規則を、状態を持たない関数として提供する。
 * 画面の原点のまわりに点を回すこと・向きの座標の外枠・線形の倍率・向き（ベクトル）を写すことも求める。DOM・VectorModel・図形の種別・保存先を知らない（パーツの並びと絵の控えの引き方を渡せば答えが出る）。
 * パーツの値の形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合でこのファイルは型参照せず、読む項目だけを各関数に書く）。
 */
import { classifyPointHit } from '../../common/core/PointHitRules.js';
import { resolveUnitSnapStep, roundPointToUnit } from '../../common/core/UnitSnapRules.js';
import { CANVAS_ART_STATUS } from './CanvasArtRules.js';
import { toRotationTransform } from '../../common/core/RotationRules.js';

/**
 * 印の四角の一辺（画面上のpx）。
 * @type {number}
 */
export const PART_MARK_SIZE_PX = 32;

/**
 * 落とす位置が原点へ合う距離（画面上のpx）。
 * @type {number}
 */
export const PART_ORIGIN_SNAP_PX = 8;

/**
 * パーツの変換。点`(x, y)`を`(a·x + c·y + e, b·x + d·y + f)`へ写す（Canvas の `transform(a, b, c, d, e, f)` と同じ並び）。
 * 形は `shapes/ShapeGeometry` の `AffineTransform` と同じ並び（import の表の都合で型参照しない）。
 * @typedef {Object} PartTransform
 * @property {number} a
 * @property {number} b
 * @property {number} c
 * @property {number} d
 * @property {number} e
 * @property {number} f
 */

/**
 * 点の当たりの結果。
 * @typedef {Object} PartHit
 * @property {string} partId 当たったパーツの識別子
 * @property {string} canvasId 元のキャンバスの識別子
 * @property {string} canvasName 元のキャンバスの名前の控え
 * @property {string} kind 当たった物（`'art'`＝絵、`'empty'`＝空の印、`'missing'`＝「絵が無い」印）
 * @property {boolean} openable 元のキャンバスを開けるか（`missing` だけ偽）
 */

/**
 * パーツの値から変換を求める（値から変換を求める唯一の関数）。
 * 描く（`CharacterPartRenderer`）・当たり（`findPartAt`）・範囲の当たり（`findPartsInRect`）・外枠（`transformPartBounds`・`computePartsBounds`）・選択の枠（`computePartFrameCorners`）・印の四角の範囲（`computePartMarkRect`）・向きの写し（`toPartWorldVector`・`toPartLocalVector`。アンカーの向き）は、すべてこの関数の結果を通す。
 * 変換は `M(q) = p + R(θ)·G·q`（`q` は元のキャンバスの座標、`p = (x, y)`、`θ = rotation`（度。画面で時計回りが正）、`G = diag(gx, gy)`、`gx = scaleX·(flipX ? -1 : 1)`・`gy = scaleY·(flipY ? -1 : 1)`）。
 * 点へは「反転と拡大縮小（`G`）→ 回転（`R(θ)`）→ 位置（`+p`）」の順に掛かり、どれも元のキャンバスの原点(0, 0)が中心。線の太さも `ctx.transform` の中で一緒に変わる。
 * Canvas の並びでは `a = cosθ·gx`・`b = sinθ·gx`・`c = -sinθ·gy`・`d = cosθ·gy`・`e = x`・`f = y`。`θ` が90°の倍数のときはちょうどの値（0・±1）を使う。
 * ゲームの側で同じ変換を掛けるには `ctx.translate(x, y)` → `ctx.rotate(θ·π/180)` → `ctx.scale(gx, gy)` の順に呼ぶ（`ctx` の命令は後に書いたものが先に点へ掛かる）。
 * 変換の種類（値）を足すときの書き足す所（7つの値は次に並んでいる）：この関数、`computePartOrientedBounds`（同じファイル。`gx`・`gy`・`rotation` を自分で読む）、`CharacterPartTransformRules` の `PartTransformValues`・`readPartTransformValues`、`edit/CharacterPartEditRules` の `PART_TRANSFORM_KEYS`、`io/CharacterSerializer` の `CharacterPart`・`readPart`・`createPart`・`readFilePart`、`io/CharacterModuleExporter` の `#toDataPart`・`#fromDataPart`（キャラクターファイルのデータのキーを書く所・読む所）と描く/外枠のテキスト（`draw` の `translate`→`rotate`→`scale` の並びと `computeBounds` の式。この関数と `transformPartBounds` の写し）。パーツは `readPart`・`createPart` を通るので、無いキーをここで既定の値で補わない（既定の値の持ち主は `io/CharacterSerializer`）。
 * `findPartAt` の許容誤差とホバーの太さの換算は、変換の倍率 `computePartLinearScale` を通す。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {{x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}} part パーツ
 * @returns {PartTransform} パーツの変換
 */
export function computePartTransform(part) {
    const { a: cos, b: sin } = toRotationTransform({ x: 0, y: 0 }, (part.rotation * Math.PI) / 180);
    const gx = part.scaleX * (part.flipX ? -1 : 1);
    const gy = part.scaleY * (part.flipY ? -1 : 1);
    // `+ 0` は `-0` を `0` にする（掛け算で符号つきの0が出るため）。
    return { a: cos * gx + 0, b: sin * gx + 0, c: -sin * gy + 0, d: cos * gy + 0, e: part.x, f: part.y };
}

/**
 * 画面の原点(0, 0)のまわりに点を `degrees`（時計回りが正）回した点を返す（90°の倍数ではちょうどの値）。
 * 向きの座標（`R(-θ)`・`R(θ)`）と複数のパーツの回転（`C + R(Δ)(p - C)`）が使う。
 * @param {{x: number, y: number}} point 点
 * @param {number} degrees 回す角度（度）
 * @returns {{x: number, y: number}} 回した点（新しいオブジェクト）
 */
export function rotatePointByDegrees(point, degrees) {
    return applyPartTransform(toRotationTransform({ x: 0, y: 0 }, (degrees * Math.PI) / 180), point);
}

/**
 * パーツの変換の線形の倍率 `√(scaleX·scaleY)`（変換の面積の比の平方根）を返す。
 * 画面上で一定にしたい太さ・許容誤差を、元のキャンバスの座標へ直す倍率（縦横の倍率が違うときは軸の向きで少し太い・細いが出る）。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {{scaleX: number, scaleY: number}} part パーツ
 * @returns {number} 線形の倍率（正の数）
 */
export function computePartLinearScale(part) {
    return Math.sqrt(part.scaleX * part.scaleY);
}

/**
 * パーツの向きの座標の外枠を求める。向きの座標は `v = R(-θ)·w`（画面の原点のまわりに `-θ` 回しただけ。位置・倍率・反転は外さない）。
 * パーツの点は `v = R(-θ)·p + G·q` なので、`geometryBounds` の `x` は `R(-θ)·p` の `x` に `gx·minX`・`gx·maxX` を足した2つの小さい方〜大きい方、`y` も同じ（角を写してから回し戻さない）。
 * `ready` で `geometryBounds` があるときだけ求める。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {{x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}} part パーツ
 * @param {import('./CanvasArtRules.js').CanvasArt} art パーツの絵の控え
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null} 向きの座標の外枠（新しいオブジェクト）。求められなければ `null`
 */
export function computePartOrientedBounds(part, art) {
    if (art.status !== CANVAS_ART_STATUS.READY || !art.geometryBounds) {
        return null;
    }
    const b = art.geometryBounds;
    const origin = rotatePointByDegrees({ x: part.x, y: part.y }, -part.rotation);
    const gx = part.scaleX * (part.flipX ? -1 : 1);
    const gy = part.scaleY * (part.flipY ? -1 : 1);
    const x1 = origin.x + gx * b.minX;
    const x2 = origin.x + gx * b.maxX;
    const y1 = origin.y + gy * b.minY;
    const y2 = origin.y + gy * b.maxY;
    return { minX: Math.min(x1, x2), minY: Math.min(y1, y2), maxX: Math.max(x1, x2), maxY: Math.max(y1, y2) };
}

/**
 * 変換を点へ当てる。パーツの変換を点へ当てる所はここだけ（`ShapeGeometry.applyAffineTransformToPoint` は import の表で `core/` から使えないため）。
 * @param {PartTransform} t 変換
 * @param {{x: number, y: number}} point 点
 * @returns {{x: number, y: number}} 写した点（新しいオブジェクト）
 */
function applyPartTransform(t, point) {
    return { x: t.a * point.x + t.c * point.y + t.e, y: t.b * point.x + t.d * point.y + t.f };
}

/**
 * 変換の逆を求める。パーツの変換の逆はここだけ。
 * @param {PartTransform} t 変換
 * @returns {PartTransform|null} 逆の変換。逆にできない（行列式が0か有限でない）なら `null`
 */
function invertPartTransform(t) {
    const det = t.a * t.d - t.b * t.c;
    if (!Number.isFinite(det) || det === 0) {
        return null;
    }
    const a = t.d / det;
    const b = -t.b / det;
    const c = -t.c / det;
    const d = t.a / det;
    return { a, b, c, d, e: -(a * t.e + c * t.f), f: -(b * t.e + d * t.f) };
}

/**
 * キャンバスの座標の点を、キャラクターの座標へ写す。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {{x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}} part パーツ
 * @param {{x: number, y: number}} point キャンバスの座標の点
 * @returns {{x: number, y: number}} キャラクターの座標の点
 */
export function toPartWorldPoint(part, point) {
    return applyPartTransform(computePartTransform(part), point);
}

/**
 * キャラクターの座標の点を、キャンバスの座標へ戻す（`toPartWorldPoint` の逆）。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {{x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}} part パーツ
 * @param {{x: number, y: number}} point キャラクターの座標の点
 * @returns {{x: number, y: number}|null} キャンバスの座標の点。変換が逆にできなければ `null`
 */
export function toPartLocalPoint(part, point) {
    const inverse = invertPartTransform(computePartTransform(part));
    return inverse ? applyPartTransform(inverse, point) : null;
}

/**
 * キャンバスの座標の向き（ベクトル）を、キャラクターの座標の向きへ写す。
 * パーツの変換の線形の部分（反転と拡大縮小 → 回転。位置 `e`・`f` は足さない）だけを当てる。結果は長さが変わりうる（向きだけを使うときは呼ぶ側で角度にする）。
 * 向きを写す所はここだけ（アンカーの向きなど）。変換の式は `computePartTransform` を通し、ここへ書き写さない。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {{x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}} part パーツ
 * @param {{x: number, y: number}} vector キャンバスの座標の向き
 * @returns {{x: number, y: number}} キャラクターの座標の向き（新しいオブジェクト）
 */
export function toPartWorldVector(part, vector) {
    return applyPartTransform({ ...computePartTransform(part), e: 0, f: 0 }, vector);
}

/**
 * キャラクターの座標の向き（ベクトル）を、キャンバスの座標の向きへ戻す（`toPartWorldVector` の逆。逆の変換の線形の部分を当てる）。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {{x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}} part パーツ
 * @param {{x: number, y: number}} vector キャラクターの座標の向き
 * @returns {{x: number, y: number}|null} キャンバスの座標の向き（新しいオブジェクト）。変換が逆にできなければ `null`
 */
export function toPartLocalVector(part, vector) {
    const inverse = invertPartTransform({ ...computePartTransform(part), e: 0, f: 0 });
    return inverse ? applyPartTransform({ ...inverse, e: 0, f: 0 }, vector) : null;
}

/**
 * キャンバスの座標の外枠を、パーツの変換で写した縦横の外枠（4つの角を写した範囲）にする。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {{x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}} part パーツ
 * @param {{minX: number, minY: number, maxX: number, maxY: number}} bounds キャンバスの座標の外枠
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}} キャラクターの座標の外枠（新しいオブジェクト）
 */
export function transformPartBounds(part, bounds) {
    const t = computePartTransform(part);
    const corners = [
        applyPartTransform(t, { x: bounds.minX, y: bounds.minY }),
        applyPartTransform(t, { x: bounds.maxX, y: bounds.minY }),
        applyPartTransform(t, { x: bounds.maxX, y: bounds.maxY }),
        applyPartTransform(t, { x: bounds.minX, y: bounds.maxY }),
    ];
    const xs = corners.map((p) => p.x);
    const ys = corners.map((p) => p.y);
    return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}

/**
 * `empty`・`missing` の印の四角の範囲を求める（印の四角の範囲を求める所はここだけ。描く側（`CharacterPartRenderer`）と当たり（`findPartAt`）が使う）。
 * 中心はパーツの原点（キャンバスの座標の(0, 0)）をキャラクターの座標へ写した点、一辺は `PART_MARK_SIZE_PX / viewScale`。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {{x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}} part パーツ
 * @param {number} viewScale 表示倍率（正の数）
 * @returns {{x: number, y: number, width: number, height: number}} 左上と大きさ（キャラクターの座標）
 */
export function computePartMarkRect(part, viewScale) {
    const center = toPartWorldPoint(part, { x: 0, y: 0 });
    const size = PART_MARK_SIZE_PX / viewScale;
    return { x: center.x - size / 2, y: center.y - size / 2, width: size, height: size };
}

/**
 * 引いて置くときの落とす位置を決める。
 * `ctrl` が真なら `world` のまま。そうでなければ、原点からの画面上の距離が `PART_ORIGIN_SNAP_PX` 以下なら(0, 0)、それ以外は今効いているスナップの刻みへ丸める（スナップOFFなら丸めない）。
 * @param {{world: {x: number, y: number}, viewScale: number, activeStep: number|null, ctrl: boolean}} args `world`＝キャラクターの座標の点、`viewScale`＝表示倍率、`activeStep`＝今効いているスナップの刻み（`null`＝OFF）、`ctrl`＝`Ctrl` を押しているか
 * @returns {{x: number, y: number}} 落とす位置（新しいオブジェクト）
 */
export function resolvePartDropPoint({ world, viewScale, activeStep, ctrl }) {
    if (ctrl) {
        return { x: world.x, y: world.y };
    }
    if (Math.hypot(world.x, world.y) * viewScale <= PART_ORIGIN_SNAP_PX) {
        return { x: 0, y: 0 };
    }
    return roundPointToUnit(world, resolveUnitSnapStep(activeStep, false));
}

/**
 * 1つのパーツが点に当たるかを調べる（`findPartAt` の内側の関数）。
 * `ready` は点をキャンバスの座標へ戻して `classifyPointHit` で調べる（`outlineOnly` が真なら輪郭だけ、偽なら塗った内側も含む。ハンドルは含まない）。
 * `empty`・`missing` は印の四角の内側（縁を含む）。`loading` は当たらない。
 * @param {{id: string, canvasId: string, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}} part パーツ
 * @param {import('./CanvasArtRules.js').CanvasArt} art パーツの絵の控え
 * @param {{x: number, y: number}} point キャラクターの座標の点
 * @param {number} viewScale 表示倍率（正の数）
 * @param {number} tolerancePx 当たりの許容誤差（画面上のpx）
 * @param {boolean} outlineOnly 輪郭だけで当てるか
 * @returns {boolean} 当たれば真
 */
function isPartHitAt(part, art, point, viewScale, tolerancePx, outlineOnly) {
    if (art.status === CANVAS_ART_STATUS.READY) {
        const local = toPartLocalPoint(part, point);
        return !!local && classifyPointHit(art.shapes, () => false, local.x, local.y, tolerancePx / (viewScale * computePartLinearScale(part)), !outlineOnly, false, art.compoundPaths, art.clipLayers).bodyId !== null;
    }
    if (art.status === CANVAS_ART_STATUS.EMPTY || art.status === CANVAS_ART_STATUS.MISSING) {
        const rect = computePartMarkRect(part, viewScale);
        return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
    }
    return false;
}

/**
 * キャラクターの座標の点に当たるパーツを探す。表示するパーツだけを見る。判定は `PointHitRules.findBodyHit` と同じ2段で、
 * ①選んでいる（`isSelected`）パーツを手前（並びの後ろ）から、`ready` は輪郭だけ（塗った内側では当たらない）・`empty`・`missing` は印の四角の内側で調べ、当たる最初のものを返す。
 * ②なければ全パーツを手前から、`ready` は塗った内側を含めて調べ、印は四角の内側で調べる。
 * `ready` は点をキャンバスの座標へ戻し、`PointHitRules.classifyPointHit`（見えている図形全部・切り抜き・複合パスを通す。ハンドルは含まない）で調べる。
 * 許容誤差のキャンバスの座標への換算は `tolerancePx / (viewScale · computePartLinearScale(part))`（当たりの幅は画面上で一定。縦横の倍率が違うときは軸の向きで少し太い・細いが出る）。
 * `empty`・`missing` の `openable` は `empty` だけ真。`loading` は当たらない。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {Array<{id: string, canvasId: string, canvasName: string, visible: boolean, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} args.parts パーツの並び（後ろほど手前）
 * @param {function(string): import('./CanvasArtRules.js').CanvasArt} args.resolveArt キャンバスの識別子から絵の控えを引く
 * @param {{x: number, y: number}} args.point キャラクターの座標の点
 * @param {number} args.viewScale 表示倍率（正の数）
 * @param {number} args.tolerancePx 当たりの許容誤差（画面上のpx）
 * @param {function(string): boolean} [args.isSelected] パーツの識別子が選ばれているかの照会。省略時は何も選んでいない
 * @returns {PartHit|null} 当たったパーツ。なければ `null`
 */
export function findPartAt({ parts, resolveArt, point, viewScale, tolerancePx, isSelected = () => false }) {
    for (const selectedPass of [true, false]) {
        for (let i = parts.length - 1; i >= 0; i--) {
            const part = parts[i];
            if (!part.visible || (selectedPass && !isSelected(part.id))) {
                continue;
            }
            const art = resolveArt(part.canvasId);
            if (isPartHitAt(part, art, point, viewScale, tolerancePx, selectedPass)) {
                const kind = art.status === CANVAS_ART_STATUS.READY ? 'art' : art.status;
                return { partId: part.id, canvasId: part.canvasId, canvasName: part.canvasName, kind, openable: art.status !== CANVAS_ART_STATUS.MISSING };
            }
        }
    }
    return null;
}

/**
 * 矩形に当たるパーツの識別子を、並びの順（奥から）で返す（範囲選択用）。表示するパーツだけを見る。
 * 矩形 `rect` は対角2点で、向きは問わない（正規化はこの関数だけで行う）。
 * `ready` は `art.shapes` のどれかを `shape.createTransformed(computePartTransform(part))`（キャラクターの座標へ写した写し）にして `intersectsRect` が真なら当たり。
 * 輪郭だけで当たり、塗った内側では当たらない。切り抜き・複合パスは見ず図形ごとに調べる（`ClipGroupRules` の「範囲選択は図形全部の形のまま」と同じ）。
 * 変換は `computePartTransform` の結果をそのまま `createTransformed` に渡す（位置だけのずれを前提にしない）。
 * `empty`・`missing` は `computePartMarkRect` の四角と矩形が重なれば（縁を含む）当たり。`loading` は当たらない。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {Array<{id: string, canvasId: string, visible: boolean, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} args.parts パーツの並び（後ろほど手前）
 * @param {function(string): import('./CanvasArtRules.js').CanvasArt} args.resolveArt キャンバスの識別子から絵の控えを引く
 * @param {{x1: number, y1: number, x2: number, y2: number}} args.rect キャラクターの座標の矩形（対角2点。向きは問わない）
 * @param {number} args.viewScale 表示倍率（正の数）
 * @returns {Array<string>} 当たったパーツの識別子（並びの順）
 */
export function findPartsInRect({ parts, resolveArt, rect, viewScale }) {
    const minX = Math.min(rect.x1, rect.x2);
    const maxX = Math.max(rect.x1, rect.x2);
    const minY = Math.min(rect.y1, rect.y2);
    const maxY = Math.max(rect.y1, rect.y2);
    const result = [];
    for (const part of parts) {
        if (!part.visible) {
            continue;
        }
        const art = resolveArt(part.canvasId);
        if (art.status === CANVAS_ART_STATUS.READY) {
            const transform = computePartTransform(part);
            if (art.shapes.some((shape) => shape.createTransformed(transform).intersectsRect(minX, minY, maxX, maxY))) {
                result.push(part.id);
            }
        } else if (art.status === CANVAS_ART_STATUS.EMPTY || art.status === CANVAS_ART_STATUS.MISSING) {
            const mark = computePartMarkRect(part, viewScale);
            if (mark.x <= maxX && mark.x + mark.width >= minX && mark.y <= maxY && mark.y + mark.height >= minY) {
                result.push(part.id);
            }
        }
    }
    return result;
}

/**
 * 選択の枠の4つの角（キャラクターの座標）を返す。
 * `ready` で `geometryBounds`（線を含まない外枠）があればその4隅（左上・右上・右下・左下）をパーツの変換で写した点、`empty`・`missing` は印の四角の4隅（同じ順）、それ以外は `null`。
 * 回したときも枠が形に沿うよう、縦横の外枠ではなく4つの角で返す。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {{x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}} part パーツ
 * @param {import('./CanvasArtRules.js').CanvasArt} art パーツの絵の控え
 * @param {number} viewScale 表示倍率（正の数）
 * @returns {Array<{x: number, y: number}>|null} 4つの角（新しい配列）。枠を出せなければ `null`
 */
export function computePartFrameCorners(part, art, viewScale) {
    if (art.status === CANVAS_ART_STATUS.READY && art.geometryBounds) {
        const t = computePartTransform(part);
        const b = art.geometryBounds;
        return [
            applyPartTransform(t, { x: b.minX, y: b.minY }),
            applyPartTransform(t, { x: b.maxX, y: b.minY }),
            applyPartTransform(t, { x: b.maxX, y: b.maxY }),
            applyPartTransform(t, { x: b.minX, y: b.maxY }),
        ];
    }
    if (art.status === CANVAS_ART_STATUS.EMPTY || art.status === CANVAS_ART_STATUS.MISSING) {
        const m = computePartMarkRect(part, viewScale);
        return [
            { x: m.x, y: m.y },
            { x: m.x + m.width, y: m.y },
            { x: m.x + m.width, y: m.y + m.height },
            { x: m.x, y: m.y + m.height },
        ];
    }
    return null;
}

/**
 * 表示するパーツの外枠の和を求める。`ready` で外枠があれば `transformPartBounds` で写した外枠、ほかは原点の点（大きさ0の外枠）を入れる。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {Array<{canvasId: string, visible: boolean, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} args.parts パーツの並び
 * @param {function(string): import('./CanvasArtRules.js').CanvasArt} args.resolveArt キャンバスの識別子から絵の控えを引く
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null} 外枠の和（キャラクターの座標）。表示するパーツが無ければ `null`
 */
export function computePartsBounds({ parts, resolveArt }) {
    let result = null;
    for (const part of parts) {
        if (!part.visible) {
            continue;
        }
        const art = resolveArt(part.canvasId);
        let bounds;
        if (art.status === CANVAS_ART_STATUS.READY && art.bounds) {
            bounds = transformPartBounds(part, art.bounds);
        } else {
            const origin = toPartWorldPoint(part, { x: 0, y: 0 });
            bounds = { minX: origin.x, minY: origin.y, maxX: origin.x, maxY: origin.y };
        }
        result = result === null ? bounds : {
            minX: Math.min(result.minX, bounds.minX),
            minY: Math.min(result.minY, bounds.minY),
            maxX: Math.max(result.maxX, bounds.maxX),
            maxY: Math.max(result.maxY, bounds.maxY),
        };
    }
    return result;
}
