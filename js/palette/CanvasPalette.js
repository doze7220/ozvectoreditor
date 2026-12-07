/**
 * 責務：キャンバスパレット（キャンバス一覧・名前の変更・削除・ファイルを選ぶ小窓の入口・保存状態とファイル操作の通知の表示）の
 * DOM操作を担う自己完結UI部品。操作の実行・行のロックの判定は注入されたコールバック・規則の関数へ委譲する。
 * 新規作成・出力（JS）・出力（PNG）・開く・インポート・下絵を読み込むのボタンは持たず（パネルにボタンの段は無い）、メニューの「ファイル」の項目から呼ばれる。
 */

/**
 * 保存・読み込みの問題（`issue`）ごとの、パレット内の状態表示（`#canvas-notice`）の文言。
 * 対応表はこのファイルにのみ持つ（`CanvasLibrary`は種類のみを返し、文言を知らない）。
 * @type {Readonly<Record<string, string>>}
 */
const ISSUE_MESSAGES = Object.freeze({
    unavailable: 'このブラウザでは保存できません。再読み込みすると編集内容は失われます。',
    writeFailed: '保存に失敗しました。最新の変更は保存されていない可能性があります。「出力（JS）」でファイルに残せます。',
    loadFailed: 'キャンバスを読み込めませんでした。',
    partialLoad: '一部の図形を読み込めませんでした。編集すると、その図形は保存から失われます。'
});

/**
 * ファイル操作の通知（`fileNotice`）の種類ごとの、パレット内の表示（`#canvas-file-notice`）の文言を作る関数の対応表。
 * 対応表はこのファイルにのみ持つ（`CanvasFileOperations`は種類・ファイル名・件数のみを返し、文言を知らない）。
 * @type {Readonly<Record<string, (notice: FileNotice) => string>>}
 */
const FILE_NOTICE_MESSAGES = Object.freeze({
    readFailed: (notice) => `${notice.fileName ?? ''} を読み込めませんでした。本アプリで出力したJS（.js）、または作業ファイル（.ozve.json）か確認してください。`,
    partialRead: (notice) => `${notice.fileName ?? ''} の一部の図形（${notice.skippedCount}個）を読み込めませんでした。`,
    noShapes: (notice) => `${notice.fileName ?? ''} に追加できる図形がありませんでした。`,
    spriteExportFailed: () => 'JS（.js）の出力に失敗しました。',
    pngExportFailed: () => 'PNG（.png）の出力に失敗しました。',
    underlayReadFailed: () => '画像を読み込めませんでした。',
    underlaySaveFailed: () => '下絵をブラウザに保存できませんでした。'
});

/** 読み込み中に一覧の代わりに表示する文言。 */
const LOADING_TEXT = '読み込み中…';

/**
 * キャンバス一覧の管理の状態（`CanvasLibrary.getState()`の戻り値）。
 * `js/edit/CanvasLibrary.js`のtypedef`CanvasLibraryState`と同じ内容であり、形を変える場合は両方を揃えること。
 * 本クラスが直接読むのは`loading`・`canvases`・`issue`・`fileNotice`のみ（`busy`・`canManage`は注入の`isManageLocked`が読む。`render`の引数は`CanvasPaletteState`）。
 * @typedef {Object} CanvasLibraryState
 * @property {boolean} loading 起動時の読み込み中か
 * @property {boolean} busy 開く・新規作成・開く（ファイル）・名前の変更・削除・起動時の復元の処理中か（処理中は新たな操作を受け付けない）
 * @property {boolean} canManage キャンバスの管理操作ができるか（`'unavailable'`でない）
 * @property {string|null} openCanvasId 開いているキャンバスの識別子（読み込み完了前は`null`）
 * @property {string|null} openCanvasName 開いているキャンバスの名前（読み込み完了前と、開いているキャンバスの記録の削除に成功してから切り替えが完了するまでは`null`）
 * @property {Array<{id: string, name: string, updatedAt: number, isOpen: boolean}>} canvases
 *     キャンバス一覧（最終更新日時の新しい順。本クラスはこの順のまま表示する）
 * @property {null|'unavailable'|'writeFailed'|'loadFailed'|'partialLoad'} issue 保存・読み込みの問題（無ければ`null`）
 * @property {boolean} hasSaveProblem 保存の問題があるか（本クラスでは使わない）
 */

/**
 * ファイル操作の通知。`js/edit/CanvasFileOperations.js`のtypedef`FileNotice`と同じ内容であり、形を変える場合は両方を揃えること。
 * @typedef {Object} FileNotice
 * @property {'readFailed'|'partialRead'|'noShapes'|'spriteExportFailed'|'pngExportFailed'|'underlayReadFailed'|'underlaySaveFailed'} kind 通知の種類
 * @property {string|null} fileName 対象のファイル名（出力の失敗・下絵の通知は`null`）
 * @property {number} skippedCount 読めなかった図形の数（`partialRead`以外は0）
 */

/**
 * パレットが`render`で受け取る状態（`CanvasFileOperations.getState()`の戻り値）。
 * `CanvasLibraryState`に`fileNotice`を加えたもので、`busy`はファイル操作の処理中も真になる。
 * @typedef {CanvasLibraryState & {fileNotice: (FileNotice|null)}} CanvasPaletteState
 */

/**
 * キャンバスパレットの操作コールバック群（`main.js`から注入される）。戻り値（`Promise`）は待たない。
 * @typedef {Object} CanvasPaletteActions
 * @property {(id: string) => *} onOpen 一覧の行の名前が押されたとき、そのキャンバスを開く
 * @property {(id: string, name: string) => *} onRename 名前の変更の小窓で確定した文字列（未加工）を渡す
 * @property {(id: string) => *} onDelete 削除の確認の小窓で「OK」が押されたとき、そのキャンバスを削除する
 * @property {(file: File) => *} onOpenFile 「開く」（メニューの項目）でファイルが選ばれたとき、新しいキャンバスとして開く（`file`は不透明に渡す）
 * @property {(file: File) => *} onImportFile 「インポート」（メニューの項目）でファイルが選ばれたとき、開いているキャンバスへ追加する（`file`は不透明に渡す）
 * @property {(file: File) => *} onUnderlayFile 「下絵を読み込む」（メニューの項目）で画像が選ばれたとき、開いているキャンバスの下絵にする（`file`は不透明に渡す）
 * @property {(state: CanvasPaletteState) => boolean} isManageLocked 一覧の行のボタン（開く・✎・🗑）を押せない状態にするかを決める規則
 *     （`main.js`が`core/MenuItemRules.isCanvasManageLocked`を渡す。メニューの新規・開くと同じ関数）
 */

/**
 * キャンバスパレット（右のパネルの列のキャンバスの一覧のパネル`#canvas-list-panel`）の自己完結UI部品。importを持たず、
 * `CanvasLibrary`・`VectorModel`・図形データ・IndexedDBを参照しない（受け取るのは`render(state)`の状態とコールバックのみ）。
 *
 * ■ 操作
 *   - 一覧（`#canvas-list`）のクリックは1本のイベント委譲で扱う。行の要素に`data-canvas-id`、
 *     行内のボタンに`data-action`（`'open'`＝名前部分・`'rename'`＝✎・`'delete'`＝🗑）を持たせる。
 *   - 名前の変更：`window.prompt('キャンバス名を入力してください', 現在の名前)`を表示し、キャンセル（`null`）なら何も呼ばない。
 *     それ以外の文字列は加工せず`onRename(id, text)`へ渡す（空文字・空白のみ・最大文字数の判定は`CanvasLibrary`側）。
 *   - 削除：`window.confirm('キャンバス「<名前>」を削除しますか？この操作は取り消せません。')`で「OK」の場合のみ`onDelete(id)`。
 *   - 新しいキャンバスの記録を書けないとき（公開メソッド`confirmOpenUnsaved()`）：`window.confirm('新しいキャンバスを保存できませんでした。保存しないまま開きますか？')`を表示し、結果を返す
 *     （`CanvasLibrary`の注入関数から呼ばれる。配線の有無によらず動く）。
 *   - 押されたボタンにフォーカスが残ると`Enter`で再度押されるため、操作の処理前に押されたボタンの`blur()`を呼ぶ。
 *   - ファイルを選ぶ`input`を「開く」用・「インポート」用・「下絵を読み込む」用（画像だけ）の3つに分けるのは、どちらの項目から開いた小窓かを覚える状態を持たずに済むため。
 *   - 非表示の`input type="file"`（`#canvas-open-file-input`・`#canvas-import-file-input`・`#canvas-underlay-file-input`）の`change`で選ばれたファイルを取り出し、
 *     `input.value`を空にして（同じファイルを続けて選んでも毎回`change`が起きるように）`input`を`blur()`したのち、
 *     ファイルがあれば`onOpenFile(file)`／`onImportFile(file)`／`onUnderlayFile(file)`を呼ぶ。小窓のキャンセルでは`change`が起きず、何も呼ばない。`file`の中身・名前は読まない。
 *   - 公開メソッド`openFilePicker()`・`openImportPicker()`・`openUnderlayPicker()`は、`input`の`click()`を同期的に呼んで小窓を開く（メニューの項目から呼ばれる。配線していなければ何もしない）。選ばれたファイルの扱いは上と同じ。
 *
 * ■ 持たないもの
 *   - 読み込みの判定（ファイルの形式・版の判定）は`CanvasFileOperations`が持ち、本クラスは持たない（空の名前などの受理判定は`CanvasPaletteActions`の`onRename`のとおり`CanvasLibrary`側）。
 *   - パネルの開閉・高さ・`×`は持たない。見出しの折りたたみ・境目は`SidePanelColumn`・`SidePanelWiring`、
 *     一覧の初期の高さと最小の高さは`index.html`のCSSの変数（`--canvas-list-initial-rows`・`--canvas-row-height`。数は`index.html`にだけ書く）、
 *     決めた後の高さは`SidePanelColumn.setScrollHeights`が書く。
 *
 * ■ 表示の規則（`render(state)`）
 *   - `loading`：一覧の代わりに「読み込み中…」を表示する。
 *   - 注入の`isManageLocked(state)`が真：各行のボタン（開く・✎・🗑）を`disabled`属性で押せない状態にする（見た目は既存の`.tool-btn:disabled`）。
 *     判定は`core/MenuItemRules.isCanvasManageLocked`の1か所で、本クラスはロックの式を持たない（メニューの新規・開くと同じ関数）。
 *   - 開いているキャンバス（`isOpen`）の行に`.current`を付ける。行の名前ボタンの`title`に名前全体を設定する。
 *   - 名前は`textContent`のみで設定し、`innerHTML`は使わない（利用者の入力した名前をHTMLとして解釈しないため）。
 *   - `issue`に応じた文言（`ISSUE_MESSAGES`）を`#canvas-notice`へ表示し、`null`（または未知の値）なら`hidden`にする。
 *   - `fileNotice`に応じた文言（`FILE_NOTICE_MESSAGES`。ファイル名は`textContent`のみで設定）を`#canvas-file-notice`へ表示し、
 *     `null`（または未知の種類）なら`hidden`にする。`issue`の表示とは独立で、互いに隠さない。
 */
export class CanvasPalette {
    /**
     * @type {HTMLElement|null} 一覧の表示先（`#canvas-list`）。見つからなければnull。
     * @private
     */
    #listElement = null;

    /**
     * @type {HTMLElement|null} 状態表示（`#canvas-notice`）。見つからなければnull。
     * @private
     */
    #noticeElement = null;

    /**
     * @type {HTMLInputElement|null} 開く（ファイル）の非表示の`input type="file"`（`#canvas-open-file-input`）。見つからなければnull。
     * @private
     */
    #openFileInput = null;

    /**
     * @type {HTMLInputElement|null} インポートの非表示の`input type="file"`（`#canvas-import-file-input`）。見つからなければnull。
     * @private
     */
    #importFileInput = null;

    /**
     * @type {HTMLInputElement|null} 下絵を読み込むの非表示の`input type="file"`（`#canvas-underlay-file-input`）。見つからなければnull。
     * @private
     */
    #underlayFileInput = null;

    /**
     * @type {HTMLElement|null} ファイル操作の通知の表示先（`#canvas-file-notice`）。見つからなければnull。
     * @private
     */
    #fileNoticeElement = null;

    /**
     * @type {CanvasPaletteActions} 操作コールバック群。
     * @private
     */
    #actions;

    /**
     * @type {boolean} 必要な要素がすべて見つかり配線したか（falseなら`render`は何もしない）。
     * @private
     */
    #isWired = false;

    /**
     * @type {Map<string, string>} 直近の`render`で表示したキャンバスの識別子→名前（小窓の文言・初期値に使う）。
     * @private
     */
    #namesById = new Map();

    /**
     * ルート要素内の`#canvas-list`・`#canvas-notice`・`#canvas-open-file-input`・`#canvas-import-file-input`・`#canvas-underlay-file-input`・`#canvas-file-notice`を解決し、
     * 隠したファイルの入力欄の`change`と一覧のクリックを配線する。
     * コールバックが関数でなければ`Error`を投げる。要素が1つでも欠ける場合は`console.warn`で報告し、配線しない。
     * @param {HTMLElement|null} rootElement キャンバスパレットのルート要素（`#canvas-list-panel`。右のパネルの列のキャンバスの一覧のパネル）
     * @param {CanvasPaletteActions} actions 操作コールバック群
     * @throws {Error} `onOpen`・`onRename`・`onDelete`・`onOpenFile`・`onImportFile`・`onUnderlayFile`・`isManageLocked`のいずれかが関数でない場合
     */
    constructor(rootElement, actions) {
        const { onOpen, onRename, onDelete, onOpenFile, onImportFile, onUnderlayFile, isManageLocked } = actions || {};
        if (typeof onOpen !== 'function' || typeof onRename !== 'function' || typeof onDelete !== 'function'
            || typeof onOpenFile !== 'function' || typeof onImportFile !== 'function'
            || typeof onUnderlayFile !== 'function' || typeof isManageLocked !== 'function') {
            throw new Error('CanvasPalette: onOpen / onRename / onDelete / onOpenFile / onImportFile / onUnderlayFile / isManageLocked には関数を指定してください。');
        }
        this.#actions = { onOpen, onRename, onDelete, onOpenFile, onImportFile, onUnderlayFile, isManageLocked };

        let openFileInput = null;
        let importFileInput = null;
        let underlayFileInput = null;
        if (rootElement) {
            this.#listElement = rootElement.querySelector('#canvas-list');
            this.#noticeElement = rootElement.querySelector('#canvas-notice');
            openFileInput = rootElement.querySelector('#canvas-open-file-input');
            importFileInput = rootElement.querySelector('#canvas-import-file-input');
            underlayFileInput = rootElement.querySelector('#canvas-underlay-file-input');
            this.#fileNoticeElement = rootElement.querySelector('#canvas-file-notice');
        }
        if (!this.#listElement || !this.#noticeElement
            || !openFileInput || !importFileInput || !underlayFileInput || !this.#fileNoticeElement) {
            console.warn('CanvasPalette: キャンバスパレットの要素（#canvas-list / #canvas-notice / #canvas-open-file-input / #canvas-import-file-input / #canvas-underlay-file-input / #canvas-file-notice）が見つかりません。配線しません。');
            return;
        }

        this.#openFileInput = openFileInput;
        this.#importFileInput = importFileInput;
        this.#underlayFileInput = underlayFileInput;
        this.#bindFileInput(openFileInput, (file) => this.#actions.onOpenFile(file));
        this.#bindFileInput(importFileInput, (file) => this.#actions.onImportFile(file));
        this.#bindFileInput(underlayFileInput, (file) => this.#actions.onUnderlayFile(file));
        this.#listElement.addEventListener('click', (event) => this.#handleListClick(event));
        this.#isWired = true;
    }

    /**
     * 「開く」のファイル選択の小窓を開く（非表示の`#canvas-open-file-input`の`click()`を同期的に呼ぶだけ）。
     * ブラウザの利用者操作の中で呼ぶこと（メニューの項目の`click`から同期的に呼ばれる）。配線していなければ何もしない。
     * 選ばれたファイルの扱い（`change`・`value`を空に・`blur()`・`onOpenFile`）は`#bindFileInput`の側。
     * @returns {void}
     */
    openFilePicker() {
        if (!this.#isWired) {
            return;
        }
        this.#openFileInput.click();
    }

    /**
     * 「インポート」のファイル選択の小窓を開く（非表示の`#canvas-import-file-input`の`click()`を同期的に呼ぶだけ）。
     * 呼び方・配線していないときの扱い・選ばれたファイルの扱いは`openFilePicker()`と同じ（`onImportFile`へ渡す）。
     * @returns {void}
     */
    openImportPicker() {
        if (!this.#isWired) {
            return;
        }
        this.#importFileInput.click();
    }

    /**
     * 「下絵を読み込む」のファイル選択の小窓を開く（非表示の`#canvas-underlay-file-input`の`click()`を同期的に呼ぶだけ）。
     * 呼び方・配線していないときの扱い・選ばれたファイルの扱いは`openFilePicker()`と同じ（`onUnderlayFile`へ渡す）。
     * @returns {void}
     */
    openUnderlayPicker() {
        if (!this.#isWired) {
            return;
        }
        this.#underlayFileInput.click();
    }

    /**
     * 新しいキャンバスの記録を書けなかったとき、保存しないまま開くかを利用者に確認する（`window.confirm`）。
     * 配線の有無（`#isWired`）によらず動く。
     * @returns {boolean} 保存しないまま開くなら`true`
     */
    confirmOpenUnsaved() {
        return window.confirm('新しいキャンバスを保存できませんでした。保存しないまま開きますか？');
    }

    /**
     * 状態からキャンバスパレットの表示（一覧・行のボタンの押せる/押せない・状態表示）を作り直す。
     * 規則はクラスJSDocの「表示の規則」を参照。配線していない場合は何もしない。
     * @param {CanvasPaletteState} state パレットの表示に必要な状態（`CanvasFileOperations.getState()`の戻り値）
     */
    render(state) {
        if (!this.#isWired || !state) {
            return;
        }
        const isLocked = Boolean(this.#actions.isManageLocked(state));

        this.#namesById = new Map();
        const fragment = document.createDocumentFragment();
        if (state.loading) {
            const loadingElement = document.createElement('div');
            loadingElement.textContent = LOADING_TEXT;
            fragment.appendChild(loadingElement);
        } else {
            const canvases = Array.isArray(state.canvases) ? state.canvases : [];
            for (const canvas of canvases) {
                this.#namesById.set(canvas.id, canvas.name);
                fragment.appendChild(CanvasPalette.#createRow(canvas, isLocked));
            }
        }
        this.#listElement.replaceChildren(fragment);

        const message = state.issue != null && Object.hasOwn(ISSUE_MESSAGES, state.issue)
            ? ISSUE_MESSAGES[state.issue]
            : null;
        this.#noticeElement.textContent = message ?? '';
        this.#noticeElement.hidden = message === null;

        const fileNotice = state.fileNotice;
        const fileMessage = fileNotice != null && Object.hasOwn(FILE_NOTICE_MESSAGES, fileNotice.kind)
            ? FILE_NOTICE_MESSAGES[fileNotice.kind](fileNotice)
            : null;
        this.#fileNoticeElement.textContent = fileMessage ?? '';
        this.#fileNoticeElement.hidden = fileMessage === null;
    }

    /**
     * 一覧の1行（名前ボタン・✎・🗑）を作る。名前は`textContent`と`title`で設定する。
     * @param {{id: string, name: string, isOpen: boolean}} canvas 一覧の1件
     * @param {boolean} isLocked 行のボタンを押せない状態にするか
     * @returns {HTMLElement} 行の要素（`.canvas-row`。開いているキャンバスなら`.current`）
     * @private
     */
    static #createRow(canvas, isLocked) {
        const row = document.createElement('div');
        row.className = 'canvas-row';
        row.classList.toggle('current', Boolean(canvas.isOpen));
        row.dataset.canvasId = canvas.id;

        const openButton = CanvasPalette.#createButtonElement('tool-btn canvas-row-open', 'open', canvas.name, canvas.name, isLocked);
        const renameButton = CanvasPalette.#createButtonElement('tool-btn canvas-row-btn', 'rename', '✎', '名前の変更', isLocked);
        const deleteButton = CanvasPalette.#createButtonElement('tool-btn canvas-row-btn', 'delete', '🗑', '削除', isLocked);
        row.append(openButton, renameButton, deleteButton);
        return row;
    }

    /**
     * 一覧の行に置くボタンを作る。
     * @param {string} className 付けるクラス（空白区切り）
     * @param {'open'|'rename'|'delete'} action `data-action`に設定する操作の種類
     * @param {string} text ボタンの表示文字列（`textContent`で設定）
     * @param {string} title ボタンの`title`
     * @param {boolean} isDisabled 押せない状態にするか
     * @returns {HTMLButtonElement}
     * @private
     */
    static #createButtonElement(className, action, text, title, isDisabled) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = className;
        button.dataset.action = action;
        button.textContent = text;
        button.title = title;
        button.disabled = isDisabled;
        return button;
    }

    /**
     * 非表示の`input type="file"`の`change`を配線する。
     * `input`の`change`でファイルを取り出し、`input.value`を空にし（同じファイルを続けて選んでも毎回`change`が起きるように。
     * `File`はリセット後も有効）、`input.blur()`ののち、ファイルがあれば`onFile(file)`を呼ぶ（戻り値は待たない）。
     * キャンセルでは`change`が起きないため何も呼ばない。
     * @param {HTMLInputElement} input 非表示の`input type="file"`
     * @param {(file: File) => *} onFile 選ばれたファイルを渡すコールバック
     * @private
     */
    #bindFileInput(input, onFile) {
        input.addEventListener('change', () => {
            const file = input.files?.[0] ?? null;
            input.value = '';
            input.blur();
            if (file) {
                void onFile(file);
            }
        });
    }

    /**
     * 一覧のクリックのイベント委譲。押されたボタンの`data-action`と行の`data-canvas-id`から操作を決め、
     * 押されたボタンのフォーカスを外してから処理する。名前の変更・削除は小窓で確定した場合のみコールバックを呼ぶ。
     * @param {MouseEvent} event 一覧で発生したclickイベント
     * @private
     */
    #handleListClick(event) {
        const target = event.target instanceof Element ? event.target : null;
        const button = target ? target.closest('button[data-action]') : null;
        if (!button || !this.#listElement.contains(button) || button.disabled) {
            return;
        }
        const row = button.closest('[data-canvas-id]');
        const id = row ? row.dataset.canvasId : undefined;
        if (typeof id !== 'string' || id === '') {
            return;
        }
        button.blur();

        const name = this.#namesById.get(id) ?? '';
        switch (button.dataset.action) {
            case 'open':
                void this.#actions.onOpen(id);
                break;
            case 'rename': {
                const text = window.prompt('キャンバス名を入力してください', name);
                if (text !== null) {
                    void this.#actions.onRename(id, text);
                }
                break;
            }
            case 'delete':
                if (window.confirm(`キャンバス「${name}」を削除しますか？この操作は取り消せません。`)) {
                    void this.#actions.onDelete(id);
                }
                break;
            default:
                break;
        }
    }
}
