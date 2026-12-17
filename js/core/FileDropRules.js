/**
 * 責務: ウィンドウへのファイルのドロップを受け付けるかと、開く／インポート／キャラクターエディタの開くのどれになるかを決める規則を、状態を持たない関数として提供する。
 * DOM・キャンバスの一覧の状態の持ち主には触れず、渡された値だけを見る。importは `ItemListRules` の `isListLocked` だけ。
 */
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
 * 落としたときの動作（開く／今のキャンバスへインポート）を決める。
 * キーを `Shift` にした理由：Windows のエクスプローラーでは `Ctrl`＝コピー・`Alt`＝ショートカットの作成の意味があり、紛れるため。
 * キャラクターエディタ（`isCharacterMode === true`）では `Shift` を見ず、いつも `'character'`（インポートが無く、読み込みは開く動作だけのため）。この決まりはこの1か所に持つ。
 * @param {*} shiftKey ドロップのイベントの `shiftKey`。`true` のときだけインポート（`undefined`・`shiftKey` を持たないブラウザは開く）。キャラクターエディタでは見ない
 * @param {boolean} [isCharacterMode=false] キャラクターエディタか。`true` のときだけキャラクターエディタとして扱う
 * @returns {'open'|'import'|'character'} 動作
 */
export function resolveFileDropMode(shiftKey, isCharacterMode = false) {
    if (isCharacterMode === true) {
        return 'character';
    }
    return shiftKey === true ? 'import' : 'open';
}
