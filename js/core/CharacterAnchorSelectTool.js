/**
 * 責務: 選択のツールでのアンカーの押下・引く操作（当たり・押した時点の控え・追従・離す・中断・カーソルの材料・親のリンクを引く間の点）を、規則と手順（注入）へつなぐ。
 * 判定・計算は `CharacterAnchorHitRules`・`CharacterAnchorTransformRules`・`CharacterAnchorRules` に任せ、中身・履歴・DOMを知らない。状態は注入の依存と引く間の控えだけ。
 */

import { listCharacterAnchorMarks, resolveCharacterAnchorPose } from './CharacterAnchorRules.js';
import { hitTestCharacterAnchors, CHARACTER_ANCHOR_HIT_KIND } from './CharacterAnchorHitRules.js';
import {
    resolveCharacterAnchorMoveDrag,
    resolveCharacterAnchorRotationDrag,
    resolveCharacterAnchorRelink,
} from './CharacterAnchorTransformRules.js';

/**
 * 引いている間の控え。
 * @typedef {Object} CharacterAnchorSelectControl
 * @property {string} kind 当たりの種類（`CHARACTER_ANCHOR_HIT_KIND`）
 * @property {string} characterAnchorId 押したアンカーの識別子
 * @property {Object} anchor 押した時点のアンカーの写し
 * @property {{x: number, y: number}} pressWorld 押した位置（キャラクターの座標）
 * @property {Array<Object>|null} parts 引き始めのパーツの並び（引く間は変わらない）。引き始める前は `null`
 * @property {boolean} started 引き始めたか（印・矢印は `beginCharacterAnchorDrag` が受け付けたか。リンクは引き始めたか）
 * @property {{x: number, y: number, angle: number}|null} values 今の相対の値（印・矢印）。まだ無ければ `null`
 */

/**
 * 選択のツールでのアンカーの押下・引く操作の部品。
 * 押下の前の当たり（`probe`）→ 押した（`press`）→ 閾値を超えた（`start`）→ 追従（`follow`）→ 離した（`finish`）または中断（`cancel`）の順で呼ばれる。
 * 印・矢印の先は引く間の並びを `CharacterAnchorEditor` の引く手順（`begin`・`preview`・`end`・`cancel`）へ渡す。親のリンクの端は引く間の点だけを持ち、離した所で付け直す1回だけ手順を呼ぶ。
 * 引いて動かす・回す・付け直すの値の式はここへ書き写さない（`CharacterAnchorTransformRules`）。当たりの順と大きさは `CharacterAnchorHitRules`。
 */
export class CharacterAnchorSelectTool {
    /** @type {() => Array<Object>} */
    #getParts;

    /** @type {Object} */
    #characterAnchorEditor;

    /** @type {{getSelectedCharacterAnchorId: () => (string|null), setSelectedCharacterAnchorId: (id: (string|null)) => void}} */
    #selection;

    /** @type {() => boolean} */
    #isCharacterAnchorLinksVisible;

    /** @type {((canvasId: string) => import('./CanvasArtRules.js').CanvasArt)|null} */
    #resolveArt;

    /** @type {() => (number|null)} */
    #getUnitSnapStep;

    /** @type {number} */
    #hitTolerancePx;

    /** @type {CharacterAnchorSelectControl|null} */
    #control = null;

    /** @type {{characterAnchorId: string, x: number, y: number}|null} */
    #linkDragView = null;

    /** @type {Array<() => void>} */
    #listeners = [];

    /**
     * @param {Object} deps 注入の依存
     * @param {() => Array<Object>} deps.getParts 今のパーツの並び（`CharacterPartEditor.getParts`）。形の持ち主は`io/CharacterSerializer`の`CharacterPart`（表の都合で型参照しない）
     * @param {Object} deps.characterAnchorEditor アンカーの手順（`CharacterAnchorEditor`。`getCharacterAnchors`・`beginCharacterAnchorDrag`・`previewCharacterAnchorDrag`・`endCharacterAnchorDrag`・`cancelCharacterAnchorDrag`・`relinkCharacterAnchor`を使う）
     * @param {{getSelectedCharacterAnchorId: () => (string|null), setSelectedCharacterAnchorId: (id: (string|null)) => void}} deps.selection アンカーの選択（`CharacterPartSelection`）
     * @param {() => boolean} deps.isCharacterAnchorLinksVisible 親のリンクを出しているか（`DisplayState`）
     * @param {(canvasId: string) => import('./CanvasArtRules.js').CanvasArt} [deps.resolveArt] キャンバスの識別子から絵の控えを引く（無ければ付け直しは何もしない）
     * @param {() => (number|null)} [deps.getUnitSnapStep] 今効いているスナップの刻みの照会（`null`＝丸めない。省くと丸めない）
     * @param {number} [deps.hitTolerancePx] パーツの当たりの許容誤差（画面上のpx）
     */
    constructor({ getParts, characterAnchorEditor, selection, isCharacterAnchorLinksVisible, resolveArt, getUnitSnapStep, hitTolerancePx }) {
        this.#getParts = getParts;
        this.#characterAnchorEditor = characterAnchorEditor;
        this.#selection = selection;
        this.#isCharacterAnchorLinksVisible = isCharacterAnchorLinksVisible;
        this.#resolveArt = typeof resolveArt === 'function' ? resolveArt : null;
        this.#getUnitSnapStep = typeof getUnitSnapStep === 'function' ? getUnitSnapStep : () => null;
        this.#hitTolerancePx = Number.isFinite(hitTolerancePx) ? hitTolerancePx : 0;
    }

    /**
     * 押す点に当たるアンカーの印・掴む所を調べる（状態は変えない。押下・ホバーの両方が使う）。
     * 判定の順と画面の上の大きさは `hitTestCharacterAnchors`（アンカーとパーツの間の順は `resolveCharacterSelectPressAction`）。
     * @param {{world: {x: number, y: number}, viewScale: number}} args
     * @returns {{kind: string, characterAnchorId: string}|null} 当たり。当たらなければ `null`
     */
    probe({ world, viewScale }) {
        return hitTestCharacterAnchors({
            marks: this.#listMarks(),
            selectedCharacterAnchorId: this.#selection.getSelectedCharacterAnchorId(),
            showLinks: this.#isCharacterAnchorLinksVisible(),
            point: world,
            viewScale,
        });
    }

    /**
     * カーソルの材料（引いていないとき。`CursorSceneRules` の `characterAnchorTarget`）を求める。
     * @param {{kind: string, characterAnchorId: string}|null} hit `probe` の結果
     * @returns {{kind: string, dragging: boolean, angle: number}|null} 当たりが無い・アンカーが無いときは `null`。`angle` はキャラ全体の角度のラジアン
     */
    describeCursorTarget(hit) {
        if (hit === null || hit === undefined) {
            return null;
        }
        const mark = this.#listMarks().find((item) => item.id === hit.characterAnchorId);
        if (!mark) {
            return null;
        }
        return { kind: hit.kind, dragging: false, angle: (mark.angle * Math.PI) / 180 };
    }

    /**
     * 押した。印ならそのアンカーを選ぶ（矢印の先・親のリンクの端は選んでいるアンカーなので選択はそのまま）。引く準備として押した時点の控えを持つ。
     * @param {{kind: string, characterAnchorId: string}} hit `probe` の結果
     * @param {{x: number, y: number}} world 押した位置（キャラクターの座標）
     * @returns {boolean} 引く準備をしたか（アンカーが無いときは `false`）
     */
    press(hit, world) {
        const anchor = this.#characterAnchorEditor.getCharacterAnchors().find((item) => item.id === hit.characterAnchorId);
        if (!anchor) {
            return false;
        }
        if (hit.kind === CHARACTER_ANCHOR_HIT_KIND.MARK) {
            this.#selection.setSelectedCharacterAnchorId(hit.characterAnchorId);
        }
        this.#control = {
            kind: hit.kind,
            characterAnchorId: hit.characterAnchorId,
            anchor: { ...anchor },
            pressWorld: { x: world.x, y: world.y },
            parts: null,
            started: false,
            values: null,
        };
        return true;
    }

    /**
     * 引き始め（閾値を超えた時点）。印・矢印は引く手順を始め、親のリンクの端は引く間の点を押した位置にして通知する。
     * 控えが無いときは何もしない。
     * @returns {void}
     */
    start() {
        const control = this.#control;
        if (control === null) {
            return;
        }
        control.parts = this.#getParts();
        if (control.kind === CHARACTER_ANCHOR_HIT_KIND.LINK) {
            control.started = true;
            this.#setLinkDragView({ characterAnchorId: control.characterAnchorId, x: control.pressWorld.x, y: control.pressWorld.y });
            return;
        }
        control.started = this.#characterAnchorEditor.beginCharacterAnchorDrag(control.characterAnchorId) === true;
    }

    /**
     * 引いている間の追従。印は引いて動かす値、矢印の先は回す値を引く手順へ渡す（値が `null` のときは前の値のまま）。親のリンクの端は引く間の点を今の位置にして通知する。
     * 始めていないときは何もしない。
     * @param {Object} args
     * @param {{x: number, y: number}} args.world 今の位置（キャラクターの座標）
     * @param {boolean} args.shift `Shift` を押しているか
     * @param {boolean} args.ctrl `Ctrl` を押しているか
     * @returns {void}
     */
    follow({ world, shift, ctrl }) {
        const control = this.#control;
        if (control === null || !control.started) {
            return;
        }
        if (control.kind === CHARACTER_ANCHOR_HIT_KIND.LINK) {
            this.#setLinkDragView({ characterAnchorId: control.characterAnchorId, x: world.x, y: world.y });
            return;
        }
        const values = control.kind === CHARACTER_ANCHOR_HIT_KIND.MARK
            ? resolveCharacterAnchorMoveDrag({
                anchor: control.anchor,
                parts: control.parts,
                pressWorld: control.pressWorld,
                pointer: world,
                constrained: shift,
                activeStep: this.#getUnitSnapStep(),
                ctrl,
            })
            : resolveCharacterAnchorRotationDrag({ anchor: control.anchor, parts: control.parts, pointer: world, snapToStep: shift });
        if (values === null) {
            return;
        }
        control.values = values;
        this.#characterAnchorEditor.previewCharacterAnchorDrag(values);
    }

    /**
     * 離した。印・矢印は始めていれば引く手順を終える（値が変わっていれば1件）。
     * 親のリンクの端は `moved`（閾値を超えて引いた）なら付け直しの結果が `null` でないときだけ付け直す手順を1回呼ぶ。
     * 控えと引く間の点を捨てて通知する。
     * @param {Object} args
     * @param {{x: number, y: number}} args.world 離した位置（キャラクターの座標）
     * @param {number} args.viewScale 表示倍率（正の数）
     * @param {boolean} args.moved 閾値を超えて引いたか
     * @returns {void}
     */
    finish({ world, viewScale, moved }) {
        const control = this.#control;
        if (control === null) {
            return;
        }
        this.#control = null;
        if (control.kind === CHARACTER_ANCHOR_HIT_KIND.LINK) {
            if (moved && control.started && this.#resolveArt !== null) {
                const placement = resolveCharacterAnchorRelink({
                    anchor: control.anchor,
                    parts: control.parts ?? this.#getParts(),
                    resolveArt: this.#resolveArt,
                    point: world,
                    viewScale,
                    tolerancePx: this.#hitTolerancePx,
                });
                if (placement !== null) {
                    this.#characterAnchorEditor.relinkCharacterAnchor(control.characterAnchorId, placement);
                }
            }
        } else if (control.started) {
            this.#characterAnchorEditor.endCharacterAnchorDrag();
        }
        this.#setLinkDragView(null);
    }

    /**
     * 中断（`Esc`・ツールの切り替え・`blur` など）。印・矢印は引く手順を中断し（記録しない）、親のリンクの端は付け直さない。控えと引く間の点を捨てて通知する。
     * @returns {void}
     */
    cancel() {
        const control = this.#control;
        if (control === null) {
            return;
        }
        this.#control = null;
        if (control.kind !== CHARACTER_ANCHOR_HIT_KIND.LINK && control.started) {
            this.#characterAnchorEditor.cancelCharacterAnchorDrag();
        }
        this.#setLinkDragView(null);
    }

    /**
     * 引いている間のカーソルの材料。引いていない（控えが無い・まだ始めていない）ときは `null`。
     * @returns {{kind: string, dragging: boolean, angle: number}|null} `angle` は今のキャラ全体の角度のラジアン
     */
    getCursorTarget() {
        const control = this.#control;
        if (control === null || !control.started || control.parts === null) {
            return null;
        }
        const pose = resolveCharacterAnchorPose({ ...control.anchor, ...(control.values ?? {}) }, control.parts);
        return { kind: control.kind, dragging: true, angle: (pose.angle * Math.PI) / 180 };
    }

    /**
     * 親のリンクの端を引いている間の点（描く側が `listCharacterAnchorMarks` の `characterAnchorLinkDrag` へ渡す）。
     * @returns {{characterAnchorId: string, x: number, y: number}|null} 引いていなければ `null`
     */
    getCharacterAnchorLinkDragView() {
        return this.#linkDragView;
    }

    /**
     * 引く間の点が変わったときの通知を購読する。
     * @param {() => void} listener 通知先
     * @returns {void}
     */
    onChange(listener) {
        this.#listeners.push(listener);
    }

    /**
     * 今の印の並び（引く間の並びを含む）を求める。
     * @returns {Array<Object>} 印の並び
     */
    #listMarks() {
        return listCharacterAnchorMarks({ anchors: this.#characterAnchorEditor.getCharacterAnchors(), parts: this.#getParts() });
    }

    /**
     * 引く間の点を替えて、変わったときだけ通知する。
     * @param {{characterAnchorId: string, x: number, y: number}|null} next 新しい点
     * @returns {void}
     */
    #setLinkDragView(next) {
        const current = this.#linkDragView;
        const same = current === next
            || (current !== null && next !== null
                && current.characterAnchorId === next.characterAnchorId && current.x === next.x && current.y === next.y);
        if (same) {
            return;
        }
        this.#linkDragView = next;
        for (const listener of this.#listeners) {
            listener();
        }
    }
}
