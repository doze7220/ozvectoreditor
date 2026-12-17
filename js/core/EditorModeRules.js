/**
 * 責務: エディタのモード（ベクターエディタ・キャラクターエディタ）の名前・表示名・次のモード・覚えた値の読み取り・切り替えの受理・ページのタイトルの規則（状態を持たない）。
 * 状態（今のモード）は EditorModeState、保存先は EditorModeStorage が持つ。DOMには触れない。
 */

/**
 * エディタのモードの値（唯一の定義箇所）。
 * @type {{VECTOR: 'vector', CHARACTER: 'character'}}
 */
export const EDITOR_MODE = Object.freeze({
    VECTOR: 'vector',
    CHARACTER: 'character',
});

/** ページのタイトルの基本部分。 */
const BASE_DOCUMENT_TITLE = 'OZ Vector Editor';

/**
 * 値がエディタのモードか判定する。
 * @param {*} mode 判定する値
 * @returns {boolean} 知っているモードなら true
 */
export function isEditorMode(mode) {
    return mode === EDITOR_MODE.VECTOR || mode === EDITOR_MODE.CHARACTER;
}

/**
 * モードの表示名（切り替えのボタンの文字）を返す。知らない値はベクターエディタとして扱う。
 * @param {string} mode EDITOR_MODE の値
 * @returns {string} 「モード：ベクターエディタ」「モード：キャラクターエディタ」
 */
export function getEditorModeLabel(mode) {
    return mode === EDITOR_MODE.CHARACTER ? 'モード：キャラクターエディタ' : 'モード：ベクターエディタ';
}

/**
 * 切り替えたあとのモードを返す。知らない値はベクターエディタから切り替えるものとして扱う。
 * @param {string} mode 今のモード
 * @returns {string} 次のモード
 */
export function resolveNextEditorMode(mode) {
    return mode === EDITOR_MODE.CHARACTER ? EDITOR_MODE.VECTOR : EDITOR_MODE.CHARACTER;
}

/**
 * 覚えていた文字列からモードを読み取る。知らない値・`null`・文字列でない値はベクターエディタ。
 * @param {*} text 保存先から読んだ値
 * @returns {string} EDITOR_MODE の値
 */
export function resolveStoredEditorMode(text) {
    return text === EDITOR_MODE.CHARACTER ? EDITOR_MODE.CHARACTER : EDITOR_MODE.VECTOR;
}

/**
 * モードを切り替えてよいかを判定する（受理の規則は唯一ここ。`main.js` は値を渡すだけ）。
 * キャンバスの側・キャラクターの側の `loading`・`busy` の4つと、両方のモードの `isDragging` が、どれも偽のときだけ真。
 * @param {Object} params
 * @param {{loading?: boolean, busy?: boolean}} params.canvasState キャンバスの側（ファイル操作を含む）の状態
 * @param {{loading?: boolean, busy?: boolean}} params.characterState キャラクターの一覧の状態
 * @param {boolean} params.isVectorDragging ベクターエディタのキャンバスでドラッグ中か
 * @param {boolean} params.isCharacterDragging キャラクターエディタのキャンバスでドラッグ中か
 * @returns {boolean} 切り替えてよければ true
 */
export function canSwitchEditorMode({ canvasState, characterState, isVectorDragging, isCharacterDragging }) {
    if (canvasState?.loading || canvasState?.busy) return false;
    if (characterState?.loading || characterState?.busy) return false;
    if (isVectorDragging || isCharacterDragging) return false;
    return true;
}

/**
 * ページのタイトルを返す。
 * @param {string|null} name 開いている物の名前。`null`（または空）なら基本のタイトルのみ
 * @returns {string} 「OZ Vector Editor」または「〈名前〉 - OZ Vector Editor」
 */
export function resolveDocumentTitle(name) {
    if (typeof name !== 'string' || name === '') return BASE_DOCUMENT_TITLE;
    return `${name} - ${BASE_DOCUMENT_TITLE}`;
}
