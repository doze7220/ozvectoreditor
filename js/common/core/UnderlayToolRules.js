/**
 * 責務: 「下絵」ツール（操作モード）に依る規則（図形の貼り付けのキーの受け付け・ブラウザの貼り付けを下絵にするか・下絵の描く内容（枠と角のハンドルの位置を含む））を、状態を持たない関数として提供する。
 * DOMに触れない（フォーカスが文字の入力欄にあるかは真偽値で受け取る）。
 */

// 置き場所の理由：下絵の状態の持ち主（edit/UnderlayController）は操作モードを知らない層（edit/）にあるため、
// 操作モードに依る判定はここ（core/）に置く。import は InputModes の値と UnderlayDragRules の collectUnderlayCorners（角の位置）だけ。
// 使い手は wiring/VectorViewWiring（描画）・wiring/VectorShortcutActions（貼り付け）・core/MenuItemRules・wiring/UnderlayWiring・core/InputTracker（VectorEditorSetup の注入 getUnderlayView 経由）。

import { OperationMode } from './InputModes.js';
import { collectUnderlayCorners } from './UnderlayDragRules.js';

/**
 * CanvasManager.render の `underlay` の形（下絵を描く内容）。InputTracker の注入 `getUnderlayView` の戻り値の形でもある。
 * @typedef {Object} UnderlayDrawView
 * @property {CanvasImageSource} image デコード済みの画像
 * @property {number} x 画像の左上のワールドX
 * @property {number} y 画像の左上のワールドY
 * @property {number} width 描く幅（ワールド座標）
 * @property {number} height 描く高さ（ワールド座標）
 * @property {number} opacity 不透明度（%、0〜100）
 * @property {boolean} frame 外周の枠を描くか
 * @property {Array<{name: string, x: number, y: number}>} handles 角のハンドル（`frame`が真なら`collectUnderlayCorners`の4つ（nw・ne・se・sw）、偽なら空配列。描画と当たり（`UnderlayDragRules.hitTestUnderlay`）が同じ位置を使う）
 */

/**
 * 図形の貼り付けのキー・メニューを受け付けるかを返す。
 * 偽（下絵のモード）のとき、`Ctrl`+`V` は受理せず（`false`を返し preventDefault しない）ブラウザの `paste` イベントを届かせ、
 * `Ctrl`+`Shift`+`V` は何もせず受理する（`true`。書式なし貼り付けの `paste` で下絵にならないようにする）。
 * 使い手は wiring/VectorShortcutActions とメニューの規則。
 * @param {string} mode 今の操作モード（OperationMode の値）
 * @returns {boolean} 図形の貼り付けを受け付けるなら true
 */
export function acceptsShapePaste(mode) {
    return mode !== OperationMode.UNDERLAY;
}

/**
 * ブラウザの `paste` イベントを下絵の読み込みとして扱うかを返す。
 * `isTextInputFocused` は、フォーカスしている要素が文字の入力欄か（`FocusKeyYieldRules.isTextInputElement(document.activeElement)` の結果。
 * 使い手の wiring/UnderlayWiring が呼んで渡す）。真なら入力欄への文字の貼り付けを妨げないため下絵にしない。
 * 要素を受け取らない理由：`isTextInputElement` はDOMの型（`instanceof`）を使い `node --test` で呼べないため、規則は真偽値だけで決める。
 * 真偽値でない値は受け付けない側に倒す。
 * @param {string} mode 今の操作モード（OperationMode の値）
 * @param {boolean} isTextInputFocused フォーカスが文字の入力欄にあるか
 * @returns {boolean} 下絵にするなら true
 */
export function acceptsUnderlayPaste(mode, isTextInputFocused) {
    return mode === OperationMode.UNDERLAY && isTextInputFocused === false;
}

/**
 * 下絵の描画元から、CanvasManager.render に渡す内容を求める。
 * 描画元が無い・非表示なら null。そうでなければ新しいオブジェクトで、「下絵」ツール中だけ枠（`frame: true`）と角のハンドル（`handles`。それ以外は空配列）を付ける。
 * 引数は書き換えない。
 * @param {Object|null|undefined} source 下絵の描画元（`image`・`x`・`y`・`width`・`height`・`opacity`）
 * @param {boolean} visible 下絵を表示するか（`true` のときだけ表示）
 * @param {string} mode 今の操作モード（OperationMode の値）
 * @returns {UnderlayDrawView|null} 描く内容。描かないなら null
 */
export function resolveUnderlayDrawView(source, visible, mode) {
    if (source === null || source === undefined || visible !== true) {
        return null;
    }
    const frame = mode === OperationMode.UNDERLAY;
    return { ...source, frame, handles: frame ? collectUnderlayCorners(source) : [] };
}
