/**
 * 責務: キャラクターのアンカーの操作（引いて動かす・矢印キー・複製のずらし・矢印の先で回す・親の付け直し）の、前の値から後の値を、状態を持たない関数として求める。
 * DOM・履歴・選択を知らない（アンカー・パーツの並び・点を渡せば答えが出る）。引数を書き換えない。
 */
import {
    findCharacterAnchorParentPart,
    resolveCharacterAnchorPose,
    toCharacterAnchorRelativePose,
    toCharacterAnchorAngle,
} from './CharacterAnchorRules.js';
import { resolvePartMoveDelta } from './CharacterPartSelectRules.js';
import { findPartAt, PART_ORIGIN_SNAP_PX } from './CharacterPartRules.js';
import { normalizePartRotation } from './CharacterPartValueRules.js';
import { ROTATION_SNAP_STEP } from '../../common/core/RotationRules.js';
import { resolveUnitSnapStep } from '../../common/core/UnitSnapRules.js';

/*
 * 置き場所の理由と式の要点。
 * パーツの `CharacterPartTransformRules` と同じ考え方の、状態を持たない計算（`node --test` で確かめる）。
 * アンカーの形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`、パーツの形の持ち主は `CharacterPart`（表の都合でこのファイルは型参照せず、読む項目だけを各関数に書く）。
 * 保存するのは親と親からの相対の値だけ。操作はキャラ全体の値（画面の上の位置・向き）で行い、`CharacterAnchorRules` の口（`resolveCharacterAnchorPose`・`toCharacterAnchorRelativePose`）で相対の値へ戻す。
 * パーツの変換の式・向きから角度への換算（`atan2`）はここへ書き写さない（`CharacterAnchorRules` の口を呼ぶ）。
 * 動かす・矢印キー・欄は親を変えない。向きは位置によらないので、動かすときの相対の角度は前のまま。回すときの位置は前のまま。
 * 付け直すときだけ親を変え、キャラ全体の位置・向きを保つ相対の値を求める（往復で画面の上の位置と向きは変わらない）。
 * 親の変換が逆にできない（倍率0など）ときは `null` を返し、呼ぶ側は前の値のままにする。
 */

/**
 * 相対の値（親は変えない）。
 * @typedef {Object} CharacterAnchorValues
 * @property {number} x 親からの相対の位置x
 * @property {number} y 親からの相対の位置y
 * @property {number} angle 親からの相対の角度（度）
 */

/**
 * 相対の位置・角度の `-0` を0にした新しい値を返す。
 * @param {{x: number, y: number, angle: number}} relative 相対の位置・角度
 * @returns {CharacterAnchorValues} `-0` を0にした値
 */
function cleanValues(relative) {
    return { x: relative.x + 0, y: relative.y + 0, angle: relative.angle + 0 };
}

/**
 * 引いて動かした後の相対の値を求める。
 * 押した位置からの移動量を `resolvePartMoveDelta`（パーツを引くときと同じ関数。`Shift` で横・縦・斜め45°、基準点＝押した時点のアンカーのキャラ全体の位置を刻みの目に乗せる丸め、`Ctrl` で丸めない）で動かす量にし、
 * 押した時点のキャラ全体の位置に足して、親の相対の位置へ戻す。親は変えず、相対の角度は前のまま。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`・`CharacterPart`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {{parentId: string|null, x: number, y: number, angle: number}} args.anchor 押した時点のアンカー
 * @param {Array<{id: string, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} args.parts パーツの並び
 * @param {{x: number, y: number}} args.pressWorld 押した位置（キャラクターの座標）
 * @param {{x: number, y: number}} args.pointer 今の位置（キャラクターの座標）
 * @param {boolean} args.constrained `Shift` で向きを限定するか
 * @param {number|null} args.activeStep 今効いているスナップの刻み（`null`＝OFF）
 * @param {boolean} args.ctrl `Ctrl` を押しているか（真なら丸めない）
 * @returns {CharacterAnchorValues|null} 後の相対の値。親の変換が逆にできなければ `null`
 */
export function resolveCharacterAnchorMoveDrag({ anchor, parts, pressWorld, pointer, constrained, activeStep, ctrl }) {
    const world = resolveCharacterAnchorPose(anchor, parts);
    const delta = resolvePartMoveDelta({
        delta: { dx: pointer.x - pressWorld.x, dy: pointer.y - pressWorld.y },
        constrained,
        reference: { x: world.x, y: world.y },
        step: resolveUnitSnapStep(activeStep, ctrl),
    });
    const relative = toCharacterAnchorRelativePose(findCharacterAnchorParentPart(parts, anchor.parentId), {
        x: world.x + delta.dx,
        y: world.y + delta.dy,
        angle: world.angle,
    });
    if (!relative) {
        return null;
    }
    return { x: relative.x + 0, y: relative.y + 0, angle: anchor.angle };
}

/**
 * 矢印キー・複製のずらしの後の相対の値を求める。キャラ全体の位置に `delta` を足す（丸めない）。親は変えず、相対の角度は前のまま。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`・`CharacterPart`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {{parentId: string|null, x: number, y: number, angle: number}} args.anchor アンカー
 * @param {Array<{id: string, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} args.parts パーツの並び
 * @param {{dx: number, dy: number}} args.delta キャラ全体でのずらす量
 * @returns {CharacterAnchorValues|null} 後の相対の値。親の変換が逆にできなければ `null`
 */
export function resolveCharacterAnchorOffset({ anchor, parts, delta }) {
    const world = resolveCharacterAnchorPose(anchor, parts);
    const relative = toCharacterAnchorRelativePose(findCharacterAnchorParentPart(parts, anchor.parentId), {
        x: world.x + delta.dx,
        y: world.y + delta.dy,
        angle: world.angle,
    });
    if (!relative) {
        return null;
    }
    return { x: relative.x + 0, y: relative.y + 0, angle: anchor.angle };
}

/**
 * 矢印の先を引いて回した後の相対の値を求める。アンカーのキャラ全体の位置からカーソルへ向かう向きを角度にする（矢印がカーソルの方を向く。押した位置は使わない）。
 * `snapToStep`（`Shift`）ならキャラ全体の角度を15°（`RotationRules` の刻み）の倍数にする。位置は前のまま、親は変えない。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`・`CharacterPart`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {{parentId: string|null, x: number, y: number, angle: number}} args.anchor 押した時点のアンカー
 * @param {Array<{id: string, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} args.parts パーツの並び
 * @param {{x: number, y: number}} args.pointer 今の位置（キャラクターの座標）
 * @param {boolean} args.snapToStep 15°の倍数にそろえるか
 * @returns {CharacterAnchorValues|null} 後の相対の値。カーソルがアンカーの位置と重なる・親の変換が逆にできないときは `null`
 */
export function resolveCharacterAnchorRotationDrag({ anchor, parts, pointer, snapToStep }) {
    const world = resolveCharacterAnchorPose(anchor, parts);
    const vector = { x: pointer.x - world.x, y: pointer.y - world.y };
    if (vector.x === 0 && vector.y === 0) {
        return null;
    }
    let angle = toCharacterAnchorAngle(vector);
    if (snapToStep) {
        const step = Math.round((ROTATION_SNAP_STEP * 180) / Math.PI);
        angle = normalizePartRotation(step * Math.round(angle / step));
    }
    const relative = toCharacterAnchorRelativePose(findCharacterAnchorParentPart(parts, anchor.parentId), {
        x: world.x,
        y: world.y,
        angle,
    });
    if (!relative) {
        return null;
    }
    return { x: anchor.x, y: anchor.y, angle: relative.angle + 0 };
}

/**
 * 親のリンクの端を引いて離した所から、付け直しの親と相対の値を求める。
 * 離した所の親：`findPartAt`（`isSelected` を渡さない＝絵がある一番手前。隠したパーツは当たらない）に当たればそのパーツ。当たらず、原点までの画面の上の距離が `PART_ORIGIN_SNAP_PX` 以下なら原点。どちらでもなければ付け直さない。
 * 新しい親が今の親（見つからない親は原点）と同じなら付け直さない。
 * 付け直しではキャラ全体の位置・向きを保つ相対の値を求める（画面の上の位置と向きは変わらない）。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`・`CharacterPart`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {{parentId: string|null, x: number, y: number, angle: number}} args.anchor アンカー
 * @param {Array<{id: string, canvasId: string, canvasName: string, visible: boolean, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} args.parts パーツの並び（後ろほど手前）
 * @param {function(string): import('./CanvasArtRules.js').CanvasArt} args.resolveArt キャンバスの識別子から絵の控えを引く
 * @param {{x: number, y: number}} args.point 離した所（キャラクターの座標）
 * @param {number} args.viewScale 表示倍率（正の数）
 * @param {number} args.tolerancePx 当たりの許容誤差（画面上のpx）
 * @returns {import('./CharacterAnchorRules.js').CharacterAnchorPlacement|null} 新しい親と相対の値。付け直さないときは `null`
 */
export function resolveCharacterAnchorRelink({ anchor, parts, resolveArt, point, viewScale, tolerancePx }) {
    const currentParent = findCharacterAnchorParentPart(parts, anchor.parentId);
    const hit = findPartAt({ parts, resolveArt, point, viewScale, tolerancePx });
    let nextParent = null;
    if (hit) {
        nextParent = findCharacterAnchorParentPart(parts, hit.partId);
    } else if (Math.hypot(point.x, point.y) * viewScale > PART_ORIGIN_SNAP_PX) {
        return null;
    }
    const currentId = currentParent ? currentParent.id : null;
    const nextId = nextParent ? nextParent.id : null;
    if (nextId === currentId) {
        return null;
    }
    const world = resolveCharacterAnchorPose(anchor, parts);
    const relative = toCharacterAnchorRelativePose(nextParent, world);
    if (!relative) {
        return null;
    }
    return { parentId: nextId, ...cleanValues(relative) };
}
