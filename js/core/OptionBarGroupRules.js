/**
 * 責務: オプションバーのまとまりの一覧（キーと左からの並び）と、今のツールから出すまとまりを求める規則を、
 * 状態を持たない関数として提供する。DOMに触れない。
 */
/*
 * 置き場所の理由: 規則はツールの識別子（`ToolRules`の`EYEDROPPER_TOOL_ID`）・操作モード（`InputModes`の`OperationMode`）・図形種別（`ShapeFactory`の`SHAPE_TYPES`）の知識を要する。
 * `palette/`はimportを持たず、`main.js`は判定を持たないため、`core/`に状態を持たない関数として置いた。
 * `ToolRules`の責務（ツールの識別子と押し込みにするツール）には入れないため、別ファイルにした。
 *
 * 出す・隠すは今のツール（左のツールバーの押し込みと同じ値）だけで決まり、選んでいるもので変わらない。使えない欄も隠さない。
 * 押せる/押せないは各まとまりの照会と`render`のままで、本ファイルは押せる/押せないを知らない。
 * 並びは`index.html`の2行目の並びのままで、本ファイルは並べ替えない。
 * `main.js`は今のツールを求めて`resolveOptionBarGroupVisibility`に照会し、結果を各まとまりの`setVisible`へ渡すだけ（判定を書き写さない）。
 */
import { OperationMode, AnchorTool } from './InputModes.js';
import { EYEDROPPER_TOOL_ID } from './ToolRules.js';
import { SHAPE_TYPES, FREEHAND_SHAPE_TYPE } from './ShapeFactory.js';

/**
 * オプションバーのまとまりのキーの一覧（凍結した配列）。左からの並び（`index.html`の2行目のまとまりの並びと同じ）。
 * 各キーと、`index.html`のルート要素のid（`option-<キー>-group`）・`palette/`のUI部品・`main.js`の`syncOptionBarGroupVisibility`の1行が対になる。
 * 本ファイルはDOMを知らない。
 * @type {ReadonlyArray<string>}
 */
export const OPTION_BAR_GROUP_KEYS = Object.freeze(['style', 'freehand', 'position', 'size', 'transform', 'align', 'split', 'underlay']);

/**
 * まとまりごとの出す・隠すの結果。各値が`true`ならそのまとまりを出す。
 * @typedef {Object} OptionBarGroupVisibility
 * @property {boolean} style - スタイル
 * @property {boolean} freehand - フリーハンドの精度
 * @property {boolean} position - 位置
 * @property {boolean} size - 大きさ
 * @property {boolean} transform - 変形
 * @property {boolean} align - 整列と分布
 * @property {boolean} split - 分割
 * @property {boolean} underlay - 下絵
 */

/**
 * ツールごとに出すまとまりを足す手順:
 * - まとまりを足すとき: `OPTION_BAR_GROUP_KEYS`へ左からの並びの位置にキーを足し、typedef`OptionBarGroupVisibility`へ足し、
 *   `GROUPS_BY_TOOL`・`SHAPE_TOOL_GROUPS`のうち出すツールの配列へ足し、テストの期待の表へ足す。
 *   `index.html`・`palette/`・`main.js`に足す所は、`index.html`の`.toolbar-group`の直前のCSSのコメントにある。
 * - ツールを足すとき: 図形のツールは`SHAPE_TYPES`から自動でスタイルだけを出す。図形以外のツールを`TOOL_IDS`へ足したら、
 *   `GROUPS_BY_TOOL`へ1エントリを足す（足さなければどのまとまりも出ない）。
 *
 * ツールの識別子（選択・頂点の選択・キャンバス移動・スポイト・グラデーション・下絵・点の追加／削除／切り替え。点のツールは操作モードが頂点の選択のままなので頂点の選択と同じ・フリーハンド（`SHAPE_TYPES`の要素だが、スタイルに加えて精度を出すためここに持つ。ここが`SHAPE_TOOL_GROUPS`より先に効く））→ 出すまとまりのキー（凍結）。
 * @type {Readonly<Record<string, ReadonlyArray<string>>>}
 */
const GROUPS_BY_TOOL = Object.freeze({
    [OperationMode.SELECT]: Object.freeze(['style', 'position', 'size', 'transform', 'align']),
    [OperationMode.VERTEX]: Object.freeze(['position', 'split']),
    [AnchorTool.ADD]: Object.freeze(['position', 'split']),
    [AnchorTool.DELETE]: Object.freeze(['position', 'split']),
    [AnchorTool.CONVERT]: Object.freeze(['position', 'split']),
    [OperationMode.PAN]: Object.freeze([]),
    [EYEDROPPER_TOOL_ID]: Object.freeze(['style']),
    [OperationMode.GRADIENT]: Object.freeze(['style']),
    [OperationMode.UNDERLAY]: Object.freeze(['underlay']),
    [FREEHAND_SHAPE_TYPE]: Object.freeze(['style', 'freehand'])
});

/**
 * 図形を描くツール（`SHAPE_TYPES`の各要素）で出すまとまりのキー（凍結）。
 * @type {ReadonlyArray<string>}
 */
const SHAPE_TOOL_GROUPS = Object.freeze(['style']);

/**
 * 今のツールから、オプションバーの各まとまりを出すか隠すかを求める。
 * `GROUPS_BY_TOOL`に自分のキーとして持つ識別子ならその配列、そうでなく`SHAPE_TYPES`に含まれるなら`SHAPE_TOOL_GROUPS`、
 * どちらでもなければ（`null`・未知の値・`'toString'`・`'__proto__'`など）どのまとまりも出さない。引数を書き換えない。
 * 出す・隠すは今のツールだけで決まり、押せる/押せないは知らない。
 * @param {string|null} toolId - 今のツール（`ToolRules`の`resolveActiveTool`の戻り値）
 * @returns {Readonly<OptionBarGroupVisibility>} `OPTION_BAR_GROUP_KEYS`の順にキーを持つ凍結したオブジェクト（値は出すなら`true`）
 */
export function resolveOptionBarGroupVisibility(toolId) {
    let visibleKeys = [];
    if (typeof toolId === 'string' && Object.hasOwn(GROUPS_BY_TOOL, toolId)) {
        visibleKeys = GROUPS_BY_TOOL[toolId];
    } else if (SHAPE_TYPES.includes(toolId)) {
        visibleKeys = SHAPE_TOOL_GROUPS;
    }
    const visibility = {};
    for (const key of OPTION_BAR_GROUP_KEYS) {
        visibility[key] = visibleKeys.includes(key);
    }
    return Object.freeze(visibility);
}
