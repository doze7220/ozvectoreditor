/**
 * 責務: ファイル・フォルダのドラッグ＆ドロップの受け口（`document`の購読・`preventDefault`・`dropEffect`・引いている間の帯の出し入れ）と、受け付けたドロップを注入の取り出し・読み込みへ渡す配線。
 * 判定は`core/FileDropRules`・`core/UnderlayTransferRules`、帯のDOMは`palette/FileDropBand`、取り出しは注入（`io/DroppedItemReader`）。保存しない一時的な値（`#depth`）だけを持つ。
 */
import { EDITOR_MODE } from '../core/EditorModeRules.js';
import { acceptsFileDrop, resolveFileDropMode } from '../core/FileDropRules.js';
import { hasDraggedFiles } from '../core/UnderlayTransferRules.js';

/**
 * ファイル・フォルダのドロップの受け口（ウィンドウのどこへ落としてもよい）。公開メソッドは無い（インスタンスを保持しなくてよい）。
 *
 * ■ 購読（`document`の`dragenter`・`dragover`・`dragleave`・`drop`。bubble）：どれも`hasDraggedFiles(event.dataTransfer)`が偽なら何もしない
 *   （ページの中の文字のドラッグなどを妨げない）。
 *   - `dragenter`：`preventDefault`・`dropEffect = 'copy'`・入った数`#depth`を1足す・帯を当て直す。
 *   - `dragover`：`preventDefault`・`dropEffect = 'copy'`・帯を当て直す（`Shift`の押し離しで文言が切り替わる）。
 *   - `dragleave`：`#depth`を1引く（0未満にしない）。0になったら帯を隠す。
 *   - `drop`：`preventDefault`・`#depth = 0`・帯を隠す。受け付けるなら`await`を挟まずに`captureDrop`で取り出して`onDrop`へ渡す（戻り値は待たない）。受け付けないなら何も読まず知らせも出さない。`resolveFileDropMode`が`null`（知らないモード）のときも受け付けない。
 *
 * ■ 受け付けないときも必ず`preventDefault`する理由：しないと、ブラウザがそのファイルを開いて画面が切り替わってしまうため。
 *   受け付けるかは`acceptsFileDrop`（`fileState`・小窓が開いているか`document.querySelector('dialog[open]')`）の結果で、帯を出すかも同じ結果で決める（偽なら帯を隠す）。
 *
 * ■ `dropEffect`をいつも`'copy'`にする理由：`Shift`を押しても「移動」にしないため（元のファイルは動かない・消えない）。
 *
 * ■ `drop`の中で`await`を挟まずに取り出す理由：`DataTransfer`は`drop`の処理が終わると中身を読めなくなるため、
 *   `captureDrop`（同期）で`File`・フォルダの項目を先に取り出してから`onDrop`へ渡す。
 *
 * ■ 帯の数え方：子要素に入るたびに`dragenter`、出るたびに`dragleave`が起きるが、入る方が先に数えられるので、
 *   `#depth`が0になる（ウィンドウの外へ出た・ドラッグをやめた）ときだけ隠せば点滅しない。ブラウザが`dragleave`を出さない場合（まれ）は、次に落とす・入り直すまで帯が残ることがある。
 *   `shiftKey`を持たないブラウザでは帯は「開く」のまま切り替わらない。
 *
 * ■ 判定は持たない：受け付け・動作の決定（`Shift`の意味・モードごとの動作）は`core/FileDropRules`、ファイルを含むかは`core/UnderlayTransferRules`が持ち、ここは結果を渡すだけ。
 *   今のモードは持たず、注入の`getEditorMode`の答えをそのまま`resolveFileDropMode`へ渡す。
 */
export class FileDropWiring {
    /** 今ウィンドウの中にドラッグが入っている要素の数（`dragenter`−`dragleave`）。保存しない一時的な値。 */
    #depth = 0;

    /**
     * @param {Object} deps - 注入する依存
     * @param {{ show: (mode: 'open'|'import'|'character'|'sound') => void, hide: () => void }} deps.band - 引いている間の帯（`palette/FileDropBand`）
     * @param {() => Object} deps.getFileState - 一覧の状態の照会（`CanvasFileOperations.getState()`。合成後）
     * @param {(transfer: DataTransfer) => *} deps.captureDrop - 落とした物の同期の取り出し（`io/DroppedItemReader.captureDroppedItems`）
     * @param {(captured: *, dropMode: 'open'|'import'|'character'|'sound') => *} deps.onDrop - 取り出した物の読み込みの開始（戻り値は待たない）。第2引数は`resolveFileDropMode`が決めた動作（行き先は呼ばれる側が決める）
     * @param {() => boolean} [deps.isActive] - 今、ドロップを受け付けてよいかの照会。省くと常に真。偽の間も`preventDefault`・`dropEffect`・`#depth`の数え方は同じで、
     *     帯を出さず・取り出さず・読まない（受け付けるかの2か所＝帯と`drop`で同じ結果を使う）
     * @param {() => string} [deps.getEditorMode] - 今のモード（`EDITOR_MODE`の値）の照会。省くと常にベクターエディタ
     * @throws {Error} `band`が無い・`show`/`hide`が関数でない、または他の依存が関数でない（`isActive`・`getEditorMode`は渡されたときだけ検査）とき
     */
    constructor({ band, getFileState, captureDrop, onDrop, isActive = () => true, getEditorMode = () => EDITOR_MODE.VECTOR } = {}) {
        if (!band || typeof band.show !== 'function' || typeof band.hide !== 'function'
            || typeof getFileState !== 'function' || typeof captureDrop !== 'function' || typeof onDrop !== 'function'
            || typeof isActive !== 'function' || typeof getEditorMode !== 'function') {
            throw new Error('FileDropWiring: band（show・hide）・getFileState・captureDrop・onDrop は必須で、isActive・getEditorMode は関数である必要があります');
        }

        /**
         * 今ドロップを受け付けるか（`isActive`と`acceptsFileDrop`の両方が真）。帯の出し入れと`drop`の2か所が`resolveAcceptedMode`を通して同じ結果を使う。
         * @returns {boolean} 受け付けるなら true
         */
        const isAccepted = () => isActive() && acceptsFileDrop({
            fileState: getFileState(),
            isDialogOpen: document.querySelector('dialog[open]') !== null
        });

        /**
         * 今このイベントで落としたときの動作。受け付けないとき（`isAccepted`が偽・知らないモード）は`null`。帯の出し入れと`drop`が同じ結果を使う。
         * @param {DragEvent} event ドラッグのイベント
         * @returns {'open'|'import'|'character'|'sound'|null} 動作
         */
        const resolveAcceptedMode = (event) => (isAccepted() ? resolveFileDropMode(event.shiftKey, getEditorMode()) : null);

        /**
         * 受け付けるかで帯を出す・隠すを当て直す。
         * @param {DragEvent} event ドラッグのイベント
         * @returns {void}
         */
        const refreshBand = (event) => {
            const mode = resolveAcceptedMode(event);
            if (mode === null) {
                band.hide();
            } else {
                band.show(mode);
            }
        };

        document.addEventListener('dragenter', (event) => {
            if (!hasDraggedFiles(event.dataTransfer)) {
                return;
            }
            event.preventDefault();
            event.dataTransfer.dropEffect = 'copy';
            this.#depth += 1;
            refreshBand(event);
        });
        document.addEventListener('dragover', (event) => {
            if (!hasDraggedFiles(event.dataTransfer)) {
                return;
            }
            event.preventDefault();
            event.dataTransfer.dropEffect = 'copy';
            refreshBand(event);
        });
        document.addEventListener('dragleave', (event) => {
            if (!hasDraggedFiles(event.dataTransfer)) {
                return;
            }
            this.#depth = Math.max(0, this.#depth - 1);
            if (this.#depth === 0) {
                band.hide();
            }
        });
        document.addEventListener('drop', (event) => {
            if (!hasDraggedFiles(event.dataTransfer)) {
                return;
            }
            event.preventDefault();
            this.#depth = 0;
            band.hide();
            const mode = resolveAcceptedMode(event);
            if (mode === null) {
                return;
            }
            const captured = captureDrop(event.dataTransfer);
            onDrop(captured, mode);
        });
    }
}
