/**
 * 責務：サウンドの右のパネル（`#sound-list-panel`。プロジェクトの行と▾の一覧・音の一覧・保存できない状態の欄・知らせの欄・ファイルを選ぶ欄・削除の確認の小窓）のDOM操作を担う自己完結UI部品。
 * 操作の受理と実行は、注入されたコールバックへ委譲する。
 */

/**
 * 種類ごとの札の文字。`SoundDetailView`の同じ表と揃える（パレットは何もimportしないため二重に持つ）。
 * @type {Readonly<Record<string, string>>}
 */
const KIND_LABELS = Object.freeze({ chip: 'CHIP', mp3: 'MP3', wav: 'WAV', se: '効果音', song: '曲' });

/** 表に無い種類（保存先から読んだ値は文字列であることしか確かめていない）の札の文字。 */
const UNKNOWN_KIND_LABEL = '?';

/** 流れている音の行の印の文字と`title`。 */
const PLAYING_MARK = '▶';
const PLAYING_TITLE = 'ループで流しています';

/** 誤りのある音の行の札の文字。 */
const ERROR_LABEL = '誤り';

/** 読み込み中に一覧へ出す文。 */
const LOADING_TEXT = '読み込み中…';

/**
 * 保存できない状態（`issue`）ごとの、欄（`#sound-issue-notice`）の文。
 * @type {Readonly<Record<string, string>>}
 */
const ISSUE_MESSAGES = Object.freeze({
    unavailable: '音をブラウザに保存できません。音の読み込みはできず、前に読み込んだ音が一覧に出ないことがあります。'
});

/**
 * 知らせ（`notice`）の種類ごとの、知らせの欄の文を作る関数の対応表。
 * 対応表はこのファイルにのみ持つ（`SoundLibrary`は種類と数だけを返し、文言を知らない）。
 * `projectSoundsDeleteFailed`の文は`CanvasPalette`の同じ種類の文と同じ（二重に持つ。文を変えるときは両方を揃えること）。
 * @type {Readonly<Record<string, (notice: {importedCount?: number, replacedCount?: number}) => string>>}
 */
const NOTICE_MESSAGES = Object.freeze({
    imported: ({ importedCount, replacedCount }) => {
        const replaced = replacedCount > 0 ? `（うち差し替え ${replacedCount}件）` : '';
        return `${importedCount}件を読み込みました${replaced}`;
    },
    deleteFailed: () => '音を削除できませんでした。',
    projectSoundsDeleteFailed: () => 'プロジェクトは削除しましたが、中の音を削除できませんでした。残った音は一番目のプロジェクトに表示されます。',
    savedDataEraseFailed: () => '保存データを消去できませんでした。'
});

/**
 * 注入する操作コールバック。
 * @typedef {Object} SoundPaletteActions
 * @property {(id: string) => *} onSelect 音の行が押されたとき
 * @property {(id: string) => *} onDelete 行の🗑が押されたとき（確認は呼ばれた側が`confirmDelete`で出す）
 * @property {(projectId: string) => *} onSwitchProject プロジェクトの一覧で別のプロジェクトが選ばれたとき
 * @property {(files: File[]) => *} onImportFiles ファイルを選ぶ欄で1件以上選ばれたとき
 * @property {(id: string) => *} onActivate 音の行がダブルクリックされたとき
 * @property {(previous: (SoundRowPress|null), current: SoundRowPress) => boolean} isDoublePress 2回の押下が1回のダブルクリックか
 */

/**
 * 行の上の1回の押下の記録。
 * @typedef {Object} SoundRowPress
 * @property {string} id 押した行の音の識別子
 * @property {number} time 押下の`event.timeStamp`（ミリ秒）
 * @property {number} x 押下のクライアント座標 x
 * @property {number} y 押下のクライアント座標 y
 */

/**
 * 行の印（`render`・`renderMarks`が受け取る、音の識別子ごとの値）。
 * @typedef {Object} SoundPaletteRowMark
 * @property {string} displayKind 札に出す種類
 * @property {boolean} hasError 誤りの札を出すか
 * @property {boolean} isLooping 流れている音の印を出すか
 */

/**
 * 印を書き換えるために控える、1行分の要素。
 * @typedef {Object} SoundRowParts
 * @property {HTMLElement} row 行の要素
 * @property {HTMLElement} playing 流れている音の印
 * @property {HTMLElement} error 誤りの札
 * @property {HTMLElement} badge 種類の札
 * @property {string} kind 音のファイルの種類（印の無い行の札に出す）
 */

/**
 * `render`が受け取る状態（`SoundLibrary.getState()`のうち使う値）。
 * @typedef {Object} SoundPaletteState
 * @property {boolean} loading 読み込み中か
 * @property {boolean} busy 処理中か
 * @property {boolean} canSwitchProject プロジェクトを切り替えられるか
 * @property {Array<{id: string, name: string}>} projects プロジェクトの一覧
 * @property {{id: string, name: string}|null} project 開いているプロジェクト
 * @property {Array<{id: string, name: string, kind: string}>} sounds 開いているプロジェクトの音（並べた順）
 * @property {string|null} selectedId 選んでいる音の識別子
 * @property {'unavailable'|null} issue 保存できない状態か
 * @property {{kind: string, importedCount?: number, replacedCount?: number}|null} notice 知らせ
 */

/**
 * サウンドの右のパネルのDOM部品。
 *
 * - 名前は`textContent`と`title`だけで設定する（HTMLとして解釈しない）。名前の欄（名前の変更）は持たない。
 * - 行のどこを押しても`onSelect(id)`、🗑は`onDelete(id)`。🗑は読み込み中・処理中は押せない。
 * - 行のダブルクリック（左ボタン）は`onActivate(id)`。🗑の上の押下は数えない。
 *   ブラウザの`dblclick`は使わず、`mousedown`の記録を`isDoublePress`で比べる（理由は`common/core/DoublePressRules.js`の`isDoublePress`のJSDoc）。
 * - 行を作り直すのは`render`だけ。印だけの変化は`renderMarks`が今ある行を書き換える。
 *   押してから離すまでの間に行が入れ替わるとクリックが届かず、音を続けて調べる間の操作を取りこぼすため。
 * - 選んでいる音が変わったときだけ、その行を見える所まで送る。
 */
export class SoundPalette {
    /** @type {SoundPaletteActions} 操作コールバック */
    #actions;

    /** @type {boolean} 必要な要素がすべて見つかり配線したか */
    #isWired = false;

    /** @type {HTMLElement|null} ルート要素（`#sound-list-panel`） */
    #rootElement = null;

    /** @type {HTMLElement|null} 音の一覧（`#sound-list`） */
    #listElement = null;

    /** @type {HTMLElement|null} 保存できない状態の欄（`#sound-issue-notice`） */
    #issueElement = null;

    /** @type {HTMLElement|null} 知らせの欄（`#sound-notice`） */
    #noticeElement = null;

    /** @type {HTMLInputElement|null} ファイルを選ぶ欄（`#sound-file-input`） */
    #fileInput = null;

    /** @type {HTMLElement|null} プロジェクトの行（`#sound-project-bar`） */
    #projectBar = null;

    /** @type {HTMLButtonElement|null} プロジェクトの名前のボタン（`#sound-project-name`） */
    #projectNameButton = null;

    /** @type {HTMLElement|null} プロジェクトの名前の表示先（`#sound-project-label`） */
    #projectLabel = null;

    /** @type {HTMLElement|null} プロジェクトの一覧（`#sound-project-menu`） */
    #projectMenu = null;

    /** @type {HTMLElement|null} プロジェクトの一覧の覆い（`#sound-project-backdrop`） */
    #projectBackdrop = null;

    /** @type {{id: string, name: string}|null} 直近の`render`の開いているプロジェクト */
    #projectInfo = null;

    /** @type {Array<{id: string, name: string}>} 直近の`render`のプロジェクトの一覧 */
    #projects = [];

    /** @type {boolean} 直近の`render`の`canSwitchProject` */
    #canSwitchProject = false;

    /** @type {boolean} プロジェクトの一覧を開いているか */
    #isProjectMenuOpen = false;

    /** @type {string|null} 直近の`render`で選んでいた音の識別子（行を送るかの比較に使う） */
    #shownSelectedId = null;

    /** @type {Map<string, SoundRowParts>} 今の一覧の行の要素（音の識別子ごと。`render`で作り直す） */
    #rows = new Map();

    /** @type {SoundRowPress|null} 直前の行の上の押下 */
    #lastPress = null;

    /** @type {(event: KeyboardEvent) => void} 一覧を開いている間だけ`document`のcaptureに登録する`Esc`の受け手 */
    #handleDocumentKeyDown = (event) => {
        if (!this.#isProjectMenuOpen || event.defaultPrevented || event.key !== 'Escape' || event.isComposing) {
            return;
        }
        const target = event.target;
        if (target && typeof target.closest === 'function' && target.closest('dialog')) {
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        this.#closeProjectMenu();
    };

    /**
     * ルート要素の中の要素を解決してイベントを配線する。要素が1つでも欠けるときは警告して配線しない。
     * @param {HTMLElement|null} rootElement `#sound-list-panel`
     * @param {SoundPaletteActions} actions 操作コールバック
     * @throws {Error} コールバックが関数でないとき
     */
    constructor(rootElement, actions) {
        const { onSelect, onDelete, onSwitchProject, onImportFiles, onActivate, isDoublePress } = actions || {};
        const callbacks = { onSelect, onDelete, onSwitchProject, onImportFiles, onActivate, isDoublePress };
        if (Object.values(callbacks).some((callback) => typeof callback !== 'function')) {
            throw new Error('SoundPalette: onSelect / onDelete / onSwitchProject / onImportFiles / onActivate / isDoublePress には関数を指定してください。');
        }
        this.#actions = callbacks;

        if (rootElement) {
            this.#listElement = rootElement.querySelector('#sound-list');
            this.#issueElement = rootElement.querySelector('#sound-issue-notice');
            this.#noticeElement = rootElement.querySelector('#sound-notice');
            this.#fileInput = rootElement.querySelector('#sound-file-input');
            this.#projectBar = rootElement.querySelector('#sound-project-bar');
            this.#projectNameButton = rootElement.querySelector('#sound-project-name');
            this.#projectLabel = rootElement.querySelector('#sound-project-label');
            this.#projectMenu = rootElement.querySelector('#sound-project-menu');
            this.#projectBackdrop = rootElement.querySelector('#sound-project-backdrop');
        }
        if (!this.#listElement || !this.#issueElement || !this.#noticeElement || !this.#fileInput || !this.#projectBar
            || !this.#projectNameButton || !this.#projectLabel || !this.#projectMenu || !this.#projectBackdrop) {
            console.warn('SoundPalette: 音の一覧のパネルの要素が見つかりません。配線しません。');
            return;
        }

        this.#rootElement = rootElement;
        this.#listElement.addEventListener('click', (event) => this.#handleListClick(event));
        this.#listElement.addEventListener('mousedown', (event) => this.#handleListMouseDown(event));
        this.#fileInput.addEventListener('change', () => this.#handleFileChange());
        this.#projectNameButton.addEventListener('click', () => {
            this.#projectNameButton.blur();
            if (this.#isProjectMenuOpen) {
                this.#closeProjectMenu();
            } else {
                this.#openProjectMenu();
            }
        });
        this.#projectBackdrop.addEventListener('mousedown', (event) => {
            event.preventDefault();
            this.#closeProjectMenu();
        });
        this.#projectMenu.addEventListener('click', (event) => this.#handleProjectMenuClick(event));
        this.#isWired = true;
    }

    /**
     * 状態からパネルの表示（プロジェクトの行・音の一覧・保存できない状態・知らせ）を作り直す。配線していないときは何もしない。
     * @param {SoundPaletteState} state 表示に使う状態
     * @param {Map<string, SoundPaletteRowMark>} [marks] 行の印。印の無い行は、音のファイルの種類の札だけを出す
     * @returns {void}
     */
    render(state, marks) {
        if (!this.#isWired || !state) {
            return;
        }
        this.#renderList(state, marks);

        this.#projectInfo = state.project ? { id: state.project.id, name: state.project.name } : null;
        const projectName = state.project ? state.project.name : '';
        this.#projectLabel.textContent = projectName;
        this.#projectNameButton.title = projectName;
        this.#projectNameButton.disabled = !state.project;
        this.#projects = state.projects;
        this.#canSwitchProject = state.canSwitchProject === true;
        if (this.#isProjectMenuOpen) {
            if (this.#projectInfo) {
                this.#renderProjectMenuItems();
            } else {
                this.#closeProjectMenu();
            }
        }

        const issueMessage = state.issue != null && Object.hasOwn(ISSUE_MESSAGES, state.issue) ? ISSUE_MESSAGES[state.issue] : null;
        this.#issueElement.textContent = issueMessage ?? '';
        this.#issueElement.hidden = issueMessage === null;

        const notice = state.notice;
        const message = notice && Object.hasOwn(NOTICE_MESSAGES, notice.kind) ? NOTICE_MESSAGES[notice.kind](notice) : null;
        this.#noticeElement.textContent = message ?? '';
        this.#noticeElement.hidden = message === null;
    }

    /**
     * 今ある行の札と印だけを書き換える（行の作り直しとスクロールはしない）。配線していないときは何もしない。
     * @param {Map<string, SoundPaletteRowMark>} [marks] 行の印
     * @returns {void}
     */
    renderMarks(marks) {
        for (const [id, parts] of this.#rows) {
            SoundPalette.#applyMark(parts, marks?.get(id));
        }
    }

    /**
     * ファイルを選ぶ小窓を開く。利用者の操作の中から同期的に呼ぶこと。配線していなければ何もしない。
     * @returns {void}
     */
    openFilePicker() {
        if (!this.#isWired) {
            return;
        }
        this.#fileInput.click();
    }

    /**
     * 音の削除を確かめる小窓を出す。
     * @param {string} name 音のファイル名
     * @returns {boolean} 削除してよいか
     */
    confirmDelete(name) {
        return window.confirm(`音「${name}」を一覧から削除しますか？元のファイルは消えません。この操作は取り消せません。`);
    }

    /**
     * 音の一覧を作り直し、選んでいる音が変わっていればその行を見える所まで送る。
     * @param {SoundPaletteState} state 表示に使う状態
     * @param {Map<string, SoundPaletteRowMark>} [marks] 行の印
     * @returns {void}
     */
    #renderList(state, marks) {
        this.#rows.clear();
        const fragment = document.createDocumentFragment();
        let selectedRow = null;
        if (state.loading) {
            const loadingElement = document.createElement('div');
            loadingElement.className = 'canvas-list-loading';
            loadingElement.textContent = LOADING_TEXT;
            fragment.appendChild(loadingElement);
        } else {
            const isLocked = Boolean(state.busy);
            for (const sound of state.sounds) {
                const isSelected = sound.id === state.selectedId;
                const parts = SoundPalette.#createRow(sound, isSelected, isLocked);
                SoundPalette.#applyMark(parts, marks?.get(sound.id));
                this.#rows.set(sound.id, parts);
                const { row } = parts;
                if (isSelected) {
                    selectedRow = row;
                }
                fragment.appendChild(row);
            }
        }
        this.#listElement.replaceChildren(fragment);
        if (state.loading) {
            return;
        }
        if (selectedRow && state.selectedId !== this.#shownSelectedId) {
            selectedRow.scrollIntoView({ block: 'nearest' });
        }
        this.#shownSelectedId = state.selectedId;
    }

    /**
     * 音の1行（［名前のボタン］［流れている印］［誤りの札］［種類の札］［🗑］）を作る。札の文字と印の出し入れは`#applyMark`が行う。
     * @param {{id: string, name: string, kind: string}} sound 音
     * @param {boolean} isSelected 選んでいるか
     * @param {boolean} isLocked 🗑を押せない状態にするか
     * @returns {SoundRowParts} 行の要素（`.canvas-row`。`data-sound-id`を持つ）と、印を書き換える要素
     */
    static #createRow(sound, isSelected, isLocked) {
        const row = document.createElement('div');
        row.className = 'canvas-row';
        row.dataset.soundId = sound.id;
        row.classList.toggle('current', isSelected);

        const nameButton = document.createElement('button');
        nameButton.type = 'button';
        nameButton.className = 'tool-btn canvas-row-open';
        nameButton.dataset.action = 'select';
        nameButton.textContent = sound.name;
        nameButton.title = sound.name;

        const playing = document.createElement('span');
        playing.className = 'sound-row-playing';
        playing.textContent = PLAYING_MARK;
        playing.title = PLAYING_TITLE;

        const error = document.createElement('span');
        error.className = 'sound-row-error';
        error.textContent = ERROR_LABEL;

        const badge = document.createElement('span');
        badge.className = 'sound-row-kind';

        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.className = 'tool-btn canvas-row-btn canvas-row-delete';
        deleteButton.dataset.action = 'delete';
        deleteButton.textContent = '🗑';
        deleteButton.title = '削除';
        deleteButton.disabled = isLocked;

        row.append(nameButton, playing, error, badge, deleteButton);
        return { row, playing, error, badge, kind: sound.kind };
    }

    /**
     * 1行の札の文字と、印の出し入れを書く。
     * @param {SoundRowParts} parts 行の要素
     * @param {SoundPaletteRowMark} [mark] 行の印。無ければ音のファイルの種類の札だけを出す
     * @returns {void}
     */
    static #applyMark(parts, mark) {
        const kind = mark ? mark.displayKind : parts.kind;
        parts.badge.textContent = Object.hasOwn(KIND_LABELS, kind) ? KIND_LABELS[kind] : UNKNOWN_KIND_LABEL;
        parts.playing.hidden = !mark?.isLooping;
        parts.error.hidden = !mark?.hasError;
    }

    /**
     * 一覧の押下からダブルクリックを見分ける。左ボタンだけを数える。🗑の上と行の外の押下は、記録を捨てる。
     * @param {MouseEvent} event 一覧で発生したmousedownイベント
     * @returns {void}
     */
    #handleListMouseDown(event) {
        if (event.button !== 0) {
            return;
        }
        const target = event.target;
        const row = target?.closest?.('[data-sound-id]');
        if (!row || target.closest('button[data-action]')?.dataset.action === 'delete') {
            this.#lastPress = null;
            return;
        }
        const current = { id: row.dataset.soundId, time: event.timeStamp, x: event.clientX, y: event.clientY };
        if (this.#actions.isDoublePress(this.#lastPress, current)) {
            this.#lastPress = null;
            void this.#actions.onActivate(current.id);
        } else {
            this.#lastPress = current;
        }
    }

    /**
     * 一覧のクリックのイベント委譲。🗑は`onDelete`、行のほかの所は`onSelect`。
     * @param {MouseEvent} event 一覧で発生したclickイベント
     * @returns {void}
     */
    #handleListClick(event) {
        const target = event.target;
        const row = target?.closest?.('[data-sound-id]');
        if (!row) {
            return;
        }
        const button = target.closest('button[data-action]');
        if (button) {
            if (button.disabled) {
                return;
            }
            button.blur();
        }
        const id = row.dataset.soundId;
        if (button && button.dataset.action === 'delete') {
            void this.#actions.onDelete(id);
        } else {
            void this.#actions.onSelect(id);
        }
    }

    /**
     * ファイルを選ぶ欄の`change`。選んだファイルを配列に写してから欄を空にし（同じファイルを続けて選べるように）、通知する。
     * @returns {void}
     */
    #handleFileChange() {
        const input = this.#fileInput;
        const files = Array.from(input.files ?? []);
        input.value = '';
        input.blur();
        if (files.length > 0) {
            void this.#actions.onImportFiles(files);
        }
    }

    /**
     * プロジェクトの一覧を開く。開いているプロジェクトが無い・もう開いているときは何もしない。
     * @returns {void}
     */
    #openProjectMenu() {
        if (!this.#projectInfo || this.#isProjectMenuOpen) {
            return;
        }
        this.#isProjectMenuOpen = true;
        this.#renderProjectMenuItems();
        const rect = this.#projectBar.getBoundingClientRect();
        this.#projectMenu.style.top = `${rect.bottom}px`;
        this.#projectMenu.style.left = `${rect.left}px`;
        this.#projectMenu.style.minWidth = `${rect.width}px`;
        this.#projectMenu.hidden = false;
        this.#projectBackdrop.hidden = false;
        this.#rootElement.classList.toggle('is-project-menu-open', true);
        this.#projectNameButton.setAttribute('aria-expanded', 'true');
        document.addEventListener('keydown', this.#handleDocumentKeyDown, true);
    }

    /**
     * プロジェクトの一覧を閉じる。閉じているときは何もしない。
     * @returns {void}
     */
    #closeProjectMenu() {
        if (!this.#isProjectMenuOpen) {
            return;
        }
        this.#isProjectMenuOpen = false;
        const active = document.activeElement;
        if (active && typeof active.blur === 'function' && this.#projectMenu.contains(active)) {
            active.blur();
        }
        this.#projectMenu.hidden = true;
        this.#projectBackdrop.hidden = true;
        this.#rootElement.classList.toggle('is-project-menu-open', false);
        this.#projectNameButton.setAttribute('aria-expanded', 'false');
        document.removeEventListener('keydown', this.#handleDocumentKeyDown, true);
    }

    /**
     * プロジェクトの一覧の項目を作り直す。開いているものに✓を付け、切り替えられない間はほかを押せなくする。
     * @returns {void}
     */
    #renderProjectMenuItems() {
        const openId = this.#projectInfo ? this.#projectInfo.id : null;
        const items = this.#projects.map((project) => {
            const isOpen = project.id === openId;
            const item = document.createElement('button');
            item.type = 'button';
            item.className = 'menu-item';
            item.dataset.projectId = project.id;
            item.disabled = !this.#canSwitchProject && !isOpen;
            const check = document.createElement('span');
            check.className = 'menu-item-check';
            check.textContent = isOpen ? '✓' : '';
            const label = document.createElement('span');
            label.className = 'menu-item-label';
            label.textContent = project.name;
            item.append(check, label);
            return item;
        });
        this.#projectMenu.replaceChildren(...items);
    }

    /**
     * プロジェクトの一覧のクリックのイベント委譲。開いているプロジェクトなら閉じるだけ、ほかなら閉じてから`onSwitchProject`を呼ぶ。
     * @param {MouseEvent} event 一覧で発生したclickイベント
     * @returns {void}
     */
    #handleProjectMenuClick(event) {
        const item = event.target?.closest?.('button[data-project-id]');
        if (!item || item.disabled) {
            return;
        }
        const id = item.dataset.projectId;
        const isOpenProject = this.#projectInfo !== null && this.#projectInfo.id === id;
        this.#closeProjectMenu();
        if (!isOpenProject) {
            void this.#actions.onSwitchProject(id);
        }
    }
}
