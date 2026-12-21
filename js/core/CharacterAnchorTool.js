/**
 * 責務: アンカーのツールの押下を、置く値の計算（`CharacterAnchorRules`）と置く手順（注入の`placeCharacterAnchor`）へつなぐ。
 * 判定・計算は規則に任せ、中身・履歴・DOMを知らない。状態は注入の依存だけ。
 */

import { resolveCharacterAnchorPlacement } from './CharacterAnchorRules.js';

/**
 * アンカーのツールの押下の処理の部品。押した所（キャラクターの座標）から、親と相対の値を規則で求めて、置く手順へ渡す。
 * 位置の丸め・親の決まり・相対の値の求め方は`resolveCharacterAnchorPlacement`が持つ（ここへ写さない）。
 * 識別子・名前・中身への書き込み・履歴は`placeCharacterAnchor`の側（`CharacterAnchorEditor`）。
 */
export class CharacterAnchorTool {
    /** @type {() => Array<Object>} */
    #getParts;

    /** @type {{isSelected: (id: string) => boolean}} */
    #selection;

    /** @type {((canvasId: string) => import('./CanvasArtRules.js').CanvasArt)|null} */
    #resolveArt;

    /** @type {() => (number|null)} */
    #getUnitSnapStep;

    /** @type {number} */
    #hitTolerancePx;

    /** @type {() => (Object|null)} */
    #getSelectedCharacterAnchor;

    /** @type {(placement: import('./CharacterAnchorRules.js').CharacterAnchorPlacement) => boolean} */
    #placeCharacterAnchor;

    /**
     * @param {Object} deps 注入の依存
     * @param {() => Array<Object>} deps.getParts 今のパーツの並び（`CharacterPartEditor.getParts`。後ろほど手前）。形の持ち主は`io/CharacterSerializer`の`CharacterPart`（表の都合で型参照しない）
     * @param {{isSelected: (id: string) => boolean}} deps.selection パーツの選択（`isSelected`だけを使う）
     * @param {(canvasId: string) => import('./CanvasArtRules.js').CanvasArt} [deps.resolveArt] キャンバスの識別子から絵の控えを引く（無ければ`placeAt`は何もしない）
     * @param {() => (number|null)} [deps.getUnitSnapStep] 今効いているスナップの刻みの照会（`null`＝丸めない）
     * @param {number} [deps.hitTolerancePx] パーツの当たりの許容誤差（画面上のpx）
     * @param {() => (Object|null)} [deps.getSelectedCharacterAnchor] 選んでいるアンカーの照会（`CharacterAnchorEditor.getSelectedCharacterAnchor`。省くと選んでいない扱い）。あれば親はそのアンカーの親になる
     * @param {(placement: import('./CharacterAnchorRules.js').CharacterAnchorPlacement) => boolean} deps.placeCharacterAnchor 置く口（`CharacterAnchorEditor.placeCharacterAnchor`）
     */
    constructor({ getParts, selection, resolveArt, getUnitSnapStep, hitTolerancePx, getSelectedCharacterAnchor, placeCharacterAnchor }) {
        this.#getParts = getParts;
        this.#selection = selection;
        this.#resolveArt = typeof resolveArt === 'function' ? resolveArt : null;
        this.#getUnitSnapStep = typeof getUnitSnapStep === 'function' ? getUnitSnapStep : () => null;
        this.#hitTolerancePx = Number.isFinite(hitTolerancePx) ? hitTolerancePx : 0;
        this.#getSelectedCharacterAnchor = typeof getSelectedCharacterAnchor === 'function' ? getSelectedCharacterAnchor : () => null;
        this.#placeCharacterAnchor = placeCharacterAnchor;
    }

    /**
     * 押した所にアンカーを置く。`resolveCharacterAnchorPlacement`の結果をそのまま`placeCharacterAnchor`へ渡す。置いたアンカーを選ぶのは手順の側（`placeCharacterAnchor`）で、ここでは選択を変えない。
     * @param {Object} press 押下
     * @param {{x: number, y: number}} press.world 押した所（キャラクターの座標）
     * @param {number} press.viewScale 表示倍率（正の数）
     * @param {boolean} press.ctrl `Ctrl`を押しているか（位置の丸めを止める）
     * @returns {boolean} 置いたか（`resolveArt`が無い・置けなかったときは`false`）
     */
    placeAt({ world, viewScale, ctrl }) {
        if (this.#resolveArt === null) {
            return false;
        }
        const placement = resolveCharacterAnchorPlacement({
            parts: this.#getParts(),
            isSelected: (id) => this.#selection.isSelected(id),
            resolveArt: this.#resolveArt,
            world,
            viewScale,
            activeStep: this.#getUnitSnapStep(),
            ctrl,
            tolerancePx: this.#hitTolerancePx,
            selectedCharacterAnchor: this.#getSelectedCharacterAnchor(),
        });
        return this.#placeCharacterAnchor(placement) === true;
    }
}
