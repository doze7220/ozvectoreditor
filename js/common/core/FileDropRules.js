/**
 * 責務: ウィンドウへのファイルのドロップを受け付けるかと、どの動作（開く／インポート／キャラクターエディタの開く／音の読み込み）になるかを決める規則を、状態を持たない関数として提供する。
 * DOM・キャンバスの一覧の状態の持ち主には触れず、渡された値だけを見る。importは `ItemListRules` の `isListLocked` と `EditorModeRules` の `EDITOR_MODE` だけ。
 */
import { EDITOR_MODE } from './EditorModeRules.js';
import { isListLocked } from './ItemListRules.js';

// 置き場所の理由：DOMを知らない判定なので `core/` に置き、`node --test` で確かめる。使い手は `wiring/FileDropWiring`（受け付けと帯の出し入れ）。

/**
 * ファイルのドロップを受け付けるか。
 * メニューのインポートと同じ `isListLocked`（`loading`・`busy`）の1か所で見る。小窓（`<dialog>`）が開いている間も受け付けない。
 * `canManage` が偽（`'unavailable'`）でも受け付ける：開くは一覧の小窓へ回し、インポート・下絵は働くため（インポートと同じ受理）。
 * 呼ぶ側は、受け付けないときもファイルを含むドラッグを `preventDefault` すること（ブラウザがファイルを開いて画面が切り替わるのを防ぐ）。
 * 帯を出すかどうかもこの結果で決めること。
 * @param {Object} args 引数
 * @param {{loading?: boolean, busy?: boolean}|null|undefined} args.fileState `CanvasFileOperations.getState()`（合成後）。無ければ `loading`・`busy` が無いものとして扱う
 * @param {boolean} args.isDialogOpen 小窓が開いているか。`true` 以外は開いていないものとして扱う
 * @returns {boolean} 受け付けるなら true
 */
export function acceptsFileDrop({ fileState, isDialogOpen }) {
    return !isListLocked(fileState ?? {}) && isDialogOpen !== true;
}

/**
 * 落としたときの動作を、今のモードと`Shift`から決める。モードごとの動作はこの1か所に持つ（呼ぶ側は「このモードでなければほかのモード」と判定しない）。
 * ベクターエディタは開く（`'open'`）／今のキャンバスへインポート（`'import'`）。
 * キーを `Shift` にした理由：Windows のエクスプローラーでは `Ctrl`＝コピー・`Alt`＝ショートカットの作成の意味があり、紛れるため。
 * キャラクターエディタでは `Shift` を見ず、いつも `'character'`（インポートが無く、読み込みは開く動作だけのため）。
 * サウンドも `Shift` を見ず、いつも `'sound'`（音の読み込みだけのため）。
 * @param {*} shiftKey ドロップのイベントの `shiftKey`。`true` のときだけインポート（`undefined`・`shiftKey` を持たないブラウザは開く）。キャラクターエディタ・サウンドでは見ない
 * @param {*} editorMode 今のモード（`EDITOR_MODE` の値）
 * @returns {'open'|'import'|'character'|'sound'|null} 動作。知らないモードは `null`（ドロップを受け付けない）
 */
export function resolveFileDropMode(shiftKey, editorMode) {
    if (editorMode === EDITOR_MODE.VECTOR) {
        return shiftKey === true ? 'import' : 'open';
    }
    if (editorMode === EDITOR_MODE.CHARACTER) {
        return 'character';
    }
    if (editorMode === EDITOR_MODE.SOUND) {
        return 'sound';
    }
    return null;
}
