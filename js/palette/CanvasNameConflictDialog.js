/**
 * 責務：開く（ファイル）で名前がぶつかったときの小窓（#canvas-conflict-dialog）の開閉・文言の表示・選んだ答えの返しと、
 * 開いている間のキーを後ろ（documentのbubbleの購読）へ渡さないことを担う自己完結UI部品。
 * 名前の判定・上書き・リネームの処理は持たない（答えを返すだけ）。
 */

/**
 * 小窓の答え。
 * @typedef {'overwrite'|'rename'|'cancel'} CanvasNameConflictAnswer
 */

/**
 * `ask`の引数。
 * @typedef {Object} CanvasNameConflictAskOptions
 * @property {string} projectName ぶつかったキャンバスのあるプロジェクトの名前
 * @property {string} canvasName ぶつかった既存のキャンバスの名前
 */

/**
 * 名前がぶつかったときの小窓のDOM操作専任のUI部品。
 *
 * ■ 使い方：`ask({ projectName, canvasName })`が`Promise<CanvasNameConflictAnswer>`を返す（rejectしない）。
 *   ［上書き］→`'overwrite'`、［リネーム］→`'rename'`、［キャンセル］・`Escape`・ブラウザの閉じる要求→`'cancel'`。
 *   配線していない・すでに開いているときは、小窓を触らず直ちに`'cancel'`を返す。
 *
 * ■ キーの扱い（コンストラクタで`document`のcaptureの`keydown`を1回登録する）
 *   判定順：(1)小窓が開いていない→何もしない／(2)`event.key === 'Alt'`→何もしない（`AltKeyGuard`の抑止を効かせるため）／
 *   (3)ほかはすべて`event.stopPropagation()`／(4)`event.isComposing`でなく`Escape`なら`preventDefault()`して［キャンセル］と同じ答え。
 *   `Enter`は標準の動作のまま（フォーカスのあるボタンが押される。初めのフォーカスは［キャンセル］）。`Tab`も標準の動作のまま。
 *   理由：captureの`document`はbubbleの`document`の購読より先に走るため、ここで`stopPropagation()`すれば、
 *   `document`のbubbleで`keydown`を購読する`KeyboardShortcuts`・`InputTracker`・`AltKeyGuard`へ届かない。
 *
 * ■ モーダル：`showModal()`により後ろ（キャンバス・メニュー・パネル）は操作を受けない（inert）。小窓は最上位の層に出るためz-indexは要らない。
 *
 * ■ cancelイベント：`dialog`の`cancel`（ブラウザの閉じる要求）は`preventDefault()`して［キャンセル］と同じ答えにし、閉じる経路を1つにする。
 *
 * ■ 要素が欠けたとき：`console.warn`して配線しない（`ask`は直ちに`'cancel'`。`isOpen()`は`false`）。
 */
export class CanvasNameConflictDialog {
    /** @type {HTMLDialogElement|null} */
    #dialog = null;
    /** @type {HTMLElement|null} */
    #messageLabel = null;
    /** @type {HTMLButtonElement|null} */
    #overwriteButton = null;
    /** @type {HTMLButtonElement|null} */
    #renameButton = null;
    /** @type {HTMLButtonElement|null} */
    #cancelButton = null;
    /** 開いている間の答えの受け取り口（開いていなければ`null`）。 @type {((answer: CanvasNameConflictAnswer) => void)|null} */
    #resolveAnswer = null;

    /**
     * @param {HTMLDialogElement|null} dialogElement 小窓の`<dialog id="canvas-conflict-dialog">`
     */
    constructor(dialogElement) {
        const dialog = dialogElement ?? null;
        const messageLabel = dialog?.querySelector('#canvas-conflict-message') ?? null;
        const overwriteButton = dialog?.querySelector('#canvas-conflict-overwrite') ?? null;
        const renameButton = dialog?.querySelector('#canvas-conflict-rename') ?? null;
        const cancelButton = dialog?.querySelector('#canvas-conflict-cancel') ?? null;
        if (!dialog || !messageLabel || !overwriteButton || !renameButton || !cancelButton) {
            console.warn('CanvasNameConflictDialog: 小窓の要素が見つかりません');
            return;
        }
        this.#dialog = dialog;
        this.#messageLabel = messageLabel;
        this.#overwriteButton = overwriteButton;
        this.#renameButton = renameButton;
        this.#cancelButton = cancelButton;

        overwriteButton.addEventListener('click', () => this.#answer('overwrite'));
        renameButton.addEventListener('click', () => this.#answer('rename'));
        cancelButton.addEventListener('click', () => this.#answer('cancel'));
        dialog.addEventListener('cancel', (event) => {
            event.preventDefault();
            this.#answer('cancel');
        });
        document.addEventListener('keydown', (event) => this.#handleKeyDown(event), true);
    }

    /**
     * 小窓を開いて答えを待つ。
     * @param {CanvasNameConflictAskOptions} options ぶつかった場所と名前
     * @returns {Promise<CanvasNameConflictAnswer>} 選んだ答え（rejectしない）
     */
    ask({ projectName, canvasName }) {
        if (!this.#dialog || this.isOpen()) return Promise.resolve('cancel');
        return new Promise((resolve) => {
            this.#resolveAnswer = resolve;
            this.#messageLabel.textContent = `プロジェクト「${projectName}」に同じ名前のキャンバス「${canvasName}」があります。`;
            this.#dialog.showModal();
            this.#cancelButton.focus();
        });
    }

    /**
     * 小窓が開いているか。
     * @returns {boolean}
     */
    isOpen() {
        return this.#dialog !== null && this.#dialog.open === true;
    }

    /**
     * 小窓を閉じて答えを返す。開いていなければ何もしない。
     * @param {CanvasNameConflictAnswer} answer 選んだ答え
     * @returns {void}
     */
    #answer(answer) {
        if (!this.#dialog || !this.isOpen()) return;
        const resolve = this.#resolveAnswer;
        this.#resolveAnswer = null;
        this.#dialog.close();
        if (resolve) resolve(answer);
    }

    /**
     * capture の `keydown`。判定順はクラスの JSDoc のとおり。
     * @param {KeyboardEvent} event
     * @returns {void}
     */
    #handleKeyDown(event) {
        if (!this.isOpen()) return;
        if (event.key === 'Alt') return;
        event.stopPropagation();
        if (event.isComposing) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            this.#answer('cancel');
        }
    }
}
