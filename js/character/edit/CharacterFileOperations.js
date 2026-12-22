/**
 * 責務：キャラクターの書き出し・開く（キャラクターエディタの「開く」・キャラクターファイルを開いたときの知らせ）の受理・知らせ・印の当て方と、処理中にキャラクターを開く・プロジェクトを切り替える操作を断る受け口、
 * キャラクターパレットの表示同期用の状態（`CharacterLibrary` の状態＋処理中・印・知らせの合成）・変更通知を担う。手順は注入の `CharacterExporter`・`CharacterImporter`、処理中は `canvasFileOperations`。DOM に触れず、何も import しない。
 */

/**
 * キャラクターの書き出しの知らせ（最後に起きたもの1つ。`getState().fileNotice`）。文言は表示側が持つ。
 *   - `characterExportBlocked`: 使うキャンバスに書き出すファイル名が同じになる物があり、書き出さなかった（`canvasNames`）。
 *   - `characterExportIncomplete`: 書き出したが、絵が読めず描かれないパーツがある（`missingPartNames`）か、zip に全部を入れられなかったキャンバスがある（`canvasNames`）。
 *   - `characterExportFailed`: 書き出しに失敗した（印は変えない）。
 *   - `zipIncomplete`・`zipExportFailed`: キャラクターエディタで押したプロジェクトのzipの知らせ（`CanvasFileOperations` の知らせの写し。`canvasNames`・`blockedCharacters`・`missingParts` の形も同じ）。
 *   - `characterReadIncomplete`: キャラクターファイルを開いたが、見つからないパーツ（`missingPartNames`）か読めずに捨てたパーツ（`droppedCount`）・アンカー（`droppedCharacterAnchorCount`）がある。
 *   - `readFailed`・`partialRead`・`characterVersionUnsupported`・`characterUnavailable`・`characterOpenFailed`: キャラクターエディタの「開く」の知らせ（`CanvasFileOperations` の知らせの写し。`fileName`・`skippedCount`）。
 * `palette/CharacterPalette.js` のtypedef`FileNotice`はこの写し（形を変えるときは両方を揃えること）。
 * @typedef {Object} CharacterFileNotice
 * @property {'characterExportBlocked'|'characterExportIncomplete'|'characterExportFailed'|'zipIncomplete'|'zipExportFailed'|'characterReadIncomplete'|'readFailed'|'partialRead'|'characterVersionUnsupported'|'characterUnavailable'|'characterOpenFailed'} kind - 知らせの種類
 * @property {string} [fileName] - 開いたファイルの名前（`characterReadIncomplete` 以外の「開く」の知らせ）
 * @property {number} [skippedCount] - 読めずに飛ばした数（`partialRead` のみ。写しのまま）
 * @property {number} [droppedCount] - 読めずに捨てたパーツの数（`characterReadIncomplete` のみ）
 * @property {number} [droppedCharacterAnchorCount] - 読めずに捨てたアンカーの数（`characterReadIncomplete` のみ）
 * @property {string[]} [canvasNames] - 書き出せない・全部を入れられなかったキャンバスの名前
 * @property {string[]} [missingPartNames] - 絵が読めず描かれないパーツの名前、または見つからないパーツの名前（`characterExportIncomplete`・`characterReadIncomplete`）
 * @property {Array<{characterName: string, canvasNames: string[]}>} [blockedCharacters] - 同じ名前のキャンバスがあってzipに入れなかったキャラクター（`zipIncomplete` のみ。空ならキーを持たない）
 * @property {Array<{characterName: string, partNames: string[]}>} [missingParts] - 入れたキャラクターのうち、絵が読めず描かれないパーツ（`zipIncomplete` のみ。空ならキーを持たない）
 */

/**
 * `getState()` の戻り値（毎回新しいオブジェクト）。`CharacterLibrary.getState()` の項目に、書き出しの処理中・印・知らせを合成した物。
 * 形の持ち主はこのファイル（`CharacterPalette` の `CharacterPaletteState` はその写し。形を変えるときは両方を揃えること）。
 * @typedef {Object} CharacterFileOperationsState
 * @property {boolean} loading - `CharacterLibrary` か `CanvasLibrary` が読み込み中か（`CharacterLibrary.getState()` の値のまま）
 * @property {boolean} busy - `CharacterLibrary`・`CanvasLibrary` の処理中か、ファイル操作（書き出し・読み込み）の処理中か
 * @property {boolean} canManage - キャラクターの作成・名前の変更・削除ができるか
 * @property {boolean} canSwitchProject - `CharacterLibrary` の受理に加えて、合成後の `busy` でないか（`switchProject` の受理と同じ条件）
 * @property {string|null} openCharacterId - 開いているキャラクターの識別子（無ければ `null`）
 * @property {string|null} openCharacterName - 開いているキャラクターの名前（無ければ `null`）
 * @property {Array<{id: string, name: string, isOpen: boolean, unexported: boolean}>} characters - 今のプロジェクトのキャラクター（名前順）。`unexported` は書き出していない変更の印
 * @property {{id: string, name: string}|null} project - 今のプロジェクト（決まっていなければ `null`）
 * @property {Array<{id: string, name: string}>} projects - プロジェクトの一覧
 * @property {(null|'unavailable'|'writeFailed')} issue - 保存・読み込みの問題
 * @property {(Object|null)} notice - 一覧の管理の知らせ（`CharacterLibrary` の値のまま）
 * @property {(CharacterFileNotice|null)} fileNotice - 書き出しの知らせ（無ければ `null`）
 */

// 「開く」で自分の知らせへ写す `canvasFileOperations` の知らせの種類（クラスの JSDoc の「■ 開く」）。
const COPIED_OPEN_NOTICE_KINDS = new Set(['readFailed', 'partialRead', 'characterVersionUnsupported', 'characterUnavailable', 'characterOpenFailed']);

/**
 * キャラクターのファイル操作（書き出しの受理・知らせ・印の当て方）と、表示同期用の状態の合成。`CharacterEditorSetup` が1つだけ生成する。
 *
 * ■ 受理
 *   - 書き出し（`exportCharacter`・`exportOpenCharacter`・`exportCharacterSet`・`exportProjectZip`）は、合成後の `loading`・`busy` が偽のときだけ受理する（開いているキャラクターを使う2つは `openCharacterId` があること）。
 *     不受理なら何も変えず `false`。
 *   - `loading` が偽のときだけ受理する理由：`CharacterLibrary` の読み込み中は一覧（`listDocuments()`）が空を返し、その間に `marks.markExported` を呼ぶと渡した記録以外の控えが消えるため。
 *     書き出しの後の印の当ても、そのときに `loading` が真なら当てない（印が付いたままになる側に倒す）。
 *   - 受理したら知らせを消し、`runExclusiveTask`（`CanvasFileOperations` の処理中）の中の同期区間で `openCanvas = {id, items}`（一式は `captureExportPoint()` も）を取り、手順を呼ぶ。
 *
 * ■ 知らせ
 *   - 手順の結果から `characterExportBlocked`・`characterExportIncomplete`・`characterExportFailed` を出す（失敗は `console.warn` で、印は変えない）。
 *   - 消す契機：次の書き出しの受理・開いているキャラクターが替わったとき。
 *
 * ■ 印の当て方
 *   - `downloaded` が真のとき `marks.markExported([exportedRecord])`（押した時点の記録）。一式はさらに `canvasLibrary.markExported(exportedCanvasIds, point)`。例外は `console.warn` のみ。
 *
 * ■ プロジェクトのzip（`exportProjectZip`）
 *   - 手順・処理中・印・知らせの持ち主は `canvasFileOperations`。ここは受理のあと、前の `canvasFileOperations.getState().fileNotice` を控えて呼び、後の知らせが前と別のオブジェクトで、
 *     種類が `zipIncomplete`・`zipExportFailed` のときだけ自分の知らせへ写す（同じオブジェクトなら、今回の呼び出しで出た知らせではない＝不受理などで前の知らせが残っているだけなので写さない）。
 *
 * ■ 開く（キャラクターファイル・キャンバスのファイル）
 *   - `openFile(file)`：キャラクターエディタの「開く」の受け口。合成後の `loading`・`busy` が偽のときだけ受理（不受理は何も変えず `false`）。受理したら知らせを消し、処理と処理中は `canvasFileOperations.openFile`（中身で見分け、キャンバスならベクターの側で開く）。
 *     前の `canvasFileOperations.getState().fileNotice` を控え、後の知らせが前と別のオブジェクトで、種類が `readFailed`・`partialRead`・`characterVersionUnsupported`・`characterUnavailable`・`characterOpenFailed` の5つのときだけ自分の知らせへ写す
 *     （同じオブジェクトなら今回の呼び出しで出た知らせではないので写さない。プロジェクトのzipの写しと同じ考え方）。
 *   - `openCharacterFile({ fileName, read })`：`canvasFileOperations.openFile` の処理中から呼ばれる口。処理中の受理は呼ぶ側で済んでいるので、ここでは見ない。`importer.importCharacter` → `importer.openImported` の順で、結果を `'opened'|'canceled'|'unavailable'|'failed'` で返す（reject しない）。
 *     名前のぶつかりは `askNameConflict`（キャラクターの文言）、リネームの欄は `promptCharacterName`。
 *   - 知らせ `characterReadIncomplete` は、開いた後に立てる。理由：開いているキャラクターが替わると知らせを消すので（`#handleLibraryChange`）、開く前に立てると消える。
 *
 * ■ 書き出しの処理中の受け口
 *   - `openCharacter`・`switchProject`：合成後の `busy` が真なら `CharacterLibrary` の同名の口を呼ばず `false`。理由：`CharacterLibrary` の受理は自分と `CanvasLibrary` の処理中しか見ず、
 *     ファイル操作の処理中を見ないため（`CanvasLibrary.switchProject` の受理も同じ）。偽なら結果をそのまま返し、ほかの受理と知らせは `CharacterLibrary` のまま（ここで重ねて判定しない）。
 *   - 合成した `canSwitchProject` は `switchProject` の受理と同じ条件（`CharacterLibrary` の値かつ合成後の `busy` でない）。
 *
 * ■ 状態の合成と通知
 *   - `getState()` は `CharacterFileOperationsState`。`characterLibrary`・`canvasFileOperations`・`marks` の `onChange` を購読し、そのたびに自分の購読者へ通知する
 *     （`marks` の通知は、印の読み込みの終わりと `markExported` の後に一覧の `*` を描き直すため）。
 *
 * 依存の制約：使う口だけ（`characterLibrary` は `getState`・`onChange`・`openCharacter`・`switchProject`、`canvasFileOperations` は `getState`・`onChange`・`runExclusiveTask`・`exportProjectZip`・`openFile`、
 * `canvasLibrary` は `getState`・`captureExportPoint`・`markExported`、`model` は `getItems`、`exporter` は `exportCharacter`・`exportCharacterSet`、`marks` は `listUnexportedIds`・`markExported`・`onChange`、
 * 任意の `importer` は `importCharacter`・`openImported`、`askNameConflict`・`promptCharacterName` は関数）。
 * `importer` が無いときは `openCharacterFile` は `'failed'`、小窓が無いときの名前のぶつかりは `'cancel'`。関数でない口の検査はしない。いずれの書き出し・開くも reject しない。
 */
export class CharacterFileOperations {
    /** @type {{getState: Function, onChange: Function, openCharacter: Function, switchProject: Function}} */
    #characterLibrary;

    /** @type {{getState: Function, onChange: Function, runExclusiveTask: Function, exportProjectZip: Function, openFile: Function}} */
    #canvasFileOperations;

    /** @type {{getState: Function, captureExportPoint: Function, markExported: Function}} */
    #canvasLibrary;

    /** @type {{getItems: Function}} */
    #model;

    /** @type {{exportCharacter: Function, exportCharacterSet: Function}} */
    #exporter;

    /** @type {{listUnexportedIds: Function, markExported: Function, onChange: Function}} */
    #marks;

    /** @type {({importCharacter: Function, openImported: Function}|null)} */
    #importer;

    /** @type {(Function|null)} */
    #askNameConflict;

    /** @type {(Function|null)} */
    #promptCharacterName;

    /** @type {Function[]} */
    #listeners = [];

    /** 書き出しの処理中か。 */
    #isProcessing = false;

    /** @type {(CharacterFileNotice|null)} */
    #notice = null;

    /** @type {(string|null)} 前回の通知で見た、開いているキャラクターの識別子（替わりの検出用）。 */
    #lastOpenCharacterId;

    /**
     * @param {Object} deps - 依存
     * @param {{getState: Function, onChange: Function, openCharacter: Function, switchProject: Function}} deps.characterLibrary - `CharacterLibrary`
     * @param {{getState: Function, onChange: Function, runExclusiveTask: Function, exportProjectZip: Function, openFile: Function}} deps.canvasFileOperations - `CanvasFileOperations`（`openFile` を加えて使う）
     * @param {{getState: Function, captureExportPoint: Function, markExported: Function}} deps.canvasLibrary - `CanvasLibrary`
     * @param {{getItems: Function}} deps.model - 図形一式（`getItems`）
     * @param {{exportCharacter: Function, exportCharacterSet: Function}} deps.exporter - `CharacterExporter`
     * @param {{listUnexportedIds: Function, markExported: Function, onChange: Function}} deps.marks - `CharacterExportMarks`
     * @param {{importCharacter: Function, openImported: Function}} [deps.importer] - `CharacterImporter`（任意）
     * @param {Function} [deps.askNameConflict] - 名前のぶつかりの小窓（`CanvasNameConflictDialog.ask`。任意）
     * @param {Function} [deps.promptCharacterName] - 名前の入力欄（`CharacterPalette.promptCharacterName`。キャンセルは文字列以外。任意）
     */
    constructor({ characterLibrary, canvasFileOperations, canvasLibrary, model, exporter, marks, importer = null, askNameConflict = null, promptCharacterName = null }) {
        this.#characterLibrary = characterLibrary;
        this.#canvasFileOperations = canvasFileOperations;
        this.#canvasLibrary = canvasLibrary;
        this.#model = model;
        this.#exporter = exporter;
        this.#marks = marks;
        this.#importer = importer;
        this.#askNameConflict = askNameConflict;
        this.#promptCharacterName = promptCharacterName;
        this.#lastOpenCharacterId = characterLibrary.getState().openCharacterId;
        characterLibrary.onChange(() => this.#handleLibraryChange());
        canvasFileOperations.onChange(() => this.#notifyChange());
        marks.onChange(() => this.#notifyChange());
    }

    /**
     * 現在の状態を返す（毎回新しいオブジェクト）。
     * @returns {CharacterFileOperationsState}
     */
    getState() {
        const libraryState = this.#characterLibrary.getState();
        const busy = this.#isBusy(libraryState);
        const unexportedIds = this.#marks.listUnexportedIds();
        return {
            ...libraryState,
            busy,
            canSwitchProject: libraryState.canSwitchProject && !busy,
            characters: libraryState.characters.map((character) => ({ ...character, unexported: unexportedIds.has(character.id) })),
            fileNotice: this.#notice
        };
    }

    /**
     * 状態の変化時に呼び出されるリスナーを登録する。
     * @param {Function} listener - 登録するリスナー（関数以外は無視する）
     * @returns {void}
     */
    onChange(listener) {
        if (typeof listener === 'function') {
            this.#listeners.push(listener);
        }
    }

    /**
     * キャラクターを開く受け口。合成後の `busy` が真なら `characterLibrary.openCharacter` を呼ばず `false`。偽なら結果をそのまま返す。
     * @param {string} id - キャラクターの識別子
     * @returns {Promise<boolean>}
     */
    async openCharacter(id) {
        if (this.getState().busy) {
            return false;
        }
        return this.#characterLibrary.openCharacter(id);
    }

    /**
     * プロジェクトを切り替える受け口。合成後の `busy` が真なら `characterLibrary.switchProject` を呼ばず `false`。偽なら結果をそのまま返す。
     * @param {string} projectId - プロジェクトの識別子
     * @returns {Promise<boolean>}
     */
    async switchProject(projectId) {
        if (this.getState().busy) {
            return false;
        }
        return this.#characterLibrary.switchProject(projectId);
    }

    /**
     * 一覧のキャラクター（開いていなくてもよい）を、キャラクターファイル1つとして書き出す。
     * @param {string} characterId - 書き出すキャラクターの識別子
     * @returns {Promise<boolean>} ダウンロードしたか
     */
    async exportCharacter(characterId) {
        return this.#runExport({ characterId, isSet: false });
    }

    /**
     * 開いているキャラクターを、キャラクターファイル1つとして書き出す（開いていなければ何もせず `false`）。
     * @returns {Promise<boolean>} ダウンロードしたか
     */
    async exportOpenCharacter() {
        const openId = this.getState().openCharacterId;
        if (openId === null || openId === undefined) {
            return false;
        }
        return this.#runExport({ characterId: openId, isSet: false });
    }

    /**
     * 開いているキャラクターを、使っているキャンバスのJSと合わせて一式のzipで書き出す（開いていなければ何もせず `false`）。
     * @returns {Promise<boolean>} ダウンロードしたか
     */
    async exportCharacterSet() {
        const openId = this.getState().openCharacterId;
        if (openId === null || openId === undefined) {
            return false;
        }
        return this.#runExport({ characterId: openId, isSet: true });
    }

    /**
     * キャラクターエディタからのプロジェクトのzip。処理は `canvasFileOperations.exportProjectZip`。知らせだけ自分へ写す（クラスの JSDoc 参照）。
     * @returns {Promise<boolean>} ダウンロードしたか
     */
    async exportProjectZip() {
        const state = this.getState();
        if (state.loading || state.busy) {
            return false;
        }
        this.#isProcessing = true;
        this.#notice = null;
        this.#notifyChange();
        try {
            const before = this.#canvasFileOperations.getState().fileNotice;
            let downloaded = false;
            try {
                downloaded = (await this.#canvasFileOperations.exportProjectZip()) === true;
            } catch (error) {
                console.warn('CharacterFileOperations: プロジェクトのzipで例外が起きました', error);
            }
            const after = this.#canvasFileOperations.getState().fileNotice;
            if (after !== before && after !== null && after !== undefined) {
                this.#notice = CharacterFileOperations.#copyZipNotice(after);
            }
            return downloaded;
        } finally {
            this.#isProcessing = false;
            this.#notifyChange();
        }
    }

    /**
     * キャラクターエディタの「開く」の受け口（クラスの JSDoc の「■ 開く」参照）。受理は合成後の `loading`・`busy` が偽のときだけ。
     * @param {File} file - 選ばれたファイル
     * @returns {Promise<boolean>} 開いたか（不受理・読めない・キャンセルは `false`）
     */
    async openFile(file) {
        const state = this.getState();
        if (state.loading || state.busy) {
            return false;
        }
        this.#notice = null;
        this.#notifyChange();
        const before = this.#canvasFileOperations.getState().fileNotice;
        let opened = false;
        try {
            opened = (await this.#canvasFileOperations.openFile(file)) === true;
        } catch (error) {
            console.warn('CharacterFileOperations: ファイルを開く処理で例外が起きました', error);
        }
        const after = this.#canvasFileOperations.getState().fileNotice;
        if (after !== before && after !== null && after !== undefined && COPIED_OPEN_NOTICE_KINDS.has(after.kind)) {
            this.#notice = CharacterFileOperations.#copyOpenNotice(after);
            this.#notifyChange();
        }
        return opened;
    }

    /**
     * `canvasFileOperations.openFile` の処理中から呼ばれ、キャラクターファイルの中身から作る・上書きして開き、知らせを立てる（受理は呼ぶ側で済んでいる。reject しない）。
     * @param {{fileName: string, read: Object}} request - ファイル名と `CharacterModuleReadResult`（`status: 'ok'`）
     * @returns {Promise<'opened'|'canceled'|'unavailable'|'failed'>}
     */
    async openCharacterFile({ fileName, read }) {
        if (this.#importer === null || typeof this.#importer.importCharacter !== 'function') {
            return 'failed';
        }
        try {
            const outcome = await this.#importer.importCharacter({
                fileName,
                read,
                loadedCanvases: [],
                resolveConflict: (check) => this.#resolveNameConflict(check)
            });
            if (outcome.status === 'canceled') {
                return 'canceled';
            }
            if (outcome.status === 'unavailable') {
                return 'unavailable';
            }
            if (outcome.status !== 'imported') {
                return 'failed';
            }
            if ((await this.#importer.openImported(outcome.id)) !== true) {
                return 'failed';
            }
            const missingPartNames = Array.isArray(outcome.missingPartNames) ? outcome.missingPartNames : [];
            const droppedCount = typeof outcome.droppedCount === 'number' ? outcome.droppedCount : 0;
            const droppedCharacterAnchorCount = typeof outcome.droppedCharacterAnchorCount === 'number' ? outcome.droppedCharacterAnchorCount : 0;
            if (missingPartNames.length > 0 || droppedCount > 0 || droppedCharacterAnchorCount > 0) {
                this.#notice = { kind: 'characterReadIncomplete', missingPartNames: [...missingPartNames], droppedCount, droppedCharacterAnchorCount };
                this.#notifyChange();
            }
            return 'opened';
        } catch (error) {
            console.warn('CharacterFileOperations: キャラクターファイルを開けませんでした', error);
            return 'failed';
        }
    }

    /**
     * 名前のぶつかりの答えを求める（`CharacterImporter` の `resolveConflict` の約束どおり。例外・小窓が無いときは `'cancel'`）。
     * @param {{projectName: string, conflict: {name: string}, suggestion: (string|null)}} check - `checkNewCharacterName` の結果
     * @returns {Promise<{action: 'overwrite'}|{action: 'rename', name: string}|{action: 'cancel'}>}
     */
    async #resolveNameConflict(check) {
        if (typeof this.#askNameConflict !== 'function') {
            return { action: 'cancel' };
        }
        let answer = 'cancel';
        try {
            answer = await this.#askNameConflict({ projectName: check.projectName, canvasName: check.conflict.name, itemKind: 'character' });
        } catch (error) {
            console.warn('CharacterFileOperations: 名前のぶつかりの小窓で例外が起きました', error);
        }
        if (answer === 'overwrite') {
            return { action: 'overwrite' };
        }
        if (answer === 'rename' && typeof this.#promptCharacterName === 'function') {
            const name = this.#promptCharacterName(check.suggestion);
            return typeof name === 'string' ? { action: 'rename', name } : { action: 'cancel' };
        }
        return { action: 'cancel' };
    }

    /**
     * キャラクターだけ・一式の共通の流れ（受理 → 知らせを消す → 処理中の中で手順 → 印と知らせ）。reject しない。
     * @param {{characterId: string, isSet: boolean}} request - 依頼
     * @returns {Promise<boolean>} ダウンロードしたか
     */
    async #runExport({ characterId, isSet }) {
        const state = this.getState();
        if (state.loading || state.busy) {
            return false;
        }
        this.#isProcessing = true;
        this.#notice = null;
        this.#notifyChange();
        try {
            const outcome = await this.#canvasFileOperations.runExclusiveTask(() => this.#runTask({ characterId, isSet }));
            if (!outcome.accepted) {
                return false;
            }
            const { failed, result, point } = outcome.value;
            if (failed) {
                this.#notice = { kind: 'characterExportFailed' };
                return false;
            }
            return this.#settle({ result, point, isSet });
        } finally {
            this.#isProcessing = false;
            this.#notifyChange();
        }
    }

    /**
     * 処理中の中で呼ぶ手順。呼ばれた同期区間で開いているキャンバスと書き出した時点を取り、手順を呼ぶ。例外は捕まえて `failed` で返す（reject しない）。
     * @param {{characterId: string, isSet: boolean}} request - 依頼
     * @returns {Promise<{failed: boolean, result: (Object|null), point: (Object|null)}>}
     */
    async #runTask({ characterId, isSet }) {
        try {
            const openCanvas = { id: this.#canvasLibrary.getState().openCanvasId, items: this.#model.getItems() };
            const point = isSet ? this.#canvasLibrary.captureExportPoint() : null;
            const result = isSet
                ? await this.#exporter.exportCharacterSet({ characterId, openCanvas })
                : await this.#exporter.exportCharacter({ characterId, openCanvas });
            return { failed: false, result, point };
        } catch (error) {
            console.warn('CharacterFileOperations: キャラクターの書き出しに失敗しました', error);
            return { failed: true, result: null, point: null };
        }
    }

    /**
     * 手順の結果から、印を当て知らせを決める。
     * @param {{result: Object, point: (Object|null), isSet: boolean}} outcome - 手順の結果
     * @returns {boolean} ダウンロードしたか
     */
    #settle({ result, point, isSet }) {
        const blocked = Array.isArray(result.blockedCanvasNames) ? result.blockedCanvasNames : [];
        if (!result.downloaded) {
            if (blocked.length > 0) {
                this.#notice = { kind: 'characterExportBlocked', canvasNames: [...blocked] };
            }
            return false;
        }
        this.#markExported({ result, point, isSet });
        const missingPartNames = Array.isArray(result.missingPartNames) ? result.missingPartNames : [];
        const canvasNames = isSet && Array.isArray(result.incompleteCanvasNames) ? result.incompleteCanvasNames : [];
        if (missingPartNames.length > 0 || canvasNames.length > 0) {
            this.#notice = { kind: 'characterExportIncomplete', missingPartNames: [...missingPartNames], canvasNames: [...canvasNames] };
        }
        return true;
    }

    /**
     * 書き出したキャラクター（一式はキャンバスも）の印を外す。例外は `console.warn` のみ。
     * そのとき `loading` が真なら当てない（`CharacterLibrary` の読み込み中は一覧が空で、`marks.markExported` が渡した記録以外の控えを消すため）。
     * @param {{result: Object, point: (Object|null), isSet: boolean}} outcome - 手順の結果
     * @returns {void}
     */
    #markExported({ result, point, isSet }) {
        if (!this.getState().loading && result.exportedRecord) {
            try {
                this.#marks.markExported([result.exportedRecord]);
            } catch (error) {
                console.warn('CharacterFileOperations: キャラクターの書き出していない変更の印を外せませんでした', error);
            }
        }
        if (isSet) {
            try {
                this.#canvasLibrary.markExported(Array.isArray(result.exportedCanvasIds) ? result.exportedCanvasIds : [], point);
            } catch (error) {
                console.warn('CharacterFileOperations: キャンバスの書き出していない変更の印を外せませんでした', error);
            }
        }
    }

    /**
     * 合成後の `busy`（`CharacterLibrary` の `busy`・ファイル操作の処理中・自分の処理中のどれか）。
     * @param {{busy: boolean}} libraryState - `characterLibrary.getState()` の値
     * @returns {boolean}
     */
    #isBusy(libraryState) {
        return this.#isProcessing || libraryState.busy === true || this.#canvasFileOperations.getState().busy === true;
    }

    /**
     * `canvasFileOperations` の知らせ（`zipIncomplete`・`zipExportFailed`）を自分の知らせの形へ写す。ほかの種類は `null`。
     * @param {Object} notice - `canvasFileOperations.getState().fileNotice` の値
     * @returns {(CharacterFileNotice|null)}
     */
    static #copyZipNotice(notice) {
        if (notice.kind === 'zipExportFailed') {
            return { kind: 'zipExportFailed' };
        }
        if (notice.kind !== 'zipIncomplete') {
            return null;
        }
        const copy = { kind: 'zipIncomplete', canvasNames: Array.isArray(notice.canvasNames) ? [...notice.canvasNames] : [] };
        if (Array.isArray(notice.blockedCharacters) && notice.blockedCharacters.length > 0) {
            copy.blockedCharacters = [...notice.blockedCharacters];
        }
        if (Array.isArray(notice.missingParts) && notice.missingParts.length > 0) {
            copy.missingParts = [...notice.missingParts];
        }
        return copy;
    }

    /**
     * `canvasFileOperations` の「開く」の知らせ（5つの種類）を自分の知らせの形へ写す（`fileName`・`skippedCount`）。
     * @param {Object} notice - `canvasFileOperations.getState().fileNotice` の値
     * @returns {CharacterFileNotice}
     */
    static #copyOpenNotice(notice) {
        const copy = { kind: notice.kind, fileName: notice.fileName };
        if (notice.skippedCount !== undefined) {
            copy.skippedCount = notice.skippedCount;
        }
        return copy;
    }

    /**
     * `characterLibrary` の変化を受ける。開いているキャラクターが替わっていれば知らせを消し、自分の購読者へ通知する。
     * @returns {void}
     */
    #handleLibraryChange() {
        const openId = this.#characterLibrary.getState().openCharacterId;
        if (openId !== this.#lastOpenCharacterId) {
            this.#lastOpenCharacterId = openId;
            this.#notice = null;
        }
        this.#notifyChange();
    }

    /**
     * 購読者へ通知する。
     * @returns {void}
     */
    #notifyChange() {
        for (const listener of this.#listeners) {
            listener();
        }
    }
}
