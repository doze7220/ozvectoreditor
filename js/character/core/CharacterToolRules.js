/**
 * 責務: キャラクターエディタのツール（選択・キャンバス移動・アンカー）の識別子と、操作モード（`OperationMode`・`CharacterOperationMode`）との行き来を、状態を持たない関数として提供する。DOMに触れない。
 */
/*
 * 置き場所の理由: ベクターエディタの`ToolRules`は図形・スポイトなどの知識を持つので、キャラクターエディタの3つのツールは別の表にした。
 * ボタンのidは`tool-<識別子>`の約束どおり`tool-character-select`・`tool-character-pan`・`tool-character-anchor`で、`ToolPalette`をそのまま使える。
 *
 * 新しいツールの足し方（後の作業でパーツを置くツールなどを足すとき）: 識別子を`CHARACTER_TOOL_IDS`へ足し、`index.html`の`#character-toolbar`へ`#tool-<識別子>`のボタンを足し、
 * 操作モードの値を使うなら下の2つの関数の表へ足す。`CharacterInputTracker`が受ける操作モードの一覧（`setMode`の検査）も合わせる。
 */
import { OperationMode, CharacterOperationMode } from '../../common/core/InputModes.js';

/**
 * キャラクターエディタのツールの識別子の一覧（凍結した配列）。並びは選択・キャンバス移動・アンカー。
 * 識別子は操作モードの値とは別（ベクターエディタのボタン`tool-select`・`tool-pan`とidが重ならないため、接頭辞`character-`を付ける）。
 * @type {ReadonlyArray<string>}
 */
export const CHARACTER_TOOL_IDS = Object.freeze(['character-select', 'character-pan', 'character-anchor']);

/**
 * ツールの識別子から操作モードへの対応表（非公開）。
 * @type {Readonly<Record<string, string>>}
 */
const MODE_BY_TOOL_ID = Object.freeze({
    'character-select': OperationMode.SELECT,
    'character-pan': OperationMode.PAN,
    'character-anchor': CharacterOperationMode.CHARACTER_ANCHOR,
});

/**
 * 操作モードから押し込みの表示にするツールの識別子を求める。選択・キャンバス移動・アンカー以外は`null`（どのボタンも押し込みにしない）。
 * @param {string} mode - 操作モード（`OperationMode`・`CharacterOperationMode`の値）
 * @returns {string|null} `CHARACTER_TOOL_IDS`の要素、または`null`
 */
export function resolveCharacterTool(mode) {
    for (const [toolId, toolMode] of Object.entries(MODE_BY_TOOL_ID)) {
        if (toolMode === mode) {
            return toolId;
        }
    }
    return null;
}

/**
 * ツールの識別子から操作モードを求める。
 * @param {string} toolId - ツールの識別子（`CHARACTER_TOOL_IDS`の要素）
 * @returns {string|null} 操作モード（`OperationMode`・`CharacterOperationMode`の値）。一覧に無い識別子は`null`
 */
export function resolveCharacterToolMode(toolId) {
    return Object.prototype.hasOwnProperty.call(MODE_BY_TOOL_ID, toolId) ? MODE_BY_TOOL_ID[toolId] : null;
}
