/**
 * 責務: 塗りつぶしツールのクリック（押して引かずに離す）で何をするか（修飾キー → 塗る・線を変える・塗りを拾う・線を拾う）を決める判定表を、状態を持たない関数として提供する。
 * 何もimportしない。DOMなし。
 */

/**
 * 塗りつぶしツールのクリックの動作。
 * @typedef {Object} FillClickAction
 * @property {'paintFill'|'paintStroke'|'pickFill'|'pickStroke'} type - 塗る／線を変える／塗りを拾う／線を拾う
 */

/**
 * 塗りつぶしツールのクリックの修飾キーから動作を決める（修飾なし＝塗る、`Shift`＝線を変える、`Alt`＝塗りを拾う、`Shift`＋`Alt`＝線を拾う）。
 * `true`のときだけ真として扱う（`true`以外は偽）。`Ctrl`は受け取らない（見ない）。新しいオブジェクトを返す。
 * 置き場所の理由：`InputTracker`は判定を持たず`node --test`で確かめられず、`main.js`は判定を持たず、`edit/`は入力を知らない。
 * `PressActionRules`は押下の表で、クリックの修飾キーの表はここに別に置く。呼ぶのは`InputTracker`の`handleClick`と、カーソルの場面の材料を集める`#resolveCursorScene`。
 * @param {boolean} shiftKey - `Shift`が押されているか
 * @param {boolean} altKey - `Alt`が押されているか
 * @returns {FillClickAction} クリックの動作
 */
export function resolveFillClickAction(shiftKey, altKey) {
    const shift = shiftKey === true;
    const alt = altKey === true;
    if (alt) {
        return { type: shift ? 'pickStroke' : 'pickFill' };
    }
    return { type: shift ? 'paintStroke' : 'paintFill' };
}
