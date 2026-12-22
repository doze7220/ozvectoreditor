/**
 * 責務：書き出していない変更の印の決め方（開いているキャンバスの印・作ったキャンバスの印・書き出したキャンバスの印と基準の扱い）と、保存先から読んだ印の検証と、消去の確認に並べる印のあるキャンバスの並べ方を、状態を持たない関数として提供する。
 * DOM・保存先を知らず、import は `CanvasTreeRules` だけ。印と基準の状態の持ち主は `CanvasLibrary`。
 */
import { listProjects, buildCanvasTreeRows, NODE_KIND } from './CanvasTreeRules.js';

/**
 * 書き出した時点（`CanvasLibrary.captureExportPoint` の戻り値の形）。
 * @typedef {Object} ExportedMarkPoint
 * @property {string|null} canvasId - 書き出した時点で開いていたキャンバスの識別子（無ければ `null`）
 * @property {number} historyToken - 書き出した時点の取り消しの履歴の状態の識別（`HistoryManager.getStateToken()`）
 */

/**
 * 書き出したキャンバス1つの扱い。
 * @typedef {Object} ExportedMarkResolution
 * @property {'setOpen'|'clear'|'keep'} action - `'setOpen'`：開いているキャンバスの基準と印を決める／`'clear'`：印を外す（基準に触れない）／`'keep'`：何も変えない
 * @property {number} [baselineToken] - `'setOpen'` のときの新しい基準（書き出した時点の識別）
 * @property {boolean} [unexported] - `'setOpen'` のときの印（今の状態で決める）
 */

/**
 * 消去の確認に並べる印のあるキャンバス1つ。
 * @typedef {Object} UnexportedCanvasItem
 * @property {string} projectName - プロジェクト名
 * @property {string} canvasName - キャンバス名
 */

/**
 * 開いているキャンバスに印を付けるかを決める。作業データの中身は比べず、履歴の状態の識別だけで決める。
 * | 基準 `baselineToken` | 結果 |
 * | --- | --- |
 * | `null`（基準が無い） | 付ける（取り消しでは外れない） |
 * | `currentToken` と同じ | 付けない（書き出した・開いたときの状態にいる） |
 * | `currentToken` と違う | 付ける |
 * @param {Object} params - 材料
 * @param {number|null} params.baselineToken - 基準（書き出したとき・ファイルから開いたとき・印の無いキャンバスを開いたときの識別。無ければ `null`）
 * @param {number} params.currentToken - 今の識別（`HistoryManager.getStateToken()`）
 * @returns {boolean} 印を付けるなら真
 */
export function resolveOpenCanvasMark({ baselineToken, currentToken }) {
    if (baselineToken === null) return true;
    return baselineToken !== currentToken;
}

/**
 * 作ったキャンバスに印を付けるかを決める。
 * | `fileCanvasName` | 結果 |
 * | --- | --- |
 * | `null`（ファイルから作ったのではない新しい空のキャンバス） | 付ける |
 * | `createdName` と同じ | 付けない（ファイルから開いた直後） |
 * | `createdName` と違う | 付ける（［リネーム］・「残りも同じにする」の番号付きの名前） |
 * `fileCanvasName` は呼ぶ側が `CanvasNameRules.normalizeName` で正規化して渡す（ここでは正規化しない）。
 * @param {Object} params - 材料
 * @param {string} params.createdName - 作ったキャンバスの名前
 * @param {string|null} params.fileCanvasName - ファイルから求めた名前（ファイルから作ったのでなければ `null`）
 * @returns {boolean} 印を付けるなら真
 */
export function resolveCreatedCanvasMark({ createdName, fileCanvasName }) {
    if (fileCanvasName === null) return true;
    return createdName !== fileCanvasName;
}

/**
 * 書き出したキャンバス1つをどう扱うかを決める（引数は書き換えない）。
 * | 開いているか（`canvasId === openCanvasId`） | 書き出した時点のキャンバスか（`canvasId === point.canvasId`） | 結果 |
 * | --- | --- | --- |
 * | 開いている | 同じ | `'setOpen'`：基準を `point.historyToken` にし、印は `resolveOpenCanvasMark` で今の状態から決める（書き出す間に編集していれば付いたまま、取り消してその時点へ戻れば外れる） |
 * | 開いていない | 違う（書き出した時点でも開いていなかった） | `'clear'`：印を外す（基準に触れない） |
 * | 上のどちらでもない | | `'keep'`：変えない（防御。処理中は切り替え・名前の変更を受け付けないので通常は起きない） |
 * @param {Object} params - 材料
 * @param {string} params.canvasId - 書き出したキャンバスの識別子
 * @param {string|null} params.openCanvasId - 今開いているキャンバスの識別子
 * @param {ExportedMarkPoint} params.point - 書き出した時点
 * @param {number} params.currentToken - 今の識別（`HistoryManager.getStateToken()`）
 * @returns {ExportedMarkResolution}
 */
export function resolveExportedMark({ canvasId, openCanvasId, point, currentToken }) {
    const isOpen = canvasId === openCanvasId;
    const wasOpenAtExport = canvasId === point.canvasId;
    if (isOpen && wasOpenAtExport) {
        return {
            action: 'setOpen',
            baselineToken: point.historyToken,
            unexported: resolveOpenCanvasMark({ baselineToken: point.historyToken, currentToken })
        };
    }
    if (!isOpen && !wasOpenAtExport) return { action: 'clear' };
    return { action: 'keep' };
}

/**
 * 保存先から読んだ印のあるキャンバスの識別子を検証して `Set` にする（引数は書き換えない）。
 * `raw` が配列でなければ空。文字列で、かつ `canvasIds`（検証を通った記録の識別子）にあるものだけを残す。
 * @param {*} raw - 保存先から読んだ値（無い・壊れているときもある）
 * @param {Iterable<string>} canvasIds - 存在するキャンバスの識別子
 * @returns {Set<string>}
 */
export function readUnexportedCanvasIds(raw, canvasIds) {
    if (!Array.isArray(raw)) return new Set();
    const known = new Set(canvasIds);
    const result = new Set();
    for (const id of raw) {
        if (typeof id === 'string' && known.has(id)) result.add(id);
    }
    return result;
}

/**
 * 消去の確認に並べる、印のあるキャンバスを求める（引数は書き換えない）。
 * 並びは、プロジェクトの順（`listProjects`）→ 各プロジェクトのキャンバスの行の順
 * （`buildCanvasTreeRows` を閉じている印なしで呼んだ、全部を開いた並び。フォルダの中も含む）。
 * 印の無いキャンバス・フォルダは出さない。
 * @param {Object} params - 材料
 * @param {import('./CanvasTreeRules.js').CanvasTree} params.tree - 構成
 * @param {import('./CanvasTreeRules.js').CanvasTreeCanvas[]} params.canvases - 存在するキャンバス
 * @param {Iterable<string>} params.unexportedIds - 印のあるキャンバスの識別子
 * @returns {UnexportedCanvasItem[]}
 */
export function listUnexportedCanvases({ tree, canvases, unexportedIds }) {
    const marked = new Set(unexportedIds);
    const items = [];
    for (const project of listProjects({ tree, openProjectId: null })) {
        const rows = buildCanvasTreeRows({ tree, canvases, collapsedIds: [], openCanvasId: null, projectId: project.id });
        for (const row of rows) {
            if (row.kind === NODE_KIND.CANVAS && marked.has(row.id)) {
                items.push({ projectName: project.name, canvasName: row.name });
            }
        }
    }
    return items;
}
