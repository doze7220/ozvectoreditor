/**
 * 責務：2回の押下が1回のダブルクリック（同じ物を、近い所で、短い間に2回押した）かの判定と、その間・距離の値を、状態を持たない関数・定数として提供する。
 * DOM に触れず、何も import しない。使い手はキャンバスパレットとキャラクターパレットの名前のダブルクリック（VectorEditorSetup が CanvasPalette へ、CharacterEditorSetup が CharacterPalette へ注入する）、サウンドの一覧の行のダブルクリック（SoundEditorSetup が SoundPalette へ注入する）と、CharacterInputTracker のパーツのダブルクリック。
 */

/**
 * ダブルクリックとみなす2回の押下の間の上限（ミリ秒）。上限ちょうど（500）は真。
 * @type {number}
 */
export const DOUBLE_PRESS_INTERVAL_MS = 500;

/**
 * ダブルクリックとみなす2回の押下の位置のずれの上限（クライアント座標の px。x・y それぞれの差の絶対値）。上限ちょうど（4）は真。
 * @type {number}
 */
export const DOUBLE_PRESS_DISTANCE_PX = 4;

/**
 * 1回の押下の記録。
 * @typedef {Object} PressRecord
 * @property {string} id 押した物の識別子（行の識別子・プロジェクトの識別子）
 * @property {number} time 押下の event.timeStamp（ミリ秒）
 * @property {number} x 押下のクライアント座標 x
 * @property {number} y 押下のクライアント座標 y
 */

/**
 * 直前の押下と今の押下が1回のダブルクリックかを返す。引数は書き換えない。
 * 判定の順（どれかに当たれば偽、全部外れれば真）：
 *  1. previous が null / undefined
 *  2. id が違う
 *  3. current.time - previous.time が 0 未満、または DOUBLE_PRESS_INTERVAL_MS を超える
 *  4. x・y のどちらかの差の絶対値が DOUBLE_PRESS_DISTANCE_PX を超える
 * ブラウザの dblclick を使わない理由：押下の間に行が作り直される（キャンバスを開く処理の間など）ため
 * dblclick が届かない・届く先の要素が変わる。また disabled のボタンにはクリックの類のイベントが届かないブラウザがある。
 * そのため押下（mousedown）の記録をこの関数で比べる。
 * @param {PressRecord|null|undefined} previous 直前の押下
 * @param {PressRecord} current 今の押下
 * @returns {boolean} ダブルクリックなら true
 */
export function isDoublePress(previous, current) {
    if (previous === null || previous === undefined) return false;
    if (previous.id !== current.id) return false;
    const elapsed = current.time - previous.time;
    if (elapsed < 0 || elapsed > DOUBLE_PRESS_INTERVAL_MS) return false;
    if (Math.abs(current.x - previous.x) > DOUBLE_PRESS_DISTANCE_PX) return false;
    if (Math.abs(current.y - previous.y) > DOUBLE_PRESS_DISTANCE_PX) return false;
    return true;
}
