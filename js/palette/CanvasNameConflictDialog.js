/**
 * 責務：開く（ファイル）・ドロップの読み込みでキャンバス・キャラクターの名前がぶつかったときの小窓（#canvas-conflict-dialog）の開閉・文言の表示・
 * 選んだ答えと「残りも同じにする」の✓の返しと、開いている間のキーを後ろ（documentのbubbleの購読）へ渡さないことを担う自己完結UI部品。
 * 名前の判定・上書き・リネームの処理は持たない（答えを返すだけ）。
 */

/**
 * 小窓の答え。
 * @typedef {'overwrite'|'rename'|'cancel'} CanvasNameConflictAnswer
 */

/**
 * ぶつかった物の種類。小窓の見出しと文に使う（文言の表は`ITEM_KIND_TEXTS`）。
 * @typedef {'canvas'|'character'} CanvasNameConflictItemKind
 */

/**
 * 物の種類ごとの、小窓の見出しと文の作り方。種類が表に無いときは`'canvas'`の物を使う。
 * @type {Readonly<Record<CanvasNameConflictItemKind, {title: string, buildMessage: (projectName: string, name: string) => string}>>}
 */
const ITEM_KIND_TEXTS = Object.freeze({
    canvas: Object.freeze({
        title: '同じ名前のキャンバス',
        buildMessage: (projectName, name) => `プロジェクト「${projectName}」に同じ名前のキャンバス「${name}」があります。`
    }),
    character: Object.freeze({
        title: '同じ名前のキャラクター',
        buildMessage: (projectName, name) => `プロジェクト「${projectName}」に同じ名前のキャラクター「${name}」があります。`
    })
});

/**
 * `ask`の引数。
 * @typedef {Object} CanvasNameConflictAskOptions
 * @property {string} projectName ぶつかった物のあるプロジェクトの名前
 * @property {string} canvasName ぶつかった既存の物（キャンバス・キャラクター）の名前
 * @property {CanvasNameConflictItemKind} [itemKind] ぶつかった物の種類（既定は`'canvas'`）
 */

/**
 * `askWithApplyToRest`の引数。
 * @typedef {Object} CanvasNameConflictAskWithApplyToRestOptions
 * @property {string} projectName ぶつかった物のあるプロジェクトの名前
 * @property {string} canvasName ぶつかった既存の物（キャンバス・キャラクター）の名前
 * @property {boolean} canApplyToRest `true`のときだけ「残りも同じにする」を出す（後にまだ読む同じ種類のファイルがあるとき）
 * @property {CanvasNameConflictItemKind} [itemKind] ぶつかった物の種類（既定は`'canvas'`）
 */

/**
 * `askWithApplyToRest`の答え。
 * @typedef {Object} CanvasNameConflictAskResult
 * @property {CanvasNameConflictAnswer} answer 選んだ答え
 * @property {boolean} applyToRest 「残りも同じにする」を出していて✓が付いているとき`true`
 */

/**
 * 名前がぶつかったときの小窓のDOM操作専任のUI部品。
 *
 * ■ 使い方：`ask({ projectName, canvasName, itemKind })`が`Promise<CanvasNameConflictAnswer>`を返す（rejectしない）。
 *   ［上書き］→`'overwrite'`、［リネーム］→`'rename'`、［キャンセル］・`Escape`・ブラウザの閉じる要求→`'cancel'`。
 *   配線していない・すでに開いているときは、小窓を触らず直ちに`'cancel'`を返す。
 *   `itemKind`（`'canvas'`既定・`'character'`）で見出し（`#canvas-conflict-title`）と文を替える（文言は`ITEM_KIND_TEXTS`。無いときは今までのキャンバスの文言）。
 *
 * ■ 「残りも同じにする」：`askWithApplyToRest({ projectName, canvasName, canApplyToRest, itemKind })`が`Promise<{ answer, applyToRest }>`を返す（rejectしない）。
 *   開くたびにチェックを外し（初めは✓なし）、`canApplyToRest === true`のときだけその`label`を出す（`hidden`を外す）。
 *   `applyToRest`は出していて✓が付いているときだけ`true`。配線していない・すでに開いているときは直ちに`{ answer: 'cancel', applyToRest: false }`。
 *   `ask`は`canApplyToRest: false`での委譲で、`answer`だけを返す（開く（ファイル）の小窓には出さない）。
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
 * ■ 要素が欠けたとき（見出し・チェック・その`label`を含む）：`console.warn`して配線しない（`ask`は直ちに`'cancel'`。`isOpen()`は`false`）。
 */
export class CanvasNameConflictDialog {
    /** @type {HTMLDialogElement|null} */
    #dialog = null;
    /** @type {HTMLElement|null} */
    #titleLabel = null;
    /** @type {HTMLElement|null} */
    #messageLabel = null;
    /** @type {HTMLButtonElement|null} */
    #overwriteButton = null;
    /** @type {HTMLButtonElement|null} */
    #renameButton = null;
    /** @type {HTMLButtonElement|null} */
    #cancelButton = null;
    /** @type {HTMLInputElement|null} */
    #applyToRestCheckbox = null;
    /** @type {HTMLElement|null} */
    #applyToRestLabel = null;
    /** 開いている間の答えの受け取り口（開いていなければ`null`）。 @type {((result: CanvasNameConflictAskResult) => void)|null} */
    #resolveAnswer = null;

    /**
     * @param {HTMLDialogElement|null} dialogElement 小窓の`<dialog id="canvas-conflict-dialog">`
     */
    constructor(dialogElement) {
        const dialog = dialogElement ?? null;
        const titleLabel = dialog?.querySelector('#canvas-conflict-title') ?? null;
        const messageLabel = dialog?.querySelector('#canvas-conflict-message') ?? null;
        const overwriteButton = dialog?.querySelector('#canvas-conflict-overwrite') ?? null;
        const renameButton = dialog?.querySelector('#canvas-conflict-rename') ?? null;
        const cancelButton = dialog?.querySelector('#canvas-conflict-cancel') ?? null;
        const applyToRestCheckbox = dialog?.querySelector('#canvas-conflict-apply-rest') ?? null;
        const applyToRestLabel = dialog?.querySelector('#canvas-conflict-apply-rest-label') ?? null;
        if (!dialog || !titleLabel || !messageLabel || !overwriteButton || !renameButton || !cancelButton || !applyToRestCheckbox || !applyToRestLabel) {
            console.warn('CanvasNameConflictDialog: 小窓の要素が見つかりません');
            return;
        }
        this.#dialog = dialog;
        this.#titleLabel = titleLabel;
        this.#messageLabel = messageLabel;
        this.#overwriteButton = overwriteButton;
        this.#renameButton = renameButton;
        this.#cancelButton = cancelButton;
        this.#applyToRestCheckbox = applyToRestCheckbox;
        this.#applyToRestLabel = applyToRestLabel;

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
    async ask({ projectName, canvasName, itemKind }) {
        const result = await this.askWithApplyToRest({ projectName, canvasName, canApplyToRest: false, itemKind });
        return result.answer;
    }

    /**
     * 小窓を開いて答えと「残りも同じにする」の✓を待つ。開くたびに✓なしから始める。
     * @param {CanvasNameConflictAskWithApplyToRestOptions} options ぶつかった場所と名前・「残りも同じにする」を出すか
     * @returns {Promise<CanvasNameConflictAskResult>} 選んだ答えと✓（rejectしない）
     */
    askWithApplyToRest({ projectName, canvasName, canApplyToRest, itemKind }) {
        if (!this.#dialog || this.isOpen()) return Promise.resolve({ answer: 'cancel', applyToRest: false });
        return new Promise((resolve) => {
            this.#resolveAnswer = resolve;
            this.#applyToRestCheckbox.checked = false;
            this.#applyToRestLabel.hidden = canApplyToRest !== true;
            const texts = Object.hasOwn(ITEM_KIND_TEXTS, itemKind) ? ITEM_KIND_TEXTS[itemKind] : ITEM_KIND_TEXTS.canvas;
            this.#titleLabel.textContent = texts.title;
            this.#messageLabel.textContent = texts.buildMessage(projectName, canvasName);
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
        const applyToRest = !this.#applyToRestLabel.hidden && this.#applyToRestCheckbox.checked === true;
        this.#dialog.close();
        if (resolve) resolve({ answer, applyToRest });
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
