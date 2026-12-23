/**
 * 責務：読み込みの結果の一覧の小窓（#drop-report-dialog）の開閉・区分ごとの見出しと名前の表示と、
 * 開いている間のキーを後ろ（documentのbubbleの購読）へ渡さないことを担う自己完結UI部品。読み込みの判定・区分の決め方は持たない。
 */

/**
 * 一覧の小窓の中身。`edit/CanvasDropRules.js`の`DropReport`と同じ形の二重定義（変えるときは両方を揃えること）。
 * @typedef {Object} DropReport
 * @property {string[]} unreadable 読めなかったファイル（フォルダの中はパスで）
 * @property {Array<{ label: string, skippedCount: number }>} partial 一部の図形を読めなかったファイル
 * @property {string[]} noShapes 追加できる図形がなかったファイル
 * @property {string[]} unusedImages 使わなかった画像
 * @property {string[]} unavailable ブラウザに保存できないため開けなかったファイル
 * @property {string[]} saveFailed 保存できなかったファイル
 * @property {string[]} newerVersion 新しい版のため読めなかったキャラクターのファイル
 * @property {string[]} notImportable キャンバスへはインポートできないキャラクターのファイル
 * @property {Array<{ label: string, partNames: string[] }>} missingParts 見つからないパーツがあるキャラクターのファイル
 * @property {Array<{ label: string, droppedCount: number }>} droppedParts 読めないパーツを読み込まなかったキャラクターのファイル
 * @property {string[]} characterModeImages 読まなかった画像（キャラクターエディタでは下絵にしない）
 * @property {string[]} soundFiles 読まなかった音のファイル（音は「サウンド」のモードで読み込む）
 */

/**
 * 音の読み込みの一覧の小窓の中身。`js/sound/edit/SoundImportRules.js`の`SoundImportReport`と同じ形の二重定義
 * （変えるときは両方を揃えること。`common/`はエディタを型参照しない）。
 * @typedef {Object} SoundDropReport
 * @property {string[]} soundNotAudio 音のファイルではないため読まなかったファイル
 * @property {string[]} soundDuplicates 同じ名前が複数あるため読まなかったファイル
 * @property {string[]} soundUnreadable 読み取れなかったファイル（フォルダは末尾`/`）
 * @property {string[]} soundSaveFailed 保存できなかったファイル
 * @property {string[]} soundlessFolders 音が1つも無かったフォルダ
 */

/**
 * 区分の表（この順に出す。見出しの文言と行の文字の作り方はこのファイルだけに持つ）。中身の区分は`edit/CanvasDropRules`の`DropReport`か、音の`SoundDropReport`。
 * `formatEntry`は各行の文字の作り方（省略時は`String(entry)`）。
 * @type {Array<{ key: (keyof DropReport|keyof SoundDropReport), title: string, formatEntry?: function(*): string }>}
 */
const REPORT_SECTIONS = [
    { key: 'unreadable', title: '読めなかったファイル（本アプリで出力したJS（.js）か確認してください）' },
    { key: 'newerVersion', title: '新しい版のため読めなかったキャラクターのファイル（エディタを新しくしてください）' },
    { key: 'notImportable', title: 'キャンバスへはインポートできないキャラクターのファイル（Shiftを押さずに落とすと開けます）' },
    { key: 'partial', title: '一部の図形を読めなかったファイル', formatEntry: (entry) => `${entry.label}（${entry.skippedCount}個）` },
    { key: 'droppedParts', title: '読めないパーツを読み込まなかったキャラクターのファイル', formatEntry: (entry) => `${entry.label}（${entry.droppedCount}個）` },
    { key: 'missingParts', title: '見つからないパーツがあるキャラクターのファイル', formatEntry: (entry) => `${entry.label}（${entry.partNames.join('、')}）` },
    { key: 'noShapes', title: '追加できる図形がなかったファイル' },
    { key: 'unusedImages', title: '使わなかった画像（下絵は1キャンバスに1枚です）' },
    { key: 'characterModeImages', title: '読まなかった画像（キャラクターエディタでは下絵にしません）' },
    { key: 'soundFiles', title: '読まなかった音のファイル（「サウンド」のモードで読み込めます）' },
    { key: 'unavailable', title: 'ブラウザに保存できないため開けなかったファイル' },
    { key: 'saveFailed', title: '保存できなかったファイル' },
    { key: 'soundNotAudio', title: '音のファイルではないため読まなかったファイル' },
    { key: 'soundDuplicates', title: '同じ名前が複数あるため読まなかった音のファイル' },
    { key: 'soundUnreadable', title: '読み取れなかったファイル・フォルダ（中身が空のファイルを含みます）' },
    { key: 'soundSaveFailed', title: '保存できなかった音のファイル' },
    { key: 'soundlessFolders', title: '音が1つも無かったフォルダ' }
];

/**
 * 読み込みの結果の一覧の小窓のDOM操作専任のUI部品。
 *
 * ■ 使い方：`show(report)`が`Promise<void>`を返す（rejectしない）。空でない区分ごとに見出しと名前の並びを出し、［OK］・`Escape`・ブラウザの閉じる要求で閉じて解決する。
 *   配線していない・すでに開いているときは、小窓を触らず直ちに解決する。名前は`textContent`だけで入れる（HTMLとして解釈しない）。
 *
 * ■ キーの扱い（コンストラクタで`document`のcaptureの`keydown`を1回登録する。`CanvasNameConflictDialog`と同じ）
 *   判定順：(1)小窓が開いていない→何もしない／(2)`event.key === 'Alt'`→何もしない（`AltKeyGuard`の抑止を効かせるため）／
 *   (3)ほかはすべて`event.stopPropagation()`／(4)`event.isComposing`でなく`Escape`なら`preventDefault()`して閉じる。`Enter`は標準の動作（フォーカスのある［OK］が押される）。
 *   理由：captureの`document`はbubbleの`document`の購読より先に走るため、ここで`stopPropagation()`すれば`KeyboardShortcuts`・`InputTracker`・`AltKeyGuard`へ届かない。
 *
 * ■ モーダル：`showModal()`により後ろは操作を受けない。小窓は最上位の層に出るためz-indexは要らない。
 *
 * ■ cancelイベント：`dialog`の`cancel`は`preventDefault()`して［OK］と同じ閉じ方にし、閉じる経路を1つにする。
 *
 * ■ 要素（`#drop-report-dialog`・`#drop-report-body`・`#drop-report-ok`）が欠けたとき：`console.warn`して配線しない（`show`は直ちに解決。`isOpen()`は`false`）。
 */
export class DropReportDialog {
    /** @type {HTMLDialogElement|null} */
    #dialog = null;
    /** @type {HTMLElement|null} */
    #body = null;
    /** @type {HTMLButtonElement|null} */
    #okButton = null;
    /** 開いている間の閉じたときの受け取り口（開いていなければ`null`）。 @type {(() => void)|null} */
    #resolveClose = null;

    /**
     * @param {HTMLDialogElement|null} dialogElement 小窓の`<dialog id="drop-report-dialog">`
     */
    constructor(dialogElement) {
        const dialog = dialogElement ?? null;
        const body = dialog?.querySelector('#drop-report-body') ?? null;
        const okButton = dialog?.querySelector('#drop-report-ok') ?? null;
        if (!dialog || !body || !okButton) {
            console.warn('DropReportDialog: 小窓の要素が見つかりません');
            return;
        }
        this.#dialog = dialog;
        this.#body = body;
        this.#okButton = okButton;

        okButton.addEventListener('click', () => this.#close());
        dialog.addEventListener('cancel', (event) => {
            event.preventDefault();
            this.#close();
        });
        document.addEventListener('keydown', (event) => this.#handleKeyDown(event), true);
    }

    /**
     * 一覧の小窓を開いて、閉じられるまで待つ。
     * @param {DropReport|SoundDropReport} report 一覧の中身（空の区分は出さない）
     * @returns {Promise<void>} 閉じたとき解決する（rejectしない）
     */
    show(report) {
        if (!this.#dialog || this.isOpen()) return Promise.resolve();
        return new Promise((resolve) => {
            this.#resolveClose = resolve;
            const sections = [];
            for (const { key, title, formatEntry } of REPORT_SECTIONS) {
                const entries = Array.isArray(report?.[key]) ? report[key] : [];
                if (entries.length === 0) continue;
                const titleElement = document.createElement('div');
                titleElement.className = 'drop-report-section-title';
                titleElement.textContent = title;
                const list = document.createElement('ul');
                list.className = 'drop-report-list';
                for (const entry of entries) {
                    const item = document.createElement('li');
                    item.textContent = formatEntry ? formatEntry(entry) : String(entry);
                    list.appendChild(item);
                }
                sections.push(titleElement, list);
            }
            this.#body.replaceChildren(...sections);
            this.#dialog.showModal();
            this.#okButton.focus();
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
     * 小窓を閉じて`show`を解決する。開いていなければ何もしない。
     * @returns {void}
     */
    #close() {
        if (!this.#dialog || !this.isOpen()) return;
        const resolve = this.#resolveClose;
        this.#resolveClose = null;
        this.#dialog.close();
        if (resolve) resolve();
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
            this.#close();
        }
    }
}
