/**
 * 責務: 矢印キーの微調整で動かす対象（図形の組／頂点の組）の決定と、続けた微調整をまとめるための鍵の組み立てを、状態を持たない関数として提供する。
 * importは`InputModes`の`OperationMode`のみ。DOM・VectorModel・図形・履歴を知らない。矢印キーは`KeyboardShortcuts`が受け、`InputTracker`は矢印キーの経路に関わらない。
 * 対象の決定は操作モードの知識を要し、`edit/`は操作モードを解釈しないため`edit/`には置かず、状態を持たない規則として`core/`に置く（`edit/`の呼び出し元は`getMode`の戻り値をそのまま渡すだけ）。
 */
import { OperationMode } from '../../common/core/InputModes.js';

/**
 * 微調整で動かす対象。
 * - `{ type: 'shapes', shapeIds }`：選んでいる図形（`moveShapes`で動かす）。
 * - `{ type: 'vertices', vertices }`：選んでいる頂点（`updateVertices`で動かす）。ハンドル名は文字列として扱うだけ。
 * @typedef {({type: 'shapes', shapeIds: string[]} | {type: 'vertices', vertices: Array<{shapeId: string, handle: string}>})} NudgeTarget
 */

/**
 * 操作モードと選択から、微調整で動かす対象を決める。
 * `SELECT`・`GRADIENT`・`FILL`では図形の選択だけを、`VERTEX`では頂点の選択だけを見る。並びは与えられた順のまま。
 * `GRADIENT`・`FILL`も`SELECT`と同じ扱いなのは、グラデーション・塗りつぶしツールの間も選択集合に働く操作を働かせるため
 * （反転・位置の入力・頂点の対象の規則も同じ関数を読む）。
 * 引数を書き換えず、毎回新しい配列・オブジェクトを返す。
 * @param {string} mode 操作モード（`OperationMode`の値）
 * @param {string[]} selectedIds 選択中の図形id
 * @param {Array<{shapeId: string, handle: string}>} selectedVertices 選択中の頂点
 * @returns {NudgeTarget|null} 動かす対象。対象がなければnull
 */
export function resolveNudgeTarget(mode, selectedIds, selectedVertices) {
    if ((mode === OperationMode.SELECT || mode === OperationMode.GRADIENT || mode === OperationMode.FILL) && selectedIds.length > 0) {
        return { type: 'shapes', shapeIds: [...selectedIds] };
    }
    if (mode === OperationMode.VERTEX && selectedVertices.length > 0) {
        return {
            type: 'vertices',
            vertices: selectedVertices.map((v) => ({ shapeId: v.shapeId, handle: v.handle }))
        };
    }
    return null;
}

/**
 * 動かす対象から、続けた微調整を取り消し1件にまとめるための鍵を作る。
 * 同じ対象を続けて動かしたときだけ同じ鍵になり、対象（種類・図形の並び・頂点の並び）が変わると別の鍵になる。
 * 畳むかどうかは次の微調整の時点で対象（鍵）が違うかで決まる。選択の変更そのものは記録先（`HistoryManager`）に届かないため、
 * 間に別の編集操作の記録が挟まらない限り、いったん別の対象を選んでから同じ対象を選び直して動かすと、直前の微調整のまとまりへ畳まれる。
 * 区切り文字を自前で決めず`JSON.stringify`にしているのは、図形のidの形やハンドル名の文字（`-`等）を知らないまま、文字の衝突を起こさないため。
 * @param {NudgeTarget|null} target 動かす対象
 * @returns {string|null} まとめの鍵。対象がnullならnull
 */
export function buildNudgeGroupKey(target) {
    if (target === null) return null;
    return JSON.stringify(target);
}
