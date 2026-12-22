/**
 * 責務: キャラクターエディタの選択のツールの押下の結果（アンカーの当たりとパーツの間の順を含む）・引いて動かす量・画面で選べるパーツ／選んでいるパーツの取り出しを、状態を持たない関数として提供する。
 * import は `MoveDirectionRules`・`UnitSnapRules` だけ。DOM を知らない。
 */
import { constrainMoveDirection } from '../../common/core/MoveDirectionRules.js';
import { roundMoveDeltaAtReferenceToUnit } from '../../common/core/UnitSnapRules.js';

/**
 * 選択のツールでの左の押下の結果を決める。結果の形は `PressActionRules.resolvePressAction` と同じ
 * （`{type: 'scaleSelection'}`・`{type: 'rotateSelection'}`・`{type: 'moveSelection'}`・`{type: 'marquee'}`・`null`）で、カーソルの規則へそのまま渡せる。
 * 判定の順（上が優先）：
 * - 変形の外枠のハンドルに当たっている（`frameHit.handle`）：`{type: 'scaleSelection', handle}`（パーツの本体・空いている所より優先。`hit`・`isSelected` は見ない）。
 * - 回転の範囲に当たっている（`frameHit.corner`）：`{type: 'rotateSelection', corner}`（外枠のハンドルの次。本体より優先）。
 * - それ以外は次のとおり（`frameHit` を省いた・どちらも `null` のときも同じ）。
 * - 何にも当たっていない（`hit` が `null`）：`{type: 'marquee'}`。
 * - 選んでいるパーツ：`{type: 'moveSelection', selects: false}`（選択はそのままで動かす）。
 * - 選んでいないパーツ・`additive`（`Shift`）が偽：`{type: 'moveSelection', selects: true}`（押した時点でそれだけを選んで動かす）。
 * - 選んでいないパーツ・`additive` が真：`null`（何も始めない。離した後の click で足す）。
 * ベクターエディタとの違い：`resolvePressAction` は選んでいない図形の本体で `null` を返し、先に click で選ばせる。
 * パーツは「選んでいないパーツを引くと、それを選んで動く」ので、`Shift` なしなら押した時点で選んで動かす。
 * 外枠の当たり（`frameHit`）は `CharacterPartTransformRules.hitTestPartTransformFrame` の結果をそのまま受ける（ここでは import しない）。
 * @param {{partId: string}|null} hit 押した位置に当たったパーツ（無ければ `null`）
 * @param {boolean} isSelected 当たったパーツを選んでいるか
 * @param {boolean} additive `Shift` を押しているか
 * @param {{handle: (string|null), corner: (string|null)}|null} [frameHit] 変形の外枠の当たり（省く・`null` なら外枠に当たっていない）
 * @returns {{type: 'scaleSelection', handle: string}|{type: 'rotateSelection', corner: string}|{type: 'moveSelection', selects: boolean}|{type: 'marquee'}|null}
 */
export function resolvePartPressAction(hit, isSelected, additive, frameHit = null) {
    if (frameHit) {
        if (typeof frameHit.handle === 'string' && frameHit.handle !== '') {
            return { type: 'scaleSelection', handle: frameHit.handle };
        }
        if (typeof frameHit.corner === 'string' && frameHit.corner !== '') {
            return { type: 'rotateSelection', corner: frameHit.corner };
        }
    }
    if (hit === null || hit === undefined) {
        return { type: 'marquee' };
    }
    if (isSelected) {
        return { type: 'moveSelection', selects: false };
    }
    if (additive) {
        return null;
    }
    return { type: 'moveSelection', selects: true };
}

/**
 * 選択のツールでの左の押下の結果を、アンカーとパーツの間の順で決める。
 * 判定の順（上が優先）：
 * - アンカーの当たりがある（`characterAnchorHit` が `null` でない）：`{type: 'characterAnchor', characterAnchorHit}`。
 *   外枠のハンドル・回転の範囲・パーツの本体・空いている所・`Shift` のどれと重なっても見ない（`hit`・`isSelected`・`additive`・`frameHit` を使わない）。
 * - ない：`resolvePartPressAction(hit, isSelected, additive, frameHit)` の結果をそのまま返す（パーツの側の順はそこが持つ）。
 * アンカーを先にする理由：アンカーの印・矢印の先・親のリンクの端は小さく、パーツの外枠や本体の上に重なって置かれるので、
 * 先に調べないとパーツに隠れて選べない・掴めない（アンカーはパーツより手前の操作の対象）。
 * アンカーの当たりは `CharacterAnchorHitRules.hitTestCharacterAnchors` の結果をそのまま受ける（ここでは import しない）。外枠の当たりと同じ形。
 * アンカーの中の順（矢印の先 → 親のリンクの端 → 印）は `hitTestCharacterAnchors` が持つ。
 * @param {Object} args 引数
 * @param {{kind: string, characterAnchorId: string}|null} args.characterAnchorHit アンカーの当たり（`hitTestCharacterAnchors` の結果。当たらなければ `null`）
 * @param {{partId: string}|null} args.hit 押した位置に当たったパーツ（無ければ `null`）
 * @param {boolean} args.isSelected 当たったパーツを選んでいるか
 * @param {boolean} args.additive `Shift` を押しているか
 * @param {{handle: (string|null), corner: (string|null)}|null} [args.frameHit] 変形の外枠の当たり（省く・`null` なら外枠に当たっていない）
 * @returns {{type: 'characterAnchor', characterAnchorHit: {kind: string, characterAnchorId: string}}|ReturnType<typeof resolvePartPressAction>}
 */
export function resolveCharacterSelectPressAction({ characterAnchorHit, hit, isSelected, additive, frameHit = null }) {
    if (characterAnchorHit !== null && characterAnchorHit !== undefined) {
        return { type: 'characterAnchor', characterAnchorHit };
    }
    return resolvePartPressAction(hit, isSelected, additive, frameHit);
}

/**
 * パーツを引くときの、押した位置からの移動量を、動かす量へ直す。
 * 押した位置からの移動量を加工する唯一の所（向きの限定 → 基準点を刻みの目に乗せる丸め。式は既存の関数を呼ぶだけで書き写さない）。
 * 基準点 `reference` は押したパーツの位置（元のキャンバスの原点を置いた座標）。
 * まとめて動かすときも、この1つの移動量を全部のパーツに足すので位置関係は変わらない。
 * アンカーを引くときも同じ決まりでこの関数を呼ぶ（`CharacterAnchorTransformRules`）。
 * @param {Object} args 引数
 * @param {{dx: number, dy: number}} args.delta 押した位置からの移動量
 * @param {boolean} args.constrained `Shift` で横・縦・斜め45°に限定するか
 * @param {{x: number, y: number}|null} args.reference 押したパーツの位置
 * @param {number|null} args.step 刻み（`resolveUnitSnapStep` の結果。`null` なら丸めない）
 * @returns {{dx: number, dy: number}} 動かす量（新しいオブジェクト）
 */
export function resolvePartMoveDelta({ delta, constrained, reference, step }) {
    const d = constrained ? constrainMoveDirection(delta.dx, delta.dy) : delta;
    return roundMoveDeltaAtReferenceToUnit(reference, d, constrained, step);
}

/**
 * 画面で選べるパーツ（表示している物）の識別子を、並びの順で返す。すべて選択・選択の反転が使う。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @param {Array<{id: string, visible: boolean}>} parts パーツの並び
 * @returns {string[]}
 */
export function listCanvasSelectablePartIds(parts) {
    return parts.filter((part) => part.visible).map((part) => part.id);
}

/**
 * 選んでいるパーツを並びの順で返す。隠した物も含む（描く側・外枠の和が表示しない物を飛ばす）。
 * 形の持ち主は `io/CharacterSerializer` の `CharacterPart`（表の都合で型参照しない）。
 * @template {{id: string}} T
 * @param {T[]} parts パーツの並び
 * @param {function(string): boolean} isSelected 識別子を選んでいるか
 * @returns {T[]}
 */
export function pickSelectedParts(parts, isSelected) {
    return parts.filter((part) => isSelected(part.id));
}
