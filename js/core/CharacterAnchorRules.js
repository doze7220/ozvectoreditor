/**
 * 責務: キャラクターのアンカーの親からの相対の値とキャラ全体の位置・角度の行き来、角度と向きの換算、置くときの親と置く値、描く印の位置と親のリンクの先、親のパーツを消したときの付け替えを、状態を持たない関数として求める。
 * DOM・保存先・履歴を知らない（パーツの並びと絵の控えの引き方を渡せば答えが出る）。
 */
import {
    toPartWorldPoint,
    toPartLocalPoint,
    toPartWorldVector,
    toPartLocalVector,
    rotatePointByDegrees,
    findPartAt,
    resolvePartDropPoint,
} from './CharacterPartRules.js';
import { normalizePartRotation } from './CharacterPartValueRules.js';
import { pickSelectedParts } from './CharacterPartSelectRules.js';

/*
 * 置き場所の理由と式の要点。
 * アンカーの形（`id`・`name`・`parentId`・`x`・`y`・`angle`）の持ち主は `io/CharacterSerializer` の `CharacterAnchor`（表の都合でこのファイルは型参照せず、読む項目だけを各関数に書く）。
 * 中身に保存するのは親（パーツか原点）と親からの相対の値（位置 `x`・`y`・角度 `angle`）だけで、キャラ全体の位置・角度は保存せず、ここでいつも親の今の値から求める。
 * 角度は度。画面で時計回りが正（y が下向きの座標なので、数学の回転のままで時計回り）。0度は右（+x）向き。-180より大きく180以下。
 * 親がパーツのとき、相対の値は親のパーツの元のキャンバスの座標と向き。キャラ全体へは `CharacterPartRules` の口（`toPartWorldPoint`・`toPartWorldVector`。どちらも `computePartTransform` の結果を通る）で写す。
 * パーツの変換の式（`a`〜`f`）はここへ書き写さず、読まない。
 * 向きは、角度から `toCharacterAnchorDirection`（単位ベクトル）→ 変換で写す → `atan2` で角度へ、の順で行き来する。向きは線形の部分だけで写るので、位置を足さない。
 * 左右反転（横の倍率が負）では向きも鏡写しになる（右向き0度は、回っていなければ180度＝左向きになる）。縦横で倍率が違うと、向きもパーツの絵と同じく傾く（例：横2倍・縦1倍で45度は約26.565度）。
 * 逆（キャラ全体の値から相対の値）は逆の変換の線形の部分で戻す。往復すると位置は元に戻り、向きは正の数を掛けた同じ向きに戻るので角度も元に戻る。
 * 親のパーツを消すときは、消す前の並びでキャラ全体の位置・角度を求め、原点の子の相対の値にする。原点の子の求め方は値をそのまま返す（角度はそろえるだけ）ので、消した後も画面の上の位置と向きは同じ数になる。
 * 次の作業の選ぶ・動かす・数値の欄・書き出しも、キャラ全体の値の求め方・相対の値への戻し方はここの口（`toCharacterAnchorWorldPose`・`toCharacterAnchorRelativePose`・`resolveCharacterAnchorPose`）を使う。
 * 使われる側（`CharacterPartRules`・`CharacterPartValueRules`・`CharacterPartSelectRules`）はこのファイルを import しない（一方向）。
 */

/**
 * 位置と角度。
 * @typedef {Object} CharacterAnchorPose
 * @property {number} x 位置x
 * @property {number} y 位置y
 * @property {number} angle 角度（度。時計回りが正。-180より大きく180以下）
 */

/**
 * 親からの相対の値（保存する値）。親が原点のときの相対の値はキャラ全体の値と同じ。
 * @typedef {Object} CharacterAnchorPlacement
 * @property {string|null} parentId 親のパーツの識別子。原点なら `null`
 * @property {number} x 親からの相対の位置x
 * @property {number} y 親からの相対の位置y
 * @property {number} angle 親からの相対の角度（度）
 */

/**
 * 描く印。キャラ全体の値と、親のリンクの先。
 * @typedef {Object} CharacterAnchorMark
 * @property {string} id アンカーの識別子
 * @property {number} x キャラ全体の位置x
 * @property {number} y キャラ全体の位置y
 * @property {number} angle キャラ全体の角度（度）
 * @property {number} linkX 親のリンクの先x（親がパーツならそのパーツの置いた点（元のキャンバスの原点）、原点なら0）
 * @property {number} linkY 親のリンクの先y
 */

/**
 * ベクトルを角度（度。時計回りが正。-180より大きく180以下）にする。角度と向きの換算で向きから角度へ戻す所はここだけ
 * （矢印の先を引いて回すときの、カーソルの方向から角度への換算も `CharacterAnchorTransformRules` がこの口を呼ぶ）。
 * @param {{x: number, y: number}} vector ベクトル
 * @returns {number} 角度（度）
 */
export function toCharacterAnchorAngle(vector) {
    return normalizePartRotation((Math.atan2(vector.y, vector.x) * 180) / Math.PI);
}

/**
 * 角度（度）から向きの単位ベクトルを求める（角度と向きの換算で角度から向きへ行く所はここだけ。描く側も使う）。
 * 0度は右(1, 0)、90度は下(0, 1)（時計回りが正）。90°の倍数ではちょうどの値。
 * @param {number} angle 角度（度）
 * @returns {{x: number, y: number}} 単位ベクトル（新しいオブジェクト）
 */
export function toCharacterAnchorDirection(angle) {
    return rotatePointByDegrees({ x: 1, y: 0 }, angle);
}

/**
 * 親からの相対の位置・角度から、キャラ全体の位置・角度を求める。
 * 親がパーツなら位置は `toPartWorldPoint`、向きは `toPartWorldVector`（位置を足さない）で写して角度にする。反転は向きも鏡写し、縦横で違う倍率は向きも絵と同じく傾く。
 * 親が `null`（原点）なら位置はそのまま、角度は範囲へそろえるだけ。
 * 次の作業の選ぶ・動かす・数値の欄・書き出しが使う口。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {{x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}|null} parent 親のパーツ。原点なら `null`
 * @param {CharacterAnchorPose} relative 親からの相対の位置・角度
 * @returns {CharacterAnchorPose} キャラ全体の位置・角度（新しいオブジェクト）
 */
export function toCharacterAnchorWorldPose(parent, relative) {
    if (!parent) {
        return { x: relative.x, y: relative.y, angle: normalizePartRotation(relative.angle) };
    }
    const point = toPartWorldPoint(parent, { x: relative.x, y: relative.y });
    const vector = toPartWorldVector(parent, toCharacterAnchorDirection(relative.angle));
    return { x: point.x, y: point.y, angle: toCharacterAnchorAngle(vector) };
}

/**
 * キャラ全体の位置・角度から、親からの相対の位置・角度を求める（`toCharacterAnchorWorldPose` の逆）。
 * 親がパーツなら位置は `toPartLocalPoint`、向きは `toPartLocalVector` で戻して角度にする（往復すると位置も角度も元に戻る）。
 * 親が `null`（原点）なら位置はそのまま、角度は範囲へそろえるだけ。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {{x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}|null} parent 親のパーツ。原点なら `null`
 * @param {CharacterAnchorPose} world キャラ全体の位置・角度
 * @returns {CharacterAnchorPose|null} 相対の位置・角度（新しいオブジェクト）。親の変換が逆にできなければ `null`
 */
export function toCharacterAnchorRelativePose(parent, world) {
    if (!parent) {
        return { x: world.x, y: world.y, angle: normalizePartRotation(world.angle) };
    }
    const point = toPartLocalPoint(parent, { x: world.x, y: world.y });
    const vector = toPartLocalVector(parent, toCharacterAnchorDirection(world.angle));
    if (!point || !vector) {
        return null;
    }
    return { x: point.x, y: point.y, angle: toCharacterAnchorAngle(vector) };
}

/**
 * 親の識別子からパーツを引く。`parentId` が `null`・`undefined`・今のパーツに無いときは `null`（原点の扱い）。
 * 「親が今のパーツに無いアンカーは原点の子として扱う」の判定はここだけ。一覧・置く・選ぶ・付け直す・欄・複製はこれを呼ぶ。書き出しも使える形（状態を持たない・export）
 * （記録の読み取り `io/CharacterSerializer` の `parentId` の直しは読み取りの決まりで別）。
 * @param {Array<{id: string}>} parts パーツの並び
 * @param {string|null|undefined} parentId 親の識別子
 * @returns {Object|null} 親のパーツ。原点なら `null`
 */
export function findCharacterAnchorParentPart(parts, parentId) {
    if (parentId === null || parentId === undefined) {
        return null;
    }
    return parts.find((part) => part.id === parentId) ?? null;
}

/**
 * アンカー1件のキャラ全体の位置・角度を求める。`parentId` のパーツを `parts` から引いて `toCharacterAnchorWorldPose` へ渡す（見つからなければ原点の子として扱う）。
 * 描く・選ぶ・動かす・書き出すが、アンカーのキャラ全体の値を求める口。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`・`CharacterPart`（表の都合で型参照しない）。
 * @param {{parentId: string|null, x: number, y: number, angle: number}} anchor アンカー
 * @param {Array<{id: string, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} parts パーツの並び（引く間の並びを渡せば、引く間の値で求まる）
 * @returns {CharacterAnchorPose} キャラ全体の位置・角度
 */
export function resolveCharacterAnchorPose(anchor, parts) {
    return toCharacterAnchorWorldPose(findCharacterAnchorParentPart(parts, anchor.parentId), anchor);
}

/**
 * 描く印の並びを求める。アンカーの並びの順。隠したパーツに付けたアンカーも入れる。
 * 親のリンクの先は、親がパーツならそのパーツの元のキャンバスの原点（置いた点）をキャラクターの座標へ写した点、親が原点なら(0, 0)。
 * 親のリンクの端を引いている間は、`characterAnchorLinkDrag` のアンカーの親のリンクの先を、その点（カーソルの位置）にする（`linkX`・`linkY` だけ。印の位置・角度は変えない）。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`・`CharacterPart`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {Array<{id: string, parentId: string|null, x: number, y: number, angle: number}>} args.anchors アンカーの並び
 * @param {Array<{id: string, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} args.parts パーツの並び
 * @param {{characterAnchorId: string, x: number, y: number}|null} [args.characterAnchorLinkDrag] 親のリンクの端を引いている間の点（省く・`null` なら引いていない）
 * @returns {CharacterAnchorMark[]} 印の並び（新しい配列）
 */
export function listCharacterAnchorMarks({ anchors, parts, characterAnchorLinkDrag = null }) {
    return anchors.map((anchor) => {
        const parent = findCharacterAnchorParentPart(parts, anchor.parentId);
        const pose = toCharacterAnchorWorldPose(parent, anchor);
        const link = parent ? toPartWorldPoint(parent, { x: 0, y: 0 }) : { x: 0, y: 0 };
        if (characterAnchorLinkDrag && characterAnchorLinkDrag.characterAnchorId === anchor.id) {
            return { id: anchor.id, x: pose.x, y: pose.y, angle: pose.angle, linkX: characterAnchorLinkDrag.x, linkY: characterAnchorLinkDrag.y };
        }
        return { id: anchor.id, x: pose.x, y: pose.y, angle: pose.angle, linkX: link.x, linkY: link.y };
    });
}

/**
 * 置くときの親を決める。優先は、選んでいるアンカー → 選んでいるパーツ → 原点（パーツとアンカーは同時に選ばれないので順は1つに決まる）。
 * 選んでいるアンカーがあれば、その親（`findCharacterAnchorParentPart`。親が今のパーツに無ければ原点＝`null`）を親にし、選んでいるパーツは見ない。
 * 選んでいるアンカーが無ければ、選んでいるパーツ（隠したもの・絵が無いものも含む）を並びの順に取り出し、
 * 0枚なら原点（`null`）、1枚ならそのパーツ、2枚以上なら選んでいるパーツの中だけを `findPartAt` で手前から調べ（クリックした所に絵があるもののうち一番手前）、当たればそのパーツ、当たらなければ選んでいるパーツのうち一番手前（並びの最後）。
 * 表示しているパーツだけが当たり、`empty`・`missing` は印の四角で当たる（画面の選択の当たりの決まりのまま）。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {Array<{id: string, canvasId: string, canvasName: string, visible: boolean, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} args.parts パーツの並び（後ろほど手前）
 * @param {function(string): boolean} args.isSelected パーツの識別子が選ばれているかの照会
 * @param {function(string): import('./CanvasArtRules.js').CanvasArt} args.resolveArt キャンバスの識別子から絵の控えを引く
 * @param {{x: number, y: number}} args.point クリックした所（丸める前のキャラクターの座標）
 * @param {number} args.viewScale 表示倍率（正の数）
 * @param {number} args.tolerancePx 当たりの許容誤差（画面上のpx）
 * @param {{parentId: (string|null)}|null} [args.selectedCharacterAnchor] 選んでいるアンカー（省くと `null`＝選んでいない）
 * @returns {Object|null} 親のパーツ（`parts` の要素そのもの）。原点なら `null`
 */
export function resolveCharacterAnchorParent({ parts, isSelected, resolveArt, point, viewScale, tolerancePx, selectedCharacterAnchor = null }) {
    if (selectedCharacterAnchor !== null && selectedCharacterAnchor !== undefined) {
        return findCharacterAnchorParentPart(parts, selectedCharacterAnchor.parentId);
    }
    const selected = pickSelectedParts(parts, isSelected);
    if (selected.length === 0) {
        return null;
    }
    if (selected.length === 1) {
        return selected[0];
    }
    const hit = findPartAt({ parts: selected, resolveArt, point, viewScale, tolerancePx });
    return (hit && selected.find((part) => part.id === hit.partId)) || selected[selected.length - 1];
}

/**
 * 置くときの親と相対の値を求める。位置は `resolvePartDropPoint`（パーツを置くときと同じ決まり。スナップの刻み・`Ctrl` で丸めない・原点の近くでは原点）で丸め、
 * 親を `resolveCharacterAnchorParent` で決め（丸める前の点で当てる）、角度0（キャラ全体で右向き）から `toCharacterAnchorRelativePose` で相対の値にする。
 * 親の変換が逆にできなければ原点の子（キャラ全体の値をそのまま相対の値）にする。名前・識別子はここで付けない（置く手順が付ける）。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {Array<{id: string, canvasId: string, canvasName: string, visible: boolean, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} args.parts パーツの並び（後ろほど手前）
 * @param {function(string): boolean} args.isSelected パーツの識別子が選ばれているかの照会
 * @param {function(string): import('./CanvasArtRules.js').CanvasArt} args.resolveArt キャンバスの識別子から絵の控えを引く
 * @param {{x: number, y: number}} args.world クリックした所（キャラクターの座標）
 * @param {number} args.viewScale 表示倍率（正の数）
 * @param {number|null} args.activeStep 今効いているスナップの刻み（`null`＝OFF）
 * @param {boolean} args.ctrl `Ctrl` を押しているか
 * @param {number} args.tolerancePx 当たりの許容誤差（画面上のpx）
 * @param {{parentId: (string|null)}|null} [args.selectedCharacterAnchor] 選んでいるアンカー（省くと `null`。あれば親はその親になる）
 * @returns {CharacterAnchorPlacement} 親と相対の値
 */
export function resolveCharacterAnchorPlacement({ parts, isSelected, resolveArt, world, viewScale, activeStep, ctrl, tolerancePx, selectedCharacterAnchor = null }) {
    const point = resolvePartDropPoint({ world, viewScale, activeStep, ctrl });
    const parent = resolveCharacterAnchorParent({ parts, isSelected, resolveArt, point: world, viewScale, tolerancePx, selectedCharacterAnchor });
    const relative = toCharacterAnchorRelativePose(parent, { x: point.x, y: point.y, angle: 0 });
    if (!parent || !relative) {
        return { parentId: null, x: point.x, y: point.y, angle: 0 };
    }
    return { parentId: parent.id, x: relative.x, y: relative.y, angle: relative.angle };
}

/**
 * 親のパーツを消すときの付け替えを求める。`removedIds` のパーツを親に持つアンカーを、消す前の `parts` でキャラ全体の位置・角度を求め、原点の子（`parentId: null`・相対の値＝キャラ全体の値）にする。
 * 識別子・名前・知らないキーはそのまま。付け替えた後の `resolveCharacterAnchorPose` は消す前と同じ数になる。
 * 並びは、付け替えないアンカーを元の順のまま前に、付け替えたアンカーを元の順のまま後ろに置く（一覧の原点のアンカーの行の一番下）。
 * 引数を書き換えない。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterAnchor`・`CharacterPart`（表の都合で型参照しない）。
 * @param {Object} args
 * @param {Array<{id: string, x: number, y: number, rotation: number, scaleX: number, scaleY: number, flipX: boolean, flipY: boolean}>} args.parts 消す前のパーツの並び
 * @param {Array<{id: string, parentId: string|null, x: number, y: number, angle: number}>} args.anchors アンカーの並び
 * @param {string[]} args.removedIds 消すパーツの識別子
 * @returns {Array<Object>|null} 付け替えた後のアンカーの並び（新しい配列）。付け替えるアンカーが無ければ `null`
 */
export function releaseCharacterAnchors({ parts, anchors, removedIds }) {
    const removed = new Set(removedIds);
    const kept = [];
    const released = [];
    for (const anchor of anchors) {
        if (anchor.parentId === null || anchor.parentId === undefined || !removed.has(anchor.parentId)) {
            kept.push(anchor);
            continue;
        }
        const pose = resolveCharacterAnchorPose(anchor, parts);
        released.push({ ...anchor, parentId: null, x: pose.x, y: pose.y, angle: pose.angle });
    }
    return released.length === 0 ? null : [...kept, ...released];
}
